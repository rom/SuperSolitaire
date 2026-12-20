// Super Solitaire: the composer. Pure and deterministic (no WebAudio), so it
// runs in Node for tests and in the browser for music.js.
//
// compose(key) turns a style (styles.js) and a seed into a complete score:
//
//   score = {
//     id, name: {en, sv}, scene, bpm, meter: {beats, sub}, stepsPerBar, bars,
//     steps (loop length in steps), swing (0..1), loop: bool, verb, texture,
//     info: {groove, key: {en, sv}, bpm, boss},
//     parts: [{id, inst, kind: 'notes'|'drums', vol, pan, verb, legato,
//              events: [{s, d, m, v, o?, i?}] | [{s, k, v}]}],
//     sections: [{label, start, bars}],
//   }
//
// s = start step (may be fractional), d = length in steps, m = MIDI note,
// v = velocity 0..1, o = extra time offset in seconds (strums), i = per-note
// instrument override; drum events carry k = drum voice.
//
// How a track is written:
//  * Harmony: per-section progressions (roman numerals) from the style's bank.
//  * Form: e.g. AABA or three 12-bar blues choruses, plus repeated A sections
//    that differ only in their cadence (open on the first A, closed later).
//  * Melody: every section is a chain of two-bar slots following a phrase plan
//    (M motif, m motif sequenced onto the new chord, N contrasting idea,
//    C full cadence, H half cadence, R rest where another instrument answers).
//    A motif is a rhythm (from the style's rhythm cells) plus a contour of
//    scale steps shaped as an arch with gap-filling after leaps; it is
//    realised over the chords with chord tones on strong beats and long notes.
//    Cadences step into their goal note (root of the tonic, or a chord tone
//    for half cadences). Sections end with optional pick-up notes that lead
//    stepwise into the next section's first note.
//  * Accompaniment: bass, comping, pads, horn riffs and drums from pattern
//    strings; walking bass is generated with chromatic approach notes.

import {
  mod12, clamp, rngFrom, hashStr, pick, SCALES, parseChord, voicing, nearestIn, chordScale,
  scaleStep, fitRange, keyName,
} from './theory.js';
import {
  VENUES, INSTRUMENT_RANGES, LEAD_RANGE, CELLS, DRUMSETS, PROGS, PLANS, levelStyle, THEMES, MIX_TRIM,
} from './styles.js';

export { VENUES, INSTRUMENT_RANGES };

const VEL = { X: 1, x: 0.72, o: 0.4, g: 0.22 };

// ---------------------------------------------------------------------------
// Track list
// ---------------------------------------------------------------------------

/** The 40 level tracks: TRACKS[L - 1] plays in level L. */
export const TRACKS = Array.from({ length: 40 }, (_, i) => {
  const st = levelStyle(i + 1);
  return { id: st.id, name: st.name, scene: st.venue, boss: !!st.boss, groove: st.groove };
});

export const THEME_IDS = ['title', 'menu', 'victory', 'gameover'];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Onsets of a pattern string: [{pos, len, c}] with len counting '-' holds. */
function onsets(str) {
  const out = [];
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (c === '.' || c === '-' || c === ' ') continue;
    let len = 1;
    while (i + len < str.length && str[i + len] === '-') len++;
    out.push({ pos: i, len, c });
  }
  return out;
}

/** The bar of a (possibly two-bar) pattern for bar index b. */
function barOf(pat, spb, b) {
  if (pat.length === spb) return pat;
  if (pat.length === spb * 2) return pat.slice((b % 2) * spb, (b % 2) * spb + spb);
  if (pat.length > spb && pat.length % spb === 0) {
    const n = pat.length / spb;
    return pat.slice((b % n) * spb, (b % n) * spb + spb);
  }
  throw new Error(`pattern length ${pat.length} does not fit ${spb} steps: ${pat}`);
}

function bassNote(pc, lo) {
  return lo + mod12(pc - lo);
}

// ---------------------------------------------------------------------------
// Melody
// ---------------------------------------------------------------------------

/** Contour in scale steps for n notes: an arch, steps mostly, gaps filled. */
function genContour(n, rng, archUp) {
  const out = [];
  let last = 0;
  for (let k = 0; k < n; k++) {
    const rising = archUp ? k < n * 0.55 : k >= n * 0.45;
    let dir = rising ? 1 : -1;
    if (rng() < 0.22) dir = -dir;
    let x;
    const r = rng();
    if (Math.abs(last) >= 3) x = -Math.sign(last) * (rng() < 0.75 ? 1 : 2); // gap fill
    else if (r < 0.12) x = 0;
    else if (r < 0.66) x = dir;
    else if (r < 0.86) x = 2 * dir;
    else x = (3 + Math.floor(rng() * 2)) * dir;
    out.push(x);
    last = x;
  }
  return out;
}

class Composer {
  constructor(style, seed) {
    this.st = style;
    this.seed = seed;
    const rng = rngFrom(seed);
    this.rng = rng;
    const st = style;
    this.meter = st.meter;
    this.spb = st.meter.beats * st.meter.sub;
    this.beat = st.meter.sub;
    // Mode, key, tempo
    const bank = PROGS[st.prog];
    let minor;
    if (st.mode === 'either') minor = rng() < 0.5;
    else minor = st.mode === 'minor';
    if (!bank[minor ? 'minor' : 'major']) minor = !minor;
    this.minor = minor;
    this.tonic = pick(rng, st.keys);
    this.bpm = Math.round(st.bpm[0] + (st.bpm[1] - st.bpm[0]) * rng());
    const scaleName = (st.scale && st.scale[minor ? 'minor' : 'major']) || (minor ? 'minor' : 'major');
    this.scale = SCALES[scaleName].map((x) => mod12(x + this.tonic));
    this.tonicChord = parseChord(minor ? 'i' : 'I', this.tonic);
    // Progressions per section label
    const progs = bank[minor ? 'minor' : 'major'];
    this.labels = [...new Set(st.form)];
    this.chords = {};
    for (const label of this.labels) {
      const choices = progs[label] || progs.A || Object.values(progs)[0];
      const bars = pick(rng, choices);
      const halves = [];
      for (const bar of bars) {
        const cs = bar.split(' ').map((s) => parseChord(s, this.tonic));
        halves.push(cs[0], cs[1] || cs[0]);
      }
      this.chords[label] = halves;
    }
    // Section timeline
    this.sections = [];
    let bar = 0;
    st.form.forEach((label, i) => {
      const bars = this.chords[label].length / 2;
      const later = st.form.indexOf(label, i + 1) !== -1;
      this.sections.push({ label, start: bar, bars, open: later && st.form.slice(0, i).indexOf(label) === -1, idx: i });
      bar += bars;
    });
    this.bars = bar;
    this.steps = bar * this.spb;
    // Lead instrument
    this.leadInst = pick(rng, st.lead.inst);
    this.leadRange = st.lead.range || LEAD_RANGE[this.leadInst];
    this.altInst = st.lead.alt || null;
    this.cells = CELLS[st.cells];
    this.parts = [];
  }

  /** Chord at an absolute step (wraps). */
  chordAt(step) {
    const s = ((Math.floor(step) % this.steps) + this.steps) % this.steps;
    const bar = Math.floor(s / this.spb);
    const sec = this.sections.find((x) => bar >= x.start && bar < x.start + x.bars);
    const local = s - sec.start * this.spb;
    const half = Math.floor(local / (this.spb / 2));
    return this.chords[sec.label][half];
  }

  /** Is a melody note at bar position pos (len steps) metrically strong? */
  strong(pos, len) {
    const half = this.meter.beats === 3 ? this.spb : this.spb / 2;
    return pos % half === 0 || len >= this.beat * 2;
  }

  // -- melody -------------------------------------------------------------

  /** A motif: rhythm over two bars plus a contour. */
  makeMotif(rng, archUp, sparse) {
    const busy = this.cells.busy;
    const r1 = sparse ? pick(rng, this.cells.end) : pick(rng, busy);
    let r2 = pick(rng, this.cells.end);
    const rhythm = [];
    onsets(r1).forEach((o) => rhythm.push({ pos: o.pos, len: o.len }));
    onsets(r2).forEach((o) => rhythm.push({ pos: o.pos + this.spb, len: o.len }));
    if (!rhythm.length) rhythm.push({ pos: 0, len: this.spb });
    const ints = genContour(rhythm.length - 1, rng, archUp);
    return { rhythm, ints };
  }

  /** Realise a rhythm + contour starting near `start` over section chords. */
  realise(notes, secStart, base, rhythm, ints, start, opts = {}) {
    const [lo, hi] = opts.range || this.leadRange;
    let m = null;
    let first = null;
    rhythm.forEach((r, k) => {
      const abs = secStart + base + r.pos;
      // anticipations (long syncopated notes just before a strong beat) take the next chord
      const ant = r.len >= this.beat && (r.pos % this.beat) >= this.beat / 2 ? this.beat / 2 : 0;
      const ch = this.chordAt(abs + ant);
      const pcs = chordScale(this.scale, ch);
      if (k === 0) {
        m = fitRange(nearestIn(start, ch.pcs, opts.bias || 1), ch.pcs, lo, hi);
      } else {
        const step = ints[k - 1] || 0;
        const prev = m;
        m = scaleStep(prev, step, pcs);
        // out of range: mirror the step (melodic reflection), then fold by octaves
        if (m > hi || m < lo) m = scaleStep(prev, -step, pcs);
        m = fitRange(m, pcs, lo, hi);
      }
      if (this.strong((base + r.pos) % this.spb, r.len) || r.len >= this.beat * 1.5) {
        const dir = k > 0 && ints[k - 1] < 0 ? -1 : 1;
        let c = nearestIn(m, ch.pcs, dir);
        if (c > hi || c < lo) c = nearestIn(m, ch.pcs, -dir);
        if (c > hi || c < lo) c = fitRange(c, ch.pcs, lo, hi);
        m = c;
      }
      if (first === null) first = m;
      const vel = this.strong((base + r.pos) % this.spb, r.len) ? 0.92 : 0.76;
      notes.push({ s: base + r.pos, d: r.len, m, v: vel });
    });
    return { first, last: m };
  }

  /** Cadence bar: a short approach that steps into the goal note. */
  cadence(notes, secStart, base, rng, kind, prevPitch) {
    const [lo, hi] = this.leadRange;
    const cell = pick(rng, this.cells.cad);
    const ons = onsets(cell);
    const goalPos = ons[ons.length - 1].pos;
    const ch = this.chordAt(secStart + base + goalPos);
    let goalPcs;
    if (kind === 'C') goalPcs = ch.root === this.tonicChord.root ? [ch.root] : [ch.root, ch.pcs[1]];
    else goalPcs = [ch.pcs[1], ch.pcs[2]];
    const goal = fitRange(nearestIn(prevPitch, goalPcs), goalPcs.concat(ch.pcs), lo + 2, hi - 2);
    const pcs = chordScale(this.scale, ch);
    const n = ons.length;
    const fromAbove = rng() < 0.6;
    ons.forEach((o, k) => {
      const back = n - 1 - k;
      let m = back === 0 ? goal : scaleStep(goal, fromAbove ? back : -back, pcs);
      if (back && this.strong(base + o.pos, o.len)) {
        const chHere = this.chordAt(secStart + base + o.pos);
        m = nearestIn(m, chHere.pcs, fromAbove ? 1 : -1);
      }
      m = clamp(m, lo, hi);
      notes.push({ s: base + o.pos, d: o.len + (back === 0 ? 2 : 0), m, v: back === 0 ? 0.95 : 0.8 });
    });
    return goal;
  }

  /** Melody for one section; memoised per label and cadence type. */
  sectionMelody(sec) {
    const key = `${sec.label}:${sec.open ? 'open' : 'closed'}`;
    this.melodies = this.melodies || {};
    if (this.melodies[key]) return this.melodies[key];
    const rng = rngFrom(this.seed ^ hashStr(`mel:${sec.label}`));
    const planName = (this.st.plans && this.st.plans[sec.label]) || (sec.label === 'B' ? 'B8' : 'A8');
    let plan = PLANS[planName];
    if (plan.length * 2 !== sec.bars) plan = sec.bars === 16 ? PLANS.A16 : sec.bars === 12 ? PLANS.blues : PLANS.A8;
    const [lo, hi] = this.leadRange;
    const span = hi - lo;
    const isB = sec.label === 'B' || sec.label === 'S';
    // registers: A sits in the lower-middle, B climbs higher
    const centre = lo + span * (isB ? 0.62 : 0.42);
    const M = this.makeMotif(rng, true, false);
    const N = this.makeMotif(rng, rng() < 0.5, rng() < 0.3);
    const seqShift = pick(rng, [2, -2, 3, 1]);
    const notes = [];
    const fills = [];
    let pitch = Math.round(centre);
    let mStart = null;
    let nStart = null;
    plan.forEach((tok, i) => {
      const base = i * 2 * this.spb;
      const secStart = sec.start * this.spb;
      let tk = tok;
      if (!sec.open && i === plan.length - 1 && tk === 'H') tk = 'C';
      if (sec.open && i === plan.length - 1 && tk === 'C') tk = 'H';
      switch (tk) {
        case 'M': {
          const st = mStart === null ? pitch : mStart;
          const r = this.realise(notes, secStart, base, M.rhythm, M.ints, st);
          if (mStart === null) mStart = r.first;
          pitch = r.last;
          break;
        }
        case 'm': {
          const st = (mStart === null ? pitch : mStart) + seqShift;
          pitch = this.realise(notes, secStart, base, M.rhythm, M.ints, st).last;
          break;
        }
        case 'N': {
          const st = nStart === null ? pitch + (isB ? 2 : 0) : nStart;
          const r = this.realise(notes, secStart, base, N.rhythm, N.ints, st);
          if (nStart === null) nStart = r.first;
          pitch = r.last;
          break;
        }
        case 'n': {
          const st = (nStart === null ? pitch : nStart) - seqShift;
          pitch = this.realise(notes, secStart, base, N.rhythm, N.ints, st).last;
          break;
        }
        case 'C':
        case 'H':
          // arrival in the first bar of the slot; the second bar breathes
          // (room for a pick-up into the next phrase)
          pitch = this.cadence(notes, secStart, base, rng, tk, pitch);
          break;
        case 'R': {
          // the lead rests; the fill instrument answers with a one-bar lick
          const lick = onsets(pick(rng, this.cells.fill)).map((o) => ({ pos: o.pos, len: o.len }));
          const ints = genContour(lick.length, rng, rng() < 0.4);
          this.realise(fills, secStart, base + (rng() < 0.5 ? 0 : this.spb), lick, ints, pitch + 5,
            { range: this.fillRange() });
          break;
        }
        default: break;
      }
    });
    const out = { notes, fills };
    this.melodies[key] = out;
    return out;
  }

  fillRange() {
    const inst = this.fillInst();
    const r = LEAD_RANGE[inst] || [60, 84];
    return [r[0], Math.min(r[1], r[0] + 19)];
  }

  fillInst() {
    const c = this.st.comp.inst;
    return LEAD_RANGE[c] ? c : 'piano';
  }

  writeMelody() {
    const lead = [];
    const alt = [];
    const fills = [];
    const labels = this.sections.map((s) => s.label);
    const lastA = labels.lastIndexOf(labels[0]);
    const useAlt = !!this.altInst && this.sections.length > 2;
    // the final A (or the solo chorus) goes to the alternate lead instrument
    const hasSolo = labels.includes('S');
    const isAlt = this.sections.map((sec, i) => useAlt && i > 0 && (hasSolo ? sec.label === 'S' : i === lastA));
    const ranges = [this.leadRange, this.altInst ? LEAD_RANGE[this.altInst] : this.leadRange];
    const fold = (m, [lo, hi]) => {
      let x = m;
      while (x > hi) x -= 12;
      while (x < lo) x += 12;
      return clamp(x, lo, hi);
    };
    this.sections.forEach((sec, i) => {
      const mel = this.sectionMelody(sec);
      const off = sec.start * this.spb;
      const target = isAlt[i] ? alt : lead;
      mel.notes.forEach((n) => target.push({ ...n, s: n.s + off, m: isAlt[i] ? fold(n.m, ranges[1]) : n.m }));
      mel.fills.forEach((n) => fills.push({ ...n, s: n.s + off, v: n.v * 0.85 }));
    });
    // pick-ups: lead stepwise into the next section when the last bar is free
    const all = lead.concat(alt).sort((a, b) => a.s - b.s);
    const rng = rngFrom(this.seed ^ 0x9e37);
    this.sections.forEach((sec, i) => {
      const ni = (i + 1) % this.sections.length;
      const end = (sec.start + sec.bars) * this.spb;
      const nextStart = this.sections[ni].start * this.spb;
      const firstNext = all.find((n) => n.s >= nextStart && n.s < nextStart + this.beat);
      if (!firstNext || rng() < 0.3) return;
      const pickupLen = this.beat === 3 ? 3 : 2; // eighth notes
      const count = this.meter.beats === 3 ? 2 : 3;
      const from = end - count * pickupLen;
      if (all.some((n) => n.s + n.d > from - this.beat / 2 && n.s < end)) return;
      if (fills.some((n) => n.s + n.d > from && n.s < end)) return;
      const alt2 = isAlt[ni];
      const target = alt2 ? alt : lead;
      const pcs = chordScale(this.scale, this.chordAt(from));
      const below = rng() < 0.6;
      for (let k = 0; k < count; k++) {
        const m = fold(scaleStep(firstNext.m, below ? -(count - k) : count - k, pcs), ranges[alt2 ? 1 : 0]);
        target.push({ s: from + k * pickupLen, d: pickupLen, m, v: 0.7 + 0.05 * k });
      }
    });
    this.parts.push({ id: 'lead', inst: this.leadInst, kind: 'notes', vol: this.st.lead.vol || 0.8, pan: this.st.lead.pan || 0.05, verb: 1, legato: 0.92, events: lead });
    if (alt.length) this.parts.push({ id: 'lead2', inst: this.altInst, kind: 'notes', vol: this.st.lead.vol || 0.8, pan: -0.05, verb: 1, legato: 0.92, events: alt });
    if (fills.length) this.parts.push({ id: 'fill', inst: this.fillInst(), kind: 'notes', vol: 0.42, pan: 0.18, verb: 1, legato: 0.85, events: fills });
  }

  // -- bass ---------------------------------------------------------------

  writeBass() {
    const b = this.st.bass;
    if (!b) return;
    const events = [];
    const lo = b.lo || 31;
    const range = INSTRUMENT_RANGES[b.inst];
    const rng = rngFrom(this.seed ^ 0xba55);
    let prev = bassNote(this.tonicChord.root, lo);
    for (let bar = 0; bar < this.bars; bar++) {
      const s0 = bar * this.spb;
      const nextRoot = this.chordAt(s0 + this.spb).root;
      if (b.walk) {
        // walking: root on 1, chord/scale tones heading for the next root, approach note last
        const beats = this.meter.beats;
        const notes = [];
        for (let k = 0; k < beats; k++) {
          const s = s0 + k * this.beat;
          const ch = this.chordAt(s);
          const chNext = this.chordAt(s + this.beat);
          let m;
          if (k === 0 || (k === beats / 2 && ch !== this.chordAt(s - 1))) {
            m = nearestIn(prev, [ch.root]);
            if (m < lo) m += 12;
            if (m > lo + 17) m -= 12;
          } else if (k === beats - 1 || chNext !== ch) {
            const target = nearestIn(prev, [chNext.root]);
            const r = rng();
            if (r < 0.5) m = target + (prev > target ? 1 : -1);
            else if (r < 0.8) m = scaleStep(target, prev > target ? 1 : -1, this.scale);
            else m = nearestIn(prev, [chNext.pcs[2]]);
          } else {
            const target = nearestIn(prev, [nextRoot]);
            const dir = target >= prev ? 1 : -1;
            const pcs = rng() < 0.6 ? ch.pcs : chordScale(this.scale, ch);
            m = scaleStep(prev, dir * (rng() < 0.7 ? 1 : 2), pcs);
          }
          if (m < range[0] + 2) m += 12;
          if (m > lo + 19) m -= 12;
          notes.push(m);
          prev = m;
        }
        notes.forEach((m, k) => events.push({ s: s0 + k * this.beat, d: this.beat, m, v: k % 2 ? 0.74 : 0.86 }));
        continue;
      }
      const pats = b.pats;
      const pat = barOf(pats[Math.floor(bar / (pats[0].length / this.spb)) % pats.length], this.spb, bar);
      for (const o of onsets(pat)) {
        const s = s0 + o.pos;
        const ch = this.chordAt(s);
        const root = bassNote(ch.root, lo);
        let m;
        switch (o.c) {
          case '3': m = root + ch.iv[1]; break;
          case '5': m = root + (ch.iv[2] || 7); break;
          case '6': m = root + 9; break;
          case '7': m = root + (ch.iv[3] && ch.iv[3] < 12 ? ch.iv[3] : 10); break;
          case '8': m = root + 12; break;
          case 'Q': m = root + (ch.iv[2] || 7) - 12; break;
          case 'N': m = bassNote(nextRoot, lo); break;
          case 'A': m = bassNote(nextRoot, lo) - 1; break;
          case 'B': m = bassNote(nextRoot, lo) + 1; break;
          default: m = root;
        }
        if (m < range[0]) m += 12;
        if (m > range[1]) m -= 12;
        const v = o.c === 'r' ? 0.6 : o.pos === 0 ? 0.9 : 0.78;
        events.push({ s, d: o.len, m, v });
      }
    }
    this.parts.push({ id: 'bass', inst: b.inst, kind: 'notes', vol: (b.vol || 0.75) * 0.8, pan: 0, verb: 0.15, legato: 0.92, events });
  }

  // -- comping ------------------------------------------------------------

  writeComp(c, id) {
    if (!c) return;
    const events = [];
    let prev = null;
    const range = INSTRUMENT_RANGES[c.inst];
    const lowLo = Math.max(range[0], c.lo - 14);
    for (let bar = 0; bar < this.bars; bar++) {
      const s0 = bar * this.spb;
      const pats = c.pats;
      const twoBar = pats[0].length === this.spb * 2;
      const pat = barOf(pats[(twoBar ? Math.floor(bar / 2) : bar) % pats.length], this.spb, bar);
      for (const o of onsets(pat)) {
        let s = s0 + o.pos;
        // syncopated comping anticipates the next chord
        let look = s;
        if (c.anticipate && (o.pos % (this.spb / 2)) >= this.spb / 2 - this.beat / 2) look = s + this.beat / 2;
        const ch = this.chordAt(look);
        const v = voicing(ch, c.lo, c.hi, c.voices || 4, prev);
        prev = v;
        const low = Math.max(lowLo, bassNote(ch.root, c.lo - 12));
        const lowFifth = Math.max(lowLo, bassNote(ch.pcs[2], c.lo - 12));
        const acc = o.c === o.c.toUpperCase();
        const vel = acc ? 0.85 : 0.62;
        const d = o.len;
        switch (o.c) {
          case 'C': case 'c':
            v.forEach((m, i) => events.push({ s, d, m, v: vel, o: i * 0.004 }));
            break;
          case 'B':
            events.push({ s, d, m: low, v: 0.85 });
            v.forEach((m, i) => events.push({ s, d, m, v: 0.75, o: 0.006 + i * 0.004 }));
            break;
          case 'b': events.push({ s, d, m: low, v: 0.8 }); break;
          case 'f': events.push({ s, d, m: lowFifth, v: 0.72 }); break;
          case 'D': case 'd': case 'U': case 'u': {
            const notes = [low, ...v];
            const up = o.c === 'U' || o.c === 'u';
            const seq = up ? notes.slice(1).reverse() : notes;
            seq.forEach((m, i) => events.push({ s, d: Math.max(d, 2), m, v: vel * (up ? 0.7 : 0.85), o: i * 0.011 }));
            break;
          }
          case 'x':
            v.slice(0, 3).forEach((m, i) => events.push({ s, d: 0.5, m, v: 0.25, o: i * 0.004 }));
            break;
          default: {
            const idx = Number(o.c);
            if (!Number.isNaN(idx)) {
              const list = [low, ...v];
              events.push({ s, d: Math.max(d, 2), m: list[Math.min(idx, list.length - 1)], v: 0.7 });
            }
          }
        }
      }
    }
    events.forEach((e) => { e.m = clamp(e.m, range[0], range[1]); });
    this.parts.push({ id, inst: c.inst, kind: 'notes', vol: c.vol || 0.4, pan: c.pan || 0, verb: 0.8, legato: c.legato || 0.9, events });
  }

  writePad() {
    const p = this.st.pad;
    if (!p) return;
    const events = [];
    let prev = null;
    const half = this.spb / 2;
    for (const sec of this.sections) {
      if (p.in && !p.in.includes(sec.label)) continue;
      let s = sec.start * this.spb;
      const end = (sec.start + sec.bars) * this.spb;
      while (s < end) {
        const ch = this.chordAt(s);
        let len = half;
        while (s + len < end && this.chordAt(s + len) === ch && len < this.spb * 2) len += half;
        const v = voicing(ch, p.lo, p.hi, p.voices || 4, prev);
        prev = v;
        v.forEach((m) => events.push({ s, d: len, m, v: 0.7 }));
        s += len;
      }
    }
    this.parts.push({ id: 'pad', inst: p.inst, kind: 'notes', vol: p.vol || 0.2, pan: p.pan || 0, verb: 1.2, legato: 1, events });
  }

  writeRiff() {
    const r = this.st.riff;
    if (!r) return;
    const events = [];
    const rng = rngFrom(this.seed ^ 0x51ff);
    const boss = !!this.st.boss;
    for (const sec of this.sections) {
      if (!boss && r.in && !r.in.includes(sec.label)) continue;
      if (boss && r.in && !r.in.includes(sec.label) && sec.label !== 'A') continue;
      let top = Math.round((r.lo + r.hi) / 2);
      for (let bar = 0; bar < sec.bars; bar++) {
        const pat = barOf(r.pats[0], this.spb, bar);
        for (const o of onsets(pat)) {
          const s = (sec.start + bar) * this.spb + o.pos;
          const look = (o.pos % (this.spb / 2)) >= this.spb / 2 - this.beat / 2 ? s + this.beat / 2 : s;
          const ch = this.chordAt(look);
          top = fitRange(nearestIn(top + Math.round((rng() - 0.5) * 5), ch.pcs), ch.pcs, r.lo, r.hi);
          const notes = [top];
          let x = top;
          for (let k = 0; k < 2; k++) {
            x -= 1;
            while (!ch.pcs.includes(mod12(x))) x -= 1;
            notes.push(x);
          }
          const d = o.c === 'X' ? 1.5 : o.len;
          notes.forEach((m, i) => {
            const inst = r.inst === 'brass' ? (m >= 62 ? 'trumpet' : 'trombone') : r.inst;
            events.push({ s, d, m, v: i ? 0.7 : 0.9, o: i * 0.003, i: inst });
          });
          if (r.inst === 'brass') events.push({ s, d, m: top - 12, v: 0.65, o: 0.004, i: 'trombone' });
        }
      }
    }
    this.parts.push({ id: 'riff', inst: r.inst === 'brass' ? 'trumpet' : r.inst, kind: 'notes', vol: r.vol || 0.32, pan: 0.12, verb: 0.9, legato: 0.9, events });
  }

  // -- drums --------------------------------------------------------------

  writeDrums() {
    const set = DRUMSETS[this.st.drums] || DRUMSETS.none;
    const events = [];
    const boss = !!this.st.boss;
    for (const sec of this.sections) {
      const useAlt = set.alt && (boss || sec.label === 'B' || sec.label === 'S');
      for (let bar = 0; bar < sec.bars; bar++) {
        const absBar = sec.start + bar;
        const lanes = { ...(useAlt ? set.alt : set.main) };
        const last = bar === sec.bars - 1;
        if (last && set.fill) Object.assign(lanes, set.fill);
        for (const [k, pat] of Object.entries(lanes)) {
          for (const o of onsets(barOf(pat, this.spb, absBar))) {
            events.push({ s: absBar * this.spb + o.pos, k, v: VEL[o.c] || 0.72 });
          }
        }
        if (bar === 0 && (set.crash || boss) && Object.keys(set.main).length) {
          events.push({ s: absBar * this.spb, k: 'crash', v: boss ? 0.8 : 0.6 });
        }
      }
    }
    events.sort((a, b) => a.s - b.s);
    this.parts.push({ id: 'drums', inst: 'drums', kind: 'drums', vol: this.st.drumVol || 0.55, pan: 0, verb: 0.35, events });
  }

  build() {
    this.writeMelody();
    this.writeBass();
    this.writeComp(this.st.comp, 'comp');
    this.writeComp(this.st.comp2, 'comp2');
    this.writePad();
    this.writeRiff();
    this.writeDrums();
    this.parts.forEach((p) => p.events.sort((a, b) => a.s - b.s || (a.o || 0) - (b.o || 0)));
    const st = this.st;
    return {
      id: st.id,
      name: st.name,
      scene: st.venue || null,
      bpm: this.bpm,
      meter: this.meter,
      stepsPerBar: this.spb,
      bars: this.bars,
      steps: this.steps,
      swing: this.meter.sub === 4 ? st.swing || 0 : 0,
      loop: true,
      verb: st.verb || 0.25,
      texture: st.texture || null,
      boss: !!st.boss,
      info: {
        groove: st.groove || '',
        style: st.styleName,
        key: keyName(this.tonic, this.minor),
        bpm: this.bpm,
        lead: this.leadInst,
        boss: !!st.boss,
      },
      sections: this.sections.map((s) => ({ label: s.label, start: s.start, bars: s.bars })),
      // chord per half bar: [{sym, root, pcs}] (for tests and visualisers)
      harmony: Array.from({ length: this.bars * 2 }, (_, i) => {
        const ch = this.chordAt(i * (this.spb / 2));
        return { sym: ch.sym, root: ch.root, pcs: ch.pcs };
      }),
      parts: this.parts,
    };
  }
}

// ---------------------------------------------------------------------------
// Stings (hand-written; short, not looped)
// ---------------------------------------------------------------------------

function sting(kind) {
  const n = (s, d, m, v = 0.85, i, o = 0) => ({ s, d, m, v, i, o });
  if (kind === 'victory') {
    // a bright swing fanfare: vibes run, horn hits, final F6/9 chord
    const lead = [];
    [65, 69, 72, 76, 77, 81, 84].forEach((m, k) => lead.push(n(k, 1, m, 0.8)));
    const horns = [];
    [[8, [72, 69, 65]], [10, [74, 70, 65]], [12, [76, 72, 67]]].forEach(([s, ms]) => {
      ms.forEach((m, i) => horns.push(n(s, 1.5, m, 0.9, m >= 62 ? 'trumpet' : 'trombone', i * 0.003)));
    });
    [81, 77, 74, 72, 69, 65].forEach((m, i) => horns.push(n(16, 14, m, 0.95, m >= 62 ? 'trumpet' : 'trombone', i * 0.003)));
    horns.push(n(16, 14, 53, 0.8, 'trombone'));
    const bass = [n(8, 2, 41, 0.9), n(10, 2, 43, 0.9), n(12, 2, 45, 0.9), n(16, 12, 29, 1)];
    const drums = [];
    for (let k = 0; k < 8; k++) drums.push({ s: 8 + k, k: 'snare', v: 0.35 + k * 0.07 });
    drums.push({ s: 16, k: 'crash', v: 1 }, { s: 16, k: 'kick', v: 1 });
    const chimes = [n(18, 8, 89, 0.6), n(19, 8, 93, 0.5), n(20, 8, 96, 0.5)];
    return {
      id: 'victory', name: { en: 'Victory', sv: 'Seger' }, bpm: 150, meter: { beats: 4, sub: 4 }, stepsPerBar: 16,
      bars: 2, steps: 32, swing: 0.4, loop: false, verb: 0.35, texture: null, scene: null, boss: false,
      info: { groove: 'Fanfare', key: keyName(5, false), bpm: 150, lead: 'vibes', boss: false },
      sections: [{ label: 'A', start: 0, bars: 2 }],
      parts: [
        { id: 'lead', inst: 'vibes', kind: 'notes', vol: 0.6, pan: 0.1, verb: 1, legato: 1, events: lead },
        { id: 'riff', inst: 'trumpet', kind: 'notes', vol: 0.42, pan: 0, verb: 1, legato: 0.95, events: horns },
        { id: 'bass', inst: 'bass', kind: 'notes', vol: 0.8, pan: 0, verb: 0.2, legato: 0.95, events: bass },
        { id: 'chime', inst: 'glock', kind: 'notes', vol: 0.35, pan: -0.2, verb: 1.2, legato: 1, events: chimes },
        { id: 'drums', inst: 'drums', kind: 'drums', vol: 0.7, pan: 0, verb: 0.4, events: drums },
      ],
    };
  }
  // game over: the classic sad trombone over a dark piano chord
  const tb = [n(0, 3, 58, 0.85), n(4, 3, 57, 0.85), n(8, 3, 56, 0.85), n(12, 16, 55, 0.9)];
  const piano = [n(12, 16, 43, 0.6), n(12, 16, 50, 0.5, undefined, 0.01), n(12, 16, 55, 0.5, undefined, 0.02), n(12, 16, 58, 0.5, undefined, 0.03)];
  const drums = [{ s: 12, k: 'brush', v: 0.6 }, { s: 12, k: 'kick', v: 0.5 }];
  return {
    id: 'gameover', name: { en: 'Game over', sv: 'Spelet slut' }, bpm: 84, meter: { beats: 4, sub: 4 }, stepsPerBar: 16,
    bars: 2, steps: 32, swing: 0, loop: false, verb: 0.35, texture: null, scene: null, boss: false,
    info: { groove: 'Sad trombone', key: keyName(0, true), bpm: 84, lead: 'trombone', boss: false },
    sections: [{ label: 'A', start: 0, bars: 2 }],
    parts: [
      { id: 'lead', inst: 'trombone', kind: 'notes', vol: 0.75, pan: 0, verb: 1, legato: 0.95, events: tb },
      { id: 'comp', inst: 'piano', kind: 'notes', vol: 0.45, pan: -0.1, verb: 1, legato: 1, events: piano },
      { id: 'drums', inst: 'drums', kind: 'drums', vol: 0.6, pan: 0, verb: 0.5, events: drums },
    ],
  };
}

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------

const cache = new Map();

/** Normalise a playMusic argument to a track key ('L01'..'L40' or a theme). */
export function trackKey(x) {
  if (typeof x === 'number' && Number.isFinite(x)) return `L${String(clamp(Math.round(x), 0, 39) + 1).padStart(2, '0')}`;
  if (typeof x === 'string' && THEME_IDS.includes(x)) return x;
  if (typeof x === 'string' && /^L\d\d$/.test(x)) return x;
  return 'menu';
}

/** The complete score for a track index (0..39) or theme name. Cached. */
export function compose(x) {
  const key = trackKey(x);
  if (cache.has(key)) return cache.get(key);
  let score;
  if (key === 'victory' || key === 'gameover') score = sting(key);
  else if (THEMES[key]) {
    const st = { ...THEMES[key], id: key, venue: null };
    score = new Composer(st, st.seed).build();
  } else {
    const level = Number(key.slice(1));
    const st = levelStyle(level);
    score = new Composer(st, hashStr(`super-solitaire:${level}:${st.venue}`)).build();
  }
  score.gain = Math.pow(10, (MIX_TRIM[key] || 0) / 20);
  cache.set(key, score);
  return score;
}
