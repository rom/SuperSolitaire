// Office break room on a weekday afternoon.
// back  = city view through the window (sky, office towers), clouds;
// mid   = drifting clouds, a window cleaner's gondola;
// front = suspended ceiling with troffers, painted walls, window with
//         blinds, vending machine, water cooler, fridge covered in notes,
//         kitchenette counter with coffee machine and microwave, notice
//         board, clock, linoleum floor, the break table with doughnuts;
// top   = fluorescent light (one flickering), vending machine glow,
//         coffee steam, water-cooler bubbles, clock hands, dust in the light.

import {
  css, mix, lighten, darken, linear, radial, glow, glowEllipse, roundRect, plaster, drawBlinds, drawClockFace,
  drawClockHands, drawPottedPlant, makeEmitter, updateEmitter, drawEmitter, makeSprite, drawSprite, drawCloud,
  makeRng, floorQuads, fillQuad,
} from './kit.js';

const WALL = '#c8d0c4';

export default {
  id: 'breakroom',
  name: { en: 'Break Room', sv: 'Fikarummet' },
  mood: 'day',
  vignette: 0.45,

  setup(env) {
    const { W, H, s, rng, dpr } = env;
    const portrait = H > W;
    const st = { portrait };
    st.ceil = H * (portrait ? 0.1 : 0.13);
    st.floorY = H * (portrait ? 0.66 : 0.74);
    st.vy = H * 0.42;
    st.counterTop = st.floorY - 150 * s;
    // left column: water cooler + vending machine
    st.cooler = { x: Math.max(50 * s, W * 0.025), w: 70 * s };
    st.vend = { x: st.cooler.x + 60 * s, w: 200 * s, h: 430 * s };
    // right column: fridge, counter with coffee machine
    st.fridge = { w: 170 * s, h: 420 * s };
    st.fridge.x = W - st.fridge.w - Math.max(14 * s, W * 0.01);
    st.coffee = { x: st.fridge.x - 90 * s };
    // window in the middle of the back wall
    const ww = Math.min(W * (portrait ? 0.5 : 0.34), 640 * s);
    st.win = { x: W * (portrait ? 0.3 : 0.42) - ww / 2, w: ww, y: st.ceil + 40 * s, h: st.counterTop - 60 * s - st.ceil - 40 * s };
    // fluorescent troffers in perspective (filled in during bake)
    st.panels = [];
    st.flick = { on: 1, t: 0, idx: 0 };
    st.clock = { x: W - Math.max(110 * s, W * 0.07), y: st.ceil + 70 * s, r: 34 * s };
    st.steam = makeEmitter(0, 0, { rate: 6, rise: 22 * s, spread: 4 * s, grow: 7 * s, life: [1.5, 3], r: [3 * s, 6 * s], max: 40, wob: 8 * s });
    st.bubbles = [];
    st.glug = rng.range(2, 5);
    st.clouds = [];
    for (let i = 0; i < 3; i++) {
      const w = rng.range(160, 280) * s, h = w * 0.3;
      const crng = makeRng(env.seed * 7 + i * 31);
      st.clouds.push({
        spr: makeSprite(w * 1.3, h * 1.8, w * 0.65, h * 1.5, dpr, (g) => drawCloud(g, 0, 0, w, h, crng, { light: env.nc('#ffffff'), mid: env.nc('#eef2f8'), shade: env.nc('#c0cad8'), lightDir: -1 })),
        x: st.win.x + rng() * st.win.w, y: st.win.y + rng.range(0.15, 0.4) * st.win.h, v: rng.range(4, 9) * s,
      });
    }
    st.motes = [];
    for (let i = 0; i < Math.round(40 * env.pm); i++) st.motes.push({ u: rng(), v: rng(), ph: rng() * 6, r: rng.range(0.8, 1.8) * s });
    st.rng = rng;
    return st;
  },

  bake(g, env, st) {
    const { W, H, s } = env;
    const rng = makeRng(env.seed * 131 + 9);
    const { win } = st;
    g.fillStyle = linear(g, 0, win.y, 0, win.y + win.h, [[0, '#5a9ae0'], [1, '#c8e0f4']]);
    g.fillRect(0, 0, W, H);
    // office towers across the street
    let x = win.x - 30 * s;
    while (x < win.x + win.w + 30 * s) {
      const bw = rng.range(80, 160) * s, top = win.y + win.h * rng.range(0.15, 0.5);
      const c = rng.pick(['#8a9aaa', '#a8b4c0', '#6a7a8a', '#b8a898']);
      g.fillStyle = linear(g, x, 0, x + bw, 0, [[0, lighten(c, 0.15)], [1, darken(c, 0.15)]]);
      g.fillRect(x, top, bw, H);
      // glass curtain wall grid with sky reflections
      for (let wy = top + 8 * s; wy < win.y + win.h; wy += 16 * s) {
        for (let wx = x + 6 * s; wx < x + bw - 8 * s; wx += 14 * s) {
          g.fillStyle = css(rng() < 0.7 ? '#4a6a8a' : '#d8e8f8', rng.range(0.4, 0.8));
          g.fillRect(wx, wy, 10 * s, 11 * s);
        }
      }
      g.fillStyle = css('#ffffff', 0.2);
      g.fillRect(x, top, bw, 3 * s);
      x += bw + rng.range(10, 40) * s;
    }
    env.grade(g);
  },

  bakeFront(g, env, st) {
    const { W, H, s, rng } = env;
    const { ceil, floorY, win } = st;
    // ----- suspended ceiling grid in perspective
    g.fillStyle = linear(g, 0, 0, 0, ceil, [[0, '#c8c8c0'], [1, '#e4e4dc']]);
    g.fillRect(0, 0, W, ceil);
    const ey = H * 0.42, cx = W / 2;
    // rows: z from near (top of screen) to far (ceil line)
    const f = (ey - ceil) * 10;
    const rowZ = [];
    for (let z = 10; ; z /= 1.18) {
      const y = ey - f / z;
      if (y < -50 * s) break;
      rowZ.push(z);
    }
    g.strokeStyle = css('#9a9a92');
    g.lineWidth = Math.max(1, 2 * s);
    for (const z of rowZ) {
      const y = ey - f / z;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }
    const tile = 120 * s;
    for (let i = -40; i <= 40; i++) {
      const X = i * tile;
      g.beginPath();
      g.moveTo(cx + X, ceil);
      const zt = f / (ey + 50 * s);
      g.lineTo(cx + (X * 10) / zt, -50 * s);
      g.stroke();
    }
    // speckled acoustic tiles
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = css('#8a8a80', 0.25);
      g.fillRect(rng() * W, rng() * ceil, 1.2 * s, 1.2 * s);
    }
    // troffer panels: unlit diffusers baked, light drawn on top
    st.panels = [];
    const zs = rowZ.filter((_, k) => k % 3 === 1);
    for (const z of zs) {
      const y0 = ey - f / z, y1 = ey - f / (z / 1.18);
      for (const i of [-5, -2, 1, 4]) {
        const Xa = i * tile + tile * 0.1, Xb = i * tile + tile * 0.9;
        const k0 = 10 / z, k1 = 10 / (z / 1.18);
        const q = [[cx + Xa * k0, y0], [cx + Xb * k0, y0], [cx + Xb * k1, y1], [cx + Xa * k1, y1]];
        if (Math.max(q[1][0], q[2][0]) < -20 || Math.min(q[0][0], q[3][0]) > W + 20) continue;
        g.fillStyle = css('#d8dcd8');
        fillQuad(g, q);
        g.strokeStyle = css('#a8a8a0');
        g.stroke();
        st.panels.push(q);
      }
    }
    st.flick.idx = Math.min(st.panels.length - 1, 1);
    // ----- walls
    g.fillStyle = linear(g, 0, ceil, 0, floorY, [[0, lighten(WALL, 0.1)], [1, darken(WALL, 0.08)]]);
    g.fillRect(0, ceil, W, floorY - ceil);
    plaster(g, 0, ceil, W, floorY - ceil, rng, s, '#ffffff', '#5a6a5a', 0.05, 50);
    // accent stripe
    g.fillStyle = css('#3a7a8a');
    g.fillRect(0, st.counterTop - 120 * s, W, 10 * s);
    g.fillStyle = css('#f4a040');
    g.fillRect(0, st.counterTop - 106 * s, W, 4 * s);
    // ----- window with blinds
    const fw = 10 * s;
    g.fillStyle = css('#e8e8e4');
    g.fillRect(win.x - fw, win.y - fw, win.w + fw * 2, win.h + fw * 2);
    g.clearRect(win.x, win.y, win.w, win.h);
    g.fillStyle = css('#ffffff', 0.05);
    g.fillRect(win.x, win.y, win.w, win.h);
    g.fillStyle = css('#e8e8e4');
    g.fillRect(win.x + win.w / 2 - 3 * s, win.y, 6 * s, win.h);
    // blinds: left half pulled up a bit, slats tilted open
    drawBlinds(g, win.x, win.y, win.w / 2 - 3 * s, win.h * 0.55, s, '#ecece4', 0.55, 13);
    drawBlinds(g, win.x + win.w / 2 + 3 * s, win.y, win.w / 2 - 3 * s, win.h * 0.82, s, '#ecece4', 0.5, 13);
    g.fillStyle = linear(g, 0, win.y - 14 * s, 0, win.y + 4 * s, [[0, '#f4f4f0'], [1, '#b8b8b0']]);
    g.fillRect(win.x - 6 * s, win.y - 14 * s, win.w + 12 * s, 16 * s);
    g.fillStyle = css('#d8d8d0');
    g.fillRect(win.x - 16 * s, win.y + win.h + fw - 2 * s, win.w + 32 * s, 10 * s);
    // a cactus and a mug on the sill
    drawPottedPlant(g, win.x + 60 * s, win.y + win.h, 50 * s, rng, { pot: '#e0703a', leaves: 7, dark: '#2a5a2a', mid: '#4a8a3a', light: '#8ac860' });
    // ----- floor: linoleum checker in perspective
    g.save();
    g.beginPath();
    g.rect(0, floorY, W, H - floorY);
    g.clip();
    floorQuads(W, H, W / 2, st.vy, floorY, 60 * s, (q, c, r) => {
      g.fillStyle = (c + r) % 2 ? '#d8d4c8' : '#a8b4b0';
      fillQuad(g, q);
    });
    g.fillStyle = linear(g, 0, floorY, 0, H, [[0, '#000000', 0.25], [0.4, '#000000', 0], [1, '#ffffff', 0.08]]);
    g.fillRect(0, floorY, W, H - floorY);
    // reflections of the window and the ceiling lights on the shiny floor
    glowEllipse(g, W / 2, floorY + 50 * s, win.w * 0.5, 40 * s, '#ffffff', 0.18);
    g.restore();
    g.fillStyle = css('#4a5a5a');
    g.fillRect(0, floorY - 12 * s, W, 14 * s);
    // ----- kitchenette counter on the right (under the clock)
    drawCounter(g, env, st);
    // ----- fridge
    drawFridge(g, env, st);
    // ----- notice board on the left wall above the cooler
    drawNoticeBoard(g, env, st);
    // ----- water cooler + vending machine
    drawCooler(g, env, st);
    drawVending(g, env, st);
    // ----- clock
    drawClockFace(g, st.clock.x, st.clock.y, st.clock.r, s, { numbers: true, rimLight: '#f0f0f0', rimDark: '#3a3a3a' });
    // ----- break table in the foreground with a box of doughnuts
    drawBreakTable(g, env, st);
    // tall rubber plant in the bottom-left corner
    drawPottedPlant(g, Math.max(70 * s, W * 0.04), H - 90 * s, 170 * s, rng, { pot: '#3a3a3a', leaves: 18, dark: '#1a3a1a', mid: '#2a6a2a', light: '#6aa84a' });
    env.grade(g);
  },

  update(dt, env, st) {
    const { W, s, t, rng } = env;
    for (const c of st.clouds) {
      c.x += c.v * dt;
      if (c.x - c.spr.w > st.win.x + st.win.w) c.x = st.win.x - c.spr.w * 0.6;
    }
    // the broken tube: mostly on, sometimes stutters
    const fl = st.flick;
    fl.t -= dt;
    if (fl.t <= 0) {
      if (fl.on === 1 && rng() < 0.35) { fl.on = 0; fl.t = rng.range(0.04, 0.12); }
      else if (fl.on === 0) { fl.on = 1; fl.t = rng() < 0.5 ? rng.range(0.05, 0.2) : rng.range(1.5, 5); }
      else fl.t = rng.range(0.5, 3);
    }
    // coffee steam
    if (st.cup) {
      st.steam.x = st.cup.x;
      st.steam.y = st.cup.y;
    }
    updateEmitter(st.steam, dt, rng, t);
    // water cooler glugs
    st.glug -= dt;
    if (st.glug <= 0 && st.bottle) {
      st.glug = rng.range(4, 9);
      const n = rng.int(5, 10);
      for (let i = 0; i < n; i++) st.bubbles.push({ x: st.bottle.x + rng.range(-6, 6) * s, y: st.bottle.y1 + i * 10 * s, r: rng.range(2, 6) * s, v: rng.range(60, 110) * s, ph: rng() * 6 });
    }
    for (let i = st.bubbles.length - 1; i >= 0; i--) {
      const b = st.bubbles[i];
      b.y -= b.v * dt;
      b.x += Math.sin(t * 8 + b.ph) * 10 * s * dt;
      if (b.y < st.bottle.y0 + 10 * s) st.bubbles.splice(i, 1);
    }
    W;
  },

  drawMid(g, env, st) {
    const { win } = st;
    g.save();
    g.beginPath();
    g.rect(win.x, win.y, win.w, win.h);
    g.clip();
    for (const c of st.clouds) drawSprite(g, c.spr, c.x, c.y);
    g.restore();
    env.s;
  },

  drawTop(g, env, st) {
    const { W, H, s, t } = env;
    // ----- fluorescent panels
    for (let i = 0; i < st.panels.length; i++) {
      const q = st.panels[i];
      const on = i === st.flick.idx ? st.flick.on : 1;
      if (!on) continue;
      g.fillStyle = css(env.nc('#f8fcff'));
      g.beginPath();
      g.moveTo(q[0][0], q[0][1]);
      g.lineTo(q[1][0], q[1][1]);
      g.lineTo(q[2][0], q[2][1]);
      g.lineTo(q[3][0], q[3][1]);
      g.closePath();
      g.fill();
      const mx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, my = (q[0][1] + q[2][1]) / 2;
      const w = Math.abs(q[1][0] - q[0][0]);
      glowEllipse(g, mx, my, w * 0.9, w * 0.35, '#e8f4ff', 0.35);
    }
    if (st.flick.on && st.panels.length) glow(g, W / 2, st.ceil * 0.5, W * 0.4, '#e8f4ff', 0.05);
    // ----- vending machine glow
    const v = st.vend;
    if (v.drawn) {
      const pulse = 0.92 + 0.08 * Math.sin(t * 1.3);
      glowEllipse(g, v.x + v.w * 0.4, v.top + v.h * 0.45, v.w * 0.9, v.h * 0.6, '#a8e0ff', 0.16 * pulse);
      glowEllipse(g, v.x + v.w * 0.5, st.floorY + 40 * s, v.w * 0.9, 30 * s, '#a8e0ff', 0.25 * pulse);
      // the selection display blinking
      g.fillStyle = css('#40ff80', Math.sin(t * 3) > 0 ? 0.95 : 0.5);
      g.font = `700 ${Math.min(12 * s, v.disp.w / 5)}px "Courier New", monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(Math.sin(t * 0.5) > 0 ? 'B4 1.50' : 'INSERT', v.disp.x, v.disp.y);
    }
    // ----- water cooler bubbles
    if (st.bottle) {
      g.save();
      g.beginPath();
      g.rect(st.bottle.x - 30 * s, st.bottle.y0, 60 * s, st.bottle.y1 - st.bottle.y0);
      g.clip();
      for (const b of st.bubbles) {
        g.strokeStyle = css('#ffffff', 0.8);
        g.lineWidth = 1.2 * s;
        g.beginPath();
        g.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = css('#ffffff', 0.25);
        g.fill();
      }
      g.restore();
    }
    // ----- steam from the fresh coffee
    drawEmitter(g, st.steam, env.nc('#ffffff'), 0.35);
    if (st.machine) {
      // coffee machine "ready" LED
      glow(g, st.machine.x, st.machine.y, 6 * s, '#40ff60', 0.6 + 0.4 * Math.sin(t * 2), true);
    }
    // ----- clock hands with the real time
    const now = new Date();
    const secs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;
    drawClockHands(g, st.clock.x, st.clock.y, st.clock.r, s, secs, env.nc('#1a1a1a'), env.nc('#d82a2a'));
    // ----- sunbeams with dust from the window
    if (env.quality > 0 && !env.night) {
      const { win } = st;
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = linear(g, 0, win.y, 0, H, [[0, '#fff8e0', 0.07], [1, '#fff8e0', 0]]);
      g.beginPath();
      g.moveTo(win.x + win.w * 0.5, win.y + win.h * 0.6);
      g.lineTo(win.x + win.w, win.y + win.h * 0.6);
      g.lineTo(win.x + win.w + 300 * s, H);
      g.lineTo(win.x + win.w * 0.5 + 200 * s, H);
      g.closePath();
      g.fill();
      for (const m of st.motes) {
        const vv = (m.v + t * 0.008) % 1;
        const x = win.x + win.w * (0.5 + m.u * 0.5) + vv * 250 * s + Math.sin(t * 0.4 + m.ph) * 6 * s;
        const y = win.y + win.h * 0.6 + vv * (H - win.y - win.h * 0.6);
        g.fillStyle = css('#fff8e0', 0.4 * (0.5 + 0.5 * Math.sin(t + m.ph)));
        g.fillRect(x, y, m.r, m.r);
      }
      g.restore();
    }
  },
};

// ---------------------------------------------------------------------------

function drawVending(g, env, st) {
  const { s, rng, W } = env;
  const v = st.vend;
  const foot = st.floorY + 20 * s;
  v.top = foot - v.h;
  if (v.x + v.w > W * 0.6) return;
  v.drawn = true;
  const { x, w, h, top } = v;
  g.fillStyle = css('#000', 0.35);
  g.beginPath();
  g.ellipse(x + w / 2, foot, w * 0.6, 10 * s, 0, 0, Math.PI * 2);
  g.fill();
  // cabinet
  g.fillStyle = linear(g, x, 0, x + w, 0, [[0, '#8a1a1a'], [0.5, '#c82a2a'], [1, '#6a1010']]);
  roundRect(g, x, top, w, h, 8 * s);
  g.fill();
  g.fillStyle = css('#ffffff');
  g.font = `900 italic ${22 * s}px "Arial Black", Impact, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('SNACKS', x + w * 0.38, top + 24 * s);
  // glass front with shelves of snacks
  const gx = x + 12 * s, gy = top + 44 * s, gw = w * 0.68, gh = h * 0.68;
  g.fillStyle = linear(g, 0, gy, 0, gy + gh, [[0, '#d8f0ff'], [1, '#90b8d8']]);
  g.fillRect(gx, gy, gw, gh);
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const ry = gy + (r + 1) * gh / rows;
    const cols = 4;
    for (let c = 0; c < cols; c++) {
      const cx = gx + (c + 0.5) * gw / cols;
      const col = rng.pick(['#e8302a', '#f0c020', '#2a6ad8', '#3aa84a', '#8a3ac8', '#f07a20', '#1a1a1a', '#e85aa0']);
      const pw = gw / cols * 0.7, ph = gh / rows * 0.62;
      for (let d = 2; d >= 0; d--) {
        // packets one behind another
        g.fillStyle = css(darken(col, d * 0.25));
        roundRect(g, cx - pw / 2 + d * 2 * s, ry - ph - 6 * s - d * 2 * s, pw, ph, 3 * s);
        g.fill();
      }
      g.fillStyle = css('#ffffff', 0.7);
      g.fillRect(cx - pw * 0.3, ry - ph * 0.7 - 6 * s, pw * 0.6, ph * 0.18);
      // spiral coil
      g.strokeStyle = css('#e0e0e0');
      g.lineWidth = 1.2 * s;
      g.beginPath();
      for (let k = 0; k < 5; k++) g.ellipse(cx - pw * 0.4 + k * pw * 0.2, ry - 4 * s, pw * 0.1, 3 * s, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = css('#808890');
    g.fillRect(gx, ry - 3 * s, gw, 3 * s);
  }
  // glass sheen
  g.fillStyle = css('#ffffff', 0.18);
  g.beginPath();
  g.moveTo(gx, gy);
  g.lineTo(gx + gw * 0.35, gy);
  g.lineTo(gx, gy + gh * 0.6);
  g.fill();
  // control panel
  const px = gx + gw + 8 * s, pw = w - gw - 32 * s;
  g.fillStyle = css('#1a1a1a');
  g.fillRect(px, gy, pw, gh * 0.5);
  g.fillStyle = css('#0a2a10');
  g.fillRect(px + 4 * s, gy + 8 * s, pw - 8 * s, 22 * s);
  v.disp = { x: px + pw / 2, y: gy + 19 * s, w: pw - 8 * s };
  for (let k = 0; k < 12; k++) {
    g.fillStyle = css('#c8c8c8');
    g.fillRect(px + 6 * s + (k % 3) * (pw - 12 * s) / 3, gy + 40 * s + ((k / 3) | 0) * 16 * s, (pw - 12 * s) / 3 - 4 * s, 11 * s);
  }
  g.fillStyle = css('#3a3a3a');
  g.fillRect(px + pw * 0.3, gy + gh * 0.56, pw * 0.4, 30 * s);
  g.fillStyle = css('#000');
  g.fillRect(px + pw * 0.45, gy + gh * 0.58, pw * 0.1, 20 * s);
  // pickup flap
  g.fillStyle = css('#1a1a1a');
  g.fillRect(gx + 10 * s, top + h - 70 * s, gw - 20 * s, 40 * s);
  g.fillStyle = css('#3a3a3a');
  g.fillRect(gx + 14 * s, top + h - 66 * s, gw - 28 * s, 16 * s);
  // kick plate
  g.fillStyle = css('#2a0808');
  g.fillRect(x, top + h - 20 * s, w, 20 * s);
}

function drawCooler(g, env, st) {
  const { s } = env;
  const c = st.cooler;
  const foot = st.floorY + 30 * s;
  const cx = c.x;
  const cabTop = foot - 190 * s;
  g.fillStyle = css('#000', 0.3);
  g.beginPath();
  g.ellipse(cx, foot, 46 * s, 8 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, cx - 32 * s, 0, cx + 32 * s, 0, [[0, '#d8d8d4'], [0.4, '#ffffff'], [1, '#a8a8a4']]);
  roundRect(g, cx - 32 * s, cabTop, 64 * s, foot - cabTop, 6 * s);
  g.fill();
  // taps
  g.fillStyle = css('#2a5ad8');
  g.fillRect(cx - 18 * s, cabTop + 40 * s, 10 * s, 14 * s);
  g.fillStyle = css('#d82a2a');
  g.fillRect(cx + 8 * s, cabTop + 40 * s, 10 * s, 14 * s);
  g.fillStyle = css('#3a3a3a');
  g.fillRect(cx - 24 * s, cabTop + 80 * s, 48 * s, 6 * s);
  // bottle
  const by0 = cabTop - 150 * s, by1 = cabTop - 14 * s;
  g.fillStyle = linear(g, cx - 34 * s, 0, cx + 34 * s, 0, [[0, '#4a8ad8', 0.75], [0.35, '#b8e0ff', 0.6], [1, '#2a5aa8', 0.8]]);
  roundRect(g, cx - 34 * s, by0, 68 * s, by1 - by0, 16 * s);
  g.fill();
  g.fillStyle = css('#2a6ac8', 0.7);
  g.fillRect(cx - 10 * s, by1 - 4 * s, 20 * s, 18 * s);
  g.strokeStyle = css('#ffffff', 0.35);
  g.lineWidth = 1.5 * s;
  for (const k of [0.3, 0.6]) {
    g.beginPath();
    g.moveTo(cx - 34 * s, by0 + (by1 - by0) * k);
    g.lineTo(cx + 34 * s, by0 + (by1 - by0) * k);
    g.stroke();
  }
  // air pocket at the top (bottle is upside down)
  g.fillStyle = css('#e8f4ff', 0.45);
  roundRect(g, cx - 32 * s, by0 + 2 * s, 64 * s, 26 * s, 14 * s);
  g.fill();
  g.fillStyle = css('#ffffff', 0.5);
  g.fillRect(cx - 24 * s, by0 + 20 * s, 5 * s, by1 - by0 - 40 * s);
  st.bottle = { x: cx, y0: by0 + 26 * s, y1: by1 - 6 * s };
  // paper cup dispenser on the side
  g.fillStyle = css('#e8e8e4');
  g.fillRect(cx + 34 * s, cabTop + 10 * s, 12 * s, 70 * s);
  g.fillStyle = css('#ffffff');
  g.beginPath();
  g.moveTo(cx + 34 * s, cabTop + 80 * s);
  g.lineTo(cx + 46 * s, cabTop + 80 * s);
  g.lineTo(cx + 44 * s, cabTop + 92 * s);
  g.lineTo(cx + 36 * s, cabTop + 92 * s);
  g.fill();
}

function drawFridge(g, env, st) {
  const { s, rng } = env;
  const f = st.fridge;
  const foot = st.floorY + 20 * s, top = foot - f.h;
  const { x, w } = f;
  g.fillStyle = css('#000', 0.3);
  g.beginPath();
  g.ellipse(x + w / 2, foot, w * 0.6, 10 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, x, 0, x + w, 0, [[0, '#c8ccd0'], [0.3, '#f4f6f8'], [0.7, '#e0e4e8'], [1, '#9aa0a6']]);
  roundRect(g, x, top, w, f.h, 10 * s);
  g.fill();
  const split = top + f.h * 0.34;
  g.fillStyle = css('#7a8088');
  g.fillRect(x, split, w, 3 * s);
  // handles
  g.fillStyle = linear(g, x + 12 * s, 0, x + 20 * s, 0, [[0, '#ffffff'], [1, '#707880']]);
  g.fillRect(x + 12 * s, split - 70 * s, 7 * s, 60 * s);
  g.fillRect(x + 12 * s, split + 16 * s, 7 * s, 90 * s);
  // notes, magnets, a child's drawing, a takeaway menu
  const notes = [
    ['#fff27a', 'Milk ->\nwho?', -0.08], ['#ff9ac8', 'PIZZA\nFRI!', 0.06], ['#9ae0ff', 'Label\nyour food', -0.04],
    ['#b8ff9a', 'Bday\ncake 3pm', 0.1], ['#fff27a', 'Back in\n5 min', -0.12], ['#ffffff', '', 0.03],
  ];
  const spots = [[0.55, 0.08], [0.35, 0.2], [0.7, 0.24], [0.42, 0.46], [0.72, 0.52], [0.5, 0.7]];
  for (let i = 0; i < notes.length; i++) {
    const [c, txt, rot] = notes[i];
    const nx = x + w * spots[i][0], ny = top + f.h * spots[i][1];
    const nw = i === 5 ? 70 * s : 46 * s, nh = i === 5 ? 56 * s : 44 * s;
    g.save();
    g.translate(nx, ny);
    g.rotate(rot);
    g.fillStyle = css('#000', 0.2);
    g.fillRect(-nw / 2 + 2 * s, 3 * s, nw, nh);
    g.fillStyle = css(c);
    g.fillRect(-nw / 2, 0, nw, nh);
    if (i === 5) {
      // child's drawing: house + sun + stick figure
      g.strokeStyle = css('#d82a2a');
      g.lineWidth = 1.5 * s;
      g.strokeRect(-20 * s, 24 * s, 22 * s, 20 * s);
      g.beginPath();
      g.moveTo(-22 * s, 24 * s);
      g.lineTo(-9 * s, 12 * s);
      g.lineTo(4 * s, 24 * s);
      g.stroke();
      g.fillStyle = css('#f0c020');
      g.beginPath();
      g.arc(20 * s, 12 * s, 6 * s, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = css('#2a6ad8');
      g.beginPath();
      g.arc(18 * s, 28 * s, 3 * s, 0, Math.PI * 2);
      g.moveTo(18 * s, 31 * s);
      g.lineTo(18 * s, 42 * s);
      g.moveTo(12 * s, 35 * s);
      g.lineTo(24 * s, 35 * s);
      g.stroke();
      g.fillStyle = css('#3aa84a');
      g.fillRect(-nw / 2, nh - 6 * s, nw, 6 * s);
    } else {
      g.fillStyle = css('#2a2a4a', 0.85);
      g.font = `${9.5 * s}px "Segoe Print", "Comic Sans MS", cursive`;
      g.textAlign = 'center';
      g.textBaseline = 'top';
      const lines = txt.split('\n');
      lines.forEach((ln, k) => g.fillText(ln, 0, 8 * s + k * 13 * s));
    }
    // magnet
    g.fillStyle = css(rng.pick(['#d82a2a', '#2a6ad8', '#f0c020', '#3aa84a']));
    g.beginPath();
    g.arc(0, 2 * s, 5 * s, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  // brand plate
  g.fillStyle = css('#8a9098');
  g.fillRect(x + w / 2 - 20 * s, top + 10 * s, 40 * s, 6 * s);
  // something on top: cereal box + paper towels
  g.fillStyle = css('#f0a020');
  g.fillRect(x + 20 * s, top - 70 * s, 40 * s, 70 * s);
  g.fillStyle = css('#d82a2a');
  g.fillRect(x + 24 * s, top - 60 * s, 32 * s, 20 * s);
  g.fillStyle = css('#ffffff');
  g.beginPath();
  g.ellipse(x + 100 * s, top - 4 * s, 24 * s, 6 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(x + 76 * s, top - 64 * s, 48 * s, 60 * s);
  g.fillStyle = css('#d8d8d0');
  g.beginPath();
  g.ellipse(x + 100 * s, top - 64 * s, 24 * s, 6 * s, 0, 0, Math.PI * 2);
  g.fill();
}

function drawCounter(g, env, st) {
  const { W, s, rng } = env;
  const top = st.counterTop;
  const x0 = Math.max(W * 0.58, st.win.x + st.win.w + 50 * s), x1 = st.fridge.x - 4 * s;
  if (x1 - x0 < 120 * s) return;
  // upper cabinets
  const ut = st.ceil + 20 * s, ub = top - 150 * s;
  if (ub - ut > 80 * s) {
    for (let x = x0; x < x1 - 20 * s; x += 120 * s) {
      const w = Math.min(116 * s, x1 - x);
      g.fillStyle = linear(g, 0, ut, 0, ub, [[0, '#f4f2ec'], [1, '#d8d4c8']]);
      g.fillRect(x, ut, w, ub - ut);
      g.strokeStyle = css('#a8a498');
      g.lineWidth = 1.5 * s;
      g.strokeRect(x + 6 * s, ut + 6 * s, w - 12 * s, ub - ut - 12 * s);
      g.fillStyle = css('#8a8a8a');
      g.fillRect(x + w - 20 * s, ub - 40 * s, 4 * s, 26 * s);
    }
    g.fillStyle = css('#000', 0.15);
    g.fillRect(x0, ub, x1 - x0, 14 * s);
  }
  // backsplash tiles
  g.fillStyle = css('#e8f0f0');
  g.fillRect(x0, top - 120 * s, x1 - x0, 120 * s);
  g.strokeStyle = css('#a8b8b8', 0.8);
  g.lineWidth = 1 * s;
  for (let y = top - 120 * s; y < top; y += 20 * s) {
    g.beginPath();
    g.moveTo(x0, y);
    g.lineTo(x1, y);
    g.stroke();
  }
  for (let x = x0; x < x1; x += 40 * s) {
    for (let y = top - 120 * s, r = 0; y < top; y += 20 * s, r++) {
      g.beginPath();
      g.moveTo(x + (r % 2) * 20 * s, y);
      g.lineTo(x + (r % 2) * 20 * s, y + 20 * s);
      g.stroke();
    }
  }
  // base cabinets
  g.fillStyle = linear(g, 0, top, 0, st.floorY, [[0, '#4a6a7a'], [1, '#2a4a5a']]);
  g.fillRect(x0, top, x1 - x0, st.floorY - top);
  for (let x = x0; x < x1 - 20 * s; x += 100 * s) {
    g.strokeStyle = css('#1a3a4a');
    g.lineWidth = 2 * s;
    g.strokeRect(x + 6 * s, top + 22 * s, Math.min(88 * s, x1 - x - 12 * s), st.floorY - top - 34 * s);
    g.fillStyle = css('#c8c8c8');
    g.fillRect(x + 40 * s, top + 34 * s, 20 * s, 4 * s);
  }
  // worktop
  g.fillStyle = linear(g, 0, top - 4 * s, 0, top + 14 * s, [[0, '#f4f4f0'], [1, '#9a9a94']]);
  g.fillRect(x0 - 6 * s, top - 4 * s, x1 - x0 + 10 * s, 16 * s);
  // coffee machine
  const mx = st.coffee.x;
  const mt = top - 150 * s;
  g.fillStyle = linear(g, mx - 46 * s, 0, mx + 46 * s, 0, [[0, '#1a1a1a'], [0.4, '#4a4a4a'], [1, '#0a0a0a']]);
  roundRect(g, mx - 46 * s, mt, 92 * s, 150 * s, 8 * s);
  g.fill();
  g.fillStyle = linear(g, 0, mt, 0, mt + 30 * s, [[0, '#c8c8c8'], [1, '#6a6a6a']]);
  g.fillRect(mx - 46 * s, mt, 92 * s, 26 * s);
  g.fillStyle = css('#0a2a3a');
  g.fillRect(mx - 30 * s, mt + 36 * s, 60 * s, 24 * s);
  g.fillStyle = css('#60d0ff', 0.9);
  g.font = `${10 * s}px monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('READY', mx, mt + 48 * s);
  g.fillStyle = css('#2a2a2a');
  g.fillRect(mx - 34 * s, mt + 70 * s, 68 * s, 64 * s);
  g.fillStyle = css('#8a8a8a');
  g.fillRect(mx - 8 * s, mt + 70 * s, 16 * s, 12 * s);
  // cup under the spout
  g.fillStyle = css('#ffffff');
  g.beginPath();
  g.moveTo(mx - 14 * s, top - 34 * s);
  g.lineTo(mx + 14 * s, top - 34 * s);
  g.lineTo(mx + 11 * s, top - 4 * s);
  g.lineTo(mx - 11 * s, top - 4 * s);
  g.fill();
  g.fillStyle = css('#5a3018');
  g.beginPath();
  g.ellipse(mx, top - 33 * s, 13 * s, 3 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#3a7a8a');
  g.fillRect(mx - 12 * s, top - 26 * s, 24 * s, 6 * s);
  st.cup = { x: mx, y: top - 38 * s };
  st.machine = { x: mx + 30 * s, y: mt + 13 * s };
  // microwave + kettle + mug tree further left
  const wx = mx - 200 * s;
  if (wx - 70 * s > x0) {
    g.fillStyle = linear(g, 0, top - 90 * s, 0, top, [[0, '#e8e8e4'], [1, '#b8b8b0']]);
    roundRect(g, wx - 70 * s, top - 90 * s, 140 * s, 88 * s, 6 * s);
    g.fill();
    g.fillStyle = css('#1a1a1a');
    roundRect(g, wx - 62 * s, top - 82 * s, 92 * s, 72 * s, 4 * s);
    g.fill();
    g.fillStyle = css('#2a3a3a');
    g.fillRect(wx + 36 * s, top - 80 * s, 26 * s, 14 * s);
    g.fillStyle = css('#40ff80', 0.8);
    g.font = `${9 * s}px monospace`;
    g.fillText('12:00', wx + 49 * s, top - 73 * s);
  }
  // mugs
  for (let i = 0; i < 3; i++) {
    const ux = mx + 70 * s + i * 22 * s;
    if (ux > x1 - 10 * s) break;
    g.fillStyle = css(rng.pick(['#d82a2a', '#2a6ad8', '#f0c020', '#ffffff']));
    g.fillRect(ux - 8 * s, top - 22 * s, 16 * s, 20 * s);
  }
}

function drawNoticeBoard(g, env, st) {
  const { s, rng, W } = env;
  const x = st.vend.x + st.vend.w * 0.1, y = st.ceil + 40 * s, w = Math.min(220 * s, W * 0.3), h = 120 * s;
  if (y + h > st.vend.top - 20 * s) return;
  g.fillStyle = css('#000', 0.25);
  g.fillRect(x + 5 * s, y + 6 * s, w, h);
  g.fillStyle = css('#8a6a3a');
  g.fillRect(x - 6 * s, y - 6 * s, w + 12 * s, h + 12 * s);
  g.fillStyle = css('#c8a070');
  g.fillRect(x, y, w, h);
  for (let i = 0; i < 300; i++) {
    g.fillStyle = css('#8a6030', 0.3);
    g.fillRect(x + rng() * w, y + rng() * h, 1.5 * s, 1.5 * s);
  }
  const items = [
    [0.05, 0.08, 0.35, 0.5, '#ffffff', 'SAFETY\nFIRST'],
    [0.45, 0.1, 0.28, 0.35, '#fff27a', 'Yoga\nWed'],
    [0.76, 0.06, 0.2, 0.5, '#ff9ac8', ''],
    [0.1, 0.62, 0.3, 0.32, '#9ae0ff', 'Lost\nkeys?'],
    [0.46, 0.5, 0.4, 0.42, '#ffffff', 'Q3 GOALS'],
  ];
  for (const [ix, iy, iw, ih, c, txt] of items) {
    g.save();
    g.translate(x + ix * w, y + iy * h);
    g.rotate(rng.range(-0.06, 0.06));
    g.fillStyle = css('#000', 0.2);
    g.fillRect(2 * s, 2 * s, iw * w, ih * h);
    g.fillStyle = css(c);
    g.fillRect(0, 0, iw * w, ih * h);
    g.fillStyle = css('#2a2a3a', 0.8);
    g.font = `700 ${9 * s}px Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    txt.split('\n').forEach((ln, k) => g.fillText(ln, iw * w / 2, 6 * s + k * 12 * s));
    if (!txt) {
      for (let k = 0; k < 5; k++) g.fillRect(4 * s, 8 * s + k * 9 * s, iw * w - 8 * s, 2 * s);
    }
    if (txt === 'Q3 GOALS') {
      g.strokeStyle = css('#3aa84a');
      g.lineWidth = 2 * s;
      g.beginPath();
      g.moveTo(8 * s, ih * h - 8 * s);
      g.lineTo(iw * w * 0.4, ih * h * 0.6);
      g.lineTo(iw * w * 0.6, ih * h * 0.75);
      g.lineTo(iw * w - 8 * s, ih * h * 0.35);
      g.stroke();
    }
    g.fillStyle = css(rng.pick(['#d82a2a', '#2a6ad8', '#3aa84a']));
    g.beginPath();
    g.arc(iw * w / 2, 3 * s, 3.5 * s, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
}

function drawBreakTable(g, env, st) {
  const { W, H, s, rng } = env;
  const x = W * 0.5, y = H - 40 * s;
  const w = Math.min(W * 0.7, 900 * s);
  g.fillStyle = linear(g, 0, y - 30 * s, 0, y + 30 * s, [[0, '#f4f2ec'], [1, '#c8c4b8']]);
  g.beginPath();
  g.ellipse(x, y + 40 * s, w / 2, 90 * s, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = css('#8a8a84');
  g.fillRect(x - w / 2, y + 36 * s, w, 8 * s);
  // doughnut box (open)
  const bx = x - 180 * s, by = y - 6 * s;
  g.fillStyle = css('#f0e0c0');
  g.beginPath();
  g.moveTo(bx - 90 * s, by);
  g.lineTo(bx + 90 * s, by);
  g.lineTo(bx + 100 * s, by + 34 * s);
  g.lineTo(bx - 100 * s, by + 34 * s);
  g.fill();
  g.fillStyle = css('#f8f0dc');
  g.beginPath();
  g.moveTo(bx - 90 * s, by);
  g.lineTo(bx + 90 * s, by);
  g.lineTo(bx + 80 * s, by - 60 * s);
  g.lineTo(bx - 80 * s, by - 60 * s);
  g.fill();
  g.fillStyle = css('#e8506a');
  g.font = `900 ${16 * s}px "Arial Black", sans-serif`;
  g.textAlign = 'center';
  g.fillText('DONUTS', bx, by - 26 * s);
  for (let i = 0; i < 5; i++) {
    const dx = bx - 72 * s + i * 36 * s, dy = by + 16 * s;
    g.fillStyle = css('#c8884a');
    g.beginPath();
    g.ellipse(dx, dy, 16 * s, 9 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = css(rng.pick(['#ff8ac0', '#5a2a1a', '#f4ecd8', '#ffd040']));
    g.beginPath();
    g.ellipse(dx, dy - 2 * s, 13 * s, 7 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = css('#c8884a');
    g.beginPath();
    g.ellipse(dx, dy - 2 * s, 4 * s, 2.4 * s, 0, 0, Math.PI * 2);
    g.fill();
    for (let k = 0; k < 6; k++) {
      g.fillStyle = css(rng.pick(['#ff4040', '#40c0ff', '#ffff40', '#40ff80']));
      g.fillRect(dx + rng.range(-10, 10) * s, dy - 2 * s + rng.range(-5, 5) * s, 2 * s, 1 * s);
    }
  }
  // paper cups and a mug
  for (const [dx, c] of [[120, '#ffffff'], [200, '#2a6ad8']]) {
    g.fillStyle = css(c);
    g.beginPath();
    g.moveTo(x + dx * s - 14 * s, y - 30 * s);
    g.lineTo(x + dx * s + 14 * s, y - 30 * s);
    g.lineTo(x + dx * s + 11 * s, y + 6 * s);
    g.lineTo(x + dx * s - 11 * s, y + 6 * s);
    g.fill();
  }
}
