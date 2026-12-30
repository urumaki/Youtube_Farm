// Owner 2026-12-29, the longer Short: a line over every shot (src/audio/longScript.js), on the saved days planned again and on every story.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { makePlan } from '../src/render/scene/timeline.js';
import { cueOf } from '../src/render/scene/longPlan.js';
import { longScript, estimate } from '../src/audio/longScript.js';
import { workLines, FIND_YOURSELF, FIND_YOURSELF_QUIET, GROUP_FEW, GROUP_LINES, LEAD_ON, LEFT_LINES, PROMISE } from '../src/audio/lines.js';
import { buildScript, spokenLength } from '../src/audio/narration.js';
import { replanDay } from '../src/sim/replan.js';
import { storyFor, stepKey } from '../src/sim/stories.js';
import { LONG } from '../src/sim/long.js';

const at = () => new THREE.Vector3();
/** A map that has every id (makePlan only asks for the places it films). */
class Any extends Map { constructor(make) { super([[-1, make()]]); this.make = make; } get() { return this.make(); } has() { return true; } }
const any = (make) => new Any(make);
const items = new Proxy({}, { get: () => ({ focus: at(), lot: { rot: 0, hw: 5, hd: 5 }, toWorld: at }), has: () => true });
const shape = () => ({ x: 0, z: 0, rot: 0, side: 1, W: 8, D: 8, H: 6, matrix: new THREE.Matrix4(), chimneyTop: at(), top: 6, base: 0 });
/** The cues of a day as the page gives them, without building anything. */
const cuesOf = (state, diff) => makePlan({ state, diff, houses: { shapes: any(shape) }, animated: any(shape), buildings: { items }, castle: { keep: at(), signPos: at(), training: null } }).targets.map(cueOf);
const DAYS = fs.readdirSync(new URL('../state/history/', import.meta.url)).map((f) => f.slice(0, 10)).sort().slice(1);
const cache = new Map();
/** A saved day made again as a long one (the time-lapse days, every 30th, stay as they are: no diff.long). */
const saved = (date) => { if (!cache.has(date)) { const { state, diff } = replanDay(date, { long: true }); const cues = cuesOf(state, diff); cache.set(date, { state, diff, cues, script: longScript(state, diff, cues) }); } return cache.get(date); };
const first = (l) => l.text.split(/\s+/)[0].toLowerCase();

function check({ state, diff, cues, script }, who) {
  const { lines } = script, own = cues.some((c) => c.whole), said = lines.map((l) => l.text);
  const silent = cues.map((c, i) => [c, i]).filter(([c, i]) => !c.whole && !lines.some((l) => l.shot === i));
  assert.deepEqual(silent.map(([c, i]) => `${i} ${c.kind} ${c.id}`), [], `${who}: shots with no voice`);
  for (const l of lines) assert.ok(l.shot >= 0 && l.shot < cues.length + 2 && l.text && !/undefined|NaN|\[object|\{[Nn]\}/.test(l.text), `${who}: ${JSON.stringify(l)}`);
  if (!own) assert.equal(new Set(said).size, said.length, `${who}: said twice`);
  const names = Object.values(state.names || {}).map((n) => n.name).filter((n) => n && /^[A-Z][a-z]{3,}\d|_|\d{2}/.test(n));
  for (const n of names) assert.ok(!said.some((t) => t.includes(n)), `${who}: the name ${n} is said`);
  assert.equal(lines.at(-1).role, 'cta');
  assert.equal(lines.at(-1).shot, cues.length + 1);
  assert.ok(lines.some((l) => l.shot === cues.length), `${who}: nothing over the wide shot`);
  lines.forEach((l, i) => { if (/exclamation mark (join|vote|answer)/i.test(l.text)) assert.ok(l.shot <= 1, `${who}: "${l.text}" in shot ${l.shot}`); assert.ok(!i || l.shot >= lines[i - 1].shot); });
  return estimate(cues, lines).seconds;
}

test('the saved days: every shot has a line, no line twice, no name said, between 55 and 90 seconds', { concurrency: true }, () => {
  const out = [], bad = [];
  for (const date of DAYS) {
    const day = saved(date); let s;
    if (!day.diff.long) continue;
    try { s = check(day, date); } catch (e) { bad.push(e.message.replace(/\s+/g, ' ')); continue; }
    if (s > LONG.max || s < 55) out.push(`${date}: ${s.toFixed(1)} s, ${day.cues.map((c) => c.id ?? c.kind).join(' ')}`);
  }
  assert.deepEqual(bad, []);
  assert.deepEqual(out, []);
});

test('the people: the count first, no two in a row that begin alike', () => {
  let counted = 0;
  for (const date of DAYS) {
    const { diff, cues, script } = saved(date), people = !diff.long ? [] : cues.map((c, i) => [c, i]).filter(([c]) => c.slot === 'day' || c.slot === 'fill');
    if (!people.length) continue;
    const named = new Set((diff.named || []).map((n) => n.id)), gone = new Set(diff.story?.id === 'crusade' && diff.story.step === 'quest' ? diff.story.cast.map((c) => c?.id) : []), n = new Set((diff.requests || []).filter((q) => !named.has(q.id) && !gone.has(q.id)).map((q) => q.id)).size;
    const count = script.lines.find((l) => l.role === 'count');
    const askers = new Set((diff.requests || []).map((q) => q.id).filter((id) => !named.has(id))), of = (c) => [c.id, (diff.featured || []).find((f) => f.id === c.id)?.with?.id];
    assert.equal(count.shot, (people.find(([c]) => of(c).some((id) => askers.has(id))) ?? people[0])[1], `${date}: over the first who asked`);
    if (!n) assert.ok(FIND_YOURSELF_QUIET.includes(count.text), date);
    else if (n > 1) { counted++; assert.match(count.text.toLowerCase(), new RegExp(`\\b(${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'][n] ?? n})\\b`), `${date}: ${count.text}`); }
    const got = new Set((diff.requests || []).filter((q) => q.granted).map((q) => q.id));
    if ((diff.requests || []).some((q) => !got.has(q.id) && !named.has(q.id))) assert.doesNotMatch(count.text, /got to work|start a new job/, `${date}: somebody still waits for the trade`);
    const lines = people.map(([, i]) => script.lines.find((l) => l.shot === i && l.role === 'person'));
    lines.slice(1).forEach((l, i) => { if (l && lines[i] && people[i + 1][1] === people[i][1] + 1) assert.notEqual(first(l), first(lines[i]), `${date}: "${lines[i].text}" "${l.text}"`); });
  }
  assert.ok(counted > 8);
  assert.ok(FIND_YOURSELF.length >= 6 && FIND_YOURSELF_QUIET.length === 4 && GROUP_LINES.length >= 6 && LEFT_LINES.length === 3);
});

const base = saved(DAYS.at(-1));
const NEXT = Object.keys(PROMISE);
/** The last saved day with another event. */
function withStory(story) {
  const diff = { ...base.diff, story, problem: null, scenes: { ...base.diff.scenes, opening: 'story' } }, cues = cuesOf(base.state, diff);
  return { state: base.state, diff, cues, script: longScript(base.state, diff, cues) };
}

test('find out tomorrow: said over the wide shot only, before the call to action', () => {
  for (const key of NEXT) {
    const [id, step] = key.split(':'), second = step.endsWith('2');
    const day = withStory({ ...storyFor(base.state, `${id}:${step.replace(/2$/, '')}`), nth: second ? 1 : 0 });
    assert.equal(`${id}:${stepKey(day.diff.story)}`, key);
    const { lines } = day.script, wide = day.cues.length;
    assert.deepEqual(lines.filter((l) => /find out tomorrow/i.test(l.text)).map((l) => [l.shot, l.text]), [[wide, PROMISE[key]]], key);
    check(day, key);
  }
});

test('whole-video events keep their lines at their moments', () => {
  for (const id of ['raid:attack', 'raid:rescue', 'dayinlife', 'eclipse', 'guild', 'joust:results']) {
    const day = withStory({ ...storyFor(base.state, id), nth: 0 });
    if (!day.cues.some((c) => c.whole)) continue;
    const lines = day.script.lines.filter((l) => day.cues[l.shot]?.whole);
    assert.ok(lines.length >= 3, `${id}: ${lines.length} lines`);
    for (const l of lines) assert.ok(l.offset >= 0 && l.offset < day.cues[l.shot].table[1] - day.cues[l.shot].table[0], `${id}: ${JSON.stringify(l)}`);
    check(day, id);
  }
});

test('people who left and have no shot of their own get a line over the whole town, not over a scene that has nothing to do with it', () => {
  const diff = { ...base.diff, delta: -2, removed: [{ id: 1, job: 'farmer' }], housesAbandoned: [] }, cues = cuesOf(base.state, diff), { lines } = longScript(base.state, diff, cues);
  assert.ok(lines.some((l) => LEFT_LINES.includes(l.text) && l.shot === cues.length));
});

test("an apprentice's line says when the trade comes", () => {
  let seen = 0;
  for (const date of DAYS.slice(-14)) {
    const { state, diff, cues, script } = saved(date);
    cues.forEach((c, i) => {
      const f = (diff.featured || []).find((x) => x.id === c.id);
      if (!['day', 'fill'].includes(c.slot) || f?.job !== 'apprentice' || !state.names[c.id]?.wants) return;
      seen++;
      assert.ok(script.lines.every((l) => l.shot !== i || spokenLength(l.text) <= 6.5));
      assert.ok(script.lines.some((l) => l.shot === i && l.role === 'person' && /\d,\d{3}/.test(l.text)), `${date}: ${script.lines.filter((l) => l.shot === i).map((l) => l.text)}`);
    });
  }
  assert.ok(seen > 1, `${seen} apprentices`);
});

test('the line that opens the people does not come back within 6 days', () => {
  const { state, diff, cues } = base, said = [];
  for (let day = 80; day < 92; day++) said.push(longScript(state, { ...diff, day }, cues).lines.find((l) => l.role === 'count').text);
  assert.ok(said.length === 12 && said.every((x, i) => !said.slice(Math.max(0, i - (FIND_YOURSELF.length - 1)), i).includes(x)));
});

test('the goal is said once, over the wide shot; two rows are not called one row', () => {
  for (const date of DAYS) {
    const { diff, cues, script } = saved(date);
    if (!diff.long) continue;
    if (diff.next) for (const l of script.lines) if (l.shot < cues.length) assert.ok(!(l.text.includes(diff.next.goal) && l.text.includes(diff.next.remaining.toLocaleString('en-US'))), `${date}: ${l.text}`);
    cues.forEach((c, i) => { if (c.kind === 'group' && c.count > 6) assert.ok(!script.lines.some((l) => l.shot === i && /\brow\b/.test(l.text)), `${date}: ${c.count} in one row`); });
  }
});

test('no silence over 1.5 s in a shot, except in the events, which keep their own', () => {
  const out = [];
  for (const date of DAYS) {
    const { diff, cues, script } = saved(date);
    if (!diff.long) continue;
    const { shots, at } = estimate(cues, script.lines);
    cues.forEach((c, i) => {
      if (c.whole || (c.kind === 'event' && !/^sign_/.test(c.id))) return;
      let end = shots[i].t0, worst = 0;
      script.lines.forEach((l, k) => { if (l.shot === i) { worst = Math.max(worst, at[k] - end); end = at[k] + spokenLength(l.text); } });
      worst = Math.max(worst, shots[i].t1 - end + LONG.lead); // (the next line begins 0.2 s into its shot)
      if (worst > 1.55) out.push(`${date} ${c.slot ?? c.kind} ${c.job ?? c.id} ${c.variant ?? ''} ${worst.toFixed(1)} s: ${script.lines.filter((l) => l.shot === i).map((l) => l.text).join(' | ')}`);
    });
  }
  assert.deepEqual(out, []);
});

test('a group of two or three is not spoken of as a crowd; nobody is "the rest" with scenes still to come', () => {
  const { state, diff, cues } = base, g = cues.findIndex((c) => c.kind === 'group');
  assert.ok(g >= 0);
  const few = longScript(state, diff, cues.map((c, i) => (i === g ? { ...c, count: 2 } : c))).lines.filter((l) => l.shot === g);
  assert.ok(few.length && few.every((l) => GROUP_FEW.includes(l.text)), few.map((l) => l.text).join(' | '));
  const night = { ...cues.find((c) => c.slot === 'day'), id: -5, job: 'guard', variant: 'night' };
  for (let day = 80; day < 90; day++) {
    const { lines } = longScript(state, { ...diff, day }, [...cues.slice(0, g + 1), night, ...cues.slice(g + 1)]);
    assert.ok(!lines.some((l) => l.shot === g && /rest of/.test(l.text)));
  }
});

test('not every scene is told the same way: of those who chose a trade or arrived, about half begin with what they do (the critic, 29 December: a list)', () => {
  let wish = 0, doing = 0;
  for (const date of DAYS) {
    const { diff, cues, script } = saved(date);
    if (!diff.long) continue;
    const ids = new Set([...(diff.requests || []).filter((q) => q.granted), ...(diff.named || [])].map((q) => q.id));
    const kinds = cues.flatMap((c, i) => (c.slot === 'day' && ids.has(c.id) ? [script.lines.find((l) => l.shot === i && l.role === 'person')?.about] : []));
    kinds.forEach((k) => { if (k === 'wish') wish++; else doing++; });
    for (let i = 2; i < kinds.length; i++) assert.ok(!(kinds[i] === 'wish' && kinds[i - 1] === 'wish' && kinds[i - 2] === 'wish'), `${date}: ${kinds}`);
  }
  assert.ok(doing > 0.3 * (wish + doing) && wish > 0.3 * (wish + doing), `${wish} ${doing}`);
});

test('a line tied to a moment of the act is not said at another; a building just begun is no "drawing once"', () => {
  for (const date of DAYS) {
    const { diff, cues, script } = saved(date);
    for (const l of script.lines) assert.doesNotMatch(l.text, /^No\. No\./, date);
    cues.forEach((c, i) => { if (c.kind === 'building' && !(diff.buildingsCompleted || []).includes(c.id)) for (const l of script.lines.filter((x) => x.shot === i)) assert.doesNotMatch(l.text, /drawing once|came to look/, date); });
  }
});

test('a third line over a person or a small group never makes the shot longer than 5.6 s (5 December, the critic: four fillers over two people who wave)', () => {
  for (const date of DAYS) {
    const { cues, script } = saved(date), { shots } = estimate(cues, script.lines);
    cues.forEach((c, i) => { if (['day', 'fill'].includes(c.slot) || (c.kind === 'group' && c.count <= 3)) { const n = script.lines.filter((l) => l.shot === i && !['count', 'hook'].includes(l.role)).length; assert.ok(n <= 2 || shots[i].t1 - shots[i].t0 <= 5.6, `${date} ${c.id ?? c.kind}: ${n} lines, ${(shots[i].t1 - shots[i].t0).toFixed(1)} s`); } });
  }
});

test('a whole-video event is not silent after its hook, nor before the people: the day, and a line that leads on', () => {
  let led = 0;
  for (const date of DAYS) {
    const { diff, cues, script } = saved(date), last = cues.findLastIndex((c) => c.whole);
    if (last < 0 || !diff.long) continue;
    const e = estimate(cues, script.lines), tail = (s) => { const i = script.lines.findLastIndex((l) => l.shot === s); return e.shots[s].t1 - e.at[i] - spokenLength(script.lines[i].text); };
    assert.ok(tail(last) <= 1.8, `${date}: ${tail(last).toFixed(2)} s after the event`);
    if (script.lines.some((l) => l.shot === last && LEAD_ON.includes(l.text))) led++;
    if (script.lines.filter((l) => l.shot === 0).length === 1) assert.ok(tail(0) <= 2.2, `${date}: ${tail(0).toFixed(2)} s after the hook`);
  }
  assert.ok(led > 0);
});

test("the 30 s Short has 3.6 s for a guard's new level: the short line says too that it is a promotion (owner 2026-12-30)", () => {
  for (const date of ['2026-12-22', '2026-12-29']) { // a guard bought a level
    const { state, diff } = replanDay(date, { long: false });
    const { targets } = makePlan({ state, diff, houses: { shapes: any(shape) }, animated: any(shape), buildings: { items }, castle: { keep: at(), signPos: at(), training: null } });
    const said = buildScript(state, diff, { shots: targets.map((t) => ({ ...cueOf(t), t0: t.t0, t1: t.t1 })) }).sentences.filter((s) => s.role === 'level').map((s) => s.text);
    assert.equal(said.length, 1, date);
    assert.match(said[0], /rises in rank|^Promoted to /, date);
  }
});

test('every scene of a trade has at least six lines, so three of its shots say nothing twice (owner 2026-12-30)', async () => {
  const { VARIANTS } = await import('../src/sim/scenes.js'), { JOBS } = await import('../src/sim/tiers.js');
  const few = [], long = [];
  for (const job of Object.keys(JOBS)) for (const v of VARIANTS[job] ?? [null]) {
    const lines = workLines(job, v);
    if (new Set(lines).size < 6 || new Set(lines).size !== lines.length) few.push(`${job}:${v} ${lines.length}`);
    for (const l of lines) if (spokenLength(l) > 2.2 || /\d|undefined/.test(l)) long.push(`${job}:${v} ${l}`);
  }
  assert.deepEqual(few, []);
  assert.deepEqual(long, []);
});

test('a scene that comes back says something else, twice in a row (owner 2026-12-30: the jester said the same two lines on two days)', () => {
  const cue = { kind: 'villager', slot: 'day', id: 1, job: 'jester', variant: 'kids', min: 3 }, pool = workLines('jester', 'kids');
  const at = (n, day) => longScript({ names: {}, villagers: [], sceneCount: { 'jester:kids': n } }, { day, delta: 1, featured: [{ id: 1, job: 'jester', name: 'V', part: 'day' }], group: [], named: [], requests: [], complaints: [], removed: [] }, [cue])
    .lines.map((l) => l.text).filter((l) => pool.includes(l));
  for (const day of [75, 80, 91]) for (const start of [3, 76]) {
    const said = [at(start, day), at(start + 1, day + 3), at(start + 2, day + 7)];
    assert.ok(said.every((l) => l.length >= 1), JSON.stringify(said));
    assert.equal(new Set(said.flat()).size, said.flat().length, JSON.stringify(said));
  }
});
