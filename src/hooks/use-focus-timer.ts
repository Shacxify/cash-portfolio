import { useCallback, useEffect, useRef, useState } from "react";

export type FocusPhase = "focus" | "break";

export type FocusTimer = {
  running: boolean;
  phase: FocusPhase;
  remainingMs: number;
  totalMs: number;
  start: () => void;
  stop: () => void;
  /** End the current phase now. */
  skip: () => void;
};

/** Minutes and seconds left, as m:ss. */
export function focusClock(ms: number) {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * A focus and break cycle that repeats until stopped. `onPhase` fires each
 * time a new phase begins after the first, and with "focus" when stopped
 * during a break, so the caller can put things back.
 */
export function useFocusTimer(
  focusMin: number,
  breakMin: number,
  onPhase: (phase: FocusPhase) => void,
): FocusTimer {
  const [run, setRun] = useState<{ phase: FocusPhase; endsAt: number } | null>(null);
  const [now, setNow] = useState(0);
  const onPhaseRef = useRef(onPhase);
  useEffect(() => {
    onPhaseRef.current = onPhase;
  }, [onPhase]);

  const lengthMs = useCallback(
    (phase: FocusPhase) => (phase === "focus" ? focusMin : breakMin) * 60_000,
    [focusMin, breakMin],
  );

  const advance = useCallback(
    (from: FocusPhase) => {
      const next: FocusPhase = from === "focus" ? "break" : "focus";
      const t = Date.now();
      setRun({ phase: next, endsAt: t + lengthMs(next) });
      setNow(t);
      onPhaseRef.current(next);
    },
    [lengthMs],
  );

  useEffect(() => {
    if (!run) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      if (t >= run.endsAt) advance(run.phase);
      else setNow(t);
    }, 500);
    return () => window.clearInterval(id);
  }, [run, advance]);

  const start = useCallback(() => {
    const t = Date.now();
    setRun({ phase: "focus", endsAt: t + lengthMs("focus") });
    setNow(t);
  }, [lengthMs]);

  const stop = useCallback(() => {
    setRun((r) => {
      if (r?.phase === "break") onPhaseRef.current("focus");
      return null;
    });
  }, []);

  const skip = useCallback(() => {
    if (run) advance(run.phase);
  }, [run, advance]);

  const phase = run?.phase ?? "focus";
  return {
    running: Boolean(run),
    phase,
    remainingMs: run ? Math.max(0, run.endsAt - now) : lengthMs("focus"),
    totalMs: lengthMs(phase),
    start,
    stop,
    skip,
  };
}
