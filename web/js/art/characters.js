// Super Solitaire — illustrated, animated characters.
//
// Characters are drawn procedurally as layered SVG (gradients, patterns,
// hundreds of strokes for hair and fabric) and brought to life by a rig
// (see ./chars/rig.js): breathing, blinking, eye saccades, mood blending,
// lip-sync visemes and keyframed gestures with IK-driven arms that deal,
// riffle, bridge and fan real-looking playing cards.
//
// Public API (see docs/INTERFACES.md):
//   VENUES                          ['bar','resort','lounge','livingroom','breakroom','cafe','beach']
//   ROSTER                          every character: hosts, guests, bosses
//   characterForLevel(level)        -> roster entry for campaign level 1..40
//   createCharacter(id, opts)       -> live actor handle {el, play, setMood, say, destroy, ...}
//   portraitSVG(id, size)           -> static head-and-shoulders SVG markup
//   ANIMATIONS, MOODS               the names play() and setMood() accept

import { ROSTER as CAST, VENUES as V } from './chars/roster.js';
import { buildSVG, VENUE_TABLE } from './chars/build.js';
import { Actor, MOODS as MOOD_TABLE, restTransforms } from './chars/rig.js';
import { tr, getLang } from '../i18n.js';

export const VENUES = V;
export const ROSTER = CAST;
export const MOODS = ['neutral', 'happy', 'excited', 'sad', 'surprised', 'smug', 'worried', 'thinking', 'angry', 'nervous'].filter((m) => MOOD_TABLE[m]);
export const ANIMATIONS = ['idle', 'wave', 'cheer', 'clap', 'think', 'shrug', 'facepalm', 'dance', 'point', 'sip', 'shuffle', 'deal', 'fan', 'taunt', 'celebrate', 'lose', 'enter', 'exit'];

const BY_ID = new Map(ROSTER.map((c) => [c.id, c]));
let uidCounter = 0;

export function characterById(id) {
  return BY_ID.get(id) || ROSTER[0];
}

/** Insert the rest pose into freshly built markup (so it looks right before the first frame). */
function withRestPose(svg, geom, traits) {
  const pose = restTransforms(geom, traits);
  let out = svg;
  for (const [k, v] of Object.entries(pose)) {
    if (k.includes('@')) {
      const [shape, side] = k.split('@');
      // show the rest shape on that side: the hand groups are in L then R order
      const tag = `data-p="${shape}" style="display:none"`;
      const idx = side === 'L' ? out.indexOf(tag) : out.indexOf(tag, out.indexOf('data-p="hR"'));
      if (idx >= 0) out = out.slice(0, idx) + `data-p="${shape}"` + out.slice(idx + tag.length);
    } else {
      out = out.replace(`data-p="${k}"`, `data-p="${k}" transform="${v}"`);
    }
  }
  return out;
}

let styleInjected = false;
function injectStyle() {
  if (styleInjected || typeof document === 'undefined') return;
  styleInjected = true;
  const st = document.createElement('style');
  st.textContent = `
.ss-char{position:relative;width:100%;height:100%;pointer-events:none;user-select:none}
.ss-char>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.ss-bubble{position:absolute;left:50%;top:0;transform:translate(-50%,-8%) scale(.6);opacity:0;
  max-width:min(92%,22em);padding:.55em .95em;border-radius:1.1em;background:#fffaf0;color:#2a1608;
  font:600 clamp(12px,1.6vmin + 4px,34px)/1.25 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center;
  box-shadow:0 .3em 1.2em rgba(0,0,0,.35),inset 0 -2px 0 rgba(0,0,0,.08);
  transition:opacity .18s ease,transform .28s cubic-bezier(.2,1.6,.4,1);z-index:2;white-space:normal;width:max-content}
.ss-bubble::after{content:"";position:absolute;left:50%;bottom:-.55em;width:1.1em;height:1.1em;background:inherit;
  transform:translateX(-50%) rotate(45deg);border-radius:0 0 .25em 0;box-shadow:.2em .2em .4em rgba(0,0,0,.12)}
.ss-bubble.on{opacity:1;transform:translate(-50%,-8%) scale(1)}
.ss-char.portrait .ss-bubble{top:-6%}
@media (prefers-reduced-motion:reduce){.ss-bubble{transition:opacity .2s}}
`;
  document.head.appendChild(st);
}

/**
 * Create a live, animated character.
 * opts: {size?: px height (width = 0.8 × size; default: fill the parent),
 *        mirror:false, framing:'half'|'portrait',
 *        table:false|true|'bar'|'teak'|'piano'|'oak'|'laminate'|'marble'|'driftwood'|'felt'|'wood'
 *              (true = the table of the character's venue; the arms rest on it, cards lie on it)}
 * Returns {el, entry, play(anim) -> Promise, setMood(m), say(text|{en,sv}, ms) -> Promise,
 *          lookAt(x, y), setPaused(p), quote(kind) -> string, destroy()}.
 */
export function createCharacter(id, opts = {}) {
  injectStyle();
  const entry = characterById(id);
  const traits = entry.traits;
  const u = `ss${++uidCounter}${entry.id}-`;
  const framing = opts.framing === 'portrait' ? 'portrait' : 'half';
  const table = opts.table === true ? VENUE_TABLE[entry.scene] || 'wood' : opts.table || false;
  const built = buildSVG(traits, u, { framing, mirror: !!opts.mirror, table });
  const el = document.createElement('div');
  el.className = `ss-char ss-${entry.kind} ${framing}`;
  el.dataset.character = entry.id;
  if (opts.size) {
    el.style.height = `${opts.size}px`;
    el.style.width = `${Math.round(opts.size * (framing === 'portrait' ? 1 : 0.8))}px`;
  }
  // markup is generated entirely by this module from static data (no user input)
  el.innerHTML = withRestPose(built.svg, built.geom, traits);
  const bubble = document.createElement('div');
  bubble.className = 'ss-bubble';
  bubble.setAttribute('role', 'status');
  bubble.setAttribute('aria-live', 'polite');
  el.appendChild(bubble);
  const svg = el.querySelector('svg');
  const actor = new Actor(svg, built.geom, traits, { kind: entry.kind, mirror: !!opts.mirror });
  let bubbleTimer = 0;

  return {
    el,
    entry,
    setMood: (m) => actor.setMood(m),
    play: (anim) => actor.play(anim),
    say(text, ms) {
      const s = typeof text === 'string' ? text : tr(text);
      const dur = ms || 900 + s.length * 55;
      bubble.textContent = s;
      bubble.classList.add('on');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubble.classList.remove('on'), dur);
      return actor.say(s, dur);
    },
    lookAt: (x, y) => actor.lookAt(x, y),
    setPaused: (p) => actor.setPaused(p),
    /** A random line of a quote category ('greet' | 'win' | 'lose' | 'taunt' | 'think') in the current language. */
    quote(kind, lang = getLang()) {
      const q = entry.quotes[kind];
      const list = (q && (q[lang] || q.en)) || [];
      return list[Math.floor(Math.random() * list.length)] || '';
    },
    destroy() {
      clearTimeout(bubbleTimer);
      actor.destroy();
      el.remove();
    },
  };
}

/** Static head-and-shoulders SVG markup (unique ids per call). */
export function portraitSVG(id, size = 128) {
  const entry = characterById(id);
  const u = `sp${++uidCounter}${entry.id}-`;
  const built = buildSVG(entry.traits, u, { framing: 'portrait' });
  const svg = withRestPose(built.svg, built.geom, entry.traits);
  return svg.replace('<svg ', `<svg width="${size}" height="${size}" `);
}

/** Static half-body SVG markup (for stills, e.g. menus or the help pages). */
export function figureSVG(id, height = 300, opts = {}) {
  const entry = characterById(id);
  const u = `sf${++uidCounter}${entry.id}-`;
  const table = opts.table === true ? VENUE_TABLE[entry.scene] || 'wood' : opts.table || false;
  const built = buildSVG(entry.traits, u, { framing: 'half', table, mirror: !!opts.mirror });
  const svg = withRestPose(built.svg, built.geom, entry.traits);
  return svg.replace('<svg ', `<svg width="${Math.round(height * 0.8)}" height="${height}" `);
}

/** Venue of a campaign level: VENUES[(level-1) % 7]. */
export function venueForLevel(level) {
  const l = Math.max(1, Math.round(level) || 1);
  return VENUES[(l - 1) % VENUES.length];
}

/**
 * The character at a campaign level (1..40): the challenger on levels 10, 20,
 * 30 and 40, otherwise the venue's host or one of its guests, cycling
 * host → guest → guest each time the venue comes round again.
 */
export function characterForLevel(level) {
  const l = Math.max(1, Math.min(40, Math.round(level) || 1));
  const boss = ROSTER.find((c) => c.kind === 'boss' && c.level === l);
  if (boss) return boss;
  const venue = venueForLevel(l);
  const host = ROSTER.find((c) => c.kind === 'host' && c.scene === venue);
  const guests = ROSTER.filter((c) => c.kind === 'guest' && c.scene === venue);
  const list = [host, ...guests].filter(Boolean);
  // count the earlier visits to this venue that were not challenger levels
  let visit = 0;
  for (let k = l - VENUES.length; k >= 1; k -= VENUES.length) if (!ROSTER.some((c) => c.kind === 'boss' && c.level === k)) visit++;
  return list[visit % list.length];
}

/** The host of a venue. */
export function hostForVenue(venue) {
  return ROSTER.find((c) => c.kind === 'host' && c.scene === venue) || ROSTER[0];
}
