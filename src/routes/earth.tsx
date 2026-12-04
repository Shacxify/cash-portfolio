import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { Share2, Shuffle } from "lucide-react";
import { Toaster, toast } from "sonner";
import { AmbientBackdrop } from "@/components/earth/AmbientBackdrop";
import { StreamCard } from "@/components/earth/StreamCard";
import { StreamPlayer } from "@/components/earth/StreamPlayer";
import { streams, type Stream } from "@/data/streams";
import { isPlayable, watchUrl } from "@/lib/stream-embed";

const TITLE = "Earth, live";
const DESCRIPTION =
  "Live cams to keep on in the background: the Monterey Bay Aquarium tanks and Bay Area highway cameras. Pick one and go fullscreen.";
const URL = "https://cashjohnson.net/earth";
const DEFAULT_GLOW = "#2F7FD1";
const ALL = "All";

export const Route = createFileRoute("/earth")({
  validateSearch: (search: Record<string, unknown>): { s?: string } =>
    typeof search.s === "string" && search.s ? { s: search.s } : {},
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
const playable = streams.filter(isPlayable);

type Env = { host: string; canPreview: boolean; liveThumbs: boolean };

function EarthPage() {
  const { s: activeSlug } = Route.useSearch();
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

  const active = playable.find((s) => s.slug === activeSlug);
  const visible = useMemo(
    () => (filter === ALL ? streams : streams.filter((s) => s.category === filter)),
    [filter],
  );
  // Left/right in the player walks the filtered list when the stream is in it.
  const surfList = useMemo(() => {
    const list = visible.filter(isPlayable);
    return active && !list.includes(active) ? playable : list;
  }, [visible, active]);

  const open = useCallback(
    (stream: Stream, replace = false) => {
      if (!isPlayable(stream)) {
        window.open(watchUrl(stream), "_blank", "noopener,noreferrer");
        return;
      }
      setPreview(null);
      navigate({ search: { s: stream.slug }, resetScroll: false, replace });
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
  const prev = useCallback(() => surf(-1), [surf]);
  const next = useCallback(() => surf(1), [surf]);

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

  // Arrow keys move between cards; Enter and Space are native button behavior.
  const onGridKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    const cards = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-stream-card]"));
    const i = cards.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const columns = getComputedStyle(e.currentTarget).gridTemplateColumns.split(" ").length;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[e.key]!;
    const target = cards[i + step];
    if (target) {
      e.preventDefault();
      target.focus();
    }
  };

  const glowSlug = active?.slug ?? hovered;
  const glow = streams.find((s) => s.slug === glowSlug)?.accent ?? DEFAULT_GLOW;

  return (
    <div className="dark relative isolate min-h-screen bg-[#07090c] text-white">
      <AmbientBackdrop color={glow} />

      <LayoutGroup>
        <main className="relative z-10 mx-auto max-w-7xl px-5 pb-24 pt-8 sm:px-8 md:pt-12">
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
              The live cams I keep on while I study. Pick one, go fullscreen, and leave it running.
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
              <span className="text-xs text-white/45">{streams.length} streams</span>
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

          <ul
            onKeyDown={onGridKeyDown}
            className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
          >
            <AnimatePresence mode="popLayout">
              {visible.map((stream, i) => (
                <StreamCard
                  key={stream.slug}
                  stream={stream}
                  index={i}
                  host={env.host}
                  canPreview={env.canPreview && !active}
                  liveThumbs={env.liveThumbs}
                  previewing={preview === stream.slug && !active}
                  active={active?.slug === stream.slug}
                  onHover={setHovered}
                  onPreview={setPreview}
                  onOpen={open}
                />
              ))}
            </AnimatePresence>
          </ul>

          <p className="mt-10 hidden text-xs text-white/40 [@media(hover:hover)]:block">
            In the player: F for fullscreen, left and right arrows to switch streams, Esc to close.
          </p>
        </main>

        <AnimatePresence>
          {active && (
            <StreamPlayer
              key="player"
              stream={active}
              host={env.host}
              canSurf={surfList.length > 1}
              onClose={close}
              onPrev={prev}
              onNext={next}
              onShare={share}
            />
          )}
        </AnimatePresence>
      </LayoutGroup>

      <Toaster theme="dark" position="bottom-center" />
    </div>
  );
}
