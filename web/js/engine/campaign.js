// Super Solitaire: the 40-level campaign, the six difficulties and the
// XP / stamina / strength progression.
//
// Each level is a venue, a variant with its rules, and a goal. Difficulty
// changes the rules (draw three, fewer passes, fewer free cells, more Spider
// suits), the help you get (hints, undos), the clock, and whether the deal is
// guaranteed to be winnable.
//
// Progression: every won level raises XP, stamina and strength.
//   stamina  more time on the clock (+1 % per point) and one extra undo per 5 points
//   strength a score multiplier (+2 % per point) and one extra hint per 4 points
//   xp       ranks, from Rookie to Grandmaster

import { variantById, defaultRules } from './variants.js';

export const DIFFICULTIES = ['super_easy', 'easy', 'normal', 'hard', 'super_hard', 'insane'];
export const DIFF_MULT = { super_easy: 0.5, easy: 0.75, normal: 1, hard: 1.5, super_hard: 2, insane: 3 };
export const LEVELS = 40;
export const LIVES = 3;
export const VENUES = ['bar', 'resort', 'lounge', 'livingroom', 'breakroom', 'cafe', 'beach'];

const N = (en, sv) => ({ en, sv });

// variant, rule overrides, level title
const L = (variant, rules, name, extra = {}) => ({ variant, rules, name, ...extra });
const LEVEL_DEFS = [
  L('klondike', { draw: 1 }, N('Happy Hour', 'Happy hour')),
  L('golf', {}, N('Poolside Putt', 'Putt vid poolen')),
  L('freecell', {}, N('Blue Note', 'Blue note')),
  L('tripeaks', {}, N('Fireside Peaks', 'Toppar vid brasan')),
  L('spider', { suits: 1 }, N('Coffee Web', 'Kaffenätet')),
  L('pyramid', {}, N('Croissant Pyramid', 'Croissantpyramiden')),
  L('klondike', { draw: 3 }, N('Sunset Shuffle', 'Solnedgångsblandning')),
  L('yukon', {}, N('Last Call Gold', 'Sista beställningens guld')),
  L('castle', {}, N('Sandcastle Siege', 'Sandslottets belägring')),
  L('freecell', { cells: 3 }, N('The Card Shark', 'Korthajen'), { boss: 'cardshark' }),
  L('spiderette', { suits: 1 }, N('Knitting Circle', 'Stickcirkeln')),
  L('thumbandpouch', {}, N('Monday Meeting', 'Måndagsmötet')),
  L('golf', { wrap: true }, N('Espresso Eagle', 'Espressoörnen')),
  L('bakersgame', {}, N("Baker's Dozen", 'Bagardussinet')),
  L('canfield', {}, N('Saloon Classic', 'Saloonklassikern')),
  L('tripeaks', {}, N('Cabana Peaks', 'Cabanatopparna')),
  L('alaska', {}, N('Midnight Ice', 'Midnattsis')),
  L('spider', { suits: 2 }, N('Grandma\'s Web', 'Mormors nät')),
  L('eightoff', {}, N('Eight Coffees', 'Åtta kaffe')),
  L('vegas', {}, N('The High Roller', 'Storspelaren'), { boss: 'highroller' }),
  L('whitehead', {}, N('White Sands', 'Vita sanden')),
  L('pyramid', {}, N('Bar Pyramid', 'Barpyramiden')),
  L('seahaven', {}, N('Seahaven Spa', 'Seahaven-spat')),
  L('labellelucie', {}, N('Lucie in the Lounge', 'Lucie i loungen')),
  L('scorpion', {}, N('Scorpion by the Fire', 'Skorpion vid brasan')),
  L('lucas', {}, N('Overtime', 'Övertid')),
  L('acesup', {}, N('Aces and Éclairs', 'Ess och eclairer')),
  L('yukon', {}, N('Tidal Yukon', 'Tidvattnets Yukon')),
  L('fortythieves', { forty: true }, N('Forty Thirsty Thieves', 'Fyrtio törstiga rövare')),
  L('russian', {}, N('The Magician', 'Magikern'), { boss: 'magician' }),
  L('spider', { suits: 2 }, N('Velvet Web', 'Sammetsnätet')),
  L('canfield', {}, N('Canfield Cottage', 'Canfield-stugan')),
  L('bakersgame', {}, N('Night Shift', 'Nattskiftet')),
  L('tripeaks', { wrap: true }, N('Café Summit', 'Kafétoppen')),
  L('castle', {}, N('Lighthouse Castle', 'Fyrtornsslottet')),
  L('fortythieves', {}, N('Forty Thieves', 'Fyrtio rövare')),
  L('scorpion', {}, N('Desert Scorpion', 'Ökenskorpionen')),
  L('freecell', { cells: 2 }, N('Two Cells', 'Två celler')),
  L('spider', { suits: 4 }, N('Four-Suit Web', 'Fyrsvitsnätet')),
  L('klondike', { draw: 3, redeals: 2 }, N('The Grandmaster', 'Stormästaren'), { boss: 'grandmaster', mega: true }),
];

/** Rough seconds an average player needs for a game of each variant. */
export const PAR = {
  klondike: 300, vegas: 300, thumbandpouch: 300, whitehead: 300, canfield: 330, freecell: 360, bakersgame: 420,
  eightoff: 360, seahaven: 360, spider: 720, spiderette: 480, scorpion: 420, yukon: 420, russian: 480, alaska: 420,
  fortythieves: 600, lucas: 540, castle: 300, labellelucie: 330, golf: 150, tripeaks: 180, pyramid: 240, acesup: 180,
};

export const DIFF_TUNING = {
  //            hints        undos         time × par (0 = no clock)  boss time × par  winnable  help
  super_easy: { hints: Infinity, undos: Infinity, time: 0, boss: 0, winnable: true, autoplay: 'all' },
  easy: { hints: 12, undos: Infinity, time: 0, boss: 3, winnable: true, autoplay: 'safe' },
  normal: { hints: 6, undos: Infinity, time: 0, boss: 2.5, winnable: false, autoplay: 'safe' },
  hard: { hints: 3, undos: 15, time: 2.2, boss: 2, winnable: false, autoplay: 'safe' },
  super_hard: { hints: 1, undos: 5, time: 1.7, boss: 1.6, winnable: false, autoplay: 'off' },
  insane: { hints: 0, undos: 0, time: 1.3, boss: 1.25, winnable: false, autoplay: 'off' },
};

/** Adjust a variant's rules for a difficulty. */
export function rulesForDifficulty(variantId, rules, difficulty) {
  const v = variantById(variantId);
  const r = { ...defaultRules(v), ...rules };
  const di = DIFFICULTIES.indexOf(difficulty);
  const opts = v.options || [];
  if (opts.includes('draw') && v.stock && v.stock.draw > 1 && variantId !== 'vegas') {
    if (di <= 1) r.draw = 1;
    if (di >= 3) r.draw = 3;
  } else if (opts.includes('draw') && variantId === 'klondike') {
    if (di <= 1) r.draw = 1;
    if (di >= 4) r.draw = 3;
  }
  if (opts.includes('redeals') && variantId !== 'vegas' && v.stock && v.stock.redeals === Infinity) {
    r.redeals = [Infinity, Infinity, r.redeals, 2, 1, 0][di];
  }
  if (opts.includes('suits')) {
    if (di === 0) r.suits = 1;
    else if (di === 1) r.suits = Math.min(r.suits, 2);
    else if (di === 4) r.suits = Math.max(r.suits, 2);
    else if (di === 5) r.suits = 4;
  }
  if (opts.includes('cells')) {
    if (di === 0) r.cells = Math.min(6, r.cells + 1);
    if (di === 5) r.cells = Math.max(2, r.cells - 1);
  }
  if (opts.includes('wrap') && di <= 1) r.wrap = true;
  if (opts.includes('forty') && di <= 1) r.forty = true;
  if (opts.includes('spiderEmpty') && di <= 1) r.spiderEmpty = true;
  r.autoplay = DIFF_TUNING[difficulty].autoplay;
  return r;
}

export function sceneForLevel(level) { return VENUES[(level - 1) % VENUES.length]; }
export function isBoss(level) { return level % 10 === 0; }
export function isMegaboss(level) { return level === LEVELS; }

/** Everything the game needs to play a level. */
export function levelSpec(level, difficulty = 'normal', stats = { stamina: 0, strength: 0 }) {
  const lv = Math.max(1, Math.min(LEVELS, level | 0));
  const def = LEVEL_DEFS[lv - 1];
  const tune = DIFF_TUNING[difficulty] || DIFF_TUNING.normal;
  const boss = isBoss(lv);
  const par = PAR[def.variant] || 300;
  const timeMult = boss ? tune.boss || tune.time : tune.time;
  const staminaBonus = 1 + 0.01 * (stats.stamina || 0);
  return {
    level: lv,
    name: def.name,
    variant: def.variant,
    rules: rulesForDifficulty(def.variant, def.rules, difficulty),
    scene: sceneForLevel(lv),
    night: boss,
    boss: def.boss || null,
    mega: !!def.mega,
    ending: lv - 1,
    music: lv - 1,
    par,
    timeLimit: timeMult ? Math.round(par * timeMult * staminaBonus) : 0,
    hints: tune.hints === Infinity ? Infinity : tune.hints + Math.floor((stats.strength || 0) / 4),
    undos: tune.undos === Infinity ? Infinity : tune.undos + Math.floor((stats.stamina || 0) / 5),
    winnable: tune.winnable,
    difficulty,
  };
}

/** Points for a won level. */
export function levelScore({ level, base = 0, difficulty = 'normal', seconds = 0, par = 300, undos = 0, hints = 0, boss = false, strength = 0 }) {
  const timeBonus = Math.max(0, par - seconds) * 5;
  const raw = 1000 + level * 150 + Math.max(0, base) + timeBonus + (boss ? 2500 : 0) - undos * 15 - hints * 60;
  return Math.max(100, Math.round(raw * (DIFF_MULT[difficulty] || 1) * Math.min(2, 1 + 0.02 * strength)));
}

export const xpForRank = (rank) => 400 * rank * (rank + 1);

export const RANKS = [
  N('Rookie', 'Nybörjare'), N('Card Sharp', 'Kortkunnig'), N('Shuffler', 'Blandare'), N('Dealer', 'Givare'),
  N('Strategist', 'Strateg'), N('Ace', 'Ess'), N('Card Master', 'Kortmästare'), N('Patience Sage', 'Patiensvis'),
  N('Royal Flush', 'Kunglig'), N('Grandmaster', 'Stormästare'),
];

export function rankOf(xp) {
  let i = 0;
  while (i < RANKS.length - 1 && xp >= xpForRank(i + 1)) i++;
  const next = i < RANKS.length - 1 ? xpForRank(i + 1) : null;
  return { index: i, name: RANKS[i], next, progress: next ? (xp - xpForRank(i)) / (next - xpForRank(i)) : 1 };
}

export function newRun(difficulty, name) {
  return {
    difficulty, name, level: 1, lives: LIVES, score: 0,
    stats: { xp: 0, stamina: 10, strength: 10 },
    won: [], startedAt: Date.now(), totalSeconds: 0, finished: false,
  };
}

/**
 * Record a won level. Returns the gains so the UI can show them.
 * result: {score (game points), seconds, moves, undos, hints}
 */
export function winLevel(run, result) {
  const spec = levelSpec(run.level, run.difficulty, run.stats);
  const boss = isBoss(run.level);
  const points = levelScore({
    level: run.level, base: result.score, difficulty: run.difficulty, seconds: result.seconds, par: spec.par,
    undos: result.undos, hints: result.hints, boss, strength: run.stats.strength,
  });
  const flawless = !result.undos && !result.hints;
  const fast = result.seconds > 0 && result.seconds < spec.par;
  const dm = DIFF_MULT[run.difficulty] || 1;
  const gains = {
    points,
    xp: Math.round((150 + run.level * 40) * dm + points / 20),
    stamina: 1 + (boss ? 2 : 0) + (flawless ? 1 : 0),
    strength: 1 + (fast ? 1 : 0) + (boss ? 2 : 0),
    life: boss && run.lives < 5 ? 1 : 0,
    flawless, fast,
  };
  run.score += points;
  run.stats.xp += gains.xp;
  run.stats.stamina += gains.stamina;
  run.stats.strength += gains.strength;
  run.lives += gains.life;
  run.totalSeconds += result.seconds || 0;
  run.won.push({ level: run.level, points, seconds: result.seconds, moves: result.moves });
  if (run.level >= LEVELS) run.finished = true;
  else run.level++;
  return gains;
}

/** Record a lost level; returns true when the run is over. */
export function loseLevel(run) {
  run.lives--;
  return run.lives <= 0;
}
