// "Why do castle stairs turn clockwise?" (src/sim/howto.js, episode 'stairs'): a tower cut open, two swords on its stair, the page where nobody
// ever wrote the reason, a book and a fencing sword of 1902, a stair that turns the other way, a mason laying steps.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { reach } from '../stories/masterpiece.js';
import { rig, legIK } from '../work.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, lamps, tableSet, burst, puffs, sheet, makeTeller, talk, note } from './kit.js';

const RN = 0.24, RO = 1.75, DA = (Math.PI * 2) / 15, DY = 0.2; // the post in the middle, the wall, one step's turn and rise
/**
 * A spiral stair about the y axis, `n` steps from angle a0; dir 1 climbs clockwise (seen from above), -1 the other way.
 * The wall is there only where cut(angle) is false: open toward the camera. at(k, r): the point of step k (may be a fraction) at radius r.
 */
function stair(M, parent, { n, a0 = 0, dir = 1, y0 = 0, wall = true, open = [0.05, Math.PI - 0.05], top = 0 }) {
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
    for (let r = 0; r < Math.ceil(H / CH); r++) for (let i = 0; i < NB; i++) { const a = ((i + (r % 2) / 2) / NB) * Math.PI * 2; const am = ((a % 6.2832) + 6.2832) % 6.2832; if (am > open[0] && am < open[1]) continue; lists[Math.floor(rand01('stw', r, i) * 3)].push(m4.compose(V((RO + 0.17) * Math.cos(a), (r + 0.5) * CH, (RO + 0.17) * Math.sin(a)), q.setFromAxisAngle(up, -a), V(1, 1, 1)).clone()); }
    const bg = boxGeo(0.34, 0.345, (2 * Math.PI * (RO + 0.1)) / NB);
    lists.forEach((l, j) => { const im = new THREE.InstancedMesh(bg, cs[j], l.length); l.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); });
  }
  return { g, steps, ang, at: (k, r = 1.05) => V(r * Math.cos(ang(k + 0.55)), y0 + (Math.floor(k) + 1) * DY, r * Math.sin(ang(k + 0.55))), face: (k) => { const a = ang(k + 0.55); return Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir); } }; // face: the way up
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
  const L = lamps(tower, V(2.2, 6.4, 6.4), V(0, 2.2, 0), { power: 150, fill: 13, angle: 0.8 });
  const P = makeTeller(M, teller), E = rig(M, '#2f3a34'); tower.add(P.root, E.root);
  // the enemy: a plain helmet over the eyes, no name
  mesh(new THREE.SphereGeometry(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.iron, E.hat, 0, 1.0, 0); mesh(cylGeo(0.205, 0.205, 0.05, 20), M.gear, E.hat, 0, 1.0, 0); mesh(boxGeo(0.045, 0.17, 0.03), M.iron, E.hat, 0, 0.93, 0.19);
  const sP = sword(M, tower), sE = sword(M, tower), clang = burst(tower, { at: V(0.24, 1.95, 0.24), n: 16, size: 0.022, speed: 2.4, spread: 1, life: 0.4, key: 'clang' });
  const helix = Array.from({ length: 26 }, () => { const m = mesh(new THREE.ConeGeometry(0.075, 0.22, 10).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd35a', transparent: true }), tower); m.castShadow = false; return m; });
  // a figure on step k, turned toward `yaw`; the feet on their own steps
  const on = (Q, k, r, yaw, up) => {
    Q.root.position.copy(A.at(k, r)); Q.root.rotation.set(0, yaw, 0); Q.body.position.y = 0.62; Q.body.rotation.set(0, 0, 0);
    legIK(Q, [[-0.09, 0.02], [0.09, -0.02]]);
  };
  const hold = (Q, s, h, dir) => { Q.root.updateMatrixWorld(true); reach(Q, 'r', h); Q.root.updateMatrixWorld(true); s.position.copy(tower.worldToLocal(Q.r.hand.getWorldPosition(V()))); s.quaternion.copy(Q.root.quaternion).multiply(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize())); };
  const show = (o) => { P.root.visible = !!o.p; E.root.visible = !!o.e; sP.visible = !!o.sp; sE.visible = !!o.se; helix.forEach((m) => { m.visible = !!o.helix; }); clang.at(-1); };
  const arrows = (t, S2 = A, n = 24, ms = helix, k0 = 1) => ms.forEach((m, i) => { const k = ((i / ms.length + t * 0.05) % 1) * n; m.position.copy(S2.at(0, 1.0)); const a = S2.ang(k); m.position.set(1.05 * Math.cos(a), k * DY + 0.55, 1.05 * Math.sin(a)); m.rotation.set(-0.2, S2.face(k - 0.55), 0, 'YXZ'); m.material.opacity = Math.min(1, k * 0.6, (n - k) * 0.6) * k0; });
  const KP = 3.0; // the guard's step in the near shots: on the open side, facing us

  // ---- on the table: empty pages; the book and the foil
  const T = tableSet(M, { power: 290 }), dq = T.set('doubt'), skin = sheet(500, 640, (c, w, h) => { c.fillStyle = '#e4d3ab'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(140,100,50,${0.05 + 0.06 * rand01('pq', i)})`; c.beginPath(); c.arc(w * rand01('pq', i, 'x'), h * rand01('pq', i, 'y'), 4 + 20 * rand01('pq', i, 'r'), 0, 7); c.fill(); } }, { color: '#8a8076' });
  const pages = Array.from({ length: 9 }, (_, i) => { const m = mesh(boxGeo(2.0, 0.03, 2.6), skin.mat, dq); return { m, x: [-0.9, 0.8, -0.2, 1.0, -1.1, 0.1, -0.7, 0.7, 0][i], z: [0.4, -0.3, -0.9, 0.9, -0.6, 0.6, 0.9, -0.8, 0.2][i], r: 0.9 * (rand01('pg', i) - 0.5) }; });
  const q = mesh(new THREE.PlaneGeometry(2.0, 2.6), sheet(400, 520, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#7a1d14'; c.font = '700 420px Cinzel, Georgia, serif'; c.textAlign = 'center'; c.fillText('?', w / 2, 400); }, { transparent: true, color: '#8a8076' }).mat, dq, 0, 0, 0); q.castShadow = false;
  const fe = T.set('fencer'), cover = sheet(480, 640, (c, w, h) => { c.fillStyle = '#6e1f1a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d6aa4c'; c.lineWidth = 8; c.strokeRect(28, 28, w - 56, h - 56); c.fillStyle = '#e2b95c'; c.textAlign = 'center'; c.font = '700 150px Cinzel, Georgia, serif'; c.fillText('1902', w / 2, 360); c.fillRect(150, 420, 180, 6); }, { color: '#9a9086' });
  const book = group(fe, 0.1, 0, -0.5); mesh(boxGeo(2.7, 3.6, 0.7), M.clothIvory, book, 0, 1.85, 0); mesh(boxGeo(2.9, 3.8, 0.1), std('#5a1813', { roughness: 0.8 }), book, 0, 1.9, -0.4); mesh(boxGeo(2.9, 3.8, 0.1), std('#5a1813', { roughness: 0.8 }), book, 0, 1.9, 0.4); mesh(new THREE.PlaneGeometry(2.86, 3.76), cover.mat, book, 0, 1.9, 0.455); mesh(boxGeo(0.12, 3.8, 0.9), std('#5a1813', { roughness: 0.8 }), book, -1.45, 1.9, 0);
  book.rotation.set(-0.12, 0.22, 0);
  // the foil: a thin blade that bends, a round guard, a button at its tip
  const foil = group(fe), fst = std('#c4ccd4', { roughness: 0.25, metalness: 0.65, envMapIntensity: 3 }), segs = Array.from({ length: 22 }, (_, i) => mesh(cylGeo(0.05 - 0.0014 * i, 0.052 - 0.0014 * i, 1, 8), fst, foil));
  mesh(new THREE.SphereGeometry(0.5, 28, 10, 0, Math.PI * 2, 0, 1.1).rotateZ(Math.PI / 2).translate(0.2, 0, 0), std('#b98a3a', { roughness: 0.35, metalness: 0.6, envMapIntensity: 3, side: THREE.DoubleSide }), foil); mesh(cylGeo(0.09, 0.11, 1.1, 12).rotateZ(Math.PI / 2), M.woodDark, foil, 0.6, 0, 0); mesh(new THREE.SphereGeometry(0.14, 14, 10), std('#b98a3a', { roughness: 0.35, metalness: 0.6 }), foil, 1.2, 0, 0);
  const tipM = mesh(new THREE.SphereGeometry(0.075, 12, 10), M.clothRed, foil);
  const bendFoil = (b) => { let x = -0.25, y = 0; const l = 4.6 / 22; for (let i = 0; i < 22; i++) { const a = b * 1.5 * Math.pow(i / 22, 1.2), nx = x - Math.cos(a) * l, ny = y + Math.sin(a) * l; segs[i].position.set((x + nx) / 2, (y + ny) / 2, 0); segs[i].scale.y = l * 1.02; segs[i].rotation.z = Math.PI / 2 - a; x = nx; y = ny; } tipM.position.set(x, y, 0); return V(x, y, 0); };

  // ---- two towers side by side, one the mirror of the other
  const two = new THREE.Group(); dark(two); lamps(two, V(3, 9, 9), V(0, 2.4, 0), { power: 330, fill: 26, angle: 0.8 });
  const TL = group(two, -2.25, 0, 0), TR = group(two, 2.25, 0, 0), B1 = stair(M, TL, { n: 24, a0: -0.6, top: 1.0 }), B2 = stair(M, TR, { n: 24, a0: Math.PI + 0.6, dir: -1, top: 1.0 });
  const mk = (p, c) => Array.from({ length: 20 }, () => { const m = mesh(new THREE.ConeGeometry(0.1, 0.3, 10).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true }), p); m.castShadow = false; return m; }), h1 = mk(TL, '#ffd35a'), h2 = mk(TR, '#8fd0ff');

  // ---- a mason and his steps: each one goes round the post on the one below
  const yard = new THREE.Group(); dark(yard); lamps(yard, V(2.6, 6.8, 6.8), V(0, 1.4, 0), { power: 190, fill: 15, angle: 0.8 });
  const C = stair(M, yard, { n: 15, a0: -0.9, wall: false }), dust = puffs(yard, { at: V(0, 0, 0), n: 8, r: 0.3, size: 0.18, rise: 0.4, color: '#cbbfa8', opacity: 0.4, key: 'stepdust' });

  const base = { group: tower, indoor: 1, radius: 7 }, tag = () => P.root.position.clone().add(V(0, 1.98, 0));
  const PK = A.at(KP, 1.1), near = move(V(0.9, 2.35, 5.6), V(0.35, 1.85, 0.6), V(0.7, 2.25, 5.0), V(0.35, 1.85, 0.6), 42), pose = (t, o) => { on(P, KP, 1.1, 0.12); talk(P, t, o); };
  return {
    ask: {
      ...base, phase: 0.2, cam: (u) => { const a = lerp(0.35, -0.2, ease(u)); return { pos: V(Math.sin(a) * 9.6, lerp(4.6, 3.8, u), Math.cos(a) * 9.6), look: V(0, 2.5, 0), fov: 44 }; },
      update(t) { show({ helix: 1 }); arrows(t * 1.6); },
    },
    teller: { ...base, name: tag, cam: near, update(t, u) { show({ p: 1 }); const w = ramp(u, 0.6, 0.72); pose(t, { r: V(lerp(0.4, 0.5, w), lerp(0.85, 1.3 + 0.08 * Math.sin(t * 9), w), lerp(0.25, 0.3, w)), l: V(-0.4, 0.85, 0.25) }); } },
    story: {
      ...base, cam: move(V(0.6, 3.9, 7.0), V(0, 2.2, 0.2), V(0.1, 3.7, 6.2), V(0, 2.2, 0.3), 42),
      update(t, u, line, d) {
        show({ p: 1, e: 1, sp: 1, se: 1 });
        // the climb goes round the front from right to left: the enemy lower on the right, the guard above on the left
        const ke = 2.35, kg = 6.35;
        on(E, ke, 1.12, A.face(ke) + 0.05); on(P, kg, 1.12, A.face(kg) + Math.PI + 0.1);
        P.body.position.y = 0.58; E.body.position.y = 0.58;
        // twice the enemy swings from the right and the post stops the blade; then the guard's own swing comes down free
        const n = u < 0.52 ? clamp01((u - 0.08) / 0.4) * 2 : 0, f = n % 1, sw = u < 0.52 && n < 2 ? (f < 0.55 ? -ease(f / 0.55) : lerp(-1, 1, ease((f - 0.55) / 0.2))) * (f < 0.75 ? 1 : 1 - 0.0) : 0, back = f > 0.75 ? 1 - ease((f - 0.75) / 0.25) : 1, e = sw * back;
        E.body.rotation.set(0.06, -0.3 * e, 0); hold(E, sE, V(lerp(0.42, 0.3, clamp01(e)), 1.32 + 0.1 * Math.max(0, -e), lerp(0.36, 0.46, clamp01(e)) - 0.3 * Math.max(0, -e)), V(lerp(0.55, -0.1, clamp01(e)) + 0.35 * Math.max(0, -e), 1.0, lerp(0.35, 0.95, clamp01(e)) - 0.9 * Math.max(0, -e))); reach(E, 'l', V(-0.36, 1.05, 0.34));
        const g1 = ramp(u, 0.56, 0.66), g2 = Math.pow(span(u, 0.7, 0.75), 1.5), g3 = ramp(u, 0.82, 0.94);
        const strike = g2 * (1 - g3), lift = g1 * (1 - g2);
        P.body.rotation.set(0.08 + 0.22 * strike, 0.35 * lift - 0.25 * strike, 0); hold(P, sP, V(0.4 + 0.1 * lift - 0.08 * strike, 1.22 + 0.42 * lift - 0.12 * strike, 0.4 - 0.25 * lift + 0.14 * strike), V(0.2 + 0.5 * lift - 0.2 * strike, 1 - 0.55 * strike, 0.35 - 0.8 * lift + 1.0 * strike)); reach(P, 'l', V(-0.36, 1.05, 0.34));
        if (strike > 0 || u > 0.75) { const duck = ramp(u, 0.71, 0.76); E.body.position.y = 0.58 - 0.16 * duck; E.body.rotation.x = 0.06 + 0.4 * duck; legIK(E, [[-0.12, 0.06], [0.12, -0.08]]); hold(E, sE, V(0.3, 1.0, 0.4), V(0.2, 0.6, 0.6)); reach(E, 'l', V(-0.12, 1.42, 0.3)); }
        for (const h of [0.08 + 0.2 * 0.75, 0.08 + 0.2 * 1.75]) { const s = (u - h) * d; if (s > 0 && s < 0.4) clang.at(s); }
      },
      notes: [note('The wall is in the way', V(0.05, 2.5, 0.35), 0.2, 0.5, { kind: 'bad', free: true }), note('Free arm', () => sP.position.clone().add(V(0, 0.55, 0)), 0.6, 0.98, { kind: 'good', free: true })],
      hits: () => [[0.23, 'clang'], [0.43, 'clang'], [0.75, 'axe']],
    },
    doubt: {
      group: T.g, radius: 8, cam: move(V(0.6, 8.6, 7.2), V(0, 0.8, 0), V(-0.2, 7.8, 5.8), V(0, 0.8, 0)),
      update(t, u) { T.show('doubt', t); pages.forEach(({ m, x, z, r }, i) => { const f = span(u, 0.04 + 0.075 * i, 0.16 + 0.075 * i), k = 1 - (1 - f) ** 2; m.visible = f > 0; m.position.set(x + 1.2 * (1 - k) * (i % 2 ? 1 : -1), 0.02 + 0.034 * i + 4.6 * (1 - k), z); m.rotation.set(0.5 * (1 - k) * Math.sin(i), r + 1.2 * (1 - k), 0.35 * (1 - k)); }); const b = ramp(u, 0.76, 0.84); q.visible = b > 0; q.position.set(pages[8].x, 0.02 + 0.034 * 8 + 0.03, pages[8].z); q.rotation.set(-Math.PI / 2, 0, pages[8].r); q.scale.setScalar(Math.max(0.01, b)); },
      notes: [note('Nobody wrote it down', V(0, 1.5, 0), 0.4, 0.74, { kind: 'bad', free: true })],
      hits: () => pages.map((_, i) => [0.16 + 0.075 * i, 'chisel']),
    },
    fencer: {
      group: T.g, radius: 8, cam: move(V(1.0, 4.2, 11.4), V(0.1, 2.0, 0), V(0.2, 3.6, 9.6), V(0.1, 2.05, 0)),
      update(t, u) {
        T.show('fencer', t);
        // three lunges at the book: the blade bends and springs back
        const en = u < 0.3 ? 0 : (u - 0.3) / 0.62, n = Math.min(2.999, en * 3), f = n % 1, hit = en > 0 && en < 1 ? Math.sin(Math.PI * clamp01((f - 0.25) / 0.45)) : 0, slide = ramp(u, 0.12, 0.3);
        bendFoil(0.55 * hit + 0.04 * Math.sin(t * 24) * (f > 0.7 && en > 0 ? 1 - f : 0)); foil.position.set(lerp(7.5, 4.05, slide) - 0.85 * hit + 1.05, lerp(3.4, 1.35, slide), 1.35); foil.rotation.set(0, 0.42, -0.05);
      },
      notes: [note('A book, not a castle', V(0.1, 4.0, 0), 0.14, 0.5), note('A fencer’s idea', V(0.1, 4.0, 0), 0.54, 1, { kind: 'good' })],
      hits: () => [0.42, 0.62, 0.83].map((x) => [x, 'chisel']),
    },
    both: {
      group: two, indoor: 1, radius: 9, cam: move(V(0, 6.0, 17.5), V(0, 2.7, 0), V(0, 5.2, 16.0), V(0, 2.7, 0), 44),
      update(t, u) { arrows(t * 1.8, B1, 24, h1, 1); arrows(t * 1.8, B2, 24, h2, ramp(u, 0.3, 0.42)); },
      notes: [note('Clockwise', V(-2.25, 6.6, 0), 0.08, 1, { free: true }), note('The other way', V(2.25, 6.6, 0), 0.32, 1, { free: true, kind: 'good' })],
    },
    why: {
      group: yard, indoor: 1, radius: 7, cam: move(V(0.9, 4.6, 8.0), V(0, 1.4, 0), V(0.2, 4.4, 8.8), V(0, 1.7, 0), 44),
      update(t, u) {
        const n = C.steps.length, k = 2 + span(u, 0.02, 0.94) * (n - 2);
        C.steps.forEach(({ st, drum }, i) => { const f = clamp01(k - i), e = f < 0.75 ? ease(f / 0.75) : 1; st.visible = drum.visible = f > 0; st.position.y = (i + 1) * DY + 1.5 * (1 - e); drum.position.y = (i + 0.5) * DY + 1.5 * (1 - e); });
        const i = Math.floor(k), f = k - i; dust.g.position.copy(C.at(Math.min(n - 1, i), 1.0)); dust.at(t, i < n && f > 0.7 ? 1 : f < 0.3 ? 0.5 : 0);
      },
      notes: [note('Easier to walk?', V(0, 4.1, 0), 0.2, 0.45, { free: true }), note('Just a habit?', V(0, 4.1, 0), 0.48, 0.74, { free: true }), note('Nobody knows', V(0, 4.1, 0), 0.78, 1, { free: true, kind: 'bad' })],
      hits: () => Array.from({ length: 12 }, (_, i) => [0.02 + (0.92 * (i + 0.75)) / 13, 'chisel']),
    },
    joke: {
      ...base, name: tag, cam: near,
      update(t, u) {
        // the enemy comes up behind the guard's back; the guard hears, and looks round
        show({ p: 1, e: 1, sp: 1, se: 1 });
        const up = ramp(u, 0.12, 0.6), look = ramp(u, 0.62, 0.72), k = lerp(0.0, 1.35, up), ph = t * 7;
        on(E, k, 1.15, A.face(k)); E.root.position.y = lerp(DY, 1.35 * DY + DY, up) + 0.02; legIK(E, [[-0.09, 0.1 * Math.sin(ph) * (up < 1 ? 1 : 0)], [0.09, -0.1 * Math.sin(ph) * (up < 1 ? 1 : 0)]]); hold(E, sE, V(0.36, 1.1, 0.36), V(0.1, 1, 0.25)); reach(E, 'l', V(-0.34, 0.95, 0.3));
        pose(t, { r: V(0.38, lerp(1.0, 1.18, look), 0.36), l: V(-0.4, lerp(0.85, 1.25, look), 0.25), turn: 0.0 }); P.head.rotation.y = 0.75 * look; P.hat.rotation.y = 0.75 * look;
        hold(P, sP, V(0.38, 0.95, 0.36), V(0.1, 1, 0.2));
      },
    },
    end: { ...base, name: null, cam: near, update(t) { show({ p: 1 }); P.head.rotation.y = P.hat.rotation.y = 0; pose(t, { r: V(0.46 + 0.07 * Math.sin(t * 8), 1.62, 0.22), l: V(-0.4, 0.85, 0.25) }); } },
  };
}
