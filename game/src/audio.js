// Tiny WebAudio ferry sounds: card slap, lantern chime, toll bell,
// river wash. Everything is synthesised; no audio files, no network.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;
export const sfx = {
  pick() { tone(660, 0.07, 'triangle', 0.05, 220); },
  place() { tone(180, 0.1, 'triangle', 0.1, -70); tone(920, 0.05, 'sine', 0.03); },
  lift() { tone(420, 0.08, 'triangle', 0.05, -160); },
  reveal() { [392, 523, 659].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, 0, i * 0.09)); },
  winLane() { tone(784, 0.18, 'sine', 0.08); tone(1175, 0.24, 'sine', 0.06, 0, 0.08); },
  loseLane() { tone(233, 0.25, 'sawtooth', 0.04, -60); },
  bell() { tone(1319, 0.5, 'sine', 0.07); tone(1976, 0.35, 'sine', 0.03, 0, 0.02); },
  hurt() { tone(140, 0.2, 'square', 0.05, -50); },
  heal() { tone(523, 0.2, 'sine', 0.05, 260); },
  denied() { tone(196, 0.12, 'square', 0.04); },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.08, 0, i * 0.13)); },
  dirge() { [392, 370, 349, 311].forEach((f, i) => tone(f, 0.4, 'triangle', 0.07, 0, i * 0.18)); },
};
