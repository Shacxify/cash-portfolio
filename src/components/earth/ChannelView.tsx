import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutGrid,
  Maximize,
  Minimize,
  PictureInPicture2,
  Share2,
  Timer,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Stream } from "@/data/streams";
import { DRIFT_LABEL, type DriftMode } from "@/lib/earth-store";
import { embedUrl, watchLabel, watchUrl } from "@/lib/stream-embed";
import { setYoutubeMuted } from "@/lib/youtube-control";
import { AmbientClock, ToolRow, ToolsMenu } from "./ToolsMenu";
import { HlsVideo } from "./HlsVideo";

const ease = [0.16, 1, 0.3, 1] as const;
const IDLE_MS = 4000;
const SURF_COOLDOWN_MS = 650;
const DRIFT_FADE_MS = 2000;
const SURF_FADE_MS = 350;
// Longest the static stays up waiting for a stream that never reports a picture.
const STATIC_MAX_MS = 8000;

type WebkitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

/** One stream filling the screen. Fades itself in once it has a picture. */
function StreamLayer({
  stream,
  host,
  muted,
  fadeMs,
  front,
  onPicture,
  videoRef,
}: {
  stream: Stream;
  host: string;
  muted: boolean;
  fadeMs: number;
  /** This is the stream being watched, not the outgoing one underneath. */
  front: boolean;
  /** Called once this stream is the front one and has a picture. */
  onPicture: (slug: string) => void;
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

  useEffect(() => {
    if (ready && front) onPicture(stream.slug);
  }, [ready, front, onPicture, stream.slug]);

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
  /** TV mode: nothing but the stream and the clock until the screen is tapped. */
  tv: boolean;
  muted: boolean;
  drift: DriftMode;
  /** Drift modes on offer, in cycle order. */
  driftModes: DriftMode[];
  /** Keep the clock and place label up while idle. */
  hud: boolean;
  onMutedChange: (muted: boolean) => void;
  onDriftChange: (drift: DriftMode) => void;
  onHudChange: (hud: boolean) => void;
  onSurf: (step: 1 | -1) => void;
  onJump: (channel: number) => void;
  onClose: () => void;
  onShare: (stream: Stream) => void;
  /** Extra rows for the tools menu (focus timer, send to TV, lineup). */
  tools?: React.ReactNode;
  /** Extra lines under the idle clock (focus ring). */
  ambientExtras?: React.ReactNode;
  /** The info section, one scroll below the stream. */
  info: React.ReactNode;
};

type PipWindow = Window & {
  documentPictureInPicture?: {
    window: Window | null;
    requestWindow: (options: { width: number; height: number }) => Promise<Window>;
  };
};

/**
 * An expanded stream. The first screen is the stream at full frame; scrolling
 * down reveals its info, scrolling sideways moves to the next stream, and Esc
 * goes back to the tiles. A transparent layer over the embed receives every
 * gesture, so the page (not the embed) owns the controls, which all live in
 * one corner menu.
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
  hud,
  onMutedChange,
  onDriftChange,
  onHudChange,
  onSurf,
  onJump,
  onClose,
  onShare,
  tools,
  ambientExtras,
  info,
}: Props) {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const idleTimer = useRef<number | undefined>(undefined);
  const lastSurf = useRef(0);
  const wheelSum = useRef(0);
  const lastWheel = useRef(0);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const driftCut = useRef(false);
  const digitTimer = useRef<number | undefined>(undefined);

  const [openSlug] = useState(stream.slug);
  const [awake, setAwake] = useState(!tv);
  const [menuOpen, setMenuOpen] = useState(false);
  const [inInfo, setInInfo] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [canPip, setCanPip] = useState(false);
  const [digits, setDigits] = useState("");
  // TV static covers a manual stream change until the new stream has a picture.
  const [staticFor, setStaticFor] = useState<string | null>(stream.slug);
  const [pictured, setPictured] = useState<string | null>(null);

  // On a drift, keep the outgoing stream underneath while the incoming one
  // fades in. On a manual change the static covers the gap instead, so the
  // old picture never shows again after the cut.
  const [shown, setShown] = useState<{ current: Stream; previous: Stream | null; fadeMs: number }>({
    current: stream,
    previous: null,
    fadeMs: SURF_FADE_MS,
  });
  if (shown.current.slug !== stream.slug) {
    const crossfade = driftCut.current || Boolean(reduce);
    setShown({
      current: stream,
      previous: crossfade ? shown.current : null,
      fadeMs: driftCut.current ? DRIFT_FADE_MS : SURF_FADE_MS,
    });
    setStaticFor(driftCut.current ? null : stream.slug);
  }

  // Any input wakes the controls; a few still seconds put them away again.
  // In TV mode only a tap or click wakes them.
  const wake = useCallback(
    (tap = false) => {
      if (tv && !tap) return;
      setAwake(true);
      window.clearTimeout(idleTimer.current);
      idleTimer.current = window.setTimeout(() => setAwake(false), IDLE_MS);
    },
    [tv],
  );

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

  // On every stream change: drop the old layer once the new one has faded
  // in, and show the controls briefly.
  useEffect(() => {
    const fade = driftCut.current ? DRIFT_FADE_MS : SURF_FADE_MS;
    driftCut.current = false;
    wake();
    const id = window.setTimeout(
      () => setShown((s) => (s.previous ? { ...s, previous: null } : s)),
      fade + 2500,
    );
    const giveUp = window.setTimeout(() => setStaticFor(null), STATIC_MAX_MS);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(giveUp);
    };
  }, [stream.slug, wake]);

  useEffect(() => () => window.clearTimeout(idleTimer.current), []);

  // Drift: move to the next stream on a timer, with a slow crossfade.
  useEffect(() => {
    if (drift === 0 || !canSurf) return;
    const id = window.setTimeout(() => {
      driftCut.current = true;
      onSurf(1);
    }, drift * 60_000);
    return () => window.clearTimeout(id);
  }, [drift, canSurf, onSurf, stream.slug]);

  const scrollToInfo = useCallback(
    (toInfo: boolean) => {
      const el = scrollRef.current;
      el?.scrollTo({ top: toInfo ? el.clientHeight : 0, behavior: reduce ? "auto" : "smooth" });
    },
    [reduce],
  );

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

  // Picture in Picture. A <video> uses the standard kind. An embed cannot, so
  // it is opened in a small always-on-top window where the browser allows.
  const embedPip = stream.platform !== "hls";
  const pipSrc = host ? embedUrl(stream, { mode: "channel", host }) : null;
  const togglePip = useCallback(async () => {
    try {
      if (!embedPip) {
        if (document.pictureInPictureElement) await document.exitPictureInPicture();
        else await videoRef.current?.requestPictureInPicture();
        return;
      }
      const api = (window as PipWindow).documentPictureInPicture;
      if (!api || !pipSrc) return;
      if (api.window) return api.window.close();
      const pip = await api.requestWindow({ width: 480, height: 270 });
      pip.document.title = stream.title;
      pip.document.body.style.cssText = "margin:0;background:#000;overflow:hidden";
      const frame = pip.document.createElement("iframe");
      frame.src = pipSrc.replace("controls=0", "controls=1");
      frame.allow = "autoplay; encrypted-media";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.style.cssText = "border:0;width:100vw;height:100vh;display:block";
      pip.document.body.append(frame);
    } catch {
      // the browser refused (no user gesture, or not allowed here)
    }
  }, [embedPip, pipSrc, stream.title]);

  useEffect(() => {
    setCanFullscreen(
      document.fullscreenEnabled ||
        (stream.platform === "hls" && "webkitEnterFullscreen" in HTMLVideoElement.prototype),
    );
    setCanPip(
      stream.platform === "hls"
        ? Boolean(document.pictureInPictureEnabled)
        : "documentPictureInPicture" in window,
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
      // Keys typed into a dialog or popover opened over the stream are theirs.
      const target = e.target as HTMLElement | null;
      if (target && target !== document.body && !rootRef.current?.contains(target)) return;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      wake();
      if (e.key === "Escape") {
        if (menuOpen) {
          setMenuOpen(false);
          menuButtonRef.current?.focus();
        } else if (!document.fullscreenElement) onClose();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        surf(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        surf(1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        scrollToInfo(true);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        scrollToInfo(false);
      } else if (e.key === "f" || e.key === "F") toggleFullscreen();
      else if (e.key === "m" || e.key === "M") onMutedChange(!muted);
      else if (e.key === "d" || e.key === "D") cycleDrift();
      else if (e.key === "p" || e.key === "P") togglePip();
      else if (e.key === "h" || e.key === "H") onHudChange(!hud);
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
    hud,
    menuOpen,
    muted,
    onClose,
    onHudChange,
    onJump,
    onMutedChange,
    scrollToInfo,
    surf,
    toggleFullscreen,
    togglePip,
    wake,
  ]);

  // Lock page scroll, stop sideways swipes from navigating back, and move
  // focus into the view while it is open.
  useEffect(() => {
    const root = document.documentElement;
    const previous = { overflow: document.body.style.overflow, x: root.style.overscrollBehaviorX };
    document.body.style.overflow = "hidden";
    root.style.overscrollBehaviorX = "none";
    rootRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previous.overflow;
      root.style.overscrollBehaviorX = previous.x;
      window.clearTimeout(digitTimer.current);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  // Sideways scroll (trackpad, or Shift plus the wheel) changes stream.
  // Vertical scroll is left to the page, which scrolls down to the info.
  const onWheel = (e: React.WheelEvent) => {
    const sideways = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
    if (Math.abs(sideways) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
    // Count one continuous sideways push; a pause starts the count again.
    if (e.timeStamp - lastWheel.current > 250) wheelSum.current = 0;
    lastWheel.current = e.timeStamp;
    wheelSum.current += sideways;
    if (Math.abs(wheelSum.current) > 50) {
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
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
      surf(dx < 0 ? 1 : -1); // swipe left for the next stream
    } else if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      // A tap closes the menu, or toggles the controls.
      if (menuOpen) setMenuOpen(false);
      else if (awake) {
        window.clearTimeout(idleTimer.current);
        setAwake(false);
      } else wake(true);
    }
  };

  const layers = shown.previous ? [shown.previous, shown.current] : [shown.current];
  // Controls stay up while the menu is open or the info is on screen.
  const controls = awake || menuOpen || inInfo;
  const still = !controls;
  const tuning = !reduce && staticFor === shown.current.slug && pictured !== shown.current.slug;

  return (
    <motion.div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Channel ${channel}: ${stream.title}`}
      tabIndex={-1}
      onWheel={onWheel}
      className={`fixed inset-0 z-50 bg-black outline-none ${still ? "cursor-none" : ""}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div
        ref={scrollRef}
        data-channel-scroll
        onScroll={(e) => setInInfo(e.currentTarget.scrollTop > e.currentTarget.clientHeight * 0.5)}
        className="h-full snap-y snap-proximity overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:none]"
      >
        <section className="relative h-[100dvh] snap-start overflow-hidden">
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
                  front={front}
                  onPicture={setPictured}
                  videoRef={front ? videoRef : undefined}
                />
              );
            })}
          </motion.div>

          {/* Gesture layer: sits over the embed and receives all input. */}
          <div
            data-gesture-layer
            className="absolute inset-0 z-10 touch-pan-y"
            onPointerDown={(e) => {
              pointerStart.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              pointerStart.current = null;
            }}
          />

          {/* TV static on a manual stream change, until the picture is in */}
          <div
            aria-hidden
            data-static={tuning ? "on" : "off"}
            className="earth-static pointer-events-none absolute inset-0 z-20"
          />

          {/* Name of the stream, while the controls are up */}
          <div
            data-channel-title
            className={`pointer-events-none absolute left-0 top-0 z-20 p-4 transition-opacity duration-500 sm:p-6 ${controls && !tv ? "opacity-100" : "opacity-0"}`}
            style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}
          >
            <div className="rounded-2xl bg-black/60 px-4 py-2.5 backdrop-blur-md">
              <p className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                CH {digits ? digits.padStart(2, "-") : String(channel).padStart(2, "0")}
              </p>
              <p className="text-base font-semibold text-white">{stream.title}</p>
              <p className="text-xs text-white/60">{stream.location}</p>
            </div>
          </div>

          {/* The HUD: what stays on screen when the viewer is completely still */}
          <div
            className={`transition-opacity duration-700 ${(hud || tv) && still ? "opacity-100" : "opacity-0"}`}
          >
            <AmbientClock stream={stream} tv={tv}>
              {ambientExtras}
            </AmbientClock>
          </div>

          <button
            type="button"
            data-info-hint
            onClick={() => scrollToInfo(true)}
            tabIndex={controls ? 0 : -1}
            className={`absolute bottom-4 left-1/2 z-30 inline-flex h-10 -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/60 pl-4 pr-3 text-sm font-medium text-white backdrop-blur-md transition-opacity duration-500 hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:bottom-6 ${controls && !tv ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            About this stream
            <ChevronDown className="h-4 w-4" />
          </button>
        </section>

        <section className="snap-start">{info}</section>
      </div>

      <ToolsMenu
        visible={controls}
        open={menuOpen}
        onOpenChange={setMenuOpen}
        buttonRef={menuButtonRef}
      >
        <ToolRow
          label="Back to the tiles"
          icon={<LayoutGrid className="h-4 w-4" />}
          onClick={onClose}
        />
        <ToolRow
          label={hud ? "HUD on" : "HUD off"}
          icon={hud ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          active={hud}
          aria-pressed={hud}
          title="Keep the clock on screen when you are still (H)"
          onClick={() => onHudChange(!hud)}
        />
        <ToolRow
          label={watchLabel(stream)}
          icon={<ExternalLink className="h-4 w-4" />}
          href={watchUrl(stream)}
        />
        <ToolRow
          label="Share"
          icon={<Share2 className="h-4 w-4" />}
          onClick={() => onShare(stream)}
        />
        {tools}
        {canSurf && (
          <ToolRow
            label={DRIFT_LABEL[String(drift)]}
            icon={<Timer className="h-4 w-4" />}
            active={drift !== 0}
            title="Change stream on a timer (D)"
            onClick={cycleDrift}
          />
        )}
        {canPip && (
          <ToolRow
            label="Picture in Picture"
            icon={<PictureInPicture2 className="h-4 w-4" />}
            title="Picture in Picture (P)"
            onClick={togglePip}
          />
        )}
        {canFullscreen && (
          <ToolRow
            label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            icon={
              isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />
            }
            title="Fullscreen (F)"
            onClick={toggleFullscreen}
          />
        )}
        <ToolRow
          label={muted ? "Sound off" : "Sound on"}
          icon={muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          active={!muted}
          aria-pressed={!muted}
          title="Stream sound (M)"
          onClick={() => onMutedChange(!muted)}
        />
        {canSurf && (
          <div className="flex gap-1.5">
            <ToolRow
              label="Previous"
              icon={<ArrowLeft className="h-4 w-4" />}
              title="Previous stream (left arrow)"
              onClick={() => surf(-1)}
            />
            <ToolRow
              label="Next"
              icon={<ArrowRight className="h-4 w-4" />}
              title="Next stream (right arrow)"
              onClick={() => surf(1)}
            />
          </div>
        )}
      </ToolsMenu>
    </motion.div>
  );
}
