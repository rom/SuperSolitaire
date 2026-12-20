// Tileable table-cloth textures, generated per pixel with periodic noise.
import { makeCanvas, makeNoise, rng, hexToRgb } from './util.js';

export const FELT_LIST = [
  { id: 'green', name: { en: 'Green baize', sv: 'Grönt kortbordsfilt' }, color: '#1f6b3a', kind: 'felt' },
  { id: 'casino-blue', name: { en: 'Casino blue', sv: 'Kasinoblå' }, color: '#1d4f8a', kind: 'felt' },
  { id: 'burgundy', name: { en: 'Burgundy', sv: 'Vinröd' }, color: '#6e1a2a', kind: 'felt' },
  { id: 'charcoal', name: { en: 'Charcoal', sv: 'Koksgrå' }, color: '#2e3136', kind: 'felt' },
  { id: 'teal', name: { en: 'Teal', sv: 'Blågrön' }, color: '#11686a', kind: 'felt' },
  { id: 'purple-velvet', name: { en: 'Purple velvet', sv: 'Lila sammet' }, color: '#4a1f6b', kind: 'velvet' },
  { id: 'wood', name: { en: 'Oak table', sv: 'Ekbord' }, color: '#7a4f2a', kind: 'wood' },
  { id: 'sand', name: { en: 'Beach sand', sv: 'Strandsand' }, color: '#d6bd8a', kind: 'sand' },
  { id: 'marble', name: { en: 'Dark marble', sv: 'Mörk marmor' }, color: '#2a3138', kind: 'marble' },
  { id: 'denim', name: { en: 'Denim', sv: 'Denim' }, color: '#2c4a74', kind: 'denim' },
  { id: 'leather', name: { en: 'Club leather', sv: 'Klubbläder' }, color: '#5a3320', kind: 'leather' },
  { id: 'red', name: { en: 'Casino red', sv: 'Kasinoröd' }, color: '#8a1c22', kind: 'felt' },
];

const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

export function makeFeltTile(id, T) {
  const f = FELT_LIST.find((x) => x.id === id) || FELT_LIST[0];
  const cv = makeCanvas(T, T);
  const g = cv.getContext('2d');
  const img = g.createImageData(T, T);
  const d = img.data;
  const [br, bg, bb] = hexToRgb(f.color);
  const seed = id.length * 977 + id.charCodeAt(0);
  const n1 = makeNoise(seed, 4), n2 = makeNoise(seed + 1, 8), n3 = makeNoise(seed + 2, 16), n4 = makeNoise(seed + 3, 64);
  const r = rng(seed + 9);
  const TAU = Math.PI * 2;
  const fbm = (u, v) => n1(u * 4, v * 4) * 0.5 + n2(u * 8, v * 8) * 0.28 + n3(u * 16, v * 16) * 0.15 + n4(u * 64, v * 64) * 0.07;
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      const u = x / T, v = y / T;
      let R = br, G = bg, B = bb;
      const white = r() - 0.5;
      switch (f.kind) {
        case 'felt': {
          const m = (fbm(u, v) - 0.5) * 0.16 + white * 0.07 + (n4(u * 64, v * 64) - 0.5) * 0.06;
          R *= 1 + m; G *= 1 + m; B *= 1 + m;
          break;
        }
        case 'velvet': {
          const s = (n1(u * 4, v * 4) - 0.5) * 0.22 + (n2(u * 8, v * 8) - 0.5) * 0.12 + (n3(u * 16, v * 16) - 0.5) * 0.05;
          const m = s + white * 0.07;
          R = R * (1 + m) + Math.max(0, s) * 50; G *= 1 + m; B = B * (1 + m) + Math.max(0, s) * 60;
          break;
        }
        case 'wood': {
          const planks = 4; const pv = v * planks; const pi = Math.floor(pv); const pf = pv - pi;
          const off = ((pi * 0.37) % 1);
          const uu = (u + off) % 1;
          const wob = n1(uu * 4, pi * 1.7) * 0.9 + n2(uu * 8, pi * 2.3) * 0.25;
          const grain = Math.pow(Math.sin((pf * 5 + wob) * TAU) * 0.5 + 0.5, 3);
          const fine = Math.sin((pf * 46 + wob * 3 + n3(uu * 16, v * 16) * 0.6) * TAU) * 0.5 + 0.5;
          let m = -0.08 - grain * 0.2 + fine * 0.07 + white * 0.04 + (pi % 2 ? 0.05 : -0.03) + (n4(uu * 64, pf * 4) - 0.5) * 0.05;
          if (pf < 0.012 || pf > 0.988) m -= 0.45; // plank seam
          const sx = ((u + off * 2) % 0.5) / 0.5; if (sx < 0.004) m -= 0.4; // butt joint
          R *= 1 + m; G *= 1 + m * 1.05; B *= 1 + m * 1.1;
          break;
        }
        case 'sand': {
          const rip = Math.sin((v * 12 + n1(u * 4, v * 4) * 1.6) * TAU) * 0.5 + 0.5;
          let m = (rip - 0.5) * 0.08 + (fbm(u, v) - 0.5) * 0.1 + white * 0.16;
          if (r() < 0.02) m += (r() - 0.4) * 0.6; // grains of shell / dark grit
          R *= 1 + m; G *= 1 + m; B *= 1 + m * 1.1;
          break;
        }
        case 'marble': {
          const t = fbm(u, v) * 2.4;
          const vein = Math.abs(Math.sin((u * 2 + v * 2 + t) * Math.PI));
          const vv = Math.pow(1 - vein, 16) * 0.8;
          const vein2 = Math.pow(1 - Math.abs(Math.sin((u * 4 - v * 2 + t * 1.6) * Math.PI)), 40) * 0.6;
          const m = (fbm(u + 0.3, v) - 0.5) * 0.35 + white * 0.03;
          R = R * (1 + m) + vv * 150 + vein2 * 70; G = G * (1 + m) + vv * 150 + vein2 * 72; B = B * (1 + m) + vv * 140 + vein2 * 70;
          break;
        }
        case 'denim': {
          const tw = ((x + y) % 4) < 2 ? 0.1 : -0.08;
          const weft = ((x - y + T * 4) % 4) === 0 ? 0.04 : 0;
          const fade = (n1(u * 4, v * 4) - 0.5) * 0.3 + (n2(u * 8, v * 8) - 0.5) * 0.1;
          const m = tw + weft + fade + white * 0.1;
          R = R * (1 + m) + (white > 0.42 ? 50 : 0); G = G * (1 + m) + (white > 0.42 ? 50 : 0); B = B * (1 + m) + (white > 0.42 ? 55 : 0);
          break;
        }
        case 'leather': {
          const cell = n4(u * 64, v * 64); const c2 = n3(u * 16, v * 16);
          const pores = Math.abs(cell - 0.5) < 0.03 ? -0.18 : 0;
          const m = (c2 - 0.5) * 0.12 + (n1(u * 4, v * 4) - 0.5) * 0.14 + pores + white * 0.05;
          R *= 1 + m; G *= 1 + m; B *= 1 + m;
          break;
        }
        default: break;
      }
      const i = (y * T + x) * 4;
      d[i] = clamp(R); d[i + 1] = clamp(G); d[i + 2] = clamp(B); d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return cv;
}
