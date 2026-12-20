// Engine tests: node --test web/js/engine/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { VARIANTS, VARIANT_IDS, defaultRules } from './variants.js';
import {
  newGame, apply, undo, legalMoves, canDrop, canPick, stateKey, isWon, tableau, foundations, pileOf,
  serialize, deserialize, canBuild, superMoveLimit, autoMoves, canDeal, makeRng, canAutoFinish,
} from './rules.js';
import { solve, rankedMoves, hint, winnableSeed, makeAutoPlayer } from './solver.js';
import { LEVELS, levelSpec, DIFFICULTIES, newRun, winLevel, loseLevel, levelScore, rankOf } from './campaign.js';

const count = (st) => st.piles.reduce((n, p) => n + p.cards.length, 0);
const ids = (st) => st.piles.flatMap((p) => p.cards.map((c) => c.id));

test('every variant deals every card exactly once', () => {
  for (const v of VARIANTS) {
    for (const seed of [1, 2, 3, 99]) {
      const st = newGame(v.id, {}, seed);
      assert.equal(count(st), 52 * v.decks, v.id);
      assert.equal(new Set(ids(st)).size, 52 * v.decks, v.id + ' unique ids');
      // no card may be left face down at the top of a column (peaks aside)
      if (!st.peaks) for (const p of tableau(st)) if (p.cards.length) assert.ok(p.cards.at(-1).faceUp, v.id);
    }
  }
});

test('deal counts of the classics', () => {
  const k = newGame('klondike', {}, 5);
  assert.deepEqual(tableau(k).map((p) => p.cards.length), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(pileOf(k, 'stock').cards.length, 24);
  const f = newGame('freecell', {}, 5);
  assert.deepEqual(tableau(f).map((p) => p.cards.length), [7, 7, 7, 7, 6, 6, 6, 6]);
  const s = newGame('spider', { suits: 1 }, 5);
  assert.equal(pileOf(s, 'stock').cards.length, 50);
  assert.ok(ids(s).every((id) => id.startsWith('S')));
  const g = newGame('golf', {}, 5);
  assert.equal(foundations(g)[0].cards.length, 1);
  assert.equal(pileOf(g, 'stock').cards.length, 16);
  const t = newGame('tripeaks', {}, 5);
  assert.equal(tableau(t).length, 28);
  assert.equal(tableau(t).filter((p) => p.cards[0].faceUp).length, 10);
  const c = newGame('canfield', {}, 5);
  assert.equal(pileOf(c, 'reserve').cards.length, 13);
  assert.equal(c.base, foundations(c)[0].cards[0].rank);
  const castle = newGame('castle', {}, 5);
  assert.ok(foundations(castle).every((p) => p.cards.length === 1 && p.cards[0].rank === 1));
});

test('building rules', () => {
  const C = (suit, rank) => ({ suit, rank, faceUp: true });
  assert.ok(canBuild(C('S', 8), C('H', 7), 'alt-down'));
  assert.ok(!canBuild(C('S', 8), C('C', 7), 'alt-down'));
  assert.ok(canBuild(C('S', 8), C('S', 7), 'suit-down'));
  assert.ok(canBuild(C('S', 8), C('D', 7), 'any-down'));
  assert.ok(canBuild(C('S', 1), C('H', 13), 'alt-down', true));
  assert.ok(!canBuild(C('S', 1), C('H', 13), 'alt-down', false));
  assert.ok(canBuild(C('S', 5), C('S', 6), 'suit-updown'));
});

test('FreeCell supermove limit', () => {
  const st = newGame('freecell', {}, 1);
  assert.equal(superMoveLimit(st, false), 5);
  for (const c of st.piles.filter((p) => p.kind === 'cell').slice(0, 2)) c.cards.push({ id: 'x', suit: 'S', rank: 1, faceUp: true });
  assert.equal(superMoveLimit(st, false), 3);
});

test('random play keeps every card, undo restores positions, saves round-trip', () => {
  for (const v of VARIANTS) {
    const rng = makeRng(42);
    const st = newGame(v.id, {}, 7);
    const total = count(st);
    const keys = [stateKey(st)];
    for (let i = 0; i < 120 && !st.won; i++) {
      const ms = legalMoves(st);
      let m = ms.length ? ms[Math.floor(rng() * ms.length)] : null;
      if ((!m || rng() < 0.2) && canDeal(st)) m = { stock: true };
      if (!m) break;
      const ev = apply(st, m);
      assert.ok(ev, `${v.id} legal move must apply`);
      assert.equal(count(st), total, `${v.id} card count`);
      keys.push(stateKey(st));
      if (rng() < 0.1) {
        undo(st);
        keys.pop();
        assert.equal(stateKey(st), keys.at(-1), `${v.id} undo`);
      }
    }
    const copy = deserialize(serialize(st));
    assert.equal(stateKey(copy), stateKey(st), `${v.id} serialize`);
    while (undo(st));
    assert.equal(stateKey(st), keys[0], `${v.id} full undo`);
  }
});

test('illegal moves are rejected', () => {
  const st = newGame('klondike', {}, 3);
  const tab = tableau(st);
  // a face-down card cannot be picked
  assert.ok(!canPick(st, tab[6].i, 0));
  // dropping onto the stock is never allowed
  assert.ok(!canDrop(st, tab[0].i, 0, pileOf(st, 'stock').i));
  assert.equal(apply(st, { from: tab[6].i, index: 0, to: tab[0].i }), null);
});

test('the solver wins FreeCell deals and the moves replay', () => {
  let wins = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    const st = newGame('freecell', {}, seed);
    const path = solve(st, 30000);
    if (!path) continue;
    wins++;
    for (const m of path) assert.ok(apply(st, m), 'replay');
    assert.ok(isWon(st));
  }
  assert.ok(wins >= 3, `solved ${wins}/5`);
});

test('the solver wins easy deals in several families', () => {
  for (const id of ['klondike', 'golf', 'tripeaks', 'spider', 'yukon', 'pyramid', 'bakersgame']) {
    const rules = id === 'spider' ? { suits: 1 } : {};
    const seed = winnableSeed(id, rules, 11, { tries: 30, budget: 8000 });
    const st = newGame(id, rules, seed);
    const path = solve(st, 8000);
    assert.ok(path, `${id} should have a winnable seed`);
    for (const m of path) assert.ok(apply(st, m), `${id} replay`);
    assert.ok(st.won, id);
  }
});

test('hints and auto moves are legal', () => {
  for (const id of VARIANT_IDS) {
    const st = newGame(id, {}, 8);
    const h = hint(st);
    if (h) assert.ok(apply(st, h), id);
    for (const m of autoMoves(st)) assert.ok(canDrop(st, m.from, m.index, m.to), id);
    for (const m of rankedMoves(st)) if (!m.stock && !m.reshuffle) assert.ok(canDrop(st, m.from, m.index, m.to), id);
  }
});

test('the auto player makes progress', () => {
  const st = newGame('klondike', { draw: 1 }, 21);
  const next = makeAutoPlayer(5000);
  let n = 0;
  for (; n < 400 && !st.won; n++) { const m = next(st); if (!m) break; assert.ok(apply(st, m)); }
  assert.ok(n > 10);
});

test('auto finish detection', () => {
  const st = newGame('freecell', {}, 1);
  assert.equal(canAutoFinish(st), false);
});

test('campaign: 40 levels, every difficulty, progression grows', () => {
  assert.equal(LEVELS, 40);
  const seen = new Set();
  for (let l = 1; l <= LEVELS; l++) {
    for (const d of DIFFICULTIES) {
      const s = levelSpec(l, d);
      assert.ok(VARIANT_IDS.includes(s.variant), `level ${l}`);
      assert.ok(s.scene && s.ending >= 0);
      newGame(s.variant, s.rules, 1);
    }
    seen.add(levelSpec(l, 'normal').ending);
  }
  assert.equal(seen.size, 40, 'every level has its own ending');
  const run = newRun('normal', 'Ann');
  const before = { ...run.stats };
  winLevel(run, { score: 1000, seconds: 200, moves: 120, undos: 0, hints: 0 });
  assert.equal(run.level, 2);
  assert.ok(run.stats.xp > before.xp && run.stats.stamina > before.stamina && run.stats.strength > before.strength);
  loseLevel(run);
  assert.equal(run.level, 2);
  assert.ok(levelScore({ level: 40, base: 1000, difficulty: 'insane', seconds: 100, par: 300 }) > levelScore({ level: 1, base: 1000, difficulty: 'super_easy', seconds: 100, par: 300 }));
  assert.equal(rankOf(0).index, 0);
});
