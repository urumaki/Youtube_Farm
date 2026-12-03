// Trade levels, wave 4 (owner 2026-12-03, docs/superpowers/specs/2026-12-02-trade-levels-design.md): the tailor, the stablehand,
// the bishop, the woodcutter, the librarian, the fletcher, the teacher, the astronomer, the philosopher, the rat catcher (comic),
// the tanner, the butcher, the cobbler, the adviser and the barber. The same kinds of piece as levels.js to levels3.js: worn (W,
// on the rig: body frame, the torso -0.09..0.81, the belt at 0.46, the head at 1.04, the hat group from 1.12, the arms from the
// shoulders at (±0.3, 0.8), a hand at P.r.hand) and set (S, frame 'work': laid out as the camera sees a croft shot, `cam(d, l, r)`;
// the barber's also at his shop front, `shop`). Where a trade already wears the spec's piece (the bishop's mitre, the tailor's
// tape, the barber's apron and chair...) another piece takes its place (the spec's wave 4 notes). Medieval, nothing magic, nobody
// hurt: the rat catcher's rat sits unhurt in its cage.
import * as THREE from 'three';
import { cylGeo, boxGeo, gableGeo } from './kit.js';
import { mat, steel, brass, KINGDOM_BLUE, KINGDOM_GOLD, cam, mesh, group, dog, horse, donkey, hen, crate, barrel, posts, onHat, tagged } from './levelKit.js';
import { table, shelf, book, jar, sack, stripes, flag, worker } from './levels3.js';
import { signTexture } from './textures.js';

// ---- shared bits ----
/** An awning on four posts, sloping down to the front, in stripes of a and b. */
const awning = (M, g, w, d, h, a, b) => {
  posts(M, g, [[-w / 2, -d / 2], [w / 2, -d / 2]], h + 0.25);
  posts(M, g, [[-w / 2, d / 2], [w / 2, d / 2]], h);
  const roof = group(g); roof.position.set(0, h + 0.14, 0); roof.rotation.x = Math.atan2(0.25, d);
  const n = 7;
  for (let i = 0; i < n; i++) mesh(boxGeo(w / n, 0.04, d + 0.3).translate(-w / 2 + (i + 0.5) * (w / n), 0, 0), mat(M, i % 2 ? a : b), roof);
  for (let i = 0; i < n; i++) mesh(boxGeo(w / n, 0.18, 0.03).translate(-w / 2 + (i + 0.5) * (w / n), -0.1, d / 2 + 0.15), mat(M, i % 2 ? b : a), roof);
};
/** A lean-to roof on posts (a shed, a stall), open at the front. */
const leanTo = (M, g, w, d, h, roof = M.roofTile) => {
  posts(M, g, [[-w / 2, -d / 2], [w / 2, -d / 2]], h + 0.4);
  posts(M, g, [[-w / 2, d / 2], [w / 2, d / 2]], h);
  mesh(boxGeo(w + 0.3, 0.08, d + 0.5).rotateX(Math.atan2(0.4, d)).translate(0, h + 0.24, 0), roof, g);
  mesh(boxGeo(w, h + 0.4, 0.06).translate(0, (h + 0.4) / 2, -d / 2 - 0.05), M.wood, g); // the back wall
};
const signs = new Map();
/** A board with carved gold letters (textures.js signTexture); plain wood outside a browser (the tests). */
const signBoard = (M, g, text, w, h, y, z = 0) => {
  if (!signs.has(text)) signs.set(text, typeof document === 'undefined' ? M.woodDark : new THREE.MeshStandardMaterial({ map: signTexture(text), roughness: 0.7 }));
  mesh(boxGeo(w + 0.08, h + 0.08, 0.05).translate(0, y, z - 0.03), M.woodDark, g);
  mesh(new THREE.PlaneGeometry(w, h).translate(0, y, z), signs.get(text), g);
};
/** A cat, sitting (or lying: `lie`), its tail swishing. */
function cat(M, coat = '#d08a3c', { lie = false } = {}) {
  const g = new THREE.Group(), c = mat(M, coat);
  if (lie) mesh(new THREE.SphereGeometry(0.14, 10, 8).scale(1.5, 0.6, 0.9).translate(0, 0.09, 0), c, g);
  else mesh(new THREE.SphereGeometry(0.12, 10, 8).scale(0.9, 1.3, 1.1).translate(0, 0.15, 0), c, g);
  const head = group(g); head.position.set(lie ? 0.2 : 0, lie ? 0.12 : 0.33, lie ? 0 : 0.05);
  mesh(new THREE.SphereGeometry(0.085, 10, 8), c, head);
  for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.03, 0.07, 4).translate(lie ? 0 : s * 0.05, 0.08, lie ? s * 0.05 : 0), c, head);
  if (!lie) for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.014, 5, 4).translate(s * 0.035, 0.015, 0.075), mat(M, '#2a3a1a'), head);
  const tail = group(g); tail.position.set(lie ? -0.2 : 0, 0.05, lie ? 0 : -0.12);
  mesh(cylGeo(0.02, 0.025, 0.26, 5).rotateX(lie ? 0 : -1.2).rotateZ(lie ? 1.3 : 0).translate(lie ? -0.12 : 0, 0.04, lie ? 0 : -0.1), c, tail);
  return { g, head, tail, update: (t) => { tail.rotation.y = 0.5 * Math.sin(t * 1.7); } };
}
/** A goose: a white body, a long neck that dips to the grass. */
function goose(M) {
  const g = new THREE.Group(), w = mat(M, '#f2efe6');
  mesh(new THREE.SphereGeometry(0.16, 10, 8).scale(0.9, 0.8, 1.4).translate(0, 0.25, 0), w, g);
  const neck = group(g); neck.position.set(0, 0.3, 0.18);
  mesh(cylGeo(0.035, 0.045, 0.3, 6).translate(0, 0.15, 0), w, neck);
  mesh(new THREE.SphereGeometry(0.055, 8, 6).translate(0, 0.31, 0.03), w, neck);
  mesh(new THREE.ConeGeometry(0.025, 0.08, 6).rotateX(Math.PI / 2).translate(0, 0.3, 0.1), mat(M, '#e8902a'), neck);
  for (const x of [-0.05, 0.05]) mesh(cylGeo(0.012, 0.012, 0.13, 4).translate(x, 0.07, 0), mat(M, '#e8902a'), g);
  return { g, neck };
}
/** A small helper rig scaled down (a pupil, a choir boy, an apprentice child). */
const child = (M, g, ctx, color, s = 0.72, opts) => { const P = ctx.rig(M, color, opts); P.root.scale.setScalar(s); g.add(P.root); return P; };
const stool = (M, g, x = 0, z = 0, h = 0.45) => { mesh(cylGeo(0.2, 0.22, 0.06, 10).translate(x, h, z), M.wood, g); for (let i = 0; i < 3; i++) { const a = i * 2.1; mesh(cylGeo(0.025, 0.03, h, 5).translate(x + 0.13 * Math.cos(a), h / 2, z + 0.13 * Math.sin(a)), M.woodDark, g); } };
const bench = (M, g, w, h = 0.45, top = M.wood) => { mesh(boxGeo(w, 0.07, 0.35).translate(0, h, 0), top, g); for (const s of [-1, 1]) mesh(boxGeo(0.07, h, 0.3).translate(s * (w / 2 - 0.12), h / 2, 0), M.woodDark, g); };
const plinth = (M, g, h = 0.9, w = 0.5, m = M.stone) => { mesh(boxGeo(w, h, w).translate(0, h / 2, 0), m, g); mesh(boxGeo(w + 0.1, 0.07, w + 0.1).translate(0, h, 0), m, g); };
const cloth = (M, c) => mat(M, c, { rough: 0.95 });

// ---- the tailor: shears and pincushion, then the shop fills with cloth ----
const TAILOR = [
  { name: 'a pair of shears at the belt', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0.27, 0.38, 0.14); g.rotation.z = 0.2;
    for (const s of [-1, 1]) mesh(boxGeo(0.025, 0.2, 0.01).rotateZ(s * 0.12).translate(s * 0.012, -0.1, 0), steel(M), g);
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.03, 0.009, 5, 10).translate(s * 0.03, 0.03, 0), mat(M, '#2a2a30'), g);
  } },
  { name: 'a pincushion on the wrist', kind: 'W', wear(P, M) {
    const g = tagged(group(P.l.elbow), 2); g.position.set(0, -0.26, 0);
    mesh(cylGeo(0.1, 0.1, 0.03, 10), mat(M, '#5a3a22'), g);
    mesh(new THREE.SphereGeometry(0.07, 10, 8).scale(1, 0.6, 1).translate(0.07, 0, 0), mat(M, '#c0281e'), g);
    for (let i = 0; i < 5; i++) mesh(cylGeo(0.004, 0.004, 0.06, 3).rotateZ(0.6 - i * 0.3).translate(0.07 + 0.02 * Math.cos(i), 0.04, 0.02 * Math.sin(i * 2)), steel(M), g);
  } },
  { name: 'bolts of cloth on a rack', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    for (const s of [-1, 1]) mesh(boxGeo(0.06, 1.3, 0.5).translate(s * 0.55, 0.65, 0), M.woodDark, g);
    const C = ['#9b1f24', '#2d4f8e', '#3d7a4a', '#d9b13b', '#6a4a8a', '#efe6d0'];
    C.forEach((c, i) => mesh(cylGeo(0.09, 0.09, 1.05, 10).rotateZ(Math.PI / 2).translate(0, 0.25 + Math.floor(i / 2) * 0.4, (i % 2) * 0.2 - 0.1), cloth(M, c), g));
  } },
  { name: 'a dress form with a half-sewn gown', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(cylGeo(0.2, 0.25, 0.04, 10).translate(0, 0.02, 0), M.woodDark, g);
    mesh(cylGeo(0.025, 0.025, 0.7, 6).translate(0, 0.35, 0), M.woodDark, g);
    mesh(cylGeo(0.16, 0.2, 0.5, 12).translate(0, 1.05, 0), mat(M, '#d9c9a8'), g); // the form
    mesh(new THREE.SphereGeometry(0.07, 8, 6).translate(0, 1.34, 0), M.woodDark, g);
    mesh(new THREE.ConeGeometry(0.42, 0.75, 14, 1, true, 0, Math.PI * 1.25).translate(0, 0.55, 0), cloth(M, '#2d4f8e'), g); // the half-sewn skirt
    mesh(cylGeo(0.17, 0.21, 0.32, 12, 1, true).translate(0, 0.98, 0), cloth(M, '#2d4f8e'), g);
    for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.012, 4, 3).translate(0.2 * Math.cos(i), 0.95 + i * 0.05, 0.2 * Math.sin(i)), steel(M), g);
  } },
  { name: 'a mirror on a stand', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    for (const s of [-1, 1]) mesh(boxGeo(0.06, 1.7, 0.06).translate(s * 0.32, 0.85, 0), M.woodDark, g);
    mesh(boxGeo(0.7, 1.1, 0.05).translate(0, 1.05, 0), brass(M), g);
    mesh(boxGeo(0.6, 1.0, 0.02).translate(0, 1.05, 0.03), mat(M, '#cfd8dc', { metal: 0.9, rough: 0.08 }), g);
  } },
  { name: 'a basket of buttons and ribbons', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    stool(M, g, 0, 0, 0.55);
    mesh(cylGeo(0.24, 0.18, 0.18, 12, 1, true).translate(0, 0.67, 0), M.hay, g);
    const C = ['#c0281e', '#d9b13b', '#2d4f8e', '#efe6d0', '#3d7a4a'];
    for (let i = 0; i < 12; i++) mesh(cylGeo(0.03, 0.03, 0.015, 8).translate(0.15 * Math.cos(i * 2.4), 0.74, 0.15 * Math.sin(i * 2.4)), mat(M, C[i % 5]), g);
    for (let i = 0; i < 3; i++) mesh(boxGeo(0.04, 0.35, 0.01).rotateZ(0.3 - i * 0.3).translate(-0.18 + i * 0.18, 0.62, 0.2), mat(M, C[i]), g);
  } },
  { name: 'an apprentice sewing', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    stool(M, g, 0, 0);
    const P = ctx.rig(M, '#8a6a4a', { seated: true }); g.add(P.root); P.root.position.z = -0.15;
    mesh(boxGeo(0.5, 0.02, 0.4).translate(0, 0.72, 0.3), cloth(M, '#9b1f24'), g); // the cloth on the knees
    return (t) => { const u = (t * 0.9) % 1; P.r.g.rotation.x = -0.9 - 0.6 * Math.sin(u * Math.PI); P.r.g.rotation.z = -0.25 * Math.sin(u * Math.PI); P.l.g.rotation.x = -0.75; P.body.rotation.x = 0.2; };
  } },
  { name: 'a customer trying on a cloak', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g, ctx) {
    const P = ctx.rig(M, '#4a5a6a'); g.add(P.root);
    const c = group(P.body); mesh(boxGeo(0.62, 1.1, 0.03).rotateX(0.1).translate(0, 0.3, -0.27), cloth(M, '#3d7a4a'), c);
    mesh(new THREE.SphereGeometry(0.05, 8, 6).translate(0, 0.82, 0.2), brass(M), c);
    return (t) => { P.root.rotation.y = 0.5 * Math.sin(t * 0.6); P.l.g.rotation.z = 0.25; P.r.g.rotation.x = -0.4 - 0.2 * Math.sin(t * 0.6); };
  } },
  { name: 'a striped awning', kind: 'S', at: cam(4.4, 0.3), build(M, g) { awning(M, g, 3.0, 1.4, 2.2, '#2d4f8e', '#efe6d0'); } },
  { name: 'an embroidered coat on show', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    mesh(cylGeo(0.2, 0.24, 0.05, 10).translate(0, 0.03, 0), M.woodDark, g);
    mesh(cylGeo(0.03, 0.03, 1.7, 6).translate(0, 0.85, 0), M.woodDark, g);
    mesh(boxGeo(0.7, 0.04, 0.04).translate(0, 1.62, 0), M.woodDark, g);
    mesh(cylGeo(0.24, 0.36, 1.1, 12).translate(0, 1.05, 0), cloth(M, '#6a1f3a'), g);
    for (const y of [0.55, 1.58]) mesh(cylGeo(y > 1 ? 0.245 : 0.365, y > 1 ? 0.245 : 0.365, 0.06, 12).translate(0, y, 0), mat(M, KINGDOM_GOLD, { metal: 0.6, rough: 0.4 }), g);
    mesh(boxGeo(0.06, 1.0, 0.02).translate(0, 1.05, 0.31), mat(M, KINGDOM_GOLD, { metal: 0.6, rough: 0.4 }), g);
    for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.025, 6, 5).translate(0, 0.65 + i * 0.18, 0.33), brass(M), g);
  } },
];

// ---- the stablehand: brush and jerkin, then the yard of a fine stable ----
const STABLEHAND = [
  { name: 'a curry brush', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(-0.29, 0.38, 0.1);
    mesh(boxGeo(0.06, 0.07, 0.16), mat(M, '#6b4325'), g);
    mesh(boxGeo(0.07, 0.04, 0.15).translate(0, -0.05, 0), mat(M, '#2a2018'), g);
  } },
  { name: 'a leather jerkin', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2), l = mat(M, '#7a4f2a');
    mesh(cylGeo(0.215, 0.29, 0.62, 12, 1, true).translate(0, 0.43, 0), l, g);
    for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.015, 5, 4).translate(0, 0.25 + i * 0.13, 0.26 - i * 0.013), brass(M), g);
  } },
  { name: 'a hay rack', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    posts(M, g, [[-0.6, 0], [0.6, 0]], 1.4);
    for (const y of [0.7, 1.35]) mesh(boxGeo(1.3, 0.05, 0.05).translate(0, y, 0), M.woodDark, g);
    for (let i = 0; i < 7; i++) mesh(cylGeo(0.015, 0.015, 0.7, 4).rotateX(0.35).translate(-0.5 + i * 0.17, 1.03, 0.12), M.wood, g);
    mesh(new THREE.SphereGeometry(0.4, 10, 6).scale(1.4, 0.55, 0.6).translate(0, 1.38, 0.15), M.hay, g);
  } },
  { name: 'a water trough', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(boxGeo(1.2, 0.45, 0.45).translate(0, 0.25, 0), M.woodDark, g);
    mesh(boxGeo(1.1, 0.02, 0.35).translate(0, 0.44, 0), mat(M, '#4a7aa0', { rough: 0.15 }), g);
  } },
  { name: 'saddles on a rail', kind: 'S', at: cam(0.4, 1.3, 0.3), build(M, g) {
    posts(M, g, [[-0.65, 0], [0.65, 0]], 1.1);
    mesh(boxGeo(1.4, 0.08, 0.08).translate(0, 1.05, 0), M.woodDark, g);
    for (const x of [-0.35, 0.35]) {
      mesh(new THREE.SphereGeometry(0.28, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.8, 0.45, 1.1).translate(x, 1.08, 0), mat(M, '#6b4325'), g);
      for (const s of [-1, 1]) mesh(boxGeo(0.02, 0.45, 0.12).translate(x + s * 0.2, 0.85, 0), mat(M, '#4a2e18'), g);
    }
  } },
  { name: 'a second horse', kind: 'S', at: cam(-0.6, 1.9, 0.5), build(M, g) {
    const h = horse(M, '#8c8780'); g.add(h.g);
    return (t) => { h.head.rotation.x = 0.2 + 0.25 * Math.max(0, Math.sin(t * 0.5 + 1)); };
  } },
  { name: 'a foal', kind: 'S', at: cam(-1.9, 1.6, 1.3), build(M, g) {
    const h = horse(M, '#a0703c'); h.g.scale.setScalar(0.5); g.add(h.g);
    return (t) => { h.g.position.z = 0.15 * Math.sin(t * 0.8); h.head.rotation.y = 0.3 * Math.sin(t * 1.3); };
  } },
  { name: 'a stable boy with a pitchfork', kind: 'S', at: cam(-0.2, 0.9, 0.5), build(M, g, ctx) {
    const P = child(M, g, ctx, '#7a6a4a', 0.85);
    const f = group(P.r.hand); mesh(cylGeo(0.02, 0.02, 1.3, 5).translate(0, 0.2, 0), M.wood, f);
    for (const x of [-0.06, 0, 0.06]) mesh(cylGeo(0.01, 0.006, 0.25, 4).translate(x, 0.95, 0), M.iron, f);
    mesh(boxGeo(0.14, 0.02, 0.02).translate(0, 0.83, 0), M.iron, f);
    f.rotation.x = -1.3;
    haySpot(M, g);
    return (t) => { const u = Math.sin(t * 2.2); P.r.g.rotation.x = -0.6 + 0.35 * u; P.l.g.rotation.x = -0.7 + 0.35 * u; P.body.rotation.x = 0.25 + 0.15 * u; };
  } },
  { name: 'a stall roof with a weathervane', kind: 'S', at: cam(4.6, -0.2), build(M, g) {
    leanTo(M, g, 3.0, 1.6, 2.3);
    const vane = group(g); vane.position.set(0, 3.0, -0.3);
    mesh(cylGeo(0.02, 0.02, 0.6, 5).translate(0, -0.2, 0), M.iron, g).position.set(0, 3.0, -0.3);
    mesh(boxGeo(0.45, 0.2, 0.02).translate(0.05, 0.12, 0), M.iron, vane); // a horse's shape, cut from iron
    mesh(boxGeo(0.1, 0.18, 0.02).translate(-0.22, 0.24, 0), M.iron, vane);
    return (t) => { vane.rotation.y = 0.4 * Math.sin(t * 0.3); };
  } },
  { name: 'a white horse in a decorated harness', kind: 'S', at: cam(-1.3, -0.9, -0.3), build(M, g) {
    const h = horse(M, '#eeeae2'); g.add(h.g);
    const red = mat(M, '#9b1f24');
    const drape = red.clone(); drape.side = THREE.DoubleSide;
    mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 16, 1, true, Math.PI - 1.75, 3.5).rotateX(Math.PI / 2).translate(0, 1.2, -0.05), drape, g); // the caparison
    for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.03, 6, 5).translate(0.3, 1.1, -0.35 + i * 0.2), mat(M, KINGDOM_GOLD, { metal: 0.7, rough: 0.3 }), g);
    mesh(new THREE.SphereGeometry(0.06, 8, 6).scale(1, 2.2, 1).translate(0, 0.3, -0.02), mat(M, KINGDOM_GOLD), h.head); // a plume
    return (t) => { h.head.rotation.x = 0.1 * Math.sin(t * 0.7); };
  } },
];
function haySpot(M, g) { mesh(new THREE.SphereGeometry(0.35, 8, 6).scale(1.3, 0.45, 1).translate(0.1, 0.08, 0.85), M.hay, g); }

// ---- the bishop: crosier and cope (his mitre he has), then the furnishings of a cathedral out of doors ----
const BISHOP = [
  { name: 'a crosier', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(-0.4, 0.2, 0.15);
    mesh(cylGeo(0.022, 0.022, 1.85, 6).translate(0, 0.25, 0), mat(M, KINGDOM_GOLD, { metal: 0.7, rough: 0.35 }), g);
    mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 14, Math.PI * 1.4).rotateZ(-0.2).translate(0.08, 1.2, 0), mat(M, KINGDOM_GOLD, { metal: 0.7, rough: 0.35 }), g);
  } },
  { name: 'a gold-trimmed cope', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2);
    mesh(cylGeo(0.26, 0.42, 1.05, 14, 1, true, Math.PI * 0.75, Math.PI * 1.5).translate(0, 0.3, -0.02), cloth(M, '#efe6d0'), g);
    mesh(cylGeo(0.425, 0.425, 0.07, 14, 1, true, Math.PI * 0.75, Math.PI * 1.5).translate(0, -0.2, -0.02), mat(M, KINGDOM_GOLD, { metal: 0.6, rough: 0.4 }), g);
    mesh(new THREE.SphereGeometry(0.05, 8, 6).translate(0, 0.76, 0.2), mat(M, KINGDOM_GOLD, { metal: 0.6, rough: 0.4 }), g);
  } },
  { name: 'a gilded lectern', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    const gold = mat(M, KINGDOM_GOLD, { metal: 0.7, rough: 0.35 });
    mesh(cylGeo(0.2, 0.28, 0.08, 10).translate(0, 0.04, 0), gold, g);
    mesh(cylGeo(0.05, 0.07, 1.1, 8).translate(0, 0.6, 0), gold, g);
    mesh(boxGeo(0.55, 0.05, 0.42).rotateX(0.4).translate(0, 1.18, 0), gold, g);
    mesh(boxGeo(0.46, 0.04, 0.32).rotateX(0.4).translate(0, 1.22, 0.01), mat(M, '#f3ead2'), g);
  } },
  { name: 'tall candlesticks', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    const flames = [];
    for (const x of [-0.3, 0.3]) {
      mesh(cylGeo(0.14, 0.18, 0.06, 10).translate(x, 0.03, 0), brass(M), g);
      mesh(cylGeo(0.03, 0.04, 1.2, 8).translate(x, 0.63, 0), brass(M), g);
      mesh(cylGeo(0.05, 0.05, 0.25, 8).translate(x, 1.36, 0), mat(M, '#f6f0dc'), g);
      flames.push(mesh(new THREE.ConeGeometry(0.03, 0.09, 6).translate(x, 1.54, 0), mat(M, '#ffcf6a', { rough: 0.2 }), g));
    }
    return (t) => flames.forEach((f, i) => { f.scale.y = 1 + 0.2 * Math.sin(t * 9 + i * 2); });
  } },
  { name: 'a banner of the cathedral', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    mesh(cylGeo(0.03, 0.035, 2.5, 6).translate(0, 1.25, 0), M.woodDark, g);
    mesh(boxGeo(0.8, 0.04, 0.04).translate(0, 2.35, 0.03), M.woodDark, g);
    const b = group(g); b.position.set(0, 2.33, 0.05);
    mesh(boxGeo(0.7, 1.0, 0.02).translate(0, -0.5, 0), cloth(M, '#efe6d0'), b);
    mesh(boxGeo(0.1, 0.6, 0.01).translate(0, -0.48, 0.015), mat(M, KINGDOM_GOLD), b);
    mesh(boxGeo(0.38, 0.1, 0.01).translate(0, -0.36, 0.015), mat(M, KINGDOM_GOLD), b);
    return (t) => { b.rotation.x = 0.05 * Math.sin(t * 1.3); };
  } },
  { name: 'a carved prayer bench', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    mesh(boxGeo(0.9, 0.08, 0.3).translate(0, 0.2, 0.15), mat(M, '#9b1f24'), g); // the kneeler's cushion
    mesh(boxGeo(0.9, 0.9, 0.1).translate(0, 0.45, -0.15), M.woodDark, g);
    mesh(boxGeo(1.0, 0.07, 0.3).translate(0, 0.92, -0.08), M.wood, g);
    for (let i = 0; i < 3; i++) mesh(boxGeo(0.18, 0.4, 0.02).translate(-0.28 + i * 0.28, 0.45, -0.09), M.wood, g);
  } },
  { name: 'a choir boy singing', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const P = child(M, g, ctx, '#9b1f24');
    mesh(cylGeo(0.2, 0.3, 0.6, 12, 1, true).translate(0, 0.38, 0), cloth(M, '#f6f2ea'), P.body); // the surplice
    const bk = group(P.r.hand); mesh(boxGeo(0.25, 0.03, 0.18).rotateX(-0.6).translate(-0.12, 0, 0.08), mat(M, '#5a1f2b'), bk);
    return (t) => { P.r.g.rotation.x = -1.0; P.r.g.rotation.z = 0.35; P.l.g.rotation.x = -0.95; P.l.g.rotation.z = -0.3; P.head.rotation.x = -0.1 + 0.08 * Math.sin(t * 2.4); };
  } },
  { name: 'a bell ringer', kind: 'S', at: cam(3.1, 2.0, 0.3), build(M, g, ctx) {
    posts(M, g, [[-0.5, -0.4], [0.5, -0.4]], 2.4);
    mesh(boxGeo(1.2, 0.1, 0.1).translate(0, 2.4, -0.4), M.woodDark, g);
    const bell = group(g); bell.position.set(0, 2.32, -0.4);
    mesh(new THREE.ConeGeometry(0.25, 0.4, 14, 1, true).translate(0, -0.22, 0), brass(M), bell);
    mesh(cylGeo(0.005, 0.005, 1.2, 3).translate(0, -1.0, 0.25), M.wood, bell);
    const P = ctx.rig(M, '#5a4a3a'); g.add(P.root); P.root.position.z = 0.3; P.root.rotation.y = Math.PI;
    return (t) => { const u = Math.sin(t * 1.8); bell.rotation.x = 0.35 * u; P.r.g.rotation.x = -2.4 + 0.5 * u; P.l.g.rotation.x = -2.3 + 0.5 * u; };
  } },
  { name: 'a canopy on poles', kind: 'S', at: cam(4.4, 0.3), build(M, g) {
    const gold = mat(M, KINGDOM_GOLD, { metal: 0.5, rough: 0.45 });
    posts(M, g, [[-1.2, -0.8], [1.2, -0.8], [-1.2, 0.8], [1.2, 0.8]], 2.6);
    mesh(boxGeo(2.6, 0.08, 1.8).translate(0, 2.62, 0), cloth(M, '#efe6d0'), g);
    for (const z of [-0.9, 0.9]) mesh(boxGeo(2.6, 0.22, 0.03).translate(0, 2.5, z), gold, g);
    for (const x of [-1.3, 1.3]) mesh(boxGeo(0.03, 0.22, 1.8).translate(x, 2.5, 0), gold, g);
  } },
  { name: 'a carved wooden pulpit', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    mesh(cylGeo(0.45, 0.4, 1.3, 8).translate(0, 0.65, 0), M.woodDark, g);
    mesh(cylGeo(0.5, 0.5, 0.08, 8).translate(0, 1.32, 0), M.wood, g);
    for (let i = 0; i < 4; i++) mesh(boxGeo(0.25, 0.7, 0.03).translate(0, 0.75, 0.42).rotateY(-0.8 + i * 0.53), M.wood, g);
    for (let i = 0; i < 3; i++) mesh(boxGeo(0.45, 0.12, 0.3).translate(0.65, 0.06 + i * 0.12, 0.3 - i * 0.12), M.woodDark, g);
    mesh(cylGeo(0.04, 0.04, 2.6, 6).translate(0, 1.3, -0.45), M.woodDark, g);
    mesh(new THREE.ConeGeometry(0.6, 0.4, 8).translate(0, 2.7, -0.1), M.woodDark, g); // the sounding board
  } },
];

// ---- the woodcutter: a double-bit axe and work gloves, then the woodyard ----
const WOODCUTTER = [
  { name: 'a double-bit axe on the back', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0, 0.42, -0.26); g.rotation.z = -0.6;
    mesh(cylGeo(0.022, 0.022, 0.95, 6), M.wood, g);
    for (const s of [-1, 1]) mesh(boxGeo(0.16, 0.14, 0.025).translate(s * 0.09, 0.42, 0), steel(M), g);
  } },
  { name: 'thick work gloves', kind: 'W', wear(P, M) {
    for (const arm of [P.r, P.l]) { const g = tagged(group(arm.elbow), 2); mesh(cylGeo(0.105, 0.075, 0.12, 8).translate(0, -0.27, 0), mat(M, '#8a6a3a'), g); mesh(new THREE.SphereGeometry(0.068, 8, 6).translate(0, -0.34, 0), mat(M, '#8a6a3a'), g); }
  } },
  { name: 'a stack of split logs', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) mesh(cylGeo(0.1, 0.1, 0.5, 6).rotateX(Math.PI / 2).translate(-0.5 + i * 0.2 + r * 0.1, 0.1 + r * 0.17, 0), r % 2 ? M.wood : M.woodDark, g);
  } },
  { name: 'a sawbuck with a log', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    for (const z of [-0.35, 0.35]) for (const s of [-1, 1]) mesh(boxGeo(0.06, 0.9, 0.06).rotateZ(s * 0.5).translate(0, 0.4, z), M.woodDark, g);
    mesh(cylGeo(0.13, 0.13, 1.2, 8).rotateX(Math.PI / 2).translate(0, 0.72, 0), M.wood, g);
    mesh(cylGeo(0.13, 0.13, 0.01, 8).rotateX(Math.PI / 2).translate(0, 0.72, 0.6), mat(M, '#d9b87a'), g);
  } },
  { name: 'a two-man saw on a rack', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    posts(M, g, [[-0.8, 0], [0.8, 0]], 1.5);
    mesh(boxGeo(1.7, 0.07, 0.07).translate(0, 1.45, 0), M.woodDark, g);
    mesh(boxGeo(1.4, 0.18, 0.01).translate(0, 1.25, 0.05), steel(M), g);
    for (let i = 0; i < 14; i++) mesh(new THREE.ConeGeometry(0.03, 0.05, 3).rotateX(Math.PI).translate(-0.65 + i * 0.1, 1.14, 0.05), steel(M), g);
    for (const s of [-1, 1]) mesh(cylGeo(0.025, 0.025, 0.3, 5).translate(s * 0.75, 1.25, 0.05), M.wood, g);
  } },
  { name: 'a log cart', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g) {
    mesh(boxGeo(1.4, 0.1, 0.8).translate(0, 0.5, 0), M.wood, g);
    for (const s of [-1, 1]) mesh(cylGeo(0.4, 0.4, 0.08, 12).rotateX(Math.PI / 2).translate(0, 0.4, s * 0.45), M.woodDark, g);
    for (let i = 0; i < 5; i++) mesh(cylGeo(0.11, 0.11, 1.5, 6).rotateZ(Math.PI / 2).translate(0, 0.66 + (i > 2 ? 0.2 : 0), -0.24 + (i % 3) * 0.24 + (i > 2 ? 0.12 : 0)), M.woodDark, g);
    mesh(boxGeo(1.2, 0.05, 0.05).translate(1.3, 0.5, 0), M.woodDark, g);
  } },
  { name: 'a draught horse dragging a log', kind: 'S', at: cam(5.0, 1.6, 1.5), build(M, g) {
    const h = horse(M, '#5a3a22'); h.g.scale.set(1.15, 1.05, 1.1); g.add(h.g);
    const log = mesh(cylGeo(0.18, 0.18, 1.8, 8).rotateX(Math.PI / 2).translate(0, 0.18, -2.0), M.woodDark, g);
    mesh(cylGeo(0.008, 0.008, 1.2, 3).rotateX(Math.PI / 2).translate(0, 0.5, -1.0), M.iron, g);
    return (t) => { const z = 0.6 * Math.sin(t * 0.35); h.g.position.z = z; log.position.z = z; h.head.rotation.x = 0.15 * Math.sin(t * 2.2); };
  } },
  { name: 'a helper splitting kindling', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    mesh(cylGeo(0.25, 0.28, 0.4, 10).translate(0, 0.2, 0.55), M.wood, g);
    const P = ctx.rig(M, '#6a7a4a'); g.add(P.root);
    const ax = group(P.r.hand); mesh(cylGeo(0.015, 0.015, 0.45, 5).translate(0, -0.1, 0), M.wood, ax); mesh(boxGeo(0.1, 0.08, 0.02).translate(0.04, -0.3, 0), steel(M), ax);
    return (t) => { const u = (t * 1.1) % 1, s = u < 0.6 ? u / 0.6 : 1 - (u - 0.6) / 0.4; P.r.g.rotation.x = -0.4 - 1.6 * s; P.l.g.rotation.x = -0.5; P.body.rotation.x = 0.25 - 0.15 * s; };
  } },
  { name: 'a woodshed roof', kind: 'S', at: cam(4.5, 0.2), build(M, g) {
    leanTo(M, g, 3.0, 1.4, 2.0, M.wood);
    for (let r = 0; r < 6; r++) for (let i = 0; i < 12; i++) mesh(cylGeo(0.09, 0.09, 0.5, 6).rotateX(Math.PI / 2).translate(-1.3 + i * 0.22 + (r % 2) * 0.1, 0.1 + r * 0.17, -0.35), r % 2 ? M.wood : M.woodDark, g);
  } },
  { name: 'a carved wooden bear', kind: 'S', at: cam(2.6, 0.75), build(M, g) {
    const w = mat(M, '#9a6a3c');
    mesh(cylGeo(0.35, 0.38, 0.2, 10).translate(0, 0.1, 0), M.woodDark, g);
    mesh(new THREE.SphereGeometry(0.32, 10, 8).scale(1, 1.5, 0.9).translate(0, 0.75, 0), w, g);
    mesh(new THREE.SphereGeometry(0.2, 10, 8).translate(0, 1.33, 0.05), w, g);
    mesh(new THREE.SphereGeometry(0.09, 8, 6).scale(1, 0.8, 1.2).translate(0, 1.28, 0.24), w, g);
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.07, 8, 6).translate(s * 0.15, 1.5, 0), w, g); mesh(cylGeo(0.08, 0.09, 0.45, 6).rotateX(-1.0).translate(s * 0.25, 0.95, 0.25), w, g); }
  } },
];

// ---- the librarian: spectacles on a chain and keys, then the reading yard ----
const LIBRARIAN = [
  { name: 'spectacles on a chain', kind: 'W', wear(P, M) {
    const g = tagged(group(P.head), 1);
    for (const x of [-0.07, 0.07]) mesh(new THREE.TorusGeometry(0.045, 0.008, 5, 12).translate(x, 1.07, 0.17), brass(M), g);
    mesh(boxGeo(0.05, 0.008, 0.008).translate(0, 1.075, 0.17), brass(M), g);
    for (const s of [-1, 1]) mesh(cylGeo(0.004, 0.004, 0.3, 3).rotateX(0.3).translate(s * 0.13, 0.93, 0.1), brass(M), g);
  } },
  { name: 'a ring of keys', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2); g.position.set(-0.28, 0.4, 0.12);
    mesh(new THREE.TorusGeometry(0.05, 0.008, 5, 12), M.iron, g);
    for (let i = 0; i < 4; i++) mesh(boxGeo(0.015, 0.12, 0.01).rotateZ(-0.4 + i * 0.27).translate(-0.03 + i * 0.02, -0.08, 0), M.iron, g);
  } },
  { name: 'a book trolley', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    for (const y of [0.3, 0.75]) mesh(boxGeo(0.9, 0.04, 0.4).translate(0, y, 0), M.wood, g);
    for (const x of [-0.42, 0.42]) for (const z of [-0.17, 0.17]) mesh(cylGeo(0.02, 0.02, 0.8, 4).translate(x, 0.45, z), M.woodDark, g);
    for (const x of [-0.4, 0.4]) for (const z of [-0.17, 0.17]) mesh(cylGeo(0.06, 0.06, 0.03, 8).rotateX(Math.PI / 2).translate(x, 0.06, z), M.iron, g);
    const C = ['#7a2a24', '#2d4f8e', '#3d7a4a', '#8a6a2a', '#5a1f2b'];
    for (const y of [0.32, 0.77]) for (let i = 0; i < 8; i++) mesh(boxGeo(0.07, 0.26 + (i % 3) * 0.03, 0.22).translate(-0.35 + i * 0.1, y + 0.15, 0), mat(M, C[(i + (y > 0.5 ? 2 : 0)) % 5]), g);
  } },
  { name: 'a ladder on wheels', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    mesh(boxGeo(1.3, 2.2, 0.4).translate(0, 1.1, -0.2), M.woodDark, g);
    const C = ['#7a2a24', '#2d4f8e', '#3d7a4a', '#8a6a2a', '#5a1f2b', '#2f4a5a'];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) mesh(boxGeo(0.1, 0.32, 0.22).translate(-0.5 + i * 0.12, 0.38 + r * 0.5, 0.0), mat(M, C[(i + r) % 6]), g);
    const lad = group(g); lad.position.set(0.2, 0, 0.45); lad.rotation.x = -0.25;
    for (const s of [-1, 1]) mesh(boxGeo(0.05, 2.1, 0.05).translate(s * 0.22, 1.05, 0), M.wood, lad);
    for (let i = 0; i < 6; i++) mesh(cylGeo(0.018, 0.018, 0.44, 4).rotateZ(Math.PI / 2).translate(0, 0.25 + i * 0.33, 0), M.wood, lad);
    for (const s of [-1, 1]) mesh(cylGeo(0.05, 0.05, 0.03, 8).rotateZ(Math.PI / 2).translate(0.2 + s * 0.22, 0.05, 0.45), M.iron, g);
    return (t) => { lad.position.x = 0.2 + 0.25 * Math.sin(t * 0.4); };
  } },
  { name: 'a reading desk', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    table(M, g, 1.0, 0.55, 0.75);
    mesh(boxGeo(0.4, 0.03, 0.3).rotateX(-0.25).translate(-0.15, 0.82, 0), mat(M, '#f3ead2'), g);
    mesh(cylGeo(0.05, 0.06, 0.08, 8).translate(0.32, 0.82, 0.1), brass(M), g);
    mesh(cylGeo(0.02, 0.025, 0.12, 6).translate(0.32, 0.92, 0.1), mat(M, '#f6f0dc'), g);
  } },
  { name: 'a chained book on a lectern', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(cylGeo(0.05, 0.1, 1.05, 8).translate(0, 0.52, 0), M.woodDark, g);
    mesh(boxGeo(0.5, 0.04, 0.4).rotateX(0.4).translate(0, 1.1, 0), M.wood, g);
    mesh(boxGeo(0.44, 0.05, 0.3).rotateX(0.4).translate(0, 1.14, 0.01), mat(M, '#7a2a24'), g);
    for (let i = 0; i < 7; i++) mesh(new THREE.TorusGeometry(0.02, 0.005, 4, 8).rotateY(i * 1.5).translate(0.2, 1.05 - i * 0.07, 0.15 - i * 0.02), M.iron, g);
  } },
  { name: 'an apprentice dusting', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    shelf(M, g, 0.9, [0.6, 1.0, 1.4], 1.55); // a low case of books to dust
    for (const y of [0.62, 1.02, 1.42]) for (let i = 0; i < 6; i++) mesh(boxGeo(0.08, 0.28, 0.2).translate(-0.3 + i * 0.12, y + 0.14, 0), mat(M, ['#7a2a24', '#2d4f8e', '#3d7a4a'][i % 3]), g);
    const P = child(M, g, ctx, '#7a5a8a', 0.82); P.root.position.z = 0.55; P.root.rotation.y = Math.PI;
    const d = group(P.r.hand); mesh(cylGeo(0.015, 0.015, 0.25, 4), M.wood, d); mesh(new THREE.SphereGeometry(0.07, 6, 5).scale(1, 1.4, 1).translate(0, -0.18, 0), mat(M, '#efe6d0'), d);
    return (t) => { P.r.g.rotation.x = -1.6 + 0.2 * Math.sin(t * 3); P.r.g.rotation.z = 0.4 * Math.sin(t * 3); };
  } },
  { name: 'a cat asleep on the books', kind: 'S', at: cam(0.9, 1.6, -0.3), build(M, g) {
    for (let i = 0; i < 4; i++) book(M, g, (i % 2) * 0.03, i * 0.07, 0, ['#7a2a24', '#2d4f8e', '#3d7a4a', '#8a6a2a'][i], 0.42 - i * 0.03, 0.07);
    const c = cat(M, '#8a8a8a', { lie: true }); c.g.position.y = 0.28; g.add(c.g);
    return (t) => { c.g.scale.y = 1 + 0.05 * Math.sin(t * 1.4); c.update(t * 0.3); };
  } },
  { name: 'a stained-glass window on a frame', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g) {
    posts(M, g, [[-0.5, 0], [0.5, 0]], 2.2);
    mesh(boxGeo(0.9, 0.06, 0.08).translate(0, 0.9, 0), M.woodDark, g);
    const C = ['#2d4f8e', '#c0281e', '#d9b13b', '#3d7a4a'];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) mesh(boxGeo(0.27, 0.27, 0.02).translate(-0.29 + i * 0.29, 1.08 + r * 0.29, 0), mat(M, C[(r + i) % 4], { rough: 0.2 }), g);
    mesh(new THREE.CircleGeometry(0.45, 16, 0, Math.PI).translate(0, 2.2, 0), mat(M, '#d9b13b', { rough: 0.2 }), g);
  } },
  { name: 'a great illuminated book on show', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    plinth(M, g, 0.95, 0.6, M.woodDark);
    const gold = mat(M, KINGDOM_GOLD, { metal: 0.6, rough: 0.35 });
    for (const s of [-1, 1]) {
      mesh(boxGeo(0.42, 0.04, 0.55).rotateZ(s * -0.12).translate(s * 0.21, 1.03, 0), mat(M, '#f3ead2'), g);
      mesh(boxGeo(0.3, 0.005, 0.2).rotateZ(s * -0.12).translate(s * 0.21, 1.06, 0.1), mat(M, s > 0 ? '#2d4f8e' : '#9b1f24'), g);
      mesh(boxGeo(0.06, 0.006, 0.06).rotateZ(s * -0.12).translate(s * 0.32, 1.06, -0.15), gold, g);
    }
    mesh(boxGeo(0.9, 0.03, 0.6).translate(0, 0.98, 0), mat(M, '#5a1f2b'), g);
  } },
];

// ---- the fletcher: feather pouch and apron, then the arrow yard ----
const arrowAt = (M, g, x, y, z, rx = 0, rz = 0, feather = '#c0281e', len = 0.8) => {
  const a = group(g); a.position.set(x, y, z); a.rotation.set(rx, 0, rz);
  mesh(cylGeo(0.008, 0.008, len, 4), M.wood, a);
  mesh(new THREE.ConeGeometry(0.018, 0.06, 4).translate(0, len / 2 + 0.03, 0), M.iron, a);
  for (let i = 0; i < 3; i++) mesh(boxGeo(0.002, 0.1, 0.03).rotateY(i * 2.1).translate(0, -len / 2 + 0.08, 0), mat(M, feather), a);
  return a;
};
const FLETCHER = [
  { name: 'a feather pouch', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(-0.28, 0.33, 0.12);
    mesh(new THREE.SphereGeometry(0.09, 8, 6).scale(1, 1.2, 0.7), mat(M, '#7a4f2a'), g);
    for (let i = 0; i < 4; i++) mesh(boxGeo(0.015, 0.15, 0.05).rotateZ(-0.3 + i * 0.2).translate(-0.04 + i * 0.03, 0.14, 0), mat(M, ['#c0281e', '#f3efe4', '#2f4a5a', '#d9b13b'][i]), g);
  } },
  { name: 'a leather apron', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2);
    mesh(boxGeo(0.4, 0.55, 0.02).translate(0, 0.2, 0.27), mat(M, '#8a5a2e'), g);
    mesh(boxGeo(0.5, 0.04, 0.03).translate(0, 0.47, 0.25), mat(M, '#5a3a22'), g);
  } },
  { name: 'a bundle of shafts', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    barrel(M, g, 0, 0);
    for (let i = 0; i < 16; i++) mesh(cylGeo(0.008, 0.008, 0.8, 4).rotateZ(0.08 * Math.cos(i * 2.4)).rotateX(0.08 * Math.sin(i * 2.4)).translate(0.13 * Math.cos(i * 2.4) * (i % 3) / 2, 1.0, 0.13 * Math.sin(i * 2.4) * (i % 3) / 2), M.wood, g);
  } },
  { name: 'a rack of finished arrows', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    posts(M, g, [[-0.6, 0], [0.6, 0]], 1.4);
    for (const y of [0.5, 1.2]) mesh(boxGeo(1.3, 0.06, 0.08).translate(0, y, 0), M.woodDark, g);
    for (let i = 0; i < 10; i++) arrowAt(M, g, -0.5 + i * 0.11, 0.88, 0.06, 0, 0, i % 2 ? '#c0281e' : '#f3efe4', 0.75);
  } },
  { name: 'a straw target butt', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g) {
    for (const s of [-1, 1]) mesh(boxGeo(0.06, 1.3, 0.06).rotateX(0.25).translate(s * 0.4, 0.62, -0.25), M.woodDark, g);
    const t = group(g); t.position.set(0, 0.95, 0); t.rotation.x = -0.2;
    mesh(cylGeo(0.5, 0.5, 0.25, 16).rotateX(Math.PI / 2), M.hay, t);
    [['#efe6d0', 0.45], ['#2a2a30', 0.34], ['#2d4f8e', 0.24], ['#c0281e', 0.14], ['#d9b13b', 0.06]].forEach(([c, r], i) => mesh(new THREE.CircleGeometry(r, 20).translate(0, 0, 0.127 + i * 0.002), mat(M, c), t));
    arrowAt(M, t, 0.08, 0.05, 0.4, Math.PI / 2, 0, '#c0281e', 0.6);
  } },
  { name: 'a rack of bows', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    posts(M, g, [[-0.5, 0], [0.5, 0]], 1.7);
    mesh(boxGeo(1.1, 0.06, 0.06).translate(0, 1.65, 0), M.woodDark, g);
    for (let i = 0; i < 3; i++) { mesh(new THREE.TorusGeometry(0.7, 0.02, 5, 18, 1.4).rotateZ(Math.PI / 2 - 0.7).translate(-0.4 + i * 0.35, 0.95, 0.06), mat(M, '#8a5a2a'), g); mesh(cylGeo(0.004, 0.004, 1.3, 3).translate(-0.4 + i * 0.35 + 0.15, 0.95, 0.06), mat(M, '#efe6d0'), g); }
  } },
  { name: 'an apprentice gluing feathers', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    stool(M, g, 0, 0);
    table(M, g, 0.7, 0.45, 0.7); g.children.slice(-5).forEach((o) => o.position.set(0, 0, 0.55));
    const P = ctx.rig(M, '#4d6a3a', { seated: true }); g.add(P.root); P.root.position.z = -0.1;
    mesh(cylGeo(0.05, 0.06, 0.08, 8).translate(0.18, 0.77, 0.55), mat(M, '#5a3a22'), g); // the glue pot
    return (t) => { const u = Math.sin(t * 2.6); P.r.g.rotation.x = -1.1 + 0.15 * u; P.l.g.rotation.x = -1.05 - 0.1 * u; P.body.rotation.x = 0.25; P.head.rotation.x = 0.3; };
  } },
  { name: 'geese in a pen', kind: 'S', at: cam(2.7, 1.3, 0.2), build(M, g) {
    const R = 0.7;
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; mesh(cylGeo(0.025, 0.03, 0.5, 4).translate(R * Math.cos(a), 0.25, R * Math.sin(a)), M.woodDark, g); }
    mesh(new THREE.TorusGeometry(R, 0.02, 4, 24).rotateX(Math.PI / 2).translate(0, 0.42, 0), M.wood, g);
    const gs = [[-0.25, -0.1, 0.5], [0.25, 0.15, 2.4], [0, 0.3, 4.0]].map(([x, z, r]) => { const o = goose(M); o.g.position.set(x, 0, z); o.g.rotation.y = r; g.add(o.g); return o; });
    return (t) => gs.forEach((o, i) => { o.neck.rotation.x = Math.max(0, Math.sin(t * 0.9 + i * 2)) * 1.1; });
  } },
  { name: 'an awning', kind: 'S', at: cam(4.4, 0.3), build(M, g) { awning(M, g, 3.0, 1.4, 2.2, '#3d7a4a', '#efe6d0'); } },
  { name: 'a golden arrow on a stand, the archery prize', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    plinth(M, g, 0.9, 0.45, M.woodDark);
    mesh(boxGeo(0.5, 0.06, 0.4).translate(0, 0.95, 0), mat(M, '#9b1f24'), g);
    for (const s of [-1, 1]) mesh(cylGeo(0.015, 0.015, 0.3, 5).translate(s * 0.35, 1.1, 0), brass(M), g);
    const a = arrowAt(M, g, 0, 1.25, 0, 0, Math.PI / 2, KINGDOM_GOLD, 0.95);
    a.traverse((o) => { if (o.isMesh && o.material === M.wood) o.material = mat(M, KINGDOM_GOLD, { metal: 0.8, rough: 0.3 }); });
    return (t) => { a.position.y = 1.25 + 0.03 * Math.sin(t * 1.5); };
  } },
];

// ---- the teacher: a pointer and a satchel of slates (his gown he has), then the schoolyard ----
const TEACHER = [
  { name: 'a pointer stick', kind: 'W', wear(P, M) {
    const g = tagged(group(P.r.hand), 1); g.rotation.x = -1.3;
    mesh(cylGeo(0.008, 0.014, 0.75, 5).translate(0, 0.3, 0), M.woodDark, g);
  } },
  { name: 'a satchel of slates', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2); g.position.set(0.28, 0.25, -0.05);
    mesh(boxGeo(0.08, 0.28, 0.32), mat(M, '#7a4f2a'), g);
    mesh(boxGeo(0.06, 0.1, 0.26).translate(0, 0.17, 0), mat(M, '#2a3a32'), g);
    mesh(cylGeo(0.01, 0.01, 0.8, 4).rotateX(0.55).translate(-0.18, 0.4, 0.05), mat(M, '#5a3a22'), g);
  } },
  { name: 'a slate on an easel', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    for (const s of [-1, 1]) mesh(boxGeo(0.05, 1.6, 0.05).rotateZ(s * 0.12).translate(s * 0.35, 0.8, 0), M.woodDark, g);
    mesh(boxGeo(0.05, 1.4, 0.05).rotateX(-0.3).translate(0, 0.7, -0.22), M.woodDark, g);
    mesh(boxGeo(0.8, 0.6, 0.03).translate(0, 1.15, 0.04), mat(M, '#2a3a32'), g);
    for (let r = 0; r < 3; r++) mesh(boxGeo(0.45 - r * 0.08, 0.025, 0.01).translate(-0.1, 1.3 - r * 0.14, 0.06), mat(M, '#eeeae0'), g);
  } },
  { name: 'benches for the pupils', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    for (const z of [0, 0.7]) { const b = group(g); b.position.z = z; bench(M, b, 1.4, 0.4); }
  } },
  { name: 'a counting frame', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    for (const s of [-1, 1]) mesh(boxGeo(0.06, 1.2, 0.06).translate(s * 0.4, 0.6, 0), M.woodDark, g);
    for (const y of [0.55, 1.15]) mesh(boxGeo(0.86, 0.05, 0.06).translate(0, y, 0), M.woodDark, g);
    const C = ['#c0281e', '#d9b13b', '#2d4f8e', '#3d7a4a', '#efe6d0'];
    const beads = [];
    for (let r = 0; r < 5; r++) {
      mesh(cylGeo(0.006, 0.006, 0.8, 3).rotateZ(Math.PI / 2).translate(0, 0.65 + r * 0.1, 0), M.iron, g);
      for (let i = 0; i < 6; i++) beads.push([mesh(new THREE.SphereGeometry(0.035, 8, 6).translate(-0.3 + i * 0.07, 0.65 + r * 0.1, 0), mat(M, C[r]), g), r, i]);
    }
    return (t) => beads.forEach(([b, r, i]) => { b.position.x = i < 2 ? 0 : 0.18 * Math.max(0, Math.sin(t * 0.7 + r)); });
  } },
  { name: 'a school bell on a post', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g) {
    mesh(cylGeo(0.06, 0.07, 2.2, 6).translate(0, 1.1, 0), M.woodDark, g);
    mesh(boxGeo(0.5, 0.06, 0.06).translate(0.2, 2.15, 0), M.woodDark, g);
    const bell = group(g); bell.position.set(0.38, 2.1, 0);
    mesh(new THREE.ConeGeometry(0.13, 0.22, 12, 1, true).translate(0, -0.12, 0), brass(M), bell);
    mesh(cylGeo(0.004, 0.004, 1.3, 3).translate(0, -0.85, 0), M.wood, bell);
    return (t) => { bell.rotation.z = 0.25 * Math.sin(t * 2.2) * Math.max(0, Math.sin(t * 0.5)); };
  } },
  { name: 'pupils raising their hands', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const kids = ['#c0281e', '#2d4f8e', '#d9b13b'].map((c, i) => { const P = child(M, g, ctx, c, 0.62); P.root.position.set(-0.45 + i * 0.45, 0, (i % 2) * 0.25); return P; });
    return (t) => kids.forEach((P, i) => { const up = Math.max(0, Math.sin(t * 0.9 + i * 2.1)); P.r.g.rotation.x = -0.2 - 2.7 * up; P.r.g.rotation.z = 0.15 * up * Math.sin(t * 8); });
  } },
  { name: 'the school cat', kind: 'S', at: cam(1.0, 1.6, -0.3), build(M, g) { const c = cat(M, '#2a2a2a'); g.add(c.g); return (t) => { c.update(t); c.head.rotation.y = 0.5 * Math.sin(t * 0.6); }; } },
  { name: 'a sundial', kind: 'S', at: cam(2.5, 0.75), build(M, g) {
    plinth(M, g, 0.85, 0.4);
    mesh(cylGeo(0.26, 0.26, 0.03, 18).translate(0, 0.9, 0), brass(M), g);
    mesh(boxGeo(0.01, 0.16, 0.2).translate(0, 0.98, 0), brass(M), g);
    for (let i = 0; i < 12; i++) mesh(boxGeo(0.015, 0.005, 0.05).translate(0.2 * Math.cos(i * 0.52), 0.92, 0.2 * Math.sin(i * 0.52)), mat(M, '#2a2a30'), g);
  } },
  { name: 'a big painted map of the kingdom', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    posts(M, g, [[-0.85, 0], [0.85, 0]], 2.4);
    mesh(boxGeo(1.6, 1.2, 0.04).translate(0, 1.55, 0), mat(M, '#e8dcb0'), g);
    for (const [x, y, w, h, c] of [[-0.35, 1.6, 0.6, 0.55, '#7aa06a'], [0.35, 1.45, 0.5, 0.5, '#7aa06a'], [0.1, 1.95, 1.2, 0.08, '#4a7aa8'], [0.05, 1.6, 0.06, 0.8, '#4a7aa8']]) mesh(boxGeo(w, h, 0.01).translate(x, y, 0.03), mat(M, c), g);
    mesh(boxGeo(0.12, 0.12, 0.02).translate(0, 1.5, 0.04), mat(M, '#9b1f24'), g); // the castle
    for (const [x, y] of [[-0.5, 1.35], [0.45, 1.3], [-0.2, 1.8]]) mesh(new THREE.ConeGeometry(0.06, 0.1, 3).translate(x, y, 0.04), mat(M, '#5a4a3a'), g);
  } },
];

// ---- the astronomer: a star chart and a spyglass, then the instruments ----
const ASTRONOMER = [
  { name: 'a rolled star chart', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(-0.3, 0.3, 0.05); g.rotation.x = 0.35;
    mesh(cylGeo(0.04, 0.04, 0.4, 8), mat(M, '#1f2a4a'), g);
    for (const y of [-0.12, 0.12]) mesh(cylGeo(0.042, 0.042, 0.02, 8).translate(0, y, 0), mat(M, KINGDOM_GOLD), g);
  } },
  { name: 'a brass spyglass at the belt', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2); g.position.set(0.29, 0.34, 0.08); g.rotation.z = 0.15;
    mesh(cylGeo(0.03, 0.04, 0.32, 10), brass(M), g);
    mesh(cylGeo(0.042, 0.042, 0.04, 10).translate(0, -0.15, 0), mat(M, '#3a2418'), g);
  } },
  { name: 'a brass telescope on a tripod', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    for (let i = 0; i < 3; i++) { const a = i * 2.1; mesh(cylGeo(0.02, 0.025, 1.4, 5).rotateZ(0.3).rotateY(a).translate(0.2 * Math.cos(a), 0.65, -0.2 * Math.sin(a)), M.woodDark, g); }
    const tube = group(g); tube.position.set(0, 1.32, 0); tube.rotation.z = 0.7;
    mesh(cylGeo(0.06, 0.08, 0.9, 12).rotateZ(Math.PI / 2), brass(M), tube);
    mesh(cylGeo(0.085, 0.085, 0.05, 12).rotateZ(Math.PI / 2).translate(-0.45, 0, 0), M.woodDark, tube);
    return (t) => { tube.rotation.y = 0.3 * Math.sin(t * 0.25); };
  } },
  { name: 'a globe of the stars', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(cylGeo(0.05, 0.12, 0.8, 8).translate(0, 0.4, 0), M.woodDark, g);
    const s = group(g); s.position.set(0, 1.02, 0); s.rotation.z = 0.4;
    mesh(new THREE.SphereGeometry(0.22, 14, 10), mat(M, '#1f2a4a'), s);
    for (let i = 0; i < 14; i++) { const a = i * 2.4, b = (i * 1.7) % Math.PI; mesh(new THREE.SphereGeometry(0.012, 4, 3).translate(0.222 * Math.sin(b) * Math.cos(a), 0.222 * Math.cos(b), 0.222 * Math.sin(b) * Math.sin(a)), mat(M, KINGDOM_GOLD), s); }
    mesh(new THREE.TorusGeometry(0.25, 0.012, 5, 20, Math.PI), brass(M), s);
    return (t) => { s.rotation.y = t * 0.4; };
  } },
  { name: 'a sundial', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g) {
    plinth(M, g, 0.85, 0.4);
    mesh(cylGeo(0.26, 0.26, 0.03, 18).translate(0, 0.9, 0), brass(M), g);
    mesh(boxGeo(0.01, 0.16, 0.2).translate(0, 0.98, 0), brass(M), g);
  } },
  { name: 'a desk of charts', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    table(M, g, 1.1, 0.6, 0.78);
    mesh(boxGeo(0.6, 0.01, 0.45).translate(-0.15, 0.82, 0), mat(M, '#1f2a4a'), g);
    for (let i = 0; i < 9; i++) mesh(new THREE.SphereGeometry(0.01, 4, 3).translate(-0.4 + (i * 0.37) % 0.55, 0.83, -0.18 + (i * 0.23) % 0.38), mat(M, '#f6f0dc'), g);
    for (let i = 0; i < 3; i++) mesh(cylGeo(0.03, 0.03, 0.4, 6).rotateZ(Math.PI / 2).translate(0.35, 0.84 + i * 0.05, -0.1 + i * 0.08), mat(M, '#efe2c0'), g);
  } },
  { name: 'an assistant taking notes', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    stool(M, g, 0, 0);
    const P = ctx.rig(M, '#2f4a5a', { seated: true }); g.add(P.root); P.root.position.z = -0.1;
    mesh(boxGeo(0.35, 0.02, 0.28).translate(0, 0.66, 0.3), mat(M, '#f3ead2'), g);
    return (t) => { P.r.g.rotation.x = -0.85 + 0.06 * Math.sin(t * 7); P.l.g.rotation.x = -0.8; P.body.rotation.x = 0.2; P.head.rotation.x = Math.sin(t * 0.4) > 0.6 ? -0.5 : 0.3; };
  } },
  { name: 'a turning orrery', kind: 'S', at: cam(2.5, 0.75), build(M, g) {
    table(M, g, 0.6, 0.6, 0.75);
    mesh(cylGeo(0.02, 0.02, 0.3, 6).translate(0, 0.93, 0), brass(M), g);
    mesh(new THREE.SphereGeometry(0.08, 10, 8).translate(0, 1.1, 0), mat(M, '#e8a020', { rough: 0.3 }), g);
    const arms = [0.18, 0.28, 0.4].map((r, i) => { const a = group(g); a.position.y = 1.08 - i * 0.03; mesh(boxGeo(r, 0.01, 0.01).translate(r / 2, 0, 0), brass(M), a); mesh(new THREE.SphereGeometry(0.03 + i * 0.01, 8, 6).translate(r, 0.02, 0), mat(M, ['#9a9a9a', '#4a7aa8', '#c0603a'][i]), a); return [a, 1.2 / (i + 1)]; });
    return (t) => arms.forEach(([a, w]) => { a.rotation.y = t * w; });
  } },
  { name: 'a little dome front', kind: 'S', at: cam(4.6, 0.2), build(M, g) {
    mesh(cylGeo(1.3, 1.3, 2.2, 20, 1, false, Math.PI / 2, Math.PI).translate(0, 1.1, 0), mat(M, '#e8dcc0'), g);
    mesh(new THREE.SphereGeometry(1.35, 20, 10, Math.PI / 2, Math.PI, 0, Math.PI / 2).translate(0, 2.2, 0), mat(M, '#6a7a8a', { metal: 0.4, rough: 0.5 }), g);
    mesh(boxGeo(0.35, 1.4, 0.1).translate(0, 2.6, 1.15).rotateX(-0.45), mat(M, '#1f2a4a'), g); // the slit
    mesh(boxGeo(0.7, 1.5, 0.05).translate(0, 0.75, 1.3), M.woodDark, g);
  } },
  { name: 'a great telescope on a timber frame', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    for (const s of [-1, 1]) mesh(boxGeo(0.1, 2.0, 0.1).translate(s * 0.4, 1.0, 0), M.woodDark, g);
    mesh(boxGeo(1.0, 0.1, 0.1).translate(0, 1.6, 0), M.woodDark, g);
    const tube = group(g); tube.position.set(0, 1.6, 0); tube.rotation.x = -0.6;
    mesh(cylGeo(0.12, 0.17, 2.6, 14).rotateX(Math.PI / 2).translate(0, 0, -0.4), brass(M), tube);
    for (const z of [-1.5, -0.4, 0.7]) mesh(cylGeo(0.18, 0.18, 0.05, 14).rotateX(Math.PI / 2).translate(0, 0, z), M.woodDark, tube);
    return (t) => { tube.rotation.y = 0.15 * Math.sin(t * 0.2); };
  } },
];

// ---- the philosopher: a scroll and a grey shawl (his robe he has), then a garden of thought ----
const PHILOSOPHER = [
  { name: 'a scroll', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0.3, 0.28, 0.08); g.rotation.x = 0.4;
    mesh(cylGeo(0.035, 0.035, 0.34, 8), mat(M, '#efe2c0'), g);
    for (const y of [-0.17, 0.17]) mesh(cylGeo(0.02, 0.02, 0.06, 6).translate(0, y, 0), M.woodDark, g);
  } },
  { name: 'a grey shawl', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2);
    mesh(cylGeo(0.24, 0.34, 0.4, 14, 1, true).translate(0, 0.63, 0), cloth(M, '#8a8a88'), g);
    mesh(boxGeo(0.12, 0.5, 0.02).rotateZ(0.15).translate(0.12, 0.35, 0.25), cloth(M, '#8a8a88'), g);
  } },
  { name: 'a stone bench', kind: 'S', at: cam(1.5, 1.1), build(M, g) { bench(M, g, 1.3, 0.45, M.stone); g.children.slice(-2).forEach((o) => { o.material = M.stone; }); } },
  { name: 'a column', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    mesh(boxGeo(0.6, 0.15, 0.6).translate(0, 0.08, 0), M.stone, g);
    mesh(cylGeo(0.2, 0.24, 2.3, 14).translate(0, 1.3, 0), M.stone, g);
    mesh(boxGeo(0.6, 0.15, 0.6).translate(0, 2.52, 0), M.stone, g);
    for (let i = 0; i < 8; i++) mesh(boxGeo(0.03, 2.2, 0.03).translate(0.22 * Math.cos(i * 0.785), 1.3, 0.22 * Math.sin(i * 0.785)), M.stoneDark, g);
  } },
  { name: 'a pile of scrolls', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(boxGeo(0.7, 0.4, 0.45).translate(0, 0.2, 0), M.wood, g);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) mesh(cylGeo(0.05, 0.05, 0.42, 8).rotateX(Math.PI / 2).translate(-0.18 + i * 0.11 + r * 0.055, 0.45 + r * 0.09, 0), mat(M, '#efe2c0'), g);
  } },
  { name: 'an hourglass on a plinth', kind: 'S', at: cam(2.5, 0.75), build(M, g) {
    plinth(M, g, 0.9, 0.4);
    for (const s of [-1, 1]) mesh(cylGeo(0.1, 0.1, 0.02, 10).translate(0, 0.95 + (s + 1) * 0.15, 0), M.woodDark, g);
    for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.08, 0.13, 10).rotateX(s > 0 ? Math.PI : 0).translate(0, 1.1 + s * 0.065, 0), mat(M, '#d9e6ea', { rough: 0.15 }), g);
    for (const s of [-1, 1]) mesh(cylGeo(0.012, 0.012, 0.3, 5).translate(s * 0.09, 1.1, 0), M.woodDark, g);
  } },
  { name: 'a student arguing', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const P = ctx.rig(M, '#6a5a8a'); g.add(P.root);
    return (t) => { const u = Math.sin(t * 2.2); P.r.g.rotation.x = -1.2 + 0.5 * u; P.r.g.rotation.z = 0.3; P.l.g.rotation.x = -0.6 - 0.4 * Math.max(0, -u); P.head.rotation.y = 0.2 * Math.sin(t * 1.1); };
  } },
  { name: 'a tame owl on a perch', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    mesh(cylGeo(0.04, 0.05, 1.5, 6).translate(0, 0.75, 0), M.woodDark, g);
    mesh(cylGeo(0.025, 0.025, 0.4, 5).rotateZ(Math.PI / 2).translate(0, 1.5, 0), M.woodDark, g);
    const owl = group(g); owl.position.set(0, 1.52, 0);
    const f = mat(M, '#8a6a4a');
    mesh(new THREE.SphereGeometry(0.12, 10, 8).scale(1, 1.4, 0.9).translate(0, 0.16, 0), f, owl);
    const head = group(owl); head.position.y = 0.35;
    mesh(new THREE.SphereGeometry(0.1, 10, 8), f, head);
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.035, 8, 6).translate(s * 0.045, 0.01, 0.08), mat(M, '#e8c53a', { rough: 0.3 }), head); mesh(new THREE.ConeGeometry(0.02, 0.06, 4).translate(s * 0.06, 0.1, 0), f, head); }
    mesh(new THREE.ConeGeometry(0.015, 0.04, 4).rotateX(Math.PI).translate(0, -0.03, 0.1), mat(M, '#3a2a1a'), head);
    return (t) => { head.rotation.y = Math.sin(t * 0.5) > 0.3 ? 1.2 : Math.sin(t * 0.5) < -0.3 ? -1.0 : 0; };
  } },
  { name: 'a pergola with vines', kind: 'S', at: cam(4.5, 0.3), build(M, g) {
    posts(M, g, [[-1.4, -0.7], [1.4, -0.7], [-1.4, 0.7], [1.4, 0.7]], 2.4);
    for (const z of [-0.7, 0.7]) mesh(boxGeo(3.0, 0.1, 0.1).translate(0, 2.4, z), M.wood, g);
    for (let i = 0; i < 7; i++) mesh(boxGeo(0.07, 0.07, 1.8).translate(-1.35 + i * 0.45, 2.48, 0), M.wood, g);
    const leaf = mat(M, '#4d7a3a');
    for (let i = 0; i < 16; i++) mesh(new THREE.SphereGeometry(0.22, 8, 6).scale(1.2, 0.5, 1).translate(-1.3 + (i * 0.37) % 2.6, 2.55, -0.6 + (i * 0.53) % 1.2), leaf, g);
    for (const x of [-1.4, 1.4]) for (const z of [-0.7, 0.7]) mesh(cylGeo(0.1, 0.12, 2.0, 6).translate(x, 1.2, z + 0.08), leaf, g);
    for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.06, 6, 5).translate(-1.0 + i * 0.5, 2.3, 0.5), mat(M, '#5a2a5a'), g);
  } },
  { name: 'a marble bust', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    const m = mat(M, '#eeeae4', { rough: 0.4 });
    plinth(M, g, 1.0, 0.45, m);
    mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.8, 0.8).translate(0, 1.07, 0), m, g);
    mesh(cylGeo(0.07, 0.08, 0.15, 8).translate(0, 1.2, 0), m, g);
    mesh(new THREE.SphereGeometry(0.15, 12, 10).scale(1, 1.15, 1).translate(0, 1.4, 0), m, g);
    mesh(new THREE.SphereGeometry(0.1, 10, 8).scale(1, 1.1, 0.7).translate(0, 1.3, 0.07), m, g); // the beard
    mesh(new THREE.ConeGeometry(0.03, 0.06, 6).rotateX(Math.PI / 2).translate(0, 1.4, 0.16), m, g);
  } },
];

// ---- the rat catcher (comic): a net and some bait, a terrier and a cat at heel, then a yard of traps ----
const RATCATCHER = [
  { name: 'a long-handled net', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0.05, 0.4, -0.26); g.rotation.z = 0.45;
    mesh(cylGeo(0.018, 0.018, 1.5, 5).translate(0, 0.2, 0), M.wood, g);
    mesh(new THREE.TorusGeometry(0.16, 0.012, 5, 14).rotateY(Math.PI / 2).translate(0, 1.05, 0), M.iron, g);
    mesh(new THREE.ConeGeometry(0.15, 0.3, 10, 1, true).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(-0.12, 1.05, 0), mat(M, '#c9b48a', { rough: 1 }), g);
  } },
  { name: 'a cheese on a string at the belt (bait)', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2); g.position.set(-0.27, 0.42, 0.12);
    mesh(cylGeo(0.004, 0.004, 0.18, 3).translate(0, -0.09, 0), mat(M, '#efe6d0'), g);
    mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10, 1, false, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(-0.03, -0.22, 0), mat(M, '#f0c63a'), g);
  } },
  { name: 'a stack of wicker traps', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) {
      const x = -0.35 + i * 0.36 + r * 0.18, y = r * 0.3;
      mesh(cylGeo(0.14, 0.14, 0.34, 10, 1, true).rotateX(Math.PI / 2).translate(x, y + 0.15, 0), M.hay, g);
      mesh(new THREE.ConeGeometry(0.14, 0.14, 10, 1, true).rotateX(-Math.PI / 2).translate(x, y + 0.15, 0.24), M.hay, g);
    }
  } },
  { name: 'a cage with a rat inside, unhurt', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(boxGeo(0.6, 0.5, 0.45).translate(0, 0.25, 0), M.wood, g);
    for (let i = 0; i < 7; i++) mesh(cylGeo(0.008, 0.008, 0.35, 3).translate(-0.27 + i * 0.09, 0.68, 0.2), M.iron, g);
    for (let i = 0; i < 7; i++) mesh(cylGeo(0.008, 0.008, 0.35, 3).translate(-0.27 + i * 0.09, 0.68, -0.2), M.iron, g);
    mesh(boxGeo(0.6, 0.03, 0.45).translate(0, 0.86, 0), M.woodDark, g);
    const rat = group(g); rat.position.set(0, 0.5, 0);
    mesh(new THREE.SphereGeometry(0.06, 8, 6).scale(1.6, 1, 1).translate(0, 0.05, 0), mat(M, '#7a7068'), rat);
    mesh(new THREE.ConeGeometry(0.035, 0.08, 6).rotateZ(Math.PI / 2).translate(-0.12, 0.06, 0), mat(M, '#7a7068'), rat);
    mesh(cylGeo(0.006, 0.004, 0.18, 3).rotateZ(1.3).translate(0.17, 0.03, 0), mat(M, '#d9a0a0'), rat);
    mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 8, 1, false, 0, Math.PI / 2).translate(0.15, 0.02, 0.12), mat(M, '#f0c63a'), g); // its cheese
    return (t) => { rat.position.x = 0.15 * Math.sin(t * 1.3); rat.rotation.y = Math.cos(t * 1.3) > 0 ? Math.PI : 0; };
  } },
  { name: 'a terrier at heel', kind: 'W', crowd: false, wear(P, M) {
    const d = dog(M, '#e8dcc0');
    d.g.scale.setScalar(0.75); d.g.position.set(0.6, 0, -0.3); d.g.userData.level = 5;
    mesh(boxGeo(0.12, 0.1, 0.1).translate(0, 0.02, 0.06), mat(M, '#6b4a2b'), d.head); // a brown patch
    P.root.add(d.g);
    return d.update;
  } },
  { name: 'a barrel of cheese', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    barrel(M, g, 0, 0);
    for (let i = 0; i < 3; i++) mesh(cylGeo(0.16, 0.16, 0.1, 12).translate(0, 0.75 + i * 0.1, 0), mat(M, '#f0c63a'), g);
    mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 12, 1, false, 0, Math.PI * 1.6).translate(0, 1.05, 0), mat(M, '#f0c63a'), g);
  } },
  { name: 'a sign "RATS CAUGHT"', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g) {
    posts(M, g, [[-0.7, 0], [0.7, 0]], 1.9);
    signBoard(M, g, 'RATS CAUGHT', 1.5, 0.4, 1.6, 0.06);
    for (let i = 0; i < 9; i++) mesh(boxGeo(0.02, 0.18, 0.01).translate(-0.6 + i * 0.12, 1.15, 0.06), mat(M, '#efe6d0'), g); // the tally
    mesh(boxGeo(1.25, 0.02, 0.01).rotateZ(-0.12).translate(-0.05, 1.15, 0.07), mat(M, '#efe6d0'), g);
  } },
  { name: 'a cat partner at heel', kind: 'W', crowd: false, wear(P, M) {
    const c = cat(M, '#d08a3c');
    c.g.position.set(-0.55, 0, -0.25); c.g.userData.level = 8;
    P.root.add(c.g);
    return (t) => { c.update(t); c.head.rotation.y = 0.4 * Math.sin(t * 0.8); };
  } },
  { name: 'a little handcart', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g) {
    mesh(boxGeo(1.0, 0.35, 0.6).translate(0, 0.55, 0), M.wood, g);
    for (const s of [-1, 1]) mesh(cylGeo(0.3, 0.3, 0.06, 12).rotateX(Math.PI / 2).translate(0, 0.3, s * 0.34), M.woodDark, g);
    for (const s of [-1, 1]) mesh(cylGeo(0.025, 0.025, 0.8, 5).rotateZ(Math.PI / 2 - 0.25).translate(0.85, 0.5, s * 0.22), M.wood, g);
    for (let i = 0; i < 3; i++) mesh(cylGeo(0.12, 0.12, 0.3, 10, 1, true).rotateX(Math.PI / 2).translate(-0.3 + i * 0.3, 0.85, 0), M.hay, g);
  } },
  { name: 'a rat weathervane on a post', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    mesh(cylGeo(0.06, 0.08, 2.8, 6).translate(0, 1.4, 0), M.woodDark, g);
    const v = group(g); v.position.set(0, 2.85, 0);
    mesh(cylGeo(0.015, 0.015, 0.25, 5).translate(0, -0.05, 0), M.iron, v);
    mesh(new THREE.SphereGeometry(0.12, 8, 6).scale(1.8, 0.9, 0.3).translate(0, 0.15, 0), M.iron, v);
    mesh(new THREE.ConeGeometry(0.07, 0.15, 6).rotateZ(Math.PI / 2).translate(-0.27, 0.16, 0), M.iron, v);
    mesh(cylGeo(0.012, 0.006, 0.35, 4).rotateZ(1.1).translate(0.33, 0.25, 0), M.iron, v);
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.035, 6, 5).scale(1, 1, 0.3).translate(-0.2, 0.25, s * 0.02), M.iron, v);
    return (t) => { v.rotation.y = 0.6 * Math.sin(t * 0.35); };
  } },
];

// ---- the tanner: a scraper and heavy gloves, then the tan yard ----
const TANNER = [
  { name: 'a scraper', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0.28, 0.36, 0.12);
    mesh(boxGeo(0.25, 0.04, 0.02), steel(M), g);
    for (const s of [-1, 1]) mesh(cylGeo(0.02, 0.02, 0.09, 5).translate(s * 0.15, 0, 0), M.wood, g);
  } },
  { name: 'heavy gloves', kind: 'W', wear(P, M) {
    for (const arm of [P.r, P.l]) { const g = tagged(group(arm.elbow), 2); mesh(cylGeo(0.105, 0.08, 0.16, 8).translate(0, -0.26, 0), mat(M, '#4a3a2a'), g); mesh(new THREE.SphereGeometry(0.07, 8, 6).translate(0, -0.35, 0), mat(M, '#4a3a2a'), g); }
  } },
  { name: 'hides on a drying rail', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    posts(M, g, [[-0.8, 0], [0.8, 0]], 1.8);
    mesh(boxGeo(1.7, 0.07, 0.07).translate(0, 1.75, 0), M.woodDark, g);
    const hides = ['#b08a5a', '#8a6a4a', '#c9a07a'].map((c, i) => mesh(boxGeo(0.45, 0.9, 0.02).translate(-0.5 + i * 0.5, 1.28, 0.04), mat(M, c), g));
    return (t) => hides.forEach((h, i) => { h.rotation.x = 0.04 * Math.sin(t * 1.1 + i); });
  } },
  { name: 'a soaking vat', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(cylGeo(0.5, 0.45, 0.7, 14, 1, true).translate(0, 0.35, 0), M.woodDark, g);
    for (const y of [0.12, 0.6]) mesh(new THREE.TorusGeometry(0.49, 0.015, 4, 20).rotateX(Math.PI / 2).translate(0, y, 0), M.iron, g);
    mesh(cylGeo(0.47, 0.47, 0.02, 14).translate(0, 0.6, 0), mat(M, '#6a4a22', { rough: 0.2 }), g);
  } },
  { name: 'a stack of finished leather', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    crate(M, g, 0, 0, 0.6);
    for (let i = 0; i < 6; i++) mesh(boxGeo(0.7 - (i % 2) * 0.05, 0.04, 0.5).rotateY(0.05 * (i % 3)).translate(0, 0.5 + i * 0.045, 0), mat(M, ['#8a5a2e', '#a0703c', '#6b4325'][i % 3]), g);
  } },
  { name: 'a scraping beam', kind: 'S', at: cam(2.5, 0.75), build(M, g) {
    mesh(cylGeo(0.12, 0.12, 1.5, 8).rotateX(Math.PI / 2).rotateX(0.6).translate(0, 0.6, 0), M.wood, g);
    for (const s of [-1, 1]) mesh(boxGeo(0.06, 0.6, 0.06).translate(s * 0.2, 0.3, -0.4), M.woodDark, g);
    mesh(boxGeo(0.4, 0.02, 0.8).rotateX(-0.97).translate(0, 0.68, 0.05), mat(M, '#c9a07a'), g);
  } },
  { name: 'a helper stirring the vat', kind: 'S', at: cam(1.6, -2.5, 0.9), build(M, g, ctx) {
    const P = ctx.rig(M, '#6a6a4a'); g.add(P.root);
    const pole = group(P.r.hand); mesh(cylGeo(0.02, 0.02, 1.3, 5).translate(0, -0.3, 0), M.wood, pole); pole.rotation.x = -0.6;
    return (t) => { const u = Math.sin(t * 1.6); P.r.g.rotation.x = -0.9 + 0.25 * u; P.l.g.rotation.x = -0.9 + 0.25 * u; P.r.g.rotation.z = 0.2 * Math.cos(t * 1.6); P.body.rotation.x = 0.2; };
  } },
  { name: 'a donkey with sacks of bark', kind: 'S', at: cam(3.6, 1.8, 1.3), build(M, g) {
    const d = donkey(M); g.add(d.g);
    for (const s of [-1, 1]) sack(M, g, s * 0.32, 0.45, 0, 0.8, '#7a5a3a');
    return (t) => { d.head.rotation.x = 0.2 + 0.2 * Math.max(0, Math.sin(t * 0.6)); };
  } },
  { name: 'a drying-shed roof', kind: 'S', at: cam(4.5, 0.2), build(M, g) {
    leanTo(M, g, 3.0, 1.4, 2.2, M.wood);
    mesh(boxGeo(2.8, 0.05, 0.05).translate(0, 1.9, 0), M.woodDark, g);
    for (let i = 0; i < 5; i++) mesh(boxGeo(0.4, 0.8, 0.02).translate(-1.1 + i * 0.55, 1.45, 0), mat(M, ['#b08a5a', '#8a6a4a', '#c9a07a'][i % 3]), g);
  } },
  { name: 'a tooled leather saddle on show', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    for (const s of [-1, 1]) mesh(boxGeo(0.08, 0.9, 0.5).translate(s * 0.25, 0.45, 0), M.woodDark, g);
    mesh(boxGeo(0.55, 0.1, 0.6).translate(0, 0.9, 0), M.woodDark, g);
    mesh(new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.9, 0.45, 1.2).translate(0, 0.95, 0), mat(M, '#8a4a22', { rough: 0.5 }), g);
    mesh(cylGeo(0.05, 0.06, 0.15, 8).translate(0, 1.15, 0.3), mat(M, '#8a4a22', { rough: 0.5 }), g);
    for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.02, 5, 4).translate(0.28 * Math.cos(i * 0.6 - 1.5), 1.0, 0.33 * Math.sin(i * 0.6 - 1.5)), brass(M), g);
    for (const s of [-1, 1]) { mesh(boxGeo(0.02, 0.5, 0.12).translate(s * 0.33, 0.7, 0), mat(M, '#6b3a1a'), g); mesh(new THREE.TorusGeometry(0.06, 0.012, 4, 10).translate(s * 0.33, 0.42, 0), steel(M), g); }
  } },
];

// ---- the butcher: a cleaver and a striped apron, a cat for the scraps, then the shop's yard ----
const BUTCHER = [
  { name: 'a cleaver at the belt', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(-0.28, 0.33, 0.12);
    mesh(boxGeo(0.02, 0.15, 0.2).translate(0, -0.08, 0), steel(M), g);
    mesh(cylGeo(0.02, 0.02, 0.14, 5).rotateX(Math.PI / 2).translate(0, 0, -0.16), M.woodDark, g);
  } },
  { name: 'a blue-striped apron', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2);
    for (let i = 0; i < 4; i++) mesh(boxGeo(0.035, 0.5, 0.01).translate(-0.15 + i * 0.1, 0.18, 0.3), mat(M, KINGDOM_BLUE), g);
  } },
  { name: 'strings of sausages', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    posts(M, g, [[-0.6, 0], [0.6, 0]], 1.9);
    mesh(boxGeo(1.4, 0.06, 0.06).translate(0, 1.88, 0), M.woodDark, g);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.06, 6, 5).scale(0.8, 1.6, 0.8).translate(-0.45 + k * 0.3, 1.74 - i * 0.15, 0), mat(M, '#8a3a2a'), g);
  } },
  { name: 'a chopping block', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    mesh(cylGeo(0.32, 0.36, 0.8, 12).translate(0, 0.4, 0), M.wood, g);
    for (const [r, y] of [[0.3, 0.805], [0.2, 0.808], [0.1, 0.81]]) mesh(new THREE.TorusGeometry(r, 0.005, 3, 18).rotateX(Math.PI / 2).translate(0, y, 0), M.woodDark, g);
    mesh(boxGeo(0.02, 0.12, 0.16).rotateZ(0.2).translate(0.1, 0.86, 0), steel(M), g);
  } },
  { name: 'a salt barrel', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    barrel(M, g, 0, 0);
    mesh(new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1).translate(0, 0.7, 0), mat(M, '#f4f4f0'), g);
    mesh(new THREE.SphereGeometry(0.06, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0.08, 0.8, 0.05), M.woodDark, g); // a scoop
  } },
  { name: 'a hanging scale', kind: 'S', at: cam(2.5, 0.75), build(M, g) {
    posts(M, g, [[0, 0]], 1.9);
    mesh(boxGeo(0.6, 0.05, 0.05).translate(0.28, 1.85, 0), M.woodDark, g);
    const s = group(g); s.position.set(0.5, 1.82, 0);
    mesh(cylGeo(0.006, 0.006, 0.4, 3).translate(0, -0.2, 0), M.iron, s);
    mesh(boxGeo(0.5, 0.03, 0.03).translate(0, -0.4, 0), brass(M), s);
    for (const x of [-0.24, 0.24]) { mesh(cylGeo(0.004, 0.004, 0.3, 3).translate(x, -0.55, 0), M.iron, s); mesh(cylGeo(0.11, 0.09, 0.03, 10).translate(x, -0.7, 0), brass(M), s); }
    mesh(new THREE.SphereGeometry(0.08, 8, 6).scale(1.4, 0.8, 1).translate(-0.24, -0.63, 0), mat(M, '#a04a3a'), s);
    return (t) => { s.rotation.z = 0.08 * Math.sin(t * 1.2); };
  } },
  { name: 'a helper with a tray', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const P = ctx.rig(M, '#efe6d0'); g.add(P.root);
    const tray = group(P.body); tray.position.set(0, 0.5, 0.45);
    mesh(boxGeo(0.55, 0.03, 0.35), M.wood, tray);
    for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.07, 8, 6).scale(1.5, 0.6, 1).translate(-0.16 + i * 0.16, 0.04, 0), mat(M, '#a04a3a'), tray);
    return (t) => { P.r.g.rotation.x = -1.05; P.l.g.rotation.x = -1.05; P.root.rotation.y = 0.3 * Math.sin(t * 0.5); };
  } },
  { name: 'a cat waiting for scraps', kind: 'W', crowd: false, wear(P, M) {
    const c = cat(M, '#3a3a3a');
    c.g.position.set(0.55, 0, 0.45); c.g.userData.level = 8;
    P.root.add(c.g);
    return (t) => { c.update(t); c.head.rotation.x = -0.4; c.head.rotation.y = 0.3 * Math.sin(t * 0.9); };
  } },
  { name: 'an awning', kind: 'S', at: cam(4.4, 0.3), build(M, g) { awning(M, g, 3.0, 1.4, 2.2, '#9b1f24', '#efe6d0'); } },
  { name: 'a prize ham on a platter', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    table(M, g, 0.9, 0.6, 0.85, mat(M, '#efe6d0'));
    mesh(cylGeo(0.32, 0.3, 0.03, 16).translate(0, 0.9, 0), brass(M), g);
    mesh(new THREE.SphereGeometry(0.18, 12, 8).scale(1.5, 0.9, 1).translate(0, 1.04, 0), mat(M, '#b0503a', { rough: 0.5 }), g);
    mesh(cylGeo(0.04, 0.05, 0.16, 6).rotateZ(Math.PI / 2 - 0.3).translate(0.3, 1.1, 0), mat(M, '#f3efe4'), g);
    mesh(boxGeo(0.12, 0.04, 0.01).translate(0, 1.0, 0.35), mat(M, '#9b1f24'), g);
    for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.03, 6, 5).translate(0.26 * Math.cos(i), 0.94, 0.26 * Math.sin(i)), mat(M, '#4d7a3a'), g);
  } },
];

// ---- the cobbler: an awl and a pair of boots over the shoulder (his apron he has), then the shop's yard ----
const boot = (M, g, x, y, z, c = '#5a3a22', r = 0) => { const b = group(g); b.position.set(x, y, z); b.rotation.y = r; mesh(cylGeo(0.06, 0.065, 0.3, 8).translate(0, 0.17, 0), mat(M, c), b); mesh(boxGeo(0.12, 0.08, 0.24).translate(0, 0.04, 0.06), mat(M, c), b); return b; };
const COBBLER = [
  { name: 'an awl at the belt', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0.28, 0.36, 0.12);
    mesh(cylGeo(0.025, 0.02, 0.1, 6), M.wood, g);
    mesh(new THREE.ConeGeometry(0.008, 0.12, 4).rotateX(Math.PI).translate(0, -0.11, 0), steel(M), g);
  } },
  { name: 'a pair of boots over the shoulder', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2); g.position.set(-0.22, 0.6, -0.05);
    boot(M, g, 0, -0.35, 0.18, '#3a2418').rotation.x = 0.2;
    boot(M, g, 0, -0.35, -0.2, '#3a2418').rotation.x = -0.2;
    mesh(cylGeo(0.006, 0.006, 0.42, 3).rotateX(Math.PI / 2).translate(0, 0.03, 0), mat(M, '#c9b48a'), g);
  } },
  { name: 'a last with a shoe', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    mesh(cylGeo(0.05, 0.08, 0.8, 6).translate(0, 0.4, 0), M.woodDark, g);
    mesh(boxGeo(0.12, 0.1, 0.28).translate(0, 0.86, 0), M.wood, g);
    boot(M, g, 0, 0.82, -0.02, '#8a4a22').scale.setScalar(1.05);
  } },
  { name: 'a rack of boots', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    shelf(M, g, 1.1, [0.3, 0.75, 1.2], 1.4);
    const C = ['#3a2418', '#8a4a22', '#5a3a22', '#2a2a30'];
    for (const y of [0.32, 0.77, 1.22]) for (let i = 0; i < 4; i++) boot(M, g, -0.4 + i * 0.27, y, 0, C[(i + Math.round(y * 3)) % 4]);
  } },
  { name: 'a basket of leather scraps', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(cylGeo(0.3, 0.24, 0.35, 12, 1, true).translate(0, 0.18, 0), M.hay, g);
    for (let i = 0; i < 9; i++) mesh(boxGeo(0.14, 0.02, 0.1).rotateY(i).rotateX(0.4 * Math.sin(i)).translate(0.15 * Math.cos(i * 2.2), 0.34 + (i % 3) * 0.02, 0.15 * Math.sin(i * 2.2)), mat(M, ['#8a5a2e', '#5a3a22', '#a0703c'][i % 3]), g);
  } },
  { name: 'a stool and bench', kind: 'S', at: cam(2.5, 0.75), build(M, g) {
    table(M, g, 0.9, 0.45, 0.6);
    for (let i = 0; i < 5; i++) mesh(cylGeo(0.012, 0.012, 0.1, 4).translate(-0.3 + i * 0.12, 0.68, 0), steel(M), g);
    stool(M, g, 0, 0.55);
  } },
  { name: 'an apprentice stitching', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    stool(M, g, 0, 0);
    const P = ctx.rig(M, '#6a5a3a', { seated: true }); g.add(P.root); P.root.position.z = -0.1;
    boot(M, g, 0, 0.62, 0.32, '#8a4a22').rotation.x = -1.2;
    return (t) => { const u = (t * 1.1) % 1; P.r.g.rotation.x = -0.9 - 0.7 * Math.sin(u * Math.PI); P.r.g.rotation.z = -0.35 * Math.sin(u * Math.PI); P.l.g.rotation.x = -0.85; P.body.rotation.x = 0.2; };
  } },
  { name: 'a customer trying boots', kind: 'S', at: cam(3.1, 2.0, 0.4), build(M, g, ctx) {
    bench(M, g, 0.9, 0.45);
    const P = ctx.rig(M, '#8a3a4a', { seated: true }); g.add(P.root); P.root.position.z = -0.15;
    boot(M, g, -0.35, 0, 0.45, '#3a2418');
    return (t) => { P.r.g.rotation.x = -0.6; P.l.g.rotation.x = -0.4; P.head.rotation.x = 0.35 + 0.1 * Math.sin(t * 0.7); P.root.rotation.y = 0.15 * Math.sin(t * 0.5); };
  } },
  { name: 'an awning with a boot sign', kind: 'S', at: cam(4.4, 0.3), build(M, g) {
    awning(M, g, 3.0, 1.4, 2.2, '#6a4a2a', '#efe6d0');
    mesh(boxGeo(0.05, 0.05, 0.5).translate(1.5, 2.1, 0.95), M.iron, g);
    const s = group(g); s.position.set(1.5, 2.05, 1.15);
    boot(M, s, 0, -0.5, 0, KINGDOM_GOLD).scale.setScalar(1.6);
    return (t) => { s.rotation.x = 0.06 * Math.sin(t * 1.4); };
  } },
  { name: 'golden riding boots on a cushion', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    plinth(M, g, 0.85, 0.5, M.woodDark);
    mesh(boxGeo(0.5, 0.1, 0.45).translate(0, 0.93, 0), mat(M, '#9b1f24'), g);
    for (const s of [-1, 1]) { const b = boot(M, g, s * 0.12, 0.98, 0, '#c99a3c'); b.scale.set(1, 1.6, 1); b.traverse((o) => { if (o.isMesh) o.material = mat(M, KINGDOM_GOLD, { metal: 0.7, rough: 0.3 }); }); }
  } },
];

// ---- the adviser: a ledger and a quill behind the ear (his cap and chain he has), then a council in the open ----
const ADVISER = [
  { name: 'a ledger of counsel', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0.3, 0.3, 0.05);
    mesh(boxGeo(0.06, 0.32, 0.24), mat(M, '#5a1f2b'), g);
    mesh(boxGeo(0.065, 0.3, 0.02).translate(0, 0, 0.12), mat(M, KINGDOM_GOLD), g);
  } },
  { name: 'a quill behind the ear', kind: 'W', wear(P, M) {
    const g = tagged(group(P.head), 2);
    mesh(new THREE.ConeGeometry(0.025, 0.3, 5).rotateZ(0.9).rotateX(-0.3).translate(0.2, 1.12, -0.02), mat(M, '#f3efe4'), g);
  } },
  { name: 'a writing desk', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    table(M, g, 0.9, 0.55, 0.78, M.woodDark);
    mesh(boxGeo(0.4, 0.01, 0.3).translate(-0.12, 0.82, 0), mat(M, '#f3ead2'), g);
    mesh(cylGeo(0.04, 0.05, 0.07, 8).translate(0.25, 0.85, 0.05), mat(M, '#2a2a30'), g);
    mesh(new THREE.ConeGeometry(0.02, 0.25, 5).rotateZ(-0.3).translate(0.28, 0.98, 0.05), mat(M, '#f3efe4'), g);
  } },
  { name: 'a cabinet of scrolls', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    mesh(boxGeo(1.2, 1.9, 0.45).translate(0, 0.95, -0.05), M.woodDark, g);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) {
      mesh(boxGeo(0.26, 0.38, 0.02).translate(-0.42 + i * 0.28, 0.3 + r * 0.44, 0.18), M.wood, g);
      mesh(cylGeo(0.05, 0.05, 0.02, 8).rotateX(Math.PI / 2).translate(-0.42 + i * 0.28, 0.3 + r * 0.44, 0.2), mat(M, '#efe2c0'), g);
    }
  } },
  { name: 'a scribe', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    stool(M, g, 0, 0);
    table(M, g, 0.7, 0.45, 0.7); g.children.slice(-5).forEach((o) => o.position.set(0, 0, 0.55));
    mesh(boxGeo(0.35, 0.01, 0.25).translate(0, 0.74, 0.55), mat(M, '#f3ead2'), g);
    const P = ctx.rig(M, '#4a3a5a', { seated: true }); g.add(P.root); P.root.position.z = -0.1;
    return (t) => { P.r.g.rotation.x = -1.05 + 0.06 * Math.sin(t * 7); P.r.g.rotation.z = 0.08 * Math.sin(t * 1.4); P.l.g.rotation.x = -1.0; P.body.rotation.x = 0.22; P.head.rotation.x = 0.3; };
  } },
  { name: 'a messenger waiting', kind: 'S', at: cam(2.1, 1.6, 0.4), build(M, g, ctx) {
    const P = ctx.rig(M, '#c0281e'); g.add(P.root);
    const l = group(P.l.hand); mesh(boxGeo(0.18, 0.02, 0.12).rotateX(-1.2), mat(M, '#efe2c0'), l); mesh(cylGeo(0.02, 0.02, 0.01, 8).rotateX(Math.PI / 2).translate(0, 0, 0.02), mat(M, '#a11d1d'), l);
    return (t) => { P.l.g.rotation.x = -0.8; P.r.g.rotation.x = 0.05 * Math.sin(t); P.root.position.y = 0.02 * Math.abs(Math.sin(t * 2.4)); };
  } },
  { name: 'a banner', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    flag(M, g, 0, 0, 2.4, KINGDOM_BLUE);
    mesh(boxGeo(0.025, 0.28, 0.42).translate(0, 2.2, 0.24), mat(M, KINGDOM_BLUE), g);
    mesh(boxGeo(0.03, 0.12, 0.12).translate(0, 2.2, 0.24), mat(M, KINGDOM_GOLD), g);
  } },
  { name: 'a chest of documents', kind: 'S', at: cam(1.4, 1.5, -0.2), build(M, g) {
    mesh(boxGeo(0.8, 0.45, 0.5).translate(0, 0.23, 0), M.woodDark, g);
    for (const x of [-0.3, 0.3]) mesh(boxGeo(0.05, 0.47, 0.52).translate(x, 0.23, 0), M.iron, g);
    const lid = group(g); lid.position.set(0, 0.46, -0.25); lid.rotation.x = -1.1;
    mesh(boxGeo(0.8, 0.06, 0.5).translate(0, 0, 0.25), M.woodDark, lid);
    for (let i = 0; i < 5; i++) mesh(cylGeo(0.035, 0.035, 0.42, 6).rotateX(Math.PI / 2).translate(-0.28 + i * 0.14, 0.47, 0.02), mat(M, '#efe2c0'), g);
  } },
  { name: 'a canopy', kind: 'S', at: cam(4.4, 0.3), build(M, g) {
    posts(M, g, [[-1.2, -0.8], [1.2, -0.8], [-1.2, 0.8], [1.2, 0.8]], 2.6);
    mesh(boxGeo(2.6, 0.08, 1.8).translate(0, 2.62, 0), cloth(M, '#5a2a5a'), g);
    for (const z of [-0.9, 0.9]) mesh(boxGeo(2.6, 0.22, 0.03).translate(0, 2.5, z), mat(M, KINGDOM_GOLD), g);
  } },
  { name: 'a council table with chairs', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    table(M, g, 1.8, 0.8, 0.78, M.woodDark);
    mesh(boxGeo(1.6, 0.01, 0.4).translate(0, 0.82, 0), cloth(M, '#5a2a5a'), g);
    for (const x of [-0.6, 0, 0.6]) {
      const c = group(g); c.position.set(x, 0, -0.65);
      mesh(boxGeo(0.45, 0.06, 0.45).translate(0, 0.48, 0), M.wood, c);
      mesh(boxGeo(0.45, 0.9 + (x === 0 ? 0.3 : 0), 0.06).translate(0, 0.9 + (x === 0 ? 0.15 : 0), -0.2), M.woodDark, c);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(boxGeo(0.05, 0.48, 0.05).translate(sx * 0.19, 0.24, sz * 0.19), M.woodDark, c);
    }
    mesh(cylGeo(0.12, 0.14, 0.04, 10).translate(0.5, 0.83, 0.15), brass(M), g);
  } },
];

// ---- the barber: razor and comb, a towel over the shoulder (his apron and chair he has), then the shop ----
// set pieces at his shop front too (`shop`: along the front, either side of his chair at (0, 0.85) and his basin and mirror)
const BARBER = [
  { name: 'a razor and comb', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0.14, 0.32, 0.3);
    mesh(boxGeo(0.02, 0.16, 0.03).rotateZ(0.2), steel(M), g);
    mesh(boxGeo(0.12, 0.04, 0.008).rotateZ(-0.3).translate(0.07, 0.03, 0.01), mat(M, '#e8dcc0'), g);
  } },
  { name: 'a towel over the shoulder', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2);
    mesh(boxGeo(0.16, 0.04, 0.5).translate(-0.25, 0.83, 0), cloth(M, '#f6f2ea'), g);
    for (const z of [-0.24, 0.24]) mesh(boxGeo(0.15, 0.35, 0.03).translate(-0.27, 0.66, z), cloth(M, '#f6f2ea'), g);
    mesh(boxGeo(0.16, 0.02, 0.04).translate(-0.27, 0.55, 0.25), mat(M, KINGDOM_BLUE), g);
  } },
  { name: 'a waiting bench', kind: 'S', at: cam(1.5, 1.1), shop: [-1.25, -0.45, 0], build(M, g) { bench(M, g, 1.2, 0.45); } },
  { name: 'a shelf of tonics and combs', kind: 'S', at: cam(2.1, 1.6, 0.5), shop: [-1.95, 1.5, Math.PI / 2], build(M, g) {
    shelf(M, g, 0.9, [0.6, 1.0, 1.4], 1.55);
    const C = ['#3d7a4a', '#2d4f8e', '#8a3a2a', '#d9b13b'];
    for (const y of [0.62, 1.02]) for (let i = 0; i < 5; i++) jar(M, g, -0.36 + i * 0.18, y, 0, C[(i + Math.round(y * 5)) % 4]);
    for (let i = 0; i < 4; i++) mesh(boxGeo(0.14, 0.04, 0.01).translate(-0.3 + i * 0.2, 1.47, 0.05), mat(M, '#e8dcc0'), g);
  } },
  { name: 'a kettle of hot water on a brazier', kind: 'S', at: cam(1.1, -1.7, 0.3), shop: [1.35, 1.5, -Math.PI / 2], build(M, g) {
    mesh(cylGeo(0.22, 0.15, 0.25, 10).translate(0, 0.55, 0), M.iron, g);
    for (let i = 0; i < 3; i++) { const a = i * 2.1; mesh(cylGeo(0.02, 0.02, 0.45, 4).translate(0.15 * Math.cos(a), 0.22, 0.15 * Math.sin(a)), M.iron, g); }
    mesh(new THREE.SphereGeometry(0.1, 8, 6).translate(0, 0.65, 0), mat(M, '#ff8a3a', { rough: 0.3 }), g);
    mesh(new THREE.SphereGeometry(0.16, 12, 8).scale(1, 0.85, 1).translate(0, 0.84, 0), mat(M, '#b5652e', { metal: 0.7, rough: 0.35 }), g);
    mesh(cylGeo(0.02, 0.03, 0.2, 5).rotateZ(-0.9).translate(0.18, 0.88, 0), mat(M, '#b5652e', { metal: 0.7, rough: 0.35 }), g);
    const steam = [0, 1, 2].map((k) => mesh(new THREE.SphereGeometry(0.05, 6, 5), mat(M, '#f2f2f2', { rough: 1 }), g));
    return (t) => steam.forEach((s, k) => { const u = (t * 0.5 + k / 3) % 1; s.position.set(0.28 + u * 0.1, 0.98 + u * 0.5, 0); s.scale.setScalar(0.6 + u * 1.5); s.visible = u < 0.9; });
  } },
  { name: 'a striped pole', kind: 'S', at: cam(2.5, 0.75), shop: [2.0, 1.3, 0], build(M, g) {
    mesh(cylGeo(0.08, 0.08, 0.06, 10).translate(0, 2.05, 0), brass(M), g);
    mesh(new THREE.SphereGeometry(0.08, 10, 8).translate(0, 2.12, 0), brass(M), g);
    const pole = group(g); pole.position.y = 1.35;
    mesh(cylGeo(0.07, 0.07, 1.3, 12), mat(M, '#efe6d0'), pole);
    for (let i = 0; i < 5; i++) mesh(cylGeo(0.072, 0.072, 0.1, 12).translate(0, -0.55 + i * 0.27, 0).rotateZ(0.0), mat(M, i % 2 ? KINGDOM_BLUE : '#c0281e'), pole);
    mesh(cylGeo(0.025, 0.03, 0.7, 6).translate(0, 0.35, 0), M.woodDark, g);
    return (t) => { pole.rotation.y = t * 1.2; };
  } },
  { name: 'a customer waiting on the bench, dozing', kind: 'S', at: cam(1.5, 1.1), shop: [-1.25, -0.45, 0], build(M, g, ctx) {
    const P = ctx.rig(M, '#5a6a8a', { seated: true }); g.add(P.root); P.root.position.set(0.3, 0, -0.15);
    return (t) => { const u = Math.max(0, Math.sin(t * 0.4)); P.head.rotation.x = 0.1 + 0.5 * u; P.body.rotation.x = -0.05 + 0.1 * u; P.r.g.rotation.x = -0.3; P.l.g.rotation.x = -0.3; };
  } },
  { name: 'an apprentice sweeping', kind: 'S', at: cam(2.9, -2.1, 0.5), shop: [1.75, 0.3, -Math.PI / 2], build(M, g, ctx) {
    const P = child(M, g, ctx, '#7a6a5a', 0.82);
    const b = group(P.r.hand); mesh(cylGeo(0.015, 0.015, 1.1, 4).translate(0, -0.2, 0), M.wood, b); mesh(new THREE.ConeGeometry(0.1, 0.25, 8).rotateX(Math.PI).translate(0, -0.85, 0), M.hay, b);
    b.rotation.x = 0.4;
    return (t) => { const u = Math.sin(t * 2.6); P.r.g.rotation.x = -0.5 + 0.3 * u; P.l.g.rotation.x = -0.6 + 0.3 * u; P.r.g.rotation.z = 0.25 * u; P.body.rotation.x = 0.2; };
  } },
  { name: 'a towel rack', kind: 'S', at: cam(3.3, -1.5, -0.3), shop: [1.25, -0.45, 0], build(M, g) {
    posts(M, g, [[-0.45, 0], [0.45, 0]], 1.3);
    for (const y of [0.8, 1.25]) mesh(boxGeo(1.0, 0.04, 0.04).translate(0, y, 0), M.woodDark, g);
    for (let i = 0; i < 4; i++) mesh(boxGeo(0.18, 0.4, 0.06).translate(-0.3 + i * 0.2, i % 2 ? 1.07 : 0.62, 0), cloth(M, i % 3 ? '#f6f2ea' : '#c9dbe8'), g);
  } },
  { name: 'a sign "FINE TRIMS"', kind: 'S', at: cam(3.4, 0.2), shop: [0, 0.95, 0], build(M, g, ctx) {
    // at the shop front it hangs from a beam across the top, clear above the barber's head
    if (ctx?.shop) { mesh(boxGeo(2.4, 0.06, 0.06).translate(0, 2.55, 0), M.woodDark, g); signBoard(M, g, 'FINE TRIMS', 1.4, 0.35, 2.3, 0.04); return; }
    posts(M, g, [[-0.8, 0], [0.8, 0]], 2.2);
    signBoard(M, g, 'FINE TRIMS', 1.5, 0.4, 1.95, 0.06);
  } },
];

// the shared bits, for wave 5 (levels5.js)
export { awning, leanTo, signBoard, cat, goose, child, stool, bench, plinth, cloth, haySpot };

/** Wave 4's ladders (levels.js LADDERS). */
export const WAVE4 = { tailor: TAILOR, stablehand: STABLEHAND, bishop: BISHOP, woodcutter: WOODCUTTER, librarian: LIBRARIAN,
  fletcher: FLETCHER, teacher: TEACHER, astronomer: ASTRONOMER, philosopher: PHILOSOPHER, ratcatcher: RATCATCHER, tanner: TANNER,
  butcher: BUTCHER, cobbler: COBBLER, adviser: ADVISER, barber: BARBER };

/**
 * The scenes where a wave 4 trade's set pieces stand (levels2.js SET_SCENES): not in the University's library (a room), not on
 * the lunge ring (the horse trots round), not at the fletcher's shooting butts (the arrows' line), not at the butcher's market
 * stall or in the rat catcher's alley (no room: there only their worn pieces and the animals at heel). `null`: the first scene.
 */
export const SET_SCENES4 = {
  tailor: [null], stablehand: [null, 'stable'], bishop: [null, 'shrine'], woodcutter: [null, 'chop', 'fell'], librarian: [null],
  fletcher: [null, 'fletch'], teacher: [null], astronomer: [null], philosopher: [null], ratcatcher: [null], tanner: [null],
  butcher: [null], cobbler: [null], adviser: [null], barber: [null],
};

/** The scene of a purchase shot, by trade, best first (levels.js levelVariant); none listed: the first scene. */
export const PREFER4 = { stablehand: ['stable'], bishop: ['shrine'], woodcutter: ['chop', 'fell'], fletcher: ['fletch'] };
