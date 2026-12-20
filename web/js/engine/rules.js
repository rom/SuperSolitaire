// Super Solitaire: a generic, data-driven solitaire engine.
//
// A game state holds an array of piles. Moves are plain objects:
//   {from, index, to}   move the cards from[index..] onto pile `to`
//   {stock: true}       turn / deal from the stock (or recycle the waste)
//   {reshuffle: true}   gather and redeal the tableau (La Belle Lucie)
// apply() validates, mutates the state, pushes an undo snapshot and returns
// a list of events the UI uses for animation, sound and scoring popups.
//
// The engine has no DOM dependencies and runs in Node (see rules.test.mjs).

import { variantById, defaultRules } from './variants.js';

export const SUITS = ['S', 'H', 'D', 'C'];
export const isRed = (c) => c.suit === 'H' || c.suit === 'D';
export const RANK_NAMES = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const cardLabel = (c) => RANK_NAMES[c.rank] + ({ S: '♠', H: '♥', D: '♦', C: '♣' })[c.suit];

// ---------------------------------------------------------------- random
export function makeRng(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** The cards of the game: `decks` decks, restricted to `suits` suits (Spider). */
export function makeCards(decks, suits = 4) {
  const use = suits === 1 ? ['S'] : suits === 2 ? ['S', 'H'] : SUITS;
  const copies = (decks * 4) / use.length;
  const out = [];
  for (let k = 0; k < copies; k++) {
    for (const s of use) for (let r = 1; r <= 13; r++) out.push({ id: k ? `${s}${r}_${k}` : `${s}${r}`, suit: s, rank: r, faceUp: false });
  }
  return out;
}

// ---------------------------------------------------------------- peaks
// Layout positions (in card widths / heights) and the cover graph of the
// TriPeaks and Pyramid tableaus. cover[i] lists the positions on top of i.
export function peaksLayout(kind) {
  const pos = [];
  const cover = [];
  if (kind === 'pyramid') {
    const idx = (r, c) => (r * (r + 1)) / 2 + c;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c <= r; c++) {
        pos.push({ x: c - r / 2 + 3, y: r * 0.5, row: r });
        cover.push(r < 6 ? [idx(r + 1, c), idx(r + 1, c + 1)] : []);
      }
    }
    return { pos, cover };
  }
  // tripeaks: 3 + 6 + 9 + 10
  const base = { 0: 0, 1: 3, 2: 9, 3: 18 };
  for (let p = 0; p < 3; p++) { pos.push({ x: 3 * p + 1.5, y: 0, row: 0 }); cover.push([base[1] + 2 * p, base[1] + 2 * p + 1]); }
  for (let p = 0; p < 3; p++) for (let q = 0; q < 2; q++) { pos.push({ x: 3 * p + q + 1, y: 0.5, row: 1 }); cover.push([base[2] + 3 * p + q, base[2] + 3 * p + q + 1]); }
  for (let k = 0; k < 9; k++) { pos.push({ x: k + 0.5, y: 1, row: 2 }); cover.push([base[3] + k, base[3] + k + 1]); }
  for (let k = 0; k < 10; k++) { pos.push({ x: k, y: 1.5, row: 3 }); cover.push([]); }
  return { pos, cover };
}

// ---------------------------------------------------------------- new game
/**
 * Start a game. rulesIn overrides the variant's default rules.
 * Returns the state object; it is plain data plus a reference to the variant.
 */
export function newGame(variantId, rulesIn = {}, seed = (Math.random() * 2 ** 31) >>> 0) {
  const v = variantById(variantId);
  const rules = { ...defaultRules(v), ...rulesIn };
  const rng = makeRng(seed);
  let deck = shuffle(makeCards(v.decks, v.suits ? rules.suits : 4), rng);
  const st = {
    variant: v.id, v, rules, seed,
    piles: [], moves: 0, score: 0, history: [], won: false,
    redealsLeft: rules.redeals, reshufflesLeft: v.reshuffles || 0,
    base: 1, chain: 0, bestChain: 0, runs: 0, total: deck.length,
    stats: { undos: 0, hints: 0, recycles: 0, toFoundation: 0, flips: 0 },
    peaks: null,
  };
  const add = (kind, n, label) => {
    for (let i = 0; i < n; i++) st.piles.push({ i: st.piles.length, kind, id: kind[0] + i, cards: [], label });
  };
  if (v.stock) { add('stock', 1); if (v.stock.to === 'waste') add('waste', 1); }
  if (v.reserve) add('reserve', v.reserve.count);
  const cells = v.cells ? rules.cells : 0;
  add('cell', cells);
  add('foundation', v.foundation.count);
  if (v.peaks) {
    st.peaks = peaksLayout(v.peaks);
    add('tableau', st.peaks.pos.length);
  } else add('tableau', v.tableau.count);

  const f = foundations(st);
  // aces straight to the foundations
  if (v.foundation.acesFirst) {
    let k = 0;
    deck = deck.filter((c) => { if (c.rank === 1) { c.faceUp = true; f[k++].cards.push(c); return false; } return true; });
  }
  const take = (faceUp) => { const c = deck.pop(); c.faceUp = faceUp; return c; };
  // tableau
  const tab = tableau(st);
  if (v.peaks) {
    for (let i = 0; i < tab.length; i++) tab[i].cards.push(take(v.peaks === 'pyramid' || st.peaks.cover[i].length === 0));
  } else {
    const deal = v.tableau.deal;
    const down = v.tableau.down;
    // deal row by row like a real dealer
    const maxRows = Math.max(...deal);
    for (let r = 0; r < maxRows; r++) {
      for (let p = 0; p < tab.length; p++) {
        if (r >= deal[p]) continue;
        let up;
        if (v.tableau.faceUp === 'all') up = true;
        else if (down) up = r >= down[p];
        else up = r === deal[p] - 1;
        tab[p].cards.push(take(up));
      }
    }
  }
  // free cells pre-filled (Eight Off, Seahaven)
  if (v.cellDeal) for (let i = 0; i < v.cellDeal; i++) cellsOf(st)[i].cards.push(take(true));
  // reserve (Canfield)
  if (v.reserve) {
    const r = st.piles.find((p) => p.kind === 'reserve');
    for (let i = 0; i < v.reserve.deal; i++) r.cards.push(take(false));
    r.cards[r.cards.length - 1].faceUp = true;
  }
  // first foundation card sets the base (Canfield)
  if (v.foundation.base === 'first') { const c = take(true); st.base = c.rank; f[0].cards.push(c); }
  // the rest is the stock
  const stock = pileOf(st, 'stock');
  if (stock) while (deck.length) stock.cards.push(take(false));
  // golf / tripeaks: the first stock card starts the discard pile
  if (v.foundation.base === 'stock') { const c = stock.cards.pop(); c.faceUp = true; f[0].cards.push(c); }

  if (rules.scoring === 'vegas' || rules.scoring === 'vegas-cumulative') st.score = -52;
  if (v.scoring === 'spider' && rules.scoring !== 'none') st.score = 500;
  return st;
}

// ---------------------------------------------------------------- helpers
export const pileOf = (st, kind) => st.piles.find((p) => p.kind === kind) || null;
export const pilesOf = (st, kind) => st.piles.filter((p) => p.kind === kind);
export const foundations = (st) => pilesOf(st, 'foundation');
export const tableau = (st) => pilesOf(st, 'tableau');
export const cellsOf = (st) => pilesOf(st, 'cell');
export const top = (p) => p.cards[p.cards.length - 1];

const rankDown = (lo, hi, wrap) => hi.rank === lo.rank - 1 || (wrap && lo.rank === 1 && hi.rank === 13);
const rankUp = (lo, hi, wrap) => hi.rank === lo.rank + 1 || (wrap && lo.rank === 13 && hi.rank === 1);

/** May `card` be placed on `under` with the building rule `build`? */
export function canBuild(under, card, build, wrap = false) {
  switch (build) {
    case 'alt-down': return rankDown(under, card, wrap) && isRed(under) !== isRed(card);
    case 'suit-down': return rankDown(under, card, wrap) && under.suit === card.suit;
    case 'any-down': return rankDown(under, card, wrap);
    case 'color-down': return rankDown(under, card, wrap) && isRed(under) === isRed(card);
    case 'notsuit-down': return rankDown(under, card, wrap) && under.suit !== card.suit;
    case 'suit-updown': return under.suit === card.suit && (rankDown(under, card, wrap) || rankUp(under, card, wrap));
    default: return false;
  }
}

/** True if cards[i..] form an ordered run under `rule`. */
export function isRun(cards, i, rule, wrap = false) {
  for (let k = i; k < cards.length; k++) {
    if (!cards[k].faceUp) return false;
    if (k > i && !canBuild(cards[k - 1], cards[k], rule, wrap)) return false;
  }
  return true;
}

function tabRules(st) {
  const v = st.v;
  const t = v.tableau || { build: 'none', move: 'one', empty: 'none' };
  let move = t.move;
  if (v.options && v.options.includes('forty') && st.rules.forty) move = 'seq';
  return { build: t.build, seq: t.seq || t.build, move, empty: v.options && v.options.includes('empty') ? st.rules.empty : t.empty, wrap: !!t.wrap };
}

/** Is tableau position i of a peaks layout free (nothing on top)? */
export function uncovered(st, i) {
  const tab = tableau(st);
  return st.peaks.cover[i].every((j) => tab[j].cards.length === 0);
}

const aceHighRank = (st, c) => (st.v.aceHigh && c.rank === 1 ? 14 : c.rank);

// ---------------------------------------------------------------- legality
/** Can the player pick up pile[index..]? */
export function canPick(st, pi, index) {
  const p = st.piles[pi];
  if (!p || index < 0 || index >= p.cards.length) return false;
  const c = p.cards[index];
  if (!c.faceUp) return false;
  const last = index === p.cards.length - 1;
  switch (p.kind) {
    case 'stock': return false;
    case 'waste': case 'cell': case 'reserve': return last;
    case 'foundation': {
      const b = st.v.foundation.build;
      return last && b === 'suit-up' && st.rules.takeBack && !st.v.foundation.acesFirst && st.v.tableau && st.v.tableau.build !== 'none';
    }
    case 'tableau': {
      if (st.peaks) return last && uncovered(st, pi - tableau(st)[0].i);
      const tr = tabRules(st);
      if (tr.move === 'one') return last;
      if (tr.move === 'any') return true;
      return isRun(p.cards, index, tr.seq, tr.wrap);
    }
    default: return false;
  }
}

/** Largest run that may be moved at once in FreeCell style games. */
export function superMoveLimit(st, toEmpty) {
  const freeCells = cellsOf(st).filter((c) => !c.cards.length).length;
  let empty = tableau(st).filter((t) => !t.cards.length).length;
  if (toEmpty) empty--;
  return (freeCells + 1) * 2 ** Math.max(0, empty);
}

function pairTarget(st, pi) {
  // a pile whose top card is available for a Pyramid pair
  const p = st.piles[pi];
  if (!p || !p.cards.length) return false;
  if (p.kind === 'waste') return true;
  if (p.kind === 'tableau' && st.peaks) return uncovered(st, pi - tableau(st)[0].i);
  return false;
}

/** Can pile[from][index..] be dropped on pile `to`? */
export function canDrop(st, from, index, to, picked = false) {
  if (from === to) return false;
  if (!picked && !canPick(st, from, index)) return false;
  const src = st.piles[from];
  const dst = st.piles[to];
  const moving = src.cards.slice(index);
  const n = moving.length;
  const c = moving[0];
  const fd = st.v.foundation;
  // Pyramid: pairs and lone kings
  if (fd.build === 'pairs13') {
    if (n !== 1) return false;
    if (dst.kind === 'foundation') return c.rank === 13;
    if (!pairTarget(st, to)) return false;
    return c.rank + top(dst).rank === 13;
  }
  switch (dst.kind) {
    case 'foundation': {
      if (fd.build === 'run') return false; // runs move by themselves
      if (n !== 1) return false;
      const t = top(dst);
      if (fd.build === 'updown') {
        if (!t) return false;
        const d = Math.abs(t.rank - c.rank);
        return d === 1 || (st.rules.wrap && d === 12);
      }
      if (fd.build === 'acesup') {
        if (src.kind !== 'tableau') return false;
        const r = aceHighRank(st, c);
        return tableau(st).some((p) => p !== src && p.cards.length && top(p).suit === c.suit && aceHighRank(st, top(p)) > r);
      }
      // suit-up
      if (!t) return c.rank === st.base;
      return t.suit === c.suit && rankUp(t, c, !!fd.wrap);
    }
    case 'cell':
      return n === 1 && dst.cards.length === 0;
    case 'tableau': {
      if (st.peaks) return false;
      const tr = tabRules(st);
      if (tr.move === 'one' && n !== 1) return false;
      if (!dst.cards.length) {
        if (tr.empty === 'none') return false;
        if (tr.empty === 'K' && c.rank !== 13) return false;
        if (tr.empty === 'reserve' && pileOf(st, 'reserve') && pileOf(st, 'reserve').cards.length) return false;
        if (tr.move === 'supermove' && n > superMoveLimit(st, true)) return false;
        return true;
      }
      const t = top(dst);
      if (!t.faceUp || !canBuild(t, c, tr.build, tr.wrap)) return false;
      if (tr.move === 'supermove' && n > superMoveLimit(st, false)) return false;
      return true;
    }
    default:
      return false;
  }
}

export function canDeal(st) {
  const v = st.v;
  const stock = pileOf(st, 'stock');
  if (!stock) return false;
  if (stock.cards.length) {
    if (v.stock.to === 'tableau' && v.stock.needFull && !st.rules.spiderEmpty) return tableau(st).every((t) => t.cards.length);
    return true;
  }
  const waste = pileOf(st, 'waste');
  return !!(waste && waste.cards.length && st.redealsLeft > 0);
}

// ---------------------------------------------------------------- undo
function snapshot(st) {
  return {
    piles: st.piles.map((p) => p.cards.map((c) => c.id + (c.faceUp ? '+' : '-'))),
    score: st.score, redealsLeft: st.redealsLeft, reshufflesLeft: st.reshufflesLeft,
    chain: st.chain, runs: st.runs, moves: st.moves, stats: { ...st.stats },
  };
}

function cardIndex(st) {
  if (!st._cards) {
    st._cards = new Map();
    for (const p of st.piles) for (const c of p.cards) st._cards.set(c.id, c);
  }
  return st._cards;
}

function restore(st, s) {
  const all = cardIndex(st);
  st.piles.forEach((p, i) => {
    p.cards = s.piles[i].map((k) => { const c = all.get(k.slice(0, -1)); c.faceUp = k.endsWith('+'); return c; });
  });
  Object.assign(st, { score: s.score, redealsLeft: s.redealsLeft, reshufflesLeft: s.reshufflesLeft, chain: s.chain, runs: s.runs, moves: s.moves });
  st.stats = { ...s.stats, undos: st.stats.undos };
  st.won = false;
}

export const canUndo = (st) => st.history.length > 0;

export function undo(st) {
  if (!st.history.length) return false;
  cardIndex(st);
  const undos = st.stats.undos;
  restore(st, st.history.pop());
  st.stats.undos = undos + 1;
  return true;
}

// ---------------------------------------------------------------- scoring
function addScore(st, pts) {
  if (st.rules.scoring === 'none') return 0;
  st.score += pts;
  if (st.rules.scoring === 'standard' && st.v.scoring !== 'spider' && st.score < 0) st.score = 0;
  return pts;
}

function scoreMove(st, src, dst, n) {
  const sc = st.rules.scoring;
  if (sc === 'none') return 0;
  const vegas = sc === 'vegas' || sc === 'vegas-cumulative';
  if (st.v.scoring === 'spider') return addScore(st, -1);
  const fb = st.v.foundation.build;
  if (fb === 'updown') {
    st.chain++;
    st.bestChain = Math.max(st.bestChain, st.chain);
    return addScore(st, (vegas ? 5 : 10) * st.chain);
  }
  if (fb === 'pairs13') return addScore(st, vegas ? 5 * n : 10 * n);
  if (fb === 'acesup') return addScore(st, vegas ? 5 : 10);
  if (dst.kind === 'foundation') return addScore(st, vegas ? 5 : 10);
  if (vegas) return src.kind === 'foundation' ? addScore(st, -5) : 0;
  if (src.kind === 'foundation') return addScore(st, -15);
  if (src.kind === 'waste' && dst.kind === 'tableau') return addScore(st, 5);
  return 0;
}

// ---------------------------------------------------------------- applying
/**
 * Apply a move. Returns an array of events, or null if the move is illegal.
 * Events: {type:'move', ids, from, to} {type:'flip', id} {type:'deal', ids}
 *         {type:'recycle', ids} {type:'run', ids, to} {type:'pair', ids}
 *         {type:'score', pts} {type:'fill', id, to} {type:'reshuffle'} {type:'win'}
 */
export function apply(st, m) {
  if (st.won) return null;
  if (m.stock) return dealStock(st);
  if (m.reshuffle) return reshuffle(st);
  if (!canDrop(st, m.from, m.index, m.to)) return null;
  st.history.push(snapshot(st));
  const src = st.piles[m.from];
  const dst = st.piles[m.to];
  const moving = src.cards.splice(m.index);
  const ev = [];
  st.moves++;
  if (st.v.foundation.build === 'pairs13' && dst.kind !== 'foundation') {
    // pair two cards onto the discard pile
    const other = dst.cards.pop();
    const f = foundations(st)[0];
    f.cards.push(other, ...moving);
    ev.push({ type: 'pair', ids: [other.id, moving[0].id], to: f.i });
    const pts = scoreMove(st, src, f, 2);
    if (pts) ev.push({ type: 'score', pts });
  } else {
    dst.cards.push(...moving);
    ev.push({ type: 'move', ids: moving.map((c) => c.id), from: src.i, to: dst.i });
    if (dst.kind === 'foundation') st.stats.toFoundation += moving.length;
    const pts = scoreMove(st, src, dst, moving.length);
    if (pts) ev.push({ type: 'score', pts });
  }
  settle(st, ev);
  return ev;
}

/** Turn over exposed cards, refill from the reserve, clear spider runs, check for a win. */
function settle(st, ev) {
  const v = st.v;
  const tab = tableau(st);
  if (st.peaks) {
    tab.forEach((p, i) => {
      const c = p.cards[0];
      if (c && !c.faceUp && uncovered(st, i)) { c.faceUp = true; ev.push({ type: 'flip', id: c.id }); }
    });
  } else {
    for (const p of tab) {
      const t = top(p);
      if (t && !t.faceUp) {
        t.faceUp = true;
        st.stats.flips++;
        ev.push({ type: 'flip', id: t.id });
        if (st.rules.scoring === 'standard' && v.scoring !== 'spider') { addScore(st, 5); ev.push({ type: 'score', pts: 5 }); }
      }
    }
  }
  // Canfield: empty columns are refilled from the reserve
  const reserve = pileOf(st, 'reserve');
  if (reserve && v.tableau && v.tableau.empty === 'reserve') {
    for (const p of tab) {
      if (!p.cards.length && reserve.cards.length) {
        const c = reserve.cards.pop();
        c.faceUp = true;
        p.cards.push(c);
        ev.push({ type: 'fill', id: c.id, to: p.i });
      }
    }
  }
  if (reserve && reserve.cards.length && !top(reserve).faceUp) { top(reserve).faceUp = true; ev.push({ type: 'flip', id: top(reserve).id }); }
  // Spider / Scorpion: complete K..A runs leave the table
  if (v.foundation.build === 'run') {
    for (const p of tab) {
      const n = p.cards.length;
      if (n < 13) continue;
      const i = n - 13;
      if (p.cards[i].rank === 13 && isRun(p.cards, i, 'suit-down')) {
        const f = foundations(st).find((x) => !x.cards.length);
        if (!f) continue;
        const run = p.cards.splice(i);
        f.cards.push(...run);
        st.runs++;
        ev.push({ type: 'run', ids: run.map((c) => c.id), from: p.i, to: f.i });
        if (st.rules.scoring !== 'none') { addScore(st, 100); ev.push({ type: 'score', pts: 100 }); }
        const t = top(p);
        if (t && !t.faceUp) { t.faceUp = true; ev.push({ type: 'flip', id: t.id }); }
      }
    }
  }
  if (isWon(st)) { st.won = true; ev.push({ type: 'win' }); }
}

function dealStock(st) {
  if (!canDeal(st)) return null;
  const v = st.v;
  const stock = pileOf(st, 'stock');
  const ev = [];
  st.history.push(snapshot(st));
  st.moves++;
  if (stock.cards.length) {
    if (v.stock.to === 'waste') {
      const waste = pileOf(st, 'waste');
      const n = Math.min(st.rules.draw, stock.cards.length);
      const ids = [];
      for (let i = 0; i < n; i++) { const c = stock.cards.pop(); c.faceUp = true; waste.cards.push(c); ids.push(c.id); }
      ev.push({ type: 'deal', ids, to: waste.i });
    } else if (v.stock.to === 'foundation') {
      const f = foundations(st)[0];
      const c = stock.cards.pop();
      c.faceUp = true;
      f.cards.push(c);
      st.chain = 0;
      ev.push({ type: 'deal', ids: [c.id], to: f.i });
    } else {
      // to the tableau, one card per column (Spider, Scorpion, Aces Up)
      let tab = tableau(st);
      if (v.stock.first) tab = tab.slice(0, v.stock.first);
      const ids = [];
      for (const p of tab) {
        if (!stock.cards.length) break;
        const c = stock.cards.pop();
        c.faceUp = true;
        p.cards.push(c);
        ids.push(c.id);
      }
      ev.push({ type: 'deal', ids, to: -1 });
      if (v.scoring === 'spider') addScore(st, -1);
    }
  } else {
    // recycle the waste
    const waste = pileOf(st, 'waste');
    const ids = [];
    while (waste.cards.length) { const c = waste.cards.pop(); c.faceUp = false; stock.cards.push(c); ids.push(c.id); }
    st.redealsLeft--;
    st.stats.recycles++;
    ev.push({ type: 'recycle', ids, to: stock.i });
    if (st.rules.scoring === 'standard' && st.rules.redeals === Infinity) {
      const pts = addScore(st, st.rules.draw === 1 ? -100 : -20);
      if (pts) ev.push({ type: 'score', pts });
    }
  }
  settle(st, ev);
  return ev;
}

export const canReshuffle = (st) => st.reshufflesLeft > 0 && !st.won;

function reshuffle(st) {
  if (!canReshuffle(st)) return null;
  st.history.push(snapshot(st));
  const tab = tableau(st);
  const cards = [];
  for (const p of tab) cards.push(...p.cards.splice(0));
  shuffle(cards, makeRng(st.seed + st.moves * 7919 + st.reshufflesLeft));
  let k = 0;
  for (const p of tab) for (let i = 0; i < 3 && k < cards.length; i++) p.cards.push(cards[k++]);
  st.reshufflesLeft--;
  st.moves++;
  return [{ type: 'reshuffle', ids: cards.map((c) => c.id) }];
}

// ---------------------------------------------------------------- state checks
export function isWon(st) {
  const w = st.v.winWhen;
  if (w === 'tableauEmpty') return tableau(st).every((p) => !p.cards.length);
  if (w === 'acesup') {
    const stock = pileOf(st, 'stock');
    return !stock.cards.length && foundations(st)[0].cards.length === st.total - 4;
  }
  return foundations(st).reduce((n, f) => n + f.cards.length, 0) === st.total;
}

/** Every legal card move (not stock turns), in a stable order. */
export function legalMoves(st) {
  const out = [];
  st.piles.forEach((p, from) => {
    for (let index = 0; index < p.cards.length; index++) {
      if (!canPick(st, from, index)) continue;
      for (let to = 0; to < st.piles.length; to++) if (canDrop(st, from, index, to, true)) out.push({ from, index, to });
    }
  });
  return out;
}

/** True when nothing at all can be done any more. */
export function isStuck(st) {
  if (st.won) return false;
  if (canDeal(st) || canReshuffle(st)) return false;
  return legalMoves(st).length === 0;
}

/** Cards in play that are face up, i.e. the game could be finished automatically. */
export function canAutoFinish(st) {
  if (st.won || st.v.foundation.build !== 'suit-up' || st.v.foundation.base === 'first') return false;
  const stock = pileOf(st, 'stock');
  const waste = pileOf(st, 'waste');
  if (stock && stock.cards.length) return false;
  if (waste && waste.cards.length > 1) return false;
  if (pileOf(st, 'reserve') && pileOf(st, 'reserve').cards.length) return false;
  for (const p of tableau(st)) {
    for (let i = 0; i < p.cards.length; i++) {
      if (!p.cards[i].faceUp) return false;
      // each column must already be ordered downwards so that every card comes off in turn
      if (i > 0 && p.cards[i].rank > p.cards[i - 1].rank) return false;
    }
  }
  return true;
}

/**
 * A card that can go to a foundation without hurting the game: both cards
 * of the opposite colour one rank lower are already up (classic "safe"
 * autoplay), aces and twos always.
 */
export function isSafeToFoundation(st, c) {
  if (c.rank <= 2) return true;
  const f = foundations(st);
  const height = (suit) => {
    let best = 0;
    for (const p of f) { const t = top(p); if (t && t.suit === suit) best = Math.max(best, t.rank); }
    return best;
  };
  const build = st.v.tableau ? st.v.tableau.build : 'alt-down';
  if (build === 'alt-down') {
    const opp = isRed(c) ? ['S', 'C'] : ['H', 'D'];
    return opp.every((s) => height(s) >= c.rank - 1);
  }
  // suit or any building: safe if every suit is at least rank-1
  return SUITS.every((s) => height(s) >= c.rank - 1);
}

/** Moves to the foundations that the auto-play setting allows right now. */
export function autoMoves(st, mode = st.rules.autoplay) {
  if (mode === 'off' || st.v.foundation.build !== 'suit-up') return [];
  const out = [];
  st.piles.forEach((p, from) => {
    if (p.kind === 'foundation' || p.kind === 'stock' || !p.cards.length) return;
    const index = p.cards.length - 1;
    if (!canPick(st, from, index)) return;
    const c = p.cards[index];
    if (mode === 'safe' && !isSafeToFoundation(st, c)) return;
    for (const f of foundations(st)) if (canDrop(st, from, index, f.i)) { out.push({ from, index, to: f.i }); break; }
  });
  return out;
}

/**
 * Where should a card go when the player clicks / taps it? Foundations
 * first, then a non-empty column, then an empty column, then a free cell.
 */
export function bestTarget(st, from, index) {
  if (!canPick(st, from, index)) return null;
  const order = { foundation: 0, tableau: 1, waste: 1, cell: 3 };
  let best = null;
  let bestScore = Infinity;
  for (let to = 0; to < st.piles.length; to++) {
    if (!canDrop(st, from, index, to)) continue;
    const p = st.piles[to];
    let s = order[p.kind] ?? 5;
    if (p.kind === 'tableau' && !p.cards.length) s = 2;
    if (p.kind === 'foundation' && index < st.piles[from].cards.length - 1) s = 9;
    if (s < bestScore) { bestScore = s; best = { from, index, to }; }
  }
  return best;
}

/** A compact key of the position (for solvers and repetition checks). */
export function stateKey(st) {
  let k = '';
  for (const p of st.piles) {
    k += p.kind[0];
    for (const c of p.cards) k += c.id + (c.faceUp ? '' : '*') + ',';
    k += '|';
  }
  return k + st.redealsLeft;
}

/** Serialize a game for saving (resume later). */
export function serialize(st) {
  return JSON.stringify({
    variant: st.variant, rules: { ...st.rules, redeals: st.rules.redeals === Infinity ? -1 : st.rules.redeals }, seed: st.seed,
    snap: snapshot(st), redealsLeftInf: st.redealsLeft === Infinity, base: st.base, bestChain: st.bestChain,
  });
}

export function deserialize(json) {
  const d = JSON.parse(json);
  if (d.rules.redeals === -1) d.rules.redeals = Infinity;
  const st = newGame(d.variant, d.rules, d.seed);
  restore(st, d.snap);
  if (d.redealsLeftInf) st.redealsLeft = Infinity;
  st.base = d.base;
  st.bestChain = d.bestChain || 0;
  return st;
}
