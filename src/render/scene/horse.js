// The kingdom's horse (owner 2026-12-03: "the horse is unwatchable, remake it as you did the stag"): one model for every
// horse on screen (the stablehand's, the lunge, the royal carriage, the joust, the ambush cart, the level pieces). A deep
// barrel between a round chest and a rounded croup, an arched neck with a crest mane, a long head with a darker muzzle,
// ears and a forelock, legs with a knee (a hock behind) over hooves, and a full tail. Faces +z, hooves at y = 0, the back
// at ~1.6 m (where the old box horse's back was: saddles and riders sit as before).
import * as THREE from 'three';
import { horseOn } from './beasts.js';

/**
 * A horse. coat: the coat's material; mane: the mane, tail and forelock (dark brown by default); blaze: a white stripe
 * down the face; socks: white socks on the hind legs. Returns { g, body, neck, head, tail, legs } (legs in the old box model's order:
 * the hind legs at -x and +x, then the front legs at -x and +x; each turns about x at the hip or the shoulder,
 * `leg.rotation.x`, as before). The head turns about x at the poll (+: nose down); the neck about x at the withers.
 */
export function horseModel(coat, { mane = null, blaze = false, socks = false } = {}) {
  const hex = (m) => `#${m.color.getHexString()}`, g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  return { g, body, ...horseOn(body, hex(coat), mane ? hex(mane) : '#2a1c12', { blaze, socks }) };
}
