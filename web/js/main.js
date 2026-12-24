// Super Solitaire: boot, the frame loop and input routing.

import { loadLanguages, setLang, applyI18n, t, LANGS } from './i18n.js';
import { loadSettings, settings, setSetting, applyTheme, actionFor } from './settings.js';
import { getConfig } from './api.js';
import { setArcadeMode, inArcade } from './arcade.js';
import { app, resizeScene, toggleView, sheetOpen, preload3D, closeSheet } from './app.js';
import { mountFlags, showFlags } from './ui/langflags.js';
import { audio } from './audio/engine.js';
import { sfx } from './audio/sfx.js';
import { titleScreen, pauseMenu, helpScreen, stopDemo, toggleFullscreen, poke, isPauseOpen, switchLanguage } from './ui/screens.js';

const $ = (id) => document.getElementById(id);

async function boot() {
  const [config] = await Promise.all([getConfig(), loadLanguages()]);
  app.config = config;
  setArcadeMode(config.arcadeMode);
  loadSettings(config);
  setLang(settings().lang);
  applyI18n();
  applyTheme();
  document.documentElement.classList.toggle('in-arcade', inArcade());
  const a = audio();
  a.setMusicVolume(settings().music / 100);
  a.setSfxVolume(settings().sfx / 100);
  a.setMuted(!!settings().muted);
  if (settings().view === '3d') await preload3D();
  mountFlags(LANGS, (l) => { sfx('click'); switchLanguage(l); });
  showFlags(true);
  titleScreen();
  requestAnimationFrame(loop);
  setTimeout(() => $('boot').classList.add('done'), 150);
  setTimeout(() => $('boot').remove(), 900);
}

// ------------------------------------------------------------ frame loop
let last = performance.now();
let hidden = false;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!hidden) {
    if (app.scene && !app.cine) { app.scene.update(dt); app.scene.render(); }
    if (app.table && app.tableVisible) app.table.frame(dt);
    if (app.match) app.match.frame(dt);
    pollGamepads();
  }
  requestAnimationFrame(loop);
}

document.addEventListener('visibilitychange', () => {
  hidden = document.hidden;
  const a = audio();
  if (hidden) {
    a.suspend();
    if (app.match && !app.match.demo && !app.match.ended && !app.match.paused) pauseMenu();
  } else a.resume();
});

let resizeTimer = 0;
addEventListener('resize', () => {
  if (app.table && app.tableVisible) app.table.resize();
  if (app.match) app.match.refresh(false);
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resizeScene, 150);
});

// Audio unlocks itself on the first real gesture (see audio/engine.js).

// Sound cues from the films and the characters.
const CINE_SFX = {
  whoosh: ['whoosh'], pop: ['star'], clink: ['coin', { rate: 1.6 }], note: ['hint'], swat: ['place'], chime: ['foundation'],
  card: ['flip'], cascade: ['deal'], firework: ['star', { rate: 0.7 }], launch: ['whoosh', { rate: 1.3 }], boom: ['shuffle', { rate: 0.5, vel: 1 }],
  heartbeat: ['tick', { rate: 0.5 }], fanfare: ['levelup'], splash: ['whoosh', { rate: 0.6 }], applause: ['cheer'], reel: ['shuffle'],
  jackpot: ['coin'], thunk: ['place', { rate: 0.7 }], ding: ['foundation', { rate: 1.5 }], tick: ['tick'], bell: ['combo'],
  squawk: ['invalid', { rate: 1.6 }], buzz: ['invalid'], poof: ['whoosh', { rate: 1.8 }], lose: ['lose'], skip: ['click'], win: ['win'],
};
const CHAR_SFX = { clap: ['cheer', { vel: 0.4 }], cheer: ['cheer', { vel: 0.6 }], flick: ['flip'], riffle: ['shuffle'], bridge: ['shuffle', { rate: 1.2 }], slap: ['place'], grab: ['pickup'], release: ['place', { vel: 0.6 }] };
let cueCount = 0;
setInterval(() => { cueCount = 0; }, 250);
function cue(map, name) {
  const m = map[name];
  if (!m || ++cueCount > 6) return; // a burst of particles must not become a wall of noise
  sfx(m[0], m[1] || {});
}
addEventListener('ss-cine', (e) => cue(CINE_SFX, e.detail && e.detail.event));
addEventListener('ss-char', (e) => cue(CHAR_SFX, e.detail && e.detail.event));

// ------------------------------------------------------------ input routing
function focusables(root) {
  return [...root.querySelectorAll('button:not([disabled]), input, select, [tabindex="0"]')].filter((e) => e.offsetParent !== null);
}

function moveFocus(dir) {
  const root = $('screen');
  const list = focusables(root);
  if (!list.length) return;
  const i = list.indexOf(document.activeElement);
  const n = i < 0 ? 0 : (i + dir + list.length) % list.length;
  list[n].focus();
}

/** Dispatch a logical action from the keyboard or a gamepad. Returns true if used. */
function dispatch(action) {
  if (app.cine) return false; // cinematics handle their own skipping
  if (app.demo) { stopDemo(); return true; }
  poke();
  if (action === 'fullscreen') { toggleFullscreen(); return true; }
  if (action === 'mute') { const m = !settings().muted; setSetting('muted', m); audio().setMuted(m); return true; }
  // menus and sheets
  if (app.screen || sheetOpen()) {
    if (action === 'menu') {
      if (app.screen && app.screen.onBack) app.screen.onBack();
      else if (sheetOpen() && isPauseOpen()) { closeSheet(); app.match.pause(false); }
      return true;
    }
    if (action === 'up' || action === 'left') { if (!isTyping()) { moveFocus(-1); return true; } }
    if (action === 'down' || action === 'right') { if (!isTyping()) { moveFocus(1); return true; } }
    if (action === 'help' && app.screen && app.screen.name === 'title') { helpScreen(titleScreen); return true; }
    return false;
  }
  if (app.match && !app.match.ended) {
    if (action === 'menu' || action === 'help') { pauseMenu(); return true; }
    if (action === 'view') { toggleView(); return true; }
    if (action === 'restart') { app.match.restart && app.match.restart(); return true; }
    return app.match.onAction(action);
  }
  return false;
}

const isTyping = () => document.activeElement && document.activeElement.tagName === 'INPUT' && ['text', 'number'].includes(document.activeElement.type);

addEventListener('keydown', (e) => {
  if (app.captureKey) { e.preventDefault(); app.captureKey(e.code); return; }
  if (isTyping() && e.code !== 'Escape' && e.code !== 'Enter') return;
  // Enter / Space on a focused button keep their native click in menus
  const onButton = document.activeElement && document.activeElement.tagName === 'BUTTON';
  const action = actionFor(e.code);
  if (!action) { if (app.demo) stopDemo(); return; }
  if (action === 'play' && onButton && (app.screen || sheetOpen() || !app.match)) return;
  if (action === 'play' && onButton && app.match) document.activeElement.blur();
  if (dispatch(action)) e.preventDefault();
});

addEventListener('pointerdown', (e) => {
  poke();
  if (app.demo && !app.cine) { e.stopPropagation(); stopDemo(); }
}, { capture: true });

$('btn-menu').addEventListener('click', () => pauseMenu());
$('btn-view').addEventListener('click', () => toggleView());
$('btn-help').addEventListener('click', () => { pauseMenu(); });
$('btn-undo').addEventListener('click', () => app.match && app.match.undo());
$('btn-hint').addEventListener('click', () => app.match && app.match.hint());
$('btn-finish').addEventListener('click', () => app.match && app.match.autoFinish());
$('btn-reshuffle').addEventListener('click', () => app.match && app.match.reshuffle());

// ------------------------------------------------------------ gamepads
// Standard mapping: A=0 B=1 X=2 Y=3, Select=8, Start=9, D-pad 12-15, left stick axes 0/1.
// Inside the Arcade launcher (nativeGamepad: true) the game reads the pad itself.
const PAD = { 0: 'play', 1: 'deal', 2: 'undo', 3: 'hint', 9: 'menu', 8: 'view', 12: 'up', 13: 'down', 14: 'left', 15: 'right', 4: 'auto', 5: 'finish' };
const padState = new Map();
const repeat = new Map();
function pollGamepads() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const now = performance.now();
  for (const gp of pads) {
    if (!gp) continue;
    const prev = padState.get(gp.index) || {};
    const cur = {};
    for (const [b, act] of Object.entries(PAD)) cur[act] = cur[act] || !!gp.buttons[b]?.pressed;
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    if (ax < -0.6) cur.left = true;
    if (ax > 0.6) cur.right = true;
    if (ay < -0.6) cur.up = true;
    if (ay > 0.6) cur.down = true;
    for (const act in cur) {
      const key = gp.index + act;
      let fire = cur[act] && !prev[act];
      if (cur[act] && prev[act] && ['up', 'down', 'left', 'right'].includes(act) && now > (repeat.get(key) || Infinity)) fire = true;
      if (cur[act] && !prev[act]) repeat.set(key, now + 380);
      else if (fire) repeat.set(key, now + 110);
      if (!fire) continue;
      if (act === 'play' && (app.screen || sheetOpen()) && document.activeElement?.tagName === 'BUTTON' && !app.cine) document.activeElement.click();
      else if (act === 'deal' && (app.screen || sheetOpen()) && !app.cine) dispatch('menu');
      else dispatch(act);
    }
    padState.set(gp.index, cur);
  }
}

boot().catch((e) => {
  console.error(e);
  const b = $('boot');
  if (b) b.insertAdjacentHTML('beforeend', `<p style="text-align:center">${t('common.loading')} ✕ ${String(e.message || e)}</p>`);
});
