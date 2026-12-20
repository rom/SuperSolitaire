// Super Solitaire: one running game. Connects the rules engine to a table
// renderer, the pointer / keyboard / gamepad input, the clock, hints, undo,
// automatic moves, sound and the end of the game.

import * as R from './engine/rules.js';
import { hint as findHint, makeAutoPlayer } from './engine/solver.js';
import { buildView, hitCard, CARD_W, CARD_H } from './render/layout.js';
import { app, popAt, toast, banner, fmtTime, sleep } from './app.js';
import { settings, setSetting, animSpeed } from './settings.js';
import { sfx } from './audio/sfx.js';
import { t } from './i18n.js';

const $ = (id) => document.getElementById(id);
const DRAG_START = 0.06; // table units before a press becomes a drag

export class Match {
  /**
   * opts: {st, mode: 'campaign'|'quick'|'demo', spec: {timeLimit, hints, undos, title, level},
   *        onEnd(result), onReact(kind)}
   */
  constructor(opts) {
    this.st = opts.st;
    this.mode = opts.mode || 'quick';
    this.spec = opts.spec || {};
    this.onEnd = opts.onEnd || (() => {});
    this.onReact = opts.onReact || (() => {});
    this.demo = this.mode === 'demo';
    this.elapsed = 0;
    this.started = false;
    this.paused = false;
    this.ended = false;
    this.busy = false;
    this.hintsUsed = 0;
    this.undosUsed = 0;
    this.drag = null;
    this.held = null; // keyboard / select-mode pick {pile, index}
    this.cursor = null; // keyboard cursor {pile, index}
    this.glow = new Map();
    this.hintTimer = 0;
    this.idle = 0;
    this.lastWarn = 0;
    this.demoTimer = 0.8;
    this.autoPlayer = this.demo ? makeAutoPlayer(12000) : null;
    this.vm = null;
    this.streak = 0;
    if (this.st.rules.scoring === 'vegas-cumulative') this.st.score = (settings().vegasBank || 0) - 52;
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    const area = $('tables');
    area.addEventListener('pointerdown', this.onPointerDown);
    addEventListener('pointermove', this.onPointerMove);
    addEventListener('pointerup', this.onPointerUp);
    addEventListener('pointercancel', this.onPointerUp);
  }

  destroy() {
    const area = $('tables');
    area.removeEventListener('pointerdown', this.onPointerDown);
    removeEventListener('pointermove', this.onPointerMove);
    removeEventListener('pointerup', this.onPointerUp);
    removeEventListener('pointercancel', this.onPointerUp);
    this.ended = true;
    this.setCursorRing(null);
  }

  // ---------------------------------------------------------------- view
  attach(table) {
    this.table = table;
    this.refresh(false);
  }

  aspect() {
    const el = $('tables');
    const w = el.clientWidth || innerWidth;
    const h = el.clientHeight || innerHeight;
    return w / Math.max(1, h);
  }

  buildVm() {
    const dim = new Set();
    return buildView(this.st, { aspect: this.aspect(), glow: this.glow, dim });
  }

  refresh(animate = true, o = {}) {
    if (!this.table) return;
    this.vm = this.buildVm();
    this.table.setView(this.vm, { animate, duration: (o.duration ?? 0.24) * animSpeed(), stagger: (o.stagger || 0) * animSpeed() });
    this.updateHud();
    this.placeCursor();
  }

  /** Deal animation: everything flies from the stock (or the top) to its place. */
  async dealIn() {
    const vm = this.buildVm();
    this.vm = vm;
    const stockSlot = vm.slots.find((s) => s.kind === 'stock');
    const sx = stockSlot ? stockSlot.x : vm.width / 2 - CARD_W / 2;
    const sy = stockSlot ? stockSlot.y : -CARD_H * 1.5;
    const start = { ...vm, cards: vm.cards.map((c) => ({ ...c, x: sx, y: sy, faceUp: false, glow: null })) };
    this.table.setView(start, { animate: false });
    await sleep(60);
    const moving = vm.cards.filter((c) => !stockSlot || c.pile !== stockSlot.pile);
    const stagger = Math.min(0.03, 1.4 / Math.max(1, moving.length)) * animSpeed();
    // order the deal like a dealer: by pile then index is how vm.cards come
    this.table.setView(vm, { animate: true, duration: 0.32 * animSpeed(), stagger });
    const n = Math.min(26, moving.length);
    for (let i = 0; i < n; i++) setTimeout(() => sfx('deal', { rate: 0.9 + Math.random() * 0.2, vel: 0.6 }), i * (stagger * 1000 * moving.length / n));
    this.updateHud();
    await sleep((stagger * moving.length + 0.35 * animSpeed()) * 1000);
    if (!this.ended) await this.runAuto();
  }

  // ---------------------------------------------------------------- HUD
  updateHud() {
    if (this.demo) return;
    const st = this.st;
    const sc = st.rules.scoring;
    const score = sc === 'none' ? '—' : (sc.startsWith('vegas') ? (st.score < 0 ? '-$' : '$') + Math.abs(st.score) : String(st.score));
    $('hud-score').textContent = score;
    $('hud-moves').textContent = String(st.moves);
    this.updateClock();
    const undoLeft = this.spec.undos === Infinity || this.spec.undos == null ? '' : String(Math.max(0, this.spec.undos - this.undosUsed));
    const hintLeft = this.spec.hints === Infinity || this.spec.hints == null ? '' : String(Math.max(0, this.spec.hints - this.hintsUsed));
    $('undo-count').textContent = undoLeft;
    $('hint-count').textContent = hintLeft;
    $('btn-undo').disabled = !R.canUndo(st) || (undoLeft === '0');
    $('btn-hint').disabled = hintLeft === '0';
    $('btn-finish').hidden = !(R.canAutoFinish(st) && !st.won);
    const rs = $('btn-reshuffle');
    rs.hidden = !st.v.reshuffles;
    rs.disabled = !R.canReshuffle(st);
    $('reshuffle-count').textContent = String(st.reshufflesLeft);
    const stock = R.pileOf(st, 'stock');
    const info = [];
    if (stock && st.v.stock.to === 'waste' && st.rules.redeals !== Infinity) info.push(t('hud.passes', { n: st.redealsLeft + 1 }));
    if (stock && st.v.stock.to === 'tableau') info.push(t('hud.deals', { n: Math.ceil(stock.cards.length / Math.max(1, st.v.stock.first || R.tableau(st).length)) }));
    if (st.v.foundation.build === 'updown' && st.chain > 1) info.push(t('hud.chain', { n: st.chain }));
    $('hud-info').textContent = info.join(' · ');
  }

  updateClock() {
    const lim = this.spec.timeLimit || 0;
    const el = $('hud-time');
    if (lim) {
      const left = lim - this.elapsed;
      el.textContent = fmtTime(left);
      el.classList.toggle('warn', left < 30);
    } else {
      el.textContent = settings().showTimer ? fmtTime(this.elapsed) : '';
      el.classList.remove('warn');
    }
  }

  // ---------------------------------------------------------------- frame
  frame(dt) {
    if (this.ended || this.paused) return;
    if (this.demo) {
      this.demoTimer -= dt;
      if (this.demoTimer <= 0 && !this.busy) { this.demoTimer = 0.55 * animSpeed() + 0.1; this.demoStep(); }
      return;
    }
    if (this.started && !app.cine) {
      const before = Math.floor(this.elapsed);
      this.elapsed += dt;
      if (Math.floor(this.elapsed) !== before) {
        this.updateClock();
        const lim = this.spec.timeLimit || 0;
        if (lim) {
          const left = lim - this.elapsed;
          if (left <= 10 && left > 0) sfx('tick');
          if (left <= 0) { this.lose('time'); return; }
        }
      }
    }
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) { this.glow.clear(); this.refresh(false); }
    }
    this.idle += dt;
    if (this.idle > 25) { this.idle = 0; this.onReact('idle'); }
  }

  // ---------------------------------------------------------------- moves
  /** Apply a move with animation, sound and follow-ups. Returns true if it was legal. */
  async play(m, o = {}) {
    if (this.ended) return false;
    const st = this.st;
    const ev = R.apply(st, m);
    if (!ev) return false;
    if (!this.started) this.started = true;
    this.idle = 0;
    this.glow.clear();
    this.hintTimer = 0;
    this.held = null;
    this.refresh(true, { duration: o.duration ?? 0.24, stagger: ev.some((e) => e.type === 'deal' && e.ids.length > 3) ? 0.04 : 0 });
    this.react(ev, m);
    if (ev.some((e) => e.type === 'win')) { await sleep(400); this.win(); return true; }
    if (!o.noAuto) await this.runAuto();
    this.checkStuck();
    return true;
  }

  react(ev, m) {
    let foundation = false;
    for (const e of ev) {
      switch (e.type) {
        case 'move': {
          const to = this.st.piles[e.to];
          if (to.kind === 'foundation') { foundation = true; sfx('foundation', { rate: 1 + Math.min(0.5, this.streak * 0.04) }); } else sfx('place');
          break;
        }
        case 'flip': setTimeout(() => sfx('flip'), 90); break;
        case 'deal': sfx(e.ids.length > 3 ? 'shuffle' : 'deal'); break;
        case 'recycle': sfx('recycle'); break;
        case 'fill': sfx('place'); break;
        case 'reshuffle': sfx('shuffle'); break;
        case 'run': sfx('combo'); banner(t('game.run'), true); this.onReact('great'); break;
        case 'pair': sfx('foundation'); foundation = true; break;
        case 'score': this.scorePop(e.pts, m); break;
        default: break;
      }
    }
    if (foundation) {
      this.streak++;
      if (this.streak === 5 || this.streak === 10 || this.streak === 20) { sfx('star'); this.onReact('great'); }
    } else if (!m.stock) this.streak = 0;
    if (this.st.v.foundation.build === 'updown' && this.st.chain >= 5 && this.st.chain % 5 === 0) { banner(t('hud.chain', { n: this.st.chain }), true); sfx('combo'); }
  }

  scorePop(pts, m) {
    if (!pts || !this.vm || this.demo) return;
    let x = this.vm.width / 2;
    let y = this.vm.height / 2;
    if (m && m.to != null) {
      const s = this.vm.slots.find((q) => q.pile === m.to);
      if (s) { x = s.x + CARD_W / 2; y = s.y; }
    }
    const p = this.table.fromTable(x, y);
    if (p) popAt(p.x, p.y, (pts > 0 ? '+' : '') + pts, pts < 0 ? 'neg' : '');
  }

  /** Make the automatic foundation moves the rules allow, one by one. */
  async runAuto() {
    if (this.busy) return;
    this.busy = true;
    try {
      let guard = 0;
      while (!this.ended && !this.st.won && guard++ < 120) {
        const finishing = settings().autoFinish && R.canAutoFinish(this.st);
        const ms = R.autoMoves(this.st, finishing ? 'all' : this.st.rules.autoplay);
        if (!ms.length) break;
        await sleep((finishing ? 70 : 150) * animSpeed());
        if (this.ended) break;
        const ev = R.apply(this.st, ms[0]);
        if (!ev) break;
        this.refresh(true, { duration: finishing ? 0.16 : 0.22 });
        this.react(ev, ms[0]);
        if (this.st.won) { await sleep(350); this.win(); break; }
      }
    } finally {
      this.busy = false;
    }
  }

  checkStuck() {
    if (this.ended || this.demo || this.st.won) return;
    if (R.isStuck(this.st)) {
      sfx('lose');
      this.onReact('stuck');
      this.onStuck && this.onStuck();
    }
  }

  async autoFinish() {
    if (!R.canAutoFinish(this.st)) return;
    const prev = this.st.rules.autoplay;
    this.st.rules.autoplay = 'all';
    await this.runAuto();
    this.st.rules.autoplay = prev;
  }

  // ---------------------------------------------------------------- actions
  undo() {
    if (this.busy || this.ended) return;
    const lim = this.spec.undos;
    if (lim != null && lim !== Infinity && this.undosUsed >= lim) { sfx('invalid'); toast(t('game.noUndos')); return; }
    if (!R.undo(this.st)) { sfx('invalid'); return; }
    this.undosUsed++;
    sfx('undo');
    this.glow.clear();
    this.held = null;
    this.refresh(true);
  }

  hint() {
    if (this.busy || this.ended) return;
    const lim = this.spec.hints;
    if (lim != null && lim !== Infinity && this.hintsUsed >= lim) { sfx('invalid'); toast(t('game.noHints')); return; }
    const h = findHint(this.st);
    this.glow.clear();
    if (!h) { toast(t('game.noMoves')); sfx('invalid'); return; }
    this.hintsUsed++;
    this.st.stats.hints++;
    sfx('hint');
    this.onReact('hint');
    if (h.stock) {
      const s = R.pileOf(this.st, 'stock');
      const tc = R.top(s);
      if (tc) this.glow.set(tc.id, 'hint');
      toast(s.cards.length ? t('game.hintStock') : t('game.hintRecycle'));
    } else if (h.reshuffle) {
      toast(t('game.hintReshuffle'));
    } else {
      for (const c of this.st.piles[h.from].cards.slice(h.index)) this.glow.set(c.id, 'hint');
      const tc = R.top(this.st.piles[h.to]);
      if (tc) this.glow.set(tc.id, 'target');
    }
    this.hintTimer = 2.2;
    this.refresh(false);
    this.updateHud();
  }

  deal() {
    if (this.busy || this.ended) return;
    if (!R.canDeal(this.st)) {
      sfx('invalid');
      const v = this.st.v;
      if (v.stock && v.stock.needFull && R.pileOf(this.st, 'stock').cards.length) toast(t('game.fillColumns'));
      return;
    }
    this.play({ stock: true });
  }

  reshuffle() {
    if (this.busy || !R.canReshuffle(this.st)) { sfx('invalid'); return; }
    this.play({ reshuffle: true });
  }

  pause(on) {
    this.paused = on;
    if (on) { this.drag = null; if (this.table) this.table.setDrag(null, 0, 0); }
  }

  async win() {
    if (this.ended) return;
    this.ended = true;
    this.setCursorRing(null);
    if (this.st.rules.scoring === 'vegas-cumulative') setSetting('vegasBank', this.st.score);
    sfx('win');
    this.onReact('win');
    this.onEnd(this.result(true));
  }

  lose(reason) {
    if (this.ended) return;
    this.ended = true;
    this.setCursorRing(null);
    if (this.st.rules.scoring === 'vegas-cumulative') setSetting('vegasBank', this.st.score);
    sfx('lose');
    this.onReact('lose');
    this.onEnd(this.result(false, reason));
  }

  result(won, reason = '') {
    const st = this.st;
    return {
      won, reason, score: st.score, seconds: Math.round(this.elapsed), moves: st.moves,
      undos: this.undosUsed, hints: this.hintsUsed, variant: st.variant, seed: st.seed,
      foundation: R.foundations(st).reduce((n, f) => n + f.cards.length, 0), total: st.total,
    };
  }

  // ---------------------------------------------------------------- demo
  async demoStep() {
    if (this.st.won) return;
    const m = this.autoPlayer(this.st);
    if (!m) { this.ended = true; this.onEnd(this.result(false, 'demo')); return; }
    const ok = await this.play(m, { duration: 0.3 });
    if (!ok) { this.ended = true; this.onEnd(this.result(false, 'demo')); }
  }

  // ---------------------------------------------------------------- pointer
  tablePoint(e) {
    return this.table ? this.table.toTable(e.clientX, e.clientY) : null;
  }

  onPointerDown(e) {
    if (this.ended || this.paused || this.demo || app.cine || e.button > 0) return;
    const p = this.tablePoint(e);
    if (!p || !this.vm) return;
    this.idle = 0;
    this.setCursorRing(null);
    this.cursor = null;
    const hit = hitCard(this.vm, p.x, p.y);
    if (hit) {
      const pile = this.st.piles[hit.pile];
      if (pile.kind === 'stock') { this.deal(); return; }
      if (R.canPick(this.st, hit.pile, hit.index)) {
        const ids = pile.cards.slice(hit.index).map((c) => c.id);
        this.drag = { pile: hit.pile, index: hit.index, ids, start: p, moved: false, id: e.pointerId, card: hit };
        e.preventDefault();
        return;
      }
      // a stacked pile: pick its top card instead (foundations, squared stacks)
      if (settings().tapMode === 'select' && this.held) { this.tryHeldTo(hit.pile); return; }
      this.shakeIds([hit.id]);
      return;
    }
    // empty slots
    const slot = this.vm.slots.find((s) => p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h);
    if (slot && slot.kind === 'stock') { this.deal(); return; }
    if (slot && this.held) this.tryHeldTo(slot.pile);
  }

  onPointerMove(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const p = this.tablePoint(e);
    if (!p) return;
    const dx = p.x - d.start.x;
    const dy = p.y - d.start.y;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_START) return;
    if (!d.moved) {
      d.moved = true;
      sfx('pickup');
      // highlight the legal targets
      this.glow.clear();
      for (let to = 0; to < this.st.piles.length; to++) {
        if (R.canDrop(this.st, d.pile, d.index, to)) {
          const tc = R.top(this.st.piles[to]);
          if (tc) this.glow.set(tc.id, 'target');
        }
      }
      if (this.glow.size) this.refresh(false);
    }
    d.dx = dx;
    d.dy = dy;
    this.table.setDrag(d.ids, dx, dy);
  }

  async onPointerUp(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    if (!d.moved) {
      this.table.setDrag(null, 0, 0);
      this.tap(d.pile, d.index);
      return;
    }
    const to = this.dropTarget(d);
    this.table.setDrag(null, 0, 0);
    this.glow.clear();
    if (to != null && await this.play({ from: d.pile, index: d.index, to })) return;
    sfx('invalid');
    this.onReact('invalid');
    this.refresh(true);
  }

  /** The legal pile with the largest overlap with the dragged card. */
  dropTarget(d) {
    const cx = d.card.x + d.dx;
    const cy = d.card.y + d.dy;
    let best = null;
    let bestA = 0;
    for (let to = 0; to < this.st.piles.length; to++) {
      if (!R.canDrop(this.st, d.pile, d.index, to)) continue;
      const pile = this.st.piles[to];
      const tc = R.top(pile);
      let r;
      if (tc) {
        const vc = this.vm.cards.find((c) => c.id === tc.id);
        r = { x: vc.x, y: vc.y, w: CARD_W, h: CARD_H };
      } else {
        const s = this.vm.slots.find((q) => q.pile === to);
        if (!s) continue;
        r = { x: s.x, y: s.y, w: s.w, h: CARD_H };
      }
      const ox = Math.min(cx + CARD_W, r.x + r.w) - Math.max(cx, r.x);
      const oy = Math.min(cy + CARD_H, r.y + r.h) - Math.max(cy, r.y);
      const a = ox > 0 && oy > 0 ? ox * oy : 0;
      if (a > bestA) { bestA = a; best = to; }
    }
    return best;
  }

  /** Tap / click on a pickable card. */
  async tap(pile, index) {
    if (this.busy) return;
    if (settings().tapMode === 'select') {
      if (this.held && (this.held.pile !== pile || this.held.index !== index)) { this.tryHeldTo(pile); return; }
      if (this.held) { this.held = null; this.glow.clear(); this.refresh(false); return; }
      this.held = { pile, index };
      this.glow.clear();
      for (const c of this.st.piles[pile].cards.slice(index)) this.glow.set(c.id, 'select');
      sfx('pickup');
      this.refresh(false);
      return;
    }
    const m = R.bestTarget(this.st, pile, index);
    if (m && await this.play(m)) return;
    this.shakeIds(this.st.piles[pile].cards.slice(index).map((c) => c.id));
  }

  async tryHeldTo(to) {
    const h = this.held;
    this.held = null;
    this.glow.clear();
    if (h && await this.play({ from: h.pile, index: h.index, to })) return;
    sfx('invalid');
    this.refresh(false);
  }

  shakeIds(ids) {
    sfx('invalid');
    this.onReact('invalid');
    if (this.table && ids.length) this.table.shake(ids);
  }

  // ---------------------------------------------------------------- keyboard
  /** Handle a logical action. Returns true if it was used. */
  onAction(action) {
    if (this.ended || this.demo) return false;
    this.idle = 0;
    switch (action) {
      case 'undo': this.undo(); return true;
      case 'hint': this.hint(); return true;
      case 'deal': this.deal(); return true;
      case 'finish': this.autoFinish(); return true;
      case 'left': case 'right': case 'up': case 'down': this.moveCursor(action); return true;
      case 'play': this.cursorPlay(); return true;
      case 'auto': this.cursorAuto(); return true;
      default: return false;
    }
  }

  /** Slots in reading order, used for cursor navigation. */
  navSlots() {
    return this.vm.slots.slice().sort((a, b) => (Math.abs(a.y - b.y) < 0.5 ? a.x - b.x : a.y - b.y));
  }

  pickableIndices(pi) {
    const p = this.st.piles[pi];
    const out = [];
    for (let i = 0; i < p.cards.length; i++) if (R.canPick(this.st, pi, i)) out.push(i);
    return out;
  }

  moveCursor(dir) {
    if (!this.vm) return;
    const slots = this.navSlots();
    if (!this.cursor) {
      const first = slots.find((s) => s.kind === 'tableau' && this.st.piles[s.pile].cards.length) || slots[0];
      this.cursor = { pile: first.pile, index: Math.max(0, this.st.piles[first.pile].cards.length - 1) };
      this.placeCursor();
      sfx('hover');
      return;
    }
    const cur = slots.find((s) => s.pile === this.cursor.pile) || slots[0];
    const pile = this.st.piles[cur.pile];
    if ((dir === 'up' || dir === 'down') && pile.kind === 'tableau' && !this.st.peaks) {
      const idx = this.pickableIndices(cur.pile);
      const k = idx.indexOf(this.cursor.index);
      if (dir === 'up' && k > 0) { this.cursor.index = idx[k - 1]; this.placeCursor(); sfx('hover'); return; }
      if (dir === 'down' && k >= 0 && k < idx.length - 1) { this.cursor.index = idx[k + 1]; this.placeCursor(); sfx('hover'); return; }
    }
    const cx = cur.x + CARD_W / 2;
    const cy = cur.y;
    let best = null;
    let bestD = Infinity;
    for (const s of slots) {
      if (s === cur) continue;
      const dx = s.x + CARD_W / 2 - cx;
      const dy = s.y - cy;
      let ok = false;
      if (dir === 'left') ok = dx < -0.2 && Math.abs(dy) < Math.abs(dx) + 1;
      if (dir === 'right') ok = dx > 0.2 && Math.abs(dy) < Math.abs(dx) + 1;
      if (dir === 'up') ok = dy < -0.2;
      if (dir === 'down') ok = dy > 0.2;
      if (!ok) continue;
      const d = dir === 'left' || dir === 'right' ? Math.abs(dx) + Math.abs(dy) * 3 : Math.abs(dy) + Math.abs(dx) * 2;
      if (d < bestD) { bestD = d; best = s; }
    }
    if (!best) {
      // wrap around in reading order
      const i = slots.indexOf(cur);
      best = dir === 'left' || dir === 'up' ? slots[(i - 1 + slots.length) % slots.length] : slots[(i + 1) % slots.length];
    }
    const cards = this.st.piles[best.pile].cards;
    this.cursor = { pile: best.pile, index: Math.max(0, cards.length - 1) };
    this.placeCursor();
    sfx('hover');
  }

  placeCursor() {
    if (!this.cursor || !this.vm || !this.table) { this.setCursorRing(null); return; }
    const pile = this.st.piles[this.cursor.pile];
    const c = pile.cards[this.cursor.index];
    let r;
    if (c) {
      const vc = this.vm.cards.find((q) => q.id === c.id);
      if (vc) r = { x: vc.x, y: vc.y };
    }
    if (!r) { const s = this.vm.slots.find((q) => q.pile === this.cursor.pile); if (s) r = { x: s.x, y: s.y }; }
    if (!r) { this.setCursorRing(null); return; }
    const a = this.table.fromTable(r.x, r.y);
    const b = this.table.fromTable(r.x + CARD_W, r.y + CARD_H);
    if (!a || !b) return;
    this.setCursorRing({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }, !!this.held);
  }

  setCursorRing(r, held = false) {
    const el = $('kbd-cursor');
    if (!el) return;
    if (!r) { el.hidden = true; return; }
    el.hidden = false;
    el.classList.toggle('held', held);
    Object.assign(el.style, { left: r.x - 4 + 'px', top: r.y - 4 + 'px', width: r.w + 8 + 'px', height: r.h + 8 + 'px' });
  }

  async cursorPlay() {
    if (!this.cursor) { this.moveCursor('right'); return; }
    const { pile, index } = this.cursor;
    const p = this.st.piles[pile];
    if (this.held) {
      const h = this.held;
      this.held = null;
      this.glow.clear();
      if (!(await this.play({ from: h.pile, index: h.index, to: pile }))) { sfx('invalid'); this.refresh(false); }
      this.fixCursor();
      return;
    }
    if (p.kind === 'stock') { this.deal(); return; }
    if (!R.canPick(this.st, pile, index)) { this.shakeIds(p.cards[index] ? [p.cards[index].id] : []); return; }
    this.held = { pile, index };
    for (const c of p.cards.slice(index)) this.glow.set(c.id, 'select');
    sfx('pickup');
    this.refresh(false);
  }

  async cursorAuto() {
    if (!this.cursor) return;
    const { pile, index } = this.cursor;
    const m = R.bestTarget(this.st, pile, index);
    if (!m || !(await this.play(m))) this.shakeIds([]);
    this.fixCursor();
  }

  fixCursor() {
    if (!this.cursor) return;
    const p = this.st.piles[this.cursor.pile];
    this.cursor.index = Math.max(0, Math.min(this.cursor.index, p.cards.length - 1));
    this.placeCursor();
  }
}

export function timeText(sec) { return fmtTime(sec); }
