// Parisian café on a sunny morning.
// back  = the street outside: Haussmann façades with wrought-iron balconies,
//         mansard roofs, shop awnings, a lamppost, cobbles;
// mid   = passers-by and cyclists in the street;
// front = pressed-tin ceiling, panelled walls with gilt mirrors, the big shop
//         window (glass left transparent) with gold lettering, chalkboard
//         menu, back bar with cups and bottles, the espresso machine, the
//         glass pastry case, hexagon tile floor, bistro tables and chairs;
// top   = Edison bulbs, espresso steam, sunbeams with dust, pastry-case
//         glow.

import {
  css, mix, lighten, darken, linear, radial, glow, glowEllipse, roundRect, plaster, woodGrain, drawPerson,
  drawCyclist, drawBottle, drawFoliage, makeEmitter, updateEmitter, drawEmitter, makeRng,
} from './kit.js';

const GREEN = '#1e3a2e';
const BRASS = ['#6a4a14', '#f8e08a', '#c8962a', '#7a5418'];
const CHALK_FONT = '"Segoe Print", "Bradley Hand", "Comic Sans MS", "Chalkboard SE", cursive';

export default {
  id: 'cafe',
  name: { en: 'Paris Café', sv: 'Kaféet' },
  mood: 'day',
  vignette: 0.55,

  setup(env) {
    const { W, H, s, rng } = env;
    const portrait = H > W;
    const st = { portrait };
    st.ceil = H * (portrait ? 0.07 : 0.08);
    st.floorY = H * (portrait ? 0.66 : 0.74);
    st.vy = H * 0.44;
    // shop window on the left
    st.win = { x: Math.max(16 * s, W * 0.012), y: st.ceil + 60 * s };
    st.win.w = Math.min(W * (portrait ? 0.62 : 0.36), 700 * s);
    st.win.h = st.floorY - 70 * s - st.win.y;
    st.street = st.win.y + st.win.h * 0.7;
    // right side: chalkboard high, espresso machine on the back bar, pastry case on the counter
    st.counterTop = st.floorY - 120 * s;
    st.backTop = st.counterTop - 70 * s;
    st.machine = { x: W - Math.max(150 * s, W * 0.08), y: st.backTop };
    st.board = { w: Math.min(260 * s, W * 0.3), h: 210 * s };
    st.board.x = W - st.board.w - Math.max(30 * s, W * 0.02);
    st.board.y = st.ceil + 50 * s;
    st.case = { x1: W + 10 * s, w: Math.min(520 * s, W * 0.5) };
    st.case.x0 = st.case.x1 - st.case.w;
    // Edison bulbs
    st.bulbs = [];
    const nb = Math.round(W / (110 * s));
    for (let i = 0; i < nb; i++) st.bulbs.push({ x: (i + 0.5) * W / nb + rng.range(-20, 20) * s, y: st.ceil + rng.range(30, 130) * s, ph: rng() * 6, sw: rng() * 6 });
    // passers-by
    st.walkers = [];
    for (let i = 0; i < 4; i++) st.walkers.push(newWalker(env, st, rng, true));
    st.bike = { x: -200 * s, v: 0, ph: 0, wait: rng.range(2, 6) };
    st.steam = makeEmitter(0, 0, { rate: 7, rise: 26 * s, spread: 5 * s, grow: 9 * s, life: [1.5, 3], r: [4 * s, 7 * s], max: 50, wob: 10 * s });
    st.cupSteam = makeEmitter(0, 0, { rate: 3, rise: 14 * s, spread: 2 * s, grow: 4 * s, life: [1.5, 2.5], r: [2 * s, 4 * s], max: 16, wob: 6 * s });
    st.burst = 0;
    st.nextBurst = rng.range(2, 6);
    st.motes = [];
    for (let i = 0; i < Math.round(60 * env.pm); i++) st.motes.push({ u: rng(), v: rng(), ph: rng() * 6, r: rng.range(0.8, 2) * s });
    st.rng = rng;
    return st;
  },

  bake(g, env, st) {
    const { W, H, s } = env;
    const rng = makeRng(env.seed * 19 + 77);
    const { win, street } = st;
    // sky
    g.fillStyle = linear(g, 0, 0, 0, street, [[0, '#7ab4e8'], [1, '#d8ecf8']]);
    g.fillRect(0, 0, W, H);
    // Haussmann façade opposite
    const fTop = win.y + win.h * 0.06;
    let x = win.x - 40 * s;
    while (x < win.x + win.w + 40 * s) {
      const bw = rng.range(260, 360) * s;
      const stone = mix('#efe2c4', '#e2d0aa', rng());
      // mansard roof
      g.fillStyle = css('#5a6a7a');
      g.beginPath();
      g.moveTo(x + 6 * s, fTop + 40 * s);
      g.lineTo(x + 20 * s, fTop - 10 * s);
      g.lineTo(x + bw - 20 * s, fTop - 10 * s);
      g.lineTo(x + bw - 6 * s, fTop + 40 * s);
      g.fill();
      for (let k = 0; k < 3; k++) {
        const dx = x + bw * (0.2 + k * 0.3);
        g.fillStyle = css('#e8e0d0');
        g.fillRect(dx - 12 * s, fTop - 2 * s, 24 * s, 30 * s);
        g.fillStyle = css('#3a4a5a');
        g.fillRect(dx - 8 * s, fTop + 4 * s, 16 * s, 22 * s);
      }
      // chimneys
      g.fillStyle = css('#b8786a');
      g.fillRect(x + bw * 0.1, fTop - 34 * s, 16 * s, 26 * s);
      g.fillRect(x + bw * 0.8, fTop - 30 * s, 20 * s, 22 * s);
      // stone body
      g.fillStyle = linear(g, x, 0, x + bw, 0, [[0, lighten(stone, 0.1)], [1, darken(stone, 0.08)]]);
      g.fillRect(x, fTop + 40 * s, bw, street - fTop - 40 * s);
      g.strokeStyle = css(darken(stone, 0.2), 0.5);
      g.lineWidth = 1 * s;
      for (let y = fTop + 60 * s; y < street; y += 22 * s) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + bw, y);
        g.stroke();
      }
      // floors of tall windows with balconies
      const floors = 4;
      const fh = (street - fTop - 120 * s) / floors;
      for (let f = 0; f < floors; f++) {
        const wy = fTop + 52 * s + f * fh;
        for (let k = 0; k < 4; k++) {
          const wx = x + bw * (0.1 + k * 0.22);
          const ww = bw * 0.12, wh = fh * 0.7;
          g.fillStyle = css(darken(stone, 0.12));
          g.fillRect(wx - 3 * s, wy - 6 * s, ww + 6 * s, wh + 6 * s);
          g.fillStyle = linear(g, 0, wy, 0, wy + wh, [[0, '#3a4a5a'], [1, '#6a7a8a']]);
          g.fillRect(wx, wy, ww, wh);
          g.fillStyle = css('#ffffff', 0.25);
          g.fillRect(wx + ww * 0.1, wy + 2 * s, ww * 0.25, wh * 0.6);
          g.fillStyle = css('#e8e0d0');
          g.fillRect(wx + ww / 2 - 1 * s, wy, 2 * s, wh);
          if (rng() < 0.5) {
            // shutters
            g.fillStyle = css(rng.pick(['#5a7a6a', '#7a8a9a', '#a8b8a8']));
            g.fillRect(wx - ww * 0.4, wy, ww * 0.36, wh);
            g.fillRect(wx + ww * 1.04, wy, ww * 0.36, wh);
          }
          // wrought-iron balcony
          if (f === 1 || rng() < 0.4) {
            g.strokeStyle = css('#1a1a1a');
            g.lineWidth = 1.2 * s;
            g.strokeRect(wx - 6 * s, wy + wh * 0.62, ww + 12 * s, wh * 0.3);
            for (let b = 0; b <= 6; b++) {
              g.beginPath();
              g.moveTo(wx - 6 * s + b * (ww + 12 * s) / 6, wy + wh * 0.62);
              g.lineTo(wx - 6 * s + b * (ww + 12 * s) / 6, wy + wh * 0.92);
              g.stroke();
            }
            if (rng() < 0.5) drawFoliage(g, wx + ww / 2, wy + wh * 0.6, ww * 0.7, 6 * s, rng, { dark: '#2a5a2a', mid: '#4a8a3a', light: '#8ac860' }, { flowers: { colors: ['#e8302a', '#ff8ac0'], density: 0.4 }, max: 60 });
          }
        }
      }
      // ground floor shop with an awning
      const sy = street - 70 * s;
      g.fillStyle = css('#2a2a2a');
      g.fillRect(x + 10 * s, sy, bw - 20 * s, 70 * s);
      g.fillStyle = css('#ffd890', 0.6);
      g.fillRect(x + 20 * s, sy + 10 * s, bw - 40 * s, 50 * s);
      const awn = rng.pick(['#a82a2a', '#2a5a3a', '#2a3a6a']);
      for (let k = 0; k < 10; k++) {
        g.fillStyle = css(k % 2 ? awn : '#f4ecd8');
        g.beginPath();
        g.moveTo(x + 10 * s + k * (bw - 20 * s) / 10, sy - 30 * s);
        g.lineTo(x + 10 * s + (k + 1) * (bw - 20 * s) / 10, sy - 30 * s);
        g.lineTo(x + 6 * s + (k + 1) * (bw - 12 * s) / 10, sy + 8 * s);
        g.lineTo(x + 6 * s + k * (bw - 12 * s) / 10, sy + 8 * s);
        g.fill();
      }
      x += bw;
    }
    // sidewalk + cobbled road
    g.fillStyle = css('#b8b0a0');
    g.fillRect(0, street, W, 16 * s);
    g.fillStyle = css('#8a8478');
    g.fillRect(0, street + 16 * s, W, H);
    for (let y = street + 18 * s; y < win.y + win.h; y += 7 * s) {
      for (let xx = (y / (7 * s)) % 2 ? 0 : 6 * s; xx < W; xx += 12 * s) {
        if (xx < win.x - 20 * s || xx > win.x + win.w + 20 * s) continue;
        g.fillStyle = css(mix('#7a7468', '#a8a090', rng()));
        g.beginPath();
        g.ellipse(xx, y, 5 * s, 3 * s, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    // a Parisian lamppost and a plane tree
    const lx = win.x + win.w * 0.7;
    g.fillStyle = css('#1a2420');
    g.fillRect(lx - 3 * s, street - win.h * 0.45, 6 * s, win.h * 0.45 + 10 * s);
    g.fillRect(lx - 8 * s, street - 6 * s, 16 * s, 12 * s);
    g.beginPath();
    g.moveTo(lx - 14 * s, street - win.h * 0.45);
    g.lineTo(lx + 14 * s, street - win.h * 0.45);
    g.lineTo(lx + 8 * s, street - win.h * 0.45 - 30 * s);
    g.lineTo(lx - 8 * s, street - win.h * 0.45 - 30 * s);
    g.fill();
    g.fillStyle = css('#fff4d0', 0.8);
    g.fillRect(lx - 7 * s, street - win.h * 0.45 - 26 * s, 14 * s, 22 * s);
    const tx = win.x + win.w * 0.18;
    g.fillStyle = css('#6a5a4a');
    g.fillRect(tx - 7 * s, street - win.h * 0.5, 14 * s, win.h * 0.5 + 12 * s);
    drawFoliage(g, tx, street - win.h * 0.58, win.w * 0.18, win.h * 0.16, rng, { dark: '#2a4a1a', mid: '#4a7a2a', light: '#9ac850' }, { max: 600 });
    env.grade(g);
  },

  bakeFront(g, env, st) {
    const { W, H, s, rng } = env;
    const { ceil, floorY, win } = st;
    // ----- pressed-tin ceiling
    g.fillStyle = linear(g, 0, 0, 0, ceil, [[0, '#4a3a2a'], [1, '#6a5438']]);
    g.fillRect(0, 0, W, ceil + 4 * s);
    const ts = 40 * s;
    for (let x = 0; x < W; x += ts) {
      for (let y = -ts / 2; y < ceil; y += ts) {
        g.strokeStyle = css('#2a1e14', 0.6);
        g.lineWidth = 1 * s;
        g.strokeRect(x + 3 * s, y + 3 * s, ts - 6 * s, ts - 6 * s);
        g.fillStyle = css('#c8a870', 0.25);
        g.beginPath();
        g.arc(x + ts / 2, y + ts / 2, ts * 0.18, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.fillStyle = linear(g, 0, ceil, 0, ceil + 16 * s, [[0, '#e8dcc0'], [1, '#8a7a5a']]);
    g.fillRect(0, ceil, W, 14 * s);
    // ----- walls: cream plaster above, dark green panelling below
    const py = floorY - 190 * s;
    g.fillStyle = linear(g, 0, ceil, 0, py, [[0, '#e8d8b4'], [1, '#d8c094']]);
    g.fillRect(0, ceil + 14 * s, W, py - ceil);
    plaster(g, 0, ceil + 14 * s, W, py - ceil, rng, s, '#fff4d8', '#8a6a3a', 0.07, 50);
    g.fillStyle = linear(g, 0, py, 0, floorY, [[0, lighten(GREEN, 0.08)], [1, darken(GREEN, 0.3)]]);
    g.fillRect(0, py, W, floorY - py);
    for (let x = 6 * s; x < W; x += 110 * s) {
      g.strokeStyle = css('#000', 0.45);
      g.lineWidth = 2.5 * s;
      g.strokeRect(x + 10 * s, py + 24 * s, 90 * s, floorY - py - 44 * s);
      g.strokeStyle = css('#c8a040', 0.35);
      g.lineWidth = 1 * s;
      g.strokeRect(x + 13 * s, py + 27 * s, 84 * s, floorY - py - 50 * s);
    }
    g.fillStyle = linear(g, 0, py - 10 * s, 0, py + 4 * s, [[0, '#4a6a5a'], [1, '#0a1a14']]);
    g.fillRect(0, py - 10 * s, W, 14 * s);
    g.fillStyle = css(BRASS[2]);
    g.fillRect(0, py - 12 * s, W, 2 * s);
    // gilt mirror in the middle of the back wall (seen around the table)
    drawMirror(g, env, st);
    // ----- floor: black & white hexagon tiles in perspective
    drawFloor(g, env, st);
    // ----- the shop window
    drawShopWindow(g, env, st);
    // ----- chalkboard menu, back bar, espresso machine, counter + pastry case
    drawBoard(g, env, st);
    drawBackBar(g, env, st);
    drawMachine(g, env, st);
    drawCounter(g, env, st);
    // ----- bistro tables and bentwood chairs in the bottom corners
    drawBistro(g, env, Math.max(150 * s, W * 0.1), H - 20 * s, 1, st);
    if (!st.portrait) drawBistro(g, env, W * 0.62, H + 30 * s, -1, null);
    env.grade(g);
  },

  update(dt, env, st) {
    const { s, t, rng } = env;
    for (const w of st.walkers) {
      w.x += w.v * dt;
      w.ph += dt * w.cad;
      if ((w.v > 0 && w.x > st.win.x + st.win.w + 60 * s) || (w.v < 0 && w.x < st.win.x - 60 * s)) Object.assign(w, newWalker(env, st, rng, false));
    }
    const b = st.bike;
    if (b.v === 0) {
      b.wait -= dt;
      if (b.wait <= 0) {
        b.dir = rng.sign();
        b.v = b.dir * rng.range(90, 130) * s;
        b.x = b.dir > 0 ? st.win.x - 80 * s : st.win.x + st.win.w + 80 * s;
      }
    } else {
      b.x += b.v * dt;
      b.ph += dt * 6;
      if (b.x > st.win.x + st.win.w + 100 * s || b.x < st.win.x - 100 * s) { b.v = 0; b.wait = rng.range(5, 12); }
    }
    // the barista steams milk every now and then
    st.nextBurst -= dt;
    if (st.nextBurst <= 0) { st.burst = rng.range(2, 4); st.nextBurst = rng.range(6, 12); }
    st.burst = Math.max(0, st.burst - dt);
    if (st.wand) {
      st.steam.x = st.wand.x;
      st.steam.y = st.wand.y;
    }
    st.steam.on = st.burst > 0;
    updateEmitter(st.steam, dt, rng, t);
    if (st.cup) {
      st.cupSteam.x = st.cup.x;
      st.cupSteam.y = st.cup.y;
    }
    updateEmitter(st.cupSteam, dt, rng, t);
  },

  drawMid(g, env, st) {
    const { s } = env;
    const { win } = st;
    g.save();
    g.beginPath();
    g.rect(win.x, win.y, win.w, win.h);
    g.clip();
    const foot = st.street + 12 * s;
    for (const w of st.walkers) drawPerson(g, w.x, foot + w.dy, w.h, w.ph, 1, w.look);
    const b = st.bike;
    if (b.v !== 0) {
      drawCyclist(g, b.x, foot + 40 * s, 130 * s, b.ph, { dir: b.dir, frame: env.nc('#1a4a3a'), body: env.nc('#2a3a5a'), legs: env.nc('#2a2a2a'), skin: env.nc('#e8b890'), hat: env.nc('#1a1a1a') });
      // a baguette in the front basket
      const bx = b.x + b.dir * 30 * s, by = foot + 40 * s - 66 * s;
      g.save();
      g.translate(bx, by);
      g.rotate(-b.dir * 0.6);
      g.fillStyle = linear(g, 0, -4 * s, 0, 4 * s, [[0, env.nc('#f0c070')], [1, env.nc('#b87a30')]]);
      roundRect(g, -22 * s, -4 * s, 44 * s, 8 * s, 4 * s);
      g.fill();
      g.restore();
    }
    g.restore();
  },

  drawTop(g, env, st) {
    const { W, H, s, t } = env;
    // ----- sunbeams through the shop window, with dust
    const { win } = st;
    if (env.quality > 0 && !env.night) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      const sh = 0.07 + 0.015 * Math.sin(t * 0.4);
      const dx = 520 * s;
      g.fillStyle = linear(g, win.x, win.y, win.x + dx, H, [[0, '#fff0c0', sh], [1, '#fff0c0', 0]]);
      g.beginPath();
      g.moveTo(win.x + win.w, win.y + 20 * s);
      g.lineTo(win.x + win.w + dx, st.floorY);
      g.lineTo(win.x + win.w + dx * 1.1, H);
      g.lineTo(win.x + dx * 0.5, H);
      g.lineTo(win.x + win.w * 0.6, win.y + win.h);
      g.closePath();
      g.fill();
      for (const m of st.motes) {
        const v = (m.v + t * 0.01) % 1;
        const x = win.x + win.w * 0.7 + m.u * dx * (0.3 + v) + Math.sin(t * 0.5 + m.ph) * 8 * s;
        const y = win.y + v * (H - win.y) * 0.9;
        g.fillStyle = css('#fff4d0', 0.45 * (0.5 + 0.5 * Math.sin(t * 1.2 + m.ph)));
        g.fillRect(x, y, m.r, m.r);
      }
      g.restore();
    }
    // ----- pastry case glow
    glowEllipse(g, st.case.x0 + st.case.w * 0.5, st.counterTop + 20 * s, st.case.w * 0.6, 60 * s, '#ffe0a0', 0.2);
    // ----- steam
    drawEmitter(g, st.steam, env.nc('#ffffff'), 0.42);
    drawEmitter(g, st.cupSteam, env.nc('#ffffff'), 0.3);
    // ----- Edison bulbs on long cords
    for (const b of st.bulbs) {
      const sw = Math.sin(t * 0.8 + b.sw) * 0.012;
      const bx = b.x + sw * b.y, by = b.y;
      g.strokeStyle = css('#1a120a');
      g.lineWidth = 1.2 * s;
      g.beginPath();
      g.moveTo(b.x, st.ceil);
      g.lineTo(bx, by - 14 * s);
      g.stroke();
      g.fillStyle = css(env.nc('#3a2a1a'));
      g.fillRect(bx - 5 * s, by - 18 * s, 10 * s, 8 * s);
      const fl = 0.92 + 0.08 * Math.sin(t * 3 + b.ph);
      g.fillStyle = css('#ffd890', 0.35);
      g.beginPath();
      g.ellipse(bx, by, 9 * s, 13 * s, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = css('#fff0b0');
      g.lineWidth = 1.2 * s;
      g.beginPath();
      g.moveTo(bx - 4 * s, by - 6 * s);
      for (let k = 0; k < 4; k++) g.lineTo(bx - 4 * s + (k + 0.5) * 2 * s, by + (k % 2 ? 4 : -2) * s);
      g.lineTo(bx + 4 * s, by - 6 * s);
      g.stroke();
      glow(g, bx, by, 22 * s * fl, '#ffd070', 0.75, true);
      glow(g, bx, by + 10 * s, 120 * s * fl, '#ffa040', 0.16);
    }
  },
};

// ---------------------------------------------------------------------------

function newWalker(env, st, rng, anywhere) {
  const { s } = env;
  const dir = rng.sign();
  const { win } = st;
  return {
    x: anywhere ? win.x + rng() * win.w : dir > 0 ? win.x - 50 * s : win.x + win.w + 50 * s,
    v: dir * rng.range(30, 50) * s, ph: rng() * 6, cad: rng.range(5, 7), dy: rng.range(0, 30) * s,
    h: rng.range(150, 175) * s,
    look: {
      dir, body: env.nc(rng.pick(['#2a2a3a', '#c8b89a', '#8a2a2a', '#3a4a6a', '#e8e0d0', '#5a6a4a'])),
      legs: env.nc(rng.pick(['#1a1a2a', '#3a3a3a', '#5a4a3a', '#2a3a5a'])),
      skin: env.nc(rng.pick(['#e8b890', '#c68a5a', '#8a5a3a', '#f0c8a8'])),
      hair: env.nc(rng.pick(['#1a1210', '#3a2418', '#8a6a3a', '#c8a060'])),
      dress: rng() < 0.35, long: rng() < 0.4, hat: rng() < 0.35 ? env.nc(rng.pick(['#1a1a1a', '#8a1a1a', '#2a3a5a'])) : null,
    },
  };
}

function drawShopWindow(g, env, st) {
  const { s } = env;
  const { win } = st;
  const f = 18 * s;
  g.fillStyle = linear(g, win.x - f, 0, win.x + win.w + f, 0, [[0, '#0e2018'], [0.5, '#2a4a3a'], [1, '#0e2018']]);
  g.fillRect(win.x - f, win.y - f, win.w + f * 2, win.h + f * 2);
  g.clearRect(win.x, win.y, win.w, win.h);
  g.fillStyle = css('#e8f4ff', 0.06);
  g.fillRect(win.x, win.y, win.w, win.h);
  // glass reflections
  g.save();
  g.beginPath();
  g.rect(win.x, win.y, win.w, win.h);
  g.clip();
  g.fillStyle = css('#ffffff', 0.07);
  for (const k of [0.15, 0.55]) {
    const x = win.x + win.w * k;
    g.beginPath();
    g.moveTo(x, win.y);
    g.lineTo(x + 70 * s, win.y);
    g.lineTo(x - 50 * s, win.y + win.h);
    g.lineTo(x - 120 * s, win.y + win.h);
    g.fill();
  }
  // gold leaf lettering arched across the glass
  const tx = win.x + win.w / 2, ty = win.y + win.h * 0.32;
  const text = 'CAFÉ · DE · LA · PAIX';
  const R = win.w * 0.9;
  g.font = `700 ${Math.min(30 * s, win.w * 0.055)}px Georgia, "Times New Roman", serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const span = Math.min(0.75, (win.w * 0.8) / R);
  for (let i = 0; i < text.length; i++) {
    const a = -Math.PI / 2 - span / 2 + (i / (text.length - 1)) * span;
    const cx = tx + Math.cos(a) * R, cy = ty + R + Math.sin(a) * R;
    g.save();
    g.translate(cx, cy);
    g.rotate(a + Math.PI / 2);
    g.fillStyle = css('#3a2a0a', 0.6);
    g.fillText(text[i], 1.5 * s, 1.5 * s);
    g.fillStyle = linear(g, 0, -12 * s, 0, 12 * s, [[0, '#fff0a0'], [0.5, '#d8a030'], [1, '#8a5a10']]);
    g.fillText(text[i], 0, 0);
    g.restore();
  }
  g.font = `italic ${Math.min(18 * s, win.w * 0.035)}px Georgia, serif`;
  g.fillStyle = css('#e8c060', 0.9);
  g.fillText('Café · Croissants · Chocolat chaud', tx, ty + 52 * s);
  g.restore();
  // mullions
  g.fillStyle = css('#1a3a2a');
  g.fillRect(win.x, win.y + win.h * 0.2 - 4 * s, win.w, 8 * s);
  for (const k of [1 / 3, 2 / 3]) g.fillRect(win.x + win.w * k - 4 * s, win.y + win.h * 0.2, 8 * s, win.h * 0.8);
  // half café curtain on a brass rod
  const cy = win.y + win.h * 0.84;
  g.fillStyle = css(BRASS[2]);
  g.fillRect(win.x, cy - 3 * s, win.w, 4 * s);
  g.fillStyle = css('#f8f4ec', 0.85);
  g.beginPath();
  g.moveTo(win.x, cy);
  for (let x = 0; x <= win.w; x += 10 * s) g.quadraticCurveTo(win.x + x + 5 * s, cy + 4 * s, win.x + x + 10 * s, cy);
  g.lineTo(win.x + win.w, win.y + win.h);
  g.lineTo(win.x, win.y + win.h);
  g.fill();
  g.strokeStyle = css('#c8c0b0', 0.6);
  g.lineWidth = 1 * s;
  for (let x = win.x + 8 * s; x < win.x + win.w; x += 14 * s) {
    g.beginPath();
    g.moveTo(x, cy + 4 * s);
    g.lineTo(x, win.y + win.h);
    g.stroke();
  }
  // window sill with a pot of herbs
  g.fillStyle = linear(g, 0, win.y + win.h + f - 4 * s, 0, win.y + win.h + f + 10 * s, [[0, '#4a6a5a'], [1, '#0e2018']]);
  g.fillRect(win.x - f * 1.5, win.y + win.h + f - 4 * s, win.w + f * 3, 14 * s);
}

function drawMirror(g, env, st) {
  const { W, s } = env;
  const x = W * 0.5, y = st.ceil + 50 * s;
  const w = Math.min(W * 0.3, 460 * s), h = st.floorY - 230 * s - y;
  if (h < 80 * s) return;
  g.fillStyle = css('#000', 0.3);
  g.fillRect(x - w / 2 + 8 * s, y + 10 * s, w, h);
  g.fillStyle = linear(g, x - w / 2, y, x + w / 2, y + h, [[0, '#f8e08a'], [0.4, '#a87a20'], [0.7, '#e8c060'], [1, '#7a5418']]);
  g.beginPath();
  g.moveTo(x - w / 2 - 14 * s, y + h + 14 * s);
  g.lineTo(x - w / 2 - 14 * s, y + 40 * s);
  g.quadraticCurveTo(x, y - 50 * s, x + w / 2 + 14 * s, y + 40 * s);
  g.lineTo(x + w / 2 + 14 * s, y + h + 14 * s);
  g.closePath();
  g.fill();
  g.fillStyle = linear(g, 0, y, 0, y + h, [[0, '#a8b8b8'], [1, '#6a7a7a']]);
  g.beginPath();
  g.moveTo(x - w / 2, y + h);
  g.lineTo(x - w / 2, y + 46 * s);
  g.quadraticCurveTo(x, y - 30 * s, x + w / 2, y + 46 * s);
  g.lineTo(x + w / 2, y + h);
  g.closePath();
  g.fill();
  // the room reflected: warm bulbs and the window light
  for (let i = 0; i < 6; i++) glow(g, x - w * 0.4 + i * w * 0.16, y + 60 * s + (i % 3) * 22 * s, 16 * s, '#ffd070', 0.6, true);
  g.fillStyle = linear(g, 0, y + h * 0.6, 0, y + h, [[0, '#2a4a3a', 0], [1, '#2a4a3a', 0.6]]);
  g.fillRect(x - w / 2, y + h * 0.6, w, h * 0.4);
  g.fillStyle = css('#ffffff', 0.15);
  g.beginPath();
  g.moveTo(x - w * 0.3, y + 30 * s);
  g.lineTo(x - w * 0.15, y + 20 * s);
  g.lineTo(x - w * 0.4, y + h);
  g.lineTo(x - w * 0.5, y + h);
  g.fill();
}

function drawFloor(g, env, st) {
  const { W, H, s } = env;
  const y0 = st.floorY;
  g.fillStyle = css('#a8a094');
  g.fillRect(0, y0, W, H - y0);
  // rows of small hexagons, compressed with depth
  let y = y0, r = 5 * s, row = 0;
  const cx = W / 2;
  while (y < H + r) {
    const t = (y - st.vy) / (y0 - st.vy);
    const rx = 9 * s * t, ry = rx * 0.45;
    for (let x = cx + (row % 2 ? rx * 0.87 : 0) - Math.ceil(W / (rx * 1.74) + 2) * rx * 1.74; x < W + rx * 2; x += rx * 1.74) {
      const k = Math.round((x - cx) / (rx * 1.74));
      const black = (row % 4 === 0 && k % 3 === 0) || (row % 4 === 2 && (k + 1) % 3 === 0);
      g.fillStyle = black ? '#2a2826' : row % 2 ? '#f4f0e8' : '#ebe5da';
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        g.lineTo(x + Math.cos(a) * rx * 0.93, y + Math.sin(a) * ry * 0.93 * 2);
      }
      g.closePath();
      g.fill();
    }
    y += ry * 1.5 * 2;
    row++;
    r = ry;
  }
  // border band
  g.fillStyle = css('#1a1a1a');
  g.fillRect(0, y0, W, 6 * s);
  g.fillStyle = linear(g, 0, y0, 0, H, [[0, '#3a2a1a', 0.35], [0.4, '#3a2a1a', 0.05], [1, '#3a2a1a', 0.25]]);
  g.fillRect(0, y0, W, H - y0);
}

function drawBoard(g, env, st) {
  const { s } = env;
  const b = st.board;
  const { x, y, w, h } = b;
  g.fillStyle = css('#000', 0.35);
  g.fillRect(x + 7 * s, y + 9 * s, w, h);
  g.fillStyle = linear(g, x, y, x + w, y, [[0, '#4a2a14'], [0.5, '#7a4a24'], [1, '#3a1e0c']]);
  g.fillRect(x - 10 * s, y - 10 * s, w + 20 * s, h + 20 * s);
  g.fillStyle = linear(g, 0, y, 0, y + h, [[0, '#2a302c'], [1, '#1a201c']]);
  g.fillRect(x, y, w, h);
  // chalk smudges
  g.fillStyle = css('#ffffff', 0.04);
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.ellipse(x + w * (0.1 + i * 0.16), y + h * (0.3 + (i % 3) * 0.2), w * 0.12, h * 0.06, 0.3, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = css('#f4f0e4');
  g.font = `700 ${Math.min(26 * s, w * 0.12)}px ${CHALK_FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillText('Menu du jour', x + w / 2, y + 10 * s);
  g.strokeStyle = css('#f4f0e4', 0.7);
  g.lineWidth = 1.5 * s;
  g.beginPath();
  g.moveTo(x + w * 0.2, y + 42 * s);
  g.quadraticCurveTo(x + w / 2, y + 48 * s, x + w * 0.8, y + 42 * s);
  g.stroke();
  const items = [['Espresso', '2,20'], ['Café crème', '3,80'], ['Chocolat chaud', '4,50'], ['Croissant', '1,90'], ['Pain au chocolat', '2,10'], ['Tarte Tatin', '5,50']];
  g.font = `${Math.min(14 * s, w * 0.065)}px ${CHALK_FONT}`;
  items.forEach(([n, p], i) => {
    const ly = y + 56 * s + i * 23 * s;
    if (ly > y + h - 20 * s) return;
    g.textAlign = 'left';
    g.fillStyle = css(i % 2 ? '#f8d8a0' : '#f4f0e4');
    g.fillText(n, x + 14 * s, ly);
    g.textAlign = 'right';
    g.fillStyle = css('#a8e0c8');
    g.fillText(p + ' €', x + w - 12 * s, ly);
  });
  // chalk doodle of a coffee cup
  g.strokeStyle = css('#f4f0e4', 0.8);
  g.beginPath();
  g.arc(x + w - 30 * s, y + 24 * s, 9 * s, 0, Math.PI);
  g.stroke();
}

function drawBackBar(g, env, st) {
  const { W, s, rng } = env;
  const x0 = Math.max(st.win.x + st.win.w + 60 * s, W * 0.56), x1 = W;
  const top = st.backTop;
  // shelves with cups, saucers and syrup bottles on the wall left of the board
  const sx1 = st.board.x - 30 * s;
  for (const sy of [st.ceil + 120 * s, st.ceil + 220 * s]) {
    if (sx1 - x0 < 80 * s || sy > top - 40 * s) continue;
    g.fillStyle = css('#000', 0.2);
    g.fillRect(x0 + 6 * s, sy + 8 * s, sx1 - x0, 8 * s);
    g.fillStyle = linear(g, 0, sy, 0, sy + 10 * s, [[0, '#8a5a34'], [1, '#3a2010']]);
    g.fillRect(x0, sy, sx1 - x0, 10 * s);
    for (let x = x0 + 16 * s; x < sx1 - 20 * s; x += rng.range(20, 30) * s) {
      if (rng() < 0.55) drawBottle(g, x, sy, 13 * s, rng.range(44, 60) * s, rng.pick(['#c82a2a', '#e8a020', '#5a3a1a', '#3a8a3a', '#e8d4a0']), rng, s, rng.int(0, 3), 0.3);
      else {
        // stacked cups
        for (let k = 0; k < 3; k++) {
          g.fillStyle = css('#f8f4ec');
          g.beginPath();
          g.moveTo(x - 9 * s, sy - k * 12 * s - 12 * s);
          g.lineTo(x + 9 * s, sy - k * 12 * s - 12 * s);
          g.lineTo(x + 7 * s, sy - k * 12 * s);
          g.lineTo(x - 7 * s, sy - k * 12 * s);
          g.fill();
          g.fillStyle = css('#2a5a4a');
          g.fillRect(x - 8 * s, sy - k * 12 * s - 9 * s, 16 * s, 2 * s);
        }
      }
    }
  }
  // back bar counter
  g.fillStyle = linear(g, 0, top, 0, st.counterTop, [[0, '#5a3418'], [1, '#2a160a']]);
  g.fillRect(x0, top, x1 - x0, st.counterTop - top + 10 * s);
  g.fillStyle = linear(g, 0, top - 6 * s, 0, top + 4 * s, [[0, '#e8e4dc'], [1, '#8a8478']]);
  g.fillRect(x0, top - 6 * s, x1 - x0, 10 * s);
}

function drawMachine(g, env, st) {
  const { s } = env;
  const m = st.machine;
  const x = m.x, base = m.y - 6 * s;
  const w = 220 * s, h = 150 * s;
  const top = base - h;
  // body: polished copper & chrome
  g.fillStyle = css('#000', 0.3);
  g.fillRect(x - w / 2 + 10 * s, base - 4 * s, w, 8 * s);
  g.fillStyle = linear(g, x - w / 2, 0, x + w / 2, 0, [[0, '#6a3a1a'], [0.25, '#e8945a'], [0.5, '#b8642a'], [0.8, '#f0a870'], [1, '#5a2a10']]);
  roundRect(g, x - w / 2, top + 30 * s, w, h - 30 * s, 10 * s);
  g.fill();
  // chrome top with dome and eagle
  g.fillStyle = linear(g, x - w / 2, 0, x + w / 2, 0, [[0, '#6a6a6a'], [0.3, '#ffffff'], [0.6, '#9a9a9a'], [1, '#4a4a4a']]);
  g.fillRect(x - w / 2 - 6 * s, top + 22 * s, w + 12 * s, 12 * s);
  g.beginPath();
  g.ellipse(x, top + 22 * s, w * 0.3, 34 * s, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = linear(g, x - 30 * s, 0, x + 30 * s, 0, [[0, '#7a5a1a'], [0.5, '#f8e08a'], [1, '#6a4a14']]);
  g.beginPath();
  g.moveTo(x, top - 34 * s);
  g.quadraticCurveTo(x - 30 * s, top - 40 * s, x - 40 * s, top - 22 * s);
  g.quadraticCurveTo(x - 20 * s, top - 26 * s, x - 6 * s, top - 14 * s);
  g.lineTo(x - 6 * s, top - 8 * s);
  g.lineTo(x + 6 * s, top - 8 * s);
  g.lineTo(x + 6 * s, top - 14 * s);
  g.quadraticCurveTo(x + 20 * s, top - 26 * s, x + 40 * s, top - 22 * s);
  g.quadraticCurveTo(x + 30 * s, top - 40 * s, x, top - 34 * s);
  g.fill();
  // cups warming on top
  for (let k = -2; k <= 2; k++) {
    if (k === 0) continue;
    const cx = x + k * 30 * s;
    g.fillStyle = css('#f8f4ec');
    g.fillRect(cx - 9 * s, top + 8 * s, 18 * s, 14 * s);
  }
  // name plate
  g.fillStyle = css('#1a1a1a');
  roundRect(g, x - 60 * s, top + 46 * s, 120 * s, 22 * s, 6 * s);
  g.fill();
  g.fillStyle = css('#f8e08a');
  g.font = `italic 700 ${13 * s}px Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('La Pavoni', x, top + 57 * s);
  // pressure gauge
  g.fillStyle = css('#f8f4ec');
  g.beginPath();
  g.arc(x + 76 * s, top + 60 * s, 14 * s, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#c8c8c8');
  g.lineWidth = 3 * s;
  g.stroke();
  g.strokeStyle = css('#c82a2a');
  g.lineWidth = 1.5 * s;
  g.beginPath();
  g.moveTo(x + 76 * s, top + 60 * s);
  g.lineTo(x + 84 * s, top + 54 * s);
  g.stroke();
  // two group heads with portafilters and levers
  for (const k of [-1, 1]) {
    const gx = x + k * 50 * s;
    g.fillStyle = linear(g, gx - 16 * s, 0, gx + 16 * s, 0, [[0, '#5a5a5a'], [0.4, '#f8f8f8'], [1, '#4a4a4a']]);
    g.fillRect(gx - 16 * s, top + 84 * s, 32 * s, 22 * s);
    g.fillRect(gx - 22 * s, top + 106 * s, 44 * s, 8 * s);
    g.fillStyle = css('#1a1a1a');
    g.fillRect(gx + k * 22 * s - 3 * s, top + 108 * s, k * 40 * s, 6 * s);
    // lever
    g.fillStyle = linear(g, gx - 4 * s, 0, gx + 4 * s, 0, [[0, '#8a8a8a'], [0.5, '#ffffff'], [1, '#6a6a6a']]);
    g.fillRect(gx - 3 * s, top - 10 * s, 6 * s, 96 * s);
    g.fillStyle = css('#2a1a10');
    g.beginPath();
    g.ellipse(gx, top - 14 * s, 7 * s, 12 * s, 0, 0, Math.PI * 2);
    g.fill();
  }
  // espresso cup on the drip tray under the left group
  const cx = x - 50 * s;
  g.fillStyle = css('#f8f4ec');
  g.beginPath();
  g.moveTo(cx - 10 * s, base - 26 * s);
  g.lineTo(cx + 10 * s, base - 26 * s);
  g.lineTo(cx + 8 * s, base - 10 * s);
  g.lineTo(cx - 8 * s, base - 10 * s);
  g.fill();
  g.fillStyle = css('#f8f4ec');
  g.beginPath();
  g.ellipse(cx, base - 9 * s, 16 * s, 3 * s, 0, 0, Math.PI * 2);
  g.fill();
  st.cup = { x: cx, y: base - 28 * s };
  // drip tray
  g.fillStyle = linear(g, 0, base - 8 * s, 0, base, [[0, '#e8e8e8'], [1, '#6a6a6a']]);
  g.fillRect(x - w / 2 + 10 * s, base - 8 * s, w - 20 * s, 8 * s);
  // steam wand
  g.strokeStyle = css('#d8d8d8');
  g.lineWidth = 4 * s;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x + w / 2 - 14 * s, top + 80 * s);
  g.lineTo(x + w / 2 + 10 * s, top + 100 * s);
  g.lineTo(x + w / 2 + 14 * s, base - 30 * s);
  g.stroke();
  // milk jug on the wand
  g.fillStyle = linear(g, x + w / 2, 0, x + w / 2 + 30 * s, 0, [[0, '#f8f8f8'], [1, '#7a7a7a']]);
  g.beginPath();
  g.moveTo(x + w / 2, base - 44 * s);
  g.lineTo(x + w / 2 + 30 * s, base - 44 * s);
  g.lineTo(x + w / 2 + 28 * s, base - 6 * s);
  g.lineTo(x + w / 2 + 2 * s, base - 6 * s);
  g.fill();
  st.wand = { x: x + w / 2 + 15 * s, y: base - 46 * s };
}

function drawCounter(g, env, st) {
  const { s, rng } = env;
  const c = st.case;
  const top = st.counterTop;
  const x0 = c.x0 - 40 * s, x1 = c.x1;
  // counter body: dark wood with zinc top
  g.fillStyle = css('#000', 0.35);
  g.fillRect(x0, st.floorY + 30 * s, x1 - x0, 14 * s);
  g.fillStyle = linear(g, 0, top, 0, st.floorY + 36 * s, [[0, '#5a3418'], [1, '#1e0e06']]);
  g.fillRect(x0, top, x1 - x0, st.floorY + 36 * s - top);
  woodGrain(g, x0, top, x1 - x0, st.floorY + 36 * s - top, rng, '#0a0402', s, true);
  for (let x = x0 + 16 * s; x < x1 - 60 * s; x += 90 * s) {
    g.strokeStyle = css('#0a0402', 0.8);
    g.lineWidth = 2.5 * s;
    g.strokeRect(x, top + 24 * s, 76 * s, st.floorY - top - 10 * s);
    g.strokeStyle = css(BRASS[2], 0.35);
    g.lineWidth = 1 * s;
    g.strokeRect(x + 3 * s, top + 27 * s, 70 * s, st.floorY - top - 16 * s);
  }
  g.fillStyle = linear(g, 0, top - 4 * s, 0, top + 10 * s, [[0, '#e0e0dc'], [0.5, '#a8a8a4'], [1, '#5a5a58']]);
  g.fillRect(x0 - 10 * s, top - 4 * s, x1 - x0 + 10 * s, 14 * s);
  // glass pastry case on the counter
  const cx0 = c.x0 + 20 * s, cx1 = c.x1 - 30 * s, ch = 110 * s, ctop = top - ch;
  g.fillStyle = linear(g, 0, ctop, 0, top, [[0, '#fff8e8'], [1, '#e8d8b8']]);
  g.fillRect(cx0, ctop + 10 * s, cx1 - cx0, ch - 10 * s);
  // two shelves of pastries
  const shelfY = [ctop + ch * 0.45, top - 6 * s];
  for (const sy of shelfY) {
    g.fillStyle = css('#c8b898');
    g.fillRect(cx0, sy, cx1 - cx0, 4 * s);
    let x = cx0 + 22 * s;
    let kind = rng.int(0, 4);
    while (x < cx1 - 26 * s) {
      drawPastry(g, x, sy, s, kind, rng);
      x += 34 * s;
      if (rng() < 0.35) kind = (kind + 1) % 5;
    }
  }
  // curved front glass with reflections
  g.fillStyle = css('#e8f8ff', 0.18);
  g.beginPath();
  g.moveTo(cx0, top);
  g.lineTo(cx0, ctop + 30 * s);
  g.quadraticCurveTo(cx0 + 10 * s, ctop, cx0 + 40 * s, ctop);
  g.lineTo(cx1, ctop);
  g.lineTo(cx1, top);
  g.closePath();
  g.fill();
  g.strokeStyle = css('#ffffff', 0.6);
  g.lineWidth = 1.5 * s;
  g.stroke();
  g.fillStyle = css('#ffffff', 0.18);
  for (const k of [0.2, 0.6]) {
    const x = cx0 + (cx1 - cx0) * k;
    g.beginPath();
    g.moveTo(x, ctop);
    g.lineTo(x + 30 * s, ctop);
    g.lineTo(x - 10 * s, top);
    g.lineTo(x - 40 * s, top);
    g.fill();
  }
  g.fillStyle = css('#3a2a1a');
  g.fillRect(cx0, ctop - 4 * s, cx1 - cx0, 6 * s);
  // price tags
  g.fillStyle = css('#ffffff');
  for (let x = cx0 + 30 * s; x < cx1 - 20 * s; x += 80 * s) g.fillRect(x, top - 14 * s, 16 * s, 8 * s);
  // tip jar + cake stand on the counter end
  const jx = c.x0 - 10 * s;
  g.fillStyle = css('#e8f4ff', 0.35);
  roundRect(g, jx - 14 * s, top - 40 * s, 28 * s, 38 * s, 6 * s);
  g.fill();
  g.fillStyle = css('#c8a040');
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    g.ellipse(jx + rng.range(-6, 6) * s, top - 10 * s - k * 5 * s, 6 * s, 2 * s, 0, 0, Math.PI * 2);
    g.fill();
  }
}

function drawPastry(g, x, y, s, kind, rng) {
  if (kind === 0) {
    // croissant
    g.fillStyle = linear(g, 0, y - 18 * s, 0, y, [[0, '#f0b050'], [1, '#a8601a']]);
    g.beginPath();
    g.moveTo(x - 16 * s, y - 2 * s);
    g.quadraticCurveTo(x - 10 * s, y - 22 * s, x, y - 20 * s);
    g.quadraticCurveTo(x + 10 * s, y - 22 * s, x + 16 * s, y - 2 * s);
    g.quadraticCurveTo(x, y - 8 * s, x - 16 * s, y - 2 * s);
    g.fill();
    g.strokeStyle = css('#8a4a10', 0.6);
    g.lineWidth = 1 * s;
    for (const dx of [-6, 0, 6]) {
      g.beginPath();
      g.moveTo(x + dx * s, y - 19 * s);
      g.lineTo(x + dx * 1.2 * s, y - 8 * s);
      g.stroke();
    }
  } else if (kind === 1) {
    // éclair
    g.fillStyle = css('#d8a050');
    roundRect(g, x - 15 * s, y - 10 * s, 30 * s, 10 * s, 5 * s);
    g.fill();
    g.fillStyle = css(rng.pick(['#4a2414', '#e8c8a0', '#e88aa8']));
    roundRect(g, x - 15 * s, y - 12 * s, 30 * s, 5 * s, 3 * s);
    g.fill();
  } else if (kind === 2) {
    // macarons in pastel colours
    for (let k = 0; k < 2; k++) {
      const c = rng.pick(['#f8a8c8', '#a8e0b8', '#f8e0a0', '#c8b0f0', '#a8d8f8', '#e8c098']);
      const mx = x + (k - 0.5) * 14 * s;
      g.fillStyle = css(c);
      g.beginPath();
      g.ellipse(mx, y - 10 * s, 7 * s, 4 * s, 0, 0, Math.PI * 2);
      g.ellipse(mx, y - 3 * s, 7 * s, 3.5 * s, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = css('#fff8ec');
      g.fillRect(mx - 6 * s, y - 7.5 * s, 12 * s, 2 * s);
    }
  } else if (kind === 3) {
    // fruit tart
    g.fillStyle = css('#d8a050');
    g.beginPath();
    g.ellipse(x, y - 4 * s, 15 * s, 5 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(x - 15 * s, y - 8 * s, 30 * s, 4 * s);
    for (let k = 0; k < 6; k++) {
      g.fillStyle = css(rng.pick(['#d81a2a', '#e83a4a', '#3a2a8a', '#f0c030']));
      g.beginPath();
      g.arc(x + rng.range(-10, 10) * s, y - 10 * s + rng.range(-2, 2) * s, 3 * s, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // pain au chocolat
    g.fillStyle = linear(g, 0, y - 14 * s, 0, y, [[0, '#e8a848'], [1, '#a8601a']]);
    roundRect(g, x - 14 * s, y - 14 * s, 28 * s, 14 * s, 4 * s);
    g.fill();
    g.fillStyle = css('#3a1a0a');
    g.fillRect(x - 6 * s, y - 14 * s, 3 * s, 14 * s);
    g.fillRect(x + 4 * s, y - 14 * s, 3 * s, 14 * s);
  }
}

function drawBistro(g, env, x, footY, side, st) {
  const { s } = env;
  // bentwood chair behind the table
  const chx = x + side * 120 * s;
  const seatY = footY - 104 * s;
  g.strokeStyle = css('#2a160a');
  g.lineWidth = 7 * s;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(chx - 34 * s, seatY);
  g.lineTo(chx - 40 * s, footY);
  g.moveTo(chx + 34 * s, seatY);
  g.lineTo(chx + 40 * s, footY);
  g.moveTo(chx - 30 * s, seatY);
  g.bezierCurveTo(chx - 40 * s, seatY - 120 * s, chx + 40 * s, seatY - 120 * s, chx + 30 * s, seatY);
  g.stroke();
  g.lineWidth = 3 * s;
  g.beginPath();
  g.ellipse(chx, seatY - 70 * s, 22 * s, 30 * s, 0, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.ellipse(chx, footY - 50 * s, 34 * s, 7 * s, 0, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = linear(g, 0, seatY - 8 * s, 0, seatY + 8 * s, [[0, '#a8783a'], [1, '#4a2a10']]);
  g.beginPath();
  g.ellipse(chx, seatY, 42 * s, 11 * s, 0, 0, Math.PI * 2);
  g.fill();
  // round marble table on a cast-iron base
  const ty = footY - 170 * s;
  g.fillStyle = css('#000', 0.35);
  g.beginPath();
  g.ellipse(x, footY, 110 * s, 16 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#1a1a1a');
  g.fillRect(x - 6 * s, ty, 12 * s, footY - ty - 10 * s);
  g.beginPath();
  g.moveTo(x - 60 * s, footY);
  g.quadraticCurveTo(x, footY - 40 * s, x + 60 * s, footY);
  g.lineTo(x + 50 * s, footY);
  g.quadraticCurveTo(x, footY - 26 * s, x - 50 * s, footY);
  g.fill();
  g.fillStyle = css('#c8a040');
  g.fillRect(x - 100 * s, ty + 4 * s, 200 * s, 6 * s);
  g.fillStyle = linear(g, x - 100 * s, 0, x + 100 * s, 0, [[0, '#d8d4cc'], [0.4, '#fbfaf6'], [1, '#b8b4ac']]);
  g.beginPath();
  g.ellipse(x, ty, 100 * s, 24 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#8a8a90', 0.3);
  g.lineWidth = 1 * s;
  g.beginPath();
  g.moveTo(x - 70 * s, ty - 6 * s);
  g.quadraticCurveTo(x - 20 * s, ty + 4 * s, x + 30 * s, ty - 10 * s);
  g.quadraticCurveTo(x + 50 * s, ty - 14 * s, x + 80 * s, ty + 2 * s);
  g.stroke();
  // café crème + croissant on a plate
  g.fillStyle = css('#ffffff');
  g.beginPath();
  g.ellipse(x - 30 * s, ty + 2 * s, 24 * s, 6 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#f8f4ec');
  g.beginPath();
  g.moveTo(x - 44 * s, ty - 26 * s);
  g.lineTo(x - 16 * s, ty - 26 * s);
  g.lineTo(x - 20 * s, ty);
  g.lineTo(x - 40 * s, ty);
  g.fill();
  g.fillStyle = css('#c89a6a');
  g.beginPath();
  g.ellipse(x - 30 * s, ty - 26 * s, 13 * s, 3 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#f8f4ec');
  g.lineWidth = 3 * s;
  g.beginPath();
  g.arc(x - 14 * s, ty - 14 * s, 7 * s, -1.2, 1.2);
  g.stroke();
  g.fillStyle = css('#ffffff');
  g.beginPath();
  g.ellipse(x + 40 * s, ty, 30 * s, 8 * s, 0, 0, Math.PI * 2);
  g.fill();
  drawPastry(g, x + 40 * s, ty - 2 * s, s * 1.1, 0, env.rng);
  if (st) {
    // a newspaper folded on the table
    g.fillStyle = css('#e8e4d8');
    g.save();
    g.translate(x + 10 * s, ty + 10 * s);
    g.rotate(0.15);
    g.fillRect(-30 * s, -6 * s, 60 * s, 12 * s);
    g.fillStyle = css('#3a3a3a', 0.6);
    g.fillRect(-26 * s, -3 * s, 30 * s, 2 * s);
    g.fillRect(-26 * s, 1 * s, 50 * s, 1.5 * s);
    g.restore();
  }
}
