// "Why was this knight blind when the lance hit him?" (src/sim/howto.js, episode 'helm'): the frog-mouthed helmet of the joust, what its slit
// sees when the rider leans and when he sits up, the lance that breaks on it, the screws that hold it to the chest.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { rig, nod } from '../work.js';
import { mount, gallop } from '../stories/joust.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tableSet, tellerSet, burst, rod, wood, talk, note } from './kit.js';
import { act, soldier, handIn, hills, castle } from './yard.js';

const plateM = () => new THREE.MeshStandardMaterial({ color: '#b9c0c7', roughness: 0.27, metalness: 0.9, envMapIntensity: 1.5, side: THREE.DoubleSide });
/**
 * The helmet about the middle of the head, the face toward +z, 1 = the radius of the skull: a flat low crown, and in front one plate that
 * rises from the chest like the prow of a ship and ends in a lip; between lip and crown the slit.
 */
export function frogHelm(parent, { bolts = false } = {}) {
  const g = group(parent), M1 = plateM(), dark = new THREE.MeshBasicMaterial({ color: '#0b0a0a' });
  const shell = (rows, a0, a1, n = 44) => { // rows [y, radius at the back, how far the front goes, half width]
    const pos = [], idx = []; for (const [y, bk, fr, w] of rows) for (let j = 0; j <= n; j++) { const a = lerp(a0, a1, j / n), s = Math.sin(a), c = Math.cos(a), prow = c > 0 ? Math.pow(c, 1.6) : 0; pos.push(w * s, y, c > 0 ? lerp(0.0, fr, prow) + 0.0 : bk * c); }
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return mesh(q, M1, g);
  };
  // the lower plate: neck, cheeks and prow, all round; its upper edge in front is the lip
  shell([[-2.3, 1.38, 1.85, 1.78], [-1.75, 1.05, 1.25, 1.22], [-1.2, 1.08, 1.28, 1.12], [-0.6, 1.16, 1.5, 1.14], [0.0, 1.2, 1.8, 1.17], [0.5, 1.2, 1.98, 1.16]], -Math.PI, Math.PI, 72);
  // the crown: a flat cap that starts a little behind and above the lip
  shell([[0.5, 1.2, 1.32, 1.12], [0.78, 1.18, 1.42, 1.1], [1.0, 1.02, 1.2, 0.95], [1.16, 0.7, 0.8, 0.64], [1.22, 0.02, 0.02, 0.02]], -Math.PI, Math.PI, 72);
  const hole = mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.1, 40), dark, g, 0, 0.5, 0.26); hole.scale.set(1, 1, 1.3); hole.castShadow = false; // the dark one sees through the slit
  const rim = std('#c9a03c', { roughness: 0.35, metalness: 0.8 }); // brass rivets
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.055, 10, 8), rim, g, s * 1.14 * Math.cos(0.15 + i * 0.08), 0.36 - 0.42 * i, 0.12 * Math.sin(i));
  mesh(cylGeo(0.03, 0.03, 2.6, 8), M1, g, 0, 1.3, 0).visible = false;
  if (bolts) shell([[-2.75, 1.62, 1.98, 1.95], [-2.3, 1.58, 1.95, 1.92], [-1.7, 1.46, 1.84, 1.74], [-1.25, 1.12, 1.36, 1.18]], -Math.PI, Math.PI, 72); // one plate down to the chest
  if (bolts) { for (const x of [-0.42, 0, 0.42]) { const b = group(g, x * 1.15, -1.98, 1.9 - Math.abs(x) * 0.42); b.rotation.y = x * 1.1; mesh(boxGeo(0.52, 0.44, 0.12), M1, b); mesh(cylGeo(0.15, 0.15, 0.2, 6).rotateX(Math.PI / 2), rim, b, 0, 0, 0.1); mesh(boxGeo(0.2, 0.035, 0.02), dark, b, 0, 0, 0.21); } mesh(boxGeo(0.6, 0.5, 0.12), M1, g, 0, -1.95, -1.18); }
  return g;
}

/** What the slit sees: a pale wedge from the eyes. */
function sight(parent) {
  const g = group(parent), s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(9, 1.15); s.lineTo(9, -0.55); s.closePath();
  const mat = new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }), m = mesh(new THREE.ShapeGeometry(s), mat, g); m.castShadow = m.receiveShadow = false;
  return { g, mat };
}

export function buildHelm({ M, teller }) {
  const lawn = new THREE.Group(); lawn.add(wood(M, { trees: Array.from({ length: 34 }, (_, i) => [-60 + i * 3.6 + 2 * rand01('hl', i), -26 - 12 * rand01('hl', i, 'z'), 6 + 4 * rand01('hl', i, 'h'), i % 3 ? 'oak' : 'fir']), r: 26, tufts: 700, key: 'helm', ground: '#7a9a48', clear: (x, z) => Math.abs(z) > 3 }));
  { const b = new Builder(); b.add('soil', boxGeo(90, 0.04, 5.2), 0, 0.0, 0); // the lane, the barrier, the tents
    for (let i = 0; i < 24; i++) { b.add('woodDark', boxGeo(0.14, 1.35, 0.14), -34.5 + i * 3, 0.67, -1.35); } b.add('clothIvory', boxGeo(70, 0.75, 0.06), 0, 0.9, -1.35); for (let i = 0; i < 18; i++) b.add(i % 2 ? 'clothRed' : 'clothBlue', boxGeo(1.9, 0.76, 0.08), -33 + i * 4, 0.9, -1.35); b.add('woodDark', boxGeo(70, 0.1, 0.16), 0, 1.34, -1.35); lawn.add(b.build(M)); }
  for (const [x, c] of [[-13, 'clothRed'], [-3, 'clothBlue'], [7, 'clothRed'], [16, 'clothBlue']]) { mesh(cylGeo(2.2, 2.3, 2.4, 18), M.clothIvory, lawn, x, 1.2, -13); mesh(new THREE.ConeGeometry(2.7, 2.2, 18), M[c], lawn, x, 3.5, -13); }
  const rider = (color, coat) => { const m = mount(M, color, coat), piv = group(m.R.body, 0, 0, 0), h = frogHelm(piv, { bolts: true }); m.R.body.children.forEach((c) => { if (c.isMesh && c.geometry.boundingBox === null) c.geometry.computeBoundingBox(); if (c.isMesh && c.geometry.boundingBox.min.y > 1.0 && c !== m.R.head) c.visible = false; }); m.R.head.visible = false; h.scale.setScalar(0.17); h.position.set(0, 1.06, 0.02); m.R.root.scale.x *= -1; lawn.add(m.h.g); return { ...m, helm: h }; }; // mirrored: the lance under his right arm, the shield on his left
  const A = rider('#2f4f9a', '#6b4226'), B = rider('#b0322a', '#9a9590'), eye = sight(lawn), splinters = burst(lawn, { at: V(0, 2.9, 0), n: 190, color: '#e9dcc0', size: 0.1, speed: 6, dir: V(-0.5, 0.7, 0.5), spread: 1.3, g: 6, life: 1.3, key: 'spl', geo: boxGeo(0.05, 0.34, 0.04) }), spark = burst(lawn, { at: V(0, 2.9, 0), n: 24, speed: 5, spread: 1.4, size: 0.05, key: 'spk', life: 0.35 });
  /** Rider R at x galloping toward dir (+1: to the right), leaning by `lean` radians (negative: thrown back). */
  const ride = (R, t, x, dir, { z = 0, lean = 0, amp = 0.6, lance = 0, ph = null } = {}) => { R.h.g.visible = true; R.h.g.rotation.y = dir * Math.PI / 2; gallop(R.h, ph ?? x * 1.6, amp); R.h.g.position.x = x; R.h.g.position.z = z; R.R.body.rotation.x = lean; R.lance.rotation.x = -lean + lance; R.lance.rotation.y = 0; };
  // where the eyes are, and where they look: 0.62 rad above what the body leans
  const look = (R, dir, lean, show) => { eye.g.visible = show > 0.01; eye.mat.opacity = 0.42 * show; lawn.updateWorldMatrix(true, true); const p = lawn.worldToLocal(R.helm.localToWorld(V(0, 0.5, 1.2))); eye.g.position.copy(p).add(V(0, 0, 0.3)); eye.g.rotation.set(0, 0, dir > 0 ? 0.62 - lean : Math.PI - 0.62 + lean); };
  const LEAN = 0.62;

  // ---- the helmet alone, as large as a barrel
  const T = tableSet(M, { power: 85 }), sl = T.set('slit'), big = frogHelm(group(sl, 0, 3.55, 0), {}); big.scale.setScalar(1.45); big.traverse((o) => { if (o.material?.metalness > 0.85) { o.material = o.material.clone(); o.material.roughness = 0.52; } }); const beam = sight(sl); beam.g.scale.setScalar(0.9); { const l = new THREE.PointLight('#ffe6c4', 6, 0, 2); l.position.set(-3, 5, 6); sl.add(l); }
  mesh(cylGeo(2.7, 2.85, 0.24, 40), M.woodDark, sl, 0, 0.12, 0); const pane = group(sl, 5.3, 8.2, -7.2); mesh(boxGeo(3.6, 3.6, 0.1), new THREE.MeshBasicMaterial({ color: '#8fc4ee' }), pane); for (const [x, y, r] of [[-0.6, -0.3, 0.5], [0, -0.1, 0.62], [0.6, -0.35, 0.45]]) mesh(new THREE.SphereGeometry(r, 16, 10).scale(1, 0.6, 0.1), new THREE.MeshBasicMaterial({ color: '#f6f8fa' }), pane, x, y, 0.08); for (const s of [-1, 1]) { mesh(boxGeo(0.3, 4.1, 0.4), M.wood, pane, s * 1.9, 0, 0.1); mesh(boxGeo(4.1, 0.3, 0.4), M.wood, pane, 0, s * 1.9, 0.1); } mesh(boxGeo(0.12, 3.6, 0.2), M.wood, pane, 0, 0, 0.12); mesh(boxGeo(3.6, 0.12, 0.2), M.wood, pane, 0, 0, 0.12); // a window: the sky
  // ---- the blow, very near: the helmet a man's height wide, the lance as thick as a post
  const C = new THREE.Group(); hills(C, { near: 1, y: -16, ground: '#7a9a48' }); for (let i = 0; i < 9; i++) { const r = 5 + 3 * rand01('ct', i); mesh(new THREE.IcosahedronGeometry(r, 1), std(i % 2 ? '#5f8a3a' : '#4f7a36', { roughness: 1 }), C, -34 + i * 8.5, -9 + 3 * rand01('ct', i, 'y'), -34 - 6 * rand01('ct', i, 'z')); } for (const [x, c] of [[-9, 'clothRed'], [9, 'clothBlue']]) { mesh(cylGeo(5, 5.2, 8, 24), M.clothIvory, C, x, -12, -24); mesh(new THREE.ConeGeometry(6.2, 6, 24), M[c], C, x, -5, -24); }
  const near = group(C), nh = frogHelm(near, { bolts: true }); nh.position.x = -0.9; nh.rotation.y = Math.PI / 2; { const cl = std('#2f4f9a', { roughness: 0.95 }); mesh(new THREE.LatheGeometry([[2.3, -9], [2.25, -5], [2.05, -3.2], [1.5, -2.2], [0.9, -1.8]].map(([x, y]) => new THREE.Vector2(x, y)), 40), cl, near, -0.9, 0, 0).scale.z = 1.25; for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(1.15, 26, 18).scale(1, 0.95, 1), plateM(), near, -0.9, -3.0, s * 2.5); }
  const iv = std('#e4d6b4', { roughness: 0.8 }), iron = new THREE.MeshStandardMaterial({ color: '#6b7178', roughness: 0.4, metalness: 0.8 }), coronel = (g) => { mesh(cylGeo(0.3, 0.24, 0.3, 20).rotateZ(Math.PI / 2), iron, g, 0.35, 0, 0); for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.2832; mesh(new THREE.ConeGeometry(0.1, 0.3, 10).rotateZ(Math.PI / 2), iron, g, 0.1, 0.18 * Math.cos(a), 0.18 * Math.sin(a)); } }, spiral = std('#b0322a', { roughness: 0.8 });
  const spear = group(C); coronel(spear); mesh(cylGeo(0.3, 0.2, 14, 22).rotateZ(Math.PI / 2 + Math.PI), iv, spear, 7.4, 0, 0); for (let i = 0; i < 9; i++) mesh(new THREE.TorusGeometry(0.215 + 0.0035 * i * 2, 0.045, 8, 26).rotateY(Math.PI / 2), spiral, spear, 1.4 + i * 1.3, 0, 0); // the crown of iron at the tip
  const stub = group(C); mesh(cylGeo(0.3, 0.25, 9, 22).rotateZ(Math.PI / 2 + Math.PI), iv, stub, 4.9, 0, 0); for (let i = 0; i < 12; i++) { const a = i * 2.4, m = mesh(new THREE.ConeGeometry(0.06, 0.7 + 0.9 * rand01('sb', i), 5).rotateZ(Math.PI / 2), iv, stub, 0.2, 0.15 * Math.cos(a), 0.15 * Math.sin(a)); m.rotation.z = 0.25 * Math.cos(a); } const ring = group(C); coronel(ring);
  const shards = Array.from({ length: 150 }, (_, i) => { const r = (k) => rand01('shd', i, k) * 2 - 1, big2 = i % 4 === 0, m = mesh(new THREE.ConeGeometry((big2 ? 0.075 : 0.035) * (1 + 0.4 * r('w')), (big2 ? 1.1 : 0.5) * (1 + 0.5 * r('l')), 4).rotateZ(Math.PI / 2), i % 3 ? iv : std('#c9b283', { roughness: 0.9 }), C), x = 0.7 + 3.2 * rand01('shd', i, 'x'), back = x < 1.8 && i % 2; return { m, p: V(x, 0.05 + 0.16 * r('y'), 0.16 * r('z')), v: V(back ? -3.2 + 1.2 * r('vx') : 1.6 * r('vx') - 0.3, back ? 2.3 + 0.9 * r('vy') : 0.6 + 3.6 * r('vy'), 3.0 * r('vz')), r: V(4 * r('a'), 4 * r('b'), 1.4 * r('c')) }; }), flash = burst(C, { at: V(0.7, 0, 0.4), n: 34, speed: 9, spread: 1.4, size: 0.11, key: 'fl2', life: 0.4 });
  // ---- the knight's room
  const S = tellerSet(M, teller, { dress(b, Z) { for (const x of [-1.9, -1.6]) b.add('wood', cylGeo(0.03, 0.05, 2.6, 8), x, 1.3, Z + 0.25); } });
  const onTable = frogHelm(S.g); onTable.scale.setScalar(0.17); const worn = frogHelm(S.P.body, { bolts: true }); worn.scale.setScalar(0.19); worn.position.set(0, 1.07, 0.02);
  const face = (k) => { worn.visible = k; onTable.visible = !k; S.P.hat.visible = S.P.head.visible = !k; };
  // ---- the street where somebody comes from behind
  const Kn = rig(M, '#2f4f9a'), foe = soldier(M, '#3d6a45'); Kn.hat.visible = false; Kn.head.visible = false; const kh = frogHelm(Kn.body, { bolts: true }); kh.scale.setScalar(0.19); kh.position.set(0, 1.07, 0.02); const sword = group(Kn.r.hand); mesh(boxGeo(0.05, 0.02, 0.9), M.iron, sword, 0, 0, 0.5); mesh(boxGeo(0.22, 0.04, 0.05), M.gold, sword, 0, 0, 0.08);
  const W = new THREE.Group(); hills(W, { near: 1, ground: '#7f8f55' }); castle(M, W, { x: 0, z: -17, w: 34, h: 6 }); W.add(Kn.root, foe.root); const blade = (P) => { const g = group(P.r.hand); mesh(boxGeo(0.04, 0.02, 0.8), M.iron, g, 0, 0, 0.45); mesh(boxGeo(0.2, 0.04, 0.05), M.woodDark, g, 0, 0, 0.08); }, men = [[-2.9, -3.2, '#7c3b30'], [-1.8, -3.2, '#3d6a45'], [2.2, -4.6, '#3d6a45'], [3.3, -4.6, '#7c3b30'], [-0.4, -7.2, '#7c3b30'], [0.7, -7.2, '#3d6a45']].map(([x, z, c], i) => { const P = soldier(M, c); blade(P); W.add(P.root); return { P, x, z, i }; }); for (let i = 0; i < 14; i++) { const a = group(W, -4 + 8 * rand01('wa', i), 0, -5 + 6 * rand01('wa', i, 'z')); mesh(cylGeo(0.012, 0.012, 0.6, 6), M.wood, a, 0, 0.28, 0); for (const r of [0, 1.57]) mesh(boxGeo(0.09, 0.14, 0.008), M.clothIvory, a, 0, 0.52, 0).rotation.y = r; a.rotation.set(0.35, rand01('wa', i, 'r') * 6, 0.2); } // men who fight, arrows in the ground
  const stick = rod(W, std('#b98a50'), 0.03, 10);
  // from inside the helmet: all dark but one slit, and what is in front of it
  const mask = group(lawn), black = new THREE.MeshBasicMaterial({ color: '#050403', side: THREE.DoubleSide }), rim = new THREE.MeshBasicMaterial({ color: '#2b2a2a', side: THREE.DoubleSide }), SLIT = 0.088;
  for (const s of [-1, 1]) { mesh(boxGeo(2, 1, 0.002), black, mask, 0, s * (0.5 + SLIT), 0.4).castShadow = false; mesh(boxGeo(2, 0.006, 0.03), rim, mask, 0, s * (SLIT + 0.003), 0.41).castShadow = false; }
  const clouds = group(lawn), cm = new THREE.MeshBasicMaterial({ color: '#f4f6f8', fog: false }); for (let i = 0; i < 6; i++) { const g = group(clouds, 40 + 2 * i, 36 + 7 * rand01('cl', i), -22 + 8.5 * i); for (let j = 0; j < 5; j++) mesh(new THREE.SphereGeometry(1.6 + 1.3 * rand01('cl', i, j), 14, 10).scale(1, 0.6, 1), cm, g, 0, 0.7 * rand01('cl', i, `y${j}`), -4 + 2 * j).castShadow = false; }
  const POV = { pos: V(), look: V() }, pov = (x, pitch, shake = 0, side = 1) => { const pos = V(x, 2.95 + shake, 0), look = pos.clone().add(V(10 * Math.cos(pitch), 10 * Math.sin(pitch), -side)); return { pos, look, fov: 36 }; };
  const inside = (c) => { mask.visible = true; mask.position.copy(c.pos); mask.lookAt(lawn.localToWorld(c.look.clone())); POV.pos.copy(c.pos); POV.look.copy(c.look); }, over = (h) => () => { const f = POV.look.clone().sub(POV.pos).normalize(), up = V(-f.y, f.x, 0).normalize(); return POV.pos.clone().addScaledVector(f, 5).addScaledVector(up, h); };
  const foe2 = (t, x) => { ride(B, t, x, -1, { z: -1.9, lean: 0.4, ph: t * 8 + 1, amp: 0.5 }); lawn.updateWorldMatrix(true, true); B.tip.scale.z = 1; B.tip.position.z = 0; const to = B.lance.parent.worldToLocal(lawn.localToWorld(POV.pos.clone().add(V(0, -0.25, -0.35)))).sub(B.lance.position).normalize(); B.lance.quaternion.setFromUnitVectors(V(0, 0, 1), to); }; // his lance points at us
  const hideAll = () => { mask.visible = false; A.h.g.visible = B.h.g.visible = Kn.root.visible = foe.root.visible = eye.g.visible = stick.m.visible = false; clouds.visible = false; splinters.at(-1); spark.at(-1); };
  const out = { group: lawn, indoor: 0, phase: 0.3, radius: 12 };
  return {
    ask: { flash: [{ of: 'hit', at: (l) => l.word('breaks'), before: 0.3, lasts: 1.35 }, { of: 'lift', at: (l) => l.word('up'), before: 1.05 }] }, // the blow; then through the slit: he comes, then only sky
    teller: S.shot({ update(t, u, line) { face(false); const p = ramp(u, 0.3, 0.42), f = ramp(u, line.word('where') - 0.04, line.word('where') + 0.06); onTable.position.set(-0.27, lerp(1.36, 1.42, p), 0.74); onTable.rotation.set(0, lerp(-0.9, 0.45, p) + 0.35 * Math.sin(t * 1.4) * f, 0); talk(S.P, t, { r: V(lerp(0.3, 0.44, f), lerp(1.0, 1.3, f), 0.45), l: V(-0.5, lerp(1.2, 1.26, p), 0.66) }); } }),
    slit: { group: T.g, radius: 9, cam: move(V(-1.6, 4.3, 14), V(0.4, 3.7, 0), V(0.4, 4.7, 16.5), V(1.5, 4.6, 0)),
      update(t, u, line) { T.show('slit', t); const up = line.word('sky') - 0.12; big.rotation.y = lerp(0.9, Math.PI / 2 - 0.12, ramp(u, 0.1, up)); beam.g.visible = u > up; beam.mat.opacity = 0.45 * ramp(u, up, up + 0.08); beam.g.position.set(1.9, 3.55 + 0.85, 0.3); beam.g.rotation.set(0, 0, 0.62); },
      notes: [note('The slit', () => sl.worldToLocal(big.localToWorld(V(0, 0.56, 1.75))), (l) => l.word('slit') - 0.03, (l) => l.word('sit')), note('Only the sky', V(1.0, 7.3, 0.6), (l) => l.word('sky') - 0.04, 1, { kind: 'bad', free: true })],
      hits: (l) => [[l.word('slit'), 'coins']] },
    lean: { ...out, cut() { return this.line.word('straight') - 0.05; }, eyes(u) { return pov(-1.5 + 2 * u, 0.02 * Math.sin(u * 40) - 0.01, 0.05 * Math.sin(u * 52), 0.8); },
      run(u) { return -13 + 23 * u; },
      cam(u) { if (u >= this.cut()) return this.eyes(u); const c = move(V(0.2, 2.8, 11.4), V(0.7, 2.35, 0), V(0.9, 2.6, 9.0), V(1.0, 2.25, 0))(u), x = this.run(u); c.pos.x += x; c.look.x += x; return c; },
      update(t, u, line) { hideAll(); if (u >= this.cut()) { inside(this.eyes(u)); foe2(t, lerp(27, 15, u)); return; } const k = ramp(u, line.word('leaning') - 0.12, line.word('leaning') + 0.06), lean = LEAN * k, x = this.run(u); ride(A, t, x, 1, { lean, ph: t * 8, amp: 0.45, lance: -0.9 * (1 - k) }); look(A, 1, lean, 1); },
      notes: [note('Now he sees', over(0.75), (l) => l.word('straight') + 0.03, 1, { kind: 'good', free: true })] },
    lift: { ...out, eyes(u) { const up = this.line.word('up'), k = ease(ramp(u, up - 0.03, up + 0.07)); return pov(0.5 + 2 * u, 0.78 * k + (0.02 + 0.012 * k) * Math.sin(u * 56) - 0.01, 0.05 * Math.sin(u * 52), Math.min(2.6, 0.82 * (14.5 / this.gap(u)) ** 1.25)); }, gap(u) { return lerp(14.5, 5.6, ramp(u, 0, this.line.word('up') + 0.02)); }, cam(u) { return this.eyes(u); },
      update(t, u, line, d) { hideAll(); inside(this.eyes(u)); clouds.visible = true; clouds.position.x = 2 * u; foe2(t, 0.5 + 2 * u + this.gap(u)); },
      notes: [note('Only the sky', over(0.75), (l) => l.word('nothing') - 0.03, 1, { kind: 'bad', free: true })] },
    hit: { group: C, indoor: 0, phase: 0.3, radius: 9, cam: move(V(1.6, 0.9, 15.5), V(0.2, -0.3, 0), V(0.6, 0.7, 12.0), V(-0.25, -0.1, 0)),
      update(t, u, line, d) { // very near, and slow from the blow on: the crown of the lance on the steel, then nothing but splinters
        const h = line.word('breaks'), s = (u - h) * d, q = s < 0 ? s : s < 0.12 ? s * 0.6 : 0.072 + (s - 0.12) * 0.21, kick = s < 0 ? 0 : Math.exp(-s * 0.55) * Math.min(1, s * 14); near.rotation.z = 0.02 * Math.sin(t * 9) + 0.17 * kick; near.position.x = -0.3 * kick;
        const HIT = V(0.6 - 0.36 * kick, -0.02, 0.0), broke = s > 0.07; spear.visible = !broke; spear.position.copy(HIT).add(V(Math.max(0, -s) * 16 - 0.1 * Math.max(0, s) , Math.max(0, -s) * 0.9, 0)); spear.scale.set(1, 1, 1); stub.visible = broke; stub.position.set(3.1 - 0.9 * q, 0.35 + 0.9 * q, 0); stub.rotation.z = 0.1 + 0.3 * q; ring.visible = broke; { const r = q * 2.6; ring.position.set(0.7 + 1.9 * r, -0.1 + 1.6 * r - 4 * r * r, 0.4 + 1.5 * r); ring.rotation.set(r * 6, 0, r * 9); } /* it bounces off and falls out of the picture */
        shards.forEach(({ m, p, v, r }) => { m.visible = broke; if (!broke) return; const z = q - 0.04; m.position.copy(p).addScaledVector(v, z).add(V(0, -2.2 * z * z, 0)); { const w = m.position, lat = 1 - Math.min(1, (w.z / 1.25) ** 2), sx = -0.9 + near.position.x + 2.05 * Math.sqrt(lat) * clamp01((1.5 - w.y) / 0.4); if (lat > 0 && w.x < sx) w.x = 2 * sx - w.x; } /* off the steel, never into it */ m.rotation.set(r.x * z, r.y * z, 0.3 * r.z * (z > 0 ? 1 : 0) + r.z * z * 3); const f = lerp(1, 0.0, clamp01((z - 0.95) / 0.35)); m.scale.setScalar(Math.max(0.01, f)); }); flash.at(s > 0 ? s * 0.6 : -1); },
      notes: [note('Only smooth steel', () => C.worldToLocal(near.localToWorld(V(0.2, -1.0, 1.2))), (l) => l.word('smooth') - 0.04, 1, { kind: 'good', down: true })],
      hits: (l) => [[l.word('breaks'), 'lance'], [Math.min(0.97, l.word('breaks') + 0.02), 'crash']] },
    fixed: S.shot({ cam: move(V(0.5, 1.5, 3.0), V(0, 1.32, 0), V(0.3, 1.45, 2.4), V(0, 1.32, 0)), name: null, update(t, u, line) { face(true); const tr = during(u, line.word('turn') - 0.06, 1.2, 0.05), w = Math.sin(t * 5) * 0.55 * tr; talk(S.P, t, { r: V(0.15, 0.98, 0.5).lerp(V(0.12, 1.2, 0.34), during(u, line.word('screwed') - 0.08, line.word('screwed') + 0.12)), turn: w, on: 0 }); S.P.head.rotation.x = 0; },
      notes: [note('Screwed on', () => S.g.worldToLocal(worn.localToWorld(V(0, -2.35, 1.8))), (l) => l.word('screwed') - 0.02, (l) => l.word('snap'), { kind: 'good', down: true })], hits: (l) => [[l.word('screwed'), 'chisel'], [l.word('chest'), 'chisel']] }),
    war: { ...out, group: W, cam: move(V(0.6, 1.9, 9.6), V(0.2, 1.35, 1.2), V(-0.2, 1.7, 8.2), V(0.1, 1.25, 1.2)),
      update(t, u, line, d) { // he looks for him to the left and to the right; the other keeps behind him and taps his helmet
        hideAll(); const go = line.word('behind'), a = Math.PI * 0.5 - 0.12 + 0.5 * Math.sin(u * d * 1.5), tap = Math.max(0, Math.sin((u - go) * d * 9)) * (u > go - 0.02 ? 1 : 0); act(Kn, t, { at: [0.35, 0, 1.4], yaw: a, r: V(0.4, 1.1, 0.4), l: V(-0.36, 1.0, 0.25), ph: u * d * 5, amp: 0.4, lean: 0.14 * tap }); nod(Kn, 0);
        const bx = 0.35 - 0.95 * Math.sin(a), bz = 1.4 - 0.95 * Math.cos(a); act(foe, t, { at: [bx, 0, bz], yaw: a, ph: u * d * 9, amp: 0.7, l: V(-0.26, 1.62 - 0.22 * tap, 0.4), look: -0.05 }); kh.rotation.x = 0.07 * tap; men.forEach(({ P, x, z, i }) => { const s = i % 2 ? -1 : 1, q = Math.sin(t * 6 + Math.floor(i / 2) * 1.7) * s; act(P, t, { at: [x + 0.06 * q, 0, z], yaw: s * Math.PI / 2, r: V(0.2, 1.15 + 0.4 * q, 0.42), l: V(-0.3, 1.1, 0.3), lean: 0.08 * q }); }); const H0 = handIn(foe, 'l', W), tipT = W.worldToLocal(kh.localToWorld(V(-0.35, 1.3, -0.5))).add(V(-0.12 * (1 - tap), 0.55 * (1 - tap), 0)); stick.m.visible = true; stick.set(H0.clone().lerp(tipT, -0.25), tipT); },
      hits: (l, d) => Array.from({ length: 5 }, (_, i) => [l.word('behind') + (0.17 + i * 0.7) / d, 'clang']).filter(([x]) => x < 0.97) },
    joke: S.shot({ update(t, u, line) { face(true); const k = during(u, line.word('idea') - 0.14, line.word('see') - 0.1, 0.06); talk(S.P, t, { r: V(lerp(0.36, 0.62, k), lerp(1.0, 1.3, k), lerp(0.42, 0.35, k)), l: V(-lerp(0.36, 0.62, k), lerp(1.0, 1.3, k), lerp(0.42, 0.35, k)), turn: 0.35 * Math.sin(t * 1.3) * (1 - k), on: 0 }); } }),
    end: S.end(() => { face(false); onTable.position.set(-0.42, 1.36, 0.66); onTable.rotation.set(0, 0.4, 0); }),
  };
}
