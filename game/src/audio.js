// Tiny WebAudio bleeps only: no files, no network. Created lazily on the
// first user gesture, so a silent page load stays silent.
let context = null;

export function bleep(kind) {
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') void context.resume();
    const osc = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    const freq = kind === 'hit' ? 110 : kind === 'play' ? 520 : kind === 'win' ? 660 : 330;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.6), now + 0.09);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain); gain.connect(context.destination);
    osc.start(now); osc.stop(now + 0.11);
  } catch { /* Audio unavailable: the game plays on silently. */ }
}
