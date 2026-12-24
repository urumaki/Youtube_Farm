// The archery contest in the market square, over two quiet days (made again on 2026-12-24: the critic never saw an arrow hit).
// The heats: three named archers; two arrows are already in the straw when the third looses, trembling, and nails the marshal's hat to
// the bull's eye. The final: the rival hits the very middle; then the winner (the first of the cast) splits that arrow in two, and holds
// up the bow with the golden rosette on the chest. The camera flies behind the arrow that counts.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { cylGeo } from '../kit.js';
import { person, castPerson, stage, castTag, ease, clamp01 } from './common.js';
import { bareBack } from './fight.js';
import { reach } from './masterpiece.js';
import { softCloud } from './soft.js';

const CROWD = ['#c27a1d', '#3f7a8a', '#9b3a3c', '#6f7d4a', '#7a5b9d', '#a0522d', '#2f6b8a', '#b8862a', '#8a4a6e', '#4a7a4a'];
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a)), UP = V(0, 1, 0);
const LEN = 0.86, HY = 1.43, HZ = 0.2; // an arrow's length; the height of the aim and how far before the chest
const paint = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });

export function buildArchery({ story, M, buildings, seed }) {
  const st = stage(buildings);
  if (!st) return null;
  const { group } = st, heats = story.step === 'heats';
  group.visible = false;
  const X = st.square ? 1.2 : 0, Z0 = st.square ? -7.2 : -4.2, ZT = Z0 + 8.6, TY = 1.35; // the archers' line, the targets' plane (they shoot toward +z)
  const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const straw = paint('#d9b45c', 1), white = paint('#f3ead6'), red = paint('#b3261e'), gold = new THREE.MeshStandardMaterial({ color: '#ffcf40', roughness: 0.45, emissive: '#7a5200', emissiveIntensity: 0.45 }), ash = paint('#d8b98a'), dark = paint('#54371f');
  // the targets, a wall of straw behind them, pennants over it
  const lanes = (heats ? [0, 1, 2] : [0, 1]).map((k) => X - k * (heats ? 1.45 : 1.9));
  for (const x of lanes) {
    const r = heats ? 0.6 : 0.72;
    add(cylGeo(r + 0.1, r + 0.1, 0.3, 40).rotateX(Math.PI / 2), straw, x, TY, ZT + 0.16);
    [[r, red], [r * 0.76, white], [r * 0.52, red], [r * 0.27, gold]].forEach(([q, m], i) => add(cylGeo(q, q, 0.012, 40).rotateX(Math.PI / 2), m, x, TY, ZT - i * 0.008));
    for (const s of [-1, 1]) add(cylGeo(0.05, 0.05, 1.7, 8), dark, x + s * 0.45, 0.72, ZT + 0.36).rotation.z = s * 0.14;
  }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - (r > 1 ? 1 : 0); i++) add(new THREE.BoxGeometry(0.98, 0.52, 0.6), straw, X - 4.1 + i + (r % 2) * 0.35, 0.27 + r * 0.53, ZT + 1.1 + 0.05 * rand01(seed, 'bale', r, i));
  const flags = Array.from({ length: 17 }, (_, i) => { const k = i / 16; return add(new THREE.ConeGeometry(0.17, 0.4, 3).scale(1, 1, 0.12).rotateX(Math.PI), [red, white, gold, paint('#2b5fa8')][i % 4], X - 5 + 7.4 * k, 3.35 - 0.9 * Math.sin(k * Math.PI), ZT + 0.7); });
  for (const x of [X - 5.1, X + 2.5]) add(cylGeo(0.06, 0.07, 3.6, 8), dark, x, 1.8, ZT + 0.7);
  const lamp = new THREE.PointLight('#ffdcae', 11, 14, 1.2); group.add(lamp);
  const arrow = () => {
    const g = new THREE.Group(); // (its point at the origin, the shaft behind it along -z)
    add(cylGeo(0.017, 0.017, LEN, 8).rotateX(Math.PI / 2), ash, 0, 0, -LEN / 2, g); add(new THREE.ConeGeometry(0.035, 0.11, 8).rotateX(Math.PI / 2), paint('#4d5359', 0.4), 0, 0, -0.03, g);
    for (let k = 0; k < 3; k++) { const f = add(new THREE.PlaneGeometry(0.075, 0.2), new THREE.MeshStandardMaterial({ color: k ? '#f6efe0' : '#d23b2c', side: THREE.DoubleSide, roughness: 0.9 }), 0, 0, -LEN + 0.12, g); f.rotation.set(0, Math.PI / 2, 0); f.geometry.translate(0, 0.045, 0); f.rotation.set(-Math.PI / 2, 0, 0); f.geometry.rotateY(Math.PI / 2).rotateX(Math.PI / 2); f.rotation.set(0, 0, (k * Math.PI * 2) / 3); }
    group.add(g); return g;
  };
  // the archers: side on to the target, the bow hand toward it, chest to the camera's side
  const archers = lanes.map((x, k) => {
    const c = story.cast[k] || null, P = bareBack(castPerson(M, c ? JOBS[c.job]?.color || '#2f5a38' : '#2f5a38', c));
    P.root.position.set(x, 0, Z0); group.add(P.root);
    for (const g of P.r.hand.children) if (g.isGroup) g.visible = false;
    const bow = new THREE.Group(); P.root.add(bow);
    const arc = new THREE.TorusGeometry(0.8, 0.026, 8, 30, 1.72).rotateZ(Math.PI - 0.86).translate(0.8, 0, 0); // (its belly toward -x, the target)
    add(arc, dark, 0, 0, 0, bow); add(cylGeo(0.035, 0.035, 0.16, 10), paint('#8a2a22'), 0, 0, 0, bow);
    const tip = [1, -1].map((s) => V(0.8 - 0.8 * Math.cos(0.86), s * 0.8 * Math.sin(0.86), 0)), cord = tip.map(() => add(cylGeo(0.006, 0.006, 1, 5).translate(0, 0.5, 0), M.clothIvory, 0, 0, 0, bow));
    const A = { P, c, x, bow, arrow: arrow(), tip, cord };
    return A;
  });
  const tmp = V(0, 0, 0), dir = V(0, 0, 0);
  /** Archer `A` with the string drawn `k` (0..1), shaking by `shake`; `loose`: the string is let go. The arrow lies on it unless it flies. */
  function draw(A, k, { shake = 0, loose = false, held = true, lean = 0 } = {}) {
    const { P } = A; P.root.rotation.set(0, Math.PI / 2, 0); P.root.position.set(A.x, 0, Z0);
    P.legs[0].rotation.set(0, 0, -0.16); P.legs[1].rotation.set(0, 0, 0.16); P.body.rotation.set(0, -0.12 * k, 0.05 * lean);
    const y = HY + shake, bx = -0.74, nx = loose ? bx + 0.28 : lerp(bx + 0.28, 0.06, k);
    A.bow.position.set(bx, y, HZ); A.bow.rotation.set(0, 0, 0); A.bow.visible = true;
    reach(P, 'l', V(bx + 0.03, y, HZ)); reach(P, 'r', loose ? V(0.36, 1.5, 0.12) : V(nx + 0.03, y, HZ + 0.02));
    A.tip.forEach((q, i) => { const c = A.cord[i]; c.position.copy(q); dir.set(nx - bx, 0, 0).sub(q); c.scale.y = dir.length(); c.quaternion.setFromUnitVectors(UP, dir.normalize()); });
    if (held) { P.root.updateMatrix(); A.arrow.visible = true; A.arrow.position.set(nx - LEN, y, HZ).applyMatrix4(P.root.matrix); A.arrow.rotation.set(0, 0, 0); }
  }
  /** `A`'s arrow on its way, `f` 0..1, to `to`; it quivers for a moment (`since` seconds) once there. */
  function fly(A, f, to, since, t) {
    const a = A.arrow, x0 = A.x + HZ, z0 = Z0 + 0.8; a.visible = true;
    a.position.set(lerp(x0, to.x, f), lerp(HY, to.y, f) + 0.7 * f * (1 - f), lerp(z0, to.z, f));
    a.rotation.set(f < 1 ? -0.16 * (1 - 2 * f) : -0.05, 0, f < 1 ? t * 12 : 0);
    if (f >= 1) { const w = 0.1 * Math.exp(-since * 5) * Math.sin(since * 60); a.rotation.x += w; a.rotation.y = 0.05 + w * 0.6; }
  }
  // the people along both sides of the lanes
  const left = lanes.at(-1) - (heats ? 2.3 : 1.25), crowd = CROWD.map((col, i) => {
    const P = person(M, col), side = i % 2 ? 1 : -1, n = Math.floor(i / 2);
    P.root.position.set(side > 0 ? X + 1.35 + 0.2 * (n % 2) : left - 0.2 * (n % 2), 0, ZT - 0.9 - n * 1.15); P.root.rotation.y = side > 0 ? -Math.PI / 2 + 0.5 : Math.PI / 2 - 0.5; group.add(P.root);
    return { P, ph: rand01(seed, 'arch', i) * 6, ry: P.root.rotation.y, at: P.root.position.clone(), back: i < 6 ? V(X - 3.1 + i * 0.98, 0, Z0 - 1.5 - 0.35 * (i % 2)) : null }; // (back: round the winner, after the cut)
  });
  // the heats: the marshal with his pointer between the last two targets, and the hat he loses
  const hatOff = (() => {
    if (!heats) return null;
    const P = person(M, '#2b4f8a'), hat = new THREE.Group(); P.root.position.set(lanes[2] - 0.98, 0, ZT - 0.42); P.root.rotation.y = Math.PI - 0.35; group.add(P.root); if (P.hat) P.hat.visible = false;
    add(cylGeo(0.22, 0.25, 0.3, 24), red, 0, 0.13, 0, hat); add(cylGeo(0.38, 0.38, 0.035, 30), red, 0, 0, 0, hat); add(cylGeo(0.252, 0.256, 0.07, 24), gold, 0, 0.05, 0, hat); const f = add(new THREE.SphereGeometry(0.09, 12, 8).scale(0.45, 2.6, 1), white, 0.2, 0.33, 0, hat); f.rotation.z = -0.4;
    group.add(hat); return { P, hat };
  })();
  // the final: the two halves of the split arrow, splinters; the rosette on the winner
  const halves = heats ? [] : [-1, 1].map((s) => { const g = new THREE.Group(); add(cylGeo(0.013, 0.013, 0.62, 6).rotateX(Math.PI / 2), ash, 0, 0, -0.31, g); add(new THREE.PlaneGeometry(0.09, 0.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: s > 0 ? '#f6efe0' : '#2b5fa8', side: THREE.DoubleSide }), s * 0.04, 0, -0.52, g); g.visible = false; group.add(g); return g; });
  const chips = heats ? [] : Array.from({ length: 22 }, (_, i) => { const m = add(new THREE.BoxGeometry(0.018, 0.018, 0.1 + 0.1 * rand01(seed, 'chip', i)), ash, 0, 0, 0); m.visible = false; return m; });
  const rosette = new THREE.Group();
  add(cylGeo(0.14, 0.14, 0.04, 30).rotateX(Math.PI / 2), gold, 0, 0, 0, rosette); add(new THREE.TorusGeometry(0.14, 0.035, 8, 26), red, 0, 0, 0, rosette); for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.075, 0.26, 0.015), red, s * 0.05, -0.22, 0, rosette).rotation.z = s * 0.2;
  rosette.position.set(0.1, 0.66, 0.27); rosette.visible = false; if (!heats) archers[0].P.body.add(rosette);
  const dust = softCloud(group, 12, '#ead9a0', 0.55);
  const labels = archers.map(({ c }, k) => (c ? { ...castTag(c), k } : null)).filter(Boolean); for (const l of labels) l.sub0 = l.sub;
  // when things happen, in shares of the shot
  const H = { a: 0.1, b: 0.2, go: 0.4, hit: 0.54, near: 0.6 }, F = { go: 0.07, hit: 0.15, cut: 0.19, back: 0.33, shot: 0.57, split: 0.68, win: 0.8 };
  const last = lanes.at(-1), bull = V(X - 1.9, TY, ZT - 0.03);
  /** The camera behind archer `A`'s arrow at share `f` of its flight. */
  const chase = (A, f, to) => { const z = lerp(Z0 + 0.3, to.z - LEN, f); return { p: V(lerp(A.x + 0.75, to.x + 0.5, f), HY + 0.34 + 0.5 * f * (1 - f), z - lerp(1.6, 0.75, f)), l: V(to.x, TY + 0.1, z + 3) }; };
  const shoulder = (A, k) => ({ p: V(A.x + 1.05 - 0.15 * k, 1.85, Z0 - 2.6 + 0.3 * k), l: V(A.x - 0.2, 1.35, Z0 + 2.9) });
  function view(u) {
    if (heats) {
      const C = archers[2] || archers.at(-1);
      if (u < H.go) return shoulder(C, u / H.go);
      if (u < H.hit) return chase(C, span(u, H.go, H.hit), V(last, TY, ZT));
      const k = ease(span(u, H.hit, 1)); return { p: V(last - 0.15 - 0.3 * k, 1.7, ZT - 3.9 + 0.35 * k), l: V(last - 0.42, 1.36, ZT) };
    }
    const [A, B] = archers;
    if (u < F.go) return shoulder(B, 0);
    if (u < F.hit) return chase(B, span(u, F.go, F.hit), bull);
    if (u < F.cut + 0.13) { const k = span(u, F.hit, F.cut + 0.13); return { p: V(bull.x + 0.55, TY + 0.4, ZT - 1.85 - 0.35 * k), l: V(bull.x + 0.05, TY, ZT) }; }
    if (u < F.shot) { const k = span(u, F.back, F.shot); return { p: V(A.x + 1.95 - 0.35 * k, 1.62, Z0 + 1.35 - 0.2 * k), l: V(A.x - 0.1, 1.42, Z0 + 0.15) }; } // (the face, the hand at the cheek, the point toward us)
    if (u < F.split) return chase(A, span(u, F.shot, F.split), bull);
    if (u < F.win) { const k = span(u, F.split, F.win); return { p: V(bull.x + 0.62 - 0.15 * k, TY + 0.36, ZT - 1.75 - 0.2 * k), l: V(bull.x, TY, ZT) }; }
    const k = ease(span(u, F.win, 1)); return { p: V(A.x - 0.35 - 0.3 * k, 1.8, Z0 + 4.5 - 0.35 * k), l: V(A.x - 0.72, 1.42, Z0) };
  }
  return {
    group,
    labels,
    banner: heats ? 'Archery contest: the heats' : story.step === 'final' ? 'Archery contest: the final!' : 'Archery contest!',
    focus: st.toWorld(X - 0.8, 1.2, Z0 + 4),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => (heats ? [[H.a, 'straw'], [H.b, 'straw'], [H.hit, 'straw']] : [[F.hit, 'straw'], [F.split, 'straw']]).map(([u, k]) => [t0 + u * (t1 - t0), k]) },
    cam(u) { const { p, l } = view(clamp01(u)); return { pos: st.toWorld(p.x, p.y, p.z), look: st.toWorld(l.x, l.y, l.z) }; },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      const T = t1 - t0, u = clamp01((t - t0) / T), from = (x) => (u - x) * T; // (seconds since the share x)
      flags.forEach((f, i) => { f.rotation.x = 0.25 * Math.sin(t * 3 + i); });
      let cheer = 0, gasp = 0;
      const burst = (at, s) => { for (let i = 0; i < 12; i++) { const a = i * 2.4, q = clamp01(s / 0.7); tmp.set(at.x + Math.cos(a) * 0.4 * q, at.y + Math.sin(a) * 0.3 * q - 0.25 * q * q, at.z - 0.1 - 0.3 * q); dust.put(i, tmp, 0.08 + 0.16 * q, s >= 0 && s < 0.7 ? 1 - q : 0); } };
      if (heats) {
        const [A, B, C] = archers, pin = V(last, TY + 0.02, ZT - 0.02);
        for (const [K, hit, to] of [[A, H.a, V(lanes[0] + 0.1, TY + 0.08, ZT)], [B, H.b, V(lanes[1] - 0.2, TY + 0.22, ZT)]]) if (K) { const f = span(u, hit - 0.09, hit); draw(K, 1, { loose: f > 0, held: f <= 0 }); if (f > 0) fly(K, f, to, from(hit), t); if (from(hit) > 0.3) reach(K.P, 'r', V(0.3, 0.8, 0.2)); }
        if (C) {
          const f = span(u, H.go, H.hit), k = ease(span(u, 0.05, 0.28)), fear = 0.022 * Math.sin(t * 38) * (1 - f);
          draw(C, k, { shake: fear + 0.05 * Math.sin(t * 5) * (f ? 0 : 1), loose: f > 0, held: f <= 0, lean: 1.5 * k });
          if (f > 0) fly(C, f, V(pin.x, pin.y, pin.z), from(H.hit), t);
          // the hat goes with the arrow from the marshal's head into the straw
          const { P, hat } = hatOff, took = u > H.hit - 0.012, s = Math.max(0, from(H.hit)), hx = P.root.position.x, hz = P.root.position.z;
          if (!took) { hat.position.set(hx, 1.86, hz); hat.rotation.set(0, 0, 0); } else { const q = clamp01((u - H.hit + 0.012) / 0.012); hat.position.set(lerp(hx, pin.x, q), lerp(1.86, TY - 0.16, q), lerp(hz, ZT - 0.3, q)); hat.rotation.set(0.12, 0, 0.25 * Math.exp(-s * 4) * Math.sin(s * 34) + 0.12); }
          // he points at the score; then the hand goes to the bald head, he looks at the hat, at us, and his knees give
          const feel = ease(clamp01((s - 0.25) / 0.25)), look = ease(clamp01((s - 0.75) / 0.25)), sag = ease(clamp01((s - 1.35) / 0.4));
          P.root.rotation.y = Math.PI - 0.35 - 1.05 * look * (1 - sag); P.root.position.y = took ? 0.22 * Math.sin(Math.PI * clamp01(s / 0.3)) : 0; P.body.rotation.set(0.1 * sag, 0, 0.22 * sag * Math.sin(t * 9));
          if (took && s < 0.28) { reach(P, 'r', V(0.62, 1.6, 0.25)); reach(P, 'l', V(-0.62, 1.6, 0.25)); } else if (took) { reach(P, 'r', V(lerp(0.5, 0.14, feel), lerp(1.4, 1.95, feel), 0.16)); reach(P, 'l', V(-0.42, lerp(1.2, 0.95, feel), 0.2)); } else { reach(P, 'l', V(-0.55, 1.25 + 0.05 * Math.sin(t * 6), 0.12)); reach(P, 'r', V(0.36, 0.85, 0.12)); }
        }
        burst(V(last, TY, ZT), from(H.hit)); cheer = ease(span(u, H.hit + 0.04, H.hit + 0.12)); gasp = span(u, H.go - 0.05, H.go) * (1 - cheer);
        lamp.position.set(u < H.hit ? last + 1.4 : last - 0.2, 2.6, u < H.go ? Z0 - 1.2 : ZT - 2.4);
      } else {
        const [A, B] = archers, fB = span(u, F.go, F.hit), fA = span(u, F.shot, F.split), done = u >= F.split, win = u >= F.win;
        if (B) {
          draw(B, 1, { loose: fB > 0, held: fB <= 0 }); if (fB > 0) fly(B, fB, bull, from(F.hit), t);
          if (u > F.cut) { // he takes his bow; when his arrow is split, both hands go to his head
            const s = Math.max(0, from(F.win)), sad = win ? ease(clamp01(s / 0.3)) : 0; B.P.root.rotation.y = lerp(Math.PI / 2, 0.35, win ? 1 : ease(span(u, F.cut, F.cut + 0.06)));
            B.bow.visible = !win; reach(B.P, 'r', V(lerp(0.4, 0.2, sad), lerp(0.95, 1.86, sad), 0.16)); reach(B.P, 'l', V(lerp(-0.4, -0.2, sad), lerp(0.95, 1.86, sad), 0.16)); B.P.body.rotation.set(0.05, 0.35 * sad * Math.sin(t * 7), 0);
            if (B.bow.visible) { B.bow.position.set(-0.42, 0.95, 0.2); }
          }
        }
        if (!win) { draw(A, ease(span(u, F.back - 0.04, F.back + 0.13)), { loose: fA > 0, held: fA <= 0, shake: 0.006 * Math.sin(t * 9) }); if (fA > 0) fly(A, fA, V(bull.x, bull.y, bull.z - 0.02), from(F.split), t); }
        else {
          const s = from(F.win), up = ease(clamp01(s / 0.35)), b = Math.abs(Math.sin(t * 7)), P = A.P; fly(A, 1, bull, 9, t);
          P.root.rotation.y = 0.05; P.root.position.y = 0.16 * b * up; P.body.rotation.set(-0.08, 0.12 * Math.sin(t * 7), 0); for (const l of P.legs) l.rotation.set(0, 0, 0);
          reach(P, 'l', V(-0.4, lerp(1.2, 1.95, up), 0.12)); reach(P, 'r', V(0.42, lerp(1.0, 1.9, up), 0.12)); A.bow.position.set(-0.4, lerp(1.2, 1.97, up), 0.14); A.bow.rotation.set(0, 0, Math.PI / 2 + 0.25 * Math.sin(t * 7)); A.cord.forEach((c, i) => { const q = A.tip[i]; dir.set(0.28, 0, 0).sub(q); c.scale.y = dir.length(); c.quaternion.setFromUnitVectors(UP, dir.normalize()); });
        }
        rosette.visible = win;
        if (B) B.arrow.visible = !done;
        const s = from(F.split); halves.forEach((g, k) => { const q = 1 - Math.exp(-Math.max(0, s) * 9); g.visible = done; g.position.set(bull.x, bull.y, bull.z); g.rotation.set(0.04 + 0.1 * q, (k ? -1 : 1) * (0.1 + 0.42 * q + 0.08 * Math.exp(-s * 5) * Math.sin(s * 50)), 0); });
        chips.forEach((m, i) => { const r = (k) => rand01(seed, 'chipv', i, k) - 0.5; m.visible = s >= 0 && s < 1; m.position.set(bull.x + r(0) * 2.6 * s, bull.y + (r(1) * 2.4 + 1) * s - 3.2 * s * s, bull.z - 0.5 - (r(2) + 0.6) * s); m.rotation.set(s * 14 + i, s * 11, i); });
        burst(bull, u < F.shot ? from(F.hit) : from(F.split));
        cheer = win || (u > F.hit && u < F.back - 0.02) ? 1 : done ? ease(span(u, F.split + 0.03, F.split + 0.06)) : 0; gasp = u > F.back + 0.06 && u < F.split + 0.03 ? 1 : 0;
        lamp.position.set(win || u < F.go || (u > F.cut + 0.13 && u < F.shot) ? A.x + 0.9 : bull.x + 0.6, 2.7, win || (u > F.cut + 0.13 && u < F.shot) ? Z0 + 2.4 : u < F.go ? Z0 - 1 : ZT - 2.5);
      }
      dust.end();
      const round = !heats && u >= F.win;
      crowd.forEach(({ P, ph, ry, at, back }, i) => {
        P.root.position.copy(round && back ? back : at);
        const b = t * 8 + ph; P.body.rotation.set(gasp ? 0.12 : 0, 0, 0); P.root.rotation.y = round && back ? 0.1 * (2.5 - i) : ry; P.root.position.y = cheer * 0.13 * Math.abs(Math.sin(b));
        if (cheer) { P.r.g.rotation.set(-2.7 + 0.3 * Math.sin(b), 0, -0.2); P.l.g.rotation.set(i % 2 ? -2.6 : -1.2, 0, 0.2); } else if (gasp) { reach(P, 'r', V(0.12, 1.5, 0.3)); reach(P, 'l', V(-0.12, 1.5, 0.3)); } else { P.r.g.rotation.set(-0.3, 0, -0.1); P.l.g.rotation.set(-0.3, 0, 0.1); }
      });
      for (const l of labels) { const a = archers[l.k]; st.toWorld(0, 0, 0); l.pos.copy(a.P.root.position).setY(a.P.root.position.y + 2.35).applyMatrix4(group.matrix); l.sub = l.k === 0 && !heats && u >= F.win ? 'Winner!' : l.sub0; }
    },
  };
}
