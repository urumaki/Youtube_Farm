// The rebel's other two punishments (owner 2026-12-21, `rebel` told in turn: versionOf in src/sim/stories.js; the first one, the
// pillory, is rebel.js), both on the market square. 1: led through the town by the executioner sitting backwards on a donkey, a
// straw crown on the head, the named villagers throwing tomatoes; one hits the executioner, who stops and looks round while
// everybody points at the next one. 2: at the tub with a mountain of the castle's dirty pots, the named villagers bringing
// more; the last pot slides off the top and lands on the rebel's head. Comic, nobody hurt.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { reach } from './masterpiece.js';
import { donkey } from '../levelKit.js';
import { toolGeo } from '../work.js';
import { person, castPerson, castTag, ease, clamp01, stage, stride, legPose } from './common.js';

const FOLK = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d', '#a0522d', '#56606e', '#b5476b'];
const span = (u, a, b) => clamp01((u - a) / (b - a));
const lerp = THREE.MathUtils.lerp;
const std = (color, roughness = 0.7, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });

/** The rebel, the executioner and the others on the square; labels: the rebel, a named executioner, then the named others. */
function people({ story, M, buildings }) {
  const st = stage(buildings);
  if (!st || !story.rebel) return null;
  const { group } = st;
  group.visible = false;
  const C = st.square ? new THREE.Vector3(3, 0, 2) : new THREE.Vector3(0, 0, 4.5);
  const colorOf = (c, k) => (c ? JOBS[c.job]?.color || FOLK[k % FOLK.length] : FOLK[k % FOLK.length]);
  const R = castPerson(M, JOBS[story.rebel.job]?.color || '#7a6a55', story.rebel);
  const E = person(M, JOBS.executioner.color); // hooded by the executioner's outfit (outfits.js)
  group.add(E.root);
  const folk = (n) => Array.from({ length: n }, (_, k) => {
    const c = story.throwers?.[k] || null, P = castPerson(M, colorOf(c, k), c);
    P.c = c;
    group.add(P.root);
    return P;
  });
  const tags = [{ ...castTag(story.rebel, 'Would-be rebel'), P: R, up: 1.75, body: true }, ...(story.executioner ? [{ ...castTag(story.executioner), P: E, up: 2.35 }] : [])];
  const tmp = new THREE.Vector3();
  return {
    st, group, C, R, E, folk, tags,
    label(list) { return [...tags, ...list.filter((P) => P.c?.name).slice(0, 4 - tags.length).map((P) => ({ ...castTag(P.c), P, up: 2.35 }))]; },
    place(labels) {
      group.updateMatrixWorld(true);
      for (const l of labels) l.pos.copy((l.body ? l.P.body : l.P.root).getWorldPosition(tmp)).setY(tmp.y + l.up);
    },
  };
}

/**
 * What comes before any of the three (2026-12-24, the critic: nobody sees what the rebel did): on a crate in the square, a paper crown on
 * the head, the rebel shouts against the King, a fist at the castle. The executioner comes up behind; the listeners see it, point and slip
 * away; a finger taps the rebel's shoulder, and the rebel turns round.
 */
export function buildSpeech(args) {
  const B = people(args);
  if (!B) return null;
  const { group, C, R, E } = B, { M } = args, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hands = (P, r, l) => { P.root.updateWorldMatrix(true, true); if (r) reach(P, 'r', r); if (l) reach(P, 'l', l); };
  const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const H = 0.62; // the crate
  add(boxGeo(0.86, H, 0.76), M.wood, C.x, H / 2, C.z); for (const y of [0.07, H - 0.07]) for (const z of [-0.39, 0.39]) add(boxGeo(0.9, 0.1, 0.04), M.woodDark, C.x, y, C.z + z); for (const x of [-0.41, 0.41]) add(boxGeo(0.08, H, 0.05), M.woodDark, C.x + x, H / 2, C.z - 0.39);
  group.add(R.root); R.hat.visible = false;
  const paper = std('#ffc928', 0.75, { side: THREE.DoubleSide }), crown = new THREE.Group(); crown.position.set(0, 1.13, 0); R.body.add(crown); add(new THREE.CylinderGeometry(0.2, 0.18, 0.12, 20, 1, true), paper, 0, 0, 0, crown); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(new THREE.ConeGeometry(0.07, 0.16, 3), paper, Math.cos(a) * 0.195, 0.12, Math.sin(a) * 0.195, crown).scale.z = 0.35; }
  const taken = crown.clone(); group.add(taken); const top = V(0, 0, 0); // (the crown once the executioner has it)
  const crowd = B.folk(5), HOME = [[-1.35, 0.05], [1.4, -0.5], [-1.55, 0.35], [1.7, 0.45], [-1.0, -1.35]], labels = B.label(crowd);
  const SEEN = 0.42, TAP = 0.68, lamp = new THREE.PointLight('#fff0d8', 16, 11, 1.3); lamp.position.set(C.x - 1.6, 3.4, C.z - 3.2); group.add(lamp);
  return {
    group, labels, focus: B.st.toWorld(C.x, 1.6, C.z), work: { strikeTimes: () => [], sound: null, hits: () => [] },
    cam(u) { const k = ease(u); return { pos: B.st.toWorld(C.x - 0.9 + 0.75 * k, 1.75, C.z - 5.7 + 1.5 * k), look: B.st.toWorld(C.x + 0.2 + 0.22 * k, 1.62 + 0.12 * k, C.z), fov: 50 }; },
    update(t, t0, t1) {
      const u = clamp01((t - t0) / (t1 - t0)), tap = span(u, TAP, TAP + 0.05), turn = ease(span(u, TAP + 0.1, TAP + 0.18)), b = Math.sin(t * 13), jump = Math.sin(Math.PI * span(u, TAP + 0.17, TAP + 0.3));
      // the rebel: one fist going up and down, the other hand at the castle, a stamp on the crate; then stiff, and round
      R.root.position.set(C.x, H + 0.05 * Math.max(0, b) * (1 - tap) + 0.07 * jump, C.z); R.root.rotation.y = Math.PI + 0.35 * Math.sin(t * 2.6) * (1 - tap) + 1.05 * turn; // (toward him, his face still seen)
      R.body.rotation.set(tap ? 0 : 0.1 + 0.1 * b, 0, 0); legPose(R, 0, tap ? 0 : -0.35 * Math.max(0, b), tap ? 0 : 0.6 * Math.max(0, b)); legPose(R, 1, 0, 0);
      if (!tap) hands(R, V(0.3, 1.72 + 0.2 * b, 0.28), V(-0.42, 1.45 + 0.05 * b, 0.5)); else hands(R, V(lerp(0.3, 0.55, turn), lerp(1.3, 1.5, turn), 0.22), V(lerp(-0.3, -0.55, turn), lerp(1.3, 1.5, turn), 0.22)); // (beside his head: an arm lay across his face)
      crown.rotation.z = 0.12 * Math.sin(t * 6.5); crown.position.y = 1.13 + 0.05 * jump;
      // the executioner: slow steps from behind, stands there, taps
      const e = ease(span(u, 0.1, 0.56)), step = span(u, 0.1, 0.56); E.root.position.set(lerp(C.x + 2.4, C.x + 0.84, e), 0, lerp(C.z + 4.2, C.z + 0.3, e)); E.root.rotation.y = lerp(Math.PI + 0.5, Math.PI + 1.2, e); E.root.scale.setScalar(1.12); stride(E, step * 13, step > 0 && step < 1 ? 0.4 : 0, { arms: false });
      // ...he reaches up, lifts the paper crown off, and holds it up for all to see
      const got = u > TAP, reachUp = ease(span(u, TAP - 0.09, TAP)), own = ease(span(u, TAP + 0.03, TAP + 0.1)); E.body.rotation.x = 0.05 + 0.08 * reachUp * (1 - own); E.root.updateWorldMatrix(true, true); R.root.updateWorldMatrix(true, true);
      top.set(0, 1.2, 0); R.body.localToWorld(top); if (!got) E.root.worldToLocal(top); else E.root.worldToLocal(top).lerp(V(-0.5, 1.92, 0.12), own); hands(E, V(0.22, 1.0, 0.36), V(-0.3, 0.95, 0.3).lerp(top, got ? 1 : reachUp)); // (with the hand on our side: his hood hid the crown)
      crown.visible = !got; taken.visible = got; if (got) { E.l.hand.getWorldPosition(top); taken.position.copy(group.worldToLocal(top)).add(V(0, 0.04, 0)); taken.rotation.set(0, t * 0.6, 0.12 * Math.sin(t * 6)); }
      // the listeners laugh and shake their heads; they see who is there, point, and are off
      crowd.forEach((P, i) => {
        const [x, z] = HOME[i], seen = SEEN + 0.03 * i, go = ease(span(u, seen + 0.14, 1.05)), s = Math.sign(x), q = Math.abs(Math.sin(t * 9 + i)); P.root.position.set(C.x + x + s * 1.9 * go, 0.05 * q * (u < seen ? 1 : 0), C.z + z - 0.9 * go); P.root.rotation.y = Math.atan2(-x, -z) - 0; P.body.rotation.set(0, 0, 0); stride(P, -go * 11, go > 0 && go < 1 ? 0.5 : 0, { arms: false }); // (backward, step by step)
        if (u < seen) { P.body.rotation.x = 0.16 * q; if (i % 2) hands(P, V(0.12, 0.98, 0.34), V(-0.12, 0.98, 0.34)); else hands(P, V(0.12, 1.25, 0.72), V(-0.12, 1.0, 0.34)); } else if (go < 0.2) { P.body.rotation.x = -0.12; hands(P, V(0.12, 1.62, 0.66), V(-0.1, 1.55, 0.24)); } else hands(P, V(0.3, 1.45, 0.35), V(-0.3, 1.45, 0.35));
      });
      B.place(labels);
    },
  };
}

/** Backwards on a donkey through the town. */
export function buildDonkeyRide(args) {
  const B = people(args);
  if (!B) return null;
  const { group, C, R, E } = B, { M, seed } = args;
  const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const D = donkey(M);
  D.g.scale.setScalar(1.2);
  // (the tuft of the tail is in the rebel's hands)
  // the saddlecloth follows the back and hangs on the flanks (a flat board cut through the robe: critic 2026-12-25)
  const cloth = new THREE.PlaneGeometry(1, 1, 20, 8), P3 = cloth.attributes.position;
  for (let i = 0; i < P3.count; i++) {
    const a = P3.getX(i) * 3.3, z = P3.getY(i) * 0.6, k = Math.sqrt(1 - (z / 0.62) ** 2);
    P3.setXYZ(i, Math.sin(a) * 0.232 * k, 0.82 + Math.cos(a) * 0.224 * k, z);
  }
  cloth.computeVertexNormals();
  const red0 = std('#8a2c22', 0.9);
  red0.side = THREE.DoubleSide;
  add(cloth, red0, 0, 0, -0.08, D.g);
  group.add(D.g);
  // astride, facing the tail
  R.root.position.set(0, 0.42, -0.1);
  R.root.scale.multiplyScalar(1 / 1.2);
  R.root.rotation.y = Math.PI;
  D.g.add(R.root);
  R.hat.visible = false;
  const straw = std('#d9b54a', 0.95);
  const crown = new THREE.Group();
  crown.position.set(0, 1.14, 0);
  R.body.add(crown);
  add(new THREE.TorusGeometry(0.17, 0.035, 6, 16).rotateX(Math.PI / 2), straw, 0, 0, 0, crown);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; add(new THREE.ConeGeometry(0.035, 0.2, 5).rotateX(0.2), straw, Math.cos(a) * 0.17, 0.12, Math.sin(a) * 0.17, crown); }
  // the executioner in front, the halter's rope in the hand, the axe on the shoulder
  const axe = toolGeo('axe', M);
  E.l.hand.add(axe);
  const rope = new THREE.Mesh(cylGeo(0.018, 0.018, 1, 5).translate(0, 0.5, 0), std('#b59a62', 0.9));
  group.add(rope);
  const crowd = B.folk(9);
  crowd.forEach((P, k) => {
    // the named ones where the camera ends, the others along the way
    const x = [2.1, 5.9, 3.4, 4.7, 0.8, -0.5, 7.1, 1.5, 6.5][k] + C.x - 3, z = C.z + 2.0 + (k > 6 ? 0.95 : 0.15 * (k % 2));
    P.root.position.set(x, 0, z);
    P.base = Math.PI;
    P.ph = rand01(seed, 'ride', k) * 6;
  });
  const throwers = crowd.slice(0, 5), CULPRIT = 2;
  const red = std('#c8281e', 0.45), pulp = std('#d8392a');
  const FLY = 0.42, STOP = 0.56; // the tomato in the air; the share of the shot when one hits the executioner
  const X0 = C.x - 2.4, X1 = C.x + 1.0;
  const xAt = (u) => lerp(X0, X1, Math.min(u, STOP) / STOP);
  let shots = [], T0 = 0, T1 = 1;
  const labels = B.label(crowd);
  const target = new THREE.Vector3(), from = new THREE.Vector3();
  // where a tomato lands at time t: on the rebel (body or head) or, the last one, on the executioner's hood
  const aim = (s, out) => {
    const x = xAt((s.land - T0) / (T1 - T0));
    return s.boss ? out.set(x + 1.75, 1.72, C.z + 0.17) : out.set(x - 0.12 + s.j * 0.2, 1.75 + s.h * 0.5, C.z + 0.27);
  };
  return {
    group, labels, banner: 'Backwards on a donkey!', focus: B.st.toWorld(C.x, 1.4, C.z),
    setWindow(t0, t1) {
      T0 = t0; T1 = t1;
      for (const s of shots) { s.ball.removeFromParent(); s.splat.removeFromParent(); }
      const plan = [[0.16, 0], [0.24, 4], [0.33, 1], [0.41, 3], [0.48, 0], [STOP, CULPRIT, true]];
      shots = plan.map(([u, k, boss], i) => {
        const ball = add(new THREE.SphereGeometry(0.085, 10, 8), red, 0, 0, 0, group);
        const splat = add(new THREE.SphereGeometry(boss ? 0.12 : 0.085, 8, 6).scale(1, 0.9, 0.4), pulp, 0, 0, 0, boss ? E.body : R.body);
        const s = { land: t0 + u * (t1 - t0), P: throwers[k], boss: !!boss, ball, splat, j: rand01(seed, 'rx', i) - 0.5, h: rand01(seed, 'ry', i) - 0.5 };
        // stuck where it burst: on the hood's side toward the crowd, on the rebel's clothes
        if (boss) splat.position.set(-0.1, 1.16, 0.17), splat.rotation.y = -0.5;
        else splat.position.set(0.1 + 0.12 * s.j, 0.5 + 0.5 * s.h, 0.27), splat.rotation.y = 0.4;
        return s;
      });
    },
    work: { strikeTimes: () => [], sound: null, hits: () => shots.map((s) => [s.land, 'splat']) },
    cam(u) {
      const x = xAt(ease(Math.min(1, u * 1.1)));
      return { pos: B.st.toWorld(x + 1.5, 2.0, C.z - 6.5 + 0.8 * ease(u)), look: B.st.toWorld(x + 0.62, 1.75, C.z) };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0)), x = xAt(u), going = u < STOP, w = x * 5.2;
      const since = t - (t0 + STOP * (t1 - t0));
      D.g.position.set(x, going ? 0.03 * Math.abs(Math.sin(w)) : 0, C.z);
      D.g.rotation.y = Math.PI / 2;
      D.g.rotation.z = going ? 0.03 * Math.sin(w) : 0;
      D.head.rotation.x = going ? 0.12 * Math.sin(w) : -0.15 + 0.1 * Math.sin(t * 3);
      // the rebel: holding on to the tail, wobbling; ducks at the tomatoes; when they stop, a look over the shoulder
      const duck = Math.max(0, ...shots.filter((s) => !s.boss).map((s) => { const d = t - s.land; return d > -0.1 && d < 0.35 ? 1 - Math.abs(d - 0.1) / 0.25 : 0; }));
      R.body.rotation.set(0.12 + 0.35 * duck, since > 0.5 ? 0.6 * ease((since - 0.5) / 0.4) : 0, going ? 0.09 * Math.sin(w * 0.5) : 0);
      R.legs.forEach((l, i) => { const s = i ? 1 : -1; legPose(R, i, -0.25 + 0.12 * Math.sin(t * 6 + i * 2), 0.55); l.rotation.z = s * 0.62; if (l.userData.knee) l.userData.knee.rotation.z = -s * 0.4; });
      R.r.g.rotation.set(-0.95 - 0.9 * duck, 0, 0.25); R.l.g.rotation.set(-0.95 - 0.9 * duck, 0, -0.25);
      // the executioner: walks in front; hit, he stops, turns slowly to us, a hand on the hip, the tomato on his face
      const turn = ease(span(since, 0.25, 0.85));
      E.root.position.set(x + 1.75, 0, C.z);
      E.root.rotation.y = lerp(Math.PI / 2, Math.PI + 0.25, turn);
      stride(E, w, going ? 0.55 : 0, { arms: false });
      E.r.g.rotation.set(lerp(0.35, -0.55, turn), 0, lerp(-0.1, -0.75, turn));
      if (E.r.elbow) E.r.elbow.rotation.set(0, 0, 1.5 * turn);
      E.l.g.rotation.set(-0.35, 0, 0.2);
      E.body.rotation.set(since > 0 && since < 0.3 ? 0.25 * Math.sin((since / 0.3) * Math.PI) : 0, 0, 0);
      group.updateMatrixWorld(true);
      // the rope from his hand (when he turns he lets it hang) to the donkey's head
      const inv = group.matrix.clone().invert();
      E.r.hand.getWorldPosition(from).applyMatrix4(inv);
      D.head.getWorldPosition(target).applyMatrix4(inv);
      rope.position.copy(from);
      const d = target.sub(from), len = d.length();
      rope.scale.set(1, len, 1);
      rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      // the crowd: laughing and throwing; then nobody did it: each points at the next one, the culprit looks up at the sky
      crowd.forEach((P, k) => {
        const mine = shots.find((s) => s.P === P && t > s.land - FLY - 0.45 && t < s.land + 0.2);
        P.root.rotation.y = Math.atan2(x + 0.3 - P.root.position.x, C.z - P.root.position.z);
        P.body.rotation.set(going ? -0.08 * Math.abs(Math.sin(t * 7 + P.ph)) : 0, 0, 0);
        P.l.g.rotation.set(-0.25, 0, 0.12); P.r.g.rotation.set(-0.25, 0, -0.12);
        if (since > 0.3) {
          if (k === CULPRIT) { P.r.g.rotation.set(0.5, 0, 0.25); P.l.g.rotation.set(0.5, 0, -0.25); P.body.rotation.set(-0.12, 0.3 * Math.sin(t * 2.5), 0); P.root.rotation.y = Math.PI; } else {
            const s = P.root.position.x > crowd[CULPRIT].root.position.x ? 1 : -1; // toward the culprit
            P.root.rotation.y = Math.PI;
            (s > 0 ? P.r : P.l).g.rotation.set(0, 0, s * -1.45 * ease(span(since, 0.3 + 0.05 * k, 0.6 + 0.05 * k)));
          }
        } else if (mine) {
          const a = t - (mine.land - FLY);
          P.r.g.rotation.set(a < 0 ? -0.4 - 2.4 * ease(1 + a / 0.45) : -2.8 + 2.0 * clamp01(a / 0.2), 0, -0.15);
        } else if (k % 3 !== 1) P.r.g.rotation.set(-2.5 + 0.35 * Math.sin(t * 8 + P.ph), 0, -0.2);
      });
      for (const s of shots) {
        const q = (t - (s.land - FLY)) / FLY;
        s.ball.visible = q >= 0 && q < 1;
        s.splat.visible = q >= 1;
        // (2026-12-25: it stayed on the hood like a red nose) it slides down the hood, then drops off
        if (s.boss) { const slide = ease(span(since, 0.95, 1.5)), fall = Math.max(0, since - 1.5); s.splat.position.set(-0.1, 1.16 - 0.3 * slide - 4.9 * fall * fall, 0.17 + 0.1 * slide + 0.4 * fall); if (s.splat.position.y < -0.55) s.splat.visible = false; }
        if (!s.ball.visible) continue;
        from.copy(s.P.root.position).setY(2.0);
        aim(s, target);
        s.ball.position.lerpVectors(from, target, q);
        s.ball.position.y += Math.sin(Math.PI * q) * 0.6;
      }
      B.place(labels);
    },
  };
}

/** The mountain of the castle's pots. */
export function buildPotWash(args) {
  const B = people(args);
  if (!B) return null;
  const { group, C, R, E } = B, { M, seed } = args;
  const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const iron = std('#4a4744', 0.55, { metalness: 0.4, side: THREE.DoubleSide }), copper = std('#b8703c', 0.4, { metalness: 0.5, side: THREE.DoubleSide }), tin = std('#b9bcc0', 0.35, { metalness: 0.5 }), soap = std('#f4f8fb', 0.5);
  /** A dirty pot (0), a copper pan (1) or a stack of tin plates (2), standing on its own bottom. */
  const pot = (kind, s = 1) => {
    const g = new THREE.Group(), mat = kind === 1 ? copper : iron;
    if (kind === 2) for (let i = 0; i < 4; i++) add(cylGeo(0.24, 0.16, 0.035, 16), i % 2 ? tin : iron, 0.01 * (i % 3), 0.02 + i * 0.045, 0, g);
    else {
      add(new THREE.CylinderGeometry(0.27, 0.22, kind ? 0.16 : 0.36, 16, 1, true).translate(0, kind ? 0.08 : 0.18, 0), mat, 0, 0, 0, g);
      add(cylGeo(0.22, 0.2, 0.03, 16), mat, 0, 0.015, 0, g);
      add(new THREE.TorusGeometry(0.27, 0.02, 6, 20).rotateX(Math.PI / 2), mat, 0, kind ? 0.16 : 0.36, 0, g);
      if (kind) add(cylGeo(0.02, 0.025, 0.4, 6).rotateZ(Math.PI / 2), mat, 0.45, 0.13, 0, g);
      else for (const x of [-0.29, 0.29]) add(new THREE.TorusGeometry(0.06, 0.015, 5, 10), mat, x, 0.27, 0, g);
    }
    g.scale.setScalar(s);
    return g;
  };
  // the mountain: rings of pots, narrower and narrower
  const H = new THREE.Vector3(C.x + 1.25, 0, C.z + 0.9);
  const heap = new THREE.Group();
  heap.position.copy(H);
  group.add(heap);
  let y = 0;
  [[7, 0.72], [6, 0.56], [5, 0.42], [4, 0.3], [3, 0.2], [1, 0]].forEach(([n, r], row) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + row * 0.6, p = pot((i + row) % 3, 1 + 0.15 * rand01(seed, 'pots', row, i));
      p.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      p.rotation.set(0.25 * (rand01(seed, 'potx', row, i) - 0.5), a + 1, 0.25 * (rand01(seed, 'potz', row, i) - 0.5));
      heap.add(p);
    }
    if (n > 1) add(cylGeo(r * 0.75, r, 0.36, 12), iron, 0, y + 0.18, 0, heap); // the dark inside of the heap
    y += 0.34;
  });
  const TOP = y + 0.02;
  // the tub, the suds, the clean ones (only one so far)
  const T = new THREE.Vector3(C.x - 0.35, 0, C.z - 0.35);
  add(new THREE.CylinderGeometry(0.6, 0.5, 0.55, 18, 1, true), std('#8a6238', 0.85, { side: THREE.DoubleSide }), T.x, 0.275, T.z);
  for (const h of [0.12, 0.44]) add(new THREE.TorusGeometry(0.57, 0.02, 5, 24).rotateX(Math.PI / 2), M.iron, T.x, h, T.z);
  add(cylGeo(0.57, 0.57, 0.03, 18), std('#9fc3d4', 0.2), T.x, 0.44, T.z);
  const suds = Array.from({ length: 22 }, (_, i) => { const a = rand01(seed, 'sud', i) * 6.28, r = Math.sqrt(rand01(seed, 'sud', i, 1)) * 0.5; return add(new THREE.SphereGeometry(0.05 + 0.08 * rand01(seed, 'sud', i, 2), 8, 6), soap, T.x + Math.cos(a) * r, 0.47, T.z + Math.sin(a) * r); });
  const clean = pot(2, 1.1);
  clean.position.set(T.x - 0.95, 0, T.z - 0.1);
  group.add(clean);
  // the rebel kneels behind the tub, toward the camera, a pot under the brush
  group.add(R.root);
  R.root.position.set(T.x, 0, T.z + 0.85);
  R.root.rotation.y = Math.PI;
  R.hat.visible = false;
  const mine = pot(0, 0.9);
  mine.position.set(T.x - 0.02, 0.4, T.z + 0.1);
  mine.rotation.x = -1.0;
  group.add(mine);
  const brush = new THREE.Group();
  add(cylGeo(0.05, 0.05, 0.22, 8).rotateZ(Math.PI / 2), M.wood, 0, -0.05, 0.05, brush);
  add(cylGeo(0.045, 0.06, 0.08, 8), M.clothIvory, 0, -0.12, 0.05, brush);
  R.r.hand.add(brush);
  // the executioner leans on the axe beside the tub, watching
  const axe = toolGeo('axe', M);
  axe.rotation.x = Math.PI;
  axe.position.set(0, -0.35, 0);
  E.r.hand.add(axe);
  E.root.position.set(T.x - 1.15, 0, T.z + 1.05);
  E.root.rotation.y = 2.3;
  // the named villagers bring more from the castle, one after another; the last pot does not stay on top
  const N = 5, carriers = B.folk(N);
  carriers.forEach((P, k) => { P.load = pot(k % 2, 1); P.load.position.set(-0.28, -0.1, 0.12); P.r.hand.add(P.load); });
  const last = pot(0, 1.15);
  group.add(last);
  const SLIDE = 0.6, LAND = 0.7; // the last pot starts to slide; lands on the rebel's head
  const labels = B.label(carriers);
  const a0 = new THREE.Vector3(H.x, TOP, H.z), a1 = new THREE.Vector3(), headAt = new THREE.Vector3();
  return {
    group, labels, banner: "Wash them. All of them!", focus: B.st.toWorld(C.x, 1.4, C.z),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + SLIDE * (t1 - t0) + 0.12, 'clang'], [t0 + LAND * (t1 - t0), 'clang']] },
    cam(u) { return { pos: B.st.toWorld(C.x - 0.5 + 0.35 * u, 1.85, C.z - 5.2 + 1.3 * ease(u)), look: B.st.toWorld(C.x + 0.2 - 0.3 * ease(u), lerp(1.35, 0.98, ease(u)), C.z + 0.2) }; },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0)), hit = t - (t0 + LAND * (t1 - t0));
      // scrubbing on the knees; the pot on the head: both arms up to it, then a nod of despair
      const on = hit > 0, stop = on ? 1 : 0;
      R.root.position.y = -0.3;
      R.legs.forEach((_, i) => legPose(R, i, -0.1, 1.45, 0.5));
      R.body.rotation.set(on ? 0.05 : 0.5 + 0.13 * Math.sin(t * 11), on ? 0 : 0.16 * Math.sin(t * 11), on && hit < 0.5 ? 0.12 * Math.sin(hit * 28) * (1 - hit * 2) : 0);
      const scrub = Math.sin(t * 11), peek = ease(span(hit, 0.55, 0.8)); // (hard at it; then he pushes the pot up off his face)
      R.root.updateWorldMatrix(true, true); for (const [k, x] of [['r', 1], ['l', -1]]) reach(R, k, on ? new THREE.Vector3(x * 0.33, 1.42 + 0.24 * peek, 0.12 + 0.06 * peek) : x > 0 ? new THREE.Vector3(0.12 + 0.22 * scrub, 0.98, 0.76 + 0.1 * Math.cos(t * 11)) : new THREE.Vector3(-0.3, 0.92, 0.72));
      suds.forEach((m, i) => { m.scale.setScalar(1 + 0.25 * Math.sin(t * 5 + i)); if (i % 3 === 0) { const w = (t * 0.55 + i * 0.13) % 1; m.position.y = 0.47 + 1.1 * w; m.scale.setScalar(0.75 * (1 - w)); } }); // (bubbles that rise)
      E.r.g.rotation.set(-0.5, 0, -0.15); E.l.g.rotation.set(on ? -1.4 + 0.2 * Math.sin(t * 14) : -0.1, 0, on ? -0.4 : 0.35);
      E.body.rotation.x = on ? 0.12 * Math.abs(Math.sin(t * 9)) : 0.04; // laughing
      // along behind the heap, up on tiptoe to put the pot down, and away again on the left behind the executioner
      carriers.forEach((P, k) => {
        const s = u * 1.25 + 0.42 - k * 0.24, x = lerp(C.x + 3.6, C.x - 3.2, span(s, 0, 1)), at = x < H.x + 0.1;
        const z = H.z + 1.35 + 0.12 * (k % 2);
        P.root.position.set(x, 0, z);
        P.root.rotation.y = -Math.PI / 2;
        P.root.visible = s > 0 && s < 1;
        stride(P, x * 3.4 + k, s > 0 && s < 1 ? 0.5 : 0, { arms: false });
        P.load.visible = !at;
        const reach = 1 - clamp01(Math.abs(x - H.x - 0.1) / 0.5);
        P.r.g.rotation.set(at && !reach ? -0.2 : -1.35 - 1.1 * reach, 0, at ? 0 : 0.25); P.l.g.rotation.set(at && !reach ? -0.2 : -1.35 - 1.1 * reach, 0, at ? 0 : -0.25);
      });
      // the last pot: on top, wobbles, slides off the heap and lands upside down on the head
      R.root.updateMatrixWorld(true); group.updateMatrixWorld(true);
      R.body.localToWorld(headAt.set(0, 1.42, 0)).applyMatrix4(group.matrix.clone().invert());
      const q = span(u, SLIDE, LAND), wob = span(u, 0.35, SLIDE) * (1 - q);
      a1.copy(headAt);
      last.position.lerpVectors(a0, a1, q);
      last.position.y += Math.sin(Math.PI * q) * 0.35;
      last.rotation.set(0, 0, on ? Math.PI + R.body.rotation.z : 0.22 * wob * Math.sin(t * 16) + Math.PI * q);
      if (on) { const p = ease(span(hit, 0.55, 0.8)); last.rotation.x = -R.body.rotation.x + 0.62 * p; last.position.y += 0.2 * p; last.position.z += 0.1 * p; }
      B.place(labels);
    },
  };
}
