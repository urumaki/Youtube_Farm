// The kingdom's horse (owner 2026-12-03: "the horse is unwatchable, remake it as you did the stag"): one model for every
// horse on screen (the stablehand's, the lunge, the royal carriage, the joust, the ambush cart, the level pieces). A deep
// barrel between a round chest and a rounded croup, an arched neck with a crest mane, a long head with a darker muzzle,
// ears and a forelock, legs with a knee (a hock behind) over hooves, and a full tail. Faces +z, hooves at y = 0, the back
// at ~1.6 m (where the old box horse's back was: saddles and riders sit as before).
import * as THREE from 'three';
import { cylGeo } from './kit.js';

const UP = new THREE.Vector3(0, 1, 0);
const std = (color, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough });
const shared = {};
const once = (key, color, rough) => (shared[key] ??= std(color, rough));

/**
 * A horse. coat: the coat's material; mane: the mane, tail and forelock (dark brown by default); blaze: a white stripe
 * down the face; socks: white socks on the hind legs. Returns { g, body, neck, head, tail, legs } (legs in the old box model's order:
 * the hind legs at -x and +x, then the front legs at -x and +x; each turns about x at the hip or the shoulder,
 * `leg.rotation.x`, as before). The head turns about x at the poll (+: nose down); the neck about x at the withers.
 */
export function horseModel(coat, { mane = null, blaze = false, socks = false } = {}) {
  const hair = mane ?? once('mane', '#2a1c12', 0.95);
  const dark = once('hoof', '#1f1a16', 0.6), white = once('white', '#f2efe8', 0.9), eye = once('eye', '#120d0a', 0.4);
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const add = (geo, m, parent = body) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
  const seg = (p, q, rp, rq, m, parent) => { // a tapered limb from point p (radius rp) to point q (radius rq)
    const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), dir = B.clone().sub(A), len = dir.length();
    const o = add(cylGeo(rq, rp, len, 9), m, parent);
    o.quaternion.setFromUnitVectors(UP, dir.normalize());
    o.position.copy(A).add(B).multiplyScalar(0.5);
    return o;
  };
  // the body: barrel, chest and croup
  add(new THREE.SphereGeometry(0.33, 16, 12).scale(0.8, 0.92, 2.3).translate(0, 1.3, -0.02), coat); // the barrel
  add(new THREE.SphereGeometry(0.3, 14, 12).scale(0.88, 1.05, 0.95).translate(0, 1.3, 0.56), coat); // the chest
  add(new THREE.SphereGeometry(0.31, 14, 12).scale(0.92, 1.0, 1.05).translate(0, 1.36, -0.55), coat); // the croup
  add(new THREE.SphereGeometry(0.19, 12, 8).scale(1.25, 0.8, 1.5).translate(0, 1.47, 0.38), coat); // the withers
  // the neck: arched up and forward from the withers, with a crest mane; the head on its own joint at the poll
  const neck = new THREE.Group();
  neck.position.set(0, 1.48, 0.68);
  body.add(neck);
  seg([0, -0.06, -0.02], [0, 0.5, 0.36], 0.2, 0.11, coat, neck);
  add(new THREE.SphereGeometry(0.16, 10, 8).scale(0.85, 1.2, 1).translate(0, 0.1, 0.12), coat, neck); // the throat
  for (let i = 0; i < 6; i++) { // the mane: tufts along the crest
    const u = i / 5;
    add(new THREE.BoxGeometry(0.06, 0.2, 0.13).rotateX(-0.6).translate(0, 0.12 + 0.44 * u, -0.12 + 0.36 * u - 0.03 * Math.sin(u * 3)), hair, neck);
  }
  const head = new THREE.Group();
  head.position.set(0, 0.5, 0.38);
  neck.add(head);
  add(new THREE.SphereGeometry(0.12, 12, 10).scale(0.85, 1, 1.15).translate(0, 0.02, 0), coat, head); // the skull
  seg([0, 0.02, 0.04], [0, -0.3, 0.34], 0.105, 0.075, coat, head); // the face, down to the muzzle
  add(new THREE.SphereGeometry(0.085, 10, 8).scale(0.95, 0.85, 1.1).translate(0, -0.3, 0.35), once('muzzle', '#3a2e28', 0.8), head);
  for (const s of [-1, 1]) {
    add(new THREE.SphereGeometry(0.018, 6, 5).translate(s * 0.045, -0.3, 0.43), eye, head); // nostrils
    add(new THREE.SphereGeometry(0.024, 8, 6).translate(s * 0.095, 0.0, 0.06), eye, head); // eyes
    add(new THREE.ConeGeometry(0.04, 0.16, 6).scale(1, 1, 0.6).rotateX(-0.2).rotateZ(s * -0.25).translate(s * 0.06, 0.16, -0.04), coat, head); // ears
  }
  add(new THREE.BoxGeometry(0.1, 0.14, 0.05).rotateX(0.5).translate(0, 0.08, 0.11), hair, head); // the forelock
  if (blaze) seg([0, 0.05, 0.12], [0, -0.26, 0.4], 0.035, 0.03, white, head).position.y += 0.012;
  // the legs: front with a knee, hind with a hock bent back, each from the shoulder or the hip
  const legs = [[-0.16, -0.6, 1], [0.16, -0.6, 1], [-0.15, 0.55, 0], [0.15, 0.55, 0]].map(([x, z, hind]) => {
    const leg = new THREE.Group();
    leg.position.set(x, 1.2, z);
    body.add(leg);
    const sock = hind && socks ? white : coat;
    if (hind) {
      seg([0, 0.05, 0.02], [0, -0.55, -0.16], 0.13, 0.065, coat, leg); // the thigh and gaskin
      seg([0, -0.55, -0.16], [0, -1.0, -0.08], 0.045, 0.04, sock, leg); // the cannon, from the hock
    } else {
      seg([0, 0.02, 0], [0, -0.55, 0.02], 0.1, 0.06, coat, leg); // the forearm
      seg([0, -0.55, 0.02], [0, -1.0, 0.0], 0.045, 0.04, coat, leg); // the cannon, from the knee
    }
    const fz = hind ? -0.08 : 0;
    add(new THREE.SphereGeometry(0.05, 8, 6).translate(0, -1.0, fz), sock, leg); // the fetlock
    seg([0, -1.0, fz], [0, -1.1, fz + 0.04], 0.045, 0.05, sock, leg); // the pastern
    add(cylGeo(0.055, 0.068, 0.1, 10).translate(0, -1.15, fz + 0.05), dark, leg); // the hoof
    return leg;
  });
  // the tail: a full switch from the top of the croup
  const tail = new THREE.Group();
  tail.position.set(0, 1.55, -0.86);
  body.add(tail);
  seg([0, 0, 0], [0, -0.18, -0.12], 0.05, 0.06, hair, tail);
  seg([0, -0.16, -0.11], [0, -0.8, -0.2], 0.07, 0.11, hair, tail);
  return { g, body, neck, head, tail, legs };
}
