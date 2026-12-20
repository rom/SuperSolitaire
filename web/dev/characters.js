// Dev page: every character in a grid with buttons for every animation and mood.
// Click a character to play its next animation. ?only=id shows a single one,
// ?anim=name&t=sec plays an animation and pauses it at t (for screenshots).
import { ROSTER, ANIMATIONS, MOODS, createCharacter, portraitSVG, characterForLevel } from '../js/art/characters.js';
import { setLang, tr } from '../js/i18n.js';

const q = new URLSearchParams(location.search);
const grid = document.getElementById('grid');
let actors = [];

function build() {
  for (const a of actors) a.destroy();
  actors = [];
  grid.textContent = '';
  const size = +document.getElementById('size').value;
  document.documentElement.style.setProperty('--cw', `${size}px`);
  const table = document.getElementById('table').value === '1';
  const only = q.get('only');
  for (const c of ROSTER) {
    if (only && !only.split(',').includes(c.id)) continue;
    const fig = document.createElement('figure');
    fig.className = c.kind;
    const stage = document.createElement('div');
    stage.className = 'stage';
    const a = createCharacter(c.id, { table });
    stage.appendChild(a.el);
    const cap = document.createElement('figcaption');
    const lvls = [];
    for (let l = 1; l <= 40; l++) if (characterForLevel(l).id === c.id) lvls.push(l);
    cap.innerHTML = `<b></b> <small></small><small></small>`;
    cap.children[0].textContent = c.name;
    cap.children[1].textContent = `${tr(c.title)} · ${c.kind} · ${c.scene}`;
    cap.children[2].textContent = `levels: ${lvls.join(', ')}`;
    fig.append(stage, cap);
    grid.appendChild(fig);
    let i = 0;
    stage.addEventListener('click', () => a.play(ANIMATIONS[i++ % ANIMATIONS.length]));
    actors.push(a);
  }
}

const mk = (host, label, fn) => {
  const b = document.createElement('button');
  b.textContent = label;
  b.addEventListener('click', fn);
  document.getElementById(host).appendChild(b);
};
for (const an of ANIMATIONS) mk('anims', an, () => actors.forEach((a) => a.play(an)));
for (const m of MOODS) mk('moods', m, () => actors.forEach((a) => a.setMood(m)));
document.getElementById('say').addEventListener('click', () => actors.forEach((a) => a.say(a.quote('greet'))));
for (const id of ['table', 'size']) document.getElementById(id).addEventListener('change', build);
document.getElementById('lang').addEventListener('change', (e) => setLang(e.target.value));

document.getElementById('portraits').innerHTML = ROSTER.map((c) => portraitSVG(c.id, 96)).join('');
if (q.get('size')) document.getElementById('size').value = q.get('size');
if (q.get('notable')) document.getElementById('table').value = '';
build();

// screenshot helpers
window.__actors = actors;
if (q.get('mood')) actors.forEach((a) => a.setMood(q.get('mood')));
if (q.get('anim')) {
  const t = +(q.get('t') || 0.8);
  actors.forEach((a) => a.play(q.get('anim')));
  setTimeout(() => actors.forEach((a) => a.setPaused(true)), t * 1000);
}
window.__ready = true;
