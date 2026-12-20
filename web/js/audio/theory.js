// Super Solitaire: music theory helpers (pure, no WebAudio; importable in Node).

export const mod12 = (x) => ((x % 12) + 12) % 12;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** mulberry32: small, fast, deterministic PRNG. */
export function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStr(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];

export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  blues: [0, 2, 3, 4, 7, 9, 10], // major blues: both thirds, flat seventh
  minorBlues: [0, 3, 5, 6, 7, 10],
  pentaMajor: [0, 2, 4, 7, 9],
  pentaMinor: [0, 3, 5, 7, 10],
};

const ROMAN = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };

/**
 * Parse a roman-numeral chord relative to a tonic pitch class.
 * Upper case = major, lower case = minor; suffixes: 7, maj7, 6, 9, b9, sus4,
 * ° (diminished) and ø (half-diminished). Accidental prefix b/# moves the root.
 */
export function parseChord(sym, tonic) {
  const m = /^(b|#)?(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(.*)$/.exec(sym);
  if (!m) throw new Error(`bad chord ${sym}`);
  const [, acc, rn, suf] = m;
  const root = mod12(tonic + ROMAN[rn.toUpperCase()] + (acc === 'b' ? -1 : acc === '#' ? 1 : 0));
  const minor = rn === rn.toLowerCase();
  let iv;
  if (suf.startsWith('°')) iv = suf.includes('7') ? [0, 3, 6, 9] : [0, 3, 6];
  else if (suf.startsWith('ø')) iv = [0, 3, 6, 10];
  else {
    iv = [0, minor ? 3 : 4, 7];
    if (suf.includes('sus4')) iv[1] = 5;
    if (suf.includes('maj7')) iv.push(11);
    else if (suf.includes('7')) iv.push(10);
    else if (suf.includes('6')) iv.push(9);
    if (suf.includes('b9')) iv.push(13);
    else if (suf.includes('9')) {
      if (iv.length === 3) iv.push(minor ? 10 : (suf.includes('maj') ? 11 : 10));
      iv.push(14);
    }
  }
  return { sym, root, iv, pcs: iv.map((x) => mod12(root + x)) };
}

/** Chord tones to voice, most important first (3rd, 7th, root, 9th, 5th). */
function voiceTones(ch, n) {
  const order = [1, 3, 0, 4, 2];
  const tones = order.filter((i) => i < ch.iv.length).slice(0, n).map((i) => ch.pcs[i]);
  return tones.length < n && !tones.includes(ch.pcs[2]) ? tones.concat(ch.pcs[2]) : tones;
}

/** Close voicing within [lo, hi] that moves least from the previous one. */
export function voicing(ch, lo, hi, n, prev) {
  const pcs = voiceTones(ch, n).sort((a, b) => mod12(a - ch.root) - mod12(b - ch.root));
  let best = null;
  let bestCost = Infinity;
  for (let r = 0; r < pcs.length; r++) {
    for (const lift of [0, 12]) {
      const notes = [lo + mod12(pcs[r] - lo) + lift];
      for (let k = 1; k < pcs.length; k++) {
        const pc = pcs[(r + k) % pcs.length];
        const x = notes[k - 1] + 1;
        notes.push(x + mod12(pc - x));
      }
      if (notes[notes.length - 1] > hi) continue;
      const centre = notes.reduce((a, b) => a + b, 0) / notes.length;
      let cost = Math.abs(centre - (lo + hi) / 2) * 0.6;
      if (prev && prev.length === notes.length) {
        cost = notes.reduce((s, x, i) => s + Math.abs(x - prev[i]), 0) + cost * 0.15;
      }
      if (cost < bestCost) {
        bestCost = cost;
        best = notes;
      }
    }
  }
  if (!best) {
    best = pcs.map((pc) => lo + mod12(pc - lo)).sort((a, b) => a - b);
    while (best.length && best[best.length - 1] > hi) best.pop();
  }
  return best;
}

/** Nearest midi note with a pitch class in pcs (ties go towards `bias`). */
export function nearestIn(m, pcs, bias = 1) {
  for (let d = 0; d < 7; d++) {
    if (pcs.includes(mod12(m + d * bias))) return m + d * bias;
    if (pcs.includes(mod12(m - d * bias))) return m - d * bias;
  }
  return m;
}

/** Scale adapted to a chord: scale notes a semitone off a chord tone yield. */
export function chordScale(scale, ch) {
  const out = new Set();
  for (const pc of scale) {
    if (ch.pcs.includes(pc)) out.add(pc);
    else if (ch.pcs.includes(mod12(pc + 1)) && !scale.includes(mod12(pc + 1))) out.add(mod12(pc + 1));
    else if (ch.pcs.includes(mod12(pc - 1)) && !scale.includes(mod12(pc - 1))) out.add(mod12(pc - 1));
    else out.add(pc);
  }
  ch.pcs.forEach((pc) => out.add(pc));
  return [...out].sort((a, b) => a - b);
}

/** Move n scale steps (within pcs) from midi m. */
export function scaleStep(m, n, pcs) {
  let x = m;
  const dir = Math.sign(n);
  for (let k = 0; k < Math.abs(n); k++) {
    x += dir;
    let guard = 0;
    while (!pcs.includes(mod12(x)) && guard++ < 12) x += dir;
  }
  return x;
}

/** Bring m into [lo, hi] by octaves, then by scale steps as a last resort. */
export function fitRange(m, pcs, lo, hi) {
  let x = m;
  while (x > hi && x - 12 >= lo) x -= 12;
  while (x < lo && x + 12 <= hi) x += 12;
  let guard = 0;
  while (x > hi && guard++ < 24) x = scaleStep(x, -1, pcs);
  while (x < lo && guard++ < 48) x = scaleStep(x, 1, pcs);
  return x;
}

export const KEY_EN = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const KEY_SV = ['C', 'Dess', 'D', 'Ess', 'E', 'F', 'Fiss', 'G', 'Ass', 'A', 'B', 'H'];

export function keyName(tonic, minor) {
  return {
    en: `${KEY_EN[tonic]} ${minor ? 'minor' : 'major'}`,
    sv: `${minor ? KEY_SV[tonic].toLowerCase() : KEY_SV[tonic]}-${minor ? 'moll' : 'dur'}`,
  };
}
