// Card front designs: each deck is a design system (paper, border, index
// typography, pips, aces, court frames + court palette).
import { CW, CH, rrect, rrectPath, rng, mix, shade, rgba, speckle, fitText, RANK_LABEL, isRed, hexToRgb, rgbToHex } from './util.js';
import { drawPip, SUIT_PATHS } from './suits.js';
import { renderFigure } from './courts.js';
import { pixelText } from './pixelfont.js';

const SERIF = '"Liberation Serif", "Times New Roman", Georgia, serif';
const SANS = 'Inter, "Helvetica Neue", Arial, "Liberation Sans", sans-serif';
const DISPLAY = '"Inter Display", Inter, "Century Gothic", Futura, "Helvetica Neue", Arial, sans-serif';
const R = 6.5; // corner radius in card units

// ---------------------------------------------------------------------------
// Court palettes
const BASE_PAL = {
  red: '#c8202c', blue: '#24479a', yellow: '#f2c12e', green: '#2d7a3e', black: '#1e1c1c', white: '#fbf8f0',
  purple: '#6a3a8c', gold: '#e2b23a', steel: '#c9d0d8', pearl: '#f5f1e6', lips: '#c0404a', brownLeather: '#6b3f22',
  trimDark: '#333333', ink: '#1a1410',
};
const sepia = (c) => {
  const [r, g, b] = hexToRgb(c); const l = 0.3 * r + 0.59 * g + 0.11 * b;
  const m = mix(c, rgbToHex(l, l, l), 0.35);
  return mix(m, '#8a6236', 0.28);
};
const grey = (c) => {
  const [r, g, b] = hexToRgb(c); const l = 0.3 * r + 0.59 * g + 0.11 * b;
  return (r > g * 1.6 && r > b * 1.6 && r > 120) ? mix(c, '#d0202c', 0.4) : rgbToHex(l * 0.95 + 8, l * 0.95 + 8, l * 0.95 + 12);
};
const PALS = {
  classic: { ...BASE_PAL },
  vintage: { ...BASE_PAL, ink: '#3a2414', tint: sepia },
  nouveau: { ...BASE_PAL, red: '#b8475a', blue: '#3f6f8c', yellow: '#dcb65e', green: '#5f8a5a', black: '#3b3346', white: '#f8f1e0', purple: '#7a5a8c', gold: '#c9a24a', ink: '#5b3a18', lineWidth: 0.75 },
  deco: { ...BASE_PAL, red: '#b0242e', blue: '#1f4f6e', yellow: '#e0bb52', green: '#1f7a68', black: '#2e2e33', white: '#f2ead8', purple: '#5a2d5e', gold: '#d9b443', ink: '#14110c', lineWidth: 0.8 },
  modern: { ...BASE_PAL, red: '#ff5a5f', blue: '#2d4a8a', yellow: '#ffc145', green: '#14a38b', black: '#2b2d42', white: '#ffffff', purple: '#7b5ea7', gold: '#ffc145', steel: '#d5dde8', brownLeather: '#8a5a3c' },
  neon: { ...BASE_PAL, red: '#ff3fa4', blue: '#35d8ff', yellow: '#ffe14d', green: '#4dff88', black: '#9d8cff', white: '#f0f0ff', purple: '#c06bff', gold: '#ffd23f', steel: '#bfefff', pearl: '#ffffff', lips: '#ff5fb4', brownLeather: '#ff9a3c', neonWidth: 1 },
  retro: { ...BASE_PAL, red: '#d82800', blue: '#0058f8', yellow: '#f8b800', green: '#00a800', black: '#383838', white: '#fcfcfc', purple: '#6844fc', gold: '#f8b800', steel: '#bcbcbc', ink: '#000000' },
  nordic: { ...BASE_PAL, red: '#b8202e', blue: '#1f4e8c', yellow: '#e2a72e', green: '#2f6b3a', black: '#1d2f55', white: '#fbf6ea', purple: '#6b2d5c', gold: '#d9a63a', ink: '#15192a' },
  noir: { ...BASE_PAL, ink: '#050505', tint: grey },
  tropical: { ...BASE_PAL, red: '#ff5e78', blue: '#1aa7c9', yellow: '#ffb627', green: '#3cb371', black: '#174a5c', white: '#fffaf0', purple: '#9b5de5', gold: '#f4c430', ink: '#1d2a30' },
};

// ---------------------------------------------------------------------------
// Shared building blocks
function paperFill(g, base, edge, seed, grain = 0) {
  g.fillStyle = base; g.fillRect(0, 0, CW, CH);
  if (edge) {
    const gr = g.createRadialGradient(CW / 2, CH / 2, CH * 0.3, CW / 2, CH / 2, CH * 0.75);
    gr.addColorStop(0, rgba(edge, 0)); gr.addColorStop(1, rgba(edge, 0.55));
    g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
  }
  if (grain) speckle(g, 0, 0, CW, CH, grain, '#5a4020', 0.12, seed, 0.5);
}

function cornerFlourish(g, x, y, sx, sy, color, lw = 0.8) {
  g.save(); g.translate(x, y); g.scale(sx, sy);
  g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, 14); g.bezierCurveTo(0, 5, 5, 0, 14, 0);
  g.moveTo(3, 12); g.bezierCurveTo(3, 7, 6, 4, 9, 6); g.bezierCurveTo(11, 8, 9, 11, 7, 10);
  g.moveTo(12, 3); g.bezierCurveTo(7, 3, 4, 6, 6, 9);
  g.stroke();
  g.fillStyle = color; g.beginPath(); g.arc(4.2, 4.2, 1.1, 0, 7); g.fill();
  g.restore();
}

/** Standard index: rank above a small suit, top-left and (rotated) bottom-right. */
function drawIndices(g, d, card, color, pxW = 200) {
  const lab = RANK_LABEL[card.rank];
  // On tiny cards (phones) the corner index is what players read: enlarge it.
  const boost = 1 + Math.max(0, Math.min(1, (76 - pxW) / 36)) * 0.42;
  const ix0 = d.index;
  const ix = boost === 1 ? ix0 : { ...ix0, size: ix0.size * boost, suit: ix0.suit * boost, x: ix0.x * (1 + (boost - 1) * 0.55), y: ix0.y * 0.8 };
  for (let pass = 0; pass < 2; pass++) {
    g.save();
    if (pass) { g.translate(CW, CH); g.rotate(Math.PI); }
    if (ix.pixel) {
      const px = Math.min(ix.size / 7, 15 / (lab.length * 5.6 - 0.6));
      pixelText(g, lab, ix.x, ix.y, px, color, ix.shadow);
      drawPip(g, card.suit, ix.x, ix.y + ix.size + ix.suitGap + ix.suit / 2, ix.suit, color, { mode: 'pixel' });
    } else {
      g.fillStyle = color;
      g.font = `${ix.weight || 'bold'} ${ix.size}px ${ix.font}`;
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      if (ix.glow) { g.shadowColor = color; g.shadowBlur = ix.glow; }
      const maxW = lab === '10' ? ix.size * 0.98 : ix.size * 0.9;
      const tw = g.measureText(lab).width;
      const sx = tw > maxW ? maxW / tw : 1;
      g.save(); g.translate(ix.x, ix.y + ix.size * 0.86); g.scale(sx * (ix.stretchX || 1), 1);
      g.fillText(lab, 0, 0);
      if (ix.stroke) { g.lineWidth = 0.35; g.strokeStyle = ix.stroke; g.strokeText(lab, 0, 0); }
      g.restore();
      g.shadowBlur = 0;
      drawPip(g, card.suit, ix.x, ix.y + ix.size + ix.suitGap + ix.suit / 2, ix.suit, color, d.pipIndex || d.pip);
    }
    g.restore();
  }
}

const LAYOUT = {
  2: [[1, 0], [1, 1]],
  3: [[1, 0], [1, 0.5], [1, 1]],
  4: [[0, 0], [2, 0], [0, 1], [2, 1]],
  5: [[0, 0], [2, 0], [1, 0.5], [0, 1], [2, 1]],
  6: [[0, 0], [2, 0], [0, 0.5], [2, 0.5], [0, 1], [2, 1]],
  7: [[0, 0], [2, 0], [1, 0.25], [0, 0.5], [2, 0.5], [0, 1], [2, 1]],
  8: [[0, 0], [2, 0], [1, 0.25], [0, 0.5], [2, 0.5], [1, 0.75], [0, 1], [2, 1]],
  9: [[0, 0], [2, 0], [0, 1 / 3], [2, 1 / 3], [1, 0.5], [0, 2 / 3], [2, 2 / 3], [0, 1], [2, 1]],
  10: [[0, 0], [2, 0], [1, 1 / 6], [0, 1 / 3], [2, 1 / 3], [0, 2 / 3], [2, 2 / 3], [1, 5 / 6], [0, 1], [2, 1]],
};
export const PIP_LAYOUT = LAYOUT;

function drawPips(g, d, card, color) {
  const a = d.pipArea; // {x0, x1, y0, y1, size}
  const xs = [a.x0, (a.x0 + a.x1) / 2, a.x1];
  for (const [c, t] of LAYOUT[card.rank]) {
    const y = a.y0 + (a.y1 - a.y0) * t;
    drawPip(g, card.suit, xs[c], y, a.size, color, d.pip, t > 0.5);
  }
}

/** The extra ornate ace of spades, tinted per deck. */
function ornateSpade(g, o) {
  const { fill, line, accent, cx = 50, cy = 68, size = 58, text } = o;
  g.save();
  // scrollwork
  if (!o.noScroll) {
  g.strokeStyle = accent; g.lineCap = 'round'; g.lineWidth = 1.1;
  for (const s of [-1, 1]) {
    g.save(); g.translate(cx, cy); g.scale(s, 1);
    g.beginPath();
    g.moveTo(8, 30); g.bezierCurveTo(30, 34, 42, 22, 40, 6); g.bezierCurveTo(38, -6, 26, -6, 26, 2); g.bezierCurveTo(26, 8, 33, 8, 33, 3);
    g.moveTo(40, 6); g.bezierCurveTo(44, -10, 38, -26, 26, -34); g.bezierCurveTo(30, -26, 31, -20, 28, -16);
    g.moveTo(20, 34); g.bezierCurveTo(28, 40, 36, 38, 40, 32); g.bezierCurveTo(42, 28, 38, 25, 35, 28);
    g.stroke();
    g.fillStyle = accent;
    for (const [x, y, r] of [[40, 6, 1.6], [26, -34, 1.4], [33, 3, 1], [35, 28, 1]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    // leaves
    for (const [x, y, a] of [[36, -14, -0.6], [42, 16, 0.4], [30, 33, 1.4]]) { g.beginPath(); g.ellipse(x, y, 3.2, 1.3, a, 0, 7); g.fill(); }
    g.restore();
  }
  }
  // the spade
  const s = size / 100;
  g.translate(cx - 50 * s, cy - 50 * s); g.scale(s, s);
  const p = SUIT_PATHS.S;
  const gr = g.createLinearGradient(0, 0, 100, 100);
  gr.addColorStop(0, shade(fill, 0.25)); gr.addColorStop(0.5, fill); gr.addColorStop(1, shade(fill, -0.3));
  g.fillStyle = gr; g.fill(p);
  g.lineWidth = 2.2; g.strokeStyle = accent; g.stroke(p);
  // engraved interior
  g.save(); g.clip(p);
  g.strokeStyle = line; g.lineWidth = 1.2;
  g.save(); g.translate(50, 54); g.scale(0.78, 0.78); g.translate(-50, -54); g.stroke(p); g.restore();
  g.lineWidth = 0.9;
  g.beginPath();
  for (const sd of [-1, 1]) {
    g.moveTo(50, 22); g.bezierCurveTo(50 + sd * 16, 34, 50 + sd * 26, 48, 50 + sd * 18, 60); g.bezierCurveTo(50 + sd * 12, 66, 50 + sd * 4, 60, 50 + sd * 8, 54);
    g.moveTo(50 + sd * 18, 60); g.bezierCurveTo(50 + sd * 30, 62, 50 + sd * 34, 72, 50 + sd * 26, 76);
  }
  g.stroke();
  // crown medallion
  g.fillStyle = accent; g.beginPath(); g.arc(50, 58, 9, 0, 7); g.fill();
  g.fillStyle = fill; g.beginPath(); g.arc(50, 58, 7.4, 0, 7); g.fill();
  g.fillStyle = accent;
  g.beginPath(); g.moveTo(43.5, 61); g.lineTo(43, 54); g.lineTo(46.5, 57); g.lineTo(50, 52); g.lineTo(53.5, 57); g.lineTo(57, 54); g.lineTo(56.5, 61); g.closePath(); g.fill();
  g.restore();
  g.restore();
  if (text) {
    g.save();
    const by = cy + size * 0.5 + 6;
    g.fillStyle = text.bg; g.strokeStyle = accent; g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(22, by - 4); g.lineTo(78, by - 4); g.lineTo(82, by); g.lineTo(78, by + 4); g.lineTo(22, by + 4); g.lineTo(18, by); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = text.color; g.font = `bold 4.2px ${text.font || SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'SUPER SOLITAIRE', 50, by + 0.3, 52);
    g.restore();
  }
}

function aceDefault(g, d, card, color) {
  if (card.suit === 'S' && d.ornate) { ornateSpade(g, d.ornate(d)); return; }
  const size = d.aceSize || 42;
  drawPip(g, card.suit, 50, 70, size, color, d.acePip || d.pip);
}

// ---------------------------------------------------------------------------
// Court card frames
function courtPanel(g, d, card, k, area, opts) {
  const { x, y, w, h } = area;
  const code = RANK_LABEL[card.rank] + card.suit;
  const cs = d.court;
  if (cs.bg) cs.bg(g, x, y, w, h, card, d);
  const mode = cs.mode;
  if (cs.double) {
    const hh = h / 2;
    const scale = w / (cs.bustW || 82); // units per bust unit (crops the sides a little)
    const ox = (w - 100 * scale) / 2;
    const fig = renderFigure(code, PALS[cs.pal], mode, { pxW: w * k, pxH: hh * k, scale: scale * k, ox: ox * k, oy: (cs.bustTop ?? 4) * scale * k }, opts);
    g.save();
    g.imageSmoothingEnabled = mode !== 'pixel';
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.drawImage(fig, x, y, w, hh);
    g.translate(x + w / 2, y + hh); g.rotate(Math.PI); g.translate(-(x + w / 2), -(y + hh));
    g.drawImage(fig, x, y, w, hh);
    g.restore();
    if (cs.divider) cs.divider(g, x, y + hh, w);
  } else {
    const bs = (cs.figScale || 0.8) * (w / 64); // units per bust unit
    const ox = (w - 100 * bs) / 2, oy = cs.figTop ?? (h * 0.2);
    const pxW = w * k;
    const o = { ...opts, pixelScale: Math.min(1, (cs.pixelW || 60) / pxW) };
    const fig = renderFigure(code, PALS[cs.pal], mode, { pxW, pxH: h * k, scale: bs * k, ox: ox * k, oy: oy * k }, o);
    g.save();
    g.imageSmoothingEnabled = mode !== 'pixel';
    g.drawImage(fig, x, y, w, h);
    g.restore();
  }
  if (cs.frame) cs.frame(g, x, y, w, h, card, d);
}

const COURT_AREA = { x: 17.5, y: 13.5, w: 65, h: 113 };

function simpleFrame(color, lw = 0.8, inner) {
  return (g, x, y, w, h) => {
    g.strokeStyle = color; g.lineWidth = lw; g.strokeRect(x, y, w, h);
    if (inner) { g.strokeStyle = inner; g.lineWidth = lw * 0.6; g.strokeRect(x + 1.4, y + 1.4, w - 2.8, h - 2.8); }
  };
}
function lineDivider(color, lw = 0.7) { return (g, x, y, w) => { g.strokeStyle = color; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); }; }

/** Small suit symbols in the frame corners (classic court cards). */
function framePips(g, card, d, area, size = 8) {
  const col = d.colors[card.suit];
  for (let p = 0; p < 2; p++) {
    g.save(); if (p) { g.translate(CW, CH); g.rotate(Math.PI); }
    drawPip(g, card.suit, area.x + size / 2 + 2, area.y + size / 2 + 2.2, size, col, d.pip);
    g.restore();
  }
}

// ---------------------------------------------------------------------------
// Deck definitions
const classicIndex = { font: SERIF, size: 15.5, x: 9.2, y: 3.6, suit: 9, suitGap: 1.6 };
const classicPips = { x0: 30, x1: 70, y0: 26, y1: 114, size: 18.5 };

export const DECK_DEFS = {
  classic: {
    name: { en: 'Classic', sv: 'Klassisk' },
    colors: { S: '#141414', C: '#141414', H: '#d0202e', D: '#d0202e' },
    paper(g, card) { paperFill(g, '#fdfdfb'); const gr = g.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(225,225,235,0.35)'); g.fillStyle = gr; g.fillRect(0, 0, CW, CH); void card; },
    edge: '#8d8d8d',
    index: classicIndex, pip: { mode: 'fill' }, pipArea: classicPips,
    aceSize: 40,
    ornate: () => ({ fill: '#141414', line: '#e9e4d6', accent: '#141414', text: { bg: '#fdfdfb', color: '#141414' } }),
    court: {
      pal: 'classic', mode: 'ink', double: true,
      bg: (g, x, y, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(x, y, w, h); },
      frame: (g, x, y, w, h, card, d) => { simpleFrame('#1b1b1b', 0.7)(g, x, y, w, h); g.strokeStyle = '#2d4fa0'; g.lineWidth = 0.4; g.strokeRect(x + 1, y + 1, w - 2, h - 2); framePips(g, card, d, { x, y }); },
      divider: lineDivider('#1b1b1b', 0.6),
    },
  },
  large: {
    name: { en: 'Large print', sv: 'Stora index' },
    colors: { S: '#0b0b0b', C: '#0b0b0b', H: '#d4111f', D: '#d4111f' },
    paper(g) { paperFill(g, '#ffffff'); },
    edge: '#7a7a7a',
    layout: 'large',
    index: { font: SANS, size: 34, x: 0, y: 0, suit: 26, suitGap: 0 },
    pip: { mode: 'fill' }, pipArea: { x0: 28, x1: 72, y0: 54, y1: 123, size: 17 },
    aceSize: 52,
    court: {
      pal: 'classic', mode: 'ink', double: false, figScale: 0.86, figTop: 12,
      bg: (g, x, y, w, h, card, d) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, mix(d.colors[card.suit], '#ffffff', 0.86)); gr.addColorStop(1, mix(d.colors[card.suit], '#ffffff', 0.7)); g.fillStyle = gr; g.fillRect(x, y, w, h); },
      frame: simpleFrame('#222', 0.8),
    },
  },
  fourcolor: {
    name: { en: 'Four colour', sv: 'Fyrfärg' },
    colors: { S: '#141414', C: '#16813a', H: '#d0202e', D: '#1d5fce' },
    paper(g) { paperFill(g, '#fdfdfb'); },
    edge: '#8d8d8d',
    index: { ...classicIndex, font: SANS, size: 14.5 }, pip: { mode: 'gradient' }, pipArea: classicPips,
    aceSize: 40,
    ornate: () => ({ fill: '#141414', line: '#e9e4d6', accent: '#141414', text: { bg: '#fdfdfb', color: '#141414', font: SANS } }),
    court: {
      pal: 'classic', mode: 'ink', double: true,
      bg: (g, x, y, w, h, card, d) => { g.fillStyle = mix(d.colors[card.suit], '#ffffff', 0.9); g.fillRect(x, y, w, h); },
      frame: (g, x, y, w, h, card, d) => { simpleFrame(d.colors[card.suit], 0.9)(g, x, y, w, h); framePips(g, card, d, { x, y }); },
      divider: (g, x, y, w) => lineDivider('#333', 0.6)(g, x, y, w),
    },
  },
  vintage: {
    name: { en: 'Vintage', sv: 'Vintage' },
    colors: { S: '#2b2118', C: '#2b2118', H: '#9e2a1e', D: '#9e2a1e' },
    paper(g, card) {
      paperFill(g, '#efe2c4', '#9c7a45', 0, 0);
      const r = rng(card.rank * 31 + card.suit.charCodeAt(0));
      for (let i = 0; i < 5; i++) { const x = r() * CW, y = r() * CH, s = 2 + r() * 6; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(140,95,40,0.18)'); gr.addColorStop(1, 'rgba(140,95,40,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); }
      speckle(g, 0, 0, CW, CH, 260, '#5a3f1c', 0.18, card.rank * 7 + 3, 0.45);
    },
    border(g) {
      g.strokeStyle = '#6b4a26'; g.lineWidth = 0.9; g.beginPath(); rrect(g, 3, 3, CW - 6, CH - 6, 4.5); g.stroke();
      g.lineWidth = 0.4; g.beginPath(); rrect(g, 4.6, 4.6, CW - 9.2, CH - 9.2, 3.5); g.stroke();
      cornerFlourish(g, CW - 5.5, 5.5, -1, 1, '#6b4a26', 0.55); cornerFlourish(g, 5.5, CH - 5.5, 1, -1, '#6b4a26', 0.55);
    },
    edge: '#7a5b34',
    index: { font: SERIF, weight: 'bold italic', size: 15, x: 11, y: 6, suit: 8.5, suitGap: 1.4 },
    pip: { mode: 'gradient', edge: '#2b211833' }, pipArea: { x0: 31, x1: 69, y0: 28, y1: 112, size: 17.5 },
    aceSize: 34,
    aceDecor(g, card, d) {
      // ornate cartouche around the ace
      g.save(); g.strokeStyle = '#6b4a26'; g.lineWidth = 0.7;
      g.beginPath(); g.ellipse(50, 70, 27, 33, 0, 0, 7); g.stroke();
      g.lineWidth = 0.35; g.beginPath(); g.ellipse(50, 70, 29.5, 35.5, 0, 0, 7); g.stroke();
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.fillStyle = '#6b4a26'; g.beginPath(); g.ellipse(50 + Math.cos(a) * 28.2, 70 + Math.sin(a) * 34.3, 1.3, 0.55, a + Math.PI / 2, 0, 7); g.fill(); }
      g.restore(); void card; void d;
    },
    ornate: () => ({ fill: '#2b2118', line: '#d8c59a', accent: '#6b4a26', size: 50, text: { bg: '#efe2c4', color: '#2b2118' } }),
    court: {
      pal: 'vintage', mode: 'ink', double: true,
      bg: (g, x, y, w, h) => { g.fillStyle = '#f2e6cb'; g.fillRect(x, y, w, h); },
      frame: (g, x, y, w, h, card, d) => { simpleFrame('#4a3420', 0.7, '#8a6a40')(g, x, y, w, h); framePips(g, card, d, { x, y }, 7); },
      divider: (g, x, y, w) => { g.strokeStyle = '#4a3420'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x, y - 0.6); g.lineTo(x + w, y - 0.6); g.moveTo(x, y + 0.6); g.lineTo(x + w, y + 0.6); g.stroke(); },
    },
  },
  nouveau: {
    name: { en: 'Art Nouveau', sv: 'Jugend' },
    colors: { S: '#1f3b36', C: '#33284a', H: '#b23a48', D: '#b5502a' },
    paper(g) {
      paperFill(g, '#f7f0dc', '#d9c28a');
    },
    border(g) {
      const gold = '#b58b2e';
      g.save(); g.strokeStyle = gold; g.lineWidth = 1;
      // arched frame
      g.beginPath();
      g.moveTo(5, 18); g.quadraticCurveTo(5, 5, 18, 5); g.bezierCurveTo(32, 5, 38, 9, 50, 9); g.bezierCurveTo(62, 9, 68, 5, 82, 5); g.quadraticCurveTo(95, 5, 95, 18);
      g.lineTo(95, 122); g.quadraticCurveTo(95, 135, 82, 135); g.bezierCurveTo(68, 135, 62, 131, 50, 131); g.bezierCurveTo(38, 131, 32, 135, 18, 135); g.quadraticCurveTo(5, 135, 5, 122); g.closePath();
      g.stroke();
      g.lineWidth = 0.4; g.strokeStyle = rgba(gold, 0.8);
      for (const s of [-1, 1]) {
        g.save(); g.translate(50, 70); g.scale(s, s);
        // whiplash vines along the sides
        g.beginPath(); g.moveTo(-43, -40); g.bezierCurveTo(-47, -20, -41, -8, -44, 10); g.bezierCurveTo(-46, 24, -40, 34, -43, 44); g.stroke();
        g.fillStyle = rgba('#6b8a4a', 0.8);
        for (const [x, y, a] of [[-44.5, -26, 0.4], [-42.5, -4, -0.5], [-44.5, 18, 0.6], [-42, 36, -0.4]]) { g.beginPath(); g.ellipse(x, y, 1.1, 2.6, a, 0, 7); g.fill(); }
        g.restore();
      }
      g.fillStyle = gold; for (const [x, y] of [[50, 9], [50, 131]]) { g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); }
      g.restore();
    },
    edge: '#a88a4c',
    index: { font: SERIF, weight: 'italic bold', size: 14.5, x: 11.5, y: 7.6, suit: 8, suitGap: 1.2 },
    pip: { mode: 'gold', edge: '#b58b2e' }, pipArea: { x0: 31, x1: 69, y0: 28, y1: 112, size: 17 },
    aceSize: 34,
    aceDecor(g) {
      g.save();
      const gold = '#b58b2e';
      const gr = g.createRadialGradient(50, 70, 4, 50, 70, 30); gr.addColorStop(0, 'rgba(255,240,190,0.9)'); gr.addColorStop(1, 'rgba(255,240,190,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(50, 70, 30, 0, 7); g.fill();
      g.strokeStyle = gold; g.lineWidth = 0.6; g.beginPath(); g.arc(50, 70, 26, 0, 7); g.stroke(); g.lineWidth = 0.3; g.beginPath(); g.arc(50, 70, 28, 0, 7); g.stroke();
      for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; g.beginPath(); g.moveTo(50 + Math.cos(a) * 28, 70 + Math.sin(a) * 28); g.lineTo(50 + Math.cos(a) * 31, 70 + Math.sin(a) * 31); g.stroke(); }
      g.restore();
    },
    ornate: () => ({ fill: '#1f3b36', line: '#e6cf8a', accent: '#b58b2e', size: 50, text: { bg: '#f7f0dc', color: '#1f3b36' } }),
    court: {
      pal: 'nouveau', mode: 'ink', double: true,
      bg: (g, x, y, w, h) => {
        g.fillStyle = '#ece6c9'; g.fillRect(x, y, w, h);
        for (const [cy, flip] of [[y + h * 0.25, false], [y + h * 0.75, true]]) {
          const cx = x + w / 2 + (flip ? -1 : 1) * 0.4;
          // Mucha halo behind the head
          const hy = flip ? y + h - h / 2 * (30 / 88) : y + h / 2 * (30 / 88) ;
          void cy;
          g.save(); g.strokeStyle = 'rgba(181,139,46,0.85)'; g.fillStyle = 'rgba(214,190,120,0.35)';
          g.beginPath(); g.arc(cx, hy, 15, 0, 7); g.fill(); g.lineWidth = 0.6; g.stroke();
          g.lineWidth = 0.3; g.beginPath(); g.arc(cx, hy, 13.5, 0, 7); g.stroke();
          for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 13.5, hy + Math.sin(a) * 13.5); g.lineTo(cx + Math.cos(a) * 15, hy + Math.sin(a) * 15); g.stroke(); }
          g.restore();
        }
      },
      frame: (g, x, y, w, h) => { g.strokeStyle = '#b58b2e'; g.lineWidth = 0.9; g.beginPath(); rrect(g, x, y, w, h, 6); g.stroke(); },
      divider: (g, x, y, w) => { g.strokeStyle = '#b58b2e'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * 0.3, y - 3, x + w * 0.7, y + 3, x + w, y); g.stroke(); },
      clipRound: 6,
    },
  },
  deco: {
    name: { en: 'Art Deco', sv: 'Art déco' },
    colors: { S: '#121212', C: '#121212', H: '#b3202a', D: '#b3202a' },
    paper(g) { paperFill(g, '#f4ecd9'); },
    border(g) {
      const gold = '#b8922e';
      g.save(); g.strokeStyle = gold; g.lineWidth = 0.9;
      const step = (o) => { g.beginPath(); const s = 4; g.moveTo(o + s, o); g.lineTo(CW - o - s, o); g.lineTo(CW - o - s, o + s * 0.0); g.lineTo(CW - o, o + s); g.lineTo(CW - o, CH - o - s); g.lineTo(CW - o - s, CH - o); g.lineTo(o + s, CH - o); g.lineTo(o, CH - o - s); g.lineTo(o, o + s); g.closePath(); g.stroke(); };
      step(3.5); g.lineWidth = 0.35; step(5);
      // sunburst fans, top & bottom centre
      for (const flip of [0, 1]) {
        g.save(); if (flip) { g.translate(CW, CH); g.rotate(Math.PI); }
        g.fillStyle = gold;
        for (let i = 0; i <= 8; i++) { const a = Math.PI * (i / 8); g.beginPath(); g.moveTo(50, 5); g.lineTo(50 + Math.cos(a - 0.05) * 9, 5 + Math.sin(a - 0.05) * 9); g.lineTo(50 + Math.cos(a + 0.05) * 9, 5 + Math.sin(a + 0.05) * 9); g.closePath(); g.fill(); }
        g.restore();
      }
      g.restore();
    },
    edge: '#8a7340',
    index: { font: DISPLAY, weight: '600', size: 14, x: 11.5, y: 7, suit: 8, suitGap: 1.6, stretchX: 0.82 },
    pip: { mode: 'gold', edge: '#b8922e' }, pipArea: { x0: 31, x1: 69, y0: 28, y1: 112, size: 17 },
    aceSize: 30,
    aceDecor(g) {
      g.save(); const gold = '#b8922e';
      g.fillStyle = '#141414'; g.beginPath(); g.moveTo(50, 36); g.lineTo(80, 70); g.lineTo(50, 104); g.lineTo(20, 70); g.closePath(); g.fill();
      g.strokeStyle = gold; g.lineWidth = 0.8; g.stroke();
      g.lineWidth = 0.35;
      for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; g.beginPath(); g.moveTo(50 + Math.cos(a) * 20, 70 + Math.sin(a) * 20); g.lineTo(50 + Math.cos(a) * 26, 70 + Math.sin(a) * 26); g.stroke(); }
      g.beginPath(); g.arc(50, 70, 19, 0, 7); g.fillStyle = '#f4ecd9'; g.fill(); g.lineWidth = 0.6; g.stroke();
      g.restore();
    },
    ornate: () => ({ fill: '#121212', line: '#d9b443', accent: '#b8922e', size: 52, text: { bg: '#121212', color: '#d9b443', font: DISPLAY } }),
    court: {
      pal: 'deco', mode: 'ink', double: true, pattern: { stripes: 'chevron', dots: 'fan', fleur: 'fan', diamonds: 'diamonds', scales: 'fan', check: 'chevron' },
      bg: (g, x, y, w, h) => {
        g.fillStyle = '#16161a'; g.fillRect(x, y, w, h);
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        g.strokeStyle = 'rgba(217,180,67,0.55)'; g.lineWidth = 0.35;
        for (const [cy, s] of [[y + h / 2, -1], [y + h / 2, 1]]) for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI; g.beginPath(); g.moveTo(x + w / 2, cy); g.lineTo(x + w / 2 + Math.cos(a) * 80, cy + s * Math.sin(a) * 80); g.stroke(); }
        g.restore();
      },
      frame: (g, x, y, w, h) => { g.strokeStyle = '#b8922e'; g.lineWidth = 1.1; g.strokeRect(x, y, w, h); g.lineWidth = 0.35; g.strokeRect(x - 1.4, y - 1.4, w + 2.8, h + 2.8); },
      divider: (g, x, y, w) => { g.fillStyle = '#b8922e'; g.fillRect(x, y - 0.6, w, 1.2); g.save(); g.translate(x + w / 2, y); g.rotate(Math.PI / 4); g.fillRect(-2.2, -2.2, 4.4, 4.4); g.restore(); },
    },
  },
  modern: {
    name: { en: 'Modern', sv: 'Modern' },
    colors: { S: '#1d1d24', C: '#1d1d24', H: '#ec3a44', D: '#ec3a44' },
    paper(g) { paperFill(g, '#ffffff'); },
    edge: '#c4c4cc',
    index: { font: SANS, weight: '800', size: 17, x: 10, y: 4, suit: 9, suitGap: 1.4 },
    pip: { mode: 'fill' }, pipArea: { x0: 31, x1: 69, y0: 28, y1: 112, size: 17.5 },
    aceSize: 60,
    ornate: () => ({ fill: '#1d1d24', line: '#ffffff', accent: '#1d1d24', size: 66, noScroll: true }),
    court: {
      pal: 'modern', mode: 'flat', double: false, figScale: 0.9, figTop: 24,
      bg: (g, x, y, w, h, card, d) => {
        const c = { S: '#d9e4f5', H: '#fde0dc', D: '#fff0cc', C: '#d8f1e6' }[card.suit];
        g.fillStyle = c; g.beginPath(); rrect(g, x, y, w, h, 4); g.fill();
        g.fillStyle = mix(c, '#ffffff', 0.5); g.beginPath(); g.arc(x + w / 2, y + 44, 26, 0, 7); g.fill();
        void d;
      },
      clipRound: 4,
    },
  },
  neon: {
    name: { en: 'Neon', sv: 'Neon' },
    colors: { S: '#35d8ff', C: '#7c8cff', H: '#ff3fa4', D: '#ff8a3d' },
    paper(g) {
      const gr = g.createLinearGradient(0, 0, CW, CH); gr.addColorStop(0, '#15123a'); gr.addColorStop(1, '#07061a');
      g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    },
    border(g, card, d) {
      const c = d.colors[card.suit];
      g.save(); g.shadowColor = c; g.shadowBlur = 0; g.strokeStyle = rgba(c, 0.9); g.lineWidth = 0.9;
      g.beginPath(); rrect(g, 4, 4, CW - 8, CH - 8, 4); g.stroke();
      g.strokeStyle = rgba(c, 0.25); g.lineWidth = 2.6; g.stroke();
      g.restore();
    },
    edge: '#2a2560',
    index: { font: SANS, weight: '800', size: 15, x: 12.5, y: 7.5, suit: 8, suitGap: 1.6, glow: 3 },
    pip: { mode: 'neon', bg: '#100e2c' }, pipIndex: { mode: 'fill' }, pipArea: { x0: 31, x1: 69, y0: 29, y1: 111, size: 16.5 },
    aceSize: 48,
    ornate: () => ({ fill: '#0f1033', line: '#35d8ff', accent: '#35d8ff', size: 54 }),
    court: {
      pal: 'neon', mode: 'neon', double: false, figScale: 0.86, figTop: 24,
      bg: (g, x, y, w, h, card, d) => {
        const c = d.colors[card.suit];
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        g.fillStyle = '#0b0a24'; g.fillRect(x, y, w, h);
        g.strokeStyle = rgba(c, 0.25); g.lineWidth = 0.3;
        const hz = y + h * 0.62;
        for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(x + w / 2 + i * 2, hz); g.lineTo(x + w / 2 + i * 14, y + h); g.stroke(); }
        for (let j = 0; j < 7; j++) { const yy = hz + Math.pow(j / 6, 1.8) * (y + h - hz); g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
        const sg = g.createRadialGradient(x + w / 2, y + 40, 2, x + w / 2, y + 40, 34); sg.addColorStop(0, rgba(c, 0.32)); sg.addColorStop(1, rgba(c, 0));
        g.fillStyle = sg; g.fillRect(x, y, w, h);
        g.restore();
      },
      frame: (g, x, y, w, h, card, d) => { const c = d.colors[card.suit]; g.strokeStyle = rgba(c, 0.8); g.lineWidth = 0.5; g.beginPath(); rrect(g, x, y, w, h, 3); g.stroke(); },
      clipRound: 3,
    },
  },
  retro: {
    name: { en: 'Retro pixel', sv: 'Retro pixel' },
    colors: { S: '#1c1c3c', C: '#1c1c3c', H: '#d82800', D: '#d82800' },
    paper(g) { paperFill(g, '#f3e9cf'); },
    border(g) {
      g.fillStyle = '#1c1c3c';
      const p = 1.6;
      // pixel frame with stepped corners
      for (let x = 6 * p; x < CW - 6 * p; x += p) { g.fillRect(x, 2.5 * p, p, p); g.fillRect(x, CH - 3.5 * p, p, p); }
      for (let y = 6 * p; y < CH - 6 * p; y += p) { g.fillRect(2.5 * p, y, p, p); g.fillRect(CW - 3.5 * p, y, p, p); }
      for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [CW, 0, -1, 1], [0, CH, 1, -1], [CW, CH, -1, -1]]) {
        for (const [i, j] of [[3.5, 5.5], [4.5, 4.5], [5.5, 3.5]]) g.fillRect(cx + sx * i * p - (sx < 0 ? p : 0), cy + sy * j * p - (sy < 0 ? p : 0), p, p);
      }
    },
    edge: '#1c1c3c',
    index: { pixel: true, size: 15.4, x: 12.2, y: 7, suit: 10, suitGap: 2.2, shadow: 'rgba(0,0,0,0.18)' },
    pip: { mode: 'pixel' }, pipArea: { x0: 31, x1: 69, y0: 30, y1: 110, size: 15.3 },
    aceSize: 45,
    court: {
      pal: 'retro', mode: 'pixel', double: false, figScale: 0.86, figTop: 24, pixelW: 46,
      bg: (g, x, y, w, h) => {
        g.fillStyle = '#5c94fc'; g.fillRect(x, y, w, h);
        const p = w / 32;
        g.fillStyle = '#fcfcfc';
        for (const [cx, cy] of [[4, 4], [23, 7]]) { g.fillRect(x + cx * p, y + cy * p, 6 * p, 2 * p); g.fillRect(x + (cx + 1) * p, y + (cy - 1) * p, 3 * p, p); }
        g.fillStyle = '#00a800'; g.fillRect(x, y + h - 10 * p, w, 10 * p);
      },
      frame: (g, x, y, w, h) => { g.strokeStyle = '#1c1c3c'; g.lineWidth = 1.4; g.strokeRect(x, y, w, h); },
    },
  },
  nordic: {
    name: { en: 'Nordic folk', sv: 'Nordisk folkkonst' },
    colors: { S: '#1d2f55', C: '#1d2f55', H: '#b8202e', D: '#b8202e' },
    paper(g, card) {
      paperFill(g, '#f8f2e4');
      g.save(); g.globalAlpha = 0.05; g.strokeStyle = '#7a6a4a'; g.lineWidth = 0.25;
      for (let i = 0; i < CW; i += 1.2) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, CH); g.stroke(); }
      for (let j = 0; j < CH; j += 1.2) { g.beginPath(); g.moveTo(0, j); g.lineTo(CW, j); g.stroke(); }
      g.restore(); void card;
    },
    border(g) {
      const red = '#b8202e', blue = '#1f4e8c';
      g.save();
      g.strokeStyle = blue; g.lineWidth = 0.6; g.beginPath(); rrect(g, 3, 3, CW - 6, CH - 6, 4); g.stroke();
      g.beginPath(); rrect(g, 6.2, 6.2, CW - 12.4, CH - 12.4, 2.5); g.stroke();
      // band of tiny hearts and dots
      const band = (x0, y0, x1, y1, n) => {
        for (let i = 0; i <= n; i++) {
          const t = i / n; const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
          if (i % 2) { g.fillStyle = blue; g.beginPath(); g.arc(x, y, 0.55, 0, 7); g.fill(); }
          else { g.fillStyle = red; g.beginPath(); g.arc(x - 0.45, y - 0.3, 0.55, 0, 7); g.arc(x + 0.45, y - 0.3, 0.55, 0, 7); g.moveTo(x - 1, y - 0.15); g.lineTo(x, y + 0.9); g.lineTo(x + 1, y - 0.15); g.fill(); }
        }
      };
      band(20, 4.6, 80, 4.6, 24); band(20, CH - 4.6, 80, CH - 4.6, 24); band(4.6, 26, 4.6, 114, 34); band(CW - 4.6, 26, CW - 4.6, 114, 34);
      g.restore();
    },
    edge: '#8a7a5a',
    index: { font: SERIF, weight: 'bold', size: 14, x: 12.5, y: 8, suit: 8, suitGap: 1.4 },
    pip: { mode: 'fill' }, pipArea: { x0: 31, x1: 69, y0: 29, y1: 111, size: 16.5 },
    aceSize: 30,
    aceDecor(g) {
      // folk wreath with tulips
      g.save();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2; const x = 50 + Math.cos(a) * 25, y = 70 + Math.sin(a) * 25;
        g.fillStyle = i % 2 ? '#2f6b3a' : '#4f8a4a'; g.beginPath(); g.ellipse(x, y, 3.6, 1.5, a + Math.PI / 2 + 0.5, 0, 7); g.fill();
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4; const x = 50 + Math.cos(a) * 25, y = 70 + Math.sin(a) * 25;
        g.fillStyle = '#b8202e'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); g.fillStyle = '#e2a72e'; g.beginPath(); g.arc(x, y, 1, 0, 7); g.fill();
      }
      g.restore();
    },
    ornate: () => ({ fill: '#1d2f55', line: '#f1dca0', accent: '#b8202e', size: 50, text: { bg: '#f8f2e4', color: '#1d2f55' } }),
    court: {
      pal: 'nordic', mode: 'ink', double: true, pattern: { stripes: 'folk', dots: 'folk', fleur: 'folk', diamonds: 'diamonds', scales: 'folk', check: 'check' },
      bg: (g, x, y, w, h) => {
        g.fillStyle = '#f3e7cc'; g.fillRect(x, y, w, h);
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = 'rgba(31,78,140,0.35)'; g.lineWidth = 0.5;
        for (const [cx, cy, s] of [[x + 8, y + 8, 1], [x + w - 8, y + h - 8, -1], [x + w - 8, y + 8, 1], [x + 8, y + h - 8, -1]]) { g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 1.5 * s); g.arc(cx + 2, cy + 1, 2.2, 0, Math.PI * 1.6); g.stroke(); }
        g.restore();
      },
      frame: (g, x, y, w, h) => { g.strokeStyle = '#1f4e8c'; g.lineWidth = 0.9; g.strokeRect(x, y, w, h); g.strokeStyle = '#b8202e'; g.lineWidth = 0.4; g.strokeRect(x + 1.2, y + 1.2, w - 2.4, h - 2.4); },
      divider: (g, x, y, w) => { g.strokeStyle = '#1f4e8c'; g.lineWidth = 0.7; g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(x + (w * i) / 16, y + (i % 2 ? 1.1 : -1.1)); g.stroke(); },
    },
  },
  noir: {
    name: { en: 'Noir', sv: 'Noir' },
    colors: { S: '#e9e9ee', C: '#e9e9ee', H: '#ff3a46', D: '#ff3a46' },
    paper(g) { const gr = g.createLinearGradient(0, 0, CW, CH); gr.addColorStop(0, '#26262b'); gr.addColorStop(1, '#0d0d10'); g.fillStyle = gr; g.fillRect(0, 0, CW, CH); },
    border(g) { g.strokeStyle = 'rgba(220,220,230,0.6)'; g.lineWidth = 0.5; g.beginPath(); rrect(g, 3.5, 3.5, CW - 7, CH - 7, 4); g.stroke(); },
    edge: '#000000',
    index: { font: SERIF, weight: 'bold', size: 15, x: 11, y: 6, suit: 8.5, suitGap: 1.4 },
    pip: { mode: 'gradient' }, pipArea: { x0: 31, x1: 69, y0: 28, y1: 112, size: 17 },
    aceSize: 40,
    ornate: () => ({ fill: '#3a3a42', line: '#d8d8e0', accent: '#c8c8d0', size: 54, text: { bg: '#111', color: '#e9e9ee' } }),
    court: {
      pal: 'noir', mode: 'ink', double: true,
      bg: (g, x, y, w, h) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#3a3a40'); gr.addColorStop(0.5, '#1c1c20'); gr.addColorStop(1, '#3a3a40'); g.fillStyle = gr; g.fillRect(x, y, w, h); },
      frame: (g, x, y, w, h, card, d) => { simpleFrame('#cfcfd6', 0.6)(g, x, y, w, h); framePips(g, card, d, { x, y }, 7); },
      divider: lineDivider('#cfcfd6', 0.5),
    },
  },
  tropical: {
    name: { en: 'Tropical', sv: 'Tropisk' },
    colors: { S: '#0f5b52', C: '#1e3f86', H: '#e8366a', D: '#f07a12' },
    paper(g) { paperFill(g, '#fffaf0', '#ffd9a8'); },
    border(g) {
      for (const [x, y, rot] of [[CW - 4, 4, Math.PI / 2 + 0.2], [4, CH - 4, -Math.PI / 2 + 0.2]]) {
        g.save(); g.translate(x, y); g.rotate(rot);
        for (let i = 0; i < 5; i++) {
          const a = -0.1 + i * 0.38; g.save(); g.rotate(a);
          g.fillStyle = i % 2 ? '#2e9e5b' : '#3cb371';
          g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(9, -3, 17, 0); g.quadraticCurveTo(9, 3, 0, 0); g.fill();
          g.strokeStyle = 'rgba(0,60,30,0.5)'; g.lineWidth = 0.25; g.beginPath(); g.moveTo(0, 0); g.lineTo(16, 0); g.stroke();
          g.restore();
        }
        g.fillStyle = '#ff5e78';
        for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.ellipse(7 + Math.cos(a) * 2.4, 7 + Math.sin(a) * 2.4, 2.4, 1.5, a, 0, 7); g.fill(); }
        g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(7, 7, 1, 0, 7); g.fill();
        g.restore();
      }
    },
    edge: '#e0a070',
    index: { font: SANS, weight: '800', size: 15, x: 10.5, y: 5, suit: 8.5, suitGap: 1.4 },
    pip: { mode: 'gradient' }, pipArea: { x0: 31, x1: 69, y0: 28, y1: 112, size: 17 },
    aceSize: 42,
    ornate: () => ({ fill: '#0f5b52', line: '#bff5e0', accent: '#0f5b52', size: 52, text: { bg: '#fffaf0', color: '#0f5b52', font: SANS } }),
    court: {
      pal: 'tropical', mode: 'ink', double: true,
      bg: (g, x, y, w, h) => {
        for (const [y0, y1] of [[y, y + h / 2], [y + h, y + h / 2]]) {
          const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#ffcf8a'); gr.addColorStop(0.6, '#ff9a8a'); gr.addColorStop(1, '#c86bb0');
          g.fillStyle = gr; g.fillRect(x, Math.min(y0, y1), w, Math.abs(y1 - y0));
        }
      },
      frame: (g, x, y, w, h) => { g.strokeStyle = '#0f5b52'; g.lineWidth = 0.9; g.beginPath(); rrect(g, x, y, w, h, 3); g.stroke(); },
      divider: lineDivider('#0f5b52', 0.6),
      clipRound: 3,
    },
  },
};

// ---------------------------------------------------------------------------
function drawLargeLayout(g, d, card, k) {
  const col = d.colors[card.suit];
  const lab = RANK_LABEL[card.rank];
  // jumbo top strip: rank left, suit right (readable when fanned in a column)
  g.fillStyle = col; g.font = `800 33px ${SANS}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.save(); g.translate(5, 30); const tw = g.measureText(lab).width; if (tw > 48) g.scale(48 / tw, 1); g.fillText(lab, 0, 0); g.restore();
  drawPip(g, card.suit, 80, 18.5, 26, col, d.pip);
  // small rotated mini-index bottom-right
  g.save(); g.translate(CW, CH); g.rotate(Math.PI);
  g.font = `800 12px ${SANS}`; g.textAlign = 'center'; fitText(g, lab, 8, 13, 11); drawPip(g, card.suit, 8, 19, 7, col, d.pip);
  g.restore();
  g.fillStyle = rgba(col, 0.25); g.fillRect(5, 36, 90, 0.6);
  if (card.rank === 1) {
    if (card.suit === 'S') ornateSpade(g, { fill: col, line: '#e9e4d6', accent: col, cx: 50, cy: 84, size: 46 });
    else drawPip(g, card.suit, 50, 86, 50, col, d.pip);
    return;
  }
  if (card.rank >= 11) { courtPanel(g, d, card, k, { x: 12, y: 40, w: 76, h: 92 }, { pattern: 'auto' }); return; }
  drawPips(g, d, card, col);
}

export function drawFace(g, card, deckId, w, h) {
  const d = DECK_DEFS[deckId] || DECK_DEFS.classic;
  const k = w / CW;
  g.save();
  g.scale(w / CW, h / CH);
  const clip = rrectPath(0, 0, CW, CH, R);
  g.save();
  g.clip(clip);
  d.paper(g, card, d);
  if (d.border) d.border(g, card, d);
  const col = d.colors[card.suit];
  if (d.layout === 'large') drawLargeLayout(g, d, card, k);
  else {
    if (card.rank === 1) { if (d.aceDecor) d.aceDecor(g, card, d); aceDefault(g, d, card, col); }
    else if (card.rank <= 10) drawPips(g, d, card, col);
    else {
      const a = COURT_AREA;
      const cs = d.court;
      g.save();
      if (cs.clipRound) { g.beginPath(); rrect(g, a.x, a.y, a.w, a.h, cs.clipRound); g.clip(); }
      const pat = cs.pattern ? null : 'auto';
      courtPanel(g, d, card, k, a, { pattern: pat, patternMap: cs.pattern });
      g.restore();
    }
    drawIndices(g, d, card, col, w);
  }
  g.restore();
  // card edge
  g.lineWidth = Math.max(0.5, 1 / k); g.strokeStyle = d.edge || '#888'; g.stroke(clip);
  g.restore();
}

export { ornateSpade, isRed };
