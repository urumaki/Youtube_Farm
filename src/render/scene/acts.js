// Work scenes told by hand (owner 2026-12-24: "use the critic for all the kingdom's animations"). The scenes the critic scored
// lowest in docs/scene-scores.md had the same fault: arms swinging by an angle, near the work but not on it, and tools nobody
// could see. Here each scene is an act: its props, and an update that puts the hands and the tool where the work is (`reach`,
// a two-bone arm). work.js builds them (`cfg.act`), so the clock, the sounds, the name tag, the levels and the visits stay.
// Frame: the worker at the origin facing +z; the camera at (-0.9, 0.45), turning half a radian each way: +z is the picture's
// right, -x the near side. Keep the work open toward -x. In a shop front (seen from +z) work.js turns the whole act.
import * as THREE from 'three';
import { boxGeo, cylGeo } from './kit.js';
import { rig, legPose, nod, stride, strideLength } from './work.js';
import { reach } from './stories/masterpiece.js';
import { horseModel } from './horse.js';
import { sheep, rat } from './beasts.js';
import { rand01 } from '../../sim/prng.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
const span = (u, a, b) => clamp01((u - a) / (b - a));
const ramp = (u, a, b) => ease(span(u, a, b));
const bump = (u, a, b, f) => Math.min(ramp(u, a, a + f), 1 - ramp(u, b - f, b));
const UP = V(0, 1, 0);

/** How far a striking tool is lifted: 1 up, 0 on the work (it lands at `hit` and stays there a moment). */
const lift = (u, hit, dwell = 0.12) => (u < hit - 0.24 ? 1 : u < hit ? 1 - span(u, hit - 0.24, hit) ** 2 : u < hit + dwell ? 0 : ramp(u, hit + dwell, Math.min(1, hit + dwell + 0.3)));

const std = new Map();
const mat = (color, o = {}) => { const k = color + JSON.stringify(o); if (!std.has(k)) std.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o })); return std.get(k); };

/** What an act works with. K.R(side, v): the hand to a point of the props' frame; K.hold(tool, side, dir, face): the tool in
 * that hand, its +y along `dir`, its +z toward `face`. Tools are children of the hand (a visitor may take over the arms). */
function kit({ M, P, props }) {
  const put = (geo, m, x = 0, y = 0, z = 0, parent = props) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const grp = (x = 0, y = 0, z = 0, parent = props) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const worked = (o) => { o.traverse((m) => { m.userData.touch = true; }); return o; }; // (what the hands hold or work: clipcheck.js)
  const q = new THREE.Quaternion(), hq = new THREE.Quaternion(), mx = new THREE.Matrix4(), X = V(), Z = V(), Y = V();
  const R = (side, v) => { P.root.updateWorldMatrix(true, false); reach(P, side, P.root.worldToLocal(props.localToWorld(v.clone()))); };
  const hold = (tool, side, dir, face = V(0, 0, 1)) => {
    const hand = P[side].hand;
    if (tool.parent !== hand) hand.add(tool);
    Y.copy(dir).normalize(); X.crossVectors(Y, face);
    if (X.lengthSq() < 1e-6) X.crossVectors(Y, V(1, 0, 0.01));
    X.normalize(); Z.crossVectors(X, Y);
    q.setFromRotationMatrix(mx.makeBasis(X, Y, Z));
    props.getWorldQuaternion(hq); q.premultiply(hq);
    hand.updateWorldMatrix(true, false); hand.getWorldQuaternion(hq);
    tool.quaternion.copy(hq.invert().multiply(q));
  };
  const at = (side) => { P[side].hand.updateWorldMatrix(true, false); return props.worldToLocal(P[side].hand.getWorldPosition(V())); };
  const man = (color, x, z, yaw, o = {}) => { const m = rig(M, color, { walk: !o.seated && !o.ground, ...o }); m.root.position.set(x, 0, z); m.root.rotation.y = yaw; props.add(m.root); return m; };
  // a line (thread, rope) between two points
  const line = (r, m) => { const o = put(cylGeo(r, r, 1, 6).translate(0, 0.5, 0), m); o.userData.touch = true; o.set = (a, b) => { const d = b.clone().sub(a), l = d.length(); o.visible = l > 1e-3; if (l > 1e-3) { o.position.copy(a); o.scale.set(1, l, 1); o.quaternion.setFromUnitVectors(UP, d.divideScalar(l)); } }; return o; };
  // bits that fly from a point: at(i, age) again and again, `rate` a second
  const bits = (n, geo, m, { from, v, g = 5, life = 0.6, floor = 0.02 }) => {
    const list = Array.from({ length: n }, (_, i) => { const o = put(geo, m); o.userData.touch = true; o.castShadow = false; return o; });
    return (age, on = true) => list.forEach((o, i) => {
      const a = age - (i / n) * 0.12 * life; o.visible = on && a > 0 && a < life; if (!o.visible) return;
      const f = from(i), s = v(i); o.position.set(f.x + s.x * a, Math.max(floor, f.y + s.y * a - (g / 2) * a * a), f.z + s.z * a); o.rotation.set(a * 9 + i, i, a * 7);
    });
  };
  const body = (lean = 0, turn = 0, side = 0) => { P.body.rotation.set(lean, turn, side); };
  return { M, P, props, put, grp, worked, R, hold, at, man, line, bits, body, rnd: (...k) => rand01(7, 'act', ...k) };
}

const hammer = (K, head, len = 0.32) => { const g = new THREE.Group(); K.put(cylGeo(0.018, 0.022, len + 0.12, 8).translate(0, len / 2 - 0.04, 0), K.M.wood, 0, 0, 0, g); head(g, len); return K.worked(g); };
const table = (K, w, d, h, z, m = K.M.wood) => { K.put(boxGeo(w, 0.07, d), m, 0, h - 0.035, z); for (const x of [-1, 1]) for (const e of [-1, 1]) K.put(boxGeo(0.07, h - 0.07, 0.07), K.M.woodDark, x * (w / 2 - 0.07), (h - 0.07) / 2, z + e * (d / 2 - 0.07)); };
const eyesUp = (P, a, yaw = 0) => { nod(P, a); P.head.rotation.y = P.hat.rotation.y = yaw; };

export const ACTS = {
  // the client sits side on in a white cloth; comb and scissors at the hair, tufts falling
  barber(K) {
    const { M, P } = K, HEAD = V(-0.02, 1.36, 0.64);
    K.put(cylGeo(0.2, 0.24, 0.42, 12), M.wood, -0.02, 0.21, 0.64);
    const C = K.man('#5d7f8c', -0.02, 0.64, -Math.PI / 2 + 0.25, { seated: true }); C.root.position.y = -0.1; C.hat.visible = false;
    K.worked(C.root);
    K.worked(K.put(cylGeo(0.17, 0.42, 0.62, 16, 1, true), mat('#efe9db', { side: THREE.DoubleSide }), -0.03, 0.88, 0.64)); // the cloth round him
    const hair = K.worked(K.grp(0, 1.04, 0, C.body)); K.put(new THREE.SphereGeometry(0.188, 14, 10, 0, Math.PI * 2, 0, 1.55), mat('#5a371c'), 0, 0.03, -0.015, hair);
    for (let i = 0; i < 9; i++) K.put(new THREE.SphereGeometry(0.06, 7, 6), mat('#5a371c'), 0.15 * Math.cos(i * 0.7 + 3.1), -0.02 - 0.05 * (i % 2), 0.15 * Math.sin(i * 0.7 + 3.1), hair);
    for (let i = 0; i < 12; i++) K.put(new THREE.SphereGeometry(0.035 + 0.02 * K.rnd('h', i), 6, 5).scale(1, 0.4, 1), mat('#5a371c'), -0.45 + 0.8 * K.rnd('hx', i), 0.02, 0.35 + 0.8 * K.rnd('hz', i));
    // a stand with the basin, the razor and a red and white pole
    K.put(cylGeo(0.04, 0.05, 0.86, 8), M.woodDark, 0.35, 0.43, 1.35); K.put(cylGeo(0.26, 0.16, 0.12, 16), mat('#c9a24a', { metalness: 0.6, roughness: 0.35 }), 0.35, 0.92, 1.35);
    const S = new THREE.Group(), iron = mat('#cfd6da', { metalness: 0.7, roughness: 0.3 }), blades = [-1, 1].map((s) => { const b = K.grp(0, 0.05, 0, S); K.put(boxGeo(0.022, 0.24, 0.008).translate(0, 0.12, 0), iron, 0, 0, 0, b); K.put(new THREE.TorusGeometry(0.028, 0.008, 6, 12).translate(-s * 0.03, -0.05, 0), iron, 0, 0, 0, b); b.userData.s = s; return b; });
    const comb = new THREE.Group(); K.put(boxGeo(0.24, 0.03, 0.012).translate(0.08, 0.02, 0), M.clothIvory, 0, 0, 0, comb); for (let i = 0; i < 9; i++) K.put(boxGeo(0.01, 0.05, 0.01).translate(-0.02 + i * 0.025, 0.055, 0), M.clothIvory, 0, 0, 0, comb);
    K.worked(S); K.worked(comb);
    const tufts = K.bits(10, new THREE.SphereGeometry(0.03, 6, 5).scale(1, 0.5, 1), mat('#5a371c'), { from: (i) => V(HEAD.x - 0.12, HEAD.y + 0.06, HEAD.z - 0.1 + 0.02 * i), v: (i) => V(-0.35 - 0.3 * K.rnd('tv', i), 0.3, 0.3 * (K.rnd('tz', i) - 0.5)), g: 3.4, life: 0.8 });
    return { at: V(-0.02, 1.3, 0.62), update({ t, u }) {
      K.body(0.12 + 0.02 * Math.sin(t * 2), -0.05); eyesUp(P, 0.22);
      const snip = Math.abs(Math.sin(t * 9)), along = Math.sin(t * 1.3);
      C.head.rotation.y = 0.05 * Math.sin(t * 0.8); hair.rotation.y = C.head.rotation.y;
      K.R('l', V(-0.17, HEAD.y + 0.13 + 0.02 * along, HEAD.z - 0.12 + 0.07 * along)); K.hold(comb, 'l', V(0.25, -0.35, 0.9), V(-1, 0, 0));
      K.R('r', V(0.1, HEAD.y + 0.2 + 0.015 * snip, HEAD.z - 0.24 + 0.07 * along)); K.hold(S, 'r', V(-0.65, -0.2, 0.75), V(0, 1, 0));
      for (const b of blades) b.rotation.z = b.userData.s * (0.05 + 0.3 * snip);
      tufts((u * 1.4) % 0.9);
    } };
  },

  // a shoe upside down on the iron last: a nail in the sole at every blow, the other hand on the heel
  cobbler(K) {
    const { M, P } = K, y0 = 0.72;
    table(K, 1.15, 0.6, y0, 0.72);
    K.put(cylGeo(0.035, 0.09, 0.2, 10), M.iron, 0, y0 + 0.1, 0.66);
    const shoe = K.worked(K.grp(0, y0 + 0.2, 0.66)), leather = mat('#a45f2c');
    K.put(new THREE.SphereGeometry(0.11, 12, 8).scale(0.8, 0.55, 1.35).translate(0, 0.02, 0.1), leather, 0, 0, 0, shoe); K.put(cylGeo(0.075, 0.08, 0.14, 12).translate(0, -0.02, -0.1), leather, 0, 0, 0, shoe);
    K.put(boxGeo(0.15, 0.03, 0.42).translate(0, 0.085, 0.03), mat('#5b3216'), 0, 0, 0, shoe); K.put(boxGeo(0.14, 0.05, 0.11).translate(0, 0.12, -0.13), mat('#5b3216'), 0, 0, 0, shoe);
    const nails = Array.from({ length: 6 }, (_, i) => K.put(cylGeo(0.013, 0.013, 0.02, 6), mat('#e8c25a', { metalness: 0.7, roughness: 0.3 }), i % 2 ? 0.045 : -0.045, 0.107, 0.0 + 0.045 * i - 0.03, shoe));
    for (const [x, z, c] of [[-0.42, 0.86, '#7b2f26'], [-0.24, 0.9, '#7b2f26'], [0.36, 0.9, '#3e5a3a']]) { K.put(new THREE.SphereGeometry(0.1, 10, 8).scale(0.75, 0.6, 1.35), mat(c), x, y0 + 0.06, z + 0.05); K.put(cylGeo(0.06, 0.075, 0.17, 10), mat(c), x, y0 + 0.13, z - 0.05); }
    for (let i = 0; i < 3; i++) K.put(cylGeo(0.06, 0.06, 0.7, 10).rotateZ(Math.PI / 2), mat(['#a45f2c', '#7b2f26', '#c9a26a'][i]), 0.1, 0.12 + (i > 1 ? 0.11 : 0), 0.62 + (i % 2) * 0.13 + (i > 1 ? 0.06 : 0)); // rolls of leather under the bench
    const H = hammer(K, (g, l) => { K.put(boxGeo(0.07, 0.07, 0.19), mat('#aeb8be', { metalness: 0.6, roughness: 0.35 }), 0, l, 0, g); });
    return { at: V(0, y0 + 0.31, 0.68), update({ t, k, u, hit }) {
      const h = lift(u, hit); K.body(0.2 + 0.05 * (1 - h)); eyesUp(P, 0.3);
      K.R('l', V(-0.07, y0 + 0.27, 0.5)); K.R('r', V(0.12, y0 + 0.4 + 0.3 * h, 0.36 - 0.06 * h)); K.hold(H, 'r', V(-0.3 * (1 - h), 0.02 + 1.1 * h, 1), V(0, -1, 1.1 * h));
      shoe.position.y = y0 + 0.2 - 0.012 * (1 - h); nails.forEach((n, i) => { n.visible = i < (((k % 6) + 6) % 6) + (u > hit ? 1 : 0); });
    } };
  },

  // a red cloak on the table, the needle pulling the white thread up out of it, stitch after stitch; a tunic on its stand
  tailor(K) {
    const { M, P } = K, y0 = 0.84, red = mat('#a5342c', { side: THREE.DoubleSide });
    table(K, 1.4, 0.62, y0, 0.74);
    const cloth = K.worked(K.grp()); K.put(boxGeo(1.05, 0.03, 0.56), red, -0.22, y0 + 0.015, 0.74, cloth); K.put(boxGeo(0.03, 0.5, 0.56), red, -0.745, y0 - 0.22, 0.74, cloth);
    for (let i = 0; i < 5; i++) K.put(cylGeo(0.03, 0.045, 0.5, 8), red, -0.755, y0 - 0.22, 0.52 + i * 0.11, cloth);
    K.put(boxGeo(1.05, 0.012, 0.05), mat('#e2bd55'), -0.22, y0 + 0.036, 0.98, cloth); K.put(boxGeo(0.012, 0.05, 0.56), mat('#e2bd55'), -0.775, y0 - 0.43, 0.74, cloth);
    const seam = Array.from({ length: 9 }, (_, i) => K.worked(K.put(boxGeo(0.012, 0.012, 0.03), M.clothIvory, -0.16, y0 + 0.036, 0.58 + i * 0.045)));
    // the tunic on the stand, a pair of shears, a reel
    K.put(cylGeo(0.03, 0.03, 1.5, 8), M.woodDark, 0.25, 0.75, 1.75); K.put(cylGeo(0.2, 0.34, 0.85, 14), mat('#3b6a8f'), 0.25, 1.15, 1.75); K.put(boxGeo(0.86, 0.16, 0.16), mat('#3b6a8f'), 0.25, 1.48, 1.75); K.put(cylGeo(0.215, 0.225, 0.06, 14), mat('#e2bd55'), 0.25, 1.2, 1.75); K.put(cylGeo(0.09, 0.09, 0.05, 12), mat('#e2bd55'), 0.25, 1.6, 1.75);
    K.put(cylGeo(0.05, 0.05, 0.1, 10), M.clothIvory, 0.42, y0 + 0.05, 0.9);
    const needle = new THREE.Group(); K.put(cylGeo(0.006, 0.002, 0.13, 6).translate(0, 0.07, 0), mat('#eef2f4', { metalness: 0.8, roughness: 0.2 }), 0, 0, 0, needle); K.worked(needle);
    const thread = K.line(0.006, mat('#fbf7ea', { emissive: '#8a8470', emissiveIntensity: 0.5 }));
    return { at: V(-0.1, y0 + 0.05, 0.7), update({ t, k, u }) {
      const n = ((k % 9) + 9) % 9, z = 0.58 + n * 0.045, pull = bump(u, 0.12, 0.92, 0.36), p = V(-0.16, y0 + 0.04, z);
      K.body(0.24 - 0.06 * pull); eyesUp(P, 0.32 - 0.25 * pull); seam.forEach((s, i) => { s.visible = i <= n; });
      K.R('l', V(-0.28, y0 + 0.07, 0.56)); K.R('r', V(lerp(-0.12, 0.2, pull), y0 + lerp(0.1, 0.62, pull), lerp(z - 0.06, 0.42, pull)));
      K.hold(needle, 'r', V(-0.3, lerp(-1, 0.7, ramp(pull, 0.3, 0.8)), 0.4), V(1, 0, 0)); thread.set(p, K.at('r')); if (u < 0.1) thread.visible = false;
    } };
  },

  // an arrow in the left hand, the right hand winding the thread that binds its feathers; then he sights along it
  fletch(K) {
    const { M, P } = K, base = K.base('fletch');
    const A = new THREE.Group(), shaft = mat('#d9b77c'); K.put(cylGeo(0.016, 0.016, 0.86, 8), shaft, 0, 0, 0, A); K.put(new THREE.ConeGeometry(0.035, 0.12, 4), mat('#dfe5e8', { metalness: 0.7, roughness: 0.3 }), 0, 0.48, 0, A);
    for (let i = 0; i < 3; i++) { const f = K.grp(0, -0.31, 0, A); f.rotation.y = i * 2.094; K.put(boxGeo(0.075, 0.2, 0.007).translate(0.045, 0, 0), i ? mat('#f4efe2', { side: THREE.DoubleSide }) : M.clothRed, 0, 0, 0, f); }
    K.put(cylGeo(0.021, 0.021, 0.05, 8), M.clothRed, 0, -0.18, 0, A); K.worked(A);
    const thread = K.line(0.005, M.clothRed);
    return { at: base, update({ t, u }) {
      const look = bump(u, 0.68, 0.98, 0.1), a = t * 10;
      K.body(0.14 * (1 - look)); eyesUp(P, 0.28 * (1 - look));
      K.R('l', V(-0.12, lerp(1.12, 1.6, look), lerp(0.56, 0.58, look))); K.hold(A, 'l', V(0.06, 0.02, 1), V(Math.cos(t * 2 * (1 - look)), Math.sin(t * 2 * (1 - look)), 0));
      const f = V(-0.1, lerp(1.12, 1.6, look) - 0.02, 0.36); K.R('r', look > 0.02 ? f.clone().add(V(0.08, -0.02, -0.02)) : f.clone().add(V(0.07 + 0.08 * Math.cos(a), 0.05 + 0.1 * Math.sin(a), 0.02))); thread.set(f, K.at('r')); if (look > 0.1) thread.visible = false;
    } };
  },

  // the works of a tower clock in an open frame: he turns the crank, the wheels turn, the bar swings on top, the hand goes round
  clock(K) {
    const { M, P } = K, brass = mat('#d9ac45', { metalness: 0.55, roughness: 0.35 }), iron = mat('#5d656b', { metalness: 0.5, roughness: 0.5 }), Z = 1.02;
    for (const z of [Z - 0.42, Z + 0.42]) for (const x of [-0.02, 0.3]) K.put(boxGeo(0.06, 1.95, 0.06), M.wood, x, 0.98, z);
    for (const y of [0.32, 1.9]) for (const x of [-0.02, 0.3]) K.put(boxGeo(0.06, 0.07, 0.9), M.wood, x, y, Z);
    const wheel = (r, n, y, z, x, m) => { const g = K.worked(K.grp(x, y, z)); K.put(new THREE.TorusGeometry(r, 0.022, 8, 30).rotateY(Math.PI / 2), m, 0, 0, 0, g); for (let i = 0; i < 4; i++) K.put(boxGeo(0.02, r * 2, 0.03).rotateX((i * Math.PI) / 4), m, 0, 0, 0, g); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; K.put(boxGeo(0.045, 0.05, 0.03).rotateX(a), m, 0, (r + 0.03) * Math.cos(a), (r + 0.03) * Math.sin(a), g); } K.put(cylGeo(0.03, 0.03, 0.3, 8).rotateZ(Math.PI / 2), iron, 0.08, 0, 0, g); return g; };
    const w1 = wheel(0.24, 20, 0.98, Z - 0.02, -0.08, brass), w2 = wheel(0.13, 11, 1.36, Z + 0.17, -0.08, iron), w3 = wheel(0.1, 9, 0.78, Z + 0.32, -0.08, iron);
    const crank = K.grp(-0.1, 0, 0, w1); K.put(boxGeo(0.02, 0.2, 0.04).translate(0, 0.08, 0), M.iron, 0, 0, 0, crank); K.put(cylGeo(0.02, 0.02, 0.1, 8).rotateZ(Math.PI / 2), M.wood, -0.05, 0.16, 0, crank); K.worked(w1);
    // the dial and its one hand, the foliot bar with its weights, the stone that drives it
    K.put(cylGeo(0.25, 0.25, 0.04, 28).rotateZ(Math.PI / 2), mat('#f1ead6'), -0.1, 1.72, Z - 0.1); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; K.put(boxGeo(0.02, 0.055, 0.02).rotateX(a), mat('#2c2a28'), -0.125, 1.72 + 0.2 * Math.cos(a), Z - 0.1 + 0.2 * Math.sin(a)); }
    const hand = K.grp(-0.135, 1.72, Z - 0.1); K.put(boxGeo(0.02, 0.19, 0.03).translate(0, 0.08, 0), M.clothRed, 0, 0, 0, hand);
    const bar = K.grp(0.1, 2.06, Z); K.put(boxGeo(0.04, 0.04, 1.0), iron, 0, 0, 0, bar); for (const s of [-1, 1]) K.put(cylGeo(0.05, 0.05, 0.12, 8), brass, 0, -0.08, s * 0.44, bar);
    const rope = K.line(0.012, M.hay), stone = K.put(cylGeo(0.1, 0.1, 0.24, 10), M.stone, -0.08, 0.6, Z - 0.28);
    return { at: V(-0.1, 1.0, Z - 0.1), update({ t, s }) {
      const a = -s * 3.4; w1.rotation.x = a; w2.rotation.x = -a * 1.85; w3.rotation.x = -a * 2.4; hand.rotation.x = s * 0.9; bar.rotation.y = 0.5 * Math.sin(t * 5.2);
      stone.position.y = 0.42 + ((s * 0.05) % 0.35); rope.set(V(-0.08, stone.position.y + 0.1, Z - 0.28), V(-0.08, 0.98, Z - 0.27));
      K.body(0.14 + 0.05 * Math.cos(a)); eyesUp(P, 0.12);
      K.R('l', V(-0.2, 0.98 + 0.16 * Math.cos(a), Z - 0.02 + 0.16 * Math.sin(a) - 0.04)); K.R('r', V(0.12, 1.5, Z - 0.5));
    } };
  },

  // at a lectern with a great book and a skull, two pupils before him: a hand on the chin... a finger up: he has it!
  philosopher(K) {
    const { M, P } = K; K.put(cylGeo(0.05, 0.07, 0.95, 10), M.wood, 0.05, 0.48, 0.66); K.put(cylGeo(0.24, 0.28, 0.06, 14), M.woodDark, 0.05, 0.03, 0.66);
    const top = K.worked(K.grp(0.05, 1.0, 0.64)); top.rotation.x = 0.35; K.put(boxGeo(0.66, 0.04, 0.42), M.wood, 0, 0, 0, top); K.put(boxGeo(0.56, 0.05, 0.36), mat('#7a2f28'), 0, 0.04, 0, top); for (const s of [-1, 1]) K.put(boxGeo(0.255, 0.045, 0.32).rotateZ(-s * 0.1), mat('#f3ecd8'), s * 0.135, 0.075, 0, top); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.put(boxGeo(0.18, 0.004, 0.012).rotateZ(-s * 0.1), mat('#4a3a2c'), s * 0.135, 0.1, -0.11 + i * 0.05, top);
    // a stool with a skull and a candle on more books
    K.put(boxGeo(0.4, 0.5, 0.36), M.wood, -0.62, 0.25, 0.62); K.put(boxGeo(0.32, 0.08, 0.26), mat('#3f6488'), -0.62, 0.54, 0.62); K.put(boxGeo(0.28, 0.07, 0.24).rotateY(0.3), mat('#8a6a2f'), -0.62, 0.615, 0.62); const bone = mat('#ece3cc'); K.put(new THREE.SphereGeometry(0.11, 14, 10).scale(0.9, 0.95, 1.05), bone, -0.62, 0.76, 0.62); K.put(boxGeo(0.1, 0.07, 0.09), bone, -0.66, 0.68, 0.64); for (const s of [-1, 1]) K.put(new THREE.SphereGeometry(0.028, 8, 6), mat('#2a2320'), -0.715, 0.755, 0.62 + s * 0.045);
    const pupils = [['#8a5a2f', -0.15, 1.95, 0], ['#4e6f52', 0.62, 1.75, 1]].map(([c, x, z, i]) => { const m = K.man(c, x, z, Math.PI + (i ? 0.35 : -0.1), { ground: true }); return m; });
    return { at: V(0.05, 1.1, 0.6), update({ t, u }) {
      const eureka = bump(u, 0.45, 0.86, 0.07), think = 1 - eureka;
      K.body(-0.03 + 0.08 * think, 0.06 * Math.sin(t * 0.9)); eyesUp(P, lerp(0.16, -0.22, eureka), -0.25 * think);
      K.R('l', V(-0.16, 1.1, 0.5)); K.R('r', V(lerp(0.07, 0.34, eureka), lerp(1.5, 2.05, eureka) + 0.012 * Math.sin(t * 6) * think, lerp(0.23, 0.26, eureka)));
      pupils.forEach((m, i) => { nod(m, -0.15 - 0.2 * eureka + 0.03 * Math.sin(t * 2 + i)); m.r.g.rotation.set(-1.0 - 1.7 * ramp(u, 0.52 + 0.05 * i, 0.6 + 0.05 * i) * eureka, 0, 0.1); m.l.g.rotation.set(-0.9, 0, 0.1); });
    } };
  },

  // the spade goes in, is levered back, and the earth flies onto the heap; a bed of cabbages behind it
  dig(K) {
    const { M, P } = K, soil = mat('#6a4526', { roughness: 1 }), wet = mat('#4b2f18', { roughness: 1 });
    K.put(boxGeo(2.4, 0.05, 2.5), soil, 0.1, 0.0, 1.15).userData.floor = true; K.put(cylGeo(0.36, 0.3, 0.02, 18), wet, 0, 0.032, 0.78).userData.floor = true;
    const heap = K.worked(K.put(new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.1, 0.65, 0.8), wet, 0.05, 0.02, 1.72)); for (let i = 0; i < 14; i++) K.worked(K.put(new THREE.DodecahedronGeometry(0.06 + 0.05 * K.rnd('cl', i), 0), i % 2 ? soil : wet, -0.45 + K.rnd('cx', i), 0.05 + 0.18 * K.rnd('cy', i), 1.4 + 0.6 * K.rnd('cz', i)));
    for (let i = 0; i < 4; i++) { const g = K.grp(0.95, 0.12, 0.3 + i * 0.5); K.put(new THREE.SphereGeometry(0.16, 10, 8), mat('#7fae4a'), 0, 0, 0, g); for (let k = 0; k < 5; k++) K.put(new THREE.SphereGeometry(0.13, 8, 6).scale(1, 0.35, 1), mat('#5c8f3a'), 0.14 * Math.cos(k * 1.26), -0.06, 0.14 * Math.sin(k * 1.26), g); }
    const S = new THREE.Group(); K.put(cylGeo(0.022, 0.022, 0.95, 8).translate(0, 0.42, 0), M.wood, 0, 0, 0, S); K.put(boxGeo(0.2, 0.035, 0.035), M.wood, 0, -0.06, 0, S); K.put(boxGeo(0.23, 0.32, 0.02), mat('#aab2b6', { metalness: 0.6, roughness: 0.4 }), 0, 1.02, 0, S); K.worked(S);
    const clod = K.worked(K.put(new THREE.DodecahedronGeometry(0.14, 0).scale(1, 0.7, 1), wet)); const L = 1.18, TIP = V(), GR = V();
    const keys = [[0, V(0, 0.42, 0.86), V(0.05, 1.32, 0.12)], [0.24, V(0, -0.14, 0.8), V(0.04, 1.0, 0.46)], [0.36, V(0, -0.14, 0.8), V(0.04, 1.0, 0.44)], [0.52, V(0, 0.06, 0.96), V(0.05, 0.76, 0.05)], [0.64, V(-0.02, 0.5, 1.08), V(0.06, 0.92, 0.0)], [0.76, V(-0.02, 1.02, 1.22), V(0.06, 1.05, 0.06)], [1, V(0, 0.42, 0.86), V(0.05, 1.32, 0.12)]];
    return { at: V(0, 0.05, 0.8), update({ u }) {
      let i = 0; while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
      const k = ease(span(u, keys[i][0], keys[i + 1][0])); TIP.lerpVectors(keys[i][1], keys[i + 1][1], k); GR.lerpVectors(keys[i][2], keys[i + 1][2], k);
      const dir = TIP.clone().sub(GR).normalize(), low = ramp(u, 0.02, 0.24) * (1 - ramp(u, 0.6, 0.78)); GR.copy(TIP).addScaledVector(dir, -L);
      K.body(0.12 + 0.3 * low); eyesUp(P, 0.2); K.R('r', GR.clone().add(V(0.02, 0, 0))); K.R('l', GR.clone().addScaledVector(dir, 0.46).add(V(-0.03, 0, 0))); K.hold(S, 'r', dir, V(0, 0.4, -1));
      const f = span(u, 0.74, 0.92), up = u > 0.36 && u < 0.94; clod.visible = up; const on = K.at('r').addScaledVector(dir, 1.02).add(V(0, 0.09, 0)); clod.position.copy(on); if (f > 0) { clod.position.lerpVectors(V(-0.02, 1.12, 1.24), V(0.02, 0.36, 1.72), f); clod.position.y += 0.7 * f * (1 - f); }
      heap.scale.setScalar(1 + 0.03 * bump(u, 0.9, 1, 0.04));
    } };
  },

  // the scythe swings from his right to his left through the standing corn; a row falls at every stroke and he steps forward
  scythe(K) {
    const { M, P } = K, straw = mat('#e0b64c'), N = 11, ROWS = 13, STEP = 0.3, W = 1.05;
    const geo = cylGeo(0.012, 0.014, 0.72, 5).translate(0, 0.36, 0), ear = new THREE.SphereGeometry(0.035, 7, 6).scale(1, 2.4, 1);
    const stalks = [], im = [new THREE.InstancedMesh(geo, straw, N * ROWS * 2), new THREE.InstancedMesh(ear, mat('#c98f2e'), N * ROWS * 2)]; for (const m of im) { m.castShadow = true; m.frustumCulled = false; m.userData.touch = true; K.props.add(m); }
    for (let r = 0; r < ROWS; r++) for (let i = 0; i < N * 2; i++) stalks.push({ r, x: -W + (2 * W * (i + K.rnd('sx', r, i))) / (N * 2), z: 0.86 + r * STEP + STEP * K.rnd('sz', r, i), a: 6.28 * K.rnd('sa', r, i), h: 0.88 + 0.24 * K.rnd('sh', r, i) });
    const S = new THREE.Group(); K.put(cylGeo(0.022, 0.026, 1.5, 8).translate(0, 0.6, 0), M.wood, 0, 0, 0, S); for (const y of [0, 0.5]) K.put(boxGeo(0.035, 0.035, 0.14), M.wood, 0, y, 0.05, S);
    const shape = new THREE.Shape([[0, 0.05], [0.4, 0.1], [0.85, 0.02], [0.4, 0.0], [0, -0.06]].map(([x, y]) => new THREE.Vector2(x, y))); const blade = K.put(new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false }).rotateY(-Math.PI / 2), mat('#d5dde1', { metalness: 0.7, roughness: 0.25, side: THREE.DoubleSide }), 0, 1.33, 0, S); blade.name = 'blade'; K.worked(S);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    return { at: V(0, 0.15, 1.05), update({ s, period }) {
      const c = Math.min(ROWS - 4, s / period), k = Math.floor(c), u = c - k, cut = ramp(u, 0.08, 0.5), back = ramp(u, 0.56, 0.98), phi = lerp(0.95, -0.95, cut * (1 - back)), step = STEP * (k + ramp(u, 0.6, 0.95));
      P.root.position.z = step; K.body(0.24, phi * 0.55); eyesUp(P, 0.2, phi * 0.2); legPose(P, 0, 0, 0); stride(P, (step / strideLength(0.3)) * Math.PI * 2, back > 0 && back < 1 ? 0.3 : 0, { arms: false }); K.body(0.24, phi * 0.55);
      const rise = 0.16 * bump(u, 0.52, 1, 0.12), end = V(1.02 * Math.sin(phi), 0.12 + rise, step + 0.14 + 0.98 * Math.cos(phi)), hr = V(0.36 * Math.sin(phi * 0.7) + 0.12, 1.02 + rise * 0.6, step + 0.3), dir = end.clone().sub(hr).normalize();
      K.R('r', hr); K.hold(S, 'r', dir, V(-Math.cos(phi), 0.0, Math.sin(phi))); K.R('l', hr.clone().addScaledVector(dir, 0.44).add(V(-0.06, 0.05, 0)));
      stalks.forEach((w, i) => {
        const done = w.r < k || (w.r === k && u > 0.08 + 0.42 * ((W - w.x) / (2 * W))), age = done ? (w.r < k ? 1 : span(u, 0.08 + 0.42 * ((W - w.x) / (2 * W)), 0.75)) : 0, f = age * age;
        e.set(0.05 * Math.sin(s * 1.6 + w.x * 2) + 0.12 * Math.sin(w.a) * f, 0, 1.5 * f + 0.05 * Math.cos(w.a)); q.setFromEuler(e);
        m4.compose(V(w.x - 0.18 * f, 0.02 + 0.06 * f * (0.4 + K.rnd('sy', i)), w.z), q, V(1, w.h, 1)); im[0].setMatrixAt(i, m4); m4.multiply(new THREE.Matrix4().makeTranslation(0, 0.76, 0)); im[1].setMatrixAt(i, m4);
      });
      for (const m of im) m.instanceMatrix.needsUpdate = true;
    } };
  },

  // the edge held on the turning stone, sparks flying from it; `blade`: the executioner's axe or a sword
  grind(K, { blade = 'axe' } = {}) {
    const { M, P } = K, steel = mat('#dfe6ea', { metalness: 0.7, roughness: 0.25 }), Y0 = 0.74, Z0 = 0.98, RR = 0.42;
    const w = K.worked(K.grp(0, Y0, Z0)); K.put(cylGeo(RR, RR, 0.16, 36).rotateZ(Math.PI / 2), mat('#a8a196'), 0, 0, 0, w); for (let i = 0; i < 5; i++) K.put(boxGeo(0.17, 0.05, 0.06), mat('#8f887d'), 0, 0.27 * Math.cos(i * 1.257), 0.27 * Math.sin(i * 1.257), w); K.put(cylGeo(0.03, 0.03, 0.6, 8).rotateZ(Math.PI / 2), M.iron, 0, 0, 0, w);
    for (const x of [-0.2, 0.2]) for (const s of [-1, 1]) { const b = K.put(boxGeo(0.06, 0.95, 0.07), M.wood, x, 0.4, Z0 + s * 0.22); b.rotation.x = -s * 0.5; } K.put(boxGeo(0.34, 0.14, 0.62), M.woodDark, 0, 0.24, Z0); // the trough of water
    const T = new THREE.Group(); let C, dir, face, grip, second;
    if (blade === 'axe') { K.put(cylGeo(0.022, 0.026, 0.95, 8).translate(0, 0.35, 0), M.wood, 0, 0, 0, T); const sh = new THREE.Shape([[-0.1, 0], [0.1, 0], [0.17, 0.2], [0, 0.235], [-0.17, 0.2]].map(([x, y]) => new THREE.Vector2(x, y))); K.put(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.015).rotateY(Math.PI / 2).rotateX(Math.PI / 2), steel, 0, 0.72, 0, T); C = V(0, Y0 + RR * 0.82, Z0 - RR * 0.57); dir = V(-0.12, 0.42, 1); face = V(0, -0.86, 0.5); grip = [0.72, 0.225]; second = 0.4; }
    else { K.put(cylGeo(0.022, 0.022, 0.2, 8).translate(0, 0, 0), M.gear, 0, 0, 0, T); K.put(new THREE.SphereGeometry(0.035, 10, 8), M.gold, 0, -0.12, 0, T); K.put(boxGeo(0.04, 0.035, 0.26), M.gold, 0, 0.11, 0, T); const dark = mat('#7d8a93', { metalness: 0.6, roughness: 0.35 }); K.put(boxGeo(0.018, 0.92, 0.09).translate(0, 0.58, 0), dark, 0, 0, 0, T); K.put(new THREE.ConeGeometry(0.046, 0.12, 4).scale(0.25, 1, 1), dark, 0, 1.1, 0, T); C = V(0, Y0 + RR, Z0 - 0.03); dir = V(-0.05, 0.05, 1); face = V(0, -1, 0.05); grip = [0.78, 0.036]; second = 0.52; }
    K.worked(T);
    dir.normalize(); const fz = face.clone().sub(dir.clone().multiplyScalar(face.dot(dir))).normalize();
    const spark = mat('#ffcf6a', { emissive: '#ff9a2a', emissiveIntensity: 2.4 }), fly = Array.from({ length: 5 }, (_, j) => K.bits(9, boxGeo(0.012, 0.05, 0.012), spark, { from: () => C, v: (i) => V(1.6 * (K.rnd('gx', i, j) - 0.5), 1.0 + 1.9 * K.rnd('gy', i, j), (blade === 'axe' ? 0.8 : 1.7) + 1.4 * K.rnd('gz', i, j)), g: 7, life: 0.5 }));
    return { at: C, update({ t }) {
      const slide = 0.07 * Math.sin(t * 3.2); w.rotation.x = t * 9; K.body(0.2 + 0.03 * Math.sin(t * 3.2)); eyesUp(P, 0.26);
      const g = C.clone().addScaledVector(dir, -(grip[0] + slide)).addScaledVector(fz, -grip[1]); if (blade !== 'axe') g.x += 0.02;
      K.R('r', g); K.hold(T, 'r', dir, fz); K.R('l', K.at('r').addScaledVector(dir, second).add(V(-0.03, 0.03, 0)));
      fly.forEach((f, j) => f(((t * 2 + j / 5) % 1) * 0.5));
    } };
  },

  // long strokes of the brush along the horse's side, dust off the coat
  brush(K) {
    const { M, P } = K, H = horseModel(mat('#8a5630'), { blaze: true, socks: true }), g = K.grp(0.62, 0, 0.95); g.add(H.g);
    K.put(boxGeo(0.7, 0.4, 0.45), M.hay, -0.45, 0.2, 2.35); K.put(cylGeo(0.2, 0.16, 0.32, 12), M.wood, -0.62, 0.16, 0.62); K.put(cylGeo(0.185, 0.185, 0.02, 12), mat('#7fb2cc', { roughness: 0.2 }), -0.62, 0.3, 0.62);
    const B = new THREE.Group(); K.put(boxGeo(0.09, 0.2, 0.05), mat('#d9a45c'), 0, 0.02, 0.03, B); K.put(boxGeo(0.08, 0.19, 0.05), mat('#f0e2bf'), 0, 0.02, 0.075, B); K.worked(B); K.worked(H.g);
    const dust = K.bits(10, new THREE.SphereGeometry(0.03, 6, 5), mat('#c9ab86', { transparent: true, opacity: 0.7 }), { from: (i) => V(0.26, 1.2 - 0.02 * i, 0.62 + 0.04 * i), v: (i) => V(-0.5 - 0.3 * K.rnd('bv', i), 0.5 * K.rnd('bw', i), 0.5 * (K.rnd('bz', i) - 0.3)), g: 1.4, life: 0.7 });
    return { at: V(0.3, 1.25, 0.6), update({ t, u }) {
      const go = u < 0.55 ? ease(u / 0.55) : 1 - ease((u - 0.55) / 0.45), off = bump(u, 0.55, 1, 0.12);
      P.root.rotation.y += 0.3; K.body(0.1 + 0.12 * go, -0.1 + 0.2 * go); eyesUp(P, 0.06, 0.1);
      K.R('r', V(0.23 - 0.1 * off, 1.5 - 0.3 * go, 0.28 + 0.48 * go)); K.hold(B, 'r', V(0, -0.3, 1), V(1, 0, 0)); K.R('l', V(0.05, 1.28, 0.42)); dust(u * 1.1, u > 0.1 && u < 0.8);
      H.head.rotation.x = 0.1 + 0.1 * Math.sin(t * 1.1); H.neck.rotation.x = 0.05 * Math.sin(t * 0.8); H.tail.rotation.x = 0.25 * Math.sin(t * 2.4); H.legs[3].rotation.x = -0.2 * bump((t * 0.25) % 1, 0.4, 0.7, 0.1);
    } };
  },

  // at the fence of the pen: he holds out the hay and the sheep push their heads through for it; a lamb jumps behind them
  fence(K) {
    const { M, P } = K; for (const x of [-0.95, 0, 0.95]) K.put(cylGeo(0.05, 0.06, 1.15, 8), M.wood, x, 0.57, 0.92); for (const y of [0.42, 1.0]) K.put(boxGeo(2.3, 0.08, 0.05), M.wood, 0, y, 0.92);
    const flock = [[-0.48, 1.62, 0.08], [0.3, 1.66, -0.12], [0.85, 2.15, -0.5], [-0.1, 2.75, 0.4]].map(([x, z, a], i) => { const S = sheep(); S.g.position.set(x, 0, z); S.g.rotation.y = Math.PI + a; S.g.scale.setScalar(i === 3 ? 0.62 : 1); K.props.add(S.g); K.worked(S.g); return { S, x, z, i }; });
    const hay = new THREE.Group(); for (let i = 0; i < 16; i++) { const h = K.put(cylGeo(0.008, 0.008, 0.36, 4), mat('#e6c766'), 0.05 * (K.rnd('y1', i) - 0.5), 0.1, 0.05 * (K.rnd('y2', i) - 0.5), hay); h.rotation.set(1.1 * (K.rnd('y3', i) - 0.5), 0, 1.1 * (K.rnd('y4', i) - 0.5)); } K.worked(hay);
    K.put(boxGeo(0.6, 0.36, 0.42), M.hay, -0.62, 0.18, 0.2); const crook = K.grp(0.5, 0, 0.8); crook.rotation.x = 0.1; K.put(cylGeo(0.02, 0.022, 1.7, 8), M.wood, 0, 0.85, 0, crook); K.put(new THREE.TorusGeometry(0.1, 0.02, 6, 14, Math.PI * 1.3).translate(0.1, 1.7, 0), M.wood, 0, 0, 0, crook);
    return { at: V(-0.1, 1.0, 0.95), update({ t, u }) {
      const give = 0.5 + 0.5 * Math.sin(t * 1.4); K.body(0.2 + 0.1 * give, 0.1 * Math.sin(t * 0.7)); eyesUp(P, 0.18, -0.15);
      K.R('l', V(-0.4, 0.94 + 0.04 * Math.sin(t * 5), 0.5 + 0.1 * give)); K.hold(hay, 'l', V(-0.1, 0.1, 1), V(0, 1, 0)); K.R('r', V(0.22, 1.06, 0.62));
      flock.forEach(({ S, x, z, i }) => { S.head.rotation.x = i < 2 ? -0.15 + 0.12 * Math.sin(t * 9 + i * 2) : 0.2 * Math.sin(t * 2 + i); S.head.rotation.y = (i === 0 ? 0.15 : -0.2) + 0.1 * Math.sin(t * 2.3 + i); S.g.position.z = z - (i < 2 ? 0.1 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 2.4)) : 0); if (i === 3) { const j = (t * 1.3) % 1.6; S.g.position.y = j < 0.5 ? 0.5 * Math.sin((j / 0.5) * Math.PI) : 0; S.g.position.x = x + 0.25 * Math.sin(t); } });
    } };
  },

  // three country people on their knees before him; holy water from the sprinkler over them, drop by drop
  bless(K) {
    const { M, P } = K, gold = mat('#e0b54a', { metalness: 0.6, roughness: 0.3 }); const folk = [['#7b5a3a', -0.12, 1.75], ['#5f7a4a', 0.55, 1.6], ['#8a4a3a', 1.1, 1.2]].map(([c, x, z], i) => { const m = K.man(c, x, z, Math.atan2(-x, -z)); m.hat.visible = false; K.put(new THREE.SphereGeometry(0.186, 12, 8, 0, Math.PI * 2, 0, 1.5), mat(['#4a2f1a', '#8a8378', '#2f2118'][i]), 0, 1.07, -0.012, m.body); m.root.position.y = -0.27; return m; });
    K.put(cylGeo(0.24, 0.18, 0.2, 14), mat('#b98a4a'), -0.1, 0.1, 1.12); K.put(new THREE.SphereGeometry(0.22, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1), mat('#e6cf8a'), -0.1, 0.2, 1.12); // the basket of seed
    const A = new THREE.Group(); K.put(cylGeo(0.015, 0.018, 0.34, 8).translate(0, 0.15, 0), M.wood, 0, 0, 0, A); K.put(new THREE.SphereGeometry(0.06, 12, 10), gold, 0, 0.36, 0, A); K.worked(A); const pail = new THREE.Group(); K.put(cylGeo(0.11, 0.08, 0.16, 12).translate(0, -0.2, 0), gold, 0, 0, 0, pail); K.put(new THREE.TorusGeometry(0.1, 0.008, 6, 14, Math.PI).translate(0, -0.12, 0), gold, 0, 0, 0, pail); K.worked(pail);
    const water = mat('#d6efff', { emissive: '#7fb8d8', emissiveIntensity: 0.6, roughness: 0.1 }), HEAD = V(0.05, 1.75, 0.8), drops = K.bits(26, new THREE.SphereGeometry(0.022, 6, 5), water, { from: (i) => HEAD.clone().add(V(0.3 * (K.rnd('wx', i) - 0.5), 0, 0)), v: (i) => V(2.0 * (K.rnd('wa', i) - 0.5), 0.6 + 0.9 * K.rnd('wb', i), 0.5 + 1.3 * K.rnd('wc', i)), g: 6, life: 0.75 });
    return { at: V(0, 1.3, 0.9), update({ t, u, period }) {
      const sw = u < 0.4 ? 1 - ramp(u, 0.22, 0.4) : ramp(u, 0.62, 0.95); K.body(0.1 * (1 - sw), 0.12 * Math.sin(t * 0.8)); eyesUp(P, 0.18);
      K.R('r', V(0.24, lerp(1.5, 1.95, sw), lerp(0.5, 0.26, sw))); K.hold(A, 'r', V(-0.1, lerp(0.05, 1, sw), lerp(1, 0.25, sw)), V(1, 0, 0)); K.R('l', V(-0.28, 1.12, 0.36)); K.hold(pail, 'l', UP, V(0, 0, 1)); drops((u - 0.36) * period, u > 0.36);
      folk.forEach((m, i) => { legPose(m, 0, 0.0, 1.5, 0.2); legPose(m, 1, 0.0, 1.5, 0.2); if (m.legs2) { m.body.position.y = 0.62; } m.body.rotation.x = 0.14 + 0.04 * Math.sin(t * 1.5 + i); nod(m, 0.35); for (const [k, s] of [['r', 1], ['l', -1]]) reach(m, k, V(s * 0.03, 1.32, 0.34)); });
    } };
  },

  // a wayside shrine: he lights the candles one after another, then joins his hands
  candles(K) {
    const { M, P } = K; K.put(boxGeo(1.1, 0.75, 0.45), M.stone, 0.05, 0.37, 1.02); K.put(boxGeo(1.24, 0.08, 0.56), M.stoneDark, 0.05, 0.79, 1.02); K.put(boxGeo(1.0, 1.1, 0.12), M.stone, 0.05, 1.35, 1.28); K.put(boxGeo(0.6, 0.72, 0.14), mat('#31538a'), 0.05, 1.32, 1.24); K.put(boxGeo(0.07, 0.5, 0.05), M.gold, 0.05, 1.34, 1.15); K.put(boxGeo(0.3, 0.07, 0.05), M.gold, 0.05, 1.43, 1.15);
    for (const s of [-1, 1]) { const r = K.put(boxGeo(0.72, 0.07, 0.62), M.roofTile || M.woodDark, 0.05 + s * 0.29, 2.06, 1.24); r.rotation.z = -s * 0.7; }
    const flames = [0, 1, 2, 3, 4].map((i) => { const x = -0.42 + i * 0.12 + (i > 2 ? 0.45 : 0), h = 0.16 + 0.05 * (i % 2); K.worked(K.put(cylGeo(0.026, 0.028, h, 8), M.clothIvory, x, 0.83 + h / 2, 0.88)); const f = K.worked(K.put(new THREE.ConeGeometry(0.03, 0.12, 8), mat('#ffd27a', { emissive: '#ffa53a', emissiveIntensity: 2.6 }), x, 0.83 + h + 0.06, 0.88)); return { f, x, y: 0.83 + h + 0.03 }; });
    const T = new THREE.Group(); K.put(cylGeo(0.01, 0.014, 0.3, 6).translate(0, 0.13, 0), M.clothIvory, 0, 0, 0, T); K.put(new THREE.ConeGeometry(0.022, 0.08, 8), mat('#ffd27a', { emissive: '#ffa53a', emissiveIntensity: 2.6 }), 0, 0.31, 0, T); K.worked(T);
    return { at: V(0, 0.95, 0.9), update({ t, s }) {
      const c = Math.min(5.4, (s + 0.35) / 0.62), i = Math.min(4, Math.floor(c)), u = c - Math.floor(c), n = Math.min(4, i + 1), pray = ramp(c, 5.0, 5.4), go = ramp(u, 0.55, 1), tx = lerp(flames[i].x, flames[n].x, go), ty = lerp(flames[i].y, flames[n].y, go) + 0.1 * Math.sin(Math.PI * go);
      flames.forEach(({ f }, j) => { f.visible = c > j + 0.35; f.scale.set(1, 0.85 + 0.2 * Math.sin(t * 17 + j * 2), 1); });
      K.body(0.16 * (1 - pray), 0.06 * Math.sin(t)); eyesUp(P, 0.18); const tip = V(tx, ty + 0.03, 0.86), dir = V(-0.25, -0.25, 1).normalize();
      K.R('r', tip.addScaledVector(dir, -0.3).lerp(V(0.03, 1.3, 0.34), pray)); K.hold(T, 'r', dir.clone().lerp(UP, pray), V(1, 0, 0)); K.R('l', V(-0.1, 1.14, 0.4).lerp(V(-0.03, 1.3, 0.34), pray));
    } };
  },

  // hand over hand on the rope over the hoist's pulleys: the crate goes up
  hoist(K) {
    const { M, P } = K, TOP = V(-0.02, 2.75, 0.62), FAR = V(-0.02, 2.75, 1.55); K.put(boxGeo(0.13, 2.9, 0.13), M.wood, 0.28, 1.45, 1.1); K.put(boxGeo(0.12, 0.12, 1.5), M.wood, 0.1, 2.88, 1.1); const br = K.put(boxGeo(0.09, 0.8, 0.09), M.wood, 0.28, 2.45, 1.36); br.rotation.x = 0.75;
    const pul = [TOP, FAR].map((p) => K.worked(K.put(cylGeo(0.1, 0.1, 0.07, 16).rotateZ(Math.PI / 2), M.woodDark, p.x, p.y, p.z))); const mt = mat('#dcc18c'), r1 = K.line(0.022, mt), r2 = K.line(0.022, mt), r3 = K.line(0.022, mt), r4 = K.line(0.022, mt);
    for (let i = 0; i < 4; i++) K.worked(K.put(new THREE.TorusGeometry(0.2 - 0.012 * i, 0.024, 6, 20).rotateX(Math.PI / 2), mt, -0.12, 0.03 + 0.045 * i, 0.3)); // the coil at his feet
    const C = K.worked(K.grp(-0.02, 0, 1.55)); K.put(boxGeo(0.56, 0.46, 0.56), M.wood, 0, 0.23, 0, C); for (const y of [0.05, 0.41]) K.put(boxGeo(0.6, 0.06, 0.6), M.woodDark, 0, y, 0, C); K.put(boxGeo(0.03, 0.42, 0.57), M.clothRed, -0.29, 0.23, 0, C);
    K.put(cylGeo(0.24, 0.26, 0.6, 12), M.wood, -0.35, 0.3, 2.3); K.put(boxGeo(0.5, 0.4, 0.5), M.wood, 0.3, 0.2, 2.35);
    return { at: V(-0.02, 1.35, 0.55), update({ t, s, period }) {
      const c = s / period, hand = (o) => { const u = (c + o) % 1; return u < 0.62 ? { y: lerp(1.86, 1.02, u / 0.62), on: true } : { y: lerp(1.02, 1.86, ease((u - 0.62) / 0.38)), on: false }; }, a = hand(0), b = hand(0.5), pullU = (c * 2) % 1;
      const y = Math.min(1.9, 0.12 + 0.3 * s + 0.02 * Math.sin(pullU * Math.PI)), low = V(-0.05, 0.9, 0.42);
      K.body(-0.16 + 0.2 * Math.abs(Math.sin(c * Math.PI * 2)), 0.08 * Math.sin(c * Math.PI * 2)); eyesUp(P, -0.25);
      const on = (h) => low.clone().lerp(TOP.clone().add(V(0, 0, -0.1)), (h.y - low.y) / (TOP.y - low.y)); K.R('r', on(a).add(V(0.03, 0, a.on ? 0 : -0.06))); K.R('l', on(b).add(V(-0.03, 0, b.on ? 0 : -0.06)));
      C.position.y = y; C.rotation.y = 0.12 * Math.sin(t * 1.7); r1.set(low, TOP.clone().add(V(0, 0, -0.1))); r2.set(TOP.clone().add(V(0, 0.1, 0)), FAR.clone().add(V(0, 0.1, 0))); r3.set(V(-0.02, y + 0.46, 1.65), FAR.clone().add(V(0, 0, 0.1))); r4.set(V(-0.12, 0.2, 0.32), low); for (const p of pul) p.rotation.x = s * 3;
    } };
  },

  // the two-handled knife pushed down the hide on the beam, the hair coming off in curls
  scrape(K) {
    const { M, P } = K, A = V(0, 1.06, 0.5), B = V(0, 0.28, 1.65), d = B.clone().sub(A), L = d.length(); d.normalize(); const n = V(0, d.z, -d.y).normalize();
    const beam = K.worked(K.grp()); beam.position.copy(A).add(B).multiplyScalar(0.5); beam.quaternion.setFromUnitVectors(UP, d); K.put(cylGeo(0.2, 0.2, L + 0.1, 16), M.wood, 0, 0, 0, beam); K.put(cylGeo(0.215, 0.225, L * 0.92, 18, 1, true, 0, Math.PI * 1.25).rotateY(Math.PI * 0.87), mat('#d8a878', { side: THREE.DoubleSide }), 0, 0, 0, beam); K.put(cylGeo(0.224, 0.236, L * 0.42, 18, 1, true, 0, Math.PI * 1.25).rotateY(Math.PI * 0.87).translate(0, L * 0.25, 0), mat('#7a4a28', { side: THREE.DoubleSide }), 0, 0, 0, beam);
    for (const x of [-0.18, 0.18]) K.put(boxGeo(0.07, 0.85, 0.07), M.woodDark, x, 0.42, 0.72); K.put(cylGeo(0.36, 0.32, 0.5, 16), M.wood, -0.1, 0.25, 2.3); K.put(cylGeo(0.33, 0.33, 0.02, 16), mat('#6a4a2a', { roughness: 0.3 }), -0.1, 0.49, 2.3); for (const h of [[0.55, 2.0]]) { K.put(boxGeo(0.05, 1.7, 0.05), M.wood, h[0], 0.85, h[1] - 0.45); K.put(boxGeo(0.05, 1.7, 0.05), M.wood, h[0], 0.85, h[1] + 0.45); K.put(boxGeo(0.05, 0.05, 1.0), M.wood, h[0], 1.68, h[1]); K.put(boxGeo(0.02, 1.15, 0.76), mat('#c98f58'), h[0], 1.05, h[1]); }
    const T = K.worked(K.grp()); K.put(boxGeo(0.5, 0.05, 0.012), mat('#dfe6ea', { metalness: 0.7, roughness: 0.25 }), 0, 0, 0, T); for (const s of [-1, 1]) K.put(cylGeo(0.022, 0.022, 0.13, 8).rotateZ(Math.PI / 2), M.wood, s * 0.31, 0, 0, T);
    const p = V(), curls = K.bits(14, new THREE.SphereGeometry(0.035, 6, 5).scale(1, 0.5, 1.4), mat('#7a4a28'), { from: (i) => p.clone().add(V(0.25 * (K.rnd('hx', i) - 0.5), 0.03, 0)), v: (i) => V(0.9 * (K.rnd('hv', i) - 0.7), 0.7 + 0.8 * K.rnd('hw', i), 0.8 * K.rnd('hq', i)), g: 5, life: 0.65 });
    return { at: V(0, 0.95, 0.75), update({ u }) {
      const go = u < 0.6 ? ease(u / 0.6) : 1 - ease((u - 0.6) / 0.4), off = 0.09 * bump(u, 0.6, 1, 0.12); p.copy(A).addScaledVector(d, 0.1 + 0.52 * go).addScaledVector(n, 0.235 + off);
      K.body(0.2 + 0.42 * go); eyesUp(P, 0.1); T.position.copy(p); T.rotation.set(0.6, 0, 0); K.R('r', p.clone().add(V(0.31, 0, 0))); K.R('l', p.clone().add(V(-0.31, 0, 0))); curls((u - 0.12) * 1.2, u > 0.12 && u < 0.85);
    } };
  },

  // the trap: cheese in a cage, the door on a cord; a rat goes in, the door falls, the cage goes up in the air
  trap(K) {
    const { M, P } = K, C = K.worked(K.grp(-0.05, 0, 0.95)), W = 0.46, H = 0.36, D = 0.62, bar = mat('#8b949a', { metalness: 0.5, roughness: 0.4 }); K.put(boxGeo(W, 0.04, D), M.wood, 0, 0.02, 0, C); K.put(boxGeo(W, 0.03, D), M.wood, 0, H, 0, C);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) K.put(cylGeo(0.009, 0.009, H, 6), bar, s * (W / 2 - 0.02), H / 2, -D / 2 + 0.03 + (i * (D - 0.06)) / 6, C); for (let i = 1; i < 5; i++) K.put(cylGeo(0.009, 0.009, H, 6), bar, -W / 2 + (i * W) / 5, H / 2, -D / 2 + 0.03, C); K.put(new THREE.TorusGeometry(0.09, 0.014, 6, 14, Math.PI), bar, 0, H + 0.01, 0, C);
    const door = K.grp(0, 0, D / 2, C); for (let i = 0; i < 6; i++) K.put(cylGeo(0.009, 0.009, H - 0.04, 6), bar, -W / 2 + 0.03 + i * 0.08, H / 2, 0, door); K.put(boxGeo(W, 0.03, 0.02), M.wood, 0, H - 0.03, 0, door);
    const cheese = K.put(cylGeo(0.09, 0.09, 0.08, 14, 1, false, 0, 1.2), mat('#f2c640'), 0, 0.08, -0.2, C); void cheese; const rats = [0, 1, 2].map((i) => { const r = rat({ coat: ['#7d6a58', '#5d5048', '#8a7a68'][i] }).g; r.scale.setScalar(1.75); K.props.add(r); return K.worked(r); });
    K.put(cylGeo(0.28, 0.3, 0.62, 12), M.wood, 0.55, 0.31, 1.75); K.put(new THREE.SphereGeometry(0.24, 12, 9).scale(1.1, 0.8, 1), mat('#8a6a42'), 0.5, 0.18, 0.5); K.put(new THREE.ConeGeometry(0.13, 0.26, 9), mat('#8a6a42'), 0.5, 0.45, 0.5); K.put(new THREE.ConeGeometry(0.1, 0.12, 9).rotateX(Math.PI), mat('#8a6a42'), 0.5, 0.58, 0.5); // a tied sack
    const cord = K.line(0.007, M.clothIvory);
    return { at: V(-0.05, 0.3, 1.0), update({ t, s }) {
      const c = s % 6.2, inn = ramp(c, 0.1, 1.25), shut = clamp01((c - 1.35) / 0.12), up = ramp(c, 1.95, 2.55) * (1 - ramp(c, 5.6, 6.1)), crouch = 1 - up;
      const j = up > 0.9 ? 0.05 * Math.abs(Math.sin(t * 9)) : 0; door.position.y = 0.3 * (1 - shut); C.position.set(lerp(-0.05, -0.02, up), lerp(0, 1.02, up) + j, lerp(0.95, 0.52, up)); C.rotation.z = 0.1 * Math.sin(t * 8) * up;
      const inside = V(0.02, 0.045, -0.02); rats[0].position.copy(inn < 1 ? V(lerp(-0.7, C.position.x, inn), 0.02 + 0.02 * Math.abs(Math.sin(t * 24)), lerp(2.7, C.position.z + 0.02, inn)) : C.position.clone().add(inside)); rats[0].rotation.y = inn < 1 ? Math.PI + 0.3 * (inn - 1) : Math.PI + (c > 1.5 ? 1.4 * Math.sin(t * 5) : 0);
      rats.slice(1).forEach((r, i) => { const a = clamp01((c - 1.5 - 0.2 * i) / 1.6); r.position.set(lerp(-0.5 + 0.75 * i, -1.3 + 2.4 * i, a), 0.02 + 0.02 * Math.abs(Math.sin(t * 22 + i)) * (a > 0 ? 1 : 0), lerp(1.75, 2.6, a)); r.rotation.y = a > 0 ? (i ? 0.9 : -0.7) : Math.PI + 0.3 * Math.sin(t * 3 + i); });
      K.body(0.3 * crouch - 0.04, 0.05 * Math.sin(t * 3)); if (P.legs2) P.body.position.y = 0.62 - 0.16 * crouch; eyesUp(P, 0.35 * crouch - 0.2 * up);
      if (up < 0.02) { K.R('r', V(0.12, 1.0, 0.5)); K.R('l', V(-0.2, 0.85, 0.42)); } else for (const [k, x] of [['r', 0.25], ['l', -0.25]]) K.R(k, V(x, 0.02, -0.02).add(C.position).lerp(V(x * 0.8, 0.95, 0.5), 1 - up));
      cord.set(V(0, 0.33 + door.position.y, D / 2).add(C.position), K.at('r')); if (up > 0.02 || shut > 0) cord.visible = shut < 1 && up < 0.02;
    } };
  },

  // the tower first in small: he measures the plan with the dividers, then sets the next piece on the model
  plan(K) {
    const { M, P } = K, y0 = 0.86; table(K, 1.5, 0.85, y0, 0.85); const sheet = K.worked(K.grp(-0.32, y0 + 0.06, 0.78)); sheet.rotation.z = 0.12; K.put(boxGeo(0.74, 0.012, 0.6), mat('#efe3c2'), 0, 0, 0, sheet); const ink = mat('#2f5f9a'); for (const [w, d, x, z] of [[0.44, 0.014, 0, -0.18], [0.44, 0.014, 0, 0.18], [0.014, 0.37, -0.22, 0], [0.014, 0.37, 0.22, 0], [0.014, 0.37, 0, 0], [0.44, 0.014, 0, 0.0]]) K.put(boxGeo(w, 0.006, d), ink, x, 0.01, z, sheet); K.put(new THREE.TorusGeometry(0.12, 0.007, 6, 24).rotateX(Math.PI / 2), ink, 0, 0.012, 0, sheet);
    const mx = 0.02, mz = 1.08, pale = mat('#e2c08a'), parts = []; const piece = (geo, m, y) => { const o = K.worked(K.put(geo, m, mx, y, mz)); parts.push({ o, y }); }; piece(boxGeo(0.32, 0.2, 0.32), M.stone, y0 + 0.1); piece(boxGeo(0.27, 0.18, 0.27), M.stone, y0 + 0.29); piece(boxGeo(0.24, 0.16, 0.24), pale, y0 + 0.46); piece(boxGeo(0.32, 0.06, 0.32), M.wood, y0 + 0.57); piece(new THREE.ConeGeometry(0.24, 0.26, 4).rotateY(Math.PI / 4), mat('#a84a32'), y0 + 0.73);
    const D = new THREE.Group(), legs = [-1, 1].map((s) => { const g = K.grp(0, 0, 0, D); K.put(cylGeo(0.012, 0.004, 0.3, 6).translate(0, 0.15, 0).rotateX(0), M.iron, 0, 0, 0, g); g.userData.s = s; return g; }); K.put(new THREE.SphereGeometry(0.025, 8, 6), M.gold, 0, 0, 0, D); K.worked(D);
    return { at: V(-0.1, y0, 0.8), update({ t, k, u }) {
      const n = 1 + (((k % 4) + 4) % 4), place = bump(u, 0.45, 0.95, 0.16), set = ramp(u, 0.62, 0.74), walk = Math.floor(u / 0.1) % 2 ? 0.1 : -0.1; K.body(0.26 - 0.1 * place); eyesUp(P, 0.26);
      parts.forEach(({ o, y }, i) => { o.visible = i < n || (i === n && u > 0.5); if (i === n) o.position.set(lerp(0.3, mx, set), lerp(y0 + 0.62, y, set) + 0.1 * (1 - set), lerp(0.55, mz, set)); else o.position.set(mx, y, mz); });
      const hx = n < 5 ? parts[Math.min(4, n)].o.position : V(mx, y0 + 0.7, mz); K.R('l', V(-0.34, y0 + 0.3, 0.52 + 0.05 * Math.sin(u * 20) * (1 - place))); K.hold(D, 'l', V(-0.05, -1, 0.2), V(1, 0, 0)); for (const g of legs) g.rotation.x = g.userData.s * (0.18 + walk * 0.5);
      K.R('r', V(0.18, y0 + 0.12, 0.5).lerp(hx.clone().add(V(0.12, 0.04, -0.12)), place));
    } };
  },

  // on the road beside the merchant's cart: horse, driver and cart go by, he walks ahead of the wheel, sword on the shoulder
  escort(K, { t0 = 0 } = {}) {
    const { M, P } = K, W = K.grp(0.95, 0, 0), H = horseModel(mat('#8d5c33'), { blaze: true, socks: true }); H.g.position.z = 1.35; W.add(H.g); K.worked(W);
    K.put(boxGeo(1.0, 0.09, 1.7), M.wood, 0, 0.72, -1.0, W); for (const s of [-1, 1]) { K.put(boxGeo(0.06, 0.34, 1.7), M.wood, s * 0.5, 0.92, -1.0, W); K.put(boxGeo(0.06, 0.06, 1.9), M.woodDark, s * 0.36, 0.82, 0.7, W); } const wheels = [-1, 1].map((s) => { const g = K.grp(s * 0.6, 0.5, -1.05, W); K.put(new THREE.TorusGeometry(0.46, 0.045, 8, 26).rotateY(Math.PI / 2), M.wood, 0, 0, 0, g); for (let i = 0; i < 4; i++) K.put(boxGeo(0.04, 0.9, 0.05).rotateX((i * Math.PI) / 4), M.wood, 0, 0, 0, g); return g; });
    for (const [x, y, z, c] of [[-0.22, 1.0, -1.45, '#b99a68'], [0.2, 1.0, -1.4, '#b99a68'], [0, 1.22, -1.42, '#a5342c']]) K.put(new THREE.SphereGeometry(0.26, 12, 9).scale(1, 0.95, 1), mat(c), x, y, z, W); K.put(cylGeo(0.2, 0.2, 0.55, 14), M.wood, 0.2, 1.04, -0.85, W); K.put(boxGeo(0.42, 0.34, 0.4), mat('#7a4a2a'), -0.22, 0.94, -0.85, W);
    const driver = rig(M, '#8a6a2f', { seated: true }); driver.root.position.set(0, 0.52, -0.42); W.add(driver.root); K.worked(driver.root); for (const s of [-1, 1]) { driver[s > 0 ? 'r' : 'l'].g.rotation.set(-1.15, 0, -s * 0.15); }
    const S = new THREE.Group(); K.put(cylGeo(0.022, 0.022, 0.2, 8), M.gear, 0, 0, 0, S); K.put(new THREE.SphereGeometry(0.035, 10, 8), M.gold, 0, -0.12, 0, S); K.put(boxGeo(0.26, 0.035, 0.04), M.gold, 0, 0.11, 0, S); K.put(boxGeo(0.09, 0.86, 0.018).translate(0, 0.55, 0), mat('#7d8a93', { metalness: 0.6, roughness: 0.35 }), 0, 0, 0, S); K.worked(S);
    return { at: V(0, 1.0, 0), focus: V(0.3, 1.1, 0.1), update({ t, s }) {
      const z = -1.5 + 0.78 * Math.min(6, s), ph = (z / strideLength(0.42)) * Math.PI * 2; W.position.z = z - 0.1; P.root.position.z = z; for (const w of wheels) w.rotation.x = z / 0.5;
      const g = (z / 1.1) * Math.PI * 2; H.legs.forEach((l, i) => { l.rotation.x = 0.36 * Math.sin(g + [0, Math.PI, Math.PI / 2, -Math.PI / 2][i]); }); H.neck.rotation.x = 0.05 * Math.sin(g * 2); H.g.position.y = 0.015 * Math.sin(g * 2); driver.body.rotation.x = 0.04 * Math.sin(g * 2);
      stride(P, ph, 0.42, { arms: false }); K.body(0.02, 0.1 * Math.sin(ph)); eyesUp(P, 0, -0.5 * Math.sin(s * 1.1)); K.R('l', V(-0.3, 1.16, z + 0.3)); K.hold(S, 'l', V(-0.04, 0.78, -0.6), V(1, 0, 0)); K.R('r', V(0.36, 0.98, z + 0.16 * Math.sin(ph)));
    } };
  },

  // at the door of the court: a paper to read, and the way shown inside; the next one waits, hat in hand
  usher(K) {
    const { M, P } = K, F = [['#7b5a3a', 0], ['#4f6f8a', 1]].map(([c, i]) => { const m = K.man(c, 0, 1.5 + i, Math.PI); return m; }), papers = F.map(() => { const g = new THREE.Group(); K.put(boxGeo(0.2, 0.27, 0.006).translate(0, 0.12, 0), mat('#f3ecd8'), 0, 0, 0, g); K.put(cylGeo(0.03, 0.03, 0.01, 10).rotateX(Math.PI / 2), M.clothRed, 0.05, 0.03, 0.006, g); K.worked(g); return g; });
    F.forEach((m, i) => { m.r.hand.add(papers[i]); papers[i].rotation.x = 1.4; }); const mace = new THREE.Group(); K.put(cylGeo(0.022, 0.022, 1.5, 8).translate(0, 0.1, 0), M.wood, 0, 0, 0, mace); K.put(new THREE.SphereGeometry(0.075, 12, 10), M.gold, 0, 0.88, 0, mace); for (let i = 0; i < 6; i++) K.put(boxGeo(0.02, 0.12, 0.07).translate(0, 0, 0.07).rotateY(i * 1.047), M.gold, 0, 0.88, 0, mace); K.worked(mace);
    return { at: V(0, 1.1, 0.8), focus: V(0, 1.1, 0.85), update({ t, s }) {
      const T = 4.4, c = s % T, stop = bump(c, 0.0, 1.5, 0.2), read = bump(c, 1.3, 2.5, 0.2), wave = bump(c, 2.5, 3.9, 0.25), go = ramp(c, 2.9, 4.2), next = ramp(c, 3.3, 4.4), k = Math.floor(s / T);
      F.forEach((m, i) => { const first = (i + k) % 2 === 0, x = first ? -0.95 * Math.sin(Math.min(1, go * 1.6) * Math.PI / 2) : 0, z = first ? 1.35 - 2.6 * Math.max(0, go * 1.3 - 0.3) : 2.35 - 1.0 * next; m.root.position.set(x, 0, z); m.root.rotation.y = Math.PI + (first ? -0.5 * bump(go, 0.02, 0.6, 0.2) + 0.0 : 0); const w = first ? (go > 0 && go < 1 ? 1 : 0) : next > 0 && next < 1 ? 1 : 0; stride(m, t * 9, w * 0.4, { arms: false }); m.body.rotation.x = first ? 0.1 * read : 0.02; reach(m, 'r', V(0.12, 1.12 + 0.12 * (first ? stop + read : 0), 0.34 + 0.14 * (first ? read : 0))); reach(m, 'l', V(-0.14, 1.08, 0.32)); m.root.visible = !(first && go >= 1); });
      K.body(0.12 * read, -0.1 * wave); eyesUp(P, 0.22 * read, -0.35 * wave); K.R('l', V(-0.42, 1.12, 0.16)); K.hold(mace, 'l', V(-0.03, 1, 0.02), V(0, 0, 1));
      K.R('r', V(0.22, 1.42, 0.52).lerp(V(0.2, 1.25, 0.5), read).lerp(V(-0.34, 1.35, 0.42), wave));
    } };
  },

  // the engine in small: the mallet knocks out the pin, the counterweight drops, the arm throws a turnip; he winds it back
  model(K) {
    const { M, P } = K, y0 = 0.62, pale = mat('#d9b070'); K.put(boxGeo(0.7, 0.07, 1.7), M.wood, 0, y0 - 0.035, 1.25); for (const x of [-0.27, 0.27]) for (const z of [0.5, 2.0]) K.put(boxGeo(0.08, y0 - 0.07, 0.08), M.woodDark, x, (y0 - 0.07) / 2, z);
    const Z = 1.3, Y = y0 + 0.72; for (const x of [-0.17, 0.17]) { K.put(boxGeo(0.05, 0.05, 1.2), pale, x, y0 + 0.03, Z); for (const s of [-1, 1]) { const b = K.put(boxGeo(0.05, 0.82, 0.05), pale, x, y0 + 0.37, Z + s * 0.17); b.rotation.x = -s * 0.45; } } K.put(cylGeo(0.025, 0.025, 0.44, 8).rotateZ(Math.PI / 2), M.iron, 0, Y, Z);
    const arm = K.worked(K.grp(0, Y, Z)); K.put(boxGeo(0.055, 0.055, 1.05).translate(0, 0, -0.3), pale, 0, 0, 0, arm); const box = K.worked(K.grp()); K.put(boxGeo(0.24, 0.24, 0.22).translate(0, -0.17, 0), M.stone, 0, 0, 0, box); K.put(boxGeo(0.26, 0.04, 0.24).translate(0, -0.04, 0), M.wood, 0, 0, 0, box);
    const rope = K.line(0.01, M.clothIvory), turnip = K.worked(K.put(new THREE.SphereGeometry(0.085, 12, 9), mat('#e6d3e6'))); K.put(new THREE.ConeGeometry(0.04, 0.12, 6), mat('#6f9a3c'), 0, 0.11, 0, turnip); const pin = K.worked(K.put(boxGeo(0.05, 0.16, 0.05), M.woodDark, 0.0, y0 + 0.08, 0.52));
    const H = hammer(K, (g, l) => { K.put(cylGeo(0.07, 0.07, 0.19, 12).rotateX(Math.PI / 2), M.wood, 0, l, 0, g); }), tipOf = (a, l) => V(0, Y - Math.sin(a) * l, Z - Math.cos(a) * l);
    return { at: V(0, y0 + 0.12, 0.6), update({ u, hit, period }) {
      const h = lift(u, hit, 0.06), q = (u - hit) * period, thr = q > 0 ? Math.min(1, q / 0.42) : 0, back = ramp(u, 0.66, 0.96), a = lerp(0.6, -2.05, thr ** 1.6 * (1 - back)); // the arm's angle under the level, on his side
      arm.rotation.x = -a; const end = tipOf(a, 0.82), cw = tipOf(a, -0.22); box.position.copy(cw); box.rotation.x = 0.25 * Math.sin(q * 9) * Math.exp(-Math.max(0, q) * 2) * (q > 0 ? 1 : 0);
      const s = q > 0.3 && u < 0.9 ? 1 : 0, g = q - 0.3; turnip.visible = !(s && g > 0.85) ; if (s) turnip.position.set(0.1 * g, 1.95 + 1.5 * g - 4.9 * g * g, Z + 0.1 + 2.6 * g); else turnip.position.copy(end).add(V(0, q > 0 ? 0.05 : -0.08, q > 0 ? -0.18 : 0.12)); if (back > 0 && back < 1) turnip.visible = false; rope.set(end, turnip.visible && !s ? turnip.position : end.clone().add(V(0, -0.2, 0))); pin.position.y = y0 + (q > 0 && back < 0.95 ? 0.045 : 0.09);
      K.body(0.22 * (1 - 0.5 * thr) , 0.0); eyesUp(P, 0.25 - 0.45 * thr * (1 - back)); const w = ramp(u, 0.6, 0.68) * (1 - ramp(u, 0.94, 1));
      K.R('r', V(0.12, y0 + 0.3 + 0.42 * h, 0.24 - 0.04 * h).lerp(V(0.2, 1.25, 0.2), 0.5 * thr * (1 - back))); K.hold(H, 'r', V(-0.3 * (1 - h), -0.02 + 1.2 * h, 1), V(0, -1, 1.2 * h)); K.R('l', V(-0.26, y0 + 0.03, 0.46).lerp(end, w * (end.z < 0.95 && end.z > 0.3 ? 1 : 0.4)));
    } };
  },

  // three recruits with staves, up and down on his command
  recruits(K) {
    const { M, P } = K, F = [0, 1, 2].map((i) => K.man(['#7a5a3a', '#6a6f3a', '#5a5f72'][i], 0.75 - 0.52 * i, 1.35 + 0.46 * i, Math.PI + 0.25 - 0.1 * i)), staves = F.map((m) => { const g = new THREE.Group(); K.put(cylGeo(0.022, 0.022, 1.7, 8).translate(0, 0.25, 0), M.wood, 0, 0, 0, g); K.worked(g); m.r.hand.add(g); return g; }); const mace = new THREE.Group(); K.put(cylGeo(0.022, 0.024, 0.6, 8).translate(0, 0.2, 0), M.wood, 0, 0, 0, mace); K.put(new THREE.SphereGeometry(0.075, 12, 10), M.iron, 0, 0.54, 0, mace); for (let i = 0; i < 6; i++) K.put(boxGeo(0.02, 0.12, 0.07).translate(0, 0, 0.07).rotateY(i * 1.047), M.iron, 0, 0.54, 0, mace); K.worked(mace);
    return { at: V(0, 1.2, 0.9), focus: V(0, 1.1, 0.95), update({ t, u }) {
      const cmd = bump(u, 0.05, 0.5, 0.12); K.body(0.06 * cmd, 0); eyesUp(P, -0.08 * cmd); K.R('r', V(0.32, lerp(1.35, 2.0, cmd), lerp(0.42, 0.2, cmd))); K.hold(mace, 'r', V(0, 1, lerp(0.7, 0.1, cmd)), V(1, 0, 0)); K.R('l', V(-0.33, 1.0, 0.1));
      F.forEach((m, i) => { const late = i === 2 ? 0.17 : 0.03 * i, up = bump(u, 0.12 + late, 0.62 + late, 0.1); m.body.rotation.x = i === 2 ? 0.08 * Math.sin(t * 9) * up : 0; reach(m, 'r', V(0.16, lerp(1.0, 1.75, up), 0.34)); reach(m, 'l', V(-0.16, lerp(1.0, 1.75, up), 0.34)); m.r.hand.updateWorldMatrix(true, false); const h = new THREE.Quaternion(), g = new THREE.Quaternion(); m.r.hand.getWorldQuaternion(h); m.root.getWorldQuaternion(g); staves[i].quaternion.copy(h.invert().multiply(g).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2 + (i === 2 ? 0.25 * up : 0)))); if (i === 2) nod(m, -0.3 * up); });
    } };
  },

  // the great bellows: the lever pulled down, the leather fills; let up, the wind goes and the fire leaps
  bellows(K) {
    const { M, P } = K, Z = 0.98, leather = mat('#8a5a34'), pale = mat('#c99a5e'); K.put(boxGeo(1.05, 0.72, 0.8), M.stone, 0.05, 0.36, 2.05); K.put(boxGeo(0.86, 0.06, 0.62), mat('#2b2422'), 0.05, 0.74, 2.05); K.put(boxGeo(1.05, 1.0, 0.14), M.stone, 0.05, 1.2, 2.45); const hood = K.put(cylGeo(0.3, 0.62, 0.6, 4).rotateY(Math.PI / 4), M.stoneDark, 0.05, 1.95, 2.15); void hood;
    const coals = Array.from({ length: 16 }, (_, i) => K.put(new THREE.DodecahedronGeometry(0.07, 0), mat('#ff7a2a', { emissive: '#ff4a10', emissiveIntensity: 1.6 }), -0.25 + 0.6 * K.rnd('ox', i), 0.78, 1.85 + 0.4 * K.rnd('oz', i))), flames = Array.from({ length: 7 }, (_, i) => K.put(new THREE.ConeGeometry(0.09, 0.42, 8).translate(0, 0.21, 0), mat(i % 2 ? '#ffb02e' : '#ff7a1f', { emissive: i % 2 ? '#ff9a1a' : '#ff5a10', emissiveIntensity: 1.8 }), -0.18 + 0.08 * i, 0.78, 1.92 + 0.12 * (i % 3))); void coals;
    const light = new THREE.PointLight('#ff9a4a', 6, 6, 1.6); light.position.set(-0.4, 1.2, 1.9); K.props.add(light);
    // the bellows side on: the lower board on a trestle, the upper one hinged at the nozzle's end
    const shape = (w, l) => { const s = new THREE.Shape(); s.moveTo(-0.05, l / 2); s.quadraticCurveTo(-w, l * 0.1, -w * 0.8, -l / 2); s.lineTo(w * 0.8, -l / 2); s.quadraticCurveTo(w, l * 0.1, 0.05, l / 2); return new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false }).rotateX(Math.PI / 2); };
    const low = K.worked(K.put(shape(0.3, 0.95), pale, 0, 0.66, Z)); low.rotation.y = 0; for (const x of [-0.18, 0.18]) for (const z of [Z - 0.3, Z + 0.25]) K.put(boxGeo(0.07, 0.62, 0.07), M.woodDark, x, 0.31, z); K.put(new THREE.ConeGeometry(0.06, 0.45, 10).rotateX(Math.PI / 2), M.iron, 0, 0.68, Z + 0.62);
    const hinge = K.worked(K.grp(0, 0.7, Z + 0.45)); K.put(shape(0.3, 0.95).translate(0, 0, -0.45), pale, 0, 0.0, 0, hinge); K.put(new THREE.TorusGeometry(0.035, 0.012, 6, 12), M.iron, 0, 0.05, -0.8, hinge);
    const folds = Array.from({ length: 5 }, (_, i) => { const g = K.worked(K.grp(0, 0.69, Z + 0.45)); K.put(boxGeo(0.5, 0.05, 0.8).translate(0, 0, -0.43), i % 2 ? leather : mat('#6e4526'), 0, 0, 0, g); return g; });
    K.put(boxGeo(0.1, 2.0, 0.1), M.wood, 0.36, 1.0, Z - 0.12); const lever = K.worked(K.grp(0.0, 1.82, Z - 0.12)); K.put(boxGeo(0.06, 0.07, 1.35).translate(0, 0, -0.06), M.wood, 0, 0, 0, lever); K.put(cylGeo(0.02, 0.02, 0.45, 8).rotateZ(Math.PI / 2), M.wood, 0.18, 0, 0, lever); const bar = K.put(cylGeo(0.024, 0.024, 0.46, 8).rotateZ(Math.PI / 2), M.wood, 0, -0.0, -0.7, lever); void bar; const chain = K.line(0.012, M.iron);
    return { at: V(0, 1.2, 0.8), update({ t, u }) {
      const pull = u < 0.5 ? ease(u / 0.5) : 1 - ease((u - 0.5) / 0.35), blow = u > 0.5 ? bump(u, 0.5, 0.95, 0.12) : 0, open = 0.1 + 0.42 * pull; hinge.rotation.x = open; folds.forEach((f, i) => { f.rotation.x = (open * (i + 0.7)) / 5.4; }); lever.rotation.x = -(0.32 - 0.66 * pull);
      const L = (y, z) => { lever.updateMatrixWorld(true); return K.props.worldToLocal(lever.localToWorld(V(0, y, z))); }, h = L(0.0, -0.7); K.body(-0.02 + 0.2 * pull); if (P.legs2) P.body.position.y = 0.62 - 0.05 * pull; eyesUp(P, 0.05); K.R('r', h.clone().add(V(0.15, 0, 0))); K.R('l', h.clone().add(V(-0.15, 0, 0))); hinge.updateMatrixWorld(true); chain.set(K.props.worldToLocal(hinge.localToWorld(V(0, 0.05, -0.8))), L(0, 0.0).add(V(0, 0, -0.18)));
      flames.forEach((f, i) => { f.scale.set(1 + 0.3 * blow, (0.45 + 1.0 * blow) * (0.85 + 0.25 * Math.sin(t * 15 + i * 2)), 1 + 0.3 * blow); }); light.intensity = 4 + 10 * blow;
    } };
  },

  // the plank on two trestles, his knee's height above the ground; the saw goes down through it stroke by stroke, dust falling
  saw(K) {
    const { M, P } = K, y0 = 0.78, pale = mat('#e0b878'); for (const z of [0.5, 1.45]) { K.put(boxGeo(0.62, 0.07, 0.09), M.wood, 0, y0 - 0.07, z); for (const s of [-1, 1]) for (const e of [-1, 1]) { const l = K.put(boxGeo(0.055, y0 - 0.06, 0.055), M.woodDark, s * 0.24, (y0 - 0.1) / 2, z + e * 0.1); l.rotation.x = -e * 0.16; } }
    K.worked(K.put(boxGeo(0.34, 0.06, 1.28), pale, 0, y0, 1.05)); const off = K.worked(K.grp(0, y0, 0.4)); K.put(boxGeo(0.34, 0.06, 0.28).translate(0, 0, -0.145), pale, 0, 0, 0.0, off); for (let i = 0; i < 3; i++) K.put(boxGeo(0.3, 0.05, 1.3), pale, 0.62, 0.05 + i * 0.06, 1.1 + 0.05 * i); K.put(boxGeo(0.3, 0.06, 0.28).rotateY(0.6), pale, -0.55, 0.03, 0.75);
    const S = new THREE.Group(), sh = new THREE.Shape([[0.04, 0], [0.13, 0.0], [0.07, 0.86], [-0.03, 0.86], [-0.1, 0.0]].map(([x, y]) => new THREE.Vector2(x, y))); K.put(new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.004, 0.06, 0), mat('#b9c4ca', { metalness: 0.5, roughness: 0.35, emissive: '#39424a', emissiveIntensity: 0.5 }), 0, 0, 0, S); K.put(boxGeo(0.04, 0.14, 0.22), M.wood, 0, 0.02, 0, S); K.worked(S); K.worked(K.put(cylGeo(0.1, 0.03, 0.05, 10), mat('#ead09a'), 0, 0.025, 0.42));
    const dust = K.bits(12, new THREE.SphereGeometry(0.014, 5, 4), mat('#f0d9a4'), { from: (i) => V(0.06 * (K.rnd('dx', i) - 0.5), y0 - 0.05, 0.41), v: (i) => V(0.4 * (K.rnd('dv', i) - 0.5), 0.1, 0.3 * (K.rnd('dw', i) - 0.5)), g: 5, life: 0.5 });
    return { at: V(0, y0, 0.45), yaw: -0.95, update({ t, u }) {
      const p = Math.sin(u * Math.PI * 2), dir = V(-0.62, -0.7, 0.05).normalize(), cut = V(0.0, y0 + 0.02, 0.41); P.root.position.set(0.42, 0, 0.1); P.root.rotation.y += -0.62; K.body(0.34 + 0.05 * p); eyesUp(P, 0.18);
      K.R('r', cut.clone().addScaledVector(dir, -(0.46 + 0.17 * p))); K.hold(S, 'r', dir, V(-0.7, 0.62, 0)); K.R('l', V(0.06, y0 + 0.06, 0.62)); dust((u * 0.7) % 0.5);
    } };
  },
};

/** Builds an act: { at (where the work is, scene frame), focus?, tool: null, update(ctx) }. `base(kind)`: a scene's old props. */
export function buildAct(name, { M, P, props, base, yaw = 0, t0 = 0, opts = {} }) {
  const K = kit({ M, P, props }); K.base = base;
  const A = ACTS[name](K, { t0, ...opts });
  props.rotation.y = yaw; // (in a shop front: the whole act turned side on to the street)
  const turn = (v) => v.clone().applyAxisAngle(UP, yaw);
  return { at: turn(A.at), focus: A.focus && turn(A.focus), update(ctx) { P.root.position.set(0, 0, 0); P.root.rotation.y = yaw; A.update(ctx); if (yaw) P.root.position.applyAxisAngle(UP, yaw); } };
}
