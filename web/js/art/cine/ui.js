// Cinematics: DOM overlays — titles, captions, the stats panel, letterbox
// bars and the skip hint. Text is real DOM text (crisp at any resolution,
// readable by screen readers).
import { tr, getLang } from '../../i18n.js';

let injected = false;
export function injectCSS() {
  if (injected || typeof document === 'undefined') return;
  injected = true;
  const st = document.createElement('style');
  st.id = 'ss-cine-style';
  st.textContent = `
.ss-cine{position:absolute;inset:0;z-index:900;overflow:hidden;background:#05070a;contain:strict;
  font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff;cursor:pointer;
  opacity:0;transition:opacity .35s ease;-webkit-tap-highlight-color:transparent;user-select:none}
.ss-cine.fixed{position:fixed}
.ss-cine.on{opacity:1}
.ss-cine .w{position:absolute;inset:0;transform-origin:50% 50%;will-change:transform}
.ss-cine canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.ss-cine .actors{position:absolute;inset:0;pointer-events:none}
.ss-cine .actor{position:absolute;transform:translate(-50%,-100%);transform-origin:50% 100%}
.ss-cine .actor .ss-bubble{font-size:max(13px,calc(var(--cu)*1.7))}
.ss-cine .ui{position:absolute;inset:0;pointer-events:none;--cu:1vmin}
.ss-cine .flash{position:absolute;inset:0;opacity:0;pointer-events:none}
.ss-cine .lb{position:absolute;left:0;right:0;height:0;background:#000;transition:height .7s cubic-bezier(.2,.8,.2,1);z-index:3}
.ss-cine .lb.t{top:0}.ss-cine .lb.b{bottom:0}
.ss-cine.letterbox .lb{height:10.5%}
.ss-cine .ttl{position:absolute;left:0;right:0;top:8%;text-align:center;opacity:0;transform:translateY(-.6em) scale(.92);
  transition:opacity .6s ease,transform .8s cubic-bezier(.2,1.4,.4,1);z-index:4;padding:0 4vw}
.ss-cine .ttl.on{opacity:1;transform:none}
.ss-cine .ttl .m{font-weight:900;letter-spacing:.02em;line-height:1.02;font-size:clamp(28px,calc(var(--cu)*8.5),200px);
  background:linear-gradient(180deg,#fffbe6 0%,#ffe08a 42%,#f0a623 58%,#ffd76a 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 .05em 0 #7a4200) drop-shadow(0 .12em .18em rgba(0,0,0,.6))}
.ss-cine .ttl .s{margin-top:.35em;font-weight:700;font-size:clamp(15px,calc(var(--cu)*3.4),80px);color:#fff;
  text-shadow:0 2px 8px rgba(0,0,0,.8),0 0 18px rgba(0,0,0,.5);letter-spacing:.04em}
.ss-cine .ttl.boss .m{background:linear-gradient(180deg,#fff 0%,#ffb3c7 40%,#ff2d55 60%,#ff8aa5 100%);-webkit-background-clip:text;background-clip:text;
  filter:drop-shadow(0 .05em 0 #5a0016) drop-shadow(0 0 .3em rgba(255,40,90,.6))}
.ss-cine .ttl.lose .m{background:linear-gradient(180deg,#f2f6ff 0%,#b8c4d8 50%,#7d8aa3 100%);-webkit-background-clip:text;background-clip:text;
  filter:drop-shadow(0 .05em 0 #1b2333) drop-shadow(0 .12em .18em rgba(0,0,0,.6))}
.ss-cine .ttl.mid{top:38%}
.ss-cine .ttl.win{top:4.5%}
.ss-cine .ttl.win .m{font-size:clamp(26px,calc(var(--cu)*6),150px)}
.ss-cine .ttl.win .s{font-size:clamp(14px,calc(var(--cu)*2.6),64px)}
.ss-cine .ttl .k{display:inline-block;font-weight:800;font-size:clamp(12px,calc(var(--cu)*2.3),56px);letter-spacing:.35em;text-transform:uppercase;
  color:#ffd76a;border-top:1px solid rgba(255,215,106,.6);border-bottom:1px solid rgba(255,215,106,.6);padding:.25em 1em;margin-bottom:.5em}
.ss-cine .ttl.boss .k{color:#ff6b8b;border-color:rgba(255,80,120,.7)}
.ss-cine .lower{position:absolute;left:5%;bottom:14%;max-width:min(70%,1100px);opacity:0;transform:translateX(-1.5em);
  transition:opacity .5s ease,transform .7s cubic-bezier(.2,1,.3,1);z-index:4}
.ss-cine .lower.on{opacity:1;transform:none}
.ss-cine .lower .bar{display:block;height:.28em;width:4.5em;background:linear-gradient(90deg,#ffd76a,#ff8a3d);border-radius:9px;margin-bottom:.4em;font-size:clamp(14px,calc(var(--cu)*3),60px)}
.ss-cine .lower .n{font-weight:800;font-size:clamp(13px,calc(var(--cu)*2.6),56px);letter-spacing:.3em;text-transform:uppercase;color:#ffd76a;text-shadow:0 2px 6px #000}
.ss-cine .lower .m{font-weight:900;font-size:clamp(26px,calc(var(--cu)*7),170px);line-height:1.05;text-shadow:0 .05em 0 rgba(0,0,0,.4),0 .1em .4em rgba(0,0,0,.7)}
.ss-cine .lower .s{font-weight:600;font-size:clamp(14px,calc(var(--cu)*2.8),66px);opacity:.92;text-shadow:0 2px 8px #000;margin-top:.2em}
.ss-cine .cap{position:absolute;left:50%;bottom:6%;transform:translateX(-50%);max-width:86%;text-align:center;z-index:5;
  font-weight:700;font-size:clamp(15px,calc(var(--cu)*3.1),72px);line-height:1.3;padding:.35em .9em;border-radius:.6em;
  background:rgba(8,10,16,.62);box-shadow:0 .2em 1em rgba(0,0,0,.4);backdrop-filter:blur(6px);opacity:0;transition:opacity .4s ease}
.ss-cine .cap.on{opacity:1}
.ss-cine .cap .who{color:#ffd76a;margin-right:.45em}
.ss-cine .hint{position:absolute;right:2.2%;bottom:2.4%;font-size:clamp(11px,calc(var(--cu)*1.6),36px);opacity:0;color:#fff;
  text-shadow:0 1px 4px #000;transition:opacity .8s ease;z-index:6;letter-spacing:.04em}
.ss-cine .hint.on{opacity:.62}
.ss-cine .stats{position:absolute;left:50%;top:50%;transform:translate(-50%,-44%) scale(.9);opacity:0;z-index:7;
  min-width:min(86vw,25em);max-width:92vw;padding:1.1em 1.5em 1.2em;border-radius:1.1em;font-size:clamp(14px,calc(var(--cu)*2.6),60px);
  background:linear-gradient(160deg,rgba(28,22,48,.92),rgba(10,14,26,.94));border:1px solid rgba(255,215,106,.55);
  box-shadow:0 0 0 1px rgba(0,0,0,.5),0 1.2em 3em rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.12);
  transition:opacity .45s ease,transform .6s cubic-bezier(.2,1.3,.4,1);text-align:center}
.ss-cine .stats.on{opacity:1;transform:translate(-50%,-50%)}
.ss-cine .stats.low{top:auto;bottom:4%;transform:translate(-50%,10%) scale(.9)}
.ss-cine .stats.low.on{transform:translate(-50%,0)}
.ss-cine .stats h2{margin:0;font-size:1.55em;font-weight:900;color:#ffe08a;text-shadow:0 2px 0 #6a3a00,0 0 .6em rgba(255,200,80,.35)}
.ss-cine .stats .sub{margin:.15em 0 .7em;opacity:.8;font-size:.86em;font-style:italic}
.ss-cine .stats .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(6.2em,1fr));gap:.55em}
.ss-cine .stats .it{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:.6em;padding:.45em .3em;opacity:0;transform:translateY(.5em);transition:opacity .4s,transform .5s cubic-bezier(.2,1.4,.4,1)}
.ss-cine .stats .it.on{opacity:1;transform:none}
.ss-cine .stats .it .l{font-size:.66em;letter-spacing:.14em;text-transform:uppercase;opacity:.75}
.ss-cine .stats .it .v{font-size:1.35em;font-weight:800;font-variant-numeric:tabular-nums;margin-top:.1em}
.ss-cine .stats .it.xp .v{color:#8affc1}.ss-cine .stats .it.st .v{color:#7fd3ff}.ss-cine .stats .it.sr .v{color:#ffa27a}.ss-cine .stats .it.sc .v{color:#ffe08a}
.ss-cine .stats .go{margin-top:.9em;font-size:.74em;opacity:.7;letter-spacing:.06em}
.ss-cine .credits{position:absolute;left:0;right:0;top:100%;text-align:center;z-index:4;font-size:clamp(14px,calc(var(--cu)*3),64px);text-shadow:0 2px 8px #000}
.ss-cine .credits h3{margin:1.6em 0 .2em;font-size:.8em;letter-spacing:.3em;text-transform:uppercase;color:#ffd76a;font-weight:800}
.ss-cine .credits p{margin:.1em 0;font-weight:600}
@media (prefers-reduced-motion: reduce){.ss-cine .ttl,.ss-cine .lower,.ss-cine .stats,.ss-cine .it{transition-duration:.01s!important}}
`;
  document.head.appendChild(st);
}

const el = (tag, cls, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (parent) parent.appendChild(e);
  return e;
};

export const UI_TEXT = {
  skip: { en: 'Click or press any key to skip', sv: 'Klicka eller tryck på valfri tangent för att hoppa över' },
  cont: { en: 'Click or press any key to continue', sv: 'Klicka eller tryck på valfri tangent för att fortsätta' },
  score: { en: 'Score', sv: 'Poäng' },
  time: { en: 'Time', sv: 'Tid' },
  moves: { en: 'Moves', sv: 'Drag' },
  xp: { en: 'XP', sv: 'XP' },
  stamina: { en: 'Stamina', sv: 'Uthållighet' },
  strength: { en: 'Strength', sv: 'Styrka' },
};

export function fmtTime(v) {
  if (typeof v === 'string') return v;
  if (typeof v !== 'number' || !isFinite(v)) return '';
  const s = Math.max(0, Math.round(v > 36000 ? v / 1000 : v)); // accept ms or seconds
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export class Overlay {
  constructor(root) {
    this.ui = el('div', 'ui', root);
    this.lbT = el('div', 'lb t', root);
    this.lbB = el('div', 'lb b', root);
    this.flashEl = el('div', 'flash', root);
    this.hintEl = el('div', 'hint', this.ui);
    this.root = root;
    this.timers = [];
  }

  later(ms, fn) { this.timers.push(setTimeout(fn, ms)); }

  hint(text) {
    this.hintEl.textContent = tr(text);
    this.later(900, () => this.hintEl.classList.add('on'));
  }

  letterbox(on) { this.root.classList.toggle('letterbox', !!on); }

  flash(color = '#fff', ms = 380, a = 0.85) {
    const f = this.flashEl;
    f.style.transition = 'none';
    f.style.background = color;
    f.style.opacity = String(a);
    void f.offsetWidth;
    f.style.transition = `opacity ${ms}ms ease-out`;
    f.style.opacity = '0';
  }

  /** Centred title. o.cls: 'boss' | 'lose' | 'mid'; o.kicker: small text above. */
  title(main, sub, o = {}) {
    const t = el('div', `ttl ${o.cls || ''}`, this.ui);
    if (o.kicker) el('div', 'k', t).textContent = tr(o.kicker);
    const m = el('div', 'm', t);
    m.textContent = tr(main);
    if (sub) el('div', 's', t).textContent = tr(sub);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('on')));
    return {
      el: t,
      hide: () => { t.classList.remove('on'); this.later(700, () => t.remove()); },
    };
  }

  /** Lower-third name plate. */
  lower(kicker, main, sub) {
    const t = el('div', 'lower', this.ui);
    el('span', 'bar', t);
    if (kicker) el('div', 'n', t).textContent = tr(kicker);
    el('div', 'm', t).textContent = tr(main);
    if (sub) el('div', 's', t).textContent = tr(sub);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('on')));
    return { el: t, hide: () => { t.classList.remove('on'); this.later(700, () => t.remove()); } };
  }

  /** Subtitle line, optionally attributed. */
  caption(text, who, ms = 2600) {
    if (this.capEl) this.capEl.remove();
    const c = el('div', 'cap', this.ui);
    if (who) el('span', 'who', c).textContent = `${tr(who)}:`;
    c.appendChild(document.createTextNode(tr(text)));
    this.capEl = c;
    requestAnimationFrame(() => c.classList.add('on'));
    this.later(ms, () => { c.classList.remove('on'); this.later(500, () => c.remove()); });
    return c;
  }

  /**
   * Stats panel with counting numbers. stats: {score, time, moves, xpGained, stamina, strength};
   * stamina / strength may be numbers, strings or {from, to}.
   */
  stats(stats, heading, sub, o = {}) {
    const p = el('div', `stats ${o.low ? 'low' : ''}`, this.ui);
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-live', 'polite');
    el('h2', '', p).textContent = tr(heading);
    if (sub) el('div', 'sub', p).textContent = tr(sub);
    const grid = el('div', 'grid', p);
    const items = [];
    const add = (cls, label, value, fmt) => {
      if (value == null || value === '') return;
      const it = el('div', `it ${cls}`, grid);
      el('div', 'l', it).textContent = tr(label);
      const v = el('div', 'v', it);
      items.push({ it, v, value, fmt });
    };
    const s = stats || {};
    add('sc', UI_TEXT.score, s.score, (x) => Math.round(x).toLocaleString(getLang() === 'sv' ? 'sv-SE' : 'en-US'));
    add('tm', UI_TEXT.time, s.time, fmtTime);
    add('mv', UI_TEXT.moves, s.moves, (x) => String(Math.round(x)));
    add('xp', UI_TEXT.xp, s.xpGained ?? s.xp, (x) => `+${Math.round(x)}`);
    add('st', UI_TEXT.stamina, s.stamina, null);
    add('sr', UI_TEXT.strength, s.strength, null);
    el('div', 'go', p).textContent = tr(UI_TEXT.cont);
    requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('on')));
    const t0 = performance.now();
    items.forEach((x, i) => this.later(250 + i * 140, () => x.it.classList.add('on')));
    const show = (x, k) => {
      const val = x.value;
      if (typeof val === 'number') {
        x.v.textContent = x.fmt ? x.fmt(val * k) : String(Math.round(val * k));
      } else if (val && typeof val === 'object' && 'to' in val) {
        const from = +val.from || 0, to = +val.to || 0;
        x.v.textContent = `${Math.round(from)} → ${Math.round(from + (to - from) * k)}`;
      } else {
        x.v.textContent = x.fmt && typeof val === 'string' ? x.fmt(val) : String(val);
      }
    };
    items.forEach((x) => show(x, 0));
    const tick = () => {
      if (!p.isConnected) return;
      const k = Math.min(1, (performance.now() - t0 - 350) / 1100);
      items.forEach((x) => show(x, Math.max(0, 1 - Math.pow(1 - Math.max(0, k), 3))));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return p;
  }

  /** Scrolling credits (finale). */
  credits(blocks) {
    const c = el('div', 'credits', this.ui);
    for (const b of blocks) {
      if (b.h) el('h3', '', c).textContent = tr(b.h);
      for (const line of b.p || []) el('p', '', c).textContent = tr(line);
    }
    return c;
  }

  destroy() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }
}
