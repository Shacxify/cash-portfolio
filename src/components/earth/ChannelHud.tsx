import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Maximize,
  Minimize,
  Share2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { Stream } from "@/data/streams";
import { DRIFT_LABEL, type DriftMode } from "@/lib/earth-store";
import { watchLabel, watchUrl } from "@/lib/stream-embed";

export function HudButton({
  label,
  onClick,
  children,
  href,
  active,
  className = "",
  buttonRef,
}: {
  label: string;
  onClick?: () => void;
  children: React.ReactNode;
  href?: string;
  active?: boolean;
  className?: string;
  buttonRef?: React.Ref<HTMLButtonElement>;
}) {
  const classes = `inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium backdrop-blur transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${active ? "bg-white text-black hover:bg-white/85" : "bg-white/10 text-white hover:bg-white/25"} ${className}`;
  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        title={label}
        className={classes}
      >
        {children}
      </a>
    );
  }
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onClick}
      className={classes}
    >
      {children}
    </button>
  );
}

function useClock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const update = () =>
      setTime(
        new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(
          new Date(),
        ),
      );
    update();
    const id = window.setInterval(update, 5000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

type Props = {
  stream: Stream;
  channel: number;
  /** Controls are showing. When false only the ambient clock remains. */
  visible: boolean;
  /** TV mode: never show controls, and use larger type. */
  tv: boolean;
  muted: boolean;
  drift: DriftMode;
  canSurf: boolean;
  canFullscreen: boolean;
  isFullscreen: boolean;
  closeRef: React.Ref<HTMLButtonElement>;
  onToggleMuted: () => void;
  onCycleDrift: () => void;
  onSurf: (step: 1 | -1) => void;
  onShare: () => void;
  onToggleFullscreen: () => void;
  onClose: () => void;
  /** Extra control buttons (focus timer, send to TV, soundtrack). */
  extras?: React.ReactNode;
  /** Extra items beside the ambient clock (focus ring, now playing). */
  ambientExtras?: React.ReactNode;
};

/** Everything drawn over the stream: the control bar and the ambient clock. */
export function ChannelHud({
  stream,
  channel,
  visible,
  tv,
  muted,
  drift,
  canSurf,
  canFullscreen,
  isFullscreen,
  closeRef,
  onToggleMuted,
  onCycleDrift,
  onSurf,
  onShare,
  onToggleFullscreen,
  onClose,
  extras,
  ambientExtras,
}: Props) {
  const time = useClock();

  return (
    <>
      {/* Control bar */}
      <div
        data-hud
        className={`absolute inset-x-0 top-0 z-30 transition-opacity duration-500 ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`}
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="flex flex-col gap-3 bg-gradient-to-b from-black/85 via-black/50 to-transparent px-3 pb-10 pt-3 sm:flex-row sm:items-start sm:justify-between sm:px-5">
          <div className="min-w-0">
            <p className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              CH {String(channel).padStart(2, "0")}
            </p>
            <h2 className="truncate text-base font-semibold text-white sm:text-lg">
              {stream.title}
            </h2>
            <p className="truncate text-xs text-white/60">{stream.location}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end sm:gap-2">
            {canSurf && (
              <span className="hidden items-center gap-1.5 [@media(hover:hover)]:flex sm:gap-2">
                <HudButton label="Previous channel (up arrow)" onClick={() => onSurf(-1)}>
                  <ChevronUp className="h-5 w-5" />
                </HudButton>
                <HudButton label="Next channel (down arrow)" onClick={() => onSurf(1)}>
                  <ChevronDown className="h-5 w-5" />
                </HudButton>
              </span>
            )}
            <HudButton
              label={muted ? "Turn stream sound on (M)" : "Mute stream (M)"}
              onClick={onToggleMuted}
              active={!muted}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </HudButton>
            {canSurf && (
              <HudButton
                label={`${DRIFT_LABEL[String(drift)]}. Click to change (D)`}
                onClick={onCycleDrift}
                active={drift !== 0}
              >
                <span className="whitespace-nowrap text-xs">{DRIFT_LABEL[String(drift)]}</span>
              </HudButton>
            )}
            {extras}
            <HudButton label="Share this channel" onClick={onShare}>
              <Share2 className="h-4 w-4" />
            </HudButton>
            <HudButton label={watchLabel(stream)} href={watchUrl(stream)}>
              <ExternalLink className="h-4 w-4" />
            </HudButton>
            {canFullscreen && (
              <HudButton
                label={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"}
                onClick={onToggleFullscreen}
              >
                {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              </HudButton>
            )}
            <button
              ref={closeRef}
              type="button"
              aria-label="Back to the wall (Esc)"
              title="Back to the wall (Esc)"
              onClick={onClose}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition-colors hover:bg-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Ambient clock: stays when the controls fade */}
      <div
        className="pointer-events-none absolute bottom-0 right-0 z-20 p-5 pr-20 sm:p-8 sm:pr-24"
        style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
      >
        <div className="earth-wander flex flex-row-reverse items-end gap-5 [text-shadow:0_2px_18px_rgba(0,0,0,0.75)]">
          <div className="text-right">
            <p
              data-ambient-clock
              className={`font-extralight tabular-nums leading-none tracking-tight text-white/90 ${tv ? "text-7xl md:text-9xl" : "text-5xl sm:text-7xl"}`}
            >
              {time}
            </p>
            <p
              className={`mt-2 text-white/70 transition-opacity duration-700 ${tv ? "text-lg md:text-2xl" : "text-sm"} ${visible ? "opacity-0" : "opacity-100"}`}
            >
              {stream.title} · {stream.location}
            </p>
          </div>
          {ambientExtras}
        </div>
      </div>
    </>
  );
}
