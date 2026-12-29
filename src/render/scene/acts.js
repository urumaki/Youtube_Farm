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
import { sheep, rat, hound, boar, stag } from './beasts.js';
import { hen } from './fowl.js';
import { crow, handFalcon } from './howto/raptor.js';
import { rand01 } from '../../sim/prng.js';
import { ACTS2 } from './acts2.js';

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

export { V, lerp, clamp01, ease, span, ramp, bump, mat, hammer, table, eyesUp };

export const ACTS = {
  // the mason's block: blow by blow the stone falls away, and there was a hen inside
  mason(K) {
    const { M, P } = K, Z = 0.86, y0 = 0.62, pale = mat('#cfc8b8'), rough = mat('#b9b2a2'), stone = mat('#e6e0d2'); K.put(boxGeo(0.86, y0, 0.86), M.wood, 0, y0 / 2, Z); K.put(boxGeo(0.94, 0.06, 0.94), M.woodDark, 0, y0 - 0.03, Z); for (const [x, y, z, s] of [[0.85, 0.2, 1.3, 0.4], [0.75, 0.17, 0.4, 0.34]]) K.put(boxGeo(s * 1.4, s, s * 1.2), pale, x, y, z).rotation.y = x;
    const H = K.worked(K.grp(0, y0, Z)); K.put(boxGeo(0.44, 0.08, 0.5), stone, 0, 0.04, 0, H); K.put(new THREE.SphereGeometry(0.19, 18, 14).scale(0.85, 0.85, 1.15), stone, 0, 0.25, 0, H); K.put(new THREE.SphereGeometry(0.105, 16, 12), stone, 0, 0.5, 0.17, H); K.put(cylGeo(0.075, 0.12, 0.2, 14).rotateX(0.35), stone, 0, 0.4, 0.13, H); K.put(new THREE.ConeGeometry(0.038, 0.11, 8).rotateX(Math.PI / 2), stone, 0, 0.49, 0.3, H); for (let i = 0; i < 3; i++) K.put(new THREE.SphereGeometry(0.034, 10, 8), stone, 0, 0.61 - 0.012 * i, 0.22 - 0.055 * i, H); for (let i = 0; i < 3; i++) K.put(new THREE.SphereGeometry(0.1, 12, 9).scale(0.4, 1.35, 0.6).rotateX(-0.5 - 0.22 * i), stone, 0, 0.38 - 0.035 * i, -0.22 - 0.03 * i, H); for (const s of [-1, 1]) K.put(new THREE.SphereGeometry(0.12, 12, 9).scale(0.35, 0.75, 1.2), stone, s * 0.15, 0.26, -0.02, H);
    // the stone round it, in four pieces, each off at its blow
    const C = [[0.54, 0.3, 0.42, 0, 0.55, -0.19], [0.54, 0.3, 0.38, 0, 0.55, 0.21], [0.54, 0.4, 0.42, 0, 0.2, -0.19], [0.54, 0.4, 0.38, 0, 0.2, 0.21]].map(([w, h, d, x, y, z]) => { const m = K.worked(K.put(boxGeo(w, h, d), rough, x, y0 + y, Z + z)); m.userData.home = m.position.clone(); return m; });
    const ch = new THREE.Group(); K.put(cylGeo(0.022, 0.022, 0.3, 8).translate(0, 0.03, 0), mat('#c3ccd2', { metalness: 0.5, roughness: 0.35 }), 0, 0, 0, ch); K.put(boxGeo(0.07, 0.07, 0.014), mat('#c3ccd2', { metalness: 0.5, roughness: 0.35 }), 0, 0.2, 0, ch); K.worked(ch);
    const MA = hammer(K, (g, l) => { K.put(cylGeo(0.075, 0.09, 0.2, 14).rotateX(Math.PI / 2), M.wood, 0, l, 0, g); }, 0.26), chips = K.bits(12, new THREE.DodecahedronGeometry(0.03, 0), pale, { from: (i) => V(-0.12, y0 + 0.45, Z - 0.28 + 0.03 * i), v: (i) => V(-1.4 * K.rnd('ax', i), 1 + 1.4 * K.rnd('ay', i), 1.6 * (K.rnd('az', i) - 0.6)), g: 6, life: 0.6 }), puff = K.bits(10, new THREE.SphereGeometry(0.06, 8, 6), mat('#efe9dc', { transparent: true, opacity: 0.6 }), { from: () => V(0, y0 + 0.5, Z - 0.1), v: (i) => V(0.8 * (K.rnd('px', i) - 0.5), 0.3 * K.rnd('py', i), 1.6 + K.rnd('pz', i)), g: 0.4, life: 0.6 });
    return { at: V(-0.05, y0 + 0.45, Z - 0.3), focus: V(0, 1.1, 0.5), update({ t, s, hit, period }) {
      const c = s / period, n = Math.floor(c), u = c - n, work = n < 4, h = work ? lift(u, hit) : 1, end = s - 4 * period, blowing = bump(end, 0.1, 0.75, 0.15);
      C.forEach((m, i) => { const a = s - (i + hit) * period, H0 = m.userData.home; if (a <= 0) { m.position.copy(H0); m.rotation.set(0, 0, 0); m.visible = true; return; } const sd = i % 2 ? 1 : -1; m.position.set(H0.x - 0.95 * Math.min(a, 0.7), Math.max(0.12, H0.y + 0.5 * a - 5 * a * a), H0.z + sd * 0.5 * Math.min(a, 0.7)); m.rotation.set(sd * 2.5 * Math.min(a, 0.55), 0, 3.2 * Math.min(a, 0.55)); m.visible = a < 1.5; });
      const y = y0 + (n < 2 ? 0.62 : 0.32), z = Z - 0.3 + (n === 1 && work ? 0.12 : n === 3 ? 0.04 : 0), T = V(-0.1, y, z), D = V(0.05, -0.95, 0.75).normalize();
      K.body(0.16 + 0.05 * (1 - h) + 0.12 * blowing, 0); eyesUp(P, 0.24 + 0.1 * blowing);
      if (work) { const l = T.clone().addScaledVector(D, -0.2); K.R('r', l); K.hold(ch, 'r', D, V(0, 1, 0)); const top = T.clone().addScaledVector(D, -0.34); K.R('l', V(top.x - 0.26, top.y + 0.1, top.z + 0.02).lerp(V(-0.46, 1.1, 0.34), h)); K.hold(MA, 'l', V(1, 0.02, 0.05).lerp(V(0.05, 1, 0.12), h), V(0, 1, -0.75).lerp(V(0, 0.4, 1), h)); }
      else { const w = ramp(end, 0.7, 0.95); void w; K.R('r', V(0.42, 1.0, 0.3)); K.hold(ch, 'r', V(0, -1, 0.3), V(0, 0, 1)); K.R('l', V(-0.42, 1.0, 0.25)); K.hold(MA, 'l', V(0, 1, 0.3), V(0, 0, 1)); }
      chips((u - hit) * period, work && u > hit); puff(end - 0.15, end > 0.15 && end < 0.9); void t;
    } };
  },

  // the tree: two blows, and down it comes, slowly, then all at once; he calls out, and jumps at the crash
  timber(K) {
    const { M, P } = K, Z = 0.92, bark = mat('#7a5230'), heart = mat('#edc88c'), leaf = [mat('#3f7a3a'), mat('#4a8a42'), mat('#357034')], CUT = 0.62;
    K.put(cylGeo(0.2, 0.27, CUT, 14), bark, 0.1, CUT / 2, Z); K.put(cylGeo(0.19, 0.19, 0.012, 14), heart, 0.1, CUT + 0.004, Z); const T = K.worked(K.grp(0.1, CUT, Z)); K.put(cylGeo(0.11, 0.2, 1.8, 14), bark, 0, 0.9, 0, T); K.put(cylGeo(0.185, 0.185, 0.01, 14), heart, 0, 0.001, 0, T); [[0.9, 1.25, 1.62], [0.74, 1.1, 2.25], [0.52, 0.95, 2.85]] /* (the lowest branches above his head) */.forEach(([r, h, y], i) => { K.put(new THREE.ConeGeometry(r, h, 11), leaf[i], 0, y + h / 2 - 0.2, 0, T); });
    const wedge = [0, 1].map((i) => { const m = K.worked(K.put(cylGeo(0.215, 0.215, 0.1 + 0.07 * i, 14, 1, false, 0, 1.6).rotateY(Math.PI + 0.3), heart, 0.092, CUT + 0.0, Z - 0.004)); return m; });
    const A = new THREE.Group(), steel = mat('#d3dade', { metalness: 0.6, roughness: 0.3 }); K.put(cylGeo(0.024, 0.029, 0.95, 8).translate(0, 0.32, 0), mat('#c08a4e'), 0, 0, 0, A); K.put(boxGeo(0.04, 0.26, 0.2).translate(0, 0, 0.08), steel, 0, 0.74, 0, A); K.put(boxGeo(0.07, 0.12, 0.1), steel, 0, 0.74, -0.02, A); K.worked(A);
    const FALLAX = V(Math.cos(1.05), 0, -Math.sin(1.05)); T.scale.setScalar(0.92);
    const chips = K.bits(12, boxGeo(0.07, 0.02, 0.05), heart, { from: () => V(-0.08, CUT + 0.02, Z - 0.16), v: (i) => V(-1.6 * K.rnd('tx', i), 1.2 + 1.4 * K.rnd('ty', i), 1.4 * (K.rnd('tz', i) - 0.6)), g: 6, life: 0.6 }), dust = K.bits(18, new THREE.SphereGeometry(0.16, 9, 7), mat('#94795a', { transparent: true, opacity: 0.45 }), { from: (i) => V(0.6 + 0.1 * i + 0.6 * (K.rnd('ux', i) - 0.5), 0.1, Z + 0.5 + 0.09 * i), v: (i) => V(2.2 * (K.rnd('uv', i) - 0.5), 0.9 * K.rnd('uw', i), 1.2 * (K.rnd('uz', i) - 0.3)), g: 0.8, life: 0.9 });
    return { at: V(0, CUT, Z - 0.1), focus: V(0.1, 1.45, 1.35), update({ t, s, hit, period }) {
      const c = s / period, n = Math.floor(c), u = c - n, work = n < 2, h = work ? lift(u, hit, 0.16) : 0, g = s - (1 + hit) * period - 0.12, FALL = 1.15, q = clamp01(g / FALL), ang = 1.5 * q ** 2.6 - (g > FALL ? 0.05 * Math.sin((g - FALL) * 16) * Math.exp(-(g - FALL) * 5) : 0), after = g - FALL, call = bump(g, 0.05, FALL + 0.05, 0.15), jump = after > 0 ? Math.max(0, Math.sin(after * 9)) * (after < 0.35 ? 1 : 0) : 0;
      T.quaternion.setFromAxisAngle(FALLAX, ang); wedge.forEach((m, i) => { m.visible = s > (i + hit) * period && g < 0.05; }); T.position.set(0.1, CUT + (n === 0 || g < 0 ? 0 : 0.02), Z);
      P.root.position.set(0, 0.26 * jump, -0.12 * ramp(g, 0, 0.4)); K.body(work ? 0.16 - 0.2 * h : -0.08 * call, work ? 0.25 - 0.55 * h : 0); eyesUp(P, work ? 0.14 : -0.35 * call + 0.1 * ramp(after, 0, 0.2));
      if (work) { const G = V(-0.12, 0.92, 0.3).lerp(V(-0.42, 1.32, -0.06), h), dir = V(0.12, -0.32, 0.55).lerp(V(-0.35, 0.8, -0.45), h); K.R('l', G); K.hold(A, 'l', dir, V(1, -0.1, 0.2)); K.R('r', G.clone().addScaledVector(dir.clone().normalize(), 0.24)); }
      else { K.R('l', V(-0.42, 0.92, 0.1).lerp(V(-0.13, 1.62, 0.3), 0)); K.hold(A, 'l', V(0, -1, 0.35), V(0, 0, 1)); K.R('r', V(0.35, 0.95, 0.2).lerp(V(0.12, 1.6, 0.32), call).lerp(V(0.45, 1.95 + 0.05 * Math.sin(t * 10), 0.1), ramp(after, 0.35, 0.6))); }
      chips((u - hit) * period, work && u > hit); dust(after, after > 0 && after < 1.1);
    } };
  },

  // the butcher cuts a string of sausages: a piece goes over the counter at every blow, and the dog has it before it lands
  dogchop(K) {
    const { M, P } = K, top = 1.0, meat = mat('#b5503a', { roughness: 0.5 }), KX = 0.22, KZ = 1.97, YAW = Math.PI + 1.45, DX = Math.sin(YAW), DZ = Math.cos(YAW), S = (x, y, z, r = 0, parent = K.props) => { const m = K.worked(K.put(new THREE.CapsuleGeometry(0.052, 0.15, 6, 12).rotateX(Math.PI / 2), meat, x, y, z, parent)); m.rotation.x = r; return m; };
    K.put(boxGeo(0.6, 0.07, 0.62), mat('#d9b070'), 0, top + 0.035, 0.72); const links = [0, 1, 2, 3].map((i) => S(-0.02, top + 0.12, 0.84 - 0.235 * i)); for (const [x, z] of [[-0.72, 0.8], [0.72, 0.85]]) { K.put(cylGeo(0.22, 0.17, 0.12, 14), M.wood, x, top + 0.06, z); for (let i = 0; i < 6; i++) S(x + 0.1 * Math.cos(i * 1.1), top + 0.15 + 0.03 * (i % 2), z + 0.08 * Math.sin(i * 1.1), 0.3 * i); }
    const D = hound({ coat: '#8a5a32' }), g = K.worked(K.grp(KX, 0, KZ)); g.add(D.g); D.g.scale.setScalar(1.22); g.rotation.y = YAW; const fly = S(0, 0, 0), cl = new THREE.Group(); K.put(cylGeo(0.022, 0.026, 0.18, 8).translate(0, 0.02, 0), M.woodDark, 0, 0, 0, cl); K.put(boxGeo(0.014, 0.3, 0.17).translate(0, 0.25, 0.05), mat('#dfe6ea', { metalness: 0.6, roughness: 0.3 }), 0, 0, 0, cl); K.worked(cl);
    return { at: V(0, top + 0.12, 0.8), focus: V(0, 1.25, 1.5), update({ t, u, hit, period }) {
      const h = lift(u, hit), a = (u - hit + (u < hit ? 1 : 0)) * period, F = 0.5, q = clamp01(a / F), got = a > F, jump = 4 * clamp01((a - 0.08) / 0.84) * (1 - clamp01((a - 0.08) / 0.84)), y = 0.62 * jump;
      K.body(0.16 + 0.08 * (1 - h), 0); eyesUp(P, 0.25 - 0.2 * bump(u, hit + 0.05, hit + 0.4, 0.08)); K.R('r', V(0.05, top + 0.2, 0.66).lerp(V(0.14, 1.72, 0.36), h)); K.hold(cl, 'r', V(0, 0.12, 1).lerp(V(0, 1, 0.2), h), V(0, -1, 0).lerp(V(0, -0.2, 1), h)); K.R('l', V(-0.16, top + 0.16, 0.5));
      const feed = ramp(u, hit + 0.2, Math.min(1, hit + 0.45)) + (u < hit ? 1 : 0); links.forEach((m, i) => { m.position.z = 0.84 - 0.235 * i + (u >= hit ? -0.235 + 0.235 * feed : 0); m.visible = !(i === 0 && u >= hit && feed < 0.02); if (i === 3) m.visible = feed > 0.6; });
      g.position.set(KX, y, KZ); D.g.rotation.x = -0.75 * jump; D.legs.forEach((l, i) => { l.rotation.x = (i < 2 ? 0.8 : -0.9) * jump + (jump > 0 ? 0 : 0.0); }); D.tail.rotation.z = 0.6 * Math.sin(t * 17); D.head.rotation.x = -0.35 * (1 - q) + (got ? 0.12 * Math.sin(t * 22) : 0); D.head.rotation.y = -0.85 * (u < hit ? 1 : 1 - q); // (waiting, his face in the picture: only an ear was seen)
      g.updateMatrixWorld(true); const mouth = K.props.worldToLocal(D.head.localToWorld(V(0, -0.02, 0.17))), from = V(-0.02, top + 0.14, 0.86); fly.visible = u >= hit; if (!got) { fly.position.copy(from).lerp(V(KX + 0.42 * DX, 1.35, KZ + 0.42 * DZ), q); fly.position.y += 4 * 0.42 * q * (1 - q); fly.rotation.x = q * 7; } else { fly.position.copy(mouth); fly.rotation.set(0, Math.PI / 2, 0); }
    } };
  },

  // smoke first: the bees whirl, two puffs and they sink; then the straw hive is lifted, and there is the comb
  smoker(K) {
    const { M, P } = K, Z = 0.98, y0 = 0.52, straw = M.hay, honey = mat('#f0a21e', { roughness: 0.25, emissive: '#a85a00', emissiveIntensity: 0.55 }); K.put(boxGeo(1.9, 0.08, 0.72), M.wood, 0.25, y0 - 0.04, Z); for (const x of [-0.6, 1.1]) K.put(boxGeo(0.1, y0 - 0.08, 0.6), M.woodDark, x, (y0 - 0.08) / 2, Z);
    const skep = (x) => { const g = K.worked(K.grp(x, y0, Z)); for (let i = 0; i < 7; i++) { const a = i / 7, r = 0.31 * Math.sqrt(1 - (a * 0.95) ** 2.4); K.put(new THREE.TorusGeometry(r, 0.042, 8, 26).rotateX(Math.PI / 2), straw, 0, 0.04 + 0.066 * i, 0, g); K.put(cylGeo(r, r, 0.06, 20, 1, true), straw, 0, 0.04 + 0.066 * i, 0, g); } K.put(new THREE.SphereGeometry(0.11, 12, 8), straw, 0, 0.47, 0, g); return g; };
    const A = skep(-0.2), B = skep(0.86); void B; K.put(boxGeo(0.02, 0.09, 0.12), mat('#2a1c10'), -0.43, y0 + 0.07, Z); const comb = [-0.13, 0, 0.13].map((z, i) => { const m = K.worked(K.put(cylGeo(0.19, 0.19, 0.06, 18, 1, false, 0, Math.PI * 2).rotateX(Math.PI / 2), honey, -0.14, y0 + 0.2, Z + z)); m.scale.setScalar(i === 1 ? 1 : 0.85); return m; });
    const drip = [0, 1, 2].map((i) => K.worked(K.put(new THREE.SphereGeometry(0.028, 8, 6).scale(1, 1.6, 1), honey, -0.2 + 0.09 * i, 0, Z - 0.1 + 0.08 * i)));
    const bee = () => { const g = K.worked(K.grp()); K.put(new THREE.SphereGeometry(0.034, 10, 8).scale(0.85, 0.85, 1.35), mat('#f4b922'), 0, 0, 0, g); for (const z of [-0.012, 0.02]) K.put(new THREE.TorusGeometry(0.03, 0.007, 5, 14), mat('#1c1410'), 0, 0, z, g); for (const s of [-1, 1]) K.put(new THREE.SphereGeometry(0.03, 8, 5).scale(1.1, 0.15, 0.6), mat('#ffffff', { transparent: true, opacity: 0.75 }), s * 0.035, 0.03, 0, g); return g; }, bees = Array.from({ length: 22 }, bee);
    const can = new THREE.Group(), tin = mat('#c9d1d6', { metalness: 0.55, roughness: 0.35 }); K.put(cylGeo(0.085, 0.085, 0.2, 16), tin, 0, 0.1, 0, can); K.put(new THREE.ConeGeometry(0.085, 0.16, 16), tin, 0, 0.27, 0, can); K.put(boxGeo(0.03, 0.17, 0.13), mat('#7a4a28'), 0, 0.09, -0.13, can); K.worked(can);
    const fog = new THREE.MeshStandardMaterial({ color: '#e4e4e0', transparent: true, opacity: 0.4, roughness: 1, depthWrite: false }), puffs = Array.from({ length: 22 }, () => { const m = K.worked(K.put(new THREE.SphereGeometry(0.1, 10, 8), fog)); m.castShadow = false; return m; });
    return { at: V(-0.12, y0 + 0.3, Z - 0.2), focus: V(0.02, 1.08, 0.6), update({ t, s }) {
      const calm = ramp(s, 0.7, 1.7), up = ramp(s, 1.75, 2.35), sq = Math.max(bump(s, 0.25, 0.6, 0.1), bump(s, 0.95, 1.3, 0.1)), smoke = 1 - ramp(s, 1.45, 1.75);
      A.position.set(-0.14, y0 + 0.62 * up, Z - 0.1 * up); A.rotation.set(-0.25 * up, 0, 0.12 * up);
      K.body(0.16 + 0.05 * sq - 0.1 * up, 0); eyesUp(P, 0.25 - 0.05 * up);
      const N = V(-0.26, 1.08, 0.36); K.R('l', N.clone().lerp(V(-0.42, y0 + 0.78, Z - 0.34), ramp(s, 1.45, 1.75)).add(V(0, 0.0, 0))); K.hold(can, 'l', V(0.12, -0.5, 1), V(0, 1, 0)); if (s < 1.62) can.position.set(0, 0, 0); else { K.props.add(can); can.position.set(-0.6, y0 + 0.0, Z - 0.05); can.quaternion.identity(); } K.R('r', V(0.1, 1.02, 0.3).lerp(V(0.24, y0 + 0.78, Z - 0.3), ramp(s, 1.45, 1.75))); if (up > 0) { K.R('l', V(-0.42, y0 + 0.16 + 0.62 * up, Z - 0.14 - 0.1 * up)); K.R('r', V(0.18, y0 + 0.16 + 0.62 * up, Z - 0.2 - 0.1 * up)); }
      puffs.forEach((m, i) => { const st = (i < 11 ? 0.3 : 1.0) + 0.03 * (i % 11), a = s - st, k = a / 1.0; m.visible = k > 0 && k < 1; if (!m.visible) return; const o = V(-0.22, 0.98, 0.72); m.position.set(o.x + 0.35 * (K.rnd('sx', i) - 0.5) * k, o.y - 0.12 * k + 0.35 * k * k + 0.25 * (K.rnd('sy', i) - 0.5) * k, o.z + (0.5 + 0.2 * K.rnd('sz', i)) * ease(Math.min(1, k * 1.6))); m.scale.setScalar(0.5 + 2.0 * k); }); fog.opacity = 0.3 * Math.max(0.2, smoke); drip.forEach((m, i) => { const q = (s * 0.9 + i * 0.37) % 1; m.visible = up > 0.5; m.position.y = y0 + 0.62 * up + 0.02 - 0.45 * q * q; });
      bees.forEach((g, i) => { const w = lerp(5.5, 1.3, 0) , a = i * 2.4 + t * (w + 0.13 * i), r = lerp(0.42 + 0.28 * K.rnd('br', i), 0.24 + 0.14 * K.rnd('bs', i), calm), y = lerp(y0 + 0.35 + 0.55 * K.rnd('by', i) + 0.08 * Math.sin(t * 7 + i), y0 + 0.03, calm); const still = calm > 0.97 ? i * 2.4 + 1.75 * (w + 0.13 * i) : a; g.position.set(-0.12 + r * Math.cos(still) * (1 + 0.25 * calm), y, Z + r * Math.sin(still)); g.rotation.y = -still; });
    } };
  },

  // sacks onto the cart: swung up one after the other, and the heap leans more with each
  loadcart(K) {
    const { M, P } = K, CZ = 1.85, bed = 0.74, sackM = [mat('#cdb38a'), mat('#bfa274'), mat('#d8c29c')], sack = (i = 0) => { const g = K.worked(K.grp()); K.put(new THREE.SphereGeometry(0.2, 14, 10).scale(1.05, 0.78, 1.4), sackM[i % 3], 0, 0, 0, g); K.put(new THREE.ConeGeometry(0.075, 0.13, 10).rotateX(Math.PI / 2 + Math.PI), sackM[i % 3], 0, 0.02, -0.28, g); K.put(new THREE.TorusGeometry(0.045, 0.014, 6, 12), mat('#7a4a28'), 0, 0.02, -0.24, g); return g; };
    const cart = K.worked(K.grp(0.05, 0, CZ)); K.put(boxGeo(0.95, 0.07, 1.5), M.wood, 0, bed - 0.04, 0, cart); for (const x of [-0.45, 0.45]) K.put(boxGeo(0.05, 0.2, 1.5), M.wood, x, bed + 0.08, 0, cart); K.put(boxGeo(0.95, 0.2, 0.05), M.wood, 0, bed + 0.08, 0.74, cart); for (const x of [-0.56, 0.56]) { K.put(new THREE.TorusGeometry(0.36, 0.045, 8, 28).rotateY(Math.PI / 2), M.woodDark, x, 0.4, 0.05, cart); for (let i = 0; i < 4; i++) K.put(boxGeo(0.045, 0.7, 0.05).rotateX((i * Math.PI) / 4), M.woodDark, x, 0.4, 0.05, cart); } K.put(boxGeo(0.07, 0.6, 0.07), M.woodDark, 0, 0.35, -0.66, cart);
    const heap = K.grp(0, bed, 0, cart), SP = [[-0.2, 0.17, -0.35], [0.22, 0.17, -0.3], [-0.2, 0.17, 0.25], [0.22, 0.17, 0.3], [0.0, 0.48, -0.15], [0.02, 0.48, 0.28], [-0.05, 0.75, 0.05], [0.05, 1.02, -0.03], [-0.04, 1.29, 0.04], [0.05, 1.56, -0.02]], on = SP.map((p, i) => { const g = sack(i); heap.add(g); g.position.set(...p); g.rotation.y = 1.57 + 0.5 * Math.sin(i * 2); return g; }), FIRST = 6;
    const wait = [[-0.72, 0.18, 0.15], [-0.78, 0.18, 0.6], [-0.7, 0.48, 0.36]].map((p, i) => { const g = sack(i + 1); g.position.set(...p); g.rotation.y = i; return g; }), F = sack(1);
    if (K.goods === 'potatoes') { K.put(cylGeo(0.24, 0.18, 0.24, 14), M.wood, -0.85, 0.12, 1.2); for (let i = 0; i < 14; i++) { const l = i < 8 ? 0 : i < 13 ? 1 : 2, a = i * (l ? 1.26 : 0.79), r = [0.15, 0.08, 0][l]; K.put(new THREE.SphereGeometry(0.075, 9, 7).scale(1.3, 0.85, 1), M.potato, -0.85 + r * Math.cos(a), 0.27 + 0.09 * l, 1.2 + r * Math.sin(a)); } } // (the Potato Merchant's basket)
    return { at: V(0, bed + 0.5, CZ - 0.4), focus: V(-0.08, 1.2, 1.62), update({ t, s, period }) {
      const c = s / period, n = Math.min(3, Math.floor(c)), done = c >= 3, slide = Math.max(0, s - 3 * period - 0.12), u = done ? 0 : c - n, bend = 1 - ramp(u, 0.12, 0.34) * 1, sw = ramp(u, 0.2, 0.5), f = clamp01((u - 0.5) / 0.22), N = Math.min(FIRST + n, SP.length - 1), land = (u - 0.72) * period, shake = Math.exp(-Math.max(0, land < 0 ? land + period : land) * 3.2), lean = 0.02 * n, calm = 1 - ramp(slide, 0.1, 0.7);
      wait.forEach((g, i) => { g.visible = i < 3 - n; }); heap.rotation.z = (0.045 + 2.2 * lean) * Math.sin(t * 5) * (0.35 + shake) * calm; heap.rotation.x = (0.03 + lean) * shake * calm * Math.sin(t * 9); cart.position.y = -0.015 * shake; on.forEach((g, i) => { g.visible = i < FIRST + n || (i === N && u > 0.72 && n < 4); });
      // the fourth is one too many: the top of the heap comes down on our side, and he takes his head in his hands
      for (let i = FIRST; i < SP.length; i++) { const g = on[i], p = SP[i], q = Math.min(1, slide / (0.42 + 0.09 * (i - FIRST))), side = 0.95 + 0.22 * (i - FIRST); g.position.set(p[0] - side * q, p[1] + (-0.56 - p[1]) * q * q, p[2] + 0.36 * (i - FIRST - 1) * q); g.rotation.z = 2.8 * q; }
      const low = V(-0.38, 0.55, 0.42), up = V(0.0, 1.35, 0.55), H = low.clone().lerp(up, sw); K.body(0.55 * (1 - sw) * (1 - ramp(u, 0.72, 1) * 0) - 0.12 * bump(u, 0.42, 0.75, 0.12), -0.4 * (1 - sw)); if (u > 0.72) K.body(0.55 * ramp(u, 0.76, 1), -0.4 * ramp(u, 0.76, 1)); eyesUp(P, 0.25 * (1 - sw) - 0.15 * sw);
      const h = u > 0.6 ? up.clone().add(V(0, 0.1, 0.05)).lerp(low, ramp(u, 0.74, 1)) : H; K.R('r', h.clone().add(V(0.2, 0, 0))); K.R('l', h.clone().add(V(-0.2, 0, 0))); void bend;
      heap.updateMatrixWorld(true); const T = K.props.worldToLocal(heap.localToWorld(V(...SP[N]))), st = up.clone().add(V(0, 0.08, 0.1)); F.visible = !done && u < 0.72; if (done) { const k = ramp(slide, 0.02, 0.2); K.body(-0.1 * k); eyesUp(P, 0.2 * k); for (const [q, x] of [['r', 1], ['l', -1]]) K.R(q, V(x * 0.2, 1.4, 0.5).lerp(V(x * 0.34, 1.78, 0.1), k)); } if (f <= 0) F.position.copy(H).add(V(0, 0.08, 0.1)); else { F.position.copy(st).lerp(T, f); F.position.y += 4 * 0.35 * f * (1 - f); } F.rotation.set(-1.2 * f * 0, 1.57 * f, 0);
    } };
  },

  // the carpenter's nails: two go in with a blow each, the third blow finds his thumb; he hops, and the hammer falls on the bench
  nails(K) {
    const { M, P } = K, y0 = 0.82, pale = mat('#e0b878'), steel = mat('#aeb8bf', { metalness: 0.6, roughness: 0.35 }); table(K, 0.8, 1.35, y0, 0.98);
    K.put(boxGeo(0.4, 0.07, 1.15), pale, -0.08, y0 + 0.035, 0.98); K.put(boxGeo(0.34, 0.42, 0.07), pale, -0.08, y0 + 0.28, 1.44); for (let i = 0; i < 4; i++) K.put(boxGeo(0.3, 0.05, 1.5), pale, 0.72, 0.04 + 0.055 * i, 1.0 + 0.05 * (i % 2)); K.put(boxGeo(0.3, 0.05, 1.3), pale, -0.62, 0.03, 1.2).rotation.y = 0.2;
    const Z = [0.72, 0.92, 1.12], top = y0 + 0.07, nails = Z.map((z) => { const g = K.worked(K.grp(-0.1, top, z)); g.scale.set(1.9, 1.15, 1.9); K.put(cylGeo(0.013, 0.013, 0.17, 8).translate(0, 0.02, 0), steel, 0, 0, 0, g); K.put(cylGeo(0.034, 0.034, 0.018, 12), steel, 0, 0.11, 0, g); return g; });
    const H = hammer(K, (g, l) => { K.put(boxGeo(0.085, 0.09, 0.2), M.iron, 0, l, 0.01, g); }, 0.34), thumb = K.worked(K.put(new THREE.SphereGeometry(0.058, 16, 12).scale(0.85, 1.25, 0.85), mat('#ea6a52', { emissive: '#a02010', emissiveIntensity: 0.35 }))), stars = K.bits(7, new THREE.OctahedronGeometry(0.045, 0), mat('#ffd23c', { emissive: '#c98a00', emissiveIntensity: 0.8 }), { from: () => V(-0.12, top + 0.16, Z[2]), v: (i) => V(1.6 * Math.cos(i * 0.9) - 0.4, 1.8 + 0.5 * (i % 3), 1.6 * Math.sin(i * 0.9)), g: 5, life: 0.75 });
    return { at: V(-0.1, top, 0.92), focus: V(-0.05, 1.12, 0.6), update({ t, s, hit, period }) {
      const c = s / period, n = Math.floor(c) % 4, u = c - Math.floor(c), h = lift(u, hit), age = (n - 2 + u - hit) * period, ouch = n === 2 ? (u > hit ? 1 : 0) : n === 3 ? 1 - ramp(u, 0.86, 1) : 0, N = Math.min(2, n);
      nails.forEach((g, i) => { const inn = i < n && i < 2 || (i === n && i < 2 && u >= hit); g.position.y = top - (inn ? 0.1 : 0); });
      const X = V(-0.06, top + (N === 2 ? 0.14 : 0.13 - (u >= hit ? 0.1 : 0)), Z[N]), low = V(X.x + 0.02, X.y + 0.06, X.z - 0.36), high = V(0.16, 1.42, 0.42);
      K.body(0.2 - 0.12 * ouch, 0); eyesUp(P, 0.3 - 0.35 * ouch, ouch ? -0.5 : 0); const hop = ouch * Math.abs(Math.sin(t * 9)); P.root.position.y = 0.16 * hop;
      if (P.legs) { legPose(P, 0, -0.9 * hop, 1.2 * hop); legPose(P, 1, 0, 0); }
      if (n < 3) { K.R('r', low.clone().lerp(high, h * (ouch ? 0.2 : 1))); K.hold(H, 'r', V(-0.1 * (1 - h), -0.02 + 1.1 * h, 1 - 0.75 * h), V(0, -1, 1.2 * h)); }
      else { const f = clamp01(u / hit) ** 2, y = lerp(1.3, top + 0.1, f) + (u > hit ? 0.06 * Math.abs(Math.sin((u - hit) * 14)) * Math.exp(-(u - hit) * 9) : 0); if (H.parent !== K.props) K.props.add(H); H.position.set(0.16, y - 0.05, 0.5); H.rotation.set(Math.PI / 2 + 2.2 * (1 - f), Math.PI / 2, 0); K.R('r', V(-0.2, 1.42, 0.36)); }
      const L = V(-0.16, top + 0.07, Z[N]), sh = V(-0.32 + 0.05 * Math.sin(t * 33), 1.6 + 0.07 * Math.sin(t * 27), 0.62); K.R('l', L.lerp(sh, ouch * (n === 2 ? ramp(u, hit + 0.04, hit + 0.2) : 1)));
      thumb.visible = ouch > 0.05 && age > 0; thumb.position.copy(K.at('l')).add(V(-0.03, 0.09, 0.02)); thumb.scale.setScalar(0.7 + 0.5 * Math.min(1, Math.max(0, age) * 2) + 0.12 * Math.sin(t * 15)); stars(age, age > 0 && age < 0.9);
    } };
  },

  // the crier on a crate: the bell, then the scroll, which falls open, runs down the crate and away over the stones; it has no end
  proclaim(K) {
    const { M, P } = K, UPC = 0.42, paper = mat('#f6eed8', { side: THREE.DoubleSide }), ink = new THREE.MeshBasicMaterial({ color: '#5a4632' }), W = 0.4, HY = 1.62 + UPC - 0.1, X0 = -0.42, Zs = 0.42;
    K.put(boxGeo(0.8, UPC - 0.05, 0.72), M.wood, 0, (UPC - 0.05) / 2, 0.02); K.put(boxGeo(0.88, 0.05, 0.8), M.woodDark, 0, UPC - 0.025, 0.02);
    const hang = K.worked(K.grp(X0, HY, Zs)), sheet = K.put(boxGeo(0.01, 1, W).translate(0, -0.5, 0), paper, 0, 0, 0, hang), rows = Array.from({ length: 13 }, (_, i) => { const m = K.put(boxGeo(0.006, 0.022, W * (0.42 + 0.36 * K.rnd('ln', i))), ink, -0.01, -0.14 - 0.13 * i, 0, hang); m.castShadow = false; return m; });
    const run = K.worked(K.grp(X0, 0.02, Zs)), floor = K.put(boxGeo(1, 0.008, W).translate(-0.5, 0, 0), paper, 0, 0, 0, run), marks = Array.from({ length: 13 }, (_, i) => { const m = K.put(boxGeo(0.024, 0.005, W * (0.42 + 0.36 * K.rnd('lm', i))), ink, -0.12 - 0.13 * i, 0.008, 0, run); m.castShadow = false; return m; });
    const roll = K.worked(K.grp()); K.put(cylGeo(1, 1, W + 0.02, 18).rotateX(Math.PI / 2), paper, 0, 0, 0, roll); K.put(cylGeo(0.35, 0.35, W + 0.14, 10).rotateX(Math.PI / 2), M.woodDark, 0, 0, 0, roll); K.worked(K.put(cylGeo(0.026, 0.026, W + 0.16, 10).rotateX(Math.PI / 2), M.woodDark, X0, HY + 0.01, Zs));
    const bell = new THREE.Group(); K.put(new THREE.LatheGeometry([[0.03, 0.3], [0.07, 0.27], [0.09, 0.16], [0.14, 0.05], [0.15, 0.03]].map(([r, y]) => new THREE.Vector2(r, y)), 20), mat('#e6b43c', { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide, emissive: '#5a3a00', emissiveIntensity: 0.4 }), 0, 0.02, 0, bell); K.put(cylGeo(0.022, 0.026, 0.2, 8), M.wood, 0, 0.38, 0, bell); K.worked(bell);
    const F = [['#7b5a3a', 1.15, 1.0], ['#4f6f8a', 0.35, 1.5], ['#8a3f4a', 1.05, 2.0]].map(([c, x, z]) => K.man(c, x, z, Math.PI));
    return { at: V(X0, 1.4, Zs), focus: V(-0.05, 1.2, 1.12), update({ t, s }) {
      const fall = clamp01((s - 0.55) / 0.42) ** 2, go = ease(clamp01((s - 0.97) / 1.7)), len = lerp(0.12, HY - 0.03, fall), out = 1.3 * go, ring = 1 - ramp(s, 0.45, 0.7) * (1 - ramp(s, 2.5, 2.8)), r = lerp(0.085, 0.045, 0.45 * fall + 0.55 * go);
      P.root.position.y = UPC; K.body(-0.06 + 0.03 * Math.sin(t * 6) + 0.1 * bump(s, 0.9, 1.5, 0.2), 0); eyesUp(P, -0.1 + 0.28 * bump(s, 0.95, 2.4, 0.25), -0.3 * bump(s, 0.95, 2.4, 0.25));
      sheet.scale.y = len; rows.forEach((m) => { m.visible = -m.position.y < len - 0.03; }); run.visible = go > 0; floor.scale.x = Math.max(0.001, out); marks.forEach((m) => { m.visible = -m.position.x < out - 0.03; });
      roll.scale.set(r, r, 1); roll.position.set(go > 0 ? X0 - out : X0 - 0.03, go > 0 ? r + 0.02 : HY - len + 0.02, Zs); roll.rotation.z = go > 0 ? out * 9 : len * 9;
      K.R('l', V(X0 + 0.01, HY, Zs - W / 2 + 0.05)); const sw = Math.sin(t * 19) * ring; K.R('r', V(0.36, 1.95 + UPC - 0.16 * (1 - ring), 0.22 + 0.04 * sw)); K.hold(bell, 'r', V(0, -1, 0.75 * sw), V(1, 0, 0)); bell.position.set(0, 0, 0);
      F.forEach((m, i) => { const j = bump(s, 0.02 + 0.05 * i, 0.5, 0.08), look = bump(s, 1.2, 2.6, 0.2); m.root.position.y = 0.1 * j * Math.abs(Math.sin(t * 12 + i)); m.body.rotation.x = 0.2 * look - 0.06 * j; nod(m, 0.35 * look - 0.15 * (1 - look)); const e = i === 1 ? ring : 0; for (const [k, x] of [['r', 0.2], ['l', -0.2]]) reach(m, k, V(x * 1.6, 0.9, 0.12).lerp(V(x * 1.1, 1.66, 0.1), e).lerp(V(x * 0.9, 1.5 + 0.04 * Math.sin(t * 9 + i), 0.22), i === 0 ? look : 0)); });
    } };
  },

  // the beggar's hat has a hole: the coin that is thrown goes in at the top, out at the bottom, and rolls away
  alms(K) {
    const { M, P } = K, felt = mat('#6d5a3e', { side: THREE.DoubleSide }), coin = K.worked(K.put(cylGeo(0.14, 0.14, 0.03, 24), mat('#ffc93a', { metalness: 0.35, roughness: 0.35, emissive: '#8a5a00', emissiveIntensity: 0.7 })));
    K.put(boxGeo(0.62, 0.4, 0.5), M.wood, 0, 0.2, -0.05); for (const x of [-0.2, 0.2]) K.put(boxGeo(0.03, 0.42, 0.52), M.woodDark, x, 0.2, -0.05);
    const hat = K.worked(K.grp()); K.put(new THREE.CylinderGeometry(0.2, 0.16, 0.27, 20, 1, true), felt, 0, -0.035, 0, hat); K.put(new THREE.RingGeometry(0.19, 0.31, 24).rotateX(-Math.PI / 2), felt, 0, 0.1, 0, hat); K.put(new THREE.RingGeometry(0.1, 0.162, 20).rotateX(-Math.PI / 2), felt, 0, -0.17, 0, hat); K.put(new THREE.TorusGeometry(0.192, 0.018, 6, 24).rotateX(Math.PI / 2), M.clothRed, 0, 0.06, 0, hat); const finger = K.put(new THREE.CapsuleGeometry(0.042, 0.17, 5, 10).translate(0, -0.06, 0), P.head.material, 0, -0.2, 0, hat); K.put(new THREE.CircleGeometry(0.13, 18).rotateX(Math.PI / 2), mat('#17100b'), 0, -0.166, 0, hat); for (let i = 0; i < 7; i++) K.put(boxGeo(0.012, 0.05, 0.03), felt, 0.1 * Math.cos(i * 0.9), -0.19, 0.1 * Math.sin(i * 0.9), hat); K.worked(hat);
    const G = K.man('#2f6f8f', 0.1, 1.75, Math.PI), purse = K.worked(K.put(new THREE.SphereGeometry(0.09, 12, 9).scale(1, 1.15, 0.8), M.clothRed)); G.body.add(purse); purse.position.set(-0.27, 0.42, 0.12);
    return { at: V(-0.2, 0.85, 0.55), focus: V(-0.05, 0.98, 0.88), update({ t, s }) {
      const T = 4.2, c = s % T, thr = clamp01((c - 0.35) / 0.55), drop = c - 0.9, peek = bump(c, 1.75, 3.7, 0.25), HP = V(-0.2, 0.84, 0.52);
      finger.visible = peek > 0.55; finger.position.y = -0.2 + 0.02 * Math.sin(t * 9); finger.rotation.x = 0.5 * Math.sin(t * 9); hat.position.copy(HP).add(V(0, -0.05 * Math.exp(-Math.max(0, drop) * 9) * (drop > 0 ? 1 : 0), 0)).lerp(V(-0.4, 1.06, 0.46), peek); hat.rotation.set(0, 0, 0.28 - 1.38 * peek); // (its crown and the hole toward us, his finger through it)
      const from = V(-0.1, 1.42, 1.32); if (c < 0.35) coin.position.copy(V(-0.12, 1.02, 1.5)).lerp(from, ease(c / 0.35)); else if (drop < 0) { coin.position.copy(from).lerp(HP.clone().add(V(0, 0.08, 0)), thr); coin.position.y += 4 * 0.42 * thr * (1 - thr); } else { const fl = Math.sqrt((0.8 * 2) / 9.8), b = drop - fl; coin.position.set(HP.x - 0.6 * Math.min(0.9, Math.max(0, b)), b < 0 ? HP.y - 0.04 - 4.9 * drop * drop : lerp(0.14, 0.02, ramp(b, 0.75, 1)) + Math.max(0, 0.16 * Math.abs(Math.sin(b * 9)) * (1 - b * 2.2)), HP.z + 0.5 * Math.min(0.9, Math.max(0, b))); }
      coin.rotation.set(0, 0, 0); if (drop < 0.4) coin.rotation.x = c * 15; else { coin.rotation.order = 'YXZ'; coin.rotation.set((Math.PI / 2) * (1 - ramp(drop, 1.15, 1.42)), -0.63 - Math.PI / 2, 0); coin.rotateY(-Math.min(0.9, drop - 0.4) * 10); } coin.visible = c > 0.12;
      K.body(0.12 + 0.12 * bump(c, 0.9, 1.8, 0.2), -0.35 * peek); eyesUp(P, 0.18 + 0.3 * bump(c, 0.95, 1.7, 0.12) - 0.18 * peek, -0.85 * peek); K.R('l', hat.position.clone().add(V(-0.02, -0.02, -0.27).lerp(V(0.02, -0.3, 0.02), peek))); K.R('r', V(0.3, 0.72, 0.3).lerp(V(0.1, 1.5, 0.32), bump(c, 0.0, 0.8, 0.15)));
      const th = ease(clamp01(c / 0.35)) * (1 - ramp(c, 0.5, 0.8)), lookd = bump(c, 1.0, 3.6, 0.25); reach(G, 'r', V(0.2, 0.95, 0.24).lerp(V(0.18, 1.45, 0.45), th)); reach(G, 'l', V(-0.3, 0.92, 0.15).lerp(V(-0.12, 1.42, 0.24), lookd)); G.body.rotation.x = 0.06 + 0.14 * lookd; nod(G, 0.1 + 0.25 * lookd);
    } };
  },

  // barrels come off the cart by themselves, down the plank and along the ground: he jumps over one after the other
  dodge(K) { /* (one barrel less on the cart for each that runs away) */
    const { M, P } = K, oak = mat('#b07a42'), oak2 = mat('#8f5f30'), iron = mat('#9aa2a8', { metalness: 0.6, roughness: 0.4 }), R0 = 0.21, TOP = 0.78, Z1 = 1.6, Z0 = 0.7;
    const barrel = (x, y, z, m = oak) => { const g = K.worked(K.grp(x, y, z)); K.put(new THREE.LatheGeometry([[0.001, -0.3], [0.16, -0.3], [0.2, -0.14], [0.21, 0], [0.2, 0.14], [0.16, 0.3], [0.001, 0.3]].map(([r, h]) => new THREE.Vector2(r, h)), 18).rotateZ(Math.PI / 2), m, 0, 0, 0, g); for (const q of [-0.2, 0.2]) K.put(new THREE.TorusGeometry(0.195, 0.017, 6, 24).rotateY(Math.PI / 2), iron, q, 0, 0, g); K.put(cylGeo(0.04, 0.04, 0.02, 8).rotateZ(Math.PI / 2), oak2, -0.3, 0.06, 0, g); return g; };
    // the cart, its tail toward him, and the plank
    K.put(boxGeo(1.0, 0.08, 1.05), M.wood, 0, TOP - 0.04, Z1 + 0.5); for (const x of [-0.47, 0.47]) K.put(boxGeo(0.06, 0.26, 1.05), M.wood, x, TOP + 0.1, Z1 + 0.5); for (const x of [-0.6, 0.6]) { K.put(new THREE.TorusGeometry(0.4, 0.045, 8, 28).rotateY(Math.PI / 2), M.woodDark, x, 0.43, Z1 + 0.55); for (let i = 0; i < 4; i++) K.put(boxGeo(0.04, 0.76, 0.05).rotateX((i * Math.PI) / 4), M.woodDark, x, 0.43, Z1 + 0.55); }
    const pl = K.put(boxGeo(0.92, 0.05, Math.hypot(Z1 - Z0, TOP) + 0.06), mat('#d9b070'), 0, TOP / 2 - 0.02, (Z0 + Z1) / 2); pl.rotation.x = -Math.atan2(TOP, Z1 - Z0); for (const x of [-0.45, 0.45]) K.put(boxGeo(0.05, 0.13, Math.hypot(Z1 - Z0, TOP) + 0.06), M.wood, x, 0.04, 0, pl); const stack = [[R0, 0.79], [R0, 0.36], [R0 * 2.75, 0.575]].map(([y, z]) => barrel(0, TOP + y, Z1 + z)); // (the top one goes first, then the front one)
    const RB = 0.27, B = [0, 1, 2].map((i) => { const g = barrel(0, 0, 0, i % 2 ? oak2 : oak); g.scale.setScalar(RB / R0); return g; }), path = (d) => { if (d < 0.3) return [Z1 + 0.3 - d, TOP + RB]; const sl = Math.hypot(Z1 - Z0, TOP), a = d - 0.3; if (a < sl) return [Z1 - (a / sl) * (Z1 - Z0), TOP * (1 - a / sl) + RB]; return [Z0 - (a - sl), RB]; };
    const cross = (() => { let d = 0; while (path(d)[0] > 0) d += 0.02; return d; })(), dist = (x) => (x < 0 ? 0 : x < 0.5 ? 1.6 * x * x : 0.4 + (x - 0.5) * 2.3), at0 = (() => { let x = 0; while (dist(x) < cross) x += 0.01; return x; })();
    return { at: V(0, 0.1, 0.1), focus: V(0, 0.95, 1.95), update({ t, k, u, hit, period }) {
      { const L = Math.floor(k + u - hit + at0 / period) - Math.floor(at0 / period - hit), left = 3 - (((L % 4) + 4) % 4); stack.forEach((g, i) => { g.visible = i < left; }); }
      B.forEach((g, i) => { const n = ((k % 3) + 3) % 3, w = (n - i + 3) % 3, x = (w + u - hit) * period + at0 - (i === (n + 1) % 3 ? 3 * period : 0), a = x > 3 * period - 0.3 ? x - 3 * period : x, d = dist(a), [z, y] = path(d); g.visible = a > 0 && z > -2.6; g.position.set(0, y + (d > 0.3 && z < Z0 ? 0.02 * Math.abs(Math.sin(d * 9)) : 0), z); g.rotation.x = -d / RB; });
      const q = (u - hit) * period, j = clamp01((q + 0.3) / 0.6), h = 4 * j * (1 - j), sq = bump(q, -0.5, -0.28, 0.08) + bump(q, 0.3, 0.46, 0.06); P.root.position.y = 0.74 * h; K.body(0.16 * sq - 0.08 * h + 0.1, 0); eyesUp(P, 0.18 * (1 - h) + 0.3 * h);
      if (P.legs) for (const i of [0, 1]) legPose(P, i, -1.25 * h * (i ? 1 : 0.75) - 0.25 * sq, 1.7 * h + 0.5 * sq);
      const yb = P.root.position.y, w = Math.sin(t * 22) * 0.06 * h; for (const [n, x] of [['r', 1], ['l', -1]]) K.R(n, V(x * 0.36, 0.98, 0.32).lerp(V(x * 0.62, 1.78 + yb + w, 0.12), Math.min(1, h * 1.6)));
    } };
  },

  // soup over the counter: he ladles a bowl full, pushes it across; the guest empties it at once, goes red, and steams from both ears
  hotsoup(K) {
    const { M, P } = K, top = 1.0, KX = 0.2, KZ = 1.95, soup = mat('#c8622a', { roughness: 0.35 }), bowlM = mat('#d6b083', { side: THREE.DoubleSide }), white = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, roughness: 1, depthWrite: false });
    const pot = K.grp(0.28, top, 0.66); K.put(cylGeo(0.24, 0.2, 0.3, 20, 1, true), mat('#59636b', { metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide }), 0, 0.15, 0, pot); K.put(cylGeo(0.23, 0.23, 0.02, 20), soup, 0, 0.24, 0, pot); for (const [x, z] of [[-0.8, 0.85], [0.95, 0.9]]) { for (let i = 0; i < 4; i++) K.put(cylGeo(0.14, 0.09, 0.07, 14), bowlM, x, top + 0.04 + 0.05 * i, z); }
    const bowl = K.worked(K.grp()); K.put(cylGeo(0.17, 0.09, 0.12, 18, 1, true), bowlM, 0, 0.06, 0, bowl); K.put(cylGeo(0.09, 0.09, 0.012, 16), bowlM, 0, 0.006, 0, bowl); const fill = K.put(cylGeo(0.15, 0.15, 0.01, 18), soup, 0, 0.09, 0, bowl);
    const ladle = new THREE.Group(); K.put(cylGeo(0.016, 0.016, 0.5, 8).translate(0, 0.2, 0), M.woodDark, 0, 0, 0, ladle); K.put(new THREE.SphereGeometry(0.08, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.wood, 0, 0.46, 0, ladle); const drop = K.put(new THREE.SphereGeometry(0.066, 12, 8), soup, 0, 0.47, 0, ladle); K.worked(ladle);
    const G = K.man('#3f6fa8', KX, KZ, Math.PI + 0.75), skin = G.head.material, hotM = skin.clone(), c0 = skin.color.clone(), c1 = new THREE.Color('#e02a1a'); G.head.material = hotM; const jets = Array.from({ length: 14 }, () => { const m = K.worked(K.put(new THREE.SphereGeometry(0.075, 10, 8), white)); m.castShadow = false; return m; }), H = V();
    return { at: V(0, 1.15, 0.8), focus: V(0.08, 1.32, 1.2), update({ t, s }) {
      const T = 4.4, c = s % T, dip = bump(c, 0.0, 0.3, 0.1), pour = bump(c, 0.3, 0.62, 0.1), full = ramp(c, 0.4, 0.58) * (1 - ramp(c, 1.3, 1.75)), push = ramp(c, 0.6, 0.82), up = bump(c, 0.92, 1.95, 0.16), hot = ramp(c, 1.85, 2.05) * (1 - ramp(c, 4.0, 4.3)), B0 = V(-0.2, top, 0.62), B1 = V(0.02, top, 1.45);
      G.root.rotation.y = Math.PI + 0.75 + 0.7 * hot; G.root.position.y = 0.16 * hot * Math.abs(Math.sin(t * 13)); G.root.updateWorldMatrix(true, false); const mouth = K.props.worldToLocal(G.root.localToWorld(V(0, 1.55, 0.3)));
      bowl.position.copy(B0).lerp(B1, push).lerp(mouth, up); bowl.rotation.set(0, 0, 0); if (up > 0) { bowl.rotation.order = 'YXZ'; bowl.rotation.set(-0.95 * up, G.root.rotation.y, 0); } if (c > 4.3) bowl.position.copy(B0); fill.visible = full > 0.05; fill.position.y = 0.03 + 0.065 * full; fill.scale.setScalar(0.7 + 0.3 * full);
      K.body(0.12 + 0.1 * push * (1 - ramp(c, 0.88, 1.05)), 0); eyesUp(P, 0.12 - 0.2 * hot); const LP = V(0.28, top + 0.62, 0.52), LB = V(-0.05, top + 0.52, 0.4); K.R('r', V(0.28, top + 0.72, 0.5).lerp(LP.clone().add(V(0, -0.02, 0)), dip).lerp(LB, pour)); K.hold(ladle, 'r', V(-0.1, -1, 0.22).lerp(V(-0.35, -0.75, 0.4), pour), V(0, 0, 1)); drop.visible = c > 0.14 && c < 0.46;
      K.R('l', bowl.position.clone().add(V(-0.12, 0.05, -0.1)).lerp(V(-0.36, 1.12, 0.3), ramp(c, 0.82, 0.95) * (1 - ramp(c, 4.1, 4.3))).lerp(V(-0.16, 1.5, 0.3), 0.9 * hot)); // (a hand to his mouth: too hot?)
      const gr = ramp(c, 0.78, 0.92) * (1 - ramp(c, 1.95, 2.1)); for (const [k, x] of [['r', 0.15], ['l', -0.15]]) { const b = G.root.worldToLocal(K.props.localToWorld(bowl.position.clone().add(V(0, 0.05, 0)))).add(V(x, 0, -0.02)); reach(G, k, V(x * 2, 1.0, 0.25).lerp(b, gr).lerp(V(x * 1.7, 1.42 + 0.1 * Math.sin(t * 24 + x * 9), 0.34), hot)); }
      G.body.rotation.x = -0.1 * up - 0.06 * hot; nod(G, -0.3 * up - 0.12 * hot); hotM.color.copy(c0).lerp(c1, hot);
      G.head.updateWorldMatrix(true, false); G.root.localToWorld(H.set(0, 1.68, 0)); K.props.worldToLocal(H); const ax = V(Math.cos(G.root.rotation.y), 0, -Math.sin(G.root.rotation.y)); jets.forEach((m, i) => { const a = (t * 1.7 + i * 0.29) % 1, sd = i % 2 ? 1 : -1; m.visible = hot > 0.4; m.position.copy(H).addScaledVector(ax, sd * (0.2 + 0.55 * a)).add(V(0, 0.3 * a * a, 0)); m.scale.setScalar(0.45 + 2.0 * a); }); white.opacity = 0.42 * hot;
    } };
  },

  // the client sits side on in a white cloth; comb and scissors at the hair, tufts falling
  barber(K) {
    const { M, P } = K, HEAD = V(-0.02, 1.36, 0.74);
    K.put(cylGeo(0.2, 0.24, 0.42, 12), M.wood, -0.02, 0.21, 0.74);
    const C = K.man('#5d7f8c', -0.02, 0.74, -Math.PI / 2 + 0.25, { seated: true }); C.root.position.y = -0.1; C.hat.visible = false;
    K.worked(C.root);
    K.worked(K.put(cylGeo(0.17, 0.42, 0.62, 16, 1, true), mat('#efe9db', { side: THREE.DoubleSide }), -0.03, 0.88, 0.74)); // the cloth round him
    const hair = K.worked(K.grp(0, 1.04, 0, C.body)); K.put(new THREE.SphereGeometry(0.188, 14, 10, 0, Math.PI * 2, 0, 1.55), mat('#5a371c'), 0, 0.03, -0.015, hair);
    for (let i = 0; i < 9; i++) K.put(new THREE.SphereGeometry(0.06, 7, 6), mat('#5a371c'), 0.15 * Math.cos(i * 0.36 + 3.28), -0.02 - 0.05 * (i % 2), 0.15 * Math.sin(i * 0.36 + 3.28), hair);
    for (let i = 0; i < 12; i++) K.put(new THREE.SphereGeometry(0.035 + 0.02 * K.rnd('h', i), 6, 5).scale(1, 0.4, 1), mat('#5a371c'), -0.45 + 0.8 * K.rnd('hx', i), 0.02, 0.35 + 0.8 * K.rnd('hz', i));
    // a stand with the basin, the razor and a red and white pole
    K.put(cylGeo(0.04, 0.05, 0.86, 8), M.woodDark, 0.35, 0.43, 1.35); K.put(cylGeo(0.26, 0.16, 0.12, 16), mat('#c9a24a', { metalness: 0.6, roughness: 0.35 }), 0.35, 0.92, 1.35);
    // a beard down to the belt: every snip takes a piece off it, and it lies on the floor (2026-12-27, the critic: the scissors lay over the client's eyes)
    const hairy = mat('#5a371c'), beard = K.worked(K.grp(0, 0.93, 0.13, C.body)), lumps = [0, 1, 2, 3].map((i) => { const g = K.grp(0, -0.035 - 0.13 * i, 0.05, beard), w = 0.165 - 0.028 * i; K.put(new THREE.SphereGeometry(1, 16, 12).scale(w, 0.1, 0.085), hairy, 0, 0, 0, g); for (let j = 0; j < 5; j++) K.put(new THREE.SphereGeometry(0.05, 8, 6), hairy, w * 0.8 * Math.cos(j * 0.78), -0.04, 0.05 * Math.sin(j * 0.78), g); return g; }), chunk = K.worked(K.grp()); K.put(new THREE.SphereGeometry(1, 14, 10).scale(0.13, 0.08, 0.08), hairy, 0, 0, 0, chunk);
    const S = new THREE.Group(), iron = mat('#cfd6da', { metalness: 0.7, roughness: 0.3 }), blades = [-1, 1].map((s) => { const b = K.grp(0, 0.05, 0, S); K.put(boxGeo(0.022, 0.24, 0.008).translate(0, 0.12, 0), iron, 0, 0, 0, b); K.put(new THREE.TorusGeometry(0.028, 0.008, 6, 12).translate(-s * 0.03, -0.05, 0), iron, 0, 0, 0, b); b.userData.s = s; return b; });
    const comb = new THREE.Group(); K.put(boxGeo(0.24, 0.03, 0.012).translate(0.08, 0.02, 0), M.clothIvory, 0, 0, 0, comb); for (let i = 0; i < 9; i++) K.put(boxGeo(0.01, 0.05, 0.01).translate(-0.02 + i * 0.025, 0.055, 0), M.clothIvory, 0, 0, 0, comb);
    K.worked(S); K.worked(comb);
    const tufts = K.bits(10, new THREE.SphereGeometry(0.03, 6, 5).scale(1, 0.5, 1), mat('#5a371c'), { from: (i) => V(HEAD.x - 0.12, HEAD.y + 0.06, HEAD.z - 0.1 + 0.02 * i), v: (i) => V(-0.35 - 0.3 * K.rnd('tv', i), 0.3, 0.3 * (K.rnd('tz', i) - 0.5)), g: 3.4, life: 0.8 });
    return { at: V(-0.2, 0.95, 0.62), focus: V(0, 1.02, 0.42), update({ t, u, s }) {
      const SN = 0.72, c = s / SN, done = Math.min(3, Math.floor(c)), q = done < 3 ? c - done : 1, shut = done < 3 ? 1 - span(q, 0.55, 0.72) * (1 - ramp(q, 0.72, 0.9)) : 0.6, last = s - 3 * SN;
      lumps.forEach((g, i) => { g.visible = i <= 3 - done - (q > 0.7 && done < 3 ? 1 : 0); }); const cutY = 0.93 + 0.37 - 0.035 - 0.13 * (3 - Math.min(2, done)) + 0.05, fa = q > 0.7 && done < 3 ? (q - 0.7) * SN : done > 0 && q <= 0.7 ? (q + 0.3) * SN : -1, fy = q > 0.7 ? cutY - 0.06 : cutY - 0.2; chunk.visible = fa >= 0 && fa < 0.6; chunk.position.set(-0.3 - 0.5 * fa, Math.max(0.05, fy + 0.3 * fa - 4.2 * fa * fa), 0.72); chunk.rotation.x = fa * 7;
      K.body(0.2 + 0.02 * Math.sin(t * 2), -0.1); eyesUp(P, 0.3); C.head.rotation.y = 0.04 * Math.sin(t * 0.8); hair.rotation.y = C.head.rotation.y; C.head.rotation.x = hair.rotation.x = 0; for (const b of blades) b.rotation.z = b.userData.s * (0.05 + 0.34 * shut);
      if (last < 0) { S.scale.setScalar(1.35); K.R('l', V(-0.3, cutY + 0.03, 0.26)); K.hold(S, 'l', V(0.02, 0, 1), V(-1, 0, 0)); K.R('r', V(0.12, HEAD.y + 0.2, HEAD.z - 0.12)); K.hold(comb, 'r', V(-0.55, -0.3, 0.7), V(0, 1, 0)); }
      else { const w = ramp(last, 0, 0.25); K.R('l', V(-0.3, cutY + 0.03, 0.26).lerp(V(-0.52, 1.5 + 0.03 * Math.sin(t * 8), 0.2), w)); K.hold(S, 'l', V(-0.1, w, 1 - w), V(-1, 0, 0)); }
      if (C.r) for (const [k, x] of [['r', 0.1], ['l', -0.1]]) reach(C, k, V(x * 2.6, 0.62, 0.3).lerp(V(x, 1.22, 0.26), ramp(last, 0.15, 0.45))); // (he feels for his chin)
      return; } };
  },

  // the class: the teacher draws a hen on the slate, piece by piece, then asks what it is; three hands go up, one pupil jumps on the bench
  lesson(K) {
    const { M, P } = K, chalk = new THREE.MeshBasicMaterial({ color: '#f4f1e6' }), S = K.grp(0.95, 1.42, 0.34); S.rotation.y = 0.1;
    K.put(boxGeo(1.02, 0.86, 0.05), M.wood, 0, 0, -0.03, S); K.put(boxGeo(0.92, 0.76, 0.03), mat('#26302c'), 0, 0, 0, S); for (const s of [-1, 1]) K.put(boxGeo(0.06, 1.5, 0.06).rotateZ(s * 0.06), M.woodDark, s * 0.4, -0.7, -0.07, S);
    const seg = (x1, y1, x2, y2) => { const d = Math.hypot(x2 - x1, y2 - y1); return [boxGeo(d + 0.02, 0.024, 0.01).rotateZ(Math.atan2(y2 - y1, x2 - x1)), (x1 + x2) / 2, (y1 + y2) / 2]; };
    const parts = [[new THREE.TorusGeometry(0.17, 0.013, 6, 32).scale(1.25, 0.85, 1), 0.02, -0.03], [new THREE.TorusGeometry(0.075, 0.013, 6, 24), -0.2, 0.17], seg(-0.27, 0.18, -0.35, 0.15), seg(0.2, 0.03, 0.32, 0.18), seg(0.32, 0.18, 0.25, -0.05), seg(-0.04, -0.17, -0.07, -0.3), seg(0.07, -0.17, 0.05, -0.3), seg(-0.2, 0.25, -0.17, 0.3)]
      .map(([g, x, y]) => { const m = K.put(g, chalk, x, y, 0.022, S); m.castShadow = false; return m; });
    K.worked(S); K.put(boxGeo(1.9, 0.07, 0.3), M.wood, 0.1, 0.3, 1.62); for (const x of [-0.65, 0.85]) K.put(boxGeo(0.08, 0.3, 0.26), M.woodDark, x, 0.15, 1.62);
    const kids = ['#c85a3a', '#4a7ac2', '#d0a13a'].map((c, i) => { const m = K.man(c, -0.5 + 0.6 * i, 1.62, Math.PI, { seated: true }); m.root.scale.setScalar(0.62); m.root.position.y = 0.05; return m; });
    const pen = K.worked(K.put(cylGeo(0.013, 0.013, 0.1, 6), chalk)), W = V();
    return { at: V(0.86, 1.4, 0.3), focus: V(0.3, 1.08, 0.6), update({ t, u }) {
      const n = parts.length, q = span(u, 0.04, 0.56) * n, ask = bump(u, 0.62, 0.97, 0.06); parts.forEach((m, i) => { m.visible = q > i + 0.5; });
      const m = parts[Math.min(n - 1, Math.floor(q))]; S.updateMatrixWorld(true); W.copy(K.props.worldToLocal(S.localToWorld(V(Math.max(-0.2, m.position.x) + 0.05 * Math.sin(t * 11), m.position.y + 0.05 * Math.cos(t * 11), 0.17))));
      P.root.rotation.y += 0.42 * (1 - ask); K.body(0.02, 0); eyesUp(P, 0.05 + 0.18 * ask, 0.3 * (1 - ask));
      K.R('r', W.lerp(V(0.42, 1.5, 0.42), ask)); K.hold(pen, 'r', V(0, 0.6, 1)); K.R('l', V(-0.3, 0.98, 0.18).lerp(V(-0.42, 1.3, 0.5), ask));
      kids.forEach((k, i) => { const up = bump(u, 0.64 + 0.05 * ((i * 2) % 3), 0.96, 0.04), hop = i === 1 ? up : 0; k.r.g.rotation.set(-0.5 - 2.5 * up, 0, 0.12 * Math.sin(t * 13 + i) * up); k.l.g.rotation.set(-0.5, 0, 0); k.root.position.y = 0.05 + hop * (0.12 + 0.07 * Math.abs(Math.sin(t * 9))); k.head.rotation.x = -0.12 + 0.05 * Math.sin(t * 2 + i); k.body.rotation.z = 0.08 * Math.sin(t * 9 + i) * up; });
    } };
  },

  // the windlass over the shaft: both hands on the crank go round, the bucket comes up out of the dark, a nugget shining in the ore
  wind(K) {
    const { M, P } = K, Y = 1.12, Z = 1.12, iron = mat('#8d959b', { metalness: 0.6, roughness: 0.4 }); K.put(cylGeo(0.56, 0.62, 0.42, 16, 1, true), M.stone, 0, 0.21, Z + 0.12); K.put(new THREE.TorusGeometry(0.56, 0.07, 8, 24).rotateX(Math.PI / 2), M.stone, 0, 0.42, Z + 0.12); K.put(cylGeo(0.53, 0.53, 0.02, 16), mat('#141210'), 0, 0.3, Z + 0.12).userData.floor = true;
    for (const z of [Z - 0.52, Z + 0.76]) for (const s of [-1, 1]) { const p = K.put(boxGeo(0.08, 1.24, 0.08), M.woodDark, s * 0.14, 0.58, z); p.rotation.z = s * 0.24; }
    const drum = K.worked(K.grp(0, Y, 0)), crank = K.worked(K.grp(0, Y, 0)); K.put(cylGeo(0.09, 0.09, 1.42, 14).rotateX(Math.PI / 2), M.wood, 0, 0, Z + 0.12, drum); for (let i = 0; i < 6; i++) K.put(new THREE.TorusGeometry(0.105, 0.022, 6, 18), mat('#d9b46a'), 0, 0, Z - 0.02 + 0.05 * i, drum); K.put(boxGeo(0.05, 0.3, 0.05).translate(0, 0.1, 0), iron, 0, 0, Z - 0.62, crank); K.put(cylGeo(0.026, 0.026, 0.34, 8).rotateX(Math.PI / 2), M.wood, 0, 0.22, Z - 0.8, crank);
    const B = K.worked(K.grp()); K.put(cylGeo(0.2, 0.15, 0.28, 14), M.wood, 0, 0.14, 0, B); for (const y of [0.05, 0.23]) K.put(cylGeo(0.158 + 0.18 * y, 0.156 + 0.18 * y, 0.03, 14), iron, 0, y, 0, B); K.put(new THREE.TorusGeometry(0.18, 0.012, 6, 16, Math.PI), iron, 0, 0.28, 0, B);
    for (let i = 0; i < 6; i++) K.put(new THREE.DodecahedronGeometry(0.075, 0), i === 2 || i === 5 ? mat('#ffc83a', { metalness: 0.5, roughness: 0.3, emissive: '#7a4a00' }) : mat('#77736b'), 0.09 * Math.cos(i * 1.1), 0.3 + 0.03 * (i % 2), 0.09 * Math.sin(i * 1.1), B);
    const rope = K.line(0.016, mat('#d9b46a')); K.put(boxGeo(0.7, 0.4, 0.5), M.wood, 0.85, 0.2, Z + 0.2); for (let i = 0; i < 9; i++) K.put(new THREE.DodecahedronGeometry(0.12, 0), mat('#77736b'), 0.65 + 0.2 * (i % 3), 0.45 + 0.05 * (i % 2), Z + 0.05 + 0.15 * Math.floor(i / 3));
    return { at: V(0, Y, 0.5), focus: V(0, 1.0, 0.62), update({ t, k, u }) { const c = k + u;
      const a = -c * Math.PI * 2, q = (((t % 4.8) + 4.8) % 4.8) / 4.8, h = q < 0.8 ? ease(q / 0.8) : 1 - ease((q - 0.8) / 0.2); drum.rotation.z = crank.rotation.z = a;
      const hx = -Math.sin(a) * 0.22, hy = Y + Math.cos(a) * 0.22; P.root.position.z = -0.18; K.body(0.16 - 0.1 * Math.cos(a), 0.12 * Math.sin(a)); eyesUp(P, 0.12); K.R('r', V(hx, hy, Z - 0.76)); K.R('l', V(hx, hy, Z - 0.88));
      B.position.set(0.1, 0.05 + 0.52 * h, Z + 0.12); B.rotation.y = 0.5 * Math.sin(t * 1.4); rope.set(B.position.clone().add(V(0, 0.46, 0)), V(0.1, Y, Z + 0.12));
    } };
  },

  // the quern: one hand on the peg goes round and round with the upper stone, the other lets the grain run into its eye; the flour comes out white
  quern(K) {
    const { M, P } = K, Y = 0.78, Z = 0.6, wheat = mat('#e0a93a'), flour = mat('#fffaf0'); K.put(cylGeo(0.36, 0.42, 0.6, 14), M.wood, 0, 0.3, Z); K.put(cylGeo(0.52, 0.5, 0.07, 20), M.woodDark, 0, 0.62, Z); K.put(new THREE.TorusGeometry(0.46, 0.055, 8, 28).scale(1, 1, 0.8).rotateX(Math.PI / 2), flour, 0, 0.67, Z); K.put(cylGeo(0.37, 0.38, 0.12, 24), M.stoneDark, 0, 0.71, Z);
    const top = K.worked(K.grp(0, Y + 0.05, Z)); K.put(cylGeo(0.35, 0.37, 0.13, 24), M.stone, 0, 0, 0, top); K.put(cylGeo(0.075, 0.075, 0.01, 14), mat('#3a2c1a'), 0, 0.066, 0, top); for (let i = 0; i < 6; i++) { const m = K.put(boxGeo(0.02, 0.008, 0.22).translate(0, 0, 0.21), M.stoneDark, 0, 0.066, 0, top); m.rotation.y = (i * Math.PI) / 3; } K.put(cylGeo(0.028, 0.032, 0.26, 10), M.wood, 0, 0.18, 0.2, top);
    K.put(new THREE.SphereGeometry(0.3, 14, 10).scale(1, 0.95, 0.9), mat('#d8c39a'), 0.62, 0.26, 1.35); K.put(cylGeo(0.2, 0.26, 0.12, 14), mat('#d8c39a'), 0.62, 0.52, 1.35); K.put(new THREE.SphereGeometry(0.19, 12, 8).scale(1, 0.5, 1), wheat, 0.62, 0.57, 1.35);
    const bowl = new THREE.Group(); K.put(new THREE.SphereGeometry(0.12, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#8a5a34', { side: THREE.DoubleSide }), 0, 0, 0, bowl); K.put(cylGeo(0.11, 0.11, 0.02, 14), wheat, 0, -0.02, 0, bowl); K.worked(bowl);
    const grain = Array.from({ length: 10 }, () => K.worked(K.put(new THREE.SphereGeometry(0.014, 6, 5), wheat))), dust = Array.from({ length: 10 }, () => K.worked(K.put(new THREE.SphereGeometry(0.024, 6, 5), flour)));
    return { at: V(0, Y, Z), focus: V(0, 1.02, 0.5), update({ t, k, u }) { const c = k + u;
      const a = c * Math.PI * 2; top.rotation.y = a; const p = V(0.2 * Math.sin(a), Y + 0.3, Z + 0.2 * Math.cos(a)); K.body(0.24 + 0.05 * Math.cos(a), 0.1 * Math.sin(a)); eyesUp(P, 0.3);
      K.R('r', p); const b = V(-0.13, 1.3, Z - 0.1); K.R('l', b); K.hold(bowl, 'l', V(0.55, 1, 0.3)); grain.forEach((g, i) => { const q = (((t * 2.2 + i / 10) % 1) + 1) % 1; g.position.set(lerp(-0.05, 0, q), lerp(1.27, Y + 0.12, q * q), lerp(Z - 0.05, Z, q)); });
      dust.forEach((g, i) => { const q = (((t * 1.6 + i / 10) % 1) + 1) % 1, w = i * 2.4; g.position.set(Math.sin(w) * lerp(0.38, 0.5, q), 0.77 - 0.09 * q * q, Z + Math.cos(w) * lerp(0.38, 0.5, q)); });
    } };
  },

  // the physician: the herbs pounded in the mortar, a green draught poured on them, a puff; `patient`: one with a bandaged head who has seen what goes in
  remedy(K, { patient = false } = {}) {
    const { M, P } = K, y0 = 0.84; table(K, 1.25, 0.62, y0, 0.7); const glass = (c) => mat(c, { roughness: 0.2, emissive: c, emissiveIntensity: 0.35 });
    [['#d8342c', 0.42, 0.82, 0.24], ['#2f7fd0', 0.54, 0.62, 0.18], ['#e8b52a', -0.5, 0.86, 0.2]].forEach(([c, x, z, h]) => { K.put(cylGeo(0.065, 0.075, h, 14), glass(c), x, y0 + h / 2, z); K.put(cylGeo(0.022, 0.03, 0.08, 10), glass(c), x, y0 + h + 0.03, z); K.put(cylGeo(0.026, 0.026, 0.035, 8), mat('#b98a54'), x, y0 + h + 0.08, z); });
    for (let i = 0; i < 6; i++) { const m = K.put(new THREE.SphereGeometry(0.075, 8, 6).scale(0.55, 0.2, 1.5), mat(i % 2 ? '#5f9a3c' : '#88b84a'), 0.32 + 0.05 * (i % 3), y0 + 0.02 + 0.015 * i, 0.5 + 0.02 * i); m.rotation.y = i * 1.1; }
    const bowl = K.worked(K.put(new THREE.LatheGeometry([[0.001, 0], [0.09, 0], [0.1, 0.03], [0.15, 0.09], [0.175, 0.2], [0.15, 0.2], [0.12, 0.1], [0.001, 0.07]].map(([r, y]) => new THREE.Vector2(r, y)), 22), mat('#d9d4c8', { side: THREE.DoubleSide }), -0.06, y0, 0.6)); void bowl; const mush = K.worked(K.put(new THREE.SphereGeometry(0.13, 12, 6).scale(1, 0.35, 1), mat('#5f9a3c'), -0.06, y0 + 0.13, 0.6));
    const pest = new THREE.Group(); K.put(cylGeo(0.024, 0.045, 0.36, 12).rotateX(Math.PI).translate(0, 0.14, 0), mat('#f0ebdf'), 0, 0, 0, pest); pest.scale.setScalar(1.25); K.worked(pest); const flask = new THREE.Group(); K.put(new THREE.SphereGeometry(0.075, 14, 10), glass('#3fbf4a'), 0, 0, 0, flask); K.put(cylGeo(0.022, 0.028, 0.13, 10), glass('#3fbf4a'), 0, 0.11, 0, flask); K.worked(flask);
    const pour = K.line(0.013, glass('#3fbf4a')), puff = Array.from({ length: 7 }, () => { const m = K.worked(K.put(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#d8f8b4', transparent: true, opacity: 0.8 }))); m.castShadow = false; return m; });
    let man = null; if (patient) { K.put(cylGeo(0.2, 0.22, 0.44, 12), M.woodDark, 0.05, 0.22, 1.5); man = K.man('#8a6a9a', 0.05, 1.5, Math.PI + 0.45, { seated: true }); man.hat.visible = false; const band = K.grp(0, 1.04, 0, man.body); K.put(cylGeo(0.186, 0.186, 0.1, 18, 1, true), mat('#fbf8ee', { side: THREE.DoubleSide }), 0, 0.07, 0, band); K.put(new THREE.SphereGeometry(0.178, 14, 8, 0, Math.PI * 2, 0, 1.2), mat('#5a371c'), 0, 0.02, 0, band); K.put(boxGeo(0.05, 0.05, 0.012), mat('#c23a30'), -0.12, 0.08, 0.14, band); K.worked(man.root); }
    return { at: V(-0.06, y0 + 0.1, 0.6), focus: V(0, 1.05, 0.88), update({ t, u }) {
      const tip = bump(u, 0.5, 0.74, 0.08), pound = 1 - bump(u, 0.46, 0.78, 0.05), s = Math.abs(Math.sin(t * 6)); K.body(0.14 + 0.05 * (1 - s) * pound, 0); eyesUp(P, 0.3 - 0.15 * tip);
      const a = t * 5; K.R('r', V(-0.03 + 0.12 * Math.cos(a), y0 + 0.36 + 0.26 * s * pound + 0.06 * (1 - pound), 0.5 + 0.11 * Math.sin(a))); K.hold(pest, 'r', V(-0.1, -1, 0.32)); const stand = V(-0.42, y0 + 0.08, 0.5), go = Math.min(1, tip / 0.3), up = clamp01((tip - 0.3) / 0.7); K.R('l', V(-0.21, y0 + 0.2, 0.52).lerp(stand, go).lerp(V(-0.2, 1.36, 0.52), up)); /* (the hand steadies the bowl; the flask stands beside it until he pours) */ if (up > 0) flask.position.set(0, 0, 0), K.hold(flask, 'l', V(0.15 + 1.1 * up, 1 - 1.15 * up, 0.3 * up), V(0, 0, 1)); else { if (flask.parent !== K.props) K.props.add(flask); flask.position.copy(stand); flask.rotation.set(0, 0, 0); }
      const on = tip > 0.92; if (on) pour.set(K.at('l').add(V(0.15, -0.03, 0.05)), V(-0.06, y0 + 0.14, 0.6)); else pour.visible = false; const q = span(u, 0.7, 0.99); mush.scale.setScalar(1 + 0.25 * bump(u, 0.62, 0.95, 0.1)); void q; puff.forEach((m, i) => { const q = clamp01((u - 0.62 - 0.035 * i) / 0.17); m.visible = q > 0 && q < 1; /* (one after the other) */ m.position.set(-0.06 + 0.2 * Math.sin(i * 2.4) * q, y0 + 0.2 + (0.5 + 0.07 * i) * q, 0.6 + 0.2 * Math.cos(i * 2.4) * q); m.scale.setScalar(0.6 + 1.6 * q); m.material.opacity = 0.85 * (1 - q); });
      if (man) { const no = bump(u, 0.68, 0.99, 0.05); man.head.rotation.y = 0.55 * Math.sin(t * 11) * no; man.body.rotation.x = -0.02 - 0.16 * no; man.body.rotation.z = 0.12 * Math.sin(t * 2.6) * (1 - no); reach(man, 'l', V(-0.24, 1.5, 0.12).lerp(V(-0.26, 1.1, 0.5), no)); nod(man, 0.25 * (1 - no)); reach(man, 'r', V(0.24, lerp(0.75, 1.02, no), lerp(0.3, 0.46, no))); /* (the hand at his head is the far one: the near one hid the face) */ }
    } };
  },

  // the weirdo's dance: like a hen, elbows flapping, one leg then the other, with a real hen on the head that holds on with its wings out
  henDance(K) {
    const { P } = K, H = hen({ color: '#e8e2d4' }); P.hat.visible = false; const perch = K.grp(0, 1.2, 0, P.body); perch.add(H.g); K.worked(perch); H.g.rotation.y = 0.5; H.g.scale.setScalar(1.15); const two = hen({ color: '#b5673a' }); K.props.add(two.g); K.worked(two.g);
    const plume = Array.from({ length: 4 }, () => K.worked(K.put(new THREE.SphereGeometry(0.05, 8, 5).scale(0.4, 0.12, 1.2), mat('#f4efe2'))));
    return { at: V(0, 1, 0.3), focus: V(0, 1.12, 0.1), update({ t, k, u }) { const c = k + u;
      const b = c * Math.PI * 2, s = Math.sin(b), up = Math.abs(s), beat = Math.sin(b * 2); P.root.rotation.y += 0.55 * Math.sin(b / 4); K.body(0.2 + 0.12 * beat, 0, 0.12 * s);
      if (P.legs) { P.legs[0].rotation.x = -1.1 * Math.max(0, s); P.legs[1].rotation.x = -1.1 * Math.max(0, -s); } P.root.position.y = 0.13 * up;
      nod(P, 0.25 * Math.sin(b * 2 + 1)); for (const k of ['r', 'l']) { const x = k === 'r' ? 1 : -1; P.root.updateWorldMatrix(true, false); reach(P, k, V(x * (0.42 + 0.16 * up), lerp(1.02, 1.42, up), -0.02)); }
      H.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.5 + 0.9 * Math.abs(Math.sin(t * 16))); }); H.head.rotation.x = 0.3 * beat; perch.rotation.set(-0.16 * beat, 0, -0.18 * s); perch.position.y = 1.2 + 0.04 * up;
      two.g.position.set(0.1, 0.05 * up, 0.95); two.g.rotation.y = Math.PI + 0.7 * Math.sin(b / 4); two.head.rotation.x = 0.35 * beat; two.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * up; });
      plume.forEach((m, i) => { const q = (((t * 0.5 + i / 4) % 1) + 1) % 1; m.position.set(0.35 * Math.sin(i * 2.1 + q * 4), 1.75 - 1.65 * q, -0.1 + 0.4 * Math.cos(i * 1.7 + q * 3)); m.rotation.set(q * 6, i, 0.6 * Math.sin(q * 9)); });
    } };
  },

  // sowing: a handful out of the pouch, a wide throw, the seeds lie in the furrows; a hen comes along behind and eats them
  // (`field`: out in the ploughed fields, without the bed of earth, and the thief is a crow)
  sow(K, { field = false } = {}) {
    const { M, P } = K, soil = mat('#54361e', { roughness: 1 }), wet = mat('#3c2612', { roughness: 1 }), seed = mat('#ffd76a'), N = 24; if (!field) { K.put(boxGeo(2.6, 0.04, 2.45), wet, 0, -0.012, 1.55).userData.floor = true; for (let i = 0; i < 8; i++) { const w = 2.62; /* (a strip of field: round, it was a rug) */ K.put(new THREE.CapsuleGeometry(0.14, w - 0.2 * K.rnd('fr', i), 5, 14).rotateZ(Math.PI / 2).scale(1, 0.48, 1), soil, 0.12 * (K.rnd('fx', i) - 0.5), 0.015, 0.5 + 0.3 * i).userData.floor = true; for (let j = 0; j < 16; j++) K.put(new THREE.DodecahedronGeometry(0.035 + 0.045 * K.rnd('cl', i, j), 0), j % 3 ? soil : wet, (K.rnd('cx', i, j) - 0.5) * w, 0.05, 0.5 + 0.3 * i + 0.2 * (K.rnd('cz', i, j) - 0.5)).userData.floor = true; } } // (low ridges of earth, with clods: it was a mat of logs on a board)
    const bag = K.worked(K.grp(-0.1, 0.24, 0.3, P.body)); K.put(new THREE.SphereGeometry(0.2, 14, 10).scale(1, 0.95, 0.75), mat('#cdb588'), 0, 0, 0, bag); K.put(new THREE.SphereGeometry(0.14, 12, 6).scale(1, 0.35, 0.8), seed, 0, 0.15, 0.02, bag); const strap = K.worked(K.put(new THREE.TorusGeometry(0.27, 0.02, 6, 32).rotateX(Math.PI / 2).scale(1.3, 1, 1), mat('#8a6a3a'), 0.02, 0.5, 0.02, P.body)); strap.rotation.z = 0.8; /* (from the shoulder to the hip: it was a hoop round the bag) */
    const land = (k, i) => V(-0.85 + 1.7 * K.rnd('sx', k, i), 0.1, 0.75 + 1.75 * K.rnd('sz', k, i)), lying = Array.from({ length: 4 * N }, (_, i) => { const m = K.worked(K.put(new THREE.SphereGeometry(field ? 0.034 : 0.026, 7, 5), seed)); m.userData.i = i; return m; }), fly = Array.from({ length: N }, () => K.worked(K.put(new THREE.SphereGeometry(field ? 0.042 : 0.03, 7, 5), seed))), H = field ? { ...crow(), head: new THREE.Group() } : hen({ color: '#b5673a' }); K.props.add(H.g); K.worked(H.g); H.g.scale.multiplyScalar(1.35); if (field) { H.pose(0, 1); H.g.rotation.order = 'YXZ'; }
    return { at: V(0, 0.9, 0.5), focus: V(0, 0.95, 0.72), update({ t, k, u }) {
      const dipIn = bump(u, 0.0, 0.3, 0.1), th = ramp(u, 0.36, 0.56), back = ramp(u, 0.78, 1); K.body(0.12 + 0.1 * th * (1 - back), lerp(-0.35, 0.4, th * (1 - back))); eyesUp(P, 0.25); K.R('l', V(-0.26, 0.92, 0.3));
      const A = V(-0.02, 0.98, 0.32), B = V(0.68, 1.16, 0.0), C = V(-0.3, 1.36, 0.64), arc = (q) => B.clone().lerp(C, q).add(V(0.12, 0.04, 0.3).multiplyScalar(4 * q * (1 - q))); K.R('r', dipIn > 0 && u < 0.3 ? A.lerp(B, 1 - dipIn) : arc(th).lerp(B, back)); const q = (u - 0.42) / 0.46; fly.forEach((m, i) => { const e = land(k, i), u0 = 0.4 + 0.007 * i, f = (u - u0) / 0.34, h = arc(ramp(u0, 0.36, 0.56)); m.visible = f > 0 && f < 1; if (!m.visible) return; m.position.set(lerp(h.x, e.x, f), lerp(h.y, 0.1, f) + 1.1 * f * (1 - f), lerp(h.z, e.z, f)); }); /* (out of the hand, one after the other, as it swings) */
      lying.forEach((m) => { const j = Math.floor(m.userData.i / N), i = m.userData.i % N, kk = k - j - (q >= 1 ? 0 : 1); m.position.copy(land(kk, i)); m.visible = field || j < 2; }); const w = t * 0.45; H.g.position.set(-0.25 + 0.4 * Math.sin(w), 0.06, 1.3 + 0.3 * Math.cos(w * 1.3)); H.g.rotation.y = w * 1.2; H.head.rotation.x = 1.3 * Math.max(0, Math.sin(t * 9)); if (!field) { H.g.rotation.order = 'YXZ'; H.g.rotation.x = 0.55 * Math.max(0, Math.sin(t * 9)); } H.head.position.y = 0.33 - 0.09 * Math.max(0, Math.sin(t * 9)); if (field) { H.g.rotation.x = 0.5 * Math.max(0, Math.sin(t * 9)); H.g.position.y = 0.2; }
    } };
  },

  // the stubborn mule: he pulls on the rope and slides, the mule leans back; then a carrot, and it comes by itself
  mule(K) {
    const { M, P } = K, coat = mat('#8a7762'), H = horseModel(coat, { mane: mat('#3b2f27') }), g = K.grp(0, 0, 2.0); g.rotation.y = Math.PI; g.scale.setScalar(0.72); g.add(H.g); for (const s of [-1, 1]) K.put(new THREE.ConeGeometry(0.045, 0.34, 8).scale(1, 1, 0.55).rotateZ(-s * 0.3).translate(s * 0.08, 0.32, -0.05), coat, 0, 0, 0, H.head);
    const B = (geo, m, x = 0, y = 0, z = 0) => K.put(geo, m, x, y, z, H.body); B(boxGeo(0.64, 0.05, 0.95), mat('#a8332c'), 0, 1.63, 0); for (const s of [-1, 1]) { B(boxGeo(0.05, 0.4, 0.95), mat('#a8332c'), s * 0.32, 1.44, 0); B(new THREE.SphereGeometry(0.27, 12, 10).scale(0.6, 0.95, 1.35), mat('#c9a96e'), s * 0.46, 1.3, 0); B(boxGeo(0.33, 0.05, 0.1), M.woodDark, s * 0.45, 1.38, 0); } B(cylGeo(0.14, 0.14, 0.95, 14).rotateZ(Math.PI / 2), mat('#3f6fa8'), 0, 1.79, -0.1); B(cylGeo(0.055, 0.055, 0.62, 10).rotateX(Math.PI / 2), mat('#efe2bd'), 0.12, 1.78, 0.28); K.worked(g);
    const strap = mat('#a8332c'); K.put(new THREE.TorusGeometry(0.115, 0.018, 7, 18).scale(0.85, 1.05, 1), strap, 0, -0.08, 0.24, H.head); const rope = K.line(0.016, mat('#e0c48a')), carrot = new THREE.Group(); K.put(new THREE.ConeGeometry(0.085, 0.34, 12).translate(0, 0.3, 0), mat('#f0761c'), 0, 0, 0, carrot); K.put(new THREE.SphereGeometry(0.085, 12, 8), mat('#f0761c'), 0, 0.12, 0, carrot); for (let i = 0; i < 3; i++) K.put(new THREE.SphereGeometry(0.036, 6, 5).scale(0.9, 4.6, 0.9), mat('#5f9a3c'), 0.05 * (i - 1), 0.02, 0, carrot).rotation.z = 0.5 * (i - 1); K.worked(carrot);
    K.put(boxGeo(0.15, 0.17, 0.13), M.woodDark, -0.24, 0.4, -0.26, P.body);
    return { at: V(0, 1.2, 0.7), focus: V(0, 1.08, 2.0), update({ t, u: u0 }) {
      const u = u0 < 0.32 ? (u0 * 0.46) / 0.32 : 0.46 + ((u0 - 0.32) * 0.54) / 0.68; // (the carrot sooner)
      const pull = bump(u, 0, 0.46, 0.08), offer = bump(u, 0.52, 0.98, 0.06), come = ramp(u, 0.64, 0.8) * (1 - ramp(u, 0.95, 1)), tug = pull * (0.5 + 0.5 * Math.sin(t * 9));
      P.root.position.z = -0.1 + 0.12 * tug; K.body(-0.34 * pull + 0.05 * offer - 0.05 * tug, 0); if (P.legs) { P.legs[0].rotation.x = -0.42 * pull + 0.12 * Math.sin(t * 9) * pull; P.legs[1].rotation.x = -0.18 * pull - 0.12 * Math.sin(t * 9) * pull; } eyesUp(P, -0.05 * pull);
      g.position.z = 2.0 - 0.3 * come + 0.12 * pull * Math.sin(t * 6); H.body.rotation.x = -0.05 * pull; H.neck.rotation.x = 0.28 * pull + 0.34 * come; H.head.rotation.x = -0.3 * pull + 0.1 * come + 0.09 * Math.sin(t * 12) * bump(u, 0.8, 0.98, 0.04); H.head.rotation.z = 0.12 * Math.sin(t * 7) * pull; H.head.rotation.y = 0.55 * Math.sin(t * 13) * pull; H.neck.rotation.x += 0.16 * Math.sin(t * 6) * pull; /* (no, no, no) */ H.tail.rotation.x = 0.4 * Math.sin(t * 8) * pull; H.legs.forEach((l, i) => { l.rotation.x = -0.16 * pull + 0.35 * Math.sin(t * 9 + i * 2) * bump(u, 0.64, 0.82, 0.05); });
      const a = V(0.1, lerp(1.0, 1.12, pull), lerp(0.3, 0.42, pull)); const grab = ramp(u, 0.45, 0.53) * (1 - ramp(u, 0.55, 0.65)), out = ramp(u, 0.55, 0.65) * (1 - ramp(u, 0.93, 0.99)), has = u >= 0.54 && u < 0.985; K.R('l', V(-0.14, lerp(0.95, 1.1, pull), lerp(0.2, 0.56, pull)).lerp(V(-0.34, 1.0, -0.2), grab).lerp(V(-0.12, 1.3, 0.42), out)); K.R('r', a); carrot.scale.setScalar(1.05 * (1 - 0.6 * ramp(u, 0.8, 0.93))); /* (bitten off, bit by bit) */ if (has) { carrot.position.set(0, 0, 0); K.hold(carrot, 'l', V(0, 0.15, 1)); } else { if (carrot.parent !== P.body) P.body.add(carrot); carrot.scale.setScalar(1.05); carrot.position.set(-0.24, 0.52, -0.24); carrot.rotation.set(Math.PI + 0.5, 0, 0); } /* (in his belt while he pulls) */
      g.updateMatrixWorld(true); const nose = K.props.worldToLocal(H.head.localToWorld(V(0, -0.2, 0.25))); rope.set(K.at('r'), nose);
    } };
  },

  // the sermon: on a step before the cross, one arm up to heaven; four listen, hands joined; one sleeps standing and wakes at the shout
  preach(K) {
    const { M, P } = K; K.put(boxGeo(0.9, 0.5, 0.7), M.wood, 0, 0.25, 0); K.put(boxGeo(0.09, 2.7, 0.09), M.woodDark, 0.55, 1.35, -0.42); K.put(boxGeo(0.8, 0.09, 0.08), M.woodDark, 0.55, 2.2, -0.42); const book = new THREE.Group(); for (const s of [-1, 1]) K.put(boxGeo(0.14, 0.02, 0.2), mat('#f3ecd8'), s * 0.07, 0.02, 0.02, book); K.put(boxGeo(0.3, 0.02, 0.22), mat('#7a2f28'), 0, 0, 0.02, book); K.worked(book);
    const F = [['#3f6f9a', 0.75, 1.3], ['#c08a3a', 0.1, 2.1], ['#6f8f3e', -0.42, 1.25], ['#9a4a5a', 0.45, 2.25]].map(([c, x, z]) => K.man(c, x, z, Math.PI + 0.35 * x));
    return { at: V(0, 1.4, 0.4), focus: V(0.05, 1.3, 0.85), update({ t, u }) {
      P.root.position.y = 0.5; const cry = bump(u, 0.24, 0.62, 0.07), wave = Math.sin(t * 3.2); K.body(0.04 - 0.1 * cry, 0.12 * wave * (1 - cry)); eyesUp(P, 0.12 - 0.3 * cry);
      K.R('l', V(-0.16, 1.58, 0.36)); K.hold(book, 'l', V(0, 0.75, 0.6), V(0, 1, -0.4)); K.R('r', V(0.36, 1.7 + 0.1 * wave, 0.4).lerp(V(0.36, 2.48 + 0.03 * Math.sin(t * 14), 0.12), cry));
      F.forEach((m, i) => { const doze = i === 2, wake = ramp(u, 0.27, 0.3) * (1 - ramp(u, 0.86, 0.98)), hop = clamp01((u - 0.27) / 0.12);
        if (doze) { const nodOff = 0.5 + 0.5 * Math.sin(t * 2.6), z = 1 - wake; m.root.position.y = 1.5 * hop * (1 - hop); m.body.rotation.set(0.42 * z * (0.75 + 0.25 * nodOff) - 0.12 * wake, 0, 0.1 * z * Math.sin(t * 1.9)); nod(m, lerp(0.75, -0.3, wake)); const fl = clamp01((u - 0.27) / 0.2); const gone = clamp01((u - 0.27) / 0.22) * (1 - ramp(u, 0.92, 0.98)); m.hat.position.x += 0.62 * gone; m.hat.position.y += 3.6 * fl * (1 - fl) - 1.62 * gone * gone; /* (it stays on the ground) */ const s = Math.min(1, wake * 1.2) * (1 - ramp(u, 0.52, 0.64)); reach(m, 'r', V(0.24, 0.72, 0.12).lerp(V(0.5, 1.95, 0.1), s)); reach(m, 'l', V(-0.24, 0.72, 0.12).lerp(V(-0.5, 1.95, 0.1), s)); return; } /* (arms hanging, bent over; at the cry straight up in the air, the hat too) */ reach(m, 'r', V(0.04, 1.12 + 0.12 * cry * (doze ? 0 : 1), 0.3)); reach(m, 'l', V(-0.04, 1.12 + 0.12 * cry * (doze ? 0 : 1), 0.3)); nod(m, doze ? lerp(0.6 + 0.08 * Math.sin(t * 1.8), -0.3, wake) : -0.12 + 0.14 * Math.max(0, Math.sin(t * 2.4 + i))); m.body.rotation.set(doze ? 0.12 * (1 - wake) : 0, 0, doze ? 0.1 * Math.sin(t * 1.3) * (1 - wake) : 0.03 * Math.sin(t * 1.7 + i)); m.root.position.y = doze ? 0.3 * bump(u, 0.29, 0.38, 0.03) : 0; });
    } };
  },

  // the sacks: hugged to the chest, carried two steps and let fall on the stack, a cloud of flour, then back for the next
  stack(K) {
    const { M, P } = K, cloth = mat('#e6d6ae'), tie = mat('#a8332c'), sack = (p) => { const g = K.grp(0, 0, 0, p); K.put(new THREE.SphereGeometry(0.27, 14, 10).scale(1, 1.05, 0.78), cloth, 0, 0, 0, g); K.put(new THREE.ConeGeometry(0.13, 0.16, 10), cloth, 0, 0.32, 0, g).rotation.x = Math.PI; K.put(new THREE.TorusGeometry(0.055, 0.018, 6, 12).rotateX(Math.PI / 2), tie, 0, 0.27, 0, g); return K.worked(g); };
    for (const [x, y, z] of [[-0.05, 0.26, 1.35], [0.5, 0.26, 1.3], [0.22, 0.26, 1.8], [0.75, 0.26, 1.75], [0.45, 0.68, 1.55]]) { const s = sack(); s.position.set(x, y, z); s.rotation.y = x * 5; } for (const [x, y, z] of [[-0.28, 0.26, -1.0], [0.3, 0.26, -1.05], [0.02, 0.26, -1.4], [0.02, 0.66, -1.12]]) { const s = sack(); s.position.set(x, y, z); s.rotation.y = x * 4; } const S = sack(), S0 = sack(), done = V(0.02, 0.7, 1.42), dust = K.bits(16, new THREE.SphereGeometry(0.05, 8, 6), mat('#fffaf0', { transparent: true, opacity: 0.35 }), { from: () => V(0.02, 0.55, 1.4), v: (i) => { const a = i * 2.4; return V(0.9 * Math.cos(a), 0.5 * K.rnd('fd', i), 0.9 * Math.sin(a)); }, g: 0.9, life: 0.7 });
    return { at: V(0, 0.7, 1.35), focus: V(0.05, 1.0, 0.36), update({ t, k: n, u, hit, period }) {
      S0.visible = n > 0 && u < hit; S0.position.copy(done); /* (the one before stays on the pile until this one lies there) */ const back = Math.max(1 - ramp(u, 0.06, 0.2), ramp(u, 0.76, 0.92)), A = -Math.PI * back, dirX = Math.sin(A), dirZ = Math.cos(A); P.root.rotation.y += A; const go = ramp(u, 0.12, 0.42) * (1 - ramp(u, 0.6, 0.86)), lowB = 1 - ramp(u, 0, 0.1) + ramp(u, 0.92, 1), low = bump(u, 0.36, 0.62, 0.1), z = lerp(-0.12, 0.62, go), moving = go > 0.02 && go < 0.98; P.root.position.z = z; if (P.legs) { const s = 0.5 * Math.sin(z * 11) * (moving ? 1 : 0); P.legs[0].rotation.x = s; P.legs[1].rotation.x = -s; }
      const has = u < hit, k = ramp(u, hit - 0.1, hit); K.body((has ? -0.1 : 0) + 0.42 * Math.max(low, lowB), 0); eyesUp(P, 0.2); const far = lerp(0.36, 0.72, Math.max(k, lowB)), c = V(dirX * far, lerp(1.0, 0.74, Math.max(k, lowB)), z + dirZ * far); S.visible = true; S.position.copy(has ? c : done); if (!has) S.scale.set(1.12, 0.82, 1.12).lerp(V(1, 1, 1), ramp(u, hit, hit + 0.12)); else S.scale.setScalar(1);
      const h = has ? c.clone().add(V(0, -0.1, 0)) : V(dirX * lerp(0.45, 0.66, lowB), lerp(lerp(0.8, 1.0, ramp(u, hit, 0.75)), 0.74, lowB), z + dirZ * lerp(0.45, 0.66, lowB)); K.R('r', h.clone().add(V(0.25 * dirZ, 0, -0.25 * dirX))); K.R('l', h.clone().add(V(-0.25 * dirZ, 0, 0.25 * dirX))); dust((u - hit) * period, u > hit); void t;
    } };
  },

  // the cooper: the iron hoop driven down over the staves, blow by blow, going round; under the barrel a fire of shavings bends the wood
  hoop(K) {
    const { M, P } = K, oak = [mat('#a8713c'), mat('#94612f'), mat('#b8824a')], iron = mat('#9aa2a8', { metalness: 0.6, roughness: 0.4 }), Z = 0.68, rad = (y) => 0.27 + 0.075 * Math.sin(Math.PI * clamp01(y / 0.92)); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; for (let j = 0; j < 4; j++) { const y = 0.115 + 0.23 * j, m = K.put(boxGeo(0.112, 0.24, 0.03), oak[(i * 7) % 3], Math.sin(a) * rad(y), y, Z + Math.cos(a) * rad(y)); m.rotation.y = a; } }
    for (const y of [0.1, 0.32]) K.put(new THREE.TorusGeometry(rad(y) + 0.02, 0.022, 6, 32).scale(1, 1, 1.5).rotateX(Math.PI / 2), iron, 0, y, Z); const ring = K.worked(K.put(new THREE.TorusGeometry(0.325, 0.024, 6, 36).scale(1, 1, 1.6).rotateX(Math.PI / 2), iron, 0, 0.84, Z)); K.put(cylGeo(0.25, 0.25, 0.02, 18), mat('#3a2416'), 0, 0.86, Z);
    for (const [x, z] of [[0.95, 0.75], [0.9, 1.6]]) { K.put(new THREE.LatheGeometry([[0.26, 0], [0.34, 0.25], [0.35, 0.45], [0.34, 0.65], [0.26, 0.9]].map(([r, y]) => new THREE.Vector2(r, y)), 18), oak[0], x, 0, z); for (const y of [0.12, 0.45, 0.78]) K.put(new THREE.TorusGeometry(y === 0.45 ? 0.355 : 0.31, 0.02, 6, 26).rotateX(Math.PI / 2), iron, x, y, z); K.put(cylGeo(0.26, 0.26, 0.02, 16), oak[1], x, 0.87, z); }
    for (let i = 0; i < 5; i++) K.put(boxGeo(0.1, 0.03, 0.95), oak[i % 3], -0.75 + 0.03 * i, 0.03 + 0.035 * i, 1.35).rotation.y = 0.15 * (i % 3);
    const H = hammer(K, (g, l) => { K.put(cylGeo(0.075, 0.075, 0.22, 14).rotateX(Math.PI / 2), M.wood, 0, l, 0, g); for (const z of [-0.09, 0.09]) K.put(cylGeo(0.079, 0.079, 0.02, 14).rotateX(Math.PI / 2), iron, 0, l, z, g); }), drift = new THREE.Group(); K.put(boxGeo(0.06, 0.24, 0.035).translate(0, -0.03, 0), M.woodDark, 0, 0, 0, drift); K.worked(drift);
    const chips = K.bits(8, boxGeo(0.03, 0.012, 0.05), oak[2], { from: () => V(-0.24, 0.98, Z - 0.24), v: (i) => V(1.4 * (K.rnd('kx', i) - 0.6), 1 + K.rnd('ky', i), 1.2 * (K.rnd('kz', i) - 0.5)), life: 0.5 });
    return { at: V(-0.05, 1.05, Z - 0.3), focus: V(0.1, 0.98, 0.62), update({ k, u, hit, period }) {
      const h = lift(u, hit), n = ((k % 4) + 4) % 4, y = 0.9 - 0.125 * (n + (u > hit ? clamp01((u - hit) / 0.08) : 0)); ring.position.y = y; ring.scale.setScalar(1).multiplyScalar((rad(Math.min(0.9, y)) + 0.02) / 0.325); ring.scale.y = 1; const r = rad(y) + 0.02, D = V(-0.9 * r, y + 0.1, Z - 0.42 * r); K.body(0.13 + 0.14 * (1 - h), 0.05); eyesUp(P, 0.3);
      K.R('r', D.clone().add(V(0.02, 0.05, 0))); K.hold(drift, 'r', V(0, 1, 0.1), V(0, 0, 1)); K.R('l', V(D.x - 0.1 - 0.08 * h, lerp(D.y + 0.24, 1.76, h), D.z - 0.26 + 0.14 * h)); K.hold(H, 'l', V(0.12 * (1 - h), -0.1 + 0.95 * h, 0.62 - 0.02 * h), V(0, -1, 1.5 * h)); // (up over the barrel, not before his own face)
      chips((u - hit) * period, u > hit);
    } };
  },

  // out cold on a heap of straw, arms anyhow, the bottle in the hand that hangs down; the belly goes up and down and a hen rides on it
  sleepOff(K) {
    const { M, P } = K, straw = mat('#d9b04a'); let skin = mat('#6b6255'), far = 0; P.body.traverse((o) => { if (!o.isMesh || !o.material.color) return; o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > far) { far = o.geometry.boundingSphere.radius; skin = o.material; } }); // (the belly in the cloth of the coat: a pale ball came out of it)
    K.put(new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.72, 0.5, 1.25), straw, 0.08, 0, -0.05); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.5 + 0.5 * K.rnd('st', i), m = K.worked(K.put(boxGeo(0.018, 0.018, 0.34), mat(i % 2 ? '#e8c566' : '#b98f34'), 0.08 + 0.74 * r * Math.sin(a), 0.5 * Math.sqrt(Math.max(0, 1 - r * r)) + 0.03, -0.05 + 1.25 * r * Math.cos(a))); m.rotation.set(K.rnd('sa', i), i, 0.4 * K.rnd('sb', i)); }
    const belly = K.worked(K.put(new THREE.SphereGeometry(0.27, 18, 12), skin, 0, 0.8, 0.0)), H = hen({ color: '#b5673a', sits: true }); K.props.add(H.g); K.worked(H.g); H.g.scale.setScalar(1.25); const bottle = new THREE.Group(); K.put(cylGeo(0.055, 0.06, 0.2, 12), mat('#3f7a4a', { roughness: 0.25 }), 0, 0.1, 0, bottle); K.put(cylGeo(0.02, 0.035, 0.12, 10), mat('#3f7a4a', { roughness: 0.25 }), 0, -0.05, 0, bottle); K.worked(bottle);
    const white = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }), zs = [0, 1, 2].map(() => { const g = K.worked(K.grp()), m = white.clone(); for (const [y, z, l, r] of [[0.1, 0, 0.2, 0], [-0.1, 0, 0.2, 0], [0, 0, 0.27, -0.8]]) { const b = K.put(boxGeo(0.015, 0.035, l), m, 0, y, z, g); b.rotation.x = r; b.castShadow = false; } g.m = m; return g; });
    return { at: V(0, 0.8, 0), focus: V(0, 0.78, -1.15), update({ t }) {
      const c = t / 2.6, u = c - Math.floor(c), br = u < 0.45 ? ease(u / 0.45) : 1 - ease((u - 0.45) / 0.4), snort = bump(u, 0.36, 0.56, 0.04); P.root.rotation.x = -Math.PI / 2; P.root.position.set(0, 0.68, 0.85); P.hat.visible = false; P.head.position.set(0, -0.09, 0.02); /* (the hood hid the sleeping face: a grey heap; without it the head stood off the shoulders) */ K.body(0, 0, 0.03 * Math.sin(t)); P.head.rotation.set(-0.16 * snort, 0.35 + 0.12 * Math.sin(t * 9) * snort, 0);
      if (P.legs) { const kick = bump((t * 0.31) % 1, 0.3, 0.42, 0.04); P.legs[0].rotation.x = -0.25 - 0.5 * kick; P.legs[1].rotation.x = 0.12; }
      belly.position.y = 0.72 + 0.1 * br; belly.scale.set(1.05, 0.8 + 0.4 * br, 1.05); K.R('l', V(-0.66, 0.42 + 0.03 * Math.sin(t * 1.7), -0.42)); K.hold(bottle, 'l', V(-0.1, -1, 0.35)); K.R('r', V(0.42, 0.62, -0.7));
      H.g.position.set(0, 0.86 + 0.18 * br, 0.02); H.g.rotation.set(0, -1.9 + 0.3 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 2.4)); H.head.rotation.x = 0.25 * Math.sin(t * 5) * (1 - br); H.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * 0.8 * snort * Math.abs(Math.sin(t * 20)); });
      zs.forEach((g, i) => { const q = (((c + i / 3) % 1) + 1) % 1; g.position.set(-0.1, 1.05 + 1.0 * q, -0.75 - 0.25 * Math.sin(q * 5)); g.scale.setScalar(0.5 + 0.9 * q); g.m.opacity = Math.sin(Math.PI * q); });
    } };
  },

  // a mug drawn from the keg: the ale rises in it, the froth runs over; pushed across the table to a customer, who empties it in one go
  pull(K) {
    const { M, P } = K, oak = mat('#a8713c'), iron = mat('#9aa2a8', { metalness: 0.6, roughness: 0.4 }), ale = mat('#e79a1f', { roughness: 0.25, emissive: '#7a4400', emissiveIntensity: 0.4 }), foam = mat('#fffaf0'), y0 = 0.86; table(K, 1.35, 0.95, y0, 0.98);
    const keg = K.grp(0.42, y0 + 0.36, 0.72); for (const x of [-0.13, 0.17]) K.put(boxGeo(0.07, 0.16, 0.5), M.woodDark, 0.42 + x, y0 + 0.06, 0.72); K.put(new THREE.LatheGeometry([[0.001, -0.3], [0.21, -0.3], [0.26, -0.15], [0.275, 0], [0.26, 0.15], [0.21, 0.3], [0.001, 0.3]].map(([r, y]) => new THREE.Vector2(r, y)), 22).rotateZ(Math.PI / 2), oak, 0, 0, 0, keg); for (const x of [-0.2, 0.2]) K.put(new THREE.TorusGeometry(0.25, 0.018, 6, 28).rotateY(Math.PI / 2), iron, x, 0, 0, keg); K.put(cylGeo(0.022, 0.022, 0.16, 10).rotateZ(Math.PI / 2), M.gold, -0.36, -0.1, 0, keg); K.put(cylGeo(0.018, 0.018, 0.07, 8), M.gold, -0.42, -0.13, 0, keg); const tap = K.worked(K.put(boxGeo(0.02, 0.1, 0.03).translate(0, 0.05, 0), M.gold, -0.38, -0.08, 0, keg));
    const mug = K.worked(K.grp()); K.put(cylGeo(0.095, 0.105, 0.2, 18, 1, true), mat('#c9a06a', { side: THREE.DoubleSide }), 0, 0.1, 0, mug); K.put(cylGeo(0.1, 0.1, 0.015, 18), oak, 0, 0.01, 0, mug); for (const y of [0.04, 0.16]) K.put(new THREE.TorusGeometry(0.102, 0.01, 6, 24).rotateX(Math.PI / 2), iron, 0, y, 0, mug); K.put(new THREE.TorusGeometry(0.06, 0.017, 8, 16), oak, -0.13, 0.1, 0, mug); const fill = K.put(cylGeo(0.09, 0.09, 0.02, 16), ale, 0, 0.05, 0, mug), froth = K.grp(0, 0.19, 0, mug); for (let i = 0; i < 9; i++) K.put(new THREE.SphereGeometry(0.042, 8, 6), foam, i ? 0.06 * Math.cos(i * 0.8) : 0, 0.01 * (i % 2), i ? 0.06 * Math.sin(i * 0.8) : 0, froth); const drip = K.put(new THREE.SphereGeometry(0.022, 8, 6).scale(1, 2.2, 1), foam, -0.09, 0.12, 0.05, mug);
    const pour = K.line(0.024, ale), C = K.man('#4f7a4a', -0.05, 1.78, Math.PI), lip = K.worked(K.put(new THREE.SphereGeometry(0.05, 10, 6).scale(1.7, 0.45, 0.6), foam, 0, 1.0, 0.18, C.body)); K.put(cylGeo(0.09, 0.09, 0.19, 14), oak, -0.5, y0 + 0.095, 1.2);
    return { at: V(0, y0 + 0.2, 0.72), focus: V(0, 1.1, 1.05), update({ t, u }) {
      const on = u > 0.05 && u < 0.36, lev = ramp(u, 0.06, 0.34), slide = ramp(u, 0.4, 0.54), up = ramp(u, 0.6, 0.68) * (1 - ramp(u, 0.92, 0.98)), A = V(0.0, y0, 0.72), B = V(-0.05, y0, 1.3); K.body(0.12 + 0.12 * slide * (1 - ramp(u, 0.58, 0.7)), 0); eyesUp(P, 0.24 - 0.25 * up);
      const mouth = V(-0.05, 1.42, 1.44), p = A.lerp(B, slide).lerp(mouth, up); mug.position.copy(p); mug.rotation.set(0.95 * up, 0, 0); if (u > 0.985) mug.position.copy(V(0, y0, 0.72)); const left = lev * (1 - ramp(u, 0.7, 0.9)); fill.position.y = 0.03 + 0.14 * left; fill.visible = left > 0.02; froth.visible = lev > 0.75 && u < 0.76; froth.scale.setScalar(0.5 + 0.6 * ramp(u, 0.26, 0.38)); drip.visible = u > 0.33 && u < 0.6; drip.position.y = 0.16 - 0.1 * ramp(u, 0.33, 0.56); if (on) pour.set(V(0.0, y0 + 0.2, 0.72), V(0.0, y0 + 0.05 + 0.13 * lev, 0.72)); else pour.visible = false; tap.rotation.z = on ? 0.9 : 0;
      K.R('r', V(-0.03, y0 + 0.4, 0.58)); const h = V(-0.14, y0 + 0.1, 0.68).lerp(V(-0.17, y0 + 0.1, 1.2), slide); K.R('l', h.lerp(V(-0.3, y0 + 0.05, 0.56), ramp(u, 0.55, 0.64) * (1 - ramp(u, 0.92, 1))));
      const gr = ramp(u, 0.5, 0.58) * (1 - ramp(u, 0.98, 1)); C.root.updateWorldMatrix(true, false); const cup = C.root.worldToLocal(K.props.localToWorld(p.clone().add(V(-0.1, 0.1, 0.02)))); reach(C, 'r', V(0.24, 1.0, 0.3).lerp(cup, gr)); reach(C, 'l', V(-0.24, 0.95 + 0.4 * up, 0.25)); nod(C, -0.42 * up); C.body.rotation.x = -0.12 * up; lip.visible = u > 0.93 || u < 0.35;
    } };
  },

  // three clubs in a cascade: carried a moment by each hand, thrown inward under the last one, a full turn in the air
  juggle(K, { kids = false } = {}) {
    const small = kids ? [['#c85a3a', 0.75, 1.1], ['#4a7ac2', 0.05, 1.5], ['#5d9a4a', 0.75, 1.8]].map(([c, x, z]) => { const m = K.man(c, x, z, Math.PI + 0.25 * x); m.root.scale.setScalar(0.6); return m; }) : [];
    const { M, P } = K, wood = mat('#e3b66b'), cols = ['#c8322e', '#2f62b8', '#3f9a4a'].map((c) => mat(c, { roughness: 0.5 })), d = 0.4;
    const clubs = cols.map((c) => { const g = K.worked(K.grp()); K.put(cylGeo(0.02, 0.016, 0.24, 10), wood, 0, 0.02, 0, g); K.put(new THREE.LatheGeometry([[0.018, 0.12], [0.05, 0.26], [0.066, 0.36], [0.055, 0.46], [0.001, 0.5]].map(([r, y]) => new THREE.Vector2(r, y)), 16), c, 0, 0, 0, g); K.put(new THREE.TorusGeometry(0.058, 0.01, 6, 20).rotateX(Math.PI / 2), M.gold, 0, 0.29, 0, g); K.put(new THREE.SphereGeometry(0.027, 10, 8), c, 0, -0.1, 0, g); return g; });
    K.put(cylGeo(0.2, 0.2, 0.02, 20), M.woodDark, -0.35, 0.01, 1.25); K.put(new THREE.CylinderGeometry(0.13, 0.12, 0.13, 18, 1, true), mat('#7a2f6a', { side: THREE.DoubleSide }), -0.35, 0.08, 1.25); for (let i = 0; i < 7; i++) K.put(cylGeo(0.035, 0.035, 0.01, 12), M.gold, -0.35 + 0.06 * Math.cos(i * 2.2), 0.1 + 0.01 * i, 1.25 + 0.06 * Math.sin(i * 2.2));
    const handAt = (s, v) => { const c = v < 0.6, q = c ? v / 0.6 : (v - 0.6) / 0.4, x = c ? lerp(0.44, 0.24, ease(q)) : lerp(0.24, 0.44, ease(q)); return V(s * x, 1.04 + (c ? -0.1 * Math.sin(Math.PI * q) + 0.08 * q : 0.08 * (1 - q)), 0.42); };
    clubs.forEach((g) => { g.home = K.props; }); // (visit.js: caught and held while he greets a guest)
    return { juggled: clubs, at: V(0, 1.2, 0.4), focus: kids ? V(0.1, 1.2, 0.98) : V(0, 1.32, 0.35), update({ t, u }) {
      const v = [(3 * u) % 1, (3 * u + 0.5) % 1]; K.body(-0.04, 0.05 * Math.sin(t * 2.1)); eyesUp(P, -0.32 + 0.05 * Math.sin(t * 4.2)); K.R('r', handAt(1, v[0])); K.R('l', handAt(-1, v[1]));
      small.forEach((m, i) => { const j = Math.abs(Math.sin(t * (6 + i) + i * 1.3)), c = Math.abs(Math.sin(t * 9 + i)); m.root.position.y = i === 1 ? 0.22 * j : 0; nod(m, -0.35); for (const [n, x] of [['r', 1], ['l', -1]]) reach(m, n, i === 1 ? V(x * 0.36, 1.75 + 0.1 * j, 0.15) : V(x * (0.05 + 0.16 * c), 1.28, 0.4)); });
      clubs.forEach((g, i) => { const ph = (u + i / 3) % 1, s = ph < 0.5 ? 1 : -1, h = (ph % 0.5) * 2; if (h < d) { g.position.copy(handAt(s, h * 1.5)); g.rotation.set(0.75 - 0.5 * (h / d), 0, -s * 0.25); } else { const k = (h - d) / (1 - d); g.position.copy(handAt(s, 0.6)).lerp(handAt(-s, 0), k); g.position.y += 4 * 0.95 * k * (1 - k); g.position.z += 4 * 0.2 * k * (1 - k); g.rotation.set(lerp(0.25, 0.75 - Math.PI * 2, k), 0, lerp(-s, s, k) * 0.25); } });
    } };
  },

  // the longbow from the side: an arrow out of the quiver, the string drawn to the cheek, the arrow into the straw
  shoot(K, { prey = null } = {}) {
    const { M, P } = K, yew = mat('#8a5a2c'), straw = mat('#d6b25a'), BH = V(prey === 'boar' ? -0.3 : -0.24, 1.38, 0.74), TZ = prey === 'boar' ? 2.0 : prey ? 2.45 : 2.15, REL = 0.6, HIT = 0.68, tip = V(), nock = V(), AY = prey === 'boar' ? 0.62 : prey ? 1.08 : 1.32, AZ = prey ? TZ - 0.78 : TZ - 0.62, DIP = prey === 'boar' ? 0.42 : 0;
    // the prey, side on: it grazes, looks up, the arrow goes in behind the shoulder and it rolls over (hunter:boar, hunter:stag); trees behind
    const W = prey && (prey === 'boar' ? boar() : stag()), beast = prey && K.worked(K.grp(0.0, 0, TZ)); if (prey) { beast.rotation.order = 'YXZ'; W.g.rotation.y = -Math.PI / 2 + (prey === 'boar' ? 0.7 : 0); W.g.position.x = prey === 'boar' ? 0.22 : 0.28; beast.add(W.g); K.worked(beast); for (const [x, z, h] of [[3.4, 0.2, 3.4], [4.2, 1.9, 4.2], [3.3, 3.5, 3.6], [4.6, 4.6, 4.4], [4.4, -1.2, 4]]) { K.put(cylGeo(0.12, 0.17, h * 0.4, 8), M.wood, x, h * 0.2, z); for (let i = 0; i < 3; i++) K.put(new THREE.ConeGeometry(h * (0.28 - 0.06 * i), h * 0.38, 9), mat(['#2f5a34', '#376a3c', '#417a45'][i]), x, h * (0.45 + 0.2 * i), z); } for (const [x, z, r] of [[1.7, 1.2, 0.34], [1.9, 1.75, 0.42], [-0.7, prey === 'stag' ? -0.9 : 3.0, 0.2]]) K.put(new THREE.IcosahedronGeometry(r, 1), mat('#4c7a3a'), x, r * 0.6, z); }
    const T = K.grp(0, 1.3, TZ); T.visible = !prey; T.rotation.y = 0.35; /* (its face a little toward the camera: the hit was not seen) */ if (!prey) K.put(cylGeo(0.52, 0.52, 0.2, 30).rotateX(Math.PI / 2), straw, 0, 0, 0, T); if (!prey) [[0.44, '#f2ead6'], [0.33, '#2f62b8'], [0.22, '#c8322e'], [0.1, '#f0c23c']].forEach(([r, c], i) => { K.put(cylGeo(r, r, 0.012, 28).rotateX(Math.PI / 2), mat(c), 0, 0, -0.105 - 0.006 * i, T); }); if (!prey) for (const s of [-1, 1]) K.put(cylGeo(0.035, 0.035, 1.75, 8), M.woodDark, s * 0.34, -0.45, 0.14, T).rotation.set(-0.12, 0, s * 0.1);
    const bow = K.worked(K.grp()), stave = (b) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1, -0.6, 0, 0.6, 1].map((y) => V(0, 0.66 * y, 0.02 - b * y * y))), 24, 0.019, 7), rest = K.put(stave(0.16), yew, 0, 0, 0, bow), bent = K.put(stave(0.34), yew, 0, 0, 0, bow); bent.scale.y = 0.94; K.put(cylGeo(0.026, 0.026, 0.14, 10), M.leather || M.woodDark, 0, 0, 0.02, bow);
    const s1 = K.line(0.011, mat('#fffaf0')), s2 = K.line(0.011, mat('#fffaf0')), arrow = () => { const g = K.worked(K.grp()); K.put(cylGeo(0.018, 0.018, 0.74, 8).rotateX(Math.PI / 2), mat('#f0dfb0'), 0, 0, 0.37, g); K.put(new THREE.ConeGeometry(0.022, 0.07, 8).rotateX(Math.PI / 2), M.iron, 0, 0, 0.76, g); for (const a of [0, 2.1, 4.2]) K.put(boxGeo(0.004, 0.055, 0.13).translate(0, 0.03, 0.09).rotateZ(a), M.clothRed, 0, 0, 0, g); return g; }, A = arrow(), stuck = [0, 1, 2].map(arrow);
    const quiver = K.grp(0.32, 0.72, -0.16); K.put(cylGeo(0.065, 0.05, 0.42, 12), M.woodDark, 0, 0, 0, quiver); for (let i = 0; i < 4; i++) K.put(boxGeo(0.012, 0.13, 0.04), M.clothRed, 0.03 * Math.cos(i * 1.6), 0.27, 0.03 * Math.sin(i * 1.6), quiver); quiver.rotation.set(-0.25, 0, 0.1);
    return { at: V(0, 1.3, TZ - 0.1), focus: prey ? V(0, 1.0, prey === 'boar' ? 1.8 : 2.0) : V(0, 1.12, 1.9), update({ k, u, t, s, period }) {
      const low = 1 - ramp(u, 0.1, 0.24) * (1 - ramp(u, 0.8, 0.96)), dr = u < REL ? ramp(u, prey ? 0.2 : 0.25, 0.4) : 0, twang = u > REL ? Math.exp(-(u - REL) * 22) * Math.sin((u - REL) * 190) : 0; const tw = -0.3 - 0.75 * dr; /* (side on as he draws: the arm with the bow leads, the string comes past the front of the chest; with the hands the other way round it went into the body, owner 2026-12-28) */ K.body(0.02 - 0.05 * dr, tw); eyesUp(P, 0.02, -tw);
      const G = BH.clone().add(V(0, -0.28 * low - 0.4 * DIP * (1 - low), -0.1 * low + 0.07 * dr)); K.body(0.02 - 0.05 * dr + 0.3 * DIP * (1 - low), tw); bow.position.copy(G); bow.rotation.x = 0.5 * low + DIP * (1 - low); K.R('r', G); rest.visible = dr < 0.35; bent.visible = !rest.visible; bow.updateMatrix(); const b = bent.visible ? 0.34 : 0.16, hy = bent.visible ? 0.62 : 0.66; nock.set(0, 0.02 * twang, 0.02 - b - (bent.visible ? 0.33 * span(dr, 0.35, 1) + 0.02 : 0.18 * dr) + 0.03 * twang).applyMatrix4(bow.matrix);
      for (const [l, s] of [[s1, 1], [s2, -1]]) l.set(tip.set(0, s * hy, 0.02 - b).applyMatrix4(bow.matrix), nock);
      const get = ramp(u, 0.0, 0.08) * (1 - ramp(u, 0.12, 0.24)), Q = V(-0.44, 1.02, -0.04), hand = u < REL ? nock.clone().lerp(Q, u < 0.12 ? get : 1 - ramp(u, 0.12, 0.24)) : nock.clone().lerp(V(-0.3, 1.46, -0.04), ramp(u, REL, REL + 0.03)).lerp(V(-0.42, 1.0, 0.1), ramp(u, 0.76, 0.95)); if (u < 0.08) hand.copy(V(-0.42, 1.0, 0.1)).lerp(Q, ramp(u, 0, 0.08)); K.R('l', hand);
      A.visible = u > 0.1 && u < HIT && !(prey && k >= 1); if (u < REL) { A.position.copy(u < 0.24 ? hand : nock); A.lookAt(A.parent.localToWorld(u < 0.24 ? hand.clone().add(V(0.1, 0.3 * (1 - ramp(u, 0.12, 0.24)), 0.5)) : V(G.x, G.y + 0.02 - 0.2 * Math.tan(DIP), G.z + 0.2))); } else { A.position.copy(V(-0.24, 1.4, 0.35)).lerp(V(0.03, AY, AZ), span(u, REL, HIT)); A.rotation.set(prey === 'boar' ? 0.5 : 0.08, 0, 0); }
      if (prey) { // it goes down once, and stays down (the hunter lowers the bow)
        const a = k >= 1 ? 1 : u, buckle = ramp(a, HIT, HIT + 0.09), roll = ramp(a, HIT + 0.05, HIT + 0.2); beast.rotation.x = 1.45 * roll; beast.position.y = -0.3 * AY * buckle * (1 - roll) + 0.21 * roll; beast.position.z = TZ + 0.12 * buckle - 0.55 * AY * roll;
        if (W.neck) { const graze = a >= HIT ? 0 : clamp01((HIT - 0.1 - a) / 0.1); W.neck.rotation.x = graze * (2.15 + 0.06 * Math.sin(t * 5)) + 0.5 * roll; W.head.rotation.x = -graze * 1.05; } else W.head.rotation.x = a >= HIT ? 0.3 * roll : 0.4 + 0.2 * Math.sin(t * 3);
        W.legs.forEach((l, i) => { l.rotation.x = (i < 2 ? -0.5 : 0.6) * buckle * (1 - 0.6 * roll); }); stuck.forEach((g, i) => { g.visible = i === 0 && a >= HIT; if (g.parent !== beast) beast.add(g); g.position.set(0.03, AY, AZ - TZ); g.rotation.set(0, 0, 0); }); return;
      }
      const n = ((Math.floor(k) % 3) + 3) % 3; stuck.forEach((g, i) => { g.visible = i < n || (i === n && u >= HIT); g.position.set([0.03, -0.12, 0.1][i], 1.3 + [0.02, 0.1, -0.13][i], TZ - 0.62); const w = i === n ? Math.exp(-(u - HIT) * 14) * Math.sin((u - HIT) * 160) * 0.06 : 0; g.rotation.set(w + 0.03 * (i - 1), 0.04 * (1 - i), 0); }); void t;
    } };
  },

  // the executioner's day off: cabbages on the block, one blow each, the halves roll off to either side
  split(K, { log = false } = {}) {
    const { M, P } = K, Z = 0.98, TOP = 0.5, green = mat('#5f9a3c'), pale = mat('#dcebaa'), HIT = 0.5;
    K.put(cylGeo(0.36, 0.41, TOP, 18), M.wood, 0, TOP / 2, Z); K.put(cylGeo(0.33, 0.33, 0.012, 18), mat('#c79a62'), 0, TOP + 0.004, Z); for (const a of [0.3, 1.4, 2.5]) K.put(boxGeo(0.4, 0.006, 0.012), M.woodDark, 0, TOP + 0.012, Z).rotation.y = a;
    const whole = K.worked(K.grp(0, TOP + 0.18, Z)), bark = mat('#7a4f2c'), heart = mat('#e6bf86', { side: THREE.DoubleSide });
    if (log) { K.put(cylGeo(0.15, 0.16, 0.42, 14), bark, 0, 0.03, 0, whole); K.put(cylGeo(0.13, 0.13, 0.005, 14), heart, 0, 0.243, 0, whole); K.put(cylGeo(0.07, 0.07, 0.006, 14), bark, 0, 0.244, 0, whole); K.put(cylGeo(0.055, 0.055, 0.008, 14), heart, 0, 0.245, 0, whole); }
    else K.put(new THREE.SphereGeometry(0.2, 18, 14), green, 0, 0, 0, whole); if (!log) for (let i = 0; i < 6; i++) K.put(new THREE.TorusGeometry(0.2, 0.007, 5, 20, Math.PI), pale, 0, 0, 0, whole).rotation.set(0, i * 1.05, Math.PI / 2);
    const halves = [-1, 1].map((s) => { const g = K.worked(K.grp()); if (log) { K.put(new THREE.CylinderGeometry(0.15, 0.16, 0.42, 12, 1, false, 0, Math.PI).rotateY(s > 0 ? 0 : Math.PI), bark, 0, 0, 0, g); K.put(boxGeo(0.006, 0.42, 0.3), heart, 0, 0, 0, g); return { g, s }; } K.put(new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI).rotateY((s * Math.PI) / 2), green, 0, 0, 0, g); K.put(new THREE.CircleGeometry(0.195, 22).rotateY((-s * Math.PI) / 2), mat('#dcebaa', { side: THREE.DoubleSide }), 0, 0, 0, g); for (let i = 0; i < 5; i++) K.put(new THREE.TorusGeometry(0.05 + 0.03 * i, 0.005, 5, 18, Math.PI * 1.3).rotateY(Math.PI / 2), mat('#a9c86a'), -s * 0.004, 0, 0, g); return { g, s }; });
    const basket = K.grp(0.62, 0, 1.75); if (log) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j; i++) K.put(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(0.3 * i), bark, 0, 0.1 + 0.16 * j, -0.35 + 0.25 * i + 0.12 * j, basket); } else K.put(cylGeo(0.36, 0.28, 0.36, 16), M.wood, 0, 0.18, 0, basket); if (!log) for (let i = 0; i < 5; i++) K.put(new THREE.SphereGeometry(0.17, 12, 9), green, 0.17 * Math.cos(i * 1.26), 0.42 + 0.1 * (i === 4), 0.17 * Math.sin(i * 1.26), basket);
    if (!log) for (let i = 0; i < 3; i++) K.put(new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), green, [-0.5, 0.55, -0.35][i], 0.01, [1.75, 0.55, 2.05][i]);
    const A = new THREE.Group(), steel = mat('#d3dade', { metalness: 0.6, roughness: 0.3 }), sh = new THREE.Shape([[-0.07, 0], [0.07, 0], [0.17, 0.24], [0.09, 0.275], [-0.09, 0.275], [-0.17, 0.24]].map(([x, y]) => new THREE.Vector2(x, y))); K.put(cylGeo(0.027, 0.032, 1.0, 8).translate(0, 0.32, 0), mat('#c08a4e'), 0, 0, 0, A); K.put(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.012, bevelSegments: 1 }).translate(0, 0, -0.01).rotateY(Math.PI / 2).rotateX(Math.PI / 2).scale(1.3, 1.3, 1.3), steel, 0, 0.72, 0.01, A); K.worked(A);
    const chips = K.bits(12, boxGeo(0.05, 0.008, 0.04), log ? mat('#e6bf86') : green, { from: () => V(0, TOP + 0.2, Z), v: (i) => V(2.2 * (K.rnd('cx', i) - 0.5), 1.4 + 1.2 * K.rnd('cy', i), 1.4 * (K.rnd('cz', i) - 0.5)), g: 6, life: 0.7 });
    return { at: V(0, TOP + 0.2, Z), focus: V(0, 1.12, 0.7), update({ t, u, hit, period }) {
      const h = hit ?? HIT, up = u < h - 0.09 ? ramp(u, 0.12, h - 0.2) : 1 - span(u, h - 0.09, h) ** 1.6, stuck = u >= h, back = ramp(u, h + 0.3, 0.98), k = stuck ? 0 : up, low = V(0, 0.86, 0.36), top = V(0, 1.62, 0.12), rest = V(0, 1.0, 0.36);
      const G = (stuck ? low.clone().lerp(rest, back) : (u < h - 0.09 ? rest : low).clone().lerp(top, k)); const swing = stuck ? lerp(1.82, 1.15, back) : u < h - 0.09 ? lerp(1.15, -0.55, k) : lerp(1.82, -0.55, k); /* (the handle's angle from straight up, forward) */ const dir = V(0, Math.cos(swing), Math.sin(swing)), edge = V(0, -Math.sin(swing), Math.cos(swing)); K.body(0.24 - 0.3 * k * 1 + (stuck ? 0.05 * (1 - back) : 0), 0); eyesUp(P, 0.3 - 0.25 * k);
      K.R('r', G.clone().addScaledVector(dir, 0.24)); K.R('l', G.clone().addScaledVector(dir, 0)); K.hold(A, 'l', dir, edge);
      const a = (u - h) * period; whole.visible = u < h; whole.position.y = TOP + 0.18; for (const { g, s } of halves) { const q = stuck ? a : 9; g.visible = stuck && q < 1.6; g.position.set(s * (0.03 + 1.15 * Math.min(q, 0.75)), Math.max(0.17, TOP + 0.19 + 1.3 * q - 6 * q * q), Z + s * 0.25 * Math.min(q, 0.8)); g.rotation.set(0, s * 0.5 * Math.min(1, q), -s * Math.min(3.5 * q, 1.6)); } chips(a, stuck); void t;
    } };
  },

  // the falcon leaves the glove, rounds the meadow before him in one wide turn, comes in with its wings thrown open, and is fed
  flight(K) {
    const { M, P } = K, F = handFalcon({ scale: 0.29 }), H = handFalcon({ scale: 0.24, perched: true }), leather = mat('#7a4a26'), G = V(-0.26, 1.34, 0.6), SIT = G.clone().add(V(0, 0.13, 0.03)); K.props.add(F.g, H.g); K.worked(F.g);
    H.hood.visible = true; H.g.position.set(1.05, 1.02, 1.55); H.g.rotation.y = -1.2; K.put(cylGeo(0.05, 0.07, 0.84, 10), M.woodDark, 1.05, 0.42, 1.55); K.put(cylGeo(0.16, 0.12, 0.08, 16), M.wood, 1.05, 0.86, 1.55); // the second bird waits under its hood
    K.put(boxGeo(0.12, 0.24, 0.3), leather, 0.36, 0.8, -0.02); K.put(boxGeo(0.13, 0.12, 0.31), mat('#5c3519'), 0.36, 0.88, -0.02);
    const glove = K.worked(new THREE.Group()); K.put(cylGeo(0.085, 0.1, 0.24, 12).translate(0, -0.1, 0), leather, 0, 0, 0, glove); K.put(new THREE.SphereGeometry(0.095, 12, 9), leather, 0, 0.02, 0, glove);
    const meat = K.worked(K.put(boxGeo(0.05, 0.04, 0.12), mat('#b8403a'))), path = new THREE.CatmullRomCurve3([SIT, V(-0.5, 1.62, 1.15), V(-0.55, 1.95, 1.75), V(-0.1, 2.35, 2.05), V(0.45, 2.6, 1.55), V(0.5, 2.62, 0.75), V(0.2, 2.55, 0.0), V(-0.4, 2.35, -0.15), V(-0.75, 1.95, 0.3), V(-0.62, 1.62, 0.55), SIT.clone().add(V(-0.12, 0.05, 0))], false, 'centripetal'), v = V(), d = V(), d2 = V();
    return { at: V(-0.26, 1.5, 0.6), focus: V(0, 1.62, 0.85), update({ t, u }) {
      const A = 0.1, B = 0.7, fly = u > A && u < B, x = span(u, A, B), e = x < 0.12 ? (x * x) / 0.24 : x - 0.06, q = e / 0.94, land = ramp(u, B - 0.07, B - 0.01), feed = bump(u, 0.75, 0.93, 0.05), push = bump(u, 0.05, 0.14, 0.04) - 0.6 * bump(u, B - 0.02, B + 0.06, 0.03);
      const g = G.clone().add(V(0, 0.09 * push, 0.06 * push)); K.body(-0.03, 0.1); K.R('l', g); K.hold(glove, 'l', V(0.02, 0.7, 0.5));
      if (fly) { path.getPoint(clamp01(q), v); path.getTangent(clamp01(q), d); path.getTangent(clamp01(q + 0.05), d2); const yaw = Math.atan2(d.x, d.z), turn = Math.atan2(Math.sin(Math.atan2(d2.x, d2.z) - yaw), Math.cos(Math.atan2(d2.x, d2.z) - yaw)); F.g.position.copy(v); F.g.rotation.set(-Math.asin(d.y) * 0.7 * (1 - land) - 0.75 * land * (1 - ramp(u, B - 0.02, B)), yaw, -1.6 * turn * (1 - land), 'YXZ'); F.flap(t, x < 0.35 || land > 0.02 ? 1.15 : 0.18, 1 - ramp(u, A, A + 0.03)); }
      else { const yaw = u >= B ? lerp(0.75, -0.35, ramp(u, 0.94, 1)) : -0.35 + 0.1 * Math.sin(t * 3); F.g.position.copy(SIT).add(V(0, 0.09 * push, 0.06 * push)); F.g.rotation.set(0.28 * feed * (0.6 + 0.4 * Math.sin(t * 17)), yaw, 0, 'YXZ'); F.flap(t, 0, u >= B ? ramp(u, B, B + 0.05) : 1); }
      const pouch = V(0.36, 1.02, 0.06), mouth = SIT.clone().add(V(0.12, 0.2, 0.16)); K.R('r', V(0.44, 0.98, 0.2).lerp(pouch, ramp(u, 0.62, 0.7)).lerp(mouth, feed)); meat.visible = u > 0.7 && u < 0.86; meat.position.copy(K.at('r')).add(V(-0.05, 0.02, 0.03));
      v.copy(F.g.position).sub(V(0, 1.5, 0.1)); eyesUp(P, -0.3 * clamp01(v.y), Math.max(-0.9, Math.min(0.9, Math.atan2(v.x, Math.max(0.3, v.z))))); H.g.rotation.y = -1.2 + 0.12 * Math.sin(t * 1.3);
    } };
  },

  // a book pushed back into its row (room.js, the University's library: the shelf's front stands 0.55 m off on the far side): the row
  // moves along and the last one falls out at the other end; or, `out`, the law book is taken down, read and put back
  shelve(K, { out = false } = {}) {
    const { M, P } = K, Y = 1.66, X0 = 0.72, cols = ['#a8322a', '#d0a13a', '#2f6f8f', '#8a3f7a', '#3f8f56'], book = (c, w = 0.065, h = 0.33, d = 0.27) => { const g = K.worked(K.grp()), m = mat(c, { roughness: 0.6 }); for (const s of [-1, 1]) K.put(boxGeo(d, h, 0.008), m, 0, h / 2, s * w / 2, g); K.put(boxGeo(0.012, h, w + 0.008), m, -d / 2, h / 2, 0, g); K.put(boxGeo(d - 0.03, h - 0.025, w - 0.012), M.clothIvory, 0.004, h / 2, 0, g); for (const y of [0.07, h - 0.07]) K.put(boxGeo(0.016, 0.014, w + 0.012), mat('#c9a24a'), -d / 2, y, 0, g); return g; };
    const row = [0.33, 0.405, 0.48].map((z, i) => { const g = book(cols[i + 1]); g.position.set(X0, Y, z); g.z0 = z; return g; }), B = book(cols[0], 0.07, 0.35), last = row[2]; if (out) B.traverse((o) => { if (o.material === mat(cols[0], { roughness: 0.6 })) o.material = mat('#2f5fa8', { roughness: 0.6 }); });
    const open = K.worked(K.grp()); if (out) { for (const s of [-1, 1]) { K.put(boxGeo(0.3, 0.018, 0.39), mat('#2f5fa8'), s * 0.15, 0, 0, open).rotation.z = s * 0.18; K.put(boxGeo(0.25, 0.03, 0.32), M.clothIvory, s * 0.135, 0.022, 0, open).rotation.z = s * 0.18; for (let i = 0; i < 6; i++) K.put(boxGeo(0.19, 0.003, 0.012), M.woodDark, s * 0.135, 0.041 + 0.0243 * 0, -0.11 + 0.044 * i, open).rotation.z = s * 0.18; } }
    const page = K.grp(0, 0.045, 0, open), paper = mat('#b3a684', { roughness: 1 }); if (out) { K.put(boxGeo(0.24, 0.004, 0.31).translate(0.12, 0, 0), paper, 0, 0, 0, page); open.traverse((o) => { if (o.material === M.clothIvory) o.material = paper; }); } // (duller than cloth: under the lamp the leaves shone white)
    const pile = [0, 1, 2].map((i) => { const g = book(cols[(i + 2) % 5], 0.07); g.rotation.set(Math.PI / 2, 0, 0.15 * i, 'YXZ'); return g; }); pile.forEach((g) => { g.visible = !out; });
    if (!out) for (let i = 0; i < 3; i++) { const g = book(cols[(i * 2 + 1) % 5]); g.position.set([0.12, 0.3, -0.05][i], 0.035 + 0.07 * (i === 1), [0.95, 1.1, 1.25][i]); g.rotation.set(Math.PI / 2, 0, i * 1.1 + 0.4, 'YXZ'); }
    return { at: V(X0, Y + 0.17, 0.3), focus: V(0.2, 1.3, 0.3), update({ t, u }) {
      const slot = V(X0, Y, 0.245);
      if (out) { // taken down, opened, read with a nod, put back
        const get = ramp(u, 0.02, 0.12), down = ramp(u, 0.14, 0.26) * (1 - ramp(u, 0.86, 0.96)), rd = u > 0.25 && u < 0.87; K.body(0.02, lerp(0.35, -0.5, down)); eyesUp(P, lerp(-0.08, 0.34 + 0.04 * Math.sin(t * 7), down), 0.12 * Math.sin(t * 2.2) * down); const from = V(X0 - 0.12, Y + 0.12, 0.245), lap = V(-0.16, 1.14, 0.44), c = from.clone().lerp(lap, down);
        const leaf = ((t * 0.7) % 1 + 1) % 1; open.scale.set(0.12 + 0.88 * ramp(u, 0.25, 0.32) * (1 - ramp(u, 0.8, 0.87)), 1, 1); page.rotation.z = 0.2 + (Math.PI - 0.4) * ramp(leaf, 0.1, 0.55); page.visible = rd && leaf < 0.6; B.visible = !rd; B.position.copy(slot).lerp(V(0.1, 1.05, 0.42), down); B.rotation.set(0, -1.2 * down, 0); open.visible = rd; open.position.copy(lap); open.rotation.set(0.5, -0.75, 0.22); row.forEach((g) => { g.visible = true; }); K.R('r', V(0.34, 1.0, 0.2).lerp(c.clone().add(V(0.3 * down, -0.07 * down, 0)), u < 0.12 ? get : 1)); const pt = (t * 0.45) % 1; K.R('l', V(-0.34, 0.95, 0.15).lerp(V(-0.4, 1.06 + 0.01 * pt, 0.36), down)); return;
      }
      const lift1 = ramp(u, 0.02, 0.24), push = ramp(u, 0.26, 0.4), off = u - 0.4, fell = off > 0, a = Math.max(0, off) * 3.4, look = ramp(u, 0.46, 0.56) * (1 - ramp(u, 0.9, 0.99)); K.body(0.02 + 0.22 * look, 0.3 * (1 - look)); eyesUp(P, lerp(-0.1, 0.5, look), 0.1 * look);
      const stack = V(-0.06, 0.98, 0.33), S = stack.clone().add(V(0, 0.24, 0)), pre = V(X0 - 0.3, Y, 0.245); B.position.copy(S.lerp(pre, lift1).lerp(slot, push)); B.rotation.set(0, 0, 0); const h = B.position.clone().add(V(-0.13, 0.13, -0.01)); K.R('r', u < 0.5 ? h.lerp(V(0.34, 1.2, 0.3), ramp(u, 0.42, 0.5)) : V(0.34, 1.2, 0.3).lerp(V(0.2, 1.28, 0.42), ramp(u, 0.88, 1))); K.R('l', stack.clone().add(V(0, -0.03, -0.02)));
      pile.forEach((g, i) => { g.position.set(stack.x, stack.y + 0.04 + 0.072 * i, stack.z - 0.02); }); row.forEach((g) => { g.position.set(X0, Y, g.z0 + 0.055 * ramp(u, 0.32, 0.4)); g.rotation.set(0, 0, 0); });
      last.position.z += 0.02; if (fell) { const y = Math.max(0.08, Y + 0.1 - 4.9 * a * a); last.position.set(X0 - Math.min(0.42, 0.75 * a), y + 0.03, 0.6 + 0.25 * Math.min(1, a)); last.rotation.set(Math.min(1.45, 3.2 * a), 0.5 * Math.min(1, a), Math.min(0.5, a)); }
    } };
  },

  // a sheep that will not move: he pushes with both hands, his feet slide; then it hops off by itself, and he nearly goes down after it
  stubborn(K) {
    const { M, P } = K, S = sheep(), GO = 0.66, others = [[1.25, 1.75, -2.2, 1], [1.5, 0.35, 0.7, 1], [0.95, 2.6, 2.4, 0.6]].map(([x, z, a, k], i) => { const o = sheep(); o.g.position.set(x, 0, z); o.g.rotation.y = a; o.g.scale.setScalar(k); K.props.add(o.g); return { o, i }; }); K.props.add(S.g); K.worked(S.g); S.g.scale.setScalar(1.15);
    const crook = K.grp(-0.62, 0.03, 0.25); K.put(cylGeo(0.02, 0.022, 1.5, 8).rotateX(Math.PI / 2), M.woodDark, 0, 0, 0, crook); K.put(new THREE.TorusGeometry(0.09, 0.018, 8, 18, 4.2).rotateX(Math.PI / 2), M.woodDark, 0.09, 0, 0.78, crook);
    const tuft = mat('#6f8f34'); for (let i = 0; i < 9; i++) K.put(new THREE.ConeGeometry(0.02, 0.16, 5), tuft, -0.12 + 0.06 * (i % 4), 0.07, 1.62 + 0.05 * (i % 3)).rotation.z = 0.5 * (K.rnd('tf', i) - 0.5);
    return { at: V(0, 0.75, 0.75), focus: V(0.15, 0.85, 0.85), update({ t, u }) {
      const push = ramp(u, 0.08, 0.2) * (1 - ramp(u, GO, GO + 0.04)), heave = push * (0.5 + 0.5 * Math.sin(t * 9)), hop = span(u, GO, GO + 0.13), slip = bump(u, GO, GO + 0.2, 0.05), back = ramp(u, 0.92, 1), z = 0.98 + 0.02 * heave + 0.75 * hop * (1 - back); // (it lets itself be driven back for the next turn)
      S.g.position.set(-0.04, 0.42 * Math.sin(Math.PI * hop), z); S.g.rotation.set(-0.35 * Math.sin(Math.PI * hop), 0, 0.03 * heave); S.head.rotation.set(hop > 0 && hop < 1 ? -0.3 : 0.35 + 0.12 * Math.sin(t * 11), hop > 0 ? 0 : -0.5 * bump(u, 0.35, 0.6, 0.06), 0); S.legs.forEach((l, i) => { l.rotation.x = Math.sin(Math.PI * hop) * (i < 2 ? 0.7 : -0.7) + 0.1 * push * (i < 2 ? -1 : 1); });
      P.root.position.z = -0.12 * push + 0.05 * slip; K.body(0.5 * push + 0.55 * slip + 0.06, 0); eyesUp(P, 0.1 * push - 0.3 * slip); const run = Math.sin(t * 13); if (P.legs) { P.legs[0].rotation.x = 0.55 * push * (0.5 + 0.5 * run) + 0.5 * slip; P.legs[1].rotation.x = 0.55 * push * (0.5 - 0.5 * run) - 0.5 * slip; }
      const rump = V(0, 1.02, Math.min(z, 1.05) - 0.42), free = 1 - push, w = Math.sin(t * 16); for (const [k, x] of [['r', 0.14], ['l', -0.17]]) K.R(k, rump.clone().add(V(x, 0, 0)).lerp(V(x * 2.4, slip > 0.02 ? 1.0 + 0.3 * slip * (1 + 0.4 * w * Math.sign(x)) : 0.92, 0.12 + 0.45 * slip), free));
      others.forEach(({ o, i }) => { o.head.rotation.x = u > GO && u < 0.9 ? -0.15 : 0.7 + 0.12 * Math.sin(t * 6 + i * 2); });
    } };
  },

  // the lookout on his rise, from the side: a hand over his eyes, far out; then the place is found on the map and marked
  spy(K) {
    const { M, P } = K, Y = 0.34; K.base('rise'); const map = K.worked(K.grp()), ink = mat('#8a3b22'); K.put(boxGeo(0.44, 0.012, 0.34), mat('#f0dfb4', { roughness: 0.8 }), 0, 0, 0, map); for (const s of [-1, 1]) K.put(cylGeo(0.022, 0.022, 0.36, 10).rotateX(Math.PI / 2), mat('#d8bf86'), s * 0.23, 0.008, 0, map); for (let i = 0; i < 6; i++) K.put(boxGeo(0.055, 0.004, 0.012), ink, -0.15 + 0.055 * i, 0.009, 0.08 * Math.sin(i * 1.1), map).rotation.y = Math.cos(i * 1.1); const cross = K.grp(0.14, 0.01, -0.07, map); const bars = [0.78, -0.78].map((a) => { const g = K.grp(0, 0, 0, cross); g.rotation.y = a; K.put(boxGeo(0.075, 0.006, 0.018).translate(0.0375, 0, 0), M.clothRed, -0.0375, 0, 0, g); g.children[0].userData.bar = true; return g.children[0]; });
    const quill = K.worked(new THREE.Group()); K.put(cylGeo(0.006, 0.004, 0.2, 6).translate(0, -0.06, 0), M.clothIvory, 0, 0, 0, quill); K.put(boxGeo(0.045, 0.16, 0.006), M.clothIvory, 0, 0.1, 0, quill);
    const staff = K.grp(0.55, Y - 0.1, -1.2); K.put(cylGeo(0.024, 0.028, 2.3, 8), M.wood, 0, 1.15, 0, staff); K.put(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0.17], [0.62, 0.02], [0, -0.13]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.012, bevelEnabled: false }).rotateY(-Math.PI / 2), M.clothRed, 0, 2.05, 0.02, staff);
    return { at: V(0, 1.4, 0.4), focus: V(0, 1.35, 0.3), update({ t, u }) {
      const down = bump(u, 0.12, 0.96, 0.08), sweep = Math.sin(u * 2 * Math.PI) * (1 - down); P.root.position.set(0, Y, 0); K.body(0.1 * (1 - down) + 0.04, 0.12 * sweep); eyesUp(P, lerp(-0.06, 0.42, down), 0.35 * sweep); cross.visible = u > 0.22; cross.scale.setScalar(1.9); bars[0].scale.x = Math.max(0.01, ramp(u, 0.22, 0.32)); bars[1].scale.x = Math.max(0.01, ramp(u, 0.36, 0.46)); /* (one stroke, then the other) */
      K.R('r', V(0.13 + 0.05 * sweep, Y + 1.56, 0.33).lerp(V(0.06 + 0.03 * Math.sin(t * 14) * bump(u, 0.22, 0.48, 0.04), Y + 1.13, 0.52), down)); K.hold(quill, 'r', V(0.2, 0.9, -0.4)); quill.scale.setScalar(1.9); quill.visible = down > 0.3; const h = V(-0.3, Y + 1.02 + 0.08 * down, 0.46); K.R('l', h); map.position.copy(h).add(V(0.19, 0.05, 0.1)); map.rotation.set(0.55, 0, 0.6); map.scale.setScalar(1.35); if (down > 0.05) { map.updateMatrixWorld(true); const X = K.props.worldToLocal(map.localToWorld(V(0.14 + 0.05 * Math.sin(t * 13) * bump(u, 0.22, 0.48, 0.04), 0.01, -0.07 + 0.04 * Math.cos(t * 13)))); K.R('r', X.add(V(0.03, 0.15, -0.06)).lerp(K.at('r'), 1 - down)); } /* (tipped toward us) */
    } };
  },

  // the sweep in the fireplace, both hands on the pole: the round brush comes down out of the flue, and goes up again
  flue(K) {
    const { M, P } = K, Q = K.worked(K.grp()), black = mat('#14110f', { roughness: 1 }), z = 0.5;
    K.put(cylGeo(0.02, 0.02, 1.5, 8).translate(0, -0.75, 0), M.wood, 0, 0, 0, Q); K.put(cylGeo(0.035, 0.035, 0.2, 10), M.woodDark, 0, 0, 0, Q);
    const straw = mat('#b99a5c', { roughness: 0.95 }); for (let k = 0; k < 4; k++) for (let i = 0; i < 20; i++) { const b = K.put(cylGeo(0.011, 0.008, 0.2, 5).translate(0, 0.1, 0).rotateZ(Math.PI / 2 - 0.25 * (k - 1)).rotateY((i + 0.25 * k) * Math.PI / 10), straw, 0, 0.05 * (k - 1.5), 0, Q); b.castShadow = false; }
    const fall = K.bits(26, new THREE.DodecahedronGeometry(0.042, 0), black, { from: (i) => V(0.3 * (K.rnd('fx', i) - 0.5), 1.95, z + 0.3 * (K.rnd('fz', i) - 0.5)), v: (i) => V(0.3 * (K.rnd('fv', i) - 0.5), -0.2, 0.3 * (K.rnd('fw', i) - 0.5)), g: 6, life: 0.75 });
    return { at: V(0, 1.7, z), update({ t, u }) {
      const k = u < 0.45 ? ease(u / 0.45) : 1 - ease((u - 0.45) / 0.55), y = lerp(1.45, 2.22, k);
      Q.position.set(0, y, z); Q.rotation.y = 0.9 * k; K.body(0.1 - 0.1 * k, 0); eyesUp(P, -0.3, 0);
      K.R('r', V(0.05, y - 0.6, z - 0.03)); K.R('l', V(-0.05, y - 0.86, z - 0.03)); fall(u * 1.1, u > 0.5);
    } };
  },

  // the judge at the desk: the seal comes down on one paper after the other, and each flies onto a tower of papers that sways at every blow
  seal(K) {
    const { M, P } = K, y0 = 0.86, paper = mat('#f1e6c8'), wax = mat('#c21f2c', { roughness: 0.35 }), ink = mat('#6b5a48'), N = 26, H = 0.026, Z0 = 0.66, Z1 = 1.36;
    K.put(boxGeo(1.0, 0.07, 1.5), M.wood, 0, y0 - 0.035, 1.0); for (const x of [-0.42, 0.42]) for (const z of [0.36, 1.64]) K.put(boxGeo(0.09, y0 - 0.07, 0.09), M.woodDark, x, (y0 - 0.07) / 2, z);
    const sheet = (g, h = 0.01) => { K.put(boxGeo(0.4, h, 0.48), paper, 0, 0, 0, g); for (let i = 0; i < 4; i++) K.put(boxGeo(0.28 - 0.08 * (i === 3), 0.004, 0.018), ink, 0, h / 2 + 0.001, -0.19 + 0.055 * i, g); const d = K.put(cylGeo(0.075, 0.082, 0.02, 18), wax, 0, h / 2 + 0.008, 0.1, g); return d; };
    const tower = Array.from({ length: N }, (_, i) => { const g = K.grp(0, 0, Z1); g.rotation.y = 0.35 * (K.rnd('ty', i) - 0.5); sheet(g, 0.022); return { g, dx: 0.05 * (K.rnd('tx', i) - 0.5), dz: 0.05 * (K.rnd('tz', i) - 0.5), a: g.rotation.y }; });
    const cur = K.worked(K.grp()), dot = sheet(cur), next = K.grp(0.3, y0 + 0.02, 0.62); for (let i = 0; i < 3; i++) K.put(boxGeo(0.36, 0.012, 0.46), paper, 0.01 * i, 0.014 * i, 0, next).rotation.y = 0.1 * i;
    const S = new THREE.Group(); K.put(cylGeo(0.075, 0.075, 0.06, 18).translate(0, -0.13, 0), M.gold, 0, 0, 0, S); K.put(cylGeo(0.03, 0.045, 0.22, 12), M.woodDark, 0, 0, 0, S); K.worked(S);
    return { at: V(0, y0, Z0), focus: V(0, 1.18, 0.85), update({ t, u, hit }) {
      const h = lift(u, hit, 0.1), a = u - hit, fly = ramp(u, 0.68, 0.96), shake = a > 0 ? Math.exp(-6 * a) * Math.sin(a * 40) : 0, top = y0 + N * H;
      tower.forEach(({ g, dx, dz, a: ya }, i) => { const q = (i / N) ** 1.6, lean = 0.1 * Math.sin(t * 1.7) + 0.13 * shake; g.position.set(dx + 0.4 * lean * q, y0 + 0.012 + H * i, Z1 + dz + lean * q); g.rotation.set(0.5 * lean * q, ya, -0.2 * lean * q); });
      dot.visible = a > 0; const inn = ramp(u, 0, 0.16); cur.position.set(lerp(0.3, 0, inn), lerp(y0 + 0.012, top + 0.02, fly) + 0.3 * Math.sin(Math.PI * fly) * (1 - 0.4 * fly) + 0.05 * bump(u, 0, 0.16, 0.07), lerp(Z0, Z1, fly)); cur.rotation.set(-0.7 * Math.sin(Math.PI * fly), 0.25 * fly, 0);
      K.body(0.02 + 0.24 * (1 - h), 0); eyesUp(P, 0.25 - 0.3 * h, 0);
      K.R('r', V(0.05, y0 + 0.2 + 0.7 * h, Z0 + 0.1 - 0.3 * h)); K.hold(S, 'r', V(0, 1, 0.25 * h), V(0, 0, 1));
      const c = cur.position; K.R('l', u > 0.6 ? V(-0.17, Math.min(c.y + 0.02, y0 + 0.75), Math.min(c.z - 0.12, 0.98)).lerp(V(-0.2, y0 + 0.05, 0.44), ramp(u, 0.9, 1)) : V(-0.2, y0 + 0.05, 0.44));
    } };
  },

  // the market stall seen from its side: the merchant tosses his apples over the counter, a boy on a crate catches them in his cap; every third on the head
  toss(K) {
    const { M, P } = K, po = K.goods === 'potatoes', red = po ? M.potato : M.clothRed, G = () => (po ? new THREE.SphereGeometry(0.085, 9, 7).scale(1.3, 0.85, 1) : new THREE.SphereGeometry(0.085, 14, 10)), top = 1.0, KZ = 2.36, KX = 0.4, C = V(-0.04, 1.42, KZ - 0.24);
    const heap = K.grp(0.1, top, 0.78); for (const [x, y, z] of [[-0.2, 0, -0.1], [0, 0, -0.13], [0.2, 0, -0.1], [-0.1, 0, 0.08], [0.12, 0, 0.09], [-0.1, 0.13, -0.03], [0.1, 0.13, -0.03], [0, 0.25, -0.03]]) { K.put(G(), red, x, y + 0.08, z, heap); if (!po) K.put(cylGeo(0.008, 0.008, 0.05, 5), M.woodDark, x, y + 0.175, z, heap); }
    for (const [x, z, c] of [[-0.75, 0.9, '#c9772f'], [0.85, 0.95, '#7c8f4a']]) { K.put(cylGeo(0.26, 0.2, 0.2, 14), M.wood, x, top + 0.1, z); for (let i = 0; i < 6; i++) K.put(new THREE.SphereGeometry(0.09, 10, 8), mat(c), x + 0.13 * Math.cos(i * 1.05), top + 0.23, z + 0.13 * Math.sin(i * 1.05)); }
    K.put(boxGeo(0.62, 0.42, 0.5), M.wood, KX, 0.21, KZ); K.put(boxGeo(0.66, 0.05, 0.54), M.woodDark, KX, 0.42, KZ);
    const boy = K.man('#7a4f8c', KX, KZ, Math.PI + 0.95, {}); boy.root.position.y = 0.44; boy.root.scale.setScalar(0.72); boy.hat.visible = false;
    const cap = K.worked(K.grp()); K.put(cylGeo(0.21, 0.13, 0.17, 16, 1, true), mat('#8a5a2c', { side: THREE.DoubleSide }), 0, 0, 0, cap); K.put(cylGeo(0.13, 0.13, 0.02, 16), mat('#6d4520'), 0, -0.08, 0, cap); const got = [[-0.06, 0.04], [0.07, 0.03]].map(([x, z]) => K.put(G(), red, x, 0.03, z, cap));
    const A = K.worked(K.put(G(), red)); A.scale.setScalar(1.35);
    return { at: V(0, 1.3, 1.1), focus: V(0.1, 1.3, 1.7), update({ t, k, u, period }) {
      const n = ((k % 3) + 3) % 3, miss = n === 2, back = ramp(u, 0.06, 0.24), go = span(u, 0.26, 0.38), R0 = V(0.12, 1.28, 0.62), low = V(0.16, 1.05, 0.2), out = V(0.08, 1.62, 0.72), hand = go > 0 ? low.clone().lerp(out, go ** 0.7).lerp(R0, ramp(u, 0.6, 0.95)) : R0.clone().lerp(low, back);
      P.root.position.y = 0.2; /* (on a duckboard behind the counter: the fruit hid him) */ K.body(0.12 * bump(u, 0.24, 0.6, 0.12) - 0.05 * back * (1 - go), 0); eyesUp(P, 0.02 - 0.12 * go); K.R('r', hand); K.R('l', V(-0.3, top + 0.06, 0.52));
      const f = span(u, 0.38, 0.74), head = V(KX, 1.86, KZ), to = miss ? head : C.clone().add(V(0, 0.05, 0)), peak = 0.55, fa = (u - 0.74) * period;
      A.visible = u < 0.74 || miss; if (f <= 0) A.position.copy(K.at('r')).add(V(0, 0.07, 0.02)); else if (f < 1) { const o = out.clone().add(V(0, 0.08, 0)); A.position.copy(o).lerp(to, f); A.position.y += 4 * peak * f * (1 - f) * 0.7; } else A.position.set(KX + 0.9 * fa, Math.max(0.1, head.y + 0.05 + 1.7 * fa - 5.5 * fa * fa), KZ + 0.7 * fa);
      const hit = u > 0.74 ? Math.exp(-9 * fa) : 0, dip = miss ? 0 : hit, wob = miss && u > 0.74 ? Math.sin(fa * 26) * hit : 0; cap.position.copy(C).add(V(0, -0.09 * dip + 0.03 * Math.sin(t * 5), 0)); got.forEach((g, i) => { g.visible = i < (miss ? 2 : n + (u > 0.74 ? 1 : 0)); });
      boy.body.rotation.set(-0.05 + 0.1 * dip + (miss ? 0.2 * hit : 0), 0, 0.14 * wob); nod(boy, miss && u > 0.74 ? 0.35 * hit : -0.3 * f + 0.25 * dip); boy.root.updateMatrixWorld(true);
      for (const [q, x] of [['r', -0.2], ['l', 0.2]]) { const v = boy.root.worldToLocal(K.props.localToWorld(cap.position.clone().add(V(0.58 * x, -0.02, -0.81 * x)))); reach(boy, q, v); }
    } };
  },

  // a shoe upside down on the iron last: a nail in the sole at every blow, the other hand on the heel
  cobbler(K) {
    const { M, P } = K, y0 = 0.64;
    table(K, 1.15, 0.6, y0, 0.72);
    K.put(cylGeo(0.035, 0.09, 0.28, 10), M.iron, 0, y0 + 0.14, 0.7);
    const shoe = K.worked(K.grp(0, y0 + 0.27, 0.66)), leather = mat('#8e2f24'); shoe.scale.setScalar(1.3); // (a red boot upside down, its pale new sole up: it was a flat orange board)
    K.put(new THREE.SphereGeometry(0.11, 12, 8).scale(0.8, 0.55, 1.35).translate(0, 0.02, 0.1), leather, 0, 0, 0, shoe); K.put(cylGeo(0.078, 0.092, 0.24, 16).translate(0, -0.065, -0.1), leather, 0, 0, 0, shoe); K.put(cylGeo(0.1, 0.1, 0.035, 16).translate(0, -0.17, -0.1), mat('#d9b27a'), 0, 0, 0, shoe);
    K.put(boxGeo(0.15, 0.03, 0.42).translate(0, 0.085, 0.03), mat('#d9b27a'), 0, 0, 0, shoe); K.put(boxGeo(0.14, 0.05, 0.11).translate(0, 0.12, -0.13), mat('#5b3216'), 0, 0, 0, shoe);
    const nails = Array.from({ length: 6 }, (_, i) => K.put(cylGeo(0.013, 0.013, 0.02, 6), mat('#e8c25a', { metalness: 0.7, roughness: 0.3 }), i % 2 ? 0.045 : -0.045, 0.107, 0.0 + 0.045 * i - 0.03, shoe));
    for (const [x, z, c] of [[0.3, 0.88, '#3e5a3a'], [0.47, 0.88, '#3e5a3a']]) { K.put(new THREE.SphereGeometry(0.1, 10, 8).scale(0.75, 0.6, 1.35), mat(c), x, y0 + 0.06, z + 0.05); K.put(cylGeo(0.06, 0.075, 0.17, 10), mat(c), x, y0 + 0.13, z - 0.05); }
    for (let i = 0; i < 3; i++) K.put(cylGeo(0.06, 0.06, 0.7, 10).rotateZ(Math.PI / 2), mat(['#a45f2c', '#7b2f26', '#c9a26a'][i]), 0.1, 0.12 + (i > 1 ? 0.11 : 0), 0.62 + (i % 2) * 0.13 + (i > 1 ? 0.06 : 0)); // rolls of leather under the bench
    const H = hammer(K, (g, l) => { K.put(boxGeo(0.07, 0.07, 0.19), mat('#aeb8be', { metalness: 0.6, roughness: 0.35 }), 0, l, 0, g); });
    return { at: V(0, y0 + 0.41, 0.68), update({ t, k, u, hit }) {
      const h = lift(u, hit); K.body(0.04 + 0.1 * (1 - h)); eyesUp(P, 0.3);
      K.R('l', V(-0.12, y0 + 0.3, 0.5)); K.R('r', V(0.12, y0 + 0.5 + 0.3 * h, 0.36 - 0.06 * h)); K.hold(H, 'r', V(-0.3 * (1 - h), 0.02 + 1.1 * h, 1), V(0, -1, 1.1 * h));
      shoe.position.y = y0 + 0.27 - 0.012 * (1 - h); nails.forEach((n, i) => { n.visible = i < (((k % 6) + 6) % 6) + (u > hit ? 1 : 0); });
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
    const needle = new THREE.Group(); K.put(cylGeo(0.01, 0.003, 0.13, 6).translate(0, 0.065, 0), mat('#eef2f4', { metalness: 0.8, roughness: 0.2 }), 0, 0, 0, needle); K.worked(needle);
    const thread = K.line(0.006, mat('#f2c14a', { emissive: '#8a6a20', emissiveIntensity: 0.6 }));
    return { at: V(-0.1, y0 + 0.05, 0.7), update({ t, k, u }) {
      const n = ((k % 9) + 9) % 9, z = 0.58 + n * 0.045, pull = bump(u, 0.12, 0.92, 0.36), p = V(-0.16, y0 + 0.04, z);
      K.body(0.24 - 0.06 * pull); eyesUp(P, 0.32 - 0.25 * pull); seam.forEach((s, i) => { s.visible = i <= n; });
      K.R('l', V(-0.28, y0 + 0.07, 0.56)); K.R('r', V(lerp(-0.12, 0.36, pull), y0 + lerp(0.1, 0.72, pull), lerp(z - 0.06, 0.42, pull)));
      K.hold(needle, 'r', V(-0.3, lerp(-1, 0.7, ramp(pull, 0.3, 0.8)), 0.4), V(1, 0, 0)); thread.set(p, K.at('r')); if (u < 0.1) thread.visible = false;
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
    return { at: V(-0.1, 1.0, Z - 0.1), update({ t, u, period }) {
      // the last wheel is missing: he sets it on its axle, everything starts to turn, and he throws up a hand (the critic, 2026-12-28: a hand resting on a rim)
      const set = ramp(u, 0.1, 0.32), s = Math.max(0, u - 0.36) * period, run = ramp(u, 0.36, 0.42), joy = ramp(u, 0.44, 0.54), a = -s * 3.4; w1.position.set(lerp(-0.42, -0.08, set), lerp(1.12, 0.98, set) + 0.03 * Math.sin(t * 3) * (1 - set), lerp(0.62, Z - 0.02, set)); w1.rotation.x = a; w2.rotation.x = -a * 1.85; w3.rotation.x = -a * 2.4; hand.rotation.x = s * 0.9; bar.rotation.y = 0.5 * Math.sin(s * 5.2);
      stone.position.y = 0.42 + ((s * 0.05) % 0.35); rope.set(V(-0.08, stone.position.y + 0.1, Z - 0.28), V(-0.08, 0.98, Z - 0.27));
      K.body(0.02 + 0.14 * set * (1 - joy)); eyesUp(P, 0.12 - 0.22 * joy); void run; const c = w1.position;
      K.R('l', V(c.x - 0.02, c.y + 0.12, c.z - 0.24).lerp(V(-0.46, 1.78 + 0.05 * Math.sin(t * 11), 0.24), joy)); K.R('r', V(c.x + 0.05, c.y - 0.12, c.z - 0.24).lerp(V(0.42, 1.76 + 0.05 * Math.sin(t * 11 + 1), 0.24), joy));
    } };
  },

  // at a lectern with a great book and a skull, two pupils before him: a hand on the chin... a finger up: he has it!
  philosopher(K) {
    const { M, P } = K; K.put(cylGeo(0.05, 0.07, 0.95, 10), M.wood, 0.05, 0.48, 0.66); K.put(cylGeo(0.24, 0.28, 0.06, 14), M.woodDark, 0.05, 0.03, 0.66);
    const top = K.worked(K.grp(0.05, 1.0, 0.64)); top.rotation.x = 0.35; K.put(boxGeo(0.66, 0.04, 0.42), M.wood, 0, 0, 0, top); K.put(boxGeo(0.56, 0.05, 0.36), mat('#7a2f28'), 0, 0.04, 0, top); for (const s of [-1, 1]) K.put(boxGeo(0.255, 0.045, 0.32).rotateZ(-s * 0.1), mat('#f3ecd8'), s * 0.135, 0.075, 0, top); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.put(boxGeo(0.18, 0.004, 0.012).rotateZ(-s * 0.1), mat('#4a3a2c'), s * 0.135, 0.1, -0.11 + i * 0.05, top);
    // a stool with a skull and a candle on more books
    const SX = 0.72, SZ = 0.02; K.put(boxGeo(0.4, 0.5, 0.36), M.wood, SX, 0.25, SZ); K.put(boxGeo(0.32, 0.08, 0.26), mat('#3f6488'), SX, 0.54, SZ); K.put(boxGeo(0.28, 0.07, 0.24).rotateY(0.3), mat('#8a6a2f'), SX, 0.615, SZ); const bone = mat('#dccb9c'), skull = new THREE.Group(); K.put(new THREE.SphereGeometry(0.15, 16, 12).scale(0.9, 0.95, 1.08), bone, 0, 0.13, 0, skull); K.put(boxGeo(0.14, 0.1, 0.12), bone, 0, 0.0, 0.07, skull); for (const s of [-1, 1]) K.put(new THREE.SphereGeometry(0.042, 10, 8), mat('#2a2320'), s * 0.06, 0.12, 0.125, skull); K.put(new THREE.ConeGeometry(0.02, 0.04, 4), mat('#2a2320'), 0, 0.06, 0.15, skull); for (let i = -2; i < 3; i++) K.put(boxGeo(0.004, 0.035, 0.006), mat('#2a2320'), i * 0.024, -0.01, 0.132, skull); K.worked(skull);
    const pupils = [['#8a5a2f', -0.05, 1.7, 0]] /* (one is enough: the near one always hid the other) */.map(([c, x, z, i]) => { const m = K.man(c, x, z, Math.PI + (i ? 0.35 : -0.1), { ground: true }); m.root.children.forEach((o) => { if (o.isMesh) o.visible = false; }); /* (on their knees under the robe: the legs were loose blocks) */ return m; });
    return { at: V(0.05, 1.1, 0.6), update({ t, u }) {
      // he looks the skull in the face, tilts his head (it tilts too), and nods (it nods too): good advice. One pupil listens, the other falls asleep (the critic, 2026-12-28: with the hands up it was a school)
      const up = ramp(u, 0.0, 0.1), til = Math.sin(clamp01((u - 0.1) / 0.36) * Math.PI * 2), ear = 0, aha = bump(u, 0.5, 0.96, 0.05), nd = Math.sin(t * 8) * aha * 0.5, boo = bump(u, 0.56, 0.9, 0.06); K.body(0.1 * up - 0.04 + 0.08 * boo, 0.1); eyesUp(P, 0.05 + 0.2 * nd, 0); P.head.rotation.z = P.hat.rotation.z = 0.34 * til;
      K.R('l', V(-0.14, 1.16, 0.6).lerp(V(-0.2, 1.36 + 0.05 * nd + 0.03 * Math.abs(til), 0.74), up).lerp(V(-0.2, 1.34 + 0.06 * nd, 0.78), boo)); K.hold(skull, 'l', V(-0.55 * til, 1, 0.3 * nd), V(-0.7, 0, -0.7 + 1.4 * boo)); /* (and shows it to the pupil who sleeps) */ K.R('r', V(0.05, 1.46 + 0.025 * Math.sin(t * 9) * (1 - ear), 0.27)); // (the other hand strokes his chin)
      pupils.forEach((m, i) => { const y = m.body.position.y, z = i ? 0 : clamp01((u - 0.12) / 0.5), jolt = i ? 0 : ramp(u, 0.62, 0.65) * (1 - ramp(u, 0.92, 1)), nap = z * (1 - ramp(u, 0.61, 0.64)); nod(m, i ? -0.12 + 0.12 * Math.sin(t * 3) : 0.65 * nap + 0.06 * Math.sin(t * 5) * nap - 0.25 * jolt); m.body.rotation.set(0.24 * nap - 0.34 * jolt, 0, i ? 0 : 0.34 * nap); reach(m, 'r', V(0.17, y + 0.42, 0.34).lerp(V(0.06, y + 0.98, 0.3), i).lerp(V(0.42, y + 1.12, 0.3), jolt)); reach(m, 'l', V(-0.17, y + 0.42, 0.34).lerp(V(-0.42, y + 1.12, 0.3), jolt)); });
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
      /* (a step back from the work: the hands before the coat, not in it, owner 2026-12-28) */ P.root.position.z = -0.36; K.body(0.12 + 0.3 * low); eyesUp(P, 0.2); K.R('r', GR.clone().add(V(0.02, 0, 0))); K.R('l', GR.clone().addScaledVector(dir, 0.46).add(V(-0.03, 0, 0))); K.hold(S, 'r', dir, V(0, 0.4, -1));
      const f = span(u, 0.74, 0.92), up = u > 0.36 && u < 0.94; clod.visible = up; const on = K.at('r').addScaledVector(dir, 1.02).add(V(0, 0.09, 0)); clod.position.copy(on); if (f > 0) { clod.position.lerpVectors(V(-0.02, 1.12, 1.24), V(0.02, 0.36, 1.72), f); clod.position.y += 0.7 * f * (1 - f); }
      heap.scale.setScalar(1 + 0.03 * bump(u, 0.9, 1, 0.04));
    } };
  },

  // the scythe swings from his right to his left through the standing corn; a row falls at every stroke and he steps forward
  scythe(K) {
    const { M, P } = K, straw = mat('#e0b64c'), N = 11, ROWS = 13, STEP = 0.3, W = 1.05;
    const geo = cylGeo(0.012, 0.014, 0.72, 5).translate(0, 0.36, 0), ear = new THREE.SphereGeometry(0.035, 7, 6).scale(1, 2.4, 1);
    const stalks = [], im = [new THREE.InstancedMesh(geo, straw, N * ROWS * 2), new THREE.InstancedMesh(ear, mat('#c98f2e'), N * ROWS * 2)]; for (const m of im) { m.castShadow = true; m.frustumCulled = false; m.userData.touch = true; K.props.add(m); }
    for (let r = 0; r < ROWS; r++) for (let i = 0; i < N * 2; i++) stalks.push({ r, x: -0.5 + ((W + 0.5) * (i + K.rnd('sx', r, i))) / (N * 2), z: 0.86 + r * STEP + STEP * K.rnd('sz', r, i), a: 6.28 * K.rnd('sa', r, i), h: 0.88 + 0.24 * K.rnd('sh', r, i) });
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
        e.set(0.05 * Math.sin(s * 1.6 + w.x * 2) + 0.55 * Math.sin(w.a) * f, 0, 1.5 * f + 0.05 * Math.cos(w.a)); q.setFromEuler(e);
        m4.compose(V(w.x - 0.18 * f, 0.02 + 0.06 * f * (0.4 + K.rnd('sy', i)), w.z), q, V(1, w.h, 1)); im[0].setMatrixAt(i, m4); m4.multiply(new THREE.Matrix4().makeTranslation(0, 0.76, 0)); im[1].setMatrixAt(i, m4);
      });
      for (const m of im) m.instanceMatrix.needsUpdate = true;
    } };
  },

  // the edge held on the turning stone, sparks flying from it; `blade`: the executioner's axe or a sword
  grind(K, { blade = 'axe' } = {}) {
    const { M, P } = K, steel = mat('#dfe6ea', { metalness: 0.7, roughness: 0.25 }), Y0 = 0.74, Z0 = 0.98, RR = 0.42;
    const w = K.worked(K.grp(0, Y0, Z0)); K.put(cylGeo(RR, RR, 0.16, 36).rotateZ(Math.PI / 2), mat('#a8a196'), 0, 0, 0, w); for (let i = 0; i < 5; i++) K.put(boxGeo(0.17, 0.05, 0.06), mat('#8f887d'), 0, 0.27 * Math.cos(i * 1.257), 0.27 * Math.sin(i * 1.257), w); K.put(cylGeo(0.03, 0.03, 0.6, 8).rotateZ(Math.PI / 2), M.iron, 0, 0, 0, w); for (let i = 0; i < 2; i++) K.put(boxGeo(0.168, 0.76, 0.05).rotateX(i * 1.571), mat('#5f5a52'), 0, 0, 0, w); // (a cross on it: it goes round)
    for (const x of [-0.2, 0.2]) for (const s of [-1, 1]) { const b = K.put(boxGeo(0.06, 0.95, 0.07), M.wood, x, 0.4, Z0 + s * 0.22); b.rotation.x = -s * 0.5; } K.put(boxGeo(0.34, 0.14, 0.62), M.woodDark, 0, 0.24, Z0); // the trough of water
    const T = new THREE.Group(); let C, dir, face, grip, second;
    if (blade === 'axe') { K.put(cylGeo(0.022, 0.026, 0.95, 8).translate(0, 0.35, 0), M.wood, 0, 0, 0, T); const sh = new THREE.Shape(); sh.moveTo(-0.07, -0.08); sh.lineTo(0.07, -0.08); sh.quadraticCurveTo(0.12, 0.14, 0.34, 0.25); sh.quadraticCurveTo(0, 0.41, -0.34, 0.25); sh.quadraticCurveTo(-0.12, 0.14, -0.07, -0.08); /* (hollow sides, a round edge: it was a sheet of paper) */ K.put(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.015).rotateY(Math.PI / 2).rotateX(Math.PI / 2), steel, 0, 0.72, 0, T); C = V(0, Y0 + RR * 0.82, Z0 - RR * 0.57); dir = V(-0.12, 0.42, 1); face = V(0, -0.86, 0.5); grip = [0.72, 0.31]; second = 0.4; }
    else { K.put(cylGeo(0.022, 0.022, 0.2, 8).translate(0, 0, 0), M.gear, 0, 0, 0, T); K.put(new THREE.SphereGeometry(0.035, 10, 8), M.gold, 0, -0.12, 0, T); K.put(boxGeo(0.04, 0.035, 0.26), M.gold, 0, 0.11, 0, T); const dark = mat('#7d8a93', { metalness: 0.6, roughness: 0.35 }); K.put(boxGeo(0.018, 0.92, 0.09).translate(0, 0.58, 0), dark, 0, 0, 0, T); K.put(new THREE.ConeGeometry(0.046, 0.12, 4).scale(0.25, 1, 1), dark, 0, 1.1, 0, T); C = V(0, Y0 + RR, Z0 - 0.03); dir = V(-0.05, 0.05, 1); face = V(0, -1, 0.05); grip = [0.78, 0.036]; second = 0.52; }
    K.worked(T);
    dir.normalize(); const fz = face.clone().sub(dir.clone().multiplyScalar(face.dot(dir))).normalize();
    const spark = mat('#ffcf6a', { emissive: '#ff9a2a', emissiveIntensity: 2.4 }), fly = Array.from({ length: 5 }, (_, j) => K.bits(9, boxGeo(0.012, 0.05, 0.012), spark, { from: () => C, v: (i) => V(1.6 * (K.rnd('gx', i, j) - 0.5), 1.0 + 1.9 * K.rnd('gy', i, j), (blade === 'axe' ? 0.8 : 1.7) + 1.4 * K.rnd('gz', i, j)), g: 7, life: 0.5 }));
    return { at: C, update({ t }) {
      const slide = 0.16 * Math.sin(t * 3.2); w.rotation.x = t * 9; P.root.position.z = blade === 'axe' ? -0.46 : -0.32; K.body(0.2 + 0.03 * Math.sin(t * 3.2)); eyesUp(P, 0.26);
      const g = C.clone().addScaledVector(dir, -(grip[0] + slide)).addScaledVector(fz, -grip[1]); if (blade !== 'axe') g.x += 0.02;
      K.R('r', g); K.hold(T, 'r', dir, fz); K.R('l', K.at('r').addScaledVector(dir, second).add(V(-0.03, 0.03, 0)));
      fly.forEach((f, j) => f(((t * 2 + j / 5) % 1) * 0.5));
    } };
  },

  // long strokes of the brush along the horse's side, dust off the coat
  brush(K) {
    const { M, P } = K, H = horseModel(mat('#8a5630'), { blaze: true, socks: true }), g = K.grp(0.62, 0, 0.95); g.add(H.g);
    K.put(boxGeo(0.7, 0.4, 0.45), M.hay, -0.45, 0.2, 2.35); K.put(cylGeo(0.2, 0.16, 0.32, 12), M.wood, -0.62, 0.16, 0.62); K.put(cylGeo(0.185, 0.185, 0.02, 12), mat('#7fb2cc', { roughness: 0.2 }), -0.62, 0.3, 0.62);
    const B = new THREE.Group(); K.put(boxGeo(0.09, 0.2, 0.05), mat('#d9a45c'), 0, 0.02, 0.03, B); K.put(boxGeo(0.08, 0.19, 0.05), mat('#f0e2bf'), 0, 0.02, 0.075, B); B.scale.setScalar(1.5); K.worked(B); K.worked(H.g);
    const dust = K.bits(6, new THREE.SphereGeometry(0.018, 6, 5), mat('#c9ab86', { transparent: true, opacity: 0.7 }), { from: (i) => V(0.26, 1.2 - 0.02 * i, 0.62 + 0.04 * i), v: (i) => V(-0.5 - 0.3 * K.rnd('bv', i), 0.5 * K.rnd('bw', i), 0.5 * (K.rnd('bz', i) - 0.3)), g: 1.4, life: 0.7 });
    return { at: V(0.3, 1.25, 0.6), update({ t, u }) {
      const go = u < 0.55 ? ease(u / 0.55) : 1 - ease((u - 0.55) / 0.45), off = bump(u, 0.55, 1, 0.12);
      P.root.rotation.y += 0.3; P.root.position.z = 0.16 * go; K.body(0.1 + 0.12 * go, -0.1 + 0.2 * go); eyesUp(P, 0.06, 0.1);
      K.R('r', V(0.18 - 0.05 * off, 1.28 - 0.14 * go, 0.56 + 0.4 * go)); K.hold(B, 'r', V(0, -0.3, 1), V(1, 0, 0)); K.R('l', V(0.05, 1.28, 0.42)); dust(u * 1.1, u > 0.1 && u < 0.8);
      H.head.rotation.x = 0.1 + 0.1 * Math.sin(t * 1.1); H.neck.rotation.x = 0.05 * Math.sin(t * 0.8); H.tail.rotation.x = 0.25 * Math.sin(t * 2.4); H.legs[3].rotation.x = -0.2 * bump((t * 0.25) % 1, 0.4, 0.7, 0.1);
    } };
  },

  // at the fence of the pen: he holds out the hay and the sheep push their heads through for it; a lamb jumps behind them
  fence(K) {
    const { M, P } = K; for (const x of [-0.95, 0, 0.95]) K.put(cylGeo(0.05, 0.06, 1.15, 8), M.wood, x, 0.57, 0.92); for (const y of [0.42, 1.0]) { K.put(boxGeo(2.3, 0.08, 0.05), M.wood, 0, y, 0.92); K.put(boxGeo(2.6, 0.08, 0.05), M.wood, 0, y, 3.5); for (const s of [-1.15, 1.15]) K.put(boxGeo(0.05, 0.08, 2.6), M.wood, s, y * (s < 0 ? 0.62 : 1), 2.2); } for (const x of [-1.15, 0, 1.15]) K.put(cylGeo(0.05, 0.06, 1.15, 8), M.wood, x, 0.57, 3.5); for (const x of [-1.15, 1.15]) K.put(cylGeo(0.05, 0.06, x < 0 ? 0.8 : 1.15, 8), M.wood, x, x < 0 ? 0.4 : 0.57, 2.2); // (closed all round; the side toward the camera lower)
    const flock = [[-0.48, 1.62, 0.08], [0.3, 1.66, -0.12], [0.85, 2.15, -0.5], [-0.1, 2.75, 0.4]].map(([x, z, a], i) => { const S = sheep(); S.g.position.set(x, 0, z); S.g.rotation.y = Math.PI + a; S.g.scale.setScalar(i === 3 ? 0.62 : 1); K.props.add(S.g); K.worked(S.g); return { S, x, z, i }; });
    const hay = new THREE.Group(); for (let i = 0; i < 46; i++) { const h = K.put(cylGeo(0.012, 0.012, 0.62, 4), mat(i % 3 ? '#e6c766' : '#cfa845'), 0.14 * (K.rnd('y1', i) - 0.5), 0.02, 0.14 * (K.rnd('y2', i) - 0.5), hay); h.rotation.set(0.9 * (K.rnd('y3', i) - 0.5), 0, 0.9 * (K.rnd('y4', i) - 0.5)); } K.worked(hay); const hay2 = K.worked(hay.clone()); K.props.add(hay2); const wisps = K.bits(16, cylGeo(0.012, 0.012, 0.22, 4), mat('#e6c766'), { from: () => V(-0.2, 1.35, 1.5), v: (i) => V(1.4 * (K.rnd('wx', i) - 0.5), 1.1 * K.rnd('wy', i), 1.4 * (K.rnd('wz', i) - 0.5)), g: 4, life: 0.8 });
    K.put(boxGeo(0.56, 0.34, 0.4), mat('#d9b85a', { roughness: 1 }), -0.62, 0.17, 0.2); for (const x of [-0.78, -0.46]) K.put(boxGeo(0.025, 0.36, 0.42), mat('#7a5a2c'), x, 0.17, 0.2); for (let i = 0; i < 40; i++) { const r = (n) => K.rnd('bale', i, n) - 0.5; K.put(cylGeo(0.009, 0.009, 0.26, 4), mat(i % 2 ? '#ecd07a' : '#c9a045'), -0.62 + 0.54 * r(0), 0.17 + 0.32 * r(1), 0.2 + (i % 2 ? 0.21 : -0.21)).rotation.set(0.4 * r(2), 0, 1.57 + 0.9 * r(3)); } /* (straw, with its two cords: it read as a wooden box) */ const crook = K.grp(0.5, 0, 0.8); crook.rotation.x = 0.1; K.put(cylGeo(0.02, 0.022, 1.7, 8), M.wood, 0, 0.85, 0, crook); K.put(new THREE.TorusGeometry(0.1, 0.02, 6, 14, Math.PI * 1.3).translate(0.1, 1.7, 0), M.wood, 0, 0, 0, crook);
    return { at: V(-0.1, 1.0, 0.95), update({ t, u }) {
      // an armful swung back, over the rail, onto the first sheep's head; it wears it and the others eat it; the next armful from the bale
      const REL = 0.3, LAND = 0.46, back = bump(u, 0.04, REL - 0.02, 0.1), fw = bump(u, REL - 0.06, 0.48, 0.08), pick = bump(u, 0.7, 0.98, 0.12), wear = u >= LAND ? 1 - ramp(u, 0.92, 0.99) : 0;
      K.body(0.1 - 0.14 * back + 0.3 * fw + 0.4 * pick, -0.4 * back - 0.75 * pick); eyesUp(P, 0.1 + 0.2 * pick);
      const G = V(-0.1, 1.08, 0.5).lerp(V(-0.1, 1.05, 0.28), back).lerp(V(-0.12, 1.5, 0.66), fw).lerp(V(-0.42, 0.72, 0.34), pick); K.R('l', G.clone().add(V(-0.12, 0, 0))); K.R('r', G.clone().add(V(0.14, 0.02, 0.02)));
      hay.visible = u < REL || u > 0.79; K.props.add(hay); hay.position.copy(G).add(V(0, 0.05, 0.12)); hay.rotation.set(0, 0, 0.2);
      const S0 = flock[0].S; S0.g.updateMatrixWorld(true); const crown = K.props.worldToLocal(S0.head.localToWorld(V(0, 0.2, 0.05))), f = span(u, REL, LAND); hay2.visible = u >= REL && u < 0.985; hay2.scale.setScalar(Math.max(0.05, 1.15 * (u < LAND ? 1 : 0.35 + 0.65 * wear))); hay2.position.copy(V(-0.12, 1.55, 0.8)).lerp(crown.add(V(0, -0.06, 0.2)), f); hay2.position.y += 4 * 0.3 * f * (1 - f);  hay2.rotation.set(f < 1 ? 5 * f : 0, 0.3, f < 1 ? 0 : 1.5 + 0.12 * Math.sin(t * 9)); /* (it lies across the head, like a hat) */ wisps((u - LAND) * 3, u > LAND);
      flock.forEach(({ S, x, z, i }) => { if (i === 0) { const hit = bump(u, 0.45, 0.6, 0.04); S.g.position.set(-0.3, -0.05 * hit, 1.78); S.g.rotation.y = Math.PI + 0.25; S.head.rotation.x = -0.35 * ramp(u, 0.1, 0.25) * (1 - ramp(u, 0.44, 0.5)) + 0.25 * hit; S.head.rotation.z = 0.5 * Math.sin(t * 11) * wear; S.head.rotation.y = 0.3 * Math.sin(t * 7) * wear; S.g.position.y = 0.12 * Math.abs(Math.sin(t * 8)) * bump(u, 0.46, 0.75, 0.05); return; } /* (it looks up, and gets its dinner on its head) */ S.head.rotation.x = i < 2 ? -0.15 + 0.12 * Math.sin(t * 9 + i * 2) : 0.2 * Math.sin(t * 2 + i); if (i === 1 || i === 2) { S.head.rotation.x += wear * (0.2 + 0.16 * Math.sin(t * 13 + i)); S.g.position.x = x - (i === 1 ? 0.14 : 0.3) * wear; } /* (they come and eat it off its head) */ S.head.rotation.y = (i < 3 ? 0.55 * wear * (i === 1 ? 1 : 0.6) : -0.2) + 0.1 * Math.sin(t * 2.3 + i); S.g.position.z = z - (i < 2 ? 0.1 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 2.4)) : 0); if (i === 3) { const j = (t * 1.3) % 1.6; S.g.position.y = j < 0.5 ? 0.5 * Math.sin((j / 0.5) * Math.PI) : 0; S.g.position.x = x + 0.25 * Math.sin(t); } });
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
    const flames = [0, 1, 2, 3, 4].map((i) => { const x = -0.44 + i * 0.125, h = 0.16 + 0.05 * (i % 2); K.worked(K.put(cylGeo(0.036, 0.04, h, 10), M.clothIvory, x, 0.83 + h / 2, 0.88)); const f = K.worked(K.put(new THREE.ConeGeometry(0.036, 0.15, 8), mat('#ffd27a', { emissive: '#ffa53a', emissiveIntensity: 2.6 }), x, 0.83 + h + 0.06, 0.88)); return { f, x, y: 0.83 + h + 0.03 }; });
    const T = new THREE.Group(); K.put(cylGeo(0.01, 0.014, 0.3, 6).translate(0, 0.13, 0), M.clothIvory, 0, 0, 0, T); K.put(new THREE.ConeGeometry(0.036, 0.13, 8), mat('#ffd27a', { emissive: '#ffa53a', emissiveIntensity: 2.6 }), 0, 0.31, 0, T); K.worked(T);
    return { at: V(0, 0.95, 0.9), update({ t, s }) {
      const c = Math.max(0, Math.min(5.4, (s - 0.05) / 0.55)), i = Math.min(4, Math.floor(c)), u = c - Math.floor(c), n = Math.min(4, i + 1), pray = ramp(c, 5.0, 5.4), go = ramp(u, 0.55, 1), tx = lerp(flames[i].x, flames[n].x, go), ty = lerp(flames[i].y, flames[n].y, go) + 0.1 * Math.sin(Math.PI * go);
      flames.forEach(({ f }, j) => { f.visible = c > j + 0.35; const lit = 1 + 0.5 * Math.max(0, 1 - Math.abs(c - j - 0.5) / 0.2); f.scale.set(1.15 * lit, (1.2 + 0.2 * Math.sin(t * 17 + j * 2)) * lit, 1.5 * lit); }); // (each flares up as the taper touches it)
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
    K.put(cylGeo(0.28, 0.3, 0.62, 12), M.wood, 0.62, 0.31, -0.75); K.put(new THREE.SphereGeometry(0.24, 12, 9).scale(1.1, 0.8, 1), mat('#8a6a42'), 0.5, 0.18, 0.5); K.put(new THREE.ConeGeometry(0.13, 0.26, 9), mat('#8a6a42'), 0.5, 0.45, 0.5); K.put(new THREE.ConeGeometry(0.1, 0.12, 9).rotateX(Math.PI), mat('#8a6a42'), 0.5, 0.58, 0.5); // a tied sack
    const cord = K.line(0.007, M.clothIvory);
    return { at: V(-0.05, 0.3, 1.0), update({ t, s }) {
      const c = s % 6.2, inn = ramp(c, 0.1, 1.25), shut = clamp01((c - 1.35) / 0.12), up = ramp(c, 2.1, 2.75) * (1 - ramp(c, 5.6, 6.1)), crouch = 1 - up, stoop = bump(c, 1.55, 2.6, 0.4);
      const j = up > 0.9 ? 0.05 * Math.abs(Math.sin(t * 9)) : 0; door.position.y = 0.3 * (1 - shut); C.position.set(lerp(-0.05, -0.02, up), lerp(0, 1.02, up) + j, lerp(0.95, 0.9, up)); P.root.position.z = 0.38 * up; /* (a step forward: a window frame stood before his face) */ C.rotation.z = 0.1 * Math.sin(t * 8) * up;
      const inside = V(0.02, 0.045, 0.02); rats[0].position.copy(inn < 1 ? V(lerp(-0.7, C.position.x, inn), 0.02 + 0.02 * Math.abs(Math.sin(t * 24)), lerp(2.7, C.position.z + 0.02, inn)) : C.position.clone().add(inside)); rats[0].scale.setScalar(lerp(1.75, 1.45, ramp(c, 0.95, 1.35))); rats[0].rotation.y = inn < 1 ? Math.PI + 0.3 * (inn - 1) : Math.PI + (c > 1.5 ? 0.35 * Math.sin(t * 9) : 0);
      rats.slice(1).forEach((r, i) => { const a = clamp01((c - 1.5 - 0.12 * i) / 0.9); r.position.set(lerp(-0.5 + 0.75 * i, -1.3 + 2.4 * i, a), 0.02 + 0.02 * Math.abs(Math.sin(t * 22 + i)) * (a > 0 ? 1 : 0), lerp(1.75, 4.2, a)); r.visible = a < 1; r.rotation.y = a > 0 ? (i ? 0.6 : -0.3) : Math.PI + 0.3 * Math.sin(t * 3 + i); });
      K.body(0.3 * crouch + 0.42 * stoop - 0.04, 0.05 * Math.sin(t * 3)); if (P.legs2) P.body.position.y = 0.62 - 0.16 * crouch; eyesUp(P, 0.1 * crouch - 0.2 * up);
      if (up < 0.02) { K.R('r', V(0.12, 1.0, 0.5).lerp(V(0.2, 0.62, 0.66), stoop)); K.R('l', V(-0.2, 0.85, 0.42).lerp(V(-0.2, 0.62, 0.66), stoop)); } else for (const [k, x] of [['r', 0.25], ['l', -0.25]]) K.R(k, V(x, 0.02, -0.02).add(C.position).lerp(V(x * 0.8, 0.62, 0.66), 1 - up));
      cord.set(V(0, 0.33 + door.position.y, D / 2).add(C.position), K.at('r')); if (up > 0.02 || shut > 0) cord.visible = shut < 1 && up < 0.02;
    } };
  },

  // the tower first in small: he measures the plan with the dividers, then sets the next piece on the model
  plan(K) {
    const { M, P } = K, y0 = 0.86; table(K, 1.5, 0.85, y0, 0.85); const sheet = K.worked(K.grp(-0.32, y0 + 0.06, 0.78)); sheet.rotation.z = 0.12; K.put(boxGeo(0.74, 0.012, 0.6), mat('#efe3c2'), 0, 0, 0, sheet); const ink = mat('#2f5f9a'); for (const [w, d, x, z] of [[0.44, 0.014, 0, -0.18], [0.44, 0.014, 0, 0.18], [0.014, 0.37, -0.22, 0], [0.014, 0.37, 0.22, 0], [0.014, 0.37, 0, 0], [0.44, 0.014, 0, 0.0]]) K.put(boxGeo(w, 0.006, d), ink, x, 0.01, z, sheet); K.put(new THREE.TorusGeometry(0.12, 0.007, 6, 24).rotateX(Math.PI / 2), ink, 0, 0.012, 0, sheet);
    const mx = 0.02, mz = 1.08, pale = mat('#e2c08a'), parts = []; const piece = (geo, m, y) => { const o = K.worked(K.put(geo, m, mx, y, mz)); parts.push({ o, y }); }; piece(boxGeo(0.32, 0.2, 0.32), M.stone, y0 + 0.1); piece(boxGeo(0.27, 0.18, 0.27), M.stone, y0 + 0.29); piece(boxGeo(0.24, 0.16, 0.24), pale, y0 + 0.46); piece(boxGeo(0.32, 0.06, 0.32), M.wood, y0 + 0.57); piece(new THREE.ConeGeometry(0.24, 0.26, 4).rotateY(Math.PI / 4), mat('#a84a32'), y0 + 0.73);
    const D = new THREE.Group(), legs = [-1, 1].map((s) => { const g = K.grp(0, 0, 0, D); K.put(cylGeo(0.012, 0.004, 0.3, 6).translate(0, 0.15, 0).rotateX(0), M.iron, 0, 0, 0, g); g.userData.s = s; return g; }); K.put(new THREE.SphereGeometry(0.025, 8, 6), M.gold, 0, 0, 0, D); D.scale.setScalar(1.25); K.worked(D);
    return { at: V(-0.1, y0, 0.8), update({ t, k, u }) {
      const n = 1 + (((k % 4) + 4) % 4), place = bump(u, 0.24, 0.95, 0.16), set = ramp(u, 0.44, 0.74), walk = Math.floor(u / 0.1) % 2 ? 0.1 : -0.1; K.body(0.26 - 0.1 * place); eyesUp(P, 0.26);
      parts.forEach(({ o, y }, i) => { o.visible = i < n || (i === n && u > 0.5); if (i === n) { o.visible = true; o.position.set(lerp(0.5, mx, set), lerp(y0 + 0.1, y, set) + 1.1 * set * (1 - set), lerp(0.7, mz, set)); } else o.position.set(mx, y, mz); });
      const hx = n < 5 ? parts[Math.min(4, n)].o.position : V(mx, y0 + 0.7, mz); K.R('l', V(-0.34, y0 + 0.3, 0.52 + 0.05 * Math.sin(u * 20) * (1 - place))); K.hold(D, 'l', V(-0.05, -1, 0.2), V(1, 0, 0)); for (const g of legs) g.rotation.x = g.userData.s * (0.22 + walk);
      K.R('r', V(0.18, y0 + 0.12, 0.5).lerp(hx.clone().add(V(0.12, -0.02, -0.12)), place));
    } };
  },

  // on the road beside the merchant's cart: horse, driver and cart go by, he walks ahead of the wheel, sword on the shoulder
  escort(K) {
    const { M, P } = K, W = K.worked(K.grp(0.05, 0, 0)), BZ = 1.8, bush = K.worked(K.grp(-0.35, 0, BZ)), B = K.man('#3d4450', -0.1, BZ + 0.2, Math.PI + 0.35), C = K.man('#8a6a2f', 0.05, 0, 0);
    K.put(boxGeo(0.86, 0.07, 1.05), M.wood, 0, 0.62, -0.95, W); for (const q of [-1, 1]) { K.put(boxGeo(0.05, 0.24, 1.05), M.wood, q * 0.42, 0.77, -0.95, W); K.put(boxGeo(0.05, 0.05, 1.15), M.woodDark, q * 0.44, 0.68, 0.05, W).rotation.x = -0.12; } K.put(boxGeo(0.86, 0.24, 0.05), M.wood, 0, 0.77, -1.46, W);
    const wheels = [-1, 1].map((q) => { const g = K.grp(q * 0.52, 0.44, -0.95, W); K.put(new THREE.TorusGeometry(0.4, 0.04, 8, 26).rotateY(Math.PI / 2), M.woodDark, 0, 0, 0, g); for (let i = 0; i < 4; i++) K.put(boxGeo(0.035, 0.78, 0.045).rotateX((i * Math.PI) / 4), M.wood, 0, 0, 0, g); return g; });
    for (const [x, y, z, c] of [[-0.2, 0.86, -1.22, '#cfb27c'], [0.2, 0.86, -1.18, '#cfb27c'], [0, 1.12, -1.2, '#a5342c']]) K.put(new THREE.SphereGeometry(0.23, 12, 9).scale(1, 0.95, 1), mat(c), x, y, z, W); K.put(cylGeo(0.17, 0.17, 0.4, 14), mat('#b07a42'), 0.2, 0.86, -0.68, W); K.put(boxGeo(0.34, 0.3, 0.34), mat('#3f6488'), -0.2, 0.81, -0.66, W);
    for (let i = 0; i < 46; i++) { const a = i * 2.4, h = K.rnd('bu', i), r = 0.44 * Math.sqrt(1 - h * h * 0.8), o = K.put(new THREE.IcosahedronGeometry(0.13 + 0.07 * K.rnd('br', i), 0), mat(['#4f7f3c', '#41702f', '#5f9148'][i % 3]), r * Math.cos(a) * 0.75, 0.1 + 0.55 * h, r * 1.25 * Math.sin(a), bush); o.rotation.set(i, i * 2, 0); }
    K.put(boxGeo(0.31, 0.075, 0.3), mat('#1c1a1e'), 0, 1.0, 0.03, B.body); const club = K.worked(K.grp(0, 0, 0, B.r.hand)); K.put(cylGeo(0.06, 0.03, 0.55, 10).translate(0, 0.22, 0), M.wood, 0, 0, 0, club); K.worked(B.root); K.worked(C.root); // (nobody from the kingdom: a stranger with a cloth over his eyes)
    const S = new THREE.Group(); K.put(cylGeo(0.022, 0.022, 0.2, 8), M.gear, 0, 0, 0, S); K.put(new THREE.SphereGeometry(0.035, 10, 8), M.gold, 0, -0.12, 0, S); K.put(boxGeo(0.26, 0.035, 0.04), M.gold, 0, 0.11, 0, S); K.put(boxGeo(0.09, 0.64, 0.018).translate(0, 0.44, 0), mat('#a9b6bf', { metalness: 0.6, roughness: 0.3 }), 0, 0, 0, S); K.worked(S);
    return { at: V(0, 1.0, 0.6), focus: V(0, 1.05, 0.1), update({ t, s: s0 }) {
      const s = s0 % 7, UPS = 0.75, SEE = 1.05; const duck = ramp(s, 2.05, 2.25), off = 1.5 * Math.max(0, s - 2.4) * 0.55; B.root.visible = s > UPS - 0.02 && s < 5; bush.visible = s < 5; /* (he sinks behind the bush, and the bush tiptoes away) */ const up = ramp(s, UPS, UPS + 0.22) * (1 - 0.68 * duck), see = ramp(s, SEE, SEE + 0.25) * (1 - ramp(s, 4.1, 4.5)), caught = ramp(s, SEE + 0.3, SEE + 0.5), jab = Math.max(0, Math.sin((s - SEE - 0.5) * 6.5)) * caught * see * (1 - duck), z = 0.2 + 0.26 * Math.min(s, SEE), go = s < SEE ? 1 : 0, ph = (z / strideLength(0.42)) * Math.PI * 2;
      // he starts, the cart stops behind him; the sword comes down level at the bandit's nose
      P.root.position.z = z; stride(P, go ? ph : 0.6, go ? 0.42 : 0.3, { arms: false }); K.body(0.02 + 0.14 * see, 0.12 * see); eyesUp(P, 0.05, 0.25 * Math.sin(s * 4) * (1 - ramp(s, UPS, SEE)));
      K.R('r', V(0.24, 1.14, z + 0.34).lerp(V(0.04, 1.3, z + 0.46 + 0.14 * jab), see)); K.hold(S, 'r', V(0.05, 1, 0.14).lerp(V(-0.12, 0.3 + 0.05 * Math.sin(t * 9), 1), see), V(1, 0, 0)); K.R('l', V(-0.34, 0.95, z + (go ? 0.14 * Math.sin(ph) : 0.1)));
      const zc = z - 0.92; W.position.z = zc; wheels.forEach((w) => { w.rotation.x = zc / 0.44; }); C.root.position.z = zc + 0.14; stride(C, go ? ph + 1.5 : 0, go ? 0.42 : 0, { arms: false }); C.body.rotation.x = 0.14 * go - 0.12 * see; for (const [k, q] of [['r', 1], ['l', -1]]) reach(C, k, V(q * 0.42, 0.78, 0.2).lerp(V(q * 0.3, 1.42 + 0.03 * Math.sin(t * 23 + q), 0.3), see)); // (the merchant lets go and holds his cheeks)
      B.root.position.y = -1.35 + 1.22 * up + 0.12 * Math.sin(Math.PI * clamp01((s - UPS) / 0.4)); B.body.rotation.x = 0.12 * up - 0.2 * caught - 0.24 * jab; B.root.position.z = BZ + 0.2 - 0.14 * duck + 0.14 * jab + off; bush.position.set(-0.35, 0.05 * Math.abs(Math.sin(off * 14)), BZ + off); B.root.position.x = -0.1 + 0.2 * duck + 0.012 * Math.sin(t * 40) * caught;
      reach(B, 'r', V(0.3, 1.9, 0.12).lerp(V(0.44, 1.72, 0.12), caught).lerp(V(0.2, 1.82, 0.08), duck)); reach(B, 'l', V(-0.34, 1.25, 0.36).lerp(V(-0.44, 1.72, 0.12), caught).lerp(V(-0.2, 1.82, 0.08), duck)); club.visible = duck < 0.3; /* (both hands on his hat) */ club.rotation.x = -0.5 + 0.5 * Math.sin(s * 14) * (1 - caught); // (club up... hands up)
      bush.rotation.z = 0.05 * Math.sin(t * 26) * (bump(s, 0.25, UPS + 0.35, 0.1) + (off > 0 && s < 5 ? 1.6 : 0)); bush.scale.y = 1 + 0.05 * Math.sin(t * 26) * bump(s, 0.25, UPS, 0.1);
    } };
  },

  // at the door of the court: a paper to read, and the way shown inside; the next one waits, hat in hand
  usher(K) {
    const { M, P } = K, F = [['#7b5a3a', 0], ['#4f6f8a', 1]].map(([c, i]) => { const m = K.man(c, 0, 1.5 + i, Math.PI); return m; }), papers = F.map(() => { const g = new THREE.Group(); K.put(boxGeo(0.2, 0.27, 0.006).translate(0, 0.12, 0), mat('#f3ecd8'), 0, 0, 0, g); K.put(cylGeo(0.03, 0.03, 0.01, 10).rotateX(Math.PI / 2), M.clothRed, 0.05, 0.03, 0.006, g); K.worked(g); return g; });
    F.forEach((m, i) => { m.r.hand.add(papers[i]); papers[i].rotation.x = 1.4; }); const mace = new THREE.Group(); K.put(cylGeo(0.022, 0.022, 1.5, 8).translate(0, 0.1, 0), M.wood, 0, 0, 0, mace); K.put(new THREE.SphereGeometry(0.075, 12, 10), M.gold, 0, 0.88, 0, mace); for (let i = 0; i < 6; i++) K.put(boxGeo(0.02, 0.12, 0.07).translate(0, 0, 0.07).rotateY(i * 1.047), M.gold, 0, 0.88, 0, mace); K.worked(mace); const sheet = new THREE.Group(); K.put(boxGeo(0.24, 0.32, 0.006), mat('#f3ecd8'), 0, 0, 0, sheet); K.put(cylGeo(0.035, 0.035, 0.012, 10).rotateX(Math.PI / 2), M.clothRed, 0.05, -0.1, 0, sheet); for (let i = 0; i < 4; i++) K.put(boxGeo(0.16, 0.012, 0.01), M.woodDark, 0, 0.1 - 0.045 * i, 0, sheet); K.worked(sheet); K.props.add(sheet); // (the paper goes into his hand, he reads it, and it goes back)
    return { at: V(0, 1.1, 0.8), focus: V(0, 1.1, 1.35), update({ t, s }) {
      const T = 4.4, c = s % T, stop = bump(c, 0.0, 0.5, 0.15), read = bump(c, 0.45, 2.3, 0.3), wave = bump(c, 2.5, 3.9, 0.25), go = ramp(c, 2.9, 4.2), next = ramp(c, 3.3, 4.4), k = Math.floor(s / T);
      F.forEach((m, i) => { const first = (i + k) % 2 === 0, x = first ? -0.95 * Math.sin(Math.min(1, go * 1.6) * Math.PI / 2) : 0, z = first ? 1.35 - 2.6 * Math.max(0, go * 1.3 - 0.3) : 2.35 - 1.0 * next; m.root.position.set(x, 0, z); m.root.rotation.y = Math.PI + (first ? -0.5 * bump(go, 0.02, 0.6, 0.2) + 0.0 : 0); const w = first ? (go > 0 && go < 1 ? 1 : 0) : next > 0 && next < 1 ? 1 : 0; stride(m, t * 9, w * 0.4, { arms: false }); m.body.rotation.x = first ? 0.1 * read : 0.02; reach(m, 'r', V(0.12, 1.12 + 0.12 * (first ? stop + read : 0), 0.34 + 0.14 * (first ? read : 0))); reach(m, 'l', V(-0.14, 1.08, 0.32)); m.root.visible = !(first && go >= 1); papers[i].visible = !(first && c > 0.75 && c < 2.15); }); sheet.visible = c > 0.75 && c < 2.15;
      K.body(0.12 * read, -0.1 * wave); eyesUp(P, 0.06 * read, -0.35 * wave); K.R('l', V(-0.42, 1.12, 0.16)); K.hold(mace, 'l', V(-0.03, 1, 0.02), V(0, 0, 1));
      const rh = V(0.2, 1.38, 0.5).lerp(V(0.14, 1.16, 0.72), bump(c, 0.5, 1.0, 0.2) + bump(c, 1.95, 2.4, 0.2)).lerp(V(0.16, 1.32, 0.42), bump(c, 0.9, 2.05, 0.2)); sheet.position.copy(rh).add(V(-0.06, 0.12, 0.05)); sheet.rotation.set(-0.2, -1.0, 0.05 * Math.sin(t * 7) * read); K.R('r', rh.lerp(V(-0.34, 1.35, 0.42), wave));
    } };
  },

  // the engine in small: the mallet knocks out the pin, the counterweight drops, the arm throws a turnip; he winds it back
  // the sailor lays a rope down in rings, hand over hand: the line runs from the mooring post through one hand into the other and down to the coil (its end hung in the air beside his hands, the critic 2026-12-28)
  laycoil(K) {
    const { M, P } = K, hemp = mat('#b98a3e'), C = V(-0.14, 0, 0.82), R = 0.3, post = V(0.95, 0.5, 0.95);
    K.put(cylGeo(0.11, 0.13, 0.6, 12), M.iron, post.x, 0.3, post.z); K.put(cylGeo(0.17, 0.17, 0.07, 12), M.iron, post.x, 0.62, post.z); K.put(new THREE.TorusGeometry(0.13, 0.03, 6, 18).rotateX(Math.PI / 2), hemp, post.x, 0.48, post.z);
    K.put(cylGeo(0.27, 0.24, 0.74, 14), M.wood, 1.25, 0.37, -0.75); K.put(new THREE.TorusGeometry(0.27, 0.018, 4, 18).rotateX(Math.PI / 2), M.iron, 1.25, 0.62, -0.75);
    const rings = Array.from({ length: 7 }, (_, i) => K.worked(K.put(new THREE.TorusGeometry(R - 0.008 * i, 0.034, 8, 28).rotateX(Math.PI / 2), hemp, C.x, 0.04 + 0.06 * i, C.z))), a = K.line(0.024, hemp), b = K.line(0.024, hemp), c = K.line(0.024, hemp), d = K.line(0.024, hemp), e = K.line(0.024, hemp);
    return { at: V(0, 0.9, 0.6), update({ s, period }) {
      const n = Math.min(7, 2 + Math.floor(s / period)), A = (s / period) * Math.PI * 2, top = 0.04 + 0.06 * n; rings.forEach((r, i) => { r.visible = i < n; });
      const down = V(C.x + R * Math.sin(A), top, C.z + R * Math.cos(A)), l = V(-0.14 + 0.2 * Math.sin(A), 0.84 + 0.05 * Math.cos(A), 0.54 + 0.1 * Math.cos(A)), r = V(0.27 + 0.12 * Math.sin(A + 2.6), 1.04 + 0.1 * Math.cos(A + 2.6), 0.46), sag = V(0.62, 0.55, 0.75);
      K.body(0.24 + 0.03 * Math.cos(A), 0.06 * Math.sin(A)); eyesUp(P, 0.05); K.R('r', r); K.R('l', l); const mid = down.clone().lerp(l, 0.45).add(V(0.05 * Math.cos(A), -0.07, 0.06)); a.set(down, mid); e.set(mid, l); b.set(l, r); c.set(r, sag); d.set(sag, V(post.x - 0.1, 0.48, post.z));
    } };
  },
  model(K) {
    const { M, P } = K, y0 = 0.62, pale = mat('#d9b070'); K.put(boxGeo(0.7, 0.07, 1.7), M.wood, 0, y0 - 0.035, 1.25); for (const x of [-0.27, 0.27]) for (const z of [0.5, 2.0]) K.put(boxGeo(0.08, y0 - 0.07, 0.08), M.woodDark, x, (y0 - 0.07) / 2, z);
    const Z = 1.3, Y = y0 + 0.72; for (const x of [-0.17, 0.17]) { K.put(boxGeo(0.05, 0.05, 1.2), pale, x, y0 + 0.03, Z); for (const s of [-1, 1]) { const b = K.put(boxGeo(0.05, 0.82, 0.05), pale, x, y0 + 0.37, Z + s * 0.17); b.rotation.x = -s * 0.45; } } K.put(cylGeo(0.025, 0.025, 0.44, 8).rotateZ(Math.PI / 2), M.iron, 0, Y, Z);
    const arm = K.worked(K.grp(0, Y, Z)); K.put(boxGeo(0.055, 0.055, 1.05).translate(0, 0, -0.3), pale, 0, 0, 0, arm); const box = K.worked(K.grp()); K.put(boxGeo(0.24, 0.24, 0.22).translate(0, -0.17, 0), M.stone, 0, 0, 0, box); K.put(boxGeo(0.26, 0.04, 0.24).translate(0, -0.04, 0), M.wood, 0, 0, 0, box);
    const rope = K.line(0.01, M.clothIvory), turnip = K.worked(K.put(new THREE.SphereGeometry(0.085, 12, 9), mat('#e6d3e6'))); K.put(new THREE.ConeGeometry(0.04, 0.12, 6), mat('#6f9a3c'), 0, 0.11, 0, turnip); const pin = K.worked(K.put(boxGeo(0.05, 0.16, 0.05), M.woodDark, 0.0, y0 + 0.08, 0.52));
    const H = hammer(K, (g, l) => { K.put(cylGeo(0.07, 0.07, 0.19, 12).rotateX(Math.PI / 2), M.wood, 0, l, 0, g); }), tipOf = (a, l) => V(0, Y - Math.sin(a) * l, Z - Math.cos(a) * l);
    return { at: V(0, y0 + 0.12, 0.6), update({ u, hit, period }) {
      const h = lift(u, hit, 0.06), q = (u - hit) * period, thr = q > 0 ? Math.min(1, q / 0.42) : 0, back = ramp(u, 0.66, 0.96), a = lerp(0.6, -2.05, thr ** 1.6 * (1 - back)); // the arm's angle under the level, on his side
      arm.rotation.x = -a; const end = tipOf(a, 0.82), cw = tipOf(a, -0.22); box.position.copy(cw); box.rotation.x = 0.25 * Math.sin(q * 9) * Math.exp(-Math.max(0, q) * 2) * (q > 0 ? 1 : 0);
      const s = q > 0.3 && u < 0.9 ? 1 : 0, g = q - 0.3; const gl = Math.min(0.87, Math.max(0, g)); turnip.visible = true; if (s) turnip.position.set(0.5 * gl, 1.95 + 2.2 * gl - 4.9 * gl * gl, Z + 0.1 + 1.05 * gl); /* (it stays in the picture and lands beside the table) */ else turnip.position.copy(end).add(V(0, q > 0 ? 0.05 : -0.08, q > 0 ? -0.05 : 0.12)); if (!s && back > 0 && back < 1) turnip.visible = false; rope.set(end, turnip.visible && !s ? turnip.position : end.clone().add(V(0, -0.2, 0))); pin.position.y = y0 + (q > 0 && back < 0.95 ? 0.045 : 0.09);
      { const j = bump(q, 0.04, 0.95, 0.09); P.root.position.z = -0.34 * j; P.root.position.y = 0.1 * bump(q, 0.04, 0.2, 0.07); K.body(lerp(0.22 * (1 - 0.5 * thr), -0.2, j), 0.0); } /* (he jumps back: the turnip goes past his nose, it went through his face) */ eyesUp(P, 0.25 - 0.45 * thr * (1 - back)); const w = ramp(u, 0.6, 0.68) * (1 - ramp(u, 0.94, 1));
      K.R('r', V(0.2, y0 + 0.3 + 0.26 * h, 0.36 - 0.04 * h).lerp(V(0.22, 1.25, 0.32), 0.5 * thr * (1 - back))); K.hold(H, 'r', V(-0.3 * (1 - h), -0.02 + 1.2 * h, 1), V(0, -1, 1.2 * h)); K.R('l', V(-0.26, y0 + 0.03, 0.46).lerp(V(end.x - 0.05, Math.min(end.y, 1.22), Math.min(end.z, 0.62)), w * (end.z < 0.95 && end.z > 0.3 ? 1 : 0.4)));
    } };
  },

  // three recruits with staves, up and down on his command
  recruits(K) {
    // seen from the side: the blow shown with the mace, the first recruit copies it well, the second, behind the bailiff's back, swings so far back that he hits his own head
    const { M, P } = K, F = [[0.05, 1.92, '#8a6238', Math.PI], [0.05, -1.24, '#5f7f3c', 0]].map(([x, z, c, a]) => K.man(c, x, z, a)), club = () => { const g = new THREE.Group(); K.put(cylGeo(0.05, 0.026, 0.72, 10).translate(0, 0.28, 0), mat('#a87542'), 0, 0, 0, g); return K.worked(g); }, clubs = F.map(club);
    const mace = new THREE.Group(); K.put(cylGeo(0.024, 0.026, 0.7, 8).translate(0, 0.25, 0), M.wood, 0, 0, 0, mace); K.put(new THREE.SphereGeometry(0.115, 16, 12), M.iron, 0, 0.64, 0, mace); K.put(new THREE.ConeGeometry(0.05, 0.13, 8), M.iron, 0, 0.8, 0, mace); for (let i = 0; i < 8; i++) K.put(new THREE.ConeGeometry(0.034, 0.1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.14).rotateY(i * 0.785), M.iron, 0, 0.64, 0, mace); K.worked(mace);
    const q = new THREE.Quaternion(), h = new THREE.Quaternion(), aim = (m, tool, a) => { if (tool.parent !== m.r.hand) m.r.hand.add(tool); m.r.hand.updateWorldMatrix(true, false); m.r.hand.getWorldQuaternion(h); m.root.getWorldQuaternion(q); tool.quaternion.copy(h.invert().multiply(q).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), a))); };
    // the arm and the tool of one blow: k 1 = lifted behind the head, 0 = struck in front
    const blow = (k, d = 1) => ({ hand: V(lerp(0.3, 0.4, k), lerp(lerp(1.15, 1.12, d), 1.98, k), lerp(lerp(0.36, 0.6, d), 0.0, k) + 0.18 * Math.sin(Math.PI * k)), tilt: lerp(lerp(0.15, 1.4, d), -0.75, k) }), down = (u, h) => (u < h - 0.08 ? 0 : 1 - ramp(u, h + 0.12, h + 0.26)); // (d 1: the tool out in front as it lands, 0: upright before the chest)
    const phase = (u, a, up, hit) => (u < a ? 0 : u < a + up ? ramp(u, a, a + up) : u < hit - 0.07 ? 1 : u < hit ? 1 - span(u, hit - 0.07, hit) ** 1.5 : 0);
    return { at: V(0, 1.2, 1.0), focus: V(0, 1.12, 0.26), update({ t, u }) {
      const b = phase(u, 0.02, 0.14, 0.24), B = blow(b, down(u, 0.24)), fl = bump(u, 0.2, 0.36, 0.05), tn = ramp(u, 0.64, 0.74) * (1 - ramp(u, 0.93, 1)), palm = ramp(u, 0.74, 0.8) * (1 - ramp(u, 0.9, 0.96)); P.root.rotation.y = -2.7 * tn; /* (he turns to the one behind him, and covers his eyes) */ P.body.rotation.set(0.1 * (1 - b) * bump(u, 0.18, 0.44, 0.06) - 0.12 * b + 0.1 * palm, 0, 0); F[0].root.position.z = 1.88 + 0.08 * fl; eyesUp(P, -0.04 + 0.2 * palm, 0.3 * Math.sin(t * 9) * palm); reach(P, 'r', B.hand.lerp(V(0.42, 0.98, 0.14), tn)); aim(P, mace, lerp(B.tilt, 2.15, tn)); /* (it hangs down while he looks: it stood before the other's face) */ reach(P, 'l', V(-0.36, 1.0, 0.12).lerp(V(-0.06, 1.68, 0.27), palm));
      const c = phase(u, 0.26, 0.18, 0.54), C = blow(c, 0.55 * down(u, 0.54)); F[0].body.rotation.set(0.2 * (1 - c) * bump(u, 0.48, 0.76, 0.06) - 0.08 * c - 0.18 * fl, 0, 0); reach(F[0], 'r', C.hand); aim(F[0], clubs[0], C.tilt); reach(F[0], 'l', V(-0.3, 1.05, 0.3)); nod(F[0], 0.02);
      // the second: up, too far back, the club on his own crown; he sways, a hand to his head
      const up = ramp(u, 0.36, 0.56), bonk = span(u, 0.56, 0.63), a = u - 0.63, dz = a > 0 ? Math.min(1, a * 12) * (1 - ramp(u, 0.94, 1)) : 0, m = F[1], T = blow(up, 0);
      reach(m, 'r', V(0.3, T.hand.y - 0.02 * bonk, T.hand.z + 0.1 * bonk)); aim(m, clubs[1], lerp(T.tilt, 0, 0)); clubs[1].quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.95 * bonk * (1 - ramp(u, 0.9, 1))));
      m.body.rotation.set(-0.1 * up + 0.14 * dz, 0, 0.16 * dz * Math.sin(t * 11)); nod(m, -0.15 * up * (1 - bonk) + 0.4 * dz); reach(m, 'l', V(-0.3, 1.05, 0.3).lerp(V(-0.2, 1.78, 0.16), dz));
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
    K.put(boxGeo(0.1, 1.74, 0.1), M.woodDark, 0.2, 0.87, Z - 0.12); const lever = K.worked(K.grp(0.0, 1.62, Z - 0.12)); K.put(boxGeo(0.06, 0.07, 1.08).translate(0, 0, 0.08), M.wood, 0, 0, 0, lever); K.put(cylGeo(0.02, 0.02, 0.3, 8).rotateZ(Math.PI / 2), M.iron, 0.1, 0, 0, lever); const bar = K.put(cylGeo(0.024, 0.024, 0.46, 8).rotateZ(Math.PI / 2), M.wood, 0, -0.0, -0.42, lever); void bar; const chain = K.line(0.012, M.iron);
    return { at: V(0, 1.2, 0.8), update({ t, u }) {
      const pull = u < 0.5 ? ease(u / 0.5) : 1 - ease((u - 0.5) / 0.35), blow = u > 0.5 ? bump(u, 0.5, 0.95, 0.12) : 0, open = 0.1 + 0.42 * pull; hinge.rotation.x = open; folds.forEach((f, i) => { f.rotation.x = (open * (i + 0.7)) / 5.4; }); lever.rotation.x = -(0.5 - 1.0 * pull);
      const L = (y, z) => { lever.updateMatrixWorld(true); return K.props.worldToLocal(lever.localToWorld(V(0, y, z))); }, h = L(0.0, -0.42); K.body(-0.02 + 0.2 * pull); if (P.legs2) P.body.position.y = 0.62 - 0.05 * pull; eyesUp(P, 0.05); K.R('r', h.clone().add(V(0.15, 0, 0))); K.R('l', h.clone().add(V(-0.15, 0, 0))); hinge.updateMatrixWorld(true); chain.set(K.props.worldToLocal(hinge.localToWorld(V(0, 0.05, -0.8))), L(0, 0.0).add(V(0, 0, -0.18)));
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
      const p = Math.sin(u * Math.PI * 2), dir = V(-0.62, -0.7, 0.05).normalize(), cut = V(0.0, y0 + 0.02, 0.41); P.root.position.set(0.5, 0, -0.01); P.root.rotation.y += -0.62; K.body(0.34 + 0.05 * p); eyesUp(P, 0.18);
      K.R('r', cut.clone().addScaledVector(dir, -(0.46 + 0.17 * p))); K.hold(S, 'r', dir, V(-0.7, 0.62, 0)); K.R('l', V(0.06, y0 + 0.06, 0.62)); dust((u * 0.7) % 0.5);
    } };
  },
};

/** Builds an act: { at (where the work is, scene frame), focus?, tool: null, update(ctx) }. `base(kind)`: a scene's old props. */
export function buildAct(name, { M, P, props, base, yaw = 0, t0 = 0, goods = null, opts = {} }) {
  const K = kit({ M, P, props }); K.base = base; K.goods = goods;
  const A = (ACTS[name] || ACTS2[name])(K, { t0, ...opts });
  props.rotation.y = yaw; // (in a shop front: the whole act turned side on to the street)
  const turn = (v) => v.clone().applyAxisAngle(UP, yaw);
  return { at: turn(A.at), focus: A.focus && turn(A.focus), juggled: A.juggled, rests: A.rests, update(ctx) { P.root.position.set(0, 0, 0); P.root.rotation.y = yaw; A.update(ctx); if (yaw) P.root.position.applyAxisAngle(UP, yaw); } };
}
