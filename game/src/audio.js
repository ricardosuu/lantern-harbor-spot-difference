// Tiny synthesized sound effects: no audio files, no network.
let ctx = null;
function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, at, dur, type = 'sine', gain = 0.12) {
  const ac = ensure(); if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t0 = ac.currentTime + at;
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
export const sfx = {
  found() { tone(880, 0, 0.18); tone(1318, 0.09, 0.26); },
  wrong() { tone(196, 0, 0.22, 'triangle', 0.14); tone(147, 0.1, 0.28, 'triangle', 0.12); },
  hint() { tone(659, 0, 0.16); tone(988, 0.1, 0.22); },
  clear() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.34)); },
  over() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.36, 'triangle')); },
  click() { tone(740, 0, 0.07, 'sine', 0.06); },
};
