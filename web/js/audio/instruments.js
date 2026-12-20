// Super Solitaire: synthesised instruments and drums (WebAudio).
//
// Pitched voices: INSTRUMENTS[name](dest, time, midi, velocity, durSec)
// Drums:          DRUMS[name](dest, time, velocity)
//
// Every voice is a handful of oscillators, PeriodicWaves, filters and
// envelopes built per note through engine.voice(), which disconnects the
// nodes when the note is over. Drum strokes are additionally pre-rendered
// once per sample rate into buffers (see kit cache below), so a hit costs a
// single buffer source in the live mix.

import { noiseBuffer, periodicWave, voice } from './engine.js';

export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

/** Attack to peak, then exponential decay with time constant tau. */
export function pluck(param, t, peak, attack, tau) {
  param.setValueAtTime(0, t);
  param.linearRampToValueAtTime(peak, t + attack);
  param.setTargetAtTime(0, t + attack, tau);
}

/** Attack, decay to sustain, release at t+dur. Returns the stop time. */
export function adsr(param, t, peak, attack, decayTau, sustain, dur, release) {
  const hold = Math.max(dur, attack + 0.005);
  param.setValueAtTime(0, t);
  param.linearRampToValueAtTime(peak, t + attack);
  param.setTargetAtTime(peak * sustain, t + attack, decayTau);
  param.setTargetAtTime(0, t + hold, release);
  return t + hold + release * 6;
}

/** Finite exponential sweep (the filter is static and cheap afterwards). */
function sweepTo(param, t, to, sec) {
  param.setValueAtTime(param.value, t);
  param.exponentialRampToValueAtTime(Math.max(1, to), t + sec);
}

export function osc(v, type, freq, detune = 0) {
  const o = v.ctx.createOscillator();
  if (typeof type === 'string') o.type = type;
  else o.setPeriodicWave(type);
  o.frequency.value = freq;
  o.detune.value = detune;
  return o;
}

export function filter(v, type, freq, q = 0.7) {
  const f = v.node(v.ctx.createBiquadFilter());
  f.type = type;
  f.frequency.value = Math.min(freq, v.ctx.sampleRate * 0.45);
  f.Q.value = q;
  return f;
}

export function gainNode(v, value) {
  const g = v.node(v.ctx.createGain());
  g.gain.value = value;
  return g;
}

function noiseSrc(v) {
  const s = v.ctx.createBufferSource();
  s.buffer = noiseBuffer();
  return s;
}

const noiseOffset = () => Math.random() * 1.6;

/** Delayed vibrato on one or more oscillators (cents). */
function vibrato(v, oscs, t, end, rate, cents, delay) {
  const lfo = osc(v, 'sine', rate);
  const amt = gainNode(v, 0);
  amt.gain.setValueAtTime(0, t);
  amt.gain.setValueAtTime(0, t + delay);
  amt.gain.linearRampToValueAtTime(cents, t + delay + 0.25);
  lfo.connect(amt);
  oscs.forEach((o) => amt.connect(o.detune));
  v.src(lfo, t, end);
}

/** Amplitude tremolo on a gain node (depth 0..1). */
function tremolo(v, g, t, end, rate, depth) {
  g.gain.value = 1 - depth / 2;
  const lfo = osc(v, 'sine', rate);
  const amt = gainNode(v, depth / 2);
  lfo.connect(amt).connect(g.gain);
  v.src(lfo, t, end);
}

// Harmonic tables for PeriodicWave timbres (index 1 = fundamental).
const harm = (n, f) => Array.from({ length: n + 1 }, (_, i) => (i ? f(i) : 0));
const WAVES = {
  pianoBody: harm(10, (n) => Math.pow(n, -2.2)),
  pianoBright: harm(18, (n) => (n < 2 ? 0 : Math.pow(n, -1.1) * (n % 7 === 0 ? 0.3 : 1))),
  nylon: harm(14, (n) => Math.abs(Math.sin(n * Math.PI * 0.18)) / Math.pow(n, 1.1)),
  steel: harm(20, (n) => Math.abs(Math.sin(n * Math.PI * 0.12)) / n),
  archtop: harm(12, (n) => Math.abs(Math.sin(n * Math.PI * 0.22)) / Math.pow(n, 1.3)),
  reed: harm(16, (n) => (n % 2 ? 1 : 0.55) / n),
  clarinet: harm(15, (n) => (n % 2 ? 1 / n : 0.04 / n)),
  bass: harm(8, (n) => [0, 1, 0.55, 0.3, 0.16, 0.08, 0.05, 0.03, 0.02][n]),
  ebass: harm(12, (n) => [0, 1, 0.7, 0.45, 0.35, 0.2, 0.15, 0.1, 0.07, 0.05, 0.03, 0.02, 0.01][n]),
  organ: harm(16, (n) => ({ 1: 1, 2: 0.75, 3: 0.55, 4: 0.45, 6: 0.25, 8: 0.22, 10: 0.06, 12: 0.08, 16: 0.05 })[n] || 0),
  organSoft: harm(8, (n) => ({ 1: 1, 2: 0.45, 3: 0.2, 4: 0.12 })[n] || 0),
  clav: harm(24, (n) => (n % 4 === 0 ? 0.15 : 1) / Math.pow(n, 0.8)),
};
const wave = (name) => periodicWave(name, WAVES[name]);

let shaperCurve = null;
function softClipCurve() {
  if (!shaperCurve) {
    shaperCurve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = (i / 511.5) - 1;
      shaperCurve[i] = Math.tanh(2.2 * x) / Math.tanh(2.2);
    }
  }
  return shaperCurve;
}

// ---------------------------------------------------------------------------
// Percussive helpers (also used by the sound effects)
// ---------------------------------------------------------------------------

/** Pitched membrane/wood hit with a short downward pitch glide. */
export function tone(dest, t, f0, f1, tau, vel, type = 'sine', glide = 0.03) {
  const v = voice(dest);
  const o = osc(v, type, f0);
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + glide);
  o.connect(v.out);
  pluck(v.out.gain, t, vel, 0.002, tau);
  v.src(o, t, t + 0.002 + tau * 7);
  v.done();
}

/** Filtered noise burst. */
export function hiss(dest, t, type, freq, q, tau, vel, attack = 0.001) {
  const v = voice(dest);
  const s = noiseSrc(v);
  s.connect(filter(v, type, freq, q)).connect(v.out);
  pluck(v.out.gain, t, vel, attack, tau);
  v.src(s, t, t + attack + tau * 7, noiseOffset());
  v.done();
}

/** Metallic bell: two detuned square waves through a band-pass (808-style). */
export function metal(dest, t, f, vel, tau, ratio = 1.48) {
  const v = voice(dest);
  const bp = filter(v, 'bandpass', f * 2.1, 1.2);
  const hp = filter(v, 'highpass', 380);
  const oscs = [osc(v, 'square', f), osc(v, 'square', f * ratio)];
  oscs.forEach((o) => o.connect(bp));
  bp.connect(hp).connect(v.out);
  const g = v.out.gain;
  g.setValueAtTime(0, t);
  g.linearRampToValueAtTime(vel, t + 0.001);
  g.setTargetAtTime(vel * 0.3, t + 0.001, 0.012);
  g.setTargetAtTime(0, t + 0.025, tau);
  const end = t + 0.03 + tau * 7;
  oscs.forEach((o) => v.src(o, t, end));
  v.done();
}

/** Hand clap: three quick noise bursts and a short tail. */
function clapVoice(dest, t, vel) {
  const v = voice(dest);
  const s = noiseSrc(v);
  s.connect(filter(v, 'bandpass', 1300, 0.9)).connect(v.out);
  const g = v.out.gain;
  g.setValueAtTime(0, t);
  for (let k = 0; k < 3; k++) {
    const tk = t + k * 0.009;
    g.setValueAtTime(vel, tk + 0.001);
    g.setTargetAtTime(vel * 0.1, tk + 0.001, 0.003);
  }
  g.setTargetAtTime(0, t + 0.03, 0.06);
  v.src(s, t, t + 0.45, noiseOffset());
  v.done();
}

/** Ride/cymbal: inharmonic square partials plus a hissy wash. */
function cymbal(dest, t, vel, tau, bright = 1) {
  const v = voice(dest);
  const hp = filter(v, 'highpass', 5200 * bright, 0.7);
  const bp = filter(v, 'bandpass', 8200 * bright, 0.6);
  const ratios = [1, 1.342, 1.733, 2.153, 2.67, 3.01];
  const oscs = ratios.map((r) => osc(v, 'square', 340 * r * bright));
  const mix = gainNode(v, 0.18);
  oscs.forEach((o) => o.connect(mix));
  mix.connect(bp).connect(hp).connect(v.out);
  const n = noiseSrc(v);
  const ng = gainNode(v, 0.5);
  n.connect(filter(v, 'highpass', 7000, 0.7)).connect(ng).connect(v.out);
  const g = v.out.gain;
  g.setValueAtTime(0, t);
  g.linearRampToValueAtTime(vel, t + 0.002);
  g.setTargetAtTime(vel * 0.35, t + 0.002, 0.02);
  g.setTargetAtTime(0, t + 0.03, tau);
  const end = t + 0.05 + tau * 6;
  oscs.forEach((o) => v.src(o, t, end));
  v.src(n, t, end, noiseOffset());
  v.done();
}

// ---------------------------------------------------------------------------
// Drums. Signature: (dest, time, velocity)
// ---------------------------------------------------------------------------

export const DRUMS = {
  kick(d, t, vel) {
    tone(d, t, 120, 52, 0.13, vel * 1.1, 'sine', 0.06);
    tone(d, t, 260, 120, 0.012, vel * 0.25, 'triangle', 0.01);
    hiss(d, t, 'lowpass', 2200, 0.7, 0.004, vel * 0.22);
  },
  lkick(d, t, vel) { // lo-fi: round, dusty
    tone(d, t, 95, 44, 0.17, vel * 1.15, 'sine', 0.05);
    hiss(d, t, 'lowpass', 900, 0.7, 0.012, vel * 0.18);
  },
  snare(d, t, vel) {
    hiss(d, t, 'bandpass', 2100, 0.6, 0.06, vel * 0.62);
    hiss(d, t, 'highpass', 5000, 0.7, 0.03, vel * 0.25);
    tone(d, t, 240, 185, 0.04, vel * 0.4, 'triangle');
  },
  lsnare(d, t, vel) {
    hiss(d, t, 'bandpass', 1500, 0.7, 0.07, vel * 0.55);
    tone(d, t, 200, 170, 0.05, vel * 0.32, 'triangle');
    hiss(d, t, 'lowpass', 3200, 0.7, 0.02, vel * 0.2);
  },
  rim(d, t, vel) { // cross-stick
    tone(d, t, 1750, 1650, 0.014, vel * 0.42, 'triangle', 0.01);
    tone(d, t, 420, 400, 0.02, vel * 0.2, 'sine', 0.01);
    hiss(d, t, 'bandpass', 2800, 1.5, 0.008, vel * 0.3);
  },
  hat(d, t, vel) {
    hiss(d, t, 'highpass', 7500, 0.7, 0.016, vel * 0.3, 0.001);
    metal(d, t, 420, vel * 0.05, 0.012, 1.47);
  },
  ohat(d, t, vel) {
    hiss(d, t, 'highpass', 7000, 0.7, 0.11, vel * 0.28, 0.002);
    metal(d, t, 420, vel * 0.06, 0.08, 1.47);
  },
  phat(d, t, vel) { // pedal hi-hat "chick"
    hiss(d, t, 'bandpass', 5500, 1.2, 0.012, vel * 0.3, 0.003);
  },
  ride(d, t, vel) {
    cymbal(d, t, vel * 0.2, 0.32, 1);
    tone(d, t, 3200, 3150, 0.08, vel * 0.04, 'sine', 0.01); // the "ping"
  },
  crash(d, t, vel) {
    cymbal(d, t, vel * 0.32, 0.55, 0.9);
    hiss(d, t, 'highpass', 4200, 0.6, 0.45, vel * 0.16, 0.003);
  },
  brush(d, t, vel) { // swish
    hiss(d, t, 'bandpass', 3800, 0.6, 0.07, vel * 0.3, 0.03);
  },
  btap(d, t, vel) {
    hiss(d, t, 'bandpass', 2600, 0.8, 0.035, vel * 0.35, 0.004);
    tone(d, t, 210, 190, 0.03, vel * 0.12, 'triangle');
  },
  shaker(d, t, vel) {
    hiss(d, t, 'bandpass', 6500, 0.9, 0.02, vel * 0.26, 0.007);
  },
  tamb(d, t, vel) {
    hiss(d, t, 'highpass', 7500, 0.8, 0.06, vel * 0.22, 0.002);
    metal(d, t, 1250, vel * 0.08, 0.05, 1.41);
  },
  congaH(d, t, vel) {
    tone(d, t, 370, 330, 0.07, vel * 0.8);
    hiss(d, t, 'bandpass', 1800, 1.2, 0.006, vel * 0.25);
  },
  congaL(d, t, vel) {
    tone(d, t, 250, 220, 0.09, vel * 0.85);
    hiss(d, t, 'bandpass', 1300, 1.2, 0.006, vel * 0.22);
  },
  bongoH(d, t, vel) {
    tone(d, t, 600, 540, 0.045, vel * 0.7);
    hiss(d, t, 'bandpass', 3200, 1.5, 0.005, vel * 0.3);
  },
  bongoL(d, t, vel) {
    tone(d, t, 420, 380, 0.06, vel * 0.75);
    hiss(d, t, 'bandpass', 2400, 1.5, 0.005, vel * 0.25);
  },
  clap(d, t, vel) {
    clapVoice(d, t, vel * 0.6);
  },
  snap(d, t, vel) {
    hiss(d, t, 'bandpass', 2300, 2.2, 0.012, vel * 0.6, 0.001);
    tone(d, t, 1900, 1800, 0.01, vel * 0.18);
  },
  tomH(d, t, vel) { tone(d, t, 240, 190, 0.18, vel * 0.8, 'sine', 0.05); hiss(d, t, 'bandpass', 1200, 0.8, 0.01, vel * 0.2); },
  tomM(d, t, vel) { tone(d, t, 180, 140, 0.2, vel * 0.85, 'sine', 0.05); hiss(d, t, 'bandpass', 1000, 0.8, 0.01, vel * 0.2); },
  tomL(d, t, vel) { tone(d, t, 130, 98, 0.24, vel * 0.9, 'sine', 0.06); hiss(d, t, 'bandpass', 800, 0.8, 0.01, vel * 0.2); },
  surdo(d, t, vel) {
    tone(d, t, 82, 60, 0.3, vel * 1.05, 'sine', 0.05);
    hiss(d, t, 'lowpass', 600, 0.7, 0.02, vel * 0.2);
  },
  tamborim(d, t, vel) {
    tone(d, t, 980, 920, 0.025, vel * 0.4, 'sine', 0.01);
    hiss(d, t, 'bandpass', 4000, 1.5, 0.01, vel * 0.3);
  },
  cowbell(d, t, vel) { metal(d, t, 560, vel * 0.42, 0.07); },
  wood(d, t, vel) { tone(d, t, 1100, 1050, 0.03, vel * 0.5, 'sine', 0.01); },
};

// ---------------------------------------------------------------------------
// Drum sample cache
// ---------------------------------------------------------------------------

const KIT_LONG = new Set(['crash', 'ride', 'ohat', 'surdo', 'tomL', 'tomM', 'tomH']);
const KIT_VARIANTS = 3;
const kit = { rate: 0, buffers: null, promise: null };

/** Render every drum once per sample rate (resolves when ready). */
export function ensureKit(ctx) {
  if (kit.rate === ctx.sampleRate && kit.promise) return kit.promise;
  const OAC = globalThis.OfflineAudioContext;
  if (!OAC) return Promise.resolve();
  kit.rate = ctx.sampleRate;
  kit.buffers = null;
  const slots = [];
  let at = 0.005;
  for (const name of Object.keys(DRUMS)) {
    for (let k = 0; k < KIT_VARIANTS; k++) {
      const len = KIT_LONG.has(name) ? 3 : 0.5;
      slots.push({ name, at, len });
      at += len;
    }
  }
  let off;
  try {
    off = new OAC(1, Math.ceil(at * ctx.sampleRate), ctx.sampleRate);
  } catch {
    return Promise.resolve();
  }
  const dest = off.createGain();
  dest.connect(off.destination);
  for (const sl of slots) DRUMS[sl.name](dest, sl.at, 1);
  kit.promise = off.startRendering().then((rendered) => {
    const data = rendered.getChannelData(0);
    const map = new Map();
    for (const sl of slots) {
      const i0 = Math.floor(sl.at * ctx.sampleRate);
      const n = Math.floor(sl.len * ctx.sampleRate) - 8;
      const b = ctx.createBuffer(1, n, ctx.sampleRate);
      const dd = b.getChannelData(0);
      dd.set(data.subarray(i0, i0 + n));
      const fade = Math.min(n, 1024);
      for (let i = 0; i < fade; i++) dd[n - 1 - i] *= i / fade;
      if (!map.has(sl.name)) map.set(sl.name, []);
      map.get(sl.name).push(b);
    }
    if (kit.rate === ctx.sampleRate) kit.buffers = map;
  }, () => {});
  return kit.promise;
}

/**
 * Per-drum trims (measured like LEVEL: four hits a second, in LUFS) so a
 * kit pattern string means the same balance whatever the voices.
 */
export const DRUM_LEVEL = {
  kick: 0.56, lkick: 0.54, snare: 1.1, lsnare: 1.15, rim: 1.1, hat: 1.27, ohat: 0.65, phat: 1.2,
  ride: 1.43, crash: 0.69, brush: 0.65, btap: 1, shaker: 1.27, tamb: 0.95, congaH: 0.5, congaL: 0.43,
  bongoH: 0.58, bongoL: 0.49, clap: 3.6, snap: 1.64, tomH: 0.51, tomM: 0.5, tomL: 0.5, surdo: 0.46,
  tamborim: 0.97, cowbell: 0.74, wood: 0.71,
};

/** Play a drum: from the cache if it is ready, else synthesised live. */
export function playDrum(dest, t, name, velIn, rate = 1) {
  const fn = DRUMS[name];
  if (!fn) return;
  const vel = velIn * (DRUM_LEVEL[name] || 1);
  const variants = kit.buffers && kit.buffers.get(name);
  if (!variants || dest.context.sampleRate !== kit.rate) {
    fn(dest, t, vel);
    return;
  }
  const ctx = dest.context;
  const src = ctx.createBufferSource();
  src.buffer = variants[Math.floor(Math.random() * variants.length)];
  src.playbackRate.value = rate * (1 + (Math.random() - 0.5) * 0.02);
  const g = ctx.createGain();
  g.gain.value = vel;
  src.connect(g).connect(dest);
  src.onended = () => {
    src.disconnect();
    g.disconnect();
  };
  src.start(t);
}

// ---------------------------------------------------------------------------
// Pitched instruments
// ---------------------------------------------------------------------------

function pianoVoice(d, t, m, vel, dur, detune = 0, opts = {}) {
  const v = voice(d);
  const f = mtof(m);
  const body = osc(v, wave('pianoBody'), f, -2.5 + detune);
  const hi = osc(v, wave('pianoBright'), f, 3 + detune);
  const hg = gainNode(v, 0);
  pluck(hg.gain, t, (0.5 + 0.7 * vel) * (opts.bright || 1), 0.002, 0.08 + 0.18 * vel);
  let out = v.out;
  if (opts.lp) {
    const lp = filter(v, 'lowpass', opts.lp, 0.5);
    lp.connect(v.out);
    out = lp;
  }
  body.connect(out);
  hi.connect(hg).connect(out);
  const tau = clamp(1.6 - (m - 40) * 0.025, 0.35, 1.6);
  const g = v.out.gain;
  pluck(g, t, vel * 0.25, 0.003, tau);
  g.setTargetAtTime(0, t + dur, 0.07); // damper
  const end = t + Math.min(dur + 0.45, 0.003 + tau * 6);
  v.src(body, t, end);
  v.src(hi, t, end);
  if (opts.wow) vibrato(v, [body, hi], t, end, 0.6, opts.wow, 0);
  v.done();
}

/** Plucked string from a PeriodicWave with a closing low-pass. */
function plucked(d, t, m, vel, dur, o) {
  const v = voice(d);
  const f = mtof(m);
  const lp = filter(v, 'lowpass', Math.min(12000, f * o.open), o.q || 0.6);
  sweepTo(lp.frequency, t, Math.max(o.floor || 600, f * o.close), o.sweep || 0.3);
  const a = osc(v, wave(o.wave), f, (Math.random() - 0.5) * 6);
  a.connect(lp);
  let src = lp;
  if (o.trem && dur > 0.3) {
    const tg = gainNode(v, 1);
    lp.connect(tg);
    tremolo(v, tg, t, t + dur + 0.5, o.trem, 0.9);
    src = tg;
  }
  src.connect(v.out);
  const tau = clamp(o.tau - (m - 45) * 0.012, o.tauMin || 0.25, o.tau);
  const g = v.out.gain;
  if (o.trem && dur > 0.3) adsr(g, t, vel * o.level, 0.003, 0.6, 0.6, dur, 0.12);
  else {
    pluck(g, t, vel * o.level, 0.002, tau);
    g.setTargetAtTime(0, t + dur, 0.08);
  }
  const end = t + Math.min(dur + 0.6, Math.max(tau * 6, dur + 0.3));
  v.src(a, t, end);
  if (o.vib && dur > 0.35) vibrato(v, [a], t, end, 5.5, o.vib, 0.15);
  v.done();
}

/** Brass: saw(s) through a low-pass with a lip scoop; long notes "bwah". */
function brass(d, t, m, vel, dur, bright, mute = false) {
  const v = voice(d);
  const f = mtof(m);
  const long = dur > 0.3;
  const peak = (900 + 3200 * vel) * bright;
  const lp = filter(v, 'lowpass', peak * 0.7, 1.1);
  if (long) {
    const fp = lp.frequency;
    fp.setValueAtTime(350, t);
    fp.linearRampToValueAtTime(peak, t + 0.035);
    fp.exponentialRampToValueAtTime(peak * 0.6, t + 0.3);
    fp.setValueAtTime(peak * 0.6, t + dur);
    fp.exponentialRampToValueAtTime(350, t + dur + 0.12);
  }
  const oscs = long ? [osc(v, 'sawtooth', f, -7), osc(v, 'sawtooth', f, 7)] : [osc(v, 'sawtooth', f)];
  oscs.forEach((o) => {
    o.detune.setValueAtTime(o.detune.value - 45, t);
    o.detune.linearRampToValueAtTime(o.detune.value, t + 0.045);
    o.connect(lp);
  });
  let out = lp;
  if (mute) { // harmon mute: nasal band, no lows
    const bp = filter(v, 'bandpass', 1700, 2.2);
    const hp = filter(v, 'highpass', 600, 0.7);
    lp.connect(hp).connect(bp);
    out = bp;
  }
  out.connect(v.out);
  const level = mute ? 0.5 : (long ? 0.2 : 0.3);
  const end = adsr(v.out.gain, t, vel * level, 0.018, 0.2, 0.75, dur, 0.06);
  if (dur > 0.4) vibrato(v, oscs, t, end, 5.6, 13, 0.22);
  oscs.forEach((o) => v.src(o, t, end));
  v.done();
}

function stringsVoice(d, t, m, vel, dur, attack, cutoff, level = 0.12) {
  const v = voice(d);
  const f = mtof(m);
  const lp = filter(v, 'lowpass', cutoff, 0.5);
  const a = osc(v, 'sawtooth', f, -6);
  const b = osc(v, 'sawtooth', f, 7);
  a.connect(lp);
  b.connect(lp);
  lp.connect(v.out);
  const end = adsr(v.out.gain, t, vel * level, attack, 0.5, 0.9, dur, 0.22);
  vibrato(v, [a, b], t, end, 5.5, 12, 0.15);
  v.src(a, t, end);
  v.src(b, t, end);
  v.done();
}

/** Struck metal bar / tine: fundamental plus inharmonic partials. */
function bell(d, t, m, vel, dur, partials, tau, level, damp = true) {
  const v = voice(d);
  const f = mtof(m);
  const oscs = [];
  partials.forEach(([ratio, amp, ptau]) => {
    const o = osc(v, 'sine', f * ratio);
    const g = gainNode(v, 0);
    pluck(g.gain, t, amp, 0.001, ptau * tau);
    o.connect(g).connect(v.out);
    oscs.push(o);
  });
  const g = v.out.gain;
  g.setValueAtTime(vel * level, t);
  if (damp) g.setTargetAtTime(0, t + Math.max(dur, 0.3), 0.3);
  const end = t + Math.min(tau * 6, Math.max(dur, 0.3) + 1.6);
  oscs.forEach((o) => v.src(o, t, end));
  v.done();
}

/** Reed instruments (accordion, melodica, harmonica). */
function reed(d, t, m, vel, dur, o) {
  const v = voice(d);
  const f = mtof(m);
  const lp = filter(v, 'lowpass', o.cutoff, 0.6);
  const oscs = o.detune.map((c) => osc(v, wave(o.wave || 'reed'), f, c));
  oscs.forEach((x) => x.connect(lp));
  let out = lp;
  if (o.band) {
    const bp = filter(v, 'peaking', o.band, 1.5);
    bp.gain.value = 6;
    lp.connect(bp);
    out = bp;
  }
  if (o.trem) {
    const tg = gainNode(v, 1);
    out.connect(tg);
    tremolo(v, tg, t, t + dur + 0.5, o.trem, 0.25);
    out = tg;
  }
  out.connect(v.out);
  if (o.bend) {
    oscs.forEach((x) => {
      x.detune.setValueAtTime(x.detune.value - o.bend, t);
      x.detune.linearRampToValueAtTime(x.detune.value, t + 0.07);
    });
  }
  const end = adsr(v.out.gain, t, vel * o.level, o.attack || 0.025, 0.4, 0.8, dur, 0.06);
  if (o.vib && dur > 0.3) vibrato(v, oscs, t, end, 5.2, o.vib, 0.2);
  oscs.forEach((x) => v.src(x, t, end));
  v.done();
}

export const INSTRUMENTS = {
  piano(d, t, m, vel, dur) { pianoVoice(d, t, m, vel, dur); },
  honkytonk(d, t, m, vel, dur) {
    pianoVoice(d, t, m, vel * 0.75, dur, -9, { bright: 1.3 });
    pianoVoice(d, t + 0.004, m, vel * 0.75, dur, 11, { bright: 1.3 });
  },
  lofipiano(d, t, m, vel, dur) { pianoVoice(d, t, m, vel, dur, 0, { lp: 2200, wow: 9 }); },
  rhodes(d, t, m, vel, dur) {
    const v = voice(d);
    const f = mtof(m);
    const car = osc(v, 'sine', f);
    const mod = osc(v, 'sine', f);
    const idx = gainNode(v, 0);
    pluck(idx.gain, t, f * (1.2 + vel * 1.6), 0.002, 0.18);
    mod.connect(idx).connect(car.frequency);
    const tg = gainNode(v, 1);
    car.connect(tg).connect(v.out);
    const end = adsr(v.out.gain, t, vel * 0.38, 0.004, 0.9, 0.35, dur, 0.12);
    tremolo(v, tg, t, end, 4.5, 0.2);
    v.src(car, t, end);
    v.src(mod, t, end);
    v.done();
  },
  organ(d, t, m, vel, dur) {
    const v = voice(d);
    const f = mtof(m);
    const a = osc(v, wave('organ'), f);
    const b = osc(v, wave('organSoft'), f, 6); // chorus/leslie shimmer
    const tg = gainNode(v, 1);
    a.connect(tg);
    b.connect(tg);
    const lp = filter(v, 'lowpass', 5200, 0.5);
    tg.connect(lp).connect(v.out);
    // key click + percussion (third harmonic) as on a drawbar organ
    const perc = osc(v, 'sine', f * 3);
    const pg = gainNode(v, 0);
    pluck(pg.gain, t, 0.35 * vel, 0.002, 0.12);
    perc.connect(pg).connect(v.out);
    const end = adsr(v.out.gain, t, vel * 0.1, 0.006, 0.5, 0.95, dur, 0.04);
    tremolo(v, tg, t, end, 6.3, 0.22);
    [a, b, perc].forEach((o) => v.src(o, t, end));
    v.done();
  },
  vibes(d, t, m, vel, dur) {
    const v = voice(d);
    const f = mtof(m);
    const trem = gainNode(v, 0.8);
    const lfo = osc(v, 'sine', 5.2);
    const lfoAmt = gainNode(v, 0.2);
    lfo.connect(lfoAmt).connect(trem.gain);
    const a = osc(v, 'sine', f);
    const b = osc(v, 'sine', f * 4);
    const bg = gainNode(v, 0);
    pluck(bg.gain, t, 0.22, 0.001, 0.12);
    a.connect(trem);
    b.connect(bg).connect(trem);
    trem.connect(v.out);
    const g = v.out.gain;
    pluck(g, t, vel * 0.4, 0.002, 1.1);
    g.setTargetAtTime(0, t + Math.max(dur, 0.25), 0.25);
    const end = t + Math.max(dur, 0.25) + 1.5;
    [a, b, lfo].forEach((o) => v.src(o, t, end));
    v.done();
  },
  marimba(d, t, m, vel) {
    const v = voice(d);
    const f = mtof(m);
    const a = osc(v, 'sine', f);
    const b = osc(v, 'sine', f * 3.93);
    const bg = gainNode(v, 0);
    pluck(bg.gain, t, 0.28, 0.001, 0.035);
    a.connect(v.out);
    b.connect(bg).connect(v.out);
    const tau = clamp(0.5 - (m - 48) * 0.008, 0.12, 0.5);
    pluck(v.out.gain, t, vel * 0.5, 0.002, tau);
    const end = t + tau * 7;
    v.src(a, t, end);
    v.src(b, t, end);
    v.done();
  },
  glock(d, t, m, vel, dur) {
    bell(d, t, m, vel, dur, [[1, 1, 1], [2.76, 0.35, 0.3], [5.4, 0.12, 0.12]], 0.7, 0.28, false);
  },
  musicbox(d, t, m, vel, dur) {
    bell(d, t, m, vel, dur, [[1, 1, 1], [3.0, 0.25, 0.4], [5.97, 0.12, 0.15], [9.1, 0.05, 0.06]], 0.55, 0.3, false);
  },
  celesta(d, t, m, vel, dur) {
    bell(d, t, m, vel, dur, [[1, 1, 1], [2, 0.3, 0.4], [4, 0.1, 0.2]], 0.45, 0.26, true);
  },
  steeldrum(d, t, m, vel, dur) {
    const v = voice(d);
    const f = mtof(m);
    const parts = [[1, 1, 0.55], [2.002, 0.55, 0.3], [2.998, 0.3, 0.18], [4.01, 0.08, 0.1]];
    const oscs = parts.map(([r, amp, tau]) => {
      const o = osc(v, 'sine', f * r);
      o.frequency.setValueAtTime(f * r * 0.985, t);
      o.frequency.exponentialRampToValueAtTime(f * r, t + 0.03);
      const g = gainNode(v, 0);
      pluck(g.gain, t, amp, 0.003, tau);
      o.connect(g).connect(v.out);
      return o;
    });
    v.out.gain.setValueAtTime(vel * 0.32, t);
    v.out.gain.setTargetAtTime(0, t + Math.max(dur, 0.2) + 0.2, 0.15);
    const end = t + Math.max(dur, 0.2) + 1.2;
    oscs.forEach((o) => v.src(o, t, end));
    v.done();
  },
  nylon(d, t, m, vel, dur) {
    plucked(d, t, m, vel, dur, { wave: 'nylon', open: 14, close: 3, floor: 700, tau: 1.1, level: 0.42 });
  },
  steelgtr(d, t, m, vel, dur) {
    plucked(d, t, m, vel, dur, { wave: 'steel', open: 20, close: 5, floor: 1200, tau: 0.95, level: 0.34 });
  },
  jazzgtr(d, t, m, vel, dur) {
    plucked(d, t, m, vel, dur, { wave: 'archtop', open: 10, close: 3, floor: 600, tau: 0.6, tauMin: 0.18, level: 0.45, vib: 8 });
  },
  ukulele(d, t, m, vel, dur) {
    plucked(d, t, m, vel, dur, { wave: 'nylon', open: 16, close: 4, floor: 1100, tau: 0.5, tauMin: 0.2, level: 0.38 });
  },
  surfgtr(d, t, m, vel, dur) {
    plucked(d, t, m, vel, dur, { wave: 'steel', open: 24, close: 6, floor: 1800, q: 1.4, tau: 1.2, level: 0.4, trem: 15 });
  },
  lapsteel(d, t, m, vel, dur) {
    const v = voice(d);
    const f = mtof(m);
    const lp = filter(v, 'lowpass', f * 8, 0.8);
    sweepTo(lp.frequency, t, Math.max(900, f * 4), 0.4);
    const a = osc(v, wave('steel'), f);
    a.detune.setValueAtTime(-110, t); // the slide into the note
    a.detune.setTargetAtTime(0, t, 0.035);
    a.connect(lp).connect(v.out);
    const end = adsr(v.out.gain, t, vel * 0.34, 0.006, 0.8, 0.45, dur, 0.15);
    vibrato(v, [a], t, end, 5, 16, 0.2);
    v.src(a, t, end);
    v.done();
  },
  bass(d, t, m, vel, dur) {
    const v = voice(d);
    const f = mtof(m);
    const lp = filter(v, 'lowpass', 1800, 0.9);
    sweepTo(lp.frequency, t, 650, 0.25);
    const o = osc(v, wave('bass'), f);
    o.connect(lp).connect(v.out);
    const end = adsr(v.out.gain, t, vel * 0.34, 0.006, 0.5, 0.5, dur, 0.05);
    v.src(o, t, end);
    v.done();
  },
  ebass(d, t, m, vel, dur) {
    const v = voice(d);
    const f = mtof(m);
    const lp = filter(v, 'lowpass', 2400, 1.1);
    sweepTo(lp.frequency, t, 520, 0.3);
    const o = osc(v, wave('ebass'), f);
    const s = osc(v, 'sine', f);
    const sg = gainNode(v, 0.5);
    o.connect(lp).connect(v.out);
    s.connect(sg).connect(v.out);
    const end = adsr(v.out.gain, t, vel * 0.3, 0.004, 0.6, 0.65, dur, 0.05);
    v.src(o, t, end);
    v.src(s, t, end);
    v.done();
  },
  synthbass(d, t, m, vel, dur) {
    const v = voice(d);
    const f = mtof(m);
    const lp = filter(v, 'lowpass', 2400, 5);
    sweepTo(lp.frequency, t, 380, 0.18);
    const o = osc(v, 'sawtooth', f);
    const s = osc(v, 'sine', f / 2);
    const sg = gainNode(v, 0.6);
    const ws = v.node(v.ctx.createWaveShaper());
    ws.curve = softClipCurve();
    o.connect(lp).connect(ws).connect(v.out);
    s.connect(sg).connect(v.out);
    const end = adsr(v.out.gain, t, vel * 0.38, 0.004, 0.2, 0.6, dur, 0.04);
    v.src(o, t, end);
    v.src(s, t, end);
    v.done();
  },
  clav(d, t, m, vel, dur) {
    const v = voice(d);
    const f = mtof(m);
    const bp = filter(v, 'bandpass', f * 6, 1.8);
    sweepTo(bp.frequency, t, f * 2.5, 0.12);
    const o = osc(v, wave('clav'), f);
    o.connect(bp).connect(v.out);
    const g = v.out.gain;
    pluck(g, t, vel * 0.5, 0.001, 0.22);
    g.setTargetAtTime(0, t + Math.min(dur, 0.2), 0.02);
    v.src(o, t, t + Math.min(dur, 0.2) + 0.15);
    v.done();
  },
  trumpet(d, t, m, vel, dur) { brass(d, t, m, vel, dur, 1); },
  trombone(d, t, m, vel, dur) { brass(d, t, m, vel, dur, 0.55); },
  muted(d, t, m, vel, dur) { brass(d, t, m, vel, dur, 1.2, true); },
  sax(d, t, m, vel, dur) {
    const v = voice(d);
    const f = mtof(m);
    const lp = filter(v, 'lowpass', 600, 1.5);
    sweepTo(lp.frequency, t, 900 + 1600 * vel, 0.08);
    const a = osc(v, 'sawtooth', f, -5);
    const b = osc(v, 'square', f, 6);
    const bg = gainNode(v, 0.4);
    a.connect(lp);
    b.connect(bg).connect(lp);
    const body = filter(v, 'peaking', 1100, 1.2);
    body.gain.value = 4;
    lp.connect(body).connect(v.out);
    a.detune.setValueAtTime(-35, t); // breathy scoop
    a.detune.linearRampToValueAtTime(-5, t + 0.05);
    const end = adsr(v.out.gain, t, vel * 0.2, 0.03, 0.3, 0.8, dur, 0.07);
    if (dur > 0.35) vibrato(v, [a, b], t, end, 5.3, 14, 0.18);
    v.src(a, t, end);
    v.src(b, t, end);
    const n = noiseSrc(v); // breath
    const ng = gainNode(v, 0);
    pluck(ng.gain, t, 0.03 * vel, 0.02, 0.08);
    n.connect(filter(v, 'bandpass', 2500, 1.5)).connect(ng).connect(v.out);
    v.src(n, t, Math.min(end, t + 0.6), noiseOffset());
    v.done();
  },
  flute(d, t, m, vel, dur) {
    const v = voice(d);
    const f = mtof(m);
    const a = osc(v, 'sine', f);
    const b = osc(v, 'triangle', f);
    const bg = gainNode(v, 0.15);
    a.connect(v.out);
    b.connect(bg).connect(v.out);
    const end = adsr(v.out.gain, t, vel * 0.3, 0.05, 0.3, 0.85, dur, 0.08);
    vibrato(v, [a, b], t, end, 5, 9, 0.2);
    v.src(a, t, end);
    v.src(b, t, end);
    const n = noiseSrc(v);
    const bp = filter(v, 'bandpass', f * 2, 3);
    const ng = gainNode(v, 0);
    pluck(ng.gain, t, 0.05 * vel, 0.03, 0.12);
    n.connect(bp).connect(ng).connect(v.out);
    v.src(n, t, end, noiseOffset());
    v.done();
  },
  whistle(d, t, m, vel, dur) {
    const v = voice(d);
    const f = mtof(m);
    const a = osc(v, 'sine', f);
    a.detune.setValueAtTime(-60, t);
    a.detune.setTargetAtTime(0, t, 0.025);
    a.connect(v.out);
    const end = adsr(v.out.gain, t, vel * 0.22, 0.03, 0.3, 0.85, dur, 0.06);
    vibrato(v, [a], t, end, 5.6, 18, 0.12);
    v.src(a, t, end);
    const n = noiseSrc(v);
    const ng = gainNode(v, 0);
    pluck(ng.gain, t, 0.025 * vel, 0.02, 0.1);
    n.connect(filter(v, 'bandpass', f, 6)).connect(ng).connect(v.out);
    v.src(n, t, end, noiseOffset());
    v.done();
  },
  clarinet(d, t, m, vel, dur) {
    reed(d, t, m, vel, dur, { wave: 'clarinet', detune: [0], cutoff: 2600, level: 0.3, attack: 0.04, vib: 6 });
  },
  accordion(d, t, m, vel, dur) {
    reed(d, t, m, vel, dur, { detune: [0, 13], cutoff: 3600, level: 0.17, vib: 0 });
  },
  melodica(d, t, m, vel, dur) {
    reed(d, t, m, vel, dur, { detune: [0, 4], cutoff: 2600, band: 1400, level: 0.2, attack: 0.02, vib: 7 });
  },
  harmonica(d, t, m, vel, dur) {
    reed(d, t, m, vel, dur, { detune: [0, 7], cutoff: 3000, band: 1200, level: 0.2, attack: 0.03, bend: 70, trem: 5.5, vib: 10 });
  },
  violin(d, t, m, vel, dur) { stringsVoice(d, t, m, vel, dur, 0.06, 3400, 0.13); },
  strings(d, t, m, vel, dur) { stringsVoice(d, t, m, vel * 0.7, dur, 0.35, 2200); },
};

/**
 * Loudness trims so every instrument sits at about the same perceived level
 * for the same part volume (measured: a one-octave phrase per instrument,
 * rendered offline and measured in LUFS; normalised to -14 LUFS).
 */
export const LEVEL = {
  piano: 0.99,
  honkytonk: 0.98,
  lofipiano: 0.97,
  rhodes: 0.79,
  organ: 1.91,
  vibes: 0.78,
  marimba: 0.78,
  glock: 0.75,
  musicbox: 0.79,
  celesta: 1.02,
  steeldrum: 0.82,
  nylon: 0.83,
  steelgtr: 1.15,
  jazzgtr: 0.88,
  ukulele: 1.19,
  surfgtr: 1.0,
  lapsteel: 0.98,
  bass: 1.02,
  ebass: 0.84,
  synthbass: 0.9,
  clav: 2.2,
  trumpet: 1.12,
  trombone: 1.23,
  muted: 1.32,
  sax: 1.26,
  flute: 0.71,
  whistle: 1.0,
  clarinet: 0.68,
  accordion: 1.08,
  melodica: 0.83,
  harmonica: 0.94,
  violin: 1.48,
  strings: 1.5,
};
