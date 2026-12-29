// The "how it works" Shorts (owner 2026-12-22): when one comes out, who tells it, its timing on the voice, its sets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as THREE from 'three';
import { EPISODES, SPECIALS, EPISODE, END, PER_MONTH, GAP_DAYS, howtoDue, linesOf, queueOf, quietDay, shotsOf, tellerOf } from '../src/sim/howto.js';
import { estimatedTimes, lineTimes, loadShown, planShots, takeHowto, voiceDelay, voiceLines } from '../src/howto.js';
import { baseStateFor } from '../src/sim/state.js';
import { JOBS } from '../src/sim/tiers.js';
import { metadata } from '../src/publish/index.js';
import { schedule } from '../src/audio/tts/index.js';

const JOB_LIST = ['merchant', 'fletcher', 'hunter', 'merchant', 'baker', 'blacksmith', 'crier', 'stonemason', 'physician', 'miner', 'scholar', 'miller', 'guard', 'engineer', 'knight', 'cook', 'priest', 'beekeeper', 'carpenter', 'jester', 'woodcutter', 'tailor'];
const state = (o = {}) => ({ seed: 7, day: 100, date: '2027-01-31', villagers: JOB_LIST.map((job, id) => ({ id, job })), names: {
  0: { name: 'Old Merchant', author: 'a', day: 3, seenDay: 40 }, 1: { name: 'Fletch', author: 'b', day: 5, seenDay: 9 },
  2: { name: 'Woods', author: 'c', day: 5, seenDay: 9 }, 3: { name: 'New Merchant', author: 'd', day: 8, seenDay: 90 } }, ...o });
// the synced sounds that exist (hit() in sfx.js): any other name would be silent
const HIT_KINDS = new Set([...fs.readFileSync('src/audio/sfx.js', 'utf8').matchAll(/kind === '(\w+)'\) \{/g)].map((m) => m[1]));
const READY = EPISODES.map((e) => ({ ...e, draft: false }));
const COINS = READY.find((e) => e.id === 'coins'); // (one the test villagers can tell)
const many = Array.from({ length: 60 }, (_, i) => ({ ...COINS, id: `x${i}` }));
const plus = (date, n) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);

test('at most three a month, a week apart, never by a feast, and the same date gives the same answer', () => {
  const shown = [], month = {};
  for (let i = 0; i < 365; i++) {
    const date = plus('2027-01-01', i), s = state({ day: 100 + i }), r = howtoDue(s, { date, shown, episodes: many });
    assert.equal(howtoDue(s, { date, shown, episodes: many })?.ep.id, r?.ep.id);
    if (!r) continue;
    if (shown.length) assert.ok(Date.parse(date) - Date.parse(shown.at(-1).date) >= GAP_DAYS * 86400000);
    assert.ok(!['12-24', '12-23', '10-31', '10-30', '12-31', '12-30', '11-11', '11-10'].includes(date.slice(5)), date);
    shown.push({ id: r.ep.id, date });
    month[date.slice(0, 7)] = (month[date.slice(0, 7)] || 0) + 1;
    assert.equal(howtoDue(s, { date, shown, episodes: many }).ep.id, r.ep.id, 'made again after a failure: the same one');
  }
  assert.ok(Math.max(...Object.values(month)) <= PER_MONTH);
  assert.ok(shown.length >= 12, `${shown.length} in a year`);
  assert.equal(new Set(shown.map((s) => s.id)).size, shown.length, 'none twice');
});

test('the queue: the top of the list first, once out to the bottom, a new one before all the others (owner 2026-12-23)', () => {
  const eps = ['a', 'b', 'c'].map((id) => ({ ...COINS, id })), ids = (l) => l.map((e) => e.id).join('');
  assert.equal(ids(queueOf(eps)), 'abc');
  assert.equal(ids(queueOf(eps, [{ id: 'a', date: '2027-01-05' }])), 'bca');
  const out = [{ id: 'a', date: '2027-01-05' }, { id: 'b', date: '2027-01-15' }, { id: 'c', date: '2027-01-25' }];
  assert.equal(ids(queueOf(eps, out)), 'abc', 'all out: the oldest again');
  assert.equal(ids(queueOf(eps, [...out, { id: 'a', date: '2027-02-05' }])), 'bca');
  assert.equal(ids(queueOf([{ ...COINS, id: 'new' }, ...eps], out)), 'newabc');
  // through a year, three episodes: they come round in turn; a draft at the top, or one nobody can tell, only waits
  const shown = [], list = [{ ...eps[0], id: 'draft', draft: true }, { ...eps[0], id: 'nobody', jobs: ['gravedigger'] }, ...eps];
  for (let i = 0; i < 365; i++) {
    const date = plus('2027-01-01', i), r = howtoDue(state({ day: 100 + i }), { date, shown, episodes: list });
    if (r) shown.push({ id: r.ep.id, date });
  }
  assert.ok(shown.length >= 12);
  shown.forEach((s, i) => assert.equal(s.id, 'abc'[i % 3]));
});

test('a draft never comes out, nor one in the middle of a story, a timed event, or before the time-lapse', () => {
  for (let i = 0; i < 90; i++) assert.equal(howtoDue(state(), { date: plus('2027-01-05', i), episodes: EPISODES.map((e) => ({ ...e, draft: true })) }), null);
  const date = '2027-02-05';
  assert.ok(quietDay(state(), date));
  assert.ok(!quietDay(state({ storyArc: { id: 'raid' } }), date));
  assert.ok(!quietDay(state({ happening: { id: 'traders' } }), date));
  assert.ok(!quietDay(state({ day: 119 }), date), 'day 120 is a time-lapse');
  assert.ok(!quietDay(state({ ennoble: [{ day: 101, id: 1 }] }), date));
});

test('the teller has the trade and wrote last; a hunter tells of the owl while there is no falconer; blocked names never', () => {
  assert.deepEqual(tellerOf(state(), EPISODE.coins), { id: 3, name: 'New Merchant', job: 'merchant' });
  assert.equal(tellerOf(state(), EPISODE.coins, { names: ['@new merchant'] }).id, 0);
  assert.equal(tellerOf(state(), EPISODE.owl).name, 'Woods');
  const s = state();
  s.villagers[4].job = 'falconer';
  s.names[4] = { name: 'Hawk', author: 'e', day: 1 };
  assert.equal(tellerOf(s, EPISODE.owl).name, 'Hawk');
  assert.equal(tellerOf(state({ names: {} }), EPISODE.coins), null);
});

test('the kingdom stands still: only howto.json is written, and the next day goes on from the last saved one', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'howto-'));
  fs.mkdirSync(path.join(dir, 'history'));
  const live = JSON.parse(fs.readFileSync('state/kingdom.json', 'utf8'));
  const saved = { ...live, date: '2027-01-31', day: 100, storyArc: null, happening: null };
  fs.writeFileSync(path.join(dir, 'history', '2027-01-31.json'), JSON.stringify({ state: saved, diff: {} }));
  let date = '2027-02-01', due = null;
  while (!due) { due = takeHowto(baseStateFor(date, { dir }), { date, dir, episodes: READY }); if (!due) date = plus(date, 1); assert.ok(date < '2027-04-01'); }
  assert.deepEqual(loadShown(dir), [{ id: due.ep.id, date, villager: due.teller.id }]);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'history')), ['2027-01-31.json']);
  const today = baseStateFor(date, { dir }), next = baseStateFor(plus(date, 1), { dir });
  assert.equal(next.day, today.day, 'the day number did not move');
  assert.equal(next.commentsSeen, live.commentsSeen, 'the comments of both days are still to be read');
  // a day of the kingdom already simulated is not turned into an explanation
  fs.writeFileSync(path.join(dir, 'history', `${plus(date, 1)}.json`), '{}');
  assert.equal(takeHowto(today, { date: plus(date, 1), dir, episodes: many }), null);
  fs.rmSync(dir, { recursive: true });
});

test('every episode opens with its question on screen, has a title and hashtags of its own, and never says a name', () => {
  for (const ep of EPISODES) {
    assert.ok(ep.title.endsWith('?'), ep.id);
    assert.equal(ep.shots[0].say[0], ep.title);
    assert.ok(ep.jobs.every((j) => JOBS[j]), ep.id);
    assert.equal(shotsOf(ep).at(-1), END);
    assert.ok(linesOf(ep).every((l) => !/[{}<>]/.test(l.text)));
    const m = metadata({ state: { ...state(), subscriberCount: 3000 }, diff: { howto: ep } });
    assert.ok(m.title === ep.video && !/Day \d|#/.test(m.title) && !/Day \d/.test(m.description), m.title);
    assert.ok(m.title.length <= 50, `${m.title}: too long to be read whole on a phone`);
    const tags = m.description.match(/#\w+/g) || [];
    assert.ok(tags.length > 0 && tags.length <= 5 && new Set(tags).size === tags.length, `${ep.id} ${tags}`); // owner: never more than 5
  }
});

test('the King\'s own Shorts: a short title, at most five hashtags, an ending of their own, and only on the day the owner names', () => {
  for (const ep of SPECIALS) {
    assert.ok(EPISODE[ep.id] === ep && !EPISODES.includes(ep) && tellerOf(state(), ep).name === (ep.king ? 'The King' : ''), ep.id);
    assert.equal(shotsOf(ep).at(-1), ep.end);
    const m = metadata({ state: { ...state(), subscriberCount: 3000 }, diff: { howto: ep } }), tags = m.description.match(/#\w+/g) || [];
    assert.ok(m.title === ep.video && m.title.length <= 50 && !/Day \d|#/.test(m.title), m.title);
    assert.ok(tags.length > 0 && tags.length <= 5 && new Set(tags).size === tags.length, `${ep.id} ${tags}`);
    for (let i = 0; i < 90; i++) assert.notEqual(howtoDue(state(), { date: plus('2027-01-05', i) })?.id, ep.id);
  }
});

test('the voice sets the shots: each starts with its first word, after the pause of the one before', () => {
  for (const ep of EPISODES) {
    const lines = voiceLines(ep), lengths = lines.map((l) => l.text.length / 15), starts = schedule(lengths, lines.map(() => undefined), 170, lines.map((l) => l.pause));
    lines.forEach((l, i) => { if (i) assert.ok(starts[i] >= starts[i - 1] + lengths[i - 1] + l.pause - 1e-9); });
    const words = lines.flatMap((l, i) => { const w = l.text.split(/\s+/), d = lengths[i] / w.length; return w.map((x, k) => ({ w: x, s: starts[i] + k * d, e: starts[i] + (k + 1) * d })); });
    const times = lineTimes(lines, words), shots = planShots(ep, lines, times);
    assert.equal(shots[0].t0, 0);
    shots.forEach((s, i) => { if (i) assert.equal(s.t0, shots[i - 1].t1); assert.ok(s.says[0][0] >= s.t0 && s.says.at(-1)[1] < s.t1, `${ep.id} ${s.id}`); });
    const total = planShots(ep, lines, estimatedTimes(lines)).at(-1).t1;
    assert.ok(total > 35 && total < 75, `${ep.id} ${total}`);
  }
});

test('the King\'s Short speaks from the first frame (owner 2026-12-28); the other episodes after a breath of music', () => {
  const ep = EPISODE.kingtalk, lines = voiceLines(ep), n = lines[0].text.split(/\s+/).length;
  // (a line's file begins 0.03 s before its first sound, which is cut off)
  const words = lines.flatMap((l, i) => l.text.split(/\s+/).map((w, k) => ({ w, s: 3 * i + 0.03 + 0.1 * k, e: 3 * i + 0.1 + 0.1 * k })));
  const times = lineTimes(lines, words, voiceDelay(ep));
  assert.ok(Math.abs(times[0][0]) < 1e-9 && times[0][2].length === n);
  assert.equal(estimatedTimes(lines, voiceDelay(ep))[0][0], 0);
  for (const e of EPISODES) assert.ok(voiceDelay(e) > 0.3, e.id);
});

test('the sets: every shot is there, plays to the end, and its camera and notes are real points', async () => {
  const { fakeMaterials } = await import('./helpers/scene.js');
  const { buildShots, play } = await import('../src/render/scene/howto/index.js');
  const everyTrade = state({ names: Object.fromEntries(JOB_LIST.map((job, i) => [i, { name: `The ${job}`, author: `u${i}`, day: 1 }])) });
  for (const ep of [...EPISODES, ...SPECIALS.filter((e) => !e.town)]) {
    const lines = voiceLines(ep), teller = tellerOf(everyTrade, ep);
    assert.ok(teller, ep.id);
    const shots = buildShots({ id: ep.id, teller, shots: planShots(ep, lines, estimatedTimes(lines)) }, { M: fakeMaterials(), seed: 7 });
    assert.equal(shots.length, ep.shots.length + 1);
    const ok = (v) => [v.x, v.y, v.z].every(Number.isFinite);
    for (const s of shots) for (let k = 0; k <= 12; k++) {
      const u = play(s, s.t0 + (k / 12) * (s.t1 - s.t0)), c = s.cam(u, u * (s.t1 - s.t0));
      assert.ok(ok(c.pos) && ok(c.look) && c.pos.distanceTo(c.look) > 1, `${ep.id} ${s.id}`);
      for (const n of s.notes) assert.ok(ok(typeof n.pos === 'function' ? n.pos(u) : n.pos), `${ep.id} ${s.id} ${n.text}`);
      s.group.updateMatrixWorld(true);
      s.group.traverse((o) => { if (o.visible) assert.ok(o.matrixWorld.elements.every(Number.isFinite), `${ep.id} ${s.id} at ${u}`); });
    }
    for (const s of shots) for (const [u, kind] of s.hits?.(s.line, s.t1 - s.t0) || []) assert.ok(u >= 0 && u <= 1 && HIT_KINDS.has(kind), `${ep.id} ${s.id} ${u} ${kind}`);
    assert.ok(ep.king || shots[0].id === 'ask' && shots.at(-1).id === 'end' && shots.some((s) => s.name), 'the teller has a name tag');
  }
});

test('the arrow that slides off the breastplate stays outside it', async () => {
  const { fakeMaterials } = await import('./helpers/scene.js');
  const { buildShots, play } = await import('../src/render/scene/howto/index.js');
  const lines = voiceLines(EPISODE.arrows), shots = buildShots({ id: 'arrows', teller: tellerOf(state(), EPISODE.arrows), shots: planShots(EPISODE.arrows, lines, estimatedTimes(lines)) }, { M: fakeMaterials(), seed: 7 });
  const s = shots.find((x) => x.id === 'plate');
  for (let k = 0; k <= 30; k++) {
    play(s, s.t0 + (k / 30) * (s.t1 - s.t0));
    s.group.updateMatrixWorld(true);
    // the arrow's axis, from the point back along the shaft, against the widest box of the chest (x within 1.6, z behind 0.55)
    const arrow = s.group.children.filter((g) => g.visible && g.children.length).at(-1).children.find((g) => Math.abs(g.quaternion.length() - 1) < 1e-6 && g.children[0]?.children?.length === 3);
    assert.ok(arrow, 'the arrow');
    for (let d = -1.5; d >= -9; d -= 0.5) { const p = arrow.localToWorld(new THREE.Vector3(0, d, 0)); if (Math.abs(p.x) < 1.6 && p.y > 0.8 && p.y < 4.4) assert.ok(p.z > 0.55, `u ${k / 30}: shaft at ${p.toArray().map((v) => v.toFixed(2))}`); }
  }
});
