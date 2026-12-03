// The pieces' kit (trade levels, levels.js and levels2.js): materials, the camera-frame layout, plain animals and props.
import * as THREE from 'three';
import { horseModel } from './horse.js';
import { cylGeo, boxGeo } from './kit.js';

/** The direction toward the camera the work-frame layouts are made for (a croft shot: turned 1.1 rad from it, main.js). */
const CAM_DIR = new THREE.Vector3(-Math.sin(1.1), 0, Math.cos(1.1));

const cache = new WeakMap();
/** A plain material of a colour (one per colour and material set). */
function mat(M, color, { metal = 0, rough = 0.85 } = {}) {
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
/** A horse (horse.js), a little smaller than the ridden ones: { g, head }. */
function horse(M, coat = '#6e4a2c') {
  const g = new THREE.Group(), H = horseModel(mat(M, coat));
  H.g.scale.setScalar(0.9);
  g.add(H.g);
  return { g, head: H.head };
}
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

export { CAM_DIR, mat, steel, brass, KINGDOM_BLUE, KINGDOM_GOLD, cam, mesh, group, dog, quadruped, horse, ox, donkey, pig, hen, helper, crate, barrel, posts, haystack, onHat, tagged };
