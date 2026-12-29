// The critic, 29 and 5 December made again (2026-12-29): the sacks that fell from the merchant's cart kept bobbing off the grass, with
// the heap still swaying on the cart.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { fakeCanvases, workScene } from './helpers/scene.js';

fakeCanvases();

test('the fallen sacks lie still', () => {
  const ws = workScene('merchant', 'cart', { t0: 0, t1: 5 }), at = new Map(), moved = [];
  for (let t = 0; t <= 5; t += 1 / 30) {
    ws.update(t); ws.group.updateMatrixWorld(true);
    ws.group.traverse((o) => {
      const p = o.geometry?.parameters;
      if (!o.isMesh || o.geometry.type !== 'SphereGeometry' || p?.radius !== 0.2) return;
      const w = o.getWorldPosition(new THREE.Vector3()), old = at.get(o);
      if (t > 4.6 && w.y < 0.45 && old && w.distanceTo(old) > 0.004) moved.push(`${t.toFixed(2)}: ${(w.distanceTo(old) * 1000).toFixed(0)} mm`);
      at.set(o, w);
    });
  }
  assert.ok(at.size >= 8);
  assert.deepEqual(moved.slice(0, 5), []);
});
