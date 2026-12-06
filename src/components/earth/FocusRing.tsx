import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { focusClock, type FocusTimer } from "@/hooks/use-focus-timer";

const PRESETS = [
  { focusMin: 25, breakMin: 5 },
  { focusMin: 50, breakMin: 10 },
  { focusMin: 15, breakMin: 3 },
];

export function FocusRing({ timer, size }: { timer: FocusTimer; size: number }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  const left = timer.totalMs ? timer.remainingMs / timer.totalMs : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="-rotate-90">
      <circle
        cx="12"
        cy="12"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="2.5"
      />
      <circle
        cx="12"
        cy="12"
        r={r}
        fill="none"
        stroke={timer.phase === "break" ? "#7dd3fc" : "currentColor"}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - left)}
        className="transition-[stroke-dashoffset] duration-500 ease-linear"
      />
    </svg>
  );
}

/** Focus timer settings in a popover, opened from a tools-menu row. */
export function FocusControl({
  timer,
  settings,
  onSettings,
  trigger,
}: {
  /** The button that opens the popover. */
  trigger: React.ReactElement;
  timer: FocusTimer;
  settings: { focusMin: number; breakMin: number };
  onSettings: (settings: { focusMin: number; breakMin: number }) => void;
}) {
  const pill =
    "h-9 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";
  return (
    <Popover>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        side="left"
        align="end"
        sideOffset={12}
        className="w-72 border-white/10 bg-neutral-950/95 text-white"
      >
        <p className="text-sm font-semibold">
          {timer.running ? (timer.phase === "focus" ? "Focusing" : "On a break") : "Focus timer"}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-white/60">
          When a break starts the channel changes and a chime plays. When focus resumes you come
          back to your channel.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const selected = p.focusMin === settings.focusMin && p.breakMin === settings.breakMin;
            return (
              <button
                key={p.focusMin}
                type="button"
                aria-pressed={selected}
                disabled={timer.running}
                onClick={() => onSettings(p)}
                className={`${pill} disabled:opacity-40 ${selected ? "bg-white text-black" : "bg-white/10 text-white hover:bg-white/20"}`}
              >
                {p.focusMin} / {p.breakMin}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={timer.running ? timer.stop : timer.start}
            className={`${pill} flex-1 bg-white text-black hover:bg-white/85`}
          >
            {timer.running ? "Stop" : `Start ${settings.focusMin} min focus`}
          </button>
          {timer.running && (
            <button
              type="button"
              onClick={timer.skip}
              className={`${pill} bg-white/10 text-white hover:bg-white/20`}
            >
              Skip to {timer.phase === "focus" ? "break" : "focus"}
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** The timer as it appears beside the ambient clock. */
export function FocusAmbient({ timer, tv }: { timer: FocusTimer; tv: boolean }) {
  if (!timer.running) return null;
  return (
    <div
      data-focus-ambient
      className={`flex items-center gap-2 pb-1 text-white/85 ${tv ? "text-xl" : "text-sm"}`}
    >
      <FocusRing timer={timer} size={tv ? 34 : 22} />
      <span className="tabular-nums">
        {timer.phase === "focus" ? "Focus" : "Break"} {focusClock(timer.remainingMs)}
      </span>
    </div>
  );
}
