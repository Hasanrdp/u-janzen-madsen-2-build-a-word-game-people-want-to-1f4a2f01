// Tiny sounds, made by the browser itself — no audio files to ship. A short
// blip for a good piece, a low buzz for a wrong one, a little arpeggio when a
// word is spliced. Silent until the player has interacted with the page.
let context = null;
let muted = false;

function ensureContext() {
  if (!context) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

function tone(frequency, seconds, type, when = 0) {
  const audio = ensureContext();
  if (!audio || muted) return;
  const start = audio.currentTime + when;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.12, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.02);
}

export function playClick() {
  tone(620, 0.06, 'sine');
}

export function playWrong() {
  tone(140, 0.18, 'sawtooth');
}

export function playWord() {
  tone(523, 0.1, 'sine');
  tone(659, 0.1, 'sine', 0.09);
  tone(784, 0.16, 'sine', 0.18);
}

export function playWin() {
  [523, 659, 784, 1047].forEach((frequency, index) => tone(frequency, 0.18, 'triangle', index * 0.11));
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
