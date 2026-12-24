// Player settings, persisted in localStorage. Server defaults (from
// /api/config, i.e. the command line or config file) fill anything the player
// has not chosen yet.

const KEY = 'ss.settings.v1';

/** Logical actions and their default keys (two per action at most). */
export const DEFAULT_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  play: ['Space', 'Enter'],
  auto: ['KeyA'],
  deal: ['KeyD', 'Digit0'],
  undo: ['KeyZ', 'Backspace'],
  hint: ['KeyH'],
  finish: ['KeyE'],
  view: ['KeyV'],
  restart: ['KeyR'],
  menu: ['Escape', 'KeyP'],
  help: ['F1', 'Slash'],
  fullscreen: ['KeyF'],
  mute: ['KeyM'],
};

export const ACTIONS = Object.keys(DEFAULT_KEYS);

export const THEMES = {
  classic: { accent: '#3fbf6f', accent2: '#ffd75e', bg: '#08160e', panel: 'rgba(10,30,20,0.88)', text: '#f6f1e2' },
  royal: { accent: '#5d8bff', accent2: '#ffd36b', bg: '#070d22', panel: 'rgba(12,20,52,0.88)', text: '#eef2ff' },
  sunset: { accent: '#ff7a45', accent2: '#ffd166', bg: '#1d0c10', panel: 'rgba(44,16,22,0.88)', text: '#fff2e8' },
  ocean: { accent: '#19c3c9', accent2: '#ffe08a', bg: '#04191f', panel: 'rgba(6,36,44,0.88)', text: '#e9fdff' },
  neon: { accent: '#ff3fb4', accent2: '#35f0ff', bg: '#0c0520', panel: 'rgba(22,8,48,0.88)', text: '#f4ecff' },
  noir: { accent: '#d6b25c', accent2: '#f2e3b3', bg: '#0b0b0c', panel: 'rgba(16,16,18,0.92)', text: '#f4efe2' },
  contrast: { accent: '#ffff00', accent2: '#00ffff', bg: '#000000', panel: 'rgba(0,0,0,0.96)', text: '#ffffff' },
};

const DEFAULTS = {
  lang: '', // '' = from server / browser
  view: '3d',
  deck: 'classic',
  back: 'royal',
  felt: 'green',
  scene: 'auto', // 'auto' = the venue of the level
  theme: 'classic',
  accent: '',
  highlight: '#ffd75e',
  textScale: 1,
  quality: 'high',
  speed: 'normal', // card animation speed: slow | normal | fast
  tapMode: 'auto', // auto: a tap moves the card to its best spot; select: tap card, then tap target
  autoFinish: true,
  showTimer: true,
  showCharacter: true,
  cinematics: true,
  reducedMotion: false,
  leftHanded: false,
  music: 70,
  sfx: 80,
  muted: false,
  difficulty: 'normal',
  variant: 'klondike',
  rules: {}, // per variant: {variantId: {draw: 3, ...}}
  vegasBank: 0,
  name: '',
  keys: null, // null = DEFAULT_KEYS
};

let s = { ...DEFAULTS };
let autoLang = false; // the language follows the browser; never saved
const listeners = new Set();

export function loadSettings(server = {}) {
  const base = { ...DEFAULTS };
  if (server.defaultView) base.view = server.defaultView;
  if (server.defaultDeck) base.deck = server.defaultDeck;
  if (server.defaultBack) base.back = server.defaultBack;
  if (server.defaultFelt) base.felt = server.defaultFelt;
  if (server.defaultTheme && THEMES[server.defaultTheme]) base.theme = server.defaultTheme;
  if (server.defaultDifficulty) base.difficulty = server.defaultDifficulty;
  if (server.defaultVariant) base.variant = server.defaultVariant;
  if (typeof server.musicVolume === 'number') base.music = server.musicVolume;
  if (typeof server.sfxVolume === 'number') base.sfx = server.sfxVolume;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) base.reducedMotion = true;
  if (window.matchMedia && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 500) base.quality = 'medium';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { saved = {}; }
  s = { ...base, ...saved };
  autoLang = !s.lang;
  if (autoLang) {
    // the first of the browser's languages that the game has; else the server's default
    const nav = (navigator.languages || [navigator.language || '']).map((l) => l.slice(0, 2).toLowerCase());
    s.lang = nav.find((l) => l === 'en' || l === 'sv') || server.defaultLanguage || 'en';
  }
  return s;
}

export const settings = () => s;

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(autoLang ? { ...s, lang: '' } : s)); } catch { /* private mode */ }
}

export function setSetting(k, v) {
  s[k] = v;
  if (k === 'lang') autoLang = false;
  save();
  for (const fn of listeners) fn(k, v);
}

/** Remember a rule choice for one variant. */
export function setRule(variant, k, v) {
  const r = { ...(s.rules || {}) };
  r[variant] = { ...(r[variant] || {}), [k]: v === Infinity ? 'inf' : v };
  setSetting('rules', r);
}

export function rulesFor(variant) {
  const r = { ...((s.rules || {})[variant] || {}) };
  for (const k in r) if (r[k] === 'inf') r[k] = Infinity;
  return r;
}

export function resetSettings() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  s = { ...DEFAULTS, lang: s.lang };
  for (const fn of listeners) fn('*', null);
}

export function onSetting(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export const keys = () => ({ ...DEFAULT_KEYS, ...(s.keys || {}) });

/** Which action does this KeyboardEvent.code trigger? */
export function actionFor(code) {
  const k = keys();
  for (const a in k) if (k[a].includes(code)) return a;
  return null;
}

export function bindKey(action, code) {
  const k = JSON.parse(JSON.stringify(keys()));
  // a key belongs to one action only
  for (const a in k) k[a] = k[a].filter((c) => c !== code);
  k[action] = [code, ...(k[action] || []).filter((c) => c !== code)].slice(0, 2);
  setSetting('keys', k);
}

export function keyLabel(code) {
  if (!code) return '—';
  return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Arrow/, '')
    .replace(/^Left$/, '←').replace(/^Right$/, '→').replace(/^Up$/, '↑').replace(/^Down$/, '↓')
    .replace('Escape', 'Esc').replace('Space', 'Space').replace('Slash', '/').replace('Backspace', '⌫');
}

/** Apply the theme colours as CSS custom properties. */
export function applyTheme() {
  const th = THEMES[s.theme] || THEMES.classic;
  const r = document.documentElement.style;
  r.setProperty('--accent', s.accent || th.accent);
  r.setProperty('--accent2', th.accent2);
  r.setProperty('--bg', th.bg);
  r.setProperty('--panel', th.panel);
  r.setProperty('--text', th.text);
  r.setProperty('--hl', s.highlight || '#ffd75e');
  r.setProperty('--text-scale', String(s.textScale || 1));
  document.documentElement.dataset.theme = s.theme;
  document.documentElement.classList.toggle('reduced-motion', !!s.reducedMotion);
  document.documentElement.classList.toggle('left-handed', !!s.leftHanded);
}

export const animSpeed = () => ({ slow: 1.6, normal: 1, fast: 0.55 }[s.speed] || 1) * (s.reducedMotion ? 0.4 : 1);
