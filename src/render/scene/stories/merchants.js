// A merchant caravan from far away comes up the south-east road toward the market: colourful wagons,
// merchants in turbans walking alongside. A story over three quiet days (src/sim/stories.js): they arrive
// (this scene), dance with the villagers round a fire at night (camp.js), then leave down the same road
// (step 'leave', this scene going the other way) while named villagers wave goodbye from the verge.
// 2026-12-24 (the critic: backs that walk away, walkers before the wagon): arriving, a tall silk streams over the head of the column and
// oranges are thrown to the villagers who run beside it; leaving, a villager has fallen asleep on the last wagon's tail, wakes, and runs home.
import * as THREE from 'three';
import { polyline } from '../../../sim/world.js';
import { rand01 } from '../../../sim/prng.js';
import { wagon } from '../caravan.js';
import { JOBS } from '../../../sim/tiers.js';
import { person, stride, castTag, castPerson, ease, clamp01, legPose } from './common.js';
import { bareBack } from './fight.js';
import { reach } from './masterpiece.js';
import { softCloud } from './soft.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a));
const JOLT = 0.3, JUMP = 0.5, LAND = 0.6, RUN = 0.7; // leaving: shares of the shot
const SPEED = 1.5;
const COVERS = ['#b8323a', '#2f5aa0', '#d9a41b', '#3f8a5a'];
const ROBES = ['#7b2f86', '#1f6f8b', '#b5562b', '#2f7a4f', '#a8326e'];
const TURBANS = ['#f1e6c8', '#e3b23c', '#c8414b', '#3b5fa8'];


/** A merchant in a long robe and a turban (i picks the colours). */
export function merchant(M, i) {
  const P = person(M, ROBES[i % ROBES.length]);
  const tb = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 8).scale(1, 0.75, 1).translate(0, 1.22, 0), M.people.clone());
  tb.material.color.set(TURBANS[i % TURBANS.length]);
  tb.castShadow = true;
  P.body.add(tb);
  return P;
}
export { COVERS };

export function buildMerchants({ story, w, M, seed, yFn }) {
  const road = w.roads.find((r) => r.id === 'southeast') || w.roads[0];
  const pl = polyline(road.pts);
  const group = new THREE.Group();
  group.visible = false;
  const nW = story.wagons || 2;
  const wagons = Array.from({ length: nW }, (_, k) => { const wg = wagon(M, seed + 7, k, COVERS[k % COVERS.length]); group.add(wg.g); return wg; });
  // two merchants lead, one walks beside each wagon
  const walkers = Array.from({ length: 2 + nW }, (_, i) => {
    const P = merchant(M, i);
    group.add(P.root);
    return P;
  });
  // arriving, the column comes toward s = 0 (the town); leaving, it goes back out the other way
  const leave = story.step === 'leave', back = leave ? -1 : 1;
  const s0 = Math.min(pl.total - 30, 75) - (leave ? 22 : 0);
  const P = new THREE.Vector3();
  const place = (obj, s, lateral) => {
    const [x, z, ang] = pl.at(Math.max(0, Math.min(pl.total, s)));
    P.set(x - Math.sin(ang) * lateral, 0, z + Math.cos(ang) * lateral);
    P.y = yFn(P.x, P.z);
    if (obj) { obj.position.copy(P); obj.rotation.y = -ang - Math.PI / 2 + (leave ? Math.PI : 0); }
    return ang;
  };
  const headS = (t, t0) => s0 - back * (t - t0 + 1) * SPEED;
  const title = `Merchants from ${story.from}`;
  const sub = leave ? 'Farewell!' : `Selling ${story.goods}`;
  const labels = [{ pos: new THREE.Vector3(), title, sub }];
  // leaving: named villagers on the verge wave goodbye as the wagons go by
  const sleeper = leave ? (() => { const c = story.cast?.[0] || null, W = bareBack(castPerson(M, c ? JOBS[c.job]?.color || '#3f8a9a' : '#3f8a9a', c)); for (const g of W.r.hand.children) if (g.isGroup) g.visible = false; group.add(W.root); const tag = c ? castTag(c) : null; if (tag) labels.push(tag); return { W, tag }; })() : null;
  // the blanket over his knees while he sleeps on the tail (his long robe does not sit); it stays on the wagon when he jumps
  const quilt = leave ? (() => { const g = new THREE.Group(), geo = new THREE.BoxGeometry(0.74, 0.62, 0.66, 12, 10, 12), a = geo.attributes.position, c = new Float32Array(a.count * 3), k = new THREE.Color(); for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), top = clamp01((y + 0.31) / 0.62); a.setXYZ(i, x * (1 - 0.14 * top) + 0.02 * Math.sin(z * 14) * (1 - top), y - 0.07 * Math.max(0, Math.abs(x) - 0.2) * 4 * top - 0.05 * clamp01((z - 0.15) * 5) * top, z * (1 - 0.06 * top) + 0.03 * Math.sin(x * 17) * (1 - top)); k.set((Math.floor((x + 5) / 0.12) + Math.floor((y + z + 5) / 0.12)) % 2 ? '#c9853a' : '#8e3b2c'); c.set([k.r, k.g, k.b], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.castShadow = true; g.add(m); group.add(g); return g; })() : null;
  const dust = softCloud(group, 18, '#b9a482', 0.55), lamp = new THREE.PointLight('#ffe0b4', leave ? 24 : 12, 16, 1.2); group.add(lamp);
  // arriving: the silk on its pole, the oranges, the people who run along
  const runners = leave ? [] : ['#d9822b', '#6f9a3a', '#b8456b', '#c9a13a'].map((col, i) => { const W = person(M, col); group.add(W.root); return { W, side: i % 2 ? 1 : -1, d: [-0.75, 1.5, 2.2, 3.4][i], ph: i * 0.41 }; });
  const silk = leave ? null : (() => { const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.9, 8).translate(0, 1.0, 0), M.woodDark); pole.castShadow = true; g.add(pole); const cloth = ['#e0382e', '#f2b52c', '#2f86c8'].map((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.34, 22, 1).translate(0.95, 0, 0), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.55 })); m.position.y = 1.75 - i * 0.36; m.castShadow = true; g.add(m); return m; }); group.add(g); return { g, cloth }; })();
  const oranges = leave ? [] : Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), new THREE.MeshStandardMaterial({ color: '#ff8a1c', roughness: 0.6, emissive: '#7a3000', emissiveIntensity: 0.4 })); m.castShadow = true; group.add(m); return m; });
  const wavers = (leave ? (story.cast || []).slice(1) : []).map((c, i) => {
    const W = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c);
    group.add(W.root);
    const side = i % 2 ? 1 : -1;
    const ang = place(W.root, s0 - back * SPEED + back * (8 + (nW - 1) * 8.5 + 1.2 - i * 1.7), side * 2.3);
    W.root.rotation.y = -ang - Math.PI / 2 - side * Math.PI / 2; // facing the road
    const tag = castTag(c);
    tag.pos.copy(P).setY(P.y + 2.2);
    labels.push(tag);
    return W;
  });
  let T0 = 0, T1 = 1;
  const p = V(0, 0, 0), q = V(0, 0, 0);
  /** Leaving: he sleeps on the tail, the wheel hits a stone, he looks round, hands to his head, and jumps. */
  function nap(t, u, T) {
    const { W, tag } = sleeper, wg = wagons[nW - 1].g, awake = ease(span(u, JOLT, JOLT + 0.04)), hop = Math.exp(-((((u - JOLT) * T - 0.08) / 0.09) ** 2)), fly = span(u, JUMP, LAND), s = (u - LAND) * T, run = Math.max(0, (u - RUN) * T), stand = ease(span(u, RUN - 0.04, RUN)), horror = span(u, JOLT + 0.06, JOLT + 0.1);
    wg.position.y += 0.13 * hop; wg.rotation.z = 0.05 * hop; wg.updateMatrixWorld(true); const ry = wg.rotation.y + Math.PI;
    p.set(0.1, 0.8 + 0.35 * hop, -1.9); wg.localToWorld(p);
    { const left = ease(span(u, JUMP, JUMP + 0.05)); quilt.position.copy(V(0, lerp(0.36, 0.13, left), 0.32 - 0.2 * left).applyAxisAngle(V(0, 1, 0), ry)).add(p); quilt.rotation.y = ry; quilt.scale.set(1, lerp(1, 0.25, left), 1); }
    if (fly <= 0) { W.root.position.copy(p); W.root.rotation.y = ry + 0.5 * awake * Math.sin(t * 7) * (1 - horror); for (const j of [0, 1]) legPose(W, j, 0, 0); W.body.rotation.set(lerp(0.16 + 0.1 * Math.sin(t * 2.2), 0.1, awake), 0, lerp(-0.13 + 0.05 * Math.sin(t * 1.7), 0, awake)); if (horror > 0) { reach(W, 'r', V(0.2, 1.82, 0.16)); reach(W, 'l', V(-0.2, 1.82, 0.16)); } else { reach(W, 'r', V(0.14, 1.0, 0.32)); reach(W, 'l', V(-0.14, 0.95, 0.34)); } nap.from = null; }
    else {
      // (where he leaves the wagon, whatever the frame asked for)
      const sj = headS(T0 + JUMP * T, T0) + back * (9.6 + (nW - 1) * 8.5), roll = span(u, LAND - 0.02, RUN - 0.04); place(null, sj + back * (0.2 + 0.7 * fly + 0.7 * ease(roll) + 1.75 * Math.min(run, 1.5)), -0.38 + 0.3 * Math.min(1, run)); W.root.position.copy(P); W.root.position.y += (1 - fly) * 0.72 + 0.75 * Math.sin(Math.PI * fly) * 0.9 - 0.42 * (fly >= 1 ? 1 - stand : fly); W.root.rotation.y = ry;
      if (run > 0) { stride(W, run * 11, 0.85, { arms: false }); W.root.position.y += 0.05 + 0.09 * Math.abs(Math.sin(run * 11)); W.body.rotation.set(0.22, 0, 0.1 * Math.sin(run * 11)); reach(W, 'r', V(0.45, 1.85 + 0.12 * Math.sin(t * 17), 0.2)); reach(W, 'l', V(-0.45, 1.85 - 0.12 * Math.sin(t * 17), 0.2)); }
      else { const sit = (fly >= 1 ? 1 : fly) * (1 - stand); legPose(W, 0, -1.45 * sit, 0.3); legPose(W, 1, -1.3 * sit, 0.45); W.body.rotation.set(-0.3 * sit, 0, 0); reach(W, 'r', V(0.6, 1.5, 0.05)); reach(W, 'l', V(-0.6, 1.5, 0.05)); }
      for (let i = 0; i < 18; i++) { const k = clamp01(s / 0.8), a = i * 2.4; place(null, sj + back * 0.95, -0.38); q.copy(P).add(V(Math.cos(a) * (0.25 + 0.7 * k), 0.12 + 0.3 * k, Math.sin(a) * (0.25 + 0.7 * k))); dust.put(i, q, 0.12 + 0.32 * k, s > 0 && k < 1 ? 1 - k : 0); }
    }
    dust.end(); lamp.position.copy(W.root.position).add(V(0, 2.6, 0)); place(null, headS(T0 + u * T, T0) + back * (12 + (nW - 1) * 8.5), 1.6); lamp.position.lerp(P.add(V(0, 2.6, 0)), 0.5); if (tag) tag.pos.copy(W.root.position).setY(W.root.position.y + 2.3);
  }
  /** Arriving: the silk over the first, the second throws oranges; those who run along jump for them. */
  function welcome(t, sHead, walked, near) {
    const A = walkers[0], B = walkers[1]; A.root.updateWorldMatrix(true, true);
    p.set(0.3, 1.35, 0.3); A.root.localToWorld(p); silk.g.position.copy(p); silk.g.rotation.set(0, A.root.rotation.y + Math.PI / 2, 0.05 * Math.sin(t * 5)); reach(A, 'r', V(0.3, 1.5, 0.3)); reach(A, 'l', V(0.18, 1.05, 0.34));
    silk.cloth.forEach((m, i) => { const g = m.geometry.attributes.position; for (let j = 0; j < g.count; j++) { const x = g.getX(j); g.setZ(j, 0.16 * x * Math.sin(x * 4 - t * 9 + i * 0.7)); } g.needsUpdate = true; m.geometry.computeVertexNormals(); });
    runners.forEach(({ W, side, d, ph }) => { const c = (t * 0.8 + ph) % 1, up = c > 0.55 && c < 0.95 ? Math.sin(((c - 0.55) / 0.4) * Math.PI) : 0; place(W.root, sHead + (near ? back * (4.1 + 0.95 * d) : d) + 0.25 * Math.sin(t * 1.3 + ph * 9), near ? -1.5 : side * (1.45 + 0.22 * d)); W.root.rotation.y -= (near ? -1 : side) * 0.7; stride(W, walked * 3.4 + ph * 7, 0.6, { arms: false }); W.root.position.y += 0.34 * up; const h = 1.35 + 0.6 * Math.max(up, c > 0.35 && c < 0.95 ? 0.8 : 0); reach(W, 'r', V(0.24, h, 0.28)); reach(W, 'l', V(-0.24, h, 0.28)); });
    if (near) { place(B.root, sHead + back * 6.4, 1.25); stride(B, walked * 2.4, 0.45); B.root.rotation.y += 0.5; } const beat = near ? 0.95 : 0.62, n = Math.floor(t / beat), f = t / beat - n; B.root.updateWorldMatrix(true, true); reach(B, 'r', V(0.42, lerp(1.0, 1.9, Math.max(0, 1 - Math.abs(f - 0.15) * 4)), 0.25)); reach(B, 'l', V(-0.25, 1.05, 0.35));
    oranges.forEach((m, i) => { const r = runners[(n - i % 3 + 8) % 4], k = clamp01((f + (i % 3)) / 1.6); m.visible = i < (near ? 1 : 2) && k < 1; m.scale.setScalar(1.35); if (!m.visible) return; p.set(0.42, 1.85, 0.25); B.root.localToWorld(p); q.set(0, 1.95, 0.3); r.W.root.localToWorld(q); m.position.copy(p).lerp(q, k); m.position.y += 1.1 * 4 * k * (1 - k) * 0.6; });
    lamp.position.copy(B.root.position).add(V(0, 2.8, 0)); dust.end();
  }
  return {
    group,
    labels, quietTown: true, // (a passer-by crossed before the camera)
    banner: leave ? 'The merchants move on' : 'Merchants pass through!',
    setWindow(t0, t1) { T0 = t0; T1 = t1; },
    cam(u) {
      // on the road ahead of the column, looking back along it at the wagons; never beside it, where the houses stand now
      // (the critic, 2026-12-24: the camera was inside a wall)
      const s = headS(T0 + u * (T1 - T0), T0);
      // (leaving: from behind, their backs and the open road before them, the wagon's tail in front)
if (leave) { // behind the last wagon, going with it until he jumps; then the camera stays in the road and he runs at it
        const tail = headS(T0 + Math.min(u, JUMP) * (T1 - T0), T0) + back * (9.8 + (nW - 1) * 8.5), k = ease(span(u, JUMP, 1)); place(null, tail + back * (4.5 + 3.6 * k), 1.15 - 1.0 * k); const pos = P.clone().add(V(0, 2.25 - 0.35 * k, 0)); place(null, tail - back * (0.3 + 1.0 * k), -0.1 - 0.35 * k); return { pos, look: P.clone().add(V(0, 1.45 - 0.25 * k, 0)), fov: 50 };
      }
      if (u >= 0.5) { // then before the ox: the wagon comes on, those who run along it jump for the oranges
        // (the camera stands still at the roadside and the ox and the wagon go by, seen from three quarters: going with them they seemed not to move)
        const sm = headS(T0 + 0.5 * (T1 - T0), T0); place(null, sm - back * 3.6, 2.5); const at = P.clone().add(V(0, 2.2, 0)); place(null, s + back * 4.9, 0.1); return { pos: at, look: P.clone().add(V(0, 1.25, 0)), fov: 54 };
      }
      place(null, s - back * (4.9 - 0.7 * u), 2.5 - 0.7 * u);
      const pos = P.clone().add(V(0, 1.75, 0));
      place(null, s + 2.2 * back, -0.35);
      return { pos, look: P.clone().add(V(0, 1.5, 0)), fov: 52 };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.5 && t <= t1 + 0.5;
      if (!group.visible) return;
      const sHead = headS(t, t0);
      const walked = (t - t0 + 1) * SPEED;
      walkers.forEach((W, i) => {
        const lead = i < 2;
        const s = sHead + back * (lead ? rand01(seed, 'mer', i) * 0.6 : 4.5 + (i - 2) * 8.5);
        place(W.root, s, lead ? (i ? 0.7 : -0.7) : leave ? 1.6 : -1.75); // (arriving: on the far side, not before the camera)
        stride(W, walked * 2.4 + i, 0.45);
      });
      if (leave) { const W = walkers[walkers.length - 1], k = Math.max(0, Math.sin((t - t0) * 0.9 + 0.4)); W.root.rotation.y += Math.PI * 0.8 * ease(k); W.r.g.rotation.set(-2.6 * k + 0.35 * k * Math.sin(t * 9), 0, -0.35 * k); } // the last one turns round and waves
      wagons.forEach((wg, k) => {
        place(wg.g, sHead + back * (8 + k * 8.5), 0);
        wg.wheels.forEach((wh) => { wh.rotation.x = -(walked / 0.6); });
        wg.legs.forEach((l, j) => { l.rotation.x = 0.35 * Math.sin(t * 5 + (j % 2 ? Math.PI : 0) + (j > 1 ? Math.PI : 0)); });
      });
      const u = clamp01((t - t0) / (t1 - t0)), T = t1 - t0;
      if (leave) nap(t, u, T); else { welcome(t, sHead, walked, u >= 0.5); walkers[0].root.visible = silk.g.visible = u < 0.5; } // (the two in front are behind the second camera)
      labels[0].pos.copy(walkers[0].root.position).add(new THREE.Vector3(0, 2.5, 0));
      wavers.forEach((W, i) => {
        W.r.g.rotation.set(-2.7 + 0.35 * Math.sin(t * 8 + i), 0, -0.3);
        W.l.g.rotation.set(-0.2, 0, 0.1);
        W.legs[0].rotation.x = W.legs[1].rotation.x = 0;
      });
    },
  };
}
