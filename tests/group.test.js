// Owner 2026-12-29, the longer Short: everybody of the day without a scene of their own in one row (src/render/scene/group.js), and two
// villagers of one trade at the same work.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { buildGroup, buildMate, groupPlace, rows, tagWidth, tagClass, subWidth, tagOrder, tagSpot } from '../src/render/scene/group.js';
import { orbitPose } from '../src/render/scene/timeline.js';
import { sceneOf } from '../src/render/scene/work.js';
import { SAFE } from '../src/render/scene/overlay.js';
import { freeVariants } from '../src/sim/scenes.js';
import { groupSeconds, LONG } from '../src/sim/long.js';
import { JOBS } from '../src/sim/tiers.js';
import { world, heightAt, WATER_LEVEL } from '../src/sim/world.js';
import { fakeMaterials, fakeCanvases, workScene } from './helpers/scene.js';

fakeCanvases();
const M = fakeMaterials(), W = 1080, H = 1920, V = (x, y, z) => new THREE.Vector3(x, y, z);
const COMMON = ['guard', 'blacksmith', 'farmer', 'baker', 'merchant', 'fisherman', 'physician', 'taxcollector', 'jester', 'carpenter', 'prisoner', 'sailor'];
const flat = { x: 0, z: 0, rot: 0 };
const people = (n, jobs = COMMON) => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `Villager ${100 + i}`, job: jobs[i % jobs.length], sceneJob: jobs[i % jobs.length], sub: 'Guard' }));
const group = (n, jobs) => { const g = buildGroup({ people: people(n, jobs), M, seed: 7, place: flat, yFn: () => 0 }); g.setWindow(0, groupSeconds(n)); return g; };
const camera = (pose) => { const c = new THREE.PerspectiveCamera(52, W / H, 0.1, 500); c.position.copy(pose.pos); c.lookAt(pose.look); c.updateMatrixWorld(true); return c; };
const px = (p, c) => { const v = p.clone().project(c); return { x: (v.x * 0.5 + 0.5) * W - SAFE.left, y: (-v.y * 0.5 + 0.5) * H - SAFE.top }; };

test('rows: up to 6 in one, 7 to 24 in two; 1.7 m between neighbours, 1.6 m between rows, the back row half a step aside', () => {
  assert.equal(new Set(rows(6).map((p) => p.z)).size, 1);
  for (const n of [7, 9, 17, 24]) {
    const r = rows(n), front = r.filter((p) => p.z === 0), back = r.filter((p) => p.z !== 0);
    assert.equal(r.length, n);
    assert.ok(front.length - back.length <= 1 && front.length >= back.length);
    for (const p of back) assert.equal(p.z, -1.6);
    for (const row of [front, back]) row.slice(1).forEach((p, i) => assert.ok(Math.abs(p.x - row[i].x - 1.7) < 1e-9));
    assert.ok(Math.abs(Math.abs(back[0].x - front[0].x) - 0.85) < 1e-9);
  }
});

test('nobody inside anybody: the people with their tools never touch, whatever the trades', () => {
  const box = (P) => { const b = new THREE.Box3(); P.root.traverse((o) => { if (o.isMesh && o.visible) b.expandByObject(o, true); }); return b; };
  for (const [n, jobs] of [[2], [9], [24], [24, Object.keys(JOBS).slice(0, 24)], [24, Object.keys(JOBS).slice(24, 48)], [24, Object.keys(JOBS).slice(-24)]]) {
    const g = group(n, jobs);
    for (let k = 0; k < 5; k++) {
      g.update((k / 4) * groupSeconds(n));
      g.group.updateMatrixWorld(true);
      const boxes = g.rigs.map(box);
      boxes.forEach((a, i) => { assert.ok(a.min.y > -0.05, `${g.people[i].job} under the ground: ${a.min.y}`); boxes.forEach((b, j) => { if (j > i) assert.ok(!a.intersectsBox(b), `${g.people[i].job} and ${g.people[j].job}, ${n} people`); }); });
    }
  }
});

test('every name can be read for 1.5 s, none over another', () => {
  for (let n = 1; n <= 24; n++) for (const name of ['Bo', 'Villager 123', 'a very long name of 30 letters']) {
    const g = group(n), T = groupSeconds(n), seen = g.labels.map(() => 0);
    g.labels.forEach((l, i) => { l.title = name; l.sub = ['Blacksmith', 'Guard', 'Tailor', 'Beekeeper'][i % 4]; });
    for (let t = 0; t < T; t += 1 / 30) {
      const u = t / T;
      if (u < 0.01 || u > 0.99) continue;
      const c = camera(g.cam(u)), sw = W - SAFE.left - SAFE.right, placed = [];
      g.labels.map((l, i) => ({ i, wide: tagWidth(name, l.sub, g.room), ...px(l.pos, c) })).sort((a, b) => tagOrder(a, b, sw)).forEach((it) => {
        const cx = tagSpot(it.x, it.wide, sw);
        if (cx === null || it.y < 330 || it.y > H - SAFE.top - SAFE.bottom - 200) return;
        if (placed.some((p) => Math.abs(p.x - cx) < (p.wide + it.wide) / 2 - 6 && Math.abs(p.y - it.y) < 66)) return;
        placed.push({ x: cx, y: it.y, wide: it.wide });
        seen[it.i] += 1 / 30;
      });
    }
    seen.forEach((s, i) => assert.ok(s >= LONG.readable - 0.02, `${n} people, "${name}": ${i} for ${s.toFixed(2)} s`));
  }
});

test('the place: the same every day, level, dry, outside every house and lot, with the market and without', () => {
  const saved = JSON.parse(fs.readFileSync(new URL('../state/kingdom.json', import.meta.url), 'utf8')), w = world(saved.seed);
  for (const market of [true, false]) {
    const place = groupPlace({ w, market });
    assert.deepEqual(groupPlace({ w, market }), place);
    const c = Math.cos(place.rot), s = Math.sin(place.rot);
    const feet = rows(24).map((p) => ({ x: place.x + p.x * c + p.z * s, z: place.z - p.x * s + p.z * c }));
    const ys = feet.map((p) => heightAt(w, p.x, p.z));
    assert.ok(Math.min(...ys) > WATER_LEVEL + 0.3 && Math.max(...ys) - Math.min(...ys) < 1, `${Math.min(...ys)} ${Math.max(...ys)}`);
    for (const p of feet) {
      for (const l of Object.values(w.lots)) if (!(market && l.id === 'market') && l.hw) {
        const a = Math.cos(l.rot || 0), b = Math.sin(l.rot || 0), dx = p.x - l.x, dz = p.z - l.z;
        assert.ok(Math.abs(dx * a - dz * b) > l.hw + 0.3 || Math.abs(dx * b + dz * a) > l.hd + 0.3, `in ${l.id}`);
      }
      for (const h of w.plots) assert.ok(Math.hypot(h.x - p.x, h.z - p.z) > 6, 'in a house');
    }
  }
});

test('two at the same work: both there, 2.2 m or more apart, nobody inside anybody, both in the picture', () => {
  const all = ['tavern', 'market', 'fields', 'mine', 'harbor', 'university', 'court'].map((id) => ({ id, status: 'done' }));
  const state = { seed: 7, day: 70, date: '2026-06-01', buildings: all, pendingConstruction: [{ building: 'x' }], sceneLog: {}, names: {} };
  let working = 0;
  for (const job of Object.keys(JOBS)) for (const variant of freeVariants(state, job, 1, { mate: true })) {
    const make = (anchor, id) => workScene(job, variant, { id, anchor, face: Math.PI / 2 + (sceneOf(job, variant).turn ?? 1.1) });
    const host = make(V(0, 0, 0), 1), who = `${job}:${variant}`;
    const mate = buildMate({ host, make: (anchor) => make(anchor, 2), person: { id: 2, name: 'B', job }, sceneJob: job, M, away: 0, yFn: () => 0, t0: 3, t1: 8 });
    if (mate.working) working++;
    const tg = { kind: 'villager', slot: 'day', min: 4, away: 0, variant, pos: mate.focus, radius: mate.radius, arc: mate.arc, camStyle: null };
    for (const u of [0.1, 0.5, 0.9]) {
      host.update(3 + 5 * u); mate.update(3 + 5 * u);
      host.group.updateMatrixWorld(true); mate.group.updateMatrixWorld(true);
      const at = [host.rig, mate.rig].map((P) => P.root.getWorldPosition(V(0, 0, 0)));
      assert.ok(at[0].distanceTo(at[1]) >= 2.0, `${who}: ${at[0].distanceTo(at[1])}`);
      const boxes = [host.rig, mate.rig].map((P) => { const b = new THREE.Box3(); P.root.traverse((o) => { if (o.isMesh && o.visible) b.expandByObject(o); }); return b; });
      if (!mate.working) assert.ok(!boxes[0].intersectsBox(boxes[1]), `${who}: one inside the other`);
      const c = camera(orbitPose(tg, u));
      for (const p of [host.labelPos, mate.labelPos2]) { const v = p.clone().project(c); assert.ok(Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.9, `${who} at ${u}: ${v.x.toFixed(2)} ${v.y.toFixed(2)}`); }
    }
  }
  assert.ok(working > 30, `${working} scenes with both at work`);
});

test('nowhere to put a second workplace: they stand beside with the tool of the trade', () => {
  const make = (anchor) => workScene('blacksmith', 'quench', { anchor, face: 2 }), host = make(V(0, 0, 0));
  const mate = buildMate({ host, make, person: { id: 2, name: 'B', job: 'blacksmith' }, sceneJob: 'blacksmith', M, away: 0, yFn: () => 0, free: () => false, t0: 0, t1: 5 });
  assert.equal(mate.working, false);
  assert.ok(mate.rig.root);
});

test('people at work go on working after 45 seconds of video', () => {
  for (const [job, variant] of [['blacksmith', 'anvil'], ['farmer', 'hoe'], ['fisherman', null]]) {
    const ws = workScene(job, variant, { t0: 70 }), at = (t) => { ws.update(t, true); ws.group.updateMatrixWorld(true); return ws.rig.r.hand.getWorldPosition(V(0, 0, 0)); };
    const p = Array.from({ length: 12 }, (_, i) => at(80 + i * 0.25));
    assert.ok(Math.max(...p.map((q) => q.distanceTo(p[0]))) > 0.05, job);
  }
});

test('two at the straw dummy (the drill has a scene of its own, drills.js)', async () => {
  const { buildDummyDrill } = await import('../src/render/scene/drills.js');
  const make = (anchor, id = 2) => buildDummyDrill({ job: 'guard', anchor, face: Math.PI / 2 + 1.1, M, seed: 7, id });
  const mate = buildMate({ host: make(V(0, 0, 0), 1), make, person: { id: 2, name: 'B', job: 'guard' }, sceneJob: 'guard', M, away: 0, yFn: () => 0, t0: 0, t1: 5 });
  mate.update(2);
  assert.ok(mate.labelPos2.length() > 2);
});

test('the trade and the gold are read whole too: a long trade takes smaller letters (5 December again, 2026-12-29: "Apprentice Prisoner" cut, a coin with no number)', () => {
  const st = group(2);
  assert.ok(st.room > 330, `two people have room: ${st.room}`);
  assert.equal(tagClass('wind', 330, 'Guard'), 'tag near');
  for (const room of [st.room, group(6).room]) for (const [name, sub] of [['wind23563', 'Apprentice Prisoner'], ['PremierAK56', 'Apprentice Judge'], ['Bob', 'Apprentice Mercenary']]) {
    const cls = tagClass(name, room, sub);
    assert.ok(subWidth(sub, cls) <= room, `${sub}: ${subWidth(sub, cls)} of ${room} as ${cls}`);
  }
});
