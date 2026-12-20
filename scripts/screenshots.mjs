#!/usr/bin/env node
// Takes the README screenshots into docs/images/.
//
//   make build && node scripts/screenshots.mjs [--only name,name]
//
// Starts its own server (bin/supersolitaire, served from web/) on a free port
// with a throwaway data directory, drives the game with Playwright and saves
// JPEGs. Needs Playwright with Chromium; ImageMagick's `montage` is used for
// the montage images when it is installed.
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import net from 'node:net';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs', 'images');
const BIN = join(ROOT, 'bin', 'supersolitaire');
const only = (() => { const i = process.argv.indexOf('--only'); return i > 0 ? process.argv[i + 1].split(',') : null; })();
const want = (n) => !only || only.includes(n);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hasMontage = (() => { try { execFileSync('montage', ['-version'], { stdio: 'ignore' }); return true; } catch { return false; } })();

function freePort() {
  return new Promise((res) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
}

async function main() {
  if (!existsSync(BIN)) throw new Error('build first: make build');
  mkdirSync(OUT, { recursive: true });
  const data = mkdtempSync(join(tmpdir(), 'ss-shots-'));
  const scratch = mkdtempSync(join(tmpdir(), 'ss-frames-'));
  const port = await freePort();
  const srv = spawn(BIN, ['-listen', '127.0.0.1', '-port', String(port), '-data-dir', data, '-web-dir', join(ROOT, 'web'), '-demo-idle-seconds', '0'], { stdio: 'ignore' });
  const URL = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) { try { if ((await fetch(URL + 'healthz')).ok) break; } catch {} await sleep(100); }

  // Sample hall of fame so the top 10 has something to show.
  const names = ['Ace', 'Lena', 'Marcus', 'Sofia', 'Kenji', 'Ingrid', 'Rafa', 'Noor', 'Theo', 'Maja'];
  for (let i = 0; i < names.length; i++) {
    const level = 40 - i * 3;
    await fetch(URL + 'api/scores', { method: 'POST', headers: { 'content-type': 'application/json', origin: URL.slice(0, -1) }, body: JSON.stringify({ name: names[i], score: 2400000 - i * 197000, difficulty: ['normal', 'hard', 'easy', 'insane', 'superhard'][i % 5], variant: 'campaign', level, xp: 40000 - i * 3000, durationSec: level * 400 }) }).catch(() => {});
  }

  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  async function newPage(w, h, o = {}) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr ?? 2, ...(o.device || {}) });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript((s) => { localStorage.setItem('ss.settings.v1', JSON.stringify(s)); }, { lang: o.lang || 'en', view: '2d', ...(o.settings || {}) });
    await page.goto(URL + (o.query || ''));
    await page.waitForTimeout(1500);
    return page;
  }
  const shot = async (page, name, o = {}) => { await page.screenshot({ path: join(OUT, name + '.jpg'), type: 'jpeg', quality: o.quality ?? 82 }); console.log('  ' + name); };
  const skipIntro = async (page) => { await page.keyboard.press('Space'); await page.waitForTimeout(900); };
  const mod = (page, fn, arg) => page.evaluate(fn, arg);
  // Start a cinematic and stop at time t (seconds) for a still.
  const cineAt = async (page, spec, t) => {
    mod(page, async (spec) => { const C = await import('/js/art/cinematics.js'); const { app } = await import('/js/app.js'); app.cine = true; try { await C.playCinematic(document.getElementById('cine'), spec); } finally { app.cine = null; document.getElementById('cine').innerHTML = ''; } }, spec).catch(() => {});
    await page.waitForTimeout(t * 1000);
  };
  // Skip a running film until it has closed.
  const endCine = async (page) => {
    for (let i = 0; i < 8; i++) {
      if (!(await page.evaluate(() => !!document.querySelector('#cine > *')))) return;
      await page.keyboard.press('Space'); await page.waitForTimeout(700);
    }
  };
  const quick = async (page, variant, seed, venue, moves = 0, view = '2d') => {
    await mod(page, async ([v, seed, venue, view]) => {
      const S = await import('/js/ui/screens.js'); const st = await import('/js/settings.js');
      st.setSetting('quickVenue', venue); st.setSetting('view', view);
      S.playQuick(v, seed);
    }, [variant, seed, venue, view]);
    await page.waitForTimeout(view === '3d' ? 4500 : 3200);
    if (moves) {
      await mod(page, async (n) => {
        const { app } = await import('/js/app.js'); const S = await import('/js/engine/solver.js');
        const ap = S.makeAutoPlayer(6000);
        for (let i = 0; i < n && app.match && !app.match.st.won; i++) { const m = ap(app.match.st); if (!m) break; await app.match.play(m, { duration: 0.01, noAuto: true }); }
      }, moves);
      await page.waitForTimeout(2600); // let score pops fade
    }
  };

  console.log('desktop');
  {
    const page = await newPage(1280, 720);
    if (want('intro')) { await page.reload(); await page.waitForTimeout(2600); await shot(page, 'intro'); }
    await skipIntro(page);
    if (want('title')) { await page.waitForTimeout(800); await shot(page, 'title'); }
    if (want('quick')) { await page.click('#screen button[data-a="quick"]').catch(() => page.click('#screen .menu button:nth-child(2)')); await page.waitForTimeout(700); await shot(page, 'quick-play'); }
    if (want('klondike')) { await quick(page, 'klondike', 1971, 'bar', 14); await shot(page, 'klondike-2d'); }
    if (want('klondike3d')) { await quick(page, 'klondike', 1971, 'bar', 14, '3d'); await shot(page, 'klondike-3d'); }
    const table = [['freecell', 77, 'resort', 10, '2d'], ['spider', 512, 'beach', 18, '3d'], ['pyramid', 9, 'cafe', 8, '2d'], ['tripeaks', 31, 'lounge', 9, '3d'], ['castle', 4, 'livingroom', 6, '2d'], ['golf', 88, 'breakroom', 7, '2d']];
    for (const [v, seed, venue, n, view] of table) if (want(v)) { await quick(page, v, seed, venue, n, view); await shot(page, `${v}-${venue}`); }
    await mod(page, async () => { const { app } = await import('/js/app.js'); if (app.match) app.match.ended = true; const S = await import('/js/ui/screens.js'); S.titleScreen(); });
    await page.waitForTimeout(800);
    if (want('hint')) {
      await quick(page, 'freecell', 2024, 'lounge', 3);
      await page.keyboard.press('KeyH'); await page.waitForTimeout(350);
      await shot(page, 'hint');
    }
    if (want('levelintro')) { await cineAt(page, { type: 'levelIntro', level: 2, title: 'Golf', name: 'Poolside Putt' }, 2.6); await shot(page, 'level-intro'); await endCine(page); }
    if (want('boss')) { await cineAt(page, { type: 'bossIntro', level: 40 }, 3.4); await shot(page, 'boss-intro'); await endCine(page); }
    if (want('endings')) {
      const levels = [1, 5, 9, 14, 18, 23, 27, 33, 38];
      const files = [];
      for (const lv of levels) {
        await cineAt(page, { type: 'levelWin', level: lv, title: 'Klondike', stats: { score: 1000 * lv, time: '3:21', moves: 120 } }, 2.2);
        const f = join(scratch, `ending-${lv}.png`); files.push(f);
        await page.screenshot({ path: f });
        if (lv === 14) await shot(page, 'ending');
        await endCine(page);
      }
      if (hasMontage) { execFileSync('montage', [...files, '-tile', '3x', '-geometry', '640x360+4+4', '-background', '#111', '-quality', '82', join(OUT, 'endings.jpg')]); console.log('  endings'); }
    }
    if (want('finale')) { await cineAt(page, { type: 'finale', stats: { score: 2400000, time: '3:12:40', moves: 9120 } }, 4.5); await shot(page, 'finale'); await endCine(page); }
    if (want('characters')) {
      await mod(page, async () => {
        const C = await import('/js/art/characters.js');
        const box = document.createElement('div');
        box.id = 'cast-sheet';
        box.style.cssText = 'position:fixed;inset:0;z-index:999;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;padding:16px;align-content:center;background:radial-gradient(circle at 50% 30%,#2c4a3a,#0b1410)';
        for (const c of C.ROSTER) {
          const d = document.createElement('div');
          d.style.cssText = 'display:grid;justify-items:center;color:#f2e6c9;font:600 13px Inter,sans-serif;text-align:center';
          d.innerHTML = C.portraitSVG(c.id, 120) + `<span>${c.name?.en || c.name || c.id}</span>`;
          box.appendChild(d);
        }
        document.body.appendChild(box);
      });
      await page.waitForTimeout(500);
      await shot(page, 'characters');
      await mod(page, () => document.getElementById('cast-sheet').remove());
    }
    if (want('map')) {
      await mod(page, async () => {
        const S = await import('/js/ui/screens.js'); const C = await import('/js/engine/campaign.js');
        let run = C.newRun('normal', 'Ace');
        for (let l = 1; l <= 9; l++) C.winLevel(run, { score: 900 + l * 120, seconds: 180, moves: 140, undos: 0, hints: 0 });
        S.mapScreen(run);
      });
      await page.waitForTimeout(1200);
      await shot(page, 'campaign-map');
    }
    await page.close();
  }

  console.log('swedish');
  {
    const page = await newPage(1280, 720, { lang: 'sv' });
    await skipIntro(page);
    const go = async (fn, arg) => { await mod(page, fn, arg); await page.waitForTimeout(900); };
    if (want('top10')) { await go(async () => { const S = await import('/js/ui/screens.js'); S.topTenScreen(() => S.titleScreen()); }); await shot(page, 'top10-sv'); }
    if (want('help')) { await go(async () => { const S = await import('/js/ui/screens.js'); S.helpScreen(() => S.titleScreen(), 'variants'); }); await shot(page, 'help-sv'); }
    if (want('settings')) { await go(async () => { const S = await import('/js/ui/screens.js'); S.settingsScreen(() => S.titleScreen(), 'cards'); }); await shot(page, 'settings-sv'); }
    await page.close();
  }

  console.log('phone');
  {
    const iphone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
    const ctx = await browser.newContext({ ...iphone });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(() => localStorage.setItem('ss.settings.v1', JSON.stringify({ lang: 'en', view: '2d' })));
    await page.goto(URL); await page.waitForTimeout(1500);
    await skipIntro(page);
    if (want('phone')) {
      await shot(page, 'phone-title');
      await quick(page, 'klondike', 365, 'beach', 12);
      await shot(page, 'phone-game');
    }
    await page.close();
  }

  console.log('4K');
  if (want('tv')) {
    const page = await newPage(3840, 2160, { dpr: 1 });
    await skipIntro(page);
    await mod(page, async () => { const S = await import('/js/ui/screens.js'); S.startDemo(); });
    await page.waitForTimeout(9000);
    await shot(page, 'demo-4k', { quality: 78 });
    await page.close();
  }

  await browser.close();
  srv.kill();
  rmSync(data, { recursive: true, force: true });
  rmSync(scratch, { recursive: true, force: true });
  if (errors.length) { console.error('page errors:\n' + errors.join('\n')); process.exitCode = 1; }
}

main().catch((e) => { console.error(e); process.exit(1); });
