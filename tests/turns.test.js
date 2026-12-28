// Owner 2026-12-21: an event that comes back is never told twice running the same way (state.storyCount, story.nth: stories.js
// pickStory, versionOf; the narrator's lines in turn: storyLine in src/audio/narration.js).
import { RIDDLES } from '../src/sim/riddles.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pickStory, storyFor, storyCue, versionOf, stepKey, turnOf, VERSIONS, STORIES } from '../src/sim/stories.js';
import { buildScript, storyLine, spokenLength, STORY_CUES } from '../src/audio/narration.js';
import { PAYOFF } from '../src/audio/lines.js';
import { SCENES } from '../src/audio/sfx.js';
import { setProblem } from '../src/sim/problem.js';
import { metadata } from '../src/publish/index.js';
import { RAID_SHOTS } from '../src/render/scene/stories/raid.js';
import { AMBUSH_SHOTS } from '../src/render/scene/stories/ambush.js';
import { SMUGGLER_SHOTS } from '../src/render/scene/stories/smugglers.js';
import { TREASURE_SHOTS } from '../src/render/scene/stories/treasure.js';
import { LAKE_SHOTS } from '../src/render/scene/stories/treasureLake.js';
import { MATCH2 } from '../src/render/scene/stories/footballPig.js';
import { CRUSADE_SHOTS } from '../src/render/scene/stories/crusade.js';
import { DEN_SHOTS } from '../src/render/scene/stories/crusadeDen.js';
import { ESCAPE_SHOTS } from '../src/render/scene/stories/escape.js';
import { BARREL_SHOTS } from '../src/render/scene/stories/escapeBarrels.js';
import { ECLIPSE_SHOTS } from '../src/render/scene/stories/eclipse.js';
import { FAIR_SHOTS } from '../src/render/scene/stories/eclipseFair.js';
import { FALCONER_SHOTS } from '../src/render/scene/stories/falconer.js';
import { THIEF_SHOTS } from '../src/render/scene/stories/falconThief.js';
import { LESSON_SHOTS } from '../src/render/scene/stories/lesson.js';
import { GOOSE_SHOTS } from '../src/render/scene/stories/lessonGoose.js';
import { DAY_SHOTS } from '../src/render/scene/stories/dayinlife.js';
import { LATE_SHOTS } from '../src/render/scene/stories/dayLate.js';
import { JOUST_SHOTS } from '../src/render/scene/stories/grandjoust.js';
import { genesis, advance } from '../src/sim/simulate.js';
import { testKingdom } from '../src/pipeline.js';

const kingdom = () => structuredClone(testKingdom({ subs: 3270, from: 3200, date: '2026-12-22', names: Array.from({ length: 40 }, (_, i) => `Name${i}`) }).state);

test('the turn of a story: counted when it begins, the same on its later days, one told before the count is once', () => {
  assert.equal(turnOf({}, 'pig'), 0);
  assert.equal(turnOf({ storyLog: { pig: 3 } }, 'pig'), 1);
  assert.equal(turnOf({ storyLog: { pig: 3 }, storyCount: { pig: 4 } }, 'pig'), 4);
  const s = kingdom();
  s.storyLog = { quarrel: 1 }; s.storyCount = {}; s.day = 90;
  s.storyArc = { id: 'quarrel', step: 'quarrel', day: 90, owner: true };
  const one = pickStory(s);
  assert.deepEqual([one.id, one.step, one.nth, s.storyCount.quarrel], ['quarrel', 'quarrel', 1, 2]);
  s.day = 91; s.date = '2026-12-23';
  const two = pickStory(s);
  assert.deepEqual([two.id, two.step, two.nth, s.storyCount.quarrel], ['quarrel', 'peace', 1, 2]);
  assert.equal(s.storyLog.quarrel, 91);
});

test('the rebel, the crier, the raid, the ambush and the smugglers take another version each time; a saved story keeps the first', () => {
  assert.equal(versionOf({ id: 'rebel' }), 0);
  for (const [id, n] of Object.entries(VERSIONS)) for (let nth = 0; nth < 7; nth++) {
    assert.notEqual(versionOf({ id, nth }), versionOf({ id, nth: nth + 1 }), id);
    assert.ok(versionOf({ id, nth }) < n);
  }
  const s = kingdom();
  assert.equal(storyFor(structuredClone(s), 'pig#5').nth, 5);
  s.storyLog = { pig: 1 };
  assert.equal(storyFor(s, 'pig').nth, 1);
});

test('never the same line twice running: the story and how it ended, every story and version', () => {
  const at = (k) => { const id = k.split('_')[0]; return STORIES[id] ? id : Object.keys(STORIES).find((x) => k.startsWith(x)); };
  const once = new Set(['decree', 'treasury']); // read once and never again
  for (const cue of STORY_CUES) {
    const id = at(cue);
    if (once.has(id) || !PAYOFF[cue] || cue.endsWith('_court')) continue;
    const step = cue === id ? undefined : cue.slice(id.length + 1);
    for (let nth = 0; nth < 8; nth++) assert.notEqual(storyLine(PAYOFF, { id, step, nth }), storyLine(PAYOFF, { id, step, nth: nth + 1 }), `${cue} ${nth}`);
  }
});

test('the narrator says the line of the turn, another one the next time', () => {
  const s = kingdom();
  for (const id of ['rebel', 'proclaim', 'pig', 'wolves', 'haycart', 'fogboat', 'census', 'riddle']) {
    const said = [];
    for (let nth = 0; nth < 7; nth++) {
      const story = storyFor(structuredClone(s), `${id}#${nth}`);
      if (id === 'riddle') story.riddle = RIDDLES[nth % RIDDLES.length].id; // (each time the next riddle: src/sim/stories.js)
      const diff = { date: '2026-12-22', day: 68, delta: 3, from: 3267, to: 3270, story, added: [], named: [], housesBuilt: [], housesRebuilt: [], housesRaised: [], housesAbandoned: [], housesRuined: [], buildingsStarted: [], buildingsCompleted: [], unlocked: [], events: [], next: { remaining: 130, goal: 'x' } };
      const script = buildScript({ ...s, date: diff.date }, diff);
      said.push([script.sentences.find((x) => x.role === 'story')?.text, script.sentences.find((x) => x.role === 'payoff')?.text]);
      assert.ok(said.at(-1)[0], id);
      if (['rebel', 'proclaim'].includes(id)) assert.ok(spokenLength(said.at(-1)[0]) <= 4.6, `${spokenLength(said.at(-1)[0])}: ${said.at(-1)[0]}`); // a shot of 4.5 s
    }
    for (let i = 1; i < said.length; i++) { assert.notEqual(said[i][0], said[i - 1][0], id); assert.notEqual(said[i][1], said[i - 1][1], id); }
  }
});

test('the saved kingdom: what comes back next is not told as it was the last time', () => {
  const s = JSON.parse(fs.readFileSync('state/kingdom.json', 'utf8'));
  for (const id of Object.keys(VERSIONS)) if (s.storyLog[id] !== undefined && (s.storyCount?.[id] ?? 1) === 1) assert.notEqual(versionOf({ id, nth: turnOf(s, id) }), 0, id);
  assert.equal(storyCue({ id: 'quarrel', step: 'peace' }), 'quarrel_peace');
});

// The raid, the ambush and the smugglers the second time (owner 2026-12-21: "the guards have learned"): a walled town of 900
let TOWN = null;
function town() {
  if (!TOWN) {
    let s = genesis({ seed: 'turns', date: '2026-10-17' });
    for (let i = 0; i < 12; i++) {
      const date = new Date(Date.UTC(2026, 9, 18 + i)).toISOString().slice(0, 10);
      const commenters = i === 11 ? Array.from({ length: 24 }, (_, k) => ({ author: 't' + k, name: `Town${k}`, at: `${date}T00:${String(k).padStart(2, '0')}:00Z`, wants: k < 8 ? ['guard'] : k < 10 ? ['merchant'] : [] })) : [];
      s = advance(s, { subscribers: i ? 900 : 300, date, commenters }).state;
    }
    TOWN = s;
  }
  return Object.assign(structuredClone(TOWN), { storyArc: null, date: '2026-12-22' });
}
const SECOND = [['raid', 'attack', 'rescue', 'trap', RAID_SHOTS], ['ambush', 'ambush', 'rescue', 'decoy', AMBUSH_SHOTS], ['smugglers', 'watch', 'chase', 'disguise', SMUGGLER_SHOTS]];
const spoken = (s, story, problem) => {
  const diff = { date: s.date, day: s.day, story, scenes: {}, next: { remaining: 130, goal: 'the Hall of Justice opens its doors' } };
  if (problem) setProblem(s, diff, { on: true });
  return { diff, lines: buildScript(s, diff).sentences };
};

test('the second time the guards have learned: another first day, and a second day that goes on from it', () => {
  for (const [id, one, two, flag, SHOTS] of SECOND) for (const nth of [0, 1, 2, 3]) {
    const s = town(), second = nth % 2 === 1;
    s.storyLog = { [id]: 1 }; s.storyCount = { [id]: nth };
    s.storyArc = { id, step: one, day: s.day, owner: true };
    const a = pickStory(s);
    assert.deepEqual([a?.id, a?.step, a?.nth, !!a?.[flag]], [id, one, nth, second], `${id} ${nth}`);
    assert.equal(stepKey(a), second ? `${one}2` : one);
    s.day++; s.date = '2026-12-23';
    const b = pickStory(s);
    assert.deepEqual([b?.id, b?.step, b?.nth, !!b?.[flag]], [id, two, nth, second], `${id} ${nth}, day 2`);
    assert.equal(s.storyCount[id], nth + 1);
    for (const e of [a, b]) {
      const shots = SHOTS[stepKey(e)];
      assert.ok(shots, stepKey(e));
      for (let i = 1; i < shots.length; i++) assert.equal(shots[i][1], shots[i - 1][2]);
      assert.equal(shots.at(-1)[2], e === a ? 30 : 23.5);
      for (const [shot] of shots) assert.ok(SCENES[`ev_${id}_${shot}`], `a sound for ${id}_${shot}`);
    }
    if (id === 'raid') assert.equal(a.houses.length, second ? 0 : 3);
  }
});

test('the second time has its own script, title and problem; no line runs over the next, no name is read aloud', () => {
  for (const [id, one, two] of SECOND) for (const step of [one, two]) {
    const say = (nth) => {
      const s = town();
      s.storyCount = { [id]: nth };
      s.storyArc = { id, step: one, day: s.day, owner: true };
      let e = pickStory(s);
      if (step === two) { s.day++; s.date = '2026-12-23'; e = pickStory(s); }
      const names = [e.guard, ...(e.guards || []), ...(e.defenders || []), ...(e.merchants || []), ...(e.riders || [])].map((c) => c?.name).filter(Boolean);
      const plain = spoken(s, e), withProblem = spoken(s, e, true);
      return { names, plain, withProblem, title: metadata({ state: s, diff: { ...plain.diff, delta: 3 } }).title };
    };
    const first = say(0), second = say(1);
    const texts = first.plain.lines.map((x) => x.text);
    for (const x of second.plain.lines.slice(0, -2)) assert.ok(!texts.includes(x.text), `${id} ${step}: "${x.text}" again`);
    assert.notEqual(first.withProblem.diff.problem.line, second.withProblem.diff.problem.line);
    assert.ok(spokenLength(second.withProblem.diff.problem.line) <= 2.6);
    assert.notEqual(first.title, second.title);
    for (const { lines } of [second.plain, second.withProblem]) for (let i = 0; i < lines.length - (step === one ? 0 : 2); i++) { // (the goal and the call to action are every video's)
      const next = lines[i + 1]?.at ?? 30;
      assert.ok(lines[i].at + spokenLength(lines[i].text) <= next + 0.6, `${id} ${step}: "${lines[i].text}" (${spokenLength(lines[i].text).toFixed(1)} s) runs over ${next}`);
      for (const n of second.names) assert.ok(!lines[i].text.includes(n));
    }
  }
});

// The nine stories with a script of their own the second time (owner 2026-12-21: "a second version for those that still repeat")
const NINE = [
  ['treasure:breach', LAKE_SHOTS.breach2, TREASURE_SHOTS.breach], ['treasure:tunnel', LAKE_SHOTS.tunnel2, TREASURE_SHOTS.tunnel], ['treasure:gold', LAKE_SHOTS.gold2, TREASURE_SHOTS.gold],
  ['football:match', MATCH2, null], ['crusade:quest', DEN_SHOTS.quest2, CRUSADE_SHOTS.quest], ['crusade:home', DEN_SHOTS.home2, CRUSADE_SHOTS.home],
  ['escape', BARREL_SHOTS, ESCAPE_SHOTS], ['eclipse', FAIR_SHOTS, ECLIPSE_SHOTS], ['falconer', THIEF_SHOTS, FALCONER_SHOTS], ['lesson', GOOSE_SHOTS, LESSON_SHOTS],
  ['dayinlife', LATE_SHOTS, DAY_SHOTS.scholar], ['joust:results', JOUST_SHOTS, null], // (the joust's shots are the same, its bouts end another way: grandjoust.js)
];
function trades() {
  const s = town(), free = Object.keys(s.names).map(Number).filter((id) => s.villagers[id] && s.villagers[id].job !== 'guard');
  ['prisoner', 'prisoner', 'prisoner', 'scholar', 'scholar', 'scholar', 'falconer', 'miner', 'miner', 'miner'].forEach((job, i) => { s.villagers[free[i]].job = job; });
  return s;
}

test('the nine stories with their own script: other scenes, script, title and problem the second time; nothing runs over', () => {
  for (const [what, SHOTS, before] of NINE) {
    const id = what.split(':')[0], end = SHOTS.at(-1)[2], cliff = end === 30;
    assert.equal(SHOTS[0][1], 0, what);
    for (let i = 1; i < SHOTS.length; i++) assert.equal(SHOTS[i][1], SHOTS[i - 1][2], what);
    assert.ok(cliff || end === 23.5, what);
    for (const [shot] of SHOTS) assert.ok(SCENES[`ev_${id}_${shot}`], `a sound for ${id}_${shot}`);
    if (before) for (const [shot] of SHOTS.filter(([x]) => !(id === 'dayinlife' && ['dive', 'loop'].includes(x)))) assert.ok(!before.some(([x]) => x === shot), `${what}: ${shot} again`);
    const say = (nth) => {
      const s = trades(), e = storyFor(s, `${what}#${nth}`);
      assert.ok(e, what);
      const plain = spoken(s, e), withProblem = spoken(s, e, true);
      return { names: (e.cast || []).map((c) => c?.name).filter(Boolean), plain, withProblem, title: metadata({ state: s, diff: { ...plain.diff, delta: 3 } }).title };
    };
    const first = say(0), second = say(1), texts = first.plain.lines.map((x) => x.text), third = say(2);
    const own = cliff ? second.plain.lines : second.plain.lines.slice(0, -2);
    for (const x of own) assert.ok(!texts.includes(x.text), `${what}: "${x.text}" again`);
    assert.deepEqual(third.plain.lines.map((x) => x.text).slice(0, -2), texts.slice(0, -2), `${what}: the third time as the first`);
    assert.notEqual(first.withProblem.diff.problem.line, second.withProblem.diff.problem.line, what);
    assert.ok(spokenLength(second.withProblem.diff.problem.line) <= 2.6);
    assert.notEqual(first.title, second.title, what);
    for (const { lines } of [second.plain, second.withProblem]) for (let i = 0; i < lines.length - (cliff ? 0 : 2); i++) {
      const next = lines[i + 1]?.at ?? 30;
      assert.ok(lines[i].at + spokenLength(lines[i].text) <= next + 0.6, `${what}: "${lines[i].text}" runs over ${next}`);
      for (const n of second.names) assert.ok(!lines[i].text.includes(n));
    }
  }
});
