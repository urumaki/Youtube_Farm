// Two villagers quarrel in the market square (or at the well) over a runaway chicken, a goat or the
// last cabbage, while a small crowd watches. Comic, nobody gets hurt. The next quiet day (step 'peace')
// they make up: a handshake in the square, then arms up together while the crowd claps.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { goat as goatModel } from '../beasts.js';
import { hen } from '../fowl.js';
import { folded } from './happeningKit.js';
import { reach } from './masterpiece.js';
import { person, stage, castTag, castPerson, stride, legPose, ease, clamp01 } from './common.js';

const APART = 0.56; // (two parts, split.js: the share of the scene before they shake hands)
const CROWD = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d'];

/** The white hen they quarrel over, about 0.65 m high. */
export function chicken() {
  const g = new THREE.Group(), h = hen({ color: '#f1ece2' });
  h.g.scale.setScalar(1.5); g.add(h.g); g.userData.wings = h.wings;
  return g;
}

export function goat() {
  const { g, legs } = goatModel();
  g.userData.legs = legs;
  return g;
}

export function buildQuarrel({ story, M, buildings, seed }) {
  const st = stage(buildings);
  if (!st) return null;
  const { group } = st;
  group.visible = false;
  // the scene's centre on the square: away from the stalls, the market cross and the road's middle
  const C = st.square ? new THREE.Vector3(4, 0, 3) : new THREE.Vector3(0, 0, 4.5);
  const at = (x, z) => new THREE.Vector3(C.x + x, 0, C.z + z);
  const [ca, cb] = story.cast;
  const A = castPerson(M, JOBS[ca.job]?.color || '#7a6a55', ca);
  const B = castPerson(M, JOBS[cb.job]?.color || '#7a6a55', cb);
  A.root.position.copy(at(-0.8, 0)); A.root.rotation.y = Math.PI / 2;
  B.root.position.copy(at(0.8, 0)); B.root.rotation.y = -Math.PI / 2;
  group.add(A.root, B.root);
  // what they quarrel over
  let pet = null, petR = 1.7, petSpeed = 2.4;
  if (story.over === 'goat') { pet = goat(M); petR = 2.1; petSpeed = 0.9; }
  else if (story.over === 'chicken') pet = chicken(M);
  else {
    const cab = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), M.greens);
    cab.position.copy(at(0, 0.05)).setY(0.24);
    cab.castShadow = true;
    group.add(cab);
  }
  if (pet) group.add(pet);
  // the goat: both hold its rope, one on each side, and pull (the critic, 2026-12-24: two who wave their arms, a goat that has nothing to do with it)
  const tug = story.over === 'goat' && story.step !== 'peace', ropeM = new THREE.MeshStandardMaterial({ color: '#b08d57', roughness: 1 }), cords = tug ? [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 7).translate(0, 0.5, 0), ropeM); m.castShadow = true; group.add(m); return m; }) : [];
  const UP = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), stretch = (m, a, b) => { dir.copy(b).sub(a); m.position.copy(a); m.scale.set(1, dir.length(), 1); m.quaternion.setFromUnitVectors(UP, dir.normalize()); };
  const LOOSE = 0.7; // (the share of the shot when the goat has had enough)
  // the crowd on the far side (the camera looks from -z)
  const crowd = CROWD.map((c, i) => {
    const P = person(M, c);
    const a = Math.PI * (0.18 + (0.64 * i) / (CROWD.length - 1));
    const r = 3.1 + rand01(seed, 'qcrowd', i) * 0.6;
    P.root.position.copy(at(Math.cos(a) * r, Math.sin(a) * r));
    P.root.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); // facing the centre
    group.add(P.root);
    return P;
  });
  const peace = story.step === 'peace';
  if (peace) { A.root.position.copy(at(-0.45, 0)); B.root.position.copy(at(0.45, 0)); } // close enough to shake hands
  const labels = [castTag(ca), castTag(cb)];
  const head = new THREE.Vector3();
  const banner = peace ? 'Friends again!' : st.square ? 'A quarrel in the square!' : 'A quarrel at the well!';
  return {
    group,
    labels,
    banner,
    focus: st.toWorld(C.x, 1.2, C.z),
    cam(u) {
      const a = -Math.PI / 2 + 0.5 - 0.8 * u;
      if (peace) return { pos: st.toWorld(C.x + Math.cos(a * 0.6 - 0.63) * 5.0, 1.9, C.z + Math.sin(a * 0.6 - 0.63) * 5.0), look: st.toWorld(C.x, 1.05, C.z + 0.2) };
      if (tug) { const b = -Math.PI / 2 + 0.22 - 0.3 * u; return { pos: st.toWorld(C.x + Math.cos(b) * 6.5, 1.75, C.z + Math.sin(b) * 6.5), look: st.toWorld(C.x, 1.0, C.z) }; }
      return { pos: st.toWorld(C.x + Math.cos(a) * 6.3, 2.2, C.z + Math.sin(a) * 6.3), look: st.toWorld(C.x, 1.15, C.z) };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0);
      if (peace && story.split && u < APART) {
        // owner 2026-12-22, the event in two parts: first they still sulk, arms crossed, backs half turned, then the step together
        const near = ease(clamp01((u - APART + 0.09) / 0.09));
        // (the critic, 2026-12-24: two who stand still tell nothing) one foot taps; each peeks at the other and snaps back when
        // the other peeks; then both at once, caught; and the step together
        const v = u / APART, blip = (a, b) => ease(clamp01((v - a) / 0.05)) * (1 - ease(clamp01((v - b) / 0.05)));
        const peek = [Math.max(blip(0.06, 0.24), blip(0.54, 0.95)), Math.max(blip(0.3, 0.46), blip(0.54, 0.95))], caught = blip(0.6, 0.72);
        [A, B].forEach((P, k) => {
          const s = k ? 1 : -1, away = 1.15 * (1 - near) * (1 - 0.75 * peek[k]);
          P.root.position.copy(at(s * (0.95 - 0.5 * near), 0));
          P.root.position.y = 0.12 * Math.sin(Math.PI * clamp01((v - 0.6) / 0.09)); // a start: both looked at once
          P.root.rotation.y = s * -Math.PI / 2 + s * away;
          P.body.rotation.set(-0.06 + 0.16 * peek[k] - 0.2 * caught, 0, 0);
          if (near > 0) { [P.r, P.l].forEach((arm) => arm.elbow.rotation.set(0, 0, 0)); P.r.g.rotation.set(-0.5 * (1 - near) - 1.15 * near, 0, -0.1); P.l.g.rotation.set(-0.5 * (1 - near), 0, 0.1); }
          else folded(P);
          stride(P, u * 60, near > 0 && near < 1 ? 0.35 : 0, { arms: false });
          if (near === 0 && peek[k] < 0.3) legPose(P, 0, 0, 0, -0.45 * Math.max(0, Math.sin(t * 13 + k))); // the foot that taps
        });
      } else if (peace) {
        if (story.split) [A, B].forEach((P, k) => { P.root.position.copy(at(k ? 0.45 : -0.45, 0)); P.root.rotation.y = (k ? -1 : 1) * Math.PI / 2; [P.r, P.l].forEach((arm) => arm.elbow.rotation.set(0, 0, 0)); });
        // a long handshake (the hands pumping up and down), then both arms up together
        [A, B].forEach((P, k) => {
          const shake = u < (story.split ? 0.75 : 0.55);
          P.body.rotation.x = shake ? 0.08 : -0.05;
          if (shake) { reach(P, 'r', new THREE.Vector3(0, 1.0 + 0.06 * Math.sin(t * 12), 0.45)); P.l.g.rotation.set(-0.15, 0, 0.1); P.root.position.y = 0; P.legs[0].rotation.x = P.legs[1].rotation.x = 0; return; }
          P.r.elbow?.rotation.set(0, 0, 0); P.r.g.rotation.set(shake ? -1.15 + 0.18 * Math.sin(t * 12) : -2.7 + 0.2 * Math.sin(t * 8 + k), 0, shake ? 0.32 : -0.2);
          P.l.g.rotation.set(shake ? -0.15 : -2.7 + 0.2 * Math.sin(t * 8 + k + 1), 0, shake ? 0.1 : 0.2);
          P.root.position.y = shake ? 0 : 0.1 * Math.abs(Math.sin(t * 8 + k));
          P.legs[0].rotation.x = P.legs[1].rotation.x = 0;
        });
      }
      // they take turns: the one speaking leans in and waves both arms, the other shakes a fist
      const turn = Math.floor((t - t0) / 1.05) % 2;
      if (tug) {
        const s2 = t - t0, T = t1 - t0, off = s2 - LOOSE * T, pull = Math.sin(s2 * 3.1), gx = off < 0 ? 0.3 * pull : 0.3 * Math.sin(LOOSE * T * 3.1) * Math.max(0, 1 - off * 2), run = Math.max(0, off - 0.12);
        [A, B].forEach((P, k) => {
          const s = k ? 1 : -1, mine = Math.max(0, s * pull), seat = ease(clamp01(off / 0.3)), x = s * (1.12 + 0.12 * mine) + gx * 0.6 * (1 - seat) + s * 0.35 * seat;
          P.root.position.copy(at(x, 0)); P.root.position.y = -0.42 * seat + 0.3 * Math.sin(Math.PI * clamp01(off / 0.3)); P.root.rotation.y = -s * Math.PI / 2 - s * 0.35 * seat;
          P.body.rotation.set(off < 0 ? -0.2 - 0.22 * mine + 0.24 * Math.max(0, -s * pull) : -0.3 * seat, 0, off < 0 ? 0.05 * Math.sin(t * 17) * mine : 0);
          if (seat > 0.3) { legPose(P, 0, -1.35, 0.2); legPose(P, 1, -1.5, 0.35); } else { legPose(P, 0, -0.6 - 0.2 * mine, 0.1); legPose(P, 1, 0.25, 0.25); }
          if (off < 0) { P.root.updateWorldMatrix(true, true); reach(P, 'r', new THREE.Vector3(0.1, 1.02, 0.4 - 0.08 * mine)); reach(P, 'l', new THREE.Vector3(-0.08, 1.0, 0.62 - 0.08 * mine)); }
          else if (off > 0.9) { P.root.updateWorldMatrix(true, true); reach(P, k ? 'l' : 'r', new THREE.Vector3(k ? -0.1 : 0.1, 1.35 + 0.08 * Math.sin(t * 14), 0.72)); reach(P, k ? 'r' : 'l', new THREE.Vector3(k ? 0.4 : -0.4, 0.5, -0.1)); } // each points at the other
          else { P.r.elbow?.rotation.set(0, 0, 0); P.l.elbow?.rotation.set(0, 0, 0); P.r.g.rotation.set(-2.2, 0, 0.5); P.l.g.rotation.set(-2.2, 0, -0.5); }
        });
        // it faces us, dragged to and fro on stiff legs; then up on its hind legs, and off between them toward us and away to the right
        const rear = off > -0.35 && off < 0.2 ? Math.sin(Math.PI * clamp01((off + 0.35) / 0.55)) : 0;
        pet.scale.setScalar(1.2); pet.position.copy(at(gx - 0.75 * run * run, -0.1 - 3.4 * Math.min(run, 1.25))); pet.position.y = 0.16 * rear + (run > 0 ? 0.14 * Math.abs(Math.sin(t * 11)) : 0);
        pet.rotation.set(-0.55 * rear, Math.PI + 0.35 * pull * (off < 0 ? 1 : 0) + 0.7 * clamp01(run), off < 0 ? -0.1 * pull : 0);
        pet.userData.legs?.forEach((l, i) => { l.rotation.x = run > 0 ? 0.7 * Math.sin(t * 16 + (i === 0 || i === 3 ? 0 : Math.PI)) : (i < 2 ? 0.35 + 0.2 * Math.sin(t * 19 + i) : -0.25); });
        pet.updateWorldMatrix(true, false); const neck = group.worldToLocal(pet.localToWorld(new THREE.Vector3(0, 0.88, 0.34)));
        [A, B].forEach((P, k) => { if (off < 0) { P.root.updateWorldMatrix(true, true); stretch(cords[k], neck, group.worldToLocal(P.r.hand.getWorldPosition(new THREE.Vector3()))); } else { const e = neck.clone().add(new THREE.Vector3((k ? 0.5 : -0.5) + 0.2 * Math.sin(t * 9 + k), -0.35 + 0.15 * Math.sin(t * 13 + k), 0.75)); stretch(cords[k], neck, e); } });
      }
      if (!peace && !tug) [A, B].forEach((P, k) => {
        const talking = k === turn, ph = t * 7.5 + k;
        P.body.rotation.x = talking ? 0.2 + 0.05 * Math.sin(ph) : -0.06;
        P.r.g.rotation.set(talking ? -1.3 - 0.7 * Math.sin(ph) : -2.5 + 0.25 * Math.sin(t * 11), 0, talking ? -0.2 : 0);
        P.l.g.rotation.set(talking ? -0.9 - 0.6 * Math.sin(ph + 1.4) : -0.2, 0, talking ? 0.3 : 0.5);
        P.root.position.y = talking ? 0.04 * Math.abs(Math.sin(ph)) : 0;
        P.legs[0].rotation.x = P.legs[1].rotation.x = 0;
      });
      if (pet && !tug) {
        const a = (t - t0) * petSpeed * (peace ? 0.25 : 1); // calm again
        pet.position.copy(at(Math.cos(a) * petR, Math.sin(a) * petR * 0.6));
        pet.rotation.y = -a + Math.PI; // running along the circle
        pet.position.y = story.over === 'chicken' ? 0.05 * Math.abs(Math.sin(t * 18)) : 0;
        pet.userData.legs?.forEach((l, i) => { l.rotation.x = 0.5 * Math.sin(t * 9 + (i === 0 || i === 3 ? 0 : Math.PI)); });
        pet.userData.wings?.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.25 + 0.25 * Math.sin(t * 20)); });
      }
      crowd.forEach((P, i) => {
        const cheer = peace ? (story.split ? u > 0.75 : u > 0.5 || i % 2 === 0) : (i + Math.floor(t * 0.8)) % 3 === 0;
        P.r.g.rotation.x = cheer ? -2.7 + 0.3 * Math.sin(t * 9 + i) : -0.15;
        P.l.g.rotation.x = cheer ? -0.5 : -0.15;
        P.root.position.y = cheer ? 0.06 * Math.abs(Math.sin(t * 9 + i)) : 0;
        P.legs[0].rotation.x = P.legs[1].rotation.x = 0;
      });
      [A, B].forEach((P, k) => labels[k].pos.copy(head.copy(P.root.position).setY(2.1 + k * 0.45)).applyMatrix4(group.matrix));
    },
  };
}
