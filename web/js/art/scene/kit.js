// Shared drawing toolkit for the procedural scene backgrounds.
// Everything here is plain Canvas 2D; no images are loaded.

// ---------------------------------------------------------------------------
// Deterministic random numbers (mulberry32)
// ---------------------------------------------------------------------------

/** Returns a seeded PRNG function r() in [0,1) with helpers attached. */
export function makeRng(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * r());
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.chance = (p) => r() < p;
  r.sign = () => (r() < 0.5 ? -1 : 1);
  return r;
}

// ---------------------------------------------------------------------------
// Colour helpers. Colours are '#rrggbb' strings or [r,g,b] arrays.
// ---------------------------------------------------------------------------

const rgbCache = new Map();

export function rgb(c) {
  if (Array.isArray(c)) return c;
  let v = rgbCache.get(c);
  if (!v) {
    const h = c.charAt(0) === '#' ? c.slice(1) : c;
    v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    rgbCache.set(c, v);
  }
  return v;
}

/** CSS colour string with optional alpha. */
export function css(c, a = 1) {
  const v = rgb(c);
  const r = v[0] | 0, g = v[1] | 0, b = v[2] | 0;
  return a >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a < 0 ? 0 : a.toFixed(3)})`;
}

export function mix(a, b, t) {
  const x = rgb(a), y = rgb(b);
  return [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
}
export const lighten = (c, t) => mix(c, [255, 255, 255], t);
export const darken = (c, t) => mix(c, [0, 0, 0], t);
/** Multiply blend of two colours (like a coloured light hitting a surface). */
export function mul(a, b) {
  const x = rgb(a), y = rgb(b);
  return [(x[0] * y[0]) / 255, (x[1] * y[1]) / 255, (x[2] * y[2]) / 255];
}

/** Build a linear gradient from [[offset, colour, alpha?], ...]. */
export function linear(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (const s of stops) gr.addColorStop(s[0], css(s[1], s[2] ?? 1));
  return gr;
}
export function radial(g, x, y, r0, r1, stops, fx = x, fy = y) {
  const gr = g.createRadialGradient(fx, fy, r0, x, y, r1);
  for (const s of stops) gr.addColorStop(s[0], css(s[1], s[2] ?? 1));
  return gr;
}

// ---------------------------------------------------------------------------
// Canvas helpers
// ---------------------------------------------------------------------------

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

/** Offscreen layer in CSS pixels, internally scaled by dpr. */
export function makeLayer(w, h, dpr) {
  const canvas = makeCanvas(w * dpr, h * dpr);
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { canvas, g };
}

/**
 * Sprite canvas for an element that animates as a whole (rotated / moved).
 * draw(g) is called with origin at (ox, oy) inside a w×h box in CSS px.
 */
export function makeSprite(w, h, ox, oy, dpr, draw) {
  const canvas = makeCanvas(w * dpr, h * dpr);
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
  draw(g);
  return { canvas, w, h, ox, oy };
}
export function drawSprite(g, sp, x, y, rot = 0, scale = 1, alpha = 1) {
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (scale !== 1) g.scale(scale, scale);
  if (alpha !== 1) g.globalAlpha *= alpha;
  g.drawImage(sp.canvas, -sp.ox, -sp.oy, sp.w, sp.h);
  g.restore();
}

export function roundRect(g, x, y, w, h, r) {
  if (w < 0) { x += w; w = -w; }
  if (h < 0) { y += h; h = -h; }
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Path of a round-topped arch opening. */
export function archPath(g, x, y, w, h) {
  const r = w / 2;
  g.beginPath();
  g.moveTo(x, y + h);
  g.lineTo(x, y + r);
  g.arc(x + r, y + r, r, Math.PI, 0);
  g.lineTo(x + w, y + h);
  g.closePath();
}

/** Points along a hanging cable between two anchors (parabolic sag). */
export function catenary(x0, y0, x1, y1, sag, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)]);
  }
  return pts;
}
export function strokePts(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.stroke();
}

// ---------------------------------------------------------------------------
// Glow / light
// ---------------------------------------------------------------------------

const glowCache = new Map();
/** Cached radial falloff sprite (white core tinted to colour). */
function glowSprite(color, hard) {
  const key = (Array.isArray(color) ? color.map((v) => v | 0).join(',') : color) + (hard ? 'h' : 's');
  let c = glowCache.get(key);
  if (!c) {
    c = makeCanvas(128, 128);
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    if (hard) {
      gr.addColorStop(0, css(lighten(color, 0.7)));
      gr.addColorStop(0.18, css(color, 0.9));
      gr.addColorStop(0.35, css(color, 0.25));
      gr.addColorStop(1, css(color, 0));
    } else {
      gr.addColorStop(0, css(color, 1));
      gr.addColorStop(0.2, css(color, 0.55));
      gr.addColorStop(0.5, css(color, 0.16));
      gr.addColorStop(1, css(color, 0));
    }
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    glowCache.set(key, c);
  }
  return c;
}

/** Soft additive glow. Sets/restores 'lighter' itself. */
export function glow(g, x, y, r, color, alpha = 1, hard = false) {
  if (r <= 0 || alpha <= 0) return;
  const op = g.globalCompositeOperation, ga = g.globalAlpha;
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = ga * Math.min(1, alpha);
  g.drawImage(glowSprite(color, hard), x - r, y - r, r * 2, r * 2);
  g.globalAlpha = ga;
  g.globalCompositeOperation = op;
}
/** Elliptical glow (scaled sprite). */
export function glowEllipse(g, x, y, rx, ry, color, alpha = 1) {
  if (rx <= 0 || ry <= 0 || alpha <= 0) return;
  const op = g.globalCompositeOperation, ga = g.globalAlpha;
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = ga * Math.min(1, alpha);
  g.drawImage(glowSprite(color, false), x - rx, y - ry, rx * 2, ry * 2);
  g.globalAlpha = ga;
  g.globalCompositeOperation = op;
}

/** Additive light cone from (x,y) towards angle ang (radians, 0 = down). */
export function lightCone(g, x, y, ang, len, spread, color, alpha) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.globalCompositeOperation = 'lighter';
  const w = Math.tan(spread) * len;
  const gr = g.createLinearGradient(0, 0, 0, len);
  gr.addColorStop(0, css(color, alpha));
  gr.addColorStop(0.6, css(color, alpha * 0.35));
  gr.addColorStop(1, css(color, 0));
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-w * 0.04, 0);
  g.lineTo(w * 0.04, 0);
  g.lineTo(w, len);
  g.lineTo(-w, len);
  g.closePath();
  g.fill();
  g.restore();
}

// ---------------------------------------------------------------------------
// Texture & post
// ---------------------------------------------------------------------------

let grainCanvas = null;
/** Fine film grain overlay, gives the flat vector shapes an illustrated feel. */
export function applyGrain(g, x, y, w, h, alpha = 0.05, op = 'overlay') {
  if (!grainCanvas) {
    grainCanvas = makeCanvas(192, 192);
    const gg = grainCanvas.getContext('2d');
    const img = gg.createImageData(192, 192);
    const r = makeRng(1234);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = (r() * 255) | 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    gg.putImageData(img, 0, 0);
  }
  g.save();
  g.globalAlpha = alpha;
  g.globalCompositeOperation = op;
  g.fillStyle = g.createPattern(grainCanvas, 'repeat');
  g.fillRect(x, y, w, h);
  g.restore();
}

/**
 * Multiply-tint a whole layer (night / boss variants). Transparent areas stay
 * transparent: the layer's own alpha is re-applied after the multiply.
 */
export function tintLayer(g, w, h, color) {
  const c = g.canvas;
  const mask = makeCanvas(c.width, c.height);
  mask.getContext('2d').drawImage(c, 0, 0);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = css(color);
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(mask, 0, 0);
  g.restore();
}

// ---------------------------------------------------------------------------
// Nature
// ---------------------------------------------------------------------------

/**
 * Puffy cumulus cloud with lit top and shaded flat base, drawn centred at
 * (x, y) where y is the cloud base. Returns nothing; draw into a sprite.
 */
export function drawCloud(g, x, y, w, h, rng, col) {
  const n = Math.max(4, Math.round(w / (h * 0.55)));
  const puffs = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const bell = Math.sin(t * Math.PI);
    const r = h * (0.28 + 0.42 * bell) * rng.range(0.8, 1.15);
    puffs.push([x - w / 2 + w * t + rng.range(-0.3, 0.3) * (w / n), y - r * rng.range(0.55, 0.9), r]);
  }
  // second row of smaller puffs on top
  for (let i = 0; i < n - 2; i++) {
    const t = (i + 1) / n;
    const r = h * (0.2 + 0.3 * Math.sin(t * Math.PI)) * rng.range(0.8, 1.2);
    puffs.push([x - w / 2 + w * t, y - h * 0.55 - r * 0.4, r]);
  }
  const top = y - h * 1.1;
  g.save();
  g.beginPath();
  g.rect(x - w, top - h, w * 2, y - top + h);
  g.clip();
  // union shape with vertical gradient
  g.beginPath();
  for (const p of puffs) {
    g.moveTo(p[0] + p[2], p[1]);
    g.arc(p[0], p[1], p[2], 0, Math.PI * 2);
  }
  g.fillStyle = linear(g, 0, top, 0, y, [[0, col.light], [0.55, col.mid], [1, col.shade]]);
  g.globalAlpha = col.alpha ?? 1;
  g.fill();
  // rim highlights from the sun side
  g.globalCompositeOperation = 'source-atop';
  const lx = col.lightDir ?? -1;
  for (const p of puffs) {
    const hx = p[0] + lx * p[2] * 0.35, hy = p[1] - p[2] * 0.4, hr = p[2] * 0.9;
    g.fillStyle = radial(g, hx, hy, 0, hr, [[0, col.highlight ?? col.light, 0.85], [1, col.highlight ?? col.light, 0]]);
    g.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);
  }
  g.restore();
}

/**
 * One pinnate palm frond from (x, y) heading at angle a (0 = right, -PI/2 =
 * up), arching then drooping under gravity. Leaflets are thin strokes.
 */
export function drawFrond(g, x, y, a, len, base, tip, stem, opts = {}) {
  const droop = opts.droop ?? 1;
  const wid = opts.width ?? 0.32;
  const lw = opts.lw ?? Math.max(0.6, len * 0.014);
  const ca = Math.cos(a), sa = Math.sin(a);
  const ex = x + ca * len, ey = y + sa * len * 0.55 + len * 0.45 * droop;
  const cx = x + ca * len * 0.55, cy = y + sa * len * 0.6 - len * 0.12 * droop;
  const n = Math.max(10, Math.min(60, Math.round(len / 4)));
  g.lineCap = 'round';
  for (let k = 1; k < n; k++) {
    const t = k / n, it = 1 - t;
    const px = it * it * x + 2 * it * t * cx + t * t * ex;
    const py = it * it * y + 2 * it * t * cy + t * t * ey;
    const tx = 2 * it * (cx - x) + 2 * t * (ex - cx), ty = 2 * it * (cy - y) + 2 * t * (ey - cy);
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl, ny = tx / tl;
    const ll = len * wid * Math.sin(Math.PI * Math.min(1, t * 1.1)) * (0.6 + 0.4 * (1 - t));
    g.strokeStyle = css(mix(base, tip, t));
    g.lineWidth = lw * (1.3 - t * 0.7);
    for (const sd of [-1, 1]) {
      const hang = ll * 0.55;
      g.beginPath();
      g.moveTo(px, py);
      g.quadraticCurveTo(px + nx * sd * ll * 0.6 + (tx / tl) * ll * 0.3, py + ny * sd * ll * 0.6 + hang * 0.3,
        px + nx * sd * ll + (tx / tl) * ll * 0.35, py + ny * sd * ll * 0.4 + hang);
      g.stroke();
    }
  }
  g.strokeStyle = css(stem);
  g.lineWidth = lw * 1.4;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(cx, cy, ex, ey);
  g.stroke();
}

/**
 * Palm crown (coconut / royal palm) drawn around the origin. Fronds on the
 * right (away from the sun) and at the back are darker.
 */
export function drawPalmCrown(g, rng, size, col, opts = {}) {
  const fronds = opts.fronds ?? 14;
  const list = [];
  for (let i = 0; i < fronds; i++) {
    const a = -Math.PI / 2 + (i / fronds - 0.5) * Math.PI * 2 * 0.98 + rng.range(-0.15, 0.15);
    const up = Math.max(0, -Math.sin(a)); // upward fronds are younger: shorter, stiffer
    list.push({
      a, back: rng() < 0.4,
      len: size * rng.range(0.8, 1.05) * (1 - up * 0.35),
      droop: (opts.droop ?? 1) * rng.range(0.7, 1.3) * (1 - up * 0.5),
    });
  }
  list.sort((p, q) => q.back - p.back);
  for (const f of list) {
    const ca = Math.cos(f.a);
    const shadeT = f.back ? 0.45 : 0.1 + 0.25 * Math.max(0, (ca + 0.3) * 0.7);
    drawFrond(g, 0, 0, f.a, f.len, mix(col.leaf, col.dark, shadeT), mix(col.light, col.dark, shadeT * 0.8),
      mix(col.stem ?? col.leaf, col.dark, shadeT), { droop: f.droop, lw: Math.max(0.6, size * 0.018) });
  }
}

/** Curved, tapering palm trunk from (x0,y0) base to (x1,y1) top. */
export function drawTrunk(g, x0, y0, x1, y1, w0, w1, col, opts = {}) {
  const bend = opts.bend ?? 0;
  const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2;
  const n = 24;
  const left = [], right = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, it = 1 - t;
    const x = it * it * x0 + 2 * it * t * mx + t * t * x1;
    const y = it * it * y0 + 2 * it * t * my + t * t * y1;
    const tx = 2 * it * (mx - x0) + 2 * t * (x1 - mx), ty = 2 * it * (my - y0) + 2 * t * (y1 - my);
    const tl = Math.hypot(tx, ty) || 1;
    const bulge = opts.bulge ? 1 + 0.18 * Math.sin(Math.PI * Math.min(1, t * 1.6)) : 1;
    const w = (w0 + (w1 - w0) * t) * bulge / 2;
    left.push([x - (ty / tl) * w, y + (tx / tl) * w]);
    right.push([x + (ty / tl) * w, y - (tx / tl) * w]);
  }
  g.beginPath();
  g.moveTo(left[0][0], left[0][1]);
  for (const p of left) g.lineTo(p[0], p[1]);
  for (let i = right.length - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]);
  g.closePath();
  const wmax = Math.max(w0, w1);
  g.fillStyle = linear(g, x0 - wmax / 2, 0, x0 + wmax / 2, 0, [[0, col.light], [0.45, col.mid], [1, col.dark]]);
  g.fill();
  // rings / leaf scars
  if (opts.rings) {
    g.strokeStyle = css(col.dark, 0.45);
    g.lineWidth = Math.max(0.5, w0 * 0.05);
    const step = opts.rings;
    for (let i = 1; i < n; i += 1) {
      for (let k = 0; k < step; k++) {
        const a = left[i], b = right[i];
        const t = k / step;
        const ax = a[0] + (left[i + 1][0] - a[0]) * t, ay = a[1] + (left[i + 1][1] - a[1]) * t;
        const bx = b[0] + (right[i + 1][0] - b[0]) * t, by = b[1] + (right[i + 1][1] - b[1]) * t;
        g.beginPath();
        g.moveTo(ax, ay);
        g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + w0 * 0.08, bx, by);
        g.stroke();
      }
    }
  }
  return { left, right };
}

/**
 * Leafy bush / tree canopy as a cloud of shaded leaves inside an ellipse.
 * Lit from the upper-left. flowers: optional {colors:[...], density}
 */
export function drawFoliage(g, x, y, rx, ry, rng, col, opts = {}) {
  const leaf = opts.leaf ?? Math.max(2, Math.min(rx, ry) * 0.12);
  const count = Math.min(opts.max ?? 1600, Math.round((rx * ry * 3.2) / (leaf * leaf)));
  // dark base mass
  g.fillStyle = css(col.dark);
  g.beginPath();
  g.ellipse(x, y, rx * 0.92, ry * 0.9, 0, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng());
    const px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d;
    // light factor: up-left brighter
    const lf = Math.max(0, Math.min(1, 0.55 - ((px - x) / rx) * 0.25 - ((py - y) / ry) * 0.45 + rng.range(-0.2, 0.2)));
    const c = lf < 0.5 ? mix(col.dark, col.mid, lf * 2) : mix(col.mid, col.light, (lf - 0.5) * 2);
    g.fillStyle = css(c);
    g.beginPath();
    g.ellipse(px, py, leaf * rng.range(0.6, 1.1), leaf * rng.range(0.3, 0.5), rng() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  if (opts.flowers) {
    const fl = opts.flowers;
    const n = Math.round(count * (fl.density ?? 0.15));
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * 0.95;
      const px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d;
      drawFlower(g, px, py, leaf * rng.range(0.5, 0.9) * (fl.size ?? 1), rng.pick(fl.colors), rng);
    }
  }
}

/** Five-petal blossom (hibiscus-ish when large). */
export function drawFlower(g, x, y, r, color, rng) {
  const rot = rng() * Math.PI;
  g.fillStyle = css(color);
  for (let k = 0; k < 5; k++) {
    const a = rot + (k / 5) * Math.PI * 2;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.38, a, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = css(lighten(color, 0.5));
  g.beginPath();
  g.arc(x - r * 0.1, y - r * 0.1, r * 0.22, 0, Math.PI * 2);
  g.fill();
}

/**
 * Bougainvillea: a dense clump at (x, y) spanning w, with trailing strands of
 * bract clusters and leaves hanging up to len below.
 */
export function drawBougainvillea(g, x, y, w, len, rng, col) {
  const unit = Math.max(1.5, len / 26);
  const cluster = (px, py, rr) => {
    // a cluster = a few overlapping papery bracts, shaded
    const n = 3 + ((rng() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const ox = rng.range(-rr, rr), oy = rng.range(-rr, rr) * 0.8;
      const c = mix(col.flower, rng() < 0.5 ? col.flowerLight : col.flowerDark, rng() * 0.8);
      g.fillStyle = css(c);
      g.beginPath();
      g.ellipse(px + ox, py + oy, rr * 0.75, rr * 0.55, rng() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  };
  const leaf = (px, py, rr) => {
    g.fillStyle = css(mix(col.leaf, col.leafDark, rng()));
    g.beginPath();
    g.ellipse(px, py, rr, rr * 0.5, rng() * Math.PI, 0, Math.PI * 2);
    g.fill();
  };
  // woody stems
  const strands = Math.max(3, Math.round(w / (unit * 4)));
  const tips = [];
  g.strokeStyle = css(col.stem ?? '#5a3a2a');
  g.lineWidth = Math.max(0.6, unit * 0.25);
  for (let i = 0; i < strands; i++) {
    const sx = x + rng.range(0, w);
    const l = len * Math.pow(rng(), 0.7);
    const sway = rng.range(-0.25, 0.25) * l;
    tips.push([sx, l, sway]);
    g.beginPath();
    g.moveTo(sx, y);
    g.quadraticCurveTo(sx + sway * 0.2, y + l * 0.5, sx + sway, y + l);
    g.stroke();
  }
  // main clump along the top
  for (let i = 0; i < Math.round(w / unit) * 2; i++) {
    const px = x + rng.range(0, w), py = y + rng.range(-unit * 2, unit * 3);
    if (rng() < 0.45) leaf(px, py, unit * 1.2); else cluster(px, py, unit * 1.1);
  }
  // strands: clusters thinning towards the tip
  for (const [sx, l, sway] of tips) {
    const steps = Math.max(4, Math.round(l / (unit * 1.6)));
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      if (rng() < t * 0.45) continue;
      const px = sx + sway * t * t + rng.range(-unit, unit), py = y + l * t;
      const rr = unit * (1.2 - t * 0.5);
      if (rng() < 0.35) leaf(px + rng.range(-rr, rr), py, rr * 1.1);
      cluster(px, py, rr);
    }
  }
}

/** Mountain ridge silhouette filled down to `bottom`. */
export function ridge(g, x0, x1, baseY, amp, rng, fill, bottom, rough = 1, taper = '') {
  const pts = [];
  const step = Math.max(4, (x1 - x0) / 140);
  // sum of a few octaves of smooth noise
  const oct = [rng.range(0, 99), rng.range(0, 99), rng.range(0, 99)];
  for (let x = x0; x <= x1 + step; x += step) {
    const u = x / Math.max(1, amp * 1.6);
    const n = Math.sin(u + oct[0]) * 0.55 + Math.sin(u * 2.3 + oct[1]) * 0.28 * rough + Math.sin(u * 5.7 + oct[2]) * 0.12 * rough;
    // optional taper: the ridge slopes down to baseY at one or both ends
    const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
    let e = 1;
    if (taper === 'right' || taper === 'both') e *= Math.pow(Math.min(1, (1 - t) * 3), 0.7);
    if (taper === 'left' || taper === 'both') e *= Math.pow(Math.min(1, t * 3), 0.7);
    pts.push([x, baseY - amp * (0.55 + 0.45 * n) * e]);
  }
  g.beginPath();
  g.moveTo(x0, bottom);
  for (const p of pts) g.lineTo(p[0], p[1]);
  g.lineTo(x1 + step, bottom);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  return pts;
}

// ---------------------------------------------------------------------------
// Figures (silhouettes / stylised small characters)
// ---------------------------------------------------------------------------

/**
 * A small stylised person standing on (x, footY) with total height h.
 * phase: walk-cycle phase (radians); walk: 0 = standing, 1 = walking.
 * look: {body, legs, skin, hair?, dress?, long?, hat?, dir}
 */
export function drawPerson(g, x, footY, h, phase, walk, look) {
  const dir = look.dir ?? 1;
  const u = h / 10;
  const bob = walk ? Math.abs(Math.cos(phase)) * u * 0.12 : 0;
  const hipY = footY - u * 5 + bob;
  const shY = footY - u * 8.3 + bob;
  const headY = shY - u * 0.95;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const leg = (side, col) => {
    const ph = phase + (side > 0 ? 0 : Math.PI);
    const th = Math.sin(ph) * 0.42 * walk; // thigh swing
    const bend = Math.max(0, Math.cos(ph)) * 0.7 * walk; // knee flex during swing
    const kx = x + Math.sin(th) * u * 2.5 * dir, ky = hipY + Math.cos(th) * u * 2.5;
    const sa = th - bend;
    const fx = kx + Math.sin(sa) * u * 2.5 * dir, fy = Math.min(footY, ky + Math.cos(sa) * u * 2.5);
    g.strokeStyle = css(col);
    g.lineWidth = u * 0.62;
    g.beginPath();
    g.moveTo(x, hipY);
    g.lineTo(kx, ky);
    g.lineTo(fx, fy);
    g.stroke();
    g.fillStyle = css(darken(col, 0.5));
    g.beginPath();
    g.ellipse(fx + dir * u * 0.3, fy - u * 0.1, u * 0.45, u * 0.2, 0, 0, Math.PI * 2);
    g.fill();
  };
  const arm = (side, col) => {
    const sw = -Math.sin(phase + (side > 0 ? 0 : Math.PI)) * 0.45 * walk;
    const ex = x + Math.sin(sw) * u * 1.6 * dir + side * u * 0.15, ey = shY + u * 0.25 + Math.cos(sw) * u * 1.6;
    const hx = ex + Math.sin(sw * 1.4) * u * 1.5 * dir, hy = ey + Math.cos(sw * 1.4) * u * 1.5;
    g.strokeStyle = css(col);
    g.lineWidth = u * 0.5;
    g.beginPath();
    g.moveTo(x + side * u * 0.15, shY + u * 0.25);
    g.lineTo(ex, ey);
    g.lineTo(hx, hy);
    g.stroke();
    g.fillStyle = css(look.skin);
    g.beginPath();
    g.arc(hx, hy, u * 0.26, 0, Math.PI * 2);
    g.fill();
  };
  // far limbs slightly darker
  leg(-1, darken(look.legs, 0.2));
  arm(-1, darken(look.body, 0.25));
  leg(1, look.legs);
  // torso or dress
  g.fillStyle = css(look.body);
  g.beginPath();
  if (look.dress) {
    const fl = Math.sin(phase) * u * 0.25 * walk;
    g.moveTo(x - u * 0.75, shY);
    g.lineTo(x + u * 0.75, shY);
    g.lineTo(x + u * 0.55, hipY - u * 0.6);
    g.quadraticCurveTo(x + u * 1.2 + fl, hipY + u * 1.2, x + u * 1.35 + fl, hipY + u * 2.3);
    g.lineTo(x - u * 1.35 + fl, hipY + u * 2.3);
    g.quadraticCurveTo(x - u * 1.2 + fl, hipY + u * 1.2, x - u * 0.55, hipY - u * 0.6);
  } else {
    g.moveTo(x - u * 0.85, shY);
    g.quadraticCurveTo(x, shY - u * 0.25, x + u * 0.85, shY);
    g.lineTo(x + u * 0.7, hipY + u * 0.25);
    g.lineTo(x - u * 0.7, hipY + u * 0.25);
  }
  g.closePath();
  g.fill();
  arm(1, look.body);
  // neck + head
  g.fillStyle = css(look.skin);
  g.fillRect(x - u * 0.2, shY - u * 0.5, u * 0.4, u * 0.6);
  g.beginPath();
  g.ellipse(x + dir * u * 0.08, headY, u * 0.56, u * 0.66, 0, 0, Math.PI * 2);
  g.fill();
  if (look.hair) {
    g.fillStyle = css(look.hair);
    g.beginPath();
    g.ellipse(x - dir * u * 0.04, headY - u * 0.2, u * 0.58, u * 0.5, 0, Math.PI * 0.9, Math.PI * 2.1);
    g.fill();
    if (look.long) {
      g.beginPath();
      g.ellipse(x - dir * u * 0.35, headY + u * 0.35, u * 0.38, u * 0.85, dir * 0.15, 0, Math.PI * 2);
      g.fill();
    }
  }
  if (look.hat) {
    g.fillStyle = css(look.hat);
    g.beginPath();
    g.ellipse(x, headY - u * 0.45, u * 1.05, u * 0.2, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(x, headY - u * 0.65, u * 0.55, u * 0.4, 0, Math.PI, 0);
    g.fill();
  }
}

/** Trotting dog of body length L, standing on footY, facing dir. */
export function drawDog(g, x, footY, L, phase, color, dir = 1) {
  const u = L / 10;
  const bodyY = footY - u * 4.2;
  g.save();
  g.translate(x, 0);
  g.scale(dir, 1);
  g.strokeStyle = css(color);
  g.fillStyle = css(color);
  g.lineCap = 'round';
  g.lineWidth = u * 1.1;
  for (const [lx, ph] of [[-3.3, 0], [-2.6, Math.PI], [3, Math.PI], [3.7, 0]]) {
    const a = Math.sin(phase + ph) * 0.5;
    g.beginPath();
    g.moveTo(lx * u, bodyY + u);
    g.lineTo(lx * u + Math.sin(a) * u * 3.4, footY);
    g.stroke();
  }
  g.beginPath();
  g.ellipse(0, bodyY, u * 4.8, u * 1.7, 0, 0, Math.PI * 2);
  g.fill();
  // head + snout + ear
  const hb = Math.sin(phase * 2) * u * 0.2;
  g.beginPath();
  g.ellipse(u * 5.2, bodyY - u * 2.1 + hb, u * 1.6, u * 1.4, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(u * 6.6, bodyY - u * 1.6 + hb, u * 1.2, u * 0.7, 0.2, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(u * 4.5, bodyY - u * 3 + hb);
  g.lineTo(u * 4.2, bodyY - u * 1.4 + hb);
  g.lineTo(u * 5.1, bodyY - u * 2.4 + hb);
  g.fill();
  // tail wag
  g.beginPath();
  g.moveTo(-u * 4.5, bodyY - u * 0.5);
  g.quadraticCurveTo(-u * 6, bodyY - u * 2, -u * 6.3 + Math.sin(phase * 3) * u, bodyY - u * 3.6);
  g.stroke();
  g.restore();
}

/** Flying bird, wings flapping with phase. size = wingspan. */
export function drawBird(g, x, y, size, phase, color, dir = 1) {
  const f = Math.sin(phase);
  const w = size / 2;
  g.fillStyle = css(color);
  g.beginPath();
  g.moveTo(x - w, y - f * w * 0.55);
  g.quadraticCurveTo(x - w * 0.45, y - w * 0.25 - f * w * 0.35, x, y);
  g.quadraticCurveTo(x + w * 0.45, y - w * 0.25 - f * w * 0.35, x + w, y - f * w * 0.55);
  g.quadraticCurveTo(x + w * 0.4, y - f * w * 0.1 + w * 0.05, x + dir * w * 0.12, y + w * 0.12);
  g.lineTo(x - dir * w * 0.15, y + w * 0.1);
  g.quadraticCurveTo(x - w * 0.4, y - f * w * 0.1 + w * 0.05, x - w, y - f * w * 0.55);
  g.fill();
}

/** Simple vignette fill (cached gradient is created by caller per resize). */
export function makeVignette(g, w, h, strength, color = '#000000') {
  const r = Math.hypot(w, h) / 2;
  return radial(g, w / 2, h * 0.48, r * 0.45, r * 1.05, [[0, color, 0], [0.6, color, strength * 0.45], [1, color, strength]]);
}

/**
 * Iterate floor tiles of a one-point-perspective ground plane. ey is the eye
 * level (vanishing line), y0 the screen row of the far edge, tile the tile
 * size in px at the far edge. cb(quad, col, row) gets 4 [x,y] corners.
 */
export function floorQuads(W, H, cx, ey, y0, tile, cb) {
  const Zf = 10;
  const f = (y0 - ey) * Zf;
  const Tw = tile / (y0 - ey);
  const Zmin = f / (H - ey + 1);
  const xr = ((W / 2) * Zf) / f + Tw; // widest at the far row
  const proj = (X, Z) => [cx + (f * X) / Z, ey + f / Z];
  let row = 0;
  for (let Z = Zf; Z > Zmin - Tw; Z -= Tw, row++) {
    const Z1 = Math.max(Zmin * 0.9, Z - Tw);
    let col = Math.floor(-xr / Tw);
    for (let X = col * Tw; X < xr; X += Tw, col++) cb([proj(X, Z), proj(X + Tw, Z), proj(X + Tw, Z1), proj(X, Z1)], col, row);
  }
}

export function fillQuad(g, q) {
  g.beginPath();
  g.moveTo(q[0][0], q[0][1]);
  g.lineTo(q[1][0], q[1][1]);
  g.lineTo(q[2][0], q[2][1]);
  g.lineTo(q[3][0], q[3][1]);
  g.closePath();
  g.fill();
}

/** Small bicycle with rider; wheels turn with phase. */
export function drawCyclist(g, x, groundY, h, phase, look) {
  const u = h / 10;
  const dir = look.dir ?? 1;
  const wr = u * 1.9;
  g.save();
  g.translate(x, groundY);
  g.scale(dir, 1);
  g.strokeStyle = css(look.frame);
  g.lineWidth = u * 0.28;
  g.lineCap = 'round';
  const rx = -u * 2.6, fx = u * 2.6, wy = -wr;
  for (const wx of [rx, fx]) {
    g.beginPath();
    g.arc(wx, wy, wr, 0, Math.PI * 2);
    g.stroke();
    for (let k = 0; k < 3; k++) {
      const a = phase + (k / 3) * Math.PI;
      g.beginPath();
      g.moveTo(wx - Math.cos(a) * wr, wy - Math.sin(a) * wr);
      g.lineTo(wx + Math.cos(a) * wr, wy + Math.sin(a) * wr);
      g.stroke();
    }
  }
  const bx = -u * 0.4, by = wy; // bottom bracket
  const sx = -u * 1.1, sy = -u * 4.6; // seat
  const hx = u * 1.9, hy = -u * 5;
  g.beginPath();
  g.moveTo(rx, wy);
  g.lineTo(bx, by);
  g.lineTo(sx, sy);
  g.lineTo(rx, wy);
  g.moveTo(bx, by);
  g.lineTo(hx - u * 0.3, hy + u * 0.6);
  g.lineTo(sx, sy);
  g.moveTo(fx, wy);
  g.lineTo(hx, hy);
  g.lineTo(hx - u * 0.6, hy - u * 0.2);
  g.stroke();
  // rider
  g.strokeStyle = css(look.legs);
  g.lineWidth = u * 0.7;
  for (const k of [0, Math.PI]) {
    const px = bx + Math.cos(phase + k) * u * 0.9, py = by + Math.sin(phase + k) * u * 0.9;
    g.beginPath();
    g.moveTo(sx, sy - u * 0.3);
    g.lineTo((sx + px) / 2 + u * 0.9, (sy + py) / 2 - u * 0.4);
    g.lineTo(px, py);
    g.stroke();
  }
  g.strokeStyle = css(look.body);
  g.lineWidth = u * 1.5;
  g.beginPath();
  g.moveTo(sx, sy - u * 0.6);
  g.lineTo(sx + u * 1.2, sy - u * 3.4);
  g.stroke();
  g.lineWidth = u * 0.55;
  g.beginPath();
  g.moveTo(sx + u * 1.2, sy - u * 3);
  g.lineTo(hx - u * 0.5, hy - u * 0.2);
  g.stroke();
  g.fillStyle = css(look.skin);
  g.beginPath();
  g.arc(sx + u * 1.6, sy - u * 4.4, u * 0.8, 0, Math.PI * 2);
  g.fill();
  if (look.hat) {
    g.fillStyle = css(look.hat);
    g.beginPath();
    g.ellipse(sx + u * 1.6, sy - u * 4.95, u * 1.3, u * 0.28, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(sx + u * 0.95, sy - u * 5.7, u * 1.3, u * 0.8);
  }
  g.restore();
}

// ===========================================================================
// Super Solitaire additions: interiors, props, particles
// ===========================================================================

const softCache = new Map();
/** Cached soft round sprite (normal compositing), for smoke / steam / haze. */
function softSprite(color) {
  const key = Array.isArray(color) ? color.map((v) => v | 0).join(',') : color;
  let c = softCache.get(key);
  if (!c) {
    c = makeCanvas(96, 96);
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, css(color, 0.9));
    gr.addColorStop(0.35, css(color, 0.5));
    gr.addColorStop(0.7, css(color, 0.14));
    gr.addColorStop(1, css(color, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, 96, 96);
    softCache.set(key, c);
  }
  return c;
}

/** Soft blob drawn with normal compositing (steam, smoke, haze). */
export function puff(g, x, y, r, color, alpha = 1) {
  if (r <= 0 || alpha <= 0.002) return;
  const ga = g.globalAlpha;
  g.globalAlpha = ga * Math.min(1, alpha);
  g.drawImage(softSprite(color), x - r, y - r, r * 2, r * 2);
  g.globalAlpha = ga;
}

/**
 * Tiny particle system for rising steam / smoke. Each emitter is
 * {x, y, rate, list, rise, spread, grow, life:[lo,hi], r:[lo,hi]} in px.
 */
export function makeEmitter(x, y, opts = {}) {
  return {
    x, y, acc: 0, list: [],
    rate: opts.rate ?? 6, rise: opts.rise ?? 24, spread: opts.spread ?? 6, grow: opts.grow ?? 8,
    life: opts.life ?? [1.6, 3], r: opts.r ?? [3, 6], max: opts.max ?? 40, drift: opts.drift ?? 0, wob: opts.wob ?? 6,
    on: true,
  };
}
export function updateEmitter(e, dt, rng, t, mult = 1) {
  if (e.on) {
    e.acc += dt * e.rate * mult;
    while (e.acc >= 1) {
      e.acc -= 1;
      if (e.list.length >= e.max) continue;
      e.list.push({
        x: e.x + rng.range(-e.spread, e.spread), y: e.y, vx: rng.range(-0.3, 0.3) * e.rise + e.drift,
        vy: -e.rise * rng.range(0.7, 1.2), r: rng.range(e.r[0], e.r[1]), life: 0, max: rng.range(e.life[0], e.life[1]),
        ph: rng() * 6.28,
      });
    }
  }
  for (let i = e.list.length - 1; i >= 0; i--) {
    const p = e.list[i];
    p.life += dt;
    if (p.life >= p.max) { e.list.splice(i, 1); continue; }
    p.x += (p.vx + Math.sin(t * 1.7 + p.ph + p.life) * e.wob) * dt;
    p.y += p.vy * dt;
    p.vy *= 1 - 0.25 * dt;
    p.r += e.grow * dt;
  }
}
export function drawEmitter(g, e, color, alpha = 0.35) {
  for (const p of e.list) {
    const k = p.life / p.max;
    const a = alpha * Math.min(1, k * 5) * (1 - k);
    puff(g, p.x, p.y, p.r, color, a);
  }
}

/** Mottled plaster / painted wall texture over a rectangle. */
export function plaster(g, x, y, w, h, rng, s, light, dark, strength = 0.07, size = 40) {
  const n = Math.min(900, Math.round((w * h) / (size * size * s * s) * 0.8));
  for (let i = 0; i < n; i++) {
    const px = x + rng() * w, py = y + rng() * h, r = size * s * rng.range(0.5, 1.4);
    g.fillStyle = radial(g, px, py, 0, r, [[0, rng() < 0.5 ? light : dark, strength], [1, dark, 0]]);
    g.fillRect(px - r, py - r, r * 2, r * 2);
  }
}

/** Fine wood grain streaks inside a rectangle (horizontal or vertical). */
export function woodGrain(g, x, y, w, h, rng, color, s, vertical = false, alpha = 0.18) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.strokeStyle = css(color, alpha);
  const len = vertical ? h : w, span = vertical ? w : h;
  const n = Math.max(3, Math.round(span / (3.2 * s)));
  for (let i = 0; i < n; i++) {
    const o = rng() * span, amp = rng.range(0.5, 2.5) * s, fr = rng.range(0.004, 0.02) / s, ph = rng() * 6;
    g.lineWidth = rng.range(0.4, 1.3) * s;
    g.beginPath();
    for (let d = 0; d <= len; d += 8 * s) {
      const off = o + Math.sin(d * fr + ph) * amp;
      if (vertical) { if (d === 0) g.moveTo(x + off, y + d); else g.lineTo(x + off, y + d); } else if (d === 0) g.moveTo(x + d, y + off); else g.lineTo(x + d, y + off);
    }
    g.stroke();
  }
  g.restore();
}

/**
 * Perspective plank floor from y0 (back edge) to the bottom; planks converge
 * on (cx, vy). cols: [light, dark] plank colours.
 */
export function plankFloor(g, env, y0, vy, pw, cols, opts = {}) {
  const { W, H, s, rng } = env;
  const cx = opts.cx ?? env.cx;
  const k = (H - vy) / (y0 - vy);
  const n = Math.ceil(W / pw) + 4;
  for (let i = -n * 3; i <= n * 3; i++) {
    const xa = cx + i * pw, xb = xa + pw;
    const xa2 = cx + (xa - cx) * k, xb2 = cx + (xb - cx) * k;
    if (Math.max(xa, xb, xa2, xb2) < 0 || Math.min(xa, xb, xa2, xb2) > W) continue;
    const c = mix(cols[0], cols[1], rng());
    g.fillStyle = linear(g, 0, y0, 0, H, [[0, darken(c, 0.25)], [1, c]]);
    g.beginPath();
    g.moveTo(xa, y0);
    g.lineTo(xb, y0);
    g.lineTo(xb2, H);
    g.lineTo(xa2, H);
    g.closePath();
    g.fill();
    // grain streaks along the plank
    g.strokeStyle = css(darken(c, 0.45), 0.35);
    g.lineWidth = Math.max(0.5, 0.7 * s);
    for (let q = 0; q < 3; q++) {
      const u = rng.range(0.15, 0.85);
      g.beginPath();
      g.moveTo(xa + (xb - xa) * u, y0);
      g.lineTo(xa2 + (xb2 - xa2) * (u + rng.range(-0.05, 0.05)), H);
      g.stroke();
    }
    g.strokeStyle = css(opts.gap ?? '#120804', 0.85);
    g.lineWidth = Math.max(0.6, 1.1 * s);
    g.beginPath();
    g.moveTo(xa, y0);
    g.lineTo(xa2, H);
    g.stroke();
    for (let j = 0; j < 2; j++) {
      const jj = rng.range(0.1, 0.95);
      const yj = y0 + (H - y0) * jj * jj;
      const t = (yj - y0) / (H - y0);
      g.beginPath();
      g.moveTo(xa + (xa2 - xa) * t, yj);
      g.lineTo(xb + (xb2 - xb) * t, yj);
      g.stroke();
    }
  }
  // varnish sheen + depth darkening
  g.fillStyle = linear(g, 0, y0, 0, H, [[0, '#000000', opts.farDark ?? 0.45], [0.35, '#000000', 0.08], [1, '#000000', opts.nearDark ?? 0.3]]);
  g.fillRect(0, y0, W, H - y0);
}

/** Running-bond brick wall. */
export function brickWall(g, x, y, w, h, rng, s, base, mortar = '#2a1a14', bh = 22) {
  g.fillStyle = css(mortar);
  g.fillRect(x, y, w, h);
  const bH = bh * s, bW = bH * 2.6, m = Math.max(1, 2.2 * s);
  let row = 0;
  for (let yy = y; yy < y + h; yy += bH, row++) {
    for (let xx = x - (row % 2 ? bW / 2 : 0); xx < x + w; xx += bW) {
      const c = mix(base, rng() < 0.5 ? lighten(base, 0.25) : darken(base, 0.35), rng() * 0.8);
      g.fillStyle = css(c);
      g.fillRect(xx + m / 2, yy + m / 2, bW - m, bH - m);
      g.fillStyle = css('#ffffff', 0.05);
      g.fillRect(xx + m / 2, yy + m / 2, bW - m, Math.max(1, s));
      if (rng() < 0.3) {
        g.fillStyle = css('#000000', 0.12);
        g.fillRect(xx + bW * rng(), yy + bH * rng(), 3 * s, 2 * s);
      }
    }
  }
}

/**
 * Glass bottle standing on baseY. kind: 0 wine, 1 liquor (square
 * shoulders), 2 round (gin / cognac), 3 tall slim. Translucent body with a
 * label, highlight and cap; backlit makes the glass glow.
 */
export function drawBottle(g, x, baseY, w, h, col, rng, s, kind = 0, backlit = 0) {
  const c = rgb(col);
  const neckW = w * (kind === 2 ? 0.3 : 0.34);
  const bodyH = h * [0.62, 0.7, 0.55, 0.72][kind];
  const shoulder = h * [0.12, 0.05, 0.18, 0.08][kind];
  const top = baseY - h;
  const by = baseY - bodyH;
  g.beginPath();
  if (kind === 2) {
    g.ellipse(x, baseY - bodyH * 0.5, w / 2, bodyH / 2, 0, 0, Math.PI * 2);
  } else {
    roundRect(g, x - w / 2, by, w, bodyH, kind === 1 ? w * 0.12 : w * 0.2);
  }
  g.moveTo(x - w / 2 + w * 0.08, by + 2);
  g.quadraticCurveTo(x - w / 2, by - shoulder * 0.2, x - neckW / 2, by - shoulder);
  g.lineTo(x - neckW / 2, top + h * 0.04);
  g.lineTo(x + neckW / 2, top + h * 0.04);
  g.lineTo(x + neckW / 2, by - shoulder);
  g.quadraticCurveTo(x + w / 2, by - shoulder * 0.2, x + w / 2 - w * 0.08, by + 2);
  g.closePath();
  g.fillStyle = linear(g, x - w / 2, 0, x + w / 2, 0, [[0, darken(c, 0.55), 0.95], [0.35, lighten(c, 0.15 + backlit * 0.35), 0.9], [0.7, c, 0.9], [1, darken(c, 0.6), 0.95]]);
  g.fill();
  // liquid level line
  g.fillStyle = css(darken(c, 0.3), 0.35);
  g.fillRect(x - w / 2 + 1, by + bodyH * 0.06, w - 2, Math.max(1, s));
  // cap / cork
  const capC = rng.pick(['#c8a040', '#1a1a1a', '#8a2a1a', '#d8d0c0', '#6a4a2a']);
  g.fillStyle = css(capC);
  g.fillRect(x - neckW / 2 - 0.5, top, neckW + 1, h * 0.07);
  // label
  if (rng() < 0.85) {
    const lh = bodyH * rng.range(0.25, 0.42), ly = by + bodyH * rng.range(0.25, 0.4);
    g.fillStyle = css(rng.pick(['#f2e8d0', '#e8d8a8', '#1a1a1a', '#f8f8f0', '#c8282a', '#2a3a6a']), 0.92);
    if (kind === 2) {
      g.beginPath();
      g.ellipse(x, ly + lh / 2, w * 0.32, lh / 2, 0, 0, Math.PI * 2);
      g.fill();
    } else g.fillRect(x - w * 0.4, ly, w * 0.8, lh);
    g.fillStyle = css(rng.pick(['#8a2a1a', '#1a1a1a', '#c8a040', '#2a4a2a']), 0.7);
    g.fillRect(x - w * 0.25, ly + lh * 0.35, w * 0.5, Math.max(1, lh * 0.14));
  }
  // highlight
  g.fillStyle = css('#ffffff', 0.35 + backlit * 0.2);
  g.fillRect(x - w * 0.3, by + bodyH * 0.08, Math.max(1, w * 0.1), bodyH * 0.7);
  g.fillRect(x - neckW * 0.25, top + h * 0.1, Math.max(0.8, neckW * 0.15), shoulder + h * 0.05);
}

/** Flame tongues for a fire, see drawFire. */
export function makeTongues(rng, n) {
  const list = [];
  for (let i = 0; i < n; i++) list.push({ off: n > 1 ? i / (n - 1) - 0.5 : 0, ph: rng() * 10, sp: rng.range(5, 9), h: rng.range(0.6, 1) });
  return list;
}
/** Layered additive flames rising from baseY, spread over width w, max height h. */
export function drawFire(g, x, baseY, w, h, tongues, t, s, alpha = 1) {
  glow(g, x, baseY - h * 0.35, Math.max(w, h) * 1.1, '#ff7020', 0.55 * alpha);
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let layer = 0; layer < 3; layer++) {
    const col = ['#c8300a', '#ff8a1a', '#fff0a0'][layer];
    const scale = [1, 0.72, 0.42][layer];
    for (const tg of tongues) {
      const n = Math.sin(t * tg.sp + tg.ph) * 0.5 + Math.sin(t * tg.sp * 1.7 + tg.ph * 2) * 0.3;
      const hh = h * (0.55 + 0.45 * tg.h + n * 0.2) * scale;
      const fx = x + tg.off * w * (1 - layer * 0.25);
      const bw = (w / Math.max(3, tongues.length)) * (1.3 - layer * 0.3);
      const sway = Math.sin(t * 3 + tg.ph) * w * 0.05;
      g.globalAlpha = 0.8 * alpha;
      g.fillStyle = linear(g, 0, baseY, 0, baseY - hh, [[0, col, 0.9], [1, col, 0]]);
      g.beginPath();
      g.moveTo(fx - bw, baseY);
      g.bezierCurveTo(fx - bw, baseY - hh * 0.5, fx + sway - bw * 0.3, baseY - hh * 0.7, fx + sway, baseY - hh);
      g.bezierCurveTo(fx + sway + bw * 0.3, baseY - hh * 0.7, fx + bw, baseY - hh * 0.5, fx + bw, baseY);
      g.closePath();
      g.fill();
    }
  }
  g.restore();
}

/** Small candle / torch flame with halo. size ~ flame height in px. */
export function candleFlame(g, x, y, size, ph, t, halo = 1) {
  const fl = Math.sin(t * 13 + ph) * 0.15 + Math.sin(t * 7.3 + ph * 2) * 0.1;
  const h = size * (1 + fl);
  const xx = x + Math.sin(t * 5 + ph) * size * 0.08;
  if (halo > 0) glow(g, xx, y - h * 0.4, size * 6 * halo * (1 + fl * 0.3), '#ff9a30', 0.5);
  g.fillStyle = linear(g, 0, y, 0, y - h, [[0, '#ff7a10'], [0.4, '#ffc860'], [1, '#fff8e0', 0.6]]);
  g.beginPath();
  g.moveTo(xx - size * 0.22, y);
  g.quadraticCurveTo(xx - size * 0.3, y - h * 0.5, xx, y - h);
  g.quadraticCurveTo(xx + size * 0.3, y - h * 0.5, xx + size * 0.22, y);
  g.closePath();
  g.fill();
  glow(g, xx, y - h * 0.35, size * 0.9, '#fff0c0', 0.8, true);
}

/** A row of books on a shelf from x0 to x1 standing on y. */
export function drawBooks(g, x0, x1, y, hmax, rng, s, palette) {
  const pal = palette ?? ['#7a1e1e', '#1e3a5a', '#2a4a2a', '#c8a050', '#5a2a4a', '#d8c8a8', '#3a3a3a', '#8a4a1a', '#1a5a5a', '#a83a2a'];
  let x = x0;
  while (x < x1) {
    if (rng() < 0.08 && x1 - x > hmax) {
      // small ornament / gap
      const ow = hmax * rng.range(0.3, 0.6);
      if (rng() < 0.5) {
        g.fillStyle = css(rng.pick(['#c8a040', '#d8d0c0', '#5a7a8a']));
        g.beginPath();
        g.ellipse(x + ow / 2, y - ow * 0.45, ow * 0.4, ow * 0.45, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = css('#ffffff', 0.25);
        g.fillRect(x + ow * 0.3, y - ow * 0.7, ow * 0.08, ow * 0.35);
      }
      x += ow + 2 * s;
      continue;
    }
    if (rng() < 0.07) {
      // a stack of books lying flat
      const sw = hmax * rng.range(0.6, 0.9);
      let yy = y;
      for (let k = 0; k < rng.int(2, 4); k++) {
        const bh = rng.range(4, 7) * s;
        g.fillStyle = css(rng.pick(pal));
        g.fillRect(x + rng.range(-2, 2) * s, yy - bh, sw, bh);
        g.fillStyle = css('#f0e8d0', 0.6);
        g.fillRect(x + sw - 2 * s, yy - bh + 1, 1.5 * s, bh - 2);
        yy -= bh;
      }
      x += sw + 2 * s;
      continue;
    }
    const bw = rng.range(5, 11) * s, bh = hmax * rng.range(0.68, 1);
    const c = rgb(rng.pick(pal));
    const lean = rng() < 0.08 ? rng.range(0.1, 0.25) : 0;
    g.save();
    g.translate(x, y);
    if (lean) g.rotate(lean);
    g.fillStyle = linear(g, 0, 0, bw, 0, [[0, darken(c, 0.35)], [0.4, lighten(c, 0.12)], [1, darken(c, 0.45)]]);
    g.fillRect(0, -bh, bw, bh);
    g.fillStyle = css(rng() < 0.5 ? '#d8b860' : '#e8e0c8', 0.75);
    g.fillRect(0, -bh * 0.86, bw, Math.max(0.8, s));
    g.fillRect(0, -bh * 0.18, bw, Math.max(0.8, s));
    if (rng() < 0.5) g.fillRect(bw * 0.3, -bh * 0.6, bw * 0.4, bh * 0.2);
    g.restore();
    x += bw + (lean ? bh * Math.sin(lean) : 0.6 * s);
  }
}

/** Potted plant: long arching leaves out of a pot whose rim is at (x, rimY). */
export function drawPottedPlant(g, x, rimY, size, rng, opts = {}) {
  const pot = opts.pot ?? '#b8603a';
  const pw = size * 0.42, ph = size * 0.42;
  const leaves = opts.leaves ?? 16;
  const dark = opts.dark ?? '#1e4a24', mid = opts.mid ?? '#3a7a36', light = opts.light ?? '#7ab85a';
  const list = [];
  for (let i = 0; i < leaves; i++) {
    const a = -Math.PI / 2 + rng.range(-1.25, 1.25);
    list.push({ a, len: size * rng.range(0.55, 1.05), w: size * rng.range(0.07, 0.12), back: rng() < 0.45 });
  }
  list.sort((p, q) => q.back - p.back);
  for (const l of list) {
    const ex = x + Math.cos(l.a) * l.len, ey = rimY + Math.sin(l.a) * l.len * 0.8 + l.len * 0.25 * Math.abs(Math.cos(l.a));
    const mx = x + Math.cos(l.a) * l.len * 0.5, my = rimY + Math.sin(l.a) * l.len * 0.75;
    const nx = -(ey - rimY), ny = ex - x, nl = Math.hypot(nx, ny) || 1;
    const ox = (nx / nl) * l.w, oy = (ny / nl) * l.w;
    g.fillStyle = linear(g, x, rimY, ex, ey, [[0, l.back ? darken(dark, 0.2) : dark], [0.5, l.back ? dark : mid], [1, l.back ? mid : light]]);
    g.beginPath();
    g.moveTo(x, rimY);
    g.quadraticCurveTo(mx + ox, my + oy, ex, ey);
    g.quadraticCurveTo(mx - ox, my - oy, x, rimY);
    g.fill();
    g.strokeStyle = css(lighten(mid, 0.3), 0.4);
    g.lineWidth = Math.max(0.5, size * 0.006);
    g.beginPath();
    g.moveTo(x, rimY);
    g.quadraticCurveTo(mx, my, ex, ey);
    g.stroke();
  }
  // pot
  g.fillStyle = linear(g, x - pw / 2, 0, x + pw / 2, 0, [[0, darken(pot, 0.35)], [0.35, lighten(pot, 0.15)], [1, darken(pot, 0.5)]]);
  g.beginPath();
  g.moveTo(x - pw / 2, rimY);
  g.lineTo(x + pw / 2, rimY);
  g.lineTo(x + pw * 0.36, rimY + ph);
  g.lineTo(x - pw * 0.36, rimY + ph);
  g.closePath();
  g.fill();
  g.fillStyle = css(darken(pot, 0.15));
  g.fillRect(x - pw * 0.54, rimY - size * 0.02, pw * 1.08, size * 0.07);
  g.fillStyle = css('#000000', 0.25);
  g.beginPath();
  g.ellipse(x, rimY + ph, pw * 0.5, ph * 0.08, 0, 0, Math.PI * 2);
  g.fill();
}

/** Wall clock face (no hands). */
export function drawClockFace(g, x, y, r, s, opts = {}) {
  g.fillStyle = css('#000000', 0.3);
  g.beginPath();
  g.arc(x + r * 0.08, y + r * 0.12, r * 1.08, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = linear(g, x - r, y - r, x + r, y + r, [[0, opts.rimLight ?? '#e8e8e8'], [1, opts.rimDark ?? '#5a5a5a']]);
  g.beginPath();
  g.arc(x, y, r * 1.08, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = radial(g, x - r * 0.3, y - r * 0.3, 0, r * 1.2, [[0, opts.face ?? '#fbfaf4'], [1, darken(opts.face ?? '#fbfaf4', 0.12)]]);
  g.beginPath();
  g.arc(x, y, r * 0.95, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css(opts.ink ?? '#1a1a1a');
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, big = i % 5 === 0;
    const r0 = r * (big ? 0.74 : 0.84), r1 = r * 0.9;
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillRect(-(big ? 1.4 : 0.5) * s * r / 30, -r1, (big ? 2.8 : 1) * s * r / 30, r1 - r0);
    g.restore();
  }
  if (opts.numbers) {
    g.font = `600 ${r * 0.24}px Helvetica, Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillText(String(i), x + Math.sin(a) * r * 0.58, y - Math.cos(a) * r * 0.58);
    }
  }
}
/** Clock hands for time in seconds since midnight. */
export function drawClockHands(g, x, y, r, s, secs, ink = '#1a1a1a', second = '#c8282a') {
  const hA = ((secs / 3600) % 12) / 12 * Math.PI * 2;
  const mA = ((secs / 60) % 60) / 60 * Math.PI * 2;
  const sA = (Math.floor(secs) % 60) / 60 * Math.PI * 2;
  g.lineCap = 'round';
  const hand = (a, len, wdt, c) => {
    g.strokeStyle = css(c);
    g.lineWidth = wdt;
    g.beginPath();
    g.moveTo(x - Math.sin(a) * r * 0.1, y + Math.cos(a) * r * 0.1);
    g.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len);
    g.stroke();
  };
  hand(hA, r * 0.5, Math.max(1.5, r * 0.08), ink);
  hand(mA, r * 0.78, Math.max(1, r * 0.05), ink);
  if (second) hand(sA, r * 0.82, Math.max(0.6, r * 0.02), second);
  g.fillStyle = css(second || ink);
  g.beginPath();
  g.arc(x, y, Math.max(1.2, r * 0.05), 0, Math.PI * 2);
  g.fill();
}

/**
 * Neon tube text as a pre-rendered sprite (glow baked with shadowBlur, so
 * drawing it each frame is one drawImage). Returns {canvas, w, h, ox, oy}.
 */
export function makeNeonSprite(text, size, color, dpr, font = '"Brush Script MT", "Segoe Script", cursive') {
  const meas = makeCanvas(4, 4).getContext('2d');
  meas.font = `700 ${size}px ${font}`;
  const tw = meas.measureText(text).width;
  const pad = size * 0.9;
  const w = tw + pad * 2, h = size * 1.4 + pad * 2;
  return makeSprite(w, h, w / 2, h / 2, dpr, (g) => {
    g.font = `700 ${size}px ${font}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.shadowColor = css(color);
    g.shadowBlur = size * 0.6;
    g.strokeStyle = css(color, 0.9);
    g.lineWidth = size * 0.12;
    g.strokeText(text, 0, 0);
    g.shadowBlur = size * 0.25;
    g.strokeText(text, 0, 0);
    g.shadowBlur = 0;
    g.strokeStyle = css(lighten(color, 0.75));
    g.lineWidth = size * 0.045;
    g.strokeText(text, 0, 0);
  });
}

/** Seagull (white with grey wings) gliding / flapping. */
export function drawGull(g, x, y, size, phase, dir = 1, shade = 0) {
  const f = Math.sin(phase);
  const w = size / 2;
  g.save();
  g.translate(x, y);
  g.scale(dir, 1);
  const wing = css(mix('#c8ccd4', '#20242c', shade));
  g.fillStyle = wing;
  for (const sd of [-1, 1]) {
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(sd * w * 0.35, -w * 0.3 - f * w * 0.35, sd * w * 0.55, -w * 0.12 - f * w * 0.3);
    g.quadraticCurveTo(sd * w * 0.8, -w * 0.05 - f * w * 0.55, sd * w, f * -w * 0.4 + w * 0.1);
    g.quadraticCurveTo(sd * w * 0.55, w * 0.05 - f * w * 0.1, 0, w * 0.1);
    g.fill();
  }
  g.fillStyle = css(mix('#f4f4f0', '#30343a', shade));
  g.beginPath();
  g.ellipse(0, w * 0.05, w * 0.22, w * 0.08, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = css('#e8a020');
  g.fillRect(w * 0.2, w * 0.03, w * 0.08, w * 0.03);
  g.restore();
}

/** Window blinds (horizontal slats) over a rect, open = 0..1. */
export function drawBlinds(g, x, y, w, h, s, col, open = 0.6, slat = 14) {
  const sh = slat * s;
  for (let yy = y; yy < y + h; yy += sh) {
    const th = sh * (1 - open * 0.75);
    g.fillStyle = linear(g, 0, yy, 0, yy + th, [[0, lighten(col, 0.25)], [1, darken(col, 0.2)]]);
    g.fillRect(x, yy, w, Math.min(th, y + h - yy));
    g.fillStyle = css('#000000', 0.18);
    g.fillRect(x, yy + th, w, Math.max(0.6, s * 0.8));
  }
  g.strokeStyle = css(darken(col, 0.4), 0.6);
  g.lineWidth = Math.max(0.5, s * 0.8);
  for (const u of [0.2, 0.8]) {
    g.beginPath();
    g.moveTo(x + w * u, y);
    g.lineTo(x + w * u, y + h);
    g.stroke();
  }
}

/**
 * Pre-rendered light cone (see lightCone) as a sprite with its origin at the
 * apex: much cheaper per frame than filling the gradient polygon. Draw it
 * with drawConeSprite (additive).
 */
export function makeConeSprite(len, spread, color, alpha, dpr) {
  const w = Math.tan(spread) * len;
  // half resolution is plenty for a soft gradient
  return makeSprite(w * 2 + 4, len + 2, w + 2, 0, dpr * 0.5, (g) => lightCone(g, 0, 0, 0, len, spread, color, alpha));
}
export function drawConeSprite(g, sp, x, y, rot = 0, alpha = 1) {
  const op = g.globalCompositeOperation;
  g.globalCompositeOperation = 'lighter';
  drawSprite(g, sp, x, y, rot, 1, alpha);
  g.globalCompositeOperation = op;
}
