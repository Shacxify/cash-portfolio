import { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type Variants,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { Stream } from "@/data/streams";
import { embedUrl, isPlayable, thumbnailUrls } from "@/lib/stream-embed";
import { HlsVideo } from "./HlsVideo";

const ease = [0.16, 1, 0.3, 1] as const;
const MAX_TILT_DEG = 5;
const PREVIEW_DELAY_MS = 600;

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
  /** Page hostname, needed for Twitch embeds. Empty until mounted. */
  host: string;
  /** Hover previews are allowed on this device. */
  canPreview: boolean;
  /** Load a live frame for HLS cards (off for data saver). */
  liveThumbs: boolean;
  previewing: boolean;
  /** This stream is open in the player, which now owns the shared media element. */
  active: boolean;
  onHover: (slug: string | null) => void;
  onPreview: (slug: string | null) => void;
  onOpen: (stream: Stream) => void;
};

export function StreamCard({
  stream,
  index,
  host,
  canPreview,
  liveThumbs,
  previewing,
  active,
  onHover,
  onPreview,
  onOpen,
}: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const inView = useInView(ref, { once: true, margin: "200px" });
  const timer = useRef<number | undefined>(undefined);
  const rotX = useMotionValue(0);
  const rotY = useMotionValue(0);
  const rotateX = useSpring(rotX, { stiffness: 200, damping: 20 });
  const rotateY = useSpring(rotY, { stiffness: 200, damping: 20 });

  const thumbs = thumbnailUrls(stream);
  const [thumbIndex, setThumbIndex] = useState(0);
  // HLS cards grab one live frame as a still, then release the video so a grid
  // of cameras never holds more than a couple of decoders at once.
  const snapRef = useRef<HTMLVideoElement | null>(null);
  const [poster, setPoster] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [frameLoaded, setFrameLoaded] = useState(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    // Spotlight position is a CSS variable so moving it never re-renders React.
    ref.current.style.setProperty("--spot-x", `${px * 100}%`);
    ref.current.style.setProperty("--spot-y", `${py * 100}%`);
    if (reduce) return;
    rotY.set((px - 0.5) * 2 * MAX_TILT_DEG);
    rotX.set(-(py - 0.5) * 2 * MAX_TILT_DEG);
  };

  const onPointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") return;
    onHover(stream.slug);
    if (canPreview && isPlayable(stream)) {
      timer.current = window.setTimeout(() => onPreview(stream.slug), PREVIEW_DELAY_MS);
    }
  };

  const onPointerLeave = () => {
    window.clearTimeout(timer.current);
    rotX.set(0);
    rotY.set(0);
    setFrameLoaded(false);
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
  const previewSrc = previewing && host ? embedUrl(stream, { preview: true, host }) : null;
  const wantsSnapshot = isHls && liveThumbs && inView && poster === null && !offline && !previewing;

  return (
    <motion.li
      layout={!reduce}
      custom={index}
      variants={cardVariants}
      initial="hidden"
      animate="shown"
      exit="gone"
      className="list-none"
      style={{ perspective: 1000 }}
    >
      <motion.button
        ref={ref}
        type="button"
        data-stream-card
        aria-label={`${stream.title}, ${stream.location}. ${isPlayable(stream) ? "Play" : "Open in a new tab"}`}
        onClick={() => onOpen(stream)}
        onPointerMove={onPointerMove}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onFocus={() => onHover(stream.slug)}
        onBlur={() => onHover(null)}
        whileTap={reduce ? undefined : { scale: 0.97 }}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="group relative block w-full cursor-pointer overflow-hidden rounded-2xl bg-[#101318] text-left shadow-lg ring-1 ring-white/10 transition-shadow duration-500 hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
      >
        <motion.div
          layoutId={reduce ? undefined : `stream-${stream.slug}`}
          className="relative aspect-video overflow-hidden"
          style={{ opacity: active ? 0 : 1 }}
        >
          {/* Fallback art, visible until (or unless) real imagery loads */}
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{
              background: `radial-gradient(120% 120% at 15% 0%, ${stream.accent}66, transparent 60%), radial-gradient(90% 90% at 100% 100%, ${stream.accent}33, transparent 60%), #0b0d10`,
            }}
          >
            <span className="select-none text-4xl font-black tracking-tight text-white/15 sm:text-5xl">
              {stream.badge ?? stream.category}
            </span>
          </div>

          {thumbIndex < thumbs.length && (
            <img
              src={thumbs[thumbIndex]}
              alt=""
              loading="lazy"
              onError={() => setThumbIndex((i) => i + 1)}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          )}

          {poster && (
            <img
              src={poster}
              alt=""
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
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

          {stream.platform === "hls" && previewing && (
            <HlsVideo
              src={stream.url}
              playing
              onFrame={() => setFrameLoaded(true)}
              onError={() => setOffline(true)}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${frameLoaded ? "opacity-100" : "opacity-0"}`}
            />
          )}

          {previewSrc && (
            <iframe
              src={previewSrc}
              title=""
              aria-hidden
              tabIndex={-1}
              allow="autoplay; encrypted-media"
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => setFrameLoaded(true)}
              className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity delay-700 duration-700 ${frameLoaded ? "opacity-100" : "opacity-0"}`}
            />
          )}
        </motion.div>

        {/* Cursor spotlight, tinted with the stream's accent */}
        <div
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(380px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${stream.accent}40, transparent 60%)`,
            mixBlendMode: "screen",
          }}
        />

        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur">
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
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-semibold tracking-tight text-white">
              {stream.title}
            </h3>
            <p className="truncate text-xs text-white/55">{stream.location}</p>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-white/60">
            <span className="h-2 w-2 rounded-full" style={{ background: stream.accent }} />
            {stream.category}
            {!isPlayable(stream) && <ArrowUpRight className="h-3.5 w-3.5" />}
          </span>
        </div>
      </motion.button>
    </motion.li>
  );
}
