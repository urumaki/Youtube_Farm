// A day in the life of a scholar the second time (owner 2026-12-21: an event that comes back is never told the same way twice
// running): the same dive out of the sun into the scholar's head and the same flight out of the window at the end (the video
// loops), but this scholar reads so much that the bell has rung already: a run up the lane through the hens, the doors of
// the University closing, the corridor and a tower of books, the whole class looking round at the door, and at night the
// eyes that close over the page. All through the scholar's own eyes. The sets are dayinlife.js's and room.js's.
import * as THREE from 'three';
import { rig, toolGeo, nod } from '../work.js';
import { person, stride, ease, clamp01 } from './common.js';
import { boxGeo } from '../kit.js';
import { buildLectureRoom } from '../room.js';
import { chicken } from './quarrel.js';
import { JOBS } from '../../../sim/tiers.js';
import { rand01 } from '../../../sim/prng.js';
import { eyesOf, within, lane, candleRoom, nightSky, SUN } from './dayinlife.js';

export const LATE_SHOTS = [['dive', 0, 4.5], ['run', 4.5, 8.3], ['closing', 8.3, 12.5], ['books', 12.5, 17], ['stares', 17, 21.5], ['nod', 21.5, 26], ['loop', 26, 30]];
const COLOR = JOBS.scholar.color, FOV = 74;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp;
const span = (u, a, b) => clamp01((u - a) / (b - a));
const say = (at, a, b) => (t, t0, t1) => ((t - t0) / (t1 - t0) < at ? a : b);
const RUN = 9; // the run's stride (rad/s)
const BOUNCE = (t) => 0.085 * Math.abs(Math.cos(t * RUN)); // the eyes rise and fall more than at a walk
/** Running: the arms pumping before the eyes. */
function running(P, t, going = 1) {
  stride(P, t * RUN, 0.75 * going, { arms: false });
  const s = Math.sin(t * RUN);
  P.r.g.rotation.set(-1.35 + 0.55 * s * going, 0, -0.12); P.l.g.rotation.set(-1.35 - 0.55 * s * going, 0, 0.12);
}

/** Up the lane at a run, the hens out of the way. */
function run(args, F) {
  const { M, seed } = args, { group, toWorld, ground } = F, L = lane(F), P = person(M, COLOR), eyes = eyesOf(P), T = 3.8;
  group.add(P.root);
  P.r.hand.add(toolGeo('book', M));
  const x0 = L.x(4.5), at = (s) => x0 - 3.1 * s;
  const hens = Array.from({ length: 9 }, (_, i) => { const c = chicken(M); c.scale.setScalar(1.1); group.add(c); return { c, x: x0 - 3.6 - i * 1.15, z: 0.3 + (rand01(seed, 'hen', i) - 0.5) * 1.7, s: i % 2 ? 1 : -1 }; });
  return {
    group, labels: [], low: true, banner: null, bannerAt: say(0.4, 'Is that... the bell?', 'LATE!'), focus: L.eye(7),
    cam(u) {
      const s = u * T, x = at(s), pos = toWorld(x - 0.1, ground(x, 0.3) + 1.66 + BOUNCE(s), 0.3);
      const dir = L.fwd.clone().add(V(0, lerp(-0.45, -0.2, ease(u * 3)), 0.09 * Math.sin(s * RUN * 0.5))).normalize();
      return { pos, look: pos.clone().addScaledVector(dir, 4), fov: FOV, near: 0.05 };
    },
    update(t, t0, t1) {
      group.visible = within(t, t0, t1);
      if (!group.visible) return;
      const s = t - t0, x = at(s);
      P.root.position.set(x, ground(x, 0.3), 0.3);
      P.root.rotation.y = -Math.PI / 2;
      running(P, s);
      eyes.hide(true);
      hens.forEach(({ c, x: hx, z, s: sd }, i) => {
        const k = ease(clamp01((hx + 3.4 - x) / 2.2)), hz = z + sd * 2.0 * k; // off to the side, wings and all
        c.position.set(hx - 0.5 * k, ground(hx, hz) + 0.75 * Math.sin(Math.PI * k) + (k <= 0 ? 0.03 * Math.abs(Math.sin(t * 6 + i)) : 0), hz);
        c.rotation.set(0, k > 0 ? (sd > 0 ? 0 : Math.PI) + 0.4 * Math.sin(t * 30) : i * 1.7, 0.3 * Math.sin(t * 28) * Math.sin(Math.PI * k));
      });
    },
  };
}

/** The corridor at a run: heads turn, and somebody carries far too many books. */
function books(args, F, corridorSet) {
  const { M, seed } = args, C = corridorSet(args, F), { set, w, group } = C, P = person(M, COLOR), eyes = eyesOf(P), T = 4.5, HIT = 0.56;
  set.add(P.root);
  P.l.hand.add(toolGeo('book', M));
  const X = 9.4, at = (s) => { const u = s / T, stop = 0.5 * ease(span(u, HIT, HIT + 0.1)); return Math.max(X + 0.95, 23.5 - 5.4 * Math.min(s, HIT * T)) - 1.7 * span(u, HIT + 0.22, 1) * T * 0.9 * (stop ? 1 : 0); };
  const A = person(M, COLOR); // with the tower of books
  set.add(A.root);
  const cols = [M.clothRed, M.clothBlue, M.woodDark, M.clothIvory, M.wood];
  const pile = Array.from({ length: 11 }, (_, i) => { const b = new THREE.Mesh(boxGeo(0.34 - 0.04 * (i % 3), 0.075, 0.26), cols[i % 5]); b.castShadow = true; set.add(b); return b; });
  return {
    group, labels: C.labels, interior: true, focus: w(10, 1.5, 0), banner: null, bannerAt: say(HIT, 'No running in the halls!', 'Sorry! Sorry! SORRY!'),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + HIT * (t1 - t0), 'ram'], [t0 + (HIT + 0.08) * (t1 - t0), 'hoe'], [t0 + (HIT + 0.13) * (t1 - t0), 'hoe']] },
    cam(u) {
      const s = u * T, x = at(s), go = u < HIT ? 1 : span(u, HIT + 0.24, HIT + 0.34) * 0.6, d = u > HIT ? Math.exp(-(u - HIT) * 22) : 0;
      const pos = w(x - 0.08, 1.67 + BOUNCE(s) * go + 0.06 * d * Math.sin(s * 60), 0.25), yaw = 0.16 * Math.sin(s * 2.1);
      const down = u > HIT ? Math.sin(Math.PI * span(u, HIT + 0.06, HIT + 0.34)) : 0;
      return { pos, look: pos.clone().add(V(-Math.cos(yaw), -0.08 - 0.75 * down, Math.sin(yaw))), fov: FOV, near: 0.05 };
    },
    update(t, t0, t1) {
      const on = within(t, t0, t1);
      C.light(on);
      if (!on) return;
      const s = t - t0, u = s / T, hit = span(u, HIT, HIT + 0.13), x = at(s);
      P.root.position.set(x, 0, 0.25);
      P.root.rotation.y = -Math.PI / 2;
      running(P, s, u < HIT ? 1 : 0.4);
      if (u > HIT && u < HIT + 0.24) { P.r.g.rotation.set(-1.9, 0, -0.3); P.l.g.rotation.set(-1.9, 0, 0.3); }
      eyes.hide(true);
      // the carrier comes on, cannot see over the pile; afterwards against the wall, the arms still out
      const ax = lerp(4.4, X, span(u, 0, HIT)), back = ease(hit);
      stride(A, u < HIT ? t * 5 : 0, u < HIT ? 0.35 : 0, { arms: false });
      A.root.position.set(ax - 0.5 * back, 0, lerp(-0.1, -1.0, back));
      A.root.rotation.y = Math.PI / 2;
      A.r.g.rotation.set(-1.35, 0, 0.12); A.l.g.rotation.set(-1.35, 0, -0.12);
      A.body.rotation.x = -0.12 - 0.15 * back;
      pile.forEach((b, i) => {
        const y0 = 0.92 + i * 0.077, wob = 0.03 * i * Math.sin(t * 4), k = span(u, HIT + i * 0.006, HIT + 0.17 + i * 0.008);
        const a = rand01(seed, 'pile', i) * 6.28, r = 0.35 + 0.8 * rand01(seed, 'pile', i, 1);
        if (k <= 0) { b.position.set(ax + 0.46, y0, A.root.position.z + wob); b.rotation.set(0, 0.15 * Math.sin(i * 2), 0); return; }
        b.position.set(lerp(X + 0.46, X - 0.1 + Math.cos(a) * r, k), lerp(y0, 0.05 + 0.03 * (i % 3), k * k) + 0.7 * Math.sin(Math.PI * k), lerp(-0.1, 0.15 + Math.sin(a) * r, k));
        b.rotation.set(5 * k * (i % 2 ? 1 : -1) * (k < 1 ? 1 : 0), a * k, 0);
      });
      C.talk(t, x, u);
    },
  };
}

/** Through the door at the back of the lecture: everybody looks round. */
function stares(args, F) {
  const { M, seed } = args, anchor = F.toWorld(0, 150, 60), lr = buildLectureRoom({ variant: 'lecture', anchor, away: 0, M, seed, id: 6, heightAt: () => anchor.y, rig, color: COLOR });
  const w = (x, y, z) => lr.room.localToWorld(V(x, y, z)), P = person(M, COLOR), eyes = eyesOf(P), T = 4.5;
  lr.room.add(P.root);
  P.l.hand.add(toolGeo('book', M));
  lr.students.find((s) => s.i === 1).P.root.visible = false; // his empty seat
  const z = (u) => lerp(6.15, 4.95, ease(span(u, 0, 0.3)));
  return {
    group: new THREE.Group().add(lr.room), interior: true, labels: [], focus: lr.focus, banner: null, bannerAt: say(0.62, 'Good morning...', 'Everybody saw that.'),
    cam(u) {
      const bob = u < 0.3 ? 0.03 * Math.abs(Math.sin(u * 40)) : 0, pos = w(-0.86, 1.67 + bob, z(u) - 0.08);
      // along the rows of faces, then down at the floor
      const a = w(-0.4, 1.25, 1.2).lerp(w(1.5, 1.05, 3.2), ease(span(u, 0.34, 0.5))).lerp(w(-1.9, 1.05, 3.2), ease(span(u, 0.52, 0.68))).lerp(w(-0.85, 0.2, 4.0), ease(span(u, 0.76, 0.88)));
      return { pos, look: a, fov: FOV, near: 0.05 };
    },
    update(t, t0, t1) {
      const on = within(t, t0, t1);
      lr.update(t, on);
      if (!on) return;
      const u = (t - t0) / T, seen = ease(span(u, 0.16, 0.26));
      P.root.position.set(-0.86, 0, z(u));
      P.root.rotation.y = Math.PI;
      stride(P, u < 0.3 ? u * 40 : 0, u < 0.3 ? 0.3 : 0);
      P.r.g.rotation.set(u > 0.42 && u < 0.72 ? -1.75 : -0.3, 0, u > 0.42 && u < 0.72 ? -0.35 + 0.25 * Math.sin(t * 8) : 0); // a small wave
      eyes.hide(true);
      for (const { P: Q, i } of lr.students) {
        const base = Q.userDataYaw ??= Q.root.rotation.y, px = Q.root.position.x, side = px < -0.86 ? -1 : 1; // round by the near shoulder
        Q.root.rotation.y = base - side * 1.0 * seen;
        Q.body.rotation.set(0.25 * (1 - seen), -side * 0.75 * seen, 0);
        Q.head.rotation.y = Q.hat.rotation.y = -side * 0.75 * seen;
        nod(Q, 0.1);
        Q.r.g.rotation.set(-1.0, 0, -0.2); Q.l.g.rotation.set(-1.0, 0, 0.2);
        if (i % 2) Q.body.rotation.x = 0.1 * Math.abs(Math.sin(t * 9 + i)) * seen; // laughing
      }
    },
  };
}

/** Night: the page, and the eyelids. */
function nodOff(args, F) {
  const { M, seed } = args, { group, toWorld } = F, room = candleRoom(group, M, seed), sky = new THREE.Group(), night = nightSky(sky, toWorld(27, 10, 0));
  const lids = new THREE.Group(), black = new THREE.MeshBasicMaterial({ color: '#050304', fog: false, side: THREE.DoubleSide }), up = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), black), lo = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), black);
  lids.add(up, lo);
  // shut (0 open .. 1): a slow blink, a longer one, then wide open again
  const shut = (u) => Math.max(0.55 * Math.sin(Math.PI * span(u, 0.12, 0.24)), 0.85 * Math.sin(Math.PI * span(u, 0.28, 0.46)), ease(span(u, 0.5, 0.62)) * (1 - ease(span(u, 0.72, 0.76))));
  return {
    group: new THREE.Group().add(group, sky, lids), interior: true, labels: [], phase: 1, focus: toWorld(28, 9.5, 0), banner: null, bannerAt: say(0.7, 'Just one more page...', 'Awake! Awake.'),
    cam(u) {
      const pos = room.eyes.eye(new THREE.Vector3()), k = THREE.MathUtils.smoothstep(u, 0.76, 0.95);
      const look = room.page.clone().add(V(0, -0.1 * shut(u), 0)).lerp(pos.clone().addScaledVector(SUN, 5), k), dir = look.clone().sub(pos).normalize();
      lids.position.copy(pos).addScaledVector(dir, 0.08);
      lids.lookAt(pos);
      const h = 0.17, s = shut(u); // half the picture's height there, a little over
      up.position.y = 0.25 + h * (1 - s); lo.position.y = -0.25 - h * (1 - s);
      return { pos, look, fov: 70, near: 0.05 };
    },
    update(t, t0, t1) {
      const on = within(t, t0, t1);
      group.visible = sky.visible = lids.visible = on;
      if (!on) return;
      const u = (t - t0) / (t1 - t0);
      room.update(t, u < 0.5 ? 1 - shut(u) : 0);
      room.eyes.hide(true);
      night(1, 0);
    },
  };
}

export const LATE = { run, books, stares, nod: nodOff };
