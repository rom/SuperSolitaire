// Level-win endings 21–30 (see endings1.js for the contract).
import { TAU, clamp, lerp, span, ease, glow, spotlight, rng, PALETTES } from './fx.js';
import { deck52, SUITS } from './cards.js';
import { sky, sun, sea, sand, palm, vignette, vgrad, bricks, rrect, cloud, shadow, bigText, stars, curtains, woodFloor } from './paint.js';
import { livingRoom, breakRoom } from './endings2.js';

const card = (suit, rank) => ({ suit, rank });

// ---------------------------------------------------------------------------
// 21. Starfish — on the sand, the deck arranges itself into a five-armed star as the surf rolls in.
const starfish = {
  id: 'starfish',
  name: { en: 'Starfish', sv: 'Sjöstjärna' },
  dur: 7.5,
  setup() { return { d: deck52(21) }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    g.fillStyle = vgrad(g, 0, 0, W, H, [[0, '#f6e2b4'], [1, '#e0bd80']]);
    g.fillRect(0, 0, W, H);
    const r = rng(21);
    g.fillStyle = 'rgba(150,110,60,0.25)';
    for (let i = 0; i < 500; i++) g.fillRect(r() * W, r() * H, 2, 2);
    // shells
    for (let i = 0; i < 7; i++) {
      const x = r() * W, y = r() * H;
      g.fillStyle = ['#ffd1c4', '#fff2e0', '#f6b48a'][i % 3];
      g.beginPath();
      g.moveTo(x, y + 14 * u);
      g.arc(x, y, 14 * u, Math.PI * 0.85, Math.PI * 2.15);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(160,100,70,0.5)';
      g.lineWidth = 1.5 * u;
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x, y + 14 * u); g.lineTo(x + k * 6 * u, y - 10 * u); g.stroke(); }
    }
    const cx = W / 2, cy = H * 0.55, R = Math.min(W, H) * 0.36;
    const n = 30;
    for (let i = 0; i < n; i++) {
      const arm = i % 5, k = Math.floor(i / 5) / 6;
      const a = -Math.PI / 2 + arm * (TAU / 5);
      const rad = (0.15 + k * 0.85) * R;
      const e = ease.back(span(t, 0.2 + i * 0.07, 0.9 + i * 0.07));
      if (e <= 0) continue;
      const sx = cx + Math.cos(i * 1.7) * W, sy = cy + Math.sin(i * 1.3) * H;
      const sw = 1 + 0.05 * Math.sin(t * 3 + arm);
      S.cards.draw(g, st.d[i], lerp(sx, cx + Math.cos(a) * rad * sw, e), lerp(sy, cy + Math.sin(a) * rad * sw, e), (70 - k * 26) * u, { rot: a + Math.PI / 2, shadow: 0.6 });
    }
    const ck = ease.back(span(t, 2.6, 3.2));
    if (ck > 0) { glow(g, cx, cy, 120 * u, '#ffb347', 0.5 * ck); S.cards.draw(g, card('D', 1), cx, cy, 90 * u * ck, { rot: Math.sin(t) * 0.1, shadow: 1 }); }
    // the surf washes up from the top and back
    const wash = Math.max(0, Math.sin((t - 1) * 0.9)) * H * 0.32;
    gf.fillStyle = vgrad(gf, 0, 0, 0, wash + 40 * u, [[0, 'rgba(40,160,200,0.85)'], [0.8, 'rgba(120,220,240,0.45)'], [1, 'rgba(255,255,255,0)']]);
    gf.beginPath();
    gf.moveTo(0, 0);
    for (let x = 0; x <= W; x += W / 30) gf.lineTo(x, wash + Math.sin(x * 0.02 + t * 2) * 10 * u);
    gf.lineTo(W, 0);
    gf.closePath();
    gf.fill();
    gf.strokeStyle = 'rgba(255,255,255,0.85)';
    gf.lineWidth = 5 * u;
    gf.beginPath();
    for (let x = 0; x <= W; x += W / 30) gf.lineTo(x, wash + Math.sin(x * 0.02 + t * 2) * 10 * u);
    gf.stroke();
    vignette(gf, W, H, 0.3);
  },
};

// ---------------------------------------------------------------------------
// 22. Champagne Pop — the cork flies, foam erupts and a fountain of cards and confetti follows.
const champagne = {
  id: 'champagne-pop',
  name: { en: 'Champagne Pop', sv: 'Champagnekork' },
  dur: 7.5,
  setup() { return { d: deck52(22), out: [], n: 0 }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    sky(g, W, H, [[0, '#1a0d24'], [1, '#3a1430']]);
    for (let i = 0; i < 18; i++) glow(g, (i / 18) * W + Math.sin(t + i) * 10, H * (0.2 + (i % 4) * 0.15), 40 * u, PALETTES.gold[i % 5], 0.15);
    const bx = W / 2, by = H * 0.9;
    const shake = t < 1.4 ? Math.sin(t * 40) * 0.05 * span(t, 0.3, 1.4) : 0;
    const tilt = -0.25 + shake;
    gf.save();
    gf.translate(bx, by);
    gf.rotate(tilt);
    gf.fillStyle = vgrad(gf, -60 * u, 0, 60 * u, 0, [[0, '#0b3a1e'], [0.35, '#2a7a48'], [0.5, '#5fae7a'], [1, '#06200f']]);
    gf.beginPath();
    gf.moveTo(-60 * u, 0);
    gf.lineTo(-60 * u, -220 * u);
    gf.quadraticCurveTo(-60 * u, -280 * u, -20 * u, -320 * u);
    gf.lineTo(-20 * u, -400 * u);
    gf.lineTo(20 * u, -400 * u);
    gf.lineTo(20 * u, -320 * u);
    gf.quadraticCurveTo(60 * u, -280 * u, 60 * u, -220 * u);
    gf.lineTo(60 * u, 0);
    gf.closePath();
    gf.fill();
    gf.fillStyle = '#f2d98a';
    gf.fillRect(-21 * u, -400 * u, 42 * u, 70 * u);
    gf.fillStyle = '#fbf6e8';
    rrect(gf, -50 * u, -200 * u, 100 * u, 110 * u, 8 * u);
    gf.fill();
    gf.fillStyle = '#b8860b';
    gf.font = `900 ${34 * u}px serif`;
    gf.textAlign = 'center';
    gf.fillText('\u2660\u2665', 0, -140 * u);
    gf.restore();
    const mouth = [bx + Math.sin(tilt) * 400 * u, by - Math.cos(tilt) * 400 * u];
    if (t > 1.5 && !st.pop) { st.pop = true; S.cue('pop'); S.flash('#fff6d8', 300, 0.5); S.shake(0.6); st.cork = { x: mouth[0], y: mouth[1], vx: -300 * u, vy: -1100 * u, r: 0 }; }
    if (st.cork) {
      const c = st.cork;
      c.vy += 1400 * u * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += dt * 14;
      gf.save(); gf.translate(c.x, c.y); gf.rotate(c.r); gf.fillStyle = '#c89b5a'; rrect(gf, -12 * u, -16 * u, 24 * u, 32 * u, 5 * u); gf.fill(); gf.restore();
    }
    if (st.pop) {
      if (t < 4) S.fxf.emit(160, dt, () => { const a = tilt - Math.PI / 2 + (Math.random() - 0.5) * 0.5; const sp = (500 + Math.random() * 600) * u; return { kind: 'bubble', x: mouth[0], y: mouth[1], vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.8, drag: 0.6, size: (3 + Math.random() * 6) * u, life: 1.4, color: '#fff8e0' }; });
      while (st.n < Math.min(36, (t - 1.5) * 14)) {
        const a = tilt - Math.PI / 2 + (Math.random() - 0.5) * 0.9;
        const sp = (700 + Math.random() * 500) * u;
        st.out.push({ c: st.d[st.n % 52], x: mouth[0], y: mouth[1], vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 0, vr: (Math.random() - 0.5) * 12 });
        st.n++;
      }
      S.fx.emit(40, dt, () => ({ kind: 'confetti', x: Math.random() * W, y: -10, vx: 0, vy: 60 * u, g: 0.3, size: 10 * u, life: 5, color: PALETTES.gold[(Math.random() * 5) | 0] }));
    }
    for (const o of st.out) {
      o.vy += 1100 * u * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.r += o.vr * dt;
      S.cards.draw(g, o.c, o.x, o.y, 60 * u, { rot: o.r, flip: o.r * 0.3, shadow: 0.4 });
    }
    vignette(gf, W, H, 0.5);
  },
};

// ---------------------------------------------------------------------------
// 23. Conga Line — the resort's guests conga across the deck between tiki torches.
const conga = {
  id: 'conga-line',
  name: { en: 'Conga Line', sv: 'Kongaled' },
  dur: 8,
  setup(S) {
    S.useScene('resort', {});
    const ids = ['leilani', 'liv', 'ingrid', 'kai'];
    const h = Math.min(0.62, (S.W / 3.2) / (0.8 * S.H));
    const as = ids.map((id, i) => {
      const a = S.actor(id, { x: -0.2 - i * 0.22, y: 1.04, h });
      a.ch.setMood('excited');
      return a;
    });
    return { as };
  },
  async script(S, st) {
    for (let k = 0; k < 3; k++) {
      st.as.forEach((a, i) => a.ch.play(['dance', 'cheer', 'dance', 'clap'][(i + k) % 4]));
      await S.wait(2.4);
    }
  },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    g.fillStyle = 'rgba(40,10,0,0.2)';
    g.fillRect(0, 0, W, H);
    st.as.forEach((a, i) => {
      a.x = -0.2 + ((t * 0.17) - i * 0.24) + 0.05 * Math.sin(t * 4 + i);
      a.rot = Math.sin(t * 8 + i * 1.3) * 0.05;
      a.y = 1.04 - Math.abs(Math.sin(t * 4 + i)) * 0.02;
    });
    // tiki torches
    for (const tx of [0.06, 0.94]) {
      const x = tx * W, y = H * 0.35;
      gf.fillStyle = '#5a3a1a';
      gf.fillRect(x - 8 * u, y, 16 * u, H);
      gf.fillStyle = '#8a5a2a';
      rrect(gf, x - 18 * u, y - 30 * u, 36 * u, 40 * u, 6 * u);
      gf.fill();
      glow(gf, x, y - 50 * u, 120 * u, '#ff9a3c', 0.6 + 0.1 * Math.sin(t * 13 + tx));
      S.fxf.emit(30, dt, () => ({ kind: 'ember', x: x + (Math.random() - 0.5) * 16 * u, y: y - 40 * u, vx: (Math.random() - 0.5) * 20 * u, vy: -(80 + Math.random() * 80) * u, g: 0, drag: 0.5, size: (3 + Math.random() * 3) * u, life: 0.8, color: Math.random() < 0.5 ? '#ff8a3d' : '#ffd23f' }));
    }
    S.fxf.emit(30, dt, () => ({ kind: 'confetti', x: Math.random() * W, y: -10, vx: 0, vy: 60 * u, g: 0.3, size: 9 * u, life: 6, color: PALETTES.party[(Math.random() * 7) | 0] }));
    vignette(gf, W, H, 0.35);
  },
};

// ---------------------------------------------------------------------------
// 24. Marquee Lights — cards fly in to spell out the level number in theatre lights.
const DIGITS = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'],
};
const marquee = {
  id: 'marquee-lights',
  name: { en: 'Marquee Lights', sv: 'Marquee-ljus' },
  dur: 7.5,
  setup(S) {
    const lvl = String(Math.max(1, Math.round(S.spec.level || 24)));
    const cells = [];
    [...lvl].forEach((ch, di) => DIGITS[ch].forEach((row, y) => [...row].forEach((b, x) => { if (b === '1') cells.push({ di, x, y }); })));
    return { lvl, cells, d: deck52(24) };
  },
  draw(S, st, t) {
    const { g, gf, W, H, u } = S;
    sky(g, W, H, [[0, '#120818'], [1, '#2a0a1c']]);
    curtains(g, W, H, 1, ['#8c0f24', '#3a0410'], t);
    spotlight(g, W * 0.3, -20, -0.2, H * 1.2, W * 0.4, 'rgba(255,240,200,0.18)');
    spotlight(g, W * 0.7, -20, 0.2, H * 1.2, W * 0.4, 'rgba(255,240,200,0.18)');
    const nd = st.lvl.length;
    const cw = Math.min(W * 0.6 / (nd * 4), H * 0.55 / 5 / 1.4);
    const w = cw * 0.9;
    const x0 = W / 2 - (nd * 4 - 1) * cw / 2, y0 = H * 0.58 - 2 * cw * 1.4;
    st.cells.forEach((c, i) => {
      const k = ease.back(span(t, 0.3 + i * 0.08, 0.9 + i * 0.08));
      if (k <= 0) return;
      const tx = x0 + (c.di * 4 + c.x) * cw, ty = y0 + c.y * cw * 1.4;
      const x = lerp(W / 2, tx, k), y = lerp(H * 1.2, ty, k);
      const lit = 0.5 + 0.5 * Math.sin(t * 6 - i * 0.6);
      if (t > 2.5) glow(g, x, y, w, '#ffd76a', 0.25 * lit);
      S.cards.draw(g, st.d[i % 52], x, y, w, { flip: Math.max(0, 1 - k) + (t > 3 ? (Math.sin(t * 2 - i * 0.3) > 0.98 ? 0.3 : 0) : 0), shadow: 0.6, glow: t > 2.5 && lit > 0.8 ? '#ffd76a' : null });
    });
    // marquee bulbs around the frame
    const bx0 = x0 - cw, by0 = y0 - cw, bw = (nd * 4 - 1) * cw + 2 * cw, bh = 4 * cw * 1.4 + 2 * cw;
    const per = 2 * (bw + bh), nb = Math.floor(per / (22 * u));
    for (let i = 0; i < nb; i++) {
      let p = (i / nb) * per, x, y;
      if (p < bw) { x = bx0 + p; y = by0; } else if ((p -= bw) < bh) { x = bx0 + bw; y = by0 + p; } else if ((p -= bh) < bw) { x = bx0 + bw - p; y = by0 + bh; } else { p -= bw; x = bx0; y = by0 + bh - p; }
      const on = (Math.floor(t * 10) + i) % 3 === 0 || t > 5.5;
      g.fillStyle = on ? '#fff3c0' : '#5a4010';
      g.beginPath();
      g.arc(x, y, 5 * u, 0, TAU);
      g.fill();
      if (on) glow(g, x, y, 14 * u, '#ffd76a', 0.5);
    }
    vignette(gf, W, H, 0.5);
  },
};

// ---------------------------------------------------------------------------
// 25. Card Dominoes — a long snake of standing cards topples one into the next.
const dominoes = {
  id: 'card-dominoes',
  name: { en: 'Card Dominoes', sv: 'Kortdomino' },
  dur: 7.5,
  setup() { return { d: deck52(25) }; },
  draw(S, st, t) {
    const { g, gf, W, H, u } = S;
    livingRoom(g, W, H, u, t);
    // rug as the stage
    g.fillStyle = '#20476b';
    g.beginPath();
    g.ellipse(W / 2, H * 0.84, W * 0.48, H * 0.13, 0, 0, TAU);
    g.fill();
    const n = 40;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1);
      pts.push([W * (0.08 + q * 0.84), H * (0.86 + Math.sin(q * TAU * 1.5) * 0.05 - q * 0.06)]);
    }
    const w = Math.min(W / n * 1.4, 44 * u), h = w * 1.4;
    for (let i = n - 1; i >= 0; i--) {
      const [x, y] = pts[i];
      const k = ease.in(span(t, 0.8 + i * 0.12, 1.0 + i * 0.12));
      if (k > 0 && k < 1 && !pts[i].c) { pts[i].c = 1; }
      if (k >= 1 && !st['c' + i]) { st['c' + i] = 1; if (i % 3 === 0) S.cue('tick'); }
      const a = k * 1.3;
      g.save();
      g.translate(x + w * 0.5, y);
      g.rotate(a);
      S.cards.draw(g, st.d[i % 52], -w * 0.5, -h / 2, w, { flip: i % 2 ? 1 : 0, shadow: 0.6 });
      g.restore();
    }
    // a little push at the start
    const fk = span(t, 0.2, 0.8) * (1 - span(t, 0.8, 1.2));
    if (fk > 0) {
      g.fillStyle = '#e8b98a';
      g.beginPath();
      g.ellipse(pts[0][0] - 50 * u + fk * 30 * u, pts[0][1] - h * 0.7, 24 * u, 14 * u, 0, 0, TAU);
      g.fill();
    }
    if (t > 0.8 + n * 0.12 && !st.done) { st.done = true; S.cue('chime'); S.fxf.burst(pts[n - 1][0], pts[n - 1][1] - h, 60, { speed: 600 * u, life: 2, size: 9 * u }); }
    vignette(gf, W, H, 0.45);
  },
};

// ---------------------------------------------------------------------------
// 26. Paper Plane Squadron — cards fold into planes and loop the loop past the office window.
const planes = {
  id: 'paper-planes',
  name: { en: 'Paper Plane Squadron', sv: 'Pappersflygeskadern' },
  dur: 7.5,
  setup() { return { d: deck52(26), trails: [] }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    sky(g, W, H, [[0, '#4a9be8'], [1, '#d6ecff']]);
    cloud(g, W * 0.2 + t * 12 * u, H * 0.22, 60 * u, 0.9);
    cloud(g, W * 0.7 + t * 8 * u, H * 0.4, 70 * u, 0.85);
    cloud(g, W * 0.45 - t * 6 * u, H * 0.65, 50 * u, 0.8);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = t - i * 0.35;
      if (a < 0) continue;
      const pathPt = (s) => {
        const x = -0.1 * W + s * 0.24 * W;
        const loop = Math.max(0, Math.min(1, (s - 2.2) / 1.2));
        const ang = loop * TAU;
        return [x - Math.sin(ang) * H * 0.12 + (loop > 0 && loop < 1 ? 0 : 0), H * (0.25 + i * 0.09) + (1 - Math.cos(ang)) * -H * 0.12];
      };
      const [x, y] = pathPt(a);
      const [x2, y2] = pathPt(a + 0.02);
      const head = Math.atan2(y2 - y, x2 - x);
      st.trails.push({ x, y, t, i });
      // the plane: a card folded into a dart (two triangles)
      const img = S.cards.img(st.d[i], 60 * u, i % 2 === 1);
      for (const sd of [-1, 1]) {
        gf.save();
        gf.translate(x, y);
        gf.rotate(head);
        gf.beginPath();
        gf.moveTo(40 * u, 0);
        gf.lineTo(-30 * u, sd * 22 * u * (0.7 + 0.3 * Math.sin(t * 8 + i)));
        gf.lineTo(-22 * u, 0);
        gf.closePath();
        gf.save();
        gf.clip();
        gf.drawImage(img, -30 * u, -42 * u, 60 * u, 84 * u);
        gf.restore();
        gf.strokeStyle = 'rgba(0,0,0,0.3)';
        gf.lineWidth = 1;
        gf.stroke();
        gf.restore();
      }
    }
    st.trails = st.trails.filter((p) => t - p.t < 1.2);
    g.save();
    g.lineCap = 'round';
    for (const p of st.trails) {
      g.globalAlpha = 0.5 * (1 - (t - p.t) / 1.2);
      g.fillStyle = PALETTES.party[p.i % 7];
      g.beginPath();
      g.arc(p.x, p.y, 4 * u, 0, TAU);
      g.fill();
    }
    g.restore();
    // window frame in front: we watch from the break room
    gf.fillStyle = '#e9eef0';
    const fw = 26 * u;
    gf.fillRect(0, 0, W, fw);
    gf.fillRect(0, H - fw * 3, W, fw * 3);
    gf.fillRect(0, 0, fw, H);
    gf.fillRect(W - fw, 0, fw, H);
    gf.fillRect(W / 2 - fw / 2, 0, fw, H);
    gf.fillStyle = '#b8c4c8';
    gf.fillRect(0, H - fw * 3, W, 6 * u);
    vignette(gf, W, H, 0.3);
  },
};

// ---------------------------------------------------------------------------
// 27. Plinko — cards bounce down a café peg board into the prize slots.
const plinko = {
  id: 'plinko',
  name: { en: 'Plinko', sv: 'Plinko' },
  dur: 7.5,
  setup() { return { d: deck52(27), balls: [], n: 0, hits: new Array(9).fill(0) }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    g.fillStyle = vgrad(g, 0, 0, 0, H, [[0, '#3a2414'], [1, '#1a0e06']]);
    g.fillRect(0, 0, W, H);
    const bw = Math.min(W * 0.8, H * 0.95), x0 = W / 2 - bw / 2, y0 = H * 0.08, bh = H * 0.84;
    g.fillStyle = vgrad(g, x0, 0, x0 + bw, 0, [[0, '#155a8a'], [0.5, '#2a8ac0'], [1, '#155a8a']]);
    rrect(g, x0, y0, bw, bh, 20 * u);
    g.fill();
    const rows = 9, sp = bw / 10;
    const pegs = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < 10 - (r % 2); c++) pegs.push([x0 + sp * (c + 0.5 + (r % 2) * 0.5), y0 + bh * 0.12 + r * bh * 0.075]);
    for (const [px, py] of pegs) {
      g.fillStyle = '#e8eef2';
      g.beginPath();
      g.arc(px, py, 5 * u, 0, TAU);
      g.fill();
    }
    const slotY = y0 + bh * 0.82;
    for (let s = 0; s < 9; s++) {
      const sx = x0 + sp * (s + 1);
      g.fillStyle = s === 4 ? '#ffd447' : 'rgba(255,255,255,0.15)';
      g.fillRect(sx - 2 * u, slotY, 4 * u, bh * 0.16);
      const lit = st.hits[s] > 0 ? Math.max(0, 1 - (t - st.hits[s]) * 1.5) : 0;
      if (lit > 0) glow(g, sx + sp / 2, slotY + bh * 0.08, sp, '#ffd447', lit);
    }
    bigText(g, '\u2605', x0 + sp * 5, slotY + bh * 0.1, sp * 0.6, '#ffd447', { glow: '#ffd447' });
    while (st.n < 18 && st.n * 0.3 < t) {
      st.balls.push({ c: st.d[st.n], x: x0 + bw / 2 + (Math.random() - 0.5) * sp, y: y0 + bh * 0.04, vx: (Math.random() - 0.5) * 60 * u, vy: 0, r: 0 });
      st.n++;
    }
    const cw = 34 * u;
    for (const b of st.balls) {
      if (!b.done) {
        b.vy += 1200 * u * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.r += b.vx * dt * 0.02;
        for (const [px, py] of pegs) {
          const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
          if (d < cw * 0.6) {
            const nx = dx / d, ny = dy / d;
            b.x = px + nx * cw * 0.6; b.y = py + ny * cw * 0.6;
            const dot = b.vx * nx + b.vy * ny;
            b.vx = (b.vx - 2 * dot * nx) * 0.55 + (Math.random() - 0.5) * 80 * u;
            b.vy = (b.vy - 2 * dot * ny) * 0.55;
          }
        }
        b.x = clamp(b.x, x0 + cw, x0 + bw - cw);
        if (b.y > slotY + bh * 0.1) {
          b.done = true; b.y = slotY + bh * 0.1;
          const s = clamp(Math.floor((b.x - x0) / sp - 0.5), 0, 8);
          st.hits[s] = t;
          S.cue('ding');
          if (s === 4) S.fxf.burst(b.x, b.y, 30, { kind: 'star', colors: PALETTES.gold, speed: 400 * u, life: 1, size: 5 * u, g: 0.2 });
        }
      }
      S.cards.draw(g, b.c, b.x, b.y, cw, { rot: b.r, shadow: 0.5 });
    }
    vignette(gf, W, H, 0.45);
  },
};

// ---------------------------------------------------------------------------
// 28. Card Kites — a breezy beach sky full of card kites with ribbon tails.
const kites = {
  id: 'card-kites',
  name: { en: 'Card Kites', sv: 'Kortdrakar' },
  dur: 7.5,
  setup() { return { d: deck52(28) }; },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    const hz = H * 0.7;
    sky(g, W, H, [[0, '#3b9ef0'], [0.7, '#bfe6ff']], 0, hz);
    sun(g, W * 0.85, H * 0.15, 46 * u, '#fffbe6', '#ffd34d');
    for (let i = 0; i < 4; i++) cloud(g, ((i * 0.3 + t * 0.02) % 1.3) * W - W * 0.1, H * (0.12 + i * 0.1), (40 + i * 10) * u, 0.85);
    sea(g, W, H, hz, t, { top: '#2c8fc2', bot: '#1a6a9a', sx: W * 0.85, glint: '#ffffff' });
    sand(g, W, H, H * 0.82, t, u);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const ax = W * (0.12 + i * 0.19), ay = H * 0.95;
      const rise = ease.out(span(t, 0.2 + i * 0.3, 2.2 + i * 0.3));
      const kx = ax + W * 0.08 + Math.sin(t * 0.9 + i * 1.7) * W * 0.05;
      const ky = lerp(ay, H * (0.18 + (i % 3) * 0.12), rise) + Math.sin(t * 1.4 + i) * 20 * u;
      // string
      g.strokeStyle = 'rgba(255,255,255,0.7)';
      g.lineWidth = 1.2 * u;
      g.beginPath();
      g.moveTo(ax, ay);
      g.quadraticCurveTo((ax + kx) / 2 + 40 * u, (ay + ky) / 2 + 60 * u, kx, ky + 40 * u);
      g.stroke();
      // tail
      g.strokeStyle = PALETTES.party[i];
      g.lineWidth = 4 * u;
      g.beginPath();
      for (let k = 0; k < 20; k++) {
        const q = k / 19;
        const x = kx - q * 120 * u * rise + Math.sin(t * 6 - q * 8 + i) * 14 * u * q;
        const y = ky + 50 * u + q * 90 * u;
        k ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      for (let k = 1; k < 5; k++) {
        const q = k / 5;
        const x = kx - q * 120 * u * rise + Math.sin(t * 6 - q * 8 + i) * 14 * u * q, y = ky + 50 * u + q * 90 * u;
        g.fillStyle = PALETTES.party[(i + k) % 7];
        g.beginPath();
        g.moveTo(x - 8 * u, y - 5 * u); g.lineTo(x + 8 * u, y + 5 * u); g.lineTo(x + 8 * u, y - 5 * u); g.lineTo(x - 8 * u, y + 5 * u);
        g.closePath();
        g.fill();
      }
      S.cards.draw(g, st.d[i * 3], kx, ky, 70 * u, { rot: Math.PI / 4 + Math.sin(t * 2 + i) * 0.15, shadow: 0.4 });
      // kite flyers: little silhouettes
      g.fillStyle = '#3a2a1a';
      g.beginPath();
      g.arc(ax, ay - 34 * u, 8 * u, 0, TAU);
      g.fill();
      g.fillRect(ax - 6 * u, ay - 26 * u, 12 * u, 26 * u);
    }
    S.fx.emit(6, dt, () => ({ kind: 'petal', x: -10, y: Math.random() * H * 0.6, vx: 160 * u, vy: 0, g: 0.02, drag: 0, size: 4 * u, life: 6, color: 'rgba(255,255,255,0.8)' }));
  },
};

// ---------------------------------------------------------------------------
// 29. Bullseye — cards spin through the bar and thunk into the dartboard; the last hits dead centre.
const bullseye = {
  id: 'bullseye',
  name: { en: 'Bullseye', sv: 'Mitt i prick' },
  dur: 7.5,
  setup() { return { d: deck52(29) }; },
  draw(S, st, t) {
    const { g, gf, W, H, u } = S;
    bricks(g, W, H, 0, H, '#4a2420', '#1a0a08', u);
    g.fillStyle = 'rgba(0,0,0,0.4)';
    g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.55, R = Math.min(W, H) * 0.3;
    spotlight(g, cx, -20, 0, H * 1.1, R * 3.5, 'rgba(255,240,200,0.22)');
    shadow(g, cx + 10 * u, cy + 14 * u, R * 1.15, R * 1.1, 0.5);
    g.fillStyle = '#111';
    g.beginPath();
    g.arc(cx, cy, R * 1.12, 0, TAU);
    g.fill();
    for (let s = 0; s < 20; s++) {
      const a0 = (s / 20) * TAU - Math.PI / 20 - Math.PI / 2, a1 = a0 + TAU / 20;
      for (const [r0, r1, c1, c2] of [[0.95, 1.0, '#d02a2a', '#1a8a3a'], [0.6, 0.95, '#f2e6c8', '#111'], [0.55, 0.6, '#d02a2a', '#1a8a3a'], [0.12, 0.55, '#f2e6c8', '#111']]) {
        g.fillStyle = s % 2 ? c1 : c2;
        g.beginPath();
        g.arc(cx, cy, R * r1, a0, a1);
        g.arc(cx, cy, R * r0, a1, a0, true);
        g.closePath();
        g.fill();
      }
    }
    g.fillStyle = '#1a8a3a';
    g.beginPath(); g.arc(cx, cy, R * 0.12, 0, TAU); g.fill();
    g.fillStyle = '#d02a2a';
    g.beginPath(); g.arc(cx, cy, R * 0.05, 0, TAU); g.fill();
    const targets = [[0.62, -0.5], [-0.7, 0.2], [0.3, 0.72], [-0.35, -0.65], [0.75, 0.3], [0, 0]];
    targets.forEach(([dx, dy], i) => {
      const t0 = 0.5 + i * 0.75 + (i === 5 ? 0.5 : 0);
      const k = span(t, t0, t0 + 0.45);
      if (k <= 0) return;
      const tx = cx + dx * R, ty = cy + dy * R;
      const sx = W * (i % 2 ? 1.2 : -0.2), sy = H * 0.9;
      const x = lerp(sx, tx, k), y = lerp(sy, ty, k) - Math.sin(k * Math.PI) * H * 0.2;
      const c = i === 5 ? card('S', 1) : st.d[i];
      if (k >= 1 && !st['h' + i]) {
        st['h' + i] = 1;
        S.cue('thunk');
        S.shake(i === 5 ? 0.8 : 0.25);
        if (i === 5) { S.flash('#fff', 300, 0.6); S.fxf.burst(tx, ty, 80, { speed: 700 * u, life: 2.2, size: 10 * u }); }
      }
      const wob = k >= 1 ? Math.sin((t - t0 - 0.45) * 30) * Math.exp(-(t - t0 - 0.45) * 5) * 0.15 : 0;
      S.cards.draw(gf, c, x, y, (i === 5 ? 100 : 70) * u, { rot: k < 1 ? k * TAU * 3 : 0.3 * dx + wob, shadow: 0.8, glow: i === 5 && k >= 1 ? '#ffd76a' : null });
    });
    vignette(gf, W, H, 0.55);
  },
};

// ---------------------------------------------------------------------------
// 30. The Grand Illusion — Marvello the magician pulls the whole deck (and a few doves) out of his hat.
function dove(g, x, y, s, flap) {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#fff';
  g.beginPath();
  g.ellipse(0, 0, s, s * 0.45, 0, 0, TAU);
  g.fill();
  g.beginPath();
  g.arc(s * 0.85, -s * 0.25, s * 0.32, 0, TAU);
  g.fill();
  g.fillStyle = '#f0a020';
  g.beginPath();
  g.moveTo(s * 1.12, -s * 0.25); g.lineTo(s * 1.38, -s * 0.18); g.lineTo(s * 1.12, -s * 0.12);
  g.fill();
  g.fillStyle = '#eef2f8';
  g.beginPath();
  g.moveTo(-s * 0.2, -s * 0.1);
  g.quadraticCurveTo(-s * 0.4, -s * 1.6 * Math.sin(flap), s * 0.4, -s * 1.3 * Math.sin(flap) - s * 0.1);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(-s, 0); g.lineTo(-s * 1.5, -s * 0.3); g.lineTo(-s * 1.5, s * 0.3);
  g.closePath();
  g.fill();
  g.restore();
}

const illusion = {
  id: 'grand-illusion',
  name: { en: 'The Grand Illusion', sv: 'Den stora illusionen' },
  dur: 8,
  setup(S) {
    S.useScene('resort', { night: true });
    const m = S.actor('marvello', { x: 0.3, y: 1.03, h: 0.86, table: true });
    m.ch.setMood('smug');
    return { m, d: deck52(30), out: [], doves: [] };
  },
  async script(S, st) {
    const c = st.m.ch;
    await S.wait(0.4);
    c.play('point');
    await S.wait(2.4);
    c.play('fan');
    await S.wait(2.2);
    c.setMood('happy');
    c.say({ en: 'Ta-daa! And for my next trick — you win!', sv: 'Tadaa! Och mitt nästa trick — du vinner!' }, 2800);
    c.play('cheer');
  },
  draw(S, st, t, dt) {
    const { g, gf, W, H, u } = S;
    g.fillStyle = 'rgba(20,0,40,0.4)';
    g.fillRect(0, 0, W, H);
    spotlight(g, W * 0.68, -20, 0, H * 1.1, W * 0.45, 'rgba(200,150,255,0.25)');
    // the top hat on a little table
    const hx = W * 0.68, hy = H * 0.78;
    g.fillStyle = '#3a1a4a';
    g.fillRect(hx - 6 * u, hy, 12 * u, H);
    g.fillStyle = '#5a2a6a';
    g.beginPath();
    g.ellipse(hx, hy, 90 * u, 14 * u, 0, 0, TAU);
    g.fill();
    const hop = t > 1.0 && t < 1.4 ? Math.sin((t - 1) * Math.PI / 0.4) * 10 * u : 0;
    gf.save();
    gf.translate(hx, hy - 12 * u - hop);
    gf.fillStyle = '#0d0d12';
    gf.beginPath();
    gf.ellipse(0, 0, 80 * u, 16 * u, 0, 0, TAU);
    gf.fill();
    gf.fillStyle = vgrad(gf, -55 * u, 0, 55 * u, 0, [[0, '#060608'], [0.5, '#26262e'], [1, '#060608']]);
    gf.fillRect(-55 * u, -4 * u, 110 * u, 18 * u);
    gf.fillStyle = '#a01030';
    gf.fillRect(-55 * u, -4 * u, 110 * u, 12 * u);
    gf.restore();
    // the hat is upside down: its crown below the brim, the opening on top
    g.fillStyle = vgrad(g, hx - 55 * u, 0, hx + 55 * u, 0, [[0, '#060608'], [0.5, '#2a2a34'], [1, '#060608']]);
    g.fillRect(hx - 55 * u, hy - 12 * u - hop, 110 * u, 0);
    if (t > 1.2 && !st.puff) { st.puff = true; S.cue('poof'); S.fxf.burst(hx, hy - 30 * u, 40, { kind: 'smoke', colors: ['rgba(230,220,255,0.9)'], speed: 200 * u, life: 1.6, size: 30 * u, g: -0.05 }); S.fxf.burst(hx, hy - 30 * u, 40, { kind: 'star', colors: ['#b46bff', '#ffffff', '#ffd76a'], speed: 400 * u, life: 1.2, size: 5 * u, g: 0 }); }
    // cards stream up out of the hat in a spiral ribbon
    if (t > 1.3 && t < 6) while (st.out.length < (t - 1.3) * 12) st.out.push({ c: st.d[st.out.length % 52], born: t, ph: Math.random() * TAU });
    for (const o of st.out) {
      const a = t - o.born;
      const x = hx + Math.sin(a * 3 + o.ph) * (20 + a * 90) * u;
      const y = hy - 30 * u - a * 260 * u + a * a * 40 * u;
      const al = clamp(3 - a, 0, 1);
      if (al > 0) S.cards.draw(Math.cos(a * 3 + o.ph) > 0 ? gf : g, o.c, x, y, 52 * u, { rot: Math.sin(a * 3 + o.ph) * 0.6, flip: a * 1.5, alpha: al, shadow: 0.3 });
    }
    // doves
    if (t > 3.6) while (st.doves.length < Math.min(5, (t - 3.6) * 3)) st.doves.push({ born: t, dir: st.doves.length % 2 ? 1 : -1, k: st.doves.length });
    for (const d of st.doves) {
      const a = t - d.born;
      dove(gf, hx + d.dir * a * (180 + d.k * 30) * u, hy - 40 * u - a * (200 + d.k * 40) * u, 26 * u, a * 14);
    }
    S.fx.emit(10, dt, () => ({ kind: 'star', x: hx + (Math.random() - 0.5) * 200 * u, y: hy - Math.random() * H * 0.6, vx: 0, vy: -20 * u, g: 0, drag: 0, size: 4 * u, life: 1.2, color: '#d9b8ff' }));
    vignette(gf, W, H, 0.5);
  },
};

export const ENDINGS_3 = [starfish, champagne, conga, marquee, dominoes, planes, plinko, kites, bullseye, illusion];
export { SUITS, stars, palm, woodFloor, breakRoom };
