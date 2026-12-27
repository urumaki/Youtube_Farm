// The villagers' rig at work (owner 2026-11-25): elbows, knees with the feet planted, breathing, strokes that vary, pauses.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { rig } from '../src/render/scene/work.js';
import { fakeMaterials, workScene } from './helpers/scene.js';

const wp = (o) => { o.updateWorldMatrix(true, false); return o.getWorldPosition(new THREE.Vector3()); };

test('rest pose matches the old rig', () => {
  const P = rig(fakeMaterials(), '#7a6a55');
  P.root.updateMatrixWorld(true);
  for (const [s, x] of [[P.r, 0.3], [P.l, -0.3]]) {
    const h = wp(s.hand);
    assert.ok(h.distanceTo(new THREE.Vector3(x, 0.62 + 0.8 - 0.66, 0)) < 1e-6, `hand at ${h.toArray()}`);
  }
  assert.equal(P.legs2.length, 2);
  for (const L of P.legs2) {
    const f = wp(L.foot);
    assert.ok(f.distanceTo(new THREE.Vector3(L.x, 0.06, 0)) < 1e-6, `ankle at ${f.toArray()}`);
  }
});

test("a raised arm stays joined to the body, round at the shoulder (owner 2026-12-19)", () => {
  const P = rig(fakeMaterials(), '#7a6a55');
  const spread = (mesh, near) => { // the part of a mesh within 10 cm of the arm's joint, as a box in the body's frame
    const box = new THREE.Box3(), v = new THREE.Vector3(), at = mesh.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) if (v.fromBufferAttribute(at, i).distanceTo(near) < 0.1) box.expandByPoint(v);
    return box;
  };
  const torso = P.body.children.find((m) => m.isMesh);
  for (const [arm, s] of [[P.r, 1], [P.l, -1]]) {
    const joint = spread(torso, new THREE.Vector3(s * 0.3, 0.8, 0));
    assert.ok(Math.max(s * joint.min.x, s * joint.max.x) >= 0.3, 'the torso reaches the joint');
    const top = spread(arm.g.children.find((m) => m.isMesh), new THREE.Vector3());
    assert.ok(top.max.y > 0.07, `the sleeve is round over the joint: ${top.max.y}`);
  }
});

test('feet stay planted', () => {
  for (const [job, v] of [['baker', 'oven'], ['blacksmith', null], ['farmer', null]]) {
    const ws = workScene(job, v);
    let first = null;
    for (let t = 0; t <= 12; t += 0.05) {
      ws.update(t);
      ws.group.updateMatrixWorld(true);
      const feet = ws.rig.legs2.map((L) => wp(L.foot));
      first ??= feet.map((f) => f.clone());
      feet.forEach((f, i) => {
        assert.ok(f.distanceTo(first[i]) < 0.005, `${job}: foot ${i} slid to ${f.toArray()} at t=${t.toFixed(2)}`);
        assert.ok(Math.abs(f.y - 0.06) < 0.01, `${job}: ankle at y ${f.y} at t=${t.toFixed(2)}`);
      });
    }
  }
});

test('no sound or blow in a pause', () => {
  const ws = workScene('blacksmith');
  const hits = ws.strikeTimes(0, 30);
  assert.ok(hits.length > 10);
  for (const t of hits) assert.equal(ws.clock(t).restS, -1, `a blow at ${t} in a pause`);
  let paused = false;
  for (let t = 0; t < 30; t += 0.05) if (ws.clock(t).restS >= 0) paused = true;
  assert.ok(paused, 'no pause in 30 s');
});

test('pause shows no particles', () => {
  const ws = workScene('blacksmith');
  const hits = ws.strikeTimes(0, 30);
  let at = null;
  for (let t = 0; t < 30 && at === null; t += 0.01) {
    const c = ws.clock(t);
    const last = hits.filter((h) => h <= t).at(-1);
    if (c.restS >= 0.5 && last !== undefined && t - last > 1) at = t;
  }
  assert.ok(at !== null, 'no pause long enough after a blow');
  ws.update(at);
  const pts = ws.group.children.find((o) => o.isPoints);
  const arr = pts.geometry.attributes.position.array;
  for (let i = 0; i < arr.length; i += 3) assert.ok(arr[i] >= 1e4, `a particle in the air during the pause at ${at}`);
});

test('strokes vary', () => {
  const ws = workScene('blacksmith');
  const hits = ws.strikeTimes(0, 30);
  const gaps = new Set();
  for (let i = 1; i < hits.length; i++) {
    const g = hits[i] - hits[i - 1];
    if (g < 1.3) gaps.add(g.toFixed(2)); // a pause is over 1.4 s
  }
  assert.ok(gaps.size >= 3, `gaps ${[...gaps]}`);
});

test('a farmer on the fields has no soil patch', () => {
  const soil = (ws) => { let n = 0; ws.props.traverse((m) => { if (m.name === 'soil') n++; }); return n; };
  assert.equal(soil(workScene('farmer', null, { onField: true })), 0);
  assert.ok(soil(workScene('farmer', null)) > 0);
});

test('blows land on the work', () => {
  // (the woodcutter, the stonemason and the farmer with the hoe are acts since 2026-12-27: acts.js places their tools by hand)
  // the elbow is straight again at the blow: the tool's face is where the props were calibrated (owner 2026-11-25)
  for (const [job, v] of [['blacksmith', null], ['miner', null]]) {
    const ws = workScene(job, v);
    const tip = ws.tool.userData.tip;
    for (const t of ws.strikeTimes(0, 12)) {
      ws.update(t);
      ws.group.updateMatrixWorld(true);
      const d = ws.group.worldToLocal(tip.getWorldPosition(new THREE.Vector3())).distanceTo(ws.impact);
      assert.ok(d < 0.12, `${job}:${v} blow at ${t.toFixed(2)} lands ${d.toFixed(2)} m off`);
    }
  }
});

test('the everyday shot in the fields lays no soil patch on the field (owner 2026-11-25)', async () => {
  const { buildFields } = await import('../src/render/scene/ambient.js');
  const { world } = await import('../src/sim/world.js');
  const { fakeMaterials } = await import('./helpers/scene.js');
  const st = buildFields({ w: world(7), M: fakeMaterials(), seed: 7, hero: null });
  let patches = 0;
  st.group.traverse((m) => { if (m.name === 'soil') patches++; });
  assert.equal(patches, 0);
});
