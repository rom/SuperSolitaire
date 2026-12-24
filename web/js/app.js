// Shared application state and services: the background scene, the table
// renderers (2D / 3D), the host character, overlays and small effects.

import { createScene } from './art/scenes.js';
import { getBeat } from './audio/music.js';
import { createTable2D } from './render/table2d.js';
import { settings, setSetting } from './settings.js';
import { t } from './i18n.js';

export const app = {
  config: {},
  match: null, // the running game (game.js Match)
  screen: null, // {name, onBack?()}
  sceneId: null,
  scene: null,
  tables: { '2d': null, '3d': null },
  table: null,
  tableVisible: false,
  cine: null, // running cinematic {skip()}
  demo: false,
  captureKey: null,
};

const $ = (id) => document.getElementById(id);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtTime = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ------------------------------------------------------------ background scene
export function setScene(id, opts = {}) {
  if (settings().scene && settings().scene !== 'auto' && !opts.force) id = settings().scene;
  const key = id + (opts.night ? ':n' : '');
  if (app.sceneId === key && app.scene) return;
  if (app.scene) app.scene.destroy();
  const canvas = $('scene');
  try {
    app.scene = createScene(id, canvas, { night: !!opts.night, seed: opts.seed ?? 7, quality: settings().quality, beat: getBeat });
  } catch (e) {
    console.warn('scene failed', e);
    app.scene = null;
  }
  app.sceneId = key;
  resizeScene();
}

export function resizeScene() {
  if (!app.scene) return;
  // The backdrop is soft and mostly covered by the table: cap its pixel count
  // (about 1440p) so 4K TVs and high-DPI phones keep their frame rate.
  let dpr = Math.min(window.devicePixelRatio || 1, settings().quality === 'low' ? 1 : 2);
  const cap = settings().quality === 'high' ? 3.7e6 : 2.1e6;
  const px = innerWidth * innerHeight * dpr * dpr;
  if (px > cap) dpr *= Math.sqrt(cap / px);
  app.scene.resize(innerWidth, innerHeight, dpr);
}

// ------------------------------------------------------------ tables
let table3dModule = null;
export async function preload3D() {
  if (table3dModule !== null) return table3dModule;
  try { table3dModule = await import('./render/table3d.js'); } catch (e) { console.warn('3D unavailable', e); table3dModule = false; }
  return table3dModule;
}
export const has3D = () => !!table3dModule;

function tableOpts() {
  const s = settings();
  return {
    deck: s.deck, back: s.back, felt: s.felt,
    accent: s.highlight || getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
    reducedMotion: s.reducedMotion, maxDpr: s.quality === 'low' ? 1 : s.quality === 'medium' ? 1.5 : 2, quality: s.quality,
  };
}

function makeTable(view) {
  if (view === '3d' && table3dModule) {
    try { return table3dModule.createTable3D($('table3d'), tableOpts()); } catch (e) { console.warn(e); toast(t('error.webgl')); setSetting('view', '2d'); }
  }
  return createTable2D($('table2d'), tableOpts());
}

/** The renderer for the current view (created on first use). */
export function getTable() {
  const view = settings().view === '3d' && table3dModule ? '3d' : '2d';
  if (!app.tables[view]) app.tables[view] = makeTable(view);
  const b = app.tables[view];
  if (app.table !== b) {
    app.table = b;
    $('table2d').hidden = !(app.tableVisible && b.kind === '2d');
    $('table3d').hidden = !(app.tableVisible && b.kind === '3d');
    b.resize();
  }
  return b;
}

export function showTable(on) {
  app.tableVisible = on;
  const b = app.table;
  $('table2d').hidden = !(on && b && b.kind === '2d');
  $('table3d').hidden = !(on && b && b.kind === '3d');
  if (on && b) b.resize();
}

/** Push changed look settings (deck, back, felt...) to every live renderer. */
export function refreshTableOptions() {
  for (const k of ['2d', '3d']) if (app.tables[k]) app.tables[k].setOptions(tableOpts());
  if (app.match) app.match.refresh(false);
}

/** Switch 2D / 3D, also in the middle of a game. */
export async function toggleView() {
  const next = settings().view === '3d' ? '2d' : '3d';
  if (next === '3d') await preload3D();
  if (next === '3d' && !table3dModule) { toast(t('error.webgl')); return; }
  setSetting('view', next);
  getTable();
  showTable(app.tableVisible);
  if (app.match) app.match.attach(app.table);
  const btn = $('btn-view');
  if (btn) btn.textContent = next === '3d' ? '2D' : '3D';
}

// ------------------------------------------------------------ overlays
let sheetEl = null, sheetHtml = null;
/** A modal card over the game (pause, dialogs). html() gives its markup. Returns its element. */
export function showSheet(html, cls = '') {
  closeSheet();
  sheetEl = document.createElement('div');
  sheetEl.className = 'scr dim ' + cls;
  sheetHtml = html;
  sheetEl.innerHTML = html();
  $('screen').appendChild(sheetEl);
  const f = sheetEl.querySelector('button');
  if (f) setTimeout(() => f.focus({ preventScroll: true }), 30);
  return sheetEl;
}
export function closeSheet() { if (sheetEl) { sheetEl.remove(); sheetEl = null; } }
export const sheetOpen = () => !!sheetEl;
/** The open card in the language chosen now. */
export function redrawSheet() { if (sheetEl) retext(sheetEl, sheetHtml()); }

/** Put the texts of html (the same markup in another language) into el; its listeners stay. */
export function retext(el, html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const texts = (root) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), out = []; while (w.nextNode()) out.push(w.currentNode); return out; };
  const now = texts(tpl.content);
  texts(el).forEach((n, i) => { if (now[i]) n.nodeValue = now[i].nodeValue; });
}

export function toast(msg) {
  const d = document.createElement('div');
  d.textContent = msg;
  $('toast').appendChild(d);
  while ($('toast').children.length > 3) $('toast').firstChild.remove();
  setTimeout(() => d.remove(), 2700);
}

export function popAt(x, y, text, cls = '') {
  const d = document.createElement('div');
  d.className = 'pop ' + cls;
  d.textContent = text;
  d.style.left = x + 'px';
  d.style.top = y + 'px';
  $('fx').appendChild(d);
  setTimeout(() => d.remove(), 1500);
}

export function banner(text, small) {
  const d = document.createElement('div');
  d.className = 'banner' + (small ? ' small' : '');
  d.textContent = text;
  $('fx').appendChild(d);
  setTimeout(() => d.remove(), 2300);
}

const CONFETTI = ['#3fbf6f', '#ffd75e', '#ff5d5d', '#3fa7ff', '#ff3fb4', '#ffffff', '#ffa53d'];
export function confetti(n = 80) {
  if (settings().reducedMotion) n = Math.min(n, 20);
  const fx = $('fx');
  for (let i = 0; i < n; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.background = CONFETTI[i % CONFETTI.length];
    p.style.left = (Math.random() * 100) + 'vw';
    p.style.top = '-2vh';
    fx.appendChild(p);
    const dx = (Math.random() - 0.5) * 30, rot = Math.random() * 1080 - 540, dur = 2200 + Math.random() * 1800;
    p.animate([
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx}vw, ${95 + Math.random() * 10}vh) rotate(${rot}deg)`, opacity: 0.9 },
    ], { duration: dur, delay: Math.random() * 500, easing: 'cubic-bezier(.25,.6,.4,1)', fill: 'forwards' }).onfinish = () => p.remove();
  }
}
