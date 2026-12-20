// Neighbourhood bar at night.
// back  = ceiling with string lights, panelled wall, mirrored back bar with
//         rows of backlit bottles, brick side wall with dartboard and
//         framed posters;
// mid   = the bartender polishing a glass;
// front = the long wooden counter, brass rail, stools, plank floor, jukebox;
// top   = neon beer signs, pendant lamps with light cones, string-light
//         bulbs, jukebox lights, drifting haze, bottle glints.

import {
  css, mix, lighten, darken, linear, radial, glow, glowEllipse, roundRect, catenary, plaster, woodGrain,
  plankFloor, brickWall, drawBottle, makeNeonSprite, drawSprite, puff, makeConeSprite, drawConeSprite,
} from './kit.js';

const WOOD = '#5a2e16';
const WOOD_D = '#2a140a';
const BRASS = ['#6a4a14', '#f8e08a', '#c8962a', '#7a5418'];
const BOTTLE_COLS = ['#d8902a', '#3a7a2a', '#e8d4a0', '#8a2a1a', '#c86a1a', '#2a4a7a', '#e8b84a', '#6a2a5a', '#a8c8b0', '#4a2a10'];

export default {
  id: 'bar',
  name: { en: 'The Bar', sv: 'Baren' },
  mood: 'night',
  vignette: 0.7,

  setup(env) {
    const { W, H, s, rng } = env;
    const portrait = H > W;
    const st = { portrait };
    st.ceil = H * (portrait ? 0.07 : 0.085);
    st.floorY = H * (portrait ? 0.66 : 0.72);
    st.vy = H * 0.44;
    st.barX1 = W * (portrait ? 0.68 : 0.64);
    st.counterTop = st.floorY - 128 * s;
    st.backTop = st.ceil + 46 * s;
    st.backBot = st.counterTop - 18 * s;
    // bartender stands in the left screen column, behind the counter
    st.tender = { x: Math.max(70 * s, Math.min(W * 0.085, 200 * s)), ph: rng() * 6, lift: 0, liftT: rng.range(3, 6) };
    // right brick wall: dartboard, neon, jukebox
    st.dart = { x: W - Math.max(96 * s, W * 0.075), y: H * (portrait ? 0.4 : 0.42), r: 48 * s };
    st.juke = { x: W - Math.max(86 * s, W * 0.07), foot: st.floorY + 70 * s, w: 130 * s, h: 250 * s };
    st.neons = [
      { spr: makeNeonSprite('Beer', 64 * s, env.nc('#ffb020'), env.dpr), x: W - Math.max(140 * s, W * 0.095), y: st.ceil + 96 * s, ph: rng() * 6, flick: 0 },
      { spr: makeNeonSprite('OPEN', 40 * s, env.nc('#ff2a6a'), env.dpr, '"Arial Black", Impact, sans-serif'), x: portrait ? W * 0.45 : st.barX1 + (W - st.barX1) * 0.42, y: st.ceil + (portrait ? 120 : 70) * s, ph: rng() * 6, flick: 0 },
      { spr: makeNeonSprite('Cocktails', 40 * s, env.nc('#38d8ff'), env.dpr), x: Math.max(150 * s, W * 0.11), y: st.ceil + 22 * s, ph: rng() * 6, flick: 0 },
    ];
    // a neon pint glass icon next to the Beer sign
    st.pint = { x: st.neons[0].x - 2 * s, y: st.ceil + 190 * s, h: 64 * s };
    // pendant lamps over the counter
    st.pendants = [];
    const np = portrait ? 2 : 4;
    for (let i = 0; i < np; i++) st.pendants.push({ x: st.barX1 * ((i + 0.6) / (np + 0.2)), y: st.ceil + (portrait ? 70 : 110) * s, ph: rng() * 6, sw: rng() * 6 });
    // light cone under each pendant, pre-rendered
    st.cone = makeConeSprite(Math.max(10, st.counterTop - st.pendants[0].y - 14 * s), 0.42, '#ffc070', 0.16, env.dpr);
    // string lights along the ceiling
    st.bulbs = [];
    const spans = Math.max(3, Math.round(W / (360 * s)));
    for (let k = 0; k < spans; k++) {
      const x0 = (k / spans) * W, x1 = ((k + 1) / spans) * W;
      const pts = catenary(x0, st.ceil * 0.35, x1, st.ceil * 0.35, 30 * s, 6);
      for (let i = 1; i < pts.length; i++) st.bulbs.push({ x: pts[i][0], y: pts[i][1] + 6 * s, ph: rng() * 6 });
    }
    st.spans = spans;
    // haze puffs drifting through the light
    st.haze = [];
    for (let i = 0; i < Math.round(8 * env.pm) + 2; i++) st.haze.push({ u: rng(), v: rng.range(0.1, 0.75), r: rng.range(140, 260) * s, sp: rng.range(0.004, 0.012), ph: rng() * 6 });
    // glints on bottles (set in bake)
    st.glints = [];
    st.rng = rng;
    return st;
  },

  bake(g, env, st) {
    const { W, H, s, rng } = env;
    const { ceil, floorY, barX1, backTop, backBot } = st;
    // ----- ceiling: dark boards and a black duct
    g.fillStyle = linear(g, 0, 0, 0, ceil, [[0, '#0a0604'], [1, '#22140c']]);
    g.fillRect(0, 0, W, ceil);
    for (let x = 0; x < W; x += 22 * s) {
      g.fillStyle = css('#000000', 0.25 + rng() * 0.2);
      g.fillRect(x, 0, Math.max(1, s), ceil);
    }
    g.fillStyle = linear(g, 0, ceil * 0.15, 0, ceil * 0.55, [[0, '#2a2826'], [0.5, '#4a4642'], [1, '#141210']]);
    g.fillRect(0, ceil * 0.12, W, ceil * 0.32);
    for (let x = 40 * s; x < W; x += 180 * s) {
      g.fillStyle = css('#000000', 0.5);
      g.fillRect(x, ceil * 0.12, 3 * s, ceil * 0.32);
    }
    // ----- wall behind the bar: dark green panelling
    g.fillStyle = linear(g, 0, ceil, 0, floorY, [[0, '#0e1a14'], [1, '#1a2a1e']]);
    g.fillRect(0, ceil, barX1 + 10 * s, floorY - ceil);
    plaster(g, 0, ceil, barX1, floorY - ceil, rng, s, '#3a5a44', '#000000', 0.08, 50);
    // ----- right brick wall
    brickWall(g, barX1, ceil, W - barX1, floorY - ceil, rng, s, '#6a2e1e', '#1a100c', 20);
    g.fillStyle = linear(g, barX1, 0, W, 0, [[0, '#000000', 0.55], [0.4, '#000000', 0.25], [1, '#000000', 0.5]]);
    g.fillRect(barX1, ceil, W - barX1, floorY - ceil);
    g.fillStyle = linear(g, 0, ceil, 0, floorY, [[0, '#000000', 0.4], [0.5, '#000000', 0], [1, '#000000', 0.35]]);
    g.fillRect(barX1, ceil, W - barX1, floorY - ceil);
    // pilaster between the two
    g.fillStyle = linear(g, barX1 - 14 * s, 0, barX1 + 14 * s, 0, [[0, '#1a0c06'], [0.5, '#4a2a16'], [1, '#120804']]);
    g.fillRect(barX1 - 12 * s, ceil, 24 * s, floorY - ceil);
    // crown moulding
    g.fillStyle = linear(g, 0, ceil, 0, ceil + 18 * s, [[0, '#5a3a20'], [1, '#1a0c06']]);
    g.fillRect(0, ceil, W, 16 * s);

    drawBackBar(g, env, st);
    drawPosters(g, env, st);
    drawDartboard(g, st.dart, s);
    // a wall telephone / chalk scoreboard under the dartboard
    const sb = { x: st.dart.x - 46 * s, y: st.dart.y + st.dart.r * 1.6, w: 92 * s, h: 70 * s };
    if (sb.y + sb.h < floorY - 20 * s) {
      g.fillStyle = css(WOOD);
      g.fillRect(sb.x - 5 * s, sb.y - 5 * s, sb.w + 10 * s, sb.h + 10 * s);
      g.fillStyle = css('#1a2420');
      g.fillRect(sb.x, sb.y, sb.w, sb.h);
      g.strokeStyle = css('#e8e8e0', 0.7);
      g.lineWidth = 1.2 * s;
      g.beginPath();
      g.moveTo(sb.x + sb.w / 2, sb.y + 6 * s);
      g.lineTo(sb.x + sb.w / 2, sb.y + sb.h - 6 * s);
      g.stroke();
      g.fillStyle = css('#e8e8e0', 0.75);
      g.font = `${13 * s}px "Segoe Print", "Comic Sans MS", cursive`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('501', sb.x + sb.w * 0.25, sb.y + 14 * s);
      g.fillText('501', sb.x + sb.w * 0.75, sb.y + 14 * s);
      g.fillText('341', sb.x + sb.w * 0.25, sb.y + 34 * s);
      g.fillText('387', sb.x + sb.w * 0.75, sb.y + 34 * s);
      g.fillText('180', sb.x + sb.w * 0.25, sb.y + 54 * s);
    }
    // neon tubes when off (dim glass), the lit version is drawn on top
    g.save();
    g.globalAlpha = 0.25;
    for (const n of st.neons) drawSprite(g, n.spr, n.x, n.y);
    g.restore();
    env.grade(g);
    // steady light spill (after the grade so it stays bright)
    glow(g, st.neons[0].x, st.neons[0].y + 20 * s, 260 * s, env.nc('#ff9a20'), 0.18);
    glow(g, st.neons[1].x, st.neons[1].y, 160 * s, env.nc('#ff2a6a'), 0.16);
    glow(g, st.neons[2].x, st.neons[2].y, 200 * s, env.nc('#38d8ff'), 0.14);
    for (const y of st.shelfYs) glowEllipse(g, st.barX1 / 2, y - 18 * s, st.barX1 * 0.55, 30 * s, '#ffa050', 0.16);
  },

  bakeFront(g, env, st) {
    const { W, H, s, rng } = env;
    const { floorY, counterTop, barX1 } = st;
    // ----- floor
    g.save();
    g.beginPath();
    g.rect(0, floorY, W, H - floorY);
    g.clip();
    plankFloor(g, env, floorY, st.vy, 46 * s, ['#4a2814', '#2a1408'], { farDark: 0.55 });
    // warm reflection of the back bar on the varnish
    g.fillStyle = radial(g, barX1 * 0.5, floorY + 20 * s, 0, barX1 * 0.6, [[0, '#ff9a40', 0.16], [1, '#ff9a40', 0]]);
    g.fillRect(0, floorY, W, H - floorY);
    g.restore();
    g.fillStyle = css('#000000', 0.5);
    g.fillRect(0, floorY - 4 * s, W, 6 * s);
    // skirting on the brick wall
    g.fillStyle = css('#1a0c06');
    g.fillRect(barX1, floorY - 16 * s, W - barX1, 16 * s);

    // ----- the counter
    const x0 = -40 * s, x1 = barX1 + 20 * s;
    const top = counterTop, front = top + 26 * s, bottom = floorY + 64 * s;
    g.fillStyle = css('#000000', 0.45);
    g.fillRect(x0, bottom - 6 * s, x1 - x0 + 40 * s, 22 * s);
    g.fillStyle = linear(g, 0, front, 0, bottom, [[0, '#4a2412'], [0.5, '#341a0c'], [1, '#1a0a04']]);
    g.fillRect(x0, front, x1 - x0, bottom - front);
    woodGrain(g, x0, front, x1 - x0, bottom - front, rng, '#0a0402', s, false, 0.25);
    // raised panels
    const pw = 110 * s;
    for (let x = x0 + 14 * s; x < x1 - pw * 0.5; x += pw) {
      const px = x + 10 * s, py = front + 18 * s, ph = bottom - front - 58 * s;
      g.fillStyle = linear(g, 0, py, 0, py + ph, [[0, '#5a2e16'], [1, '#2a1408']]);
      g.fillRect(px, py, pw - 20 * s, ph);
      g.strokeStyle = css('#0a0402', 0.9);
      g.lineWidth = 3 * s;
      g.strokeRect(px, py, pw - 20 * s, ph);
      g.strokeStyle = css('#a06a3a', 0.3);
      g.lineWidth = 1.2 * s;
      g.strokeRect(px + 3 * s, py + 3 * s, pw - 26 * s, ph - 6 * s);
    }
    // corner post at the end of the bar
    g.fillStyle = linear(g, x1 - 18 * s, 0, x1, 0, [[0, '#5a2e16'], [1, '#1a0a04']]);
    g.fillRect(x1 - 18 * s, front, 18 * s, bottom - front);
    // brass foot rail with brackets
    const ry = bottom - 40 * s;
    g.fillStyle = linear(g, 0, ry - 5 * s, 0, ry + 5 * s, BRASS.map((c, i) => [i / 3, c]));
    g.fillRect(x0, ry - 5 * s, x1 - x0, 10 * s);
    for (let x = x0 + 60 * s; x < x1; x += 180 * s) {
      g.fillStyle = css(BRASS[3]);
      g.fillRect(x - 3 * s, ry, 6 * s, 26 * s);
    }
    // bar top: thick polished slab with bevel
    g.fillStyle = linear(g, 0, top - 4 * s, 0, front, [[0, '#9a5a2e'], [0.2, '#6a3618'], [0.7, '#4a2410'], [1, '#1a0a04']]);
    g.fillRect(x0, top - 4 * s, x1 - x0 + 14 * s, front - top + 4 * s);
    g.fillStyle = css('#ffd090', 0.35);
    g.fillRect(x0, top - 4 * s, x1 - x0 + 14 * s, 2 * s);
    g.fillStyle = css('#000000', 0.5);
    g.fillRect(x0, front, x1 - x0 + 14 * s, 4 * s);
    // reflections of the pendant lamps on the bar top
    for (const p of st.pendants) {
      glowEllipse(g, p.x, top + 6 * s, 80 * s, 7 * s, '#ffc070', 0.45);
    }
    // stuff on the bar: beer taps, pints, cocktail, napkins, bowl of nuts
    drawTaps(g, env, st);
    const bt = top + 6 * s;
    drawPint(g, st.barX1 * 0.28, bt, s, 0.85);
    drawPint(g, st.barX1 * 0.31, bt + 4 * s, s, 0.4);
    drawCocktail(g, st.barX1 * 0.72, bt + 2 * s, s);
    drawWhiskey(g, st.barX1 * 0.82, bt + 6 * s, s);
    drawNuts(g, st.barX1 * 0.52, bt + 6 * s, s, rng);
    drawWhiskey(g, st.tender.x + 120 * s, bt + 2 * s, s);

    // ----- stools in front of the counter
    const stools = [];
    for (let x = 90 * s; x < barX1 - 30 * s; x += 190 * s) stools.push(x);
    for (const sx of stools) drawStool(g, sx, floorY + 150 * s, s);

    // ----- jukebox against the brick wall
    drawJukebox(g, env, st);
    // ----- foreground: a high round table with a candle in the bottom right
    st.highTable = drawHighTable(g, W - Math.max(260 * s, W * 0.17), H + 10 * s, s, rng);
    env.grade(g);
  },

  update(dt, env, st) {
    const { rng } = env;
    const td = st.tender;
    td.liftT -= dt;
    if (td.liftT <= 0 && td.lift === 0) td.lift = 0.0001;
    if (td.lift > 0) {
      td.lift += dt / 2.4;
      if (td.lift >= 1) { td.lift = 0; td.liftT = rng.range(5, 10); }
    }
    for (const n of st.neons) {
      if (n.flick > 0) n.flick -= dt;
      else if (rng() < dt * 0.06) n.flick = rng.range(0.15, 0.6);
    }
  },

  drawMid(g, env, st) {
    drawBartender(g, env, st);
  },

  drawTop(g, env, st) {
    const { W, H, s, t } = env;
    const beat = env.beat();
    // ----- string lights
    g.strokeStyle = css('#0a0806');
    g.lineWidth = 1.2 * s;
    for (let k = 0; k < st.spans; k++) {
      const x0 = (k / st.spans) * W, x1 = ((k + 1) / st.spans) * W;
      g.beginPath();
      const pts = catenary(x0, st.ceil * 0.35, x1, st.ceil * 0.35, 30 * s, 12);
      g.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts) g.lineTo(p[0], p[1]);
      g.stroke();
    }
    for (const b of st.bulbs) {
      const tw = 0.85 + 0.15 * Math.sin(t * 2 + b.ph) + beat * 0.1;
      g.fillStyle = css('#ffe0a0');
      g.beginPath();
      g.ellipse(b.x, b.y, 3.4 * s, 4.6 * s, 0, 0, Math.PI * 2);
      g.fill();
      glow(g, b.x, b.y, 26 * s * tw, '#ffb050', 0.55);
    }
    // ----- pendant lamps with light cones onto the counter
    for (const p of st.pendants) {
      const sw = Math.sin(t * 0.6 + p.sw) * 0.02;
      const lx = p.x + Math.sin(sw) * (p.y - st.ceil), ly = p.y;
      const fl = 0.95 + 0.05 * Math.sin(t * 3 + p.ph);
      if (env.quality > 0) drawConeSprite(g, st.cone, lx, ly + 14 * s, sw, fl);
      g.strokeStyle = css('#050302');
      g.lineWidth = 1.5 * s;
      g.beginPath();
      g.moveTo(p.x, st.ceil * 0.4);
      g.lineTo(lx, ly - 22 * s);
      g.stroke();
      g.save();
      g.translate(lx, ly);
      g.rotate(sw);
      g.fillStyle = linear(g, -34 * s, 0, 34 * s, 0, [[0, env.nc('#1a2a20')], [0.35, env.nc('#4a6a54')], [1, env.nc('#0a1410')]]);
      g.beginPath();
      g.moveTo(-6 * s, -24 * s);
      g.lineTo(6 * s, -24 * s);
      g.quadraticCurveTo(10 * s, -6 * s, 34 * s, 12 * s);
      g.lineTo(-34 * s, 12 * s);
      g.quadraticCurveTo(-10 * s, -6 * s, -6 * s, -24 * s);
      g.fill();
      g.fillStyle = css('#fff2d0');
      g.beginPath();
      g.ellipse(0, 12 * s, 32 * s, 6 * s, 0, 0, Math.PI);
      g.fill();
      g.restore();
      glow(g, lx, ly + 16 * s, 44 * s * fl, '#fff0c0', 0.85, true);
      glow(g, lx, ly + 40 * s, 230 * s * fl, '#ffa040', 0.22);
    }
    // ----- neon signs
    for (const n of st.neons) {
      let a = 0.82 + 0.1 * Math.sin(t * 9 + n.ph) * Math.sin(t * 2.3) + beat * 0.18;
      if (n.flick > 0) a *= Math.sin(t * 60) > 0 ? 0.25 : 1;
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.min(1, a);
      drawSprite(g, n.spr, n.x, n.y);
      g.restore();
    }
    // neon pint glass icon
    const p = st.pint;
    if (p.x - 40 * s > st.barX1) {
      const a = 0.75 + beat * 0.25;
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.lineJoin = 'round';
      for (const [lw, al, c] of [[9, 0.18, '#ffb020'], [4, 0.6, '#ffc040'], [1.6, 1, '#fff0c0']]) {
        g.strokeStyle = css(env.nc(c), al * a);
        g.lineWidth = lw * s;
        g.beginPath();
        g.moveTo(p.x - p.h * 0.32, p.y - p.h / 2);
        g.lineTo(p.x - p.h * 0.24, p.y + p.h / 2);
        g.lineTo(p.x + p.h * 0.24, p.y + p.h / 2);
        g.lineTo(p.x + p.h * 0.32, p.y - p.h / 2);
        g.moveTo(p.x - p.h * 0.3, p.y - p.h * 0.28);
        g.lineTo(p.x + p.h * 0.3, p.y - p.h * 0.28);
        g.stroke();
      }
      g.restore();
      glow(g, p.x, p.y, 110 * s, env.nc('#ff9a20'), 0.25 * a);
    }
    // coloured spill of the signs and the back-bar LED strips: the steady
    // part is baked into the back layer, only the beat pulse is added here
    if (beat > 0.03) {
      glow(g, st.neons[0].x, st.neons[0].y + 20 * s, 260 * s, env.nc('#ff9a20'), beat * 0.08);
      glow(g, st.neons[1].x, st.neons[1].y, 160 * s, env.nc('#ff2a6a'), beat * 0.06);
      glow(g, st.neons[2].x, st.neons[2].y, 200 * s, env.nc('#38d8ff'), beat * 0.06);
      for (const y of st.shelfYs || []) glowEllipse(g, st.barX1 / 2, y - 18 * s, st.barX1 * 0.55, 30 * s, '#ffa050', beat * 0.06);
    }
    // bottle glints
    for (const gl of st.glints) {
      const k = Math.sin(t * gl.sp + gl.ph);
      if (k > 0.92) glow(g, gl.x, gl.y, 10 * s, '#fff4e0', (k - 0.92) * 10, true);
    }
    // ----- jukebox lights
    drawJukeboxLights(g, env, st, beat);
    // ----- candle on the foreground table
    const ht = st.highTable;
    if (ht) {
      const fl = Math.sin(t * 13) * 0.15 + Math.sin(t * 7.3) * 0.1;
      glow(g, ht.x, ht.y - 30 * s, 120 * s * (1 + fl * 0.3), '#ff9a30', 0.4);
      glow(g, ht.x, ht.y - 26 * s, 14 * s, '#fff0c0', 0.8, true);
    }
    // ----- haze
    if (env.quality > 0) {
      for (const hz of st.haze) {
        const x = ((hz.u + t * hz.sp) % 1.3) * W * 1.0 - W * 0.15;
        const y = hz.v * H + Math.sin(t * 0.2 + hz.ph) * 20 * s;
        puff(g, x, y, hz.r, env.nc('#c8a890'), 0.08);
      }
    }
  },
};

// ---------------------------------------------------------------------------

function drawBackBar(g, env, st) {
  const { s, rng } = env;
  const { barX1, backTop, backBot } = st;
  const x0 = -20 * s, x1 = barX1 - 30 * s;
  // cabinet frame
  g.fillStyle = linear(g, 0, backTop - 30 * s, 0, backBot, [[0, '#3a1c0c'], [1, '#1a0c04']]);
  g.fillRect(x0, backTop - 34 * s, x1 - x0, backBot - backTop + 34 * s);
  woodGrain(g, x0, backTop - 34 * s, x1 - x0, 30 * s, rng, '#0a0402', s);
  // cornice
  g.fillStyle = linear(g, 0, backTop - 44 * s, 0, backTop - 28 * s, [[0, '#7a4a24'], [1, '#2a1408']]);
  g.fillRect(x0 - 10 * s, backTop - 44 * s, x1 - x0 + 20 * s, 14 * s);
  // mirror panels between columns
  const cols = Math.max(2, Math.round((x1 - x0) / (300 * s)));
  const cw = (x1 - x0) / cols;
  g.fillStyle = linear(g, 0, backTop, 0, backBot, [[0, '#3a2a1a'], [0.5, '#6a4a2a'], [1, '#2a1a0c']]);
  g.fillRect(x0, backTop, x1 - x0, backBot - backTop);
  // smoky mirror streaks
  g.save();
  g.globalAlpha = 0.08;
  g.fillStyle = '#ffffff';
  for (let i = 0; i < cols * 3; i++) {
    const x = x0 + rng() * (x1 - x0);
    g.beginPath();
    g.moveTo(x, backTop);
    g.lineTo(x + 40 * s, backTop);
    g.lineTo(x - 30 * s, backBot);
    g.lineTo(x - 70 * s, backBot);
    g.fill();
  }
  g.restore();
  // warm backlight
  glowEllipse(g, (x0 + x1) / 2, (backTop + backBot) / 2, (x1 - x0) * 0.6, (backBot - backTop) * 0.7, '#ff9a40', 0.4);
  // shelves of bottles
  const rows = 3;
  st.shelfYs = [];
  for (let r = 0; r < rows; r++) {
    const sy = backTop + (backBot - backTop - 40 * s) * ((r + 1) / rows) + 6 * s;
    st.shelfYs.push(sy);
    const rowH = (backBot - backTop - 40 * s) / rows;
    // LED strip glow on the wall above the shelf
    g.fillStyle = linear(g, 0, sy - rowH, 0, sy, [[0, '#ff9a40', 0], [1, '#ffb060', 0.25]]);
    g.fillRect(x0, sy - rowH, x1 - x0, rowH);
    let x = x0 + 18 * s;
    while (x < x1 - 20 * s) {
      const kind = rng.int(0, 3);
      const h = Math.min(rowH * 0.86, rng.range(48, 70) * s) * (kind === 2 ? 0.8 : 1);
      const w = rng.range(12, 17) * s * (kind === 2 ? 1.25 : 1);
      const c = rng.pick(BOTTLE_COLS);
      drawBottle(g, x + w / 2, sy, w, h, c, rng, s, kind, 0.8);
      if (rng() < 0.25) st.glints.push({ x: x + w * 0.3, y: sy - h * 0.6, ph: rng() * 6, sp: rng.range(0.5, 1.4) });
      x += w + rng.range(2, 6) * s;
    }
    // glass shelf with lit edge
    g.fillStyle = css('#ffe0b0', 0.55);
    g.fillRect(x0, sy, x1 - x0, 3 * s);
    g.fillStyle = css('#000000', 0.35);
    g.fillRect(x0, sy + 3 * s, x1 - x0, 5 * s);
  }
  // wooden columns between mirror bays
  for (let i = 0; i <= cols; i++) {
    const x = x0 + i * cw;
    g.fillStyle = linear(g, x - 10 * s, 0, x + 10 * s, 0, [[0, '#1a0a04'], [0.4, '#6a3a1c'], [1, '#1a0a04']]);
    g.fillRect(x - 9 * s, backTop - 30 * s, 18 * s, backBot - backTop + 30 * s);
    g.fillStyle = css(BRASS[2], 0.7);
    g.fillRect(x - 9 * s, backTop - 30 * s, 18 * s, 3 * s);
  }
  // lower cabinet (glass-washer, fridges) below the shelves
  g.fillStyle = linear(g, 0, backBot - 10 * s, 0, st.counterTop, [[0, '#2a1408'], [1, '#120804']]);
  g.fillRect(x0, backBot - 10 * s, x1 - x0, st.counterTop - backBot + 12 * s);
  // stacked glasses on the lower counter
  for (let x = x0 + 40 * s; x < x1 - 40 * s; x += rng.range(40, 120) * s) {
    const n = rng.int(2, 4);
    for (let k = 0; k < n; k++) {
      const gx = x + k * 12 * s, gy = backBot - 4 * s;
      g.fillStyle = css('#ffe8c0', 0.22);
      g.fillRect(gx - 5 * s, gy - 16 * s, 10 * s, 16 * s);
      g.fillStyle = css('#ffffff', 0.5);
      g.fillRect(gx - 3 * s, gy - 14 * s, 1.2 * s, 12 * s);
    }
  }
  // sign board over the back bar
  const cx = (x0 + x1) / 2;
  g.font = `italic 700 ${Math.min(26 * s, (x1 - x0) * 0.04)}px Georgia, "Times New Roman", serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = css('#000000', 0.5);
  g.fillText("The Lucky Ace · est. 1952", cx + 1.5 * s, backTop - 17 * s + 1.5 * s);
  g.fillStyle = linear(g, 0, backTop - 30 * s, 0, backTop - 6 * s, [[0, '#f8e08a'], [1, '#a8761a']]);
  g.fillText("The Lucky Ace · est. 1952", cx, backTop - 17 * s);
}

function drawPosters(g, env, st) {
  const { W, s, rng } = env;
  const { barX1, ceil, floorY } = st;
  const span = W - barX1;
  if (span < 160 * s) return;
  // vintage posters / framed photos on the brick, kept off the dartboard
  const spots = [
    [barX1 + span * 0.12, ceil + 150 * s, 110 * s, 150 * s, 'beer'],
    [barX1 + span * 0.12, ceil + 330 * s, 110 * s, 80 * s, 'photo'],
  ];
  if (span > 500 * s) spots.push([barX1 + span * 0.42, ceil + 140 * s, 130 * s, 180 * s, 'ace']);
  for (const [x, y, w, h, kind] of spots) {
    if (y + h > floorY - 40 * s) continue;
    if (Math.abs(x + w / 2 - st.dart.x) < st.dart.r * 1.4 + w / 2) continue;
    g.fillStyle = css('#000000', 0.45);
    g.fillRect(x + 6 * s, y + 8 * s, w, h);
    g.fillStyle = css('#1a0c06');
    g.fillRect(x - 6 * s, y - 6 * s, w + 12 * s, h + 12 * s);
    if (kind === 'beer') {
      g.fillStyle = linear(g, 0, y, 0, y + h, [[0, '#e8d0a0'], [1, '#c8a870']]);
      g.fillRect(x, y, w, h);
      g.fillStyle = css('#a82a1a');
      g.beginPath();
      g.arc(x + w / 2, y + h * 0.45, w * 0.32, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = css('#e8b84a');
      g.fillRect(x + w * 0.38, y + h * 0.32, w * 0.24, h * 0.28);
      g.fillStyle = css('#fff8e8');
      g.fillRect(x + w * 0.38, y + h * 0.3, w * 0.24, h * 0.05);
      g.fillStyle = css('#2a1a10');
      g.font = `700 ${w * 0.15}px Georgia, serif`;
      g.textAlign = 'center';
      g.fillText('LAGER', x + w / 2, y + h * 0.15);
      g.fillText('1952', x + w / 2, y + h * 0.88);
    } else if (kind === 'ace') {
      g.fillStyle = css('#f4ecd8');
      g.fillRect(x, y, w, h);
      g.strokeStyle = css('#a82a1a');
      g.lineWidth = 2 * s;
      g.strokeRect(x + 6 * s, y + 6 * s, w - 12 * s, h - 12 * s);
      g.fillStyle = css('#1a1a1a');
      g.font = `700 ${w * 0.5}px Georgia, serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('♠', x + w / 2, y + h * 0.5);
      g.font = `700 ${w * 0.16}px Georgia, serif`;
      g.fillText('A', x + 16 * s, y + 20 * s);
      g.fillText('A', x + w - 16 * s, y + h - 20 * s);
    } else {
      g.fillStyle = linear(g, 0, y, 0, y + h, [[0, '#8a7a5a'], [1, '#4a3a2a']]);
      g.fillRect(x, y, w, h);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = css('#2a1a10', 0.8);
        const px = x + w * (0.2 + i * 0.2);
        g.beginPath();
        g.arc(px, y + h * 0.45, h * 0.12, 0, Math.PI * 2);
        g.fill();
        g.fillRect(px - h * 0.12, y + h * 0.58, h * 0.24, h * 0.35);
      }
    }
    // glass sheen
    g.fillStyle = css('#ffffff', 0.06);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w * 0.5, y);
    g.lineTo(x, y + h * 0.6);
    g.fill();
  }
  // little shelf with a trophy
  const tx = barX1 + span * 0.55, ty = floorY - 190 * s;
  if (tx < st.juke.x - st.juke.w * 0.6 - 30 * s) {
    g.fillStyle = css('#3a1c0c');
    g.fillRect(tx - 50 * s, ty, 100 * s, 8 * s);
    g.fillStyle = linear(g, tx - 14 * s, 0, tx + 14 * s, 0, [[0, BRASS[3]], [0.4, BRASS[1]], [1, BRASS[0]]]);
    g.beginPath();
    g.moveTo(tx - 16 * s, ty - 50 * s);
    g.lineTo(tx + 16 * s, ty - 50 * s);
    g.quadraticCurveTo(tx + 14 * s, ty - 26 * s, tx + 3 * s, ty - 22 * s);
    g.lineTo(tx + 3 * s, ty - 10 * s);
    g.lineTo(tx + 10 * s, ty);
    g.lineTo(tx - 10 * s, ty);
    g.lineTo(tx - 3 * s, ty - 10 * s);
    g.lineTo(tx - 3 * s, ty - 22 * s);
    g.quadraticCurveTo(tx - 14 * s, ty - 26 * s, tx - 16 * s, ty - 50 * s);
    g.fill();
    rng();
  }
}

function drawDartboard(g, d, s) {
  const { x, y, r } = d;
  g.fillStyle = css('#000000', 0.5);
  g.beginPath();
  g.arc(x + 6 * s, y + 8 * s, r * 1.3, 0, Math.PI * 2);
  g.fill();
  // cabinet: open doors left & right
  g.fillStyle = linear(g, x - r * 1.3, 0, x + r * 1.3, 0, [[0, '#4a2412'], [0.5, '#2a1408'], [1, '#4a2412']]);
  g.fillRect(x - r * 1.35, y - r * 1.35, r * 2.7, r * 2.7);
  g.fillStyle = css('#1a0a04');
  g.fillRect(x - r * 1.25, y - r * 1.25, r * 2.5, r * 2.5);
  for (const sd of [-1, 1]) {
    g.fillStyle = linear(g, x + sd * r * 1.35, 0, x + sd * r * 2.1, 0, [[0, '#3a1c0c'], [1, '#5a2e16']]);
    g.beginPath();
    g.moveTo(x + sd * r * 1.35, y - r * 1.35);
    g.lineTo(x + sd * r * 2.0, y - r * 1.2);
    g.lineTo(x + sd * r * 2.0, y + r * 1.2);
    g.lineTo(x + sd * r * 1.35, y + r * 1.35);
    g.fill();
    g.fillStyle = css('#1a2420');
    g.beginPath();
    g.moveTo(x + sd * r * 1.45, y - r * 1.15);
    g.lineTo(x + sd * r * 1.9, y - r * 1.05);
    g.lineTo(x + sd * r * 1.9, y + r * 1.05);
    g.lineTo(x + sd * r * 1.45, y + r * 1.15);
    g.fill();
  }
  // sisal board
  g.fillStyle = css('#111');
  g.beginPath();
  g.arc(x, y, r * 1.1, 0, Math.PI * 2);
  g.fill();
  const segs = 20;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2 - Math.PI / 2 - Math.PI / segs, a1 = a0 + (Math.PI * 2) / segs;
    for (const [r0, r1, colA, colB] of [[0.1, 0.95, '#1a1a1a', '#efe2c0'], [0.56, 0.63, '#c8282a', '#2a8a3a'], [0.88, 0.95, '#c8282a', '#2a8a3a']]) {
      g.fillStyle = css(i % 2 ? colA : colB);
      g.beginPath();
      g.arc(x, y, r * r1, a0, a1);
      g.arc(x, y, r * r0, a1, a0, true);
      g.closePath();
      g.fill();
    }
  }
  // wire spider
  g.strokeStyle = css('#c8c8c8', 0.5);
  g.lineWidth = 0.6 * s;
  for (const rr of [0.1, 0.56, 0.63, 0.88, 0.95]) {
    g.beginPath();
    g.arc(x, y, r * rr, 0, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = css('#2a8a3a');
  g.beginPath();
  g.arc(x, y, r * 0.1, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#c8282a');
  g.beginPath();
  g.arc(x, y, r * 0.045, 0, Math.PI * 2);
  g.fill();
  // numbers ring
  g.fillStyle = css('#e8e8e0');
  g.font = `700 ${r * 0.13}px Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const nums = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 - Math.PI / 2;
    g.fillText(String(nums[i]), x + Math.cos(a) * r * 1.03, y + Math.sin(a) * r * 1.03);
  }
  // darts stuck in the board
  for (const [dx, dy, c] of [[0.02, -0.75, '#e8c030'], [-0.35, 0.12, '#30a0e8'], [0.12, 0.4, '#e84a30']]) {
    const px = x + dx * r, py = y + dy * r;
    g.strokeStyle = css('#c8c8c8');
    g.lineWidth = 2 * s;
    g.beginPath();
    g.moveTo(px, py);
    g.lineTo(px + 16 * s, py + 7 * s);
    g.stroke();
    g.fillStyle = css(c);
    g.beginPath();
    g.moveTo(px + 13 * s, py + 5 * s);
    g.lineTo(px + 26 * s, py - 1 * s);
    g.lineTo(px + 23 * s, py + 13 * s);
    g.fill();
  }
  // little lamp over the board
  g.fillStyle = css('#1a1a1a');
  g.fillRect(x - 20 * s, y - r * 1.6, 40 * s, 10 * s);
}

function drawTaps(g, env, st) {
  const { s } = env;
  const top = st.counterTop;
  const cx = st.barX1 * 0.42;
  const n = 5;
  // drip tray
  g.fillStyle = linear(g, 0, top - 4 * s, 0, top + 8 * s, [[0, '#d8d8d8'], [1, '#5a5a5a']]);
  g.fillRect(cx - (n * 28 + 10) * s, top - 2 * s, (n * 56 + 20) * s, 8 * s);
  // tower
  g.fillStyle = linear(g, cx - n * 28 * s, 0, cx + n * 28 * s, 0, [[0, '#6a6a6a'], [0.3, '#f0f0f0'], [0.6, '#9a9a9a'], [1, '#4a4a4a']]);
  roundRect(g, cx - n * 28 * s, top - 70 * s, n * 56 * s, 22 * s, 8 * s);
  g.fill();
  for (let i = 0; i < n; i++) {
    const tx = cx + (i - (n - 1) / 2) * 52 * s;
    g.fillStyle = linear(g, tx - 6 * s, 0, tx + 6 * s, 0, BRASS.map((c, k) => [k / 3, c]));
    g.fillRect(tx - 4 * s, top - 50 * s, 8 * s, 20 * s);
    g.fillRect(tx - 2 * s, top - 32 * s, 4 * s, 12 * s);
    // handle
    const hc = ['#1a1a1a', '#e8e0c8', '#8a2a1a', '#2a5a3a', '#e8a030'][i];
    g.fillStyle = linear(g, tx - 7 * s, 0, tx + 7 * s, 0, [[0, darken(hc, 0.4)], [0.4, lighten(hc, 0.2)], [1, darken(hc, 0.5)]]);
    roundRect(g, tx - 7 * s, top - 128 * s, 14 * s, 58 * s, 5 * s);
    g.fill();
    g.fillStyle = css(['#e8b84a', '#2a4a8a', '#f4ecd8', '#e8d4a0', '#1a1a1a'][i]);
    g.fillRect(tx - 6 * s, top - 116 * s, 12 * s, 18 * s);
  }
}

function drawPint(g, x, y, s, full = 1) {
  const h = 52 * s;
  g.fillStyle = css('#ffffff', 0.12);
  g.beginPath();
  g.moveTo(x - 13 * s, y - h);
  g.lineTo(x + 13 * s, y - h);
  g.lineTo(x + 10 * s, y);
  g.lineTo(x - 10 * s, y);
  g.fill();
  const fy = y - h * full;
  g.fillStyle = linear(g, 0, fy, 0, y, [[0, '#f0a830'], [1, '#8a4a10']]);
  g.beginPath();
  g.moveTo(x - 10 * s - 3 * s * full, fy);
  g.lineTo(x + 10 * s + 3 * s * full, fy);
  g.lineTo(x + 10 * s, y);
  g.lineTo(x - 10 * s, y);
  g.fill();
  g.fillStyle = css('#fff8e8');
  g.fillRect(x - 10 * s - 3 * s * full, fy - 6 * s, 20 * s + 6 * s * full, 7 * s);
  g.fillStyle = css('#ffffff', 0.45);
  g.fillRect(x - 8 * s, y - h + 8 * s, 2.5 * s, h - 14 * s);
}

function drawCocktail(g, x, y, s) {
  g.strokeStyle = css('#ffffff', 0.5);
  g.lineWidth = 1.5 * s;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y - 30 * s);
  g.stroke();
  g.fillStyle = css('#ffffff', 0.35);
  g.beginPath();
  g.ellipse(x, y, 12 * s, 3 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, 0, y - 60 * s, 0, y - 30 * s, [[0, '#ff6a8a'], [1, '#c8204a']]);
  g.beginPath();
  g.moveTo(x - 26 * s, y - 60 * s);
  g.lineTo(x + 26 * s, y - 60 * s);
  g.lineTo(x, y - 30 * s);
  g.fill();
  g.fillStyle = css('#ffffff', 0.5);
  g.fillRect(x - 26 * s, y - 61 * s, 52 * s, 2 * s);
  g.fillStyle = css('#2a8a2a');
  g.beginPath();
  g.arc(x + 14 * s, y - 62 * s, 5 * s, 0, Math.PI * 2);
  g.fill();
}

function drawWhiskey(g, x, y, s) {
  g.fillStyle = css('#ffffff', 0.18);
  g.fillRect(x - 13 * s, y - 30 * s, 26 * s, 30 * s);
  g.fillStyle = linear(g, 0, y - 16 * s, 0, y, [[0, '#e8902a'], [1, '#8a3a0a']]);
  g.fillRect(x - 12 * s, y - 16 * s, 24 * s, 14 * s);
  g.fillStyle = css('#e8f4ff', 0.7);
  g.fillRect(x - 8 * s, y - 22 * s, 10 * s, 10 * s);
  g.fillStyle = css('#ffffff', 0.5);
  g.fillRect(x - 11 * s, y - 28 * s, 2 * s, 24 * s);
  g.fillStyle = css('#ffffff', 0.3);
  g.fillRect(x - 13 * s, y - 3 * s, 26 * s, 3 * s);
}

function drawNuts(g, x, y, s, rng) {
  g.fillStyle = linear(g, 0, y - 16 * s, 0, y, [[0, '#d8d8d8'], [1, '#6a6a6a']]);
  g.beginPath();
  g.ellipse(x, y - 10 * s, 26 * s, 8 * s, 0, 0, Math.PI);
  g.lineTo(x - 26 * s, y - 10 * s);
  g.fill();
  for (let i = 0; i < 14; i++) {
    g.fillStyle = css(rng.pick(['#c8904a', '#a86a30', '#e8b870']));
    g.beginPath();
    g.ellipse(x + rng.range(-20, 20) * s, y - 11 * s - rng.range(0, 5) * s, 4 * s, 2.6 * s, rng() * 3, 0, Math.PI * 2);
    g.fill();
  }
}

function drawStool(g, x, footY, s) {
  const seatY = footY - 150 * s;
  g.strokeStyle = css('#1a1a1a');
  g.lineWidth = 5 * s;
  g.lineCap = 'round';
  for (const dx of [-30, -12, 12, 30]) {
    g.beginPath();
    g.moveTo(x + dx * 0.4 * s, seatY + 10 * s);
    g.lineTo(x + dx * s, footY - (Math.abs(dx) < 20 ? 10 * s : 0));
    g.stroke();
  }
  g.strokeStyle = css(BRASS[2]);
  g.lineWidth = 3 * s;
  g.beginPath();
  g.ellipse(x, footY - 60 * s, 24 * s, 5 * s, 0, 0, Math.PI * 2);
  g.stroke();
  // padded leather seat
  g.fillStyle = css('#120604');
  g.beginPath();
  g.ellipse(x, seatY + 8 * s, 36 * s, 10 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, x - 36 * s, seatY - 10 * s, x + 36 * s, seatY + 8 * s, [[0, '#a83a2a'], [0.5, '#6a1a12'], [1, '#2a0806']]);
  g.beginPath();
  g.ellipse(x, seatY, 36 * s, 12 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#ffffff', 0.15);
  g.beginPath();
  g.ellipse(x - 10 * s, seatY - 4 * s, 14 * s, 3 * s, 0, 0, Math.PI * 2);
  g.fill();
}

function drawJukebox(g, env, st) {
  const { W, s } = env;
  const j = st.juke;
  if (j.x - j.w / 2 < st.barX1 + 20 * s || j.x + j.w / 2 > W + 10 * s) { j.hidden = true; return; }
  const x = j.x - j.w / 2, y = j.foot - j.h, w = j.w, h = j.h;
  g.fillStyle = css('#000000', 0.5);
  g.beginPath();
  g.ellipse(j.x, j.foot, w * 0.65, 12 * s, 0, 0, Math.PI * 2);
  g.fill();
  // body with rounded top
  g.fillStyle = linear(g, x, 0, x + w, 0, [[0, '#4a1a0a'], [0.5, '#8a3a1a'], [1, '#2a0c04']]);
  g.beginPath();
  g.moveTo(x, j.foot);
  g.lineTo(x, y + w / 2);
  g.arc(j.x, y + w / 2, w / 2, Math.PI, 0);
  g.lineTo(x + w, j.foot);
  g.closePath();
  g.fill();
  // glass window (record mechanism)
  g.fillStyle = css('#1a1010');
  g.beginPath();
  g.arc(j.x, y + w / 2 + 6 * s, w * 0.36, Math.PI, 0);
  g.lineTo(j.x + w * 0.36, y + h * 0.42);
  g.lineTo(j.x - w * 0.36, y + h * 0.42);
  g.closePath();
  g.fill();
  g.fillStyle = css('#0a0a0a');
  g.beginPath();
  g.ellipse(j.x, y + h * 0.36, w * 0.26, w * 0.06, 0, 0, Math.PI * 2);
  g.fill();
  // selector panel
  g.fillStyle = css('#e8dcc0');
  g.fillRect(x + w * 0.16, y + h * 0.47, w * 0.68, h * 0.12);
  g.fillStyle = css('#8a2a1a', 0.7);
  for (let i = 0; i < 6; i++) g.fillRect(x + w * 0.2 + (i % 3) * w * 0.21, y + h * 0.49 + ((i / 3) | 0) * h * 0.05, w * 0.17, h * 0.02);
  // speaker grille
  g.fillStyle = css('#2a1a10');
  g.fillRect(x + w * 0.14, y + h * 0.64, w * 0.72, h * 0.3);
  g.strokeStyle = css(BRASS[2], 0.8);
  g.lineWidth = 1.5 * s;
  for (let k = 0; k < 7; k++) {
    g.beginPath();
    g.moveTo(x + w * (0.18 + k * 0.105), y + h * 0.66);
    g.lineTo(x + w * (0.18 + k * 0.105), y + h * 0.92);
    g.stroke();
  }
  // chrome trim
  g.strokeStyle = css('#e8e8e8', 0.8);
  g.lineWidth = 2 * s;
  g.beginPath();
  g.arc(j.x, y + w / 2, w / 2 - 4 * s, Math.PI, 0);
  g.stroke();
}

function drawJukeboxLights(g, env, st, beat) {
  const { s, t } = env;
  const j = st.juke;
  if (j.hidden) return;
  const y = j.foot - j.h;
  const w = j.w;
  // bubble tubes along the arch: colour cycles
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI;
    const px = j.x + Math.cos(a) * (w / 2 - 9 * s), py = y + w / 2 + Math.sin(a) * (w / 2 - 9 * s);
    const hue = (t * 60 + i * 25) % 360;
    g.fillStyle = `hsl(${hue},90%,60%)`;
    g.beginPath();
    g.arc(px, py, 4 * s, 0, Math.PI * 2);
    g.fill();
  }
  // side tubes
  for (const sd of [-1, 1]) {
    const tx = j.x + sd * (w / 2 - 9 * s);
    for (let k = 0; k < 8; k++) {
      const py = y + w / 2 + 14 * s + k * 18 * s;
      const hue = (t * 80 + k * 30 + (sd > 0 ? 180 : 0)) % 360;
      g.fillStyle = `hsl(${hue},85%,${55 + beat * 15}%)`;
      g.fillRect(tx - 4 * s, py, 8 * s, 12 * s);
    }
  }
  const hue = (t * 40) % 360;
  glow(g, j.x, y + j.h * 0.4, 170 * s, env.nc(hslToRgb(hue / 360, 0.9, 0.55)), 0.32 + beat * 0.2);
  // spinning record
  g.save();
  g.translate(j.x, y + j.h * 0.36);
  g.scale(1, 0.24);
  g.rotate(t * 3);
  g.fillStyle = css('#e8c040', 0.9);
  g.fillRect(-2 * s, -w * 0.25, 4 * s, w * 0.5);
  g.restore();
}

function hslToRgb(h, s, l) {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}

function drawHighTable(g, x, y, s, rng) {
  // bottom-right foreground table seen from slightly above
  g.fillStyle = css('#000000', 0.6);
  g.fillRect(x - 8 * s, y - 80 * s, 16 * s, 100 * s);
  g.fillStyle = css('#120804');
  g.beginPath();
  g.ellipse(x, y - 74 * s, 200 * s, 46 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, x - 200 * s, 0, x + 200 * s, 0, [[0, '#5a2e16'], [0.45, '#8a4e26'], [1, '#3a1a0a']]);
  g.beginPath();
  g.ellipse(x, y - 84 * s, 200 * s, 44 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#2a1408', 0.5);
  g.lineWidth = s;
  for (let k = 0; k < 6; k++) {
    g.beginPath();
    g.ellipse(x, y - 84 * s, (60 + k * 22) * s, (13 + k * 5) * s, 0, 0.3, 2.6);
    g.stroke();
  }
  // candle jar + pint + coaster
  const cx = x - 60 * s, cy = y - 96 * s;
  g.fillStyle = css('#c8282a', 0.6);
  roundRect(g, cx - 14 * s, cy - 30 * s, 28 * s, 34 * s, 6 * s);
  g.fill();
  g.fillStyle = css('#ffffff', 0.3);
  g.fillRect(cx - 9 * s, cy - 26 * s, 3 * s, 26 * s);
  g.fillStyle = css('#e8d8b8');
  g.beginPath();
  g.ellipse(x + 60 * s, y - 80 * s, 22 * s, 7 * s, 0, 0, Math.PI * 2);
  g.fill();
  drawPint(g, x + 60 * s, y - 80 * s, s, 0.6);
  rng();
  return { x: cx, y: cy - 6 * s };
}

function drawBartender(g, env, st) {
  const { s, t } = env;
  const td = st.tender;
  const x = td.x, base = st.counterTop;
  const u = s * 1.05;
  // lift: raise the glass to the light and inspect it
  const L = td.lift > 0 ? Math.sin(td.lift * Math.PI) : 0;
  const breathe = Math.sin(t * 1.4 + td.ph) * 1.2 * u;
  const shY = base - 150 * u + breathe;
  const headY = shY - 40 * u - L * 3 * u;
  const rim = env.nc('#ffb060');
  const body = env.nc('#141012');
  const shirt = env.nc('#d8d0c4');
  // glass position
  const gx = x + 8 * u + L * 10 * u, gy = base - 62 * u - L * 74 * u;
  const pol = t * 6 + td.ph;
  const hx = gx + Math.cos(pol) * 7 * u * (1 - L), hy = gy - 12 * u + Math.sin(pol) * 4 * u * (1 - L);

  // torso (rim-lit silhouette): vest over shirt
  const torso = () => {
    g.beginPath();
    g.moveTo(x - 44 * u, shY + 6 * u);
    g.quadraticCurveTo(x, shY - 8 * u, x + 44 * u, shY + 6 * u);
    g.lineTo(x + 40 * u, base + 40 * u);
    g.lineTo(x - 40 * u, base + 40 * u);
    g.closePath();
  };
  g.save();
  g.strokeStyle = css(rim, 0.55);
  g.lineWidth = 5 * u;
  torso();
  g.stroke();
  g.fillStyle = css(shirt);
  torso();
  g.fill();
  // vest
  g.fillStyle = linear(g, x - 44 * u, 0, x + 44 * u, 0, [[0, body], [0.5, lighten(body, 0.08)], [1, body]]);
  g.beginPath();
  g.moveTo(x - 42 * u, shY + 8 * u);
  g.lineTo(x - 12 * u, shY + 4 * u);
  g.lineTo(x, shY + 60 * u);
  g.lineTo(x + 12 * u, shY + 4 * u);
  g.lineTo(x + 42 * u, shY + 8 * u);
  g.lineTo(x + 40 * u, base + 40 * u);
  g.lineTo(x - 40 * u, base + 40 * u);
  g.closePath();
  g.fill();
  // bow tie
  g.fillStyle = css(env.nc('#8a1a1a'));
  g.beginPath();
  g.moveTo(x, shY + 6 * u);
  g.lineTo(x - 10 * u, shY);
  g.lineTo(x - 10 * u, shY + 12 * u);
  g.closePath();
  g.moveTo(x, shY + 6 * u);
  g.lineTo(x + 10 * u, shY);
  g.lineTo(x + 10 * u, shY + 12 * u);
  g.closePath();
  g.fill();
  // vest buttons
  g.fillStyle = css(env.nc('#c8a050'));
  for (let k = 0; k < 3; k++) {
    g.beginPath();
    g.arc(x + 1 * u, shY + 70 * u + k * 18 * u, 2 * u, 0, Math.PI * 2);
    g.fill();
  }
  // neck + head
  const skin = env.nc('#c08a64');
  g.fillStyle = css(skin);
  g.fillRect(x - 8 * u, headY + 18 * u, 16 * u, 20 * u);
  g.strokeStyle = css(rim, 0.6);
  g.lineWidth = 4 * u;
  g.beginPath();
  g.ellipse(x + 2 * u, headY, 21 * u, 25 * u, 0, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = radial(g, x - 6 * u, headY - 6 * u, 0, 30 * u, [[0, lighten(skin, 0.15)], [1, darken(skin, 0.35)]]);
  g.beginPath();
  g.ellipse(x + 2 * u, headY, 21 * u, 25 * u, 0, 0, Math.PI * 2);
  g.fill();
  // ear
  g.fillStyle = css(darken(skin, 0.2));
  g.beginPath();
  g.ellipse(x - 18 * u, headY + 2 * u, 5 * u, 8 * u, 0, 0, Math.PI * 2);
  g.fill();
  // slicked hair + moustache, eyes looking at the glass
  g.fillStyle = css(env.nc('#1a120c'));
  g.beginPath();
  g.ellipse(x, headY - 12 * u, 23 * u, 16 * u, 0, Math.PI, Math.PI * 2.05);
  g.quadraticCurveTo(x + 10 * u, headY - 18 * u, x - 22 * u, headY + 4 * u);
  g.fill();
  g.beginPath();
  g.moveTo(x + 2 * u, headY + 10 * u);
  g.quadraticCurveTo(x + 14 * u, headY + 6 * u, x + 22 * u, headY + 14 * u);
  g.quadraticCurveTo(x + 12 * u, headY + 12 * u, x + 2 * u, headY + 14 * u);
  g.fill();
  const look = L * 3 * u;
  g.fillStyle = css('#1a1010');
  g.beginPath();
  g.ellipse(x + 10 * u, headY - 2 * u - look, 2.2 * u, 2.6 * u, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = css('#1a1010', 0.7);
  g.lineWidth = 1.5 * u;
  g.beginPath();
  g.moveTo(x + 5 * u, headY - 8 * u);
  g.lineTo(x + 15 * u, headY - 9 * u);
  g.stroke();
  // arms: left holds the glass, right polishes with a towel
  const arm = (sx, sy, tx, ty, flip, col) => {
    const l1 = 40 * u, l2 = 40 * u;
    const dx = tx - sx, dy = ty - sy;
    const d = Math.min(l1 + l2 - 1, Math.hypot(dx, dy));
    const a = Math.atan2(dy, dx);
    const b = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * flip;
    const ex = sx + Math.cos(a + b) * l1, ey = sy + Math.sin(a + b) * l1;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = css(rim, 0.4);
    g.lineWidth = 18 * u;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(ex, ey);
    g.lineTo(tx, ty);
    g.stroke();
    g.strokeStyle = css('#000000', 0.5);
    g.lineWidth = 16 * u;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(ex, ey);
    g.lineTo(tx, ty);
    g.stroke();
    g.strokeStyle = css(darken(col, 0.18));
    g.lineWidth = 14 * u;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(ex, ey);
    g.stroke();
    // rolled-up sleeve, bare forearm
    g.strokeStyle = css(skin);
    g.lineWidth = 11 * u;
    g.beginPath();
    g.moveTo(ex, ey);
    g.lineTo(tx, ty);
    g.stroke();
    g.fillStyle = css(skin);
    g.beginPath();
    g.arc(tx, ty, 7 * u, 0, Math.PI * 2);
    g.fill();
  };
  arm(x - 34 * u, shY + 14 * u, gx - 4 * u, gy + 10 * u, 1, shirt);
  // the glass
  g.fillStyle = css('#e8f0ff', 0.25);
  g.beginPath();
  g.moveTo(gx - 14 * u, gy - 34 * u);
  g.lineTo(gx + 14 * u, gy - 34 * u);
  g.lineTo(gx + 11 * u, gy + 8 * u);
  g.lineTo(gx - 11 * u, gy + 8 * u);
  g.closePath();
  g.fill();
  g.strokeStyle = css('#ffffff', 0.55);
  g.lineWidth = 1.4 * u;
  g.stroke();
  g.fillStyle = css('#ffffff', 0.6);
  g.fillRect(gx - 9 * u, gy - 28 * u, 2 * u, 30 * u);
  if (L > 0.5) glow(g, gx, gy - 14 * u, 22 * u, '#fff4e0', (L - 0.5) * 1.2, true);
  arm(x + 34 * u, shY + 14 * u, hx + 6 * u, hy, -1, shirt);
  // towel
  g.fillStyle = css(env.nc('#f0ece0'));
  g.beginPath();
  g.moveTo(hx - 10 * u, hy - 8 * u);
  g.quadraticCurveTo(hx + 4 * u, hy - 14 * u, hx + 12 * u, hy - 4 * u);
  g.lineTo(hx + 10 * u + Math.sin(pol) * 3 * u, hy + 30 * u);
  g.quadraticCurveTo(hx, hy + 26 * u, hx - 8 * u, hy + 32 * u);
  g.closePath();
  g.fill();
  g.strokeStyle = css(env.nc('#a83a2a'), 0.7);
  g.lineWidth = 2 * u;
  g.beginPath();
  g.moveTo(hx - 7 * u, hy + 22 * u);
  g.lineTo(hx + 10 * u, hy + 20 * u);
  g.stroke();
  g.restore();
}
