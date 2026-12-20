// Dev preview for web/js/render/cardart.js
import { DECKS, BACKS, FELTS, faceCanvas, backCanvas, feltCanvas, cardThumb, backThumb, feltThumb, clearCardArtCache } from '../js/render/cardart.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const deckSel = $('deck'), viewSel = $('view'), sizeSel = $('size'), out = $('out'), stats = $('stats');
for (const d of DECKS) deckSel.add(new Option(`${d.name.en} / ${d.name.sv}`, d.id));
deckSel.value = params.get('deck') || 'classic';
viewSel.value = params.get('view') || 'grid';
if (params.get('size')) { if (![...sizeSel.options].some((o) => o.value === params.get('size'))) sizeSel.add(new Option(params.get('size'))); sizeSel.value = params.get('size'); }

const SUITS = ['S', 'H', 'D', 'C'];
const dpr = window.devicePixelRatio || 1;

function show(canvas, cssW, cls = 'card') {
  const c = document.createElement('canvas');
  c.width = canvas.width; c.height = canvas.height; c.className = cls;
  c.getContext('2d').drawImage(canvas, 0, 0);
  c.style.width = cssW + 'px';
  return c;
}
function item(el, label) { const d = document.createElement('div'); d.className = 'item'; d.append(el); if (label) d.append(label); return d; }
function h2(t) { const h = document.createElement('h2'); h.textContent = t; out.append(h); }

function render() {
  out.textContent = '';
  const deck = deckSel.value, view = viewSel.value, w = +sizeSel.value;
  const t0 = performance.now();
  if (view === 'grid') {
    clearCardArtCache();
    h2(`${deck}: 52 faces @ ${w}px`);
    const grid = document.createElement('div'); grid.className = 'grid';
    for (const s of SUITS) for (let r = 1; r <= 13; r++) grid.append(show(faceCanvas({ suit: s, rank: r }, deck, w * dpr), w));
    out.append(grid);
  } else if (view === 'sizes') {
    for (const sz of [40, 64, 96, 160, 256]) {
      h2(`${sz}px`);
      const row = document.createElement('div'); row.className = 'row';
      for (const c of [{ suit: 'S', rank: 1 }, { suit: 'H', rank: 10 }, { suit: 'D', rank: 7 }, { suit: 'C', rank: 11 }, { suit: 'H', rank: 12 }, { suit: 'S', rank: 13 }]) row.append(show(faceCanvas(c, deck, sz * dpr), sz));
      out.append(row);
    }
  } else if (view === 'courts') {
    h2(`${deck}: court cards`);
    const row = document.createElement('div'); row.className = 'row';
    for (const s of SUITS) for (const r of [11, 12, 13]) row.append(show(faceCanvas({ suit: s, rank: r }, deck, w * dpr), w));
    out.append(row);
  } else if (view === 'aces') {
    for (const d of DECKS) {
      const row = document.createElement('div'); row.className = 'row';
      for (const s of SUITS) row.append(show(faceCanvas({ suit: s, rank: 1 }, d.id, w * dpr), w));
      out.append(row);
    }
  } else if (view === 'decks') {
    for (const d of DECKS) {
      h2(`${d.name.en} / ${d.name.sv} (${d.id})`);
      const row = document.createElement('div'); row.className = 'row';
      for (const c of [{ suit: 'S', rank: 1 }, { suit: 'H', rank: 1 }, { suit: 'D', rank: 5 }, { suit: 'C', rank: 9 }, { suit: 'H', rank: 10 }, { suit: 'S', rank: 11 }, { suit: 'H', rank: 12 }, { suit: 'D', rank: 13 }, { suit: 'C', rank: 13 }])
        row.append(show(faceCanvas(c, d.id, w * dpr), w));
      out.append(row);
    }
  } else if (view === 'backs') {
    h2(`${BACKS.length} backs`);
    const row = document.createElement('div'); row.className = 'row';
    for (const b of BACKS) row.append(item(show(backCanvas(b.id, w * dpr), w), `${b.name.en} / ${b.name.sv}`));
    out.append(row);
  } else if (view === 'felts') {
    h2(`${FELTS.length} felts (tiled)`);
    const row = document.createElement('div'); row.className = 'row';
    for (const f of FELTS) {
      const d = document.createElement('div'); d.className = 'felt';
      const tile = feltCanvas(f.id, 256, 256);
      d.style.backgroundImage = `url(${tile.toDataURL()})`; d.style.backgroundSize = '128px 128px';
      row.append(item(d, `${f.id}: ${f.name.en} / ${f.name.sv}`));
    }
    out.append(row);
  } else if (view === 'thumbs') {
    h2('cardThumb');
    const r1 = document.createElement('div'); r1.className = 'row';
    for (const d of DECKS) r1.append(item(show(cardThumb(d.id, null, 64), 110, ''), d.name.en));
    out.append(r1);
    h2('backThumb / feltThumb');
    const r2 = document.createElement('div'); r2.className = 'row';
    for (const b of BACKS) r2.append(item(show(backThumb(b.id, 48), 48), ''));
    for (const f of FELTS) r2.append(item(show(feltThumb(f.id, 64), 64, ''), ''));
    out.append(r2);
  }
  const ms = performance.now() - t0;
  stats.textContent = `${ms.toFixed(0)} ms`;
  document.body.dataset.ms = ms.toFixed(1);
  document.body.dataset.ready = '1';
}

for (const el of [deckSel, viewSel, sizeSel]) el.addEventListener('change', () => {
  const p = new URLSearchParams({ deck: deckSel.value, view: viewSel.value, size: sizeSel.value });
  history.replaceState(null, '', '?' + p);
  render();
});
render();
