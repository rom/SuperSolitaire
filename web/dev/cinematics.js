// Cinematics lab: play every film type and all 40 level-win endings.
// URL parameters (for automated screenshots):
//   ?type=levelWin&level=7[&ending=id|n]   start at once
//   &quick     quick-play win ("You won!", variant name, no level number)
//   &nostats   play without the stats panel
//   &lang=sv
import { playCinematic, ENDINGS } from '../js/art/cinematics.js';
import { setLang } from '../js/i18n.js';
import { characterForLevel } from '../js/art/characters.js';

const q = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const stage = $('stage');

// (the films carry their own {en, sv} text; the i18n dictionaries are not needed here)
if (q.get('lang')) $('lang').value = q.get('lang');
setLang($('lang').value);
$('lang').addEventListener('change', () => setLang($('lang').value));

const LEVEL_NAMES = [
  'Opening Hand', 'Poolside Patience', 'Midnight Blues', 'Sunday Solitaire', 'Coffee & Cards', 'Espresso Shot', 'Sandcastles',
];

function stats(level) {
  return $('stats').checked && !q.has('nostats')
    ? { score: 1200 + level * 340, time: 95 + level * 7, moves: 80 + level * 2, xpGained: 50 + level * 15, stamina: { from: level * 2, to: level * 2 + 2 }, strength: { from: level, to: level + 1 } }
    : undefined;
}

let busy = false;
async function play(spec) {
  if (busy) return;
  busy = true;
  document.body.classList.add('playing');
  const t0 = performance.now();
  $('log').textContent = `${spec.type} L${spec.level}${spec.ending ? ' ' + spec.ending : ''} …`;
  try {
    await playCinematic(stage, spec);
  } catch (err) {
    console.error(err);
  }
  $('log').textContent = `${spec.type} finished in ${((performance.now() - t0) / 1000).toFixed(1)} s`;
  document.body.classList.remove('playing');
  busy = false;
}

function specFor(type, level, ending) {
  const ch = characterForLevel(level);
  return {
    type, level, ending,
    title: LEVEL_NAMES[(level - 1) % 7],
    subtitle: { en: `Klondike at the ${ch.scene}`, sv: `Klondike på ${ch.scene}` },
    stats: stats(level),
  };
}

for (const b of document.querySelectorAll('[data-type]')) {
  b.addEventListener('click', () => play(specFor(b.dataset.type, +$('level').value || 1)));
}

const list = $('endings');
ENDINGS.forEach((e, i) => {
  const b = document.createElement('button');
  b.innerHTML = `<small>#${i + 1} · ${e.id}</small>`;
  b.append(`${e.name.en} / ${e.name.sv}`);
  b.addEventListener('click', () => play(specFor('levelWin', i + 1)));
  list.appendChild(b);
});

window.__ENDINGS = ENDINGS;
window.__ready = true;

if (q.get('type')) {
  const lvl = +q.get('level') || 1;
  const spec = specFor(q.get('type'), lvl, q.get('ending') || undefined);
  if (q.has('quick')) { spec.quick = true; spec.title = 'Klondike'; }
  play(spec);
}
