// All sound is synthesised with WebAudio: soft plucked strings for cards,
// low bells for the observatory, filtered noise for hits. No audio files.

let ctx = null;
let master = null;
let muted = false;
let ambientTimer = 0;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, { type = 'sine', dur = 0.3, gain = 0.16, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.18, gain = 0.2, freq = 900, q = 0.8, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];

export const sfx = {
  hover() { tone(880, { dur: 0.06, gain: 0.025, type: 'triangle' }); },
  card() {
    noise({ dur: 0.12, gain: 0.10, freq: 2400, q: 0.6 });
    tone(SCALE[Math.floor(Math.random() * 5) + 2], { type: 'triangle', dur: 0.35, gain: 0.10 });
  },
  draw() { noise({ dur: 0.09, gain: 0.06, freq: 3200, q: 0.5 }); },
  hit(big = false) {
    noise({ dur: big ? 0.32 : 0.18, gain: big ? 0.34 : 0.22, freq: big ? 420 : 700 });
    tone(big ? 82 : 110, { dur: big ? 0.4 : 0.22, gain: 0.22, slide: -40 });
  },
  block() { tone(196, { type: 'triangle', dur: 0.25, gain: 0.14 }); tone(294, { type: 'triangle', dur: 0.3, gain: 0.08, delay: 0.03 }); },
  hurt() { tone(164, { type: 'sawtooth', dur: 0.22, gain: 0.07, slide: -60 }); noise({ dur: 0.15, gain: 0.14, freq: 500 }); },
  coin() { tone(1318, { dur: 0.16, gain: 0.08 }); tone(1760, { dur: 0.28, gain: 0.08, delay: 0.07 }); },
  power() { [440, 554, 659, 880].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.5, gain: 0.09, delay: i * 0.07 })); },
  die() { tone(392, { type: 'triangle', dur: 0.7, gain: 0.12, slide: -220 }); noise({ dur: 0.5, gain: 0.12, freq: 300 }); },
  bell() { tone(196, { dur: 1.6, gain: 0.14 }); tone(294, { dur: 1.2, gain: 0.06 }); tone(392, { dur: 0.9, gain: 0.04 }); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.8, gain: 0.11, delay: i * 0.13 })); },
  lose() { [392, 370, 349, 311].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.9, gain: 0.10, delay: i * 0.22 })); },
  turn() { tone(587, { type: 'triangle', dur: 0.2, gain: 0.06 }); },
};

// A slow music-box arpeggio under everything, one note every few seconds.
export function ambientTick(nowMs) {
  if (!ctx || muted || nowMs < ambientTimer) return;
  ambientTimer = nowMs + 2600 + Math.random() * 2400;
  const root = [110, 130.81, 98, 146.83][Math.floor(Math.random() * 4)];
  tone(root, { dur: 3.2, gain: 0.045 });
  tone(root * 2, { type: 'triangle', dur: 2.4, gain: 0.03, delay: 0.4 });
  if (Math.random() < 0.6) tone(root * 3, { type: 'triangle', dur: 1.8, gain: 0.02, delay: 0.9 });
}
