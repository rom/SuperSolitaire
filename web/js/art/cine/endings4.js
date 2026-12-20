// Level-win endings 31–40 (see endings1.js for the contract).
import { TAU, clamp, lerp, span, ease, glow, spotlight, rng, PALETTES } from './fx.js';
import { deck52, SUITS, isRed } from './cards.js';
import { sky, sun, sea, sand, vignette, vgrad, bricks, rrect, cloud, shadow, bigText, stars, moon, woodFloor, curtains, palm } from './paint.js';
import { livingRoom, breakRoom, SYM } from './endings2.js';

const card = (suit, rank) => ({ suit, rank });

// ---------------------------------------------------------------------------
// 31. Disco Fever — a mirror ball throws beams over cards that dance on the lit floor.
const disco = {
  id: 'disco-fever',
  name: { en: 'Disco Fever', sv: 'Discofeber' },
  dur: 7.5,
  setup() { return { d: deck52(31) }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    sky(g, W, H, [[0, '#08020f'], [1, '#1a0630']]);
    // light-up floor
    const fy = H * 0.66, rows = 5, cols = 12;
    for (let r = 0; r < rows; r++) {
      const y0 = fy + Math.pow(r / rows, 1.3) * (H - fy), y1 = fy + Math.pow((r + 1) / rows, 1.3) * (H - fy);
      for (let c = 0; c < cols; c++) {
        const k = (r + 1) / rows;
        const x0 = W / 2 + (c / cols - 0.5) * W * (0.7 + k * 0.9), x1 = W / 2 + ((c + 1) / cols - 0.5) * W * (0.7 + k * 0.9);
        const on = (Math.floor(t * 4) + r * 3 + c * 7) % 4;
        g.fillStyle = ['#ff3cac', '#00c8ff', '#faff00', '#7a2cff'][on];
        g.globalAlpha = 0.35 + 0.35 * ((Math.floor(t * 4) + r + c) % 2);
        g.beginPath();
        g.moveTo(x0 + 2, y0 + 2); g.lineTo(x1 - 2, y0 + 2);
        g.lineTo(W / 2 + (x1 - W / 2) * (1 + (y1 - y0) / H) - 2, y1 - 2); g.lineTo(W / 2 + (x0 - W / 2) * (1 + (y1 - y0) / H) + 2, y1 - 2);
        g.closePath();
        g.fill();
      }
    }
    g.globalAlpha = 1;
    // the mirror ball and its beams
    const bx = W / 2, by = H * 0.2, R = 60 * u;
    g.strokeStyle = '#888';
    g.lineWidth = 2 * u;
    g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx, by - R); g.stroke();
    for (let i = 0; i < 10; i++) {
      const a = t * 0.8 + i * (TAU / 10);
      spotlight(g, bx, by, a, H * 1.2, W * 0.12, `${PALETTES.neon[i % 5]}33`);
    }
    const gr = g.createRadialGradient(bx - R * 0.3, by - R * 0.3, R * 0.1, bx, by, R);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#6a6a7a');
    g.fillStyle = gr;
    g.beginPath(); g.arc(bx, by, R, 0, TAU); g.fill();
    for (let i = 0; i < 60; i++) {
      const a = (i * 2.4 + t * 2) % TAU, la = ((i * 0.7) % 2.6) - 1.3;
      const x = bx + Math.cos(a) * Math.cos(la) * R, y = by + Math.sin(la) * R;
      if (Math.sin(a) < 0) continue;
      g.fillStyle = (i + Math.floor(t * 8)) % 5 === 0 ? '#ffffff' : 'rgba(255,255,255,0.35)';
      g.fillRect(x - 3 * u, y - 3 * u, 6 * u, 6 * u);
    }
    // dancing cards
    const n = 9;
    for (let i = 0; i < n; i++) {
      const k = ease.back(span(t, 0.3 + i * 0.12, 0.9 + i * 0.12));
      if (k <= 0) continue;
      const x = W * (0.1 + i * 0.1) + Math.sin(t * 3 + i) * 20 * u;
      const hop = Math.abs(Math.sin(t * 5.2 + i * 0.7)) * 40 * u;
      const y = H * 0.8 - hop;
      shadow(g, x, H * 0.83, 40 * u, 8 * u, 0.4);
      S.cards.draw(gf, st.d[i], x, y - (1 - k) * H, 80 * u, { rot: Math.sin(t * 5.2 + i * 0.7) * 0.25, flip: Math.floor(t * 2 + i) % 4 === 0 ? (t * 2) % 1 * 2 : 0, shadow: 0.4 });
    }
    S.fx.emit(20, dt, () => ({ kind: 'star', x: Math.random() * W, y: Math.random() * H * 0.6, vx: 0, vy: 0, g: 0, drag: 0, size: 4 * u, life: 0.5, color: PALETTES.neon[(Math.random() * 5) | 0] }));
    vignette(gf, W, H, 0.5);
  },
};

// ---------------------------------------------------------------------------
// 32. Snow Globe — a shake of the snow globe on the mantelpiece sends snow and tiny cards swirling.
const snowGlobe = {
  id: 'snow-globe',
  name: { en: 'Snow Globe', sv: 'Snöglob' },
  dur: 7.5,
  setup() {
    const r = rng(32);
    const d = deck52(32);
    return { flakes: Array.from({ length: 140 }, (_, i) => ({ x: r() * 2 - 1, y: r() * 2 - 1, vx: 0, vy: 0, s: 1 + r() * 2.5, c: i < 18 ? d[i] : null })) };
  },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    livingRoom(g, W, H, u, t);
    g.fillStyle = 'rgba(10,10,30,0.35)';
    g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.57, R = Math.min(W, H) * 0.29;
    // mantel
    g.fillStyle = vgrad(g, 0, cy + R * 0.95, 0, cy + R * 1.2, [[0, '#8a5530'], [1, '#4a2a14']]);
    g.fillRect(W * 0.1, cy + R * 0.95, W * 0.8, R * 0.25);
    const shakeAmt = t < 1.6 ? Math.sin(t * 30) * span(t, 0.2, 0.5) * (1 - span(t, 1.2, 1.6)) : 0;
    const ox = shakeAmt * 14 * u;
    // base
    g.fillStyle = vgrad(g, cx - R, 0, cx + R, 0, [[0, '#3a1a0a'], [0.5, '#9a5a2a'], [1, '#3a1a0a']]);
    g.beginPath();
    g.moveTo(cx - R * 0.8 + ox, cy + R * 0.7);
    g.lineTo(cx + R * 0.8 + ox, cy + R * 0.7);
    g.lineTo(cx + R * 0.95 + ox, cy + R);
    g.lineTo(cx - R * 0.95 + ox, cy + R);
    g.closePath();
    g.fill();
    // inside: night scene with a cabin
    g.save();
    g.beginPath();
    g.arc(cx + ox, cy, R, 0, TAU);
    g.clip();
    g.fillStyle = vgrad(g, 0, cy - R, 0, cy + R, [[0, '#14204a'], [1, '#4a6aa0']]);
    g.fillRect(cx - R + ox, cy - R, R * 2, R * 2);
    g.fillStyle = '#f4f8ff';
    g.beginPath();
    g.ellipse(cx + ox, cy + R * 0.75, R * 1.1, R * 0.3, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#7a3a1a';
    g.fillRect(cx - R * 0.25 + ox, cy + R * 0.2, R * 0.5, R * 0.38);
    g.fillStyle = '#f4f8ff';
    g.beginPath();
    g.moveTo(cx - R * 0.35 + ox, cy + R * 0.22); g.lineTo(cx + ox, cy - R * 0.08); g.lineTo(cx + R * 0.35 + ox, cy + R * 0.22);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffd76a';
    g.fillRect(cx - R * 0.1 + ox, cy + R * 0.32, R * 0.12, R * 0.1);
    glow(g, cx - R * 0.04 + ox, cy + R * 0.37, R * 0.3, '#ffb347', 0.5);
    for (const tx of [-0.6, 0.55]) {
      g.fillStyle = '#1e5a3a';
      g.beginPath();
      g.moveTo(cx + tx * R + ox, cy - R * 0.05); g.lineTo(cx + tx * R - R * 0.15 + ox, cy + R * 0.55); g.lineTo(cx + tx * R + R * 0.15 + ox, cy + R * 0.55);
      g.closePath();
      g.fill();
    }
    // snow and cards: stirred by the shake, then settle
    const stir = t < 1.6 ? 1 : 0;
    for (const f of st.flakes) {
      if (stir) { f.vx += (Math.random() - 0.5) * 6 * dt * 10; f.vy += (Math.random() - 0.7) * 6 * dt * 10; }
      f.vy += 0.15 * dt;
      f.vx *= Math.exp(-dt * 1.5); f.vy *= Math.exp(-dt * 1.5);
      f.x += f.vx * dt + Math.sin(t + f.s * 3) * 0.002; f.y += f.vy * dt;
      const d = Math.hypot(f.x, f.y);
      if (d > 0.95) { f.x *= 0.95 / d; f.y *= 0.95 / d; f.vx *= -0.3; f.vy *= -0.3; }
      if (f.y > 0.7) { f.y = 0.7; f.vy = 0; }
      const x = cx + ox + f.x * R, y = cy + f.y * R;
      if (f.c) S.cards.draw(g, f.c, x, y, 22 * u, { rot: f.vx * 3 + f.s, flip: f.vy, shadow: 0 });
      else { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, f.s * u, 0, TAU); g.fill(); }
    }
    g.restore();
    // glass highlights
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    g.lineWidth = 3 * u;
    g.beginPath(); g.arc(cx + ox, cy, R, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 12 * u;
    g.beginPath(); g.arc(cx + ox, cy, R * 0.85, -2.6, -1.9); g.stroke();
    glow(gf, cx - R * 0.45 + ox, cy - R * 0.45, R * 0.25, '#ffffff', 0.35);
    if (t > 0.2 && t < 1.6) S.shake(0.1);
    vignette(gf, W, H, 0.5);
  },
};

// ---------------------------------------------------------------------------
// 33. Copy Machine Frenzy — the photocopier jams, then spits the deck out by the hundred.
const copier = {
  id: 'copy-machine-frenzy',
  name: { en: 'Copy Machine Frenzy', sv: 'Kopiatorkaos' },
  dur: 7.5,
  setup() { return { d: deck52(33), out: [], n: 0, stacks: [0, 0, 0, 0] }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    breakRoom(g, W, H, u, t);
    const mx = W * 0.3, my = H * 0.86, mw = 300 * u, mh = 260 * u;
    shadow(g, mx, my, mw * 0.6, 16 * u, 0.4);
    g.fillStyle = vgrad(g, 0, my - mh, 0, my, [[0, '#eef0f2'], [1, '#b8bec4']]);
    rrect(g, mx - mw / 2, my - mh, mw, mh, 12 * u);
    g.fill();
    g.fillStyle = '#5a646c';
    g.fillRect(mx - mw / 2, my - mh - 16 * u, mw, 20 * u);
    // scanning light through the lid gap
    const scan = (t * 1.6) % 1;
    glow(g, mx - mw / 2 + scan * mw, my - mh - 6 * u, 60 * u, '#9bff9b', 0.8);
    g.fillStyle = '#2a3036';
    rrect(g, mx + mw * 0.15, my - mh * 0.8, mw * 0.28, mh * 0.18, 6 * u);
    g.fill();
    bigText(g, String(Math.min(999, Math.floor(Math.max(0, t - 0.6) * 37))).padStart(3, '0'), mx + mw * 0.29, my - mh * 0.71, mh * 0.12, '#7bff9b', { glow: '#7bff9b', font: 'monospace' });
    const lights = Math.floor(t * 6) % 2;
    g.fillStyle = lights ? '#ff4040' : '#401010';
    g.beginPath(); g.arc(mx - mw * 0.35, my - mh * 0.7, 8 * u, 0, TAU); g.fill();
    // output slot on the right
    const ox = mx + mw / 2, oy = my - mh * 0.45;
    g.fillStyle = '#3a4248';
    g.fillRect(ox - 4 * u, oy - 6 * u, 10 * u, 12 * u);
    if (t > 0.6 && t < 0.9) S.shake(0.2);
    const rate = S.reduced ? 8 : 22;
    while (st.n < (t - 0.8) * rate && t < 6) {
      st.out.push({ c: st.d[st.n % 52], x: ox, y: oy, vx: (300 + Math.random() * 500) * u, vy: -(200 + Math.random() * 500) * u, r: 0, vr: (Math.random() - 0.5) * 10, stack: st.n % 4 });
      st.n++;
    }
    const sw = 60 * u;
    for (const o of st.out) {
      if (!o.rest) {
        o.vy += 1400 * u * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.r += o.vr * dt;
        const sx = W * (0.55 + o.stack * 0.11);
        o.vx += (sx - o.x) * 2 * dt;
        const top = H * 0.92 - st.stacks[o.stack] * 3 * u;
        if (o.y > top && Math.abs(o.x - sx) < 30 * u) { o.rest = true; o.x = sx + (Math.random() - 0.5) * 6 * u; o.y = top; st.stacks[o.stack]++; }
        if (o.y > H * 1.2) o.rest = true;
      }
      S.cards.draw(o.rest ? g : gf, o.c, o.x, o.y, sw, { rot: o.rest ? (o.x % 1) * 0.1 : o.r, skew: o.rest ? 0.75 : 0, flip: o.rest ? 0 : o.r * 0.2, shadow: 0.3 });
    }
    vignette(gf, W, H, 0.35);
  },
};

// ---------------------------------------------------------------------------
// 34. Card Clock — twelve cards make a café clock; the hands race round and strike twelve.
const clock = {
  id: 'card-clock',
  name: { en: 'Card Clock', sv: 'Kortklockan' },
  dur: 7.5,
  setup() { return { struck: false }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    g.fillStyle = vgrad(g, 0, 0, 0, H, [[0, '#5a3a24'], [1, '#2a180c']]);
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) glow(g, (i / 13) * W, H * 0.08, 60 * u, '#ffcf8a', 0.25);
    const cx = W / 2, cy = H * 0.6, R = Math.min(W, H) * 0.3;
    shadow(g, cx, cy + 12 * u, R * 1.2, R * 1.15, 0.5);
    g.fillStyle = vgrad(g, 0, cy - R, 0, cy + R, [[0, '#fbf3e0'], [1, '#e8d8b8']]);
    g.beginPath(); g.arc(cx, cy, R * 1.12, 0, TAU); g.fill();
    g.strokeStyle = '#b8862a';
    g.lineWidth = 12 * u;
    g.stroke();
    for (let h = 1; h <= 12; h++) {
      const a = (h / 12) * TAU - Math.PI / 2;
      const k = ease.back(span(t, 0.1 + h * 0.08, 0.6 + h * 0.08));
      if (k <= 0) continue;
      const pulse = st.struck ? 1 + 0.08 * Math.max(0, Math.sin((t - st.struckT) * 10 - h * 0.5)) : 1;
      S.cards.draw(g, card(SUITS[h % 4], h), cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86, 58 * u * k * pulse, { rot: a + Math.PI / 2, shadow: 0.5 });
    }
    const spin = ease.inout(span(t, 1.4, 5.0));
    const mA = spin * TAU * 6 - Math.PI / 2 + 0.6 * (1 - spin);
    const hA = spin * TAU * 0.5 - Math.PI / 2 + Math.PI + 0.05 * (1 - spin) - Math.PI;
    g.lineCap = 'round';
    g.strokeStyle = '#2a1a0a';
    g.lineWidth = 10 * u;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(hA) * R * 0.45, cy + Math.sin(hA) * R * 0.45); g.stroke();
    g.lineWidth = 6 * u;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(mA) * R * 0.7, cy + Math.sin(mA) * R * 0.7); g.stroke();
    g.fillStyle = '#b8862a';
    g.beginPath(); g.arc(cx, cy, 12 * u, 0, TAU); g.fill();
    if (t > 5.0 && !st.struck) {
      st.struck = true; st.struckT = t;
      S.cue('bell');
      S.flash('#fff3d0', 400, 0.5);
      S.fxf.burst(cx, cy - R, 80, { colors: PALETTES.gold, speed: 700 * u, life: 2.4, size: 10 * u });
    }
    if (st.struck) for (let k = 0; k < 3; k++) {
      const a = (t - st.struckT) * 1.2 - k * 0.3;
      if (a > 0 && a < 1) { g.strokeStyle = `rgba(255,215,106,${1 - a})`; g.lineWidth = 4 * u; g.beginPath(); g.arc(cx, cy, R * (1.15 + a * 0.6), 0, TAU); g.stroke(); }
    }
    vignette(gf, W, H, 0.45);
  },
};

// ---------------------------------------------------------------------------
// 35. Seagull Heist — gulls swoop and snatch cards off a beach towel; one drops the ace back.
function gull(g, x, y, s, flap, dir) {
  g.save();
  g.translate(x, y);
  g.scale(dir, 1);
  g.fillStyle = '#f4f6f8';
  g.beginPath(); g.ellipse(0, 0, s, s * 0.35, 0, 0, TAU); g.fill();
  g.beginPath(); g.arc(s * 0.8, -s * 0.15, s * 0.28, 0, TAU); g.fill();
  g.fillStyle = '#f0b020';
  g.beginPath(); g.moveTo(s * 1.05, -s * 0.15); g.lineTo(s * 1.4, -s * 0.08); g.lineTo(s * 1.05, -s * 0.02); g.fill();
  g.fillStyle = '#111';
  g.beginPath(); g.arc(s * 0.9, -s * 0.22, s * 0.05, 0, TAU); g.fill();
  const wy = -Math.sin(flap) * s * 1.2;
  g.strokeStyle = '#9aa4ae';
  g.fillStyle = '#d8dee4';
  g.lineWidth = s * 0.06;
  g.beginPath();
  g.moveTo(-s * 0.3, -s * 0.1);
  g.quadraticCurveTo(-s * 0.2, wy, -s * 1.1, wy * 1.1 - s * 0.1);
  g.lineTo(s * 0.3, -s * 0.1);
  g.closePath();
  g.fill();
  g.fillStyle = '#333';
  g.beginPath(); g.moveTo(-s * 0.95, wy * 1.1 - s * 0.1); g.lineTo(-s * 1.1, wy * 1.1 - s * 0.1); g.lineTo(-s * 0.8, wy - s * 0.05); g.fill();
  g.restore();
}

const seagulls = {
  id: 'seagull-heist',
  name: { en: 'Seagull Heist', sv: 'Måskuppen' },
  dur: 7.5,
  setup() {
    const d = deck52(35).slice(0, 5);
    return { d, gulls: d.map((c, i) => ({ c, i, t0: 0.6 + i * 0.55, dir: i % 2 ? -1 : 1 })) };
  },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    const hz = H * 0.45;
    sky(g, W, H, [[0, '#59b4f0'], [1, '#cfeeff']], 0, hz);
    sun(g, W * 0.2, H * 0.14, 46 * u, '#fffbe6', '#ffd34d');
    cloud(g, W * 0.7 + t * 6 * u, H * 0.18, 50 * u, 0.9);
    sea(g, W, H, hz, t, { top: '#2c8fc2', bot: '#1a6a9a', sx: W * 0.2, glint: '#ffffff' });
    sand(g, W, H, H * 0.6, t, u);
    // towel
    const tx = W / 2, ty = H * 0.8, tw = W * 0.5, th = H * 0.2;
    g.save();
    g.translate(tx, ty);
    g.transform(1, 0, -0.3, 1, 0, 0);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#ff5a5a'; g.fillRect(-tw / 2 + (i / 8) * tw, -th / 2, tw / 8, th); }
    g.restore();
    palm(g, W * 0.95, H * 0.75, H * 0.5, -0.25, t);
    const w = 66 * u;
    st.gulls.forEach((s) => {
      const restX = tx + (s.i - 2) * w * 0.9, restY = ty;
      const a = t - s.t0;
      const sx = s.dir > 0 ? -0.15 * W : 1.15 * W;
      if (a < 0) { S.cards.draw(g, s.c, restX, restY, w, { skew: 0.55, shadow: 0.4 }); return; }
      const dive = clamp(a / 0.7, 0, 1);
      const away = clamp((a - 0.7) / 1.6, 0, 1);
      let x, y;
      if (dive < 1) { x = lerp(sx, restX, ease.out(dive)); y = lerp(H * 0.2, restY - 30 * u, ease.in(dive)); }
      else { x = lerp(restX, restX + s.dir * W * 0.9, ease.in(away)); y = lerp(restY - 30 * u, H * 0.05, ease.out(away)); }
      const holding = dive >= 1;
      if (holding && !s.grab) { s.grab = true; S.cue('squawk'); S.fx.burst(restX, restY, 8, { kind: 'confetti', colors: ['#f1d9a6', '#e0c088'], speed: 150 * u, life: 0.6, size: 4 * u }); }
      if (!holding) S.cards.draw(g, s.c, restX, restY, w, { skew: 0.55, shadow: 0.4 });
      // the ace is dropped back mid-flight
      const isAce = s.i === 2;
      if (holding && isAce && away > 0.25) {
        if (!s.drop) s.drop = { x, y, vy: 0, r: 0 };
      }
      if (s.drop) {
        const d = s.drop;
        if (d.y < tx * 0 + ty) { d.vy += 900 * u * dt; d.y += d.vy * dt; d.r += dt * 8; }
        else if (!d.landed) { d.landed = true; d.y = ty; S.cue('chime'); S.fxf.burst(d.x, d.y, 40, { kind: 'star', colors: PALETTES.gold, speed: 300 * u, life: 1.2, size: 6 * u, g: 0 }); }
        S.cards.draw(gf, card('S', 1), d.x, Math.min(d.y, ty), w * 1.2, { rot: d.landed ? 0 : d.r, glow: d.landed ? '#ffd76a' : null });
      }
      if (holding && !(isAce && s.drop)) S.cards.draw(gf, s.c, x, y + 26 * u, w * 0.7, { rot: Math.sin(t * 6) * 0.2, shadow: 0.4 });
      gull(gf, x, y, 40 * u, t * 12 + s.i, s.dir);
    });
  },
};

// ---------------------------------------------------------------------------
// 36. Jukebox Hero — an equalizer of stacked cards bounces to the beat in the bar's jukebox glow.
const jukebox = {
  id: 'jukebox-hero',
  name: { en: 'Jukebox Hero', sv: 'Jukeboxhjälten' },
  dur: 7.5,
  setup() { return { d: deck52(36) }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    bricks(g, W, H, 0, H, '#3a1a1e', '#14070a', u);
    g.fillStyle = 'rgba(10,0,20,0.55)';
    g.fillRect(0, 0, W, H);
    // jukebox arch
    const jx = W / 2, jy = H * 0.95, jw = Math.min(W * 0.7, H * 1.0), jh = H * 0.8;
    g.fillStyle = vgrad(g, jx - jw / 2, 0, jx + jw / 2, 0, [[0, '#5a1a0a'], [0.5, '#a0461a'], [1, '#5a1a0a']]);
    g.beginPath();
    g.moveTo(jx - jw / 2, jy);
    g.lineTo(jx - jw / 2, jy - jh + jw / 2);
    g.arc(jx, jy - jh + jw / 2, jw / 2, Math.PI, 0);
    g.lineTo(jx + jw / 2, jy);
    g.closePath();
    g.fill();
    const hue = (t * 60) % 360;
    g.strokeStyle = `hsl(${hue},100%,60%)`;
    g.lineWidth = 14 * u;
    g.shadowColor = g.strokeStyle;
    g.shadowBlur = 30 * u;
    g.beginPath();
    g.arc(jx, jy - jh + jw / 2, jw / 2 - 20 * u, Math.PI, 0);
    g.stroke();
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(0,0,0,0.65)';
    rrect(g, jx - jw * 0.4, jy - jh * 0.62, jw * 0.8, jh * 0.5, 16 * u);
    g.fill();
    // the equalizer: columns of cards
    const cols = 9, cw = jw * 0.8 / cols, w = cw * 0.8;
    const beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2.2)), 4);
    for (let c = 0; c < cols; c++) {
      const lvl = Math.round(2 + 3 * Math.abs(Math.sin(t * (2 + c * 0.37) + c)) + beat * 2) * span(t, 0, 0.8);
      for (let k = 0; k < lvl; k++) {
        const x = jx - jw * 0.4 + (c + 0.5) * cw, y = jy - jh * 0.16 - k * w * 0.55;
        const card0 = st.d[(c * 7 + k) % 52];
        S.cards.draw(g, card0, x, y, w, { skew: 0.6, shadow: 0.2, glow: k === lvl - 1 ? `hsl(${(hue + c * 30) % 360},100%,60%)` : null });
      }
    }
    for (let i = 0; i < 2; i++) S.fx.emit(4, dt, () => ({ kind: 'note', x: jx + (Math.random() - 0.5) * jw, y: jy - jh * 0.7, vx: (Math.random() - 0.5) * 40 * u, vy: -(60 + Math.random() * 60) * u, g: -0.02, size: 16 * u, life: 3, color: PALETTES.neon[(Math.random() * 5) | 0] }));
    glow(gf, jx, jy - jh * 0.4, jw * 0.6, `hsl(${hue},100%,60%)`, 0.15 + beat * 0.2);
    vignette(gf, W, H, 0.55);
  },
};

// ---------------------------------------------------------------------------
// 37. Lantern Night — glowing card lanterns rise over the resort lagoon at dusk.
const lanterns = {
  id: 'lantern-night',
  name: { en: 'Lantern Night', sv: 'Lyktnatt' },
  dur: 8,
  setup() {
    const r = rng(37);
    const d = deck52(37);
    return { ls: Array.from({ length: 22 }, (_, i) => ({ c: d[i], x: r(), d: 0.2 + i * 0.22 + r() * 0.2, sp: 0.6 + r() * 0.6, ph: r() * TAU, s: 0.6 + r() * 0.6 })) };
  },
  draw(S, st, t) {
    const { g, gf, W, H, u } = S;
    const hz = H * 0.62;
    sky(g, W, H, [[0, '#0e1236'], [0.6, '#5a2a5a'], [1, '#e07a4a']], 0, hz);
    stars(g, W, hz * 0.6, 140, t, 37, 0.8);
    sea(g, W, H, hz, t, { top: '#3a2a4a', bot: '#0a0a20', sx: W / 2, glint: '#ffb070', haze: 'rgba(255,150,100,0.25)' });
    palm(g, W * 0.05, H * 1.02, H * 0.6, 0.25, t, '#05050c');
    palm(g, W * 0.96, H * 1.02, H * 0.5, -0.3, t, '#05050c');
    for (const l of st.ls) {
      const a = t - l.d;
      if (a < 0) continue;
      const x = l.x * W + Math.sin(a * l.sp + l.ph) * 30 * u;
      const y = H * 0.9 - a * (60 + l.sp * 50) * u * l.s;
      const w = 50 * u * l.s;
      glow(g, x, y, w * 1.8, '#ffb347', 0.5 + 0.1 * Math.sin(t * 7 + l.ph));
      S.cards.draw(g, l.c, x, y, w, { rot: Math.sin(a + l.ph) * 0.1, alpha: 0.9, glow: 'rgba(255,170,80,0.9)' });
      // reflection
      const ry = hz + (hz - y) * 0.3;
      if (ry < H && ry > hz) glow(g, x, ry, w * 0.6, '#ffb347', 0.25);
    }
    vignette(gf, W, H, 0.5);
  },
};

// ---------------------------------------------------------------------------
// 38. Kaleidoscope — the cards turn into a twelve-fold mirror mandala.
const kaleido = {
  id: 'kaleidoscope',
  name: { en: 'Kaleidoscope', sv: 'Kalejdoskop' },
  dur: 7.5,
  setup() { return { d: deck52(38) }; },
  draw(S, st, t) {
    const { g, gf, W, H, u } = S;
    sky(g, W, H, [[0, '#06040f'], [1, '#14082a']]);
    const cx = W / 2, cy = H / 2, R = Math.hypot(W, H) * 0.55;
    const seg = 12;
    const form = ease.cubicOut(span(t, 0, 1.6));
    for (let s = 0; s < seg; s++) {
      g.save();
      g.translate(cx, cy);
      g.rotate((s / seg) * TAU + t * 0.25);
      if (s % 2) g.scale(1, -1);
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, R, -Math.PI / seg, Math.PI / seg);
      g.closePath();
      g.clip();
      for (let k = 0; k < 6; k++) {
        const rad = (0.1 + k * 0.17) * Math.min(W, H) * 0.6 * form + Math.sin(t * 1.3 + k) * 20 * u;
        S.cards.draw(g, st.d[(k * 5 + Math.floor(t * 0.5)) % 52], rad, Math.sin(t * 2 + k) * 14 * u, (40 + k * 14) * u, { rot: t * (k % 2 ? 1 : -1) + k, flip: (t * 0.3 + k * 0.4) % 2, shadow: 0 });
      }
      g.restore();
    }
    glow(gf, cx, cy, Math.min(W, H) * 0.15, '#ffffff', 0.5 + 0.2 * Math.sin(t * 3));
    vignette(gf, W, H, 0.7, 0.2);
  },
};

// ---------------------------------------------------------------------------
// 39. Patchwork Quilt — a quilt of face-down cards flips in waves to stitch a giant heart.
const quilt = {
  id: 'patchwork-quilt',
  name: { en: 'Patchwork Quilt', sv: 'Lapptäcke' },
  dur: 7.5,
  setup() { return { d: deck52(39) }; },
  draw(S, st, t) {
    const { g, gf, W, H, u } = S;
    livingRoom(g, W, H, u, t);
    const cols = 13, rows = 9;
    const cw = Math.min(W * 0.8 / cols, H * 0.64 / rows / 1.4);
    const w = cw * 0.92;
    const x0 = W / 2 - (cols - 1) * cw / 2, y0 = H * 0.6 - (rows - 1) * cw * 1.4 / 2;
    g.fillStyle = '#e8d8c0';
    rrect(g, x0 - cw * 0.7, y0 - cw * 0.9, cols * cw + cw * 0.4, rows * cw * 1.4 + cw * 0.4, cw * 0.3);
    g.fill();
    g.setLineDash([6 * u, 5 * u]);
    g.strokeStyle = '#a06a4a';
    g.lineWidth = 2 * u;
    g.stroke();
    g.setLineDash([]);
    const reds = deck52(39).filter(isRed), blacks = deck52(40).filter((c) => !isRed(c));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const nx = (c - (cols - 1) / 2) / ((cols - 1) / 2) * 1.25, ny = (r - (rows - 1) / 2) / ((rows - 1) / 2) * 1.15;
      // implicit heart: (x²+y²-1)³ - x²y³ < 0  (y up)
      const yy = -ny + 0.25;
      const inside = Math.pow(nx * nx + yy * yy - 1, 3) - nx * nx * yy * yy * yy < 0;
      const delay = 0.4 + Math.hypot(c - cols / 2, r - rows / 2) * 0.18;
      const k = ease.inout(span(t, delay, delay + 0.5));
      const c0 = inside ? reds[(r * cols + c) % reds.length] : blacks[(r * cols + c) % blacks.length];
      const beat = inside && t > 4 ? 1 + 0.05 * Math.pow(Math.max(0, Math.sin(t * 6 - c * 0.2)), 6) : 1;
      S.cards.draw(g, c0, x0 + c * cw, y0 + r * cw * 1.4, w * beat, { flip: 1 - k, shadow: 0.3, alpha: inside || t < 3.5 ? 1 : 1 - 0.4 * span(t, 3.5, 4.2) });
    }
    if (t > 4.2 && !st.b) { st.b = true; S.cue('chime'); S.fxf.burst(W / 2, H / 2, 50, { kind: 'heart', colors: PALETTES.red, speed: 500 * u, life: 2.2, size: 14 * u, g: 0.2 }); }
    vignette(gf, W, H, 0.45);
  },
};

// ---------------------------------------------------------------------------
// 40. The Coronation — the Queen of Patience crowns the champion; four queens waltz; fireworks.
const coronation = {
  id: 'coronation',
  name: { en: 'The Coronation', sv: 'Kröningen' },
  dur: 9,
  setup(S) {
    S.useScene('breakroom', { night: true });
    const q = S.actor('queen', { x: 0.5, y: 1.03, h: 0.86, table: true });
    q.ch.setMood('happy');
    return { q, shells: 0 };
  },
  async script(S, st) {
    const c = st.q.ch;
    await S.wait(0.5);
    c.play('wave');
    await S.wait(2.4);
    c.say({ en: 'Kneel, champion... and rise, ruler of the deck!', sv: 'Knäböj, mästare... och res dig, kortlekens härskare!' }, 3000);
    c.play('fan');
    await S.wait(3.0);
    c.setMood('excited');
    c.play('celebrate');
  },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    g.fillStyle = 'rgba(30,0,20,0.45)';
    g.fillRect(0, 0, W, H);
    curtains(gf, W, H, 0.4 + 0.6 * ease.inout(span(t, 0, 1.5)), ['#9a0f3a', '#3a0418'], t);
    spotlight(g, W / 2, -30, 0, H * 1.2, W * 0.6, 'rgba(255,220,240,0.25)');
    glow(g, W / 2, H * 0.4, Math.min(W, H) * 0.5, '#ff5a8a', 0.25);
    // four queens waltz in a ring around the throne
    const cx = W / 2, cy = H * 0.45, R = Math.min(W * 0.42, H * 0.55);
    for (let i = 0; i < 4; i++) {
      const k = ease.cubicOut(span(t, 0.8 + i * 0.25, 1.8 + i * 0.25));
      if (k <= 0) continue;
      const a = (i / 4) * TAU + t * 0.7;
      const d = Math.sin(a);
      S.cards.draw(d > 0 ? gf : g, card(SUITS[i], 12), cx + Math.cos(a) * R * k, cy + d * R * 0.25, 100 * u * (0.85 + 0.2 * d), { rot: Math.sin(t * 2 + i) * 0.2, glow: '#ffd76a', alpha: k });
    }
    // a golden crown descends at the end
    const ck = ease.out(span(t, 5.2, 6.4));
    if (ck > 0) {
      const x = cx, y = lerp(-80 * u, H * 0.16, ck);
      gf.save();
      gf.translate(x, y);
      gf.fillStyle = vgrad(gf, 0, -50 * u, 0, 30 * u, [[0, '#fff4b0'], [0.5, '#f2b632'], [1, '#a8680e']]);
      gf.beginPath();
      gf.moveTo(-80 * u, 30 * u);
      gf.lineTo(-90 * u, -40 * u);
      gf.lineTo(-45 * u, 0);
      gf.lineTo(0, -60 * u);
      gf.lineTo(45 * u, 0);
      gf.lineTo(90 * u, -40 * u);
      gf.lineTo(80 * u, 30 * u);
      gf.closePath();
      gf.fill();
      for (const [gx, gy, col] of [[-90, -40, '#ff3355'], [0, -60, '#5ad1ff'], [90, -40, '#7bff4a'], [0, 12, '#ff3355']]) {
        gf.fillStyle = col;
        gf.beginPath();
        gf.arc(gx * u, gy * u, 9 * u, 0, TAU);
        gf.fill();
      }
      gf.restore();
      glow(gf, x, y, 160 * u, '#ffd76a', 0.5 * ck);
      if (ck >= 1 && !st.crowned) { st.crowned = true; S.cue('fanfare'); S.flash('#fff3d6', 600, 0.7); S.shake(0.5); }
    }
    if (st.crowned) {
      const every = S.reduced ? 1 : 0.3;
      while (st.shells * every < t - 6.4) {
        st.shells++;
        S.fx.firework(W * (0.1 + Math.random() * 0.8), H * (0.1 + Math.random() * 0.3), { colors: PALETTES.royal, speed: (250 + Math.random() * 150) * u, n: 80 });
      }
      S.fxf.emit(40, dt, () => ({ kind: 'coin', x: Math.random() * W, y: -10, vx: 0, vy: 100 * u, g: 0.3, drag: 0.2, size: 8 * u, life: 5 }));
    }
    S.fxf.emit(14, dt, () => ({ kind: 'petal', x: Math.random() * W, y: -10, vx: 20 * u, vy: 60 * u, g: 0.1, drag: 0.2, size: 7 * u, life: 6, color: ['#ff5a8a', '#ffd1dc', '#ffffff'][(Math.random() * 3) | 0] }));
  },
};

export const ENDINGS_4 = [disco, snowGlobe, copier, clock, seagulls, jukebox, lanterns, kaleido, quilt, coronation];
export { SYM, sea, sand, sun, moon, cloud, woodFloor, palm, bigText };
