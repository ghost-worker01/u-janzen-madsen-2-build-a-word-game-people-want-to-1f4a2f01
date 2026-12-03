// WebAudio sounds, no files: hammer clang, monster thud, strike sting, victory.
// All guarded: a headless run or muted tab never throws.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }
  function tone(freq, dur, type, vol, when = 0, slide = 0) {
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* sound is decoration */ }
  }
  return {
    click() { tone(660, 0.05, 'square', 0.04); },
    forge(weakness) {
      tone(1180, 0.09, 'square', 0.08, 0, -500);
      tone(220, 0.16, 'triangle', 0.12, 0.05, -80);
      if (weakness) { tone(1560, 0.12, 'sine', 0.09, 0.12); tone(2093, 0.16, 'sine', 0.07, 0.2); }
    },
    invalid() { tone(140, 0.18, 'sawtooth', 0.07, 0, -40); },
    slain() {
      tone(523, 0.12, 'triangle', 0.09);
      tone(659, 0.12, 'triangle', 0.09, 0.1);
      tone(784, 0.2, 'triangle', 0.09, 0.2);
    },
    strike() { tone(90, 0.35, 'sawtooth', 0.12, 0, -40); tone(60, 0.3, 'square', 0.08, 0.05, -20); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.14));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'triangle', 0.08, i * 0.16));
    },
  };
}
