// Super Solitaire: where every pile and card goes on the table.
//
// buildView(st, {aspect, glow, dim, hidden}) turns a game state into the
// view model of docs/INTERFACES.md. Units: a card is CARD_W × CARD_H.
// Columns are fanned and squeezed to fit the visible height; the renderer
// then scales the whole table to the canvas.

import { tableau, foundations, pileOf, pilesOf, cellsOf } from '../engine/rules.js';

export const CARD_W = 1;
export const CARD_H = 1.4;
const COL = 1.22; // column pitch
const ROW_GAP = 0.32;
const FAN_DOWN = 0.2; // face-down card offset
const FAN_UP = 0.36; // face-up card offset
const MIN_DOWN = 0.07;
const MIN_UP = 0.17;
const FAN_RIGHT = 0.3;

/** Spread of a down-fanned pile; scaled to `room` when given. */
function fanOffsets(cards, room) {
  const offs = [];
  let total = 0;
  for (let i = 0; i < cards.length - 1; i++) { const o = cards[i].faceUp ? FAN_UP : FAN_DOWN; offs.push(o); total += o; }
  if (room != null && total > room && total > 0) {
    // squeeze face-down cards first, then face-up ones
    const downs = offs.filter((o) => o === FAN_DOWN).length;
    const ups = offs.length - downs;
    let excess = total - room;
    const cutDown = Math.min(excess, downs * (FAN_DOWN - MIN_DOWN));
    excess -= cutDown;
    const cutUp = Math.min(excess, ups * (FAN_UP - MIN_UP));
    for (let i = 0; i < offs.length; i++) {
      if (offs[i] === FAN_DOWN && downs) offs[i] -= cutDown / downs;
      else if (ups) offs[i] -= cutUp / ups;
    }
  }
  return offs;
}

function placeFan(out, p, x, y, dir, room, extra = {}) {
  const cards = p.cards;
  let cx = x;
  let cy = y;
  if (dir === 'down') {
    const offs = fanOffsets(cards, room);
    cards.forEach((c, i) => { out.push({ c, x: cx, y: cy, pile: p.i, index: i }); cy += offs[i] || 0; });
    return { w: CARD_W, h: cy - y + CARD_H };
  }
  if (dir === 'right' || dir === 'left') {
    const n = cards.length;
    let step = FAN_RIGHT;
    if (room != null && n > 1 && (n - 1) * step > room) step = Math.max(0.12, room / (n - 1));
    const s = dir === 'right' ? 1 : -1;
    cards.forEach((c, i) => { out.push({ c, x: cx, y: cy, pile: p.i, index: i }); cx += s * step; });
    const span = Math.max(0, n - 1) * step;
    return { w: CARD_W + span, h: CARD_H, x0: dir === 'left' ? x - span : x };
  }
  if (dir === 'waste') {
    // draw-three waste: the last (up to) three cards fan to the right
    const n = cards.length;
    const show = extra.show || 1;
    cards.forEach((c, i) => {
      const k = i - (n - show);
      out.push({ c, x: x + (k > 0 ? k * FAN_RIGHT : 0), y, pile: p.i, index: i });
    });
    return { w: CARD_W + (show - 1) * FAN_RIGHT, h: CARD_H };
  }
  // squared stack with a hint of thickness
  const thick = extra.thick ?? 0.004;
  cards.forEach((c, i) => {
    const d = Math.min(i, 24) * thick;
    out.push({ c, x: cx - d, y: cy - d, pile: p.i, index: i });
  });
  return { w: CARD_W, h: CARD_H };
}

/**
 * Build the view model.
 * opts: {aspect: canvas width / height, glow: Map(id -> kind), dim: Set(id), hide: Set(id)}
 */
export function buildView(st, opts = {}) {
  const v = st.v;
  const aspect = opts.aspect || 16 / 9;
  const placed = [];
  const slots = [];
  const slot = (p, x, y, w = CARD_W, h = CARD_H, extra = {}) => {
    const s = { id: p.id, pile: p.i, kind: p.kind, x, y, w: CARD_W, h: CARD_H, hit: { x, y, w, h }, ...extra };
    slots.push(s);
    return s;
  };
  const tab = tableau(st);
  const fnd = foundations(st);
  const stock = pileOf(st, 'stock');
  const waste = pileOf(st, 'waste');
  const cells = cellsOf(st);
  const reserve = pileOf(st, 'reserve');
  const fEmpty = v.foundation.build === 'suit-up' ? (st.base === 1 ? 'A' : String(st.base)) : 'none';
  const tEmpty = v.tableau ? (v.options && v.options.includes('empty') ? st.rules.empty : v.tableau.empty) : 'none';
  const stockEmpty = () => (waste && st.redealsLeft > 0 ? 'recycle' : 'none');
  let width = 0;
  let height = 0;
  const wasteShow = waste && st.rules.draw > 1 ? Math.min(3, waste.cards.length) : 1;

  // column-tableau helper: columns starting at (x0, y0), room = available height
  const columns = (piles, x0, y0, viewH) => {
    piles.forEach((p, k) => {
      const x = x0 + k * COL;
      const room = Math.max(0.5, viewH - y0 - CARD_H - 0.1);
      const ext = placeFan(placed, p, x, y0, 'down', room);
      slot(p, x, y0, CARD_W, Math.max(CARD_H, ext.h) + 0.6, { empty: tEmpty });
      height = Math.max(height, y0 + ext.h);
    });
  };
  const viewHFor = (w) => Math.max(w / aspect, w * 0.6);

  switch (v.layout) {
    case 'klondike':
    case 'klondike-nostock':
    case 'spider':
    case 'forty':
    case 'acesup': {
      const nCols = Math.max(tab.length, v.layout === 'acesup' ? 6 : 0, v.layout === 'forty' || v.layout === 'spider' ? fnd.length + 2 : 0);
      width = nCols * COL - (COL - CARD_W);
      const viewH = viewHFor(width);
      const tabX0 = ((nCols - tab.length) * COL) / 2;
      if (stock) { placeFan(placed, stock, 0, 0, 'stack', null, { thick: v.stock.to === 'tableau' ? 0.012 : 0.004 }); slot(stock, 0, 0, CARD_W, CARD_H, { empty: stockEmpty(), count: stock.cards.length }); }
      if (waste) { const e = placeFan(placed, waste, COL, 0, 'waste', null, { show: wasteShow }); slot(waste, COL, 0, e.w, CARD_H, { empty: 'none' }); }
      if (v.layout === 'acesup') {
        const f = fnd[0];
        placeFan(placed, f, (nCols - 1) * COL, 0, 'stack', null, { thick: 0.002 });
        slot(f, (nCols - 1) * COL, 0, CARD_W, CARD_H, { empty: 'none' });
        columns(tab, tabX0, 0, viewH);
        break;
      }
      const fx0 = (nCols - fnd.length) * COL;
      fnd.forEach((f, k) => { placeFan(placed, f, fx0 + k * COL, 0, 'stack', null, { thick: 0.002 }); slot(f, fx0 + k * COL, 0, CARD_W, CARD_H, { empty: v.foundation.build === 'run' ? 'K' : fEmpty }); });
      columns(tab, tabX0, CARD_H + ROW_GAP, viewH);
      break;
    }
    case 'freecell': {
      const top = cells.length + fnd.length;
      if (top > tab.length + 1) {
        // Many cells (Eight Off): cells above the columns, foundations down the right side.
        const nCols = Math.max(tab.length, cells.length);
        const side = nCols * COL + 0.3;
        width = side + CARD_W;
        const viewH = viewHFor(width);
        cells.forEach((c, k) => { placeFan(placed, c, k * COL, 0, 'stack'); slot(c, k * COL, 0, CARD_W, CARD_H, { empty: 'cell' }); });
        const fy = Math.min(CARD_H + 0.12, Math.max(0.6, (viewH - CARD_H) / Math.max(1, fnd.length - 1)));
        fnd.forEach((f, k) => { placeFan(placed, f, side, k * fy, 'stack', null, { thick: 0.002 }); slot(f, side, k * fy, CARD_W, CARD_H, { empty: fEmpty }); });
        height = Math.max(height, (fnd.length - 1) * fy + CARD_H);
        columns(tab, ((nCols - tab.length) * COL) / 2, CARD_H + ROW_GAP, viewH);
        break;
      }
      const nCols = Math.max(tab.length, top + (top > tab.length ? 0.4 : 0));
      width = nCols * COL - (COL - CARD_W);
      const viewH = viewHFor(width);
      cells.forEach((c, k) => { placeFan(placed, c, k * COL, 0, 'stack'); slot(c, k * COL, 0, CARD_W, CARD_H, { empty: 'cell' }); });
      const fx0 = width - (fnd.length * COL - (COL - CARD_W));
      fnd.forEach((f, k) => { placeFan(placed, f, fx0 + k * COL, 0, 'stack', null, { thick: 0.002 }); slot(f, fx0 + k * COL, 0, CARD_W, CARD_H, { empty: fEmpty }); });
      columns(tab, ((nCols - tab.length) * COL) / 2, CARD_H + ROW_GAP, viewH);
      break;
    }
    case 'canfield': {
      const nCols = 6;
      width = nCols * COL - (COL - CARD_W);
      const viewH = viewHFor(width);
      placeFan(placed, stock, 0, 0, 'stack'); slot(stock, 0, 0, CARD_W, CARD_H, { empty: stockEmpty(), count: stock.cards.length });
      const e = placeFan(placed, waste, COL, 0, 'waste', null, { show: wasteShow }); slot(waste, COL, 0, e.w, CARD_H, { empty: 'none' });
      fnd.forEach((f, k) => { placeFan(placed, f, (2 + k) * COL, 0, 'stack', null, { thick: 0.002 }); slot(f, (2 + k) * COL, 0, CARD_W, CARD_H, { empty: fEmpty }); });
      const y1 = CARD_H + ROW_GAP;
      const re = placeFan(placed, reserve, 0, y1, 'down', 0.9);
      slot(reserve, 0, y1, CARD_W, re.h, { empty: 'none', label: 'reserve', count: reserve.cards.length });
      columns(tab, 2 * COL, y1, viewH);
      height = Math.max(height, y1 + re.h);
      break;
    }
    case 'castle': {
      const wing = 5.4;
      const cx = wing + 0.35;
      width = cx * 2 + CARD_W;
      const rowH = CARD_H + 0.22;
      fnd.forEach((f, k) => { placeFan(placed, f, cx, k * rowH, 'stack', null, { thick: 0.002 }); slot(f, cx, k * rowH, CARD_W, CARD_H, { empty: fEmpty }); });
      tab.forEach((p, k) => {
        const left = k < 4;
        const row = k % 4;
        const y = row * rowH;
        const x = left ? cx - COL : cx + COL;
        const e = placeFan(placed, p, x, y, left ? 'left' : 'right', wing - COL - 0.1);
        slot(p, left ? e.x0 : x, y, e.w, CARD_H, { empty: tEmpty, x: x });
        if (left) slots[slots.length - 1].hit = { x: x - (wing - CARD_W), y, w: wing, h: CARD_H };
        else slots[slots.length - 1].hit = { x, y, w: wing, h: CARD_H };
      });
      height = 4 * rowH - 0.22;
      break;
    }
    case 'fans': {
      const per = 6;
      const cellW = CARD_W + 2 * FAN_RIGHT + 0.42;
      width = per * cellW - 0.42;
      const fx0 = (width - (fnd.length * COL - (COL - CARD_W))) / 2;
      fnd.forEach((f, k) => { placeFan(placed, f, fx0 + k * COL, 0, 'stack', null, { thick: 0.002 }); slot(f, fx0 + k * COL, 0, CARD_W, CARD_H, { empty: fEmpty }); });
      tab.forEach((p, k) => {
        const x = (k % per) * cellW;
        const y = CARD_H + ROW_GAP + Math.floor(k / per) * (CARD_H + 0.28);
        const e = placeFan(placed, p, x, y, 'right', cellW - CARD_W - 0.1);
        slot(p, x, y, e.w, CARD_H, { empty: 'none' });
        slots[slots.length - 1].hit = { x, y, w: cellW - 0.2, h: CARD_H };
        height = Math.max(height, y + CARD_H);
      });
      break;
    }
    case 'golf': {
      width = tab.length * COL - (COL - CARD_W);
      const viewH = viewHFor(width);
      columns(tab, 0, 0, Math.max(viewH - CARD_H - 0.6, CARD_H * 2.2));
      const y = height + 0.5;
      const sx = width / 2 - COL * 1.6;
      placeFan(placed, stock, sx, y, 'stack'); slot(stock, sx, y, CARD_W, CARD_H, { empty: 'none', count: stock.cards.length });
      const f = fnd[0];
      const fx = width / 2 + COL * 0.4;
      placeFan(placed, f, fx, y, 'stack', null, { thick: 0.002 }); slot(f, fx, y, CARD_W, CARD_H, { empty: 'none' });
      height = y + CARD_H;
      break;
    }
    case 'peaks':
    case 'pyramid': {
      const pyr = v.layout === 'pyramid';
      const sx = pyr ? 1.12 : 1.06;
      const sy = pyr ? CARD_H * 0.5 : CARD_H * 0.52;
      let maxX = 0;
      tab.forEach((p, k) => {
        const pos = st.peaks.pos[k];
        const x = pos.x * sx;
        const y = pos.row * sy;
        maxX = Math.max(maxX, x + CARD_W);
        if (p.cards.length) placed.push({ c: p.cards[0], x, y, pile: p.i, index: 0 });
        slot(p, x, y, CARD_W, CARD_H, { empty: 'none', peak: true });
        height = Math.max(height, y + CARD_H);
      });
      width = Math.max(maxX, 6 * COL);
      const off = (width - maxX) / 2;
      if (off > 0) {
        for (const pc of placed) pc.x += off;
        for (const s of slots) { s.x += off; s.hit.x += off; }
      }
      const y = height + 0.5;
      const f = fnd[0];
      if (pyr) {
        placeFan(placed, stock, width / 2 - COL * 2, y, 'stack'); slot(stock, width / 2 - COL * 2, y, CARD_W, CARD_H, { empty: stockEmpty(), count: stock.cards.length });
        placeFan(placed, waste, width / 2 - COL, y, 'stack'); slot(waste, width / 2 - COL, y, CARD_W, CARD_H, { empty: 'none' });
        placeFan(placed, f, width / 2 + COL, y, 'stack', null, { thick: 0.002 }); slot(f, width / 2 + COL, y, CARD_W, CARD_H, { empty: 'K' });
      } else {
        placeFan(placed, stock, width / 2 - COL * 1.6, y, 'stack'); slot(stock, width / 2 - COL * 1.6, y, CARD_W, CARD_H, { empty: 'none', count: stock.cards.length });
        placeFan(placed, f, width / 2 + COL * 0.4, y, 'stack', null, { thick: 0.002 }); slot(f, width / 2 + COL * 0.4, y, CARD_W, CARD_H, { empty: 'none' });
      }
      height = y + CARD_H;
      break;
    }
    default:
      throw new Error('unknown layout ' + v.layout);
  }

  // z order: piles in order, cards within piles bottom to top; peaks by row
  const glow = opts.glow || new Map();
  const dim = opts.dim || new Set();
  let z = 0;
  const cards = placed.map((pc) => {
    const peakRow = st.peaks && st.piles[pc.pile].kind === 'tableau' ? st.peaks.pos[pc.pile - tab[0].i].row : 0;
    return {
      id: pc.c.id, suit: pc.c.suit, rank: pc.c.rank, faceUp: pc.c.faceUp,
      x: pc.x, y: pc.y, z: peakRow * 100 + z++, pile: pc.pile, index: pc.index,
      glow: glow.get(pc.c.id), dim: dim.has(pc.c.id),
    };
  });
  cards.sort((a, b) => a.z - b.z);
  cards.forEach((c, i) => { c.z = i; });
  height = Math.max(height, CARD_H);
  // column games keep a constant scale while columns grow: reserve the view height
  const growing = ['klondike', 'klondike-nostock', 'spider', 'forty', 'acesup', 'freecell', 'canfield'].includes(v.layout);
  return { width, height: growing ? Math.max(height, viewHFor(width)) : height, slots, cards };
}

/** The top-most card at table point (x, y): {pile, index} or null. */
export function hitCard(vm, x, y) {
  for (let i = vm.cards.length - 1; i >= 0; i--) {
    const c = vm.cards[i];
    if (x >= c.x && x <= c.x + CARD_W && y >= c.y && y <= c.y + CARD_H) return c;
  }
  return null;
}

/** The pile slot whose drop area contains (x, y), or the nearest one within reach. */
export function hitSlot(vm, x, y, reach = 0.6) {
  let best = null;
  let bestD = Infinity;
  for (const s of vm.slots) {
    const h = s.hit;
    const dx = Math.max(h.x - x, 0, x - (h.x + h.w));
    const dy = Math.max(h.y - y, 0, y - (h.y + h.h));
    const d = Math.hypot(dx, dy);
    if (d < bestD) { bestD = d; best = s; }
  }
  return bestD <= reach ? best : null;
}

export { pilesOf };
