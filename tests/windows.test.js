// Owner's critic 2026-12-29 (29 December, the window behind the jester): the panes of a stone house lay exactly in the plane of the
// wall, grown by `unfight` (kit.js), and the window flickered between glass and stone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHouseVariant } from '../src/render/scene/houseKit.js';

test('the panes stand clear of the wall, in front, behind and at the sides', () => {
  for (const [arch, wall] of [['stone', 'stone'], ['brick', 'brick'], ['cottage', 'plaster']]) for (const seed of [1, 2, 3, 4]) for (const floors of [1, 2]) {
    const { parts } = buildHouseVariant({ arch, W: 7, D: 7, floors, chimney: false, dormer: false, damaged: false, seed });
    for (const layer of ['walls', 'top']) {
      const g = parts.get(`${layer}|glass`), w = parts.get(`${layer}|${wall}`);
      if (!g || !w) continue;
      g.computeBoundingBox(); w.computeBoundingBox();
      const a = g.boundingBox, b = w.boundingBox;
      for (const [side, d] of [['back', a.max.z - b.max.z], ['front', b.min.z - a.min.z], ['right', a.max.x - b.max.x], ['left', b.min.x - a.min.x]]) assert.ok(d > 0.015, `${arch} ${floors} ${layer} ${side}: ${(d * 1000).toFixed(1)} mm`);
    }
  }
});
