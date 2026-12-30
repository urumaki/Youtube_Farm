// Owner 2026-12-22: the event in two parts (split.js), a small caravan never second (timeline.js `arrange`), the voice over the
// shot it speaks of, "!join" in the captions.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { makePlan } from '../src/render/scene/timeline.js';
import { SPLIT, splitOf, partU, sceneClock, partTimes } from '../src/render/scene/split.js';
import { STORIES, storyFor } from '../src/sim/stories.js';
import { setProblem, paceOn, PACE_FROM } from '../src/sim/problem.js';
import { buildScript, sentenceAnchors, spokenLength, STORY_CUES } from '../src/audio/narration.js';
import { captionPhrases } from '../src/audio/tts/index.js';

const at = () => new THREE.Vector3();
const JOBS = ['guard', 'farmer', 'baker', 'hunter', 'judge', 'merchant'];
function day(extra = {}, { named = 1, date = '2026-12-22', items = {} } = {}) {
  const state = {
    seed: 'split', date, day: 67, subscriberCount: 3270, weather: 'clear', buildings: [], houses: [], unlockedTiers: [], pendingConstruction: [],
    villagers: JOBS.map((job, id) => ({ id, job })), names: Object.fromEntries(JOBS.map((_, id) => [id, { name: `V${id}`, author: `a${id}`, day: 1 }])),
  };
  const diff = {
    date, day: 67, delta: named, added: [], removed: [], events: [], requests: [], weather: 'clear', next: { remaining: 130, goal: 'the Hall of Justice opens' },
    named: Array.from({ length: named }, (_, i) => ({ id: 100 + i, job: 'peasant' })), buildingsStarted: [], buildingsCompleted: [],
    ...Object.fromEntries(['housesBuilt', 'housesRebuilt', 'housesRaised', 'housesAbandoned', 'housesRuined', 'housesReoccupied', 'unlocked'].map((k) => [k, []])),
    featured: [1, 3, 5].map((id) => ({ id, job: JOBS[id] })), scenes: { variants: {}, ambient: 'patrol', tavern: false, church: null }, ...extra,
  };
  setProblem(state, diff, { on: true });
  const plan = makePlan({ state, diff, houses: { shapes: new Map() }, animated: new Map(), buildings: { items }, castle: { keep: at(), signPos: at() } });
  const cues = plan.targets.map((t) => ({ kind: t.kind, id: t.id, part: t.part, t0: t.t0, t1: t.t1, job: t.sceneJob ?? t.job ?? null, level: t.levelUp?.level ?? null }));
  return { state, diff, plan, targets: plan.targets, cues };
}
const kinds = (targets) => targets.map((t) => t.kind);
const full = (targets) => {
  assert.ok(Math.abs(targets.at(-1).t1 - 25) < 1e-6, `the shots end at ${targets.at(-1).t1}`);
  targets.forEach((t, i) => { assert.ok(t.t1 - t.t0 > 1.5, `${t.kind} ${t.t1 - t.t0}`); if (i) assert.ok(Math.abs(t.t0 - targets[i - 1].t1) < 1e-6); });
};

test('the problem opens, the ending comes near 20 s, a small caravan passes before it', () => {
  const { targets } = day({ story: { id: 'pig', cast: [] } });
  const [a, b] = targets.filter((t) => t.kind === 'event'), caravan = targets.find((t) => t.kind === 'caravan');
  assert.equal(targets[0], a);
  assert.deepEqual([a.part, b.part], ['a', 'b']);
  assert.ok(a.t1 >= 2.8 && a.t1 <= 4.5, `${a.t1}`);
  assert.ok(b.t0 >= 15 && b.t1 <= 21.5, `${b.t0} ${b.t1}`);
  assert.ok(['villager', 'ambient'].includes(targets.at(-1).kind));
  assert.ok(targets.indexOf(caravan) > 1 && caravan.t1 <= b.t0);
  assert.ok(Math.abs(caravan.t1 - caravan.t0 - 2) < 1e-6);
  full(targets);
});

test('ten newcomers keep the caravan of 4.5 s, still not second; a day with nobody new has none', () => {
  const many = day({ story: { id: 'pig', cast: [] } }, { named: 10 }).targets, c = many.find((t) => t.kind === 'caravan');
  assert.ok(Math.abs(c.t1 - c.t0 - 4.5) < 1e-6 && many.indexOf(c) > 1);
  full(many);
  const none = day({ story: { id: 'pig', cast: [] } }, { named: 0 }).targets;
  assert.ok(!kinds(none).includes('caravan'));
  full(none);
});

test('few shots or many: the time is always filled, and the caravan is second only when there is nothing else', () => {
  for (const featured of [[], [1], [1, 3]]) for (const ambient of [null, 'patrol']) for (const story of [{ id: 'pig', cast: [] }, { id: 'race', step: 'announce', cast: [] }]) {
    const { targets } = day({ story, featured: featured.map((id) => ({ id, job: JOBS[id] })), scenes: { variants: {}, ambient, tavern: false, church: null } });
    full(targets);
    if (targets.length > 2) assert.notEqual(targets[1].kind, 'caravan', kinds(targets).join(' '));
  }
});

test('the riddle solved (day 74, 2026-12-29): a hint first, the workshop after the answer, the church left out when no shot would have time for a line', () => {
  const items = { engineer_workshop: { focus: at() }, cathedral: { focus: at() } };
  const d = day({ story: { id: 'riddle', step: 'answer', riddle: 'jester', cast: [], winners: [{ id: 1 }, { id: 2 }], workshop: true }, buildingsStarted: ['engineer_workshop'],
    scenes: { variants: {}, ambient: null, tavern: false, church: 'cathedral', act: 'candles' } }, { named: 12, date: '2026-12-29', items });
  const b = d.targets.findIndex((t) => t.part === 'b');
  assert.equal(d.targets[b + 1].id, 'engineer_workshop');
  assert.ok(!d.targets.slice(0, b).some((t) => t.id === 'engineer_workshop'));
  full(d.targets);
  for (const t of d.targets) assert.ok(t.t1 - t.t0 >= 1.9, `${t.kind} ${t.t1 - t.t0}`);
  const { sentences } = buildScript(d.state, d.diff, { shots: d.cues });
  assert.equal(sentences[1].text, 'Colorful, and noisy!');
  assert.ok(sentences.some((s) => s.text === 'And now, their own workshop!'));
  if (!d.targets.some((t) => t.kind === 'church')) assert.ok(!sentences.some((s) => s.role === 'church'));
  assert.ok(sentences.some((s) => /The first two to solve it are now Engineers/.test(s.text)) && !/scholars to solve/.test(sentences.map((s) => s.text).join(' ')));
});

test('an event with two shots keeps the second for the end', () => {
  const { targets } = day({ story: { id: 'pardon', cast: [], heroes: [] } }), ids = targets.map((t) => t.id);
  assert.equal(ids[0], 'pardon');
  assert.ok(ids.indexOf('pardon_gold') > ids.indexOf('caravan'));
  assert.ok(!targets.some((t) => t.part));
  full(targets);
});

test('before 2026-12-22 a day is laid out as it was published', () => {
  assert.equal(PACE_FROM, '2026-12-22');
  assert.ok(!paceOn('2026-12-21', undefined) && paceOn('2026-12-22', undefined));
  const { diff, targets } = day({ story: { id: 'pig', cast: [] } }, { date: '2026-12-21' });
  assert.equal(diff.pace, undefined);
  assert.deepEqual(kinds(targets).slice(0, 2), ['event', 'caravan']);
  assert.equal(targets.filter((t) => t.kind === 'event').length, 1);
});

test('the table: real stories, the first part ends before the second begins to tell, both long enough', () => {
  const cues = new Set(STORY_CUES);
  for (const [key, { len, a, b }] of Object.entries(SPLIT)) {
    assert.ok(cues.has(key.replace(/@\d$/, '')), key);
    assert.ok(b <= a && a < 0.6 && b > 0, key);
    assert.ok(len * a >= 2.8 && len * (1 - b) >= 4, `${key}: ${len * a} ${len * (1 - b)}`);
  }
  assert.equal(splitOf({ id: 'race', step: 'announce' }), null);
  assert.equal(splitOf(null), null);
});

test('the scene clock: the same scene from start to end, out of sight between its two shots; sounds with the shot that shows them', () => {
  const split = { len: 8, a: 0.5, b: 0.4 }, A = { part: 'a', split, t0: 0, t1: 4 }, B = { part: 'b', split, t0: 16, t1: 20.8 };
  const c = sceneClock(A, B);
  assert.deepEqual([c.t0, c.t1], [0, 8]);
  for (const [t, tg] of [[1, A], [3.9, A], [16, B], [20.8, B]]) assert.ok(Math.abs(c.at(t) / 8 - partU(tg, (t - tg.t0) / (tg.t1 - tg.t0))) < 1e-9, `${t}`);
  assert.ok(c.at(4) > 8.2 && c.at(15.9) > 8.2);
  assert.deepEqual(partTimes(A, c, [[2, 'axe'], [6, 'axe']]), [[2, 'axe']]);
  assert.deepEqual(partTimes(B, c, [[2, 'axe'], [6, 'axe']]).map(([s, k]) => [Math.round(s * 10) / 10, k]), [[18.8, 'axe']]);
});

test('the voice: the problem over the first part, the story over the second, a line of a call within its shot', () => {
  let heard = 0;
  for (const [id, e] of Object.entries(STORIES)) for (const step of e.steps || [undefined]) for (const nth of [0, 1, 2]) {
    const story = { id, step, nth, cast: [], count: 3270, over: 'chicken', from: 'the Salt Coast', goods: 'spices', title: 'Town of Iron Bars', places: [], riders: [], tally: { a: 3, b: 5 }, winners: [], likes: {} };
    let d;
    try { d = day({ story }); } catch { continue; } // (a story whose own data a bare day has not: its own tests have it)
    if (d.plan.takeover) continue;
    let script;
    try { script = buildScript(d.state, d.diff, { shots: d.cues }); } catch { continue; }
    const starts = sentenceAnchors(script.sentences, d.cues), i = script.sentences.findIndex((s) => s.role === 'story' && s.at === undefined);
    // (2026-12-25) a word of its own over the first part, with a time of its own: inside that part, after the problem
    const first = script.sentences.find((s) => s.role === 'story' && s.at !== undefined), a = d.cues.find((c) => c.kind === 'event' && c.part === 'a');
    if (first && a) assert.ok(first.at >= 0.35 + spokenLength(script.sentences[0].text) && first.at + spokenLength(first.text) <= a.t1 + 0.3, `${id} "${first.text}" ${first.at}`);
    if (i < 0) continue;
    const cue = d.cues.find((c) => c.kind === 'event' && c.part !== 'a');
    let t = 0.35;
    script.sentences.slice(0, i).forEach((s, k) => { t = Math.max(t, starts[k] ?? 0) + spokenLength(s.text) + 0.2; });
    const from = Math.max(t, starts[i]), end = from + spokenLength(script.sentences[i].text);
    assert.ok(from >= cue.t0 && end <= cue.t1 + 0.6, `${id}:${step} #${nth} "${script.sentences[i].text}" ${from.toFixed(1)}-${end.toFixed(1)} over ${cue.t0.toFixed(1)}-${cue.t1.toFixed(1)}`);
    heard++;
  }
  assert.ok(heard > 100, `${heard}`);
});

test('the caption shows what to type', () => {
  const say = (text) => captionPhrases(text.split(' ').map((w, i) => ({ w, s: i, e: i + 0.9 }))).map((p) => p.text).join(' ');
  assert.equal(say('Craftsmen: comment exclamation mark join!'), 'Craftsmen: comment !join!');
  assert.equal(say('Comment exclamation mark vote A, or vote B!'), 'Comment !vote A, or vote B!');
  assert.equal(say('A mark on the wall.'), 'A mark on the wall.');
  const { state, diff, cues } = day({ story: { id: 'race', step: 'announce', nth: 0, cast: [] } });
  assert.ok(!/in front/.test(buildScript(state, diff, { shots: cues }).text));
});

test('payday (owner 2026-12-22): the five with the most gold, never paid for it, nobody twice; told in two parts', () => {
  const jobs = ['taxcollector', 'guard', 'farmer', 'baker', 'hunter', 'judge', 'merchant', 'miller', 'sailor', 'priest', 'bard', 'cook'];
  const s = {
    seed: 'pay', date: '2026-12-23', day: 69, subscriberCount: 3270, weather: 'clear', storyLog: {}, houses: [], buildings: [{ id: 'counting_house', status: 'done' }],
    villagers: jobs.map((job, id) => ({ id, job })), names: Object.fromEntries(jobs.map((_, id) => [id, { name: `V${id}`, author: `a${id}`, day: 1 + id, seenDay: 60 + (id % 5) }])),
    coins: Object.fromEntries([[1, 300], [2, 90], [3, 500], [4, 210], [5, 210], [6, 340]].map(([id, gold]) => [`a${id}`, { gold, videos: [] }])),
  };
  const coins = JSON.stringify(s.coins), story = storyFor(s, 'payday');
  assert.deepEqual(story.rich.map((c) => [c.id, c.gold]), [[3, 500], [6, 340], [1, 300], [4, 210], [5, 210]], 'the richest first; the same gold: the one named earlier');
  assert.equal(JSON.stringify(s.coins), coins, 'no gold is given');
  assert.equal(story.collector.job, 'taxcollector');
  assert.equal(new Set(story.cast.map((c) => c.id)).size, story.cast.length);
  assert.equal(story.queue.length, 5);
  assert.ok(STORIES.payday.needs(s) && !STORIES.payday.needs({ ...s, buildings: [] }));
  assert.ok(!STORIES.payday.needs({ ...s, names: Object.fromEntries(Object.entries(s.names).slice(0, 4)) }), 'five with gold, or no payday');
  const { targets } = day({ story });
  assert.deepEqual(targets.filter((t) => t.kind === 'event').map((t) => t.part), ['a', 'b']);
  full(targets);
});

test('nobody sits in church on the day they come with the caravan or are in the story (owner 2026-12-25: day 71)', () => {
  const folk = Array.from({ length: 12 }, (_, id) => id), at0 = { focus: at(), pos: at(), radius: 8, front: 0 };
  const seats = (n) => {
    const state = {
      seed: 'pews', date: '2026-12-25', day: 71, subscriberCount: 3280, weather: 'clear', buildings: [], houses: [], unlockedTiers: [], pendingConstruction: [],
      villagers: folk.map((id) => ({ id, job: 'merchant' })), names: Object.fromEntries(folk.slice(0, n).map((id) => [id, { name: `V${id}`, author: `a${id}`, day: id === 0 ? 71 : 1 }])),
    };
    const none = Object.fromEntries(['added', 'removed', 'events', 'requests', 'buildingsStarted', 'buildingsCompleted', 'housesBuilt', 'housesRebuilt', 'housesRaised', 'housesAbandoned', 'housesRuined', 'housesReoccupied', 'unlocked'].map((k) => [k, []]));
    const cast = [1, 2].map((id) => ({ id, name: `V${id}`, job: 'merchant' }));
    const diff = {
      ...none, date: state.date, day: 71, delta: 0, weather: 'clear', named: [{ id: 0, name: 'V0', job: 'merchant' }], featured: [],
      story: { id: 'rebel', rebel: cast[0], executioner: cast[1], throwers: [], cast }, scenes: { variants: {}, ambient: null, tavern: false, church: 'cathedral', act: 'snore' },
    };
    const plan = makePlan({ state, diff, houses: { shapes: new Map() }, animated: new Map(), buildings: { items: { cathedral: at0 } }, castle: { keep: at(), signPos: at() } });
    return plan.targets.find((t) => t.kind === 'church').worshippers.map((w) => w.id).sort((a, b) => a - b);
  };
  assert.deepEqual(seats(12), [3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(seats(5), [0, 1, 2, 3, 4], 'too few others: the pews are not left empty');
});

test('a level bought is always shown, in the trade\'s first scene too (owner 2026-12-26: the adviser\'s was told and never seen)', () => {
  for (const job of ['adviser', 'tailor', 'cobbler', 'guard']) {
    const { targets } = day({ levels: [{ id: 0, name: 'V0', level: 1, job }] });
    assert.ok(targets.some((t) => t.levelUp?.level === 1), job);
  }
});

test('a moment of the event is found again in the shot that shows it: the winners of the riddle are told after the answer (the critic, 2026-12-29)', async () => {
  const { partU, shotU } = await import('../src/render/scene/split.js');
  for (const tg of [{ part: 'a', split: { a: 0.4, b: 0.36 } }, { part: 'b', split: { a: 0.4, b: 0.36 } }]) for (const u of [0.38, 0.4]) assert.ok(Math.abs(partU(tg, shotU(tg, u)) - u) < 1e-9);
  assert.equal(shotU({}, 0.6), 0.6);
  assert.match(fs.readFileSync(new URL('../src/render/scene/stories/riddle.js', import.meta.url), 'utf8'), /st\.reveal = 0\.6/); // the board has turned at 0.58
});

// owner 2026-12-30, on the long 29 December: "the riddle was asked and answered on the same day". It was asked the day before; nothing said so
test("the riddle's answer says that the riddle was yesterday's: the opening line, the board, the voice", async () => {
  const { recallLines } = await import('../src/render/scene/stories/stageProps.js');
  const { RIDDLES } = await import('../src/sim/riddles.js');
  for (const winners of [[{ id: 1 }, { id: 2 }], [{ id: 1 }], []]) {
    const d = day({ story: { id: 'riddle', step: 'answer', riddle: 'jester', cast: [], winners } }, { named: 12, date: '2026-12-29' });
    assert.match(d.diff.problem.line, /yesterday's riddle/);
    assert.match(buildScript(d.state, d.diff, { shots: d.cues }).sentences.map((s) => s.text).slice(1).join(' '), /yesterday's riddle/);
  }
  for (const r of RIDDLES) {
    const lines = recallLines(r.clue);
    assert.equal(lines[0][0], "Yesterday's riddle:");
    assert.deepEqual(lines.slice(1).map((l) => l[0]), r.clue);
    lines.forEach(([, y, px], i) => assert.ok(y - px / 2 >= 20 && y + px / 2 <= 324 && (!i || y - px / 2 >= lines[i - 1][1] + lines[i - 1][2] / 2), `${r.id} ${i}`));
  }
});
