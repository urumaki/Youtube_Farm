// Owner 2026-12-29, the longer Short: every row of "Every other case" of the spec (docs/superpowers/specs/2026-12-29-long-shorts-design.md)
// that changes something has a test. Where it is, when not here:
//   no event that day                    longplan: "a day without an event opens on its building, its caravan or a villager"
//   a new goal reached                   longscript: the saved days (26 October, 2 November: the proclamation)
//   many get their trade at once         daypeople: "10 apprentices promoted at once are all on screen"
//   a trade that does not exist yet      daypeople: "an apprentice is shown at the trade they wait for"; longscript: "...says when the trade comes"
//   rebels, votes, "!join"               daypeople: "someone in the story is shown again only if..."
//   the riddle's workshop                longplan: "the riddle's new Engineers begin their workshop after the answer"
//   a sign bought                        longday: "a crowded day gives up its second sign before anybody loses a scene"
//   a sign's or a level's own shot       daypeople: "somebody whose sign or level is shown that day is not shown twice"
//   a new Noble, a pardon, the news      longplan: "events of two shots keep them together"
//   somebody left                        longscript: "people who left and have no shot of their own..."
//   a name blocked                       daypeople: "a villager past subscriberCount, or whose name was removed, is nowhere"
//   long names                           group: "every name can be read for 1.5 s, none over another"
//   night events                         longplan: "the light of a whole-video event is its own..."
// As before, with their own tests: Knight and noble titles, the brawl or the pies asked for, the weather.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { castDay, peopleOfDay } from '../src/sim/dayPeople.js';
import { replanDay } from '../src/sim/replan.js';
import { longScript } from '../src/audio/longScript.js';
import { SUMMER } from '../src/sim/scenes.js';

const kingdom = (day = 70) => {
  const state = { seed: 7, day, date: '2026-12-20', subscriberCount: 200, buildings: [], pendingConstruction: [], unlockedTiers: ['guard'], names: {}, lastShown: {}, sceneLog: {}, lastGroup: {}, villagers: Array.from({ length: 200 }, (_, id) => ({ id, job: 'peasant' })) };
  const diff = { date: state.date, day, requests: [], named: [], promoted: [], renamed: [], complaints: [] };
  const who = (id, job, n = {}) => { state.names[id] = { name: `V${id}`, day: 1, job, ...n }; state.villagers[id].job = job; return { id, name: state.names[id].name, job }; };
  return { state, diff, who, asks: (id, job, at = `2026-12-19T10:${String(id % 60).padStart(2, '0')}:00Z`, n = {}) => diff.requests.push({ ...who(id, job, { requestDay: day, ...n }), wanted: job, granted: true, at }) };
};
const ids = (list) => list.flatMap((p) => (p.with ? [p.id, p.with.id] : [p.id]));
const days = fs.readdirSync(new URL('../state/history/', import.meta.url)).map((f) => f.slice(0, 10)).sort().slice(-12);
const made = new Map(days.map((d) => [d, replanDay(d, { long: true })]));

test('asked again for the trade they have, with a scene of their own the day before: after all the others', () => {
  const k = kingdom();
  k.asks(1, 'baker'); k.asks(2, 'tailor'); k.asks(3, 'potter');
  k.state.lastShown[1] = 69;
  assert.deepEqual(peopleOfDay(k.state, k.diff).map((p) => p.id), [2, 3, 1]);
  assert.ok(ids(castDay(k.state, k.diff).scenes).includes(1), 'still seen');
});

test('several trades or two comments from one person: one person, one scene', () => {
  const k = kingdom();
  k.asks(1, 'baker'); k.asks(1, 'tailor', '2026-12-19T11:00:00Z');
  assert.deepEqual(ids(castDay(k.state, k.diff).scenes), [1]);
});

test("the riddle's winners get no second scene for having won; one who also chose a trade does", () => {
  const k = kingdom();
  k.who(1, 'engineer'); k.who(2, 'engineer'); k.asks(3, 'baker');
  k.diff.story = { id: 'riddle', step: 'answer', winners: [{ id: 1 }, { id: 2 }], cast: [{ id: 1 }, { id: 2 }, { id: 3 }] };
  assert.deepEqual(ids(castDay(k.state, k.diff).scenes), [3]);
});

test('two villagers with the same name are two people', () => {
  const k = kingdom();
  k.asks(1, 'baker', undefined, { name: 'Alex' }); k.asks(2, 'tailor', undefined, { name: 'Alex' });
  const c = castDay(k.state, k.diff);
  assert.deepEqual(c.scenes.map((p) => [p.id, p.name]), [[1, 'Alex'], [2, 'Alex']]);
});

test('two crowded days in a row: whoever was only in the group on the first comes after the people of the second', () => {
  const k = kingdom();
  ['baker', 'tailor', 'potter'].forEach((job, i) => k.asks(10 + i, job));
  k.who(1, 'carpenter'); k.state.lastGroup[1] = 69;
  assert.deepEqual(ids(castDay(k.state, k.diff).scenes), [10, 11, 12, 1]);
});

test('"!trade" and "!fight" alone make nobody a person of the day', () => {
  const k = kingdom();
  k.who(1, 'guard'); k.who(2, 'farmer'); k.asks(3, 'baker');
  Object.assign(k.diff, { trades: [{ id: 2 }], fights: [{ id: 1 }], gives: [{ id: 1, n: 5 }], coins: { given: [{ id: 2 }] } });
  assert.deepEqual(ids(castDay(k.state, k.diff).scenes), [3]);
});

test('one trade level a video at most, and nobody asked for it to be shown twice', () => {
  for (const [d, { diff }] of made) {
    assert.ok((diff.levels || []).length <= 1, d);
    const all = [...ids(diff.featured || []), ...(diff.group || []).map((p) => p.id), ...(diff.levels || []).map((l) => l.id), ...(diff.signs || []).map((l) => l.id)];
    assert.equal(new Set(all).size, all.length, `${d}: ${all}`);
  }
});

test('winter: no scene out in the fields', () => {
  for (const [d, { diff }] of made) for (const f of diff.featured || []) assert.ok(!SUMMER.has(f.variant), `${d}: ${f.job} ${f.variant}`);
});

test("a building the Treasury paid for: the patron's name is on the picture, the narrator says how many paid", () => {
  const [, { state, diff }] = [...made].at(-1);
  const s = { ...state, patrons: { court: { givers: 7, name: 'V1' } } }, d = { ...diff, buildingsStarted: [], buildingsCompleted: ['court'] };
  const cues = [{ kind: 'building', id: 'court', min: 3.5, slot: 'news' }];
  const { lines } = longScript(s, d, cues);
  assert.ok(lines.some((l) => l.shot === 0 && /Paid for by 7 villagers/.test(l.text)), JSON.stringify(lines[1]));
  assert.ok(!lines.some((l) => l.text.includes('V1')));
});
