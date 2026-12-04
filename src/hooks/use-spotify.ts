import { useCallback, useEffect, useState } from "react";
import {
  imageColor,
  spotifyConnected,
  spotifyDisconnect,
  spotifyEnabled,
  spotifyPlayback,
  type SpotifyPlayback,
} from "@/lib/spotify";

const POLL_MS = 5000;

/** Connection state and what is playing, polled while `watch` is true. */
export function useSpotify(watch: boolean) {
  const [connected, setConnected] = useState(false);
  const [playback, setPlayback] = useState<SpotifyPlayback | null>(null);
  const [color, setColor] = useState<string | null>(null);

  useEffect(() => setConnected(spotifyConnected()), []);

  useEffect(() => {
    if (!connected || !watch) return;
    let stopped = false;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const next = await spotifyPlayback();
        if (stopped) return;
        setPlayback((prev) =>
          prev && next && JSON.stringify(prev) === JSON.stringify(next) ? prev : next,
        );
      } catch {
        // signed out, offline or rate limited: try again on the next tick
        if (!stopped && !spotifyConnected()) setConnected(false);
      }
    };
    tick();
    const id = window.setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [connected, watch]);

  // The album art's color, for the backdrop glow.
  const art = connected && playback?.playing ? playback.art : null;
  useEffect(() => {
    if (!art) return setColor(null);
    let stale = false;
    imageColor(art).then((c) => !stale && setColor(c));
    return () => {
      stale = true;
    };
  }, [art]);

  const disconnect = useCallback(() => {
    spotifyDisconnect();
    setConnected(false);
    setPlayback(null);
  }, []);
  const markConnected = useCallback(() => setConnected(spotifyConnected()), []);

  return {
    enabled: spotifyEnabled,
    connected,
    playback: connected ? playback : null,
    color,
    disconnect,
    markConnected,
  };
}
