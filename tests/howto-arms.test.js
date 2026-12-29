// Nobody's hand or forearm goes into their own body in the "how it works" episodes, and no elbow snaps over (owner 2026-12-28).
import test from 'node:test';
import assert from 'node:assert/strict';
import { EPISODES, SPECIALS } from '../src/sim/howto.js';
import { episodeArms } from './helpers/armcheck.js';

for (const { id } of [...EPISODES, ...SPECIALS.filter((e) => !e.town)]) test(`arms: ${id}`, () => {
  // (sleep: the hands lie under the cover)
  const bad = episodeArms(id).filter((f) => (f.kind === 'inside' ? id !== 'sleep' : f.by > 8));
  assert.deepEqual(bad.map((f) => `${f.shot} ${(f.start + f.at).toFixed(1)} s: ${f.text}`), []);
});
