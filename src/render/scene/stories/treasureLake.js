// The treasure of the Mine the second time (owner 2026-12-21: an event that comes back is never told the same way twice
// running): the same Mine, gallery, old tunnel and cavern (treasure.js), but it is under water. Day 1: water bursts out of the
// rock face, the miners plug it with a board and a helmet, the wall gives way and the water runs off down old steps, and
// something golden shines at the bottom. Day 2: they build a raft of mine timbers, pole out over the underground lake, strike
// an old stone king under the water and are left on a tiny island. Day 3: the chest on the island holds one old boot; under it
// a ring, and when they pull it the lake runs dry: the gold was on its bed all along. Comic: everybody wet, nobody hurt.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { stride, legPose, stage, castTag, ease, clamp01, castPerson } from './common.js';
import { shot, wallAt, rockfallAt, dustAt, walkTo, lanternUp, dig, crewOf, floorY, WALL, DROP, CAV } from './treasure.js';

export const LAKE_SHOTS = {
  breach2: [['drip', 0, 5], ['burst', 5, 10], ['plug', 10, 15], ['drain', 15, 21], ['glint', 21, 30]],
  tunnel2: [['raft', 0, 4.5], ['launch', 4.5, 10], ['lake', 10, 15], ['bump', 15, 21], ['island', 21, 30]],
  gold2: [['boot', 0, 4.5], ['ring', 4.5, 10], ['bed', 10, 15], ['homecart', 15, 23.5]],
};
const lerp = THREE.MathUtils.lerp;
const span = (u, a, b) => clamp01((u - a) / (b - a));
// (functions, not constants: treasure.js and this file import each other)
const L = () => -DROP + 1.1; // the lake's level
const jetAt = () => [0.15, 1.55, WALL + 0.3]; // where the water comes out of the rock face
let isle = null;
const ISLE = () => (isle ??= new THREE.Vector3(1.2, L() + 0.28, CAV - 6.5)); // the island's top
const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
let WET = null, GOLD = null;
const wet = () => (WET ??= new THREE.MeshStandardMaterial({ color: '#3f7f96', roughness: 0.42, metalness: 0.1, transparent: true, opacity: 0.8, emissive: '#0c2a36', emissiveIntensity: 0.6, depthWrite: false }));
const gold = () => (GOLD ??= new THREE.MeshStandardMaterial({ color: '#ffcf40', metalness: 0.85, roughness: 0.28, emissive: '#8a5c00', emissiveIntensity: 0.75 }));

/** What a shot adds to the set, made once (B.own). */
function own(B, make) { if (!B.x) { B.x = new THREE.Group(); B.group.add(B.x); B.own = make(B.x) || {}; } return B.own; }
/** The water in the gallery (from the rock face back). */
const pool = (g) => mesh(new THREE.PlaneGeometry(4, 16).rotateX(-Math.PI / 2), wet(), g, 0, 0, WALL + 8);
/** The lake: the cavern's floor and the foot of the steps. */
const lake = (g) => mesh(new THREE.PlaneGeometry(26, 27).rotateX(-Math.PI / 2), wet(), g, 0, L(), CAV + 1.5);
/** The jet out of the rock: a tapering spout bending down, and its spray. at(t, k): k 0 none .. 1 full. */
function jet(g, seed) {
  const J = jetAt(), n = 140;
  const pts = Array.from({ length: 9 }, (_, i) => { const s = i / 8; return new THREE.Vector3(J[0], J[1] - 1.5 * s * s, J[2] + 2.7 * s); });
  const spout = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.13, 8), new THREE.MeshStandardMaterial({ color: '#9fd0df', transparent: true, opacity: 0.75, roughness: 0.2, emissive: '#2a5563', emissiveIntensity: 0.5, depthWrite: false }), g);
  spout.castShadow = false;
  const geo = new THREE.BufferGeometry(), arr = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const spray = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#cfeaf2', size: 0.07, transparent: true, opacity: 0.8, depthWrite: false }));
  spray.frustumCulled = false;
  g.add(spray);
  return (t, k) => {
    spout.visible = k > 0.5; spray.visible = k > 0;
    spout.position.y = 0.02 * Math.sin(t * 40);
    for (let i = 0; i < n; i++) {
      const s = (t * 1.9 + rand01(seed, 'jet', i)) % 1, a = rand01(seed, 'jet', i, 1) * 6.28, r = (0.1 + 0.5 * s) * rand01(seed, 'jet', i, 2) * (k > 0.5 ? 1 : 2.6);
      arr[i * 3] = J[0] + Math.cos(a) * r;
      arr[i * 3 + 1] = rand01(seed, 'jet', i, 3) < k * 1.4 ? J[1] + Math.sin(a) * r - 1.5 * s * s : -1e4;
      arr[i * 3 + 2] = J[2] + (k > 0.5 ? 2.7 : 1.1) * s;
    }
    geo.attributes.position.needsUpdate = true;
  };
}
/** The raft: mine timbers on four barrels, 2.1 by 3. Its deck is at y 0.3 of the group. */
function raft(M) {
  const g = new THREE.Group();
  const logs = Array.from({ length: 7 }, (_, i) => mesh(cylGeo(0.14, 0.14, 3, 8).rotateX(Math.PI / 2), i % 2 ? M.wood : M.woodDark, g, -0.9 + i * 0.3, 0.16, 0));
  for (const z of [-1.1, 1.1]) mesh(boxGeo(2.2, 0.08, 0.22), M.woodDark, g, 0, 0.32, z);
  for (const x of [-0.75, 0.75]) for (const z of [-1.0, 1.0]) mesh(cylGeo(0.24, 0.24, 0.7, 10).rotateX(Math.PI / 2), M.wood, g, x, -0.12, z);
  return { g, logs };
}
const SEATS = [[-0.5, -1.05], [0.5, -1.05], [-0.5, -0.05], [0.5, -0.05], [0, 1.05]]; // on the raft, two by two, the guard at the back
/** The crew on the raft at (x, y, z). */
function aboard(B, x, y, z, t, rock = 0.02) {
  B.crew.forEach((P, i) => {
    const [dx, dz] = SEATS[i];
    P.root.position.set(x + dx, y + 0.34 + rock * Math.sin(t * 2 + dz), z + dz);
    P.root.rotation.y = Math.PI;
    P.body.rotation.set(0, 0, rock * Math.sin(t * 2 + i));
    for (const l of P.legs) l.rotation.x = 0;
    lanternUp(P, i < 2 ? -1.7 : -1.1);
    P.r.g.rotation.set(-0.35, 0, 0);
    if (P.pick) P.pick.visible = false;
  });
}
/** A stone king's head, long under the water, the crown just above it. */
function stoneKing(M, g, x, z) {
  const k = new THREE.Group();
  k.position.set(x, L() - 0.2, z);
  g.add(k);
  mesh(new THREE.SphereGeometry(0.75, 14, 10).scale(1, 1.15, 0.95), M.stone, k, 0, -0.1, 0);
  mesh(boxGeo(0.2, 0.42, 0.3), M.stone, k, 0, -0.05, 0.75);
  mesh(cylGeo(0.8, 0.72, 0.35, 14), M.stoneDark, k, 0, 0.6, 0);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; mesh(boxGeo(0.24, 0.34, 0.16), M.stoneDark, k, Math.cos(a) * 0.7, 0.9, Math.sin(a) * 0.7); }
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.11, 8, 6), M.stoneDark, k, s * 0.28, 0.12, 0.66);
}
/** The island: a flat rock, the old chest on it. lid(k): 0 shut .. 1 open. */
function island(M, g) {
  const I = ISLE();
  mesh(cylGeo(1.75, 2.3, 1.6, 9), M.crag || M.rock, g, I.x, I.y - 0.8, I.z);
  const chest = new THREE.Group(), lid = new THREE.Group();
  mesh(boxGeo(0.95, 0.5, 0.62), M.woodDark, chest, 0, 0.25, 0);
  mesh(boxGeo(0.8, 0.03, 0.48), new THREE.MeshBasicMaterial({ color: '#120c08' }), chest, 0, 0.505, 0);
  for (const x of [-0.38, 0.38]) mesh(boxGeo(0.06, 0.52, 0.64), M.iron, chest, x, 0.25, 0);
  lid.position.set(0, 0.5, -0.31);
  mesh(cylGeo(0.31, 0.31, 0.95, 12).rotateZ(Math.PI / 2).scale(1, 0.55, 1), M.woodDark, lid, 0, 0.02, 0.31);
  chest.add(lid);
  chest.position.copy(I);
  g.add(chest);
  return { chest, lid: (k) => { lid.rotation.x = -1.8 * k; } };
}
/** One old boot. */
function boot() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#6b4426', roughness: 0.8 });
  mesh(cylGeo(0.1, 0.085, 0.3, 10), m, g, 0, 0.2, 0);
  mesh(new THREE.SphereGeometry(0.1, 10, 7).scale(0.9, 0.7, 1.7), m, g, 0, 0.06, 0.1);
  mesh(boxGeo(0.16, 0.03, 0.34), new THREE.MeshStandardMaterial({ color: '#2c1c10' }), g, 0, 0, 0.09);
  return g;
}
/** The lake's bed covered in gold: coins everywhere and a few heaps. */
function goldBed(g, seed) {
  const n = 900, coins = new THREE.InstancedMesh(cylGeo(0.09, 0.09, 0.03, 9), gold(), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const HEAPS = [[0, CAV + 1, 1.5], [-3.2, CAV - 2, 1.2], [2.6, CAV - 1.5, 1.0], [-1.6, CAV + 5, 0.9], [2.4, CAV + 4.4, 0.8]];
  for (const [x, z, r] of HEAPS) mesh(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 1), gold(), g, x, -DROP, z);
  for (let i = 0; i < n; i++) {
    const r = (k) => rand01(seed, 'bed', i, k), h = i % 2 ? HEAPS[Math.floor(r(5) * HEAPS.length)] : null, a = r(0) * 6.28, d = h ? h[2] * (0.2 + 0.95 * Math.sqrt(r(1))) : 1 + 8 * Math.sqrt(r(1));
    const f = h ? Math.min(1, d / h[2]) : 1;
    q.setFromEuler(e.set((r(2) - 0.5) * 0.9, r(3) * 6, (r(4) - 0.5) * 0.9));
    m.compose(new THREE.Vector3((h ? h[0] : 0) + Math.cos(a) * d, -DROP + 0.03 + (h ? 0.42 * h[2] * Math.sqrt(Math.max(0, 1 - f * f)) : 0), (h ? h[1] : CAV) + Math.sin(a) * d), q, new THREE.Vector3(1, 1, 1));
    coins.setMatrixAt(i, m);
  }
  coins.castShadow = false;
  coins.frustumCulled = false;
  g.add(coins);
}
/** The shared set as this story has it: the breach wall at k, no rockfall, no old chest. */
const setTo = (B, wall) => { wallAt(B.S, wall); rockfallAt(B.S, 0); B.S.chest.visible = false; };
const hits = (list) => ({ strikeTimes: () => [], sound: null, hits: (t0, t1) => list.map(([u, k]) => [t0 + u * (t1 - t0), k]) });
const say = (at, a, b) => (t, t0, t1) => ((t - t0) / (t1 - t0) < at ? a : b);
const handOf = (B, hand) => { hand.updateWorldMatrix(true, false); return B.group.worldToLocal(hand.getWorldPosition(new THREE.Vector3())); };

// ------------------------------------------------------------------ day 1: water
const DAY1 = () => ({
  drip: {
    banner: null, bannerAt: say(0.5, 'Deep in the Mine', 'Something is dripping...'), focus: [0, 1.4, WALL + 2], low: true, fill: 1.6,
    cam: (u) => [[1.5 - 0.3 * u, 2.45, WALL + 6.6 - 1.3 * u], [-0.15, 1.25, WALL + 0.4], 60],
    play(B, t, u) {
      const o = own(B, (g) => ({ drops: [0, 1, 2, 3].map(() => mesh(new THREE.SphereGeometry(0.035, 6, 5).scale(1, 1.6, 1), wet(), g)) }));
      setTo(B, 0);
      B.crew.forEach((P, i) => {
        const [x, z] = [[-1.15, 1.0], [0.15, 1.0], [1.25, 1.35], [-1.2, 3.2], [1.1, 3.8]][i];
        walkTo(P, x, WALL + z, 0, -1, 0, 0);
        if (i === 1 && u > 0.45) { P.r.g.rotation.set(-0.3, 0, 0); P.l.g.rotation.set(-2.3, 0, -0.35); P.root.rotation.y = Math.PI - 0.7; P.body.rotation.x = -0.12; } // a drop on the head: up at the roof
        else if (i < 3) dig(P, t, i * 0.43);
        else lanternUp(P, -1.1);
      });
      o.drops.forEach((d, k) => { const s = (t * 1.1 + k * 0.25) % 1; d.position.set(0.12 + 0.03 * k, 3.2 - 1.45 * s * s, WALL + 0.95); d.visible = u > 0.2; });
    },
  },
  burst: {
    banner: null, bannerAt: say(0.32, null, 'WATER!'), focus: [0, 1.4, WALL + 1], low: true, fill: 1.8, work: hits([[0.3, 'crash'], [0.36, 'splash']]),
    cam: (u) => [[-1.55, 1.75, WALL + 5.0 - 0.4 * u], [0.35, 1.05, WALL + 0.9], 62],
    play(B, t, u) {
      const o = own(B, (g) => ({ jet: jet(g, 5), pool: pool(g) }));
      setTo(B, 0);
      const k = span(u, 0.28, 0.34);
      o.jet(t, k); o.pool.position.y = 0.02 + 0.16 * span(u, 0.3, 1); o.pool.visible = k > 0;
      B.crew.forEach((P, i) => {
        if (i === 0) { // it takes him off his feet and he sits down in it, his mouth open
          const f = ease(span(u, 0.31, 0.4));
          walkTo(P, 0.15, WALL + 1.05 + 1.35 * f, 0, -1, 0, 0);
          if (u < 0.29) dig(P, t);
          else {
            P.root.position.y = -0.46 * f + 0.35 * Math.sin(Math.PI * f);
            P.legs.forEach((l, j) => legPose(P, j, -1.45 * f, 0.25 + 0.2 * j, 0.2));
            P.r.g.rotation.set(-2.4 * f, 0, -0.7 * f + 0.1 * Math.sin(t * 14)); P.l.g.rotation.set(-1.0, 0, 0.8 * f);
            P.body.rotation.x = -0.2 * f;
          }
        } else {
          const back = ease(span(u, 0.32 + i * 0.02, 0.5)), x = [0, 1.45, -1.45, 1.4, 1.35][i];
          walkTo(P, x, WALL + [0, 1.5, 1.8, 2.6, 3.4][i] + 0.7 * back, 0, -1, t * 9, back > 0 && back < 1 ? 0.5 : 0);
          if (k > 0) { P.r.g.rotation.set(-2.2 + 0.2 * Math.sin(t * 8 + i), 0, 0.4); lanternUp(P, -1.9); } else P.r.g.rotation.set(-0.4, 0, 0);
        }
      });
    },
  },
  plug: {
    banner: null, bannerAt: say(0.52, 'Plug it! Quick!', 'It is not working.'), focus: [0, 1.2, WALL + 1], fill: 1.8, work: hits([[0.12, 'chop'], [0.5, 'splash']]),
    cam: (u) => [[1.6 - 0.4 * u, 2.5, WALL + 5.4], [-0.1, 1.0, WALL + 0.7], 62],
    play(B, t, u) {
      const o = own(B, (g) => ({ jet: jet(g, 5), pool: pool(g), board: mesh(boxGeo(1.7, 1.2, 0.09), B.M.wood, g), pot: mesh(new THREE.SphereGeometry(0.21, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), B.M.iron, g) }));
      setTo(B, 0);
      const on = ease(span(u, 0.02, 0.14)), shake = u > 0.45 ? 0.05 : 0.015;
      o.jet(t, u < 0.12 ? 1 : 0.35 + 0.14 * span(u, 0.45, 0.6));
      o.pool.position.y = lerp(0.18, 0.62, u) + 0.015 * Math.sin(t * 5);
      o.board.position.set(0.05 + shake * Math.sin(t * 31), 1.45 + shake * Math.sin(t * 37), WALL + lerp(1.3, 0.42, on));
      o.pot.position.set(0.95, 1.95, WALL + 0.42); o.pot.visible = u > 0.3;
      B.crew.forEach((P, i) => {
        const [x, z] = [[-0.55, 1.05], [0.35, 1.1], [-1.35, 1.0], [-0.95, 2.6], [1.15, 1.0]][i];
        walkTo(P, x, WALL + z, 0, -1, 0, 0);
        if (i === 3) { P.r.g.rotation.set(-2.6 + 0.3 * Math.sin(t * 9), 0, -0.3); lanternUp(P, -1.7); return; } // the old hand gives the orders
        P.body.rotation.x = 0.28 + 0.05 * Math.sin(t * 6 + i);
        P.r.g.rotation.set(i === 4 && u > 0.3 ? -2.0 : -1.6, 0, 0.1); P.l.g.rotation.set(-1.6, 0, -0.1);
        legPose(P, 0, 0.45, 0.1); legPose(P, 1, -0.35, 0.35);
      });
    },
  },
  drain: {
    banner: null, bannerAt: say(0.3, 'Hold on!', 'The wall is gone!'), focus: [0, 1.2, WALL], fill: 1.9, work: hits([[0.24, 'crash'], [0.28, 'splash'], [0.42, 'splash']]),
    cam: (u) => { const s = u > 0.2 && u < 0.6 ? 0.05 * Math.sin(u * 170) : 0; return [[0.35 + s, 2.55 + s, WALL + 8.4 - 0.5 * u], [0, 1.0, WALL - 0.4], 60]; },
    play(B, t, u) {
      const o = own(B, (g) => ({ pool: pool(g), board: mesh(boxGeo(1.7, 1.2, 0.09), B.M.wood, g) }));
      setTo(B, ease(span(u, 0.2, 0.6)));
      const go = ease(span(u, 0.26, 0.85));
      o.pool.position.y = lerp(0.62, -0.05, go) + 0.03 * Math.sin(t * 9) * (1 - go);
      o.pool.visible = go < 1;
      o.board.position.set(0.05, lerp(1.4, 0.1, span(u, 0.22, 0.4)) - 0.2 * go, WALL + 0.42 - 6 * go * go);
      o.board.rotation.x = -1.4 * span(u, 0.22, 0.4); o.board.visible = go < 0.9;
      B.crew.forEach((P, i) => {
        const side = [-1.45, 1.45, -1.45, 1.45, -1.45][i], z = WALL + [1.4, 1.9, 2.9, 3.5, 4.4][i], to = ease(span(u, 0.18, 0.3));
        walkTo(P, lerp([-0.55, 0.35, -1.35, 1.1, 1.0][i], side, to), z, 0, -1, 0, 0);
        P.root.rotation.y = Math.PI + (side > 0 ? 0.5 : -0.5) * to; // hanging on to the timbers
        P.r.g.rotation.set(-1.7 * to, 0, side > 0 ? -0.6 : 0.4); P.l.g.rotation.set(-1.5 * to, 0, side > 0 ? -0.4 : 0.6);
        P.body.rotation.x = 0.25 * Math.sin(Math.PI * span(u, 0.25, 0.8));
      });
      dustAt(B.S, 9, t, 0, 0.4, WALL - 1.5, 0.5 * span(u, 0.3, 0.5) * (1 - span(u, 0.7, 1)), 1.6);
    },
  },
  glint: {
    banner: null, bannerAt: say(0.62, 'Old steps... and something golden', 'To be continued...'), focus: [0, -1.4, -22], fill: 1.1,
    cam: (u) => { const k = ease(span(u, 0.12, 0.9)); return [[0.95 - 0.55 * k, floorY(-16.5 - 2.2 * k) + 2.35 - 0.3 * k, -14.9 - 2.4 * k], [0, L() - 0.1 - 0.3 * k, -24.6 - 1.2 * k], 58]; },
    play(B, t, u) {
      const o = own(B, (g) => {
        const w = lake(g);
        for (let i = 0; i < 60; i++) { const c = mesh(cylGeo(0.09, 0.09, 0.03, 9), gold(), g, (rand01(3, 'gl', i) - 0.5) * 2.4, -DROP + 0.05, -26.4 + (rand01(3, 'gl', i, 1) - 0.5) * 3.6); c.rotation.set(rand01(3, 'gl', i, 2) - 0.5, 0, rand01(3, 'gl', i, 3) - 0.5); }
        const l = new THREE.PointLight('#ffc040', 0, 9, 1.4);
        l.position.set(0, -DROP + 0.55, -26);
        g.add(l);
        return { w, l };
      });
      setTo(B, 1);
      o.w.position.y = L() + 0.02 * Math.sin(t * 2);
      o.l.intensity = 26 * ease(span(u, 0.1, 0.4)) * (1 + 0.25 * Math.sin(t * 2.3) * Math.sin(t * 3.7));
      B.crew.forEach((P, i) => {
        const z = [-20.0, -19.6, -21.0, -20.8, -22.0][i];
        walkTo(P, i % 2 ? 0.85 : -0.9, z + 1.6 * (1 - ease(span(u, 0, 0.25))), 0, -1, t * 5 + i, u < 0.24 ? 0.35 : 0);
        lanternUp(P, -1.7);
        P.r.g.rotation.set(i === 2 && u > 0.35 ? -1.2 : -0.2, 0, 0);
        P.body.rotation.x = 0.14;
      });
    },
  },
});

// ------------------------------------------------------------------ day 2: the lake
const DAY2 = () => ({
  raft: {
    banner: 'They are building a raft', focus: [0, 1.2, WALL + 3], fill: 5, work: hits([[0.12, 'chop'], [0.3, 'chop'], [0.48, 'chop'], [0.66, 'chop'], [0.84, 'chop']]),
    cam: (u) => [[0.9 - 0.5 * u, 2.5, WALL - 0.9], [-0.05, 0.85, WALL + 3.2], 62],
    play(B, t) {
      own(B, (g) => { const r = raft(B.M); r.g.position.set(0, 0.42, WALL + 3.1); g.add(r.g); });
      setTo(B, 1);
      B.crew.forEach((P, i) => {
        const [x, z, h] = [[-1.45, 2.4, 1.57], [1.45, 2.6, -1.57], [-1.45, 3.7, 1.57], [1.45, 3.9, -1.57], [0.1, 5.3, Math.PI]][i];
        walkTo(P, x, WALL + z, Math.sin(h), Math.cos(h), 0, 0);
        if (i < 4) { dig(P, t, i * 0.33); P.r.g.rotation.x += 0.55; P.body.rotation.x = 0.35; } // hammering with the backs of their picks
        else { lanternUp(P, -2.0); P.r.g.rotation.set(-1.5, 0, 0.3 * Math.sin(t * 3)); }
      });
    },
  },
  launch: {
    banner: 'All aboard!', focus: [0, -1.4, -23], low: true, fill: 1.7, work: hits([[0.3, 'splash']]),
    cam: (u) => [[1.7 - 0.5 * u, L() + 1.9, -31.6 + 0.5 * u], [-0.05, L() + 0.95, -23.5], 58],
    play(B, t, u) {
      const o = own(B, (g) => { const r = raft(B.M); g.add(r.g); lake(g); return { r }; });
      setTo(B, 1);
      const slide = ease(span(u, 0, 0.3)), rz = lerp(-20.8, -25.2, slide), ry = Math.max(L(), floorY(rz) + 0.2);
      o.r.g.position.set(0, lerp(ry + 0.25, L(), span(u, 0.22, 0.32)) + 0.03 * Math.sin(t * 2.4), rz);
      o.r.g.rotation.x = -0.29 * (1 - span(u, 0.2, 0.32));
      B.crew.forEach((P, i) => {
        const on = ease(span(u, 0.36 + i * 0.09, 0.48 + i * 0.09)), [dx, dz] = SEATS[i];
        const z0 = lerp(-17.8, -21.8, slide) + Math.floor(i / 2) * 0.9;
        walkTo(P, lerp(i % 2 ? 0.65 : -0.65, dx, on), lerp(z0, rz + dz, on), 0, -1, t * 7 + i, slide < 1 || (on > 0 && on < 1) ? 0.4 : 0);
        P.root.position.y = lerp(floorY(z0), L() + 0.34, on) + 0.3 * Math.sin(Math.PI * on);
        lanternUp(P, -1.3);
        if (on >= 1) { P.r.g.rotation.set(-0.4, 0, -0.9 + 0.4 * Math.sin(t * 5 + i)); P.l.g.rotation.z = 0.5; } // arms out: it rocks
      });
    },
  },
  lake: {
    banner: 'A lake under the kingdom!', focus: [0, L() + 1, CAV], fill: 7, low: true,
    cam: (u) => [[2.9 - 1.2 * u, L() + 1.0 + 0.5 * u, -41.6], [-0.1, L() + 1.5, -33], 62],
    play(B, t, u) {
      const o = own(B, (g) => { const r = raft(B.M), p = mesh(cylGeo(0.03, 0.03, 3.4, 6), B.M.woodDark, g); g.add(r.g); lake(g); return { r, p }; });
      setTo(B, 1);
      const z = lerp(-28.5, -35.5, u), y = L() + 0.03 * Math.sin(t * 2.4);
      o.r.g.position.set(0, y, z);
      aboard(B, 0, y, z, t);
      const G = B.crew[4];
      o.p.position.set(0.55, y + 0.75, z + 1.5); o.p.rotation.set(0.35 + 0.2 * Math.sin(t * 2.6), 0, 0.06);
      if (G) G.r.g.rotation.set(-1.1 + 0.3 * Math.sin(t * 2.6), 0, -0.2);
      B.crew.slice(0, 4).forEach((P, i) => { P.root.rotation.y = Math.PI + 0.5 * Math.sin(t * 0.9 + i * 1.7); if (i === 3) P.r.g.rotation.set(-2.7, 0, 0.3); });
    },
  },
  bump: {
    banner: null, bannerAt: say(0.36, 'It is so quiet down here...', 'The raft is breaking!'), focus: [0, L() + 1, CAV - 3], fill: 6, work: hits([[0.33, 'crash'], [0.36, 'splash'], [0.56, 'splash'], [0.64, 'splash']]),
    cam: (u) => { const s = u > 0.33 && u < 0.5 ? 0.07 * Math.sin(u * 150) : 0; return [[-4.4 + s, L() + 2.0 + s, CAV + 2.4], [0.9 + 0.9 * u, L() + 0.8, CAV - 2.6], 64]; },
    play(B, t, u) {
      const o = own(B, (g) => { const r = raft(B.M); g.add(r.g); lake(g); stoneKing(B.M, g, -0.9, CAV - 4.2); island(B.M, g); return { r }; });
      setTo(B, 1);
      const HIT = 0.33, k = ease(span(u, 0, HIT)), z = lerp(CAV + 2.2, CAV - 2.0, k), brk = span(u, HIT + 0.04, 1), I = ISLE();
      o.r.g.position.set(0, L() + 0.03 * Math.sin(t * 2.4) - 0.1 * brk, z);
      o.r.g.rotation.x = 0.16 * Math.sin(Math.PI * span(u, HIT, HIT + 0.14));
      o.r.logs.forEach((l, i) => { l.position.x = (-0.9 + i * 0.3) * (1 + 2.2 * ease(brk)); l.rotation.y = (i - 3) * 0.16 * brk; });
      aboard(B, 0, L(), z, t, u > HIT ? 0.08 : 0.02);
      B.crew.forEach((P, i) => {
        if (u <= HIT) return;
        const jump = span(u, 0.42 + i * 0.07, 0.58 + i * 0.07), a = -2.6 + i * 1.15, x1 = I.x + Math.cos(a) * 1.05, z1 = I.z + Math.sin(a) * 1.05, p = P.root.position;
        if (jump > 0) {
          p.set(lerp(p.x, x1, jump), lerp(L() + 0.34, I.y, jump) + 1.3 * Math.sin(Math.PI * jump), lerp(p.z, z1, jump));
          if (jump < 1) { P.root.rotation.y = Math.atan2(x1, z1 - z); legPose(P, 0, -0.9, 0.7); legPose(P, 1, 0.7, 0.4); }
          else P.root.rotation.y = Math.atan2(-x1, z - z1); // round, to see it go
        }
        P.r.g.rotation.set(-2.7, 0, 0.5 + 0.3 * Math.sin(t * 11 + i)); P.l.g.rotation.set(-2.2, 0, 0.6);
      });
    },
  },
  island: {
    banner: null, bannerAt: say(0.6, 'No raft. No way back.', 'To be continued...'), focus: [ISLE().x, ISLE().y + 1, ISLE().z], fill: 6,
    cam: (u) => { const k = ease(span(u, 0.35, 1)), I = ISLE(); return [[I.x - 4.6 - 1.0 * k, I.y + 1.6 + 1.9 * k, I.z + 5.4 + 1.6 * k], [I.x, I.y + 0.75, I.z], 56]; },
    play(B, t, u) {
      const o = own(B, (g) => { const r = raft(B.M); g.add(r.g); lake(g); island(B.M, g); r.logs.forEach((l, i) => { l.position.x *= 3.4; l.rotation.y = (i - 3) * 0.3; }); return { r }; });
      setTo(B, 1);
      const I = ISLE();
      o.r.g.position.set(-2.6 - 2.4 * u, L() - 0.12, CAV + 1.5 + 1.5 * u); // the logs drifting off
      B.crew.forEach((P, i) => {
        const a = 0.35 + i * 0.72;
        P.root.position.set(I.x + Math.cos(a) * 1.12, I.y, I.z + Math.sin(a) * 1.0);
        P.root.rotation.y = Math.PI / 2 - a; // their backs to the chest: nobody has seen it
        P.body.rotation.set(0, 0, 0.03 * Math.sin(t * 16 + i)); // shivering
        for (const l of P.legs) l.rotation.x = 0;
        lanternUp(P, -1.4);
        P.r.g.rotation.set(i === 1 ? -2.4 : i === 3 ? -1.4 : -0.25, 0, i === 1 ? 0.7 : 0);
      });
    },
  },
});

// ------------------------------------------------------------------ day 3: the bed of the lake
/** Someone on the island at angle a, r from its middle, facing it. */
const round = (P, a, r) => { const I = ISLE(); P.root.position.set(I.x + Math.cos(a) * r, I.y, I.z + Math.sin(a) * r); P.root.rotation.y = -Math.PI / 2 - a; P.body.rotation.set(0, 0, 0); for (const l of P.legs) l.rotation.x = 0; if (P.pick) P.pick.visible = false; };
const DAY3 = () => ({
  boot: {
    banner: null, bannerAt: say(0.52, 'A chest! On the island!', 'One... old... boot.'), focus: [ISLE().x, ISLE().y + 0.8, ISLE().z], fill: 1.5, work: hits([[0.3, 'chop']]),
    cam: (u) => { const I = ISLE(); return [[I.x + 0.5, I.y + 2.15, I.z - 3.0 + 0.3 * u], [I.x, I.y + 1.0, I.z + 0.5], 60]; },
    play(B, t, u) {
      const o = own(B, (g) => { lake(g); const b = boot(), f = new THREE.PointLight('#ffd9a0', 26, 9, 1.4); g.add(b); f.position.set(ISLE().x + 1.2, ISLE().y + 2.4, ISLE().z - 3); g.add(f); for (const P of B.crew) P.root.traverse((l) => { if (l.isPointLight) l.intensity *= 0.3; }); return { i: island(B.M, g), b }; });
      setTo(B, 1);
      o.i.chest.rotation.y = Math.PI; // its front to the camera
      o.i.lid(ease(span(u, 0.25, 0.42)));
      const up = ease(span(u, 0.48, 0.62));
      B.crew.forEach((P, i) => {
        round(P, [0.7, 1.55, 2.4, -0.15, 3.3][i], i > 2 ? 1.3 : 1.2);
        lanternUp(P, -1.3);
        P.r.g.rotation.set(u < 0.25 ? -0.9 : u < 0.48 ? -2.5 : -0.2, 0, u < 0.48 ? 0.2 : 0);
        P.body.rotation.x = u < 0.45 ? 0.2 : 0;
      });
      const H = B.crew[1] || B.crew[0];
      H.r.g.rotation.set(lerp(-0.9, -2.3, up), 0, 0.1);
      o.b.visible = up > 0;
      o.b.position.copy(handOf(B, H.r.hand)).add(new THREE.Vector3(0, -0.32, -0.02));
      o.b.rotation.set(0, Math.PI / 2 + 0.5 * Math.sin(t * 2), 0);
    },
  },
  ring: {
    banner: null, bannerAt: say(0.46, 'What is this ring for?', 'The lake is running dry!'), focus: [ISLE().x, ISLE().y + 0.8, ISLE().z], fill: 9, work: hits([[0.45, 'ram'], [0.5, 'splash'], [0.6, 'splash']]),
    cam: (u) => { const k = ease(span(u, 0.4, 0.9)), I = ISLE(); return [[I.x - 3.4 - 1.4 * k, I.y + 2.0 + 0.8 * k, I.z + 3.6 + 1.4 * k], [I.x - 0.5 * k, I.y + 0.6 - 0.8 * k, I.z + 0.6 * k], 60]; },
    play(B, t, u) {
      const o = own(B, (g) => {
        const w = lake(g), i = island(B.M, g), r = new THREE.Group();
        mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 20), B.M.iron, r);
        g.add(r);
        goldBed(g, 11);
        return { w, i, r, c: mesh(cylGeo(0.03, 0.03, 1, 6), B.M.iron, g) };
      });
      setTo(B, 1);
      const I = ISLE();
      o.i.lid(1);
      const aside = ease(span(u, 0, 0.12)), pop = ease(span(u, 0.42, 0.47)), low = ease(span(u, 0.48, 1));
      o.i.chest.position.set(I.x + 1.05 * aside, I.y, I.z - 0.75 * aside); o.i.chest.rotation.y = 0.5 * aside;
      o.w.position.y = lerp(L(), -DROP - 0.1, low) + 0.03 * Math.sin(t * 6) * (1 - low);
      const h = 0.75 + 0.03 * Math.sin(t * 9) + 0.35 * pop;
      o.r.position.set(I.x, I.y + h, I.z); o.c.position.set(I.x, I.y + h / 2 - 0.1, I.z); o.c.scale.y = h - 0.15;
      B.crew.forEach((P, i) => {
        round(P, [0.5, 1.75, 3.0, 4.2, 5.4][i], 0.98);
        const heave = 0.5 + 0.5 * Math.sin(t * 5);
        if (u < 0.45) { P.body.rotation.x = 0.35 - 0.35 * heave; P.r.g.rotation.set(-1.05, 0, -0.15); P.l.g.rotation.set(-1.05, 0, 0.15); }
        else { P.root.rotation.y = lerp(P.root.rotation.y, -0.5, ease(span(u, 0.5, 0.6))); P.r.g.rotation.set(-1.4 - 1.2 * span(u, 0.7, 0.8), 0, 0); lanternUp(P, -1.5); P.body.rotation.x = 0.12; }
      });
    },
  },
  bed: {
    banner: 'The gold was under the water!', focus: [0, -DROP + 1, CAV], fill: 18, work: hits([[0.3, 'clang'], [0.55, 'clang'], [0.8, 'clang']]),
    cam: (u) => [[3.4 - 2.4 * u, -DROP + 1.5 + 0.5 * u, CAV + 8.4 - 1.2 * u], [-0.2, -DROP + 0.75, CAV + 0.8], 60],
    play(B, t) {
      const o = own(B, (g) => {
        goldBed(g, 11);
        const b = boot(), l = new THREE.PointLight('#ffc040', 24, 12, 1.4);
        g.add(b);
        l.position.set(0, -DROP + 1.3, CAV + 2);
        g.add(l);
        const f = new THREE.PointLight('#ffd79a', 30, 14, 1.4); // on their faces
        f.position.set(1.5, -DROP + 2.4, CAV + 6.5);
        g.add(f);
        return { b, coins: Array.from({ length: 14 }, () => mesh(cylGeo(0.07, 0.07, 0.025, 9), gold(), g)) };
      });
      setTo(B, 1);
      const X = [[-1.9, CAV + 2.6], [1.7, CAV + 2.0], [-0.1, CAV + 3.0], [3.1, CAV + 0.6], [-3.4, CAV + 1.2]];
      B.crew.forEach((P, i) => {
        P.root.position.set(X[i][0], -DROP + (i === 1 || i === 3 ? 0.25 * Math.abs(Math.sin(t * 7 + i)) : 0), X[i][1]);
        P.root.rotation.y = 0.3 * Math.sin(i * 2.1);
        P.body.rotation.set(0, 0, 0);
        for (const l of P.legs) l.rotation.x = 0;
        P.lantern.lantern.visible = false; if (P.pick) P.pick.visible = false;
        const a = Math.sin(t * 8 + i);
        P.r.g.rotation.set(-2.7 + 0.25 * a, 0, -0.3); P.l.g.rotation.set(-2.6 - 0.25 * a, 0, 0.3);
      });
      // the one in the middle pours the gold out of the boot, over and over
      const H = B.crew[2] || B.crew[0];
      H.root.rotation.y = 0.2;
      H.r.g.rotation.set(-1.9, 0, -0.25); H.l.g.rotation.set(-1.2, 0, 0.2);
      const p = handOf(B, H.r.hand);
      o.b.position.copy(p).add(new THREE.Vector3(0, 0.05, 0.05)); o.b.rotation.set(2.5, 0.2, 0);
      o.coins.forEach((c, i) => { const s = (t * 1.3 + i / 14) % 1; c.position.set(p.x + 0.05 * Math.sin(i * 5), p.y - 0.05 - 1.4 * s * s, p.z + 0.12 + 0.1 * s); c.rotation.set(t * 9 + i, i, 0); });
    },
  },
});

/** Day 3, last shot: a handcart heaped with wet gold through the market square, the guard on top with the boot on a pole. */
function homeCart(args) {
  const { story, M, buildings, seed } = args;
  const st = stage(buildings);
  if (!st) return null;
  const { group } = st;
  group.visible = false;
  const crew = crewOf(M, story, group);
  for (const P of crew) { P.lantern.lantern.visible = false; if (P.pick) P.pick.visible = false; }
  const cart = new THREE.Group();
  group.add(cart);
  mesh(boxGeo(2.3, 0.14, 1.3), M.wood, cart, 0, 0.75, 0);
  for (const s of [-1, 1]) mesh(boxGeo(2.3, 0.4, 0.08), M.wood, cart, 0, 0.98, s * 0.62);
  for (const s of [-1, 1]) mesh(boxGeo(0.08, 0.4, 1.3), M.wood, cart, s * 1.12, 0.98, 0);
  const wheels = [-1, 1].map((s) => {
    const w = new THREE.Group();
    w.position.set(0, 0.5, s * 0.78);
    mesh(new THREE.TorusGeometry(0.46, 0.06, 6, 20), M.woodDark, w);
    for (let k = 0; k < 4; k++) mesh(boxGeo(0.05, 0.9, 0.05), M.woodDark, w).rotation.z = k * Math.PI / 4;
    cart.add(w);
    return w;
  });
  for (const s of [-1, 1]) mesh(boxGeo(1.9, 0.08, 0.08), M.woodDark, cart, 2.0, 0.78, s * 0.42);
  mesh(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.02, 0.5, 0.55), gold(), cart, 0, 1.05, 0);
  for (let i = 0; i < 70; i++) {
    const r = (k) => rand01(seed, 'hc', i, k), a = r(0) * 6.28, d = Math.sqrt(r(1));
    const c = mesh(cylGeo(0.08, 0.08, 0.03, 9), gold(), cart, Math.cos(a) * d, 1.08 + 0.5 * Math.sqrt(1 - d * d), Math.sin(a) * d * 0.55);
    c.rotation.set(r(2) - 0.5, 0, r(3) - 0.5);
  }
  const pole = new THREE.Group(), b = boot();
  mesh(cylGeo(0.025, 0.025, 1.7, 6), M.woodDark, pole, 0, 0.85, 0);
  b.position.y = 1.65; b.rotation.y = 0.5; b.scale.setScalar(1.35);
  pole.add(b);
  cart.add(pole);
  const FOLK = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d', '#7b6a43'];
  const crowd = Array.from({ length: 13 }, (_, i) => {
    const c = story.crowd?.[i] || null, P = castPerson(M, c ? JOBS[c.job]?.color || FOLK[i % 6] : FOLK[i % 6], c);
    P.c = c; P.ph = rand01(seed, 'hcrowd', i) * 6;
    P.root.position.set(-6 + (i % 7) * 1.7 + (i >= 7 ? 0.8 : 0), 0, -0.6 - (i >= 7 ? 1.1 : 0));
    group.add(P.root);
    return P;
  });
  const labels = [...crew, ...crowd.slice(0, 3)].filter((P) => P.c?.name).map((P) => ({ P, ...castTag(P.c) })), tmp = new THREE.Vector3();
  return {
    group, labels, banner: null, phase: 0.3, focus: st.toWorld(0, 1.2, 2),
    bannerAt: say(0.55, `${Number(story.coins || 500).toLocaleString('en-US')} gold coins for the kingdom!`, 'And one old boot.'),
    cam(u) { return { pos: st.toWorld(4.2 - 2.2 * u, 2.3, 8.2), look: st.toWorld(-2.0 + 3.4 * u, 1.45, 1.6) }; },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.05 && t <= t1 + 0.05;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0)), cx = -4.4 + 6.4 * u;
      cart.position.set(cx, 0.02 * Math.abs(Math.sin(cx * 5)), 2.2);
      for (const w of wheels) w.rotation.z = -cx / 0.5;
      crew.forEach((P, i) => {
        P.body.rotation.set(0, 0, 0);
        P.root.rotation.y = Math.PI / 2;
        if (i === 4) { // up on the gold, the boot held high for all to see
          P.root.position.set(cx - 0.1, 1.08, 2.2); P.root.rotation.y = 0.25;
          P.legs.forEach((l, j) => legPose(P, j, -1.35, 0.9 + 0.1 * j, 0.2));
          P.r.g.rotation.set(-1.5, 0, -0.35); P.l.g.rotation.set(-2.7, 0, 0.4 + 0.25 * Math.sin(t * 8));
          return;
        }
        P.root.position.set(cx + (i < 2 ? 2.6 : -1.75), 0, 2.2 + (i % 2 ? 0.42 : -0.42) * (i < 2 ? 1.7 : 1));
        stride(P, cx * 3 + i, 0.4, { arms: false });
        P.body.rotation.x = 0.12;
        P.r.g.rotation.set(i < 2 ? -0.35 : -1.25, 0, 0); P.l.g.rotation.set(i < 2 ? -0.35 : -1.25, 0, 0);
      });
      pole.position.set(-0.42, 1.5, 0.42); pole.rotation.set(0.1, 0, 0.05 * Math.sin(t * 5));
      crowd.forEach((P, i) => { const c = Math.sin(t * 10 + P.ph); P.r.g.rotation.set(u > 0.55 && i % 3 === 0 ? -1.5 : -2.6 + 0.3 * c, 0, -0.2); P.l.g.rotation.set(i % 2 ? -2.4 - 0.3 * c : -0.2, 0, 0.2); });
      group.updateMatrixWorld(true);
      for (const l of labels) l.pos.copy(l.P.root.getWorldPosition(tmp)).setY(tmp.y + 2.3);
    },
  };
}

const DAYS = { breach: DAY1, tunnel: DAY2, gold: DAY3 };
/** One shot of the treasure under the lake. */
export function lakeShot(args) {
  const { step, shot: name } = args.story;
  if (name === 'homecart') return homeCart(args);
  const def = DAYS[step]?.()[name];
  return def ? shot(args, def) : null;
}
