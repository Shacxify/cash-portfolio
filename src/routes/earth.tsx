import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { ListOrdered, Search, Share2, Shuffle } from "lucide-react";
import { Toaster, toast } from "sonner";
import { AmbientBackdrop } from "@/components/earth/AmbientBackdrop";
import { ChannelView } from "@/components/earth/ChannelView";
import { FocusAmbient, FocusControl } from "@/components/earth/FocusRing";
import { LineupTray } from "@/components/earth/LineupTray";
import { QuickJump } from "@/components/earth/QuickJump";
import { SendToTv } from "@/components/earth/SendToTv";
import { NowPlaying, SoundtrackPicker } from "@/components/earth/SoundtrackPicker";
import { WindowWall } from "@/components/earth/WindowWall";
import { streams, type Stream } from "@/data/streams";
import { useFocusTimer, type FocusPhase } from "@/hooks/use-focus-timer";
import { useSky } from "@/hooks/use-sky";
import { useSpotify } from "@/hooks/use-spotify";
import { chime } from "@/lib/chime";
import { lineup, setEarthState, useEarthState, type DriftMode } from "@/lib/earth-store";
import { SKY_LABEL } from "@/lib/sky";
import { spotifyBeginLogin, spotifyFinishLogin, spotifyPlay, spotifyVolume } from "@/lib/spotify";
import { isPlayable, watchUrl } from "@/lib/stream-embed";

const TITLE = "Earth, live";
const DESCRIPTION =
  "Live cams to keep on in the background: the Monterey Bay Aquarium tanks and Bay Area highway cameras. Pick one and go fullscreen.";
const URL = "https://cashjohnson.net/earth";
const ALL = "All";
const DRIFT_MODES: DriftMode[] = [0, 2, 5, 10];

type EarthSearch = {
  s?: string;
  tv?: 1;
  drift?: 2 | 5 | 10;
  /** Spotify sign-in callback. */
  code?: string;
  state?: string;
  error?: string;
};

export const Route = createFileRoute("/earth")({
  validateSearch: (search: Record<string, unknown>): EarthSearch => {
    const out: EarthSearch = {};
    if (typeof search.s === "string" && search.s) out.s = search.s;
    // TV mode: no controls, larger type. Optional drift interval in minutes.
    if (search.tv === 1 || search.tv === "1" || search.tv === true) out.tv = 1;
    const drift = Number(search.drift);
    if (out.tv && (drift === 2 || drift === 5 || drift === 10)) out.drift = drift;
    for (const key of ["code", "state", "error"] as const) {
      const v = search[key];
      if (typeof v === "string" || typeof v === "number") out[key] = String(v);
    }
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

const categories = [ALL, ...Array.from(new Set(streams.map((s) => s.category)))];

type Env = { host: string; canPreview: boolean; liveThumbs: boolean };

function EarthPage() {
  const {
    s: activeSlug,
    tv: tvParam,
    drift: tvDrift,
    code: authCode,
    state: authState,
    error: authError,
  } = Route.useSearch();
  const tv = tvParam === 1;
  const [lineupOpen, setLineupOpen] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const navigate = useNavigate({ from: "/earth" });
  const [filter, setFilter] = useState(ALL);
  const [hovered, setHovered] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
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

  // The wall leads with the last channel watched, as the large live window.
  const visible = useMemo(() => {
    const list = filter === ALL ? channels : channels.filter((s) => s.category === filter);
    const lead = list.find((s) => s.slug === prefs.last && isPlayable(s));
    return lead ? [lead, ...list.filter((s) => s !== lead)] : list;
  }, [filter, channels, prefs.last]);
  // Surfing walks the filtered list when the current stream is in it.
  const surfList = useMemo(() => {
    const list = channels.filter((s) => isPlayable(s) && (filter === ALL || s.category === filter));
    return active && !list.includes(active) ? playable : list;
  }, [channels, filter, active, playable]);

  useEffect(() => {
    if (active) setEarthState({ last: active.slug });
  }, [active]);

  const open = useCallback(
    (stream: Stream, replace = false) => {
      if (!isPlayable(stream)) {
        window.open(watchUrl(stream), "_blank", "noopener,noreferrer");
        return;
      }
      setPreview(null);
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

  // Spotify: every window can have a soundtrack.
  const spotify = useSpotify(Boolean(active));
  const { connected: spotifyOn, markConnected, playback } = spotify;
  const volume = useRef<number | null>(null);
  useEffect(() => {
    // Skip readings taken while we have the volume turned down ourselves.
    if (playback?.volume == null || ducked.current || Date.now() < settleUntil.current) return;
    volume.current = playback.volume;
  }, [playback?.volume]);

  // Finish sign-in when Spotify sends the visitor back with a code.
  const finishing = useRef(false);
  useEffect(() => {
    if ((!authCode && !authError) || finishing.current) return;
    finishing.current = true;
    (async () => {
      let slug: string | null = null;
      try {
        if (!authCode || !authState) throw new Error("declined");
        slug = await spotifyFinishLogin(authCode, authState);
        markConnected();
        toast("Spotify connected", {
          description: "Give a window a soundtrack from its music button.",
        });
      } catch {
        toast("Spotify did not connect", { description: "Nothing changed. You can try again." });
      }
      navigate({ search: slug ? { s: slug } : {}, resetScroll: false, replace: true });
    })();
  }, [authCode, authState, authError, markConnected, navigate]);

  // Landing on a channel starts its playlist, with a short dip in volume.
  const soundtrack = active ? (prefs.soundtracks[active.slug] ?? null) : null;
  const soundtrackUri = spotifyOn ? soundtrack?.uri : undefined;
  const settleUntil = useRef(0);
  const contextRef = useRef<string | null>(null);
  useEffect(() => {
    contextRef.current = playback?.context ?? null;
  }, [playback?.context]);
  useEffect(() => {
    if (!soundtrackUri || contextRef.current === soundtrackUri) return;
    settleUntil.current = Date.now() + 12_000;
    const level = volume.current;
    (async () => {
      try {
        if (level != null) await spotifyVolume(level * 0.3).catch(() => {});
        await spotifyPlay(soundtrackUri);
        if (level != null) window.setTimeout(() => spotifyVolume(level).catch(() => {}), 900);
      } catch {
        toast("Could not start the soundtrack", {
          description: "Open Spotify on a device and press play once, then change channel.",
        });
      }
    })();
  }, [soundtrackUri]);

  // Music dips for a break and comes back for focus.
  const ducked = useRef(false);
  const breakNow = timer.running && timer.phase === "break";
  useEffect(() => {
    if (!spotifyOn || volume.current == null || breakNow === ducked.current) return;
    ducked.current = breakNow;
    spotifyVolume(breakNow ? volume.current * 0.4 : volume.current).catch(() => {});
  }, [breakNow, spotifyOn]);

  // Drift with the music: change channel when the track changes.
  const [driftSignal, setDriftSignal] = useState(0);
  const lastTrack = useRef<string | null>(null);
  const trackId = playback?.trackId ?? null;
  const musicDrift = spotifyOn && prefs.drift === "music" && !tv;
  useEffect(() => {
    const previous = lastTrack.current;
    lastTrack.current = trackId;
    if (!musicDrift || !previous || !trackId || previous === trackId) return;
    if (Date.now() < settleUntil.current) return; // our own playlist switch
    setDriftSignal((n) => n + 1);
  }, [trackId, musicDrift]);

  const driftModes = useMemo<DriftMode[]>(
    () => (spotifyOn && !tv ? [...DRIFT_MODES, "music"] : DRIFT_MODES),
    [spotifyOn, tv],
  );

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

  const surprise = () => {
    const pool = surfList.filter((s) => s !== active);
    if (pool.length) open(pool[Math.floor(Math.random() * pool.length)]);
  };

  const glowSlug = active?.slug ?? hovered;
  const glow = streams.find((s) => s.slug === glowSlug)?.accent ?? spotify.color;

  return (
    <div className="dark relative isolate min-h-screen bg-[#07090c] text-white">
      <AmbientBackdrop phase={sky?.phase ?? "night"} accent={glow} />

      <LayoutGroup>
        <main className="relative z-10 mx-auto max-w-[1500px] px-5 pb-24 pt-8 sm:px-8 md:pt-12">
          <Link
            to="/"
            className="text-xs font-medium uppercase tracking-[0.18em] text-white/50 transition-colors hover:text-white"
          >
            cashjohnson.net
          </Link>

          <header className="mt-10 max-w-2xl md:mt-16">
            <h1 className="hero-rise text-5xl font-black tracking-tight sm:text-6xl md:text-7xl">
              Earth, live.
            </h1>
            <p className="hero-rise mt-4 text-base leading-relaxed text-white/70 sm:text-lg">
              Windows onto the coast, live. Lean into one, go fullscreen, and leave it running while
              you work.
            </p>
            <div className="hero-rise mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={surprise}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black transition-transform hover:scale-[1.03] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                <Shuffle className="h-4 w-4" />
                Surprise me
              </button>
              <button
                type="button"
                onClick={() => share()}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Share2 className="h-4 w-4" />
                Share
              </button>
              <button
                type="button"
                onClick={() => setLineupOpen(true)}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ListOrdered className="h-4 w-4" />
                Lineup
              </button>
              <button
                type="button"
                onClick={() => setJumpOpen(true)}
                aria-label="Jump to a channel (K)"
                title="Jump to a channel (K)"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Search className="h-4 w-4" />
              </button>
              <span className="text-xs text-white/45">
                {streams.length} windows
                {sky && ` · Monterey ${sky.time}, ${SKY_LABEL[sky.phase]}`}
              </span>
            </div>
          </header>

          <nav aria-label="Filter streams" className="mt-10 flex flex-wrap gap-2">
            {categories.map((c) => {
              const selected = c === filter;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFilter(c)}
                  className="relative h-9 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {selected && (
                    <motion.span
                      layoutId="earth-filter-pill"
                      className="absolute inset-0 rounded-full bg-white"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span
                    className={`relative ${selected ? "text-black" : "text-white/65 hover:text-white"}`}
                  >
                    {c}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="mt-6">
            <WindowWall
              streams={visible}
              channelOf={channelOf}
              host={env.host}
              canPreview={env.canPreview}
              liveThumbs={env.liveThumbs}
              preview={preview}
              paused={Boolean(active)}
              onHover={setHovered}
              onPreview={setPreview}
              onOpen={open}
            />
          </div>

          <p className="mt-10 hidden text-xs text-white/40 [@media(hover:hover)]:block">
            In a channel: scroll or use the arrow keys to surf, type a channel number, F for
            fullscreen, M for sound, D to drift, Esc to come back. Press K anywhere to jump to a
            channel.
          </p>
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
              drift={tv ? (tvDrift ?? 0) : prefs.drift === "music" && !spotifyOn ? 0 : prefs.drift}
              driftModes={driftModes}
              driftSignal={driftSignal}
              onMutedChange={setMuted}
              onDriftChange={setDrift}
              onSurf={surf}
              onJump={jump}
              onClose={close}
              onShare={share}
              hudExtras={
                <>
                  <FocusControl
                    timer={timer}
                    settings={prefs.timer}
                    onSettings={(t) => setEarthState({ timer: t })}
                  />
                  <SendToTv stream={active} />
                  {spotify.enabled && (
                    <SoundtrackPicker
                      stream={active}
                      connected={spotifyOn}
                      soundtrack={soundtrack}
                      onConnect={() => spotifyBeginLogin(active.slug)}
                      onDisconnect={spotify.disconnect}
                      onPick={(pick) => {
                        const next = { ...prefs.soundtracks };
                        if (pick) next[active.slug] = pick;
                        else delete next[active.slug];
                        setEarthState({ soundtracks: next });
                      }}
                    />
                  )}
                </>
              }
              ambientExtras={
                <>
                  <FocusAmbient timer={timer} tv={tv} />
                  {playback?.playing && (
                    <NowPlaying
                      title={playback.title}
                      artist={playback.artist}
                      color={spotify.color}
                      tv={tv}
                    />
                  )}
                </>
              }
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
