import { useSyncExternalStore } from "react";
import type { Stream } from "@/data/streams";

// Per-device preferences for /earth, kept in localStorage: channel order,
// pins, the last channel watched, drift and focus-timer settings.

export type DriftMode = 0 | 2 | 5 | 10 | "music";

export const DRIFT_LABEL: Record<string, string> = {
  0: "Drift off",
  2: "Drift 2 min",
  5: "Drift 5 min",
  10: "Drift 10 min",
  music: "Drift with music",
};

export type EarthState = {
  /** Slugs in the visitor's preferred order. Streams not listed keep data order. */
  order: string[];
  pinned: string[];
  last: string | null;
  drift: DriftMode;
  muted: boolean;
  timer: { focusMin: number; breakMin: number };
  /** Spotify playlist assigned to a stream, keyed by slug. */
  soundtracks: Record<string, { uri: string; name: string }>;
};

const KEY = "earth:v1";
const DEFAULTS: EarthState = {
  order: [],
  pinned: [],
  last: null,
  drift: 0,
  muted: true,
  timer: { focusMin: 25, breakMin: 5 },
  soundtracks: {},
};

let state = DEFAULTS;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    // unreadable or blocked storage: run with defaults
  }
}

export function getEarthState(): EarthState {
  load();
  return state;
}

export function setEarthState(patch: Partial<EarthState>) {
  load();
  state = { ...state, ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage full or blocked: keep the change in memory only
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useEarthState(): EarthState {
  return useSyncExternalStore(subscribe, getEarthState, () => DEFAULTS);
}

/** Streams in channel order: pinned first, then the rest, each by saved order. */
export function lineup(streams: Stream[], s: Pick<EarthState, "order" | "pinned">): Stream[] {
  const rank = (slug: string) => {
    const i = s.order.indexOf(slug);
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };
  const byOrder = [...streams].sort((a, b) => rank(a.slug) - rank(b.slug));
  return [
    ...byOrder.filter((x) => s.pinned.includes(x.slug)),
    ...byOrder.filter((x) => !s.pinned.includes(x.slug)),
  ];
}
