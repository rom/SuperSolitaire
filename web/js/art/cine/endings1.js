// Level-win endings 1–10.
//
// Each ending: {id, name:{en,sv}, dur, setup(S) -> st, draw(S, st, t, dt), script?(S, st)}
//   S  = the stage (see engine.js): g / gf (back / front canvas), W, H, u, cards, fx, fxf, ...
//   t  = seconds since the ending started (keeps running past dur under the stats panel)
import { TAU, clamp, lerp, span, ease, glow, spotlight, twinkle, rng, PALETTES, heartPath } from './fx.js';
import { deck52, SUITS } from './cards.js';
import { sky, sun, sea, palm, felt, vignette, vgrad, woodFloor, bricks, rrect, cloud, shadow, windowFrame, bigText, stars } from './paint.js';

const card = (suit, rank) => ({ suit, rank });

// ---------------------------------------------------------------------------
// 1. Classic Cascade — the bouncing, trailing cards every solitaire player knows.
const cascade = {
  id: 'classic-cascade',
  name: { en: 'Classic Cascade', sv: 'Klassisk kaskad' },
  dur: 7.5,
  setup(S) {
    return { flying: [], next: 0, launched: 0, rank: 13, suit: 0, r: rng(41) };
  },
  draw(S, st, t, dt) {
    const { W, H, u } = S;
    const w = 92 * u, h = w * 1.4;
    const pg = S.persist();
    if (S.persistDirty) {
      felt(pg, W, H, 'green');
      S.persistDirty = false;
      st.flying = [];
    }
    const piles = SUITS.map((s, i) => ({ x: W - (4 - i) * (w * 1.18) - w * 0.2, y: h * 0.75 }));
    // launch from the foundations: K..A, suit by suit
    const every = S.reduced ? 0.5 : 0.28;
    while (t >= st.next && st.rank >= 1 && t < 7) {
      const p = piles[st.suit];
      const r = st.r;
      st.flying.push({
        c: card(SUITS[st.suit], st.rank), x: p.x, y: p.y,
        vx: -(120 + r() * 380) * u * (r() < 0.2 ? -0.6 : 1), vy: -(r() * 260) * u,
      });
      S.cue('cascade');
      st.suit = (st.suit + 1) % 4;
      if (st.suit === 0) st.rank--;
      st.next += every;
    }
    const G = 1500 * u;
    const steps = 3;
    for (const f of st.flying) {
      for (let k = 0; k < steps; k++) {
        const d = dt / steps;
        f.vy += G * d;
        f.x += f.vx * d;
        f.y += f.vy * d;
        if (f.y > H - h / 2) {
          f.y = H - h / 2;
          f.vy = -Math.abs(f.vy) * 0.78;
          if (Math.abs(f.vy) < 80 * u) f.vy = -360 * u; // keep hopping like the original
        }
        S.cards.draw(pg, f.c, f.x, f.y, w, { shadow: 0 });
      }
    }
    st.flying = st.flying.filter((f) => f.x > -w && f.x < W + w);
    S.g.drawImage(S.persistC, 0, 0, W, H);
    // the remaining foundation piles
    const g = S.g;
    piles.forEach((p, i) => {
      g.strokeStyle = 'rgba(255,255,255,0.25)';
      g.lineWidth = 2 * u;
      rrect(g, p.x - w / 2, p.y - h / 2, w, h, w * 0.08);
      g.stroke();
      const launchedOfSuit = (13 - st.rank) + (i < st.suit ? 1 : 0);
      const top = 13 - launchedOfSuit;
      if (top >= 1) S.cards.draw(g, card(SUITS[i], top), p.x, p.y, w, { shadow: 0.6 });
    });
  },
};

// ---------------------------------------------------------------------------
// 2. Sunset Toast — two flutes clink at a resort sunset; the bubbles carry cards up into the sky.
function flute(g, x, y, s, fill, tilt, t) {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  // bowl
  const bowl = () => {
    g.beginPath();
    g.moveTo(-s * 0.26, -s * 1.5);
    g.quadraticCurveTo(-s * 0.3, -s * 0.55, -s * 0.06, -s * 0.38);
    g.lineTo(s * 0.06, -s * 0.38);
    g.quadraticCurveTo(s * 0.3, -s * 0.55, s * 0.26, -s * 1.5);
    g.closePath();
  };
  g.fillStyle = 'rgba(255,255,255,0.12)';
  bowl();
  g.fill();
  // liquid
  g.save();
  bowl();
  g.clip();
  const ly = lerp(-s * 0.4, -s * 1.28, fill);
  g.fillStyle = vgrad(g, 0, ly, 0, -s * 0.4, [[0, '#fff1b8'], [1, '#e9b23f']]);
  g.fillRect(-s, ly, s * 2, s * 2);
  g.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 9; i++) {
    const by = -s * 0.42 - ((t * 0.6 + i * 0.137) % 1) * (s * 0.4 + (-s * 0.4 - ly));
    g.beginPath();
    g.arc(Math.sin(i * 3.1) * s * 0.08, by, s * 0.014, 0, TAU);
    g.fill();
  }
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = s * 0.018;
  bowl();
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.5)';
  g.beginPath();
  g.moveTo(-s * 0.17, -s * 1.38);
  g.quadraticCurveTo(-s * 0.2, -s * 0.8, -s * 0.1, -s * 0.55);
  g.stroke();
  // stem and foot
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.fillRect(-s * 0.015, -s * 0.38, s * 0.03, s * 0.36);
  g.beginPath();
  g.ellipse(0, 0, s * 0.2, s * 0.04, 0, 0, TAU);
  g.fill();
  g.restore();
}

const toast = {
  id: 'sunset-toast',
  name: { en: 'Sunset Toast', sv: 'Skål i solnedgången' },
  dur: 7.5,
  setup() { return { rising: [], spawned: 0, clinked: false, r: rng(7) }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    const hz = H * 0.62;
    sky(g, W, H, [[0, '#2b1650'], [0.35, '#a1386b'], [0.6, '#ff8a4c'], [0.62, '#ffc36b']], 0, hz);
    const sunY = hz - 40 * u + t * 6 * u;
    sun(g, W * 0.5, sunY, 70 * u, '#fff2c4', '#ff9a3c');
    cloud(g, W * 0.2 + t * 6 * u, H * 0.18, 60 * u, 0.25, '#ffd6e8');
    cloud(g, W * 0.8 - t * 4 * u, H * 0.28, 45 * u, 0.2, '#ffd6e8');
    sea(g, W, H, hz, t, { top: '#c25a6a', bot: '#2b1a3c', sx: W * 0.5, glint: '#ffd08a' });
    palm(g, W * 0.06, H, H * 0.75, 0.25, t);
    palm(g, W * 0.95, H, H * 0.6, -0.3, t + 1);
    // flutes slide in and clink at 1.7 s
    const k = ease.back(span(t, 0.2, 1.7));
    const s = 190 * u;
    const cy = H * 0.98;
    const gap = lerp(W * 0.42, s * 0.24, k);
    const tilt = lerp(-0.05, 0.22, k);
    flute(gf, W / 2 - gap, cy, s, 0.85, tilt, t);
    flute(gf, W / 2 + gap, cy, s, 0.85, -tilt, t + 0.4);
    if (!st.clinked && t > 1.7) {
      st.clinked = true;
      S.cue('clink');
      S.flash('#fff6d8', 350, 0.45);
      const x = W / 2, y = cy - s * 1.42;
      S.fxf.burst(x, y, 40, { kind: 'star', colors: PALETTES.gold, speed: 380 * u, life: 1.2, size: 5 * u, g: 0.1 });
      S.fxf.burst(x, y, 50, { kind: 'spark', colors: PALETTES.gold, speed: 520 * u, life: 0.9, size: 2.2 * u, g: 0.2 });
    }
    // bubbles carrying cards rise from the rims
    if (t > 1.8) {
      const want = Math.min(26, Math.floor((t - 1.8) * 6));
      while (st.spawned < want) {
        const r = st.r;
        const side = st.spawned % 2 ? 1 : -1;
        st.rising.push({ c: deck52(5)[st.spawned % 52], x: W / 2 + side * s * 0.25, y: cy - s * 1.45, vx: side * (30 + r() * 140) * u, vy: -(140 + r() * 120) * u, ph: r() * TAU, born: t });
        st.spawned++;
      }
    }
    for (const b of st.rising) {
      b.x += (b.vx + Math.sin(t * 2 + b.ph) * 40 * u) * dt;
      b.y += b.vy * dt;
      b.vx *= 0.995;
      const age = t - b.born;
      const w = (30 + Math.min(age, 2) * 22) * u;
      const a = clamp(age * 3, 0, 1) * clamp((b.y + 100 * u) / (H * 0.2), 0, 1);
      g.save();
      g.globalAlpha = a * 0.9;
      g.strokeStyle = 'rgba(255,255,255,0.7)';
      g.lineWidth = 1.6 * u;
      g.beginPath();
      g.arc(b.x, b.y, w * 0.95, 0, TAU);
      g.stroke();
      g.fillStyle = 'rgba(255,240,220,0.08)';
      g.fill();
      g.restore();
      S.cards.draw(g, b.c, b.x, b.y, w, { rot: Math.sin(t * 1.5 + b.ph) * 0.3, alpha: a, shadow: 0 });
      glow(g, b.x - w * 0.35, b.y - w * 0.35, w * 0.25, '#ffffff', a * 0.6);
    }
    if (t > 2) S.fx.emit(18, dt, () => ({ kind: 'bubble', x: W / 2 + (Math.random() - 0.5) * s * 0.6, y: cy - s * 1.4, vx: (Math.random() - 0.5) * 60 * u, vy: -(80 + Math.random() * 120) * u, g: 0, drag: 0.2, size: (2 + Math.random() * 5) * u, life: 3, color: 'rgba(255,255,255,0.85)' }));
    vignette(gf, W, H, 0.45);
  },
};

// ---------------------------------------------------------------------------
// 3. Piano Keys — a keyboard of cards plays a glissando under a spotlight.
const piano = {
  id: 'card-piano',
  name: { en: 'Card Piano', sv: 'Kortpiano' },
  dur: 7.5,
  setup() { return { lastKey: -1 }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    sky(g, W, H, [[0, '#0b0814'], [0.6, '#1d1230'], [1, '#0a0710']]);
    // stage curtain glow
    for (let i = 0; i < 12; i++) {
      g.fillStyle = `rgba(120,30,60,${0.08 + (i % 2) * 0.05})`;
      g.fillRect((i / 12) * W, 0, W / 24, H * 0.6);
    }
    spotlight(g, W * 0.5, -H * 0.05, 0, H * 1.1, W * 0.75, 'rgba(255,230,190,0.32)');
    spotlight(g, W * 0.12, -H * 0.05, -0.5, H * 1.1, W * 0.4, `rgba(150,90,255,${0.15 + 0.1 * Math.sin(t * 2)})`);
    spotlight(g, W * 0.88, -H * 0.05, 0.5, H * 1.1, W * 0.4, `rgba(255,90,170,${0.15 + 0.1 * Math.cos(t * 2)})`);
    S.cam.z = 1 + span(t, 0, 6) * 0.08;
    const n = 13;
    const kw = Math.min(W * 0.92 / n, 110 * u);
    const x0 = W / 2 - (n * kw) / 2 + kw / 2;
    const ky = H * 0.64;
    // the piano body
    const bx = x0 - kw * 0.9, bw = n * kw + kw * 0.8;
    g.fillStyle = vgrad(g, 0, ky - kw * 1.6, 0, ky + kw * 1.4, [[0, '#26222b'], [0.5, '#0a090c'], [1, '#000']]);
    rrect(g, bx, ky - kw * 1.5, bw, kw * 2.9, kw * 0.2);
    g.fill();
    g.strokeStyle = 'rgba(255,215,140,0.5)';
    g.lineWidth = 2 * u;
    g.stroke();
    bigText(g, 'SUPER  SOLITAIRE', W / 2, ky - kw * 1.15, kw * 0.32, '#e9c46a', { weight: 800, glow: 'rgba(255,200,100,0.6)' });
    // the melody: up, down, then a glissando
    const seq = [0, 2, 4, 5, 7, 9, 11, 12, 11, 9, 7, 4, 0, 4, 7, 12];
    const step = 0.24;
    const play = (i) => {
      let d = 0;
      for (let k = 0; k < seq.length; k++) {
        const tt = 0.6 + k * step;
        if (seq[k] === i) d = Math.max(d, 1 - clamp(Math.abs(t - tt) / 0.2, 0, 1));
      }
      const gl = 0.6 + seq.length * step + 0.3 + i * 0.07; // glissando
      d = Math.max(d, 1 - clamp(Math.abs(t - gl) / 0.12, 0, 1));
      return d;
    };
    const cur = Math.floor((t - 0.6) / step);
    if (cur !== st.lastKey && cur >= 0 && cur < seq.length) {
      st.lastKey = cur;
      const i = seq[cur];
      S.cue('note');
      S.fx.add({ kind: 'note', x: x0 + i * kw, y: ky - kw * 0.8, vx: (Math.random() - 0.5) * 40 * u, vy: -140 * u, g: -0.05, drag: 0.4, size: 16 * u, life: 2.4, color: PALETTES.neon[i % 5] });
    }
    for (let i = 0; i < n; i++) {
      const d = play(i);
      const x = x0 + i * kw;
      const c = card(['S', 'H', 'D', 'C'][i % 4], i + 1);
      if (d > 0.3) glow(g, x, ky, kw * 1.2, PALETTES.neon[i % 5], d * 0.5);
      S.cards.draw(g, c, x, ky + d * kw * 0.12, kw * 0.94, { skew: d * 0.1, shadow: 0.5 });
    }
    // black keys: backs, smaller, between
    for (let i = 0; i < n - 1; i++) {
      if ([2, 6, 9].includes(i)) continue;
      const x = x0 + i * kw + kw / 2;
      S.cards.draw(g, null, x, ky - kw * 0.42, kw * 0.48, { shadow: 0.8 });
    }
    if (t > 4.6) S.fx.emit(20, dt, () => ({ kind: 'note', x: Math.random() * W, y: ky - kw, vx: 0, vy: -(80 + Math.random() * 100) * u, g: -0.02, size: (10 + Math.random() * 10) * u, life: 2.6, color: PALETTES.neon[(Math.random() * 5) | 0] }));
    vignette(gf, W, H, 0.55);
  },
};

// ---------------------------------------------------------------------------
// 4. Kitty Chaos — the house cat swats the winning hand off the coffee table.
function drawCat(g, x, y, s, t, paw, look) {
  g.save();
  g.translate(x, y);
  const fur = '#e08a3c', dark = '#a85a1c', belly = '#fbe3c6';
  // tail
  g.strokeStyle = fur;
  g.lineCap = 'round';
  g.lineWidth = s * 0.12;
  g.beginPath();
  g.moveTo(s * 0.45, -s * 0.12);
  const sw = Math.sin(t * 2.2) * s * 0.25;
  g.bezierCurveTo(s * 1.1, -s * 0.05, s * 0.9 + sw, -s * 0.7, s * 1.05 + sw * 1.3, -s * 0.95);
  g.stroke();
  g.strokeStyle = dark;
  g.lineWidth = s * 0.05;
  g.setLineDash([s * 0.06, s * 0.1]);
  g.stroke();
  g.setLineDash([]);
  // body
  g.fillStyle = vgrad(g, 0, -s * 0.9, 0, 0, [[0, '#f3a65a'], [1, fur]]);
  g.beginPath();
  g.ellipse(s * 0.1, -s * 0.38, s * 0.55, s * 0.42, 0, 0, TAU);
  g.fill();
  g.fillStyle = belly;
  g.beginPath();
  g.ellipse(-s * 0.18, -s * 0.3, s * 0.2, s * 0.28, 0.2, 0, TAU);
  g.fill();
  // stripes
  g.strokeStyle = dark;
  g.lineWidth = s * 0.04;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.arc(s * (0.15 + i * 0.12), -s * 0.38, s * 0.38, -2.1, -1.4);
    g.stroke();
  }
  // back paw (standing)
  g.fillStyle = fur;
  g.beginPath();
  g.ellipse(s * 0.38, -s * 0.03, s * 0.16, s * 0.07, 0, 0, TAU);
  g.fill();
  // swatting front paw
  const pa = -0.3 - paw * 1.4;
  g.save();
  g.translate(-s * 0.2, -s * 0.45);
  g.rotate(pa);
  g.fillStyle = fur;
  rrect(g, -s * 0.07, 0, s * 0.14, s * 0.5, s * 0.07);
  g.fill();
  g.fillStyle = belly;
  g.beginPath();
  g.ellipse(0, s * 0.5, s * 0.1, s * 0.08, 0, 0, TAU);
  g.fill();
  g.restore();
  g.fillStyle = fur;
  g.beginPath();
  g.ellipse(-s * 0.05, -s * 0.03, s * 0.14, s * 0.07, 0, 0, TAU);
  g.fill();
  // head
  g.save();
  g.translate(-s * 0.32, -s * 0.85);
  g.rotate(look * 0.25);
  g.fillStyle = fur;
  for (const d of [-1, 1]) {
    g.beginPath();
    g.moveTo(d * s * 0.12, -s * 0.16);
    g.lineTo(d * s * 0.3, -s * 0.42);
    g.lineTo(d * s * 0.32, -s * 0.08);
    g.closePath();
    g.fill();
    g.fillStyle = '#f7b7a6';
    g.beginPath();
    g.moveTo(d * s * 0.17, -s * 0.17);
    g.lineTo(d * s * 0.28, -s * 0.34);
    g.lineTo(d * s * 0.28, -s * 0.13);
    g.closePath();
    g.fill();
    g.fillStyle = fur;
  }
  g.fillStyle = vgrad(g, 0, -s * 0.3, 0, s * 0.25, [[0, '#f4ad62'], [1, fur]]);
  g.beginPath();
  g.ellipse(0, 0, s * 0.33, s * 0.27, 0, 0, TAU);
  g.fill();
  g.fillStyle = belly;
  g.beginPath();
  g.ellipse(0, s * 0.11, s * 0.17, s * 0.12, 0, 0, TAU);
  g.fill();
  g.strokeStyle = dark;
  g.lineWidth = s * 0.03;
  for (const dx of [-0.08, 0, 0.08]) {
    g.beginPath();
    g.moveTo(dx * s, -s * 0.26);
    g.lineTo(dx * s * 0.6, -s * 0.15);
    g.stroke();
  }
  // eyes follow the cards
  for (const d of [-1, 1]) {
    g.fillStyle = '#c8e85a';
    g.beginPath();
    g.ellipse(d * s * 0.12, -s * 0.02, s * 0.065, s * 0.075, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#111';
    g.beginPath();
    g.ellipse(d * s * 0.12 + look * s * 0.025, -s * 0.02, s * 0.02, s * 0.065, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(d * s * 0.12 + s * 0.02, -s * 0.05, s * 0.012, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#e06b7a';
  g.beginPath();
  g.moveTo(-s * 0.03, s * 0.07);
  g.lineTo(s * 0.03, s * 0.07);
  g.lineTo(0, s * 0.11);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.8)';
  g.lineWidth = s * 0.008;
  for (const d of [-1, 1]) for (const k of [-1, 0, 1]) {
    g.beginPath();
    g.moveTo(d * s * 0.08, s * 0.11);
    g.lineTo(d * s * 0.42, s * (0.06 + k * 0.05));
    g.stroke();
  }
  g.restore();
  g.restore();
}

const kitty = {
  id: 'kitty-chaos',
  name: { en: 'Kitty Chaos', sv: 'Kattkaos' },
  dur: 7.5,
  setup(S) {
    const d = deck52(4).slice(0, 15);
    return { cards: d.map((c, i) => ({ c, i, x: 0, y: 0, vx: 0, vy: 0, rot: (i - 7) * 0.05, vr: 0, free: false, rest: false })), hits: 0 };
  },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    // cozy living room
    g.fillStyle = vgrad(g, 0, 0, 0, H, [[0, '#6b3f2e'], [1, '#4a2a1e']]);
    g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 34 * u) {
      g.fillStyle = 'rgba(255,220,170,0.05)';
      g.fillRect(x, 0, 14 * u, H * 0.7);
    }
    windowFrame(g, W * 0.08, H * 0.1, W * 0.26, H * 0.36, [[0, '#244a80'], [1, '#e7a96a']], u, t);
    glow(g, W * 0.82, H * 0.25, 260 * u, 'rgba(255,190,110,0.5)', 0.7); // lamp
    g.fillStyle = '#f5d9a8';
    g.beginPath();
    g.moveTo(W * 0.78, H * 0.16);
    g.lineTo(W * 0.86, H * 0.16);
    g.lineTo(W * 0.88, H * 0.27);
    g.lineTo(W * 0.76, H * 0.27);
    g.closePath();
    g.fill();
    woodFloor(g, W, H, H * 0.7, ['#8a5530', '#3a2010']);
    // rug
    g.fillStyle = '#7c2433';
    g.beginPath();
    g.ellipse(W / 2, H * 0.88, W * 0.42, H * 0.1, 0, 0, TAU);
    g.fill();
    g.strokeStyle = '#e8c070';
    g.lineWidth = 4 * u;
    g.beginPath();
    g.ellipse(W / 2, H * 0.88, W * 0.38, H * 0.085, 0, 0, TAU);
    g.stroke();
    // coffee table
    const tx = W * 0.44, ty = H * 0.66, tw = W * 0.42;
    g.fillStyle = '#5b3418';
    g.fillRect(tx - tw / 2 + 10 * u, ty, 14 * u, H * 0.14);
    g.fillRect(tx + tw / 2 - 24 * u, ty, 14 * u, H * 0.14);
    g.fillStyle = vgrad(g, 0, ty - 18 * u, 0, ty + 10 * u, [[0, '#b07040'], [1, '#6b3d1c']]);
    rrect(g, tx - tw / 2, ty - 16 * u, tw, 26 * u, 6 * u);
    g.fill();
    const w = 64 * u;
    // the cat
    const swats = [1.0, 2.0, 3.0, 3.8, 4.5];
    let paw = 0;
    for (const s of swats) paw = Math.max(paw, Math.max(0, 1 - Math.abs(t - s) / 0.18));
    const cx = tx + tw / 2 - 20 * u, cy = ty - 16 * u;
    // cards on the table: a messy fanned pile
    st.cards.forEach((c, i) => {
      if (!c.free) {
        c.x = tx - tw * 0.1 + (i - 7) * w * 0.32;
        c.y = ty - 16 * u - w * 0.72 + Math.abs(i - 7) * 1.5 * u;
      }
    });
    for (let k = 0; k < swats.length; k++) {
      if (t >= swats[k] && st.hits <= k) {
        st.hits = k + 1;
        S.cue('swat');
        S.shake(0.4);
        // swat the right-most cards still on the table
        const left = st.cards.filter((c) => !c.free).sort((a, b) => b.x - a.x);
        const n = k === swats.length - 1 ? left.length : 3;
        left.slice(0, n).forEach((c, j) => {
          c.free = true;
          c.vx = -(300 + Math.random() * 500) * u;
          c.vy = -(300 + Math.random() * 400 + j * 60) * u;
          c.vr = (Math.random() - 0.5) * 14;
        });
      }
    }
    const floor = H * 0.86;
    for (const c of st.cards) {
      if (c.free && !c.rest) {
        c.vy += 1600 * u * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.vr * dt;
        c.vx *= Math.exp(-dt * 0.6);
        if (c.y > floor + (c.i % 5) * 10 * u) {
          c.y = floor + (c.i % 5) * 10 * u;
          c.vy *= -0.3;
          c.vx *= 0.5;
          c.vr *= 0.4;
          if (Math.abs(c.vy) < 60 * u) { c.rest = true; c.flat = 0; }
        }
      }
      if (c.rest) c.flat = Math.min(1, (c.flat || 0) + dt * 3);
      S.cards.draw(g, c.c, c.x, c.y, w, { rot: c.rot, skew: c.rest ? c.flat * 0.55 : 0, shadow: c.free ? 1 : 0.4 });
    }
    const flying = st.cards.filter((c) => c.free && !c.rest);
    const look = flying.length ? clamp((flying[0].x - cx) / (W * 0.3), -1, 1) : Math.sin(t * 0.8) * 0.3;
    shadow(g, cx + 20 * u, cy, 120 * u, 16 * u, 0.4);
    drawCat(gf, cx, cy, 190 * u, t, paw, look);
    if (t > 5) {
      // content cat: a little heart floats up
      if (!st.heart) { st.heart = true; S.fxf.add({ kind: 'heart', x: cx - 60 * u, y: cy - 220 * u, vx: 0, vy: -40 * u, g: 0, drag: 0, size: 26 * u, life: 2.5, color: '#ff5a7a' }); }
    }
    vignette(gf, W, H, 0.5);
  },
};

// ---------------------------------------------------------------------------
// 5. Coffee Break — the steam from a break-room mug curls up into cards.
const coffee = {
  id: 'coffee-break',
  name: { en: 'Coffee Break', sv: 'Fikapaus' },
  dur: 7.5,
  setup() { return { d: deck52(12) }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    // tiled break-room wall + window
    g.fillStyle = '#d7e3e6';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,150,160,0.35)';
    g.lineWidth = 1;
    for (let x = 0; x < W; x += 48 * u) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H * 0.72); g.stroke(); }
    for (let y = 0; y < H * 0.72; y += 48 * u) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    windowFrame(g, W * 0.62, H * 0.08, W * 0.3, H * 0.34, [[0, '#5ea8e8'], [1, '#d6ecff']], u, t * 10);
    // counter
    g.fillStyle = vgrad(g, 0, H * 0.72, 0, H, [[0, '#f2f2f0'], [0.05, '#c9cdd0'], [1, '#8d959b']]);
    g.fillRect(0, H * 0.72, W, H * 0.28);
    S.cam.z = 1 + ease.inout(span(t, 0, 7)) * 0.12;
    S.cam.y = -ease.inout(span(t, 0, 7)) * 0.04;
    // mug
    const mx = W / 2, my = H * 0.8, mw = 170 * u, mh = 190 * u;
    shadow(g, mx, my + 6 * u, mw * 0.8, 20 * u, 0.4);
    g.save();
    g.lineWidth = 26 * u;
    g.strokeStyle = '#c53a2e';
    g.beginPath();
    g.arc(mx + mw * 0.55, my - mh * 0.5, mh * 0.24, -1.3, 1.3);
    g.stroke();
    g.fillStyle = vgrad(g, mx - mw / 2, 0, mx + mw / 2, 0, [[0, '#8f2219'], [0.3, '#e0503f'], [0.7, '#c53a2e'], [1, '#7a1a12']]);
    g.beginPath();
    g.moveTo(mx - mw / 2, my - mh);
    g.lineTo(mx + mw / 2, my - mh);
    g.lineTo(mx + mw * 0.46, my - 8 * u);
    g.quadraticCurveTo(mx, my + 6 * u, mx - mw * 0.46, my - 8 * u);
    g.closePath();
    g.fill();
    g.fillStyle = '#3a1d0c';
    g.beginPath();
    g.ellipse(mx, my - mh, mw / 2, 16 * u, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#6b3a1a';
    g.beginPath();
    g.ellipse(mx, my - mh + 3 * u, mw / 2 - 10 * u, 11 * u, 0, 0, TAU);
    g.fill();
    // a white spade on the mug
    g.fillStyle = '#fff';
    g.font = `900 ${mh * 0.42}px serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('\u2660', mx, my - mh * 0.48);
    g.restore();
    // steam ribbons
    g.save();
    g.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.lineWidth = (10 - k * 2) * u;
      g.beginPath();
      for (let i = 0; i <= 30; i++) {
        const q = i / 30;
        const x = mx + (k - 1) * 30 * u + Math.sin(q * 7 - t * 2.5 + k * 2) * 28 * u * q;
        const y = my - mh - q * H * 0.4;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.globalAlpha = 0.6;
      g.stroke();
    }
    g.restore();
    // cards condense out of the steam and spiral upward
    const n = S.reduced ? 12 : 26;
    for (let i = 0; i < n; i++) {
      const born = 0.5 + i * 0.2;
      const a = t - born;
      if (a < 0) continue;
      const q = a / 3.2;
      const ang = a * 2.4 + i;
      const rad = (20 + q * 260) * u;
      const x = mx + Math.cos(ang) * rad;
      const y = my - mh - 40 * u - q * H * 0.75;
      const w = (26 + Math.min(q, 1) * 50) * u;
      const al = clamp(a * 2, 0, 1) * clamp(1.3 - q, 0, 1);
      if (al <= 0) continue;
      S.cards.draw(Math.sin(ang) > 0 ? gf : g, st.d[i % 52], x, y, w, { rot: Math.sin(ang) * 0.5, flip: 0.5 + 0.5 * Math.cos(ang * 0.7) > 0.5 ? 0 : 0.15, alpha: al, shadow: 0.3 });
    }
    S.fx.emit(12, dt, () => ({ kind: 'smoke', x: mx + (Math.random() - 0.5) * mw * 0.6, y: my - mh, vx: (Math.random() - 0.5) * 20 * u, vy: -(40 + Math.random() * 40) * u, g: 0, drag: 0.3, size: 20 * u, life: 2.6, color: 'rgba(255,255,255,0.9)' }));
    vignette(gf, W, H, 0.35);
  },
};

// ---------------------------------------------------------------------------
// 6. Latte Art — a heart is poured from above, then the deck blooms around the saucer.
const latte = {
  id: 'latte-art',
  name: { en: 'Latte Art', sv: 'Lattekonst' },
  dur: 7.5,
  setup() { return { d: deck52(99) }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    // marble café table, top-down
    g.fillStyle = vgrad(g, 0, 0, W, H, [[0, '#f4f1ec'], [1, '#d9d3cb']]);
    g.fillRect(0, 0, W, H);
    const r = rng(17);
    g.strokeStyle = 'rgba(120,110,100,0.18)';
    for (let i = 0; i < 18; i++) {
      g.lineWidth = (0.5 + r() * 2) * u;
      g.beginPath();
      let x = r() * W, y = r() * H;
      g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (r() - 0.3) * 160 * u; y += (r() - 0.5) * 120 * u; g.lineTo(x, y); }
      g.stroke();
    }
    // coffee beans
    for (let i = 0; i < 14; i++) {
      const bx = r() * W, by = r() * H;
      if (Math.hypot(bx - W / 2, by - H / 2) < 330 * u) continue;
      g.save();
      g.translate(bx, by);
      g.rotate(r() * TAU);
      g.fillStyle = '#4a2a14';
      g.beginPath();
      g.ellipse(0, 0, 14 * u, 10 * u, 0, 0, TAU);
      g.fill();
      g.strokeStyle = '#2a1408';
      g.lineWidth = 2 * u;
      g.beginPath();
      g.moveTo(-10 * u, 0);
      g.quadraticCurveTo(0, 4 * u, 10 * u, 0);
      g.stroke();
      g.restore();
    }
    const cx = W / 2, cy = H / 2, R = 150 * u;
    S.cam.r = Math.sin(t * 0.3) * 0.03;
    // ring of cards blooming around the saucer
    const n = 16;
    const bloom = ease.back(span(t, 3.4, 5.4));
    for (let i = 0; i < n; i++) {
      const k = clamp(bloom * 1.3 - i / n * 0.3, 0, 1);
      if (k <= 0) continue;
      const a = (i / n) * TAU + t * 0.25;
      const rad = R * (1.25 + k * 0.85);
      S.cards.draw(g, st.d[i], cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 78 * u, { rot: a + Math.PI / 2, alpha: k, shadow: 0.6 });
    }
    // saucer + cup
    shadow(g, cx + 10 * u, cy + 14 * u, R * 1.45, R * 1.3, 0.35);
    g.fillStyle = vgrad(g, cx - R, cy - R, cx + R, cy + R, [[0, '#ffffff'], [1, '#d8d8de']]);
    g.beginPath();
    g.arc(cx, cy, R * 1.35, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.08)';
    g.lineWidth = 3 * u;
    g.beginPath();
    g.arc(cx, cy, R * 1.05, 0, TAU);
    g.stroke();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(cx, cy, R, 0, TAU);
    g.fill();
    // handle
    g.fillStyle = '#f2f2f4';
    rrect(g, cx + R * 0.92, cy - R * 0.15, R * 0.45, R * 0.3, R * 0.15);
    g.fill();
    // crema
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.86);
    gr.addColorStop(0, '#b06a32');
    gr.addColorStop(0.8, '#8a4a20');
    gr.addColorStop(1, '#5a2a10');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, R * 0.86, 0, TAU);
    g.fill();
    // poured heart (grows from the centre) and a ripple
    const pour = ease.out(span(t, 0.6, 3.0));
    if (pour > 0) {
      g.save();
      g.beginPath();
      g.arc(cx, cy, R * 0.86, 0, TAU);
      g.clip();
      g.fillStyle = '#fbf3e4';
      for (let k = 3; k >= 1; k--) {
        g.globalAlpha = k === 1 ? 1 : 0.5;
        heartPath(g, cx, cy + R * 0.12, R * 0.7 * pour * (k === 1 ? 1 : 1 + k * 0.08));
        g.fill();
        if (k > 1) {
          g.fillStyle = '#c98c5a';
          heartPath(g, cx, cy + R * 0.12, R * 0.7 * pour * (1 + (k - 0.5) * 0.08));
          g.fill();
          g.fillStyle = '#fbf3e4';
        }
      }
      g.globalAlpha = 1;
      g.restore();
    }
    // milk stream from above
    if (t > 0.4 && t < 3.2) {
      const a = Math.min(1, (t - 0.4) * 4) * Math.min(1, (3.2 - t) * 4);
      g.save();
      g.globalAlpha = a;
      g.fillStyle = vgrad(g, cx - 10 * u, 0, cx + 10 * u, 0, [[0, '#e9e2d6'], [0.5, '#ffffff'], [1, '#e9e2d6']]);
      g.fillRect(cx - 7 * u + Math.sin(t * 9) * 2 * u, -10, 14 * u, cy + R * 0.12 + 10);
      g.restore();
    }
    if (t > 3.2 && !st.burst) {
      st.burst = true;
      S.cue('chime');
      S.fxf.burst(cx, cy, 36, { kind: 'heart', colors: ['#ff5a7a', '#ff8fa3', '#ffd1dc'], speed: 420 * u, life: 2.2, size: 14 * u, g: 0.15 });
    }
    // steam swirl
    S.fxf.emit(8, dt, () => ({ kind: 'smoke', x: cx + (Math.random() - 0.5) * R, y: cy + (Math.random() - 0.5) * R, vx: 0, vy: -20 * u, g: 0, drag: 0.2, size: 30 * u, life: 2, color: 'rgba(255,255,255,0.8)' }));
    vignette(gf, W, H, 0.4);
  },
};

// ---------------------------------------------------------------------------
// 7. Surf's Up — a wave of cards curls over a surfing king.
const surf = {
  id: 'surfs-up',
  name: { en: "Surf's Up", sv: 'Surfa vågen' },
  dur: 7.5,
  setup() { return { d: deck52(3) }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    const hz = H * 0.45;
    sky(g, W, H, [[0, '#3aa0e8'], [0.45, '#a7dcff']], 0, hz);
    sun(g, W * 0.8, H * 0.15, 55 * u, '#fffbe0', '#ffd34d');
    cloud(g, W * 0.2 + t * 10 * u, H * 0.14, 55 * u, 0.9);
    cloud(g, W * 0.5 + t * 6 * u, H * 0.25, 40 * u, 0.8);
    sea(g, W, H, hz, t, { top: '#2c8fc2', bot: '#0d4f7a', sx: W * 0.8, glint: '#ffffff', haze: 'rgba(255,255,255,0.3)' });
    // the wave: a curl that travels from right to left
    const prog = span(t, 0, 7);
    const crestX = lerp(W * 1.1, W * 0.25, ease.inout(prog));
    const baseY = H * 0.86;
    const hgt = H * 0.5;
    const wave = (k) => {
      // k 0..1 along the wave face, from the trough on the left up and over the lip
      const x = crestX - (1 - k) * W * 0.9;
      const y = baseY - Math.pow(k, 1.6) * hgt;
      return [x, y];
    };
    g.fillStyle = vgrad(g, 0, baseY - hgt, 0, H, [[0, '#7fe0ff'], [0.4, '#1f9bd0'], [1, '#0a4a78']]);
    g.beginPath();
    g.moveTo(crestX - W * 1.2, H);
    for (let i = 0; i <= 40; i++) { const [x, y] = wave(i / 40); g.lineTo(x, y); }
    // the lip curls over
    g.quadraticCurveTo(crestX + W * 0.12, baseY - hgt * 1.08, crestX + W * 0.1, baseY - hgt * 0.62);
    g.quadraticCurveTo(crestX + W * 0.25, baseY - hgt * 0.2, crestX + W * 0.6, baseY);
    g.lineTo(crestX + W * 0.6, H);
    g.closePath();
    g.fill();
    // cards riding the face of the wave
    const n = S.reduced ? 18 : 34;
    for (let i = 0; i < n; i++) {
      const k = ((i / n + t * 0.12) % 1);
      const [x, y] = wave(k);
      const lift = Math.sin(t * 3 + i) * 8 * u;
      S.cards.draw(g, st.d[i], x + (i % 3) * 14 * u, y + 30 * u + lift + (i % 4) * 22 * u, 52 * u, { rot: -0.6 * k + Math.sin(t * 2 + i) * 0.2, flip: (i % 3) === 0 ? 1 : 0, shadow: 0.3 });
    }
    // foam on the lip
    for (let i = 0; i < 30; i++) {
      const q = i / 30;
      const x = crestX + Math.sin(q * Math.PI) * W * 0.11 - q * 10 * u;
      const y = baseY - hgt * (1.02 - q * 0.42) + Math.sin(t * 8 + i) * 4 * u;
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath();
      g.arc(x, y, (8 + (i % 4) * 4) * u, 0, TAU);
      g.fill();
    }
    // the surfer: a King on a board, in the barrel
    const [sx, sy0] = wave(0.62);
    const sy = sy0 + Math.sin(t * 2.6) * 10 * u;
    gf.save();
    gf.translate(sx + 60 * u, sy + 20 * u);
    gf.rotate(-0.35 + Math.sin(t * 2.6) * 0.06);
    gf.fillStyle = vgrad(gf, -90 * u, 0, 90 * u, 0, [[0, '#ff5a3c'], [0.5, '#ffd23f'], [1, '#ff5a3c']]);
    gf.beginPath();
    gf.ellipse(0, 0, 95 * u, 14 * u, 0, 0, TAU);
    gf.fill();
    gf.strokeStyle = '#fff';
    gf.lineWidth = 3 * u;
    gf.beginPath();
    gf.moveTo(-90 * u, 0);
    gf.lineTo(90 * u, 0);
    gf.stroke();
    S.cards.draw(gf, card('H', 13), 0, -70 * u, 88 * u, { rot: Math.sin(t * 3) * 0.08, shadow: 0.8 });
    gf.restore();
    S.fxf.emit(60, dt, () => ({ kind: 'drop', x: sx + 40 * u + Math.random() * 80 * u, y: sy + 30 * u, vx: -(100 + Math.random() * 300) * u, vy: -(200 + Math.random() * 300) * u, g: 1.4, drag: 0.2, size: 3 * u, life: 1, color: '#e8fbff' }));
    S.fx.emit(40, dt, () => ({ kind: 'drop', x: crestX + W * 0.1, y: baseY - hgt * 0.95, vx: (Math.random() - 0.2) * 300 * u, vy: -(Math.random() * 200) * u, g: 1, drag: 0.3, size: 3 * u, life: 1.2, color: '#ffffff' }));
  },
};

// ---------------------------------------------------------------------------
// 8. Shaken, Not Stirred — the bartender's shaker pours a martini that fizzes cards.
const shaker = {
  id: 'shaken-not-stirred',
  name: { en: 'Shaken, Not Stirred', sv: 'Skakad, inte rörd' },
  dur: 7.5,
  setup() { return { d: deck52(8), out: [], spawned: 0 }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    // bar back wall with bottles and neon
    bricks(g, W, H, 0, H * 0.7, '#4a1e1a', '#1c0b09', u);
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillRect(0, 0, W, H * 0.7);
    for (let s = 0; s < 2; s++) {
      const sy = H * (0.25 + s * 0.2);
      g.fillStyle = '#2b160c';
      g.fillRect(0, sy, W, 10 * u);
      const r = rng(20 + s);
      for (let x = 20 * u; x < W; x += (40 + r() * 30) * u) {
        const bh = (60 + r() * 50) * u, bw = (18 + r() * 12) * u;
        const hue = Math.floor(r() * 360);
        g.fillStyle = `hsla(${hue},60%,45%,0.85)`;
        rrect(g, x, sy - bh, bw, bh, 5 * u);
        g.fill();
        g.fillRect(x + bw * 0.3, sy - bh - 18 * u, bw * 0.4, 20 * u);
        g.fillStyle = 'rgba(255,255,255,0.25)';
        g.fillRect(x + 3 * u, sy - bh + 6 * u, 3 * u, bh - 12 * u);
      }
    }
    const nOn = 0.75 + 0.25 * Math.sin(t * 13) * Math.sin(t * 3.1);
    g.globalAlpha = 0.55 + 0.45 * nOn;
    bigText(g, 'COCKTAILS', W * 0.22, H * 0.56, 58 * u, '#ff4fd8', { glow: '#ff4fd8' });
    g.globalAlpha = 1;
    glow(g, W * 0.22, H * 0.56, 260 * u, '#ff4fd8', 0.35 * nOn);
    // bar counter
    g.fillStyle = vgrad(g, 0, H * 0.7, 0, H, [[0, '#6b3a1c'], [0.06, '#3a1d0c'], [1, '#1a0b04']]);
    g.fillRect(0, H * 0.7, W, H * 0.3);
    g.fillStyle = 'rgba(255,200,120,0.25)';
    g.fillRect(0, H * 0.7, W, 4 * u);
    // shaker: shakes, then tilts and pours into the glass
    const gx = W * 0.56, gy = H * 0.72;
    const shake = t < 2.2 ? Math.sin(t * 38) * (1 - span(t, 1.8, 2.2)) : 0;
    if (t < 2.2) S.shake(0.15);
    const pourK = ease.inout(span(t, 2.2, 2.8));
    const sx = lerp(W * 0.36, gx - 70 * u, pourK) + shake * 6 * u;
    const sy = lerp(H * 0.55, H * 0.42, pourK) + shake * 16 * u;
    const rot = lerp(shake * 0.15, 2.1, pourK) * (t < 4.4 ? 1 : 1 - ease.inout(span(t, 4.4, 5)));
    gf.save();
    gf.translate(sx, sy);
    gf.rotate(rot);
    const metal = vgrad(gf, -45 * u, 0, 45 * u, 0, [[0, '#7c8790'], [0.3, '#f4f8fb'], [0.55, '#b4bec6'], [1, '#5b656e']]);
    gf.fillStyle = metal;
    gf.beginPath();
    gf.moveTo(-42 * u, 80 * u);
    gf.lineTo(42 * u, 80 * u);
    gf.lineTo(34 * u, -60 * u);
    gf.lineTo(-34 * u, -60 * u);
    gf.closePath();
    gf.fill();
    rrect(gf, -36 * u, -78 * u, 72 * u, 20 * u, 6 * u);
    gf.fill();
    gf.beginPath();
    gf.moveTo(-22 * u, -78 * u);
    gf.lineTo(22 * u, -78 * u);
    gf.lineTo(12 * u, -112 * u);
    gf.lineTo(-12 * u, -112 * u);
    gf.closePath();
    gf.fill();
    gf.restore();
    // pour stream
    if (t > 2.7 && t < 4.4) {
      g.strokeStyle = 'rgba(255,170,190,0.85)';
      g.lineWidth = 6 * u;
      g.beginPath();
      g.moveTo(sx + Math.cos(rot - Math.PI / 2) * 110 * u, sy + Math.sin(rot - Math.PI / 2) * 110 * u);
      g.quadraticCurveTo(gx - 20 * u, gy - 210 * u, gx, gy - 120 * u);
      g.stroke();
    }
    // martini glass
    const fill = span(t, 2.8, 4.3);
    gf.save();
    gf.translate(gx, gy);
    gf.fillStyle = 'rgba(255,255,255,0.12)';
    gf.beginPath();
    gf.moveTo(-90 * u, -190 * u);
    gf.lineTo(90 * u, -190 * u);
    gf.lineTo(0, -90 * u);
    gf.closePath();
    gf.fill();
    if (fill > 0) {
      const ly = lerp(-92 * u, -180 * u, fill);
      const half = ((-90 * u) - ly) / (100 * u) * 90 * u;
      gf.fillStyle = vgrad(gf, 0, ly, 0, -90 * u, [[0, '#ff9ab8'], [1, '#d63a6a']]);
      gf.beginPath();
      gf.moveTo(-Math.abs(half) * 0.98, ly);
      gf.lineTo(Math.abs(half) * 0.98, ly);
      gf.lineTo(0, -91 * u);
      gf.closePath();
      gf.fill();
    }
    gf.strokeStyle = 'rgba(255,255,255,0.8)';
    gf.lineWidth = 2.5 * u;
    gf.beginPath();
    gf.moveTo(-90 * u, -190 * u);
    gf.lineTo(0, -90 * u);
    gf.lineTo(90 * u, -190 * u);
    gf.stroke();
    gf.fillStyle = 'rgba(255,255,255,0.6)';
    gf.fillRect(-2.5 * u, -90 * u, 5 * u, 86 * u);
    gf.beginPath();
    gf.ellipse(0, -2 * u, 46 * u, 8 * u, 0, 0, TAU);
    gf.fill();
    // olive on a pick
    gf.strokeStyle = '#d9b36a';
    gf.lineWidth = 2 * u;
    gf.beginPath();
    gf.moveTo(30 * u, -220 * u);
    gf.lineTo(-10 * u, -130 * u);
    gf.stroke();
    gf.fillStyle = '#6a8a2a';
    gf.beginPath();
    gf.ellipse(5 * u, -160 * u, 14 * u, 11 * u, 0.4, 0, TAU);
    gf.fill();
    gf.fillStyle = '#c0392b';
    gf.beginPath();
    gf.arc(2 * u, -158 * u, 4 * u, 0, TAU);
    gf.fill();
    gf.restore();
    // fizz: cards pop out of the glass in a fountain
    if (t > 4.3) {
      if (!st.pop) { st.pop = true; S.cue('pop'); S.flash('#ffb3d0', 300, 0.35); S.fxf.burst(gx, gy - 190 * u, 60, { kind: 'spark', colors: PALETTES.neon, speed: 600 * u, life: 1, size: 2.4 * u, g: 0.4 }); }
      const want = Math.floor((t - 4.3) * 12);
      while (st.spawned < Math.min(want, 40)) {
        st.out.push({ c: st.d[st.spawned % 52], x: gx, y: gy - 190 * u, vx: (Math.random() - 0.5) * 700 * u, vy: -(700 + Math.random() * 500) * u, r: Math.random() * TAU, vr: (Math.random() - 0.5) * 10, f: Math.random() * 2 });
        st.spawned++;
      }
    }
    for (const o of st.out) {
      o.vy += 1300 * u * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.r += o.vr * dt;
      o.f += dt * 3;
      S.cards.draw(gf, o.c, o.x, o.y, 64 * u, { rot: o.r, flip: o.f, shadow: 0.4 });
    }
    S.fx.emit(10, dt, () => ({ kind: 'bubble', x: gx + (Math.random() - 0.5) * 120 * u, y: gy - 120 * u, vx: 0, vy: -60 * u, g: -0.02, drag: 0.1, size: (2 + Math.random() * 3) * u, life: 2, color: 'rgba(255,220,240,0.9)' }));
    vignette(gf, W, H, 0.55);
  },
};

// ---------------------------------------------------------------------------
// 9. Card Fountain — a resort pool fountain shoots arcs of cards that splash down.
const fountain = {
  id: 'card-fountain',
  name: { en: 'Card Fountain', sv: 'Kortfontän' },
  dur: 7.5,
  setup() { return { jets: [], d: deck52(31), n: 0, rings: [] }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    // pool, top-down-ish: tiles with caustics
    g.fillStyle = vgrad(g, 0, 0, 0, H, [[0, '#0e8fbf'], [1, '#05547d']]);
    g.fillRect(0, 0, W, H);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(180,240,255,0.18)';
    g.lineWidth = 2.5 * u;
    for (let i = 0; i < 26; i++) {
      g.beginPath();
      for (let x = 0; x <= W; x += 30 * u) {
        const y = (i / 26) * H + Math.sin(x * 0.012 + t * 1.6 + i) * 14 * u + Math.sin(x * 0.03 - t * 2 + i * 2) * 6 * u;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
    g.restore();
    // pool edge tiles
    g.fillStyle = '#f2ead8';
    g.fillRect(0, 0, W, 26 * u);
    g.fillRect(0, H - 26 * u, W, 26 * u);
    // fountain basin
    const cx = W / 2, cy = H * 0.62;
    shadow(g, cx, cy + 40 * u, 220 * u, 60 * u, 0.4);
    for (const [rr, col, yy] of [[200, '#e8e0cc', 0], [120, '#d8cdb4', -70], [60, '#cbbf9f', -130]]) {
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(cx, cy + yy * u, rr * u, rr * 0.3 * u, 0, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(90,200,240,0.8)';
      g.beginPath();
      g.ellipse(cx, cy + yy * u - 4 * u, rr * 0.88 * u, rr * 0.24 * u, 0, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#cbbf9f';
    g.fillRect(cx - 14 * u, cy - 130 * u, 28 * u, 130 * u);
    // card jets
    const every = S.reduced ? 0.18 : 0.07;
    while (st.n * every < Math.min(t, 6.2)) {
      const k = st.n;
      const dir = ((k % 6) / 6) * TAU + k * 0.13;
      const sp = (380 + (k % 5) * 40) * u;
      st.jets.push({ c: st.d[k % 52], x: cx, y: cy - 140 * u, vx: Math.cos(dir) * sp * 0.9, vy: -(650 + (k % 3) * 60) * u, z: Math.sin(dir), r: 0, f: 0 });
      st.n++;
    }
    for (const j of st.jets) {
      if (j.done) continue;
      j.vy += 1200 * u * dt;
      j.x += j.vx * dt;
      j.y += j.vy * dt;
      j.r += dt * 6;
      j.f += dt * 2.5;
      const landY = cy + j.z * 60 * u + 40 * u;
      if (j.vy > 0 && j.y > landY) {
        j.done = true;
        st.rings.push({ x: j.x, y: landY, t });
        S.fx.burst(j.x, landY, 8, { kind: 'drop', colors: ['#e8fbff', '#ffffff'], speed: 260 * u, angle: -Math.PI / 2, spread: 1.6, life: 0.7, size: 2.5 * u, g: 1.4 });
      }
      S.cards.draw(j.z > 0 ? gf : g, j.c, j.x, j.y, 56 * u, { rot: j.r, flip: j.f, shadow: 0.3 });
    }
    st.jets = st.jets.filter((j) => !j.done);
    for (const r of st.rings) {
      const a = t - r.t;
      if (a > 1.4) continue;
      g.strokeStyle = `rgba(255,255,255,${0.7 * (1 - a / 1.4)})`;
      g.lineWidth = 2 * u;
      g.beginPath();
      g.ellipse(r.x, r.y, (10 + a * 70) * u, (4 + a * 22) * u, 0, 0, TAU);
      g.stroke();
    }
    st.rings = st.rings.filter((r) => t - r.t < 1.4);
    S.fx.emit(70, dt, () => ({ kind: 'drop', x: cx + (Math.random() - 0.5) * 8 * u, y: cy - 140 * u, vx: (Math.random() - 0.5) * 220 * u, vy: -(300 + Math.random() * 120) * u, g: 1.2, drag: 0.1, size: 2.5 * u, life: 0.9, color: '#dff8ff' }));
    // sun-loungers' shadows and a palm on the deck edge
    palm(gf, W * 0.03, H * 1.05, H * 0.55, 0.35, t, 'rgba(0,30,20,0.55)');
    vignette(gf, W, H, 0.35);
  },
};

// ---------------------------------------------------------------------------
// 10. The Shark's Shuffle — Vic the card shark riffles, then the four aces fly out and line up.
const sharkShuffle = {
  id: 'sharks-shuffle',
  name: { en: "The Shark's Shuffle", sv: 'Hajens blandning' },
  dur: 8,
  venue: 'lounge',
  setup(S) {
    S.useScene('lounge', { night: true });
    const vic = S.actor('vic', { x: 0.5, y: 1.02, h: 0.92, table: true });
    vic.ch.setMood('surprised');
    return { vic, aces: SUITS.map((s, i) => ({ c: card(s, 1), i })) };
  },
  async script(S, st) {
    const v = st.vic.ch;
    await S.wait(0.3);
    v.play('shuffle');
    await S.wait(3.4);
    v.setMood('smug');
    v.play('deal');
    await S.wait(2.4);
    v.setMood('happy');
    v.say({ en: 'Well played. You out-sharked the shark.', sv: 'Snyggt spelat. Du lurade hajen.' }, 2600);
    v.play('clap');
  },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    g.fillStyle = 'rgba(5,0,20,0.35)';
    g.fillRect(0, 0, W, H);
    spotlight(g, W * 0.5, -H * 0.1, 0, H * 1.2, W * 0.7, 'rgba(120,255,210,0.22)');
    S.cam.z = 1 + ease.inout(span(t, 0, 3.4)) * 0.12 - ease.inout(span(t, 3.6, 4.6)) * 0.12;
    S.cam.y = 0.03 * ease.inout(span(t, 0, 3.4)) * (1 - span(t, 3.6, 4.6));
    // the aces leave the deal and fly to a row at the top
    const w = 110 * u;
    st.aces.forEach((a) => {
      const t0 = 3.9 + a.i * 0.42;
      const k = span(t, t0, t0 + 0.8);
      if (k <= 0) return;
      const e = ease.cubicOut(k);
      const tx = W / 2 + [-1, -0.62, 0.62, 1][a.i] * Math.min(W * 0.36, H * 0.62), ty = H * (a.i === 0 || a.i === 3 ? 0.52 : 0.4);
      const sx = W * 0.56, sy = H * 0.72;
      const x = lerp(sx, tx, e), y = lerp(sy, ty, e) - Math.sin(e * Math.PI) * H * 0.12;
      if (k >= 1 && !a.landed) {
        a.landed = true;
        S.cue('card');
        S.fxf.burst(tx, ty, 18, { kind: 'star', colors: ['#3fe0b0', '#ffffff', '#ffd76a'], speed: 260 * u, life: 0.9, size: 5 * u, g: 0 });
      }
      const pulse = a.landed ? 0.5 + 0.5 * Math.sin(t * 3 + a.i) : 0;
      if (a.landed) glow(gf, tx, ty, w * 1.1, '#3fe0b0', 0.25 + pulse * 0.2);
      S.cards.draw(gf, a.c, x, y, w * lerp(0.5, 1, e), { rot: (1 - e) * 6 + (a.landed ? Math.sin(t * 2 + a.i) * 0.04 : 0), flip: 1 - e, shadow: 0.8 });
    });
    if (t > 6) S.fxf.emit(30, dt, () => ({ kind: 'confetti', x: Math.random() * W, y: -10, vx: 0, vy: 80 * u, g: 0.3, size: 9 * u, life: 4, color: PALETTES.party[(Math.random() * 7) | 0] }));
  },
};

export const ENDINGS_1 = [cascade, toast, piano, kitty, coffee, latte, surf, shaker, fountain, sharkShuffle];
export { stars };
