/**
 * Fixed background for /earth: slow drifting glows that take on the accent of
 * the stream being hovered or played. Drift reuses the aurora keyframes in
 * styles.css, which already switch off for reduced motion.
 */
export function AmbientBackdrop({ color }: { color: string }) {
  const glow = { backgroundColor: color, transition: "background-color 1.4s ease" };
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#07090c]">
      <div
        className="aurora-blob-1 absolute -left-[10%] -top-[20%] h-[65vh] w-[65vh] rounded-full opacity-30 blur-[120px]"
        style={glow}
      />
      <div
        className="aurora-blob-2 absolute -right-[15%] top-[25%] h-[70vh] w-[70vh] rounded-full opacity-20 blur-[140px]"
        style={glow}
      />
      <div className="aurora-blob-3 absolute -bottom-[25%] left-[20%] h-[60vh] w-[60vh] rounded-full bg-[#1d3a5f] opacity-40 blur-[130px]" />
      {/* Faint dot field so the dark areas are not flat */}
      <div
        className="absolute inset-0 opacity-[0.18]"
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
