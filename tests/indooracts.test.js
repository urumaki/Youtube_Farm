// What happens in the tavern and in the church (owner 2026-12-24: "cosi se ri escono ruotano tra piu scene").
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TAVERN_ACTS, CHURCH_ACTS, indoorAct, planScenes } from '../src/sim/scenes.js';
import { TAVERN, CHURCH } from '../src/render/scene/indooracts.js';
import { buildTavernInterior } from '../src/render/scene/tavern.js';
import { buildChurchInterior } from '../src/render/scene/church.js';
import { MORE, ACT_END } from '../src/audio/lines.js';
import { fakeMaterials, fakeCanvases } from './helpers/scene.js';

test('each visit another act: none comes back before all the others', () => {
  const s = { seed: 7, day: 10, date: '2027-01-10', names: {}, villagers: [], buildings: [], unlockedTiers: [], sceneLog: {} };
  for (const [place, acts] of [['tavern', TAVERN_ACTS], ['church', CHURCH_ACTS]]) {
    const seen = [];
    for (let i = 0; i < acts.length * 2; i++) {
      s.day += 4;
      const act = indoorAct(s, place), plan = planScenes(s, { featured: [], tavern: place === 'tavern', church: place === 'church' ? 'cathedral' : null });
      assert.equal(plan.act, act);
      seen.push(act);
    }
    assert.deepEqual([...new Set(seen.slice(0, acts.length))].sort(), [...acts].sort());
    assert.deepEqual(seen.slice(acts.length), seen.slice(0, acts.length));
  }
});

test('every act has its scene and its lines', () => {
  for (const [acts, scenes, quiet] of [[TAVERN_ACTS, TAVERN, 'evening'], [CHURCH_ACTS, CHURCH, 'prayer']]) {
    assert.deepEqual(acts.filter((a) => a !== quiet).sort(), Object.keys(scenes).sort());
    for (const a of Object.keys(scenes)) { assert.ok(MORE.act[a]?.length >= 2, a); assert.ok(ACT_END[a][0] > 0.3 && ACT_END[a][0] < 0.8 && ACT_END[a][1].length >= 2, a); }
  }
});

test('the acts play in the tavern, the Chapel and the Cathedral, with many villagers or few', async () => {
  const any = fakeMaterials(), own = Object.fromEntries(['stone', 'stoneDark', 'wood', 'woodDark', 'plaster', 'cloth', 'iron', 'ember', 'clothRed', 'clothIvory', 'gold', 'hay'].map((k) => [k, any[k]])), M = new Proxy(own, { get: (o, k) => o[k] ?? any[k] }); // (the rooms copy M's own materials)
  fakeCanvases();
  const folk = (n) => Array.from({ length: n }, (_, i) => ({ name: `V${i}`, job: ['guard', 'farmer', 'bard', 'baker'][i % 4] }));
  const item = () => ({ group: new THREE.Group(), body: new THREE.Group() });
  const run = (room, act, n) => {
    for (let u = 0; u <= 1; u += 0.05) {
      room.update(10 + 5 * u, true, 10, 15);
      const c = room.cam(u);
      assert.ok([...c.pos.toArray(), ...c.look.toArray()].every(Number.isFinite), `${act}: camera at ${u}`);
      room.group.updateMatrixWorld(true);
      room.group.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), `${act}: ${o.type} at ${u}, ${n} villagers`));
      for (const l of room.labels) assert.ok(l.pos.toArray().every(Number.isFinite), `${act}: tag of ${l.title}`);
    }
    for (const [t, kind] of room.work.hits(10, 15)) assert.ok(t >= 10 && t <= 15 && kind);
  };
  for (const n of [1, 14]) {
    for (const act of Object.keys(TAVERN)) run(buildTavernInterior({ item: item(), M, seed: 7, patrons: folk(n), act }), act, n);
    for (const kind of ['chapel', 'cathedral']) for (const act of Object.keys(CHURCH)) run(buildChurchInterior({ item: item(), kind, M, seed: 7, clergy: [], worshippers: folk(n), act }), `${act} in the ${kind}`, n);
  }
});
