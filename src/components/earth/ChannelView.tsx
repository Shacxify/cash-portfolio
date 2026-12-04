import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { Stream } from "@/data/streams";
import type { DriftMode } from "@/lib/earth-store";
import { embedUrl } from "@/lib/stream-embed";
import { setYoutubeMuted } from "@/lib/youtube-control";
import { ChannelHud } from "./ChannelHud";
import { HlsVideo } from "./HlsVideo";

const ease = [0.16, 1, 0.3, 1] as const;
const IDLE_MS = 4000;
const SURF_COOLDOWN_MS = 650;
const DRIFT_FADE_MS = 2000;
const SURF_FADE_MS = 350;

type WebkitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

/** One stream filling the screen. Fades itself in once it has a picture. */
function StreamLayer({
  stream,
  host,
  muted,
  fadeMs,
  videoRef,
}: {
  stream: Stream;
  host: string;
  muted: boolean;
  fadeMs: number;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);

  // Embeds load muted; apply the wanted sound state once the player is up.
  useEffect(() => {
    if (!ready || stream.platform !== "youtube") return;
    const retry = setYoutubeMuted(iframeRef.current, muted);
    return () => window.clearTimeout(retry);
  }, [ready, muted, stream.platform]);

  const src = host ? embedUrl(stream, { mode: "channel", host }) : null;

  return (
    <div
      data-layer={stream.slug}
      className="absolute inset-0 bg-black transition-opacity ease-linear"
      style={{ opacity: ready ? 1 : 0, transitionDuration: `${fadeMs}ms` }}
    >
      {stream.platform === "hls" ? (
        offline ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-white/70">
            <p className="text-lg font-semibold text-white">This camera is offline right now</p>
            <p className="text-sm">
              Freeway cameras switch on and off. Try another channel, or check back later.
            </p>
          </div>
        ) : (
          <HlsVideo
            src={stream.url}
            playing
            muted={muted}
            videoRef={videoRef}
            onFrame={() => setReady(true)}
            onError={() => {
              setOffline(true);
              setReady(true);
            }}
            className="h-full w-full bg-black object-contain"
          />
        )
      ) : (
        src && (
          <iframe
            ref={iframeRef}
            src={src}
            title={`${stream.title} live stream`}
            tabIndex={-1}
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => window.setTimeout(() => setReady(true), 700)}
            className="pointer-events-none h-full w-full border-0"
          />
        )
      )}
    </div>
  );
}

type Props = {
  stream: Stream;
  channel: number;
  /** Highest channel number, for number-key entry. */
  channelCount: number;
  /** Page hostname, needed for Twitch embeds. Empty until mounted. */
  host: string;
  canSurf: boolean;
  /** TV mode: no controls, larger type. */
  tv: boolean;
  muted: boolean;
  drift: DriftMode;
  /** Drift modes this session can offer, in cycle order. */
  driftModes: DriftMode[];
  onMutedChange: (muted: boolean) => void;
  onDriftChange: (drift: DriftMode) => void;
  /** Bump this to drift to the next channel now (used by drift with music). */
  driftSignal?: number;
  onSurf: (step: 1 | -1) => void;
  onJump: (channel: number) => void;
  onClose: () => void;
  onShare: (stream: Stream) => void;
  hudExtras?: React.ReactNode;
  ambientExtras?: React.ReactNode;
};

/**
 * The channel view: a stream filling the screen that behaves like a TV.
 * A transparent layer over the embed receives every scroll, swipe, tap and
 * key, so the page (not the embed) owns the controls.
 */
export function ChannelView({
  stream,
  channel,
  channelCount,
  host,
  canSurf,
  tv,
  muted,
  drift,
  driftModes,
  onMutedChange,
  onDriftChange,
  driftSignal = 0,
  onSurf,
  onJump,
  onClose,
  onShare,
  hudExtras,
  ambientExtras,
}: Props) {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const idleTimer = useRef<number | undefined>(undefined);
  const lastSurf = useRef(0);
  const wheelSum = useRef(0);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const driftCut = useRef(false);
  const digitTimer = useRef<number | undefined>(undefined);

  const [openSlug] = useState(stream.slug);
  const [hudVisible, setHudVisible] = useState(!tv);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [digits, setDigits] = useState("");
  const [flash, setFlash] = useState(0);

  // Keep the outgoing stream underneath while the incoming one fades in.
  const [shown, setShown] = useState<{ current: Stream; previous: Stream | null; fadeMs: number }>({
    current: stream,
    previous: null,
    fadeMs: SURF_FADE_MS,
  });
  if (shown.current.slug !== stream.slug) {
    setShown({
      current: stream,
      previous: shown.current,
      fadeMs: driftCut.current ? DRIFT_FADE_MS : SURF_FADE_MS,
    });
  }

  // In TV mode only a tap or click brings the controls up.
  const wake = useCallback(
    (tap = false) => {
      if (tv && !tap) return;
      setHudVisible(true);
      window.clearTimeout(idleTimer.current);
      idleTimer.current = window.setTimeout(() => setHudVisible(false), IDLE_MS);
    },
    [tv],
  );

  // Mouse movement anywhere (including over menus) keeps the controls up.
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") wake();
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [wake]);

  const surf = useCallback(
    (step: 1 | -1) => {
      const now = Date.now();
      if (!canSurf || now - lastSurf.current < SURF_COOLDOWN_MS) return;
      lastSurf.current = now;
      driftCut.current = false;
      onSurf(step);
    },
    [canSurf, onSurf],
  );

  // On every channel change: static flicker (unless drifting), drop the old
  // layer once the new one has faded in, and show the controls briefly.
  useEffect(() => {
    if (!driftCut.current) setFlash((n) => n + 1);
    const fade = driftCut.current ? DRIFT_FADE_MS : SURF_FADE_MS;
    driftCut.current = false;
    wake();
    const id = window.setTimeout(
      () => setShown((s) => (s.previous ? { ...s, previous: null } : s)),
      fade + 2500,
    );
    return () => window.clearTimeout(id);
  }, [stream.slug, wake]);

  useEffect(() => () => window.clearTimeout(idleTimer.current), []);

  // Drift: move to the next channel on a timer, with a slow crossfade.
  useEffect(() => {
    if (typeof drift !== "number" || drift === 0 || !canSurf) return;
    const id = window.setTimeout(() => {
      driftCut.current = true;
      onSurf(1);
    }, drift * 60_000);
    return () => window.clearTimeout(id);
  }, [drift, canSurf, onSurf, stream.slug]);

  const lastSignal = useRef(driftSignal);
  useEffect(() => {
    if (driftSignal === lastSignal.current) return;
    lastSignal.current = driftSignal;
    if (!canSurf) return;
    driftCut.current = true;
    onSurf(1);
  }, [driftSignal, canSurf, onSurf]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (document.fullscreenEnabled) {
      // The whole page goes fullscreen so menus and dialogs still show.
      document.documentElement.requestFullscreen().catch(() => {});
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

  const cycleDrift = useCallback(() => {
    const i = driftModes.indexOf(drift);
    onDriftChange(driftModes[(i + 1) % driftModes.length]);
  }, [drift, driftModes, onDriftChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Keys typed into a menu or dialog opened over the channel are theirs.
      const target = e.target as HTMLElement | null;
      if (target && target !== document.body && !rootRef.current?.contains(target)) return;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      wake();
      if (e.key === "Escape") {
        if (!document.fullscreenElement) onClose();
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        surf(-1);
      } else if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        surf(1);
      } else if (e.key === "f" || e.key === "F") toggleFullscreen();
      else if (e.key === "m" || e.key === "M") onMutedChange(!muted);
      else if (e.key === "d" || e.key === "D") cycleDrift();
      else if (/^[0-9]$/.test(e.key)) {
        // Type a channel number, like a TV remote.
        setDigits((d) => {
          const next = (d + e.key).slice(-2);
          window.clearTimeout(digitTimer.current);
          digitTimer.current = window.setTimeout(() => {
            const n = Number(next);
            if (n >= 1 && n <= channelCount) onJump(n);
            setDigits("");
          }, 900);
          return next;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    channelCount,
    cycleDrift,
    muted,
    onClose,
    onJump,
    onMutedChange,
    surf,
    toggleFullscreen,
    wake,
  ]);

  // Lock page scroll and move focus into the view while it is open.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previous;
      window.clearTimeout(digitTimer.current);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  const onWheel = (e: React.WheelEvent) => {
    wheelSum.current += e.deltaY;
    if (Math.abs(wheelSum.current) > 80) {
      surf(wheelSum.current > 0 ? 1 : -1);
      wheelSum.current = 0;
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx)) {
      surf(dy < 0 ? 1 : -1); // swipe up for the next channel
    } else if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      // A tap toggles the controls.
      if (hudVisible) {
        window.clearTimeout(idleTimer.current);
        setHudVisible(false);
      } else wake(true);
    }
  };

  const layers = shown.previous ? [shown.previous, shown.current] : [shown.current];

  return (
    <motion.div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Channel ${channel}: ${stream.title}`}
      className={`fixed inset-0 z-50 bg-black ${hudVisible ? "" : "cursor-none"}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <motion.div
        layoutId={reduce ? undefined : `stream-${openSlug}`}
        transition={{ duration: 0.5, ease }}
        className="absolute inset-0 overflow-hidden bg-black"
      >
        {layers.map((s) => {
          const front = s.slug === shown.current.slug;
          return (
            <StreamLayer
              key={s.slug}
              stream={s}
              host={host}
              muted={muted || !front}
              fadeMs={shown.fadeMs}
              videoRef={front ? videoRef : undefined}
            />
          );
        })}
      </motion.div>

      {/* Gesture layer: sits over the embed and receives all input. */}
      <div
        data-gesture-layer
        className="absolute inset-0 z-10 touch-none"
        onWheel={onWheel}
        onPointerDown={(e) => {
          pointerStart.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={onPointerUp}
      />

      {/* TV static on a manual channel change */}
      {flash > 0 && (
        <div
          key={flash}
          aria-hidden
          className="earth-static pointer-events-none absolute inset-0 z-20"
        />
      )}

      {/* Channel number, top right, like a TV on-screen display */}
      <div
        key={`osd-${flash}-${digits}`}
        aria-hidden
        className="pointer-events-none absolute right-5 z-20 animate-out fade-out fill-mode-forwards font-mono text-4xl font-bold tabular-nums text-white delay-1000 duration-1000 [text-shadow:0_2px_12px_rgba(0,0,0,0.8)] sm:right-8 sm:text-6xl"
        style={{ top: hudVisible && !tv ? "7.5rem" : "1.5rem" }}
      >
        {digits ? `${digits.padStart(2, "-")}` : String(channel).padStart(2, "0")}
      </div>

      <ChannelHud
        stream={stream}
        channel={channel}
        visible={hudVisible}
        tv={tv}
        muted={muted}
        drift={drift}
        canSurf={canSurf}
        canFullscreen={canFullscreen}
        isFullscreen={isFullscreen}
        closeRef={closeRef}
        onToggleMuted={() => onMutedChange(!muted)}
        onCycleDrift={cycleDrift}
        onSurf={surf}
        onShare={() => onShare(stream)}
        onToggleFullscreen={toggleFullscreen}
        onClose={onClose}
        extras={hudExtras}
        ambientExtras={ambientExtras}
      />
    </motion.div>
  );
}
