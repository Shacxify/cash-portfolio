type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

/** A soft two-note chime: rising when focus starts, falling for a break. */
export function chime(rising: boolean) {
  try {
    const Ctx = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notes = rising ? [523.25, 659.25] : [659.25, 523.25];
    notes.forEach((freq, i) => {
      const at = ctx.currentTime + i * 0.24;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.14, at + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 1.4);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 2500);
  } catch {
    // no audio available: the channel change is the signal
  }
}
