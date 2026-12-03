// Trade levels, wave 5, first part (owner 2026-12-03, "Sì, wave 5"; docs/superpowers/specs/2026-12-02-trade-levels-design.md):
// the brewer, the miller, the sailor, the knight and the cavalier (one ladder), the bard, the apothecary, the potter, the
// cooper, the bell founder, the clockmaker and the physicist. The same kinds of piece as levels.js to levels4.js: worn (W,
// on the rig: the torso -0.09..0.81, the belt at 0.46, the head at 1.04, the hat group from 1.12, the arms from the
// shoulders at (±0.3, 0.8), a hand at P.r.hand) and set (S, frame 'work', laid out as the camera sees a croft shot,
// `cam(d, l, r)`). Where a trade already wears the spec's piece (the brewer's and the miller's aprons, the knight's
// tabard...) another piece takes its place. Medieval, nothing magic (the apothecary's still distils herbs, the physicist's
// pieces are weights, levers and pendulums), nobody hurt, no royal or noble insignia. The jobs folded into others
// (tiers.js MERGED: toolsmith, weaver, chronicler, warrior...) are never anyone's job: they show the trade they fold into.
import * as THREE from 'three';
import { cylGeo, boxGeo } from './kit.js';
import { mat, steel, brass, KINGDOM_BLUE, KINGDOM_GOLD, cam, mesh, group, dog, horse, donkey, hen, crate, barrel, posts, onHat, tagged } from './levelKit.js';
import { table, shelf, jar, sack, stripes, flag, worker } from './levels3.js';
import { awning, leanTo, signBoard, cat, child, stool, bench, plinth, cloth } from './levels4.js';

// ---- shared bits ----
const UP = new THREE.Vector3(0, 1, 0);
/** A rod from point p to point q (radius r) in g. */
const rod = (M, g, p, q, r, m) => {
  const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), d = B.clone().sub(A), len = d.length();
  const o = mesh(cylGeo(r, r, len, 6), m, g);
  o.quaternion.setFromUnitVectors(UP, d.normalize());
  o.position.copy(A).add(B).multiplyScalar(0.5);
  return o;
};
/** A worn group on the body at (x, y, z), level k. */
const onBody = (P, k, x, y, z) => { const g = tagged(group(P.body), k); g.position.set(x, y, z); return g; };
const copper = (M) => mat(M, '#b8683a', { metal: 0.75, rough: 0.35 });
const pot = (M, g, x, y, z, s, c) => { // a round-bellied pot or jar
  mesh(new THREE.SphereGeometry(0.16 * s, 12, 9).scale(1, 1.1, 1).translate(x, y + 0.17 * s, z), mat(M, c), g);
  mesh(cylGeo(0.08 * s, 0.1 * s, 0.1 * s, 10).translate(x, y + 0.36 * s, z), mat(M, c), g);
};
const roofSign = (M, g, w, text) => { leanTo(M, g, w, 1.5, 2.3); posts(M, g, [[w / 2 + 0.25, 0.7]], 2.4); signBoard(M, g, text, 0.9, 0.35, 2.05, 0.75); };

// ---- the brewer: paddle and tankard, then the brewhouse yard ----
const BREWER = [
  { name: 'a mash paddle on the back', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.05, 0.45, -0.27); g.rotation.z = 0.35;
    mesh(cylGeo(0.025, 0.025, 1.1, 6).translate(0, 0.25, 0), M.wood, g);
    mesh(boxGeo(0.16, 0.32, 0.03).translate(0, -0.38, 0), M.wood, g);
    for (const y of [-0.3, -0.4, -0.5]) mesh(boxGeo(0.1, 0.035, 0.04).translate(0, y, 0), M.woodDark, g);
  } },
  { name: 'a pewter tankard at the belt', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, -0.27, 0.36, 0.12);
    mesh(cylGeo(0.055, 0.06, 0.13, 10), mat(M, '#9aa0a6', { metal: 0.7, rough: 0.4 }), g);
    mesh(new THREE.TorusGeometry(0.035, 0.012, 5, 8, Math.PI).rotateZ(-Math.PI / 2).translate(-0.06, 0, 0), mat(M, '#9aa0a6', { metal: 0.7, rough: 0.4 }), g);
    mesh(cylGeo(0.05, 0.05, 0.02, 10).translate(0, 0.07, 0), mat(M, '#f2ead8'), g); // the froth
  } },
  { name: 'barrels stacked three high', kind: 'S', at: cam(1.5, 1.1), shop: [1.4, -0.45, 0], build(M, g) {
    for (const [x, y] of [[-0.3, 0], [0.3, 0], [0, 0.62]]) {
      mesh(cylGeo(0.3, 0.3, 0.62, 12).rotateX(Math.PI / 2).translate(x, y + 0.3, 0), M.woodDark, g);
      for (const z of [-0.2, 0.2]) mesh(new THREE.TorusGeometry(0.305, 0.015, 4, 16).translate(x, y + 0.3, z), M.iron, g);
    }
    for (const x of [-0.55, 0.55]) mesh(boxGeo(0.08, 0.08, 0.7).translate(x, 0.04, 0), M.wood, g); // the chocks
  } },
  { name: 'sacks of barley', kind: 'S', at: cam(1.1, -1.7, 0.3), shop: [1.95, 1.3, 0], build(M, g) {
    for (const [x, z, y] of [[-0.25, 0, 0], [0.2, 0.05, 0], [0, -0.05, 0.38]]) sack(M, g, x, y, z, 1.2, '#cdb682');
    for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.02, 4, 3).translate(-0.4 + i * 0.07, 0.02, 0.3), mat(M, '#d8c27a'), g);
  } },
  { name: 'a copper kettle on a fire', kind: 'S', at: cam(2.1, 1.6, 0.5), shop: [-1.45, -0.4, 0], build(M, g, ctx) {
    if (ctx?.shop) g.scale.setScalar(0.7);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; mesh(boxGeo(0.18, 0.14, 0.14).translate(0.42 * Math.cos(a), 0.07, 0.42 * Math.sin(a)), M.stone, g); }
    const fire = mesh(new THREE.ConeGeometry(0.22, 0.35, 8).translate(0, 0.25, 0), M.flame, g);
    mesh(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62).rotateX(Math.PI).translate(0, 0.78, 0), copper(M), g);
    mesh(new THREE.TorusGeometry(0.4, 0.03, 6, 18).rotateX(Math.PI / 2).translate(0, 0.78, 0), copper(M), g);
    for (const s of [-1, 1]) mesh(cylGeo(0.025, 0.025, 0.75, 5).translate(s * 0.48, 0.38, 0), M.iron, g);
    return (t) => { fire.scale.y = 1 + 0.3 * Math.sin(t * 8); };
  } },
  { name: 'a cooling trough', kind: 'S', at: cam(2.5, 0.7), shop: [-2.0, 0.5, Math.PI / 2], build(M, g, ctx) {
    if (ctx?.shop) g.scale.setScalar(0.7);
    mesh(boxGeo(1.3, 0.3, 0.55).translate(0, 0.45, 0), M.woodDark, g);
    mesh(boxGeo(1.2, 0.02, 0.45).translate(0, 0.59, 0), mat(M, '#8a5a24', { rough: 0.2 }), g); // the wort, amber
    for (const x of [-0.5, 0.5]) mesh(boxGeo(0.1, 0.3, 0.5).translate(x, 0.15, 0), M.wood, g);
  } },
  { name: 'a helper rolling a barrel', kind: 'S', at: cam(2.9, -2.1, 0.5), shop: [1.85, 0.4, -Math.PI / 2], build(M, g, ctx) {
    const P = ctx.rig(M, '#7a5a3a'); g.add(P.root);
    const b = group(g); b.position.set(0, 0.3, 0.55);
    mesh(cylGeo(0.28, 0.28, 0.6, 12).rotateZ(Math.PI / 2), M.woodDark, b);
    for (const x of [-0.2, 0.2]) mesh(new THREE.TorusGeometry(0.285, 0.015, 4, 16).rotateY(Math.PI / 2).translate(x, 0, 0), M.iron, b);
    return (t) => { const u = Math.sin(t * 1.2); P.root.position.z = 0.15 * u; b.position.z = 0.55 + 0.15 * u; b.rotation.x = 0.55 * u; P.r.g.rotation.x = P.l.g.rotation.x = -1.0; P.body.rotation.x = 0.35; };
  } },
  { name: 'a hop garden on poles', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    const leaf = mat(M, '#4f7a2e'), cone = mat(M, '#a8c25a');
    for (const x of [-0.5, 0, 0.5]) {
      mesh(cylGeo(0.03, 0.04, 2.4, 5).translate(x, 1.2, 0), M.woodDark, g);
      for (let i = 0; i < 7; i++) {
        const y = 0.3 + i * 0.3, a = i * 1.9;
        mesh(new THREE.SphereGeometry(0.1, 6, 5).scale(1, 0.8, 1).translate(x + 0.07 * Math.cos(a), y, 0.07 * Math.sin(a)), leaf, g);
        if (i % 2) mesh(new THREE.ConeGeometry(0.04, 0.09, 6).rotateX(Math.PI).translate(x + 0.1 * Math.cos(a + 1), y - 0.08, 0.1 * Math.sin(a + 1)), cone, g);
      }
    }
  } },
  { name: 'a roof with a hanging tankard sign', kind: 'S', at: cam(4.4, 0.3), shop: [0, 0.95, 0], build(M, g, ctx) {
    // at the shop front (shopfronts.js) only the sign, from a beam above the counter, clear of the brewer's head
    if (ctx?.shop) mesh(boxGeo(2.4, 0.06, 0.06).translate(0, 2.55, 0), M.woodDark, g);
    else leanTo(M, g, 3.0, 1.5, 2.3);
    const arm = group(g); arm.position.set(ctx?.shop ? 0.45 : 1.6, ctx?.shop ? 2.5 : 2.2, ctx?.shop ? 0 : 0.75);
    mesh(boxGeo(0.7, 0.05, 0.05).translate(-0.3, 0, 0), M.iron, arm);
    const sign = group(arm); sign.position.set(-0.45, -0.05, 0);
    mesh(cylGeo(0.13, 0.15, 0.32, 10).translate(0, -0.25, 0), mat(M, KINGDOM_GOLD, { metal: 0.6, rough: 0.4 }), sign);
    mesh(new THREE.TorusGeometry(0.08, 0.025, 5, 10, Math.PI).rotateZ(Math.PI / 2).translate(0.15, -0.25, 0), mat(M, KINGDOM_GOLD, { metal: 0.6, rough: 0.4 }), sign);
    mesh(cylGeo(0.005, 0.005, 0.12, 3).translate(0, -0.03, 0), M.iron, sign);
    return (t) => { sign.rotation.x = 0.12 * Math.sin(t * 1.4); };
  } },
  { name: 'a great barrel with a tap', kind: 'S', at: cam(3.4, 0.2), shop: [-1.95, 1.6, Math.PI / 2], build(M, g, ctx) {
    if (ctx?.shop) g.scale.setScalar(0.55);
    for (const x of [-0.6, 0.6]) mesh(boxGeo(0.15, 0.35, 1.4).translate(x, 0.17, 0), M.woodDark, g); // the cradle
    mesh(cylGeo(0.75, 0.75, 1.5, 18).rotateX(Math.PI / 2).translate(0, 1.05, 0), M.wood, g);
    for (const z of [-0.6, -0.2, 0.2, 0.6]) mesh(new THREE.TorusGeometry(0.76, 0.025, 5, 24).translate(0, 1.05, z), M.iron, g);
    mesh(cylGeo(0.6, 0.6, 0.03, 18).rotateX(Math.PI / 2).translate(0, 1.05, 0.76), M.woodDark, g);
    mesh(cylGeo(0.035, 0.035, 0.2, 6).rotateX(Math.PI / 2).translate(0, 0.55, 0.85), brass(M), g); // the tap
    mesh(cylGeo(0.02, 0.02, 0.1, 5).translate(0, 0.5, 0.94), brass(M), g);
    mesh(new THREE.CircleGeometry(0.3, 16).translate(0, 1.05, 0.78), mat(M, KINGDOM_BLUE), g);
  } },
];

// ---- the miller: scoop and neckerchief, then the mill yard ----
const MILLER = [
  { name: 'a flour scoop at the belt', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.27, 0.36, 0.12);
    mesh(cylGeo(0.07, 0.06, 0.12, 10, 1, true).rotateX(0.3), M.wood, g);
    mesh(cylGeo(0.015, 0.015, 0.14, 5).rotateX(0.3).translate(0, 0.1, -0.03), M.woodDark, g);
  } },
  { name: 'a red neckerchief', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0, 0.82, 0);
    mesh(new THREE.TorusGeometry(0.17, 0.045, 6, 14).rotateX(Math.PI / 2), mat(M, '#b03a2a'), g);
    mesh(new THREE.ConeGeometry(0.08, 0.16, 4).rotateX(Math.PI).translate(0, -0.08, 0.17), mat(M, '#b03a2a'), g);
  } },
  { name: 'a stack of flour sacks', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    for (const [x, y, z] of [[-0.35, 0, 0], [0.05, 0, 0.05], [0.42, 0, -0.05], [-0.15, 0.42, 0], [0.25, 0.42, 0]]) sack(M, g, x, y, z, 1.15, '#efe8da');
  } },
  { name: 'a sack cart', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(boxGeo(0.5, 0.05, 0.5).translate(0, 0.12, 0.1), M.wood, g);
    for (const s of [-1, 1]) { mesh(cylGeo(0.025, 0.025, 1.3, 5).rotateX(-0.25).translate(s * 0.22, 0.75, -0.05), M.woodDark, g); mesh(cylGeo(0.14, 0.14, 0.05, 10).rotateZ(Math.PI / 2).translate(s * 0.29, 0.14, -0.05), M.woodDark, g); }
    sack(M, g, 0, 0.15, 0.05, 1.1, '#efe8da');
  } },
  { name: 'a grain scale', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    posts(M, g, [[0, 0]], 1.6);
    const beam = group(g); beam.position.set(0, 1.55, 0);
    mesh(boxGeo(1.0, 0.05, 0.05), M.iron, beam);
    for (const s of [-1, 1]) { mesh(cylGeo(0.005, 0.005, 0.6, 3).translate(s * 0.48, -0.3, 0), M.iron, beam); mesh(cylGeo(0.18, 0.15, 0.06, 10).translate(s * 0.48, -0.62, 0), brass(M), beam); }
    sack(M, beam, -0.48, -0.6, 0, 0.6, '#efe8da');
    return (t) => { beam.rotation.z = 0.06 * Math.sin(t * 0.9); };
  } },
  { name: 'a sieve frame', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    for (const x of [-0.5, 0.5]) mesh(boxGeo(0.06, 0.8, 0.06).translate(x, 0.4, 0), M.woodDark, g);
    const s = group(g); s.position.set(0, 0.85, 0);
    mesh(new THREE.TorusGeometry(0.35, 0.04, 6, 16).rotateX(Math.PI / 2), M.wood, s);
    mesh(new THREE.CircleGeometry(0.34, 16).rotateX(-Math.PI / 2), mat(M, '#d9d2c0', { rough: 1 }), s);
    mesh(new THREE.ConeGeometry(0.3, 0.22, 12).translate(0, 0.11, 0), mat(M, '#f4efe4'), g); // a heap of flour
    return (t) => { s.position.x = 0.05 * Math.sin(t * 6); };
  } },
  { name: 'a donkey with sacks', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g) {
    const d = donkey(M); g.add(d.g);
    for (const s of [-1, 1]) sack(M, g, s * 0.3, 0.55, 0, 0.9, '#efe8da');
    return (t) => { d.head.rotation.x = 0.15 + 0.15 * Math.max(0, Math.sin(t * 0.7)); };
  } },
  { name: 'a hen pecking spilt grain', kind: 'S', at: cam(1.0, 0.4, 1.2), build(M, g) {
    const h = hen(M, '#f1ece0'); g.add(h.g);
    for (let i = 0; i < 8; i++) mesh(new THREE.SphereGeometry(0.015, 4, 3).translate(0.2 * Math.cos(i * 2.3), 0.01, 0.25 + 0.15 * Math.sin(i * 2.3)), mat(M, '#d8c27a'), g);
    return (t) => { h.head.rotation.x = Math.max(0, Math.sin(t * 3)) * 0.9; };
  } },
  { name: 'a roof over the mill yard', kind: 'S', at: cam(4.4, 0.3), build(M, g) { leanTo(M, g, 3.0, 1.5, 2.3); } },
  { name: 'a millstone on show', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    const s = group(g); s.position.set(0, 0.75, 0); s.rotation.x = Math.PI / 2;
    mesh(cylGeo(0.72, 0.72, 0.28, 20), M.stone, s);
    mesh(cylGeo(0.12, 0.12, 0.3, 10), M.woodDark, s);
    for (let i = 0; i < 8; i++) mesh(boxGeo(0.6, 0.29, 0.03).rotateY(i * Math.PI / 4).translate(0.36 * Math.cos(-i * Math.PI / 4), 0, 0.36 * Math.sin(-i * Math.PI / 4)), M.stoneDark ?? M.stone, s); // the furrows
    for (const x of [-0.25, 0.25]) mesh(boxGeo(0.12, 0.12, 0.5).translate(x, 0.06, 0), M.woodDark, g);
  } },
];

// ---- the sailor: knife and striped shirt, then the waterfront ----
const SAILOR = [
  { name: 'a knife on a lanyard', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.24, 0.42, 0.16);
    mesh(new THREE.TorusGeometry(0.1, 0.008, 4, 12, Math.PI).rotateZ(Math.PI).translate(-0.05, 0.25, 0), mat(M, '#efe6d0'), g);
    mesh(boxGeo(0.03, 0.1, 0.02).translate(0, 0.05, 0), M.woodDark, g);
    mesh(boxGeo(0.025, 0.12, 0.008).translate(0, -0.06, 0), steel(M), g);
  } },
  { name: 'a striped shirt', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0, 0, 0);
    for (let i = 0; i < 4; i++) { const y = 0.45 + i * 0.09; mesh(cylGeo(0.235 - i * 0.004, 0.24 - i * 0.004, 0.035, 14, 1, true).translate(0, y, 0), mat(M, '#2d4f8e'), g); }
  } },
  { name: 'coiled ropes', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    const rope = mat(M, '#c2a46a');
    for (const [x, z] of [[-0.3, 0], [0.35, 0.1]]) for (let i = 0; i < 4; i++) mesh(new THREE.TorusGeometry(0.28 - i * 0.04, 0.035, 5, 16).rotateX(Math.PI / 2).translate(x, 0.04 + i * 0.06, z), rope, g);
  } },
  { name: 'a sea chest', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(boxGeo(0.8, 0.45, 0.45).translate(0, 0.23, 0), mat(M, '#2d4f8e'), g);
    mesh(cylGeo(0.225, 0.225, 0.8, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0.45, 0), mat(M, '#2d4f8e'), g);
    for (const x of [-0.3, 0.3]) mesh(boxGeo(0.05, 0.7, 0.47).translate(x, 0.35, 0), brass(M), g);
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.06, 0.012, 4, 8).translate(s * 0.42, 0.3, 0), mat(M, '#c2a46a'), g);
  } },
  { name: 'a lantern on a post', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    posts(M, g, [[0, 0]], 2.0);
    mesh(boxGeo(0.4, 0.04, 0.04).translate(0.18, 1.95, 0), M.woodDark, g);
    const l = group(g); l.position.set(0.33, 1.78, 0);
    mesh(boxGeo(0.16, 0.22, 0.16), mat(M, '#f2c46a', { rough: 0.3 }), l);
    mesh(new THREE.ConeGeometry(0.13, 0.1, 4).rotateY(Math.PI / 4).translate(0, 0.16, 0), M.iron, l);
    return (t) => { l.rotation.z = 0.08 * Math.sin(t * 1.2); };
  } },
  { name: 'a capstan', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    mesh(cylGeo(0.22, 0.3, 0.9, 10).translate(0, 0.45, 0), M.woodDark, g);
    mesh(cylGeo(0.3, 0.3, 0.12, 10).translate(0, 0.9, 0), M.wood, g);
    const bars = group(g); bars.position.set(0, 0.92, 0);
    for (let i = 0; i < 4; i++) mesh(boxGeo(1.4, 0.05, 0.05).rotateY(i * Math.PI / 4), M.wood, bars);
    for (let i = 0; i < 3; i++) mesh(new THREE.TorusGeometry(0.27, 0.03, 4, 14).rotateX(Math.PI / 2).translate(0, 0.3 + i * 0.1, 0), mat(M, '#c2a46a'), g);
    return (t) => { bars.rotation.y = 0.1 * t; };
  } },
  { name: 'a gull on a post', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g) {
    posts(M, g, [[0, 0]], 1.2);
    const b = group(g); b.position.set(0, 1.22, 0);
    mesh(new THREE.SphereGeometry(0.11, 10, 8).scale(0.9, 0.8, 1.5).translate(0, 0.08, 0), mat(M, '#f4f2ee'), b);
    const head = group(b); head.position.set(0, 0.2, 0.12);
    mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(M, '#f4f2ee'), head);
    mesh(new THREE.ConeGeometry(0.02, 0.09, 5).rotateX(Math.PI / 2).translate(0, -0.01, 0.08), mat(M, '#e8b83a'), head);
    for (const s of [-1, 1]) mesh(boxGeo(0.02, 0.05, 0.22).translate(s * 0.1, 0.1, -0.03), mat(M, '#9aa0a8'), b);
    return (t) => { head.rotation.y = 0.6 * Math.sin(t * 0.8); };
  } },
  { name: "a ship's boy", kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g, ctx) {
    const P = child(M, g, ctx, '#2d4f8e', 0.72);
    const r = group(P.r.hand); mesh(new THREE.TorusGeometry(0.12, 0.03, 4, 12), mat(M, '#c2a46a'), r);
    return (t) => { P.r.g.rotation.x = -0.8 + 0.2 * Math.sin(t * 2); P.l.g.rotation.x = -0.6; };
  } },
  { name: 'a sail awning', kind: 'S', at: cam(4.4, 0.3), build(M, g) {
    posts(M, g, [[-1.4, -0.6], [1.4, -0.6]], 2.6); posts(M, g, [[-1.4, 0.7], [1.4, 0.7]], 2.1);
    const sail = group(g); sail.position.set(0, 2.4, 0.05); sail.rotation.x = 0.35;
    mesh(new THREE.PlaneGeometry(3.0, 1.5, 6, 3), Object.assign(mat(M, '#efe6d0', { rough: 0.95 }).clone(), { side: THREE.DoubleSide }), sail).rotation.x = -Math.PI / 2;
    mesh(boxGeo(3.0, 0.04, 0.04).translate(0, 0, 0.75), mat(M, '#c2a46a'), sail);
  } },
  { name: 'a ship in a bottle on a stand', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    plinth(M, g, 0.9, 0.6, M.woodDark);
    const b = group(g); b.position.set(0, 1.1, 0);
    mesh(new THREE.SphereGeometry(0.22, 14, 10).scale(1.9, 1, 1), Object.assign(mat(M, '#bcd8d0', { rough: 0.05 }).clone(), { transparent: true, opacity: 0.45 }), b);
    mesh(cylGeo(0.07, 0.07, 0.2, 10).rotateZ(Math.PI / 2).translate(0.48, 0, 0), Object.assign(mat(M, '#bcd8d0', { rough: 0.05 }).clone(), { transparent: true, opacity: 0.45 }), b);
    mesh(cylGeo(0.06, 0.06, 0.06, 8).rotateZ(Math.PI / 2).translate(0.6, 0, 0), M.wood, b);
    mesh(boxGeo(0.4, 0.07, 0.1).translate(0, -0.12, 0), M.woodDark, b); // the hull
    mesh(cylGeo(0.008, 0.008, 0.28, 4).translate(0, 0.03, 0), M.woodDark, b);
    mesh(boxGeo(0.16, 0.15, 0.005).translate(0, 0.06, 0), mat(M, '#f4efe4'), b);
  } },
];

// ---- the knight and the cavalier: shield and cloak, then the tilt yard ----
const KNIGHT = [
  { name: 'a shield on the back', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0, 0.42, -0.3);
    mesh(boxGeo(0.46, 0.55, 0.04), mat(M, KINGDOM_BLUE), g);
    mesh(new THREE.ConeGeometry(0.23, 0.22, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI).scale(1.4, 1, 0.2).translate(0, -0.38, 0), mat(M, KINGDOM_BLUE), g);
    mesh(boxGeo(0.07, 0.6, 0.05).translate(0, -0.05, -0.01), mat(M, KINGDOM_GOLD), g);
    mesh(boxGeo(0.4, 0.07, 0.05).translate(0, 0.05, -0.01), mat(M, KINGDOM_GOLD), g);
  } },
  { name: 'a red riding cloak', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0, 0, 0);
    mesh(new THREE.CylinderGeometry(0.26, 0.42, 0.95, 14, 1, true, Math.PI * 0.55, Math.PI * 0.9).translate(0, 0.35, -0.02), Object.assign(cloth(M, '#9b1f24').clone(), { side: THREE.DoubleSide }), g);
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.035, 6, 5).translate(s * 0.2, 0.8, 0.12), brass(M), g);
  } },
  { name: 'a weapon rack', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    posts(M, g, [[-0.6, 0], [0.6, 0]], 1.5);
    for (const y of [0.3, 1.35]) mesh(boxGeo(1.3, 0.06, 0.12).translate(0, y, 0), M.woodDark, g);
    for (let i = 0; i < 4; i++) { const x = -0.45 + i * 0.3; mesh(cylGeo(0.02, 0.02, 1.9, 5).translate(x, 1.0, 0.05), M.wood, g); mesh(new THREE.ConeGeometry(0.035, 0.18, 5).translate(x, 2.03, 0.05), steel(M), g); }
  } },
  { name: 'a shield stand', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(boxGeo(0.9, 0.08, 0.3).translate(0, 0.04, 0), M.woodDark, g);
    [[-0.25, '#9b1f24'], [0.25, KINGDOM_BLUE]].forEach(([x, c]) => {
      const s = group(g); s.position.set(x, 0.5, 0); s.rotation.x = -0.2;
      mesh(boxGeo(0.4, 0.5, 0.04), mat(M, c), s);
      mesh(new THREE.ConeGeometry(0.2, 0.2, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI).scale(1.4, 1, 0.2).translate(0, -0.35, 0), mat(M, c), s);
      mesh(new THREE.SphereGeometry(0.05, 8, 6).translate(0, 0, 0.03), mat(M, KINGDOM_GOLD), s);
    });
  } },
  { name: 'a straw practice target', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    for (const s of [-1, 1]) mesh(cylGeo(0.03, 0.03, 1.4, 5).rotateX(s * 0.35).translate(0, 0.65, s * 0.22), M.woodDark, g);
    mesh(cylGeo(0.45, 0.45, 0.2, 16).rotateX(Math.PI / 2).translate(0, 1.15, 0), M.hay, g);
    for (const [r, c] of [[0.35, '#efe6d0'], [0.24, '#9b1f24'], [0.12, KINGDOM_GOLD]]) mesh(new THREE.CircleGeometry(r, 16).translate(0, 1.15, 0.105), mat(M, c), g);
  } },
  { name: 'a banner of the kingdom', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    mesh(cylGeo(0.03, 0.035, 2.6, 6).translate(0, 1.3, 0), M.woodDark, g);
    const b = group(g); b.position.set(0, 2.45, 0.02);
    mesh(boxGeo(0.02, 0.9, 0.55).translate(0, -0.45, 0.3), mat(M, KINGDOM_BLUE), b);
    mesh(boxGeo(0.025, 0.25, 0.25).translate(0, -0.4, 0.3), mat(M, KINGDOM_GOLD), b);
    return (t) => { b.rotation.y = 0.2 * Math.sin(t * 1.1); };
  } },
  { name: 'a squire polishing a helm', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    stool(M, g, 0, -0.1);
    const P = child(M, g, ctx, '#6a4a8a', 0.8, { seated: true }); P.root.position.z = -0.1;
    const h = group(P.l.hand); mesh(new THREE.SphereGeometry(0.13, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), steel(M), h);
    return (t) => { P.l.g.rotation.x = -0.9; P.r.g.rotation.x = -0.9 + 0.15 * Math.sin(t * 5); P.r.g.rotation.z = -0.2 + 0.15 * Math.cos(t * 5); };
  } },
  { name: 'a warhorse', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g) {
    const h = horse(M, '#3a2a20'); g.add(h.g);
    const drape = Object.assign(cloth(M, KINGDOM_BLUE).clone(), { side: THREE.DoubleSide });
    mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 16, 1, true, Math.PI - 1.75, 3.5).rotateX(Math.PI / 2).translate(0, 1.2, -0.05), drape, g);
    return (t) => { h.head.rotation.x = 0.1 * Math.sin(t * 0.7); };
  } },
  { name: 'a striped pavilion', kind: 'S', at: cam(4.6, 0.2), build(M, g) {
    const n = 10, r = 1.3;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      mesh(new THREE.CylinderGeometry(r, r, 1.8, 3, 1, true, a0, (Math.PI * 2) / n).translate(0, 0.9, 0), Object.assign(cloth(M, i % 2 ? KINGDOM_BLUE : '#efe6d0').clone(), { side: THREE.DoubleSide }), g);
      mesh(new THREE.ConeGeometry(r + 0.05, 1.1, 3, 1, true, a0, (Math.PI * 2) / n).translate(0, 2.35, 0), Object.assign(cloth(M, i % 2 ? '#efe6d0' : KINGDOM_BLUE).clone(), { side: THREE.DoubleSide }), g);
    }
    flag(M, g, 0, 0, 3.4, '#9b1f24');
  } },
  { name: 'a suit of tournament armour on a stand', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    const s = steel(M);
    mesh(cylGeo(0.25, 0.3, 0.08, 10).translate(0, 0.04, 0), M.woodDark, g);
    mesh(cylGeo(0.03, 0.03, 1.5, 6).translate(0, 0.75, 0), M.woodDark, g);
    for (const x of [-0.1, 0.1]) mesh(cylGeo(0.07, 0.06, 0.7, 8).translate(x, 0.5, 0), s, g);
    mesh(cylGeo(0.24, 0.2, 0.55, 12).translate(0, 1.2, 0), s, g);
    mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.5, 1.1).translate(0, 1.47, 0), s, g); // the pauldrons
    mesh(cylGeo(0.13, 0.14, 0.3, 12).translate(0, 1.7, 0), s, g);
    mesh(new THREE.SphereGeometry(0.135, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.85, 0), s, g);
    mesh(boxGeo(0.2, 0.02, 0.02).translate(0, 1.72, 0.135), mat(M, '#1a1a1a'), g); // the visor slit
    mesh(new THREE.ConeGeometry(0.06, 0.3, 6).translate(0, 2.05, -0.03), mat(M, '#9b1f24'), g); // the plume
    mesh(boxGeo(0.06, 0.3, 0.02).translate(0, 1.2, 0.235), mat(M, KINGDOM_GOLD, { metal: 0.6, rough: 0.4 }), g);
  } },
];

// ---- the bard: feather and cape, then a little stage of his own ----
const BARD = [
  { name: 'a feather in the cap', kind: 'W', wear(P, M) {
    const g = tagged(group(P.hat), 1); g.position.set(0.1, 0.1, -0.05); g.rotation.set(-0.4, 0, -0.3);
    mesh(new THREE.SphereGeometry(0.04, 6, 5).scale(0.5, 4, 1).translate(0, 0.14, 0), mat(M, '#f0e6c8'), g);
    mesh(cylGeo(0.005, 0.005, 0.3, 3).translate(0, 0.14, 0), mat(M, '#c9b48a'), g);
  } },
  { name: 'a cape in two colours', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0, 0, 0);
    for (const [s, c] of [[0, '#d9b13b'], [1, '#2d4f8e']]) mesh(new THREE.CylinderGeometry(0.25, 0.36, 0.5, 8, 1, true, Math.PI * (0.55 + s * 0.45), Math.PI * 0.45).translate(0, 0.58, -0.01), Object.assign(cloth(M, c).clone(), { side: THREE.DoubleSide }), g);
  } },
  { name: 'a music stand', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    for (let i = 0; i < 3; i++) { const a = i * 2.1; mesh(cylGeo(0.015, 0.015, 0.4, 4).rotateZ(0.4).rotateY(a).translate(0.12 * Math.cos(a), 0.18, 0.12 * Math.sin(a)), M.woodDark, g); }
    mesh(cylGeo(0.02, 0.02, 1.0, 5).translate(0, 0.65, 0), M.woodDark, g);
    const p = group(g); p.position.set(0, 1.15, 0); p.rotation.x = -0.5;
    mesh(boxGeo(0.45, 0.32, 0.02), M.wood, p);
    mesh(boxGeo(0.4, 0.28, 0.005).translate(0, 0, 0.012), mat(M, '#efe6d0'), p);
    for (let i = 0; i < 5; i++) mesh(boxGeo(0.34, 0.006, 0.002).translate(0, -0.1 + i * 0.05, 0.016), mat(M, '#2a2a30'), p);
  } },
  { name: 'a drum', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(cylGeo(0.3, 0.3, 0.45, 14).translate(0, 0.23, 0), mat(M, '#9b1f24'), g);
    mesh(cylGeo(0.3, 0.3, 0.01, 14).translate(0, 0.46, 0), mat(M, '#efe6d0'), g);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; mesh(cylGeo(0.006, 0.006, 0.5, 3).rotateX(i % 2 ? 0.5 : -0.5).translate(0.3 * Math.cos(a), 0.23, 0.3 * Math.sin(a)), mat(M, '#efe6d0'), g); }
    for (const x of [-0.1, 0.1]) mesh(cylGeo(0.012, 0.012, 0.35, 4).rotateZ(Math.PI / 2 - 0.2).translate(x, 0.49, 0.05), M.wood, g);
  } },
  { name: 'a hat for coins', kind: 'S', at: cam(0.9, 0.6, 0.4), build(M, g) {
    mesh(cylGeo(0.2, 0.2, 0.02, 14).translate(0, 0.01, 0), mat(M, '#6a2a3a'), g);
    mesh(cylGeo(0.13, 0.14, 0.12, 14, 1, true).translate(0, 0.07, 0), mat(M, '#6a2a3a'), g);
    for (let i = 0; i < 6; i++) mesh(cylGeo(0.025, 0.025, 0.008, 8).translate(0.06 * Math.cos(i * 2.4), 0.02 + i * 0.006, 0.06 * Math.sin(i * 2.4)), mat(M, KINGDOM_GOLD, { metal: 0.7, rough: 0.3 }), g);
  } },
  { name: 'a lantern on a pole', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    posts(M, g, [[0, 0]], 1.9);
    const l = group(g); l.position.set(0, 2.0, 0);
    mesh(boxGeo(0.18, 0.24, 0.18), mat(M, '#f2c46a', { rough: 0.3 }), l);
    mesh(new THREE.ConeGeometry(0.15, 0.12, 4).rotateY(Math.PI / 4).translate(0, 0.18, 0), M.iron, l);
  } },
  { name: 'a child dancing', kind: 'S', at: cam(2.5, 0.7), build(M, g, ctx) {
    const P = child(M, g, ctx, '#d9782a', 0.7);
    return (t) => { P.root.rotation.y = t * 2.2; P.root.position.y = 0.06 * Math.abs(Math.sin(t * 4.4)); P.r.g.rotation.z = -2.4; P.l.g.rotation.z = 2.4; };
  } },
  { name: 'a dog howling along', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g) {
    const d = dog(M, '#c9a878'); g.add(d.g);
    return (t) => { d.head.rotation.x = -0.6 - 0.15 * Math.max(0, Math.sin(t * 2)); d.tail.rotation.y = 0.5 * Math.sin(t * 8); };
  } },
  { name: 'a little stage with a curtain', kind: 'S', at: cam(4.4, 0.3), build(M, g) {
    mesh(boxGeo(3.0, 0.4, 1.4).translate(0, 0.2, 0), M.wood, g);
    posts(M, g, [[-1.45, -0.6], [1.45, -0.6]], 2.6);
    mesh(boxGeo(3.0, 0.1, 0.1).translate(0, 2.55, -0.6), M.woodDark, g);
    for (const s of [-1, 1]) mesh(boxGeo(0.7, 2.1, 0.06).translate(s * 1.1, 1.5, -0.55), cloth(M, '#9b1f24'), g);
    stripes(M, g, 3.0, 0.3, 2.35, -0.52, KINGDOM_GOLD, '#9b1f24', 8);
  } },
  { name: 'a harp', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    plinth(M, g, 0.25, 0.7, M.woodDark);
    const h = group(g); h.position.set(0, 0.25, 0);
    const gold = mat(M, KINGDOM_GOLD, { metal: 0.6, rough: 0.35 });
    rod(M, h, [-0.3, 0, 0], [-0.3, 1.5, 0], 0.05, gold); // the pillar
    rod(M, h, [-0.3, 1.5, 0], [0.35, 1.1, 0], 0.04, gold); // the neck
    rod(M, h, [0.35, 1.1, 0], [0.1, 0.05, 0], 0.07, M.wood); // the soundbox
    for (let i = 0; i < 8; i++) { const u = (i + 1) / 9; rod(M, h, [-0.3 + 0.65 * u, 1.5 - 0.4 * u, 0], [-0.3 + 0.4 * u, 0.05 + 0.0 * u, 0], 0.004, mat(M, '#f0e6c8')); }
  } },
];

// ---- the apothecary: pestle and satchel, then the herb garden and the still ----
const APOTHECARY = [
  { name: 'a pestle at the belt', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.27, 0.34, 0.12); g.rotation.z = 0.25;
    mesh(cylGeo(0.02, 0.035, 0.18, 8), M.stone, g);
    mesh(new THREE.SphereGeometry(0.04, 8, 6).translate(0, -0.09, 0), M.stone, g);
  } },
  { name: 'a satchel of herbs', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, -0.24, 0.36, 0.1);
    mesh(boxGeo(0.08, 0.2, 0.22), mat(M, '#6b4325'), g);
    for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.04, 6, 5).scale(1, 1.6, 1).translate(0, 0.13, -0.07 + i * 0.05), mat(M, i % 2 ? '#4f7a2e' : '#7a9a4a'), g);
    mesh(new THREE.TorusGeometry(0.26, 0.012, 4, 16, Math.PI).rotateZ(-0.6).translate(0.12, 0.24, 0), mat(M, '#6b4325'), g);
  } },
  { name: 'shelves of jars', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    shelf(M, g, 1.2, [0.35, 0.8, 1.25], 1.5);
    const C = ['#3a6a8a', '#8a3a2a', '#d9c9a8', '#4f7a2e', '#6a4a8a'];
    for (const y of [0.37, 0.82, 1.27]) for (let i = 0; i < 5; i++) jar(M, g, -0.48 + i * 0.24, y, 0, C[(i + Math.round(y * 3)) % 5]);
  } },
  { name: 'herbs drying on a line', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    posts(M, g, [[-0.6, 0], [0.6, 0]], 1.6);
    mesh(cylGeo(0.006, 0.006, 1.2, 3).rotateZ(Math.PI / 2).translate(0, 1.55, 0), mat(M, '#c2a46a'), g);
    for (let i = 0; i < 6; i++) mesh(new THREE.ConeGeometry(0.07, 0.3, 6).rotateX(Math.PI).translate(-0.5 + i * 0.2, 1.38, 0), mat(M, ['#4f7a2e', '#7a9a4a', '#8a6a9a'][i % 3]), g);
  } },
  { name: 'a copper still', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    mesh(cylGeo(0.3, 0.3, 0.3, 10).translate(0, 0.15, 0), M.stone, g);
    const fire = mesh(new THREE.ConeGeometry(0.12, 0.2, 6).translate(0, 0.38, 0.2), M.flame, g);
    mesh(new THREE.SphereGeometry(0.26, 12, 10).scale(1, 0.85, 1).translate(0, 0.55, 0), copper(M), g);
    mesh(cylGeo(0.06, 0.1, 0.3, 8).translate(0, 0.85, 0), copper(M), g);
    rod(M, g, [0, 1.0, 0], [0.55, 0.65, 0], 0.025, copper(M));
    mesh(cylGeo(0.06, 0.07, 0.15, 8).translate(0.58, 0.07, 0), mat(M, '#9fc3b0', { rough: 0.1 }), g);
    return (t) => { fire.scale.y = 1 + 0.25 * Math.sin(t * 9); };
  } },
  { name: 'a bench of mortars', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    table(M, g, 1.2, 0.5, 0.75);
    for (const x of [-0.35, 0.05, 0.4]) { mesh(cylGeo(0.09, 0.07, 0.12, 10).translate(x, 0.84, 0), M.stone, g); mesh(cylGeo(0.015, 0.02, 0.18, 5).rotateZ(0.4).translate(x + 0.03, 0.93, 0), M.stone, g); }
    for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.05, 6, 5).scale(1.6, 0.5, 1).translate(-0.15 + i * 0.12, 0.8, 0.15), mat(M, '#7a9a4a'), g);
  } },
  { name: 'an apprentice grinding herbs', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    table(M, g, 0.7, 0.45, 0.75); mesh(cylGeo(0.09, 0.07, 0.12, 10).translate(0, 0.84, 0.05), M.stone, g);
    const P = ctx.rig(M, '#4f7a6a'); P.root.position.z = -0.45; g.add(P.root);
    return (t) => { const a = t * 4; P.r.g.rotation.x = -0.75 + 0.08 * Math.sin(a); P.r.g.rotation.z = -0.1 * Math.cos(a); P.l.g.rotation.x = -0.6; P.body.rotation.x = 0.15; };
  } },
  { name: 'a cat among the pots', kind: 'S', at: cam(1.2, 0.5, 0.8), crowd: false, build(M, g) {
    const c = cat(M, '#5a5a62'); g.add(c.g);
    return c.update;
  } },
  { name: 'a stall roof', kind: 'S', at: cam(4.4, 0.3), build(M, g) { awning(M, g, 3.0, 1.4, 2.2, '#4f7a2e', '#efe6d0'); } },
  { name: 'a cabinet of a hundred jars', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    mesh(boxGeo(1.5, 1.9, 0.45).translate(0, 0.95, -0.1), M.woodDark, g);
    const C = ['#3a6a8a', '#8a3a2a', '#d9c9a8', '#4f7a2e', '#6a4a8a', KINGDOM_GOLD];
    for (let r = 0; r < 5; r++) {
      mesh(boxGeo(1.4, 0.03, 0.35).translate(0, 0.15 + r * 0.36, 0.07), M.wood, g);
      for (let i = 0; i < 7; i++) jar(M, g, -0.6 + i * 0.2, 0.17 + r * 0.36, 0.08, C[(i * 3 + r) % 6]);
    }
    mesh(boxGeo(1.6, 0.12, 0.5).translate(0, 1.95, -0.1), M.wood, g);
  } },
];

// ---- the potter: wire and neckerchief, then the kiln yard ----
const POTTER = [
  { name: 'a cutting wire at the belt', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.27, 0.4, 0.12);
    for (const y of [0, -0.16]) mesh(cylGeo(0.015, 0.015, 0.07, 5).rotateX(Math.PI / 2).translate(0, y, 0), M.wood, g);
    mesh(cylGeo(0.003, 0.003, 0.16, 3).translate(0, -0.08, 0), steel(M), g);
  } },
  { name: 'a blue neckerchief', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0, 0.82, 0);
    mesh(new THREE.TorusGeometry(0.17, 0.045, 6, 14).rotateX(Math.PI / 2), mat(M, '#2d4f8e'), g);
    mesh(new THREE.ConeGeometry(0.08, 0.16, 4).rotateX(Math.PI).translate(0, -0.08, 0.17), mat(M, '#2d4f8e'), g);
  } },
  { name: 'a shelf of pots', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    shelf(M, g, 1.2, [0.4, 0.95], 1.3);
    for (const y of [0.42, 0.97]) for (let i = 0; i < 4; i++) pot(M, g, -0.42 + i * 0.28, y, 0, 0.7, i % 2 ? '#b8683a' : '#a04a2a');
  } },
  { name: 'a kiln', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(new THREE.SphereGeometry(0.6, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.3, 1), mat(M, '#a0522d'), g);
    mesh(cylGeo(0.1, 0.12, 0.4, 8).translate(0, 0.9, 0), mat(M, '#8a4a2a'), g);
    mesh(boxGeo(0.3, 0.3, 0.1).translate(0, 0.2, 0.56), mat(M, '#1a1210'), g);
    const glow = mesh(boxGeo(0.22, 0.12, 0.02).translate(0, 0.12, 0.62), M.ember ?? M.flame, g);
    return (t) => { glow.scale.y = 1 + 0.3 * Math.sin(t * 5); };
  } },
  { name: 'a stack of bowls', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    table(M, g, 0.9, 0.5, 0.7);
    for (const x of [-0.25, 0.25]) for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.14, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(x, 0.88 + i * 0.05, 0), mat(M, i % 2 ? '#c27a4a' : '#d9c9a8'), g);
  } },
  { name: 'a basket of clay', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    mesh(cylGeo(0.3, 0.24, 0.35, 12, 1, true).translate(0, 0.18, 0), M.hay, g);
    for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.12, 8, 6).scale(1, 0.8, 1).translate(0.12 * Math.cos(i * 1.3), 0.33, 0.12 * Math.sin(i * 1.3)), M.clay ?? mat(M, '#a0603a'), g);
  } },
  { name: 'an apprentice painting jugs', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    stool(M, g, 0, -0.35);
    const P = ctx.rig(M, '#8a6a4a', { seated: true }); P.root.position.z = -0.35; g.add(P.root);
    pot(M, g, 0, 0.0, 0.25, 1.2, '#d9c9a8');
    const b = group(P.r.hand); mesh(cylGeo(0.008, 0.008, 0.2, 4).translate(0, 0.08, 0), M.wood, b);
    return (t) => { P.r.g.rotation.x = -1.0 + 0.1 * Math.sin(t * 3); P.l.g.rotation.x = -0.8; P.body.rotation.x = 0.2; };
  } },
  { name: 'a donkey with jars', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g) {
    const d = donkey(M); g.add(d.g);
    for (const s of [-1, 1]) pot(M, g, s * 0.3, 0.45, 0, 0.9, '#b8683a');
    return (t) => { d.head.rotation.x = 0.1 + 0.15 * Math.max(0, Math.sin(t * 0.6)); };
  } },
  { name: 'a stall roof', kind: 'S', at: cam(4.4, 0.3), build(M, g) { awning(M, g, 3.0, 1.4, 2.2, '#b8683a', '#efe6d0'); } },
  { name: 'a great painted jar', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    plinth(M, g, 0.4, 0.8, M.stone);
    const j = group(g); j.position.set(0, 0.4, 0);
    mesh(new THREE.SphereGeometry(0.5, 18, 14).scale(1, 1.25, 1).translate(0, 0.62, 0), mat(M, '#efe2c8'), j);
    mesh(cylGeo(0.22, 0.3, 0.3, 16).translate(0, 1.3, 0), mat(M, '#efe2c8'), j);
    for (const [y, r, c] of [[0.35, 0.44, KINGDOM_BLUE], [0.62, 0.505, '#b8683a'], [0.9, 0.44, KINGDOM_BLUE]]) mesh(cylGeo(r, r, 0.06, 18, 1, true).translate(0, y, 0), mat(M, c), j);
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.13, 0.03, 6, 10, Math.PI).rotateZ(s * -Math.PI / 2).translate(s * 0.3, 1.25, 0), mat(M, '#efe2c8'), j);
  } },
];

// ---- the cooper: drawknife and jerkin, then the cooperage yard ----
const COOPER = [
  { name: 'a drawknife at the belt', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.26, 0.38, 0.13);
    mesh(boxGeo(0.25, 0.04, 0.01), steel(M), g);
    for (const s of [-1, 1]) mesh(cylGeo(0.018, 0.018, 0.1, 5).translate(s * 0.14, 0.05, 0), M.wood, g);
  } },
  { name: 'a leather jerkin', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0, 0, 0);
    mesh(cylGeo(0.22, 0.29, 0.55, 12, 1, true, Math.PI * 0.6, Math.PI * 1.8).translate(0, 0.5, 0), mat(M, '#5a3a22'), g);
  } },
  { name: 'a stack of staves', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    for (let i = 0; i < 9; i++) mesh(boxGeo(0.1, 0.03, 1.1).rotateX(0.05 * Math.sin(i)).translate(-0.4 + (i % 5) * 0.2, 0.04 + Math.floor(i / 5) * 0.05, 0), M.wood, g);
    for (let i = 0; i < 6; i++) mesh(boxGeo(0.1, 1.0, 0.03).rotateZ(0.12 * (i - 2.5)).translate(-0.25 + i * 0.1, 0.5, -0.35), M.wood, g);
  } },
  { name: 'iron hoops on a peg', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    posts(M, g, [[0, 0]], 1.5);
    mesh(cylGeo(0.03, 0.03, 0.4, 5).rotateX(Math.PI / 2).translate(0, 1.3, 0.2), M.woodDark, g);
    for (let i = 0; i < 4; i++) mesh(new THREE.TorusGeometry(0.3 - i * 0.03, 0.018, 4, 18).translate(0, 1.0, 0.1 + i * 0.06), M.iron, g);
  } },
  { name: 'a shaving horse', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    mesh(boxGeo(0.3, 0.08, 1.4).rotateX(0.12).translate(0, 0.55, 0), M.wood, g);
    for (const [x, z] of [[-0.12, -0.6], [0.12, -0.6], [-0.12, 0.6], [0.12, 0.6]]) mesh(cylGeo(0.03, 0.035, 0.6, 5).translate(x, 0.3, z), M.woodDark, g);
    mesh(boxGeo(0.25, 0.4, 0.06).translate(0, 0.85, 0.35), M.woodDark, g);
    mesh(boxGeo(0.08, 0.04, 0.6).translate(0, 0.66, 0.45), M.wood, g);
  } },
  { name: 'a fire basket for bending staves', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    for (let i = 0; i < 3; i++) { const a = i * 2.1; mesh(cylGeo(0.02, 0.02, 0.5, 4).translate(0.2 * Math.cos(a), 0.25, 0.2 * Math.sin(a)), M.iron, g); }
    mesh(cylGeo(0.25, 0.15, 0.2, 8, 1, true).translate(0, 0.55, 0), M.iron, g);
    const f = mesh(new THREE.ConeGeometry(0.18, 0.35, 7).translate(0, 0.75, 0), M.flame, g);
    return (t) => { f.scale.y = 1 + 0.3 * Math.sin(t * 9); };
  } },
  { name: 'an apprentice hammering hoops', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    barrel(M, g, 0, 0.45);
    const P = ctx.rig(M, '#6a5a3a'); g.add(P.root);
    const m = group(P.r.hand); mesh(cylGeo(0.015, 0.015, 0.3, 5).translate(0, 0.1, 0), M.wood, m); mesh(boxGeo(0.08, 0.08, 0.12).translate(0, 0.25, 0), M.woodDark, m);
    return (t) => { const u = (t * 1.3) % 1; P.r.g.rotation.x = -1.9 + 1.0 * (u < 0.3 ? u / 0.3 : 1 - (u - 0.3) / 0.7); P.l.g.rotation.x = -0.8; P.body.rotation.x = 0.2; };
  } },
  { name: 'a cat asleep on a barrel', kind: 'S', at: cam(3.3, -1.5, -0.3), build(M, g) {
    barrel(M, g, 0, 0);
    const c = cat(M, '#d08a3c', { lie: true }); c.g.position.y = 0.7; g.add(c.g);
    return c.update;
  } },
  { name: 'a workshop roof', kind: 'S', at: cam(4.4, 0.3), build(M, g) { roofSign(M, g, 3.0, 'COOPER'); } },
  { name: 'a great wine tun', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    for (const x of [-0.55, 0.55]) mesh(boxGeo(0.15, 0.3, 1.2).translate(x, 0.15, 0), M.woodDark, g);
    const t = group(g); t.position.set(0, 0.95, 0); t.rotation.x = Math.PI / 2;
    mesh(new THREE.SphereGeometry(0.7, 18, 12).scale(1, 1.15, 1), M.wood, t);
    for (const y of [-0.55, -0.25, 0.25, 0.55]) mesh(new THREE.TorusGeometry(0.7 * Math.sqrt(1 - (y / 0.8) ** 2) + 0.01, 0.025, 5, 24).rotateX(Math.PI / 2).translate(0, y, 0), M.iron, t);
    mesh(new THREE.CircleGeometry(0.25, 16).translate(0, 0.95, 0.73), mat(M, KINGDOM_GOLD), g);
  } },
];

// ---- the bell founder: tongs and gloves, then the foundry yard ----
const BELLFOUNDER = [
  { name: 'tongs at the belt', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.27, 0.38, 0.1); g.rotation.z = 0.15;
    for (const s of [-1, 1]) mesh(boxGeo(0.02, 0.4, 0.02).rotateZ(s * 0.06).translate(s * 0.02, -0.1, 0), M.iron, g);
  } },
  { name: 'heavy leather gloves', kind: 'W', wear(P, M) {
    for (const s of ['r', 'l']) { const g = tagged(group(P[s].hand), 2); mesh(cylGeo(0.07, 0.06, 0.14, 8).translate(0, 0.06, 0), mat(M, '#5a3a22'), g); }
  } },
  { name: 'a casting pit with a mould', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    mesh(cylGeo(0.7, 0.7, 0.1, 16).translate(0, 0.05, 0), mat(M, '#3a2a20'), g);
    mesh(new THREE.SphereGeometry(0.45, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.5, 1).translate(0, 0.05, 0), mat(M, '#8a6a4a'), g);
    mesh(cylGeo(0.06, 0.06, 0.1, 8).translate(0, 0.72, 0), M.woodDark, g);
  } },
  { name: 'a stack of copper ingots', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) mesh(boxGeo(0.12, 0.08, 0.35).rotateY(r % 2 ? Math.PI / 2 : 0).translate(-0.2 + i * 0.14 + r * 0.07, 0.04 + r * 0.08, 0), copper(M), g);
  } },
  { name: 'hand bells on a rail', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    posts(M, g, [[-0.6, 0], [0.6, 0]], 1.4);
    mesh(boxGeo(1.3, 0.05, 0.05).translate(0, 1.35, 0), M.woodDark, g);
    const bells = [0.08, 0.1, 0.12, 0.14, 0.16].map((r, i) => {
      const b = group(g); b.position.set(-0.45 + i * 0.22, 1.33, 0);
      mesh(cylGeo(r * 0.5, r, r * 1.6, 12, 1, true).translate(0, -r * 0.8 - 0.05, 0), brass(M), b);
      mesh(new THREE.SphereGeometry(r * 0.5, 8, 6).translate(0, -0.05, 0), brass(M), b);
      return b;
    });
    return (t) => bells.forEach((b, i) => { b.rotation.z = 0.12 * Math.sin(t * 2 + i); });
  } },
  { name: 'a great bellows', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    const b = group(g); b.position.set(0, 0.5, 0);
    mesh(boxGeo(0.7, 0.04, 0.5), M.wood, b);
    const top = group(b); top.position.set(-0.3, 0, 0);
    mesh(boxGeo(0.7, 0.04, 0.5).translate(0.35, 0.02, 0), M.wood, top);
    mesh(new THREE.ConeGeometry(0.12, 0.6, 6, 1, true).rotateZ(-Math.PI / 2).translate(0.15, 0.08, 0), mat(M, '#5a3a22'), b);
    mesh(cylGeo(0.03, 0.04, 0.3, 6).rotateZ(Math.PI / 2).translate(0.5, 0, 0), M.iron, b);
    for (const x of [-0.25, 0.25]) mesh(boxGeo(0.06, 0.5, 0.06).translate(x, -0.25, 0), M.woodDark, b);
    return (t) => { top.rotation.z = 0.15 + 0.12 * Math.sin(t * 2); };
  } },
  { name: 'an apprentice at the bellows', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const P = ctx.rig(M, '#6a4a3a'); g.add(P.root);
    mesh(cylGeo(0.02, 0.02, 0.9, 5).translate(0.25, 0.9, 0.45), M.woodDark, g);
    return (t) => { const u = Math.sin(t * 2); P.r.g.rotation.x = -1.4 + 0.4 * u; P.l.g.rotation.x = -1.4 + 0.4 * u; P.body.rotation.x = 0.1 + 0.1 * u; };
  } },
  { name: 'a dog by the warm pit', kind: 'S', at: cam(1.0, 0.5, 1.0), crowd: false, build(M, g) {
    const d = dog(M, '#3a3a3a'); g.add(d.g);
    return (t) => { d.head.rotation.x = 0.1 * Math.sin(t * 0.7); d.tail.rotation.y = 0.3 * Math.sin(t * 4); };
  } },
  { name: 'a foundry roof', kind: 'S', at: cam(4.4, 0.3), build(M, g) { roofSign(M, g, 3.0, 'BELLS'); } },
  { name: 'a great bell on a frame', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    posts(M, g, [[-0.85, 0], [0.85, 0]], 2.4);
    mesh(boxGeo(2.0, 0.15, 0.15).translate(0, 2.35, 0), M.woodDark, g);
    const b = group(g); b.position.set(0, 2.25, 0);
    mesh(cylGeo(0.3, 0.65, 1.0, 20, 1, true).translate(0, -0.6, 0), mat(M, '#b08d3a', { metal: 0.8, rough: 0.3 }), b);
    mesh(new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, -0.1, 0), mat(M, '#b08d3a', { metal: 0.8, rough: 0.3 }), b);
    mesh(new THREE.TorusGeometry(0.66, 0.04, 6, 24).rotateX(Math.PI / 2).translate(0, -1.08, 0), mat(M, '#b08d3a', { metal: 0.8, rough: 0.3 }), b);
    mesh(new THREE.SphereGeometry(0.1, 8, 6).translate(0, -1.0, 0), M.iron, b);
    return (t) => { b.rotation.z = 0.04 * Math.sin(t * 0.9); };
  } },
];

// ---- the clockmaker: key and waistcoat, then the workshop of moving things ----
const CLOCKMAKER = [
  { name: 'a winding key on a chain', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.12, 0.5, 0.22);
    mesh(new THREE.TorusGeometry(0.06, 0.006, 4, 10, Math.PI).rotateZ(Math.PI).translate(0, 0.08, 0), brass(M), g);
    mesh(new THREE.TorusGeometry(0.025, 0.008, 4, 10), brass(M), g);
    mesh(cylGeo(0.008, 0.008, 0.08, 4).translate(0, -0.06, 0), brass(M), g);
  } },
  { name: 'a velvet waistcoat', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, 0, 0, 0);
    mesh(cylGeo(0.225, 0.25, 0.36, 12, 1, true).translate(0, 0.62, 0), mat(M, '#5a1f3a'), g);
    for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.014, 5, 4).translate(0, 0.5 + i * 0.08, 0.24), brass(M), g);
  } },
  { name: 'a bench of gears', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    table(M, g, 1.2, 0.55, 0.78);
    const gears = [[-0.35, 0.12], [-0.05, 0.08], [0.25, 0.15], [0.45, 0.06]].map(([x, r]) => {
      const w = group(g); w.position.set(x, 0.8, 0); w.rotation.x = -Math.PI / 2 + 0.15;
      mesh(cylGeo(r, r, 0.015, 14).rotateX(Math.PI / 2), brass(M), w);
      for (let i = 0; i < 10; i++) mesh(boxGeo(0.02, 0.02, 0.015).translate((r + 0.01) * Math.cos(i * 0.628), (r + 0.01) * Math.sin(i * 0.628), 0), brass(M), w);
      return w;
    });
    return (t) => gears.forEach((w, i) => { w.rotation.z = (i % 2 ? -1 : 1) * t * 0.5; });
  } },
  { name: 'a row of hourglasses', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    table(M, g, 1.0, 0.4, 0.75);
    for (let i = 0; i < 4; i++) {
      const x = -0.36 + i * 0.24;
      for (const y of [0.78, 1.04]) mesh(cylGeo(0.07, 0.07, 0.02, 10).translate(x, y, 0), M.woodDark, g);
      mesh(new THREE.ConeGeometry(0.055, 0.12, 10).translate(x, 0.85, 0), Object.assign(mat(M, '#cfe0e6', { rough: 0.05 }).clone(), { transparent: true, opacity: 0.5 }), g);
      mesh(new THREE.ConeGeometry(0.055, 0.12, 10).rotateX(Math.PI).translate(x, 0.97, 0), Object.assign(mat(M, '#cfe0e6', { rough: 0.05 }).clone(), { transparent: true, opacity: 0.5 }), g);
      mesh(new THREE.ConeGeometry(0.04, 0.05, 8).translate(x, 0.81, 0), mat(M, '#d9c27a'), g);
    }
  } },
  { name: 'a wall clock with weights', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    posts(M, g, [[-0.3, 0], [0.3, 0]], 2.0);
    mesh(boxGeo(0.7, 0.7, 0.15).translate(0, 1.75, 0), M.woodDark, g);
    mesh(cylGeo(0.27, 0.27, 0.02, 20).rotateX(Math.PI / 2).translate(0, 1.75, 0.08), mat(M, '#efe6d0'), g);
    const hand = group(g); hand.position.set(0, 1.75, 0.1);
    mesh(boxGeo(0.02, 0.22, 0.01).translate(0, 0.1, 0), M.iron, hand);
    const w = [-0.15, 0.15].map((x) => { const o = mesh(cylGeo(0.04, 0.04, 0.2, 8).translate(x, 0, 0.05), brass(M), g); o.position.y = 1.0; return o; });
    for (const x of [-0.15, 0.15]) mesh(cylGeo(0.003, 0.003, 0.5, 3).translate(x, 1.3, 0.05), M.iron, g);
    return (t) => { hand.rotation.z = -t * 0.4; w[0].position.y = 1.0 + 0.05 * Math.sin(t * 0.3); };
  } },
  { name: 'a cabinet of little drawers', kind: 'S', at: cam(2.5, 0.75), build(M, g) {
    mesh(boxGeo(0.9, 1.2, 0.4).translate(0, 0.6, 0), M.wood, g);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) {
      mesh(boxGeo(0.18, 0.18, 0.02).translate(-0.3 + c * 0.2, 0.18 + r * 0.22, 0.21), M.woodDark, g);
      mesh(new THREE.SphereGeometry(0.015, 5, 4).translate(-0.3 + c * 0.2, 0.18 + r * 0.22, 0.23), brass(M), g);
    }
  } },
  { name: 'an apprentice filing a gear', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    table(M, g, 0.7, 0.45, 0.78);
    const P = ctx.rig(M, '#4a3a5a'); P.root.position.z = -0.45; g.add(P.root);
    return (t) => { P.r.g.rotation.x = -0.85 + 0.12 * Math.sin(t * 6); P.l.g.rotation.x = -0.7; P.body.rotation.x = 0.15; };
  } },
  { name: 'a little windmill model, turning', kind: 'S', at: cam(1.0, 0.5, 0.9), crowd: false, build(M, g) {
    mesh(cylGeo(0.12, 0.16, 0.5, 8).translate(0, 0.25, 0), mat(M, '#efe6d0'), g);
    mesh(new THREE.ConeGeometry(0.15, 0.15, 8).translate(0, 0.57, 0), M.roofTile, g);
    const s = group(g); s.position.set(0, 0.42, 0.15);
    for (let i = 0; i < 4; i++) mesh(boxGeo(0.05, 0.3, 0.01).translate(0, 0.15, 0).rotateZ(i * Math.PI / 2), M.wood, s);
    return (t) => { s.rotation.z = t * 1.5; };
  } },
  { name: 'a workshop roof', kind: 'S', at: cam(4.4, 0.3), build(M, g) { roofSign(M, g, 3.0, 'CLOCKS'); } },
  { name: 'a clock with moving figures', kind: 'S', at: cam(3.4, 0.2), build(M, g, ctx) {
    mesh(boxGeo(1.0, 2.4, 0.5).translate(0, 1.2, 0), M.woodDark, g);
    mesh(new THREE.ConeGeometry(0.75, 0.6, 4).rotateY(Math.PI / 4).translate(0, 2.7, 0), M.roofTile, g);
    mesh(cylGeo(0.38, 0.38, 0.03, 24).rotateX(Math.PI / 2).translate(0, 1.85, 0.26), mat(M, KINGDOM_BLUE), g);
    for (let i = 0; i < 12; i++) mesh(boxGeo(0.03, 0.06, 0.01).rotateZ(i * Math.PI / 6).translate(0.32 * Math.sin(i * Math.PI / 6), 1.85 + 0.32 * Math.cos(i * Math.PI / 6), 0.28), mat(M, KINGDOM_GOLD), g);
    const hand = group(g); hand.position.set(0, 1.85, 0.29);
    mesh(boxGeo(0.03, 0.3, 0.01).translate(0, 0.13, 0), mat(M, KINGDOM_GOLD), hand);
    mesh(boxGeo(0.7, 0.5, 0.05).translate(0, 1.1, 0.24), mat(M, '#1a1410'), g); // the little stage
    const figs = ['#9b1f24', '#2d4f8e'].map((c, i) => { const P = ctx.rig(M, c); P.root.scale.setScalar(0.22); g.add(P.root); P.root.position.set(-0.15 + i * 0.3, 0.88, 0.3); return P; });
    return (t) => {
      hand.rotation.z = -t * 0.3;
      figs.forEach((P, i) => { const u = Math.sin(t * 1.2 + i * Math.PI); P.root.position.x = (i ? 0.15 : -0.15) + 0.1 * u; P.r.g.rotation.x = -1.2 - 0.6 * Math.max(0, u); });
    };
  } },
];

// ---- the physicist: dividers and chalk, then weights, levers and a pendulum ----
const PHYSICIST = [
  { name: 'dividers at the belt', kind: 'W', wear(P, M) {
    const g = onBody(P, 1, 0.27, 0.38, 0.12);
    for (const s of [-1, 1]) mesh(boxGeo(0.012, 0.22, 0.012).rotateZ(s * 0.18).translate(s * 0.02, -0.1, 0), brass(M), g);
    mesh(new THREE.SphereGeometry(0.02, 6, 5), brass(M), g);
  } },
  { name: 'a slate and chalk', kind: 'W', wear(P, M) {
    const g = onBody(P, 2, -0.26, 0.34, 0.06); g.rotation.y = 0.3;
    mesh(boxGeo(0.03, 0.24, 0.3), mat(M, '#2a3a3a'), g);
    mesh(boxGeo(0.035, 0.27, 0.33).translate(-0.003, 0, 0), M.wood, g).scale.set(0.8, 1, 1);
    for (let i = 0; i < 3; i++) mesh(boxGeo(0.005, 0.005, 0.18 - i * 0.04).translate(0.02, 0.06 - i * 0.05, 0), mat(M, '#efe6d0'), g);
  } },
  { name: 'a lever and weights', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    mesh(new THREE.ConeGeometry(0.15, 0.35, 3).translate(0, 0.17, 0), M.woodDark, g);
    const bar = group(g); bar.position.set(0, 0.36, 0);
    mesh(boxGeo(1.4, 0.05, 0.08), M.wood, bar);
    mesh(boxGeo(0.25, 0.25, 0.25).translate(-0.55, 0.15, 0), M.stone, bar);
    for (let i = 0; i < 2; i++) mesh(cylGeo(0.06, 0.06, 0.08, 10).translate(0.45, 0.07 + i * 0.08, 0), M.iron, bar);
    return (t) => { bar.rotation.z = 0.08 * Math.sin(t * 0.8); };
  } },
  { name: 'a balance on a stand', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    table(M, g, 0.7, 0.45, 0.75);
    mesh(cylGeo(0.015, 0.02, 0.5, 6).translate(0, 1.03, 0), brass(M), g);
    const beam = group(g); beam.position.set(0, 1.28, 0);
    mesh(boxGeo(0.5, 0.015, 0.015), brass(M), beam);
    for (const s of [-1, 1]) { mesh(cylGeo(0.003, 0.003, 0.2, 3).translate(s * 0.24, -0.1, 0), brass(M), beam); mesh(cylGeo(0.08, 0.06, 0.02, 10).translate(s * 0.24, -0.2, 0), brass(M), beam); }
    return (t) => { beam.rotation.z = 0.1 * Math.sin(t * 1.1); };
  } },
  { name: 'a pulley frame with a weight', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    posts(M, g, [[-0.4, 0], [0.4, 0]], 1.9);
    mesh(boxGeo(0.9, 0.06, 0.06).translate(0, 1.88, 0), M.woodDark, g);
    const wheel = group(g); wheel.position.set(0, 1.75, 0);
    mesh(cylGeo(0.12, 0.12, 0.04, 14).rotateX(Math.PI / 2), M.wood, wheel);
    mesh(boxGeo(0.02, 0.2, 0.05), M.woodDark, wheel);
    const wt = mesh(boxGeo(0.15, 0.15, 0.15), M.iron, g);
    const rope = mesh(cylGeo(0.006, 0.006, 1, 3), mat(M, '#c2a46a'), g);
    return (t) => { const y = 1.0 + 0.3 * Math.sin(t * 0.7); wt.position.set(-0.12, y, 0); rope.position.set(-0.12, (y + 1.75) / 2, 0); rope.scale.y = 1.75 - y; wheel.rotation.z = Math.sin(t * 0.7) * 2.5; };
  } },
  { name: 'a prism throwing a rainbow', kind: 'S', at: cam(2.5, 0.7), build(M, g) {
    table(M, g, 0.8, 0.45, 0.75);
    mesh(cylGeo(0.07, 0.07, 0.2, 3).translate(0, 0.88, 0), Object.assign(mat(M, '#d8eef0', { rough: 0.05 }).clone(), { transparent: true, opacity: 0.6 }), g);
    ['#c0281e', '#e8902a', '#e8d02a', '#3d9a4a', '#2d4f8e', '#6a4a8a'].forEach((c, i) => mesh(boxGeo(0.3, 0.004, 0.025).rotateY(0.15 * (i - 2.5)).translate(0.25, 0.785, 0.02 * (i - 2.5)), mat(M, c), g));
  } },
  { name: 'an apprentice rolling a ball down a slope', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    mesh(boxGeo(0.25, 0.05, 1.6).rotateX(-0.25).translate(0.35, 0.45, 0.2), M.wood, g);
    const ball = mesh(new THREE.SphereGeometry(0.06, 8, 6), M.iron, g);
    const P = ctx.rig(M, '#3a6a6a'); P.root.position.set(-0.3, 0, -0.3); g.add(P.root);
    return (t) => { const u = (t * 0.4) % 1; ball.position.set(0.35, 0.68 - 0.4 * u, -0.55 + 1.5 * u); P.r.g.rotation.x = -1.0; P.root.rotation.y = 0.4; };
  } },
  { name: 'swinging balls on threads', kind: 'S', at: cam(1.0, 0.5, 0.9), crowd: false, build(M, g) {
    mesh(boxGeo(0.5, 0.04, 0.2).translate(0, 0.02, 0), M.woodDark, g);
    for (const x of [-0.22, 0.22]) mesh(cylGeo(0.012, 0.012, 0.5, 4).translate(x, 0.27, 0), M.woodDark, g);
    mesh(cylGeo(0.012, 0.012, 0.46, 4).rotateZ(Math.PI / 2).translate(0, 0.51, 0), M.woodDark, g);
    const balls = [-0.12, -0.04, 0.04, 0.12].map((x) => { const b = group(g); b.position.set(x, 0.5, 0); mesh(cylGeo(0.002, 0.002, 0.3, 3).translate(0, -0.15, 0), M.iron, b); mesh(new THREE.SphereGeometry(0.04, 8, 6).translate(0, -0.32, 0), steel(M), b); return b; });
    return (t) => { const s = Math.sin(t * 3); balls[0].rotation.z = Math.min(0, s) * 0.5; balls[3].rotation.z = Math.max(0, s) * 0.5; };
  } },
  { name: 'a study roof', kind: 'S', at: cam(4.4, 0.3), build(M, g) { leanTo(M, g, 3.0, 1.5, 2.3); } },
  { name: 'a great pendulum on a frame', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    for (const s of [-1, 1]) rod(M, g, [s * 0.8, 0, 0], [0, 2.8, 0], 0.05, M.woodDark);
    mesh(cylGeo(0.9, 0.9, 0.04, 24).translate(0, 0.02, 0), M.stone, g);
    for (let i = 0; i < 12; i++) mesh(boxGeo(0.05, 0.01, 0.2).rotateY(i * Math.PI / 6).translate(0.75 * Math.sin(i * Math.PI / 6), 0.045, 0.75 * Math.cos(i * Math.PI / 6)), mat(M, KINGDOM_GOLD), g);
    const p = group(g); p.position.set(0, 2.75, 0);
    mesh(cylGeo(0.006, 0.006, 2.4, 3).translate(0, -1.2, 0), M.iron, p);
    mesh(new THREE.SphereGeometry(0.14, 12, 9).translate(0, -2.45, 0), brass(M), p);
    return (t) => { p.rotation.z = 0.25 * Math.sin(t * 1.0); p.rotation.x = 0.1 * Math.sin(t * 1.0 + 1); };
  } },
];

/** Wave 5's ladders, first part (levels.js LADDERS); the knight and the cavalier share one. */
export const WAVE5 = { brewer: BREWER, miller: MILLER, sailor: SAILOR, knight: KNIGHT, cavalier: KNIGHT, bard: BARD, apothecary: APOTHECARY,
  potter: POTTER, cooper: COOPER, bellfounder: BELLFOUNDER, clockmaker: CLOCKMAKER, physicist: PHYSICIST };

/**
 * The scenes where each trade's set pieces stand (levels.js setsIn): its own yard or workshop front; never inside the
 * tavern, on the dock's water side, on the walls or at the apothecary's shop counter.
 */
export const SET_SCENES5 = {
  brewer: ['stir', 'delivery'], miller: [null, 'quern'], sailor: [null, 'coil'], knight: [null, 'dummy', 'sparring'], cavalier: [null, 'dummy', 'sparring'],
  bard: [null], apothecary: [null], potter: [null], cooper: [null], bellfounder: [null], clockmaker: [null], physicist: [null, 'ramp'],
};

/** The scene of a purchase shot, by trade, best first (levels.js levelVariant). */
export const PREFER5 = { brewer: ['stir', 'delivery'], miller: ['quern'], knight: ['dummy'], cavalier: ['dummy'], physicist: ['ramp'] };
