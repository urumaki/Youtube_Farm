// 21 December made again as a longer Short (2026-12-29): two carpenters at work, the camera further back for both, and in its turn
// it went into the house next door: two seconds of a wall from inside.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { clearView, orbitPose } from '../src/render/scene/timeline.js';

const shot = (more = {}) => ({ kind: 'villager', slot: 'day', t0: 5, t1: 9.5, min: 4.5, away: 0, pos: new THREE.Vector3(0, 1, 0), radius: 8, arc: [0.4, -0.4, 1.5], camStyle: null, ...more });
const path = (tg) => Array.from({ length: 21 }, (_, i) => orbitPose(tg, i / 20).pos);
const inside = (x0, x1, z0, z1) => (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;

test('nothing in the way: the turn stays as it is', () => {
  const tg = shot();
  assert.deepEqual(clearView(tg, () => false), { arc: tg.arc, radius: 8 });
});

test('a house where the turn ends: the camera turns in the open part, never into the house, nor with the house in between', () => {
  for (const [side, block] of [['z-', inside(3, 12, -9, -0.9)], ['z+', inside(3, 12, 0.9, 9)]]) {
    const tg = shot(), view = clearView(tg, block), out = { ...tg, ...view };
    for (const p of path(out)) for (let k = 0; k <= 10; k++) assert.ok(!block(p.clone().lerp(tg.pos, (k / 10) * (1 - 2.2 / 8))), `${side} ${view.arc}`);
    assert.equal(view.radius, 8, 'not nearer: both people need the room');
    assert.ok(Math.abs(view.arc[1] - view.arc[0]) > 0.2, `it still turns: ${view.arc}`);
    assert.equal(view.arc[2], 1.5);
    assert.ok(view.arc[0] > view.arc[1], 'the same way round');
  }
});

test('walled in at that distance: nearer; no way at all: as it was', () => {
  const far = (p) => Math.hypot(p.x, p.z) > 5.6, near = clearView(shot(), far);
  assert.ok(near.radius < 8 && near.radius * 0.84 <= 5.6, String(near.radius));
  assert.deepEqual(clearView(shot(), () => true), { arc: [0.4, -0.4, 1.5], radius: 8 });
});
