import { useEffect, useState } from "react";
import { MONTEREY, skyPhase, type SkyPhase } from "@/lib/sky";

/**
 * The current sky phase and local time at Monterey, refreshed every minute.
 * Null until mounted, because the server cannot know the visitor's clock.
 */
export function useSky(): { phase: SkyPhase; time: string } | null {
  const [sky, setSky] = useState<{ phase: SkyPhase; time: string } | null>(null);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setSky({
        phase: skyPhase(now),
        time: new Intl.DateTimeFormat("en-US", {
          hour: "numeric",
          minute: "2-digit",
          timeZone: MONTEREY.timeZone,
        }).format(now),
      });
    };
    update();
    const id = window.setInterval(update, 60_000);
    return () => window.clearInterval(id);
  }, []);

  return sky;
}
