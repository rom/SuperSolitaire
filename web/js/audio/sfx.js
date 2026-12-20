// Super Solitaire: synthesised sound effects.
//
// sfx(name, {pan?, rate?, vel?}) plays one effect through the sfx bus.
//   pan  -1..1   stereo position (e.g. where on the table the card is)
//   rate ~0.5..2 pitch / speed factor (e.g. rising chimes for a run of
//                foundation moves); 1 = normal
//   vel  0..1    loudness (default 1)
//   delay  s     start this many seconds from now (e.g. staggered deals)
//
// Nothing is loaded from files. Card sounds are built from band-passed noise
// (paper), short damped modes (card edges, clicks) and soft low thumps (felt);
// every play is randomly varied a little in pitch, brightness and timing so
// repeated deals never sound machine-gunned. The dense effects (riffle
// shuffle, crowd applause) are rendered once per AudioContext into buffers by
// small DSP routines below; musical rewards reuse the music instruments.

import { ctxOrNull, buses, voice, noiseBuffer, duckMusic } from './engine.js';
import { INSTRUMENTS as I, DRUMS, tone, hiss, metal, mtof } from './instruments.js';

const MAX_ACTIVE = 28;
const IMPORTANT = new Set(['win', 'lose', 'levelup', 'cheer', 'shuffle']);
const MIN_GAP = { hover: 0.05, click: 0.03, tick: 0.03, deal: 0.018, flip: 0.02, place: 0.02, pickup: 0.03 };

const state = { active: 0, last: new Map(), lastCtx: null, buffers: null, bufCtx: null };

const rnd = (a, b) => a + Math.random() * (b - a);
const vary = (x, pct) => x * (1 + (Math.random() * 2 - 1) * pct);

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

/** Band-passed noise whose centre sweeps through the given points. */
function sweep(d, t, dur, freqs, vel, q = 1.5, shape = 0.45) {
  const v = voice(d);
  const s = v.ctx.createBufferSource();
  s.buffer = noiseBuffer();
  const bp = v.node(v.ctx.createBiquadFilter());
  bp.type = 'bandpass';
  bp.Q.value = q;
  bp.frequency.setValueAtTime(freqs[0], t);
  freqs.slice(1).forEach((f, i) => {
    bp.frequency.exponentialRampToValueAtTime(f, t + dur * (i + 1) / (freqs.length - 1));
  });
  s.connect(bp).connect(v.out);
  const g = v.out.gain;
  g.setValueAtTime(0, t);
  g.linearRampToValueAtTime(vel, t + dur * shape);
  g.linearRampToValueAtTime(0, t + dur);
  v.src(s, t, t + dur + 0.02, Math.random() * 1.5);
  v.done();
}

/** Short paper "tick": a bright click with a little body. */
function paperClick(d, t, vel, bright = 1) {
  hiss(d, t, 'highpass', vary(3800, 0.15) * bright, 0.8, vary(0.004, 0.2), vel * 0.7);
  hiss(d, t, 'bandpass', vary(2400, 0.15) * bright, 1.4, vary(0.008, 0.2), vel * 0.45);
}

/** A card landing on felt: soft low thump + muffled noise. */
function feltTap(d, t, vel, pitch = 1) {
  tone(d, t, vary(170, 0.08) * pitch, vary(105, 0.08) * pitch, 0.028, vel * 0.6, 'sine', 0.02);
  hiss(d, t, 'lowpass', vary(1300, 0.15), 0.7, 0.018, vel * 0.5);
}

/** Bell / chime: fundamental plus inharmonic partials. */
function chime(d, t, midi, vel, tau = 0.5) {
  const f = mtof(midi);
  tone(d, t, f, f, tau, vel * 0.28, 'sine', 0.01);
  tone(d, t, f * 2.76, f * 2.76, tau * 0.35, vel * 0.1, 'sine', 0.01);
  tone(d, t, f * 5.4, f * 5.4, tau * 0.15, vel * 0.045, 'sine', 0.01);
}

function blip(d, t, f0, f1, vel, tau = 0.05, type = 'triangle') {
  tone(d, t, f0, f1, tau, vel, type, Math.min(0.06, tau));
}

function horns(d, t, notes, vel, dur) {
  notes.forEach((m, i) => (m >= 62 ? I.trumpet : I.trombone)(d, t + i * 0.004, m, vel * (i ? 0.75 : 1), dur));
}

function roll(d, t, dur, rate, vel) {
  const n = Math.floor(dur * rate);
  for (let i = 0; i < n; i++) DRUMS.snare(d, t + i / rate, vel * (0.4 + 0.6 * i / n));
}

function playBuffer(d, t, buf, vel, rate = 1) {
  const v = voice(d, vel);
  const s = v.ctx.createBufferSource();
  s.buffer = buf;
  s.playbackRate.value = rate;
  s.connect(v.out);
  v.src(s, t, t + buf.duration / rate + 0.02);
  v.done();
}

// ---------------------------------------------------------------------------
// Pre-rendered buffers (computed once per AudioContext)
// ---------------------------------------------------------------------------

/** RBJ band-pass biquad as a per-sample closure. */
function bandpass(freq, q, rate) {
  const w = 2 * Math.PI * freq / rate;
  const alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha;
  const b0 = alpha / a0;
  const a1 = -2 * Math.cos(w) / a0;
  const a2 = (1 - alpha) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x) => {
    const y = b0 * x - b0 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

function makeBuffer(ctx, seconds, fill, peakTo = 0.9) {
  const rate = ctx.sampleRate;
  const buf = ctx.createBuffer(2, Math.floor(rate * seconds), rate);
  const L = buf.getChannelData(0);
  const R = buf.getChannelData(1);
  fill(L, R, rate);
  let peak = 0;
  for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  if (peak > 0) {
    const k = peakTo / peak;
    for (let i = 0; i < L.length; i++) {
      L[i] *= k;
      R[i] *= k;
    }
  }
  return buf;
}

/** One card edge flicking past the thumb: a damped noisy click. */
function addFlick(L, R, rate, at, f, decay, amp, pan) {
  const start = Math.floor(at * rate);
  const n = Math.min(L.length - start, Math.floor(decay * 8 * rate));
  const bp = bandpass(f, 1.6, rate);
  for (let i = 0; i < n; i++) {
    const e = Math.exp(-i / (decay * rate));
    const s = bp(Math.random() * 2 - 1) * e * 3 + (i < 6 ? (Math.random() - 0.5) * 0.6 : 0);
    L[start + i] += s * amp * (1 - pan);
    R[start + i] += s * amp * pan;
  }
}

/** Riffle shuffle: two halves riffled together, then the bridge and squaring. */
function shuffleBuffer(ctx) {
  return makeBuffer(ctx, 1.35, (L, R, rate) => {
    // the riffle: ~52 cards flicking from two packets (left/right), speeding up
    const n = 52;
    for (let k = 0; k < n; k++) {
      const x = k / n;
      const at = 0.06 + 0.62 * (x - 0.18 * x * x) + rnd(-0.004, 0.004);
      const side = k % 2 ? 0.25 : 0.75;
      addFlick(L, R, rate, at, rnd(2600, 5200), rnd(0.0025, 0.006), rnd(0.25, 0.5), side + rnd(-0.1, 0.1));
    }
    // paper friction under the riffle
    const lp = bandpass(3000, 0.5, rate);
    for (let i = 0; i < 0.75 * rate; i++) {
      const x = i / (0.75 * rate);
      const s = lp(Math.random() * 2 - 1) * 0.12 * Math.sin(Math.PI * x);
      L[i] += s;
      R[i] += s;
    }
    // the bridge: a soft cascading whirr
    const bp = bandpass(2200, 0.8, rate);
    const b0 = Math.floor(0.82 * rate);
    const bn = Math.floor(0.3 * rate);
    for (let i = 0; i < bn && b0 + i < L.length; i++) {
      const x = i / bn;
      const flutter = 0.6 + 0.4 * Math.sin(i / rate * 2 * Math.PI * 70);
      const s = bp(Math.random() * 2 - 1) * 0.5 * Math.sin(Math.PI * x) * flutter;
      L[b0 + i] += s;
      R[b0 + i] += s;
    }
    // squaring the deck: two taps
    [1.18, 1.25].forEach((at, j) => {
      const i0 = Math.floor(at * rate);
      const lpf = bandpass(380, 0.9, rate);
      for (let i = 0; i < 0.04 * rate && i0 + i < L.length; i++) {
        const e = Math.exp(-i / (0.008 * rate));
        const s = (lpf(Math.random() * 2 - 1) * 3 + Math.sin(2 * Math.PI * 160 * i / rate) * 0.5) * e * (j ? 0.5 : 0.8);
        L[i0 + i] += s;
        R[i0 + i] += s;
      }
    });
  });
}

/** Crowd applause (hundreds of filtered noise grains) with a few cheers. */
function cheerBuffer(ctx) {
  return makeBuffer(ctx, 3.4, (L, R, rate) => {
    const dur = 3.4;
    const claps = 650;
    for (let k = 0; k < claps; k++) {
      // dense at the start, thinning towards the end
      const at = Math.pow(Math.random(), 1.35) * (dur - 0.15);
      const i0 = Math.floor(at * rate);
      const bp = bandpass(rnd(700, 2600), rnd(0.8, 1.8), rate);
      const pan = rnd(0.05, 0.95);
      const amp = rnd(0.3, 1) * (1 - 0.7 * at / dur) * Math.min(1, at * 8 + 0.3);
      const decay = rnd(0.004, 0.012);
      for (let i = 0; i < decay * 7 * rate && i0 + i < L.length; i++) {
        const s = bp(Math.random() * 2 - 1) * Math.exp(-i / (decay * rate)) * amp;
        L[i0 + i] += s * (1 - pan);
        R[i0 + i] += s * pan;
      }
    }
    // voiced "yeah!"s: glottal saw through two vowel formants
    for (let v = 0; v < 9; v++) {
      const start = rnd(0.05, 0.6);
      const len = rnd(0.5, 1.1);
      const f0 = rnd(140, 320);
      const f1 = bandpass(rnd(600, 850), 5, rate);
      const f2 = bandpass(rnd(1100, 1700), 7, rate);
      const pan = rnd(0.1, 0.9);
      const amp = rnd(0.06, 0.14);
      const i0 = Math.floor(start * rate);
      const n = Math.min(L.length - i0, Math.floor(len * rate));
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const x = i / n;
        const f = f0 * (1 + 0.3 * Math.sin(Math.PI * Math.min(1, x * 1.4)));
        ph += f / rate;
        const src = ((ph % 1) * 2 - 1) * 0.7 + (Math.random() * 2 - 1) * 0.4;
        const env = Math.min(1, x * 10) * Math.pow(1 - x, 1.6);
        const s = (f1(src) + 0.6 * f2(src)) * env * amp;
        L[i0 + i] += s * (1 - pan);
        R[i0 + i] += s * pan;
      }
    }
    // one whistle
    let ph = 0;
    const w0 = Math.floor(0.4 * rate);
    for (let i = 0; i < 0.6 * rate && w0 + i < L.length; i++) {
      const x = i / (0.6 * rate);
      ph += (2000 + 700 * Math.sin(Math.PI * x)) / rate;
      const s = Math.sin(2 * Math.PI * ph) * 0.05 * Math.sin(Math.PI * x);
      L[w0 + i] += s * 0.4;
      R[w0 + i] += s;
    }
  }, 0.8);
}

function buffers(ctx) {
  if (state.bufCtx !== ctx) {
    state.bufCtx = ctx;
    state.buffers = { shuffle: shuffleBuffer(ctx), cheer: cheerBuffer(ctx) };
  }
  return state.buffers;
}

// ---------------------------------------------------------------------------
// The effects: (dest, time, opts, ctx) -> length in seconds.
// opts.r is the pitch factor, opts.v the velocity.
// ---------------------------------------------------------------------------

const VERB = {
  win: 0.35, levelup: 0.35, cheer: 0.2, lose: 0.3, star: 0.35, combo: 0.25, hint: 0.4, coin: 0.2,
  foundation: 0.18, whoosh: 0.15, undo: 0.12,
};

/** Output trims (measured peak levels → a consistent hierarchy: UI ticks quiet, card sounds moderate, rewards on top). */
const TRIM = {
  deal: 0.45, flip: 2.4, pickup: 3.4, place: 2.5, foundation: 1.17, stock: 1.24, recycle: 0.62, shuffle: 0.67,
  click: 5, hover: 4.5, tick: 3.16, whoosh: 0.85, invalid: 0.45, undo: 1, hint: 0.67, combo: 0.62, star: 0.65,
  coin: 2.07, levelup: 0.7, win: 0.6, lose: 1, cheer: 0.72,
};

const SFX = {
  deal(d, t, o) {
    const v = o.v;
    // the slide out of the deck, then the snap onto the table
    sweep(d, t, vary(0.075, 0.2), [vary(1800, 0.15) * o.r, vary(5200, 0.15) * o.r], v * 0.45, 1.2, 0.6);
    const land = t + vary(0.07, 0.15);
    paperClick(d, land, v * 0.8, o.r);
    feltTap(d, land, v * 0.6, o.r);
    return 0.25;
  },
  flip(d, t, o) {
    const v = o.v;
    sweep(d, t, vary(0.05, 0.2), [vary(900, 0.2) * o.r, vary(2800, 0.2) * o.r], v * 0.25, 1.1, 0.5);
    hiss(d, t + 0.012, 'bandpass', vary(3600, 0.15) * o.r, 1.6, 0.006, v * 0.45);
    hiss(d, t + vary(0.04, 0.15), 'bandpass', vary(3000, 0.15) * o.r, 1.4, 0.009, v * 0.55);
    return 0.2;
  },
  pickup(d, t, o) {
    const v = o.v;
    sweep(d, t, vary(0.06, 0.2), [vary(1500, 0.15) * o.r, vary(3400, 0.15) * o.r], v * 0.28, 1.3, 0.3);
    hiss(d, t, 'bandpass', vary(4200, 0.15) * o.r, 1.6, 0.005, v * 0.3);
    return 0.2;
  },
  place(d, t, o) {
    const v = o.v;
    feltTap(d, t, v * 0.9, o.r);
    paperClick(d, t + 0.002, v * 0.4, o.r * 0.9);
    return 0.2;
  },
  foundation(d, t, o) {
    const v = o.v;
    feltTap(d, t, v * 0.7, o.r);
    paperClick(d, t, v * 0.5, o.r);
    tone(d, t + 0.01, 3100 * o.r, 3050 * o.r, 0.012, v * 0.18, 'sine', 0.005); // bright tick
    const m = 84 + 12 * Math.log2(o.r) + Math.round(rnd(-0.4, 0.4));
    chime(d, t + 0.03, m, v * 0.8, 0.45);
    chime(d, t + 0.09, m + 7, v * 0.45, 0.35);
    return 1;
  },
  stock(d, t, o) {
    const v = o.v;
    sweep(d, t, 0.06, [2200 * o.r, 4600 * o.r], v * 0.35, 1.2, 0.5);
    hiss(d, t + 0.05, 'bandpass', vary(3200, 0.12) * o.r, 1.5, 0.007, v * 0.45);
    feltTap(d, t + 0.06, v * 0.45, o.r);
    return 0.3;
  },
  recycle(d, t, o) {
    const v = o.v;
    sweep(d, t, 0.32, [5000 * o.r, 900 * o.r], v * 0.4, 1.1, 0.3);
    for (let k = 0; k < 9; k++) {
      hiss(d, t + 0.03 + k * rnd(0.018, 0.026), 'bandpass', rnd(2500, 4500) * o.r, 1.6, 0.004, v * rnd(0.15, 0.3));
    }
    feltTap(d, t + 0.3, v * 0.8, o.r * 0.9);
    return 0.6;
  },
  shuffle(d, t, o, ctx) {
    playBuffer(d, t, buffers(ctx).shuffle, 0.55 * o.v, vary(1, 0.04) * o.r);
    return 1.45;
  },
  click(d, t, o) {
    hiss(d, t, 'bandpass', vary(2600, 0.05), 1.2, 0.004, 0.4 * o.v);
    tone(d, t, 1500 * o.r, 1450 * o.r, 0.01, 0.2 * o.v);
    return 0.1;
  },
  hover(d, t, o) {
    tone(d, t, 2400 * o.r, 2350 * o.r, 0.01, 0.1 * o.v);
    return 0.08;
  },
  tick(d, t, o) {
    tone(d, t, 1250 * o.r, 1200 * o.r, 0.012, 0.32 * o.v, 'sine', 0.005);
    hiss(d, t, 'bandpass', 4200, 2, 0.003, 0.15 * o.v);
    return 0.1;
  },
  whoosh(d, t, o) {
    sweep(d, t, 0.42 / o.r, [300 * o.r, 2600 * o.r, 600 * o.r], 0.55 * o.v, 1.3);
    return 0.55;
  },
  invalid(d, t, o) {
    // soft "bonk": two low rounded knocks, a touch apart, gently falling
    const v = o.v;
    [0, 0.11].forEach((dt, i) => {
      const f0 = (i ? 150 : 185) * o.r;
      tone(d, t + dt, f0 * 1.15, f0, 0.07, v * 0.55, 'sine', 0.03);
      tone(d, t + dt, f0 * 2.02, f0 * 2, 0.03, v * 0.12, 'sine', 0.02);
      hiss(d, t + dt, 'lowpass', 700, 0.7, 0.015, v * 0.15);
    });
    return 0.4;
  },
  undo(d, t, o) {
    sweep(d, t, 0.22, [3600 * o.r, 900 * o.r], 0.3 * o.v, 1.4, 0.25);
    blip(d, t + 0.05, 880 * o.r, 587 * o.r, 0.16 * o.v, 0.08, 'sine');
    feltTap(d, t + 0.2, 0.4 * o.v, o.r);
    return 0.5;
  },
  hint(d, t, o) {
    // sparkle: quick rising pentatonic pings with a shimmer
    const notes = [88, 91, 93, 96, 100];
    notes.forEach((m, i) => chime(d, t + i * 0.045 + rnd(0, 0.01), m + 12 * Math.log2(o.r), 0.45 * o.v, 0.25));
    sweep(d, t, 0.35, [5000, 9000], 0.05 * o.v, 2, 0.3);
    return 0.8;
  },
  combo(d, t, o) {
    const base = 72 + 12 * Math.log2(o.r);
    [0, 4, 7, 12].forEach((iv, i) => I.vibes(d, t + i * 0.06, base + iv, 0.75 * o.v, 0.2));
    chime(d, t + 0.18, base + 24, 0.4 * o.v, 0.5);
    return 1.4;
  },
  star(d, t, o) {
    const base = 84 + 12 * Math.log2(o.r);
    [0, 7, 12, 16, 19].forEach((iv, i) => I.glock(d, t + i * 0.05, base + iv, 0.7 * o.v, 0.3));
    hiss(d, t + 0.05, 'highpass', 8000, 0.7, 0.15, 0.04 * o.v, 0.05);
    return 1.5;
  },
  coin(d, t, o) {
    const f1 = 988 * o.r;
    blip(d, t, f1, f1, 0.13 * o.v, 0.04, 'square');
    blip(d, t + 0.07, f1 * 1.335, f1 * 1.335, 0.13 * o.v, 0.22, 'square');
    metal(d, t + 0.07, 2600 * o.r, 0.05 * o.v, 0.12, 1.33);
    return 0.8;
  },
  levelup(d, t, o) {
    duckMusic(0.6, 1.6, 1);
    roll(d, t, 0.32, 26, 0.45 * o.v);
    [0, 0.11, 0.22].forEach((dt) => horns(d, t + dt, [79, 74, 71, 55], 0.75 * o.v, 0.08));
    horns(d, t + 0.36, [84, 79, 76, 72, 48], 0.95 * o.v, 0.9);
    DRUMS.crash(d, t + 0.36, 0.8 * o.v);
    DRUMS.kick(d, t + 0.36, 0.9 * o.v);
    [84, 88, 91, 96].forEach((m, i) => I.glock(d, t + 0.45 + i * 0.07, m, 0.6 * o.v, 0.3));
    return 2.4;
  },
  win(d, t, o, ctx) {
    duckMusic(0.65, 2.2, 1.2);
    const run = [60, 64, 67, 72, 76, 79, 84];
    run.forEach((m, i) => I.piano(d, t + i * 0.045, m, 0.6 * o.v, 0.3));
    roll(d, t + 0.05, 0.28, 26, 0.4 * o.v);
    horns(d, t + 0.34, [76, 72, 67, 60], 0.9 * o.v, 0.12);
    horns(d, t + 0.52, [84, 79, 76, 72, 48], 1 * o.v, 1.3);
    DRUMS.crash(d, t + 0.52, 0.9 * o.v);
    DRUMS.kick(d, t + 0.52, o.v);
    [96, 100, 103].forEach((m, i) => I.glock(d, t + 0.6 + i * 0.06, m, 0.5 * o.v, 0.4));
    playBuffer(d, t + 0.45, buffers(ctx).cheer, 0.28 * o.v);
    return 3.6;
  },
  lose(d, t, o) {
    duckMusic(0.6, 2.2, 1);
    [58, 57, 56].forEach((m, i) => I.trombone(d, t + i * 0.36, m, 0.75 * o.v, 0.3));
    I.trombone(d, t + 1.08, 55, 0.8 * o.v, 1.1);
    return 2.6;
  },
  cheer(d, t, o, ctx) {
    playBuffer(d, t, buffers(ctx).cheer, 0.55 * o.v, vary(1, 0.03) * o.r);
    return 3.5;
  },
};

/** Effect names (settings / dev pages / tests). */
export const SFX_NAMES = Object.keys(SFX);

/**
 * Play a sound effect. Silently ignored before the audio is unlocked, for
 * unknown names, when too many effects already sound, or when the same
 * effect was just triggered (hover spam etc.).
 */
export function sfx(name, opts = {}) {
  const ctx = ctxOrNull();
  const b = buses();
  const fn = SFX[name];
  if (!ctx || !b || !fn || ctx.state === 'closed') return;
  if (state.lastCtx !== ctx) {
    state.lastCtx = ctx;
    state.last.clear();
    state.active = 0;
  }
  const now = ctx.currentTime + Math.max(0, Number(opts.delay) || 0);
  const last = state.last.get(name);
  if (last !== undefined && now - last < (MIN_GAP[name] || 0.025) && now >= last) return;
  if (state.active >= MAX_ACTIVE && !IMPORTANT.has(name)) return;
  state.last.set(name, now);

  const vel = Math.min(1, Math.max(0, opts.vel === undefined ? 1 : Number(opts.vel) || 0));
  const rate = Math.min(3, Math.max(0.3, Number(opts.rate) || 1));
  const out = ctx.createGain();
  out.gain.value = TRIM[name] || 1;
  const pan = ctx.createStereoPanner();
  pan.pan.value = Math.min(1, Math.max(-1, Number(opts.pan) || 0));
  const send = ctx.createGain();
  send.gain.value = VERB[name] || 0.06;
  out.connect(pan).connect(b.sfxBus);
  pan.connect(send).connect(b.sfxVerbIn);

  const t = now + 0.005;
  const len = fn(out, t, { v: vel, r: rate, ...opts, vel, rate }, ctx);

  // A silent clock source says (sample-accurately, also offline) when the
  // effect is over so its routing nodes can be released.
  state.active++;
  const clock = ctx.createConstantSource();
  const mute = ctx.createGain();
  mute.gain.value = 0;
  clock.connect(mute).connect(out);
  clock.onended = () => {
    state.active--;
    [clock, mute, out, pan, send].forEach((n) => n.disconnect());
  };
  clock.start(t);
  clock.stop(t + len + 1.5);
}
