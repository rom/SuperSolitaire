// Cinematics: the story films — intro, level intro, challenger intro, level
// lost, grand finale and game over. Each is an async script on a Stage.
import { TAU, clamp, lerp, span, ease, glow, spotlight, rng, PALETTES } from './fx.js';
import { deck52 } from './cards.js';
import { sky, stars, vignette, moon } from './paint.js';
import { ROSTER, VENUES, characterForLevel, hostForVenue, venueForLevel } from '../characters.js';
import { tr, getLang } from '../../i18n.js';

const L = (en, sv) => ({ en, sv });

export const VENUE_NAMES = {
  bar: L('The Bar', 'Baren'),
  resort: L('The Resort', 'Semesterorten'),
  lounge: L('The Lounge', 'Loungen'),
  livingroom: L('The Living Room', 'Vardagsrummet'),
  breakroom: L('The Break Room', 'Fikarummet'),
  cafe: L('The Café', 'Kaféet'),
  beach: L('The Beach', 'Stranden'),
};

const HALO = { vic: '#3fe0b0', goldie: '#ffd447', marvello: '#b46bff', queen: '#ff5a8a' };

/** A random quote of a category in the current language. */
export function quoteOf(entry, kind) {
  const q = entry && entry.quotes && entry.quotes[kind];
  const list = (q && (q[getLang()] || q.en)) || [];
  return list.length ? list[Math.floor(Math.random() * list.length)] : '';
}

const levelWord = (n) => L(`Level ${n}`, `Nivå ${n}`);

/** Actor height that keeps n actors side by side on narrow screens. */
function fitH(S, n, want) {
  return Math.min(want, (S.W / n) / (0.8 * S.H) * 1.05);
}

// ---------------------------------------------------------------------------
// The ring of cards used by the intro and the finale.
function cardRing(S, st, t, o = {}) {
  const { g, gf, W, H, u } = S;
  const n = o.n || 32;
  const cx = W / 2, cy = o.cy ?? H * 0.42;
  const R = Math.min(W * 0.42, H * 0.62) * (o.r || 1);
  const form = o.form ?? 1;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + t * (o.spin ?? 0.35);
    const depth = Math.sin(a); // -1 back .. 1 front
    const k = clamp(form * 1.4 - (i / n) * 0.4, 0, 1);
    const e = ease.cubicOut(k);
    const sx = cx + Math.cos(i * 2.4) * W * 0.9, sy = cy + Math.sin(i * 1.7) * H * 0.9;
    const x = lerp(sx, cx + Math.cos(a) * R, e);
    const y = lerp(sy, cy + depth * R * 0.22, e);
    const w = 70 * u * (0.75 + 0.35 * (depth + 1) / 2);
    S.cards.draw(depth > 0 ? gf : g, st.deck[i % 52], x, y, w, { rot: Math.cos(a) * 0.3, flip: (a / Math.PI) % 2, alpha: e * (0.55 + 0.45 * (depth + 1) / 2), shadow: 0.4 });
  }
}

// ---------------------------------------------------------------------------
export async function intro(S, spec) {
  const st = { deck: deck52(2024) };
  const hosts = VENUES.map((v) => hostForVenue(v));
  S.hint();
  S.frame((t, dt) => {
    const { g, gf, W, H, u } = S;
    sky(g, W, H, [[0, '#07051a'], [0.55, '#1c0f3d'], [1, '#3a1240']]);
    stars(g, W, H * 0.8, 220, t, 5);
    // light rays from the centre
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.translate(W / 2, H * 0.42);
    g.rotate(t * 0.08);
    for (let i = 0; i < 14; i++) {
      g.rotate(TAU / 14);
      g.fillStyle = `rgba(255,200,120,${0.035 + 0.02 * Math.sin(t * 2 + i)})`;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-W * 0.08, -W);
      g.lineTo(W * 0.08, -W);
      g.closePath();
      g.fill();
    }
    g.restore();
    glow(g, W / 2, H * 0.42, Math.min(W, H) * 0.5, 'rgba(255,170,90,0.6)', 0.5 + 0.1 * Math.sin(t * 3));
    cardRing(S, st, t, { form: span(t, 0, 1.6), cy: H * 0.4 });
    S.fx.emit(25, dt, () => ({ kind: 'ember', x: Math.random() * W, y: H + 10, vx: 0, vy: -(40 + Math.random() * 60) * u, g: -0.02, drag: 0, size: (2 + Math.random() * 3) * u, life: 6, color: PALETTES.gold[(Math.random() * 5) | 0] }));
    // the stage floor glow for the hosts
    const fl = g.createLinearGradient(0, H * 0.7, 0, H);
    fl.addColorStop(0, 'rgba(0,0,0,0)');
    fl.addColorStop(1, 'rgba(255,170,90,0.18)');
    g.fillStyle = fl;
    g.fillRect(0, H * 0.7, W, H * 0.3);
    vignette(gf, W, H, 0.5);
  });
  S.cam.z = 1.12;
  const camAnim = (async () => {
    for (let i = 0; i <= 40; i++) {
      S.cam.z = 1.12 - ease.inout(i / 40) * 0.12;
      if (await S.wait(0.05)) break;
    }
    S.cam.z = 1;
  })();
  await S.wait(1.4);
  S.cue('whoosh');
  S.flash('#fff3d6', 500, 0.6);
  const ttl = S.ov.title(L('Super Solitaire', 'Super Solitaire'), L('Seven venues · Forty levels · One deck', 'Sju platser · Fyrtio nivåer · En kortlek'), { cls: 'mid', kicker: L('Welcome to', 'Välkommen till') });
  await S.wait(2.6);
  ttl.hide();
  // the seven hosts rise in a row and wave
  const n = hosts.length;
  const h = fitH(S, n, 0.46);
  const actors = hosts.map((e, i) => {
    const a = S.actor(e.id, { x: (i + 0.5) / n, y: 1.5, h });
    a.ch.setMood('happy');
    return a;
  });
  S.ov.caption(L('Your hosts are waiting for you…', 'Dina värdar väntar på dig…'), null, 3200);
  for (let i = 0; i < n; i++) {
    const a = actors[i];
    const t0 = S.actT;
    const rise = () => { a.y = lerp(1.5, 1.04, ease.back(clamp((S.actT - t0) / 0.6, 0, 1))); if (S.actT - t0 < 0.6) requestAnimationFrame(rise); };
    rise();
    a.ch.play(i % 2 ? 'wave' : 'cheer');
    S.cue('pop');
    if (await S.wait(0.28)) break;
  }
  await S.wait(2.6);
  actors.forEach((a, i) => { a.y = 1.04; a.ch.setMood('excited'); a.ch.play(i % 3 ? 'clap' : 'cheer'); });
  S.fxf.burst(S.W / 2, S.H * 0.5, 120, { speed: 900 * S.u, life: 3, size: 10 * S.u });
  S.cue('fanfare');
  await S.wait(2.2);
  await camAnim;
}

// ---------------------------------------------------------------------------
export async function levelIntro(S, spec) {
  const level = spec.level || 1;
  const venue = venueForLevel(level);
  const entry = characterForLevel(level);
  await S.useScene(venue, { night: entry.kind === 'boss' });
  const a = S.actor(entry.id, { x: 1.3, y: 1.03, h: 0.86, table: true });
  a.ch.setMood('happy');
  S.hint();
  S.frame((t, dt) => {
    const { gf, W, H, u } = S;
    S.cam.z = 1.1 - ease.inout(span(t, 0, 4.5)) * 0.1;
    S.cam.x = 0.02 - ease.inout(span(t, 0, 4.5)) * 0.02;
    a.x = lerp(1.3, 0.7, ease.cubicOut(span(t, 0.1, 1.0)));
    S.fx.emit(6, dt, () => ({ kind: 'ember', x: Math.random() * W, y: Math.random() * H, vx: 4 * u, vy: -6 * u, g: 0, drag: 0, size: 2 * u, life: 4, color: 'rgba(255,240,200,0.6)' }));
    vignette(gf, W, H, 0.45, 0.5);
  });
  S.cue('whoosh');
  await S.wait(0.6);
  const title = spec.title ? tr(spec.title) : tr(levelWord(level));
  const sub = spec.subtitle ? tr(spec.subtitle) : `${tr(VENUE_NAMES[venue])} · ${entry.name}`;
  const lower = S.ov.lower(levelWord(level), title, sub);
  await S.wait(0.5);
  a.ch.play('wave');
  const greet = quoteOf(entry, 'greet');
  if (greet) a.ch.say(greet, 2600);
  await S.wait(2.4);
  a.ch.play(level % 2 ? 'shuffle' : 'deal');
  await S.wait(1.6);
  lower.hide();
  await S.wait(0.4);
}

// ---------------------------------------------------------------------------
export async function bossIntro(S, spec) {
  const level = spec.level || 10;
  let entry = characterForLevel(level);
  if (entry.kind !== 'boss') entry = ROSTER.find((c) => c.kind === 'boss' && c.level >= level) || ROSTER.find((c) => c.kind === 'boss');
  const venue = entry.scene || venueForLevel(level);
  const col = HALO[entry.id] || '#ff5a8a';
  await S.useScene(venue, { night: true });
  S.ov.letterbox(true);
  const a = S.actor(entry.id, { x: 0.5, y: 1.6, h: 0.9, table: true });
  a.ch.setMood('smug');
  a.op = 0;
  const st = { deck: deck52(level), bolt: -1 };
  S.hint();
  S.frame((t, dt) => {
    const { g, gf, W, H, u } = S;
    // darkness that lifts as the challenger arrives
    const dark = 0.85 - ease.inout(span(t, 1.0, 2.2)) * 0.45;
    g.fillStyle = `rgba(4,0,12,${dark})`;
    g.fillRect(0, 0, W, H);
    // sweeping coloured searchlights
    spotlight(g, W * 0.15, -20, Math.sin(t * 1.3) * 0.5 - 0.2, H * 1.3, W * 0.4, `${col}44`);
    spotlight(g, W * 0.85, -20, Math.sin(t * 1.1 + 2) * 0.5 + 0.2, H * 1.3, W * 0.4, `${col}44`);
    if (t > 1) spotlight(g, W * 0.5, -40, 0, H * 1.2, W * 0.6, 'rgba(255,255,255,0.16)');
    glow(g, W * 0.5, H * 0.5, Math.min(W, H) * 0.5, col, 0.25 + 0.1 * Math.sin(t * 6));
    // rising
    a.y = lerp(1.6, 1.03, ease.cubicOut(span(t, 1.0, 2.0)));
    a.op = span(t, 1.0, 1.3);
    // cards orbit the challenger
    const n = 18;
    const cx = W * 0.5, cy = H * 0.45;
    for (let i = 0; i < n; i++) {
      const k = span(t, 1.2 + i * 0.04, 2.2 + i * 0.04);
      if (k <= 0) continue;
      const an = (i / n) * TAU + t * 0.9;
      const R = Math.min(W * 0.46, H * 0.62) * lerp(2, 1, ease.cubicOut(k));
      const d = Math.sin(an);
      S.cards.draw(d > 0 ? gf : g, st.deck[i], cx + Math.cos(an) * R, cy + d * R * 0.25, 62 * u * (0.8 + 0.3 * d), { rot: Math.cos(an) * 0.4, flip: an / Math.PI, alpha: k * (0.6 + 0.4 * d), glow: d > 0.7 ? col : null, shadow: 0.4 });
    }
    // lightning flicker
    const bolt = Math.floor(t * 1.4);
    if (t > 2.5 && bolt !== st.bolt && Math.random() < 0.02) { st.bolt = bolt; S.flash(col, 220, 0.35); }
    S.fx.emit(14, dt, () => ({ kind: 'smoke', x: Math.random() * W, y: H * 0.95, vx: (Math.random() - 0.5) * 30 * u, vy: -20 * u, g: 0, drag: 0.1, size: 60 * u, life: 3.5, color: 'rgba(180,170,200,0.8)' }));
    vignette(gf, W, H, 0.6);
  });
  S.cue('heartbeat');
  await S.wait(1.0);
  S.cue('boom');
  S.flash('#ffffff', 450, 0.9);
  S.shake(1.2);
  a.ch.play('bossEnter');
  await S.wait(1.0);
  const ttl = S.ov.title(entry.name, entry.title, { cls: 'boss', kicker: L(`Level ${level} · Challenger`, `Nivå ${level} · Utmanare`) });
  await S.wait(2.2);
  ttl.hide();
  await S.wait(0.3);
  const taunt = quoteOf(entry, 'greet');
  if (taunt) a.ch.say(taunt, 2600);
  a.ch.play('taunt');
  await S.wait(2.6);
}

// ---------------------------------------------------------------------------
export async function levelLose(S, spec) {
  const level = spec.level || 1;
  const venue = venueForLevel(level);
  const entry = characterForLevel(level);
  await S.useScene(venue, { night: true });
  const a = S.actor(entry.id, { x: 0.5, y: 1.03, h: 0.84, table: true });
  a.filter = 'saturate(0.75)';
  a.ch.setMood(entry.kind === 'boss' ? 'smug' : 'sad');
  const st = { deck: deck52(level + 9), fall: [] };
  for (let i = 0; i < 26; i++) st.fall.push({ c: st.deck[i], x: Math.random(), d: Math.random() * 3, s: 0.6 + Math.random() * 0.6, r: Math.random() * TAU });
  S.hint();
  S.frame((t, dt) => {
    const { g, gf, W, H, u } = S;
    g.fillStyle = 'rgba(10,16,30,0.55)';
    g.fillRect(0, 0, W, H);
    // slow grey cards drift down behind the character
    for (const f of st.fall) {
      const k = (t - f.d) / 4;
      if (k < 0) continue;
      const y = -100 * u + (k % 1.3) * H * 1.1;
      const x = f.x * W + Math.sin(t * 0.8 + f.r) * 40 * u;
      S.cards.draw(g, f.c, x, y, 60 * u * f.s, { rot: f.r + t * 0.4 * (f.s - 0.9), flip: (t * 0.3 + f.r) % 2, alpha: 0.35, shadow: 0 });
    }
    // rain
    S.fxf.emit(S.reduced ? 30 : 120, dt, () => ({ kind: 'drop', x: Math.random() * W * 1.2, y: -20, vx: -120 * u, vy: 900 * u, g: 0.2, drag: 0, size: 1.4 * u, life: 1.4, color: 'rgba(190,210,255,0.55)' }));
    vignette(gf, W, H, 0.65);
  });
  S.cue('lose');
  await S.wait(0.5);
  const ttl = S.ov.title(L('So close!', 'Så nära!'), L('Shuffle up and try again', 'Blanda om och försök igen'), { cls: 'lose', kicker: levelWord(level) });
  a.ch.play(entry.kind === 'boss' ? 'taunt' : 'facepalm');
  await S.wait(2.0);
  ttl.hide();
  const q = quoteOf(entry, 'lose');
  if (q) a.ch.say(q, 2600);
  a.ch.play(entry.kind === 'boss' ? 'cheer' : 'shrug');
  await S.wait(2.4);
  if (spec.stats) {
    S.act();
    S.ov.hintEl.classList.remove('on');
    S.ov.stats(spec.stats, L(`Level ${level} not cleared`, `Nivå ${level} inte avklarad`), spec.title || null);
    await S.waitInput(S.reduced ? 9 : 7);
  }
}

// ---------------------------------------------------------------------------
export async function gameOver(S, spec) {
  const level = spec.level || 1;
  const entry = characterForLevel(level);
  const st = { deck: deck52(13), cards: [] };
  for (let i = 0; i < 18; i++) st.cards.push({ c: st.deck[i], x: 0.1 + Math.random() * 0.8, d: 0.2 + i * 0.22, r: (Math.random() - 0.5) * 2 });
  const a = S.actor(entry.id, { x: 0.82, y: 1.02, h: fitH(S, 3, 0.62) });
  a.ch.setMood('sad');
  a.filter = 'grayscale(0.6) brightness(0.8)';
  S.hint();
  S.frame((t, dt) => {
    const { g, gf, W, H, u } = S;
    sky(g, W, H, [[0, '#050507'], [0.7, '#14070a'], [1, '#2a0a0e']]);
    glow(g, W / 2, H * 1.05, H * 0.8, 'rgba(255,60,40,0.7)', 0.35 + 0.05 * Math.sin(t * 5));
    for (const c of st.cards) {
      const k = span(t, c.d, c.d + 2.4);
      if (k <= 0) continue;
      const x = c.x * W + Math.sin(t + c.r) * 30 * u;
      const y = lerp(-80 * u, H * 0.85, ease.in(k));
      const burn = span(k, 0.55, 1);
      S.cards.draw(g, c.c, x, y, 80 * u, { rot: c.r * k * 3, flip: k * 1.5, alpha: 1 - burn, shadow: 0.3 });
      if (burn > 0 && burn < 1) {
        glow(g, x, y, 60 * u, 'rgba(255,120,40,0.9)', 0.6 * (1 - burn));
        S.fx.emit(40, dt, () => ({ kind: 'ember', x: x + (Math.random() - 0.5) * 60 * u, y: y + (Math.random() - 0.5) * 80 * u, vx: (Math.random() - 0.5) * 40 * u, vy: -(60 + Math.random() * 80) * u, g: -0.05, drag: 0.3, size: (1.5 + Math.random() * 2) * u, life: 2, color: Math.random() < 0.5 ? '#ff8a3d' : '#ffd23f' }));
      }
    }
    S.fx.emit(10, dt, () => ({ kind: 'smoke', x: Math.random() * W, y: H, vx: 0, vy: -30 * u, g: 0, drag: 0, size: 70 * u, life: 4, color: 'rgba(90,60,60,0.9)' }));
    vignette(gf, W, H, 0.7);
  });
  S.cue('gameover');
  await S.wait(0.8);
  S.shake(0.6);
  const ttl = S.ov.title(L('Game Over', 'Spelet slut'), L('The deck always gets another shuffle.', 'Kortleken får alltid en ny blandning.'), { cls: 'lose mid' });
  await S.wait(1.4);
  a.ch.play('lose');
  await S.wait(1.2);
  ttl.hide();
  const q = quoteOf(entry, 'lose');
  if (q) a.ch.say(q, 2600);
  await S.wait(2.4);
  if (spec.stats) {
    S.act();
    S.ov.hintEl.classList.remove('on');
    S.ov.stats(spec.stats, L('Game over', 'Spelet slut'), spec.title || null);
    await S.waitInput(7);
  }
}

// ---------------------------------------------------------------------------
export async function finale(S, spec) {
  const st = { deck: deck52(40), shells: 0 };
  const queen = ROSTER.find((c) => c.id === 'queen') || ROSTER[0];
  const cast = ROSTER.filter((c) => c.kind !== 'boss' || c.id !== 'queen');
  const W0 = S.W;
  S.ov.letterbox(true);
  S.hint();
  S.frame((t, dt) => {
    const { g, gf, W, H, u } = S;
    sky(g, W, H, [[0, '#02030c'], [0.6, '#10153a'], [1, '#3a1a4a']]);
    stars(g, W, H * 0.9, 260, t, 8);
    moon(g, W * 0.85, H * 0.16, 40 * u);
    // fireworks all night long
    const every = S.reduced ? 1.4 : 0.45;
    while (st.shells * every < t) {
      st.shells++;
      const x = W * (0.12 + Math.random() * 0.76), y = H * (0.12 + Math.random() * 0.3);
      S.fx.firework(x, y, { colors: PALETTES.royal, speed: (220 + Math.random() * 180) * u, n: 80 });
      S.cue('firework');
    }
    // golden card rain
    S.fxf.emit(S.reduced ? 6 : 18, dt, () => ({ kind: 'coin', x: Math.random() * W, y: -20, vx: 0, vy: 120 * u, g: 0.25, drag: 0.2, size: 9 * u, life: 6, color: '#ffd76a' }));
    cardRing(S, st, t, { form: span(t, 0.2, 2.2), cy: H * 0.42, r: 1.05, spin: 0.25, n: 40 });
    spotlight(g, W * 0.5, -20, 0, H * 1.1, W * 0.55, 'rgba(255,220,240,0.22)');
    vignette(gf, W, H, 0.45);
  });
  S.cue('fanfare');
  // act 1: the Queen of Patience crowns the player
  const q = S.actor(queen.id, { x: 0.5, y: 1.04, h: 0.82 });
  q.ch.setMood('happy');
  await S.wait(0.6);
  q.ch.play('celebrate');
  let ttl = S.ov.title(L('Champion of Patience!', 'Tålamodets mästare!'), L('All forty levels conquered', 'Alla fyrtio nivåer avklarade'), { kicker: L('Grand finale', 'Stora finalen') });
  await S.wait(2.6);
  ttl.hide();
  q.ch.say(L('Long live the new ruler of the deck!', 'Länge leve kortlekens nya härskare!'), 2600);
  await S.wait(2.6);
  S.removeActor(q);
  // act 2: the whole cast parades through, a few at a time
  const per = S.W / S.H < 1 ? 3 : 6;
  for (let i = 0; i < cast.length && !S.skipping; i += per) {
    const grp = cast.slice(i, i + per);
    const h = fitH(S, per, 0.5);
    const as = grp.map((e, j) => {
      const a = S.actor(e.id, { x: (j + 0.5) / per, y: 1.5, h });
      a.ch.setMood('excited');
      return a;
    });
    const t0 = S.actT;
    const rise = () => {
      const k = ease.back(clamp((S.actT - t0) / 0.7, 0, 1));
      as.forEach((a) => { if (a.wrap.isConnected) a.y = lerp(1.5, 1.04, k); });
      if (k < 1 && !S.dead) requestAnimationFrame(rise);
    };
    rise();
    as.forEach((a, j) => a.ch.play(['cheer', 'dance', 'clap', 'wave'][(i + j) % 4]));
    if (i === 0) S.ov.caption(L('Thank you for playing Super Solitaire!', 'Tack för att du spelade Super Solitaire!'), null, 3600);
    await S.wait(2.4);
    as.forEach((a) => S.removeActor(a));
  }
  void W0;
  ttl = S.ov.title(L('The End', 'Slut'), L('…or deal again?', '…eller ska vi lägga en till?'), { cls: 'mid' });
  await S.wait(2.4);
  if (spec.stats) {
    ttl.hide();
    S.act();
    S.ov.hintEl.classList.remove('on');
    S.ov.stats(spec.stats, L('Champion!', 'Mästare!'), spec.title || null);
    await S.waitInput(9);
  }
}

export { rng };
