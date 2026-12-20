// Super Solitaire: background music player.
//
// Scores come from the pure composer (composer.js); this module plays them
// with the synthesised instruments (instruments.js):
//
//  * a lookahead scheduler (setTimeout every 25 ms, notes placed up to 120 ms
//    ahead in AudioContext time), so timing is sample-accurate even when the
//    main thread is busy;
//  * seamless loops (the score's loop length is exact, swing included);
//  * 1.5 s equal-power crossfades between tracks, quick fades into stings;
//  * per-part gain, pan and reverb send; the drum kit is pre-rendered.
//
// API (docs/INTERFACES.md):
//   playMusic(trackIndex 0..39 | 'title' | 'menu' | 'victory' | 'gameover')
//   stopMusic(fadeSec), getBeat() -> 0..1, TRACKS: [{id, name: {en, sv}, scene}]
// Extras: currentTrackInfo(), describeTrack(x), scheduleMusicUntil(t),
//   musicReady(), compose(x).

import { ctxOrNull, isOffline, buses, onUnlock } from './engine.js';
import { INSTRUMENTS, playDrum, ensureKit, LEVEL } from './instruments.js';
import { compose, TRACKS, trackKey } from './composer.js';

export { TRACKS, compose };

const LOOKAHEAD = 0.12;
const TICK_MS = 25;
const CROSSFADE = 1.5;

/** Time of step s within the loop (seconds), swing applied. */
function stepTime(score, s) {
  const sub = score.meter.sub;
  const stepDur = 60 / score.bpm / sub;
  if (!score.swing || sub !== 4) return s * stepDur;
  const beatStart = Math.floor(s / sub) * sub;
  const p = s - beatStart;
  const B = 2 + (2 / 3) * score.swing; // where the off-beat eighth lands
  const q = p < 2 ? p * (B / 2) : B + (p - 2) * ((4 - B) / 2);
  return (beatStart + q) * stepDur;
}

/** Vinyl crackle + hiss loop (lo-fi texture), generated once per context. */
let vinylCache = null;
function vinylBuffer(ctx) {
  if (vinylCache && vinylCache.ctx === ctx) return vinylCache.buf;
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * 4);
  const buf = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    let seed = 1234 + ch * 777;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    for (let i = 0; i < len; i++) {
      lp += 0.08 * ((rnd() * 2 - 1) - lp); // warm hiss
      d[i] = lp * 0.12;
    }
    const pops = 70;
    for (let k = 0; k < pops; k++) {
      const at = Math.floor(rnd() * (len - 200));
      const amp = (rnd() < 0.1 ? 0.9 : 0.25) * (rnd() * 0.7 + 0.3);
      const n = 20 + Math.floor(rnd() * 60);
      for (let i = 0; i < n; i++) d[at + i] += amp * Math.exp(-i / 6) * (rnd() * 2 - 1);
    }
  }
  vinylCache = { ctx, buf };
  return buf;
}

class Track {
  constructor(score, start) {
    const ctx = ctxOrNull();
    const b = buses();
    this.ctx = ctx;
    this.score = score;
    this.key = score.id;
    this.t0 = start;
    this.stepDur = 60 / score.bpm / score.meter.sub;
    this.beatDur = 60 / score.bpm;
    this.loopDur = score.steps * this.stepDur;
    this.stopAt = Infinity;
    this.loopN = 0;
    this.idx = 0;
    this.finished = false;

    this.fade = ctx.createGain();
    this.fade.gain.value = 0;
    this.fade.connect(b.musicBus);
    const hp = ctx.createBiquadFilter(); // keep bass and kick out of the reverb
    hp.type = 'highpass';
    hp.frequency.value = 280;
    // the reverb return is not behind `fade`, so the send fades with it
    this.sendFade = ctx.createGain();
    this.sendFade.gain.value = 0;
    hp.connect(this.sendFade).connect(b.musicVerbIn);
    this.graph = [this.fade, hp, this.sendFade];
    this.parts = score.parts.map((p) => {
      const g = ctx.createGain();
      g.gain.value = p.vol * (LEVEL[p.inst] || 1) * (score.gain || 1);
      const pan = ctx.createStereoPanner();
      pan.pan.value = p.pan || 0;
      const send = ctx.createGain();
      send.gain.value = (p.verb === undefined ? 0.6 : p.verb) * score.verb;
      g.connect(pan).connect(this.fade);
      pan.connect(send).connect(hp);
      this.graph.push(g, pan, send);
      return { ...p, bus: g, send };
    });

    // flatten all events into one time-ordered list (seconds within the loop)
    const evs = [];
    this.parts.forEach((p) => {
      for (const e of p.events) evs.push({ t: stepTime(score, e.s) + (e.o || 0), p, e });
    });
    evs.sort((a, b) => a.t - b.t);
    this.events = evs;

    if (score.texture === 'vinyl') {
      const src = ctx.createBufferSource();
      src.buffer = vinylBuffer(ctx);
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0.22;
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.value = 2500;
      lp.Q.value = 0.4;
      src.connect(lp).connect(g).connect(this.fade);
      src.start(start);
      this.texture = src;
      this.graph.push(g, lp);
    }
    this.rngState = (score.bpm * 7919) >>> 0;
    this.solo = PLAYER.solo;
  }

  rnd() {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  fadeTo(target, sec) {
    const now = this.ctx.currentTime;
    for (const param of [this.fade.gain, this.sendFade.gain]) {
      const from = param.value;
      param.cancelScheduledValues(now);
      const n = 32;
      const curve = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = i / (n - 1);
        const shape = target > from ? Math.sin(x * Math.PI / 2) : 1 - Math.cos(x * Math.PI / 2);
        curve[i] = from + (target - from) * shape;
      }
      param.setValueAtTime(from, now);
      param.setValueCurveAtTime(curve, now + 0.001, sec);
    }
  }

  scheduleUntil(limit) {
    const ctx = this.ctx;
    const evs = this.events;
    if (!evs.length) return;
    let guard = 0;
    while (guard++ < 5000) {
      if (this.idx >= evs.length) {
        if (!this.score.loop) {
          this.finished = true;
          if (this.stopAt === Infinity) this.stopAt = this.t0 + this.loopDur + 4;
          return;
        }
        this.loopN++;
        this.idx = 0;
      }
      const ev = evs[this.idx];
      const t = this.t0 + this.loopN * this.loopDur + ev.t;
      if (t >= limit || t >= this.stopAt) return;
      this.idx++;
      if (t < ctx.currentTime - 0.04) continue; // starved timer: drop late notes
      this.play(ev, Math.max(t, ctx.currentTime));
    }
  }

  play(ev, t) {
    const { p, e } = ev;
    if (this.solo && !this.solo.includes(p.id)) return;
    if (p.kind === 'drums') {
      const vel = e.v * (0.9 + this.rnd() * 0.16);
      playDrum(p.bus, t + (this.rnd() - 0.5) * 0.004, e.k, vel);
      return;
    }
    const inst = INSTRUMENTS[e.i || p.inst];
    if (!inst) return;
    const jitter = (this.rnd() + this.rnd() - 1) * 0.005;
    const vel = Math.min(1, e.v * (0.93 + this.rnd() * 0.12));
    const dur = Math.max(0.05, e.d * this.stepDur * (p.legato || 0.9));
    inst(p.bus, Math.max(this.ctx.currentTime, t + jitter), e.m, vel, dur);
  }

  dispose() {
    if (this.texture) {
      try { this.texture.stop(); } catch { /* already stopped */ }
      this.texture.disconnect();
    }
    this.graph.forEach((n) => n.disconnect());
  }
}

// ---------------------------------------------------------------------------
// Player
// ---------------------------------------------------------------------------

const PLAYER = { tracks: [], current: null, timer: null, pending: undefined, waiting: false, solo: null };

/** Dev/test: only play these part ids in tracks started from now on (null = all). */
export function setSolo(ids) {
  PLAYER.solo = ids && ids.length ? ids : null;
}

function tick() {
  PLAYER.timer = null;
  const ctx = ctxOrNull();
  if (!ctx) return;
  pump(ctx.currentTime + LOOKAHEAD);
  if (PLAYER.tracks.length && !isOffline()) PLAYER.timer = setTimeout(tick, TICK_MS);
}

function pump(limit) {
  const ctx = ctxOrNull();
  if (PLAYER.current && PLAYER.current.ctx !== ctx) PLAYER.current = null;
  PLAYER.tracks = PLAYER.tracks.filter((tr) => {
    if (tr.ctx !== ctx || tr.stopAt + 3 < ctx.currentTime) {
      tr.dispose();
      if (PLAYER.current === tr) PLAYER.current = null;
      return false;
    }
    return true;
  });
  for (const tr of PLAYER.tracks) tr.scheduleUntil(limit);
}

function ensureTimer() {
  if (!PLAYER.timer && !isOffline()) PLAYER.timer = setTimeout(tick, TICK_MS);
}

function stopTrack(tr, sec) {
  if (!tr || tr.stopAt !== Infinity) return;
  const s = Math.max(0.05, sec);
  tr.fadeTo(0, s);
  tr.stopAt = tr.ctx.currentTime + s;
  if (tr.texture) {
    try { tr.texture.stop(tr.stopAt + 0.05); } catch { /* ignore */ }
  }
}

/**
 * Start a level track (0..39) or theme ('title', 'menu', 'victory',
 * 'gameover'), crossfading from whatever plays. The same looping track
 * keeps running. Before the audio is unlocked the request is remembered.
 */
export function playMusic(x) {
  const ctx = ctxOrNull();
  if (!ctx) {
    PLAYER.pending = x;
    if (!PLAYER.waiting) {
      PLAYER.waiting = true;
      onUnlock(() => {
        PLAYER.waiting = false;
        if (PLAYER.pending !== undefined) playMusic(PLAYER.pending);
      });
    }
    return;
  }
  PLAYER.pending = undefined;
  ensureKit(ctx);
  const key = trackKey(x);
  const cur = PLAYER.current;
  if (cur && cur.ctx === ctx && cur.key === key && cur.stopAt === Infinity && cur.score.loop) return;
  const score = compose(key);
  const isSting = !score.loop;
  stopTrack(cur, isSting ? 0.35 : CROSSFADE);
  const tr = new Track(score, ctx.currentTime + (isSting ? 0.08 : 0.05));
  tr.fadeTo(1, isSting ? 0.02 : (cur ? CROSSFADE : 0.6));
  PLAYER.current = tr;
  PLAYER.tracks.push(tr);
  pump(ctx.currentTime + LOOKAHEAD);
  ensureTimer();
}

/** Fade the music out (seconds). */
export function stopMusic(fadeSec = 1) {
  PLAYER.pending = undefined;
  if (!ctxOrNull()) return;
  stopTrack(PLAYER.current, fadeSec);
  PLAYER.current = null;
}

/** 0..1 pulse on every beat (stronger on the downbeat) for visuals. */
export function getBeat() {
  const ctx = ctxOrNull();
  const tr = PLAYER.current;
  if (!ctx || !tr || tr.finished) return 0;
  const t = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
  if (t < tr.t0) return 0;
  const beats = (t - tr.t0) / tr.beatDur;
  const phase = beats - Math.floor(beats);
  const down = Math.floor(beats) % tr.score.meter.beats === 0 ? 1 : 0.7;
  return down * Math.exp(-phase * 5);
}

/** Metadata of the playing track (name, key, tempo, groove), or null. */
export function currentTrackInfo() {
  const tr = PLAYER.current;
  if (!tr) return null;
  return { id: tr.score.id, name: tr.score.name, scene: tr.score.scene, ...tr.score.info };
}

/** Track metadata without playing it. */
export function describeTrack(x) {
  const s = compose(x);
  return { id: s.id, name: s.name, scene: s.scene, seconds: s.steps * 60 / s.bpm / s.meter.sub, ...s.info };
}

/** Offline rendering / tests: schedule everything up to context time `until`. */
export function scheduleMusicUntil(until) {
  if (ctxOrNull()) pump(until);
}

/** Resolves when the drum sample cache is ready. */
export function musicReady() {
  const ctx = ctxOrNull();
  return ctx ? ensureKit(ctx) : Promise.resolve();
}
