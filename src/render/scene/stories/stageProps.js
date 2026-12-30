// What the crier's news is about, shown before his dais (the critic, 2026-12-24: a dozen announcements showed only a herald and backs): the
// pies on a table, the ball thrown over the square, a chariot or a jouster that rides through, the craftsmen's works, the Treasury's chest,
// a painted board. Each builder returns update(t, u, cheer); its `act(t, u, cheer, { crowd, K, T })`, after the crowd's own poses, is what the people in
// front do with it (the critic, 2026-12-24: a dozen scenes where everybody only listened).
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { boxGeo, cylGeo } from '../kit.js';
import { clamp01, ease, legPose } from './common.js';
import { reach } from './masterpiece.js';
import { toolGeo } from '../work.js';
import { mount, chariot, gallop, COATS } from './joust.js';
import { softCloud } from './soft.js';
import { goose } from '../fowl.js';
import { fish } from '../beasts.js';

const paint = (color, roughness = 0.85, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a));
const calm = ({ P }) => { P.body.rotation.set(0, 0, 0); if (P.hat) { P.hat.userData.y0 ??= P.hat.position.y; P.hat.position.y = P.hat.userData.y0; P.hat.rotation.set(0, 0, 0); } }; // (no cap thrown)
const hands = (P, r, l) => { P.root.updateWorldMatrix(true, true); if (r) reach(P, 'r', r); if (l) reach(P, 'l', l); };
const stand = (g, x, z, ry) => { g.P.root.position.set(x, 0, z); g.P.root.rotation.y = ry; };
/** A point of a person's own frame in the stage's. */
const from = (P, x, y, z) => V(x, y, z).applyQuaternion(P.root.quaternion).add(P.root.position);

/** Draws a thing at the middle of a canvas, about `s` wide: the signs of a vote and the painted boards. */
export const DRAW = {
  pies(g, x, y, s) { g.fillStyle = '#7a4a1e'; g.beginPath(); g.ellipse(x, y + s * 0.16, s * 0.5, s * 0.2, 0, 0, Math.PI); g.fill(); g.fillStyle = '#d99a45'; g.beginPath(); g.ellipse(x, y + s * 0.14, s * 0.54, s * 0.3, 0, Math.PI, TAU); g.fill(); g.strokeStyle = '#8a4a1a'; g.lineWidth = s * 0.05; for (const k of [-0.24, 0, 0.24]) { g.beginPath(); g.moveTo(x + k * s - s * 0.05, y + s * 0.08); g.lineTo(x + k * s + s * 0.05, y - s * 0.08); g.stroke(); } },
  tugofwar(g, x, y, s) { g.lineCap = 'round'; for (const k of [-1, 1]) { const X = x + k * s * 0.36; g.strokeStyle = k < 0 ? '#5f8a3a' : '#2f62c4'; g.lineWidth = s * 0.13; g.beginPath(); g.moveTo(X + k * s * 0.12, y - s * 0.12); g.lineTo(X, y + s * 0.16); g.stroke(); g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(X, y + s * 0.16); g.lineTo(X - k * s * 0.16, y + s * 0.4); g.moveTo(X, y + s * 0.16); g.lineTo(X + k * s * 0.04, y + s * 0.42); g.stroke(); g.fillStyle = '#f3cfae'; g.beginPath(); g.arc(X + k * s * 0.16, y - s * 0.28, s * 0.1, 0, TAU); g.fill(); } for (const [c, w] of [['#6a4a22', 0.2], ['#e0bd78', 0.13]]) { g.strokeStyle = c; g.lineWidth = s * w; g.beginPath(); g.moveTo(x - s * 0.55, y + s * 0.06); g.quadraticCurveTo(x, y - s * 0.1, x + s * 0.55, y + s * 0.06); g.stroke(); } g.fillStyle = '#d23b2c'; g.beginPath(); g.moveTo(x - s * 0.1, y - s * 0.12); g.lineTo(x + s * 0.1, y - s * 0.12); g.lineTo(x, y + s * 0.32); g.fill(); },
  regatta(g, x, y, s) { g.fillStyle = '#8a5a2b'; g.beginPath(); g.moveTo(x - s * 0.5, y + s * 0.1); g.lineTo(x + s * 0.5, y + s * 0.1); g.quadraticCurveTo(x + s * 0.3, y + s * 0.36, x, y + s * 0.36); g.quadraticCurveTo(x - s * 0.3, y + s * 0.36, x - s * 0.5, y + s * 0.1); g.fill(); g.fillStyle = '#fff3d0'; g.beginPath(); g.moveTo(x, y - s * 0.42); g.lineTo(x + s * 0.36, y + s * 0.04); g.lineTo(x, y + s * 0.04); g.fill(); g.fillRect(x - s * 0.03, y - s * 0.42, s * 0.04, s * 0.54); },
  apple(g, x, y, s) { g.fillStyle = '#f0b52a'; g.beginPath(); g.ellipse(x - s * 0.13, y + s * 0.05, s * 0.27, s * 0.32, 0, 0, TAU); g.ellipse(x + s * 0.13, y + s * 0.05, s * 0.27, s * 0.32, 0, 0, TAU); g.fill(); g.fillStyle = '#fff0b0'; g.beginPath(); g.ellipse(x - s * 0.18, y - s * 0.08, s * 0.06, s * 0.1, 0.5, 0, TAU); g.fill(); g.strokeStyle = '#5a3a1a'; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(x, y - s * 0.22); g.lineTo(x + s * 0.05, y - s * 0.42); g.stroke(); g.fillStyle = '#5f8a3a'; g.beginPath(); g.ellipse(x + s * 0.17, y - s * 0.36, s * 0.14, s * 0.06, -0.4, 0, TAU); g.fill(); },
  cup(g, x, y, s) { g.fillStyle = '#e8b52c'; g.beginPath(); g.moveTo(x - s * 0.3, y - s * 0.4); g.lineTo(x + s * 0.3, y - s * 0.4); g.quadraticCurveTo(x + s * 0.26, y + s * 0.1, x, y + s * 0.12); g.quadraticCurveTo(x - s * 0.26, y + s * 0.1, x - s * 0.3, y - s * 0.4); g.fill(); g.fillRect(x - s * 0.04, y + s * 0.1, s * 0.08, s * 0.2); g.fillRect(x - s * 0.2, y + s * 0.28, s * 0.4, s * 0.1); g.strokeStyle = '#e8b52c'; g.lineWidth = s * 0.05; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(x + k * s * 0.3, y - s * 0.2, s * 0.12, s * 0.14, 0, 0, TAU); g.stroke(); } },
  hat(g, x, y, s) { g.fillStyle = '#7d8894'; g.beginPath(); g.ellipse(x, y + s * 0.1, s * 0.46, s * 0.12, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x, y + s * 0.08, s * 0.28, s * 0.32, 0, Math.PI, TAU); g.fill(); },
  helm(g, x, y, s) { g.fillStyle = '#a8241f'; g.beginPath(); g.ellipse(x + s * 0.12, y - s * 0.4, s * 0.28, s * 0.12, 0.3, 0, TAU); g.fill(); g.fillStyle = '#7d8894'; g.beginPath(); g.moveTo(x - s * 0.28, y + s * 0.38); g.lineTo(x - s * 0.3, y - s * 0.1); g.quadraticCurveTo(x, y - s * 0.62, x + s * 0.3, y - s * 0.1); g.lineTo(x + s * 0.28, y + s * 0.38); g.fill(); g.fillStyle = '#1d2228'; g.fillRect(x - s * 0.24, y - s * 0.08, s * 0.48, s * 0.07); for (const k of [-0.12, 0, 0.12]) g.fillRect(x + k * s - s * 0.015, y + s * 0.08, s * 0.03, s * 0.18); },
  arrow(g, x, y, s) { g.fillStyle = '#5a3a1a'; g.fillRect(x - s * 0.4, y - s * 0.09, s * 0.45, s * 0.18); g.beginPath(); g.moveTo(x, y - s * 0.28); g.lineTo(x + s * 0.4, y); g.lineTo(x, y + s * 0.28); g.fill(); },
};

/** A text at (x, y), as large as fits in `w`. */
export function fitText(g, text, x, y, w, px, color = '#4a2e1a') {
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  do g.font = `bold ${px}px Georgia, serif`; while (g.measureText(text).width > w && (px -= 4) > 18);
  g.fillText(text, x, y);
}

/** The board the day after: whose riddle it is, then the riddle in short. Without the first line it looked asked and answered on one day (owner 2026-12-30). */
export const recallLines = ([a, b, who]) => [["Yesterday's riddle:", 46, 46, '#a8241f'], [a, 122, 50, '#4a2e1a'], [b, 192, 50, '#4a2e1a'], [who, 285, 76, '#1f4f9a']];

const SHOWS = {
  /** a table before the dais, a pie as wide as a cartwheel, steaming, and stacks of small ones */
  pies({ add, front, group, M }) {
    const crust = paint('#d09a4c'), dark = paint('#8a4a22'), tin = paint('#8b8f94', 0.5, 0.5), cloth = paint('#e9dcc0');
    front.position.z -= 0.15; add(boxGeo(2.0, 0.07, 0.72), cloth, 0, 0.72, 0); for (const x of [-0.85, 0.85]) add(boxGeo(0.09, 0.7, 0.6), dark, x, 0.35, 0);
    const big = new THREE.Group(); big.position.y = 0.76; front.add(big);
    add(cylGeo(0.5, 0.42, 0.18, 30), tin, 0, 0.09, 0, big); add(new THREE.SphereGeometry(0.49, 30, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.42, 0.72), crust, 0, 0.17, 0, big); add(new THREE.TorusGeometry(0.47, 0.05, 8, 34).rotateX(Math.PI / 2).scale(1, 1, 0.74), crust, 0, 0.18, 0, big);
    for (const [x, r] of [[-0.18, 0.5], [0, 0.5], [0.18, 0.5]]) add(boxGeo(0.045, 0.03, 0.24).rotateX(0.55), dark, x, 0.36 - 0.05 * Math.abs(x) * 4, -0.12 * r, big);
    const stacks = [-0.74, 0.74].map((x, k) => { const s = new THREE.Group(); s.position.set(x, 0.76, 0); front.add(s); for (let i = 0; i < 5 + k; i++) { add(cylGeo(0.17, 0.14, 0.08, 18), i % 2 ? tin : dark, 0, 0.05 + i * 0.13, 0, s); add(new THREE.SphereGeometry(0.165, 18, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.4, 1), crust, 0, 0.085 + i * 0.13, 0, s); } return s; });
    const steam = softCloud(group, 14, '#fff6e6', 0.16), v = new THREE.Vector3();
    const slice = new THREE.Group(); group.add(slice); add(new THREE.SphereGeometry(0.2, 20, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.55, 1), crust, 0, 0.02, 0, slice); add(cylGeo(0.2, 0.17, 0.07, 20), dark, 0, 0, 0, slice);
    const crumbs = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), crust); group.add(m); return m; });
    const f = (t, u, cheer) => { stacks.forEach((s, k) => { s.rotation.z = (cheer ? 0.09 : 0.035) * Math.sin(t * (cheer ? 9 : 4) + k * 2); }); big.position.y = 0.76 + (cheer ? 0.05 * Math.abs(Math.sin(t * 9)) : 0); for (let i = 0; i < 14; i++) { const q = (t * 0.4 + i / 14) % 1; v.set(0.3 * Math.sin(i * 2.4) + 0.1 * Math.sin(q * 6 + i), 1.15 + 0.95 * q, 0.1 * Math.cos(i)).add(front.position); steam.put(i, v, 0.12 + 0.24 * q, Math.min(1, q * 5) * (1 - q)); } steam.end(); };
    // one takes a pie off the heap behind the crier's back and eats it in three bites; the other sees it, and points
    f.act = (t, u, cheer, { crowd, T }) => {
      const [a, b] = crowd; calm(a); if (!cheer) calm(b); const z = front.position.z + 0.66, s = a.side; stand(a, front.position.x + s * 0.92, z, Math.PI + s * 0.25); stand(b, front.position.x - s * 0.92, z, Math.PI - s * 0.25);
      const heapOf = stacks[s < 0 ? 0 : 1], many = heapOf.children.length / 2, N = many - 1, x = Math.min(N, Math.max(0, (u - 0.03) / 0.86 * N)), c = Math.min(N - 1, Math.floor(x)), ph = x >= N ? 1 : x - c, take = ease(span(ph, 0.02, 0.2)), up = ease(span(ph, 0.2, 0.42)), n = ph < 0.48 ? 0 : ph < 0.64 ? 1 : ph < 0.8 ? 2 : 3, left = [1, 0.78, 0.55, 0][n], chew = n || c ? Math.sin(t * 22) : 0;
      heapOf.children.forEach((m, i) => { m.visible = Math.floor(i / 2) < many - c - (take > 0.2 ? 1 : 0); }); // (the heap goes down pie by pie)
      if (!a.cheeks) a.cheeks = [-1, 1].map((q) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), M.skin || paint('#e9c4a0')); m.position.set(q * 0.12, 1.44, 0.12); a.P.body.add(m); return m; }); a.cheeks.forEach((m, i) => m.scale.setScalar(0.45 + 0.5 * x / N + (n || c ? 0.16 * Math.sin(t * 22 + i * Math.PI) : 0)));
      const heap = V(s * 0.74 + front.position.x, 0.86 + 0.13 * (many - c - 1), front.position.z), mouth = from(a.P, 0, 1.5, 0.42), at = heap.clone().lerp(mouth, up); slice.visible = left > 0 && take > 0.2; slice.position.copy(at); slice.scale.setScalar(1.15 * left); slice.rotation.set(-0.5 * up, 0, 0);
      const h = a.P.root.worldToLocal(group.localToWorld(at.clone()));
      { a.P.root.position.y = 0; const w = h.clone().lerp(V(0.2, 1.0, 0.35), 1 - take); hands(a.P, w.clone().add(V(0.15, -0.03, 0)), up > 0 ? w.clone().add(V(-0.15, -0.03, 0)) : V(-0.24, 1.0, 0.3)); a.P.body.rotation.set(0.06 * (n ? Math.abs(chew) : 0), 0, 0); }
      if (!cheer && u > 0.3) { const k = ease(span(u, 0.3, 0.35)), to = b.P.root.worldToLocal(group.localToWorld(from(a.P, 0, 1.45, 0))).normalize().multiplyScalar(0.85).add(V(0, 1.35, 0)); hands(b.P, k > 0 ? (s > 0 ? null : to) : null, s > 0 ? to : null); b.P.body.rotation.set(-0.12, 0, 0.05 * Math.sin(t * 16)); b.P.root.position.y = 0.07 * Math.abs(Math.sin(t * 9)); }
      crumbs.forEach((m, i) => { const q = (ph - [0.48, 0.64, 0.8][i % 3]) * 0.86 / N * T / 0.45, r = (k) => rand01(7, 'crumb', i, k); m.visible = q > 0 && q < 1; m.position.copy(mouth).add(V((r(0) - 0.5) * 0.7 * q, 0.5 * q * r(1) - 1.5 * q * q, -0.25 * q)); });
    };
    return f;
  },
  /** the ball goes from one side of the crowd to the other, over the lane before the dais */
  football({ front, M }) {
    // a pig's bladder in brown leather, sewn in strips
    const ball = new THREE.Group(), leather = paint('#4a2c18', 0.9); const m = new THREE.Mesh(new THREE.SphereGeometry(0.27, 30, 20), leather); m.castShadow = true; ball.add(m);
    for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.268, 0.007, 6, 44), M.clothIvory); s.rotation.y = k * Math.PI / 4; ball.add(s); }
    front.add(ball);
    const beat = 1.25, f = () => {};
    // two of them throw it from hand to hand; at the end one throws too hard: on the crier's hat
    f.act = (t, u, cheer, { crowd, K, T, C }) => {
      const s = u * T, hit = 0.6 * T, start = hit - 0.45, [a, b] = crowd; calm(a); calm(b); for (const g of [a, b]) stand(g, C.x + g.side * 1.28, C.z - 0.5, -g.side * 1.25 + (g.side > 0 ? -0.5 : 0.5) * 0.6 + (g.side > 0 ? 0 : 0));
      const head = V(C.x, 2.5, C.z + 1.42), grip = (g, up) => from(g.P, 0, 1.25 + 0.75 * up, 0.42), p = V(0, 0, 0);
      const x = (s - start) / beat, n = Math.floor(x), q = x - n, thrower = n % 2 === 0 ? a : b, other = thrower === a ? b : a;
      if (s < start) { // held for the first third, then over
        const k = span(q, 0.32, 1), up = ease(span(q, 0.05, 0.32)); if (k <= 0) p.copy(grip(thrower, up)); else p.lerpVectors(grip(thrower, 1), grip(other, 0.2), k).y += 1.5 * 4 * k * (1 - k) * 0.28; // (low: never before the crier's face)
        const hT = grip(thrower, up), l = thrower.P.root.worldToLocal(front.parent.localToWorld((k > 0 ? hT : p).clone())); hands(thrower.P, l.clone().add(V(0.24, 0, 0)), l.clone().add(V(-0.24, 0, 0)));
        const c = other.P.root.worldToLocal(front.parent.localToWorld((k > 0.7 ? p : grip(other, 0.2)).clone())); hands(other.P, c.clone().add(V(0.25, 0, 0)), c.clone().add(V(-0.25, 0, 0)));
      } else if (s < hit) { p.lerpVectors(grip(a, 1), head, (s - start) / 0.45).y += 0.35 * Math.sin(Math.PI * (s - start) / 0.45); hands(a.P, V(0.25, 1.75, 0.5), V(-0.25, 1.75, 0.5)); }
      else { const k = s - hit, bounce = (x) => { let h = head.y, v = 2.4, y; const T1 = (v + Math.sqrt(v * v + 19.6 * (h - 0.27))) / 9.8; if (x < T1) y = h + v * x - 4.9 * x * x; else { const w = (x - T1) % 0.75, e = Math.exp(-(x - T1) * 0.9); y = 0.27 + e * 3.7 * w * (1 - w / 0.75) * 0.9; } return y; }; p.set(C.x - 0.08 * Math.min(k, 2.2), bounce(k), C.z + 1.42 - 1.5 * Math.min(k, 2.2)); }
      ball.position.copy(p).sub(front.position); ball.rotation.set(s * 5, 0.4, s * 3);
      const k = s - hit; // the hat jumps, the crier rocks back, a hand to the head, then shakes a fist
      if (K.hat) { const h = clamp01(k / 0.9); K.hat.userData.y1 ??= K.hat.position.y; K.hat.position.y = K.hat.userData.y1 + (k > 0 ? 3.4 * h * (1 - h) : 0); K.hat.rotation.set(k > 0 ? -TAU * h : 0, 0, 0); }
      if (k > 0) { const back = Math.exp(-k * 2.5); K.body.rotation.x = -0.45 * back * Math.sin(Math.min(k, 0.5) * 6.28); hands(K, k > 0.9 ? V(0.4, 1.75 + 0.12 * Math.sin(t * 18), 0.35) : V(0.3, 1.75, 0.3), k > 0.9 ? V(-0.34, 1.0, 0.1) : V(-0.2, 1.86, 0.1)); }
      if (k > 0.15) { hands(a.P, V(0.16, 1.62, 0.28), V(-0.16, 1.62, 0.28)); a.P.root.position.y = 0; a.P.body.rotation.set(0.12, 0, 0); if (k > 1.0) { /* (the other throws himself on the ball) */ const e = ease(clamp01((k - 1.0) / 0.5)), P = b.P, w = C.x - 0.08 * 2.2, zb = C.z + 1.42 - 3.3, yw = Math.atan2(w - P.root.position.x, zb - P.root.position.z); P.root.rotation.order = 'YXZ'; P.root.rotation.set(1.35 * e, yw, 0); P.root.position.lerp(V(w - 1.25 * Math.sin(yw), 0, zb - 1.25 * Math.cos(yw)), e); P.root.position.y = 0.28 * e + 0.5 * Math.sin(Math.PI * e); hands(P, V(0.3, 1.9, 0.25), V(-0.3, 1.9, 0.25)); } else if (b.P.root.rotation.order !== 'XYZ') { b.P.root.rotation.order = 'XYZ'; b.P.root.rotation.x = 0; } } // "oh no": both hands on the mouth
    };
    return f;
  },
  race: (a) => ride(a, () => { const c = chariot(a.M, '#9b1b30', COATS[3]); return { g: c.g, step: (t) => { gallop(c.h, t * 13, 0.7); c.wheels.forEach((w) => { w.rotation.x = t * 9; }); c.D.r.g.rotation.x = -1.1 + 0.25 * Math.sin(t * 13); } }; }),
  joust: (a) => ride(a, () => { const m = mount(a.M, '#1d2f6f', COATS[2]), g = new THREE.Group(); g.add(m.h.g); return { g, step: (t, u, back) => { gallop(m.h, t * 12, 0.65); m.lance.rotation.x = back ? -1.15 : 0; } }; }),
  /** what the craftsmen make, and the gold medal that turns over it */
  guild({ add, front, group }) {
    const wood = paint('#a9713c'), iron = paint('#6b727c', 0.35, 0.6), crust = paint('#c98a3e'), clay = paint('#b0603a'), gold = new THREE.MeshStandardMaterial({ color: '#ffcf40', metalness: 0.8, roughness: 0.25, emissive: '#7a5200', emissiveIntensity: 0.55 }), ribbon = paint('#f4f1e6');
    const mk = (k) => { const g = new THREE.Group(); g.scale.setScalar(k); group.add(g); return g; };
    const stool = mk(1.5); add(cylGeo(0.2, 0.2, 0.05, 24), wood, 0, 0.36, 0, stool); for (let k = 0; k < 3; k++) { const l = add(cylGeo(0.022, 0.028, 0.37, 10), wood, 0.13 * Math.cos(k * 2.09 + 0.5), 0.18, 0.13 * Math.sin(k * 2.09 + 0.5), stool); l.rotation.set(0.16 * Math.sin(k * 2.09 + 0.5), 0, -0.16 * Math.cos(k * 2.09 + 0.5)); }
    const jug = mk(1.35); add(new THREE.LatheGeometry([[0, 0], [0.09, 0], [0.16, 0.1], [0.17, 0.2], [0.1, 0.32], [0.08, 0.36], [0.11, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 28), clay, 0, 0, 0, jug); add(new THREE.TorusGeometry(0.1, 0.022, 8, 20, 3.6).rotateZ(-1.8), clay, 0.16, 0.24, 0, jug);
    const shoe = mk(1.6); add(new THREE.TorusGeometry(0.16, 0.04, 10, 28, 4.5).rotateZ(-0.68).scale(1, 1.15, 0.7), iron, 0, 0.18, 0, shoe);
    const loaf = mk(1.5); add(new THREE.SphereGeometry(0.17, 24, 14).scale(1.7, 0.75, 0.9), crust, 0, 0.13, 0, loaf); for (const x of [-0.13, 0, 0.13]) add(boxGeo(0.03, 0.03, 0.2), paint('#8a4a22'), x, 0.245 - Math.abs(x) * 0.25, 0, loaf).rotation.y = 0.5;
    const works = [stool, jug, shoe, loaf];
    const medal = mk(1.1); add(cylGeo(0.17, 0.17, 0.035, 34).rotateX(Math.PI / 2), gold, 0, -0.44, 0, medal); add(new THREE.TorusGeometry(0.17, 0.022, 8, 34), gold, 0, -0.44, 0, medal); for (const s of [-1, 1]) { add(cylGeo(0.075, 0.075, 0.045, 5).rotateX(Math.PI / 2), gold, 0, -0.44, s * 0.012, medal); const r = add(boxGeo(0.05, 0.3, 0.012), ribbon, s * 0.04, -0.14, 0, medal); r.rotation.z = -s * 0.26; }
    front.visible = false;
    // one after another they hold up what they have made; then the crier the medal, and each wants it
    const f = () => {};
    f.act = (t, u, cheer, { crowd, K, C }) => {
      crowd.slice(4).forEach((g, i) => { stand(g, C.x + g.side * (1.5 + 0.6 * Math.floor(i / 2)), C.z + 1.7, Math.PI - g.side * 0.5); });
      crowd.slice(0, 4).forEach((g, i) => { const P = g.P, xs = [0.55, -0.55, 1.35, -1.35][i], want = ease(span(u, 0.66, 0.74)), a0 = 0.02 + 0.155 * i, mine = ease(span(u, a0, a0 + 0.045)) * (1 - ease(span(u, a0 + 0.12, a0 + 0.165))), grip = [0.3, 0.24, 0.27, 0.4][i]; calm(g); stand(g, lerp(C.x + xs, C.x + 0.25 * Math.sign(xs), mine), lerp(C.z + 0.15 + (i > 1 ? 0.3 : 0), C.z - 1.35, mine), Math.PI - xs * 0.18 * (1 - mine)); const k = mine /* (one at a time comes forward to us and holds it up) */, bob = 0.05 * Math.sin(t * (cheer ? 11 : 4) + i * 2), y = lerp(0.95, 1.98, k) + bob * k, z = lerp(0.36, 0.2, k); P.root.position.y = 0.05 * Math.abs(Math.sin(t * 9)) * (mine > 0.02 && mine < 0.98 ? 1 : 0) + (cheer ? 0.08 * Math.abs(Math.sin(t * 9 + i)) : 0); P.body.rotation.set(-0.06 * k - 0.16 * want, 0, 0); P.root.rotation.y += want * (xs > 0 ? 0.9 : -0.9); hands(P, V(grip, y + 0.12, z), V(-grip, y + 0.12, z)); works[i].position.copy(from(P, 0, y + 0.02 * k, z)); works[i].rotation.set(0, P.root.rotation.y + Math.PI + 0.5 * Math.sin(t * 2.2 + i), 0.06 * Math.sin(t * 5 + i)); });
      const m = ease(span(u, 0.65, 0.73)); medal.visible = m > 0; if (m > 0) { const w = 0.35 * Math.sin(t * 5); hands(K, V(0.42, lerp(1.3, 2.15, m), 0.35), V(-0.36, 1.0, 0.12)); medal.position.copy(from(K, 0.42, lerp(1.3, 2.15, m), 0.4)); medal.rotation.set(0, 0, w); }
    };
    return f;
  },
  /** the Treasury's chest, open; the people throw their coins in */
  treasury({ add, front, M, seed }) {
    const gold = new THREE.MeshStandardMaterial({ color: '#ffcf40', metalness: 0.75, roughness: 0.3, emissive: '#7a5200', emissiveIntensity: 0.5 }), oak = paint('#7a4a26'), band = paint('#4a4d52', 0.45, 0.6);
    front.position.y = 0.5; add(boxGeo(1.7, 0.5, 1.0), paint('#a8241f', 0.95), 0, -0.25, 0); // (on a draped stand: the card with the rules comes under it)
    add(boxGeo(1.35, 0.6, 0.75), oak, 0, 0.3, 0); for (const x of [-0.5, 0, 0.5]) add(boxGeo(0.09, 0.63, 0.79), band, x, 0.3, 0); add(boxGeo(0.2, 0.22, 0.05), M.gold || gold, 0, 0.42, -0.4);
    const lid = new THREE.Group(); lid.position.set(0, 0.6, 0.37); front.add(lid); add(cylGeo(0.38, 0.38, 1.35, 20, 1, false).rotateZ(Math.PI / 2).scale(1, 0.55, 1), oak, 0, 0.05, -0.37, lid); lid.rotation.x = 1.75;
    const n = 90, heap = new THREE.InstancedMesh(cylGeo(0.055, 0.055, 0.018, 12), gold, n), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), r = (i, k) => rand01(seed, 'coin', i, k); front.add(heap);
    add(new THREE.SphereGeometry(0.6, 24, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.38, 0.55), gold, 0, 0.56, 0);
    for (let i = 0; i < n; i++) { const a = r(i, 0) * TAU, d = Math.sqrt(r(i, 1)); p.set(Math.cos(a) * d * 0.58, 0.575 + 0.225 * Math.sqrt(Math.max(0, 1 - d * d)), Math.sin(a) * d * 0.31); heap.setMatrixAt(i, mt.compose(p, q.setFromEuler(e.set(r(i, 2) * 1.1 - 0.5, 0, r(i, 3) * 1.1 - 0.5)), one)); }
    const mound = front.children[front.children.length - 1]; const sack = new THREE.Group(); front.add(sack); const cloth = paint('#b79a68', 0.95); add(new THREE.SphereGeometry(0.26, 22, 16).scale(1, 1.15, 1), cloth, 0, 0.26, 0, sack); add(cylGeo(0.11, 0.17, 0.16, 18), cloth, 0, 0.6, 0, sack); add(new THREE.TorusGeometry(0.12, 0.022, 8, 20).rotateX(Math.PI / 2), paint('#6b4427'), 0, 0.55, 0, sack);
    const pour = Array.from({ length: 34 }, () => { const m = new THREE.Mesh(cylGeo(0.06, 0.06, 0.02, 12), gold); front.add(m); return m; });
    const fly = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(cylGeo(0.075, 0.075, 0.022, 14), gold); front.add(m); return m; });
    const f = () => {};
    // each throws a handful in turn: the arm back, over, and three coins fly into the chest
    f.act = (t, u, cheer, { crowd }) => {
      const who = crowd.slice(0, 4), to = front.position.clone().add(V(0, 0.85, 0)), grow = 0.55 + 0.75 * ease(span(u, 0.05, 0.85)); mound.scale.y = grow; heap.scale.y = grow; heap.position.y = 0.575 * (1 - grow); mound.position.y = 0.56;
      who.forEach((g, i) => { const ph = (t * 0.62 + i * 0.25) % 1, back = ease(span(ph, 0, 0.25)) * (1 - ease(span(ph, 0.25, 0.36))), over = ease(span(ph, 0.25, 0.36)) * (1 - ease(span(ph, 0.6, 0.9))); g.P.body.rotation.set(-0.15 * back + 0.2 * over, 0, 0); hands(g.P, V(0.36, 1.1 + 0.7 * back + 0.35 * over, 0.3 - 0.4 * back + 0.35 * over), V(-0.26, 1.0, 0.25)); g.P.root.position.y = 0.05 * over;
        for (let j = 0; j < 3; j++) { const m = fly[i * 3 + j], k = span(ph, 0.33 + 0.02 * j, 0.62 + 0.03 * j); m.visible = k > 0 && k < 1; if (!m.visible) continue; m.position.copy(from(g.P, 0.36, 1.5, 0.6)).lerp(to, k).sub(front.position); m.position.y += (0.75 + 0.18 * j) * 4 * k * (1 - k); m.position.x += 0.09 * (j - 1); m.rotation.set(t * 11 + i, j, t * 9); } });
      // the first comes up to the chest with a whole sack, lifts it over the edge and empties it
      const g = who[0]; if (g) { const s = g.side, come = ease(span(u, 0.04, 0.2)), up = ease(span(u, 0.2, 0.32)), tip = ease(span(u, 0.32, 0.4)) * (1 - ease(span(u, 0.66, 0.74))); stand(g, front.position.x + s * lerp(1.6, 1.1, come), front.position.z - lerp(0.75, 0.3, come), -s * lerp(1.0, 1.35, come)); for (let j = 0; j < 3; j++) fly[j].visible = false; g.P.root.position.y = 0; g.P.body.rotation.set(0.12 * (1 - up) - 0.08 * up + 0.12 * tip, 0, 0); const y = lerp(0.85, 1.42, up), h = from(g.P, 0, y, 0.42).sub(front.position); sack.position.copy(h); sack.position.y -= 0.2; sack.rotation.set(0, 0, s * 2.1 * tip); sack.scale.setScalar(1 - 0.35 * ease(span(u, 0.38, 0.68))); hands(g.P, V(0.24, y - 0.02, 0.42), V(-0.24, y - 0.02, 0.42));
        pour.forEach((m, i) => { const q = (t * 1.9 + i / 34) % 1; m.visible = u > 0.38 && u < 0.67; m.position.set(lerp(h.x - s * 0.34, 0.1 * Math.sin(i * 2.4), q), lerp(h.y - 0.12, 0.8, q * q), h.z * (1 - q) + 0.12 * Math.cos(i * 2.4) * q); m.rotation.set(t * 9 + i, i, t * 7); }); }
    };
    return f;
  },
  crusade: (a) => {
    // the empty place of the relic: a stone pedestal, a red cushion with a hollow in it, nothing on it; under it a small board with what is gone
    const stone = paint('#b9b2a4', 0.95), red = paint('#b3202c', 0.8), gold = paint('#d9a92c', 0.4, 0.6);
    a.add(cylGeo(0.36, 0.42, 0.14, 28), stone, 0, 0.07, 0); a.add(cylGeo(0.25, 0.28, 0.78, 28), stone, 0, 0.52, 0); a.add(cylGeo(0.4, 0.3, 0.12, 28), stone, 0, 0.96, 0);
    const pad = new THREE.SphereGeometry(0.36, 34, 22), q = pad.attributes.position; for (let i = 0; i < q.count; i++) { const r = Math.hypot(q.getX(i), q.getZ(i)); q.setY(i, q.getY(i) * 0.42 - (q.getY(i) > 0 ? 0.11 * Math.exp(-r * r * 22) : 0)); } pad.computeVertexNormals(); a.add(pad, red, 0, 1.14, 0);
    for (let i = 0; i < 4; i++) { const w = i * TAU / 4 + 0.78; a.add(new THREE.SphereGeometry(0.05, 14, 10), gold, 0.35 * Math.cos(w), 1.13, 0.35 * Math.sin(w)); }
    if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = 512; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#efe0b8'; g.fillRect(0, 0, 512, 300); g.strokeStyle = '#8a5a2b'; g.lineWidth = 14; g.strokeRect(10, 10, 492, 280); DRAW.apple(g, 120, 140, 170); fitText(g, 'LOST!', 340, 155, 260, 96, '#a8241f'); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; a.add(new THREE.PlaneGeometry(0.86, 0.5).rotateY(Math.PI), new THREE.MeshStandardMaterial({ map, roughness: 0.9 }), 0, 0.6, -0.36); a.add(boxGeo(0.92, 0.56, 0.04), paint('#6b4427'), 0, 0.6, -0.33); }
    return acting(() => {}, (t, u, cheer, { crowd, K, C }) => {
    // blade after blade goes up; at the end they all beat the air with them
    crowd.forEach((g, i) => { if (!g.sword) { g.sword = new THREE.Group(); a.add(boxGeo(0.055, 0.95, 0.014), paint('#dfe6ee', 0.25, 0.6), 0, -0.62, 0, g.sword); a.add(boxGeo(0.26, 0.045, 0.045), paint('#d9a92c', 0.4, 0.6), 0, -0.13, 0, g.sword); a.add(cylGeo(0.022, 0.022, 0.18, 10), paint('#4a2a18'), 0, -0.03, 0, g.sword); /* (along the arm, as it is held up) */ g.P.r.hand.add(g.sword); } const k = ease(span(u, 0.14 + 0.07 * i, 0.2 + 0.07 * i)); g.sword.visible = k > 0; if (k > 0) { const w = cheer ? 0.4 * Math.sin(t * 10 + i) : 0.06 * Math.sin(t * 3 + i); g.P.r.elbow?.rotation.set(0, 0, 0); g.P.r.g.rotation.set(-0.4 - 2.3 * k + w, 0, -0.12 - 0.4 * k * g.side); g.P.l.g.rotation.set(-0.2, 0, 0.5 * k); g.P.root.position.y = (cheer ? 0.1 : 0) * Math.abs(Math.sin(t * 9 + i)); } });
    { const g = crowd[0], q = ease(span(u, 0.0, 0.03)) * (1 - ease(span(u, 0.17, 0.22))); if (g) { g.peer ??= { p: V(g.base.x, 0, g.base.z), y: g.P.root.rotation.y }; g.P.root.position.x = g.peer.p.x; g.P.root.position.z = g.peer.p.z; g.P.root.rotation.y = g.peer.y; } if (g && u < 0.24) { g.P.root.position.lerpVectors(g.peer.p, V(C.x + 0.15, 0, C.z + 0.75), q); g.P.root.rotation.y = lerp(g.peer.y, Math.PI, q); g.P.body.rotation.set(0.42 * q, 0.25 * Math.sin(t * 5) * q, 0); if (q > 0.3) hands(g.P, V(0.3, 1.1, 0.35), V(-0.3, 1.1, 0.35)); } } // (one of them bends over the cushion and looks for it, left and right)
    if (cheer) hands(K, V(0.35, 1.9 + 0.1 * Math.sin(t * 12), 0.4), V(-0.35, 1.0, 0.1));
  }); },
  decree: (a) => {
    // a guard tries the knight's helmet: too big, down it comes over the eyes, and he walks about with his arms out
    const helm = new THREE.Group(), steel = paint('#a4adb8', 0.35, 0.65), dark = paint('#14171b'), red = paint('#c22a22', 0.9); a.group.add(helm); helm.scale.setScalar(0.78);
    a.add(cylGeo(0.27, 0.29, 0.4, 26), steel, 0, 0, 0, helm); a.add(new THREE.SphereGeometry(0.27, 26, 12, 0, TAU, 0, Math.PI / 2).scale(1, 0.75, 1), steel, 0, 0.2, 0, helm); a.add(boxGeo(0.36, 0.045, 0.06), dark, 0, 0.06, 0.255, helm); a.add(boxGeo(0.05, 0.38, 0.03), steel, 0, -0.02, 0.285, helm); for (let i = 0; i < 6; i++) a.add(new THREE.SphereGeometry(0.1 - 0.006 * i, 16, 10).scale(0.7, 1, 1), red, 0, 0.44 + 0.05 * Math.sin(i * 0.7), 0.1 - 0.09 * i, helm);
    return acting(board(a, (g) => { DRAW.hat(g, 108, 105, 200); DRAW.arrow(g, 256, 118, 110); DRAW.helm(g, 408, 118, 200); fitText(g, 'WIN FIRST!', 256, 280, 440, 84); }), (t, u, cheer, { crowd, C }) => {
      crowd.slice(2).forEach((c, i) => { stand(c, C.x + c.side * (1.45 + 0.6 * Math.floor(i / 2)), C.z + 1.55, Math.PI - c.side * 0.4); });
      const [g, b] = crowd, s = g.side; calm(g); calm(b); const up = ease(span(u, 0.08, 0.2)), drop = ease(span(u, 0.26, 0.3)), blind = span(u, 0.32, 0.36), walk = u > 0.36 ? (u - 0.36) * 12 : 0;
      const proud = ease(span(u, 0.68, 0.74)), w = 1 - proud; stand(g, C.x + 0.55 + 0.42 * Math.sin(walk * 0.7) * w, C.z - 1.0 + 0.12 * Math.sin(walk) * w, Math.PI + 0.1 + 0.8 * Math.sin(walk * 0.55) * blind * w); g.P.root.position.y = 0; if (blind) for (const j of [0, 1]) legPose(g.P, j, 0.35 * w * Math.sin(t * 7 + j * Math.PI), 0.25 * w);
      if (g.P.hat) { const q = span(u, 0.03, 0.15); g.P.hat.visible = q < 1; g.P.hat.position.y = g.P.hat.userData.y0 + 2.6 * q; g.P.hat.position.z = -1.4 * q; } /* (the old hat thrown away over the shoulder) */ helm.position.copy(from(g.P, 0, lerp(1.05, 2.02, up) - 0.17 * drop + 0.15 * proud, lerp(0.42, 0.02, up))); helm.rotation.set(0.12 * drop, g.P.root.rotation.y, 0.09 * Math.sin(t * 6) * blind);
      if (proud > 0.5) { hands(g.P, V(0.34, 1.0, 0.1), V(-0.34, 1.0, 0.1)); g.P.body.rotation.x = -0.14; const bow = Math.sin(Math.PI * span(u, 0.86, 0.98)), march = span(u, 0.72, 0.84); if (march > 0 && march < 1) for (const j of [0, 1]) legPose(g.P, j, -0.7 * Math.max(0, Math.sin(t * 9 + j * Math.PI)), 0.5 * Math.max(0, Math.sin(t * 9 + j * Math.PI))); g.P.root.position.z -= 0.5 * march; helm.position.z -= 0.5 * march; if (bow > 0.02) { g.P.body.rotation.x = -0.14 + 0.55 * bow; hands(g.P, V(0.1, 1.05, 0.3), V(-0.5, 1.2, -0.05)); helm.position.copy(from(g.P, 0, 1.94 - 0.24 * bow, 0.02 + 0.62 * bow)); helm.rotation.x = 0.55 * bow; } } /* (he struts forward and bows) */ else if (!blind) hands(g.P, V(0.27, lerp(1.05, 1.8, up), lerp(0.42, 0.12, up)), V(-0.27, lerp(1.05, 1.8, up), lerp(0.42, 0.12, up))); else hands(g.P, V(0.3, 1.45 + 0.1 * Math.sin(t * 7), 0.72), V(-0.3, 1.45 - 0.1 * Math.sin(t * 7), 0.72));
      stand(b, C.x + 1.5, C.z - 0.1, Math.PI + 0.35); if (blind) { /* (both on the side the board leaves free) */ b.P.body.rotation.set(0.28 + 0.14 * Math.sin(t * 13), 0, 0); hands(b.P, V(0.14, 0.95, 0.34), V(-0.5, 1.35, 0.5)); } // he laughs, a hand on the belly, and points
    });
  },
  riddle: (a) => {
    const roll = new THREE.Group(), ham = toolGeo('hammer', a.M); a.group.add(roll); a.add(cylGeo(0.07, 0.07, 0.7, 16).rotateZ(Math.PI / 2), paint('#efe0b8'), 0, 0, 0, roll); a.add(cylGeo(0.078, 0.078, 0.08, 16).rotateZ(Math.PI / 2), paint('#a8241f'), 0, 0, 0, roll); roll.visible = false;
    const answer = a.story.step === 'answer';
    // the wrong guesses: a goose, a fish, a stool
    const mug = new THREE.Group(), beer = toolGeo('tankard', a.M); beer.position.set(0, 0.14, -0.12); mug.add(beer); // (its foot at the origin)
    const guesses = answer ? [] : [goose().g, fish().g, mug]; guesses.forEach((g, i) => { g.scale.setScalar([1.15, 0.42, 1.7][i]); g.visible = false; a.group.add(g); });
    // a red cross over the question mark: that was not it
    const cross = new THREE.Group(), red = paint('#c4231c'); a.front.add(cross); cross.position.set(0, 0.96, -0.09); for (const s of [1, -1]) a.add(boxGeo(1.15, 0.15, 0.03), red, 0, 0, 0, cross).rotation.z = s * 0.62; cross.visible = false;
    return acting(board(a, (g) => { if (a.story.clue) recallLines(a.story.clue).forEach(([l, y, px, color]) => fitText(g, l, 256, y, 460, px, color)); else fitText(g, '?', 256, 180, 400, 300, '#1f4f9a'); }, answer && a.answer ? (g) => fitText(g, a.answer.toUpperCase(), 256, 170, 440, 150, '#a8241f') : null), (t, u, cheer, { crowd, K, C }) => {
      const win = crowd.filter((g) => g.hero), rest = crowd.filter((g) => !g.hero);
      if (cheer && answer) { // the hammer for one, the plan for the other
        const go = ease(span(u, 0.65, 0.77)), hop = span(u, 0.62, 0.7); win.slice(0, 2).forEach((g, i) => { const s = i ? -1 : 1, b = g.base; stand(g, lerp(b.x, C.x + s * 0.95, ease(span(u, 0.62, 0.7))), lerp(b.z, C.z - 1.75, go), Math.PI - s * 0.15); g.P.root.position.y = go < 1 ? 0.78 * (1 - hop * hop) + 0.9 * hop * (1 - hop) : 0.1 * Math.abs(Math.sin(t * 8 + i)); }); rest.forEach((g) => { g.P.root.position.x = g.base.x + Math.sign(g.base.x - C.x) * 0.6 * ease(span(u, 0.62, 0.72)); }); // (the two who found it come to the front, before all the others)
        if (win[0]) { if (ham.parent !== win[0].P.r.hand) win[0].P.r.hand.add(ham); hands(win[0].P, V(0.32, 1.95 + 0.12 * Math.sin(t * 11), 0.3), V(-0.36, 1.0, 0.1)); }
        if (win[1]) { roll.visible = true; const y = 1.95 + 0.1 * Math.sin(t * 9); hands(win[1].P, V(0.3, y, 0.35), V(-0.3, y, 0.35)); roll.position.copy(from(win[1].P, 0, y, 0.38)); roll.rotation.y = win[1].P.root.rotation.y; }
        return;
      }
      roll.visible = false; if (cheer && answer) return;
      if (!answer) { const no = guessing(t, u, cheer, crowd, K, a.C, guesses); cross.visible = no > 0; cross.scale.setScalar(Math.max(0.01, no) * (1 + 0.05 * Math.sin(t * 14))); return; }
      // thinking, each their own way: a scratched head, a hand at the chin and a pace to and fro, fingers counted; one has it... and has not
      const idea = span(u, 0.36, 0.4) * (1 - ease(span(u, 0.52, 0.56)));
      rest.forEach((g, i) => { const P = g.P, w = t * 2 + i; if (i % 4 === 0) { hands(P, V(0.12, 1.98 + 0.03 * Math.sin(t * 16), 0.06), V(-0.3, 1.0, 0.12)); P.body.rotation.set(0.05, 0.25 * Math.sin(w), 0.08); } else if (i % 4 === 1) { const n = Math.sin(t * 1.5); P.root.position.x = g.base.x + 0.1 * n; /* (added up frame by frame, he walked before the board: day 74) */ for (const j of [0, 1]) legPose(P, j, 0.3 * Math.sin(t * 6 + j * Math.PI), 0.15); hands(P, V(0.05, 1.5, 0.28), V(0.12, 1.12, 0.32)); P.body.rotation.set(0.16, 0.3 * n, 0); } else if (i % 4 === 2) { hands(P, V(0.12, 1.32 + 0.05 * Math.sin(t * 8), 0.42), V(-0.1, 1.28, 0.42)); P.body.rotation.set(0.22, 0, 0); } else { hands(P, V(0.3, 1.0, 0.12), V(-0.06, 1.62, 0.26)); P.body.rotation.set(-0.08, 0, 0.07 * Math.sin(w)); } });
      const g = rest[0]; if (g && idea > 0) { g.P.root.position.y = 0.3 * Math.abs(Math.sin(t * 8)) * idea; hands(g.P, V(0.22, 2.15, 0.2), V(-0.3, 1.2, 0.2)); } else if (g && u > 0.55) g.P.body.rotation.set(0.25, 0.3 * Math.sin(t * 12) * (1 - span(u, 0.62, 0.7)), 0); // "...no."
      if (u > 0.55) hands(K, V(0.5, 1.45, 0.35), V(-0.5, 1.45, 0.35)); // the crier waits, his arms wide
    });
  },
  /** the new building, small, under a red cloth on a table: off it comes when the news is read */
  model({ add, front, group, model }) {
    if (!model) return () => {};
    const box = new THREE.Box3().setFromObject(model), size = box.getSize(V(0, 0, 0)), mid = box.getCenter(V(0, 0, 0)), k = Math.min(1.85 / Math.hypot(size.x, size.z), 1.2 / size.y), wood = paint('#6b4427');
    const g = new THREE.Group(); g.scale.setScalar(k); model.position.set(-mid.x, -box.min.y, -mid.z); g.add(model); const turn = new THREE.Group(); turn.position.y = 0.36; turn.add(g); front.add(turn);
    add(cylGeo(1.0, 1.0, 0.06, 40), wood, 0, 0.33, 0); add(cylGeo(0.3, 0.4, 0.3, 18), wood, 0, 0.15, 0);
    const H = size.y * k, R = 0.5 * Math.hypot(size.x, size.z) * k, geo = new THREE.CylinderGeometry(0.92 * R + 0.05, 1.12 * R + 0.05, H + 0.12, 64, 14, true), cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#b3202c', roughness: 0.8, side: THREE.DoubleSide })), cap = new THREE.Mesh(new THREE.SphereGeometry(0.92 * R + 0.05, 40, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.16, 1).translate(0, (H + 0.12) / 2, 0), cloth.material);
    const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), d = 0.5 - p.getY(i) / (H + 0.12), w = 1 + 0.1 * d * Math.sin(a * 11) + 0.05 * Math.sin(d * 5 + a * 3); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } geo.computeVertexNormals(); cloth.add(cap); cloth.castShadow = true; front.add(cloth);
    const dust = softCloud(group, 16, '#fff0c8', 0.35), v = V(0, 0, 0);
    const show = new THREE.PointLight('#fff0d8', 0, 7, 1.2); front.add(show); show.position.set(-1.1, 2.3, -1.9); // (on the model when the cloth is off: it was dark)
    // one of them cannot wait: up on tiptoe to the cloth, a corner lifted, a look; and off it comes over his head
    return acting((t, u) => { const q = ease(span(u, 0.68, 0.78)), tug = u > 0.34 && u < 0.6 ? 0.02 * Math.sin(t * 16) : u > 0.62 && u < 0.68 ? 0.03 * Math.sin(t * 40) : 0; show.intensity = 16 * q; cloth.visible = q < 1; cloth.position.set(1.3 * q + tug, 0.34 + (H + 0.12) / 2 + 1.7 * q, 0.9 * q); cloth.rotation.set(0.6 * q, 1.2 * q, -1.5 * q); cloth.scale.set(1 - 0.35 * q, 1, 1 - 0.35 * q); turn.rotation.y = Math.PI - 0.6 + 0.9 * u; /* (its door to us) */ turn.scale.setScalar(1 + 0.1 * Math.sin(Math.PI * span(u, 0.76, 0.84))); for (let i = 0; i < 16; i++) { const a = i * 0.785, w = span(u, 0.74, 0.92); v.set(Math.cos(a) * (0.6 + 0.8 * w), 0.8 + 0.7 * w * ((i % 4) / 3), Math.sin(a) * (0.6 + 0.8 * w)).add(front.position); dust.put(i, v, 0.12 + 0.2 * w, w > 0 && w < 1 ? 0.8 * (1 - w) : 0); } dust.end(); }, (t, u, cheer, { crowd, C }) => {
      const g = crowd[0]; if (!g || cheer) return; const s = g.side, near = ease(span(u, 0.14, 0.32)) * (1 - ease(span(u, 0.62, 0.68))), look = ease(span(u, 0.34, 0.4)) * (1 - ease(span(u, 0.6, 0.63))), step = u > 0.14 && u < 0.32 ? u * 90 : 0; calm(g);
      const x = C.x + s * lerp(1.42, R + 0.62, near), z = lerp(C.z + 0.98, front.position.z - 0.55, near); g.P.root.position.set(x, step ? 0.06 * Math.abs(Math.sin(step)) : 0, z); g.P.root.rotation.y = Math.atan2(front.position.x - x, front.position.z - z); for (const j of [0, 1]) legPose(g.P, j, step ? 0.35 * Math.sin(step + j * Math.PI) : 0, step ? 0.2 : 0);
      g.P.body.rotation.set(0.12 * near + 0.42 * look, 0, s * 0.18 * look); if (near > 0.05) hands(g.P, V(0.16, lerp(1.25, 1.02, look), 0.42 + 0.12 * look), V(-0.16, 1.2, 0.36));
    });
  },
};
/** The riddle read out: three scholars step up, each with a guess held high; "no!" says the crier each time, and off they go, ashamed. */
function guessing(t, u, cheer, crowd, K, C, guesses) {
  const T = [[-0.05, 0.27], [0.29, 0.6], [0.64, 0.99]]; let no = 0; // (the last one goes with the cut: the stage stood empty for 0.8 s)
  crowd.forEach((g, i) => {
    calm(g); const P = g.P, [a, b] = T[i] || [2, 3], k = span(u, a, b), row = Math.floor(i / 2);
    const home = i < 3 ? [C.x + 1.45, C.z + 0.35 + 0.62 * i] : [C.x + (i % 2 ? -1 : 1) * (1.5 + 0.55 * (row - 1)), C.z + 1.9]; P.root.position.y = 0;
    for (const j of [0, 1]) legPose(P, j, 0, 0);
    if (i >= 3 || k <= 0 || k >= 1) { stand(g, home[0], home[1], Math.PI - (i < 3 ? 0.5 : (i % 2 ? -0.5 : 0.5))); if (guesses[i]) guesses[i].visible = false; const w = t * 2 + i; hands(P, i % 2 ? V(0.05, 1.42, 0.3) : V(0.14, 1.95 + 0.03 * Math.sin(t * 15), 0.06), V(0.1, 1.1, 0.34)); P.body.rotation.set(0.08, 0.2 * Math.sin(w), 0); return; }
    const go = ease(span(k, 0, 0.2)), back = ease(span(k, 0.82, 1)), wrong = span(k, 0.55, 0.62), s = go * (1 - back), up = ease(span(k, 0.16, 0.3)) * (1 - ease(span(k, 0.6, 0.72)));
    stand(g, lerp(home[0], C.x + 0.55, s), lerp(home[1], C.z - 1.0, s), Math.PI + (s < 1 ? (back ? 2.4 : -0.5) * (1 - s) : 0));
    if (s > 0 && s < 1) for (const j of [0, 1]) legPose(P, j, 0.45 * Math.sin(t * 11 + j * Math.PI), 0.3);
    const y = lerp(1.05, 1.98, up) + 0.05 * Math.sin(t * 12) * up, z = lerp(0.42, 0.22, up) + 0.14 * Math.sin(Math.PI * up), w = [0.07, 0.2, 0.1][i]; /* (round his face, not through it) */ hands(P, V(w, y, z), V(-w, y, z)); P.root.position.y = 0.09 * Math.abs(Math.sin(t * 9)) * up; P.body.rotation.x = 0.3 * wrong * (1 - up);
    const it = guesses[i]; it.visible = true; P.root.updateWorldMatrix(true, true);
    it.position.copy(it.parent.worldToLocal(P.r.hand.getWorldPosition(V(0, 0, 0)).add(P.l.hand.getWorldPosition(V(0, 0, 0))).multiplyScalar(0.5))).add(V(0, [0.05, 0.13, 0.05][i], 0)); // (on his two palms, wherever they are: it floated over them, the critic, 2026-12-28)
    it.rotation.set(0, P.root.rotation.y + (i === 1 ? 0.25 * Math.sin(t * 20) : 0.9), 0);
    no = Math.max(no, span(k, 0.38, 0.44) * (1 - span(k, 0.8, 0.9)));
  });
  if (u > 0.25) { K.scroll.visible = no <= 0; K.r.g.rotation.set(-1.25, 0, -0.12); K.l.g.rotation.set(-1.25, 0, 0.12); }
  if (no > 0 && u > 0.25) { hands(K, V(-0.16 + 0.16 * Math.sin(t * 14), 1.5, 0.46), V(0.16 - 0.16 * Math.sin(t * 14), 1.35, 0.42)); K.body.rotation.y = 0.35 * no * Math.sin(t * 14); } // "no, no, no!": the arms crossed and opened
  return no;
}
const acting = (f, act) => { const g = (...a) => f(...a); g.act = act; return g; };

/** A rider crosses the square at a gallop behind the front row, and comes back while the people cheer. */
function ride({ group, C }, build) {
  const { g, step } = build(), dust = softCloud(group, 24, '#cbb594', 0.5), v = V(0, 0, 0);
  group.add(g);
  const f = (t, u) => {
    // three times: at the start, while he reads, and through the cheering
    const [a, b, way] = u < 0.31 ? [0.01, 0.29, 1] : u < 0.63 ? [0.34, 0.6, -1] : [0.66, 0.92, 1], k = span(u, a, b), back = u > 0.31;
    g.visible = k > 0 && k < 1;
    // in from the side before the dais, then round and past us, close by (the critic, 2026-12-24: only half a horse was seen, behind backs)
    const at = (q) => V(C.x + way * ((1 - q) ** 2 * -7.5 + 2 * q * (1 - q) * 1.6 + q * q * 2.0), 0, C.z + (1 - q) ** 2 * -0.1 + 2 * q * (1 - q) * -0.6 + q * q * -8.5); g.position.copy(at(k)); const d = at(Math.min(1, k + 0.02)).sub(at(Math.max(0, k - 0.02))); g.rotation.y = Math.atan2(d.x, d.z);
    step(t, u, back);
    for (let i = 0; i < 24; i++) { const w = (t * 1.3 + i / 24) % 1; v.set(g.position.x - Math.sin(g.rotation.y) * (0.9 + 2.0 * w), 0.12 + 0.55 * w, g.position.z - Math.cos(g.rotation.y) * (0.9 + 2.0 * w) + 0.35 * Math.sin(i * 2.4)); dust.put(i, v, 0.16 + 0.4 * w, g.visible ? 0.75 * (1 - w) : 0); } dust.end();
  };
  // whoever stands by the lane jumps back as it goes by, and the hats spin
  f.act = (t, u, cheer, { crowd, K }) => { for (const { P, base } of crowd) { const near = g.visible ? Math.max(0, 1 - Math.hypot(P.root.position.x - g.position.x, (P.root.position.z - g.position.z) * 0.7) / 2.2) : 0, k = ease(near), away = base.z > C.z ? 1 : -1; P.root.position.z = base.z + away * 0.3 * k; if (k > 0.05) { P.root.position.y = 0.22 * Math.sin(Math.PI * Math.min(1, k)); P.body.rotation.x = 0; hands(P, V(0.42, 1.85, 0.12), V(-0.42, 1.85, 0.12)); if (P.hat) { P.hat.userData.y0 ??= P.hat.position.y; P.hat.position.y = P.hat.userData.y0 + 0.45 * k; P.hat.rotation.y = t * 14 * k; } } } if (g.visible) { const a = Math.atan2(g.position.x - C.x, 1.6); K.body.rotation.y = -Math.max(-0.9, Math.min(0.9, a)) * -1 * Math.max(0, 1 - Math.abs(g.position.x - C.x) / 6); } };
  return f;
}

/** A painted board on an easel; with `after`, it turns over when the crier has read. */
function board({ add, front }, before, after = null) {
  if (typeof document === 'undefined') return () => {};
  const face = (draw) => { const c = document.createElement('canvas'); c.width = 512; c.height = 340; const g = c.getContext('2d'); g.fillStyle = '#efe0b8'; g.fillRect(0, 0, 512, 340); g.strokeStyle = '#8a5a2b'; g.lineWidth = 12; g.strokeRect(10, 10, 492, 320); draw(g); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return new THREE.MeshStandardMaterial({ map, roughness: 0.9 }); };
  const wood = paint('#6b4427'), turn = new THREE.Group(); turn.position.set(0, 0.96, 0); front.add(turn);
  add(boxGeo(1.62, 1.1, 0.05), wood, 0, 0, 0, turn);
  add(new THREE.PlaneGeometry(1.52, 1.0).rotateY(Math.PI), face(before), 0, 0, -0.03, turn); if (after) add(new THREE.PlaneGeometry(1.52, 1.0), face(after), 0, 0, 0.03, turn);
  for (const x of [-0.6, 0.6]) add(boxGeo(0.07, 1.5, 0.07), wood, x, 0.7, 0.09).rotation.x = -0.12;
  return (t, u) => { turn.rotation.y = after ? Math.PI * ease(clamp01((u - 0.5) / 0.08)) : 0; turn.rotation.z = 0.03 * Math.sin(t * 5) * (u < 0.3 ? 1 : 0.4); };
}

/** The show for a story, if it has one: placed in the lane before the dais. */
export function stageShow(kind, { group, M, C, seed, story, answer, model }) {
  const build = SHOWS[kind];
  if (!build) return null;
  const front = new THREE.Group(); front.position.set(C.x, 0, C.z - (kind === 'treasury' ? 0.2 : 0.05)); group.add(front);
  const add = (geo, mat, x, y, z, parent = front) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const f = build({ add, front, group, M, C, seed, story, answer, model });
  f.front = front;
  if (kind === 'decree' || (kind === 'riddle' && story.step !== 'answer')) { front.position.x -= 0.86; front.scale.setScalar(kind === 'decree' ? 1.02 : 0.82); } // (the board to one side: the middle is for who acts)
  return f;
}
