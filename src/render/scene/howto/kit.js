// The sets of the "how it works" Shorts (owner 2026-12-22): a workshop for the teller and a table as large as a room for what is explained,
// in the kingdom's own materials. Everything is a pure function of time. Frames of the sets: y up, the camera looks toward -z.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { broadleafGeo, coniferGeo } from '../nature.js';
import { rig, nod } from '../work.js';
import { wearLevel } from '../levels.js';
import { reach } from '../stories/masterpiece.js';
import { JOBS } from '../../../sim/tiers.js';
import { rand01 } from '../../../sim/prng.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const lerp = THREE.MathUtils.lerp;
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const ease = (x) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
export const span = (u, a, b) => clamp01((u - a) / (b - a));
export const ramp = (u, a, b) => ease(span(u, a, b));
/** 0 outside [a, b], 1 inside, `f` to come and go. */
export const during = (u, a, b, f = 0.04) => Math.min(ramp(u, a, a + f), 1 - ramp(u, b - f, b));
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
export const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent?.add(m);
  return m;
};
export const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; };
/** A camera that goes from one place to another: at(u) for u 0..1. */
export const move = (p0, l0, p1 = p0, l1 = l0, fov = 42) => (u) => { const k = ease(u); return { pos: p0.clone().lerp(p1, k), look: l0.clone().lerp(l1, k), fov }; };

/** A warm lamp with soft shadows from above and a cool fill: what lights an indoor set. */
export function lamps(g, at, target, { power = 260, fill = 14, warm = '#ffdcae', angle = 0.75 } = {}) {
  const spot = new THREE.SpotLight(warm, power, 0, angle, 0.6, 2);
  spot.position.copy(at);
  spot.target.position.copy(target);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.02;
  spot.shadow.camera.near = 0.5; spot.shadow.camera.far = 30;
  const f = new THREE.PointLight('#bcd0ff', fill, 0, 2);
  f.position.set(target.x - at.x * 0.9 - 1.5, at.y * 0.55, at.z + 1.5);
  g.add(spot, spot.target, f);
  return { spot, fill: f };
}

/** The teller's workshop: stone and timber, a window on the left, shelves behind, a counter in front. Returns { g, counter } (its top's height, with the bevel the Builder adds). */
export function workshop(M, { dress = null } = {}) {
  const g = new THREE.Group(), b = new Builder();
  const W = 5.2, D = 5.6, H = 3.1, Z = -1.9;
  const mats = { ...M, daylight: new THREE.MeshBasicMaterial({ color: '#dfe8ef' }) };
  b.add('woodDark', boxGeo(W, 0.06, D, 2), 0, -0.04, Z + D / 2);
  b.add('stone', boxGeo(W, H, 0.2), 0, H / 2, Z - 0.1);
  for (const s of [-1, 1]) b.add('plaster', boxGeo(0.2, H, D), s * (W / 2 + 0.1), H / 2, Z + D / 2);
  b.add('plaster', boxGeo(W, 0.1, D), 0, H + 0.05, Z + D / 2);
  for (let z = Z + 0.5; z < Z + D; z += 1.2) b.add('woodDark', boxGeo(W, 0.2, 0.2), 0, H - 0.1, z);
  for (const s of [-1, 1]) for (const z of [Z + 0.09, Z + 2.2]) b.add('woodDark', boxGeo(0.18, H, 0.18), s * (W / 2 - 0.08), H / 2, z);
  // the window in the left wall, its frame and its bars
  b.add('daylight', boxGeo(0.03, 1.0, 0.9), -W / 2 + 0.02, 1.75, Z + 1.2);
  for (const y of [1.24, 2.26]) b.add('woodDark', boxGeo(0.12, 0.08, 1.06), -W / 2 + 0.05, y, Z + 1.2);
  for (const z of [0.74, 1.2, 1.66]) b.add('woodDark', boxGeo(0.1, 1.0, 0.06), -W / 2 + 0.05, 1.75, Z + z);
  // two shelves on the back wall
  for (const y of [1.55, 2.15]) { b.add('wood', boxGeo(2.1, 0.05, 0.3), 1.15, y, Z + 0.18); for (const x of [0.25, 2.05]) b.add('woodDark', boxGeo(0.05, 0.2, 0.24), x, y - 0.12, Z + 0.14); }
  for (let i = 0; i < 5; i++) b.add(i % 2 ? 'clay' : 'woodDark', cylGeo(0.07 + 0.02 * (i % 3), 0.08, 0.16 + 0.05 * (i % 2), 10), 0.4 + i * 0.36, 2.29, Z + 0.18);
  // the counter
  b.add('wood', boxGeo(2.3, 0.08, 0.7), 0, 0.92, 0.62);
  b.add('woodDark', boxGeo(2.1, 0.86, 0.06), 0, 0.45, 0.9);
  for (const x of [-1.02, 1.02]) b.add('woodDark', boxGeo(0.1, 0.88, 0.56), x, 0.44, 0.62);
  dress?.(b, Z);
  g.add(b.build(mats));
  const L = lamps(g, V(1.5, 2.9, 2.9), V(0, 1.1, 0), { power: 60, fill: 5 });
  const win = new THREE.PointLight('#dbe6f2', 10, 0, 2);
  win.position.set(-W / 2 + 0.7, 1.9, Z + 1.3);
  g.add(win);
  return { g, counter: 0.996, back: Z, lights: L };
}

/** A table top as large as a room, for things shown many times their size; behind it the dark of the workshop and two candles. */
export function bigTable(M, { power = 420, at = V(3.2, 7, 5), look = V(0, 1, 0), candles = true } = {}) {
  const g = new THREE.Group(), b = new Builder();
  for (let i = 0; i < 17; i++) b.add(i % 2 ? 'wood' : 'woodDark', boxGeo(30, 0.4, 1.9, 5), (i % 3) * 0.7, -0.22 - 0.02 * (i % 2), -11 + i * 1.95);
  b.add('stoneDark', boxGeo(40, 26, 0.6, 9), 0, 8, -14);
  g.add(b.build(M));
  const flames = [];
  if (candles) for (const [x, z, h] of [[-3.9, -7.5, 2.6], [-5.0, -8.6, 1.7]]) {
    mesh(cylGeo(0.42, 0.46, h, 18), M.clothIvory, g, x, h / 2, z);
    mesh(cylGeo(0.75, 0.85, 0.14, 20), M.iron, g, x, 0.07, z);
    const f = mesh(new THREE.SphereGeometry(0.2, 10, 10).scale(1, 2.1, 1), M.flame, g, x, h + 0.42, z);
    f.castShadow = false;
    flames.push(f);
    const l = new THREE.PointLight('#ffb55e', 36, 0, 2);
    l.position.set(x, h + 0.8, z + 0.4);
    g.add(l);
  }
  const L = lamps(g, at, look, { power, fill: 60, angle: 0.62 });
  return { g, lights: L, update: (t) => flames.forEach((f, i) => f.scale.set(1, 1 + 0.09 * Math.sin(t * 13 + i * 2) + 0.05 * Math.sin(t * 29 + i), 1)) };
}

/** The villager who tells it: their trade's clothes and the pieces of their level. */
export function makeTeller(M, teller) {
  const P = rig(M, JOBS[teller.job].color);
  // seen this near, the feathers of the quiver need their arrows (outfits.js)
  if (['fletcher', 'hunter'].includes(teller.job)) for (const x of [0.17, 0.22, 0.27]) { const s = mesh(cylGeo(0.008, 0.008, 0.3, 5), M.wood, P.body, (x + 0.15) / 2, 0.88, -0.27); s.rotation.z = -Math.atan2(x - 0.15, 0.2); }
  if (teller.level) wearLevel(P, { job: teller.job, level: teller.level }, M, { crowd: true });
  // white cloth right under the lamp burns out: a shade darker
  const seen = new Map(); P.root.traverse((o) => { const m = o.material; if (!m?.color || !m.isMeshStandardMaterial || m.metalness > 0.2 || Math.min(m.color.r, m.color.g, m.color.b) < 0.55) return; if (!seen.has(m)) { const q = m.clone(); q.color.multiplyScalar(0.62); seen.set(m, q); } o.material = seen.get(m); });
  return P;
}

/** Talking: a breath, small nods, the weight from foot to foot. The hands go where `r` and `l` say (root frame), or rest on the counter. */
export function talk(P, t, { r = null, l = null, on = 1, turn = 0, lean = 0 } = {}) {
  P.body.rotation.set(0.05 + lean + 0.015 * Math.sin(t * 2.1), turn + 0.05 * Math.sin(t * 1.1), 0.02 * Math.sin(t * 0.9));
  nod(P, on * (0.05 * Math.sin(t * 5.3) + 0.04 * Math.sin(t * 3.1)));
  reach(P, 'r', r || V(0.34, 0.99 + 0.01 * Math.sin(t * 2), 0.42));
  reach(P, 'l', l || V(-0.34, 0.99, 0.42));
}

/** A text that points at something: shown from u a to b (`place`: 'up' over the point, 'down' under it). */
export const note = (text, pos, a = 0, b = 1, o = {}) => ({ text, pos, a, b, ...o });
/** When a label is on screen, as shares of its shot of d seconds: never for less than it takes to read it (the critic of the finished videos, 2026-12-24). */
export function noteSpan(n, line, d) {
  let a = Math.max(0, typeof n.a === 'function' ? n.a(line) : n.a), b = Math.min(1, typeof n.b === 'function' ? n.b(line) : n.b);
  if ((b - a) * d < 0.8) { b = Math.min(1, a + 0.8 / d); a = Math.max(0, Math.min(a, b - 0.8 / d)); }
  return [a, b];
}
/** A label whose thing is far out of the side of the picture says nothing: it is not shown. `x`: the projected position, -1..1. */
export const noteSeen = (x) => Math.abs(x) < 1.25;

/**
 * Air: streaks that follow `path(k, lane)` -> [x, y, z] for k 0..1, `n` of them in `lanes` lanes. at(t, speed) places them; `tint` per lane.
 * Each streak is a short tapered ribbon facing the camera plane (the paths lie across the view).
 */
export function streams(parent, { path, lanes, n = 6, len = 0.09, width = 0.03, color = '#bfe4ff', opacity = 0.85, seg = 10 }) {
  const count = lanes * n, geo = new THREE.BufferGeometry(), pos = new Float32Array(count * (seg + 1) * 2 * 3), alpha = new Float32Array(count * (seg + 1) * 2), idx = [];
  for (let s = 0; s < count; s++) for (let i = 0; i < seg; i++) { const a = (s * (seg + 1) + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { color: { value: new THREE.Color(color) }, opacity: { value: opacity } },
    vertexShader: 'attribute float alpha; varying float a; void main(){ a = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 color; uniform float opacity; varying float a; void main(){ gl_FragColor = vec4(color, a * opacity); }' });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  parent.add(m);
  return {
    mesh: m, mat,
    at(t, speed = 0.35, show = 1) {
      mat.uniforms.opacity.value = opacity * show;
      m.visible = show > 0.001;
      let v = 0;
      for (let lane = 0; lane < lanes; lane++) for (let j = 0; j < n; j++) {
        const head = (j / n + rand01('air', lane, j) / n + t * speed) % 1;
        for (let i = 0; i <= seg; i++) {
          const f = i / seg, k = clamp01(head - len * (1 - f)), a = path(k, lane, t), b = path(Math.min(1, k + 0.004), lane, t), c = path(Math.max(0, k - 0.004), lane, t);
          const dx = b[0] - c[0], dy = b[1] - c[1], d = Math.hypot(dx, dy) || 1, w = width * (0.25 + 0.75 * f) / 2;
          const q = v * 3;
          pos[q] = a[0] - (dy / d) * w; pos[q + 1] = a[1] + (dx / d) * w; pos[q + 2] = a[2];
          pos[q + 3] = a[0] + (dy / d) * w; pos[q + 4] = a[1] - (dx / d) * w; pos[q + 5] = a[2];
          alpha[v] = alpha[v + 1] = f * Math.min(1, k * 8, (1 - k) * 8);
          v += 2;
        }
      }
      geo.attributes.position.needsUpdate = geo.attributes.alpha.needsUpdate = true;
    },
  };
}

/** A few bright specks thrown from `at` after `t0` (sparks, crumbs): call at(t). */
export function burst(parent, { at, n = 24, color = '#ffd27a', size = 0.05, speed = 3, dir = V(0, 1, 0), spread = 1, g = 6, life = 0.7, key = 'burst', geo = null, loose = false }) { // loose: thrown out, soon slowed by the air, each turning its own way (feathers)
  const ms = Array.from({ length: n }, (_, i) => {
    const r = (k) => rand01(key, i, k) * 2 - 1;
    const m = mesh(geo || new THREE.TetrahedronGeometry(size * (0.6 + 0.8 * rand01(key, i, 's'))), new THREE.MeshBasicMaterial({ color, side: geo ? THREE.DoubleSide : THREE.FrontSide }), parent);
    m.castShadow = false;
    m.userData.v = dir.clone().add(V(r('x'), r('y'), r('z')).multiplyScalar(spread)).normalize().multiplyScalar(speed * (0.4 + 0.6 * rand01(key, i, 'v')));
    return m;
  });
  return { at(t) { ms.forEach((m) => { m.visible = t > 0 && t < life; if (!m.visible) return; if (loose) { const i = ms.indexOf(m), q = (k) => rand01(key, i, k) * 6.28; m.position.copy(at).addScaledVector(m.userData.v, (1 - Math.exp(-3.5 * t)) / 1.6).add(V(0.12 * Math.sin(t * 5 + q('p')), -g * t * t / 2, 0)); m.scale.setScalar(Math.min(1, 2 * (1 - t / life)) * (0.6 + 0.6 * rand01(key, i, 's'))); m.rotation.set(q('a') + 3 * Math.sin(t * 4 + q('p')), q('b') + t * 4, q('c') + 2 * t); return; }
    m.position.copy(at).addScaledVector(m.userData.v, t).add(V(0, -g * t * t / 2, 0)); m.scale.setScalar(1 - t / life); m.rotation.set(t * 9, t * 7, 0); }); } };
}

/** Trees, bushes and grass on level ground, out to the haze. trees: [[x, z, height, 'fir' | 'oak'], ...]; tufts scattered round the origin within `r`. */
export function wood(M, { trees, r = 14, tufts = 260, clear = () => true, ground = '#5d7f38', key = 'wood', dark = 1 }) {
  const g = new THREE.Group();
  const floor = mesh(new THREE.CircleGeometry(900, 48).rotateX(-Math.PI / 2), std(new THREE.Color(ground).multiplyScalar(dark), { roughness: 1 }), g);
  floor.castShadow = false;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
  for (const kind of ['fir', 'oak']) {
    const list = trees.filter((t) => t[3] === kind), geo = kind === 'fir' ? coniferGeo(10) : broadleafGeo(2);
    if (!list.length) continue;
    geo.computeBoundingBox();
    const im = new THREE.InstancedMesh(geo, mat, list.length), h = geo.boundingBox.max.y;
    list.forEach(([x, z, size], i) => { im.setMatrixAt(i, m4.compose(V(x, 0, z), q.setFromAxisAngle(up, i * 2.4), V(1, 1, 1).multiplyScalar(size / h))); im.setColorAt(i, new THREE.Color(kind === 'fir' ? '#3f5c34' : '#5f8a3a').multiplyScalar((0.8 + 0.3 * rand01(key, 'tint', i)) * dark)); });
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    g.add(im);
  }
  const blade = new THREE.ConeGeometry(0.035, 0.34, 3).translate(0, 0.15, 0), at = [];
  for (let i = 0; at.length < tufts && i < tufts * 6; i++) { const x = (rand01(key, 'x', i) * 2 - 1) * r, z = (rand01(key, 'z', i) * 2 - 1) * r; if (clear(x, z)) at.push([x, z]); }
  const gr = new THREE.InstancedMesh(blade, std('#ffffff', { roughness: 1 }), at.length * 3);
  at.forEach(([x, z], i) => { for (let k = 0; k < 3; k++) { const s = 0.7 + 0.9 * rand01(key, 's', i, k); gr.setMatrixAt(i * 3 + k, m4.compose(V(x + 0.07 * (k - 1), 0, z + 0.05 * (k % 2)), q.setFromEuler(new THREE.Euler(0.25 * (rand01(key, 'a', i, k) - 0.5), i, 0.5 * (k - 1))), V(s, s, s))); gr.setColorAt(i * 3 + k, new THREE.Color('#6f9440').multiplyScalar((0.7 + 0.5 * rand01(key, 'c', i, k)) * dark)); } });
  gr.receiveShadow = true;
  gr.frustumCulled = false;
  g.add(gr);
  return g;
}

/** A flight feather lying along +x from its root at the origin, `l` long and `w` wide, its vane in the plane of x and z. */
export function featherGeo(l, w, { lead = 0.3, tip = 0.5, seg = 10, thick = 0.012 } = {}) {
  const s = new THREE.Shape(), prof = (k) => Math.min(1, 0.35 + k * 3) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (k - tip) / (1 - tip)), 2)));
  s.moveTo(0, 0);
  for (let i = 0; i <= seg; i++) s.lineTo((l * i) / seg, w * lead * prof(i / seg));
  for (let i = seg; i >= 0; i--) s.lineTo((l * i) / seg, -w * (1 - lead) * prof(i / seg));
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).rotateX(-Math.PI / 2);
}

/** A thin rod that can be laid between two points: rod(...).set(a, b). */
export function rod(parent, mat, r = 0.03, seg = 8) {
  const m = mesh(cylGeo(r, r, 1, seg), mat, parent), d = V();
  return { m, set(a, b) { d.copy(b).sub(a); const l = Math.max(1e-4, d.length()); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.multiplyScalar(1 / l)); return m; } };
}

/** A hand as large as the thing it holds: a mitten of a fist, and a sleeve that goes out of the picture along `to`. */
export function bigFist(M, color, parent, at, to, side = 1) {
  const g = group(parent, at.x, at.y, at.z), dir = to.clone().normalize(), up = V(0, 1, 0), skinM = M.skin, sl = std(color, { roughness: 0.9 });
  mesh(new THREE.SphereGeometry(0.44, 24, 18).scale(1, 0.85, 1), skinM, g); mesh(new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.6, 1), skinM, g, side * -0.3, -0.18, 0.2);
  const c = mesh(cylGeo(0.95, 0.42, 9, 18), sl, g); c.castShadow = false; c.position.copy(dir).multiplyScalar(4.8); c.quaternion.setFromUnitVectors(up, dir); const k = mesh(cylGeo(0.47, 0.47, 0.18, 18), M.clothIvory, g); k.position.copy(dir).multiplyScalar(0.38); k.quaternion.setFromUnitVectors(up, dir);
  return g;
}

/** The teller in their workshop: its shots (`shot`), the last one (`end`: a wave), where a hand is (`hand`), the counter's top (`top`). */
export function tellerSet(M, teller, { dress = null, tagY = 2.12 } = {}) {
  const shop = workshop(M, { dress }), P = makeTeller(M, teller);
  shop.g.add(P.root);
  const near = move(V(0.35, 1.55, 4.3), V(0, 1.12, 0), V(0.12, 1.5, 3.75), V(0, 1.12, 0), 40), tag = () => V(-0.05, tagY, 0);
  return {
    g: shop.g, P, near, tag, top: shop.counter, back: shop.back,
    hand(side, off = V()) { P.root.updateWorldMatrix(true, true); return shop.g.worldToLocal(P[side].hand.getWorldPosition(V())).add(off); },
    shot: (o) => ({ group: shop.g, radius: 4, name: tag, cam: near, ...o }),
    end: (extra = null) => ({ group: shop.g, radius: 4, name: null, cam: near, update(t) { P.root.position.set(0, 0, 0); P.root.rotation.set(0, 0, 0); talk(P, t, { r: V(0.46 + 0.07 * Math.sin(t * 8), 1.62, 0.22) }); extra?.(t); } }),
  };
}

/** The big table with the things of each shot shown in turn: set(name) makes a group, show(name, t) shows that one only. */
export function tableSet(M, o = {}) {
  const table = bigTable(M, o), props = {};
  return { g: table.g, lights: table.lights, set: (name) => (props[name] = group(table.g)), show(name, t) { for (const [k, p] of Object.entries(props)) p.visible = k === name; table.update(t); } };
}

const flameGeo = () => new THREE.LatheGeometry([[0, 0], [0.55, 0.12], [0.8, 0.4], [0.7, 0.85], [0.4, 1.4], [0.14, 1.85], [0, 2.1]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
/** Fire: `spots` [[x, z, size], ...] at height y; at(t, k): k 0 out .. 1 burning. */
export function blaze(parent, { spots, y = 0, power = 40, light = V(0, 2, 1), key = 'blaze' }) {
  const g = group(parent, 0, y, 0), geo = flameGeo(), mats = ['#ff6a14', '#ffa733', '#ffe39a'].map((color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  const fl = spots.map(([x, z, s], i) => mats.map((m, j) => { const f = mesh(geo, m, g, x, 0, z + 0.02 * j); f.castShadow = f.receiveShadow = false; return { f, s: s * [1, 0.68, 0.38][j], p: rand01(key, i, j) * 9 }; }));
  const l = new THREE.PointLight('#ff8b3a', 0, 0, 2);
  l.position.copy(light);
  g.add(l);
  return { g, at(t, k = 1) {
    g.visible = k > 0.01;
    for (const f of fl) for (const { f: m, s, p } of f) { const w = 1 + 0.16 * Math.sin(t * 11 + p * 3) + 0.12 * Math.sin(t * 19 + p); m.scale.set(s * 0.62 * (0.4 + 0.6 * k), s * k * w, s * 0.62 * (0.4 + 0.6 * k)); m.rotation.z = 0.12 * Math.sin(t * 6 + p); }
    l.intensity = power * k * (1 + 0.1 * Math.sin(t * 17) + 0.07 * Math.sin(t * 31));
  } };
}

/** A soft cloud, brighter on its upper left; blank under Node. */
let cloud = null;
function cloudTex() {
  if (cloud || typeof document === 'undefined') return cloud;
  const c = document.createElement('canvas'), k = c.getContext('2d');
  c.width = c.height = 128;
  for (let i = 0; i < 26; i++) { // many small soft balls make one uneven cloud
    const a = rand01('cloud', i) * 6.28, d = 30 * Math.sqrt(rand01('cloud', i, 'd')), x = 64 + d * Math.cos(a), y = 64 + d * Math.sin(a), r = 16 + 16 * rand01('cloud', i, 'r'), v = Math.round(215 - 0.9 * (y - 44) - 0.4 * (x - 64)), g = k.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${v},${v},${v},0.34)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    k.fillStyle = g; k.fillRect(0, 0, 128, 128);
  }
  cloud = new THREE.CanvasTexture(c);
  cloud.colorSpace = THREE.SRGBColorSpace;
  return cloud;
}
/** Steam or smoke: soft clouds that rise from round `at`, grow, turn and fade; at(t, k) with k how much of it there is. */
export function puffs(parent, { at = V(), n = 16, r = 0.5, size = 0.5, rise = 3, color = '#e9eef2', opacity = 0.3, speed = 0.45, drift = 0.5, key = 'puffs' }) {
  const g = group(parent);
  const ms = Array.from({ length: n }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex(), color, transparent: true, depthWrite: false })); g.add(m); return { m, a: rand01(key, i) * 6.28, d: Math.sqrt(rand01(key, i, 'd')) * r, o: i / n, s: 0.6 + 0.8 * rand01(key, i, 's'), w: rand01(key, i, 'w') - 0.5 }; });
  return { g, at(t, k = 1) {
    g.visible = k > 0.01;
    for (const { m, a, d, o, s, w } of ms) { const f = (o + t * speed) % 1; m.position.set(at.x + Math.cos(a) * d * (1 + f) + drift * f * f * Math.sin(a * 3), at.y + rise * f, at.z + Math.sin(a) * d * (1 + f)); m.scale.setScalar(2.9 * size * s * (0.35 + 1.1 * f)); m.material.rotation = a + w * t * 1.2; m.material.opacity = Math.min(1, 1.9 * opacity) * k * Math.min(1, f * 6) * (1 - f); }
  } };
}

/** A sheet with something drawn on it: draw(ctx, w, h); under Node (the tests) it stays blank. */
export function sheet(w, h, draw, o = {}) {
  const mat = std('#ffffff', { roughness: 0.95, side: THREE.DoubleSide, ...o });
  if (typeof document === 'undefined') return { mat, redraw() {} };
  const c = document.createElement('canvas'), k = c.getContext('2d');
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  mat.map = tex;
  const redraw = (...a) => { k.save(); draw(k, w, h, ...a); k.restore(); tex.needsUpdate = true; };
  redraw();
  return { mat, redraw };
}
