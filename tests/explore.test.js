// The miles the commenters walk for the Explorers (owner 2026-12-19, src/sim/explore.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ZONES, countMiles, openDirections, exploreCard, discover } from '../src/sim/explore.js';
import { headingFromText } from '../src/sim/requests.js';
import { advance, planDay } from '../src/sim/simulate.js';
import { migrate } from '../src/sim/state.js';
import { pickStory, STORIES } from '../src/sim/stories.js';
import { setProblem, STORY_PROBLEMS } from '../src/sim/problem.js';
import { buildScript } from '../src/audio/narration.js';
import { metadata } from '../src/publish/index.js';
import { rng } from '../src/sim/prng.js';

const fresh = () => ({ miles: 0, since: 70, votes: {}, found: [] });
const saved = migrate(JSON.parse(fs.readFileSync(new URL('../state/history/2026-12-18.json', import.meta.url))).state);
const step = (date, authors, { blocked } = {}) => advance(saved, {
  subscribers: saved.subscriberCount, date, source: 'test', blocked,
  commenters: authors.map((author, i) => ({ author, name: author, at: `${date}T00:00:${String(i).padStart(2, '0')}Z`, wants: [] })),
});

test('a person is one mile, an Explorer three, however many comments', () => {
  const s = { day: 80, date: '2027-01-05', explore: fresh() };
  countMiles(s, [{ author: 'a' }, { author: 'a' }, { author: 'b', explorer: true }]);
  assert.equal(s.explore.miles, 4);
});
test('the direction: only with the mark, the last one counts', () => {
  for (const [t, d] of [['!north', 'north'], ['go ! West please', 'west'], ['!North !south', 'south'], ["Let's go north!", null], ['!northern', null], ['north', null]])
    assert.equal(headingFromText(t), d, t);
  const s = { day: 80, date: '2027-01-05', explore: fresh() };
  countMiles(s, [{ author: 'a', heading: 'north' }, { author: 'a', heading: 'east' }, { author: 'b' }]);
  assert.deepEqual(s.explore.votes, { a: 'east' });
});
test('a direction with no zone left takes no vote; all found: no miles, no card', () => {
  const north = ZONES.filter((z) => z.dir === 'north').map((z) => ({ id: z.id, day: 70 }));
  assert.deepEqual(openDirections(north), ['east', 'south', 'west']);
  const s = { day: 80, date: '2027-01-05', explore: { ...fresh(), found: north } };
  countMiles(s, [{ author: 'a', heading: 'north' }]);
  assert.deepEqual(s.explore.votes, {});
  s.explore.found = ZONES.map((z) => ({ id: z.id, day: 70 })); s.explore.miles = 0;
  countMiles(s, [{ author: 'a' }]);
  assert.equal(s.explore.miles, 0);
  assert.equal(exploreCard(s), null);
});
test('through advance: nothing before 2027-01-02; a blocked author walks nothing', () => {
  assert.equal(step('2027-01-01', ['a', 'b']).diff.explore, null);
  assert.deepEqual(step('2027-01-02', ['a', 'b', 'bad'], { blocked: { authors: ['bad'] } }).diff.explore, { miles: 2, price: 100 });
});

// ---- Task 2: a discovery is the day's story ----------------------------------------------------------------------------------
const SEED = 7;
const DECREES = Object.fromEntries(Object.entries(STORIES).filter(([, s]) => s.once).map(([k]) => [k, 1])); // (read already: they come before a zone)
const JOBS4 = ['guard', 'explorer', 'baker', 'explorer', 'explorer', 'explorer', 'explorer', 'hunter'];
const kingdom = (extra = {}, explore = {}) => ({
  seed: SEED, date: '2027-01-05', day: 80, subscriberCount: 3300, weather: 'clear', storyLog: { ...DECREES }, buildings: [], houses: [],
  villagers: JOBS4.map((job, id) => ({ id, job })),
  names: Object.fromEntries(JOBS4.map((_, id) => [id, { name: `V${id}`, author: `a${id}`, day: 1 + id, seenDay: 79 }])),
  explore: { miles: 100, since: 70, votes: {}, found: [], ...explore }, ...extra,
});

test('a zone is found at 100 miles, never before; the rest of the miles is kept', () => {
  for (let d = 0; d < 40; d++) assert.notEqual(pickStory(kingdom({ day: 80 + d, date: `2027-02-${String(1 + (d % 27)).padStart(2, '0')}` }, { miles: 99 }))?.id, 'explore');
  const a = kingdom(), sa = pickStory(a);
  assert.equal(sa.id, 'explore');
  assert.equal(a.explore.miles, 0);
  const b = kingdom({}, { miles: 130 });
  assert.equal(pickStory(b).id, 'explore');
  assert.equal(b.explore.miles, 30);
  assert.equal(b.explore.found.length, 1);
  assert.equal(b.explore.since, 80);
  assert.ok(STORIES.explore.manual);
});

test('the direction: the most votes among the open ones, then the first zone there not yet found', () => {
  const votes = { a: 'west', b: 'west', c: 'north' };
  assert.equal(pickStory(kingdom({}, { votes })).zone, 'stones');
  const s = kingdom({}, { votes: { ...votes }, found: [{ id: 'stones', day: 60 }] });
  const st = pickStory(s);
  assert.equal(st.zone, 'abbey');
  assert.deepEqual(st.before, ['stones']);
  assert.deepEqual(s.explore.votes, {});
  // a tie or no votes: an open direction, the same on two runs
  for (const votes2 of [{ a: 'north', b: 'south' }, {}]) {
    const z = [0, 1].map(() => pickStory(kingdom({}, { votes: { ...votes2 } })).zone);
    assert.equal(z[0], z[1]);
    assert.ok(ZONES.some((x) => x.id === z[0]));
  }
  // a vote for a direction with nothing left is no vote
  const north = ZONES.filter((z) => z.dir === 'north').map((z) => ({ id: z.id, day: 60 }));
  assert.notEqual(ZONES.find((z) => z.id === pickStory(kingdom({}, { votes: { a: 'north' }, found: north })).zone).dir, 'north');
  // `left`: the directions open afterwards
  const all = ZONES.slice(0, 7).map((z) => ({ id: z.id, day: 60 }));
  assert.deepEqual(discover({ day: 80, explore: { miles: 100, since: 70, votes: {}, found: all } }, rng(SEED, 'x')).left, []);
});

test('it waits for a free day: Christmas Eve, a Noble, a step of a story; one zone on the free day', () => {
  const xmas = kingdom({ date: '2026-12-24', day: 70 });
  assert.equal(pickStory(xmas).id, 'christmas');
  assert.equal(xmas.explore.miles, 100);
  const noble = kingdom({ ennoble: [{ day: 80, id: 2 }] });
  assert.equal(pickStory(noble).id, 'noble');
  assert.equal(noble.explore.miles, 100);
  const arc = kingdom({ storyArc: { id: 'merchants', step: 'camp', day: 80, data: { cast: [] } } });
  assert.notEqual(pickStory(arc)?.id, 'explore');
  assert.equal(arc.explore.miles, 100);
  const free = kingdom({ date: '2027-01-06', day: 81 }, { miles: 230 });
  assert.equal(pickStory(free).id, 'explore');
  assert.equal(free.explore.miles, 130);
  assert.equal(free.explore.found.length, 1);
  // a rebel waiting does not hold it back
  const rebel = kingdom({}); rebel.names[0].rebelDay = 79;
  assert.equal(pickStory(rebel).id, 'explore');
});

test('a time-lapse day plans no story and keeps the miles', () => {
  const prev = structuredClone(saved), s = structuredClone(saved);
  s.day = 90; s.date = '2027-02-03'; s.explore = { miles: 130, since: 80, votes: {}, found: [] };
  const diff = { buildingsStarted: [], buildingsCompleted: [], unlocked: [], named: [], added: [], events: [{}] };
  planDay(s, prev, diff);
  assert.equal(diff.story, null);
  assert.equal(s.explore.miles, 130);
});

test('the Explorers: those seen since the last zone first, then the longest unseen in a story; four at most; none named: []', () => {
  const s = kingdom();
  s.names[1].seenDay = 60; // not seen since the last zone (day 70)
  s.lastCast = { 3: 78, 4: 75, 5: 10 };
  const st = pickStory(s);
  assert.deepEqual(st.explorers.map((e) => e.id), [6, 5, 4, 3]);
  assert.deepEqual(Object.keys(st.explorers[0]).sort(), ['id', 'job', 'name']);
  assert.equal(st.cast.length, 4);
  const none = kingdom(); none.villagers.forEach((v) => { v.job = 'farmer'; });
  assert.deepEqual(pickStory(none).explorers, []);
});

test('the day\'s problem is the zone\'s line, and the title says what was found', () => {
  const s = kingdom(), st = pickStory(s), d = { story: st, scenes: {}, next: { remaining: 140 } };
  setProblem(s, d, { on: true });
  assert.equal(d.problem.line, ZONES.find((z) => z.id === st.zone).line);
  assert.equal(d.problem.opening, 'story');
  assert.equal(STORY_PROBLEMS.explore({}), 'What is out there?');
  assert.match(metadata({ state: s, diff: { ...d, problem: undefined, delta: 3 } }).title, new RegExp(`The Explorers found ${st.name}`));
});

test('the plan: the map follows the zone, and the shots end where every day\'s end', async () => {
  const THREE = await import('three');
  const { makePlan, UPDATE_END } = await import('../src/render/scene/timeline.js');
  const s = kingdom(), st = pickStory(s);
  const d = { day: 80, date: s.date, story: st, added: [], named: [], buildingsStarted: [], buildingsCompleted: [], housesBuilt: [], housesRebuilt: [], housesRaised: [], housesAbandoned: [], housesRuined: [], housesReoccupied: [], removed: [], delta: 0, events: [] };
  const plan = makePlan({ state: { ...s, unlockedTiers: [] }, diff: d, houses: { shapes: new Map() }, animated: new Map(), buildings: { items: {} }, castle: { keep: new THREE.Vector3() } });
  const ids = plan.targets.map((t) => t.id), k = ids.indexOf('explore');
  assert.ok(k >= 0);
  assert.equal(ids[k + 1], 'explore_map');
  assert.equal(plan.targets[k + 1].story.step, 'map');
  assert.equal(plan.targets[k].t1 - plan.targets[k].t0, 6);
  assert.equal(plan.targets[k + 1].t1 - plan.targets[k + 1].t0, 7);
  assert.ok(Math.abs(plan.targets.filter((t) => t.t1 !== undefined).at(-1).t1 - UPDATE_END) < 1e-9);
});

test('the script of every zone: no name, no direction that is not left, the whole map when none is', () => {
  const dirs = /\b(north|east|south|west)\w*/gi;
  for (const z of ZONES) {
    for (const left of [[], ['east', 'west']]) {
      const s = kingdom(), st = { id: 'explore', zone: z.id, dir: z.dir, name: z.name, before: [], left, explorers: [{ id: 1, name: 'V1', job: 'explorer' }], cast: [] };
      const diff = { day: 80, date: s.date, from: 3300, to: 3300, delta: 0, added: [], removed: [], housesBuilt: [], housesRebuilt: [], housesReoccupied: [], housesAbandoned: [], housesRuined: [], unlocked: [], buildingsStarted: [], buildingsCompleted: [], events: [], weather: 'clear', story: st, next: null, named: [] };
      const lines = buildScript(s, diff).sentences.filter((l) => l.role === 'story').map((l) => l.text);
      assert.equal(lines.length, 2, lines.join(' | '));
      assert.ok(!/V1/.test(lines.join(' ')));
      for (const m of lines[1].match(dirs) || []) assert.ok(left.includes(m.toLowerCase()), lines[1]);
      assert.match(lines[1], left.length ? /A new piece of the map! Where should they go next\?/ : /The whole map is ours!/);
    }
  }
});

test('the day planned again, or rendered again: the same zone, the miles spent once', () => {
  const s0 = structuredClone(saved);
  s0.explore = { miles: 90, since: saved.day, votes: { x: 'south' }, found: [] };
  const r1 = advance(s0, { subscribers: saved.subscriberCount, date: '2027-01-05', source: 'test',
    commenters: Array.from({ length: 24 }, (_, i) => ({ author: `c${i}`, name: `c${i}`, at: `2027-01-05T00:00:${String(i).padStart(2, '0')}Z`, wants: [] })) });
  assert.equal(r1.diff.story?.id, 'explore');
  assert.equal(r1.state.explore.found.length, 1);
  assert.equal(r1.diff.exploreBefore.miles, 114);
  for (let again = 0; again < 2; again++) {
    const s = structuredClone(r1.state), d = structuredClone(r1.diff);
    s.storyLog = { ...saved.storyLog }; s.storyArc = saved.storyArc ?? null; s.lastShown = { ...saved.lastShown }; s.lastCast = { ...saved.lastCast }; s.sceneLog = { ...saved.sceneLog };
    s.explore = structuredClone(d.exploreBefore);
    planDay(s, saved, d);
    assert.equal(d.story.zone, r1.diff.story.zone);
    assert.deepEqual(s.explore, r1.state.explore);
  }
});

test('a "!" counts as the vote only at the start or after a space', () => {
  for (const [t, d] of [["Let's go north! South is nicer", null], ['wow!east', null], ['go ! West please', 'west'], ['!North !south', 'south'], ['!east', 'east']])
    assert.equal(headingFromText(t), d, t);
});

// ---- Task 3: the Explorer ----------------------------------------------------------------------------------------------------
test('through advance: a commenter whose villager is an Explorer walks 3 miles, the others 1', () => {
  const s0 = structuredClone(saved);
  const [id] = Object.keys(s0.names);
  s0.names[id].job = 'explorer'; s0.villagers[id].job = 'explorer';
  const author = s0.names[id].author, other = Object.values(s0.names).find((n) => n.author !== author).author;
  s0.explore = { miles: 0, since: saved.day, votes: {}, found: [] };
  const r = advance(s0, { subscribers: saved.subscriberCount, date: '2027-01-05', source: 'test',
    commenters: [author, other].map((a, i) => ({ author: a, name: a, at: `2027-01-05T00:00:0${i}Z`, wants: [] })) });
  assert.equal(r.state.explore.miles, 4);
});

test('the Explorer, by request: the words, nothing before 2027-01-02, never drawn', async () => {
  const { wantsFromText } = await import('../src/sim/requests.js');
  const { JOBS, jobFor } = await import('../src/sim/tiers.js');
  const { VARIANTS } = await import('../src/sim/scenes.js');
  for (const t of ['can I be an explorer', 'pathfinder', 'trailblazer', 'adventurer please', 'I want to be a cartographer', 'map maker', 'mapmaker', 'esploratore', 'cartografo'])
    assert.deepEqual(wantsFromText(t), ['explorer'], t);
  assert.deepEqual(wantsFromText('make me a scout'), ['guard']);
  assert.deepEqual(wantsFromText('explore the map'), []);
  assert.deepEqual(JOBS.explorer, { label: 'Explorer', color: '#5b6b3a', requestOnly: true });
  assert.deepEqual(VARIANTS.explorer, ['chart', 'mule', 'lookout']);
  for (let i = 0; i < 12000; i++) assert.notEqual(jobFor(saved.seed, i), 'explorer');
  const ask = (date) => {
    const s0 = structuredClone(saved);
    const r = advance(s0, { subscribers: saved.subscriberCount, date, source: 'test',
      commenters: [{ author: 'askexp', name: 'askexp', at: `${date}T00:00:00Z`, wants: ['explorer'] }] });
    return r.state.villagers[Object.keys(r.state.names).find((id) => r.state.names[id].author === 'askexp')]?.job;
  };
  assert.notEqual(ask('2027-01-01'), 'explorer');
  assert.equal(ask('2027-01-02'), 'explorer');
});

test('the coin card of a discovery day shows the miles left after the zone is paid', () => {
  const s0 = structuredClone(saved);
  s0.explore = { miles: 90, since: saved.day, votes: {}, found: [] };
  const r1 = advance(s0, { subscribers: saved.subscriberCount, date: '2027-01-05', source: 'test',
    commenters: Array.from({ length: 24 }, (_, i) => ({ author: `c${i}`, name: `c${i}`, at: `2027-01-05T00:00:${String(i).padStart(2, '0')}Z`, wants: [] })) });
  assert.equal(r1.diff.story?.id, 'explore');
  assert.deepEqual(r1.diff.explore, { miles: 14, price: 100 });
  // replan-day.js: the miles of the morning, the day planned again
  const s = structuredClone(r1.state), d = structuredClone(r1.diff);
  s.storyLog = { ...saved.storyLog }; s.storyArc = saved.storyArc ?? null; s.lastShown = { ...saved.lastShown }; s.lastCast = { ...saved.lastCast }; s.sceneLog = { ...saved.sceneLog };
  s.explore = structuredClone(d.exploreBefore);
  planDay(s, saved, d);
  assert.deepEqual(exploreCard(s), { miles: 14, price: 100 }); // (replan-day.js sets diff.explore from it)
});
