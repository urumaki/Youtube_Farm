// What the timed events' shots share (owner 2026-12-19; happening.js, banditcamp.js), on top of the zones' kit (zoneKit.js): how a
// person stands, sits, kneels, holds a thing; the cast with its names; the road; the goods, the chests, the mule.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { horseModel } from '../horse.js';
import { nod } from '../work.js';
import { smooth } from './zoneKit.js';
import { reach } from './masterpiece.js';
import { stride, strideLength, legPose, person, castPerson, castTag, flameMaterial, flicker, clamp01 } from './common.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;
const soft = (o) => { o.userData.soft = true; return o; };

/** A thing in somebody's hands: not one to bump into (nor are grass and the land: zoneKit.js). */
export const held = (o) => { o.traverse(soft); return o; };

// ------------------------------------------------------------------ people
/** On the ground at (x, z), facing `yaw`, the body leaning by `bend`; `drop`: the hips lower than standing. */
export function put(S, P, x, z, yaw, { bend = 0, drop = 0, tilt = 0 } = {}) {
  P.root.position.set(x, S.ground(x, z) - drop, z);
  P.root.rotation.set(0, yaw, 0);
  P.body.rotation.set(bend, tilt, 0);
  nod(P, 0);
}
export const stand = (S, P, x, z, yaw, o = {}) => { put(S, P, x, z, yaw, o); stride(P, 0, 0, { ground: S.worldGround }); };
/** On one knee (as the Explorer before the King, explore.js), or both hips low behind a bush. */
export function kneel(S, P, x, z, yaw, o = {}) {
  put(S, P, x, z, yaw, { drop: 0.44, ...o });
  stride(P, 0, 0);
  legPose(P, 0, -1.9, 1.9); legPose(P, 1, 1.05, 0.52);
}
/** Sitting on something about 0.35 m high. */
export function sit(S, P, x, z, yaw, o = {}) {
  put(S, P, x, z, yaw, { drop: 0.26, ...o });
  stride(P, 0, 0);
  legPose(P, 0, -1.5, 1.4); legPose(P, 1, -1.42, 1.5);
}
/** The hand of `side` at a point of the set. Call last, the person placed and posed. */
export function hold(S, P, side, v) { P.root.updateWorldMatrix(true, false); reach(P, side, P.root.worldToLocal(S.group.localToWorld(v.clone()))); }
/** The hand of `side` at a point of the person's own frame (x to their left, as they look), moved there by `k` from where the arm hangs. */
export function hand(P, side, x, y, z, k = 1) {
  const s = side === 'r' ? 1 : -1, rest = V(s * 0.36, 0.82, 0.06);
  reach(P, side, rest.lerp(V(x, y, z), k));
}
/** The folded arms of one who looks on. */
export function folded(P) { hand(P, 'r', -0.12, 1.06, 0.34); hand(P, 'l', 0.1, 1.12, 0.36); }

/**
 * A way through `pts` ([x, z]) run in `T` seconds: at full pace, slowing down at its end (`stop`) or setting off from a standstill.
 * at(s, after): the place, the heading and the legs after s seconds; standing at either end.
 */
export function route(S, pts, T, { stop = true, amp = 0.82 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), L = c.getLength(), C = 0.72, v = 2 / (1 + C);
  const slow = (k) => (k < C ? k * v : 1 - (v * (1 - k) ** 2) / (2 * (1 - C))), pace = (k) => Math.min(1, (1 - k) / (1 - C));
  return {
    end: pts.at(-1), T,
    /** Places and moves P; `bend` the body's. Returns the heading. */
    run(P, s, { bend = 0, arms = true } = {}) {
      const k = clamp01(s / T), d = L * (stop ? slow(k) : 1 - slow(1 - k)), a = amp * (s <= 0 || s >= T ? 0 : stop ? pace(k) : pace(1 - k));
      const q = c.getPointAt(d / L), g = c.getTangentAt(Math.min(0.999, Math.max(0.001, d / L))), yaw = Math.atan2(g.x, g.z), G = P.gait || { size: 1, step: 1 };
      put(S, P, q.x, q.z, yaw, { bend });
      // (the phase follows the ground covered, whatever the pace is now: stride() would count all of it again with today's step)
      const ph = (TAU * d) / (G.size * strideLength(amp * G.step)), own = a > 1e-3 ? (G.size * strideLength(a * G.step)) / strideLength(a) : 1;
      stride(P, ph * own, a, { arms, ground: a > 0.3 ? null : S.worldGround });
      return yaw;
    },
  };
}

/** The shot's people: the named ones first, nameless ones in the empty places of `n`; a name higher than the next (`up`), no tag over another;
 * `hats`: a tall hat lifts its own name (`ups` is then the height for a bare head). */
export function company(S, story, n, { job = null, ups = [2.12, 2.46], hats = false } = {}) {
  const COLORS = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a'], labels = [];
  const people = Array.from({ length: Math.max(n, Math.min(6, story.cast?.length || 0)) }, (_, i) => {
    const c = story.cast?.[i] ?? null, color = JOBS[c?.job ?? job]?.color ?? COLORS[i % COLORS.length];
    const P = castPerson(S.M, color, c);
    S.group.add(P.root);
    if (c) labels.push({ ...castTag(c), P, up: ups[i % ups.length] + (hats ? hatOver(P) : 0) });
    return P;
  });
  if (hats) { // each as low as its hat lets it, a row (0.3 m) apart from the one beside it: from the low or the high row, whichever ends lower
    const rows = [0, 0.3].map((first) => labels.reduce((r, l, i) => [...r, !i ? l.up + first : Math.abs(l.up - r[i - 1]) >= 0.3 ? l.up : r[i - 1] + 0.3], []));
    const low = rows.sort((x, y) => Math.max(...x) - Math.max(...y))[0];
    labels.forEach((l, i) => { l.up = low[i]; });
  }
  return { people, labels };
}
/** How much higher than a bare head the hat of P reaches (metres). */
function hatOver(P) {
  let top = 0;
  P.hat.traverse((o) => { if (o.isMesh && o.visible) { o.geometry.computeBoundingBox(); top = Math.max(top, o.geometry.boundingBox.max.y); } });
  return Math.max(0, top - 1.12);
}
/** Somebody nameless of this colour, on the set. */
export function extra(S, color) { const P = person(S.M, color); S.group.add(P.root); return P; }
/** A piece worn or held: geometry and material on `parent`. */
export function wear(parent, geo, mat) { const o = new THREE.Mesh(geo, mat); o.castShadow = true; parent.add(o); return o; }

/** The story's shot from a finished set: shown only in its own time, the names over their heads. */
export function shot(S, set, { cast, labels, extras = [], bandits = [], focus, ...rest }) {
  const { group } = set;
  group.visible = false;
  return {
    group, set, cast, labels, extras, bandits, low: true, phase: set.phase, fog: set.fog, focus: set.toWorld(...focus), ...rest,
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.05 && t <= t1 + 0.05;
      if (!group.visible) return;
      set.update(t, THREE.MathUtils.clamp((t - t0) / (t1 - t0), 0, 1));
      for (const l of labels) l.pos.copy(l.P.root.position).setY(l.P.root.position.y + l.up).applyMatrix4(group.matrixWorld);
    },
  };
}

// ------------------------------------------------------------------ the land
/** 1 from `a` to `b` of the shot, 0 outside, `w` to come and go. */
export const bump = (a, b, u, w = 0.05) => smooth(a - w, a, u) * (1 - smooth(b, b + w, u));

/** A cart road through `pts` ([x, z]), its sides fading into the grass, two ruts; returns how far a point is from its middle. */
export function road(S, pts, half = 1.75) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))), N = 90, at = Array.from({ length: N + 1 }, (_, i) => c.getPointAt(i / N));
  const ACROSS = [-1, -0.78, -0.56, -0.42, -0.28, 0, 0.28, 0.42, 0.56, 0.78, 1], pos = [], col = [], idx = [], k = new THREE.Color();
  at.forEach((q, i) => {
    const d = c.getTangentAt(i / N), w = half * (0.92 + 0.16 * S.r('road', i));
    ACROSS.forEach((a, j) => {
      const x = q.x - d.z * a * w, z = q.z + d.x * a * w, rut = Math.abs(Math.abs(a) - 0.42) < 0.01;
      pos.push(x, S.ground(x, z) + 0.035, z);
      k.set(rut ? '#5d4a35' : Math.abs(a) < 0.3 ? '#8d7652' : '#7d6748').offsetHSL(0, 0, 0.04 * (S.r('rut', i, j) - 0.5));
      col.push(k.r, k.g, k.b, Math.abs(a) > 0.9 ? 0 : Math.abs(a) > 0.7 ? 0.75 : 1);
    });
    if (i) for (let j = 0; j < ACROSS.length - 1; j++) { const n = ACROSS.length, p = (i - 1) * n + j; idx.push(p, p + 1, p + n, p + 1, p + n + 1, p + n); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx); g.computeVertexNormals();
  const o = soft(S.mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  o.name = 'road'; o.castShadow = false;
  return (x, z) => Math.min(...at.map((q) => Math.hypot(q.x - x, q.z - z)));
}

// ------------------------------------------------------------------ goods
const lathe = (pts, n = 14) => new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), n);
/** A barrel, `s` its radius, standing at (x, z). */
export function barrel(S, x, z, s = 0.34, up = 0) {
  S.on('wood', lathe([[0.001, 0], [s * 0.82, 0], [s, s * 1.1], [s, s * 1.5], [s * 0.82, s * 2.6], [s * 0.78, s * 2.6], [s * 0.78, s * 2.5], [0.001, s * 2.5]], 18), x, up, z);
  for (const y of [0.35, 1.0, 1.6, 2.25]) S.on('iron', new THREE.TorusGeometry(s * (1.0 - 0.13 * Math.abs(y - 1.3) ** 1.6), s * 0.045, 5, 22).rotateX(Math.PI / 2), x, up + y * s, z);
}
/** A bale of cloth or wool tied with rope. */
export function bale(S, x, z, ry, color, [w, h, d] = [0.95, 0.6, 0.65], up = 0) {
  const H = S.frame(x, S.ground(x, z) + up, z, ry), cloth = S.tone(color), rope = S.tone('#cdb98a');
  H(cloth, new THREE.CapsuleGeometry(h / 2, w - h * 0.8, 5, 14).rotateZ(Math.PI / 2).scale(1, 1, d / h), 0, h / 2, 0);
  for (const a of [-0.28, 0.28]) H(rope, new THREE.TorusGeometry(h * 0.51, 0.022, 5, 22).rotateY(Math.PI / 2).scale(1, 1, d / h), a * w, h / 2, 0);
  H(rope, boxGeo(w * 0.95, 0.03, 0.04), 0, h + 0.005, 0);
}
export function jar(S, key, x, z, s = 0.3, up = 0) {
  S.on(key, lathe([[0.001, 0], [s * 0.5, 0], [s * 0.95, s * 0.8], [s, s * 1.2], [s * 0.62, s * 1.95], [s * 0.42, s * 2.1], [s * 0.56, s * 2.35], [s * 0.46, s * 2.35], [s * 0.34, s * 2.1], [0.001, s * 1.9]], 18), x, up, z);
}
export const coinMat = (S) => S.tone('#ffcf40', { metalness: 0.6, roughness: 0.45, emissive: '#8a5a00', emissiveIntensity: 0.6 });
/** A chest with iron bands; `open`: its lid back and a heap of gold showing. */
export function chest(S, x, z, ry, { s = 1, open = false, up = 0 } = {}) {
  const H = S.frame(x, S.ground(x, z) + up, z, ry, 0, 0, s), wood = S.tone('#6d4526'), lid = (f) => {
    f(wood, new THREE.CylinderGeometry(0.31, 0.31, 1, 14, 1, false, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).scale(1, 0.75, 1), 0, 0, 0.31);
    for (const a of [-0.38, 0, 0.38]) f('iron', new THREE.CylinderGeometry(0.325, 0.325, 0.07, 14, 1, false, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).scale(1, 0.78, 1), a, 0, 0.31);
  };
  H(wood, boxGeo(1, 0.1, 0.62), 0, 0.05, 0);
  for (const k of [-1, 1]) { H(wood, boxGeo(1, 0.52, 0.07), 0, 0.28, k * 0.28); H(wood, boxGeo(0.07, 0.52, 0.62), k * 0.47, 0.28, 0); for (const a of [-0.38, 0.38]) H('iron', boxGeo(0.07, 0.53, 0.03), a, 0.28, k * 0.325); }
  H(S.tone('#c79a2e', { metalness: 0.25, roughness: 0.6 }), boxGeo(0.17, 0.2, 0.05), 0, 0.42, 0.33);
  const L = S.frame(...at(0, 0.55, -0.31), ry, open ? -1.85 : 0, 0, s);
  lid(L);
  if (!open) return;
  H(coinMat(S), new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, Math.PI / 2).scale(0.42, 0.2, 0.24), 0, 0.5, 0);
  for (let i = 0; i < 34; i++) { const a = S.r('coin', x, i) * TAU, r = Math.sqrt(S.r('coin', x, i, 1)); H(coinMat(S), cylGeo(0.05, 0.05, 0.014, 10), Math.cos(a) * r * 0.4, 0.53 + 0.18 * (1 - r * r), Math.sin(a) * r * 0.22, i, 0.5 * Math.sin(a) * r, -0.5 * Math.cos(a) * r); }
  function at(px, py, pz) { const v = V(px, py, pz).multiplyScalar(s).applyAxisAngle(V(0, 1, 0), ry); return [x + v.x, S.ground(x, z) + up + v.y, z + v.z]; }
}

/** A fire on its ring of stones. `lit`: flames and light (`power`), else cold ash; `pot`: 'hung' on three poles, 'over' spilled beside it. */
export function campfire(S, x, z, { lit = true, power = 14, size = 1, pot = null } = {}) {
  const y = S.ground(x, z);
  for (let i = 0; i < 10; i++) S.on('stoneDark', new THREE.DodecahedronGeometry(0.15 * size, 0), x + 0.56 * size * Math.cos(i * 0.628), 0.05, z + 0.56 * size * Math.sin(i * 0.628), i);
  S.put(S.tone(lit ? '#2a221c' : '#8f8a84'), new THREE.SphereGeometry(0.5 * size, 14, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.18, 1), x, y - 0.01, z);
  for (let i = 0; i < 5; i++) S.put(S.tone(lit ? '#3a2718' : '#1d1a18'), cylGeo(0.055 * size, 0.065 * size, (lit ? 0.85 : 0.5) * size, 7), x + 0.16 * size * Math.sin(i * 1.257), y + (lit ? 0.24 : 0.12) * size, z + 0.16 * size * Math.cos(i * 1.257), i * 1.257, lit ? -0.62 : -1.35);
  const kettle = new THREE.SphereGeometry(0.28, 16, 10, 0, TAU, 1.1, 2.04);
  if (pot === 'hung') {
    for (let i = 0; i < 3; i++) S.put('woodDark', cylGeo(0.035, 0.04, 2.1, 6), x + 0.42 * Math.sin(i * 2.09 + 0.5), y + 0.92, z + 0.42 * Math.cos(i * 2.09 + 0.5), i * 2.09 + 0.5, -0.42);
    S.put('iron', kettle, x, y + 0.86, z); S.put('iron', new THREE.TorusGeometry(0.25, 0.022, 6, 20).rotateX(Math.PI / 2), x, y + 0.98, z);
    S.put('iron', cylGeo(0.012, 0.012, 0.8, 5), x, y + 1.4, z);
  }
  if (!lit) return;
  const flames = [['#ff7a1a', 0.34, 1.0], ['#ffb347', 0.25, 0.8], ['#ffe08a', 0.14, 0.52]].map(([c, r, h], k) => { const o = soft(S.mesh(new THREE.ConeGeometry(r * size, h * size, 10).translate(0, (h * size) / 2, 0), flameMaterial(c), x, y + 0.12, z)); o.castShadow = o.receiveShadow = false; return [o, k * 3]; });
  const light = new THREE.PointLight('#ff8a3d', power, 26, 2);
  light.position.set(x, y + 1.3 * size, z); S.group.add(light);
  S.onFrame((t) => { for (const [f, k] of flames) flicker(f, t, k); light.intensity = power * (1 + 0.12 * Math.sin(t * 17) + 0.08 * Math.sin(t * 29)); });
}
/** A round bush, lumps of leaves. */
export function bush(S, x, z, s, colors = ['#35502a', '#3f5d2e', '#2d4525']) {
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, r = i ? 0.55 * s : 0, k = s * (i ? 0.42 + 0.2 * S.r('bush', x, i) : 0.62);
    S.on(S.tone(colors[i % colors.length]), new THREE.IcosahedronGeometry(k, 2), x + Math.cos(a) * r * 1.35, k * 0.72, z + Math.sin(a) * r * 0.75, a);
  }
}

// ------------------------------------------------------------------ beasts
/** A mule at (x, z), facing `ry`: long ears, a pack on its back unless `bare`; `eats`: its nose in the grass. */
export function mule(S, x, z, ry, { color = '#7a6a58', bare = false, eats = false, k = 0 } = {}) {
  const coat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 }), H = horseModel(coat, { mane: S.mat(S.tone('#3b2f27')) }), { M } = S;
  const put = (geo, mat, parent = H.body) => { const o = new THREE.Mesh(geo, typeof mat === 'string' ? S.mat(mat) : mat); o.castShadow = o.receiveShadow = true; parent.add(o); };
  for (const s of [-1, 1]) put(new THREE.ConeGeometry(0.045, 0.34, 6).scale(1, 1, 0.55).rotateZ(-s * 0.28).translate(s * 0.075, 0.31, -0.05), coat, H.head);
  if (!bare) {
    put(boxGeo(0.62, 0.05, 1.0).translate(0, 1.63, 0), M.clothRed);
    for (const s of [-1, 1]) {
      put(boxGeo(0.04, 0.4, 1.0).rotateZ(s * 0.18).translate(s * 0.3, 1.43, 0), M.clothRed);
      put(new THREE.CapsuleGeometry(0.24, 0.5, 5, 12).rotateX(Math.PI / 2).scale(0.8, 1.15, 1).translate(s * 0.46, 1.34, 0), S.tone(s > 0 ? '#c9b07a' : '#b59a68'));
      for (const q of [-0.22, 0.22]) put(new THREE.TorusGeometry(0.28, 0.018, 5, 16).scale(0.72, 1.0, 1).translate(s * 0.46, 1.34, q), M.gear);
    }
    put(new THREE.CapsuleGeometry(0.14, 0.6, 5, 12).rotateZ(Math.PI / 2).translate(0, 1.8, -0.12), M.clothBlue);
  }
  H.g.position.set(x, S.ground(x, z), z); H.g.rotation.y = ry; H.g.scale.setScalar(0.88);
  S.group.add(H.g);
  S.onFrame((t) => {
    H.neck.rotation.x = eats ? 1.5 + 0.06 * Math.sin(t * 1.4 + k) : 0.16 + 0.08 * Math.sin(t * 0.9 + k);
    H.head.rotation.x = eats ? -0.35 : 0.05; H.tail.rotation.z = 0.25 * Math.sin(t * 2.1 + k);
  });
  return H;
}
