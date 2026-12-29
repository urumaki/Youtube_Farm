// What the review of the whole branch found (2026-12-30), before the longer Short goes to the main branch.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { moodEnd } from '../src/pipeline.js';
import { glowShare } from '../src/render/scene/longPlan.js';
import { peopleOfDay } from '../src/sim/dayPeople.js';
import { olderSkip, writtenOrder } from '../src/sim/simulate.js';
import { CSS, tagLook } from '../src/render/scene/overlay.js';

test('the music of the night lasts as long as the night: the whole raid, not its first arrow', () => {
  const raid = [['raid_arrow', 0, 2.1, true], ['raid_fight', 2.1, 20, true], ['raid_fire', 20, 33.6, true], [7, 33.6, 38]].map(([id, t0, t1, whole]) => ({ id, t0, t1, ...(whole ? { whole } : {}) }));
  assert.equal(moodEnd(raid), 33.6);
  assert.equal(moodEnd([{ id: 'ambush_wait', t1: 6 }, { id: 3, t1: 11 }]), 6);
  assert.equal(moodEnd([{ id: 3, t1: 11 }]), null);
});

test('the glow is lower on every long day, in the dark only: by day the scenes keep theirs', () => {
  assert.equal(glowShare({ long: true }, 'villager', 0), 1);
  assert.ok(Math.abs(glowShare({ long: true }, 'ambient', 1) - 0.3) < 1e-9);
  assert.equal(glowShare({}, 'villager', 1), 1);
  assert.equal(glowShare({ long: true }, 'event', 1), 1);
});

test('who bought a sign or a level has a shot already: not an older villager to fill the day', () => {
  const skip = olderSkip({ scenes: [{ id: 1, with: { id: 2 } }], group: [{ id: 3 }], wait: [4] }, { signs: [{ id: 5 }], levels: [{ id: 6 }] });
  assert.deepEqual([...skip].sort(), [1, 2, 3, 4, 5, 6]);
});

test('promoted or renamed on a time-lapse day: seen the day after', () => {
  const names = { 1: { name: 'A', day: 1, job: 'judge', promotedDay: 90 }, 2: { name: 'B', day: 1, job: 'guard', renamedDay: 90 }, 3: { name: 'C', day: 1, job: 'guard', renamedDay: 89 } };
  const state = { day: 91, subscriberCount: 10, names, villagers: Object.fromEntries([1, 2, 3].map((id) => [id, { id, job: names[id].job }])) };
  assert.deepEqual(peopleOfDay(state, { day: 91 }).map((p) => p.id), [1, 2]);
});

test('the order of the comments is kept, not the second they were written (PRIVACY.md: the day only)', () => {
  const at = writtenOrder(74, 12);
  assert.ok(!/T|:|Z/.test(at) && writtenOrder(74, 2) < at && at < writtenOrder(75, 0) && at < '~' && at > '');
  const src = fs.readFileSync(new URL('../src/sim/simulate.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /at: c\.at|wants, c\.at\)/);
});

test('only the tags of the group are cut to their place: in the others an accent or the tail of a Q stands out of the line', () => {
  for (const rule of CSS.split('}').filter((r) => /overflow:hidden/.test(r) && /\.tag\b/.test(r))) assert.match(rule, /\.tag\.fit/);
  assert.equal(tagLook('tag near', true), 'tag near fit');
  assert.equal(tagLook('tag', false), 'tag');
});
