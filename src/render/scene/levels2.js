// Trade levels, wave 2 (owner 2026-12-02, docs/superpowers/specs/2026-12-02-trade-levels-design.md): the physician, the tax
// collector, the jester, the carpenter, the innkeeper, the beggar, the priest and the stonemason. The same kinds of piece as
// levels.js: worn (W, on the rig: body frame, the torso -0.09..0.81, the head at 1.04, the ground at about -0.56) and set
// (S, frame 'work': laid out as the camera sees a croft shot, `cam(d, l, r)`, or frame 'shop': a shop front's, levels.js).
// Medieval, nothing magic, nobody hurt; the beggar and the tax collector are comic.
import * as THREE from 'three';
import { cylGeo, boxGeo, gableGeo } from './kit.js';
import { mat, steel, brass, KINGDOM_BLUE, KINGDOM_GOLD, cam, mesh, group, dog, donkey, crate, barrel, posts, onHat, tagged } from './levelKit.js';

const jar = (M, g, x, y, z, c) => { mesh(cylGeo(0.06, 0.07, 0.16, 8).translate(x, y + 0.08, z), mat(M, c), g); mesh(cylGeo(0.035, 0.035, 0.04, 6).translate(x, y + 0.18, z), M.woodDark, g); };
const table = (M, g, w, d, h = 0.78, top = M.wood) => {
  mesh(boxGeo(w, 0.06, d).translate(0, h, 0), top, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(boxGeo(0.06, h, 0.06).translate(sx * (w / 2 - 0.06), h / 2, sz * (d / 2 - 0.06)), M.woodDark, g);
};
const shelf = (M, g, w, ys, h) => {
  posts(M, g, [[-w / 2, 0], [w / 2, 0]], h);
  for (const y of ys) mesh(boxGeo(w + 0.1, 0.04, 0.3).translate(0, y, 0), M.woodDark, g);
};
const coins = (M, g, x, y, z, n = 4) => { for (let i = 0; i < n; i++) mesh(cylGeo(0.05, 0.05, 0.02, 10).translate(x + (i % 2) * 0.012, y + 0.01 + i * 0.022, z), mat(M, KINGDOM_GOLD, { metal: 0.8, rough: 0.35 }), g); };
const sack = (M, g, x, y, z, s = 1, c = '#c9b48a') => mesh(new THREE.SphereGeometry(0.2 * s, 10, 8).scale(1, 1.25, 0.9).translate(x, y + 0.22 * s, z), mat(M, c), g);
const flowers = (M, g, x, z, colors = ['#d24d6a', '#e8c53a', '#7a4fb0']) => {
  mesh(boxGeo(0.5, 0.25, 0.25).translate(x, 0.125, z), M.woodDark, g);
  for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.06, 6, 5).translate(x - 0.18 + i * 0.09, 0.3 + (i % 2) * 0.05, z), mat(M, colors[i % colors.length]), g);
  mesh(boxGeo(0.44, 0.06, 0.2).translate(x, 0.27, z), mat(M, '#4d7a3a'), g);
};
/** A helper's rig (ctx.rig) in the piece's group, arms moved by `arms(P, t)`. */
const worker = (M, g, ctx, color, arms) => { const P = ctx.rig(M, color); g.add(P.root); return { P, up: (t) => arms(P, t) }; };
const stripes = (M, g, w, h, y, z, a, b, n = 6) => { for (let i = 0; i < n; i++) mesh(boxGeo(w / n, h, 0.03).translate(-w / 2 + (i + 0.5) * (w / n), y, z), mat(M, i % 2 ? a : b), g); };

// ---- the physician: bag and robe, then the healer's yard (the remedies table or the herb bed) ----
const PHYSICIAN = [
  { name: 'a leather bag', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1);
    mesh(boxGeo(0.03, 0.95, 0.03).rotateZ(0.62).translate(0, 0.5, 0.27), mat(M, '#4a2e1a'), g);
    mesh(boxGeo(0.12, 0.26, 0.32).translate(-0.33, 0.18, 0), mat(M, '#6b4325'), g);
    mesh(boxGeo(0.13, 0.08, 0.33).translate(-0.33, 0.28, 0), mat(M, '#4a2e1a'), g);
  } },
  { name: 'a long robe and cap', kind: 'W', wear(P, M) {
    onHat(P);
    const robe = mat(M, '#2f4a5a');
    mesh(cylGeo(0.19, 0.2, 0.12, 14).translate(0, 1.18, 0), robe, P.hat).userData.level = 2;
    mesh(cylGeo(0.2, 0.2, 0.02, 14).translate(0, 1.245, 0), robe, P.hat).userData.level = 2;
    const g = tagged(group(P.body), 2);
    mesh(cylGeo(0.27, 0.38, 0.95, 14, 1, true).translate(0, -0.02, 0), robe, g);
    mesh(cylGeo(0.235, 0.27, 0.42, 14, 1, true).translate(0, 0.66, 0), robe, g);
  } },
  { name: 'a shelf of jars', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    shelf(M, g, 1.1, [0.55, 0.95, 1.35], 1.5);
    const C = ['#7a4fb0', '#3d7a4a', '#b8742e', '#c0281e', '#e8dcc0'];
    for (const y of [0.57, 0.97, 1.37]) for (let i = 0; i < 4; i++) jar(M, g, -0.4 + i * 0.27, y, 0, C[(i + Math.round(y * 3)) % C.length]);
  } },
  { name: 'a mortar and pestle', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(cylGeo(0.22, 0.26, 0.6, 10).translate(0, 0.3, 0), M.woodDark, g); // a stump
    mesh(cylGeo(0.14, 0.1, 0.16, 12).translate(0, 0.68, 0), M.stone, g);
    const pestle = group(g); pestle.position.set(0, 0.74, 0);
    mesh(cylGeo(0.025, 0.035, 0.3, 6).translate(0, 0.12, 0).rotateZ(0.35), M.wood, pestle);
    return (t) => { pestle.rotation.y = t * 3.2; };
  } },
  { name: 'a herb-drying rack', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    posts(M, g, [[-0.6, 0], [0.6, 0]], 1.7);
    mesh(cylGeo(0.025, 0.025, 1.3, 5).rotateZ(Math.PI / 2).translate(0, 1.62, 0), M.woodDark, g);
    for (let i = 0; i < 6; i++) mesh(new THREE.ConeGeometry(0.07, 0.32, 6).rotateX(Math.PI).translate(-0.5 + i * 0.2, 1.42, 0), mat(M, i % 2 ? '#7a4fb0' : '#4d7a3a'), g);
  } },
  { name: 'a cot for patients', kind: 'S', at: cam(2.2, -1.1, 0.1), build(M, g) {
    mesh(boxGeo(0.75, 0.08, 1.8).translate(0, 0.42, 0), M.wood, g);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(boxGeo(0.06, 0.42, 0.06).translate(sx * 0.33, 0.21, sz * 0.84), M.woodDark, g);
    mesh(boxGeo(0.7, 0.07, 1.3).translate(0, 0.49, 0.2), mat(M, '#efe6d0'), g);
    mesh(boxGeo(0.72, 0.06, 0.8).translate(0, 0.53, 0.4), mat(M, '#9b3a3a'), g);
    mesh(boxGeo(0.4, 0.1, 0.25).translate(0, 0.52, -0.68), mat(M, '#f6f0e4'), g);
  } },
  { name: 'a booth with a canopy', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    posts(M, g, [[-0.8, -0.5], [0.8, -0.5], [-0.8, 0.5], [0.8, 0.5]], 2.1);
    for (let i = 0; i < 6; i++) mesh(boxGeo(1.8 / 6, 0.04, 1.3).rotateX(0.15).translate(-0.9 + (i + 0.5) * 0.3, 2.12, 0), mat(M, i % 2 ? '#efe6d0' : '#3d7a4a'), g);
    table(M, g, 1.4, 0.6, 0.8);
    for (let i = 0; i < 4; i++) jar(M, g, -0.45 + i * 0.3, 0.83, 0, ['#7a4fb0', '#3d7a4a', '#b8742e', '#c0281e'][i]);
  } },
  { name: 'an assistant grinding herbs', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const t0 = group(g); t0.position.set(0, 0, 0.55); table(M, t0, 0.8, 0.5, 0.75);
    mesh(cylGeo(0.12, 0.09, 0.12, 10).translate(0, 0.84, 0), M.stone, t0);
    const { P, up } = worker(M, g, ctx, '#5a6a4a', (P, t) => { const a = t * 4; P.r.g.rotation.x = -0.9 + 0.12 * Math.sin(a); P.r.g.rotation.z = 0.15 * Math.cos(a); P.l.g.rotation.x = -0.7; P.body.rotation.x = 0.2; });
    return up;
  } },
  { name: 'a book of remedies on a lectern', kind: 'S', at: cam(1.3, 2.7, -Math.PI / 2), build(M, g) {
    mesh(cylGeo(0.05, 0.08, 1.05, 6).translate(0, 0.52, 0), M.woodDark, g);
    mesh(boxGeo(0.5, 0.05, 0.4).rotateX(-0.4).translate(0, 1.1, 0), M.wood, g);
    for (const s of [-1, 1]) mesh(boxGeo(0.22, 0.03, 0.3).rotateX(-0.4).rotateZ(s * 0.08).translate(s * 0.11, 1.15, 0), mat(M, '#f1e7cf'), g);
  } },
  { name: 'an apothecary front with a painted sign', kind: 'S', at: cam(3.4, 0.2), build(M, g) {
    // a little timber front standing behind the yard: plaster between dark beams, a door, a shuttered window, the sign out on an arm
    mesh(boxGeo(2.4, 2.4, 0.2).translate(0, 1.2, 0), mat(M, '#e8dcc0'), g);
    for (const x of [-1.15, 0, 1.15]) mesh(boxGeo(0.1, 2.4, 0.24).translate(x, 1.2, 0), M.woodDark, g);
    mesh(boxGeo(2.4, 0.1, 0.24).translate(0, 2.4, 0), M.woodDark, g);
    mesh(gableGeo(2.8, 1.0, 1.0).translate(0, 2.45, -0.1), M.roofTile, g);
    mesh(boxGeo(0.75, 1.6, 0.06).translate(-0.55, 0.8, 0.12), M.wood, g);
    mesh(boxGeo(0.6, 0.5, 0.06).translate(0.6, 1.4, 0.12), mat(M, '#3d5f70'), g);
    mesh(boxGeo(0.05, 0.05, 0.6).translate(0.6, 2.15, 0.4), M.iron, g);
    mesh(boxGeo(0.5, 0.4, 0.04).translate(0.6, 1.85, 0.62), mat(M, '#3d7a4a'), g);
    jar(M, g, 0.6, 1.72, 0.66, '#e8c53a');
  } },
];

// ---- the tax collector (comic): abacus and ledger, then the counting room fills ----
const TAXCOLLECTOR = [
  { name: 'an abacus', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(-0.31, 0.25, 0.05); g.rotation.y = Math.PI / 2;
    mesh(boxGeo(0.34, 0.24, 0.03), M.woodDark, g);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.022, 6, 4).translate(-0.1 + i * 0.05 + (r % 2) * 0.05, -0.08 + r * 0.055, 0.02), mat(M, i % 2 ? '#c0281e' : '#e8c53a'), g);
  } },
  { name: 'a ledger on a chain', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2); g.position.set(0.32, 0.15, 0.04);
    mesh(boxGeo(0.07, 0.32, 0.25), mat(M, '#7a2a24'), g);
    mesh(boxGeo(0.075, 0.3, 0.02).translate(0, 0, 0.12), mat(M, '#f1e7cf'), g);
    mesh(cylGeo(0.008, 0.008, 0.3, 4).translate(0, 0.3, 0), M.iron, g);
  } },
  { name: 'a coin chest', kind: 'S', at: cam(1.1, -1.7, 0.3), shop: [1.0, 0.4, 0, 0.62, true], build(M, g) {
    mesh(boxGeo(0.6, 0.38, 0.4).translate(0, 0.19, 0), M.wood, g);
    for (const x of [-0.25, 0.25]) mesh(boxGeo(0.04, 0.4, 0.42).translate(x, 0.2, 0), M.iron, g);
    mesh(boxGeo(0.6, 0.04, 0.4).rotateX(-1.2).translate(0, 0.52, -0.22), M.wood, g);
    for (let i = 0; i < 12; i++) mesh(cylGeo(0.045, 0.045, 0.02, 8).rotateX(0.3 * (i % 3)).translate(-0.22 + (i % 6) * 0.09, 0.39, -0.08 + Math.floor(i / 6) * 0.14), mat(M, KINGDOM_GOLD, { metal: 0.8, rough: 0.35 }), g);
  } },
  { name: 'a counting table with a green cloth', kind: 'S', at: cam(1.6, 1.0), shop: [-0.8, 1.05, 0, 0.3], build(M, g, ctx) {
    // at the booth (ctx.shop) the cloth lies on the counter's ledge, coins counted out on it
    if (ctx?.shop) mesh(boxGeo(0.7, 0.02, 0.32).translate(0, 0.79, 0), mat(M, '#2f6a3a'), g);
    else table(M, g, 0.9, 0.55, 0.75, mat(M, '#2f6a3a'));
    for (let i = 0; i < 4; i++) coins(M, g, -0.24 + i * 0.16, 0.78, ctx?.shop ? 0 : (i % 2) * 0.1, 2 + i);
  } },
  { name: 'a feathered hat', kind: 'W', wear(P, M) {
    onHat(P);
    const h = mat(M, '#5a1f2b');
    for (const o of [
      mesh(cylGeo(0.3, 0.3, 0.03, 18).translate(0, 1.16, 0), h, P.hat),
      mesh(cylGeo(0.17, 0.2, 0.2, 14).translate(0, 1.27, 0), h, P.hat),
      mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(0.6, 3.2, 0.6).rotateZ(-0.9).translate(0.22, 1.42, -0.05), mat(M, '#f3efe4'), P.hat),
    ]) o.userData.level = 5;
  } },
  { name: 'a guard escort', kind: 'S', at: cam(1.9, -1.6), shop: [-0.8, -0.3, 0.2], build(M, g, ctx) {
    const P = ctx.rig(M, KINGDOM_BLUE); g.add(P.root);
    const sp = group(P.r.hand ?? P.r.g); mesh(cylGeo(0.018, 0.022, 2.0, 6).translate(0, 0.35, 0), M.woodDark, sp); mesh(new THREE.ConeGeometry(0.04, 0.18, 6).translate(0, 1.42, 0), steel(M), sp);
    return (t) => { P.r.g.rotation.x = -0.25; P.head.rotation.y = 0.4 * Math.sin(t * 0.7); P.hat.rotation.y = P.head.rotation.y; };
  } },
  { name: 'a strongbox with three locks', kind: 'S', at: cam(2.3, -0.6), shop: [1.0, -0.3, 0, 0.55, true], build(M, g) {
    mesh(boxGeo(0.7, 0.5, 0.45).translate(0, 0.25, 0), mat(M, '#3a3a40', { metal: 0.6, rough: 0.5 }), g);
    for (const x of [-0.22, 0, 0.22]) mesh(boxGeo(0.09, 0.12, 0.04).translate(x, 0.3, 0.24), brass(M), g);
    for (const x of [-0.33, 0.33]) mesh(boxGeo(0.04, 0.52, 0.47).translate(x, 0.25, 0), M.iron, g);
  } },
  { name: 'a clerk writing', kind: 'S', at: cam(2.2, 1.6, -0.3), shop: [-1.1, 0.35, Math.PI / 2], build(M, g, ctx) {
    const d = group(g); d.position.set(0, 0, 0.5);
    mesh(boxGeo(0.6, 0.05, 0.45).rotateX(-0.25).translate(0, 1.0, 0), M.wood, d);
    mesh(boxGeo(0.08, 1.0, 0.08).translate(0, 0.5, 0), M.woodDark, d);
    mesh(boxGeo(0.4, 0.02, 0.3).rotateX(-0.25).translate(0, 1.03, 0), mat(M, '#f1e7cf'), d);
    const { up } = worker(M, g, ctx, '#4a4a5a', (P, t) => { P.r.g.rotation.x = -1.0 + 0.06 * Math.sin(t * 9); P.r.g.rotation.z = 0.1 * Math.sin(t * 1.3); P.l.g.rotation.x = -0.8; P.body.rotation.x = 0.18; });
    return up;
  } },
  { name: 'a mule with sacks of coin', kind: 'S', at: cam(3.0, -1.6, Math.PI / 2), shop: [2.45, 0.1, 0], build(M, g) {
    const d = donkey(M); g.add(d.g);
    for (const s of [-1, 1]) sack(M, g, s * 0.32, 0.55, 0, 0.9, '#bfa77a');
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.05, 0.012, 4, 10).translate(s * 0.34, 1.02, 0), mat(M, KINGDOM_GOLD), g);
    return (t) => { d.head.rotation.x = 0.12 * Math.sin(t * 1.1); };
  } },
  { name: 'a cart of coin sacks with two guards', kind: 'S', at: cam(3.2, 1.1, -0.2), shop: [-2.55, 0.3, 0], build(M, g, ctx) {
    mesh(boxGeo(1.1, 0.1, 1.6).translate(0, 0.55, 0), M.wood, g);
    for (const s of [-1, 1]) { mesh(boxGeo(0.06, 0.3, 1.6).translate(s * 0.55, 0.75, 0), M.woodDark, g); mesh(cylGeo(0.35, 0.35, 0.07, 12).rotateZ(Math.PI / 2).translate(s * 0.62, 0.35, 0.1), M.woodDark, g); }
    for (let i = 0; i < 5; i++) sack(M, g, -0.3 + (i % 3) * 0.3, 0.6 + Math.floor(i / 3) * 0.2, -0.3 + (i % 2) * 0.45, 0.85, '#bfa77a');
    const ups = [];
    for (const s of [-1, 1]) {
      const P = ctx.rig(M, KINGDOM_BLUE); P.root.position.set(s * 0.95, 0, 0.6); g.add(P.root);
      mesh(cylGeo(0.018, 0.022, 2.0, 6).translate(0.32, 0.9, 0), M.woodDark, P.root);
      mesh(new THREE.ConeGeometry(0.04, 0.18, 6).translate(0.32, 1.95, 0), steel(M), P.root);
      ups.push((t) => { P.r.g.rotation.x = -0.3; P.head.rotation.y = s * 0.3 * Math.sin(t * 0.6 + s); P.hat.rotation.y = P.head.rotation.y; });
    }
    return (t) => ups.forEach((u) => u(t));
  } },
];

// ---- the jester: bells, clubs and motley, then a little show grows round him ----
const JESTER = [
  { name: 'bells on the hat', kind: 'W', wear(P, M) {
    for (const [x, y, z] of [[-0.24, 1.32, 0], [0.24, 1.32, 0], [0, 1.48, -0.12]]) mesh(new THREE.SphereGeometry(0.045, 8, 6).translate(x, y, z), brass(M), P.hat).userData.level = 1;
  } },
  { name: 'juggling clubs at the belt', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2);
    for (const [i, c] of [['#c0281e', 0], ['#e8c53a', 1], ['#2d4f8e', 2]].map((a, k) => [k, a[0]])) {
      const cl = group(g); cl.position.set(-0.3, 0.3, -0.1 + i * 0.1); cl.rotation.z = 0.25;
      mesh(cylGeo(0.05, 0.02, 0.32, 8).translate(0, -0.08, 0), mat(M, c), cl);
      mesh(new THREE.SphereGeometry(0.03, 6, 4).translate(0, 0.1, 0), M.woodDark, cl);
    }
  } },
  { name: 'a brighter motley suit', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 3);
    for (const s of [1, -1]) for (const [x, c] of [[-0.1, s > 0 ? '#e8c53a' : '#c0281e'], [0.1, s > 0 ? '#c0281e' : '#e8c53a']]) {
      mesh(boxGeo(0.2, 0.66, 0.02).translate(x, 0.4, s * 0.285), mat(M, c), g);
    }
    for (let i = 0; i < 6; i++) mesh(new THREE.ConeGeometry(0.05, 0.12, 4).rotateX(Math.PI).translate(-0.25 + i * 0.1, 0.02, 0.29), mat(M, i % 2 ? '#e8c53a' : '#c0281e'), g);
  } },
  { name: "a fool's stick", kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 4); g.position.set(0.2, 0.45, -0.3); g.rotation.set(0.1, 0, 0.5);
    mesh(cylGeo(0.015, 0.015, 0.7, 6).translate(0, 0.2, 0), M.wood, g);
    mesh(new THREE.SphereGeometry(0.08, 10, 8).translate(0, 0.6, 0), mat(M, '#f0c8a0'), g);
    for (const x of [-0.07, 0.07]) mesh(new THREE.ConeGeometry(0.04, 0.12, 6).rotateZ(x > 0 ? -0.8 : 0.8).translate(x, 0.69, 0), mat(M, x > 0 ? '#c0281e' : '#e8c53a'), g);
  } },
  { name: 'a little drum', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(cylGeo(0.22, 0.22, 0.3, 14).translate(0, 0.15, 0), mat(M, '#a8322a'), g);
    mesh(cylGeo(0.215, 0.215, 0.02, 14).translate(0, 0.31, 0), mat(M, '#efe2c4'), g);
    for (let i = 0; i < 6; i++) mesh(boxGeo(0.015, 0.3, 0.015).rotateZ(0.5 * (i % 2 ? 1 : -1)).translate(0.22 * Math.cos(i), 0.15, 0.22 * Math.sin(i)), mat(M, '#e8c53a'), g);
    for (const s of [-1, 1]) mesh(cylGeo(0.012, 0.012, 0.3, 4).rotateZ(Math.PI / 2 - 0.2).translate(s * 0.08 + 0.1, 0.34, s * 0.1), M.wood, g);
  } },
  { name: 'a painted backdrop', kind: 'S', at: cam(3.3, -0.3), build(M, g) {
    posts(M, g, [[-1.3, 0], [1.3, 0]], 2.3);
    mesh(cylGeo(0.03, 0.03, 2.7, 6).rotateZ(Math.PI / 2).translate(0, 2.25, 0), M.woodDark, g);
    mesh(boxGeo(2.5, 1.7, 0.02).translate(0, 1.35, 0.03), mat(M, '#3d6fb0'), g);
    mesh(new THREE.CircleGeometry(0.35, 18).translate(0.6, 1.75, 0.05), mat(M, '#f2c53a'), g); // a painted sun
    for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(0.4, 0.8, 4).scale(1, 1, 0.05).translate(-0.8 + i * 0.6, 0.9, 0.05), mat(M, '#4d7a3a'), g); // painted hills
  } },
  { name: 'a trained dog doing tricks', kind: 'S', at: cam(1.4, 1.6, -0.6), build(M, g) {
    const d = dog(M, '#e8dcc0');
    g.add(d.g);
    return (t) => { const u = (t * 0.9) % 1; d.g.position.y = u < 0.35 ? Math.sin((u / 0.35) * Math.PI) * 0.45 : 0; d.g.rotation.y = u < 0.35 ? (u / 0.35) * Math.PI * 2 : 0; d.update(t); };
  } },
  { name: 'a stilt walker friend', kind: 'S', at: cam(2.4, 1.9, -0.3), build(M, g, ctx) {
    const P = ctx.rig(M, '#2f8a6a'); g.add(P.root);
    P.root.position.y = 0.75;
    for (const x of [-0.1, 0.1]) mesh(cylGeo(0.025, 0.025, 0.8, 5).translate(x, -0.4, 0), M.wood, P.root);
    return (t) => { P.root.rotation.z = 0.06 * Math.sin(t * 1.4); P.r.g.rotation.z = -0.4 - 0.2 * Math.sin(t * 1.4); P.l.g.rotation.z = 0.4 + 0.2 * Math.sin(t * 1.4); };
  } },
  { name: 'a small stage of planks', kind: 'S', at: cam(2.6, -1.5, 0.2), build(M, g) {
    mesh(boxGeo(1.6, 0.4, 1.1).translate(0, 0.2, 0), M.wood, g);
    for (let i = 0; i < 6; i++) mesh(boxGeo(0.02, 0.01, 1.1).translate(-0.67 + i * 0.27, 0.405, 0), M.woodDark, g);
    for (let i = 0; i < 2; i++) mesh(boxGeo(0.5, 0.13, 0.25).translate(0, 0.065 + i * 0.13, 0.68 - i * 0.12), M.woodDark, g);
  } },
  { name: 'a puppet booth with a striped curtain', kind: 'S', at: cam(2.7, 0.7, -0.1), build(M, g) {
    const w = 1.1;
    stripes(M, g, w, 1.3, 0.65, 0.3, '#c0281e', '#f3efe4');
    for (const s of [-1, 1]) mesh(boxGeo(0.06, 2.0, 0.6).translate(s * w / 2, 1.0, 0), M.woodDark, g);
    mesh(boxGeo(w + 0.1, 0.5, 0.06).translate(0, 1.8, 0.3), mat(M, '#2d4f8e'), g);
    mesh(boxGeo(w + 0.2, 0.08, 0.7).translate(0, 2.05, 0), M.woodDark, g);
    const pups = [];
    for (const [x, c] of [[-0.25, '#e8c53a'], [0.25, '#7a4fb0']]) {
      const p = group(g); p.position.set(x, 1.35, 0.25);
      mesh(boxGeo(0.14, 0.2, 0.1).translate(0, 0.1, 0), mat(M, c), p);
      mesh(new THREE.SphereGeometry(0.07, 8, 6).translate(0, 0.27, 0), mat(M, '#f0c8a0'), p);
      pups.push(p);
    }
    return (t) => pups.forEach((p, i) => { p.position.y = 1.35 + 0.08 * Math.abs(Math.sin(t * 3 + i * 1.7)); p.rotation.z = 0.25 * Math.sin(t * 2.4 + i); });
  } },
];

// ---- the carpenter: saw and belt, then the workshop yard (at a shop front: along the front, frame 'shop') ----
const CARPENTER = [
  { name: 'a new saw', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0.05, 0.45, -0.3); g.rotation.set(0, 0, -0.6);
    mesh(boxGeo(0.52, 0.1, 0.01).translate(0, -0.02, 0), steel(M), g);
    mesh(boxGeo(0.12, 0.13, 0.04).translate(0.31, 0, 0), M.wood, g);
  } },
  { name: 'a tool belt', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2);
    mesh(cylGeo(0.275, 0.275, 0.07, 14, 1, true).translate(0, 0.43, 0), mat(M, '#5a3a22'), g);
    for (const [x, z] of [[-0.24, 0.16], [0.24, 0.16]]) mesh(boxGeo(0.1, 0.16, 0.08).translate(x, 0.34, z), mat(M, '#6b4325'), g);
    mesh(cylGeo(0.012, 0.012, 0.25, 4).translate(-0.24, 0.45, 0.16), M.wood, g);
    mesh(boxGeo(0.02, 0.02, 0.2).translate(0.27, 0.38, 0.1), M.iron, g);
  } },
  { name: 'a sawhorse', kind: 'S', at: cam(1.1, -1.7, 0.3), shop: [0.95, 1.75, 0], build(M, g) {
    mesh(boxGeo(1.0, 0.1, 0.1).translate(0, 0.62, 0), M.wood, g);
    for (const s of [-1, 1]) for (const r of [-0.25, 0.25]) mesh(boxGeo(0.06, 0.68, 0.06).rotateX(r).translate(s * 0.4, 0.31, 0), M.woodDark, g);
    mesh(boxGeo(1.4, 0.04, 0.25).translate(0.1, 0.69, 0), mat(M, '#c9a06a'), g);
  } },
  { name: 'a stack of planks', kind: 'S', at: cam(1.5, 1.1, 0.2), shop: [-2.0, 0.35, Math.PI / 2], build(M, g) {
    for (let i = 0; i < 7; i++) mesh(boxGeo(1.5, 0.05, 0.24).translate(0, 0.08 + i * 0.055, (i % 2) * 0.04 - 0.12 + (i % 3) * 0.1), mat(M, i % 2 ? '#c9a06a' : '#b98c58'), g);
    for (const x of [-0.6, 0.6]) mesh(boxGeo(0.1, 0.05, 0.5).translate(x, 0.025, 0), M.woodDark, g);
  } },
  { name: 'a lathe worked by foot', kind: 'S', at: cam(2.2, -1.1, 0.1), shop: [2.2, 0.0, Math.PI / 2], build(M, g) {
    mesh(boxGeo(1.2, 0.08, 0.2).translate(0, 0.85, 0), M.wood, g);
    for (const x of [-0.5, 0.5]) mesh(boxGeo(0.08, 0.85, 0.3).translate(x, 0.425, 0), M.woodDark, g);
    const work = mesh(cylGeo(0.06, 0.06, 0.7, 10).rotateZ(Math.PI / 2).translate(0, 1.0, 0), mat(M, '#c9a06a'), g);
    mesh(cylGeo(0.012, 0.012, 1.3, 4).translate(0.2, 1.6, -0.3), M.wood, g); // the spring pole
    const treadle = mesh(boxGeo(0.25, 0.04, 0.5).translate(0, 0.08, 0.2), M.woodDark, g);
    return (t) => { work.rotation.x = Math.sin(t * 6) * 3; treadle.rotation.x = 0.15 * Math.sin(t * 6); };
  } },
  { name: 'a finished chair and table', kind: 'S', at: cam(3.0, 2.1, 0.3), shop: [-0.95, 1.75, 0.2], build(M, g) {
    table(M, g, 0.9, 0.6, 0.72, mat(M, '#b98c58'));
    const c = group(g); c.position.set(0.75, 0, 0); c.rotation.y = -Math.PI / 2;
    mesh(boxGeo(0.42, 0.05, 0.42).translate(0, 0.45, 0), mat(M, '#b98c58'), c);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(boxGeo(0.04, 0.45, 0.04).translate(sx * 0.18, 0.225, sz * 0.18), M.woodDark, c);
    mesh(boxGeo(0.42, 0.5, 0.04).translate(0, 0.72, -0.19), mat(M, '#b98c58'), c);
  } },
  { name: 'an apprentice planing', kind: 'S', at: cam(2.9, -2.1, 0.5), shop: [2.3, 1.55, -Math.PI / 2], build(M, g, ctx) {
    const b = group(g); b.position.set(0, 0, 0.55); table(M, b, 1.1, 0.45, 0.75);
    const plane = mesh(boxGeo(0.08, 0.07, 0.22), M.wood, b);
    const { up } = worker(M, g, ctx, '#7a6a4a', (P, t) => { const u = Math.sin(t * 3.2); P.r.g.rotation.x = P.l.g.rotation.x = -1.05 - 0.2 * u; P.body.rotation.x = 0.3 + 0.08 * u; plane.position.set(0, 0.82, -0.05 + 0.22 * u); });
    return up;
  } },
  { name: 'a crane for beams', kind: 'S', at: cam(3.3, -0.5), shop: [-2.55, -0.4, -Math.PI / 2], build(M, g) {
    mesh(boxGeo(0.16, 2.8, 0.16).translate(0, 1.4, 0), M.woodDark, g);
    mesh(boxGeo(1.6, 0.14, 0.14).translate(0.6, 2.7, 0), M.woodDark, g);
    mesh(boxGeo(0.08, 0.9, 0.08).rotateZ(0.8).translate(0.3, 2.35, 0), M.woodDark, g);
    const hook = group(g); hook.position.set(1.25, 2.6, 0);
    mesh(cylGeo(0.01, 0.01, 1.0, 4).translate(0, -0.5, 0), mat(M, '#8a7a5a'), hook);
    mesh(boxGeo(0.9, 0.14, 0.14).translate(0, -1.05, 0), mat(M, '#b98c58'), hook);
    return (t) => { hook.rotation.z = 0.05 * Math.sin(t * 0.9); };
  } },
  { name: 'a cart of timber', kind: 'S', at: cam(1.3, 2.7, -Math.PI / 2), shop: [-2.45, 1.5, -Math.PI / 2], build(M, g) {
    mesh(boxGeo(0.9, 0.08, 1.6).translate(0, 0.5, 0), M.wood, g);
    for (const s of [-1, 1]) mesh(cylGeo(0.32, 0.32, 0.06, 12).rotateZ(Math.PI / 2).translate(s * 0.52, 0.32, 0), M.woodDark, g);
    for (const s of [-1, 1]) mesh(boxGeo(0.05, 0.05, 1.0).translate(s * 0.3, 0.45, 1.25), M.woodDark, g);
    for (let i = 0; i < 6; i++) mesh(cylGeo(0.09, 0.09, 2.0, 8).rotateX(Math.PI / 2).translate(-0.27 + (i % 3) * 0.18, 0.63 + Math.floor(i / 3) * 0.16, 0), mat(M, '#8a6a42'), g);
  } },
  { name: 'a half-built house frame', kind: 'S', at: cam(3.1, 1.7, 0.2), shop: [2.45, 0.4, 0], build(M, g) {
    const W = 1.6, D = 1.3, H = 1.9;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(boxGeo(0.12, H, 0.12).translate(sx * W / 2, H / 2, sz * D / 2), mat(M, '#b98c58'), g);
    for (const sz of [-1, 1]) mesh(boxGeo(W + 0.12, 0.12, 0.12).translate(0, H, sz * D / 2), mat(M, '#b98c58'), g);
    for (const sx of [-1, 1]) mesh(boxGeo(0.1, 0.1, D).translate(sx * W / 2, 0.06, 0), M.woodDark, g);
    for (const sz of [-1, 1]) mesh(boxGeo(0.1, 0.1, W).rotateY(Math.PI / 2).translate(0, 0.06, sz * D / 2), M.woodDark, g);
    for (const sz of [-1, 1]) { mesh(boxGeo(0.1, 1.2, 0.1).rotateZ(0.95).translate(-0.4, H + 0.45, sz * D / 2), mat(M, '#b98c58'), g); mesh(boxGeo(0.1, 1.2, 0.1).rotateZ(-0.95).translate(0.4, H + 0.45, sz * D / 2), mat(M, '#b98c58'), g); }
    mesh(boxGeo(0.1, 1.5, 0.1).rotateZ(0.7).translate(-0.3, 0.8, D / 2), M.woodDark, g); // a brace
  } },
];

// ---- the innkeeper: apron and towel, then the tavern's front (in front of its door, the delivery scene) ----
const INNKEEPER = [
  { name: 'a clean apron', kind: 'W', wear(P, M) {
    tagged(mesh(boxGeo(0.42, 0.72, 0.02).rotateX(0.06).translate(0, 0.3, 0.3), mat(M, '#f6f0e4'), P.body), 1);
  } },
  { name: 'a cloth over the shoulder', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2);
    mesh(boxGeo(0.14, 0.02, 0.55).translate(-0.2, 0.83, 0), mat(M, '#c94a3a'), g);
    for (const z of [-0.27, 0.27]) mesh(boxGeo(0.14, 0.3, 0.02).translate(-0.2, 0.69, z), mat(M, '#c94a3a'), g);
  } },
  { name: 'new barrels', kind: 'S', at: cam(1.0, -1.8, 0.3), build(M, g) { barrel(M, g, 0, 0); barrel(M, g, 0.56, 0.1); barrel(M, g, 0.28, 0.05, 0.7); } },
  { name: 'a bench and table outside', kind: 'S', at: cam(1.3, 1.5, 0.2), build(M, g) {
    table(M, g, 1.2, 0.6, 0.75);
    for (const z of [-0.55, 0.55]) mesh(boxGeo(1.2, 0.06, 0.28).translate(0, 0.45, z), M.wood, g);
    for (const z of [-0.55, 0.55]) for (const x of [-0.5, 0.5]) mesh(boxGeo(0.06, 0.45, 0.2).translate(x, 0.225, z), M.woodDark, g);
    for (const x of [-0.3, 0.25]) { mesh(cylGeo(0.06, 0.055, 0.16, 8).translate(x, 0.86, 0), mat(M, '#8a6a42'), g); mesh(cylGeo(0.055, 0.055, 0.03, 8).translate(x, 0.95, 0), mat(M, '#f3efe4'), g); }
  } },
  { name: 'a hanging inn sign', kind: 'S', at: cam(2.2, -1.3), build(M, g) {
    mesh(cylGeo(0.06, 0.08, 2.6, 8).translate(0, 1.3, 0), M.woodDark, g);
    mesh(boxGeo(0.9, 0.07, 0.07).translate(0.42, 2.45, 0), M.woodDark, g);
    const s = group(g); s.position.set(0.6, 2.4, 0);
    mesh(boxGeo(0.55, 0.45, 0.04).translate(0, -0.3, 0), mat(M, '#7a2a24'), s);
    mesh(cylGeo(0.09, 0.08, 0.2, 8).rotateX(Math.PI / 2).translate(0, -0.3, 0.03), mat(M, KINGDOM_GOLD), s); // a painted tankard
    return (t) => { s.rotation.x = 0.06 * Math.sin(t * 1.3); };
  } },
  { name: 'a serving maid', kind: 'S', at: cam(1.9, 1.6, -0.6), build(M, g, ctx) {
    const P = ctx.rig(M, '#8a3a4a'); g.add(P.root);
    const tray = group(P.root); tray.position.set(0.32, 1.32, 0.15);
    mesh(cylGeo(0.2, 0.2, 0.02, 14), M.wood, tray);
    for (const x of [-0.08, 0.08]) mesh(cylGeo(0.05, 0.045, 0.13, 8).translate(x, 0.075, 0), mat(M, '#8a6a42'), tray);
    return (t) => { P.r.g.rotation.x = -Math.PI + 0.25; P.r.g.rotation.z = 0.15; P.l.g.rotation.x = -0.3 * Math.sin(t * 1.5); P.root.rotation.y = 0.25 * Math.sin(t * 0.6); };
  } },
  { name: 'a roasting spit', kind: 'S', at: cam(1.7, -2.1, 0.3), build(M, g) {
    for (const s of [-1, 1]) mesh(boxGeo(0.05, 0.9, 0.05).rotateZ(s * 0.2).translate(s * 0.5, 0.45, 0), M.iron, g);
    const spit = group(g); spit.position.set(0, 0.85, 0);
    mesh(cylGeo(0.015, 0.015, 1.2, 5).rotateZ(Math.PI / 2), M.iron, spit);
    mesh(new THREE.SphereGeometry(0.16, 10, 8).scale(1.6, 1, 1), mat(M, '#9a5a24'), spit);
    for (let i = 0; i < 5; i++) mesh(boxGeo(0.12, 0.1, 0.12).translate(-0.2 + i * 0.1, 0.05, (i % 2) * 0.06), M.ember, g);
    return (t) => { spit.rotation.x = t * 1.2; };
  } },
  { name: 'a lantern-lit awning', kind: 'S', at: cam(1.7, 1.6), build(M, g) {
    // over the bench and table (level 4)
    posts(M, g, [[-0.8, 0.4], [0.8, 0.4]], 2.2);
    for (let i = 0; i < 6; i++) mesh(boxGeo(1.9 / 6, 0.04, 1.2).rotateX(-0.2).translate(-0.95 + (i + 0.5) * (1.9 / 6), 2.25, -0.1), mat(M, i % 2 ? '#f3efe4' : '#2f6a3a'), g);
    for (const x of [-0.8, 0.8]) { mesh(boxGeo(0.14, 0.2, 0.14).translate(x, 1.9, 0.5), M.iron, g); mesh(boxGeo(0.1, 0.14, 0.1).translate(x, 1.9, 0.5), M.flame, g); }
  } },
  { name: 'a minstrel playing', kind: 'S', at: cam(1.3, -1.0, 0.5), build(M, g, ctx) {
    const P = ctx.rig(M, '#3a5a8a'); g.add(P.root);
    const lute = group(P.body); lute.position.set(0.05, 0.45, 0.32); lute.rotation.set(0, 0, 0.9);
    mesh(new THREE.SphereGeometry(0.15, 10, 8).scale(1, 1.25, 0.45), M.wood, lute);
    mesh(boxGeo(0.05, 0.42, 0.03).translate(0, 0.35, 0), M.woodDark, lute);
    return (t) => { P.r.g.rotation.x = -0.75 + 0.1 * Math.sin(t * 8); P.l.g.rotation.x = -1.1; P.l.g.rotation.z = 0.5; P.head.rotation.z = 0.08 * Math.sin(t * 2); };
  } },
  { name: 'an arch of flowers over the door', kind: 'S', at: cam(2.0, 0), build(M, g) {
    // the inn front is the town's tavern: its keeper's best is a flowered arch over the way to its door
    for (const s of [-1, 1]) mesh(boxGeo(0.1, 2.2, 0.1).translate(s * 0.75, 1.1, 0), M.woodDark, g);
    const arch = new THREE.TorusGeometry(0.75, 0.05, 6, 18, Math.PI).translate(0, 2.2, 0);
    mesh(arch, M.woodDark, g);
    const C = ['#d24d6a', '#e8c53a', '#f3efe4', '#7a4fb0'];
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; mesh(new THREE.SphereGeometry(0.08, 6, 5).translate(0.75 * Math.cos(a), 2.2 + 0.75 * Math.sin(a), 0.05), mat(M, C[i % 4]), g); }
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.06, 6, 5).translate(s * 0.75, 0.3 + i * 0.25, 0.06), mat(M, i % 2 ? '#4d7a3a' : C[(i >> 1) % 4]), g);
  } },
];

// ---- the beggar (comic): his corner against his house's back wall gets cosier; the pieces beside him, never behind ----
const BEGGAR = [
  { name: 'a warm blanket', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1);
    mesh(boxGeo(0.62, 0.55, 0.03).rotateX(0.1).translate(0, 0.55, -0.3), mat(M, '#7a5a8a'), g);
    for (const s of [-1, 1]) mesh(boxGeo(0.03, 0.4, 0.3).translate(s * 0.3, 0.62, -0.15), mat(M, '#7a5a8a'), g);
    for (let i = 0; i < 3; i++) mesh(boxGeo(0.62, 0.03, 0.035).translate(0, 0.38 + i * 0.16, -0.32), mat(M, '#c9a878'), g);
  } },
  { name: 'a wooden bowl', kind: 'W', crowd: false, wear(P, M) {
    const b = tagged(group(P.root), 2); b.position.set(0.45, 0, 0.35);
    mesh(new THREE.SphereGeometry(0.12, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, 0.12, 0), M.wood, b);
    coins(M, b, 0, 0.03, 0, 2);
  } },
  { name: 'a patched hat', kind: 'W', wear(P, M) {
    onHat(P);
    for (const o of [
      mesh(cylGeo(0.27, 0.27, 0.03, 14).translate(0, 1.15, 0), mat(M, '#5a4a3a'), P.hat),
      mesh(cylGeo(0.16, 0.19, 0.22, 12).rotateZ(0.12).translate(0, 1.27, 0), mat(M, '#5a4a3a'), P.hat),
      mesh(boxGeo(0.1, 0.08, 0.02).translate(0.06, 1.28, 0.18), mat(M, '#9b3a3a'), P.hat),
      mesh(boxGeo(0.08, 0.06, 0.02).translate(-0.08, 1.22, 0.185), mat(M, '#3d7a4a'), P.hat),
    ]) o.userData.level = 3;
  } },
  { name: 'a stray dog friend', kind: 'S', at: cam(-0.7, -0.6, 0.6), build(M, g) {
    const d = dog(M, '#9a7a4a'); g.add(d.g);
    return (t) => { d.update(t); d.head.rotation.y = 0.3 * Math.sin(t * 0.5); };
  } },
  { name: 'a straw mattress', kind: 'S', at: cam(-0.05, -1.3, Math.PI / 2), build(M, g) {
    mesh(boxGeo(0.7, 0.14, 1.6).translate(0, 0.07, 0), M.hay, g);
    mesh(boxGeo(0.4, 0.1, 0.25).translate(0, 0.17, -0.6), mat(M, '#c9b48a'), g);
  } },
  { name: 'a little roof of sticks', kind: 'S', at: cam(0, 0), build(M, g) {
    // from the wall over his corner down to two sticks in front
    for (const s of [-1, 1]) mesh(cylGeo(0.03, 0.035, 1.5, 5).translate(s * 0.9, 0.75, 0.6), M.woodDark, g);
    for (let i = 0; i < 9; i++) mesh(cylGeo(0.025, 0.025, 1.2, 5).rotateX(-1.03).translate(-0.85 + i * 0.21, 1.8, 0.1), mat(M, i % 2 ? '#7a5a3a' : '#8a6a42'), g);
  } },
  { name: 'a cooking pot on a fire', kind: 'S', at: cam(-0.9, 0.7), build(M, g) {
    for (let i = 0; i < 5; i++) mesh(cylGeo(0.03, 0.03, 0.4, 5).rotateZ(Math.PI / 2).rotateY(i * 1.25).translate(0, 0.04, 0), M.woodDark, g);
    const f = mesh(new THREE.ConeGeometry(0.12, 0.25, 7).translate(0, 0.14, 0), M.flame, g);
    for (const s of [-1, 1]) mesh(boxGeo(0.03, 0.75, 0.03).translate(s * 0.3, 0.37, 0), M.woodDark, g);
    mesh(cylGeo(0.012, 0.012, 0.65, 4).rotateZ(Math.PI / 2).translate(0, 0.72, 0), M.iron, g);
    mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, Math.PI / 2.4, Math.PI / 1.7).translate(0, 0.52, 0), M.iron, g);
    return (t) => { f.scale.set(1, 0.85 + 0.2 * Math.abs(Math.sin(t * 7)), 1); };
  } },
  { name: 'a rocking chair', kind: 'S', at: cam(-0.8, -1.4, 0.5), build(M, g) {
    const c = group(g);
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.55, 0.025, 4, 12, 1.0).rotateZ(-Math.PI / 2 - 0.5).rotateY(Math.PI / 2).translate(s * 0.22, 0.55, 0), M.woodDark, c);
    mesh(boxGeo(0.48, 0.05, 0.45).translate(0, 0.42, 0), M.wood, c);
    mesh(boxGeo(0.48, 0.6, 0.05).rotateX(-0.2).translate(0, 0.72, -0.24), M.wood, c);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(boxGeo(0.04, 0.38, 0.04).translate(sx * 0.22, 0.22, sz * 0.18), M.woodDark, c);
    return (t) => { c.rotation.x = 0.12 * Math.sin(t * 1.6); };
  } },
  { name: 'a potted flower and a doormat', kind: 'S', at: cam(0.0, 0.95), build(M, g) {
    mesh(cylGeo(0.13, 0.1, 0.22, 10).translate(0, 0.11, 0), M.clay, g);
    mesh(cylGeo(0.012, 0.012, 0.3, 4).translate(0, 0.35, 0), mat(M, '#4d7a3a'), g);
    for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.045, 6, 5).translate(0.06 * Math.cos(i * 1.26), 0.52, 0.06 * Math.sin(i * 1.26)), mat(M, '#d24d6a'), g);
    mesh(new THREE.SphereGeometry(0.04, 6, 5).translate(0, 0.53, 0), mat(M, '#e8c53a'), g);
    mesh(boxGeo(0.7, 0.02, 0.45).translate(-0.6, 0.01, 0.55), mat(M, '#a8823a'), g);
  } },
  { name: 'a tidy hut with a sign COME IN', kind: 'S', at: cam(-0.2, 1.75), build(M, g) {
    // a plank lean-to hut against the wall beside his corner, its door open, the sign over it
    mesh(boxGeo(1.4, 1.7, 0.06).translate(0, 0.85, 0.6), M.wood, g);
    mesh(boxGeo(0.06, 1.7, 1.2).translate(-0.7, 0.85, 0), M.wood, g);
    mesh(boxGeo(0.06, 1.7, 1.2).translate(0.7, 0.85, 0), M.wood, g);
    mesh(boxGeo(1.6, 0.06, 1.5).rotateX(-0.3).translate(0, 1.95, 0.05), M.woodDark, g);
    mesh(boxGeo(0.55, 1.2, 0.04).translate(-0.1, 0.6, 0.64), mat(M, '#3a2a1a'), g); // the doorway
    mesh(boxGeo(0.8, 0.22, 0.03).translate(0, 1.5, 0.66), mat(M, '#efe2c4'), g);
    for (let i = 0; i < 7; i++) mesh(boxGeo(0.06, 0.1, 0.01).translate(-0.3 + i * 0.1, 1.5, 0.68), mat(M, '#3a2a1a'), g); // the painted letters, at a glance
    flowers(M, g, 0.45, 0.95);
  } },
];

// ---- the priest: rosary and stole, then the wayside shrine's yard grows into a chapel front ----
const PRIEST = [
  { name: 'a rosary', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1);
    for (let i = 0; i < 12; i++) { const a = -0.9 + i * 0.16; mesh(new THREE.SphereGeometry(0.018, 6, 4).translate(0.24 * Math.sin(a), 0.78 - 0.32 * Math.cos(a) + 0.32, 0.27), mat(M, '#5a3a22'), g); }
    mesh(boxGeo(0.025, 0.09, 0.02).translate(0, 0.38, 0.28), brass(M), g);
    mesh(boxGeo(0.06, 0.02, 0.02).translate(0, 0.4, 0.28), brass(M), g);
  } },
  { name: 'a new stole', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2);
    for (const x of [-0.1, 0.1]) mesh(boxGeo(0.08, 0.7, 0.02).translate(x, 0.45, 0.29), mat(M, '#7a1f3a'), g);
    for (const x of [-0.1, 0.1]) mesh(boxGeo(0.06, 0.06, 0.025).translate(x, 0.2, 0.3), mat(M, KINGDOM_GOLD), g);
  } },
  { name: 'candles on a stand', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    mesh(cylGeo(0.04, 0.12, 1.0, 8).translate(0, 0.5, 0), M.iron, g);
    mesh(cylGeo(0.3, 0.3, 0.03, 14).translate(0, 1.0, 0), M.iron, g);
    const fl = [];
    for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.22 : 0; mesh(cylGeo(0.02, 0.02, 0.18, 6).translate(r * Math.cos(a), 1.1, r * Math.sin(a)), mat(M, '#f6efe0'), g); fl.push(mesh(new THREE.ConeGeometry(0.015, 0.05, 5).translate(r * Math.cos(a), 1.22, r * Math.sin(a)), M.flame, g)); }
    return (t) => fl.forEach((f, i) => f.scale.setScalar(0.85 + 0.25 * Math.abs(Math.sin(t * 9 + i))));
  } },
  { name: 'a lectern with a big book', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(cylGeo(0.06, 0.1, 1.05, 6).translate(0, 0.52, 0), M.woodDark, g);
    mesh(boxGeo(0.55, 0.05, 0.42).rotateX(-0.4).translate(0, 1.1, 0), M.wood, g);
    for (const s of [-1, 1]) mesh(boxGeo(0.25, 0.04, 0.34).rotateX(-0.4).rotateZ(s * 0.08).translate(s * 0.13, 1.16, 0), mat(M, '#f1e7cf'), g);
    mesh(boxGeo(0.03, 0.3, 0.01).translate(0, 1.0, 0.25), mat(M, '#9b1f24'), g);
  } },
  { name: 'a bell on a frame', kind: 'S', at: cam(2.2, -1.1, 0.1), build(M, g) {
    posts(M, g, [[-0.5, 0], [0.5, 0]], 1.9);
    mesh(boxGeo(1.2, 0.1, 0.1).translate(0, 1.9, 0), M.woodDark, g);
    const b = group(g); b.position.set(0, 1.85, 0);
    mesh(cylGeo(0.12, 0.25, 0.35, 12, 1, true).translate(0, -0.2, 0), brass(M), b);
    mesh(new THREE.SphereGeometry(0.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, -0.03, 0), brass(M), b);
    return (t) => { b.rotation.x = 0.35 * Math.sin(t * 2.2); };
  } },
  { name: 'a flower garden', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    mesh(boxGeo(1.6, 0.12, 0.8).translate(0, 0.06, 0), mat(M, '#5a4030'), g);
    const C = ['#d24d6a', '#e8c53a', '#f3efe4', '#7a4fb0', '#e07a3a'];
    for (let i = 0; i < 18; i++) { const x = -0.7 + (i % 6) * 0.28, z = -0.28 + Math.floor(i / 6) * 0.28; mesh(cylGeo(0.01, 0.01, 0.3, 4).translate(x, 0.27, z), mat(M, '#4d7a3a'), g); mesh(new THREE.SphereGeometry(0.06, 6, 5).translate(x, 0.44, z), mat(M, C[i % 5]), g); }
  } },
  { name: 'an altar boy', kind: 'S', at: cam(1.4, -0.6, -0.3), build(M, g, ctx) {
    const P = ctx.rig(M, '#efe6d0'); g.add(P.root); P.root.scale.setScalar(0.78);
    const c = group(P.r.hand ?? P.r.g); mesh(cylGeo(0.02, 0.02, 0.2, 5).translate(0, -0.05, 0.08), mat(M, '#f6efe0'), c); mesh(new THREE.ConeGeometry(0.015, 0.05, 5).translate(0, 0.07, 0.08), M.flame, c);
    return (t) => { P.r.g.rotation.x = -0.9; P.l.g.rotation.x = -0.6 + 0.05 * Math.sin(t * 2); P.head.rotation.y = 0.25 * Math.sin(t * 0.5); P.hat.rotation.y = P.head.rotation.y; };
  } },
  { name: 'a stone wayside shrine', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    mesh(boxGeo(0.6, 1.3, 0.5).translate(0, 0.65, 0), M.stone, g);
    mesh(gableGeo(0.85, 0.5, 0.7).translate(0, 1.3, 0), M.roofTile, g);
    mesh(boxGeo(0.3, 0.4, 0.05).translate(0, 0.9, 0.24), mat(M, '#3a3a44'), g);
    mesh(boxGeo(0.04, 0.26, 0.02).translate(0, 0.92, 0.27), brass(M), g);
    mesh(boxGeo(0.16, 0.04, 0.02).translate(0, 0.98, 0.27), brass(M), g);
    flowers(M, g, 0, 0.45);
  } },
  { name: 'stained glass on a frame', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g) {
    posts(M, g, [[-0.45, 0], [0.45, 0]], 1.9);
    const C = ['#c0281e', '#2d4f8e', '#e8c53a', '#3d7a4a', '#7a4fb0', '#2d4f8e'];
    for (let i = 0; i < 12; i++) mesh(boxGeo(0.25, 0.25, 0.02).translate(-0.27 + (i % 3) * 0.27, 0.75 + Math.floor(i / 3) * 0.27, 0), new THREE.MeshStandardMaterial({ color: C[i % 6], emissive: C[i % 6], emissiveIntensity: 0.35, roughness: 0.3 }), g);
    mesh(boxGeo(0.86, 0.04, 0.04).translate(0, 1.85, 0), M.woodDark, g);
  } },
  { name: 'a chapel front with a bell tower', kind: 'S', at: cam(3.4, -0.2), build(M, g) {
    mesh(boxGeo(2.6, 2.6, 0.3).translate(0, 1.3, 0), M.stone, g);
    mesh(gableGeo(3.0, 1.2, 1.0).translate(0, 2.6, -0.2), M.roofTile, g);
    mesh(boxGeo(0.8, 1.5, 0.06).translate(0, 0.75, 0.16), M.wood, g);
    mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 1.5, 0.16), M.wood, g);
    mesh(new THREE.CircleGeometry(0.28, 16).translate(0, 2.25, 0.16), mat(M, '#2d4f8e'), g);
    mesh(boxGeo(0.7, 1.4, 0.7).translate(0.95, 3.2, -0.1), M.stone, g); // the bell tower
    mesh(new THREE.ConeGeometry(0.55, 0.9, 4).rotateY(Math.PI / 4).translate(0.95, 4.35, -0.1), M.roofTile, g);
    mesh(boxGeo(0.35, 0.4, 0.05).translate(0.95, 3.4, 0.26), mat(M, '#2a2a2a'), g);
    mesh(boxGeo(0.04, 0.3, 0.04).translate(0.95, 4.95, -0.1), brass(M), g);
    mesh(boxGeo(0.18, 0.04, 0.04).translate(0.95, 4.98, -0.1), brass(M), g);
  } },
];

// ---- the stonemason: chisel and apron, then the mason's yard ----
const STONEMASON = [
  { name: 'a new chisel and mallet', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0.3, 0.38, 0.1);
    mesh(boxGeo(0.02, 0.22, 0.02).translate(0, -0.05, 0), steel(M), g);
    mesh(cylGeo(0.018, 0.018, 0.1, 5).translate(0, 0.1, 0), M.wood, g);
    mesh(cylGeo(0.06, 0.06, 0.14, 8).rotateZ(Math.PI / 2).translate(0, -0.2, 0.08), M.wood, g);
  } },
  { name: 'a leather apron', kind: 'W', wear(P, M) {
    tagged(mesh(boxGeo(0.42, 0.78, 0.02).rotateX(0.06).translate(0, 0.32, 0.3), mat(M, '#6b4a2c'), P.body), 2);
  } },
  { name: 'a stack of dressed blocks', kind: 'S', at: cam(1.5, 1.1, 0.2), build(M, g) {
    for (let i = 0; i < 9; i++) mesh(boxGeo(0.5, 0.3, 0.3).translate(-0.55 + (i % 3) * 0.55, 0.15 + Math.floor(i / 3) * 0.31, (Math.floor(i / 3) % 2) * 0.05), mat(M, i % 2 ? '#c9c2b2' : '#b9b2a2'), g);
  } },
  { name: "a mason's bench", kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    table(M, g, 1.2, 0.55, 0.7, M.stone);
    mesh(boxGeo(0.4, 0.25, 0.3).translate(-0.2, 0.86, 0), mat(M, '#c9c2b2'), g);
    mesh(boxGeo(0.25, 0.02, 0.25).translate(0.35, 0.74, 0), steel(M), g); // a set square
  } },
  { name: 'a carved column', kind: 'S', at: cam(2.2, -1.1), build(M, g) {
    mesh(boxGeo(0.55, 0.18, 0.55).translate(0, 0.09, 0), M.stone, g);
    mesh(cylGeo(0.2, 0.22, 1.7, 12).translate(0, 1.03, 0), mat(M, '#d8d2c2'), g);
    for (let i = 0; i < 4; i++) mesh(new THREE.TorusGeometry(0.21, 0.02, 4, 14).rotateX(Math.PI / 2).translate(0, 0.4 + i * 0.42, 0), mat(M, '#c9c2b2'), g);
    mesh(boxGeo(0.55, 0.18, 0.55).translate(0, 1.97, 0), M.stone, g);
  } },
  { name: 'a hoist with a pulley', kind: 'S', at: cam(3.1, 0.9), build(M, g) {
    for (const s of [-1, 1]) mesh(boxGeo(0.1, 2.6, 0.1).rotateZ(s * 0.18).translate(s * 0.45, 1.27, 0), M.woodDark, g);
    mesh(cylGeo(0.1, 0.1, 0.06, 12).rotateX(Math.PI / 2).translate(0, 2.5, 0), M.iron, g);
    const load = group(g); load.position.set(0, 2.4, 0);
    mesh(cylGeo(0.008, 0.008, 1.0, 4).translate(0, -0.5, 0), mat(M, '#8a7a5a'), load);
    const block = mesh(boxGeo(0.45, 0.3, 0.3), mat(M, '#c9c2b2'), load);
    return (t) => { const u = 0.5 + 0.5 * Math.sin(t * 0.8); block.position.y = -1.0 - 0.9 * u; };
  } },
  { name: 'an apprentice carrying stone', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const P = ctx.rig(M, '#7a6a5a'); g.add(P.root);
    const s = mesh(boxGeo(0.38, 0.25, 0.28), mat(M, '#c9c2b2'), P.root); s.position.set(0, 1.0, 0.35);
    return (t) => { P.r.g.rotation.x = P.l.g.rotation.x = -1.2; P.body.rotation.x = 0.1; P.root.position.z = 0.25 * Math.sin(t * 0.9); s.position.y = 1.0 + 0.03 * Math.sin(t * 6); };
  } },
  { name: 'a statue half-carved', kind: 'S', at: cam(1.3, 2.7, -Math.PI / 2), build(M, g) {
    const c = mat(M, '#d8d2c2');
    mesh(boxGeo(0.7, 0.5, 0.6).translate(0, 0.25, 0), M.stone, g);
    mesh(boxGeo(0.6, 0.9, 0.5).translate(0, 0.95, 0), c, g);
    mesh(cylGeo(0.2, 0.25, 0.45, 10).translate(0, 1.6, 0), c, g);
    mesh(new THREE.SphereGeometry(0.16, 10, 8).translate(0, 1.95, 0), c, g);
  } },
  { name: 'a carved archway', kind: 'S', at: cam(3.3, -0.5), build(M, g) {
    const c = mat(M, '#c9c2b2');
    for (const s of [-1, 1]) mesh(boxGeo(0.4, 1.8, 0.4).translate(s * 0.8, 0.9, 0), c, g);
    mesh(new THREE.TorusGeometry(0.8, 0.2, 6, 14, Math.PI).translate(0, 1.8, 0), c, g);
    mesh(boxGeo(0.25, 0.25, 0.42).translate(0, 2.6, 0), mat(M, '#d8d2c2'), g); // the keystone
  } },
  { name: 'a finished statue on a plinth', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g) {
    const c = mat(M, '#e2dccc');
    mesh(boxGeo(0.8, 0.8, 0.8).translate(0, 0.4, 0), M.stone, g);
    mesh(boxGeo(0.9, 0.1, 0.9).translate(0, 0.85, 0), c, g);
    mesh(cylGeo(0.18, 0.3, 0.9, 10).translate(0, 1.35, 0), c, g); // a robed figure
    mesh(cylGeo(0.2, 0.18, 0.5, 10).translate(0, 2.05, 0), c, g);
    mesh(new THREE.SphereGeometry(0.15, 10, 8).translate(0, 2.45, 0), c, g);
    mesh(boxGeo(0.08, 0.5, 0.08).rotateZ(-0.6).translate(0.3, 2.15, 0.05), c, g); // an arm raised
    mesh(new THREE.SphereGeometry(0.06, 8, 6).translate(0.45, 2.38, 0.05), c, g);
  } },
];

/** Wave 2's ladders (levels.js LADDERS). */
export const WAVE2 = { physician: PHYSICIAN, taxcollector: TAXCOLLECTOR, jester: JESTER, carpenter: CARPENTER, innkeeper: INNKEEPER,
  beggar: BEGGAR, priest: PRIEST, stonemason: STONEMASON };

/**
 * The scenes where a wave 2 trade's set pieces stand (the rest show only the worn ones): a scene out in the town (the
 * market square, the fields, a round of doors, a cart on the move, the tavern's inside) has no room for a yard. `null`:
 * the trade's first scene (JOB_SCENES[job]).
 */
export const SET_SCENES = {
  physician: [null, 'remedies', 'herbs'], taxcollector: [null, 'counting'], jester: [null, 'kids'], carpenter: [null, 'bench', 'saw'],
  innkeeper: ['delivery'], beggar: [null, 'wall'], priest: [null, 'shrine'], stonemason: [null, 'block', 'stack'],
};

/** The scene of a purchase shot, by trade, best first (levels.js levelVariant). */
export const PREFER2 = {
  physician: ['herbs', 'remedies'], taxcollector: ['counting'], jester: ['kids'], carpenter: ['bench', 'saw'], innkeeper: ['delivery'],
  beggar: ['wall'], priest: ['shrine'], stonemason: ['block', 'stack'],
};
