// The miles the commenters walk for the Explorers (owner 2026-12-19, src/sim/explore.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ZONES, countMiles, openDirections, exploreCard, discover } from '../src/sim/explore.js';
import { headingFromText, jobsFromText, wantsFromText } from '../src/sim/requests.js';
import { buyLevel } from '../src/sim/levels.js';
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
  const all = ZONES.slice(0, -1).map((z) => ({ id: z.id, day: 60 }));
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

// ---- Task 4: the throne room, the zoom and the map ---------------------------------------------------------------------------
const { ZONE_SPOTS, CROP, fogAt, drawMap } = await import('../src/render/scene/mapArt.js');
const HOME = [0.5, 0.46], apartOf = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('the map: a spot for every zone, on its side of the kingdom, none on top of another', () => {
  assert.deepEqual(Object.keys(ZONE_SPOTS).sort(), ZONES.map((z) => z.id).sort());
  for (const z of ZONES) {
    const [x, y] = ZONE_SPOTS[z.id];
    assert.ok(x >= 0.14 && x <= 0.86 && y >= 0.16 && y <= 0.74, z.id);
    assert.ok({ north: y < HOME[1], south: y > HOME[1], west: x < HOME[0], east: x > HOME[0] }[z.dir], `${z.id} lies ${z.dir}`);
    assert.ok(apartOf([x, y], HOME) >= 0.15, `${z.id} and the kingdom`);
    for (const o of ZONES) if (o.id !== z.id) assert.ok(apartOf([x, y], ZONE_SPOTS[o.id]) >= 0.15, `${z.id} and ${o.id}`);
  }
});

test('the fog: none over the kingdom and the zones found, all of it over the others; it burns away over the new one', () => {
  for (const z of ZONES) {
    const at = ZONE_SPOTS[z.id], others = ZONES.filter((o) => o.id !== z.id).map((o) => o.id);
    for (const reveal of [0, 0.5, 1]) assert.equal(fogAt(...HOME, { before: [], zone: z.id, reveal }), 0);
    assert.equal(fogAt(...at, { before: [z.id], zone: others[0], reveal: 0 }), 0);
    assert.equal(fogAt(...at, { before: others.slice(1), zone: others[0], reveal: 1 }), 1, `${z.id} is hidden whatever else is found`);
    assert.equal(fogAt(...at, { before: others, zone: z.id, reveal: 0 }), 1);
    assert.equal(fogAt(...at, { before: others, zone: z.id, reveal: 1 }), 0);
  }
});

test('the map\'s writing: only the places found, big enough for a phone, inside the safe area; where next, from what is left', async () => {
  const { fakeCanvases } = await import('./helpers/scene.js');
  const { SAFE } = await import('../src/render/scene/overlay.js');
  const { canvas, writes } = fakeCanvases();
  const wall = [[-159, -182], [150, -246], [482, 0], [273, 302]], river = [[-520, -1300], [-150, -80], [-50, 245], [2600, 420]];
  const write = (o) => { writes.length = 0; drawMap(canvas().getContext('2d'), { w: 1080, h: 1920, seed: 7, wall, river, ...o }); return writes.slice(); };
  const said = (ws) => ws.map((x) => x.text).join(' ').toLowerCase();
  const before = ['watchtower', 'lake'], name = 'The Standing Stones';
  const hidden = ZONES.filter((z) => !before.includes(z.id) && z.id !== 'stones');
  const dark = write({ before, zone: 'stones', name, reveal: 0, left: ['north', 'west'] });
  assert.ok(said(dark).includes('the old watchtower') && said(dark).includes('the silver lake'));
  assert.ok(!said(dark).includes('stones'));
  const lit = write({ before, zone: 'stones', name, reveal: 1, left: ['north', 'west'] });
  assert.ok(said(lit).includes('the standing stones'));
  for (const z of hidden) assert.ok(!said(lit).includes(z.name.slice(4).toLowerCase()), z.name);
  assert.match(said(lit), /where next\? !north !west/);
  assert.ok(!/!east|!south/.test(said(lit)));
  assert.ok(!said(write({ before, zone: 'stones', name, reveal: 1, left: [] })).includes('where next'));
  const all = write({ before: ZONES.slice(0, 7).map((z) => z.id), zone: 'abbey', name: 'The Broken Abbey', reveal: 1, left: ['north', 'east', 'south', 'west'] });
  for (const x of all.filter((y) => y.text.length > 1)) { // (the compass has its one letter)
    assert.ok(x.size >= (/[!?]/.test(x.text) ? 52 : 44), `"${x.text}" ${x.size} px`);
    const on = (v, size) => size / 2 + (v - size / 2) * CROP; // where the camera shows it
    assert.ok(on(x.y - x.size * 0.75, 1920) >= SAFE.top && on(x.y, 1920) <= 1920 - SAFE.bottom, `"${x.text}" at y ${x.y}`);
    if (x.width < 800) assert.ok(on(x.x - x.width / 2, 1080) >= SAFE.left && on(x.x + x.width / 2, 1080) <= 1080 - SAFE.right, `"${x.text}" at x ${x.x}`); // (the canvas here has no font: its long line reads wider than it is)
  }
});

test('the hall: no Explorer, one or four; it plays from start to end; tags and banner go as the camera enters the sheet', async () => {
  const THREE = await import('three');
  const { fakeMaterials, fakeCanvases } = await import('./helpers/scene.js');
  const { buildStory } = await import('../src/render/scene/stories/index.js');
  const { world } = await import('../src/sim/world.js');
  fakeCanvases();
  const args = (n, stp) => ({ state: saved, w: world(saved.seed), seed: saved.seed, M: fakeMaterials(),
    story: { id: 'explore', step: stp, zone: 'lake', dir: 'south', name: 'The Silver Lake', before: ['stones'], left: ['north'], explorers: [1, 2, 3, 4].slice(0, n).map((id) => ({ id, name: `V${id}`, job: 'explorer' })) } });
  for (const n of [0, 1, 4]) {
    const st = buildStory(args(n, 'map'));
    assert.equal(st.labels.filter((l) => /^V\d/.test(l.title)).length, n);
    let last = null, sheet = null;
    for (let k = 0; k <= 70; k++) {
      const u = k / 70, t = 10 + 7 * u;
      st.update(t, 10, 17);
      st.group.updateMatrixWorld(true);
      st.group.traverse((o) => { for (const v of o.matrixWorld.elements) assert.ok(Number.isFinite(v), `${o.name} at ${u}`); if (o.name === 'map') sheet = o; });
      const c = st.cam(u);
      assert.ok([...c.pos, ...c.look, ...c.up].every(Number.isFinite));
      // (the one who kneels: no name between him and the King once the parchment has changed hands)
      if (n) assert.equal(!!st.labels.find((l) => l.title === 'V1').hidden, u > 0.27, `the kneeling Explorer's name at ${u}`);
      if (u >= 0.4) { assert.ok(!st.banner); assert.ok(st.labels.every((l) => l.hidden)); }
      if (last) assert.ok(c.pos.distanceTo(last) < 0.45, `the camera jumps at ${u}`);
      last = c.pos.clone();
      if (u < 0.56) continue;
      // the sheet's corners at the frame's or just outside it, the map upright: it is the whole picture
      const cam = new THREE.PerspectiveCamera(c.fov, 9 / 16, c.near, 100);
      cam.position.copy(c.pos); cam.up.copy(c.up); cam.lookAt(c.look); cam.updateMatrixWorld(true);
      const { width, height } = sheet.geometry.parameters;
      for (const [x, y] of [[-1, -1], [1, 1]]) {
        const p = sheet.localToWorld(new THREE.Vector3((x * width) / 2, (y * height) / 2, 0)).project(cam);
        assert.ok(p.x * x >= 1 && p.x * x < 1.06 && p.y * y >= 1 && p.y * y < 1.06, `corner ${x},${y} at ${p.x.toFixed(3)},${p.y.toFixed(3)}`);
      }
    }
  }
});

// ---- Tasks 5 and 6: the zones' own sets (stories/zones.js) --------------------------------------------------------------------
test('every zone has its set, and no set is without a zone', async () => {
  const { ZONE_SETS } = await import('../src/render/scene/stories/zones.js');
  assert.deepEqual(Object.keys(ZONE_SETS).sort(), ZONES.map((z) => z.id).sort());
});

for (const { id, dir, name } of ZONES) {
  test(`${name}: the Explorers come in on the ground, stop and one points; nobody in anybody or in anything, the camera in the open`, async () => {
    const THREE = await import('three');
    const { fakeMaterials, fakeCanvases } = await import('./helpers/scene.js');
    const { buildStory } = await import('../src/render/scene/stories/index.js');
    const { world, heightAt } = await import('../src/sim/world.js');
    fakeCanvases();
    const V = (x, y, z) => new THREE.Vector3(x, y, z), w = world(saved.seed);
    for (const n of [4, 0]) {
      const st = buildStory({ state: saved, w, seed: saved.seed, M: fakeMaterials(),
        story: { id: 'explore', zone: id, dir, name, before: [], left: ['north'], explorers: [1, 2, 3, 4].slice(0, n).map((k) => ({ id: k, name: `V${k}`, job: 'explorer' })) } });
      const { set, cast } = st, people = [...cast, ...(set.folk || [])];
      assert.equal(cast.length, 4);
      assert.deepEqual(st.labels.map((l) => l.title), ['V1', 'V2', 'V3', 'V4'].slice(0, n)); // (who lives there has no name)
      assert.ok(set.landmark.y > set.ground(set.landmark.x, set.landmark.z));
      // what a person or the camera can run into: every mesh of the set but the land, the grass and what is only air
      const solid = [];
      set.group.traverse((o) => { if (o.isMesh && !o.userData.soft) solid.push(o); });
      for (const P of people) P.root.traverse((o) => { const i = solid.indexOf(o); if (i >= 0) solid.splice(i, 1); });
      const ray = new THREE.Raycaster();
      ray.camera = new THREE.PerspectiveCamera();
      const hit = (from, d, far) => { ray.set(from, d); ray.far = far; return ray.intersectObjects(solid, false)[0]; };
      const walked = cast.map(() => 0), last = cast.map(() => null);
      for (let k = 0; k <= 24; k++) {
        const u = k / 24;
        st.update(10 + 6 * u, 10, 16);
        st.group.updateMatrixWorld(true);
        st.group.traverse((o) => { for (const v of o.matrixWorld.elements) assert.ok(Number.isFinite(v), `${o.name || o.type} at ${u}`); });
        people.forEach((P, i) => {
          const at = P.root.position, who = `${i < 4 ? 'Explorer' : 'local'} ${i} at ${u.toFixed(2)}`;
          // the soles on the ground: none under it, one of the two on it
          const soles = P.legs.map((leg) => {
            const p = st.set.toLocal(leg.userData.foot.localToWorld(V(0, -0.04, 0.04)));
            return p.y - set.ground(p.x, p.z);
          });
          const jumps = i === 3 && u > 0.52; // (the fourth jumps for joy once there)
          assert.ok(Math.min(...soles) > -0.09 && Math.min(...soles) < (jumps ? 0.26 : 0.09), `${who}: the soles at ${soles.map((s) => s.toFixed(3))}`);
          for (const Q of people) if (Q !== P) assert.ok(Math.hypot(at.x - Q.root.position.x, at.z - Q.root.position.z) > 0.62, `${who} in someone`);
          if (k % 3 === 0) for (const h of [0.35, 0.9, 1.45]) for (let a = 0; a < 8; a++) {
            const d = V(Math.cos((a * Math.PI) / 4), 0, Math.sin((a * Math.PI) / 4)).transformDirection(st.group.matrixWorld);
            const got = hit(st.group.localToWorld(V(at.x, at.y + h, at.z)), d, 0.36);
            assert.ok(!got, `${who}: ${got?.object.name || got?.object.material?.name} ${got?.distance.toFixed(2)} m away at ${h} m up`);
          }
          if (i < 4) { if (last[i]) walked[i] += Math.hypot(at.x - last[i].x, at.z - last[i].z); last[i] = at.clone(); }
        });
        // the camera over the ground (its own land and the world's, or main.js would lift it), nothing within half a metre
        const c = st.cam(u), p = set.toLocal(c.pos);
        assert.ok(p.y > set.ground(p.x, p.z) + 0.8 && c.pos.y > heightAt(w, c.pos.x, c.pos.z) + 0.6, `the camera at ${u}`);
        for (let a = 0; a < 14; a++) {
          const d = V(Math.cos(a * 2.4) * Math.sqrt(1 - ((a + 0.5) / 7 - 1) ** 2), (a + 0.5) / 7 - 1, Math.sin(a * 2.4) * Math.sqrt(1 - ((a + 0.5) / 7 - 1) ** 2));
          assert.ok(!hit(c.pos, d, 0.6), `something at the camera at ${u}`);
        }
        // the Explorers and the landmark in the picture, nothing before the Explorers' chests
        const cam = new THREE.PerspectiveCamera(c.fov, 9 / 16, 1, 1000);
        cam.position.copy(c.pos); cam.lookAt(c.look); cam.updateMatrixWorld(true);
        // (between st.faces[0] and [1] the camera looks back at their faces: the landmark is behind it; owner's critic, 2026-12-24)
        const back = u >= st.faces[0] && u < st.faces[1];
        const lm = st.group.localToWorld(set.landmark.clone()).project(cam);
        if (!back) assert.ok(Math.abs(lm.x) < 0.75 && lm.y > -0.5 && lm.y < 0.62, `the landmark at ${lm.x.toFixed(2)}, ${lm.y.toFixed(2)} at ${u}`);
        // where they stand, room for every name: a tag of 210 x 50 px each, none over another (the overlay would leave it out)
        const tags = st.labels.map((l) => l.pos.clone().project(cam));
        if (u >= 0.5 && !back) tags.forEach((a, i) => tags.slice(i + 1).forEach((b, j) => assert.ok(Math.abs(a.x - b.x) * 540 > 210 || Math.abs(a.y - b.y) * 960 > 50, `the names ${i} and ${i + j + 1} at ${u.toFixed(2)}`)));
        if (u >= 0.08) cast.forEach((P, i) => {
          if (back && i > 0) return; // (the one who points is always in the picture)
          const chest = P.body.localToWorld(V(0, 0.6, 0)), s = chest.clone().project(cam);
          assert.ok(Math.abs(s.x) < 0.95 && s.y > -0.8 && s.y < 0.4, `Explorer ${i} at ${s.x.toFixed(2)}, ${s.y.toFixed(2)} at ${u.toFixed(2)}`);
          const d = chest.clone().sub(c.pos), far = d.length();
          const got = hit(c.pos, d.normalize(), far - 0.5);
          assert.ok(!got, `${got?.object.name} hides Explorer ${i} at ${u.toFixed(2)}`);
        });
      }
      for (const d of walked) assert.ok(d > 2 && d < 5, `walked ${d}`);
      // the first one points at it, and all stand still at the end
      const P = cast[0], sh = P.l.g.getWorldPosition(V(0, 0, 0)), hand = P.l.hand.getWorldPosition(V(0, 0, 0));
      const to = st.group.localToWorld(set.landmark.clone()).sub(sh).normalize();
      assert.ok(hand.sub(sh).normalize().dot(to) > 0.97, 'the arm points at the landmark');
    }
  });
}

test('the zones are far from the town, each in a light of its own, the same on every run', async () => {
  const { fakeMaterials, fakeCanvases } = await import('./helpers/scene.js');
  const { ZONE_SETS } = await import('../src/render/scene/stories/zones.js');
  const { world } = await import('../src/sim/world.js');
  fakeCanvases();
  const w = world(saved.seed), count = (S) => { let n = 0, h = 0; S.group.traverse((o) => { const p = o.geometry?.attributes.position; if (p) { n += p.count; h = (h * 31 + Math.round(1e3 * (p.getX(p.count >> 1) + p.getY(p.count >> 1)))) % 1e9; } }); return [n, h]; };
  for (const id of ['stones', 'lostcity']) {
    const [a, b] = [0, 1].map(() => ZONE_SETS[id]({ w, M: fakeMaterials(), seed: 7, story: {} }));
    assert.deepEqual(count(a), count(b));
    assert.ok(a.group.position.x > 6000 && a.fog >= 0.003);
  }
});

test('the map with all twelve: no name on another name, a drawing, the river or the wall', async () => {
  const { riverOnMap, wallOnMap, drawZone } = await import('../src/render/scene/mapArt.js');
  const { world } = await import('../src/sim/world.js');
  const river = riverOnMap(world(saved.seed).riverPts, saved.seed), wall = wallOnMap(saved.wall2.pts);
  // how wide Cinzel writes each line at 44 px (measured in the render's browser)
  const WIDE = { 'The Old': 193, Watchtower: 304, 'The Snow': 229, Pass: 99, 'The Great': 240, Forest: 162, 'The Nomad': 268, Camp: 126, 'The Silver': 241, Lake: 110, 'The Fishing': 276, Village: 179, 'The Standing': 324, Stones: 167, 'The Broken': 278, Abbey: 137, 'The Hill': 198, 'The Lost': 208, City: 105, 'The Mill': 203, 'The Fallen': 256, Fort: 114 };
  // a drawing's own ink and letters, on a canvas that only takes note
  const boxes = ZONES.map((z) => {
    const ink = [], words = [];
    const ctx = new Proxy({ font: '' }, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? (t) => ({ width: (WIDE[t] / 44) * parseFloat(o.font.match(/([\d.]+)px/)[1]) })
      : k === 'lineTo' || k === 'moveTo' ? (x, y) => ink.push([x, y]) : k === 'fillText' ? (t, x, y) => { const px = parseFloat(o.font.match(/([\d.]+)px/)[1]), half = (WIDE[t] / 88) * px; words.push([x - half, y - px * 0.74, x + half, y]); } : () => {}) });
    drawZone(ctx, z.id, z.name, saved.seed);
    return { id: z.id, words, ink: [Math.min(...ink.map((q) => q[0])), Math.min(...ink.map((q) => q[1])), Math.max(...ink.map((q) => q[0])), Math.max(...ink.map((q) => q[1]))] };
  });
  const meet = (a, b, gap) => a[0] - gap < b[2] && b[0] - gap < a[2] && a[1] - gap < b[3] && b[1] - gap < a[3];
  const near = (pts, b, gap) => pts.some(([x, y], i) => i && Array.from({ length: 41 }, (_, k) => [pts[i - 1][0] + ((x - pts[i - 1][0]) * k) / 40, pts[i - 1][1] + ((y - pts[i - 1][1]) * k) / 40]).some(([px, py]) => px > b[0] - gap && px < b[2] + gap && py > b[1] - gap && py < b[3] + gap));
  for (const a of boxes) {
    for (const x of a.words) {
      assert.ok(!near(river, x, 12), `${a.id}'s name on the river`);
      assert.ok(!near(wall, x, 14), `${a.id}'s name on the wall`);
      for (const b of boxes) if (b !== a) { assert.ok(!meet(x, b.ink, 2), `${a.id}'s name on the drawing of ${b.id}`); for (const y of b.words) { assert.ok(!meet(x, y, 6), `${a.id}'s name on ${b.id}'s`); if (meet(x, y, 29) && Math.abs(x[3] - y[3]) < 25) assert.fail(`${a.id}'s name and ${b.id}'s read as one line`); } }
    }
    assert.ok(!near(river, a.ink, 8) && !near(wall, a.ink, 10), `the drawing of ${a.id} on the river or the wall`);
    for (const b of boxes) if (b !== a) assert.ok(!meet(a.ink, b.ink, 0), `the drawings of ${a.id} and ${b.id}`);
  }
});

// ---- the commands and the jobs (found by the last review) ---------------------------------------------------------------------
test('beside "!trade", "!fight" or a direction only words that ask outright for a job do', () => {
  for (const t of ['!trade with the traders please', 'I would like to !trade with the merchants', '!fight the bandits at the docks, I am ready', '!south please, I want fish',
    '!trade can I work with the traders?', '!fight I want to join the fight', '!trade voglio il mercante', '!trade!fight', 'I want the explorers to go !north', '! fight the bandits in the tavern', '!trade', 'I want to be strong and !fight the bandits at the docks', '!fight !trade !north'])
    assert.deepEqual(jobsFromText(t), [], t);
  for (const [t, job] of [['!trade make me a baker', 'baker'], ['Can I be a guard? !north', 'guard'], ['!fight! I want to become a blacksmith', 'blacksmith'], ['!east, I want to be an explorer', 'explorer'], ['!north voglio diventare un fabbro', 'blacksmith'], ['!trade voglio il fabbro', 'blacksmith'], ['!fight lets go, I want to join the guards', 'guard']])
    assert.deepEqual(jobsFromText(t), [job], t);
  for (const t of ['can I work at the tavern?', 'baker', 'I want fish', 'the merchants are great']) assert.deepEqual(jobsFromText(t), wantsFromText(t), t); // no command: as ever
});

test('an Explorer buys levels as every trade; no gold for a trade with no pieces (the mercenary)', () => {
  const s = { day: 90, villagers: [{ job: 'mercenary' }, { job: 'explorer' }], names: { 0: { name: 'A', author: 'a', job: 'mercenary' }, 1: { name: 'B', author: 'b', job: 'explorer' } }, coins: { a: { gold: 500, videos: [] }, b: { gold: 500, videos: [] } } };
  assert.equal(buyLevel(s, 0, 'a'), 0);
  assert.equal(s.coins.a.gold, 500);
  assert.equal(buyLevel(s, 1, 'b'), 1);
});

// ---- the island (owner 2026-12-22) -------------------------------------------------------------------------------------------
const wholeMap = () => ZONES.map((z, i) => ({ id: z.id, day: 60 + i }));
test('the island: once, on the first free day after the last zone; never before, never again', () => {
  const eleven = kingdom({}, { miles: 0, found: wholeMap().slice(0, 11) });
  assert.notEqual(pickStory(eleven)?.id, 'island');
  assert.equal(eleven.explore.island, undefined);
  const s = kingdom({}, { miles: 40, found: wholeMap() }), st = pickStory(s);
  assert.equal(st.id, 'island');
  assert.equal(s.explore.island, 80);
  assert.equal(st.explorers.length, 4);
  assert.notEqual(pickStory(Object.assign(s, { day: 81, date: '2027-02-11' }))?.id, 'island');
  // the owner's days and the calendar come first, and it waits
  const xmas = kingdom({ date: '2026-12-24' }, { miles: 0, found: wholeMap() });
  assert.equal(pickStory(xmas).id, 'christmas');
  assert.equal(xmas.explore.island, undefined);
  const noble = kingdom({ ennoble: [{ day: 80, id: 2 }] }, { miles: 0, found: wholeMap() });
  assert.equal(pickStory(noble).id, 'noble');
  assert.equal(noble.explore.island, undefined);
  // a kingdom that has found nothing, or has no map at all
  for (const e of [fresh(), null]) { const k = kingdom(); k.explore = e; assert.notEqual(pickStory(k)?.id, 'island'); }
});

test('the first map whole: no cloud is left anywhere', () => {
  for (const z of ZONES) {
    const before = ZONES.filter((o) => o.id !== z.id).map((o) => o.id);
    for (let x = 0; x <= 1; x += 0.1) for (let y = 0; y <= 1; y += 0.1) assert.equal(fogAt(x, y, { before, zone: z.id, reveal: 1 }), 0, `${z.id}: ${x}, ${y}`);
    assert.equal(fogAt(0.5, 0.95, { before, zone: z.id, reveal: 0 }), 1);
    assert.equal(fogAt(0.5, 0.95, { before: before.slice(1), zone: z.id, reveal: 1 }), 1);
  }
});

test('the island: our kingdom small, in the south-west, off the sea; every kingdom on land and apart; the names in the safe area', async () => {
  const { ISLAND_HOME, COAST, LAND_SPOTS, landOf, drawIsland, riverOnIsland } = await import('../src/render/scene/mapArt.js');
  const { LANDS } = await import('../src/sim/explore.js');
  const { fakeCanvases } = await import('./helpers/scene.js');
  const { world } = await import('../src/sim/world.js');
  const { SAFE } = await import('../src/render/scene/overlay.js');
  const { writes, canvas } = fakeCanvases();
  const inside = ([x, y]) => COAST.reduce((on, [ax, ay], i) => { const [bx, by] = COAST[(i || COAST.length) - 1]; return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !on : on; }, false);
  const mid = [0, 1].map((k) => (Math.min(...COAST.map((q) => q[k])) + Math.max(...COAST.map((q) => q[k]))) / 2);
  assert.ok(ISLAND_HOME[0] < mid[0] && ISLAND_HOME[1] > mid[1], 'south-west');
  const off = (at, r) => Array.from({ length: 32 }, (_, i) => [at[0] + r * Math.cos((i * Math.PI) / 16), at[1] + r * Math.sin((i * Math.PI) / 16)]).every(inside);
  assert.ok(off(ISLAND_HOME, landOf(3270) * 1.12 + 100), 'land all round it');
  assert.deepEqual(Object.keys(LAND_SPOTS).sort(), LANDS.map((l) => l.id).sort());
  const all = [...Object.values(LAND_SPOTS).map((l) => ({ at: l.at, r: 98 + 20 * (l.big - 1) })), { at: ISLAND_HOME, r: landOf(3270) }];
  all.forEach((a, i) => { assert.ok(inside(a.at)); for (const b of all.slice(i + 1)) assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) > 1.12 * (a.r + b.r)); });
  for (const l of Object.values(LAND_SPOTS)) assert.ok(landOf(3270) < 98 + 20 * (l.big - 1), 'the smallest is ours');
  assert.ok(landOf(6000) > landOf(3270) && landOf(1e6) === landOf(1e7));
  const w = world(saved.seed), river = riverOnIsland(w.riverPts, saved.seed);
  assert.ok(river.at(-1)[1] > 1700 && river[0][1] < 700);
  assert.ok(river.some(([x, y]) => x < ISLAND_HOME[0] && Math.abs(y - ISLAND_HOME[1]) < 20), 'the river passes west of the town');
  for (let i = 1; i < river.length; i++) assert.ok(Math.hypot(river[i][0] - river[i - 1][0], river[i][1] - river[i - 1][1]) < 90, `the river is broken at ${river[i]}`);
  drawIsland(canvas().getContext('2d'), { w: 1080, h: 1920, seed: saved.seed, wall: saved.wall2?.pts, river: w.riverPts, subs: 3270 });
  const said = writes.map((x) => x.text).join(' ');
  for (const l of LANDS) assert.ok(said.includes(l.name), l.name);
  for (const x of writes.filter((q) => q.text.length > 1)) assert.ok(x.size >= 34 && x.y > SAFE.top && (x.y - 960) * CROP + 960 <= 1920 - SAFE.bottom - 100, `"${x.text}" at y ${x.y}`); // (clear of the spoken captions)
});

test('the island\'s shot: nobody in anybody or in the table, the camera in nobody; the sheet covers the old map and ends as the whole frame', async () => {
  const THREE = await import('three');
  const { fakeMaterials, fakeCanvases } = await import('./helpers/scene.js');
  const { buildStory } = await import('../src/render/scene/stories/index.js');
  const { world } = await import('../src/sim/world.js');
  fakeCanvases();
  for (const n of [0, 2, 4]) {
    const st = buildStory({ state: saved, w: world(saved.seed), seed: saved.seed, M: fakeMaterials(), story: { id: 'island', explorers: [1, 2, 3, 4].slice(0, n).map((id) => ({ id, name: `V${id}`, job: 'explorer' })) } });
    assert.equal(st.labels.filter((l) => /^V\d/.test(l.title)).length, n);
    const people = st.people, sheet = st.group.getObjectByName('map'), old = st.group.getObjectByName('old');
    let last = null;
    for (let k = 0; k <= 110; k++) {
      const u = k / 110;
      st.update(10 + 11 * u, 10, 21);
      st.group.updateMatrixWorld(true);
      st.group.traverse((o) => { for (const v of o.matrixWorld.elements) assert.ok(Number.isFinite(v), `${o.name} at ${u}`); });
      const c = st.cam(u), eye = st.group.worldToLocal(c.pos.clone());
      assert.ok([...c.pos, ...c.look, ...c.up].every(Number.isFinite));
      if (last) assert.ok(c.pos.distanceTo(last) < 0.55, `the camera jumps at ${u}`);
      last = c.pos.clone();
      people.forEach((P, i) => {
        const p = P.root.position;
        for (const Q of people.slice(i + 1)) assert.ok(Math.hypot(p.x - Q.root.position.x, p.z - Q.root.position.z) > 0.65, `two in one place at ${u}`);
        assert.ok(Math.abs(p.x) > 0.92 + 0.25 || Math.abs(p.z + 4.2) > 1.66 + 0.25, `someone in the table at ${u}`);
        assert.ok(eye.distanceTo(new THREE.Vector3(p.x, Math.min(2.1, Math.max(0, eye.y)), p.z)) > 0.6, `the camera in someone at ${u}`);
      });
      if (u > 0.45) assert.ok(!old.visible && sheet.visible);
      if (u < 0.9) continue;
      const cam = new THREE.PerspectiveCamera(c.fov, 9 / 16, c.near, 100);
      cam.position.copy(c.pos); cam.up.copy(c.up); cam.lookAt(c.look); cam.updateMatrixWorld(true);
      const pos = sheet.geometry.attributes.position, at = (i) => sheet.localToWorld(new THREE.Vector3().fromBufferAttribute(pos, i)).project(cam);
      const a = at(0), b = at(pos.count - 1); // the north-west and the south-east corner
      assert.ok(a.x <= -1 && a.x > -1.06 && a.y >= 1 && a.y < 1.06 && b.x >= 1 && b.x < 1.06 && b.y <= -1 && b.y > -1.06, `the sheet is not the frame: ${a.toArray()} ${b.toArray()}`);
      assert.ok(st.labels.every((l) => l.hidden));
    }
    assert.equal(st.banner, 'An island!');
  }
});
