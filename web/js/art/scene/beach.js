// Tropical beach at golden hour.
// back  = glowing sky, low sun, distant island, the sea with sun path;
// mid   = drifting cloud streaks, sailboat, glints on the water;
// front = sand, beach bar hut with thatched roof, palm trunks, surfboard,
//         towel and parasol, shells;
// top   = rolling waves and foam on the shore, swaying palm crowns, tiki
//         torches, string lights, seagulls, a crab wandering the sand.

import {
  css, mix, lighten, darken, linear, radial, glow, glowEllipse, roundRect, makeSprite, drawSprite, makeRng,
  drawPalmCrown, drawTrunk, drawGull, ridge, candleFlame, catenary, drawBottle,
} from './kit.js';

export default {
  id: 'beach',
  name: { en: 'Sunset Beach', sv: 'Stranden' },
  mood: 'dusk',
  vignette: 0.5,

  setup(env) {
    const { W, H, s, rng, dpr } = env;
    const portrait = H > W;
    const st = { portrait };
    st.horizon = H * (portrait ? 0.36 : 0.47);
    st.shore = H * (portrait ? 0.56 : 0.68);
    st.sun = { x: W * (portrait ? 0.7 : 0.86), y: st.horizon - H * 0.1, r: 46 * s };
    // cloud streaks
    st.streaks = [];
    for (let i = 0; i < 9; i++) st.streaks.push({ x: rng() * W, y: st.horizon * rng.range(0.15, 0.8), w: rng.range(200, 520) * s, h: rng.range(6, 16) * s, v: rng.range(2, 6) * s, a: rng.range(0.35, 0.7) });
    st.boat = { x: W * rng.range(0.2, 0.6), v: 7 * s };
    st.glints = [];
    for (let i = 0; i < Math.round(90 * env.pm) + 15; i++) st.glints.push({ u: rng(), v: Math.pow(rng(), 0.7), ph: rng() * 6, sp: rng.range(1.5, 4) });
    st.gulls = [];
    for (let i = 0; i < (portrait ? 2 : 4); i++) st.gulls.push({ x: rng() * W, y: H * rng.range(0.06, 0.3), v: rng.range(30, 60) * s * rng.sign(), ph: rng() * 6, size: rng.range(34, 56) * s, glide: rng() });
    // swells rolling in
    st.swells = [];
    for (let i = 0; i < 6; i++) st.swells.push({ k: i / 6, ph: rng() * 6 });
    // palms on the left, hut on the right
    st.palms = [];
    const pd = portrait ? [[0.06, 1, 1]] : [[0.035, 1, 1.1], [0.13, 1, 0.85]];
    for (const [fx, lean, sc] of pd) {
      const baseX = W * fx, baseY = H - 40 * s;
      const topX = baseX + lean * rng.range(90, 160) * s * sc, topY = H * rng.range(0.1, 0.2);
      const size = rng.range(190, 230) * s * sc;
      const crng = makeRng(env.seed * 41 + ((fx * 1000) | 0));
      const crown = makeSprite(size * 2.4, size * 1.8, size * 1.2, size * 0.7, dpr, (g) => {
        drawPalmCrown(g, crng, size, { leaf: env.nc('#24381e'), dark: env.nc('#0c140c'), light: env.nc('#a8803a'), stem: env.nc('#2a3014') }, { fronds: 13, droop: 1.3 });
        for (let k = 0; k < 3; k++) {
          g.fillStyle = css(env.nc('#3a2a10'));
          g.beginPath();
          g.arc(crng.range(-12, 12) * s, crng.range(4, 16) * s, 10 * s, 0, Math.PI * 2);
          g.fill();
        }
      });
      st.palms.push({ baseX, baseY, topX, topY, crown, ph: rng() * 6, w0: 36 * s * sc, w1: 20 * s * sc, bend: -lean * rng.range(30, 80) * s });
    }
    st.hut = { x1: W + 10 * s, w: Math.min(W * (portrait ? 0.7 : 0.24), 460 * s), foot: H - (portrait ? 80 : 60) * s };
    st.hut.x0 = st.hut.x1 - st.hut.w;
    st.torches = [];
    st.crab = { x: -40 * s, dir: 1, v: 0, wait: rng.range(3, 8), ph: 0, y: H - rng.range(20, 60) * s };
    st.rng = rng;
    return st;
  },

  bake(g, env, st) {
    const { W, H, s } = env;
    const rng = makeRng(env.seed * 23 + 1);
    const { horizon, shore, sun } = st;
    // sky
    g.fillStyle = linear(g, 0, 0, 0, horizon, [[0, '#2a2a5a'], [0.3, '#6a3a6a'], [0.6, '#d8604a'], [0.85, '#f8a040'], [1, '#ffd890']]);
    g.fillRect(0, 0, W, horizon + 2);
    glow(g, sun.x, sun.y, 520 * s, '#ffb040', 0.55);
    glow(g, sun.x, sun.y, 160 * s, '#fff0b0', 0.6);
    g.fillStyle = radial(g, sun.x, sun.y, 0, sun.r, [[0, '#fffbe8'], [0.7, '#ffe8a0'], [1, '#ffc060']]);
    g.beginPath();
    g.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2);
    g.fill();
    // far island silhouette with a volcano
    ridge(g, W * 0.08, W * 0.46, horizon + 2 * s, 70 * s, rng, css('#4a2a4a'), horizon + 2 * s, 0.7, 'both');
    ridge(g, W * 0.5, W * 0.66, horizon + 2 * s, 26 * s, rng, css('#6a3a52'), horizon + 2 * s, 0.5, 'both');
    // the sea
    g.fillStyle = linear(g, 0, horizon, 0, shore, [[0, '#e8906a'], [0.25, '#8a5a7a'], [0.7, '#2a5a7a'], [1, '#2a7a8a']]);
    g.fillRect(0, horizon, W, shore - horizon + 4 * s);
    // sun path: shimmering stripes under the sun
    for (let i = 0; i < 160; i++) {
      const v = Math.pow(rng(), 1.3);
      const y = horizon + v * (shore - horizon);
      const spread = (30 + v * 220) * s;
      const x = sun.x + rng.range(-1, 1) * spread * Math.pow(rng(), 0.6);
      g.fillStyle = css('#ffe0a0', (0.5 - v * 0.3) * rng.range(0.4, 1));
      g.fillRect(x, y, (10 + v * 50) * s * rng.range(0.4, 1), Math.max(0.8, (0.6 + v * 2) * s));
    }
    // swell lines
    for (let i = 0; i < 200; i++) {
      const v = Math.pow(rng(), 1.5);
      const y = horizon + v * (shore - horizon);
      g.fillStyle = css(rng() < 0.5 ? '#1a3a5a' : '#ffc890', 0.12 + v * 0.1);
      g.fillRect(rng() * W, y, (10 + v * 60) * s, Math.max(0.6, (0.6 + v * 1.5) * s));
    }
    g.fillStyle = css('#fff0c0', 0.5);
    g.fillRect(0, horizon - 1 * s, W, 1.5 * s);
    // ----- sand: lit warm from the sunset, darker wet band at the waterline
    g.fillStyle = linear(g, 0, shore, 0, H, [[0, '#a87a5a'], [0.08, '#d8a878'], [0.5, '#e8b888'], [1, '#c89068']]);
    g.fillRect(0, shore, W, H - shore);
    // ripples and footprints
    for (let i = 0; i < 500; i++) {
      const y = shore + 30 * s + Math.pow(rng(), 0.8) * (H - shore);
      g.fillStyle = css(rng() < 0.5 ? '#fff0d0' : '#8a5a3a', 0.18);
      g.beginPath();
      g.ellipse(rng() * W, y, rng.range(4, 18) * s, rng.range(0.6, 1.6) * s, 0, 0, Math.PI * 2);
      g.fill();
    }
    for (let k = 0; k < 14; k++) {
      const fx = W * 0.25 + k * 26 * s, fy = shore + 70 * s + k * 18 * s + (k % 2) * 10 * s;
      g.fillStyle = css('#8a5a3a', 0.25);
      g.beginPath();
      g.ellipse(fx, fy, 6 * s, 3 * s, 0.3, 0, Math.PI * 2);
      g.fill();
    }
    // warm sun spill on the sand
    g.fillStyle = radial(g, st.sun.x, shore + 40 * s, 0, W * 0.5, [[0, '#ffb060', 0.35], [1, '#ffb060', 0]]);
    g.fillRect(0, shore, W, H - shore);
    // shells and starfish
    for (let i = 0; i < 18; i++) {
      const x = rng() * W, y = shore + 60 * s + rng() * (H - shore - 60 * s);
      if (rng() < 0.3) drawStar(g, x, y, rng.range(7, 12) * s, '#e87a4a');
      else {
        g.fillStyle = css(rng.pick(['#f8e8d8', '#f0c8b0', '#e8d0c0']));
        g.beginPath();
        g.ellipse(x, y, 5 * s, 4 * s, rng() * 3, 0, Math.PI * 2);
        g.fill();
      }
    }
    env.grade(g);
  },

  bakeFront(g, env, st) {
    const { W, H, s } = env;
    // ----- beach umbrella + towel + surfboard on the left
    drawUmbrella(g, env, W * (st.portrait ? 0.3 : 0.2), H - 50 * s);
    drawSurfboard(g, env, W * (st.portrait ? 0.18 : 0.26), H - 30 * s);
    // ----- palm trunks
    for (const p of st.palms) {
      g.fillStyle = css('#5a3a2a', 0.3);
      g.beginPath();
      g.ellipse(p.baseX + 60 * s, p.baseY + 10 * s, 90 * s, 12 * s, 0, 0, Math.PI * 2);
      g.fill();
      drawTrunk(g, p.baseX, p.baseY + 20 * s, p.topX, p.topY, p.w0, p.w1, { light: '#c8885a', mid: '#6a4430', dark: '#2a1a14' }, { bend: p.bend, rings: 3, bulge: true });
    }
    // ----- beach bar hut
    drawHut(g, env, st);
    env.grade(g);
  },

  update(dt, env, st) {
    const { W, H, s, rng } = env;
    for (const c of st.streaks) {
      c.x += c.v * dt;
      if (c.x - c.w > W) c.x = -c.w;
    }
    st.boat.x += st.boat.v * dt;
    if (st.boat.x > W + 80 * s) st.boat.x = -80 * s;
    for (const gl of st.gulls) {
      gl.x += gl.v * dt;
      gl.ph += dt * (gl.glide > 0.5 ? 2 : 5);
      if (gl.x > W + 80 * s) { gl.x = -80 * s; gl.y = H * rng.range(0.06, 0.3); }
      if (gl.x < -80 * s) { gl.x = W + 80 * s; gl.y = H * rng.range(0.06, 0.3); }
    }
    const c = st.crab;
    if (c.v === 0) {
      c.wait -= dt;
      if (c.wait <= 0) {
        c.dir = rng.sign();
        c.x = c.dir > 0 ? -30 * s : W + 30 * s;
        c.y = H - rng.range(16, 70) * s;
        c.v = rng.range(40, 70) * s;
      }
    } else {
      c.x += c.dir * c.v * dt;
      c.ph += dt * 18;
      if (rng() < dt * 0.4) c.v = c.v > 0 ? 0.0001 : 0;
      if (c.v < 1 && c.v > 0) { c.pause = (c.pause || 0) + dt; if (c.pause > 0.8) { c.pause = 0; c.v = rng.range(40, 70) * s; } }
      if (c.x > W + 40 * s || c.x < -40 * s) { c.v = 0; c.wait = rng.range(6, 14); }
    }
  },

  drawMid(g, env, st) {
    const { W, s, t } = env;
    const { shore, horizon, sun } = st;
    // pink-lit cloud streaks
    for (const c of st.streaks) {
      g.fillStyle = linear(g, 0, c.y - c.h, 0, c.y + c.h, [[0, env.nc('#ffd0a0'), c.a], [1, env.nc('#a84a6a'), c.a * 0.8]]);
      g.beginPath();
      g.ellipse(c.x, c.y, c.w / 2, c.h, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(c.x + c.w * 0.2, c.y - c.h * 0.6, c.w * 0.3, c.h * 0.7, 0, 0, Math.PI * 2);
      g.fill();
    }
    // sailboat silhouette on the horizon
    const b = st.boat;
    const by = st.horizon + 6 * s + Math.sin(t * 1.2) * 0.8 * s;
    g.fillStyle = css(env.nc('#2a1a2a'));
    g.beginPath();
    g.moveTo(b.x, by - 3 * s);
    g.lineTo(b.x, by - 40 * s);
    g.lineTo(b.x + 18 * s, by - 5 * s);
    g.closePath();
    g.moveTo(b.x - 2 * s, by - 6 * s);
    g.lineTo(b.x - 2 * s, by - 32 * s);
    g.lineTo(b.x - 14 * s, by - 6 * s);
    g.closePath();
    g.moveTo(b.x - 16 * s, by - 3 * s);
    g.lineTo(b.x + 22 * s, by - 3 * s);
    g.lineTo(b.x + 17 * s, by + 2 * s);
    g.lineTo(b.x - 12 * s, by + 2 * s);
    g.fill();
    // glints on the water, densest in the sun path
    for (const gl of st.glints) {
      const k = Math.sin(t * gl.sp + gl.ph);
      if (k < 0.75) continue;
      const y = horizon + gl.v * (shore - horizon);
      const x = sun.x + (gl.u - 0.5) * (60 + gl.v * 600) * s;
      if (x < 0 || x > W) continue;
      glow(g, x, y, (4 + gl.v * 10) * s, '#fff4d0', (k - 0.75) * 4, true);
    }
    // ----- swells rolling towards the beach
    g.lineCap = 'round';
    for (const sw of st.swells) {
      const k = (sw.k + t * 0.04) % 1;
      const y = horizon + (shore - horizon) * (0.35 + 0.65 * k * k);
      const a = Math.sin(k * Math.PI) * 0.5;
      g.strokeStyle = css(env.nc('#fff0e0'), a * 0.6);
      g.lineWidth = (0.8 + k * 2.4) * s;
      g.beginPath();
      for (let x = -20 * s; x <= W + 20 * s; x += 24 * s) {
        const yy = y + Math.sin(x / (90 * s) + sw.ph + t * 0.3) * (1 + k * 3) * s;
        if (x <= -20 * s) g.moveTo(x, yy);
        else g.lineTo(x, yy);
      }
      g.stroke();
    }
    // ----- shore wash: water advances and recedes, leaving foam lace
    const wash = Math.sin(t * 0.55) * 0.5 + 0.5;
    const edgeY = (x) => shore + 6 * s + wash * 34 * s + Math.sin(x / (70 * s) + t * 0.8) * 5 * s + Math.sin(x / (23 * s) - t * 1.3) * 2 * s;
    // wet sand sheen just past the water
    g.fillStyle = linear(g, 0, shore, 0, shore + 70 * s, [[0, env.nc('#6a5a6a'), 0.45], [1, env.nc('#6a5a6a'), 0]]);
    g.fillRect(0, shore, W, 70 * s);
    // the thin water sheet
    g.fillStyle = linear(g, 0, shore - 4 * s, 0, shore + 44 * s, [[0, env.nc('#3a8a9a'), 0.9], [1, env.nc('#8ad0d0'), 0.55]]);
    g.beginPath();
    g.moveTo(0, shore - 4 * s);
    for (let x = 0; x <= W + 16 * s; x += 16 * s) g.lineTo(x, edgeY(x));
    g.lineTo(W, shore - 4 * s);
    g.closePath();
    g.fill();
    // foam edge
    g.strokeStyle = css(env.nc('#ffffff'), 0.85);
    g.lineWidth = 3 * s;
    g.beginPath();
    for (let x = 0; x <= W + 16 * s; x += 16 * s) {
      const y = edgeY(x);
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    // foam lace bubbles behind the edge
    g.fillStyle = css(env.nc('#ffffff'), 0.5);
    for (let x = 8 * s; x < W; x += 22 * s) {
      const y = edgeY(x) - 6 * s - ((x * 7) % (14 * s));
      g.beginPath();
      g.ellipse(x, y, 6 * s, 1.6 * s, 0, 0, Math.PI * 2);
      g.fill();
    }
    // breaking wave a little further out
    const bwY = shore - 18 * s - wash * 6 * s;
    g.strokeStyle = css(env.nc('#ffffff'), 0.55);
    g.lineWidth = 2.5 * s;
    g.beginPath();
    for (let x = 0; x <= W + 20 * s; x += 20 * s) {
      const y = bwY + Math.sin(x / (110 * s) + t * 0.6) * 3 * s;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  },

  drawTop(g, env, st) {
    const { H, s, t } = env;
    // ----- crab
    const c = st.crab;
    if (c.v !== 0 || c.wait <= 0) drawCrab(g, env, c.x, c.y, 18 * s, c.v > 1 ? c.ph : 0);
    // ----- hut lights: string bulbs + torches
    const hut = st.hut;
    if (hut.bulbs) {
      for (const b of hut.bulbs) {
        const tw = 0.8 + 0.2 * Math.sin(t * 2.4 + b.ph) + env.beat() * 0.15;
        glow(g, b.x, b.y, 18 * s * tw, b.c, 0.7);
        glow(g, b.x, b.y, 4 * s, '#ffffff', 0.9, true);
      }
    }
    for (const tc of st.torches) {
      candleFlame(g, tc.x, tc.y, 26 * s, tc.ph, t, 1.6);
      glow(g, tc.x, tc.y - 10 * s, 140 * s, '#ff7a20', 0.18);
    }
    if (hut.lamp) glow(g, hut.lamp.x, hut.lamp.y, 220 * s, '#ffa040', 0.25);
    // ----- palm crowns
    for (const p of st.palms) {
      const sw = Math.sin(t * 0.6 + p.ph) * 0.04 + Math.sin(t * 1.7 + p.ph) * 0.012;
      drawSprite(g, p.crown, p.topX, p.topY, sw);
    }
    // ----- seagulls (silhouetted against the sunset)
    for (const gl of st.gulls) {
      const ph = gl.glide > 0.5 ? Math.sin(gl.ph) * 0.4 + 0.3 : gl.ph;
      drawGull(g, gl.x, gl.y + Math.sin(gl.ph * 0.4) * 8 * s, gl.size, ph, gl.v > 0 ? 1 : -1, 0.75);
    }
    // ----- sun bloom over everything
    glow(g, st.sun.x, st.sun.y, 300 * s, env.nc('#ffc070'), 0.2);
    H;
  },
};

// ---------------------------------------------------------------------------

function drawStar(g, x, y, r, col) {
  g.fillStyle = css(col);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.42 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.6);
  }
  g.closePath();
  g.fill();
}

function drawUmbrella(g, env, x, footY) {
  const { s } = env;
  const top = footY - 280 * s;
  // towel on the sand
  g.save();
  g.translate(x + 40 * s, footY - 10 * s);
  g.transform(1, 0, -0.6, 0.35, 0, 0);
  for (let k = 0; k < 6; k++) {
    g.fillStyle = css(k % 2 ? '#f4ecd8' : '#2a8ab0');
    g.fillRect(-90 * s + k * 30 * s, -80 * s, 30 * s, 160 * s);
  }
  g.restore();
  g.fillStyle = css('#5a3a2a', 0.25);
  g.beginPath();
  g.ellipse(x + 50 * s, footY, 150 * s, 20 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#e8e0d0');
  g.lineWidth = 6 * s;
  g.beginPath();
  g.moveTo(x, footY);
  g.lineTo(x + 30 * s, top);
  g.stroke();
  const cx = x + 30 * s, r = 160 * s;
  for (let i = 0; i < 8; i++) {
    const a0 = Math.PI + (i / 8) * Math.PI, a1 = Math.PI + ((i + 1) / 8) * Math.PI;
    g.fillStyle = css(i % 2 ? '#f4e8d0' : '#e8503a');
    g.beginPath();
    g.moveTo(cx, top - 10 * s);
    g.lineTo(cx + Math.cos(a0) * r, top + 50 * s + Math.sin(a0) * -10 * s);
    g.quadraticCurveTo(cx + Math.cos((a0 + a1) / 2) * r * 0.9, top + 66 * s, cx + Math.cos(a1) * r, top + 50 * s + Math.sin(a1) * -10 * s);
    g.closePath();
    g.fill();
  }
  // rim light from the low sun (right)
  g.fillStyle = linear(g, cx - r, 0, cx + r, 0, [[0, '#2a1020', 0.35], [0.7, '#2a1020', 0], [1, '#ffb060', 0.3]]);
  g.beginPath();
  g.moveTo(cx, top - 10 * s);
  g.lineTo(cx - r, top + 50 * s);
  g.lineTo(cx + r, top + 50 * s);
  g.closePath();
  g.fill();
  // cooler box + flip-flops
  g.fillStyle = linear(g, 0, footY - 50 * s, 0, footY, [[0, '#3a9ad8'], [1, '#1a5a8a']]);
  roundRect(g, x - 120 * s, footY - 50 * s, 80 * s, 46 * s, 6 * s);
  g.fill();
  g.fillStyle = css('#ffffff');
  g.fillRect(x - 124 * s, footY - 56 * s, 88 * s, 10 * s);
  for (const dx of [-20, -4]) {
    g.fillStyle = css('#ff4a8a');
    g.beginPath();
    g.ellipse(x + dx * s, footY + 16 * s, 7 * s, 15 * s, 0.3, 0, Math.PI * 2);
    g.fill();
  }
}

function drawSurfboard(g, env, x, footY) {
  const { s } = env;
  g.save();
  g.translate(x, footY);
  g.rotate(0.12);
  const h = 260 * s, w = 52 * s;
  g.fillStyle = linear(g, -w / 2, 0, w / 2, 0, [[0, '#c84a2a'], [0.5, '#f8d070'], [1, '#a83a1a']]);
  g.beginPath();
  g.moveTo(0, -h);
  g.bezierCurveTo(w * 0.7, -h * 0.8, w * 0.6, -h * 0.1, 0, 0);
  g.bezierCurveTo(-w * 0.6, -h * 0.1, -w * 0.7, -h * 0.8, 0, -h);
  g.fill();
  g.strokeStyle = css('#ffffff', 0.8);
  g.lineWidth = 2 * s;
  g.beginPath();
  g.moveTo(0, -h + 10 * s);
  g.lineTo(0, -10 * s);
  g.stroke();
  g.fillStyle = css('#2a8ab0');
  g.beginPath();
  g.arc(0, -h * 0.55, 10 * s, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = css('#5a3a2a', 0.3);
  g.beginPath();
  g.ellipse(x + 20 * s, footY, 50 * s, 8 * s, 0, 0, Math.PI * 2);
  g.fill();
}

function drawHut(g, env, st) {
  const { s, rng, W } = env;
  const h = st.hut;
  const x0 = h.x0, x1 = h.x1, foot = h.foot;
  const counterTop = foot - 130 * s;
  const roofY = foot - 330 * s;
  // stilts and back wall of woven palm
  g.fillStyle = linear(g, 0, roofY, 0, counterTop, [[0, '#4a2a1a'], [1, '#6a3a1e']]);
  g.fillRect(x0 + 10 * s, roofY + 40 * s, x1 - x0 - 10 * s, counterTop - roofY - 40 * s);
  for (let y = roofY + 46 * s; y < counterTop; y += 10 * s) {
    g.strokeStyle = css('#2a160a', 0.5);
    g.lineWidth = 1.5 * s;
    g.beginPath();
    for (let x = x0 + 10 * s; x < x1; x += 14 * s) {
      g.moveTo(x, y);
      g.lineTo(x + 7 * s, y + 5 * s);
    }
    g.stroke();
  }
  // shelf of bottles behind the bar, lit by a lamp
  const shy = counterTop - 70 * s;
  g.fillStyle = css('#2a160a');
  g.fillRect(x0 + 30 * s, shy, x1 - x0 - 40 * s, 6 * s);
  for (let x = x0 + 44 * s; x < x1 - 20 * s; x += rng.range(18, 26) * s) {
    drawBottle(g, x, shy, 11 * s, rng.range(36, 52) * s, rng.pick(['#e8a020', '#3a8a3a', '#e8d4a0', '#c82a2a', '#5a2a10', '#f0f0e0']), rng, s, rng.int(0, 3), 0.6);
  }
  // coconuts & pineapple on the counter
  // posts
  for (const px of [x0 + 14 * s, x0 + (x1 - x0) * 0.55]) {
    g.fillStyle = linear(g, px - 9 * s, 0, px + 9 * s, 0, [[0, '#3a2010'], [0.4, '#c8985a'], [1, '#3a2010']]);
    g.fillRect(px - 8 * s, roofY + 20 * s, 16 * s, foot - roofY - 20 * s);
    for (let y = roofY + 40 * s; y < foot; y += 46 * s) {
      g.fillStyle = css('#2a1408');
      g.fillRect(px - 9 * s, y, 18 * s, 3 * s);
    }
  }
  // bamboo bar front
  g.fillStyle = css('#3a2010');
  g.fillRect(x0, counterTop, x1 - x0, foot - counterTop);
  for (let x = x0 + 4 * s; x < x1; x += 16 * s) {
    g.fillStyle = linear(g, x, 0, x + 14 * s, 0, [[0, '#8a6a2a'], [0.4, '#e8c878'], [1, '#7a5a20']]);
    g.fillRect(x, counterTop + 8 * s, 14 * s, foot - counterTop - 8 * s);
    for (let y = counterTop + 30 * s + ((x / (16 * s)) % 2) * 20 * s; y < foot; y += 46 * s) {
      g.fillStyle = css('#6a4a14');
      g.fillRect(x, y, 14 * s, 3 * s);
    }
  }
  g.fillStyle = linear(g, 0, counterTop - 8 * s, 0, counterTop + 10 * s, [[0, '#c8905a'], [1, '#4a2a14']]);
  g.fillRect(x0 - 16 * s, counterTop - 8 * s, x1 - x0 + 16 * s, 18 * s);
  // sign
  const sx = x0 + (x1 - x0) * 0.5, sy = roofY + 96 * s;
  g.fillStyle = css('#2a160a');
  roundRect(g, sx - 80 * s, sy - 20 * s, 160 * s, 40 * s, 8 * s);
  g.fill();
  g.fillStyle = css('#ffd070');
  g.font = `900 ${22 * s}px "Brush Script MT", "Segoe Script", cursive`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('Tiki Bar', sx, sy + 1 * s);
  // a coconut drink and pineapple on the counter
  const dx = x0 + 50 * s;
  g.fillStyle = css('#5a3a1a');
  g.beginPath();
  g.arc(dx, counterTop - 18 * s, 14 * s, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#ff4a8a');
  g.lineWidth = 2 * s;
  g.beginPath();
  g.moveTo(dx + 2 * s, counterTop - 28 * s);
  g.lineTo(dx + 10 * s, counterTop - 52 * s);
  g.stroke();
  g.fillStyle = css('#2ab0d8');
  g.beginPath();
  g.moveTo(dx - 14 * s, counterTop - 36 * s);
  g.lineTo(dx + 4 * s, counterTop - 46 * s);
  g.lineTo(dx + 6 * s, counterTop - 38 * s);
  g.fill();
  const px = x0 + 110 * s;
  g.fillStyle = linear(g, px - 14 * s, 0, px + 14 * s, 0, [[0, '#a8701a'], [0.5, '#f0b030'], [1, '#8a5a10']]);
  g.beginPath();
  g.ellipse(px, counterTop - 24 * s, 14 * s, 22 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#6a4a10', 0.6);
  g.lineWidth = 1 * s;
  for (let k = -2; k <= 2; k++) {
    g.beginPath();
    g.moveTo(px - 14 * s, counterTop - 24 * s + k * 8 * s);
    g.lineTo(px + 14 * s, counterTop - 24 * s + k * 8 * s + 10 * s);
    g.stroke();
  }
  g.fillStyle = css('#3a7a2a');
  for (let k = -2; k <= 2; k++) {
    g.beginPath();
    g.moveTo(px, counterTop - 44 * s);
    g.lineTo(px + k * 8 * s, counterTop - 70 * s);
    g.lineTo(px + k * 4 * s + 3 * s, counterTop - 44 * s);
    g.fill();
  }
  // thatched roof: sloping hip roof built from rows of straw, ragged fringe
  const rTop = roofY - 70 * s, rBot = roofY + 60 * s;
  const tl = x0 + 50 * s, tr = x1 + 40 * s, bl = x0 - 60 * s, br = x1 + 40 * s;
  g.fillStyle = linear(g, 0, rTop, 0, rBot, [[0, '#8a6a2a'], [0.5, '#c8a050'], [1, '#7a5420']]);
  g.beginPath();
  g.moveTo(tl, rTop);
  g.lineTo(tr, rTop);
  g.lineTo(br, rBot);
  g.lineTo(bl, rBot);
  g.closePath();
  g.fill();
  const rows = 6;
  for (let r = 0; r < rows; r++) {
    const y0 = rTop + (rBot - rTop) * (r / rows), y1 = rTop + (rBot - rTop) * ((r + 1) / rows);
    const k0 = r / rows, k1 = (r + 1) / rows;
    const xa = tl + (bl - tl) * k1, xb = tr + (br - tr) * k1;
    // shadow under each row
    g.fillStyle = css('#3a2008', 0.35);
    g.fillRect(xa, y1 - 3 * s, xb - xa, 3 * s);
    for (let x = tl + (bl - tl) * k0; x < xb; x += 4 * s) {
      const len = (y1 - y0) * rng.range(0.7, 1.25);
      g.strokeStyle = css(mix('#e8c878', '#6a4a18', rng()), 0.8);
      g.lineWidth = rng.range(0.8, 1.8) * s;
      g.beginPath();
      g.moveTo(x, y1 - len);
      g.lineTo(x + rng.range(-3, 1) * s, y1 + rng.range(-1, 3) * s);
      g.stroke();
    }
  }
  // ragged fringe hanging below the eave
  for (let x = bl; x < br; x += 3.5 * s) {
    const len = rng.range(8, 26) * s;
    g.strokeStyle = css(mix('#d8b060', '#5a3a10', rng()), 0.9);
    g.lineWidth = rng.range(0.8, 1.6) * s;
    g.beginPath();
    g.moveTo(x, rBot - 4 * s);
    g.lineTo(x + rng.range(-2, 2) * s, rBot + len);
    g.stroke();
  }
  // ridge bundle
  g.fillStyle = linear(g, 0, rTop - 10 * s, 0, rTop + 8 * s, [[0, '#e8c878'], [1, '#6a4a18']]);
  roundRect(g, tl - 10 * s, rTop - 10 * s, tr - tl + 20 * s, 16 * s, 8 * s);
  g.fill();
  // rim light on the hut's sunward edge
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = linear(g, x0 - 40 * s, 0, x1, 0, [[0, '#000000', 0.2], [0.6, '#000000', 0], [1, '#ffa040', 0.15]]);
  g.fillRect(x0 - 70 * s, roofY - 90 * s, x1 - x0 + 80 * s, foot - roofY + 90 * s);
  g.restore();
  // bar stools
  for (const fx of [0.25, 0.65]) {
    const bx = x0 + (x1 - x0) * fx, seat = foot - 80 * s;
    g.strokeStyle = css('#3a2010');
    g.lineWidth = 5 * s;
    g.beginPath();
    g.moveTo(bx - 14 * s, seat);
    g.lineTo(bx - 20 * s, foot + 20 * s);
    g.moveTo(bx + 14 * s, seat);
    g.lineTo(bx + 20 * s, foot + 20 * s);
    g.stroke();
    g.fillStyle = linear(g, 0, seat - 8 * s, 0, seat + 6 * s, [[0, '#d8a860'], [1, '#6a4420']]);
    g.beginPath();
    g.ellipse(bx, seat, 30 * s, 9 * s, 0, 0, Math.PI * 2);
    g.fill();
  }
  // string lights along the roof edge
  h.bulbs = [];
  const pts = catenary(x0 - 50 * s, roofY + 72 * s, x1, roofY + 72 * s, 22 * s, 12);
  g.strokeStyle = css('#1a1008');
  g.lineWidth = 1.2 * s;
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts) g.lineTo(p[0], p[1]);
  g.stroke();
  const cols = ['#ff5a5a', '#ffd040', '#5ad0ff', '#7aff7a', '#ff8ad8'];
  for (let i = 1; i < pts.length - 1; i++) h.bulbs.push({ x: pts[i][0], y: pts[i][1] + 5 * s, ph: rng() * 6, c: cols[i % cols.length] });
  h.lamp = { x: x0 + (x1 - x0) * 0.5, y: shy - 30 * s };
  // tiki torches either side
  st.torches = [];
  for (const tx of [x0 - 60 * s, x0 + (x1 - x0) * 0.85]) {
    if (tx < 10 * s || tx > W - 10 * s) continue;
    const top = foot - 230 * s;
    g.fillStyle = linear(g, tx - 5 * s, 0, tx + 5 * s, 0, [[0, '#3a2010'], [0.5, '#a87a3a'], [1, '#3a2010']]);
    g.fillRect(tx - 4 * s, top, 8 * s, foot - top + 30 * s);
    g.fillStyle = css('#5a3a1a');
    g.beginPath();
    g.moveTo(tx - 12 * s, top);
    g.lineTo(tx + 12 * s, top);
    g.lineTo(tx + 8 * s, top + 34 * s);
    g.lineTo(tx - 8 * s, top + 34 * s);
    g.fill();
    g.strokeStyle = css('#2a160a');
    g.lineWidth = 1.5 * s;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.moveTo(tx - 11 * s, top + 6 * s + k * 8 * s);
      g.lineTo(tx + 11 * s, top + 3 * s + k * 8 * s);
      g.stroke();
    }
    st.torches.push({ x: tx, y: top, ph: rng() * 6 });
  }
}

function drawCrab(g, env, x, y, size, ph) {
  const u = size / 10;
  const col = env.nc('#d8402a');
  g.strokeStyle = css(darken(col, 0.2));
  g.lineWidth = 1.4 * u;
  g.lineCap = 'round';
  for (const sd of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const a = Math.sin(ph + k * 1.3 + (sd > 0 ? Math.PI : 0)) * 0.5;
      g.beginPath();
      g.moveTo(x + sd * 4 * u, y - 2 * u + k * 1.5 * u);
      g.lineTo(x + sd * 9 * u, y - 4 * u + k * 2 * u + a * 2 * u);
      g.lineTo(x + sd * 12 * u, y + 3 * u + k * u);
      g.stroke();
    }
  }
  g.fillStyle = css('#5a3a2a', 0.3);
  g.beginPath();
  g.ellipse(x, y + 3 * u, 10 * u, 2 * u, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, 0, y - 8 * u, 0, y + 2 * u, [[0, lighten(col, 0.2)], [1, darken(col, 0.3)]]);
  g.beginPath();
  g.ellipse(x, y - 3 * u, 7 * u, 5 * u, 0, 0, Math.PI * 2);
  g.fill();
  // claws
  for (const sd of [-1, 1]) {
    const lift = Math.sin(ph * 0.5 + sd) * u;
    g.beginPath();
    g.ellipse(x + sd * 9 * u, y - 8 * u - lift, 3 * u, 2.4 * u, sd * 0.5, 0, Math.PI * 2);
    g.fill();
  }
  // eyes on stalks
  g.strokeStyle = css(col);
  g.lineWidth = 1 * u;
  for (const sd of [-1, 1]) {
    g.beginPath();
    g.moveTo(x + sd * 2 * u, y - 7 * u);
    g.lineTo(x + sd * 3 * u, y - 11 * u);
    g.stroke();
    g.fillStyle = css('#111');
    g.beginPath();
    g.arc(x + sd * 3 * u, y - 11.5 * u, 1.2 * u, 0, Math.PI * 2);
    g.fill();
  }
}
