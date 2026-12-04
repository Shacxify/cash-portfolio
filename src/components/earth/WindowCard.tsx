import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion, type Variants } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { Stream } from "@/data/streams";
import { embedUrl, isPlayable, thumbnailUrls } from "@/lib/stream-embed";
import { HlsVideo } from "./HlsVideo";

const ease = [0.16, 1, 0.3, 1] as const;
const PREVIEW_DELAY_MS = 600;

export type WindowSize = "l" | "m" | "s";

// Spans are in grid units that are each 16:9 plus a sill, so an n-by-n window
// keeps the same proportions as a single one.
const SPAN: Record<WindowSize, string> = {
  l: "col-span-2 row-span-2 md:col-span-3 md:row-span-3 xl:col-span-4 xl:row-span-4",
  m: "md:col-span-2 md:row-span-2",
  s: "",
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  shown: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: Math.min(index, 11) * 0.05, ease },
  }),
  gone: { opacity: 0, scale: 0.94, transition: { duration: 0.2 } },
};

type Props = {
  stream: Stream;
  index: number;
  size: WindowSize;
  /** Channel number shown on the sill. */
  channel: number;
  /** Page hostname, needed for Twitch embeds. Empty until mounted. */
  host: string;
  /** Hover previews are allowed on this device. */
  canPreview: boolean;
  /** Load a live frame for HLS windows (off for data saver). */
  liveThumbs: boolean;
  /** Play this window's stream right now (hover preview, or the featured window). */
  playing: boolean;
  onHover: (slug: string | null) => void;
  onPreview: (slug: string | null) => void;
  onOpen: (stream: Stream) => void;
};

/**
 * One stream, drawn as a window: a frame, glass with a reflection, a sill
 * carrying the label, and a scene that sits a little behind the frame and
 * shifts as the cursor moves across the wall (see WindowWall).
 */
export function WindowCard({
  stream,
  index,
  size,
  channel,
  host,
  canPreview,
  liveThumbs,
  playing,
  onHover,
  onPreview,
  onOpen,
}: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const inView = useInView(ref, { once: true, margin: "200px" });
  const timer = useRef<number | undefined>(undefined);

  const thumbs = thumbnailUrls(stream);
  const [thumbIndex, setThumbIndex] = useState(0);
  // HLS windows grab one live frame as a still, then release the video so a
  // wall of cameras never holds more than a couple of decoders at once.
  const snapRef = useRef<HTMLVideoElement | null>(null);
  const [poster, setPoster] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [frameLoaded, setFrameLoaded] = useState(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!playing) setFrameLoaded(false);
  }, [playing]);

  const onPointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") return;
    onHover(stream.slug);
    if (canPreview && isPlayable(stream)) {
      timer.current = window.setTimeout(() => onPreview(stream.slug), PREVIEW_DELAY_MS);
    }
  };

  const onPointerLeave = () => {
    window.clearTimeout(timer.current);
    onHover(null);
    onPreview(null);
  };

  const captureFrame = () => {
    const video = snapRef.current;
    if (!video || !video.videoWidth) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = Math.round((640 * video.videoHeight) / video.videoWidth);
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      setPoster(canvas.toDataURL("image/jpeg", 0.72));
    } catch {
      setPoster(""); // frame not readable; keep the fallback art
    }
  };

  const isHls = stream.platform === "hls";
  const iframeSrc = playing && host ? embedUrl(stream, { mode: "preview", host }) : null;
  const wantsSnapshot = isHls && liveThumbs && inView && poster === null && !offline && !playing;
  const big = size !== "s";

  return (
    <motion.li
      layout={!reduce}
      custom={index}
      variants={cardVariants}
      initial="hidden"
      animate="shown"
      exit="gone"
      className={`list-none ${SPAN[size]}`}
    >
      <motion.button
        ref={ref}
        type="button"
        data-stream-card
        data-size={size}
        aria-label={`Channel ${channel}: ${stream.title}, ${stream.location}. ${isPlayable(stream) ? "Play" : "Open in a new tab"}`}
        onClick={() => onOpen(stream)}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onFocus={() => onHover(stream.slug)}
        onBlur={() => onHover(null)}
        whileTap={reduce ? undefined : { scale: 0.98 }}
        className="group relative flex h-full w-full cursor-pointer flex-col text-left focus-visible:outline-none"
      >
        {/* Frame */}
        <div
          className="relative min-h-0 flex-1 rounded-md bg-gradient-to-b from-[#2b2f37] to-[#14161a] p-[5px] shadow-[0_10px_30px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] transition-shadow duration-500 group-focus-visible:ring-2 group-focus-visible:ring-white/80"
          style={{ ["--accent" as string]: stream.accent }}
        >
          {/* Light spilling out of the window on hover */}
          <div className="pointer-events-none absolute -inset-1 rounded-lg opacity-0 shadow-[0_0_44px_var(--accent)] transition-opacity duration-500 group-hover:opacity-40 group-focus-visible:opacity-40" />

          <motion.div
            layoutId={reduce ? undefined : `stream-${stream.slug}`}
            className="relative h-full w-full overflow-hidden rounded-[3px] bg-[#0b0d10]"
          >
            {/* Scene: oversized and offset against the cursor so it reads as
                being behind the glass. */}
            <div
              className="absolute -inset-[3%] transition-transform duration-500 ease-out [--zoom:1] group-hover:[--zoom:1.06]"
              style={{
                transform:
                  "translate3d(calc(var(--head-x, 0) * -3%), calc(var(--head-y, 0) * -3%), 0) scale(var(--zoom))",
              }}
            >
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{
                  background: `radial-gradient(120% 120% at 15% 0%, ${stream.accent}66, transparent 60%), radial-gradient(90% 90% at 100% 100%, ${stream.accent}33, transparent 60%), #0b0d10`,
                }}
              >
                <span
                  className={`select-none font-black tracking-tight text-white/15 ${big ? "text-5xl sm:text-7xl" : "text-2xl sm:text-3xl"}`}
                >
                  {stream.badge ?? stream.category}
                </span>
              </div>

              {thumbIndex < thumbs.length && (
                <img
                  src={thumbs[thumbIndex]}
                  alt=""
                  loading="lazy"
                  onError={() => setThumbIndex((i) => i + 1)}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}

              {poster && (
                <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
              )}

              {stream.platform === "hls" && wantsSnapshot && (
                <HlsVideo
                  src={stream.url}
                  playing={false}
                  videoRef={snapRef}
                  onFrame={captureFrame}
                  onError={() => setOffline(true)}
                  className="invisible absolute h-px w-px"
                />
              )}

              {stream.platform === "hls" && playing && (
                <HlsVideo
                  src={stream.url}
                  playing
                  onFrame={() => setFrameLoaded(true)}
                  onError={() => setOffline(true)}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${frameLoaded ? "opacity-100" : "opacity-0"}`}
                />
              )}

              {iframeSrc && (
                <iframe
                  src={iframeSrc}
                  title=""
                  aria-hidden
                  tabIndex={-1}
                  allow="autoplay; encrypted-media"
                  referrerPolicy="strict-origin-when-cross-origin"
                  onLoad={() => setFrameLoaded(true)}
                  className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity delay-700 duration-700 ${frameLoaded ? "opacity-100" : "opacity-0"}`}
                />
              )}
            </div>

            {/* Glass: depth shadow at the edges and a reflection that slides
                with the cursor. */}
            <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_28px_rgba(0,0,0,0.65)]" />
            <div
              className="pointer-events-none absolute inset-0 opacity-70 transition-opacity duration-500 group-hover:opacity-100"
              style={{
                background:
                  "linear-gradient(115deg, transparent 38%, rgba(255,255,255,0.07) 46%, rgba(255,255,255,0.02) 52%, transparent 60%)",
                backgroundSize: "220% 100%",
                backgroundPosition: "calc(50% + var(--head-x, 0) * 30%) 0",
              }}
            />

            <span className="pointer-events-none absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur">
              {offline ? (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-white/40" />
                  Offline
                </>
              ) : (
                <>
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75 motion-reduce:animate-none" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-500" />
                  </span>
                  Live
                </>
              )}
            </span>
          </motion.div>
        </div>

        {/* Sill */}
        <div className="relative -mx-1 flex h-10 shrink-0 items-center gap-2.5 rounded-b-md bg-gradient-to-b from-[#262a31] to-[#121417] px-3 shadow-[0_8px_16px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.1)]">
          <span className="font-mono text-[10px] tabular-nums text-white/40">
            {String(channel).padStart(2, "0")}
          </span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-tight text-white">
            {stream.title}
            <span
              className={`ml-2 font-normal text-white/45 ${big ? "hidden sm:inline" : "hidden"}`}
            >
              {stream.location}
            </span>
          </span>
          {isPlayable(stream) ? (
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: stream.accent }} />
          ) : (
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-white/60" />
          )}
        </div>
      </motion.button>
    </motion.li>
  );
}
