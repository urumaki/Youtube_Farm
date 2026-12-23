// "Why was this knight blind when the lance hit him?" (src/sim/howto.js, episode 'helm'): the frog-mouthed helmet of the joust, what its slit
// sees when the rider leans and when he sits up, the lance that breaks on it, the screws that hold it to the chest.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { rig, nod } from '../work.js';
import { mount, gallop } from '../stories/joust.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tableSet, tellerSet, burst, wood, talk, note } from './kit.js';
import { act, soldier } from './yard.js';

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
  shell([[-2.1, 1.15, 1.55, 1.5], [-1.75, 1.05, 1.25, 1.22], [-1.2, 1.08, 1.28, 1.12], [-0.6, 1.16, 1.5, 1.14], [0.0, 1.2, 1.8, 1.17], [0.5, 1.2, 1.98, 1.16]], -Math.PI, Math.PI, 72);
  // the crown: a flat cap that starts a little behind and above the lip
  shell([[0.5, 1.2, 1.32, 1.12], [0.78, 1.18, 1.42, 1.1], [1.0, 1.02, 1.2, 0.95], [1.16, 0.7, 0.8, 0.64], [1.22, 0.02, 0.02, 0.02]], -Math.PI, Math.PI, 72);
  const hole = mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.1, 40), dark, g, 0, 0.5, 0.1); hole.scale.set(1, 1, 1.3); hole.castShadow = false; // the dark one sees through the slit
  const rim = std('#c9a03c', { roughness: 0.35, metalness: 0.8 }); // brass rivets
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.055, 10, 8), rim, g, s * 1.14 * Math.cos(0.15 + i * 0.08), 0.36 - 0.42 * i, 0.12 * Math.sin(i));
  mesh(cylGeo(0.03, 0.03, 2.6, 8), M1, g, 0, 1.3, 0).visible = false;
  if (bolts) { for (const x of [-0.42, 0, 0.42]) { const b = group(g, x, -1.95, 1.52 - Math.abs(x) * 0.5); mesh(cylGeo(0.13, 0.13, 0.2, 6).rotateX(Math.PI / 2), rim, b); } mesh(boxGeo(1.3, 0.42, 0.12), M1, g, 0, -1.95, 1.38); mesh(boxGeo(0.6, 0.5, 0.12), M1, g, 0, -1.95, -1.18); }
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
  const rider = (color, coat) => { const m = mount(M, color, coat), piv = group(m.R.body, 0, 0, 0), h = frogHelm(piv, { bolts: true }); m.R.body.children.forEach((c) => { if (c.isMesh && c.geometry.boundingBox === null) c.geometry.computeBoundingBox(); if (c.isMesh && c.geometry.boundingBox.min.y > 1.0 && c !== m.R.head) c.visible = false; }); m.R.head.visible = false; h.scale.setScalar(0.17); h.position.set(0, 1.06, 0.02); lawn.add(m.h.g); return { ...m, helm: h }; };
  const A = rider('#b0322a', '#6b4226'), B = rider('#2f4f9a', '#9a9590'), eye = sight(lawn), splinters = burst(lawn, { at: V(0, 2.9, 0), n: 190, color: '#e9dcc0', size: 0.1, speed: 6, dir: V(-0.5, 0.7, 0.5), spread: 1.3, g: 6, life: 1.3, key: 'spl', geo: boxGeo(0.05, 0.34, 0.04) }), spark = burst(lawn, { at: V(0, 2.9, 0), n: 24, speed: 5, spread: 1.4, size: 0.05, key: 'spk', life: 0.35 });
  /** Rider R at x galloping toward dir (+1: to the right), leaning by `lean` radians (negative: thrown back). */
  const ride = (R, t, x, dir, { z = 0, lean = 0, amp = 0.6, lance = 0, ph = null } = {}) => { R.h.g.visible = true; R.h.g.rotation.y = dir * Math.PI / 2; gallop(R.h, ph ?? x * 1.6, amp); R.h.g.position.x = x; R.h.g.position.z = z; R.R.body.rotation.x = lean; R.lance.rotation.x = -lean + lance; R.lance.rotation.y = 0; };
  // where the eyes are, and where they look: 0.62 rad above what the body leans
  const look = (R, dir, lean, show) => { eye.g.visible = show > 0.01; eye.mat.opacity = 0.42 * show; lawn.updateWorldMatrix(true, true); const p = lawn.worldToLocal(R.helm.localToWorld(V(0, 0.5, 1.2))); eye.g.position.copy(p).add(V(0, 0, 0.3)); eye.g.rotation.set(0, 0, dir > 0 ? 0.62 - lean : Math.PI - 0.62 + lean); };
  const LEAN = 0.62;

  // ---- the helmet alone, as large as a barrel
  const T = tableSet(M, { power: 330 }), sl = T.set('slit'), big = frogHelm(group(sl, 0, 2.95, 0), {}); big.scale.setScalar(1.45); const beam = sight(sl); beam.g.scale.setScalar(0.9); { const l = new THREE.PointLight('#ffe6c4', 40, 0, 2); l.position.set(-3, 5, 6); sl.add(l); }
  mesh(cylGeo(1.9, 2.1, 0.3, 32), M.woodDark, sl, 0, 0.14, 0);
  // ---- the knight's room
  const S = tellerSet(M, teller, { dress(b, Z) { for (const x of [-1.9, -1.6]) b.add('wood', cylGeo(0.03, 0.05, 2.6, 8), x, 1.3, Z + 0.25); } });
  const onTable = frogHelm(S.g); onTable.scale.setScalar(0.17); const worn = frogHelm(S.P.body, { bolts: true }); worn.scale.setScalar(0.19); worn.position.set(0, 1.07, 0.02);
  const face = (k) => { worn.visible = k; onTable.visible = !k; S.P.hat.visible = S.P.head.visible = !k; };
  // ---- the street where somebody comes from behind
  const Kn = rig(M, '#b0322a'), foe = soldier(M, '#3d6a45'); lawn.add(Kn.root, foe.root); Kn.hat.visible = false; Kn.head.visible = false; const kh = frogHelm(Kn.body, { bolts: true }); kh.scale.setScalar(0.19); kh.position.set(0, 1.07, 0.02); const sword = group(Kn.r.hand); mesh(boxGeo(0.05, 0.02, 0.9), M.iron, sword, 0, 0, 0.5); mesh(boxGeo(0.22, 0.04, 0.05), M.gold, sword, 0, 0, 0.08);
  const stick = group(foe.r.hand); mesh(cylGeo(0.02, 0.025, 1.1, 8).rotateX(Math.PI / 2), M.wood, stick, 0, 0, 0.45);
  // from inside the helmet: all dark but one slit, and what is in front of it
  const mask = group(lawn), black = new THREE.MeshBasicMaterial({ color: '#050403', side: THREE.DoubleSide }), rim = new THREE.MeshBasicMaterial({ color: '#2b2a2a', side: THREE.DoubleSide }), SLIT = 0.034;
  for (const s of [-1, 1]) { mesh(boxGeo(2, 1, 0.002), black, mask, 0, s * (0.5 + SLIT), 0.4).castShadow = false; mesh(boxGeo(2, 0.006, 0.03), rim, mask, 0, s * (SLIT + 0.003), 0.41).castShadow = false; }
  const POV = { pos: V(), look: V() }, pov = (x, pitch, shake = 0) => { const pos = V(x, 2.95 + shake, 0), look = pos.clone().add(V(10 * Math.cos(pitch), 10 * Math.sin(pitch), -1.0)); return { pos, look, fov: 42 }; };
  const inside = (c) => { mask.visible = true; mask.position.copy(c.pos); mask.lookAt(lawn.localToWorld(c.look.clone())); POV.pos.copy(c.pos); POV.look.copy(c.look); }, over = (h) => () => { const f = POV.look.clone().sub(POV.pos).normalize(), up = V(-f.y, f.x, 0).normalize(); return POV.pos.clone().addScaledVector(f, 5).addScaledVector(up, h); };
  const hideAll = () => { mask.visible = false; A.h.g.visible = B.h.g.visible = Kn.root.visible = foe.root.visible = eye.g.visible = false; splinters.at(-1); spark.at(-1); };
  const out = { group: lawn, indoor: 0, phase: 0.3, radius: 12 };
  return {
    ask: { flash: [{ of: 'lift', at: (l) => l.word('up'), before: 1.35, lasts: 1.9 }, { of: 'hit', at: (l) => l.word('breaks'), before: 0.25 }] }, // through the slit: he comes, then only sky, then the blow
    teller: S.shot({ update(t, u, line) { face(false); const p = ramp(u, 0.3, 0.42), f = ramp(u, line.word('where') - 0.04, line.word('where') + 0.06); onTable.position.set(-0.27, lerp(1.36, 1.42, p), 0.74); onTable.rotation.set(0, lerp(-0.9, 0.45, p) + 0.35 * Math.sin(t * 1.4) * f, 0); talk(S.P, t, { r: V(lerp(0.3, 0.44, f), lerp(1.0, 1.3, f), 0.45), l: V(-0.5, lerp(1.2, 1.26, p), 0.66) }); } }),
    slit: { group: T.g, radius: 9, cam: move(V(-1.6, 3.9, 12.5), V(0.4, 3.4, 0), V(0.4, 4.3, 14.5), V(1.5, 4.5, 0)),
      update(t, u, line) { T.show('slit', t); const up = line.word('sky') - 0.12; big.rotation.y = lerp(0.9, Math.PI / 2 - 0.12, ramp(u, 0.1, up)); beam.g.visible = u > up; beam.mat.opacity = 0.45 * ramp(u, up, up + 0.08); beam.g.position.set(1.9, 2.95 + 0.85, 0.3); beam.g.rotation.set(0, 0, 0.62); },
      notes: [note('The slit', V(1.3, 4.0, 1.4), (l) => l.word('slit') - 0.03, (l) => l.word('sit')), note('Only the sky', V(1.2, 6.9, 0.6), (l) => l.word('sky') - 0.04, 1, { kind: 'bad', free: true })],
      hits: (l) => [[l.word('slit'), 'coins']] },
    lean: { ...out, cut() { return this.line.word('now') - 0.02; }, eyes(u) { return pov(-1.5 + 2 * u, 0.02 * Math.sin(u * 40), 0.05 * Math.sin(u * 52)); },
      cam(u) { return u < this.cut() ? move(V(-0.5, 2.9, 14), V(-0.2, 2.5, 0), V(0.6, 2.7, 12.4), V(0.8, 2.3, 0))(u) : this.eyes(u); },
      update(t, u, line) { hideAll(); if (u >= this.cut()) { inside(this.eyes(u)); ride(B, t, lerp(46, 27, u), -1, { z: -2.4, lean: 0.45, ph: t * 8 + 1, amp: 0.5 }); return; } const k = ramp(u, line.word('leaning') - 0.12, line.word('leaning') + 0.06), lean = LEAN * k, x = lerp(-1.8, -0.4, u); ride(A, t, x, 1, { lean, ph: t * 8, amp: 0.45, lance: -0.9 * (1 - k) }); look(A, 1, lean, 1); },
      notes: [note('Now he sees', over(0.75), (l) => l.word('straight'), 1, { kind: 'good', free: true })] },
    lift: { ...out, eyes(u) { const up = this.line.word('up'), k = ease(ramp(u, up - 0.03, up + 0.07)); return pov(0.5 + 2 * u, 0.78 * k + 0.02 * Math.sin(u * 40), 0.05 * Math.sin(u * 52)); }, cam(u) { return this.eyes(u); },
      update(t, u, line, d) { hideAll(); inside(this.eyes(u)); ride(B, t, lerp(27, 5.5, ramp(u, 0, line.word('up') + 0.1)), -1, { z: -2.4, lean: 0.45, ph: t * 8 + 1, amp: 0.5 }); },
      notes: [note('Blind', over(0.75), (l) => l.word('nothing') - 0.03, 1, { kind: 'bad', free: true })] },
    hit: { ...out, cam: move(V(0.4, 3.0, 9.2), V(0.4, 2.6, 0), V(-0.6, 2.9, 7.6), V(-0.1, 2.6, 0)),
      update(t, u, line, d) { // slow motion from the blow on
        hideAll(); const h = line.word('breaks'), s = (u - h) * d, q = s < 0 ? s * 1.0 : s * 0.4, xa = -0.6 + 0.35 * q, back = s > 0 ? -0.42 * Math.sin(Math.min(Math.PI * 0.8, q * 7)) : 0; ride(A, t, xa, 1, { lean: s < 0 ? LEAN * (1 - ramp(s, -0.45, -0.15)) : back, ph: q * 9, amp: 0.5 });
        ride(B, t, 3.05 - 3.2 * q, -1, { z: -1.9, lean: 0.45, ph: q * 9 + 1, amp: 0.5 }); B.lance.rotation.y = 0; B.lance.updateWorldMatrix(true, true); lawn.updateWorldMatrix(true, true);
        const tipW = lawn.worldToLocal(A.helm.localToWorld(V(0.35, -0.1, 1.75))), from = B.lance.getWorldPosition(V()), to = lawn.localToWorld((s < 0 ? tipW : V(-0.4, 2.95, 0.1)).clone()); if (s < 0.02) { B.lance.lookAt(to); } else { B.lance.lookAt(lawn.localToWorld(V(-2, 3.4, 0.2))); } from; B.tip.scale.z = s < 0 ? 1 : 0.42; B.tip.position.z = s < 0 ? 0 : 0.68;
        if (s > 0) { splinters.at(q * 1.9); spark.at(q); }
      },
      notes: [note('Only smooth steel', () => lawn.worldToLocal(A.helm.localToWorld(V(0, 1.3, 0.6))), (l) => l.word('smooth') - 0.04, 1, { kind: 'good' })],
      hits: (l) => [[l.word('breaks'), 'lance'], [Math.min(0.97, l.word('breaks') + 0.02), 'crash']] },
    fixed: S.shot({ cam: move(V(0.5, 1.5, 3.0), V(0, 1.32, 0), V(0.3, 1.45, 2.4), V(0, 1.32, 0)), name: null, update(t, u, line) { face(true); const tr = during(u, line.word('turn') - 0.06, 1.2, 0.05), w = Math.sin(t * 5) * 0.55 * tr; talk(S.P, t, { r: V(0.15, 0.98, 0.5).lerp(V(0.12, 1.2, 0.34), during(u, line.word('screwed') - 0.08, line.word('screwed') + 0.12)), turn: w, on: 0 }); S.P.head.rotation.x = 0; },
      notes: [note('Screwed on', () => S.g.worldToLocal(worn.localToWorld(V(0, -1.6, 1.8))), (l) => l.word('screwed') - 0.02, (l) => l.word('snap'), { kind: 'good', down: true })], hits: (l) => [[l.word('screwed'), 'chisel'], [l.word('chest'), 'chisel']] }),
    war: { ...out, cam: move(V(0.6, 1.9, 9.6), V(0.2, 1.35, 1.2), V(-0.2, 1.7, 8.2), V(0.1, 1.25, 1.2)),
      update(t, u, line, d) { // he looks for him to the left and to the right; the other keeps behind him and taps his helmet
        hideAll(); const go = line.word('behind'), a = Math.PI * 0.5 + 0.9 * Math.sin(u * d * 1.5), tap = Math.max(0, Math.sin((u - go) * d * 9)) * (u > go - 0.02 ? 1 : 0); act(Kn, t, { at: [0.35, 0, 1.4], yaw: a, r: V(0.4, 1.1, 0.4), l: V(-0.36, 1.0, 0.25), ph: u * d * 5, amp: 0.4 }); nod(Kn, 0);
        const bx = 0.35 - 0.95 * Math.sin(a), bz = 1.4 - 0.95 * Math.cos(a); act(foe, t, { at: [bx, 0, bz], yaw: a, ph: u * d * 9, amp: 0.7, r: V(0.2, 1.45 - 0.0 * tap, 0.35 + 0.16 * tap), look: -0.05 }); kh.rotation.x = 0.05 * tap; },
      hits: (l, d) => Array.from({ length: 5 }, (_, i) => [l.word('behind') + (0.17 + i * 0.7) / d, 'chisel']).filter(([x]) => x < 0.97) },
    joke: S.shot({ update(t, u, line) { face(true); const k = during(u, line.word('idea') - 0.14, line.word('see') - 0.1, 0.06); talk(S.P, t, { r: V(lerp(0.36, 0.62, k), lerp(1.0, 1.3, k), lerp(0.42, 0.35, k)), l: V(-lerp(0.36, 0.62, k), lerp(1.0, 1.3, k), lerp(0.42, 0.35, k)), turn: 0.35 * Math.sin(t * 1.3) * (1 - k), on: 0 }); } }),
    end: S.end(() => { face(false); onTable.position.set(-0.42, 1.36, 0.66); onTable.rotation.set(0, 0.4, 0); }),
  };
}
