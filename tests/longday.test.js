// Owner 2026-12-29, the longer Short: the simulation plans the whole day (src/sim/simulate.js `planDay`), read only for a saved one
// (src/sim/replan.js). docs/superpowers/specs/2026-12-29-long-shorts-design.md
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { planDay, advance, writtenOrder } from '../src/sim/simulate.js';
import { replanDay, morningOf } from '../src/sim/replan.js';
import { daySeconds, LONG } from '../src/sim/long.js';
import { STATE_DIR } from '../src/sim/state.js';
import { featuredPeople, shownJobs } from '../src/sim/featured.js';
import { storyFor } from '../src/sim/stories.js';

const DAY = '2026-12-18'; // a saved day of six people, its state the ground for the others
const saved = { ...replanDay(DAY, { long: true }), before: morningOf(DAY) };
const JOBS = ['guard', 'farmer', 'baker', 'blacksmith', 'carpenter', 'physician', 'prisoner', 'judge', 'jester', 'merchant', 'sailor', 'stonemason'];
/** The saved day planned with `n` other people of the day, `story` (null: none), and what `change(s, diff)` does before. */
function plan(n, story = null, { change = () => {}, long = true } = {}) {
  const { state: s, diff, prev } = structuredClone(saved.before);
  Object.assign(diff, { requests: [], named: [], promoted: [], renamed: [], complaints: [], buildingsStarted: [], buildingsCompleted: [], housesRaised: [], housesAbandoned: [], housesRuined: [] });
  for (const v of Object.values(s.names)) { delete v.complainDay; delete v.waitDay; if (v.day === s.day) v.day = 1; if (v.requestDay === s.day) v.requestDay = 1; delete v.sign; }
  const ids = Object.keys(s.names).map(Number).filter((id) => id < s.villagers.length).slice(0, n);
  ids.forEach((id, i) => {
    s.names[id].job = s.villagers[id].job = JOBS[i % JOBS.length]; delete s.names[id].wants; delete s.lastShown[id];
    (i % 2 ? diff.named : diff.requests).push({ id, name: s.names[id].name, job: JOBS[i % JOBS.length], at: `2026-12-18T10:${10 + i}:00Z` });
  });
  change(s, diff, ids);
  planDay(s, prev, diff, { long, story: story && (typeof story === 'string' ? storyFor(s, story) : story) });
  return { s, diff, ids, prev };
}
const shownIds = (diff) => [...featuredPeople(diff.featured), ...diff.group].map((p) => p.id);

test('the plan never passes 85 s, and everybody of the day is in it', () => {
  for (const story of [null, 'pig', 'riddle:answer', 'raid:attack']) for (const n of [0, 3, 6, 17, 40]) {
    const { diff, ids } = plan(n, story, { change: (s, d, all) => {
      if (story !== 'raid:attack') d.housesRaised = [{ house: 1 }];
      all.slice(-3).forEach((id) => { s.names[id].complainDay = s.day; d.complaints.push({ id, name: s.names[id].name }); });
      for (const id of Object.keys(s.names).slice(60, 63)) s.names[id].sign = s.day - 1;
    } });
    const secs = daySeconds(saved.state, diff), what = `${story}, ${n} people`;
    assert.ok(secs <= LONG.plan, `${what}: ${secs} s`);
    const shown = shownIds(diff);
    assert.equal(new Set(shown).size, shown.length, `${what}: nobody twice`);
    const waiting = ids.filter((id) => !shown.includes(id) && !(diff.signs || []).some((x) => x.id === id));
    assert.ok(waiting.length <= Math.max(0, n - LONG.groupMax), `${what}: ${waiting.length} not shown`);
    const scenes = new Set(featuredPeople(diff.featured).map((p) => p.id));
    if (n >= 3) assert.ok(ids.slice(-3).every((id) => scenes.has(id)), `${what}: a complaint without a scene`);
    if (secs + 6 > LONG.plan) assert.ok(!diff.scenes.tavern && !diff.scenes.church, `${what}: no room for the tavern`);
  }
});

test('a crowded day gives up its second sign before anybody loses a scene', () => {
  const signs = (s) => { for (const id of Object.keys(s.names).slice(60, 63)) s.names[id].sign = s.day - 1; };
  const calm = plan(3, 'pig', { change: signs });
  assert.equal(calm.diff.signs.length, 2);
  const full = plan(30, 'riddle:answer', { change: (s, d) => { signs(s); d.housesRaised = [{ house: 1 }]; d.buildingsStarted = ['guild_hall', 'court']; } });
  assert.equal(full.diff.signs.length, 1);
  const waits = Object.values(full.s.names).filter((n) => n.sign === full.s.day - 1);
  assert.equal(waits.filter((n) => n.signShown === undefined).length, 2, 'the others keep their turn');
});

test('a day with nobody lasts about a minute', () => {
  const { diff, prev } = plan(0);
  const secs = daySeconds(saved.state, diff);
  assert.ok(secs >= 55 && secs <= 70, `${secs} s`);
  assert.deepEqual(diff.group, []);
  const fill = diff.featured.filter((f) => f.part === 'fill'), yesterday = new Set(shownJobs(prev));
  assert.ok(fill.length >= 4);
  assert.ok(fill.every((f) => !yesterday.has(f.job)), `yesterday's trades again: ${fill.map((f) => f.job)}`);
  assert.equal(new Set(fill.map((f) => f.job)).size, fill.length, 'as many trades as scenes');
  const none = plan(0, null, { change: (s) => { s.names = {}; } });
  assert.deepEqual([none.diff.featured, none.diff.group], [[], []]);
});

test('whole-video events show the people too', () => {
  const { s, diff, ids } = plan(5, 'raid:attack', { change: (st) => { st.names[Object.keys(st.names)[60]].sign = st.day - 1; } });
  assert.deepEqual([diff.signs, diff.levels], [[], []]);
  assert.ok(ids.every((id) => shownIds(diff).includes(id)));
  assert.ok(featuredPeople(diff.featured).every((p) => s.lastShown[p.id] === s.day));
  assert.ok(!diff.scenes.tavern && !diff.scenes.church);
});

test('every scene is one of its own, and none was seen in the last days', () => {
  const { s, diff, prev } = plan(6);
  const seen = diff.featured.map((f) => `${f.job}:${diff.scenes.variants[f.id]}`);
  assert.equal(new Set(seen).size, seen.length, seen.join(' '));
  for (const f of diff.featured) assert.ok(diff.scenes.variants[f.id] !== undefined);
  for (const k of seen) assert.ok(!(s.day - prev.sceneLog[k] < 3), `${k} was shown on day ${prev.sceneLog[k]}`);
});

test('the shot under the coin card is always there: a trade in its turn, everyday life, or an older villager', () => {
  for (const day of [70, 71, 72]) {
    const { diff } = plan(4, null, { change: (s) => { s.day = day; } });
    const quiet = diff.featured.filter((f) => f.part === 'quiet');
    assert.equal(quiet.length + (diff.scenes.ambient ? 1 : 0), 1, `day ${day}`);
    if (day % 3) assert.ok(quiet[0]?.rota, `day ${day}: the turn of the trades`);
    if (quiet.length) assert.equal(diff.featured.at(-1), quiet[0], 'it is the last');
  }
});

test('tavern and church: about once a week, in turns, never with a story in the tavern', () => {
  let { state: s, prev } = structuredClone(saved.before);
  const log = [];
  for (let i = 0; i < 60; i++) {
    const day = structuredClone(saved.before.diff);
    Object.assign(day, { requests: [], named: [], promoted: [], renamed: [], complaints: [], buildingsStarted: [], buildingsCompleted: [], housesRaised: [], housesAbandoned: [], housesRuined: [] });
    s.day += 1; s.date = new Date(Date.parse(s.date) + 86400000).toISOString().slice(0, 10);
    if (s.day % 30 === 0) continue;
    const story = i % 9 === 4 ? { id: ['chicken', 'brawl', 'pies'][i % 3], cast: [], step: 'contest' } : null;
    planDay(s, prev, day, { long: true, story });
    const inside = day.scenes.tavern ? 'tavern' : day.scenes.church ? 'church' : null;
    if (inside) log.push([s.day, inside]);
    if (story) assert.equal(inside, null);
    assert.ok(!inside || daySeconds(s, day) <= LONG.indoorPlan);
    prev = structuredClone(s);
  }
  assert.ok(log.length >= 5 && log.length <= 12, JSON.stringify(log));
  log.slice(1).forEach(([d, what], i) => { assert.ok(d - log[i][0] >= LONG.indoorGap); assert.notEqual(what, log[i][1]); });
});

test('the same day planned twice is the same', () => {
  const pick = ({ diff }) => ({ featured: diff.featured, group: diff.group, scenes: diff.scenes, problem: diff.problem });
  assert.deepEqual(pick(plan(17, 'pig')), pick(plan(17, 'pig')));
  assert.deepEqual(pick(replanDay(DAY, { long: true })), pick(saved));
});

test('a day without long is planned as before', () => {
  const before = JSON.parse(fs.readFileSync(new URL('./fixtures/replan-before.json', import.meta.url), 'utf8'));
  for (const [date, was] of Object.entries(before)) {
    const { diff } = replanDay(date, { long: false, keepStory: false });
    assert.equal(diff.long, undefined);
    assert.deepEqual({ story: diff.story && [diff.story.id, diff.story.step ?? null], featured: diff.featured, scenes: diff.scenes }, was, date);
  }
});

test('a saved day planned again keeps its story and leaves the saved files alone', () => {
  const files = ['kingdom.json', `history/${DAY}.json`].map((f) => path.join(STATE_DIR, f)), read = () => files.map((f) => fs.readFileSync(f, 'utf8'));
  const before = read(), was = JSON.parse(before[1]).diff.story;
  assert.deepEqual(replanDay(DAY, { long: true }).diff.story, was);
  assert.deepEqual(read(), before);
});

test('the order of the comments is kept with the day, for the order of the scenes', () => {
  const { state } = structuredClone(saved);
  const [id, n] = Object.entries(state.names).find(([i, x]) => x.author && Number(i) < 100);
  const at = '2026-12-18T09:00:00Z';
  const { diff } = advance(state, { subscribers: state.subscriberCount, date: '2026-12-19', commenters: [
    { author: n.author, name: n.name, at, wants: ['baker'], complains: true, call: 'Zed_the_new' }, { author: 'someone-new', name: 'Newcomer_77', at: '2026-12-18T10:00:00Z', wants: [] }] });
  const first = diff.requests.find((r) => r.id === Number(id)).at;
  assert.equal(first, writtenOrder(state.day + 1, 0));
  assert.equal(diff.complaints[0].at, first);
  assert.equal(diff.named.find((p) => p.name === 'Newcomer_77').at, writtenOrder(state.day + 1, 1));
  assert.ok(Object.values(state.names).every((x) => x.at === undefined));
});
