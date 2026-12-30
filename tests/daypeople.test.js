// Owner 2026-12-29, the longer Short: everybody who chose a trade, arrived or complained that day is seen in that day's video
// (docs/superpowers/specs/2026-12-29-long-shorts-design.md, "Who is shown").
import test from 'node:test';
import assert from 'node:assert/strict';
import { peopleOfDay, castDay, markCast } from '../src/sim/dayPeople.js';
import { freeVariants, sceneKey, sceneLook, planScenes, AWAY_VARIANTS } from '../src/sim/scenes.js';
import { pickFeatured, markShown } from '../src/sim/featured.js';

// trades with a scene in the croft that needs no building
const TRADES = ['blacksmith', 'carpenter', 'farmer', 'baker', 'stonemason', 'fletcher', 'miller', 'woodcutter', 'physician', 'cook', 'hunter', 'explorer', 'mercenary', 'judge', 'fisherman', 'scholar', 'merchant', 'taxcollector', 'potter', 'tanner', 'cobbler', 'barber', 'philosopher', 'astronomer', 'teacher', 'tailor', 'stablehand', 'messenger'];
/** A kingdom of 200 with nobody named, on day 70; `who(id, job, n)` names a villager. */
function kingdom({ day = 70, date = '2026-12-20' } = {}) {
  const state = { seed: 7, day, date, subscriberCount: 200, buildings: [], pendingConstruction: [], unlockedTiers: ['guard'], names: {}, lastShown: {}, sceneLog: {},
    villagers: Array.from({ length: 200 }, (_, id) => ({ id, job: 'peasant' })) };
  const diff = { date, day, requests: [], named: [], promoted: [], renamed: [], complaints: [] };
  const who = (id, job, n = {}) => { state.names[id] = { name: `V${id}`, author: `a${id}`, day: 1, job, ...n }; state.villagers[id].job = job; return { id, name: `V${id}`, job }; };
  const at = (m) => `2026-12-19T10:${String(m).padStart(2, '0')}:00Z`;
  return { state, diff, who, at,
    asks: (id, job, m = id) => diff.requests.push({ ...who(id, job, { requestDay: day }), wanted: job, granted: true, at: at(m) }),
    arrives: (id, job, m = id) => diff.named.push({ ...who(id, job, { day }), at: at(m) }),
    complains: (id, job, m = id, n = {}) => { who(id, job, { complainDay: day, ...n }); diff.complaints.push({ id, name: `V${id}`, at: at(m) }); } };
}
const ids = (list) => list.flatMap((p) => (p.with ? [p.id, p.with.id] : [p.id]));
const everybody = (c) => [...ids(c.scenes), ...c.group.map((p) => p.id), ...c.wait].sort((a, b) => a - b);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

test('8 choosers have a scene each, the 9th and 10th are in the group', () => {
  const k = kingdom();
  range(1, 10).forEach((id) => k.asks(id, TRADES[id - 1]));
  const c = castDay(k.state, k.diff);
  assert.deepEqual(ids(c.scenes), range(1, 8));
  assert.deepEqual(c.group.map((p) => p.id), [9, 10]);
  assert.ok(c.scenes.every((s) => s.part === 'day' && s.with === null && s.pair === null));
});

test('order: complaint, then choosers by comment time, then newcomers', () => {
  const k = kingdom();
  range(20, 30).forEach((id, i) => k.arrives(id, TRADES[i], i));
  range(1, 6).forEach((id, i) => k.asks(id, TRADES[12 + i], 59 - id)); // the first villager wrote last
  let c = castDay(k.state, k.diff);
  assert.deepEqual(ids(c.scenes), [6, 5, 4, 3, 2, 1, 20, 21]);
  assert.equal(c.group.length, 9);
  k.complains(50, 'tailor', 58);
  c = castDay(k.state, k.diff);
  assert.deepEqual(ids(c.scenes).slice(0, 3), [50, 6, 5]);
});

test('7 complaints: 4 in the first scenes, 3 lead the group, and come first for three days', () => {
  const k = kingdom();
  range(1, 7).forEach((id) => k.complains(id, TRADES[id - 1]));
  range(11, 17).forEach((id) => k.asks(id, TRADES[id - 1]));
  const c = castDay(k.state, k.diff);
  assert.deepEqual(ids(c.scenes), [1, 2, 3, 4, 11, 12, 13, 14]);
  assert.deepEqual(c.group.map((p) => p.id), [5, 6, 7, 15, 16, 17]);
  markShown(k.state, c.scenes); markCast(k.state, c);
  const ranks = (day) => { const s = { ...k.state, day }; return Object.fromEntries(peopleOfDay(s, { requests: [], named: [], promoted: [], renamed: [], complaints: [] }).map((p) => [p.id, p.rank])); };
  for (const day of [71, 73]) for (const id of [5, 6, 7]) assert.equal(ranks(day)[id], 1, `villager ${id} on day ${day}`);
  assert.equal(ranks(71)[15], 5, 'someone who chose a trade and was only in the group');
  assert.equal(ranks(74)[5], 5, 'the fourth day the complaint is over');
  k.state.lastShown[5] = 71;
  assert.equal(ranks(72)[5], undefined, 'shown at work: the complaint is answered');
});

test('a complainer who also chose a trade is one person, in the new trade', () => {
  const k = kingdom();
  k.asks(1, 'baker'); k.complains(1, 'baker', 2, { requestDay: 70 });
  const p = peopleOfDay(k.state, k.diff);
  assert.equal(p.length, 1);
  assert.deepEqual([p[0].rank, p[0].job], [1, 'baker']);
  assert.deepEqual(ids(castDay(k.state, k.diff).scenes), [1]);
});

test('a complainer with a scene of their own yesterday is in the group, and takes no scene from a chooser', () => {
  const k = kingdom();
  k.complains(1, 'tailor'); k.state.lastShown[1] = 69;
  range(2, 10).forEach((id) => k.asks(id, TRADES[id - 2]));
  const c = castDay(k.state, k.diff);
  assert.deepEqual(ids(c.scenes), range(2, 9));
  assert.deepEqual(c.group.map((p) => p.id), [1, 10]);
});

test('two of a trade share a scene where there is room, else each has another scene', () => {
  let k = kingdom();
  k.asks(1, 'blacksmith'); k.asks(2, 'blacksmith');
  let c = castDay(k.state, k.diff);
  assert.equal(c.scenes.length, 1);
  assert.deepEqual([c.scenes[0].id, c.scenes[0].with.id, c.scenes[0].pair], [1, 2, 'mate']);
  k = kingdom();
  k.state.names = {}; k.asks(1, 'fisherman'); k.asks(2, 'fisherman'); // on the river there is no room for a second one
  c = castDay(k.state, k.diff);
  assert.equal(c.scenes.length, 2);
  assert.notEqual(c.scenes[0].variant, c.scenes[1].variant);
  assert.ok(c.scenes.every((s) => s.pair === null));
});

test('5 guards of 7 people: nobody in the group while a guard scene is free, and guards apart', () => {
  const k = kingdom();
  range(1, 5).forEach((id) => k.asks(id, 'guard'));
  k.asks(6, 'baker'); k.asks(7, 'carpenter');
  const c = castDay(k.state, k.diff);
  assert.equal(c.group.length, 0);
  assert.deepEqual(everybody(c), range(1, 7));
  const shown = c.scenes.map((s) => s.variant).filter(Boolean);
  assert.equal(new Set(c.scenes.map((s) => sceneKey(s.job, s.variant))).size, c.scenes.length, `no scene twice: ${shown}`);
  const guards = c.scenes.filter((s) => s.job === 'guard').length, others = c.scenes.length - guards;
  const touching = c.scenes.filter((s, i) => i && s.job === c.scenes[i - 1].job).length;
  assert.ok(touching <= Math.max(0, guards - others - 1), `${touching} guard scenes follow a guard scene`);
});

test('one person left over gets a scene, not a group of one', () => {
  const k = kingdom();
  k.asks(1, 'baker'); k.asks(2, 'potter');
  k.state.sceneLog.potter = 69; // the potter's only scene was seen yesterday
  let c = castDay(k.state, k.diff);
  assert.deepEqual([ids(c.scenes), c.group], [[1, 2], []]);
  const nine = kingdom(); // nine for eight places: the last scene joins the one left over
  range(1, 9).forEach((id) => nine.asks(id, TRADES[id - 1]));
  c = castDay(nine.state, nine.diff);
  assert.deepEqual([ids(c.scenes), c.group.map((p) => p.id)], [range(1, 7), [8, 9]]);
});

test('27 left over: 24 in the group, the 3 newest wait and come first the next day', () => {
  const k = kingdom();
  range(1, 42).forEach((id) => k.arrives(id, TRADES[(id - 1) % TRADES.length]));
  const c = castDay(k.state, k.diff);
  assert.equal(c.group.length, 24);
  assert.deepEqual(everybody(c), range(1, 42));
  const shown = new Set([...ids(c.scenes), ...c.group.map((p) => p.id)]);
  assert.ok(c.wait.length > 0 && c.wait.every((w) => [...shown].every((s) => s < w)), `the newest wait: ${c.wait}`);
  markShown(k.state, c.scenes); markCast(k.state, c);
  const next = kingdom({ day: 71 });
  Object.assign(next.state, { names: k.state.names, villagers: k.state.villagers, lastShown: k.state.lastShown, lastGroup: k.state.lastGroup });
  range(101, 110).forEach((id) => next.asks(id, TRADES[id - 101]));
  assert.deepEqual(peopleOfDay(next.state, next.diff).slice(0, c.wait.length).map((p) => p.id), c.wait);
  const d = castDay(next.state, next.diff);
  assert.ok(c.wait.every((id) => ids(d.scenes).includes(id) || d.group.some((p) => p.id === id)));
});

test('fewer places: the last scenes join the group, a complaint never', () => {
  const k = kingdom();
  range(1, 3).forEach((id) => k.complains(id, TRADES[id - 1]));
  range(4, 10).forEach((id) => k.asks(id, TRADES[id - 1]));
  const c = castDay(k.state, k.diff, { slots: 4 });
  assert.deepEqual(ids(c.scenes), [1, 2, 3, 4]);
  assert.deepEqual(everybody(c), range(1, 10));
});

test('10 apprentices promoted at once are all on screen', () => {
  const k = kingdom();
  range(1, 10).forEach((id) => k.diff.promoted.push(k.who(id, 'prisoner', { requestDay: 40 })));
  assert.deepEqual(everybody(castDay(k.state, k.diff)), range(1, 10));
  const free = freeVariants(k.state, 'prisoner', 1, { used: new Set() });
  assert.deepEqual(free, [], 'no cell before the Dungeon stands');
});

test('someone in the story is shown again only if they are of the day; a rebel, a vote or a "!join" alone makes nobody of the day', () => {
  const k = kingdom();
  k.who(1, 'guard'); k.who(2, 'baker'); k.who(3, 'farmer'); k.asks(4, 'tailor');
  k.state.lastGroup = { 2: 69, 3: 69 };
  Object.assign(k.diff, { story: { id: 'pig', cast: [{ id: 1 }, { id: 2 }, { id: 4 }] }, joins: [{ id: 1 }], votes: { a: 3, b: 1 }, rebels: [{ id: 1 }] });
  const c = castDay(k.state, k.diff);
  assert.deepEqual(ids(c.scenes), [4, 3], 'the tailor of the day; the farmer owed a scene; the baker is in the story already');
});

test('a villager past subscriberCount, or whose name was removed, is nowhere', () => {
  const k = kingdom();
  k.asks(1, 'baker'); k.asks(150, 'tailor'); k.asks(3, 'potter');
  k.state.subscriberCount = 150; delete k.state.names[3];
  assert.deepEqual(everybody(castDay(k.state, k.diff)), [1]);
  assert.deepEqual(peopleOfDay(k.state, k.diff).map((p) => p.id), [1]);
});

test('an innkeeper, brewer, bard, priest or bishop of the day has a scene of their own', () => {
  const k = kingdom();
  k.state.buildings = ['tavern', 'market', 'chapel'].map((id) => ({ id, status: 'done' }));
  ['innkeeper', 'brewer', 'bard', 'priest', 'bishop'].forEach((job, i) => k.asks(i + 1, job));
  const c = castDay(k.state, k.diff);
  assert.deepEqual([...ids(c.scenes)].sort(), [1, 2, 3, 4, 5]);
});

test('an apprentice is shown at the trade they wait for', () => {
  const k = kingdom();
  k.diff.requests.push({ ...k.who(1, 'apprentice', { requestDay: 70, wants: 'judge' }), wanted: 'judge', granted: false });
  const [s] = castDay(k.state, k.diff).scenes;
  assert.equal(s.job, 'apprentice');
  assert.ok(['study'].includes(s.variant), s.variant);
});

test("a time-lapse day's people count on the next day", () => {
  const k = kingdom({ day: 61 });
  k.who(1, 'baker', { requestDay: 60 }); k.who(2, 'tailor', { day: 60 }); k.who(3, 'potter', { requestDay: 59 });
  assert.deepEqual(peopleOfDay(k.state, k.diff).map((p) => [p.id, p.rank]), [[1, 2], [2, 3]]);
});

test("somebody whose sign or level is shown that day is not shown twice", () => {
  const k = kingdom();
  k.asks(1, 'baker'); k.asks(2, 'potter'); k.asks(3, 'tailor');
  k.diff.signs = [{ id: 1 }]; k.diff.levels = [{ id: 2 }];
  assert.deepEqual(everybody(castDay(k.state, k.diff)), [3]);
});

test('same day, same people, and castDay changes nothing', () => {
  const k = kingdom();
  range(1, 30).forEach((id) => (id % 3 ? k.arrives(id, TRADES[id % 20]) : k.asks(id, TRADES[id % 7])));
  const before = JSON.stringify(k.state), a = castDay(k.state, k.diff);
  assert.equal(JSON.stringify(k.state), before);
  assert.deepEqual(castDay(k.state, k.diff), a);
});

test('freeVariants: nothing used, nothing of the last days, and for two only where a second one fits', () => {
  const k = kingdom();
  k.state.sceneLog['blacksmith:anvil'] = 68;
  assert.deepEqual([...freeVariants(k.state, 'blacksmith', 1, { used: new Set() })].sort(), ['bellows', 'quench']);
  assert.deepEqual(freeVariants(k.state, 'toolsmith', 1, { used: new Set(['blacksmith:quench']) }).includes('quench'), false, 'the two smiths have the same scenes');
  assert.ok(freeVariants(k.state, 'farmer', 1, { used: new Set(), mate: true }).every((v) => !AWAY_VARIANTS.has(v)));
  assert.deepEqual(freeVariants(k.state, 'potter', 1, { used: new Set() }), [null]);
  k.state.sceneLog.potter = 69;
  assert.deepEqual(freeVariants(k.state, 'potter', 1, { used: new Set() }), []);
  k.state.names[9] = { bow: true };
  assert.ok(freeVariants(k.state, 'guard', 9, { used: new Set() }).every((v) => ['shoot', 'walls', 'wallnight', 'change'].includes(v)));
});

test('pickFeatured leaves out whoever it is told to', () => {
  const k = kingdom();
  range(1, 6).forEach((id) => k.who(id, TRADES[id]));
  const all = pickFeatured(k.state, { slots: 3, tavern: false });
  const skip = new Set(ids(all));
  assert.ok(ids(pickFeatured(k.state, { slots: 3, tavern: false, skip })).every((id) => !skip.has(id)));
});

test('whoever is away on the crusade is not at home in the same video (5 December again, 2026-12-29: a crusader under the ruins, then on guard)', () => {
  const k = kingdom();
  [1, 2, 3].forEach((id) => k.asks(id, 'guard'));
  k.diff.story = { id: 'crusade', step: 'quest', cast: [{ id: 1 }, { id: 9 }] };
  assert.deepEqual(everybody(castDay(k.state, k.diff)), [2, 3]);
  k.diff.story = { id: 'raid', step: 'attack', cast: [{ id: 1 }] };
  assert.deepEqual(everybody(castDay(k.state, k.diff)), [1, 2, 3]); // (an event at home: they are seen at their trade as well)
});

test('no two scenes of one video turn round the same thing: one straw dummy, one target, one grindstone (owner 2026-12-30, the trial of day 75)', () => {
  for (const [a, b] of [['guard:dummy', 'mercenary:dummy'], ['knight:dummy', 'mercenary:dummy'], ['guard:shoot', 'fletcher:shoot'], ['executioner:grind', 'mercenary:grind'], ['librarian:library', 'judge:library'], ['farmer:sow', 'peasant:sow'], ['physician:booth', 'apothecary:shop']])
    assert.equal(sceneLook(...a.split(':')), sceneLook(...b.split(':')), `${a} and ${b}`);
  assert.notEqual(sceneLook('mercenary', 'escort'), sceneLook('guard', 'escort'));
  const { state } = kingdom();
  assert.ok(freeVariants(state, 'mercenary', 1, {}).includes('dummy'));
  assert.ok(!freeVariants(state, 'mercenary', 1, { used: new Set([sceneLook('guard', 'dummy')]) }).includes('dummy'), 'a guard is at the dummy already');
});

test('a longer Short counts how often each scene was shown, so its lines go on where they stopped (owner 2026-12-30)', () => {
  const { state } = kingdom(), f = { id: 1, job: 'guard', variant: 'dummy', part: 'day' };
  state.names[1] = { name: 'V1' };
  planScenes(state, { featured: [f], long: true });
  const one = state.sceneCount['guard:dummy'];
  planScenes(state, { featured: [f], long: true });
  assert.equal(state.sceneCount['guard:dummy'], one + 1);
  const before = JSON.stringify(state.sceneCount);
  planScenes(state, { featured: [f] });
  assert.equal(JSON.stringify(state.sceneCount), before, 'the 30 s video leaves it alone');
});
