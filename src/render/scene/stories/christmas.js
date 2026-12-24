// Christmas Eve (owner 2026-10-25, 24 December): night in the snowy market square. A great Yule log burns on a stone ring,
// an evergreen tree stands decked with red ribbons and candles, the newest named villagers sing round the fire with a
// candle each, swaying; the priest (a named one when there is one) blesses them with raised arms. The day turns to snow
// (src/sim/simulate.js). Made again on 2026-12-24 (the critic: everybody stands with an arm out): first they freeze round a small fire, the
// tree dark; a log goes on, the fire leaps up, the tree lights from below to the star, and they join hands and dance round it.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { cylGeo } from '../kit.js';
import { stage, castTag, bonfire, flameMaterial, flicker, clamp01, castPerson, ease, legPose } from './common.js';
import { reach } from './masterpiece.js';
import { softCloud } from './soft.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a)), TAU = Math.PI * 2;
const hands = (P, r, l) => { P.root.updateWorldMatrix(true, true); if (r) reach(P, 'r', r); if (l) reach(P, 'l', l); };
const LOG = 0.3, LEAP = 0.36; // the log is thrown; the fire leaps up

const CROWD = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d', '#a0522d', '#56606e', '#b5476b'];

export function buildChristmas({ story, M, buildings, seed }) {
  const st = stage(buildings);
  if (!st) return null;
  const { group } = st;
  group.visible = false;
  const C = st.square ? new THREE.Vector3(3, 0, 2.5) : new THREE.Vector3(0, 0, 5);
  const fire = bonfire(group, M, C, 40);
  // snow lying on the square's paving round the ring (the terrain is white on snowy days, the stones are not)
  const cover = new THREE.Mesh(new THREE.CircleGeometry(8, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b9c0cc', roughness: 1 }));
  cover.position.set(C.x - 0.8, 0.08, C.z + 0.8);
  cover.receiveShadow = true;
  group.add(cover);
  // the evergreen tree beside the fire: three green tiers, red ribbons, candles at the tips
  const T = C.clone().add(new THREE.Vector3(-2.2, 0, 3.4)); // behind the ring, seen past the fire
  const green = new THREE.MeshStandardMaterial({ color: '#24502f', roughness: 0.9 });
  const add = (geo, mat, x, y, z, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; group.add(m); return m; };
  add(cylGeo(0.14, 0.18, 0.8, 8), M.woodDark, T.x, 0.4, T.z);
  const flames = [];
  [[1.45, 1.7, 1.2], [1.12, 1.5, 2.2], [0.75, 1.25, 3.2]].forEach(([r, h, y], k) => {
    add(new THREE.ConeGeometry(r, h, 12).translate(0, h / 2, 0), green, T.x, y - 0.55, T.z);
    add(new THREE.TorusGeometry(r * 0.72, 0.03, 5, 20).rotateX(Math.PI / 2), M.clothRed, T.x, y - 0.25, T.z, false);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + k;
      flames.push(Object.assign(add(new THREE.ConeGeometry(0.035, 0.1, 6).translate(0, 0.05, 0), flameMaterial('#ffd27a'), T.x + Math.cos(a) * r * 0.82, y - 0.5, T.z + Math.sin(a) * r * 0.82, false), { tier: k }));
    }
  });
  const star = add(new THREE.OctahedronGeometry(0.2), new THREE.MeshStandardMaterial({ color: '#ffd35a', metalness: 0.4, roughness: 0.3, emissive: '#ffb020', emissiveIntensity: 0 }), T.x, 4.05, T.z), shine = new THREE.PointLight('#ffd890', 0, 12, 1.5); shine.position.set(T.x, 3.0, T.z - 1.2); group.add(shine);
  const log = add(cylGeo(0.13, 0.13, 1.0, 12).rotateZ(Math.PI / 2), M.woodDark, 0, 0, 0), breath = softCloud(group, 24, '#e8eef8', 0.5), sparks = softCloud(group, 60, '#ffb347', 1), v = V(0, 0, 0);
  // the priest by the tree, facing the ring
  const priest = story.priest;
  const cast = story.cast.filter((c) => c.id !== priest?.id);
  const Pr = castPerson(M, JOBS[priest?.job]?.color || JOBS.priest.color, priest);
  Pr.root.position.set(T.x + 1.5, 0, T.z - 0.2);
  Pr.root.rotation.y = Math.atan2(C.x - Pr.root.position.x, C.z - Pr.root.position.z);
  group.add(Pr.root);
  // the singers round the fire: the named ones on the far side (seen past the flames), villagers in between
  const n = Math.max(8, cast.length + 3);
  const ring = Array.from({ length: n }, (_, i) => {
    const c = cast[i] || null;
    const a = Math.PI * 0.5 + ((i - (cast.length - 1) / 2) / n) * Math.PI * 2;
    const P = castPerson(M, c ? JOBS[c.job]?.color || CROWD[i % 8] : CROWD[i % 8], c);
    P.root.position.set(C.x + Math.cos(a) * 2.6, 0, C.z + Math.sin(a) * 2.6);
    P.root.rotation.y = Math.atan2(C.x - P.root.position.x, C.z - P.root.position.z);
    group.add(P.root);
    return { P, c, a, ph: rand01(seed, 'xmas', i) * 6 };
  });
  const labels = [...(priest ? [{ ...castTag(priest), P: Pr }] : []), ...ring.filter((g) => g.c).map((g) => ({ ...castTag(g.c), P: g.P }))];
  return {
    group,
    labels,
    banner: 'Christmas Eve',
    focus: st.toWorld(C.x, 1.2, C.z),
    phase: 1,
    cam(u) {
      // low and close while they freeze; then up and back over the ring that turns, the tree alight behind it
      const k = ease(span(u, LOG, 0.75)), a = -Math.PI / 2 + 0.25 - 0.3 * u;
      return { pos: st.toWorld(C.x - 0.6 + Math.cos(a) * lerp(6.0, 8.6, k), lerp(1.75, 5.6, k), C.z + Math.sin(a) * lerp(6.0, 8.6, k)), look: st.toWorld(C.x - 0.5 - 0.3 * k, lerp(1.35, 1.25, k), C.z + lerp(0.2, 0.9, k)), fov: 56 };
    },
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + LEAP * (t1 - t0), 'thud']] },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      const u = clamp01((t - t0) / (t1 - t0)), sec = (t1 - t0), leap = ease(span(u, LEAP, LEAP + 0.06)), warm = ease(span(u, LEAP + 0.05, LEAP + 0.16)), after = (u - LEAP) * sec;
      fire.update(t, group.visible, lerp(0.38, 0.85, leap) + (after > 0 ? 0.35 * Math.exp(-after * 3) : 0));
      if (!group.visible) return;
      flames.forEach((f, k) => { f.visible = u > 0.44 + 0.07 * f.tier + 0.008 * (k % 5); flicker(f, t, k); f.scale.multiplyScalar(1.5); });
      const lit = ease(span(u, 0.66, 0.7)); star.material.emissiveIntensity = 2.2 * lit; star.rotation.y = t * 1.5; star.scale.setScalar(1 + 0.5 * Math.sin(Math.PI * span(u, 0.66, 0.74))); shine.intensity = 10 * ease(span(u, 0.44, 0.7));
      // the priest throws the log on, then blesses them
      const th = span(u, LOG - 0.12, LOG), bless = warm; Pr.body.rotation.set(0.15 * Math.sin(Math.PI * th), 0, 0);
      const inHand = V(0, lerp(1.0, 1.75, ease(th)), 0.5), from = Pr.root.position.clone().add(inHand.clone().applyAxisAngle(V(0, 1, 0), Pr.root.rotation.y)), fly = span(u, LOG, LEAP);
      log.visible = u < LEAP + 0.02; log.position.lerpVectors(from, V(C.x, 0.7, C.z), fly); log.position.y += 0.9 * Math.sin(Math.PI * fly); log.rotation.set(0, Pr.root.rotation.y, fly * 5);
      if (u < LOG) hands(Pr, inHand.clone().add(V(0.3, 0, 0)), inHand.clone().add(V(-0.3, 0, 0))); else hands(Pr, V(0.4, lerp(1.6, 2.0, bless), 0.3), V(-0.4, lerp(1.6, 2.0, bless), 0.3));
      // round the fire: they stamp and rub their arms; then hand in hand, round and round, a hop at each beat
      const go = Math.max(0, u - LEAP - 0.12) * sec, spin = 0.85 * (go < 0.8 ? (go * go) / 1.6 : go - 0.4), dance = ease(span(u, LEAP + 0.08, LEAP + 0.16)), R = lerp(1.85, 2.45, dance), beat = t * 7.5;
      ring.forEach(({ P, a, ph }, i) => {
        const away = Math.PI / 2 + 0.25, d = Math.atan2(Math.sin(a - away), Math.cos(a - away)), b = away + d * lerp(0.6, 1, dance) + spin, /* (at first the ring is open towards us: their faces are seen, not their backs) */ cold = 1 - dance, shake = 0.07 * Math.sin(t * 38 + ph) * cold * (1 - leap); P.root.position.set(C.x + Math.cos(b) * R + shake, 0.16 * Math.abs(Math.sin(beat / 2 + (i % 2) * 0.3)) * dance + 0.05 * Math.max(0, Math.sin(t * 13 + ph)) * cold * (1 - leap), C.z + Math.sin(b) * R); P.root.rotation.y = Math.atan2(C.x - P.root.position.x, C.z - P.root.position.z);
        P.body.rotation.set(lerp(0.3 - 0.45 * leap, -0.05, dance), 0, 0.1 * Math.sin(beat / 2 + i) * dance); for (const j of [0, 1]) legPose(P, j, dance * 0.7 * Math.sin(beat + j * Math.PI), dance * 0.6 * Math.max(0, Math.sin(beat + j * Math.PI)));
        if (dance > 0.5) { const w = 0.08 * Math.sin(beat); hands(P, V(0.74, 1.3 + w, 0.12), V(-0.74, 1.3 + w, 0.12)); } else if (leap > 0.4) hands(P, V(0.3, 1.75, 0.35), V(-0.3, 1.75, 0.35)); else { const w = 0.09 * Math.sin(t * 17 + ph); hands(P, V(-0.16, 1.22 + w, 0.33), V(0.16, 1.14 - w, 0.37)); } // hugging themselves; hands up at the blaze; then hand in hand
      });
      for (let i = 0; i < 24; i++) { const P = ring[i % ring.length].P, w = (t * 0.8 + i * 0.37) % 1; v.copy(P.root.position).add(V(0, 1.5 + 0.35 * w, 0.3 + 0.45 * w).applyAxisAngle(V(0, 1, 0), P.root.rotation.y)); breath.put(i, v, 0.07 + 0.17 * w, (1 - w) * (1 - leap) * 0.8); } breath.end();
      for (let i = 0; i < 60; i++) { const w = i < 40 && after > 0 && after < 1.4 ? after / (0.8 + 0.6 * rand01(seed, 'sp', i)) : (t * 0.6 + rand01(seed, 'sp', i)) % 1, c = i * 2.4, r = (i < 40 && after < 1.4 ? 1.7 : 0.5) * rand01(seed, 'sp', i, 1); sparks.put(i, v.set(C.x + Math.cos(c) * r * w, 0.8 + 3.8 * w * (0.5 + 0.5 * rand01(seed, 'sp', i, 2)), C.z + Math.sin(c) * r * w), 0.045, w < 1 && after > 0 ? 1 - w : 0); } sparks.end();
      for (const l of labels) l.pos.copy(l.P.root.position).setY(2.3).applyMatrix4(group.matrix);
    },
  };
}
