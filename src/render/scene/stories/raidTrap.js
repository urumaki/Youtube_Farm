// The night raid the second time (owner 2026-12-21: "the guards have learned"; versionOf in src/sim/stories.js). Day 1: the
// bandits come out of the woods again, but behind the gate the guards wait in the dark with a net over the gateway and a rope
// across the road; the ram swings at a gate that opens by itself, everybody trips, the net falls; no house burns, only the
// chief runs off with a sack. Day 2: the bandits mend the gate they broke, the guards follow the chief to the camp (raid.js
// chaseShot), bring him home with all he stole. Nobody hurt. The frame is the gate's (raid.js): z into the town.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { toolGeo } from '../work.js';
import { boxGeo, cylGeo } from '../kit.js';
import { BANDIT } from '../outfits.js';
import { person, castPerson, stride, torch, flicker, castTag, ease, clamp01 } from './common.js';
import { gateFrame, doors, put, bandit, guardRig, nightLights, treeLine, obstacles, clearLanes, NIGHT } from './raid.js';

const span = (u, a, b) => clamp01((u - a) / (b - a));
const lerp = THREE.MathUtils.lerp;
const TRIP = 4.6; // the rope across the road, this far inside the gate
const HEAP = 7.4; // ...and where they end up, under the net

/** A net of rope, S x S metres, that can hang rolled up, fall and lie over a heap: set(k): 0 up on the gate .. 1 down. */
function netOver(group, C, S = 6.4) {
  let map = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.strokeStyle = '#d8c79c'; x.lineWidth = 7;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64); x.stroke();
    map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(13, 13);
    map.anisotropy = 8;
  }
  const N = 18, geo = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2);
  const net = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#d8c79c', map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.95 }));
  net.castShadow = true; net.frustumCulled = false;
  group.add(net);
  const base = geo.attributes.position.array.slice();
  return {
    net,
    set(k, t, ground = 0) {
      const a = geo.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const x = base[i * 3], z = base[i * 3 + 2], r = Math.hypot(x, z) / (S / 2);
        // lying: over the heap in the middle, down to the ground at the rim, moving a little
        const over = 0.08 + 1.0 * Math.max(0, 1 - r * r) + 0.07 * Math.sin(x * 4 + t * 7) * Math.max(0, 1 - r) + 0.12 * Math.max(0, Math.sin(x * 2.3 + z * 1.7)) * Math.max(0, 1 - r);
        const wide = lerp(0.72, 1, ease(k));
        a.setXYZ(i, C.x + x * wide, ground + lerp(6.6 - 0.9 * (1 - r) + 0.15 * Math.sin(t * 5 + x), over, k * k), C.z + z * wide);
      }
      a.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

/** The guards behind the gate: the one who leads and the four named ones, on both sides of the road (frame x, z). */
const POSTS = [[-2.05, 5.0], [2.05, 4.6], [-2.5, 7.4], [2.6, 7.4], [-3.0, 10.0], [3.1, 10.0], [2.7, 11.6]];
function ambushers(group, M, story) {
  const cast = [story.guard, ...(story.defenders || [])];
  return POSTS.map(([x, z], i) => {
    const P = guardRig(M, cast[i] || null, i % 2 === 0);
    P.c = cast[i] || null; P.x = x; P.z = z;
    group.add(P.root);
    return P;
  });
}
const tagged = (list, sub) => list.filter((P) => P.c?.name).map((P, i) => ({ P, ...castTag(P.c, i ? undefined : sub) }));
const tmp = new THREE.Vector3();
const placeTags = (labels, group, up = 2.3) => { for (const l of labels) l.pos.copy(tmp.copy(l.P.root.position).setY(l.P.root.position.y + up)).applyMatrix4(group.matrix); };
/** Bales and barrels the guards hide behind, on both sides. */
function cover(F, M) {
  const add = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, F.ground(x, z) + y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; F.group.add(m); };
  const hay = new THREE.MeshStandardMaterial({ color: '#c9a64c', roughness: 1 });
  for (const s of [-1, 1]) {
    add(boxGeo(1.1, 0.75, 0.75), hay, s * 2.05, 0.37, 4.0 + (s > 0 ? -0.3 : 0), s * 0.2);
    add(cylGeo(0.4, 0.4, 0.95, 12), M.wood, s * 2.5, 0.47, 6.5);
    add(cylGeo(0.4, 0.4, 0.95, 12), M.wood, s * 3.35, 0.47, 6.4);
    add(boxGeo(1.0, 0.7, 0.7), hay, s * 3.0, 0.35, 9.1, -s * 0.3);
  }
  // the rope across the road
  const rope = new THREE.Mesh(cylGeo(0.03, 0.03, 5.6, 6).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d8c79c', roughness: 0.9 }));
  rope.position.set(0, F.ground(0, TRIP) + 0.06, TRIP);
  F.group.add(rope);
  return rope;
}
const crouch = (P, k) => { P.root.position.y -= 0.42 * k; P.body.rotation.x = 0.45 * k; for (const l of P.legs) l.rotation.x = -0.85 * k; };

/** Behind the gate, in the dark: the net above, the guards crouched on both sides, a finger on the lips; the doors start to shake. */
export function hushShot({ story, w, M, seed, yFn }) {
  const F = gateFrame(w, story, yFn), { group } = F;
  const gate = doors(M);
  group.add(gate.group);
  cover(F, M);
  const net = netOver(group, { x: 0, z: HEAP });
  const G = ambushers(group, M, story);
  const outside = new THREE.PointLight('#ff8a3a', 190, 24, 2);
  outside.position.set(0, 9.5, -4);
  const lamp = new THREE.PointLight('#ffb070', 110, 24, 2);
  lamp.position.set(0.5, 4.2, 11);
  group.add(outside, lamp);
  nightLights(group, 1.15);
  const labels = tagged(G.slice(0, 5), 'Has a plan');
  return {
    group, labels, banner: 'Shh...', phase: NIGHT, quietTown: true, focus: F.toWorld(0, 1.4, 6),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + 0.82 * (t1 - t0), 'ram']] },
    cam(u) { return { pos: F.toWorld(1.2 - 1.0 * u, 3.1, 16.5 - 1.6 * ease(u)), look: F.toWorld(0, 2.2, 4) }; },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0), hit = t - (t0 + 0.82 * (t1 - t0));
      gate.set(0, hit > 0 ? Math.exp(-hit * 6) : 0, t);
      net.set(0, t);
      outside.intensity = 190 * (1 + 0.2 * Math.sin(t * 13));
      G.forEach((P, i) => {
        // waiting low behind the bales; the leader turns to the others: a finger on the lips; everybody jumps at the blow
        put(F, P, P.x, P.z, -Math.sign(P.x) * 0.4, -1);
        const start = hit > 0 ? 0.12 * Math.exp(-hit * 5) : 0;
        crouch(P, 0.9);
        P.root.position.y += start;
        P.r.g.rotation.set(-0.5, 0, -0.1); P.l.g.rotation.set(-0.5, 0, 0.15);
        if (i === 0) { P.root.rotation.y = lerp(Math.PI - 0.5, 0.9, ease(span(u, 0.1, 0.25))) ; P.l.g.rotation.set(-2.35, 0, -0.5); if (P.l.elbow) P.l.elbow.rotation.set(-0.7, 0, 0); }
        else P.body.rotation.y = 0.25 * Math.sin(t * 1.4 + i);
      });
      placeTags(labels, group, 2.0);
    },
  };
}

/** The bandits' way in: the ram's crew first, then the others; they trip over the rope and end up in a heap. */
function comers(group, M, seed) {
  return Array.from({ length: 14 }, (_, i) => {
    const ramming = i < 6, r = (q) => rand01(seed, 'trap', i, q);
    const P = bandit(M, i, ramming ? 'none' : i % 3 ? 'club' : 'torch');
    P.lane = ramming ? (i % 2 ? 0.75 : -0.75) : (r(0) - 0.5) * 2.6;
    P.z0 = ramming ? -4.5 - Math.floor(i / 2) * 1.6 : -10 - (i - 6) * 1.1;
    const a = i * 2.4, d = 0.35 + 1.7 * Math.sqrt((i + 0.5) / 14);
    P.fx = Math.sin(a) * d; P.fz = HEAP + Math.cos(a) * d * 0.9; P.yaw = (r(1) - 0.5) * 2.2; P.lift = 0.18 + 0.4 * Math.max(0, 1 - d / 1.6) * r(2);
    group.add(P.root);
    return P;
  });
}
/** Flat on the stomach (k 0..1) at P's place in the heap, legs kicking. */
function flat(F, P, t, i, k = 1) {
  P.root.rotation.set(0, P.yaw, 0);
  P.root.rotation.order = 'YXZ';
  P.root.rotation.x = 1.42 * k;
  P.root.position.set(P.fx - Math.sin(P.yaw) * 0.8, F.ground(P.fx, P.fz) + P.lift + 0.12, P.fz - Math.cos(P.yaw) * 0.8);
  for (const [j, l] of P.legs.entries()) l.rotation.x = 0.35 * Math.sin(t * 8 + i + j * 3);
  P.r.g.rotation.set(-2.6 + 0.3 * Math.sin(t * 6 + i), 0, 0.4); P.l.g.rotation.set(-2.5 + 0.3 * Math.cos(t * 7 + i), 0, -0.4);
  P.body.rotation.x = -0.12;
}

/** The gate opens by itself: the ram and its crew run through it, over the rope, and the net comes down. */
export function trapShot({ story, w, M, seed, yFn }) {
  const F = gateFrame(w, story, yFn), { group } = F;
  const gate = doors(M);
  group.add(gate.group);
  cover(F, M);
  const net = netOver(group, { x: 0, z: HEAP });
  const G = ambushers(group, M, story), B = comers(group, M, seed);
  const ram = new THREE.Group();
  const log = new THREE.Mesh(cylGeo(0.36, 0.4, 5.2, 10).rotateX(Math.PI / 2), M.woodDark);
  log.castShadow = true;
  ram.add(log, new THREE.Mesh(cylGeo(0.42, 0.42, 0.4, 10).rotateX(Math.PI / 2).translate(0, 0, 2.6), M.iron));
  group.add(ram);
  const light = new THREE.PointLight('#ff9a4a', 240, 30, 2), lamp = new THREE.PointLight('#ffb070', 190, 30, 2);
  lamp.position.set(1.5, 5.6, 13.5);
  group.add(light, lamp);
  nightLights(group, 1.15);
  const labels = tagged(G.slice(0, 5), 'Has a plan');
  const OPEN = 0.13, DROP = 0.55, LAND = 0.63; // the doors open; the net is let go; it lies on them
  const inAt = (P, i, T) => P.z0 + Math.max(0, T) * (i < 6 ? 6.6 : 7.4);
  return {
    group, labels, phase: NIGHT, quietTown: true, focus: F.toWorld(0, 2, 5),
    banner: null, bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < 0.12 ? null : u < 0.5 ? 'Come in, come in!' : 'Got them!'; },
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + 0.02 * (t1 - t0), 'ram'], ...[0.34, 0.38, 0.43, 0.48].map((k) => [t0 + k * (t1 - t0), 'clang']), [t0 + 0.36 * (t1 - t0), 'crash'], [t0 + LAND * (t1 - t0), 'chop']] },
    cam(u) {
      const k = ease(span(u, 0.35, 0.9));
      return { pos: F.toWorld(2.4 - 0.6 * k, 4.2 + 0.8 * k, 18.5 - 1.8 * k), look: F.toWorld(0, 2.4 - 0.9 * k, 3.5 + 2.8 * k) };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      if (!group.visible) return;
      const T = t - t0, len = t1 - t0, u = T / len, go = T - OPEN * len;
      gate.set(0.92 * ease(clamp01(go / 0.6)), go < 0 ? Math.exp(-T * 6) : 0, t);
      let lz = -4;
      B.forEach((P, i) => {
        const z = inAt(P, i, go), trip = z - (TRIP + (i < 6 ? 0.2 * (i % 3) : 0));
        P.root.rotation.order = 'YXZ';
        if (trip < 0) {
          put(F, P, P.lane * (i < 6 ? 1 : clamp01(1.4 + z / 12)), z, 0, 1);
          P.root.rotation.x = 0;
          stride(P, z * 3 + i, go > 0 ? 0.9 : 0.1, { arms: false });
          P.body.rotation.x = 0.15;
          P.r.g.rotation.set(i < 6 ? -1.1 : -1.9, 0, 0); P.l.g.rotation.set(i < 6 ? -1.1 : -0.6, 0, 0);
          if (i < 6) lz = Math.max(lz, z);
        } else {
          // over the rope: arms out, a flight, flat on the stomach in the heap
          const k = clamp01(trip / 3.4), from = tmp.set(P.lane, F.ground(P.lane, TRIP), TRIP).clone();
          flat(F, P, t, i, ease(k));
          const to = P.root.position.clone();
          P.root.position.lerpVectors(from, to, k);
          P.root.position.y += Math.sin(Math.PI * k) * 0.7;
        }
        if (P.flame) flicker(P.flame, t, i);
      });
      // the log goes on without them and rolls to a stop at the side
      const rz = Math.min(inAt(B[0], 0, go) + 1.6, 40), past = Math.max(0, rz - 1.6 - TRIP), stop = 1 - Math.exp(-past * 0.35);
      ram.position.set(-3.0 * stop * 0.55, F.ground(0, Math.min(rz, 12)) + lerp(1.3, 0.42, ease(clamp01(past / 1.6))), past > 0 ? 1.6 + TRIP + 4.6 * stop : rz);
      ram.rotation.y = -0.9 * stop;
      net.set(ease(span(u, DROP, LAND)), t);
      G.forEach((P, i) => {
        // low until the net falls, then up and round the heap, weapons high
        const up = ease(span(u, DROP - 0.04 + 0.01 * i, DROP + 0.05 + 0.01 * i));
        put(F, P, P.x, P.z, -P.x, HEAP - P.z + 0.001);
        crouch(P, 0.9 * (1 - up));
        const b = Math.sin(t * 9 + i);
        P.r.g.rotation.set(lerp(-0.5, -2.7 + 0.2 * b, up), 0, -0.1); P.l.g.rotation.set(lerp(-0.5, i % 2 ? -2.4 : -0.8, up), 0, 0.15);
        P.root.position.y += up * 0.1 * Math.abs(b);
      });
      light.position.set(0.5, 3.4, go > 0 ? Math.min(HEAP, lz) : -3);
      light.intensity = 240 * (1 + 0.12 * Math.sin(t * 17));
      placeTags(labels, group);
    },
  };
}

/** The heap under the net, the guards round it with torches; not one house burning. */
export function caughtShot({ story, w, M, seed, yFn }) {
  const F = gateFrame(w, story, yFn), { group } = F;
  const gate = doors(M);
  gate.set(0, 0, 0);
  group.add(gate.group);
  cover(F, M);
  const net = netOver(group, { x: 0, z: HEAP });
  const B = comers(group, M, seed), G = ambushers(group, M, story);
  // one of them waves a white cloth through the net
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3, 4, 1).translate(0.2, 0, 0), new THREE.MeshStandardMaterial({ color: '#f4f0e4', side: THREE.DoubleSide }));
  const stick = new THREE.Group();
  stick.add(new THREE.Mesh(cylGeo(0.02, 0.02, 0.9, 5).translate(0, 0.45, 0), M.wood), flag);
  flag.position.y = 0.78;
  stick.position.set(0.25, F.ground(0, HEAP) + 1.0, HEAP + 0.4);
  group.add(stick);
  const flames = G.map((P, i) => (i % 2 ? torch(M, P.l.hand) : null));
  const light = new THREE.PointLight('#ff9a4a', 170, 26, 2);
  light.position.set(1.0, 6.4, HEAP + 4.5);
  group.add(light);
  nightLights(group, 1.15);
  const labels = tagged(G.slice(0, 5), 'Had a plan');
  return {
    group, labels, banner: 'Caught, all in one net!', phase: NIGHT, quietTown: true, focus: F.toWorld(0, 1.2, HEAP),
    cam(u) { const a = 0.42 - 0.6 * ease(u); return { pos: F.toWorld(Math.sin(a) * 7.6, 3.7, HEAP + Math.cos(a) * 7.6), look: F.toWorld(0, 1.25, HEAP - 0.4) }; },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      if (!group.visible) return;
      net.set(1, t);
      B.forEach((P, i) => flat(F, P, t, i));
      stick.rotation.z = 0.5 * Math.sin(t * 5);
      const n = G.length;
      G.forEach((P, i) => {
        // round the heap, the far side open to the camera: cheering in turn, the leader bows
        const a = Math.PI + (i - (n - 1) / 2) * 0.62, x = Math.sin(a) * 3.3, z = HEAP + Math.cos(a) * 3.0, b = Math.sin(t * 8 + i * 1.3);
        put(F, P, x, z, -x, HEAP - z);
        P.r.g.rotation.set(-2.75 + 0.2 * b, 0, -0.12); P.l.g.rotation.set(flames[i] ? -2.2 : -0.5, 0, 0.2);
        P.root.position.y += 0.08 * Math.max(0, b);
        if (flames[i]) flicker(flames[i], t, i);
      });
      light.intensity = 170 * (1 + 0.12 * Math.sin(t * 17));
      placeTags(labels, group);
    },
  };
}

/** The bandits' chief: a red coat, a broad hat with a feather, a sack on the back. */
export function chief(M, sack = true) {
  const P = person(M, BANDIT);
  const red = new THREE.MeshStandardMaterial({ color: '#8f1f1a', roughness: 0.8 }), felt = new THREE.MeshStandardMaterial({ color: '#241a16', roughness: 0.9 });
  const add = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; parent.add(m); return m; };
  add(cylGeo(0.215, 0.36, 0.8, 12, 1, true).translate(0, 0.3, 0), red, P.body);
  add(cylGeo(0.42, 0.42, 0.035, 18).translate(0, 1.2, 0), felt, P.hat);
  add(cylGeo(0.17, 0.21, 0.2, 14).translate(0, 1.3, 0), felt, P.hat);
  add(new THREE.SphereGeometry(0.05, 8, 6).scale(0.4, 4.2, 1).rotateX(-0.8).translate(0.2, 1.46, -0.16), new THREE.MeshStandardMaterial({ color: '#d8333a' }), P.hat);
  if (sack) { const s = add(new THREE.SphereGeometry(0.34, 12, 10).scale(1, 1.15, 0.85), new THREE.MeshStandardMaterial({ color: '#a98a5c', roughness: 1 }), P.body); s.position.set(0.05, 0.62, -0.46); }
  return P;
}

/** The one who was not under the net: the chief runs for the woods, shakes a fist, and is gone. */
export function awayShot({ story, w, state, M, seed, yFn, nature }) {
  const F = gateFrame(w, story, yFn), { group } = F;
  const obs = obstacles(F, state, nature, undefined, undefined, story);
  const lanes = clearLanes(obs, -58, -12, 14), lane = lanes.sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? 0;
  group.add(treeLine(F, M, seed, -47, [lane - 0.5, lane, lane + 0.5]));
  const K = chief(M);
  group.add(K.root);
  const light = new THREE.PointLight('#ffb070', 45, 26, 2); // (the lantern of whoever is after him)
  group.add(light);
  nightLights(group, 1.35);
  const zAt = (u) => (u < 0.42 ? lerp(-13, -27, u / 0.42) : u < 0.62 ? -27 : lerp(-27, -52, (u - 0.62) / 0.38));
  return {
    group, labels: [], phase: NIGHT, quietTown: true, focus: F.toWorld(lane, 2, -30), footer: 'Subscribe to see what happens tomorrow',
    banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < 0.6 ? 'Their chief got away!' : 'To be continued...'),
    cam(u) { const z = zAt(ease(u)); return { pos: F.toWorld(lane + 2.6, F.ground(lane, z) + 2.4 + 1.6 * u, Math.min(-5.5, z + 5.8 + 11 * span(u, 0.55, 1))), look: F.toWorld(lane, F.ground(lane, z) + 1.6 + 0.8 * u, z - 2) }; },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0), z = zAt(u), still = u >= 0.42 && u < 0.62;
      const turn = ease(span(u, 0.42, 0.46)) * (1 - ease(span(u, 0.58, 0.62)));
      put(F, K, lane, z, 0, -1);
      K.root.rotation.y = Math.PI * (1 - turn);
      stride(K, z * 3, still ? 0 : 0.95, { arms: false });
      K.r.g.rotation.set(-2.3, 0, 0.5); // the sack held on the shoulder
      K.l.g.rotation.set(turn > 0.5 ? -2.5 + 0.45 * Math.sin(t * 15) : -0.6 + 0.6 * Math.sin(z * 3), 0, 0.2); // the fist
      K.body.rotation.x = still ? 0 : 0.2;
      K.root.visible = u < 0.99;
      light.position.copy(K.root.position).add(tmp.set(1.6, 3.2, 3.6));
      light.intensity = 45 * (1 + 0.12 * Math.sin(t * 13));
    },
  };
}

/** The morning after: the bandits mend the gate they broke, the guards look on. */
export function mendShot({ story, w, M, yFn }) {
  const F = gateFrame(w, story, yFn), { group } = F;
  const gate = doors(M);
  gate.set(0, 0, 0);
  group.add(gate.group);
  const fresh = new THREE.MeshStandardMaterial({ color: '#c79a5e', roughness: 0.9 }); // new wood on the old dark doors
  const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  // the hole the bandits made, daylight behind it, splinters round it; the new planks go over it one by one (the critic, 2026-12-25: a dark flat wall, nobody saw what was mended)
  const RIM = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2, r = i % 2 ? 1 : 0.72 + 0.12 * Math.sin(i * 5); return [1.45 * r * Math.cos(a), 0.98 * r * Math.sin(a)]; }), hole = new THREE.Shape(RIM.map(([x, y]) => new THREE.Vector2(x, y)));
  const day = add(new THREE.ShapeGeometry(hole), new THREE.MeshBasicMaterial({ color: '#cfe3f0' }), 0, 2.55, 0.6); day.castShadow = false;
  RIM.forEach(([x, y], i) => { if (i % 2 === 0) { const m = add(new THREE.ConeGeometry(0.09, 0.5, 4), new THREE.MeshStandardMaterial({ color: '#8a5f38', roughness: 0.95 }), x * 1.12, 2.55 + y * 1.12, 0.63); m.rotation.z = Math.atan2(y, x) + Math.PI / 2; } });
  const cover = [[1.85, 0.05, -1], [2.42, -0.06, 0.34], [2.98, 0.07, 0.72]].map(([y, r, at], i) => ({ m: add(boxGeo(3.5, 0.4, 0.1).rotateZ(r), fresh, 0.06 * i, y, 0.72), y, at }));
  const steps = [-0.95, 0.95].map((x) => add(boxGeo(0.8, 0.55, 0.6), new THREE.MeshStandardMaterial({ color: '#6b4a2e', roughness: 0.95 }), x, F.ground(x, 1.45) + 0.27, 1.45));
  for (let i = 0; i < 4; i++) add(boxGeo(2.4, 0.1, 0.3), fresh, 3.1, F.ground(3, 3) + 0.06 + i * 0.11, 3.4).rotation.y = 0.1 * i;
  const crew = [-2.35, -0.95, 0.95, 2.35].map((x, i) => {
    const P = person(M, BANDIT);
    P.r.hand.add(toolGeo('hammer', M));
    put(F, P, x, 1.45, 0, -1);
    P.i = i;
    group.add(P.root);
    return P;
  });
  // two more bring a plank
  const pair = [0, 1].map(() => { const P = person(M, BANDIT); group.add(P.root); return P; });
  const plank = add(boxGeo(2.6, 0.09, 0.32).rotateY(Math.PI / 2), fresh, 0, 0, 0);
  const G = [...(story.guards || [])].slice(0, 5).map((c, i) => { const P = guardRig(M, c, i % 2 === 0); P.c = c; put(F, P, [-1.75, 1.55, -2.7, 2.6, 3.6][i], [4.6, 4.7, 5.0, 5.2, 6.0][i], [0.5, -0.5, 0.1, -0.1, -0.4][i], -1); group.add(P.root); return P; });
  const labels = tagged(G);
  const lamp = new THREE.PointLight('#ffe9cc', 75, 16, 1.6); lamp.position.set(0.4, 4.6, 6.4); group.add(lamp); // dark men before a dark gate (the critic, 2026-12-24)
  return {
    group, labels, banner: 'You broke it, you mend it', phase: 0.12, focus: F.toWorld(0, 1.6, 2),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => { const out = []; for (let t = t0 + 0.3; t < t1 - 0.2; t += 0.42) out.push([t, 'chop']); return out; } },
    cam(u) { return { pos: F.toWorld(1.2 - 1.2 * u, 2.7, 10.0 - 1.0 * ease(u)), look: F.toWorld(0, 1.75, 1.5), fov: 50 }; },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0);
      crew.forEach((P, i) => { const k = Math.abs(Math.sin(t * 7.5 + i * 0.8)); P.r.g.rotation.set(-1.5 - 0.9 * k, 0, -0.1); P.l.g.rotation.set(-1.55, 0, 0.2); P.body.rotation.x = 0.12; if (i === 1 || i === 2) P.root.position.y = F.ground(P.root.position.x, 1.45) + 0.55; });
      const x = lerp(-3.4, 1.2, u); cover.forEach(({ m, y, at }) => { const k = ease(clamp01((u - at) / 0.09)); m.visible = k > 0; m.position.y = y - 0.9 * (1 - k); m.position.z = 0.72 + 0.3 * (1 - k); });
      pair.forEach((P, k) => {
        put(F, P, x, 2.55 + k * 1.9, 1, 0);
        stride(P, x * 3.4 + k, 0.45, { arms: false });
        P.r.g.rotation.set(-2.7, 0, 0.2); P.l.g.rotation.set(-2.7, 0, -0.2);
      });
      plank.position.set(x, F.ground(x, 3.5) + 1.98, 3.5);
      G.forEach((P, i) => {
        // hands on the hips, one points: "that one, straighter"
        P.l.g.rotation.set(0.1, 0, 0.7); if (P.l.elbow) P.l.elbow.rotation.set(0, 0, -1.5);
        P.r.g.rotation.set(i === 1 ? -1.6 + 0.1 * Math.sin(t * 5) : -0.45, 0, -0.1);
        P.body.rotation.y = 0.12 * Math.sin(t * 1.3 + i);
      });
      placeTags(labels, group);
    },
  };
}

/** What the bandits had stolen: chests, sacks, a barrel, in a heap at (x, z) of the frame. */
export function lootHeap(F, M, x, z) {
  const g = new THREE.Group();
  g.position.set(x, F.ground(x, z), z);
  const add = (geo, mat, px, py, pz, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.y = ry; m.castShadow = true; g.add(m); return m; };
  const sack = new THREE.MeshStandardMaterial({ color: '#a98a5c', roughness: 1 });
  for (const [px, py, pz, r] of [[-0.7, 0.24, 0, 0.2], [0.35, 0.24, -0.2, -0.3], [-0.2, 0.72, -0.1, 0.1]]) { add(boxGeo(0.85, 0.48, 0.55), M.woodDark, px, py, pz, r); add(boxGeo(0.88, 0.06, 0.58), M.gold, px, py + 0.08, pz, r); }
  for (const [px, pz] of [[1.05, 0.2], [-1.4, 0.3], [0.8, 0.7]]) add(new THREE.SphereGeometry(0.33, 12, 9).scale(1, 0.9, 1), sack, px, 0.28, pz);
  add(cylGeo(0.3, 0.3, 0.75, 12), M.wood, 1.5, 0.37, -0.5);
  for (let i = 0; i < 14; i++) add(cylGeo(0.05, 0.05, 0.015, 10), M.gold, -0.5 + (i % 7) * 0.16, 0.03 + 0.012 * (i % 3), 0.75 + 0.08 * (i % 4));
  F.group.add(g);
  return g;
}
