// Trade levels, wave 5, second part (owner 2026-12-03, "Sì, wave 5"; docs/superpowers/specs/2026-12-02-trade-levels-design.md):
// the falconer, the chimney sweep, the spy (comic), the messenger, the street sweeper, the diplomat, the judge, the bailiff
// and the prisoner (comic, by their own request: the comforts of his cell in the Dungeon, frame 'cell', dungeon.js). The
// same kinds of piece as levels.js to levels5.js. Medieval, nothing magic, nobody hurt, no royal or noble insignia: the
// judge's and the bailiff's pieces are a town's offices (a gavel, a ledger, a bench), never a crown's.
import * as THREE from 'three';
import { cylGeo, boxGeo } from './kit.js';
import { mat, steel, brass, KINGDOM_BLUE, KINGDOM_GOLD, cam, mesh, group, dog, horse, donkey, crate, barrel, posts, tagged, onHat } from './levelKit.js';
import { table, shelf, book, jar, sack, stripes, flag } from './levels3.js';
import { awning, leanTo, signBoard, cat, goose, child, stool, bench, plinth, cloth } from './levels4.js';

// ---- shared bits ----
const onBody = (P, k, x, y, z) => { const g = tagged(group(P.body), k); g.position.set(x, y, z); return g; };
const gold = (M) => mat(M, KINGDOM_GOLD, { metal: 0.65, rough: 0.35 });
const side = (m) => Object.assign(m.clone(), { side: THREE.DoubleSide });
/** A canopy on four posts, a cloth roof sagging a little, in colour c with a fringe of f. */
const canopy = (M, g, w, d, h, c, f) => {
  posts(M, g, [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]], h);
  mesh(boxGeo(w + 0.1, 0.06, d + 0.1).translate(0, h, 0), cloth(M, c), g);
  for (const z of [-d / 2 - 0.05, d / 2 + 0.05]) mesh(boxGeo(w + 0.1, 0.18, 0.02).translate(0, h - 0.1, z), cloth(M, f), g);
};
/** A bird on a perch-ready group (a falcon, a pigeon): body, head with a beak, folded wings; returns { g, head }. */
function bird(M, body = '#7a5a3a', breast = '#d9c9a8', s = 1) {
  const g = new THREE.Group();
  mesh(new THREE.SphereGeometry(0.09 * s, 10, 8).scale(0.9, 1.3, 1).translate(0, 0.12 * s, 0), mat(M, body), g);
  mesh(new THREE.SphereGeometry(0.07 * s, 8, 6).scale(0.8, 1.2, 0.6).translate(0, 0.1 * s, 0.04 * s), mat(M, breast), g);
  mesh(boxGeo(0.05 * s, 0.12 * s, 0.02 * s).rotateX(0.3).translate(0, 0.02 * s, -0.08 * s), mat(M, body), g); // the tail
  const head = group(g); head.position.set(0, 0.26 * s, 0.01 * s);
  mesh(new THREE.SphereGeometry(0.055 * s, 8, 6), mat(M, body), head);
  mesh(new THREE.ConeGeometry(0.018 * s, 0.05 * s, 5).rotateX(Math.PI / 2 + 0.5).translate(0, -0.01 * s, 0.06 * s), mat(M, '#e0b030'), head);
  for (const x of [-0.035, 0.035]) mesh(new THREE.SphereGeometry(0.012 * s, 5, 4).translate(x * s, 0.015 * s, 0.04 * s), mat(M, '#1a1410'), head);
  return { g, head };
}

// ---- the falconer: hood and lure, then the mews ----
const FALCONER = [
  { name: "a falcon's hood at the belt", kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.27, 0.36, 0.12);
    mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(1, 1.2, 1.3), mat(M, '#6b4325'), g);
    mesh(new THREE.SphereGeometry(0.015, 5, 4).translate(0, 0.07, 0), mat(M, '#c0281e'), g);
  } },
  { name: 'a lure on a cord', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, -0.27, 0.32, 0.1);
    mesh(cylGeo(0.004, 0.004, 0.25, 3).translate(0, 0.08, 0), mat(M, '#c2a46a'), g);
    mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(1, 0.6, 1.4).translate(0, -0.06, 0), mat(M, '#5a3a22'), g);
    for (const s of [-1, 1]) mesh(boxGeo(0.07, 0.01, 0.04).translate(s * 0.05, -0.05, 0), mat(M, '#efe6d0'), g);
  } },
  { name: 'a perch block', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    mesh(cylGeo(0.15, 0.2, 0.7, 10).translate(0, 0.35, 0), M.woodDark, g);
    mesh(cylGeo(0.17, 0.17, 0.05, 10).translate(0, 0.72, 0), mat(M, '#3d7a4a'), g);
    mesh(cylGeo(0.02, 0.02, 0.3, 4).rotateZ(1.2).translate(0.2, 0.15, 0), M.iron, g);
  } },
  { name: 'a mews, the hawks\' hut', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(boxGeo(1.2, 1.3, 0.9).translate(0, 0.65, 0), M.wood, g);
    mesh(boxGeo(1.4, 0.08, 1.2).rotateX(-0.25).translate(0, 1.45, 0), M.roofTile, g);
    for (let i = 0; i < 6; i++) mesh(boxGeo(0.06, 0.6, 0.02).translate(-0.4 + i * 0.16, 0.85, 0.46), M.woodDark, g);
    mesh(boxGeo(0.9, 0.62, 0.01).translate(0, 0.85, 0.455), mat(M, '#1a1410'), g);
  } },
  { name: 'a bath pan', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    mesh(cylGeo(0.4, 0.35, 0.12, 16).translate(0, 0.06, 0), M.stone, g);
    mesh(cylGeo(0.36, 0.36, 0.01, 16).translate(0, 0.115, 0), mat(M, '#5a8aa8', { rough: 0.1 }), g);
  } },
  { name: 'a rack of hoods and jesses', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    posts(M, g, [[-0.5, 0], [0.5, 0]], 1.4);
    mesh(boxGeo(1.1, 0.05, 0.05).translate(0, 1.3, 0), M.woodDark, g);
    ['#6b4325', '#9b1f24', '#2d4f8e', '#6b4325'].forEach((c, i) => {
      mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(1, 1.2, 1.3).translate(-0.36 + i * 0.24, 1.18, 0), mat(M, c), g);
      mesh(boxGeo(0.012, 0.2, 0.01).translate(-0.3 + i * 0.24, 1.18, 0.02), mat(M, '#c2a46a'), g);
    });
  } },
  { name: 'a second falcon on a perch', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g) {
    posts(M, g, [[0, 0]], 1.3);
    mesh(cylGeo(0.03, 0.03, 0.5, 5).rotateZ(Math.PI / 2).translate(0, 1.3, 0), M.wood, g);
    const b = bird(M, '#5a5a62', '#e8e2d6', 1.4); b.g.position.set(0, 1.32, 0); g.add(b.g);
    return (t) => { b.head.rotation.y = 0.7 * Math.sin(t * 0.7); };
  } },
  { name: 'a spaniel', kind: 'S', at: cam(1.0, 0.5, 1.0), build(M, g) {
    const d = dog(M, '#7a4a2a'); g.add(d.g);
    return (t) => { d.head.rotation.x = 0.1 * Math.sin(t * 1.1); d.tail.rotation.y = 0.6 * Math.sin(t * 9); };
  } },
  { name: 'a shelter for the birds', kind: 'S', at: cam(4.4, 0.3), build(M, g) { leanTo(M, g, 3.0, 1.5, 2.3); } },
  { name: 'a gilded perch', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    plinth(M, g, 0.5, 0.6, M.stone);
    mesh(cylGeo(0.04, 0.04, 1.0, 8).translate(0, 1.0, 0), gold(M), g);
    mesh(cylGeo(0.035, 0.035, 0.7, 8).rotateZ(Math.PI / 2).translate(0, 1.5, 0), gold(M), g);
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.06, 8, 6).translate(s * 0.37, 1.5, 0), gold(M), g);
    const b = bird(M, '#7a5a3a', '#e8dcc0', 1.6); b.g.position.set(0, 1.53, 0); g.add(b.g);
    return (t) => { b.head.rotation.y = 0.5 * Math.sin(t * 0.5 + 1); };
  } },
];

// ---- the chimney sweep: rods and rope, then the sweep's yard ----
const CHIMNEYSWEEP = [
  { name: 'a bundle of rods on the back', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, -0.05, 0.45, -0.27); g.rotation.z = -0.3;
    for (let i = 0; i < 4; i++) mesh(cylGeo(0.015, 0.015, 1.2, 4).translate(-0.04 + i * 0.03, 0.2, 0), M.woodDark, g);
    for (const y of [-0.1, 0.45]) mesh(new THREE.TorusGeometry(0.06, 0.01, 4, 8).rotateX(Math.PI / 2).translate(0, y, 0), mat(M, '#c2a46a'), g);
  } },
  { name: 'a coil of rope over the shoulder', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0, 0.55, 0); g.rotation.z = 0.7;
    mesh(new THREE.TorusGeometry(0.3, 0.03, 5, 18).scale(1, 1, 0.5), mat(M, '#c2a46a'), g);
  } },
  { name: 'a long ladder', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    const l = group(g); l.rotation.x = -0.3;
    for (const x of [-0.22, 0.22]) mesh(boxGeo(0.06, 3.0, 0.06).translate(x, 1.5, 0), M.wood, l);
    for (let i = 0; i < 10; i++) mesh(cylGeo(0.02, 0.02, 0.44, 4).rotateZ(Math.PI / 2).translate(0, 0.2 + i * 0.29, 0), M.woodDark, l);
    l.position.z = -0.4;
  } },
  { name: 'sacks of soot', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    for (const [x, z] of [[-0.25, 0], [0.2, 0.05], [0, -0.3]]) sack(M, g, x, 0, z, 1.1, '#2a2a2a');
  } },
  { name: 'a handcart of brushes', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    mesh(boxGeo(0.8, 0.3, 0.6).translate(0, 0.5, 0), M.wood, g);
    for (const s of [-1, 1]) mesh(cylGeo(0.25, 0.25, 0.05, 12).rotateZ(Math.PI / 2).translate(s * 0.43, 0.25, 0), M.woodDark, g);
    for (let i = 0; i < 3; i++) {
      mesh(cylGeo(0.015, 0.015, 1.3, 4).rotateX(0.5).translate(-0.2 + i * 0.2, 0.9, -0.1), M.woodDark, g);
      mesh(new THREE.SphereGeometry(0.12, 8, 6).scale(1, 0.5, 1).translate(-0.2 + i * 0.2, 1.48, 0.25), mat(M, '#1a1a1a'), g);
    }
  } },
  { name: 'a bucket and shovel', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    mesh(cylGeo(0.17, 0.14, 0.3, 10).translate(0, 0.15, 0), M.iron, g);
    mesh(cylGeo(0.15, 0.15, 0.01, 10).translate(0, 0.28, 0), mat(M, '#1a1a1a'), g);
    mesh(cylGeo(0.015, 0.015, 0.9, 4).rotateZ(0.3).translate(0.25, 0.45, 0), M.wood, g);
    mesh(boxGeo(0.18, 0.2, 0.02).rotateZ(0.3).translate(0.1, 0.05, 0), M.iron, g);
  } },
  { name: 'an apprentice with a brush', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const P = ctx.rig(M, '#3a3a3a');  g.add(P.root);
    const b = group(P.r.hand); mesh(cylGeo(0.015, 0.015, 1.0, 4).translate(0, 0.4, 0), M.woodDark, b); mesh(new THREE.SphereGeometry(0.13, 8, 6).scale(1, 0.5, 1).translate(0, 0.92, 0), mat(M, '#1a1a1a'), b);
    return (t) => { P.r.g.rotation.x = -2.6 + 0.2 * Math.sin(t * 2.4); P.l.g.rotation.x = -0.4; };
  } },
  { name: 'a cat on a chimney pot', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g) {
    mesh(boxGeo(0.5, 1.4, 0.5).translate(0, 0.7, 0), M.stone, g);
    mesh(cylGeo(0.13, 0.15, 0.3, 10).translate(0, 1.55, 0), mat(M, '#a0522d'), g);
    const c = cat(M, '#1a1a1a'); c.g.position.y = 1.7; g.add(c.g);
    return c.update;
  } },
  { name: 'a shelter for the gear', kind: 'S', at: cam(4.4, 0.3), build(M, g) { leanTo(M, g, 3.0, 1.5, 2.3); } },
  { name: 'a brass brush on show', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    plinth(M, g, 0.9, 0.5, M.stone);
    const b = group(g); b.position.set(0, 0.95, 0); b.rotation.z = 0.25;
    mesh(cylGeo(0.03, 0.03, 1.2, 8).translate(0, 0.6, 0), brass(M), b);
    for (let i = 0; i < 12; i++) mesh(cylGeo(0.01, 0.01, 0.35, 3).rotateZ(Math.PI / 2).rotateY(i * Math.PI / 6).translate(0, 1.2, 0), brass(M), b);
    mesh(new THREE.SphereGeometry(0.06, 8, 6).translate(0, 1.2, 0), brass(M), b);
  } },
];

// ---- the spy (comic): a high collar and a spyglass, then a very obvious hideout ----
const SPY = [
  { name: 'a cloak with a high collar', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0, 0, 0);
    mesh(cylGeo(0.2, 0.24, 0.22, 12, 1, true).translate(0, 0.9, -0.02), side(mat(M, '#1a1a22')), g);
  } },
  { name: 'a spyglass', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0.26, 0.4, 0.12); g.rotation.z = 0.2;
    mesh(cylGeo(0.03, 0.035, 0.28, 8), brass(M), g);
    mesh(cylGeo(0.036, 0.036, 0.03, 8).translate(0, 0.14, 0), mat(M, '#2a2018'), g);
  } },
  { name: 'a barrel to hide behind', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    barrel(M, g, 0, 0);
    mesh(cylGeo(0.012, 0.012, 0.3, 4).translate(0.05, 0.85, 0), mat(M, '#5a4a3a'), g); // a reed to breathe through
  } },
  { name: 'a hedge on legs', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    for (const [x, y, s] of [[0, 0.6, 0.5], [-0.3, 0.45, 0.35], [0.3, 0.5, 0.38], [0.05, 0.95, 0.35]]) mesh(new THREE.SphereGeometry(s, 10, 8), mat(M, '#3d6a2e'), g).position.set(x, y, 0);
    for (const x of [-0.12, 0.12]) mesh(boxGeo(0.08, 0.25, 0.12).translate(x, 0.12, 0.05), mat(M, '#2a2018'), g); // boots under it
  } },
  { name: 'a crate of disguises', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    crate(M, g, 0, 0, 0.6);
    mesh(cylGeo(0.12, 0.15, 0.12, 10).translate(-0.12, 0.54, 0), mat(M, '#9b1f24'), g); // a hat
    mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(1.3, 0.5, 0.6).translate(0.15, 0.52, 0.1), mat(M, '#efe6d0'), g); // a false beard
    mesh(boxGeo(0.3, 0.02, 0.35).rotateZ(0.4).translate(0.1, 0.55, -0.12), mat(M, '#3d7a4a'), g);
  } },
  { name: 'a board of notes and strings', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    posts(M, g, [[-0.5, 0], [0.5, 0]], 1.7);
    mesh(boxGeo(1.1, 0.8, 0.04).translate(0, 1.25, 0), M.wood, g);
    const pins = [[-0.35, 1.45], [0.1, 1.5], [0.35, 1.1], [-0.2, 1.0], [0.05, 1.25]];
    pins.forEach(([x, y]) => mesh(boxGeo(0.16, 0.12, 0.01).translate(x, y, 0.03), mat(M, '#efe6d0'), g));
    for (let i = 0; i < 4; i++) { const [a, b] = [pins[i], pins[i + 1]]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); mesh(boxGeo(len, 0.008, 0.005).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.04), mat(M, '#c0281e'), g); }
  } },
  { name: 'a pigeon on a post', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g) {
    posts(M, g, [[0, 0]], 1.2);
    const b = bird(M, '#8a8a98', '#b8b8c8', 1.1); b.g.position.set(0, 1.22, 0); g.add(b.g);
    return (t) => { b.head.rotation.x = 0.3 * Math.max(0, Math.sin(t * 4)); };
  } },
  { name: 'a cat who gives him away', kind: 'S', at: cam(1.0, 0.5, 1.0), build(M, g) {
    const c = cat(M, '#e8e2d6'); g.add(c.g);
    return c.update;
  } },
  { name: 'a shelter of sacking', kind: 'S', at: cam(4.4, 0.3), build(M, g) { leanTo(M, g, 3.0, 1.5, 2.2, mat(M, '#8a7a5a', { rough: 1 })); } },
  { name: 'a disguise kit on a stand', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    mesh(boxGeo(1.4, 0.06, 0.4).translate(0, 0.9, 0), M.wood, g);
    for (const x of [-0.6, 0.6]) mesh(boxGeo(0.06, 0.9, 0.35).translate(x, 0.45, 0), M.woodDark, g);
    // five heads on stands, each in another hat, a beard or a wig
    [['#9b1f24', 0], ['#2d4f8e', 1], ['#d9b13b', 2], ['#3d7a4a', 0], ['#6a4a8a', 1]].forEach(([c, kind], i) => {
      const x = -0.5 + i * 0.25;
      mesh(cylGeo(0.02, 0.03, 0.15, 5).translate(x, 1.0, 0), M.woodDark, g);
      mesh(new THREE.SphereGeometry(0.08, 10, 8).translate(x, 1.15, 0), mat(M, '#e0c8a8'), g);
      if (kind === 0) mesh(cylGeo(0.07, 0.1, 0.1, 10).translate(x, 1.25, 0), mat(M, c), g);
      if (kind === 1) mesh(new THREE.SphereGeometry(0.06, 8, 6).scale(1.2, 0.8, 0.6).translate(x, 1.1, 0.06), mat(M, c), g);
      if (kind === 2) mesh(new THREE.SphereGeometry(0.09, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6).translate(x, 1.17, 0), mat(M, c), g);
    });
  } },
];

// ---- the messenger: horn and cape, then a post station ----
const MESSENGER = [
  { name: 'a post horn at the belt', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.27, 0.38, 0.1);
    mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 14, Math.PI * 1.6), brass(M), g);
    mesh(new THREE.ConeGeometry(0.04, 0.08, 10, 1, true).rotateZ(Math.PI / 2).translate(0.1, 0.03, 0), brass(M), g);
  } },
  { name: 'a short red cape', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0, 0, 0);
    mesh(new THREE.CylinderGeometry(0.25, 0.36, 0.45, 12, 1, true, Math.PI * 0.55, Math.PI * 0.9).translate(0, 0.6, -0.01), side(cloth(M, '#9b1f24')), g);
  } },
  { name: 'a rack of letters', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    shelf(M, g, 1.1, [0.5, 0.9, 1.3], 1.5);
    for (const y of [0.52, 0.92, 1.32]) for (let i = 0; i < 6; i++) mesh(boxGeo(0.12, 0.08, 0.2).rotateZ(0.2 * Math.sin(i * 3 + y)).translate(-0.4 + i * 0.16, y + 0.04, 0), mat(M, i % 3 ? '#efe6d0' : '#d9c9a8'), g);
  } },
  { name: 'a bundle of parcels', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    for (const [x, y, z, s] of [[-0.2, 0, 0, 0.4], [0.22, 0, 0.05, 0.35], [0, 0.32, 0, 0.3]]) {
      crate(M, g, x, z, s, y);
      mesh(boxGeo(s + 0.01, 0.02, 0.02).translate(x, y + s * 0.8 + 0.005, z), mat(M, '#c2a46a'), g);
    }
  } },
  { name: 'a bench to rest on', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) { bench(M, g, 1.2, 0.45); } },
  { name: 'a signpost', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    posts(M, g, [[0, 0]], 2.2);
    [[1.9, 0.3, '#efe6d0'], [1.6, -0.5, '#efe6d0'], [1.3, 0.9, '#efe6d0']].forEach(([y, r, c]) => {
      const a = group(g); a.position.set(0, y, 0); a.rotation.y = r;
      mesh(boxGeo(0.7, 0.16, 0.04).translate(0.32, 0, 0), M.wood, a);
      mesh(new THREE.ConeGeometry(0.1, 0.12, 3).rotateZ(-Math.PI / 2).scale(1, 0.8, 0.3).translate(0.72, 0, 0), M.wood, a);
    });
  } },
  { name: 'a pigeon loft', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g) {
    posts(M, g, [[0, 0]], 1.4);
    mesh(boxGeo(0.7, 0.5, 0.5).translate(0, 1.65, 0), M.wood, g);
    mesh(new THREE.ConeGeometry(0.55, 0.35, 4).rotateY(Math.PI / 4).translate(0, 2.07, 0), M.roofTile, g);
    for (const x of [-0.18, 0.18]) mesh(cylGeo(0.07, 0.07, 0.01, 10).rotateX(Math.PI / 2).translate(x, 1.65, 0.255), mat(M, '#1a1410'), g);
    const birds = [-0.2, 0.2].map((x, i) => { const b = bird(M, '#8a8a98', '#b8b8c8', 0.9); b.g.position.set(x, 1.4, 0.3); g.add(b.g); return b; });
    mesh(boxGeo(0.7, 0.03, 0.15).translate(0, 1.39, 0.3), M.woodDark, g);
    return (t) => birds.forEach((b, i) => { b.head.rotation.x = 0.3 * Math.max(0, Math.sin(t * 3 + i * 2)); });
  } },
  { name: 'a pony with saddlebags', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g) {
    const h = horse(M, '#8a6a4a'); h.g.scale.setScalar(0.75); g.add(h.g);
    for (const s of [-1, 1]) mesh(boxGeo(0.12, 0.3, 0.35).translate(s * 0.25, 0.85, -0.1), mat(M, '#6b4325'), g);
    return (t) => { h.head.rotation.x = 0.15 * Math.sin(t * 0.8); };
  } },
  { name: 'a post station roof', kind: 'S', at: cam(4.4, 0.3), build(M, g) { leanTo(M, g, 3.0, 1.5, 2.3); posts(M, g, [[1.75, 0.7]], 2.4); signBoard(M, g, 'POST', 0.7, 0.3, 2.05, 0.75); } },
  { name: 'a golden horn on a stand', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    plinth(M, g, 0.9, 0.5, M.stone);
    const h = group(g); h.position.set(0, 1.25, 0);
    mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 20, Math.PI * 1.7), gold(M), h);
    mesh(new THREE.ConeGeometry(0.11, 0.2, 14, 1, true).rotateZ(Math.PI / 2).translate(0.27, 0.12, 0), side(gold(M)), h);
    mesh(boxGeo(0.25, 0.25, 0.01).translate(0, -0.15, 0.05), cloth(M, KINGDOM_BLUE), h);
  } },
];

// ---- the street sweeper: dustpan and scarf, then his corner kept spotless ----
const SWEEPER = [
  { name: 'a dustpan at the belt', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.27, 0.34, 0.1);
    mesh(boxGeo(0.02, 0.16, 0.18), M.iron, g);
    mesh(cylGeo(0.012, 0.012, 0.12, 4).translate(0, 0.13, 0), M.wood, g);
  } },
  { name: 'a striped scarf', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0, 0.82, 0);
    mesh(new THREE.TorusGeometry(0.17, 0.045, 6, 14).rotateX(Math.PI / 2), mat(M, '#c0281e'), g);
    for (let i = 0; i < 3; i++) mesh(boxGeo(0.07, 0.09, 0.03).translate(0.1, -0.05 - i * 0.1, 0.17), mat(M, i % 2 ? '#efe6d0' : '#c0281e'), g);
  } },
  { name: 'a handcart for the sweepings', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    mesh(boxGeo(0.8, 0.35, 0.55).translate(0, 0.55, 0), M.wood, g);
    for (const s of [-1, 1]) mesh(cylGeo(0.25, 0.25, 0.05, 12).rotateZ(Math.PI / 2).translate(s * 0.43, 0.25, 0), M.woodDark, g);
    for (const s of [-1, 1]) mesh(cylGeo(0.02, 0.02, 0.8, 4).rotateX(Math.PI / 2 - 0.3).translate(s * 0.3, 0.6, 0.6), M.woodDark, g);
    mesh(new THREE.SphereGeometry(0.3, 8, 6).scale(1.2, 0.4, 0.8).translate(0, 0.72, 0), mat(M, '#8a6a3a'), g);
  } },
  { name: 'a row of brooms', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    posts(M, g, [[-0.5, 0], [0.5, 0]], 1.3); mesh(boxGeo(1.1, 0.05, 0.05).translate(0, 1.25, 0), M.woodDark, g);
    for (let i = 0; i < 4; i++) { const x = -0.36 + i * 0.24; mesh(cylGeo(0.015, 0.015, 1.1, 4).translate(x, 0.7, 0.04), M.wood, g); mesh(new THREE.ConeGeometry(0.1, 0.3, 8).translate(x, 0.15, 0.04), M.hay, g); }
  } },
  { name: 'a bucket of water', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    mesh(cylGeo(0.18, 0.15, 0.32, 10).translate(0, 0.16, 0), M.woodDark, g);
    mesh(cylGeo(0.17, 0.17, 0.01, 10).translate(0, 0.3, 0), mat(M, '#5a8aa8', { rough: 0.1 }), g);
    mesh(new THREE.TorusGeometry(0.17, 0.01, 4, 10, Math.PI).translate(0, 0.32, 0), M.iron, g);
  } },
  { name: 'a barrow of sand', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    mesh(boxGeo(0.6, 0.25, 0.8).translate(0, 0.4, 0), M.wood, g);
    mesh(cylGeo(0.18, 0.18, 0.05, 10).rotateZ(Math.PI / 2).translate(0, 0.18, 0.45), M.woodDark, g);
    for (const s of [-1, 1]) mesh(cylGeo(0.02, 0.02, 0.9, 4).rotateX(Math.PI / 2 - 0.2).translate(s * 0.25, 0.45, -0.6), M.woodDark, g);
    mesh(new THREE.SphereGeometry(0.28, 8, 6).scale(1, 0.4, 1.3).translate(0, 0.53, 0), mat(M, '#d9c48a'), g);
  } },
  { name: 'a helper with a rake', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const P = ctx.rig(M, '#6a6a5a'); g.add(P.root);
    const r = group(P.r.hand); mesh(cylGeo(0.015, 0.015, 1.3, 4).translate(0, -0.2, 0), M.wood, r); mesh(boxGeo(0.35, 0.03, 0.05).translate(0, -0.85, 0), M.iron, r);
    r.rotation.x = 0.9;
    return (t) => { const u = Math.sin(t * 1.8); P.r.g.rotation.x = -0.7 + 0.25 * u; P.l.g.rotation.x = -0.7 + 0.25 * u; P.body.rotation.x = 0.2; };
  } },
  { name: 'a goose that follows him', kind: 'S', at: cam(1.0, 0.5, 1.0), build(M, g) {
    const o = goose(M); g.add(o.g);
    return (t) => { o.neck.rotation.x = 0.4 * Math.max(0, Math.sin(t * 1.5)); };
  } },
  { name: 'a shelter for the carts', kind: 'S', at: cam(4.4, 0.3), build(M, g) { leanTo(M, g, 3.0, 1.5, 2.3); } },
  { name: 'a golden broom on show', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    plinth(M, g, 0.9, 0.5, M.stone);
    const b = group(g); b.position.set(0, 0.95, 0); b.rotation.z = -0.2;
    mesh(cylGeo(0.03, 0.03, 1.4, 8).translate(0, 0.9, 0), gold(M), b);
    mesh(new THREE.ConeGeometry(0.17, 0.45, 12).translate(0, 0.2, 0), gold(M), b);
    mesh(new THREE.TorusGeometry(0.06, 0.015, 5, 10).rotateX(Math.PI / 2).translate(0, 0.45, 0), mat(M, '#9b1f24'), b);
  } },
];

// ---- the diplomat: a document case and a sash, then a meeting place under a canopy ----
const DIPLOMAT = [
  { name: 'a document case', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, -0.27, 0.3, 0.08);
    mesh(cylGeo(0.045, 0.045, 0.4, 10), mat(M, '#5a1f3a'), g);
    for (const y of [-0.2, 0.2]) mesh(cylGeo(0.05, 0.05, 0.03, 10).translate(0, y, 0), gold(M), g);
  } },
  { name: 'a sash in the kingdom\'s colours', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0, 0.5, 0); g.rotation.z = 0.75;
    mesh(new THREE.TorusGeometry(0.3, 0.04, 4, 18).scale(0.85, 1.2, 0.95), cloth(M, KINGDOM_BLUE), g);
  } },
  { name: 'a chest of letters', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    mesh(boxGeo(0.7, 0.4, 0.45).translate(0, 0.2, 0), M.woodDark, g);
    mesh(boxGeo(0.72, 0.05, 0.47).rotateX(-0.9).translate(0, 0.55, -0.32), M.woodDark, g);
    for (let i = 0; i < 6; i++) mesh(cylGeo(0.025, 0.025, 0.3, 6).rotateZ(Math.PI / 2).translate(-0.2 + (i % 3) * 0.2, 0.42 + Math.floor(i / 3) * 0.05, -0.05 + (i % 2) * 0.1), mat(M, '#efe6d0'), g);
    mesh(new THREE.SphereGeometry(0.03, 6, 5).translate(0.1, 0.48, 0.05), mat(M, '#c0281e'), g);
  } },
  { name: 'the banners of two towns', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    flag(M, g, -0.35, 0, 2.2, KINGDOM_BLUE); flag(M, g, 0.35, 0, 2.2, '#3d7a4a');
  } },
  { name: 'a map on an easel', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    for (const s of [-1, 1]) mesh(cylGeo(0.02, 0.02, 1.6, 4).rotateZ(s * 0.15).translate(s * 0.25, 0.8, 0), M.woodDark, g);
    mesh(cylGeo(0.02, 0.02, 1.4, 4).rotateX(-0.35).translate(0, 0.7, -0.25), M.woodDark, g);
    const m = group(g); m.position.set(0, 1.15, 0.03); m.rotation.x = -0.12;
    mesh(boxGeo(0.8, 0.6, 0.01), mat(M, '#e8dcb8'), m);
    for (const [x, y, c] of [[-0.18, 0.05, '#3d7a4a'], [0.2, -0.08, '#6a8a3a'], [0.05, 0.15, '#5a8aa8']]) mesh(new THREE.CircleGeometry(0.14, 7).translate(x, y, 0.006), mat(M, c), m);
    mesh(boxGeo(0.005, 0.5, 0.002).translate(0.02, 0, 0.008), mat(M, '#c0281e'), m); // the border, agreed
  } },
  { name: 'a bench for guests', kind: 'S', at: cam(2.5, 0.7), build(M, g) { bench(M, g, 1.3, 0.45, cloth(M, '#5a1f3a')); } },
  { name: 'a clerk with a ledger', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const P = ctx.rig(M, '#4a4a5a'); g.add(P.root);
    const b = group(P.l.hand); mesh(boxGeo(0.25, 0.04, 0.32).translate(0, 0, 0.1), mat(M, '#6b4325'), b);
    const q = group(P.r.hand); mesh(boxGeo(0.01, 0.2, 0.04).translate(0, 0.08, 0), mat(M, '#efe6d0'), q);
    return (t) => { P.l.g.rotation.x = -1.1; P.r.g.rotation.x = -1.05 + 0.05 * Math.sin(t * 6); P.body.rotation.x = 0.1; };
  } },
  { name: 'a guest bringing a gift', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g, ctx) {
    const P = ctx.rig(M, '#3d7a4a'); g.add(P.root);
    const box = group(P.r.hand); mesh(boxGeo(0.22, 0.16, 0.18).translate(0, 0.05, 0.1), gold(M), box);
    return (t) => { P.r.g.rotation.x = -1.2; P.l.g.rotation.x = -1.2; P.body.rotation.x = 0.15 + 0.1 * Math.max(0, Math.sin(t * 0.8)); };
  } },
  { name: 'a canopy', kind: 'S', at: cam(4.4, 0.3), build(M, g) { canopy(M, g, 2.8, 1.4, 2.3, KINGDOM_BLUE, KINGDOM_GOLD); } },
  { name: 'a signed treaty in a frame', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    for (const s of [-1, 1]) mesh(cylGeo(0.025, 0.025, 1.7, 5).rotateZ(s * 0.12).translate(s * 0.4, 0.85, 0), M.woodDark, g);
    mesh(cylGeo(0.025, 0.025, 1.5, 5).rotateX(-0.35).translate(0, 0.75, -0.3), M.woodDark, g);
    const f = group(g); f.position.set(0, 1.35, 0.04); f.rotation.x = -0.1;
    mesh(boxGeo(0.95, 0.75, 0.05), gold(M), f);
    mesh(boxGeo(0.8, 0.6, 0.01).translate(0, 0, 0.03), mat(M, '#efe6d0'), f);
    for (let i = 0; i < 6; i++) mesh(boxGeo(0.55 - (i % 2) * 0.1, 0.012, 0.002).translate(-0.05, 0.2 - i * 0.06, 0.037), mat(M, '#3a3a3a'), f);
    for (const x of [-0.2, 0.2]) mesh(cylGeo(0.06, 0.06, 0.015, 10).rotateX(Math.PI / 2).translate(x, -0.2, 0.04), mat(M, '#c0281e'), f);
  } },
];

// ---- the judge: gavel and law book, then the town court's bench out of doors ----
const JUDGE = [
  { name: 'a gavel at the belt', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.27, 0.36, 0.12);
    mesh(cylGeo(0.015, 0.015, 0.22, 5).translate(0, -0.05, 0), M.woodDark, g);
    mesh(cylGeo(0.04, 0.04, 0.12, 8).rotateZ(Math.PI / 2).translate(0, 0.07, 0), M.woodDark, g);
  } },
  { name: 'a law book at the hip', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, -0.26, 0.38, 0.06);
    mesh(boxGeo(0.07, 0.3, 0.23), mat(M, '#5a1f24'), g);
    mesh(boxGeo(0.072, 0.27, 0.2).translate(0.002, 0, 0.01), mat(M, '#efe6d0'), g).scale.set(1, 1, 1);
    mesh(boxGeo(0.075, 0.05, 0.05).translate(0, 0.1, 0.1), gold(M), g);
  } },
  { name: 'a shelf of law books', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    shelf(M, g, 1.1, [0.4, 0.85, 1.3], 1.5);
    const C = ['#5a1f24', '#2d4f8e', '#3a2a1a', '#5a1f3a'];
    for (const y of [0.42, 0.87, 1.32]) for (let i = 0; i < 7; i++) mesh(boxGeo(0.1, 0.3 + 0.04 * Math.sin(i * 2 + y), 0.22).translate(-0.42 + i * 0.14, y + 0.15, 0), mat(M, C[(i + Math.round(y * 2)) % 4]), g);
  } },
  { name: 'a pair of scales', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    plinth(M, g, 0.8, 0.45, M.stone);
    mesh(cylGeo(0.02, 0.025, 0.55, 6).translate(0, 1.07, 0), brass(M), g);
    const beam = group(g); beam.position.set(0, 1.33, 0);
    mesh(boxGeo(0.6, 0.02, 0.02), brass(M), beam);
    for (const s of [-1, 1]) { mesh(cylGeo(0.003, 0.003, 0.22, 3).translate(s * 0.29, -0.11, 0), brass(M), beam); mesh(cylGeo(0.09, 0.07, 0.02, 10).translate(s * 0.29, -0.22, 0), brass(M), beam); }
    return (t) => { beam.rotation.z = 0.05 * Math.sin(t * 0.9); };
  } },
  { name: 'a bench for the witnesses', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) { bench(M, g, 1.3, 0.45); } },
  { name: 'a lectern with the town charter', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    mesh(boxGeo(0.4, 1.0, 0.35).translate(0, 0.5, 0), M.woodDark, g);
    mesh(boxGeo(0.5, 0.04, 0.42).rotateX(-0.35).translate(0, 1.05, 0), M.wood, g);
    mesh(boxGeo(0.42, 0.02, 0.32).rotateX(-0.35).translate(0, 1.08, 0.01), mat(M, '#efe6d0'), g);
    mesh(cylGeo(0.04, 0.04, 0.01, 10).rotateX(Math.PI / 2 - 0.35).translate(0.12, 1.06, 0.15), mat(M, '#c0281e'), g);
  } },
  { name: 'a clerk writing it all down', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    table(M, g, 0.7, 0.45, 0.72);
    mesh(boxGeo(0.4, 0.01, 0.3).translate(0, 0.76, 0), mat(M, '#efe6d0'), g);
    const P = ctx.rig(M, '#3a3a4a', { seated: true }); P.root.position.z = -0.45; g.add(P.root);
    stool(M, g, 0, -0.5, 0.45);
    return (t) => { P.r.g.rotation.x = -0.9 + 0.06 * Math.sin(t * 7); P.l.g.rotation.x = -0.75; P.body.rotation.x = 0.15; };
  } },
  { name: 'an usher with a staff', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g, ctx) {
    const P = ctx.rig(M, '#2d4f8e'); g.add(P.root);
    const s = group(P.r.hand); mesh(cylGeo(0.02, 0.02, 1.7, 5).translate(0, 0.4, 0), M.woodDark, s); mesh(new THREE.SphereGeometry(0.04, 8, 6).translate(0, 1.25, 0), brass(M), s);
    return () => { P.r.g.rotation.x = -0.3; };
  } },
  { name: 'a canopy over the bench', kind: 'S', at: cam(4.4, 0.3), build(M, g) { canopy(M, g, 2.8, 1.4, 2.3, '#5a1f24', KINGDOM_GOLD); } },
  { name: 'a carved bench of justice', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    mesh(boxGeo(1.6, 0.25, 0.8).translate(0, 0.12, 0), M.stone, g); // the dais
    mesh(boxGeo(1.4, 0.5, 0.55).translate(0, 0.5, 0), M.woodDark, g);
    mesh(boxGeo(1.4, 1.3, 0.1).translate(0, 1.15, -0.25), M.woodDark, g);
    for (const x of [-0.7, 0.7]) mesh(boxGeo(0.1, 0.7, 0.55).translate(x, 0.6, 0), M.wood, g);
    mesh(boxGeo(1.0, 0.7, 0.02).translate(0, 1.15, -0.19), mat(M, '#5a1f24'), g);
    for (let i = 0; i < 5; i++) mesh(new THREE.ConeGeometry(0.06, 0.18, 4).translate(-0.6 + i * 0.3, 1.9, -0.25), M.wood, g);
    mesh(new THREE.SphereGeometry(0.06, 8, 6).translate(0, 1.0, -0.17), gold(M), g); // a brass boss
  } },
];

// ---- the bailiff: keys and ledger, then the bailiff's post ----
const BAILIFF = [
  { name: 'a ring of keys', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, -0.27, 0.36, 0.1);
    mesh(new THREE.TorusGeometry(0.06, 0.01, 5, 12), M.iron, g);
    for (let i = 0; i < 4; i++) { const a = -1.9 + i * 0.35; mesh(boxGeo(0.015, 0.12, 0.01).rotateZ(a + Math.PI / 2).translate(0.09 * Math.cos(a), 0.09 * Math.sin(a), 0), M.iron, g); }
  } },
  { name: 'a ledger under the arm', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0.27, 0.52, 0.02);
    mesh(boxGeo(0.06, 0.32, 0.25), mat(M, '#3a2a1a'), g);
    mesh(boxGeo(0.062, 0.3, 0.22).translate(0.002, 0, 0.01), mat(M, '#efe6d0'), g);
  } },
  { name: 'a notice board', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    posts(M, g, [[-0.5, 0], [0.5, 0]], 1.9);
    mesh(boxGeo(1.1, 0.8, 0.05).translate(0, 1.35, 0), M.wood, g);
    mesh(boxGeo(1.3, 0.08, 0.3).rotateX(0.3).translate(0, 1.85, 0.03), M.roofTile, g);
    for (const [x, y] of [[-0.3, 1.5], [0.15, 1.45], [-0.1, 1.15], [0.3, 1.2]]) mesh(boxGeo(0.25, 0.3, 0.01).translate(x, y, 0.03), mat(M, '#efe6d0'), g);
  } },
  { name: 'a strongbox', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(boxGeo(0.6, 0.4, 0.4).translate(0, 0.2, 0), M.woodDark, g);
    for (const x of [-0.22, 0, 0.22]) mesh(boxGeo(0.04, 0.42, 0.42).translate(x, 0.2, 0), M.iron, g);
    mesh(boxGeo(0.1, 0.12, 0.03).translate(0, 0.28, 0.21), M.iron, g);
  } },
  { name: 'a hand bell on a post', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    posts(M, g, [[0, 0]], 1.6);
    mesh(boxGeo(0.35, 0.04, 0.04).translate(0.15, 1.55, 0), M.woodDark, g);
    const b = group(g); b.position.set(0.28, 1.53, 0);
    mesh(cylGeo(0.05, 0.1, 0.15, 10, 1, true).translate(0, -0.1, 0), brass(M), b);
    return (t) => { b.rotation.z = 0.15 * Math.sin(t * 1.6); };
  } },
  { name: 'a bench by the post', kind: 'S', at: cam(2.5, 0.7), build(M, g) { bench(M, g, 1.2, 0.45); } },
  { name: 'a clerk counting', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    table(M, g, 0.7, 0.45, 0.75);
    for (let i = 0; i < 4; i++) mesh(cylGeo(0.025, 0.025, 0.008 * (i + 2), 8).translate(-0.15 + i * 0.1, 0.79, 0.05), gold(M), g);
    const P = ctx.rig(M, '#4a4a3a'); P.root.position.z = -0.45; g.add(P.root);
    return (t) => { P.r.g.rotation.x = -0.8 + 0.06 * Math.sin(t * 4); P.l.g.rotation.x = -0.7; P.body.rotation.x = 0.15; };
  } },
  { name: 'a watchdog', kind: 'S', at: cam(1.0, 0.5, 1.0), build(M, g) {
    const d = dog(M, '#3a3020'); g.add(d.g);
    return (t) => { d.head.rotation.y = 0.4 * Math.sin(t * 0.6); d.tail.rotation.y = 0.3 * Math.sin(t * 5); };
  } },
  { name: 'a canopy', kind: 'S', at: cam(4.4, 0.3), build(M, g) { canopy(M, g, 2.8, 1.4, 2.3, KINGDOM_BLUE, '#efe6d0'); } },
  { name: 'a carved staff of office on a stand', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    plinth(M, g, 0.5, 0.5, M.stone);
    mesh(cylGeo(0.035, 0.04, 1.7, 8).translate(0, 1.35, 0), M.woodDark, g);
    for (let i = 0; i < 4; i++) mesh(new THREE.TorusGeometry(0.045, 0.012, 5, 10).rotateX(Math.PI / 2).translate(0, 0.8 + i * 0.35, 0), gold(M), g);
    mesh(new THREE.SphereGeometry(0.09, 10, 8).translate(0, 2.25, 0), gold(M), g);
    mesh(boxGeo(0.3, 0.25, 0.02).translate(0, 1.9, 0.05), cloth(M, KINGDOM_BLUE), g);
  } },
];

// ---- the prisoner (comic, by their own request): the comforts of his cell (frame 'cell', dungeon.js: the cell's
// floor centre, +x toward the bars where he leans, +z toward the stairs' far end; the plank bed along the back wall at
// x -0.92, the straw in the middle, the bucket by the bars. The camera looks in through the bars from across the corridor,
// toward -z: only the half by the bars and the wall at z -1.05 are in the shot, so the comforts stand there) ----
const PRISONER = [
  { name: 'a nightcap with a tassel', kind: 'W', wear(P, M) {
    onHat(P);
    mesh(new THREE.ConeGeometry(0.17, 0.42, 12).rotateX(-0.9).translate(0, 1.2, -0.12), mat(M, '#efe6d0'), P.hat).userData.level = 1;
    mesh(new THREE.SphereGeometry(0.045, 8, 6).translate(0, 1.2, -0.33), mat(M, '#c0281e'), P.hat).userData.level = 1;
    mesh(new THREE.TorusGeometry(0.16, 0.025, 5, 14).rotateX(Math.PI / 2).translate(0, 1.1, 0), mat(M, '#efe6d0'), P.hat).userData.level = 1;
  } },
  { name: 'a warm shawl', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0, 0.72, 0);
    mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 16).rotateX(Math.PI / 2).scale(1, 1, 0.85), cloth(M, '#6a4a8a'), g);
    mesh(boxGeo(0.12, 0.2, 0.04).rotateZ(0.2).translate(0.06, -0.1, 0.19), cloth(M, '#6a4a8a'), g);
  } },
  { name: 'a rug', kind: 'S', frame: 'cell', at: [0.4, -0.4, 0, 0.01], build(M, g) {
    mesh(boxGeo(1.0, 0.015, 0.75), mat(M, '#9b1f24'), g);
    mesh(boxGeo(0.8, 0.017, 0.55), mat(M, KINGDOM_GOLD), g);
    mesh(boxGeo(0.6, 0.019, 0.35), mat(M, '#2d4f8e'), g);
  } },
  { name: 'a potted plant', kind: 'S', frame: 'cell', at: [-1.0, -0.9, 0], build(M, g) {
    mesh(cylGeo(0.15, 0.11, 0.25, 10).translate(0, 0.13, 0), mat(M, '#a0522d'), g);
    for (let i = 0; i < 7; i++) mesh(new THREE.SphereGeometry(0.08, 6, 5).scale(0.6, 1.6, 0.6).rotateZ(0.5 * Math.sin(i * 2)).translate(0.08 * Math.cos(i * 0.9), 0.38 + 0.08 * (i % 3), 0.08 * Math.sin(i * 0.9)), mat(M, '#3d7a4a'), g);
  } },
  { name: 'a cat asleep on the rug', kind: 'S', frame: 'cell', at: [0.3, -0.35, 0.6, 0.03], build(M, g) {
    const c = cat(M, '#d08a3c', { lie: true }); g.add(c.g);
    return c.update;
  } },
  { name: 'an oil lamp on a bracket', kind: 'S', frame: 'cell', at: [0.55, -1.03, -Math.PI / 2, 1.6], build(M, g) {
    const light = new THREE.PointLight('#ffb05a', 5, 4.5, 1.2); light.position.set(0.18, 0.25, 0); g.add(light); // it lights the cell
    mesh(boxGeo(0.12, 0.03, 0.08).translate(0.06, 0, 0), M.iron, g);
    mesh(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.6, 1).translate(0.12, 0.05, 0), brass(M), g);
    const f = mesh(new THREE.ConeGeometry(0.025, 0.08, 6).translate(0.18, 0.1, 0), M.flame, g);
    return (t) => { f.scale.y = 1 + 0.25 * Math.sin(t * 9); };
  } },
  { name: 'an armchair', kind: 'S', frame: 'cell', at: [-0.45, -0.45, 0.8], build(M, g) {
    const red = cloth(M, '#6a1f3a');
    mesh(boxGeo(0.6, 0.15, 0.55).translate(0, 0.4, 0), red, g);
    mesh(boxGeo(0.6, 0.65, 0.12).translate(0, 0.75, -0.24), red, g);
    for (const s of [-1, 1]) mesh(boxGeo(0.1, 0.25, 0.55).translate(s * 0.3, 0.55, 0), red, g);
    for (const [x, z] of [[-0.25, -0.22], [0.25, -0.22], [-0.25, 0.22], [0.25, 0.22]]) mesh(cylGeo(0.03, 0.025, 0.33, 5).translate(x, 0.165, z), M.woodDark, g);
  } },
  { name: 'a tea set on a little table', kind: 'S', frame: 'cell', at: [0.25, -0.85, 0], build(M, g) {
    mesh(cylGeo(0.25, 0.25, 0.03, 14).translate(0, 0.45, 0), M.wood, g);
    mesh(cylGeo(0.03, 0.04, 0.45, 6).translate(0, 0.22, 0), M.woodDark, g);
    const w = mat(M, '#f4f0e8');
    mesh(new THREE.SphereGeometry(0.07, 10, 8).scale(1, 0.85, 1).translate(0, 0.53, 0), w, g);
    mesh(cylGeo(0.008, 0.012, 0.08, 5).rotateZ(-0.9).translate(0.09, 0.55, 0), w, g);
    for (const a of [1.5, 3.6]) { mesh(cylGeo(0.035, 0.03, 0.05, 8).translate(0.15 * Math.cos(a), 0.49, 0.15 * Math.sin(a)), w, g); mesh(cylGeo(0.05, 0.05, 0.006, 10).translate(0.15 * Math.cos(a), 0.467, 0.15 * Math.sin(a)), w, g); }
  } },
  { name: 'a painting of the sea', kind: 'S', frame: 'cell', at: [-0.3, -1.03, 0, 1.35], build(M, g) {
    mesh(boxGeo(0.7, 0.5, 0.04), gold(M), g);
    mesh(boxGeo(0.6, 0.2, 0.01).translate(0, 0.1, 0.022), mat(M, '#a8c8e0'), g);
    mesh(boxGeo(0.6, 0.2, 0.01).translate(0, -0.1, 0.022), mat(M, '#2d5f8e'), g);
    mesh(boxGeo(0.08, 0.06, 0.005).translate(0.05, 0.0, 0.03), mat(M, '#efe6d0'), g); // a little sail
  } },
  { name: 'a little chandelier of candles', kind: 'S', frame: 'cell', at: [0.2, -0.45, 0, 2.25], build(M, g) {
    mesh(cylGeo(0.005, 0.005, 0.6, 3).translate(0, 0.35, 0), M.iron, g);
    mesh(new THREE.TorusGeometry(0.28, 0.015, 5, 18).rotateX(Math.PI / 2), M.iron, g);
    const flames = [];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, x = 0.28 * Math.cos(a), z = 0.28 * Math.sin(a);
      mesh(cylGeo(0.018, 0.018, 0.1, 5).translate(x, 0.05, z), mat(M, '#f4efe4'), g);
      flames.push(mesh(new THREE.ConeGeometry(0.015, 0.05, 5).translate(x, 0.13, z), M.flame, g));
    }
    return (t) => flames.forEach((f, i) => { f.scale.y = 1 + 0.3 * Math.sin(t * 9 + i); });
  } },
];

/** Wave 5's ladders, second part (levels.js LADDERS). */
export const WAVE6 = { falconer: FALCONER, chimneysweep: CHIMNEYSWEEP, spy: SPY, messenger: MESSENGER, sweeper: SWEEPER, diplomat: DIPLOMAT,
  judge: JUDGE, bailiff: BAILIFF, prisoner: PRISONER };

/**
 * The scenes where each trade's set pieces stand (levels.js setsIn): never in the sweep's room, out in the square, at a
 * stranger's door, in the court or on the drill ground; the prisoner's are in his cell (dungeon.js), none in a work scene.
 */
export const SET_SCENES6 = {
  falconer: [null, 'meadow'], chimneysweep: [null], spy: [null], messenger: [null], sweeper: [null], diplomat: [null], judge: [null, 'study'],
  bailiff: [null], prisoner: [],
};

/** The scene of a purchase shot, by trade, best first (levels.js levelVariant). */
export const PREFER6 = { falconer: ['meadow'], judge: ['study'], prisoner: ['cell'] };
