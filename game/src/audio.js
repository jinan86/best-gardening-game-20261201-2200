// audio.js — every sound Sunpetal Hollow makes is synthesized with the
// Web Audio API at play time: no audio files, no network, nothing to load.
// The context is created lazily on the first player gesture, so browsers
// never block it, and the M key (or the sound button) silences it all.

let audioContext = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

// Build (or reuse) the shared context. Returns null until a gesture
// has happened, which is exactly when browsers allow sound to start.
function context() {
  if (muted) return null;
  if (!audioContext) {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  }
  if (audioContext.state === 'suspended') void audioContext.resume();
  return audioContext;
}

// One short oscillator note: frequency slides from `from` to `to`.
function blip(from, to, seconds, type, gainValue, when = 0) {
  const ctx = context();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

// A splash of filtered noise, for the watering can.
function splash(seconds = 0.35) {
  const ctx = context();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  const gain = ctx.createGain();
  gain.gain.value = 0.22;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

// The named sounds the game plays. Each is one or two blips, or a splash.
export const sfx = {
  click() {
    blip(660, 520, 0.07, 'triangle', 0.12);
  },
  plant() {
    blip(300, 520, 0.12, 'sine', 0.18);
    blip(520, 760, 0.1, 'sine', 0.12, 0.07);
  },
  water() {
    splash(0.4);
    blip(900, 500, 0.25, 'sine', 0.05);
  },
  harvest() {
    blip(523, 523, 0.09, 'triangle', 0.16);
    blip(659, 659, 0.09, 'triangle', 0.16, 0.08);
    blip(784, 784, 0.14, 'triangle', 0.18, 0.16);
  },
  coin() {
    blip(988, 988, 0.08, 'square', 0.07);
    blip(1319, 1319, 0.16, 'square', 0.07, 0.07);
  },
  error() {
    blip(220, 160, 0.15, 'sawtooth', 0.08);
  },
  dayEnd() {
    blip(392, 392, 0.12, 'sine', 0.14);
    blip(523, 523, 0.12, 'sine', 0.14, 0.11);
    blip(659, 659, 0.2, 'sine', 0.14, 0.22);
  },
  season() {
    blip(523, 523, 0.14, 'triangle', 0.16);
    blip(659, 659, 0.14, 'triangle', 0.16, 0.13);
    blip(784, 784, 0.14, 'triangle', 0.16, 0.26);
    blip(1047, 1047, 0.3, 'triangle', 0.18, 0.39);
  },
};
