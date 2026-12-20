// Super Solitaire — cinematics: full-screen "film sequences" with camera
// moves, particles, lighting, live characters, titles and a stats panel.
//
// Public API (see docs/INTERFACES.md):
//   ENDINGS                         40 × {id, name:{en,sv}} — the level-win ending of level n is ENDINGS[n-1]
//   playCinematic(container, spec)  -> Promise<void>, resolves when finished or skipped
//     spec: {type: 'intro'|'levelIntro'|'bossIntro'|'levelWin'|'levelLose'|'finale'|'gameOver',
//            level, ending? (id or 1-based number), title?, subtitle? ({en,sv} or string),
//            stats? {score, time, moves, xpGained, stamina, strength}, deck?, back?,
//            quick? (quick play: "You won!" + spec.title as the variant name, no level number)}
//
// Skipping: any click / tap / key press skips the running film. Level-win
// films then show the stats panel (when stats are given), which closes on the
// next click / key press or after a few seconds.
//
// Sound hooks: the films dispatch window events 'ss-cine' {event, type, level}
// (events: whoosh, pop, clink, note, swat, chime, card, firework, boom,
// heartbeat, fanfare, lose, gameover, skip ...) and the characters dispatch
// 'ss-char' {event, kind} (clap, cheer, flick, riffle, bridge, slap ...).
import { Stage } from './cine/engine.js';
import { ENDINGS_1 } from './cine/endings1.js';
import { ENDINGS_2 } from './cine/endings2.js';
import { ENDINGS_3 } from './cine/endings3.js';
import { ENDINGS_4 } from './cine/endings4.js';
import { intro, levelIntro, bossIntro, levelLose, gameOver, finale } from './cine/stories.js';
import { characterForLevel } from './characters.js';
import { tr } from '../i18n.js';

const FILMS = [...ENDINGS_1, ...ENDINGS_2, ...ENDINGS_3, ...ENDINGS_4];

/** The 40 level-win endings, one per level, all different. */
export const ENDINGS = FILMS.map((e) => ({ id: e.id, name: { ...e.name } }));

export const CINEMATIC_TYPES = ['intro', 'levelIntro', 'bossIntro', 'levelWin', 'levelLose', 'finale', 'gameOver'];

const L = (en, sv) => ({ en, sv });

const WIN_TITLES = [
  L('Level complete!', 'Nivån avklarad!'),
  L('Splendid!', 'Strålande!'),
  L('Victory!', 'Seger!'),
  L('Well played!', 'Snyggt spelat!'),
  L('Brilliant!', 'Lysande!'),
];

function findEnding(spec) {
  const e = spec.ending;
  if (typeof e === 'number' || (typeof e === 'string' && /^\d+$/.test(e))) return FILMS[(Math.max(1, +e) - 1) % FILMS.length];
  if (typeof e === 'string') {
    const f = FILMS.find((x) => x.id === e);
    if (f) return f;
  }
  const lvl = Math.max(1, Math.round(spec.level || 1));
  return FILMS[(lvl - 1) % FILMS.length];
}

async function levelWin(S, spec) {
  const level = Math.max(1, Math.round(spec.level || 1));
  const film = findEnding(spec);
  const st = film.setup(S) || {};
  S.frame((t, dt) => film.draw(S, st, t, dt));
  S.hint();
  S.cue('win');
  const script = film.script ? film.script(S, st).catch((err) => console.error(err)) : null;
  const entry = characterForLevel(level);
  // the venue's character cheers from the corner unless the film has its own cast
  let corner = null;
  if (!film.script && !film.noCorner) {
    corner = S.actor(entry.id, { x: 0.875, y: 1.03, h: Math.min(0.46, (S.W * 0.26) / (0.8 * S.H)) });
    corner.ch.setMood('excited');
    corner.op = 0;
  }
  await S.wait(0.5);
  // quick play (spec.quick): no level number — the variant name and "You won!"
  const YOU_WON = L('You won!', 'Du vann!');
  const kick = spec.quick
    ? (spec.title ? tr(spec.title) : null)
    : spec.title ? `${tr(L(`Level ${level}`, `Nivå ${level}`))} · ${tr(spec.title)}` : L(`Level ${level}`, `Nivå ${level}`);
  const ttl = S.ov.title(spec.quick ? YOU_WON : WIN_TITLES[(level - 1) % WIN_TITLES.length], film.name, { kicker: kick, cls: 'win' });
  if (corner) {
    const t0 = S.actT;
    const fade = () => { corner.op = Math.min(1, (S.actT - t0) / 0.5); if (corner.op < 1 && !S.dead) requestAnimationFrame(fade); };
    fade();
    corner.ch.play('cheer');
    const line = entry.quotes && entry.quotes.win ? tr({ en: pick(entry.quotes.win.en), sv: pick(entry.quotes.win.sv) }) : '';
    S.wait(1.6).then((skipped) => { if (!skipped && line && !S.dead) corner.ch.say(line, 2400); });
  }
  const dur = film.dur || 7.5;
  const total = (S.reduced ? 0.65 : 1) * dur - 0.5;
  const tHide = Math.min(total, 4.2);
  await S.wait(tHide);
  ttl.hide();
  await S.wait(total - tHide);
  if (script) await Promise.race([script, S.wait(0)]);
  if (spec.stats) {
    S.act();
    S.ov.hintEl.classList.remove('on');
    if (corner) corner.ch.play('clap');
    const heading = spec.quick ? YOU_WON : L(`Level ${level} complete!`, `Nivå ${level} avklarad!`);
    const sub = spec.quick && spec.title ? `${tr(spec.title)} · ${tr(film.name)}` : film.name;
    S.ov.stats(spec.stats, heading, sub);
    S.cue('stats');
    await S.waitInput(S.reduced ? 10 : 7);
  } else {
    await S.wait(0.3);
  }
}

function pick(arr) {
  return arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : '';
}

const SCRIPTS = { intro, levelIntro, bossIntro, levelWin, levelLose, finale, gameOver };

/**
 * Play a cinematic inside `container` (it is covered completely; use
 * document.body for full screen). Resolves when the film ends or is skipped.
 */
export async function playCinematic(container, spec = {}) {
  const host = container || document.body;
  const run = SCRIPTS[spec.type] || levelWin;
  const S = new Stage(host, spec);
  try {
    await run(S, spec);
  } catch (err) {
    console.error('cinematic failed', err);
  } finally {
    await S.close();
  }
}

export { findEnding as _findEnding };
