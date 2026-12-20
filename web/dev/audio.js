// Super Solitaire: audio lab (dev page). Lists every track and effect and
// exposes an offline renderer (window.audioLab) used by the audio checks.

import { audio, useContext, buses } from '../js/audio/engine.js';
import { INSTRUMENTS, playDrum } from '../js/audio/instruments.js';
import { INSTRUMENT_RANGES, LEAD_RANGE } from '../js/audio/styles.js';
import {
  playMusic, stopMusic, setSolo, getBeat, TRACKS, describeTrack, currentTrackInfo, scheduleMusicUntil, musicReady, compose,
} from '../js/audio/music.js';
import { sfx, SFX_NAMES } from '../js/audio/sfx.js';

const $ = (id) => document.getElementById(id);
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
let playingBtn = null;

function trackButton(key, label, parent) {
  const d = describeTrack(key);
  const b = document.createElement('button');
  b.className = 't';
  b.innerHTML = `<span class="${d.boss ? 'boss' : ''}">${label}</span>`
    + `<small>${d.groove} · ${d.key.en} · ${d.bpm} bpm · ${d.lead} · loop ${fmt(d.seconds)}</small>`;
  b.addEventListener('click', async () => {
    await audio().unlock();
    playMusic(key);
    if (playingBtn) playingBtn.classList.remove('playing');
    playingBtn = b;
    b.classList.add('playing');
  });
  parent.appendChild(b);
}

for (const k of ['title', 'menu', 'victory', 'gameover']) {
  trackButton(k, `${k} – ${describeTrack(k).name.en}`, $('themes'));
}
TRACKS.forEach((t, i) => {
  trackButton(i, `${i + 1}. ${t.name.en} <em style="opacity:.6">(${t.scene})</em>${t.boss ? ' ★ boss' : ''}`, $('tracks'));
});
for (const name of SFX_NAMES) {
  const b = document.createElement('button');
  b.textContent = name;
  b.addEventListener('click', async (e) => {
    await audio().unlock();
    const r = b.getBoundingClientRect();
    sfx(name, { pan: (r.left + r.width / 2) / innerWidth * 2 - 1 });
    if (e.shiftKey && name === 'deal') for (let k = 1; k < 8; k++) sfx('deal', { delay: k * 0.09, pan: -0.6 + k * 0.17 });
  });
  b.addEventListener('pointerenter', () => sfx('hover'));
  $('sfx').appendChild(b);
}
$('stop').addEventListener('click', () => {
  stopMusic(1);
  if (playingBtn) playingBtn.classList.remove('playing');
});
$('mv').addEventListener('input', (e) => audio().setMusicVolume(Number(e.target.value)));
$('sv').addEventListener('input', (e) => audio().setSfxVolume(Number(e.target.value)));
$('mute').addEventListener('change', (e) => audio().setMuted(e.target.checked));

(function loop() {
  const b = getBeat();
  $('beat').style.opacity = String(0.15 + 0.85 * b);
  $('beat').style.transform = `scale(${1 + 0.4 * b})`;
  const info = currentTrackInfo();
  $('now').textContent = info ? `▶ ${info.name.en} – ${info.groove}, ${info.key.en}, ${info.bpm} bpm` : 'Click anything to unlock audio.';
  requestAnimationFrame(loop);
}());

// ---------------------------------------------------------------------------
// Offline rendering (used by the automated audio checks)
// ---------------------------------------------------------------------------

function wav(buf) {
  const ch = buf.numberOfChannels;
  const n = buf.length;
  const bytes = 44 + n * ch * 4;
  const dv = new DataView(new ArrayBuffer(bytes));
  const str = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); dv.setUint32(4, bytes - 8, true); str(8, 'WAVE');
  str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 3, true); dv.setUint16(22, ch, true);
  dv.setUint32(24, buf.sampleRate, true); dv.setUint32(28, buf.sampleRate * ch * 4, true);
  dv.setUint16(32, ch * 4, true); dv.setUint16(34, 32, true);
  str(36, 'data'); dv.setUint32(40, n * ch * 4, true);
  const data = [...Array(ch)].map((_, c) => buf.getChannelData(c));
  let o = 44;
  let nan = 0;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < ch; c++) {
      let x = data[c][i];
      if (!Number.isFinite(x)) { nan++; x = 0; }
      dv.setFloat32(o, x, true);
      o += 4;
    }
  }
  return { bytes: new Uint8Array(dv.buffer), nan };
}

function b64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}

async function render(what, seconds = 20, { sfxName = null, rate = 44100, setup = null, solo = null } = {}) {
  setSolo(solo);
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  useContext(ctx);
  await musicReady();
  if (setup && !sfxName) setup();
  else if (sfxName) {
    if (setup) setup(sfx);
    else sfx(sfxName);
  } else if (what !== null) {
    // pump the scheduler in chunks, as the live lookahead timer does
    playMusic(what);
    const CHUNK = 0.5;
    for (let t = CHUNK; t < seconds; t += CHUNK) {
      ctx.suspend(t).then(() => {
        scheduleMusicUntil(t + CHUNK + 0.1);
        ctx.resume();
      });
    }
    scheduleMusicUntil(CHUNK + 0.1);
  }
  const buf = await ctx.startRendering();
  setSolo(null);
  const { bytes, nan } = wav(buf);
  return { wav: b64(bytes), nan };
}

window.audioLab = {
  render,
  renderSolo: (what, seconds, solo) => render(what, seconds, { solo }),
  parts: (what) => compose(what).parts.map((p) => p.id),
  renderSfx: (name, seconds = 4) => render(null, seconds, { sfxName: name }),
  renderDeals: (seconds = 2) => render(null, seconds, {
    sfxName: 'deal',
    setup: (fx) => { for (let k = 0; k < 10; k++) fx('deal', { delay: k * 0.11, pan: -0.8 + k * 0.17 }); },
  }),
  /** A scale phrase on one instrument (or a drum), for level calibration. */
  renderInstrument: (name, seconds = 6) => render(null, seconds, {
    setup: () => {
      const dest = buses().musicBus;
      if (!INSTRUMENTS[name]) {
        for (let k = 0; k < 24; k++) playDrum(dest, 0.1 + k * 0.25, name, 0.8);
        return;
      }
      const r = LEAD_RANGE[name] || INSTRUMENT_RANGES[name];
      const lo = Math.max(r[0], Math.min(r[1] - 12, Math.round((r[0] + r[1]) / 2) - 6));
      const steps = [0, 2, 4, 5, 7, 9, 11, 12, 11, 9, 7, 5, 4, 2, 0, 4, 7, 12];
      steps.forEach((x, k) => INSTRUMENTS[name](dest, 0.1 + k * 0.3, lo + x, 0.8, 0.28));
    },
  }),
  INSTRUMENTS: Object.keys(INSTRUMENTS),
  SFX_NAMES,
  TRACKS,
};
