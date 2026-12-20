// Super Solitaire card art: procedural card faces, backs and table felts.
// Everything is drawn with Canvas 2D at runtime; no image files.
//
// API (see docs/INTERFACES.md, "Card art"):
//   DECKS, BACKS, FELTS
//   drawCardFace(ctx, card, deckId, w, h) / drawCardBack(ctx, backId, w, h)
//   faceCanvas(card, deckId, pxWidth) / backCanvas(backId, pxWidth) / feltCanvas(feltId, w, h)
//   cardThumb(deckId, card?) / backThumb(backId) / feltThumb(feltId)
//   SUIT_PATHS, drawSuit(ctx, suit, x, y, size, color)
//   clearCardArtCache()
import { DECK_DEFS, drawFace } from './cardart/decks.js';
import { BACK_LIST, drawBack } from './cardart/backs.js';
import { FELT_LIST, makeFeltTile } from './cardart/felts.js';
import { makeCanvas } from './cardart/util.js';

export { SUIT_PATHS, drawSuit } from './cardart/suits.js';

export const CARD_RATIO = 1.4;

export const DECKS = Object.entries(DECK_DEFS).map(([id, d]) => ({ id, name: d.name }));
export const BACKS = BACK_LIST.map(([id, en, sv]) => ({ id, name: { en, sv } }));
export const FELTS = FELT_LIST.map(({ id, name, color }) => ({ id, name, color }));

export const DEFAULT_DECK = 'classic';
export const DEFAULT_BACK = 'classic-blue';
export const DEFAULT_FELT = 'green';

// ---------------------------------------------------------------------------
// LRU cache of rendered canvases.
const MAX_ENTRIES = 640;
const cache = new Map();
function cached(key, make) {
  let c = cache.get(key);
  if (c) { cache.delete(key); cache.set(key, c); return c; }
  c = make();
  cache.set(key, c);
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value);
  return c;
}
export function clearCardArtCache() { cache.clear(); }

/** Round a pixel width up to a multiple of 8 (bounded) to keep the cache small. */
function stepW(px) {
  const w = Math.ceil((Number(px) || 64) / 8) * 8;
  return Math.max(16, Math.min(1024, w));
}

const deckId = (id) => (DECK_DEFS[id] ? id : DEFAULT_DECK);
const backId = (id) => (BACK_LIST.some((b) => b[0] === id) ? id : DEFAULT_BACK);
const feltId = (id) => (FELT_LIST.some((f) => f.id === id) ? id : DEFAULT_FELT);

export function drawCardFace(ctx, card, deck, w, h) {
  drawFace(ctx, card, deckId(deck), w, h ?? w * CARD_RATIO);
}

export function drawCardBack(ctx, back, w, h) {
  drawBack(ctx, backId(back), w, h ?? w * CARD_RATIO);
}

export function faceCanvas(card, deck, pxWidth) {
  const w = stepW(pxWidth), h = Math.round(w * CARD_RATIO), d = deckId(deck);
  return cached(`f|${d}|${card.suit}${card.rank}|${w}`, () => {
    const c = makeCanvas(w, h);
    drawFace(c.getContext('2d'), card, d, w, h);
    return c;
  });
}

export function backCanvas(back, pxWidth) {
  const w = stepW(pxWidth), h = Math.round(w * CARD_RATIO), b = backId(back);
  return cached(`b|${b}|${w}`, () => {
    const c = makeCanvas(w, h);
    drawBack(c.getContext('2d'), b, w, h);
    return c;
  });
}

/**
 * Tileable felt texture. The base tile is square (128..512 px); a canvas of any
 * other requested size is filled by repeating it, so it tiles whenever w and h
 * are multiples of the tile size (use createPattern on the returned canvas).
 */
export function feltCanvas(felt, w = 256, h = w) {
  const f = feltId(felt);
  const want = Math.max(w | 0, h | 0, 1);
  let T = 128; while (T < want && T < 512) T *= 2;
  const tile = cached(`t|${f}|${T}`, () => makeFeltTile(f, T));
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  if (w === T && h === T) return tile;
  return cached(`tf|${f}|${w}x${h}`, () => {
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');
    g.fillStyle = g.createPattern(tile, 'repeat');
    g.fillRect(0, 0, w, h);
    return c;
  });
}

// ---------------------------------------------------------------------------
// Thumbnails for the settings screen.
const SHOW = [{ suit: 'C', rank: 7 }, { suit: 'D', rank: 12 }, { suit: 'S', rank: 1 }, { suit: 'H', rank: 13 }];

/** A small fanned preview of a deck (ace, king, queen, seven) — or one card. */
export function cardThumb(deck, card, pxWidth = 64) {
  const d = deckId(deck);
  if (card) return faceCanvas(card, d, pxWidth);
  return cached(`th|${d}|${pxWidth}`, () => {
    const cw = stepW(pxWidth), ch = Math.round(cw * CARD_RATIO);
    const W = Math.round(cw * 2.3), H = Math.round(ch * 1.18);
    const c = makeCanvas(W, H); const g = c.getContext('2d');
    SHOW.forEach((cd, i) => {
      g.save();
      g.translate(W / 2, H * 0.98);
      g.rotate((i - 1.5) * 0.2);
      g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = cw * 0.06; g.shadowOffsetY = cw * 0.02;
      g.drawImage(faceCanvas(cd, d, cw), -cw / 2, -ch * 1.02, cw, ch);
      g.restore();
    });
    return c;
  });
}

export function backThumb(back, pxWidth = 64) { return backCanvas(back, pxWidth); }

export function feltThumb(felt, px = 96) {
  const f = feltId(felt);
  return cached(`ft|${f}|${px}`, () => {
    const c = makeCanvas(px, px); const g = c.getContext('2d');
    g.drawImage(feltCanvas(f, 256, 256), 0, 0, 256, 256, 0, 0, px * 2, px * 2);
    const v = g.createRadialGradient(px / 2, px / 2, px * 0.2, px / 2, px / 2, px * 0.75);
    v.addColorStop(0, 'rgba(255,255,255,0.08)'); v.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = v; g.fillRect(0, 0, px, px);
    return c;
  });
}
