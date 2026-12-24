// Menus and the campaign flow: title, campaign, level map, quick play,
// top 10, settings, help, pause and results. Each screen is plain HTML built
// from templates; user-supplied text always goes through esc().

import { t, tr, setLang, applyI18n, LANGS } from '../i18n.js';
import {
  settings, setSetting, setRule, rulesFor, resetSettings, keys, bindKey, keyLabel, ACTIONS, THEMES, applyTheme,
} from '../settings.js';
import {
  app, esc, retext, redrawSheet, setScene, showTable, getTable, toast, sleep, closeSheet, showSheet, confetti, preload3D,
  refreshTableOptions, toggleView, fmtTime,
} from '../app.js';
import { Match } from '../game.js';
import * as C from '../engine/campaign.js';
import { newGame } from '../engine/rules.js';
import { VARIANTS, FAMILIES, RULE_OPTIONS, optionKeys, defaultRules, variantById } from '../engine/variants.js';
import { winnableSeed } from '../engine/solver.js';
import { DECKS, BACKS, FELTS, faceCanvas, backCanvas, feltCanvas } from '../render/cardart.js';
import { SCENES, sceneThumbnail } from '../art/scenes.js';
import { flagSVG } from './flags.js';
import { ROSTER, createCharacter, portraitSVG, characterForLevel } from '../art/characters.js';
import { playCinematic, ENDINGS } from '../art/cinematics.js';
import { playMusic, stopMusic } from '../audio/music.js';
import { audio } from '../audio/engine.js';
import { sfx } from '../audio/sfx.js';
import { getScores, submitScore } from '../api.js';
import { inArcade, exitToArcade } from '../arcade.js';
import { HELP_TABS, helpBody } from './help.js';

const $ = (id) => document.getElementById(id);
const RUN_KEY = 'ss.run.v1';
const STATS_KEY = 'ss.stats.v1';

// ------------------------------------------------------------ screen plumbing
function mount(name, html, o = {}) {
  closeSheet();
  const root = $('screen');
  root.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'scr' + (o.dim ? ' dim' : '') + (o.cls ? ' ' + o.cls : '');
  el.innerHTML = typeof html === 'function' ? html() : html;
  root.appendChild(el);
  // after a change of language: the screen's own redraw, else new texts from html()
  const redraw = o.redraw || (() => retext(el, html()));
  app.screen = { name, el, redraw, onBack: o.onBack || null };
  el.addEventListener('click', (e) => { if (e.target.closest('button')) sfx('click'); });
  const first = el.querySelector('[autofocus], .btn.primary, button');
  if (first && !o.noFocus) setTimeout(() => first.focus({ preventScroll: true }), 30);
  return el;
}

export function clearScreen() {
  $('screen').innerHTML = '';
  app.screen = null;
}

/** Switch the language everywhere and rebuild what is on screen. */
export function switchLanguage(l) {
  setSetting('lang', l);
  setLang(l);
  applyI18n();
  $('hud-title').textContent = hudTitle();
  if (app.match) app.match.updateHud();
  if (app.screen) app.screen.redraw(); else redrawSheet();
}

function seg(name, options, value) {
  return `<div class="seg" data-seg="${name}" role="radiogroup">${options.map(([v, label]) => `<button type="button" role="radio" aria-checked="${String(v) === String(value)}" data-v="${esc(v)}" class="${String(v) === String(value) ? 'on' : ''}">${typeof label === 'object' ? label.html : esc(label)}</button>`).join('')}</div>`;
}

function wireSegs(el, onChange) {
  el.querySelectorAll('[data-seg]').forEach((s) => s.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    s.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); });
    onChange(s.dataset.seg, b.dataset.v);
  }));
}

function confirmBox(text) {
  return new Promise((resolve) => {
    const el = showSheet(() => `<div class="panel small"><p>${esc(text())}</p><div class="row end"><button class="btn ghost" data-no>${t('common.cancel')}</button><button class="btn primary" data-yes>${t('common.ok')}</button></div></div>`);
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-yes]')) { closeSheet(); resolve(true); }
      if (e.target.closest('[data-no]')) { closeSheet(); resolve(false); }
    });
  });
}

// ------------------------------------------------------------ storage
export function loadRun() {
  try { const r = JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); return r && !r.over ? r : null; } catch { return null; }
}
function saveRun(run) { try { localStorage.setItem(RUN_KEY, JSON.stringify(run)); } catch { /* ignore */ } }
function clearRun() { try { localStorage.removeItem(RUN_KEY); } catch { /* ignore */ } }

function loadStats() { try { return JSON.parse(localStorage.getItem(STATS_KEY) || '{}'); } catch { return {}; } }
function recordStat(variant, res) {
  const all = loadStats();
  const s = all[variant] || { played: 0, won: 0, best: 0, fastest: 0, streak: 0, bestStreak: 0 };
  s.played++;
  if (res.won) {
    s.won++;
    s.streak++;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    s.best = Math.max(s.best, res.score || 0);
    if (!s.fastest || res.seconds < s.fastest) s.fastest = res.seconds;
  } else s.streak = 0;
  all[variant] = s;
  try { localStorage.setItem(STATS_KEY, JSON.stringify(all)); } catch { /* ignore */ }
}

// ------------------------------------------------------------ cinematics
async function cinematic(spec) {
  if (!settings().cinematics && spec.type !== 'levelWin') return;
  app.cine = true;
  try {
    await playCinematic($('cine'), { deck: settings().deck, back: settings().back, reducedMotion: settings().reducedMotion, ...spec });
  } catch (e) {
    console.warn('cinematic failed', e);
  } finally {
    app.cine = null;
    $('cine').innerHTML = '';
  }
}

// ------------------------------------------------------------ host character
let host = null;
function showHost(id) {
  hideHost();
  if (!settings().showCharacter || !id) return;
  const box = $('host');
  try {
    host = createCharacter(id);
    host.id = id;
    box.innerHTML = '';
    box.appendChild(host.el);
    box.hidden = false;
    host.play('wave');
  } catch (e) { console.warn('character failed', e); host = null; }
}
function hideHost() {
  if (host) { try { host.destroy(); } catch { /* ignore */ } host = null; }
  const box = $('host');
  if (box) { box.innerHTML = ''; box.hidden = true; }
}

const REACT = {
  great: { anim: 'cheer', mood: 'excited', say: 'react.great' },
  invalid: { anim: 'shrug', mood: 'surprised', say: null },
  hint: { anim: 'point', mood: 'happy', say: 'react.hint' },
  stuck: { anim: 'facepalm', mood: 'worried', say: 'react.stuck' },
  idle: { anim: 'sip', mood: 'neutral', say: 'react.idle' },
  win: { anim: 'dance', mood: 'excited', say: 'react.win' },
  lose: { anim: 'facepalm', mood: 'sad', say: 'react.lose' },
};
let lastSay = 0;
function hostReact(kind) {
  if (!host) return;
  const r = REACT[kind];
  if (!r) return;
  try {
    host.setMood(r.mood);
    host.play(r.anim);
    const now = performance.now();
    if (r.say && now - lastSay > 6000) {
      lastSay = now;
      const ch = ROSTER.find((c) => c.id === host.id);
      const q = ch && ch.quotes && ch.quotes[kind === 'great' ? 'win' : kind];
      const arr = q ? (q[settings().lang] || q.en) : null;
      host.say(arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : t(r.say), 2600);
    }
  } catch { /* the character is decoration */ }
}

// ------------------------------------------------------------ game UI
let hudTitle = () => '';
function showGameUi(on, title = () => '') {
  $('game-ui').hidden = !on;
  if (on) {
    hudTitle = title;
    $('hud-title').textContent = title();
    $('btn-view').textContent = settings().view === '3d' ? '2D' : '3D';
  }
}

function endMatch() {
  if (app.match) { app.match.destroy(); app.match = null; }
  showTable(false);
  showGameUi(false);
  hideHost();
  $('demo-banner').hidden = true;
}

/**
 * Start a game on the table. Resolves with the result when the game ends
 * (won, lost, or quit with reason 'quit').
 */
function runGame({ st, mode, spec, title, characterId }) {
  return new Promise((resolve) => {
    endMatch();
    clearScreen();
    showGameUi(mode !== 'demo', title);
    $('demo-banner').hidden = mode !== 'demo';
    const table = getTable();
    showTable(true);
    const m = new Match({
      st, mode, spec,
      onEnd: (res) => resolve(res),
      onReact: hostReact,
    });
    m.quit = (reason = 'quit') => { if (!m.ended) { m.ended = true; resolve(m.result(false, reason)); } };
    m.restart = () => resolve({ restart: true });
    m.onStuck = () => stuckDialog(m);
    app.match = m;
    if (mode !== 'demo') showHost(characterId);
    m.attach(table);
    m.dealIn();
  });
}

function stuckDialog(m) {
  const el = showSheet(() => `<div class="panel small">
    <h3>${t('game.stuckTitle')}</h3><p>${t('game.stuckText')}</p>
    <div class="row end"><button class="btn" data-undo>${t('game.undo')}</button><button class="btn" data-restart>${t('game.restart')}</button><button class="btn primary" data-giveup>${t('game.giveUp')}</button></div></div>`);
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-undo]')) { closeSheet(); m.undo(); }
    if (e.target.closest('[data-restart]')) { closeSheet(); m.restart(); }
    if (e.target.closest('[data-giveup]')) { closeSheet(); m.lose('stuck'); }
  });
}

// ------------------------------------------------------------ title
let titleCycle = 0;
let demoIdleTimer = 0;
export function titleScreen() {
  endMatch();
  stopDemo(true);
  setScene(C.VENUES[titleCycle++ % C.VENUES.length], { seed: 3 });
  playMusic('title');
  const run = loadRun();
  const el = mount('title', `<div class="title-wrap">
    <h1 class="logo"><span>Super</span><em>Solitaire</em></h1>
    <p class="tagline">${t('title.tagline')}</p>
    <nav class="menu">
      ${run ? `<button class="btn primary big" data-a="continue">${t('title.continue', { n: run.level })}</button>` : ''}
      <button class="btn ${run ? '' : 'primary'} big" data-a="campaign">${t('title.campaign')}</button>
      <button class="btn big" data-a="quick">${t('title.quick')}</button>
      <button class="btn" data-a="top">${t('title.top10')}</button>
      <button class="btn" data-a="settings">${t('title.settings')}</button>
      <button class="btn" data-a="help">${t('title.help')}</button>
      <button class="btn" data-a="demo">${t('title.demo')}</button>
      ${inArcade() ? `<button class="btn ghost" data-a="arcade">${t('title.exitArcade')}</button>` : ''}
    </nav>
    <div class="title-foot"><small>${t('title.hint')}</small></div>
  </div>
  <div class="title-cast" aria-hidden="true">${C.VENUES.map((v) => { const c = ROSTER.find((r) => r.scene === v && r.kind === 'host'); return c ? `<div class="cast-p">${portraitSVG(c.id, 96)}</div>` : ''; }).join('')}</div>`, { cls: 'title', redraw: titleScreen });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'continue') mapScreen(loadRun());
    if (a === 'campaign') newCampaignScreen();
    if (a === 'quick') quickPlayScreen();
    if (a === 'top') topTenScreen(titleScreen);
    if (a === 'settings') settingsScreen(titleScreen);
    if (a === 'help') helpScreen(titleScreen);
    if (a === 'demo') startDemo();
    if (a === 'arcade') exitToArcade();
  });
  armDemoIdle();
  if (!titleScreen.introShown && settings().cinematics) {
    titleScreen.introShown = true;
    cinematic({ type: 'intro' }).then(() => { if (app.screen && app.screen.name === 'title') armDemoIdle(); });
  }
}

function armDemoIdle() {
  clearTimeout(demoIdleTimer);
  const secs = app.config.demoIdleSeconds ?? 60;
  if (!secs) return;
  demoIdleTimer = setTimeout(() => {
    if (app.screen && app.screen.name === 'title' && !app.cine && !app.match) startDemo();
  }, secs * 1000);
}
export function poke() { if (app.screen && app.screen.name === 'title') armDemoIdle(); }

// ------------------------------------------------------------ demo mode
let demoRound = 0;
export async function startDemo() {
  clearTimeout(demoIdleTimer);
  app.demo = true;
  while (app.demo) {
    const v = VARIANTS[(demoRound * 5 + 1) % VARIANTS.length];
    const lvl = (demoRound % C.LEVELS) + 1;
    demoRound++;
    setScene(C.sceneForLevel(lvl), { seed: lvl });
    playMusic(lvl - 1);
    const rules = { ...defaultRules(v), ...(v.suits ? { suits: 1 } : {}), autoplay: 'safe' };
    const seed = winnableSeed(v.id, rules, 1000 + demoRound * 31, { tries: 6, budget: 4000 });
    const st = newGame(v.id, rules, seed);
    $('demo-variant').textContent = tr(v.name);
    const res = await runGame({ st, mode: 'demo', spec: {}, title: () => tr(v.name) });
    if (!app.demo) return;
    if (res && res.won && settings().cinematics) {
      await cinematic({ type: 'levelWin', level: lvl, title: tr(v.name), subtitle: t('game.demo') });
    } else await sleep(1200);
  }
}

export function stopDemo(silent) {
  if (!app.demo) return;
  app.demo = false;
  if (app.match) app.match.quit('demo');
  endMatch();
  if (!silent) titleScreen();
}

// ------------------------------------------------------------ campaign
function newCampaignScreen() {
  const s = settings();
  let diff = s.difficulty;
  const el = mount('newrun', `<div class="panel sheet">
    <header><h2>${t('campaign.new')}</h2><button class="icon-btn" data-back aria-label="${t('common.back')}">✕</button></header>
    <div class="body">
      <div class="field"><label for="pname">${t('campaign.name')}</label><input id="pname" type="text" maxlength="16" autocomplete="nickname" value="${esc(s.name)}" placeholder="${t('campaign.namePh')}"></div>
      <div class="field"><span class="lbl">${t('common.difficulty')}</span>${seg('difficulty', C.DIFFICULTIES.map((d) => [d, t('diff.' + d)]), diff)}</div>
      <p class="diff-note" data-note>${t('diff.' + diff + '.note')}</p>
      ${loadRun() ? `<p class="warn">${t('campaign.overwrite')}</p>` : ''}
    </div>
    <footer><button class="btn ghost" data-back>${t('common.back')}</button><button class="btn primary" data-go>${t('campaign.start')}</button></footer></div>`, { dim: true, onBack: titleScreen, redraw: () => { setSetting('name', el.querySelector('#pname').value.trim()); newCampaignScreen(); } });
  wireSegs(el, (k, v) => { diff = v; setSetting('difficulty', v); el.querySelector('[data-note]').textContent = t('diff.' + v + '.note'); });
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-back]')) titleScreen();
    if (e.target.closest('[data-go]')) {
      const name = el.querySelector('#pname').value.trim() || t('campaign.defaultName');
      setSetting('name', name);
      const run = C.newRun(diff, name);
      saveRun(run);
      mapScreen(run);
    }
  });
}

function statBar(label, value, max, cls) {
  return `<div class="stat ${cls}"><span>${label}</span><b>${value}</b><i style="--p:${Math.min(1, value / max)}"></i></div>`;
}

export function mapScreen(run) {
  endMatch();
  if (!run) { titleScreen(); return; }
  setScene(C.sceneForLevel(run.level), { night: C.isBoss(run.level) });
  playMusic('menu');
  const rank = C.rankOf(run.stats.xp);
  const tiles = [];
  for (let l = 1; l <= C.LEVELS; l++) {
    const spec = C.levelSpec(l, run.difficulty, run.stats);
    const done = run.won.some((w) => w.level === l);
    const cur = l === run.level;
    const locked = l > run.level;
    tiles.push(`<button class="lvl ${done ? 'done' : ''} ${cur ? 'cur' : ''} ${locked ? 'locked' : ''} ${C.isBoss(l) ? 'boss' : ''} v-${spec.scene}" data-l="${l}" ${locked ? 'disabled' : ''} title="${esc(tr(spec.name))}">
      <span class="n">${l}</span><span class="vn">${esc(tr(variantById(spec.variant).name))}</span>${C.isBoss(l) ? '<span class="crown">♛</span>' : ''}${done ? '<span class="ok">✓</span>' : ''}</button>`);
  }
  const spec = C.levelSpec(run.level, run.difficulty, run.stats);
  const v = variantById(spec.variant);
  const ch = characterForLevel(run.level);
  const el = mount('map', `<div class="map-wrap">
    <header class="map-head">
      <button class="icon-btn" data-back aria-label="${t('common.back')}">←</button>
      <div><h2>${esc(run.name)} · ${t('diff.' + run.difficulty)}</h2><small>${esc(tr(rank.name))}</small></div>
      <div class="lives" aria-label="${t('campaign.lives')}">${'♥'.repeat(Math.max(0, run.lives))}</div>
      <div class="run-score">${t('common.score')} <b>${run.score.toLocaleString()}</b></div>
    </header>
    <div class="stats">
      ${statBar(t('stat.xp'), run.stats.xp, rank.next || run.stats.xp || 1, 'xp')}
      ${statBar(t('stat.stamina'), run.stats.stamina, 100, 'stamina')}
      ${statBar(t('stat.strength'), run.stats.strength, 100, 'strength')}
    </div>
    <div class="levels">${tiles.join('')}</div>
    <div class="next panel">
      <div class="next-portrait">${ch ? portraitSVG(ch.id, 120) : ''}</div>
      <div class="next-info">
        <h3>${t('campaign.level', { n: run.level })}: ${esc(tr(spec.name))}</h3>
        <p><b>${esc(tr(v.name))}</b> · ${esc(tr(SCENES.find((s) => s.id === spec.scene)?.name || spec.scene))}${spec.boss ? ` · <span class="boss-tag">${t('campaign.boss')}</span>` : ''}</p>
        <p class="small">${esc(tr(v.blurb))}</p>
        <p class="small">${spec.timeLimit ? t('campaign.timeLimit', { t: fmtTime(spec.timeLimit) }) + ' · ' : ''}${t('campaign.hintsUndos', { h: spec.hints === Infinity ? '∞' : spec.hints, u: spec.undos === Infinity ? '∞' : spec.undos })}</p>
        <p class="small">${t('campaign.ending')}: <i>${esc(tr(ENDINGS[spec.ending]?.name || ''))}</i></p>
      </div>
      <button class="btn primary big" data-play autofocus>${t('campaign.play')}</button>
    </div>
  </div>`, { onBack: titleScreen, cls: 'map', redraw: () => mapScreen(run) });
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-back]')) return titleScreen();
    if (e.target.closest('[data-play]')) return playLevel(run);
    const b = e.target.closest('[data-l]');
    if (b && +b.dataset.l < run.level) replayLevel(run, +b.dataset.l);
  });
}

function rulesSummary(st) {
  const r = st.rules;
  const parts = [];
  const keysShown = optionKeys(st.v);
  for (const k of keysShown) {
    if (k === 'scoring' || k === 'autoplay') continue;
    const o = RULE_OPTIONS[k];
    const lab = o.label ? tr(o.label(r[k])) : (typeof r[k] === 'boolean' ? (r[k] ? t('common.on') : t('common.off')) : String(r[k]));
    parts.push(`${tr(o.name)}: ${lab}`);
  }
  return parts.join(' · ');
}

async function prepareDeal(spec, seedBase) {
  let seed = seedBase >>> 0;
  if (spec.winnable) {
    showSheet(() => `<div class="panel small center"><div class="spinner"></div><p>${t('game.shuffling')}</p></div>`);
    sfx('shuffle');
    await sleep(60);
    seed = winnableSeed(spec.variant, spec.rules, seed, { tries: 10, budget: 5000 });
    closeSheet();
  }
  return seed;
}

/** Replaying an already won level: just for fun, no progress. */
async function replayLevel(run, level) {
  const spec = C.levelSpec(level, run.difficulty, run.stats);
  const seed = await prepareDeal(spec, (Math.random() * 2 ** 31) >>> 0);
  setScene(spec.scene, { night: spec.night, seed: level });
  playMusic(spec.music);
  const res = await runGame({ st: newGame(spec.variant, spec.rules, seed), mode: 'quick', spec, title: () => `${level}. ${tr(spec.name)}`, characterId: characterForLevel(level)?.id });
  endMatch();
  if (res.won) await cinematic({ type: 'levelWin', level, stats: { score: res.score, time: fmtTime(res.seconds), moves: res.moves } });
  mapScreen(run);
}

export async function playLevel(run) {
  const level = run.level;
  const spec = C.levelSpec(level, run.difficulty, run.stats);
  const ch = characterForLevel(level);
  setScene(spec.scene, { night: spec.night, seed: level });
  clearScreen();
  playMusic(spec.music);
  await cinematic({ type: spec.boss ? 'bossIntro' : 'levelIntro', level, title: tr(spec.name), subtitle: tr(variantById(spec.variant).name) });
  const seed = await prepareDeal(spec, ((run.startedAt / 1000) ^ (level * 2654435761)) >>> 0);
  const st = newGame(spec.variant, spec.rules, seed);
  const res = await runGame({ st, mode: 'campaign', spec, title: () => `${t('campaign.level', { n: level })} · ${tr(spec.name)}`, characterId: ch?.id });
  if (res.restart) return playLevel(run);
  endMatch();
  if (res.reason === 'quit') return mapScreen(run);
  recordStat(spec.variant, res);
  if (res.won) {
    const gains = C.winLevel(run, res);
    saveRun(run);
    sfx('levelup');
    await cinematic({
      type: 'levelWin', level, title: tr(spec.name),
      stats: { score: gains.points, time: fmtTime(res.seconds), moves: res.moves, xpGained: gains.xp,
        stamina: { from: run.stats.stamina - gains.stamina, to: run.stats.stamina }, strength: { from: run.stats.strength - gains.strength, to: run.stats.strength } },
    });
    await levelResult(run, gains, res, spec);
    if (run.finished) {
      await cinematic({ type: 'finale', level: C.LEVELS, stats: { score: run.score } });
      return finishRun(run, true);
    }
    return mapScreen(run);
  }
  const over = C.loseLevel(run);
  saveRun(run);
  await cinematic({ type: 'levelLose', level, subtitle: t('lose.' + (res.reason || 'stuck')) });
  if (over) {
    await cinematic({ type: 'gameOver', level, stats: { score: run.score } });
    return finishRun(run, false);
  }
  toast(t('campaign.lifeLost', { n: run.lives }));
  return mapScreen(run);
}

function levelResult(run, gains, res, spec) {
  return new Promise((resolve) => {
    confetti(60);
    const rank = C.rankOf(run.stats.xp);
    const el = mount('result', () => `<div class="panel sheet result">
      <header><h2>${t('result.won')}</h2></header>
      <div class="body">
        <p class="big-score">+${gains.points.toLocaleString()}</p>
        <table class="kv">
          <tr><td>${t('common.time')}</td><td>${fmtTime(res.seconds)}${spec.timeLimit ? ' / ' + fmtTime(spec.timeLimit) : ''}</td></tr>
          <tr><td>${t('common.moves')}</td><td>${res.moves}</td></tr>
          <tr><td>${t('stat.xp')}</td><td>+${gains.xp} → ${run.stats.xp.toLocaleString()} (${esc(tr(rank.name))})</td></tr>
          <tr><td>${t('stat.stamina')}</td><td>+${gains.stamina} → ${run.stats.stamina}</td></tr>
          <tr><td>${t('stat.strength')}</td><td>+${gains.strength} → ${run.stats.strength}</td></tr>
          ${gains.life ? `<tr><td>${t('campaign.lives')}</td><td>+1 ♥</td></tr>` : ''}
          ${gains.flawless ? `<tr><td colspan="2" class="gold">${t('result.flawless')}</td></tr>` : ''}
          ${gains.fast ? `<tr><td colspan="2" class="gold">${t('result.fast')}</td></tr>` : ''}
        </table>
      </div>
      <footer><button class="btn primary" data-ok autofocus>${t('common.continue')}</button></footer></div>`, { dim: true, onBack: () => resolve() });
    el.addEventListener('click', (e) => { if (e.target.closest('[data-ok]')) resolve(); });
  });
}

async function finishRun(run, victory) {
  run.over = true;
  clearRun();
  const entry = {
    name: run.name, score: run.score, level: Math.min(C.LEVELS, run.won.length ? Math.max(...run.won.map((w) => w.level)) : 1),
    difficulty: run.difficulty, variant: 'campaign', xp: run.stats.xp, durationSec: Math.max(1, Math.round(run.totalSeconds)),
  };
  if (entry.durationSec < 20 * entry.level) entry.durationSec = 20 * entry.level;
  const res = await submitScore(entry);
  if (res.rank && res.rank <= 10) { sfx('cheer'); toast(t('top.ranked', { n: res.rank })); }
  topTenScreen(titleScreen, run.difficulty, { highlight: res.rank, victory });
}

// ------------------------------------------------------------ quick play
let quickSel = null;
export function quickPlayScreen() {
  endMatch();
  const s = settings();
  const vid = quickSel || s.variant;
  const v = variantById(vid);
  const rules = { ...defaultRules(v), ...rulesFor(v.id) };
  const opts = optionKeys(v);
  const stats = loadStats()[v.id];
  const fams = Object.keys(FAMILIES);
  const el = mount('quick', `<div class="panel sheet wide">
    <header><h2>${t('quick.title')}</h2><button class="icon-btn" data-back aria-label="${t('common.back')}">✕</button></header>
    <div class="body quick">
      <div class="variant-list" role="listbox" aria-label="${t('quick.variant')}">
        ${fams.map((f) => `<h4>${esc(tr(FAMILIES[f]))}</h4>${VARIANTS.filter((x) => x.family === f).map((x) => `<button class="vitem ${x.id === v.id ? 'on' : ''}" data-v="${x.id}" role="option" aria-selected="${x.id === v.id}"><span>${esc(tr(x.name))}</span><small>${'★'.repeat(Math.min(5, Math.ceil(x.difficulty / 1.2)))}</small></button>`).join('')}`).join('')}
      </div>
      <div class="variant-detail">
        <h3>${esc(tr(v.name))}</h3>
        <p>${esc(tr(v.blurb))}</p>
        ${stats ? `<p class="small">${t('quick.stats', { p: stats.played, w: stats.won, pct: Math.round((100 * stats.won) / Math.max(1, stats.played)), best: stats.best, fast: stats.fastest ? fmtTime(stats.fastest) : '—' })}</p>` : ''}
        <h4>${t('quick.rules')}</h4>
        ${opts.map((k) => {
          const o = RULE_OPTIONS[k];
          return `<div class="field"><span class="lbl">${esc(tr(o.name))}</span>${seg('r:' + k, o.values.map((val) => [val === Infinity ? 'inf' : String(val), o.label ? tr(o.label(val)) : (typeof val === 'boolean' ? (val ? t('common.on') : t('common.off')) : String(val))]), rules[k] === Infinity ? 'inf' : String(rules[k]))}</div>`;
        }).join('')}
        <div class="field"><span class="lbl">${t('quick.venue')}</span>${seg('venue', [['auto', t('quick.venueRandom')], ...SCENES.map((x) => [x.id, tr(x.name)])], s.quickVenue || 'auto')}</div>
        <div class="field"><label for="seed">${t('quick.deal')}</label><div class="row"><input id="seed" type="text" inputmode="numeric" maxlength="10" placeholder="${t('quick.random')}"><button class="btn ghost" data-help-v>${t('title.help')}</button></div></div>
      </div>
    </div>
    <footer><button class="btn ghost" data-back>${t('common.back')}</button><button class="btn primary" data-go>${t('quick.play')}</button></footer></div>`, { dim: true, onBack: titleScreen, cls: 'quick-scr', redraw: () => { const seed = el.querySelector('#seed').value; quickPlayScreen(); $('seed').value = seed; } });
  wireSegs(el, (k, val) => {
    if (k.startsWith('r:')) {
      const key = k.slice(2);
      let x = val;
      if (val === 'inf') x = Infinity;
      else if (val === 'true' || val === 'false') x = val === 'true';
      else if (/^\d+$/.test(val)) x = +val;
      setRule(v.id, key, x);
    }
    if (k === 'venue') setSetting('quickVenue', val);
  });
  el.querySelector('.variant-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    quickSel = b.dataset.v;
    setSetting('variant', quickSel);
    quickPlayScreen();
    setTimeout(() => { const n = $('screen').querySelector(`.vitem[data-v="${quickSel}"]`); if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); } }, 40);
  });
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-back]')) titleScreen();
    if (e.target.closest('[data-help-v]')) helpScreen(quickPlayScreen, 'variants', v.id);
    if (e.target.closest('[data-go]')) {
      const raw = el.querySelector('#seed').value.trim();
      const seed = /^\d+$/.test(raw) ? +raw % 2 ** 31 : (Math.random() * 1e6) | 0;
      playQuick(v.id, seed);
    }
  });
}

export async function playQuick(variantId, seed) {
  const v = variantById(variantId);
  const rules = { ...defaultRules(v), ...rulesFor(v.id) };
  const venue = settings().quickVenue && settings().quickVenue !== 'auto' ? settings().quickVenue : C.VENUES[seed % C.VENUES.length];
  setScene(venue, { seed });
  playMusic(C.VENUES.indexOf(venue) + 7 * (seed % 5));
  const host = ROSTER.find((c) => c.scene === venue && c.kind === 'host');
  const st = newGame(v.id, rules, seed);
  const res = await runGame({ st, mode: 'quick', spec: { hints: Infinity, undos: Infinity }, title: () => `${tr(v.name)} · #${seed}`, characterId: host?.id });
  if (res.restart) return playQuick(variantId, seed);
  endMatch();
  if (res.reason === 'quit') return quickPlayScreen();
  recordStat(v.id, res);
  if (res.won) await cinematic({ type: 'levelWin', quick: true, level: (seed % C.LEVELS) + 1, title: tr(v.name), stats: { score: res.score, time: fmtTime(res.seconds), moves: res.moves } });
  const el = mount('qresult', () => `<div class="panel small">
    <h3>${res.won ? t('result.won') : t('result.lost')}</h3>
    <table class="kv"><tr><td>${t('common.score')}</td><td>${res.score}</td></tr><tr><td>${t('common.time')}</td><td>${fmtTime(res.seconds)}</td></tr><tr><td>${t('common.moves')}</td><td>${res.moves}</td></tr>
    <tr><td>${t('result.cards')}</td><td>${res.foundation} / ${res.total}</td></tr></table>
    <div class="row end"><button class="btn" data-menu>${t('common.menu')}</button><button class="btn" data-same>${t('quick.same')}</button><button class="btn primary" data-new autofocus>${t('quick.new')}</button></div></div>`, { dim: true, onBack: quickPlayScreen });
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-menu]')) quickPlayScreen();
    if (e.target.closest('[data-same]')) playQuick(variantId, seed);
    if (e.target.closest('[data-new]')) playQuick(variantId, (Math.random() * 1e6) | 0);
  });
}

// ------------------------------------------------------------ top 10
export async function topTenScreen(back, diff = 'all', o = {}) {
  const tabs = ['all', ...C.DIFFICULTIES];
  const el = mount('top', `<div class="panel sheet">
    <header><h2>${o.victory ? t('top.victory') : t('top.title')}</h2><button class="icon-btn" data-back aria-label="${t('common.back')}">✕</button></header>
    <div class="body"><div class="tabs">${tabs.map((k) => `<button data-tab="${k}" class="${k === diff ? 'on' : ''}">${k === 'all' ? t('top.all') : t('diff.' + k)}</button>`).join('')}</div>
    <div data-list><div class="spinner"></div></div></div>
    <footer><button class="btn primary" data-back>${t('common.ok')}</button></footer></div>`, { dim: true, onBack: back, redraw: () => topTenScreen(back, diff, o) });
  el.addEventListener('click', (e) => {
    const tb = e.target.closest('[data-tab]');
    if (tb) topTenScreen(back, tb.dataset.tab);
    if (e.target.closest('[data-back]')) back();
  });
  const { entries, offline } = await getScores(diff);
  const list = el.querySelector('[data-list]');
  if (!list) return;
  list.innerHTML = entries.length ? `<ol class="top10">${entries.slice(0, 10).map((x, i) => `<li class="${o.highlight === i + 1 ? 'me' : ''}"><span class="pos">${i + 1}</span><span class="nm">${esc(x.name)}</span><span class="sc">${Number(x.score).toLocaleString()}</span><small>${t('diff.' + x.difficulty)} · ${t('top.level', { n: x.level })}${x.date ? ' · ' + esc(String(x.date).slice(0, 10)) : ''}</small></li>`).join('')}</ol>` : `<p>${t('top.empty')}</p>`;
  if (offline) list.insertAdjacentHTML('beforeend', `<p class="small">${t('top.offline')}</p>`);
}

// ------------------------------------------------------------ settings
const thumbCache = new Map();
function thumb(kind, id) {
  const k = kind + id;
  if (thumbCache.has(k)) return thumbCache.get(k);
  let url = '';
  try {
    let c;
    if (kind === 'deck') c = faceCanvas({ suit: 'H', rank: 12, faceUp: true }, id, 72);
    else if (kind === 'back') c = backCanvas(id, 72);
    else if (kind === 'felt') c = feltCanvas(id, 96, 64);
    else if (kind === 'scene') c = sceneThumbnail(id, 160, 90);
    url = c.toDataURL();
  } catch { url = ''; }
  thumbCache.set(k, url);
  return url;
}

function choiceGrid(kind, items, cur) {
  return `<div class="choices" data-choice="${kind}">${items.map((x) => `<button type="button" class="choice ${x.id === cur ? 'on' : ''}" data-id="${x.id}" aria-pressed="${x.id === cur}"><img alt="" src="${thumb(kind, x.id)}"><small>${esc(tr(x.name))}</small></button>`).join('')}</div>`;
}

export function settingsScreen(back, tab = 'game') {
  const s = settings();
  const tabs = ['game', 'look', 'cards', 'sound', 'keys'];
  const body = {
    game: `
      <div class="field"><span class="lbl">${t('settings.language')}</span>${seg('lang', Object.entries(LANGS).map(([code, name]) => [code, { html: `<span class="flag-ic">${flagSVG(code)}</span>${esc(name)}` }]), s.lang)}</div>
      <div class="field"><span class="lbl">${t('common.difficulty')}</span>${seg('difficulty', C.DIFFICULTIES.map((d) => [d, t('diff.' + d)]), s.difficulty)}</div>
      <div class="field"><span class="lbl">${t('settings.tapMode')}</span>${seg('tapMode', [['auto', t('settings.tap.auto')], ['select', t('settings.tap.select')]], s.tapMode)}</div>
      <div class="field"><span class="lbl">${t('settings.speed')}</span>${seg('speed', ['slow', 'normal', 'fast'].map((v) => [v, t('settings.speed.' + v)]), s.speed)}</div>
      <label class="check"><input type="checkbox" data-c="autoFinish" ${s.autoFinish ? 'checked' : ''}>${t('settings.autoFinish')}</label>
      <label class="check"><input type="checkbox" data-c="showTimer" ${s.showTimer ? 'checked' : ''}>${t('settings.showTimer')}</label>
      <label class="check"><input type="checkbox" data-c="showCharacter" ${s.showCharacter ? 'checked' : ''}>${t('settings.showCharacter')}</label>
      <label class="check"><input type="checkbox" data-c="cinematics" ${s.cinematics ? 'checked' : ''}>${t('settings.cinematics')}</label>
      <label class="check"><input type="checkbox" data-c="leftHanded" ${s.leftHanded ? 'checked' : ''}>${t('settings.leftHanded')}</label>
      <div class="row" style="margin-top:1rem"><button class="btn ghost" data-reset>${t('settings.reset')}</button><button class="btn ghost" data-clear>${t('settings.clearProgress')}</button></div>`,
    look: `
      <div class="field"><span class="lbl">${t('settings.view')}</span>${seg('view', [['2d', '2D'], ['3d', '3D']], s.view)}</div>
      <div class="field"><span class="lbl">${t('settings.scene')}</span>${choiceGrid('scene', [{ id: 'auto', name: { en: 'Level venue', sv: 'Nivåns miljö' } }, ...SCENES], s.scene)}</div>
      <div class="field"><span class="lbl">${t('settings.theme')}</span>${seg('theme', Object.keys(THEMES).map((k) => [k, t('theme.' + k)]), s.theme)}</div>
      <div class="field"><label for="acc">${t('settings.accent')}</label><div class="row"><input id="acc" type="color" value="${esc(s.accent || THEMES[s.theme].accent)}"><button class="btn ghost" data-acc-reset aria-label="${t('settings.resetColour')}">↺</button></div></div>
      <div class="field"><label for="hl">${t('settings.highlight')}</label><div class="row"><input id="hl" type="color" value="${esc(s.highlight || '#ffd75e')}"></div></div>
      <div class="field"><span class="lbl">${t('settings.textScale')}</span>${seg('textScale', [[0.85, 'A−'], [1, 'A'], [1.2, 'A+'], [1.45, 'A++']], s.textScale)}</div>
      <div class="field"><span class="lbl">${t('settings.quality')}</span>${seg('quality', ['low', 'medium', 'high'].map((v) => [v, t('settings.quality.' + v)]), s.quality)}</div>
      <label class="check"><input type="checkbox" data-c="reducedMotion" ${s.reducedMotion ? 'checked' : ''}>${t('settings.reducedMotion')}</label>
      <div class="row"><button class="btn" data-fs>${t('settings.fullscreen')}</button></div>`,
    cards: `
      <div class="field"><span class="lbl">${t('settings.deck')}</span>${choiceGrid('deck', DECKS, s.deck)}</div>
      <div class="field"><span class="lbl">${t('settings.back')}</span>${choiceGrid('back', BACKS, s.back)}</div>
      <div class="field"><span class="lbl">${t('settings.felt')}</span>${choiceGrid('felt', FELTS, s.felt)}</div>`,
    sound: `
      <div class="field"><label>${t('settings.music')}</label><input type="range" min="0" max="100" data-r="music" value="${s.music}"></div>
      <div class="field"><label>${t('settings.sfx')}</label><input type="range" min="0" max="100" data-r="sfx" value="${s.sfx}"></div>
      <label class="check"><input type="checkbox" data-c="muted" ${s.muted ? 'checked' : ''}>${t('settings.mute')}</label>`,
    keys: `<p><small>${t('settings.keysHelp')}</small></p><div class="keys">${ACTIONS.map((a) => `<div class="keyrow"><span>${t('key.' + a)}</span><span>${(keys()[a] || []).map((c, i) => `<button class="kbd" data-bind="${a}" data-slot="${i}">${esc(keyLabel(c))}</button>`).join(' ')}${(keys()[a] || []).length < 2 ? `<button class="kbd" data-bind="${a}" data-slot="1">+</button>` : ''}</span></div>`).join('')}</div>
      <div class="row" style="margin-top:1rem"><button class="btn ghost" data-reset-keys>${t('settings.resetKeys')}</button></div>`,
  };
  const el = mount('settings', `<div class="panel sheet">
    <header><h2>${t('settings.title')}</h2><button class="icon-btn" data-back aria-label="${t('common.back')}">✕</button></header>
    <div class="body"><div class="tabs" role="tablist">${tabs.map((k) => `<button role="tab" aria-selected="${k === tab}" data-tab="${k}" class="${k === tab ? 'on' : ''}">${t('settings.tab.' + k)}</button>`).join('')}</div>${body[tab]}</div>
    <footer><button class="btn primary" data-back>${t('common.ok')}</button></footer></div>`, { dim: true, onBack: back, redraw: () => settingsScreen(back, tab) });
  const redraw = () => settingsScreen(back, tab);
  wireSegs(el, async (k, v) => {
    if (k === 'textScale') v = +v;
    if (k === 'view') {
      if (v !== settings().view) await toggleView();
      return;
    }
    if (k === 'lang') return switchLanguage(v);
    setSetting(k, v);
    if (k === 'theme') { setSetting('accent', ''); applyTheme(); redraw(); }
    if (k === 'textScale') applyTheme();
    if (k === 'quality') { if (app.scene) app.scene.setQuality(v); refreshTableOptions(); }
  });
  el.addEventListener('change', (e) => {
    const c = e.target.closest('[data-c]');
    if (c) {
      setSetting(c.dataset.c, c.checked);
      if (c.dataset.c === 'reducedMotion' || c.dataset.c === 'leftHanded') applyTheme();
      if (c.dataset.c === 'muted') audio().setMuted(c.checked);
      if (c.dataset.c === 'showCharacter' && !c.checked) hideHost();
    }
    if (e.target.id === 'acc') { setSetting('accent', e.target.value); applyTheme(); }
    if (e.target.id === 'hl') { setSetting('highlight', e.target.value); applyTheme(); refreshTableOptions(); }
  });
  el.addEventListener('input', (e) => {
    const r = e.target.closest('[data-r]');
    if (!r) return;
    setSetting(r.dataset.r, +r.value);
    if (r.dataset.r === 'music') audio().setMusicVolume(+r.value / 100);
    else { audio().setSfxVolume(+r.value / 100); sfx('flip'); }
  });
  el.addEventListener('click', async (e) => {
    const tb = e.target.closest('[data-tab]');
    if (tb) return settingsScreen(back, tb.dataset.tab);
    if (e.target.closest('[data-back]')) return back();
    const ch = e.target.closest('[data-choice] [data-id]');
    if (ch) {
      const kind = ch.parentElement.dataset.choice;
      setSetting(kind, ch.dataset.id);
      if (kind === 'scene') { const sid = ch.dataset.id === 'auto' ? (app.sceneId || 'bar').split(':')[0] : ch.dataset.id; app.sceneId = null; setScene(sid, { force: true }); }
      else refreshTableOptions();
      ch.parentElement.querySelectorAll('.choice').forEach((b) => { b.classList.toggle('on', b === ch); b.setAttribute('aria-pressed', String(b === ch)); });
      return;
    }
    if (e.target.closest('[data-acc-reset]')) { setSetting('accent', ''); applyTheme(); return redraw(); }
    if (e.target.closest('[data-fs]')) return toggleFullscreen();
    if (e.target.closest('[data-reset-keys]')) { setSetting('keys', null); return redraw(); }
    if (e.target.closest('[data-reset]')) { if (await confirmBox(() => t('settings.resetConfirm'))) { resetSettings(); applyTheme(); refreshTableOptions(); redraw(); } else redraw(); return; }
    if (e.target.closest('[data-clear]')) { if (await confirmBox(() => t('settings.clearConfirm'))) { clearRun(); localStorage.removeItem(STATS_KEY); toast(t('toast.cleared')); } redraw(); return; }
    const kb = e.target.closest('[data-bind]');
    if (kb) {
      kb.classList.add('wait');
      kb.textContent = t('settings.pressKey');
      app.captureKey = (code) => {
        app.captureKey = null;
        if (code !== 'Escape') bindKey(kb.dataset.bind, code);
        redraw();
      };
    }
  });
  preload3D();
}

export function toggleFullscreen() {
  const d = document;
  if (d.fullscreenElement) d.exitFullscreen().catch(() => {});
  else (d.documentElement.requestFullscreen?.() || Promise.resolve()).catch(() => {});
}

// ------------------------------------------------------------ help
export function helpScreen(back, tab = 'basics', focus = '') {
  const el = mount('help', `<div class="panel sheet wide help">
    <header><h2>${t('help.title')}</h2><button class="icon-btn" data-back aria-label="${t('common.back')}">✕</button></header>
    <div class="body"><div class="tabs" role="tablist">${HELP_TABS.map((k) => `<button role="tab" aria-selected="${k === tab}" data-tab="${k}" class="${k === tab ? 'on' : ''}">${t('help.tab.' + k)}</button>`).join('')}</div>
    <div class="help-body">${helpBody(tab)}</div></div>
    <footer><button class="btn primary" data-back>${t('common.ok')}</button></footer></div>`, { dim: true, onBack: back, redraw: () => helpScreen(back, tab) });
  el.addEventListener('click', (e) => {
    const tb = e.target.closest('[data-tab]');
    if (tb) helpScreen(back, tb.dataset.tab);
    if (e.target.closest('[data-back]')) back();
  });
  if (focus) setTimeout(() => { const n = el.querySelector(`#help-${focus}`); if (n) n.scrollIntoView({ block: 'start' }); }, 30);
}

// ------------------------------------------------------------ pause
export function pauseMenu() {
  const m = app.match;
  if (!m || m.ended || app.cine) return;
  m.pause(true);
  sfx('whoosh');
  const st = m.st;
  const resume = () => { closeSheet(); m.pause(false); };
  const el = showSheet(() => `<div class="panel small pause">
    <h3>${t('pause.title')}</h3>
    <p class="small">${esc(tr(st.v.name))} · ${esc(rulesSummary(st))}</p>
    <div class="col">
      <button class="btn primary" data-a="resume">${t('pause.resume')}</button>
      <button class="btn" data-a="hint">${t('game.hint')}</button>
      <button class="btn" data-a="restart">${t('game.restart')}</button>
      <button class="btn" data-a="view">${t('pause.view', { v: settings().view === '3d' ? '2D' : '3D' })}</button>
      <button class="btn" data-a="settings">${t('title.settings')}</button>
      <button class="btn" data-a="help">${t('title.help')}</button>
      <button class="btn ghost" data-a="quit">${m.mode === 'campaign' ? t('pause.giveUp') : t('pause.quit')}</button>
      ${inArcade() ? `<button class="btn ghost" data-a="arcade">${t('title.exitArcade')}</button>` : ''}
    </div></div>`);
  const reopen = () => { clearScreen(); pauseMenu(); };
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'resume') resume();
    if (a === 'hint') { resume(); m.hint(); }
    if (a === 'restart') { closeSheet(); m.pause(false); m.restart(); }
    if (a === 'view') { resume(); toggleView(); }
    if (a === 'settings') { closeSheet(); settingsScreen(reopen); }
    if (a === 'help') { closeSheet(); helpScreen(reopen, 'variants', st.variant); }
    if (a === 'quit') {
      if (m.mode === 'campaign') {
        if (await confirmBox(() => t('pause.giveUpConfirm'))) { closeSheet(); m.pause(false); m.lose('giveup'); } else pauseMenu();
      } else { closeSheet(); m.quit('quit'); }
    }
    if (a === 'arcade') exitToArcade();
  });
}

export function isPauseOpen() { return !!(app.match && app.match.paused); }
export { endMatch };
