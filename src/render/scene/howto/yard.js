// What the outdoor episodes of "how it works" share (owner 2026-12-23): earth cut open like a cake, castle walls that can fall, people who
// walk, work and run, water one can look into. Each is a pure function of time, as in kit.js.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { rig, legIK, nod } from '../work.js';
import { reach } from '../stories/masterpiece.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, clamp01, ease, ramp, mesh, group, std, talk, puffs } from './kit.js';

/** A soldier of the other side: a plain tunic and an iron cap with a nose guard. */
export function soldier(M, color = '#7c3b30') {
  const P = rig(M, color);
  P.hat.visible = false;
  P.cap = group(P.body);
  mesh(new THREE.SphereGeometry(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1.05), M.iron, P.cap, 0, 1.06, 0);
  mesh(cylGeo(0.225, 0.225, 0.04, 20), M.iron, P.cap, 0, 1.07, 0); mesh(boxGeo(0.04, 0.13, 0.03), M.iron, P.cap, 0, 1.01, 0.2);
  return P;
}

/** A point for a hand, moved out to the coat when it is inside the body (owner 2026-12-28: no hand goes into the body); call when the body is posed. */
const clear = (P, side, p) => {
  P.root.updateWorldMatrix(true, true); const S = V(side === 'r' ? 0.3 : -0.3, 0.8, 0), q = P.body.worldToLocal(P.root.localToWorld(p.clone())), d = q.clone().sub(S); if (d.length() > 0.655) q.copy(S).add(d.setLength(0.655)); // (as far as the arm goes)
  const h = q.clone().sub(V(0, 1.04, 0)), R = lerp(0.33, 0.19, clamp01((q.y + 0.09) / 0.9)) - 0.01, k = Math.hypot(q.x, q.z);
  if (h.length() < 0.18) q.copy(h.lengthSq() < 1e-4 ? V(0, 0, 1) : h).setLength(0.18).add(V(0, 1.04, 0)); else if (q.y > -0.09 && q.y < 0.86 && k < R) { if (k < 0.02) q.z = R; else { q.x *= R / k; q.z *= R / k; } } else return p;
  return P.root.worldToLocal(P.body.localToWorld(q));
};
/**
 * Puts a person at `at` looking along `yaw` and moves them: ph the walk's phase (distance times 7), amp how long the steps are, dip the
 * knees bent, lean forward, r and l the hands (root frame; hanging and swinging if null), roll the whole body on its side.
 */
export function act(P, t, { at = [0, 0, 0], yaw = 0, ph = 0, amp = 0, r = null, l = null, lean = 0, dip = 0, roll = 0, pitch = 0, look = 0, turn = 0, held = false } = {}) {
  P.root.visible = true;
  P.root.position.set(...at); P.root.rotation.set(pitch, yaw, roll, 'YXZ');
  const s = amp * Math.sin(ph), breath = 0.012 * Math.sin(t * 2.1 + at[0]);
  P.body.position.set(0, 0.61 - dip + 0.03 * amp * Math.abs(Math.cos(ph)), 0);
  P.body.rotation.set(0.03 + lean + breath, turn, 0);
  legIK(P, [[-0.1, 0.24 * s], [0.1, -0.24 * s]]);
  nod(P, look);
  if (P.cap) { P.cap.rotation.x = look; P.cap.position.set(0, 1.04 * (1 - Math.cos(look)), -1.04 * Math.sin(look)); }
  reach(P, 'r', r ? (held ? r : clear(P, 'r', r)) : V(0.37, 0.85, 0.1 - 0.2 * s)); reach(P, 'l', l ? (held ? l : clear(P, 'l', l)) : V(-0.37, 0.85, 0.1 + 0.2 * s));
}

/** Where a hand of P is, in the frame of `g`. */
export const handIn = (P, side, g) => { P.root.updateWorldMatrix(true, true); g.updateWorldMatrix(true, false); return g.worldToLocal(P[side].hand.getWorldPosition(V())); };

/**
 * Ground cut open in the plane z = 0: `outline` [[x, y], ...] is its upper edge from left to right, `bottom` how deep it goes; `hole` [[x, y], ...]
 * a gallery cut into the front `deep` metres only. Grass lies on the flat parts of the edge at y 0.
 */
export function earth(M, parent, { outline, bottom = -10, hole = null, deep = 1.8, back = 18, key = 'earth', grass = '#6f8f42' }) {
  const g = group(parent), soil = std('#6b4c33', { roughness: 1 }), inner = std('#4a3322', { roughness: 1 });
  const shape = (withHole) => { const s = new THREE.Shape(); s.moveTo(outline[0][0], bottom); outline.forEach(([x, y]) => s.lineTo(x, y)); s.lineTo(outline.at(-1)[0], bottom); s.closePath(); if (withHole && hole) { const h = new THREE.Path(); hole.forEach(([x, y], i) => (i ? h.lineTo(x, y) : h.moveTo(x, y))); h.closePath(); s.holes.push(h); } return s; };
  mesh(new THREE.ExtrudeGeometry(shape(true), { depth: deep, bevelEnabled: false }).translate(0, 0, -deep), [soil, inner], g);
  mesh(new THREE.ExtrudeGeometry(shape(false), { depth: back - deep, bevelEnabled: false }).translate(0, 0, -back), [inner, inner], g);
  const turf = std(grass, { roughness: 1 });
  for (let i = 1; i < outline.length; i++) { const [a, ya] = outline[i - 1], [b, yb] = outline[i]; if (ya === 0 && yb === 0) mesh(boxGeo(b - a, 0.22, back + 0.06), turf, g, (a + b) / 2, -0.09, -back / 2 + 0.03); }
  // stones and darker bands in the cut face
  const x0 = outline[0][0], x1 = outline.at(-1)[0], stone = std('#8d8171', { roughness: 1 }), inside = (x, y) => { const p = outline.findIndex(([ox]) => ox > x), [a, ya] = outline[Math.max(0, p - 1)], [b, yb] = outline[Math.max(1, p)], top = lerp(ya, yb, clamp01((x - a) / Math.max(1e-6, b - a))); if (y > top - 0.45) return false; if (!hole) return true; const hx = hole.map((q) => q[0]), hy = hole.map((q) => q[1]); return !(x > Math.min(...hx) - 0.3 && x < Math.max(...hx) + 0.3 && y > Math.min(...hy) - 0.3 && y < Math.max(...hy) + 0.3); };
  for (let i = 0; i < 90; i++) { const x = lerp(x0, x1, rand01(key, i, 'x')), y = lerp(bottom, 0, rand01(key, i, 'y')), r = 0.07 + 0.16 * rand01(key, i, 'r'); if (inside(x, y)) mesh(new THREE.SphereGeometry(r, 7, 5).scale(1.4, 0.9, 0.5), stone, g, x, y, 0.0); }
  return g;
}

/** A castle wall of loose blocks, `nx` by `ny`, that stands at (x, z) with its foot at y: fall(k) with k 0 standing .. 1 down in a heap; its merlons are blocks too. */
export function blockWall(M, parent, { x = 0, y = 0, z = 0, nx = 5, ny = 6, w = 0.9, h = 0.62, d = 1.3, key = 'wall', dir = 0, sink = 0, pit = 0, along = 'x' }) {
  const g = group(parent, x, y, z), mats = ['#a39a88', '#978d7a', '#aba28f', '#8f8572'].map((c) => std(c, { roughness: 0.95 })), list = [];
  if (along === 'z') g.rotation.y = Math.PI / 2;
  for (let j = 0; j <= ny; j++) for (let i = 0; i < nx + (j % 2 && j < ny ? 1 : 0); i++) {
    if (j === ny && i % 2) continue; // the merlons
    const half = j % 2 && j < ny && (i === 0 || i === nx), px = j % 2 && j < ny ? (i - nx / 2) * w + (i === 0 ? w / 4 : i === nx ? -w / 4 : 0) : (i - (nx - 1) / 2) * w, m = mesh(boxGeo((half ? w / 2 : w) - 0.02, h - 0.02, d), mats[(i * 3 + j * 5) % 4], g);
    const r = (k) => rand01(key, i, j, k) * 2 - 1, n = list.length, up = Math.floor(n / 4); list.push({ m, p: V(px, (j + 0.5) * h, 0), q: pit ? V((-1.65 + 1.1 * (n % 4) + 0.25 * r('x')) * (1 - 0.1 * up), 0.28 - pit + 0.47 * up + 0.06 * r('y'), 0.15 * r('z') - 0.12) /* heaped in the hole, four to a layer */ : V(px * 1.25 + dir * (0.6 + 0.35 * j) + 0.5 * r('x'), 0.28 + 0.2 * Math.max(0, j - 3) * (0.5 + 0.5 * Math.abs(r('y'))) - sink, 0.5 * r('z') + 0.25 * (j - ny / 2) * r('w')), rot: V(1.4 * r('a'), 1.2 * r('b'), 1.6 * r('c') - dir * 0.4), o: 0.05 * j + 0.05 * rand01(key, i, j) });
  }
  return { g, list, h: ny * h, fall(k) { for (const { m, p, q, rot, o } of list) { const f = clamp01((k - o * 0.6) / 0.62), e = f * f; m.position.set(lerp(p.x, q.x, f), lerp(p.y, q.y, e) + 0.18 * Math.sin(Math.PI * clamp01((k - o * 0.6 - 0.62) / 0.2)), lerp(p.z, q.z, f)); m.rotation.set(rot.x * f, rot.y * f, rot.z * f); } } };
}

/** A piece of castle: a wall with battlements and a wall-walk, a round tower at one end if `tower`. Its foot at y 0, its face toward `face` (-1: -x, or +z when `front`). */
export function castle(M, parent, { x = 0, z = 0, w = 12, h = 6, d = 1.4, tower = null, gate = false, ry = 0 }) {
  const g = group(parent, x, 0, z), b = new Builder();
  g.rotation.y = ry; // its long side along x, its face toward +z
  if (gate) { const gw = 1.5, gh = 2.7; for (const s of [-1, 1]) b.add('stone', boxGeo((w - 2 * gw) / 2, h, d), s * (gw + (w - 2 * gw) / 4), h / 2, 0); b.add('stone', boxGeo(2 * gw, h - gh, d), 0, gh + (h - gh) / 2, 0); } else b.add('stone', boxGeo(w, h, d), 0, h / 2, 0);
  for (let i = 0; i < Math.floor(w / 1.3); i++) b.add('stone', boxGeo(0.8, 0.8, 0.35), -w / 2 + 0.6 + i * 1.3, h + 0.4, d / 2 - 0.17);
  b.add('stoneDark', boxGeo(w, 0.16, d + 0.16), 0, h - 0.25, 0);
  if (tower !== null) { b.add('stone', cylGeo(1.7, 1.85, h + 2.2, 28), tower, (h + 2.2) / 2, 0); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.add('stone', boxGeo(0.5, 0.75, 0.35), tower + 1.55 * Math.sin(a), h + 2.55, 1.55 * Math.cos(a), a); } b.add('woodDark', boxGeo(0.22, 0.9, 0.1), tower, h * 0.62, 1.78); }
  g.add(b.build(M));
  return g;
}

/** Water one looks into from the side: a clear body with a brighter skin; level(y) sets its top, wobble with t. */
export function pool(parent, { x0, x1, y0, y1, z0, z1, color = '#3f86a6', opacity = 0.62 }) {
  const mat = new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.12, metalness: 0.05, depthWrite: false }), skin = new THREE.MeshStandardMaterial({ color: '#8fc4d8', transparent: true, opacity: 0.85, roughness: 0.08 });
  const g = group(parent), body = mesh(new THREE.BoxGeometry(1, 1, 1), mat, g), top = mesh(new THREE.BoxGeometry(1, 0.05, 1), skin, g); body.castShadow = top.castShadow = false; body.renderOrder = 2;
  return { g, mat, level(y, t = 0, a = x0, b = x1) { const h = Math.max(0.001, y - y0); g.visible = y > y0 + 0.01 && b > a + 0.01; body.scale.set(b - a, h, z1 - z0); body.position.set((a + b) / 2, y0 + h / 2, (z0 + z1) / 2); top.scale.set(b - a, 1, z1 - z0); top.position.set((a + b) / 2, y + 0.012 * Math.sin(t * 2.6), (z0 + z1) / 2); top.rotation.z = 0.004 * Math.sin(t * 1.9); }, at(t) { this.level(y1, t); } };
}

/** Things thrown up by something that falls in water at `at`: drops(s) with s seconds after the splash. */
export function splash(parent, at, { n = 26, size = 0.09, high = 3.2, wide = 1.5, color = '#d3ecf5', key = 'splash' } = {}) {
  const mat = std(color, { roughness: 0.1, transparent: true, opacity: 0.9 }), geo = new THREE.SphereGeometry(1, 8, 6), ms = Array.from({ length: n }, (_, i) => { const m = mesh(geo, mat, parent); m.castShadow = false; return m; });
  return (s) => ms.forEach((m, i) => { const a = 6.28 * rand01(key, i), v = high * (0.45 + 0.55 * rand01(key, i, 'v')), w = wide * rand01(key, i, 'w'), y = v * s - 4.9 * s * s; m.visible = s > 0 && y > -0.05; if (m.visible) { m.position.set(at.x + Math.cos(a) * w * s, at.y + y, at.z + Math.sin(a) * w * s); m.scale.setScalar(size * (0.5 + rand01(key, i, 's'))); } });
}

/** A stream that falls from `a` to the ground at y `floor`: at(t, k) k 0 nothing .. 1 all the way down; `tail` 0..1 cuts it off from above. */
export function pour(parent, { a, floor = 0, r = 0.16, color = '#bfe3f0', opacity = 0.85, spread = 0.5, n = 70, key = 'pour', grain = 0.07, glow = null }) {
  const g = group(parent), geo = new THREE.SphereGeometry(1, 7, 5), mat = glow ? std(color, { emissive: new THREE.Color(glow), emissiveIntensity: 0.55, roughness: 1 }) : std(color, { transparent: true, opacity, roughness: 0.15 }), ms = Array.from({ length: n }, () => { const m = mesh(geo, mat, g); m.castShadow = false; return m; });
  const T = Math.sqrt((2 * (a.y - floor)) / 9.8), colM = mat.clone(), col = mesh(cylGeo(r * 0.55, r * 1.0, 1, 14, 6).translate(0, -0.5, 0), colM, g); colM.transparent = true; colM.opacity = glow ? 0.92 : 0.62; col.castShadow = false; const nose = mesh(new THREE.SphereGeometry(1, 14, 10), colM, g); nose.castShadow = false; // the body of the stream, its rounded front end, and its drops
  return { g, T, at(t, on, off = 1e9) { // seconds since the pouring began and since it stopped
    const y0 = a.y - 4.9 * Math.max(0, t - off) ** 2, y1 = Math.max(floor, a.y - 4.9 * Math.max(0, t) ** 2); col.visible = t > 0.02 && y0 - y1 > 0.05; col.position.set(a.x, y0, a.z); col.scale.set(1 + 0.06 * Math.sin(t * 31), Math.max(0.01, y0 - y1), 1 + 0.06 * Math.cos(t * 27)); col.rotation.x = -0.05; { const w = r * lerp(0.55, 1, clamp01((a.y - y1) / Math.max(0.1, a.y - floor))); nose.visible = col.visible && y1 > floor + 0.01; nose.position.set(a.x, y1, a.z + 0.05 * (y0 - y1)); nose.scale.set(w * 0.98, w * 1.8, w * 0.98); }
    ms.forEach((m, i) => { const phase = ((i + rand01(key, i)) / n) * T, s = ((t + phase) % T + T) % T, born = t - s; m.visible = t > 0 && born >= 0 && born <= off - 0; if (!m.visible) return; const q = 6.28 * rand01(key, i, 'a'), d = r * Math.sqrt(rand01(key, i, 'd')) * (1 + spread * s * 2.4); m.position.set(a.x + Math.cos(q) * d, a.y - 4.9 * s * s, a.z + Math.sin(q) * d + 0.35 * s); m.scale.set(grain, grain * (1 + 2.6 * s), grain).multiplyScalar(0.7 + 0.7 * rand01(key, i, 's')); });
  } };
}

/** Dust that bursts out and settles: at(s) seconds after the blow. */
export function dustCloud(parent, at, { size = 0.9, r = 1.6, key = 'dust', color = '#cbbfa8', last = 2.2, rise = 1.6 } = {}) {
  const p = puffs(parent, { at, n: 26, r, size, rise, color, opacity: 0.42, speed: 0.38, key });
  return (s, t = s) => p.at(t, s > 0 && s < last ? Math.min(1, s * 6) * (1 - s / last) * 1.5 : 0);
}

/** Open country for a set outdoors: hills far off under the haze (the sky is the kingdom's). */
export function hills(parent, { ground = '#7d9a4a', y = 0, near = 0 } = {}) {
  const g = group(parent, 0, y, 0), mat = std(ground, { roughness: 1 }), far = std('#8aa564', { roughness: 1 });
  if (near) { const f = mesh(new THREE.CircleGeometry(600, 48).rotateX(-Math.PI / 2), mat, g); f.castShadow = false; }
  for (let i = 0; i < 9; i++) { const m = mesh(new THREE.SphereGeometry(1, 24, 12), i % 2 ? mat : far, g, -110 + i * 28, -3, -95 - 22 * (i % 3)); m.scale.set(34 + 8 * (i % 4), 9 + 4 * ((i * 5) % 3), 20); m.castShadow = false; }
  return g;
}
export { talk, ease, ramp };
