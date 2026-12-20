// Cinematics: particles, light and small maths helpers shared by every film.
//
// Everything is drawn in CSS pixels on a 2D canvas whose transform the stage
// has already set (device-pixel ratio + camera).

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** 0..1 progress of t through [a, b]. */
export const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

export const ease = {
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) * (1 - t),
  inout: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)),
  cubicOut: (t) => 1 - Math.pow(1 - t, 3),
  back: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  elastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1),
  bounce: (t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};

/** Seeded PRNG (mulberry32). */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const PALETTES = {
  party: ['#ff4f6d', '#ffd23f', '#3bceac', '#4d9de0', '#b06bff', '#ff8c42', '#ffffff'],
  gold: ['#fff4c2', '#ffd76a', '#f5b931', '#d9952b', '#fffbe8'],
  royal: ['#ffd76a', '#ff5a8a', '#b46bff', '#ffffff', '#5ad1ff'],
  neon: ['#ff3cac', '#00f0ff', '#faff00', '#7bff4a', '#b026ff'],
  ocean: ['#e8fbff', '#9be7ff', '#4fc3f7', '#ffffff', '#ffe28a'],
  warm: ['#ffcf8a', '#ff9e5e', '#ff6f61', '#ffe6b3', '#ffffff'],
  red: ['#ff3355', '#d6153a', '#ff8fa3', '#ffffff'],
};

/** Soft radial glow (additive). */
export function glow(g, x, y, r, color, a = 1) {
  if (r <= 0 || a <= 0) return;
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = clamp(a, 0, 1);
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
}

/** A cone of stage light from (x, y) pointing at angle a (radians, 0 = down). */
export function spotlight(g, x, y, a, len, width, color = 'rgba(255,240,200,0.35)') {
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.translate(x, y);
  g.rotate(a);
  const gr = g.createLinearGradient(0, 0, 0, len);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-width * 0.06, 0);
  g.lineTo(width * 0.06, 0);
  g.lineTo(width / 2, len);
  g.lineTo(-width / 2, len);
  g.closePath();
  g.fill();
  g.restore();
}

/** A four-pointed twinkle star. */
export function twinkle(g, x, y, r, color = '#fff', a = 1) {
  if (a <= 0 || r <= 0) return;
  g.save();
  g.globalAlpha = clamp(a, 0, 1);
  g.translate(x, y);
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 ? r * 0.18 : r;
    const an = (i / 8) * TAU;
    g.lineTo(Math.sin(an) * rr, -Math.cos(an) * rr);
  }
  g.closePath();
  g.fill();
  g.restore();
  glow(g, x, y, r * 1.6, color, a * 0.5);
}

/** Heart path centred at (x, y), size s. */
export function heartPath(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.35);
  g.bezierCurveTo(x - s * 0.95, y - s * 0.25, x - s * 0.45, y - s * 0.95, x, y - s * 0.45);
  g.bezierCurveTo(x + s * 0.45, y - s * 0.95, x + s * 0.95, y - s * 0.25, x, y + s * 0.35);
  g.closePath();
}

/** Point on a heart curve, k in 0..1. */
export function heartPoint(k, s) {
  const t = k * TAU;
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
  return [(x / 17) * s, (y / 17) * s];
}

// ---------------------------------------------------------------------------
// Particles. One pool per layer; kinds:
//   confetti  spinning paper rectangles that flutter as they fall
//   spark     additive glowing dot with a short trail
//   ember     slow rising glow
//   smoke     soft grey puff that grows and fades
//   star      twinkle
//   bubble    hollow rising bubble that wobbles
//   heart     small red heart
//   note      music note
//   drop      water droplet (streak)
//   petal     drifting petal
//   coin      spinning gold coin
//   snow      soft white flake
export class Particles {
  constructor(max = 900, scale = 1) {
    this.list = [];
    this.max = max;
    this.k = scale; // particle-count multiplier (reduced motion / small screens)
    this.gravity = 600;
    this.wind = 0;
  }

  add(p) {
    if (this.list.length >= this.max) this.list.shift();
    const d = {
      kind: 'confetti', x: 0, y: 0, vx: 0, vy: 0, life: 2, age: 0, size: 6, color: '#fff',
      rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 10, g: 1, drag: 0.6, a: 1, flip: Math.random() * TAU,
    };
    Object.assign(d, p);
    d.px = d.x; d.py = d.y;
    this.list.push(d);
    return d;
  }

  /** Radial burst. */
  burst(x, y, n, o = {}) {
    const pal = o.colors || PALETTES.party;
    n = Math.max(1, Math.round(n * this.k));
    for (let i = 0; i < n; i++) {
      const a = (o.angle ?? -Math.PI / 2) + (Math.random() - 0.5) * (o.spread ?? TAU);
      const sp = (o.speed ?? 400) * (0.35 + Math.random() * 0.75);
      this.add({
        kind: o.kind || 'confetti', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: (o.life ?? 2.2) * (0.6 + Math.random() * 0.6), size: (o.size ?? 7) * (0.6 + Math.random() * 0.8),
        color: pal[(Math.random() * pal.length) | 0], g: o.g ?? 1, drag: o.drag ?? 0.8,
      });
    }
  }

  /** Firework shell: ring of sparks plus glitter. */
  firework(x, y, o = {}) {
    const pal = o.colors || PALETTES.party;
    const c1 = pal[(Math.random() * pal.length) | 0];
    const c2 = pal[(Math.random() * pal.length) | 0];
    const n = Math.round((o.n ?? 70) * this.k);
    const sp = o.speed ?? 320;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random() * 0.05;
      const s = sp * (0.85 + Math.random() * 0.3);
      this.add({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1.4 + Math.random() * 0.6, size: o.size ?? 2.6, color: i % 3 ? c1 : c2, g: 0.25, drag: 1.6 });
    }
    for (let i = 0; i < n / 3; i++) {
      const a = Math.random() * TAU, s = sp * Math.random() * 0.6;
      this.add({ kind: 'star', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1.2 + Math.random(), size: 3 + Math.random() * 3, color: '#fff', g: 0.2, drag: 1.4 });
    }
  }

  /** Continuous emitter helper: call every frame. */
  emit(rate, dt, make) {
    const n = rate * dt * this.k;
    let k = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
    while (k-- > 0) this.add(make());
  }

  update(dt) {
    const G = this.gravity;
    const keep = [];
    for (const p of this.list) {
      p.age += dt;
      if (p.age >= p.life) continue;
      p.px = p.x; p.py = p.y;
      const dr = Math.exp(-p.drag * dt);
      p.vx = p.vx * dr + this.wind * dt;
      p.vy = p.vy * dr + G * p.g * dt;
      if (p.kind === 'confetti' || p.kind === 'petal') {
        // flutter: terminal velocity and sideways sway
        p.vy = Math.min(p.vy, 130 + p.size * 6);
        p.vx += Math.sin(p.age * 5 + p.flip) * 60 * dt;
      }
      if (p.kind === 'bubble' || p.kind === 'ember' || p.kind === 'note') p.vx += Math.sin(p.age * 4 + p.flip) * 40 * dt;
      if (p.kind === 'snow') { p.vy = Math.min(p.vy, 40 + p.size * 4); p.vx += Math.sin(p.age * 2 + p.flip) * 20 * dt; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.flip += dt * 9;
      keep.push(p);
    }
    this.list = keep;
  }

  draw(g) {
    for (const p of this.list) {
      const k = p.age / p.life;
      const fade = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      const a = fade * p.a;
      switch (p.kind) {
        case 'confetti': {
          g.save();
          g.globalAlpha = a;
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          const sy = Math.cos(p.flip);
          g.scale(1, sy);
          g.fillStyle = p.color;
          g.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
          if (sy < 0) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6); }
          g.restore();
          break;
        }
        case 'spark': {
          g.save();
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = a;
          g.strokeStyle = p.color;
          g.lineWidth = p.size;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(p.x, p.y);
          g.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
          g.stroke();
          g.globalAlpha = a * 0.35;
          g.lineWidth = p.size * 3;
          g.stroke();
          g.restore();
          break;
        }
        case 'ember':
          glow(g, p.x, p.y, p.size * 3, p.color, a * 0.8);
          break;
        case 'smoke': {
          const r = p.size * (1 + k * 2.5);
          g.save();
          g.globalAlpha = a * 0.35 * (1 - k);
          const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          gr.addColorStop(0, p.color);
          gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr;
          g.fillRect(p.x - r, p.y - r, r * 2, r * 2);
          g.restore();
          break;
        }
        case 'star':
          twinkle(g, p.x, p.y, p.size * (0.6 + 0.4 * Math.sin(p.age * 18 + p.flip)), p.color, a);
          break;
        case 'bubble':
          g.save();
          g.globalAlpha = a * 0.8;
          g.strokeStyle = p.color;
          g.lineWidth = Math.max(1, p.size * 0.12);
          g.beginPath();
          g.arc(p.x, p.y, p.size, 0, TAU);
          g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.6)';
          g.beginPath();
          g.arc(p.x - p.size * 0.35, p.y - p.size * 0.35, p.size * 0.22, 0, TAU);
          g.fill();
          g.restore();
          break;
        case 'heart':
          g.save();
          g.globalAlpha = a;
          g.fillStyle = p.color;
          g.translate(p.x, p.y);
          g.rotate(Math.sin(p.rot) * 0.3);
          heartPath(g, 0, 0, p.size);
          g.fill();
          g.restore();
          break;
        case 'note':
          g.save();
          g.globalAlpha = a;
          g.fillStyle = p.color;
          g.strokeStyle = p.color;
          g.translate(p.x, p.y);
          g.rotate(Math.sin(p.age * 3 + p.flip) * 0.25);
          g.beginPath();
          g.ellipse(0, 0, p.size * 0.62, p.size * 0.45, -0.4, 0, TAU);
          g.fill();
          g.lineWidth = p.size * 0.16;
          g.beginPath();
          g.moveTo(p.size * 0.55, -p.size * 0.1);
          g.lineTo(p.size * 0.55, -p.size * 1.9);
          g.quadraticCurveTo(p.size * 1.3, -p.size * 1.4, p.size * 1.1, -p.size * 0.9);
          g.stroke();
          g.restore();
          break;
        case 'drop':
          g.save();
          g.globalAlpha = a * 0.8;
          g.strokeStyle = p.color;
          g.lineCap = 'round';
          g.lineWidth = p.size;
          g.beginPath();
          g.moveTo(p.x, p.y);
          g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
          g.stroke();
          g.restore();
          break;
        case 'petal':
          g.save();
          g.globalAlpha = a;
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          g.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(p.flip * 0.5)));
          g.fillStyle = p.color;
          g.beginPath();
          g.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, TAU);
          g.fill();
          g.restore();
          break;
        case 'coin': {
          g.save();
          g.globalAlpha = a;
          g.translate(p.x, p.y);
          const sx = Math.cos(p.flip * 0.7);
          g.scale(Math.max(0.12, Math.abs(sx)), 1);
          const gr = g.createLinearGradient(-p.size, -p.size, p.size, p.size);
          gr.addColorStop(0, '#fff4b0');
          gr.addColorStop(0.5, '#f2b632');
          gr.addColorStop(1, '#a8680e');
          g.fillStyle = gr;
          g.beginPath();
          g.arc(0, 0, p.size, 0, TAU);
          g.fill();
          g.strokeStyle = '#8a5408';
          g.lineWidth = p.size * 0.12;
          g.beginPath();
          g.arc(0, 0, p.size * 0.72, 0, TAU);
          g.stroke();
          g.restore();
          break;
        }
        case 'snow':
          g.save();
          g.globalAlpha = a * 0.9;
          g.fillStyle = p.color;
          g.beginPath();
          g.arc(p.x, p.y, p.size, 0, TAU);
          g.fill();
          g.restore();
          break;
        default:
          break;
      }
    }
  }

  get count() { return this.list.length; }
  clear() { this.list = []; }
}
