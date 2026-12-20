// Luxury resort: an infinity-pool terrace above the sea on a bright day.
// back  = sky, sun, distant headlands with white villas, the sea;
// mid   = drifting clouds, sailboat, sea glints;
// front = infinity pool basin, travertine deck, loungers, parasols, planters,
//         palm trunks;
// top   = pool caustics and ripples, floating flamingo, swaying palm crowns,
//         the waiter walking with a tray, a gull or two.

import {
  css, mix, lighten, darken, linear, radial, glow, glowEllipse, roundRect, makeCanvas, makeSprite, drawSprite,
  drawCloud, drawPalmCrown, drawTrunk, drawFoliage, drawBougainvillea, ridge, drawPerson, drawGull, makeRng,
} from './kit.js';

export default {
  id: 'resort',
  name: { en: 'The Resort', sv: 'Semesterorten' },
  mood: 'day',
  vignette: 0.4,

  setup(env) {
    const { W, H, s, rng, dpr } = env;
    const portrait = H > W;
    const st = { portrait };
    st.horizon = H * (portrait ? 0.3 : 0.36);
    st.poolTop = H * (portrait ? 0.36 : 0.45);
    st.poolBot = H * (portrait ? 0.62 : 0.7);
    st.sun = { x: W * 0.2, y: H * 0.1 };
    // clouds
    st.clouds = [];
    const nc = portrait ? 3 : 5;
    for (let i = 0; i < nc; i++) {
      const w = rng.range(220, 420) * s, h = w * rng.range(0.28, 0.38);
      const crng = makeRng(env.seed * 31 + i * 101);
      const spr = makeSprite(w * 1.3, h * 1.8, w * 0.65, h * 1.5, dpr, (g) => drawCloud(g, 0, 0, w, h, crng, {
        light: env.nc('#ffffff'), mid: env.nc('#f2f6fb'), shade: env.nc('#c4d2e2'), highlight: env.nc('#ffffff'), lightDir: -1,
      }));
      st.clouds.push({ spr, x: rng() * W * 1.2, y: st.horizon * rng.range(0.25, 0.85), v: rng.range(3, 8) * s, sc: rng.range(0.7, 1) * (1 - i * 0.05) });
    }
    st.boat = { x: rng.range(0.3, 0.7) * W, v: 6 * s * rng.sign() };
    // palms framing the terrace
    st.palms = [];
    const palmDefs = portrait ? [[0.04, 1], [0.97, -1]] : [[0.04, 1], [0.15, 1], [0.93, -1]];
    for (const [fx, lean] of palmDefs) {
      const baseX = W * fx, baseY = st.poolBot + (H - st.poolBot) * 0.6;
      const topX = baseX + lean * rng.range(40, 120) * s, topY = H * rng.range(0.1, 0.2);
      const size = rng.range(170, 215) * s;
      const crng = makeRng(env.seed * 13 + ((fx * 1000) | 0));
      const crown = makeSprite(size * 2.4, size * 1.8, size * 1.2, size * 0.7, dpr, (g) => {
        drawPalmCrown(g, crng, size, { leaf: env.nc('#3f8a3a'), dark: env.nc('#163a1c'), light: env.nc('#9ad060'), stem: env.nc('#5a7a2a') }, { fronds: 13, droop: 1.25 });
        // coconuts
        for (let k = 0; k < 4; k++) {
          g.fillStyle = linear(g, -10, -10, 10, 10, [[0, env.nc('#8a7a2a')], [1, env.nc('#3a3010')]]);
          g.beginPath();
          g.arc(crng.range(-14, 14) * s, crng.range(4, 18) * s, 11 * s, 0, Math.PI * 2);
          g.fill();
        }
      });
      st.palms.push({ baseX, baseY, topX, topY, size, crown, ph: rng() * 6, w0: 34 * s, w1: 20 * s, bend: lean * rng.range(-60, 20) * s });
    }
    // floating flamingo
    st.flamingo = { u: 0.62, v: 0.55, ph: rng() * 6, vx: 0.004 };
    // waiter
    st.waiter = { x: W * 0.3, dir: 1, ph: 0, v: 70 * s, pause: 0 };
    // gulls
    st.gulls = [];
    for (let i = 0; i < (portrait ? 1 : 2); i++) st.gulls.push({ x: rng() * W, y: H * rng.range(0.08, 0.25), v: rng.range(40, 70) * s * rng.sign(), ph: rng() * 6, size: rng.range(26, 38) * s });
    // ripples on the pool
    st.ripples = [];
    for (let i = 0; i < Math.round(40 * env.pm) + 6; i++) st.ripples.push({ u: rng(), v: rng(), ph: rng() * 6, l: rng.range(10, 30) * s });
    st.glints = [];
    for (let i = 0; i < Math.round(60 * env.pm) + 10; i++) st.glints.push({ u: rng(), v: rng(), ph: rng() * 6, sp: rng.range(1, 3) });
    st.caustic = makeCaustic(env.quality);
    return st;
  },

  bake(g, env, st) {
    const { W, H, s, rng } = env;
    const { horizon, poolTop } = st;
    // sky
    g.fillStyle = linear(g, 0, 0, 0, horizon, [[0, '#2a7ad0'], [0.55, '#6ab4ea'], [1, '#d8eef8']]);
    g.fillRect(0, 0, W, horizon + 2);
    glow(g, st.sun.x, st.sun.y, 420 * s, '#fff4d0', 0.55);
    glow(g, st.sun.x, st.sun.y, 70 * s, '#ffffff', 1, true);
    // haze at the horizon
    g.fillStyle = linear(g, 0, horizon - 60 * s, 0, horizon, [[0, '#ffffff', 0], [1, '#ffffff', 0.5]]);
    g.fillRect(0, horizon - 60 * s, W, 60 * s);
    // far islands
    ridge(g, W * 0.55, W * 0.8, horizon, 24 * s, rng, css('#9ab8cc'), horizon + 1, 0.6, 'both');
    // headlands left and right with villas
    const hl = ridge(g, -50 * s, W * 0.42, horizon + 4 * s, 110 * s, rng, linear(g, 0, horizon - 120 * s, 0, horizon, [[0, '#5a8a6a'], [1, '#3a6a4a']]), horizon + 6 * s, 1, 'right');
    for (const p of hl) {
      if (rng() < 0.14 && p[0] > 0) {
        const vw = rng.range(14, 26) * s, vh = rng.range(8, 14) * s;
        g.fillStyle = css('#f4f0e8');
        g.fillRect(p[0], p[1] + 10 * s, vw, vh);
        g.fillStyle = css('#c8643a');
        g.fillRect(p[0] - 1, p[1] + 8 * s, vw + 2, 3 * s);
        g.fillStyle = css('#2a3a4a', 0.6);
        g.fillRect(p[0] + vw * 0.3, p[1] + 14 * s, vw * 0.2, vh * 0.35);
      }
    }
    for (let i = 0; i < 40; i++) {
      const p = hl[Math.floor(rng() * hl.length)];
      g.fillStyle = css(rng.pick(['#2a5a3a', '#3a7a4a', '#4a8a4a']));
      g.beginPath();
      g.ellipse(p[0], p[1] + rng.range(4, 30) * s, rng.range(6, 14) * s, rng.range(4, 8) * s, 0, 0, Math.PI * 2);
      g.fill();
    }
    ridge(g, W * 0.7, W + 60 * s, horizon + 4 * s, 80 * s, rng, linear(g, 0, horizon - 90 * s, 0, horizon, [[0, '#6a9a7a'], [1, '#4a7a5a']]), horizon + 6 * s, 0.8, 'left');
    // a lighthouse on the right headland
    const lx = W * 0.9, ly = horizon - 70 * s;
    g.fillStyle = css('#f4f4f0');
    g.beginPath();
    g.moveTo(lx - 7 * s, ly + 40 * s);
    g.lineTo(lx - 4 * s, ly);
    g.lineTo(lx + 4 * s, ly);
    g.lineTo(lx + 7 * s, ly + 40 * s);
    g.fill();
    g.fillStyle = css('#c8282a');
    g.fillRect(lx - 5 * s, ly + 12 * s, 11 * s, 6 * s);
    g.fillRect(lx - 5 * s, ly - 6 * s, 10 * s, 6 * s);
    // the sea
    g.fillStyle = linear(g, 0, horizon, 0, poolTop + 10 * s, [[0, '#4a8ac0'], [0.4, '#2a6aa8'], [1, '#1a5a98']]);
    g.fillRect(0, horizon, W, poolTop - horizon + 12 * s);
    for (let i = 0; i < 260; i++) {
      const y = horizon + Math.pow(rng(), 1.6) * (poolTop - horizon);
      const k = (y - horizon) / (poolTop - horizon);
      g.fillStyle = css(rng() < 0.5 ? '#ffffff' : '#0a3a70', 0.12 + k * 0.1);
      g.fillRect(rng() * W, y, (8 + k * 40) * s * rng.range(0.5, 1.5), Math.max(0.6, (0.6 + k) * s));
    }
    // sun path on the water
    glowEllipse(g, st.sun.x, horizon + 30 * s, 120 * s, 40 * s, '#fff4d0', 0.35);
    env.grade(g);
  },

  bakeFront(g, env, st) {
    const { W, H, s, rng } = env;
    const { poolTop, poolBot } = st;
    // ----- pool basin (infinity edge on the far side, so it merges with the sea)
    g.fillStyle = linear(g, 0, poolTop, 0, poolBot, [[0, '#4ac0e0'], [0.3, '#2ab0d8'], [1, '#1890c0']]);
    g.fillRect(0, poolTop, W, poolBot - poolTop);
    // mosaic tile floor visible through the water
    g.save();
    g.globalAlpha = 0.12;
    const vy = poolTop - (poolBot - poolTop) * 0.8;
    for (let y = poolTop; y < poolBot; y += 1) {
      const k = (y - vy) / (poolBot - vy);
      const step = 22 * s * k;
      if (((y - poolTop) % Math.max(2, step)) < 1) {
        g.fillStyle = '#0a4a70';
        g.fillRect(0, y, W, Math.max(0.6, s * 0.7 * k));
      }
    }
    for (let i = -60; i <= 60; i++) {
      const xb = W / 2 + i * 22 * s * 2.2;
      g.strokeStyle = '#0a4a70';
      g.lineWidth = Math.max(0.6, s * 0.7);
      g.beginPath();
      g.moveTo(W / 2 + (xb - W / 2) * 0.45, poolTop);
      g.lineTo(xb, poolBot);
      g.stroke();
    }
    g.restore();
    // a lane of darker blue (deep end) and glints of sky
    g.fillStyle = linear(g, 0, poolTop, 0, poolTop + 30 * s, [[0, '#d8f4ff', 0.5], [1, '#d8f4ff', 0]]);
    g.fillRect(0, poolTop, W, 30 * s);
    // infinity edge: thin glassy line + overflow
    g.fillStyle = css('#a8e4f4', 0.9);
    g.fillRect(0, poolTop - 2 * s, W, 3 * s);
    // near coping: travertine edge with shadow into the water
    const cop = 22 * s;
    g.fillStyle = css('#0a4a6a', 0.35);
    g.fillRect(0, poolBot - 12 * s, W, 12 * s);
    g.fillStyle = linear(g, 0, poolBot, 0, poolBot + cop, [[0, '#fbf4e4'], [1, '#c8b898']]);
    g.fillRect(0, poolBot, W, cop);
    // ----- deck: travertine pavers in perspective
    const d0 = poolBot + cop;
    g.fillStyle = linear(g, 0, d0, 0, H, [[0, '#e8dcc4'], [1, '#d4c4a4']]);
    g.fillRect(0, d0, W, H - d0);
    const dvy = st.horizon;
    const kk = (H - dvy) / (d0 - dvy);
    g.strokeStyle = css('#a89878', 0.6);
    g.lineWidth = Math.max(0.6, s);
    for (let i = -40; i <= 40; i++) {
      const xa = W / 2 + i * 120 * s;
      g.beginPath();
      g.moveTo(xa, d0);
      g.lineTo(W / 2 + (xa - W / 2) * kk, H);
      g.stroke();
    }
    let yy = d0, step = 22 * s;
    while (yy < H) {
      g.beginPath();
      g.moveTo(0, yy);
      g.lineTo(W, yy);
      g.stroke();
      step *= 1.32;
      yy += step;
    }
    // stone texture blotches
    for (let i = 0; i < 300; i++) {
      const x = rng() * W, y = d0 + rng() * (H - d0);
      g.fillStyle = css(rng() < 0.5 ? '#fff8ec' : '#b8a888', 0.2);
      g.beginPath();
      g.ellipse(x, y, rng.range(2, 10) * s, rng.range(1, 3) * s, 0, 0, Math.PI * 2);
      g.fill();
    }
    // ----- planters with flowers along the pool
    for (const fx of st.portrait ? [0.5] : [0.3, 0.7]) {
      const px = W * fx, py = d0 + 40 * s;
      drawPlanter(g, px, py, s, rng, env);
    }
    // ----- loungers + parasols
    const lng = st.portrait ? [[0.22, 1], [0.78, -1]] : [[0.1, 1], [0.24, 1], [0.76, -1], [0.9, -1]];
    for (const [fx, dir] of lng) drawLounger(g, W * fx, H - (st.portrait ? 120 : 90) * s, s, dir, rng);
    const par = st.portrait ? [[0.5]] : [[0.17], [0.83]];
    for (const [fx] of par) drawParasol(g, W * fx, H - 60 * s, s, rng);
    // side table with drinks next to a lounger
    if (!st.portrait) drawSideTable(g, W * 0.17 + 70 * s, H - 70 * s, s);
    // ----- palm trunks (crowns sway in drawTop)
    for (const p of st.palms) {
      g.fillStyle = css('#000000', 0.22);
      g.beginPath();
      g.ellipse(p.baseX + 40 * s, p.baseY + 8 * s, 70 * s, 12 * s, 0, 0, Math.PI * 2);
      g.fill();
      drawTrunk(g, p.baseX, p.baseY, p.topX, p.topY, p.w0, p.w1, { light: '#c8a878', mid: '#8a6a48', dark: '#4a3420' }, { bend: p.bend, rings: 3, bulge: true });
      // round planter at the base
      g.fillStyle = linear(g, p.baseX - 50 * s, 0, p.baseX + 50 * s, 0, [[0, '#d8d0c0'], [0.4, '#f8f4ec'], [1, '#a8a090']]);
      roundRect(g, p.baseX - 50 * s, p.baseY - 30 * s, 100 * s, 60 * s, 10 * s);
      g.fill();
      drawFoliage(g, p.baseX, p.baseY - 32 * s, 54 * s, 18 * s, rng, { dark: '#1e4a24', mid: '#3a7a36', light: '#7ab85a' }, { flowers: { colors: ['#f04a8a', '#ffffff', '#ffb02a'], density: 0.2 }, max: 260 });
    }
    // bougainvillea spilling in from the top-left corner
    drawBougainvillea(g, -20 * s, -10 * s, Math.min(W * 0.3, 420 * s), 170 * s, rng, {
      flower: '#d8206a', flowerLight: '#ff6aa8', flowerDark: '#8a0a3a', leaf: '#3a7a2a', leafDark: '#1a4a1a', stem: '#5a3a2a',
    });
    env.grade(g);
  },

  update(dt, env, st) {
    const { W, H, s, rng } = env;
    for (const c of st.clouds) {
      c.x += c.v * dt;
      if (c.x - c.spr.w > W) c.x = -c.spr.w * 0.5;
    }
    st.boat.x += st.boat.v * dt;
    if (st.boat.x > W + 60 * s) st.boat.x = -60 * s;
    if (st.boat.x < -60 * s) st.boat.x = W + 60 * s;
    const f = st.flamingo;
    f.u += f.vx * dt;
    if (f.u > 0.85 || f.u < 0.15) f.vx = -f.vx;
    const w = st.waiter;
    if (w.pause > 0) {
      w.pause -= dt;
    } else {
      w.x += w.dir * w.v * dt;
      w.ph += dt * 6;
      if (w.x > W + 80 * s || w.x < -80 * s) {
        w.dir = -w.dir;
        w.pause = rng.range(2, 6);
      } else if (rng() < dt * 0.04) w.pause = rng.range(1.5, 3);
    }
    for (const gl of st.gulls) {
      gl.x += gl.v * dt;
      gl.ph += dt * 5;
      if (gl.x > W + 80 * s) { gl.x = -80 * s; gl.y = H * rng.range(0.06, 0.25); }
      if (gl.x < -80 * s) { gl.x = W + 80 * s; gl.y = H * rng.range(0.06, 0.25); }
    }
  },

  drawMid(g, env, st) {
    const { s, t } = env;
    for (const c of st.clouds) drawSprite(g, c.spr, c.x, c.y, 0, c.sc);
    // sailboat on the horizon
    const b = st.boat;
    const by = st.horizon + 14 * s + Math.sin(t * 1.3) * 0.8 * s;
    g.fillStyle = css(env.nc('#f8f8f4'));
    g.beginPath();
    g.moveTo(b.x, by - 4 * s);
    g.lineTo(b.x, by - 46 * s);
    g.lineTo(b.x + 22 * s, by - 6 * s);
    g.closePath();
    g.fill();
    g.fillStyle = css(env.nc('#e8e0d0'));
    g.beginPath();
    g.moveTo(b.x - 2 * s, by - 8 * s);
    g.lineTo(b.x - 2 * s, by - 38 * s);
    g.lineTo(b.x - 16 * s, by - 8 * s);
    g.closePath();
    g.fill();
    g.fillStyle = css(env.nc('#2a3a5a'));
    g.beginPath();
    g.moveTo(b.x - 20 * s, by - 4 * s);
    g.lineTo(b.x + 26 * s, by - 4 * s);
    g.lineTo(b.x + 20 * s, by + 2 * s);
    g.lineTo(b.x - 16 * s, by + 2 * s);
    g.fill();
    // sea glints
    const { W } = env;
    for (const gl of st.glints) {
      const k = Math.sin(t * gl.sp + gl.ph);
      if (k < 0.7) continue;
      const y = st.horizon + gl.v * (st.poolTop - st.horizon);
      const near = Math.abs(gl.u * W - st.sun.x) < W * 0.25 ? 1.5 : 0.7;
      glow(g, gl.u * W, y, 8 * s * (0.5 + gl.v), '#ffffff', (k - 0.7) * 2.5 * near, true);
    }
  },

  drawTop(g, env, st) {
    const { W, H, s, t } = env;
    const { poolTop, poolBot } = st;
    // ----- caustics and ripples on the pool
    if (st.caustic) {
      g.save();
      g.beginPath();
      g.rect(0, poolTop, W, poolBot - poolTop - 10 * s);
      g.clip();
      g.globalCompositeOperation = 'lighter';
      const pat = g.createPattern(st.caustic, 'repeat');
      const sc = 2.2 * s;
      for (const [ox, oy, a, k] of [[t * 9, t * 5, 0.13, 1], [-t * 7, t * 8, 0.1, 1.37]]) {
        if (pat.setTransform) pat.setTransform(new DOMMatrix().translate(ox * s, poolTop + oy * s * 0.4).scale(sc * k, sc * k * 0.42));
        g.fillStyle = pat;
        g.globalAlpha = a;
        g.fillRect(0, poolTop, W, poolBot - poolTop);
      }
      g.restore();
    }
    g.strokeStyle = css('#ffffff', 0.45);
    g.lineCap = 'round';
    for (const r of st.ripples) {
      const y = poolTop + 8 * s + r.v * (poolBot - poolTop - 20 * s);
      const k = (y - poolTop) / (poolBot - poolTop);
      const x = ((r.u * W + t * 12 * s) % (W + 40 * s)) - 20 * s;
      const a = 0.25 + 0.25 * Math.sin(t * 2 + r.ph);
      g.globalAlpha = a;
      g.lineWidth = (0.6 + k * 1.4) * s;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + r.l * (0.5 + k) * 0.5, y - 2 * s * k, x + r.l * (0.5 + k), y);
      g.stroke();
    }
    g.globalAlpha = 1;
    // ----- inflatable flamingo bobbing on the pool
    const f = st.flamingo;
    drawFlamingo(g, env, f.u * W, poolTop + f.v * (poolBot - poolTop) + Math.sin(t * 1.6 + f.ph) * 2 * s, s * (st.portrait ? 0.8 : 1), Math.sin(t * 1.1 + f.ph) * 0.05);
    // ----- waiter
    const w = st.waiter;
    const footY = H - (st.portrait ? 30 : 22) * s;
    const hh = 220 * s * (st.portrait ? 0.8 : 1);
    const walk = w.pause > 0 ? 0 : 1;
    g.fillStyle = css('#000000', 0.18);
    g.beginPath();
    g.ellipse(w.x + 20 * s, footY, 34 * s, 7 * s, 0, 0, Math.PI * 2);
    g.fill();
    drawPerson(g, w.x, footY, hh, w.ph, walk, {
      dir: w.dir, body: env.nc('#f8f6f0'), legs: env.nc('#1a1a22'), skin: env.nc('#a8744a'), hair: env.nc('#1a120c'),
    });
    // tray held high on the far hand, with two cocktails
    const u = hh / 10;
    const bob = walk ? Math.abs(Math.cos(w.ph)) * u * 0.12 : 0;
    const tx = w.x + w.dir * u * 1.2, ty = footY - u * 9.6 + bob;
    g.strokeStyle = css(env.nc('#f8f6f0'));
    g.lineWidth = u * 0.5;
    g.beginPath();
    g.moveTo(w.x + w.dir * u * 0.4, footY - u * 8.1 + bob);
    g.lineTo(tx, ty + u * 0.1);
    g.stroke();
    g.fillStyle = linear(g, tx - u * 1.6, 0, tx + u * 1.6, 0, [[0, env.nc('#8a8a8a')], [0.5, env.nc('#f0f0f0')], [1, env.nc('#7a7a7a')]]);
    g.beginPath();
    g.ellipse(tx, ty, u * 1.7, u * 0.25, 0, 0, Math.PI * 2);
    g.fill();
    for (const [dx, c] of [[-0.7, '#ff8a3a'], [0.6, '#3ac8e8']]) {
      const gx = tx + dx * u;
      g.fillStyle = css(env.nc(c), 0.9);
      g.beginPath();
      g.moveTo(gx - u * 0.35, ty - u * 1.2);
      g.lineTo(gx + u * 0.35, ty - u * 1.2);
      g.lineTo(gx + u * 0.25, ty - u * 0.1);
      g.lineTo(gx - u * 0.25, ty - u * 0.1);
      g.fill();
      g.fillStyle = css(env.nc('#ffe040'));
      g.beginPath();
      g.arc(gx + u * 0.3, ty - u * 1.25, u * 0.18, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = css(env.nc('#ff2a6a'));
      g.lineWidth = u * 0.07;
      g.beginPath();
      g.moveTo(gx, ty - u * 0.6);
      g.lineTo(gx - u * 0.2, ty - u * 1.7);
      g.stroke();
    }
    // ----- swaying palm crowns
    for (const p of st.palms) {
      const sw = Math.sin(t * 0.7 + p.ph) * 0.035 + Math.sin(t * 1.9 + p.ph) * 0.012;
      drawSprite(g, p.crown, p.topX, p.topY, sw);
    }
    // ----- gulls
    for (const gl of st.gulls) drawGull(g, gl.x, gl.y + Math.sin(gl.ph * 0.3) * 6 * s, gl.size, gl.ph, gl.v > 0 ? 1 : -1, env.night ? 0.6 : 0);
    // warm sun bloom in the corner
    glow(g, st.sun.x, st.sun.y, 260 * s, env.nc('#fff0c0'), 0.18);
  },
};

// ---------------------------------------------------------------------------

/** Tileable caustic network (bright cell borders) as a small canvas. */
function makeCaustic(quality) {
  const N = quality >= 2 ? 160 : 96;
  const c = makeCanvas(N, N);
  const g = c.getContext('2d');
  const img = g.createImageData(N, N);
  const rng = makeRng(77);
  // tileable Worley noise: distance to nearest minus second-nearest feature point
  const cells = 5;
  const pts = [];
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) pts.push([(i + rng()) / cells, (j + rng()) / cells]);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N;
      let d1 = 9, d2 = 9;
      for (const p of pts) {
        for (let ox = -1; ox <= 1; ox++) {
          for (let oy = -1; oy <= 1; oy++) {
            const dx = u - (p[0] + ox), dy = v - (p[1] + oy);
            const d = dx * dx + dy * dy;
            if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
          }
        }
      }
      const e = Math.sqrt(d2) - Math.sqrt(d1);
      const b = Math.max(0, 1 - e * cells * 3.2);
      const v8 = Math.pow(b, 2.2) * 255;
      const i4 = (y * N + x) * 4;
      img.data[i4] = v8 * 0.85;
      img.data[i4 + 1] = v8;
      img.data[i4 + 2] = v8;
      img.data[i4 + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

function drawFlamingo(g, env, x, y, s, rot) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  // shadow under the ring
  g.fillStyle = css('#0a4a6a', 0.3);
  g.beginPath();
  g.ellipse(6 * s, 10 * s, 60 * s, 14 * s, 0, 0, Math.PI * 2);
  g.fill();
  // ring body
  const pink = env.nc('#ff7aa8');
  g.fillStyle = linear(g, 0, -20 * s, 0, 16 * s, [[0, lighten(pink, 0.3)], [1, darken(pink, 0.3)]]);
  g.beginPath();
  g.ellipse(0, 0, 56 * s, 16 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css(env.nc('#2ab0d8'));
  g.beginPath();
  g.ellipse(0, -1 * s, 30 * s, 7 * s, 0, 0, Math.PI * 2);
  g.fill();
  // neck and head
  g.strokeStyle = css(pink);
  g.lineWidth = 11 * s;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(34 * s, -6 * s);
  g.quadraticCurveTo(58 * s, -40 * s, 40 * s, -66 * s);
  g.quadraticCurveTo(30 * s, -82 * s, 46 * s, -86 * s);
  g.stroke();
  g.fillStyle = css(pink);
  g.beginPath();
  g.arc(48 * s, -84 * s, 9 * s, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css(env.nc('#1a1a1a'));
  g.beginPath();
  g.moveTo(55 * s, -86 * s);
  g.quadraticCurveTo(66 * s, -84 * s, 62 * s, -74 * s);
  g.lineTo(54 * s, -80 * s);
  g.fill();
  g.beginPath();
  g.arc(47 * s, -87 * s, 1.8 * s, 0, Math.PI * 2);
  g.fill();
  // tail
  g.fillStyle = css(darken(pink, 0.1));
  g.beginPath();
  g.moveTo(-50 * s, -6 * s);
  g.lineTo(-70 * s, -26 * s);
  g.lineTo(-40 * s, -14 * s);
  g.fill();
  g.fillStyle = css('#ffffff', 0.5);
  g.beginPath();
  g.ellipse(-12 * s, -9 * s, 22 * s, 3 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawLounger(g, x, y, s, dir, rng) {
  // side view, backrest raised on the "dir" side end
  g.save();
  g.translate(x, y);
  g.scale(dir, 1);
  g.fillStyle = css('#000000', 0.18);
  g.beginPath();
  g.ellipse(10 * s, 46 * s, 130 * s, 12 * s, 0, 0, Math.PI * 2);
  g.fill();
  // teak frame
  g.strokeStyle = css('#6a4024');
  g.lineWidth = 6 * s;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-100 * s, 40 * s);
  g.lineTo(-96 * s, 8 * s);
  g.moveTo(90 * s, 40 * s);
  g.lineTo(86 * s, 8 * s);
  g.stroke();
  g.fillStyle = linear(g, 0, 0, 0, 14 * s, [[0, '#9a6a3a'], [1, '#5a3418']]);
  g.fillRect(-110 * s, 0, 160 * s, 12 * s);
  // backrest
  g.save();
  g.translate(-110 * s, 6 * s);
  g.rotate(0.75);
  g.fillRect(-90 * s, -6 * s, 90 * s, 12 * s);
  g.fillStyle = linear(g, 0, -18 * s, 0, 0, [[0, '#ffffff'], [1, '#d8e8ec']]);
  roundRect(g, -88 * s, -20 * s, 88 * s, 16 * s, 6 * s);
  g.fill();
  g.restore();
  // cushion
  g.fillStyle = linear(g, 0, -16 * s, 0, 0, [[0, '#ffffff'], [1, '#d0e0e6']]);
  roundRect(g, -112 * s, -14 * s, 166 * s, 16 * s, 6 * s);
  g.fill();
  // rolled towel
  g.fillStyle = css(rng.pick(['#2ab0c8', '#f0a030', '#e8506a']));
  roundRect(g, -10 * s, -26 * s, 40 * s, 14 * s, 7 * s);
  g.fill();
  g.fillStyle = css('#ffffff', 0.6);
  g.fillRect(4 * s, -26 * s, 4 * s, 14 * s);
  g.restore();
}

function drawParasol(g, x, footY, s, rng) {
  const top = footY - 330 * s;
  g.fillStyle = css('#000000', 0.15);
  g.beginPath();
  g.ellipse(x + 30 * s, footY, 170 * s, 26 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, x - 4 * s, 0, x + 4 * s, 0, [[0, '#e8d8b8'], [1, '#8a7a5a']]);
  g.fillRect(x - 4 * s, top, 8 * s, footY - top);
  g.fillStyle = css('#4a4a4a');
  g.fillRect(x - 24 * s, footY - 8 * s, 48 * s, 10 * s);
  // canopy: scalloped octagon in perspective
  const r = 180 * s, h = 70 * s;
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI + (i / n) * Math.PI, a1 = Math.PI + ((i + 1) / n) * Math.PI;
    const p0 = [x + Math.cos(a0) * r, top + h + Math.sin(a0) * -0 + 0];
    g.fillStyle = css(i % 2 ? '#f6f0e2' : '#2a9ab0');
    g.beginPath();
    g.moveTo(x, top);
    g.lineTo(x + Math.cos(a0) * r, top + h + Math.abs(Math.sin(a0)) * h * 0.25);
    g.quadraticCurveTo(x + Math.cos((a0 + a1) / 2) * r * 0.95, top + h + 14 * s, x + Math.cos(a1) * r, top + h + Math.abs(Math.sin(a1)) * h * 0.25);
    g.closePath();
    g.fill();
    rng(p0);
  }
  g.fillStyle = linear(g, 0, top, 0, top + h, [[0, '#000000', 0], [1, '#000000', 0.15]]);
  g.beginPath();
  g.moveTo(x, top);
  g.lineTo(x - r, top + h);
  g.lineTo(x + r, top + h);
  g.fill();
  g.fillStyle = css('#e8d8b8');
  g.beginPath();
  g.arc(x, top - 4 * s, 6 * s, 0, Math.PI * 2);
  g.fill();
}

function drawPlanter(g, x, y, s, rng, env) {
  g.fillStyle = css('#000000', 0.15);
  g.beginPath();
  g.ellipse(x + 12 * s, y + 30 * s, 90 * s, 10 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, x - 80 * s, 0, x + 80 * s, 0, [[0, '#c8c0b0'], [0.4, '#f4f0e8'], [1, '#a8a090']]);
  g.fillRect(x - 80 * s, y - 10 * s, 160 * s, 40 * s);
  drawFoliage(g, x, y - 18 * s, 84 * s, 22 * s, rng, { dark: '#1e4a24', mid: '#3a7a36', light: '#8ac85a' }, {
    flowers: { colors: ['#ff4a7a', '#ffffff', '#ffb02a', '#c84ad8'], density: 0.3 }, max: 320,
  });
  env.s;
}

function drawSideTable(g, x, y, s) {
  g.fillStyle = css('#6a4024');
  g.fillRect(x - 3 * s, y - 40 * s, 6 * s, 40 * s);
  g.fillStyle = linear(g, 0, y - 46 * s, 0, y - 38 * s, [[0, '#a87040'], [1, '#5a3418']]);
  g.beginPath();
  g.ellipse(x, y - 42 * s, 34 * s, 8 * s, 0, 0, Math.PI * 2);
  g.fill();
  // coconut drink + sunglasses
  g.fillStyle = css('#6a4a2a');
  g.beginPath();
  g.arc(x - 10 * s, y - 56 * s, 12 * s, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#ff4a7a');
  g.lineWidth = 2 * s;
  g.beginPath();
  g.moveTo(x - 8 * s, y - 64 * s);
  g.lineTo(x - 2 * s, y - 82 * s);
  g.stroke();
  g.fillStyle = css('#1a1a1a');
  g.beginPath();
  g.ellipse(x + 12 * s, y - 48 * s, 7 * s, 4 * s, 0, 0, Math.PI * 2);
  g.ellipse(x + 26 * s, y - 48 * s, 7 * s, 4 * s, 0, 0, Math.PI * 2);
  g.fill();
}
