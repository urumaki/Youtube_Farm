// A sign bought with gold (owner 2026-12-01, the coin shop: "!buy sign", src/sim/simulate.js `diff.signs`): the camera starts
// on the sign at the front corner of the buyer's house, "HOME OF" and the name, and pulls back to the house, the villager
// waving at the door and two neighbours clapping in the street. House frame (houseStage): the street is -z, y up from
// the floor; the sign stands where houses.js puts it in every video (SIGN), its board here carries the name.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { SIGN } from '../houses.js';
import { plaqueTexture } from '../textures.js';
import { person, castTag, ease, clamp01, castPerson } from './common.js';
import { houseStage } from './house.js';

const FOLK = ['#8a6d4f', '#5f7a8a'];

export function buildSign({ story, M, houses }) {
  const who = story.sign;
  const st = who && houseStage(houses, who.house);
  if (!st) return null;
  const { sh, group, toWorld, W, D, wallH } = st;
  group.visible = false;
  const sx = SIGN.x(sh), sz = SIGN.z(sh);
  // the named board, just in front of the plain one of every video
  const board = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.boardW * 0.96, SIGN.boardH * 0.94),
    new THREE.MeshStandardMaterial({ map: plaqueTexture('HOME OF', who.name || ''), roughness: 0.6 }));
  board.position.set(sx, SIGN.boardY, sz + SIGN.boardZ - 0.04);
  board.rotation.y = Math.PI; // facing the street (-z)
  group.add(board);
  const sign = new THREE.Vector3(sx, SIGN.boardY, sz + SIGN.boardZ);
  // the villager at the door, the neighbours in the street to either side (never between the camera and the sign)
  const V = castPerson(M, JOBS[who.job]?.color || '#7a5b3a', who);
  V.root.position.set(-0.4, 0, -D / 2 - 0.9);
  V.root.rotation.y = Math.PI;
  group.add(V.root);
  const folk = FOLK.map((c, i) => {
    const P = person(M, c);
    P.root.position.set(-1.3 - 0.8 * i, 0, -D / 2 - 2.2 - 0.6 * i);
    P.root.rotation.y = Math.PI + (i ? 0.5 : -0.3);
    group.add(P.root);
    return P;
  });
  const tag = { ...castTag(who), hidden: true };
  return {
    group, labels: [tag], banner: 'A new sign by the gate', low: true,
    focus: toWorld(0, wallH * 0.5, -D / 2),
    cam(u) {
      // on the sign from the street, then back to the house front, the sign and the villager side by side
      const k = ease(clamp01((u - 0.3) / 0.6));
      const pos = new THREE.Vector3(sx - 0.1, SIGN.boardY + 0.05, sz - 2.3).lerp(new THREE.Vector3(sx * 0.3, 2.3, -D / 2 - 10.5), k);
      const look = sign.clone().lerp(new THREE.Vector3(sx * 0.3, 2.5, -D / 2), k);
      return { pos: toWorld(pos.x, pos.y, pos.z), look: toWorld(look.x, look.y, look.z) };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0);
      const wave = u > 0.45;
      V.r.g.rotation.set(wave ? -2.7 : -0.2, 0, wave ? 0.45 + 0.3 * Math.sin(t * 9) : 0); // the hand up and out, clear of the face
      V.l.g.rotation.set(-0.2, 0, 0);
      folk.forEach((P, i) => {
        const clap = Math.abs(Math.sin(t * 10 + i));
        P.r.g.rotation.set(-1.3, 0, -0.5 + 0.35 * clap);
        P.l.g.rotation.set(-1.3, 0, 0.5 - 0.35 * clap);
      });
      tag.hidden = u < 0.55; // the sign alone first
      tag.pos.copy(V.root.position).setY(2.35).applyMatrix4(group.matrix);
    },
  };
}
