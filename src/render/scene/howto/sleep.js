// "Why did people sleep twice every night?" (src/sim/howto.js, episode 'sleep'): a street at night with the crier, one bedroom from dusk to
// dawn, a pile of old books, and two sleeps that become one.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { reach } from '../stories/masterpiece.js';
import { rig, legIK, nod } from '../work.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tableSet, blaze, sheet, makeTeller, talk, note } from './kit.js';

/** A clapper bell on a wooden handle, the grip at the origin, the mouth down. */
function bell(M, parent) {
  const g = group(parent), b = std('#c79a3a', { roughness: 0.35, metalness: 0.6, envMapIntensity: 2.5, side: THREE.DoubleSide });
  mesh(cylGeo(0.018, 0.022, 0.13, 8), M.wood, g, 0, 0, 0);
  mesh(new THREE.LatheGeometry([[0, 0], [0.035, -0.005], [0.05, -0.05], [0.058, -0.1], [0.085, -0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 24), b, g, 0, -0.06, 0);
  mesh(new THREE.SphereGeometry(0.017, 10, 8), M.iron, g, 0, -0.19, 0);
  return g;
}

export function buildSleep({ M, teller }) {
  const glowM = () => new THREE.MeshBasicMaterial({ color: '#ffbf63' });
  // ---- the street: five houses in a row, their windows, wet cobbles; the crier with a lantern
  const street = new THREE.Group(), b = new Builder(), wins = [], cobble = std('#6a665f', { roughness: 0.75 });
  const floor = mesh(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), std('#4c4840', { roughness: 0.9 }), street, 0, -0.02, 0); floor.castShadow = false;
  { const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 5).scale(0.13, 0.05, 0.11), cobble, 1500), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); for (let i = 0; i < 1500; i++) { const x = (i % 50) * 0.26 - 6.4 + 0.13 * (Math.floor(i / 50) % 2), z = Math.floor(i / 50) * 0.24 - 2.0; im.setMatrixAt(i, m4.compose(V(x + 0.03 * rand01('cb', i), 0, z + 0.03 * rand01('cb', i, 'z')), q.setFromAxisAngle(V(0, 1, 0), i), V(1, 1, 1))); im.setColorAt(i, c.setScalar(0.7 + 0.5 * rand01('cb', i, 'c'))); } im.receiveShadow = true; im.frustumCulled = false; street.add(im); }
  const FZ = -2.6; // the houses' front
  const house = (x, w, h, tone, i) => {
    b.add('stone', boxGeo(w, 0.5, 3), x, 0.25, FZ - 1.5); b.add(tone, boxGeo(w - 0.04, h - 0.5, 3), x, 0.5 + (h - 0.5) / 2, FZ - 1.52);
    for (const y of [0.55, 2.55, h - 0.08]) b.add('woodDark', boxGeo(w, 0.16, 0.1), x, y, FZ + 0.03);
    for (const s of [-1, 1]) b.add('woodDark', boxGeo(0.16, h - 0.5, 0.1), x + s * (w / 2 - 0.08), 0.5 + (h - 0.5) / 2, FZ + 0.03);
    b.add('woodDark', boxGeo(0.11, 1.9, 0.09), x - w * 0.26, 1.55, FZ + 0.02, 0, 0, 0.42);
    // a gable with its thatch
    for (let k = 0; k < 6; k++) b.add(tone, boxGeo((w - 0.1) * (1 - k / 6), 0.27, 0.3), x, h + 0.13 + k * 0.26, FZ - 0.2);
    for (const s of [-1, 1]) b.add('roofTile', boxGeo(Math.hypot(w / 2, 1.6) + 0.35, 0.16, 3.4), x + s * w * 0.25, h + 0.86, FZ - 1.45, 0, 0, -s * Math.atan2(1.6, w / 2));
    const door = i % 2 ? w * 0.22 : -w * 0.22; b.add('woodDark', boxGeo(0.86, 1.85, 0.1), x + door, 0.93, FZ + 0.05); b.add('woodDark', boxGeo(1.06, 0.12, 0.14), x + door, 1.92, FZ + 0.05);
    for (const [wx, wy] of [[-door, 1.55], [0, 3.35]]) { const m = mesh(new THREE.PlaneGeometry(0.72, 0.8), glowM(), street, x + wx, wy, FZ + 0.03); m.castShadow = false; for (const s of [-1, 1]) { b.add('woodDark', boxGeo(0.07, 0.94, 0.1), x + wx + s * 0.4, wy, FZ + 0.05); b.add('woodDark', boxGeo(0.87, 0.07, 0.1), x + wx, wy + s * 0.43, FZ + 0.05); } b.add('woodDark', boxGeo(0.04, 0.8, 0.06), x + wx, wy, FZ + 0.05); b.add('woodDark', boxGeo(0.72, 0.04, 0.06), x + wx, wy, FZ + 0.05); wins.push({ m, x: x + wx, y: wy }); }
  };
  [[-7.2, 3.4, 4.4, 'plaster'], [-3.6, 3.6, 4.8, 'clothIvory'], [0, 3.4, 4.5, 'plaster'], [3.5, 3.4, 5.0, 'clothIvory'], [7.0, 3.4, 4.5, 'plaster']].forEach((h, i) => house(...h, i));
  street.add(b.build(M));
  const wl = [new THREE.PointLight('#ffb35a', 0, 0, 2), new THREE.PointLight('#ffb35a', 0, 0, 2)]; wl[0].position.set(0.6, 1.8, FZ + 1.0); wl[1].position.set(0, 3.4, FZ + 1.0); street.add(...wl);
  const moon = new THREE.SpotLight('#a9c0ff', 2.0, 0, 0.7, 0.8, 0), sky = new THREE.HemisphereLight('#7f97d6', '#2f3340', 0.85); moon.castShadow = true; moon.position.set(-9, 13, 12); moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03; moon.shadow.camera.near = 1; moon.shadow.camera.far = 50; street.add(moon, moon.target, sky);
  const lit = (i, k) => { const { m } = wins[i]; m.material.color.set('#ffbf63').multiplyScalar(lerp(0.035, 1, k)); if (k < 0.02) m.material.color.set('#0c1018'); };
  const P = makeTeller(M, teller); street.add(P.root);
  const lan = group(street), bl = bell(M, street), ll = new THREE.PointLight('#ffb869', 1.3, 0, 2); street.add(ll);
  mesh(cylGeo(0.075, 0.085, 0.03, 10), M.iron, lan, 0, -0.3, 0); mesh(cylGeo(0.02, 0.08, 0.07, 10), M.iron, lan, 0, -0.06, 0); mesh(new THREE.TorusGeometry(0.04, 0.007, 6, 16), M.iron, lan, 0, 0.0, 0);
  for (let i = 0; i < 4; i++) mesh(cylGeo(0.007, 0.007, 0.21, 5), M.iron, lan, 0.068 * Math.cos(i * 1.57 + 0.78), -0.19, 0.068 * Math.sin(i * 1.57 + 0.78));
  mesh(cylGeo(0.022, 0.024, 0.09, 8), M.clothIvory, lan, 0, -0.24, 0); mesh(new THREE.SphereGeometry(0.024, 10, 8).scale(1, 1.8, 1), M.flame, lan, 0, -0.165, 0).castShadow = false;
  const carry = (t, x, z, yaw, { l = V(-0.42, 1.0, 0.36), r = V(0.38, 0.95, 0.3), ring = 0, walk = 0 } = {}) => {
    P.root.visible = lan.visible = bl.visible = true; P.root.position.set(x, 0, z); P.root.rotation.set(0, yaw, 0);
    talk(P, t, { l, r: r.clone().add(V(0, 0, 0.03 * Math.sin(t * 22) * ring)) });
    P.body.position.y = 0.6 + lerp(0.02, 0.015 * Math.abs(Math.sin(t * 6)), walk); legIK(P, [[-0.09, 0.2 * walk * Math.sin(t * 6)], [0.09, -0.2 * walk * Math.sin(t * 6)]]);
    P.root.updateMatrixWorld(true); street.updateMatrixWorld(true);
    lan.position.copy(street.worldToLocal(P.l.hand.getWorldPosition(V()))).add(V(0, -0.05, 0)); lan.rotation.set(0.06 * Math.sin(t * 3), 0, 0.05 * Math.sin(t * 2.3)); ll.position.copy(lan.position).add(V(0.12, -0.2, 0.62));
    bl.position.copy(street.worldToLocal(P.r.hand.getWorldPosition(V()))); bl.rotation.set(0.5 * Math.sin(t * 22) * ring, yaw, 0.1);
  };
  // the neighbours' door, in the middle house: a leaf that opens on a lit hall, with somebody in it
  const N1 = rig(M, '#7a5a34'), N2 = rig(M, '#5b6d82'), DX = -3.4 * 0.22; street.add(N1.root, N2.root);
  const hall = group(street, DX, 0, FZ), hallM = new THREE.MeshBasicMaterial({ color: '#e09a48' }), leaf = group(street, DX - 0.4, 0, FZ + 0.12), hallL = new THREE.PointLight('#ffb35a', 0, 0, 2);
  mesh(new THREE.PlaneGeometry(0.8, 1.82), hallM, hall, 0, 0.93, 0.112).castShadow = false; hallL.position.set(0.1, 2.15, 0.95); hall.add(hallL);
  mesh(boxGeo(0.8, 1.82, 0.06), M.wood, leaf, 0.4, 0.93, 0.04); for (const y of [0.45, 1.4]) mesh(boxGeo(0.7, 0.06, 0.02), M.iron, leaf, 0.38, y, 0.08); mesh(new THREE.TorusGeometry(0.05, 0.011, 6, 16), M.iron, leaf, 0.7, 0.95, 0.085);

  // ---- the bedroom: a wide bed, a hearth, one window whose sky goes from dusk to dawn
  const room = new THREE.Group(), rb = new Builder(), BX = -0.55, BZ = -0.55, CX = -1.0, CZ = 0.56; // the bed's middle; its head to the left wall; the candle's table
  rb.add('woodDark', boxGeo(6, 0.06, 5.4, 2), 0, -0.03, 0.4); rb.add('plaster', boxGeo(6, 3.2, 0.2), 0, 1.6, -2.3); rb.add('plaster', boxGeo(0.2, 3.2, 5.4), -3.0, 1.6, 0.4); rb.add('plaster', boxGeo(0.2, 3.2, 5.4), 3.0, 1.6, 0.4); rb.add('plaster', boxGeo(6, 0.1, 5.4), 0, 3.25, 0.4);
  for (const x of [-2.85, -0.95, 0.95, 2.85]) rb.add('woodDark', boxGeo(0.17, 3.2, 0.1), x, 1.6, -2.17); for (const z of [-1.4, 0, 1.4]) rb.add('woodDark', boxGeo(6, 0.18, 0.18), 0, 3.1, z); rb.add('woodDark', boxGeo(6, 0.16, 0.1), 0, 2.35, -2.17);
  for (const z of [-1.5, -0.1, 1.3, 2.7]) rb.add('woodDark', boxGeo(0.1, 3.2, 0.17), -2.87, 1.6, z); rb.add('woodDark', boxGeo(0.1, 0.16, 5.4), -2.87, 2.35, 0.4); rb.add('clothRed', boxGeo(0.05, 1.5, 1.05), -2.86, 1.45, 2.0); rb.add('wood', boxGeo(0.45, 0.75, 1.0), -2.6, 0.37, 2.0); // the left wall: its timbers, a hanging, a chest
  // the bed: posts, boards, a straw mattress, pillows at the left
  for (const [x, z, h] of [[-1.15, -0.8, 1.15], [-1.15, 0.8, 1.15], [1.15, -0.8, 0.8], [1.15, 0.8, 0.8]]) rb.add('woodDark', cylGeo(0.06, 0.07, h, 10), BX + x, h / 2, BZ + z);
  rb.add('wood', boxGeo(0.07, 0.75, 1.55), BX - 1.15, 0.72, BZ); rb.add('wood', boxGeo(0.07, 0.4, 1.55), BX + 1.15, 0.5, BZ); for (const s of [-1, 1]) rb.add('wood', boxGeo(2.3, 0.2, 0.07), BX, 0.42, BZ + s * 0.78); rb.add('hay', boxGeo(2.22, 0.2, 1.5), BX, 0.52, BZ);
  // the hearth in the back wall, on the right
  rb.add('stone', boxGeo(1.5, 0.2, 0.7), 1.95, 0.1, -1.85); for (const s of [-1, 1]) rb.add('stone', boxGeo(0.26, 1.3, 0.55), 1.95 + s * 0.62, 0.8, -1.92); rb.add('stone', boxGeo(1.6, 0.3, 0.6), 1.95, 1.55, -1.9); rb.add('stoneDark', boxGeo(1.0, 1.2, 0.06), 1.95, 0.8, -2.15); rb.add('stone', boxGeo(1.1, 1.6, 0.4), 1.95, 2.45, -2.0);
  rb.add('wood', cylGeo(0.17, 0.17, 0.05, 14), CX, 0.62, CZ); rb.add('woodDark', cylGeo(0.05, 0.08, 0.6, 8), CX, 0.3, CZ);
  for (let i = 0; i < 5; i++) rb.add('trunk', cylGeo(0.055, 0.06, 0.55, 8).rotateX(Math.PI / 2), 2.72 - 0.13 * (i % 3) - (i > 2 ? 0.06 : 0), 0.06 + (i > 2 ? 0.11 : 0), -1.2);
  room.add(rb.build(M)); mesh(new THREE.PlaneGeometry(6, 3.2).rotateY(Math.PI), std('#5c5344', { roughness: 1 }), room, 0, 1.6, 3.1).castShadow = false; // the fourth wall: seen from inside only
  for (const z of [-0.36, 0.36]) mesh(new THREE.SphereGeometry(1, 18, 12).scale(0.22, 0.1, 0.32), M.clothIvory, room, BX - 0.86, 0.68, BZ + z);
  const WX = -1.88, wGlass = mesh(new THREE.PlaneGeometry(0.95, 1.0), new THREE.MeshBasicMaterial({ color: '#223' }), room, WX, 1.72, -2.13), frame = new Builder(); wGlass.castShadow = false;
  for (const s of [-1, 1]) { frame.add('woodDark', boxGeo(0.09, 1.14, 0.12), WX + s * 0.51, 1.72, -2.11); frame.add('woodDark', boxGeo(1.1, 0.09, 0.12), WX, 1.72 + s * 0.53, -2.11); } frame.add('woodDark', boxGeo(0.045, 1.0, 0.05), WX, 1.72, -2.09); frame.add('woodDark', boxGeo(0.95, 0.045, 0.05), WX, 1.72, -2.09); room.add(frame.build(M));
  const disc = mesh(new THREE.CircleGeometry(0.1, 28), new THREE.MeshBasicMaterial({ color: '#f6f1d8', transparent: true }), room, WX + 0.24, 1.98, -2.125); disc.castShadow = false;
  const wLight = new THREE.PointLight('#8fa9e8', 4, 0, 2); wLight.position.set(WX, 1.9, -1.1); const roomSky = new THREE.HemisphereLight('#7f8fc0', '#3a2c20', 0.5), key = new THREE.SpotLight('#ffd9a8', 0, 0, 0.9, 0.8, 2); key.position.set(1.8, 2.9, 3.0); key.target.position.set(-0.4, 0.6, -0.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.camera.near = 0.3; key.shadow.camera.far = 12; room.add(wLight, roomSky, key, key.target);
  const candle = group(room, CX, 0.65, CZ); mesh(cylGeo(0.03, 0.033, 0.16, 12), M.clothIvory, candle, 0, 0.08, 0); mesh(cylGeo(0.07, 0.08, 0.02, 14), M.iron, candle, 0, 0.01, 0); const cf = mesh(new THREE.SphereGeometry(0.022, 10, 8).scale(1, 2, 1), M.flame, candle, 0, 0.2, 0); cf.castShadow = false; const cl = new THREE.PointLight('#ffb55e', 0, 0, 2); cl.position.set(0.15, 0.45, 0.15); candle.add(cl);
  const hearth = blaze(group(room, 1.95, 0.2, -1.8), { spots: [[0, 0, 0.3], [0.2, 0.04, 0.22], [-0.2, 0.02, 0.24]], power: 6, light: V(0.25, 0.6, 0.55), key: 'bedfire' }); const hlogs = [[-0.12, 0.06], [0.12, 0.06], [0, 0.16]].map(([x, y]) => mesh(cylGeo(0.055, 0.06, 0.5, 8).rotateX(Math.PI / 2), M.trunk, room, 1.95 + x, 0.2 + y, -1.8)); hlogs[2].rotation.y = 0.5;
  const log = mesh(cylGeo(0.055, 0.06, 0.5, 8).rotateZ(Math.PI / 2), M.trunk, room);
  // two who live here: nightcaps and long shirts; the bedcover follows them
  const A = rig(M, '#a89f8b'), B = rig(M, '#8f99a3'); room.add(A.root, B.root);
  for (const [Q, c] of [[A, M.clothRed], [B, M.clothBlue]]) { Q.hat.clear(); mesh(new THREE.SphereGeometry(0.24, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), c, Q.hat, 0, 1.005, -0.01); mesh(cylGeo(0.075, 0.17, 0.28, 16), c, Q.hat, 0.08, 1.26, -0.05).rotation.z = -0.7; mesh(new THREE.SphereGeometry(0.077, 14, 10), c, Q.hat, 0.17, 1.367, -0.05); mesh(new THREE.ConeGeometry(0.076, 0.4, 14), c, Q.hat, 0.29, 1.207, -0.05).rotation.z = -2.5; mesh(new THREE.SphereGeometry(0.05, 10, 8), M.clothIvory, Q.hat, 0.41, 1.047, -0.05); /* a long cap that hangs over */ }
  const CG = new THREE.PlaneGeometry(1.62, 2.16, 30, 48).rotateX(-Math.PI / 2), cp = CG.attributes.position, base = Float32Array.from(cp.array), cover = mesh(CG, std('#7c3b34', { roughness: 1, side: THREE.DoubleSide }), room, BX + 0.28, 0, BZ); cover.frustumCulled = false;
  // up: which of the two is out of the bed (0 in it .. 1 out); the cover sinks where nobody lies
  const setCover = (t, ua, ub) => { for (let i = 0; i < cp.count; i++) { const x = base[i * 3], z0 = base[i * 3 + 2], a = Math.abs(z0), z = Math.sign(z0) * Math.min(a, 0.78) * 1.115, hump = (z0, k) => (1 - k) * 0.42 * Math.exp(-(((z - z0) / 0.33) ** 4)) * lerp(1, 0.55, clamp01((x + 0.02) / 0.8)) * (1 + 0.1 * Math.sin(t * 1.7 + z0 * 9)); const hang = Math.max(0, a - 0.78); cp.setXYZ(i, x * 0.86 + 0.15, 0.675 + Math.max(hump(-0.36, ub), hump(0.36, ua)) + 0.01 * Math.sin(x * 9 + z * 13) - hang * (1.05 + 0.06 * Math.sin(x * 11)), z + Math.sign(z0) * hang * 0.12 * (1 + Math.sin(x * 11))); } cp.needsUpdate = true; CG.computeVertexNormals(); };
  const shins = group(room, 0.05, 0, BZ + 1.2); shins.visible = false; for (const s of [-1, 1]) { mesh(cylGeo(0.06, 0.07, 0.42, 10).rotateX(Math.PI / 2), std('#c99a78', { roughness: 0.8 }), shins, s * 0.1, 0.075, 0.42); mesh(new THREE.SphereGeometry(1, 12, 8).scale(0.06, 0.1, 0.07), std('#c99a78', { roughness: 0.8 }), shins, s * 0.1, 0.09, 0.66); } // bare legs behind him as he kneels
  const legs = (Q, on) => Q.root.children.forEach((c) => { if (c !== Q.body) c.visible = on; });
  const arm = (x, s) => V(x * lerp(0.75, 1, s), lerp(0.03, 0.2, s), lerp(0.05, 0.35, s)); // lying down, along the body and under the cover
  /** In bed: s 0 lying on the pillow .. 1 sitting up; z the side of the bed. */
  const inBed = (Q, z, s, t, o = {}) => {
    Q.root.visible = true; legs(Q, false); Q.root.position.set(BX + lerp(0.24, -0.2, ease(s)), 0.62, BZ + z); Q.root.rotation.set(0, Math.PI / 2, 0); Q.body.position.set(0, 0.04, 0); // hips on the mattress, the feet to the right
    const a = lerp(-1.5, -0.12, ease(s)); Q.body.rotation.set(a, 0, 0); Q.head.rotation.set(0, 0, 0); Q.hat.rotation.set(0, 0, 0); Q.head.position.set(0, 0, 0); Q.hat.position.set(0, 0, 0);
    if (s > 0.6) nod(Q, 0.05 * Math.sin(t * 4)); Q.head.rotation.y = Q.hat.rotation.y = o.look || 0;
    // the hands: on the cover beside the chest, or where told
    reach(Q, 'r', o.r || arm(0.3, s)); reach(Q, 'l', o.l || arm(-0.3, s));
  };
  /** The left hand of the one by the candle goes to it and back (w 0 on the cover .. 1 at the flame). */
  const toCandle = (s, w) => { if (w > 0) { A.body.rotation.z = 0.3 * w; A.root.updateMatrixWorld(true); reach(A, 'l', arm(-0.3, s).lerp(A.root.worldToLocal(room.localToWorld(V(CX + 0.03, 0.87, CZ - 0.03))), w)); } };
  const up = (Q, x, z, yaw, { kneel = 0, r, l, bend = 0.05, feet = [[-0.09, 0], [0.09, 0]] } = {}) => { Q.root.visible = true; legs(Q, !kneel); Q.root.position.set(x, kneel ? -0.3 : 0, z); Q.root.rotation.set(0, yaw, 0); Q.body.position.set(0, 0.62, 0); Q.body.rotation.set(bend, 0, 0); Q.head.rotation.set(0, 0, 0); Q.hat.rotation.set(0, 0, 0); Q.head.position.set(0, 0, 0); Q.hat.position.set(0, 0, 0); if (!kneel) legIK(Q, feet); reach(Q, 'r', r || V(0.36, 0.8, 0.15)); reach(Q, 'l', l || V(-0.36, 0.8, 0.15)); };
  const SKY = { dusk: '#c9683f', night: '#101a38', dawn: '#e7b27a' }, c0 = new THREE.Color(), c1 = new THREE.Color();
  const light = (t, { a = 'night', to = 'night', k = 0, cand = 0, fire = 0.35, dim = 1 }) => { c0.set(SKY[a]).lerp(c1.set(SKY[to]), k); wGlass.material.color.copy(c0); const day = (a === 'night' ? 0 : 1 - k) + (to === 'night' ? 0 : k); wLight.color.copy(c0).lerp(c1.set('#8fa9e8'), 1 - day); wLight.intensity = lerp(4, 7, day) * dim; disc.visible = day < 0.5; disc.material.opacity = 1 - clamp01(day / 0.5); const moonlit = (1 - cand) * (1 - day); roomSky.intensity = lerp(0.8, 1.2, day) + 1.0 * moonlit; cf.visible = cand > 0.05; cl.intensity = 1.2 * cand * (1 + 0.06 * Math.sin(t * 19)); key.intensity = 6 + 16 * cand + 14 * day + 9 * fire + 26 * moonlit; key.color.set('#ffd9a8').lerp(c1.set('#9fb4ec'), clamp01(1 - cand - day - fire * 0.7)); hearth.at(t, fire); };

  // ---- on the table: the pile of old books; the night as a long board with its two sleeps
  const T = tableSet(M, { power: 300 }), db = T.set('debate'), FNT = 'Cinzel, Georgia, serif', LINES = ['first sleep', 'primo sonno', 'premier sommeil', 'primo somno', 'first sleep', 'the first sleep'];
  const leafM = std('#7d725a', { roughness: 1, envMapIntensity: 0.3 }); // the edges of old pages, close under the lamp
  const books = Array.from({ length: 9 }, (_, i) => { const g = group(db), col = std(['#6e2a20', '#2f4a5c', '#5a4426', '#3f5a36', '#51325a'][i % 5], { roughness: 0.8 }), w = 2.7 - 0.12 * (i % 4), d = 2.0; mesh(boxGeo(w, 0.4, d), col, g, 0, 0.2, 0); mesh(boxGeo(w - 0.05, 0.3, d - 0.05), leafM, g, 0.08, 0.2, 0.06); return { g, x: 0.22 * (rand01('bk', i) - 0.5), r: 0.3 * (rand01('bk', i, 'r') - 0.5) }; });
  const pages = LINES.map((text, j) => { const s = sheet(560, 380, (c, w, h) => { c.fillStyle = '#e6d6ae'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(40,28,18,0.75)'; for (let y = 40; y < h - 20; y += 42) { if (y > 150 && y < 230) continue; for (let x = 34, i = 0; x < w - 60; i++) { const l = 24 + 46 * rand01('ln', j, y, i); c.fillRect(x, y, Math.min(l, w - 34 - x), 11); x += l + 13; } } c.fillStyle = '#f0c84a'; c.fillRect(24, 156, w - 48, 74); c.fillStyle = '#5a1610'; c.textAlign = 'center'; let px = 60; c.font = `700 ${px}px ${FNT}`; while (c.measureText(text).width > w - 80) c.font = `700 ${--px}px ${FNT}`; c.fillText(text, w / 2, 212); }, { color: '#8a8076' }); const m = mesh(new THREE.PlaneGeometry(2.3, 1.56), s.mat, db); return m; });
  const lp = T.set('lamps'), blue = std('#3c5fa8', { roughness: 0.9 }), blue2 = std('#3a5698', { roughness: 0.9 }), BAR = 4.4;
  mesh(boxGeo(BAR + 0.3, 0.7, 0.5, 3), std('#1d2440', { roughness: 0.9 }), lp, 0, 1.0, 0); mesh(boxGeo(BAR + 0.5, 0.12, 0.7), M.woodDark, lp, 0, 0.6, 0.02);
  const orb = (x, c, y) => { const m = mesh(new THREE.SphereGeometry(0.3, 24, 18), new THREE.MeshBasicMaterial({ color: c }), lp, x, y, 0.15); m.castShadow = false; return m; }; orb(-2.02, '#e9823c', 1.95); orb(2.02, '#ffd36a', 1.95);
  const s1 = mesh(boxGeo(1, 0.58, 0.3), blue, lp, 0, 1.0, 0.28), s2 = mesh(boxGeo(1, 0.58, 0.3), blue2, lp, 0, 1.0, 0.28);
  // the lamp: a dish of oil, then glass and brass
  const lamp = group(lp, 0, 2.5, -0.4), brass = std('#c79a3a', { roughness: 0.35, metalness: 0.5, envMapIntensity: 2.5 }); mesh(new THREE.LatheGeometry([[0, 0], [0.75, 0.02], [0.7, 0.14], [0.2, 0.24], [0.16, 0.55], [0.5, 0.75], [0.55, 1.05], [0.3, 1.22], [0.22, 1.3], [0, 1.3]].map(([x, y]) => new THREE.Vector2(x, y)), 32), brass, lamp); mesh(boxGeo(3.0, 0.12, 1.3), M.wood, lp, 0, 2.42, -0.4); for (const s of [-1, 1]) mesh(boxGeo(0.12, 2.4, 1.0), M.woodDark, lp, s * 1.3, 1.2, -0.5);
  const chimney = mesh(new THREE.LatheGeometry([[0.26, 0], [0.42, 0.35], [0.3, 0.8], [0.22, 1.7]].map(([x, y]) => new THREE.Vector2(x, y)), 32), new THREE.MeshStandardMaterial({ color: '#eef4f6', transparent: true, opacity: 0.2, roughness: 0.05, envMapIntensity: 2.5, side: THREE.DoubleSide, depthWrite: false }), lamp, 0, 1.3, 0); chimney.castShadow = false; chimney.renderOrder = 3;
  const lf = mesh(new THREE.SphereGeometry(0.13, 16, 12).scale(1, 2.1, 1), M.flame, lamp, 0, 1.5, 0), lpl = new THREE.PointLight('#ffc36a', 0, 0, 2); lf.castShadow = false; lpl.position.set(0, 1.9, 0.9); lamp.add(lpl);

  // both places in one group, one of them seen at a time: a shot may go from the one to the other
  const world = new THREE.Group(); world.add(street, room);
  const in_ = (place) => { street.visible = place === 'street'; room.visible = place === 'room'; shins.visible = leaf.visible = hall.visible = log.visible = false; hallL.intensity = 0; ll.intensity = 1.3; };
  const S1 = { group: world, phase: 1, indoor: 0, deep: 1, radius: 10 }, R1 = { group: world, phase: 1, indoor: 1, radius: 5 }, cuts = (l) => [l.word('talked') - 0.02, l.word('fed') - 0.01, l.word('went') - 0.02];
  const tag = () => P.root.position.clone().add(V(0, 2.0, 0)), folk = (v) => { N1.root.visible = N2.root.visible = v; }, dark = (f) => { wins.forEach((_, i) => lit(i, f(i))); const g = f(5) * 1.6, h = f(4) * 1.8; wl[0].intensity = h; wl[1].intensity = g; };
  const near = move(V(0.75, 1.6, 5.4), V(0.45, 1.25, 1), V(0.6, 1.55, 4.95), V(0.45, 1.25, 1), 42), bedCam = move(V(1.5, 2.25, 4.1), V(-1.02, 0.9, -0.5), V(1.1, 2.1, 3.7), V(-1.05, 0.88, -0.5), 48);
  const PILLOWS = { pos: V(0.55, 2.2, 2.35), look: V(-1.4, 1.02, -0.75) }, SITTING = { pos: V(1.2, 2.2, 3.7), look: V(-1.1, 1.22, -0.5) }; // near the two faces; and far enough for two who sit up
  const between = (p, q, k) => ({ pos: p.pos.clone().lerp(q.pos, k), look: p.look.clone().lerp(q.look, k), fov: 48 });
  return {
    ask: { flash: { of: 'wake', at: (l) => l.word('woke'), before: 1.25 } },
    teller: { ...S1, name: tag, cam: near, update(t, u) { in_('street'); folk(false); dark((i) => (i % 5 === 3 ? 0 : i === 4 ? ramp(u, 0.6, 0.66) : i === 5 ? ramp(u, 0.74, 0.8) : 1)); const k = ramp(u, 0.55, 0.66); const go = span(u, 0, 0.5); /* he comes up the street, stops, and the lantern shows the windows */ carry(t, lerp(-0.25, 0.45, go), lerp(-0.75, 1.0, go), lerp(0.38, 0.1, ramp(u, 0.42, 0.52)) - 0.35 * k, { walk: 1 - ramp(u, 0.44, 0.52), l: V(-0.42, lerp(1.05, 1.35, k), 0.38) }); } },
    first: {
      ...R1, cam(u) { const w = this.line.word('went'); return between({ pos: V(1.4, 2.25, 4.0), look: V(-1.04, 1.0, -0.5) }, PILLOWS, ramp(u, w, w + 0.3)); },
      update(t, u, line) { in_('room'); // under the cover at dusk; the one by the candle pinches it out, then lies down too
        const o = line.word('dark'), w = line.word('went'), s = 1 - ramp(u, w, w + 0.17), out = ramp(u, o - 0.02, o + 0.02); disc.position.set(WX - 0.25, 1.9, -2.125); light(t, { a: 'dusk', to: 'night', k: ramp(u, 0.02, 0.42), cand: 1 - out, fire: 0.4 }); setCover(t, 0, 0);
        inBed(A, 0.36, s, t); inBed(B, -0.36, 1 - ramp(u, o - 0.12, o + 0.06), t);
        toCandle(s, during(u, o - 0.12, w + 0.02, 0.08)); hlogs.forEach((m) => { m.visible = true; });
      },
      notes: [note('First sleep', V(BX - 0.75, 1.42, BZ - 0.2), (l) => l.word('first'), 1, { free: true, kind: 'good' })],
    },
    wake: {
      ...R1, cam(u) { const w = this.line.word('many'), no = this.line.word('and') - 0.02; if (u >= no) return near((u - no) / (1 - no)); const c = between(PILLOWS, SITTING, ramp(u, w - 0.03, w + 0.07)); c.pos.z -= 0.25 * span(u, 0, w); return c; },
      update(t, u, line) { // the moon goes across the window; then they wake, one after the other, and light the candle
        const no = line.word('and') - 0.02, bellToo = u >= no; this.indoor = bellToo ? 0 : 1; this.deep = bellToo ? 1 : 0;
        if (bellToo) { // the crier: his bell hangs still in his hand, and he shakes his head
          in_('street'); folk(false); dark((i) => (i === 4 || i === 5 ? 1 : i % 3 ? 0 : 1)); const w = ramp(u, no, no + 0.06), sh = 0.35 * Math.sin(t * 9) * during(u, no + 0.03, 0.97, 0.03); carry(t, 0.45, 1.0, 0.1, { r: V(0.4, lerp(0.95, 1.25, w), 0.42), l: V(-0.42, 1.05, 0.38) }); P.head.rotation.y = P.hat.rotation.y = sh; return;
        }
        in_('room'); const w = line.word('many'), k = line.word('woke'), s = ramp(u, w - 0.02, w + 0.055);
        disc.position.x = WX + lerp(-0.25, 0.24, ramp(u, 0, w)); disc.position.y = 1.9 + 0.12 * Math.sin(Math.PI * span(u, 0, w)); light(t, { cand: ramp(u, k, k + 0.03), fire: 0.25 }); setCover(t, 0, 0);
        inBed(A, 0.36, s, t, { look: 0.5 * during(u, w + 0.11, k - 0.05, 0.04) }); toCandle(s, during(u, k - 0.09, k + 0.13, 0.06)); inBed(B, -0.36, ramp(u, w + 0.05, w + 0.18), t, { look: -0.4 * during(u, k, 1.2, 0.06) });
      },
      notes: [note('Middle of the night', V(WX + 0.5, 2.5, -1.9), (l) => l.word('middle') - 0.02, (l) => l.word('and') - 0.02, { free: true })],
    },
    busy: { // the four things they did, one after the other; for the neighbours we go out into the street
      ...R1,
      cam(u) { const [talked, fed, out] = cuts(this.line); return u < talked ? { pos: V(1.75, 1.45, -1.2), look: V(-0.1, 0.84, 0.35), fov: 50 } : u < fed ? { pos: V(1.4, 1.75, 2.3), look: V(-0.7, 0.95, -0.6), fov: 44 } : u < out ? { pos: V(2.35, 1.45, 1.35), look: V(1.55, 0.78, -1.6), fov: 48 } : { pos: V(-0.1, 1.8, 4.3), look: V(-0.45, 1.3, -2), fov: 46 }; },
      update(t, u, line) {
        const [talked, fed, CUT] = cuts(line), out = u >= CUT;
        this.indoor = out ? 0 : 1; this.deep = out ? 1 : 0;
        if (out) { // a knock, the door opens, a friend stands in the light
          in_('street'); P.root.visible = lan.visible = bl.visible = false; ll.intensity = 0;
          dark((i) => (i === 4 || i === 5 ? 1 : i % 3 ? 0 : 1)); wl[0].intensity = 0.15; /* the friend stands right at this window's lamp */
          const op = ramp(u, CUT + 0.14, CUT + 0.22), kn = u < CUT + 0.085 ? 0.05 * Math.max(0, Math.sin(t * 20)) : 0, hi = ramp(u, CUT + 0.22, CUT + 0.29), aside = ramp(u, CUT + 0.085, CUT + 0.145); /* out of the way before the door swings */
          leaf.visible = true; leaf.rotation.y = -1.9 * op; hall.visible = true; hallL.intensity = 0.55 * op;
          // the friend steps to the right of the door, so that both are seen
          up(N1, DX + lerp(0.3, 0.98, aside), FZ + lerp(0.85, 1.15, aside), Math.PI + 0.85 * aside, { r: V(lerp(0.12, 0.36, op), lerp(1.3, 0.82, op), lerp(0.5 + kn, 0.15, op)), l: V(-0.4, lerp(0.8, 1.5 + 0.06 * Math.sin(t * 9), hi), 0.2) }); up(N2, DX, FZ + lerp(0.28, 0.36, ramp(op, 0.5, 1)), 0.45 * hi, { r: V(0.36, 0.85, 0.2), l: V(-0.4, lerp(0.85, 1.5 + 0.06 * Math.sin(t * 9 + 1), hi), 0.25) }); N2.root.visible = op > 0.5; // already inside, uncovered by the leaf
          return;
        }
        in_('room'); setCover(t, u < talked || u >= fed ? 1 : 0, 0);
        const L = CUT - fed, drop = fed + 0.42 * L; // the log lands
        light(t, { cand: 1, fire: u < fed ? 0.2 : lerp(0.2, 0.6, ramp(u, drop, drop + 0.25 * L)) }); hlogs[2].visible = u > drop;
        if (u < talked) { up(A, 0.05, BZ + 1.2, Math.PI, { kneel: 1, bend: 0.1, r: V(0.04, 1.36, 0.46), l: V(-0.04, 1.36, 0.46) }); shins.visible = true; nod(A, 0.25 + 0.03 * Math.sin(t * 2)); inBed(B, -0.36, 0, t); }
        else if (u < fed) { inBed(A, 0.36, 1, t, { look: 0.75, r: V(0.3, 0.45 + 0.1 * Math.sin(t * 5), 0.4) }); inBed(B, -0.36, 1, t + 2, { look: -0.75, l: V(-0.3, 0.42 + 0.08 * Math.sin(t * 4), 0.4) }); }
        else { // a log into the hearth, then the hands to the heat
          const g = ramp(u, fed + 0.05 * L, drop - 0.04 * L), k = ramp(u, drop + 0.1 * L, drop + 0.35 * L), h = V(0.14, lerp(lerp(0.95, 0.55, g), 0.95, k), lerp(0.4, 0.62, g));
          up(A, 1.12, -1.12, Math.PI - 0.95, { bend: 0.6 * g * (1 - 0.8 * k), r: h, l: h.clone().setX(-0.14) }); inBed(B, -0.36, 1, t);
          log.visible = u < drop; A.root.updateMatrixWorld(true); log.position.copy(room.worldToLocal(A.r.hand.getWorldPosition(V()))).add(V(0.12, 0.05, -0.02)); { const f = ramp(u, drop - 0.13 * L, drop); log.position.lerp(V(1.95, 0.36, -1.8), f); log.position.y += 0.06 * Math.sin(Math.PI * f); log.rotation.set(0, lerp(0.5, Math.PI / 2 + 0.5, f), 0); }
        }
      },
      hits: (l) => { const [, fed, out] = cuts(l); return [[out + 0.03, 'chisel'], [out + 0.07, 'chisel'], [fed + 0.42 * (out - fed), 'thud']]; },
    },
    second: {
      ...R1, cam: (u) => between(bedCam(u), PILLOWS, ramp(u, 0.3, 0.58)), // near the two faces as they lie down
      update(t, u) { in_('room'); const s = 1 - ramp(u, 0.32, 0.5), out = ramp(u, 0.19, 0.24); light(t, { a: 'night', to: 'dawn', k: ramp(u, 0.6, 0.95), cand: 1 - out, fire: 0.5 * (1 - ramp(u, 0.5, 0.8)) }); setCover(t, 0, 0); inBed(A, 0.36, s, t); toCandle(s, during(u, 0.08, 0.32, 0.08)); inBed(B, -0.36, 1 - ramp(u, 0.06, 0.26), t); },
      notes: [note('Second sleep', V(BX - 0.75, 1.42, BZ - 0.2), 0.46, 0.98, { free: true, kind: 'good' })],
    },
    debate: {
      group: T.g, radius: 8, cam: move(V(0.8, 5.0, 11.8), V(0, 2.5, 0), V(-0.2, 4.4, 10.6), V(0, 2.7, 0)),
      update(t, u) {
        T.show('debate', t);
        books.forEach(({ g, x, r }, i) => { const f = span(u, 0.045 * i - 0.06, 0.02 + 0.045 * i); g.visible = f > 0; g.position.set(x, 0.41 * i + 4 * (1 - f) ** 2 * 1.0, -0.8); g.rotation.y = r; });
        // the pages come out one after the other with the same two words
        pages.forEach((m, j) => { const f = ramp(u, 0.46 + 0.07 * j, 0.54 + 0.07 * j), side = j % 2 ? 1 : -1; m.visible = f > 0; m.position.set(lerp(0, side * 0.98, f), lerp(1.8, 1.85 + 1.06 * Math.floor(j / 2) + 0.12 * (j % 2), f), lerp(-0.4, 1.1 - 0.18 * Math.floor(j / 2), f)); m.rotation.set(-0.12, -side * 0.12, side * -0.05); m.scale.setScalar(Math.max(0.01, f * 0.82)); });
      },
      hits: () => books.map((_, i) => [0.02 + 0.045 * i, 'thud']),
    },
    lamps: {
      group: T.g, radius: 8, cam: move(V(0.6, 4.0, 12.8), V(0, 2.3, 0), V(-0.2, 3.7, 12.0), V(0, 2.35, 0)),
      update(t, u) {
        T.show('lamps', t);
        // the evenings grow longer: the first sleep starts later and later, until it touches the second
        const l = ramp(u, 0.08, 0.36), j = ramp(u, 0.5, 0.86), W = 1.35;
        s1.scale.x = s2.scale.x = W; s1.position.x = lerp(-1.95, -0.75, 0.25 * l + 0.75 * j) + W / 2; s2.position.x = 0.6 + W / 2;
        lf.scale.setScalar(lerp(0.45, 1.25, l) * (1 + 0.05 * Math.sin(t * 21))); lpl.intensity = lerp(4, 34, l); chimney.visible = false; // a glass chimney is far too late
      },
      notes: [note('Better lamps', V(0, 5.6, -0.4), 0.12, 0.42, { free: true }), note('Sleep', V(-1.1, 1.35, 0.4), 0.04, 0.46), note('Sleep', V(1.15, 1.35, 0.4), 0.04, 0.46), note('Dusk', V(-2.02, 2.22, 0.15), 0.04, 0.9), note('Dawn', V(2.02, 2.22, 0.15), 0.04, 0.9), note('One long sleep', V(0.5, 1.35, 0.4), 0.76, 1, { kind: 'good' })],
      hits: () => [[0.86, 'thud']],
    },
    joke: { ...S1, name: tag, cam: near, hits: (l) => [[l.word('medieval') + 0.2, 'handbell']], update(t, u, line) { // a pull at the bell after the last word
      const m = line.word('medieval') + 0.18; in_('street'); folk(false); dark((i) => (i === 5 ? ramp(u, 0.3, 0.34) : i % 5 === 3 || i === 4 ? 0 : 0.5)); const w = during(u, m - 0.1, 1.1, 0.08); carry(t, 0.45, 1.0, 0.1, { ring: during(u, m, m + 0.16, 0.03), l: V(-0.42, 1.05, 0.38), r: V(lerp(0.38, 0.42, w), lerp(0.95, 1.3, w), 0.4) }); } },
    end: { ...S1, name: null, cam: near, update(t) { in_('street'); folk(false); dark((i) => (i % 5 === 3 ? 0 : 1)); carry(t, 0.45, 1.0, 0.1); reach(P, 'r', V(0.46 + 0.07 * Math.sin(t * 8), 1.62, 0.22)); bl.visible = false; } },
  };
}
