// The pieces' kit (trade levels, levels.js and levels2.js): materials, the camera-frame layout, plain animals and props.
import * as THREE from 'three';
import { horseModel } from './horse.js';
import { hound, ox as oxen, donkey as ass, pig as hog } from './beasts.js';
import { hen as fowl } from './fowl.js';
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

// ---- animals (beasts.js, fowl.js) and helpers ----
function dog(M, coat = '#6b4a2b') {
  const { g, head, tail, legs } = hound({ coat }); // the legs trot when the dog moves (it walks at heel: its master's root carries it)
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
/** A horse (horse.js), a little smaller than the ridden ones: { g, head }. */
function horse(M, coat = '#6e4a2c') {
  const g = new THREE.Group(), H = horseModel(mat(M, coat));
  H.g.scale.setScalar(0.9);
  g.add(H.g);
  return { g, head: H.head };
}
/** A draught ox, a little smaller than the caravans'. */
const ox = (M) => { const g = new THREE.Group(), o = oxen({ coat: '#8a6a4a' }); o.g.scale.setScalar(0.78); g.add(o.g); return { g, head: o.head }; };
/** A pit pony. */
const pony = (M) => { const h = horse(M, '#4a3a2a'); h.g.children[0].scale.set(0.68, 0.64, 0.64); return h; };
const donkey = () => ass();
const pig = () => hog();
const hen = (M, color = '#c9a878') => fowl({ color });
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

export { CAM_DIR, mat, steel, brass, KINGDOM_BLUE, KINGDOM_GOLD, cam, mesh, group, dog, pony, horse, ox, donkey, pig, hen, helper, crate, barrel, posts, haystack, onHat, tagged };
