import { memo, useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import type { Stream } from "@/data/streams";
import { embedUrl, isPlayable, thumbnailUrls } from "@/lib/stream-embed";
import { HlsVideo } from "./HlsVideo";

const ease = [0.16, 1, 0.3, 1] as const;

type Props = {
  stream: Stream;
  index: number;
  channel: number;
  /** Page hostname, needed for Twitch embeds. Empty until mounted. */
  host: string;
  /** Load a live frame for HLS tiles (off for data saver). */
  liveThumbs: boolean;
  /** Play this tile's stream right now (it has been lifted off the mound). */
  playing: boolean;
  onOpen: (stream: Stream) => void;
};

/**
 * One stream as a plain rectangle of picture. TileField moves it: the button's
 * transform and the --h (height on the mound), --l (lift) and --b (brightness)
 * variables are written from its animation loop, not from React.
 */
export const Tile = memo(function Tile({
  stream,
  index,
  channel,
  host,
  liveThumbs,
  playing,
  onOpen,
}: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLLIElement>(null);
  const inView = useInView(ref, { once: true, margin: "200px" });

  const thumbs = thumbnailUrls(stream);
  const [thumbIndex, setThumbIndex] = useState(0);
  // HLS tiles grab one live frame as a still, then release the video so the
  // page never holds more than a couple of decoders at once.
  const snapRef = useRef<HTMLVideoElement | null>(null);
  const [poster, setPoster] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [frameLoaded, setFrameLoaded] = useState(false);

  useEffect(() => {
    if (!playing) setFrameLoaded(false);
  }, [playing]);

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

  return (
    <motion.li
      ref={ref}
      data-tile-cell
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: Math.min(index, 20) * 0.025, ease }}
      className="relative aspect-video list-none"
      style={{ width: "var(--tile-w)" }}
    >
      <button
        type="button"
        data-tile={stream.slug}
        aria-label={`Channel ${channel}: ${stream.title}, ${stream.location}. ${isPlayable(stream) ? "Play" : "Open in a new tab"}`}
        onClick={() => onOpen(stream)}
        className="group absolute inset-0 cursor-pointer will-change-transform focus-visible:outline-none"
        style={{ filter: "brightness(var(--b, 1))" }}
      >
        {/* Shadow that grows as the tile rises */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-lg shadow-[0_18px_40px_rgba(0,0,0,0.7)]"
          style={{ opacity: "calc(var(--h, 0) * 0.9 + var(--l, 0))" }}
        />
        <motion.div
          layoutId={reduce ? undefined : `stream-${stream.slug}`}
          className="absolute inset-0 overflow-hidden rounded-lg bg-[#0b0d10] ring-white/80 group-focus-visible:ring-2 motion-reduce:group-hover:ring-2"
        >
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{
              background: `radial-gradient(120% 120% at 15% 0%, ${stream.accent}66, transparent 60%), radial-gradient(90% 90% at 100% 100%, ${stream.accent}33, transparent 60%), #0b0d10`,
            }}
          >
            <span className="select-none text-xl font-black tracking-tight text-white/15">
              {stream.badge ?? stream.category}
            </span>
          </div>

          {thumbIndex < thumbs.length && (
            <img
              src={thumbs[thumbIndex]}
              alt=""
              loading="lazy"
              draggable={false}
              onError={() => setThumbIndex((i) => i + 1)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}

          {poster && (
            <img
              src={poster}
              alt=""
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover"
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

          {/* Name, only on the tile at the top of the mound */}
          <span
            className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/85 to-transparent px-2 pb-1.5 pt-5 text-left text-[9px] font-semibold tracking-tight text-white group-focus-visible:!opacity-100"
            style={{ opacity: "calc((var(--h, 0) - 0.8) * 6)" }}
          >
            {stream.title}
            {offline && <span className="ml-1.5 font-normal text-white/60">offline</span>}
          </span>
        </motion.div>
      </button>
    </motion.li>
  );
});
