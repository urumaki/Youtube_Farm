// The video's closing times counted from its end (longer Short, owner 2026-12-29): a 30 s day stays as it was.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { makePlan, evaluate } from '../src/render/scene/timeline.js';
import { setProblem } from '../src/sim/problem.js';
import { makeMusic } from '../src/audio/music.js';

const at = () => new THREE.Vector3();
const JOBS = ['guard', 'farmer', 'baker', 'hunter', 'judge', 'merchant'];
// (the day of tests/split.test.js)
function day() {
  const state = {
    seed: 'split', date: '2026-12-22', day: 67, subscriberCount: 3270, weather: 'clear', buildings: [], houses: [], unlockedTiers: [], pendingConstruction: [],
    villagers: JOBS.map((job, id) => ({ id, job })), names: Object.fromEntries(JOBS.map((_, id) => [id, { name: `V${id}`, author: `a${id}`, day: 1 }])),
  };
  const diff = {
    date: state.date, day: 67, delta: 1, added: [], removed: [], events: [], requests: [], weather: 'clear', next: { remaining: 130, goal: 'the Hall of Justice opens' },
    named: [{ id: 100, job: 'peasant' }], buildingsStarted: [], buildingsCompleted: [],
    ...Object.fromEntries(['housesBuilt', 'housesRebuilt', 'housesRaised', 'housesAbandoned', 'housesRuined', 'housesReoccupied', 'unlocked'].map((k) => [k, []])),
    featured: [1, 3, 5].map((id) => ({ id, job: JOBS[id] })), scenes: { variants: {}, ambient: 'patrol', tavern: false, church: null }, story: { id: 'pig', cast: [] },
  };
  setProblem(state, diff, { on: true });
  return makePlan({ state, diff, houses: { shapes: new Map() }, animated: new Map(), buildings: { items: {} }, castle: { keep: at(), signPos: at() } });
}
const TIMES = [0, 1, 17, 24, 26, 28.5, 29.9];
const KEYS = ['phase', 'bridge', 'shadowRadius', 'camera', 'section', 'takeover', 'stats', 'cardFrom', 'firstEnd', 'flying', 'activeU'];
const snap = (plan, t) => {
  const ev = evaluate(plan, t);
  const o = { ...Object.fromEntries(KEYS.map((k) => [k, ev[k]])), active: ev.active?.id ?? null, progress: [...ev.progress] };
  return JSON.parse(JSON.stringify(o, (k, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v)));
};
const FIXTURE = new URL('./fixtures/evaluate-before.json', import.meta.url);

test('30 s days are what they were', () => {
  const plan = day();
  if (process.env.WRITE_FIXTURE) fs.writeFileSync(FIXTURE, JSON.stringify(TIMES.map((t) => snap(plan, t))) + '\n');
  assert.deepEqual(TIMES.map((t) => snap(plan, t)), JSON.parse(fs.readFileSync(FIXTURE, 'utf8')));
  assert.deepEqual(plan.clock, { update: 25, wide: 27.8, end: 30 });
});

test('the end moves with the video', () => {
  const plan = { ...day(), clock: { update: 70, wide: 72.8, end: 75 } };
  assert.equal(evaluate(plan, 71).section, 'wide');
  assert.equal(evaluate(plan, 73).section, 'cta');
  assert.equal(evaluate(plan, 73.2).bridge, 1);
  assert.ok(evaluate(plan, 74).bridge < 1);
  assert.equal(evaluate(plan, 61).phase, 0);
  assert.ok(evaluate(plan, 65).phase > 0);
  assert.ok(Math.abs(evaluate(plan, 70).phase - plan.dusk) < 1e-9);
  assert.deepEqual(evaluate(plan, 30).card, [66.5, 69.9]);
  assert.deepEqual(evaluate({ ...plan, card: [50, 54] }, 30).card, [50, 54]);
});

test('music as long as the video', () => {
  const [L] = makeMusic('split', '2026-12-22', 76);
  assert.equal(L.length, 76 * 48000);
  let quiet = 0;
  for (let i = 0; i < 74 * 48000; i++) {
    quiet = Math.abs(L[i]) < 1e-4 ? quiet + 1 : 0;
    assert.ok(quiet < 24000, `silence at ${i / 48000} s`);
  }
});
