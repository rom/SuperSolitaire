// Cosy living room on a snowy winter evening.
// back  = snowy dusk garden seen through the window (fir trees, a
//         neighbour's lit house), the firebox interior;
// mid   = the fire in the hearth, falling snow behind the glass;
// front = beamed ceiling, wallpaper and wainscot, fireplace with mantel and
//         painting, built-in bookshelves, sofa, window with curtains and a
//         window seat, plank floor, patterned rug, coffee table, armchair
//         and floor lamp;
// top   = firelight flicker, lamp glow, embers, the cat by the fire,
//         steam from the cocoa, snow settling on the sill.

import {
  css, mix, lighten, darken, linear, radial, glow, glowEllipse, roundRect, plaster, woodGrain, plankFloor,
  drawBooks, drawPottedPlant, makeTongues, drawFire, candleFlame,
  makeEmitter, updateEmitter, drawEmitter, makeRng,
} from './kit.js';

const WALL = '#3a5a4a';
const WOOD = '#6a3e22';
const WOOD_D = '#3a2012';

export default {
  id: 'livingroom',
  name: { en: 'Living Room', sv: 'Vardagsrummet' },
  mood: 'dusk',
  vignette: 0.62,

  setup(env) {
    const { W, H, s, rng } = env;
    const portrait = H > W;
    const st = { portrait };
    st.ceil = H * (portrait ? 0.06 : 0.075);
    st.floorY = H * (portrait ? 0.64 : 0.72);
    st.vy = H * 0.42;
    // fireplace in the left column
    st.fire = { x: Math.max(150 * s, Math.min(W * 0.1, 260 * s)), w: 270 * s };
    st.fire.y = st.floorY + 6 * s;
    // window in the right column
    const ww = Math.min(240 * s, W * 0.3);
    st.win = { w: ww, x: W - Math.max(ww + 40 * s, W * 0.03 + ww), y: st.ceil + 70 * s };
    st.win.h = st.floorY - 130 * s - st.win.y;
    st.win.cx = st.win.x + ww / 2;
    st.tongues = makeTongues(rng, 9);
    st.embers = [];
    st.snow = [];
    for (let i = 0; i < Math.round(110 * env.pm) + 20; i++) st.snow.push({ x: rng(), y: rng(), v: rng.range(0.04, 0.1), r: rng.range(0.8, 2.6), ph: rng() * 6 });
    st.cat = { tail: 0, flick: 0, next: rng.range(2, 5), ear: 0, earNext: rng.range(3, 8), blink: 0, blinkNext: rng.range(2, 6) };
    st.steam = makeEmitter(0, 0, { rate: 4, rise: 16 * s, spread: 3 * s, grow: 5 * s, life: [1.8, 3.2], r: [3 * s, 5 * s], max: 24, wob: 7 * s });
    st.lamp = { x: W - Math.max(70 * s, W * 0.035), y: st.floorY - 250 * s };
    st.rng = rng;
    return st;
  },

  bake(g, env, st) {
    const { W, H, s } = env;
    const rng = makeRng(env.seed * 17 + 3);
    const { win } = st;
    // dusk sky: deep blue with a last rose glow near the ground
    g.fillStyle = linear(g, 0, win.y, 0, win.y + win.h, [[0, '#1a2a5a'], [0.6, '#3a4a7a'], [0.85, '#8a6a8a'], [1, '#c8a0a0']]);
    g.fillRect(0, 0, W, H);
    // snowy ground outside
    const gy = win.y + win.h * 0.78;
    // neighbour's house with warm windows
    const hx = win.x + win.w * 0.62, hw = win.w * 0.5, hy = gy - win.h * 0.22;
    g.fillStyle = css('#2a2a3a');
    g.fillRect(hx, hy, hw, gy - hy);
    g.fillStyle = css('#e8eef8');
    g.beginPath();
    g.moveTo(hx - 10 * s, hy + 2 * s);
    g.lineTo(hx + hw / 2, hy - win.h * 0.12);
    g.lineTo(hx + hw + 10 * s, hy + 2 * s);
    g.fill();
    for (const fx of [0.2, 0.62]) {
      g.fillStyle = css('#ffc060');
      g.fillRect(hx + hw * fx, hy + (gy - hy) * 0.3, hw * 0.2, (gy - hy) * 0.3);
      glow(g, hx + hw * (fx + 0.1), hy + (gy - hy) * 0.45, 30 * s, '#ffa040', 0.5);
    }
    // fir trees laden with snow
    for (let i = 0; i < 7; i++) {
      const tx = win.x + rng() * win.w, th = rng.range(0.25, 0.55) * win.h, tw = th * 0.42;
      const far = i < 4;
      const col = far ? '#2a3a4a' : '#1a2a2a';
      for (let k = 0; k < 4; k++) {
        const ty = gy - th * (0.15 + k * 0.22), w2 = tw * (1 - k * 0.2);
        g.fillStyle = css(col);
        g.beginPath();
        g.moveTo(tx - w2 / 2, ty + th * 0.2);
        g.lineTo(tx, ty - th * 0.22);
        g.lineTo(tx + w2 / 2, ty + th * 0.2);
        g.fill();
        g.fillStyle = css('#e8f0ff', far ? 0.6 : 0.85);
        g.beginPath();
        g.moveTo(tx - w2 / 2, ty + th * 0.2);
        g.lineTo(tx - w2 * 0.2, ty + th * 0.08);
        g.lineTo(tx + w2 * 0.1, ty + th * 0.14);
        g.lineTo(tx + w2 / 2, ty + th * 0.2);
        g.fill();
      }
    }
    g.fillStyle = linear(g, 0, gy, 0, win.y + win.h, [[0, '#c8d4f0'], [1, '#8a9ac8']]);
    g.fillRect(0, gy, W, H - gy);
    // street lamp with halo
    const lx = win.x + win.w * 0.2;
    g.fillStyle = css('#101018');
    g.fillRect(lx - 2 * s, gy - win.h * 0.5, 4 * s, win.h * 0.5);
    g.fillRect(lx - 6 * s, gy - win.h * 0.52, 12 * s, 10 * s);
    glow(g, lx, gy - win.h * 0.5, 60 * s, '#ffd890', 0.7);
    glowEllipse(g, lx, gy + 6 * s, 40 * s, 8 * s, '#ffd890', 0.4);
    // firebox interior (seen through the cut-out in the front layer)
    const o = fireOpening(st, s);
    g.fillStyle = linear(g, 0, o.y, 0, st.fire.y, [[0, '#050100'], [1, '#2a0e04']]);
    g.fillRect(o.x - 4, o.y - 4, o.w + 8, st.fire.y - o.y + 8);
    // soot-darkened firebricks
    for (let y = o.y; y < st.fire.y; y += 14 * s) {
      for (let x = o.x + ((y / (14 * s)) % 2 ? 0 : 14 * s); x < o.x + o.w; x += 28 * s) {
        g.fillStyle = css('#3a1a0e', 0.6);
        g.fillRect(x, y, 26 * s, 12 * s);
      }
    }
    env.grade(g);
  },

  bakeFront(g, env, st) {
    const { W, H, s, rng } = env;
    const { ceil, floorY, win } = st;
    // ----- ceiling with beams
    g.fillStyle = linear(g, 0, 0, 0, ceil, [[0, '#7a6448'], [1, '#a89070']]);
    g.fillRect(0, 0, W, ceil);
    const kTop = st.vy / (st.vy - ceil);
    for (let i = -12; i <= 12; i++) {
      const xw = W / 2 + i * 220 * s, bw = 30 * s;
      const a0 = W / 2 + (xw - W / 2) * kTop, a1 = W / 2 + (xw + bw - W / 2) * kTop;
      g.fillStyle = linear(g, 0, 0, 0, ceil, [[0, '#2a1a10'], [1, '#5a3a22']]);
      g.beginPath();
      g.moveTo(a0, 0);
      g.lineTo(a1, 0);
      g.lineTo(xw + bw, ceil);
      g.lineTo(xw, ceil);
      g.fill();
    }
    g.fillStyle = css('#f4ecd8');
    g.fillRect(0, ceil - 4 * s, W, 10 * s);
    g.fillStyle = css('#8a7a5a');
    g.fillRect(0, ceil + 6 * s, W, 2 * s);
    // ----- wallpaper: deep green with gold fleur pattern
    const wy0 = ceil + 8 * s, wy1 = floorY - 170 * s;
    g.fillStyle = linear(g, 0, wy0, 0, floorY, [[0, WALL], [1, darken(WALL, 0.25)]]);
    g.fillRect(0, wy0, W, floorY - wy0);
    g.fillStyle = css('#c8a860', 0.16);
    for (let y = wy0 + 26 * s, r = 0; y < wy1; y += 52 * s, r++) {
      for (let x = (r % 2) * 32 * s; x < W; x += 64 * s) {
        g.beginPath();
        g.moveTo(x, y - 14 * s);
        g.quadraticCurveTo(x + 9 * s, y - 2 * s, x, y + 10 * s);
        g.quadraticCurveTo(x - 9 * s, y - 2 * s, x, y - 14 * s);
        g.fill();
        g.fillRect(x - 6 * s, y + 2 * s, 12 * s, 2 * s);
      }
    }
    // vertical stripes between the motifs
    g.fillStyle = css('#ffffff', 0.03);
    for (let x = 16 * s; x < W; x += 32 * s) g.fillRect(x, wy0, 3 * s, wy1 - wy0);
    plaster(g, 0, wy0, W, wy1 - wy0, rng, s, '#ffffff', '#000000', 0.05, 60);
    // ----- wainscot
    g.fillStyle = linear(g, 0, wy1, 0, floorY, [[0, '#ece2cc'], [1, '#c8b898']]);
    g.fillRect(0, wy1, W, floorY - wy1);
    for (let x = 10 * s; x < W; x += 120 * s) {
      g.strokeStyle = css('#8a7a5a', 0.6);
      g.lineWidth = 2 * s;
      g.strokeRect(x + 10 * s, wy1 + 26 * s, 100 * s, floorY - wy1 - 50 * s);
      g.strokeStyle = css('#ffffff', 0.5);
      g.lineWidth = 1 * s;
      g.strokeRect(x + 12 * s, wy1 + 28 * s, 100 * s, floorY - wy1 - 50 * s);
    }
    g.fillStyle = linear(g, 0, wy1 - 8 * s, 0, wy1 + 4 * s, [[0, '#fff8e8'], [1, '#a89878']]);
    g.fillRect(0, wy1 - 8 * s, W, 12 * s);
    g.fillStyle = css('#4a3020');
    g.fillRect(0, floorY - 18 * s, W, 18 * s);
    // ----- floor + rug
    g.save();
    g.beginPath();
    g.rect(0, floorY, W, H - floorY);
    g.clip();
    plankFloor(g, env, floorY, st.vy, 38 * s, ['#8a5a32', '#5a3418'], { farDark: 0.5, nearDark: 0.25 });
    g.restore();
    drawRug(g, env, st);

    // ----- built-in bookshelves along the back wall (between fireplace and window)
    const bx0 = st.fire.x + st.fire.w / 2 + 50 * s, bx1 = win.x - 70 * s;
    if (bx1 - bx0 > 200 * s) drawShelves(g, env, st, bx0, bx1);
    // ----- sofa against the bookshelves
    drawSofa(g, env, st, W / 2, floorY + 40 * s, Math.min(W * 0.46, 720 * s));
    // ----- the window, curtains and window seat
    drawWindow(g, env, st);
    // ----- fireplace with painting above
    drawFireplace(g, env, st);
    // ----- armchair + floor lamp in the bottom-right corner
    drawArmchair(g, env, W - Math.max(150 * s, W * 0.08), H - 10 * s, s);
    drawFloorLamp(g, env, st);
    // ----- coffee table at the bottom with a mug of cocoa, book, plant
    drawCoffeeTable(g, env, st);
    // evening ambience: the room falls off into shadow away from fire and lamps
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = linear(g, 0, 0, 0, H, [[0, '#140a10', 0.5], [0.45, '#140a10', 0.22], [0.75, '#140a10', 0.12], [1, '#140a10', 0.4]]);
    g.fillRect(0, 0, W, H);
    g.fillStyle = linear(g, 0, 0, W, 0, [[0, '#140a10', 0], [0.5, '#140a10', 0.18], [1, '#140a10', 0.05]]);
    g.fillRect(0, 0, W, H);
    g.restore();
    env.grade(g);
  },

  update(dt, env, st) {
    const { s, t, rng } = env;
    for (const f of st.snow) {
      f.y += f.v * dt;
      f.x += Math.sin(t * 0.8 + f.ph) * 0.004 * dt;
      if (f.y > 1) { f.y = 0; f.x = rng(); }
    }
    const fr = st.fire;
    if (st.embers.length < 18 * env.pm + 2 && rng() < 0.25) {
      st.embers.push({ x: fr.x + rng.range(-40, 40) * s, y: fr.y - 40 * s, vx: rng.range(-10, 10) * s, vy: -rng.range(30, 60) * s, life: 0, max: rng.range(0.6, 1.4) });
    }
    for (let i = st.embers.length - 1; i >= 0; i--) {
      const e = st.embers[i];
      e.life += dt;
      e.x += (e.vx + Math.sin(t * 6 + i) * 10 * s) * dt;
      e.y += e.vy * dt;
      if (e.life > e.max) st.embers.splice(i, 1);
    }
    // cat: occasional tail flick, ear twitch, slow blink
    const c = st.cat;
    c.next -= dt;
    if (c.next <= 0) { c.flick = 1; c.next = rng.range(2.5, 7); }
    c.flick = Math.max(0, c.flick - dt * 1.4);
    c.earNext -= dt;
    if (c.earNext <= 0) { c.ear = 1; c.earNext = rng.range(4, 10); }
    c.ear = Math.max(0, c.ear - dt * 4);
    c.blinkNext -= dt;
    if (c.blinkNext <= 0) { c.blink = 1; c.blinkNext = rng.range(3, 8); }
    c.blink = Math.max(0, c.blink - dt * 1.2);
    if (st.mug) {
      st.steam.x = st.mug.x;
      st.steam.y = st.mug.y;
    }
    updateEmitter(st.steam, dt, rng, t);
  },

  drawMid(g, env, st) {
    const { s, t } = env;
    const fr = st.fire;
    drawFire(g, fr.x, fr.y - 18 * s, fr.w * 0.38, 120 * s, st.tongues, t, s);
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const e of st.embers) {
      g.fillStyle = css('#ffb040', 1 - e.life / e.max);
      g.fillRect(e.x, e.y, 2.2 * s, 2.2 * s);
    }
    g.restore();
    // snow outside
    const { win } = st;
    g.save();
    g.beginPath();
    g.rect(win.x, win.y, win.w, win.h);
    g.clip();
    g.fillStyle = css(env.nc('#f4f8ff'), 0.9);
    for (const f of st.snow) {
      const x = win.x + f.x * win.w, y = win.y + f.y * win.h;
      g.beginPath();
      g.arc(x, y, f.r * s, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  },

  drawTop(g, env, st) {
    const { s, t } = env;
    const fr = st.fire;
    const fl = 0.9 + 0.1 * Math.sin(t * 7) * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 13);
    // firelight spilling into the room
    glow(g, fr.x, fr.y - 60 * s, 520 * s * fl, '#ff7a20', 0.26);
    glowEllipse(g, fr.x + 80 * s, st.floorY + 60 * s, 360 * s * fl, 70 * s, '#ff8a30', 0.22);
    // candles on the mantel
    for (const c of st.candles || []) candleFlame(g, c.x, c.y, 10 * s, c.ph, t, 0.8);
    // the cat warming itself by the fire
    drawCat(g, env, st);
    // floor lamp
    const l = st.lamp;
    glow(g, l.x, l.y + 10 * s, 330 * s, '#ffb060', 0.3);
    glow(g, l.x, l.y + 30 * s, 40 * s, '#fff0c0', 0.55, true);
    // cocoa steam
    drawEmitter(g, st.steam, env.nc('#ffffff'), 0.3);
    // ceiling lamp glow
    glow(g, env.W / 2, st.ceil + 20 * s, 380 * s, '#ffc070', 0.18);
  },
};

// ---------------------------------------------------------------------------

function fireOpening(st, s) {
  const f = st.fire;
  const w = f.w * 0.6, h = 150 * s;
  return { x: f.x - w / 2, y: f.y - h, w, h };
}

function drawFireplace(g, env, st) {
  const { s, rng } = env;
  const f = st.fire;
  const x0 = f.x - f.w / 2, x1 = f.x + f.w / 2;
  const top = st.floorY - 250 * s;
  // chimney breast (plastered, slightly lighter) up to the ceiling
  g.fillStyle = linear(g, x0 - 20 * s, 0, x1 + 20 * s, 0, [[0, darken(WALL, 0.25)], [0.5, lighten(WALL, 0.05)], [1, darken(WALL, 0.35)]]);
  g.fillRect(x0 - 20 * s, st.ceil + 8 * s, f.w + 40 * s, top - st.ceil);
  // painting above the mantel: winter landscape in a gilt frame
  const pw = f.w * 0.72, ph = Math.min(150 * s, (top - st.ceil) * 0.55);
  const px = f.x - pw / 2, py = top - 50 * s - ph;
  if (py > st.ceil + 20 * s) {
    g.fillStyle = css('#000', 0.35);
    g.fillRect(px + 8 * s, py + 10 * s, pw, ph);
    g.fillStyle = linear(g, px, py, px + pw, py + ph, [[0, '#f0d080'], [0.5, '#8a6a20'], [1, '#d8b050']]);
    g.fillRect(px - 10 * s, py - 10 * s, pw + 20 * s, ph + 20 * s);
    g.fillStyle = linear(g, 0, py, 0, py + ph, [[0, '#e8a878'], [0.5, '#c8b8c8'], [1, '#e8ecf4']]);
    g.fillRect(px, py, pw, ph);
    g.fillStyle = css('#6a7a9a');
    g.beginPath();
    g.moveTo(px, py + ph * 0.7);
    g.lineTo(px + pw * 0.3, py + ph * 0.35);
    g.lineTo(px + pw * 0.55, py + ph * 0.6);
    g.lineTo(px + pw * 0.75, py + ph * 0.42);
    g.lineTo(px + pw, py + ph * 0.65);
    g.lineTo(px + pw, py + ph);
    g.lineTo(px, py + ph);
    g.fill();
    g.fillStyle = css('#f4f8ff');
    g.fillRect(px, py + ph * 0.78, pw, ph * 0.22);
    for (let i = 0; i < 5; i++) {
      const tx = px + pw * (0.1 + i * 0.2), th = ph * rng.range(0.2, 0.35);
      g.fillStyle = css('#2a3a3a');
      g.beginPath();
      g.moveTo(tx - th * 0.25, py + ph * 0.85);
      g.lineTo(tx, py + ph * 0.85 - th);
      g.lineTo(tx + th * 0.25, py + ph * 0.85);
      g.fill();
    }
    g.fillStyle = css('#ffd070', 0.8);
    g.fillRect(px + pw * 0.62, py + ph * 0.7, 5 * s, 4 * s);
    // picture light
    g.fillStyle = css('#c8a040');
    g.fillRect(f.x - 40 * s, py - 22 * s, 80 * s, 8 * s);
    glowEllipse(g, f.x, py + 10 * s, pw * 0.5, 30 * s, '#ffe0a0', 0.25);
  }
  // stone surround
  g.fillStyle = css('#8a8070');
  g.fillRect(x0, top, f.w, f.y - top);
  for (let y = top; y < f.y; y += 24 * s) {
    let x = x0 + (((y / (24 * s)) | 0) % 2 ? -20 * s : 0);
    while (x < x1) {
      const w = rng.range(34, 56) * s;
      const sx = Math.max(x, x0), ex = Math.min(x + w, x1);
      g.fillStyle = linear(g, 0, y, 0, y + 22 * s, [[0, mix('#b8ac98', '#8a7e6a', rng())], [1, mix('#7a6e5a', '#5a5040', rng())]]);
      roundRect(g, sx + 1.5 * s, y + 1.5 * s, ex - sx - 3 * s, 21 * s, 5 * s);
      g.fill();
      x += w;
    }
  }
  // opening (cut out; flames live behind)
  const o = fireOpening(st, s);
  g.fillStyle = radial(g, f.x, o.y, 0, o.w * 0.7, [[0, '#000000', 0.6], [1, '#000000', 0]]);
  g.fillRect(o.x - 30 * s, o.y - 60 * s, o.w + 60 * s, 100 * s);
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  g.beginPath();
  g.moveTo(o.x, f.y);
  g.lineTo(o.x, o.y + 30 * s);
  g.quadraticCurveTo(f.x, o.y - 24 * s, o.x + o.w, o.y + 30 * s);
  g.lineTo(o.x + o.w, f.y);
  g.closePath();
  g.fill();
  g.restore();
  // logs and grate in front of the flames
  for (const [dx, a, dy] of [[-22, 0.14, 0], [22, -0.12, 0], [0, 0.02, -12]]) {
    g.save();
    g.translate(f.x + dx * s, f.y - 20 * s + dy * s);
    g.rotate(a);
    g.fillStyle = linear(g, 0, -10 * s, 0, 10 * s, [[0, '#7a4a28'], [1, '#2a140a']]);
    roundRect(g, -55 * s, -10 * s, 110 * s, 20 * s, 10 * s);
    g.fill();
    g.fillStyle = css('#d8884a');
    g.beginPath();
    g.ellipse(55 * s, 0, 4 * s, 10 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = css('#ff6a1a', 0.6);
    g.fillRect(-40 * s, 6 * s, 80 * s, 3 * s);
    g.restore();
  }
  g.fillStyle = css('#1a1a1a');
  g.fillRect(o.x + 8 * s, f.y - 8 * s, o.w - 16 * s, 6 * s);
  for (let k = 0; k < 6; k++) g.fillRect(o.x + 14 * s + k * (o.w - 28 * s) / 5, f.y - 26 * s, 4 * s, 20 * s);
  // mantel shelf
  g.fillStyle = linear(g, 0, top - 26 * s, 0, top, [[0, '#8a5a32'], [1, WOOD_D]]);
  g.fillRect(x0 - 30 * s, top - 24 * s, f.w + 60 * s, 26 * s);
  woodGrain(g, x0 - 30 * s, top - 24 * s, f.w + 60 * s, 26 * s, rng, '#1a0a04', s);
  g.fillStyle = css('#000', 0.3);
  g.fillRect(x0 - 10 * s, top + 2 * s, f.w + 20 * s, 10 * s);
  // mantel decorations: candles, little clock, framed photo, pine sprigs
  st.candles = [];
  for (const dx of [-0.42, 0.38]) {
    const cx = f.x + dx * f.w;
    g.fillStyle = linear(g, cx - 8 * s, 0, cx + 8 * s, 0, [[0, '#c8a040'], [0.4, '#f8e08a'], [1, '#7a5418']]);
    g.fillRect(cx - 3 * s, top - 48 * s, 6 * s, 24 * s);
    g.fillRect(cx - 10 * s, top - 28 * s, 20 * s, 4 * s);
    g.fillStyle = css('#f4ecd8');
    g.fillRect(cx - 4 * s, top - 74 * s, 8 * s, 26 * s);
    st.candles.push({ x: cx, y: top - 74 * s, ph: rng() * 6 });
  }
  g.fillStyle = css('#2a1a10');
  g.fillRect(f.x - 70 * s, top - 64 * s, 44 * s, 40 * s);
  g.fillStyle = css('#e8d8b8');
  g.fillRect(f.x - 64 * s, top - 58 * s, 32 * s, 28 * s);
  g.fillStyle = css('#8a6a5a');
  g.beginPath();
  g.arc(f.x - 48 * s, top - 48 * s, 7 * s, 0, Math.PI * 2);
  g.fill();
  g.fillRect(f.x - 56 * s, top - 40 * s, 16 * s, 10 * s);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = css(mix('#1a4a2a', '#3a6a3a', rng()));
    g.lineWidth = 2 * s;
    const sx = f.x + rng.range(-10, 60) * s;
    g.beginPath();
    g.moveTo(sx, top - 26 * s);
    g.lineTo(sx + rng.range(-18, 18) * s, top - 26 * s - rng.range(6, 20) * s);
    g.stroke();
  }
  g.fillStyle = css('#c82a2a');
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.arc(f.x + rng.range(0, 50) * s, top - 30 * s - rng.range(0, 8) * s, 3 * s, 0, Math.PI * 2);
    g.fill();
  }
  // hearth
  g.fillStyle = linear(g, 0, f.y, 0, f.y + 20 * s, [[0, '#7a7060'], [1, '#4a4038']]);
  g.fillRect(x0 - 40 * s, f.y, f.w + 80 * s, 18 * s);
  // fire tools stand
  const tx = x1 + 22 * s;
  g.strokeStyle = css('#1a1a1a');
  g.lineWidth = 3 * s;
  for (const dx of [-6, 0, 6]) {
    g.beginPath();
    g.moveTo(tx + dx * s, f.y - 110 * s);
    g.lineTo(tx + dx * 1.4 * s, f.y);
    g.stroke();
  }
  g.fillStyle = css('#c8a040');
  g.beginPath();
  g.arc(tx, f.y - 114 * s, 6 * s, 0, Math.PI * 2);
  g.fill();
  // log basket
  const lb = x0 - 60 * s;
  if (lb > 20 * s) {
    g.fillStyle = css('#6a4a2a');
    roundRect(g, lb - 30 * s, f.y - 40 * s, 60 * s, 44 * s, 8 * s);
    g.fill();
    for (let k = 0; k < 4; k++) {
      g.fillStyle = css('#8a5a32');
      g.beginPath();
      g.ellipse(lb - 18 * s + k * 12 * s, f.y - 44 * s, 6 * s, 6 * s, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = css('#d8a870');
      g.beginPath();
      g.arc(lb - 18 * s + k * 12 * s, f.y - 44 * s, 3 * s, 0, Math.PI * 2);
      g.fill();
    }
  }
}

function drawShelves(g, env, st, x0, x1) {
  const { s, rng } = env;
  const top = st.ceil + 20 * s, bot = st.floorY - 6 * s;
  g.fillStyle = linear(g, 0, top, 0, bot, [[0, '#4a2a16'], [1, '#2a160a']]);
  g.fillRect(x0, top, x1 - x0, bot - top);
  const n = Math.max(2, Math.round((x1 - x0) / (240 * s)));
  const bw = (x1 - x0) / n;
  const rows = 6;
  const rh = (bot - top - 20 * s) / rows;
  for (let c = 0; c < n; c++) {
    const bx = x0 + c * bw;
    g.fillStyle = css('#1a0c06');
    g.fillRect(bx + 10 * s, top + 10 * s, bw - 20 * s, bot - top - 20 * s);
    for (let r = 0; r < rows; r++) {
      const sy = top + 10 * s + (r + 1) * rh;
      drawBooks(g, bx + 14 * s, bx + bw - 14 * s, sy - 4 * s, rh * 0.82, rng, s);
      if (rng() < 0.2) drawPottedPlant(g, bx + rng.range(0.3, 0.7) * bw, sy - rh * 0.3, rh * 0.6, rng, { pot: '#d8d0c0', leaves: 8 });
      g.fillStyle = linear(g, 0, sy - 4 * s, 0, sy + 6 * s, [[0, '#8a5a32'], [1, WOOD_D]]);
      g.fillRect(bx + 8 * s, sy - 4 * s, bw - 16 * s, 10 * s);
    }
    g.fillStyle = linear(g, bx, 0, bx + 12 * s, 0, [[0, '#2a160a'], [0.5, '#7a4a28'], [1, '#2a160a']]);
    g.fillRect(bx, top, 12 * s, bot - top);
  }
  g.fillStyle = linear(g, x1 - 12 * s, 0, x1, 0, [[0, '#2a160a'], [0.5, '#7a4a28'], [1, '#2a160a']]);
  g.fillRect(x1 - 12 * s, top, 12 * s, bot - top);
  g.fillStyle = css('#000', 0.25);
  g.fillRect(x0, top, x1 - x0, 20 * s);
}

function drawSofa(g, env, st, x, footY, w) {
  const { s } = env;
  const h = 170 * s;
  const col = '#8a2a22';
  const x0 = x - w / 2;
  g.fillStyle = css('#000', 0.35);
  g.beginPath();
  g.ellipse(x, footY, w * 0.55, 18 * s, 0, 0, Math.PI * 2);
  g.fill();
  // back
  g.fillStyle = linear(g, 0, footY - h, 0, footY - h * 0.4, [[0, lighten(col, 0.1)], [1, darken(col, 0.3)]]);
  roundRect(g, x0 + 30 * s, footY - h, w - 60 * s, h * 0.6, 26 * s);
  g.fill();
  // cushions
  const nc = 3;
  for (let i = 0; i < nc; i++) {
    const cw = (w - 120 * s) / nc;
    g.fillStyle = linear(g, 0, footY - h * 0.5, 0, footY - h * 0.25, [[0, lighten(col, 0.15)], [1, darken(col, 0.2)]]);
    roundRect(g, x0 + 60 * s + i * cw + 3 * s, footY - h * 0.52, cw - 6 * s, h * 0.26, 14 * s);
    g.fill();
  }
  // throw pillows
  for (const [dx, c] of [[0.2, '#e8c860'], [0.78, '#2a5a6a']]) {
    g.fillStyle = css(c);
    g.save();
    g.translate(x0 + w * dx, footY - h * 0.6);
    g.rotate(dx < 0.5 ? -0.15 : 0.15);
    roundRect(g, -34 * s, -32 * s, 68 * s, 60 * s, 14 * s);
    g.fill();
    g.restore();
  }
  // arms
  for (const ax of [x0, x0 + w - 70 * s]) {
    g.fillStyle = linear(g, ax, 0, ax + 70 * s, 0, [[0, darken(col, 0.3)], [0.5, lighten(col, 0.1)], [1, darken(col, 0.35)]]);
    roundRect(g, ax, footY - h * 0.7, 70 * s, h * 0.62, 30 * s);
    g.fill();
  }
  // base + legs
  g.fillStyle = linear(g, 0, footY - h * 0.28, 0, footY - 12 * s, [[0, darken(col, 0.15)], [1, darken(col, 0.5)]]);
  g.fillRect(x0 + 10 * s, footY - h * 0.28, w - 20 * s, h * 0.2);
  g.fillStyle = css(WOOD_D);
  for (const lx of [x0 + 24 * s, x0 + w - 34 * s]) g.fillRect(lx, footY - 14 * s, 10 * s, 14 * s);
  // knitted throw over the arm
  g.fillStyle = css('#e8e0cc');
  g.beginPath();
  g.moveTo(x0 + w - 70 * s, footY - h * 0.7);
  g.lineTo(x0 + w - 10 * s, footY - h * 0.68);
  g.lineTo(x0 + w - 18 * s, footY - h * 0.2);
  g.lineTo(x0 + w - 62 * s, footY - h * 0.25);
  g.fill();
  g.strokeStyle = css('#a89878', 0.6);
  g.lineWidth = 1.2 * s;
  for (let k = 0; k < 6; k++) {
    g.beginPath();
    g.moveTo(x0 + w - 66 * s + k * 8 * s, footY - h * 0.69);
    g.lineTo(x0 + w - 60 * s + k * 7 * s, footY - h * 0.24);
    g.stroke();
  }
}

function drawWindow(g, env, st) {
  const { s, rng } = env;
  const { win } = st;
  const fw = 14 * s;
  // deep reveal + white frame
  g.fillStyle = css('#e8e0d0');
  g.fillRect(win.x - fw, win.y - fw, win.w + fw * 2, win.h + fw * 2);
  g.clearRect(win.x, win.y, win.w, win.h);
  g.fillStyle = css('#a8c0e8', 0.06);
  g.fillRect(win.x, win.y, win.w, win.h);
  // muntins
  g.fillStyle = css('#f4f0e8');
  g.fillRect(win.cx - 4 * s, win.y, 8 * s, win.h);
  for (const f of [0.33, 0.66]) g.fillRect(win.x, win.y + win.h * f - 3 * s, win.w, 6 * s);
  // frost in the corners
  for (const [cx, cy] of [[win.x, win.y + win.h], [win.x + win.w, win.y + win.h], [win.x, win.y]]) {
    g.fillStyle = radial(g, cx, cy, 0, win.w * 0.3, [[0, '#ffffff', 0.5], [1, '#ffffff', 0]]);
    g.fillRect(cx - win.w * 0.3, cy - win.w * 0.3, win.w * 0.6, win.w * 0.6);
  }
  // snow on the outside sill
  g.fillStyle = css('#f8fbff');
  roundRect(g, win.x, win.y + win.h - 10 * s, win.w, 12 * s, 5 * s);
  g.fill();
  // window seat with cushions
  const sy = win.y + win.h + fw;
  g.fillStyle = linear(g, 0, sy, 0, sy + 16 * s, [[0, '#f4ece0'], [1, '#b8a888']]);
  g.fillRect(win.x - 40 * s, sy, win.w + 80 * s, 16 * s);
  g.fillStyle = linear(g, 0, sy + 16 * s, 0, st.floorY, [[0, '#d8ccb4'], [1, '#a89878']]);
  g.fillRect(win.x - 34 * s, sy + 16 * s, win.w + 68 * s, st.floorY - sy - 16 * s);
  g.fillStyle = css('#2a5a6a');
  roundRect(g, win.x - 20 * s, sy - 22 * s, win.w + 40 * s, 24 * s, 10 * s);
  g.fill();
  g.fillStyle = css('#e8c860');
  g.save();
  g.translate(win.x + 30 * s, sy - 40 * s);
  g.rotate(-0.2);
  roundRect(g, -28 * s, -26 * s, 56 * s, 50 * s, 12 * s);
  g.fill();
  g.restore();
  // a stack of books and a candle lantern on the seat
  drawBooks(g, win.x + win.w - 70 * s, win.x + win.w - 20 * s, sy - 20 * s, 40 * s, rng, s);
  // curtains on a rod
  const rodY = win.y - 40 * s;
  g.fillStyle = css('#3a2a1a');
  g.fillRect(win.x - 90 * s, rodY - 3 * s, win.w + 180 * s, 6 * s);
  for (const sd of [-1, 1]) {
    const cx = sd < 0 ? win.x - 30 * s : win.x + win.w + 30 * s;
    const cw = 80 * s;
    const bottom = st.floorY - 4 * s;
    g.fillStyle = linear(g, cx - cw / 2, 0, cx + cw / 2, 0, [[0, '#5a1a1a'], [0.3, '#a83a32'], [0.55, '#6a1e1a'], [0.8, '#a83a32'], [1, '#4a1410']]);
    g.beginPath();
    g.moveTo(cx - cw / 2, rodY);
    g.lineTo(cx + cw / 2, rodY);
    g.quadraticCurveTo(cx + sd * cw * 0.1, (rodY + bottom) / 2, cx + cw / 2 + sd * 6 * s, bottom);
    g.lineTo(cx - cw / 2 - sd * 6 * s, bottom);
    g.quadraticCurveTo(cx - sd * cw * 0.2, (rodY + bottom) / 2, cx - cw / 2, rodY);
    g.fill();
    // tie-back
    g.fillStyle = css('#c8a040');
    g.fillRect(cx - cw * 0.3, (rodY + bottom) * 0.55, cw * 0.6, 6 * s);
    // rings
    for (let k = 0; k < 4; k++) {
      g.strokeStyle = css('#c8a040');
      g.lineWidth = 2 * s;
      g.beginPath();
      g.arc(cx - cw / 2 + 10 * s + k * (cw - 20 * s) / 3, rodY, 5 * s, 0, Math.PI * 2);
      g.stroke();
    }
  }
  g.fillStyle = css('#c8a040');
  for (const ex of [win.x - 92 * s, win.x + win.w + 88 * s]) {
    g.beginPath();
    g.arc(ex, rodY, 7 * s, 0, Math.PI * 2);
    g.fill();
  }
}

function drawRug(g, env, st) {
  const { W, H, s } = env;
  const y0 = st.floorY + 50 * s;
  const cx = W / 2;
  const k = (H - st.vy) / (y0 - st.vy);
  const hw = W * 0.36;
  const quad = (inset, col) => {
    const a = hw - inset, b = (hw - inset) * k * 0.92;
    const yt = y0 + inset * 0.4, yb = H + 40 * s - inset * 0.5;
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(cx - a, yt);
    g.lineTo(cx + a, yt);
    g.lineTo(cx + b, yb);
    g.lineTo(cx - b, yb);
    g.closePath();
    g.fill();
  };
  g.fillStyle = css('#000', 0.3);
  quad(-6 * s, css('#000000', 0.3));
  quad(0, css('#5a1412'));
  quad(14 * s, css('#1a2a4a'));
  quad(30 * s, css('#b88a40'));
  quad(36 * s, css('#6a1c18'));
  quad(70 * s, css('#7a2420'));
  // medallion motifs
  g.fillStyle = css('#e8c890', 0.35);
  for (let i = -4; i <= 4; i++) {
    for (let j = 0; j < 4; j++) {
      const yy = y0 + 50 * s + j * (H - y0) * 0.28;
      const t = (yy - st.vy) / (y0 - st.vy);
      const xx = cx + i * 90 * s * t;
      g.beginPath();
      g.moveTo(xx, yy - 10 * s * t);
      g.lineTo(xx + 16 * s * t, yy);
      g.lineTo(xx, yy + 10 * s * t);
      g.lineTo(xx - 16 * s * t, yy);
      g.fill();
    }
  }
  // fringe on the far edge
  g.strokeStyle = css('#e8dcc0', 0.7);
  g.lineWidth = 1 * s;
  for (let x = cx - hw; x < cx + hw; x += 6 * s) {
    g.beginPath();
    g.moveTo(x, y0);
    g.lineTo(x, y0 - 8 * s);
    g.stroke();
  }
}

function drawArmchair(g, env, x, footY, s) {
  const col = '#2a4a5a';
  g.fillStyle = css('#000', 0.35);
  g.beginPath();
  g.ellipse(x, footY, 170 * s, 22 * s, 0, 0, Math.PI * 2);
  g.fill();
  // wingback seen from the front-left
  g.fillStyle = linear(g, x - 120 * s, 0, x + 120 * s, 0, [[0, lighten(col, 0.15)], [1, darken(col, 0.4)]]);
  roundRect(g, x - 110 * s, footY - 330 * s, 220 * s, 220 * s, 40 * s);
  g.fill();
  for (const sd of [-1, 1]) {
    g.fillStyle = linear(g, 0, footY - 230 * s, 0, footY - 60 * s, [[0, lighten(col, 0.1)], [1, darken(col, 0.3)]]);
    roundRect(g, x + sd * 115 * s - 40 * s, footY - 230 * s, 80 * s, 180 * s, 30 * s);
    g.fill();
  }
  g.fillStyle = linear(g, 0, footY - 150 * s, 0, footY - 60 * s, [[0, lighten(col, 0.2)], [1, darken(col, 0.2)]]);
  roundRect(g, x - 90 * s, footY - 150 * s, 180 * s, 70 * s, 20 * s);
  g.fill();
  g.fillStyle = css('#1a0c06');
  for (const lx of [-100, 90]) g.fillRect(x + lx * s, footY - 50 * s, 12 * s, 50 * s);
  // tartan blanket
  g.fillStyle = css('#8a1a1a');
  g.beginPath();
  g.moveTo(x - 60 * s, footY - 160 * s);
  g.lineTo(x + 30 * s, footY - 150 * s);
  g.lineTo(x + 40 * s, footY - 40 * s);
  g.lineTo(x - 50 * s, footY - 50 * s);
  g.fill();
  g.strokeStyle = css('#1a3a1a', 0.7);
  g.lineWidth = 4 * s;
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    g.moveTo(x - 56 * s + k * 24 * s, footY - 158 * s);
    g.lineTo(x - 46 * s + k * 24 * s, footY - 48 * s);
    g.moveTo(x - 60 * s, footY - 140 * s + k * 26 * s);
    g.lineTo(x + 34 * s, footY - 130 * s + k * 26 * s);
    g.stroke();
  }
}

function drawFloorLamp(g, env, st) {
  const { s } = env;
  const l = st.lamp;
  const foot = env.H - 40 * s;
  g.strokeStyle = css('#2a2016');
  g.lineWidth = 5 * s;
  g.beginPath();
  g.moveTo(l.x, foot);
  g.lineTo(l.x, l.y + 50 * s);
  g.stroke();
  g.fillStyle = css('#2a2016');
  g.beginPath();
  g.ellipse(l.x, foot, 34 * s, 8 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, 0, l.y, 0, l.y + 60 * s, [[0, '#fff0c8'], [1, '#f0b860']]);
  g.beginPath();
  g.moveTo(l.x - 34 * s, l.y);
  g.lineTo(l.x + 34 * s, l.y);
  g.lineTo(l.x + 56 * s, l.y + 60 * s);
  g.lineTo(l.x - 56 * s, l.y + 60 * s);
  g.closePath();
  g.fill();
  g.fillStyle = css('#c88a40', 0.5);
  g.fillRect(l.x - 56 * s, l.y + 56 * s, 112 * s, 4 * s);
}

function drawCoffeeTable(g, env, st) {
  const { W, H, s, rng } = env;
  const x = W / 2 + (st.portrait ? 0 : -W * 0.12), y = H - 30 * s;
  g.fillStyle = css('#000', 0.35);
  g.fillRect(x - 230 * s, y + 10 * s, 460 * s, 30 * s);
  g.fillStyle = linear(g, 0, y - 20 * s, 0, y + 20 * s, [[0, '#8a5a32'], [1, '#3a2010']]);
  g.fillRect(x - 240 * s, y - 20 * s, 480 * s, 22 * s);
  woodGrain(g, x - 240 * s, y - 20 * s, 480 * s, 22 * s, rng, '#1a0a04', s);
  g.fillStyle = css('#2a160a');
  g.fillRect(x - 240 * s, y + 2 * s, 480 * s, 50 * s);
  // mug of cocoa
  const mx = x + 120 * s, my = y - 20 * s;
  g.fillStyle = linear(g, mx - 22 * s, 0, mx + 22 * s, 0, [[0, '#a8282a'], [0.4, '#e84a3a'], [1, '#7a1a1a']]);
  roundRect(g, mx - 22 * s, my - 46 * s, 44 * s, 46 * s, 6 * s);
  g.fill();
  g.strokeStyle = css('#a8282a');
  g.lineWidth = 6 * s;
  g.beginPath();
  g.arc(mx + 26 * s, my - 24 * s, 12 * s, -1.2, 1.2);
  g.stroke();
  g.fillStyle = css('#4a2010');
  g.beginPath();
  g.ellipse(mx, my - 45 * s, 20 * s, 5 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#ffffff');
  for (const [dx, dy] of [[-6, -1], [4, 1], [8, -2]]) {
    g.fillRect(mx + dx * s - 3 * s, my - 47 * s + dy * s, 6 * s, 5 * s);
  }
  st.mug = { x: mx, y: my - 50 * s };
  // open book face down
  g.fillStyle = css('#1a3a5a');
  g.beginPath();
  g.moveTo(x - 140 * s, y - 20 * s);
  g.lineTo(x - 90 * s, y - 34 * s);
  g.lineTo(x - 40 * s, y - 20 * s);
  g.lineTo(x - 90 * s, y - 24 * s);
  g.fill();
  g.fillStyle = css('#f4ecd8');
  g.fillRect(x - 136 * s, y - 22 * s, 92 * s, 3 * s);
  // bowl of clementines
  for (let i = 0; i < 5; i++) {
    g.fillStyle = radial(g, x + 20 * s + i * 14 * s - 3 * s, y - 32 * s - (i % 2) * 6 * s, 0, 12 * s, [[0, '#ffb040'], [1, '#d86a10']]);
    g.beginPath();
    g.arc(x + 20 * s + i * 14 * s, y - 28 * s - (i % 2) * 6 * s, 9 * s, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = linear(g, 0, y - 32 * s, 0, y - 20 * s, [[0, '#e8e0d0'], [1, '#a89878']]);
  g.beginPath();
  g.ellipse(x + 48 * s, y - 24 * s, 46 * s, 10 * s, 0, 0, Math.PI);
  g.fill();
}

function drawCat(g, env, st) {
  const { s, t } = env;
  const c = st.cat;
  const fr = st.fire;
  // sits on the hearth rug, facing the fire (to the left)
  const x = fr.x + fr.w * 0.5 + 80 * s, y = st.floorY + 90 * s;
  const u = s * 1.35;
  const fur = env.nc('#4a4440'), furD = env.nc('#24201e'), rim = env.nc('#ffa050');
  const breathe = Math.sin(t * 1.8) * 0.8 * u;
  // shadow
  g.fillStyle = css('#000', 0.35);
  g.beginPath();
  g.ellipse(x + 10 * u, y + 2 * u, 46 * u, 8 * u, 0, 0, Math.PI * 2);
  g.fill();
  // tail: lies on the floor curling round, the tip lifts and flicks
  const fl = c.flick > 0 ? Math.sin((1 - c.flick) * Math.PI * 3) * c.flick : 0;
  const sway = Math.sin(t * 0.9) * 0.15;
  const tx = x + 38 * u, ty = y - 4 * u;
  const tipX = tx + 30 * u + Math.cos(sway + fl * 1.2) * 4 * u, tipY = ty - 6 * u - (0.3 + Math.abs(fl)) * 22 * u;
  g.strokeStyle = css(furD);
  g.lineCap = 'round';
  g.lineWidth = 9 * u;
  g.beginPath();
  g.moveTo(x + 20 * u, y - 6 * u);
  g.quadraticCurveTo(tx + 20 * u, ty + 6 * u, tipX, tipY);
  g.stroke();
  g.strokeStyle = css(fur);
  g.lineWidth = 7 * u;
  g.stroke();
  // body (pear shape, sitting)
  g.fillStyle = linear(g, x - 30 * u, 0, x + 34 * u, 0, [[0, lighten(fur, 0.25)], [0.5, fur], [1, furD]]);
  g.beginPath();
  g.moveTo(x - 14 * u, y);
  g.bezierCurveTo(x - 34 * u, y - 4 * u, x - 30 * u, y - 46 * u - breathe, x - 14 * u, y - 62 * u - breathe);
  g.bezierCurveTo(x + 4 * u, y - 72 * u, x + 36 * u, y - 40 * u, x + 32 * u, y - 4 * u);
  g.closePath();
  g.fill();
  // tabby stripes
  g.strokeStyle = css(furD, 0.6);
  g.lineWidth = 3 * u;
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    g.moveTo(x + 4 * u + k * 6 * u, y - 52 * u + k * 10 * u);
    g.quadraticCurveTo(x + 14 * u + k * 5 * u, y - 46 * u + k * 10 * u, x + 22 * u + k * 3 * u, y - 50 * u + k * 12 * u);
    g.stroke();
  }
  // firelight rim on the left
  g.strokeStyle = css(rim, 0.55 + 0.15 * Math.sin(t * 7));
  g.lineWidth = 2.5 * u;
  g.beginPath();
  g.moveTo(x - 14 * u, y);
  g.bezierCurveTo(x - 34 * u, y - 4 * u, x - 30 * u, y - 46 * u - breathe, x - 14 * u, y - 62 * u - breathe);
  g.stroke();
  // front paws
  g.fillStyle = css(lighten(fur, 0.35));
  g.beginPath();
  g.ellipse(x - 18 * u, y - 2 * u, 8 * u, 4 * u, 0, 0, Math.PI * 2);
  g.ellipse(x - 6 * u, y - 1 * u, 8 * u, 4 * u, 0, 0, Math.PI * 2);
  g.fill();
  // head (profile, facing left)
  const hx = x - 18 * u, hy = y - 72 * u - breathe;
  g.fillStyle = css(fur);
  g.beginPath();
  g.ellipse(hx, hy, 17 * u, 15 * u, 0, 0, Math.PI * 2);
  g.fill();
  // muzzle
  g.fillStyle = css(lighten(fur, 0.3));
  g.beginPath();
  g.ellipse(hx - 13 * u, hy + 5 * u, 8 * u, 6 * u, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css(env.nc('#d88a8a'));
  g.beginPath();
  g.arc(hx - 20 * u, hy + 2 * u, 2 * u, 0, Math.PI * 2);
  g.fill();
  // ears (one twitches)
  const tw = c.ear > 0 ? Math.sin(c.ear * Math.PI * 4) * 0.25 : 0;
  for (const [ex, rot] of [[-6, -0.25 + tw], [8, 0.15]]) {
    g.save();
    g.translate(hx + ex * u, hy - 10 * u);
    g.rotate(rot);
    g.fillStyle = css(ex < 0 ? fur : furD);
    g.beginPath();
    g.moveTo(-7 * u, 2 * u);
    g.lineTo(0, -15 * u);
    g.lineTo(7 * u, 2 * u);
    g.fill();
    g.fillStyle = css(env.nc('#c87a7a'), 0.7);
    g.beginPath();
    g.moveTo(-3.5 * u, 0);
    g.lineTo(0, -9 * u);
    g.lineTo(3.5 * u, 0);
    g.fill();
    g.restore();
  }
  // eye: content half-closed slow blink
  const open = c.blink > 0 ? Math.abs(Math.cos(c.blink * Math.PI)) : 1;
  g.fillStyle = css(env.nc('#c8d040'));
  g.beginPath();
  g.ellipse(hx - 8 * u, hy - 2 * u, 3.4 * u, 2.6 * u * open * 0.7 + 0.2 * u, -0.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#000');
  g.fillRect(hx - 8.6 * u, hy - 2 * u - 2 * u * open * 0.6, 1.2 * u, 4 * u * open * 0.6 + 0.3 * u);
  glow(g, hx - 9 * u, hy - 3 * u, 4 * u, '#ffe0a0', 0.4 * open, true);
  // whiskers
  g.strokeStyle = css('#ffffff', 0.5);
  g.lineWidth = 0.8 * u;
  for (const dy of [3, 6]) {
    g.beginPath();
    g.moveTo(hx - 16 * u, hy + dy * u);
    g.lineTo(hx - 34 * u, hy + (dy - 3) * u * 1.4);
    g.stroke();
  }
}
