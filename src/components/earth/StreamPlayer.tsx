import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, type PanInfo } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Maximize,
  Minimize,
  Share2,
  X,
} from "lucide-react";
import type { Stream } from "@/data/streams";
import { embedUrl, watchLabel, watchUrl } from "@/lib/stream-embed";
import { HlsVideo } from "./HlsVideo";

const ease = [0.16, 1, 0.3, 1] as const;
const IDLE_MS = 3000;

type Props = {
  stream: Stream;
  /** Page hostname, needed for Twitch embeds. Empty until mounted. */
  host: string;
  canSurf: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onShare: (stream: Stream) => void;
};

type WebkitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

function ControlButton({
  label,
  onClick,
  children,
  href,
}: {
  label: string;
  onClick?: () => void;
  children: React.ReactNode;
  href?: string;
}) {
  const className =
    "inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-full bg-white/10 px-3 text-sm font-medium text-white backdrop-blur transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";
  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        title={label}
        className={className}
      >
        {children}
      </a>
    );
  }
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={className}>
      {children}
    </button>
  );
}

export function StreamPlayer({ stream, host, canSurf, onClose, onPrev, onNext, onShare }: Props) {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const idleTimer = useRef<number | undefined>(undefined);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [offline, setOffline] = useState(false);

  // Controls show on any activity, then fade so the stream fills the screen.
  const wake = useCallback(() => {
    setControlsVisible(true);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setControlsVisible(false), IDLE_MS);
  }, []);

  useEffect(() => {
    wake();
    setOffline(false);
    return () => window.clearTimeout(idleTimer.current);
  }, [stream.slug, wake]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (document.fullscreenEnabled) {
      rootRef.current?.requestFullscreen().catch(() => {});
    } else {
      // iPhone Safari only allows fullscreen on the <video> element itself.
      (videoRef.current as WebkitVideo | null)?.webkitEnterFullscreen?.();
    }
  }, []);

  useEffect(() => {
    setCanFullscreen(
      document.fullscreenEnabled ||
        (stream.platform === "hls" && "webkitEnterFullscreen" in HTMLVideoElement.prototype),
    );
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [stream.platform]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      wake();
      if (e.key === "Escape" && !document.fullscreenElement) onClose();
      else if (e.key === "f" || e.key === "F") toggleFullscreen();
      else if (e.key === "ArrowLeft" && canSurf) onPrev();
      else if (e.key === "ArrowRight" && canSurf) onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canSurf, onClose, onNext, onPrev, toggleFullscreen, wake]);

  // Lock page scroll and move focus into the player while it is open.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previous;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  const onPanEnd = (_e: PointerEvent, info: PanInfo) => {
    if (info.offset.y > 70 && Math.abs(info.offset.x) < 80) onClose();
  };

  const iframeSrc = host ? embedUrl(stream, { preview: false, host }) : null;

  return (
    <motion.div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${stream.title} live stream`}
      className="fixed inset-0 z-50 bg-black"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onPointerMove={wake}
    >
      <motion.div
        layoutId={reduce ? undefined : `stream-${stream.slug}`}
        transition={{ duration: 0.5, ease }}
        className="absolute inset-0 overflow-hidden bg-black"
      >
        {stream.platform === "hls" ? (
          offline ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-white/70">
              <p className="text-lg font-semibold text-white">This camera is offline right now</p>
              <p className="text-sm">
                Freeway cameras switch on and off. Try another, or check back later.
              </p>
            </div>
          ) : (
            <HlsVideo
              key={stream.slug}
              src={stream.url}
              playing
              controls
              videoRef={videoRef}
              onError={() => setOffline(true)}
              className="h-full w-full bg-black object-contain"
            />
          )
        ) : (
          iframeSrc && (
            <iframe
              key={stream.slug}
              src={iframeSrc}
              title={`${stream.title} live stream`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="h-full w-full border-0"
            />
          )
        )}
      </motion.div>

      {/* Top bar. It always catches the pointer, so moving to the top edge or
          tapping there brings the controls back even though the embed below
          swallows pointer events. Drag it down on a phone to close. */}
      <motion.div
        onPanEnd={onPanEnd}
        onPointerDown={wake}
        className="absolute inset-x-0 top-0 touch-none"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div
          className={`flex items-center justify-between gap-3 bg-gradient-to-b from-black/80 to-transparent px-3 pb-8 pt-3 transition-opacity duration-500 sm:px-5 ${controlsVisible ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              Live
            </p>
            <h2 className="truncate text-base font-semibold text-white sm:text-lg">
              {stream.title}
            </h2>
            <p className="truncate text-xs text-white/60">{stream.location}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {canSurf && (
              <>
                <ControlButton label="Previous stream (left arrow)" onClick={onPrev}>
                  <ChevronLeft className="h-5 w-5" />
                </ControlButton>
                <ControlButton label="Next stream (right arrow)" onClick={onNext}>
                  <ChevronRight className="h-5 w-5" />
                </ControlButton>
              </>
            )}
            <ControlButton label="Share this stream" onClick={() => onShare(stream)}>
              <Share2 className="h-4 w-4" />
            </ControlButton>
            <ControlButton label={watchLabel(stream)} href={watchUrl(stream)}>
              <ExternalLink className="h-4 w-4" />
              <span className="hidden lg:inline">{watchLabel(stream)}</span>
            </ControlButton>
            {canFullscreen && (
              <ControlButton
                label={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"}
                onClick={toggleFullscreen}
              >
                {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              </ControlButton>
            )}
            <button
              ref={closeRef}
              type="button"
              aria-label="Close player (Esc)"
              title="Close (Esc)"
              onClick={onClose}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition-colors hover:bg-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
