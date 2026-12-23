// The twelve places the Explorers discover (owner 2026-12-19, src/sim/explore.js ZONES), each a set of its own on the Crusade's
// empty country (crusade.js `country`), far from the town: one function a zone, built with zoneKit.js. explore.js walks the cast in.
// Each must be known at a glance on a phone, behind the day's line at the top of the frame: one large landmark against the sky,
// its own colours, its own light. The people who live in them are nameless and friendly; the ruins are old and empty.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { sheep } from '../beasts.js';
import { horseModel } from '../horse.js';
import { rowboat } from '../away.js';
import { JOBS } from '../../../sim/tiers.js';
import { site, view, lerp, smooth, tufts, meadow, woods, edge, rocks, mountains, wall, line, ring, lancet, cutWall, ivy, hut, plume, mist, birds, pool, local, banner } from './zoneKit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const PINES = ['#2c4a2c', '#2f5232', '#264028', '#36583a'], LEAVES = ['#3f6b2a', '#4c7a31', '#5b8a36', '#355d28'];
const GRASS = ['#5f7f38', '#6f9040', '#4f6f30', '#86984a'];
const hill = (x, z, cx, cz, h, rx, rz = rx) => h * Math.exp(-(((x - cx) / rx) ** 2) - (((z - cz) / rz) ** 2));
// the Explorers' way in, the same everywhere, and the camera behind them, a little to the right: the one who points has his arm in the clear
const WALK = [[0.7, 4.6], [0.1, 1.1]], ASIDE = [[0.25, 0], [-0.55, 0.15], [-1.95, 0.1], [-1.05, 1.4]]; // (ASIDE: all to the left, when the landmark lies low on the right)
const from = (S, h, up, x) => view(S, [1.9, h, 11.4], [1.4, h + 0.1, 10], [x, up, -2], [x, up + 0.1, -2]);
const lathe = (pts, n) => new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), n);

// ------------------------------------------------------------------ north: the Old Watchtower
function watchtower(args) {
  const T = [1.6, -15], R = 2.7;
  const S = site(args, { phase: 0.12, sun: 62, fog: 0.005, rise: (x, z) => hill(x, z, T[0], T[1] - 2, 3.4, 17, 13) - smooth(-26, -60, z) * 5 });
  const base = S.ground(...T) - 0.2;
  // the tower: whole on the left up to its battlements, broken down on the right; a doorway, slits, a band of stone
  const top = (s) => { const a = (s / R) % TAU, d = Math.cos(a + 1.9); return d > 0.05 ? 10.4 + 0.7 * Math.sign(Math.sin(a * 9)) : lerp(10, 4.8, smooth(0.05, -0.85, d)); };
  const slit = (a, y) => ({ a: (a - 0.11) * R, b: (a + 0.11) * R, y0: y, y1: y + 1.35 });
  const door = (r, y0, y1, k = 0.3) => [{ a: -0.02, b: k * r, y0, y1 }, { a: (TAU - k) * r, b: TAU * r, y0, y1 }];
  wall(S, 'stone', ring(...T, R), { th: 0.75, top, level: base, step: 0.5, holes: [...door(R, 0, 2.5), slit(5.75, 4.4), slit(0.35, 6.2), slit(5.4, 7.6)], foot: 1.6 });
  wall(S, 'stoneDark', ring(...T, R + 0.16), { th: 0.6, top: () => 0.8, level: base, step: 0.6, holes: door(R + 0.16, -2, 2, 0.34), foot: 1.6 });
  S.put('soil', cylGeo(R - 0.4, R - 0.4, 0.2, 20), T[0], base + 0.15, T[1]);
  for (const a of [0.5, 1.1, 1.7]) S.put('woodDark', boxGeo(0.22, 0.22, 4.6), T[0] + 0.5, base + 5.1, T[1], a); // the floor beams, laid bare by the fall
  // what fell, and a length of the old wall
  for (let i = 0; i < 26; i++) {
    const a = 0.2 + S.r('fell', i) * 1.9, r = 3.5 + 3.4 * S.r('fell', i, 1), s = 0.22 + 0.42 * S.r('fell', i, 2) ** 2;
    S.on('stone', boxGeo(s * 1.7, s * 1.2, s * 1.3), T[0] + Math.sin(a) * r, s * 0.35, T[1] + Math.cos(a) * r, S.r('f', i) * 3, S.r('f', i, 1) * 0.6, S.r('f', i, 2) * 0.5);
  }
  wall(S, 'stone', line(T[0] - 3, T[1] - 0.6, T[0] - 12, T[1] - 4), { th: 0.9, top: (s) => lerp(3.2, 0.5, smooth(0.5, 8, s)) });
  ivy(S, S.frame(T[0] + Math.sin(-0.75) * (R + 0.34), base, T[1] + Math.cos(-0.75) * (R + 0.34), -0.75), S.tone('#3f6b2a'), [[0, 5.4, 1.1], [0.5, 3.2, 0.8]], { w: 1.9, h: 4.2, z: 0.02, n: 110 });
  // the old banner, from its beam under the battlements
  const bx = T[0] + Math.sin(-0.25) * (R + 0.75), bz = T[1] + Math.cos(-0.25) * (R + 0.75);
  S.put('woodDark', boxGeo(1.9, 0.14, 0.14), bx, base + 8.6, bz, -0.25);
  for (const s of [-0.75, 0.75]) S.put('woodDark', boxGeo(0.12, 0.12, 0.9), bx + s * Math.cos(0.25), base + 8.6, bz - 0.35 + s * 0.25, -0.25);
  banner(S, 1.5, 3.4, '#a3271f', V(bx, base + 8.55, bz), { ry: -0.25 });
  woods(S, 'fir', [{ x: -8.5, z: -19, s: 0.8 }, { x: -11, z: -24, s: 1 }, { x: 8.8, z: -21, s: 0.75 }, { x: 12, z: -26, s: 1.05 }, ...edge(S, 'fir', 60, 34, 90, -12)], PINES);
  tufts(S, 1500, meadow(S, 'grass', 8, -22), { colors: GRASS });
  rocks(S, [[-3.4, -5, 0.5], [3.6, -3.5, 0.34], [5.2, -9, 0.6]]);
  birds(S, 6, [T[0] - 1, base + 13.5, T[1] - 2], 5, '#1d1c1b', 0.9);
  return S.done({ walk: WALK, landmark: V(T[0] - 0.6, base + 6.2, T[1]), cam: from(S, 1.9, 3.5, 0.1) });
}

// ------------------------------------------------------------------ north: the Snow Pass
function snowpass(args) {
  const S = site(args, { phase: 0, sun: 70, fog: 0.008, tint: (c) => c.set('#c9d6e8'),
    rise: (x, z) => 4.2 * smooth(-4, -46, z) + 5 * smooth(5, 24, Math.abs(x)) * smooth(2, -20, z) - smooth(-50, -80, z) * 6 });
  const { ground: g } = S, snow = S.tone('#f3f7fd', { roughness: 0.8 });
  mountains(S, [{ x: -18, z: -50, r: 19, h: 30, snow: 0.34 }, { x: 19, z: -54, r: 20, h: 35, snow: 0.32 }, { x: -34, z: -72, r: 26, h: 33, snow: 0.3 }, { x: 38, z: -70, r: 26, h: 30, snow: 0.3 }, { x: 2, z: -112, r: 34, h: 30, snow: 0.2 }], { rock: ['#4d5360', '#6d7380'], rough: 1.1 });
  // the way up, trodden between the drifts
  for (let i = 0; i < 46; i++) { const z = -i * 1.05; S.on(S.tone('#aebccd'), new THREE.SphereGeometry(0.42, 8, 5).scale(1, 0.12, 0.8), 0.6 + 1.5 * Math.sin(z * 0.13) + (i % 2 ? 0.35 : -0.35) + 0.3 * (S.r('step', i) - 0.5), 0, z); }
  // the shrine: a stone box with a pitched roof and a cross, sunk to its window in the drift
  const [sx, sz] = [3.1, -5.6], H = S.frame(sx, g(sx, sz) - 0.75, sz, -0.42);
  H('stone', boxGeo(2.1, 2.5, 1.9), 0, 1.25, 0);
  H('stoneDark', boxGeo(2.35, 0.2, 2.15), 0, 2.5, 0);
  for (const s of [-1, 1]) { H('slate', boxGeo(2.6, 0.14, 1.62), 0, 3.14, s * 0.62, 0, s * 0.72, 0); H(snow, boxGeo(2.56, 0.26, 1.5), 0, 3.32, s * 0.64, 0, s * 0.72, 0); }
  H('stone', cutWall([[-0.95, 0], [0.95, 0], [0, 0.95]], [], 1.7).rotateY(Math.PI / 2), 0, 2.6, 0);
  H(S.tone('#1c1a1e'), cutWall(lancet(0, 0, 0.8, 1.35), [], 0.1), 0, 0.9, 0.95);
  H('stoneDark', cutWall(lancet(0, -0.1, 1.05, 1.6), [lancet(0, 0, 0.8, 1.35)], 0.16), 0, 0.9, 0.98);
  H('woodDark', boxGeo(0.12, 1.3, 0.12), 0, 4.2, 0); H('woodDark', boxGeo(0.75, 0.12, 0.12), 0, 4.4, 0);
  const drift = (x, z, rx, h, rz) => S.on(snow, new THREE.SphereGeometry(1, 20, 10).scale(rx, h, rz), x, 0, z);
  drift(sx + 1.2, sz - 0.2, 1.7, 1.45, 1.9); drift(sx - 0.2, sz - 1.4, 2.3, 1.1, 1.3); drift(sx + 0.5, sz + 1.1, 1.5, 0.55, 0.9);
  drift(-5.6, -4, 2.6, 0.7, 1.8); drift(-4.4, -13, 3.4, 1.1, 2.2); drift(7.5, -14, 3.8, 1.4, 2.8);
  woods(S, 'fir', [{ x: -6.8, z: -12, s: 0.85 }, { x: -8.6, z: -17, s: 1.05 }, { x: -6.2, z: -21, s: 0.7 }, { x: 8.2, z: -19, s: 0.95 }, { x: 10.6, z: -23, s: 1.1 }, { x: 7.8, z: -27, s: 0.7 }, { x: -11.5, z: -26, s: 1.1 }], ['#c9d4df', '#a9bac8', '#8fa5b2']);
  rocks(S, [[-3.6, -8, 0.7], [5.6, -9.5, 0.8], [-5, -19, 1.1], [6, -24, 1.2]], S.tone('#5b616d', { flatShading: true }));
  // the snow the wind takes off the peaks
  const N = 260, flakes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.022, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N), m = new THREE.Matrix4();
  flakes.userData.soft = true; flakes.frustumCulled = false;
  S.group.add(flakes);
  S.onFrame((t) => {
    for (let i = 0; i < N; i++) {
      const f = (S.r('fl', i) + t * (0.07 + 0.05 * S.r('fl', i, 1))) % 1;
      flakes.setMatrixAt(i, m.makeTranslation((((S.r('fl', i, 2) + t * 0.05) % 1) - 0.5) * 14, g(0, 0) + 8 * (1 - f), 6 - 22 * S.r('fl', i, 3)));
    }
    flakes.instanceMatrix.needsUpdate = true;
  });
  return S.done({ walk: WALK, landmark: V(0.4, g(0, -46) + 5.5, -56), cam: from(S, 2.1, 3.1, 0.05) });
}

// ------------------------------------------------------------------ north: the Hill Village
function hillvillage(args) {
  const S = site(args, { phase: 0.08, sun: 75, fog: 0.005,
    rise: (x, z) => 9.5 * smooth(-3, -40, z) + 1.2 * Math.sin(x * 0.16 + 1) * smooth(-8, -24, z) - 9 * smooth(-44, -80, z),
    tint: (c, x, z) => c.set('#66803e').lerp(new THREE.Color('#7d6a86'), 0.6 * smooth(0.25, 0.8, Math.sin(x * 0.21 + 2) * Math.cos(z * 0.17)) * smooth(-9, -18, z)) });
  const turf = S.dyed('thatch', '#7fa850'), opt = { walls: 'stone', top: turf, post: 'woodDark', h: 1.75, roof: 1.75 };
  // stone huts under grass roofs, one above the other up the slope
  [[2.9, -10.5, -0.35, 5.2], [-4.0, -15, 0.4, 4.8], [4.6, -20, -0.3, 4.8], [-2.2, -24.5, 0.2, 5], [8.6, -27, -0.4, 4.4], [-8.4, -26, 0.5, 4.4], [2.6, -31, 0, 4.4]].forEach(([x, z, ry, w], i) => {
    const c = hut(S, x, z, ry, { ...opt, w, chimney: [1.3, 0] }), ridge = c.y - 0.9;
    if (i < 6) plume(S, c, { h: 5, size: 1.1, wind: 2.6, a: 0.42 });
    const R = S.frame(x, ridge, z, ry); // grass standing on the roof
    for (let k = 0; k < 60; k++) { const f = S.r('rf', i, k, 1); R(S.tone(k % 3 ? '#4f6f2c' : '#63823a'), new THREE.ConeGeometry(0.09, 0.4, 3), (S.r('rf', i, k) - 0.5) * (w + 0.7), 0.3 - f * 2.05, (k % 2 ? 1 : -1) * f * 2.2); }
  });
  // drystone walls, the path between them
  for (const q of [[-8.5, -8.6, -2.6, -7.6], [6.4, -6.2, 11, -8.2], [-9, -19, -5.4, -20.5], [6.6, -15.2, 12, -16]]) wall(S, 'stoneDark', line(...q), { th: 0.5, top: () => 0.95, step: 0.5, course: 0.2, foot: 0.5 });
  for (let i = 0; i < 60; i++) { const z = 2 - i * 0.55; S.on(S.tone('#a59a82'), new THREE.DodecahedronGeometry(0.32, 0).scale(1.2, 0.16, 1), 0.2 + 1.5 * Math.sin(z * 0.17) + (S.r('pa', i) - 0.5) * 1.1, 0, z, i); }
  [[-4.2, -5.2, 0.7], [-5.6, -6.1, 2.2], [-3.3, -6.3, -0.6], [5.0, -5.4, -1.2], [-6.6, -11.8, 1], [6.8, -11.4, 2], [-1.4, -18.6, 1.4], [7.4, -13, -2], [-7.4, -13.2, 0.2]].forEach(([x, z, ry], i) => {
    const s = sheep(S.M);
    s.g.position.set(x, S.ground(x, z) - 0.02, z); s.g.rotation.y = ry; s.g.scale.setScalar(1.15);
    S.group.add(s.g);
    S.onFrame((t) => { s.head.rotation.x = i % 3 ? 0.75 + 0.1 * Math.sin(t * 2 + i) : 0.1 * Math.sin(t + i); s.head.position.y = i % 3 ? 0.68 : 0.77; });
  });
  // two shepherds, each with a crook planted beside him
  for (const o of [{ x: 0.7, z: -5.2, wave: 0.02, side: 1 }, { x: 3.1, z: -5.4, wave: 0.2, side: -1 }]) {
    local(S, { ...o, color: JOBS.shepherd.color });
    const x = o.x + o.side * 0.62;
    S.on('wood', cylGeo(0.025, 0.028, 1.7, 6), x, 0.85, o.z - 0.1); S.on('wood', new THREE.TorusGeometry(0.11, 0.025, 6, 12, 4), x + 0.11, 1.7, o.z - 0.1);
  }
  mountains(S, [{ x: -44, z: -104, r: 44, h: 30 }, { x: 10, z: -118, r: 46, h: 36 }, { x: 62, z: -100, r: 44, h: 27 }], { rock: ['#5f6f7c', '#6f7f86'], foot: '#6f7d62', rough: 0.6 });
  tufts(S, 2000, meadow(S, 'grass', 8, -30), { colors: ['#7f9a48', '#93a552', '#6a8440', '#8d7f90'], h: [0.14, 0.36] });
  rocks(S, [[-7, -3, 0.7], [7.6, -3.4, 0.6], [-9.5, -14, 1], [10.5, -20, 1.2]]);
  return S.done({ walk: WALK, people: true, landmark: V(2.9, S.ground(2.9, -10.5) + 2.6, -10.5), cam: from(S, 2.9, 3.6, -0.1) });
}

// ------------------------------------------------------------------ east: the Great Forest
function greatforest(args) {
  const T = [0.6, -17];
  const S = site(args, { phase: 0.05, sun: 48, fog: 0.013, rise: (x, z) => hill(x, z, ...T, 1.3, 9), tint: (c, x, z) => c.set('#3c5528').offsetHSL(0, 0, 0.04 * Math.sin(x * 0.9) * Math.cos(z * 1.1)) });
  const base = S.ground(...T), bark = S.tone('#5a4532', { flatShading: true }), bark2 = S.tone('#4a3828', { flatShading: true }), O = S.frame(T[0], base, T[1]);
  // the oak: a trunk as wide as a house, its roots running out, five boughs
  const R = (y, a) => lerp(3.1, 2.35, smooth(0, 5.2, y)) * (1 + 0.55 * Math.exp(-y / 1.1) * Math.cos(a * 3.5 + 0.4) ** 2 + 0.05 * Math.sin(a * 13) + 0.035 * Math.sin(a * 23 + y));
  const trunk = new THREE.CylinderGeometry(1, 1, 7.4, 72, 14, true).translate(0, 3.2, 0), p = trunk.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)), r = R(Math.max(0, y), a) + Math.max(0, y - 5) * 0.35;
    p.setXYZ(i, Math.sin(a + y * 0.05) * r, y, Math.cos(a + y * 0.05) * r);
  }
  O(bark, trunk);
  const limb = (pts, r0, r1) => {
    const c = new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), N = 9;
    for (let i = 0; i < N; i++) {
      const a = c.getPoint(i / N), b = c.getPoint((i + 1) / N), d = b.clone().sub(a), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), 'YXZ');
      a.add(b).multiplyScalar(0.5);
      O(i % 2 ? bark : bark2, new THREE.CylinderGeometry(lerp(r0, r1, (i + 1) / N), lerp(r0, r1, i / N) * 1.04, d.length() * 1.08, 12), a.x, a.y, a.z, q.y, q.x, q.z);
    }
  };
  limb([[-1.2, 5.6, 0.6], [-4, 8.2, 1.6], [-8, 9.6, 2.2], [-11, 11.6, 1.5]], 1.1, 0.35);
  limb([[1.2, 5.6, 0.6], [4.4, 7.9, 1.4], [8, 9.8, 2], [10.6, 12, 1]], 1.15, 0.35);
  limb([[0, 6.2, 0], [0.6, 10, -0.6], [-0.8, 14, 0], [0, 17, 0]], 1.7, 0.5);
  limb([[-0.6, 6, -0.8], [-3.6, 10.5, -2], [-5.6, 14, -2]], 1.1, 0.4);
  limb([[0.8, 6, -0.6], [3.6, 10.8, -1.6], [5.4, 14.6, -1.6]], 1.1, 0.4);
  // its crown: hundreds of small heaps of leaves over the boughs, lighter where the sun is
  const tones = ['#2f5222', '#3a642a', '#477631', '#5a8a3a'].map((c) => S.tone(c, { flatShading: true }));
  for (let i = 0; i < 420; i++) {
    const a = S.r('cr', i) * TAU, e = Math.acos(1 - 1.62 * S.r('cr', i, 1)), k = 0.78 + 0.26 * S.r('cr', i, 2);
    const x = Math.sin(e) * Math.cos(a) * 13 * k, y = 12.6 + Math.cos(e) * 7.4 * k + 0.9 * Math.sin(a * 5), z = Math.sin(e) * Math.sin(a) * 9.5 * k;
    const lit = x * 0.05 + (y - 12) * 0.1 + z * 0.03 + S.r('cr', i, 3) * 0.9;
    const geo = new THREE.IcosahedronGeometry(lerp(0.9, 1.9, S.r('cr', i, 4)), 1), q = geo.attributes.position;
    for (let j = 0; j < q.count; j++) { const f = 1 + 0.34 * (S.r('lf', Math.round(q.getX(j) * 40), Math.round(q.getY(j) * 40), Math.round(q.getZ(j) * 40)) - 0.5); q.setXYZ(j, q.getX(j) * f, q.getY(j) * f * 0.8, q.getZ(j) * f); }
    geo.computeVertexNormals();
    O(tones[Math.max(0, Math.min(3, Math.floor(lit * 2.2 + 0.4)))], geo, x, y, z, a);
  }
  // a hollow in the trunk, moss on the roots, ferns, mushrooms, the wood all round
  O(S.tone('#1a120c'), new THREE.SphereGeometry(1, 14, 12).scale(0.55, 1.0, 0.3), 0.55, 1.5, 2.95, 0.15);
  for (let i = 0; i < 16; i++) { const a = -1.4 + i * 0.19, r = R(0.5, a) + 0.08; O(S.tone('#5d7a2e'), new THREE.SphereGeometry(1, 8, 6).scale(0.5, 0.12, 0.34), Math.sin(a) * r, 0.5 + 0.5 * S.r('moss', i), Math.cos(a) * r, a, 0.7); }
  const wood = [...edge(S, 'wood', 190, 17, 62, -14, (x, z) => Math.hypot(x - T[0], z - T[1]) > 17, [1.9, 3.1]), { x: -8.2, z: -7, s: 1.6 }, { x: 8.6, z: -6, s: 1.7 }, { x: -9.6, z: 0, s: 1.8 }, { x: 10.4, z: 1, s: 1.8 }];
  woods(S, 'broad', wood.filter((_, i) => i % 3), ['#2f5226', '#365d2a', '#294a22']);
  woods(S, 'fir', wood.filter((_, i) => i % 3 === 0), PINES);
  tufts(S, 520, meadow(S, 'fern', 7, -22), { colors: ['#4a7a30', '#5c8c38', '#3b6628'], h: [0.3, 0.62], wide: 2.6, blades: 9 });
  tufts(S, 700, meadow(S, 'grass', 8, -20), { colors: ['#4d6b2c', '#5c7a34', '#7b6a3a'] });
  for (let i = 0; i < 16; i++) {
    const a = -1 + 2.1 * S.r('ms', i), r = 4.4 + 1.6 * S.r('ms', i, 1), x = T[0] + Math.sin(a) * r, z = T[1] + Math.cos(a) * r, s = 0.1 + 0.12 * S.r('ms', i, 2);
    S.on('clothIvory', cylGeo(s * 0.3, s * 0.4, s * 1.6, 7), x, s * 0.8, z); S.on(S.tone('#b23a26'), new THREE.SphereGeometry(s, 10, 6, 0, TAU, 0, 1.6), x, s * 1.5, z);
  }
  mist(S, [[-9, 1, -24, 22, 5], [10, 1.2, -28, 24, 6], [0, 1, -34, 30, 6]], { color: '#cfe0cc', a: 0.3 });
  return S.done({ walk: WALK, landmark: V(T[0], base + 6, T[1]), cam: from(S, 1.8, 3.8, 0.05) });
}

// ------------------------------------------------------------------ east: the Nomad Camp
/** A round felt tent, `r` its radius, its door toward `door`; returns the smoke hole. */
function tent(S, x, z, r, cloth, door) {
  const felt = S.tone('#e3d6b8'), rope = S.tone('#7a5a36'), y = S.ground(x, z) - 0.1, H = S.frame(x, y, z, door), h = r * 0.66;
  const hoop = (k, b, t, c) => H(c, new THREE.CylinderGeometry(r * t, r * t, r * b, 36, 1, true), 0, h * k, 0);
  H(felt, new THREE.CylinderGeometry(r, r * 1.03, h, 36), 0, h / 2, 0);
  H(felt, lathe([[r * 1.06, -0.06], [r * 1.02, 0.08], [r * 0.82, r * 0.27], [r * 0.55, r * 0.46], [r * 0.2, r * 0.56], [0.001, r * 0.57]], 36), 0, h, 0);
  hoop(0.93, 0.17, 1.045, cloth); hoop(0.3, 0.1, 1.05, cloth); hoop(0.93, 0.04, 1.052, S.tone('#f0e6cd'));
  const over = new THREE.CatmullRomCurve3([[0.06, 1.04], [0.29, 0.83], [0.48, 0.55], [0.57, 0.22]].map(([y1, z1]) => V(0, r * y1, r * z1 + 0.02)));
  for (let i = 0; i < 12; i++) H(rope, new THREE.TubeGeometry(over, 10, 0.022, 5), 0, h, 0, (i / 12) * TAU); // the ropes over the roof
  H(rope, new THREE.TorusGeometry(r * 0.2, 0.07, 6, 18).rotateX(Math.PI / 2), 0, h + r * 0.58, 0);
  H('woodDark', boxGeo(r * 0.5, h * 0.92, 0.14), 0, h * 0.46, r * 1.0);
  H(S.tone('#b8452c'), boxGeo(r * 0.4, h * 0.84, 0.08), 0, h * 0.43, r * 1.04);
  for (const s of [-1, 1]) H(S.tone('#e0b24a'), boxGeo(r * 0.13, h * 0.3, 0.05), s * r * 0.09, h * 0.5, r * 1.06);
  return V(x, y + h + r * 0.62, z);
}
function nomads(args) {
  const S = site(args, { phase: 0.28, sun: 70, fog: 0.005, rise: (x, z) => 3.2 * smooth(-34, -70, z) * (1 + 0.4 * Math.sin(x * 0.07)), tint: (c, x, z) => c.set('#a08a48').offsetHSL(0.01 * Math.sin(x * 0.3), 0, 0.04 * Math.sin(x * 0.5 + z * 0.3)) });
  const red = S.tone('#a8352a'), blue = S.tone('#2f5f86');
  const tops = [tent(S, 2.4, -9.5, 3.1, red, -0.25), tent(S, -5.2, -14.5, 2.9, blue, 0.35), tent(S, 6.8, -20, 3, blue, -0.4), tent(S, -0.8, -24, 2.8, red, 0)];
  for (const i of [0, 2, 3]) plume(S, tops[i], { h: 8, size: 1.7, wind: -3, color: '#efe3d2', a: 0.4 });
  mountains(S, [{ x: -46, z: -96, r: 42, h: 15 }, { x: 30, z: -108, r: 52, h: 18 }, { x: 82, z: -86, r: 40, h: 13 }], { rock: ['#9a7f4a', '#ab9058'], rough: 0.35 });
  // the fire before the great tent, a pot over it
  const [fx, fz] = [-1.0, -6.6], y = S.ground(fx, fz);
  for (let i = 0; i < 9; i++) S.on('stoneDark', new THREE.DodecahedronGeometry(0.15, 0), fx + 0.5 * Math.cos(i * 0.7), 0.05, fz + 0.5 * Math.sin(i * 0.7));
  for (let i = 0; i < 3; i++) S.put('woodDark', cylGeo(0.035, 0.04, 2.1, 6), fx + 0.42 * Math.sin(i * 2.09), y + 0.92, fz + 0.42 * Math.cos(i * 2.09), i * 2.09, -0.42);
  S.put('iron', new THREE.SphereGeometry(0.28, 14, 10, 0, TAU, 1.1, 2.04), fx, y + 0.82, fz);
  S.put('flame', new THREE.ConeGeometry(0.2, 0.5, 8), fx, y + 0.3, fz); S.put('ember', new THREE.ConeGeometry(0.32, 0.3, 8), fx, y + 0.17, fz);
  plume(S, V(fx, y + 1.1, fz), { h: 5.5, size: 0.9, wind: -2, a: 0.34 });
  // the horses
  const coats = ['#7a4a2a', '#c9b08a', '#3b2a20', '#8d5a35'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
  [[-6.4, -7.6, 1.2, 1], [-4.2, -9.6, 1.9, 0], [8.4, -12.6, -1.7, 1], [5.4, -14.8, -1.2, 0]].forEach(([x, z, ry, eats], i) => {
    const h = horseModel(coats[i], { socks: i === 0, blaze: i === 3 });
    h.g.position.set(x, S.ground(x, z), z); h.g.rotation.y = ry; h.g.scale.setScalar(0.92);
    S.group.add(h.g);
    S.onFrame((t) => { h.neck.rotation.x = eats ? 1.5 + 0.06 * Math.sin(t * 1.4 + i) : 0.12 + 0.1 * Math.sin(t * 0.9 + i); h.head.rotation.x = eats ? -0.35 : 0; h.tail.rotation.z = 0.25 * Math.sin(t * 2.1 + i); });
  });
  // cloths drying, jars by the tents
  for (const x of [-3.2, -0.9]) S.on('woodDark', cylGeo(0.05, 0.06, 2.1, 6), x, 1, -11.3);
  S.on(S.tone('#8a7148'), cylGeo(0.015, 0.015, 2.35, 5).rotateZ(Math.PI / 2), -2.05, 1.95, -11.3);
  [['#a8352a', -2.6], ['#d9a441', -1.95], ['#2f5f86', -1.35]].forEach(([c, x]) => S.on(S.tone(c), boxGeo(0.5, 0.95, 0.03), x, 1.48, -11.3));
  for (const [x, z, s] of [[5.3, -6.9, 0.3], [5.8, -7.3, 0.36], [-2.5, -13.4, 0.3]]) S.on('clay', new THREE.SphereGeometry(s, 12, 9).scale(1, 1.25, 1), x, s * 1.1, z);
  // the nomads: long coats, fur hats
  const fur = S.mat(S.tone('#4a3423')), felt = S.mat(S.tone('#b8452c'));
  const hat = (P) => [[new THREE.TorusGeometry(0.17, 0.065, 8, 16).rotateX(Math.PI / 2).translate(0, 1.16, 0), fur], [new THREE.ConeGeometry(0.16, 0.26, 12).translate(0, 1.3, 0), felt]].forEach(([g, m]) => { const o = new THREE.Mesh(g, m); o.castShadow = true; P.hat.add(o); });
  local(S, { x: 0.8, z: -5.0, color: '#3d6a8c', hat, wave: 0.02 });
  local(S, { x: 3.2, z: -5.3, color: '#b3822e', hat, wave: 0.3, side: -1 });
  local(S, { x: -2.7, z: -5.2, color: '#8c3b2c', hat, wave: 0.16 });
  tufts(S, 1900, meadow(S, 'grass', 8, -30), { colors: ['#b79b52', '#c9ae62', '#9c8644', '#8f8a48'], h: [0.2, 0.46] });
  return S.done({ walk: WALK, people: true, landmark: tops[0].clone().add(V(0, -1.6, 0)), cam: from(S, 2.9, 2.9, -0.1) });
}

// ------------------------------------------------------------------ east: the Lost City
function column(S, x, z, h, { capital = false, r = 0.62, key, lean = 0 }) {
  const H = S.frame(x, S.ground(x, z) - 0.25, z, 0, 0, lean);
  const flute = (a, b, L) => {
    const g = new THREE.CylinderGeometry(a, b, L, 32), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (Math.round((Math.atan2(p.getX(i), p.getZ(i)) / Math.PI) * 16) % 2) { p.setX(i, p.getX(i) * 0.9); p.setZ(i, p.getZ(i) * 0.9); }
    g.computeVertexNormals();
    return g;
  };
  H(key, boxGeo(r * 2.7, 0.4, r * 2.7), 0, 0.3, 0); H(key, cylGeo(r * 1.16, r * 1.28, 0.3, 20), 0, 0.62, 0);
  let y = 0.75;
  for (let i = 0; y < h - 0.2; i++) { // its drums, each slipped a little on the one below
    const L = Math.min(1.5, h - y), t = y / 8;
    H(key, flute(r * (1 - 0.14 * (t + L / 8)), r * (1 - 0.14 * t), L), 0.05 * (S.r('dr', x, z, i) - 0.5), y + L / 2, 0.05 * (S.r('dr', x, z, i, 1) - 0.5), S.r('dr', x, i) * 0.4);
    y += L + 0.02;
  }
  if (!capital) return H(key, new THREE.DodecahedronGeometry(r * 0.62, 0).scale(1, 0.5, 1), 0.12, y, 0);
  H(key, cylGeo(r * 1.35, r * 0.88, 0.55, 20), 0, y + 0.27, 0); H(key, boxGeo(r * 2.9, 0.28, r * 2.9), 0, y + 0.68, 0);
  for (let k = 0; k < 8; k++) H(key, new THREE.SphereGeometry(0.2, 8, 6).scale(0.8, 1.3, 0.5), Math.sin(k * 0.785) * r * 1.12, y + 0.3, Math.cos(k * 0.785) * r * 1.12, k * 0.785, 0.4);
  return null;
}
/** The head of a great statue, about 2.5 high, looking along +z of the frame. */
function statueHead(put, st, dark) {
  const ball = (r, sx, sy, sz, x, y, z, k = st, rx = 0) => put(k, new THREE.SphereGeometry(r, 26, 20).scale(sx, sy, sz), x, y, z, 0, rx);
  ball(1, 0.84, 0.98, 0.98, 0, 1.55, -0.12); // the skull
  ball(0.8, 0.86, 1.12, 0.72, 0, 1.08, 0.3); ball(0.4, 1.15, 0.72, 0.85, 0, 0.4, 0.5); // the face and the chin
  put(st, new THREE.CylinderGeometry(0.06, 0.19, 0.66, 4).rotateY(Math.PI / 4).scale(1, 1, 1.15), 0, 1.16, 0.88, 0, -0.2); ball(0.14, 1.15, 0.7, 0.9, 0, 0.88, 1.0); // the nose
  for (const s of [-1, 1]) {
    ball(0.2, 1.15, 0.72, 0.6, s * 0.3, 1.35, 0.76, dark); ball(0.145, 1.1, 0.72, 0.8, s * 0.3, 1.33, 0.8); // the eyes in their hollows
    put(st, new THREE.CapsuleGeometry(0.075, 0.4, 4, 10).rotateZ(Math.PI / 2 - s * 0.16), s * 0.31, 1.56, 0.83, s * 0.28); // the brows
    ball(0.26, 0.9, 0.85, 0.6, s * 0.4, 0.95, 0.62); ball(0.2, 0.45, 1.25, 0.8, s * 0.84, 1.2, 0.02); // the cheeks, the ears
  }
  ball(0.2, 1.35, 0.32, 0.6, 0, 0.67, 0.86, dark); ball(0.2, 1.3, 0.34, 0.75, 0, 0.73, 0.87, st, 0.2); ball(0.19, 1.1, 0.42, 0.75, 0, 0.6, 0.85); // the mouth
  put(st, new THREE.CylinderGeometry(0.52, 0.62, 0.8, 14), 0, 0.02, -0.16, 0, 0.1);
  for (let i = 0; i < 88; i++) { // the curls, under a fillet
    const a = i * 2.39996, v = 1 - ((i + 0.5) / 88) * 1.15, r = Math.sqrt(1 - Math.min(1, v * v)), x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (z > 0.35 && v < 0.5) continue;
    put(st, new THREE.IcosahedronGeometry(0.17, 1), x * 0.86, 1.58 + v * 0.98, -0.12 + z * 0.99);
  }
  put(st, new THREE.TorusGeometry(0.93, 0.06, 6, 36).rotateX(Math.PI / 2 + 0.16).scale(0.94, 1, 1.06), 0, 1.86, -0.12);
}
function lostcity(args) {
  const S = site(args, { phase: 0.16, sun: 64, fog: 0.007, rise: (x, z) => 1.6 * smooth(-14, -17, z), tint: (c, x, z) => c.set('#8f8552').lerp(new THREE.Color('#6b7d3c'), 0.5 + 0.5 * Math.sin(x * 0.7 + 1) * Math.cos(z * 0.6)) });
  const st = S.tone('#cdb88c', { roughness: 0.85 }), dark = S.tone('#8f8064'), leaf = S.tone('#4a7030'), leaf2 = S.tone('#638a3a');
  // the old avenue, its slabs lifted and grown over, and the steps at its end
  for (let i = 0; i < 12; i++) for (let j = -2; j <= 2; j++) if (S.r('slab', i, j) > 0.22) S.on(S.tone(j % 2 ? '#b9ab8c' : '#a99c80'), boxGeo(1.12, 0.16, 1.36), j * 1.2, -0.05 + 0.03 * S.r('slab', i, j, 1), 2.4 - i * 1.45, 0.06 * (S.r('slab', i, j, 2) - 0.5), 0.03 * (S.r('slab', i, j, 3) - 0.5));
  for (let i = 0; i < 5; i++) S.put(st, boxGeo(11 - i * 0.3, 0.36, 0.8), 0, S.ground(0, -13) + 0.05 + i * 0.33, -14.1 - i * 0.66);
  // columns along it: some whole, most broken
  const col = (x, z, h, o) => column(S, x, z, h, { key: st, ...o });
  col(-4.7, -6.5, 3.2); col(-5.3, -10.5, 6.6, { capital: true }); col(-5.3, -14.3, 6.6, { capital: true }); col(4.6, -12.4, 2.0); col(4.5, -15.5, 4.6, { lean: -0.04 });
  S.put(st, boxGeo(1.4, 0.9, 6.1), -5.3, S.ground(-5.3, -12.4) + 7.75, -12.4); S.put(st, boxGeo(1.75, 0.26, 6.5), -5.3, S.ground(-5.3, -12.4) + 8.32, -12.4); // the beam they still carry
  // half an arch at the top of the steps
  const A = S.frame(1.5, S.ground(0, -19.5), -19.5), R0 = 3.1, spring = 5, mid = R0 + 0.8;
  for (const [x, h] of [[-R0 - 0.9, spring], [R0 + 0.9, spring - 1.9]]) for (let y = 0; y < h - 0.1; y += 0.85) A(st, boxGeo(1.8 + 0.06 * (S.r('pr', x, y) - 0.5), 0.83, 1.8), x, y + 0.42, 0);
  A(st, boxGeo(2.2, 0.35, 2.2), -R0 - 0.9, spring + 0.1, 0);
  for (let i = 0; i < 8; i++) { const a = Math.PI - (i + 0.5) * (Math.PI / 14); A(i % 2 ? st : S.tone('#bda97e'), boxGeo(1.55, 0.83, 1.7), Math.cos(a) * mid, spring + 0.2 + Math.sin(a) * mid, 0, 0, 0, a); }
  A(st, cutWall([[-R0 - 1.8, 0.2], [-R0 - 1.8, 6.1], [-3.4, 6.3], [-3.2, 5.5], [-2.5, 5.4], [-2.3, 4.7], [-1.6, 4.6], ...Array.from({ length: 7 }, (_, i) => { const a = 1.98 + (i / 6) * (Math.PI - 1.98); return [Math.cos(a) * (R0 + 1.5), Math.sin(a) * (R0 + 1.5)]; })], [], 1.5), 0, spring, 0);
  // the stone head, fallen from its statue
  const [hx, hz] = [2.5, -6.0];
  statueHead(S.frame(hx, S.ground(hx, hz) + 0.12, hz, -0.42, -0.16, 0.36, 1.12), st, dark);
  for (const [x, z, a, L] of [[4.6, -8.6, 0.5, 1.5], [-2.6, -9.4, 1.2, 1.3], [1.5, -11.6, 2.3, 1.2]]) S.on(st, cylGeo(0.56, 0.56, L, 18).rotateZ(Math.PI / 2), x, 0.42, z, a);
  for (let i = 0; i < 26; i++) { const s = 0.14 + 0.3 * S.r('rb', i, 2) ** 2; S.on(st, boxGeo(s * 1.5, s, s * 1.2), (S.r('rb', i) - 0.5) * 11, s * 0.35, -7.5 - 8 * S.r('rb', i, 1), i, 0.3, 0.2); }
  // ivy and young trees through it
  ivy(S, S.frame(-5.3, S.ground(-5.3, -10.5), -10.5, 0.5), leaf, [[0, 6.8, 0.8], [0.1, 3.4, 0.7]], { z: 0.62, n: 120, h: 4.2, w: 1.1, s: 0.19 });
  ivy(S, S.frame(-5.3, S.ground(-5.3, -12), -12.4, Math.PI / 2), leaf2, [[1.2, 8.4, 1], [-1.4, 8.4, 1.1]], { z: 0.74, n: 110, h: 2.4, w: 2, s: 0.2 });
  ivy(S, A, leaf2, [[-4, 9.2, 1.3], [-2.4, 8.4, 0.8]], { z: 0.95, n: 130, h: 5, w: 1.7, s: 0.22 });
  ivy(S, S.frame(-4.7, S.ground(-4.7, -6.5), -6.5, 0.4), leaf2, [[0, 3, 0.8]], { z: 0.62, n: 100, h: 2.8, w: 1.1, s: 0.17 });
  woods(S, 'broad', [...edge(S, 'wood', 80, 22, 80, -12, (x, z) => z < -27 || Math.abs(x) > 12, [1, 1.8]), { x: 7.4, z: -11, s: 0.8 }, { x: -8.4, z: -8, s: 0.9 }, { x: 3.6, z: -20.5, s: 0.62 }], ['#5f8236', '#6f9140', '#4f7230', '#7d9446']);
  tufts(S, 1500, meadow(S, 'grass', 8, -18), { colors: ['#8a9448', '#a39a54', '#6f8a40', '#b0a260'], h: [0.14, 0.4] });
  return S.done({ walk: WALK, offsets: ASIDE, landmark: V(hx, S.ground(hx, hz) + 1.8, hz), cam: from(S, 2.6, 2.8, 0.05) });
}

// ------------------------------------------------------------------ south: the Silver Lake
function lake(args) {
  const S = site(args, { phase: 0.52, sun: 62, fog: 0.007,
    rise: (x, z) => -2.6 * smooth(-4.4 + 0.7 * Math.sin(x * 0.35), -13, z) * (1 - smooth(-72, -86, z)) + 4 * smooth(-78, -120, z),
    tint: (c, x, z) => c.offsetHSL(0, -0.1, 0.07).lerp(new THREE.Color('#b0a488'), 0.85 * smooth(-1.8, -4, z + 0.6 * Math.sin(x * 0.7)) * smooth(-30, -12, z)) });
  const y = S.ground(0, 0) - 0.62;
  pool(S, { x0: -110, x1: 110, z0: -100, z1: -3, y, color: '#8fa6bb' });
  mountains(S, [{ x: -34, z: -118, r: 40, h: 25, snow: 0.72 }, { x: 22, z: -124, r: 46, h: 31, snow: 0.68 }, { x: 74, z: -112, r: 36, h: 20 }], { rock: ['#565a72', '#6d7088'], rough: 0.8 });
  woods(S, 'fir', Array.from({ length: 90 }, (_, i) => ({ x: (S.r('shore', i) - 0.5) * 130, z: -83 - 12 * S.r('shore', i, 1), s: 0.9 + 0.8 * S.r('shore', i, 2) })), PINES);
  woods(S, 'fir', [{ x: -8.6, z: -5.5, s: 1.05 }, { x: -10.5, z: -9, s: 1.2 }, { x: -7.6, z: -1.2, s: 0.8 }], PINES);
  // the old boat, drawn up on the stones and forgotten
  const [bx, bz] = [2.1, -3.3], boat = new THREE.Group(), hull = rowboat(S.M);
  hull.traverse((o) => { if (o.isMesh) o.material = S.mat(S.tone(o.material === S.M.woodDark ? '#4a3d30' : '#8a7761')); });
  boat.add(hull);
  boat.position.set(bx, S.ground(bx, bz) + 0.06, bz); boat.rotation.set(0.07, 2.25, 0.2); boat.scale.setScalar(1.55);
  S.group.add(boat);
  S.on('woodDark', cylGeo(0.09, 0.11, 1.3, 7), 3.9, 0.5, -1.2, 0, 0, 0.12); S.on(S.tone('#7d6b4c'), new THREE.TorusGeometry(0.14, 0.035, 6, 12).rotateX(Math.PI / 2), 3.86, 0.8, -1.2);
  // what is left of a jetty
  for (let i = 0; i < 5; i++) for (const s of [-0.7, 0.7]) S.put('woodDark', cylGeo(0.09, 0.1, 2.6, 7), -4.1 + s + i * 0.12, y + 0.2 - 0.3 * S.r('jet', i, s), -6 - i * 1.7, 0, 0, 0.1 * (S.r('jet', i, s, 1) - 0.5));
  for (const i of [0, 1, 2, 4, 5, 7, 11]) S.put('wood', boxGeo(1.7, 0.07, 0.36), -4.1 + i * 0.05, y + 0.72 + 0.05 * S.r('pl', i), -5.8 - i * 0.55, 0.12 * (S.r('pl', i, 1) - 0.5));
  const reed = (x0, z0, k) => (i) => [x0 + 3 * (S.r('reed', k, i) - 0.5), z0 + 2.2 * (S.r('reed', k, i, 1) - 0.5)];
  for (const [x, z, k] of [[-6.6, -5.2, 0], [5.4, -5, 1]]) tufts(S, 55, reed(x, z, k), { colors: ['#7d7a48', '#8f8650'], h: [0.9, 1.9], wide: 1.5, blades: 8 });
  for (let i = 0; i < 130; i++) { const s = 0.05 + 0.13 * S.r('peb', i, 2) ** 2; S.on(S.tone(['#8b8680', '#a09a90', '#6f6c6a'][i % 3]), new THREE.DodecahedronGeometry(s, 0).scale(1.3, 0.6, 1), (S.r('peb', i) - 0.5) * 13, s * 0.2, -2.3 - 2.4 * S.r('peb', i, 1), i); }
  const near = meadow(S, 'grass', 8, -3);
  tufts(S, 1100, (i) => { const q = near(i); return q[1] > -2.4 ? q : null; }, { colors: ['#93a35c', '#a3ac68', '#839454'] });
  mist(S, [[-20, 1.3, -50, 60, 5], [18, 1.6, -62, 70, 6], [0, 3, -78, 90, 8], [8, 1.0, -30, 40, 2.6]], { color: '#f2dcd8', a: 0.34 });
  birds(S, 5, [3, y + 9, -34], 7, '#3a3540', 1.3);
  return S.done({ walk: WALK, offsets: ASIDE, landmark: V(bx, S.ground(bx, bz) + 0.75, bz), cam: from(S, 2.9, 2.1, 0) });
}

// ------------------------------------------------------------------ south: the Fishing Village
function fishers(args) {
  const S = site(args, { phase: 0.02, sun: 55, fog: 0.003, rise: (x, z) => -2.6 * smooth(-7.5 - 0.35 * x, -14 - 0.35 * x, z), tint: (c, x, z) => c.lerp(new THREE.Color('#d8c493'), smooth(2, -3, z + 0.35 * x + 0.8 * Math.sin(x * 0.8))) });
  const y = S.ground(0, 0) - 0.7, wood = S.tone('#8f7455'), dark = 'woodDark';
  pool(S, { x0: -120, x1: 120, z0: -128, z1: -2, y, color: '#2f86a3' });
  hut(S, -6.4, -15.5, 0.5, { walls: wood, stilts: 1.3, w: 4.6, d: 3.8 });
  plume(S, hut(S, 4.0, -10.6, -0.35, { walls: wood, stilts: 0.8, w: 4.8, d: 4 }), { h: 6, size: 1.3, wind: 3 });
  plume(S, hut(S, -9.6, -24, 0.4, { walls: S.tone('#7d664a'), stilts: 1.7, w: 5, d: 4, roof: 2.3 }), { h: 6, size: 1.3, wind: 3 });
  hut(S, 8.4, -17.5, -0.5, { walls: wood, stilts: 1.6, w: 4.4, d: 3.8 });
  // the jetty out between the huts, boats by it, a sail far out
  for (let i = 0; i < 34; i++) S.put('wood', boxGeo(1.7, 0.08, 0.4), 0.2, y + 1.0, -8.2 - i * 0.45, 0.04 * (S.r('j', i) - 0.5));
  for (let i = 0; i < 6; i++) for (const s of [-0.75, 0.75]) S.put(dark, cylGeo(0.09, 0.1, 3.6, 7), 0.2 + s, y - 0.3, -8.6 - i * 2.9);
  [[-2.3, -15, 0.15], [2.4, -16.5, -0.2]].forEach(([x, z, a], i) => {
    const b = rowboat(S.M);
    b.rotation.y = a; b.scale.setScalar(1.25);
    S.group.add(b);
    S.onFrame((t) => { b.position.set(x, y - 0.12 + 0.04 * Math.sin(t * 1.5 + i * 2), z); b.rotation.z = 0.05 * Math.sin(t * 1.2 + i); });
  });
  const sail = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 5, 0), V(3, 0.2, 0)]);
  sail.computeVertexNormals();
  S.mesh(sail, 'sail', -9, y + 0.8, -60).scale.setScalar(1.5); S.put(dark, boxGeo(5.5, 0.8, 1.6), -7.6, y + 0.3, -60);
  // the nets drying between their poles, fish on a rack, barrels
  const net = S.tone('#c9b487'), n = S.frame(-5.4, S.ground(-5.4, -3.6), -3.6, 0.95), sag = (f) => 2.35 - 0.38 * Math.sin(Math.PI * f);
  for (const x of [0, 1.9, 3.8]) n(dark, cylGeo(0.055, 0.07, 2.7, 7), x, 1.2, 0);
  for (let k = 0; k < 2; k++) for (let i = 0; i <= 9; i++) {
    n(net, cylGeo(0.014, 0.014, 1.5, 4), k * 1.9 + (i * 1.9) / 9, sag(i / 9) - 0.75, 0.02);
    if (i < 8) for (let j = 0; j < 9; j++) { const a = sag(j / 9), b = sag((j + 1) / 9); n(net, cylGeo(0.014, 0.014, 0.225, 4).rotateZ(Math.PI / 2), k * 1.9 + ((j + 0.5) * 1.9) / 9, (a + b) / 2 - i * 0.2, 0.02, 0, 0, Math.atan2(b - a, 0.211)); }
  }
  const rack = S.frame(4.6, S.ground(4.6, -4.4), -4.4, -0.35), scales = S.tone('#b9c4cc', { metalness: 0.3, roughness: 0.4 });
  for (const x of [-1.2, 1.2]) rack(dark, cylGeo(0.05, 0.06, 2, 6), x, 0.95, 0);
  for (const h of [1.3, 1.85]) {
    rack(dark, cylGeo(0.03, 0.03, 2.6, 6).rotateZ(Math.PI / 2), 0, h, 0);
    for (let i = 0; i < 9; i++) { rack(scales, new THREE.SphereGeometry(0.06, 8, 6).scale(0.75, 2.7, 0.45), -1 + i * 0.25, h - 0.2, 0); rack(scales, new THREE.ConeGeometry(0.055, 0.1, 4).scale(1, 1, 0.3), -1 + i * 0.25, h - 0.39, 0); }
  }
  for (const [x, z, s] of [[6.1, -5.4, 0.34], [6.7, -5.0, 0.3]]) S.on('wood', cylGeo(s, s * 0.85, s * 1.5, 12), x, s * 0.75, z);
  local(S, { x: 0.7, z: -5.4, color: JOBS.fisherman.color, wave: 0.02 });
  local(S, { x: 2.9, z: -5.5, color: '#a0643c', wave: 0.2, side: -1 });
  const near = meadow(S, 'grass', 8, -4);
  tufts(S, 900, (i) => { const q = near(i); return q[1] + 0.35 * q[0] > 0.6 ? q : null; }, { colors: ['#7f9a48', '#93a552', '#b3a862'] });
  mountains(S, [{ x: -60, z: -122, r: 46, h: 9, y: -3 }, { x: 70, z: -126, r: 56, h: 11, y: -3 }], { rock: ['#56754a', '#64805a'], rough: 0.3 });
  birds(S, 7, [1, y + 9.5, -18], 6, '#ffffff', 1);
  return S.done({ walk: WALK, people: true, landmark: V(3.2, S.ground(4.0, -10.6) + 4.2, -10.6), cam: from(S, 3.1, 2.5, -0.1) });
}

// ------------------------------------------------------------------ south: the Mill Village
/** A windmill at (x, z), `s` its size, its sails turning toward `ry`; returns the sails' middle. */
function mill(S, x, z, ry, s, speed) {
  const y = S.ground(x, z) - 0.3, H = S.frame(x, y, z, ry, 0, 0, s), L = 5.6, dark = 'woodDark';
  H(S.tone('#efe7d6'), cylGeo(1.75, 2.7, 7.6, 20), 0, 3.8, 0); H('stoneDark', cylGeo(2.72, 2.86, 1.1, 20), 0, 0.5, 0);
  H(dark, cylGeo(1.95, 1.95, 0.22, 20), 0, 7.6, 0); H('roofRed', cylGeo(0.08, 2.15, 2.4, 20, 2), 0, 8.9, 0);
  H(dark, boxGeo(1.15, 2, 0.2), 0, 1.0, 2.62, 0, -0.12); H('soil', boxGeo(0.9, 1.8, 0.1), 0, 0.95, 2.74, 0, -0.12);
  for (const h of [3.6, 5.7]) { H(dark, boxGeo(0.8, 0.95, 0.14), 0, h, 2.86 - h * 0.125, 0, -0.12); H('window', boxGeo(0.56, 0.7, 0.1), 0, h, 2.93 - h * 0.125, 0, -0.12); }
  H(dark, cylGeo(0.2, 0.2, 1.7, 10).rotateX(Math.PI / 2), 0, 7.9, 2.0);
  const g = new THREE.Group(), hub = V(0, 7.9 * s, 2.95 * s).applyAxisAngle(V(0, 1, 0), ry).add(V(x, y, z));
  S.mesh(cylGeo(0.34, 0.34, 0.4, 12).rotateX(Math.PI / 2), dark, 0, 0, 0, g);
  for (let k = 0; k < 4; k++) {
    const add = (geo, m) => S.mesh(geo.rotateZ(k * (Math.PI / 2)), m, 0, 0, 0, g);
    add(boxGeo(0.16, L, 0.16).translate(0, L / 2, 0), dark);
    add(new THREE.BoxGeometry(1.15, L - 1.5, 0.04).translate(0.66, L / 2 + 0.65, 0.02), 'sail');
    for (let i = 0; i < 7; i++) add(boxGeo(1.3, 0.06, 0.08).translate(0.62, 1.45 + i * 0.68, 0.05), dark);
    add(boxGeo(0.07, L - 1.4, 0.08).translate(1.25, L / 2 + 0.65, 0.05), dark);
  }
  g.position.copy(hub); g.scale.setScalar(s);
  S.group.add(g);
  S.onFrame((t) => g.rotation.set(0, ry, t * speed + x, 'YXZ'));
  return hub;
}
function millvillage(args) {
  const S = site(args, { phase: 0.1, sun: 58, fog: 0.004, rise: (x, z) => hill(x, z, 3, -17, 1.6, 14) + 3.4 * smooth(-28, -60, z), tint: (c, x, z) => c.set('#7f8f42').lerp(new THREE.Color('#c9a748'), 0.8 * smooth(-22, -30, z)) });
  const hub = mill(S, 2.2, -15.5, -0.1, 1.12, 0.75), lane = (z) => -0.6 + 0.9 * Math.sin(z * 0.16);
  mill(S, -7.6, -31, 0.2, 1.1, 0.62);
  const tim = { walls: 'timber', top: 'roofRed', h: 2.2, roof: 2 };
  plume(S, hut(S, -4.5, -13, 0.45, { ...tim, w: 4.6, chimney: [1.3, 0] }), { h: 6, size: 1.2, wind: 2.6, a: 0.4 });
  hut(S, 9.4, -20, -0.5, { ...tim, w: 4.8 }); hut(S, -1.6, -27, 0.1, { ...tim, w: 4.6 });
  // the wheat, standing ripe on both sides of the lane and over the hill behind
  const homes = [[-7.6, -31, 4.2], [-1.6, -27, 4], [9.4, -20, 4.6]];
  tufts(S, 5200, (i) => {
    const far = i % 3 === 0, z = far ? -24 - 26 * S.r('wh', i) : -2.6 - 5.6 * S.r('wh', i), x = (S.r('wh', i, 1) - 0.5) * (far ? 44 : 19), d = x - lane(z);
    if (far ? homes.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) : Math.abs(d) < 2.5 + 0.2 * Math.sin(z * 3) || (d > 0 && z < -7.4)) return null;
    return [x, z];
  }, { colors: ['#dcb04a', '#e4bc5a', '#c8963a'], h: [0.85, 1.15], wide: 1.2, blades: 6, ears: true });
  for (let i = 0; i < 40; i++) { const z = 8 - i * 0.6; S.on(S.tone('#a88a58'), new THREE.SphereGeometry(1, 10, 5).scale(1.05, 0.05, 0.8), lane(z) + 0.2 * (S.r('la', i) - 0.5), -0.01, z, i); }
  for (const [x, z, s] of [[5.2, -10.9, 0.36], [5.8, -11.2, 0.33], [5.5, -11.8, 0.36]]) S.on(S.tone('#d8cba8'), new THREE.SphereGeometry(s, 12, 9).scale(1, 1.25, 0.85), x, s * 1.05, z); // sacks of flour
  local(S, { x: 0.8, z: -5.0, color: JOBS.miller.color, wave: 0.02 });
  local(S, { x: -2.3, z: -6.0, color: JOBS.farmer.color, wave: 0.18, side: -1 });
  local(S, { x: 3.0, z: -9.4, color: '#8f4a4a', wave: 0.3, side: -1 });
  woods(S, 'broad', [...edge(S, 'wood', 46, 46, 96, -8, () => true, [1, 1.6]), { x: 8.6, z: -12.5, s: 0.9 }], LEAVES);
  const near = meadow(S, 'grass', 8, -12);
  tufts(S, 1200, (i) => { const q = near(i); return Math.abs(q[0] - lane(q[1])) > 1.1 ? q : null; }, { colors: ['#7f9a44', '#93a850', '#6f8a3c'] });
  birds(S, 5, [-2, S.ground(0, 0) + 13, -24], 6, '#2a2a2a', 0.9);
  return S.done({ walk: WALK, people: true, tagsUp: 0.22, landmark: hub, cam: from(S, 2.9, 3.9, 0.1) });
}

// ------------------------------------------------------------------ west: the Standing Stones
/** A rough standing stone, `w` x `h` x `d` from its foot, its faces weathered (`k` which one). */
function menhir(S, w, h, d, k) {
  const g = new THREE.BoxGeometry(w, h, d, 3, 7, 2).translate(0, h / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), j = (a) => S.r('men', k, a, Math.round(x * 50), Math.round(y * 50), Math.round(z * 50)) - 0.5, t = y / h;
    const s = 1.08 - 0.26 * t - 0.14 * smooth(0.86, 1, t);
    p.setXYZ(i, x * s + j(0) * 0.2, y + j(1) * 0.26 * (t > 0.95 ? 1.5 : 0.6) + (t > 0.95 ? x * 0.25 * (k % 2 ? 1 : -1) : 0), z * s + j(2) * 0.18);
  }
  return g;
}
function stones(args) {
  const C = [0.1, -10.8], R = 7.4;
  const S = site(args, { phase: 0.3, sun: 205, fog: 0.016, rise: (x, z) => hill(x, z, ...C, 1.5, 15), tint: (c, x, z) => c.set('#5b7340').offsetHSL(0, 0, 0.03 * Math.sin(x * 0.8 + z)) });
  const rock = ['#8b8a84', '#7c7c78', '#96938a'].map((c) => S.tone(c, { flatShading: true })), moss = S.tone('#6d7f4a', { flatShading: true });
  const stand = (a, w, h, d, k, lean = 0.02) => { const x = C[0] + Math.sin(a) * R, z = C[1] + Math.cos(a) * R; S.on(rock[k % 3], menhir(S, w, h * 1.3, d, k), x, -0.35, z, a + 0.1 * ((k % 3) - 1), lean); return [x, z]; };
  // the ring, open toward the Explorers; two great pairs at the back still carry their lintel
  [[0.62, 4.2], [1.06, 4.6], [1.5, 4.3], [1.95, 4.8], [4.35, 4.7], [4.8, 4.2], [5.25, 4.6], [5.68, 4.0]].forEach(([a, h], k) => stand(a, 1.5 + 0.3 * (k % 2), h, 0.95, k, k === 2 ? 0.12 : 0.02));
  const pair = (a, h, k) => {
    const p = [a - 0.17, a + 0.17].map((b, i) => stand(b, 1.65, h, 1.2, k + i));
    S.put(rock[(k + 1) % 3], menhir(S, 1.15, 4.7, 1.25, k + 5).translate(0, -2.35, 0).rotateZ(Math.PI / 2), (p[0][0] + p[1][0]) / 2, Math.min(...p.map((q) => S.ground(...q))) + h * 1.3 - 0.2, (p[0][1] + p[1][1]) / 2, a);
  };
  pair(Math.PI - 0.34, 6.4, 20); pair(Math.PI + 0.36, 5.9, 30); stand(2.36, 1.5, 4.9, 1, 14); stand(3.98, 1.5, 4.4, 1, 15);
  // one has fallen; the low stone in the middle
  S.on(rock[1], menhir(S, 1.5, 4.4, 0.9, 41).rotateZ(Math.PI / 2).translate(2.2, 0.35, 0), 2.2, 0, -5.2, 0.3);
  S.on(rock[0], menhir(S, 2.6, 1.0, 1.5, 42), C[0], -0.25, C[1] - 0.5, 0.2);
  for (let i = 0; i < 26; i++) { const a = S.r('mo', i) * TAU; S.on(moss, new THREE.SphereGeometry(0.4, 7, 5).scale(1.2, 0.35, 0.9), C[0] + Math.sin(a) * (R + 0.9 * (S.r('mo', i, 1) - 0.5)), 0, C[1] + Math.cos(a) * (R + 0.6 * (S.r('mo', i, 2) - 0.5)), a); }
  mountains(S, [{ x: -50, z: -96, r: 46, h: 13 }, { x: 40, z: -104, r: 56, h: 16 }], { rock: ['#5b6f58', '#677a62'], rough: 0.3 });
  tufts(S, 2300, meadow(S, 'grass', 8, -26), { colors: ['#6f8a48', '#7f9650', '#5d7840', '#99a060'], h: [0.18, 0.5] });
  mist(S, [[-7, 0.6, -10, 16, 2.6], [7, 0.7, -14, 18, 3], [0, 0.8, -22, 26, 3.4], [-3, 0.5, -5, 12, 1.6], [0, 2.5, -40, 60, 8]], { color: '#eef0ea', a: 0.4 });
  return S.done({ walk: WALK, landmark: V(C[0] + Math.sin(Math.PI - 0.34) * R, S.ground(0, -18) + 6.6, C[1] - R + 0.5), cam: from(S, 1.9, 3.0, -0.05) });
}

// ------------------------------------------------------------------ west: the Broken Abbey
function abbey(args) {
  const S = site(args, { phase: 0.2, sun: 118, fog: 0.005, tint: (c, x, z) => c.set('#5f8038').offsetHSL(0, 0, 0.03 * Math.sin(x * 1.1) * Math.cos(z * 0.9)) });
  const g0 = S.ground(0, -10) - 0.1, st = 'stone', dk = 'stoneDark', Z1 = -20, bay = 4.6;
  // the end wall, its gable broken off, the great window empty but for a piece of its tracery
  const E = S.frame(0, g0, Z1), win = lancet(0, 2.6, 4.6, 8.8, 9);
  E(st, cutWall([[-6.2, -0.6], [6.2, -0.6], [6.2, 6.4], [5.7, 6.4], [5.7, 7.3], [5.0, 7.5], [4.9, 8.6], [4.1, 8.8], [3.9, 10.2], [3.0, 10.6], [2.7, 12.1], [1.9, 12.4], [1.6, 13.6], [0.6, 13.9], [0.2, 15.3], [-0.7, 15.5], [-1.2, 14.8], [-2.2, 14.2], [-3.6, 12.2], [-5, 10.2], [-6.2, 8.6]], [win, lancet(-4.4, 2.8, 1.2, 4.2), lancet(4.4, 2.8, 1.2, 3.2)], 0.9));
  E(dk, cutWall(lancet(0, 2.3, 5.2, 9.4, 9), [win], 1.1), 0, 0, 0.1);
  E(st, boxGeo(0.24, 4.7, 0.34), 0, 4.9, 0); E(st, boxGeo(4.6, 0.22, 0.5), 0, 2.6, 0.1);
  for (const q of [[[0, 7.2], [-0.3, 8.8], [-1.35, 10.2]], [[0, 7.2], [0.14, 8.1], [0.5, 8.8]]]) E(st, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q.map(([x, y]) => V(x, y, 0))), 10, 0.13, 6)); // (one branch of it still holds)
  for (const [s, h] of [[-1, 10], [1, 7]]) { E(st, boxGeo(1.3, h, 1.8), s * 6.4, h / 2 - 0.4, 0.2); E('slate', boxGeo(1.4, 0.25, 2), s * 6.4, h - 0.3, 0.2, 0, 0.3); }
  // the arches of the nave on both sides, coming toward us and lower and lower; no roof
  const side = (x, tops) => tops.forEach(([a, b], i) => {
    const f = S.frame(x, g0, Z1 + 0.5 + i * bay, -Math.PI / 2), jag = (k) => lerp(a, b, k) - 1.0 * Math.sin(k * Math.PI) + 0.7 * (S.r('jag', x, i, k) - 0.5);
    f(st, cutWall([[0, -0.6], [bay, -0.6], [bay, b], ...[0.8, 0.78, 0.5, 0.47, 0.2, 0.18].map((k, j) => [bay * k, Math.max(6.5, jag(k) + (j % 2 ? -0.35 : 0.2))]), [0, a]], [lancet(bay / 2, -0.55, 3.1, 6.2)], 0.85));
    f(dk, cutWall(lancet(bay / 2, -0.6, 3.6, 6.6), [lancet(bay / 2, -0.55, 3.1, 6.2)], 1.0));
    for (const c of [0, bay]) { f(dk, cylGeo(0.5, 0.56, 4, 10), c, 1.6, 0); f(dk, cylGeo(0.66, 0.5, 0.35, 10), c, 3.75, 0); f(dk, cylGeo(0.66, 0.7, 0.4, 10), c, 0.1, 0); }
  });
  side(-4.9, [[9.6, 9.0], [9.0, 8.2], [8.2, 7.2]]); side(4.9, [[8.4, 8.2], [8.2, 7.0]]);
  // a last pillar on the right, snapped, and the stones that fell
  S.put(dk, cylGeo(0.5, 0.56, 2.6, 10), 4.9, g0 + 1.2, Z1 + 0.5 + bay * 3); S.put(dk, cylGeo(0.66, 0.7, 0.4, 10), 4.9, g0 + 0.1, Z1 + 0.5 + bay * 3);
  for (let i = 0; i < 24; i++) { const s = 0.2 + 0.34 * S.r('st', i, 3) ** 2; S.on(st, boxGeo(s * 1.6, s * 1.1, s * 1.2), (S.r('st', i) < 0.5 ? -1 : 1) * (2.6 + 1.7 * S.r('st', i, 1)), s * 0.3, -5.5 - 13 * S.r('st', i, 2), i, 0.3 * S.r('st', i, 4), 0.4 * S.r('st', i, 5)); }
  // ivy over it all
  const leaf = S.tone('#3d6427'), leaf2 = S.tone('#527c33');
  ivy(S, E, leaf, [[-5.2, 9, 1.4], [-3.3, 11, 1], [5.2, 6, 1.3], [2.9, 9.6, 0.8]], { z: 0.5, n: 120, h: 4.4, w: 1.8, s: 0.2 });
  ivy(S, E, leaf2, [[-5.4, 6, 1.2], [5.3, 4.5, 1]], { z: 0.56, n: 90, h: 3.6, w: 1.6, s: 0.18 });
  for (const [x, i, s] of [[-4.9, 1, 1], [-4.9, 2, 1], [4.9, 1, -1]]) ivy(S, S.frame(x + s * 0.45, g0, Z1 + 0.5 + i * bay, (s * Math.PI) / 2), i % 2 ? leaf : leaf2, [[0, 7, 1.2], [0.3 * s, 4.6, 1]], { n: 100, h: 4, w: 1.3, z: 0.08, s: 0.19 });
  // the bell, fallen and half in the grass
  const [bx, bz] = [1.0, -4.3], bell = S.frame(bx, S.ground(bx, bz) + 0.28, bz, 0.5, 0.35, -0.95), brass = S.tone('#a8873f', { metalness: 0.6, roughness: 0.45 });
  bell(S.tone('#7d8a5c', { metalness: 0.55, roughness: 0.5, side: THREE.DoubleSide }), lathe([[0.95, 0], [0.9, 0.08], [0.72, 0.4], [0.58, 0.9], [0.52, 1.2], [0.36, 1.42], [0.001, 1.48]], 28));
  for (const [r, y] of [[0.93, 0.06], [0.62, 0.78], [0.55, 1.12]]) bell(brass, new THREE.TorusGeometry(r, 0.04, 6, 28).rotateX(Math.PI / 2), 0, y, 0);
  bell('iron', new THREE.TorusGeometry(0.16, 0.05, 6, 12), 0, 1.58, 0);
  woods(S, 'broad', [...edge(S, 'wood', 70, 26, 80, -12, (x, z) => z < -28 || Math.abs(x) > 14, [1, 1.7]), { x: -8.6, z: -9, s: 1.1 }], LEAVES);
  tufts(S, 2400, meadow(S, 'grass', 8, -19), { colors: ['#6f9440', '#7fa348', '#5c8236', '#a3ab5c'], h: [0.18, 0.5] });
  birds(S, 5, [1, g0 + 17, -22], 5, '#1f1f22', 1);
  return S.done({ walk: WALK, landmark: V(0, g0 + 7.2, Z1), cam: from(S, 1.9, 3.6, -0.1) });
}

// ------------------------------------------------------------------ west: the Fallen Fort
function fallenfort(args) {
  const C = [0.4, -19], RP = 8;
  const S = site(args, { phase: 0.52, sun: 66, fog: 0.009, rise: (x, z) => 3.6 * smooth(15, 7.5, Math.hypot((x - C[0]) / 1.15, z - C[1])),
    tint: (c, x, z) => c.set('#8a7a58').lerp(new THREE.Color('#5a4d40'), smooth(17, 9, Math.hypot(x - C[0], z - C[1]))).offsetHSL(0, 0, 0.02 * Math.sin(x * 1.3 + z)) });
  const char = ['#2a2522', '#352d28', '#1f1b1a'].map((c) => S.tone(c, { roughness: 1 })), raw = S.tone('#5b4a38');
  // the palisade round the top: burnt stakes, gaps, some leaning out
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * TAU, gap = Math.sin(a * 3 + 1.2) + 0.7 * Math.sin(a * 7), k = S.r('pal', i);
    if (Math.min(a, TAU - a) < 0.36 || gap > 1.15 || k < 0.07) continue; // (the gate, where it fell)
    const x = C[0] + Math.sin(a) * RP * 1.15, z = C[1] + Math.cos(a) * RP, h = (gap > 0.6 ? 1.6 : 3.7) + 1.2 * k, r = 0.34;
    const f = S.frame(x, S.ground(x, z) - 0.5, z, k * 6, 0.16 * (S.r('pal', i, 1) - 0.5) + (k > 0.9 ? 0.4 : 0), 0.16 * (S.r('pal', i, 2) - 0.5));
    f(char[i % 3], cylGeo(r * 0.94, r, h, 8), 0, h / 2, 0);
    if (S.r('pal', i, 3) < 0.45) f(char[(i + 1) % 3], new THREE.ConeGeometry(r * 0.95, r * 3, 8), 0, h + r * 1.4, 0);
    else f(char[(i + 2) % 3], new THREE.ConeGeometry(r * 0.9, r * 2.2, 5), r * 0.2, h + r * 0.7, 0, 1, 0.3); // (splintered)
  }
  // the gate: two posts and a beam that slipped, one leaf hanging, the other flat on the path
  const gz = C[1] + RP + 0.1, gy = S.ground(C[0], gz), G = S.frame(C[0], gy - 0.5, gz);
  for (const [s, h] of [[-1, 7.2], [1, 5.6]]) { G(char[0], cylGeo(0.42, 0.48, h, 10), s * 2.6, h / 2, 0, 0, 0, s * -0.03); G(raw, new THREE.TorusGeometry(0.47, 0.06, 6, 16).rotateX(Math.PI / 2), s * 2.6, 3, 0); }
  G(char[1], cylGeo(0.3, 0.32, 6.4, 9).rotateZ(Math.PI / 2), 0.1, 5.75, 0.1, 0, 0, -0.2);
  const leafOf = (f, k) => {
    for (let i = 0; i < 6; i++) { const h = 3.6 - 1.4 * S.r('gl', k, i) ** 2; f(char[i % 3], boxGeo(0.38, h, 0.14), 0.2 + i * 0.4, h / 2, 0); }
    for (const y of [0.6, 1.8]) { f(raw, boxGeo(2.4, 0.26, 0.1), 1.2, y, 0.12); f('iron', boxGeo(2.3, 0.07, 0.04), 1.2, y, 0.18); }
  };
  leafOf(S.frame(C[0] - 2.2, gy + 0.1, gz + 0.1, -0.95, 0, -0.1), 0);
  leafOf(S.frame(C[0] + 0.4, S.ground(1.4, gz + 3.6) + 0.32, gz + 4.8, 0.25, -1.47), 1);
  // the watch platform behind, down on one leg; a torn banner still on its pole
  const W = S.frame(C[0] + 3.6, S.ground(C[0] + 3.6, C[1] - 1.5) - 0.3, C[1] - 1.5, 0.3, 0, -0.12);
  for (const x of [-1.3, 1.3]) for (const z of [-1.3, 1.3]) W(char[0], cylGeo(0.17, 0.2, 7.6, 8), x, 3.8, z);
  for (const i of [0, 1, 2, 3, 5, 6]) W(char[i % 3], boxGeo(0.42, 0.12, 3.2), -1.4 + i * 0.46, 5.6, 0);
  for (const z of [-1.3, 1.3]) { W(char[1], boxGeo(3.7, 0.16, 0.12), 0, 3, z, 0, 0, 0.75); W(char[1], boxGeo(3, 0.14, 0.12), 0, 6.6, z); }
  S.put(char[0], cylGeo(0.07, 0.09, 3, 7), C[0] - 2.6, gy + 7.5, gz); // (low enough to show under the zone's name)
  banner(S, 2.3, 1.3, '#6a211d', V(C[0] - 2.6, gy + 8.85, gz), { fly: true, ry: 0.15 });
  // shields left in the mud, rust on them; arrows in the ground, a cart's wheel
  const rust = S.tone('#8a4a28', { metalness: 0.45, roughness: 0.65 }), rust2 = S.tone('#6f5a48', { metalness: 0.5, roughness: 0.6 });
  for (const [x, z, ry, rx, s] of [[0.8, -4.0, 0.1, -0.5, 0.72], [-3.5, -5.3, 0.6, -0.75, 0.62], [3.9, -6.6, -0.2, -1.2, 0.6], [-2.5, -8.2, 0.3, -1.35, 0.6]]) {
    const f = S.frame(x, S.ground(x, z) + s * 0.75 * Math.cos(rx) + 0.06, z, ry, rx);
    f(rust2, cylGeo(s, s, 0.07, 22).rotateX(Math.PI / 2)); f(rust, new THREE.TorusGeometry(s, 0.05, 6, 24), 0, 0, 0.02);
    f(rust, new THREE.SphereGeometry(s * 0.28, 12, 8, 0, TAU, 0, 1.5).rotateX(Math.PI / 2), 0, 0, 0.03); f(S.tone('#7a2a22'), boxGeo(s * 1.8, s * 0.22, 0.02), 0, 0, 0.045, 0, 0, 0.7);
  }
  for (let i = 0; i < 16; i++) { const x = (S.r('ar', i) - 0.5) * 11, z = -3.6 - 5 * S.r('ar', i, 1), f = S.frame(x, S.ground(x, z) - 0.06, z, S.r('ar', i, 2) * 0.8, -0.5, 0.2); f('wood', cylGeo(0.022, 0.022, 0.85, 5), 0, 0.42, 0); for (const a of [0, 1.57]) f(S.tone('#8d7d68'), boxGeo(0.07, 0.16, 0.012), 0, 0.76, 0, a); }
  const wheel = S.frame(-4.3, S.ground(-4.3, -3.4) + 0.5, -3.4, 0.9, -0.5);
  wheel(raw, new THREE.TorusGeometry(0.68, 0.07, 6, 24)); for (let i = 0; i < 5; i++) wheel(raw, boxGeo(0.06, 0.66, 0.06).translate(0, 0.33, 0), 0, 0, 0, 0, 0, i * 1.05);
  // crows on the slipped beam, and over it all
  const k = S.tone('#121214');
  for (const [x, ry] of [[0.7, 0.5], [1.6, -0.4]]) {
    const f = S.frame(C[0] + x, gy + 5.56 - (x - 0.1) * 0.203, gz + 0.1, ry);
    f(k, new THREE.SphereGeometry(0.15, 10, 8).scale(0.85, 0.95, 1.6), 0, 0.14, 0, 0, -0.35); f(k, new THREE.SphereGeometry(0.095, 8, 7), 0, 0.31, 0.2);
    f(k, new THREE.ConeGeometry(0.035, 0.14, 5).rotateX(Math.PI / 2), 0, 0.3, 0.34); f(k, boxGeo(0.13, 0.03, 0.28), 0, 0.06, -0.3, 0, 0.35);
  }
  birds(S, 6, [C[0], gy + 11, C[1]], 6, '#141316', 1);
  tufts(S, 1500, meadow(S, 'grass', 8, -14), { colors: ['#97885a', '#a8966a', '#7d7150', '#6a6248'], h: [0.16, 0.5] });
  woods(S, 'fir', edge(S, 'wood', 60, 32, 80, -14), ['#2a352c', '#303b30', '#252e28']);
  mist(S, [[-10, 0.9, -12, 20, 3], [10, 0.9, -14, 20, 3], [0, 4, -34, 50, 8]], { color: '#c9a58e', a: 0.2 });
  return S.done({ walk: WALK, landmark: V(C[0] - 0.6, gy + 4.6, gz), cam: from(S, 1.9, 3.3, -0.05) });
}

/**
 * zone id -> its set: (args) => { group, ground(x, z), walk: [[x, z], [x, z]] (the Explorers come in along it), offsets? (their places
 * round it), landmark (what one points at), cam(u), phase and fog (its light), folk (who lives there), update(t, u) }.
 */
export const ZONE_SETS = { watchtower, snowpass, hillvillage, greatforest, nomads, lostcity, lake, fishers, millvillage, stones, abbey, fallenfort };
