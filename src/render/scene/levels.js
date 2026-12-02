// Trade levels (owner 2026-12-02, docs/superpowers/specs/2026-12-02-trade-levels-design.md): each trade has ten pieces,
// one a level, built in order (src/sim/levels.js sells them). A piece is
//  - worn (W): on the worker's rig (hat, apron, armour, a dog at heel), shown wherever that villager is drawn: the work
//    scene, the walls, the river, the stories (wearLevel);
//  - set (S): a prop of the work place. `frame` says where: 'work' (the work scene's own frame: the worker at the origin
//    facing +z, the camera on the -x/+z side, so the pieces stand on the +x side and behind, never between), 'room' (the
//    bakehouse's frame, bakery.js), 'river' (the fisherman's bank and boat, away.js).
// `replaces: k` hides piece k when this one is built (the sail boat replaces the rowing boat).
// Medieval, nothing magic, nobody hurt, no royal or noble insignia.
import * as THREE from 'three';
import { cylGeo, boxGeo, gableGeo } from './kit.js';
import { plateArmor } from './outfits.js';

/** The direction toward the camera the work-frame layouts are made for (a croft shot: turned 1.1 rad from it, main.js). */
export const CAM_DIR = new THREE.Vector3(-Math.sin(1.1), 0, Math.cos(1.1));

const cache = new WeakMap();
/** A plain material of a colour (one per colour and material set). */
export function mat(M, color, { metal = 0, rough = 0.85 } = {}) {
  let c = cache.get(M);
  if (!c) cache.set(M, (c = new Map()));
  const key = `${color}|${metal}|${rough}`;
  if (!c.has(key)) c.set(key, new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough }));
  return c.get(key);
}
const steel = (M) => mat(M, '#b9c0c8', { metal: 0.85, rough: 0.32 });
const brass = (M) => mat(M, '#c99a3c', { metal: 0.8, rough: 0.35 });
const KINGDOM_BLUE = '#2d4f8e', KINGDOM_GOLD = '#d9b13b';

/**
 * A spot of the work frame given as the camera sees it (a croft shot, CAM_DIR): `d` metres behind the worker, `l` to the
 * left of the frame (negative: right, where the work's own props stand), turned `r` from facing the camera. A shot at
 * 7 m shows about 2 m either side of the worker: the pieces stay within that, deeper ones a little wider.
 */
function cam(d, l, r = 0) {
  const bx = -CAM_DIR.x, bz = -CAM_DIR.z, lx = -CAM_DIR.z, lz = CAM_DIR.x; // behind, and the frame's left
  return [bx * d + lx * l, bz * d + lz * l, Math.atan2(CAM_DIR.x, CAM_DIR.z) + r];
}

function mesh(geo, m, parent) { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; }
function group(parent) { const g = new THREE.Group(); parent?.add(g); return g; }

// ---- animals and helpers (low, plain, in the style of kit.js sheep) ----
function dog(M, coat = '#6b4a2b') {
  const g = new THREE.Group(), c = mat(M, coat);
  mesh(boxGeo(0.22, 0.22, 0.55).translate(0, 0.38, 0), c, g);
  const head = group(g); head.position.set(0, 0.55, 0.3);
  mesh(boxGeo(0.18, 0.18, 0.22).translate(0, 0, 0.06), c, head);
  mesh(boxGeo(0.1, 0.09, 0.12).translate(0, -0.04, 0.2), mat(M, '#3a2a1a'), head);
  for (const x of [-0.07, 0.07]) mesh(boxGeo(0.05, 0.1, 0.04).translate(x, 0.12, -0.02), c, head);
  // legs on hip pivots: they trot when the dog moves (it walks at heel: its master's root carries it)
  const legs = [[-0.07, -0.2], [0.07, -0.2], [-0.07, 0.2], [0.07, 0.2]].map(([x, z]) => {
    const L = group(g); L.position.set(x, 0.28, z);
    mesh(boxGeo(0.06, 0.28, 0.06).translate(0, -0.14, 0), c, L);
    return L;
  });
  const tail = group(g); tail.position.set(0, 0.46, -0.27);
  mesh(boxGeo(0.04, 0.04, 0.22).rotateX(-0.7).translate(0, 0.07, -0.08), c, tail);
  const at = new THREE.Vector3(), last = new THREE.Vector3();
  let lastT = null, trot = 0;
  return {
    g, head, tail,
    update: (t) => {
      tail.rotation.y = 0.6 * Math.sin(t * 9);
      head.rotation.x = 0.06 * Math.sin(t * 1.7);
      g.getWorldPosition(at);
      const dt = lastT === null ? 0 : t - lastT;
      const speed = dt > 0 && dt < 0.5 ? at.distanceTo(last) / dt : 0;
      trot += (Math.min(1, speed / 0.8) - trot) * 0.3;
      legs.forEach((L, i) => { L.rotation.x = 0.55 * trot * Math.sin(t * 11 + (i === 0 || i === 3 ? 0 : Math.PI)); });
      last.copy(at); lastT = t;
    },
  };
}
function quadruped(M, { coat, len = 1.4, h = 1.0, w = 0.5, headLen = 0.45, horns = false, snout = null }) {
  const g = new THREE.Group(), c = mat(M, coat);
  mesh(boxGeo(w, h * 0.5, len).translate(0, h * 0.75, 0), c, g);
  const head = group(g); head.position.set(0, h * 0.95, len / 2 + 0.05);
  mesh(boxGeo(w * 0.55, h * 0.32, headLen).translate(0, 0, headLen / 2), c, head);
  if (snout) mesh(boxGeo(w * 0.4, h * 0.16, 0.08).translate(0, -0.03, headLen + 0.03), mat(M, snout), head);
  if (horns) for (const s of [-1, 1]) mesh(cylGeo(0.025, 0.04, 0.3, 6).rotateZ(s * 1.2).translate(s * w * 0.4, h * 0.14, 0.05), mat(M, '#e8dcc0'), head);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(boxGeo(w * 0.22, h * 0.52, w * 0.22).translate(x * w * 0.32, h * 0.26, z * (len / 2 - 0.12)), c, g);
  mesh(boxGeo(0.05, h * 0.4, 0.05).rotateX(0.3).translate(0, h * 0.72, -len / 2 - 0.05), c, g);
  return { g, head };
}
const horse = (M, coat = '#6e4a2c') => quadruped(M, { coat, len: 1.6, h: 1.45, w: 0.5, headLen: 0.6 });
const ox = (M) => quadruped(M, { coat: '#8a6a4a', len: 1.7, h: 1.25, w: 0.72, headLen: 0.45, horns: true, snout: '#d9b8a0' });
const donkey = (M) => quadruped(M, { coat: '#7d7468', len: 1.15, h: 1.0, w: 0.42, headLen: 0.42 });
const pig = (M) => quadruped(M, { coat: '#e7aaa0', len: 0.85, h: 0.55, w: 0.42, headLen: 0.22, snout: '#c77f78' });
function hen(M, color = '#c9a878') {
  const g = new THREE.Group();
  mesh(new THREE.SphereGeometry(0.13, 10, 8).scale(1, 0.9, 1.25).translate(0, 0.2, 0), mat(M, color), g);
  const head = group(g); head.position.set(0, 0.32, 0.12);
  mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(M, color), head);
  mesh(new THREE.ConeGeometry(0.025, 0.06, 6).rotateX(Math.PI / 2).translate(0, 0, 0.07), mat(M, '#e0a020'), head);
  mesh(boxGeo(0.02, 0.05, 0.06).translate(0, 0.06, 0.01), mat(M, '#c0281e'), head);
  for (const x of [-0.04, 0.04]) mesh(cylGeo(0.01, 0.01, 0.1, 4).translate(x, 0.05, 0), mat(M, '#e0a020'), g);
  return { g, head };
}
/** A helper at work (the apprentice, the farmhand, the merchant's boy): a plain rig whose arms the piece moves. */
function helper(M, color, rigFn) {
  const P = rigFn(M, color);
  return P;
}
const crate = (M, parent, x, z, s = 0.5, y = 0) => mesh(boxGeo(s, s * 0.8, s).translate(x, y + s * 0.4, z), M.wood, parent);
function barrel(M, parent, x, z, y = 0) {
  mesh(cylGeo(0.26, 0.26, 0.7, 12).translate(x, y + 0.35, z), M.woodDark, parent);
  for (const yy of [0.12, 0.58]) mesh(new THREE.TorusGeometry(0.265, 0.015, 4, 16).rotateX(Math.PI / 2).translate(x, y + yy, z), M.iron, parent);
}
function posts(M, parent, pts, h) { for (const [x, z] of pts) mesh(cylGeo(0.05, 0.06, h, 6).translate(x, h / 2, z), M.woodDark, parent); }
function haystack(M, parent, x, z, s = 1) { mesh(new THREE.ConeGeometry(0.75 * s, 1.3 * s, 10).translate(x, 0.65 * s, z), M.hay, parent); }

// ---- worn pieces: on the rig P (body frame: the torso up to y 0.8, the head at 1.04, the hat group from 1.12) ----
const onHat = (P) => { for (const c of P.hat.children) if (!c.userData.level) c.visible = false; };
const tagged = (o, k) => { o.userData.level = k; return o; };

const GUARD = [
  { name: 'a spear with a pennant', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1); g.position.set(0.12, 0.5, -0.27); g.rotation.set(0.15, 0, -0.45);
    mesh(cylGeo(0.018, 0.022, 2.0, 6).translate(0, 0.6, 0), M.woodDark, g);
    mesh(new THREE.ConeGeometry(0.04, 0.2, 6).translate(0, 1.7, 0), steel(M), g);
    mesh(boxGeo(0.01, 0.16, 0.3).translate(0, 1.48, -0.15), mat(M, '#b8262b'), g);
  } },
  { name: 'a painted shield', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2); g.position.set(-0.05, 0.5, -0.3); g.rotation.x = 0.1;
    mesh(cylGeo(0.3, 0.3, 0.04, 18).rotateX(Math.PI / 2), mat(M, KINGDOM_BLUE), g);
    mesh(new THREE.TorusGeometry(0.3, 0.02, 4, 20), mat(M, KINGDOM_GOLD, { metal: 0.6, rough: 0.4 }), g);
    mesh(boxGeo(0.07, 0.46, 0.01).translate(0, 0, -0.025), mat(M, KINGDOM_GOLD), g);
    mesh(boxGeo(0.46, 0.07, 0.01).translate(0, 0, -0.025), mat(M, KINGDOM_GOLD), g);
  } },
  { name: 'a steel helmet', kind: 'W', wear(P, M) {
    onHat(P);
    for (const c of P.body.children) if (c.userData.helm) c.visible = false; // the plain iron cap of the walls and the yard
    mesh(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1.05).translate(0, 1.1, 0), steel(M), P.hat).userData.level = 3;
    mesh(new THREE.TorusGeometry(0.205, 0.02, 4, 18).rotateX(Math.PI / 2).translate(0, 1.11, 0), steel(M), P.hat).userData.level = 3;
    mesh(boxGeo(0.03, 0.16, 0.03).translate(0, 1.0, 0.2), steel(M), P.hat).userData.level = 3; // the nasal
  } },
  { name: 'a mail shirt', kind: 'W', wear(P, M) {
    const m = mat(M, '#8d949c', { metal: 0.7, rough: 0.55 });
    const g = tagged(group(P.body), 4);
    mesh(cylGeo(0.3, 0.36, 0.3, 14, 4, true).translate(0, 0.25, 0), m, g); // the skirt below the belt
    mesh(cylGeo(0.215, 0.27, 0.32, 14, 4, true).translate(0, 0.66, 0), m, g);
    for (const arm of [P.r, P.l]) mesh(cylGeo(0.09, 0.1, 0.2, 8).translate(0, -0.1, 0), m, arm.g).userData.level = 4;
  } },
  { name: 'a blue tabard', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 5);
    for (const s of [1, -1]) {
      mesh(boxGeo(0.36, 0.62, 0.02).rotateX(s * 0.08).translate(0, 0.42, s * 0.29), mat(M, KINGDOM_BLUE), g);
      mesh(boxGeo(0.07, 0.46, 0.025).translate(0, 0.46, s * 0.3), mat(M, KINGDOM_GOLD), g);
      mesh(boxGeo(0.26, 0.07, 0.025).translate(0, 0.54, s * 0.3), mat(M, KINGDOM_GOLD), g);
    }
  } },
  { name: 'a sword at the belt', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 6); g.position.set(-0.27, 0.42, 0.05); g.rotation.set(0.35, 0, 0.12);
    mesh(cylGeo(0.035, 0.03, 0.75, 6).translate(0, -0.35, 0), mat(M, '#3a2418'), g); // the scabbard
    mesh(boxGeo(0.2, 0.03, 0.04).translate(0, 0.04, 0), steel(M), g); // the guard
    mesh(cylGeo(0.02, 0.02, 0.14, 6).translate(0, 0.12, 0), mat(M, '#3a2418'), g);
    mesh(new THREE.SphereGeometry(0.035, 8, 6).translate(0, 0.2, 0), brass(M), g);
  } },
  { name: 'a red plume', kind: 'W', wear(P, M) {
    mesh(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 2.6, 0.8).rotateX(-0.6).translate(0, 1.42, -0.08), mat(M, '#c4262b'), P.hat).userData.level = 7;
  } },
  { name: 'a guard dog', kind: 'W', crowd: false, wear(P, M) {
    const d = dog(M, '#4a3524');
    d.g.position.set(0.7, 0, -0.35); // at heel, on the side away from the camera
    d.g.userData.level = 8;
    P.root.add(d.g);
    return d.update;
  } },
  { name: 'a red cloak', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 9);
    mesh(boxGeo(0.58, 1.05, 0.025).rotateX(0.12).translate(0, 0.32, -0.36), mat(M, '#9b1f24'), g);
    mesh(new THREE.SphereGeometry(0.045, 8, 6).translate(0, 0.84, -0.24), brass(M), g);
  } },
  { name: 'full plate armour', kind: 'W', replaces: 4, wear(P, M) {
    const before = new Set(); P.root.traverse((o) => before.add(o));
    plateArmor(P, M, { helmet: false });
    P.root.traverse((o) => { if (!before.has(o)) o.userData.level = 10; });
  } },
];

// ---- the blacksmith: the apron, then the forge yard grows on the +x side and behind ----
const BLACKSMITH = [
  { name: 'a riveted leather apron', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 1);
    mesh(boxGeo(0.4, 0.78, 0.02).rotateX(0.06).translate(0, 0.32, 0.3), mat(M, '#5a3a22'), g);
    for (const [x, y] of [[-0.15, 0.62], [0.15, 0.62], [-0.15, 0.1], [0.15, 0.1]]) mesh(new THREE.SphereGeometry(0.018, 6, 4).translate(x, y, 0.32), brass(M), g);
  } },
  { name: 'a rack of tongs and hammers', kind: 'S', at: cam(1.5, 1.1), build(M, g) {
    posts(M, g, [[-0.5, 0], [0.5, 0]], 1.4);
    mesh(boxGeo(1.1, 0.06, 0.06).translate(0, 1.3, 0), M.woodDark, g);
    for (let i = 0; i < 5; i++) {
      const x = -0.4 + i * 0.2;
      mesh(cylGeo(0.012, 0.012, 0.6, 4).translate(x, 0.98, 0.04), M.iron, g);
      mesh(boxGeo(i % 2 ? 0.1 : 0.05, 0.06, 0.05).translate(x, 0.68, 0.04), M.iron, g);
    }
  } },
  { name: 'a stone quenching trough', kind: 'S', at: cam(1.1, -1.7, 0.3), build(M, g) {
    mesh(boxGeo(1.1, 0.5, 0.5).translate(0, 0.25, 0), M.stone, g);
    mesh(boxGeo(0.95, 0.04, 0.36).translate(0, 0.45, 0), mat(M, '#3d5f70', { metal: 0.2, rough: 0.15 }), g);
  } },
  { name: 'a second anvil, polished', kind: 'S', at: cam(2.1, 1.6, 0.5), build(M, g) {
    mesh(cylGeo(0.2, 0.26, 0.5, 10).translate(0, 0.25, 0), M.woodDark, g);
    mesh(boxGeo(0.25, 0.18, 0.55).translate(0, 0.6, 0), steel(M), g);
    mesh(new THREE.ConeGeometry(0.09, 0.3, 8).rotateX(Math.PI / 2).translate(0, 0.63, 0.42), steel(M), g);
  } },
  { name: 'a grindstone', kind: 'S', at: cam(2.2, -1.1, Math.PI / 2), build(M, g) {
    posts(M, g, [[-0.25, 0], [0.25, 0]], 0.8);
    const wheel = group(g); wheel.position.set(0, 0.8, 0);
    mesh(cylGeo(0.38, 0.38, 0.14, 18).rotateZ(Math.PI / 2), M.stone, wheel);
    mesh(cylGeo(0.03, 0.03, 0.6, 6).rotateZ(Math.PI / 2), M.iron, g).position.y = 0.8;
    return (t) => { wheel.rotation.x = t * 3.2; };
  } },
  { name: 'a rack of blades and horseshoes', kind: 'S', at: cam(3.1, 0.9), build(M, g) {
    mesh(boxGeo(1.4, 0.06, 0.4).translate(0, 0.8, 0), M.wood, g);
    for (const x of [-0.6, 0.6]) mesh(boxGeo(0.06, 0.8, 0.4).translate(x, 0.4, 0), M.woodDark, g);
    for (let i = 0; i < 4; i++) mesh(boxGeo(0.04, 0.75, 0.01).translate(-0.45 + i * 0.3, 1.25, -0.15), steel(M), g);
    for (let i = 0; i < 4; i++) mesh(new THREE.TorusGeometry(0.07, 0.015, 4, 10, Math.PI * 1.5).rotateX(-Math.PI / 2).translate(-0.45 + i * 0.3, 0.85, 0.08), M.iron, g);
  } },
  { name: 'an apprentice at the bellows', kind: 'S', at: cam(2.9, -2.1, 0.5), build(M, g, ctx) {
    const P = ctx.rig(M, '#7d5a3c');
    P.root.position.set(0, 0, 0);
    g.add(P.root);
    const bel = group(g); bel.position.set(0, 0.55, 0.6);
    mesh(boxGeo(0.5, 0.1, 0.7), mat(M, '#4a3020'), bel);
    const top = group(bel); mesh(boxGeo(0.5, 0.05, 0.7).translate(0, 0, 0), M.woodDark, top);
    return (t) => {
      const u = 0.5 + 0.5 * Math.sin(t * 4);
      top.position.y = 0.06 + 0.16 * u;
      top.rotation.x = -0.15 * u;
      P.r.g.rotation.x = P.l.g.rotation.x = -0.9 + 0.35 * u;
      P.body.rotation.x = 0.25 + 0.1 * u;
    };
  } },
  { name: 'a stone forge chimney', kind: 'S', at: cam(3.3, -0.5), build(M, g) {
    mesh(boxGeo(1.5, 1.0, 1.1).translate(0, 0.5, 0), M.stone, g);
    mesh(boxGeo(0.7, 2.6, 0.6).translate(0, 2.3, -0.15), M.stoneDark, g);
    mesh(boxGeo(0.9, 0.12, 0.7).translate(0, 1.04, 0.05), M.stoneDark, g);
    const fire = mesh(boxGeo(0.7, 0.1, 0.5).translate(0, 1.12, 0.1), M.ember, g);
    return (t) => { fire.scale.y = 1 + 0.4 * Math.sin(t * 7); };
  } },
  { name: 'a horse to be shod', kind: 'S', at: cam(1.3, 2.7, -Math.PI / 2), build(M, g) {
    const h = horse(M);
    g.add(h.g);
    posts(M, g, [[0.6, 0.9]], 1.2);
    return (t) => { h.head.rotation.x = 0.1 + 0.08 * Math.sin(t * 0.9); };
  } },
  { name: 'a suit of armour, his masterpiece', kind: 'S', at: cam(3.0, 2.1, 0.3), build(M, g, ctx) {
    const P = ctx.rig(M, '#555555');
    plateArmor(P, M, { helmet: true });
    g.add(P.root);
    mesh(cylGeo(0.4, 0.45, 0.12, 14).translate(0, 0.06, 0), M.woodDark, g);
    P.root.position.y = 0.12;
  } },
];

// ---- the farmer ----
const FARMER = [
  { name: 'a straw hat', kind: 'W', wear(P, M) {
    onHat(P);
    for (const o of [
      mesh(cylGeo(0.36, 0.36, 0.03, 18).translate(0, 1.16, 0), M.hay, P.hat),
      mesh(cylGeo(0.17, 0.2, 0.18, 14).translate(0, 1.26, 0), M.hay, P.hat),
      mesh(cylGeo(0.205, 0.205, 0.04, 14).translate(0, 1.19, 0), mat(M, '#8a2a20'), P.hat),
    ]) o.userData.level = 1;
  } },
  { name: 'hens', kind: 'S', at: [1.8, 0.8, 0], build(M, g) {
    const hens = [[0, 0, 0.4], [0.5, -0.4, 2.2], [-0.2, -0.7, 4]].map(([x, z, r], i) => { const h = hen(M, i === 1 ? '#f1ece0' : '#c9a878'); h.g.position.set(x, 0, z); h.g.rotation.y = r; g.add(h.g); return h; });
    return (t) => hens.forEach((h, i) => { h.head.rotation.x = Math.max(0, Math.sin(t * 3 + i * 2)) * 0.9; h.g.position.x += 0; });
  } },
  { name: 'a wheelbarrow', kind: 'S', at: [2.4, -0.8, 1.1], build(M, g) {
    mesh(boxGeo(0.6, 0.3, 0.8).translate(0, 0.45, 0), M.wood, g);
    mesh(cylGeo(0.18, 0.18, 0.06, 12).rotateZ(Math.PI / 2).translate(0, 0.18, 0.5), M.woodDark, g);
    for (const x of [-0.25, 0.25]) mesh(boxGeo(0.04, 0.04, 0.9).rotateX(-0.25).translate(x, 0.4, -0.55), M.woodDark, g);
    for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.11, 8, 6).translate(-0.15 + (i % 3) * 0.15, 0.62, -0.2 + Math.floor(i / 3) * 0.25), mat(M, '#c66b2a'), g);
  } },
  { name: 'a scarecrow', kind: 'S', at: [3.2, 1.6, -0.4], build(M, g) {
    mesh(cylGeo(0.04, 0.05, 1.9, 6).translate(0, 0.95, 0), M.woodDark, g);
    mesh(cylGeo(0.03, 0.03, 1.2, 6).rotateZ(Math.PI / 2).translate(0, 1.45, 0), M.woodDark, g);
    mesh(boxGeo(0.45, 0.55, 0.25).translate(0, 1.3, 0), mat(M, '#6a7a3a'), g);
    mesh(new THREE.SphereGeometry(0.16, 10, 8).translate(0, 1.78, 0), mat(M, '#d8c690'), g);
    mesh(cylGeo(0.3, 0.3, 0.03, 14).translate(0, 1.9, 0), M.hay, g);
    mesh(new THREE.ConeGeometry(0.15, 0.2, 10).translate(0, 2.02, 0), M.hay, g);
  } },
  { name: 'haystacks', kind: 'S', at: [1.2, -2.4, 0], build(M, g) { haystack(M, g, 0, 0); haystack(M, g, 1.4, -0.3, 0.8); } },
  { name: 'two pigs in a pen', kind: 'S', at: [3.6, -0.6, -0.3], build(M, g) {
    for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) mesh(cylGeo(0.04, 0.04, 0.7, 5).translate(x, 0.35, z), M.woodDark, g);
    for (const s of [-1, 1]) { mesh(boxGeo(1.6, 0.06, 0.04).translate(0, 0.55, s * 0.8), M.wood, g); mesh(boxGeo(0.04, 0.06, 1.6).translate(s * 0.8, 0.55, 0), M.wood, g); }
    const pigs = [[-0.3, 0.1, 0.5], [0.3, -0.3, 2.4]].map(([x, z, r]) => { const p = pig(M); p.g.position.set(x, 0, z); p.g.rotation.y = r; g.add(p.g); return p; });
    return (t) => pigs.forEach((p, i) => { p.head.rotation.x = 0.35 * Math.max(0, Math.sin(t * 2.2 + i * 1.7)); });
  } },
  { name: 'an ox and plough', kind: 'S', at: [2.6, -2.6, -1.0], build(M, g) {
    const o = ox(M); g.add(o.g);
    mesh(boxGeo(0.08, 0.08, 1.4).translate(0, 0.7, -1.5), M.woodDark, g);
    mesh(boxGeo(0.06, 0.6, 0.06).rotateX(0.5).translate(0, 0.35, -2.2), M.woodDark, g);
    mesh(boxGeo(0.25, 0.06, 0.4).rotateX(0.5).translate(0, 0.1, -2.05), M.iron, g);
    return (t) => { o.head.rotation.x = 0.12 * Math.sin(t * 0.7); };
  } },
  { name: 'a small barn', kind: 'S', at: [1.5, -5.0, 0], build(M, g) {
    mesh(boxGeo(3.2, 2.2, 2.4).translate(0, 1.1, 0), mat(M, '#8a3a26'), g);
    mesh(gableGeo(3.4, 2.6, 1.2).translate(0, 2.2, 0), M.roofTile ?? M.woodDark, g);
    mesh(boxGeo(1.2, 1.6, 0.05).translate(0, 0.8, 1.22), M.woodDark, g);
    for (const s of [-1, 1]) mesh(boxGeo(0.06, 1.7, 0.06).rotateZ(s * 0.65).translate(0, 0.8, 1.25), mat(M, '#e9e0cc'), g);
  } },
  { name: 'a farmhand with a pitchfork', kind: 'S', at: [3.9, 0.9, -2.2], build(M, g, ctx) {
    const P = ctx.rig(M, '#7a6d4a'); g.add(P.root);
    const fork = group(P.r.hand); mesh(cylGeo(0.02, 0.02, 1.5, 5).translate(0, -0.2, 0), M.wood, fork);
    for (const x of [-0.05, 0, 0.05]) mesh(cylGeo(0.008, 0.008, 0.25, 4).translate(x, -1.05, 0), M.iron, fork);
    fork.rotation.x = Math.PI / 2;
    haystack(M, g, 0, 0.9, 0.5);
    return (t) => { const u = Math.sin(t * 2.4); P.r.g.rotation.x = -0.7 + 0.5 * u; P.l.g.rotation.x = -0.6 + 0.4 * u; P.body.rotation.x = 0.25 + 0.15 * u; };
  } },
  { name: 'a harvest wagon', kind: 'S', at: [4.6, -3.2, -0.7], build(M, g) {
    mesh(boxGeo(1.6, 0.5, 2.6).translate(0, 0.85, 0), M.wood, g);
    for (const [x, z] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) mesh(cylGeo(0.4, 0.4, 0.08, 14).rotateZ(Math.PI / 2).translate(x, 0.4, z), M.woodDark, g);
    mesh(new THREE.SphereGeometry(0.9, 12, 8).scale(0.95, 0.65, 1.5).translate(0, 1.25, 0), M.hay, g);
    for (let i = 0; i < 4; i++) mesh(cylGeo(0.14, 0.14, 0.5, 8).rotateZ(Math.PI / 2).translate(-0.4 + (i % 2) * 0.8, 1.8, -0.6 + i * 0.4), M.hay, g);
  } },
];

// ---- the baker: worn pieces, then the bakehouse fills (room frame of bakery.js: x -2.5..3.1, z -1.4..3.8) ----
const BAKER = [
  { name: 'a new peel with a brass ferrule', kind: 'W', wear(P, M) {
    mesh(cylGeo(0.03, 0.03, 0.08, 8).translate(0, -0.06, 0), brass(M), P.r.hand).userData.level = 1;
  } },
  { name: 'a floured apron and cap', kind: 'W', wear(P, M) {
    onHat(P);
    const w = mat(M, '#f3efe4');
    mesh(cylGeo(0.2, 0.19, 0.12, 14).translate(0, 1.2, 0), w, P.hat).userData.level = 2;
    mesh(new THREE.SphereGeometry(0.22, 12, 8).scale(1, 0.7, 1).translate(0, 1.3, 0), w, P.hat).userData.level = 2;
    tagged(mesh(boxGeo(0.4, 0.75, 0.02).rotateX(0.06).translate(0, 0.33, 0.3), w, P.body), 2);
  } },
  // the bakehouse camera sees only the strip right of the baker, between the kneading table and the oven (bakery.js `cam`):
  // every piece stands there, so each level shows in the purchase shot
  { name: 'a shelf of loaves', kind: 'S', frame: 'room', at: [0.45, -1.2, 0], build(M, g) {
    // a third shelf on the back wall, above the two the bakehouse has
    mesh(boxGeo(1.9, 0.05, 0.3).translate(0, 2.05, 0), M.woodDark, g);
    for (const x of [-0.7, 0.7]) mesh(boxGeo(0.05, 0.22, 0.05).rotateX(0.6).translate(x, 1.93, -0.06), M.woodDark, g);
    for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.11, 10, 8).scale(1.5, 0.75, 1).translate(-0.75 + i * 0.3, 2.13, 0), mat(M, '#b8742e'), g);
  } },
  { name: 'baskets of rolls', kind: 'S', frame: 'room', at: [1.0, 1.8, 0], build(M, g) {
    for (const [x, z] of [[0, 0], [0.45, 0.08], [-0.45, 0.04]]) {
      mesh(cylGeo(0.2, 0.16, 0.25, 12).translate(x, 0.125, z), M.hay, g);
      for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.07, 8, 6).translate(x - 0.08 + (i % 2) * 0.16, 0.27, z - 0.06 + Math.floor(i / 2) * 0.12), mat(M, '#c8873c'), g);
    }
  } },
  { name: 'a second kneading trough', kind: 'S', frame: 'room', at: [1.65, -0.76, Math.PI / 2], build(M, g) {
    // a short trough in the gap between the back table and the oven, for the helper (level 7) behind it
    mesh(boxGeo(0.42, 0.26, 0.32).translate(0, 0.78, 0), M.wood, g);
    for (const x of [-0.17, 0.17]) mesh(boxGeo(0.05, 0.65, 0.26).translate(x, 0.33, 0), M.woodDark, g);
    mesh(new THREE.SphereGeometry(0.1, 10, 8).scale(1.4, 0.6, 1).translate(0.05, 0.93, 0), mat(M, '#efe2c4'), g);
  } },
  { name: 'pies and cakes', kind: 'S', frame: 'room', at: [0.85, -0.62, 0], build(M, g) {
    // a low table in front of the back shelves; its right end is left free for the celebration cake (level 10)
    mesh(boxGeo(1.2, 0.06, 0.4).translate(0, 0.85, 0), M.wood, g);
    for (const x of [-0.55, 0.55]) mesh(boxGeo(0.06, 0.85, 0.36).translate(x, 0.42, 0), M.woodDark, g);
    for (let i = 0; i < 3; i++) {
      mesh(cylGeo(0.11, 0.1, 0.06, 14).translate(-0.48 + i * 0.22, 0.91, 0), mat(M, i % 2 ? '#a65a28' : '#c98a42'), g);
      if (i % 2) mesh(cylGeo(0.1, 0.1, 0.08, 14).translate(-0.48 + i * 0.22, 0.98, 0), mat(M, '#f3e9df'), g);
    }
  } },
  { name: 'a helper shaping loaves', kind: 'S', frame: 'room', at: [1.65, -1.18, 0], build(M, g, ctx) {
    // in the gap by the oven, behind the second trough (level 5), facing the camera, kneading
    const P = ctx.rig(M, '#e9e1d0'); g.add(P.root);
    const dough = mesh(new THREE.SphereGeometry(0.1, 10, 8).scale(1.4, 0.6, 1), mat(M, '#efe2c4'), g);
    dough.position.set(0, 0.97, 0.42);
    return (t) => { const u = Math.sin(t * 5); P.r.g.rotation.x = P.l.g.rotation.x = -0.95 + 0.15 * u; P.body.rotation.x = 0.25 + 0.05 * u; dough.scale.set(1 + 0.12 * u, 1 - 0.12 * u, 1); };
  } },
  { name: 'a handcart of loaves', kind: 'S', frame: 'room', at: [1.15, 1.0, Math.PI / 2], build(M, g) {
    // 2026-12-02: a second oven had no place in sight; a low cart of loaves stands between the baker and the camera,
    // below the oven's mouth in the frame
    mesh(boxGeo(0.9, 0.06, 0.5).translate(0, 0.36, 0), M.wood, g);
    for (const z of [-0.25, 0.25]) mesh(boxGeo(0.9, 0.12, 0.03).translate(0, 0.45, z), M.woodDark, g);
    for (const z of [-0.29, 0.29]) mesh(cylGeo(0.22, 0.22, 0.04, 14).rotateX(Math.PI / 2).translate(-0.15, 0.22, z), M.woodDark, g);
    mesh(boxGeo(0.04, 0.3, 0.04).translate(0.35, 0.18, 0), M.woodDark, g);
    for (const z of [-0.18, 0.18]) mesh(cylGeo(0.02, 0.02, 0.5, 5).rotateZ(Math.PI / 2 - 0.3).translate(0.66, 0.45, z), M.woodDark, g);
    for (let i = 0; i < 8; i++) mesh(new THREE.SphereGeometry(0.1, 10, 8).scale(1.4, 0.7, 1).translate(-0.3 + (i % 4) * 0.2, 0.46 + Math.floor(i / 4) * 0.06, -0.11 + Math.floor(i / 4) * 0.22), mat(M, i % 3 ? '#b8742e' : '#c8873c'), g);
  } },
  { name: 'strings of pretzels', kind: 'S', frame: 'room', at: [0.9, 0.5, 0], build(M, g) {
    // on a pole hung from the beams, over the second trough
    mesh(cylGeo(0.02, 0.02, 1.3, 5).rotateZ(Math.PI / 2).translate(0, 2.4, 0), M.woodDark, g);
    for (const x of [-0.55, 0.55]) mesh(cylGeo(0.01, 0.01, 0.5, 4).translate(x, 2.65, 0), M.iron, g);
    for (let i = 0; i < 6; i++) mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 12).translate(-0.55 + i * 0.22, 2.23, 0), mat(M, '#9a5a24'), g);
  } },
  { name: 'a tall celebration cake', kind: 'S', frame: 'room', at: [1.25, -0.62, 0], build(M, g) {
    // on the free right end of the pies table (level 6)
    const w = mat(M, '#f6efe6');
    for (const [r, y] of [[0.2, 0.98], [0.15, 1.16], [0.1, 1.32]]) { mesh(cylGeo(r, r, 0.18, 18).translate(0, y, 0), w, g); mesh(new THREE.TorusGeometry(r, 0.018, 4, 18).rotateX(Math.PI / 2).translate(0, y - 0.08, 0), mat(M, '#d24d6a'), g); }
    for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.03, 6, 5).translate(0.07 * Math.cos(i), 1.43, 0.07 * Math.sin(i)), mat(M, '#c0281e'), g);
  } },
];

// ---- the merchant ----
const MERCHANT = [
  { name: 'a fat purse and a feathered cap', kind: 'W', wear(P, M) {
    onHat(P);
    for (const o of [
      mesh(cylGeo(0.23, 0.23, 0.07, 16).translate(0, 1.17, 0), mat(M, '#2f5a3a'), P.hat),
      mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1).translate(0, 1.2, 0), mat(M, '#2f5a3a'), P.hat),
      mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(0.6, 3, 0.6).rotateZ(-0.7).translate(0.17, 1.33, -0.05), mat(M, '#d9b13b'), P.hat),
    ]) o.userData.level = 1;
    const g = tagged(group(P.body), 1); g.position.set(-0.14, 0.34, 0.31); // at the front of the belt
    mesh(new THREE.SphereGeometry(0.08, 10, 8).scale(1, 1.2, 0.8), mat(M, '#6b4426'), g);
    mesh(cylGeo(0.03, 0.05, 0.05, 8).translate(0, 0.1, 0), mat(M, '#6b4426'), g);
  } },
  { name: 'crates and baskets of goods', kind: 'S', at: [2.3, -0.4, 0.3], build(M, g) {
    crate(M, g, 0, 0, 0.55); crate(M, g, 0.6, 0.1, 0.5); crate(M, g, 0.25, 0.05, 0.45, 0.44);
    for (const [x, z] of [[-0.6, 1.2], [-0.1, 1.35]]) {
      mesh(cylGeo(0.22, 0.17, 0.28, 12).translate(x, 0.14, z), M.hay, g);
      for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.06, 8, 6).translate(x - 0.1 + (i % 3) * 0.1, 0.3, z - 0.05 + Math.floor(i / 3) * 0.1), mat(M, '#b3261f'), g);
    }
  } },
  { name: 'bolts of cloth on a rack', kind: 'S', at: [1.6, -1.6, 0.3], build(M, g) {
    posts(M, g, [[-0.55, 0], [0.55, 0]], 1.2);
    for (const [y, c] of [[0.5, '#7b2f8f'], [0.85, '#2f6f8f'], [1.2, '#c9a13b']]) mesh(cylGeo(0.12, 0.12, 1.0, 10).rotateZ(Math.PI / 2).translate(0, y, 0.08), mat(M, c), g);
  } },
  { name: 'a striped awning', kind: 'S', at: [0.2, -1.2, 0], build(M, g) {
    posts(M, g, [[-1.3, -0.4], [1.3, -0.4], [-1.3, 1.6], [1.3, 1.6]], 2.4);
    for (let i = 0; i < 6; i++) mesh(boxGeo(0.44, 0.03, 2.1).rotateX(-0.12).translate(-1.1 + i * 0.44, 2.45, 0.6), mat(M, i % 2 ? '#f0e6d2' : '#b8262b'), g);
  } },
  { name: 'a pack donkey', kind: 'S', at: [3.2, 0.2, -0.8], build(M, g) {
    const d = donkey(M); g.add(d.g);
    for (const s of [-1, 1]) mesh(boxGeo(0.2, 0.35, 0.5).translate(s * 0.32, 0.8, 0), mat(M, '#8a6a3a'), g);
    return (t) => { d.head.rotation.x = 0.15 * Math.sin(t * 1.1); };
  } },
  { name: 'a table of spice jars', kind: 'S', at: [2.4, 1.4, -0.5], build(M, g) {
    mesh(boxGeo(1.2, 0.06, 0.5).translate(0, 0.8, 0), M.wood, g);
    for (const x of [-0.5, 0.5]) mesh(boxGeo(0.06, 0.8, 0.45).translate(x, 0.4, 0), M.woodDark, g);
    ['#c2481f', '#d9a520', '#6e8b3d', '#7a3b1e', '#e2c28a'].forEach((c, i) => { mesh(cylGeo(0.07, 0.08, 0.2, 10).translate(-0.4 + i * 0.2, 0.93, 0), M.clay, g); mesh(cylGeo(0.07, 0.07, 0.03, 10).translate(-0.4 + i * 0.2, 1.04, 0), mat(M, c), g); });
  } },
  { name: 'barrels of wine', kind: 'S', at: [3.0, -1.6, 0], build(M, g) { barrel(M, g, 0, 0); barrel(M, g, 0.6, 0.15); barrel(M, g, 0.3, 0.05, 0.7); } },
  { name: 'a boy calling to customers', kind: 'S', at: [1.2, 2.2, -2.4], build(M, g, ctx) {
    const P = ctx.rig(M, '#3f7a4a'); P.root.scale.setScalar(0.8); g.add(P.root);
    return (t) => { const u = Math.max(0, Math.sin(t * 2.2)); P.r.g.rotation.set(-2.4 * u, 0, -0.3 * u); P.l.g.rotation.x = -0.9 * u; P.hat.rotation.x = -0.15 * u; };
  } },
  { name: 'a covered wagon and horse', kind: 'S', at: [4.4, -2.2, -0.4], build(M, g) {
    mesh(boxGeo(1.4, 0.5, 2.4).translate(0, 0.85, 0), M.wood, g);
    for (const [x, z] of [[-0.75, -0.8], [0.75, -0.8], [-0.75, 0.8], [0.75, 0.8]]) mesh(cylGeo(0.4, 0.4, 0.08, 14).rotateZ(Math.PI / 2).translate(x, 0.4, z), M.woodDark, g);
    mesh(cylGeo(0.75, 0.75, 2.3, 14, 4, true).rotateX(Math.PI / 2).scale(1, 1.1, 1).translate(0, 1.15, 0), mat(M, '#efe6d0'), g);
    const h = horse(M, '#5a3f28'); h.g.position.set(0, 0, 2.3); g.add(h.g);
    return (t) => { h.head.rotation.x = 0.1 * Math.sin(t * 0.8); };
  } },
  { name: 'a hanging sign and banners', kind: 'S', at: [1.5, -2.6, 0], build(M, g) {
    posts(M, g, [[-1.1, 0], [1.1, 0]], 3.0);
    mesh(boxGeo(2.4, 0.08, 0.08).translate(0, 2.9, 0), M.woodDark, g);
    mesh(boxGeo(1.1, 0.6, 0.05).translate(0, 2.4, 0), mat(M, '#2f5a3a'), g);
    mesh(new THREE.SphereGeometry(0.16, 12, 8).scale(1, 1, 0.3).translate(0, 2.4, 0.04), brass(M), g); // a coin painted gold
    for (const s of [-1, 1]) mesh(boxGeo(0.4, 1.0, 0.02).translate(s * 1.1, 2.3, 0.08), mat(M, s > 0 ? '#b8262b' : '#2d4f8e'), g);
  } },
];

// ---- the fisherman: worn pieces, then the bank and the boat (away.js, frame 'river': the jetty's, origin at its land end on
// the deck, +z out over the water, x along the bank; the pieces stand on the ground behind him, z < 0, the camera is out
// over the water) ----
const FISHERMAN = [
  { name: 'a better rod', kind: 'W', wear(P, M) { mesh(cylGeo(0.03, 0.03, 0.12, 8).translate(0, -0.04, 0), brass(M), P.r.hand).userData.level = 1; } },
  { name: 'a wicker creel', kind: 'W', wear(P, M) {
    const g = tagged(group(P.body), 2); g.position.set(0.2, 0.32, -0.22);
    mesh(boxGeo(0.3, 0.26, 0.2), M.hay, g);
    mesh(boxGeo(0.32, 0.03, 0.22).translate(0, 0.14, 0), M.wood, g);
    mesh(boxGeo(0.03, 0.6, 0.02).rotateZ(0.6).translate(-0.1, 0.25, 0), mat(M, '#5a3a22'), g);
  } },
  { name: 'waders and a wide hat', kind: 'W', wear(P, M) {
    onHat(P);
    for (const o of [mesh(cylGeo(0.34, 0.34, 0.03, 16).translate(0, 1.17, 0), mat(M, '#4f5a3a'), P.hat), mesh(cylGeo(0.18, 0.21, 0.16, 14).translate(0, 1.26, 0), mat(M, '#4f5a3a'), P.hat)]) o.userData.level = 3;
    const w = mat(M, '#3d4a32');
    for (const leg of [...(P.legs || []), ...(P.legs2 || []).flatMap((L) => [L.hip, L.knee])]) mesh(cylGeo(0.095, 0.095, 0.3, 8).translate(0, -0.15, 0), w, leg).userData.level = 3;
  } },
  { name: 'a net drying on poles', kind: 'S', frame: 'jetty', at: [-0.78, -1.9, Math.PI / 2], build(M, g) {
    // along the jetty's side, behind him: two poles at the deck's edge, the net hung between them down over the side
    posts(M, g, [[-0.8, 0], [0.8, 0]], 1.5);
    mesh(boxGeo(1.6, 0.05, 0.05).translate(0, 1.45, 0), M.woodDark, g);
    mesh(boxGeo(1.55, 1.6, 0.02).translate(0, 0.62, 0.03), mat(M, '#7c7060', { rough: 1 }), g);
    for (let i = 0; i < 7; i++) mesh(boxGeo(1.55, 0.012, 0.03).translate(0, -0.1 + i * 0.22, 0.045), M.gear, g);
  } },
  { name: 'a rowing boat', kind: 'S', frame: 'river', boat: 'row', at: [2.8, 1.2, 0.3] },
  { name: 'a sail boat', kind: 'S', frame: 'river', boat: 'sail', replaces: 5, at: [2.8, 1.2, 0.3] },
  { name: 'a fish-smoking rack', kind: 'S', frame: 'river', at: [2.6, -1.9, -0.3], build(M, g) {
    posts(M, g, [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]], 1.5);
    for (const y of [1.0, 1.4]) mesh(boxGeo(1.3, 0.04, 0.04).translate(0, y, 0), M.woodDark, g);
    for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.06, 6, 5).scale(0.7, 2.4, 0.7).translate(-0.5 + i * 0.2, i % 2 ? 0.85 : 1.25, 0), mat(M, '#a88148', { metal: 0.3, rough: 0.5 }), g);
    mesh(boxGeo(0.5, 0.1, 0.5).translate(0, 0.05, 0), M.ember, g);
  } },
  { name: 'a helper hauling nets', kind: 'S', frame: 'jetty', at: [0.35, -2.3, Math.PI / 2], build(M, g, ctx) {
    // on the jetty behind him, hauling a net up over its side
    const P = ctx.rig(M, '#4f6a7a'); g.add(P.root);
    const net = mesh(new THREE.SphereGeometry(0.3, 10, 8).scale(1.2, 0.5, 1), mat(M, '#7c7060'), g); net.position.set(0, 0.15, 0.6);
    return (t) => { const u = Math.sin(t * 1.8); P.r.g.rotation.x = P.l.g.rotation.x = -1.1 + 0.6 * u; P.body.rotation.x = 0.35 + 0.15 * u; };
  } },
  { name: 'a boathouse', kind: 'S', frame: 'river', at: [-3.6, -2.8, 0.2], build(M, g) {
    // a plank shed open toward the water, oars and a spare net inside
    for (const x of [-1.1, 1.1]) mesh(boxGeo(0.08, 1.9, 2.4).translate(x, 0.95, 0), M.wood, g);
    mesh(boxGeo(2.3, 1.9, 0.08).translate(0, 0.95, -1.18), M.wood, g);
    mesh(gableGeo(2.7, 2.8, 0.9).rotateY(Math.PI / 2).translate(0, 1.9, 0), M.woodDark, g);
    for (const x of [-0.6, -0.45]) mesh(cylGeo(0.025, 0.025, 1.9, 6).rotateZ(0.15).translate(x, 0.95, -1.05), M.wood, g);
    mesh(new THREE.SphereGeometry(0.3, 10, 8).scale(1.4, 0.6, 1), mat(M, '#7c7060'), g).position.set(0.5, 0.18, -0.6);
  } },
  { name: 'a fishing cog with a red sail', kind: 'S', frame: 'river', boat: 'cog', replaces: 6, at: [2.8, 1.2, 0.3] },
];

/** The ten pieces of each trade (wave 1, owner 2026-12-02). */
export const LADDERS = { guard: GUARD, blacksmith: BLACKSMITH, farmer: FARMER, baker: BAKER, merchant: MERCHANT, fisherman: FISHERMAN };

/** The pieces in force at `level` (a replaced piece left out). */
export function piecesAt(job, level) {
  const L = LADDERS[job];
  if (!L) return [];
  const n = Math.max(0, Math.min(10, level | 0));
  const gone = new Set(L.slice(0, n).filter((p) => p.replaces).map((p) => p.replaces - 1));
  return L.slice(0, n).map((p, i) => ({ ...p, k: i + 1 })).filter((p) => !gone.has(p.k - 1));
}

/** The name of a level's piece ("a sail boat"), for the purchase shot and the narrator. */
export const pieceName = (job, level) => LADDERS[job]?.[level - 1]?.name ?? null;

/**
 * Puts the worn pieces of `who` ({ job, level }) on the rig P. Returns an update(t) for the pieces that move (the dog),
 * or null. Safe to call once per rig. `crowd`: a rig among others in a story (stories/common.js castPerson), where the
 * pieces that stand beside the villager (the dog, `crowd: false`) are left out.
 */
export function wearLevel(P, who, M, { crowd = false } = {}) {
  if (!P || !who?.level || P.userData?.levelWorn) return null;
  (P.userData ??= {}).levelWorn = true;
  const ups = [];
  for (const p of piecesAt(who.job, who.level)) if (p.kind === 'W' && !(crowd && p.crowd === false)) { const u = p.wear(P, M); if (u) ups.push(u); }
  return ups.length ? (t) => ups.forEach((u) => u(t)) : null;
}

/**
 * The set pieces of `job` at `level` for one frame ('work', 'room', 'river'), in a new group of `parent`'s frame.
 * ctx.rig(M, color) makes a helper's rig. Returns { group, update(t), boat } (boat: the boat piece in force, or null).
 */
export function setPieces(parent, job, level, frame, M, ctx) {
  const g = new THREE.Group();
  g.userData.levelPieces = true;
  parent.add(g);
  const ups = [];
  let boat = null;
  for (const p of piecesAt(job, level)) {
    if (p.kind !== 'S' || (p.frame || 'work') !== frame) continue;
    if (p.boat) { boat = p; continue; }
    const pg = new THREE.Group();
    pg.position.set(p.at[0], 0, p.at[1]);
    pg.rotation.y = p.at[2] || 0;
    g.add(pg);
    const u = p.build(M, pg, ctx);
    if (u) ups.push(u);
  }
  return { group: g, boat, update: (t) => ups.forEach((u) => u(t)) };
}

/** wearLevel for a scene's hero ({ job, ladder?, level }, main.js): the update of the moving pieces, or null. */
export const wearHero = (P, hero, M) => (hero?.level ? wearLevel(P, { job: hero.ladder ?? hero.job, level: hero.level }, M) : null);

/**
 * The scene of a level's purchase shot (timeline.js): where the new piece shows best, among the trade's scenes that are
 * ready (`ready(variant)`, sim/scenes.js sceneReady). null: no shot.
 */
export function levelVariant(job, level, ready = () => true) {
  const boat = job === 'fisherman' && LADDERS.fisherman[level - 1]?.boat && LADDERS.fisherman[level - 1].boat !== 'row';
  const PREFER = { guard: ['walls', 'wall2', 'dummy'], blacksmith: ['anvil', 'quench'], farmer: ['hoe', 'sow', 'scythe'], baker: ['knead', 'oven'],
    merchant: ['stall', 'cart'], fisherman: boat ? ['boat', 'rod'] : ['rod', 'net'] };
  return (PREFER[job] || []).find((v) => ready(v)) ?? null;
}

/** The boat of a fisherman's level in the boat scene: 'row' (the rowing boat, as before), 'sail', 'cog'; null below 5. */
export function boatOf(level) {
  const b = piecesAt('fisherman', level).find((p) => p.boat);
  return b ? b.boat : null;
}

/**
 * Dresses a rowing boat (away.js rowboat, bow at +z) for its level: 'sail' a mast forward with the sail furled on its yard
 * (lowered while fishing, clear of the man at the thwart), 'cog' a bigger hull, a taller mast, the red sail furled, a
 * blue pennant and a raised deck aft.
 */
export function rigBoat(boatG, kind, M) {
  if (kind !== 'sail' && kind !== 'cog') return;
  const big = kind === 'cog';
  if (big) boatG.scale.set(1.35, 1.2, 1.4);
  const s = big ? 1 / 1.2 : 1, H = (big ? 3.0 : 2.3) * s, Z = 1.0;
  const g = group(boatG);
  mesh(cylGeo(0.045, 0.055, H, 6).translate(0, H / 2 + 0.1, Z), M.woodDark, g); // the mast
  mesh(cylGeo(0.025, 0.025, big ? 1.5 : 1.15, 6).rotateZ(Math.PI / 2).translate(0, H - 0.15 * s, Z), M.woodDark, g); // the yard
  mesh(cylGeo(0.1, 0.1, big ? 1.4 : 1.05, 10).rotateZ(Math.PI / 2).translate(0, H - 0.27 * s, Z), mat(M, big ? '#a82a24' : '#efe6d0'), g); // the sail, furled
  if (big) {
    mesh(boxGeo(0.02, 0.22, 0.5).translate(0, H + 0.0, Z - 0.25), mat(M, KINGDOM_BLUE), g); // the pennant
    mesh(boxGeo(1.0, 0.45, 0.6).translate(0, 0.45, -1.1), M.wood, g); // the deck aft
    mesh(boxGeo(1.05, 0.06, 0.65).translate(0, 0.7, -1.1), M.woodDark, g);
  }
}
