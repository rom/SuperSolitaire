// Super Solitaire characters. Assembles a complete character SVG from traits: colour resolution,
// gradient/pattern definitions and the layer hierarchy the rig animates.

import { f, rng, shade, mix, luma } from './util.js';
import { HX, faceGeom, buildFace } from './face.js';
import { buildHair, buildHat, buildEyewear } from './hair.js';
import {
  bodyGeom, neckMarkup, buildOutfit, upperArm, foreArm, wristWear, buildHands,
  neckWear, hairFlower, tableProp,
} from './body.js';
import { bossLayers } from './bosses.js';
import { tableCards, cardMarkup } from './body.js';

export const VIEW_HALF = [0, 0, 400, 500];
/** Heads are drawn in face space and enlarged a little for a stylised look. */
export const HEAD_FIX = { x: 200, y: 238, s: 1.16, py: 222 };
const HEAD_T = `translate(${HEAD_FIX.x} ${HEAD_FIX.y}) scale(${HEAD_FIX.s}) translate(-200 -${HEAD_FIX.py})`;
export const VIEW_PORTRAIT = [78, 36, 244, 244];

/** Resolve every colour a character needs from its traits. */
export function resolveColours(t) {
  const skin = t.skin;
  const grey = t.age > 0.75 ? 0.75 : t.age > 0.55 ? 0.4 : 0;
  const hair = grey ? mix(t.hairColor, '#d9d6d0', grey) : t.hairColor;
  const lips = t.lips || mix(skin, '#a8423f', luma(skin) > 0.5 ? 0.38 : 0.22);
  return {
    skin, skinL: shade(skin, 0.16), skinD: shade(skin, -0.32), skinLine: shade(skin, -0.42),
    palm: mix(skin, '#f3c6b4', luma(skin) > 0.5 ? 0.25 : 0.4), nail: mix(skin, '#ffe6e0', 0.5),
    lid: shade(skin, -0.05), lash: '#1c110b', pupil: '#0a0604', nostril: shade(skin, -0.6),
    lip: lips, mouthLine: shade(lips, -0.55), tongue: '#c45a5a',
    eye: t.eyeColor, hair, beard: hair, brow: t.hair === 'bald' && !t.browColor ? shade(hair, -0.1) : (t.browColor || shade(hair, -0.12)),
    hat: t.hatColor || '#3a2a1e', hatBand: t.hatBand || '#1a1010',
    cloth: t.outfitColor, cloth2: t.outfitColor2 || '#f4f0e6', button: t.buttonColor || shade(t.outfitColor, 0.45),
    tie: t.tieColor || '#9a1c22', accent: t.accent || '#e0463a', flower: t.flowerColor || '#e8344a',
    print: t.print, printInk: t.printInk || '#1d2a3a', frame: t.frameColor || '#1c1410', drink: t.drink || '#c8f08a',
    fanA: t.fanA || '#c8243a', fanB: t.fanB || '#f2d6a0', gem: t.gem, undershirt: t.undershirt,
    pocketSquare: t.pocketSquare, eyeshadow: t.eyeshadow, watchBand: t.watchBand,
    nailPolish: t.nails,
  };
}

const stop = (o, c, op = 1) => `<stop offset="${o}" stop-color="${c}"${op !== 1 ? ` stop-opacity="${op}"` : ''}/>`;
const lin = (id, x2, y2, stops, extra = '') => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"${extra}>${stops}</linearGradient>`;
const rad = (id, cx, cy, r, stops, extra = '') => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${extra}>${stops}</radialGradient>`;

function patternDef(t, col, u) {
  const bg = col.cloth, ink = t.patternColor || shade(bg, -0.35);
  const R = rng(t.seed + 77);
  let body = '', w = 20, h = 20;
  switch (t.pattern) {
    case 'stripes':
      w = 400; h = 16;
      body = `<rect width="${w}" height="${h}" fill="${bg}"/><rect y="0" width="${w}" height="7" fill="${ink}"/>`;
      break;
    case 'pinstripe':
      w = 10; h = 400;
      body = `<rect width="${w}" height="${h}" fill="${bg}"/><rect x="0" width="1" height="${h}" fill="${ink}" opacity=".6"/>`;
      break;
    case 'dots':
      w = 18; h = 18;
      body = `<rect width="${w}" height="${h}" fill="${bg}"/><circle cx="4.5" cy="4.5" r="3" fill="${ink}"/><circle cx="13.5" cy="13.5" r="3" fill="${ink}"/>`;
      break;
    case 'check':
      w = 24; h = 24;
      body = `<rect width="${w}" height="${h}" fill="${bg}"/><rect width="12" height="24" fill="${ink}" opacity=".35"/><rect width="24" height="12" fill="${ink}" opacity=".35"/>`;
      break;
    case 'floral': {
      w = 64; h = 64;
      body = `<rect width="${w}" height="${h}" fill="${bg}"/>`;
      const flower = (x, y, s, c) => {
        let p = '';
        for (let i = 0; i < 5; i++) p += `<ellipse cx="0" cy="${-5 * s}" rx="${3.6 * s}" ry="${5.4 * s}" transform="rotate(${i * 72})" fill="${c}"/>`;
        return `<g transform="translate(${x} ${y}) rotate(${Math.round(R() * 70)})"><path d="M${-12 * s},${6 * s}q${6 * s},${-10 * s},${14 * s},${-2 * s}q${-6 * s},${8 * s},${-14 * s},${2 * s}Z" fill="${t.leafColor || '#2e7d4a'}"/>${p}<circle r="${2 * s}" fill="#ffd34a"/></g>`;
      };
      body += flower(14, 16, 1.4, ink) + flower(46, 44, 1.1, t.patternColor2 || shade(ink, 0.35)) + flower(50, 10, 0.8, ink) + flower(16, 52, 0.9, t.patternColor2 || shade(ink, 0.35));
      break;
    }
    case 'palms': {
      w = 70; h = 70;
      body = `<rect width="${w}" height="${h}" fill="${bg}"/>`;
      const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"><path d="M0,18Q2,6,0,-6"/><path d="M0,-6q-10,-6,-18,2M0,-6q-4,-10,-14,-10M0,-6q6,-10,16,-8M0,-6q10,-4,16,6"/></g>`;
      body += palm(18, 22, 1) + palm(52, 56, 0.85) + `<circle cx="54" cy="18" r="5" fill="${t.patternColor2 || '#ffb347'}"/>`;
      break;
    }
    case 'kente': {
      w = 48; h = 48;
      const a = t.patternColor || '#e0a419', b2 = t.patternColor2 || '#1d7a3a', c = '#c62828';
      body = `<rect width="48" height="48" fill="${bg}"/><rect width="24" height="24" fill="${a}"/><rect x="24" y="24" width="24" height="24" fill="${a}"/>` +
        `<path d="M0,6h24M0,12h24M0,18h24M30,0v24M36,0v24M42,0v24" stroke="${b2}" stroke-width="2.4"/>` +
        `<path d="M24,30h24M24,36h24M24,42h24M6,24v24M12,24v24M18,24v24" stroke="${c}" stroke-width="2.4"/>` +
        `<path d="M24,0v48M0,24h48" stroke="#111" stroke-width="1.6"/>`;
      break;
    }
    case 'argyle': {
      w = 32; h = 40;
      body = `<rect width="32" height="40" fill="${bg}"/><path d="M16,0L32,20L16,40L0,20Z" fill="${ink}" opacity=".55"/><path d="M0,0L32,40M32,0L0,40" stroke="${t.patternColor2 || '#fff'}" stroke-width=".8" stroke-dasharray="3 2" opacity=".6"/>`;
      break;
    }
    case 'hibiscus': {
      w = 80; h = 80;
      body = `<rect width="${w}" height="${h}" fill="${bg}"/>`;
      const hib = (x, y, s, c) => {
        let p = '';
        for (let i = 0; i < 5; i++) p += `<path d="M0,0C${-7 * s},${-6 * s},${-7 * s},${-16 * s},0,${-17 * s}C${7 * s},${-16 * s},${7 * s},${-6 * s},0,0Z" transform="rotate(${i * 72})" fill="${c}"/>`;
        return `<g transform="translate(${x} ${y}) rotate(${Math.round(R() * 70)})"><path d="M${-16 * s},${10 * s}q${10 * s},${-16 * s},${24 * s},${-4 * s}q${-10 * s},${12 * s},${-24 * s},${4 * s}Z" fill="${t.leafColor || '#1f7a4a'}"/>${p}<path d="M0,0L${5 * s},${-12 * s}" stroke="#ffd34a" stroke-width="${1.2 * s}"/><circle cx="${5 * s}" cy="${-12 * s}" r="${1.6 * s}" fill="#ffd34a"/></g>`;
      };
      body += hib(18, 22, 1.25, ink) + hib(58, 58, 1, t.patternColor2 || '#fff4d6') + hib(62, 14, 0.7, ink) + hib(16, 64, 0.8, t.patternColor2 || '#fff4d6');
      break;
    }
    default:
      return '';
  }
  return `<pattern id="${u}pat" patternUnits="userSpaceOnUse" width="${w}" height="${h}">${body}</pattern>`;
}

function defs(t, col, u) {
  const s = col.skin;
  const hl = shade(col.hair, 0.3), hd = shade(col.hair, -0.45);
  const hat = col.hat;
  let d = '';
  d += rad(`${u}skin`, 0.42, 0.36, 0.72, stop(0, col.skinL) + stop(0.5, s) + stop(1, shade(s, -0.14)));
  d += rad(`${u}faceShade`, 0.47, 0.42, 0.62, stop(0.62, col.skinD, 0) + stop(1, col.skinD, 0.45));
  d += lin(`${u}sideShade`, 1, 0, stop(0.45, col.skinD, 0) + stop(1, col.skinD, 0.32));
  d += lin(`${u}rim`, 1, 0, stop(0, '#fff3dc', 0.55) + stop(0.3, '#fff3dc', 0));
  d += rad(`${u}soft`, 0.5, 0.5, 0.5, stop(0, '#ffffff', 0.32) + stop(1, '#ffffff', 0));
  d += lin(`${u}noseSh`, 1, 0, stop(0, col.skinD, 0.05) + stop(0.5, col.skinD, 0.28) + stop(1, col.skinD, 0.05));
  d += lin(`${u}skinS`, 1, 0, stop(0, col.skinL) + stop(1, col.skinD));
  d += lin(`${u}neck`, 0, 1, stop(0, shade(s, -0.38)) + stop(0.42, shade(s, -0.12)) + stop(1, s));
  d += rad(`${u}chest`, 0.4, 0.05, 0.6, stop(0, col.skinL) + stop(0.6, s) + stop(1, shade(s, -0.2)));
  d += lin(`${u}armG`, 1, 0, stop(0, col.skinL) + stop(0.45, s) + stop(1, col.skinD));
  d += rad(`${u}handG`, 0.4, 0.3, 0.8, stop(0, col.skinL) + stop(1, shade(s, -0.12)));
  d += rad(`${u}blush`, 0.5, 0.5, 0.5, stop(0, '#e0505a', 0.55) + stop(1, '#e0505a', 0));
  d += rad(`${u}socket`, 0.5, 0.55, 0.5, stop(0, col.skinD, 0.32) + stop(1, col.skinD, 0));
  d += rad(`${u}sclera`, 0.45, 0.45, 0.6, stop(0, '#fffdf9') + stop(0.7, '#f4ece4') + stop(1, '#d9c7bb'));
  if (t.boss === 'queen') {
    d += rad(`${u}iris`, 0.5, 0.5, 0.5, stop(0, '#ffe6f0') + stop(0.4, '#c8569a') + stop(0.8, '#6a1a5a') + stop(1, '#2a0420'));
  } else if (t.boss === 'magician') {
    d += rad(`${u}iris`, 0.5, 0.5, 0.5, stop(0, '#f0e0ff') + stop(0.45, '#8a4adc') + stop(1, '#1a0636'));
  } else {
    d += rad(`${u}iris`, 0.5, 0.5, 0.5, stop(0, shade(col.eye, -0.25)) + stop(0.35, shade(col.eye, 0.3)) + stop(0.78, col.eye) + stop(1, shade(col.eye, -0.62)));
  }
  d += rad(`${u}eyeGlow`, 0.5, 0.5, 0.5, stop(0, '#fff2b0', 0.95) + stop(0.35, '#ff9a2a', 0.6) + stop(1, '#ff3a00', 0));
  d += lin(`${u}brow`, 1, 0, stop(0, col.brow) + stop(1, shade(col.brow, 0.15)));
  d += rad(`${u}noseTip`, 0.4, 0.35, 0.6, stop(0, col.skinL, 0.55) + stop(1, s, 0));
  d += rad(`${u}mouthIn`, 0.5, 0.35, 0.7, stop(0, '#6a2220') + stop(1, '#250707'));
  d += lin(`${u}teeth`, 0, 1, stop(0, '#fffdf6') + stop(1, '#e2d6c4'));
  d += lin(`${u}lipU`, 0, 1, stop(0, shade(col.lip, -0.05)) + stop(1, shade(col.lip, -0.25)));
  d += lin(`${u}lipL`, 0, 1, stop(0, shade(col.lip, -0.12)) + stop(0.45, shade(col.lip, 0.1)) + stop(1, shade(col.lip, -0.12)));
  d += lin(`${u}gold`, 1, 1, stop(0, '#fff4b8') + stop(0.3, '#eab94c') + stop(0.65, '#a5721c') + stop(1, '#f7d97c'));
  d += lin(`${u}hairG`, 0, 1, stop(0, hl) + stop(0.4, col.hair) + stop(1, hd));
  d += rad(`${u}curl`, 0.35, 0.3, 0.75, stop(0, hl) + stop(0.55, col.hair) + stop(1, hd));
  d += lin(`${u}hairShade`, 0, 1, stop(0, hd, 0.6) + stop(0.4, hd, 0) + stop(1, hd, 0.25));
  {
    const R = rng(t.seed + 5);
    let dots = '';
    for (let i = 0; i < 26; i++) dots += `<circle cx="${f(R() * 11)}" cy="${f(R() * 11)}" r="${f(0.35 + R() * 0.3)}"/>`;
    d += `<pattern id="${u}stubble" patternUnits="userSpaceOnUse" width="11" height="11"><g fill="${hd}">${dots}</g></pattern>`;
  }
  d += lin(`${u}hatG`, 0, 1, stop(0, shade(hat, 0.25)) + stop(0.5, hat) + stop(1, shade(hat, -0.3)));
  d += `<pattern id="${u}dotsHat" patternUnits="userSpaceOnUse" width="12" height="12"><circle cx="3" cy="3" r="1.8" fill="#fff" opacity=".8"/><circle cx="9" cy="9" r="1.2" fill="#fff" opacity=".6"/></pattern>`;
  d += rad(`${u}clothShade`, 0.36, 0.2, 0.95, stop(0, '#ffffff', 0.16) + stop(0.4, '#ffffff', 0) + stop(1, '#140804', 0.42));
  d += lin(`${u}cloth`, 0, 1, stop(0, shade(col.cloth, 0.1)) + stop(1, shade(col.cloth, -0.1)));
  d += lin(`${u}sleeveShade`, 1, 0, stop(0, '#ffffff', 0.18) + stop(0.4, '#ffffff', 0) + stop(1, '#140804', 0.38));
  d += `<pattern id="${u}tie" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(35)"><rect width="8" height="8" fill="${col.tie}"/><rect width="8" height="2.2" fill="${shade(col.tie, 0.3)}"/></pattern>`;
  d += lin(`${u}lens`, 0, 1, t.eyewear === 'aviators'
    ? stop(0, '#3a2210', 0.92) + stop(1, '#c9883a', 0.55)
    : stop(0, '#0d0d14') + stop(0.6, '#26223a') + stop(1, '#4a3a5a'));
  d += rad(`${u}pearl`, 0.35, 0.3, 0.7, stop(0, '#ffffff') + stop(1, '#cfc6bc'));
  d += lin(`${u}tileBack`, 1, 1, stop(0, '#fffaf0') + stop(1, '#e3d4b6'));
  d += lin(`${u}tileFace`, 1, 1, stop(0, '#fffdf5') + stop(1, '#e6d8bd'));
  d += lin(`${u}cup`, 1, 0, stop(0, '#ffffff') + stop(1, '#d6cdbd'));
  d += lin(`${u}glass`, 1, 0, stop(0, '#ffffff', 0.35) + stop(0.5, '#ffffff', 0.08) + stop(1, '#ffffff', 0.3));
  if (col.eyeshadow) d += lin(`${u}shadowLid`, 0, 1, stop(0, col.eyeshadow) + stop(1, shade(col.eyeshadow, 0.25)));
  d += rad(`${u}smoke`, 0.5, 0.5, 0.5, stop(0, '#e8e2dc', 0.5) + stop(1, '#e8e2dc', 0));
  d += rad(`${u}shadow`, 0.5, 0.5, 0.5, stop(0, '#000', 0.4) + stop(1, '#000', 0));
  if (t.boss) {
    const hc = { shark: '#3fe0b0', roller: '#ffd447', magician: '#b46bff', queen: '#ff5a8a' }[t.boss] || '#ffffff';
    d += rad(`${u}halo`, 0.5, 0.45, 0.5, stop(0, hc, 0.42) + stop(0.55, hc, 0.14) + stop(1, hc, 0));
    d += lin(`${u}flame`, 0, 1, stop(0, '#fff6c0', 0.95) + stop(0.25, '#ffc030', 0.9) + stop(0.6, '#ff5a10', 0.75) + stop(1, '#a8100a', 0), ' x1="0" y1="1" x2="0" y2="0"');
    d += lin(`${u}flameCore`, 0, 1, stop(0, '#ffffff', 0.95) + stop(0.4, '#fff0a0', 0.85) + stop(1, '#ffb020', 0), ' x1="0" y1="1" x2="0" y2="0"');
    const capeC = t.capeColor || '#7a0816';
    d += lin(`${u}cape`, 1, 1, stop(0, shade(capeC, 0.3)) + stop(0.6, capeC) + stop(1, shade(capeC, -0.55)));
    d += lin(`${u}capeIn`, 1, 0, stop(0, shade(t.capeLining || '#c8102e', -0.3)) + stop(0.5, t.capeLining || '#c8102e') + stop(1, shade(t.capeLining || '#c8102e', -0.4)));
  }
  if (t.outfit === 'gown') {
    d += `<pattern id="${u}sequin" patternUnits="userSpaceOnUse" width="7" height="6">` +
      `<rect width="7" height="6" fill="${shade(col.cloth, -0.3)}"/><circle cx="3.5" cy="3" r="2.7" fill="${col.cloth}"/><circle cx="2.7" cy="2.2" r="1" fill="#fff" opacity=".5"/>` +
      `<circle cx="0" cy="0" r="2.4" fill="${shade(col.cloth, 0.2)}"/><circle cx="7" cy="6" r="2.4" fill="${shade(col.cloth, 0.2)}"/></pattern>`;
    d += `<linearGradient id="${u}shimmer" gradientUnits="userSpaceOnUse" x1="0" y1="250" x2="400" y2="500" data-p="shimmerG">` +
      stop(0, '#fff', 0) + stop(0.42, '#fff', 0) + stop(0.5, '#fff', 0.55) + stop(0.58, '#fff', 0) + stop(1, '#fff', 0) + `</linearGradient>`;
  }
  // playing card faces and backs (for the cards held in hands)
  const cb = t.cardBack || '#b3172b';
  d += `<pattern id="${u}cardBack" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)"><rect width="5" height="5" fill="${cb}"/><rect width="2.5" height="2.5" fill="${shade(cb, 0.22)}"/><circle cx="3.75" cy="3.75" r=".6" fill="#fff" opacity=".5"/></pattern>`;
  d += lin(`${u}cardFace`, 1, 1, stop(0, '#ffffff') + stop(1, '#ece4d4'));
  // knitwear: a ribbed texture tinted with the outfit colour
  d += `<pattern id="${u}knit" patternUnits="userSpaceOnUse" width="7" height="8"><rect width="7" height="8" fill="${col.cloth}"/>` +
    `<path d="M0,0l3.5,4l3.5,-4M0,4l3.5,4l3.5,-4" stroke="${shade(col.cloth, -0.22)}" stroke-width="1.2" fill="none"/><path d="M0,1l3.5,4l3.5,-4" stroke="${shade(col.cloth, 0.18)}" stroke-width=".7" fill="none" opacity=".7"/></pattern>`;
  d += rad(`${u}fur`, 0.4, 0.35, 0.6, stop(0, '#ffffff') + stop(0.6, '#efe9e2') + stop(1, '#bdb2a8', 0.9));
  d += patternDef(t, col, u);
  return `<defs>${d}</defs>`;
}

/** Table top colours (far edge -> near) shared with the cinematics' big table. */
export const TABLE_COLOURS = {
  wood: ['#4a2512', '#7a4422'],
  felt: ['#0d4a2c', '#1d6a40'],
  marble: ['#bfb6aa', '#e8e2d8'],
  bar: ['#2a1208', '#6a3418'],
  teak: ['#6a4220', '#a8743e'],
  piano: ['#050507', '#2a2a34'],
  oak: ['#7a5430', '#b48a58'],
  laminate: ['#9aa4aa', '#d4dadc'],
  driftwood: ['#8a7a62', '#cfc0a0'],
};
/** The table each venue's characters sit at. */
export const VENUE_TABLE = { bar: 'bar', resort: 'teak', lounge: 'piano', livingroom: 'oak', breakroom: 'laminate', cafe: 'marble', beach: 'driftwood' };
export const TABLE_EDGE_Y = 432;

/** A table top in front of the waist; the arms rest on it. */
function tableBand(kind, b, u) {
  const c = TABLE_COLOURS[kind] || TABLE_COLOURS.wood;
  return `<linearGradient id="${u}tbl" gradientUnits="userSpaceOnUse" x1="0" y1="${TABLE_EDGE_Y}" x2="0" y2="500">${stop(0, c[0]) + stop(1, c[1])}</linearGradient>` +
    `<radialGradient id="${u}tblSh" cx="0.5" cy="0" r="0.6">${stop(0, '#000', 0.45) + stop(1, '#000', 0)}</radialGradient>` +
    `<rect x="-200" y="${TABLE_EDGE_Y}" width="800" height="${500 - TABLE_EDGE_Y + 30}" fill="url(#${u}tbl)"/>` +
    `<rect x="${HX - b.sw - 40}" y="${TABLE_EDGE_Y}" width="${(b.sw + 40) * 2}" height="60" fill="url(#${u}tblSh)"/>` +
    `<path d="M-200,${TABLE_EDGE_Y + 0.5}H600" stroke="#fff" stroke-opacity=".18" stroke-width="1.6"/>` +
    `<path d="M-200,${TABLE_EDGE_Y + 3}H600" stroke="#000" stroke-opacity=".2" stroke-width="2"/>` + tableCards(u);
}

function cigar(u) {
  return `<g data-p="cigar"><g transform="rotate(22)">` +
    `<rect x="-2" y="-4.2" width="40" height="8.4" rx="4" fill="#6a3b1c"/><rect x="-2" y="-4.2" width="40" height="3" rx="1.5" fill="#9a5f33" opacity=".7"/>` +
    `<rect x="8" y="-4.4" width="6" height="8.8" fill="#c22b2b"/><rect x="9.5" y="-4.4" width="3" height="8.8" fill="url(#${u}gold)"/>` +
    `<rect x="35" y="-4.2" width="5" height="8.4" rx="1.5" fill="#bdb6ae"/><circle data-p="ember" cx="40.5" cy="0" r="3.2" fill="#ff7a1a" opacity=".8"/></g></g>`;
}

/**
 * Build the SVG for a character.
 * Returns {svg, geom:{face, body}} where svg is the complete markup.
 */
export function buildSVG(t, u, opts = {}) {
  const col = resolveColours(t);
  const g = faceGeom(t);
  const b = bodyGeom(t);
  const face = buildFace(t, g, col, u);
  const hair = buildHair(t, g, col, u);
  const hat = buildHat(t, g, col, u);
  const ew = buildEyewear(t, g, col, u);
  const eyewear = t.eyewear === 'onhead' ? '' : ew;
  const outfit = buildOutfit(t, b, col, u);
  const boss = bossLayers(t, g, b, col, u);
  const view = opts.framing === 'portrait' ? (t.portraitBox || VIEW_PORTRAIT) : VIEW_HALF;

  const arm = (side) => {
    const S = side < 0 ? 'L' : 'R';
    return `<g data-p="ua${S}">${upperArm(b, outfit.sleeves, col, u)}</g>` +
      `<g data-p="fa${S}">${foreArm(b, outfit.sleeves, col, u, t)}${side < 0 ? wristWear(b, t, col, u) : ''}</g>` +
      `<g data-p="h${S}"><g transform="scale(${side < 0 ? -1 : 1} 1)">${buildHands(t, b, col, u)}</g></g>`;
  };

  const sweat = `<g data-p="sweat" opacity="0"><path d="M${HX + g.tw - 6},112q-5,9,0,12q5,-3,0,-12Z" fill="#cfefff" stroke="#8cc8e8" stroke-width=".8"/><circle cx="${HX + g.tw - 7}" cy="120" r="1" fill="#fff"/></g>`;
  const mirror = opts.mirror ? ` transform="translate(400 0) scale(-1 1)"` : '';
  const markup =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(' ')}" preserveAspectRatio="xMidYMax meet" class="ss-char-svg" role="img" aria-label="${String(t.name || '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')}">` +
    defs(t, col, u) +
    `<g data-p="mirror"${mirror}><g data-p="root">` +
    `<g data-p="aura">${boss.aura}</g>` +
    `<ellipse cx="${HX}" cy="470" rx="${b.sw + 40}" ry="40" fill="url(#${u}shadow)"/>` +
    `<g data-p="body">` +
    `<g data-p="hairBack"><g transform="${HEAD_T}">${hair.back}</g>${boss.back}</g>` +
    `<g data-p="torso">${neckMarkup(b, col, u)}${outfit.torso}${neckWear(t, b, col, u)}</g>` +
    `<g data-p="head"><g transform="${HEAD_T}">${face.ears}${face.face}` +
    `<g data-p="feat">${face.features}<g data-p="jawg">${face.jaw}</g>${t.prop === 'cigar' ? cigar(u) : ''}` +
    (t.prop === 'toothpick' ? `<g data-p="cigar"><path d="M0,0l22,6" stroke="#e8d3a0" stroke-width="1.8" stroke-linecap="round"/></g>` : '') +
    `${eyewear}</g>` +
    `<g data-p="hairF">${hair.front}${hairFlower(t, g, col)}</g>${hat}${t.eyewear === 'onhead' ? ew : ''}${boss.head}${sweat}</g></g>` +
    `</g>` +
    (opts.table ? tableBand(opts.table, b, u) : '') +
    `<g data-p="prop">${tableProp(t, col, u)}</g>` +
    `<g data-p="arms">${arm(-1) + arm(1)}</g>` +
    `<g data-p="bridge" style="display:none">${Array.from({ length: 16 }, () => `<rect data-p="bc" x="-11" y="-15.5" width="22" height="31" rx="2.6" fill="#fbf8f0" stroke="#7a6a5a" stroke-width=".6"/>`).join('')}</g>` +
    Array.from({ length: 3 }, () => `<g data-p="fly" style="display:none"><g transform="scale(1.3)">${cardMarkup(22, 31, u, true)}</g></g>`).join('') +
    `<g data-p="fx">${boss.fx}${t.prop === 'cigar' ? Array.from({ length: 9 }, (_, i) => `<circle data-p="smoke" data-i="${i}" r="10" fill="url(#${u}smoke)" opacity="0"/>`).join('') : ''}</g>` +
    `</g></g>` +
    `</svg>`;
  return { svg: markup, geom: { face: g, body: b }, col };
}

