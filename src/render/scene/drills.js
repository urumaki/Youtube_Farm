// Guards in training, so a guard is not always shown the same way: two guards sparring with sword and
// shield in the castle courtyard, or one guard cutting at a straw dummy in their croft. Same interfaces
// as the story scenes ({ group, labels, labelPos, cam, update }) and the work scenes (strikeTimes, sound).
import * as THREE from 'three';
import { CASTLE } from '../../sim/world.js';
import { JOBS } from '../../sim/tiers.js';
import { rand01 } from '../../sim/prng.js';
import { ROYAL } from './textures.js';
import { cylGeo, boxGeo } from './kit.js';
import { particles, rig } from './work.js';
import { wearHero, setPieces, setsIn, CAM_DIR } from './levels.js';
import { person, stride, castTag, ease, clamp01 } from './stories/common.js';
import { reach } from './stories/masterpiece.js';
import { struck } from './howto/arms.js';

const lerp = THREE.MathUtils.lerp;

/** A sword held point first: the blade continues the line of the arm (hand frame, arm along -y). */
let steelM = null; // (bright: in the dark iron of the tools a blade was a black rod, the critic 2026-12-24)
export function sword(M) {
  steelM ??= new THREE.MeshStandardMaterial({ color: '#cdd6dc', roughness: 0.32, metalness: 0.35 });
  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); };
  add(cylGeo(0.022, 0.022, 0.18, 6), M.woodDark); // grip
  add(new THREE.SphereGeometry(0.035, 8, 6).translate(0, 0.1, 0), M.gold); // pommel
  add(boxGeo(0.24, 0.04, 0.05).translate(0, -0.1, 0), M.gold); // cross guard
  add(boxGeo(0.075, 0.86, 0.018).translate(0, -0.55, 0), steelM);
  add(new THREE.ConeGeometry(0.0375, 0.12, 4).rotateX(Math.PI).scale(1, 1, 0.25).translate(0, -1.04, 0), steelM); // point
  return g;
}

/** A round wooden shield with an iron rim and boss, its face along the arm (held forward). */
function shield(M) {
  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); };
  add(cylGeo(0.3, 0.3, 0.05, 16).translate(0, -0.06, 0), M.wood);
  add(new THREE.TorusGeometry(0.3, 0.02, 4, 18).rotateX(Math.PI / 2).translate(0, -0.06, 0), M.iron);
  add(new THREE.SphereGeometry(0.07, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI).translate(0, -0.085, 0), M.iron);
  return g;
}

export function fighter(M, color, { withShield = true } = {}) {
  const P = person(M, color);
  P.r.hand.add(sword(M));
  if (withShield) P.l.hand.add(shield(M));
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.18, 0), M.iron);
  helm.castShadow = true;
  helm.userData.helm = true; // a level's helmet takes its place (levels.js)
  P.body.add(helm);
  return P;
}

// one exchange: the attacker winds up, cuts down at the hit, and recovers; the defender raises sword and
// shield to meet it
export const PERIOD = 1.05, HIT = 0.55;
export function attackArm(u) {
  if (u < 0.4) return lerp(-1.1, -2.9, ease(u / 0.4));
  if (u < HIT) return lerp(-2.9, -1.8, ((u - 0.4) / (HIT - 0.4)) ** 2);
  return lerp(-1.8, -1.1, ease((u - HIT) / (1 - HIT)));
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** The hand of arm `side` at `at`, what it holds pointing along `dir` (root frame): a blade its edge up and down, a shield its face. */
function holdAt(P, side, at, dir) {
  reach(P, side, at); P.root.updateWorldMatrix(true, true);
  const y = dir.clone().normalize().negate(), x = V(0, 1, 0).addScaledVector(y, -y.y).normalize(), z = V().crossVectors(x, y), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  P[side].hand.quaternion.copy(P[side].hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(P.root.getWorldQuaternion(new THREE.Quaternion())).multiply(q));
}
// the blow lands on the top of the other's raised shield (owner 2026-12-28: weapons held at the grip, stopped by what they hit; the blades went
// through the bodies with the arms straight as poles)
const LANDS = { at: V(0.24, 1.53, 0.5), dir: V(0, 0.03, 1) }, READY = { at: V(0.38, 1.06, 0.36), dir: V(-0.05, 0.62, 0.8) };

/**
 * Two guards sparring in the castle courtyard, circling each other; the camera circles with them. Knights spar in the
 * lists of the Tournament Ground once it stands (`at`, owner 2026-10-25).
 */
export function buildSparring({ M, seed, hero, tag = true, at = null }) {
  // between the well and the barracks, off the courtyard path
  const center = at ? at.clone() : new THREE.Vector3(14, CASTLE.ground + 0.15, 4);
  const G = center.y;
  const group = new THREE.Group();
  group.visible = false;
  const pair = new THREE.Group();
  pair.position.copy(center);
  group.add(pair);
  const A = fighter(M, hero ? JOBS[hero.job]?.color || ROYAL.blue : ROYAL.blue);
  const B = fighter(M, '#8f2f2b'); // (the sparring partner in red: two in the same blue could not be told apart, the critic, 2026-12-28)
  pair.add(A.root, B.root);
  const worn = wearHero(A, hero, M); // trade levels (owner 2026-12-02)
  const sparks = particles(28, '#ffd27a', 0.05, true);
  pair.add(sparks);
  const labels = hero && tag ? [castTag(hero, 'Training')] : [];
  const labelPos = new THREE.Vector3();
  const lead = 0.15 * PERIOD; // the first clash comes early in the shot
  const strikeTimes = (t0, t1) => {
    const out = [];
    for (let k = 0; ; k++) {
      const t = t0 + (k + HIT) * PERIOD - lead;
      if (t > t1) break;
      if (t >= t0) out.push(t);
    }
    return out;
  };
  // the pair turns slowly as they circle; the camera stays side on to them, drifting round
  const spin = (u) => 0.6 + 0.8 * u;
  const tmp = new THREE.Vector3();
  return {
    group,
    labels,
    labelPos,
    banner: at ? 'Training in the lists' : 'Training in the yard',
    focus: center.clone().setY(G + 1.2),
    work: { strikeTimes, sound: 'clang' },
    cam(u) {
      const a = spin(u) + 0.45 - 0.7 * u, r = 5.75 - 0.3 * ease(u);
      return { pos: center.clone().add(new THREE.Vector3(Math.sin(a) * r, 1.5, Math.cos(a) * r)), look: center.clone().add(new THREE.Vector3(0, 1.2, 0)) };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      if (!group.visible) return;
      pair.rotation.y = spin(clamp01((t - t0) / (t1 - t0)));
      worn?.(t);
      const c = (t - t0 + lead) / PERIOD, k = Math.floor(c), u = c - k;
      const attacker = k % 2 === 0 ? A : B;
      [A, B].forEach((P, i) => {
        const side = i === 0 ? -1 : 1; // A on -x facing +x, B on +x facing -x
        const attacking = P === attacker;
        const lunge = attacking ? 0.34 * Math.sin(Math.PI * clamp01((u - 0.3) / 0.55)) : -0.14 * Math.sin(Math.PI * clamp01((u - 0.35) / 0.5));
        P.root.position.set(side * (1.05 - lunge), 0, 0);
        P.root.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        stride(P, (t - t0) * 5.5 + i * 1.3, 0.16, { arms: false }); // light footwork
        const up = ease(clamp01(u / 0.36)), fall = clamp01((u - 0.41) / (HIT - 0.41)) ** 2, back = ease(clamp01((u - 0.72) / 0.28)), guard = ease(clamp01((u - 0.1) / 0.3)) * (1 - ease(clamp01((u - 0.72) / 0.26))), knock = u > HIT ? Math.exp(-(u - HIT) * 14) : 0;
        P.body.rotation.set(attacking ? 0.16 * fall * (1 - back) - 0.05 * up * (1 - fall) : -0.06 * guard - 0.05 * knock, attacking ? (0.35 * up - 0.7 * fall) * (1 - back) : 0.3 * guard, 0);
        const blow = struck({ ...LANDS, up: V(0, 1, 0) }, 1.5 * (1 - fall), V(0.43, 1.8, 0.1)), w = attacking ? up * (1 - back) : 0;
        holdAt(P, 'r', READY.at.clone().lerp(blow.at, w).add(V(0, 0, 0.16 * Math.sin(Math.PI * w) * (u < 0.36 ? 1 : 0))), READY.dir.clone().lerp(blow.dir, w));
        holdAt(P, 'l', V(-0.3, 1.02, 0.44).lerp(V(-0.24, 1.18 - 0.05 * knock, 0.54 - 0.04 * knock), attacking ? 0 : guard), V(0, 0.08, 1));
      });
      // sparks where the blades meet, for a quarter second after each clash
      const arr = sparks.geometry.attributes.position.array;
      const age = (u - HIT) * PERIOD;
      for (let i = 0; i < 28; i++) {
        const j = i * 3;
        if (age < 0 || age > 0.28) { arr[j] = arr[j + 1] = arr[j + 2] = 1e4; continue; }
        const r = (q) => rand01(seed, 'spar', k, i, q);
        const ang = r(0) * Math.PI * 2, sp = 1.5 + 2.5 * r(1);
        arr[j] = (k % 2 ? -0.63 : 0.63) + Math.cos(ang) * sp * age;
        arr[j + 1] = 1.52 + (1 + 2 * r(2)) * age - 4.9 * age * age;
        arr[j + 2] = (k % 2 ? 0.24 : -0.24) + Math.sin(ang) * sp * age;
      }
      sparks.geometry.attributes.position.needsUpdate = true;
      pair.updateMatrixWorld(true);
      A.root.getWorldPosition(tmp);
      labelPos.copy(tmp).setY(G + 2.45);
      if (labels[0]) labels[0].pos.copy(labelPos);
    },
  };
}

/** A guard cutting at a straw dummy in their croft; straw flies and the dummy rocks at each cut. */
export function buildDummyDrill({ job, anchor, face, M, seed, id, level = 0, ladder = job, toCam = null }) {
  const group = new THREE.Group();
  group.position.copy(anchor);
  group.rotation.y = face;
  const P = fighter(M, JOBS[job]?.color || ROYAL.blue, { withShield: false });
  group.add(P.root);
  const worn = wearHero(P, { job, ladder, level }, M); // trade levels (owner 2026-12-02)
  const add = (parent, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  // the dummy: a post in the ground with a cross bar for arms, a stuffed sack for a body, a bucket helmet
  const DZ = 1.25, DX = 0.52;
  const dummy = new THREE.Group();
  dummy.position.set(DX, 0, DZ);
  group.add(dummy);
  add(dummy, cylGeo(0.05, 0.06, 1.75, 6).translate(0, 0.87, 0), M.woodDark);
  add(dummy, cylGeo(0.035, 0.035, 0.95, 6).rotateZ(Math.PI / 2).translate(0, 1.42, 0), M.woodDark);
  add(dummy, cylGeo(0.2, 0.24, 0.62, 10).translate(0, 1.12, 0), M.hay);
  add(dummy, new THREE.SphereGeometry(0.15, 10, 8).translate(0, 1.66, 0), M.hay);
  add(dummy, cylGeo(0.13, 0.16, 0.16, 10).translate(0, 1.8, 0), M.iron);
  add(group, cylGeo(0.3, 0.34, 0.06, 10).translate(DX, 0.03, DZ), M.soil);
  // a rack with spare practice swords by the dummy
  for (const x of [-1.2, -0.6]) add(group, boxGeo(0.07, 0.9, 0.07).translate(x, 0.45, -0.6), M.woodDark);
  add(group, boxGeo(0.75, 0.06, 0.07).translate(-0.9, 0.82, -0.6), M.woodDark);
  for (const x of [-1.08, -0.9, -0.72]) add(group, boxGeo(0.05, 0.8, 0.015).translate(x, 0.45, -0.56), M.wood);
  const straw = particles(30, '#d9c27a', 0.07, false);
  group.add(straw);
  // the trade's set pieces (owner 2026-12-03, wave 5: the knight's are seen at the dummy), laid out for a croft camera
  // (levelKit.js CAM_DIR) and turned round the knight toward this shot's camera, as withLevel (work.js) does
  const set = setPieces(group, ladder, ladder === job && setsIn(ladder, 'dummy') ? level : 0, 'work', M, { rig });
  if (toCam) {
    const c = toCam.clone().setY(0).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -face);
    set.group.rotation.y = Math.atan2(c.x, c.z) - Math.atan2(CAM_DIR.x, CAM_DIR.z);
  }
  const period = 1.25, hit = 0.68;
  const offset = rand01(seed, 'drill', id) * period;
  const cycle = (t) => { const c = (t + offset) / period, k = Math.floor(c); return { c, k, u: c - k }; };
  const impact = new THREE.Vector3(DX - 0.24, 1.42, DZ - 0.1);
  group.updateMatrixWorld(true);
  return {
    group,
    focus: group.localToWorld(new THREE.Vector3(DX * 0.5, 1.1, DZ * 0.45)), // the guard and the dummy both in frame
    labelPos: anchor.clone().add(new THREE.Vector3(0, 2.45, 0)),
    face,
    sound: 'straw',
    strikeTimes(t0, t1) {
      const out = [];
      for (let k = Math.floor((t0 + offset) / period) - 1; ; k++) {
        const t = (k + hit) * period - offset;
        if (t > t1) break;
        if (t >= t0) out.push(t);
      }
      return out;
    },
    update(t) {
      worn?.(t);
      set.update(t);
      const { k, u } = cycle(t);
      // a diagonal cut: wind up high on the right, cut across the dummy, follow through low on the left
      let x, z;
      if (u < 0.55) { const q = ease(u / 0.55); x = lerp(-1.95, -2.8, q); z = lerp(0.05, -0.35, q); } // (the blade comes down on the dummy's near shoulder and stops there: it went through him)
      else if (u < 0.72) { const q = ((u - 0.55) / 0.17) ** 2; x = lerp(-2.8, -1.86, q); z = lerp(-0.35, 0, q); }
      else { const q = ease(clamp01((u - 0.8) / 0.2)); x = lerp(-1.86, -1.95, q); z = lerp(0, 0.05, q); }
      P.r.g.rotation.set(x, 0, z);
      if (P.l.elbow) { P.l.g.rotation.set(0.25, 0, -0.5); P.l.elbow.rotation.set(-1.25, 0, 0.5); } else P.l.g.rotation.set(0.45, 0, -0.45); // the free arm bent at the hip, out of the way (straight back, it was a loose log)
      P.body.rotation.x = 0.15 * Math.sin(Math.PI * clamp01((u - 0.5) / 0.4));
      P.body.rotation.y = lerp(0.3, -0.04, clamp01((u - 0.55) / 0.14));
      P.legs[0].rotation.x = 0.3; P.legs[1].rotation.x = -0.25; // fighting stance, one foot forward
      // the dummy rocks back after each cut
      const age = (u - hit) * period + (u < hit ? period : 0);
      dummy.rotation.x = 0.26 * Math.exp(-age * 3.2) * Math.sin(age * 13); dummy.rotation.z = -0.14 * Math.exp(-age * 3.2) * Math.sin(age * 13);
      const arr = straw.geometry.attributes.position.array;
      const sAge = (u - hit) * period;
      for (let i = 0; i < 30; i++) {
        const j = i * 3;
        if (sAge < 0 || sAge > 0.9) { arr[j] = arr[j + 1] = arr[j + 2] = 1e4; continue; }
        const r = (q) => rand01(seed, 'straw', id, k, i, q);
        const ang = -Math.PI * r(0), sp = 0.8 + 1.8 * r(1);
        arr[j] = impact.x + Math.cos(ang) * sp * sAge;
        arr[j + 1] = Math.max(0.03, impact.y + (0.8 + 1.6 * r(2)) * sAge - 4.9 * sAge * sAge);
        arr[j + 2] = impact.z + Math.sin(ang) * sp * 0.6 * sAge - 0.4 * sAge;
      }
      straw.geometry.attributes.position.needsUpdate = true;
    },
  };
}
