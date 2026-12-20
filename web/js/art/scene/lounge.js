// Upscale jazz lounge high above the city at night.
// back  = night sky, moon, skyline with lit windows and a river of traffic;
// mid   = twinkling windows, blinking aircraft beacons, slow traffic lights;
// front = floor-to-ceiling window frames (glass left transparent), coffered
//         ceiling, velvet booths, side tables, the grand piano, polished floor;
// top   = deco pendants, table lamps, the pianist with a spotlight, the
//         couple in the booth, cigar smoke and haze.

import {
  css, mix, lighten, darken, linear, radial, glow, glowEllipse, roundRect, makeRng, plaster, makeConeSprite, drawConeSprite,
  makeEmitter, updateEmitter, drawEmitter, puff, candleFlame,
} from './kit.js';

const VELVET = '#6a1426';
const GOLD = ['#5a4014', '#f4dc90', '#c8a040', '#7a5a1a'];

export default {
  id: 'lounge',
  name: { en: 'Jazz Lounge', sv: 'Loungen' },
  mood: 'night',
  vignette: 0.72,

  setup(env) {
    const { W, H, s, rng } = env;
    const portrait = H > W;
    const st = { portrait };
    st.ceil = H * (portrait ? 0.06 : 0.07);
    st.floorY = H * (portrait ? 0.62 : 0.7);
    st.sill = st.floorY - 40 * s;
    st.vy = H * 0.45;
    st.skyline = st.sill - (st.sill - st.ceil) * 0.42;
    // window bays
    const bay = Math.max(180 * s, Math.min(320 * s, W / 6));
    st.bay = bay;
    // piano on the right, booth on the left
    st.piano = { x: W - Math.max(90 * s, W * 0.05), y: st.floorY + 40 * s };
    st.booth = { x: Math.max(120 * s, W * 0.07), y: st.floorY + 120 * s };
    st.lamps = [
      { x: Math.max(230 * s, W * 0.15), y: st.floorY + 40 * s, ph: rng() * 6 },
    ];
    // deco pendants
    st.pendants = [];
    const np = portrait ? 2 : 5;
    for (let i = 0; i < np; i++) st.pendants.push({ x: W * ((i + 0.5) / np), y: st.ceil + (i % 2 ? 46 : 70) * s, ph: rng() * 6 });
    // city windows that switch on and off
    st.lit = [];
    st.beacons = [];
    st.cars = [];
    for (let i = 0; i < Math.round(40 * env.pm) + 8; i++) st.cars.push({ u: rng(), sp: rng.range(0.01, 0.03) * rng.sign(), red: rng() < 0.5 });
    st.smoke = makeEmitter(0, 0, { rate: 5, rise: 18 * s, spread: 1 * s, grow: 9 * s, life: [3, 5], r: [3 * s, 5 * s], max: 50, wob: 10 * s });
    st.haze = [];
    for (let i = 0; i < Math.round(9 * env.pm) + 2; i++) st.haze.push({ u: rng(), v: rng.range(0.15, 0.8), r: rng.range(140, 280) * s, sp: rng.range(0.003, 0.008), ph: rng() * 6 });
    st.pianist = { ph: rng() * 6 };
    st.couple = { ph: rng() * 6, puff: 0, next: rng.range(4, 8) };
    st.rng = rng;
    return st;
  },

  // night city through the glass
  bake(g, env, st) {
    const { W, H, s } = env;
    const rng = makeRng(env.seed * 97 + 5);
    const { ceil, sill, skyline } = st;
    g.fillStyle = linear(g, 0, 0, 0, sill, [[0, '#04060f'], [0.45, '#0e1430'], [0.8, '#2a2048'], [1, '#4a2a4a']]);
    g.fillRect(0, 0, W, H);
    // stars
    for (let i = 0; i < 160; i++) {
      g.fillStyle = css('#ffffff', rng.range(0.2, 0.8));
      const r = rng.range(0.4, 1.3) * s;
      g.fillRect(rng() * W, ceil + rng() * (skyline - ceil) * 0.8, r, r);
    }
    // moon with halo
    const mx = W * (st.portrait ? 0.7 : 0.88), my = ceil + (st.portrait ? 90 : 120) * s;
    glow(g, mx, my, 160 * s, '#9ab0e8', 0.35);
    g.fillStyle = radial(g, mx - 8 * s, my - 8 * s, 0, 34 * s, [[0, '#fffbe8'], [1, '#d8d0b0']]);
    g.beginPath();
    g.arc(mx, my, 30 * s, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = css('#b8b090', 0.35);
    for (const [dx, dy, r] of [[-8, -6, 6], [9, 5, 8], [-4, 12, 4]]) {
      g.beginPath();
      g.arc(mx + dx * s, my + dy * s, r * s, 0, Math.PI * 2);
      g.fill();
    }
    // three layers of skyline
    const layers = [
      { top: skyline - 40 * s, var: 120, col: '#1a1838', win: 0.12, wcol: '#8a9ad8', bw: [40, 90] },
      { top: skyline + 10 * s, var: 220, col: '#100e22', win: 0.3, wcol: '#ffd890', bw: [50, 120] },
      { top: skyline + 80 * s, var: 160, col: '#08070f', win: 0.45, wcol: '#ffe0a0', bw: [70, 150] },
    ];
    for (let li = 0; li < layers.length; li++) {
      const L = layers[li];
      let x = -20 * s;
      while (x < W + 20 * s) {
        const bw = rng.range(L.bw[0], L.bw[1]) * s;
        const top = L.top - rng.range(0, L.var) * s * (rng() < 0.15 ? 2 : 1);
        g.fillStyle = css(L.col);
        g.fillRect(x, top, bw, sill - top);
        // crown details
        const kind = rng();
        if (kind < 0.2) {
          g.beginPath();
          g.moveTo(x + bw * 0.2, top);
          g.lineTo(x + bw / 2, top - bw * 0.6);
          g.lineTo(x + bw * 0.8, top);
          g.fill();
          g.fillRect(x + bw / 2 - 1 * s, top - bw * 0.95, 2 * s, bw * 0.4);
          st.beacons.push({ x: x + bw / 2, y: top - bw * 0.95, ph: rng() * 6 });
        } else if (kind < 0.35) {
          g.fillRect(x + bw * 0.25, top - 18 * s, bw * 0.5, 18 * s);
          g.fillRect(x + bw * 0.4, top - 34 * s, bw * 0.2, 18 * s);
        } else if (kind < 0.45) {
          st.beacons.push({ x: x + bw * 0.8, y: top - 3 * s, ph: rng() * 6 });
        }
        // windows
        const ww = (li === 0 ? 3 : 4) * s, wh = (li === 0 ? 4 : 6) * s;
        for (let wy = top + 8 * s; wy < sill - 6 * s; wy += wh * 2) {
          for (let wx = x + 5 * s; wx < x + bw - 6 * s; wx += ww * 2.2) {
            if (rng() < L.win) {
              g.fillStyle = css(rng() < 0.85 ? L.wcol : '#a8d8ff', rng.range(0.5, 1));
              g.fillRect(wx, wy, ww, wh);
              if (li === 2 && rng() < 0.03 && st.lit.length < 200) st.lit.push({ x: wx, y: wy, w: ww, h: wh, ph: rng() * 30, c: L.wcol });
            }
          }
        }
        x += bw + rng.range(0, 6) * s;
      }
      // atmospheric haze between layers
      g.fillStyle = linear(g, 0, L.top - 60 * s, 0, sill, [[0, '#4a3a6a', 0], [1, '#4a3a6a', 0.25]]);
      g.fillRect(0, L.top - 60 * s, W, sill - L.top + 60 * s);
    }
    // glow of the city on the low sky
    g.fillStyle = linear(g, 0, skyline - 200 * s, 0, sill, [[0, '#ff9a50', 0], [1, '#ff9a50', 0.12]]);
    g.fillRect(0, skyline - 200 * s, W, sill - skyline + 200 * s);
    st.traffic = sill - 22 * s;
    env.grade(g);
  },

  bakeFront(g, env, st) {
    const { W, H, s, rng } = env;
    const { ceil, floorY, sill, bay } = st;
    // ----- coffered ceiling
    g.fillStyle = linear(g, 0, 0, 0, ceil, [[0, '#0a0608'], [1, '#1e1418']]);
    g.fillRect(0, 0, W, ceil + 2 * s);
    for (let x = (W / 2) % bay - bay; x < W + bay; x += bay) {
      g.fillStyle = css('#000000', 0.45);
      g.fillRect(x + 8 * s, ceil * 0.2, bay - 16 * s, ceil * 0.6);
      g.strokeStyle = css(GOLD[2], 0.35);
      g.lineWidth = 1.2 * s;
      g.strokeRect(x + 8 * s, ceil * 0.2, bay - 16 * s, ceil * 0.6);
    }
    // gold cornice
    g.fillStyle = linear(g, 0, ceil - 4 * s, 0, ceil + 10 * s, [[0, GOLD[1]], [0.5, GOLD[2]], [1, GOLD[0]]]);
    g.fillRect(0, ceil - 2 * s, W, 10 * s);
    // ----- window wall: transparent glass between slim bronze mullions
    g.clearRect(0, ceil + 8 * s, W, sill - ceil - 8 * s);
    g.fillStyle = css('#8aa0d0', 0.05);
    g.fillRect(0, ceil + 8 * s, W, sill - ceil - 8 * s);
    // reflections in the glass (faint diagonal sheens)
    g.save();
    g.beginPath();
    g.rect(0, ceil + 8 * s, W, sill - ceil - 8 * s);
    g.clip();
    for (let i = 0; i < Math.ceil(W / bay) + 2; i++) {
      const x = i * bay + rng.range(-30, 30) * s;
      g.fillStyle = css('#ffffff', 0.035);
      g.beginPath();
      g.moveTo(x, ceil);
      g.lineTo(x + 60 * s, ceil);
      g.lineTo(x - 80 * s, sill);
      g.lineTo(x - 140 * s, sill);
      g.fill();
    }
    g.restore();
    for (let x = (W / 2) % bay - bay; x < W + bay; x += bay) {
      g.fillStyle = linear(g, x - 6 * s, 0, x + 6 * s, 0, [[0, '#1a120a'], [0.5, '#6a5030'], [1, '#0a0604']]);
      g.fillRect(x - 6 * s, ceil + 8 * s, 12 * s, sill - ceil);
    }
    // transom bar
    const tr = ceil + (sill - ceil) * 0.16;
    g.fillStyle = linear(g, 0, tr - 4 * s, 0, tr + 4 * s, [[0, '#6a5030'], [1, '#1a120a']]);
    g.fillRect(0, tr - 4 * s, W, 8 * s);
    // sill / low wall with a ledge
    g.fillStyle = linear(g, 0, sill, 0, floorY, [[0, '#2a1a1e'], [1, '#140c10']]);
    g.fillRect(0, sill, W, floorY - sill);
    g.fillStyle = linear(g, 0, sill - 4 * s, 0, sill + 8 * s, [[0, '#8a7a6a'], [1, '#2a2420']]);
    g.fillRect(0, sill - 4 * s, W, 10 * s);
    // ----- polished dark floor (marble with veins), lamp reflections added on top
    g.fillStyle = linear(g, 0, floorY, 0, H, [[0, '#0e0a0c'], [1, '#1e161a']]);
    g.fillRect(0, floorY, W, H - floorY);
    g.save();
    g.beginPath();
    g.rect(0, floorY, W, H - floorY);
    g.clip();
    g.strokeStyle = css('#c8b8a8', 0.06);
    for (let i = 0; i < 40; i++) {
      g.lineWidth = rng.range(0.5, 2) * s;
      let x = rng() * W, y = floorY + rng() * (H - floorY);
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += rng.range(20, 80) * s;
        y += rng.range(-10, 10) * s;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    // tile joints in perspective
    const k = (H - st.vy) / (floorY - st.vy);
    g.strokeStyle = css('#000000', 0.4);
    g.lineWidth = Math.max(0.6, s);
    for (let i = -30; i <= 30; i++) {
      const xa = W / 2 + i * 140 * s;
      g.beginPath();
      g.moveTo(xa, floorY);
      g.lineTo(W / 2 + (xa - W / 2) * k, H);
      g.stroke();
    }
    let yy = floorY, step = 26 * s;
    while (yy < H) {
      g.beginPath();
      g.moveTo(0, yy);
      g.lineTo(W, yy);
      g.stroke();
      step *= 1.35;
      yy += step;
    }
    // reflection of the city glow on the polished floor
    g.fillStyle = linear(g, 0, floorY, 0, floorY + 120 * s, [[0, '#4a3a6a', 0.25], [1, '#4a3a6a', 0]]);
    g.fillRect(0, floorY, W, 120 * s);
    g.restore();
    // round deco rug in the centre (mostly under the card table)
    g.fillStyle = css('#2a0a14');
    g.beginPath();
    g.ellipse(W / 2, floorY + (H - floorY) * 0.55, W * 0.38, (H - floorY) * 0.4, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = css(GOLD[2], 0.5);
    g.lineWidth = 3 * s;
    for (const kk of [0.95, 0.85]) {
      g.beginPath();
      g.ellipse(W / 2, floorY + (H - floorY) * 0.55, W * 0.38 * kk, (H - floorY) * 0.4 * kk, 0, 0, Math.PI * 2);
      g.stroke();
    }
    // ----- the grand piano (right) and the booth (left)
    drawPiano(g, env, st);
    drawBooth(g, env, st);
    // side table with a lamp next to the booth
    for (const l of st.lamps) drawSideTable(g, l.x, l.y, s);
    // ----- tall potted palm by the window on the right of the booth
    drawFern(g, W * (st.portrait ? 0.5 : 0.3), floorY + 10 * s, 110 * s, rng);
    env.grade(g);
  },

  update(dt, env, st) {
    const { s, t, rng } = env;
    // a cigar puff now and then from the man in the booth
    const c = st.couple;
    c.next -= dt;
    if (c.next <= 0) {
      c.puff = 1;
      c.next = rng.range(6, 11);
    }
    c.puff = Math.max(0, c.puff - dt * 0.6);
    st.smoke.x = st.cigar ? st.cigar.x : -999;
    st.smoke.y = st.cigar ? st.cigar.y : -999;
    st.smoke.rate = 4 + c.puff * 20;
    updateEmitter(st.smoke, dt, rng, t, env.reduced ? 0.4 : 1);
    for (const car of st.cars) car.u = (car.u + car.sp * dt + 1) % 1;
    s;
  },

  drawMid(g, env, st) {
    const { W, s, t } = env;
    // windows switching on/off
    for (const w of st.lit) {
      const k = Math.sin(t * 0.15 + w.ph);
      if (k > 0.2) {
        g.fillStyle = css(w.c, Math.min(1, (k - 0.2) * 3));
        g.fillRect(w.x, w.y, w.w, w.h);
      } else {
        g.fillStyle = css('#08070f');
        g.fillRect(w.x, w.y, w.w, w.h);
      }
    }
    // beacons
    for (const b of st.beacons) {
      const on = Math.sin(t * 2 + b.ph) > 0.6;
      if (on) glow(g, b.x, b.y, 10 * s, '#ff2a2a', 0.9, true);
    }
    // traffic in the street far below
    for (const c of st.cars) {
      const x = c.u * W;
      glow(g, x, st.traffic + (c.red ? 4 : 0) * s, 5 * s, c.red ? '#ff3a2a' : '#fff0c0', 0.8, true);
    }
  },

  drawTop(g, env, st) {
    const { W, H, s, t } = env;
    const beat = env.beat();
    // ----- deco pendants: stepped glass globes
    for (const p of st.pendants) {
      const fl = 0.95 + 0.05 * Math.sin(t * 2 + p.ph) + beat * 0.05;
      g.strokeStyle = css(env.nc(GOLD[2]));
      g.lineWidth = 1.4 * s;
      g.beginPath();
      g.moveTo(p.x, st.ceil);
      g.lineTo(p.x, p.y - 20 * s);
      g.stroke();
      glow(g, p.x, p.y, 200 * s * fl, '#ffb060', 0.25);
      g.fillStyle = radial(g, p.x - 6 * s, p.y - 6 * s, 0, 24 * s, [[0, '#fff8e0'], [0.6, '#ffd890'], [1, '#c88a40']]);
      g.beginPath();
      g.ellipse(p.x, p.y, 20 * s, 22 * s, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = css(env.nc(GOLD[2]));
      g.fillRect(p.x - 12 * s, p.y - 24 * s, 24 * s, 5 * s);
      g.fillRect(p.x - 6 * s, p.y - 30 * s, 12 * s, 6 * s);
      g.fillRect(p.x - 20 * s, p.y - 1 * s, 40 * s, 2 * s);
      glow(g, p.x, p.y, 30 * s, '#fff0c0', 0.7, true);
      // reflection on the floor
      glowEllipse(g, p.x, st.floorY + 30 * s, 50 * s, 8 * s, '#ffb060', 0.2);
    }
    // ----- spotlight on the pianist
    const pn = st.pianistPos;
    if (pn) {
      if (env.quality > 0) {
        if (!st.cone) st.cone = makeConeSprite(pn.y - st.ceil + 60 * s, 0.2, env.nc('#ffe8c0'), 0.18, env.dpr);
        drawConeSprite(g, st.cone, pn.x - 60 * s, st.ceil, -0.12, 0.8 + beat * 0.2);
      }
      glowEllipse(g, pn.x - 20 * s, st.piano.y + 20 * s, 180 * s, 30 * s, '#ffe8c0', 0.25 + beat * 0.08);
      drawPianist(g, env, st, pn);
    }
    // ----- the couple in the booth
    drawCouple(g, env, st);
    // ----- table lamps
    for (const l of st.lamps) {
      const fl = 0.96 + 0.04 * Math.sin(t * 1.3 + l.ph);
      glow(g, l.x, l.y - 120 * s, 260 * s * fl, '#ffa050', 0.32);
      glow(g, l.x, l.y - 115 * s, 40 * s, '#fff0c0', 0.5, true);
    }
    // candles on the booth table
    if (st.candle) candleFlame(g, st.candle.x, st.candle.y, 9 * s, 1.3, t, 1);
    // ----- cigar smoke & room haze
    drawEmitter(g, st.smoke, env.nc('#c8c0c8'), 0.32);
    if (env.quality > 0) {
      for (const hz of st.haze) {
        const x = ((hz.u + t * hz.sp) % 1.3) * W - W * 0.15;
        const y = hz.v * H + Math.sin(t * 0.25 + hz.ph) * 16 * s;
        puff(g, x, y, hz.r, env.nc('#9a8aa8'), 0.06);
      }
    }
  },
};

// ---------------------------------------------------------------------------

function drawPiano(g, env, st) {
  const { s } = env;
  const { x, y } = st.piano;
  // keyboard at x - 170s facing left, body extending left of it
  const kx = x - 150 * s;
  const top = y - 120 * s;
  g.fillStyle = css('#000000', 0.5);
  g.beginPath();
  g.ellipse(kx - 160 * s, y + 6 * s, 300 * s, 22 * s, 0, 0, Math.PI * 2);
  g.fill();
  // legs
  for (const lx of [kx - 30 * s, kx - 400 * s]) {
    g.fillStyle = linear(g, lx - 8 * s, 0, lx + 8 * s, 0, [[0, '#000'], [0.5, '#3a3a3a'], [1, '#000']]);
    g.fillRect(lx - 7 * s, top + 40 * s, 14 * s, y - top - 40 * s);
    g.fillStyle = css(GOLD[2]);
    g.fillRect(lx - 8 * s, y - 6 * s, 16 * s, 6 * s);
  }
  // pedal lyre
  g.fillStyle = css('#0a0a0a');
  g.fillRect(kx - 70 * s, top + 40 * s, 10 * s, y - top - 50 * s);
  g.fillStyle = css(GOLD[2]);
  g.fillRect(kx - 80 * s, y - 14 * s, 30 * s, 4 * s);
  // case: curved bentside
  g.fillStyle = linear(g, 0, top, 0, top + 46 * s, [[0, '#3a3a40'], [0.3, '#0a0a0c'], [1, '#000000']]);
  g.beginPath();
  g.moveTo(kx, top);
  g.lineTo(kx, top + 44 * s);
  g.lineTo(kx - 470 * s, top + 44 * s);
  g.quadraticCurveTo(kx - 520 * s, top + 22 * s, kx - 470 * s, top);
  g.closePath();
  g.fill();
  g.fillStyle = css('#ffffff', 0.25);
  g.fillRect(kx - 470 * s, top + 3 * s, 470 * s, 2 * s);
  // raised lid
  g.fillStyle = linear(g, kx - 470 * s, top - 200 * s, kx, top, [[0, '#1a1a20'], [0.6, '#050506'], [1, '#2a2a30']]);
  g.beginPath();
  g.moveTo(kx - 20 * s, top);
  g.lineTo(kx - 470 * s, top);
  g.quadraticCurveTo(kx - 500 * s, top - 120 * s, kx - 430 * s, top - 160 * s);
  g.closePath();
  g.fill();
  g.strokeStyle = css('#ffffff', 0.2);
  g.lineWidth = 2 * s;
  g.beginPath();
  g.moveTo(kx - 20 * s, top);
  g.lineTo(kx - 430 * s, top - 160 * s);
  g.stroke();
  // lid prop
  g.strokeStyle = css('#0a0a0a');
  g.lineWidth = 4 * s;
  g.beginPath();
  g.moveTo(kx - 300 * s, top);
  g.lineTo(kx - 330 * s, top - 112 * s);
  g.stroke();
  // keyboard end + music desk
  g.fillStyle = css('#0a0a0c');
  g.fillRect(kx - 10 * s, top + 4 * s, 40 * s, 22 * s);
  g.fillStyle = css('#f4f0e8');
  g.fillRect(kx + 6 * s, top + 6 * s, 26 * s, 6 * s);
  g.fillStyle = css('#111');
  for (let i = 0; i < 5; i++) g.fillRect(kx + 8 * s + i * 5 * s, top + 6 * s, 2.5 * s, 3.5 * s);
  g.fillStyle = css('#151518');
  g.beginPath();
  g.moveTo(kx - 10 * s, top + 2 * s);
  g.lineTo(kx - 40 * s, top - 50 * s);
  g.lineTo(kx - 30 * s, top - 52 * s);
  g.lineTo(kx, top);
  g.fill();
  g.fillStyle = css('#f4ecd8');
  g.beginPath();
  g.moveTo(kx - 16 * s, top - 6 * s);
  g.lineTo(kx - 38 * s, top - 46 * s);
  g.lineTo(kx - 30 * s, top - 47 * s);
  g.lineTo(kx - 8 * s, top - 7 * s);
  g.fill();
  // bench
  const bx = x - 70 * s;
  g.fillStyle = css('#0a0a0a');
  g.fillRect(bx - 34 * s, y - 70 * s, 68 * s, 12 * s);
  g.fillRect(bx - 30 * s, y - 60 * s, 6 * s, 60 * s);
  g.fillRect(bx + 24 * s, y - 60 * s, 6 * s, 60 * s);
  g.fillStyle = css('#3a1a20');
  g.fillRect(bx - 34 * s, y - 76 * s, 68 * s, 8 * s);
  // a glass of whisky on the piano
  g.fillStyle = css('#ffffff', 0.25);
  g.fillRect(kx - 120 * s, top - 22 * s, 18 * s, 22 * s);
  g.fillStyle = css('#d8802a', 0.85);
  g.fillRect(kx - 119 * s, top - 10 * s, 16 * s, 10 * s);
  st.pianistPos = { x: bx, y: y - 76 * s, kx: kx + 20 * s, ky: top + 8 * s };
}

function drawPianist(g, env, st, p) {
  const { s, t } = env;
  const u = s;
  const beat = env.beat();
  const sway = Math.sin(t * 1.6 + st.pianist.ph) * 3 * u;
  const sx = p.x + sway * 0.3, seat = p.y;
  const shY = seat - 96 * u;
  const headX = sx - 14 * u + sway, headY = shY - 30 * u + beat * 2 * u;
  const suit = env.nc('#101014');
  const skin = env.nc('#6a4030');
  // legs (bent at the bench, feet towards the pedals)
  g.strokeStyle = css(suit);
  g.lineCap = 'round';
  g.lineWidth = 16 * u;
  g.beginPath();
  g.moveTo(sx, seat - 6 * u);
  g.lineTo(sx - 46 * u, seat - 2 * u);
  g.lineTo(sx - 50 * u, seat + 66 * u);
  g.stroke();
  g.fillStyle = css('#000');
  g.beginPath();
  g.ellipse(sx - 58 * u, seat + 72 * u, 13 * u, 5 * u, 0, 0, Math.PI * 2);
  g.fill();
  // torso leaning toward the keys (left)
  g.fillStyle = linear(g, sx - 30 * u, 0, sx + 20 * u, 0, [[0, lighten(suit, 0.12)], [1, suit]]);
  g.beginPath();
  g.moveTo(sx + 14 * u, seat);
  g.lineTo(sx - 18 * u, seat);
  g.lineTo(sx - 28 * u + sway, shY + 6 * u);
  g.quadraticCurveTo(sx - 10 * u + sway, shY - 8 * u, sx + 16 * u + sway, shY + 4 * u);
  g.closePath();
  g.fill();
  // rim light from the spot
  g.strokeStyle = css(env.nc('#ffe8c0'), 0.45);
  g.lineWidth = 2 * u;
  g.beginPath();
  g.moveTo(sx + 16 * u + sway, shY + 4 * u);
  g.quadraticCurveTo(sx + 18 * u, seat - 40 * u, sx + 14 * u, seat);
  g.stroke();
  // white shirt collar + bow tie
  g.fillStyle = css(env.nc('#f0ece4'));
  g.beginPath();
  g.moveTo(sx - 24 * u + sway, shY + 4 * u);
  g.lineTo(sx - 14 * u + sway, shY + 2 * u);
  g.lineTo(sx - 20 * u + sway, shY + 26 * u);
  g.fill();
  // arms reaching for the keys, hands bouncing
  const hands = [Math.sin(t * 7 + 0.5) * 3 * u * (0.4 + beat), Math.sin(t * 6.3 + 2) * 3 * u * (0.4 + beat)];
  for (let k = 0; k < 2; k++) {
    const hx = p.kx - 10 * u - k * 26 * u, hy = p.ky - 2 * u - Math.abs(hands[k]);
    g.strokeStyle = css(darken(suit, 0.1 * k));
    g.lineWidth = 11 * u;
    g.beginPath();
    g.moveTo(sx - 18 * u + sway, shY + 12 * u);
    g.lineTo(sx - 36 * u + sway * 0.5, shY + 52 * u);
    g.lineTo(hx + 8 * u, hy);
    g.stroke();
    g.fillStyle = css(skin);
    g.beginPath();
    g.ellipse(hx, hy, 7 * u, 4 * u, 0, 0, Math.PI * 2);
    g.fill();
  }
  // head with short hair, nodding
  g.fillStyle = css(skin);
  g.beginPath();
  g.ellipse(headX, headY, 16 * u, 19 * u, -0.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css(env.nc('#0a0806'));
  g.beginPath();
  g.ellipse(headX + 3 * u, headY - 6 * u, 16 * u, 14 * u, -0.2, Math.PI * 0.95, Math.PI * 2.15);
  g.fill();
  g.strokeStyle = css(env.nc('#ffe8c0'), 0.5);
  g.lineWidth = 2 * u;
  g.beginPath();
  g.arc(headX, headY, 18 * u, -1.2, 0.6);
  g.stroke();
}

function drawBooth(g, env, st) {
  const { s, W } = env;
  const { x, y } = st.booth;
  const w = Math.min(340 * s, W * 0.42);
  const x0 = x - w * 0.5, x1 = x + w * 0.5;
  const backTop = y - 300 * s, seatY = y - 110 * s;
  // curved back with channel tufting
  g.fillStyle = linear(g, 0, backTop, 0, seatY, [[0, lighten(VELVET, 0.15)], [0.5, VELVET], [1, darken(VELVET, 0.45)]]);
  g.beginPath();
  g.moveTo(x0 - 40 * s, seatY);
  g.quadraticCurveTo(x0 - 50 * s, backTop + 10 * s, x0, backTop);
  g.lineTo(x1, backTop);
  g.quadraticCurveTo(x1 + 50 * s, backTop + 10 * s, x1 + 40 * s, seatY);
  g.closePath();
  g.fill();
  g.strokeStyle = css('#000000', 0.45);
  g.lineWidth = 3 * s;
  for (let cx = x0; cx <= x1; cx += 34 * s) {
    g.beginPath();
    g.moveTo(cx, backTop + 8 * s);
    g.quadraticCurveTo(cx + 3 * s, (backTop + seatY) / 2, cx, seatY - 4 * s);
    g.stroke();
  }
  g.fillStyle = css('#ffffff', 0.08);
  g.fillRect(x0, backTop + 4 * s, w, 8 * s);
  // gold piping
  g.strokeStyle = css(GOLD[2], 0.8);
  g.lineWidth = 2 * s;
  g.beginPath();
  g.moveTo(x0 - 40 * s, seatY);
  g.quadraticCurveTo(x0 - 50 * s, backTop + 10 * s, x0, backTop);
  g.lineTo(x1, backTop);
  g.quadraticCurveTo(x1 + 50 * s, backTop + 10 * s, x1 + 40 * s, seatY);
  g.stroke();
  // seat cushion
  g.fillStyle = linear(g, 0, seatY - 10 * s, 0, seatY + 40 * s, [[0, lighten(VELVET, 0.2)], [1, darken(VELVET, 0.5)]]);
  roundRect(g, x0 - 50 * s, seatY - 10 * s, w + 100 * s, 46 * s, 14 * s);
  g.fill();
  g.fillStyle = css('#0a0204');
  g.fillRect(x0 - 46 * s, seatY + 34 * s, w + 92 * s, y - seatY - 30 * s);
  // little round table in front of the booth
  const tx = x + w * 0.1, ty = y - 60 * s;
  g.fillStyle = css('#000', 0.5);
  g.beginPath();
  g.ellipse(tx, y + 10 * s, 90 * s, 12 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, tx - 8 * s, 0, tx + 8 * s, 0, [[0, GOLD[3]], [0.5, GOLD[1]], [1, GOLD[0]]]);
  g.fillRect(tx - 5 * s, ty, 10 * s, y - ty);
  g.fillStyle = linear(g, 0, ty - 10 * s, 0, ty + 6 * s, [[0, '#2a2a30'], [1, '#050506']]);
  g.beginPath();
  g.ellipse(tx, ty, 80 * s, 16 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css(GOLD[2]);
  g.lineWidth = 2 * s;
  g.stroke();
  // martini, candle jar
  const mx = tx + 34 * s;
  g.strokeStyle = css('#ffffff', 0.5);
  g.lineWidth = 1.4 * s;
  g.beginPath();
  g.moveTo(mx, ty - 2 * s);
  g.lineTo(mx, ty - 26 * s);
  g.stroke();
  g.fillStyle = css('#e8f0d8', 0.45);
  g.beginPath();
  g.moveTo(mx - 20 * s, ty - 50 * s);
  g.lineTo(mx + 20 * s, ty - 50 * s);
  g.lineTo(mx, ty - 26 * s);
  g.fill();
  g.fillStyle = css('#4a8a2a');
  g.beginPath();
  g.arc(mx - 4 * s, ty - 38 * s, 4 * s, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#ff9a40', 0.35);
  roundRect(g, tx - 30 * s, ty - 26 * s, 20 * s, 24 * s, 4 * s);
  g.fill();
  st.candle = { x: tx - 20 * s, y: ty - 12 * s };
  st.boothSeat = { x0, x1, seatY };
}

function drawCouple(g, env, st) {
  const { s, t } = env;
  const b = st.boothSeat;
  if (!b) return;
  const u = s;
  const c = st.couple;
  // she sits left, he sits right with a cigar; both slightly turned to each other
  const people = [
    { x: b.x0 + (b.x1 - b.x0) * 0.28, dir: 1, body: '#1a1a2a', skin: '#e0b090', hair: '#6a2a14', long: true, dress: '#b81a3a' },
    { x: b.x0 + (b.x1 - b.x0) * 0.68, dir: -1, body: '#1a1a1a', skin: '#c08a64', hair: '#2a1a10', long: false },
  ];
  for (let i = 0; i < 2; i++) {
    const p = people[i];
    const bob = Math.sin(t * 0.9 + i * 2 + c.ph) * 1.5 * u;
    const seat = b.seatY;
    const shY = seat - 86 * u + bob;
    const hx = p.x + p.dir * 4 * u, hy = shY - 30 * u;
    const body = env.nc(p.dress || p.body);
    // torso
    g.fillStyle = linear(g, p.x - 30 * u, 0, p.x + 30 * u, 0, [[0, lighten(body, 0.1)], [1, darken(body, 0.3)]]);
    g.beginPath();
    g.moveTo(p.x - 30 * u, shY + 8 * u);
    g.quadraticCurveTo(p.x, shY - 6 * u, p.x + 30 * u, shY + 8 * u);
    g.lineTo(p.x + 26 * u, seat + 10 * u);
    g.lineTo(p.x - 26 * u, seat + 10 * u);
    g.closePath();
    g.fill();
    if (!p.long) {
      // jacket lapels + shirt
      g.fillStyle = css(env.nc('#e8e4dc'));
      g.beginPath();
      g.moveTo(p.x - 8 * u, shY + 2 * u);
      g.lineTo(p.x + 8 * u, shY + 2 * u);
      g.lineTo(p.x, shY + 40 * u);
      g.fill();
    }
    // head
    const skin = env.nc(p.skin);
    g.fillStyle = css(skin);
    g.fillRect(p.x - 6 * u, hy + 14 * u, 12 * u, 16 * u);
    g.beginPath();
    g.ellipse(hx, hy, 15 * u, 18 * u, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = css(env.nc(p.hair));
    g.beginPath();
    g.ellipse(hx - p.dir * 2 * u, hy - 6 * u, 16 * u, 14 * u, 0, Math.PI * 0.95, Math.PI * 2.05);
    g.fill();
    if (p.long) {
      g.beginPath();
      g.ellipse(hx - p.dir * 9 * u, hy + 10 * u, 10 * u, 22 * u, p.dir * 0.2, 0, Math.PI * 2);
      g.fill();
      // earring glint
      glow(g, hx + p.dir * 10 * u, hy + 8 * u, 5 * u, '#fff4d0', 0.6 + 0.4 * Math.sin(t * 3), true);
    }
    // warm side light from the candle
    g.fillStyle = css(env.nc('#ffb060'), 0.18);
    g.beginPath();
    g.ellipse(hx + p.dir * 6 * u, hy + 2 * u, 8 * u, 14 * u, 0, 0, Math.PI * 2);
    g.fill();
    // arm: she holds a glass, he the cigar
    const raise = i === 1 ? c.puff : 0.3 + 0.3 * Math.sin(t * 0.4 + 1);
    const handX = p.x + p.dir * 24 * u, handY = shY + 50 * u - raise * 34 * u;
    g.strokeStyle = css(darken(body, 0.15));
    g.lineWidth = 10 * u;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(p.x + p.dir * 20 * u, shY + 12 * u);
    g.lineTo(p.x + p.dir * 26 * u, shY + 56 * u);
    g.lineTo(handX, handY);
    g.stroke();
    g.fillStyle = css(skin);
    g.beginPath();
    g.arc(handX, handY, 5 * u, 0, Math.PI * 2);
    g.fill();
    if (i === 1) {
      g.strokeStyle = css(env.nc('#5a3a1a'));
      g.lineWidth = 4 * u;
      g.beginPath();
      g.moveTo(handX, handY);
      g.lineTo(handX - 14 * u, handY - 4 * u);
      g.stroke();
      const ex = handX - 15 * u, ey = handY - 4 * u;
      glow(g, ex, ey, 6 * u, '#ff6a20', 0.6 + c.puff * 0.4, true);
      st.cigar = { x: ex, y: ey };
    } else {
      g.fillStyle = css('#ffffff', 0.35);
      g.beginPath();
      g.moveTo(handX - 9 * u, handY - 18 * u);
      g.lineTo(handX + 9 * u, handY - 18 * u);
      g.lineTo(handX, handY - 4 * u);
      g.fill();
      g.fillStyle = css(env.nc('#e8506a'), 0.7);
      g.beginPath();
      g.moveTo(handX - 7 * u, handY - 16 * u);
      g.lineTo(handX + 7 * u, handY - 16 * u);
      g.lineTo(handX, handY - 7 * u);
      g.fill();
    }
  }
}

function drawSideTable(g, x, y, s) {
  // slim brass table with a pleated-shade lamp
  g.fillStyle = css('#000', 0.45);
  g.beginPath();
  g.ellipse(x, y + 4 * s, 50 * s, 8 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, x - 4 * s, 0, x + 4 * s, 0, [[0, GOLD[3]], [0.5, GOLD[1]], [1, GOLD[0]]]);
  g.fillRect(x - 3 * s, y - 70 * s, 6 * s, 70 * s);
  g.fillStyle = linear(g, 0, y - 76 * s, 0, y - 66 * s, [[0, '#3a3a3a'], [1, '#0a0a0a']]);
  g.beginPath();
  g.ellipse(x, y - 70 * s, 44 * s, 9 * s, 0, 0, Math.PI * 2);
  g.fill();
  // lamp base
  g.fillStyle = radial(g, x - 6 * s, y - 92 * s, 0, 22 * s, [[0, '#5a8a7a'], [1, '#1a3a30']]);
  g.beginPath();
  g.ellipse(x, y - 90 * s, 15 * s, 18 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css(GOLD[2]);
  g.fillRect(x - 2 * s, y - 112 * s, 4 * s, 10 * s);
  // shade
  g.fillStyle = linear(g, 0, y - 150 * s, 0, y - 108 * s, [[0, '#ffe0a0'], [1, '#ffb050']]);
  g.beginPath();
  g.moveTo(x - 20 * s, y - 148 * s);
  g.lineTo(x + 20 * s, y - 148 * s);
  g.lineTo(x + 34 * s, y - 110 * s);
  g.lineTo(x - 34 * s, y - 110 * s);
  g.closePath();
  g.fill();
  g.strokeStyle = css('#c87a30', 0.4);
  g.lineWidth = 1 * s;
  for (let k = -6; k <= 6; k++) {
    g.beginPath();
    g.moveTo(x + k * 3.2 * s, y - 148 * s);
    g.lineTo(x + k * 5.5 * s, y - 110 * s);
    g.stroke();
  }
}

function drawFern(g, x, footY, size, rng) {
  // tall kentia palm in a brass urn
  g.fillStyle = css('#000', 0.4);
  g.beginPath();
  g.ellipse(x, footY + 4 * size / 110, size * 0.5, size * 0.08, 0, 0, Math.PI * 2);
  g.fill();
  const potTop = footY - size * 0.6;
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + rng.range(-1.2, 1.2);
    const len = size * rng.range(1.2, 1.9);
    const ex = x + Math.cos(a) * len * 0.8, ey = potTop + Math.sin(a) * len * 0.9 + len * 0.3;
    const mx = x + Math.cos(a) * len * 0.35, my = potTop - len * 0.55;
    g.strokeStyle = css('#1a3a1a');
    g.lineWidth = size * 0.015;
    g.beginPath();
    g.moveTo(x, potTop);
    g.quadraticCurveTo(mx, my, ex, ey);
    g.stroke();
    for (let k = 2; k < 18; k++) {
      const t = k / 18, it = 1 - t;
      const px = it * it * x + 2 * it * t * mx + t * t * ex, py = it * it * potTop + 2 * it * t * my + t * t * ey;
      const ll = size * 0.22 * Math.sin(Math.PI * t);
      g.strokeStyle = css(mix('#1a4a24', '#4a8a3a', rng() * 0.6));
      g.lineWidth = size * 0.02;
      for (const sd of [-1, 1]) {
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + sd * ll * 0.5, py + ll * 0.8);
        g.stroke();
      }
    }
  }
  g.fillStyle = linear(g, x - size * 0.3, 0, x + size * 0.3, 0, [[0, GOLD[0]], [0.4, GOLD[1]], [1, GOLD[3]]]);
  g.beginPath();
  g.moveTo(x - size * 0.3, potTop);
  g.lineTo(x + size * 0.3, potTop);
  g.lineTo(x + size * 0.2, footY);
  g.lineTo(x - size * 0.2, footY);
  g.closePath();
  g.fill();
}
