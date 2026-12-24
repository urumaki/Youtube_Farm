// The Crusade the second time (owner 2026-12-21: an event that comes back is never told the same way twice running): a thief has
// taken the Golden Apple out of the throne room and the Crusaders ride after it. 'quest2', a cliffhanger: they follow the
// tracks down the road, a Crusader goes into the swamp up to the belt and is pulled out, they find the bandits' den in a
// ruined tower by night, tiptoe in between the sleepers, the Knight swaps the apple on the chief's belly for a cabbage, and a
// Crusader puts his foot in a bucket: they end in the bandits' cage. 'home2': the key is fished off the sleeping guard's belt
// with a pole, one knot for each bandit's boots, everybody up, everybody down, and the Crusaders go home over the rope bridge
// and take its planks with them. Comic: nobody is hurt. The country, the company and the bridge are crusade.js's; the bandits
// have no names (owner: no subscriber is ever a villain).
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { boxGeo, cylGeo } from '../kit.js';
import { nod } from '../work.js';
import { stride, legPose, bonfire, ease, clamp01, goldenApple } from './common.js';
import { nightLights, put } from './raid.js';
import { country, company, tagsOf, placeTags, holdStandard, marching, stand, kneel, gorge, bandit, hitsAt, returnShot, MZ, BZ, HALF } from './crusade.js';

export const DEN_SHOTS = {
  quest2: [['tracks', 0, 3.5], ['swamp', 3.5, 8.5], ['den', 8.5, 12], ['tiptoe', 12, 15.5], ['belly', 15.5, 21], ['bucket', 21, 25], ['cage', 25, 30]],
  home2: [['locked', 0, 3.5], ['key', 3.5, 7.5], ['knots', 7.5, 11], ['heap', 11, 15.5], ['planks', 15.5, 19], ['returned', 19, 23.5]],
};
const FOOTER = 'Subscribe to join the kingdom';
const lerp = THREE.MathUtils.lerp;
const span = (u, a, b) => clamp01((u - a) / (b - a));
const say = (at, a, b) => (t, t0, t1) => ((t - t0) / (t1 - t0) < at ? a : b);
const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

// ------------------------------------------------------------------ on the road, by day
/** Dark footprints down the road from z0 to z1. */
function footprints(F, z0, z1) {
  const mat = new THREE.MeshBasicMaterial({ color: '#2b2016' });
  for (let z = z0, k = 0; z > z1; z -= 0.55, k++) {
    const x = (k % 2 ? 0.16 : -0.16) + 0.25 * Math.sin(k * 0.5), m = mesh(new THREE.CircleGeometry(0.13, 10).rotateX(-Math.PI / 2).scale(0.75, 1, 1.5), mat, F.group, x, F.ground(x, z) + 0.07, z);
    m.castShadow = false;
  }
}
function tracksShot({ story, w, M, seed }) {
  const F = country(w, M, seed), { group } = F, co = company(M, story), Z = 26;
  for (const P of co.all) group.add(P.root);
  footprints(F, Z + 1.2, Z - 12);
  const labels = tagsOf(co.all);
  return {
    group, labels, banner: null, bannerAt: say(0.5, 'Someone stole the Golden Apple!', 'Follow the tracks!'), footer: FOOTER, phase: 0.15, low: true, focus: F.toWorld(0, 1.4, Z),
    cam: (u) => ({ pos: F.toWorld(1.9 - 0.5 * u, F.ground(1.9, Z - 4.6) + 1.15, Z - 4.8 + 0.4 * u), look: F.toWorld(-0.1, F.ground(0, Z) + 1.15, Z + 0.9), fov: 54 }),
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0), up = ease(span(u, 0.55, 0.68));
      co.all.forEach((P, i) => {
        const [dx, dz] = P.rank || [0, 0];
        stand(P);
        put(F, P, dx * 1.25, Z + dz, 0, -1);
        P.r.g.rotation.set(P.standard ? -1.2 : -0.5, 0, -0.1); P.l.g.rotation.set(-0.4, 0, 0.15);
        nod(P, 0.3 * (1 - up)); // all eyes on the ground
        if (i && up > 0 && !P.standard) P.r.g.rotation.x = lerp(-0.5, -2.5, up);
      });
      // the Knight down on a knee, a hand on the track; then up, pointing down the road
      const K = co.K;
      K.root.position.y += kneel(K, 1 - up);
      K.body.rotation.x = 0.55 * (1 - up);
      K.sword.visible = up > 0.5;
      K.l.g.rotation.set(lerp(-0.75, -0.3, up), 0, 0.1);
      K.r.g.rotation.set(lerp(-0.6, -1.65, up), 0, -0.1);
      nod(K, 0.4 * (1 - up));
      holdStandard(co);
      placeTags(labels, group);
    },
  };
}
/** The road goes under a swamp: one Crusader in it to the belt, the others on the rope. */
function swampShot({ story, w, M, seed }) {
  const F = country(w, M, seed), { group } = F, co = company(M, story, { banner: false }), Z = 8, POP = 0.68;
  for (const P of co.all) group.add(P.root);
  const y = F.ground(0, Z) + 0.12;
  const mud = mesh(new THREE.CircleGeometry(5.2, 30).rotateX(-Math.PI / 2).scale(1.25, 1, 1), new THREE.MeshStandardMaterial({ color: '#4a4226', roughness: 0.75 }), group, 0, y, Z - 1.5);
  mud.castShadow = false;
  const reed = new THREE.MeshStandardMaterial({ color: '#6d7a36', roughness: 1 });
  for (let i = 0; i < 60; i++) {
    const a = rand01(seed, 'reed', i) * 6.28, r = 4.6 + rand01(seed, 'reed', i, 1) * 1.6, x = Math.cos(a) * r * 1.25, z = Z - 1.5 + Math.sin(a) * r;
    if (z > Z + 1.2 && Math.abs(x) < 4) continue;
    mesh(cylGeo(0.015, 0.03, 1.1 + rand01(seed, 'reed', i, 2) * 0.7, 4), reed, group, x, F.ground(x, z) + 0.5, z).rotation.z = 0.25 * (rand01(seed, 'reed', i, 3) - 0.5);
  }
  const rope = new THREE.MeshStandardMaterial({ color: '#b49a68', roughness: 1 }), line = mesh(cylGeo(0.025, 0.025, 1, 6), rope, group);
  const boot = new THREE.Group();
  mesh(cylGeo(0.1, 0.085, 0.3, 10), M.gear, boot, 0, 0.2, 0); mesh(new THREE.SphereGeometry(0.1, 10, 7).scale(0.9, 0.7, 1.7), M.gear, boot, 0, 0.06, 0.1);
  group.add(boot);
  const labels = tagsOf(co.all), [sunk, ...rest] = co.men, pull = [co.K, ...rest], up = new THREE.Vector3(0, 1, 0);
  return {
    group, labels, banner: null, bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < 0.3 ? 'The road goes into a swamp' : u < POP + 0.08 ? 'PULL!' : 'One boot stays behind.'; }, footer: FOOTER, phase: 0.25, low: true,
    focus: F.toWorld(0, 1, Z), work: hitsAt([[POP, 'splat'], [POP + 0.05, 'splash']]),
    cam: (u) => ({ pos: F.toWorld(-1.9 + 0.4 * u, y + 2.4, Z - 6.8 + 0.3 * u), look: F.toWorld(0.15, y + 0.6, Z + 0.4), fov: 56 }),
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0), out = span(u, POP, POP + 0.1), heave = 0.5 + 0.5 * Math.sin(t * 6);
      const sz = lerp(Z - 2.2 + 0.1 * heave, Z + 1.0, ease(out));
      stand(sunk);
      sunk.sword.visible = false; if (sunk.shield) sunk.shield.visible = false;
      sunk.root.position.set(0, y - 0.95 + 0.06 * heave + 0.95 * ease(out) + 0.9 * Math.sin(Math.PI * out), sz);
      sunk.root.rotation.y = 0;
      sunk.r.g.rotation.set(-1.6, 0, 0.1); sunk.l.g.rotation.set(-1.6, 0, -0.1);
      if (out >= 1) { sunk.root.position.y = y - 0.02; kneel(sunk, 0); fallen(sunk, 1); } // flat on his face on dry land
      boot.visible = out > 0; boot.position.set(0.3, y - 0.05, Z - 2.0); boot.rotation.z = 0.25;
      const over = ease(span(u, POP + 0.02, POP + 0.14));
      pull.forEach((P, i) => {
        const z = Z + 2.2 + i * 0.85 + 0.12 * heave * (1 - over);
        stand(P);
        P.sword.visible = false; if (P.shield) P.shield.visible = false;
        put(F, P, i % 2 ? 0.34 : -0.34, z + 0.7 * over, 0, -1);
        if (u < 0.12) { P.r.g.rotation.set(-2.6, 0, 0.3); return; }
        P.body.rotation.x = lerp(-0.12 - 0.22 * heave, -0.25, over);
        legPose(P, 0, lerp(-0.55, -1.45, over), lerp(0.35, 0.2, over)); legPose(P, 1, lerp(-0.2, -1.4, over), lerp(0.4, 0.35, over));
        P.root.position.y -= lerp(0.06, 0.46, over); // the rope gives: all down on their seats
        P.r.g.rotation.set(lerp(-1.35, -2.2, over), 0, -0.6 * over); P.l.g.rotation.set(lerp(-1.35, -2.2, over), 0, 0.6 * over);
      });
      const a = new THREE.Vector3(0, sunk.root.position.y + 1.45, sz + 0.55), b = new THREE.Vector3(0, y + 1.15, Z + 2.2 + pull.length * 0.85);
      line.visible = u >= 0.12 && out < 0.6;
      line.position.copy(a).add(b).multiplyScalar(0.5); line.scale.y = a.distanceTo(b); line.quaternion.setFromUnitVectors(up, b.sub(a).normalize());
      placeTags(labels, group);
    },
  };
}
/** Flat on the face (k 0..1), as the players of the mob football. */
function fallen(P, k) {
  const e = ease(k);
  P.body.rotation.x = 1.45 * e;
  P.root.position.y -= 0.5 * e;
  P.r.g.rotation.set(-2.6 * e, 0, -0.4); P.l.g.rotation.set(-2.6 * e, 0, 0.4);
  legPose(P, 0, -0.4 * e, 0.3 * e); legPose(P, 1, -0.4 * e, 0.3 * e);
}

// ------------------------------------------------------------------ the bandits' den, by night (frame: the ruined tower's floor)
const FIRE = new THREE.Vector3(0.8, 0, 2.2);
const CHIEF = [-2.6, -2.8]; // where the chief sleeps, his back to a barrel
// the others: five round the fire, their feet to it; two by the wall on the left
const BEDS = [0.2, 1.05, 1.95, 2.75, 3.6].map((a) => [FIRE.x + Math.cos(a) * 2.35, FIRE.z + Math.sin(a) * 2.35, -Math.PI / 2 - a]).concat([[-5.0, 0.6, 1.4], [-4.8, 3.2, 1.7]]);
const CAGE = { x: 3.7, z: -3.1, w: 3.6, d: 2.3, h: 2.35 };
const PATH = -3.9; // x of the way in between the sleepers

function den(args, { chiefAsleep = true, night = 1 } = {}) {
  const { story, w, M, seed } = args;
  const F = country(w, M, seed), g = new THREE.Group();
  g.position.set(0, F.ground(0, MZ) + 0.2, MZ);
  F.group.add(g);
  const floor = mesh(cylGeo(10.5, 11.5, 0.5, 30), M.dirt, g, 0, -0.25, 1);
  floor.castShadow = false;
  // the ruined tower: a ring of broken wall, open toward +z
  for (let k = 0; k < 17; k++) {
    const a = Math.PI * (0.92 + (1.16 * k) / 16) + 0.0, h = 1.3 + 3.6 * rand01(seed, 'denw', k) * (0.45 + 0.55 * Math.sin((Math.PI * k) / 16));
    const m = mesh(boxGeo(1.75, h, 0.7), k % 3 ? M.stone : M.stoneDark, g, Math.cos(a) * 7.6, h / 2 - 0.05, 0.4 + Math.sin(a) * 7.4);
    m.rotation.y = -a + Math.PI / 2;
  }
  for (let k = 0; k < 14; k++) mesh(new THREE.DodecahedronGeometry(0.25 + 0.35 * rand01(seed, 'denr', k), 0), M.stoneDark, g, (k % 2 ? 1 : -1) * (6.3 + rand01(seed, 'denr', k, 1) * 1.6), 0.15, 1.5 + rand01(seed, 'denr', k, 2) * 5);
  // barrels, sacks, a heap of pots, straw to sleep on
  for (const [x, z] of [[CHIEF[0], CHIEF[1] - 0.62], [CHIEF[0] - 0.95, CHIEF[1] - 0.9], [CHIEF[0] + 0.9, CHIEF[1] - 1.1]]) mesh(cylGeo(0.42, 0.38, 1.05, 12), M.wood, g, x, 0.52, z);
  for (const [x, z, s] of [[-4.6, -2.4, 0.5], [-5.2, -1.6, 0.42], [-4.4, -3.3, 0.45]]) mesh(new THREE.SphereGeometry(s, 10, 8).scale(1, 0.8, 1), M.sack || M.clothIvory, g, x, s * 0.6, z);
  const straw = new THREE.MeshStandardMaterial({ color: '#8f7437', roughness: 1 });
  const beds = [...BEDS.map(([x, z]) => [x, z, 1.0]), [CHIEF[0], CHIEF[1] + 0.5, 1.15]];
  for (const [x, z, r] of beds) mesh(cylGeo(r * 0.8, r, 0.1, 11), straw, g, x, 0.03, z).castShadow = false;
  const fire = bonfire(g, M, FIRE, 24);
  // the cage: posts, bars and a lid of poles
  const cage = new THREE.Group();
  cage.position.set(CAGE.x, 0, CAGE.z);
  g.add(cage);
  for (const s of [-1, 1]) for (let x = -CAGE.w / 2; x <= CAGE.w / 2 + 0.01; x += 0.36) mesh(cylGeo(0.035, 0.04, CAGE.h, 6), M.woodDark, cage, x, CAGE.h / 2, s * CAGE.d / 2);
  for (const s of [-1, 1]) for (let z = -CAGE.d / 2 + 0.36; z < CAGE.d / 2 - 0.1; z += 0.36) mesh(cylGeo(0.035, 0.04, CAGE.h, 6), M.woodDark, cage, s * CAGE.w / 2, CAGE.h / 2, z);
  for (const y of [0.12, CAGE.h]) { for (const s of [-1, 1]) { mesh(boxGeo(CAGE.w + 0.15, 0.1, 0.1), M.wood, cage, 0, y, s * CAGE.d / 2); mesh(boxGeo(0.1, 0.1, CAGE.d + 0.15), M.wood, cage, s * CAGE.w / 2, y, 0); } }
  // the lock: a brass padlock with its hoop and keyhole on an iron band (the critic, 2026-12-24: it was a black box in the air)
  mesh(boxGeo(0.62, 0.09, 0.05), M.iron, cage, -0.18, 1.2, CAGE.d / 2 + 0.05); mesh(new THREE.TorusGeometry(0.065, 0.018, 8, 18, Math.PI), M.iron, cage, -0.18, 1.12, CAGE.d / 2 + 0.11);
  mesh(cylGeo(0.12, 0.12, 0.07, 20).rotateX(Math.PI / 2), M.gold, cage, -0.18, 1.02, CAGE.d / 2 + 0.11); mesh(cylGeo(0.024, 0.024, 0.08, 10).rotateX(Math.PI / 2), M.iron, cage, -0.18, 1.04, CAGE.d / 2 + 0.115); mesh(boxGeo(0.022, 0.08, 0.08), M.iron, cage, -0.18, 1.0, CAGE.d / 2 + 0.115);
  const co = company(M, story, { banner: false });
  for (const P of co.all) { g.add(P.root); if (P.shield) P.shield.visible = false; }
  const bs = Array.from({ length: 7 }, () => { const P = bandit(M); g.add(P.root); return P; });
  const chief = bandit(M, true);
  g.add(chief.root);
  const apple = goldenApple(M);
  g.add(apple);
  const labels = tagsOf(co.all), tmp = new THREE.Vector3();
  if (night) nightLights(F.group, 0.75);
  const warm = new THREE.PointLight('#ffb978', 5, 12, 1.4);
  g.add(warm);
  const D = {
    F, g, co, bs, chief, apple, labels, warm, cage,
    at: (x, y, z) => F.toWorld(x, g.position.y + y, MZ + z),
    /** Bandit i asleep on his back (k 1), sitting up as k goes to 0. */
    sleep(i, t, k = 1) {
      const P = bs[i], [x, z, h] = BEDS[i];
      stand(P);
      P.club.visible = false;
      P.root.position.set(x, lerp(-0.42, 0.2, k), z);
      P.root.rotation.set(-1.45 * k, h, 0, 'YXZ');
      legPose(P, 0, -1.4 * (1 - k) - 0.1 * k, 0.15); legPose(P, 1, -1.35 * (1 - k) - 0.05 * k, 0.3);
      P.r.g.rotation.set(lerp(-0.6, -0.9, k), 0, lerp(-0.3, -0.35, k)); P.l.g.rotation.set(lerp(-0.6, -0.2, k), 0, 0.5);
      P.body.position.y = 0.62 + 0.012 * k * Math.sin(t * 2 + i);
    },
    /** The chief asleep, sitting back against his barrel. */
    snore(t) {
      stand(chief);
      chief.club.visible = false;
      chief.root.position.set(CHIEF[0], -0.45, CHIEF[1]);
      chief.root.rotation.y = 0;
      chief.body.rotation.x = -0.42 - 0.03 * Math.sin(t * 2.2);
      legPose(chief, 0, -1.45, 0.1); legPose(chief, 1, -1.4, 0.3);
      chief.r.g.rotation.set(-0.15, 0, -0.75); chief.l.g.rotation.set(-0.15, 0, 0.75);
      nod(chief, -0.35 - 0.06 * Math.sin(t * 2.2));
    },
    /** A point of the chief's belly (den frame). */
    belly(t) { chief.body.updateWorldMatrix(true, false); return g.worldToLocal(chief.body.localToWorld(tmp.set(0, 0.42 + 0.03 * Math.sin(t * 2.2), 0.36))).clone(); },
    /** In somebody's hand: the apple there, held at arm angle a. */
    inHand(P, side, a, up = 0.12) { P[side].g.rotation.x = a; P[side].hand.updateWorldMatrix(true, false); apple.position.copy(g.worldToLocal(P[side].hand.getWorldPosition(tmp))); apple.position.y += up; },
    /** The Crusaders in the cage, in two rows. */
    caged(t) {
      const n = co.all.length, front = Math.ceil(n / 2);
      co.all.forEach((P, i) => {
        const row = i < front ? 0 : 1, m = row ? n - front : front, k = row ? i - front : i;
        stand(P);
        P.sword.visible = false;
        P.root.position.set(CAGE.x + (k - (m - 1) / 2) * 0.78, 0, CAGE.z + (row ? -0.5 : 0.45));
        P.root.rotation.y = 0;
        // the front row holds on to the bars
        P.r.g.rotation.set(row ? -0.2 : -1.25, 0, 0); P.l.g.rotation.set(row ? -0.2 : -1.25, 0, 0);
        nod(P, 0.12 + 0.05 * Math.sin(t + i));
      });
    },
  };
  D.scene = (d) => ({
    group: F.group, labels: d.labels ?? labels, footer: d.footer || FOOTER, phase: night, fog: 0.012, quietTown: true, low: true, banner: d.banner ?? null, ...(d.bannerAt ? { bannerAt: d.bannerAt } : {}),
    focus: D.at(...d.focus), ...(d.hits ? { work: hitsAt(d.hits) } : {}),
    cam: (u) => { const [p, l, fov] = d.cam(u); return { pos: D.at(...p), look: D.at(...l), fov: fov || 58 }; },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      F.group.visible = on;
      warm.visible = on;
      fire.update(t, on);
      if (!on) return;
      warm.position.set(...(d.warm || [0, 2.6, 4]));
      bs.forEach((_, i) => D.sleep(i, t));
      if (chiefAsleep) D.snore(t);
      d.play(t, (t - t0) / (t1 - t0));
      F.group.updateMatrixWorld(true);
      for (const l of labels) { l.pos.copy(l.P.root.position); l.pos.y += l.P.body.rotation.x > 1 ? 1.1 : 2.4; g.localToWorld(l.pos); l.hidden = !l.P.root.visible; }
    },
  });
  return D;
}
/** On tiptoe: knees high, arms out for balance. */
function tiptoe(P, ph, going = 1) {
  stride(P, ph, 0.5 * going, { arms: false });
  P.sword.visible = false;
  P.body.rotation.x += 0.18;
  P.r.g.rotation.set(-0.7, 0, -0.75); P.l.g.rotation.set(-0.7, 0, 0.75);
}

const DEN = {
  // from the dark outside: heads behind the grass, the fire in the ruin
  den(args) {
    const D = den(args), { co } = D;
    return D.scene({
      banner: "The bandits' den", focus: [0, 1.5, 4], warm: [0, 2.6, 9.5],
      cam: (u) => [[-1.6 + 0.6 * u, 2.7 - 0.2 * u, 15.4 - 0.9 * u], [0, 1.25, 1.5], 56],
      play(t, u) {
        co.all.forEach((P, i) => {
          stand(P);
          P.sword.visible = false;
          P.root.position.set(-2.1 + i * 0.72, kneel(P, 1), 9.6 + (i % 2) * 0.75);
          P.root.rotation.y = Math.PI + 0.12 * Math.sin(t * 2 + i);
          P.body.rotation.x = 0.35;
          P.r.g.rotation.set(-0.5, 0, 0);
        });
        const K = co.K;
        if (u > 0.4) K.r.g.rotation.set(-1.6, 0, 0.1); // there it is
        D.apple.position.copy(D.belly(t));
      },
    });
  },
  tiptoe(args) {
    const D = den(args), { co } = D;
    return D.scene({
      banner: 'Shhh...', focus: [PATH, 1, 3], warm: [-1.5, 3, 1],
      cam: (u) => [[-3.7 + 0.2 * u, 2.7, -5.4], [-3.3, 0.8, 3.0 - 0.6 * u], 60],
      play(t, u) {
        co.all.forEach((P, i) => {
          const z = lerp(6.4, 0.6, u) + i * 1.05;
          stand(P);
          P.root.position.set(PATH + 0.12 * Math.sin(z * 2), 0, z);
          P.root.rotation.y = Math.PI + 0.35 * Math.sin(t * 2.2 + i);
          tiptoe(P, z * 3.6 + i);
          if (i === 2) P.r.g.rotation.set(-2.5, 0, 0.75); // a finger to the lips
        });
        D.apple.position.copy(D.belly(t));
      },
    });
  },
  // the apple going up and down on the chief's belly; the Knight's hand; a cabbage in its place
  belly(args) {
    const D = den(args), { co } = D, K = co.K, cab = mesh(new THREE.SphereGeometry(0.15, 12, 9), args.M.greens, D.g);
    const GRAB = 0.42, SWAP = 0.56;
    return D.scene({
      bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < 0.34 ? 'It is on his belly!' : u < SWAP + 0.06 ? 'Slowly... slowly...' : 'He likes cabbage.'; },
      focus: [CHIEF[0], 0.9, CHIEF[1]], warm: [-1.4, 2.1, 0.4],
      cam: (u) => [[-1.5 - 0.5 * u, 1.55, 0.75 - 0.35 * u], [CHIEF[0] + 0.25, 0.72, CHIEF[1] + 0.1], 56],
      play(t, u) {
        const B = D.belly(t), take = ease(span(u, GRAB, GRAB + 0.1)), lay = ease(span(u, SWAP - 0.08, SWAP)), off = span(u, 0.78, 1);
        co.all.forEach((P, i) => {
          stand(P);
          P.sword.visible = false;
          P.root.position.set(-4.1 + (i % 3) * 0.35 - 0.2 * i, 0, 0.2 + i * 0.5);
          P.root.rotation.y = Math.PI - 0.4;
          P.r.g.rotation.set(-1.0, 0, 0.3); P.l.g.rotation.set(-1.0, 0, -0.3); // they cannot look
        });
        stand(K);
        K.root.position.set(CHIEF[0] + 1.02 + 0.8 * off, kneel(K, 0.55 * (1 - off)), CHIEF[1] + 0.42 + 1.4 * off);
        K.root.rotation.y = -Math.PI / 2 - 0.25 + 1.5 * ease(off);
        if (off > 0) stride(K, off * 9, 0.4, { arms: false });
        K.body.rotation.x = 0.35 * (1 - off);
        K.l.g.rotation.set(-1.5 + 0.5 * lay, 0, -0.1); // the cabbage hand
        K.r.g.rotation.set(-1.0, 0, 0);
        const reach = ease(span(u, 0.12, GRAB));
        if (take <= 0) { K.r.g.rotation.set(lerp(-0.4, -1.25, reach) + 0.04 * Math.sin(t * 17), 0, -0.1); D.apple.position.copy(B); } // the fingers shaking
        else { D.inHand(K, 'r', lerp(-1.25, -2.3, take)); }
        K.l.hand.updateWorldMatrix(true, false);
        const c = D.g.worldToLocal(K.l.hand.getWorldPosition(new THREE.Vector3())); c.y += 0.12;
        cab.position.copy(c.lerp(B, lay));
        if (u > 0.66 && u < 0.78) D.chief.l.g.rotation.set(-1.0, 0, -0.35); // he hugs it in his sleep
      },
    });
  },
  // the last Crusader puts his foot in a bucket, and the heap of pots comes down
  bucket(args) {
    const D = den(args), { co } = D, { M } = args, CLANG = 0.34, last = co.men.at(-1);
    const pail = mesh(cylGeo(0.24, 0.18, 0.3, 12), M.iron, D.g), pots = Array.from({ length: 7 }, (_, i) => mesh(cylGeo(0.2, 0.15, 0.26, 10), i % 2 ? M.iron : M.gold, D.g));
    return D.scene({
      bannerAt: say(CLANG, 'Tiptoe... tiptoe...', 'CLANG!'), focus: [-2, 1, 3], hits: [[CLANG, 'clang'], [CLANG + 0.05, 'clang'], [CLANG + 0.1, 'anvil'], [CLANG + 0.17, 'clang']], warm: [-2.5, 2.6, 6.2],
      cam: (u) => [[-5.6 + 0.4 * u, 2.0, 8.2 - 0.4 * u], [-3.2, 0.75, 2.4], 58],
      play(t, u) {
        const go = Math.min(u, CLANG) / CLANG, froze = span(u, CLANG, CLANG + 0.03), wake = ease(span(u, CLANG + 0.14, CLANG + 0.3));
        [...co.men].reverse().concat(co.K).forEach((P, i, arr) => {
          const z = lerp(-1.4, 0.9, go) + (arr.length - 1 - i) * 0.95;
          stand(P);
          P.root.position.set(PATH + (P === last ? 0.25 : 0), 0, P === last ? 3.4 : z - 1.3);
          P.root.rotation.y = froze ? 0.7 : 0;
          tiptoe(P, z * 3.6 + i, froze ? 0 : 1);
          if (froze) { P.r.g.rotation.set(-1.9, 0, 0.5); P.l.g.rotation.set(-1.9, 0, -0.5); P.root.position.y = 0.12 * Math.sin(Math.PI * span(u, CLANG, CLANG + 0.08)); }
        });
        const wob = froze ? Math.sin(t * 9) : 0;
        if (froze) { legPose(last, 1, -0.7 + 0.1 * wob, 0.4); last.r.g.rotation.set(-1.2, 0, -1.3 + 0.3 * wob); last.l.g.rotation.set(-1.2, 0, 1.3 + 0.3 * wob); last.body.rotation.z = 0.12 * wob; } else last.body.rotation.z = 0;
        last.root.updateWorldMatrix(true, true);
        const foot = last.legs[1].userData.foot.getWorldPosition(new THREE.Vector3());
        if (froze) pail.position.copy(D.g.worldToLocal(foot)).add(new THREE.Vector3(0, 0.06, 0)); else pail.position.set(PATH + 0.35, 0.15, 3.6);
        pots.forEach((p, i) => { const k = span(u, CLANG + 0.02 + i * 0.015, CLANG + 0.16 + i * 0.02), a = i * 2.1; p.position.set(-2.2 + (i % 3) * 0.25 + Math.cos(a) * 1.1 * k, lerp(0.13 + Math.floor(i / 3) * 0.27, 0.15, k * k) + 0.4 * Math.sin(Math.PI * k), 4.9 + Math.sin(a) * 0.8 * k); p.rotation.set(k * 5 + i, 0, k * 1.5); });
        D.bs.forEach((P, i) => { D.sleep(i, t, 1 - wake); if (wake > 0.5) P.root.rotation.y = Math.atan2(PATH - P.root.position.x, 2 - P.root.position.z); });
        D.inHand(co.K, 'r', froze ? -1.9 : -1.0);
      },
    });
  },
  // in the cage; the chief has the apple again
  cage(args) {
    const D = den(args, { chiefAsleep: false }), { chief } = D;
    return D.scene({
      bannerAt: say(0.58, 'Caught!', 'To be continued...'), footer: 'Subscribe to see what happens tomorrow', focus: [CAGE.x, 1.1, CAGE.z + 1], hits: [[0.06, 'ram'], [0.09, 'clang']], warm: [2.4, 2.7, 0.8],
      cam: (u) => { const k = ease(span(u, 0.35, 1)); return [[4.9 - 0.7 * k, 1.75 + 0.9 * k, 2.1 + 1.4 * k], [3.3 - 0.4 * k, 1.1, -2.4], 60]; },
      play(t) {
        D.caged(t);
        stand(chief);
        chief.club.visible = false;
        chief.root.position.set(2.15, 0, -0.75);
        chief.root.rotation.y = 0.65;
        chief.body.rotation.x = -0.12 - 0.07 * Math.sin(t * 13); // a big laugh
        chief.l.g.rotation.set(-0.5, 0, 0.9);
        D.inHand(chief, 'r', -2.6 + 0.1 * Math.sin(t * 5));
        D.bs.forEach((P, i) => {
          if (i < 2) return;
          stand(P);
          P.club.visible = true;
          P.root.position.set([-0.2, 0.5, 6.4, 6.1, 1.0][i - 2], 0, [-3.6, -4.6, -2.2, -1.1, -1.6][i - 2]);
          P.root.rotation.y = Math.atan2(CAGE.x - P.root.position.x, CAGE.z - P.root.position.z);
          P.r.g.rotation.set(-2.6 + 0.3 * Math.sin(t * 8 + i), 0, 0);
          P.root.position.y = 0.06 * Math.abs(Math.sin(t * 8 + i));
        });
      },
    });
  },

  // ---------------- 'home2'
  locked(args) {
    const D = den(args, { chiefAsleep: true });
    return D.scene({
      banner: "Locked in the bandits' cage", focus: [CAGE.x, 1.1, CAGE.z + 1], warm: [3.4, 2.5, 0.8],
      cam: (u) => [[4.5 - 0.5 * u, 1.65, 1.5 - 0.5 * u], [3.35, 1.05, -2.5], 58],
      play(t) { D.caged(t); warden(D, t); D.apple.position.copy(D.belly(t)); },
    });
  },
  // a pole through the bars, and the ring of keys off the sleeping guard's belt
  key(args) {
    const D = den(args), { co } = D, { M } = args, HOOK = 0.42;
    const pole = mesh(cylGeo(0.018, 0.022, 1, 6), M.wood, D.g), keys = new THREE.Group(), up = new THREE.Vector3(0, 1, 0);
    mesh(new THREE.TorusGeometry(0.1, 0.014, 6, 18), M.gold, keys);
    for (const s of [-1, 0, 1]) { mesh(boxGeo(0.02, 0.17, 0.02), M.gold, keys, s * 0.05, -0.17, 0).rotation.z = s * 0.3; mesh(boxGeo(0.05, 0.03, 0.02), M.gold, keys, s * 0.075 + 0.02, -0.24, 0); }
    keys.scale.setScalar(1.35);
    D.g.add(keys);
    return D.scene({
      bannerAt: say(0.66, 'Do not wake up... do not wake up...', 'Got it!'), focus: [1.8, 0.9, -2.4], hits: [[0.7, 'clang']], warm: [1.8, 2.2, 0.1],
      cam: (u) => [[2.35 - 0.2 * u, 1.5, 0.75 - 0.2 * u], [1.75, 0.72, -2.5], 56],
      play(t, u) {
        D.caged(t);
        const G = warden(D, t), H = co.all[0];
        const belt = new THREE.Vector3(G.root.position.x + 0.28, 0.42, G.root.position.z + 0.28);
        stand(H);
        H.sword.visible = false;
        H.root.position.set(CAGE.x - CAGE.w / 2 + 0.62, kneel(H, 0.7), CAGE.z + 0.35);
        H.root.rotation.y = -Math.PI / 2;
        H.body.rotation.x = 0.3;
        H.r.g.rotation.set(-1.35, 0, 0); H.l.g.rotation.set(-1.35, 0, 0);
        H.r.hand.updateWorldMatrix(true, false);
        const a = D.g.worldToLocal(H.r.hand.getWorldPosition(new THREE.Vector3())), hook = ease(span(u, 0.08, HOOK)), lift = ease(span(u, HOOK, 0.6)), back = ease(span(u, 0.6, 0.8));
        const tip = new THREE.Vector3(lerp(belt.x + 0.5, belt.x, hook), lerp(0.95, belt.y + 0.06, hook) + 0.55 * lift + 0.02 * Math.sin(t * 13), lerp(belt.z + 0.3, belt.z, hook)).lerp(a.clone().add(new THREE.Vector3(-0.35, 0.25, 0.1)), back);
        pole.position.copy(a).add(tip).multiplyScalar(0.5); pole.scale.y = Math.max(0.3, a.distanceTo(tip)); pole.quaternion.setFromUnitVectors(up, tip.clone().sub(a).normalize());
        keys.position.copy(u < HOOK ? belt : tip); keys.position.y -= u < HOOK ? 0 : 0.1; keys.rotation.set(0, 0.4, u < HOOK ? 0 : 0.35 * Math.sin(t * 7));
        if (u > 0.7) co.all.slice(1).forEach((P, i) => { P.r.g.rotation.set(-2.6 + 0.2 * Math.sin(t * 9 + i), 0, 0); });
        D.apple.position.copy(D.belly(t));
      },
    });
  },
  // the boots tied together, one knot each
  knots(args) {
    const D = den(args), { co } = D, rope = bootRope(D, args.M);
    return D.scene({
      banner: 'One knot for each bandit', focus: [FIRE.x, 0.8, FIRE.z], warm: [0.2, 3.0, 6.4],
      cam: (u) => [[-2.2 + 1.2 * u, 3.4, 8.8 - 0.4 * u], [0.5, 0.45, 2.1], 58],
      play(t, u) {
        co.all.forEach((P, i) => {
          stand(P);
          P.sword.visible = false;
          if (i === 0) { // the Knight, back at the chief's belly
            const k = ease(span(u, 0.1, 0.6));
            P.root.position.set(CHIEF[0] + 1.1, 0, lerp(0.4, CHIEF[1] + 0.6, k)); P.root.rotation.y = k < 1 ? Math.PI : -1.2;
            tiptoe(P, k * 14, k > 0 && k < 1 ? 1 : 0);
            return;
          }
          const [x, z] = BEDS[(i - 1) % 5], dx = FIRE.x - x, dz = FIRE.z - z, L = Math.hypot(dx, dz), s = i > 5 ? -1 : 1;
          P.root.position.set(x + dx / L * 0.95 + s * dz / L * 0.62, kneel(P, 1), z + dz / L * 0.95 - s * dx / L * 0.62);
          P.root.rotation.y = Math.atan2(-s * dz / L, s * dx / L);
          P.body.rotation.x = 0.5;
          P.r.g.rotation.set(-0.9 + 0.2 * Math.sin(t * 11 + i), 0, 0.25); P.l.g.rotation.set(-0.9 - 0.2 * Math.sin(t * 11 + i), 0, -0.25);
        });
        rope(null);
        D.apple.position.copy(D.belly(t));
      },
    });
  },
  // the chief wakes, everybody up, everybody down
  heap(args) {
    const D = den(args, { chiefAsleep: false }), { co, chief } = D, cab = mesh(new THREE.SphereGeometry(0.15, 12, 9), args.M.greens, D.g), rope = bootRope(D, args.M);
    const ROAR = 0.12, UP = 0.3, FALL = 0.5;
    return D.scene({
      bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < UP ? 'A CABBAGE?!' : u < FALL ? 'After them!' : 'Down they go!'; }, focus: [0, 1, 3], warm: [-0.4, 3.0, 7],
      hits: [[FALL + 0.02, 'ram'], [FALL + 0.08, 'ram'], [FALL + 0.14, 'ram']],
      cam: (u) => [[1.4 - 1.0 * u, 2.6, 10.2 - 0.6 * u], [-0.4, 0.85, 1.8], 58],
      play(t, u) {
        // the chief on his feet, the cabbage in his hand
        const up = ease(span(u, 0, ROAR));
        D.snore(t);
        if (up > 0.4) {
          stand(chief);
          const run = ease(span(u, UP + 0.05, FALL));
          chief.root.position.set(CHIEF[0] + 0.7 * run, 0, CHIEF[1] + 0.5 + 3.4 * run);
          chief.root.rotation.y = 0.15;
          chief.l.g.rotation.set(-2.7 + 0.2 * Math.sin(t * 14), 0, 0.3);
          chief.r.g.rotation.set(-2.2, 0, -0.2);
          if (run > 0 && run < 1) { stride(chief, run * 14, 0.7, { arms: false }); }
          const f = span(u, FALL + 0.1, FALL + 0.2); // over his own men
          if (f > 0) fallen(chief, f);
        }
        chief.r.hand.updateWorldMatrix(true, false);
        cab.position.copy(D.g.worldToLocal(chief.r.hand.getWorldPosition(new THREE.Vector3()))); cab.position.y += 0.12;
        D.bs.forEach((P, i) => {
          const wake = ease(span(u, 0.16 + 0.015 * i, UP + 0.015 * i)), f = span(u, FALL + 0.02 * i, FALL + 0.1 + 0.02 * i), [x, z] = BEDS[i];
          if (wake < 1) { D.sleep(i, t, 1 - wake); return; }
          stand(P);
          P.club.visible = f <= 0;
          const go = ease(span(u, UP + 0.02 * i, FALL)); // one step each, the rope pulls tight
          P.root.position.set(x + (x > FIRE.x ? 0.5 : -0.25) * go, 0, z + 0.9 * go);
          P.root.rotation.y = 0.2 * (x - FIRE.x) + (i % 2 ? 0.25 : -0.25);
          P.r.g.rotation.set(-2.5, 0, 0);
          if (go > 0 && go < 1) stride(P, go * 7 + i, 0.6, { arms: false });
          if (f > 0) { fallen(P, f); if (f >= 1) P.r.g.rotation.x += 0.3 * Math.sin(t * 10 + i); }
        });
        rope(u >= UP ? D.bs : null);
        // the Crusaders are off already, the apple held high
        co.all.forEach((P, i) => {
          const x = lerp(-7.5, 9, span(u, 0.04, 0.62)) - (i - 3) * 0.95;
          stand(P);
          P.sword.visible = false;
          P.root.position.set(x, 0, 6.7 + (i % 2) * 0.55);
          P.root.rotation.y = Math.PI / 2;
          stride(P, x * 2.4 + i, 0.8);
          P.root.visible = Math.abs(x) < 8.5;
        });
        D.inHand(co.K, 'r', -2.8);
        D.apple.visible = co.K.root.visible;
      },
    });
  },
  // over the gorge: the planks have come along
  planks(args) {
    const { story, w, M, seed } = args, F = country(w, M, seed), { group } = F, G = gorge(F, M, seed), co = company(M, story, { banner: false });
    for (const P of co.all) { group.add(P.root); P.sword.visible = false; if (P.shield) P.shield.visible = false; }
    G.planks.forEach((p, k) => { p.visible = k > 21; });
    const bs = Array.from({ length: 8 }, (_, i) => { const P = bandit(M, i === 3); group.add(P.root); return P; });
    const loads = co.men.map((P) => plankOn(P, M)), apple = goldenApple(M), labels = tagsOf(co.all), tmp = new THREE.Vector3();
    group.add(apple);
    const near = BZ + HALF, far = BZ - HALF;
    return {
      group, labels, banner: null, bannerAt: say(0.45, 'Where is the bridge?', 'The Crusaders took it with them!'), footer: FOOTER, phase: 0.2, fog: 0.006, low: true, focus: F.toWorld(0, G.top + 1, BZ),
      cam: (u) => ({ pos: F.toWorld(3.2 - 0.6 * u, G.top + 2.5, near + 7.6 - 0.8 * u), look: F.toWorld(-0.4, G.top + 0.8, near - 2.5), fov: 60 }),
      update(t, t0, t1) {
        group.visible = t >= t0 && t < t1;
        if (!group.visible) return;
        co.all.forEach((P, i) => {
          stand(P);
          const side = i % 2 ? 1 : -1, z = near + 1.6 + Math.floor(i / 2) * 1.0;
          P.root.position.set(i ? side * (1.15 + 0.35 * Math.floor(i / 2)) : 0.1, G.top, z);
          P.root.rotation.y = i ? Math.PI * (i % 3 ? 0.1 : 0.9) * side : Math.PI * 0.12;
          P.body.rotation.x = -0.08 * Math.max(0, Math.sin(t * 13 + i)); // laughing
          P.r.g.rotation.set(i ? -2.3 : -2.8 + 0.1 * Math.sin(t * 6), 0, -0.15);
          P.l.g.rotation.set(i ? -0.3 : -0.3, 0, 0.2);
        });
        for (const l of loads) l.visible = true;
        bs.forEach((P, i) => {
          stand(P);
          P.root.position.set(-2.6 + i * 0.75, G.top + 0.12 * Math.abs(Math.sin(t * 9 + i * 1.7)), far - 1.0 - (i % 2) * 0.6);
          P.root.rotation.y = 0;
          P.r.g.rotation.set(-2.6 + 0.4 * Math.sin(t * 12 + i), 0, -0.2); P.l.g.rotation.set(i % 2 ? -2.4 : -0.4, 0, 0.3);
        });
        co.K.r.hand.updateWorldMatrix(true, false);
        apple.position.copy(group.worldToLocal(co.K.r.hand.getWorldPosition(tmp))); apple.position.y += 0.14;
        placeTags(labels, group);
      },
    };
  },
  returned: (args) => returnShot(args, { banner: 'The Golden Apple is home!', load: plankOn }),
};
/** The bandit who guards the cage, asleep against it on its left, the keys at his belt. */
function warden(D, t) {
  const P = D.bs[0];
  stand(P);
  P.club.visible = false;
  P.root.position.set(CAGE.x - CAGE.w / 2 - 0.62, -0.42, CAGE.z + 0.55);
  P.root.rotation.set(0, 0.35, 0, 'YXZ');
  P.body.rotation.x = -0.1 + 0.02 * Math.sin(t * 2);
  legPose(P, 0, -1.4, 0.15); legPose(P, 1, -1.35, 0.35);
  P.r.g.rotation.set(-0.35, 0, -0.2); P.l.g.rotation.set(-0.35, 0, 0.2);
  nod(P, 0.45 + 0.05 * Math.sin(t * 2));
  return P;
}
/** The rope round the boots of the five by the fire: at their beds (null), or at the feet of `bs`. */
function bootRope(D, M) {
  const mat = new THREE.MeshStandardMaterial({ color: '#c8ab72', roughness: 1 }), up = new THREE.Vector3(0, 1, 0);
  const bits = Array.from({ length: 4 }, () => mesh(cylGeo(0.022, 0.022, 1, 6), mat, D.g)), knots = Array.from({ length: 5 }, () => mesh(new THREE.TorusGeometry(0.13, 0.03, 6, 14).rotateX(Math.PI / 2), mat, D.g));
  return (bs) => {
    const p = BEDS.slice(0, 5).map(([x, z], i) => {
      if (bs) return new THREE.Vector3(bs[i].root.position.x, 0.12, bs[i].root.position.z);
      const dx = FIRE.x - x, dz = FIRE.z - z, L = Math.hypot(dx, dz);
      return new THREE.Vector3(x + dx / L * 0.62, 0.3, z + dz / L * 0.62);
    });
    knots.forEach((k, i) => { k.position.copy(p[i]); k.visible = !bs; });
    bits.forEach((b, i) => { const a = p[i], c = p[i + 1]; b.position.copy(a).add(c).multiplyScalar(0.5); b.scale.y = a.distanceTo(c); b.quaternion.setFromUnitVectors(up, c.clone().sub(a).normalize()); });
  };
}
/** A bridge plank on somebody's right shoulder. */
function plankOn(P, M) {
  const m = mesh(boxGeo(0.36, 0.06, 1.9), M.wood, P.body, 0.27, 0.98, 0.1);
  m.rotation.set(0.12, 0, 0.12);
  return m;
}

const SHOTS = { tracks: tracksShot, swamp: swampShot, ...DEN };
/** One shot of the second Crusade. */
export function denShot(args) {
  const f = SHOTS[args.story.shot];
  return f && args.story.gate ? f(args) : null;
}
