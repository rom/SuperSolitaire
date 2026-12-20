// Level-win endings 11–20 (see endings1.js for the contract).
import { TAU, clamp, lerp, span, ease, glow, spotlight, rng, PALETTES, heartPoint } from './fx.js';
import { deck52, isRed } from './cards.js';
import { sky, sun, moon, sea, sand, palm, vignette, vgrad, woodFloor, bricks, rrect, cloud, shadow, bigText, stars, neonStroke } from './paint.js';
import { tr } from '../../i18n.js';

const card = (suit, rank) => ({ suit, rank });
export const SYM = { S: '\u2660', H: '\u2665', D: '\u2666', C: '\u2663' };

/** Warm living room wall + floor. */
export function livingRoom(g, W, H, u, t) {
  g.fillStyle = vgrad(g, 0, 0, 0, H, [[0, '#5c3a52'], [1, '#3a2235']]);
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,210,230,0.06)';
  for (let y = 20 * u, row = 0; y < H * 0.72; y += 60 * u, row++) for (let x = (row % 2) * 30 * u; x < W; x += 60 * u) {
    g.beginPath();
    g.ellipse(x, y, 9 * u, 14 * u, 0, 0, TAU);
    g.fill();
  }
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.fillRect(0, H * 0.52, W, H * 0.2);
  g.fillStyle = 'rgba(255,220,180,0.2)';
  g.fillRect(0, H * 0.52, W, 3 * u);
  woodFloor(g, W, H, H * 0.72, ['#7c4a28', '#341c0c']);
  glow(g, W * 0.12, H * 0.3, 300 * u, 'rgba(255,180,90,0.7)', 0.45 + 0.03 * Math.sin(t * 7));
}

/** Office break room: pale wall, floor, a wall clock and a plant. */
export function breakRoom(g, W, H, u, t) {
  g.fillStyle = vgrad(g, 0, 0, 0, H, [[0, '#c9d6dc'], [1, '#9fb1ba']]);
  g.fillRect(0, 0, W, H);
  g.fillStyle = vgrad(g, 0, H * 0.78, 0, H, [[0, '#8c9ca4'], [1, '#5d6b72']]);
  g.fillRect(0, H * 0.78, W, H * 0.22);
  const cx = W * 0.14, cy = H * 0.2, R = 50 * u;
  g.fillStyle = '#fff';
  g.strokeStyle = '#333';
  g.lineWidth = 6 * u;
  g.beginPath();
  g.arc(cx, cy, R, 0, TAU);
  g.fill();
  g.stroke();
  g.lineCap = 'round';
  g.lineWidth = 4 * u;
  const hA = t * 0.5, mA = t * 6;
  g.beginPath();
  g.moveTo(cx, cy);
  g.lineTo(cx + Math.sin(hA) * R * 0.5, cy - Math.cos(hA) * R * 0.5);
  g.moveTo(cx, cy);
  g.lineTo(cx + Math.sin(mA) * R * 0.8, cy - Math.cos(mA) * R * 0.8);
  g.stroke();
  const px = W * 0.06, py = H * 0.8;
  g.fillStyle = '#2f7a3a';
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.28 + Math.sin(t + i) * 0.03;
    g.save();
    g.translate(px, py - 60 * u);
    g.rotate(a);
    g.beginPath();
    g.ellipse(0, -60 * u, 12 * u, 60 * u, 0, 0, TAU);
    g.fill();
    g.restore();
  }
  g.fillStyle = '#c0643a';
  g.fillRect(px - 30 * u, py - 60 * u, 60 * u, 60 * u);
}

// ---------------------------------------------------------------------------
// 11. House of Cards — built card by card, toppled by a draught; the ace of hearts stands alone.
function drawFlat(S, g, x, y, h) {
  g.save();
  g.fillStyle = '#f4f1ea';
  g.shadowColor = 'rgba(0,0,0,0.3)';
  g.shadowBlur = 4;
  rrect(g, x - h * 0.55, y - 3 * S.u, h * 1.1, 6 * S.u, 2 * S.u);
  g.fill();
  g.restore();
  g.fillStyle = '#8a1f2c';
  g.fillRect(x - h * 0.5, y + 1 * S.u, h, 2 * S.u);
}

const houseOfCards = {
  id: 'house-of-cards',
  name: { en: 'House of Cards', sv: 'Korthus' },
  dur: 8,
  setup() {
    const d = deck52(11);
    const parts = [];
    for (let s = 0; s < 4; s++) {
      for (let k = 0; k < 4 - s; k++) {
        parts.push({ type: 'lean', s, k, side: -1 });
        parts.push({ type: 'lean', s, k, side: 1 });
      }
      for (let k = 0; k < 3 - s; k++) parts.push({ type: 'flat', s, k: k + 0.5 });
    }
    parts.forEach((p, i) => { p.c = d[i % 52]; p.i = i; });
    return { parts, fallen: false };
  },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    livingRoom(g, W, H, u, t);
    const ty = H * 0.82;
    g.fillStyle = vgrad(g, 0, ty, 0, ty + 30 * u, [[0, '#a0643a'], [1, '#5a3418']]);
    rrect(g, W * 0.18, ty, W * 0.64, 26 * u, 6 * u);
    g.fill();
    const w = Math.min(72 * u, W * 0.07), h = w * 1.4;
    const tentW = w * 1.15;
    const baseX = W / 2 - 1.5 * tentW;
    const pos = (p) => {
      const rowY = ty - p.s * (h * 0.95 + 4 * u);
      if (p.type === 'lean') return { x: baseX + (p.k + p.s * 0.5) * tentW + p.side * w * 0.26, y: rowY - h * 0.47, rot: -p.side * 0.32 };
      return { x: baseX + (p.k + p.s * 0.5) * tentW, y: rowY - h * 0.95 - 2 * u, rot: Math.PI / 2 };
    };
    const gust = 4.6;
    if (t > gust && !st.fallen) {
      st.fallen = true;
      S.cue('whoosh');
      S.shake(0.3);
      for (const p of st.parts) {
        const q = pos(p);
        Object.assign(p, { x: q.x, y: q.y, rot: q.rot, vx: (200 + Math.random() * 400) * u, vy: -(Math.random() * 300) * u, vr: (Math.random() - 0.3) * 8, rest: false });
      }
    }
    if (t > gust - 0.3 && t < gust + 1.2) {
      g.strokeStyle = 'rgba(255,255,255,0.35)';
      g.lineWidth = 2 * u;
      for (let i = 0; i < 8; i++) {
        const x = (((t - gust + 0.3) * 1.6 + i * 0.13) % 1.4) * W - W * 0.2;
        const y = H * (0.35 + i * 0.05);
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + 60 * u, y - 10 * u, x + 120 * u, y + 10 * u, x + 200 * u, y);
        g.stroke();
      }
    }
    for (const p of st.parts) {
      if (!st.fallen) {
        const k = span(t, 0.3 + p.i * 0.155, 0.7 + p.i * 0.155);
        if (k <= 0) continue;
        const q = pos(p);
        const e = ease.cubicOut(k);
        const x = lerp(p.i % 2 ? W * 1.1 : -w * 2, q.x, e), y = lerp(H * 0.2, q.y, e);
        if (k >= 1 && !p.placed) { p.placed = true; S.cue('card'); }
        if (p.type === 'flat') drawFlat(S, g, x, y, h);
        else S.cards.draw(g, p.c, x, y, w, { rot: lerp(3, q.rot, e), shadow: 0.5 });
      } else {
        if (!p.rest) {
          p.vy += 1500 * u * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          const floorY = (p.x > W * 0.18 && p.x < W * 0.82 ? ty - 6 * u : H * 0.95) - (p.i % 4) * 3 * u;
          if (p.y > floorY) { p.y = floorY; p.vy *= -0.25; p.vx *= 0.4; p.vr *= 0.3; if (Math.abs(p.vy) < 50 * u) p.rest = true; }
        }
        S.cards.draw(g, p.c, p.x, p.y, w, { rot: p.rot, skew: p.rest ? 0.55 : 0, shadow: 0.5 });
      }
    }
    if (st.fallen) {
      const k = ease.back(span(t, gust + 1.4, gust + 2.2));
      if (k > 0) {
        glow(gf, W / 2, ty - h * 0.8, h * 1.4, '#ff5a7a', 0.45 * k);
        S.cards.draw(gf, card('H', 1), W / 2, ty - h * 0.56 * k, w * 1.25, { alpha: clamp(k, 0, 1), shadow: 1, skew: 1 - clamp(k, 0, 1) });
        if (!st.star && k > 0.9) { st.star = true; S.cue('chime'); S.fxf.burst(W / 2, ty - h * 0.6, 30, { kind: 'star', colors: ['#fff', '#ffd1dc'], speed: 300 * u, life: 1, size: 5 * u, g: 0 }); }
      }
    }
    vignette(gf, W, H, 0.5);
  },
};

// ---------------------------------------------------------------------------
// 12. Water Cooler Falls — the office water cooler glugs and pours a waterfall of cards.
const cooler = {
  id: 'water-cooler-falls',
  name: { en: 'Water Cooler Falls', sv: 'Vattenautomatens fall' },
  dur: 7.5,
  setup() { return { d: deck52(12), stream: [], n: 0, pile: 0 }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    breakRoom(g, W, H, u, t);
    const cx = W * 0.62, base = H * 0.84;
    const bw = 130 * u, bh = 250 * u;
    shadow(g, cx, base, bw * 0.8, 14 * u, 0.4);
    g.fillStyle = vgrad(g, cx - bw / 2, 0, cx + bw / 2, 0, [[0, '#cfd6da'], [0.4, '#ffffff'], [1, '#a8b2b8']]);
    rrect(g, cx - bw / 2, base - bh, bw, bh, 10 * u);
    g.fill();
    g.fillStyle = '#3d4a52';
    rrect(g, cx - bw * 0.3, base - bh * 0.62, bw * 0.6, bh * 0.12, 6 * u);
    g.fill();
    g.fillStyle = '#2f80d0';
    g.fillRect(cx - bw * 0.22, base - bh * 0.6, 18 * u, 22 * u);
    g.fillStyle = '#d0302f';
    g.fillRect(cx + bw * 0.1, base - bh * 0.6, 18 * u, 22 * u);
    const glug = Math.max(0, Math.sin(t * 9)) * (t > 0.6 && t < 6 ? 1 : 0);
    const by = base - bh;
    g.fillStyle = 'rgba(160,210,255,0.45)';
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 2 * u;
    rrect(g, cx - bw * 0.42, by - bh * 0.8 - glug * 3 * u, bw * 0.84, bh * 0.72, 30 * u);
    g.fill();
    g.stroke();
    g.fillRect(cx - 16 * u, by - bh * 0.1, 32 * u, bh * 0.1);
    const level = 1 - span(t, 0.6, 6.5) * 0.7;
    g.fillStyle = 'rgba(60,140,230,0.55)';
    g.fillRect(cx - bw * 0.4, by - bh * 0.1 - bh * 0.68 * level, bw * 0.8, bh * 0.68 * level);
    if (glug > 0.8 && Math.random() < 0.5) S.fx.add({ kind: 'bubble', x: cx + (Math.random() - 0.5) * 30 * u, y: by - bh * 0.12, vx: 0, vy: -200 * u, g: 0, drag: 0.5, size: (4 + Math.random() * 8) * u, life: 0.6, color: 'rgba(255,255,255,0.9)' });
    const sx = cx - bw * 0.22 + 9 * u, sy = base - bh * 0.6 + 22 * u;
    const rate = S.reduced ? 6 : 14;
    while (st.n < Math.min(80, Math.floor(Math.max(0, t - 0.8) * rate)) && t < 6.2) {
      st.stream.push({ c: st.d[st.n % 52], x: sx, y: sy, vx: -(160 + Math.random() * 120) * u, vy: -40 * u, r: 0, vr: (Math.random() - 0.5) * 6, f: Math.random() });
      st.n++;
    }
    const floor = H * 0.94;
    const pileX = W * 0.4;
    for (const c of st.stream) {
      if (c.rest) continue;
      c.vy += 1400 * u * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.r += c.vr * dt;
      c.f += dt * 2;
      const top = floor - Math.min(st.pile, 60) * 1.6 * u * Math.max(0, 1 - Math.abs(c.x - pileX) / (220 * u));
      if (c.y > top) { c.rest = true; c.y = top; st.pile++; S.fx.burst(c.x, c.y, 3, { kind: 'drop', colors: ['#bfe6ff'], speed: 200 * u, angle: -Math.PI / 2, spread: 2, life: 0.5, size: 2 * u, g: 1.3 }); }
    }
    g.fillStyle = 'rgba(120,190,255,0.3)';
    g.beginPath();
    g.ellipse(pileX, floor + 4 * u, (60 + Math.min(st.pile, 60) * 4) * u, 16 * u, 0, 0, TAU);
    g.fill();
    for (const c of st.stream) if (c.rest) S.cards.draw(g, c.c, c.x, c.y, 56 * u, { rot: c.r, skew: 0.6, flip: c.f > 1 ? 1 : 0, shadow: 0.3 });
    for (const c of st.stream) if (!c.rest) S.cards.draw(gf, c.c, c.x, c.y, 56 * u, { rot: c.r, flip: c.f, shadow: 0.4 });
    if (t > 0.8 && t < 6.2) S.fxf.emit(80, dt, () => ({ kind: 'drop', x: sx, y: sy, vx: -(140 + Math.random() * 160) * u, vy: -20 * u, g: 1.2, drag: 0, size: 3 * u, life: 0.8, color: 'rgba(150,210,255,0.9)' }));
    vignette(gf, W, H, 0.35);
  },
};

// ---------------------------------------------------------------------------
// 13. Paper Butterflies — cards spread their halves like wings and flutter over the café garden.
function butterfly(S, g, c, x, y, w, heading, flap, alpha = 1) {
  const h = w * 1.4;
  const img = S.cards.img(c, w, false);
  g.save();
  g.translate(x, y);
  g.rotate(heading);
  g.globalAlpha = alpha;
  const open = 0.15 + 0.85 * Math.abs(Math.cos(flap));
  for (const sd of [-1, 1]) {
    g.save();
    g.scale(open, 1);
    g.beginPath();
    g.rect(sd < 0 ? -w / 2 : 0, -h / 2, w / 2, h);
    g.clip();
    g.drawImage(img, -w / 2, -h / 2, w, h);
    g.restore();
  }
  g.fillStyle = '#2a1a10';
  rrect(g, -w * 0.05, -h * 0.42, w * 0.1, h * 0.84, w * 0.05);
  g.fill();
  g.strokeStyle = '#2a1a10';
  g.lineWidth = w * 0.02;
  g.beginPath();
  g.moveTo(0, -h * 0.42);
  g.quadraticCurveTo(-w * 0.1, -h * 0.6, -w * 0.18, -h * 0.62);
  g.moveTo(0, -h * 0.42);
  g.quadraticCurveTo(w * 0.1, -h * 0.6, w * 0.18, -h * 0.62);
  g.stroke();
  g.restore();
}

const butterflies = {
  id: 'paper-butterflies',
  name: { en: 'Paper Butterflies', sv: 'Pappersfjärilar' },
  dur: 7.5,
  setup() {
    const r = rng(13);
    const d = deck52(13);
    return { bs: Array.from({ length: 16 }, (_, i) => ({ c: d[i], x0: r(), ph: r() * TAU, sp: 0.6 + r() * 0.6, amp: 0.1 + r() * 0.15, born: 0.3 + i * 0.22, fl: 9 + r() * 5 })) };
  },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    sky(g, W, H, [[0, '#8fd3ff'], [0.7, '#e6f6ff'], [1, '#f6efe0']]);
    sun(g, W * 0.15, H * 0.16, 50 * u, '#fffbe6', '#ffe08a');
    cloud(g, W * 0.6 + t * 8 * u, H * 0.2, 50 * u, 0.9);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i % 2 ? '#ffffff' : '#2e8b6a';
      const x0 = (i / 12) * W, x1 = ((i + 1) / 12) * W;
      g.beginPath();
      g.moveTo(x0, 0);
      g.lineTo(x1, 0);
      g.lineTo(x1, H * 0.06);
      g.quadraticCurveTo((x0 + x1) / 2, H * 0.1, x0, H * 0.06);
      g.closePath();
      g.fill();
    }
    const r = rng(5);
    for (let i = 0; i < 9; i++) {
      const px = ((i + 0.5) / 9) * W, py = H * 0.93;
      g.fillStyle = '#3d8b3d';
      g.beginPath();
      g.ellipse(px, py - 70 * u, 55 * u, 34 * u, 0, 0, TAU);
      g.fill();
      for (let k = 0; k < 7; k++) {
        const fx = px + (r() - 0.5) * 90 * u, fy = py - 70 * u + (r() - 0.5) * 50 * u;
        g.fillStyle = ['#ff6b9a', '#ffd23f', '#ffffff', '#b06bff'][k % 4];
        for (let p = 0; p < 5; p++) {
          g.beginPath();
          g.arc(fx + Math.cos(p * 1.26) * 7 * u, fy + Math.sin(p * 1.26) * 7 * u, 5 * u, 0, TAU);
          g.fill();
        }
        g.fillStyle = '#ffb000';
        g.beginPath();
        g.arc(fx, fy, 4 * u, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#c0643a';
      g.beginPath();
      g.moveTo(px - 40 * u, py - 50 * u);
      g.lineTo(px + 40 * u, py - 50 * u);
      g.lineTo(px + 30 * u, py + 20 * u);
      g.lineTo(px - 30 * u, py + 20 * u);
      g.closePath();
      g.fill();
    }
    for (const b of st.bs) {
      const a = t - b.born;
      if (a < 0) continue;
      const k = Math.min(1, a / 2);
      const x = (b.x0 * 0.8 + 0.1) * W + Math.sin(a * b.sp + b.ph) * W * b.amp;
      const y = lerp(H * 0.85, H * (0.3 + 0.4 * ((b.ph / TAU) % 1)), ease.out(k)) + Math.sin(a * 2.3 + b.ph) * 30 * u;
      const heading = clamp(Math.cos(a * b.sp + b.ph) * b.sp * 0.4, -0.5, 0.5);
      butterfly(S, b.ph > Math.PI ? gf : g, b.c, x, y, 64 * u, heading, a * b.fl, clamp(a * 3, 0, 1));
    }
    S.fx.emit(10, dt, () => ({ kind: 'petal', x: Math.random() * W, y: -10, vx: 30 * u, vy: 40 * u, g: 0.1, drag: 0.2, size: 6 * u, life: 6, color: ['#ffc2d6', '#ffffff', '#ffe08a'][(Math.random() * 3) | 0] }));
    vignette(gf, W, H, 0.25);
  },
};

// ---------------------------------------------------------------------------
// 14. Beach Fireworks — rockets over the night sea burst into sparks and spinning cards.
const beachFireworks = {
  id: 'beach-fireworks',
  name: { en: 'Fireworks on the Beach', sv: 'Fyrverkerier på stranden' },
  dur: 8,
  setup() { return { rockets: [], n: 0, cards: [], d: deck52(14) }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    const hz = H * 0.6;
    sky(g, W, H, [[0, '#030616'], [0.6, '#14204a']], 0, hz);
    stars(g, W, hz, 200, t, 14);
    moon(g, W * 0.82, H * 0.14, 34 * u);
    sea(g, W, H, hz, t, { top: '#13254a', bot: '#050a18', sx: W * 0.82, glint: '#cfe0ff', haze: 'rgba(120,150,255,0.2)' });
    sand(g, W, H, H * 0.86, t, u);
    g.fillStyle = 'rgba(0,0,30,0.45)';
    g.fillRect(0, H * 0.86, W, H * 0.14);
    palm(g, W * 0.04, H * 0.95, H * 0.55, 0.3, t, '#050a12');
    palm(g, W * 0.97, H * 0.95, H * 0.45, -0.3, t, '#050a12');
    const every = S.reduced ? 1.2 : 0.55;
    while (st.n * every < Math.min(t, 6.5)) {
      const x = W * (0.15 + ((st.n * 0.37) % 0.7));
      st.rockets.push({ x, y: H * 0.88, vy: -(900 + (st.n % 3) * 120) * u, vx: (Math.random() - 0.5) * 80 * u, fuse: 0.75 + (st.n % 4) * 0.08, age: 0, col: PALETTES.party[st.n % 7] });
      st.n++;
      S.cue('launch');
    }
    for (const r of st.rockets) {
      r.age += dt;
      r.vy += 500 * u * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      S.fx.add({ kind: 'ember', x: r.x, y: r.y, vx: 0, vy: 30 * u, g: 0, drag: 0, size: 2 * u, life: 0.5, color: '#ffcf8a' });
      if (r.age > r.fuse) {
        r.done = true;
        S.fx.firework(r.x, r.y, { colors: [r.col, '#ffffff', PALETTES.party[(st.n + 3) % 7]], speed: 300 * u, n: 70 });
        S.cue('firework');
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + Math.random();
          st.cards.push({ c: st.d[(st.n * 6 + i) % 52], x: r.x, y: r.y, vx: Math.cos(a) * 260 * u, vy: Math.sin(a) * 260 * u, r: 0, vr: (Math.random() - 0.5) * 10, age: 0 });
        }
      }
    }
    st.rockets = st.rockets.filter((r) => !r.done);
    for (const c of st.cards) {
      c.age += dt;
      c.vx *= Math.exp(-dt * 1.2);
      c.vy = c.vy * Math.exp(-dt * 1.2) + 260 * u * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.r += c.vr * dt;
      const a = clamp(2.5 - c.age, 0, 1);
      if (a > 0) S.cards.draw(gf, c.c, c.x, c.y, 40 * u, { rot: c.r, flip: c.age * 2, alpha: a, glow: 'rgba(255,230,180,0.8)' });
    }
    st.cards = st.cards.filter((c) => c.age < 2.5);
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const p of S.fx.list) {
      if (p.kind !== 'spark' || p.y > hz) continue;
      const ry = hz + (hz - p.y) * 0.35;
      if (ry > H * 0.86) continue;
      g.globalAlpha = 0.14;
      g.fillStyle = p.color;
      g.fillRect(p.x - 1, ry, 2, 6 * u);
    }
    g.restore();
  },
};

// ---------------------------------------------------------------------------
// 15. Neon Cascade — neon card outlines flicker on, one after another, down the bar's brick wall.
const neon = {
  id: 'neon-cascade',
  name: { en: 'Neon Cascade', sv: 'Neonkaskad' },
  dur: 7.5,
  setup() { return { d: deck52(15) }; },
  draw(S, st, t) {
    const { g, gf, W, H, u } = S;
    bricks(g, W, H, 0, H, '#3a1c22', '#120709', u);
    g.fillStyle = 'rgba(5,0,15,0.6)';
    g.fillRect(0, 0, W, H);
    const cols = Math.max(5, Math.floor(W / (130 * u)));
    const cw = W / cols;
    const w = cw * 0.58, h = w * 1.4;
    const rows = Math.max(3, Math.floor(H / (h * 1.2)));
    const pal = ['#ff3cac', '#00f0ff', '#faff00', '#7bff4a', '#b026ff', '#ff8c42'];
    let i = 0;
    for (let rI = 0; rI < rows; rI++) {
      for (let cI = 0; cI < cols; cI++, i++) {
        const diag = rI + cI;
        const on = t - 0.3 - diag * 0.18;
        if (on < 0) continue;
        const flick = on < 0.25 ? (Math.random() < 0.5 ? 0.2 : 1) : 0.85 + 0.15 * Math.sin(t * 20 + i);
        const x = (cI + 0.5) * cw, y = (rI + 0.5) * (H / rows);
        const col = pal[diag % pal.length];
        const c = st.d[i % 52];
        neonStroke(g, col, 2.2 * u, () => rrect(g, x - w / 2, y - h / 2, w, h, w * 0.12), flick);
        g.save();
        g.globalAlpha = flick;
        bigText(g, SYM[c.suit], x, y, h * 0.42, col, { glow: col, font: 'serif' });
        g.restore();
        const wave = Math.max(0, 1 - Math.abs(((t * 1.6) % 5) - diag * 0.3) * 2);
        if (wave > 0) glow(g, x, y, w * 1.2, col, wave * 0.5);
      }
    }
    if (t > 3.2) {
      const fl = t < 3.9 ? (Math.random() < 0.6 ? 1 : 0.2) : 0.9 + 0.1 * Math.sin(t * 9);
      g.fillStyle = 'rgba(0,0,0,0.6)';
      rrect(g, W * 0.2, H * 0.42, W * 0.6, H * 0.22, 20 * u);
      g.fill();
      neonStroke(g, '#ff3cac', 3 * u, () => rrect(g, W * 0.2, H * 0.42, W * 0.6, H * 0.22, 20 * u), fl);
      g.save();
      g.globalAlpha = fl;
      bigText(g, tr({ en: 'WINNER', sv: 'VINNARE' }), W / 2, H * 0.53, Math.min(H * 0.14, W * 0.09), '#fff', { glow: '#00f0ff', stroke: '#00f0ff' });
      g.restore();
      if (!st.buzz) { st.buzz = true; S.cue('buzz'); }
    }
    vignette(gf, W, H, 0.6);
  },
};

// ---------------------------------------------------------------------------
// 16. High Dive — cards dive off the resort tower with somersaults; the judges hold up tens.
const highDive = {
  id: 'high-dive',
  name: { en: 'High Dive', sv: 'Höga hopp' },
  dur: 8,
  setup() { return { d: deck52(16), splashT: [] }; },
  draw(S, st, t) {
    const { g, gf, W, H, u } = S;
    sky(g, W, H, [[0, '#4aa8ff'], [0.7, '#bfe6ff']]);
    sun(g, W * 0.85, H * 0.3, 50 * u, '#fffbe6', '#ffd34d');
    cloud(g, W * 0.4 + t * 8 * u, H * 0.3, 50 * u, 0.9);
    const py = H * 0.74;
    g.fillStyle = '#f0e6d0';
    g.fillRect(0, py - 10 * u, W, 14 * u);
    g.fillStyle = vgrad(g, 0, py, 0, H, [[0, '#3ad0f0'], [1, '#0a6aa0']]);
    g.fillRect(0, py, W, H - py);
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 2 * u;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      for (let x = 0; x <= W; x += 20 * u) g.lineTo(x, py + 8 * u + i * 22 * u + Math.sin(x * 0.02 + t * 2 + i) * 3 * u);
      g.stroke();
    }
    const tx = W * 0.14, topY = H * 0.3;
    g.fillStyle = '#d9dde2';
    g.fillRect(tx - 20 * u, topY, 40 * u, py - topY);
    g.strokeStyle = '#9aa3ab';
    g.lineWidth = 4 * u;
    for (let y = topY + 30 * u; y < py; y += 40 * u) { g.beginPath(); g.moveTo(tx + 20 * u, y); g.lineTo(tx + 44 * u, y); g.stroke(); }
    const bend = Math.sin(t * 12) * 3 * u * (t < 6 ? 1 : 0);
    g.fillStyle = '#2b6fd6';
    g.beginPath();
    g.moveTo(tx, topY);
    g.lineTo(tx + 170 * u, topY + bend);
    g.lineTo(tx + 170 * u, topY + 10 * u + bend);
    g.lineTo(tx, topY + 10 * u);
    g.closePath();
    g.fill();
    const w = 66 * u;
    for (let i = 0; i < 6; i++) {
      const a = t - (0.4 + i * 0.85);
      if (a < 0) continue;
      const k = clamp(a / 1.1, 0, 1);
      const x0 = tx + 160 * u, y0 = topY - w * 0.7;
      const x1 = W * (0.4 + i * 0.07), y1 = py + 20 * u;
      const x = lerp(x0, x1, k);
      const y = lerp(y0, y1, k) - Math.sin(k * Math.PI) * H * 0.16;
      if (k < 1) S.cards.draw(g, st.d[i], x, y, w, { rot: k * TAU * (1 + (i % 2)), flip: k * (i % 3 === 0 ? 2 : 0), shadow: 0.4 });
      else if (!st.splashT[i]) {
        st.splashT[i] = t;
        S.cue('splash');
        S.fxf.burst(x1, py + 6 * u, 26, { kind: 'drop', colors: ['#ffffff', '#cfefff'], speed: 520 * u, angle: -Math.PI / 2, spread: 1.2, life: 1, size: 3.5 * u, g: 1.2 });
      }
      if (st.splashT[i]) {
        const sa = t - st.splashT[i];
        if (sa < 1.5) {
          g.strokeStyle = `rgba(255,255,255,${0.8 * (1 - sa / 1.5)})`;
          g.lineWidth = 3 * u;
          g.beginPath();
          g.ellipse(x1, py + 10 * u, (20 + sa * 90) * u, (5 + sa * 14) * u, 0, 0, TAU);
          g.stroke();
        }
      }
    }
    const jk = ease.back(span(t, 5.8, 6.4));
    if (jk > 0) {
      ['S', 'H', 'D'].forEach((s, i) => {
        const jx = W * (0.62 + i * 0.12), jy = H * 1.05 - jk * H * 0.38;
        gf.fillStyle = '#7a4a24';
        gf.fillRect(jx - 5 * u, jy, 10 * u, H * 0.4);
        S.cards.draw(gf, card(s, 10), jx, jy - 20 * u, 90 * u, { rot: (i - 1) * 0.08, shadow: 1 });
      });
      if (!st.judged) { st.judged = true; S.cue('applause'); S.fxf.burst(W * 0.74, H * 0.6, 60, { speed: 500 * u, life: 2.4, size: 9 * u }); }
    }
  },
};

// ---------------------------------------------------------------------------
// 17. Spotlight Galaxy — two spiral arms of cards wheel around a blazing core.
const galaxy = {
  id: 'spotlight-galaxy',
  name: { en: 'Spotlight Galaxy', sv: 'Strålkastargalax' },
  dur: 7.5,
  setup() { return { d: deck52(17) }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    sky(g, W, H, [[0, '#05030f'], [1, '#160a2a']]);
    stars(g, W, H, 320, t, 17);
    const cx = W / 2, cy = H * 0.56;
    S.cam.r = t * 0.015;
    S.cam.z = 1.05 + ease.inout(span(t, 0, 7)) * 0.1;
    glow(g, cx - 120 * u, cy - 40 * u, 420 * u, 'rgba(160,60,255,0.6)', 0.35);
    glow(g, cx + 140 * u, cy + 50 * u, 380 * u, 'rgba(40,160,255,0.6)', 0.3);
    glow(g, cx, cy, 200 * u, 'rgba(255,220,160,1)', 0.7 + 0.1 * Math.sin(t * 4));
    const form = ease.cubicOut(span(t, 0, 2.2));
    const R = Math.min(W, H) * 0.55;
    const n = S.reduced ? 26 : 52;
    for (let i = 0; i < n; i++) {
      const q = Math.floor(i / 2) / (n / 2);
      const a = (i % 2) * Math.PI + q * 4.2 + t * 0.6 * (1.2 - q * 0.6);
      const rad = (0.08 + q * 0.92) * R * form;
      S.cards.draw(Math.sin(a) > 0 ? gf : g, st.d[i % 52], cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.55, (24 + q * 52) * u, { rot: a + Math.PI / 2, flip: (t * 0.4 + q * 2) % 2, alpha: form * (0.5 + 0.5 * q), shadow: 0 });
    }
    spotlight(gf, W * 0.2, -10, -0.4, H * 1.2, W * 0.3, 'rgba(255,255,255,0.08)');
    spotlight(gf, W * 0.8, -10, 0.4, H * 1.2, W * 0.3, 'rgba(255,255,255,0.08)');
    S.fx.emit(20, dt, () => {
      const a = Math.random() * TAU;
      return { kind: 'star', x: cx + Math.cos(a) * 20 * u, y: cy + Math.sin(a) * 10 * u, vx: Math.cos(a) * 200 * u, vy: Math.sin(a) * 110 * u, g: 0, drag: 0.4, size: 3 * u, life: 2, color: '#fff2cc' };
    });
    vignette(gf, W, H, 0.6);
  },
};

// ---------------------------------------------------------------------------
// 18. Hearts Aflutter — red cards fly in to trace a heart that beats.
const cardHeart = {
  id: 'card-heart',
  name: { en: 'Hearts Aflutter', sv: 'Hjärtklappning' },
  dur: 7.5,
  setup() { return { reds: deck52(18).filter(isRed) }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    livingRoom(g, W, H, u, t);
    g.fillStyle = 'rgba(40,0,20,0.45)';
    g.fillRect(0, 0, W, H);
    const r = rng(18);
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = r() * H * 0.7, s = (20 + r() * 50) * u;
      glow(g, x + Math.sin(t * 0.5 + i) * 10 * u, y, s, ['#ff7aa0', '#ffd08a', '#ff4f6d'][i % 3], 0.2 + 0.1 * Math.sin(t + i));
    }
    const cx = W / 2, cy = H * 0.56;
    const s = Math.min(W, H) * 0.34;
    const n = 26;
    const beat = t > 3.4 ? 1 + 0.06 * Math.pow(Math.max(0, Math.sin(t * 7)), 8) + 0.04 * Math.pow(Math.max(0, Math.sin(t * 7 - 0.9)), 8) : 1;
    if (t > 3.4) glow(g, cx, cy, s * 1.6, '#ff3366', 0.35 * beat);
    for (let i = 0; i < n; i++) {
      const [hx, hy] = heartPoint(i / n, s * beat);
      const [nx, ny] = heartPoint((i + 0.5) / n, s * beat);
      const k = ease.cubicOut(span(t, 0.2 + i * 0.1, 1.0 + i * 0.1));
      if (k <= 0) continue;
      const sx = cx + (i % 2 ? 1 : -1) * W * 0.7, sy = H * (0.1 + (i % 5) * 0.2);
      S.cards.draw(g, st.reds[i % st.reds.length], lerp(sx, cx + hx, k), lerp(sy, cy + hy, k), 60 * u, { rot: lerp(4, Math.atan2(ny - hy, nx - hx), k), shadow: 0.6 });
    }
    const ak = span(t, 3.4, 4.2);
    if (ak > 0) {
      S.cards.draw(gf, card('H', 1), cx, cy, 120 * u * beat, { flip: 1 - ease.inout(ak), shadow: 1 });
      if (!st.boom && ak >= 1) { st.boom = true; S.cue('chime'); S.fxf.burst(cx, cy, 50, { kind: 'heart', colors: PALETTES.red, speed: 500 * u, life: 2.4, size: 16 * u, g: 0.2 }); }
    }
    if (t > 4) S.fxf.emit(6, dt, () => ({ kind: 'heart', x: Math.random() * W, y: H + 10, vx: 0, vy: -(60 + Math.random() * 60) * u, g: -0.02, drag: 0, size: (8 + Math.random() * 10) * u, life: 6, color: PALETTES.red[(Math.random() * 3) | 0] }));
    vignette(gf, W, H, 0.5);
  },
};

// ---------------------------------------------------------------------------
// 19. Office Tornado — sticky notes, memos and the whole deck whirl up in a twister.
const tornado = {
  id: 'office-tornado',
  name: { en: 'Office Tornado', sv: 'Kontorstornado' },
  dur: 7.5,
  setup() {
    const r = rng(19);
    const d = deck52(19);
    const bits = [];
    for (let i = 0; i < 64; i++) bits.push({ kind: i % 4 === 0 ? 'note' : i % 4 === 1 ? 'paper' : 'card', c: d[i % 52], h: r(), a: r() * TAU, sp: 2 + r() * 2, col: ['#ffe066', '#ff9ecf', '#9be7ff', '#b6f09c'][i % 4] });
    return { bits };
  },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    breakRoom(g, W, H, u, t);
    const spin = ease.in(span(t, 0, 1.5));
    const lift = ease.in(span(t, 5.6, 7.2));
    const baseX = W * 0.5 + Math.sin(t * 0.9) * W * 0.06, baseY = H * 0.9 - lift * H;
    const topH = H * 0.8;
    g.save();
    g.globalAlpha = 0.25 * spin;
    g.fillStyle = 'rgba(200,210,220,0.6)';
    for (let k = 0; k < 18; k++) {
      const q = k / 18;
      const rw = (30 + q * q * 330) * u;
      g.beginPath();
      g.ellipse(baseX + Math.sin(t * 2 + q * 4) * 40 * u * q, baseY - q * topH, rw, rw * 0.18, 0, 0, TAU);
      g.fill();
    }
    g.restore();
    for (const b of st.bits) {
      const q = b.h;
      const ang = b.a + t * b.sp * (1.5 - q * 0.6) * spin;
      const rw = (30 + q * q * 330) * u * (0.4 + 0.6 * spin);
      const x = baseX + Math.cos(ang) * rw + Math.sin(t * 2 + q * 4) * 40 * u * q;
      const y = baseY - q * topH * spin + Math.sin(ang) * rw * 0.18;
      const gg = Math.sin(ang) > 0 ? gf : g;
      if (b.kind === 'card') S.cards.draw(gg, b.c, x, y, 46 * u, { rot: ang, flip: ang / Math.PI, shadow: 0.3 });
      else {
        gg.save();
        gg.translate(x, y);
        gg.rotate(ang * 1.3);
        gg.scale(Math.cos(ang * 2), 1);
        gg.fillStyle = b.kind === 'note' ? b.col : '#fbfbf7';
        const hh = b.kind === 'note' ? 22 : 30;
        gg.fillRect(-22 * u, -hh * u, 44 * u, hh * 2 * u);
        if (b.kind === 'paper') {
          gg.fillStyle = 'rgba(0,0,0,0.25)';
          for (let l = 0; l < 6; l++) gg.fillRect(-16 * u, (-22 + l * 8) * u, 32 * u, 1.5 * u);
        }
        gg.restore();
      }
    }
    if (t > 6) S.fxf.emit(30, dt, () => ({ kind: 'confetti', x: Math.random() * W, y: -10, vx: 0, vy: 100 * u, g: 0.3, size: 10 * u, life: 4, color: ['#ffe066', '#ff9ecf', '#9be7ff', '#ffffff'][(Math.random() * 4) | 0] }));
    S.fx.emit(20 * spin, dt, () => ({ kind: 'smoke', x: baseX + (Math.random() - 0.5) * 100 * u, y: baseY, vx: (Math.random() - 0.5) * 80 * u, vy: -20 * u, g: 0, drag: 0.3, size: 30 * u, life: 1.6, color: 'rgba(160,160,170,0.9)' }));
    if (t > 0.3 && t < 5.5) S.shake(0.08);
    vignette(gf, W, H, 0.4);
  },
};

// ---------------------------------------------------------------------------
// 20. Jackpot! — Goldie the high roller pulls the lever: three aces and a shower of gold.
const jackpot = {
  id: 'jackpot',
  name: { en: 'Jackpot!', sv: 'Jackpott!' },
  dur: 8,
  setup(S) {
    S.useScene('cafe', { night: true });
    const gol = S.actor('goldie', { x: 0.24, y: 1.03, h: 0.86, table: true });
    gol.ch.setMood('excited');
    return { gol, d: deck52(20), stops: [2.0, 2.6, 3.2], done: [false, false, false] };
  },
  async script(S, st) {
    const c = st.gol.ch;
    await S.wait(0.4);
    c.play('point');
    await S.wait(3.2);
    c.play('cheer');
    await S.wait(1.6);
    c.say({ en: 'Now THAT is a jackpot, darling!', sv: 'DET kallar jag jackpott, älskling!' }, 2600);
    c.play('celebrate');
  },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    g.fillStyle = 'rgba(20,6,0,0.35)';
    g.fillRect(0, 0, W, H);
    const mx = W * 0.66, my = H * 0.58;
    const mw = Math.min(W * 0.42, 520 * u), mh = mw * 1.0;
    const x0 = mx - mw / 2, y0 = my - mh / 2;
    glow(g, mx, my, mw, '#ffd447', 0.3 + 0.1 * Math.sin(t * 5));
    g.fillStyle = vgrad(g, x0, 0, x0 + mw, 0, [[0, '#7a0f18'], [0.5, '#d42a3a'], [1, '#7a0f18']]);
    rrect(g, x0, y0, mw, mh, mw * 0.08);
    g.fill();
    g.lineWidth = 8 * u;
    g.strokeStyle = '#ffd447';
    g.stroke();
    g.fillStyle = vgrad(g, 0, y0 - mh * 0.1, 0, y0 + mh * 0.14, [[0, '#ffe68a'], [1, '#d99a20']]);
    rrect(g, x0 + mw * 0.08, y0 - mh * 0.1, mw * 0.84, mh * 0.24, mw * 0.06);
    g.fill();
    bigText(g, tr({ en: 'JACKPOT', sv: 'JACKPOTT' }), mx, y0 + mh * 0.04, mh * 0.12, '#b0101e', { stroke: '#fff7d0' });
    for (let i = 0; i < 22; i++) {
      const bx = x0 + mw * 0.1 + (i / 21) * mw * 0.8;
      const on = (Math.floor(t * 12) + i) % 3 === 0 || t > 3.3;
      g.fillStyle = on ? '#fff6c0' : '#7a5a10';
      g.beginPath();
      g.arc(bx, y0 - mh * 0.07, 5 * u, 0, TAU);
      g.fill();
      if (on) glow(g, bx, y0 - mh * 0.07, 14 * u, '#ffd447', 0.6);
    }
    const rw = mw * 0.24, rh = mh * 0.42, ry = y0 + mh * 0.24;
    for (let k = 0; k < 3; k++) {
      const rx = x0 + mw * (0.12 + k * 0.27);
      g.fillStyle = '#fffdf6';
      rrect(g, rx, ry, rw, rh, 10 * u);
      g.fill();
      g.save();
      rrect(g, rx, ry, rw, rh, 10 * u);
      g.clip();
      const cw = rw * 0.78, chh = cw * 1.4;
      if (t < st.stops[k]) {
        const off = (t * 9 + k * 0.33) % 1;
        for (let j = -1; j < 3; j++) S.cards.draw(g, st.d[(Math.floor(t * 9) + j + k * 7 + 52) % 52], rx + rw / 2, ry + rh / 2 + (j - 0.5 + off) * chh * 1.05, cw, { shadow: 0 });
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.fillRect(rx, ry, rw, rh);
      } else {
        if (!st.done[k]) { st.done[k] = true; S.cue('reel'); S.shake(0.25); }
        const b = ease.elastic(span(t, st.stops[k], st.stops[k] + 0.6));
        S.cards.draw(g, card('D', 1), rx + rw / 2, ry + rh / 2 + (1 - b) * chh * 0.4, cw, { shadow: 0.2 });
      }
      g.restore();
    }
    const pull = t < 0.9 ? ease.inout(span(t, 0.4, 0.7)) * (1 - span(t, 0.7, 0.9)) : 0;
    const lx = x0 + mw + 18 * u, ly = my;
    const ky = ly - mh * 0.35 * (1 - pull * 1.6);
    g.strokeStyle = '#c0c6cc';
    g.lineWidth = 12 * u;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(lx, ly);
    g.lineTo(lx + 30 * u, ky);
    g.stroke();
    g.fillStyle = '#e8202a';
    g.beginPath();
    g.arc(lx + 30 * u, ky, 22 * u, 0, TAU);
    g.fill();
    g.fillStyle = '#3a0a10';
    rrect(g, x0 + mw * 0.18, y0 + mh * 0.78, mw * 0.64, mh * 0.12, 8 * u);
    g.fill();
    if (t > 3.3) {
      if (!st.win) { st.win = true; S.cue('jackpot'); S.flash('#fff2b0', 500, 0.6); }
      S.fxf.emit(S.reduced ? 20 : 70, dt, () => ({ kind: 'coin', x: mx + (Math.random() - 0.5) * mw * 0.5, y: y0 + mh * 0.84, vx: (Math.random() - 0.5) * 600 * u, vy: -(400 + Math.random() * 600) * u, g: 1.1, drag: 0.1, size: (9 + Math.random() * 6) * u, life: 2.4 }));
      if (Math.random() < 0.04) S.fxf.firework(mx + (Math.random() - 0.5) * W * 0.5, H * (0.2 + Math.random() * 0.2), { colors: PALETTES.gold, speed: 260 * u, n: 50 });
    }
    vignette(gf, W, H, 0.45);
  },
};

export const ENDINGS_2 = [houseOfCards, cooler, butterflies, beachFireworks, neon, highDive, galaxy, cardHeart, tornado, jackpot];
