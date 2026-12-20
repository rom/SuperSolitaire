// Super Solitaire: hints, the demo player and a bounded solver.
//
// rateMove() is a hand-tuned heuristic shared by hints, the demo and the
// solver's move ordering. solve() is a depth-first search with a visited
// set and a node budget: good enough to find a win for most reasonable
// deals in a few milliseconds, and it gives up quickly on hopeless ones.

import {
  apply, undo, legalMoves, canDeal, canReshuffle, canBuild, isSafeToFoundation, stateKey,
  serialize, deserialize, tableau, uncovered, newGame, autoMoves,
} from './rules.js';

/** Position key that ignores the order of columns and cells (not for peaks). */
function canonicalKey(st) {
  if (st.peaks) return stateKey(st);
  const tab = [];
  const cells = [];
  let other = '';
  for (const p of st.piles) {
    let k = '';
    for (const c of p.cards) k += c.id + (c.faceUp ? '' : '*') + ',';
    if (p.kind === 'tableau') tab.push(k);
    else if (p.kind === 'cell') cells.push(k);
    else other += p.kind[0] + k + '|';
  }
  return other + tab.sort().join('|') + '#' + cells.sort().join('|') + '#' + st.redealsLeft;
}

function neededRanks(st) {
  const need = { S: st.base, H: st.base, D: st.base, C: st.base };
  for (const f of st.piles) {
    if (f.kind !== 'foundation' || !f.cards.length) continue;
    const t = f.cards[f.cards.length - 1];
    need[t.suit] = Math.max(need[t.suit] === st.base ? 0 : need[t.suit], t.rank + 1);
  }
  return need;
}

/** Heuristic value of a move; below -100 means "pointless". */
export function rateMove(st, m) {
  const src = st.piles[m.from];
  const dst = st.piles[m.to];
  const card = src.cards[m.index];
  const v = st.v;
  let r = 0;
  if (dst.kind === 'foundation') {
    r += 100;
    if (v.foundation.build === 'suit-up' && isSafeToFoundation(st, card)) r += 30;
    if (v.foundation.build === 'updown' || v.foundation.build === 'pairs13') {
      // peaks / golf: prefer cards that uncover others and keep chains going
      if (st.peaks && src.kind === 'tableau') {
        const i = m.from - tableau(st)[0].i;
        r += st.peaks.pos[i].row * 4;
        r += st.peaks.cover.filter((c) => c.includes(i)).length * 6;
      } else r += src.cards.length * 3;
    }
  }
  if (src.kind === 'tableau' && !st.peaks && v.foundation.build === 'suit-up') {
    // dig towards the cards the foundations need next
    const need = neededRanks(st);
    for (let k = m.index - 1; k >= 0; k--) {
      const c = src.cards[k];
      if (c.faceUp && need[c.suit] === c.rank) { r += Math.max(5, 45 - 6 * (m.index - 1 - k)); break; }
    }
  }
  if (src.kind === 'tableau' && !st.peaks) {
    const below = src.cards[m.index - 1];
    if (below && !below.faceUp) r += 60 + 4 * m.index;
    if (!below && dst.cards.length) r += 45;
    if (!below && !dst.cards.length) r -= 1000; // column to empty column
    if (below && below.faceUp && dst.kind === 'tableau') {
      const tb = v.tableau;
      // moving between two equally good places is a shuffle
      if (canBuild(below, card, tb.build, !!tb.wrap)) r -= 150;
      else if (tb.seq && canBuild(below, card, tb.seq)) r -= 150;
    }
    if (!below && dst.kind === 'cell') r -= 40;
  }
  if (dst.kind === 'tableau' && !dst.cards.length) {
    r += card.rank === 13 ? 25 : 5;
  }
  if (dst.kind === 'tableau' && dst.cards.length) {
    const t = dst.cards[dst.cards.length - 1];
    if (t.suit === card.suit) r += 30; // same-suit building is better in Spider-like games
    r += 8;
  }
  if (src.kind === 'waste') r += 20;
  if (src.kind === 'reserve') r += 50;
  if (src.kind === 'cell' && dst.kind !== 'cell') r += 35;
  if (dst.kind === 'cell') r -= 30 + 6 * (src.cards.length - m.index);
  if (src.kind === 'foundation') r -= 90;
  if (src.kind === 'cell' && dst.kind === 'cell') r -= 1000;
  return r;
}

/** All useful moves, best first. Stock turns and reshuffles come last. */
export function rankedMoves(st, { includeStock = true } = {}) {
  const ms = legalMoves(st)
    .map((m) => ({ ...m, r: rateMove(st, m) }))
    .filter((m) => m.r > -100)
    .sort((a, b) => b.r - a.r);
  if (includeStock && canDeal(st)) ms.push({ stock: true, r: -50 });
  if (includeStock && canReshuffle(st) && !ms.length) ms.push({ reshuffle: true, r: -60 });
  return ms;
}

/** The single best hint, or null. */
export function hint(st) {
  const ms = rankedMoves(st);
  return ms[0] || null;
}

export function clone(st) {
  const c = deserialize(serialize(st));
  return c;
}

/**
 * Depth-first search for a win. Returns the list of moves or null.
 * budget: maximum number of positions to expand.
 */
export function solve(stIn, budget = 20000) {
  const st = clone(stIn);
  st.rules.autoplay = 'off';
  const seen = new Set();
  const path = [];
  let nodes = 0;
  let stockStreak = 0;
  const dfs = (depth) => {
    if (st.won) return true;
    if (++nodes > budget || depth > 600) return false;
    const key = canonicalKey(st);
    if (seen.has(key)) return false;
    seen.add(key);
    const ms = rankedMoves(st);
    for (const m of ms) {
      if (m.stock && stockStreak > 60) continue;
      const ev = apply(st, m);
      if (!ev) continue;
      const prevStreak = stockStreak;
      stockStreak = m.stock ? stockStreak + 1 : 0;
      const mark = path.length;
      path.push(m.stock ? { stock: true } : m.reshuffle ? { reshuffle: true } : { from: m.from, index: m.index, to: m.to });
      // forced, safe moves to the foundations are made at once
      for (let guard = 0; guard < 60 && !st.won; guard++) {
        const a = autoMoves(st, 'safe')[0];
        if (!a || !apply(st, a)) break;
        path.push({ from: a.from, index: a.index, to: a.to });
      }
      if (dfs(depth + 1)) return true;
      while (path.length > mark) { path.pop(); undo(st); }
      stockStreak = prevStreak;
      if (nodes > budget) return false;
    }
    return false;
  };
  return dfs(0) ? path : null;
}

/**
 * Pick a seed whose deal the solver can win (for the easiest difficulties
 * and the demo). Tries up to `tries` seeds starting at `seed`.
 */
export function winnableSeed(variantId, rules, seed, { tries = 12, budget = 6000 } = {}) {
  for (let k = 0; k < tries; k++) {
    const s = (seed + k * 104729) >>> 0;
    const st = newGame(variantId, rules, s);
    if (solve(st, budget)) return s;
  }
  return seed;
}

/**
 * A demo / autoplay step: the solver's plan if one is cached and still valid,
 * otherwise the best heuristic move that does not repeat a position.
 */
export function makeAutoPlayer(budget = 15000) {
  let plan = null;
  const seen = new Set();
  return function next(st) {
    if (st.won) return null;
    if (plan && plan.length) {
      const m = plan.shift();
      return m;
    }
    if (!plan) {
      plan = solve(st, budget) || [];
      if (plan.length) return plan.shift();
    }
    seen.add(stateKey(st));
    for (const m of rankedMoves(st)) {
      const probe = clone(st);
      if (!apply(probe, m)) continue;
      if (seen.has(stateKey(probe))) continue;
      return m;
    }
    return null;
  };
}

export { uncovered };
