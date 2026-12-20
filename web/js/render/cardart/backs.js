// Card back designs. Every design draws into the inner panel of a 100x140 card.
import { CW, CH, rrect, rrectPath, rng, mix, shade, rgba } from './util.js';
import { SUIT_PATHS, drawSuit } from './suits.js';

const M = 4.2; // white border width
const IX = M, IY = M, IW = CW - 2 * M, IH = CH - 2 * M, IR = 3.5;
const cx = CW / 2, cy = CH / 2;

function lattice(base, light, dark) {
  return (g) => {
    const gr = g.createRadialGradient(cx, cy, 10, cx, cy, 90); gr.addColorStop(0, shade(base, 0.12)); gr.addColorStop(1, shade(base, -0.2));
    g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    const s = 7;
    g.lineWidth = 0.55; g.strokeStyle = rgba(light, 0.75);
    for (let i = -30; i < 40; i++) {
      g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s + CH, CH); g.stroke();
      g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s - CH, CH); g.stroke();
    }
    // small diamonds at the crossings
    g.fillStyle = rgba(light, 0.9);
    for (let y = 0; y <= CH + s; y += s / 2) for (let x = ((y / (s / 2)) % 2) * (s / 2); x <= CW + s; x += s) {
      g.beginPath(); g.moveTo(x, y - 1.1); g.lineTo(x + 0.8, y); g.lineTo(x, y + 1.1); g.lineTo(x - 0.8, y); g.closePath(); g.fill();
    }
    g.fillStyle = rgba(dark, 0.35);
    for (let y = s / 4; y <= CH; y += s / 2) for (let x = ((Math.round(y / (s / 2) - 0.5)) % 2) * (s / 2) + s / 2; x <= CW + s; x += s) { g.beginPath(); g.arc(x, y, 0.7, 0, 7); g.fill(); }
    // inner double frame + central medallion
    g.strokeStyle = light; g.lineWidth = 0.9; g.beginPath(); rrect(g, IX + 3, IY + 3, IW - 6, IH - 6, 2.5); g.stroke();
    g.lineWidth = 0.4; g.beginPath(); rrect(g, IX + 4.6, IY + 4.6, IW - 9.2, IH - 9.2, 2); g.stroke();
    g.fillStyle = base; g.beginPath(); g.ellipse(cx, cy, 15, 19, 0, 0, 7); g.fill();
    g.lineWidth = 0.8; g.stroke(); g.lineWidth = 0.4; g.beginPath(); g.ellipse(cx, cy, 13, 17, 0, 0, 7); g.stroke();
    for (const [s2, dy] of [['S', -7], ['H', 7]]) drawSuit(g, s2, cx - 5, cy + dy - 0, 7, light);
    for (const [s2, dy] of [['D', -7], ['C', 7]]) drawSuit(g, s2, cx + 5, cy + dy, 7, light);
  };
}

function fleur(g, x, y, s, color) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, -10); g.bezierCurveTo(4, -6, 4, -1, 0, 3); g.bezierCurveTo(-4, -1, -4, -6, 0, -10);
  g.moveTo(-1, 2); g.bezierCurveTo(-6, 4, -11, 0, -9, -5); g.bezierCurveTo(-7, -2, -4, -1, -1, -1);
  g.moveTo(1, 2); g.bezierCurveTo(6, 4, 11, 0, 9, -5); g.bezierCurveTo(7, -2, 4, -1, 1, -1);
  g.rect(-5, 2, 10, 1.6);
  g.moveTo(-1.2, 3.6); g.lineTo(1.2, 3.6); g.lineTo(2.6, 9); g.lineTo(0, 7.5); g.lineTo(-2.6, 9); g.closePath();
  g.fill(); g.restore();
}

const DESIGNS = {
  'classic-blue': lattice('#1f4aa8', '#dbe6ff', '#081b4a'),
  'classic-red': lattice('#b3202d', '#ffe0e0', '#4a060c'),
  royal(g) {
    const gr = g.createRadialGradient(cx, cy, 8, cx, cy, 90); gr.addColorStop(0, '#24357a'); gr.addColorStop(1, '#0c1338');
    g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    for (let y = 6, r = 0; y < CH; y += 10, r++) for (let x = 6 + (r % 2) * 7; x < CW; x += 14) fleur(g, x, y, 0.32, 'rgba(214,178,90,0.22)');
    const gold = '#d6b25a';
    g.strokeStyle = gold; g.lineWidth = 1; g.beginPath(); rrect(g, IX + 3, IY + 3, IW - 6, IH - 6, 3); g.stroke();
    // laurel
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + s * (0.35 + i * 0.22); const x = cx + Math.cos(a) * 27, y = cy + 6 + Math.sin(a) * 30;
      g.fillStyle = i % 2 ? '#c9a24a' : '#e6c878'; g.beginPath(); g.ellipse(x, y, 3.4, 1.4, a + s * 1.1, 0, 7); g.fill();
    }
    // shield
    const sh = new Path2D('M36,52 L64,52 L64,70 C64,82 56,88 50,92 C44,88 36,82 36,70 Z');
    const sg = g.createLinearGradient(36, 52, 64, 92); sg.addColorStop(0, '#c4283a'); sg.addColorStop(1, '#6e0f1c');
    g.fillStyle = sg; g.fill(sh); g.lineWidth = 1.2; g.strokeStyle = gold; g.stroke(sh);
    g.save(); g.clip(sh); g.fillStyle = '#1d2b6e'; g.fillRect(50, 52, 14, 20); g.fillRect(36, 72, 14, 20); g.restore();
    fleur(g, 43, 62, 0.45, gold); fleur(g, 57, 82, 0.45, gold); drawSuit(g, 'S', 57, 62, 9, gold); drawSuit(g, 'H', 43, 80, 8, gold);
    // crown
    const cr = new Path2D('M38,50 L37,38 L42,43 L45,34 L48,42 L50,31 L52,42 L55,34 L58,43 L63,38 L62,50 Z');
    const cg = g.createLinearGradient(0, 31, 0, 50); cg.addColorStop(0, '#fff0b0'); cg.addColorStop(0.5, '#d6b25a'); cg.addColorStop(1, '#8a6a1e');
    g.fillStyle = cg; g.fill(cr); g.lineWidth = 0.5; g.strokeStyle = '#5a4210'; g.stroke(cr);
    for (const [x, y] of [[37, 38], [45, 34], [50, 31], [55, 34], [63, 38]]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 1.1, 0, 7); g.fill(); }
    g.fillStyle = '#c4283a'; g.beginPath(); g.arc(50, 46, 1.6, 0, 7); g.fill();
    // ribbon
    g.fillStyle = '#c4283a'; g.beginPath(); g.moveTo(28, 98); g.lineTo(72, 98); g.lineTo(76, 103); g.lineTo(72, 108); g.lineTo(28, 108); g.lineTo(24, 103); g.closePath(); g.fill(); g.strokeStyle = gold; g.lineWidth = 0.5; g.stroke();
    g.fillStyle = gold; g.font = 'bold 5px "Liberation Serif", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SUPER SOLITAIRE', 50, 103.4);
  },
  damask(g) {
    const base = '#6e1424';
    g.fillStyle = base; g.fillRect(0, 0, CW, CH);
    const motif = (x, y, s) => {
      g.save(); g.translate(x, y); g.scale(s, s);
      g.fillStyle = 'rgba(255,190,170,0.16)';
      g.beginPath();
      for (const sx of [-1, 1]) {
        g.moveTo(0, -18); g.bezierCurveTo(sx * 10, -14, sx * 12, -4, sx * 6, 2); g.bezierCurveTo(sx * 12, 6, sx * 10, 16, 0, 18);
      }
      g.fill();
      g.fillStyle = 'rgba(255,210,190,0.22)';
      g.beginPath(); g.ellipse(0, 0, 3, 7, 0, 0, 7); g.fill();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.beginPath(); g.ellipse(sx * 5, sy * 9, 1.6, 4, sx * sy * 0.6, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,200,170,0.25)'; g.lineWidth = 0.6;
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(0, -20); g.bezierCurveTo(sx * 14, -22, sx * 18, -8, sx * 12, 0); g.bezierCurveTo(sx * 18, 8, sx * 14, 22, 0, 20); g.stroke(); g.beginPath(); g.arc(sx * 11, 0, 1.6, 0, 7); g.stroke(); }
      g.restore();
    };
    for (let r = 0, y = 4; y < CH + 20; y += 22, r++) for (let x = (r % 2) * 16 - 8; x < CW + 20; x += 32) motif(x, y, 0.6);
    g.strokeStyle = '#d9a86a'; g.lineWidth = 0.8; g.beginPath(); rrect(g, IX + 2.5, IY + 2.5, IW - 5, IH - 5, 2.5); g.stroke();
  },
  'deco-sunburst'(g) {
    g.fillStyle = '#121214'; g.fillRect(0, 0, CW, CH);
    const gold = '#d4af37';
    g.save(); g.translate(cx, cy);
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; g.fillStyle = i % 2 ? rgba(gold, 0.85) : rgba(gold, 0.18); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); g.lineTo(Math.cos(a + Math.PI / 24) * 120, Math.sin(a + Math.PI / 24) * 120); g.closePath(); g.fill(); }
    g.restore();
    // stepped frames
    for (let i = 0; i < 4; i++) {
      const o = 8 + i * 6;
      g.fillStyle = i % 2 ? '#121214' : '#1d1d22'; g.strokeStyle = gold; g.lineWidth = 0.7;
      const p = new Path2D(); const s = 5;
      p.moveTo(o + s, o + 10); p.lineTo(CW - o - s, o + 10); p.lineTo(CW - o, o + 10 + s); p.lineTo(CW - o, CH - o - 10 - s); p.lineTo(CW - o - s, CH - o - 10); p.lineTo(o + s, CH - o - 10); p.lineTo(o, CH - o - 10 - s); p.lineTo(o, o + 10 + s); p.closePath();
      if (i === 3) { g.fill(p); }
      g.stroke(p);
    }
    g.save(); g.translate(cx, cy);
    g.fillStyle = gold; g.beginPath(); g.moveTo(0, -16); g.lineTo(10, 0); g.lineTo(0, 16); g.lineTo(-10, 0); g.closePath(); g.fill();
    g.fillStyle = '#121214'; g.beginPath(); g.moveTo(0, -11); g.lineTo(6.5, 0); g.lineTo(0, 11); g.lineTo(-6.5, 0); g.closePath(); g.fill();
    g.fillStyle = gold; g.beginPath(); g.arc(0, 0, 2.6, 0, 7); g.fill();
    g.restore();
  },
  celtic(g) {
    g.fillStyle = '#1c5a3a'; g.fillRect(0, 0, CW, CH);
    const gr = g.createRadialGradient(cx, cy, 5, cx, cy, 80); gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    const band = '#e8d9a0', edge = '#0d2e1c';
    const strand = (p, w = 2.4) => { g.strokeStyle = edge; g.lineWidth = w + 1.4; g.stroke(p); g.strokeStyle = band; g.lineWidth = w; g.stroke(p); };
    // interlaced rings (central knot), drawn in arcs to fake over/under
    const rings = [[cx, cy - 11], [cx + 11, cy], [cx, cy + 11], [cx - 11, cy]];
    for (const [x, y] of rings) { const p = new Path2D(); p.arc(x, y, 12, 0, Math.PI * 2); strand(p); }
    for (const [x, y] of rings) { const p = new Path2D(); p.arc(x, y, 12, -0.4, 0.9); strand(p); }
    // triquetras in corners
    const triq = (x, y, s) => {
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 - Math.PI / 2; const p = new Path2D(); p.arc(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.62, a + Math.PI - 1.05, a + Math.PI + 1.05); strand(p, 1.4); }
      const c = new Path2D(); c.arc(x, y, s * 0.42, 0, 7); strand(c, 1);
    };
    triq(22, 24, 12); triq(78, 24, 12); triq(22, 116, 12); triq(78, 116, 12);
    // border braid
    const bp = new Path2D();
    for (let y = 14; y <= 126; y += 0.8) { const t = (y - 14) / 8; bp.lineTo(10 + Math.sin(t * Math.PI) * 2.2, y); }
    strand(bp, 1.2);
    const bp2 = new Path2D(); for (let y = 14; y <= 126; y += 0.8) { const t = (y - 14) / 8; bp2.lineTo(90 - Math.sin(t * Math.PI) * 2.2, y); } strand(bp2, 1.2);
  },
  mandala(g) {
    const gr = g.createRadialGradient(cx, cy, 2, cx, cy, 90); gr.addColorStop(0, '#5a1f7a'); gr.addColorStop(1, '#22093a');
    g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    const layers = [[40, 24, 9, '#f6a23c', 0.5], [32, 20, 7, '#ef5b7a', 0], [25, 16, 6, '#ffd36b', 0.5], [18, 12, 5, '#7fd3d0', 0], [11, 10, 4, '#f6a23c', 0.5]];
    g.save(); g.translate(cx, cy);
    for (const [r, n, len, col, off] of layers) {
      for (let i = 0; i < n; i++) {
        const a = ((i + off) / n) * Math.PI * 2;
        g.save(); g.rotate(a);
        g.fillStyle = rgba(col, 0.9); g.beginPath(); g.moveTo(0, -r + len); g.quadraticCurveTo(len * 0.55, -r + len * 0.3, 0, -r - len * 0.2); g.quadraticCurveTo(-len * 0.55, -r + len * 0.3, 0, -r + len); g.fill();
        g.strokeStyle = rgba('#ffffff', 0.5); g.lineWidth = 0.25; g.stroke();
        g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(0, -r - len * 0.45, 0.6, 0, 7); g.fill();
        g.restore();
      }
      g.strokeStyle = rgba(col, 0.6); g.lineWidth = 0.4; g.beginPath(); g.arc(0, 0, r - len - 0.5, 0, 7); g.stroke();
    }
    g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(0, 0, 3.2, 0, 7); g.fill();
    g.restore();
    // corner quarter-mandalas
    for (const [x, y] of [[IX, IY], [CW - IX, IY], [IX, CH - IY], [CW - IX, CH - IY]]) {
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.fillStyle = rgba(i % 2 ? '#ef5b7a' : '#f6a23c', 0.7); g.beginPath(); g.ellipse(x + Math.cos(a) * 12, y + Math.sin(a) * 12, 3, 1.2, a, 0, 7); g.fill(); }
    }
  },
  wave(g) {
    g.fillStyle = '#1b2f63'; g.fillRect(0, 0, CW, CH);
    const r = 8;
    for (let row = 0, y = -r; y < CH + r * 2; y += r * 0.5, row++) {
      for (let x = (row % 2) * r - r; x < CW + r * 2; x += r * 2) {
        for (let i = 4; i >= 1; i--) { g.fillStyle = i % 2 ? '#1b2f63' : '#e9eef8'; g.beginPath(); g.arc(x, y, (r * i) / 4 - (i === 4 ? 0 : 0.2), Math.PI, 0); g.fill(); }
        g.strokeStyle = '#e9eef8'; g.lineWidth = 0.35; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.stroke();
        g.fillStyle = '#c0392b'; if ((row + Math.round(x)) % 11 === 0) { g.beginPath(); g.arc(x, y - r * 0.12, 0.8, 0, 7); g.fill(); }
      }
    }
    // red sun
    g.fillStyle = '#f3efe4'; g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.fill();
    g.fillStyle = '#c0392b'; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.fill();
  },
  starry(g) {
    const gr = g.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, '#0a1440'); gr.addColorStop(0.6, '#1b2d7a'); gr.addColorStop(1, '#2b4aa0');
    g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    const r = rng(42);
    // swirls
    g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = r() * CW, y = r() * CH * 0.8, rad = 4 + r() * 10;
      g.strokeStyle = rgba(r() < 0.5 ? '#8fb3ff' : '#c9dcff', 0.35); g.lineWidth = 0.8 + r();
      g.beginPath(); for (let t = 0; t < 9; t += 0.2) g.lineTo(x + Math.cos(t) * rad * (t / 9), y + Math.sin(t) * rad * (t / 9)); g.stroke();
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * CW, y = r() * CH, s = r() * 1.3 + 0.2;
      const sg = g.createRadialGradient(x, y, 0, x, y, s * 4); sg.addColorStop(0, 'rgba(255,245,200,0.9)'); sg.addColorStop(1, 'rgba(255,245,200,0)');
      g.fillStyle = sg; g.fillRect(x - s * 4, y - s * 4, s * 8, s * 8);
      g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(x, y, s * 0.6, 0, 7); g.fill();
    }
    // moon
    g.fillStyle = '#ffe9a0'; g.shadowColor = '#ffe9a0'; g.shadowBlur = 0;
    g.beginPath(); g.arc(70, 30, 10, 0, 7); g.fill();
    g.fillStyle = '#16257a'; g.beginPath(); g.arc(74.5, 27, 9, 0, 7); g.fill();
    // hills
    g.fillStyle = '#0a1238'; g.beginPath(); g.moveTo(0, 118); g.bezierCurveTo(30, 104, 60, 126, 100, 110); g.lineTo(100, 140); g.lineTo(0, 140); g.fill();
    g.fillStyle = '#060a24'; g.beginPath(); g.moveTo(18, 140); g.bezierCurveTo(19, 120, 22, 100, 24, 80); g.bezierCurveTo(26, 100, 28, 120, 30, 140); g.fill();
  },
  tartan(g) {
    g.fillStyle = '#9b1b25'; g.fillRect(0, 0, CW, CH);
    const bands = [[0, 14, '#173d2a', 0.85], [20, 6, '#14204a', 0.85], [30, 1.4, '#f2d45c', 0.9], [44, 14, '#173d2a', 0.85], [64, 6, '#14204a', 0.85], [74, 1.4, '#ffffff', 0.8]];
    const period = 88;
    for (const vertical of [false, true]) for (let o = -period; o < CH + period; o += period) for (const [p, w, c, a] of bands) {
      g.fillStyle = rgba(c, a * 0.55);
      if (vertical) g.fillRect(o + p, 0, w, CH); else g.fillRect(0, o + p, CW, w);
    }
    // twill texture
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.35;
    for (let i = -CH; i < CW + CH; i += 1.4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + CH, CH); g.stroke(); }
  },
  compass(g) {
    const gr = g.createRadialGradient(cx, cy, 5, cx, cy, 90); gr.addColorStop(0, '#1d3f6e'); gr.addColorStop(1, '#0b1a33');
    g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    // chart grid
    g.strokeStyle = 'rgba(200,220,255,0.12)'; g.lineWidth = 0.3;
    for (let x = 0; x < CW; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, CH); g.stroke(); }
    for (let y = 0; y < CH; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(CW, y); g.stroke(); }
    // rope border
    g.strokeStyle = '#d9bd84'; g.lineWidth = 1.6; g.beginPath(); rrect(g, IX + 3.5, IY + 3.5, IW - 7, IH - 7, 3); g.stroke();
    g.strokeStyle = '#7a5a2a'; g.lineWidth = 0.35;
    const per = 2 * (IW - 7 + IH - 7);
    void per;
    for (let x = IX + 5; x < CW - IX - 4; x += 1.6) { for (const y of [IY + 3.5, CH - IY - 3.5]) { g.beginPath(); g.moveTo(x - 0.6, y - 0.8); g.lineTo(x + 0.6, y + 0.8); g.stroke(); } }
    for (let y = IY + 5; y < CH - IY - 4; y += 1.6) { for (const x of [IX + 3.5, CW - IX - 3.5]) { g.beginPath(); g.moveTo(x - 0.8, y - 0.6); g.lineTo(x + 0.8, y + 0.6); g.stroke(); } }
    g.save(); g.translate(cx, cy);
    g.strokeStyle = '#d9bd84'; g.lineWidth = 0.6; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 27, 0, 7); g.stroke();
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; const l = i % 8 === 0 ? 3 : 1.4; g.beginPath(); g.moveTo(Math.cos(a) * 27, Math.sin(a) * 27); g.lineTo(Math.cos(a) * (27 + l), Math.sin(a) * (27 + l)); g.stroke(); }
    const pt = (a, len, wid, c1, c2) => {
      g.save(); g.rotate(a);
      g.fillStyle = c1; g.beginPath(); g.moveTo(0, -len); g.lineTo(wid, 0); g.lineTo(0, 0); g.fill();
      g.fillStyle = c2; g.beginPath(); g.moveTo(0, -len); g.lineTo(-wid, 0); g.lineTo(0, 0); g.fill();
      g.restore();
    };
    for (let i = 0; i < 8; i++) pt(Math.PI / 8 + (i * Math.PI) / 4, 15, 3, '#9fb6d6', '#5e7aa6');
    for (let i = 0; i < 4; i++) pt(Math.PI / 4 + (i * Math.PI) / 2, 19, 4.2, '#e8e0c8', '#a8996e');
    for (let i = 0; i < 4; i++) pt((i * Math.PI) / 2, 26, 5, i === 0 ? '#e04848' : '#f3ead2', i === 0 ? '#a02020' : '#b8a878');
    g.fillStyle = '#d9bd84'; g.beginPath(); g.arc(0, 0, 2.2, 0, 7); g.fill();
    g.fillStyle = '#f3ead2'; g.font = 'bold 6px "Liberation Serif", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N', 0, -36); g.fillText('S', 0, 36); g.fillText('E', 36, 0); g.fillText('W', -36, 0);
    g.restore();
  },
  floral(g) {
    g.fillStyle = '#f6e9e4'; g.fillRect(0, 0, CW, CH);
    const r = rng(7);
    const rose = (x, y, s, col) => {
      g.save(); g.translate(x, y); g.scale(s, s);
      for (let i = 0; i < 3; i++) { const a = r() * 6; g.fillStyle = '#5c8a4c'; g.beginPath(); g.ellipse(Math.cos(a) * 7, Math.sin(a) * 7, 4.5, 2, a, 0, 7); g.fill(); g.strokeStyle = '#3b6030'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); g.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); g.stroke(); }
      for (let k = 0; k < 4; k++) {
        const rad = 5.5 - k * 1.3;
        g.fillStyle = shade(col, -0.1 * k + 0.1);
        for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + k * 0.6; g.beginPath(); g.ellipse(Math.cos(a) * rad * 0.5, Math.sin(a) * rad * 0.5, rad * 0.65, rad * 0.45, a, 0, 7); g.fill(); }
      }
      g.fillStyle = shade(col, -0.4); g.beginPath(); g.arc(0, 0, 0.8, 0, 7); g.fill();
      g.restore();
    };
    for (let row = 0, y = 6; y < CH + 10; y += 17, row++) for (let x = (row % 2) * 13 + 4; x < CW + 10; x += 26) rose(x, y, 0.85, row % 3 ? '#e0607a' : '#f2a65a');
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,160,90,0.5)'; g.beginPath(); g.arc(r() * CW, r() * CH, 0.7, 0, 7); g.fill(); }
    g.strokeStyle = '#b55a70'; g.lineWidth = 0.9; g.beginPath(); rrect(g, IX + 2.5, IY + 2.5, IW - 5, IH - 5, 2.5); g.stroke();
  },
  hexagons(g) {
    g.fillStyle = '#0f3b45'; g.fillRect(0, 0, CW, CH);
    const s = 6; const hw = Math.sqrt(3) * s;
    const cols = ['#1f8a8a', '#2fb5a6', '#145e66'];
    for (let row = 0, y = -s; y < CH + s * 2; y += s * 1.5, row++) for (let x = (row % 2) * hw / 2 - hw; x < CW + hw; x += hw) {
      // tumbling blocks: three rhombi per hexagon
      const tops = [[0, -s], [hw / 2, -s / 2], [hw / 2, s / 2], [0, s], [-hw / 2, s / 2], [-hw / 2, -s / 2]];
      const face = (a, b, c, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.lineTo(x + tops[a][0], y + tops[a][1]); g.lineTo(x + tops[b][0], y + tops[b][1]); g.lineTo(x + tops[c][0], y + tops[c][1]); g.closePath(); g.fill(); };
      face(5, 0, 1, cols[1]); face(1, 2, 3, cols[0]); face(3, 4, 5, cols[2]);
    }
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 0.25;
    g.fillStyle = '#0f3b45'; g.beginPath(); rrect(g, 30, 50, 40, 40, 6); g.fill();
    g.strokeStyle = '#7fe0d0'; g.lineWidth = 0.8; g.beginPath(); rrect(g, 30, 50, 40, 40, 6); g.stroke();
    drawSuit(g, 'S', 42, 62, 11, '#7fe0d0'); drawSuit(g, 'H', 58, 62, 11, '#f08080'); drawSuit(g, 'C', 42, 78, 11, '#7fe0d0'); drawSuit(g, 'D', 58, 78, 11, '#f08080');
  },
  'neon-grid'(g) {
    const gr = g.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, '#12002e'); gr.addColorStop(0.5, '#3a0b5e'); gr.addColorStop(0.52, '#08001a'); gr.addColorStop(1, '#14003a');
    g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    // sun
    const sy = 58;
    const sg = g.createLinearGradient(0, sy - 26, 0, sy + 2); sg.addColorStop(0, '#ffe14d'); sg.addColorStop(1, '#ff3fa4');
    g.save(); g.beginPath(); g.arc(cx, sy + 12, 26, Math.PI, 0); g.clip();
    g.fillStyle = sg; g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#2a0750'; for (let i = 0; i < 6; i++) g.fillRect(0, sy - 2 + i * 2.6 - i * 0.2, CW, 0.5 + i * 0.25);
    g.restore();
    // grid
    g.save(); g.shadowColor = '#ff3fa4'; g.shadowBlur = 0;
    g.strokeStyle = '#ff3fa4'; g.lineWidth = 0.5;
    const hz = 72;
    for (let i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(cx + i * 2.5, hz); g.lineTo(cx + i * 16, CH); g.stroke(); }
    for (let j = 1; j < 12; j++) { const y = hz + Math.pow(j / 11, 2) * (CH - hz); g.globalAlpha = 0.4 + j / 20; g.beginPath(); g.moveTo(0, y); g.lineTo(CW, y); g.stroke(); }
    g.restore();
    g.strokeStyle = '#35d8ff'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0, hz); g.lineTo(CW, hz); g.stroke();
    const r = rng(3); g.fillStyle = '#ffffff'; for (let i = 0; i < 30; i++) { g.globalAlpha = r(); g.fillRect(r() * CW, r() * 40, 0.5, 0.5); } g.globalAlpha = 1;
  },
  'retro-pixel'(g) {
    g.fillStyle = '#20124d'; g.fillRect(0, 0, CW, CH);
    const p = 2;
    // pixel-art suit symbols (11 x 8)
    const sprites = [
      ['..XXX.XXX..', '.XXXXXXXXX.', '.XXXXXXXXX.', '..XXXXXXX..', '...XXXXX...', '....XXX....', '.....X.....', '...........'],
      ['.....X.....', '....XXX....', '..XXXXXXX..', '.XXXXXXXXX.', '.XXXXXXXXX.', '..XX.X.XX..', '.....X.....', '....XXX....'],
      ['.....X.....', '....XXX....', '...XXXXX...', '..XXXXXXX..', '...XXXXX...', '....XXX....', '.....X.....', '...........'],
      ['....XXX....', '....XXX....', '.XXX.X.XXX.', '.XXXXXXXXX.', '.XXX.X.XXX.', '.....X.....', '....XXX....', '...........'],
    ];
    const colors = ['#ff5f5f', '#5fd75f', '#5fafff', '#ffd75f'];
    for (let row = 0; row < 8; row++) for (let col = 0; col < 3; col++) {
      const ox = 10 + col * 29 + (row % 2) * 6, oy = 8 + row * 16;
      const k = (row + col) % 4;
      const inv = sprites[k];
      g.fillStyle = colors[k];
      for (let r = 0; r < inv.length; r++) for (let c = 0; c < 11; c++) if (inv[r][c] === 'X') g.fillRect(ox + c * p * 0.8, oy + r * p * 0.8, p * 0.8, p * 0.8);
    }
    // pixel frame
    g.fillStyle = '#ffd75f';
    for (let x = IX + 2; x < CW - IX - 2; x += 2) { if ((x / 2) % 2 < 1) { g.fillRect(x, IY + 1.5, 2, 2); g.fillRect(x, CH - IY - 3.5, 2, 2); } }
    for (let y = IY + 2; y < CH - IY - 2; y += 2) { if ((y / 2) % 2 < 1) { g.fillRect(IX + 1.5, y, 2, 2); g.fillRect(CW - IX - 3.5, y, 2, 2); } }
  },
  'palm-sunset'(g) {
    const gr = g.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, '#2a1a5e'); gr.addColorStop(0.35, '#c4467a'); gr.addColorStop(0.55, '#ffad5a'); gr.addColorStop(0.62, '#ffd27a'); gr.addColorStop(0.63, '#2f7fa8'); gr.addColorStop(1, '#0f3f6a');
    g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    // sun
    g.save(); g.beginPath(); g.rect(0, 0, CW, 88); g.clip();
    const sg = g.createRadialGradient(cx, 80, 2, cx, 80, 40); sg.addColorStop(0, 'rgba(255,240,180,0.9)'); sg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = sg; g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(cx, 82, 16, 0, 7); g.fill();
    g.restore();
    // sea reflections
    for (let i = 0; i < 14; i++) { const y = 90 + i * 3.4; const w = 26 - i * 1.3; g.fillStyle = `rgba(255,220,150,${0.6 - i * 0.04})`; g.fillRect(cx - w / 2 + Math.sin(i) * 2, y, w, 0.8); }
    // palms
    const palm = (x, y, h, lean) => {
      g.strokeStyle = '#140a1e'; g.lineCap = 'round';
      g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.3, y - h * 0.6, x + lean, y - h); g.stroke();
      const tx = x + lean, ty = y - h;
      g.fillStyle = '#140a1e';
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.55;
        g.save(); g.translate(tx, ty); g.rotate(a + Math.PI / 2);
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-4, -10, 0, -20); g.quadraticCurveTo(3, -10, 0, 0); g.fill();
        g.restore();
        g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * 10, ty + Math.sin(a) * 10 - 3, tx + Math.cos(a) * 16, ty + Math.sin(a) * 16 + 4); g.lineWidth = 1.2; g.stroke();
      }
    };
    palm(14, 140, 70, 10); palm(86, 140, 54, -9);
    g.fillStyle = '#140a1e'; g.beginPath(); g.moveTo(0, 128); g.quadraticCurveTo(50, 118, 100, 130); g.lineTo(100, 140); g.lineTo(0, 140); g.fill();
  },
  coffee(g) {
    g.fillStyle = '#4a2c1a'; g.fillRect(0, 0, CW, CH);
    const r = rng(11);
    const bean = (x, y, a, s) => {
      g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
      const bg = g.createRadialGradient(-1, -1, 0.5, 0, 0, 4.5); bg.addColorStop(0, '#9a5a30'); bg.addColorStop(1, '#3a1c0c');
      g.fillStyle = bg; g.beginPath(); g.ellipse(0, 0, 3, 4.2, 0, 0, 7); g.fill();
      g.strokeStyle = '#1e0e05'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0, -3.6); g.bezierCurveTo(-1.2, -1, 1.2, 1, 0, 3.6); g.stroke();
      g.restore();
    };
    for (let i = 0; i < 120; i++) bean(r() * CW, r() * CH, r() * 6, 0.8 + r() * 0.4);
    // cup medallion
    g.fillStyle = '#f3e6d2'; g.beginPath(); g.ellipse(cx, cy, 24, 28, 0, 0, 7); g.fill();
    g.strokeStyle = '#8a5a30'; g.lineWidth = 1; g.stroke(); g.lineWidth = 0.4; g.beginPath(); g.ellipse(cx, cy, 22, 26, 0, 0, 7); g.stroke();
    g.fillStyle = '#ffffff'; g.strokeStyle = '#6b3f22'; g.lineWidth = 0.7;
    g.beginPath(); g.ellipse(cx, cy + 15, 15, 3.4, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx - 11, cy - 2); g.lineTo(cx + 11, cy - 2); g.bezierCurveTo(cx + 11, cy + 10, cx + 6, cy + 14, cx, cy + 14); g.bezierCurveTo(cx - 6, cy + 14, cx - 11, cy + 10, cx - 11, cy - 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(cx + 13, cy + 4, 3.4, 4, 0, -1.6, 1.8); g.stroke();
    g.fillStyle = '#6b3f22'; g.beginPath(); g.ellipse(cx, cy - 2, 11, 2.4, 0, 0, 7); g.fill();
    g.fillStyle = '#c89a6a'; g.beginPath(); g.ellipse(cx, cy - 2, 5, 1.1, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(120,80,50,0.6)'; g.lineWidth = 0.8; g.lineCap = 'round';
    for (const dx of [-4, 0, 4]) { g.beginPath(); g.moveTo(cx + dx, cy - 6); g.bezierCurveTo(cx + dx - 3, cy - 10, cx + dx + 3, cy - 13, cx + dx, cy - 18); g.stroke(); }
  },
  cocktail(g) {
    const gr = g.createLinearGradient(0, 0, CW, CH); gr.addColorStop(0, '#0d3b3e'); gr.addColorStop(1, '#06191c');
    g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    const gold = '#e0b85a';
    // deco arches pattern
    g.strokeStyle = rgba(gold, 0.25); g.lineWidth = 0.4;
    for (let y = 0; y < CH + 10; y += 10) for (let x = 0; x < CW + 10; x += 10) { g.beginPath(); g.arc(x, y, 5, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(x, y, 3, Math.PI, 0); g.stroke(); }
    const glass = (x, y, s, liquid, kind) => {
      g.save(); g.translate(x, y); g.scale(s, s);
      g.strokeStyle = gold; g.lineWidth = 0.9; g.lineJoin = 'round';
      if (kind === 'martini') {
        g.fillStyle = liquid; g.beginPath(); g.moveTo(-10, -12); g.lineTo(10, -12); g.lineTo(0, 0); g.closePath(); g.globalAlpha = 0.85; g.fill(); g.globalAlpha = 1; g.stroke();
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 12); g.moveTo(-6, 12); g.lineTo(6, 12); g.stroke();
        g.fillStyle = '#5a9a3a'; g.beginPath(); g.arc(-2, -8, 1.8, 0, 7); g.fill(); g.strokeStyle = '#c8102e'; g.beginPath(); g.moveTo(-6, -14); g.lineTo(2, -5); g.stroke();
      } else {
        g.fillStyle = liquid; g.beginPath(); g.moveTo(-6, -12); g.lineTo(6, -12); g.lineTo(5, 10); g.lineTo(-5, 10); g.closePath(); g.globalAlpha = 0.85; g.fill(); g.globalAlpha = 1; g.stroke();
        g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(6, -12, 4, 0, 7); g.fill(); g.strokeStyle = '#ff8a3d'; g.lineWidth = 0.4; g.stroke();
        g.strokeStyle = '#ff3fa4'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-2, 6); g.lineTo(-5, -18); g.stroke();
      }
      g.restore();
    };
    glass(cx, cy - 4, 1.6, '#b8e0ff', 'martini');
    glass(26, 30, 0.8, '#ff7a59', 'tall'); glass(74, 30, 0.8, '#ff7a59', 'tall');
    glass(26, 110, 0.8, '#c86bff', 'martini'); glass(74, 110, 0.8, '#c86bff', 'martini');
    g.strokeStyle = gold; g.lineWidth = 0.9; g.beginPath(); rrect(g, IX + 2.5, IY + 2.5, IW - 5, IH - 5, 2.5); g.stroke();
    g.lineWidth = 0.4; g.beginPath(); g.ellipse(cx, cy - 2, 26, 30, 0, 0, 7); g.stroke();
  },
  hearth(g) {
    // brick wall
    g.fillStyle = '#5a2418'; g.fillRect(0, 0, CW, CH);
    const r = rng(5);
    for (let row = 0, y = 0; y < CH; y += 5, row++) for (let x = (row % 2) * -5; x < CW; x += 10) {
      g.fillStyle = mix('#a8442c', '#7a2c1c', r()); g.fillRect(x + 0.4, y + 0.4, 9.2, 4.2);
    }
    // fireplace opening
    const op = new Path2D(); op.moveTo(22, 128); op.lineTo(22, 70); op.bezierCurveTo(22, 52, 78, 52, 78, 70); op.lineTo(78, 128); op.closePath();
    g.fillStyle = '#120806'; g.fill(op);
    g.save(); g.clip(op);
    const fg = g.createRadialGradient(cx, 124, 2, cx, 120, 50); fg.addColorStop(0, 'rgba(255,200,80,0.95)'); fg.addColorStop(0.4, 'rgba(255,100,20,0.6)'); fg.addColorStop(1, 'rgba(80,10,0,0)');
    g.fillStyle = fg; g.fillRect(0, 0, CW, CH);
    // flames
    const flame = (x, h, w, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - w, 122); g.bezierCurveTo(x - w, 122 - h * 0.5, x - w * 0.2, 122 - h * 0.7, x, 122 - h); g.bezierCurveTo(x + w * 0.3, 122 - h * 0.6, x + w, 122 - h * 0.4, x + w, 122); g.fill(); };
    flame(40, 26, 8, '#ff6a1a'); flame(60, 30, 9, '#ff6a1a'); flame(50, 38, 10, '#ff8a2a');
    flame(42, 16, 5, '#ffc040'); flame(58, 19, 5, '#ffc040'); flame(50, 25, 6, '#ffe080');
    // logs
    g.fillStyle = '#3a1e0e'; g.save(); g.translate(cx, 124); g.rotate(0.12); g.fillRect(-20, -2.5, 40, 5); g.rotate(-0.24); g.fillRect(-20, -2.5, 40, 5); g.restore();
    g.restore();
    // mantel
    const mg = g.createLinearGradient(0, 40, 0, 52); mg.addColorStop(0, '#8a5a34'); mg.addColorStop(1, '#4a2a14');
    g.fillStyle = mg; g.fillRect(12, 42, 76, 8); g.fillStyle = '#3a200e'; g.fillRect(12, 49, 76, 1.2);
    g.fillStyle = '#6b4024'; g.fillRect(14, 50, 7, 82); g.fillRect(79, 50, 7, 82);
    // candles + clock
    for (const x of [20, 80]) { g.fillStyle = '#f3e6c8'; g.fillRect(x - 1.5, 32, 3, 10); g.fillStyle = '#ffcf50'; g.beginPath(); g.ellipse(x, 30, 1, 2, 0, 0, 7); g.fill(); }
    g.fillStyle = '#c8a050'; g.beginPath(); g.arc(cx, 34, 7, 0, 7); g.fill(); g.fillStyle = '#f8f0dc'; g.beginPath(); g.arc(cx, 34, 5.5, 0, 7); g.fill();
    g.strokeStyle = '#222'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(cx, 34); g.lineTo(cx, 30); g.moveTo(cx, 34); g.lineTo(cx + 3, 35); g.stroke();
    // floor glow
    const gl = g.createLinearGradient(0, 120, 0, 140); gl.addColorStop(0, 'rgba(255,140,40,0.3)'); gl.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = gl; g.fillRect(0, 120, CW, 20);
  },
  circuit(g) {
    g.fillStyle = '#0d4a2c'; g.fillRect(0, 0, CW, CH);
    const r = rng(19);
    g.lineCap = 'round';
    const trace = '#c9a646';
    for (let i = 0; i < 46; i++) {
      let x = Math.round(r() * 20) * 5, y = Math.round(r() * 28) * 5;
      g.strokeStyle = rgba(trace, 0.75); g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 4; s++) { const d = Math.floor(r() * 4); const L = 5 + Math.round(r() * 3) * 5; if (d === 0) x += L; else if (d === 1) x -= L; else if (d === 2) { y += L; x += L * (r() < 0.5 ? 0 : 1); } else y -= L; g.lineTo(x, y); }
      g.stroke();
      g.fillStyle = '#e8d080'; g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.fill(); g.fillStyle = '#0d4a2c'; g.beginPath(); g.arc(x, y, 0.5, 0, 7); g.fill();
    }
    // chips
    const chip = (x, y, w, h) => {
      g.fillStyle = '#c0c4c8'; for (let i = 2; i < w; i += 3) { g.fillRect(x + i, y - 2, 1, 2); g.fillRect(x + i, y + h, 1, 2); }
      g.fillStyle = '#1a1a1e'; g.fillRect(x, y, w, h); g.fillStyle = '#2a2a30'; g.fillRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2);
      g.fillStyle = '#444'; g.beginPath(); g.arc(x + 2, y + 2, 0.7, 0, 7); g.fill();
    };
    chip(30, 56, 40, 28); chip(14, 20, 16, 10); chip(68, 108, 18, 10);
    g.fillStyle = '#d9e0e6'; g.font = 'bold 5px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.fillText('SOL-52', cx, 71); g.font = '3px "JetBrains Mono", monospace'; g.fillText('BREAK ROOM', cx, 77);
    // LEDs
    for (const [x, y, c] of [[80, 24, '#ff4040'], [86, 24, '#40ff60'], [20, 112, '#40a0ff']]) { const lg = g.createRadialGradient(x, y, 0, x, y, 4); lg.addColorStop(0, c); lg.addColorStop(1, rgba(c, 0)); g.fillStyle = lg; g.fillRect(x - 4, y - 4, 8, 8); }
  },
  velvet(g) {
    const base = '#5a0f22';
    g.fillStyle = base; g.fillRect(0, 0, CW, CH);
    // chesterfield tufting
    const s = 17;
    for (let row = 0, y = -s / 2; y < CH + s; y += s / 2, row++) for (let x = (row % 2) * (s / 2) - s / 2; x < CW + s; x += s) {
      const gg = g.createRadialGradient(x - 1.6, y - 2, 0.5, x, y, s * 0.62);
      gg.addColorStop(0, '#d0486e'); gg.addColorStop(0.45, '#8a1a38'); gg.addColorStop(1, '#2a0410');
      g.fillStyle = gg; g.beginPath(); g.moveTo(x, y - s / 2); g.lineTo(x + s / 2, y); g.lineTo(x, y + s / 2); g.lineTo(x - s / 2, y); g.closePath(); g.fill();
    }
    g.strokeStyle = 'rgba(20,0,6,0.6)'; g.lineWidth = 0.5;
    for (let i = -30; i < 30; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s + CH, CH); g.stroke(); g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s - CH, CH); g.stroke(); }
    // buttons
    for (let row = 0, y = 0; y < CH + s; y += s / 2, row++) for (let x = (row % 2) * (s / 2); x < CW + s; x += s) {
      const bg = g.createRadialGradient(x - 0.4, y - 0.4, 0.1, x, y, 1.3); bg.addColorStop(0, '#d9a0b0'); bg.addColorStop(1, '#300410');
      g.fillStyle = bg; g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.fill();
    }
    g.strokeStyle = '#d4af37'; g.lineWidth = 0.9; g.beginPath(); rrect(g, IX + 2.5, IY + 2.5, IW - 5, IH - 5, 2.5); g.stroke();
  },
};

export const BACK_LIST = [
  ['classic-blue', 'Classic blue', 'Klassisk blå'],
  ['classic-red', 'Classic red', 'Klassisk röd'],
  ['royal', 'Royal crest', 'Kungligt vapen'],
  ['damask', 'Victorian damask', 'Viktoriansk damast'],
  ['deco-sunburst', 'Art Deco sunburst', 'Art déco-solfjäder'],
  ['celtic', 'Celtic knot', 'Keltisk knut'],
  ['mandala', 'Mandala', 'Mandala'],
  ['wave', 'Japanese wave', 'Japansk våg'],
  ['starry', 'Starry night', 'Stjärnnatt'],
  ['tartan', 'Tartan', 'Skotskrutigt'],
  ['compass', 'Nautical compass', 'Kompassros'],
  ['floral', 'Rose garden', 'Rosenträdgård'],
  ['hexagons', 'Geometric blocks', 'Geometriska block'],
  ['neon-grid', 'Neon grid', 'Neonrutnät'],
  ['retro-pixel', 'Retro pixels', 'Retropixlar'],
  ['palm-sunset', 'Palm sunset', 'Palmer i solnedgång'],
  ['coffee', 'Coffee beans', 'Kaffebönor'],
  ['cocktail', 'Cocktail hour', 'Cocktailtimme'],
  ['hearth', 'Fireside hearth', 'Brasa vid härden'],
  ['circuit', 'Circuit board', 'Kretskort'],
  ['velvet', 'Velvet lounge', 'Sammetslounge'],
];

export function drawBack(g, id, w, h) {
  const fn = DESIGNS[id] || DESIGNS['classic-blue'];
  g.save();
  g.scale(w / CW, h / CH);
  const outer = rrectPath(0, 0, CW, CH, 6.5);
  g.fillStyle = '#fbfbf8'; g.fill(outer);
  g.save();
  g.beginPath(); rrect(g, IX, IY, IW, IH, IR); g.clip();
  fn(g);
  // subtle sheen
  const sh = g.createLinearGradient(0, 0, CW, CH); sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.10)');
  g.fillStyle = sh; g.fillRect(0, 0, CW, CH);
  g.restore();
  g.lineWidth = Math.max(0.5, CW / w); g.strokeStyle = '#8d8d8d'; g.stroke(outer);
  g.restore();
}
