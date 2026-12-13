// Procedural WebAudio sound effects: clicks, footsteps, hits, misses, heals and victory chimes.
let audioContext = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    audioContext = new Factory();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noiseBurst(seconds, volume, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
}

export const playSelect = () => tone(660, 880, 0.07, 'triangle', 0.08);
export const playStep = () => noiseBurst(0.05, 0.05);
export const playHit = () => { noiseBurst(0.12, 0.22); tone(180, 70, 0.14, 'square', 0.12); };
export const playCrit = () => { playHit(); tone(1200, 500, 0.18, 'sawtooth', 0.1, 0.02); };
export const playMiss = () => tone(900, 1400, 0.12, 'sine', 0.06);
export const playHeal = () => { tone(523, 784, 0.16, 'sine', 0.1); tone(784, 1046, 0.2, 'sine', 0.08, 0.1); };
export const playShield = () => tone(392, 587, 0.2, 'triangle', 0.1);
export const playBlast = () => { noiseBurst(0.4, 0.3); tone(120, 40, 0.4, 'sine', 0.25); };
export const playDeath = () => tone(320, 60, 0.35, 'triangle', 0.14);
export const playVictory = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.12, i * 0.13));
export const playDefeat = () => [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.94, 0.3, 'triangle', 0.12, i * 0.16));
export const playTurn = () => tone(440, 587, 0.12, 'triangle', 0.09);
