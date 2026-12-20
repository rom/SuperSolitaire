// Dev preview for the procedural scene backgrounds.
// URL params: ?scene=bar&night=1&q=high&table=1&thumbs=0
import { SCENES, createScene, sceneThumbnail } from '../js/art/scenes.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const canvas = $('scene');
const sel = $('sel');
for (const sc of SCENES) {
  const o = document.createElement('option');
  o.value = sc.id;
  o.textContent = `${sc.name.en} / ${sc.name.sv} (${sc.mood})`;
  sel.appendChild(o);
}
sel.value = params.get('scene') || SCENES[0].id;
$('night').checked = params.get('night') === '1';
$('q').value = params.get('q') || 'high';
$('tbl').checked = params.get('table') === '1';
$('table').style.display = $('tbl').checked ? 'block' : 'none';

let beatOn = false;
const t0 = performance.now();
const beat = () => (beatOn ? Math.pow(Math.max(0, Math.cos(((performance.now() - t0) / 500) * Math.PI)), 6) : 0);

let scene = null;
function make() {
  if (scene) scene.destroy();
  scene = createScene(sel.value, canvas, { night: $('night').checked, seed: 1, quality: $('q').value, beat });
  scene.resize(innerWidth, innerHeight, devicePixelRatio || 1);
  const u = new URL(location.href);
  u.searchParams.set('scene', sel.value);
  u.searchParams.set('night', $('night').checked ? '1' : '0');
  u.searchParams.set('q', $('q').value);
  history.replaceState(null, '', u);
}
sel.onchange = make;
$('night').onchange = make;
$('q').onchange = () => scene.setQuality($('q').value);
$('tbl').onchange = () => { $('table').style.display = $('tbl').checked ? 'block' : 'none'; };
$('beat').onchange = () => { beatOn = $('beat').checked; };
addEventListener('resize', () => scene.resize(innerWidth, innerHeight, devicePixelRatio || 1));
make();

if (params.get('thumbs') !== '0') {
  for (const sc of SCENES) {
    const c = sceneThumbnail(sc.id, 120, 68);
    c.title = sc.name.en;
    c.onclick = () => { sel.value = sc.id; make(); };
    $('thumbs').appendChild(c);
  }
}

let last = performance.now(), frames = 0, acc = 0;
function loop(now) {
  const dt = (now - last) / 1000;
  last = now;
  scene.update(dt);
  scene.render();
  frames++;
  acc += dt;
  if (acc > 0.5) {
    $('fps').textContent = `${Math.round(frames / acc)} fps`;
    frames = 0;
    acc = 0;
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
// for automated tests
window.__scene = () => scene;
