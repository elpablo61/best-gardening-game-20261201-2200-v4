// Sunpetal Valley — tiny WebAudio synth. No audio files: every sound is a
// short oscillator envelope, created lazily on the first user gesture so the
// page never needs autoplay permission up front.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  plant()   { tone(220, 0.12, 'triangle', 0.18, 0, 330); },
  water()   { tone(880, 0.09, 'sine', 0.10, 0, 520); tone(1174, 0.08, 'sine', 0.06, 0.05); },
  harvest() { tone(523, 0.10, 'triangle', 0.20); tone(659, 0.10, 'triangle', 0.20, 0.07); tone(784, 0.16, 'triangle', 0.22, 0.14); },
  coin()    { tone(988, 0.09, 'square', 0.08); tone(1319, 0.18, 'square', 0.08, 0.08); },
  error()   { tone(160, 0.16, 'sawtooth', 0.10, 0, 110); },
  squash()  { tone(300, 0.08, 'square', 0.14, 0, 90); },
  grow()    { tone(440, 0.10, 'sine', 0.10, 0, 660); },
  rain()    { tone(500, 0.25, 'sine', 0.06, 0, 900); tone(700, 0.25, 'sine', 0.05, 0.12, 1100); },
  season()  { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.11)); },
};
