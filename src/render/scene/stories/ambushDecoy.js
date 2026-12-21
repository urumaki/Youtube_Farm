// The ambush in the forest the second time (owner 2026-12-21: "the guards have learned"; `story.decoy`, src/sim/stories.js).
// Day 1: the kingdom's cart on the path with nobody round it; six guards (and a hen) are squeezed under the canvas; the
// bandits leap out of the bushes, creep up to it, and the canvas flies off: "Surprise!"; they run, and leave their tracks into
// the dark woods: "To be continued...". Day 2: the guards follow the tracks on tiptoe to the bandits' den, at supper by the
// fire among all they ever stole; with the cavalry they close a ring round it; clubs down, hands up, and the goods ride home.
// Nobody is hurt. The forest, the cart and the people are ambush.js's.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { BANDIT } from '../outfits.js';
import { rig, toolGeo, nod } from '../work.js';
import { stride, torch, flicker, bonfire, castTag, ease, clamp01, legPose } from './common.js';
import { gallop } from './joust.js';
import { frame, CLEARING, cart, placeCart, guard, bandit, onPath, at, tags, placeTags, rider, tagsRiders, placeRiderTags, pathX, slope } from './ambush.js';
import { lootHeap } from './raidTrap.js';

const lerp = THREE.MathUtils.lerp;
const span = (u, a, b) => clamp01((u - a) / (b - a));
const six = (list) => (list || []).slice(0, 6).concat(Array(6).fill(null)).slice(0, 6);
const legs = (P, hip, knee) => { legPose(P, 0, hip, knee); legPose(P, 1, hip, knee); };
const NONE = { strikeTimes: () => [], sound: null };
/** The clearing's middle (read when a shot is built: ambush.js loads after this file). */
const mid = () => [CLEARING.x, CLEARING.z];

/** The hen that came with the cart: white, a red comb; peck(t, wild) keeps the head and the wings going. */
function hen() {
  const g = new THREE.Group(), head = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#efe9da', roughness: 0.9 }), red = new THREE.MeshStandardMaterial({ color: '#c8322a' }), beak = new THREE.MeshStandardMaterial({ color: '#e0a030' });
  const add = (geo, mat, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  add(new THREE.SphereGeometry(0.17, 12, 9).scale(0.85, 0.85, 1.15), white, 0, 0.17, 0);
  add(new THREE.ConeGeometry(0.1, 0.24, 7).rotateX(-0.9), white, 0, 0.29, -0.19);
  const wings = [-1, 1].map((s) => add(new THREE.SphereGeometry(0.12, 8, 6).scale(0.3, 0.7, 1.1), white, s * 0.15, 0.19, -0.02));
  head.position.set(0, 0.28, 0.13);
  g.add(head);
  add(new THREE.SphereGeometry(0.08, 10, 8), white, 0, 0.09, 0, head);
  add(boxGeo(0.02, 0.07, 0.1), red, 0, 0.18, 0, head);
  add(new THREE.ConeGeometry(0.025, 0.08, 6).rotateX(Math.PI / 2), beak, 0, 0.09, 0.1, head);
  return { g, peck(t, wild = 0) { head.rotation.set(0.15 * Math.sin(t * 7), 0.6 * Math.sin(t * 2.3), 0); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * wild * (0.9 + 0.6 * Math.sin(t * 30)); }); } };
}

/** The cart on the path, two merchants on the box who look far too innocent, nobody round it. */
export function aloneShot(args) {
  const { story, M } = args, F = frame(args), C = cart(M, story);
  F.group.add(C.g);
  const labels = tags(C.men, () => 'Merchant'), s0 = -48, s1 = -39;
  let last = null;
  return {
    group: F.group, labels, banner: 'Not one guard?', phase: 0.2, fog: 0.006, low: true, focus: F.W(pathX(s0), 1.5, s0),
    cam(u) { const s = lerp(s0, s1, u); return { pos: F.W(pathX(s + 7) + 3.0 - 0.6 * u, 1.7, s + 9.5 - 1.5 * u), look: F.W(pathX(s + 1), 1.7, s + 1), fov: 56 }; },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      F.show(on);
      if (!on) { last = null; return; }
      const s = lerp(s0, s1, (t - t0) / (t1 - t0));
      placeCart(F, C, s);
      C.step(last === null ? 0 : s - last, t, 0.35);
      last = s;
      // the canvas bulges now and then: somebody in there is sitting badly
      const k = Math.max(0, Math.sin(t * 2.2)) ** 6;
      C.top.scale.set(1 + 0.07 * k, 1 + 0.05 * k, 1);
      C.men.forEach((P, i) => { P.r.g.rotation.set(-0.9, 0, -0.1); P.l.g.rotation.set(-0.9, 0, 0.1); P.body.rotation.y = 0.5 * Math.sin(t * 1.6 + i * 2); nod(P, -0.12); }); // whistling, looking up and about
      placeTags(labels);
    },
  };
}

/** Inside, under the canvas: three guards a side, knee to knee, swords between them, the hen on somebody's helmet. */
export function squeezeShot(args) {
  const { story, M } = args, F = frame(args), Z = -46;
  const g = new THREE.Group();
  g.position.set(pathX(Z), F.ground(pathX(Z), Z) + 0.9, Z);
  F.group.add(g);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };
  const canvas = new THREE.MeshStandardMaterial({ color: '#d9cba8', roughness: 1, side: THREE.DoubleSide, emissive: '#6b5a38', emissiveIntensity: 0.2 });
  add(boxGeo(2.5, 0.1, 5), M.wood, 0, -0.05, 0);
  for (const s of [-1, 1]) { add(boxGeo(0.08, 1.05, 5), M.woodDark, s * 1.22, 0.48, 0); add(boxGeo(0.5, 0.45, 4.4), M.woodDark, s * 0.92, 0.2, -0.2); }
  add(new THREE.CylinderGeometry(1.24, 1.24, 5, 22, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), canvas, 0, 0.98, 0);
  for (const z of [-2.4, -1.2, 0, 1.2, 2.4]) add(new THREE.TorusGeometry(1.2, 0.04, 6, 18, Math.PI), M.woodDark, 0, 0.98, z);
  const G = six(story.guards).map((c, i) => {
    const P = rig(M, c ? JOBS[c.job]?.color || JOBS.guard.color : JOBS.guard.color, { seated: true }), s = i % 2 ? 1 : -1;
    P.c = c; P.s = s; P.z = 1.0 - Math.floor(i / 2) * 1.15;
    P.root.position.set(s * 0.64, 0, P.z);
    P.root.rotation.y = -s * (Math.PI / 2 - 0.35);
    P.r.hand.add(toolGeo('sword', M));
    g.add(P.root);
    return P;
  });
  const H = hen();
  g.add(H.g);
  const light = new THREE.PointLight('#ffe2b0', 6, 12, 1.6);
  light.position.set(0, 1.0, 3.6);
  g.add(light);
  const labels = tags(G);
  return {
    group: F.group, labels, banner: 'Oh. There they are.', phase: 0.2, low: true, interior: true, focus: F.W(pathX(Z), 1.6, Z),
    cam(u) { return { pos: F.W(pathX(Z) + 0.12 * Math.sin(u * 5), 2.35, Z + 5.1 - 0.5 * u), look: F.W(pathX(Z), 1.95, Z), fov: 50 }; },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      F.show(on);
      if (!on) return;
      const T = t - t0, jolt = [1.3, 3.1].reduce((s, b) => s + (T > b ? Math.exp(-(T - b) * 5) * Math.abs(Math.sin((T - b) * 11)) : 0), 0); // a stone under the wheel
      g.rotation.z = 0.025 * Math.sin(t * 3.1);
      G.forEach((P, i) => {
        P.root.position.y = 0.16 * jolt;
        P.body.rotation.set(0.1 + 0.05 * Math.sin(t * 3 + i), 0, 0.09 * Math.sin(t * 3.1 + i) - P.s * 0.12 * jolt);
        P.r.g.rotation.set(-0.75, 0, -0.1); P.l.g.rotation.set(-0.7, 0, 0.1);
        nod(P, 0.05);
      });
      // the first on the right: a finger on the lips; the one across from him tries to get the hen off his helmet
      if (T > 2.2) { const P = G[1]; P.l.g.rotation.set(-2.3, 0, -0.5); if (P.l.elbow) P.l.elbow.rotation.x = -0.7; P.root.rotation.y = -0.3; }
      const P = G[0], k = Math.max(0, Math.sin(T * 1.9));
      P.l.g.rotation.set(-0.7 - 1.9 * k, 0, 0.35);
      H.g.position.set(P.root.position.x + 0.05, 1.63 + 0.16 * jolt + 0.05 * k, P.z);
      H.g.rotation.y = 0.5;
      H.peck(t, clamp01(jolt * 1.5 + 0.4 * k));
      placeTags(labels, 1.95);
    },
  };
}

/** The bandits round the cart, a hand on the canvas... and it flies off: six guards, swords up. */
export function surpriseShot(args) {
  const { story, M } = args, F = frame(args), C = cart(M, story), [, ZF] = mid();
  F.group.add(C.g);
  placeCart(F, C, ZF);
  C.chests.visible = false;
  const G = six(story.guards).map((c) => guard(M, c));
  for (const P of G) C.g.add(P.root);
  const H = hen();
  C.g.add(H.g);
  const n = 9, B = Array.from({ length: n }, () => bandit(M));
  for (const P of B) F.group.add(P.root);
  const labels = tags(G), UP = 0.42; // the canvas goes
  return {
    group: F.group, labels, phase: 0.22, fog: 0.005, low: true, focus: F.W(pathX(ZF), 1.6, ZF),
    banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < UP ? 'Easy gold!' : 'SURPRISE!'),
    work: { ...NONE, hits: (t0, t1) => [[t0 + UP * (t1 - t0), 'chop'], ...[0.5, 0.56, 0.64].map((k) => [t0 + k * (t1 - t0), 'clang'])] },
    cam(u) { const k = ease(span(u, 0.3, 1)); return { pos: F.W(pathX(ZF) + 5.6 - 0.4 * k, 2.3 + 0.6 * k, ZF - 6.4 - 0.4 * k), look: F.W(pathX(ZF), 1.6 + 0.35 * k, ZF - 0.5), fov: 56 }; },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      F.show(on);
      if (!on) return;
      const u = (t - t0) / (t1 - t0), fly = span(u, UP, UP + 0.3), up = ease(span(u, UP, UP + 0.1));
      placeCart(F, C, ZF);
      C.step(0, t, 0);
      C.top.visible = fly < 1;
      C.top.position.set(-3.4 * fly, 5.5 * fly * (1.4 - fly), -1.2 * fly);
      C.top.rotation.set(0.6 * fly, 0, 1.9 * fly);
      C.men.forEach((P, i) => { P.r.g.rotation.set(up ? -2.6 : -0.9, 0, -0.1); P.l.g.rotation.set(up ? -2.5 : -0.9, 0, 0.1); P.body.rotation.y = up * (i ? 0.7 : -0.7); });
      G.forEach((P, i) => {
        // in the cart's bed, back to back: ducked under the canvas, then up
        const s = i % 2 ? 1 : -1;
        P.root.position.set(s * 0.45, 1.33 - 0.25 * (1 - up) + 0.09 * up * Math.abs(Math.sin(t * 8 + i)), 0.85 - Math.floor(i / 2) * 1.05);
        P.root.rotation.y = s * (Math.PI / 2 + (Math.floor(i / 2) - 1) * 0.5);
        P.root.visible = u > UP - 0.02;
        legs(P, -1.0 * (1 - up), 1.9 * (1 - up));
        P.r.g.rotation.set(lerp(-0.5, -2.8 + 0.2 * Math.sin(t * 9 + i), up), 0, -0.1);
        P.l.g.rotation.set(lerp(-0.5, -1.2, up), 0, 0.3);
        nod(P, 0);
      });
      const hop = clamp01((u - UP) / 0.35);
      H.g.position.set(0.2 + 1.6 * hop, 1.5 + 1.9 * Math.sin(Math.PI * clamp01(hop * 0.85)), -1.4 - 1.6 * hop);
      H.g.rotation.y = 2.4; H.g.visible = u > UP;
      H.peck(t, 1);
      B.forEach((P, i) => {
        // creeping up on tiptoe from all sides; then a jump back, clubs dropped, hands in the air
        const a = (i / n) * Math.PI * 2 + 0.6, r = lerp(6.2, 3.1, ease(span(u, 0, UP - 0.05))) + 1.6 * ease(span(u, UP + 0.03, UP + 0.16));
        at(F, P, pathX(ZF) + Math.sin(a) * r * 0.85, ZF + Math.cos(a) * r * 1.15, pathX(ZF), ZF);
        stride(P, t * 4 + i, up ? 0.06 : 0.35, { arms: false });
        P.club.visible = u < UP + 0.06;
        P.body.rotation.set(up ? -0.2 : 0.3, 0, 0);
        P.root.position.y += 0.5 * Math.sin(Math.PI * span(u, UP + 0.02, UP + 0.16));
        P.r.g.rotation.set(lerp(-1.6, -2.85 + 0.15 * Math.sin(t * 16 + i), up), 0, lerp(0.2, -0.3, up));
        P.l.g.rotation.set(lerp(-1.1, -2.85 + 0.15 * Math.cos(t * 15 + i), up), 0, 0.3);
      });
      placeTags(labels);
    },
  };
}

/** The bandits run back into the trees on every side, two straight into each other; the guards wave them goodbye. */
export function scatterShot(args) {
  const { story, M, seed } = args, F = frame(args), C = cart(M, story), [CX, ZF] = mid();
  F.group.add(C.g);
  C.top.visible = false; C.chests.visible = false;
  const G = six(story.guards).map((c) => guard(M, c)), n = Math.min(18, story.bandits || 14);
  for (const P of G) F.group.add(P.root);
  const B = Array.from({ length: n }, () => bandit(M));
  for (const P of B) F.group.add(P.root);
  const H = hen();
  F.group.add(H.g);
  const labels = tags(G);
  return {
    group: F.group, labels, phase: 0.24, fog: 0.005, banner: 'Run!', focus: F.W(CX, 1.4, ZF),
    work: { ...NONE, hits: (t0, t1) => [[t0 + 0.42 * (t1 - t0), 'chop']] },
    cam(u) { const a = 2.5 + 0.35 * u; return { pos: F.W(CX + Math.sin(a) * 9.5, 6.2, ZF + Math.cos(a) * 9.5), look: F.W(CX, 1.0, ZF + 0.6), fov: 58 }; },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      F.show(on);
      if (!on) return;
      const u = (t - t0) / (t1 - t0);
      placeCart(F, C, ZF);
      C.step(0, t, 0);
      C.men.forEach((P, i) => { P.r.g.rotation.set(-2.7 + 0.2 * Math.sin(t * 8 + i), 0, -0.1); P.l.g.rotation.set(-0.6, 0, 0.1); });
      G.forEach((P, i) => {
        // two stay up in the cart, four are down on the ground a few steps after them
        const s = i % 2 ? 1 : -1;
        if (i >= 4) { P.root.position.set(pathX(ZF) + s * 0.4, F.ground(CX, ZF) + 1.33 + 0.1 * Math.abs(Math.sin(t * 8 + i)), ZF - 0.4); P.root.rotation.y = s * 1.2 + Math.PI; }
        else { const a = i * (Math.PI / 2), r = lerp(1.9, 4.4, ease(span(u, 0, 0.5))); at(F, P, CX + Math.sin(a) * r, ZF + Math.cos(a) * r, CX + Math.sin(a) * 30, ZF + Math.cos(a) * 30); stride(P, t * 8 + i, u < 0.5 ? 0.5 : 0.03, { arms: false }); }
        P.r.g.rotation.set(-2.75 + 0.25 * Math.sin(t * 9 + i), 0, -0.1);
        P.l.g.rotation.set(i % 2 ? -0.5 : -1.1, 0, 0.3);
        nod(P, 0);
      });
      B.forEach((P, i) => {
        const a = (i / n) * Math.PI * 2 + 0.25 + rand01(seed, 'dscat', i) * 0.2, go = ease(span(u, 0.02 * (i % 4), 0.95)), r = lerp(4.6 + (i % 2), 21, go);
        if (i < 2) {
          // these two: head to head, sat down on the grass, up again and off the other way
          const s = i ? 1 : -1, hit = span(u, 0.42, 0.5), off = ease(span(u, 0.68, 1)), d = s * (lerp(4.5, 0.42, ease(span(u, 0, 0.42))) + 0.4 * hit + 9 * off), mx = CX + 2.9, mz = ZF - 3.0, x = mx + 0.8 * d, z = mz + 0.6 * d;
          at(F, P, x, z, off > 0 ? mx + s * 30 : mx, off > 0 ? mz + s * 22 : mz);
          stride(P, t * 11 + i, u < 0.42 || off > 0.02 ? 0.7 : 0, { arms: off <= 0 });
          if (hit > 0 && off <= 0) { P.root.position.y -= 0.42 * hit; legs(P, -1.45 * hit, 0.3 * hit); P.body.rotation.x = -0.15; P.l.g.rotation.set(-2.6, 0, -0.35); P.r.g.rotation.set(-0.4, 0, -0.5); }
        } else {
          at(F, P, CX + Math.sin(a) * r, ZF + Math.cos(a) * r, CX + Math.sin(a) * 40, ZF + Math.cos(a) * 40);
          stride(P, t * 11 + i, 0.7);
          P.r.g.rotation.set(-2.6 + 0.4 * Math.sin(t * 9 + i), 0, -0.4); P.l.g.rotation.set(-2.6 + 0.4 * Math.cos(t * 9 + i), 0, 0.4);
        }
        P.club.visible = false;
      });
      // the hen after one of them
      const a = (2 / n) * Math.PI * 2 + 0.25, r = lerp(3, 12, ease(u)), hx = CX + Math.sin(a) * r, hz = ZF + Math.cos(a) * r;
      H.g.position.set(hx, F.ground(hx, hz) + 0.12 * Math.abs(Math.sin(t * 12)), hz); H.g.rotation.y = a;
      H.peck(t, 1);
      placeTags(labels);
    },
  };
}

/** Footprints from the clearing into the dark of the trees; the guards read them; "To be continued...". */
export function tracksShot(args) {
  const { story, M, seed } = args, F = frame(args), G = six(story.guards).slice(0, 3).map((c) => guard(M, c)), [CX, ZF] = mid();
  for (const P of G) F.group.add(P.root);
  const dir = -Math.PI / 2 - 0.25, X = CX - 4.5, Z = ZF + 0.5; // where the tracks go in
  const along = (d, s) => [X + Math.sin(dir) * d + Math.cos(dir) * s, Z + Math.cos(dir) * d - Math.sin(dir) * s];
  const N = 150, prints = new THREE.InstancedMesh(new THREE.CircleGeometry(0.11, 10).rotateX(-Math.PI / 2).scale(0.75, 1, 1.5), new THREE.MeshStandardMaterial({ color: '#17110b', roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dir), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < N; i++) {
    const who = i % 5, k = Math.floor(i / 5), [x, z] = along(-3 + k * 0.72 + who * 0.15, (who - 2) * 0.55 + (k % 2 ? 0.13 : -0.13) + 0.25 * Math.sin(k * 0.5 + who + rand01(seed, 'dtr', who) * 6));
    prints.setMatrixAt(i, m4.compose(new THREE.Vector3(x, F.ground(x, z) + 0.05, z), q, one));
  }
  prints.receiveShadow = true; prints.frustumCulled = false;
  F.group.add(prints);
  const club = new THREE.Mesh(cylGeo(0.05, 0.1, 0.9, 7).rotateZ(Math.PI / 2), M.wood), [kx, kz] = along(1.2, -1.0);
  club.position.set(kx, F.ground(kx, kz) + 0.1, kz); club.rotation.y = 0.7;
  F.group.add(club);
  const flame = torch(M, G[1].l.hand), light = new THREE.PointLight('#ff9a4a', 60, 16, 2);
  F.group.add(light);
  const labels = tags(G);
  return {
    group: F.group, labels, phase: 0.72, fog: 0.02, low: true, footer: 'Subscribe to see what happens tomorrow', focus: F.W(X, 1.2, Z),
    banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < 0.55 ? 'Tracks...' : 'To be continued...'),
    cam(u) { const [a, b] = along(-4.6 + 0.9 * ease(u), -0.2), [c, d] = along(4 + 3 * ease(u), 0); return { pos: F.W(a, 2.5 + 0.1 * u, b), look: F.W(c, 0.75 + 0.75 * ease(span(u, 0.3, 1)), d), fov: 58 }; },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      F.show(on);
      if (!on) return;
      const u = (t - t0) / (t1 - t0), [fx, fz] = along(40, 0), rise = ease(span(u, 0.45, 0.6));
      [[1.3, 1.05], [2.0, -1.45], [3.2, 1.75]].forEach(([d, s], i) => { const [x, z] = along(d, s); at(F, G[i], x, z, fx, fz); legs(G[i], 0, 0); nod(G[i], 0); G[i].body.rotation.set(0, 0, 0); });
      // the first on one knee, a hand on the ground, then up; the second lifts the torch; the third points into the dark
      const A = G[0];
      A.root.position.y -= 0.3 * (1 - rise);
      legPose(A, 0, -1.35 * (1 - rise), 1.4 * (1 - rise)); legPose(A, 1, 0.25 * (1 - rise), 1.3 * (1 - rise));
      A.body.rotation.x = 0.55 * (1 - rise); A.r.g.rotation.set(lerp(-0.9, -0.3, rise), 0, 0.1); A.l.g.rotation.set(-0.5, 0, 0.2);
      nod(A, 0.3 * (1 - rise));
      G[1].l.g.rotation.set(-1.9 - 0.4 * ease(span(u, 0.3, 0.5)), 0, 0.15); G[1].r.g.rotation.set(-0.3, 0, -0.1);
      G[2].r.g.rotation.set(-1.55 * ease(span(u, 0.2, 0.35)), 0, 0.1); G[2].l.g.rotation.set(-0.3, 0, 0.1);
      flicker(flame, t, 1);
      light.position.copy(G[1].root.position).add(new THREE.Vector3(Math.sin(dir) * 0.7, 2.4, Math.cos(dir) * 0.7));
      light.intensity = 60 * (1 + 0.15 * Math.sin(t * 17));
      placeTags(labels);
    },
  };
}

// ===== Day 2 =====

/** On tiptoe in a line along the path; the first stops, a hand up... and the others walk into his back one by one. */
export function tiptoeShot(args) {
  const { story, M } = args, F = frame(args), G = six(story.guards).map((c) => guard(M, c));
  for (const P of G) F.group.add(P.root);
  const labels = tags(G), STOP = 0.6;
  return {
    group: F.group, labels, banner: 'Shh...', phase: 0.3, fog: 0.012, low: true, focus: F.W(pathX(-44), 1.3, -44),
    work: { ...NONE, hits: (t0, t1) => [0.05, 0.1, 0.15, 0.2, 0.25].map((k) => [t0 + (STOP + k) * (t1 - t0), 'clang']) },
    cam(u) { const z = lerp(-46, -42.5, u); return { pos: F.W(pathX(z + 4) + 2.6, 1.55, z + 4.4 - 0.5 * u), look: F.W(pathX(z - 2), 1.15, z - 2), fov: 56 }; },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      F.show(on);
      if (!on) return;
      const u = (t - t0) / (t1 - t0);
      G.forEach((P, i) => {
        // a metre apart until the first stops; each one then walks on into the back of the one before
        const stopAt = STOP + i * 0.05, z = lerp(-47.5, -43, Math.min(u, STOP) / STOP) - i * 1.15 + i * 0.53 * span(u, STOP, stopAt + 1e-6);
        const walking = u < stopAt, bump = i && u >= stopAt ? Math.exp(-(u - stopAt) * 22) : 0;
        onPath(F, P, i % 2 ? 0.12 : -0.12, z);
        // the knees high, the arms out like wings: a very careful walk
        const s = z * 4.2 + i, lift = Math.max(0, Math.sin(s)), other = Math.max(0, -Math.sin(s));
        legPose(P, 0, walking ? -1.05 * lift : 0, walking ? 1.3 * lift : 0); legPose(P, 1, walking ? -1.05 * other : 0, walking ? 1.3 * other : 0);
        P.root.position.y += walking ? 0.05 * Math.abs(Math.cos(s)) : 0;
        P.body.rotation.set(0.16 + 0.3 * bump, 0, walking ? 0.05 * Math.sin(s) : 0);
        P.r.g.rotation.set(-0.9, 0, -0.55 + (walking ? 0.1 * Math.sin(s) : 0)); P.l.g.rotation.set(-0.5, 0, 0.7);
        nod(P, -0.3 * bump);
      });
      const A = G[0], up = ease(span(u, STOP - 0.04, STOP + 0.02));
      A.l.g.rotation.set(lerp(-0.5, -2.8, up), 0, lerp(0.7, 0.1, up));
      if (u > 0.82) { A.root.rotation.y += Math.PI * 0.75 * ease(span(u, 0.82, 0.9)); A.l.g.rotation.set(-0.95 + 0.3 * Math.sin(t * 12), 0, 0.75); nod(A, 0.12); } // "quiet, back there!"
      placeTags(labels);
    },
  };
}

/** The den in the clearing: a fire, tents, what they stole; the bandits (`sitting`: at supper on the ground). */
function den(F, M, sitting) {
  const [CX, ZF] = mid(), fg = new THREE.Group();
  fg.position.y = F.ground(CX, ZF);
  F.group.add(fg);
  const fire = bonfire(fg, M, { x: CX, z: ZF }, 60);
  const cloth = ['#6d5c43', '#7d7f6a', '#8d7a5c'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, side: THREE.DoubleSide }));
  [[-4.6, -5.6], [0.3, -7.4], [5.0, -5.2]].forEach(([x, z], i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.6, 7).translate(0, 1.3, 0), cloth[i]); m.position.set(CX + x, F.ground(CX + x, ZF + z), ZF + z); m.castShadow = true; F.group.add(m); });
  lootHeap(F, M, CX - 2.5, ZF - 4.0); lootHeap(F, M, CX + 2.4, ZF - 4.4).rotation.y = 0.8;
  const meat = new THREE.MeshStandardMaterial({ color: '#a0602c', roughness: 0.8 });
  const crew = Array.from({ length: 9 }, (_, i) => {
    const P = sitting ? rig(M, BANDIT, { ground: true }) : bandit(M);
    const a = Math.PI + (i - 4) * 0.62;
    P.a = a; P.x = CX + Math.sin(a) * 2.3; P.z = ZF + Math.cos(a) * 2.3;
    if (sitting) { const leg = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(1, 1.6, 1), meat); leg.position.set(0, 0.05, 0.08); P.r.hand.add(leg); at(F, P, P.x, P.z, CX, ZF); }
    F.group.add(P.root);
    return P;
  });
  return { fire, crew, CX, ZF };
}

/** From behind the bushes: supper round the fire, nobody on watch; two guards' heads in front of us. */
export function denShot(args) {
  const { story, M } = args, F = frame(args), D = den(F, M, true), { CX, ZF } = D, G = six(story.guards).slice(0, 2).map((c) => guard(M, c));
  for (const P of G) F.group.add(P.root);
  const green = new THREE.MeshStandardMaterial({ color: '#33521f', roughness: 1 });
  for (const [x, z, s] of [[-1.7, 5.4, 1], [-0.2, 5.0, 0.8], [1.5, 5.4, 1.05]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75 * s, 1).scale(1.3, 0.8, 1), green); b.position.set(CX + x, F.ground(CX + x, ZF + z) + 0.35, ZF + z); b.castShadow = true; F.group.add(b); }
  const labels = tags(G);
  return {
    group: F.group, labels, banner: "The bandits' den", phase: 0.66, fog: 0.008, low: true, focus: F.W(CX, 1.2, ZF),
    cam(u) { return { pos: F.W(CX + 0.9 - 1.0 * u, 2.5, ZF + 9.6 - 0.9 * ease(u)), look: F.W(CX, 1.0, ZF - 0.5), fov: 54 }; },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      F.show(on);
      D.fire.update(t, on);
      if (!on) return;
      D.crew.forEach((P, i) => {
        const bite = Math.max(0, Math.sin(t * 2.4 + i * 1.7)), laugh = i % 3 === 0 ? Math.abs(Math.sin(t * 9 + i)) : 0;
        P.r.g.rotation.set(-0.9 - 1.25 * bite, 0, -0.1 + 0.35 * bite); P.l.g.rotation.set(-0.6, 0, 0.3);
        P.body.rotation.set(-0.12 * laugh, 0.3 * Math.sin(t * 0.9 + i), 0);
        nod(P, 0.05);
      });
      G.forEach((P, i) => {
        at(F, P, CX + (i ? 0.95 : -0.85), ZF + 6.3, CX, ZF);
        P.root.position.y -= 0.35 - 0.12 * Math.max(0, Math.sin(t * 1.7 + i * 2)); // up for a look, down again
        legs(P, -0.9, 1.5);
        P.body.rotation.x = 0.25; P.r.g.rotation.set(-0.7, 0, -0.1); P.l.g.rotation.set(i ? -0.7 : -1.5, 0, 0.1);
      });
      placeTags(labels, 2.1);
    },
  };
}

/** The ring from above (closing in on the fire), and then on the ground (`hands`): clubs down, hands up. */
export function closeShot(args, hands) {
  const { story, M } = args, F = frame(args), D = den(F, M, false), { CX, ZF } = D;
  const G = [...six(story.guards), ...Array(hands ? 4 : 10).fill(null)].map((c) => guard(M, c)), R = six(story.riders).map((c, k) => rider(M, c, k, k === 0));
  for (const P of G) F.group.add(P.root);
  for (const m of R) F.group.add(m.h.g);
  const labels = hands ? tags(G) : [], n = G.length;
  return {
    group: F.group, labels, phase: 0.66, fog: 0.006, low: hands, banner: hands ? 'Hands up!' : 'The ring closes', focus: F.W(CX, 1.2, ZF),
    work: { ...NONE, hits: (t0, t1) => (hands ? [0.08, 0.14, 0.19, 0.25].map((k) => [t0 + k * (t1 - t0), 'chop']) : []) },
    cam(u) {
      if (!hands) { const a = -0.3 + 0.7 * u; return { pos: F.W(CX + Math.sin(a) * 5, 25 - 3.5 * u, ZF + Math.cos(a) * 5), look: F.W(CX, 0, ZF), fov: 52 }; }
      return { pos: F.W(CX + 2.0 - 1.2 * u, 2.7, ZF + 7.6 - 0.6 * u), look: F.W(CX, 1.35, ZF - 0.6), fov: 56 };
    },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      F.show(on);
      D.fire.update(t, on);
      if (!on) return;
      const u = (t - t0) / (t1 - t0), come = ease(span(u, 0, 0.85));
      D.crew.forEach((P, i) => {
        // looking about from the middle; then the clubs fall and the hands go up one after the other
        const up = hands ? ease(span(u, 0.05 + 0.025 * i, 0.15 + 0.025 * i)) : 0, out = Math.sin(t * 2.2 + i * 1.9);
        at(F, P, P.x, P.z, CX + Math.sin(P.a) * 9, ZF + Math.cos(P.a) * 9);
        if (hands && Math.cos(P.a) < 0) P.root.rotation.y = 0.2 * Math.sin(i * 5); // the far ones turn to us
        P.root.rotation.y += (1 - up) * 0.5 * out;
        stride(P, t * 3 + i, 0.06, { arms: false });
        P.club.visible = up < 0.3;
        P.r.g.rotation.set(lerp(-1.2, -2.85 + 0.07 * Math.sin(t * 11 + i), up), 0, lerp(0.1, -0.3, up)); P.l.g.rotation.set(lerp(-0.6, -2.85 + 0.07 * Math.cos(t * 10 + i), up), 0, 0.3);
      });
      G.forEach((P, i) => {
        const a = hands ? Math.PI + (i - (n - 1) / 2) * 0.46 : (i / n) * Math.PI * 2 + 0.1, r = hands ? 4.3 : lerp(12.5, 5.2, come);
        at(F, P, CX + Math.sin(a) * r, ZF + Math.cos(a) * r, CX, ZF);
        stride(P, t * 5 + i, !hands && come < 1 ? 0.35 : 0.03, { arms: false });
        P.r.g.rotation.set(-1.55 + 0.05 * Math.sin(t * 3 + i), 0, 0); P.l.g.rotation.set(-1.0, 0, 0.3);
        nod(P, 0);
      });
      R.forEach((m, k) => {
        const a = hands ? Math.PI + (k - 2.5) * 0.5 : (k / 6) * Math.PI * 2 + 0.5, r = hands ? 7.2 : lerp(16, 8.6, come), x = CX + Math.sin(a) * r, z = ZF + Math.cos(a) * r;
        gallop(m.h, t * 3 + k, !hands && come < 1 ? 0.25 : 0);
        m.h.g.position.set(x, F.ground(x, z) + m.h.g.position.y, z);
        m.h.g.rotation.set(0, Math.atan2(CX - x, ZF - z), 0);
      });
      placeTags(labels);
    },
  };
}

/** Home: the banner, the guards, the cart heaped with the stolen goods, the bandits tied in a row behind it. */
export function homeShot(args) {
  const { story, M } = args, F = frame(args), C = cart(M, story);
  F.group.add(C.g);
  C.top.visible = false;
  const heap = lootHeap({ group: C.g, ground: () => 0 }, M, 0, 0);
  heap.position.set(0, 1.32, -0.3); heap.scale.set(0.62, 0.85, 0.95); heap.rotation.y = Math.PI / 2;
  const G = six(story.guards).map((c) => guard(M, c)), R = six(story.riders).slice(0, 2).map((c, k) => rider(M, c, k, k === 0)), B = Array.from({ length: 8 }, () => bandit(M)), H = hen();
  for (const P of [...G, ...B]) F.group.add(P.root);
  for (const m of R) F.group.add(m.h.g);
  C.g.add(H.g);
  H.g.position.set(0.1, 2.25, -0.2);
  const labels = [...tags(G.slice(0, 4)), ...tagsRiders(R)];
  let last = null;
  return {
    group: F.group, labels, banner: 'All of it, back home!', phase: 0.35, fog: 0.006, low: true, footer: 'Subscribe to join the kingdom', focus: F.W(pathX(-36), 1.5, -36),
    cam(u) { const s = lerp(-44, -37, u); return { pos: F.W(pathX(s + 3) + 5.0, 4.0 - 0.4 * u, s + 5.6 - 1.2 * u), look: F.W(pathX(s - 1), 1.25, s - 1.6), fov: 60 }; },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      F.show(on);
      if (!on) { last = null; return; }
      const s = lerp(-44, -37, (t - t0) / (t1 - t0));
      placeCart(F, C, s);
      C.step(last === null ? 0 : s - last, t, 0.3);
      last = s;
      C.men.forEach((P, i) => { P.r.g.rotation.set(i ? -2.6 + 0.2 * Math.sin(t * 7) : -0.9, 0, -0.1); P.l.g.rotation.set(-0.9, 0, 0.1); nod(P, 0); });
      G.forEach((P, i) => {
        const [dx, dz] = [[-0.85, 6.4], [0.85, 6.4], [-1.55, 2.2], [1.55, 2.2], [-1.4, -5], [1.4, -6.4]][i];
        onPath(F, P, dx, s + dz);
        stride(P, (s + dz) * 3.4 + i, 0.45, { arms: false });
        P.r.g.rotation.set(i < 4 ? -2.7 + 0.15 * Math.sin(t * 8 + i) : -1.4, 0, -0.1); P.l.g.rotation.set(-0.4, 0, 0.15);
        nod(P, 0);
      });
      R.forEach((m, k) => {
        const z = s + 9 - k * 19.5, x = pathX(z) + (k ? 0 : -1.5);
        gallop(m.h, z * 2.4 + k, 0.25);
        m.h.g.position.set(x, F.ground(x, z) + m.h.g.position.y, z); m.h.g.rotation.set(0, Math.atan(slope(z)), 0);
      });
      B.forEach((P, i) => {
        const z = s - 3.4 - Math.floor(i / 2) * 1.1;
        onPath(F, P, i % 2 ? 0.4 : -0.4, z);
        stride(P, z * 4 + i, 0.35, { arms: false });
        P.club.visible = false;
        P.r.g.rotation.set(0.5, 0, 0.4); P.l.g.rotation.set(0.5, 0, -0.4); P.body.rotation.x = 0.25; nod(P, 0.25); // tied, looking at their shoes
      });
      H.peck(t, 0.3 * Math.max(0, Math.sin(t * 3)));
      placeTags(labels.filter((l) => l.P));
      placeRiderTags(labels.filter((l) => l.m));
    },
  };
}
