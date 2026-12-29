// What the critic of the finished "how it works" videos found again and again, looked for in every episode before a render (owner 2026-12-24;
// the list: docs/howto-scenes.md, the checks: tests/helpers/howtocheck.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EPISODES, SPECIALS } from '../src/sim/howto.js';
import { howtoFindings } from './helpers/howtocheck.js';

for (const { id } of [...EPISODES, ...SPECIALS.filter((e) => !e.town)]) test(`${id}: labels can be read, nobody stands in another, the tools are in the hands`, () => {
  const f = howtoFindings(id, { moves: false, fps: 10 });
  assert.deepEqual([...f.labels, ...f.people, ...f.hands].map((x) => `${x.at}s ${x.key}`), []);
});
