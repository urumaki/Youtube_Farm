// The miles the commenters walk for the Explorers (owner 2026-12-19, src/sim/explore.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ZONES, countMiles, openDirections, exploreCard } from '../src/sim/explore.js';
import { headingFromText } from '../src/sim/requests.js';
import { advance } from '../src/sim/simulate.js';
import { migrate } from '../src/sim/state.js';

const fresh = () => ({ miles: 0, since: 70, votes: {}, found: [] });
const saved = migrate(JSON.parse(fs.readFileSync(new URL('../state/history/2026-12-18.json', import.meta.url))).state);
const step = (date, authors, { blocked } = {}) => advance(saved, {
  subscribers: saved.subscriberCount, date, source: 'test', blocked,
  commenters: authors.map((author, i) => ({ author, name: author, at: `${date}T00:00:${String(i).padStart(2, '0')}Z`, wants: [] })),
});

test('a person is one mile, an Explorer three, however many comments', () => {
  const s = { day: 80, date: '2027-01-05', explore: fresh() };
  countMiles(s, [{ author: 'a' }, { author: 'a' }, { author: 'b', explorer: true }]);
  assert.equal(s.explore.miles, 4);
});
test('the direction: only with the mark, the last one counts', () => {
  for (const [t, d] of [['!north', 'north'], ['go ! West please', 'west'], ['!North !south', 'south'], ["Let's go north!", null], ['!northern', null], ['north', null]])
    assert.equal(headingFromText(t), d, t);
  const s = { day: 80, date: '2027-01-05', explore: fresh() };
  countMiles(s, [{ author: 'a', heading: 'north' }, { author: 'a', heading: 'east' }, { author: 'b' }]);
  assert.deepEqual(s.explore.votes, { a: 'east' });
});
test('a direction with no zone left takes no vote; all found: no miles, no card', () => {
  const north = ZONES.filter((z) => z.dir === 'north').map((z) => ({ id: z.id, day: 70 }));
  assert.deepEqual(openDirections(north), ['east', 'south', 'west']);
  const s = { day: 80, date: '2027-01-05', explore: { ...fresh(), found: north } };
  countMiles(s, [{ author: 'a', heading: 'north' }]);
  assert.deepEqual(s.explore.votes, {});
  s.explore.found = ZONES.map((z) => ({ id: z.id, day: 70 })); s.explore.miles = 0;
  countMiles(s, [{ author: 'a' }]);
  assert.equal(s.explore.miles, 0);
  assert.equal(exploreCard(s), null);
});
test('through advance: nothing before 2027-01-02; a blocked author walks nothing', () => {
  assert.equal(step('2027-01-01', ['a', 'b']).diff.explore, null);
  assert.deepEqual(step('2027-01-02', ['a', 'b', 'bad'], { blocked: { authors: ['bad'] } }).diff.explore, { miles: 2, price: 100 });
});
