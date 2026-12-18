// The day's problem opens the video (owner 2026-12-18, src/sim/problem.js): the same line on screen, in the voice and in the title.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setProblem, problemOn, STORY_PROBLEMS, PROBLEM_FROM } from '../src/sim/problem.js';
import { STORIES } from '../src/sim/stories.js';
import { BUILDINGS, JOBS } from '../src/sim/tiers.js';
import { buildScript, spokenLength } from '../src/audio/narration.js';
import { HOOK_LINES } from '../src/audio/lines.js';
import { metadata } from '../src/publish/index.js';

const saved = (date) => JSON.parse(fs.readFileSync(new URL(`../state/history/${date}.json`, import.meta.url)));
const kingdom = (extra = {}) => ({ day: 70, date: '2026-12-24', subscriberCount: 3260, names: {}, buildings: [], sceneLog: {}, ...extra });
const calm = (diff = {}, state = {}) => { const s = kingdom(state), d = { scenes: {}, next: { remaining: 140 }, ...diff }; setProblem(s, d, { on: true }); return { s, d, p: d.problem }; };

test('every story and every day of it has its line, short enough for the first seconds, and opens the video', () => {
  const keys = Object.entries(STORIES).flatMap(([id, e]) => (e.steps ? e.steps.map((step) => ({ id, step })) : [{ id }]));
  for (const story of keys) {
    const { p, d } = calm({ story });
    const key = story.step ? `${story.id}:${story.step}` : story.id;
    assert.ok(STORY_PROBLEMS[key], `${key} has no line in src/sim/problem.js`);
    assert.equal(d.scenes.opening, 'story', key);
    assert.ok(spokenLength(p.line) <= 2.6, `"${p.line}" is too long to say`);
    assert.ok(metadata({ state: kingdom({ day: 1234 }), diff: d }).title.length <= 100, p.line);
  }
  assert.equal(Object.keys(STORY_PROBLEMS).length, keys.length, 'no line for a story that does not exist');
  assert.equal(calm({ story: { id: 'raid', step: 'rescue' } }).p.line, 'Three houses burned last night!');
  assert.equal(calm({ story: { id: 'raid', step: 'rescue', missing: { id: 1 } } }).p.line, 'One of us is still missing!');
  assert.equal(calm({ story: { id: 'news', places: [{ id: 'mine' }] } }).p.line, 'What is going on in the Mine?');
});

test('a calm day: what is true today, seen in the shot that opens', () => {
  assert.deepEqual(calm({ buildingsStarted: ['bank'] }).p, { line: 'We still have no Bank!', opening: 'building' });
  assert.equal(calm({ buildingsCompleted: ['dungeon'] }).p.line, 'Is the Dungeon ready at last?');
  assert.equal(calm({ buildingsCompleted: ['baths'] }).p.line, 'Are the Baths ready at last?');
  assert.equal(calm({ buildingsStarted: ['fields'], buildingsCompleted: ['fields'] }).p.line, 'Are the Fields ready at last?');
  const judge = { featured: [{ id: 3, job: 'guard' }, { id: 7, job: 'apprentice' }] }, names = { 3: { name: 'A' }, 7: { name: 'B', wants: 'judge' } };
  assert.deepEqual(calm(judge, { names }).p, { line: 'Our judge has no court!', opening: 'villager', id: 7 });
  assert.equal(calm({ named: Array(5).fill({}) }).p.line, 'Who are these five strangers?');
  assert.equal(calm({ named: [{}] }).p.line, 'Who is this stranger?');
  assert.deepEqual(calm().p, { line: 'The kingdom needs 140 more people!', opening: 'castle' });
  // two wordings in turn, the sky when it is bad, a ward is nobody's workplace
  assert.equal(calm({}, { day: 68 }).p.line, 'We are still 140 villagers short!');
  assert.equal(calm({ named: [{}, {}] }, { day: 68 }).p.line, 'Two strangers at the gate!');
  assert.equal(calm({ weather: 'fog', named: [{}] }).p.line, 'Nobody can see the road today!');
  assert.match(calm({ featured: [{ id: 7, job: 'apprentice' }] }, { names: { 7: { name: 'B', wants: 'bard' } } }).p.line, /140/);
  assert.equal(calm({ next: { remaining: 1 } }).p.line, 'We are still one villager short!');
  assert.equal(calm({ next: { remaining: 4000 } }).p.line, 'We are still far too few!');
  assert.equal(calm({ next: null }).p.line, 'We are still far too few!');
  for (const day of [68, 70]) for (const p of [{ next: { remaining: 999 } }, { named: Array(25).fill({}) }, { named: Array(7).fill({}) }, { weather: 'fog' }, { weather: 'rain' }, { weather: 'snow' }]) assert.ok(spokenLength(calm(p, { day }).p.line) <= 2.6, calm(p, { day }).p.line);
  for (const b of Object.keys(BUILDINGS)) for (const k of ['buildingsStarted', 'buildingsCompleted']) assert.ok(spokenLength(calm({ [k]: [b] }).p.line) <= 2.6, b);
  for (const wants of Object.keys(JOBS)) {
    const { p } = calm({ featured: [{ id: 7, job: 'apprentice' }] }, { names: { 7: { name: 'B', wants } } });
    assert.ok(spokenLength(p.line) <= 2.6, p.line);
  }
});

test('a calm day does not repeat the line of the last one, and planned twice it is the same', () => {
  const s = kingdom({ sceneLog: { 'problem:caravan': 68, 'problem:short': 60 } });
  const d = { scenes: {}, named: [{}, {}], next: { remaining: 139 } };
  setProblem(s, d, { on: true });
  assert.equal(d.problem.line, 'The kingdom needs 139 more people!');
  assert.equal(d.scenes.opening, 'caravan'); // the newcomers are there to be seen
  const once = d.problem.line;
  setProblem(s, d, { on: true });
  assert.equal(d.problem.line, once);
});

test('it starts on its day, never on a time-lapse; PROBLEM=1/0 force it in a test render', () => {
  assert.equal(PROBLEM_FROM, '2026-12-19');
  assert.deepEqual([problemOn('2026-12-18', ''), problemOn('2026-12-19', ''), problemOn('2026-12-18', '1'), problemOn('2026-12-25', '0')], [false, true, true, false]);
  const d = { scenes: {}, timelapse: true };
  assert.equal(setProblem(kingdom(), d, { on: true }), null);
  assert.equal(d.problem, undefined);
});

test('the daily simulation plans it with the number of villagers short of the goal', async () => {
  const { advance } = await import('../src/sim/simulate.js');
  const { migrate } = await import('../src/sim/state.js');
  let s = migrate(saved('2026-12-18').state), calmDays = 0;
  for (let i = 1; i <= 9; i++) {
    const r = advance(s, { subscribers: 3260, date: `2026-12-${18 + i}`, source: 'test', commenters: [] });
    s = r.state;
    assert.ok(r.diff.problem?.line, r.diff.date);
    assert.equal(r.diff.scenes.opening, r.diff.problem.opening);
    if (r.diff.story) continue;
    calmDays++;
    assert.ok(!/far too few/.test(r.diff.problem.line), r.diff.problem.line);
  }
  assert.ok(calmDays > 0);
});

test('the title: the problem, then the day; "!join" on the days that ask for it', () => {
  const title = (story) => metadata({ state: kingdom(), diff: calm({ story, delta: 10 }).d }).title;
  assert.equal(title({ id: 'escape' }), 'The prisoners are escaping! — Day 70');
  assert.equal(title({ id: 'crusade', step: 'announce' }), 'The King needs Crusaders! Comment !join — Day 70');
  assert.equal(title({ id: 'joust', step: 'results' }), 'Only one becomes a Knight — Day 70');
  // a day saved before keeps the title it was published with
  assert.equal(metadata({ state: kingdom({ day: 63 }), diff: { delta: 0 } }).title, 'Day 63: 3260 in the kingdom');
});

test('the voice: the problem is the first thing said, at 0 s, in place of the line on what the kingdom is', async () => {
  const { migrate } = await import('../src/sim/state.js');
  const { sentenceAnchors } = await import('../src/audio/narration.js');
  const { state, diff } = saved('2026-12-18');
  const shots = [{ kind: 'event', id: 'ship_leave', t0: 0, t1: 4.5 }, { kind: 'caravan', id: 'caravan', t0: 4.5, t1: 9 }];
  const s = migrate(state), d = { ...diff, date: '2026-12-19' };
  const before = buildScript(s, d, { shots });
  assert.ok(HOOK_LINES.includes(before.sentences[0].text));
  setProblem(s, d, { on: true });
  const now = buildScript(s, d, { shots });
  assert.equal(now.sentences[0].text, 'Hurry! The ship is leaving!');
  assert.equal(sentenceAnchors(now.sentences, shots)[0], 0);
  assert.ok(!now.sentences.some((x) => HOOK_LINES.includes(x.text)));
});

test('the stories with a script of their own: the problem first, no line runs over the next, the other times stay', () => {
  const own = [{ id: 'escape' }, { id: 'eclipse' }, { id: 'dayinlife', job: 'scholar' }, { id: 'raid', step: 'attack', bandits: 12, guardCount: 8 }, { id: 'raid', step: 'rescue', guards: [1, 2] },
    { id: 'ambush', step: 'ambush', bandits: 9 }, { id: 'ambush', step: 'rescue', downed: 2, ring: 9 }, { id: 'crusade', step: 'quest' }, { id: 'crusade', step: 'home' },
    { id: 'joust', step: 'results', rounds: [], riders: Array(8).fill(1) }, { id: 'football', step: 'match', winner: 'blue', score: { red: 1, blue: 2 } }, { id: 'guild', step: 'contest' },
    { id: 'treasure', step: 'breach' }, { id: 'treasure', step: 'tunnel' }, { id: 'treasure', step: 'gold' }, { id: 'smugglers', step: 'watch' }, { id: 'smugglers', step: 'chase' }, { id: 'falconer' }, { id: 'lesson' }];
  for (const story of own) {
    const s = kingdom({ seed: 'x' }), d = { day: 70, date: '2026-12-24', story, scenes: {}, next: { remaining: 140, goal: 'the Hall of Justice opens its doors' } };
    const old = buildScript(s, d).sentences;
    setProblem(s, d, { on: true });
    const now = buildScript(s, d).sentences, key = `${story.id}:${story.step || ''}`;
    assert.deepEqual([now[0].text, now[0].at], [d.problem.line, 0], key);
    assert.deepEqual(now.slice(-(old.length - 1)), old.slice(1), key);
    assert.ok(0.35 + spokenLength(now[0].text) <= now[1].at + 0.6, `${key}: "${now[0].text}" runs over "${now[1].text}"`);
    assert.ok(!/^Day \d/.test(now[1].text), key);
  }
});
