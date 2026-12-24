// "Why do castle stairs turn clockwise?" (src/sim/howto.js, episode 'stairs'): a tower cut open, two swords on its stair, the page where nobody
// ever wrote the reason, a book and a fencing sword of 1902, a stair that turns the other way, a mason laying steps.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { reach } from '../stories/masterpiece.js';
import { rig, legIK } from '../work.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, lamps, tableSet, burst, puffs, sheet, wood, makeTeller, talk, note } from './kit.js';

const RN = 0.24, RO = 1.75, DA = (Math.PI * 2) / 15, DY = 0.2; // the post in the middle, the wall, one step's turn and rise
/**
 * A spiral stair about the y axis, `n` steps from angle a0; dir 1 climbs clockwise (seen from above), -1 the other way.
 * The wall is there only where cut(angle) is false: open toward the camera. at(k, r): the point of step k (may be a fraction) at radius r.
 */
function stair(M, parent, { n, a0 = 0, dir = 1, y0 = 0, wall = true, open = [0.05, Math.PI - 0.05], top = 0, wallH = null }) {
  const g = group(parent), tread = std('#a39880', { roughness: 0.95 }), tread2 = std('#958a74', { roughness: 0.95 }), steps = [];
  const ang = (k) => a0 + dir * k * DA;
  for (let i = 0; i < n; i++) {
    // a slab like a slice, its narrow end part of the post; it hangs 0.05 over the one below
    const s = new THREE.Shape(), a = 0, b = DA * 1.12;
    s.moveTo(RN * 0.6, 0); s.lineTo(RO + 0.02, 0); for (let q = 1; q <= 4; q++) s.lineTo((RO + 0.02) * Math.cos((b * q) / 4), (RO + 0.02) * Math.sin((b * q) / 4)); s.lineTo(RN * 0.6 * Math.cos(b), RN * 0.6 * Math.sin(b)); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: DY + 0.03, bevelEnabled: false }).rotateX(Math.PI / 2); // the shape's angle runs from +x to +z, its top at y 0
    if (dir < 0) { geo.scale(1, 1, -1); const ix = geo.index, p = geo.attributes.position; if (!ix) for (let t = 0; t < p.count; t += 3) for (const at of Object.values(geo.attributes)) for (let c = 0; c < at.itemSize; c++) { const o = at.array[t * at.itemSize + c]; at.array[t * at.itemSize + c] = at.array[(t + 1) * at.itemSize + c]; at.array[(t + 1) * at.itemSize + c] = o; } geo.computeVertexNormals(); }
    const st = group(g, 0, y0 + (i + 1) * DY, 0); st.rotation.y = -ang(i); mesh(geo, i % 2 ? tread : tread2, st);
    const drum = mesh(cylGeo(RN, RN, DY + 0.005, 20), i % 2 ? tread2 : tread, g, 0, y0 + (i + 0.5) * DY, 0);
    steps.push({ st, drum });
  }
  const H = y0 + n * DY + top;
  if (top) mesh(cylGeo(RN, RN, top, 20), tread, g, 0, H - top / 2, 0);
  if (wall) { // blocks in courses all round but the open side
    const cs = ['#8d8474', '#998f7d', '#837a6a'].map((c) => std(c, { roughness: 0.98 })), lists = [[], [], []], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), CH = 0.36, NB = 22;
    for (let r = 0; r < Math.ceil((wallH ?? H) / CH); r++) for (let i = 0; i < NB; i++) { const a = ((i + (r % 2) / 2) / NB) * Math.PI * 2; const am = ((a % 6.2832) + 6.2832) % 6.2832; if (am > open[0] && am < open[1]) continue; lists[Math.floor(rand01('stw', r, i) * 3)].push(m4.compose(V((RO + 0.17) * Math.cos(a), (r + 0.5) * CH, (RO + 0.17) * Math.sin(a)), q.setFromAxisAngle(up, -a), V(1, 1, 1)).clone()); }
    const bg = boxGeo(0.34, 0.345, (2 * Math.PI * (RO + 0.1)) / NB);
    lists.forEach((l, j) => { const im = new THREE.InstancedMesh(bg, cs[j], l.length); l.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); });
  }
  // a figure on its way up: `k` runs on from step to step, and the height follows with each stride
  const climb = (k, r = 1.05) => { const f = k - Math.floor(k); return V(r * Math.cos(ang(k + 0.55)), y0 + Math.max(0, Math.floor(k) + 1 + ramp(f, 0.6, 1)) * DY, r * Math.sin(ang(k + 0.55))); };
  return { g, steps, ang, climb, at: (k, r = 1.05) => V(r * Math.cos(ang(k + 0.55)), y0 + (Math.floor(k) + 1) * DY, r * Math.sin(ang(k + 0.55))), face: (k) => { const a = ang(k + 0.55); return Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir); } }; // face: the way up
}
/** A sword in the hand: the grip at the origin, the blade along +y. */
function sword(M, parent) {
  const g = group(parent), st = std('#aab2ba', { roughness: 0.3, metalness: 0.6, envMapIntensity: 3 });
  mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.74, 4).scale(1, 1, 0.35).translate(0, 0.47, 0), st, g); mesh(boxGeo(0.2, 0.025, 0.035), M.gear, g, 0, 0.09, 0); mesh(cylGeo(0.016, 0.016, 0.14, 8), M.clothRed, g); mesh(new THREE.SphereGeometry(0.026, 10, 8), M.gear, g, 0, -0.09, 0);
  return g;
}

export function buildStairs({ M, teller }) {
  const dark = (parent) => { const m = mesh(new THREE.CylinderGeometry(16, 16, 40, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#17120e', side: THREE.BackSide }), parent, 0, 8, 0); m.castShadow = false; const f = mesh(new THREE.CircleGeometry(16, 32).rotateX(-Math.PI / 2), std('#4a4238', { roughness: 1 }), parent); f.castShadow = false; };
  // ---- the tower: a stair of twenty-two steps, open toward us (+z); the light of a torch
  const tower = new THREE.Group(); dark(tower);
  const A = stair(M, tower, { n: 24, a0: -0.6, top: 1.4 });
  const L = lamps(tower, V(2.2, 6.4, 6.4), V(0, 2.2, 0), { power: 150, fill: 19, angle: 0.8 });
  // the enemy: a plain helmet over the eyes, no name
  const enemy = (parent) => { const Q = rig(M, '#56744c'); parent.add(Q.root); Q.hat.clear(); /* not the plain cap under it */ mesh(new THREE.SphereGeometry(0.225, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1), M.iron, Q.hat, 0, 1.09, 0); mesh(cylGeo(0.235, 0.235, 0.06, 24), M.gear, Q.hat, 0, 1.09, 0); mesh(boxGeo(0.045, 0.17, 0.03), M.iron, Q.hat, 0, 1.0, 0.225); return Q; };
  const P = makeTeller(M, teller), E = enemy(tower); tower.add(P.root);
  const sP = sword(M, tower), sE = sword(M, tower), KE = 2.35, HITP = A.climb(KE, RN + 0.02).add(V(0, 1.62, 0)), clang = burst(tower, { at: HITP, n: 22, size: 0.028, speed: 2.4, spread: 1, life: 0.4, key: 'clang' });
  const HELM = V(), clang2 = burst(tower, { at: HELM, n: 22, size: 0.028, speed: 2.4, spread: 1, life: 0.4, key: 'clang2' });
  // a figure on step k, turned toward `yaw`; the feet on their own steps
  const on = (Q, k, r, yaw, up) => {
    Q.root.position.copy(A.at(k, r)); Q.root.rotation.set(0, yaw, 0); Q.body.position.y = 0.62; Q.body.rotation.set(0, 0, 0);
    legIK(Q, [[-0.09, 0.02], [0.09, -0.02]]);
  };
  // the sword in the figure's own right hand: the rig's 'l' arm, at -x for one who looks along +z (the story turns on which hand it is)
  const free = (Q, h) => reach(Q, 'r', h), hold = (Q, s, h, dir) => { Q.root.updateMatrixWorld(true); reach(Q, 'l', h); Q.root.updateMatrixWorld(true); s.position.copy(tower.worldToLocal(Q.l.hand.getWorldPosition(V()))); s.quaternion.copy(Q.root.quaternion).multiply(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize())); };
  const show = (o) => { P.root.visible = !!o.p; E.root.visible = !!o.e; sP.visible = !!o.sp; sE.visible = !!o.se; clang.at(-1); clang2.at(-1); };
  /** One long arrow that runs up a stair, over the treads: the way it turns. k: how far its point has come, in steps. */
  const way = (S2, parent, color, n) => {
    const at = (k, r = 1.62) => { const a = S2.ang(k); return V(r * Math.cos(a), k * DY + 0.3, r * Math.sin(a)); }, N = n * 6, mat = new THREE.MeshBasicMaterial({ color });
    const tube = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n * 2 + 1 }, (_, i) => at(i / 2))), N, 0.095, 8), mat, parent), head = mesh(new THREE.ConeGeometry(0.34, 0.72, 16).translate(0, 0.2, 0), mat, parent);
    tube.castShadow = head.castShadow = false; tube.frustumCulled = false;
    return (k) => { tube.visible = head.visible = k > 0.3; tube.geometry.setDrawRange(Math.max(0, Math.floor((k - 9) / n * N)) * 48, Math.floor(Math.min(9, k) / n * N) * 48); head.position.copy(at(k)); head.quaternion.setFromUnitVectors(V(0, 1, 0), at(k + 0.1).sub(at(k - 0.1)).normalize()); };
  };
  const KP = 3.0; // the guard's step in the near shots: on the open side, facing us

  // ---- on the table: empty pages; the book and the foil
  const T = tableSet(M, { power: 290 }), dq = T.set('doubt'), skins = [['#e4d3ab', '#8e2a1e', 'D'], ['#ecdfc0', '#2b4a7a', 'A'], ['#d6c294', '#3f6a34', 'S']].map(([paper, ink, big], v) => sheet(500, 640, (c, w, h) => { c.fillStyle = paper; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(140,100,50,${0.05 + 0.06 * rand01('pq', i)})`; c.beginPath(); c.arc(w * rand01('pq', i, 'x'), h * rand01('pq', i, 'y'), 4 + 20 * rand01('pq', i, 'r'), 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(70,45,20,0.55)'; c.lineWidth = 5; c.strokeRect(2, 2, w - 4, h - 4); // its edge, darker
    c.fillStyle = ink; c.fillRect(48, 52, 100, 100); c.fillStyle = paper; c.font = '700 88px Cinzel, Georgia, serif'; c.textAlign = 'center'; c.fillText(big, 98, 133); // the first letter, painted
    c.strokeStyle = '#3a2718'; c.lineWidth = 4.5; for (let l = 0; l < 13; l++) for (let x = l < 3 ? 170 : 48; x < w - 80;) { const y = 72 + l * 42, n = 26 + 52 * rand01('word', v, l, x); c.beginPath(); for (let p = 0; p <= n && x + p < w - 46; p += 6) c.lineTo(x + p, y + (p / 6 % 2 ? -5 - 9 * (rand01('tall', v, l, x + p) > 0.8) : 6)); c.stroke(); x += n + 18; } // rows of a scribe's hand
  }, { color: '#a89c8e' }));
  const pages = Array.from({ length: 9 }, (_, i) => { const m = mesh(new THREE.BoxGeometry(2.0, 0.03, 2.6), skins[i % 3].mat, dq); /* its own whole sheet on each face */ return { m, x: [-0.9, 0.8, -0.2, 1.0, -1.1, 0.1, -0.7, 0.7, 0][i], z: [0.4, -0.3, -0.9, 0.9, -0.6, 0.6, 0.9, -0.8, 0.2][i], r: 0.9 * (rand01('pg', i) - 0.5) }; });
  const q = mesh(new THREE.PlaneGeometry(2.0, 2.6), sheet(400, 520, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#7a1d14'; c.font = '700 420px Cinzel, Georgia, serif'; c.textAlign = 'center'; c.fillText('?', w / 2, 400); }, { transparent: true, color: '#8a8076' }).mat, dq, 0, 0, 0); q.castShadow = false;
  const fe = T.set('fencer'), cover = sheet(480, 640, (c, w, h) => { c.fillStyle = '#6e1f1a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d6aa4c'; c.lineWidth = 8; c.strokeRect(28, 28, w - 56, h - 56); c.fillStyle = '#e2b95c'; c.textAlign = 'center'; c.font = '700 150px Cinzel, Georgia, serif'; c.fillText('1902', w / 2, 360); c.fillRect(150, 420, 180, 6); }, { color: '#9a9086' });
  const book = group(fe, 0.1, 0, -0.5); mesh(boxGeo(2.7, 3.6, 0.7), M.clothIvory, book, 0, 1.85, 0); mesh(boxGeo(2.9, 3.8, 0.1), std('#5a1813', { roughness: 0.8 }), book, 0, 1.9, -0.4); mesh(boxGeo(2.9, 3.8, 0.1), std('#5a1813', { roughness: 0.8 }), book, 0, 1.9, 0.4); mesh(new THREE.PlaneGeometry(2.86, 3.76), cover.mat, book, 0, 1.9, 0.455); mesh(boxGeo(0.12, 3.8, 0.9), std('#5a1813', { roughness: 0.8 }), book, -1.45, 1.9, 0);
  book.rotation.set(-0.12, 0.22, 0); book.scale.setScalar(0.68); book.position.set(-0.55, 0, -0.4);
  // the foil: a thin blade that bends, a round guard, a button at its tip
  const foil = group(fe), fst = std('#c4ccd4', { roughness: 0.25, metalness: 0.65, envMapIntensity: 3 }), segs = Array.from({ length: 22 }, (_, i) => mesh(cylGeo(0.05 - 0.0014 * i, 0.052 - 0.0014 * i, 1, 8), fst, foil));
  mesh(new THREE.SphereGeometry(0.5, 28, 10, 0, Math.PI * 2, 0, 1.1).rotateZ(Math.PI / 2).translate(0.2, 0, 0), std('#b98a3a', { roughness: 0.35, metalness: 0.6, envMapIntensity: 3, side: THREE.DoubleSide }), foil); mesh(cylGeo(0.09, 0.11, 1.1, 12).rotateZ(Math.PI / 2), M.woodDark, foil, 0.6, 0, 0); mesh(new THREE.SphereGeometry(0.14, 14, 10), std('#b98a3a', { roughness: 0.35, metalness: 0.6 }), foil, 1.2, 0, 0);
  { const white = std('#efe9dc', { roughness: 0.9 }); mesh(new THREE.SphereGeometry(1, 18, 14).scale(0.36, 0.27, 0.27), white, foil, 0.62, 0, 0); mesh(cylGeo(0.36, 0.27, 0.5, 16).rotateZ(Math.PI / 2), white, foil, 1.1, 0, 0); mesh(cylGeo(0.42, 0.34, 4, 16).rotateZ(Math.PI / 2), std('#3a4a63', { roughness: 0.95 }), foil, 3.25, 0, 0); } // the fencer's glove and sleeve
  const tipM = mesh(new THREE.SphereGeometry(0.1, 12, 10), M.clothRed, foil), TIP = V(-0.35, 1.45, 0.2); foil.scale.setScalar(0.52); foil.rotation.set(0, -0.62, 0.06);
  const bendFoil = (b) => { let x = -0.25, y = 0; const l = 4.6 / 22; for (let i = 0; i < 22; i++) { const a = b * 1.5 * Math.pow(i / 22, 1.2), nx = x - Math.cos(a) * l, ny = y + Math.sin(a) * l; segs[i].position.set((x + nx) / 2, (y + ny) / 2, 0); segs[i].scale.y = l * 1.02; segs[i].rotation.z = Math.PI / 2 - a; x = nx; y = ny; } tipM.position.set(x, y, 0); return V(x, y, 0); };

  // ---- two towers side by side, one the mirror of the other
  const two = new THREE.Group(); dark(two); lamps(two, V(3, 13, 12), V(0, 4.8, 0), { power: 800, fill: 60, angle: 0.8 });
  const TL = group(two, -2.25, 0, 0), TR = group(two, 2.25, 0, 0), B1 = stair(M, TL, { n: 46, a0: -0.6, top: 1.0 }), B2 = stair(M, TR, { n: 46, a0: Math.PI + 0.6, dir: -1, top: 1.0 });
  const w1 = way(B1, TL, '#ffd35a', 46), w2 = way(B2, TR, '#8fd0ff', 46), twins = [enemy(TL), enemy(TR)];

  // ---- a tower half built in a field, in daylight: a servant goes up its stair, the mason lays the next steps
  const yard = new THREE.Group(); yard.add(wood(M, { trees: [[-7, -9, 6, 'oak'], [6, -11, 7, 'fir'], [-3, -15, 7, 'oak'], [10, -14, 6, 'oak'], [-13, -13, 7, 'fir'], [2, -19, 8, 'oak']], r: 12, tufts: 260, key: 'stairyard', ground: '#6f8f42', clear: (x, z) => Math.hypot(x, z) > 2.6 }));
  const C = stair(M, yard, { n: 15, a0: -0.9, wallH: 2.0 }), dust = puffs(yard, { at: V(0, 0, 0), n: 8, r: 0.3, size: 0.18, rise: 0.4, color: '#cbbfa8', opacity: 0.4, key: 'stepdust' });
  for (let i = 0; i < 7; i++) mesh(boxGeo(0.7, 0.24, 0.42), std(i % 2 ? '#a39880' : '#8d8474', { roughness: 0.97 }), yard, -2.9 + 0.16 * (i % 3), 0.12 + 0.24 * Math.floor(i / 3), 1.0 - 0.45 * (i % 3)).rotation.y = 0.3 + 0.1 * i; // stones that wait
  const W = rig(M, '#7a5a3a'), K = rig(M, '#8b6f4a'), mallet = group(yard); yard.add(W.root, K.root);
  mesh(cylGeo(0.2, 0.15, 0.2, 14), M.thatch || M.wood, W.body, 0, 0.44, 0.42); for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.06, 10, 8), std(i % 2 ? '#a8322a' : '#c9a13c'), W.body, 0.1 * Math.cos(i), 0.55, 0.42 + 0.1 * Math.sin(i));
  mesh(cylGeo(0.014, 0.014, 0.3, 8), M.wood, mallet, 0, 0.08, 0); mesh(boxGeo(0.11, 0.11, 0.18), std('#b58a55'), mallet, 0, 0.24, 0);
  const rope = mesh(cylGeo(0.018, 0.018, 9, 6), std('#c8ad78', { roughness: 1 }), yard); mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 18), M.iron, rope, 0, -4.44, 0); // the crane's rope with its ring, from above the picture
  const postTop = mesh(cylGeo(RN, RN, 1.4, 20), std('#a39880', { roughness: 0.95 }), yard, 0, 15 * DY + 0.7, 0); // the post of the finished stair goes on above the last step
  const yardShow = ({ w = 0, m = 0, built }) => { W.root.visible = postTop.visible = !!w; K.root.visible = mallet.visible = rope.visible = !!m; dust.at(0, 0); C.steps.forEach(({ st, drum }, i) => { st.visible = drum.visible = i < built; st.position.y = (i + 1) * DY; drum.position.y = (i + 0.5) * DY; }); };
  const blows = (l) => [l.word('blocks') + 0.02, l.word('arm') + 0.02], strikeAt = (l) => l.word('free') + 0.05; // when the blades strike

  const base = { group: tower, indoor: 1, radius: 7 }, tag = () => P.root.position.clone().add(V(0, 1.98, 0));
  const PK = A.at(KP, 1.1), near = move(V(1.05, 2.35, 5.9), V(0.62, 1.85, 0.6), V(0.9, 2.25, 5.3), V(0.62, 1.85, 0.6), 42), pose = (t, o) => { on(P, KP, 1.1, 0.12); talk(P, t, o); };
  return {
    ask: { flash: [{ of: 'story', at: (l) => l.word('blocks') + 0.02, before: 0.8, lasts: 1.4 }, { of: 'why', at: () => 0.5, before: 0.6 }] }, // the blade that has no room; then a stair in daylight, clockwise too: the other way is kept for later
    teller: { ...base, name: tag, cam: near, update(t, u) { show({ p: 1 }); const w = ramp(u, 0.6, 0.72); pose(t, { r: V(lerp(0.4, 0.5, w), lerp(0.85, 1.3 + 0.08 * Math.sin(t * 9), w), lerp(0.25, 0.3, w)), l: V(-0.4, 0.85, 0.25) }); } },
    story: {
      ...base, cam: move(V(0.7, 3.5, 7.0), V(-0.05, 1.95, 0.2), V(0.1, 3.3, 6.3), V(-0.05, 1.95, 0.3), 42),
      update(t, u, line, d) {
        show({ p: 1, e: 1, sp: 1, se: 1 });
        // the climb goes round the front from right to left: the enemy lower on the right, the guard above on the left. The post is at the
        // enemy's right hand and at the guard's left
        const [b1, b2] = blows(line), kg = 5.6, w = ramp(u, 0, b1 - 0.07), ke = lerp(0.35, KE, w), walk = w > 0 && w < 1 ? 1 : 0;
        on(E, ke, 1.12, lerp(A.face(ke), -1.12, ramp(w, 0.6, 1))); E.root.position.copy(A.climb(ke, 1.12)); on(P, kg, 1.12, 1.28);
        P.body.position.y = 0.56; E.body.position.y = 0.58; legIK(P, [[-0.15, 0.14], [0.15, -0.08]]); /* both feet seen, one before the other */ if (walk) legIK(E, [[-0.09, 0.13 * Math.sin(ke * Math.PI)], [0.09, -0.13 * Math.sin(ke * Math.PI)]]);
        // twice the enemy draws back across his body for a wide blow, and the blade strikes the post beside him and springs back; then the guard's own swing comes down free
        const swing = (b) => ramp(u, b - 0.045, b) ** 2 * (1 - ramp(u, b + 0.02, b + 0.08)), e = Math.max(swing(b1), swing(b2)), draw = (b) => ramp(u, b - 0.12, b - 0.05) * (1 - ramp(u, b - 0.045, b - 0.01)), c = Math.max(draw(b1), draw(b2));
        E.body.rotation.set(0.06, 0.5 * c - 0.45 * e, 0); E.root.updateMatrixWorld(true);
        const h = V(-0.22, 1.2, 0.42).lerp(V(0.02, 1.42, 0.4), c).lerp(V(-0.2, 1.0, 0.25), e), to = E.root.worldToLocal(tower.localToWorld(HITP.clone())).sub(h).normalize();
        hold(E, sE, h, V(0, 1, 0.25).lerp(V(0.9, 0.75, 0.1), c).lerp(to, e)); free(E, V(0.36, 1.05, 0.34));
        const s0 = strikeAt(line), g1 = ramp(u, s0 - 0.19, s0 - 0.09), g2 = Math.pow(span(u, s0 - 0.05, s0), 1.5), g3 = ramp(u, s0 + 0.07, s0 + 0.19);
        const strike = g2 * (1 - g3), lift = g1 * (1 - g2);
        if (u > s0 - 0.01) { const back = ramp(u, s0 + 0.14, 1), duck = ramp(u, s0 - 0.01, s0 + 0.05) * (1 - 0.5 * back), kb = KE - 0.75 * ramp(u, s0 + 0.03, s0 + 0.12) - 1.5 * back; E.root.position.copy(A.climb(kb, 1.12)); E.root.rotation.y = -1.12 + 0.35 * back; /* and goes back down */ E.body.position.y = 0.58 - 0.16 * duck; E.body.rotation.x = 0.06 + 0.4 * duck; legIK(E, [[-0.12, 0.06 + 0.1 * Math.sin(kb * Math.PI) * back], [0.12, -0.08 - 0.1 * Math.sin(kb * Math.PI) * back]]); hold(E, sE, h.clone().lerp(V(-0.3, 1.0, 0.4), duck), V(0, 1, 0.25).lerp(V(-0.2, 0.6, 0.6), duck)); free(E, V(0.36, 1.05, 0.34).lerp(V(0.62, 1.12, 0.15), duck)); }
        E.root.updateMatrixWorld(true); const helm = tower.worldToLocal(E.hat.localToWorld(V(0, 1.38, 0))); { const s = (u - s0) * d; if (s > 0 && s < 0.4) clang2.at(s); } // the blade stops on top of the helmet, and he stumbles a step down
        P.root.updateMatrixWorld(true); P.body.rotation.set(0.08 + 0.22 * strike, -0.35 * lift + 0.25 * strike, 0); hold(P, sP, V(-0.4 - 0.1 * lift + 0.08 * strike, 1.22 + 0.42 * lift - 0.12 * strike, 0.4 - 0.25 * lift + 0.14 * strike), V(-0.2 - 0.5 * lift, 1, 0.35 - 0.8 * lift).normalize().lerp(P.root.worldToLocal(tower.localToWorld(helm.clone())).sub(V(-0.32, 1.1, 0.54)).normalize(), strike)); free(P, V(0.36, 1.05, 0.34)); /* down on the helmet */ HELM.copy(V(0, 0.8, 0).applyQuaternion(sP.quaternion).add(sP.position)); // the sparks are where the blade is
        for (const b of [b1, b2]) { const s = (u - b) * d; if (s > 0 && s < 0.4) clang.at(s); }
      },
      notes: [note('No room!', HITP.clone().add(V(0.1, 0.75, 0.2)), (l) => blows(l)[0], (l) => blows(l)[1] + 0.08, { kind: 'bad', free: true }), note('Plenty of room', () => P.root.position.clone().add(V(0, 1.95, 0)), (l) => strikeAt(l) - 0.17, 0.98, { kind: 'good', free: true })],
      hits: (l) => [...blows(l).map((b) => [b, 'clang']), [strikeAt(l), 'axe']],
    },
    doubt: {
      group: T.g, radius: 8, cam: move(V(0.6, 8.6, 7.2), V(0, 0.8, 0), V(-0.2, 7.8, 5.8), V(0, 0.8, 0)),
      update(t, u) { T.show('doubt', t); pages.forEach(({ m, x, z, r }, i) => { const f = span(u, -0.07 + 0.085 * i, 0.05 + 0.085 * i), k = 1 - (1 - f) ** 2; m.visible = f > 0; m.castShadow = f < 1; /* lying flat they would only draw slits on one another */ m.position.set(x + 1.2 * (1 - k) * (i % 2 ? 1 : -1), 0.02 + 0.034 * i + 4.6 * (1 - k), z); m.rotation.set(0.5 * (1 - k) * Math.sin(i), r + 1.2 * (1 - k), 0.35 * (1 - k)); }); const b = ramp(u, 0.76, 0.84); q.visible = b > 0; q.position.set(pages[8].x, 0.02 + 0.034 * 8 + 0.03, pages[8].z); q.rotation.set(-Math.PI / 2, 0, pages[8].r); q.scale.setScalar(Math.max(0.01, b)); },
      notes: [note('Nobody wrote it down', V(0, 1.5, 0), 0.4, 0.74, { kind: 'bad', free: true })],
      hits: () => pages.map((_, i) => [0.05 + 0.085 * i, 'chisel']),
    },
    fencer: {
      group: T.g, radius: 8, cam: move(V(1.1, 3.0, 10.6), V(0.6, 1.35, 0), V(0.6, 2.7, 9.8), V(0.6, 1.4, 0)),
      update(t, u) {
        T.show('fencer', t);
        // three lunges at the book: the blade bends and springs back
        const en = u < 0.3 ? 0 : (u - 0.3) / 0.62, n = Math.min(2.999, en * 3), f = n % 1, hit = en > 0 && en < 1 ? Math.sin(Math.PI * clamp01((f - 0.25) / 0.45)) : 0, slide = ramp(u, 0.1, 0.28), away = 3.2 * (1 - slide) + (en > 0 && en < 1 ? 0.45 * (1 - ramp(f, 0.08, 0.25) * (1 - ramp(f, 0.7, 0.95))) : 0.45);
        const tip = bendFoil(0.6 * hit + 0.04 * Math.sin(t * 24) * (f > 0.7 && en > 0 ? 1 - f : 0)); // the button stays on the cover while the hand comes nearer
        foil.position.copy(TIP).sub(tip.multiplyScalar(0.52).applyQuaternion(foil.quaternion)).add(V(away, 0, 0).applyQuaternion(foil.quaternion));
      },
      notes: [note('First written in 1902', V(-0.4, 2.75, 0), 0.14, 0.5), note('A fencer’s idea', V(-0.4, 2.75, 0), 0.54, 1, { kind: 'good' })],
      hits: () => [0.42, 0.62, 0.83].map((x) => [x, 'chisel']),
    },
    both: {
      group: two, indoor: 1, radius: 9, cam: move(V(0, 8.0, 21.5), V(0, 4.9, 0), V(0, 7.2, 20.8), V(0, 4.9, 0), 44),
      update(t, u, line) { // and the same enemy goes up both
        w1(lerp(6, 44, u)); w2(u < 0.12 ? 0 : lerp(6, 44, u)); const w = line.word('same');
        twins.forEach((Q, i) => { const S2 = i ? B2 : B1, k = 16 + 7 * (u - w), ph = k * Math.PI; Q.root.visible = true; Q.root.position.copy(S2.climb(k, 1.1)); Q.root.scale.setScalar(1.25); Q.root.rotation.set(0, S2.face(k), 0); Q.body.position.y = 0.6; Q.body.rotation.set(0.12, 0, 0); legIK(Q, [[-0.09, 0.12 * Math.sin(ph)], [0.09, -0.12 * Math.sin(ph)]]); reach(Q, 'l', V(-0.34, 1.0, 0.3 + 0.1 * Math.sin(ph))); reach(Q, 'r', V(0.34, 1.0, 0.3 - 0.1 * Math.sin(ph))); });
      },
      notes: [note('Clockwise', V(-2.25, 11.2, 0), 0.08, 1, { free: true }), note('The other way', V(2.25, 11.2, 0), 0.32, 1, { free: true, kind: 'good' })],
    },
    why: {
      group: yard, indoor: 0, phase: 0.25, radius: 9, cam: move(V(1.6, 4.2, 9.0), V(0, 1.75, 0), V(0.7, 4.0, 8.2), V(0, 2.0, 0), 44),
      update(t, u) { // a servant with a basket goes up
        yardShow({ w: 1, built: C.steps.length }); const k = 0.4 + 10.4 * u, ph = k * Math.PI;
        W.root.position.copy(C.climb(k, 0.82)); W.root.rotation.set(0, C.face(k), 0); W.body.position.y = 0.6; W.body.rotation.set(0.1, 0.05 * Math.sin(ph), 0); legIK(W, [[-0.09, 0.11 * Math.sin(ph)], [0.09, -0.11 * Math.sin(ph)]]);
        W.root.updateMatrixWorld(true); const ap = C.ang(k + 1.0); reach(W, 'l', W.root.worldToLocal(yard.localToWorld(V(RN * Math.cos(ap), W.root.position.y + 1.18, RN * Math.sin(ap))))); reach(W, 'r', V(0.2, 1.0, 0.36)); // his right hand goes along the post
      },
      notes: [note('A hand on the post?', V(0, 4.3, 0), 0.4, 1, { free: true })],
    },
    habit: {
      group: yard, indoor: 0, phase: 0.25, radius: 9, cam: move(V(-0.6, 3.6, 8.4), V(0, 1.6, 0), V(0.2, 3.7, 7.8), V(0, 1.8, 0), 44),
      update(t, u) { // the mason goes up his own stair and lays each step in front of him
        const n0 = 5, q = 0.02 + span(u, 0, 0.96) * 3, i = Math.min(2, Math.floor(q)), f = q - i, top = n0 + i, low = 1 - (1 - span(f, 0, 0.36)) ** 2, high = 4.2 * (1 - low), knock = f > 0.5 && f < 0.8 ? Math.abs(Math.sin((f - 0.5) / 0.3 * Math.PI * 3)) : 0, go = ramp(f, 0.82, 1);
        yardShow({ m: 1, built: top + 1 }); const st = C.steps[top]; st.st.position.y = (top + 1) * DY + high; st.drum.position.y = (top + 0.5) * DY + high; rope.position.set(1.12 * Math.cos(C.ang(top + 0.55)), (top + 1) * DY + high + 4.5 + 6 * ramp(f, 0.46, 0.8), 1.12 * Math.sin(C.ang(top + 0.55)));
        const k = top - 1 - 0.45 + go, near1 = ramp(f, 0.36, 0.5) * (1 - ramp(f, 0.84, 1)); K.root.position.copy(C.climb(k, 1.08)); K.root.rotation.set(0, C.face(k), 0); K.body.position.y = 0.6; K.body.rotation.set(0.12 + 0.3 * near1, 0, 0); legIK(K, [[-0.1, 0.06], [0.1, -0.06]]);
        const edge = K.root.worldToLocal(yard.localToWorld(V(1.05 * Math.cos(C.ang(top + 0.3)), st.st.position.y, 1.05 * Math.sin(C.ang(top + 0.3)))));
        const ey = Math.min(1.3, edge.y); reach(K, 'r', V(0.3, 0.95, 0.3).lerp(V(0.22, Math.max(0.55, ey), 0.4), near1)); const h = V(-0.32, 1.0, 0.3).lerp(V(-0.24, Math.max(0.62, ey + 0.16 + 0.3 * knock), 0.38), near1); reach(K, 'l', h); K.root.updateMatrixWorld(true);
        mallet.position.copy(yard.worldToLocal(K.l.hand.getWorldPosition(V()))); mallet.rotation.set(1.1 - 0.7 * knock, C.face(k), 0, 'YXZ');
        dust.g.position.copy(C.at(top, 1.0)); dust.at(t, 0.6 * during(f, 0.42, 0.7, 0.1));
      },
      notes: [note('Just a habit?', V(1.1, 3.9, 0), 0.14, 0.52, { free: true }), note('Nobody knows', V(1.1, 3.9, 0), 0.58, 1, { free: true, kind: 'bad' })],
      hits: () => Array.from({ length: 3 }, (_, i) => [((i + 0.6) / 3) * 0.96, 'chisel']),
    },
    joke: {
      ...base, name: tag, cam(u) { const c = near(u), w = this.line.word('bigger'), k = ramp(u, w - 0.3, w - 0.02); return { ...c, pos: c.pos.clone().add(V(0.3 * k, 0.05 * k, 1.0 * k)), look: c.look.clone().add(V(0.42 * k, -0.05 * k, 0)) }; }, // back, to have both in the picture
      update(t, u, line) {
        // while he talks the enemy walks in on the lowest steps, and the guard turns round to him
        show({ p: 1, e: 1, sp: 1, se: 1 });
        const w0 = line.word('bigger'), out = ramp(u, w0 - 0.22, w0), look = ramp(u, w0 + 0.05, w0 + 0.16), k = 1.75;
        const ks = lerp(-2.2, 0.7, out); on(E, k, 1, lerp(A.face(ks), -0.75, ramp(out, 0.75, 1))); E.root.position.copy(A.climb(ks, lerp(1.35, 1.5, out))); E.body.position.y = 0.6; E.root.visible = sE.visible = out > 0; { const st = Math.sin(out * Math.PI * 4) * 0.11; legIK(E, [[-0.09, 0.02 + st], [0.09, -0.02 - st]]); } E.body.rotation.set(0, 0, 0);
        const lift = ramp(u, line.word('problem') - 0.03, line.word('problem') + 0.07), shake = 0.04 * Math.sin(t * 16) * lift; E.body.rotation.x = 0.1 * lift; hold(E, sE, V(-0.3, 0.95, 0.3).lerp(V(-0.42 + shake, 1.62, 0.12), lift), V(0, 1, 0.1).lerp(V(0.25, 1, -0.25), lift)); free(E, V(0.34, lerp(0.85, 1.15, lift), 0.36)); // up goes the sword
        pose(t, { r: V(0.34, lerp(0.95, 1.38, lift), lerp(0.25, 0.34, lift)), l: V(-0.4, 0.95, 0.3) }); P.root.rotation.y = 0.12 + 1.25 * look; P.body.rotation.x -= 0.08 * look + 0.2 * lift; /* he leans away */ P.head.rotation.y = P.hat.rotation.y = 0.35 * look;
        hold(P, sP, V(-0.42, 0.9, 0.34).lerp(V(-0.56, 1.02, -0.04), look), V(-0.55, 1, 0.25).lerp(V(-0.35, 1, -0.55), look));
      },
    },
    end: { ...base, name: null, cam: near, update(t) { show({ p: 1 }); P.head.rotation.y = P.hat.rotation.y = 0; pose(t, { r: V(0.46 + 0.07 * Math.sin(t * 8), 1.62, 0.22), l: V(-0.4, 0.85, 0.25) }); } },
  };
}
