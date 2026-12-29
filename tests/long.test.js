// The longer daily Short (owner 2026-12-29): its switch and the estimated length of a day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LONG, LONG_FROM, longOn, daySeconds, groupSeconds } from '../src/sim/long.js';

const scene = (i, part) => ({ id: i, job: 'farmer', ...(part ? { part } : {}) });
const day = (over = {}) => ({
  buildingsStarted: [], buildingsCompleted: [], housesRaised: [], housesAbandoned: [], housesRuined: [],
  named: [{ id: 1 }], added: [{ id: 1 }], featured: [scene(1), scene(2), scene(3), scene(4, 'quiet')], ...over,
});

test('the switch: off until the date, forced by LONG', () => {
  assert.equal(longOn('2026-12-29', undefined), false);
  assert.equal(longOn(LONG_FROM, undefined), true);
  assert.equal(longOn('2026-01-01', '1'), true);
  assert.equal(longOn('2999-01-01', '0'), false);
});

test('a calm day lasts between 25 and 40 seconds', () => {
  const s = daySeconds({}, day());
  assert.ok(s >= 25 && s <= 40, String(s));
});

test('each scene more adds the length of a person', () => {
  const more = day();
  more.featured.push(scene(5));
  assert.equal(daySeconds({}, more) - daySeconds({}, day()), 5);
});

test('the group of nine adds between 6 and 10 seconds', () => {
  const d = daySeconds({}, day({ group: [1, 2, 3, 4, 5, 6, 7, 8, 9] })) - daySeconds({}, day());
  assert.ok(d >= 6 && d <= 10, String(d));
  assert.equal(groupSeconds(LONG.groupMax), 10);
});

test('a whole-video event counts 30 in place of the opening shot', () => {
  const d = daySeconds({}, day({ story: { id: 'raid', step: 'attack' } })) - daySeconds({}, day());
  assert.equal(d, 30 - 5);
});

test('two or three people do not need the time of a crowd', () => {
  assert.deepEqual([2, 3, 4].map(groupSeconds), [4, 4.5, 6]);
});
