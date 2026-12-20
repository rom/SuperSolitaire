// Vector suit symbols. Every path lives in a 100x100 box centred on (50, 50).
import { shade, rgba } from './util.js';

const HEART = 'M50,92 C30,74 4,58 4,32 C4,16 16,6 29,6 C39,6 46,12 50,21 C54,12 61,6 71,6 C84,6 96,16 96,32 C96,58 70,74 50,92 Z';
const SPADE = 'M50,4 C58,20 96,38 96,62 C96,76 86,84 74,84 C64,84 57,79 53,72 C54,82 58,90 68,96 L32,96 C42,90 46,82 47,72 C43,79 36,84 26,84 C14,84 4,76 4,62 C4,38 42,20 50,4 Z';
const DIAMOND = 'M50,3 C60,20 74,36 88,50 C74,64 60,80 50,97 C40,80 26,64 12,50 C26,36 40,20 50,3 Z';

function clubPath() {
  const p = new Path2D();
  const c = (x, y, r) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, Math.PI * 2); };
  c(50, 27, 21); c(27, 58, 21); c(73, 58, 21); c(50, 50, 13);
  p.moveTo(46, 58); p.bezierCurveTo(46, 78, 40, 90, 30, 96); p.lineTo(70, 96); p.bezierCurveTo(60, 90, 54, 78, 54, 58); p.closePath();
  return p;
}

let _paths = null;
function paths() {
  if (!_paths) _paths = { S: new Path2D(SPADE), H: new Path2D(HEART), D: new Path2D(DIAMOND), C: clubPath() };
  return _paths;
}

/** SUIT_PATHS[suit] -> Path2D in a 100x100 box centred at (50,50). Lazily built. */
export const SUIT_PATHS = new Proxy({}, { get: (_, k) => paths()[k] });

/** Fill a suit symbol centred at (x, y), `size` = box edge. */
export function drawSuit(ctx, suit, x, y, size, color = '#000') {
  const s = size / 100;
  ctx.save();
  ctx.translate(x - 50 * s, y - 50 * s);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.fill(paths()[suit]);
  ctx.restore();
}

// 9x9 pixel bitmaps for the retro deck.
const BITMAPS = {
  H: ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'],
  S: ['....X....', '...XXX...', '..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', 'XXXXXXXXX', '.XX.X.XX.', '....X....', '..XXXXX..'],
  D: ['....X....', '...XXX...', '..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'],
  C: ['...XXX...', '..XXXXX..', '..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', 'XXXXXXXXX', '.XX.X.XX.', '....X....', '..XXXXX..'],
};
// Highlight pixels (drawn lighter) for a little 16-bit shading.
const HILITE = { H: [[1, 1], [2, 1], [1, 2]], S: [[3, 3], [2, 4]], D: [[3, 3], [3, 4], [2, 4]], C: [[3, 1], [1, 4], [2, 4]] };

export function drawPixelSuit(g, suit, x, y, size, color, outline) {
  const bm = BITMAPS[suit];
  const px = size / 9;
  const ox = x - size / 2, oy = y - (bm.length * px) / 2;
  if (outline) {
    g.fillStyle = outline;
    for (let r = 0; r < bm.length; r++) for (let c = 0; c < 9; c++) if (bm[r][c] === 'X') g.fillRect(ox + (c - 0.5) * px, oy + (r - 0.5) * px, px * 2, px * 2);
  }
  g.fillStyle = color;
  for (let r = 0; r < bm.length; r++) for (let c = 0; c < 9; c++) if (bm[r][c] === 'X') g.fillRect(ox + c * px - 0.02, oy + r * px - 0.02, px + 0.04, px + 0.04);
  g.fillStyle = shade(color, 0.45);
  for (const [c, r] of HILITE[suit]) if (bm[r] && bm[r][c] === 'X') g.fillRect(ox + c * px, oy + r * px, px, px);
}

/**
 * Draw a pip with a deck style.
 * style: {mode: 'fill'|'gradient'|'neon'|'pixel'|'outline'|'gold', edge?: colour}
 */
export function drawPip(g, suit, x, y, size, color, style = {}, flip = false) {
  const mode = style.mode || 'fill';
  if (mode === 'pixel') {
    g.save(); g.translate(x, y); if (flip) g.rotate(Math.PI);
    drawPixelSuit(g, suit, 0, 0, size, color, style.edge);
    g.restore();
    return;
  }
  const s = size / 100;
  g.save();
  g.translate(x, y);
  if (flip) g.rotate(Math.PI);
  g.scale(s, s);
  g.translate(-50, -50);
  const p = paths()[suit];
  if (mode === 'neon') {
    // outer glow tube + bright core, then the interior is filled so that
    // overlapping sub-paths (club leaves) show no inner seams
    g.lineJoin = 'round';
    g.save(); g.shadowColor = color; const tm = g.getTransform(); g.shadowBlur = Math.max(1.5, 13 * Math.hypot(tm.a, tm.b));
    g.lineWidth = 9; g.strokeStyle = color; g.stroke(p); g.stroke(p); g.restore();
    g.lineWidth = 3.4; g.strokeStyle = shade(color, 0.7); g.stroke(p);
    g.fillStyle = style.bg || '#0e0c28'; g.fill(p);
    g.fillStyle = rgba(color, 0.2); g.fill(p);
  } else if (mode === 'outline') {
    g.lineWidth = 6; g.strokeStyle = color; g.lineJoin = 'round'; g.stroke(p);
  } else if (mode === 'gradient' || mode === 'gold') {
    const gr = g.createLinearGradient(20, 0, 80, 100);
    gr.addColorStop(0, shade(color, 0.35)); gr.addColorStop(0.55, color); gr.addColorStop(1, shade(color, -0.35));
    g.fillStyle = gr; g.fill(p);
    if (style.edge) { g.lineWidth = mode === 'gold' ? 4 : 3; g.strokeStyle = style.edge; g.lineJoin = 'round'; g.stroke(p); }
    // soft specular highlight
    g.save(); g.clip(p);
    const hl = g.createRadialGradient(36, 30, 2, 36, 30, 34);
    hl.addColorStop(0, 'rgba(255,255,255,0.45)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl; g.fillRect(0, 0, 100, 100);
    g.restore();
  } else {
    g.fillStyle = color; g.fill(p);
    if (style.edge) { g.lineWidth = 3; g.strokeStyle = style.edge; g.lineJoin = 'round'; g.stroke(p); }
  }
  g.restore();
}
