// Cinematics: the stage. A full-screen layer with
//   world (camera-transformed):  scene canvas → back canvas → actors → front canvas
//   overlay (fixed):              titles, captions, stats, letterbox, flash, hint
//
// A film is an async script that sets a frame function (drawn every animation
// frame) and awaits st.wait(seconds). Any click / tap / key press skips the
// current act: every remaining wait of that act resolves at once, so the
// script fast-forwards to its ending (usually the stats panel).
import { Particles, clamp } from './fx.js';
import { CardSprites } from './cards.js';
import { Overlay, injectCSS, UI_TEXT } from './ui.js';
import { createCharacter } from '../characters.js';

export function reducedMotion() {
  try {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

const mk = (tag, cls, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  parent.appendChild(e);
  return e;
};

export class Stage {
  constructor(container, spec = {}) {
    injectCSS();
    this.spec = spec;
    this.reduced = spec.reducedMotion ?? reducedMotion();
    const root = document.createElement('div');
    root.className = 'ss-cine';
    if (container === document.body || container === document.documentElement) root.classList.add('fixed');
    root.setAttribute('role', 'presentation');
    root.tabIndex = -1;
    this.root = root;
    this.world = mk('div', 'w', root);
    this.sceneCanvas = mk('canvas', 'scene', this.world);
    this.backCanvas = mk('canvas', 'back', this.world);
    this.actorsEl = mk('div', 'actors', this.world);
    this.frontCanvas = mk('canvas', 'front', this.world);
    this.g = this.backCanvas.getContext('2d');
    this.gf = this.frontCanvas.getContext('2d');
    this.sceneCanvas.style.display = 'none';
    this.ov = new Overlay(root);
    container.appendChild(root);

    this.W = 1; this.H = 1; this.dpr = 1; this.u = 1;
    this.cam = { x: 0, y: 0, z: 1, r: 0 };
    this.shakeAmt = 0;
    this.t = 0; // seconds since start
    this.actT = 0; // seconds since the current act started
    this.frameFn = null;
    this.fx = new Particles(1200, this.reduced ? 0.35 : 1);
    this.fxf = new Particles(1200, this.reduced ? 0.35 : 1);
    this.cards = new CardSprites(spec.deck || 'classic', spec.back || 'royal', 1);
    this.actors = [];
    this.waits = new Set();
    this.skipping = false;
    this.inputs = new Set();
    this.dead = false;
    this.scene = null;

    this.resize();
    this.ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => this.resize()) : null;
    if (this.ro) this.ro.observe(root);
    else addEventListener('resize', (this.onWinResize = () => this.resize()));

    this.started = performance.now();
    this.onInput = (e) => {
      if (this.dead) return;
      if (e.type === 'keydown') {
        // modifier keys alone, and auto-repeat, do not count
        if (e.repeat || ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab'].includes(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
      }
      if (performance.now() - this.started < 350) return;
      this.input();
    };
    root.addEventListener('pointerdown', this.onInput);
    addEventListener('keydown', this.onInput, true);

    this.last = performance.now();
    const loop = (now) => {
      if (this.dead) return;
      const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      this.tick(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    requestAnimationFrame(() => root.classList.add('on'));
    try { root.focus({ preventScroll: true }); } catch { /* ignore */ }
  }

  // ---------------------------------------------------------------- layout
  resize() {
    const r = this.root.getBoundingClientRect();
    const W = Math.max(1, Math.round(r.width || innerWidth));
    const H = Math.max(1, Math.round(r.height || innerHeight));
    const dpr = clamp(devicePixelRatio || 1, 1, 2);
    if (W === this.W && H === this.H && dpr === this.dpr) return;
    this.W = W; this.H = H; this.dpr = dpr;
    this.u = Math.min(W, H) / 1000; // 1 unit = 1/1000 of the short side
    this.cards.dpr = dpr;
    for (const c of [this.backCanvas, this.frontCanvas]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    this.root.style.setProperty('--cu', `${Math.min(W, H * 1.6) / 100}px`);
    this.ov.ui.style.setProperty('--cu', `${Math.min(W, H * 1.6) / 100}px`);
    if (this.scene) this.scene.resize(W, H, dpr);
    if (this.persistC) { this.persistC.width = Math.round(W * dpr); this.persistC.height = Math.round(H * dpr); this.persistDirty = true; }
  }

  /** A canvas that is not cleared between frames (for trails), in CSS px. */
  persist() {
    if (!this.persistC) {
      this.persistC = document.createElement('canvas');
      this.persistC.width = Math.round(this.W * this.dpr);
      this.persistC.height = Math.round(this.H * this.dpr);
      this.persistDirty = true;
    }
    const g = this.persistC.getContext('2d');
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return g;
  }

  // ---------------------------------------------------------------- venue backdrop
  /** Show the animated venue scene behind everything (async; falls back to a gradient). */
  async useScene(venue, o = {}) {
    try {
      const mod = await import('../scenes.js');
      if (this.dead) return;
      this.scene = mod.createScene(venue, this.sceneCanvas, { night: !!o.night, quality: this.reduced ? 'medium' : 'high', seed: o.seed ?? 7 });
      this.scene.resize(this.W, this.H, this.dpr);
      this.scene.update(0.5);
      this.sceneCanvas.style.display = '';
      this.sceneDim = o.dim ?? 0;
    } catch (err) {
      this.scene = null;
      this.sceneCanvas.style.display = 'none';
      console.warn('cinematics: venue scene unavailable', err);
    }
  }

  // ---------------------------------------------------------------- actors
  /**
   * Place a live character. x, y are fractions of the screen (x = centre,
   * y = feet / bottom edge), h = height as a fraction of the screen height.
   */
  actor(id, o = {}) {
    const wrap = mk('div', 'actor', this.actorsEl);
    const ch = createCharacter(id, { table: o.table ?? false, mirror: !!o.mirror });
    wrap.appendChild(ch.el);
    const a = { id, ch, wrap, x: o.x ?? 0.5, y: o.y ?? 1, h: o.h ?? 0.7, op: o.op ?? 1, rot: 0, sc: 1, filter: '' };
    this.actors.push(a);
    this.placeActor(a);
    return a;
  }

  placeActor(a) {
    // never wider than the screen (portrait phones)
    const h = Math.min(a.h, (1.05 * this.W) / (0.8 * this.H)) * this.H;
    a.wrap.style.height = `${h}px`;
    a.wrap.style.width = `${h * 0.8}px`;
    a.wrap.style.left = `${a.x * this.W}px`;
    a.wrap.style.top = `${a.y * this.H}px`;
    a.wrap.style.opacity = String(clamp(a.op, 0, 1));
    a.wrap.style.transform = `translate(-50%,-100%) rotate(${a.rot}rad) scale(${a.sc})`;
    if (a.filter !== a._f) { a.wrap.style.filter = a.filter; a._f = a.filter; }
  }

  removeActor(a) {
    a.ch.destroy();
    a.wrap.remove();
    this.actors = this.actors.filter((x) => x !== a);
  }

  // ---------------------------------------------------------------- effects
  shake(s = 1) { if (!this.reduced) this.shakeAmt = Math.max(this.shakeAmt, s); }
  flash(color = '#fff', ms = 380, a = 0.85) { if (!this.reduced) this.ov.flash(color, ms, a); else this.ov.flash(color, ms, a * 0.25); }
  /** Emit a named cue (for sound effects): window 'ss-cine' {event, type, level}. */
  cue(event) {
    try { dispatchEvent(new CustomEvent('ss-cine', { detail: { event, type: this.spec.type, level: this.spec.level } })); } catch { /* ignore */ }
  }

  // ---------------------------------------------------------------- timing
  frame(fn) { this.frameFn = fn; }

  /** Wait n seconds of film time (resolves at once while skipping). */
  wait(sec) {
    if (this.skipping || this.dead) return Promise.resolve(true);
    return new Promise((res) => {
      const w = { until: this.t + sec, res };
      this.waits.add(w);
    });
  }

  /** Wait for a click / key press, or `sec` seconds. */
  waitInput(sec = 6) {
    if (this.dead) return Promise.resolve();
    return new Promise((res) => {
      const w = { until: this.t + sec, res, input: true };
      this.waits.add(w);
      this.inputs.add(w);
    });
  }

  /** Start a new act: skipping stops, the act clock restarts. */
  act() {
    this.skipping = false;
    this.actT = 0;
  }

  input() {
    if (this.inputs.size) {
      for (const w of this.inputs) { this.waits.delete(w); w.res(true); }
      this.inputs.clear();
      return;
    }
    if (!this.skipping) {
      this.skipping = true;
      this.cue('skip');
      for (const w of this.waits) w.res(true);
      this.waits.clear();
    }
  }

  tick(dt) {
    this.t += dt;
    this.actT += dt;
    for (const w of [...this.waits]) {
      if (this.t >= w.until) { this.waits.delete(w); this.inputs.delete(w); w.res(false); }
    }
    if (this.scene) {
      this.scene.update(dt);
      this.scene.render();
    }
    // camera
    const c = this.cam;
    let sx = 0, sy = 0;
    if (this.shakeAmt > 0.01) {
      const s = this.shakeAmt * this.u * 14;
      sx = (Math.random() - 0.5) * s;
      sy = (Math.random() - 0.5) * s;
      this.shakeAmt *= Math.exp(-dt * 6);
    }
    this.world.style.transform = `translate(${-c.x * this.W + sx}px,${-c.y * this.H + sy}px) scale(${c.z}) rotate(${c.r}rad)`;

    const { g, gf, dpr, W, H } = this;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    gf.setTransform(dpr, 0, 0, dpr, 0, 0);
    gf.clearRect(0, 0, W, H);
    this.fx.update(dt);
    this.fxf.update(dt);
    if (this.frameFn) {
      try {
        this.frameFn(this.actT, dt, this);
      } catch (err) {
        console.error('cinematic frame failed', err);
        this.frameFn = null;
      }
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    gf.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.fx.draw(g);
    this.fxf.draw(gf);
    for (const a of this.actors) this.placeActor(a);
  }

  hint() { this.ov.hint(UI_TEXT.skip); }

  async close() {
    if (this.dead) return;
    this.root.classList.remove('on');
    await new Promise((r) => setTimeout(r, this.reduced ? 80 : 360));
    this.destroy();
  }

  destroy() {
    if (this.dead) return;
    this.dead = true;
    cancelAnimationFrame(this.raf);
    for (const w of this.waits) w.res(true);
    this.waits.clear();
    this.inputs.clear();
    removeEventListener('keydown', this.onInput, true);
    if (this.onWinResize) removeEventListener('resize', this.onWinResize);
    if (this.ro) this.ro.disconnect();
    for (const a of this.actors) a.ch.destroy();
    this.actors = [];
    if (this.scene) this.scene.destroy();
    this.ov.destroy();
    this.root.remove();
  }
}
