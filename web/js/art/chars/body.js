// Super Solitaire characters: torso, outfits, arms, hands (with playing
// cards), accessories and table props.
//
// Arms are a two-bone chain (upper arm + forearm) posed by the rig with an
// analytic IK solver; each segment is drawn in its own local frame where
// the bone runs from (0,0) down the +y axis. Hands are drawn in a frame
// with the wrist at the origin and the fingers pointing along +y; several
// hand shapes exist and the rig shows one at a time.

import { f, rng, shade } from './util.js';
import { HX } from './face.js';

const BUILDS = {
  slim: { sw: 88, ww: 68, nw: 19, r0: 17.5, r1: 14.5, fr0: 14, fr1: 10.5, hs: 1.08 },
  average: { sw: 98, ww: 78, nw: 21.5, r0: 19.5, r1: 16.5, fr0: 16, fr1: 12, hs: 1.16 },
  broad: { sw: 112, ww: 88, nw: 25, r0: 23, r1: 19, fr0: 18.5, fr1: 13.5, hs: 1.26 },
  heavy: { sw: 108, ww: 102, nw: 25, r0: 23, r1: 19, fr0: 18, fr1: 13.5, hs: 1.24 },
  curvy: { sw: 88, ww: 66, nw: 18, r0: 16.5, r1: 14, fr0: 13.5, fr1: 10, hs: 1.04 },
};

export function bodyGeom(t) {
  const b = { ...(BUILDS[t.build] || BUILDS.average) };
  b.shoulderY = 280;
  b.S = [[HX - b.sw + 15, b.shoulderY], [HX + b.sw - 15, b.shoulderY]];
  b.L1 = 102;
  b.L2 = 94;
  b.rest = [[150, 444], [252, 452]];
  b.stdRest = b.rest[1];
  if (t.prop === 'fan') b.rest[1] = [262, 305];
  return b;
}

export function torsoPath(b, top = 0) {
  const { sw, ww, nw } = b;
  const R = (d) => HX + d, L = (d) => HX - d;
  return (
    `M${L(nw + 4)},${246 + top}C${L(nw + 26)},${253 + top},${L(sw - 20)},254,${L(sw - 2)},268` +
    `C${L(sw + 10)},280,${L(sw + 6)},320,${L(sw - 2)},352L${L(ww)},500L${R(ww)},500L${R(sw - 2)},352` +
    `C${R(sw + 6)},320,${R(sw + 10)},280,${R(sw - 2)},268C${R(sw - 20)},254,${R(nw + 26)},${253 + top},${R(nw + 4)},${246 + top}` +
    `Q${HX},${256 + top},${L(nw + 4)},${246 + top}Z`
  );
}

export function neckMarkup(b, col, u) {
  const n = b.nw;
  return `<path d="M${HX - n},186L${HX - n - 1},240C${HX - n - 3},252,${HX - n - 14},258,${HX - n - 24},262L${HX + n + 24},262C${HX + n + 14},258,${HX + n + 3},252,${HX + n + 1},240L${HX + n},186Z" fill="url(#${u}neck)"/>` +
    `<path d="M${HX - n + 4},232Q${HX},${246},${HX + n - 4},232" stroke="${col.skinD}" stroke-width="1.3" fill="none" opacity=".35"/>` +
    `<path d="M${HX - 6},244l6,6l6,-6" stroke="${col.skinD}" stroke-width="1.1" fill="none" opacity=".3"/>`;
}

// ---- outfits -----------------------------------------------------------------

const buttons = (x, ys, r, fill) => ys.map((y) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.35}" fill="#fff" opacity=".5"/>`).join('');

/**
 * Returns {torso, sleeves:{type, fill, cuff}} where torso is the markup for
 * the upper body clothing (drawn over the neck, under the arms).
 */
export function buildOutfit(t, b, col, u) {
  const R = rng(t.seed * 19 + 7);
  const tp = torsoPath(b);
  const cloth = col.cloth, cd = shade(cloth, -0.3), cl = shade(cloth, 0.3);
  const fill = t.pattern && t.pattern !== 'plain' ? `url(#${u}pat)` : `url(#${u}cloth)`;
  const shadeOver = `<path d="${tp}" fill="url(#${u}clothShade)"/><path d="${tp}" fill="none" stroke="url(#${u}rim)" stroke-width="2.5"/>`;
  const folds = (n, op = 0.25) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const x = HX + side * (b.ww * 0.5 + R() * b.ww * 0.45);
      const y = 380 + R() * 100;
      d += `M${f(x)},${f(y)}q${f(-side * 8)},${f(10 + R() * 8)},${f(-side * (14 + R() * 10))},${f(16 + R() * 14)}`;
    }
    return `<path d="${d}" stroke="${cd}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="${op}"/>`;
  };
  const bare = (topY) => `<path d="${torsoPath(b)}" fill="url(#${u}chest)"/>` +
    `<path d="M${HX - 30},${topY - 18}Q${HX - 14},${topY - 8},${HX - 4},${topY - 10}M${HX + 30},${topY - 18}Q${HX + 14},${topY - 8},${HX + 4},${topY - 10}" stroke="${col.skinD}" stroke-width="1.4" fill="none" opacity=".3"/>` +
    `<path d="M${HX - 44},268Q${HX - 20},262,${HX - 6},266M${HX + 44},268Q${HX + 20},262,${HX + 6},266" stroke="#fff" stroke-width="2" fill="none" opacity=".14"/>`;
  const sleeves = { type: 'short', fill, cuff: cl };
  let s = '';
  const v = (depth, w) => `M${HX - b.nw - 4},248L${HX},${depth}L${HX + b.nw + 4},248`;
  switch (t.outfit) {
    case 'guayabera': {
      s += `<path d="${tp}" fill="${fill}"/>` + shadeOver;
      s += `<path d="${v(300)}Z" fill="${col.undershirt || col.skin}"/>`;
      if (!col.undershirt) s += `<path d="M${HX - 10},262L${HX},298L${HX + 10},262" fill="${col.skinD}" opacity=".25"/>`;
      // pleats with embroidery
      for (const x of [-60, -44, 44, 60]) {
        s += `<path d="M${HX + x},300V500" stroke="${cd}" stroke-width="1.8" opacity=".45"/><path d="M${HX + x + 2.5},300V500" stroke="${cl}" stroke-width="1.2" opacity=".6"/>`;
        s += `<path d="M${HX + x + 6},304V500" stroke="${cd}" stroke-width=".8" stroke-dasharray="2 2.5" opacity=".5"/>`;
      }
      // chest pockets
      for (const sx of [-1, 1]) {
        const px = HX + sx * 52;
        s += `<path d="M${px - 16},330h32v30q-16,4,-32,0Z" fill="${cloth}" stroke="${cd}" stroke-width="1" opacity=".95"/>`;
        s += `<path d="M${px - 17},324h34l-2,10q-15,5,-30,0Z" fill="${cl}" stroke="${cd}" stroke-width="1"/>`;
        s += buttons(px, [331], 2.4, col.button);
        s += `<path d="M${px - 16},446h32v54h-32Z" fill="${cloth}" stroke="${cd}" stroke-width="1" opacity=".9"/><path d="M${px - 17},440h34l-2,10q-15,5,-30,0Z" fill="${cl}" stroke="${cd}" stroke-width="1"/>`;
      }
      s += `<path d="M${HX},300V500" stroke="${cd}" stroke-width="1.4" opacity=".6"/>`;
      s += buttons(HX + 3, [318, 352, 386, 420, 454, 488], 2.5, col.button);
      // spread collar
      for (const sx of [-1, 1]) {
        s += `<path d="M${HX + sx * (b.nw + 5)},244C${HX + sx * (b.nw + 22)},250,${HX + sx * 44},262,${HX + sx * 46},${272}L${HX + sx * 14},${300}L${HX + sx * (b.nw - 2)},258Z" fill="${cl}" stroke="${cd}" stroke-width="1.1"/>`;
      }
      s += folds(6, 0.2);
      break;
    }
    case 'tshirt':
    case 'sailor':
    case 'tracksuit': {
      s += `<path d="${tp}" fill="${fill}"/>` + shadeOver;
      if (t.outfit === 'tracksuit') {
        s += `<path d="${v(286)}" fill="${col.undershirt || '#f3f0ea'}"/>`;
        s += `<path d="M${HX},286V500" stroke="${cd}" stroke-width="3"/><path d="M${HX},286V500" stroke="#c9c9c9" stroke-width="1.2" stroke-dasharray="1.5 1.5"/>`;
        s += `<rect x="${HX - 3}" y="300" width="6" height="12" rx="1.5" fill="#d8d8d8"/>`;
        for (const sx of [-1, 1]) s += `<path d="M${HX + sx * (b.nw + 4)},246C${HX + sx * 34},256,${HX + sx * 30},276,${HX + sx * 4},${290}" stroke="${col.cloth2}" stroke-width="7" fill="none"/>`;
        for (const sx of [-1, 1]) s += `<path d="M${HX + sx * (b.sw - 10)},272L${HX + sx * (b.ww - 6)},500" stroke="${col.cloth2}" stroke-width="5" opacity=".9"/><path d="M${HX + sx * (b.sw - 18)},274L${HX + sx * (b.ww - 14)},500" stroke="#fff" stroke-width="2.5" opacity=".9"/>`;
        sleeves.type = 'long';
        sleeves.stripe = col.cloth2;
      } else {
        const boat = t.outfit === 'sailor';
        s += boat
          ? `<path d="M${HX - b.nw - 18},250Q${HX},262,${HX + b.nw + 18},250" stroke="${cd}" stroke-width="3" fill="none"/>`
          : `<path d="M${HX - b.nw - 5},246Q${HX},266,${HX + b.nw + 5},246" stroke="${cl}" stroke-width="5" fill="none"/><path d="M${HX - b.nw - 5},246Q${HX},266,${HX + b.nw + 5},246" stroke="${cd}" stroke-width="1" fill="none" transform="translate(0 3)"/>`;
        if (!boat && col.print) {
          s += `<g transform="translate(${HX} 360)" opacity=".92"><circle r="34" fill="${col.print}"/><circle r="34" fill="url(#${u}clothShade)"/>` +
            `<path d="M-6,30C-4,10,-2,-4,4,-14M4,-14c-14,-6,-26,0,-30,8M4,-14c-4,-14,-18,-18,-26,-14M4,-14c10,-12,24,-10,28,-2M4,-14c14,-2,22,8,22,18" stroke="${col.printInk}" stroke-width="4" fill="none" stroke-linecap="round"/>` +
            `<path d="M-30,18h60" stroke="${col.printInk}" stroke-width="3"/></g>`;
        }
        if (boat && t.acc.includes('scarf')) {
          s += `<path d="M${HX - 26},254L${HX},288L${HX + 26},254L${HX + 16},250L${HX},270L${HX - 16},250Z" fill="${col.cloth2}"/><path d="M${HX - 6},284l-10,30l10,-6l6,8l2,-32Z" fill="${col.cloth2}"/>`;
        }
      }
      s += folds(7, 0.22);
      break;
    }
    case 'hawaiian':
    case 'polo': {
      s += `<path d="${tp}" fill="${fill}"/>` + shadeOver;
      const hw = t.outfit === 'hawaiian';
      s += `<path d="${v(hw ? 304 : 282)}Z" fill="${col.undershirt || col.skin}"/>`;
      if (!col.undershirt) s += `<path d="M${HX - 10},262L${HX},${hw ? 300 : 280}L${HX + 10},262" fill="${col.skinD}" opacity=".25"/>`;
      s += `<path d="M${HX},${hw ? 304 : 282}V${hw ? 500 : 320}" stroke="${cd}" stroke-width="1.3" opacity=".6"/>`;
      s += buttons(HX + 3, hw ? [330, 375, 420, 465] : [294, 310], 2.4, col.button);
      for (const sx of [-1, 1]) {
        s += hw
          ? `<path d="M${HX + sx * (b.nw + 5)},244C${HX + sx * (b.nw + 24)},252,${HX + sx * 48},266,${HX + sx * 50},${276}L${HX + sx * 2},${304}L${HX + sx * (b.nw - 2)},258Z" fill="${fill}" stroke="${cd}" stroke-width="1.1"/>`
          : `<path d="M${HX + sx * (b.nw + 4)},242C${HX + sx * (b.nw + 18)},250,${HX + sx * 34},258,${HX + sx * 36},${268}L${HX + sx * 6},${280}L${HX + sx * (b.nw - 3)},254Z" fill="${cl}" stroke="${cd}" stroke-width="1.1"/>`;
      }
      if (!hw) s += `<path d="M${HX + 40},312h24" stroke="${cd}" stroke-width="1.2" opacity=".5"/>`;
      s += folds(6, 0.22);
      break;
    }
    case 'suit':
    case 'vest': {
      const suit = t.outfit === 'suit';
      const shirt = col.cloth2;
      s += `<path d="${tp}" fill="${suit ? fill : shirt}"/>`;
      if (!suit) {
        s += `<path d="${tp}" fill="url(#${u}clothShade)"/>`;
        // waistcoat
        s += `<path d="M${HX - b.nw - 4},262L${HX},350L${HX + b.nw + 4},262L${HX + b.sw - 26},300L${HX + b.ww - 4},500L${HX - b.ww + 4},500L${HX - b.sw + 26},300Z" fill="${fill}"/>`;
        s += `<path d="M${HX - b.nw - 4},262L${HX},350L${HX + b.nw + 4},262L${HX + b.sw - 26},300L${HX + b.ww - 4},500L${HX - b.ww + 4},500L${HX - b.sw + 26},300Z" fill="url(#${u}clothShade)"/>`;
        s += buttons(HX, [372, 404, 436, 468], 2.6, col.button);
        s += `<path d="M${HX - 50},420h26M${HX + 24},420h26" stroke="${cd}" stroke-width="2" opacity=".7"/>`;
        if (t.acc.includes('watchchain')) s += `<path d="M${HX},404Q${HX + 22},430,${HX + 40},420" stroke="url(#${u}gold)" stroke-width="1.6" fill="none" stroke-dasharray="2 1"/>`;
        sleeves.type = 'rolled';
        sleeves.fill = shirt;
        sleeves.cuff = shade(shirt, -0.08);
      } else {
        s += shadeOver;
        // shirt V and lapels
        s += `<path d="M${HX - b.nw - 6},246L${HX - 4},380L${HX + 4},380L${HX + b.nw + 6},246Z" fill="${shirt}"/>`;
        s += `<path d="M${HX - b.nw - 6},246L${HX - 4},380L${HX + 4},380L${HX + b.nw + 6},246Z" fill="url(#${u}clothShade)" opacity=".5"/>`;
        for (const sx of [-1, 1]) {
          s += `<path d="M${HX + sx * (b.nw + 6)},244L${HX + sx * (b.nw + 22)},260L${HX + sx * 42},${300}L${HX + sx * 30},${306}L${HX + sx * 3},${390}L${HX + sx * 4},${360}L${HX + sx * 20},${300}L${HX + sx * (b.nw - 2)},254Z" fill="${shade(cloth, -0.08)}" stroke="${cd}" stroke-width="1.1"/>`;
          s += `<path d="M${HX + sx * (b.nw + 10)},252L${HX + sx * 38},302" stroke="${cl}" stroke-width="1.2" opacity=".5"/>`;
        }
        s += `<path d="M${HX + 34},330l26,-3l2,6l-26,3Z" fill="${cd}" opacity=".6"/>`;
        if (col.pocketSquare) s += `<path d="M${HX + 38},331l5,-10l5,7l5,-9l4,10Z" fill="${col.pocketSquare}"/>`;
        s += `<path d="M${HX + 3},390V500" stroke="${cd}" stroke-width="1.4"/>`;
        s += buttons(HX + 8, [430, 470], 3, col.button);
        sleeves.type = 'long';
        sleeves.cuff = shirt;
      }
      // collar points
      s += `<path d="M${HX - b.nw - 2},244L${HX - 4},272L${HX - 14},280L${HX - b.nw - 6},252Z" fill="${shirt}" stroke="${shade(shirt, -0.2)}" stroke-width="1"/>`;
      s += `<path d="M${HX + b.nw + 2},244L${HX + 4},272L${HX + 14},280L${HX + b.nw + 6},252Z" fill="${shirt}" stroke="${shade(shirt, -0.2)}" stroke-width="1"/>`;
      if (t.neck === 'tie') {
        s += `<path d="M${HX - 7},266L${HX + 7},266L${HX + 4},276L${HX + 10},360L${HX},376L${HX - 10},360L${HX - 4},276Z" fill="url(#${u}tie)"/>`;
        s += `<path d="M${HX - 7},266L${HX + 7},266L${HX + 4},276L${HX - 4},276Z" fill="${shade(col.tie, -0.25)}"/>`;
        if (t.acc.includes('tiepin')) s += `<g transform="translate(${HX} 318)"><path d="M-14,0q6,-6,14,-3q8,-4,12,1l4,-4l-1,6l1,6l-4,-4q-6,6,-14,2q-8,2,-12,-4Z" fill="url(#${u}gold)"/><circle cx="-7" cy="-1" r=".9" fill="#222"/></g>`;
      } else if (t.neck === 'bowtie') {
        s += `<path d="M${HX},272L${HX - 18},262L${HX - 20},284L${HX},276L${HX + 20},284L${HX + 18},262Z" fill="url(#${u}tie)"/><rect x="${HX - 4}" y="267" width="8" height="10" rx="2" fill="${shade(col.tie, -0.2)}"/>`;
      }
      s += folds(5, 0.18);
      break;
    }
    case 'chefcoat': {
      s += `<path d="${tp}" fill="url(#${u}cloth)"/>` + shadeOver;
      s += `<path d="M${HX - b.nw - 6},246L${HX + b.nw + 6},246L${HX + b.nw + 6},262Q${HX},270,${HX - b.nw - 6},262Z" fill="${cl}" stroke="${cd}" stroke-width="1"/>`;
      s += `<path d="M${HX - 30},262L${HX + 40},290L${HX + 44},500" stroke="${cd}" stroke-width="1.5" fill="none" opacity=".5"/>`;
      s += buttons(HX - 18, [300, 345, 390, 435, 480], 3, '#e9e4d8') + buttons(HX + 26, [300, 345, 390, 435, 480], 3, '#e9e4d8');
      s += `<path d="M${HX - 46},340h22" stroke="${col.cloth2}" stroke-width="3"/>`;
      s += folds(6, 0.2);
      sleeves.type = 'rolled';
      break;
    }
    case 'tank':
    case 'dress':
    case 'blouse':
    case 'gown': {
      s += bare(300);
      let top;
      if (t.outfit === 'tank') {
        top = `M${HX - b.nw - 16},252Q${HX - 34},264,${HX - 48},262C${HX - 50},290,${HX - b.sw + 4},330,${HX - b.sw + 4},360L${HX - b.ww},500L${HX + b.ww},500L${HX + b.sw - 4},360C${HX + b.sw - 4},330,${HX + 50},290,${HX + 48},262Q${HX + 34},264,${HX + b.nw + 16},252Q${HX},298,${HX - b.nw - 16},252Z`;
        sleeves.type = 'none';
      } else if (t.outfit === 'blouse') {
        top = `M${HX - b.sw - 4},300C${HX - 40},${318},${HX + 40},${318},${HX + b.sw + 4},300L${HX + b.sw - 2},352L${HX + b.ww},500L${HX - b.ww},500L${HX - b.sw + 2},352Z`;
        sleeves.type = 'cap';
      } else {
        // sweetheart neckline with straps
        top = `M${HX - b.sw + 16},300C${HX - 50},${290},${HX - 20},${300},${HX},${320}C${HX + 20},${300},${HX + 50},${290},${HX + b.sw - 16},300L${HX + b.sw - 2},352L${HX + b.ww},500L${HX - b.ww},500L${HX - b.sw + 2},352Z`;
        sleeves.type = 'none';
      }
      const tFill = t.outfit === 'gown' ? `url(#${u}sequin)` : fill;
      s += `<path d="${top}" fill="${tFill}"/>`;
      s += `<path d="${top}" fill="url(#${u}clothShade)"/>`;
      if (t.outfit === 'gown') {
        s += `<path data-p="shimmer" d="${top}" fill="url(#${u}shimmer)"/>`;
      }
      if (t.outfit === 'blouse') {
        let r = '';
        for (let i = 0; i <= 12; i++) {
          const x = HX - b.sw + (i / 12) * b.sw * 2;
          const y = 300 + Math.sin((i / 12) * Math.PI) * 16;
          r += `<ellipse cx="${f(x)}" cy="${f(y + 4)}" rx="10" ry="9" fill="${cl}" stroke="${cd}" stroke-width="1"/>`;
        }
        s += r;
      }
      if (t.outfit === 'dress' || t.outfit === 'gown') {
        for (const sx of [-1, 1]) s += `<path d="M${HX + sx * (b.sw - 24)},300L${HX + sx * (b.nw + 26)},258" stroke="${t.outfit === 'gown' ? `url(#${u}gold)` : cd}" stroke-width="3"/>`;
        s += `<path d="M${HX - b.ww + 6},420Q${HX},430,${HX + b.ww - 6},420" stroke="${cd}" stroke-width="3" fill="none" opacity=".5"/>`;
      }
      s += folds(5, 0.22);
      break;
    }
    case 'cardigan': {
      // blouse with a lace collar under an open, ribbed cardigan
      const shirt = col.cloth2;
      s += `<path d="${tp}" fill="${shirt}"/><path d="${tp}" fill="url(#${u}clothShade)"/>`;
      for (const sx of [-1, 1]) s += `<path d="M${HX + sx * (b.nw + 3)},246Q${HX + sx * 22},270,${HX + sx * 2},${276}Q${HX + sx * 18},282,${HX + sx * 34},266Q${HX + sx * 30},254,${HX + sx * (b.nw + 4)},244Z" fill="#fffdf8" stroke="${shade(shirt, -0.25)}" stroke-width=".9"/>`;
      s += `<path d="M${HX - 2},276V500" stroke="${shade(shirt, -0.2)}" stroke-width="1"/>` + buttons(HX + 2, [292, 318], 1.8, '#f4efe4');
      for (const sx of [-1, 1]) {
        const panel = `M${HX + sx * (b.nw + 4)},246C${HX + sx * (b.nw + 26)},252,${HX + sx * (b.sw - 20)},254,${HX + sx * (b.sw - 2)},268C${HX + sx * (b.sw + 10)},280,${HX + sx * (b.sw + 6)},320,${HX + sx * (b.sw - 2)},352L${HX + sx * b.ww},500L${HX + sx * 12},500L${HX + sx * 14},360C${HX + sx * 16},320,${HX + sx * 26},290,${HX + sx * (b.nw + 4)},246Z`;
        s += `<path d="${panel}" fill="url(#${u}knit)"/><path d="${panel}" fill="url(#${u}clothShade)"/>`;
        s += `<path d="M${HX + sx * (b.nw + 4)},246C${HX + sx * 26},290,${HX + sx * 16},320,${HX + sx * 14},360L${HX + sx * 12},500" stroke="${cl}" stroke-width="7" fill="none"/>`;
        s += `<path d="M${HX + sx * (b.nw + 4)},246C${HX + sx * 26},290,${HX + sx * 16},320,${HX + sx * 14},360L${HX + sx * 12},500" stroke="${cd}" stroke-width="7" fill="none" stroke-dasharray="1 2.2" opacity=".55"/>`;
        s += `<path d="M${HX + sx * 36},420h${sx * 34}v40h${-sx * 34}Z" fill="${cloth}" stroke="${cd}" stroke-width="1.2" opacity=".9"/><path d="M${HX + sx * 36},420h${sx * 34}" stroke="${cl}" stroke-width="4"/>`;
      }
      s += buttons(HX - 16, [372, 410, 448, 486], 3.2, col.button);
      sleeves.type = 'long';
      sleeves.fill = `url(#${u}knit)`;
      sleeves.cuff = cl;
      sleeves.ribbed = true;
      break;
    }
    case 'apron': {
      const tee = col.cloth2;
      s += `<path d="${tp}" fill="${tee}"/><path d="${tp}" fill="url(#${u}clothShade)"/>`;
      s += `<path d="M${HX - b.nw - 5},246Q${HX},266,${HX + b.nw + 5},246" stroke="${shade(tee, 0.2)}" stroke-width="5" fill="none"/>`;
      const bib = `M${HX - 50},306L${HX + 50},306L${HX + 56},390C${HX + 72},392,${HX + b.ww + 4},396,${HX + b.ww + 2},500L${HX - b.ww - 2},500C${HX - b.ww - 4},396,${HX - 72},392,${HX - 56},390Z`;
      s += `<path d="${bib}" fill="url(#${u}cloth)"/><path d="${bib}" fill="url(#${u}clothShade)"/>`;
      s += `<path d="M${HX - 48},310L${HX + 48},310" stroke="${cl}" stroke-width="1.4" stroke-dasharray="3 2.5" opacity=".7"/>`;
      for (const sx of [-1, 1]) s += `<path d="M${HX + sx * 48},308L${HX + sx * (b.nw + 10)},250" stroke="${shade(cloth, -0.15)}" stroke-width="8" stroke-linecap="round"/><circle cx="${HX + sx * 47}" cy="312" r="3.2" fill="#c9b07a"/>`;
      // chest pocket with pens and a thermometer
      s += `<path d="M${HX + 8},336h34v30h-34Z" fill="${shade(cloth, -0.08)}" stroke="${cd}" stroke-width="1"/>`;
      s += `<rect x="${HX + 13}" y="322" width="4" height="22" rx="1.5" fill="#222"/><rect x="${HX + 21}" y="318" width="3.5" height="26" rx="1.5" fill="#c62828"/><rect x="${HX + 30}" y="326" width="3" height="18" rx="1" fill="#cfd8dc"/><circle cx="${HX + 31.5}" cy="324" r="4" fill="#eceff1" stroke="#90a4ae"/>`;
      if (t.logo) s += `<g transform="translate(${HX - 22} 352)"><circle r="17" fill="none" stroke="${cl}" stroke-width="2"/><text y="6" font-size="17" text-anchor="middle" fill="${cl}">${t.logo}</text></g>`;
      s += `<path d="M${HX - 64},420h128" stroke="${cd}" stroke-width="1.4" opacity=".5"/><path d="M${HX},420v80" stroke="${cd}" stroke-width="1.2" opacity=".5"/>`;
      s += folds(6, 0.2);
      sleeves.type = 'short';
      sleeves.fill = tee;
      sleeves.cuff = tee;
      break;
    }
    case 'lifeguard': {
      const top = `M${HX - b.nw - 14},252Q${HX - 34},262,${HX - 46},260C${HX - 48},290,${HX - b.sw + 4},330,${HX - b.sw + 4},360L${HX - b.ww},500L${HX + b.ww},500L${HX + b.sw - 4},360C${HX + b.sw - 4},330,${HX + 48},290,${HX + 46},260Q${HX + 34},262,${HX + b.nw + 14},252Q${HX},292,${HX - b.nw - 14},252Z`;
      s += bare(300);
      s += `<path d="${top}" fill="url(#${u}cloth)"/><path d="${top}" fill="url(#${u}clothShade)"/>`;
      s += `<g transform="translate(${HX - 30} 360)"><path d="M-7,-20h14v13h13v14h-13v13h-14v-13h-13v-14h13Z" fill="#fff"/><path d="M-7,-20h14v13h13v14h-13v13h-14v-13h-13v-14h13Z" fill="url(#${u}clothShade)" opacity=".4"/></g>`;
      s += `<text x="${HX + 26}" y="370" font-size="15" font-weight="900" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" letter-spacing="1">${t.shirtText || 'GUARD'}</text>`;
      s += folds(5, 0.22);
      sleeves.type = 'none';
      break;
    }
    case 'shirt':
    case 'labcoat': {
      const lab = t.outfit === 'labcoat';
      const shirt = lab ? col.cloth2 : cloth;
      s += `<path d="${tp}" fill="${lab ? shirt : fill}"/><path d="${tp}" fill="url(#${u}clothShade)"/>`;
      s += `<path d="M${HX},270V500" stroke="${shade(shirt, -0.25)}" stroke-width="1.2" opacity=".7"/>` + buttons(HX + 3, [290, 330, 370, 410, 450, 490], 2.2, shade(shirt, -0.08));
      if (!lab && !t.neck) s += `<path d="M${HX - 12},262L${HX},282L${HX + 12},262" fill="${col.skinD}" opacity=".25"/>`;
      if (lab) {
        for (const sx of [-1, 1]) {
          const coat = `M${HX + sx * (b.nw + 6)},244C${HX + sx * (b.nw + 26)},252,${HX + sx * (b.sw - 20)},254,${HX + sx * (b.sw - 2)},268C${HX + sx * (b.sw + 10)},280,${HX + sx * (b.sw + 6)},320,${HX + sx * (b.sw - 2)},352L${HX + sx * b.ww},500L${HX + sx * 18},500L${HX + sx * 22},360Z`;
          s += `<path d="${coat}" fill="#f7f8f6"/><path d="${coat}" fill="url(#${u}clothShade)"/>`;
          s += `<path d="M${HX + sx * (b.nw + 6)},244L${HX + sx * (b.nw + 24)},262L${HX + sx * 44},300L${HX + sx * 32},306L${HX + sx * 22},360L${HX + sx * 24},300L${HX + sx * (b.nw - 2)},254Z" fill="#eef0ee" stroke="#c9cdcb" stroke-width="1"/>`;
        }
        s += `<path d="M${HX + 46},350h30v4h-30Z" fill="#c9cdcb"/><rect x="${HX + 50}" y="334" width="4" height="20" rx="1.5" fill="#1565c0"/><rect x="${HX + 58}" y="330" width="4" height="24" rx="1.5" fill="#222"/>`;
        sleeves.fill = '#f7f8f6';
        sleeves.cuff = '#eceeec';
        sleeves.type = 'long';
      } else {
        sleeves.type = 'rolled';
        sleeves.fill = fill;
        sleeves.cuff = shade(cloth, -0.06);
      }
      for (const sx of [-1, 1]) s += `<path d="M${HX + sx * (b.nw + 2)},242L${HX + sx * 3},272L${HX + sx * 16},282L${HX + sx * (b.nw + 8)},252Z" fill="${shirt}" stroke="${shade(shirt, -0.25)}" stroke-width="1"/>`;
      if (t.neck === 'tie') s += `<path d="M${HX - 6},266L${HX + 6},266L${HX + 4},276L${HX + 9},350L${HX},364L${HX - 9},350L${HX - 4},276Z" fill="url(#${u}tie)"/><path d="M${HX - 6},266L${HX + 6},266L${HX + 4},276L${HX - 4},276Z" fill="${shade(col.tie, -0.25)}"/>`;
      if (t.neck === 'bowtie') s += `<path d="M${HX},272L${HX - 16},263L${HX - 18},282L${HX},276L${HX + 18},282L${HX + 16},263Z" fill="url(#${u}tie)"/><rect x="${HX - 4}" y="268" width="8" height="9" rx="2" fill="${shade(col.tie, -0.2)}"/>`;
      s += folds(6, 0.2);
      break;
    }
    case 'hoodie': {
      s += `<path d="${tp}" fill="${fill}"/>` + shadeOver;
      // the hood bunched behind and around the neck
      s += `<path d="M${HX - b.nw - 30},262C${HX - b.nw - 34},236,${HX - 30},230,${HX},232C${HX + 30},230,${HX + b.nw + 34},236,${HX + b.nw + 30},262C${HX + 30},250,${HX - 30},250,${HX - b.nw - 30},262Z" fill="${cd}"/>`;
      s += `<path d="M${HX - b.nw - 6},250C${HX - 20},270,${HX + 20},270,${HX + b.nw + 6},250C${HX + 30},286,${HX - 30},286,${HX - b.nw - 6},250Z" fill="${cl}" opacity=".5"/>`;
      s += `<path d="M${HX - b.nw - 6},250Q${HX},286,${HX + b.nw + 6},250" stroke="${cd}" stroke-width="3" fill="none"/>`;
      for (const sx of [-1, 1]) s += `<path d="M${HX + sx * 10},274C${HX + sx * 12},300,${HX + sx * 8},320,${HX + sx * 12},344" stroke="#f2f2f2" stroke-width="2.6" fill="none" stroke-linecap="round"/><rect x="${HX + sx * 12 - 2.5}" y="344" width="5" height="9" rx="1.5" fill="#bbb"/>`;
      s += `<path d="M${HX - 62},440C${HX - 50},410,${HX + 50},410,${HX + 62},440L${HX + 70},500L${HX - 70},500Z" fill="${cd}" opacity=".35"/><path d="M${HX - 62},440C${HX - 50},410,${HX + 50},410,${HX + 62},440" stroke="${cl}" stroke-width="1.4" fill="none" opacity=".5"/>`;
      if (t.shirtText) s += `<text x="${HX}" y="384" font-size="20" font-weight="900" text-anchor="middle" fill="${t.accent || '#fff'}" font-family="system-ui,sans-serif">${t.shirtText}</text>`;
      s += folds(7, 0.22);
      sleeves.type = 'long';
      sleeves.cuff = cd;
      sleeves.ribbed = true;
      break;
    }
    case 'sweater': {
      // fisherman's cable-knit with a rolled turtleneck
      s += `<path d="${tp}" fill="url(#${u}knit)"/>` + shadeOver;
      for (const x of [-56, -20, 20, 56]) {
        let c = '';
        for (let y = 276; y < 500; y += 16) c += `M${HX + x - 7},${y}C${HX + x - 7},${y + 8},${HX + x + 7},${y + 8},${HX + x + 7},${y + 16}M${HX + x + 7},${y}C${HX + x + 7},${y + 8},${HX + x - 7},${y + 8},${HX + x - 7},${y + 16}`;
        s += `<path d="${c}" stroke="${cd}" stroke-width="3.6" fill="none" opacity=".45"/><path d="${c}" stroke="${cl}" stroke-width="1.4" fill="none" opacity=".55" transform="translate(-1 -1)"/>`;
      }
      s += `<path d="M${HX - b.nw - 8},208C${HX - b.nw - 12},232,${HX - b.nw - 14},250,${HX - b.nw - 18},262C${HX - 20},276,${HX + 20},276,${HX + b.nw + 18},262C${HX + b.nw + 14},250,${HX + b.nw + 12},232,${HX + b.nw + 8},208C${HX + 20},216,${HX - 20},216,${HX - b.nw - 8},208Z" fill="url(#${u}knit)"/>`;
      s += `<path d="M${HX - b.nw - 8},208C${HX - b.nw - 12},232,${HX - b.nw - 14},250,${HX - b.nw - 18},262C${HX - 20},276,${HX + 20},276,${HX + b.nw + 18},262C${HX + b.nw + 14},250,${HX + b.nw + 12},232,${HX + b.nw + 8},208C${HX + 20},216,${HX - 20},216,${HX - b.nw - 8},208Z" fill="url(#${u}clothShade)"/>`;
      s += `<path d="M${HX - b.nw - 12},236Q${HX},248,${HX + b.nw + 12},236" stroke="${cd}" stroke-width="1.6" fill="none" opacity=".5"/>`;
      sleeves.type = 'long';
      sleeves.fill = `url(#${u}knit)`;
      sleeves.cuff = cd;
      sleeves.ribbed = true;
      break;
    }
    case 'royal': {
      s += `<path d="${tp}" fill="url(#${u}cloth)"/>` + shadeOver;
      s += `<path d="M${HX - 26},250L${HX},400L${HX + 26},250Z" fill="${col.cloth2}"/>`;
      for (let y = 290; y < 500; y += 36) s += `<path d="M${HX - 30},${y}Q${HX},${y + 14},${HX + 30},${y}" stroke="url(#${u}gold)" stroke-width="3" fill="none"/>`;
      s += buttons(HX, [300, 336, 372, 408, 444, 480], 3.4, `url(#${u}gold)`, u);
      sleeves.type = 'long';
      sleeves.cuff = shade('#e2b23c', 0);
      break;
    }
    default:
      s += `<path d="${tp}" fill="${fill}"/>` + shadeOver;
  }
  if (t.garters) sleeves.garters = t.garters;
  return { torso: s, sleeves };
}

// ---- arms ----------------------------------------------------------------------

function capsule(r0, r1, len, ext = 1.05) {
  return `M${-r0},0C${-r0},${-r0 * ext},${r0},${-r0 * ext},${r0},0L${r1},${len}C${r1},${len + r1 * ext},${-r1},${len + r1 * ext},${-r1},${len}Z`;
}

/** Markup for upper arm (local frame) given sleeve spec. */
export function upperArm(b, sl, col, u) {
  const { r0, r1, L1 } = b;
  let s = `<path d="${capsule(r0, r1, L1)}" fill="url(#${u}armG)" stroke="${col.skinLine}" stroke-width="1"/>`;
  if (sl.type === 'none') {
    s += `<path d="M${-r0 * 0.5},6Q${-r0 * 0.7},40,${-r1 * 0.4},${L1 - 10}" stroke="#fff" stroke-width="3" opacity=".12" fill="none" stroke-linecap="round"/>`;
    return s;
  }
  const len = sl.type === 'short' ? L1 * 0.56 : sl.type === 'cap' ? L1 * 0.3 : L1 + 2;
  const sr0 = r0 + 3, sr1 = sl.type === 'short' ? r0 + 1.6 : r1 + 2;
  s += `<path d="M${-sr0},0C${-sr0},${-sr0 * 1.1},${sr0},${-sr0 * 1.1},${sr0},0L${sr1},${len}Q0,${len + 3},${-sr1},${len}Z" fill="${sl.fill}"/>`;
  s += `<path d="M${-sr0},0C${-sr0},${-sr0 * 1.1},${sr0},${-sr0 * 1.1},${sr0},0L${sr1},${len}Q0,${len + 3},${-sr1},${len}Z" fill="url(#${u}sleeveShade)"/>`;
  if (sl.type === 'short' || sl.type === 'cap') {
    s += `<path d="M${-sr1},${len - 4}Q0,${len - 1},${sr1},${len - 4}" stroke="${shade(col.cloth, -0.3)}" stroke-width="1.3" fill="none" opacity=".7"/>`;
  } else {
    s += `<path d="M${-sr1 + 3},${L1 * 0.6}q${sr1 * 0.6},-6,${sr1 * 1.2},2M${-sr1 + 4},${L1 * 0.8}q${sr1 * 0.5},-5,${sr1},1" stroke="${shade(col.cloth, -0.35)}" stroke-width="1.3" fill="none" opacity=".5"/>`;
  }
  if (sl.stripe) s += `<path d="M${sr0 - 4},0L${sr1 - 3},${len}" stroke="#fff" stroke-width="2.5" opacity=".9"/><path d="M${sr0 - 8},0L${sr1 - 7},${len}" stroke="${sl.stripe}" stroke-width="3"/>`;
  if (sl.garters) {
    // a card sharp's sleeve garter: a ruched satin band with a metal clasp
    const y = L1 * 0.45;
    s += `<path d="M${-sr1 - 2.5},${y - 4}Q0,${y},${sr1 + 2.5},${y - 4}L${sr1 + 2.5},${y + 5}Q0,${y + 9},${-sr1 - 2.5},${y + 5}Z" fill="${sl.garters}"/>`;
    s += `<path d="M${-sr1},${y}l3,4l3,-4l3,4l3,-4l3,4l3,-4l3,4l3,-4l3,4l3,-4" stroke="#000" stroke-width=".7" fill="none" opacity=".35"/>`;
    s += `<rect x="-3" y="${y - 3}" width="6" height="7" rx="1" fill="url(#${u}gold)"/>`;
  }
  return s;
}

export function foreArm(b, sl, col, u, t) {
  const { fr0, fr1, L2 } = b;
  let s = `<path d="${capsule(fr0, fr1, L2)}" fill="url(#${u}armG)" stroke="${col.skinLine}" stroke-width="1"/>`;
  if (t.age < 0.5 && (t.build === 'broad' || t.build === 'heavy')) s += `<path d="M${-fr0 * 0.3},12Q${-fr0 * 0.6},40,${-fr1 * 0.2},${L2 - 16}" stroke="${col.skinD}" stroke-width="1.2" opacity=".25" fill="none"/>`;
  if (t.tattoo && sl.type !== 'long') {
    // forearm ink: a spade inside a little banner and a swallow-tail swirl
    const ink = t.tattooInk || '#1f3a5a';
    s += `<g transform="translate(0 ${f(L2 * 0.42)})" opacity=".78"><path d="M0,-12C-8,-4,-9,2,-4,4C-2,5,-1,4,0,3C1,4,2,5,4,4C9,2,8,-4,0,-12Z M-1,3L-3,9H3L1,3Z" fill="${ink}"/>` +
      `<path d="M-11,10Q0,6,11,10L9,15Q0,11,-9,15Z" fill="${t.tattooInk2 || '#b0302a'}"/><path d="M-6,-18q6,-6,12,0" stroke="${ink}" stroke-width="1.2" fill="none"/></g>`;
  }
  if (t.hairyArms) s += `<path d="M-6,30l2,4M2,24l1,4M-3,48l2,4M5,52l1,4M-7,62l2,3M1,70l1,4" stroke="${col.beard}" stroke-width=".7" opacity=".5"/>`;
  if (sl.type === 'long') {
    s += `<path d="M${-fr0 - 2.5},-2L${-fr1 - 2},${L2 - 6}L${fr1 + 2},${L2 - 6}L${fr0 + 2.5},-2Z" fill="${sl.fill}"/>`;
    s += `<path d="M${-fr0 - 2.5},-2L${-fr1 - 2},${L2 - 6}L${fr1 + 2},${L2 - 6}L${fr0 + 2.5},-2Z" fill="url(#${u}sleeveShade)"/>`;
    s += `<path d="M${-fr0},${L2 * 0.4}q${fr0},-5,${fr0 * 2},0" stroke="${shade(col.cloth, -0.35)}" stroke-width="1.2" fill="none" opacity=".5"/>`;
    s += `<rect x="${-fr1 - 2}" y="${L2 - 10}" width="${(fr1 + 2) * 2}" height="9" rx="2" fill="${sl.cuff}"/>`;
    if (t.acc.includes('cufflinks')) s += `<circle cx="${fr1 - 1}" cy="${L2 - 5.5}" r="2" fill="url(#${u}gold)"/>`;
    if (sl.stripe) s += `<path d="M${fr0 - 2},0L${fr1 - 2},${L2 - 10}" stroke="#fff" stroke-width="2.5"/><path d="M${fr0 - 6},0L${fr1 - 6},${L2 - 10}" stroke="${sl.stripe}" stroke-width="3"/>`;
    if (sl.ribbed) s += `<path d="${Array.from({ length: 9 }, (_, i) => `M${f(-fr1 - 1 + i * (fr1 + 1) / 4)},${L2 - 10}v9`).join('')}" stroke="#000" stroke-width=".8" opacity=".25"/>`;
  } else if (sl.type === 'rolled') {
    s += `<path d="M${-fr0 - 3},-6L${-fr0 - 2},12Q0,16,${fr0 + 2},12L${fr0 + 3},-6Z" fill="${sl.cuff}"/>`;
    s += `<path d="M${-fr0 - 2},3Q0,7,${fr0 + 2},3" stroke="${shade(sl.cuff, -0.25)}" stroke-width="1.2" fill="none"/>`;
  }
  return s;
}

/** Watches and bracelets sit on the forearm near the wrist. */
export function wristWear(b, t, col, u) {
  let s = '';
  const y = b.L2 - 14;
  if (t.acc.includes('watch')) {
    s += `<rect x="${-b.fr1 - 2}" y="${y - 3}" width="${b.fr1 * 2 + 4}" height="7" rx="2" fill="${col.watchBand || '#3a2516'}"/>`;
    s += `<circle cx="0" cy="${y + 0.5}" r="6.2" fill="url(#${u}gold)"/><circle cx="0" cy="${y + 0.5}" r="4.6" fill="#f6f1e2"/><path d="M0,${y + 0.5}v-3M0,${y + 0.5}l2,1" stroke="#333" stroke-width=".8"/>`;
  }
  if (t.acc.includes('bangles')) {
    for (let i = 0; i < 3; i++) s += `<ellipse cx="0" cy="${y - 2 + i * 4}" rx="${b.fr1 + 3}" ry="2.4" fill="none" stroke="url(#${u}gold)" stroke-width="2"/>`;
  }
  return s;
}

// ---- playing cards (tiny SVG versions for hands and props) ---------------------

const SUIT_GLYPH = { S: '♠', H: '♥', D: '♦', C: '♣' };
const RANK_TXT = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

/**
 * A playing card centred at 0,0 (w x h). back=true draws the back design
 * (pattern `${u}cardBack`); otherwise rank + suit.
 */
export function cardMarkup(w, h, u, back, rank = 1, suit = 'S') {
  const r = w * 0.12;
  if (back) {
    return `<rect x="${f(-w / 2 + 1.2)}" y="${f(-h / 2 + 1.5)}" width="${w}" height="${h}" rx="${f(r)}" fill="#000" opacity=".22"/>` +
      `<rect x="${f(-w / 2)}" y="${f(-h / 2)}" width="${w}" height="${h}" rx="${f(r)}" fill="#fbf8f0" stroke="#7a6a5a" stroke-width=".5"/>` +
      `<rect x="${f(-w / 2 + w * 0.1)}" y="${f(-h / 2 + w * 0.1)}" width="${f(w * 0.8)}" height="${f(h - w * 0.2)}" rx="${f(r * 0.6)}" fill="url(#${u}cardBack)"/>` +
      `<rect x="${f(-w / 2 + w * 0.1)}" y="${f(-h / 2 + w * 0.1)}" width="${f(w * 0.8)}" height="${f(h - w * 0.2)}" rx="${f(r * 0.6)}" fill="none" stroke="#fff" stroke-width=".5" opacity=".6"/>`;
  }
  const red = suit === 'H' || suit === 'D';
  const ink = red ? '#c8102e' : '#16161c';
  const g = SUIT_GLYPH[suit];
  const fs = w * 0.26;
  let mid = '';
  if (rank >= 11) {
    // court card: a framed panel in the suit colour with a crowned letter
    mid = `<rect x="${f(-w * 0.27)}" y="${f(-h * 0.3)}" width="${f(w * 0.54)}" height="${f(h * 0.6)}" rx="1" fill="${red ? '#fde3c8' : '#dfe6f4'}" stroke="${ink}" stroke-width=".5"/>` +
      `<path d="M${f(-w * 0.15)},${f(-h * 0.12)}l${f(w * 0.05)},${f(-h * 0.1)}l${f(w * 0.05)},${f(h * 0.06)}l${f(w * 0.05)},${f(-h * 0.08)}l${f(w * 0.05)},${f(h * 0.08)}l${f(w * 0.05)},${f(-h * 0.06)}l${f(w * 0.05)},${f(h * 0.1)}Z" fill="#e8b830" stroke="#8a6a10" stroke-width=".3"/>` +
      `<text y="${f(h * 0.16)}" font-size="${f(w * 0.38)}" font-family="Georgia,serif" font-weight="700" text-anchor="middle" fill="${ink}">${RANK_TXT[rank]}</text>`;
  } else {
    mid = `<text y="${f(h * 0.15)}" font-size="${f(w * (rank === 1 ? 0.62 : 0.44))}" font-family="Georgia,serif" text-anchor="middle" fill="${ink}">${g}</text>`;
  }
  return `<rect x="${f(-w / 2 + 1.2)}" y="${f(-h / 2 + 1.5)}" width="${w}" height="${h}" rx="${f(r)}" fill="#000" opacity=".22"/>` +
    `<rect x="${f(-w / 2)}" y="${f(-h / 2)}" width="${w}" height="${h}" rx="${f(r)}" fill="url(#${u}cardFace)" stroke="#8a8070" stroke-width=".5"/>` +
    `<text x="${f(-w / 2 + w * 0.08)}" y="${f(-h / 2 + fs * 1.0)}" font-size="${f(fs)}" font-family="Georgia,serif" font-weight="700" fill="${ink}">${RANK_TXT[rank]}</text>` +
    `<text x="${f(-w / 2 + w * 0.08)}" y="${f(-h / 2 + fs * 1.9)}" font-size="${f(fs * 0.85)}" font-family="Georgia,serif" fill="${ink}">${g}</text>` +
    mid;
}

/** A squared-up deck seen from the front at a slight angle (n = thickness). */
function deckMarkup(w, h, u, n = 7) {
  let s = '';
  for (let i = n; i > 0; i--) s += `<rect x="${f(-w / 2 + i * 0.5)}" y="${f(-h / 2 + i * 0.9)}" width="${w}" height="${h}" rx="${f(w * 0.12)}" fill="${i % 2 ? '#f4efe4' : '#e2d9c8'}" stroke="#9a8e7c" stroke-width=".35"/>`;
  return s + cardMarkup(w, h, u, true);
}

// ---- hands ---------------------------------------------------------------------

/** One finger: polyline through pts with radius r (outline, fill, sheen, nail). */
function finger(pts, r, col, nail = true) {
  const d = 'M' + pts.map((p) => `${f(p[0])},${f(p[1])}`).join('L');
  const [a, b] = [pts[pts.length - 2], pts[pts.length - 1]];
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const nx = b[0] - Math.cos(ang) * r * 0.55, ny = b[1] - Math.sin(ang) * r * 0.55;
  return `<path d="${d}" stroke="${col.skinLine}" stroke-width="${f(r * 2 + 1.3)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" stroke="${col.skin}" stroke-width="${f(r * 2)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" stroke="${col.skinL}" stroke-width="${f(r * 0.7)}" fill="none" stroke-linecap="round" opacity=".5" transform="translate(${f(-r * 0.35)} 0)"/>` +
    (nail ? `<ellipse cx="${f(nx)}" cy="${f(ny)}" rx="${f(r * 0.62)}" ry="${f(r * 0.78)}" transform="rotate(${f(ang * 57.3 - 90)} ${f(nx)} ${f(ny)})" fill="${col.nailPolish || col.nail}" opacity=".92"/>` : '');
}

const PALM = 'M-9.5,-1C-12.5,6,-13,15,-10.5,22C-6,25.5,6,25.5,10.5,22C13,15,12.5,6,9.5,-1C5,-4,-5,-4,-9.5,-1Z';

/** The drink a character holds when sipping (drawn upright in the hand frame). */
function drinkInHand(t, col, u) {
  switch (t.drinkType) {
    case 'cocktail':
      return `<g transform="translate(0 16)"><path d="M-14,-10L14,-10L2,8V24H8V27H-8V24H-2V8Z" fill="url(#${u}glass)" stroke="#fff" stroke-opacity=".6" stroke-width=".8"/>` +
        `<path d="M-11,-7L11,-7L1,5H-1Z" fill="${col.drink}" opacity=".8"/><circle cx="10" cy="-11" r="4" fill="#d6203a"/><path d="M10,-11q4,-8,9,-10" stroke="#3a7a2a" stroke-width="1" fill="none"/></g>`;
    case 'champagne':
      return `<g transform="translate(0 6)"><path d="M-6,-6L6,-6L5,18Q0,22,-5,18Z" fill="url(#${u}glass)" stroke="#fff" stroke-opacity=".6" stroke-width=".8"/><path d="M-5,0L5,0L4.4,17Q0,20,-4.4,17Z" fill="#f6dc8a" opacity=".85"/>` +
        `<circle cx="-1" cy="8" r=".8" fill="#fff"/><circle cx="1.5" cy="12" r=".7" fill="#fff"/><path d="M0,21V36M-6,37H6" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/></g>`;
    case 'whisky':
      return `<g transform="translate(0 18)"><path d="M-12,-10H12L10,14H-10Z" fill="url(#${u}glass)" stroke="#fff" stroke-opacity=".6" stroke-width=".8"/><path d="M-11,0H11L10,13H-10Z" fill="#b86a1c" opacity=".85"/><rect x="-6" y="-6" width="9" height="8" rx="1.5" fill="#fff" opacity=".45" transform="rotate(12)"/></g>`;
    case 'coconut':
      return `<g transform="translate(0 20)"><ellipse rx="15" ry="14" fill="#6a4426"/><ellipse rx="15" ry="14" fill="url(#${u}clothShade)"/><ellipse cy="-10" rx="10" ry="3.2" fill="#f4efe2"/><path d="M4,-11L12,-30" stroke="#ff5a8a" stroke-width="2.4"/><path d="M-6,-12q-6,-10,4,-12q2,8,-4,12Z" fill="#ff6fa0"/></g>`;
    case 'teacup':
      return `<g transform="translate(0 20)"><path d="M-13,-8H13Q12,8,0,9Q-12,8,-13,-8Z" fill="url(#${u}cup)" stroke="#b8a890" stroke-width=".8"/><path d="M-13,-8H13" stroke="${t.accent || '#5a7ac8'}" stroke-width="1.6"/><ellipse cy="-8" rx="12" ry="2.4" fill="#a8642a"/><ellipse cy="11" rx="17" ry="3" fill="url(#${u}cup)" stroke="#b8a890" stroke-width=".6"/></g>`;
    default: {
      // a mug (coffee) — optionally with text on it
      const mc = t.mugColor || '#f4efe6';
      return `<g transform="translate(0 20)"><path d="M-12,-14H12V10Q12,14,8,14H-8Q-12,14,-12,10Z" fill="${mc}"/><path d="M-12,-14H12V10Q12,14,8,14H-8Q-12,14,-12,10Z" fill="url(#${u}clothShade)"/>` +
        `<ellipse cy="-14" rx="12" ry="2.6" fill="${shade(mc, -0.15)}"/><ellipse cy="-13.6" rx="10" ry="1.8" fill="#4a2612"/>` +
        (t.mugText ? `<text y="3" font-size="5.5" font-weight="800" text-anchor="middle" fill="${t.mugInk || '#c62828'}" font-family="system-ui,sans-serif">${t.mugText}</text>` : '') + `</g>`;
    }
  }
}

/**
 * All hand shapes for one hand. Returns markup with one <g data-p="hs-NAME">
 * per shape (drawn for the screen-right hand; the left one is mirrored).
 * Shapes: relax, open, point, fist, cards (fan of backs), showfan (faces),
 * deck, half (half a deck, for the riffle), card (one card pinched), cup,
 * wand (magician), chip (casino chip).
 */
export function buildHands(t, b, col, u) {
  const hs = b.hs;
  const rings = t.acc.includes('rings');
  const ring = (x, y) => (rings ? `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="1.8" fill="url(#${u}gold)"/>${t.gem ? `<circle cx="${x}" cy="${y - 0.5}" r="1.9" fill="${t.gem}" stroke="#fff" stroke-width=".4"/>` : ''}` : '');
  const glove = t.gloves;
  const c2 = glove ? { ...col, skin: glove, skinL: shade(glove, 0.3), skinD: shade(glove, -0.2), skinLine: shade(glove, -0.35), nail: glove, nailPolish: glove } : col;
  const palm = `<path d="${PALM}" fill="${glove || `url(#${u}handG)`}" stroke="${c2.skinLine}" stroke-width="1"/>` +
    `<path d="M-6,6l2,10M0,5v12M6,6l-1.5,10" stroke="${c2.skinD}" stroke-width=".9" opacity=".25" fill="none"/>`;
  const knuckles = `<path d="M-9,19q1.5,-2.5,3,0M-3.8,20q1.5,-2.5,3,0M1.6,20q1.5,-2.5,3,0M6.6,18.5q1.4,-2.3,2.8,0" stroke="${c2.skinD}" stroke-width=".9" fill="none" opacity=".45"/>`;
  const F = (pts, r, nail) => finger(pts, r, c2, nail);
  const shapes = {};
  shapes.relax = palm +
    F([[-7.5, 19], [-8.6, 30], [-7.6, 37]], 2.9) + F([[-2.4, 20], [-2.6, 32], [-1.8, 39]], 3) +
    F([[2.8, 20], [3.4, 31], [3.8, 37.5]], 2.8) + F([[7.8, 18], [9.4, 27], [9.8, 33]], 2.4) +
    F([[-9.5, 6], [-14, 16], [-12.4, 25]], 3.3) + knuckles + ring(-2.4, 26);
  // a fan of five cards, backs to the viewer, gripped from below
  let fan = '';
  for (let i = 0; i < 5; i++) fan += `<g transform="rotate(${(i - 2) * 12}) translate(0 -26)">${cardMarkup(22, 31, u, true)}</g>`;
  shapes.cards = `<g data-p="fan">${fan}</g>` + palm +
    F([[-9, 4], [-9.5, -3]], 2.9) + F([[-3.2, 5], [-3.2, -4]], 3) + F([[2.6, 5], [2.8, -3.5]], 2.9) + F([[8, 5], [8.6, -1]], 2.5) +
    F([[-10, 10], [-15, 4], [-15, -2]], 3.3) + ring(-3.2, 8);
  // showing off a winning hand: faces out, a wider fan
  const hand = [[1, 'S'], [13, 'H'], [12, 'D'], [11, 'C'], [10, 'H']];
  let sf = '';
  hand.forEach(([r, s], i) => { sf += `<g transform="rotate(${(i - 2) * 15}) translate(0 -34)">${cardMarkup(28, 40, u, false, r, s)}</g>`; });
  shapes.showfan = `<g>${sf}</g>` + palm +
    F([[-9, 4], [-9.5, -4]], 2.9) + F([[-3.2, 5], [-3.2, -5]], 3) + F([[2.6, 5], [2.8, -4.5]], 2.9) + F([[8, 5], [8.6, -2]], 2.5) +
    F([[-10, 10], [-15, 3], [-14, -4]], 3.3) + ring(-3.2, 8);
  shapes.deck = `<g transform="translate(0 26) rotate(90)">${deckMarkup(22, 31, u, 8)}</g>` + palm +
    F([[-7.5, 19], [-10, 26], [-8, 32]], 2.9) + F([[7.8, 18], [11, 24], [10, 30]], 2.4) + F([[-9.5, 6], [-4, 18], [2, 24]], 3.3) + knuckles + ring(-2.4, 24);
  shapes.half = `<g transform="translate(-2 24) rotate(82)">${deckMarkup(22, 31, u, 4)}</g>` + palm +
    F([[2.8, 20], [6, 26], [4, 31]], 2.8) + F([[7.8, 18], [11, 23], [10, 28]], 2.4) +
    F([[-9.5, 6], [-14, 14], [-15, 22]], 3.3) + knuckles + ring(-2.4, 24);
  shapes.card = palm +
    F([[2.8, 20], [4.4, 28], [2.6, 31]], 2.8, false) + F([[7.8, 18], [9.4, 25], [7.6, 29]], 2.4, false) +
    `<g transform="translate(-6 40) rotate(-14)">${cardMarkup(22, 31, u, true)}</g>` +
    F([[-7.5, 19], [-8.8, 29], [-8.4, 33]], 2.9) + F([[-2.4, 20], [-2.6, 30], [-1.4, 34]], 3) +
    F([[-9.5, 6], [-15, 16], [-14.6, 28]], 3.3) + knuckles + ring(-2.4, 25);
  shapes.open = `<path d="${PALM}" fill="${glove || col.palm}" stroke="${c2.skinLine}" stroke-width="1"/>` +
    `<path d="M-7,8q6,4,15,0M-8,14q8,3,16,-2M-4,4q-3,8,-1,18" stroke="${c2.skinD}" stroke-width=".9" fill="none" opacity=".4"/>` +
    F([[-8, 20], [-11, 32], [-12.5, 42]], 2.9, false) + F([[-2.6, 22], [-3, 35], [-3.2, 46]], 3, false) +
    F([[2.8, 21], [4.5, 33], [5.5, 43]], 2.8, false) + F([[8, 18], [11.5, 27], [13.5, 35]], 2.4, false) +
    F([[-10, 6], [-18, 13], [-23, 20]], 3.3, false) + ring(-3, 29);
  shapes.point = palm +
    F([[2.8, 20], [4.8, 25], [2.8, 28]], 2.8, false) + F([[7.8, 18], [9.6, 23], [7.4, 26]], 2.4, false) +
    F([[-2.4, 20], [-2.2, 26], [-4.4, 29]], 3, false) + F([[-7.5, 19], [-8.5, 34], [-9, 46]], 2.9) +
    F([[-9.5, 6], [-13, 15], [-6, 24]], 3.3) + knuckles + ring(-2.4, 24);
  shapes.fist = palm +
    F([[-7.5, 19], [-8, 25], [-5, 27]], 3, false) + F([[-2.4, 20], [-2.4, 26], [0.6, 28]], 3.1, false) +
    F([[2.8, 20], [3.2, 25.5], [5.6, 27]], 2.9, false) + F([[7.8, 18], [8.6, 23], [10, 24]], 2.5, false) +
    F([[-9.5, 6], [-12, 17], [-3, 22]], 3.3) + knuckles + ring(-2.4, 23);
  // the drink held from the side: the cup sits beside the palm, fingers wrapped across its front
  shapes.cup = `<g transform="translate(-27 -20) scale(1.15)">${drinkInHand(t, col, u)}</g>` +
    `<path d="${PALM}" fill="${glove || `url(#${u}handG)`}" stroke="${c2.skinLine}" stroke-width="1"/>` +
    F([[-6, 6], [-20, 6], [-27, 9]], 2.9) + F([[-6, 12], [-21, 12.5], [-28, 15]], 3) + F([[-5, 18], [-19, 19], [-25, 21]], 2.8) + F([[-4, 23], [-15, 24.5], [-20, 26]], 2.4) +
    F([[-8, 0], [-17, -5], [-24, -4]], 3.3) + ring(-14, 12);
  shapes.wand = `<g transform="translate(-2 22) rotate(-30)"><rect x="-2.6" y="-56" width="5.2" height="88" rx="2.4" fill="#121216"/><rect x="-2.6" y="-56" width="5.2" height="14" rx="2.4" fill="#f4f1ea"/><rect x="-2.6" y="20" width="5.2" height="12" rx="2.4" fill="#f4f1ea"/><path d="M-1,-40V18" stroke="#fff" stroke-width="1" opacity=".3"/></g>` +
    shapes.fist;
  shapes.chip = shapes.fist + `<g transform="translate(-3 34)"><ellipse rx="10" ry="4" fill="#111" opacity=".25" transform="translate(1 2)"/><ellipse rx="10" ry="4" fill="${t.accent || '#c62828'}"/><ellipse rx="10" ry="4" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 3"/><ellipse rx="5" ry="2" fill="#fff" opacity=".7"/></g>`;
  let s = '';
  for (const [name, m] of Object.entries(shapes)) {
    s += `<g data-p="hs-${name}" style="display:none" transform="scale(${f(hs)})">${m}</g>`;
  }
  return s;
}

// ---- accessories over the torso ------------------------------------------------

export function neckWear(t, b, col, u) {
  let s = '';
  if (t.acc.includes('lanyard')) {
    s += `<path d="M${HX - b.nw - 4},250L${HX - 6},344M${HX + b.nw + 4},250L${HX + 6},344" stroke="${t.lanyardColor || '#1e88e5'}" stroke-width="3.4" fill="none"/>`;
    s += `<g transform="translate(${HX} 366) rotate(-4)"><rect x="-17" y="-22" width="34" height="46" rx="3" fill="#fff" stroke="#9aa" stroke-width=".8"/><rect x="-17" y="-22" width="34" height="10" rx="3" fill="${t.lanyardColor || '#1e88e5'}"/>` +
      `<rect x="-12" y="-8" width="11" height="13" rx="1.5" fill="${col.skin}"/><circle cx="-6.5" cy="-4" r="3" fill="${col.hair}"/><path d="M2,-6h10M2,-2h8M-12,10h24M-12,14h18" stroke="#78909c" stroke-width="1.6"/><rect x="-4" y="-25" width="8" height="5" rx="1" fill="#b0bec5"/></g>`;
  }
  if (t.acc.includes('whistle')) {
    s += `<path d="M${HX - b.nw - 2},250Q${HX - 8},320,${HX + 4},330Q${HX + 14},320,${HX + b.nw + 2},250" stroke="${t.lanyardColor || '#fff'}" stroke-width="2.2" fill="none"/>`;
    s += `<g transform="translate(${HX + 4} 338) rotate(-20)"><rect x="-6" y="-5" width="20" height="10" rx="4" fill="url(#${u}gold)"/><circle cx="-4" cy="0" r="7" fill="url(#${u}gold)"/><circle cx="-4" cy="0" r="3" fill="#7a5a10"/></g>`;
  }
  if (t.badge) {
    s += `<g transform="translate(${HX - 52} 318)"><rect x="-22" y="-8" width="44" height="16" rx="3" fill="url(#${u}gold)" stroke="#7a5a10" stroke-width=".8"/>` +
      `<text y="4.2" font-size="10" font-weight="800" text-anchor="middle" fill="#3a2a0a" font-family="system-ui,sans-serif" letter-spacing=".5">${t.badge}</text></g>`;
  }
  if (t.acc.includes('stole')) {
    // a white fur stole draped around the shoulders (fluffy tufts)
    const R = rng(t.seed + 9);
    let tufts = '';
    for (let i = 0; i < 90; i++) {
      const k = R(), side = R() < 0.5 ? -1 : 1;
      const x = HX + side * (30 + k * (b.sw - 4)), y = 262 + Math.sin(k * 2.4) * 22 + R() * 26 + (k > 0.8 ? (k - 0.8) * 200 : 0);
      tufts += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(7 + R() * 7)}" fill="url(#${u}fur)"/>`;
    }
    s += tufts;
  }
  if (t.acc.includes('scarf')) {
    s += `<path d="M${HX - b.nw - 12},244C${HX - 20},270,${HX + 20},270,${HX + b.nw + 12},244L${HX + b.nw + 16},258C${HX + 20},288,${HX - 20},288,${HX - b.nw - 16},258Z" fill="${col.cloth2}"/><path d="M${HX + 6},268l-4,40l12,-4l6,6l2,-44Z" fill="${col.cloth2}"/><path d="M${HX + 6},268l-4,40l12,-4l6,6l2,-44Z" fill="url(#${u}clothShade)"/>`;
  }
  if (t.acc.includes('chain')) {
    s += `<path d="M${HX - b.nw - 6},250Q${HX - 10},300,${HX},302Q${HX + 10},300,${HX + b.nw + 6},250" stroke="url(#${u}gold)" stroke-width="3" fill="none" stroke-dasharray="3.2 1.3"/>`;
    s += `<g transform="translate(${HX} 312)"><rect x="-6" y="-9" width="12" height="20" rx="2.5" fill="#f8f2e4" stroke="url(#${u}gold)" stroke-width="1.6"/><path d="M-4,1h8" stroke="#555" stroke-width=".8"/><circle cy="-4.5" r="1.3" fill="#222"/><circle cx="-2" cy="5" r="1.1" fill="#222"/><circle cx="2" cy="7" r="1.1" fill="#222"/></g>`;
  }
  if (t.acc.includes('cross')) {
    s += `<path d="M${HX - b.nw - 2},252Q${HX},310,${HX + b.nw + 2},252" stroke="url(#${u}gold)" stroke-width="1.4" fill="none"/>`;
    s += `<path d="M${HX},288v18M${HX - 5},293h10" stroke="url(#${u}gold)" stroke-width="3" stroke-linecap="round"/>`;
  }
  if (t.acc.includes('pearls')) {
    for (let i = 0; i <= 18; i++) {
      const k = i / 18, x = HX - b.nw - 8 + k * (b.nw + 8) * 2, y = 252 + Math.sin(k * Math.PI) * 34;
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="3" fill="url(#${u}pearl)"/>`;
    }
  }
  if (t.acc.includes('suspenders')) {
    for (const sx of [-1, 1]) s += `<path d="M${HX + sx * 50},262L${HX + sx * 40},500" stroke="${col.cloth2}" stroke-width="9"/><path d="M${HX + sx * 50},262L${HX + sx * 40},500" stroke="#000" stroke-width="9" opacity=".15" stroke-dasharray="1 3"/>`;
  }
  if (t.acc.includes('medal')) {
    s += `<path d="M${HX - 16},250L${HX},300L${HX + 16},250" stroke="#c22" stroke-width="5" fill="none"/><circle cx="${HX}" cy="310" r="10" fill="url(#${u}gold)"/><path d="M${HX - 5},310h10M${HX},305v10" stroke="#8a6a1a" stroke-width="1.5"/>`;
  }
  return s;
}

export function hairFlower(t, g, col) {
  if (!t.acc.includes('flower')) return '';
  const x = HX - g.tw - 4, y = 108;
  let p = '';
  for (let i = 0; i < 5; i++) {
    const a = i * 72;
    p += `<ellipse cx="0" cy="-9" rx="7" ry="10" transform="rotate(${a})" fill="${col.flower}"/>`;
    p += `<path d="M0,-2L0,-15" transform="rotate(${a})" stroke="${shade(col.flower, -0.3)}" stroke-width=".8" opacity=".6"/>`;
  }
  return `<g transform="translate(${x} ${y}) rotate(-20)"><path d="M-8,10q-14,6,-20,-2q10,-6,20,2Z" fill="#2f7a3a"/>${p}<circle r="4" fill="${shade(col.flower, -0.35)}"/><path d="M0,0l6,-12" stroke="#f6d24a" stroke-width="1.4"/><circle cx="6" cy="-12" r="1.8" fill="#f6d24a"/></g>`;
}

/** Things standing on the table in front of the character (the drink is picked up by `sip`). */
export function tableProp(t, col, u) {
  const sh = (rx, y) => `<ellipse cx="0" cy="${y}" rx="${rx}" ry="${rx * 0.26}" fill="#000" opacity=".25"/>`;
  let s = '';
  switch (t.drinkType) {
    case 'cocktail':
      s = sh(20, 58) + `<path d="M-30,-8L30,-8L4,24V54H16V58H-16V54H-4V24Z" fill="url(#${u}glass)" stroke="#fff" stroke-opacity=".55"/>` +
        `<path d="M-25,-3L25,-3L2,20H-2Z" fill="${col.drink}" opacity=".85"/><path d="M-20,-3L-2,17" stroke="#fff" stroke-width="2" opacity=".35"/>` +
        `<circle cx="22" cy="-10" r="8" fill="#d6203a"/><circle cx="20" cy="-12" r="2.2" fill="#fff" opacity=".5"/><path d="M22,-17q6,-12,14,-14" stroke="#3a7a2a" stroke-width="1.6" fill="none"/>` +
        `<path d="M-6,-34L10,20" stroke="${col.accent}" stroke-width="2.6" stroke-linecap="round"/>`;
      return `<g transform="translate(334 432)"><g data-p="drink">${s}</g></g>`;
    case 'champagne':
      s = sh(14, 60) + `<path d="M-9,-30L9,-30L8,14Q0,20,-8,14Z" fill="url(#${u}glass)" stroke="#fff" stroke-opacity=".55"/><path d="M-8,-18L8,-18L7,13Q0,18,-7,13Z" fill="#f6dc8a" opacity=".85"/>` +
        `<path d="M0,18V56M-12,58H12" stroke="#fff" stroke-opacity=".7" stroke-width="2.4"/><circle cx="-2" cy="-2" r="1.2" fill="#fff"/><circle cx="2" cy="6" r="1" fill="#fff"/><circle cx="0" cy="-10" r=".9" fill="#fff"/>`;
      return `<g transform="translate(334 430)"><g data-p="drink">${s}</g></g>`;
    case 'whisky':
      s = sh(22, 30) + `<path d="M-20,-14H20L17,28H-17Z" fill="url(#${u}glass)" stroke="#fff" stroke-opacity=".55"/><path d="M-19,0H19L17,27H-17Z" fill="#b86a1c" opacity=".85"/>` +
        `<rect x="-10" y="-6" width="14" height="13" rx="2" fill="#fff" opacity=".45" transform="rotate(12)"/><path d="M-16,-10L-14,24" stroke="#fff" stroke-width="2.4" opacity=".35"/>`;
      return `<g transform="translate(330 454)"><g data-p="drink">${s}</g></g>`;
    case 'coconut':
      s = sh(26, 26) + `<ellipse rx="26" ry="24" fill="#6a4426"/><ellipse rx="26" ry="24" fill="url(#${u}clothShade)"/><path d="M-20,-6q10,8,22,2M-14,10q14,6,26,-4" stroke="#4a2c16" stroke-width="1.5" fill="none"/>` +
        `<ellipse cy="-17" rx="17" ry="5" fill="#f4efe2"/><path d="M6,-18L20,-52" stroke="#ff5a8a" stroke-width="3.2"/><path d="M-10,-20q-12,-16,6,-20q4,12,-6,20Z" fill="#ff6fa0"/><path d="M-6,-22q8,-12,16,-6q-8,6,-16,6Z" fill="#ffd34a"/>`;
      return `<g transform="translate(330 460)"><g data-p="drink">${s}</g></g>`;
    case 'teacup':
      s = sh(28, 16) + `<ellipse cy="12" rx="30" ry="7" fill="url(#${u}cup)" stroke="#b8a890"/><path d="M-20,-14H20Q19,10,0,11Q-19,10,-20,-14Z" fill="url(#${u}cup)" stroke="#b8a890"/>` +
        `<path d="M-20,-14H20" stroke="${t.accent || '#5a7ac8'}" stroke-width="2.4"/><path d="M-12,-2q4,-6,8,0q4,-6,8,0" stroke="${t.accent || '#5a7ac8'}" stroke-width="1.2" fill="none"/><ellipse cy="-14" rx="19" ry="3.6" fill="#a8642a"/>` +
        `<path d="M20,-8q12,0,10,9q-2,5,-12,4" stroke="#f3efe6" stroke-width="3" fill="none"/>` +
        `<g data-p="steam" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"><path d="M-6,-20q-6,-10,0,-18q6,-8,0,-18"/><path d="M6,-22q-6,-10,0,-18q6,-8,0,-16"/></g>`;
      return `<g transform="translate(330 468)"><g data-p="drink">${s}</g></g>`;
    case 'none':
      return '';
    default: {
      const mc = t.mugColor || '#f4efe6';
      s = sh(24, 22) + `<path d="M-20,-24H20V14Q20,22,12,22H-12Q-20,22,-20,14Z" fill="${mc}"/><path d="M-20,-24H20V14Q20,22,12,22H-12Q-20,22,-20,14Z" fill="url(#${u}clothShade)"/>` +
        `<path d="M20,-14q14,0,13,12q-1,10,-13,10" stroke="${mc}" stroke-width="5" fill="none"/><path d="M20,-14q14,0,13,12q-1,10,-13,10" stroke="#000" stroke-width="5" fill="none" opacity=".12"/>` +
        `<ellipse cy="-24" rx="20" ry="4.4" fill="${shade(mc, -0.15)}"/><ellipse cy="-23.5" rx="17" ry="3.2" fill="#4a2612"/>` +
        (t.latteArt ? `<path d="M-6,-24q6,-4,12,0q-6,3,-12,0Z" fill="#f2e2c4"/>` : '') +
        (t.mugText ? `<text y="2" font-size="8" font-weight="800" text-anchor="middle" fill="${t.mugInk || '#c62828'}" font-family="system-ui,sans-serif">${t.mugText}</text>` : '') +
        `<g data-p="steam" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"><path d="M-6,-30q-6,-10,0,-18q6,-8,0,-18"/><path d="M6,-32q-6,-10,0,-18q6,-8,0,-16"/></g>`;
      return `<g transform="translate(332 464)"><g data-p="drink">${s}</g></g>`;
    }
  }
}

/** A small spread of cards lying on the table (solitaire in progress), drawn in front of the waist. */
export function tableCards(u) {
  let s = '';
  const lay = [[-70, 0, -8, 1, 'H'], [-38, 4, 3, 13, 'S'], [-6, -2, -2, 12, 'H'], [26, 3, 6, 7, 'C']];
  for (const [x, y, r, rk, su] of lay) s += `<g transform="translate(${HX + x} ${468 + y}) rotate(${r}) scale(1 .62)">${cardMarkup(28, 40, u, false, rk, su)}</g>`;
  return s;
}
