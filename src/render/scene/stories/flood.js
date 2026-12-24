// The river floods after the rain: villagers carry sandbags from a cart and stack a wall along the bank
// by the houses, named villagers leading, while the water creeps up. Nobody gets hurt and the wall holds.
// The next quiet day (step 'recede') the water goes down behind the finished wall and they cheer on it.
import * as THREE from 'three';
import { RIVER_HALF_WIDTH, WATER_LEVEL } from '../../../sim/world.js';
import { JOBS } from '../../../sim/tiers.js';
import { rand01 } from '../../../sim/prng.js';
import { wagon } from '../caravan.js';
import { toolGeo } from '../work.js';
import { reach } from './masterpiece.js';
import { person, stride, legPose, ease, castTag, clamp01, castPerson } from './common.js';

const HELPERS = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a'];
const ROWS = 3, PER_ROW = 9, BAG_W = 0.62;
const LOOP = 3.2; // seconds for one trip: cart to wall and back
const RISE = 0.45; // how far the river comes up during the scene

export function buildFlood({ story, w, state, M, houses, yFn, seed, water }) {
  // the stretch of bank closest to an occupied house
  let best = null;
  for (const h of state.houses) {
    if (h.status !== 'occupied') continue;
    const sh = houses.shapes.get(h.id);
    if (!sh) continue;
    for (let i = 0; i < w.riverPts.length; i += 3) {
      const p = w.riverPts[i], d = Math.hypot(p[0] - sh.x, p[1] - sh.z);
      if (!best || d < best.d) best = { d, i, sh };
    }
  }
  if (!best) return null;
  const p = w.riverPts[best.i], q = w.riverPts[Math.min(w.riverPts.length - 1, best.i + 1)];
  const along = new THREE.Vector3(q[0] - p[0], 0, q[1] - p[1]).normalize();
  let toLand = new THREE.Vector3(-along.z, 0, along.x);
  if (toLand.x * (best.sh.x - p[0]) + toLand.z * (best.sh.z - p[1]) < 0) toLand.negate();
  // the scene's frame: origin on the bank, +z toward the river, x along it
  // the wall stands on the first ground well above the risen water (the water surface reaches under the
  // low bank, so the scene would be under it)
  const origin = new THREE.Vector3();
  for (let d = RIVER_HALF_WIDTH + 2; d < RIVER_HALF_WIDTH + 60; d += 0.5) {
    origin.set(p[0], 0, p[1]).addScaledVector(toLand, d);
    origin.y = yFn(origin.x, origin.z);
    if (origin.y > WATER_LEVEL + RISE + 0.5) break;
  }
  const frame = new THREE.Group();
  frame.position.copy(origin);
  frame.rotation.y = Math.atan2(-toLand.x, -toLand.z);
  frame.updateMatrixWorld(true);
  const group = new THREE.Group();
  group.visible = false;
  const local = (x, z) => frame.localToWorld(new THREE.Vector3(x, 0, z));
  const ground = (x, z) => { const v = local(x, z); v.y = yFn(v.x, v.z); return v; };
  // the sandbags: the wall grows as the bags arrive
  const bagGeo = new THREE.SphereGeometry(0.34, 10, 8).scale(1, 0.42, 0.62);
  const bags = [];
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < PER_ROW - r; k++) {
    const x = (k - (PER_ROW - r - 1) / 2) * BAG_W;
    const pos = ground(x, 0.3);
    pos.y += 0.13 + r * 0.25;
    const m = new THREE.Mesh(bagGeo, M.hay);
    m.position.copy(pos);
    m.rotation.y = frame.rotation.y + (rand01(seed, 'bag', r, k) - 0.5) * 0.2;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    bags.push(m);
  }
  // the cart with more bags, a few metres inland
  const cart = wagon(M, seed + 3, 0, '#7b6a4a');
  cart.g.position.copy(ground(-4.6, -4.4));
  cart.g.rotation.y = frame.rotation.y - Math.PI / 2; // the ox faces away from the camera
  group.add(cart.g);
  // the water behind the wall, up to the second row of bags (the critic, 2026-12-24: the river never reached them)
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(70, 34, 60, 34).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4c6f7d', roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.93 }));
  const lap = sheet.geometry.attributes.position, lapZ = Float32Array.from({ length: lap.count }, (_, i) => lap.getZ(i));
  sheet.receiveShadow = true;
  const sheetAt = (level, t) => {
    const p = local(0, 0.42 + 17); sheet.position.set(p.x, origin.y + level, p.z); sheet.rotation.y = frame.rotation.y;
    for (let i = 0; i < lap.count; i++) { const x = lap.getX(i), z = lapZ[i]; lap.setY(i, 0.035 * Math.sin(x * 1.7 + t * 2.3) + 0.03 * Math.sin(z * 1.3 - t * 3.1 + x * 0.5)); }
    lap.needsUpdate = true; sheet.geometry.computeVertexNormals();
  };
  group.add(sheet);
  // three jets through the bags, and the drops that jump over the top
  const LEAKS = [[-0.55, 0.36, 0.06], [0.25, 0.42, 0.2], [1.0, 0.2, 0.34]].map(([x, y, at]) => ({ x, y, at }));
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 7, 5), new THREE.MeshStandardMaterial({ color: '#b9dbe8', roughness: 0.2 }), 150);
  drops.frustumCulled = false; group.add(drops);
  const dm = new THREE.Matrix4(), dv = new THREE.Vector3();
  const pickup = (x) => ground(x, -4.2);
  // the carriers: named villagers first
  const cast = [...(story.cast || [])].slice(0, 5);
  while (cast.length < 5) cast.push(null);
  const carriers = cast.map((c, i) => {
    const P = castPerson(M, c ? JOBS[c.job]?.color || '#7a6a55' : HELPERS[i % HELPERS.length], c);
    const sack = toolGeo('sack', M);
    sack.position.set(-0.1, 0, -0.06); // hugged in front, the hand under it
    P.r.hand.add(sack);
    group.add(P.root);
    return { P, c, sack, off: (i / cast.length) * LOOP + rand01(seed, 'fl', i) * 0.4, x: (i - (cast.length - 1) / 2) * 1.2 };
  });
  const recede = story.step === 'recede';
  const labels = carriers.filter((k) => k.c).map((k) => ({ k, ...castTag(k.c), pos: new THREE.Vector3() }));
  const tmp = new THREE.Vector3();
  const focus = ground(0, -1.2).add(new THREE.Vector3(0, 1.0, 0));
  return {
    group,
    labels,
    banner: recede ? 'The wall held!' : 'The river floods!',
    focus,
    cam(u) {
      // from inland, to one side, looking over the carriers at the wall and the river
      if (recede) return { pos: local(3.7 - 1.2 * u, -5.4 + 0.3 * u).setY(origin.y + 1.85), look: local(0.15, 0.1).setY(origin.y + 0.95), fov: 48 };
      return { pos: local(3.6 - 1.2 * u, -6.4 + 0.5 * u).setY(origin.y + 1.95), look: local(-0.3, 0).setY(origin.y + 1.0), fov: 48 };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      group.visible = on;
      // the river rises during the scene (and only then)
      const u = clamp01((t - t0) / (t1 - t0));
      if (water) water.position.y = on ? RISE * (recede ? 1 - 0.8 * u : u) : 0;
      if (!on) return;
      const T = t - t0;
      // (level: metres over the foot of the wall)
      const high = recede ? 0.5 - 0.95 * ease(clamp01((u - (story.split ? 0.55 : 0.12)) / 0.4)) : 0.12 + 0.4 * u;
      sheetAt(high, t);
      sheet.visible = high > -0.4;
      const plug = (i) => recede && story.split && u > LEAKS[i].at + 0.1;
      for (let i = 0; i < 150; i++) {
        const q = (T * 1.7 + i * 0.6180339) % 1, jet = i % 3;
        let on1 = false;
        if (recede && story.split && u < 0.55 && i < 105) { // a jet out of the wall, toward us, until somebody's hand is on it
          const L = LEAKS[jet]; on1 = u > L.at && !plug(jet);
          dv.copy(local(L.x + (rand01(seed, 'jet', i) - 0.5) * 0.16 * q, 0.05 - 1.5 * q)).setY(origin.y + L.y + 0.75 * q - 1.35 * q * q);
        } else if (high > 0.2) { // a wave that slaps the wall jumps over it
          const w = (t * 0.55 + 0.37 * (i % 5)) % 1; on1 = w < 0.45;
          dv.copy(local(((i % 5) - 2) * 1.15 + (rand01(seed, 'slap', i) - 0.5) * 0.9, 0.35 - 0.8 * w * rand01(seed, 'slap', i, 1))).setY(origin.y + 0.62 + (1.5 + rand01(seed, 'slap', i, 2)) * w - 4.2 * w * w);
        }
        drops.setMatrixAt(i, dm.makeTranslation(dv.x, on1 ? dv.y : -900, dv.z));
      }
      drops.instanceMatrix.needsUpdate = true;
      if (recede) {
        // the whole wall stands; the carriers line up behind it, cheering, arms up
        bags.forEach((b) => { b.visible = true; });
        carriers.forEach((k, i) => {
          k.P.root.position.copy(ground(k.x, -0.9));
          k.P.root.rotation.y = frame.rotation.y + Math.PI + (i - 2) * 0.15; // facing the camera, the river behind
          k.sack.visible = false;
          const ph = t * 8 + i * 1.3;
          k.P.legs[0].rotation.x = k.P.legs[1].rotation.x = 0;
          k.P.body.rotation.x = 0;
          if (story.split && u < 0.55) { // owner 2026-12-22, the event in two parts: first they watch the river, hands to the head
            // (the critic, 2026-12-24: four backs that stand still) one plugs the leaks: a hand, the other hand, and for the third
            // he sits on it; one bails with a sack, the others push at the wall
            const M0 = k.P, set = (x, z, ry) => { M0.root.position.copy(ground(x, z)); M0.root.rotation.y = frame.rotation.y + ry; };
            if (i === 2) {
              const sat = ease(clamp01((u - LEAKS[2].at - 0.06) / 0.05));
              set(0.95 * sat - 0.15 * (1 - sat), -0.5, Math.PI * sat);
              if (sat > 0.5) { M0.root.position.y = origin.y - 0.32; [0, 1].forEach((j) => legPose(M0, j, -1.35, j ? 0.5 : 0.2, 0.2)); M0.r.g.rotation.set(0.1, 0, 1.25); M0.l.g.rotation.set(0.1, 0, -1.25); M0.r.elbow?.rotation.set(0, 0, 0); M0.l.elbow?.rotation.set(0, 0, 0); M0.body.rotation.x = -0.28 + 0.05 * Math.sin(t * 9); }
              else {
                M0.body.rotation.x = 0.55; M0.root.updateWorldMatrix(true, true);
                const h = (side, L) => { const on2 = ease(clamp01((u - L.at - 0.05) / 0.05)), p = local(L.x, 0.02).setY(origin.y + L.y); reach(M0, side, M0.root.worldToLocal(p).lerp(new THREE.Vector3(side === 'r' ? 0.35 : -0.35, 1.0, 0.35), 1 - on2)); };
                h('r', LEAKS[0]); h('l', LEAKS[1]);
              }
            } else {
              const push = Math.sin(t * 3.4 + i * 1.7), x = [-2.6, -1.55, 0, 2.05, 3.0][i];
              set(x, -0.72 + 0.05 * push, 0); M0.body.rotation.x = 0.5 + 0.08 * push;
              legPose(M0, 0, -0.35, 0.5); legPose(M0, 1, 0.45, 0.12);
              M0.root.updateWorldMatrix(true, true);
              for (const [side, o] of [['r', 0.24], ['l', -0.24]]) reach(M0, side, M0.root.worldToLocal(local(x - o, 0.0).setY(origin.y + 0.62)));
            }
            return;
          }
          k.P.r.elbow?.rotation.set(0, 0, 0); k.P.l.elbow?.rotation.set(0, 0, 0);
          k.P.r.g.rotation.set(-2.6 + 0.3 * Math.sin(ph), 0, -0.2);
          k.P.l.g.rotation.set(i % 2 ? -2.5 + 0.3 * Math.sin(ph + 1) : -0.2, 0, 0.2);
          k.P.root.position.y += 0.1 * Math.abs(Math.sin(ph * 0.8));
        });
        for (const lb of labels) lb.pos.copy(tmp.copy(lb.k.P.root.position)).add(new THREE.Vector3(0, 2.3, 0));
        return;
      }
      const shown = Math.round(bags.length * (0.35 + 0.65 * u));
      bags.forEach((b, i) => { b.visible = i < shown; });
      carriers.forEach((k, i) => {
        const ph = ((t - t0 + k.off) % LOOP) / LOOP; // 0..0.45 to the wall, 0.45..0.55 drop, 0.55..1 back
        const go = ph < 0.45 ? ph / 0.45 : ph < 0.55 ? 1 : 1 - (ph - 0.55) / 0.45;
        const from = pickup(k.x * 0.5 - 2.8), to = ground(k.x, -0.45);
        k.P.root.position.copy(from).lerp(to, go);
        k.P.root.rotation.y = frame.rotation.y + (ph < 0.5 ? 0 : Math.PI); // toward the river, then back
        const moving = ph < 0.45 || ph > 0.55;
        stride(k.P, (t - t0) * 9 + i, moving ? 0.45 : 0, { arms: false });
        const carrying = ph < 0.5;
        k.sack.visible = carrying;
        k.P.r.g.rotation.set(carrying ? -0.9 : 0.2 * Math.sin(t * 9 + i), 0, carrying ? -0.3 : 0);
        k.P.l.g.rotation.set(carrying ? -0.9 : -0.2 * Math.sin(t * 9 + i), 0, carrying ? 0.3 : 0);
        k.P.body.rotation.x = ph >= 0.45 && ph < 0.55 ? 0.5 * Math.sin(Math.PI * (ph - 0.45) / 0.1) : carrying ? 0.1 : 0;
      });
      for (const lb of labels) lb.pos.copy(tmp.copy(lb.k.P.root.position)).add(new THREE.Vector3(0, 2.3, 0));
    },
  };
}
