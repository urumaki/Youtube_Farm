// A camel lying down (owner 2026-12-19, the far traders of the timed events: stories/happening.js): one hump, the legs folded under
// it, the neck up in a curve, saddled with a woven blanket. Faces +z, its belly on the ground at y = 0, the hump ~1.75 m up.
import * as THREE from 'three';
import { cylGeo, boxGeo } from './kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** A smooth limb along `pts` ([x, y, z]), as thick as `radii` say from one end to the other. */
export function limb(pts, radii, { seg = 20, round = 12, flat = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), g = new THREE.TubeGeometry(curve, seg, 1, round), p = g.attributes.position;
  for (let i = 0; i <= seg; i++) {
    const c = curve.getPointAt(i / seg), f = (i / seg) * (radii.length - 1), a = Math.min(radii.length - 2, Math.floor(f)), r = THREE.MathUtils.lerp(radii[a], radii[a + 1], THREE.MathUtils.smoothstep(f - a, 0, 1));
    for (let j = 0; j <= round; j++) { const k = i * (round + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r * flat, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r); }
  }
  g.computeVertexNormals();
  return g;
}

// the body from the tail to the chest: [z, the middle's height, half its width, how far up, how far down]
const BODY = [[-1.12, 0.72, 0.02, 0.02, 0.02], [-1.02, 0.7, 0.26, 0.24, 0.28], [-0.72, 0.66, 0.42, 0.42, 0.5], [-0.36, 0.62, 0.48, 0.72, 0.58], [-0.04, 0.62, 0.5, 1.12, 0.6], [0.28, 0.64, 0.48, 0.76, 0.6], [0.62, 0.7, 0.4, 0.42, 0.56], [0.9, 0.78, 0.28, 0.28, 0.4], [1.04, 0.8, 0.02, 0.02, 0.02]];
const curves = [0, 1].map((k) => new THREE.CatmullRomCurve3(BODY.map(([z, y, w, up, down]) => (k ? V(w, up, down) : V(z, y, 0))), false, 'centripetal'));
/** The body's hide between two shares of its length and two angles (0 the back, +-PI the belly), `off` metres out. */
function hide(u0, u1, a0, a1, off = 0, nu = 34, na = 28) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= na; j++) {
    const u = u0 + ((u1 - u0) * i) / nu, a = a0 + ((a1 - a0) * j) / na, c = curves[0].getPoint(u), s = curves[1].getPoint(u);
    const w = Math.max(0.01, s.x), sharp = Math.cos(a) > 0 && s.y > w ? Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 1.15 : Math.sin(a); // (the hump narrows to its top)
    pos.push(sharp * (w + off), c.y + Math.cos(a) * ((Math.cos(a) > 0 ? s.y : s.z) + off), c.x);
    uv.push(j / na, i / nu);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < na; j++) { const q = i * (na + 1) + j; idx.push(q, q + na + 1, q + 1, q + 1, q + na + 1, q + na + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** coat, dark (muzzle, tail's end, hooves): materials; cloth: the blanket's; trim: its tassels and the halter. Returns { g, neck, head, tail }. */
export function camelModel({ coat, dark, cloth, trim, wood }) {
  const g = new THREE.Group();
  const add = (geo, m, parent = g) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  add(hide(0, 1, -Math.PI, Math.PI), coat).name = 'camel';
  for (const s of [-1, 1]) {
    add(limb([[s * 0.3, 0.66, 0.62], [s * 0.38, 0.3, 0.86], [s * 0.36, 0.14, 1.08]], [0.2, 0.15, 0.1]), coat); // the forearm, down to the knee on the ground
    add(limb([[s * 0.36, 0.13, 1.1], [s * 0.4, 0.09, 0.8], [s * 0.4, 0.08, 0.5]], [0.1, 0.075, 0.08]), coat); // folded back under it
    add(limb([[s * 0.36, 0.66, -0.66], [s * 0.52, 0.5, -0.36], [s * 0.54, 0.32, -0.08]], [0.28, 0.22, 0.12]), coat); // the thigh
    add(limb([[s * 0.54, 0.3, -0.06], [s * 0.54, 0.16, -0.4], [s * 0.52, 0.11, -0.78]], [0.12, 0.08, 0.08]), coat);
    add(limb([[s * 0.52, 0.1, -0.8], [s * 0.56, 0.07, -0.5], [s * 0.56, 0.07, -0.2]], [0.08, 0.06, 0.07]), coat);
    for (const z of [0.46, -0.14]) add(new THREE.SphereGeometry(0.1, 10, 8).scale(0.9, 0.7, 1.2).translate(s * (z > 0 ? 0.4 : 0.56), 0.07, z), dark);
  }
  // the neck on its own joint at the chest, the head on its own at the top
  const neck = new THREE.Group();
  neck.position.set(0, 0.86, 0.78);
  g.add(neck);
  add(limb([[0, 0, -0.1], [0, -0.14, 0.36], [0, 0.04, 0.72], [0, 0.42, 0.88], [0, 0.78, 0.94]], [0.27, 0.22, 0.17, 0.13, 0.12], { seg: 26, flat: 0.85 }), coat, neck);
  add(limb([[0, -0.28, 0.28], [0, -0.16, 0.74], [0, 0.24, 0.95]], [0.06, 0.09, 0.03]), dark, neck).userData.mane = true; // the beard down its throat
  const head = new THREE.Group();
  head.position.set(0, 0.82, 0.95);
  neck.add(head);
  add(limb([[0, 0.03, -0.12], [0, 0.06, 0.08], [0, 0, 0.3], [0, -0.06, 0.5]], [0.07, 0.14, 0.1, 0.085], { seg: 16, flat: 0.86 }), coat, head);
  add(new THREE.SphereGeometry(0.094, 12, 10).scale(0.9, 0.85, 1).translate(0, -0.07, 0.5), coat, head); // the soft nose
  add(new THREE.SphereGeometry(0.065, 10, 8).scale(1, 0.55, 1.1).translate(0, -0.15, 0.47), dark, head); // the lower lip
  add(new THREE.SphereGeometry(0.12, 10, 8).scale(0.8, 0.6, 0.8).translate(0, 0.15, -0.04), dark, head); // the tuft between the ears
  for (const s of [-1, 1]) {
    add(new THREE.ConeGeometry(0.045, 0.14, 8).rotateZ(-s * 0.7).translate(s * 0.14, 0.14, -0.08), coat, head);
    add(new THREE.SphereGeometry(0.026, 8, 6).translate(s * 0.112, 0.075, 0.14), dark, head);
    add(limb([[s * 0.085, 0.12, 0.1], [s * 0.125, 0.11, 0.15], [s * 0.1, 0.09, 0.21]], [0.02, 0.03, 0.02], { seg: 6, round: 6 }), coat, head); // the heavy lid
    add(new THREE.SphereGeometry(0.014, 6, 5).translate(s * 0.045, -0.04, 0.585), dark, head);
  }
  for (const [z, r, y] of [[0.36, 0.104, -0.02], [0.02, 0.152, 0.05]]) add(new THREE.TorusGeometry(r, 0.014, 6, 18).scale(0.9, 1, 1).translate(0, y, z), trim, head); // the halter
  for (const s of [-1, 1]) add(boxGeo(0.015, 0.03, 0.36).rotateX(0.16).translate(s * 0.125, 0.02, 0.19), trim, head);
  add(new THREE.SphereGeometry(0.045, 8, 6).translate(0, -0.14, 0.3), trim, head);
  // the saddle: a blanket over the hump with tassels along its foot, two arches of wood, a pad
  const A = 1.95, U = [0.27, 0.7];
  add(hide(...U, -A, A, 0.045), cloth);
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { // the tassels
    const u = U[0] + ((U[1] - U[0]) * (i + 0.5)) / 11, c = curves[0].getPoint(u), q = curves[1].getPoint(u);
    add(new THREE.ConeGeometry(0.035, 0.14, 6).translate(s * (Math.sin(A) * q.x + 0.06), c.y + Math.cos(A) * q.z - 0.08, c.x), trim);
  }
  for (const z of [-0.34, 0.26]) {
    for (const s of [-1, 1]) add(limb([[s * 0.5, 0.95, z], [s * 0.34, 1.4, z], [s * -0.08, 1.92, z]], [0.035, 0.035, 0.03], { seg: 10, round: 7 }), wood);
  }
  for (const s of [-1, 1]) add(cylGeo(0.03, 0.03, 0.76, 7).rotateX(Math.PI / 2).translate(s * 0.45, 1.16, -0.04), wood);
  const tail = new THREE.Group();
  tail.position.set(0, 0.78, -1.06);
  g.add(tail);
  add(limb([[0, 0, 0], [0.04, -0.25, -0.1], [0.06, -0.55, -0.06]], [0.045, 0.03, 0.03], { seg: 8, round: 7 }), coat, tail);
  add(new THREE.ConeGeometry(0.05, 0.2, 7).rotateX(Math.PI).translate(0.06, -0.62, -0.06), dark, tail);
  return { g, neck, head, tail };
}
