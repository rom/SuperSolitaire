// Super Solitaire characters: hair styles, hats and eyewear.
//
// Hair is split in two layers: `back` (drawn behind the torso, for long
// hair falling over the shoulders) and `front` (drawn over the face).
// Every style mixes a gradient base shape with dozens of individual strand
// strokes and a sheen highlight for an illustrated, glossy look.

import { f, rng, shade } from './util.js';
import { HX } from './face.js';

/** Hair cap following the skull, with a hairline across the forehead. */
function capPath(g, lift = 4, hairY = 104, side = 150, widen = 4, peak = 0) {
  const tw = g.tw + widen;
  return (
    `M${HX - tw + 1},${side}C${HX - tw - 3},112,${f(HX - tw * 0.82)},${70 - lift},${HX},${68 - lift}` +
    `C${f(HX + tw * 0.82)},${70 - lift},${HX + tw + 3},112,${HX + tw - 1},${side}` +
    `L${HX + tw - 7},${side}C${HX + tw - 8},124,${f(HX + tw * 0.55)},${hairY + 2},${HX + 6},${hairY}` +
    `L${HX},${hairY + peak}L${HX - 6},${hairY}` +
    `C${f(HX - tw * 0.55)},${hairY + 2},${HX - tw + 8},124,${HX - tw + 7},${side}Z`
  );
}

/** Many thin strokes radiating from a hairline towards the crown. */
function combStrands(R, g, n, col, op, crownY, hairY, spread = 1, w = 0.9) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const k = (i / (n - 1)) * 2 - 1;
    const x0 = HX + k * (g.tw - 4) * spread + (R() - 0.5) * 3;
    const y0 = hairY + Math.abs(k) * 14 + R() * 4;
    const cx = HX + k * g.tw * 0.9 + (R() - 0.5) * 8;
    const x1 = HX + k * 18 + (R() - 0.5) * 10;
    d += `M${f(x0)},${f(y0)}Q${f(cx)},${f((y0 + crownY) / 2 - 6)},${f(x1)},${f(crownY + R() * 6)}`;
  }
  return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
}

/** Cluster of shaded circles (curls / afro texture). */
function curls(R, cx, cy, rx, ry, n, r0, r1, hc, u, inner = 0) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = inner + Math.sqrt(R()) * (1 - inner);
    const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
    const r = r0 + R() * (r1 - r0);
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${u}curl)" stroke="${shade(hc, -0.4)}" stroke-width=".8" stroke-opacity=".6"/>`;
    // ringlet: a spiral-ish highlight arc inside each curl
    s += `<path d="M${f(x - r * 0.55)},${f(y + r * 0.2)}a${f(r * 0.55)},${f(r * 0.5)} 0 1 1 ${f(r * 0.7)},${f(r * 0.35)}" stroke="${shade(hc, 0.45)}" stroke-width="${f(Math.max(0.8, r * 0.16))}" fill="none" opacity=".55" stroke-linecap="round"/>`;
  }
  return s;
}

const sheen = (d, op = 0.28) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="${op}"/>`;

export function buildHair(t, g, col, u) {
  const R = rng(t.seed * 31 + 11);
  const hc = col.hair, hl = shade(hc, 0.32), hd = shade(hc, -0.45);
  const G = `url(#${u}hairG)`;
  let back = '', front = '';
  const tw = g.tw;
  switch (t.hair) {
    case 'bald':
      front += `<ellipse cx="${HX - 12}" cy="96" rx="18" ry="8" fill="#fff" opacity=".22"/>`;
      break;
    case 'balding': {
      for (const s of [-1, 1]) {
        front += `<path d="M${HX + s * (tw + 3)},152C${HX + s * (tw + 6)},130,${HX + s * (tw + 2)},110,${HX + s * (tw - 8)},100C${HX + s * (tw - 4)},115,${HX + s * (tw - 5)},130,${HX + s * (tw - 4)},152Z" fill="${G}"/>`;
      }
      front += combStrands(R, g, 10, hl, 0.4, 100, 140, 1.05, 0.8);
      front += `<ellipse cx="${HX - 10}" cy="94" rx="20" ry="9" fill="#fff" opacity=".2"/>`;
      break;
    }
    case 'buzz':
      front += `<path d="${capPath(g, 1, 102, 146, 1.5)}" fill="${hc}" opacity=".9"/>`;
      front += `<path d="${capPath(g, 1, 102, 146, 1.5)}" fill="url(#${u}stubble)" opacity=".9"/>`;
      front += sheen(`M${HX - 30},84Q${HX},74,${HX + 20},80`, 0.12);
      break;
    case 'short':
    case 'flattop': {
      const flat = t.hair === 'flattop';
      const cap = flat
        ? `M${HX - tw - 2},150C${HX - tw - 6},112,${HX - tw - 4},76,${HX - tw + 8},70L${HX + tw - 8},70C${HX + tw + 4},76,${HX + tw + 6},112,${HX + tw + 2},150L${HX + tw - 6},150C${HX + tw - 7},124,${HX + 30},102,${HX},101C${HX - 30},102,${HX - tw + 7},124,${HX - tw + 6},150Z`
        : capPath(g, 6, 102, 148, 4);
      front += `<path d="${cap}" fill="${G}"/>`;
      front += combStrands(R, g, 34, hd, 0.5, flat ? 72 : 74, 104, 1, 1);
      front += combStrands(R, g, 26, hl, 0.45, flat ? 72 : 72, 104, 0.95, 0.8);
      if (!flat) front += `<path d="M${HX - 20},103Q${HX - 22},86,${HX - 14},70" stroke="${hd}" stroke-width="1.6" fill="none" opacity=".7"/>`;
      front += sheen(flat ? `M${HX - 32},76L${HX + 10},76` : `M${HX - 36},90Q${HX - 18},70,${HX + 12},72`, 0.2);
      break;
    }
    case 'slick': {
      front += `<path d="${capPath(g, 7, 100, 146, 3, 4)}" fill="${G}"/>`;
      let d = '';
      for (let i = 0; i < 20; i++) {
        const k = i / 19 - 0.5;
        d += `M${f(HX + k * 70)},${f(104 + Math.abs(k) * 30)}C${f(HX + k * 90)},90,${f(HX + k * 70 + 20)},70,${f(HX + k * 40 + 30)},64`;
      }
      front += `<path d="${d}" stroke="${hd}" stroke-width="1.1" fill="none" opacity=".55"/>`;
      front += sheen(`M${HX - 30},92C${HX - 18},76,${HX + 6},70,${HX + 30},72`, 0.42);
      front += sheen(`M${HX - 40},112C${HX - 38},98,${HX - 30},88,${HX - 20},82`, 0.25);
      break;
    }
    case 'pompadour': {
      front += `<path d="${capPath(g, 4, 104, 146, 3)}" fill="${G}"/>`;
      front += `<path d="M${HX - tw + 2},112C${HX - tw},70,${HX - 26},46,${HX + 6},42C${HX + 40},38,${HX + tw + 8},62,${HX + tw - 2},104C${HX + 26},82,${HX - 8},84,${HX - tw + 2},112Z" fill="${G}"/>`;
      let d = '';
      for (let i = 0; i < 18; i++) {
        const k = i / 17;
        d += `M${f(HX - tw + 4 + k * 20)},${f(110 - k * 10)}C${f(HX - 28 + k * 20)},${f(56 - k * 6)},${f(HX + 20 + k * 10)},${f(44 + k * 4)},${f(HX + tw - 2 - k * 8)},${f(96 - k * 20)}`;
      }
      front += `<path d="${d}" stroke="${hd}" stroke-width="1.2" fill="none" opacity=".5"/>`;
      front += sheen(`M${HX - 26},64C${HX - 12},50,${HX + 14},48,${HX + 30},58`, 0.4);
      break;
    }
    case 'curly': {
      back += `<ellipse cx="${HX}" cy="100" rx="${tw + 16}" ry="46" fill="${hd}"/>`;
      back += curls(R, HX, 100, tw + 14, 44, 70, 6, 10, hc, u);
      front += `<path d="${capPath(g, 8, 104, 140, 6)}" fill="${hd}"/>`;
      front += curls(R, HX, 90, tw + 4, 26, 70, 5, 8.5, hc, u);
      front += curls(R, HX, 104, tw - 4, 5, 16, 4.5, 7, hc, u);
      for (const sd of [-1, 1]) front += curls(R, HX + sd * (tw + 3), 126, 7, 22, 9, 4.5, 6.5, hc, u);
      break;
    }
    case 'afro': {
      back += `<ellipse cx="${HX}" cy="104" rx="${tw + 40}" ry="76" fill="${hd}"/>`;
      back += curls(R, HX, 104, tw + 38, 74, 170, 7, 12, hc, u, 0.2);
      front += curls(R, HX, 98, tw + 2, 16, 34, 6, 9, hc, u);
      break;
    }
    case 'bun': {
      back += `<circle cx="${HX + 4}" cy="56" r="22" fill="${G}"/>`;
      back += `<path d="M${HX - 14},48q16,-14,34,4M${HX - 16},60q18,-10,36,2M${HX - 10},70q14,-6,28,0" stroke="${hl}" stroke-width="1.4" fill="none" opacity=".5"/>`;
      front += `<path d="${capPath(g, 3, 103, 146, 2.5)}" fill="${G}"/>`;
      front += combStrands(R, g, 30, hd, 0.5, 68, 104, 1, 0.9);
      front += combStrands(R, g, 18, hl, 0.4, 68, 104, 0.9, 0.8);
      front += sheen(`M${HX - 32},92Q${HX - 16},74,${HX + 8},74`, 0.3);
      break;
    }
    case 'long':
    case 'wavy':
    case 'bob': {
      const long = t.hair === 'long', bob = t.hair === 'bob';
      const bottom = long ? 345 : bob ? 214 : 250;
      const spread = long ? 84 : bob ? 70 : 74;
      const wave = t.hair === 'wavy' || long ? 7 : 0;
      // back mass
      let d = `M${HX - tw - 6},96C${HX - tw - 20},140,${HX - spread - 4},${bottom - 80},${HX - spread},${bottom - 10}`;
      d += `C${HX - spread + 10},${bottom + 6},${HX - 40},${bottom + 4},${HX - 26},${bottom - 6}`;
      d += `L${HX + 26},${bottom - 6}C${HX + 40},${bottom + 4},${HX + spread - 10},${bottom + 6},${HX + spread},${bottom - 10}`;
      d += `C${HX + spread + 4},${bottom - 80},${HX + tw + 20},140,${HX + tw + 6},96Z`;
      back += `<path d="${d}" fill="${G}"/>`;
      back += `<path d="${d}" fill="url(#${u}hairShade)"/>`;
      let s = '';
      for (let i = 0; i < 34; i++) {
        const side = i % 2 ? 1 : -1;
        const x0 = HX + side * (tw * 0.6 + R() * 18);
        const x1 = HX + side * (spread * (0.55 + R() * 0.45));
        s += `M${f(x0)},${f(110 + R() * 20)}C${f(x0 + side * 22)},${f(150)},${f(x1 - side * wave)},${f(bottom - 70)},${f(x1 + side * wave * 0.5)},${f(bottom - 6 - R() * 18)}`;
      }
      back += `<path d="${s}" stroke="${hl}" stroke-width="1.1" fill="none" opacity=".35"/>`;
      back += `<path d="${s}" stroke="${hd}" stroke-width=".8" fill="none" opacity=".4" transform="translate(3 2)"/>`;
      // crown + framing locks
      front += `<path d="${capPath(g, 9, 102, 132, 7)}" fill="${G}"/>`;
      if (bob) {
        front += `<path d="M${HX - tw - 6},100C${HX - 30},84,${HX + 30},84,${HX + tw + 6},100L${HX + tw + 2},128C${HX + 30},120,${HX + 10},126,${HX},122C${HX - 14},126,${HX - 30},120,${HX - tw - 2},128Z" fill="${G}"/>`;
        let b = '';
        for (let i = 0; i < 22; i++) { const x = HX - tw + (i / 21) * tw * 2; b += `M${f(x)},${f(96 + R() * 4)}L${f(x + (R() - 0.5) * 3)},${f(122 + R() * 5)}`; }
        front += `<path d="${b}" stroke="${hd}" stroke-width="1" opacity=".5"/>`;
      } else {
        // centre/side parting with locks falling past the cheeks
        const px = HX - 10;
        front += `<path d="M${px},76C${HX - 40},84,${HX - tw - 8},110,${HX - tw - 10},150C${HX - tw - 12},${long ? 210 : 190},${HX - tw - 6},${long ? 250 : 220},${HX - tw + 2},${long ? 280 : 236}C${HX - tw + 8},${long ? 230 : 200},${HX - tw + 2},150,${HX - tw + 10},124C${HX - 34},102,${px - 4},96,${px},76Z" fill="${G}"/>`;
        front += `<path d="M${px},76C${HX + 30},78,${HX + tw + 10},104,${HX + tw + 10},146C${HX + tw + 12},${long ? 210 : 190},${HX + tw + 4},${long ? 250 : 220},${HX + tw - 4},${long ? 286 : 236}C${HX + tw - 6},${long ? 230 : 200},${HX + tw},150,${HX + tw - 12},120C${HX + 16},98,${px + 10},96,${px},76Z" fill="${G}"/>`;
        let l = '';
        for (let i = 0; i < 16; i++) {
          const side = i % 2 ? 1 : -1, k = R();
          l += `M${f(px + side * 4)},${f(80 + k * 4)}C${f(HX + side * (tw - 6 + k * 8))},${f(100)},${f(HX + side * (tw + 6 + k * 4))},150,${f(HX + side * (tw + 2 - k * 6))},${f((long ? 260 : 215) - k * 40)}`;
        }
        front += `<path d="${l}" stroke="${hd}" stroke-width="1" fill="none" opacity=".45"/>`;
        front += `<path d="${l}" stroke="${hl}" stroke-width=".8" fill="none" opacity=".35" transform="translate(-2 -1)"/>`;
      }
      front += sheen(`M${HX - 36},96C${HX - 24},80,${HX - 4},76,${HX + 16},78`, 0.35);
      break;
    }
    case 'ponytail': {
      back += `<path d="M${HX + 30},80C${HX + 80},90,${HX + 96},150,${HX + 84},230C${HX + 80},262,${HX + 64},290,${HX + 58},300C${HX + 64},250,${HX + 66},200,${HX + 54},150C${HX + 48},120,${HX + 38},100,${HX + 20},90Z" fill="${G}"/>`;
      back += `<path d="M${HX + 40},96C${HX + 76},130,${HX + 80},200,${HX + 64},280M${HX + 34},98C${HX + 66},140,${HX + 70},210,${HX + 60},270" stroke="${hl}" stroke-width="1.2" fill="none" opacity=".4"/>`;
      front += `<path d="${capPath(g, 4, 102, 144, 3)}" fill="${G}"/>`;
      front += combStrands(R, g, 30, hd, 0.5, 76, 104, 1, 0.9);
      front += `<rect x="${HX + 40}" y="86" width="10" height="7" rx="3" transform="rotate(40 ${HX + 45} 90)" fill="${col.accent}"/>`;
      front += sheen(`M${HX - 34},94Q${HX - 18},76,${HX + 8},74`, 0.3);
      break;
    }
    case 'braids': {
      front += `<path d="${capPath(g, 3, 103, 144, 2)}" fill="${G}"/>`;
      let rows = '';
      for (let i = -3; i <= 3; i++) rows += `M${HX + i * 11},104Q${HX + i * 13},84,${HX + i * 8},68`;
      front += `<path d="${rows}" stroke="${hd}" stroke-width="2" fill="none" opacity=".7"/>`;
      front += `<path d="${rows}" stroke="${hl}" stroke-width=".8" fill="none" opacity=".4" transform="translate(-2 0)"/>`;
      for (const s of [-1, 1]) {
        let b = '';
        for (let i = 0; i < 12; i++) {
          const y = 140 + i * 15, x = HX + s * (tw + 6) + Math.sin(i) * 1.5;
          b += `<ellipse cx="${f(x)}" cy="${y}" rx="6.5" ry="9" fill="${G}" transform="rotate(${(i % 2 ? 20 : -20) * s} ${f(x)} ${y})"/>`;
          b += `<path d="M${f(x - 4)},${y - 3}q4,-3,8,0" stroke="${hl}" stroke-width="1" fill="none" opacity=".45"/>`;
        }
        b += `<circle cx="${HX + s * (tw + 6)}" cy="322" r="4.5" fill="${col.accent}"/>`;
        front += b;
      }
      break;
    }
    case 'perm': {
      // a set of tight, freshly-permed curls: a grandmother's Saturday hairdo
      back += `<ellipse cx="${HX}" cy="104" rx="${tw + 14}" ry="44" fill="${hd}"/>`;
      back += curls(R, HX, 104, tw + 12, 42, 90, 5, 7.5, hc, u);
      front += `<path d="${capPath(g, 10, 106, 138, 8)}" fill="${hd}"/>`;
      front += curls(R, HX, 86, tw + 6, 22, 80, 4.2, 6.6, hc, u);
      front += curls(R, HX, 104, tw - 2, 6, 22, 3.8, 5.6, hc, u);
      for (const sd of [-1, 1]) front += curls(R, HX + sd * (tw + 5), 128, 8, 16, 10, 3.6, 5.2, hc, u);
      front += sheen(`M${HX - 30},80Q${HX - 6},66,${HX + 20},72`, 0.16);
      break;
    }
    case 'topknot': {
      // undercut sides, the rest pulled into a knot on the crown
      front += `<path d="${capPath(g, 2, 106, 150, 1.5)}" fill="${hc}" opacity=".85"/>`;
      front += `<path d="${capPath(g, 2, 106, 150, 1.5)}" fill="url(#${u}stubble)"/>`;
      front += `<path d="M${HX - tw + 8},112C${HX - tw + 4},80,${HX - 20},64,${HX},64C${HX + 20},64,${HX + tw - 4},80,${HX + tw - 8},112C${HX + 20},94,${HX - 20},94,${HX - tw + 8},112Z" fill="${G}"/>`;
      let d = '';
      for (let i = 0; i < 22; i++) {
        const k = i / 21 - 0.5;
        d += `M${f(HX + k * 76)},${f(108 - Math.abs(k) * 6)}Q${f(HX + k * 50)},80,${f(HX + k * 14)},58`;
      }
      front += `<path d="${d}" stroke="${hd}" stroke-width="1" fill="none" opacity=".55"/>`;
      front += `<ellipse cx="${HX + 2}" cy="50" rx="21" ry="17" fill="${G}"/>`;
      front += `<path d="M${HX - 16},46q18,-14,36,2M${HX - 18},54q20,-8,38,0M${HX - 10},40q12,-6,24,0" stroke="${hl}" stroke-width="1.3" fill="none" opacity=".55"/>`;
      front += `<path d="M${HX - 14},62q16,6,32,0" stroke="${shade(hc, -0.6)}" stroke-width="3" fill="none"/>`;
      front += sheen(`M${HX - 8},40Q${HX + 4},34,${HX + 14},40`, 0.3);
      break;
    }
    case 'locs': {
      // shoulder-length locs, each a rounded rope with a highlight
      let b2 = '';
      for (let i = 0; i < 26; i++) {
        const k = i / 25 - 0.5;
        const x0 = HX + k * (tw * 2.2);
        const len = 150 + R() * 70 - Math.abs(k) * 30;
        const x1 = x0 + k * 70 + (R() - 0.5) * 14;
        const pd = `M${f(x0)},${f(96 + Math.abs(k) * 20)}C${f(x0 + k * 40)},150,${f(x1 - k * 10)},${f(len - 40)},${f(x1)},${f(len + 40)}`;
        b2 += `<path d="${pd}" stroke="${hd}" stroke-width="10.5" fill="none" stroke-linecap="round"/>`;
        b2 += `<path d="${pd}" stroke="${hc}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
        b2 += `<path d="${pd}" stroke="${hl}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-dasharray="3 5" opacity=".7" transform="translate(-1.5 0)"/>`;
      }
      back += b2;
      front += `<path d="${capPath(g, 7, 100, 140, 6)}" fill="${G}"/>`;
      let fr = '';
      for (let i = 0; i < 12; i++) {
        const k = i / 11 - 0.5;
        const x0 = HX + k * tw * 1.6;
        const pd = `M${f(x0)},${f(70 + Math.abs(k) * 10)}Q${f(x0 + k * 30)},96,${f(x0 + k * 50)},${f(114 + Math.abs(k) * 30)}`;
        fr += `<path d="${pd}" stroke="${hd}" stroke-width="9.5" fill="none" stroke-linecap="round"/><path d="${pd}" stroke="${hc}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
          `<path d="${pd}" stroke="${hl}" stroke-width="1.4" fill="none" stroke-dasharray="3 4" opacity=".7"/>`;
      }
      front += fr;
      if (t.locWrap) front += `<path d="M${HX - tw - 4},92C${HX - 30},70,${HX + 30},70,${HX + tw + 4},92" stroke="${t.locWrap}" stroke-width="9" fill="none"/>`;
      break;
    }
    case 'shaggy': {
      // sun-bleached, salt-stiff surfer hair: layered and messy
      const bottom = 214;
      let d = `M${HX - tw - 8},96C${HX - tw - 22},130,${HX - tw - 20},170,${HX - tw - 12},${bottom}`;
      for (let i = 0; i <= 10; i++) {
        const x = HX - tw - 12 + (i / 10) * (tw + 12) * 2;
        d += `L${f(x + 4)},${f(bottom - 16 - (i % 2) * 10 + R() * 6)}L${f(x + 9)},${f(bottom + (i % 2 ? 4 : -2))}`;
      }
      d += `C${HX + tw + 20},170,${HX + tw + 22},130,${HX + tw + 8},96Z`;
      back += `<path d="${d}" fill="${G}"/><path d="${d}" fill="url(#${u}hairShade)"/>`;
      front += `<path d="${capPath(g, 11, 104, 146, 8)}" fill="${G}"/>`;
      // the fringe: chunky pointed locks swept to one side
      let locks = '';
      for (let i = 0; i < 9; i++) {
        const x = HX - tw + 2 + i * (tw * 2 - 4) / 8;
        const tipX = x + 16 + R() * 8, tipY = 116 + R() * 16 + (i > 2 && i < 6 ? 6 : 0);
        locks += `<path d="M${f(x - 10)},80Q${f(x + 2)},${f(tipY - 18)},${f(tipX)},${f(tipY)}Q${f(x + 6)},${f(tipY - 26)},${f(x + 12)},80Z" fill="${G}"/>`;
        locks += `<path d="M${f(x - 4)},84Q${f(x + 6)},${f(tipY - 18)},${f(tipX - 3)},${f(tipY - 3)}" stroke="${hl}" stroke-width="1.1" fill="none" opacity=".55"/>`;
      }
      front += locks;
      for (const sd of [-1, 1]) {
        front += `<path d="M${HX + sd * (tw + 6)},100C${HX + sd * (tw + 14)},130,${HX + sd * (tw + 10)},160,${HX + sd * (tw + 2)},${180 + R() * 10}C${HX + sd * (tw - 2)},150,${HX + sd * (tw - 2)},124,${HX + sd * (tw - 8)},108Z" fill="${G}"/>`;
      }
      front += combStrands(R, g, 20, hl, 0.35, 70, 104, 1, 0.9);
      front += sheen(`M${HX - 30},86Q${HX - 8},70,${HX + 22},76`, 0.3);
      break;
    }
    case 'pixie': {
      front += `<path d="${capPath(g, 6, 100, 142, 3)}" fill="${G}"/>`;
      front += combStrands(R, g, 26, hd, 0.5, 72, 102, 1, 0.9);
      // side-swept fringe falling across the forehead
      front += `<path d="M${HX - tw - 2},116C${HX - tw + 6},84,${HX - 10},70,${HX + 30},74C${HX + tw + 6},80,${HX + tw + 4},100,${HX + tw - 2},112C${HX + 30},104,${HX + 10},100,${HX - 6},110C${HX - 20},118,${HX - 34},124,${HX - tw - 2},116Z" fill="${G}"/>`;
      let d = '';
      for (let i = 0; i < 14; i++) { const k = i / 13; d += `M${f(HX + tw - 6 - k * 70)},${f(80 + k * 6)}Q${f(HX + 10 - k * 40)},${f(96 + k * 8)},${f(HX - tw + 2 + k * 20)},${f(114 + R() * 4)}`; }
      front += `<path d="${d}" stroke="${hd}" stroke-width=".9" fill="none" opacity=".5"/>`;
      for (const sd of [-1, 1]) front += `<path d="M${HX + sd * (tw + 2)},120L${HX + sd * (tw + 4)},150L${HX + sd * (tw - 3)},146Z" fill="${G}"/>`;
      front += sheen(`M${HX - 24},88Q${HX},74,${HX + 24},80`, 0.35);
      break;
    }
    case 'sidepart': {
      const px = HX - 22;
      front += `<path d="${capPath(g, 6, 102, 146, 4)}" fill="${G}"/>`;
      front += `<path d="M${px},70C${px + 30},66,${HX + tw + 8},74,${HX + tw + 4},104C${HX + 20},92,${HX - 10},96,${px - 4},104Z" fill="${G}"/>`;
      let d = '';
      for (let i = 0; i < 20; i++) { const k = i / 19; d += `M${f(px + 2 + k * 4)},${f(72 + k * 28)}C${f(px + 30)},${f(68 + k * 20)},${f(HX + tw - 6)},${f(78 + k * 16)},${f(HX + tw + 2 - k * 6)},${f(100 + k * 30)}`; }
      front += `<path d="${d}" stroke="${hd}" stroke-width=".9" fill="none" opacity=".5"/>`;
      front += `<path d="M${px},70L${px - 4},102" stroke="${shade(col.skin, -0.1)}" stroke-width="1.6" opacity=".7"/>`;
      front += combStrands(R, g, 14, hd, 0.45, 72, 104, 0.5, 0.9);
      front += sheen(`M${px + 10},76C${HX + 6},70,${HX + 30},74,${HX + 40},86`, 0.38);
      break;
    }
    case 'hijab': {
      const hj = t.hijabColor || '#2f5d8a', hjd = shade(hj, -0.35), hjl = shade(hj, 0.25);
      // drape over the shoulders behind the head
      back += `<path d="M${HX - tw - 22},110C${HX - tw - 40},180,${HX - 92},236,${HX - 110},290L${HX + 110},290C${HX + 92},236,${HX + tw + 40},180,${HX + tw + 22},110Z" fill="${hjd}"/>`;
      // the wrap framing the face
      const outer = `M${HX},50C${HX + tw + 34},50,${HX + tw + 28},150,${HX + tw + 16},196C${HX + tw + 8},226,${HX + 30},246,${HX},250C${HX - 30},246,${HX - tw - 8},226,${HX - tw - 16},196C${HX - tw - 28},150,${HX - tw - 34},50,${HX},50Z`;
      const inner = `M${HX},96C${HX + tw - 2},96,${HX + g.cw + 2},130,${HX + g.cw + 1},160C${HX + g.cw},186,${HX + g.jw + 6},${g.jawY + 4},${HX + g.chw + 10},${g.chinY + 4}Q${HX},${g.chinY + 12},${HX - g.chw - 10},${g.chinY + 4}C${HX - g.jw - 6},${g.jawY + 4},${HX - g.cw},186,${HX - g.cw - 1},160C${HX - g.cw - 2},130,${HX - tw + 2},96,${HX},96Z`;
      front += `<path d="${outer}${inner}" fill-rule="evenodd" fill="${hj}"/>`;
      front += `<path d="${outer}${inner}" fill-rule="evenodd" fill="url(#${u}clothShade)"/>`;
      front += `<path d="${inner}" fill="none" stroke="${hjd}" stroke-width="2.5" opacity=".7"/>`;
      // folds
      front += `<path d="M${HX - tw - 14},120Q${HX - tw - 10},170,${HX - tw},210M${HX + tw + 14},120Q${HX + tw + 10},170,${HX + tw},210M${HX - 20},${g.chinY + 14}Q${HX},${g.chinY + 22},${HX + 24},${g.chinY + 12}M${HX - 30},60Q${HX},52,${HX + 34},62" stroke="${hjd}" stroke-width="2" fill="none" opacity=".55"/>`;
      front += `<path d="M${HX - 30},62Q${HX - 4},54,${HX + 26},62" stroke="${hjl}" stroke-width="4" fill="none" opacity=".45" stroke-linecap="round"/>`;
      // drape falling over the chest
      front += `<path d="M${HX - 60},226C${HX - 40},250,${HX + 40},250,${HX + 64},222L${HX + 74},282C${HX + 30},300,${HX - 30},300,${HX - 74},282Z" fill="${hj}"/><path d="M${HX - 60},226C${HX - 40},250,${HX + 40},250,${HX + 64},222L${HX + 74},282C${HX + 30},300,${HX - 30},300,${HX - 74},282Z" fill="url(#${u}clothShade)"/>`;
      front += `<path d="M${HX - 50},250Q${HX},266,${HX + 52},248M${HX - 60},268Q${HX},284,${HX + 62},266" stroke="${hjd}" stroke-width="1.6" fill="none" opacity=".5"/>`;
      front += `<circle cx="${HX + tw + 4}" cy="170" r="3.2" fill="url(#${u}gold)"/>`;
      break;
    }
    default:
  }
  return { back, front };
}

// ---- hats --------------------------------------------------------------------

export function buildHat(t, g, col, u) {
  const R = rng(t.seed * 17 + 2);
  const hc = col.hat, hd = shade(hc, -0.35), hl = shade(hc, 0.3);
  const band = col.hatBand;
  const tw = g.tw;
  const shadow = (y, rx, op = 0.3) => `<ellipse cx="${HX}" cy="${y}" rx="${rx}" ry="12" fill="#1a0a04" opacity="${op}"/>`;
  switch (t.hat) {
    case 'fedora':
    case 'panama':
    case 'wide': {
      const wide = t.hat === 'wide';
      const bw = wide ? 112 : t.hat === 'panama' ? 86 : 80;
      const by = wide ? 92 : 94;
      let s = shadow(by + 14, tw + 6, 0.32);
      // back of brim
      s += `<path d="M${HX - bw},${by + 2}C${HX - bw + 10},${by - 22},${HX + bw - 10},${by - 22},${HX + bw},${by + 2}Z" fill="${hd}"/>`;
      // crown with pinch
      s += `<path d="M${HX - 50},${by}C${HX - 54},${by - 30},${HX - 46},${by - 52},${HX - 24},${by - 54}C${HX - 10},${by - 46},${HX + 10},${by - 46},${HX + 24},${by - 54}C${HX + 46},${by - 52},${HX + 54},${by - 30},${HX + 50},${by}Z" fill="url(#${u}hatG)"/>`;
      s += `<path d="M${HX - 16},${by - 48}C${HX - 6},${by - 38},${HX + 6},${by - 38},${HX + 16},${by - 48}" stroke="${hd}" stroke-width="1.6" fill="none" opacity=".35"/>`;
      s += `<path d="M${HX - 30},${by - 50}C${HX - 40},${by - 36},${HX - 42},${by - 18},${HX - 38},${by - 4}" stroke="${hl}" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round"/>`;
      if (t.hat === 'panama') {
        let w = '';
        for (let i = 0; i < 9; i++) w += `M${HX - 50},${by - 4 - i * 5.5}L${HX + 50},${by - 4 - i * 5.5}`;
        s += `<path d="${w}" stroke="${hd}" stroke-width=".6" opacity=".35" clip-path="url(#${u}crownClip)"/>`;
        s += `<clipPath id="${u}crownClip"><path d="M${HX - 50},${by}C${HX - 54},${by - 30},${HX - 46},${by - 52},${HX - 24},${by - 54}C${HX - 10},${by - 46},${HX + 10},${by - 46},${HX + 24},${by - 54}C${HX + 46},${by - 52},${HX + 54},${by - 30},${HX + 50},${by}Z"/></clipPath>`;
      }
      // band
      s += `<path d="M${HX - 51},${by - 14}C${HX - 20},${by - 10},${HX + 20},${by - 10},${HX + 51},${by - 14}L${HX + 50},${by - 1}C${HX + 20},${by + 3},${HX - 20},${by + 3},${HX - 50},${by - 1}Z" fill="${band}"/>`;
      s += `<path d="M${HX - 51},${by - 12}C${HX - 20},${by - 8},${HX + 20},${by - 8},${HX + 51},${by - 12}" stroke="#fff" stroke-width="1" opacity=".2" fill="none"/>`;
      if (t.hatFeather) s += `<path d="M${HX + 36},${by - 8}C${HX + 50},${by - 30},${HX + 62},${by - 46},${HX + 58},${by - 60}C${HX + 50},${by - 44},${HX + 44},${by - 26},${HX + 36},${by - 8}Z" fill="${t.hatFeather}"/><path d="M${HX + 37},${by - 9}Q${HX + 52},${by - 34},${HX + 57},${by - 58}" stroke="#fff" stroke-width=".7" opacity=".5" fill="none"/>`;
      // front brim
      s += `<path d="M${HX - bw},${by + 2}C${HX - bw + 8},${by + 16},${HX - 40},${by + 20},${HX},${by + 18}C${HX + 40},${by + 20},${HX + bw - 8},${by + 16},${HX + bw},${by + 2}C${HX + bw - 20},${by - 6},${HX - bw + 20},${by - 6},${HX - bw},${by + 2}Z" fill="url(#${u}hatG)"/>`;
      s += `<path d="M${HX - bw + 2},${by + 3}C${HX - bw + 10},${by + 15},${HX - 40},${by + 19},${HX},${by + 17}C${HX + 40},${by + 19},${HX + bw - 10},${by + 15},${HX + bw - 2},${by + 3}" stroke="${hd}" stroke-width="1.6" fill="none" opacity=".6"/>`;
      return s;
    }
    case 'flatcap': {
      let s = shadow(108, tw, 0.25);
      s += `<path d="M${HX - tw - 6},108C${HX - tw - 10},76,${HX - 30},58,${HX + 6},58C${HX + 46},58,${HX + tw + 14},78,${HX + tw + 8},106C${HX + 30},96,${HX - 30},98,${HX - tw - 6},108Z" fill="url(#${u}hatG)"/>`;
      s += `<path d="M${HX - tw - 6},108C${HX - 30},98,${HX + 30},96,${HX + tw + 8},106C${HX + 40},122,${HX - 40},124,${HX - tw - 6},108Z" fill="${hd}"/>`;
      s += `<path d="M${HX - tw},96C${HX - 20},84,${HX + 30},84,${HX + tw + 4},94" stroke="${hd}" stroke-width="1.5" fill="none" opacity=".7"/>`;
      s += `<circle cx="${HX + 6}" cy="60" r="3.5" fill="${hd}"/>`;
      s += `<path d="${checkLines(HX - tw, 60, tw * 2 + 10, 48, 7)}" stroke="${hl}" stroke-width=".7" opacity=".3" clip-path="url(#${u}capClip)"/>`;
      s += `<clipPath id="${u}capClip"><path d="M${HX - tw - 6},108C${HX - tw - 10},76,${HX - 30},58,${HX + 6},58C${HX + 46},58,${HX + tw + 14},78,${HX + tw + 8},106C${HX + 30},96,${HX - 30},98,${HX - tw - 6},108Z"/></clipPath>`;
      return s;
    }
    case 'beret':
      return shadow(104, tw - 4, 0.2) +
        `<path d="M${HX - tw - 4},104C${HX - tw - 20},70,${HX - 10},54,${HX + 30},58C${HX + 70},62,${HX + tw + 22},84,${HX + tw + 2},102C${HX + 20},92,${HX - 30},94,${HX - tw - 4},104Z" fill="url(#${u}hatG)"/>` +
        `<path d="M${HX - tw - 4},104C${HX - 30},94,${HX + 20},92,${HX + tw + 2},102" stroke="${hd}" stroke-width="3" fill="none"/>` +
        `<path d="M${HX + 12},58l2,-7" stroke="${hd}" stroke-width="2.4" stroke-linecap="round"/>`;
    case 'captain':
      return shadow(106, tw, 0.28) +
        `<path d="M${HX - tw - 2},98C${HX - tw - 12},70,${HX - 40},58,${HX},58C${HX + 40},58,${HX + tw + 12},70,${HX + tw + 2},98Z" fill="#f6f3ea"/>` +
        `<path d="M${HX - tw - 2},98C${HX - tw - 12},70,${HX - 40},58,${HX},58C${HX + 40},58,${HX + tw + 12},70,${HX + tw + 2},98Z" fill="url(#${u}clothShade)"/>` +
        `<rect x="${HX - tw}" y="88" width="${tw * 2}" height="14" rx="3" fill="#1d2433"/>` +
        `<path d="M${HX - tw},101C${HX - 30},120,${HX + 30},120,${HX + tw},101Z" fill="#11151f"/>` +
        `<path d="M${HX - tw + 6},104C${HX - 30},116,${HX + 30},116,${HX + tw - 6},104" stroke="#fff" stroke-width="1" opacity=".25" fill="none"/>` +
        `<path d="M${HX - tw},90H${HX + tw}" stroke="${shade('#d4a73a', 0.1)}" stroke-width="1.6"/>` +
        `<g transform="translate(${HX} 80)"><ellipse rx="9" ry="7" fill="#1d2433"/><path d="M0,-5v10M-4,-2h8M-5,2q5,5,10,0" stroke="url(#${u}gold)" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`;
    case 'bandana': {
      let s = `<path d="M${HX - tw - 4},112C${HX - tw - 8},76,${HX - 30},62,${HX},62C${HX + 30},62,${HX + tw + 8},76,${HX + tw + 4},112C${HX + 20},102,${HX - 20},102,${HX - tw - 4},112Z" fill="url(#${u}hatG)"/>`;
      s += `<path d="M${HX - tw - 4},112C${HX - tw - 8},76,${HX - 30},62,${HX},62C${HX + 30},62,${HX + tw + 8},76,${HX + tw + 4},112C${HX + 20},102,${HX - 20},102,${HX - tw - 4},112Z" fill="url(#${u}dotsHat)" opacity=".9"/>`;
      s += `<path d="M${HX + tw},96l18,8l-6,18l-10,-12Z M${HX + tw},98l20,-6l4,14Z" fill="${hd}"/>`;
      s += `<circle cx="${HX + tw + 2}" cy="99" r="6" fill="${hc}"/>`;
      return s;
    }
    case 'chef': {
      let s = shadow(104, tw - 4, 0.18);
      s += `<path d="M${HX - tw + 2},104L${HX - tw + 4},66C${HX - tw - 18},60,${HX - tw - 10},20,${HX - 20},26C${HX - 16},4,${HX + 18},4,${HX + 22},24C${HX + tw + 10},18,${HX + tw + 16},60,${HX + tw - 4},66L${HX + tw - 2},104Z" fill="#fbfaf6"/>`;
      s += `<path d="M${HX - tw + 2},104L${HX - tw + 4},66C${HX - tw - 18},60,${HX - tw - 10},20,${HX - 20},26C${HX - 16},4,${HX + 18},4,${HX + 22},24C${HX + tw + 10},18,${HX + tw + 16},60,${HX + tw - 4},66L${HX + tw - 2},104Z" fill="url(#${u}clothShade)"/>`;
      s += `<path d="M${HX - 24},30q4,20,2,36M${HX + 4},20q2,24,0,46M${HX + 26},28q-2,20,0,38" stroke="#c9c3b8" stroke-width="1.4" fill="none"/>`;
      s += `<rect x="${HX - tw + 2}" y="84" width="${tw * 2 - 4}" height="20" fill="#f1eee6"/><path d="M${HX - tw + 2},86H${HX + tw - 2}" stroke="#d6d0c4" stroke-width="1"/>`;
      return s;
    }
    case 'tophat': {
      // a stage magician's silk top hat with a satin band and a sheen
      let s = shadow(100, tw + 4, 0.35);
      s += `<path d="M${HX - 74},96C${HX - 70},84,${HX + 70},84,${HX + 74},96C${HX + 60},104,${HX - 60},104,${HX - 74},96Z" fill="${hd}"/>`;
      const crown = `M${HX - 46},92L${HX - 50},6C${HX - 30},-2,${HX + 30},-2,${HX + 50},6L${HX + 46},92Z`;
      s += `<path d="${crown}" fill="url(#${u}hatG)"/>`;
      s += `<path d="M${HX - 36},10L${HX - 34},86" stroke="#fff" stroke-width="7" opacity=".14" stroke-linecap="round"/>`;
      s += `<path d="M${HX + 30},12L${HX + 28},86" stroke="#000" stroke-width="9" opacity=".18" stroke-linecap="round"/>`;
      s += `<ellipse cx="${HX}" cy="5" rx="50" ry="7" fill="${shade(hc, -0.2)}"/><ellipse cx="${HX - 6}" cy="4" rx="30" ry="3" fill="#fff" opacity=".12"/>`;
      s += `<path d="M${HX - 48},62L${HX + 48},62L${HX + 47},86L${HX - 47},86Z" fill="${band}"/>`;
      s += `<path d="M${HX - 48},64H${HX + 48}" stroke="#fff" stroke-width="1.2" opacity=".3"/>`;
      if (t.hatCard) s += `<g transform="translate(${HX + 30} 58) rotate(14)"><rect x="-9" y="-13" width="18" height="26" rx="2.5" fill="#fffdf6" stroke="#999" stroke-width=".6"/><text x="0" y="5" font-size="13" text-anchor="middle" fill="#c8102e" font-family="Georgia,serif">♥</text><text x="-6" y="-5" font-size="6" fill="#c8102e" font-family="Georgia,serif">A</text></g>`;
      s += `<path d="M${HX - 78},96C${HX - 74},110,${HX + 74},110,${HX + 78},96C${HX + 66},90,${HX - 66},90,${HX - 78},96Z" fill="url(#${u}hatG)"/>`;
      s += `<path d="M${HX - 74},98C${HX - 60},106,${HX + 60},106,${HX + 74},98" stroke="#fff" stroke-width="1.2" opacity=".25" fill="none"/>`;
      return s;
    }
    case 'visor': {
      // dealer's eyeshade (translucent) or a sports visor (opaque)
      const clear = t.visorClear;
      let s = `<path d="M${HX - tw - 4},106C${HX - 30},96,${HX + 30},96,${HX + tw + 4},106L${HX + tw + 3},116C${HX + 30},106,${HX - 30},106,${HX - tw - 3},116Z" fill="${clear ? '#1d1d1d' : hc}"/>`;
      s += `<path d="M${HX - tw - 2},112C${HX - 40},104,${HX + 40},104,${HX + tw + 2},112L${HX + tw + 26},132C${HX + 40},140,${HX - 40},140,${HX - tw - 26},132Z" fill="${hc}" opacity="${clear ? 0.62 : 1}"/>`;
      s += `<path d="M${HX - tw - 26},132C${HX - 40},140,${HX + 40},140,${HX + tw + 26},132" stroke="${hd}" stroke-width="2" fill="none"/>`;
      s += `<path d="M${HX - 40},118C${HX - 10},114,${HX + 20},114,${HX + 44},120" stroke="#fff" stroke-width="2.4" opacity="${clear ? 0.35 : 0.2}" fill="none" stroke-linecap="round"/>`;
      if (clear) s += `<path d="M${HX - tw - 24},131C${HX - 40},138,${HX + 40},138,${HX + tw + 24},131L${HX + tw},120C${HX + 40},126,${HX - 40},126,${HX - tw},120Z" fill="#000" opacity=".12"/>`;
      if (t.visorLogo) s += `<text x="${HX}" y="128" font-size="9" font-weight="800" text-anchor="middle" fill="#fff" opacity=".85" font-family="system-ui,sans-serif">${t.visorLogo}</text>`;
      return s;
    }
    case 'sunhat': {
      // floppy straw sun hat with a ribbon
      let s = shadow(104, tw + 14, 0.3);
      const brim = `M${HX - 126},104C${HX - 120},78,${HX - 60},74,${HX},74C${HX + 60},74,${HX + 120},78,${HX + 126},104C${HX + 112},126,${HX + 60},120,${HX},118C${HX - 60},120,${HX - 112},126,${HX - 126},104Z`;
      s += `<path d="${brim}" fill="url(#${u}hatG)"/>`;
      s += `<clipPath id="${u}brimClip"><path d="${brim}"/></clipPath>`;
      let w = '';
      for (let i = 0; i < 14; i++) w += `M${HX - 130},${78 + i * 3.4}Q${HX},${70 + i * 3.6},${HX + 130},${78 + i * 3.4}`;
      for (let a = -12; a <= 12; a++) w += `M${HX + a * 4},96L${HX + a * 11},${a % 2 ? 126 : 72}`;
      s += `<path d="${w}" stroke="${hd}" stroke-width=".6" opacity=".35" fill="none" clip-path="url(#${u}brimClip)"/>`;
      s += `<path d="M${HX - 48},96C${HX - 50},64,${HX - 30},44,${HX},44C${HX + 30},44,${HX + 50},64,${HX + 48},96Z" fill="url(#${u}hatG)"/>`;
      s += `<path d="M${HX - 49},84C${HX - 20},90,${HX + 20},90,${HX + 49},84L${HX + 48},96C${HX + 20},100,${HX - 20},100,${HX - 48},96Z" fill="${band}"/>`;
      s += `<path d="M${HX + 40},92q20,4,26,22l-10,-2l-4,10q-6,-16,-16,-24Z" fill="${band}"/>`;
      s += `<path d="M${HX - 30},56Q${HX - 6},46,${HX + 20},52" stroke="#fff" stroke-width="3" opacity=".25" fill="none" stroke-linecap="round"/>`;
      if (t.hatFlower) s += `<g transform="translate(${HX - 40} 90)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-6" rx="5" ry="7" transform="rotate(${a})" fill="${t.hatFlower}"/>`).join('')}<circle r="3" fill="#ffd34a"/></g>`;
      return s;
    }
    case 'beanie': {
      let s = shadow(108, tw, 0.22);
      const cap = `M${HX - tw - 6},112C${HX - tw - 10},70,${HX - 30},48,${HX},48C${HX + 30},48,${HX + tw + 10},70,${HX + tw + 6},112Z`;
      s += `<path d="${cap}" fill="url(#${u}hatG)"/>`;
      let rib = '';
      for (let i = -9; i <= 9; i++) rib += `M${HX + i * 5.6},${100 - Math.abs(i) * 0.3}Q${HX + i * 4.6},70,${HX + i * 2.4},52`;
      s += `<path d="${rib}" stroke="${hd}" stroke-width="1.3" fill="none" opacity=".45"/>`;
      s += `<path d="M${HX - tw - 8},96C${HX - 30},88,${HX + 30},88,${HX + tw + 8},96L${HX + tw + 7},116C${HX + 30},108,${HX - 30},108,${HX - tw - 7},116Z" fill="${shade(hc, -0.12)}"/>`;
      let cuff = '';
      for (let i = -11; i <= 11; i++) cuff += `M${HX + i * 4.8},${94 + Math.abs(i) * 0.15}V${112 + Math.abs(i) * 0.15}`;
      s += `<path d="${cuff}" stroke="${hd}" stroke-width="1.2" opacity=".5"/>`;
      s += `<path d="M${HX - 30},62Q${HX - 10},52,${HX + 14},56" stroke="#fff" stroke-width="3" opacity=".15" fill="none" stroke-linecap="round"/>`;
      return s;
    }
    case 'headphones': {
      const c = hc;
      let s = `<path d="M${HX - tw - 12},146C${HX - tw - 20},70,${HX + tw + 20},70,${HX + tw + 12},146" stroke="${hd}" stroke-width="11" fill="none" stroke-linecap="round"/>`;
      s += `<path d="M${HX - tw - 12},146C${HX - tw - 20},70,${HX + tw + 20},70,${HX + tw + 12},146" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
      s += `<path d="M${HX - 30},70Q${HX},60,${HX + 30},70" stroke="#fff" stroke-width="2" opacity=".35" fill="none"/>`;
      for (const sd of [-1, 1]) {
        s += `<rect x="${HX + sd * (tw + 14) - 12}" y="138" width="24" height="38" rx="11" fill="${hd}"/>`;
        s += `<rect x="${HX + sd * (tw + 14) - 10}" y="140" width="20" height="34" rx="9" fill="url(#${u}hatG)"/>`;
        s += `<circle cx="${HX + sd * (tw + 14)}" cy="157" r="5" fill="${t.accent || '#fff'}" opacity=".85"/>`;
      }
      return s;
    }
    case 'cap': {
      let s = shadow(108, tw, 0.28);
      const crown = `M${HX - tw - 6},110C${HX - tw - 8},70,${HX - 30},52,${HX},52C${HX + 30},52,${HX + tw + 8},70,${HX + tw + 6},110Z`;
      s += `<path d="${crown}" fill="url(#${u}hatG)"/>`;
      s += `<path d="M${HX},52V108M${HX - 30},58Q${HX - 36},84,${HX - 36},108M${HX + 30},58Q${HX + 36},84,${HX + 36},108" stroke="${hd}" stroke-width="1.2" fill="none" opacity=".5"/>`;
      s += `<circle cx="${HX}" cy="53" r="4" fill="${hd}"/>`;
      s += `<path d="M${HX - tw - 4},106C${HX - 20},98,${HX + 20},98,${HX + tw + 4},106C${HX + 40},128,${HX - 40},128,${HX - tw - 4},106Z" fill="${hd}"/>`;
      if (t.visorLogo) s += `<text x="${HX}" y="88" font-size="16" font-weight="900" text-anchor="middle" fill="${t.accent || '#fff'}" font-family="system-ui,sans-serif">${t.visorLogo}</text>`;
      return s;
    }
    default:
      return '';
  }
  // (unreachable)
}

function checkLines(x, y, w, h, step) {
  let d = '';
  for (let i = 0; i <= w; i += step) d += `M${x + i},${y}v${h}`;
  for (let j = 0; j <= h; j += step) d += `M${x},${y + j}h${w}`;
  return d;
}

// ---- eyewear -----------------------------------------------------------------

export function buildEyewear(t, g, col, u) {
  const L = HX - g.spacing, Rr = HX + g.spacing, y = 151;
  const frame = col.frame;
  switch (t.eyewear) {
    case 'glasses':
      return `<g fill="none" stroke="${frame}" stroke-width="2.2">` +
        `<rect x="${L - 15}" y="${y - 11}" width="30" height="22" rx="9" fill="#bfe3ff" fill-opacity=".12"/>` +
        `<rect x="${Rr - 15}" y="${y - 11}" width="30" height="22" rx="9" fill="#bfe3ff" fill-opacity=".12"/>` +
        `<path d="M${L + 15},${y - 3}Q${HX},${y - 8},${Rr - 15},${y - 3}M${L - 15},${y - 4}L${HX - g.cw + 1},${y - 6}M${Rr + 15},${y - 4}L${HX + g.cw - 1},${y - 6}"/></g>` +
        `<path d="M${L - 9},${y - 6}l7,-3M${Rr - 9},${y - 6}l7,-3" stroke="#fff" stroke-width="2" opacity=".5" stroke-linecap="round"/>`;
    case 'reading':
      return `<g fill="none" stroke="${frame}" stroke-width="1.8">` +
        `<path d="M${L - 14},${y + 2}h28q0,12,-14,12q-14,0,-14,-12Z" fill="#dff1ff" fill-opacity=".18"/>` +
        `<path d="M${Rr - 14},${y + 2}h28q0,12,-14,12q-14,0,-14,-12Z" fill="#dff1ff" fill-opacity=".18"/>` +
        `<path d="M${L + 14},${y + 3}Q${HX},${y - 1},${Rr - 14},${y + 3}M${L - 14},${y + 2}L${HX - g.cw + 1},${y - 5}M${Rr + 14},${y + 2}L${HX + g.cw - 1},${y - 5}"/></g>`;
    case 'sunglasses':
    case 'aviators': {
      const av = t.eyewear === 'aviators';
      const lens = (cx) => av
        ? `M${cx - 16},${y - 9}Q${cx},${y - 13},${cx + 16},${y - 9}Q${cx + 17},${y + 6},${cx + 6},${y + 12}Q${cx - 4},${y + 15},${cx - 12},${y + 8}Q${cx - 18},${y + 2},${cx - 16},${y - 9}Z`
        : `M${cx - 17},${y - 10}H${cx + 17}Q${cx + 18},${y + 6},${cx + 8},${y + 11}Q${cx},${y + 13},${cx - 8},${y + 11}Q${cx - 18},${y + 6},${cx - 17},${y - 10}Z`;
      const lc = (cx) => cx < HX ? L : Rr;
      return `<g data-p="shades">` +
        `<path d="${lens(L)}" fill="url(#${u}lens)" stroke="${av ? `url(#${u}gold)` : frame}" stroke-width="${av ? 1.6 : 3}"/>` +
        `<path d="${lens(Rr)}" fill="url(#${u}lens)" stroke="${av ? `url(#${u}gold)` : frame}" stroke-width="${av ? 1.6 : 3}"/>` +
        `<path d="M${L + 16},${y - 7}Q${HX},${y - 12},${Rr - 16},${y - 7}${av ? `M${L + 14},${y - 10}Q${HX},${y - 15},${Rr - 14},${y - 10}` : ''}M${L - 16},${y - 8}L${HX - g.cw + 1},${y - 8}M${Rr + 16},${y - 8}L${HX + g.cw - 1},${y - 8}" stroke="${av ? `url(#${u}gold)` : frame}" stroke-width="2" fill="none"/>` +
        `<path d="M${lc(L) - 10},${y - 5}l10,-3M${lc(L) - 8},${y + 2}l14,-6M${Rr - 10},${y - 5}l10,-3M${Rr - 8},${y + 2}l14,-6" stroke="#fff" stroke-width="1.6" opacity=".35" stroke-linecap="round"/>` +
        `</g>`;
    }
    case 'round':
      return `<g fill="none" stroke="${frame}" stroke-width="2">` +
        `<circle cx="${L}" cy="${y}" r="14" fill="#cfe8ff" fill-opacity=".14"/><circle cx="${Rr}" cy="${y}" r="14" fill="#cfe8ff" fill-opacity=".14"/>` +
        `<path d="M${L + 14},${y - 2}Q${HX},${y - 8},${Rr - 14},${y - 2}M${L - 14},${y - 3}L${HX - g.cw + 1},${y - 6}M${Rr + 14},${y - 3}L${HX + g.cw - 1},${y - 6}"/></g>` +
        `<path d="M${L - 8},${y - 6}a9,9 0 0 1 7,-5M${Rr - 8},${y - 6}a9,9 0 0 1 7,-5" stroke="#fff" stroke-width="1.8" opacity=".55" fill="none" stroke-linecap="round"/>` +
        (t.glassChain ? `<path d="M${HX - g.cw + 1},${y - 5}C${HX - g.cw - 6},200,${HX - g.cw + 4},250,${HX - 30},262M${HX + g.cw - 1},${y - 5}C${HX + g.cw + 6},200,${HX + g.cw - 4},250,${HX + 30},262" stroke="url(#${u}gold)" stroke-width="1.2" fill="none" stroke-dasharray="1.5 1.5"/>` : '');
    case 'cateye': {
      const lens = (cx, s) => `M${cx - s * 15},${y - 6}Q${cx - s * 4},${y - 12},${cx + s * 16},${y - 13}L${cx + s * 21},${y - 17}Q${cx + s * 19},${y + 4},${cx + s * 8},${y + 10}Q${cx - s * 6},${y + 13},${cx - s * 14},${y + 4}Z`;
      return `<g stroke="${frame}" stroke-width="2.6" stroke-linejoin="round">` +
        `<path d="${lens(L, -1)}" fill="#f6dcff" fill-opacity=".14"/><path d="${lens(Rr, 1)}" fill="#f6dcff" fill-opacity=".14"/>` +
        `<path d="M${L + 15},${y - 5}Q${HX},${y - 10},${Rr - 15},${y - 5}M${L - 20},${y - 14}L${HX - g.cw + 1},${y - 8}M${Rr + 20},${y - 14}L${HX + g.cw - 1},${y - 8}" fill="none"/></g>` +
        `<circle cx="${L - 19}" cy="${y - 15}" r="1.6" fill="#fff"/><circle cx="${Rr + 19}" cy="${y - 15}" r="1.6" fill="#fff"/>` +
        `<path d="M${L - 8},${y - 5}l7,-3M${Rr - 8},${y - 5}l7,-3" stroke="#fff" stroke-width="1.8" opacity=".5" stroke-linecap="round"/>`;
    }
    case 'onhead': {
      // sunglasses pushed up onto the hair
      const yy = 96;
      const lens = (cx) => `M${cx - 17},${yy - 8}H${cx + 17}Q${cx + 18},${yy + 5},${cx + 8},${yy + 9}Q${cx},${yy + 11},${cx - 8},${yy + 9}Q${cx - 18},${yy + 5},${cx - 17},${yy - 8}Z`;
      return `<g transform="translate(0 0)"><path d="${lens(L)}" fill="url(#${u}lens)" stroke="${frame}" stroke-width="2.4"/><path d="${lens(Rr)}" fill="url(#${u}lens)" stroke="${frame}" stroke-width="2.4"/>` +
        `<path d="M${L + 17},${yy - 6}Q${HX},${yy - 10},${Rr - 17},${yy - 6}" stroke="${frame}" stroke-width="2.4" fill="none"/>` +
        `<path d="M${L - 10},${yy - 3}l10,-3M${Rr - 10},${yy - 3}l10,-3" stroke="#fff" stroke-width="1.6" opacity=".4" stroke-linecap="round"/></g>`;
    }
    default:
      return '';
  }
}

