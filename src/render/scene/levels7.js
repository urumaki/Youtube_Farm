// The Explorer's ten trade levels (owner 2026-12-20: "implementa le tue scelte"; the trade came on 2026-12-19, after the waves): what he
// carries on the road, then his camp, with the map of the known lands at 10. Frames and kinds as in levels.js.
import * as THREE from 'three';
import { cylGeo, boxGeo } from './kit.js';
import { mat, brass, KINGDOM_BLUE, cam, mesh, group, donkey, posts, onHat, tagged } from './levelKit.js';

const EXPLORER = [
  { name: 'a coil of rope at the belt', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1), c = mat(M, '#d8bd84'); g.position.set(0.33, 0.14, 0.02);
    for (const [r, x] of [[0.13, 0], [0.115, 0.035], [0.14, -0.03]]) mesh(new THREE.TorusGeometry(r, 0.02, 6, 18).rotateY(Math.PI / 2).translate(x, 0, 0), c, g);
    mesh(boxGeo(0.12, 0.09, 0.05).translate(0, 0.13, 0), c, g); // the turns that hold it
  } },
  { name: 'a broad hat with a feather', kind: 'W', wear(P, M) {
    onHat(P);
    const felt = mat(M, '#4a5230');
    for (const o of [
      mesh(cylGeo(0.36, 0.37, 0.03, 20).translate(0, 1.19, 0), felt, P.hat),
      mesh(cylGeo(0.16, 0.205, 0.18, 16).translate(0, 1.28, 0), felt, P.hat),
      mesh(cylGeo(0.206, 0.209, 0.045, 16).translate(0, 1.225, 0), mat(M, '#8a2c22'), P.hat),
      mesh(cylGeo(0.2, 0.31, 0.14, 14).translate(0, 0.79, 0), mat(M, '#6b4a2e'), P.hat), // the cowl, down on the shoulders
      mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(0.35, 3.6, 1).rotateX(-0.75).translate(0.2, 1.38, -0.12), mat(M, '#f0ead8'), P.hat),
    ]) o.userData.level = 2;
  } },
  { name: 'a water flask', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 3); g.position.set(0.24, 0.2, 0.22);
    mesh(new THREE.SphereGeometry(0.095, 12, 8).scale(1, 1.15, 0.6), mat(M, '#8a5a30'), g);
    mesh(cylGeo(0.026, 0.034, 0.08, 8).translate(0, 0.14, 0), mat(M, '#5a3a20'), g);
    mesh(new THREE.TorusGeometry(0.096, 0.012, 5, 18).scale(1, 1.15, 1), mat(M, '#3a2616'), g);
  } },
  { name: 'a bedroll on the back', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 4); g.position.set(0, 0.6, -0.44);
    mesh(cylGeo(0.12, 0.12, 0.72, 14).rotateZ(Math.PI / 2), mat(M, KINGDOM_BLUE), g);
    for (const x of [-0.361, 0.361]) mesh(cylGeo(0.075, 0.075, 0.01, 12).rotateZ(Math.PI / 2).translate(x, 0, 0), mat(M, '#e8dcc0'), g);
    for (const x of [-0.2, 0.2]) mesh(new THREE.TorusGeometry(0.125, 0.016, 5, 16).rotateY(Math.PI / 2).translate(x, 0, 0), mat(M, '#4a2e1a'), g);
  } },
  { name: 'a campfire with a pot', kind: 'S', at: cam(1.9, 1.25), build(M, g) {
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; mesh(new THREE.DodecahedronGeometry(0.1).scale(1, 0.7, 1).translate(0.34 * Math.cos(a), 0.05, 0.34 * Math.sin(a)), M.stone, g); }
    for (const a of [0.3, 1.4, 2.5]) mesh(cylGeo(0.035, 0.045, 0.5, 6).rotateZ(Math.PI / 2).rotateY(a).translate(0, 0.07, 0), M.woodDark, g);
    const flames = [[0, 0, 0.3], [0.09, 0.05, 0.2], [-0.08, 0.04, 0.22]].map(([x, z, h]) => { const f = mesh(new THREE.ConeGeometry(0.07, h, 7).translate(0, h / 2, 0), M.flame, g); f.position.set(x, 0.1, z); f.castShadow = false; return f; });
    for (const a of [0.5, 2.6, 4.7]) mesh(cylGeo(0.02, 0.025, 1.22, 5).translate(0, -0.61, 0).rotateZ(0.42).rotateY(a).translate(0, 1.18, 0), M.woodDark, g); // the three legs
    const pot = group(g); pot.position.set(0, 1.16, 0);
    mesh(cylGeo(0.008, 0.008, 0.42, 4).translate(0, -0.2, 0), M.iron, pot);
    mesh(new THREE.SphereGeometry(0.16, 14, 8, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58).translate(0, -0.5, 0), M.iron, pot);
    mesh(new THREE.TorusGeometry(0.156, 0.014, 5, 18).rotateX(Math.PI / 2).translate(0, -0.46, 0), M.iron, pot);
    return (t) => { flames.forEach((f, i) => { f.scale.y = 1 + 0.25 * Math.sin(t * 8 + i * 2); }); pot.rotation.z = 0.04 * Math.sin(t * 1.3); };
  } },
  { name: 'a pack donkey', kind: 'S', at: cam(5.6, -3.9, 0.7), build(M, g) {
    const d = donkey(M);
    g.add(d.g);
    for (const s of [-1, 1]) mesh(boxGeo(0.2, 0.36, 0.55).translate(s * 0.31, 0.78, 0), mat(M, '#9a7a4a'), g); // the bags
    mesh(boxGeo(0.5, 0.05, 0.6).translate(0, 1.02, 0), mat(M, '#8a2c22'), g);
    mesh(cylGeo(0.1, 0.1, 0.6, 10).rotateZ(Math.PI / 2).translate(0, 1.14, 0), mat(M, '#e8dcc0'), g);
    return (t) => { d.head.rotation.x = 0.15 + 0.15 * Math.sin(t * 0.8); };
  } },
  { name: 'a signpost to the new lands', kind: 'S', at: cam(2.7, -1.35), build(M, g) {
    mesh(cylGeo(0.06, 0.075, 2.3, 8).translate(0, 1.15, 0), M.woodDark, g);
    for (const [y, r, s, c] of [[2.0, 0.25, 1, '#c9a060'], [1.68, -0.3, -1, '#b98a50'], [1.36, 0.1, 1, '#c9a060']]) { // an arrow board each way, its lettering a dark line
      const b = group(g); b.position.y = y; b.rotation.y = r;
      mesh(boxGeo(0.72, 0.2, 0.04).translate(s * 0.22, 0, 0.08), mat(M, c), b);
      mesh(cylGeo(0.142, 0.142, 0.04, 4).rotateX(Math.PI / 2).translate(s * 0.58, 0, 0.08), mat(M, c), b);
      mesh(boxGeo(0.42, 0.035, 0.01).translate(s * 0.2, 0, 0.105), mat(M, '#3a2616'), b);
    }
  } },
  { name: 'a travelling tent', kind: 'S', at: cam(7.0, 0.95, 0.25), build(M, g) {
    const cloth = mat(M, '#d9cba4'), L = 2.2, HT = 1.75, half = 1.15, slope = Math.hypot(half, HT), a = Math.atan2(half, HT);
    for (const s of [-1, 1]) mesh(boxGeo(0.03, slope, L).rotateZ(s * a).translate((s * half) / 2, HT / 2, 0), cloth, g);
    const back = new THREE.Shape([[-half, 0], [half, 0], [0, HT]].map((q) => new THREE.Vector2(...q)));
    mesh(new THREE.ShapeGeometry(back).rotateY(Math.PI).translate(0, 0, -L / 2 + 0.02), mat(M, '#9c8c68'), g); // dark inside, a bed of furs
    mesh(cylGeo(0.035, 0.035, L + 0.3, 6).rotateX(Math.PI / 2).translate(0, HT, 0), M.woodDark, g);
    mesh(cylGeo(0.035, 0.04, HT, 6).translate(0, HT / 2, L / 2 + 0.05), M.woodDark, g);
    mesh(boxGeo(0.8, 0.14, 1.5).translate(0, 0.07, -0.1), mat(M, '#6b4a2b'), g);
    for (const s of [-1, 1]) mesh(boxGeo(0.05, 0.16, L).rotateZ(s * a).translate(s * half * 0.94, 0.12, 0), mat(M, '#8a2c22'), g); // the red hem
  } },
  { name: 'a lantern on a pole', kind: 'S', at: cam(3.0, 1.95, 0.5), build(M, g) {
    posts(M, g, [[0, 0]], 1.9);
    mesh(boxGeo(0.4, 0.05, 0.05).translate(0.18, 1.85, 0), M.woodDark, g);
    const lamp = group(g); lamp.position.set(0.33, 1.83, 0);
    mesh(cylGeo(0.006, 0.006, 0.12, 4).translate(0, -0.06, 0), M.iron, lamp);
    mesh(new THREE.ConeGeometry(0.11, 0.09, 8).translate(0, -0.15, 0), brass(M), lamp);
    mesh(cylGeo(0.075, 0.075, 0.17, 8).translate(0, -0.28, 0), M.flame, lamp);
    mesh(cylGeo(0.095, 0.095, 0.03, 8).translate(0, -0.38, 0), brass(M), lamp);
    return (t) => { lamp.rotation.z = 0.06 * Math.sin(t * 1.1); };
  } },
  { name: 'a great map of the known lands', kind: 'S', at: cam(4.2, -0.2), build(M, g) {
    // a hide stretched in a frame, the town in the middle, the river, hills, woods and the roads he walked: flat shapes on it
    posts(M, g, [[-1.15, 0], [1.15, 0]], 2.75);
    for (const y of [1.0, 2.65]) mesh(boxGeo(2.5, 0.08, 0.08).translate(0, y, 0), M.woodDark, g);
    mesh(boxGeo(2.1, 1.5, 0.03).translate(0, 1.83, 0), mat(M, '#e2cf98'), g);
    const put = (geo, c, x, y) => mesh(geo.translate(x, 1.83 + y, 0.024), mat(M, c), g);
    const line = (pts, c, w) => { for (let i = 1; i < pts.length; i++) { const [x1, y1] = pts[i - 1], [x2, y2] = pts[i]; put(boxGeo(Math.hypot(x2 - x1, y2 - y1) + w * 0.6, w, 0.012).rotateZ(Math.atan2(y2 - y1, x2 - x1)), c, (x1 + x2) / 2, (y1 + y2) / 2); } };
    line([[-0.5, 0.73], [-0.34, 0.4], [-0.3, 0.05], [-0.12, -0.16], [0.4, -0.22], [1.0, -0.3]], '#4d7f9a', 0.07);
    for (const end of [[-0.8, 0.3], [0.66, 0.5], [-0.66, -0.5], [0.7, -0.52]]) line([[0, 0], [end[0] * 0.5, end[1] * 0.62], end], '#8a2c22', 0.026); // the roads
    put(cylGeo(0.13, 0.13, 0.02, 12).rotateX(Math.PI / 2), '#b5452f', 0, 0); // the town
    for (const [x, y] of [[0.52, 0.52], [0.68, 0.58], [0.84, 0.5]]) put(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), '#7d7466', x, y); // hills
    for (const [x, y] of [[-0.9, 0.36], [-0.76, 0.42], [-0.82, 0.24], [-0.66, 0.3]]) put(cylGeo(0.075, 0.075, 0.02, 8).rotateX(Math.PI / 2), '#56743a', x, y); // woods
    put(cylGeo(0.15, 0.15, 0.02, 14).rotateX(Math.PI / 2).scale(1.4, 0.75, 1), '#4d7f9a', -0.7, -0.5); // a lake
    for (const [x, y] of [[0.62, -0.5], [0.8, -0.56]]) put(boxGeo(0.12, 0.1, 0.02), '#b5452f', x, y); // a village
  } },
];

/** The Explorer's ladder (levels.js LADDERS). */
export const WAVE7 = { explorer: EXPLORER };
/** Where his camp stands (levels.js setsIn): round the chart's table; by the mule and on the rise he only wears his pieces. */
export const SET_SCENES7 = { explorer: [null, 'chart'] };
/** The scene of a purchase shot (levels.js levelVariant). */
export const PREFER7 = { explorer: ['chart'] };
