// A falconer's day (owner 2026-12-14, src/sim/stories.js `falconer`): takes the whole video, keeping the counter and the
// day line at the start, then the usual wide shot, goal and call to action. One named falconer in the hunters' clearing
// outside the Second Wall (wall.js `huntSpot`), facing the town. 'glove': morning, the hooded falcon on the glove; the hood
// comes off and the falcon takes wing. 'climb': from behind the falcon as it climbs out over the trees toward the town.
// 'pov': through the falcon's eyes, gliding over the roofs and round the castle. 'over': behind it again, circling high over
// the kingdom. 'stoop': back in the clearing, the falconer swings the lure and the falcon dives on it. 'return': on the
// glove again, a scrap of meat, the falconer's name over them.
// The flight is one curve in the world (FLIGHT), the falcon at s 0..1 on it; each shot runs its own stretch of s.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { huntSpot } from '../../../sim/wall.js';
import { CASTLE } from '../../../sim/world.js';
import { versionOf } from '../../../sim/stories.js';
import { boxGeo, cylGeo } from '../kit.js';
import { thiefShot } from './falconThief.js';
import { castPerson, castTag, ease, clamp01, stride } from './common.js';

export const FALCONER_SHOTS = [['glove', 0, 4.5], ['climb', 4.5, 8], ['pov', 8, 13], ['over', 13, 17], ['stoop', 17, 20.5], ['return', 20.5, 23.5]];
const STRETCH = { glove: [0, 0.03], climb: [0.03, 0.24], pov: [0.24, 0.56], over: [0.56, 0.78], stoop: [0.78, 0.985], return: [0.985, 1] };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let plumage = null;
/** The falcon: a big brown bird, a pale breast, dark wing tips; `hood`: the leather hood on its head. */
export function falcon(M) {
  plumage ??= new THREE.MeshStandardMaterial({ color: '#6b5440', roughness: 0.85 });
  const bird = new THREE.Group();
  const part = (geo, m, parent = bird) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; parent.add(o); return o; };
  part(new THREE.SphereGeometry(0.11, 10, 8).scale(0.85, 0.9, 1.7), plumage);
  part(new THREE.SphereGeometry(0.075, 8, 6).translate(0, 0.07, 0.17), plumage);
  part(new THREE.ConeGeometry(0.025, 0.06, 5).rotateX(Math.PI / 2).translate(0, 0.06, 0.25), M.gold);
  part(new THREE.SphereGeometry(0.08, 8, 6).scale(1, 0.5, 0.8).translate(0, -0.03, 0.03), M.clothIvory);
  part(boxGeo(0.14, 0.02, 0.22).translate(0, 0, -0.25), plumage);
  const hood = part(new THREE.SphereGeometry(0.085, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6).translate(0, 0.08, 0.17), M.clothRed);
  part(cylGeo(0.004, 0.004, 0.06, 4).translate(0, 0.18, 0.17), M.gold, hood); // its plume
  const wings = [-1, 1].map((s) => {
    const wg = new THREE.Group();
    wg.position.set(s * 0.06, 0.03, 0.02);
    part(boxGeo(0.5, 0.02, 0.22).translate(s * 0.25, 0, 0), plumage, wg);
    part(boxGeo(0.22, 0.021, 0.12).translate(s * 0.5, 0, -0.05), M.woodDark, wg);
    bird.add(wg);
    return { wg, s };
  });
  // perched: the wings folded along the back (short, tipped down)
  return { bird, hood, flap(t, k, perched = false) { for (const { wg, s } of wings) { wg.scale.x = perched ? 0.32 : 1; wg.rotation.z = perched ? s * -0.6 : s * (0.15 + k * 0.7 * Math.sin(t * 15)); } } };
}

/** The clearing, the falconer's stand and the falcon's flight for the day (the same in every shot). */
export function place(args) {
  const { w, state, yFn } = args;
  const H = huntSpot(w, state);
  const A = V(H.x, yFn(H.x, H.z), H.z);
  const town = V(-H.ox, 0, -H.oz); // toward the town
  const keep = V(0, CASTLE.ground, 0);
  const glove = A.clone().add(V(0, 1.45, 0)).addScaledVector(town, 0.55);
  const side = V(-town.z, 0, town.x);
  const dist = Math.hypot(H.x, H.z);
  const pts = [glove.clone(), glove.clone().addScaledVector(town, 10).add(V(0, 6, 0))];
  pts.push(A.clone().addScaledVector(town, dist * 0.45).add(V(0, 30, 0)));
  for (let k = 0; k <= 5; k++) { // round the castle, out and back toward the clearing
    const a = Math.atan2(H.z, H.x) + Math.PI + (k / 5) * Math.PI * 1.7;
    pts.push(keep.clone().add(V(Math.cos(a) * 55, 34 + 6 * Math.sin(k), Math.sin(a) * 55)));
  }
  pts.push(A.clone().addScaledVector(town, dist * 0.35).addScaledVector(side, 25).add(V(0, 32, 0)));
  pts.push(A.clone().addScaledVector(town, 14).addScaledVector(side, 6).add(V(0, 16, 0)));
  const lure = A.clone().addScaledVector(town, 3.2).addScaledVector(side, 1.2).add(V(0, 1.3, 0));
  pts.push(lure.clone().add(V(0, 0.6, 0)), lure.clone(), glove.clone());
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  return { A, town, side, glove, lure, curve, yaw: Math.atan2(town.x, town.z) };
}

function shot(args, kind) {
  const { story, M } = args;
  const P0 = place(args);
  const { A, town, side, glove, lure, curve, yaw } = P0;
  const group = new THREE.Group();
  group.visible = false;
  const hero = story.hero || { name: null, job: 'falconer' };
  const P = castPerson(M, JOBS.falconer?.color || '#6b5a2a', hero);
  P.root.position.copy(A);
  P.root.rotation.y = yaw;
  group.add(P.root);
  const gauntlet = new THREE.Mesh(cylGeo(0.07, 0.06, 0.22, 8), new THREE.MeshStandardMaterial({ color: '#8a6a3a', roughness: 0.8 }));
  P.l.hand.add(gauntlet);
  // the lure on its cord, swung in circles in the stoop
  const lurePad = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6).scale(1.4, 0.5, 1), new THREE.MeshStandardMaterial({ color: '#5a3b22', roughness: 0.9 }));
  group.add(lurePad);
  const cord = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 1, 0)]), new THREE.LineBasicMaterial({ color: '#3a2a1a' }));
  cord.frustumCulled = false;
  group.add(cord);
  const F = falcon(M);
  F.bird.scale.setScalar(kind === 'climb' || kind === 'over' ? 1.6 : 1.2);
  group.add(F.bird);
  const tag = { ...castTag(hero), P };
  const labels = kind === 'glove' || kind === 'stoop' || kind === 'return' ? [tag] : [];
  const tmp = new THREE.Vector3(), tan = new THREE.Vector3();
  const [s0, s1] = STRETCH[kind];
  let T0 = 0, T1 = 1;
  const sAt = (u) => {
    if (kind === 'glove') return u < 0.6 ? 0 : s0 + (s1 - s0) * ease((u - 0.6) / 0.4);
    if (kind === 'return') return 1;
    return s0 + (s1 - s0) * u;
  };
  const birdAt = (u) => curve.getPointAt(clamp01(sAt(u)));
  const tanAt = (u) => curve.getTangentAt(clamp01(Math.min(0.999, sAt(u))));
  const banner = { glove: 'A day as a Falconer', climb: null, pov: "Through the falcon's eyes", over: null, stoop: 'The lure!', return: null }[kind];
  return {
    group, labels, banner, phase: 0.12, low: kind === 'pov',
    setWindow(t0, t1) { T0 = t0; T1 = t1; },
    focus: kind === 'pov' || kind === 'over' ? V(0, CASTLE.ground, 0) : A.clone().add(V(0, 1.5, 0)),
    cam(u) {
      const b = birdAt(u), d = tanAt(u);
      if (kind === 'glove') return { pos: A.clone().addScaledVector(town, 4.6).addScaledVector(side, 2.0 - 0.6 * u).add(V(0, 1.8, 0)), look: glove.clone().add(V(0, 0.1 + 1.0 * clamp01((u - 0.6) / 0.4), 0)), fov: 50 };
      if (kind === 'climb' || kind === 'over') {
        const back = kind === 'over' ? 4.2 : 3.2;
        return { pos: b.clone().addScaledVector(d, -back).add(V(0, 0.9, 0)), look: b.clone().addScaledVector(d, 6).add(V(0, -1.2, 0)), fov: 62 };
      }
      if (kind === 'pov') return { pos: b.clone().add(V(0, 0.1, 0)), look: b.clone().addScaledVector(d, 10).add(V(0, -4, 0)), fov: 75, near: 0.1 };
      // low beside the falconer, looking past him and up at the lure's circle: the falcon drops in from the top of the frame
      if (kind === 'stoop') return { pos: A.clone().addScaledVector(town, -3.4).addScaledVector(side, -2.6).add(V(0, 0.9, 0)), look: lure.clone().add(V(0, 1.6 - 1.4 * ease(clamp01((u - 0.6) / 0.3)), 0)), fov: 64 };
      return { pos: A.clone().addScaledVector(town, 1.9).addScaledVector(side, 1.0).add(V(0, 1.65, 0)), look: glove.clone().add(V(0, 0.1, 0)), fov: 45 };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.1 && t <= t1 + 0.1;
      group.visible = on;
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      stride(P, 0, 0);
      // the falconer's glove arm out in front, the other swinging the lure in the stoop
      const flying = kind !== 'return' && !(kind === 'glove' && u < 0.6);
      P.l.g.rotation.set(kind === 'glove' && u > 0.6 ? -2.4 : -1.35, 0, 0.35);
      const swing = kind === 'stoop' && u < 0.82;
      if (swing) { const a = t * 9; P.r.g.rotation.set(-1.6 + 0.7 * Math.sin(a), 0, -0.6 + 0.5 * Math.cos(a)); }
      else if (kind === 'glove' && u < 0.6) P.r.g.rotation.set(u > 0.35 ? -1.5 : -0.3, 0, u > 0.35 ? 0.5 : 0); // the hood off
      else if (kind === 'return') P.r.g.rotation.set(-1.4 + 0.2 * Math.sin(t * 4), 0, 0.4); // a scrap of meat
      else P.r.g.rotation.set(-0.2, 0, 0);
      // the lure: on the cord in a circle, then lying on the grass with the falcon on it
      P.r.hand.getWorldPosition(tmp);
      if (swing) {
        const a = t * 9;
        lurePad.position.copy(tmp).addScaledVector(town, 0.9 * Math.cos(a)).add(V(0, 0.9 * Math.sin(a), 0));
      } else lurePad.position.copy(kind === 'stoop' ? lure.clone().setY(A.y + 0.05) : tmp);
      lurePad.visible = kind === 'stoop';
      cord.visible = swing;
      cord.geometry.setFromPoints([tmp.clone(), lurePad.position.clone()]);
      // the falcon
      let b = birdAt(u);
      if (!flying) {
        P.l.hand.getWorldPosition(tmp);
        b = tmp.clone().add(V(0, 0.13, 0));
      }
      if (kind === 'stoop' && u > 0.82) b = lure.clone().setY(A.y + 0.15);
      F.bird.position.copy(b);
      tan.copy(flying ? tanAt(u) : town);
      F.bird.rotation.set(flying ? -Math.asin(clamp01(tan.y) * 0.9) : 0, Math.atan2(tan.x, tan.z), 0);
      F.bird.visible = kind !== 'pov';
      F.hood.visible = kind === 'glove' && u < 0.38;
      const climbing = flying && tan.y > 0.15;
      const perched = !flying || (kind === 'stoop' && u > 0.82);
      F.flap(t, flying ? (climbing || kind === 'glove' ? 1 : kind === 'stoop' ? 0.15 : 0.45) : 0, perched);
      tag.sub = kind === 'return' ? 'Falconer · good bird!' : 'Falconer';
      tag.pos.copy(P.root.position).add(V(0, 2.4, 0));
    },
  };
}

/** One shot of the falconer's day (story.shot). */
export function buildFalconer(args) {
  if (versionOf(args.story)) return thiefShot(args); // owner 2026-12-21: the second time, she steals a lunch
  return FALCONER_SHOTS.some(([k]) => k === args.story.shot) ? shot(args, args.story.shot) : null;
}
