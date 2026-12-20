// Cinematics: painted backdrops and props shared by the film endings.
// All functions draw in CSS pixels; W, H = screen size, u = 1/1000 of the short side.
import { TAU, rng, glow, clamp, lerp } from './fx.js';
import { feltCanvas } from '../../render/cardart.js';

export function vgrad(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (const [k, c] of stops) gr.addColorStop(k, c);
  return gr;
}

/** Full-screen vertical gradient. */
export function sky(g, W, H, stops, y0 = 0, y1 = H) {
  g.fillStyle = vgrad(g, 0, y0, 0, y1, stops);
  g.fillRect(0, 0, W, H);
}

export function vignette(g, W, H, a = 0.6, inner = 0.35) {
  const r = Math.hypot(W, H) / 2;
  const gr = g.createRadialGradient(W / 2, H / 2, r * inner, W / 2, H / 2, r);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(1, `rgba(0,0,0,${a})`);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
}

/** Twinkling star field in the band [0, maxY]. */
export function stars(g, W, maxY, n, t, seed = 3, a = 1) {
  const r = rng(seed);
  g.save();
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * maxY, s = 0.4 + r() * 1.5, ph = r() * TAU, sp = 1 + r() * 3;
    const tw = 0.45 + 0.55 * Math.sin(t * sp + ph);
    g.globalAlpha = a * tw * (1 - (y / maxY) * 0.6);
    g.fillStyle = r() < 0.15 ? '#ffe9c4' : '#fff';
    g.fillRect(x, y, s, s);
  }
  g.restore();
}

export function sun(g, x, y, r, inner = '#fff6d0', outer = '#ffb347') {
  glow(g, x, y, r * 4, outer, 0.5);
  const gr = g.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}

export function moon(g, x, y, r) {
  glow(g, x, y, r * 4, 'rgba(190,210,255,0.6)', 0.6);
  const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  gr.addColorStop(0, '#fbfdff');
  gr.addColorStop(1, '#c9d4e6');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(140,155,185,0.35)';
  for (const [dx, dy, rr] of [[-0.3, -0.2, 0.18], [0.25, 0.15, 0.22], [-0.05, 0.42, 0.12], [0.35, -0.38, 0.1]]) {
    g.beginPath();
    g.arc(x + dx * r, y + dy * r, rr * r, 0, TAU);
    g.fill();
  }
}

/** Sea from horizon y to the bottom, with moving glints and a light path at sx. */
export function sea(g, W, H, y, t, o = {}) {
  const top = o.top || '#2a6f9e', bot = o.bot || '#0b2c4a';
  g.fillStyle = vgrad(g, 0, y, 0, H, [[0, top], [1, bot]]);
  g.fillRect(0, y, W, H - y);
  const r = rng(o.seed || 5);
  const pathX = o.sx ?? W / 2;
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 140; i++) {
    const yy = y + Math.pow(r(), 1.6) * (H - y);
    const k = (yy - y) / (H - y);
    const near = Math.exp(-Math.pow((r() * W - pathX) / (W * (0.05 + k * 0.12)), 2));
    const x = pathX + (r() - 0.5) * W * (0.08 + k * 0.3) + Math.sin(t * (0.6 + r()) + i) * 6;
    const w = (6 + r() * 30) * (0.3 + k * 1.4);
    g.globalAlpha = (0.15 + near * 0.6) * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.7));
    g.fillStyle = o.glint || '#ffe7b0';
    g.fillRect(x - w / 2, yy, w, 1 + k * 2.2);
  }
  g.restore();
  // horizon haze
  g.fillStyle = vgrad(g, 0, y - 6, 0, y + 10, [[0, 'rgba(255,255,255,0)'], [0.5, o.haze || 'rgba(255,220,180,0.35)'], [1, 'rgba(255,255,255,0)']]);
  g.fillRect(0, y - 6, W, 16);
}

/** Sandy beach band from y to bottom with a foamy waterline. */
export function sand(g, W, H, y, t, u) {
  g.fillStyle = vgrad(g, 0, y, 0, H, [[0, '#f1d9a6'], [1, '#d7b276']]);
  g.beginPath();
  g.moveTo(0, y);
  for (let x = 0; x <= W; x += W / 24) g.lineTo(x, y + Math.sin(x * 0.01 + t * 0.6) * 6 * u);
  g.lineTo(W, H);
  g.lineTo(0, H);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = 3 * u;
  g.beginPath();
  for (let x = 0; x <= W; x += W / 48) g.lineTo(x, y + Math.sin(x * 0.01 + t * 0.6) * 6 * u - 2 * u + Math.sin(x * 0.05 + t * 2) * 2 * u);
  g.stroke();
  const r = rng(11);
  g.fillStyle = 'rgba(150,110,60,0.25)';
  for (let i = 0; i < 160; i++) g.fillRect(r() * W, y + r() * (H - y), 1.5, 1.5);
}

export function cloud(g, x, y, s, a = 0.9, col = '#fff') {
  g.save();
  g.globalAlpha = a;
  g.fillStyle = col;
  for (const [dx, dy, r] of [[-1, 0.1, 0.55], [-0.4, -0.25, 0.7], [0.3, -0.15, 0.62], [0.9, 0.1, 0.5], [0, 0.2, 0.6]]) {
    g.beginPath();
    g.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
    g.fill();
  }
  g.restore();
}

export function palm(g, x, y, h, lean = 0.2, t = 0, col = '#0d1a17') {
  g.save();
  g.fillStyle = col;
  g.strokeStyle = col;
  g.lineCap = 'round';
  const tx = x + lean * h, ty = y - h;
  // trunk: tapering, with ring marks
  const seg = 16;
  for (let i = 0; i < seg; i++) {
    const q0 = i / seg, q1 = (i + 1) / seg;
    const p = (q) => [lerp(x, tx, q) + Math.sin(q * Math.PI) * lean * h * -0.25, lerp(y, ty, q)];
    const [x0, y0] = p(q0), [x1, y1] = p(q1);
    g.lineWidth = h * (0.055 - q0 * 0.03);
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  }
  // fronds: a curved spine with drooping leaflets on both sides
  const N = 9;
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + (i / (N - 1) - 0.5) * 3.6 + Math.sin(t * 1.3 + i) * 0.04;
    const L = h * (0.38 + ((i * 7) % 3) * 0.05);
    const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.6 + L * 0.42;
    const mx = tx + Math.cos(a) * L * 0.55, my = ty + Math.sin(a) * L * 0.55 - L * 0.1;
    const pt = (q) => [(1 - q) * (1 - q) * tx + 2 * (1 - q) * q * mx + q * q * ex, (1 - q) * (1 - q) * ty + 2 * (1 - q) * q * my + q * q * ey];
    g.lineWidth = h * 0.012;
    g.beginPath();
    g.moveTo(tx, ty);
    g.quadraticCurveTo(mx, my, ex, ey);
    g.stroke();
    for (let k = 1; k < 16; k++) {
      const q = k / 16;
      const [px, py] = pt(q);
      const [nx, ny] = pt(Math.min(1, q + 0.02));
      const dir = Math.atan2(ny - py, nx - px);
      const len = L * 0.2 * Math.sin(Math.PI * Math.min(1, q * 1.1)) + L * 0.03;
      for (const sd of [-1, 1]) {
        const la = dir + sd * 1.0;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + Math.cos(la) * len * 0.15 + Math.cos(dir) * len * 0.1, py + Math.sin(la) * len * 0.15 + len * 0.1);
        g.lineTo(px + Math.cos(la) * len + Math.cos(dir) * len * 0.35, py + Math.sin(la) * len * 0.6 + len * 0.55);
        g.closePath();
        g.lineWidth = h * 0.006;
        g.stroke();
        g.fill();
      }
    }
  }
  // coconuts
  for (const [dx, dy] of [[-0.012, 0.012], [0.014, 0.016], [0, 0.026]]) {
    g.beginPath();
    g.arc(tx + dx * h, ty + dy * h, h * 0.016, 0, TAU);
    g.fill();
  }
  g.restore();
}

/** Green (or other) card-table felt filling the screen, with a spotlight vignette. */
export function felt(g, W, H, id = 'green') {
  let pat = null;
  try {
    pat = g.createPattern(feltCanvas(id, 256, 256), 'repeat');
  } catch { /* no card art */ }
  g.fillStyle = pat || '#1f6b3a';
  g.fillRect(0, 0, W, H);
  const gr = g.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.hypot(W, H) * 0.6);
  gr.addColorStop(0, 'rgba(255,255,220,0.12)');
  gr.addColorStop(0.6, 'rgba(0,0,0,0)');
  gr.addColorStop(1, 'rgba(0,0,0,0.6)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
}

/** Wooden floor from y to the bottom in perspective. */
export function woodFloor(g, W, H, y, tone = ['#7a4a2a', '#3c2212']) {
  g.fillStyle = vgrad(g, 0, y, 0, H, [[0, tone[0]], [1, tone[1]]]);
  g.fillRect(0, y, W, H - y);
  g.strokeStyle = 'rgba(0,0,0,0.25)';
  g.lineWidth = 1;
  const vx = W / 2;
  for (let i = -16; i <= 16; i++) {
    g.beginPath();
    g.moveTo(vx + i * W * 0.02, y);
    g.lineTo(vx + i * W * 0.16, H);
    g.stroke();
  }
  for (let k = 1; k < 9; k++) {
    const yy = y + Math.pow(k / 9, 1.8) * (H - y);
    g.globalAlpha = 0.25;
    g.beginPath();
    g.moveTo(0, yy);
    g.lineTo(W, yy);
    g.stroke();
  }
  g.globalAlpha = 1;
}

/** Brick wall. */
export function bricks(g, W, H, y0, y1, col = '#5a2a22', mortar = '#2a1510', u = 1) {
  g.fillStyle = mortar;
  g.fillRect(0, y0, W, y1 - y0);
  const bh = 26 * u, bw = 70 * u;
  const r = rng(9);
  for (let y = y0, row = 0; y < y1; y += bh, row++) {
    for (let x = (row % 2) * -bw / 2; x < W; x += bw) {
      const v = 0.8 + r() * 0.35;
      g.fillStyle = col;
      g.globalAlpha = v;
      g.fillRect(x + 2 * u, y + 2 * u, bw - 4 * u, bh - 4 * u);
    }
  }
  g.globalAlpha = 1;
}

/** Theatre curtains on both sides (open fraction 0..1). */
export function curtains(g, W, H, open = 1, col = ['#8c0f24', '#3a0410'], t = 0) {
  const side = (dir) => {
    const w = W * (0.5 - 0.38 * open);
    const x0 = dir < 0 ? 0 : W - w;
    g.fillStyle = vgrad(g, x0, 0, x0 + w, 0, dir < 0 ? [[0, col[1]], [1, col[0]]] : [[0, col[0]], [1, col[1]]]);
    g.fillRect(x0, 0, w, H);
    const folds = 7;
    for (let i = 0; i < folds; i++) {
      const fx = x0 + (i + 0.5) * (w / folds) + Math.sin(t + i) * 2;
      const gr = g.createLinearGradient(fx - w / folds / 2, 0, fx + w / folds / 2, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0.35)');
      gr.addColorStop(0.5, 'rgba(255,255,255,0.08)');
      gr.addColorStop(1, 'rgba(0,0,0,0.35)');
      g.fillStyle = gr;
      g.fillRect(fx - w / folds / 2, 0, w / folds, H);
    }
  };
  side(-1);
  side(1);
  // valance
  g.fillStyle = vgrad(g, 0, 0, 0, H * 0.1, [[0, col[1]], [1, col[0]]]);
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(W, 0);
  g.lineTo(W, H * 0.07);
  for (let i = 12; i >= 0; i--) g.quadraticCurveTo(W * (i + 0.5) / 12, H * 0.12, W * i / 12, H * 0.07);
  g.closePath();
  g.fill();
  g.strokeStyle = '#e8b64a';
  g.lineWidth = Math.max(1.5, H * 0.004);
  g.stroke();
}

/** A soft floor shadow ellipse. */
export function shadow(g, x, y, rx, ry, a = 0.35) {
  g.save();
  g.globalAlpha = a;
  const gr = g.createRadialGradient(x, y, 0, x, y, rx);
  gr.addColorStop(0, 'rgba(0,0,0,1)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.translate(x, y);
  g.scale(1, ry / rx);
  g.translate(-x, -y);
  g.fillRect(x - rx, y - rx, rx * 2, rx * 2);
  g.restore();
}

/** Rounded rectangle path. */
export function rrect(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Neon text / stroke helper. */
export function neonStroke(g, col, w, fn, a = 1) {
  g.save();
  g.globalAlpha = a;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = col;
  g.shadowColor = col;
  g.shadowBlur = w * 6;
  g.lineWidth = w * 2.4;
  g.globalAlpha = a * 0.35;
  fn();
  g.stroke();
  g.globalAlpha = a;
  g.shadowBlur = w * 3;
  g.lineWidth = w;
  fn();
  g.stroke();
  g.strokeStyle = '#fff';
  g.shadowBlur = 0;
  g.lineWidth = w * 0.35;
  fn();
  g.stroke();
  g.restore();
}

/** Window frame showing a sky gradient (living room / break room). */
export function windowFrame(g, x, y, w, h, skyStops, u, t = 0) {
  g.fillStyle = vgrad(g, 0, y, 0, y + h, skyStops);
  g.fillRect(x, y, w, h);
  cloud(g, x + w * (0.3 + ((t * 0.01) % 1) * 0.2), y + h * 0.3, w * 0.08, 0.6);
  cloud(g, x + w * 0.75, y + h * 0.55, w * 0.06, 0.5);
  g.strokeStyle = '#f4efe6';
  g.lineWidth = 12 * u;
  g.strokeRect(x, y, w, h);
  g.lineWidth = 6 * u;
  g.beginPath();
  g.moveTo(x + w / 2, y);
  g.lineTo(x + w / 2, y + h);
  g.moveTo(x, y + h / 2);
  g.lineTo(x + w, y + h / 2);
  g.stroke();
}

/** Big glowing digits / text drawn with canvas (for in-world signage). */
export function bigText(g, text, x, y, size, fill, o = {}) {
  g.save();
  g.font = `${o.weight || 900} ${size}px ${o.font || 'system-ui, sans-serif'}`;
  g.textAlign = o.align || 'center';
  g.textBaseline = 'middle';
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = size * 0.3; }
  if (o.stroke) { g.lineWidth = size * 0.08; g.strokeStyle = o.stroke; g.strokeText(text, x, y); }
  g.fillStyle = fill;
  g.fillText(text, x, y);
  g.restore();
}

export { clamp };
