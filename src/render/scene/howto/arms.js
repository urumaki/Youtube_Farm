// Weapons, armour and the people who use them, shared by the episodes on war (owner 2026-12-24). A weapon lies along +z of its own frame, its
// grip at the origin (a pole: its butt), the edge toward -y; wield() puts it where the hands are, so that no hand ever leaves it.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rig, legIK } from '../work.js';
import { mount, gallop } from '../stories/joust.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, clamp01, ease, ramp, mesh, group, std, wood, rod } from './kit.js';
import { act, soldier, castle } from './yard.js';
import { JOBS } from '../../../sim/tiers.js';

export const steel = (o = {}) => new THREE.MeshStandardMaterial({ color: '#b4bbc2', roughness: 0.32, metalness: 0.85, envMapIntensity: 1.5, side: THREE.DoubleSide, ...o });
export const darkSteel = (o = {}) => steel({ color: '#767d85', roughness: 0.42, ...o });
const leather = () => std('#5a3323', { roughness: 0.85 });

/** A flat piece cut from `pts` [[z, y], ...], `t` thick along x. */
export const plate = (parent, mat, pts, t = 0.02, bevel = 0.006) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath(); return mesh(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }).translate(0, 0, -t / 2).rotateY(-Math.PI / 2), mat, parent); };

/** A sword: `l` its blade, `h` its handle (the origin in the middle), `w` the blade's width. */
export function sword(M, parent, { l = 0.82, h = 0.16, w = 0.055, guard = 0.2, lugs = false, name = 'sword' } = {}) {
  const g = group(parent), st = steel({ color: '#cfd5da', roughness: 0.24 }), z0 = h / 2 + 0.02; g.userData.name = name;
  plate(g, st, [[z0, -w / 2], [z0 + l * 0.86, -w * 0.4], [z0 + l, 0], [z0 + l * 0.86, w * 0.4], [z0, w / 2]], w * 0.1, w * 0.1);
  mesh(boxGeo(w * 0.36, w * 0.2, l * 0.6), std('#8f979f', { roughness: 0.4, metalness: 0.8 }), g, 0, 0, z0 + l * 0.32);
  mesh(boxGeo(w * 0.55, guard, w * 0.55), darkSteel(), g, 0, 0, z0); mesh(cylGeo(w * 0.3, w * 0.34, h, 12).rotateX(Math.PI / 2), leather(), g); mesh(new THREE.SphereGeometry(w * 0.62, 16, 12), M.gold, g, 0, 0, -h / 2 - w * 0.4);
  if (lugs) for (const s of [-1, 1]) plate(g, st, [[z0 + l * 0.12, s * w * 0.4], [z0 + l * 0.17, s * w * 1.5], [z0 + l * 0.2, s * w * 0.4]], w * 0.1, w * 0.05);
  g.tip = z0 + l; return g;
}
/** A long stiff dagger with a round plate at each end of its handle. */
export function dagger(M, parent) { const g = group(parent); g.userData.name = 'dagger'; mesh(new THREE.ConeGeometry(0.022, 0.32, 4).rotateX(Math.PI / 2).translate(0, 0, 0.23), steel(), g); mesh(cylGeo(0.02, 0.02, 0.14, 10).rotateX(Math.PI / 2), leather(), g); for (const s of [-1, 1]) mesh(cylGeo(0.045, 0.045, 0.014, 18).rotateX(Math.PI / 2), M.gold, g, 0, 0, s * 0.07); return g; }

/** A pole of `L` metres with a head: 'halberd' (axe, point, hook), 'hammer' (hammer, spike, point), 'spear'. parts: its pieces by name. */
export function polearm(M, parent, { L = 2.1, kind = 'halberd', k = 1 } = {}) {
  const g = group(parent), st = steel({ roughness: 0.28 }), parts = {}, one = (n) => (parts[n] = { mat: st.clone() }).mat; g.userData.name = kind;
  mesh(cylGeo(0.022 * k, 0.026 * k, L, 12).rotateX(Math.PI / 2).translate(0, 0, L / 2), M.wood, g);
  const h = group(g, 0, 0, L); h.scale.setScalar(k);
  mesh(boxGeo(0.055, 0.06, 0.34), darkSteel(), h, 0, 0, -0.03); for (const y of [-0.03, 0.03]) mesh(boxGeo(0.012, 0.012, 0.6), darkSteel(), h, 0, y, -0.36);
  if (kind === 'halberd') {
    plate(h, one('point'), [[0.1, -0.03], [0.24, -0.035], [0.58, 0], [0.24, 0.035], [0.1, 0.03]], 0.014);
    plate(h, one('axe'), [[-0.1, -0.03], [-0.16, -0.2], [-0.2, -0.3], [0.02, -0.27], [0.24, -0.22], [0.14, -0.13], [0.1, -0.03]], 0.012, 0.008);
    plate(h, one('hook'), [[-0.04, 0.03], [0.0, 0.17], [-0.16, 0.3], [-0.07, 0.17], [-0.12, 0.03]], 0.016);
  } else if (kind === 'hammer') {
    mesh(new THREE.ConeGeometry(0.03, 0.26, 4).rotateX(Math.PI / 2), one('point'), h, 0, 0, 0.26);
    mesh(boxGeo(0.075, 0.16, 0.085), one('hammer'), h, 0, -0.09, 0); mesh(boxGeo(0.095, 0.05, 0.105), parts.hammer.mat, h, 0, -0.18, 0);
    mesh(new THREE.ConeGeometry(0.035, 0.24, 4), one('spike'), h, 0, 0.14, 0);
  } else mesh(new THREE.ConeGeometry(0.04, 0.3, 4).rotateX(Math.PI / 2), one('point'), h, 0, 0, 0.25);
  g.parts = parts; g.L = L; g.head = h; return g;
}

/** Turns weapon `w` in its parent's frame: its grip at `at`, its length along `dir`, its back (+y) toward `up`. */
export function lay(w, at, dir, up = V(0, 1, 0)) {
  const z = dir.clone().normalize(), x = V().crossVectors(up, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
  w.position.copy(at); w.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V().crossVectors(z, x), z)); return w;
}
/**
 * A person with a weapon: act()'s options, and the weapon in the person's frame (`at`, `dir`, `up` as in lay()). kl and kr: how far along the weapon
 * the hands hold it (l is the right hand of somebody who looks at us; null: that hand is free, where `l` or `r` say).
 */
export function wield(P, t, w, { at, dir, up, kl = 0, kr = null, ...o }) {
  if (w.parent !== P.root) P.root.add(w);
  lay(w, at, dir, up); w.updateMatrix();
  const on = (k) => V(0, 0, k).applyMatrix4(w.matrix), held = [];
  if (kl !== null) { o.l = on(kl); held.push({ hand: P.l.hand, at: V(0, 0, kl) }); } if (kr !== null) { o.r = on(kr); held.push({ hand: P.r.hand, at: V(0, 0, kr) }); }
  w.userData.held = held; act(P, t, { ...o, held: true });
}
/**
 * An archer with a bow: side on to the target, the string drawn past the front of the chest to the chin (owner 2026-12-28: square to it the hand went
 * into the body). k 0..1 how far it is drawn; `dir` where the arrow goes; free: the hand is off the string (0..1 of its way to rest).
 */
export function archer(P, t, bow, k, { dir = V(0, 0.03, 1), free = null, ...o } = {}) {
  bow.draw(0.72 * k); const n = dir.clone().normalize(), at = V(-0.24, 1.44, 0.08).addScaledVector(n, 0.72), up = V(0, 1, 0).addScaledVector(n, -n.y).normalize(), nock = at.clone().addScaledVector(n, bow.nock().z).add(V(-0.03, 0, 0));
  wield(P, t, bow, { at, dir: n, up, kl: null, kr: 0, l: free === null ? nock : V(-0.3, 1.46, -0.02).lerp(nock, ease(clamp01(free))), turn: -1.05, ...o });
}
/** Several poses one after the other: at(u) for keys [[u, {at, dir, ...}], ...]; vectors and numbers go from one to the next, `pow` sharpens the blow. */
export function poses(keys) {
  return (u) => { let i = 0; while (i < keys.length - 2 && u >= keys[i + 1][0]) i++; const [a, A] = keys[i], [b, B, pow = 1] = keys[i + 1] || keys[i], k0 = clamp01((u - a) / Math.max(1e-6, b - a)), k = pow === 1 ? ease(k0) : k0 ** pow, o = {}; for (const n of Object.keys(A)) { const p = A[n], q = B[n] ?? p; o[n] = p?.isVector3 ? p.clone().lerp(q, k) : typeof p === 'number' ? lerp(p, q, k) : p; } return o; };
}

/** An axe: a handle of `L` metres, its head at the far end. */
export function axe(M, parent, { L = 0.75, k = 1 } = {}) {
  const g = group(parent), st = steel({ roughness: 0.28 }); g.userData.name = 'axe'; mesh(cylGeo(0.018 * k, 0.022 * k, L, 12).rotateX(Math.PI / 2).translate(0, 0, L / 2 - 0.08), M.wood, g); const h = group(g, 0, 0, L - 0.14); h.scale.setScalar(k);
  plate(h, st, [[-0.035, 0.03], [-0.03, -0.05], [-0.1, -0.17], [-0.02, -0.185], [0.06, -0.17], [0.03, -0.05], [0.035, 0.03]], 0.016, 0.008); mesh(boxGeo(0.045, 0.07, 0.08), darkSteel(), h); g.head = h; g.L = L; return g;
}
/** A pose of wield() turned back by `a` radians round the shoulder (0: the blow has landed): the hand stays as far from the shoulder as it was. */
export const swung = ({ at, dir, up = V(0, 1, 0), ...o }, a, shoulder = V(-0.25, 1.38, 0)) => { const X = V(1, 0, 0); return { ...o, at: at.clone().sub(shoulder).applyAxisAngle(X, -a).add(shoulder), dir: dir.clone().applyAxisAngle(X, -a), up: up.clone().applyAxisAngle(X, -a) }; };
/**
 * A one-handed blow, `a` radians before it lands (0: landed, 1.5: wound up): the hand goes up in front of the shoulder to a point over it and out,
 * clear of the head, and the elbow opens as it comes down (owner 2026-12-28: turned round the shoulder like swung() the hand went into the neck).
 */
export const struck = ({ at, dir, up = V(0, 1, 0), ...o }, a, raised = V(-0.43, 1.8, 0.1)) => { const X = V(1, 0, 0), k = ease(clamp01(a / 1.5)), mid = V((at.x + raised.x) / 2 - 0.04, Math.max(at.y, raised.y) + 0.06, Math.max(at.z, raised.z) * 0.95), q = at.clone().lerp(mid, k), r = mid.clone().lerp(raised, k); return { ...o, at: q.lerp(r, k), dir: dir.clone().applyAxisAngle(X, -a), up: up.clone().applyAxisAngle(X, -a) }; };
/** Fixes `w` in `to` exactly where it is now; the matrix it returns puts it back there later (stuck(w, to, m)). */
export const relTo = (w, to) => { w.updateWorldMatrix(true, false); to.updateWorldMatrix(true, false); return to.matrixWorld.clone().invert().multiply(w.matrixWorld); };
export const stuck = (w, to, m) => { if (w.parent !== to) to.add(w); m.decompose(w.position, w.quaternion, w.scale); w.userData.held = null; };
/** Sitting on the ground, legs forward, 0..1: after act() with dip 0.44 * k. */
export const sit = (P, k) => legIK(P, [[-0.12, 0.5 * k], [0.12, 0.5 * k]]);
/** A man of a trade, as in the town: rig() in the colour of the trade. */
export const worker = (M, job) => rig(M, JOBS[job]?.color || '#7a6a55');

/** A bow, its grip at the origin, shooting along +z, standing along y: draw(k) 0 at rest .. 1 fully drawn; nock(): where the string holds the arrow. */
export function longbow(M, parent, { H = 1.7 } = {}) {
  const g = group(parent), N = 7, wood2 = std('#8a5a2c', { roughness: 0.6 }), limbs = [1, -1].map((s) => Array.from({ length: N }, (_, i) => rod(g, wood2, 0.02 - 0.0016 * i, 8))), str = [1, -1].map(() => rod(g, std('#efe6cf'), 0.004, 5)); mesh(cylGeo(0.024, 0.024, 0.14, 10), leather(), g); g.userData.name = 'bow'; let nz = -0.16;
  g.draw = (k) => { const c = 0.16 + 0.24 * k, h = (H / 2) * (1 - 0.1 * k), at = (q, s) => V(0, s * h * q, -c * q * q); limbs.forEach((l, j) => l.forEach((r, i) => r.set(at(i / N, j ? -1 : 1), at((i + 1) / N, j ? -1 : 1)))); nz = -c - 0.46 * k; str.forEach((r, j) => r.set(at(1, j ? -1 : 1), V(0, 0, nz))); }; g.nock = () => V(0, 0, nz); g.draw(0); return g;
}
/** An arrow lying along +z, its point at the origin; `l` long. */
export function dart(M, parent, { l = 0.75, r = 0.008, fletch = '#e8e2d2', head = true } = {}) { const g = group(parent); { const cut = head ? r * 6 : 0; /* (the shaft ends inside the head: it stuck out in front of the point) */ mesh(cylGeo(r, r, l - cut, 8).rotateX(Math.PI / 2).translate(0, 0, -(l + cut) / 2), std('#c9a25e'), g); } if (head) mesh(new THREE.ConeGeometry(r * 2.1, r * 9, 4).rotateX(Math.PI / 2).translate(0, 0, -r * 4), steel(), g); for (let i = 0; i < 3; i++) { const f = mesh(boxGeo(r * 0.5, r * 4.5, l * 0.18), std(fletch, { side: THREE.DoubleSide }), g, 0, 0, -l * 0.86); f.geometry = f.geometry.clone().translate(0, r * 2.6, 0); f.rotation.z = i * 2.094; } return g; }
/** A crossbow, the trigger hand at the origin, shooting along +z: draw(k) 0 at rest .. 1 the string behind the nut; its bolt is `bolt`. */
export function crossbow(M, parent, { cord = 0.007, string = '#f6efda' } = {}) {
  const g = group(parent), N = 6, iron = darkSteel(), limbs = [1, -1].map(() => Array.from({ length: N }, () => rod(g, iron, 0.02, 8))), str = [1, -1].map(() => rod(g, std(string), cord, 6)); g.userData.name = 'crossbow';
  mesh(boxGeo(0.05, 0.065, 0.92), M.wood, g, 0, 0, 0.12); mesh(boxGeo(0.05, 0.1, 0.24), M.wood, g, 0, -0.025, -0.24); mesh(new THREE.TorusGeometry(0.075, 0.011, 8, 24).rotateX(Math.PI / 2), iron, g, 0, 0, 0.64); mesh(cylGeo(0.026, 0.026, 0.045, 14).rotateZ(Math.PI / 2), std('#e8dfc6'), g, 0, 0.03, 0.12); const tr = mesh(boxGeo(0.014, 0.014, 0.26), iron, g, 0, -0.075, -0.02); tr.rotation.x = 0.14;
  g.draw = (k) => { const c = 0.07 + 0.1 * k, w = 0.38 * (1 - 0.1 * k), at = (q, s) => V(s * w * q, 0.015, 0.53 - c * q * q); limbs.forEach((l, j) => l.forEach((r, i) => r.set(at(i / N, j ? -1 : 1), at((i + 1) / N, j ? -1 : 1)))); const nz = lerp(0.46 - 0.07, 0.14, k); g.nz = nz; str.forEach((r, j) => r.set(at(1, j ? -1 : 1), V(0, 0.045, nz))); };
  g.bolt = dart(M, g, { l: 0.36, r: 0.009 }); g.bolt.position.set(0, 0.055, 0.52); g.draw(0); return g;
}
/** A thick sewn coat over a person's clothes, body and arms: `colors`, one for each of its strips in turn. */
export function quilted(M, P, colors = ['#d9cfb4'], { n = 22, thick = 1 } = {}) {
  const pos = [], col = [], idx = [], J = n * 6, rows = [[-0.12, 0.4], [0.05, 0.385], [0.25, 0.35], [0.45, 0.315], [0.62, 0.315], [0.76, 0.27], [0.87, 0.17]], cs = colors.map((c) => new THREE.Color(c)), mat = std('#ffffff', { roughness: 0.95, vertexColors: true, side: THREE.DoubleSide });
  const bump = (j) => 1 + 0.05 * thick * Math.abs(Math.sin((Math.PI * j) / 6)); for (const [y, r] of rows) for (let j = 0; j <= J; j++) { const a = (j / J) * 6.2832, R = (r + 0.012 * thick) * bump(j), c = cs[Math.floor(j / 6) % cs.length], k = j % 6 === 0 ? 0.6 : 1; pos.push(R * Math.sin(a), y, R * Math.cos(a)); col.push(c.r * k, c.g * k, c.b * k); }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < J; j++) { const a = i * (J + 1) + j, b = a + J + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(idx); q.computeVertexNormals(); const coat = mesh(q, mat, P.body), sl = colors.map((c) => std(c, { roughness: 0.95 }));
  for (const a of [P.r, P.l]) for (let i = 0; i < 4; i++) { mesh(new THREE.TorusGeometry(0.078, 0.034 * thick, 8, 20).rotateX(Math.PI / 2), sl[i % sl.length], a.g, 0, -0.06 - 0.065 * i, 0); mesh(new THREE.TorusGeometry(0.062, 0.03 * thick, 8, 20).rotateX(Math.PI / 2), sl[(i + 1) % sl.length], a.elbow, 0, -0.04 - 0.058 * i, 0); }
  return coat;
}

/** Soot on a face: a few black patches, the skin still seen between them. Returns the group, to show and hide. */
export function soot(P) { const g = group(P.head.parent); if (!P.head.geometry.boundingSphere) P.head.geometry.computeBoundingSphere(); const c = P.head.geometry.boundingSphere.center; g.position.copy(P.head.position).add(c); const R = P.head.geometry.boundingSphere.radius * 1.004, m = std('#51463d', { roughness: 1, side: THREE.DoubleSide }); for (const [a, b, w, h] of [[0.55, 1.88, 0.7, 0.42], [-0.62, 1.4, 0.6, 0.34], [-0.38, 1.98, 0.42, 0.22], [0.15, 1.18, 0.4, 0.2]]) { const n = 9, pos = [0, 0, 0], idx = []; for (let i = 0; i <= n * 2; i++) { const q = (i / (n * 2)) * 6.2832, k = 0.78 + 0.22 * Math.sin(q * 3 + a * 7), A = a + 0.5 * w * k * Math.cos(q), B = b + 0.5 * h * k * Math.sin(q); pos.push(R * Math.sin(B) * Math.sin(A), R * Math.cos(B), R * Math.sin(B) * Math.cos(A)); if (i) idx.push(0, i, i + 1); } pos[0] = R * Math.sin(b) * Math.sin(a); pos[1] = R * Math.cos(b); pos[2] = R * Math.sin(b) * Math.cos(a); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); mesh(q, m, g).castShadow = false; } return g; }

const shell = (parent, mat, rows, a0, a1, n = 48) => { // rows [y, back, front, half width]
  const pos = [], idx = []; for (const [y, bk, fr, w] of rows) for (let j = 0; j <= n; j++) { const a = lerp(a0, a1, j / n), c = Math.cos(a); pos.push(w * Math.sin(a), y, c > 0 ? fr * c : bk * c); }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return mesh(q, mat, parent);
};
/**
 * A knight's helmet about the middle of the head, the face toward +z, 1 = the skull's radius: an egg that ends in a point, mail over the neck, and
 * a visor on two hinges, 'pig' (a snout) or 'flat'. lift(k): 0 shut .. 1 up. dent(p, depth, r): steel pushed in at p. off: the visor alone.
 */
export function bascinet(M, parent, { visor = 'pig', neck = true, clear = false } = {}) {
  const g = group(parent), S = steel(), inner = new THREE.MeshBasicMaterial({ color: '#0d0b0b', side: THREE.BackSide }), inside = std('#6b7178', { roughness: 0.55, metalness: 0.35, side: THREE.BackSide }), F = 0.92, brass = std('#c9a03c', { roughness: 0.35, metalness: 0.8 });
  const cap = shell(g, S, [[0.42, 1.14, 1.14, 1.1], [0.75, 1.08, 1.02, 1.0], [1.1, 0.88, 0.76, 0.78], [1.42, 0.62, 0.42, 0.48], [1.68, 0.36, 0.08, 0.2], [1.8, 0.2, -0.12, 0.02]], -Math.PI, Math.PI, 72);
  const back = shell(g, S, [[-1.0, 1.05, 1.1, 1.12], [-0.4, 1.12, 1.12, 1.1], [0.1, 1.15, 1.15, 1.11], [0.42, 1.14, 1.14, 1.1]], F, 2 * Math.PI - F, 72);
  if (neck) { const mailM = steel({ color: '#7e858c', roughness: 0.6 }); shell(g, mailM, [[-2.2, 1.75, 1.75, 2.0], [-1.75, 1.6, 1.7, 1.75], [-1.3, 1.3, 1.45, 1.35], [-0.85, 1.12, 1.18, 1.16]], -Math.PI, Math.PI, 72); const im = new THREE.InstancedMesh(new THREE.TorusGeometry(0.085, 0.022, 6, 12), mailM, 5 * 54), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let r = 0; r < 5; r++) for (let i = 0; i < 54; i++) { const a = ((i + 0.5 * (r % 2)) / 54) * 6.2832, k = r / 4, R = lerp(1.28, 1.76, k), w = lerp(1.26, 2.0, k); im.setMatrixAt(r * 54 + i, m4.compose(V(w * 1.02 * Math.sin(a), lerp(-1.02, -2.12, k), R * 1.02 * Math.cos(a)), q.setFromEuler(new THREE.Euler(-0.5, a, 0, 'YXZ')), V(1, 1, 1))); } im.castShadow = true; g.add(im); }
  mesh(new THREE.TorusGeometry(1.13, 0.045, 8, 60).rotateX(Math.PI / 2), brass, g, 0, 0.44, 0);
  const hinge = group(g, 0, 0.42, 0), v = group(hinge, 0, -0.42, 0), VS = clear ? steel({ transparent: true, opacity: 0.34, depthWrite: false }) : S, A = 1.16, NA = 44, NY = 34, NOSE = -0.32, pos = [], idx = [];
  const face = (a, y) => { const rr = Math.hypot(a * 1.02, (y - NOSE) * (y > NOSE ? 1.25 : 1.12)) / 0.86, out = visor === 'pig' ? 1.32 * Math.max(0, 1 - rr) ** 0.92 : visor === 'round' ? 0.2 : 0.02, R = 1.22; return V(R * Math.sin(a) * (1 - 0.12 * clamp01(out)), y - 0.1 * out, (visor === 'flat' ? lerp(R * Math.cos(a), 1.16, 1 - clamp01((Math.abs(a) - 0.55) / 0.4)) : R * Math.cos(a)) + out); };
  for (let i = 0; i <= NY; i++) for (let j = 0; j <= NA; j++) { const p = face(lerp(-A, A, j / NA), lerp(-1.02, 0.62, i / NY)); pos.push(p.x, p.y, p.z); }
  for (let i = 0; i < NY; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const vg = new THREE.BufferGeometry(); vg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); vg.setIndex(idx); vg.computeVertexNormals(); const vm = mesh(vg, VS, v); if (!clear) { const i2 = mesh(vg, inside, v); i2.castShadow = false; i2.scale.setScalar(0.985); }
  const dark = new THREE.MeshBasicMaterial({ color: '#0b0909' }), out = (a, y, e = 0.02) => { const p = face(a, y), n = V().crossVectors(face(a + 0.02, y).sub(p), face(a, y + 0.02).sub(p)).normalize(); return { p: p.addScaledVector(n, e), n }; };
  const stick = (m, a, y, e) => { const { p, n } = out(a, y, e); m.position.copy(p); m.quaternion.setFromUnitVectors(V(0, 0, 1), n); return m; }, holes = [];
  // the slits for the eyes: one smooth dark band each, with a raised lip above and below (they were steps of small boxes)
  const strip = (m, a0, a1, y0, y1, e) => { const N = 26, p2 = [], ix = []; for (let i = 0; i <= N; i++) for (const y of [y0, y1]) { const { p } = out(lerp(a0, a1, i / N), y, e); p2.push(p.x, p.y, p.z); } for (let i = 0; i < N; i++) { const a = 2 * i; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); q.setIndex(ix); q.computeVertexNormals(); const o = mesh(q, m, v); o.castShadow = false; return o; };
  const slit = new THREE.MeshBasicMaterial({ color: '#0b0909', side: THREE.DoubleSide }), lip = VS.clone(); lip.side = THREE.DoubleSide; for (const s of [-1, 1]) { strip(slit, s * 0.17, s * 0.76, 0.195, 0.29, 0.022); for (const y of [0.165, 0.285]) strip(lip, s * 0.15, s * 0.78, y, y + 0.035, 0.05); }
  if (visor === 'pig') for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const h = stick(mesh(new THREE.CircleGeometry(0.042, 14), dark, v), -0.2 - 0.11 * i, -0.1 - 0.13 * r, 0.012); h.castShadow = false; holes.push(h); } // his right side
  if (visor !== 'pig') for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) stick(mesh(new THREE.CircleGeometry(0.045, 14), dark, v), s * (0.25 + 0.15 * i), -0.2 - 0.17 * r, 0.012).castShadow = false;
  const pins = [-1, 1].map((s) => { const h = group(g, s * 1.2, 0.42, 0.06); mesh(cylGeo(0.17, 0.17, 0.1, 20).rotateZ(Math.PI / 2), darkSteel(), h); const p = group(h); mesh(cylGeo(0.06, 0.06, 0.34, 12).rotateZ(Math.PI / 2), brass, p); mesh(new THREE.SphereGeometry(0.085, 12, 10), brass, p, s * 0.17, 0, 0); return p; });
  const base = new Map(); for (const m of [cap, back, vm]) base.set(m, m.geometry.attributes.position.array.slice());
  const dent = (p, depth, r = 0.35) => { for (const [m, b] of base) { const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const x = b[3 * i], y = b[3 * i + 1], z = b[3 * i + 2], d2 = (x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2, f = depth * Math.exp(-d2 / (r * r)), l = Math.hypot(x, y - 0.1, z) || 1; q.setXYZ(i, x - (x / l) * f, y - ((y - 0.1) / l) * f, z - (z / l) * f); } q.needsUpdate = true; m.geometry.computeVertexNormals(); } };
  return Object.assign(g, { visorG: hinge, pins, holes, dent, face, lift: (k) => { hinge.rotation.x = -1.45 * k; } });
}

/** A man in full plate: steel arms and legs, round shoulders and elbows, breast and back, a bascinet (P.helm). color: the cloth at his waist. */
export function knight(M, color = '#2f4f9a', { visor = 'pig' } = {}) {
  const P = rig(M, color), S = steel({ color: '#a9b0b7' }), D = darkSteel(); P.hat.visible = P.head.visible = false;
  const plain = new Set([M.skin]); P.root.traverse((o) => { if (o.isMesh && !plain.has(o.material)) o.material = o.material === P.tunic ? S : D; }); for (const a of [P.r, P.l]) a.elbow.traverse((o) => { if (o.isMesh && o.material === M.skin) o.material = D; });
  P.body.children.forEach((c) => { if (c.isMesh) { c.geometry.computeBoundingBox(); if (c.geometry.boundingBox.min.y > 0.98) c.visible = false; } });
  mesh(new THREE.LatheGeometry([[0.3, 0.3], [0.285, 0.4], [0.262, 0.5], [0.3, 0.62], [0.29, 0.74], [0.2, 0.86]].map(([x, y]) => new THREE.Vector2(x, y)), 36), S, P.body); // the breastplate
  mesh(new THREE.LatheGeometry([[0.36, 0.0], [0.345, 0.12], [0.31, 0.26], [0.285, 0.38]].map(([x, y]) => new THREE.Vector2(x, y)), 36), std(color, { roughness: 0.95, side: THREE.DoubleSide }), P.body);
  for (const a of [P.r, P.l]) { mesh(new THREE.SphereGeometry(0.125, 18, 12).scale(1, 0.85, 1.05), S, a.g, 0, -0.02, 0); mesh(cylGeo(0.105, 0.115, 0.06, 18), S, a.g, 0, -0.13, 0); mesh(new THREE.SphereGeometry(0.1, 16, 12), S, a.elbow); mesh(cylGeo(0.098, 0.08, 0.13, 16), S, a.elbow, 0, -0.26, 0); mesh(new THREE.SphereGeometry(0.072, 14, 10), D, a.elbow, 0, -0.34, 0); }
  for (const l of P.legs2) { mesh(new THREE.SphereGeometry(0.1, 16, 12), S, l.knee, 0, 0, 0.012); mesh(boxGeo(0.14, 0.09, 0.26), D, l.foot, 0, -0.018, 0.045); }
  P.helm = bascinet(M, P.body, { visor }); P.helm.scale.setScalar(0.182); P.helm.position.set(0, 1.05, 0.01); return P;
}
/** A soldier of ours (blue) or of theirs (red) with an iron cap: yard.js. */
export const ours = (M) => soldier(M, '#2f4a7a'), theirs = (M, i = 0) => soldier(M, i % 2 ? '#8a3a2e' : '#7c3b30');

/** A round shield of boards with an iron boss, its face toward +z. */
export function roundShield(M, parent, { r = 0.42, t = 0.035, color = null } = {}) { const g = group(parent); mesh(cylGeo(r, r, t, 36).rotateX(Math.PI / 2), color ? std(color, { roughness: 0.9 }) : M.wood, g); mesh(new THREE.TorusGeometry(r, t * 0.75, 8, 44), std('#6b4a30', { roughness: 0.95 }), g); mesh(new THREE.SphereGeometry(r * 0.24, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), M.iron, g, 0, 0, t * 0.5); return g; }

/** A meadow with trees far behind and a castle: where the men of these episodes fight. */
export function field(M, { key = 'field', castleAt = [6, -22], trees = 26, clear = () => true, ground = '#7a9a48', r = 14, tufts = 420 } = {}) {
  const g = wood(M, { trees: Array.from({ length: trees }, (_, i) => [-48 + i * 3.8 + 2 * rand01(key, i), -30 - 14 * rand01(key, i, 'z'), 6 + 4 * rand01(key, i, 'h'), i % 3 ? 'oak' : 'fir']), r, tufts, key, ground, clear });
  if (castleAt) castle(M, g, { x: castleAt[0], z: castleAt[1], w: 18, h: 5, tower: -8 });
  return g;
}
/** A rider without a helmet of the joust: mount() mirrored, the lance under his right arm. ride(t, x, dir, o) puts him on the meadow. */
export function rider(M, parent, color, coat, { helm = true, plate = false } = {}) {
  const m = mount(M, color, coat), o = group(parent); o.add(m.h.g); m.R.root.scale.x *= -1;
  if (helm) { m.R.body.children.forEach((c) => { if (c.isMesh && !c.geometry.boundingBox) c.geometry.computeBoundingBox(); if (c.isMesh && c.geometry.boundingBox.min.y > 1.0 && c !== m.R.head) c.visible = false; }); m.R.head.visible = false; m.helm = bascinet(M, m.R.body, { visor: 'pig' }); m.helm.scale.setScalar(0.182); m.helm.position.set(0, 1.06, 0.02); }
  if (plate) { const S = steel({ color: '#a9b0b7' }); mesh(new THREE.LatheGeometry([[0.31, 0.3], [0.295, 0.4], [0.275, 0.5], [0.31, 0.62], [0.3, 0.74], [0.21, 0.86]].map(([x, y]) => new THREE.Vector2(x, y)), 36), S, m.R.body); for (const a of [m.R.r, m.R.l]) { a.g.traverse((c) => { if (c.isMesh && c.material !== M.skin) c.material = S; }); mesh(new THREE.SphereGeometry(0.125, 18, 12).scale(1, 0.85, 1.05), S, a.g, 0, -0.02, 0); } }
  m.ride = (t, x, dir, { z = 0, lean = 0, amp = 0.55, ph = null, lance = 0 } = {}) => { o.visible = true; m.h.g.rotation.y = (dir * Math.PI) / 2; gallop(m.h, ph ?? x * 1.6, amp); m.h.g.position.x = x; m.h.g.position.z = z; m.R.body.rotation.x = lean; m.lance.rotation.x = lance - lean; };
  m.o = o; return m;
}
/** A heap of hay to fall on. */
export function hay(M, parent, x, z, s = 1, key = 'hay') { const g = group(parent, x, 0, z), a = std('#d9b04c', { roughness: 1 }), b = std('#b98f36', { roughness: 1 }); mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.25 * s, 0.62 * s, 0.95 * s), a, g); for (let i = 0; i < 120; i++) { const q = 6.283 * rand01(key, i), e = 1.4 * rand01(key, i, 'e'), m = mesh(cylGeo(0.012, 0.012, 0.5, 5), i % 3 ? a : b, g, 1.25 * s * Math.sin(e) * Math.cos(q), 0.62 * s * Math.cos(e), 0.95 * s * Math.sin(e) * Math.sin(q)); m.rotation.set(2 * rand01(key, i, 'a'), q, 1.6 + rand01(key, i, 'b')); } return g; }
/** The path a blade's end has just taken, as a pale ribbon: trail(parent).at((s) => [near, far], s), s seconds; `back` how long it is. */
export function trail(parent, { n = 22, back = 0.22, color = '#ffffff', opacity = 0.42 } = {}) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * 6), al = new Float32Array((n + 1) * 2), idx = []; for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); al[a] = al[a + 1] = 1 - i / n; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('alpha', new THREE.BufferAttribute(al, 1)); geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { color: { value: new THREE.Color(color) }, opacity: { value: opacity } }, vertexShader: 'attribute float alpha; varying float a; void main(){ a = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 color; uniform float opacity; varying float a; void main(){ gl_FragColor = vec4(color, a * opacity); }' });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; parent.add(m);
  return { m, at(path, s, show = 1) { m.visible = show > 0.01; if (!m.visible) return; mat.uniforms.opacity.value = opacity * show; for (let i = 0; i <= n; i++) { const [a, b] = path(s - (back * i) / n); pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6); } geo.attributes.position.needsUpdate = true; } };
}
/** Small coins in a heap; show(k) how many are there. */
export function coinHeap(M, parent, n, { r = 0.5, s = 0.16, key = 'coins' } = {}) { const g = group(parent), ms = Array.from({ length: n }, (_, i) => { const a = 6.283 * rand01(key, i), q = 1 - i / n, m = mesh(cylGeo(s, s, s * 0.28, 18), M.gold, g, r * Math.sqrt(rand01(key, i, 'd')) * Math.cos(a) * (0.35 + 0.65 * q), s * 0.16 + (i / n) * r * 0.9 * (1 - 0.4 * rand01(key, i, 'h')), r * Math.sqrt(rand01(key, i, 'd')) * Math.sin(a) * (0.35 + 0.65 * q)); m.rotation.set(0.5 * (rand01(key, i, 'x') - 0.5), a, 0.5 * (rand01(key, i, 'z') - 0.5)); return m; }); return Object.assign(g, { show: (k) => ms.forEach((m, i) => { m.visible = i < k * n; }) }); }
export { act, ramp };
