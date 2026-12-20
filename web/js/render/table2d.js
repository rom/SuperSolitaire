// The 2D table renderer (Canvas 2D): a felt-covered table with a wooden rail,
// slot outlines, crisp cards with soft shadows, glows, and tweened moves and
// flips. Repaints only when something changes or animates.
// Same interface as table3d.js (see docs/INTERFACES.md, "Renderer").

import { faceCanvas, backCanvas, feltCanvas } from './cardart.js';
import {
  CARD_W, CARD_H, GLOW_COLORS, clamp, createAnimator, rrect, quantizePx,
  drawSlot, softSprite, slotsKey,
} from './tablecommon.js';

const PAD = 0.3;      // felt margin around the vm extent (units)
const RAIL = 0.16;    // wooden rail width (units)
const RADIUS = 0.075; // card corner radius (fraction of card width)

export function createTable2D(canvas, opts = {}) {
  const o = { deck: 'classic', back: 'royal', felt: 'green', accent: '#d4a64a', reducedMotion: false, maxDpr: 2, quality: 'high', ...opts };
  const ctx = canvas.getContext('2d');
  const anim = createAnimator(() => o);

  let vm = { width: 10, height: 7, slots: [], cards: [] };
  let W = 1, H = 1, dpr = 1;     // device pixels
  let cssW = 1, cssH = 1;
  const view = { s: 50, ox: 0, oy: 0 };  // current: units -> device px
  const goal = { s: 50, ox: 0, oy: 0 };
  let dirty = true;
  let staticLayer = null, staticKey = '';
  let destroyed = false;

  // ------------------------------------------------------------ fitting
  function computeFit() {
    const tw = vm.width + 2 * (PAD + RAIL), th = vm.height + 2 * (PAD + RAIL);
    const portrait = H > W * 1.25;
    const m = Math.min(W, H) * (portrait ? 0.012 : 0.025);
    const sW = (W - 2 * m) / tw, sH = (H - 2 * m) / th;
    let s = Math.min(sW, sH);
    // very tall portrait screens: the width is the limit; never let a
    // wide-and-short table get smaller than the width allows
    if (portrait && sW < sH) s = sW;
    s = Math.max(1, s);
    goal.s = s;
    goal.ox = (W - vm.width * s) / 2;
    goal.oy = (H - vm.height * s) / 2;
  }

  function resize() {
    const cw = canvas.clientWidth || canvas.width || 1;
    const ch = canvas.clientHeight || canvas.height || 1;
    dpr = Math.min(window.devicePixelRatio || 1, o.maxDpr || 2);
    cssW = cw; cssH = ch;
    const nw = Math.max(1, Math.round(cw * dpr)), nh = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== nw) canvas.width = nw;
    if (canvas.height !== nh) canvas.height = nh;
    W = nw; H = nh;
    computeFit();
    Object.assign(view, goal);
    dirty = true;
  }

  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => { if (!destroyed) resize(); });
    ro.observe(canvas);
  }

  // ------------------------------------------------------------ static layer
  function tableRect(pad) {
    const s = view.s;
    return { x: view.ox - pad * s, y: view.oy - pad * s, w: (vm.width + 2 * pad) * s, h: (vm.height + 2 * pad) * s };
  }

  function buildStatic() {
    const key = `${W}x${H}|${view.s.toFixed(3)},${view.ox.toFixed(1)},${view.oy.toFixed(1)}|${o.felt}|${o.accent}|${o.quality}|${slotsKey(vm)}`;
    if (key === staticKey && staticLayer) return;
    staticKey = key;
    if (!staticLayer) staticLayer = document.createElement('canvas');
    if (staticLayer.width !== W || staticLayer.height !== H) { staticLayer.width = W; staticLayer.height = H; }
    const g = staticLayer.getContext('2d');
    g.clearRect(0, 0, W, H);
    const s = view.s;
    const outer = tableRect(PAD + RAIL);
    const inner = tableRect(PAD);
    const rOuter = (RAIL + 0.28) * s, rInner = 0.28 * s;

    // the table's drop shadow onto the venue
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.55)';
    g.shadowBlur = s * 0.45;
    g.shadowOffsetY = s * 0.12;
    rrect(g, outer.x, outer.y, outer.w, outer.h, rOuter);
    g.fillStyle = '#2a170c';
    g.fill();
    g.restore();

    // wooden rail: layered gradients + grain
    g.save();
    rrect(g, outer.x, outer.y, outer.w, outer.h, rOuter);
    g.clip();
    const wood = g.createLinearGradient(0, outer.y, 0, outer.y + outer.h);
    wood.addColorStop(0, '#7a4a2a'); wood.addColorStop(0.5, '#5b3219'); wood.addColorStop(1, '#3f2210');
    g.fillStyle = wood;
    g.fillRect(outer.x, outer.y, outer.w, outer.h);
    g.globalAlpha = 0.18;
    g.strokeStyle = '#2a1508';
    g.lineWidth = Math.max(1, s * 0.008);
    for (let i = 0; i < 26; i++) {
      const yy = outer.y + (i / 26) * outer.h;
      g.beginPath();
      g.moveTo(outer.x, yy);
      for (let xx = 0; xx <= outer.w; xx += outer.w / 12) g.lineTo(outer.x + xx, yy + Math.sin(xx * 0.013 + i * 1.7) * s * 0.03);
      g.stroke();
    }
    g.globalAlpha = 1;
    // rail highlight
    g.lineWidth = Math.max(1, s * 0.025);
    g.strokeStyle = 'rgba(255,220,170,0.28)';
    rrect(g, outer.x + s * 0.02, outer.y + s * 0.02, outer.w - s * 0.04, outer.h - s * 0.04, rOuter - s * 0.02);
    g.stroke();
    g.restore();

    // accent inlay between rail and felt
    g.save();
    rrect(g, inner.x - s * 0.035, inner.y - s * 0.035, inner.w + s * 0.07, inner.h + s * 0.07, rInner + s * 0.035);
    g.lineWidth = Math.max(1, s * 0.018);
    g.strokeStyle = o.accent || '#d4a64a';
    g.globalAlpha = 0.85;
    g.stroke();
    g.restore();

    // felt
    g.save();
    rrect(g, inner.x, inner.y, inner.w, inner.h, rInner);
    g.clip();
    const tileUnits = 3;
    const tilePx = s * tileUnits > 700 ? 1024 : 512;
    const tex = feltCanvas(o.felt, tilePx, tilePx);
    const pat = g.createPattern(tex, 'repeat');
    if (pat) {
      const k = (s * tileUnits) / tilePx;
      if (pat.setTransform && typeof DOMMatrix !== 'undefined') pat.setTransform(new DOMMatrix([k, 0, 0, k, inner.x, inner.y]));
      g.fillStyle = pat;
    } else g.fillStyle = '#1f6b3a';
    g.fillRect(inner.x, inner.y, inner.w, inner.h);
    // light spot from a lamp above
    const cx = inner.x + inner.w / 2, cy = inner.y + inner.h * 0.38;
    const R = Math.max(inner.w, inner.h);
    let rg = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.6);
    rg.addColorStop(0, 'rgba(255,245,215,0.16)');
    rg.addColorStop(0.5, 'rgba(255,240,200,0.05)');
    rg.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = rg;
    g.fillRect(inner.x, inner.y, inner.w, inner.h);
    // vignette
    rg = g.createRadialGradient(cx, inner.y + inner.h / 2, R * 0.28, cx, inner.y + inner.h / 2, R * 0.75);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(0,0,0,0.5)');
    g.fillStyle = rg;
    g.fillRect(inner.x, inner.y, inner.w, inner.h);
    // inner shadow under the rail lip
    g.shadowColor = 'rgba(0,0,0,0.7)';
    g.shadowBlur = s * 0.18;
    g.lineWidth = s * 0.1;
    g.strokeStyle = 'rgba(0,0,0,0.6)';
    rrect(g, inner.x - s * 0.05, inner.y - s * 0.05, inner.w + s * 0.1, inner.h + s * 0.1, rInner + s * 0.05);
    g.stroke();
    g.restore();

    // slots
    for (const sl of vm.slots || []) drawSlot(g, sl, view.s, view.ox, view.oy);
  }

  // ------------------------------------------------------------ cards
  function cardImage(st, faceShown, px) {
    return faceShown ? faceCanvas(st.data, o.deck, px) : backCanvas(o.back, px);
  }

  function drawCard(g, st, t) {
    const s = view.s;
    const cw = CARD_W * s, ch = CARD_H * s;
    const drag = st.drag;
    const lift = Math.max(st.arc, drag);
    const flipLift = Math.sin(Math.min(Math.PI, Math.max(0, st.a))) * 0.6;
    const L = Math.max(lift, flipLift);
    const sc = st.scale * (1 + 0.07 * st.arc + 0.05 * drag + 0.04 * flipLift);
    const cx = view.ox + (st.x + CARD_W / 2) * s;
    const cy = view.oy + (st.y + CARD_H / 2) * s - L * s * 0.05;
    const r = RADIUS * cw;
    const cosA = Math.cos(st.a);
    const sx = Math.max(0.015, Math.abs(cosA));
    const faceShown = cosA > 0;
    const lowQ = o.quality === 'low';

    // shadow: a tight contact shadow cross-fading into a big soft one as it
    // lifts. Sprites are cached at the base card size and scaled on draw.
    {
      const offX = s * (0.015 + 0.12 * L), offY = s * (0.03 + 0.22 * L);
      const dw = cw * sx * sc, dh = ch * sc;
      const tight = softSprite(cw, ch, r, Math.max(2, s * 0.045), 'rgba(0,0,0,0.6)');
      const soft = lowQ ? null : softSprite(cw, ch, r, Math.max(3, s * 0.18), 'rgba(0,0,0,0.55)');
      const blit = (sp, a) => {
        if (a <= 0.01) return;
        const k = dw / cw, pw = sp.pad * Math.max(k, 0.5), ph = sp.pad * sc;
        g.globalAlpha = a;
        g.drawImage(sp, cx - dw / 2 - pw + offX, cy - dh / 2 - ph + offY, dw + 2 * pw, dh + 2 * ph);
      };
      if (soft) { blit(tight, 1 - L); blit(soft, L); } else blit(tight, 1);
      g.globalAlpha = 1;
    }

    // glow under the card
    const glow = st.data.glow;
    let ga = 0, col = null;
    if (glow && GLOW_COLORS[glow]) {
      col = GLOW_COLORS[glow];
      ga = glow === 'hint' ? 0.55 + 0.45 * Math.sin(t * 5.5) : glow === 'bad' ? 0.9 : 0.8;
      if (o.reducedMotion) ga = 0.85;
      const sp = softSprite(cw, ch, r, s * 0.14, `rgba(${col[0]},${col[1]},${col[2]},1)`);
      const dw = cw * sx * sc, dh = ch * sc;
      g.save();
      g.globalAlpha = clamp(ga, 0, 1);
      g.drawImage(sp, cx - dw / 2 - sp.pad, cy - dh / 2 - sp.pad * sc, dw + 2 * sp.pad, dh + 2 * sp.pad * sc);
      g.restore();
    }

    // the card itself
    const px = quantizePx(cw * Math.min(1.1, sc));
    const img = cardImage(st, faceShown, px);
    g.save();
    // a slight vertical skew while edge-on sells the 3D flip
    const skew = Math.sin(st.a) * 0.16 * (cosA >= 0 ? 1 : -1);
    g.setTransform(sx * sc, skew * sc * 0.5, 0, sc, cx, cy);
    g.drawImage(img, -cw / 2, -ch / 2, cw, ch);
    // flip shading / dim
    const shade = (1 - sx) * 0.45 + (st.data.dim ? 0.38 : 0);
    if (shade > 0.01) {
      rrect(g, -cw / 2, -ch / 2, cw, ch, r);
      g.fillStyle = `rgba(0,0,10,${Math.min(0.7, shade).toFixed(3)})`;
      g.fill();
    }
    // crisp glow outline on top
    if (col) {
      rrect(g, -cw / 2 + s * 0.008, -ch / 2 + s * 0.008, cw - s * 0.016, ch - s * 0.016, r);
      g.lineWidth = Math.max(1.5, s * 0.03);
      g.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${clamp(0.55 + ga * 0.45, 0, 1).toFixed(3)})`;
      g.stroke();
    }
    // pulse flash
    if (st.pulseT > 0) {
      const k = st.pulseT / 0.7;
      rrect(g, -cw / 2, -ch / 2, cw, ch, r);
      g.fillStyle = `rgba(255,240,180,${(0.35 * Math.sin(Math.PI * k)).toFixed(3)})`;
      g.globalCompositeOperation = 'lighter';
      g.fill();
    }
    g.restore();
  }

  function drawSparkles(g) {
    const s = view.s;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const p of anim.sparkles) {
      const k = p.life / p.max;
      const a = Math.sin(Math.PI * Math.min(1, k * 1.3)) * (1 - k * 0.5);
      const x = view.ox + p.x * s, y = view.oy + p.y * s;
      const r = p.size * s * (1 - k * 0.4);
      const c = p.hue < 100 ? `rgba(255,214,110,${a.toFixed(3)})` : `rgba(150,230,255,${a.toFixed(3)})`;
      const gr = g.createRadialGradient(x, y, 0, x, y, r * 1.6);
      gr.addColorStop(0, `rgba(255,255,240,${a.toFixed(3)})`);
      gr.addColorStop(0.25, c);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.beginPath(); g.arc(x, y, r * 1.6, 0, Math.PI * 2); g.fill();
      // four-point star
      g.fillStyle = `rgba(255,255,235,${a.toFixed(3)})`;
      const rot = p.spin * p.life;
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const rr = i % 2 ? r * 0.18 : r * 1.2;
        const aa = rot + (i * Math.PI) / 4;
        g.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr);
      }
      g.closePath(); g.fill();
    }
    g.restore();
  }

  function render() {
    buildStatic();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(staticLayer, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const t = anim.time();
    for (const st of anim.sorted()) drawCard(ctx, st, t);
    if (anim.sparkles.length) drawSparkles(ctx);
  }

  // ------------------------------------------------------------ frame
  let lastVersion = -1;
  function frame(dt = 1 / 60) {
    if (destroyed) return;
    const active = anim.update(dt);
    // smooth table re-fit when the vm extent changes
    let viewMoving = false;
    for (const k of ['s', 'ox', 'oy']) {
      const d = goal[k] - view[k];
      if (Math.abs(d) > (k === 's' ? 0.002 : 0.3)) { view[k] += d * Math.min(1, dt * 10); viewMoving = true; }
      else view[k] = goal[k];
    }
    const glowAnim = !o.reducedMotion && anim.hasGlowAnim();
    const v = anim.version();
    if (active || viewMoving || glowAnim || dirty || v !== lastVersion) {
      render();
      dirty = false;
      lastVersion = v;
    }
  }

  resize();

  return {
    kind: '2d',
    resize,
    frame,
    setOptions(p = {}) {
      Object.assign(o, p);
      if (p.maxDpr != null) resize();
      dirty = true;
    },
    setView(next, vo = {}) {
      const sizeChanged = next.width !== vm.width || next.height !== vm.height;
      vm = next;
      anim.setView(vm, vo);
      if (sizeChanged) {
        computeFit();
        if (vo.animate === false || o.reducedMotion) Object.assign(view, goal);
      }
      dirty = true;
    },
    setDrag(ids, dx = 0, dy = 0) { anim.setDrag(ids, dx, dy); dirty = true; },
    toTable(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const kx = W / r.width, ky = H / r.height;
      return { x: ((clientX - r.left) * kx - view.ox) / view.s, y: ((clientY - r.top) * ky - view.oy) / view.s };
    },
    fromTable(x, y) {
      const r = canvas.getBoundingClientRect();
      const kx = r.width / W, ky = r.height / H;
      return { x: r.left + (view.ox + x * view.s) * kx, y: r.top + (view.oy + y * view.s) * ky };
    },
    shake(ids) { anim.shake(ids); dirty = true; },
    pulse(ids) { anim.pulse(ids); dirty = true; },
    // extras (not part of the contract, handy for the UI)
    busy() { for (const st of anim.cards.values()) if (st.moving || st.flipping) return true; return false; },
    cardScreen(id, u = 0.5, v = 0.5) {
      const st = anim.get(id);
      return st ? this.fromTable(st.x + u * CARD_W, st.y + v * CARD_H) : null;
    },
    cardRect(id) { const st = anim.get(id); return st ? { x: st.x, y: st.y, w: CARD_W, h: CARD_H } : null; },
    destroy() {
      destroyed = true;
      if (ro) ro.disconnect();
      staticLayer = null;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
    },
  };
}
