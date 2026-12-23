// The kingdom's animals (owner 2026-12-23: all of them redone like the falcon): soft bodies (sculpt.js), legs that bend from the hip, one model
// for each kind, used by every scene. All look along +z and stand on y = 0. Birds are in fowl.js, the hunting birds in howto/raptor.js.
import * as THREE from 'three';
import { limb } from './camel.js';
import { sculpt, ball, bone, chain, blend, mottle, soft, moved } from './sculpt.js';

export const FUR = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
const mats = new Map();
export const plain = (color, rough = 0.85, basic = false) => { const k = color + rough + basic; if (!mats.has(k)) mats.set(k, basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness: rough })); return mats.get(k); };
export const put = (geo, m, parent, at = null) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; if (at) o.position.set(...at); parent.add(o); return o; };
export const joint = (parent, at) => { const g = new THREE.Group(); g.position.set(...at); parent.add(g); return g; };
export const lighter = (c, k) => blend(c, '#ffffff', k), darker = (c, k) => blend(c, '#000000', k);

const EYE = new THREE.SphereGeometry(1, 24, 16);
/** Two shining eyes on a head: at (x, y, z), of radius r; iris: a coloured ring round the pupil; glow: they shine in the dark; lid: the dark rim. */
export function eyes(head, [x, y, z], r, { iris = null, glow = false, lid = null, turn = 1.0 } = {}) {
  for (const s of [-1, 1]) {
    const e = joint(head, [s * x, y, z]); e.rotation.set(-0.1, s * turn, 0);
    const o = put(EYE, iris ? plain(iris, 0.25, glow) : plain('#120c08', 0.12), e); o.scale.setScalar(r); o.castShadow = false;
    if (iris) { const p = put(EYE, plain('#0b0806', 0.15), e, [0, 0, r * 0.6]); p.scale.set(r * 0.52, r * 0.6, r * 0.5); p.castShadow = false; }
    if (lid) { const p = put(EYE, plain(lid, 0.9), e, [0, r * 0.12, -r * 0.34]); p.scale.setScalar(r * 1.24); p.castShadow = false; }
    const l = put(EYE, plain('#ffffff', 1, true), e, [r * 0.2, r * 0.32, r * (iris ? 1.02 : 0.88)]); l.scale.setScalar(r * 0.17); l.castShadow = false;
  }
}
/** A limb that bends smoothly through its points, from ra to rb thick; color(u): its colour along the way. */
const curve = (pts, ra, rb, color, k) => { const C = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = pts.length * 4, P = Array.from({ length: n + 1 }, (_, i) => C.getPoint(i / n).toArray()); return P.slice(1).map((p, i) => bone(P[i], p, ra + ((rb - ra) * i) / n, ra + ((rb - ra) * (i + 1)) / n, color((i + 0.5) / n), k)); };
/** A small smooth lump on a head: a nose, a nostril on each side (x > 0). */
const bead = (head, [x, y, z], r, color, rot = [0, 0, 0], rough = 0.35) => { for (const s of x ? [-1, 1] : [1]) { const o = put(EYE, plain(color, rough), head, [s * x, y, z]); o.scale.set(...r); o.rotation.set(rot[0], s * rot[1], s * rot[2]); o.castShadow = false; } };

/**
 * A leg from its hip at (x, h, z) down to the ground. r: thickness at the hip, the knee, the shin, the ankle; hind: it bends at the hock;
 * upper, lower, foot: colours; paw: toes instead of a hoof; cloven: the hoof in two; k: how far the hip melts into the trunk.
 */
function legParts({ at: [x, h, z], r: [r0, r1, r2, r3], hind = false, upper, lower = upper, foot = '#2a211a', paw = 0, cloven = false, k = r0 * 0.9 }) {
  const p = (y, dz, dx = 0) => [x + dx, h + y * h, z + dz * h], q = r1 * 0.12, f = hind ? -0.07 : 0, P = hind
    ? [bone(p(0.02, 0.01), p(-0.2, 0.07), r0, r0 * 0.84, upper, k), bone(p(-0.2, 0.07), p(-0.53, -0.095), r0 * 0.82, r1, upper, q), soft(bone(p(-0.535, -0.1), p(-0.9, f), r1 * 0.92, r2, lower, q), r1 * 1.6)]
    : [bone(p(0.0, 0.0), p(-0.44, 0.015), r0, r1, upper, k), soft(bone(p(-0.46, 0.015), p(-0.9, 0), r1 * 0.96, r2, lower, q), r1 * 1.6)];
  if (paw) P.push(ball([x, paw * 0.5, z + f * h + paw * 0.45], [paw * 0.92, paw * 0.68, paw * 1.3], lower, q), ball([x + paw * 0.42, paw * 0.36, z + f * h + paw * 1.35], [paw * 0.42, paw * 0.42, paw * 0.5], lower, paw * 0.2), ball([x - paw * 0.42, paw * 0.36, z + f * h + paw * 1.35], [paw * 0.42, paw * 0.42, paw * 0.5], lower, paw * 0.2));
  else {
    P.push(bone(p(-0.895, f - 0.004), p(-0.945, f + 0.025), r2 * 1.12, r2 * 1.05, lower, q));
    for (const s of cloven ? [-1, 1] : [0]) P.push(soft(bone(p(-0.95, f + 0.03, s * r3 * 0.36), [x + s * r3 * 0.42, r3 * 0.4, z + (f + 0.055) * h], r3 * (cloven ? 0.6 : 0.88), r3 * (cloven ? 0.72 : 1.14), foot, cloven ? r3 * 0.08 : q), r3 * 0.2));
  }
  return P;
}
/** The four legs alone, in the order the scenes know (hind -x, hind +x, front -x, front +x), each a group that turns about its hip. */
const looseLegs = (parent, key, hind, front, cell) => [[-1, hind, 1], [1, hind, 1], [-1, front, 0], [1, front, 0]].map(([s, o, b]) => { const j = joint(parent, [s * o.at[0], o.at[1], o.at[2]]); put(sculpt(`${key}/leg${b}`, moved(legParts({ ...o, hind: !!b }), [-o.at[0], -o.at[1], -o.at[2]]), { cell, floor: -o.at[1] }), FUR, j); return j; });

/**
 * A whole beast in one skin that bends at its joints, with no seam: body (its parts), hind and front (legParts, at: the hip), neck and head
 * ({ at, parts seen from there, w, paint }); a head moves with the neck. Returns the joints: { legs, neck, head }.
 */
function skin(parent, key, { body, hind, front, neck = null, head = null }, { cell, paint }) {
  const J = [{ at: hind.at, w: hind.r[0] * 0.8, pair: true }, { at: front.at, w: front.r[0] * 0.8, pair: true }], parts = [...moved(body, [0, 0, 0]), ...moved(legParts({ ...hind, hind: true }), [0, 0, 0], 1), ...moved(legParts(front), [0, 0, 0], 2)];
  for (const n of [neck, head]) if (n) { J.push({ w: 0.05, ...n }); parts.push(...moved(n.parts, n.at, J.length)); }
  const geo = sculpt(key, parts, { cell, floor: 0, paint, joints: J });
  const legs = [[-1, hind], [1, hind], [-1, front], [1, front]].map(([s, o]) => joint(parent, [s * o.at[0], o.at[1], o.at[2]])), out = { legs }, bones = [parent, ...legs], at = [[0, 0, 0], ...[[-1, hind], [1, hind], [-1, front], [1, front]].map(([s, o]) => [s * o.at[0], o.at[1], o.at[2]])];
  if (neck) { out.neck = joint(parent, neck.at); bones.push(out.neck); at.push(neck.at); }
  if (head) { out.head = neck ? joint(out.neck, head.at.map((x, i) => x - neck.at[i])) : joint(parent, head.at); bones.push(out.head); at.push(head.at); }
  const m = new THREE.SkinnedMesh(geo, FUR); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  parent.add(m); m.bind(new THREE.Skeleton(bones, at.map(([x, y, z]) => new THREE.Matrix4().makeTranslation(-x, -y, -z))), new THREE.Matrix4());
  return out;
}
/** Paler where the body looks down (belly, not the legs), darker along the back. */
const shade = (pale, dark = 0.12) => { const P = new THREE.Color(pale); return (c, x, y, z, ny, own = 1) => { if (ny < -0.05) c.lerp(P, Math.min(1, (-ny - 0.05) * 1.5) * own * own); else if (ny > 0.5) c.multiplyScalar(1 - dark * (ny - 0.5) * 2 * own); }; };

// ---- the sheep: a cloud of curls on dark legs
export function sheep() {
  const g = new THREE.Group(), W = '#ece5d6', W2 = '#f6f1e6', D = '#3a2c24', body = [ball([0, 0.63, -0.03], [0.25, 0.235, 0.39], W), ball([0, 0.76, 0.29], [0.13, 0.15, 0.13], W)];
  const curls = (n, end, [cx, cy, cz], [rx, ry, rz], size) => { for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * end, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), s = size * (1 + 0.22 * Math.sin(i * 5.3)); if (Math.cos(a) * r >= -0.05) body.push(ball([cx + Math.cos(a) * r * rx, cy + y * ry, cz + Math.sin(a) * r * rz], [s, s, s], i % 3 ? W : W2, 0.026)); } };
  curls(110, 1.9, [0, 0.63, -0.03], [0.27, 0.25, 0.41], 0.049); // spread evenly over the fleece, then the neck up to the ears
  curls(44, 2, [0, 0.77, 0.3], [0.14, 0.155, 0.12], 0.036);
  put(sculpt('sheep', body, { cell: 0.0225, paint: (c, x, y, z, ny) => { c.multiplyScalar(0.86 + 0.14 * Math.min(1, Math.max(0, ny + 0.8))); } }), FUR, g);
  const head = joint(g, [0, 0.77, 0.38]);
  put(sculpt('sheep/head', [ball([0, 0.02, 0.03], [0.08, 0.088, 0.1], D), bone([0, 0.002, 0.07], [0, -0.078, 0.185], 0.066, 0.046, D), bone([0, -0.045, 0.07], [0, -0.115, 0.165], 0.044, 0.032, D, 0.008), ball([0, -0.083, 0.205], [0.044, 0.034, 0.03], '#59463c', 0.02), bone([0.06, 0.035, 0.03], [0.12, 0.012, 0.03], 0.03, 0.024, D, 0.02), ball([0.148, -0.004, 0.028], [0.075, 0.024, 0.042], D, 0.02, [0, 0, -0.4]),
    ...[[0, 0.11, 0.0], [0.032, 0.108, 0.015], [0.018, 0.115, 0.045], [0.022, 0.115, -0.03], [0, 0.093, 0.075]].map(([x, y, z], i) => ball([x, y, z], [0.036, 0.034, 0.036], i % 2 ? W2 : W, 0.012))], { cell: 0.0125 }), FUR, head);
  eyes(head, [0.066, 0.022, 0.1], 0.0185, { iris: '#a8752f', lid: '#241a15' });
  bead(head, [0.019, -0.076, 0.231], [0.0075, 0.005, 0.005], '#1d1411', [0, 0.4, 0.5]);
  put(sculpt('sheep/tail', [bone([0, 0.68, -0.42], [0, 0.5, -0.48], 0.05, 0.036, W)], { cell: 0.02 }), FUR, g);
  const L = { upper: D, foot: '#7a6654', cloven: true };
  const legs = looseLegs(g, 'sheep', { ...L, at: [0.105, 0.44, -0.24], r: [0.07, 0.031, 0.021, 0.032] }, { ...L, at: [0.1, 0.44, 0.2], r: [0.05, 0.028, 0.02, 0.031] }, 0.0125);
  return { g, head, legs };
}

// ---- the ox: a barrel on short legs, a small dewlap, horns out and up. As large as the wagons' (its back 1.7 m up)
export function ox({ coat = '#7a5436' } = {}) {
  const g = new THREE.Group(), D = darker(coat, 0.35), L = blend(coat, '#e9c79a', 0.5), K = `ox${coat}`, leg = { upper: coat, lower: D, cloven: true, k: 0.13 };
  const { legs } = skin(g, K, {
    body: [ball([0, 1.2, -0.05], [0.4, 0.43, 0.85], coat, 0.1), ball([0, 1.29, -0.62], [0.35, 0.36, 0.38], coat, 0.14), ball([0.2, 1.08, -0.66], [0.18, 0.36, 0.3], coat, 0.14), ball([0, 1.18, 0.6], [0.34, 0.43, 0.36], coat, 0.12), ball([0.19, 1.05, 0.6], [0.17, 0.36, 0.22], coat, 0.14),
      ball([0, 1.47, 0.42], [0.17, 0.2, 0.42], coat, 0.14), bone([0, 1.34, 0.78], [0, 1.47, 1.18], 0.3, 0.21, coat, 0.12), bone([0, 1.24, 1.08], [0, 0.98, 0.86], 0.05, 0.06, coat, 0.16), bone([0, 0.98, 0.86], [0, 0.86, 0.64], 0.06, 0.05, coat, 0.16)],
    hind: { ...leg, at: [0.21, 0.92, -0.68], r: [0.165, 0.09, 0.06, 0.088] }, front: { ...leg, at: [0.19, 0.92, 0.6], r: [0.14, 0.085, 0.06, 0.088] },
  }, { cell: 0.038, paint: shade(L) });
  const head = joint(g, [0, 1.52, 1.18]);
  put(sculpt(`${K}/head`, [ball([0, 0.03, 0.06], [0.19, 0.17, 0.19], coat, 0.06), bone([0, 0.0, 0.14], [0, -0.17, 0.34], 0.155, 0.115, coat, 0.06), bone([0, -0.1, 0.12], [0, -0.24, 0.31], 0.1, 0.07, coat, 0.02), soft(ball([0, -0.19, 0.385], [0.14, 0.088, 0.08], '#d9bda6', 0.03), 0.06),
    ball([0.29, 0.03, 0.0], [0.13, 0.03, 0.068], coat, 0.03, [0, 0.2, -0.3]), ball([0, 0.17, 0.09], [0.12, 0.06, 0.08], D, 0.05), ball([0.13, 0.13, 0.03], [0.062, 0.058, 0.058], D, 0.03)], { cell: 0.022 }), FUR, head);
  for (const s of [-1, 1]) put(limb([[s * 0.1, 0.13, 0.03], [s * 0.3, 0.17, 0.04], [s * 0.43, 0.27, 0.1], [s * 0.46, 0.42, 0.13]], [0.054, 0.045, 0.03, 0.006], { seg: 18, round: 12 }), plain('#e6dcc4', 0.5), head);
  eyes(head, [0.158, 0.03, 0.17], 0.034, { lid: darker(coat, 0.55) });
  bead(head, [0.058, -0.17, 0.455], [0.022, 0.017, 0.012], '#3a2620', [0.2, 0.45, 0.3]);
  const tail = joint(g, [0, 1.46, -0.96]);
  put(sculpt(`${K}/tail`, [...chain([[0, 0, 0], [0, -0.06, -0.1], [0, -0.35, -0.17], [0, -0.72, -0.14]], [0.055, 0.042, 0.03, 0.024], coat, 0.02), ball([0, -0.84, -0.14], [0.05, 0.15, 0.05], D, 0.03)], { cell: 0.02 }), FUR, tail);
  return { g, head, tail, legs };
}

// ---- the dog: a hound with hanging ears, at its master's heel
export function hound({ coat = '#6b4a2b' } = {}) {
  const g = new THREE.Group(), L = lighter(coat, 0.62), D = darker(coat, 0.42), K = `dog${coat}`, leg = { upper: coat, lower: L, paw: 0.032, k: 0.045 };
  const { legs, head } = skin(g, K, {
    body: [ball([0, 0.415, 0.13], [0.105, 0.13, 0.165], coat, 0.06), ball([0, 0.43, -0.07], [0.088, 0.094, 0.21], coat, 0.06), ball([0, 0.418, -0.19], [0.096, 0.105, 0.115], coat, 0.06), ball([0.052, 0.37, -0.2], [0.056, 0.11, 0.09], coat, 0.05), ball([0.054, 0.37, 0.16], [0.05, 0.11, 0.07], coat, 0.05), bone([0, 0.46, 0.2], [0, 0.565, 0.3], 0.084, 0.064, coat, 0.06)],
    hind: { ...leg, at: [0.056, 0.36, -0.2], r: [0.052, 0.028, 0.02, 0.03] }, front: { ...leg, at: [0.06, 0.36, 0.16], r: [0.043, 0.026, 0.02, 0.03] },
    head: { at: [0, 0.58, 0.31], w: 0.03, parts: [ball([0, 0.022, 0.015], [0.076, 0.074, 0.084], coat, 0.03), soft(bone([0, -0.008, 0.07], [0, -0.02, 0.155], 0.046, 0.032, L, 0.02), 0.045), bone([0, -0.034, 0.07], [0, -0.043, 0.137], 0.033, 0.024, L, 0.016), ball([0.028, 0.055, 0.07], [0.022, 0.013, 0.018], coat, 0.02), soft(ball([0.086, -0.016, -0.005], [0.017, 0.076, 0.043], D, 0.01, [0.15, 0, 0.16]), 0.01)] },
  }, { cell: 0.0128, paint: shade(L, 0.3) });
  bead(head, [0, -0.002, 0.184], [0.017, 0.0135, 0.0115], '#17110d');
  eyes(head, [0.043, 0.034, 0.08], 0.0155, { lid: darker(coat, 0.6) });
  const tail = joint(g, [0, 0.47, -0.27]);
  put(sculpt(`${K}/tail`, curve([[0, 0, 0], [0, 0.03, -0.075], [0, 0.11, -0.13], [0, 0.2, -0.145], [0, 0.265, -0.13]], 0.026, 0.008, (u) => (u < 0.76 ? coat : L), 0.012), { cell: 0.0082 }), FUR, tail);
  return { g, head, tail, legs };
}

// ---- the wolf: a charcoal back, a pale throat and cheeks, a collar of fur, eyes that shine
export function wolf({ coat = '#6d6a66' } = {}) {
  const g = new THREE.Group(), L = '#d3c8b2', D = darker(coat, 0.62), LEG = blend(coat, '#b5a68e', 0.6), K = `wolf${coat}`, P = new THREE.Color(L), S = new THREE.Color(D), leg = { upper: coat, lower: LEG, paw: 0.052, k: 0.08 };
  const coatOf = (c, x, y, z, ny, own = 1) => { const n = 0.12 * mottle(x * 11, y * 11, z * 7); if (ny < n - 0.1) c.lerp(P, Math.min(1, (n - 0.1 - ny) * 1.5) * own * own); else c.lerp(S, Math.min(0.9, Math.max(0, (ny - 0.25 - n) * 1.8)) * own); };
  const tuft = (a, b, r = 0.06, col = coat) => bone(a, b, r, 0.02, col, 0.055);
  const { legs, head } = skin(g, K, {
    body: [ball([0, 0.77, 0.27], [0.155, 0.21, 0.27], coat, 0.1), ball([0, 0.8, -0.08], [0.15, 0.185, 0.38], coat, 0.12), ball([0, 0.79, -0.36], [0.135, 0.165, 0.2], coat, 0.1), ball([0.078, 0.7, -0.37], [0.088, 0.2, 0.15], coat, 0.08), ball([0.08, 0.69, 0.3], [0.08, 0.19, 0.12], coat, 0.08), bone([0, 0.86, 0.38], [0, 1.0, 0.6], 0.175, 0.125, coat, 0.08), ball([0, 0.88, 0.44], [0.17, 0.19, 0.15], coat, 0.08), soft(ball([0, 0.8, 0.52], [0.11, 0.17, 0.1], L, 0.07), 0.12),
      bone([0, 1.03, 0.45], [0, 0.93, -0.05], 0.085, 0.05, coat, 0.13), bone([0.08, 0.99, 0.42], [0.08, 0.89, 0.02], 0.08, 0.05, coat, 0.12), tuft([0.13, 0.89, 0.43], [0.15, 0.82, 0.2], 0.066), tuft([0.12, 0.79, 0.46], [0.15, 0.68, 0.29], 0.06), tuft([0.0, 0.74, 0.52], [0.0, 0.6, 0.45], 0.07, L)], // the collar
    hind: { ...leg, at: [0.085, 0.68, -0.38], r: [0.098, 0.054, 0.034, 0.05] }, front: { ...leg, at: [0.088, 0.68, 0.3], r: [0.084, 0.053, 0.035, 0.05] },
    head: { at: [0, 1.02, 0.64], w: 0.06, parts: [ball([0, 0.02, 0.02], [0.118, 0.105, 0.125], coat, 0.05), bone([0, 0.005, 0.1], [0, -0.02, 0.255], 0.077, 0.054, coat, 0.04), soft(bone([0, -0.045, 0.08], [0, -0.068, 0.235], 0.056, 0.036, L, 0.01), 0.04), soft(tuft([0.075, -0.025, 0.03], [0.125, -0.085, -0.09], 0.055, L), 0.06), soft(tuft([0.06, -0.07, 0.02], [0.1, -0.15, -0.06], 0.055, L), 0.06),
      bone([0.07, 0.085, -0.01], [0.093, 0.2, -0.025], 0.055, 0.01, coat, 0.02), soft(bone([0.068, 0.09, 0.022], [0.088, 0.165, 0.002], 0.032, 0.008, '#8d7f74', 0.006), 0.015)] },
  }, { cell: 0.0195, paint: coatOf });
  bead(head, [0, 0.0, 0.302], [0.027, 0.021, 0.019], '#120e0c');
  eyes(head, [0.068, 0.045, 0.108], 0.0205, { iris: '#ffce3a', glow: true, lid: '#1f1b19' });
  const tail = joint(g, [0, 0.84, -0.53]);
  put(sculpt(`${K}/tail`, [...chain([[0, 0, 0.03], [0, -0.1, -0.13], [0, -0.3, -0.2], [0, -0.43, -0.2]], [0.05, 0.075, 0.082, 0.045], [coat, coat, D], 0.02), bone([0, -0.43, -0.2], [0, -0.53, -0.19], 0.045, 0.014, D, 0.01)], { cell: 0.02 }), FUR, tail);
  return { g, head, tail, legs };
}

// ---- horned and tusked ones
/** A goat: a thin neck, ears held out, ringed horns that sweep back, a beard; brown patches on a pale coat. */
export function goat({ coat = '#ded6c6', patch = '#8a6242' } = {}) {
  const g = new THREE.Group(), K = `goat${coat}${patch}`, P = new THREE.Color(patch), D = '#4a3b30', leg = { upper: coat, lower: D, cloven: true, foot: '#2a211a', k: 0.06 };
  const spots = (c, x, y, z, ny, own = 1) => { c.lerp(P, Math.min(1, Math.max(0, (mottle(x * 5 + 1, y * 4, z * 4 + 2) - 0.12) * 5)) * Math.max(0, 2 * own - 1) * (ny < -0.55 ? 0 : 1)); };
  const { legs, head } = skin(g, K, {
    body: [ball([0, 0.65, -0.02], [0.17, 0.19, 0.36], coat, 0.07), ball([0, 0.68, -0.26], [0.145, 0.16, 0.17], coat, 0.07), ball([0.07, 0.58, -0.27], [0.078, 0.155, 0.12], coat, 0.07), ball([0, 0.66, 0.22], [0.14, 0.18, 0.16], coat, 0.07), ball([0.07, 0.57, 0.23], [0.07, 0.15, 0.09], coat, 0.07), bone([0, 0.74, 0.28], [0, 0.97, 0.45], 0.115, 0.07, coat, 0.07), bone([0, 0.79, -0.39], [0, 0.89, -0.455], 0.04, 0.026, coat, 0.03)],
    hind: { ...leg, at: [0.08, 0.5, -0.27], r: [0.066, 0.034, 0.024, 0.036] }, front: { ...leg, at: [0.075, 0.5, 0.24], r: [0.054, 0.033, 0.024, 0.036] },
    head: { at: [0, 1.0, 0.47], w: 0.035, parts: [ball([0, 0.01, 0.02], [0.075, 0.08, 0.095], coat, 0.03), bone([0, -0.002, 0.07], [0, -0.09, 0.195], 0.06, 0.037, coat, 0.03), bone([0, -0.045, 0.07], [0, -0.122, 0.175], 0.036, 0.029, coat, 0.012), soft(ball([0, -0.093, 0.207], [0.035, 0.028, 0.026], '#a98a7a', 0.015), 0.03), ball([0.125, -0.008, -0.01], [0.085, 0.02, 0.042], patch, 0.02, [0, 0.25, -0.4]), soft(bone([0, -0.12, 0.15], [0, -0.2, 0.14], 0.03, 0.03, blend(coat, patch, 0.3), 0.03), 0.05), bone([0, -0.2, 0.14], [0, -0.3, 0.12], 0.03, 0.01, blend(coat, patch, 0.3), 0.03)] },
  }, { cell: 0.0148, paint: spots });
  for (const s of [-1, 1]) {
    const pts = [[s * 0.03, 0.05, 0.02], [s * 0.045, 0.17, -0.02], [s * 0.07, 0.24, -0.11], [s * 0.095, 0.23, -0.2]], C = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    put(limb(pts, [0.03, 0.024, 0.016, 0.004], { seg: 20, round: 10 }), plain(D, 0.6), head);
    for (let i = 0; i < 5; i++) { const u = 0.1 + i * 0.13, t = put(new THREE.TorusGeometry(0.0285 - 0.02 * u, 0.0038, 6, 14), plain(D, 0.6), head, C.getPoint(u).toArray()); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), C.getTangent(u)); }
  }
  eyes(head, [0.0585, 0.022, 0.082], 0.0165, { iris: '#c08a34', lid: '#4a372a' });
  bead(head, [0.017, -0.083, 0.227], [0.009, 0.006, 0.005], '#2a1d18', [0, 0.4, 0.6]);
  return { g, head, legs };
}

/** A pig: all belly, a flat snout with its two holes, broad ears that fold forward, a curl for a tail. */
export function pig({ coat = '#e8a5a0' } = {}) {
  const g = new THREE.Group(), K = `pig${coat}`, D = blend(coat, '#b4615c', 0.5), leg = { upper: coat, cloven: true, foot: '#7a4a40', k: 0.08 };
  const { legs, head } = skin(g, K, {
    body: [ball([0, 0.42, -0.03], [0.265, 0.245, 0.4], coat, 0.1), ball([0, 0.44, -0.26], [0.24, 0.235, 0.22], coat, 0.1), ball([0.12, 0.34, -0.25], [0.11, 0.16, 0.14], coat, 0.08), ball([0, 0.46, 0.22], [0.225, 0.225, 0.2], coat, 0.1), ball([0.12, 0.34, 0.23], [0.1, 0.15, 0.11], coat, 0.08), ball([0, 0.49, 0.35], [0.19, 0.2, 0.14], coat, 0.1)],
    hind: { ...leg, at: [0.135, 0.3, -0.25], r: [0.092, 0.06, 0.046, 0.058] }, front: { ...leg, at: [0.13, 0.3, 0.25], r: [0.08, 0.058, 0.046, 0.058] },
    head: { at: [0, 0.5, 0.38], w: 0.1, parts: [ball([0, 0.02, 0.03], [0.165, 0.165, 0.16], coat, 0.1), ball([0.075, -0.06, 0.08], [0.09, 0.08, 0.1], coat, 0.05), bone([0, -0.02, 0.12], [0, -0.028, 0.225], 0.092, 0.07, coat, 0.04), bone([0, -0.028, 0.225], [0, -0.028, 0.25], 0.07, 0.068, coat, 0.01), bone([0, -0.028, 0.2], [0, -0.028, 0.238], 0.07, 0.066, coat, 0.01), ball([0, -0.1, 0.16], [0.06, 0.035, 0.06], coat, 0.05),
      ] },
  }, { cell: 0.0195, paint: (c, x, y, z, ny) => { if (ny < 0) c.multiplyScalar(1 + 0.1 * ny); } });
  put(sculpt(`${K}/ears`, [bone([0.09, 0.13, 0.03], [0.135, 0.205, 0.04], 0.045, 0.05, coat, 0.04), bone([0.135, 0.205, 0.04], [0.165, 0.165, 0.14], 0.046, 0.012, blend(coat, D, 0.35), 0.035)].map((p) => soft(p, 0.05)), { cell: 0.0105 }), FUR, head);
  put(sculpt(`${K}/snout`, [ball([0, 0, 0], [0.084, 0.071, 0.026], D, 0.01)], { cell: 0.009 }), FUR, head, [0, -0.026, 0.312]).rotation.x = -0.15;
  bead(head, [0.03, -0.022, 0.334], [0.0165, 0.023, 0.01], '#5a2a28', [-0.15, 0, 0.15], 0.7);
  eyes(head, [0.092, 0.055, 0.15], 0.019, { lid: darker(coat, 0.35) });
  put(limb([[0, 0.52, -0.46], [0.03, 0.56, -0.5], [0.0, 0.6, -0.52], [-0.035, 0.56, -0.53], [0.0, 0.52, -0.55], [0.03, 0.56, -0.57]], [0.018, 0.016, 0.015, 0.013, 0.011, 0.006], { seg: 26, round: 7 }), plain(coat), g);
  return { g, head, legs };
}

/** A wild boar: high in the shoulders, a wedge of a head, tusks, a dark crest of bristles along the back. */
export function boar({ coat = '#5d4736' } = {}) {
  const g = new THREE.Group(), K = `boar${coat}`, D = darker(coat, 0.62), L = lighter(coat, 0.3), LC = new THREE.Color('#9a7250'), leg = { upper: coat, lower: D, cloven: true, foot: '#191310', k: 0.09 };
  const bristly = (c, x, y, z, ny, own = 1) => { c.multiplyScalar(0.86 + 0.42 * Math.max(0, mottle(x * 42, y * 30, z * 9))); if (ny < -0.2) c.multiplyScalar(1 - 0.3 * own * Math.min(1, -ny - 0.2)); };
  const { legs, head } = skin(g, K, {
    body: [ball([0, 0.55, -0.06], [0.24, 0.27, 0.46], coat, 0.12), ball([0, 0.65, 0.18], [0.235, 0.31, 0.29], coat, 0.12), ball([0, 0.54, -0.31], [0.2, 0.24, 0.23], coat, 0.12), ball([0.1, 0.45, -0.33], [0.1, 0.19, 0.15], coat, 0.1), ball([0.115, 0.47, 0.27], [0.1, 0.21, 0.13], coat, 0.1), bone([0, 0.66, 0.36], [0, 0.61, 0.54], 0.22, 0.17, coat, 0.1)],
    hind: { ...leg, at: [0.11, 0.42, -0.34], r: [0.092, 0.05, 0.034, 0.048] }, front: { ...leg, at: [0.115, 0.42, 0.28], r: [0.08, 0.05, 0.036, 0.048] },
    head: { at: [0, 0.62, 0.54], w: 0.1, paint: (c, x, y, z) => { if (z > 0.02 && z < 0.2 && y < 0.03) c.lerp(LC, 0.3 * Math.min(1, (0.03 - y) * 14) * Math.min(1, (0.2 - z) * 14)); }, parts: [ball([0, 0.0, 0.03], [0.155, 0.165, 0.15], coat, 0.08), bone([0, -0.02, 0.1], [0, -0.085, 0.31], 0.13, 0.076, coat, 0.06), bone([0, -0.1, 0.08], [0, -0.145, 0.27], 0.095, 0.05, coat, 0.014), soft(ball([0, -0.088, 0.372], [0.07, 0.062, 0.022], '#8a5f54', 0.012), 0.02),
      bone([0.09, 0.11, 0.0], [0.135, 0.255, -0.03], 0.058, 0.012, coat, 0.03), soft(bone([0.097, 0.13, 0.03], [0.132, 0.225, 0.0], 0.032, 0.01, D, 0.008), 0.02)] },
  }, { cell: 0.0205, paint: bristly });
  const ridge = []; // the crest: fine bristles that lean back, highest at the shoulder, sunk in the back
  for (let i = 0; i < 40; i++) { const u = i / 39, z = 0.52 - 0.92 * u, y = (z > 0.16 ? 0.955 - (z - 0.16) * 0.52 : 0.955 - (0.16 - z) * 0.33), l = 0.075 * Math.sin(Math.PI * (0.06 + 0.9 * u)) ** 0.6 * (1 + 0.18 * Math.sin(i * 2.4)); ridge.push(bone([0, y - 0.06, z + 0.03], [0.006 * Math.sin(i * 3.1), y + l * 0.75, z - l * 0.75], 0.03, 0.009, i % 4 ? D : blend(D, coat, 0.5), 0.012)); }
  put(sculpt(`${K}/ridge`, ridge, { cell: 0.0135, sym: false }), FUR, g);
  bead(head, [0.025, -0.084, 0.392], [0.0135, 0.018, 0.007], '#1c100c', [0, 0, 0.2], 0.7);
  for (const s of [-1, 1]) put(limb([[s * 0.048, -0.135, 0.25], [s * 0.085, -0.13, 0.275], [s * 0.112, -0.085, 0.285], [s * 0.108, -0.03, 0.27]], [0.018, 0.017, 0.012, 0.003], { seg: 14, round: 9 }), plain('#efe6cf', 0.4), head);
  eyes(head, [0.122, 0.05, 0.15], 0.0215, { iris: '#7a4a1c', lid: '#241a14' });
  const tail = joint(g, [0, 0.62, -0.52]); put(sculpt(`${K}/tail`, [...chain([[0, 0, 0.02], [0, -0.05, -0.06], [0, -0.22, -0.09]], [0.026, 0.02, 0.013], coat, 0.01), ball([0, -0.26, -0.09], [0.026, 0.055, 0.026], D)], { cell: 0.012 }), FUR, tail);
  return { g, head, tail, legs };
}

/** A red stag: a deep chest, long thin legs, a shaggy neck, a pale rump, branching antlers. The neck bends at the withers, the head at the poll. */
export function stag({ coat = '#8f5b34' } = {}) {
  const g = new THREE.Group(), K = `stag${coat}`, MANE = darker(coat, 0.42), PALE = '#e6d2aa', H = '#8b7658', RUMP = new THREE.Color('#efe2c6'), leg = { upper: coat, lower: darker(coat, 0.2), cloven: true, foot: '#1f1813', k: 0.1 };
  const belly = shade(PALE, 0.2), shaggy = (c, x, y, z) => { c.multiplyScalar(0.9 + 0.3 * Math.max(0, mottle(x * 38, y * 14, z * 38))); };
  const lock = (a, b, r) => soft(bone(a, b, r, 0.03, MANE, 0.1), 0.1);
  const { legs, neck, head: poll } = skin(g, K, {
    body: [ball([0, 1.02, 0], [0.19, 0.25, 0.52], coat, 0.12), ball([0, 1.03, 0.36], [0.205, 0.31, 0.28], coat, 0.12), ball([0, 1.05, -0.38], [0.195, 0.235, 0.28], coat, 0.12), ball([0.1, 0.93, -0.42], [0.095, 0.25, 0.19], coat, 0.1), ball([0.1, 0.93, 0.38], [0.09, 0.24, 0.14], coat, 0.1), ball([0, 1.13, 0.5], [0.15, 0.2, 0.17], coat, 0.1)],
    hind: { ...leg, at: [0.105, 0.95, -0.42], r: [0.095, 0.046, 0.028, 0.042] }, front: { ...leg, at: [0.1, 0.95, 0.4], r: [0.08, 0.044, 0.028, 0.042] },
    neck: { at: [0, 1.15, 0.52], w: 0.14, paint: shaggy, parts: [soft(bone([0, -0.05, -0.05], [0, 0.62, 0.34], 0.155, 0.082, blend(coat, MANE, 0.7), 0.1), 0.26), lock([0, 0.12, 0.14], [0, -0.16, 0.2], 0.1), lock([0.05, 0.22, 0.17], [0.075, 0.0, 0.2], 0.075), lock([0.03, 0.36, 0.25], [0.045, 0.14, 0.28], 0.065), lock([0.09, 0.1, 0.03], [0.14, -0.13, 0.06], 0.075)] },
  }, { cell: 0.0235, paint: (c, x, y, z, ny, own = 1) => { belly(c, x, y, z, ny, own); if (z < -0.5) c.lerp(RUMP, Math.min(1, Math.max(0, (1.1 - Math.hypot(x / 0.15, (y - 1.06) / 0.2)) * 3)) * Math.min(1, (-0.5 - z) * 9)); } });
  put(sculpt(`${K}/tail`, [bone([0, 1.18, -0.62], [0, 1.02, -0.71], 0.042, 0.02, coat, 0.03)], { cell: 0.016 }), FUR, g);
  const head = joint(neck, [0, 0.6, 0.35]), S = joint(head, [0, 0, 0]); S.scale.setScalar(1.3);
  put(sculpt(`${K}/head`, [ball([0, 0.02, 0.03], [0.085, 0.095, 0.12], coat, 0.04), bone([0, 0.004, 0.1], [0, -0.075, 0.26], 0.075, 0.053, coat, 0.04), soft(bone([0, -0.045, 0.1], [0, -0.108, 0.25], 0.045, 0.036, PALE, 0.02), 0.04), soft(ball([0, -0.062, 0.297], [0.04, 0.03, 0.022], '#1f1613', 0.012), 0.015), ball([0.145, 0.085, -0.045], [0.1, 0.022, 0.05], coat, 0.03, [0.3, 0.3, 0.35]), soft(ball([0.15, 0.09, -0.03], [0.07, 0.013, 0.03], PALE, 0.008, [0.3, 0.3, 0.35]), 0.02)], { cell: 0.0155 }), FUR, S);
  eyes(S, [0.072, 0.042, 0.11], 0.0225, { lid: darker(coat, 0.6) });
  const horn = plain(H, 0.7), tip = plain('#d8c9a6', 0.6);
  for (const s of [-1, 1]) {
    const at = (p) => [s * p[0], p[1], p[2]];
    const A = joint(S, [0, 0.03, 0]); A.scale.setScalar(0.74); // the antlers
    put(limb([[0.045, 0.07, 0], [0.14, 0.25, -0.07], [0.27, 0.46, -0.13], [0.3, 0.66, -0.1], [0.27, 0.84, -0.03]].map(at), [0.036, 0.031, 0.027, 0.021, 0.006], { seg: 28, round: 10 }), horn, A);
    for (const T of [[[0.27, 0.46, -0.13], [0.33, 0.49, -0.05], [0.34, 0.6, 0.02]], [[0.055, 0.11, -0.01], [0.085, 0.14, 0.13], [0.1, 0.29, 0.24]], [[0.14, 0.25, -0.07], [0.19, 0.27, 0.02], [0.215, 0.38, 0.09]], [[0.3, 0.64, -0.105], [0.37, 0.74, -0.14], [0.4, 0.89, -0.16]], [[0.297, 0.7, -0.09], [0.25, 0.79, -0.17], [0.19, 0.9, -0.21]]]) {
      put(limb(T.map(at), [0.024, 0.018, 0.005], { seg: 14, round: 9 }), horn, A);
      const b = put(EYE, tip, A, at(T[2])); b.scale.setScalar(0.0062);
    }
  }
  return { g, neck, head, legs };
}

// ---- the horse and its cousins (horse.js gives the horse its joints and its coat)
/** A horse on `body`: { legs, neck, head } and its tail. coat, hair: '#rrggbb'. */
export function horseOn(body, coat, hair, { blaze = false, socks = false } = {}) {
  const K = `horse${coat}${hair}${blaze}${socks}`, pale = new THREE.Color(coat).getHSL({}).l > 0.6, M = pale ? '#6b625c' : '#2b211d', W = '#f2efe8', POINT = pale ? darker(coat, 0.25) : blend(coat, '#1b1310', 0.78);
  const low = (c, x, y, z, ny, own = 1) => { if (ny > 0.6) c.multiplyScalar(1 - 0.12 * (ny - 0.6)); if (ny < -0.3) c.multiplyScalar(1 - 0.14 * own); }, leg = { upper: coat, foot: '#1f1a16', k: 0.13 };
  const { legs, neck } = skin(body, K, {
    body: [ball([0, 1.31, -0.02], [0.262, 0.295, 0.74], coat, 0.12), ball([0, 1.31, 0.5], [0.24, 0.32, 0.3], coat, 0.12), ball([0, 1.36, -0.53], [0.262, 0.28, 0.34], coat, 0.12), ball([0.12, 1.22, -0.58], [0.145, 0.3, 0.25], coat, 0.1), ball([0.125, 1.19, 0.54], [0.12, 0.28, 0.18], coat, 0.1), ball([0, 1.48, 0.34], [0.11, 0.13, 0.32], coat, 0.12)],
    hind: { ...leg, at: [0.13, 1.2, -0.6], r: [0.125, 0.07, 0.043, 0.066], lower: socks ? W : POINT }, front: { ...leg, at: [0.13, 1.2, 0.55], r: [0.108, 0.066, 0.043, 0.066], lower: POINT },
    neck: { at: [0, 1.48, 0.68], w: 0.16, parts: [bone([0, -0.1, -0.08], [0, 0.18, 0.13], 0.225, 0.165, coat, 0.14), bone([0, 0.18, 0.13], [0, 0.49, 0.37], 0.165, 0.112, coat, 0.04)] },
  }, { cell: 0.032, paint: low });
  const mane = []; // a sheet of six locks that falls on one side of the crest (+x)
  for (let i = 0; i < 8; i++) {
    const u = i / 7, r = 0.225 - 0.095 * u, y = 0.09 + 0.43 * u, z = -0.15 + 0.41 * u, l = 0.27 - 0.05 * u + 0.035 * Math.sin(i * 2.6), col = i % 2 ? hair : darker(hair, 0.14);
    mane.push(bone([-0.02, y + 0.012, z - 0.012], [r * 0.82, y - l * 0.36, z + 0.05], 0.05, 0.042, col, 0.03), bone([r * 0.82, y - l * 0.36, z + 0.05], [r * (1.02 + 0.12 * (1 - u)), y - l * (0.82 + 0.18 * u), z + 0.075], 0.044, 0.018, col, 0.02));
  }
  put(sculpt(`${K}/m`, mane, { cell: 0.018, sym: false }), FUR, neck);
  const head = joint(neck, [0, 0.5, 0.38]), WH = new THREE.Color(W);
  put(sculpt(`${K}/h`, [ball([0, 0.02, 0.01], [0.1, 0.118, 0.135], coat, 0.05), ball([0.048, -0.075, 0.05], [0.05, 0.1, 0.095], coat, 0.05), bone([0, 0.0, 0.09], [0, -0.24, 0.3], 0.093, 0.06, coat, 0.05), soft(ball([0, -0.285, 0.33], [0.07, 0.064, 0.075], M, 0.04), 0.1), soft(bone([0, -0.29, 0.25], [0, -0.335, 0.31], 0.035, 0.034, M, 0.008), 0.05), ball([0.055, 0.165, -0.02], [0.034, 0.085, 0.024], coat, 0.025, [-0.1, -0.35, -0.12]), soft(ball([0.058, 0.17, 0.002], [0.019, 0.062, 0.012], darker(coat, 0.5), 0.005, [-0.1, -0.35, -0.12]), 0.012)], { cell: 0.0155,
    paint: blaze ? (c, x, y, z, ny) => { if (z > 0.08) c.lerp(WH, Math.min(1, Math.max(0, (0.036 + 0.1 * Math.min(0, y + 0.1) - Math.abs(x)) * 38)) * Math.min(1, Math.max(0, (ny + 0.15) * 4)) * Math.min(1, Math.max(0, (y + 0.3) * 25))); } : null }), FUR, head);
  put(sculpt(`${K}/fl`, [bone([0, 0.14, 0.02], [0.005, 0.07, 0.13], 0.036, 0.026, hair, 0.02), bone([0.005, 0.07, 0.13], [0.012, -0.03, 0.18], 0.026, 0.008, hair, 0.01), bone([0.02, 0.13, 0.03], [0.045, 0.02, 0.145], 0.028, 0.008, darker(hair, 0.14), 0.015)], { cell: 0.0135, sym: false }), FUR, head);
  bead(head, [0.043, -0.265, 0.386], [0.013, 0.02, 0.009], '#0d0908', [-0.4, 0.75, 0.3]);
  eyes(head, [0.086, 0.032, 0.08], 0.029, { lid: darker(coat, 0.55) });
  const tail = joint(body, [0, 1.52, -0.82]);
  put(sculpt(`${K}/t`, [...chain([[0, 0, 0.03], [0, -0.02, -0.09], [0, -0.3, -0.2], [0, -0.72, -0.17], [0, -1.0, -0.22]], [0.05, 0.07, 0.1, 0.085, 0.014], hair, 0.03), bone([0.035, -0.3, -0.17], [0.055, -0.88, -0.15], 0.06, 0.012, darker(hair, 0.18), 0.02)], { cell: 0.027 }), FUR, tail);
  return { legs, neck, head, tail };
}

/** A donkey: long open ears, a pale nose and belly, a short upright mane, a dark cross on its shoulders. Its back is 1 m up. */
export function donkey({ coat = '#857b6e' } = {}) {
  const g = new THREE.Group(), K = `donkey${coat}`, L = '#dcd0bb', D = '#453d35', C = new THREE.Color(D), LC = new THREE.Color(L), belly = shade(L, 0.05), leg = { upper: coat, lower: blend(coat, L, 0.35), foot: '#2a231e', k: 0.08 };
  const cross = (c, x, y, z, ny, own = 1) => { belly(c, x, y, z, ny, own); if (z < 0.4 && ny > 0) c.lerp(C, 0.85 * Math.min(1, Math.max(0, (0.034 - Math.abs(x)) * 60))); if (y > 0.7) c.lerp(C, 0.8 * Math.min(1, Math.max(0, (0.016 + 0.07 * (y - 0.72) - Math.abs(z - 0.27)) * 60)) * Math.min(1, (y - 0.7) * 6)); };
  const { legs, head } = skin(g, K, {
    body: [ball([0, 0.82, -0.02], [0.205, 0.2, 0.46], coat, 0.09), ball([0, 0.825, -0.33], [0.185, 0.19, 0.21], coat, 0.09), ball([0.09, 0.73, -0.35], [0.1, 0.19, 0.15], coat, 0.08), ball([0, 0.82, 0.3], [0.17, 0.205, 0.19], coat, 0.09), ball([0.09, 0.72, 0.32], [0.085, 0.18, 0.11], coat, 0.08), bone([0, 0.88, 0.38], [0, 1.13, 0.6], 0.145, 0.088, coat, 0.08)],
    hind: { ...leg, at: [0.095, 0.7, -0.35], r: [0.084, 0.045, 0.03, 0.044] }, front: { ...leg, at: [0.09, 0.7, 0.32], r: [0.07, 0.043, 0.03, 0.044] },
    head: { at: [0, 1.16, 0.62], w: 0.05, paint: (c, x, y, z) => { c.lerp(LC, 0.6 * Math.max(0, 1 - Math.hypot(Math.abs(x) - 0.078, y - 0.035, z - 0.1) / 0.055)); }, parts: [ball([0, 0.02, 0.02], [0.088, 0.1, 0.115], coat, 0.04), ball([0.035, -0.055, 0.055], [0.045, 0.07, 0.07], coat, 0.04), bone([0, 0.0, 0.09], [0, -0.165, 0.235], 0.084, 0.063, coat, 0.04), soft(ball([0, -0.205, 0.27], [0.066, 0.058, 0.064], L, 0.04), 0.09), soft(bone([0, -0.205, 0.2], [0, -0.24, 0.245], 0.036, 0.034, L, 0.03), 0.05),
      ball([0.1, 0.235, -0.04], [0.045, 0.155, 0.024], coat, 0.03, [-0.12, -0.3, -0.24]), soft(ball([0.103, 0.245, -0.018], [0.027, 0.118, 0.012], L, 0.005, [-0.12, -0.3, -0.24]), 0.018)] },
  }, { cell: 0.0195, paint: cross });
  put(sculpt(`${K}/mane`, Array.from({ length: 20 }, (_, i) => { const u = i / 19, y = 0.99 + 0.265 * u, z = 0.22 + 0.32 * u; return bone([0, y - 0.03, z + 0.02], [0, y + 0.05 + 0.008 * Math.sin(i * 2.3), z - 0.035], 0.026, 0.015, D, 0.02); }), { cell: 0.0135 }), FUR, g);
  bead(head, [0.03, -0.19, 0.327], [0.011, 0.015, 0.007], '#2a211d', [-0.2, 0.5, 0.3]);
  eyes(head, [0.075, 0.035, 0.095], 0.0215, { lid: darker(coat, 0.45) });
  const tail = joint(g, [0, 0.93, -0.52]);
  put(sculpt(`${K}/tail`, [...chain([[0, 0, 0.02], [0, -0.04, -0.06], [0, -0.2, -0.1], [0, -0.4, -0.09]], [0.032, 0.026, 0.021, 0.016], coat, 0.01), ball([0, -0.47, -0.09], [0.034, 0.1, 0.034], D, 0.02)], { cell: 0.0135 }), FUR, tail);
  return { g, head, tail, legs };
}

// ---- the small ones
/** A mouse with its four pink feet, thin fingers in front: 0.3 m without the tail, for the close pictures. */
export function mouse({ coat = '#8f7862' } = {}) {
  const g = new THREE.Group(), K = `mouse${coat}`, L = '#d9cbb6', P = '#dd9f95';
  put(sculpt(K, [ball([0, 0.105, -0.03], [0.092, 0.088, 0.115], coat, 0.04), ball([0.052, 0.075, -0.07], [0.048, 0.06, 0.068], coat, 0.03), ball([0, 0.115, 0.07], [0.07, 0.075, 0.075], coat, 0.04),
    bone([0.045, 0.07, 0.09], [0.043, 0.024, 0.115], 0.02, 0.013, coat, 0.02), ball([0.043, 0.012, 0.13], [0.014, 0.01, 0.024], P, 0.008), ball([0.056, 0.013, 0.148], [0.005, 0.006, 0.014], P, 0.004), ball([0.04, 0.012, 0.153], [0.005, 0.006, 0.014], P, 0.004), ball([0.028, 0.013, 0.147], [0.005, 0.006, 0.014], P, 0.004), // the hands
    ball([0.075, 0.013, -0.035], [0.017, 0.012, 0.048], P, 0.01), ball([0.09, 0.012, 0.016], [0.006, 0.007, 0.018], P, 0.004), ball([0.075, 0.012, 0.022], [0.006, 0.007, 0.018], P, 0.004), ball([0.06, 0.012, 0.016], [0.006, 0.007, 0.018], P, 0.004)], { cell: 0.0072, paint: (() => { const c0 = new THREE.Color(L); return (c, x, y, z, ny) => { if (ny < -0.25 && y > 0.03) c.lerp(c0, Math.min(1, -ny * 1.2)); }; })() }), FUR, g); // (the long hind feet)
  const head = joint(g, [0, 0.15, 0.13]);
  put(sculpt(`${K}/head`, [ball([0, 0, 0], [0.062, 0.06, 0.07], coat, 0.02), bone([0, -0.01, 0.04], [0, -0.017, 0.092], 0.043, 0.02, coat, 0.03), ball([0, -0.012, 0.113], [0.0115, 0.0095, 0.0085], P, 0.004), ball([0.062, 0.062, -0.018], [0.05, 0.052, 0.0125], coat, 0.012, [0.1, 0.35, 0]), ball([0.0645, 0.061, -0.0085], [0.037, 0.04, 0.009], P, 0.005, [0.1, 0.35, 0])], { cell: 0.005 }), FUR, head);
  eyes(head, [0.0425, 0.018, 0.048], 0.0125);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put(limb([[s * 0.012, -0.02, 0.098], [s * 0.045, -0.018 + 0.012 * (i - 1), 0.1], [s * 0.085, -0.026 + 0.03 * (i - 1), 0.088]], [0.0011, 0.0009, 0.0004], { seg: 6, round: 4 }), plain('#efe6da'), head).castShadow = false; // whiskers
  put(limb([[0, 0.065, -0.13], [0.03, 0.03, -0.21], [0.05, 0.014, -0.29], [0.0, 0.012, -0.36], [-0.03, 0.012, -0.42]], [0.013, 0.011, 0.008, 0.006, 0.002], { seg: 30, round: 8 }), plain(P), g);
  return { g, head };
}

/** A rat: longer and lower than a mouse, a pointed nose, a bare tail. */
export function rat({ coat = '#574c43' } = {}) {
  const g = new THREE.Group(), K = `rat${coat}`, P = '#c98d84';
  put(sculpt(K, [ball([0, 0.065, -0.03], [0.055, 0.056, 0.1], coat, 0.03), ball([0.032, 0.045, -0.07], [0.03, 0.04, 0.045], coat, 0.02), ball([0, 0.066, 0.07], [0.04, 0.042, 0.055], coat, 0.03), bone([0, 0.07, 0.09], [0, 0.059, 0.155], 0.037, 0.019, coat, 0.02), ball([0.018, 0.058, 0.125], [0.016, 0.015, 0.02], coat, 0.012), ball([0, 0.063, 0.176], [0.009, 0.007, 0.007], P, 0.004), ball([0.034, 0.107, 0.082], [0.023, 0.024, 0.0095], blend(P, coat, 0.25), 0.003, [0, 0.4, 0]), ...[-0.4, 0, 0.4].flatMap((a) => [bone([0.034, 0.007, 0.106], [0.034 + 0.02 * Math.sin(a), 0.005, 0.106 + 0.024 * Math.cos(a)], 0.0045, 0.0032, P, 0.004), bone([0.045, 0.007, -0.022], [0.045 + 0.024 * Math.sin(a), 0.005, -0.022 + 0.026 * Math.cos(a)], 0.0048, 0.0034, P, 0.004)]),
    bone([0.03, 0.04, 0.07], [0.034, 0.01, 0.09], 0.014, 0.009, coat, 0.01), ball([0.034, 0.008, 0.1], [0.009, 0.007, 0.017], P, 0.005), ball([0.045, 0.008, -0.045], [0.01, 0.007, 0.03], P, 0.006)], { cell: 0.0062 }), FUR, g);
  eyes(g, [0.0275, 0.08, 0.118], 0.0072);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put(limb([[s * 0.012, 0.058, 0.162], [s * 0.035, 0.058 + 0.008 * (i - 1), 0.165], [s * 0.062, 0.052 + 0.02 * (i - 1), 0.155]], [0.0008, 0.0007, 0.0003], { seg: 6, round: 4 }), plain('#d9d0c4'), g).castShadow = false;
  put(limb([[0, 0.05, -0.12], [0.02, 0.02, -0.2], [-0.02, 0.012, -0.29], [0.015, 0.012, -0.36]], [0.011, 0.009, 0.006, 0.002], { seg: 20, round: 7 }), plain(P), g);
  return { g };
}

/** A cat, sitting with its tail round its feet, or lying curled (`lie`: it looks along +x). Stripes a little darker than its coat. */
export function cat({ coat = '#d08a3c', lie = false } = {}) {
  const g = new THREE.Group(), body = joint(g, [0, 0, 0]), K = `cat${coat}${lie}`, dark = new THREE.Color(coat).getHSL({}).l < 0.2, L = dark ? coat : lighter(coat, 0.6), D = new THREE.Color(darker(coat, 0.45));
  const tabby = (c, x, y, z, ny) => { if (!dark && ny > -0.4 && !(z > 0.05 && Math.abs(x) < 0.03)) c.lerp(D, 0.75 * (lie ? Math.min(1, Math.max(0, (y - 0.07) * 25)) : 1) * Math.min(1, Math.max(0, (Math.sin((lie ? z : y - z * 0.5) * 95 + 1.4 * Math.sin(x * 40)) - 0.45) * 2.5))); };
  if (lie) {
    body.rotation.y = Math.PI / 2;
    put(sculpt(K, [ball([0, 0.072, -0.03], [0.09, 0.072, 0.17], coat, 0.05), ball([0, 0.085, -0.11], [0.088, 0.085, 0.09], coat, 0.04), ball([0.078, 0.06, -0.1], [0.045, 0.062, 0.078], coat, 0.018), ball([0.098, 0.017, -0.015], [0.021, 0.016, 0.042], L, 0.01), ball([0, 0.092, 0.09], [0.074, 0.088, 0.075], coat, 0.04), bone([0, 0.1, 0.11], [0, 0.135, 0.15], 0.062, 0.055, coat, 0.04), bone([0.045, 0.035, 0.1], [0.035, 0.022, 0.2], 0.03, 0.022, coat, 0.02), ball([0.034, 0.02, 0.215], [0.024, 0.019, 0.026], L, 0.01)], { cell: 0.0145, paint: tabby }), FUR, body);
  } else {
    put(sculpt(K, [ball([0, 0.17, 0.0], [0.072, 0.12, 0.072], coat, 0.05), ball([0, 0.1, -0.05], [0.09, 0.095, 0.095], coat, 0.05), ball([0.062, 0.07, -0.02], [0.045, 0.068, 0.082], coat, 0.03), ball([0, 0.19, 0.045], [0.044, 0.075, 0.04], L, 0.04), bone([0.034, 0.17, 0.045], [0.033, 0.025, 0.075], 0.031, 0.021, coat, 0.02), ball([0.03, 0.018, 0.092], [0.021, 0.018, 0.029], L, 0.008), ball([0.086, 0.015, 0.045], [0.02, 0.015, 0.034], L, 0.006)], { cell: 0.0125, paint: tabby }), FUR, body);
  }
  const head = joint(body, lie ? [0, 0.165, 0.175] : [0, 0.325, 0.035]);
  put(sculpt(`${K}/head`, [ball([0, 0, 0], [0.078, 0.069, 0.069], coat, 0.02), ball([0.03, -0.022, 0.03], [0.042, 0.034, 0.038], coat, 0.02), ball([0.016, -0.027, 0.064], [0.023, 0.018, 0.018], L, 0.012), ball([0, -0.044, 0.052], [0.02, 0.013, 0.02], L, 0.012), ball([0, -0.012, 0.079], [0.0095, 0.007, 0.006], '#c9787a', 0.004), bone([0.046, 0.045, -0.006], [0.061, 0.112, -0.012], 0.03, 0.004, coat, 0.012), bone([0.047, 0.05, 0.012], [0.059, 0.092, 0.0], 0.016, 0.003, '#d9a39a', 0.006)], { cell: 0.0088, paint: dark ? null : (c, x, y, z) => { if (y > 0.025 && z > 0.0) c.lerp(D, 0.7 * Math.max(0, Math.min(1, (Math.sin(Math.abs(x) * 260 + 1.4) - 0.3) * 2))); } }), FUR, head);
  for (const s of [-1, 1]) {
    const e = joint(head, [s * 0.032, 0.008, 0.0585]); e.rotation.y = s * 0.45;
    const o = put(EYE, plain('#b9c64a', 0.15), e); o.scale.set(0.0155, 0.0145, 0.01); o.castShadow = false;
    const p = put(EYE, plain('#0b0806', 0.1), e, [0, 0, 0.0062]); p.scale.set(0.0045, 0.0125, 0.006); p.castShadow = false;
    for (let i = 0; i < 3; i++) put(limb([[s * 0.022, -0.026, 0.074], [s * 0.07, -0.024 + 0.012 * (i - 1), 0.075], [s * 0.115, -0.036 + 0.026 * (i - 1), 0.055]], [0.0011, 0.0009, 0.0004], { seg: 6, round: 4 }), plain('#f4efe6'), head).castShadow = false;
  }
  const tail = joint(body, lie ? [0, 0.06, -0.19] : [0, 0.045, -0.13]);
  put(sculpt(`${K}/tail`, curve(lie ? [[0, 0, 0], [0.05, -0.036, -0.045], [0.125, -0.042, -0.02], [0.155, -0.042, 0.08], [0.14, -0.042, 0.19], [0.09, -0.042, 0.25]] : [[0, 0, 0], [0.07, -0.02, -0.05], [0.145, -0.024, -0.015], [0.17, -0.024, 0.06], [0.145, -0.024, 0.14]], 0.021, 0.015, (u) => (u < 0.82 ? coat : L), 0.015), { cell: 0.0092, sym: false }), FUR, tail);
  return { g, head, tail, update: (t) => { tail.rotation.y = 0.16 * Math.sin(t * 1.7); } };
}

/** A fish along +x (about 2.2 long, belly down, its middle at the origin): scales, a pale belly, fins, a round eye. */
export function fish({ back = '#54707f', belly = '#dfe5e2', fin = '#d0693c', roast = false } = {}) {
  const g = new THREE.Group(), H = joint(g, [0, 0, 0]); H.rotation.y = Math.PI / 2; // (built along +z)
  if (roast) [back, belly, fin] = ['#8a4f22', '#c98d4a', '#6b3a18'];
  const B = new THREE.Color(belly), D = new THREE.Color(darker(back, 0.4)), K = `fish${back}${belly}${fin}`;
  const fins = [ball([0, 0.33, 0.1], [0.022, 0.18, 0.28], fin, 0.03, [-0.35, 0, 0]), ball([0, -0.31, -0.3], [0.02, 0.13, 0.13], fin, 0.03, [0.6, 0, 0]), ball([0, 0.17, -1.02], [0.024, 0.25, 0.12], fin, 0.06, [-0.85, 0, 0]), ball([0, -0.17, -1.02], [0.024, 0.25, 0.12], fin, 0.06, [0.85, 0, 0]), ball([0, 0, -0.95], [0.026, 0.13, 0.11], fin, 0.06)];
  put(sculpt(K, [ball([0, 0, 0.16], [0.2, 0.3, 0.56], back, 0.12), bone([0, 0.01, -0.2], [0, 0, -0.86], 0.21, 0.065, back, 0.14), bone([0, -0.005, 0.5], [0, -0.025, 0.78], 0.21, 0.125, back, 0.1), ...fins], { cell: 0.027, paint: (c, x, y, z, ny) => {
    const F = Math.abs(x) < 0.045 && ((y > 0.3 && z < 0.5) || (y < -0.23 && z < -0.16 && z > -0.5) || z < -0.9); if (F) { c.set(fin); const a = z < -0.8 ? Math.atan2(y, z + 0.75) * 44 : (z + 0.5 * (y > 0 ? -y : y)) * 90; c.multiplyScalar(0.9 + 0.12 * Math.sin(a)); return; }
    c.lerp(B, Math.min(1, Math.max(0, 0.5 - y * 4.5))); if (z < 0.56) { const a = Math.sin(z * 58 + (Math.floor(y * 18) % 2) * 3.14) * Math.sin(y * 57); c.multiplyScalar(1 - 0.17 * Math.max(0, a)); } else if (z < 0.6) c.lerp(D, 0.5); // the scales, and the gill's edge
    if (y > 0.2 && ny > 0.2) c.lerp(D, 0.4); if (z > 0.76 && Math.abs(y + 0.05 + (z - 0.8) * 0.1) < 0.016) c.lerp(D, 0.85); // its mouth
  } }), roast ? FUR : WET, H);
  for (const s of [-1, 1]) { const e = put(EYE, plain('#e3c65a', 0.3), H, [s * 0.158, 0.055, 0.7]); e.scale.set(0.03, 0.055, 0.055); const p = put(EYE, plain('#0a0a0a', 0.1), H, [s * 0.178, 0.055, 0.705]); p.scale.set(0.02, 0.034, 0.034); }
  const side = sculpt(`${K}/fin`, [ball([0, 0, -0.14], [0.014, 0.085, 0.16], fin, 0.01, [0.35, 0, 0]), ball([0, 0, 0], [0.018, 0.04, 0.05], fin, 0.03)], { cell: 0.013, sym: false, paint: (c, x, y, z) => { c.multiplyScalar(0.9 + 0.12 * Math.sin(Math.atan2(y, z - 0.1) * 40)); } });
  for (const s of [-1, 1]) put(side, roast ? FUR : WET, H, [s * 0.205, -0.1, 0.42]).rotation.set(0.1, -s * 0.35, 0);
  return { g };
}
const WET = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.1 });
