// Court-card figure painter: one parameterised "bust" painter with per-suit /
// per-rank costumes, faces, hair, beards, crowns and props. Rendered once into
// an offscreen canvas per card, then blitted (twice, mirrored, for
// double-ended layouts).
import { makeCanvas, shade, mix, rgba } from './util.js';

// ---------------------------------------------------------------------------
// Character sheet: 12 distinct people (suit x rank).
// Colour fields reference palette keys so every deck can re-colour them.
export const COURT_SPECS = {
  KS: { name: 'David', robe: 'blue', robe2: 'red', trim: 'yellow', pat: 'fleur', pat2: 'stripes', skin: 'fair', hair: 'grey', hairStyle: 'shoulder', beard: 'long', eyes: 'brown', head: 'king', prop: 'swordUp', facing: 0, age: 2 },
  KH: { name: 'Charles', robe: 'red', robe2: 'yellow', trim: 'blue', pat: 'diamonds', pat2: 'dots', skin: 'rosy', hair: 'auburn', hairStyle: 'curly', beard: 'full', eyes: 'green', head: 'king', prop: 'swordBehind', facing: 0.35, age: 1 },
  KD: { name: 'Caesar', robe: 'yellow', robe2: 'red', trim: 'black', pat: 'scales', pat2: 'check', skin: 'olive', hair: 'black', hairStyle: 'short', beard: 'forked', eyes: 'brown', head: 'king', prop: 'axe', facing: -0.6, age: 1 },
  KC: { name: 'Alexander', robe: 'green', robe2: 'blue', trim: 'yellow', pat: 'stripes', pat2: 'fleur', skin: 'tan', hair: 'blonde', hairStyle: 'shoulder', beard: 'short', eyes: 'blue', head: 'king', prop: 'orb', facing: 0.2, age: 0 },
  QS: { name: 'Pallas', robe: 'blue', robe2: 'black', trim: 'yellow', pat: 'dots', pat2: 'diamonds', skin: 'fair', hair: 'black', hairStyle: 'long', eyes: 'blue', head: 'queen', prop: 'sceptre', facing: -0.25, female: true },
  QH: { name: 'Judith', robe: 'red', robe2: 'white', trim: 'yellow', pat: 'fleur', pat2: 'stripes', skin: 'rosy', hair: 'blonde', hairStyle: 'wavy', eyes: 'blue', head: 'queen', prop: 'rose', facing: 0, female: true },
  QD: { name: 'Rachel', robe: 'purple', robe2: 'yellow', trim: 'red', pat: 'diamonds', pat2: 'scales', skin: 'brown', hair: 'auburn', hairStyle: 'braid', eyes: 'brown', head: 'queen', prop: 'tulip', facing: 0.3, female: true },
  QC: { name: 'Argine', robe: 'green', robe2: 'red', trim: 'yellow', pat: 'check', pat2: 'dots', skin: 'deep', hair: 'darkbrown', hairStyle: 'bun', eyes: 'brown', head: 'queen', prop: 'daisy', facing: -0.15, female: true },
  JS: { name: 'Ogier', robe: 'black', robe2: 'blue', trim: 'yellow', pat: 'stripes', pat2: 'diamonds', skin: 'fair', hair: 'brown', hairStyle: 'bob', beard: 'moustache', eyes: 'grey', head: 'cap', prop: 'swordShoulder', facing: -0.7 },
  JH: { name: 'La Hire', robe: 'red', robe2: 'blue', trim: 'yellow', pat: 'scales', pat2: 'fleur', skin: 'olive', hair: 'blonde', hairStyle: 'bob', eyes: 'green', head: 'beret', prop: 'feather', facing: 0.65 },
  JD: { name: 'Hector', robe: 'yellow', robe2: 'green', trim: 'red', pat: 'check', pat2: 'stripes', skin: 'tan', hair: 'red', hairStyle: 'bob', beard: 'goatee', eyes: 'blue', head: 'cap', prop: 'halberd', facing: -0.3 },
  JC: { name: 'Lancelot', robe: 'green', robe2: 'yellow', trim: 'blue', pat: 'dots', pat2: 'check', skin: 'brown', hair: 'black', hairStyle: 'curlyShort', eyes: 'brown', head: 'beret', prop: 'arrow', facing: 0.4 },
};

const SKIN = { fair: '#f7d9c1', rosy: '#f1c3a6', olive: '#ddb48c', tan: '#c99470', brown: '#a06a48', deep: '#714a33' };
const HAIR = { grey: '#a9a6a2', auburn: '#8e3b1f', black: '#26201d', blonde: '#e2b85a', darkbrown: '#3b2618', brown: '#6a4426', red: '#b5481d' };
const EYES = { brown: '#5a3a1e', green: '#3f7a4a', blue: '#3c6fb4', grey: '#6d7a86' };

// ---------------------------------------------------------------------------
// Painter: abstracts the rendering mode so one figure can be drawn as inked
// woodcut, flat vector, glowing neon or low-res pixel art.
class Painter {
  constructor(g, pal, mode, pxPerUnit) {
    this.g = g; this.pal = pal; this.mode = mode; this.k = pxPerUnit;
    this.lw = pal.lineWidth ?? (mode === 'pixel' ? 1.8 : 0.9);
    this.ink = pal.ink || '#1a1410';
  }
  col(key) {
    const c = this.pal[key] ?? SKIN[key] ?? HAIR[key] ?? EYES[key] ?? key;
    return this.pal.tint ? this.pal.tint(c) : c;
  }
  /** Fill a shape in the current mode. color is a resolved CSS colour or gradient. */
  shape(p, color, o = {}) {
    const g = this.g;
    if (this.mode === 'neon') {
      const c = typeof color === 'string' ? color : (o.neon || '#fff');
      g.fillStyle = mix(c, '#0a0820', 0.72);
      g.fill(p);
      if (o.noLine) return;
      g.save();
      g.shadowColor = c; g.shadowBlur = 6 * this.k;
      g.strokeStyle = c; g.lineWidth = (o.lw ?? 1.1) * (this.pal.neonWidth || 1); g.lineJoin = 'round';
      g.stroke(p);
      g.restore();
      return;
    }
    g.fillStyle = color; g.fill(p);
    if (this.mode !== 'flat' && !o.noLine) {
      g.lineWidth = (o.lw ?? 1) * this.lw; g.strokeStyle = o.line || this.ink; g.lineJoin = 'round'; g.lineCap = 'round';
      g.stroke(p);
    }
  }
  /** Stroke-only detail line (fabric folds, hair strands...). */
  line(p, color, w = 0.5, alpha = 1) {
    const g = this.g;
    g.save(); g.globalAlpha = alpha;
    if (this.mode === 'neon') { g.shadowColor = color; g.shadowBlur = 3 * this.k; }
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(p);
    g.restore();
  }
  /** Thick limb (sleeve) drawn as an outlined round stroke along points. */
  limb(pts, width, color) {
    const g = this.g;
    const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 3) p.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
    else for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (this.mode === 'neon') {
      g.shadowColor = color; g.shadowBlur = 6 * this.k; g.strokeStyle = color; g.lineWidth = width + 1.2; g.stroke(p);
      g.shadowBlur = 0; g.strokeStyle = mix(color, '#0a0820', 0.72); g.lineWidth = width - 1; g.stroke(p);
    } else {
      if (this.mode !== 'flat') { g.strokeStyle = this.ink; g.lineWidth = width + this.lw * 2; g.stroke(p); }
      g.strokeStyle = color; g.lineWidth = width; g.stroke(p);
    }
    g.restore();
  }
  metal(y0, y1, base) {
    const g = this.g; const c = base || this.col('gold');
    if (this.mode === 'neon') return c;
    if (this.mode === 'flat' || this.mode === 'pixel') return c;
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, shade(c, 0.45)); gr.addColorStop(0.45, c); gr.addColorStop(0.55, shade(c, -0.15)); gr.addColorStop(1, shade(c, 0.2));
    return gr;
  }
  steel(x0, y0, x1, y1) {
    const g = this.g; const c = this.col('steel');
    if (this.mode !== 'ink') return c;
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, shade(c, 0.6)); gr.addColorStop(0.5, c); gr.addColorStop(0.51, shade(c, -0.25)); gr.addColorStop(1, shade(c, 0.1));
    return gr;
  }
}

const HAND_LIFT = 15;
const E = (cx, cy, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2); return p; };
const P = (d) => new Path2D(d);

// ---------------------------------------------------------------------------
// Fabric patterns (drawn clipped to a garment shape).
function pattern(pt, kind, clip, color, bbox) {
  if (kind === 'none') return;
  const g = pt.g;
  const [x0, y0, x1, y1] = bbox;
  g.save(); g.clip(clip);
  g.fillStyle = color; g.strokeStyle = color;
  if (pt.mode === 'neon') { g.globalAlpha = 0.75; g.shadowColor = color; g.shadowBlur = 2 * pt.k; }
  const s = 6;
  if (kind === 'stripes') {
    g.lineWidth = 1.5;
    for (let x = x0 - 60; x < x1 + 60; x += 5) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (y1 - y0) * 0.35, y1); g.stroke(); }
  } else if (kind === 'diamonds') {
    g.lineWidth = 0.7;
    for (let x = x0 - 60; x < x1 + 60; x += s) {
      g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (y1 - y0), y1); g.stroke();
      g.beginPath(); g.moveTo(x, y0); g.lineTo(x - (y1 - y0), y1); g.stroke();
    }
    for (let y = y0; y < y1; y += s) for (let x = x0 + ((y / s) % 2 ? s / 2 : 0); x < x1; x += s) { g.beginPath(); g.arc(x, y + s / 2, 0.8, 0, 7); g.fill(); }
  } else if (kind === 'dots') {
    let row = 0;
    for (let y = y0; y < y1; y += 4.5, row++) for (let x = x0 + (row % 2) * 2.5; x < x1; x += 5) { g.beginPath(); g.arc(x, y, 1, 0, 7); g.fill(); }
  } else if (kind === 'fleur') {
    let row = 0;
    for (let y = y0 + 3; y < y1; y += 8, row++) for (let x = x0 + (row % 2) * 4; x < x1; x += 8) {
      g.beginPath(); g.ellipse(x, y - 1.4, 0.9, 1.8, 0, 0, 7); g.ellipse(x - 1.6, y, 1.4, 0.8, -0.5, 0, 7); g.ellipse(x + 1.6, y, 1.4, 0.8, 0.5, 0, 7); g.fill();
      g.fillRect(x - 1.6, y + 0.8, 3.2, 0.6); g.fillRect(x - 0.35, y, 0.7, 2.6);
    }
  } else if (kind === 'scales') {
    g.lineWidth = 0.6;
    let row = 0;
    for (let y = y0; y < y1 + 4; y += 3, row++) for (let x = x0 + (row % 2) * 2.5; x < x1 + 5; x += 5) { g.beginPath(); g.arc(x, y, 2.5, 0, Math.PI); g.stroke(); }
  } else if (kind === 'check') {
    g.globalAlpha *= 0.85;
    for (let y = y0, r = 0; y < y1; y += 4, r++) for (let x = x0 + (r % 2) * 4; x < x1; x += 8) g.fillRect(x, y, 4, 4);
  } else if (kind === 'chevron') {
    g.lineWidth = 1;
    for (let y = y0; y < y1 + 6; y += 4.5) { g.beginPath(); for (let x = x0, i = 0; x <= x1 + 6; x += 3, i++) g.lineTo(x, y + (i % 2 ? 2.2 : 0)); g.stroke(); }
  } else if (kind === 'fan') {
    g.lineWidth = 0.6;
    let row = 0;
    for (let y = y0; y < y1 + 6; y += 6, row++) for (let x = x0 + (row % 2) * 4; x < x1 + 8; x += 8) {
      g.beginPath(); g.arc(x, y + 6, 4, Math.PI, 0); g.stroke();
      for (let a = 1; a < 6; a++) { const t = Math.PI + (a / 6) * Math.PI; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + Math.cos(t) * 4, y + 6 + Math.sin(t) * 4); g.stroke(); }
    }
  } else if (kind === 'folk') {
    let row = 0;
    for (let y = y0 + 3; y < y1; y += 7, row++) for (let x = x0 + (row % 2) * 3.5; x < x1; x += 7) {
      // small heart flower
      g.beginPath(); g.arc(x - 0.8, y - 0.6, 0.95, 0, 7); g.arc(x + 0.8, y - 0.6, 0.95, 0, 7); g.moveTo(x - 1.75, y - 0.4); g.lineTo(x, y + 1.6); g.lineTo(x + 1.75, y - 0.4); g.fill();
      g.fillRect(x - 0.2, y + 1.4, 0.4, 1.4);
    }
  }
  g.restore();
}

// ---------------------------------------------------------------------------
// The figure. Bust space: 100 wide, divider at y = 88; head centred ~ (50, 30).
function paintBust(pt, spec, opt) {
  const g = pt.g;
  const f = spec.facing || 0;
  const hx = 50 + f * 1.5, hy = 30;
  const rx = spec.female ? 10.6 : 11.4, ry = spec.female ? 13.2 : 13.8;
  const C = (k) => pt.col(k);
  const skin = C(spec.skin), hair = C(spec.hair);
  const robe = C(spec.robe), robe2 = C(spec.robe2), trim = C(spec.trim);
  const gold = C('gold');
  const pm = (kd) => (opt.patternMap && opt.patternMap[kd]) || kd;
  const ex = f * 2.6; // feature offset for 3/4 view

  // ---- props behind the figure
  g.save(); g.translate(0, -HAND_LIFT);
  if (spec.prop === 'swordBehind') drawSword(pt, 82, 76, 36, -8, false);
  if (spec.prop === 'swordShoulder') drawSword(pt, 70, 74, 94, 18, false);
  g.restore();
  if (spec.head === 'queen') {
    // veil falling behind the head
    const v = P(`M${hx - 14},${hy - 10} C${hx - 24},${hy + 10} ${hx - 26},${hy + 40} ${hx - 30},${hy + 70} L${hx + 30},${hy + 70} C${hx + 26},${hy + 40} ${hx + 24},${hy + 10} ${hx + 14},${hy - 10} Z`);
    pt.shape(v, pt.mode === 'neon' ? robe2 : mix(robe2 === C('white') ? C('blue') : robe2, '#ffffff', 0.25));
    pt.line(P(`M${hx - 18},${hy + 8} C${hx - 22},${hy + 30} ${hx - 24},${hy + 50} ${hx - 26},${hy + 70} M${hx + 18},${hy + 8} C${hx + 22},${hy + 30} ${hx + 24},${hy + 50} ${hx + 26},${hy + 70}`), shade(robe2, -0.3), 0.5, 0.7);
  }

  // ---- robe
  const robeP = P(`M${hx - 7},45 C${hx - 15},50 25,49 17,56 C11,62 8,78 6,200 L94,200 C92,78 89,62 83,56 C75,49 ${hx + 15},50 ${hx + 7},45 Z`);
  pt.shape(robeP, robe);
  pattern(pt, pm(spec.pat), robeP, mix(trim, robe, 0.25), [0, 44, 100, 200]);
  // folds
  pt.line(P(`M24,66 C22,76 21,88 20,110 M76,66 C78,76 79,88 80,110 M33,70 C31,80 30,92 30,110 M67,70 C69,80 70,92 70,110`), shade(robe, -0.35), 0.6, 0.55);
  // front panel
  const front = P(`M${hx - 9},50 L${hx - 17},200 L${hx + 17},200 L${hx + 9},50 Z`);
  pt.shape(front, robe2);
  pattern(pt, pm(spec.pat2), front, mix(trim, robe2, 0.2), [hx - 20, 48, hx + 20, 200]);
  pt.line(P(`M${hx - 9},50 L${hx - 17},200 M${hx + 9},50 L${hx + 17},200`), trim, 2.2);
  pt.line(P(`M${hx - 9},50 L${hx - 17},200 M${hx + 9},50 L${hx + 17},200`), pt.ink, 0.35);
  // belt / girdle with jewels
  const belt = P(`M14,80 Q${hx},86 86,80 L86,85 Q${hx},91 14,85 Z`);
  pt.shape(belt, pt.metal(80, 90, gold), { lw: 0.7 });
  for (let i = -2; i <= 2; i++) pt.shape(E(hx + i * 9, 84.7 - Math.abs(i) * 0.6, 1.4, 1.6), C(i % 2 ? 'blue' : 'red'), { lw: 0.4 });

  // ---- long hair behind the shoulders
  hairBack(pt, spec, hx, hy, rx, ry, hair);

  // ---- neck
  const neck = P(`M${hx - 5.2},${hy + 8} L${hx - 5.6},50 Q${hx},53 ${hx + 5.6},50 L${hx + 5.2},${hy + 8} Z`);
  pt.shape(neck, skin, { lw: 0.6 });
  if (pt.mode === 'ink' || pt.mode === 'flat') { g.save(); g.clip(neck); g.fillStyle = rgba('#5a2e1a', 0.28); g.fill(E(hx, hy + 14, 7, 5)); g.restore(); }

  // ---- collar
  if (spec.head === 'king') {
    // ermine cape
    const er = P(`M10,60 C26,47 ${hx - 10},46 ${hx},49 C${hx + 10},46 74,47 90,60 L92,68 C76,57 ${hx + 10},55 ${hx},57 C${hx - 10},55 24,57 8,68 Z`);
    pt.shape(er, C('white'));
    if (pt.mode !== 'neon') {
      g.save(); g.clip(er); g.fillStyle = C('black');
      for (let i = 0; i < 9; i++) {
        const x = 14 + i * 9, y = 58 - Math.sin((i / 8) * Math.PI) * 5;
        g.beginPath(); g.moveTo(x, y - 1.6); g.quadraticCurveTo(x + 1.2, y + 1, x, y + 2.4); g.quadraticCurveTo(x - 1.2, y + 1, x, y - 1.6); g.fill();
        g.fillRect(x - 1.2, y - 2.2, 2.4, 0.5);
      }
      g.restore();
    }
    // chain of office
    const ch = new Path2D();
    for (let i = 0; i <= 10; i++) { const t = i / 10; const x = 28 + t * 44; const y = 60 + Math.sin(t * Math.PI) * 9; ch.moveTo(x + 1.3, y); ch.ellipse(x, y, 1.3, 1, 0, 0, 7); }
    pt.shape(ch, gold, { lw: 0.35 });
    pt.shape(E(hx, 71, 3.6, 4.2), pt.metal(67, 75, gold), { lw: 0.5 });
    pt.shape(E(hx, 71, 1.7, 2.1), C('red'), { lw: 0.3 });
  } else if (spec.head === 'queen') {
    // lace ruff + necklace
    const r = new Path2D();
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (0.05 + 0.9 * (i / 12)); const x = hx - Math.cos(a) * 15, y = 50 + Math.sin(a) * 2.5 - 1; r.moveTo(x + 2.8, y); r.arc(x, y, 2.8, 0, 7); }
    pt.shape(r, C('white'), { lw: 0.45 });
    const nk = new Path2D();
    for (let i = 0; i <= 12; i++) { const t = i / 12; const x = hx - 9 + t * 18, y = 55 + Math.sin(t * Math.PI) * 6; nk.moveTo(x + 1.1, y); nk.arc(x, y, 1.1, 0, 7); }
    pt.shape(nk, C('pearl'), { lw: 0.3 });
    pt.shape(E(hx, 63, 2.2, 2.8), C(spec.trim === 'red' ? 'blue' : 'red'), { lw: 0.4 });
  } else {
    // jack: square collar
    const col = P(`M${hx - 15},50 L${hx},62 L${hx + 15},50 L${hx + 11},47 L${hx},55 L${hx - 11},47 Z`);
    pt.shape(col, C('white'), { lw: 0.6 });
    pt.line(P(`M${hx - 13},50.5 L${hx},60 L${hx + 13},50.5`), trim, 0.7);
  }

  // ---- ears
  const earL = !(f > 0.45), earR = !(f < -0.45);
  if (earL) pt.shape(E(hx - rx + 0.6 + f * 1.5, hy + 2, 2.2, 3.4), shade(skin, -0.05), { lw: 0.6 });
  if (earR) pt.shape(E(hx + rx - 0.6 + f * 1.5, hy + 2, 2.2, 3.4), shade(skin, -0.05), { lw: 0.6 });

  // ---- head
  const head = new Path2D();
  head.moveTo(hx - rx, hy);
  head.ellipse(hx, hy, rx, ry, 0, Math.PI, 0);
  head.bezierCurveTo(hx + rx, hy + ry * 0.7, hx + rx * 0.5 + f * 1.5, hy + ry, hx + f * 1.5, hy + ry);
  head.bezierCurveTo(hx - rx * 0.5 + f * 1.5, hy + ry, hx - rx, hy + ry * 0.7, hx - rx, hy);
  head.closePath();
  let skinFill = skin;
  if (pt.mode === 'ink' || pt.mode === 'flat') {
    const sg = g.createRadialGradient(hx - 3 + f * 2, hy - 4, 1, hx, hy + 2, ry * 1.25);
    sg.addColorStop(0, shade(skin, 0.18)); sg.addColorStop(0.65, skin); sg.addColorStop(1, shade(skin, -0.22));
    skinFill = sg;
  }
  pt.shape(head, skinFill, { lw: 0.8, neon: skin, solid: false });
  if (pt.mode !== 'neon') {
    // cheeks
    g.save(); g.clip(head);
    for (const s of [-1, 1]) {
      const cg = g.createRadialGradient(hx + s * 6 + ex, hy + 5, 0.3, hx + s * 6 + ex, hy + 5, 4.5);
      cg.addColorStop(0, rgba(spec.female ? '#e0505a' : '#d0604a', spec.female ? 0.4 : 0.28)); cg.addColorStop(1, rgba('#e0505a', 0));
      g.fillStyle = cg; g.fillRect(hx - 15, hy - 5, 30, 20);
    }
    // side shading (light from upper left)
    const sh = g.createLinearGradient(hx - rx, 0, hx + rx, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(60,20,0,0.22)');
    g.fillStyle = sh; g.fillRect(hx - rx, hy - ry, rx * 2, ry * 2);
    g.restore();
  }
  face(pt, spec, hx, hy, rx, ry, ex, skin, hair);
  beard(pt, spec, hx, hy, rx, ry, ex, hair);
  hairFront(pt, spec, hx, hy, rx, ry, hair);
  headwear(pt, spec, hx, hy, rx, ry);

  // ---- arm, prop, hand
  g.save(); g.translate(0, -HAND_LIFT);
  props(pt, spec, hx, robe2, trim, skin);
  g.restore();
}

function hairBack(pt, s, hx, hy, rx, ry, hair) {
  const st = s.hairStyle;
  let len = { long: 42, wavy: 40, braid: 34, shoulder: 24, curly: 22, bob: 13, short: 6, bun: 6, curlyShort: 8 }[st] || 10;
  const p = new Path2D();
  const w = st === 'curly' || st === 'wavy' ? 8 : 5;
  p.moveTo(hx - rx - 1, hy - 3);
  p.bezierCurveTo(hx - rx - w, hy + len * 0.35, hx - rx - w - 2, hy + len * 0.7, hx - rx - 3, hy + len);
  p.quadraticCurveTo(hx - rx + 3, hy + len - 2, hx - rx + 3, hy + 10);
  p.lineTo(hx + rx - 3, hy + 10);
  p.quadraticCurveTo(hx + rx - 3, hy + len - 2, hx + rx + 3, hy + len);
  p.bezierCurveTo(hx + rx + w + 2, hy + len * 0.7, hx + rx + w, hy + len * 0.35, hx + rx + 1, hy - 3);
  p.ellipse(hx, hy - 2, rx + 1.6, ry + 2.4, 0, 0, Math.PI, true);
  p.closePath();
  pt.shape(p, hair);
  if (st === 'bun') pt.shape(E(hx, hy - ry - 2, 7, 5), hair);
  // strands (clipped to the hair mass)
  pt.g.save(); pt.g.clip(p);
  const dk = shade(hair, -0.4), lt = shade(hair, 0.35);
  const sp = new Path2D();
  for (let i = 0; i < 4; i++) {
    const o = i * 1.6;
    sp.moveTo(hx - rx - 1 - o * 0.3, hy + 2 + o); sp.bezierCurveTo(hx - rx - w + o * 0.4, hy + len * 0.4, hx - rx - w + o * 0.6, hy + len * 0.7, hx - rx - 1 + o * 0.4, hy + len - 1);
    sp.moveTo(hx + rx + 1 + o * 0.3, hy + 2 + o); sp.bezierCurveTo(hx + rx + w - o * 0.4, hy + len * 0.4, hx + rx + w - o * 0.6, hy + len * 0.7, hx + rx + 1 - o * 0.4, hy + len - 1);
  }
  pt.line(sp, dk, 0.45, 0.8);
  if (pt.mode !== 'neon') pt.line(P(`M${hx - rx - 2},${hy + 6} C${hx - rx - 4},${hy + 16} ${hx - rx - 4},${hy + 22} ${hx - rx - 2},${hy + len * 0.8}`), lt, 0.6, 0.6);
  pt.g.restore();
  if (st === 'braid') {
    for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) pt.shape(E(hx + sd * (rx + 1.5), hy + 12 + i * 4.2, 2.2, 2.6, sd * 0.3), shade(hair, i % 2 ? 0.1 : -0.05), { lw: 0.45 });
  }
  if (st === 'curly' || st === 'wavy' || st === 'curlyShort') {
    const n = st === 'curlyShort' ? 3 : 6;
    for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
      const y = hy + 4 + i * (len - 4) / n;
      pt.shape(E(hx + sd * (rx + 2.6 + (i % 2) * 1.6), y, 2.6, 2.4), shade(hair, (i % 2) * 0.12), { lw: 0.45 });
    }
  }
}

function face(pt, s, hx, hy, rx, ry, ex, skin, hair) {
  const g = pt.g;
  const C = (k) => pt.col(k);
  const ink = pt.mode === 'neon' ? C(s.skin) : shade(pt.ink, 0.1);
  const ey = hy + 0.5, sep = 4.4;
  const browC = pt.mode === 'neon' ? C(s.skin) : shade(hair, -0.35);
  for (const sd of [-1, 1]) {
    const far = (sd < 0 && ex > 0.8) || (sd > 0 && ex < -0.8);
    const sx = far ? 0.75 : 1;
    const x = hx + sd * sep * (far ? 0.85 : 1) + ex;
    // brow
    pt.line(P(`M${x - 2.6 * sx},${ey - 3} Q${x},${ey - 4.6 - (s.age === 2 ? -0.3 : 0)} ${x + 2.6 * sx},${ey - 3.2}`), browC, s.female ? 0.55 : 0.95);
    // eye white
    const eye = new Path2D();
    eye.moveTo(x - 2.4 * sx, ey); eye.quadraticCurveTo(x, ey - 2.1, x + 2.4 * sx, ey); eye.quadraticCurveTo(x, ey + 1.6, x - 2.4 * sx, ey); eye.closePath();
    if (pt.mode === 'neon') { pt.line(eye, ink, 0.45); g.fillStyle = ink; g.beginPath(); g.arc(x + ex * 0.25, ey - 0.1, 0.8, 0, 7); g.fill(); continue; }
    g.fillStyle = '#fbf7f0'; g.fill(eye);
    g.save(); g.clip(eye);
    g.fillStyle = C(s.eyes); g.beginPath(); g.arc(x + ex * 0.25, ey - 0.1, 1.15, 0, 7); g.fill();
    g.fillStyle = '#120b08'; g.beginPath(); g.arc(x + ex * 0.25, ey - 0.1, 0.55, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(x + ex * 0.25 - 0.4, ey - 0.6, 0.28, 0, 7); g.fill();
    g.fillStyle = 'rgba(80,40,20,0.25)'; g.fillRect(x - 3, ey - 2.2, 6, 1);
    g.restore();
    // lids
    pt.line(P(`M${x - 2.6 * sx},${ey + 0.1} Q${x},${ey - 2.3} ${x + 2.6 * sx},${ey}`), ink, s.female ? 0.6 : 0.5);
    pt.line(P(`M${x - 2 * sx},${ey + 0.8} Q${x},${ey + 1.7} ${x + 2 * sx},${ey + 0.7}`), shade(skin, -0.4), 0.25, 0.8);
    if (s.female) {
      const ls = new Path2D();
      const outer = sd * 2.6 * sx;
      ls.moveTo(x + outer, ey - 0.1); ls.lineTo(x + outer + sd * 0.9, ey - 0.9);
      ls.moveTo(x + outer * 0.6, ey - 1); ls.lineTo(x + outer * 0.6 + sd * 0.5, ey - 1.9);
      pt.line(ls, ink, 0.35);
      // eyeshadow
      g.save(); g.globalAlpha = 0.18; g.fillStyle = C(s.robe); g.fill(E(x, ey - 1.6, 2.6 * sx, 1)); g.restore();
    }
    if (s.age === 2) pt.line(P(`M${x - 2 * sx},${ey + 2.1} Q${x},${ey + 2.9} ${x + 1.8 * sx},${ey + 2.1}`), shade(skin, -0.35), 0.25, 0.8);
  }
  // nose
  const nx = hx + ex * 1.25;
  const nose = P(`M${nx - 0.6 - ex * 0.2},${ey + 0.5} C${nx - 0.3 + ex * 0.4},${ey + 3} ${nx + 1.2 + ex * 0.5},${ey + 5} ${nx + 0.8 + ex * 0.4},${ey + 6.2} Q${nx},${ey + 7} ${nx - 1.4},${ey + 6.3}`);
  pt.line(nose, pt.mode === 'neon' ? ink : shade(skin, -0.45), 0.5);
  if (pt.mode !== 'neon') { g.save(); g.fillStyle = rgba('#3a1a0a', 0.35); g.beginPath(); g.ellipse(nx - 1.3, ey + 6.2, 0.6, 0.35, 0, 0, 7); g.ellipse(nx + 1.3 + ex * 0.2, ey + 6.2, 0.6, 0.35, 0, 0, 7); g.fill(); g.restore(); }
  // mouth
  const my = hy + 9.3, mx = hx + ex * 1.05, mw = s.female ? 3 : 3.3;
  const lips = s.female ? C('lips') : mix(C('lips'), skin, 0.45);
  const ul = P(`M${mx - mw},${my} Q${mx - mw * 0.5},${my - 1.3} ${mx},${my - 0.5} Q${mx + mw * 0.5},${my - 1.3} ${mx + mw},${my} Q${mx},${my + 0.4} ${mx - mw},${my} Z`);
  const ll = P(`M${mx - mw},${my} Q${mx},${my + 0.4} ${mx + mw},${my} Q${mx},${my + 2.6} ${mx - mw},${my} Z`);
  if (pt.mode === 'neon') { pt.line(P(`M${mx - mw},${my} Q${mx},${my + 1} ${mx + mw},${my}`), C('lips'), 0.5); }
  else {
    g.fillStyle = shade(lips, -0.1); g.fill(ul); g.fillStyle = lips; g.fill(ll);
    pt.line(P(`M${mx - mw},${my} Q${mx},${my + 0.6} ${mx + mw},${my}`), shade(lips, -0.55), 0.35);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(mx + 0.3, my + 1.1, 1, 0.35, 0, 0, 7); g.fill();
  }
  if (s.age === 2 && pt.mode !== 'neon') {
    // forehead / smile lines
    pt.line(P(`M${hx - 4},${hy - 7.5} Q${hx},${hy - 8.3} ${hx + 4},${hy - 7.5} M${mx - 5},${my - 3} Q${mx - 5.5},${my} ${mx - 4.4},${my + 2}`), shade(skin, -0.3), 0.3, 0.7);
  }
  if (pt.mode !== 'neon') {
    // chin highlight
    g.save(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(hx + ex, hy + 12, 2.2, 0.9, 0, 0, 7); g.fill(); g.restore();
  }
}

function beard(pt, s, hx, hy, rx, ry, ex, hair) {
  if (!s.beard) return;
  const C = (k) => pt.col(k);
  const bc = s.hair === 'blonde' ? shade(hair, -0.1) : hair;
  const my = hy + 9.3, mx = hx + ex * 1.05;
  const dk = shade(bc, -0.4);
  if (s.beard === 'full' || s.beard === 'long' || s.beard === 'forked' || s.beard === 'short') {
    const len = { full: 9, long: 15, forked: 13, short: 5 }[s.beard];
    const p = new Path2D();
    p.moveTo(hx - rx + 0.2, hy + 1);
    p.bezierCurveTo(hx - rx + 0.5, hy + 8, hx - rx * 0.7, hy + ry + len * 0.5, hx - 3 + ex, hy + ry + len * (s.beard === 'forked' ? 1 : 0.9));
    if (s.beard === 'forked') { p.lineTo(mx, hy + ry + len * 0.55); p.lineTo(hx + 3 + ex, hy + ry + len); }
    else p.quadraticCurveTo(hx + ex, hy + ry + len + 1, hx + 3 + ex, hy + ry + len * 0.9);
    p.bezierCurveTo(hx + rx * 0.7, hy + ry + len * 0.5, hx + rx - 0.5, hy + 8, hx + rx - 0.2, hy + 1);
    // inner edge around mouth
    p.bezierCurveTo(hx + rx - 2, hy + 7, mx + mw(4.5), my + 1, mx + 2, my + 2.6);
    p.quadraticCurveTo(mx, my + 3.4, mx - 2, my + 2.6);
    p.bezierCurveTo(mx - 4.5, my + 1, hx - rx + 2, hy + 7, hx - rx + 0.2, hy + 1);
    p.closePath();
    pt.shape(p, bc, { lw: 0.7 });
    const st = new Path2D();
    for (let i = -3; i <= 3; i++) { st.moveTo(mx + i * 2.2, my + 4); st.quadraticCurveTo(mx + i * 2.6, my + 4 + len * 0.6, mx + i * 1.8, hy + ry + len * 0.8); }
    pt.line(st, dk, 0.4, 0.7);
  }
  if (s.beard === 'goatee') {
    const p = P(`M${mx - 2.2},${my + 2.6} Q${mx},${my + 3.4} ${mx + 2.2},${my + 2.6} L${mx + 1.2},${my + 7} Q${mx},${my + 8.4} ${mx - 1.2},${my + 7} Z`);
    pt.shape(p, bc, { lw: 0.5 });
  }
  if (s.beard !== 'short' || true) {
    // moustache
    const m = P(`M${mx},${my - 1.6} C${mx - 2},${my - 2.4} ${mx - 4.5},${my - 1.4} ${mx - 6},${my + 0.8} C${mx - 4},${my} ${mx - 2},${my - 0.3} ${mx},${my - 0.6} C${mx + 2},${my - 0.3} ${mx + 4},${my} ${mx + 6},${my + 0.8} C${mx + 4.5},${my - 1.4} ${mx + 2},${my - 2.4} ${mx},${my - 1.6} Z`);
    pt.shape(m, bc, { lw: 0.45 });
  }
  function mw(v) { return v; }
}

function hairFront(pt, s, hx, hy, rx, ry, hair) {
  const st = s.hairStyle;
  const p = new Path2D();
  p.moveTo(hx - rx - 0.6, hy + 1);
  p.bezierCurveTo(hx - rx - 1.2, hy - ry * 0.9, hx - rx * 0.4, hy - ry - 1.6, hx, hy - ry - 1.4);
  p.bezierCurveTo(hx + rx * 0.4, hy - ry - 1.6, hx + rx + 1.2, hy - ry * 0.9, hx + rx + 0.6, hy + 1);
  // fringe edge
  if (s.female) {
    p.bezierCurveTo(hx + rx - 1, hy - 5, hx + 4, hy - 9.5, hx + 0.5, hy - 9);
    p.bezierCurveTo(hx - 3, hy - 9.5, hx - rx + 1, hy - 5, hx - rx - 0.6, hy + 1);
  } else {
    const y = hy - 7.5;
    p.lineTo(hx + rx - 0.6, hy - 3);
    for (let i = 4; i >= -4; i--) { const x = hx + i * (rx / 4.6); p.quadraticCurveTo(x + rx / 9.2, y + (i % 2 ? 2.2 : 0.6), x, y + (i % 2 ? 0 : 1.4)); }
    p.lineTo(hx - rx - 0.6, hy + 1);
  }
  p.closePath();
  let hf = hair;
  if (pt.mode === 'ink') { const gr = pt.g.createLinearGradient(0, hy - ry - 2, 0, hy - 4); gr.addColorStop(0, shade(hair, 0.25)); gr.addColorStop(1, shade(hair, -0.15)); hf = gr; }
  pt.shape(p, hf, { lw: 0.7, neon: hair });
  const sl = new Path2D();
  for (let i = -3; i <= 3; i++) { sl.moveTo(hx + i * 2.2, hy - ry - 0.5); sl.quadraticCurveTo(hx + i * 3.1, hy - ry + 3, hx + i * 2.9, hy - 7.5); }
  pt.line(sl, shade(hair, -0.4), 0.35, 0.7);
  if (pt.mode !== 'neon') pt.line(P(`M${hx - 5},${hy - ry + 1.2} Q${hx},${hy - ry - 0.4} ${hx + 4},${hy - ry + 1.4}`), shade(hair, 0.5), 0.7, 0.6);
}

function headwear(pt, s, hx, hy, rx, ry) {
  const g = pt.g;
  const C = (k) => pt.col(k);
  const gold = C('gold');
  const top = hy - ry; // 16
  if (s.head === 'king') {
    pt.shape(E(hx, top - 2, rx + 0.5, 8), C(s.robe === 'red' ? 'blue' : 'red'), { lw: 0.6 });
    const cr = P(`M${hx - 13},${top + 2.5} L${hx - 13.5},${top - 8} L${hx - 9},${top - 3} L${hx - 6.5},${top - 12} L${hx - 3},${top - 3.5} L${hx},${top - 14.5} L${hx + 3},${top - 3.5} L${hx + 6.5},${top - 12} L${hx + 9},${top - 3} L${hx + 13.5},${top - 8} L${hx + 13},${top + 2.5} Q${hx},${top + 0.5} ${hx - 13},${top + 2.5} Z`);
    pt.shape(cr, pt.metal(top - 15, top + 3, gold), { lw: 0.8, neon: gold });
    const band = P(`M${hx - 13},${top + 2.5} Q${hx},${top + 0.5} ${hx + 13},${top + 2.5} L${hx + 13.2},${top - 1.6} Q${hx},${top - 3.6} ${hx - 13.2},${top - 1.6} Z`);
    pt.shape(band, pt.metal(top - 4, top + 3, shade(gold, -0.08)), { lw: 0.6, neon: gold });
    const js = [['red', 0], ['blue', -7], ['blue', 7], ['green', -11.4], ['green', 11.4]];
    for (const [c, dx] of js) pt.shape(E(hx + dx, top + 0.4 - Math.abs(dx) * 0.02, dx === 0 ? 1.9 : 1.3, 1.6), C(c), { lw: 0.35 });
    for (const [dx, dy] of [[-13.5, -8], [-6.5, -12], [0, -14.5], [6.5, -12], [13.5, -8]]) pt.shape(E(hx + dx, top + dy - 1, 1.3, 1.3), C('pearl'), { lw: 0.35 });
    // cross on top
    pt.shape(P(`M${hx - 0.6},${top - 20} h1.2 v1.6 h1.6 v1.2 h-1.6 v2.2 h-1.2 v-2.2 h-1.6 v-1.2 h1.6 Z`), pt.metal(top - 20, top - 15, gold), { lw: 0.35, neon: gold });
  } else if (s.head === 'queen') {
    const cr = P(`M${hx - 11},${top + 2} L${hx - 11.5},${top - 4} Q${hx - 8},${top - 2} ${hx - 6},${top - 8} Q${hx - 3},${top - 3} ${hx},${top - 10} Q${hx + 3},${top - 3} ${hx + 6},${top - 8} Q${hx + 8},${top - 2} ${hx + 11.5},${top - 4} L${hx + 11},${top + 2} Q${hx},${top} ${hx - 11},${top + 2} Z`);
    pt.shape(cr, pt.metal(top - 10, top + 2, gold), { lw: 0.7, neon: gold });
    pt.line(P(`M${hx - 11},${top + 0.2} Q${hx},${top - 1.8} ${hx + 11},${top + 0.2}`), shade(gold, -0.4), 0.4);
    for (const dx of [-11.5, -6, 0, 6, 11.5]) pt.shape(E(hx + dx, top + (dx === 0 ? -11 : Math.abs(dx) > 10 ? -5 : -9), 1.1, 1.1), C('pearl'), { lw: 0.3 });
    pt.shape(E(hx, top - 0.8, 1.5, 1.8), C(s.robe === 'red' ? 'blue' : 'red'), { lw: 0.35 });
    for (const dx of [-5, 5]) pt.shape(E(hx + dx, top - 0.3, 0.9, 1.1), C('green'), { lw: 0.3 });
  } else if (s.head === 'cap') {
    // flat cap with brim and plume
    const crown = P(`M${hx - 11},${top + 2} C${hx - 12},${top - 8} ${hx + 12},${top - 8} ${hx + 11},${top + 2} Z`);
    pt.shape(crown, C(s.robe2), { lw: 0.7 });
    pattern(pt, 'stripes', crown, shade(C(s.robe2), 0.25), [hx - 14, top - 10, hx + 14, top + 3]);
    const brim = P(`M${hx - 14.5},${top + 3.2} Q${hx},${top - 2} ${hx + 14.5},${top + 3.2} Q${hx},${top + 1.6} ${hx - 14.5},${top + 3.2} Z`);
    pt.shape(brim, C(s.trim), { lw: 0.6 });
    plume(pt, hx + 7, top - 2, C('white'), C(s.trim), 1);
    pt.shape(E(hx + 7, top - 0.5, 1.6, 1.6), pt.metal(top - 2, top + 1, gold), { lw: 0.35 });
  } else if (s.head === 'beret') {
    const b = P(`M${hx - 13},${top + 1} C${hx - 16},${top - 9} ${hx + 10},${top - 11} ${hx + 15},${top - 3} C${hx + 14},${top + 1} ${hx + 4},${top + 3} ${hx - 13},${top + 1} Z`);
    pt.shape(b, C(s.robe), { lw: 0.7 });
    pt.line(P(`M${hx - 12},${top + 0.6} C${hx - 2},${top + 2.2} ${hx + 8},${top + 1.4} ${hx + 14},${top - 2.6}`), C(s.trim), 1.2);
    plume(pt, hx - 8, top - 3, C(s.trim), C('white'), -1);
  }
}

function plume(pt, x, y, c1, c2, dir) {
  const p = P(`M${x},${y} C${x + dir * 4},${y - 8} ${x + dir * 12},${y - 12} ${x + dir * 18},${y - 8} C${x + dir * 12},${y - 8} ${x + dir * 6},${y - 4} ${x},${y} Z`);
  pt.shape(p, c1, { lw: 0.5 });
  const r = new Path2D();
  for (let i = 1; i < 7; i++) { const t = i / 7; const bx = x + dir * 18 * t, by = y - 8 * Math.sin(t * Math.PI * 0.8) - 2 * t; r.moveTo(bx, by); r.lineTo(bx + dir * 2.5, by - 2.2); }
  pt.line(r, c2, 0.4, 0.9);
}

function drawSword(pt, hx_, hy_, tx, ty, hiltOnly) {
  // blade from hand (hx_, hy_) towards tip (tx, ty)
  const dx = tx - hx_, dy = ty - hy_; const L = Math.hypot(dx, dy); const ux = dx / L, uy = dy / L; const nx = -uy, ny = ux;
  const bw = 2.2;
  const b0x = hx_ + ux * 6, b0y = hy_ + uy * 6;
  if (!hiltOnly) {
    const blade = P(`M${b0x + nx * bw},${b0y + ny * bw} L${tx - ux * 4 + nx * bw * 0.8},${ty - uy * 4 + ny * bw * 0.8} L${tx},${ty} L${tx - ux * 4 - nx * bw * 0.8},${ty - uy * 4 - ny * bw * 0.8} L${b0x - nx * bw},${b0y - ny * bw} Z`);
    pt.shape(blade, pt.steel(b0x - nx * 3, b0y - ny * 3, b0x + nx * 3, b0y + ny * 3), { lw: 0.6, neon: pt.col('steel') });
    pt.line(P(`M${b0x},${b0y} L${tx - ux * 5},${ty - uy * 5}`), shade(pt.col('steel'), -0.35), 0.35, 0.8);
  }
  // cross-guard
  const gx = hx_ + ux * 5, gy = hy_ + uy * 5;
  const guard = P(`M${gx + nx * 7 - ux},${gy + ny * 7 - uy} Q${gx + ux * 1.5},${gy + uy * 1.5} ${gx - nx * 7 - ux},${gy - ny * 7 - uy} L${gx - nx * 7 + ux * 1.6},${gy - ny * 7 + uy * 1.6} Q${gx + ux * 3},${gy + uy * 3} ${gx + nx * 7 + ux * 1.6},${gy + ny * 7 + uy * 1.6} Z`);
  pt.shape(guard, pt.metal(gy - 3, gy + 3), { lw: 0.5, neon: pt.col('gold') });
  // grip + pommel
  pt.shape(P(`M${hx_ + nx * 1.1 + ux * 4},${hy_ + ny * 1.1 + uy * 4} L${hx_ + nx * 1.1 - ux * 5},${hy_ + ny * 1.1 - uy * 5} L${hx_ - nx * 1.1 - ux * 5},${hy_ - ny * 1.1 - uy * 5} L${hx_ - nx * 1.1 + ux * 4},${hy_ - ny * 1.1 + uy * 4} Z`), pt.col('brownLeather'), { lw: 0.4 });
  pt.shape(E(hx_ - ux * 6.2, hy_ - uy * 6.2, 1.8, 1.8), pt.metal(hy_ - uy * 6 - 2, hy_ - uy * 6 + 2), { lw: 0.4, neon: pt.col('gold') });
}

function hand(pt, x, y, skin, open) {
  if (open) {
    pt.shape(P(`M${x - 4},${y + 1} C${x - 4},${y - 2} ${x + 4},${y - 2} ${x + 4.5},${y + 1} C${x + 3},${y + 3.5} ${x - 3},${y + 3.5} ${x - 4},${y + 1} Z`), skin, { lw: 0.5 });
    return;
  }
  const fist = P(`M${x - 3.2},${y - 2.6} C${x - 1},${y - 4} ${x + 3.4},${y - 3.4} ${x + 3.6},${y - 0.6} C${x + 3.8},${y + 2.4} ${x + 1.2},${y + 3.6} ${x - 1.4},${y + 3.2} C${x - 4},${y + 2.8} ${x - 4.6},${y - 1.2} ${x - 3.2},${y - 2.6} Z`);
  pt.shape(fist, skin, { lw: 0.55 });
  pt.line(P(`M${x - 2.6},${y - 0.9} L${x + 2.8},${y - 1.2} M${x - 2.8},${y + 0.8} L${x + 2.9},${y + 0.6} M${x - 2.2},${y + 2.3} L${x + 2.4},${y + 2.1}`), shade(skin, -0.4), 0.3, 0.9);
}

function flower(pt, x, y, kind) {
  const C = (k) => pt.col(k);
  const g = pt.g;
  // stem + leaves drawn by caller; bloom here
  if (kind === 'rose') {
    pt.shape(E(x, y, 4.6, 4.2), C('red'), { lw: 0.5 });
    const sp = new Path2D();
    sp.moveTo(x + 2.5, y); sp.arc(x, y, 2.5, 0, Math.PI * 1.6); sp.moveTo(x + 1.2, y - 0.3); sp.arc(x, y, 1.2, 0, Math.PI * 1.7);
    sp.moveTo(x - 4.2, y + 1); sp.quadraticCurveTo(x, y + 4, x + 4.2, y + 1);
    pt.line(sp, shade(C('red'), -0.45), 0.4);
  } else if (kind === 'tulip') {
    const t = P(`M${x - 4},${y - 3} L${x - 2},${y} L${x},${y - 4} L${x + 2},${y} L${x + 4},${y - 3} C${x + 4.5},${y + 3} ${x + 2},${y + 4.5} ${x},${y + 4.5} C${x - 2},${y + 4.5} ${x - 4.5},${y + 3} ${x - 4},${y - 3} Z`);
    pt.shape(t, C('purple') === C('red') ? C('yellow') : C('red'), { lw: 0.5 });
    pt.line(P(`M${x},${y - 3} L${x},${y + 4}`), shade(C('red'), -0.4), 0.3, 0.7);
  } else {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; pt.shape(E(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.1, 1, a), C('white'), { lw: 0.35 }); }
    pt.shape(E(x, y, 1.7, 1.7), C('yellow'), { lw: 0.35 });
    void g;
  }
}

function props(pt, s, hx, sleeve, trim, skin) {
  const C = (k) => pt.col(k);
  const gold = C('gold');
  const left = (hxh, hyh) => { pt.limb([[22, 57 + HAND_LIFT], [14, hyh + 8], [hxh, hyh + 1]], 8.5, sleeve); cuff(hxh + 3.5, hyh + 1, -1); };
  const right = (hxh, hyh) => { pt.limb([[78, 57 + HAND_LIFT], [86, hyh + 8], [hxh, hyh + 1]], 8.5, sleeve); cuff(hxh - 3.5, hyh + 1, 1); };
  function cuff(x, y, dir) {
    void dir;
    pt.shape(E(x, y, 1.6, 4.4), C('white'), { lw: 0.4 });
    pt.line(P(`M${x - 0.6},${y - 3.6} L${x - 0.6},${y + 3.6}`), trim, 0.6);
  }
  switch (s.prop) {
    case 'swordUp': left(26, 76); drawSword(pt, 26, 76, 23, -4, false); hand(pt, 26, 76, skin); break;
    case 'swordBehind': right(80, 74); drawSword(pt, 82, 76, 36, -8, true); hand(pt, 82, 76, skin); break;
    case 'swordShoulder': right(70, 74); drawSword(pt, 70, 74, 94, 18, true); hand(pt, 70, 74, skin); break;
    case 'axe': {
      left(24, 76);
      pt.shape(P(`M22.4,100 L24.6,-2 L27,-2 L25.2,100 Z`), pt.col('brownLeather'), { lw: 0.5 });
      const ax = P(`M24,4 C16,2 10,-2 8,-6 C6,2 6,14 10,22 C12,16 17,12 24.5,12 Z`);
      pt.shape(ax, pt.steel(6, 0, 26, 20), { lw: 0.6, neon: C('steel') });
      pt.line(P(`M10,-3 C8,6 8,14 10,20`), shade(C('steel'), 0.5), 0.6, 0.8);
      pt.shape(P(`M27,4 L33,8 L27,11 Z`), pt.steel(26, 4, 33, 11), { lw: 0.5, neon: C('steel') });
      pt.shape(E(25.7, -2.5, 1.8, 1.8), pt.metal(-5, 0), { lw: 0.4, neon: gold });
      hand(pt, 25, 76, skin);
      break;
    }
    case 'orb': {
      right(72, 74);
      const o = E(72, 66, 6.4, 6.4);
      pt.shape(o, pt.metal(60, 72), { lw: 0.6, neon: gold });
      pt.line(P(`M65.6,66 Q72,69 78.4,66 M72,59.6 L72,72.4`), shade(gold, -0.45), 0.6);
      for (const [dx, dy, c] of [[-3, 2.6, 'red'], [3, 2.6, 'blue']]) pt.shape(E(72 + dx, 66 + dy, 1, 1), C(c), { lw: 0.25 });
      pt.shape(P(`M71.2,52.6 h1.6 v2.2 h2 v1.4 h-2 v3.6 h-1.6 v-3.6 h-2 v-1.4 h2 Z`), pt.metal(52, 60), { lw: 0.35, neon: gold });
      hand(pt, 72, 74, skin, true);
      break;
    }
    case 'sceptre': {
      right(77, 74);
      pt.shape(P(`M76,96 L77.6,14 L79.4,14 L78.4,96 Z`), pt.metal(10, 96), { lw: 0.45, neon: gold });
      // fleur-de-lis head
      const fl = P(`M78.5,2 C76,5 75.6,9 78.5,12 C81.4,9 81,5 78.5,2 Z M78.2,12 C75,12 72,9 73.5,6 C74,9 76,10.5 78.2,10.5 Z M78.8,12 C82,12 85,9 83.5,6 C83,9 81,10.5 78.8,10.5 Z`);
      pt.shape(fl, pt.metal(2, 13), { lw: 0.4, neon: gold });
      pt.shape(P(`M75,12.6 h7 v2 h-7 Z`), pt.metal(12, 15), { lw: 0.35, neon: gold });
      for (let y = 30; y < 92; y += 14) pt.shape(E(77.9 - (y - 30) * 0.004, y, 1.6, 1.1), C('red'), { lw: 0.3 });
      hand(pt, 78, 74, skin);
      break;
    }
    case 'rose': case 'tulip': case 'daisy': {
      left(28, 74);
      pt.line(P(`M28,76 C27,68 28,62 26,52`), C('green'), 1, 1);
      pt.shape(P(`M27.2,64 C22,62 20,58 19.5,56 C23,56.5 26,59 27.2,64 Z`), C('green'), { lw: 0.35 });
      pt.shape(P(`M27.4,60 C31,57 33,58 35,58.4 C33,61 30,62 27.4,60 Z`), C('green'), { lw: 0.35 });
      flower(pt, 26, 50, s.prop);
      hand(pt, 28, 76, skin);
      break;
    }
    case 'halberd': {
      right(79, 74);
      pt.shape(P(`M78,100 L79.2,2 L81,2 L80,100 Z`), C('brownLeather'), { lw: 0.45 });
      const hb = P(`M80,-6 L81.6,2 L81,6 C86,6 90,8 92,14 C88,12.6 84,13 81,14 L80.4,20 L78.4,20 L78.6,14 C76,13 74,12 73,10 L78.6,8 L78.6,2 Z`);
      pt.shape(hb, pt.steel(72, 0, 92, 20), { lw: 0.55, neon: C('steel') });
      // tassel
      pt.shape(P(`M79,21 l-2,6 h5 Z`), C('red'), { lw: 0.35 });
      hand(pt, 79.5, 74, skin);
      break;
    }
    case 'feather': {
      left(26, 72);
      const q = P(`M26,74 C24,62 20,48 14,38 C22,44 28,56 27.4,74 Z`);
      pt.shape(q, C('white'), { lw: 0.45 });
      const v = new Path2D();
      for (let i = 0; i < 9; i++) { const t = i / 9; const x = 26 - t * 11, y = 72 - t * 33; v.moveTo(x, y); v.lineTo(x - 3.4, y - 1.4 - t); v.moveTo(x + 0.3, y); v.lineTo(x + 2.6, y - 2.6); }
      pt.line(v, shade(C('white'), -0.25), 0.3, 0.9);
      pt.line(P(`M26.6,76 C25,62 21,50 14.5,38.5`), C('trimDark'), 0.35);
      hand(pt, 26.5, 74, skin);
      break;
    }
    case 'arrow': {
      right(74, 74);
      pt.shape(P(`M58,96 L87,34 L88.4,34.8 L59.6,96.6 Z`), C('brownLeather'), { lw: 0.35 });
      pt.shape(P(`M88,30 L92,26 L89.4,34.6 L86.4,33.2 Z`), pt.steel(86, 26, 92, 34), { lw: 0.4, neon: C('steel') });
      pt.shape(P(`M60,92 l-5,-1 l2,-6 l5,1 Z M61.4,89.4 l-1,6 l3,3 l1.2,-6 Z`), C('red'), { lw: 0.35 });
      hand(pt, 74, 74, skin);
      break;
    }
    default: break;
  }
}

// ---------------------------------------------------------------------------
// Public: render a figure into an offscreen canvas.
// view: {pxW, pxH, scale (px per bust unit), ox, oy (px offset of bust origin)}
export function renderFigure(code, pal, mode, view, opt = {}) {
  const spec = COURT_SPECS[code];
  const pixel = mode === 'pixel';
  const down = pixel ? (opt.pixelScale || 0.33) : 1;
  const W = Math.max(2, Math.round(view.pxW * down)), H = Math.max(2, Math.round(view.pxH * down));
  const cv = makeCanvas(W, H);
  const g = cv.getContext('2d');
  g.save();
  g.translate(view.ox * down, view.oy * down);
  const k = view.scale * down;
  g.scale(k, k);
  const pt = new Painter(g, pal, pixel ? 'ink' : mode, k);
  if (pixel) pt.lw = 1.6;
  paintBust(pt, spec, opt);
  g.restore();
  if (mode === 'ink' || mode === 'flat') {
    // global lighting: soft light from upper left, darker towards the bottom right
    g.save();
    g.globalCompositeOperation = 'source-atop';
    const lg = g.createLinearGradient(0, 0, W, H);
    lg.addColorStop(0, 'rgba(255,250,235,0.16)'); lg.addColorStop(0.5, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(20,0,30,0.16)');
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    g.restore();
  }
  if (pixel) {
    // hard edges + posterised colours for the 16-bit look
    const id = g.getImageData(0, 0, W, H); const d = id.data;
    const q = (v) => Math.round(v / 42.5) * 42.5;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 110) { d[i + 3] = 0; continue; }
      const a = d[i + 3] / 255;
      d[i] = q(d[i] / a); d[i + 1] = q(d[i + 1] / a); d[i + 2] = q(d[i + 2] / a); d[i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
  }
  return cv;
}
