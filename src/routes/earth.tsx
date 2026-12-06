import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, LayoutGroup } from "framer-motion";
import { ListOrdered, Tv } from "lucide-react";
import { Toaster, toast } from "sonner";
import { AmbientBackdrop } from "@/components/earth/AmbientBackdrop";
import { ChannelView } from "@/components/earth/ChannelView";
import { FocusAmbient, FocusControl, FocusRing } from "@/components/earth/FocusRing";
import { LineupTray } from "@/components/earth/LineupTray";
import { QuickJump } from "@/components/earth/QuickJump";
import { SendToTv } from "@/components/earth/SendToTv";
import { StreamInfo } from "@/components/earth/StreamInfo";
import { ToolRow } from "@/components/earth/ToolsMenu";
import { TileField } from "@/components/earth/TileField";
import { streams, type Stream } from "@/data/streams";
import { focusClock, useFocusTimer, type FocusPhase } from "@/hooks/use-focus-timer";
import { useSky } from "@/hooks/use-sky";
import { chime } from "@/lib/chime";
import { lineup, setEarthState, useEarthState, type DriftMode } from "@/lib/earth-store";
import { isPlayable, watchUrl } from "@/lib/stream-embed";

const TITLE = "Earth, live";
const DESCRIPTION =
  "Live cams to keep on in the background: the Monterey Bay Aquarium tanks and Bay Area highway cameras. Pick one and go fullscreen.";
const URL = "https://cashjohnson.net/earth";
const DRIFT_MODES: DriftMode[] = [0, 2, 5, 10];

type EarthSearch = {
  s?: string;
  tv?: 1;
  drift?: 2 | 5 | 10;
};

export const Route = createFileRoute("/earth")({
  validateSearch: (search: Record<string, unknown>): EarthSearch => {
    const out: EarthSearch = {};
    if (typeof search.s === "string" && search.s) out.s = search.s;
    // TV mode: no controls, larger type. Optional drift interval in minutes.
    if (search.tv === 1 || search.tv === "1" || search.tv === true) out.tv = 1;
    const drift = Number(search.drift);
    if (out.tv && (drift === 2 || drift === 5 || drift === 10)) out.drift = drift;
    return out;
  },
  head: () => ({
    meta: [
      { title: `${TITLE} | Cash Johnson` },
      { name: "description", content: DESCRIPTION },
      { name: "theme-color", content: "#07090c" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: EarthPage,
});

type Env = { host: string; canPreview: boolean; liveThumbs: boolean };

function EarthPage() {
  const { s: activeSlug, tv: tvParam, drift: tvDrift } = Route.useSearch();
  const tv = tvParam === 1;
  const [lineupOpen, setLineupOpen] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const navigate = useNavigate({ from: "/earth" });
  const [hovered, setHovered] = useState<string | null>(null);
  // Device facts are only known in the browser, so they start conservative.
  const [env, setEnv] = useState<Env>({ host: "", canPreview: false, liveThumbs: false });

  useEffect(() => {
    const saveData = Boolean(
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
    );
    const hover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setEnv({
      host: window.location.hostname,
      canPreview: hover && !reduce && !saveData,
      liveThumbs: !saveData,
    });
  }, []);

  // The page is dark while the rest of the site is light. Marking <html> keeps
  // the overscroll area and the browser chrome dark too.
  useEffect(() => {
    document.documentElement.classList.add("dark");
    return () => document.documentElement.classList.remove("dark");
  }, []);

  const prefs = useEarthState();
  const sky = useSky();

  // Channel order: pinned streams first, then the rest, in the saved order.
  const channels = useMemo(() => lineup(streams, prefs), [prefs]);
  const channelOf = useCallback(
    (slug: string) => channels.findIndex((s) => s.slug === slug) + 1,
    [channels],
  );
  const playable = useMemo(() => channels.filter(isPlayable), [channels]);
  const active = playable.find((s) => s.slug === activeSlug);

  const surfList = playable;

  useEffect(() => {
    if (active) setEarthState({ last: active.slug });
  }, [active]);

  const open = useCallback(
    (stream: Stream, replace = false) => {
      if (!isPlayable(stream)) {
        window.open(watchUrl(stream), "_blank", "noopener,noreferrer");
        return;
      }
      // Keep TV mode and its drift setting while changing channel.
      navigate({
        search: (prev) => ({ ...prev, s: stream.slug }),
        resetScroll: false,
        replace,
      });
    },
    [navigate],
  );

  const close = useCallback(() => {
    navigate({ search: {}, resetScroll: false, replace: true });
  }, [navigate]);

  const surf = useCallback(
    (step: 1 | -1) => {
      if (!active || surfList.length < 2) return;
      const i = surfList.indexOf(active);
      open(surfList[(i + step + surfList.length) % surfList.length], true);
    },
    [active, surfList, open],
  );
  const jump = useCallback(
    (channel: number) => {
      const target = channels[channel - 1];
      if (target && isPlayable(target)) open(target, true);
    },
    [channels, open],
  );
  const setMuted = useCallback((muted: boolean) => setEarthState({ muted }), []);
  const setDrift = useCallback(
    (drift: DriftMode) => {
      if (tv) {
        // In TV mode drift lives in the link, so the TV keeps its own setting.
        navigate({
          search: (prev) => ({
            ...prev,
            drift: drift === 2 || drift === 5 || drift === 10 ? drift : undefined,
          }),
          resetScroll: false,
          replace: true,
        });
      } else setEarthState({ drift });
    },
    [tv, navigate],
  );

  // A TV-mode link with no channel opens the last one watched, or the first.
  useEffect(() => {
    if (!tv || active || !playable.length) return;
    open(playable.find((s) => s.slug === prefs.last) ?? playable[0], true);
  }, [tv, active, playable, prefs.last, open]);

  // Focus timer: a break changes the channel, focus brings the old one back.
  const home = useRef<string | null>(null);
  const onPhase = useCallback(
    (phase: FocusPhase) => {
      chime(phase === "focus");
      if (!active) return;
      if (phase === "break") {
        home.current = active.slug;
        surf(1);
      } else {
        const back = playable.find((s) => s.slug === home.current);
        home.current = null;
        if (back && back !== active) open(back, true);
      }
    },
    [active, surf, playable, open],
  );
  const timer = useFocusTimer(prefs.timer.focusMin, prefs.timer.breakMin, onPhase);

  // K opens the quick jump from anywhere on the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.key !== "k" && e.key !== "K")) return;
      if ((e.target as HTMLElement | null)?.closest("input, textarea, [contenteditable]")) return;
      e.preventDefault();
      setJumpOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const togglePin = useCallback(
    (slug: string) =>
      setEarthState({
        pinned: prefs.pinned.includes(slug)
          ? prefs.pinned.filter((p) => p !== slug)
          : [...prefs.pinned, slug],
      }),
    [prefs.pinned],
  );

  const share = useCallback(async (stream?: Stream) => {
    const url = `${window.location.origin}/earth${stream ? `?s=${stream.slug}` : ""}`;
    const title = stream ? `${stream.title}, live` : TITLE;
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url });
      } catch {
        // share sheet dismissed
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied", { description: url });
    } catch {
      toast("Could not copy the link", { description: url });
    }
  }, []);

  const glowSlug = active?.slug ?? hovered;
  const glow = streams.find((s) => s.slug === glowSlug)?.accent ?? null;

  return (
    <div className="dark relative isolate min-h-screen bg-[#07090c] text-white">
      <AmbientBackdrop phase={sky?.phase ?? "night"} accent={glow} />

      <LayoutGroup>
        <main className="relative z-10 flex min-h-screen items-center overflow-x-clip px-3 py-12 sm:px-0">
          <Link
            to="/"
            className="absolute left-4 top-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45 transition-colors hover:text-white sm:left-6 sm:top-5"
          >
            Earth, live
          </Link>
          <h1 className="sr-only">Earth, live: live cams to keep on in the background</h1>
          <div className="w-full">
            <TileField
              streams={channels}
              channelOf={channelOf}
              host={env.host}
              canPreview={env.canPreview}
              liveThumbs={env.liveThumbs}
              paused={Boolean(active)}
              onHover={setHovered}
              onOpen={open}
            />
          </div>
        </main>

        <AnimatePresence>
          {active && (
            <ChannelView
              key="channel"
              stream={active}
              channel={channelOf(active.slug)}
              channelCount={channels.length}
              host={env.host}
              canSurf={surfList.length > 1}
              tv={tv}
              muted={prefs.muted}
              drift={tv ? (tvDrift ?? 0) : DRIFT_MODES.includes(prefs.drift) ? prefs.drift : 0}
              hud={prefs.hud}
              onHudChange={(hud) => setEarthState({ hud })}
              driftModes={DRIFT_MODES}
              onMutedChange={setMuted}
              onDriftChange={setDrift}
              onSurf={surf}
              onJump={jump}
              onClose={close}
              onShare={share}
              tools={[
                <ToolRow
                  key="lineup"
                  label="Lineup"
                  icon={<ListOrdered className="h-4 w-4" />}
                  onClick={() => setLineupOpen(true)}
                />,
                <SendToTv
                  key="tv"
                  stream={active}
                  trigger={<ToolRow label="Send to TV" icon={<Tv className="h-4 w-4" />} />}
                />,
                <FocusControl
                  key="focus"
                  timer={timer}
                  settings={prefs.timer}
                  onSettings={(t) => setEarthState({ timer: t })}
                  trigger={
                    <ToolRow
                      data-focus-control
                      label={
                        timer.running
                          ? `${timer.phase === "focus" ? "Focus" : "Break"} ${focusClock(timer.remainingMs)}`
                          : "Focus timer"
                      }
                      icon={<FocusRing timer={timer} size={18} />}
                      active={timer.running}
                    />
                  }
                />,
              ]}
              info={
                <StreamInfo
                  stream={active}
                  channel={channelOf(active.slug)}
                  onShare={() => share(active)}
                  onBack={() =>
                    document
                      .querySelector("[data-channel-scroll]")
                      ?.scrollTo({ top: 0, behavior: "smooth" })
                  }
                />
              }
              ambientExtras={<FocusAmbient timer={timer} tv={tv} />}
            />
          )}
        </AnimatePresence>
      </LayoutGroup>

      <LineupTray
        open={lineupOpen}
        onOpenChange={setLineupOpen}
        channels={channels}
        pinned={prefs.pinned}
        onOrder={(order) => setEarthState({ order })}
        onPin={togglePin}
        onReset={() => setEarthState({ order: [], pinned: [] })}
      />
      <QuickJump open={jumpOpen} onOpenChange={setJumpOpen} channels={channels} onPick={open} />

      <Toaster theme="dark" position="bottom-center" />
    </div>
  );
}
