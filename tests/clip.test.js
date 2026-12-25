// The clip check (owner 2026-11-25: no tool, hand or body through anything in a work scene).
import test from 'node:test';
import assert from 'node:assert/strict';
import { clipCheck, allScenes } from '../src/render/scene/clipcheck.js';
import * as THREE from 'three';
import { checkScene } from './helpers/scene.js';

test("the baker's peel goes into the oven's mouth", async () => {
  const { ws, env } = await checkScene('baker', 'oven');
  assert.deepEqual(clipCheck(ws, { env }), []);
  // at the farthest reach of a stroke the peel's far edge is inside the mouth's opening
  const mouth = ws.room.userData.mouth;
  assert.ok(mouth, 'the bakehouse marks its oven mouth');
  let best = null;
  for (let t = 0; t < 4; t += 0.05) {
    ws.update(t, true);
    ws.group.updateMatrixWorld(true);
    const end = ws.tool.userData.end.getWorldPosition(new THREE.Vector3());
    if (!best || end.x > best.x) best = end; // the room's +x is toward the oven (away = PI/2 in checkScene)
  }
  assert.ok(mouth.containsPoint(best), `peel's end at ${best.toArray()} not in ${mouth.min.toArray()}..${mouth.max.toArray()}`);
});

test('the check passes a clean scene', async () => {
  const { ws, env } = await checkScene('blacksmith');
  assert.deepEqual(clipCheck(ws, { env }), []);
});

test('every scene builds under Node', () => {
  assert.ok(allScenes().length >= 100, `${allScenes().length} scenes`);
});

test('no work scene clips', async () => {
  const bad = [];
  for (const key of allScenes()) {
    const [job, variant = null] = key.split(':');
    const { ws, env } = await checkScene(job, variant);
    const hits = clipCheck(ws, { env });
    if (hits.length) bad.push(`${key}: ${hits.map((h) => `${h.part}@${h.t}`).join(' ')}`);
  }
  assert.deepEqual(bad, []);
});

test('a juggler who stops to greet a guest holds the torches (owner 2026-12-04: they went on turning in the air)', async () => {
  const { workScene, fakeMaterials } = await import('./helpers/scene.js');
  const { buildVisit } = await import('../src/render/scene/visit.js');
  for (const variant of ['square', null]) {
    const ws = workScene('jester', variant);
    assert.equal(ws.juggled.length, 3);
    const visit = buildVisit({ host: ws, hostJob: 'jester', guest: { job: 'baker' }, pair: 'visit', away: 0, M: fakeMaterials(), yFn: () => 0, t0: 0, t1: 6 });
    const at = (t) => { ws.update(t); visit.update(t); };
    at(0.5); // juggling: every ball or torch in the air, in the scene
    assert.ok(ws.juggled.every((b) => b.parent === (b.home ?? ws.group)));
    at(6 * 0.55); // greeting the guest
    assert.ok(ws.juggled.every((b) => b.parent === ws.rig.l.hand), variant);
    at(5.9); // juggling again
    assert.ok(ws.juggled.every((b) => b.parent === (b.home ?? ws.group)));
  }
});

test('walking: the knee folds as the leg swings through, and goes straight when the leg is posed by hand (owner 2026-12-04)', async () => {
  const { fakeMaterials } = await import('./helpers/scene.js');
  const { person, stride } = await import('../src/render/scene/stories/common.js');
  const P = person(fakeMaterials(), '#777777');
  const [L0, L1] = P.legs;
  stride(P, Math.PI, 0.45); // leg 0 swinging forward (cos < 0), leg 1 bearing the weight
  assert.ok(L0.userData.knee.rotation.x > 0.8, 'swinging knee folds');
  assert.ok(L1.userData.knee.rotation.x > 0 && L1.userData.knee.rotation.x < 0.2, 'standing knee soft');
  assert.ok(P.r.elbow.rotation.x < 0 || P.l.elbow.rotation.x < 0, 'an elbow bends');
  // a scene sits the person down by turning the hips only: the knees come straight, the sway goes
  L0.rotation.x = -1.5; L1.rotation.x = -1.5; P.r.g.rotation.x = -0.4;
  P.root.updateMatrixWorld(true);
  assert.equal(L0.userData.knee.rotation.x, 0);
  assert.equal(L1.userData.knee.rotation.x, 0);
  assert.equal(P.r.elbow.rotation.x, 0);
  assert.equal(P.root.rotation.z, 0);
  // walking on: stride() again bends them
  stride(P, Math.PI, 0.45);
  P.root.updateMatrixWorld(true);
  assert.ok(L0.userData.knee.rotation.x > 0.8);
});

test('walking and running with the joints: arms against legs, a run with both feet up, a kneel that holds (owner 2026-12-04)', async () => {
  const { fakeMaterials } = await import('./helpers/scene.js');
  const { person, stride, legPose, strideLength } = await import('../src/render/scene/stories/common.js');
  const P = person(fakeMaterials(), '#777777');
  const W = (o) => o.getWorldPosition(new THREE.Vector3());
  const pose = (ph, amp) => { P.root.position.y = 0; P.body.rotation.set(0, 0, 0); stride(P, ph, amp); P.root.updateMatrixWorld(true); };
  // each arm swings forward with the other side's leg (they went with their own side's: an amble)
  pose(Math.PI / 2, 0.5);
  const sideOf = (o) => Math.sign(W(o).x);
  const ahead = (a, b) => (W(a).z > W(b).z ? a : b);
  const fwdHand = ahead(P.r.hand, P.l.hand), fwdFoot = ahead(P.legs[0].userData.foot, P.legs[1].userData.foot);
  assert.notEqual(sideOf(fwdHand), sideOf(fwdFoot), 'the forward hand and the forward foot are on opposite sides');
  // walking: a foot always on the ground; running: both feet up between steps, the heel kicked up behind
  const lowest = (ph, amp) => { pose(ph, amp); return Math.min(W(P.legs[0].userData.foot).y, W(P.legs[1].userData.foot).y); };
  for (let k = 0; k < 16; k++) assert.ok(lowest((k / 16) * Math.PI * 2, 0.45) < 0.13, 'walking, a foot down');
  assert.ok(lowest(Math.PI / 2, 0.9) > 0.1, 'running, both feet up');
  assert.ok(lowest(0, 0.9) < 0.07, 'running, down on the standing foot');
  pose(Math.PI * 0.75, 0.9);
  assert.ok(P.legs[0].userData.knee.rotation.x > 1.5, 'the heel kicked up behind');
  assert.ok(P.body.rotation.x > 0.15, 'leaning into the run');
  assert.ok(Math.abs(strideLength(0.42) - 0.98) < 0.01);
  // stopping: the lean and the turn of the shoulders go once the legs are posed by hand
  P.legs[0].rotation.x = P.legs[1].rotation.x = 0;
  P.root.updateMatrixWorld(true);
  assert.ok(Math.abs(P.body.rotation.x) < 1e-9 && Math.abs(P.body.rotation.y) < 1e-9, 'the body straight again');
  // stride() adds to the body's own pose, without piling up frame after frame
  P.body.rotation.set(0.3, 0, 0);
  for (let k = 0; k < 5; k++) { stride(P, 0, 0.9); P.root.updateMatrixWorld(true); }
  assert.ok(Math.abs(P.body.rotation.x - 0.52) < 1e-6, 'the scene\'s 0.3 and the run\'s lean, once');
  // down on one knee: the knees stay bent (legPose), and go straight when the hips are next turned by hand
  legPose(P, 0, -1.9, 1.9); legPose(P, 1, 1.05, 0.52);
  P.root.updateMatrixWorld(true);
  assert.equal(P.legs[0].userData.knee.rotation.x, 1.9);
  assert.equal(P.legs[1].userData.knee.rotation.x, 0.52);
  P.legs[0].rotation.x = P.legs[1].rotation.x = 0;
  P.root.updateMatrixWorld(true);
  assert.equal(P.legs[0].userData.knee.rotation.x, 0);
  assert.equal(P.legs[1].userData.knee.rotation.x, 0);
});

test('standing breathes and shifts its weight, turning on the spot steps, a slope bends the higher knee, each villager their own gait (owner 2026-12-04)', async () => {
  const { fakeMaterials } = await import('./helpers/scene.js');
  const { person, castPerson, stride } = await import('../src/render/scene/stories/common.js');
  const { setStrideClock } = await import('../src/render/scene/work.js');
  const M = fakeMaterials();
  try {
    // standing: the knees and the hips' tilt change slowly over time; walking, the clock changes nothing
    const P = person(M, '#777777');
    const knees = [];
    for (let t = 0; t < 14; t += 0.5) { setStrideClock(t); P.root.position.y = 0; stride(P, 0, 0); knees.push(P.legs[0].userData.knee.rotation.x - P.legs[1].userData.knee.rotation.x); }
    assert.ok(Math.max(...knees) > 0.1 && Math.min(...knees) < -0.1, 'the weight goes from foot to foot');
    const walkAt = (t) => { setStrideClock(t); stride(P, 1, 0.45); return P.legs[0].userData.knee.rotation.x; };
    assert.equal(walkAt(3), walkAt(9));
    // turning a quarter turn in half a second: the legs step; standing still they barely move
    const T = person(M, '#777777');
    let most = 0;
    for (let f = 0; f <= 30; f++) {
      setStrideClock(20 + f / 30);
      T.root.rotation.y = Math.min(1, f / 15) * (Math.PI / 2);
      stride(T, 0, 0);
      most = Math.max(most, Math.abs(T.legs[0].rotation.x - T.legs[1].rotation.x));
    }
    assert.ok(most > 0.2, `turning, the legs apart by ${most.toFixed(2)}`);
    // on ground rising toward +x: down to the -x foot, the +x knee bent
    const S = person(M, '#777777');
    setStrideClock(0);
    S.root.updateMatrixWorld(true);
    S.root.position.y = 0;
    stride(S, 0, 0, { ground: (x) => 0.4 * x });
    assert.ok(Math.abs(S.root.position.y + 0.036) < 0.01, `root at ${S.root.position.y}`);
    assert.ok(S.legs[1].userData.knee.rotation.x > S.legs[0].userData.knee.rotation.x + 0.5, 'the uphill knee bends');
    // each named villager their own size and walk, the same every day
    const a = castPerson(M, '#777777', { id: 12, job: 'baker' }), b = castPerson(M, '#777777', { id: 12, job: 'baker' });
    assert.deepEqual(a.gait, b.gait);
    const sizes = Array.from({ length: 40 }, (_, id) => castPerson(M, '#777777', { id, job: 'baker' }).gait.size);
    assert.ok(Math.min(...sizes) >= 0.95 && Math.max(...sizes) <= 1.05 && Math.max(...sizes) - Math.min(...sizes) > 0.05);
    assert.ok(Array.from({ length: 80 }, (_, id) => castPerson(M, '#777777', { id, job: 'baker' }).gait.stoop).some((s) => s > 0.15), 'some old villagers stoop');
  } finally { setStrideClock(0); }
});

test('a guest never stands in the host\'s things (owner 2026-12-23: the baker of day 69 stood in the smith\'s forge)', async () => {
  const { workScene, fakeMaterials } = await import('./helpers/scene.js');
  const { buildVisit } = await import('../src/render/scene/visit.js');
  const THREE = await import('three');
  const ws = workScene('blacksmith', 'quench');
  // the camera on the side from which the usual place falls on the forge, and all round
  for (const away of [0, 1, Math.PI / 2, 2, 3, 4, 5, 6]) {
    const visit = buildVisit({ host: ws, hostJob: 'blacksmith', guest: { job: 'baker', id: 3 }, pair: 'visit', away, M: fakeMaterials(), yFn: () => 0, t0: 0, t1: 3 });
    ws.group.updateMatrixWorld(true);
    ws.props.traverse((o) => {
      if (!o.isMesh) return;
      const b = new THREE.Box3().setFromObject(o);
      if (b.max.y < 0.25 || b.max.x - b.min.x > 3) return;
      const d = Math.hypot(visit.stand.x - THREE.MathUtils.clamp(visit.stand.x, b.min.x, b.max.x), visit.stand.z - THREE.MathUtils.clamp(visit.stand.z, b.min.z, b.max.z));
      assert.ok(d > 0.35, `away ${away}: ${d.toFixed(2)} m from a prop`);
    });
  }
});

test('the guards on the Second Wall never walk through a tower (owner 2026-12-23: the new guard of day 69 came out of the stone)', async () => {
  const { fakeMaterials } = await import('./helpers/scene.js');
  const { buildWallWatch } = await import('../src/render/scene/wallwatch.js');
  const { wallLayout } = await import('../src/sim/wall.js');
  const { world } = await import('../src/sim/world.js');
  const { readFileSync } = await import('node:fs');
  const THREE = await import('three');
  const saved = JSON.parse(readFileSync(new URL('../state/history/2026-12-23.json', import.meta.url), 'utf8')).state;
  const w = world(saved.seed), { towers, gates } = wallLayout(w, saved.wall2.pts);
  const solid = [...towers.map(([x, z]) => [x, z, 4.4]), ...gates.flatMap((g) => [-1, 1].map((k) => [g.x + Math.cos(g.rot) * k * 7, g.z + Math.sin(g.rot) * k * 7, 2.6]))];
  const p = new THREE.Vector3();
  for (let day = 60; day < 100; day++) for (const mode of ['day', 'change']) {
    const st = buildWallWatch({ where: 'wall2', mode, w, state: { ...saved, day }, M: fakeMaterials(), seed: saved.seed, hero: { id: day, job: 'guard', name: 'Test' }, tag: false });
    for (let k = 0; k <= 20; k++) {
      st.update(k / 20 * 3, 0, 3);
      for (const g of st.guards) for (const [x, z, r] of solid) {
        g.getWorldPosition(p);
        assert.ok(Math.hypot(p.x - x, p.z - z) > r + 0.2, `day ${day} ${mode} at ${k / 20}`);
      }
    }
  }
});
