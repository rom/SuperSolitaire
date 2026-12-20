// Cinematics: real playing cards (from the card-art module) as sprites.
import { faceCanvas, backCanvas } from '../../render/cardart.js';
import { TAU, rng } from './fx.js';

export const SUITS = ['S', 'H', 'D', 'C'];
export const RATIO = 1.4;

/** A full 52-card deck, optionally shuffled with a seed. */
export function deck52(seed) {
  const out = [];
  for (const suit of SUITS) for (let rank = 1; rank <= 13; rank++) out.push({ suit, rank });
  if (seed != null) {
    const r = rng(seed);
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
  }
  return out;
}

export const isRed = (c) => c && (c.suit === 'H' || c.suit === 'D');

/**
 * Sprite helper bound to the player's deck and back.
 * draw(g, card|null, x, y, w, o) — centred at (x, y), width w.
 *   o.rot    rotation (radians)
 *   o.flip   0 = face up, 1 = face down; values in between turn the card over
 *   o.alpha, o.shadow (0..1), o.skew (fake 3D tilt: vertical squash 0..1)
 *   o.glow   colour of a halo behind the card
 */
export class CardSprites {
  constructor(deck = 'classic', back, dpr = 1) {
    this.deck = deck;
    this.back = back;
    this.dpr = dpr;
  }

  img(card, w, faceDown) {
    const px = Math.max(24, Math.min(512, w * this.dpr));
    return faceDown || !card ? backCanvas(this.back, px) : faceCanvas(card, this.deck, px);
  }

  draw(g, card, x, y, w, o = {}) {
    const h = w * RATIO;
    let flip = o.flip ?? (card ? 0 : 1);
    flip = ((flip % 2) + 2) % 2; // 0..2
    const sx = Math.cos(flip * Math.PI);
    const down = sx < 0;
    const ax = Math.max(0.02, Math.abs(sx));
    const a = o.alpha ?? 1;
    if (a <= 0.003) return;
    g.save();
    g.translate(x, y);
    if (o.rot) g.rotate(o.rot);
    g.globalAlpha = a;
    const sy = 1 - (o.skew || 0);
    if (o.glow) {
      g.shadowColor = o.glow;
      g.shadowBlur = w * 0.35;
    } else if (o.shadow !== 0) {
      g.shadowColor = `rgba(0,0,0,${0.35 * (o.shadow ?? 1)})`;
      g.shadowBlur = w * 0.08;
      g.shadowOffsetY = w * 0.04 * (o.shadow ?? 1);
    }
    g.scale(ax, sy);
    g.drawImage(this.img(card, w, down), -w / 2, -h / 2, w, h);
    g.restore();
  }
}

/** Fan positions: n cards spread over an arc. */
export function fanLayout(n, cx, cy, radius, spread) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0 : i / (n - 1) - 0.5;
    const a = k * spread;
    out.push({ x: cx + Math.sin(a) * radius, y: cy - Math.cos(a) * radius + radius, rot: a });
  }
  return out;
}

export { TAU };
