// Owner 2026-12-29, the longer Short: the shots in order (src/render/scene/longPlan.js), each as long as its lines.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { makePlan, evaluate } from '../src/render/scene/timeline.js';
import { storyFor } from '../src/sim/stories.js';
import { setProblem } from '../src/sim/problem.js';
import { groupSeconds } from '../src/sim/long.js';
import { RAID_SHOTS } from '../src/render/scene/stories/raid.js';

const at = () => new THREE.Vector3();
const JOBS = ['guard', 'farmer', 'baker', 'hunter', 'judge', 'merchant', 'potter', 'tailor', 'cook', 'miller', 'barber', 'tanner'];
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** A longer day: `people` with a scene (ids), `fresh` of them arrived today; `extra` goes in the day. */
function day({ people = [1, 2, 3], fresh = [], fill = [], group = [], quiet = 11, buildings = [], ...extra } = {}, times = null) {
  const villagers = range(0, 40).map((id) => ({ id, job: JOBS[id % 12] }));
  const state = { seed: 'long', date: '2026-12-22', day: 67, subscriberCount: 41, weather: 'clear', buildings: [], houses: [], unlockedTiers: [], pendingConstruction: [], villagers,
    names: Object.fromEntries(villagers.map(({ id }) => [id, { name: `V${id}`, author: `a${id}`, day: 1 }])) };
  const f = (id, part) => ({ id, name: `V${id}`, job: JOBS[id % 12], today: fresh.includes(id), with: null, pair: null, variant: null, part });
  const featured = [...people.map((id) => f(id, 'day')), ...fill.map((id) => f(id, 'fill')), ...(quiet === null ? [] : [{ ...f(quiet, 'quiet'), rota: true }])];
  const diff = { date: state.date, day: 67, long: true, delta: 0, added: [], removed: [], events: [], requests: [], weather: 'clear', named: fresh.map((id) => ({ id, name: `V${id}`, job: JOBS[id % 12] })), next: { remaining: 130, goal: 'the Hall of Justice opens' },
    buildingsStarted: buildings, buildingsCompleted: [], ...Object.fromEntries(['housesBuilt', 'housesRebuilt', 'housesRaised', 'housesAbandoned', 'housesRuined', 'housesReoccupied', 'unlocked'].map((k) => [k, []])),
    featured, group: group.map((id) => ({ id, name: `V${id}`, job: JOBS[id % 12] })), scenes: { variants: Object.fromEntries(featured.map((x) => [x.id, null])), ambient: null, tavern: false, church: null }, ...extra };
  if (typeof diff.story === 'string') diff.story = storyFor(state, diff.story) ?? { id: diff.story.split(':')[0], step: diff.story.split(':')[1], cast: [] };
  setProblem(state, diff, { on: true });
  const items = Object.fromEntries(['market', 'tavern', ...buildings, 'engineer_workshop'].map((id) => [id, { focus: at(), lot: { rot: 0 } }]));
  return { state, diff, plan: makePlan({ state, diff, houses: { shapes: new Map() }, animated: new Map(), buildings: { items }, castle: { keep: at(), signPos: at() }, times }) };
}
const name = (t) => (t.whole ? 'whole' : t.kind === 'event' ? (t.part ? `event ${t.part}` : t.id) : t.levelUp ? 'level' : t.kind === 'villager' ? `${t.slot} ${t.id}` : t.kind);
const names = (d) => d.plan.targets.map(name);
const startOf = (d, what) => d.plan.targets.find((t) => name(t) === what).t0;

test('order: opening, news, ending, caravan, people, group, interior, quiet', () => {
  const d = day({ story: { id: 'pig', cast: [] }, buildings: ['court', 'chapel'], people: [1, 2, 3, 4], fresh: [3, 4], group: [20, 21, 22], signs: [{ id: 30, name: 'V30' }],
    scenes: { variants: {}, ambient: null, tavern: true, church: null } });
  assert.deepEqual(names(d), ['event a', 'building', 'building', 'sign_30', 'event b', 'caravan', 'day 1', 'day 2', 'day 3', 'day 4', 'group', 'tavern', 'quiet 11']);
  assert.equal(d.plan.targets[0].t0, 0);
});

test('the ending comes at 18 to 32 s; with little news those who chose a trade go before it, never a newcomer before the caravan', () => {
  const d = day({ story: { id: 'pig', cast: [] }, people: [5, 1, 2, 3, 4], fresh: [5, 4] }); // (a newcomer who complained comes first)
  const order = names(d), end = order.indexOf('event b');
  assert.ok(startOf(d, 'event b') >= 18 && startOf(d, 'event b') <= 32, `${startOf(d, 'event b')} s`);
  assert.deepEqual(order.slice(1, end), ['day 1', 'day 2', 'day 3']);
  assert.deepEqual(order.slice(end + 1), ['caravan', 'day 5', 'day 4', 'quiet 11']);
  for (const extra of [{}, { people: [] }, { people: [], fill: [6, 7, 8, 9, 10] }, { people: [1], fresh: [1] }, { buildings: ['court', 'chapel'], signs: [{ id: 30 }, { id: 31 }], housesAbandoned: [] }]) {
    const e = day({ story: { id: 'pig', cast: [] }, ...extra }), o = names(e);
    const c = o.indexOf('caravan'), first = e.plan.targets.findIndex((t) => t.kind === 'villager' && e.diff.named.some((n) => n.id === t.id));
    if (first >= 0) assert.ok(c < first, o.join(' '));
    if (o.length > 6) assert.ok(startOf(e, 'event b') >= 17.9 && startOf(e, 'event b') <= 32, `${o.join(' ')}: ${startOf(e, 'event b')}`);
    assert.equal(o.at(-1), 'quiet 11');
  }
});

test('events of two shots keep them together', () => {
  for (const [story, second] of [[{ id: 'explore', zone: 'ruins', cast: [] }, 'explore_map'], [{ id: 'noble', cast: [] }, 'noble_manor'], [{ id: 'race', step: 'results', cast: [] }, 'race_crown'], [{ id: 'pardon', cast: [] }, 'pardon_gold']]) {
    const d = day({ story, buildings: ['court'] });
    assert.deepEqual(d.plan.targets.slice(0, 2).map((t) => t.kind), ['event', 'event'], story.id);
    assert.equal(d.plan.targets[1].id, second);
  }
});

test("the riddle's new Engineers begin their workshop after the answer, not before it", () => {
  const d = day({ story: { id: 'riddle', step: 'answer', workshop: true, winners: [{ id: 30 }], cast: [] }, buildings: ['court'] }), o = d.plan.targets.map((t) => t.id);
  const last = d.plan.targets.findLastIndex((t) => t.kind === 'event');
  assert.ok(o.indexOf('engineer_workshop') === last + 1, o.join(' '));
});

test('a day without an event opens on its building, its caravan or a villager', () => {
  assert.equal(names(day({ buildings: ['court'] }))[0], 'building');
  assert.equal(names(day({ fresh: [1, 2] }))[0], 'caravan');
  const alone = names(day({ people: [], fill: [1, 2, 3, 4, 5] }));
  assert.equal(alone[0], 'castle', 'nobody new: the kingdom itself, as the problem says');
  assert.equal(alone.at(-1), 'quiet 11');
});

test('whole-video events first, then the caravan and the people, under the usual counter and card', () => {
  const d = day({ story: { id: 'raid', step: 'attack', houses: [], cast: [] }, fresh: [2], group: [20, 21], buildings: ['court'] });
  assert.deepEqual(names(d), [...RAID_SHOTS.attack.map(() => 'whole'), 'caravan', 'day 1', 'day 2', 'day 3', 'group', 'quiet 11']);
  const end = d.plan.targets.findLast((t) => t.whole).t1;
  assert.equal(evaluate(d.plan, end - 1).takeover, true);
  assert.equal(evaluate(d.plan, end + 1).takeover, false);
  const { card, clock, targets } = d.plan;
  assert.ok(card[0] >= targets.at(-1).t0 && card[1] <= targets.at(-1).t1, 'the coin card is over the quiet shot only');
  assert.ok(Math.abs(clock.update - targets.at(-1).t1) < 1e-9 && clock.wide > clock.update && clock.end > clock.wide);
});

test('the light of a whole-video event is its own; after it the day, and the evening only in the last 9 seconds', () => {
  const d = day({ story: { id: 'eclipse', cast: [] }, people: range(1, 6) }), { plan } = d;
  const end = plan.targets.findLast((t) => t.whole).t1;
  assert.equal(evaluate(plan, end + 2).phase, 0);
  assert.equal(evaluate(plan, plan.clock.update - 9.5).phase, 0);
  assert.ok(evaluate(plan, plan.clock.update + 1).phase > 0.5);
});

test('times are obeyed, and a split event plays as slowly as its lines need', () => {
  const free = day({ story: { id: 'pig', cast: [] }, group: [20, 21] });
  let t = 0;
  const shots = free.plan.targets.map((_, i) => { const t0 = t; t += 4 + (i % 3); return { t0, t1: t }; });
  const times = { shots: [...shots, { t0: t, t1: t + 3 }, { t0: t + 3, t1: t + 5.5 }], clock: { update: t, wide: t + 3, end: t + 5.5 } };
  const d = day({ story: { id: 'pig', cast: [] }, group: [20, 21] }, times);
  assert.deepEqual(names(d), names(free));
  assert.deepEqual(d.plan.targets.map((x) => ({ t0: x.t0, t1: x.t1 })), shots);
  assert.deepEqual(d.plan.clock, times.clock);
  const a = d.plan.targets[0];
  for (const x of d.plan.targets.filter((y) => y.split)) assert.ok(Math.abs(x.split.len - (a.t1 - a.t0) / a.split.a) < 1e-9);
  const skipped = day({ story: { id: 'pig', cast: [] }, group: [20, 21] }, { ...times, skip: [2], shots: shots.filter((_, i) => i !== 2) });
  assert.deepEqual(names(skipped), names(free).filter((_, i) => i !== 2));
});

test('the shortest lengths: a person 4.5 s, a building, a sign or a level 3.5, the group long enough to read', () => {
  const d = day({ story: { id: 'pig', cast: [] }, buildings: ['court'], group: range(20, 31), fresh: [1], signs: [{ id: 30, name: 'V30' }] });
  const min = Object.fromEntries(d.plan.targets.map((t) => [t.kind === 'villager' ? 'person' : t.kind === 'event' && t.id.startsWith('sign') ? 'sign' : t.kind, t.min]));
  assert.equal(min.person, 4.5); assert.equal(min.building, 3.5); assert.equal(min.sign, 3.5); assert.equal(min.group, groupSeconds(12));
  const a = d.plan.targets[0];
  assert.ok(Math.abs(a.min - a.split.len * a.split.a) < 1e-9);
});

test("the raid's fires follow its own shots, not the seconds of the video", () => {
  const src = fs.readFileSync(new URL('../src/render/scene/stories/raid.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /\bt > 24\b|\(t - BURNT\)|\(t - IGNITE/);
  const d = day({ story: { id: 'raid', step: 'attack', houses: [], cast: [] } });
  const own = d.plan.targets.filter((t) => t.whole), { at: table } = own[0].story;
  for (const t of own) assert.ok(Math.abs(table(t.t0) - t.table[0]) < 1e-9 && Math.abs(table((t.t0 + t.t1) / 2) - (t.table[0] + t.table[1]) / 2) < 1e-9);
  assert.ok(Math.abs(table(own.at(-1).t1 + 5) - (own.at(-1).table[1] + 5)) < 1e-9, 'after them, second by second');
});

test('no scene reads the seconds of the video: only from its own shot', () => {
  const dir = new URL('../src/render/scene/stories/', import.meta.url);
  const bad = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).flatMap((f) => fs.readFileSync(new URL(f, dir), 'utf8').split('\n')
    .map((line, i) => [f, i + 1, line]).filter(([, , line]) => /update\(t, t0, t1\)/.test(line) === false && /[^\w.](t) (>|<|>=|<=) ?\d|\(t - [A-Z]{2,}/.test(line)));
  assert.deepEqual(bad.filter(([f]) => !['zones.js', 'masterpiece.js'].includes(f)).map(([f, i]) => `${f}:${i}`), []);
});

test('scenes of the night come after all those of the day, just before the evening (5 December: day, night, day, night, day)', () => {
  const night = (extra) => day({ people: [1, 12, 3, 24, 5], group: [20, 21, 22], ...extra });
  const variants = Object.fromEntries([1, 3, 5, 11].map((id) => [id, null]).concat([[12, 'night'], [24, 'wall2night']]));
  const scenes = { variants, ambient: null, tavern: false, church: null };
  assert.deepEqual(names(night({ scenes })), ['castle', 'day 1', 'day 3', 'day 5', 'group', 'day 12', 'day 24', 'quiet 11']);
  const o = names(night({ scenes, story: { id: 'pig', cast: [] } }));
  assert.ok(o.indexOf('event b') < o.indexOf('day 12') && o.indexOf('group') < o.indexOf('day 12') && o.at(-1) === 'quiet 11', o.join(' '));
});

test('in the group an apprentice has the trade alone under the name: "at 3,400 subs" was cut', () => {
  const src = fs.readFileSync(new URL('../src/render/scene/timeline.js', import.meta.url), 'utf8');
  assert.match(src, /sub: jobSub\(n\)\.split\(' · at '\)\[0\]/);
  const main = fs.readFileSync(new URL('../src/render/scene/main.js', import.meta.url), 'utf8');
  assert.match(main, /st\.footer && !\(plan\.own && \/\^Subscribe to see what happens\/\.test\(st\.footer\)\)/, 'the promise of tomorrow is said at the close, not in the middle');
});
