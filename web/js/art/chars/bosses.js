// Hand-crafted extras for the four challengers (bosses at levels 10, 20,
// 30 and 40): auras, capes, crowns, orbiting cards, sparkles, glowing eyes
// and table dressing. Each function returns markup strings for specific
// layers; animated nodes carry data-p attributes the rig drives
// (orbit, spark, pulse, glint, eyeglow, dove).

import { f, rng, shade } from './util.js';
import { HX } from './face.js';
import { cardMarkup } from './body.js';

/** 4-point star used for sparkles and glints. */
export const STAR = 'M0,-10L2,-2L10,0L2,2L0,10L-2,2L-10,0L-2,-2Z';

const sparkles = (spots, col = '#fff') => spots.map(([x, y], i) =>
  `<g data-p="spark" data-i="${i}" transform="translate(${x} ${y}) scale(0)"><path d="${STAR}" fill="${col}"/><circle r="2.2" fill="#fff"/></g>`).join('');

/** Cards that circle the character (placed by the rig every frame). */
function orbit(u, list, back = false) {
  return list.map(([r, s], i) => `<g data-p="orbit" data-i="${i}" data-n="${list.length}"><g transform="scale(1.5)">${cardMarkup(22, 31, u, back, r, s)}</g></g>`).join('');
}

function chipStack(x, y, n, colA, colB) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const c = i % 3 === 2 ? colB : colA;
    s += `<ellipse cx="${x}" cy="${y - i * 4.2 + 2}" rx="15" ry="5.5" fill="${shade(c, -0.4)}"/><ellipse cx="${x}" cy="${y - i * 4.2}" rx="15" ry="5.5" fill="${c}"/>` +
      `<ellipse cx="${x}" cy="${y - i * 4.2}" rx="15" ry="5.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="3.4 3.4" opacity=".85"/>`;
  }
  return s + `<ellipse cx="${x}" cy="${y - (n - 1) * 4.2}" rx="8" ry="2.6" fill="#fff" opacity=".4"/>`;
}

export function bossLayers(t, g, b, col, u) {
  const L = { aura: '', back: '', head: '', front: '', fx: '' };
  const url = (n) => `url(#${u}${n})`;
  const cape = (lining = true) =>
    (lining ? `<path d="M${HX - b.sw - 4},268C${HX - b.sw - 60},330,${HX - b.sw - 74},440,${HX - b.sw - 64},500L${HX + b.sw + 64},500C${HX + b.sw + 74},440,${HX + b.sw + 60},330,${HX + b.sw + 4},268Z" fill="${url('capeIn')}"/>` : '') +
    `<path d="M${HX - b.sw - 6},266C${HX - b.sw - 70},330,${HX - b.sw - 84},440,${HX - b.sw - 76},500L${HX - b.sw - 40},500C${HX - b.sw - 44},420,${HX - b.sw - 30},330,${HX - b.sw + 10},280Z" fill="${url('cape')}"/>` +
    `<path d="M${HX + b.sw + 6},266C${HX + b.sw + 70},330,${HX + b.sw + 84},440,${HX + b.sw + 76},500L${HX + b.sw + 40},500C${HX + b.sw + 44},420,${HX + b.sw + 30},330,${HX + b.sw - 10},280Z" fill="${url('cape')}"/>`;
  switch (t.boss) {
    case 'shark': {
      // a cool green-felt spotlight, aces circling like fins, a glint on the gold tooth
      L.aura = `<ellipse data-p="pulse" cx="${HX}" cy="230" rx="190" ry="210" fill="${url('halo')}"/>` +
        orbit(u, [[1, 'S'], [1, 'H'], [1, 'D'], [1, 'C']]);
      L.head = `<g data-p="glint" transform="translate(${HX + 7} ${g.mouthY + 1}) scale(0)"><path d="${STAR}" fill="#fffbe0"/></g>`;
      // an ace peeking from behind the visor band
      L.head += `<g transform="translate(${HX + 40} 98) rotate(28)">${cardMarkup(16, 22, u, false, 1, 'S')}</g>`;
      L.fx = sparkles([[120, 300], [290, 330], [200, 470]], '#bfffe8');
      break;
    }
    case 'roller': {
      L.aura = `<ellipse data-p="pulse" cx="${HX}" cy="220" rx="200" ry="220" fill="${url('halo')}"/>`;
      // rays of light behind like a casino marquee
      let rays = '';
      for (let i = 0; i < 16; i++) rays += `<path d="M${HX},230L${f(HX + Math.cos((i / 16) * Math.PI * 2) * 300 - 10)},${f(230 + Math.sin((i / 16) * Math.PI * 2) * 300)}L${f(HX + Math.cos((i / 16) * Math.PI * 2) * 300 + 10)},${f(230 + Math.sin((i / 16) * Math.PI * 2) * 300)}Z" fill="#ffe08a" opacity=".08"/>`;
      L.aura += `<g data-p="rays" transform="rotate(0 ${HX} 230)">${rays}</g>`;
      // a diamond tiara
      let tiara = `<path d="M${HX - g.tw - 2},102C${HX - 30},84,${HX + 30},84,${HX + g.tw + 2},102" stroke="${url('gold')}" stroke-width="4" fill="none"/>`;
      for (let i = 0; i < 9; i++) {
        const k = i / 8, x = HX - g.tw + k * g.tw * 2, y = 98 - Math.sin(k * Math.PI) * 14;
        const h = i === 4 ? 22 : i % 2 ? 9 : 13;
        tiara += `<path d="M${f(x - 4)},${f(y)}L${f(x)},${f(y - h)}L${f(x + 4)},${f(y)}Z" fill="${url('gold')}"/><circle cx="${f(x)}" cy="${f(y - h * 0.55)}" r="${i === 4 ? 4.6 : 2.2}" fill="#e8fbff" stroke="#9fd8ff" stroke-width=".6"/>`;
      }
      L.head = tiara;
      L.fx = sparkles([[150, 330], [250, 352], [200, 300], [110, 280], [292, 286], [200, 74], [148, 98], [254, 96]], '#fff6c8') +
        `<g>${chipStack(60, 478, 7, '#c62828', '#1e1e1e')}${chipStack(92, 486, 5, '#1565c0', '#f4f1ea')}${chipStack(76, 498, 9, '#2e7d32', '#f9a825')}</g>`;
      break;
    }
    case 'magician': {
      L.aura = `<ellipse data-p="pulse" cx="${HX}" cy="230" rx="200" ry="220" fill="${url('halo')}"/>` +
        orbit(u, [[12, 'H'], [1, 'S'], [7, 'D'], [13, 'C'], [3, 'H'], [11, 'S']]);
      L.back = cape(true) +
        // a stand-up collar behind the head
        `<path d="M${HX - 70},262C${HX - 112},226,${HX - 116},176,${HX - 98},140C${HX - 84},184,${HX - 58},214,${HX - 26},234ZM${HX + 70},262C${HX + 112},226,${HX + 116},176,${HX + 98},140C${HX + 84},184,${HX + 58},214,${HX + 26},234Z" fill="${url('capeIn')}" stroke="${url('cape')}" stroke-width="5"/>`;
      for (const s of [-1, 1]) L.head += `<circle data-p="eyeglow" cx="${HX + s * g.spacing}" cy="150" r="17" fill="${url('eyeGlow')}" opacity="0"/>`;
      L.fx = sparkles([[96, 220], [318, 210], [70, 380], [334, 360], [200, 30], [140, 46], [268, 40]], '#e6d0ff') +
        // a white dove peeking from behind the shoulder
        `<g data-p="dove" transform="translate(316 262)"><path d="M0,0C-10,-14,-4,-30,12,-30C22,-30,28,-22,26,-14L36,-12L26,-8C24,2,14,8,0,0Z" fill="#fbfbfb" stroke="#bbb" stroke-width=".8"/>` +
        `<path d="M4,-8C-10,-22,-26,-20,-30,-10C-20,-12,-10,-8,4,-4Z" fill="#f0f0f0" stroke="#bbb" stroke-width=".8"/><circle cx="16" cy="-22" r="1.6" fill="#111"/></g>`;
      break;
    }
    case 'queen': {
      // the Solitaire Grandmaster: an ermine-trimmed cape, a crown of cards and a royal orbit
      L.aura = `<ellipse data-p="pulse" cx="${HX}" cy="240" rx="210" ry="230" fill="${url('halo')}"/>` +
        orbit(u, [[13, 'S'], [13, 'H'], [13, 'D'], [13, 'C'], [12, 'S'], [12, 'H'], [12, 'D'], [12, 'C']]);
      const R = rng(41);
      // ermine trim: a soft white band down both cape edges with black tail tips
      let ermine = '';
      for (const sd of [-1, 1]) {
        const d = `M${HX + sd * (b.sw + 6)},266C${HX + sd * (b.sw + 70)},330,${HX + sd * (b.sw + 84)},440,${HX + sd * (b.sw + 76)},500`;
        ermine += `<path d="${d}" stroke="#d8d2c8" stroke-width="22" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#fbfaf6" stroke-width="17" fill="none" stroke-linecap="round"/>`;
        for (let i = 0; i < 7; i++) {
          const k = (i + 0.5) / 7, x = HX + sd * (b.sw + 6 + 74 * Math.sin(k * 1.9)), y = 270 + k * 226;
          ermine += `<path d="M${f(x + (R() - 0.5) * 6)},${f(y)}q-2,6,0,9q2,-3,0,-9Z" fill="#141414"/>`;
        }
      }
      L.back = cape(true) + ermine;
      let crown = '';
      const cards = [[-46, 12, 'C', -26], [-24, 13, 'D', -12], [0, 13, 'S', 0], [24, 13, 'H', 12], [46, 12, 'S', 26]];
      for (const [dx, r, su, rot] of cards) {
        crown += `<g transform="translate(${HX + dx} ${f(64 - (dx === 0 ? 12 : Math.abs(dx) === 24 ? 5 : 0))}) rotate(${rot * 0.5})">${cardMarkup(22, 32, u, false, r, su)}</g>`;
      }
      L.head = `<g>${crown}<path d="M${HX - 60},86C${HX - 30},74,${HX + 30},74,${HX + 60},86L${HX + 58},102C${HX + 30},92,${HX - 30},92,${HX - 58},102Z" fill="${url('gold')}" stroke="#7a5212" stroke-width="1"/>` +
        [-40, -14, 14, 40].map((dx, i) => `<path d="M${HX + dx},${86 - (Math.abs(dx) < 20 ? 3 : 1)}l-4,5l4,5l4,-5Z" fill="${['#e0182d', '#1d8bff', '#e0182d', '#1d8bff'][i]}" stroke="#fff3b0" stroke-width=".8"/>`).join('') + `</g>`;
      L.fx = sparkles([[140, 320], [260, 340], [200, 410], [120, 440], [290, 440], [200, 20], [120, 50], [280, 50], [80, 260], [320, 250]], '#ffe0f0');
      break;
    }
    default:
  }
  return L;
}
