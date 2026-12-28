// More work scenes told by hand (acts.js holds the first ones, the frame and the helpers): 2026-12-27, the scenes the critic
// scored lowest. Each is one small story of 3 seconds that needs no word to be understood.
import * as THREE from 'three';
import { boxGeo, cylGeo } from './kit.js';
import { rig, nod, stride, lute } from './work.js';
import { reach } from './stories/masterpiece.js';
import { horseModel } from './horse.js';
import { goat, hound } from './beasts.js';
import { JOBS } from '../../sim/tiers.js';
import { V, lerp, clamp01, ease, ramp, bump, mat, table, eyesUp } from './acts.js';

const JESTER = JOBS.jester.color, UP = new THREE.Vector3(0, 1, 0);
const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
/** A point of the props' frame in the frame of a person `m` who stands at (x, z) turned by yaw. */
const toMan = (m, v) => v.clone().sub(m.root.position).applyAxisAngle(V(0, 1, 0), -m.root.rotation.y);

export const ACTS2 = {
  // a jester lifts a skep for the honey, the bees throw it over his own head, and he runs round the bench blind, the bees after him;
  // the beekeeper points and holds his sides (2026-12-27: the jester was hidden behind the keeper, the bees were dots)
  chart(K) {
    // the way drawn on the chart as the pen goes, over the river and round the hills to a red cross; then he looks at it, very pleased (2026-12-28, the critic: the quill wrote in the air)
    const { M, P } = K, y0 = 0.84, ys = y0 + 0.05, skin = mat('#e6d3a0', { roughness: 0.95 }), ink = mat('#4a3524'), red = mat('#c22f22', { emissive: '#5a0f08', emissiveIntensity: 0.4 }); K.put(boxGeo(1.4, 0.07, 0.86), M.wood, 0, y0 - 0.035, 0.84); for (const x of [-0.6, 0.6]) for (const z of [0.52, 1.16]) K.put(boxGeo(0.08, y0 - 0.07, 0.08), M.woodDark, x, (y0 - 0.07) / 2, z);
    K.put(boxGeo(1.16, 0.014, 0.7), skin, 0, y0 + 0.012, 0.84); for (const x of [-0.58, 0.58]) K.put(cylGeo(0.032, 0.032, 0.74, 12).rotateX(Math.PI / 2), skin, x, y0 + 0.032, 0.84); K.put(boxGeo(0.3, 0.004, 0.68), mat('#6fa3c0', { roughness: 0.9 }), 0.4, y0 + 0.021, 0.84);
    const seg = (pts, m, w) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; K.put(boxGeo(Math.hypot(b[0] - a[0], b[1] - a[1]) + w * 0.7, 0.005, w).rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])), m, (a[0] + b[0]) / 2, y0 + 0.024, (a[1] + b[1]) / 2); } };
    seg([[0.25, 0.5], [0.2, 0.62], [0.28, 0.74], [0.22, 0.86], [0.3, 0.98], [0.24, 1.18]], ink, 0.02); seg([[-0.5, 1.12], [-0.3, 1.04], [-0.12, 1.08], [0.08, 0.98], [0.28, 0.98]], mat('#3f7fae'), 0.022); for (const [x, z, h] of [[-0.18, 0.72, 0.09], [-0.09, 0.67, 0.12], [0.0, 0.73, 0.08]]) K.put(new THREE.ConeGeometry(0.05, h, 5), M.stone, x, y0 + 0.02 + h / 2, z); for (const x of [-0.3, -0.24]) K.put(boxGeo(0.05, 0.05, 0.05), mat('#a84a32'), x - 0.14, y0 + 0.045, 0.62 + 0.3 * (x + 0.3));
    const way = new THREE.CatmullRomCurve3([[-0.4, 0.7], [-0.3, 0.86], [-0.14, 0.92], [0.04, 0.86], [0.12, 0.7], [0.06, 0.58]].map(([x, z]) => V(x, y0 + 0.026, z))), N = 22, dots = Array.from({ length: N }, (_, i) => { const a = way.getPointAt(i / N), b = way.getPointAt((i + 0.62) / N), m = K.worked(K.put(boxGeo(a.distanceTo(b), 0.008, 0.024), red)); m.position.copy(a).add(b).multiplyScalar(0.5); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); return m; }), end = way.getPointAt(1), cross = [-1, 1].map((s) => { const m = K.worked(K.put(boxGeo(0.12, 0.009, 0.028), red)); m.position.copy(end); m.rotation.y = s * 0.785; return m; });
    K.put(cylGeo(0.045, 0.055, 0.08, 12), M.iron, 0.46, y0 + 0.06, 1.1); const Q = new THREE.Group(), LEN = 0.17; K.put(cylGeo(0.007, 0.002, LEN, 6).translate(0, LEN / 2, 0), mat('#f3ead2'), 0, 0, 0, Q); K.put(new THREE.SphereGeometry(0.5, 12, 8).scale(0.09, 0.34, 0.02).translate(0, -0.17, 0), mat('#fbf6e6', { side: THREE.DoubleSide }), 0, 0, 0, Q); K.worked(Q);
    return { at: V(0, ys, 0.8), update({ t, u }) {
      const go = ramp(u, 0.04, 0.46), g = clamp01((u - 0.04) / 0.42), x1 = ramp(u, 0.47, 0.5), x2 = ramp(u, 0.51, 0.54), glad = ramp(u, 0.57, 0.64) * (1 - ramp(u, 0.92, 1)); void go; dots.forEach((m, i) => { m.visible = g * N > i + 0.5; }); cross[0].visible = u > 0.49; cross[1].visible = u > 0.53;
      const tip = way.getPointAt(g); tip.y += 0.004 + 0.012 * Math.abs(Math.sin(g * N * Math.PI)); tip.x += 0.05 * (bump(u, 0.46, 0.51, 0.02) - bump(u, 0.51, 0.55, 0.02)); void x1; void x2; const dir = V(0.28, -1, 0.34).normalize(), h = tip.clone().addScaledVector(dir, -LEN).lerp(V(0.42, 1.62 + 0.05 * Math.sin(t * 11), 0.3), glad);
      K.body(0.3 - 0.34 * glad, 0.05); eyesUp(P, 0.3 * (1 - glad)); K.R('r', h); K.hold(Q, 'r', V(0.28, lerp(-1, 1, glad), 0.34), V(1, 0, 0)); K.R('l', V(-0.46, y0 + 0.07, 0.56).lerp(V(-0.34, 1.05, 0.12), glad));
    } };
  },

  swarm(K) {
    const { M, P } = K, cane = [mat('#d9ab52'), mat('#c4933d')], amber = mat('#e8a51c'), black = mat('#2a2018'), wing = mat('#f4f6fa', { transparent: true, opacity: 0.7 }), BZ = 1.35, KZ = -0.55;
    K.put(boxGeo(0.62, 0.1, 1.6), M.wood, 0.15, 0.42, BZ); for (const x of [-0.08, 0.38]) for (const z of [-0.68, 0.68]) K.put(boxGeo(0.08, 0.38, 0.08), M.woodDark, x, 0.19, BZ + z);
    const skep = (z) => { const g = K.grp(0.15, 0.47, z); for (let i = 0; i < 8; i++) { const a = i / 7.4; K.put(new THREE.TorusGeometry(Math.max(0.03, 0.255 * Math.sqrt(1 - a ** 2.4)), 0.042, 7, 22).rotateX(Math.PI / 2), cane[i % 2], 0, 0.04 + i * 0.062, 0, g); } K.put(ball(0.235, 18, 12).scale(1, 1.75, 1), cane[1], 0, 0.05, 0, g).geometry = new THREE.SphereGeometry(0.245, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.75, 1); K.put(cylGeo(0.055, 0.055, 0.03, 12).rotateX(Math.PI / 2), black, 0, 0.1, -0.27, g); return g; };
    skep(BZ - 0.55); skep(BZ + 0.55); const S = K.worked(skep(BZ));
    const J = K.man(JESTER, 1.15, BZ, -Math.PI / 2), plum = mat('#7a3aa8'), hue = new THREE.Color(JESTER).getHex(); J.root.traverse((m) => { if (m.material?.color?.getHex() === hue) m.material = plum; }); K.worked(J.root); // (the beekeeper wears yellow too)
    const bees = Array.from({ length: 36 }, (_, i) => { const g = K.grp(); K.put(ball(0.042, 8, 6).scale(1, 0.95, 1.45), amber, 0, 0, 0, g); K.put(new THREE.TorusGeometry(0.038, 0.012, 5, 10), black, 0, 0, 0.005, g); K.put(ball(0.024, 6, 5), black, 0, 0, 0.06, g); for (const s of [-1, 1]) K.put(ball(0.035, 6, 5).scale(1.3, 0.15, 0.7), wing, s * 0.045, 0.045, 0, g); g.traverse((m) => { m.castShadow = false; }); return K.worked(g); });
    const LIFT = 0.55, POP = 0.72, ON = 1.0, way = (s) => { const q = Math.max(0, s - ON) * 1.7; return V(0.15 + 1.0 * Math.cos(q), 0, BZ - 0.95 * Math.sin(q)); }, crown = V(), c = V();
    return { at: V(0, 1.0, 1.0), focus: V(0, 1.1, 1.15), update({ t, s: s0 }) {
      const s = s0 % 3.8, at = way(s), run = s > ON, next = way(s + 0.05), jump = bump(s, POP, ON + 0.05, 0.12);
      J.root.position.copy(at); J.root.position.y = 0.22 * jump; J.root.rotation.y = run ? Math.atan2(next.x - at.x, next.z - at.z) : -Math.PI / 2; J.body.rotation.set(run ? 0.16 : 0.34 * (1 - jump), 0, run ? 0.1 * Math.sin(t * 9) : 0); stride(J, run ? s * 15 : 0, run ? 0.75 : 0, { arms: false });
      const lift = ramp(s, 0.08, LIFT) * (1 - ramp(s, POP, POP + 0.05)), sk = V(0.15, 0.47, BZ).lerp(V(0.3, 0.98, BZ), lift); J.body.updateWorldMatrix(true, false); crown.copy(K.props.worldToLocal(J.body.localToWorld(V(0, 0.8, 0))));
      if (s < POP) { S.position.copy(sk); S.rotation.set(0, 0, 0.6 * lift); } else if (s < ON) { const f = (s - POP) / (ON - POP); S.position.copy(V(0.3, 0.98, BZ)).lerp(crown, f); S.position.y += 2.2 * f * (1 - f); S.rotation.set(0, 0, 0.6 - 0.6 * f); } else { S.position.copy(crown); S.rotation.set(0.1, 0, 0.12 * Math.sin(t * 17)); }
      S.scale.setScalar(1.12); J.hat.visible = s < ON - 0.05; nod(J, run ? 0 : 0.2 * (1 - jump));
      const fl = Math.sin(t * 21); if (s < POP) { reach(J, 'r', toMan(J, V(sk.x + 0.12, sk.y + 0.12, sk.z - 0.28))); reach(J, 'l', toMan(J, V(sk.x + 0.12, sk.y + 0.12, sk.z + 0.28))); } else { reach(J, 'r', V(0.56, 1.5 + 0.28 * fl, 0.34)); reach(J, 'l', V(-0.56, 1.5 - 0.28 * fl, 0.34)); }
      // out of the skep in a stream, then a ring of them round his head and a tail behind
      bees.forEach((g, i) => { const age = s - LIFT + 0.05 - i * 0.012, tail = i % 3 === 0 ? 0.16 + 0.01 * i : 0.04, h = way(Math.max(ON, s) - tail), k = ease(clamp01(age / 0.35)), r = 0.42 + 0.26 * K.rnd('b', i), a = t * (4.5 + (i % 5)) * (i % 2 ? 1 : -1) + i * 2.4, y = 0.32 * Math.sin(t * 3 + i * 1.9);
        g.visible = age > 0 || i % 6 === 0; if (age <= 0) { g.position.set(0.15 + 0.4 * Math.cos(a), 0.8 + 0.12 * y, BZ + 0.6 * Math.sin(a)); } else g.position.copy(c.set(0.2, 0.75, BZ)).lerp(V(h.x + r * Math.cos(a), 1.72 + y, h.z + r * Math.sin(a)), k); g.rotation.y = -a + (i % 2 ? Math.PI : 0); });
      // the keeper: startled, then he points after him and shakes with laughter
      const lol = ramp(s, ON + 0.05, ON + 0.35), yaw = run ? Math.atan2(at.x, at.z - KZ) : 0, d = V(Math.sin(yaw), 0, Math.cos(yaw)); P.root.position.z = KZ; P.root.rotation.y = 0.75 * yaw; K.body(-0.04 + (0.16 + 0.12 * Math.abs(Math.sin(t * 12))) * lol, 0); eyesUp(P, -0.12 * lol); reach(P, 'r', V(0.26, 1.02, 0.34).lerp(V(0.2, 1.5, 0.66), lol)); reach(P, 'l', V(-0.26, 1.02, 0.34).lerp(V(-0.08, 1.0, 0.36), lol)); void d;
    } };
  },
  // the physician picks herbs, and behind his back a goat eats them out of the basket as fast as he fills it
  goatherbs(K) {
    const { M, P } = K, green = [mat('#5f9a3c'), mat('#78ad4a')], lilac = mat('#a58ae0'), white = mat('#f3efe2'), H = 0.44;
    K.put(boxGeo(1.25, 0.3, 1.15), mat('#5a4030'), 0, 0.17, 1.15); for (const x of [-0.65, 0.65]) K.put(boxGeo(0.07, 0.36, 1.25), M.wood, x, 0.18, 1.15); for (const z of [0.54, 1.76]) K.put(boxGeo(1.36, 0.36, 0.07), M.wood, 0, 0.18, z);
    const plant = (i) => { const g = new THREE.Group(); for (let j = 0; j < 7; j++) { const a = j * 0.9; K.put(ball(0.075, 8, 6).scale(0.55, 1.3, 0.3), green[j % 2], 0.055 * Math.cos(a), 0.1, 0.055 * Math.sin(a), g).rotation.set(0.5 * Math.sin(a), -a, -0.5 * Math.cos(a)); } for (let j = 0; j < 3; j++) { const x = 0.05 * (j - 1); K.put(cylGeo(0.007, 0.007, 0.2, 5), green[0], x, 0.2, 0.02 * j, g); K.put(ball(0.035, 8, 6), i % 2 ? lilac : white, x, 0.31, 0.02 * j, g); } return g; };
    const row = [[-0.35, 0.8], [0.0, 0.8], [0.35, 0.8], [-0.35, 1.15], [0, 1.15], [0.35, 1.15], [-0.35, 1.5], [0, 1.5], [0.35, 1.5]].map(([x, z], i) => { const g = plant(i); g.position.set(x, 0.3, z); K.props.add(g); return K.worked(g); });
    // the basket on a stool behind him, the goat at the basket
    K.put(cylGeo(0.24, 0.24, 0.05, 16), M.wood, -0.12, H, -0.64); for (const a of [0.5, 2.6, 4.7]) K.put(cylGeo(0.022, 0.026, H, 6), M.woodDark, -0.12 + 0.17 * Math.cos(a), H / 2, -0.64 + 0.17 * Math.sin(a));
    const B = K.worked(K.grp(-0.12, H + 0.03, -0.64)); K.put(cylGeo(0.23, 0.17, 0.22, 16), mat('#c99a5e'), 0, 0.11, 0, B); K.put(new THREE.TorusGeometry(0.23, 0.022, 7, 22).rotateX(Math.PI / 2), mat('#a87542'), 0, 0.22, 0, B);
    const heap = [0, 1, 2, 3].map((i) => { const g = plant(i); g.position.set(0.1 * Math.cos(i * 1.6), 0.16, 0.1 * Math.sin(i * 1.6)); g.rotation.set(0.5 * Math.sin(i * 1.6), i, -0.5 * Math.cos(i * 1.6)); B.add(g); return g; });
    const G = goat(); G.g.scale.setScalar(1.12); G.g.position.set(-0.12, 0, -1.58); K.props.add(G.g); K.worked(G.g);
    for (const [x, z, c, h] of [[-0.78, 0.62, '#c0392b', 0.2], [-0.8, 0.82, '#2f7fb8', 0.16], [-0.76, 1.02, '#e0b030', 0.22]]) { K.put(cylGeo(0.055, 0.06, h, 12), mat(c, { roughness: 0.25 }), x, h / 2, z); K.put(cylGeo(0.022, 0.03, 0.08, 8), mat(c, { roughness: 0.25 }), x, h + 0.04, z); K.put(cylGeo(0.026, 0.026, 0.035, 8), M.woodDark, x, h + 0.09, z); } // (the physician's bottles)
    const mine = K.worked(plant(1)), his = K.worked(plant(0)); K.props.add(mine, his); his.scale.setScalar(0.9);
    return { at: V(0, 0.5, 0.9), focus: V(-0.05, 0.9, -0.3), update({ t, u, k }) {
      const n = ((Math.floor(k) % 3) + 3) % 3, down = 1 - ramp(u, 0.22, 0.46) * (1 - ramp(u, 0.74, 1)), back = ramp(u, 0.26, 0.5) * (1 - ramp(u, 0.74, 0.96)), at = row[n].position, pluck = V(at.x, 0.52, at.z);
      K.body(0.1 + 0.32 * down, 0.34 * back); if (P.legs2) P.body.position.y = 0.62 - 0.08 * down; eyesUp(P, 0.3 * down - 0.05, 0);
      K.R('r', V(0.2, 0.72, 0.62)); const drop = V(-0.36, 0.98, -0.4), hand = pluck.clone().add(V(-0.05, 0.14, -0.1)).lerp(drop, back); hand.y += 0.25 * Math.sin(Math.PI * back); const shock = ramp(Math.floor(k) + u, 1.04, 1.14); K.R('l', hand); if (shock > 0) { const w = 0.06 * Math.sin(t * 24); K.body(-0.08 * shock, 2.3 * shock); eyesUp(P, 0.2 * shock); K.R('l', hand.clone().lerp(V(0.42, 1.95 + w, -0.2), shock).add(V(0.4 * Math.sin(Math.PI * shock), 0, 0))); K.R('r', V(0.2, 0.72, 0.62).lerp(V(-0.42, 1.95 - w, -0.2), shock).add(V(-0.4 * Math.sin(Math.PI * shock), 0, 0))); }
      const held = u > 0.12 && u < 0.52, h = K.at('l'); mine.visible = held && shock <= 0; mine.position.copy(h).add(V(0, -0.1, 0.02)); row.forEach((g, i) => { g.visible = !(i === n && u > 0.12) && i >= n; });
      // the goat: into the basket, up again with a plant between its teeth, chewing
      const dip = bump(u, 0.56, 0.84, 0.1), chew = 1 - dip; G.head.rotation.x = 0.9 * dip - 0.3 * chew + 0.06 * Math.sin(t * 17) * chew; G.head.rotation.y = 0.1 * Math.sin(t * 6) * chew; G.g.position.y = 0; G.g.rotation.x = 0.06 * dip; heap.forEach((g, i) => { g.visible = i < 4 - n; g.rotation.y = i + 0.4 * dip * Math.sin(t * 22 + i); });
      G.g.updateMatrixWorld(true); const m = K.props.worldToLocal(G.head.localToWorld(V(0, -0.1, 0.2))), bite = u < 0.62 ? 1 - 0.75 * clamp01(u / 0.6) : 1; his.visible = u > 0.74 || (n > 0 && u < 0.56); his.position.copy(m); his.rotation.set(1.3, 0.3, 0.9); his.scale.setScalar(1.5 * (u > 0.74 ? 1 : bite));
    } };
  },

  // the tax: the purse is turned upside down and shaken, and a moth flies out of it
  moth(K) {
    const { M, P } = K, m = K.man('#9a7a3c', 0.05, 1.42, Math.PI), hide = mat('#c98f52'), paper = mat('#f3ecd8');
    const book = K.worked(new THREE.Group()); for (const s of [-1, 1]) K.put(boxGeo(0.2, 0.02, 0.28), paper, s * 0.1, 0.02, 0, book); K.put(boxGeo(0.44, 0.02, 0.31), mat('#7a2f28'), 0, 0, 0, book); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.put(boxGeo(0.14, 0.004, 0.012), mat('#4a3a2c'), s * 0.1, 0.033, -0.1 + i * 0.045, book);
    // the empty strongbox between them, its lid open
    const wood = mat('#8a5a34'); K.put(boxGeo(0.62, 0.36, 0.42), wood, 0.0, 0.18, 0.74); K.put(boxGeo(0.52, 0.02, 0.32), mat('#2b1f18'), 0, 0.365, 0.74); K.put(boxGeo(0.62, 0.42, 0.06), wood, 0.0, 0.54, 0.98).rotation.x = 0.25; for (const x of [-0.2, 0.2]) K.put(boxGeo(0.05, 0.38, 0.44), M.iron, x, 0.18, 0.74); for (let i = 0; i < 3; i++) K.put(cylGeo(0.045, 0.045, 0.014, 14), M.gold, -0.1 + 0.1 * i, 0.385, 0.72 + 0.05 * (i % 2)); // (three coins at the bottom)
    // the purse, its mouth at the origin, the belly along +y
    const S = K.worked(K.grp()); K.put(new THREE.LatheGeometry([[0.18, -0.09], [0.13, -0.03], [0.07, 0.05], [0.09, 0.1], [0.155, 0.2], [0.18, 0.31], [0.15, 0.4], [0.07, 0.45], [0.001, 0.46]].map(([r, y]) => new THREE.Vector2(r, y)), 11), mat('#a06a38', { side: THREE.DoubleSide, flatShading: true }), 0, 0, 0, S); K.put(new THREE.TorusGeometry(0.058, 0.018, 6, 16).rotateX(Math.PI / 2), M.clothRed, 0, 0.05, 0, S); K.put(cylGeo(0.135, 0.135, 0.008, 11), mat('#1d130d', { roughness: 1 }), 0, -0.035, 0, S); for (const x of [-1, 1]) K.put(cylGeo(0.009, 0.009, 0.2, 5).rotateZ(x * 0.5).translate(x * 0.08, -0.04, 0.05), M.clothRed, 0, 0, 0, S); void hide;
    const F = K.worked(K.grp()), wing = mat('#a8845a', { side: THREE.DoubleSide, emissive: '#5a4024', emissiveIntensity: 0.5 }), hind = mat('#d8bd8e', { side: THREE.DoubleSide, emissive: '#6a5434', emissiveIntensity: 0.5 }), spot = mat('#3f2a1a', { side: THREE.DoubleSide }), flat = (pts) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2), wings = [-1, 1].map((s) => { const g = K.grp(0, 0, 0, F); K.put(flat([[0, 0.07], [s * 0.25, 0.19], [s * 0.27, 0.12], [s * 0.19, -0.03], [0, -0.03]]), wing, 0, 0, 0, g); K.put(flat([[0, 0], [s * 0.17, -0.03], [s * 0.15, -0.16], [s * 0.07, -0.19], [0, -0.06]]), hind, 0, -0.003, 0, g); for (const y of [0.004, -0.007]) { K.put(new THREE.CircleGeometry(0.022, 10).rotateX(-Math.PI / 2), spot, s * 0.17, y, -0.08, g); K.put(flat([[s * 0.215, 0.165], [s * 0.232, 0.178], [s * 0.21, 0.005], [s * 0.19, -0.015]]), spot, 0, y, 0, g); } g.userData.s = s; return g; }); K.put(ball(0.034, 10, 8).scale(1, 1, 3.4), mat('#5f432a'), 0, 0, 0.02, F); K.put(ball(0.034, 8, 6), spot, 0, 0, -0.11, F); for (const x of [-1, 1]) K.put(cylGeo(0.005, 0.005, 0.13, 4).rotateX(-Math.PI / 2 + 0.2).rotateY(-x * 0.5), spot, x * 0.035, 0.01, -0.17, F);
    return { at: V(0, 0.5, 0.74), focus: V(0.02, 1.12, 0.7), update({ t, s }) {
      const c = s % 4.6, turn = ramp(c, 0.35, 0.75) * (1 - ramp(c, 4.1, 4.5)), shake = turn * (c < 2.0 ? 1 : 0), a = clamp01((c - 1.0) / 2.6), out = c > 1.0 && c < 4.4;
      const h = V(-0.02, 1.42 + 0.05 * shake * Math.sin(t * 24), 0.86); reach(m, 'r', toMan(m, h.clone().add(V(0.04, 0.12, 0.12)))); reach(m, 'l', V(0.34, 1.2, 0.22).lerp(V(0.52, 1.35, 0.3), ramp(c, 1.9, 2.2)).multiply(V(-1, 1, 1))); // (then the other palm up: that is all)
      S.position.copy(h); S.rotation.set(0, 0, Math.PI * (1 - turn) - 0.5 * turn); /* (its mouth toward us) */ S.position.y += 0.26 * (1 - turn);
      const w = c * 5.2, M0 = V(-0.02, 1.36, 0.86), E = V(-0.16 + 0.16 * Math.sin(w), 1.78 + 0.62 * Math.sqrt(a) + 0.07 * Math.sin(w * 1.7), 0.66 - 0.34 * Math.sin(w * 0.55) * a); F.visible = out; F.position.copy(M0).lerp(E, ramp(c, 1.0, 1.5)); F.scale.setScalar(lerp(0.35, 0.95, ramp(c, 1.0, 1.35))); F.rotation.set(-0.35, 0.5 * Math.sin(w * 0.7), 1.0 + 0.2 * Math.sin(w)); /* (its wings toward the camera) */ wings.forEach((g) => { g.rotation.z = g.userData.s * (0.15 + 0.6 * Math.sin(t * 34)); });
      const f = out ? F.position : h; K.body(0.1 * (1 - a), 0); eyesUp(P, clamp01((1.62 - f.y) * 0.9 + 0.1) - 0.45 * clamp01((f.y - 1.62) * 1.6), 0); nod(m, 0.15 - 0.4 * clamp01((f.y - 1.6) * 1.4) * (out ? 1 : 0));
      K.R('l', V(-0.2, 1.12, 0.4)); K.hold(book, 'l', V(0, 0.85, 0.55), V(0, 0.55, -0.85)); K.R('r', V(0.26, 1.12, 0.52).lerp(V(0.34, 1.5, 0.3), ramp(c, 1.9, 2.3))); m.body.rotation.set(0.05, 0, 0.04 * shake * Math.sin(t * 24));
    } };
  },

  // a feather goes on the arrow; a tickle in the nose; one sneeze, and there is not a feather left on the table
  sneeze(K) {
    const { M, P } = K, y0 = 0.84; table(K, 1.2, 0.72, y0, 0.86, mat('#9a6a3e')); const col = [mat('#f7f2e4', { side: THREE.DoubleSide }), mat('#cf4a3a', { side: THREE.DoubleSide }), mat('#e8dcc0', { side: THREE.DoubleSide })];
    const quill = () => new THREE.CircleGeometry(0.07, 10).scale(0.42, 1.5, 1), N = 54, F = Array.from({ length: N }, (_, i) => { const o = K.put(quill(), col[i % 5 === 0 ? 1 : i % 2 ? 0 : 2]); o.userData.touch = true; const a = i * 2.4, r = 0.24 * Math.sqrt(K.rnd('fr', i)), h = 0.16 * (1 - r / 0.25) * K.rnd('fh', i); return { o, p: V(0.02 + r * Math.cos(a), y0 + 0.02 + h, 0.98 + 0.8 * r * Math.sin(a)), v: V(3.4 * (K.rnd('va', i) - 0.5), 0.8 + 3.4 * K.rnd('vb', i), -0.9 + 3.6 * K.rnd('vc', i)), w: K.rnd('w', i) * 6 }; });
    for (let i = 0; i < 3; i++) K.put(cylGeo(0.013, 0.013, 0.8, 7).rotateZ(Math.PI / 2), mat('#e8cf9a'), 0.1, y0 + 0.015, 0.6 + 0.04 * i);
    const A = K.worked(K.grp()); K.put(cylGeo(0.017, 0.017, 0.8, 8), mat('#e2c184'), 0, 0.05, 0, A); K.put(new THREE.ConeGeometry(0.035, 0.11, 6), M.iron, 0, 0.5, 0, A); for (let i = 0; i < 3; i++) { const g = K.grp(0, -0.24, 0, A); g.rotation.y = i * 2.094; K.put(boxGeo(0.07, 0.19, 0.008).translate(0.045, 0, 0), col[i ? 0 : 1], 0, 0, 0, g); }
    return { at: V(0, y0 + 0.1, 0.9), focus: V(0, 1.22, 0.62), update({ t, s }) {
      const c = s % 4.4, tickle = ramp(c, 0.55, 1.35), hit = 1.5, blow = c > hit ? 1 : 0, jerk = blow * Math.exp(-(c - hit) * 3.2), back = tickle * (1 - blow);
      K.body(0.1 - 0.24 * back + 0.5 * jerk + 0.03 * Math.sin(t * 20) * back); eyesUp(P, 0.18 - 0.62 * back + 0.35 * jerk - 0.12 * ramp(c, 2.3, 2.7), 0);
      K.R('l', V(-0.24, 1.08 + 0.08 * back, 0.5)); K.hold(A, 'l', V(0.25, 0.5, 1), V(-1, 0, 0.2)); K.R('r', V(0.06, y0 + 0.24, 0.72).lerp(V(0.08, 1.62, 0.34), back).lerp(V(0.36, 1.2, 0.45), blow * ramp(c, hit, hit + 0.5)));
      F.forEach(({ o, p, v, w }) => {
        const a = c - hit; if (a <= 0) { o.position.copy(p); o.rotation.set(-1.45, 0, w); return; }
        const d = (1 - Math.exp(-3.2 * a)) / 3.2, y = p.y + v.y * d * 1.5 - 0.2 * a * a; o.position.set(p.x + v.x * d + 0.09 * Math.sin(a * 5 + w), Math.max(0.03, y), p.z + v.z * d); const down = y < 0.03; o.rotation.set(down ? -1.5 : Math.sin(a * 6 + w), a * 2 + w, down ? 0 : 0.7 * Math.sin(a * 5 + w));
      });
    } };
  },

  // the heap of leaves is ready at last, and the dog runs through it
  leafdog(K) {
    const { M, P } = K, Z = 0.98, cols = ['#d98a2c', '#c4552a', '#e0b23c', '#9a5a2a'].map((c) => mat(c, { side: THREE.DoubleSide })), stone = [mat('#8f8a80'), mat('#a09a8e'), mat('#7f7b73')];
    K.put(boxGeo(3.5, 0.02, 5.2), mat('#5f5b54'), 0, 0.008, 1.2).castShadow = false; for (let i = 0; i < 13; i++) for (let j = 0; j < 7; j++) K.put(boxGeo(0.45, 0.03, 0.36), stone[(i * 5 + j * 7 + (i * j) % 4) % 3], -1.55 + 0.49 * j + (i % 2) * 0.24, 0.014, -1.2 + 0.4 * i).castShadow = false; // (a street has cobbles, not grass)
    const leaf = () => new THREE.CircleGeometry(0.075, 6).scale(1, 0.72, 1), N = 110, L = Array.from({ length: N }, (_, i) => { const o = K.put(leaf(), cols[i % 4]); o.userData.touch = true; const a = i * 2.4, r = 0.4 * Math.sqrt(K.rnd('lr', i)), h = 0.36 * (1 - r / 0.42); return { o, p: V(r * Math.cos(a), 0.04 + h * Math.sqrt(K.rnd('lh', i)), Z + r * Math.sin(a)), v: V(2.6 * (K.rnd('la', i) - 0.5) - 0.3, 0.8 + 1.7 * K.rnd('lb', i), 2.4 * (K.rnd('lc', i) - 0.5) - 0.5), w: 6 * K.rnd('lw', i) }; });
    const core = K.worked(K.put(new THREE.ConeGeometry(0.36, 0.34, 14), cols[3], 0, 0.17, Z));
    const D = hound(); D.g.scale.setScalar(1.25); K.props.add(D.g); K.worked(D.g);
    const B = new THREE.Group(); K.put(cylGeo(0.02, 0.022, 1.35, 8).translate(0, -0.35, 0), M.wood, 0, 0, 0, B); K.put(new THREE.ConeGeometry(0.17, 0.42, 14).translate(0, 1.0 * 0, 0), mat('#d9b04c'), 0, 0.42, 0, B).rotation.x = Math.PI; K.put(new THREE.TorusGeometry(0.05, 0.02, 6, 14).rotateX(Math.PI / 2), M.clothRed, 0, 0.27, 0, B); K.worked(B);
    // where the dog runs: in from the right, through the heap, past the sweeper on the camera's side
    const path = new THREE.CatmullRomCurve3([V(0.5, 0, 4.4), V(0.25, 0, 2.6), V(0.05, 0, Z + 0.15)]), IN = 0.8, DUR = 0.55;
    return { at: V(0, 0.2, Z), focus: V(-0.05, 0.92, 0.55), update({ t, s }) {
      const c = s % 5, a = clamp01((c - IN) / DUR), hit = IN + DUR * 0.8, b = c - hit, up = ramp(c, hit, hit + 0.18);
      D.g.visible = a > 0; const p = path.getPointAt(a), q = path.getTangentAt(a), g = t * 19; D.g.position.set(p.x, 0.1 * Math.abs(Math.sin(g / 2)) + 0.28 * bump(a, 0.28, 0.52, 0.1), p.z); D.g.rotation.set(0.12 * Math.sin(g), Math.atan2(q.x, q.z), 0); D.legs.forEach((l, i) => { l.rotation.x = 0.85 * Math.sin(g + (i < 2 ? 0 : Math.PI) + (i % 2) * 0.4); }); D.head.rotation.x = -0.15; D.tail.rotation.z = 0.6 * Math.sin(t * 19);
      if (a >= 1) { const j = (c - IN - DUR) / 0.62, f = j - Math.floor(j), h = 4 * f * (1 - f), n = Math.floor(j); D.g.position.set(0.05, 0.42 * h, Z + 0.15); D.g.rotation.set(-0.5 * Math.cos(Math.PI * f) * (h > 0 ? 1 : 0), -1.25 + 0.55 * Math.sin((n + ease(f)) * 2.1), 0); D.legs.forEach((l, i) => { l.rotation.x = (i < 2 ? -0.9 : 0.8) * h; }); }
      core.visible = b < 0.02; const sw = Math.sin(c * 8) * (1 - up);
      const b0 = b; L.forEach(({ o, p: h, v, w }, i) => { let b = b0; if (b <= 0) { o.position.copy(h); o.position.z += 0.02 * sw; o.rotation.set(-1.2 + 0.5 * Math.sin(w), 0, w); return; } if (i % 3 === 0 && b > 0.6) b = ((b - 0.6) % 0.62) + 0.001; const d = (1 - Math.exp(-2.4 * b)) / 2.4, y = h.y + v.y * d * 1.25 - 0.55 * b * b; const down = y < 0.045; o.position.set(h.x + v.x * d, Math.max(0.045, y), h.z + v.z * d); o.rotation.set(down ? -1.5 : b * 7 + w, down ? 0 : b * 4, w); });
      // sweeping the last leaves up; then the broom in one hand and both arms in the air
      const tip = V(-0.2, 0.09, lerp(0.18, 0.84, 0.5 + 0.5 * sw)), top = V(-0.3, 1.3, 0.22), dir = tip.clone().sub(top).normalize(); K.body(0.16 * (1 - up) - 0.1 * up, 0.12 * sw); eyesUp(P, 0.3 * (1 - up), -0.35 * up * Math.sin(Math.min(1.4, b * 1.2)));
      const mad = 0.24 * Math.sin(t * 13) * up; K.R('l', top.clone().addScaledVector(dir, 0.16).lerp(V(-0.55, 1.8 + mad, 0.24), up)); K.hold(B, 'l', dir.clone().lerp(V(0, 1, 0.3 + 3.2 * mad), up), V(1, 0, 0)); K.R('r', up < 0.05 ? K.at('l').addScaledVector(dir, 0.34) : V(0.24, 1.5 - 1.6 * mad, 0.46)); /* (the broom shaken over his head at the dog, the other fist too) */
    } };
  },

  // the ball rolls down the ramp, rings bell after bell and jumps into the tub; the water comes back up
  roll(K) {
    const { M, P } = K, A = V(0, 1.34, 0.42), B = V(0, 0.66, 1.72), bronze = mat('#e0a63a', { metalness: 0.55, roughness: 0.3, emissive: '#4a3208', emissiveIntensity: 0.5 }), R = 0.12, dir = B.clone().sub(A).normalize(), len = A.distanceTo(B), pale = mat('#c08a52');
    const ramp0 = K.worked(K.grp()); ramp0.position.copy(A).lerp(B, 0.5); ramp0.rotation.x = Math.atan2(A.y - B.y, B.z - A.z); K.put(boxGeo(0.3, 0.05, len), pale, 0, -R - 0.03, 0, ramp0); for (const x of [-0.15, 0.15]) K.put(boxGeo(0.03, 0.1, len), M.wood, x, -R + 0.02, 0, ramp0);
    for (const [z, h] of [[0.5, 1.1], [1.62, 0.52]]) for (const x of [-0.12, 0.12]) K.put(boxGeo(0.06, h, 0.06), M.woodDark, x, h / 2, z);
    const bells = [0.24, 0.52, 0.8].map((k, i) => { const p = A.clone().lerp(B, k), top = p.y + 0.475, g = K.worked(K.grp(0, top, p.z)); K.put(boxGeo(0.05, top + 0.04, 0.05), M.wood, 0.25, (top + 0.04) / 2, p.z); K.put(boxGeo(0.32, 0.05, 0.05), M.wood, 0.12, top + 0.03, p.z); const r = 0.13 - 0.018 * i; K.put(cylGeo(r * 0.45, r, r * 1.5, 18, 1, true), mat('#f0c24a', { metalness: 0.6, roughness: 0.28, side: THREE.DoubleSide, emissive: '#5a3e0a', emissiveIntensity: 0.5 }), 0, -r * 1.0, 0, g); K.put(ball(r * 0.46, 12, 8), bronze, 0, -r * 0.3, 0, g); K.put(cylGeo(0.008, 0.008, 0.3, 5), M.iron, 0, -0.18, 0, g); K.put(ball(0.03, 8, 6), M.iron, 0, -0.33, 0, g); return { g, k }; });
    const T = V(0, 0, 2.18); K.put(cylGeo(0.34, 0.27, 0.42, 20, 1, true), mat('#9a6a3e', { side: THREE.DoubleSide }), 0, 0.21, T.z); for (const y of [0.09, 0.34]) K.put(new THREE.TorusGeometry(0.29 + 0.13 * y, 0.016, 6, 26).rotateX(Math.PI / 2), M.iron, 0, y, T.z); K.put(cylGeo(0.31, 0.3, 0.02, 20), mat('#5f9cc4', { roughness: 0.2 }), 0, 0.33, T.z);
    const Bl = K.worked(K.put(ball(R, 22, 16), bronze)), water = mat('#a9d6f2', { roughness: 0.1, emissive: '#2f5f86', emissiveIntensity: 0.5 }), drops = Array.from({ length: 34 }, (_, i) => { const o = K.put(ball(0.026 + 0.02 * K.rnd('dr', i), 8, 6), water); o.userData.touch = true; o.castShadow = false; return { o, v: V(2.2 * (K.rnd('dx', i) - 0.5), 2.6 + 2.2 * K.rnd('dy', i), 2.0 * (K.rnd('dz', i) - 0.6)) }; });
    K.put(boxGeo(0.42, 0.5, 0.36), M.wood, -0.62, 0.25, 0.1); const next = [0, 1, 2].map((i) => K.worked(K.put(ball(R * 0.9, 16, 12), bronze, -0.72 + 0.2 * i - (i === 2 ? 0.3 : 0), 0.61 + (i === 2 ? 0.17 : 0), 0.1)));
    return { at: V(0, 1, 1), focus: V(0, 0.98, 1.72), update({ t, s }) {
      const GO = 0.3, ROLL = 0.95, FLY = 0.28, c = s % 3.6, k = clamp01((c - GO) / ROLL) ** 1.7, f = clamp01((c - GO - ROLL) / FLY), wet = c - GO - ROLL - FLY, up = ramp(wet, 0.02, 0.25) * (1 - ramp(c, 3.1, 3.5));
      Bl.visible = f < 1; Bl.position.copy(f > 0 ? B.clone().lerp(V(0, 0.34, T.z), f).add(V(0, 0.42 * f * (1 - f) * 4 * 0.4, 0)) : A.clone().lerp(B, k)); Bl.rotation.x = k * len / R; void next;
      bells.forEach(({ g, k: b }) => { const a = c - (GO + ROLL * b ** (1 / 1.7)); g.rotation.x = a > 0 ? -0.75 * Math.exp(-a * 2.2) * Math.sin(a * 15) : 0; });
      drops.forEach(({ o, v }) => { const y = 0.36 + v.y * wet - 4.6 * wet * wet; o.visible = wet > 0 && y > 0.03; o.position.set(v.x * wet, y, T.z + v.z * wet); });
      K.body(0.1 - 0.16 * up, -0.05); eyesUp(P, 0.3 * (1 - up) - 0.05); const hold = 1 - ramp(c, GO, GO + 0.18);
      K.R('r', V(0.1, 1.44, 0.3).lerp(V(0.36, 1.5, 0.34), 1 - hold).lerp(V(0.5, 2.08 + 0.14 * Math.sin(t * 11), 0.12), up)); K.R('l', V(-0.26, 1.2, 0.34).lerp(V(-0.5, 2.08 + 0.14 * Math.sin(t * 11), 0.12), up));
    } };
  },

  // a lesson with the young horse: he bows, and the horse takes the hat off his head
  hatsteal(K) {
    const { M, P } = K, H = horseModel(mat('#8d5c33'), { blaze: true, socks: true }); H.g.rotation.y = Math.PI; K.props.add(H.g); K.worked(H.g);
    for (const z of [2.9, 4.1]) K.put(cylGeo(0.05, 0.06, 1.2, 8), M.wood, 0.95, 0.6, z - 1.6); for (const y of [0.55, 1.05]) K.put(boxGeo(0.05, 0.08, 4.4), M.wood, 0.95, y, 1.3); K.put(cylGeo(0.05, 0.06, 1.2, 8), M.wood, 0.95, 0.6, -0.6);
    const hat = new THREE.Group(), straw = mat('#e3c26a'); K.put(cylGeo(0.33, 0.35, 0.025, 24), straw, 0, 0, 0, hat); K.put(cylGeo(0.15, 0.18, 0.15, 18), straw, 0, 0.085, 0, hat); K.put(cylGeo(0.184, 0.187, 0.045, 18), M.clothRed, 0, 0.035, 0, hat); K.props.add(K.worked(hat));
    return { at: V(0, 1.4, 0.6), focus: V(0.05, 1.22, 1.2), update({ t, s }) {
      const c = s % 5, bow = bump(c, 0.2, 1.25, 0.35), take = 0.95, near = ramp(c, 0.35, take), up = ramp(c, take + 0.05, take + 0.5), jump = up * Math.max(0, Math.sin((c - 1.5) * 7)) * (c > 1.5 ? 1 : 0);
      const toss = 0.45 * up * Math.sin(t * 6.5); H.g.scale.setScalar(0.93); // (he tosses his head with it, up out of reach and down again)
      P.hat.visible = false; K.body(0.45 * bow - 0.12 * up); P.root.position.y = 0.14 * jump; eyesUp(P, 0.15 * bow - 0.4 * up);
      H.g.position.set(0, 0, 2.12 - 0.12 * near + 0.1 * up); H.neck.rotation.x = 0.55 * near * (1 - up) - (0.42 + 0.07 * Math.sin(t * 6.5)) * up; H.head.rotation.x = 0.1 * near * (1 - up) + 0.18 * up; H.head.rotation.y = 0.22 * Math.sin(t * 8) * up; H.legs.forEach((l, i) => { l.rotation.x = i === 0 ? -0.35 * Math.max(0, Math.sin(t * 6)) * up : 0; });
      H.g.updateMatrixWorld(true); const mouth = K.props.worldToLocal(H.head.localToWorld(V(0, -0.2, 0.36))); P.head.updateWorldMatrix(true, false); const crown = K.props.worldToLocal(P.head.localToWorld(V(0, 1.2, 0)));
      hat.rotation.set(c < take ? P.body.rotation.x + P.head.rotation.x : lerp(0.7, 0.5, up) + 0.45 * toss, 0, 0.15 * Math.sin(t * 8) * up); hat.position.copy(c < take ? crown : crown.lerp(mouth.add(V(0, 0, -0.22).applyEuler(hat.rotation)), ramp(c, take, take + 0.1)));
      const grab = ramp(c, take + 0.25, take + 0.6); K.R('r', V(0.3, 1.0, 0.36).lerp(V(0.4, 1.82, 0.56), grab)); K.R('l', V(-0.3, 1.0, 0.36).lerp(V(-0.42, 1.74, 0.56), grab));
    } };
  },

  // the tower of coins on the counter: one more, and one more, and one too many
  tower(K) {
    const { M, P } = K, X = -0.34, Y = 1.1, Z = 0.98, gold = mat('#f2c64a', { metalness: 0.45, roughness: 0.32, emissive: '#5a3e08', emissiveIntensity: 0.6 }), edge = mat('#c99a2c', { metalness: 0.45, roughness: 0.4 }), h = 0.045, N0 = 7, N = 17, STEP = 0.21, FALL = 2.15;
    const coin = () => { const g = K.worked(K.grp()); K.put(cylGeo(0.095, 0.095, h * 0.92, 20), gold, 0, 0, 0, g); K.put(cylGeo(0.098, 0.098, h * 0.3, 20), edge, 0, 0, 0, g); g.traverse((o) => { o.userData.touch = true; }); return g; };
    const C = Array.from({ length: N }, (_, i) => ({ g: coin(), dx: 0.018 * (K.rnd('cx', i) - 0.5), dz: 0.018 * (K.rnd('cz', i) - 0.5), v: V(0.2 + 0.9 * K.rnd('fx', i), 0.7 * K.rnd('fy', i), 0.35 + 0.9 * K.rnd('fz', i)) })), low = [[0.05, 1.0, 3], [0.28, 1.02, 2], [0.5, 0.98, 4]]; for (const [x, z, n] of low) for (let i = 0; i < n; i++) { const g = coin(); g.position.set(x, Y + h * (i + 0.5), z); }
    return { at: V(X, Y, Z), focus: V(-0.2, 1.42, 0.8), update({ t, s }) {
      const c = s % 4.6, n = Math.min(N, N0 + Math.floor(c / STEP)), u = c / STEP - Math.floor(c / STEP), fall = c - FALL, sway = 0.09 * clamp01((n - N0) / 8) * Math.sin(t * 6.5) + 0.5 * clamp01((c - FALL + 0.35) / 0.35) ** 2 * (fall < 0 ? 1 : 0);
      const at = (i) => { const y = h * (i + 0.5); return V(X + C[i].dx - -sway * (y ** 1.6), Y + y, Z + C[i].dz + 0.35 * sway * y); };
      C.forEach(({ g, v }, i) => { g.visible = i < n; const p = at(i), a = fall - 0.012 * (N - i); if (a <= 0) { g.position.copy(p); g.rotation.set(0, i, sway * 0.6 * (i / N)); return; } const up = i / N, y = p.y + v.y * up * a - 4.9 * a * a, f = i < 2, q = Math.min(a, 0.5), lie = ramp(a, 0.34, 0.55); g.position.set(p.x + (f ? 0 : (0.25 + v.x) * up * 1.3 * q), f ? p.y : Math.max(Y + 0.024 + 0.03 * (i % 3), y), p.z + (f ? 0 : (v.z - 0.75) * 0.5 * q)); g.rotation.set(f ? 0 : a * 9 * v.z * (1 - lie), i, f ? 0 : a * 7 * (1 - lie)); /* (over the counter: they flew through the bars into the street) */ });
      const top = at(Math.max(0, n - 1)), oh = ramp(c, FALL - 0.12, FALL + 0.12), put = n < N ? ramp(u, 0.55, 1) : 0; K.body(0.1 - 0.12 * oh, 0.18 * (1 - oh)); eyesUp(P, 0.05 - 0.25 * clamp01((n - N0) / 10) + 0.4 * ramp(c, FALL, FALL + 0.4), -0.35);
      const L = V(0.05, Y + 0.12, 0.62).lerp(top.clone().add(V(0.07, 0.07, -0.05)), 0.7 + 0.3 * put); K.R('l', L.lerp(V(-0.34, 1.84 + 0.02 * Math.sin(t * 20), 0.24), oh)); K.R('r', V(0.32, Y + 0.12, 0.6).lerp(V(0.34, 1.84 + 0.02 * Math.sin(t * 20 + 1), 0.24), oh));
    } };
  },

  // the mole: he strikes one hill with the hoe, and it looks out of the next
  mole(K) {
    const { M, P } = K, soil = mat('#6b4a32'), hills = [V(-0.42, 0, 0.98), V(0.12, 0, 1.36), V(-0.1, 0, 0.72)], fur = mat('#4a4148'), pink = mat('#e9a7a0');
    for (const h of hills) { K.worked(K.put(new THREE.ConeGeometry(0.27, 0.2, 16), soil, h.x, 0.08, h.z)); for (let i = 0; i < 9; i++) { const a = i * 0.7; K.worked(K.put(new THREE.DodecahedronGeometry(0.045 + 0.02 * (i % 3), 0), soil, h.x + 0.24 * Math.cos(a), 0.05, h.z + 0.24 * Math.sin(a))); } }
    for (const [x, z] of [[0.75, 0.7], [0.8, 1.25], [0.72, 1.8], [-0.7, 1.75]]) for (let i = 0; i < 6; i++) { const a = i * 1.05; K.put(ball(0.12, 10, 8).scale(1, 0.35, 0.6), mat(i % 2 ? '#7fae4a' : '#6a9a3e'), x + 0.09 * Math.cos(a), 0.12, z + 0.09 * Math.sin(a)).rotation.set(0, -a, 0.6); } // (his cabbages)
    const T = K.worked(K.grp()); K.put(ball(0.125, 16, 12).scale(1, 1.35, 1), fur, 0, 0, 0, T); K.put(ball(0.075, 12, 9).scale(0.8, 0.75, 1.3), fur, 0, 0.05, 0.11, T); K.put(ball(0.03, 10, 8), pink, 0, 0.06, 0.215, T); for (const s of [-1, 1]) { K.put(ball(0.016, 8, 6), mat('#15110f'), s * 0.05, 0.1, 0.105, T); K.put(ball(0.05, 10, 8).scale(1, 0.35, 1.2), pink, s * 0.13, -0.05, 0.08, T); }
    const Hoe = new THREE.Group(); K.put(cylGeo(0.02, 0.022, 1.35, 8).translate(0, 0.42, 0), M.wood, 0, 0, 0, Hoe); K.put(boxGeo(0.22, 0.03, 0.2), M.iron, 0, 1.08, 0.1, Hoe); K.worked(Hoe);
    const dirt = K.bits(12, new THREE.DodecahedronGeometry(0.03, 0), soil, { from: () => H0, v: (i) => V(1.8 * (K.rnd('mx', i) - 0.5), 1.6 + 1.4 * K.rnd('my', i), 1.8 * (K.rnd('mz', i) - 0.5)), g: 7, life: 0.6 }), order = [0, 1, 2, 1, 0, 2]; let H0 = V();
    return { at: hills[0], focus: V(-0.02, 0.95, 0.6), rests: true, update({ t, u, k, period, giving = 0 }) {
      const n = Math.floor(k), H = hills[order[((n % 6) + 6) % 6]], Nx = hills[order[(((n + 1) % 6) + 6) % 6]], HIT = 0.5, up = ramp(u, 0.02, 0.34), down = u > HIT - 0.1 ? clamp01((u - HIT + 0.1) / 0.1) ** 2 : 0, l = up * (1 - down) * (u < HIT ? 1 : 0), gone = u > HIT - 0.1;
      const out = gone ? ramp(u, HIT + 0.17, HIT + 0.28) : 1 - ramp(u, HIT - 0.2, HIT - 0.12), // (down before the blow: the hoe went through it, the critic, 2026-12-28)
        W = gone ? Nx : H; T.position.set(W.x, lerp(-0.12, 0.24, out), W.z); T.rotation.set(-0.1, Math.PI + 0.9 * Math.sin(t * 5) * (gone ? 1 : 0.4) + 0.4, 0); T.visible = out > 0.02;
      const rest = u > HIT ? ramp(u, HIT + 0.12, 1) : 0, yaw = (h) => Math.atan2(h.x, h.z), turn = lerp(yaw(H), yaw(Nx), u > HIT ? ramp(u, HIT + 0.3, 1) : 0), lean = u < HIT ? lerp(lerp(0.22, -0.08, up), 0.42, down) : lerp(0.42, 0.22, rest); K.body(lerp(lean, 0.04, giving), turn * 0.8); eyesUp(P, gone && u > HIT + 0.15 ? 0.2 : 0.25, clamp01((u - HIT - 0.12) * 6) * (yaw(Nx) - turn) * 0.9);
      const lowA = V(H.x * 0.45 + 0.1, 0.95, H.z - 0.52), highA = V(0.06, 1.62, 0.34), restA = V(0.14, 1.2, 0.36), restH = V(-0.06, 0.95, 1.1), low = V(H.x, 0.14, H.z), a = restA.clone(), head = restH.clone(); // (from over the hills up, down on one of them, and back)
      if (u < HIT) { a.lerp(highA, up).lerp(lowA, down); head.lerp(V(-0.02, 2.45, 0.0), up).lerp(low, down); } else { a.copy(lowA).lerp(restA, rest); head.copy(low).lerp(restH, rest); }
      const dir = head.clone().sub(a).normalize(), face = V(0, -1, 0.0001).add(V(0, 0, -l)); P.root.position.z = -0.14;
      // a visitor: the hoe stands on its blade in his left hand, the right one is free
      if (giving > 0) { const grip = a.clone().addScaledVector(dir, 0.36).lerp(V(-0.42, 1.12, 0.3), giving), d = dir.clone().lerp(V(-0.02, -1, 0.03), giving).normalize(); K.R('l', grip); K.hold(Hoe, 'l', d, face.lerp(V(0, 0, 1), giving)); Hoe.position.set(0, -0.36 * (1 - giving), 0).applyQuaternion(Hoe.quaternion); K.R('r', grip.clone().addScaledVector(d, -0.36).lerp(V(0.36, 0.95, 0.1), giving)); }
      else { Hoe.position.set(0, 0, 0); K.R('r', a); K.hold(Hoe, 'r', dir, face); K.R('l', K.at('r').addScaledVector(dir, 0.36)); }
      const age = (u - HIT) * period; H0 = H; dirt(age, u > HIT && giving < 0.5);
    } };
  },

  // the baker throws the dough up, higher and higher; it comes down on his head
  dough(K) {
    const { M, P } = K, y0 = 0.86, soft = mat('#efdcb4', { roughness: 0.9 }), flour = mat('#fbf6ea'); table(K, 1.5, 0.75, y0, 0.8, mat('#a87542')); K.put(cylGeo(0.42, 0.42, 0.012, 20), flour, 0, y0 + 0.005, 0.8).scale.z = 0.75;
    for (const [x, r] of [[-0.6, 0.12], [-0.42, 0.1], [0.62, 0.13]]) K.put(ball(r, 14, 10).scale(1, 0.62, 1), soft, x, y0 + r * 0.5, 0.92); K.put(cylGeo(0.035, 0.035, 0.42, 10).rotateZ(Math.PI / 2), M.wood, 0.45, y0 + 0.035, 0.6);
    const L = K.worked(K.put(ball(0.2, 20, 14), soft)), hang = K.grp(); K.put(new THREE.SphereGeometry(0.245, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), mat('#efdcb4', { side: THREE.DoubleSide }), 0, 0, 0, hang); for (let i = 0; i < 8; i++) { const a = i * 0.785; K.put(ball(0.062, 10, 8).scale(1, 1.3 + 0.7 * ((i * 3) % 4) / 3, 0.7), soft, 0.215 * Math.sin(a), -0.09 - 0.03 * (i % 3), 0.215 * Math.cos(a), hang).rotation.y = a; }
    K.worked(hang); const puff = K.bits(16, ball(0.03, 6, 5), flour, { from: () => V(0, 1.9, 0.05), v: (i) => V(1.6 * (K.rnd('px', i) - 0.5), 0.9 * K.rnd('py', i), 1.6 * (K.rnd('pz', i) - 0.5)), g: 2.6, life: 0.9 });
    return { at: V(0, y0, 0.7), focus: V(0, 1.3, 0.3), update({ t, s }) {
      const c = s % 4.4, UP1 = 0.45, D1 = 0.95, UP2 = 1.15, HIT = 1.95, air = c > UP1 && c < D1 ? [(c - UP1) / (D1 - UP1), 0.55] : c > UP2 && c < HIT ? [(c - UP2) / (HIT - UP2), 1.0] : null, on = c >= HIT && c < 4.2, k = c < UP1 ? c / UP1 : c >= D1 && c < UP2 ? (c - D1) / (UP2 - D1) : 0;
      const catchY = 1.28, h = V(0, catchY - 0.16 * Math.sin(Math.PI * k), 0.52); L.visible = !on; hang.visible = on; hang.position.set(0, 1.74 + 0.0, 0.0);
      if (air) { const [q, H] = air, last = H > 0.9; L.position.set(0, lerp(catchY + 0.05, last ? 1.95 : catchY + 0.05, q) + 4 * H * 0.6 * q * (1 - q), lerp(0.52, last ? 0.05 : 0.52, q)); L.scale.set(1.35 + 0.25 * q, 0.42, 1.35 + 0.25 * q); L.rotation.set(0.25 * Math.sin(t * 9), t * 14, 0.2 * Math.cos(t * 9)); } else { L.position.copy(h).add(V(0, 0.09, 0)); L.scale.set(1.3, 0.5, 1.2); L.rotation.set(0, 0, 0); }
      const oh = ramp(c, HIT, HIT + 0.2) * (1 - ramp(c, 4.0, 4.3)), w = Math.sin(t * 6) * oh; K.body(on ? 0.04 : 0.02 - 0.1 * (air ? Math.sin(Math.PI * air[0]) * air[1] : 0), 0.35 * w, 0.06 * w); eyesUp(P, air ? -0.5 * Math.sin(Math.PI * Math.min(1, air[0])) * air[1] : 0.05); P.root.position.x = 0.07 * w;
      P.body.updateWorldMatrix(true, false); hang.position.copy(K.props.worldToLocal(P.body.localToWorld(V(0, 1.13, 0)))); hang.rotation.set(0, 0.35 * w, 0.06 * w); hang.scale.set(1.12, 0.72 + 0.12 * Math.exp(-(c - HIT) * 5) * Math.sin((c - HIT) * 22), 1); P.hat.visible = !on;
      const open = air ? 1 : 0; for (const [q, x] of [['r', 1], ['l', -1]]) K.R(q, V(x * lerp(0.13, 0.26, open), h.y, 0.5).lerp(V(x * 0.62, 1.25 + 0.12 * Math.sin(t * 9 + x), 0.38), oh)); puff(c - HIT, on);
    } };
  },

  // the potter's pot grows taller and taller under his hands, begins to sway, and falls on itself; he starts again
  wheel(K) {
    const { M, P } = K, Y = 0.74, Z = 0.74, N = 12, clay = mat('#b8643c', { roughness: 0.55 }), wet = mat('#a4552f', { roughness: 0.45 }); K.put(boxGeo(0.62, 0.5, 0.56), M.wood, 0, 0.25, Z); K.put(cylGeo(0.05, 0.05, 0.24, 10), M.woodDark, 0, 0.6, Z); const W = K.worked(K.grp(0, Y - 0.03, Z)); K.put(cylGeo(0.33, 0.33, 0.05, 28), M.woodDark, 0, 0, 0, W); K.put(boxGeo(0.5, 0.052, 0.05), M.wood, 0, 0.001, 0, W);
    const rings = Array.from({ length: N }, (_, i) => K.worked(K.put(cylGeo(1, 1, 1, 22), i % 2 ? clay : wet))); for (const [x, z, s] of [[-0.72, 1.15, 1], [-0.5, 1.45, 0.8], [0.62, 1.4, 1.1]]) { K.put(ball(0.15 * s, 18, 12).scale(1, 1.15, 1), clay, x, 0.17 * s, z); K.put(cylGeo(0.1 * s, 0.07 * s, 0.08 * s, 16), clay, x, 0.36 * s, z); } K.put(cylGeo(0.13, 0.1, 0.18, 14), M.woodDark, 0.5, 0.09, 0.95); // (three that did well, a bowl of water)
    const spat = K.bits(12, ball(0.028, 7, 5), clay, { from: () => V(0, Y + 0.25, Z), v: (i) => V(2.4 * (K.rnd('wx', i) - 0.5), 1.2 + 1.3 * K.rnd('wy', i), 2.4 * (K.rnd('wz', i) - 0.5)), g: 6, life: 0.7 }), LOOP = 3.7, SWAY = 1.55, FALL = 2.15, OH = 2.4;
    const jar = (k) => 0.12 + 0.07 * Math.sin(Math.PI * Math.min(1, k * 1.25)) - 0.035 * k; // the outline of the pot from foot to lip
    return { at: V(0, Y + 0.2, Z), focus: V(0, 1.0, 0.45), update({ t, s }) {
      const c = s % LOOP, grow = ramp(c, 0.1, 1.75), sway = ramp(c, SWAY, FALL), down = clamp01((c - FALL) / 0.28) ** 2, again = ramp(c, LOOP - 0.45, LOOP), H = lerp(lerp(lerp(0.17, 0.74, grow), 0.13, down), 0.17, again), lean = (0.16 * sway * Math.sin(t * 11) + 0.1 * sway) * (1 - down), slump = down * (1 - again);
      W.rotation.y = -t * 13 * (1 - 0.8 * slump); rings.forEach((m, i) => { const k = (i + 0.5) / N, lump = 0.17 * Math.sqrt(1 - (k * 0.9) ** 2), r = lerp(lerp(lump, jar(k), grow), lerp(0.29, 0.1, k) + 0.02 * Math.sin(i * 2.3), slump), y = k * H; m.scale.set(r, H / N + 0.004, r); m.position.set(lean * k * k * 1.6 + 0.05 * slump * Math.sin(i * 1.7), Y + y, Z - 0.6 * lean * k * k + 0.04 * slump * Math.cos(i * 2.1)); m.rotation.set(0, -t * 13, slump * 0.12 * Math.sin(i * 1.3)); });
      const oh = ramp(c, OH, OH + 0.25) * (1 - ramp(c, LOOP - 0.55, LOOP - 0.25)), shake = oh * Math.sin(t * 5), hk = 0.72, hr = lerp(0.16, jar(hk), grow) + 0.035, top = Y + Math.max(0.12, H * hk); K.body(0.24 - 0.06 * grow - 0.16 * oh, 0.18 * shake); eyesUp(P, 0.3 - 0.2 * grow * (1 - down) + 0.12 * oh, 0.25 * shake);
      for (const [q, x] of [['r', 1], ['l', -1]]) K.R(q, V(x * hr + lean * 0.8, top, Z - 0.05).lerp(V(x * 0.27, 1.72, 0.12), oh)); spat(c - FALL - 0.12, c > FALL + 0.12);
    } };
  },

  // the hot blade goes into the water: a hiss, a cloud that hides him, and out it comes, dark and hard
  // the comb comes up out of the tub, as large as his chest, the honey runs from it in a thick thread, the bees go round it (2026-12-27: its combs
  // were four yellow sticks and nobody saw honey)
  honey(K) {
    const { M, P } = K, gold = mat('#f0a51e', { roughness: 0.22, emissive: '#6a3a00', emissiveIntensity: 0.55 }), wax = mat('#d59a34', { roughness: 0.7 }), dark = mat('#8a5310', { roughness: 0.6 }), Z = 0.7, pool = 0.45;
    K.put(cylGeo(0.36, 0.31, 0.5, 22, 1, true), M.wood, 0, 0.25, Z); for (const y of [0.1, 0.42]) K.put(new THREE.TorusGeometry(y > 0.3 ? 0.362 : 0.33, 0.014, 6, 28).rotateX(Math.PI / 2), M.iron, 0, y, Z); K.worked(K.put(cylGeo(0.34, 0.34, 0.02, 24), gold, 0, pool, Z));
    K.put(boxGeo(0.55, 0.42, 1.6), M.woodDark, 0.98, 0.21, 1.15); for (const z of [0.72, 1.5]) { for (let i = 0; i < 5; i++) K.put(new THREE.TorusGeometry(0.27 - 0.012 * i * i, 0.05, 8, 24).rotateX(Math.PI / 2), M.hay, 0.98, 0.47 + 0.085 * i, z); K.put(new THREE.SphereGeometry(0.12, 12, 8).scale(1, 0.6, 1), M.hay, 0.98, 0.86, z); K.put(boxGeo(0.02, 0.07, 0.12), mat('#2a1a0e'), 0.665, 0.47, z); } // two skeps of coiled straw, each with its little door
    const C = K.worked(K.grp()), sh = new THREE.Shape(); sh.moveTo(-0.27, 0); sh.lineTo(0.27, 0); sh.bezierCurveTo(0.29, -0.26, 0.14, -0.42, 0, -0.42); sh.bezierCurveTo(-0.14, -0.42, -0.29, -0.26, -0.27, 0); K.put(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).translate(0, -0.03, -0.035), wax, 0, 0, 0, C); K.put(boxGeo(0.68, 0.05, 0.06), M.woodDark, 0, 0, 0, C);
    for (let r = 0; r < 7; r++) for (let c = -4; c <= 4; c++) { const x = 0.06 * c + (r % 2 ? 0.03 : 0), y = -0.075 - 0.052 * r; if (Math.abs(x) > 0.25 * Math.sqrt(Math.max(0, 1 - ((y + 0.02) / 0.42) ** 2)) - 0.012) continue; K.put(cylGeo(0.028, 0.028, 0.014, 6).rotateX(Math.PI / 2), (r * 5 + c * 3 + 40) % 4 ? gold : dark, x, y, 0.05, C); }
    const run = K.worked(K.put(cylGeo(0.026, 0.014, 1, 10).translate(0, -0.5, 0), gold)), ring = K.worked(K.put(new THREE.TorusGeometry(0.1, 0.012, 6, 28).rotateX(Math.PI / 2), wax, 0, pool + 0.012, Z)), drops = [0, 1, 2].map(() => K.worked(K.put(new THREE.SphereGeometry(0.018, 8, 6).scale(1, 1.5, 1), gold)));
    const cord = K.worked(K.put(cylGeo(0.014, 0.014, 1, 6).translate(0, 0.5, 0), M.hay)); K.put(cylGeo(0.035, 0.045, 2.16, 10).translate(0, 1.08, 0), M.woodDark, 0.5, 0, Z - 0.04); K.put(boxGeo(0.62, 0.05, 0.05), M.woodDark, 0.22, 2.14, Z - 0.04); K.put(boxGeo(0.03, 0.4, 0.03), M.woodDark, 0.36, 1.99, Z - 0.04).rotation.z = 0.75; // (the comb hangs from a gallows: it stayed in the air when he let go to greet, day 73)
    const bees = Array.from({ length: 8 }, (_, i) => { const g = K.worked(K.grp()); K.put(new THREE.SphereGeometry(0.026, 10, 8).scale(1, 0.9, 1.5), mat('#d9951a'), 0, 0, 0, g); for (const z of [-0.016, 0.014]) K.put(new THREE.TorusGeometry(0.0235, 0.006, 6, 14), mat('#2a1a0e'), 0, 0, z, g); const w = K.put(boxGeo(0.1, 0.003, 0.03), mat('#eef3f5'), 0, 0.026, 0, g); return { g, w, i }; });
    return { at: V(0, 1.1, Z), focus: V(0, 1.0, Z), update({ t, u }) {
      const up = ramp(u, 0.0, 0.24) * (1 - ramp(u, 0.86, 1)), Y = lerp(0.96, 1.42, up), turn = -0.72 + 0.16 * Math.sin(t * 1.8) * up; K.body(0.3 - 0.26 * up); eyesUp(P, lerp(0.42, 0.02, up)); C.position.set(0, Y, Z - 0.04); C.rotation.set(0, turn, 0.05 * Math.sin(t * 2.6) * up); C.updateMatrixWorld(true); cord.position.set(0, Y, Z - 0.04); cord.scale.y = 2.13 - Y;
      const e = (x) => V(x, 0.0, 0).applyEuler(C.rotation).add(C.position); K.R('l', e(-0.31)); K.R('r', e(0.31)); const low = Y - 0.46; run.visible = up > 0.2; run.position.set(0.012 * Math.sin(t * 3), low + 0.02, Z - 0.04); run.scale.set(1 + 0.25 * Math.sin(t * 5), Math.max(0.01, low + 0.02 - pool), 1); const q = (t * 1.3) % 1; ring.visible = run.visible; ring.scale.set(0.4 + 1.9 * q, 1, 0.4 + 1.9 * q);
      drops.forEach((m, i) => { const k = (t * 1.5 + i / 3) % 1, x = [-0.13, 0.11, 0.2][i]; m.visible = up > 0.5; m.position.copy(V(x, -0.36 + 0.4 * x * x * 6, 0).applyEuler(C.rotation).add(C.position)); m.position.y = Math.max(pool, m.position.y - 0.95 * k * k); });
      bees.forEach(({ g, w, i }) => { const a = t * (1.9 + 0.17 * i) + i * 0.9, r = 0.46 + 0.05 * (i % 4); g.position.set(r * Math.cos(a) * 0.9, 1.15 + 0.11 * (i % 5) + 0.07 * Math.sin(a * 2.3), Z + 0.12 + r * Math.sin(a)); if (g.position.z < 0.5) g.position.z = 1.0 - g.position.z; g.rotation.y = -a; w.rotation.z = 0.7 * Math.sin(t * 90 + i); });
    } };
  },
  quench(K) {
    const { M, P } = K, Z = 1.0, TOP = 0.52; for (const s of [-1, 1]) { K.put(boxGeo(0.96, TOP, 0.05), M.wood, 0, TOP / 2, Z + s * 0.27); K.put(boxGeo(0.05, TOP, 0.5), M.wood, s * 0.455, TOP / 2, Z); K.put(boxGeo(0.05, TOP + 0.03, 0.62), M.iron, s * 0.3, TOP / 2, Z).scale.set(1, 1, 0.99); } const water = K.worked(K.put(boxGeo(0.86, 0.02, 0.49), mat('#4f8fae', { roughness: 0.15 }), 0, TOP - 0.07, Z));
    const T = new THREE.Group(), hot = new THREE.MeshStandardMaterial({ color: '#59636b', roughness: 0.4, metalness: 0.4, emissive: '#ff6a14', emissiveIntensity: 0 }); for (const s of [-1, 1]) K.put(cylGeo(0.013, 0.013, 0.52, 7), M.iron, s * 0.018, 0.18, 0, T).rotation.z = s * 0.03; K.put(boxGeo(0.075, 0.5, 0.022), hot, 0, 0.62, 0, T); K.put(new THREE.ConeGeometry(0.053, 0.13, 4).rotateY(Math.PI / 4).scale(1, 1, 0.3), hot, 0, 0.93, 0, T); K.worked(T);
    const fog = new THREE.MeshStandardMaterial({ color: '#eef1f2', transparent: true, opacity: 0.3, roughness: 1, depthWrite: false }), puffs = Array.from({ length: 30 }, () => { const m = K.worked(K.put(ball(0.13, 12, 9), fog)); m.castShadow = m.receiveShadow = false; return m; }), drops = K.bits(14, ball(0.02, 6, 5), mat('#cfe6f2'), { from: () => V(0.1, TOP, Z), v: (i) => V(1.8 * (K.rnd('qx', i) - 0.5), 1.4 + 1.3 * K.rnd('qy', i), 1.2 * (K.rnd('qz', i) - 0.5)), g: 6, life: 0.6 });
    const LOOP = 3.6, IN = 0.85, OUT = 2.0, red = new THREE.Color('#ff7a1c'), cold = new THREE.Color('#59636b');
    return { at: V(0.1, TOP, Z), focus: V(0, 1.05, 0.55), update({ t, s }) {
      const c = s % LOOP, dip = ramp(c, IN - 0.22, IN) * (1 - ramp(c, OUT, OUT + 0.35)), heat = 1 - ramp(c, IN, IN + 0.45) + ramp(c, LOOP - 0.25, LOOP), wave = bump(c, IN + 0.25, OUT + 0.1, 0.2), look = ramp(c, OUT + 0.25, OUT + 0.5) * (1 - ramp(c, LOOP - 0.35, LOOP - 0.1)); hot.emissiveIntensity = 1.9 * heat; hot.color.copy(cold).lerp(red, heat);
      K.body(0.06 + 0.24 * dip - 0.3 * wave - 0.04 * look, 0.12 * look); eyesUp(P, 0.18 * dip - 0.25 * wave + 0.05 * look, 0.45 * wave * Math.sin(t * 5));
      K.R('r', V(0.2, 1.22, 0.42).lerp(V(0.1, 1.06, 0.62), dip).lerp(V(0.16, 1.32, 0.4), look)); K.hold(T, 'r', V(-0.1, 0.35, 0.9).lerp(V(0, -0.92, 0.36), dip).lerp(V(-0.35, 0.95, 0.35), look), V(1, 0, 0.2).lerp(V(-1, 0, 0.3), look));
      K.R('l', V(-0.36, 0.98, 0.24).lerp(V(-0.2 + 0.24 * Math.sin(t * 13), 1.52, 0.42), wave)); // (he fans the steam from his face)
      puffs.forEach((m, i) => { const a = c - IN - 0.032 * i, k = a / 1.25; m.visible = k > 0 && k < 1; if (!m.visible) return; m.position.set(0.05 + 0.8 * (K.rnd('fx', i) - 0.5) * (0.4 + k), TOP + 0.1 + 1.45 * k * (0.7 + 0.5 * K.rnd('fy', i)), Z - 0.05 - 0.45 * k * K.rnd('fz', i)); m.scale.setScalar((0.7 + 2.0 * k) * (1 - 0.75 * k ** 4)); }); fog.opacity = 0.3 * (1 - 0.7 * ramp(c, 2.1, 3.1));
      water.position.y = TOP - 0.07 + 0.012 * Math.sin(t * 24) * bump(c, IN, OUT, 0.1); drops(c - IN, c > IN);
    } };
  },
  // the diplomat signs a treaty as big as the table, shakes hands on it, and the envoy counts his fingers after (the critic, 2026-12-28: nothing was read in the old one)
  treaty(K) {
    const { M, P } = K, y0 = 0.86, Z = 0.86; table(K, 1.2, 0.6, y0, Z);
    const sheet = K.worked(K.grp(-0.12, y0 + 0.02, Z)); K.put(boxGeo(0.72, 0.014, 0.46), mat('#f4ead0'), 0, 0, 0, sheet); const ink = mat('#3a2c22'); for (let i = 0; i < 5; i++) K.put(boxGeo(0.44, 0.006, 0.016), ink, 0.06, 0.01, 0.17 - i * 0.055, sheet); for (const q of [-1, 1]) K.put(cylGeo(0.028, 0.028, 0.5, 10).rotateX(Math.PI / 2), mat('#d9c79a'), q * 0.37, 0.02, 0, sheet);
    const sign = Array.from({ length: 9 }, (_, i) => K.put(boxGeo(0.05, 0.008, 0.02), mat('#1f3f8a'), -0.14 + 0.042 * i, 0.012, -0.15 + 0.022 * (i % 2 ? 1 : -1), sheet)); sign.forEach((m, i) => { m.rotation.y = i % 2 ? 0.7 : -0.7; });
    K.put(cylGeo(0.05, 0.06, 0.09, 12), M.woodDark, 0.44, y0 + 0.045, Z - 0.1); for (const q of [-0.1, 0.12]) K.put(cylGeo(0.045, 0.045, 0.02, 14), mat('#b3262c'), -0.32, y0 + 0.035, Z + q);
    const quill = new THREE.Group(); K.put(cylGeo(0.012, 0.006, 0.5, 6).translate(0, 0.17, 0), mat('#efe6cf'), 0, 0, 0, quill); K.put(ball(0.07).scale(0.25, 2.6, 1), mat('#ffffff'), 0, 0.32, 0.02, quill); K.worked(quill);
    const E = K.man('#3d7a4e', 0, 1.62, Math.PI); E.hat.traverse((m) => { if (m.isMesh) m.visible = false; }); { const h = K.grp(0, 1.13, 0, E.body); K.put(cylGeo(0.32, 0.32, 0.025, 22), mat('#2b3f8a'), 0, 0, 0, h); K.put(cylGeo(0.16, 0.19, 0.17, 18), mat('#2b3f8a'), 0, 0.09, 0, h); K.put(cylGeo(0.194, 0.194, 0.04, 18), M.gold, 0, 0.03, 0, h); } K.worked(E.root);
    return { at: V(0, y0, Z), focus: V(0, 1.1, 0.92), update({ t, u }) {
      const w = clamp01((u - 0.04) / 0.32), done = ramp(u, 0.36, 0.44), sh = bump(u, 0.44, 0.82, 0.05), cnt = ramp(u, 0.83, 0.88) * (1 - ramp(u, 0.96, 1)), n = Math.floor(w * 9.99);
      sign.forEach((m, i) => { m.visible = i < n; });
      K.body(0.24 * (1 - done) + 0.26 * sh, 0.12 * sh); eyesUp(P, 0.24 * (1 - done) - 0.05 * sh);
      const pen = V(-0.26 + 0.38 * w, y0 + 0.12 + 0.02 * Math.sin(t * 30) * (1 - done), Z - 0.18 + 0.03 * Math.sin(t * 24) * (1 - done)), clasp = V(0.0, 1.22 + 0.11 * Math.sin(t * 10) * sh, Z - 0.05);
      K.R('r', pen.lerp(V(0.4, y0 + 0.16, Z - 0.16), done).lerp(clasp, sh)); if (u < 0.45) K.hold(quill, 'r', V(0.2, 0.9, -0.5), V(-1, 0, 0)); else { if (quill.parent !== K.props) K.props.add(quill); quill.position.set(0.5, y0 + 0.02, Z - 0.2); quill.rotation.set(1.5, 0, 0); /* (laid down: upright, it stood before the two hands) */ }
      K.R('l', V(-0.4, y0 + 0.06, Z - 0.2).lerp(V(-0.4, 1.0, 0.2), done));
      E.body.rotation.x = 0.22 * sh; nod(E, 0.22 * (1 - done) + 0.35 * cnt); const own = V(-0.1 + 0.03 * Math.sin(t * 16), 1.42, 0.44);
      reach(E, 'r', V(0.36, 1.0, 0.14).lerp(toMan(E, clasp), sh).lerp(own, cnt)); reach(E, 'l', V(-0.36, 1.0, 0.14).lerp(V(-0.02 - 0.05 * Math.sin(t * 16), 1.3, 0.4), cnt)); // (are they all there?)
    } };
  },
  // the adviser and his papers: no, no... yes: two plans fly over his shoulder, the third gets the seal
  advise(K) {
    const { M, P } = K, y0 = 0.86, Z = 0.86; table(K, 1.2, 0.62, y0, Z); const paper = mat('#f4ead0', { side: THREE.DoubleSide }), ink = mat('#3a2c22');
    for (let i = 0; i < 6; i++) K.put(boxGeo(0.34, 0.012, 0.42), paper, 0.4 + 0.02 * (i % 2), y0 + 0.01 + 0.014 * i, Z + 0.02).rotation.y = 0.12 * ((i % 3) - 1); K.put(cylGeo(0.04, 0.04, 0.2, 12), mat('#f3ead2'), -0.46, y0 + 0.1, Z + 0.2); K.put(ball(0.035).scale(0.8, 1.9, 0.8), mat('#ffb84d', { emissive: '#ff9a2a', emissiveIntensity: 2 }), -0.46, y0 + 0.25, Z + 0.2);
    const sheets = [0, 1, 2].map((j) => { const g = K.worked(K.grp()); g.rotation.order = 'YXZ'; K.put(boxGeo(0.4, 0.5, 0.012), paper, 0, 0, 0, g); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) K.put(boxGeo(0.28 - 0.05 * ((i + j) % 3), 0.018, 0.006), ink, 0, 0.17 - 0.055 * i, s * 0.008, g); return g; });
    const wax = K.put(cylGeo(0.055, 0.055, 0.02, 14).rotateX(Math.PI / 2), mat('#c0262c'), 0.09, -0.17, -0.014, sheets[2]), S = new THREE.Group(); K.put(cylGeo(0.055, 0.055, 0.06, 14), M.gold, 0, 0, 0, S); K.put(cylGeo(0.026, 0.034, 0.16, 10).translate(0, 0.1, 0), M.woodDark, 0, 0, 0, S); K.put(ball(0.045), M.woodDark, 0, 0.2, 0, S); K.worked(S);
    const T = [[0.0, 0.05, 0.24], [0.27, 0.32, 0.47], [0.5, 0.56, 0.68]], PILE = V(0.38, y0 + 0.12, Z), READ = V(0.02, 1.36, 0.6), flat = V(-0.14, y0 + 0.03, Z - 0.04), yaw = 0.75;
    return { at: V(0, y0, Z), focus: V(0, 1.05, 0.28), update({ t, u }) {
      const j = u < 0.27 ? 0 : u < 0.5 ? 1 : 2, [a, b, c] = T[j], up = ramp(u, a, b + 0.03), th = j < 2 ? ramp(u, c - 0.05, c) : 0, back = j < 2 ? ramp(u, c + 0.005, c + 0.03) : 0, no = j < 2 ? bump(u, b + 0.02, c - 0.03, 0.03) : 0, lay = j === 2 ? ramp(u, 0.67, 0.74) : 0, h = u < 0.76 ? 0 : u < 0.84 ? ramp(u, 0.76, 0.84) : u < 0.87 ? 1 - ((u - 0.84) / 0.03) ** 2 : 0, seal = u >= 0.87;
      const pos = PILE.clone().lerp(READ, up).lerp(V(-0.74, 1.24, 0.3), th).lerp(flat, lay);
      sheets.forEach((g, i) => { const c0 = T[i][2], f = i < 2 ? clamp01((u - c0) / 0.2) : 0; g.visible = i === j ? u > a + 0.01 : i < j; if (!g.visible) return; if (i === j && f <= 0) { g.position.copy(pos); g.rotation.set(lerp(lerp(-1.5, -0.12, up), -Math.PI / 2, lay), yaw * up * (1 - lay), 0.06 * Math.sin(t * 20) * no); } else { const e = V(-0.45 - 0.35 * i, 0.03, -0.42 - 0.3 * i); g.position.copy(V(-0.74, 1.24, 0.3)).lerp(e, f); g.position.y += 0.9 * f * (1 - f); g.position.x += 0.18 * Math.sin(f * 9) * (1 - f); g.rotation.set(-Math.PI / 2 * f + 0.8 * Math.sin(f * 8) * (1 - f), yaw, 0); } }); // (they flutter down behind him)
      wax.visible = seal; K.body(0.1 * (1 - up) + 0.2 * lay - 0.12 * th * (1 - back) + 0.08 * (seal ? 1 - ramp(u, 0.87, 0.95) : 0), 0.12 * up * (1 - lay)); eyesUp(P, lerp(0.12, 0.3, lay), 0.42 * Math.sin(t * 15) * no); if (j === 2) nod(P, 0.14 + 0.2 * lay + 0.16 * Math.abs(Math.sin(t * 9)) * bump(u, 0.58, 0.7, 0.03));
      const side = V(0.19 * Math.cos(yaw), -0.12, -0.19 * Math.sin(yaw)), grab = pos.clone().add(side.clone().multiplyScalar(up * (1 - lay))), other = pos.clone().add(V(-side.x, side.y, -side.z)), rest = V(-0.36, y0 + 0.06, Z - 0.22), stamp = V(-0.05, y0 + 0.08 + 0.55 * h, Z + 0.13);
      K.R('l', rest.clone().lerp(other, up * (1 - back) * (1 - lay)).lerp(V(-0.34, y0 + 0.06, Z - 0.1), lay)); K.R('r', (back > 0 ? grab.lerp(PILE, back) : grab).lerp(stamp.add(V(0, 0.1, 0)), j === 2 ? ramp(u, 0.7, 0.76) : 0));
      if (j === 2 && u > 0.73 && u < 0.97) { K.hold(S, 'r', UP, V(0, 0, 1)); S.position.set(0, 0, 0); S.children.forEach((m, i) => { m.position.y = [-0.1, -0.1, 0.1][i]; }); } else { if (S.parent !== K.props) K.props.add(S); S.children.forEach((m, i) => { m.position.y = [0, 0, 0.2][i]; }); S.position.set(0.12, y0 + 0.03, Z + 0.22); S.rotation.set(0, 0, 0); }
    } };
  },
  // firewood: from the pile behind him onto the cart, log after log, and the cart fills up
  loadlogs(K) {
    const { M, P } = K, R0 = 0.115, bark = mat('#7a4f2c'), cut = mat('#e0bd84'), log = () => { const g = K.worked(K.grp()); K.put(cylGeo(R0, R0, 0.72, 12).rotateZ(Math.PI / 2), bark, 0, 0, 0, g); for (const s of [-1, 1]) { K.put(cylGeo(R0 * 0.86, R0 * 0.86, 0.012, 12).rotateZ(Math.PI / 2), cut, s * 0.362, 0, 0, g); K.put(new THREE.TorusGeometry(R0 * 0.45, 0.007, 5, 14).rotateY(Math.PI / 2), bark, s * 0.369, 0, 0, g); } return g; };
    const BED = 0.62, Z1 = 0.92, slot = (i) => (i < 5 ? V(0, BED + R0 + 0.02, Z1 + 0.13 + 0.235 * i) : i < 9 ? V(0, BED + R0 * 2.75 + 0.02, Z1 + 0.25 + 0.235 * (i - 5)) : V(0, BED + R0 * 4.5 + 0.02, Z1 + 0.37 + 0.235 * (i - 9)));
    K.put(boxGeo(0.86, 0.06, 1.24), M.wood, 0, BED - 0.03, Z1 + 0.6); for (const z of [Z1 - 0.02, Z1 + 1.22]) K.put(boxGeo(0.86, 0.3, 0.05), M.wood, 0, BED + 0.12, z); for (const x of [-0.5, 0.5]) { K.put(new THREE.TorusGeometry(0.27, 0.04, 8, 26).rotateY(Math.PI / 2), M.woodDark, x, 0.31, Z1 + 0.6); for (let i = 0; i < 4; i++) K.put(boxGeo(0.035, 0.52, 0.045).rotateX((i * Math.PI) / 4), M.wood, x, 0.31, Z1 + 0.6); } for (const x of [-0.34, 0.34]) K.put(boxGeo(0.05, 0.05, 0.95), M.woodDark, x, 0.3, Z1 + 1.62).rotation.x = 0.62;
    const PZ = -0.72, heap = [[0, 0], [1, 0], [2, 0], [3, 0], [0.5, 1], [1.5, 1], [2.5, 1], [1, 2], [2, 2]].map(([a, r]) => { const g = log(); g.position.set(0, R0 + r * R0 * 1.75, PZ - 0.42 + 0.235 * a); return g; }), load = Array.from({ length: 12 }, log), carried = log();
    return { at: V(0, 0.8, 1.2), focus: V(0, 0.95, 0.72), update({ k, u }) {
      const n = 3 + (((k % 6) + 6) % 6), near = ramp(u, 0.1, 0.2), turn = ramp(u, 0.26, 0.48) * (1 - ramp(u, 0.8, 1)), toss = ramp(u, 0.46, 0.56), fly = clamp01((u - 0.55) / 0.22), yaw = Math.PI * (1 - turn), low = (1 - near) * (1 - ramp(u, 0.26, 0.34)) + 0 * near, dn = u < 0.1 ? ramp(u, 0, 0.1) : 1 - near;
      load.forEach((g, i) => { g.visible = i < n || (i === n && fly >= 1); g.position.copy(slot(i)); }); heap.forEach((g, i) => { g.visible = i < 9 - (n - 3) - (u > 0.1 ? 1 : 0); });
      P.root.rotation.y += -yaw; stride(P, u * 26, 0.22 * (bump(u, 0.26, 0.5, 0.05) + bump(u, 0.8, 1, 0.05)), { arms: false }); const q = 1 - near * (u > 0.1 ? 1 : 0), stoop = u > 0.7 ? ramp(u, 0.9, 1) * 0.4 : Math.max(dn, 0.4 * (1 - near)); K.body(0.72 * stoop * q + 0.24 * toss * (1 - ramp(u, 0.7, 0.8)) + 0.04, 0); eyesUp(P, 0.16); void low;
      const f = V(0, 0, 1).applyAxisAngle(UP, -yaw), sx = V(1, 0, 0).applyAxisAngle(UP, -yaw), y = lerp(lerp(0.66, 1.02, near), 1.22, toss), r = lerp(0.52, 0.6, toss), c = f.clone().multiplyScalar(r).setY(y), gone = ramp(u, 0.68, 0.8);
      for (const [h, s] of [['r', 1], ['l', -1]]) K.R(h, c.clone().addScaledVector(sx, s * 0.3).add(V(0, -0.05, 0)).lerp(V(0, 0, 0).addScaledVector(sx, s * 0.4).addScaledVector(f, 0.12).setY(0.95), gone));
      carried.visible = u > 0.1 && fly < 1; const e = slot(n); carried.position.copy(c).lerp(e, fly); carried.position.y += 1.0 * fly * (1 - fly); carried.rotation.set(-6 * fly * (fly < 1 ? 1 : 0), -yaw * (1 - fly), 0);
    } };
  },  // the bard plays the lute in the square and two neighbours cannot keep still: hand in hand they whirl round (2026-12-28, the
  // critic: a thin pipe, and two listeners who stood)
  jig(K) {
    const { M, P } = K, L = lute(M); P.body.add(L); K.worked(L); const CX = 0.15, CZ = 2.0, R = 0.44, skin = V();
    K.put(cylGeo(0.2, 0.15, 0.12, 14), M.gear, -0.5, 0.06, 0.85); for (let i = 0; i < 6; i++) K.put(cylGeo(0.035, 0.035, 0.012, 10), M.gold, -0.5 + 0.09 * Math.cos(i * 1.05), 0.125, 0.85 + 0.09 * Math.sin(i * 1.05));
    const D = [['#3f6fa8', 0], ['#4f7f3c', Math.PI]].map(([c, a]) => ({ m: K.man(c, CX, CZ, 0, {}), a })); D.forEach(({ m }) => K.worked(m.root));
    const onLute = (v) => { P.root.updateMatrixWorld(true); return P.root.worldToLocal(L.localToWorld(v)); };
    return { at: V(0, 1.0, 0.4), focus: V(0, 1.05, 1.42), update({ t }) {
      // he sways and taps his foot, one hand strums, the other runs along the neck
      const beat = Math.abs(Math.sin(t * 7)); P.root.rotation.y -= 0.55; P.body.rotation.set(-0.04 + 0.05 * beat, 0.1 * Math.sin(t * 3.5), 0.09 * Math.sin(t * 3.5)); nod(P, 0.16 * beat); if (P.legs) P.legs[0].rotation.x = -0.32 * beat;
      reach(P, 'r', onLute(skin.set(0.04 + 0.07 * Math.sin(t * 14), 0.02, 0.05))); reach(P, 'l', onLute(V(0, 0.36 + 0.09 * Math.sin(t * 3.1), 0.06)));
      // round and round, a hop on each beat, leaning out against each other's hands
      const w = t * 3.4, hop = Math.abs(Math.sin(t * 7)); for (const { m, a } of D) { const q = w + a; m.root.position.set(CX + R * Math.sin(q), 0.13 * hop, CZ + R * Math.cos(q)); m.root.rotation.y = q + Math.PI; stride(m, t * 7 + a, 0.5, { arms: false }); m.body.rotation.set(-0.14, 0, 0.06 * Math.sin(t * 7)); nod(m, -0.12); reach(m, 'r', V(0.2, 1.22, R + 0.0)); reach(m, 'l', V(-0.2, 1.22, R + 0.0)); }
    } };
  },
  // one mug too many: the innkeeper sets a last mug on the tower, it sways, and he throws his arms round it; the guest dares not look
  mugs(K) {
    const { M, P } = K, y0 = 0.8, Z = 0.62, H = 0.155, N = 5, clay = [mat('#b8763a'), mat('#d39a55')]; table(K, 0.95, 0.62, y0, 0.72);
    const mug = (i) => { const g = K.worked(K.grp()); K.put(cylGeo(0.088, 0.08, H, 16), clay[i % 2], 0, H / 2, 0, g); K.put(cylGeo(0.092, 0.092, 0.02, 16), M.iron, 0, H * 0.2, 0, g); K.put(cylGeo(0.072, 0.072, 0.006, 16), mat('#3a2412'), 0, H + 0.001, 0, g); K.put(new THREE.TorusGeometry(0.05, 0.015, 7, 16), clay[i % 2], (i % 2 ? 1 : -1) * 0.105, H / 2, 0, g); return g; };
    const tower = Array.from({ length: N }, (_, i) => mug(i)), last = mug(N), G = K.man('#4f7f3c', 0.05, 1.75, Math.PI); K.worked(G.root); for (const x of [-0.36, 0.38]) mug(1).position.set(x, y0, 0.9);
    return { at: V(0, y0 + 0.4, Z), focus: V(0, 1.1, 1.2), update({ t, u }) {
      const put = ramp(u, 0.06, 0.26), go = ramp(u, 0.28, 0.38), hug = ramp(u, 0.64, 0.71) * (1 - ramp(u, 0.94, 1)), swing = go * (1 - hug) * (0.12 + 0.22 * ramp(u, 0.3, 0.6)) * Math.sin((u - 0.28) * 30), top = V(0, y0, Z);
      tower.forEach((g, i) => { const q = (i / N) ** 1.5; g.position.set(0.25 * swing * q + 0.02 * (i % 2), y0 + H * i, Z + 1.35 * swing * q); g.rotation.set(0.9 * swing * q, 0.5 * i, 0); top.set(g.position.x, y0 + H * N, Z + 1.35 * swing); });
      const h = V(0.3, 1.2, 0.36).lerp(top.clone().add(V(0, 0.1 * (1 - put), 0)), put); last.position.copy(h); last.rotation.set(1.0 * swing, 0, 0);
      K.body(0.02 + 0.12 * put * (1 - go) + 0.2 * hug, 0); eyesUp(P, -0.12 * (1 - hug), 0.55 * hug); P.root.position.z = -0.08 + 0.1 * hug;
      const free = V(0.34, 1.55 + 0.05 * Math.sin(t * 19), 0.32), hold = last.position.clone().add(V(0.09, 0.06, -0.06)); K.R('r', hold.lerp(free, go).lerp(V(0.19, 1.34, Z - 0.04), hug)); K.R('l', V(-0.32, 1.05, 0.25).lerp(V(-0.34, 1.5 + 0.05 * Math.sin(t * 19 + 1), 0.32), go).lerp(V(-0.19, 1.1, Z - 0.02), hug));
      // the guest leans back, then covers his eyes
      const f = ramp(u, 0.34, 0.46) * (1 - ramp(u, 0.86, 0.96)); G.body.rotation.x = -0.12 * f; reach(G, 'r', V(0.34, 1.0, 0.16).lerp(V(0.08, 1.66, 0.26), f)); reach(G, 'l', V(-0.34, 1.0, 0.16).lerp(V(-0.08, 1.66, 0.26), f));
    } };
  },
};
