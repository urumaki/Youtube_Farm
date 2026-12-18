// A day in the life (owner 2026-12-19): the errors seen in the short of that day stay out.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { Builder, boxGeo } from '../src/render/scene/kit.js';
import { BUILD } from '../src/render/scene/buildings.js';
import { buildDayInLife, DAY_SHOTS } from '../src/render/scene/stories/dayinlife.js';
import { world, heightAt } from '../src/sim/world.js';
import { fakeMaterials } from './helpers/scene.js';

const M = fakeMaterials();
const { seed } = JSON.parse(fs.readFileSync(new URL('../state/kingdom.json', import.meta.url)));
const w = world(seed), lot = w.lots.university;
// the University alone, on its paving (as buildBuildings sets it: its other buildings' painted textures need a browser)
const b0 = new Builder();
BUILD.university(b0, lot, { flags: [] }, {});
const root = new THREE.Group().add(b0.build(M));
const base = Math.max(...[[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([u, v]) => heightAt(w, lot.x + u * lot.hw, lot.z + v * lot.hd))) + 0.08;
root.matrix.makeTranslation(lot.x, base, lot.z);
root.matrixAutoUpdate = false;
const toWorld = (p) => new THREE.Vector3(...p).applyMatrix4(root.matrix);
const buildings = { items: { university: { group: root, toWorld } } };
const yFn = (x, z) => heightAt(w, x, z) + 0.03;
const shot = (id) => buildDayInLife({ story: { id: 'dayinlife', job: 'scholar', shot: id, hero: { id: 1, name: 'Alda' }, others: [] }, M, buildings, yFn, seed });

test('an exact part keeps its size, any other is grown', () => {
  const width = (exact) => {
    const b = new Builder();
    b.exact = exact;
    b.add('iron', boxGeo(0.012, 1, 0.012));
    const box = new THREE.Box3().setFromObject(b.build(M));
    return box.max.x - box.min.x;
  };
  assert.ok(Math.abs(width(true) - 0.012) < 1e-6);
  assert.ok(width(false) > 0.012 + 1e-3);
});

test("a villager's day: within a shot the camera never jumps and never flips", () => {
  const cam = new THREE.PerspectiveCamera();
  for (const [id, t0, t1] of DAY_SHOTS.scholar) {
    const s = shot(id);
    let pos = null, q = null;
    for (let f = Math.round(t0 * 30); f < Math.round(t1 * 30); f++) {
      const t = f / 30;
      s.update(t, t0, t1);
      const c = s.cam((t - t0) / (t1 - t0));
      cam.up.copy(c.up || new THREE.Vector3(0, 1, 0));
      cam.position.copy(c.pos);
      cam.lookAt(c.look);
      if (pos) {
        assert.ok(THREE.MathUtils.radToDeg(q.angleTo(cam.quaternion)) < 12, `${id} ${t.toFixed(2)} s: turns ${THREE.MathUtils.radToDeg(q.angleTo(cam.quaternion)).toFixed(0)} degrees in a frame`);
        if (id === 'gate') assert.ok(Math.abs(c.pos.y - pos.y) < 0.12, `${id} ${t.toFixed(2)} s: up ${(c.pos.y - pos.y).toFixed(2)} m in a frame`);
      }
      pos = c.pos.clone(); q = cam.quaternion.clone();
    }
    s.update(t1, t0, t1); // the shot is over: the gatehouse whole again
  }
});

test("the University's closed door is cut away only while its doors open", () => {
  const s = shot('gate'), door = [];
  buildings.items.university.group.traverse((m) => { if (m.isMesh) door.push(m); });
  const cut = () => door.filter((m) => m.material.clippingPlanes?.length).length;
  s.update(9, 8.3, 12.5);
  assert.ok(cut() > 0);
  const p = buildings.items.university.toWorld([29.75, 3, 0]), wall = buildings.items.university.toWorld([29.5, 3, 4]);
  const gone = (v) => door.find((m) => m.material.clippingPlanes?.length).material.clippingPlanes.every((pl) => pl.distanceToPoint(v) < 0);
  assert.ok(gone(p) && !gone(wall));
  s.update(13, 8.3, 12.5);
  assert.equal(cut(), 0);
});
