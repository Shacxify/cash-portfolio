import { SKY_PALETTE, type SkyPhase } from "@/lib/sky";

/**
 * Fixed background for /earth. The colors follow the real sky at Monterey
 * (night, dawn, daylight, golden hour, dusk), and one glow takes on the accent
 * of the stream being hovered or played. Drift reuses the aurora keyframes in
 * styles.css, which already switch off for reduced motion.
 */
export function AmbientBackdrop({ phase, accent }: { phase: SkyPhase; accent: string | null }) {
  const sky = SKY_PALETTE[phase];
  const fade = "background-color 2.4s ease";
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ backgroundColor: sky.base, transition: fade }}
    >
      <div
        className="aurora-blob-1 absolute -left-[10%] -top-[25%] h-[70vh] w-[70vh] rounded-full opacity-30 blur-[120px]"
        style={{ backgroundColor: sky.high, transition: fade }}
      />
      <div
        className="aurora-blob-2 absolute -right-[15%] top-[20%] h-[70vh] w-[70vh] rounded-full opacity-20 blur-[140px]"
        style={{ backgroundColor: accent ?? sky.low, transition: "background-color 1.2s ease" }}
      />
      <div
        className="aurora-blob-3 absolute -bottom-[25%] left-[20%] h-[60vh] w-[60vh] rounded-full opacity-25 blur-[130px]"
        style={{ backgroundColor: sky.low, transition: fade }}
      />
      {/* Faint dot field so the dark areas are not flat */}
      <div
        className="absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.55) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse at 50% 30%, black, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 30%, black, transparent 75%)",
        }}
      />
    </div>
  );
}
