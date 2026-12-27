// The framing check (2026-12-27): in a work scene's shot nobody is cut by the picture's edge, and the villager is not a speck.
import test from 'node:test';
import assert from 'node:assert/strict';
import { framing } from './helpers/framing.js';
import { allScenes } from '../src/render/scene/clipcheck.js';

// the stalls are filmed by the market's own camera, over the counter (main.js), not by the one this check knows
const OWN_CAMERA = new Set(['merchant:stall', 'cook:stall']);

test('no work scene cuts a person at the edge of the picture', () => {
  const bad = [];
  for (const key of allScenes()) {
    if (OWN_CAMERA.has(key)) continue;
    const [job, variant = null] = key.split(':'), f = framing(job, variant);
    if (f && (f.hero || f.others || f.tall < 0.14)) bad.push(`${key}: villager out ${f.hero}/${f.of}, others out ${f.others}/${f.of}, height ${f.tall.toFixed(2)}`);
  }
  assert.deepEqual(bad, []);
});
