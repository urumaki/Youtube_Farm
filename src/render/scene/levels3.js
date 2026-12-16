// Trade levels, wave 3 (owner 2026-12-02, docs/superpowers/specs/2026-12-02-trade-levels-design.md): the scholar, the hunter,
// the executioner (comic), the miner, the cook, the crier, the shepherd, the engineer, the beekeeper and the peasant. The same
// kinds of piece as levels.js and levels2.js: worn (W, on the rig: body frame, the torso -0.09..0.81, the head at 1.04) and
// set (S, frame 'work': laid out as the camera sees a croft shot, `cam(d, l, r)`; the cook's also at a shop front, `shop`).
// Medieval, nothing magic, nobody hurt: the hunter's yard keeps shed antlers and feathers, the executioner chops pumpkins.
import * as THREE from 'three';
import { cylGeo, boxGeo, gableGeo, sheep } from './kit.js';
import { mat, steel, brass, KINGDOM_BLUE, KINGDOM_GOLD, cam, mesh, group, dog, horse, donkey, quadruped, crate, barrel, posts, onHat, tagged } from './levelKit.js';

const table = (M, g, w, d, h = 0.78, top = M.wood) => {
  mesh(boxGeo(w, 0.06, d).translate(0, h, 0), top, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(boxGeo(0.06, h, 0.06).translate(sx * (w / 2 - 0.06), h / 2, sz * (d / 2 - 0.06)), M.woodDark, g);
};
const shelf = (M, g, w, ys, h) => {
  posts(M, g, [[-w / 2, 0], [w / 2, 0]], h);
  for (const y of ys) mesh(boxGeo(w + 0.1, 0.04, 0.3).translate(0, y, 0), M.woodDark, g);
};
const book = (M, g, x, y, z, c, w = 0.22, h = 0.05) => mesh(boxGeo(w, h, 0.16).translate(x, y + h / 2, z), mat(M, c), g);
const jar = (M, g, x, y, z, c) => { mesh(cylGeo(0.06, 0.07, 0.16, 8).translate(x, y + 0.08, z), mat(M, c), g); mesh(cylGeo(0.035, 0.035, 0.04, 6).translate(x, y + 0.18, z), M.woodDark, g); };
const sack = (M, g, x, y, z, s = 1, c = '#c9b48a') => mesh(new THREE.SphereGeometry(0.2 * s, 10, 8).scale(1, 1.25, 0.9).translate(x, y + 0.22 * s, z), mat(M, c), g);
const stripes = (M, g, w, h, y, z, a, b, n = 6) => { for (let i = 0; i < n; i++) mesh(boxGeo(w / n, h, 0.03).translate(-w / 2 + (i + 0.5) * (w / n), y, z), mat(M, i % 2 ? a : b), g); };
const flag = (M, g, x, z, h, c) => { mesh(cylGeo(0.025, 0.03, h, 6).translate(x, h / 2, z), M.woodDark, g); mesh(boxGeo(0.02, 0.3, 0.45).translate(x, h - 0.2, z + 0.24), mat(M, c), g); };
const pumpkin = (M, g, x, y, z, s = 1) => {
  mesh(new THREE.SphereGeometry(0.2 * s, 12, 8).scale(1.2, 0.85, 1.2).translate(x, y + 0.17 * s, z), mat(M, '#d9782a'), g);
  mesh(cylGeo(0.02, 0.03, 0.08, 5).translate(x, y + 0.36 * s, z), mat(M, '#4d7a3a'), g);
};
const timberFront = (M, g, w, h, wall = '#e8dcc0') => {
  mesh(boxGeo(w, h, 0.2).translate(0, h / 2, 0), mat(M, wall), g);
  for (const x of [-w / 2 + 0.05, 0, w / 2 - 0.05]) mesh(boxGeo(0.1, h, 0.24).translate(x, h / 2, 0), M.woodDark, g);
  mesh(boxGeo(w, 0.1, 0.24).translate(0, h, 0), M.woodDark, g);
  mesh(gableGeo(w + 0.4, 1.0, 1.0).translate(0, h + 0.05, -0.1), M.roofTile, g);
};
/** A helper (ctx.rig) in the piece's group, its arms moved by `arms(P, t)`. */
const worker = (M, g, ctx, color, arms) => { const P = ctx.rig(M, color); g.add(P.root); return (t) => arms(P, t); };
const sheepAt = (M, g, x, z, r, s = 1) => { const o = sheep(M); o.g.position.set(x, 0, z); o.g.rotation.y = r; o.g.scale.setScalar(s); g.add(o.g); return o; };
const grazing = (list) => (t) => list.forEach((o, i) => { o.head.rotation.x = 0.35 + 0.3 * Math.max(0, Math.sin(t * 0.9 + i * 2.1)); });

// ---- the scholar: spectacles and quill, then the study fills ----
const SCHOLAR = [
  { name: 'spectacles', kind: 'W', wear(P, M) {
    const g = tagged(group(P.head), 1);
    for (const x of [-0.07, 0.07]) mesh(new THREE.TorusGeometry(0.045, 0.008, 5, 12).translate(x, 0.03, 0.17), brass(M), g);
    mesh(boxGeo(0.05, 0.008, 0.008).translate(0, 0.035, 0.17), brass(M), g);
  } },
  { name: 'a quill and inkpot', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2);
    mesh(cylGeo(0.05, 0.06, 0.1, 8).translate(0.31, 0.22, 0.05), mat(M, '#2a2a30'), g);
    mesh(new THREE.ConeGeometry(0.03, 0.34, 5).rotateZ(-0.25).translate(0.34, 0.42, 0.05), mat(M, '#f3efe4'), g);
  } },
  { name: 'a pile of books', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    const C = ['#7a2a24', '#2d4f8e', '#3d7a4a', '#8a6a2a', '#5a1f2b'];
    for (let i = 0; i < 7; i++) book(M, g, (i % 2) * 0.04, i * 0.07, 0, C[i % 5], 0.3 - (i % 3) * 0.03, 0.07);
    for (let i = 0; i < 4; i++) book(M, g, 0.38, i * 0.07, 0.05, C[(i + 2) % 5], 0.26, 0.07);
  } },
  { name: 'a globe', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(cylGeo(0.05, 0.12, 0.8, 8).translate(0, 0.4, 0), M.woodDark, g);
    const s = group(g); s.position.set(0, 1.02, 0); s.rotation.z = 0.4;
    mesh(new THREE.SphereGeometry(0.22, 14, 10), mat(M, '#3d6f8e'), s);
    for (const [x, y, z] of [[0.12, 0.08, 0.14], [-0.1, -0.05, 0.17], [0.02, 0.14, -0.16]]) mesh(new THREE.SphereGeometry(0.08, 8, 6).scale(1.2, 0.6, 0.5).translate(x, y, z), mat(M, '#c9b48a'), s);
    mesh(new THREE.TorusGeometry(0.25, 0.012, 5, 20, Math.PI), brass(M), s);
    return (t) => { s.rotation.y = t * 0.6; };
  } },
  { name: 'a map on an easel', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    for (const s of [-1, 1]) mesh(boxGeo(0.05, 1.7, 0.05).rotateZ(s * 0.12).translate(s * 0.4, 0.85, 0), M.woodDark, g);
    mesh(boxGeo(0.05, 1.5, 0.05).rotateX(-0.3).translate(0, 0.75, -0.25), M.woodDark, g);
    mesh(boxGeo(1.0, 0.75, 0.03).translate(0, 1.25, 0.04), mat(M, '#e8dcb0'), g);
    for (const [x, y, w, h, c] of [[-0.2, 1.3, 0.35, 0.25, '#7aa06a'], [0.22, 1.15, 0.3, 0.3, '#7aa06a'], [0.1, 1.42, 0.5, 0.05, '#4a7aa8']]) mesh(boxGeo(w, h, 0.01).translate(x, y, 0.06), mat(M, c), g);
  } },
  { name: 'an hourglass and an astrolabe', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    table(M, g, 0.7, 0.5, 0.75);
    for (const s of [-1, 1]) mesh(cylGeo(0.09, 0.09, 0.02, 10).translate(-0.15, 0.79 + (s + 1) * 0.15, 0), M.woodDark, g);
    for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.07, 0.13, 10).rotateX(s > 0 ? Math.PI : 0).translate(-0.15, 0.94 + s * 0.065, 0), mat(M, '#d9e6ea', { rough: 0.15 }), g);
    const a = group(g); a.position.set(0.16, 1.0, 0);
    mesh(new THREE.TorusGeometry(0.15, 0.015, 5, 22), brass(M), a);
    mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.01, 22).rotateX(Math.PI / 2), brass(M), a);
    const ptr = group(a); mesh(boxGeo(0.26, 0.015, 0.02).translate(0, 0, 0.012), mat(M, '#6b4a1a', { metal: 0.6 }), ptr);
    mesh(boxGeo(0.04, 0.22, 0.04).translate(0.16, 0.87, 0), M.woodDark, g);
    return (t) => { ptr.rotation.z = t * 0.5; };
  } },
  { name: 'a student taking notes', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const st = group(g); st.position.set(0, 0, 0.5); mesh(boxGeo(0.45, 0.45, 0.4).translate(0, 0.22, 0), M.wood, st);
    return worker(M, g, ctx, '#6a5a8a', (P, t) => {
      P.r.g.rotation.x = -0.8 + 0.06 * Math.sin(t * 7); P.r.g.rotation.z = 0.1 * Math.sin(t * 1.3);
      P.l.g.rotation.x = -0.9; P.body.rotation.x = 0.18; P.head.rotation.x = 0.25 + 0.15 * Math.max(0, Math.sin(t * 0.8));
    });
  } },
  { name: 'a tall bookcase', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    mesh(boxGeo(1.3, 2.2, 0.4).translate(0, 1.1, -0.05), M.woodDark, g);
    const C = ['#7a2a24', '#2d4f8e', '#3d7a4a', '#8a6a2a', '#5a1f2b', '#2f4a5a'];
    for (let r = 0; r < 4; r++) {
      mesh(boxGeo(1.2, 0.03, 0.36).translate(0, 0.2 + r * 0.5, 0.02), M.wood, g);
      for (let i = 0; i < 9; i++) mesh(boxGeo(0.1, 0.32 + ((i * 7 + r) % 3) * 0.04, 0.26).translate(-0.5 + i * 0.12, 0.38 + r * 0.5, 0.05), mat(M, C[(i + r) % 6]), g);
    }
  } },
  { name: 'a chalkboard of sums', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g) {
    for (const s of [-1, 1]) mesh(boxGeo(0.06, 1.7, 0.06).translate(s * 0.55, 0.85, 0), M.woodDark, g);
    mesh(boxGeo(1.1, 0.8, 0.04).translate(0, 1.25, 0.02), mat(M, '#2a3a32'), g);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 3 + (r % 2); i++) mesh(boxGeo(0.12, 0.025, 0.01).translate(-0.4 + i * 0.22, 1.48 - r * 0.15, 0.05), mat(M, '#eeeae0'), g);
  } },
  { name: 'a scriptorium desk with a hanging lamp', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    mesh(boxGeo(1.6, 0.08, 0.7).rotateX(-0.2).translate(0, 1.0, 0), M.wood, g);
    for (const x of [-0.7, 0.7]) mesh(boxGeo(0.08, 1.0, 0.6).translate(x, 0.5, 0), M.woodDark, g);
    for (const x of [-0.35, 0.35]) mesh(boxGeo(0.6, 0.02, 0.45).rotateX(-0.2).translate(x, 1.06, 0.02), mat(M, '#f1e7cf'), g);
    posts(M, g, [[-0.85, -0.5], [0.85, -0.5]], 2.3);
    mesh(boxGeo(1.8, 0.06, 0.06).translate(0, 2.3, -0.5), M.woodDark, g);
    const lamp = group(g); lamp.position.set(0, 2.27, -0.5);
    mesh(cylGeo(0.006, 0.006, 0.6, 4).translate(0, -0.3, 0.25).rotateX(0.5), M.iron, lamp);
    mesh(cylGeo(0.09, 0.12, 0.16, 8).translate(0, -0.6, 0.3), brass(M), lamp);
    mesh(new THREE.SphereGeometry(0.05, 8, 6).translate(0, -0.52, 0.3), mat(M, '#ffd27a', { rough: 0.3 }), lamp);
    return (t) => { lamp.rotation.z = 0.05 * Math.sin(t * 1.1); };
  } },
];

// ---- the hunter: longbow, cap, horn and quiver, then the hounds and the lodge ----
const HUNTER = [
  { name: 'a yew longbow on the back', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0, 0.5, -0.37); g.rotation.z = 0.5;
    // a stave as long as he is tall across the back, its string taut (owner 2026-12-16: it lay flat behind the neck, hardly seen)
    const R = 1.1, A = 0.75, X = R * Math.cos(A);
    mesh(new THREE.TorusGeometry(R, 0.03, 6, 24, 2 * A).rotateZ(-A).translate(-X, 0, 0), mat(M, '#c98f4a'), g);
    mesh(cylGeo(0.008, 0.008, 2 * R * Math.sin(A), 4), mat(M, '#f1e9d6'), g);
    mesh(cylGeo(0.042, 0.042, 0.2, 8).translate(R - X, 0, 0), mat(M, '#5a2f1c'), g); // the leather grip
  } },
  { name: 'a fur cap', kind: 'W', wear(P, M) {
    onHat(P);
    const f = mat(M, '#6b4a2b');
    for (const o of [
      mesh(cylGeo(0.2, 0.21, 0.18, 14).translate(0, 1.22, 0), f, P.hat),
      mesh(cylGeo(0.215, 0.215, 0.06, 14).translate(0, 1.15, 0), mat(M, '#a8865a'), P.hat),
      mesh(new THREE.SphereGeometry(0.05, 6, 5).scale(1, 1, 2.4).translate(0, 1.25, -0.26), mat(M, '#a8865a'), P.hat),
    ]) o.userData.level = 2;
  } },
  { name: 'a hunting horn', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 3); g.position.set(0.31, 0.18, 0.02);
    mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 12, Math.PI * 1.1).rotateY(Math.PI / 2), mat(M, '#e8dcc0'), g);
    mesh(new THREE.ConeGeometry(0.05, 0.08, 8).rotateX(Math.PI / 2).translate(0, -0.11, 0.05), brass(M), g);
  } },
  { name: 'a hound', kind: 'S', at: cam(1.4, 1.2, -0.5), build(M, g) {
    const d = dog(M, '#9a7a4a');
    g.add(d.g);
    return (t) => { d.head.rotation.y = 0.5 * Math.sin(t * 0.7); d.update(t); };
  } },
  { name: 'a quiver of fletched arrows', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 5); g.position.set(-0.3, 0.2, -0.05); g.rotation.x = -0.3;
    mesh(cylGeo(0.07, 0.06, 0.48, 8), mat(M, '#6b4325'), g);
    for (let i = 0; i < 5; i++) mesh(boxGeo(0.015, 0.09, 0.05).translate(-0.03 + (i % 3) * 0.03, 0.3, -0.02 + (i % 2) * 0.04), mat(M, i % 2 ? '#c0281e' : '#f3efe4'), g);
  } },
  { name: 'a rack of shed antlers and feathers', kind: 'S', at: cam(7.0, -1.6, 0.2), build(M, g) {
    posts(M, g, [[-0.7, 0], [0.7, 0]], 1.8);
    mesh(boxGeo(1.5, 0.08, 0.08).translate(0, 1.75, 0), M.woodDark, g);
    const bone = mat(M, '#e8dcc0');
    for (const x of [-0.4, 0.05, 0.45]) for (const s of [-1, 1]) {
      mesh(cylGeo(0.02, 0.03, 0.4, 5).rotateZ(s * 0.5).translate(x + s * 0.1, 1.52, 0.05), bone, g);
      mesh(cylGeo(0.015, 0.02, 0.18, 4).rotateZ(-s * 0.4).translate(x + s * 0.16, 1.55, 0.05), bone, g);
    }
    for (let i = 0; i < 4; i++) mesh(boxGeo(0.03, 0.3, 0.07).translate(-0.5 + i * 0.33, 1.05, 0.05), mat(M, i % 2 ? '#8a5a2a' : '#3d5f70'), g);
  } },
  { name: 'a second hound', kind: 'S', at: cam(0.8, 1.6, -0.3), build(M, g) {
    const d = dog(M, '#3a2a1a');
    g.add(d.g);
    return (t) => { const u = (t * 0.35) % 1; d.g.position.z = 0.25 * Math.sin(u * Math.PI * 2); d.update(t); };
  } },
  { name: 'a hide-tanning frame', kind: 'S', at: cam(5.5, -0.6, 0.2), build(M, g) {
    posts(M, g, [[-0.65, 0], [0.65, 0]], 1.6);
    for (const y of [0.35, 1.55]) mesh(boxGeo(1.4, 0.06, 0.06).translate(0, y, 0), M.woodDark, g);
    mesh(boxGeo(1.0, 1.0, 0.02).translate(0, 0.95, 0), mat(M, '#b08a5a'), g);
    for (let i = 0; i < 6; i++) mesh(cylGeo(0.005, 0.005, 0.2, 3).translate(-0.5 + i * 0.2, 1.48, 0), M.iron, g);
  } },
  { name: 'a horse', kind: 'S', at: cam(4.4, -0.5, 1.3), build(M, g) {
    const h = horse(M, '#5a3a22');
    g.add(h.g);
    mesh(new THREE.SphereGeometry(0.3, 12, 6, 0, Math.PI * 2, 0, 1.1).scale(0.95, 0.5, 1.15).translate(0, 1.3, -0.05), mat(M, '#6b4325'), g); // a saddle
    return (t) => { h.head.rotation.x = 0.25 + 0.2 * Math.max(0, Math.sin(t * 0.6)); };
  } },
  { name: 'a hunting lodge front with antlers', kind: 'S', at: cam(9.5, -0.8), build(M, g) {
    timberFront(M, g, 2.4, 2.4, '#8a6a4a');
    mesh(boxGeo(0.75, 1.6, 0.06).translate(-0.55, 0.8, 0.12), M.woodDark, g);
    mesh(boxGeo(0.6, 0.5, 0.06).translate(0.6, 1.4, 0.12), mat(M, '#3d5f70'), g);
    mesh(boxGeo(0.3, 0.3, 0.06).translate(0, 2.05, 0.14), M.woodDark, g);
    const bone = mat(M, '#e8dcc0');
    for (const s of [-1, 1]) {
      mesh(cylGeo(0.025, 0.035, 0.55, 5).rotateZ(s * 0.7).translate(s * 0.2, 2.25, 0.16), bone, g);
      for (const k of [0, 1]) mesh(cylGeo(0.015, 0.02, 0.2, 4).rotateZ(-s * 0.3).translate(s * (0.24 + k * 0.1), 2.3 + k * 0.1, 0.16), bone, g);
    }
  } },
];

// ---- the executioner (comic, nobody hurt): a feathered hood, then the pumpkin show ----
const EXECUTIONER = [
  { name: 'a feather on the hood', kind: 'W', wear(P, M) {
    const g = tagged(group(P.head), 1);
    mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(0.6, 3.4, 0.6).rotateZ(-0.5).translate(0.12, 0.3, -0.05), mat(M, '#c0281e'), g);
  } },
  { name: 'a sharpening stone', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    mesh(boxGeo(0.45, 0.45, 0.45).translate(0, 0.22, 0), M.wood, g);
    mesh(boxGeo(0.3, 0.08, 0.1).translate(0, 0.49, 0), M.stone, g);
    mesh(cylGeo(0.1, 0.09, 0.16, 8).translate(0.14, 0.53, 0.12), M.woodDark, g);
  } },
  { name: 'pumpkins to chop', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    for (const [x, z, s] of [[0, 0, 1.1], [0.35, 0.15, 0.9], [-0.3, 0.2, 0.85], [0.1, 0.4, 0.8]]) pumpkin(M, g, x, 0, z, s);
    pumpkin(M, g, 0.1, 0.3, 0.1, 0.8);
  } },
  { name: 'a striped tent', kind: 'S', at: cam(3.3, 1.9, 0.3), build(M, g) {
    const C = ['#c0281e', '#f3efe4'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      mesh(new THREE.ConeGeometry(0.95, 1.6, 8, 1, true, a, Math.PI / 4).translate(0, 1.4, 0), mat(M, C[i % 2]), g);
      mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.6, 8, 1, true, a, Math.PI / 4).translate(0, 0.3, 0), mat(M, C[i % 2]), g);
    }
    flag(M, g, 0, 0, 2.6, KINGDOM_BLUE);
  } },
  { name: 'a crowd rope', kind: 'S', at: cam(2.0, 0.55), build(M, g) {
    posts(M, g, [[-0.75, 0], [0.75, 0]], 0.9);
    for (const x of [-0.75, 0.75]) mesh(new THREE.SphereGeometry(0.06, 8, 6).translate(x, 0.92, 0), brass(M), g);
    mesh(new THREE.TorusGeometry(0.75, 0.02, 4, 16, Math.PI).rotateX(Math.PI).translate(0, 0.88, 0).scale(1, 0.35, 1), mat(M, '#c0281e'), g);
  } },
  { name: 'a drummer', kind: 'S', at: cam(2.1, 1.6, 0.4), build(M, g, ctx) {
    const P = ctx.rig(M, '#2a2a30'); g.add(P.root);
    const dr = group(P.root); dr.position.set(0, 0.0, 0.32);
    mesh(cylGeo(0.2, 0.2, 0.26, 12).rotateX(Math.PI / 2 - 0.3), mat(M, '#c0281e'), dr);
    return (t) => { const a = t * 9; P.r.g.rotation.x = -0.9 - 0.3 * Math.max(0, Math.sin(a)); P.l.g.rotation.x = -0.9 - 0.3 * Math.max(0, -Math.sin(a)); };
  } },
  { name: 'a stack of firewood he splits', kind: 'S', at: cam(1.2, 1.6, -0.3), build(M, g) {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) mesh(cylGeo(0.08, 0.08, 0.7, 6).rotateX(Math.PI / 2).translate(-0.35 + i * 0.17 + r * 0.085, 0.08 + r * 0.15, 0), M.wood, g);
    mesh(cylGeo(0.22, 0.24, 0.35, 10).translate(0.75, 0.17, 0.2), M.woodDark, g);
    const halves = [-1, 1].map((s) => { const h = group(g); h.position.set(0.75, 0.35, 0.2); mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.35, 8, 1, false, s > 0 ? 0 : Math.PI, Math.PI).translate(0, 0.17, 0), M.wood, h); return [h, s]; });
    return (t) => { const u = (t * 0.5) % 1; for (const [h, s] of halves) h.rotation.z = -s * Math.min(1.3, Math.max(0, (u - 0.5) * 6)); };
  } },
  { name: 'a cart of melons', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g) {
    mesh(boxGeo(1.2, 0.35, 0.8).translate(0, 0.65, 0), M.wood, g);
    for (const s of [-1, 1]) mesh(cylGeo(0.35, 0.35, 0.06, 12).rotateZ(Math.PI / 2).translate(s * 0.64, 0.35, 0), M.woodDark, g);
    mesh(boxGeo(0.06, 0.06, 1.1).translate(0, 0.55, 0.9), M.woodDark, g);
    for (let i = 0; i < 7; i++) mesh(new THREE.SphereGeometry(0.17, 10, 8).scale(1, 0.9, 1.3).translate(-0.38 + (i % 4) * 0.25, 0.92 + Math.floor(i / 4) * 0.15, -0.15 + (i % 2) * 0.28), mat(M, '#3f7a3a'), g);
  } },
  { name: 'a bench for the audience', kind: 'S', at: cam(2.6, -0.3), build(M, g) {
    mesh(boxGeo(1.4, 0.07, 0.35).translate(0, 0.45, 0), M.wood, g);
    for (const x of [-0.6, 0.6]) mesh(boxGeo(0.07, 0.45, 0.3).translate(x, 0.22, 0), M.woodDark, g);
    mesh(cylGeo(0.12, 0.12, 0.04, 10).translate(-0.3, 0.5, 0), mat(M, '#7a2a24'), g); // a cushion
  } },
  { name: 'a garden of prize pumpkins', kind: 'S', at: cam(3.6, -0.5), build(M, g) {
    mesh(boxGeo(2.4, 0.08, 1.2).translate(0, 0.04, 0), mat(M, '#5a3f2a'), g);
    for (const [x, z, s] of [[-0.8, -0.2, 1.4], [0, 0.1, 2.2], [0.85, -0.25, 1.6], [-0.35, 0.35, 1.0], [0.5, 0.4, 0.9]]) pumpkin(M, g, x, 0.08, z, s);
    mesh(boxGeo(0.06, 0.6, 0.06).translate(0.3, 0.3, 0.6), M.woodDark, g);
    mesh(boxGeo(0.3, 0.2, 0.03).translate(0.3, 0.62, 0.62), mat(M, KINGDOM_GOLD), g); // the prize ribbon's board
    mesh(cylGeo(0.07, 0.07, 0.02, 10).rotateX(Math.PI / 2).translate(0.3, 0.62, 0.64), mat(M, '#2d4f8e'), g);
  } },
];

// ---- the miner: a better pick and a candle helmet, then the mine's yard and its carts ----
const minecart = (M, g, load = M.stone, n = 5) => {
  mesh(boxGeo(0.7, 0.4, 1.0).translate(0, 0.42, 0), M.woodDark, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(cylGeo(0.13, 0.13, 0.05, 10).rotateZ(Math.PI / 2).translate(sx * 0.37, 0.15, sz * 0.32), M.iron, g);
  for (let i = 0; i < n; i++) mesh(new THREE.DodecahedronGeometry(0.13, 0).translate(-0.18 + (i % 3) * 0.18, 0.66 + Math.floor(i / 3) * 0.08, -0.25 + (i % 2) * 0.4), load, g);
};
const rails = (M, g, len) => {
  for (const x of [-0.3, 0.3]) mesh(boxGeo(0.04, 0.04, len).translate(x, 0.02, 0), M.iron, g);
  for (let i = 0; i < len / 0.4; i++) mesh(boxGeo(0.8, 0.03, 0.1).translate(0, 0.01, -len / 2 + 0.2 + i * 0.4), M.woodDark, g);
};
const MINER = [
  { name: 'a steel pick on the back', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0, 0.35, -0.24); g.rotation.z = 0.7;
    mesh(cylGeo(0.02, 0.025, 0.85, 6), M.wood, g);
    mesh(boxGeo(0.5, 0.05, 0.05).translate(0, 0.4, 0), steel(M), g);
  } },
  { name: 'a helmet with a candle', kind: 'W', wear(P, M) {
    onHat(P);
    for (const o of [
      mesh(new THREE.SphereGeometry(0.21, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.14, 0), mat(M, '#6b4a2b'), P.hat),
      mesh(cylGeo(0.25, 0.25, 0.02, 16).translate(0, 1.14, 0), mat(M, '#6b4a2b'), P.hat),
      mesh(cylGeo(0.025, 0.025, 0.1, 6).translate(0, 1.38, 0.12), mat(M, '#f3efe4'), P.hat),
      mesh(new THREE.ConeGeometry(0.02, 0.05, 6).translate(0, 1.46, 0.12), mat(M, '#ffb43a', { rough: 0.2 }), P.hat),
    ]) o.userData.level = 2;
  } },
  { name: 'a cart on rails', kind: 'S', at: cam(2.2, -1.1, 0.1), build(M, g) { rails(M, g, 1.8); minecart(M, g); } },
  { name: 'a lantern on a post', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    posts(M, g, [[0, 0]], 1.8);
    mesh(boxGeo(0.4, 0.05, 0.05).translate(0.2, 1.75, 0), M.woodDark, g);
    const l = group(g); l.position.set(0.36, 1.72, 0);
    mesh(boxGeo(0.14, 0.2, 0.14).translate(0, -0.15, 0), mat(M, '#ffd27a', { rough: 0.3 }), l);
    mesh(new THREE.ConeGeometry(0.11, 0.08, 4).translate(0, -0.02, 0), M.iron, l);
    return (t) => { l.rotation.z = 0.08 * Math.sin(t * 1.3); };
  } },
  { name: 'a pony pulling a cart', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g) {
    const p = quadruped(M, { coat: '#4a3a2a', len: 1.1, h: 1.0, w: 0.42, headLen: 0.4 });
    p.g.position.z = 0.9; g.add(p.g);
    const c = group(g); c.position.z = -0.5; minecart(M, c, M.stone, 4);
    mesh(boxGeo(0.05, 0.05, 0.9).translate(0, 0.55, 0.25), M.woodDark, g);
    return (t) => { p.head.rotation.x = 0.15 * Math.sin(t * 2.2); };
  } },
  { name: 'timber props', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    for (const x of [-0.6, 0.6]) mesh(cylGeo(0.09, 0.1, 1.9, 7).translate(x, 0.95, 0), M.wood, g);
    mesh(boxGeo(1.5, 0.18, 0.2).translate(0, 1.95, 0), M.wood, g);
    for (let i = 0; i < 4; i++) mesh(cylGeo(0.08, 0.08, 1.2, 6).rotateZ(Math.PI / 2).translate(0, 0.08 + i * 0.15 - (i > 2 ? 0.15 : 0), 0.45 + (i > 2 ? 0.15 : 0)), M.woodDark, g);
  } },
  { name: 'a second cart', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) { minecart(M, g, M.stone, 6); } },
  { name: 'a crystal seam in a boulder', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    mesh(new THREE.DodecahedronGeometry(0.85, 0).scale(1.3, 1, 0.9).translate(0, 0.6, 0), mat(M, '#77736b'), g);
    for (const [x, y, z, s] of [[-0.3, 0.9, 0.6, 1], [0.05, 1.05, 0.62, 1.3], [0.35, 0.8, 0.6, 0.9], [-0.1, 0.65, 0.68, 0.8]]) mesh(new THREE.ConeGeometry(0.07 * s, 0.32 * s, 6).rotateX(0.6).translate(x, y, z), mat(M, '#9ad0e6', { metal: 0.2, rough: 0.1 }), g);
  } },
  { name: 'a windlass with a bucket', kind: 'S', at: cam(1.3, 2.7, -Math.PI / 2), build(M, g) {
    mesh(cylGeo(0.5, 0.5, 0.35, 14).translate(0, 0.17, 0), M.stone, g);
    for (const s of [-1, 1]) mesh(boxGeo(0.08, 1.1, 0.08).translate(s * 0.55, 0.55, 0), M.woodDark, g);
    const drum = group(g); drum.position.set(0, 1.0, 0);
    mesh(cylGeo(0.1, 0.1, 1.0, 8).rotateZ(Math.PI / 2), M.wood, drum);
    mesh(boxGeo(0.04, 0.3, 0.04).translate(0.6, -0.15, 0), M.iron, drum);
    const b = group(g);
    mesh(cylGeo(0.12, 0.1, 0.2, 8), M.woodDark, b);
    return (t) => { drum.rotation.x = t * 1.5; b.position.set(0, 0.5 + 0.2 * Math.sin(t * 0.75), 0); };
  } },
  { name: 'a cart full of gold ore', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    rails(M, g, 2.4);
    const c = group(g); c.scale.setScalar(1.3); minecart(M, c, mat(M, KINGDOM_GOLD, { metal: 0.7, rough: 0.35 }), 9);
    flag(M, g, 0.75, -0.4, 1.8, KINGDOM_BLUE);
  } },
];

// ---- the cook: ladle and tall cap, then the kitchen yard (also along a shop front) ----
const COOK = [
  { name: 'a new ladle', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0.31, 0.2, 0.06);
    mesh(cylGeo(0.012, 0.012, 0.42, 5).translate(0, 0.05, 0), steel(M), g);
    mesh(new THREE.SphereGeometry(0.06, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, -0.17, 0), steel(M), g);
  } },
  { name: "a tall cook's cap", kind: 'W', wear(P, M) {
    onHat(P);
    const w = mat(M, '#f6f2ea');
    for (const o of [
      mesh(cylGeo(0.19, 0.19, 0.12, 14).translate(0, 1.18, 0), w, P.hat),
      mesh(new THREE.SphereGeometry(0.24, 12, 8).scale(1, 0.8, 1).translate(0, 1.38, 0), w, P.hat),
    ]) o.userData.level = 2;
  } },
  { name: 'a spice shelf', kind: 'S', at: cam(1.5, 1.1), shop: [-1.95, 1.3, Math.PI / 2], build(M, g) {
    shelf(M, g, 0.9, [0.6, 1.0, 1.4], 1.55);
    const C = ['#c0281e', '#e8c53a', '#7a4a2a', '#3d7a4a', '#d9782a'];
    for (const y of [0.62, 1.02, 1.42]) for (let i = 0; i < 4; i++) jar(M, g, -0.33 + i * 0.22, y, 0, C[(i + Math.round(y * 5)) % 5]);
  } },
  { name: 'a second pot', kind: 'S', at: cam(1.1, -1.7, 0.3), shop: [0.95, 1.75, 0], build(M, g) {
    for (let i = 0; i < 5; i++) mesh(cylGeo(0.05, 0.05, 0.35, 5).rotateZ(Math.PI / 2).rotateY(i * 1.25).translate(0, 0.05, 0), M.wood, g);
    mesh(new THREE.ConeGeometry(0.15, 0.25, 6).translate(0, 0.15, 0), mat(M, '#ff9a3a', { rough: 0.3 }), g);
    for (const a of [0, 2.1, 4.2]) mesh(boxGeo(0.12, 0.25, 0.12).translate(Math.cos(a) * 0.3, 0.12, Math.sin(a) * 0.3), M.stone, g);
    mesh(cylGeo(0.28, 0.22, 0.3, 12).translate(0, 0.4, 0), M.iron, g);
    const steam = mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(M, '#eeeeee', { rough: 1 }), g);
    return (t) => { const u = (t * 0.6) % 1; steam.position.set(0, 0.6 + u * 0.6, 0); steam.scale.setScalar(0.5 + u); };
  } },
  { name: 'a roasting spit', kind: 'S', at: cam(2.2, -1.1, 0.1), shop: [-2.6, 0.1, Math.PI / 2], build(M, g) {
    for (const s of [-1, 1]) for (const k of [-1, 1]) mesh(cylGeo(0.025, 0.025, 0.9, 5).rotateZ(k * 0.35).translate(s * 0.6 + k * 0.15, 0.42, 0), M.iron, g);
    const sp = group(g); sp.position.set(0, 0.78, 0);
    mesh(cylGeo(0.015, 0.015, 1.4, 5).rotateZ(Math.PI / 2), M.iron, sp);
    mesh(new THREE.SphereGeometry(0.16, 10, 8).scale(1.8, 1, 1), mat(M, '#9a5a2a'), sp);
    mesh(new THREE.ConeGeometry(0.2, 0.25, 6).translate(0, 0.12, 0), mat(M, '#ff9a3a', { rough: 0.3 }), g);
    return (t) => { sp.rotation.x = t * 1.4; };
  } },
  { name: 'strings of sausages and garlic', kind: 'S', at: cam(2.1, 1.6, 0.5), shop: [0, 0.95, 0], build(M, g, ctx) {
    // at a shop front (ctx.shop) the strings hang from a pole across the top of the front, clear above the cook's head
    const xs = ctx?.shop ? [-1.3, -0.95, 0.95, 1.3] : [-0.45, -0.15, 0.15, 0.45], top = ctx?.shop ? 2.3 : 1.88;
    if (!ctx?.shop) posts(M, g, [[-0.6, 0], [0.6, 0]], 1.9);
    mesh(boxGeo(ctx?.shop ? 3.0 : 1.4, 0.06, 0.06).translate(0, top, 0), M.woodDark, g);
    xs.forEach((x, k) => { for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.06, 6, 5).scale(k % 2 ? 1 : 0.8, k % 2 ? 1.6 : 1, 1).translate(x, top - 0.13 - i * 0.14, 0), mat(M, k % 2 ? '#8a3a2a' : '#efe6d0'), g); });
  } },
  { name: 'a kitchen boy chopping', kind: 'S', at: cam(2.9, -2.1, 0.5), shop: [2.35, 1.6, -Math.PI / 2], build(M, g, ctx) {
    const t0 = group(g); t0.position.set(0, 0, 0.5); table(M, t0, 0.8, 0.5, 0.72);
    for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.06, 6, 5).translate(-0.2 + i * 0.12, 0.8, 0.05), mat(M, i % 2 ? '#d9782a' : '#e8dcc0'), t0);
    return worker(M, g, ctx, '#7a6a4a', (P, t) => { const a = t * 8; P.r.g.rotation.x = -0.9 - 0.25 * Math.max(0, Math.sin(a)); P.l.g.rotation.x = -0.8; P.body.rotation.x = 0.15; });
  } },
  { name: 'a bread oven', kind: 'S', at: cam(3.0, 2.1, 0.3), shop: [2.6, 0, -Math.PI / 2], build(M, g) {
    mesh(boxGeo(1.3, 0.6, 1.1).translate(0, 0.3, 0), M.stone, g);
    mesh(new THREE.SphereGeometry(0.62, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.9, 0.85).translate(0, 0.6, 0), mat(M, '#b8742e'), g);
    mesh(new THREE.CircleGeometry(0.2, 10, 0, Math.PI).translate(0, 0.6, 0.53), mat(M, '#1a1210'), g);
    mesh(cylGeo(0.08, 0.1, 0.5, 8).translate(0.3, 1.25, -0.2), M.stone, g);
  } },
  { name: 'a long serving table', kind: 'S', at: cam(2.2, 1.3, 0.1), shop: [-2.6, 2.0, Math.PI / 2], build(M, g) {
    table(M, g, 1.6, 0.6, 0.78, mat(M, '#efe6d0'));
    for (let i = 0; i < 4; i++) {
      mesh(cylGeo(0.13, 0.11, 0.06, 10).translate(-0.55 + i * 0.37, 0.84, 0), mat(M, '#c9a878'), g);
      mesh(new THREE.SphereGeometry(0.09, 8, 6).scale(1, 0.5, 1).translate(-0.55 + i * 0.37, 0.88, 0), mat(M, i % 2 ? '#8a4a2a' : '#c9a040'), g);
    }
  } },
  { name: 'a feast table with a roast boar', kind: 'S', replaces: 9, at: cam(3.4, 0.2), shop: [-2.6, 2.0, Math.PI / 2], build(M, g) {
    table(M, g, 2.0, 0.9, 0.8, mat(M, '#7a2a24'));
    mesh(boxGeo(0.9, 0.04, 0.5).translate(0, 0.85, 0), brass(M), g);
    const boar = group(g); boar.position.set(0, 0.87, 0);
    mesh(new THREE.SphereGeometry(0.25, 12, 8).scale(1.6, 0.85, 1), mat(M, '#8a4a22'), boar);
    mesh(new THREE.SphereGeometry(0.15, 10, 8).scale(1, 0.9, 1.2).translate(0.42, 0.04, 0), mat(M, '#8a4a22'), boar);
    mesh(new THREE.SphereGeometry(0.06, 8, 6).translate(0.58, 0.02, 0), mat(M, '#c0281e'), boar); // an apple
    for (const s of [-1, 1]) { mesh(cylGeo(0.07, 0.06, 0.2, 8).translate(s * 0.8, 0.93, 0.2), brass(M), g); flag(M, g, s * 0.95, -0.35, 1.6, s > 0 ? KINGDOM_BLUE : KINGDOM_GOLD); }
    for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.08, 8, 6).translate(-0.6 + i * 0.12, 0.88, -0.25), mat(M, ['#c0281e', '#e8c53a', '#3d7a4a'][i]), g);
  } },
];

// ---- the crier: a brass bell and a sealed scroll, then the stand and the crowd ----
const CRIER = [
  { name: 'a big brass bell at the belt', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(-0.32, 0.18, 0.04);
    mesh(new THREE.ConeGeometry(0.1, 0.18, 12, 1, true).translate(0, -0.04, 0), brass(M), g);
    mesh(cylGeo(0.02, 0.02, 0.12, 5).translate(0, 0.1, 0), M.woodDark, g);
  } },
  { name: 'a scroll with a seal', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2); g.position.set(0.31, 0.25, 0.08); g.rotation.x = 0.4;
    mesh(cylGeo(0.035, 0.035, 0.34, 8), mat(M, '#efe2c0'), g);
    mesh(cylGeo(0.035, 0.035, 0.015, 10).rotateX(Math.PI / 2).translate(0, 0, 0.04), mat(M, '#a11d1d'), g);
  } },
  { name: 'a feathered hat', kind: 'W', wear(P, M) {
    onHat(P);
    const h = mat(M, KINGDOM_BLUE);
    for (const o of [
      mesh(cylGeo(0.28, 0.28, 0.03, 18).translate(0, 1.16, 0), h, P.hat),
      mesh(cylGeo(0.17, 0.2, 0.18, 14).translate(0, 1.26, 0), h, P.hat),
      mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(0.6, 3.2, 0.6).rotateZ(0.9).translate(-0.22, 1.4, -0.05), mat(M, KINGDOM_GOLD), P.hat),
    ]) o.userData.level = 3;
  } },
  { name: 'a wooden dais', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    mesh(boxGeo(1.3, 0.4, 1.0).translate(0, 0.2, 0), M.wood, g);
    for (let i = 0; i < 2; i++) mesh(boxGeo(0.5, 0.13, 0.25).translate(0, 0.065 + i * 0.13, 0.62 - i * 0.12), M.woodDark, g);
    mesh(boxGeo(1.3, 0.05, 1.0).translate(0, 0.42, 0), mat(M, '#7a2a24'), g);
  } },
  { name: 'a banner pole', kind: 'S', at: cam(1.3, 2.7, -0.4), build(M, g) {
    mesh(cylGeo(0.035, 0.045, 3.0, 6).translate(0, 1.5, 0), M.woodDark, g);
    const b = group(g); b.position.set(0, 2.9, 0);
    mesh(boxGeo(0.02, 0.9, 0.6).translate(0, -0.45, 0.3), mat(M, KINGDOM_BLUE), b);
    mesh(boxGeo(0.025, 0.25, 0.25).translate(0, -0.45, 0.3), mat(M, KINGDOM_GOLD), b);
    return (t) => { b.rotation.y = 0.25 * Math.sin(t * 1.2); };
  } },
  { name: 'a drummer', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g, ctx) {
    const P = ctx.rig(M, KINGDOM_BLUE); g.add(P.root);
    const dr = group(P.root); dr.position.set(0, 0.0, 0.32);
    mesh(cylGeo(0.2, 0.2, 0.26, 12).rotateX(Math.PI / 2 - 0.3), mat(M, '#f3efe4'), dr);
    return (t) => { const a = t * 9; P.r.g.rotation.x = -0.9 - 0.3 * Math.max(0, Math.sin(a)); P.l.g.rotation.x = -0.9 - 0.3 * Math.max(0, -Math.sin(a)); };
  } },
  { name: 'a notice board of decrees', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    posts(M, g, [[-0.65, 0], [0.65, 0]], 2.0);
    mesh(boxGeo(1.4, 1.0, 0.06).translate(0, 1.45, 0), M.wood, g);
    mesh(gableGeo(1.6, 0.4, 0.3).translate(0, 2.0, 0), M.roofTile, g);
    for (const [x, y] of [[-0.4, 1.6], [0, 1.5], [0.42, 1.62], [-0.2, 1.22], [0.3, 1.25]]) mesh(boxGeo(0.28, 0.34, 0.02).translate(x, y, 0.04), mat(M, '#f1e7cf'), g);
    mesh(cylGeo(0.03, 0.03, 0.01, 8).rotateX(Math.PI / 2).translate(0, 1.6, 0.055), mat(M, '#a11d1d'), g);
  } },
  { name: 'a trumpet', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 8); g.position.set(0, 0.35, -0.24); g.rotation.z = -1.0;
    mesh(cylGeo(0.015, 0.015, 0.75, 6).rotateZ(Math.PI / 2), brass(M), g);
    mesh(new THREE.ConeGeometry(0.08, 0.16, 12, 1, true).rotateZ(Math.PI / 2).translate(-0.42, 0, 0), brass(M), g);
    mesh(boxGeo(0.02, 0.14, 0.12).translate(0, -0.08, 0), mat(M, KINGDOM_BLUE), g);
  } },
  { name: 'a crowd that listens', kind: 'S', at: cam(2.9, -2.1, 0.6), build(M, g, ctx) {
    const ups = [['#8a3a2a', -0.45, 0], ['#3d6a5a', 0.15, 0.3], ['#6a5a8a', 0.6, -0.2]].map(([c, x, z], i) => {
      const P = ctx.rig(M, c); P.root.position.set(x, 0, z); g.add(P.root);
      return (t) => { P.head.rotation.x = 0.12 * Math.max(0, Math.sin(t * 1.6 + i * 1.9)); P.head.rotation.y = 0.15 * Math.sin(t * 0.5 + i); P.hat.rotation.copy(P.head.rotation); };
    });
    return (t) => ups.forEach((u) => u(t));
  } },
  { name: 'a covered stand with flags', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    mesh(boxGeo(2.0, 0.5, 1.2).translate(0, 0.25, 0), M.wood, g);
    posts(M, g, [[-0.95, -0.55], [0.95, -0.55], [-0.95, 0.55], [0.95, 0.55]], 2.4);
    stripes(M, g, 2.1, 0.06, 2.42, 0, KINGDOM_BLUE, '#f3efe4', 7);
    for (let i = 0; i < 7; i++) mesh(boxGeo(0.3, 0.04, 1.3).translate(-0.9 + i * 0.3, 2.45, 0), mat(M, i % 2 ? KINGDOM_BLUE : '#f3efe4'), g);
    for (const s of [-1, 1]) flag(M, g, s * 0.95, 0.55, 3.0, s > 0 ? KINGDOM_GOLD : KINGDOM_BLUE);
    stripes(M, g, 2.0, 0.3, 0.35, 0.62, KINGDOM_BLUE, KINGDOM_GOLD, 8);
  } },
];

// ---- the shepherd: a satchel and a cloak, then the dogs, the lambs and the hut on wheels ----
const SHEPHERD = [
  { name: 'a satchel and a water gourd', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1);
    mesh(boxGeo(0.03, 0.9, 0.03).rotateZ(-0.62).translate(0, 0.5, 0.27), mat(M, '#4a2e1a'), g);
    mesh(boxGeo(0.12, 0.24, 0.3).translate(0.33, 0.18, 0), mat(M, '#8a6a4a'), g);
    mesh(new THREE.SphereGeometry(0.08, 8, 6).scale(1, 1.4, 1).translate(-0.32, 0.18, 0.08), mat(M, '#c9a060'), g);
  } },
  { name: 'a wool cloak', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2);
    mesh(cylGeo(0.26, 0.4, 0.95, 14, 1, true, Math.PI * 0.6, Math.PI * 0.8).translate(0, 0.25, 0), mat(M, '#7a6a52'), g);
    mesh(cylGeo(0.25, 0.25, 0.08, 14).translate(0, 0.76, 0), mat(M, '#7a6a52'), g);
  } },
  { name: 'a sheepdog', kind: 'S', at: cam(1.4, 1.2, -0.5), build(M, g) {
    const d = dog(M, '#2a2a2a');
    mesh(boxGeo(0.23, 0.1, 0.3).translate(0, 0.33, 0.1), mat(M, '#f3efe4'), d.g);
    g.add(d.g);
    return (t) => { const u = (t * 0.4) % 1; d.g.position.x = 0.4 * Math.sin(u * Math.PI * 2); d.g.rotation.y = 0.8 * Math.cos(u * Math.PI * 2); d.update(t); };
  } },
  { name: 'more sheep', kind: 'S', at: cam(2.2, -1.1, 0.1), build(M, g) {
    return grazing([sheepAt(M, g, -0.4, 0, 0.6), sheepAt(M, g, 0.5, 0.3, -0.9)]);
  } },
  { name: 'a flute', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 5); g.position.set(-0.31, 0.28, 0.08); g.rotation.x = 0.3;
    mesh(cylGeo(0.018, 0.018, 0.38, 6), mat(M, '#c9a060'), g);
    for (let i = 0; i < 4; i++) mesh(cylGeo(0.007, 0.007, 0.01, 5).rotateX(Math.PI / 2).translate(0, -0.1 + i * 0.06, 0.018), mat(M, '#3a2a1a'), g);
  } },
  { name: 'a hurdle pen', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    for (const [x, z, r] of [[0, -0.6, 0], [0, 0.6, 0], [-0.8, 0, Math.PI / 2], [0.8, 0, Math.PI / 2]]) {
      const h = group(g); h.position.set(x, 0, z); h.rotation.y = r;
      for (const sx of [-0.7, 0, 0.7]) mesh(boxGeo(0.05, 0.85, 0.05).translate(sx * (r ? 0.8 : 1), 0.42, 0), M.woodDark, h);
      for (const y of [0.3, 0.55, 0.8]) mesh(boxGeo(r ? 1.15 : 1.45, 0.05, 0.03).translate(0, y, 0), M.wood, h);
    }
    mesh(boxGeo(1.4, 0.06, 1.0).translate(0, 0.03, 0), M.hay, g);
  } },
  { name: 'lambs', kind: 'S', at: cam(2.1, 1.4, 0.5), build(M, g) {
    const L = [sheepAt(M, g, -0.3, 0, 0.4, 0.55), sheepAt(M, g, 0.3, 0.25, -1.2, 0.5)];
    return (t) => { L.forEach((o, i) => { const u = (t * 0.8 + i * 0.5) % 1; o.g.position.y = u < 0.2 ? Math.sin((u / 0.2) * Math.PI) * 0.12 : 0; o.head.rotation.x = 0.2 * Math.sin(t * 2 + i); }); };
  } },
  { name: "a shepherd's hut on wheels", kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    mesh(boxGeo(2.2, 1.3, 1.3).translate(0, 1.15, 0), mat(M, '#5a7a8a'), g);
    mesh(new THREE.CylinderGeometry(0.72, 0.72, 2.3, 14, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).translate(0, 1.8, 0), mat(M, '#7a8a8a', { metal: 0.3, rough: 0.6 }), g);
    for (const sx of [-0.8, 0.8]) for (const sz of [-0.62, 0.62]) mesh(cylGeo(0.3, 0.3, 0.06, 12).rotateX(Math.PI / 2).translate(sx, 0.3, sz), M.woodDark, g);
    mesh(boxGeo(0.6, 1.0, 0.05).translate(0.6, 1.1, 0.66), M.wood, g);
    mesh(boxGeo(0.4, 0.35, 0.05).translate(-0.4, 1.35, 0.66), mat(M, '#3d5f70'), g);
    for (let i = 0; i < 3; i++) mesh(boxGeo(0.5, 0.04, 0.2).translate(0.6, 0.15 + i * 0.17, 0.8 + i * -0.05), M.woodDark, g);
    mesh(cylGeo(0.05, 0.06, 0.4, 6).translate(-0.8, 2.6, -0.2), M.iron, g);
  } },
  { name: 'a second dog', kind: 'S', at: cam(1.3, 2.7, -Math.PI / 2), build(M, g) {
    const d = dog(M, '#a8865a');
    g.add(d.g);
    return (t) => { d.head.rotation.y = 0.6 * Math.sin(t * 0.5); d.update(t); };
  } },
  { name: 'a shearing frame with wool sacks', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g) {
    mesh(boxGeo(1.0, 0.08, 0.6).translate(0, 0.55, 0), M.wood, g);
    for (const x of [-0.42, 0.42]) mesh(boxGeo(0.07, 0.55, 0.5).translate(x, 0.27, 0), M.woodDark, g);
    mesh(new THREE.SphereGeometry(0.3, 10, 8).scale(1.2, 0.6, 0.9).translate(0, 0.72, 0), M.clothIvory, g);
    for (const [x, z] of [[0.85, 0.1], [0.75, -0.45], [1.25, -0.15]]) sack(M, g, x, 0, z, 1.3, '#efe6d0');
  } },
];

// ---- the engineer: set square and plans, then the workshop of models ----
const ENGINEER = [
  { name: 'a set square and compass', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(-0.31, 0.22, 0.05);
    mesh(boxGeo(0.02, 0.3, 0.04).translate(0, 0, 0), M.wood, g);
    mesh(boxGeo(0.02, 0.04, 0.22).translate(0, -0.13, 0.09), M.wood, g);
    mesh(boxGeo(0.01, 0.24, 0.015).rotateX(0.2).translate(0.02, 0.02, -0.06), brass(M), g);
    mesh(boxGeo(0.01, 0.24, 0.015).rotateX(-0.2).translate(0.02, 0.02, -0.12), brass(M), g);
  } },
  { name: 'rolled plans', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2); g.position.set(0.1, 0.4, -0.25); g.rotation.z = 0.8;
    for (let i = 0; i < 3; i++) mesh(cylGeo(0.04, 0.04, 0.6, 8).translate(i * 0.05, 0, -i * 0.03), mat(M, i % 2 ? '#d9e6ea' : '#efe2c0'), g);
    mesh(cylGeo(0.06, 0.06, 0.02, 8).translate(0.05, 0.1, -0.02), mat(M, '#7a2a24'), g);
  } },
  { name: 'a drawing table', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    mesh(boxGeo(1.0, 0.05, 0.7).rotateX(-0.35).translate(0, 1.0, 0), M.wood, g);
    for (const x of [-0.42, 0.42]) mesh(boxGeo(0.06, 1.0, 0.06).translate(x, 0.5, -0.15), M.woodDark, g);
    mesh(boxGeo(0.06, 0.85, 0.06).translate(0, 0.42, 0.2), M.woodDark, g);
    mesh(boxGeo(0.85, 0.01, 0.55).rotateX(-0.35).translate(0, 1.03, 0.01), mat(M, '#d9e6ea'), g);
    for (const [x, z, w] of [[-0.1, 0, 0.5], [0.1, 0.1, 0.3]]) mesh(boxGeo(w, 0.012, 0.015).rotateX(-0.35).translate(x, 1.045, z), mat(M, '#2d4f8e'), g);
  } },
  { name: 'a model catapult', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(boxGeo(0.5, 0.5, 0.5).translate(0, 0.25, 0), M.woodDark, g);
    mesh(boxGeo(0.4, 0.06, 0.6).translate(0, 0.53, 0), M.wood, g);
    const arm = group(g); arm.position.set(0, 0.6, -0.2);
    mesh(boxGeo(0.04, 0.04, 0.5).translate(0, 0, 0.25), M.wood, arm);
    mesh(new THREE.SphereGeometry(0.05, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, 0.03, 0.5), M.woodDark, arm);
    return (t) => { const u = (t * 0.45) % 1; arm.rotation.x = u < 0.1 ? -(u / 0.1) * 1.2 : -1.2 * Math.max(0, 1 - (u - 0.1) * 2); };
  } },
  { name: 'a pulley crane', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    mesh(boxGeo(0.12, 2.4, 0.12).translate(0, 1.2, 0), M.wood, g);
    mesh(boxGeo(1.3, 0.1, 0.1).translate(0.55, 2.35, 0), M.wood, g);
    mesh(boxGeo(0.08, 0.9, 0.08).rotateZ(-0.75).translate(0.3, 2.0, 0), M.woodDark, g);
    mesh(cylGeo(0.1, 0.1, 0.06, 10).rotateX(Math.PI / 2).translate(1.15, 2.28, 0), M.iron, g);
    const rope = mesh(cylGeo(0.01, 0.01, 1, 4), mat(M, '#c9b48a'), g), load = group(g);
    mesh(boxGeo(0.35, 0.3, 0.35), M.stone, load);
    return (t) => { const y = 0.6 + 0.45 * (1 + Math.sin(t * 0.8)); load.position.set(1.15, y, 0); rope.position.set(1.15, (2.2 + y + 0.15) / 2, 0); rope.scale.y = 2.2 - y - 0.15; };
  } },
  { name: 'a water wheel model', kind: 'S', at: cam(2.2, -1.1, 0.1), build(M, g) {
    mesh(boxGeo(1.0, 0.25, 0.5).translate(0, 0.12, 0), M.wood, g);
    mesh(boxGeo(0.9, 0.04, 0.3).translate(0, 0.26, 0), mat(M, '#4a7aa8', { rough: 0.2 }), g);
    for (const z of [-0.2, 0.2]) mesh(boxGeo(0.06, 0.55, 0.04).translate(0.1, 0.5, z), M.woodDark, g);
    const w = group(g); w.position.set(0.1, 0.62, 0);
    mesh(cylGeo(0.3, 0.3, 0.05, 14, 1, true).rotateX(Math.PI / 2), M.wood, w);
    for (let i = 0; i < 8; i++) mesh(boxGeo(0.04, 0.14, 0.16).translate(0, 0.3, 0).rotateZ((i / 8) * Math.PI * 2), M.wood, w);
    return (t) => { w.rotation.z = -t * 1.2; };
  } },
  { name: 'an assistant', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const plan = group(g); plan.position.set(0, 0, 0.45); table(M, plan, 0.8, 0.5, 0.75);
    mesh(boxGeo(0.6, 0.01, 0.4).translate(0, 0.79, 0), mat(M, '#d9e6ea'), plan);
    return worker(M, g, ctx, '#5a5a7a', (P, t) => { P.r.g.rotation.x = -0.75 + 0.05 * Math.sin(t * 5); P.l.g.rotation.x = -0.7; P.body.rotation.x = 0.22; P.head.rotation.y = 0.3 * Math.sin(t * 0.4); });
  } },
  { name: 'a big trebuchet frame', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    for (const z of [-0.45, 0.45]) {
      mesh(boxGeo(2.2, 0.14, 0.14).translate(0, 0.07, z), M.wood, g);
      for (const s of [-1, 1]) mesh(boxGeo(0.12, 2.2, 0.12).rotateZ(s * 0.32).translate(s * 0.35, 1.05, z), M.wood, g);
    }
    mesh(cylGeo(0.06, 0.06, 1.1, 8).rotateX(Math.PI / 2).translate(0, 2.05, 0), M.iron, g);
    const arm = group(g); arm.position.set(0, 2.05, 0);
    mesh(boxGeo(2.8, 0.1, 0.1).translate(0.4, 0, 0), M.woodDark, arm);
    mesh(boxGeo(0.45, 0.45, 0.45).translate(-0.9, -0.3, 0), M.stone, arm);
    return (t) => { arm.rotation.z = -0.5 + 0.08 * Math.sin(t * 0.5); };
  } },
  { name: 'a bridge model', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    table(M, g, 1.2, 0.5, 0.72);
    mesh(boxGeo(1.0, 0.03, 0.2).translate(0, 0.76, 0), mat(M, '#4a7aa8', { rough: 0.2 }), g);
    mesh(new THREE.TorusGeometry(0.42, 0.04, 5, 16, Math.PI).translate(0, 0.76, 0).scale(1, 0.45, 1), M.stone, g);
    mesh(boxGeo(1.05, 0.04, 0.22).translate(0, 0.96, 0), M.stone, g);
  } },
  { name: 'a working clock tower model', kind: 'S', at: cam(1.3, 2.7, -0.4), build(M, g) {
    mesh(boxGeo(0.6, 0.6, 0.6).translate(0, 0.3, 0), M.woodDark, g);
    mesh(boxGeo(0.4, 1.2, 0.4).translate(0, 1.2, 0), M.stone, g);
    mesh(new THREE.ConeGeometry(0.34, 0.5, 4).rotateY(Math.PI / 4).translate(0, 2.05, 0), M.roofTile, g);
    mesh(new THREE.CircleGeometry(0.15, 16).translate(0, 1.5, 0.21), mat(M, '#f3efe4'), g);
    const hand = group(g); hand.position.set(0, 1.5, 0.22);
    mesh(boxGeo(0.02, 0.12, 0.01).translate(0, 0.05, 0), M.iron, hand);
    return (t) => { hand.rotation.z = -t * 0.8; };
  } },
];

// ---- the beekeeper: a veil hat and gloves, then the honey yard ----
let veilMat = null;
const veil = () => (veilMat ??= new THREE.MeshStandardMaterial({ color: '#30302a', transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
const skep = (M, g, x, z, y = 0) => mesh(new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.3, 1).translate(x, y, z), M.hay, g);
const BEEKEEPER = [
  { name: 'a veil hat', kind: 'W', wear(P, M) {
    onHat(P);
    for (const o of [
      mesh(cylGeo(0.3, 0.3, 0.03, 18).translate(0, 1.2, 0), mat(M, '#efe6d0'), P.hat),
      mesh(cylGeo(0.16, 0.19, 0.16, 14).translate(0, 1.29, 0), mat(M, '#efe6d0'), P.hat),
      mesh(cylGeo(0.29, 0.25, 0.32, 16, 1, true).translate(0, 1.04, 0), veil(), P.hat),
    ]) o.userData.level = 1;
  } },
  { name: 'long leather gloves', kind: 'W', wear(P, M) {
    for (const arm of [P.r, P.l]) { const g = tagged(group(arm.g), 2); mesh(cylGeo(0.075, 0.07, 0.26, 8).translate(0, -0.5, 0), mat(M, '#c9a060'), g); }
  } },
  { name: 'more skeps', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    mesh(boxGeo(1.2, 0.45, 0.5).translate(0, 0.22, 0), M.woodDark, g);
    for (const x of [-0.32, 0.32]) skep(M, g, x, 0, 0.45);
    const bees = Array.from({ length: 6 }, (_, k) => mesh(new THREE.SphereGeometry(0.025, 5, 4), M.iron, g));
    return (t) => bees.forEach((b, k) => { const a = t * (2 + k * 0.3) + k; b.position.set((k % 2 ? 0.32 : -0.32) + 0.4 * Math.cos(a), 0.9 + 0.2 * Math.sin(a * 1.7), 0.35 * Math.sin(a)); });
  } },
  { name: 'honey jars on a shelf', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    shelf(M, g, 1.0, [0.6, 1.0, 1.4], 1.6);
    for (const y of [0.62, 1.02, 1.42]) for (let i = 0; i < 5; i++) jar(M, g, -0.4 + i * 0.2, y, 0, '#e0a020');
  } },
  { name: 'a flower bed', kind: 'S', at: cam(1.3, 2.7, -0.4), build(M, g) {
    mesh(boxGeo(1.4, 0.15, 0.7).translate(0, 0.075, 0), mat(M, '#5a3f2a'), g);
    const C = ['#d24d6a', '#e8c53a', '#7a4fb0', '#f3efe4'];
    for (let i = 0; i < 14; i++) {
      const x = -0.6 + (i % 7) * 0.2, z = -0.2 + Math.floor(i / 7) * 0.35;
      mesh(cylGeo(0.01, 0.01, 0.3, 4).translate(x, 0.3, z), mat(M, '#4d7a3a'), g);
      mesh(new THREE.SphereGeometry(0.06, 6, 5).translate(x, 0.47, z), mat(M, C[i % 4]), g);
    }
  } },
  { name: 'a honey press', kind: 'S', at: cam(2.2, -1.1, 0.1), build(M, g) {
    mesh(cylGeo(0.3, 0.32, 0.6, 12).translate(0, 0.3, 0), M.wood, g);
    for (const s of [-1, 1]) mesh(boxGeo(0.07, 1.3, 0.07).translate(s * 0.38, 0.65, 0), M.woodDark, g);
    mesh(boxGeo(0.85, 0.1, 0.12).translate(0, 1.3, 0), M.woodDark, g);
    const screw = group(g); screw.position.set(0, 1.0, 0);
    mesh(cylGeo(0.04, 0.04, 0.6, 8), M.iron, screw);
    mesh(cylGeo(0.015, 0.015, 0.6, 5).rotateZ(Math.PI / 2).translate(0, 0.3, 0), M.iron, screw);
    mesh(cylGeo(0.26, 0.26, 0.06, 12).translate(0, -0.3, 0), M.woodDark, screw);
    mesh(cylGeo(0.12, 0.1, 0.18, 10).translate(0.45, 0.09, 0.2), mat(M, '#e0a020'), g);
    return (t) => { screw.rotation.y = t * 0.8; screw.position.y = 1.0 - 0.05 * ((t * 0.13) % 1); };
  } },
  { name: 'wax candles on sale', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    table(M, g, 0.8, 0.45, 0.7);
    for (let i = 0; i < 8; i++) mesh(cylGeo(0.025, 0.025, 0.18 + (i % 3) * 0.06, 6).translate(-0.3 + (i % 4) * 0.2, 0.83 + (i % 3) * 0.03, (i < 4 ? -0.08 : 0.08)), mat(M, '#f0d68a'), g);
  } },
  { name: 'a helper', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const P = ctx.rig(M, '#c9b48a'); g.add(P.root);
    mesh(cylGeo(0.29, 0.25, 0.32, 16, 1, true).translate(0, 1.04, 0), veil(), P.hat);
    const frame = group(P.root); frame.position.set(0, 0.25, 0.35);
    mesh(boxGeo(0.4, 0.3, 0.03), mat(M, '#e0a020'), frame);
    return (t) => { P.r.g.rotation.x = P.l.g.rotation.x = -1.0 + 0.1 * Math.sin(t * 1.2); frame.rotation.y = 0.3 * Math.sin(t * 1.2); };
  } },
  { name: 'a little roof over the skeps', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    posts(M, g, [[-0.75, -0.4], [0.75, -0.4], [-0.75, 0.4], [0.75, 0.4]], 1.5);
    mesh(gableGeo(1.8, 1.1, 0.5).translate(0, 1.5, 0), M.roofTile, g);
  } },
  { name: 'a stall of honey cakes and candles', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    posts(M, g, [[-1.0, -0.4], [1.0, -0.4], [-1.0, 0.4], [1.0, 0.4]], 2.1);
    for (let i = 0; i < 7; i++) mesh(boxGeo(2.2 / 7, 0.04, 1.1).rotateX(0.12).translate(-1.1 + (i + 0.5) * (2.2 / 7), 2.12, 0), mat(M, i % 2 ? '#e0a020' : '#f3efe4'), g);
    table(M, g, 1.9, 0.7, 0.85);
    for (let i = 0; i < 5; i++) mesh(cylGeo(0.1, 0.11, 0.07, 10).translate(-0.7 + i * 0.35, 0.92, 0.1), mat(M, '#c98a3a'), g);
    for (let i = 0; i < 6; i++) mesh(cylGeo(0.025, 0.025, 0.25, 6).translate(-0.6 + i * 0.24, 1.0, -0.2), mat(M, '#f0d68a'), g);
    mesh(boxGeo(0.7, 0.3, 0.04).translate(0, 1.75, 0.42), mat(M, '#5a3a1a'), g);
    skep(M, g, 0, 0.42, 1.92).scale.setScalar(0.5);
  } },
];

// ---- the peasant: a better spade and a straw hat, then the cottage garden ----
const PEASANT = [
  { name: 'a spade with an iron edge', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0, 0.3, -0.24); g.rotation.z = -0.4;
    mesh(cylGeo(0.02, 0.025, 0.9, 6), M.wood, g);
    mesh(boxGeo(0.2, 0.26, 0.03).translate(0, -0.55, 0), steel(M), g);
  } },
  { name: 'a straw hat', kind: 'W', wear(P, M) {
    onHat(P);
    for (const o of [
      mesh(cylGeo(0.34, 0.34, 0.03, 18).translate(0, 1.16, 0), M.hay, P.hat),
      mesh(cylGeo(0.16, 0.19, 0.16, 14).translate(0, 1.25, 0), M.hay, P.hat),
    ]) o.userData.level = 2;
  } },
  { name: 'a goat', kind: 'S', at: cam(1.4, 1.2, -0.5), build(M, g) {
    const q = quadruped(M, { coat: '#e8e2d6', len: 0.75, h: 0.7, w: 0.3, headLen: 0.25, horns: true });
    g.add(q.g);
    mesh(boxGeo(0.05, 0.1, 0.03).translate(0, -0.15, 0.22), mat(M, '#e8e2d6'), q.head); // the beard
    return (t) => { q.head.rotation.x = 0.4 * Math.max(0, Math.sin(t * 0.9)); };
  } },
  { name: 'a vegetable patch', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    mesh(boxGeo(1.4, 0.1, 1.0).translate(0, 0.05, 0), mat(M, '#5a3f2a'), g);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
      const x = -0.55 + i * 0.27, z = -0.3 + r * 0.3;
      if (r === 1) mesh(new THREE.SphereGeometry(0.1, 8, 6).translate(x, 0.15, z), M.greens, g);
      else { mesh(new THREE.ConeGeometry(0.03, 0.12, 6).rotateX(Math.PI).translate(x, 0.12, z), mat(M, '#d9782a'), g); mesh(new THREE.ConeGeometry(0.05, 0.14, 5).translate(x, 0.24, z), mat(M, '#4d7a3a'), g); }
    }
  } },
  { name: 'a water butt', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    barrel(M, g, 0, 0);
    mesh(cylGeo(0.24, 0.24, 0.02, 12).translate(0, 0.66, 0), mat(M, '#4a7aa8', { rough: 0.2 }), g);
    mesh(cylGeo(0.12, 0.1, 0.14, 8).translate(0.4, 0.07, 0.1), M.woodDark, g);
  } },
  { name: 'geese', kind: 'S', at: cam(2.2, -1.1, 0.1), build(M, g) {
    const G = [[0, 0, 0.4], [0.45, 0.25, 2.2], [-0.35, 0.35, 4]].map(([x, z, r]) => {
      const b = group(g); b.position.set(x, 0, z); b.rotation.y = r;
      mesh(new THREE.SphereGeometry(0.16, 10, 8).scale(1, 0.85, 1.4).translate(0, 0.22, 0), mat(M, '#f3efe4'), b);
      const n = group(b); n.position.set(0, 0.28, 0.16);
      mesh(cylGeo(0.035, 0.04, 0.26, 6).translate(0, 0.12, 0), mat(M, '#f3efe4'), n);
      mesh(new THREE.ConeGeometry(0.03, 0.08, 6).rotateX(Math.PI / 2).translate(0, 0.25, 0.06), mat(M, '#e0a020'), n);
      return { b, n, x, z };
    });
    return (t) => G.forEach((o, i) => { o.n.rotation.x = 0.9 * Math.max(0, Math.sin(t * 1.3 + i * 2)); o.b.position.x = o.x + 0.1 * Math.sin(t * 0.4 + i); });
  } },
  { name: 'a wattle fence', kind: 'S', at: cam(2.8, 0.9, 0.1), build(M, g) {
    for (let i = 0; i < 7; i++) mesh(cylGeo(0.025, 0.03, 0.85, 5).translate(-1.2 + i * 0.4, 0.42, 0), M.woodDark, g);
    for (const y of [0.2, 0.35, 0.5, 0.65]) mesh(boxGeo(2.5, 0.06, 0.05).translate(0, y, (y * 10) % 2 ? 0.02 : -0.02), M.wood, g);
  } },
  { name: 'a donkey', kind: 'S', at: cam(2.9, -2.1, 0.9), build(M, g) {
    const d = donkey(M);
    g.add(d.g);
    for (const s of [-1, 1]) mesh(boxGeo(0.12, 0.3, 0.4).translate(s * 0.28, 0.75, 0), mat(M, '#8a6a4a'), g);
    return (t) => { d.head.rotation.x = 0.3 + 0.25 * Math.max(0, Math.sin(t * 0.7)); };
  } },
  { name: 'a lean-to shed', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    posts(M, g, [[-0.8, 0.5], [0.8, 0.5]], 1.6);
    mesh(boxGeo(1.8, 2.1, 0.1).translate(0, 1.05, -0.5), M.wood, g);
    mesh(boxGeo(1.9, 0.06, 1.25).rotateX(0.35).translate(0, 1.85, 0.0), M.roofTile, g);
    for (let i = 0; i < 3; i++) mesh(cylGeo(0.06, 0.06, 0.6, 6).rotateX(Math.PI / 2).translate(-0.5 + i * 0.12, 0.08 + i * 0.1, -0.2), M.wood, g);
    sack(M, g, 0.5, 0, -0.15);
  } },
  { name: 'a cottage garden with an apple tree', kind: 'S', at: cam(3.4, -0.4), build(M, g) {
    mesh(cylGeo(0.12, 0.16, 1.6, 8).translate(0, 0.8, 0), M.woodDark, g);
    mesh(new THREE.SphereGeometry(0.85, 12, 9).scale(1, 0.85, 1).translate(0, 2.1, 0), M.greens, g);
    for (const [x, y, z] of [[0.5, 2.0, 0.55], [-0.4, 1.9, 0.6], [0.1, 2.5, 0.65], [0.6, 2.4, 0.2], [-0.6, 2.3, 0.3]]) mesh(new THREE.SphereGeometry(0.07, 8, 6).translate(x, y, z), mat(M, '#c0281e'), g);
    for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.12, 8, 6).translate(-1.0 + i * 0.5, 0.12, 0.7), mat(M, ['#d24d6a', '#e8c53a', '#7a4fb0'][i % 3]), g);
    mesh(new THREE.SphereGeometry(0.07, 8, 6).translate(0.35, 0.07, 0.4), mat(M, '#c0281e'), g); // a fallen apple
  } },
];

/** The set-piece helpers wave 4 shares (levels4.js). */
export { table, shelf, book, jar, sack, stripes, flag, worker };

/** Wave 3's ladders (levels.js LADDERS). */
export const WAVE3 = { scholar: SCHOLAR, hunter: HUNTER, executioner: EXECUTIONER, miner: MINER, cook: COOK, crier: CRIER,
  shepherd: SHEPHERD, engineer: ENGINEER, beekeeper: BEEKEEPER, peasant: PEASANT };

/**
 * The scenes where a wave 3 trade's set pieces stand (levels2.js SET_SCENES): not in a room (the lecture), down the Mine,
 * at a market stall, on the Crier's Stand, at a building site or among the Apiary's benches; the hunter's only out in the
 * clearing (his yard laid out down the shot, beyond the quarry's line). `null`: the job's first scene.
 */
export const SET_SCENES3 = {
  scholar: [null, 'desk'], hunter: ['boar', 'stag'], executioner: [null, 'chop', 'grind'], miner: [null, 'face'],
  cook: [null, 'cauldron'], crier: [null, 'proclaim'], shepherd: [null, 'pen'], engineer: [null, 'trebuchet'],
  beekeeper: [null, 'smoke', 'honey', 'swarm'], peasant: [null, 'spade', 'sow', 'laundry'],
};

/** The scene of a purchase shot, by trade, best first (levels.js levelVariant). */
export const PREFER3 = {
  scholar: ['desk'], hunter: ['stag', 'boar'], executioner: ['chop', 'grind'], miner: ['face'], cook: ['cauldron'], crier: ['proclaim'],
  shepherd: ['pen'], engineer: ['trebuchet'], beekeeper: ['honey', 'smoke'], peasant: ['spade', 'sow'],
};
