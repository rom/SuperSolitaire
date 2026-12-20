// Shared animation state for the 2D and 3D table renderers.
//
// The animator owns the *displayed* state of every card: where it is now
// (tweening from its previous spot to the spot in the latest view model),
// how far it is flipped, whether it is lifted by a drag, shaking or pulsing,
// plus a small sparkle particle system. Renderers only read that state.

export const CARD_W = 1;
export const CARD_H = 1.4;

export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOutSine = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const GLOW_COLORS = {
  hint: [255, 204, 64],
  select: [64, 220, 255],
  target: [80, 240, 120],
  bad: [255, 64, 64],
};

export const SUIT_SYMBOL = { S: '\u2660', H: '\u2665', D: '\u2666', C: '\u2663' };

export function prefersReducedMotion() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
}

const SHAKE_TIME = 0.42;
const PULSE_TIME = 0.7;
const RETURN_TIME = 0.2;

export function createAnimator(getOpts) {
  const cards = new Map(); // id -> state
  let dragIds = new Set();
  let dragDX = 0, dragDY = 0;
  const sparkles = [];
  let time = 0;
  let order = []; // ids in draw order (rebuilt on demand)
  let orderDirty = true;
  let version = 0; // bumps whenever something visible changes

  const reduced = () => !!(getOpts().reducedMotion || prefersReducedMotion());

  function make(c) {
    const a = c.faceUp ? 0 : Math.PI;
    return {
      id: c.id, data: c,
      tx: c.x, ty: c.y, fx: c.x, fy: c.y, bx: c.x, by: c.y,
      mT: 0, mDelay: 0, mDur: 0, moving: false, dist: 0,
      a, a0: a, a1: a, fT: 0, fDelay: 0, fDur: 0, flipping: false,
      drag: 0, // 0..1 smoothed drag lift
      shakeT: 0, pulseT: 0,
      // displayed values
      x: c.x, y: c.y, arc: 0, scale: 1, started: false,
    };
  }

  function displayed(st) {
    const dragging = dragIds.has(st.id);
    return { x: st.bx + (dragging ? dragDX : 0), y: st.by + (dragging ? dragDY : 0) };
  }

  function setView(vm, o = {}) {
    const animate = o.animate !== false && !reduced();
    const duration = o.duration != null ? o.duration : 0.22;
    const stagger = o.stagger || 0;
    const seen = new Set();
    let k = 0;
    for (const c of vm.cards || []) {
      seen.add(c.id);
      let st = cards.get(c.id);
      if (!st) { st = make(c); cards.set(c.id, st); continue; }
      const prev = st.data;
      st.data = c;
      if (prev.z !== c.z || prev.pile !== c.pile || prev.index !== c.index) orderDirty = true;
      const changed = Math.abs(st.tx - c.x) > 1e-5 || Math.abs(st.ty - c.y) > 1e-5;
      const aTo = c.faceUp ? 0 : Math.PI;
      if (!animate) {
        st.tx = st.fx = st.bx = c.x; st.ty = st.fy = st.by = c.y;
        st.moving = false; st.arc = 0; st.started = false;
        st.a = st.a0 = st.a1 = aTo; st.flipping = false;
        if (dragIds.has(c.id) && changed) dragIds.delete(c.id);
        continue;
      }
      let delay = 0;
      if (changed) {
        const from = displayed(st);
        // a card that was being dragged and now lands elsewhere: absorb the offset
        if (dragIds.has(c.id)) { dragIds.delete(c.id); st.drag = Math.max(st.drag, 0.6); }
        delay = k * stagger;
        k++;
        st.fx = from.x; st.fy = from.y; st.tx = c.x; st.ty = c.y;
        st.bx = from.x; st.by = from.y;
        st.mT = 0; st.mDelay = delay; st.mDur = Math.max(0.05, duration);
        st.dist = Math.hypot(st.tx - st.fx, st.ty - st.fy);
        st.moving = true; st.started = delay <= 0;
        orderDirty = true;
      }
      if (Math.abs(st.a1 - aTo) > 1e-6) {
        st.a0 = st.a; st.a1 = aTo; st.fT = 0;
        st.fDelay = delay;
        st.fDur = Math.max(0.24, changed ? duration : 0.3);
        st.flipping = true;
      }
    }
    for (const id of [...cards.keys()]) if (!seen.has(id)) { cards.delete(id); dragIds.delete(id); orderDirty = true; }
    version++;
  }

  function setDrag(ids, dx = 0, dy = 0) {
    const next = new Set(ids || []);
    // cards released: fly back from their offset spot to their home
    for (const id of dragIds) {
      if (next.has(id)) continue;
      const st = cards.get(id);
      if (!st) continue;
      const fx = st.bx + dragDX, fy = st.by + dragDY;
      if (reduced()) continue;
      st.fx = fx; st.fy = fy; st.bx = fx; st.by = fy;
      st.mT = 0; st.mDelay = 0; st.mDur = RETURN_TIME + Math.min(0.15, Math.hypot(dragDX, dragDY) * 0.03);
      st.dist = 0; // no arc on the way back, it is already lifted
      st.moving = true; st.started = true;
    }
    if (next.size || dragIds.size) orderDirty = true;
    dragIds = next;
    dragDX = dx; dragDY = dy;
    version++;
  }

  function shake(ids) {
    for (const id of ids || []) { const st = cards.get(id); if (st) st.shakeT = reduced() ? 0 : SHAKE_TIME; }
    version++;
  }

  function pulse(ids) {
    for (const id of ids || []) {
      const st = cards.get(id);
      if (!st) continue;
      st.pulseT = reduced() ? 0 : PULSE_TIME;
      if (reduced()) continue;
      const n = 14;
      for (let i = 0; i < n; i++) {
        // spawn on the card's outline, moving outwards
        const ang = (i / n) * Math.PI * 2 + Math.random() * 0.4;
        const cx = st.x + CARD_W / 2, cy = st.y + CARD_H / 2;
        const ex = Math.cos(ang), ey = Math.sin(ang);
        const sx = cx + ex * CARD_W * 0.55, sy = cy + ey * CARD_H * 0.55;
        const sp = 0.6 + Math.random() * 1.1;
        sparkles.push({ x: sx, y: sy, vx: ex * sp, vy: ey * sp - 0.3, life: 0, max: 0.55 + Math.random() * 0.5, size: 0.06 + Math.random() * 0.07, hue: Math.random() < 0.7 ? 45 : 190, spin: Math.random() * 6 });
      }
    }
    if (sparkles.length > 400) sparkles.splice(0, sparkles.length - 400);
    version++;
  }

  // returns true while anything is in motion
  function update(dt) {
    dt = Math.min(dt, 0.1);
    time += dt;
    let active = false;
    for (const st of cards.values()) {
      const dragging = dragIds.has(st.id);
      if (st.moving) {
        active = true;
        st.mT += dt;
        const local = st.mT - st.mDelay;
        if (local <= 0) { st.bx = st.fx; st.by = st.fy; st.arc = 0; st.started = false; }
        else {
          if (!st.started) { st.started = true; orderDirty = true; }
          const p = Math.min(1, local / st.mDur);
          const e = easeOutCubic(p);
          st.bx = st.fx + (st.tx - st.fx) * e;
          st.by = st.fy + (st.ty - st.fy) * e;
          st.arc = Math.sin(Math.PI * Math.min(1, p * 1.08)) * clamp(0.25 + st.dist * 0.18, 0, 1);
          if (p >= 1) { st.moving = false; st.started = false; st.arc = 0; st.bx = st.tx; st.by = st.ty; orderDirty = true; }
        }
      }
      if (st.flipping) {
        active = true;
        st.fT += dt;
        const local = st.fT - st.fDelay;
        if (local > 0) {
          const p = Math.min(1, local / st.fDur);
          st.a = st.a0 + (st.a1 - st.a0) * easeInOutSine(p);
          if (p >= 1) { st.flipping = false; st.a = st.a1; }
        }
      }
      const dTarget = dragging ? 1 : 0;
      if (st.drag !== dTarget) {
        active = true;
        const rate = dragging ? 14 : 7;
        st.drag += (dTarget - st.drag) * Math.min(1, dt * rate);
        if (Math.abs(st.drag - dTarget) < 0.01) st.drag = dTarget;
      }
      let ox = 0;
      if (st.shakeT > 0) {
        active = true;
        st.shakeT = Math.max(0, st.shakeT - dt);
        const r = st.shakeT / SHAKE_TIME;
        ox = Math.sin((1 - r) * Math.PI * 9) * 0.09 * r;
      }
      let sc = 1;
      if (st.pulseT > 0) {
        active = true;
        st.pulseT = Math.max(0, st.pulseT - dt);
        const p = 1 - st.pulseT / PULSE_TIME;
        sc = 1 + Math.sin(Math.PI * p) * 0.12 * (1 - p * 0.3);
      }
      st.scale = sc;
      st.x = st.bx + (dragging ? dragDX : 0) + ox;
      st.y = st.by + (dragging ? dragDY : 0);
    }
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.life += dt;
      if (s.life >= s.max) { sparkles.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.vx *= 1 - dt * 2.2; s.vy = s.vy * (1 - dt * 2.2) + dt * 0.9;
      active = true;
    }
    return active;
  }

  // a draw layer per card: resting (0), flying (1), dragged (2)
  function layer(st) {
    if (dragIds.has(st.id) || st.drag > 0.02) return 2;
    if (st.moving && st.started) return 1;
    return 0;
  }

  function sorted() {
    if (orderDirty) {
      order = [...cards.values()];
      order.sort((a, b) => (layer(a) - layer(b)) || ((a.data.z || 0) - (b.data.z || 0)));
      orderDirty = false;
    }
    return order;
  }

  return {
    setView, setDrag, shake, pulse, update, sorted,
    get: (id) => cards.get(id),
    cards,
    sparkles,
    isDragged: (id) => dragIds.has(id),
    dragging: () => dragIds.size > 0,
    time: () => time,
    version: () => version,
    markOrder: () => { orderDirty = true; },
    hasGlowAnim() {
      for (const st of cards.values()) if (st.data.glow) return true;
      return false;
    },
  };
}

// a rounded rectangle path (works without ctx.roundRect)
export function rrect(g, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y);
  g.arcTo(x + w, y, x + w, y + r, r);
  g.lineTo(x + w, y + h - r);
  g.arcTo(x + w, y + h, x + w - r, y + h, r);
  g.lineTo(x + r, y + h);
  g.arcTo(x, y + h, x, y + h - r, r);
  g.lineTo(x, y + r);
  g.arcTo(x, y, x + r, y, r);
  g.closePath();
}

// the canvas pixel size we ask the card art for, quantized so resizes don't
// flood the art cache with near-identical bitmaps
export function quantizePx(px) {
  px = Math.max(24, px);
  const step = px < 96 ? 8 : px < 256 ? 16 : 32;
  return Math.ceil(px / step) * step;
}

// slot emblem: what to draw in an empty slot
export function slotEmblem(slot) {
  if (slot.kind === 'foundation') {
    if (slot.suit && SUIT_SYMBOL[slot.suit]) return { text: SUIT_SYMBOL[slot.suit], red: slot.suit === 'H' || slot.suit === 'D' };
    if (slot.empty === 'K') return { text: 'K' };
    return { text: 'A' };
  }
  if (slot.kind === 'stock') return { icon: slot.empty === 'none' ? 'none' : 'recycle' };
  if (slot.empty === 'K') return { text: 'K' };
  if (slot.empty === 'A') return { text: 'A' };
  if (slot.kind === 'cell') return { icon: 'cell' };
  return null;
}

// draw a slot emblem centred at (cx, cy) with size s (card width in px)
export function drawEmblem(g, em, cx, cy, s, alpha = 0.22) {
  if (!em) return;
  g.save();
  g.fillStyle = `rgba(255,255,255,${alpha})`;
  g.strokeStyle = `rgba(255,255,255,${alpha})`;
  if (em.text) {
    g.font = `700 ${Math.round(s * (em.text.length > 1 ? 0.3 : 0.5))}px Georgia, 'Times New Roman', serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (em.red) g.fillStyle = `rgba(255,170,170,${alpha * 1.1})`;
    g.fillText(em.text, cx, cy + s * 0.02);
  } else if (em.icon === 'recycle') {
    const r = s * 0.24;
    g.lineWidth = s * 0.055;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(cx, cy, r, -Math.PI * 0.35, Math.PI * 1.45);
    g.stroke();
    // arrow head at the end of the arc
    const ea = -Math.PI * 0.35;
    const ex = cx + Math.cos(ea) * r, ey = cy + Math.sin(ea) * r;
    const t = s * 0.11;
    g.beginPath();
    g.moveTo(ex + t * 0.9, ey - t * 0.15);
    g.lineTo(ex - t * 0.35, ey - t * 0.75);
    g.lineTo(ex - t * 0.25, ey + t * 0.55);
    g.closePath();
    g.fill();
  } else if (em.icon === 'none') {
    const r = s * 0.22;
    g.lineWidth = s * 0.05;
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(cx - r * 0.7, cy + r * 0.7); g.lineTo(cx + r * 0.7, cy - r * 0.7); g.stroke();
  } else if (em.icon === 'cell') {
    const r = s * 0.16;
    g.lineWidth = s * 0.035;
    g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath(); g.stroke();
  }
  g.restore();
}

// a cached soft sprite: a blurred rounded rectangle, used for shadows and glows
const spriteCache = new Map();
export function softSprite(w, h, r, blur, color) {
  w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); blur = Math.max(1, Math.round(blur));
  const key = `${w}x${h}r${Math.round(r)}b${blur}${color}`;
  let c = spriteCache.get(key);
  if (c) return c;
  if (spriteCache.size > 64) spriteCache.delete(spriteCache.keys().next().value);
  const pad = blur * 2;
  c = document.createElement('canvas');
  c.width = w + pad * 2; c.height = h + pad * 2;
  const g = c.getContext('2d');
  // draw the shape off-canvas and keep only its blurred shadow
  g.shadowColor = color;
  g.shadowBlur = blur;
  g.shadowOffsetX = c.width + 10;
  g.fillStyle = '#000';
  rrect(g, pad - c.width - 10, pad, w, h, r);
  g.fill();
  c.pad = pad;
  spriteCache.set(key, c);
  return c;
}

// slot signature for static-layer caching
export function slotsKey(vm) {
  let s = `${vm.width}x${vm.height}|`;
  for (const sl of vm.slots || []) s += `${sl.id},${sl.kind},${sl.x},${sl.y},${sl.w},${sl.h},${sl.label || ''},${sl.empty || ''},${sl.suit || ''},${sl.hint || ''};`;
  return s;
}

const SLOT_RADIUS = 0.075;
// an empty-slot well: inset shadow, dashed outline, emblem and label.
// s = px per unit, (ox, oy) = px offset of the table origin
export function drawSlot(g, sl, s, ox, oy) {
  const w = sl.w * s, h = Math.min(sl.h, sl.w * (CARD_H / CARD_W)) * s;
  const x = ox + sl.x * s, y = oy + sl.y * s;
  const r = SLOT_RADIUS * sl.w * s;
  g.save();
  // inset well
  rrect(g, x, y, w, h, r);
  g.fillStyle = 'rgba(0,0,0,0.16)';
  g.fill();
  g.save();
  rrect(g, x, y, w, h, r);
  g.clip();
  g.shadowColor = 'rgba(0,0,0,0.55)';
  g.shadowBlur = s * 0.06;
  g.shadowOffsetY = s * 0.015;
  g.lineWidth = s * 0.04;
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  rrect(g, x - s * 0.02, y - s * 0.02, w + s * 0.04, h + s * 0.04, r);
  g.stroke();
  g.restore();
  // dashed outline
  const inset = s * 0.03;
  g.setLineDash([s * 0.07, s * 0.05]);
  g.lineWidth = Math.max(1, s * 0.018);
  g.strokeStyle = sl.kind === 'foundation' ? 'rgba(255,236,190,0.38)' : 'rgba(255,255,255,0.28)';
  rrect(g, x + inset, y + inset, w - 2 * inset, h - 2 * inset, Math.max(0, r - inset));
  g.stroke();
  g.setLineDash([]);
  drawEmblem(g, slotEmblem(sl), x + w / 2, y + h / 2, w, sl.kind === 'foundation' ? 0.26 : 0.2);
  if (sl.label) {
    g.font = `600 ${Math.max(9, Math.round(s * 0.13))}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.fillText(String(sl.label), x + w / 2, y + h - s * 0.1, w * 0.9);
  }
  g.restore();
}

