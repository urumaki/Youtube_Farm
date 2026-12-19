// The timed events (owner 2026-12-19, src/sim/happenings.js): a caravan, far traders, a bandit camp.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HAPPENINGS, HAPPENING, PAUSE_DAYS, TRADE_GOLD, BARGAINS, CAMP_STRENGTH, LOOT, beginHappening, dueHappening, countHappening, happeningCard } from '../src/sim/happenings.js';
import { deedsFromText, wantsFromText, brawlFromText } from '../src/sim/requests.js';
import { pickStory, storyFor, storyCue, STORIES } from '../src/sim/stories.js';
import { advance, planDay } from '../src/sim/simulate.js';
import { migrate } from '../src/sim/state.js';
import { buildScript } from '../src/audio/narration.js';
import { metadata } from '../src/publish/index.js';
import { STORY_PROBLEMS } from '../src/sim/problem.js';
import { rng } from '../src/sim/prng.js';

const saved = migrate(JSON.parse(fs.readFileSync(new URL('../state/history/2026-12-18.json', import.meta.url))).state);
const DECREES = Object.fromEntries(Object.entries(STORIES).filter(([, s]) => s.once).map(([k]) => [k, 1])); // (read already)
const JOBS = ['guard', 'guard', 'baker', 'explorer', 'guard', 'hunter'];
const kingdom = (extra = {}) => ({
  seed: 7, date: '2027-01-12', day: 90, subscriberCount: 3300, weather: 'clear', storyLog: { ...DECREES }, buildings: [], houses: [],
  villagers: JOBS.map((job, id) => ({ id, job })), nameQueue: [{ name: 'Q', author: 'queued' }],
  names: Object.fromEntries(JOBS.map((_, id) => [id, { name: `V${id}`, author: `a${id}`, day: 1 + id, seenDay: 89 - id }])),
  explore: { miles: 0, since: 85, votes: {}, found: [{ id: 'stones', day: 85 }] }, ...extra,
});
const gold = (s, a) => s.coins?.[a]?.gold ?? 100;
const r = () => rng(7, 'x');

test('"!trade" and "!fight": only with the mark, and no job or brawl asked', () => {
  for (const [t, trade, fight] of [['!trade', true, false], ['lets !Fight them', false, true], ['! trade !fight', true, true], ['trade!', false, false], ['!traders', false, false], ['wow!fight', false, false]]) {
    const d = deedsFromText(t);
    assert.deepEqual([d.trade, d.fight], [trade, fight], t);
  }
  assert.deepEqual(wantsFromText(deedsFromText('!trade').rest), []);
  assert.deepEqual(wantsFromText(deedsFromText('!trade make me a baker').rest), ['baker']);
  assert.equal(brawlFromText(deedsFromText('!fight at the tavern').rest), false);
});

test('one begins only from 2027-01-02, with a zone found, none on and PAUSE_DAYS after the last; the one not seen for longest', () => {
  assert.ok(HAPPENING[dueHappening(kingdom(), r())]);
  assert.equal(dueHappening(kingdom({ date: '2027-01-01' }), r()), null);
  assert.equal(dueHappening(kingdom({ explore: { miles: 0, since: 85, votes: {}, found: [] } }), r()), null);
  assert.equal(dueHappening(kingdom({ explore: undefined }), r()), null);
  const on = kingdom(); beginHappening(on, 'passing');
  assert.equal(dueHappening(on, r()), null);
  const log = { passing: 60, traders: 70, banditcamp: 80 };
  assert.equal(dueHappening(kingdom({ happenings: { last: 90 - PAUSE_DAYS + 1, log } }), r()), null);
  assert.equal(dueHappening(kingdom({ happenings: { last: 90 - PAUSE_DAYS, log } }), r()), 'passing');
  // the merchants were here three days ago: no caravan, no traders
  assert.equal(dueHappening(kingdom({ happenings: { last: 60, log }, storyLog: { merchants: 87 } }), r()), 'banditcamp');
});

test('the caravan: 20 gold once a person, for three days of comments, then it is over', () => {
  const s = kingdom(); beginHappening(s, 'passing');
  assert.deepEqual(happeningCard(s), { id: 'passing', label: 'Merchant caravan', act: 'trade', left: 3 });
  const diff = {};
  s.day = 91; countHappening(s, [{ author: 'a0', trade: true }, { author: 'a0', trade: true }, { author: 'a1' }, { author: 'stranger', trade: true }], diff);
  assert.equal(diff.happeningGold, TRADE_GOLD);
  assert.equal(gold(s, 'a0'), 100 + TRADE_GOLD);
  assert.equal(gold(s, 'a1'), 100);
  countHappening(s, [{ author: 'queued', trade: true }], diff);
  assert.equal(gold(s, 'queued'), 100 + TRADE_GOLD);
  assert.equal(s.coins.stranger, undefined); // nobody's villager: no gold, and the trade is not used up
  assert.equal(happeningCard(s).left, 2);
  s.day = 92; countHappening(s, [{ author: 'a0', trade: true }], diff);
  assert.equal(gold(s, 'a0'), 100 + TRADE_GOLD);
  s.day = 93; countHappening(s, [{ author: 'a2', trade: true }], diff); // the last day still counts
  assert.equal(gold(s, 'a2'), 100 + TRADE_GOLD);
  assert.equal(s.happening, null);
  assert.equal(s.happenings.last, 93);
  assert.equal(happeningCard(s), null);
});

test('the far traders: a bargain of the list, the same on two runs', () => {
  const run = () => { const s = kingdom(); beginHappening(s, 'traders'); s.day = 91; countHappening(s, JOBS.map((_, i) => ({ author: `a${i}`, trade: true }))); return JOBS.map((_, i) => gold(s, `a${i}`) - 100); };
  assert.deepEqual(run(), run());
  assert.ok(run().every((g) => BARGAINS.includes(g)));
  assert.ok(new Set(run()).size > 1);
});

test('the camp: a commenter is 1 a day, 3 with "!fight"; taken, the fighters are paid once; else nothing is lost', () => {
  const crowd = (n, fight = 0) => Array.from({ length: n }, (_, i) => ({ author: i < JOBS.length ? `a${i}` : `x${i}`, fight: i < fight }));
  const run = (n, fight) => { const s = kingdom(); beginHappening(s, 'banditcamp'); for (let d = 91; d <= 94; d++) { s.day = d; countHappening(s, crowd(n, fight)); } return s; };
  const one = kingdom(); beginHappening(one, 'banditcamp'); one.day = 91;
  countHappening(one, [{ author: 'a0' }, { author: 'a0', fight: true }, { author: 'a1' }]);
  assert.equal(one.happening.strength, 4);
  assert.deepEqual(happeningCard(one), { id: 'banditcamp', label: 'Bandit camp', act: 'fight', left: 3, strength: 4, need: CAMP_STRENGTH });
  const won = run(24, 3), lost = run(24, 0);
  assert.equal(won.happening.won, true);
  assert.equal(gold(won, 'a0'), 100 + LOOT);
  assert.equal(gold(won, 'a5'), 100);
  assert.equal(lost.happening.won, false); // the comments alone almost make it
  assert.ok(lost.happening.strength > CAMP_STRENGTH * 0.8);
  assert.equal(gold(lost, 'a0'), 100);
  assert.equal(happeningCard(won), null);
  won.day = 95; countHappening(won, crowd(24, 3)); // a day late for its end: nothing more is counted or paid
  assert.equal(gold(won, 'a0'), 100 + LOOT);
  const st = pickStory(won);
  assert.equal(storyCue(st), 'banditcamp_raid');
  assert.deepEqual([st.won, st.cast.slice(0, 3).map((c) => c.id)], [true, [0, 1, 2]]);
  assert.equal(won.happening, null);
  assert.equal(won.happenings.last, 95);
});

test('it begins on a free day: after a zone, before the rebel; a busy day and the end of the camp wait', () => {
  const s = kingdom(), st = pickStory(s);
  assert.ok(HAPPENING[st.id]);
  assert.equal(s.happening.id, st.id);
  assert.equal(s.happening.until, 90 + HAPPENING[st.id].days);
  assert.equal(st.cast[0].job, 'explorer');
  assert.equal(st.cast.length, 4);
  const zone = kingdom(); zone.explore.miles = 100;
  assert.equal(pickStory(zone).id, 'explore');
  assert.equal(zone.happening, undefined);
  const rebel = kingdom(); rebel.names[0].rebelDay = 89;
  assert.ok(HAPPENING[pickStory(rebel).id]);
  const noble = kingdom({ ennoble: [{ day: 90, id: 2 }], happening: { id: 'banditcamp', from: 86, until: 90, near: null, strength: 120, done: ['a0'], won: true } });
  assert.equal(pickStory(noble).id, 'noble');
  assert.equal(noble.happening.won, true);
  assert.equal(pickStory(noble).step, 'raid');
});

test('through advance: six weeks, one at a time, and a day planned again is the same with no gold paid twice', () => {
  let s = structuredClone(saved);
  const seen = [], date = (i) => new Date(Date.UTC(2027, 0, 2 + i)).toISOString().slice(0, 10);
  const authors = saved.namedAuthors.slice(0, 24);
  for (let i = 0; i < 42; i++) {
    const before = s;
    const { state, diff } = advance(s, { subscribers: s.subscriberCount, date: date(i), source: 'test',
      commenters: authors.map((author, k) => ({ author, name: `n${k}`, at: `${date(i)}T00:00:${String(k).padStart(2, '0')}Z`, wants: [], trade: k < 4, fight: k < 4 })) });
    if (HAPPENING[diff.story?.id]) {
      seen.push([state.day, storyCue(diff.story)]);
      if (diff.story.step !== 'raid') assert.equal(diff.happening?.left, HAPPENING[diff.story.id].days);
    }
    if (diff.happening && i < 20) { // (as scripts/replan-day.js does it)
      const again = structuredClone(state), d = structuredClone(diff), coins = structuredClone(state.coins);
      Object.assign(again, structuredClone(d.happeningBefore), { explore: structuredClone(d.exploreBefore), storyLog: { ...before.storyLog }, storyArc: before.storyArc, lastShown: { ...before.lastShown }, lastCast: { ...before.lastCast }, sceneLog: { ...before.sceneLog } });
      planDay(again, before, d);
      assert.deepEqual(d.story, diff.story);
      assert.deepEqual(again.happening, state.happening);
      assert.deepEqual(again.coins, coins);
    }
    s = state;
  }
  assert.ok(seen.length >= 4, JSON.stringify(seen));
  assert.deepEqual(new Set(seen.map(([, c]) => c.replace('_raid', ''))), new Set(HAPPENINGS.map((h) => h.id)), JSON.stringify(seen));
});

test('every shot has its line, voice and title; the voice names nobody', () => {
  const k = kingdom();
  for (const id of ['passing', 'traders', 'banditcamp', 'banditcamp:raid', 'banditcamp:lost']) {
    const story = storyFor(structuredClone(k), id), key = id === 'banditcamp' ? 'banditcamp:camp' : id.replace('lost', 'raid');
    assert.ok(STORY_PROBLEMS[key], key);
    const diff = { story, delta: 1, from: 3299, added: [], named: [], buildingsStarted: [], buildingsCompleted: [], unlocked: [], events: [{ type: 'weather' }], happening: story.step === 'raid' ? null : { id: story.id, left: 3 } };
    assert.ok(metadata({ state: saved, diff }).description.includes(story.step === 'raid' ? '!give' : '(3 days left)'), id);
    const said = buildScript({ ...structuredClone(saved), story }, { ...structuredClone(JSON.parse(fs.readFileSync(new URL('../state/history/2026-12-18.json', import.meta.url))).diff), ...diff }).sentences.map((x) => x.text).join(' ');
    assert.match(said, { passing: /caravan|Merchants/, traders: /traders/i, banditcamp: /bandit/i }[story.id], id);
    assert.doesNotMatch(said, /\bV\d\b/);
  }
});
