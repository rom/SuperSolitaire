// Dev page for the table renderers: a hand-built Klondike view model, a 2D/3D
// toggle, deal / move / flip / drag demos and art selectors.
import { createTable2D } from '../js/render/table2d.js';
import { createTable3D } from '../js/render/table3d.js';
import { DECKS, BACKS, FELTS } from '../js/render/cardart.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const params = new URLSearchParams(location.search);

const COL = 1.25, X0 = 0.125, TOP = 0.1, TAB_Y = 1.85, FD = 0.28, FU = 0.32;
const SUITS = ['S', 'H', 'D', 'C'];

let seed = Number(params.get('seed') || 7);
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// piles: {id, kind, x, y, fan: 'down'|'right'|null, cards: [{id,suit,rank,faceUp}]}
let piles = [];
function newGame() {
  const deck = [];
  for (const s of SUITS) for (let r = 1; r <= 13; r++) deck.push({ id: s + r, suit: s, rank: r, faceUp: false });
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const take = (pred) => { const i = deck.findIndex(pred); return deck.splice(i, 1)[0]; };
  piles = [
    { id: 'stock', kind: 'stock', x: X0, y: TOP, cards: [] },
    { id: 'waste', kind: 'waste', x: X0 + COL, y: TOP, fan: 'right', cards: [] },
  ];
  for (let f = 0; f < 4; f++) piles.push({ id: 'f' + f, kind: 'foundation', x: X0 + COL * (3 + f), y: TOP, cards: [] });
  for (let t = 0; t < 7; t++) piles.push({ id: 't' + t, kind: 'tableau', x: X0 + COL * t, y: TAB_Y, fan: 'down', cards: [] });
  // a little progress on the foundations
  const f0 = piles.find((p) => p.id === 'f0'), f1 = piles.find((p) => p.id === 'f1');
  f0.cards.push(take((c) => c.suit === 'S' && c.rank === 1), take((c) => c.suit === 'S' && c.rank === 2));
  f1.cards.push(take((c) => c.suit === 'H' && c.rank === 1));
  for (const c of [...f0.cards, ...f1.cards]) c.faceUp = true;
  for (let t = 0; t < 7; t++) {
    const p = piles.find((q) => q.id === 't' + t);
    for (let k = 0; k <= t; k++) { const c = deck.pop(); c.faceUp = k === t; p.cards.push(c); }
  }
  // two longer face-up runs so fans are visible
  for (const [t, n] of [[0, 3], [3, 2]]) {
    const p = piles.find((q) => q.id === 't' + t);
    for (let k = 0; k < n; k++) { const c = deck.pop(); c.faceUp = true; p.cards.push(c); }
  }
  const waste = piles.find((p) => p.id === 'waste');
  for (let k = 0; k < 3; k++) { const c = deck.pop(); c.faceUp = true; waste.cards.push(c); }
  piles[0].cards = deck;
}

const glowCycle = [null, 'hint', 'select', 'target', 'bad'];
let glowIdx = 0;
const glowIds = new Set();

function buildVM() {
  const slots = [], cards = [];
  let maxY = TAB_Y + 1.4;
  piles.forEach((p, pi) => {
    const slot = { id: p.id, kind: p.kind, x: p.x, y: p.y, w: 1, h: 1.4 };
    if (p.kind === 'foundation') slot.empty = 'A';
    if (p.kind === 'tableau') slot.empty = 'K';
    if (p.kind === 'stock') slot.empty = 'any';
    slots.push(slot);
    let x = p.x, y = p.y;
    const n = p.cards.length;
    p.cards.forEach((c, i) => {
      if (p.fan === 'right') x = p.x + Math.max(0, i - (n - 3)) * 0.22;
      const g = glowIds.has(c.id) ? glowCycle[glowIdx] : null;
      const card = { id: c.id, suit: c.suit, rank: c.rank, faceUp: c.faceUp, x, y, z: pi * 200 + i, pile: p.id, index: i };
      if (g) card.glow = g;
      cards.push(card);
      if (p.fan === 'down') { maxY = Math.max(maxY, y + 1.4); y += c.faceUp ? FU : FD; }
    });
  });
  return { width: COL * 7, height: Math.max(7.2, maxY + 0.1), slots, cards };
}

// ------------------------------------------------------------ renderer
let mode = params.get('mode') === '3d' ? '3d' : '2d';
let r = null, canvas = null;
const artOpts = { deck: DECKS[0].id, back: BACKS[0].id, felt: FELTS[0].id, accent: '#d4a64a', maxDpr: 2, quality: 'high' };

function mount() {
  if (r) r.destroy();
  if (canvas) canvas.remove();
  // a canvas can only ever have one kind of context: make a fresh one
  canvas = document.createElement('canvas');
  stage.appendChild(canvas);
  r = mode === '3d' ? createTable3D(canvas, artOpts) : createTable2D(canvas, artOpts);
  r.setView(buildVM(), { animate: false });
  attachPointer();
  $('mode').textContent = mode === '3d' ? '2D' : '3D';
  window.__table = Object.assign(window.__table || {}, { r, mode, buildVM, piles });
}

let last = performance.now();
let paused = false; // tests can pause the clock and step it by hand
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (r && !paused) r.frame(dt);
  requestAnimationFrame(loop);
}
function step(sec, fps = 60) {
  for (let t = 0; t < sec - 1e-9; t += 1 / fps) r.frame(1 / fps);
}

function refresh(o = {}) { r.setView(buildVM(), o); window.__table.vm = buildVM(); }

// ------------------------------------------------------------ demos
function deal() {
  newGame();
  const final = buildVM();
  const stock = final.slots.find((s) => s.id === 'stock');
  // everything starts stacked face down on the stock
  const start = { ...final, cards: final.cards.map((c, i) => ({ ...c, x: stock.x, y: stock.y, faceUp: false, z: i, index: i })) };
  r.setView(start, { animate: false });
  // deal in classic order: tableau rows first
  const order = [...final.cards].sort((a, b) => {
    const ta = a.pile[0] === 't', tb = b.pile[0] === 't';
    if (ta !== tb) return ta ? -1 : 1;
    if (ta) return (a.index - b.index) || (a.pile < b.pile ? -1 : 1);
    return 0;
  });
  requestAnimationFrame(() => r.setView({ ...final, cards: order }, { duration: 0.42, stagger: 0.035 }));
  window.__table.piles = piles;
}

function pile(id) { return piles.find((p) => p.id === id); }
function topRun(p) {
  let i = p.cards.length - 1;
  while (i > 0 && p.cards[i - 1].faceUp) i--;
  return i;
}

function moveRandom() {
  const from = piles.filter((p) => p.kind === 'tableau' && p.cards.length && p.cards[p.cards.length - 1].faceUp);
  if (!from.length) return;
  const a = from[Math.floor(rnd() * from.length)];
  const targets = piles.filter((p) => p.kind === 'tableau' && p !== a);
  const b = targets[Math.floor(rnd() * targets.length)];
  const start = rnd() < 0.5 ? topRun(a) : a.cards.length - 1;
  b.cards.push(...a.cards.splice(start));
  if (a.cards.length && !a.cards[a.cards.length - 1].faceUp) a.cards[a.cards.length - 1].faceUp = true;
  refresh({ duration: 0.32, stagger: 0.04 });
}

function flip() {
  const cand = piles.filter((p) => p.kind === 'tableau' && p.cards.length);
  const p = cand[Math.floor(rnd() * cand.length)];
  const c = p.cards[p.cards.length - 1];
  c.faceUp = !c.faceUp;
  refresh();
}

function stockToWaste() {
  const s = pile('stock'), w = pile('waste');
  if (!s.cards.length) {
    s.cards = w.cards.reverse().map((c) => ({ ...c, faceUp: false }));
    w.cards = [];
    refresh({ duration: 0.3, stagger: 0.008 });
    return;
  }
  for (let k = 0; k < 3 && s.cards.length; k++) { const c = s.cards.pop(); c.faceUp = true; w.cards.push(c); }
  refresh({ duration: 0.3, stagger: 0.06 });
}

function dragDemo() {
  const p = piles.filter((q) => q.kind === 'tableau' && q.cards.length)[2] || pile('t0');
  const ids = p.cards.slice(topRun(p)).map((c) => c.id);
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / 900);
    const e = Math.sin(k * Math.PI);
    r.setDrag(ids, e * 2.2, -e * 1.2);
    if (k < 1) requestAnimationFrame(step);
    else r.setDrag(null);
  };
  requestAnimationFrame(step);
}

function glow() {
  glowIdx = (glowIdx + 1) % glowCycle.length;
  glowIds.clear();
  for (const p of piles) if (p.kind === 'tableau' && p.cards.length) glowIds.add(p.cards[p.cards.length - 1].id);
  $('hint').textContent = 'Glow: ' + (glowCycle[glowIdx] || 'off');
  refresh();
}

function tops() { return piles.filter((p) => p.cards.length).map((p) => p.cards[p.cards.length - 1].id); }

// ------------------------------------------------------------ pointer drag
let drag = null;
function cardAt(pt) {
  const vm = buildVM();
  let best = null;
  for (const c of vm.cards) {
    if (pt.x >= c.x && pt.x <= c.x + 1 && pt.y >= c.y && pt.y <= c.y + 1.4 && (!best || c.z > best.z)) best = c;
  }
  return best;
}
function attachPointer() {
  canvas.addEventListener('pointerdown', (e) => {
    const pt = r.toTable(e.clientX, e.clientY);
    if (!pt) return;
    const c = cardAt(pt);
    if (!c) return;
    const p = pile(c.pile);
    if (p.kind === 'stock') { stockToWaste(); return; }
    if (!c.faceUp) { if (c.index === p.cards.length - 1) { p.cards[c.index].faceUp = true; refresh(); } return; }
    const ids = p.kind === 'tableau' ? p.cards.slice(c.index).map((q) => q.id) : [c.id];
    if (p.kind !== 'tableau' && c.index !== p.cards.length - 1) return;
    drag = { pile: p, index: c.index, ids, start: pt };
    canvas.setPointerCapture(e.pointerId);
    r.setDrag(ids, 0, 0);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const pt = r.toTable(e.clientX, e.clientY);
    if (pt) r.setDrag(drag.ids, pt.x - drag.start.x, pt.y - drag.start.y);
  });
  const end = (e) => {
    if (!drag) return;
    const pt = r.toTable(e.clientX, e.clientY);
    const d = drag; drag = null;
    let target = null;
    if (pt) {
      const col = Math.floor((pt.x - X0 + 0.125) / COL);
      const tp = pile('t' + Math.max(0, Math.min(6, col)));
      if (pt.y > TAB_Y - 0.3 && tp !== d.pile) target = tp;
    }
    if (target) {
      target.cards.push(...d.pile.cards.splice(d.index));
      const fromTop = d.pile.cards[d.pile.cards.length - 1];
      if (fromTop && !fromTop.faceUp) fromTop.faceUp = true;
      refresh({ duration: 0.22 });
      r.setDrag(null);
    } else {
      r.setDrag(null);
      r.shake(d.ids);
    }
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

// ------------------------------------------------------------ UI
function fillSelect(sel, list, key) {
  for (const it of list) { const op = document.createElement('option'); op.value = it.id; op.textContent = it.name.en; sel.appendChild(op); }
  sel.addEventListener('change', () => { artOpts[key] = sel.value; r.setOptions({ [key]: sel.value }); });
}
fillSelect($('deck'), DECKS, 'deck');
fillSelect($('back'), BACKS, 'back');
fillSelect($('felt'), FELTS, 'felt');
$('mode').onclick = () => { mode = mode === '3d' ? '2d' : '3d'; mount(); };
$('deal').onclick = deal;
$('move').onclick = moveRandom;
$('flip').onclick = flip;
$('stock').onclick = stockToWaste;
$('drag').onclick = dragDemo;
$('hint').onclick = glow;
$('shake').onclick = () => r.shake(tops());
$('pulse').onclick = () => r.pulse(pile('f0').cards.slice(-1).map((c) => c.id).concat(pile('f1').cards.slice(-1).map((c) => c.id)));
addEventListener('resize', () => r && r.resize());

newGame();
mount();
requestAnimationFrame(loop);
Object.assign(window.__table, { deal, moveRandom, flip, stockToWaste, dragDemo, glow, pile, step, pause: (p) => { paused = p; }, setMode: (m) => { mode = m; mount(); } });
