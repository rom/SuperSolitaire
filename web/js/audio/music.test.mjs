// Super Solitaire: tests for the pure music composer (run: node --test).
import test from 'node:test';
import assert from 'node:assert/strict';
import { compose, TRACKS, VENUES, INSTRUMENT_RANGES, THEME_IDS } from './composer.js';

const scores = TRACKS.map((_, i) => compose(i));
const mod12 = (x) => ((x % 12) + 12) % 12;
const leadNotes = (s) => s.parts.filter((p) => p.id === 'lead' || p.id === 'lead2')
  .flatMap((p) => p.events).sort((a, b) => a.s - b.s);

test('40 level tracks, each in the venue of its level', () => {
  assert.equal(TRACKS.length, 40);
  TRACKS.forEach((t, i) => {
    assert.match(t.id, /^L\d\d$/);
    assert.equal(t.scene, VENUES[i % 7], `level ${i + 1}`);
    assert.ok(t.name.en && t.name.sv, `names for ${t.id}`);
  });
  assert.equal(new Set(TRACKS.map((t) => t.name.en)).size, 40, 'English titles unique');
  assert.equal(new Set(TRACKS.map((t) => t.name.sv)).size, 40, 'Swedish titles unique');
  for (const L of [10, 20, 30, 40]) assert.ok(TRACKS[L - 1].boss, `level ${L} is a boss track`);
  assert.equal(TRACKS.filter((t) => t.boss).length, 4);
});

test('all tracks are distinct (melody, groove, key/tempo/instrumentation)', () => {
  const melodies = new Set(scores.map((s) => JSON.stringify(leadNotes(s).map((n) => [n.s, n.m, n.d]))));
  assert.equal(melodies.size, 40, 'lead melodies differ');
  const grooves = new Set(scores.map((s) => JSON.stringify(s.parts.find((p) => p.id === 'drums').events.map((e) => [e.s, e.k]))
    + JSON.stringify((s.parts.find((p) => p.id === 'comp') || { events: [] }).events.slice(0, 64).map((e) => [e.s, e.d]))));
  assert.equal(grooves.size, 40, 'drum + comping grooves differ');
  for (const v of VENUES) {
    const fam = scores.filter((s) => s.scene === v);
    const sig = fam.map((s) => `${s.info.key.en}|${s.bpm}|${s.info.lead}|${s.info.groove}`);
    assert.equal(new Set(sig).size, fam.length, `${v}: key/tempo/lead/groove combinations differ`);
    assert.equal(new Set(fam.map((s) => s.info.groove)).size, fam.length, `${v}: every track has its own groove`);
  }
});

test('notes stay inside the instrument ranges', () => {
  for (const s of scores.concat(THEME_IDS.map((k) => compose(k)))) {
    for (const p of s.parts) {
      if (p.kind !== 'notes') continue;
      for (const e of p.events) {
        const inst = e.i || p.inst;
        const r = INSTRUMENT_RANGES[inst];
        assert.ok(r, `${s.id}/${p.id}: unknown instrument ${inst}`);
        assert.ok(Number.isInteger(e.m) && e.m >= r[0] && e.m <= r[1], `${s.id}/${p.id}: ${inst} note ${e.m} outside ${r}`);
        assert.ok(e.v > 0 && e.v <= 1, `${s.id}/${p.id}: velocity ${e.v}`);
        assert.ok(e.d > 0, `${s.id}/${p.id}: length ${e.d}`);
      }
    }
  }
});

test('loop lengths are consistent', () => {
  for (const s of scores.concat(THEME_IDS.map((k) => compose(k)))) {
    assert.equal(s.stepsPerBar, s.meter.beats * s.meter.sub, s.id);
    assert.equal(s.steps, s.bars * s.stepsPerBar, s.id);
    assert.equal(s.sections.reduce((a, x) => a + x.bars, 0), s.bars, `${s.id}: sections fill the loop`);
    for (const p of s.parts) {
      for (const e of p.events) assert.ok(e.s >= 0 && e.s < s.steps, `${s.id}/${p.id}: event at ${e.s} outside loop ${s.steps}`);
    }
    const secs = s.steps * 60 / s.bpm / s.meter.sub;
    if (s.loop) {
      assert.ok(secs >= 30 && secs <= 160, `${s.id}: loop ${secs.toFixed(1)} s`);
      assert.equal(s.harmony.length, s.bars * 2, `${s.id}: harmony per half bar`);
    } else assert.ok(secs < 6, `${s.id}: sting ${secs.toFixed(1)} s`);
  }
  assert.equal(compose('victory').loop, false);
  assert.equal(compose('gameover').loop, false);
  assert.equal(compose('title').loop, true);
  assert.equal(compose('menu').loop, true);
});

test('melodies are musical: chord tones on strong beats, mostly stepwise, repeated motifs', () => {
  for (const s of scores) {
    const notes = leadNotes(s);
    assert.ok(notes.length >= 40, `${s.id}: lead has ${notes.length} notes`);
    const half = s.meter.beats === 3 ? s.stepsPerBar : s.stepsPerBar / 2;
    let strong = 0;
    let ok = 0;
    for (const n of notes) {
      if (n.s % half !== 0) continue;
      strong++;
      const ch = s.harmony[Math.floor(n.s / (s.stepsPerBar / 2))];
      if (ch.pcs.includes(mod12(n.m))) ok++;
    }
    assert.ok(ok / strong >= 0.9, `${s.id}: ${ok}/${strong} strong-beat notes are chord tones`);
    let steps = 0;
    let huge = 0;
    for (let i = 1; i < notes.length; i++) {
      const iv = Math.abs(notes[i].m - notes[i - 1].m);
      if (iv <= 4) steps++;
      if (iv > 12) huge++;
    }
    assert.ok(steps / (notes.length - 1) >= 0.6, `${s.id}: ${(100 * steps / notes.length).toFixed(0)}% small intervals`);
    assert.ok(huge / notes.length <= 0.03, `${s.id}: ${huge} leaps over an octave`);
    // the first A (or first chorus) comes back note for note later in the form
    const sec0 = s.sections[0];
    const later = s.sections.findIndex((x, i) => i > 0 && x.label === sec0.label);
    assert.ok(later > 0, `${s.id}: form repeats its first section`);
    const inSec = (sec) => notes.filter((n) => n.s >= sec.start * s.stepsPerBar && n.s < (sec.start + sec.bars) * s.stepsPerBar)
      .map((n) => [n.s - sec.start * s.stepsPerBar, n.m % 12]);
    const a = inSec(sec0).slice(0, 8);
    const b = inSec(s.sections[later]).slice(0, 8);
    assert.deepEqual(b, a, `${s.id}: repeated section starts with the same motif`);
  }
});

test('boss tracks are more intense than their venue siblings', () => {
  for (const L of [10, 20, 30, 40]) {
    const boss = scores[L - 1];
    const fam = scores.filter((s) => s.scene === boss.scene && !s.boss);
    const density = (s) => s.parts.find((p) => p.id === 'drums').events.length / (s.steps * 60 / s.bpm / s.meter.sub);
    const avgBpm = fam.reduce((a, s) => a + s.bpm, 0) / fam.length;
    assert.ok(boss.bpm > avgBpm, `L${L}: ${boss.bpm} bpm vs family ${avgBpm.toFixed(0)}`);
    assert.ok(boss.parts.some((p) => p.id === 'riff'), `L${L}: has horn/section riffs`);
    assert.ok(density(boss) > Math.max(...fam.map(density)) * 0.9, `L${L}: drum density`);
  }
});

test('composition is deterministic', async () => {
  const mod = await import(`./composer.js?again=${Date.now()}`);
  for (const i of [0, 9, 23, 39]) {
    assert.equal(JSON.stringify(mod.compose(i)), JSON.stringify(compose(i)), `track ${i}`);
  }
});
