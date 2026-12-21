// The Crusade (owner 2026-11-07, src/sim/stories.js `crusade`). Owner 2026-12-05: more elaborate, with dramatic moments,
// over three days: the call (games.js), then two days that take the whole video, one shot after another (timeline.js,
// CRUSADE_SHOTS).
// Day 2 ('quest', a cliffhanger to the end of the video): the Crusaders ride out from below the waist; an old rope bridge
// over a gorge, a plank snaps under a Crusader, who drops and hangs from the planks until the Knight, on his knees, catches
// his wrist and pulls him up; a storm over the abandoned mausoleum, lightning, the crows fly off, the Knight pushes the door;
// in the crypt the door slams behind them, it goes dark, the torches flare one by one and bandits rise all round them; the
// fight: the bandits' chief knocks the Knight's sword out of his hand and lifts his club over him, a Crusader's shield
// takes the blow, the Knight shoves the chief down; the bandits lie out cold; the Knight lifts the Golden Apple from the
// tomb, the floor shakes and dust falls; a great slab crashes down over the way out, the pillars crack, the Crusaders back
// to back: "To be continued...".
// Day 3 ('home'): the slab will not move; the Knight's torch flame bends, a draught from under the tomb; they push the
// tomb aside, steps down into a tunnel; they shake the bandits awake and take them along (nobody stays behind); out of a
// hillock beside the mausoleum they run and dive as the mausoleum falls in on itself in a cloud of dust, the Knight last
// with the apple; the dusty bandits bow and run off into the trees; home through the Second Wall's gate, the town cheering
// (as after the raid, raid.js gateFrame). Then the usual wide shot, goal and call to action.
// Every Crusader and the Knight wear their name tag. Comic, never cruel: the bandits are knocked down and saved, nobody
// bleeds, nobody falls. The ride, the bridge and the mausoleum are in a country of their own (see `country`), the crypt
// under it.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo, gableGeo, unfight } from '../kit.js';
import { BANDIT, paladinArmor } from '../outfits.js';
import { nod, legPose } from '../work.js';
import { person, stride, castTag, flameMaterial, flicker, ease, clamp01, castPerson, goldenApple } from './common.js';
import { heightAt } from '../../../sim/world.js';
import { gateFrame, put, doors, obstacles } from './raid.js';
import { bolt, FLASHES } from './storm.js';
import { versionOf } from '../../../sim/stories.js';
import { denShot } from './crusadeDen.js';

export const CRUSADE_SHOTS = {
  quest: [['march', 0, 3.5], ['bridge', 3.5, 8.5], ['mausoleum', 8.5, 12], ['trap', 12, 15.5], ['fight', 15.5, 21], ['relic', 21, 25], ['trapped', 25, 30]],
  home: [['shaking', 0, 3.5], ['draught', 3.5, 7.5], ['wake', 7.5, 11], ['collapse', 11, 15.5], ['bandits', 15.5, 19], ['return', 19, 23.5]],
};
const FOOTER = 'Subscribe to join the kingdom';
const FOLK = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d', '#7b6a43'];
export const MZ = -40; // the mausoleum's middle along the road; its door faces the way the Crusaders come (+z) at MZ + 3
const CRYPT = -60; // the crypt under it (a set of its own, only seen in its shots)
const span = (u, a, b) => clamp01((u - a) / (b - a));
const lerp = THREE.MathUtils.lerp;
const pulse = (u, c, w) => Math.exp(-(((u - c) / w) ** 2));
export const hitsAt = (list) => ({ strikeTimes: () => [], sound: null, hits: (t0, t1) => list.map(([u, kind]) => [t0 + u * (t1 - t0), kind]) });
const clangs = (from, to, every) => { const out = []; for (let u = from; u < to; u += every) out.push([u, 'clang']); return out; };
/** A shaking camera (the crypt coming down): pos and look moved together a few centimetres. */
export function shaken(c, t, a) {
  if (a <= 0) return c;
  const d = new THREE.Vector3(Math.sin(t * 41) * a, Math.sin(t * 53 + 1) * a * 0.7, Math.sin(t * 47 + 2) * a);
  return { ...c, pos: c.pos.clone().add(d), look: c.look.clone().add(d.multiplyScalar(0.6)) };
}
// the formation behind the Knight: two files, three deep (frame offsets, behind = toward the town, +z)
export const RANKS = [[-0.95, 1.7], [0.95, 1.7], [-0.95, 3.2], [0.95, 3.2], [-0.95, 4.7], [0.95, 4.7]];

// The country the Crusaders ride through (owner 2026-11-07): a set of its own east of the map, where the land is flat and
// the town's ground ends far behind the fog, so nothing of the town gets in the way: grass on the land's own heights, a
// dirt road along -z, copses of trees either side, low hills far off. Frame: x across the road, z along it (the mausoleum
// at MZ, its door toward +z), y the world's height.
// Owner 2026-12-19: the zones the Explorers find stand on it too (zones.js), without the Crusade's own road, copses and green
// hills (`bare`): `yaw` turns the frame (where the sun stands in it), `rise(x, z)` is the zone's own ground added to the land's,
// `tint(c, x, z)` changes the grass's colour, `cells` is the mesh's fineness over its 260 m.
const X0 = 7000;
export function country(w, M, seed, { yaw = 0, rise = null, tint = null, cells = 65, bare = false } = {}) {
  const group = new THREE.Group();
  group.position.set(X0, 0, 0);
  group.rotation.y = yaw;
  group.updateMatrix();
  group.matrixAutoUpdate = false;
  group.updateMatrixWorld(true);
  group.visible = false;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const ground = (x, z) => heightAt(w, X0 + x * cos + z * sin, z * cos - x * sin) + (rise ? rise(x, z) : 0);
  const toWorld = (x, y, z) => new THREE.Vector3(X0 + x * cos + z * sin, y, z * cos - x * sin);
  const geo = new THREE.PlaneGeometry(260, 260, cells, cells).rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = [];
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, ground(x, z));
    c.set('#5d7a38').offsetHSL(0, 0, (rand01(seed, 'cgr', i) - 0.5) * 0.06);
    tint?.(c, x, z);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  land.receiveShadow = true;
  land.userData.soft = true; // (the land: what stands on it is what one can walk into)
  group.add(land);
  if (bare) return { group, ground, toWorld, land };
  // the road, a strip of dirt following the land
  const rp = [], ri = [];
  for (let k = 0, z = 40; z >= MZ + 4; z -= 2, k++) {
    for (const x of [-1.7, 1.7]) rp.push(x, ground(x, z) + 0.04, z);
    if (z > MZ + 5) ri.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
  }
  const road = new THREE.BufferGeometry();
  road.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  road.setIndex(ri);
  road.computeVertexNormals();
  const roadMesh = new THREE.Mesh(road, M.dirt);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);
  // copses either side of the road (never on it, never round the mausoleum), low hills far off
  const leaves = new THREE.MeshStandardMaterial({ color: '#33522a', roughness: 0.95 });
  const cone = new THREE.ConeGeometry(2.2, 7, 8).translate(0, 5.5, 0), trunk = cylGeo(0.25, 0.35, 2.2, 6).translate(0, 1.1, 0);
  for (let i = 0; i < 90; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (9 + rand01(seed, 'ctree', i) * 70), z = 40 - rand01(seed, 'ctree', i, 1) * 150;
    if (Math.hypot(x, z - MZ) < 16) continue;
    const s = 0.8 + rand01(seed, 'ctree', i, 2) * 0.7;
    for (const [g, m] of [[cone, leaves], [trunk, M.woodDark]]) {
      const o = new THREE.Mesh(g, m);
      o.position.set(x, ground(x, z) - 0.2, z);
      o.scale.setScalar(s);
      o.castShadow = true;
      group.add(o);
    }
  }
  const hill = new THREE.MeshLambertMaterial({ color: '#4f6b33' });
  for (const [x, z, r] of [[-90, -170, 60], [70, -190, 75], [150, -60, 55], [-160, -40, 60]]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 10).scale(1, 0.3, 1), hill);
    o.position.set(x, ground(x, z) - 4, z);
    group.add(o);
  }
  return { group, ground, toWorld };
}


/** The cast: the Knight first, then the Crusaders (named), each a rig in plate with the white and red. */
export function company(M, story, { banner = true } = {}) {
  const lead = story.knight || { name: null, job: 'knight' };
  const K = person(M, JOBS.knight?.color || JOBS.guard.color);
  const k = paladinArmor(K, M);
  K.c = lead; K.sub = 'Knight'; K.sword = k.sword;
  const crew = (story.crusaders || []).slice(0, 6);
  while (crew.length < 4) crew.push(null);
  const men = crew.map((c, i) => {
    const P = person(M, JOBS.guard.color);
    const a = paladinArmor(P, M, { shield: !(banner && i === 0) });
    P.c = c; P.sub = 'Crusader'; P.sword = a.sword; P.shield = a.shield; P.rank = RANKS[i];
    if (banner && i === 0) {
      // the standard: a white banner with the red cross on a pole, in place of the sword
      a.sword.visible = false;
      const pole = new THREE.Group();
      const white = new THREE.MeshStandardMaterial({ color: '#f1efe8', roughness: 0.8, side: THREE.DoubleSide });
      const red = new THREE.MeshStandardMaterial({ color: '#b3202a', roughness: 0.6, side: THREE.DoubleSide });
      const m = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; pole.add(o); return o; };
      m(cylGeo(0.03, 0.03, 3.0, 6).translate(0, 1.0, 0), M.woodDark);
      m(new THREE.PlaneGeometry(0.75, 1.0).translate(0.4, 2.0, 0), white);
      m(new THREE.PlaneGeometry(0.14, 0.8).translate(0.4, 2.05, 0.005), red);
      m(new THREE.PlaneGeometry(0.6, 0.13).translate(0.4, 2.2, 0.005), red);
      pole.position.set(0, -0.62, 0.05);
      pole.rotation.x = Math.PI; // the hand's -y is down the arm: the pole stands up from the fist held forward
      P.r.hand.add(pole);
      P.standard = pole;
    }
    return P;
  });
  return { K, men, all: [K, ...men] };
}
export const tagsOf = (all) => all.filter((P) => P.c?.name || P.sub === 'Knight').map((P) => ({ P, ...castTag(P.c, P.sub) }));
export function placeTags(labels, group, tmp = new THREE.Vector3()) {
  for (const l of labels) { l.pos.copy(tmp.copy(l.P.root.position).setY(l.P.root.position.y + 2.45)).applyMatrix4(group.matrix); l.hidden = !l.P.root.visible; }
}
// owner 2026-12-14 (a critic's look at the last 10 videos: on 12-06 the standard's banner dragged on the cobbles): the pole
// followed the arm, forward and down; it stands upright every frame, whatever the arm does, the banner across the body
const qHand = new THREE.Quaternion(), qRoot = new THREE.Quaternion();
export function holdStandard(co) {
  for (const P of co.men) {
    if (!P.standard) continue;
    P.root.updateWorldMatrix(true, true);
    P.r.hand.getWorldQuaternion(qHand);
    P.root.getWorldQuaternion(qRoot);
    P.standard.quaternion.copy(qHand.invert().multiply(qRoot));
  }
}
/** March: legs swinging, the sword at the shoulder (or the standard held up), the shield arm across. */
export function marching(P, ph, amp = 0.5) {
  stride(P, ph, amp, { arms: false });
  P.r.g.rotation.set(P.standard ? -1.2 : -0.55, 0, -0.1);
  P.l.g.rotation.set(-0.5 + 0.15 * Math.sin(ph), 0, 0.15);
  nod(P, 0);
}
/** Back to a plain standing pose (a rig a shot moved about in another pose last frame). */
export function stand(P) {
  P.root.rotation.x = P.root.rotation.z = 0;
  P.body.rotation.set(0, 0, 0);
  stride(P, 0, 0, { arms: false });
  nod(P, 0);
}
/** Down on one knee (k 0..1), facing where the root faces. */
export function kneel(P, k) {
  legPose(P, 0, -1.9 * k, 1.9 * k);
  legPose(P, 1, 1.05 * k, 0.52 * k);
  return -0.45 * k; // how far the root goes down
}

// --- outside: the ride out, from below ---
function marchShot(args) {
  const { story, w, M, seed } = args;
  const F = country(w, M, seed);
  const { group } = F;
  const co = company(M, story);
  for (const P of co.all) group.add(P.root);
  const labels = tagsOf(co.all);
  const z0 = 30, z1 = 23;
  return {
    group, labels, banner: 'The Crusaders ride out', footer: FOOTER, phase: 0.15, low: true,
    focus: F.toWorld(0, 1.6, (z0 + z1) / 2),
    cam(u) {
      const h = lerp(z0, z1, u);
      // from below the waist, in front of the Knight looking up at the formation
      return { pos: F.toWorld(1.2, F.ground(1.2, h - 4.6) + 0.6, h - 4.6), look: F.toWorld(-0.1, F.ground(0, h) + 2.2, h + 1.6), fov: 54 };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const h = lerp(z0, z1, clamp01((t - t0) / (t1 - t0)));
      co.all.forEach((P, i) => {
        const [dx, dz] = P.rank || [0, 0];
        put(F, P, dx, h + dz, 0, -1);
        marching(P, (h + dz) * 3.2 + (i % 2) * Math.PI, 0.5);
      });
      holdStandard(co);
      placeTags(labels, group);
    },
  };
}

// --- the old rope bridge over a gorge: a plank snaps, the Knight catches the Crusader ---
export const BZ = 88, HALF = 8, CLIFF = 12, SAG = 1.0, PLANKS = 24, BREAK = 12;
export function gorge(F, M, seed) {
  const g = new THREE.Group();
  const g0 = F.ground(0, BZ);
  const top = g0 + CLIFF;
  const rock = new THREE.MeshStandardMaterial({ color: '#7d766a', roughness: 1 });
  const rockDark = new THREE.MeshStandardMaterial({ color: '#5a554c', roughness: 1 });
  const grass = new THREE.MeshLambertMaterial({ color: '#5d7a38' });
  let n = 0;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(unfight(geo, n++), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  for (const side of [1, -1]) {
    // the two cliffs: rock up to just under the top, a cap of grass, jagged rocks down the faces
    const zc = BZ + side * (HALF + 15);
    add(boxGeo(70, CLIFF + 5.7, 30), rock, 0, top - 0.3 - (CLIFF + 5.7) / 2, zc);
    add(boxGeo(70, 0.3, 30), grass, 0, top - 0.15, zc);
    for (let k = 0; k < 22; k++) {
      const r = 0.9 + rand01(seed, 'gorge', side, k) * 1.8;
      add(new THREE.DodecahedronGeometry(r, 0), k % 3 ? rock : rockDark, -30 + k * 2.9, g0 + rand01(seed, 'gorge', side, k, 1) * (CLIFF - 1), BZ + side * (HALF + 0.2 - rand01(seed, 'gorge', side, k, 2) * 0.6));
    }
    for (let k = 0; k < 5; k++) add(new THREE.DodecahedronGeometry(0.4 + rand01(seed, 'gtop', side, k) * 0.5, 0), rockDark, (k % 2 ? 1 : -1) * (2.4 + k * 1.7), top + 0.1, BZ + side * (HALF + 1.5 + k * 0.9));
    // the posts the bridge hangs from
    for (const x of [-0.75, 0.75]) add(cylGeo(0.09, 0.11, 1.6, 7), M.woodDark, x, top + 0.6, BZ + side * HALF);
  }
  // the river far below, with stones
  add(boxGeo(70, 0.2, 2 * HALF), new THREE.MeshStandardMaterial({ color: '#365a6b', roughness: 0.3, metalness: 0.1 }), 0, g0 + 0.25, BZ);
  for (let k = 0; k < 12; k++) add(new THREE.DodecahedronGeometry(0.4 + rand01(seed, 'river', k) * 0.7, 0), rockDark, -20 + k * 3.4, g0 + 0.3, BZ + (rand01(seed, 'river', k, 1) - 0.5) * 12);
  // the deck: planks on a sagging curve, the hand ropes above, hangers between
  const deckAt = (s) => top - 0.06 - SAG * Math.sin(Math.PI * s);
  const zAt = (s) => BZ + HALF - 2 * HALF * s;
  const plankMat = new THREE.MeshStandardMaterial({ color: '#6e5638', roughness: 0.95 });
  const planks = [];
  for (let k = 0; k < PLANKS; k++) {
    const s = (k + 0.5) / PLANKS;
    const m = add(boxGeo(1.3, 0.06, 0.52), plankMat, (rand01(seed, 'plank', k) - 0.5) * 0.06, deckAt(s), zAt(s), 0, (rand01(seed, 'plank', k, 1) - 0.5) * 0.08);
    m.userData.home = m.position.clone();
    planks.push(m);
  }
  const rope = new THREE.MeshStandardMaterial({ color: '#8b7652', roughness: 1 });
  const segment = (a, b) => {
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(cylGeo(0.025, 0.025, len, 5), rope);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    m.castShadow = true;
    g.add(m);
  };
  const N = 16;
  for (const x of [-0.75, 0.75]) {
    for (let k = 0; k < N; k++) {
      const s0 = k / N, s1 = (k + 1) / N;
      segment(new THREE.Vector3(x, deckAt(s0) + 1.0 + 0.35 * Math.sin(Math.PI * s0), zAt(s0)), new THREE.Vector3(x, deckAt(s1) + 1.0 + 0.35 * Math.sin(Math.PI * s1), zAt(s1)));
      segment(new THREE.Vector3(x * 0.88, deckAt(s0) - 0.05, zAt(s0)), new THREE.Vector3(x * 0.88, deckAt(s1) - 0.05, zAt(s1)));
      if (k % 2 === 1) segment(new THREE.Vector3(x * 0.88, deckAt(s1) - 0.05, zAt(s1)), new THREE.Vector3(x, deckAt(s1) + 1.0 + 0.35 * Math.sin(Math.PI * s1), zAt(s1)));
    }
  }
  /** The deck's height under z (the cliff's top off the bridge). */
  const deckY = (z) => (Math.abs(z - BZ) < HALF ? deckAt((BZ + HALF - z) / (2 * HALF)) + 0.03 : top);
  F.group.add(g);
  return { g, top, g0, planks, deckY, zb: zAt((BREAK + 0.5) / PLANKS) };
}
function bridgeShot(args) {
  const { story, w, M, seed } = args;
  const F = country(w, M, seed);
  const { group } = F;
  const G = gorge(F, M, seed);
  const co = company(M, story);
  for (const P of co.all) group.add(P.root);
  const labels = tagsOf(co.all);
  // single file: the Knight, the Crusader who falls (right behind him), the standard bearer, the others
  const [faller, bearer, ...rest] = co.men;
  const file = [co.K, faller, bearer, ...rest];
  const D = 1.6, zb = G.zb;
  const UB = 0.32, GRAB = 0.46, PULL = [0.55, 0.76], GO = 0.84; // the plank snaps; the Knight's hand; pulled up; on again
  const head = (u) => (u < UB ? lerp(zb - D + 5, zb - D, u / UB) : u < GO ? zb - D : lerp(zb - D, zb - D - 3.2, ease(span(u, GO, 1))));
  const halves = [0, 1].map((k) => { const m = G.planks[BREAK].clone(); m.scale.set(0.5, 1, 1); group.add(m); m.visible = false; return { m, s: k ? 1 : -1 }; });
  const at = (P, x, y, z, heading) => { P.root.position.set(x, y, z); P.root.rotation.set(0, heading, 0); };
  return {
    group, labels, footer: FOOTER, phase: 0.2, fog: 0.008, low: true,
    banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < UB ? 'The old rope bridge' : 'Hold on!'),
    focus: F.toWorld(0, G.top - 1, zb),
    work: hitsAt([[UB, 'lance']]),
    cam(u) {
      // from the side, out over the gorge: the file on the bridge, then close on the gap, the drop below
      const k = ease(span(u, 0.22, 0.4));
      // (side on to the gap, so the Knight never hides the hands)
      return {
        pos: F.toWorld(lerp(7.5, 6.4, k), G.top + lerp(1.6, -0.2, k), lerp(zb + 4.5, zb - 0.45, k)),
        look: F.toWorld(0, G.top - lerp(0.6, 1.6, k), lerp(zb + 0.5, zb - 0.45, k)), fov: lerp(56, 52, k),
      };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0);
      // the bridge sways a little, and bounces after the snap
      const bounce = u > UB ? 0.09 * Math.sin((u - UB) * 60) * Math.exp(-(u - UB) * 9) : 0;
      G.planks.forEach((m, k) => {
        m.position.copy(m.userData.home);
        m.position.y += 0.02 * Math.sin(t * 2 + k * 0.3) + bounce * Math.sin(Math.PI * (k + 0.5) / PLANKS);
      });
      // the plank in two halves, down into the gorge
      G.planks[BREAK].visible = u < UB;
      for (const { m, s } of halves) {
        m.visible = u >= UB;
        if (!m.visible) continue;
        const dt = (u - UB) * (t1 - t0);
        const h = G.planks[BREAK].userData.home;
        m.position.set(h.x + s * (0.33 + 0.4 * dt), h.y - 4.9 * dt * dt, h.z + s * 0.1 * dt);
        m.rotation.set(dt * 3 * s, 0, s * (0.6 + dt * 4));
        m.visible = m.position.y > G.g0;
      }
      const z0 = head(u);
      file.forEach((P, i) => {
        stand(P);
        let z = z0 + i * D;
        // (owner 2026-12-14, a critic's look at the last 10 videos: pulled up 0.25 m from the Knight, the two were one inside
        // the other; the Knight steps back as he pulls, the Crusader follows him onto the planks, 0.6 m behind)
        if (P === faller && u >= UB) z = u < PULL[1] ? zb - 0.1 : u < GO ? lerp(zb - 0.35, z0 + D - 1.0, ease(span(u, PULL[1], GO))) : z0 + D - 1.0;
        const walking = u < UB || u >= GO;
        at(P, 0, G.deckY(z), z, Math.PI);
        if (walking) marching(P, z * 3.4 + (i % 2) * Math.PI, 0.45);
        else if (P !== co.K && P !== faller) {
          // a gasp: leaning back, arms out
          const g = ease(span(u, UB, UB + 0.06)) * (1 - span(u, 0.78, GO));
          P.body.rotation.x = -0.15 * g;
          P.r.g.rotation.set(-0.6 * g, 0, -0.9 * g);
          P.l.g.rotation.set(-0.6 * g, 0, 0.9 * g);
          nod(P, 0.35 * g); // looking down at the gap
        }
      });
      // the Knight: turns, back to the gap, down on a knee, the right hand down to the wrist; up again, pulling
      if (u >= UB && u < GO) {
        const K = co.K;
        const turn = ease(span(u, UB + 0.01, UB + 0.07));
        const back = ease(span(u, UB + 0.03, 0.42));
        const down = ease(span(u, 0.38, GRAB)) * (1 - ease(span(u, PULL[0] + 0.05, PULL[1])));
        const retreat = 0.45 * ease(span(u, PULL[0] + 0.05, PULL[1])) + 0.4 * ease(span(u, PULL[1], GO));
        const z = lerp(zb - D, zb - 0.75, back) - retreat;
        at(K, 0, G.deckY(z) + kneel(K, down), z, Math.PI * (1 - turn));
        K.body.rotation.x = 0.55 * down;
        nod(K, 0.5 * down);
        const pull = span(u, PULL[0], PULL[1]);
        K.r.g.rotation.set(lerp(-0.25, -0.45, down) - 0.9 * pull, 0, -0.05);
        K.l.g.rotation.set(-0.5 * down - 0.3, 0, 0.3);
        K.sword.visible = u < 0.4; // put up to free the hand
      } else co.K.sword.visible = true;
      // the one who falls: through the gap, hanging by the hands from the next plank, legs kicking; pulled up
      if (u >= UB && u < PULL[1]) {
        const P = faller;
        const drop = ease(span(u, UB, UB + 0.04));
        const up = ease(span(u, PULL[0], PULL[1]));
        const hang = -2.05 - 0.25 * pulse(u, UB + 0.045, 0.012);
        at(P, 0, G.deckY(zb) + lerp(0, hang, drop) * (1 - up), lerp(zb, zb - 0.35, up), Math.PI);
        P.r.g.rotation.set(-3.0 + 0.4 * up, 0, -0.1);
        P.l.g.rotation.set(-3.0 + 0.2 * up, 0, 0.1);
        nod(P, -0.45 * (1 - up)); // looking up at the Knight
        const kick = u < PULL[0] ? Math.sin(t * 13) : 0;
        legPose(P, 0, 0.5 * kick, 0.6 + 0.3 * kick);
        legPose(P, 1, -0.5 * kick, 0.6 - 0.3 * kick);
      }
      holdStandard(co);
      placeTags(labels, group);
    },
  };
}

// --- the abandoned mausoleum in the storm: lightning, the crows fly off, the Knight pushes the door open ---
const crowMat = () => new THREE.MeshStandardMaterial({ color: '#111114', roughness: 0.6 });
function crowRig(mat) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6).scale(1, 0.8, 1.6), mat);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 5).rotateX(Math.PI / 2), mat);
  beak.position.set(0, 0.05, 0.25);
  g.add(body, beak);
  const wings = [-1, 1].map((s) => {
    const p = new THREE.Group();
    const m = new THREE.Mesh(boxGeo(0.34, 0.02, 0.18).translate(s * 0.17, 0, 0), mat);
    p.add(m);
    p.position.set(s * 0.08, 0.04, 0);
    g.add(p);
    return { p, s };
  });
  return { g, wings };
}
export function mausoleum(M, seed) {
  const g = new THREE.Group();
  const b = new THREE.Group(); // the building itself (it falls in on day 3); the graves, the tree and the fence stay
  g.add(b);
  const moss = new THREE.MeshStandardMaterial({ color: '#4d5e2e', roughness: 1 });
  const grime = new THREE.MeshStandardMaterial({ color: '#6c665c', roughness: 1 });
  let n = 0; // (no two faces in one plane: kit.js unfight)
  const addTo = (parent) => (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(unfight(geo, n++), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const add = addTo(b), out = addTo(g);
  // the steps and the platform, the walls with the doorway (1.8 wide, 2.8 tall) in the front (+z, at 3)
  out(boxGeo(9, 0.5, 8.5), grime, 0, 0.25, 0.4);
  out(boxGeo(7.4, 0.25, 1.0), grime, 0, 0.12, 5.1);
  add(boxGeo(6, 4.6, 0.5), M.stone, 0, 2.8, -2.75);
  for (const s of [-1, 1]) add(boxGeo(0.5, 4.6, 6), M.stone, s * 2.75, 2.8, 0);
  for (const s of [-1, 1]) add(boxGeo(2.1, 4.6, 0.5), M.stone, s * 1.95, 2.8, 2.75);
  add(boxGeo(1.8, 1.8, 0.5), M.stone, 0, 4.2, 2.75);
  add(boxGeo(1.8, 2.8, 0.1), new THREE.MeshBasicMaterial({ color: '#050505' }), 0, 1.9, 2.3); // the dark inside
  // the roof: a stone gable, one corner fallen in (a gap, the rubble below it)
  add(gableGeo(6.8, 4.4, 2.2), M.stoneDark, 0, 5.1, -0.6);
  add(gableGeo(6.8, 1.8, 0.9), M.stoneDark, 0, 5.1, 2.4);
  add(boxGeo(2.2, 0.3, 1.6), M.stoneDark, 2.0, 5.3, -0.9, 0.5, 0.2, 0.6); // a slab slid off the roof
  for (let i = 0; i < 9; i++) out(new THREE.DodecahedronGeometry(0.2 + rand01(seed, 'rub', i) * 0.25, 0), grime, 3.4 + rand01(seed, 'rub', i, 1) * 1.6, 0.6, -1.5 + rand01(seed, 'rub', i, 2) * 3);
  // the portico: four columns, one broken off, one lying in the grass
  add(cylGeo(0.28, 0.32, 4.6, 12), M.stone, -2.3, 2.8, 4.0);
  add(cylGeo(0.28, 0.32, 4.6, 12), M.stone, -0.9, 2.8, 4.3);
  add(cylGeo(0.28, 0.32, 2.0, 12), M.stone, 0.9, 1.5, 4.3);
  out(cylGeo(0.28, 0.32, 3.4, 12), M.stone, -3.4, 0.55, 6.6, 0, 0.4, Math.PI / 2);
  add(boxGeo(6.0, 0.5, 0.8), M.stoneDark, -0.6, 5.3, 4.2, 0, 0, 0.06);
  // cracks, moss and ivy
  for (const [x, y, z, h, a] of [[-1.6, 2.6, 3.01, 1.6, 0.3], [1.4, 3.6, 3.01, 1.2, -0.4], [2.2, 1.7, 3.01, 1.0, 0.6], [-3.01, 3, 1, 1.8, 0.2]]) add(boxGeo(0.05, h, 0.02), new THREE.MeshBasicMaterial({ color: '#2b2722' }), x, y, z, 0, x < -2.9 ? Math.PI / 2 : 0, a);
  for (let i = 0; i < 14; i++) add(boxGeo(0.5 + rand01(seed, 'moss', i) * 0.8, 0.35 + rand01(seed, 'moss', i, 1) * 0.6, 0.06), moss, -2.6 + rand01(seed, 'moss', i, 2) * 5.2, 0.8 + rand01(seed, 'moss', i, 3) * 3.6, 3.03);
  for (let i = 0; i < 6; i++) add(boxGeo(0.12, 1.4 + rand01(seed, 'ivy', i), 0.06), moss, -2.95 + i * 0.12, 3.2, 3.04, 0, 0, (rand01(seed, 'ivy', i, 1) - 0.5) * 0.4);
  // the doors: two old leaves, one hanging off a hinge
  const leaves = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.9, 0, 3.05);
    const leaf = new THREE.Mesh(boxGeo(0.88, 2.7, 0.1).translate(-s * 0.44, 1.35, 0), M.woodDark);
    leaf.castShadow = true;
    pivot.add(leaf);
    b.add(pivot);
    return { pivot, s };
  });
  leaves[1].pivot.children[0].rotation.z = 0.05;
  // a dead tree, toppled gravestones, a rusted fence
  out(cylGeo(0.18, 0.3, 4.2, 7), M.woodDark, -5.2, 2.1, 3.6, 0, 0, 0.08);
  for (const [len, ry, rz, y] of [[1.8, 0.4, 0.9, 3.4], [1.5, 2.6, -0.8, 3.0], [1.2, 4.2, 1.1, 3.9], [1.0, 1.5, -1.0, 4.0]]) out(cylGeo(0.04, 0.09, len, 5).translate(0, len / 2, 0), M.woodDark, -5.2, y, 3.6, 0, ry, rz);
  for (let i = 0; i < 5; i++) out(boxGeo(0.6, 0.9, 0.15), grime, -4.6 - (i % 2) * 1.3, 0.35, 5.5 + i * 1.3, (rand01(seed, 'grave', i) - 0.5) * 0.7, 0, (rand01(seed, 'grave', i, 1) - 0.5) * 0.6);
  for (let i = 0; i < 7; i++) out(boxGeo(0.05, 1.1, 0.05), M.iron, -6.4 + i * 0.32, 0.7, 3.2, 0, 0, i === 3 ? 0.7 : (rand01(seed, 'fence', i) - 0.5) * 0.3);
  // crows on the roof (they fly off at the thunder)
  const cm = crowMat();
  const crows = [[-1.5, 2.2], [0.6, 3.4], [2.6, 1.6]].map(([x, z], i) => { const c = crowRig(cm); c.home = new THREE.Vector3(x, 6.3, z); c.g.position.copy(c.home); c.g.rotation.y = i * 1.9; g.add(c.g); return c; });
  return { g, b, leaves, crows };
}
/** The mausoleum falling in on itself (k 0..1): the building sinks and slumps, tilting. */
export function fallIn(ma, k) {
  const e = ease(k);
  ma.b.position.y = -3.4 * e * e;
  ma.b.scale.y = 1 - 0.72 * e;
  ma.b.rotation.set(0.07 * e, 0, -0.05 * e);
}
/** Clouds of dust (k 0..1 grows and fades them): soft spheres pushed out from a middle. */
export function puffs(seed, key, n = 14, color = '#a39985') {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0, depthWrite: false });
  const geo = new THREE.SphereGeometry(1, 10, 8);
  const bits = Array.from({ length: n }, (_, i) => {
    const m = new THREE.Mesh(geo, mat);
    g.add(m);
    const a = rand01(seed, key, i) * Math.PI * 2, up = rand01(seed, key, i, 1);
    return { m, d: new THREE.Vector3(Math.cos(a), 0.2 + 0.6 * up, Math.sin(a)), r: 0.6 + rand01(seed, key, i, 2) * 0.8 };
  });
  g.visible = false;
  return {
    g,
    at(k, x, y, z, spread) {
      g.visible = k > 0 && k < 1;
      if (!g.visible) return;
      mat.opacity = 0.75 * Math.min(1, k * 6) * (1 - k);
      for (const b of bits) {
        b.m.position.set(x + b.d.x * spread * (0.3 + k), y + b.d.y * spread * k, z + b.d.z * spread * (0.3 + k));
        b.m.scale.setScalar(b.r * spread * (0.35 + 0.65 * k) * 0.5);
      }
    },
  };
}
function mausoleumShot(args) {
  const { story, w, M, seed } = args;
  const F = country(w, M, seed);
  const { group } = F;
  const ma = mausoleum(M, seed);
  ma.g.position.set(0, F.ground(0, MZ) + 0.05, MZ);
  group.add(ma.g);
  // the storm: low dark clouds, two strokes of lightning behind the mausoleum, the flash over everything
  const cloud = new THREE.MeshLambertMaterial({ color: '#3b3f47' });
  for (let i = 0; i < 16; i++) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(6 + rand01(seed, 'cloud', i) * 6, 12, 8).scale(1.6, 0.45, 1), cloud);
    o.position.set(-40 + rand01(seed, 'cloud', i, 1) * 80, 26 + rand01(seed, 'cloud', i, 2) * 10 + F.ground(0, MZ), MZ - 10 - rand01(seed, 'cloud', i, 3) * 60);
    group.add(o);
  }
  const bolts = FLASHES.map((_, k) => { const b = bolt(seed, k + 7); b.scale.setScalar(0.55); b.position.set(-14 + 26 * k, F.ground(0, MZ), MZ - 45 - 10 * k); group.add(b); return b; });
  const flash = new THREE.HemisphereLight('#dfe8ff', '#404650', 0);
  group.add(flash);
  const co = company(M, story);
  for (const P of co.all) group.add(P.root);
  const labels = tagsOf(co.all);
  const STOP = MZ + 6.2;
  return {
    group, labels, footer: FOOTER, phase: 0.62, fog: 0.016, low: true,
    banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < 0.5 ? 'A storm over the old mausoleum' : 'The door creaks open...'),
    focus: F.toWorld(0, 2.5, MZ + 3),
    cam(u) {
      // low and to the side of the column, the mausoleum looming over them, closing in as the door opens
      const k = ease(u);
      const x = 7.5 - 1.5 * k, z = STOP + 10 - 3 * k;
      return { pos: F.toWorld(x, F.ground(x, z) + 0.75, z), look: F.toWorld(-0.4, F.ground(0, MZ) + 2.8, MZ + 2.5), fov: 58 };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      flash.visible = group.visible;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0);
      let f = 0;
      FLASHES.forEach((at, k) => {
        const dt = (u - at) * (t1 - t0);
        bolts[k].visible = dt >= 0 && dt < 0.12;
        if (dt >= 0 && dt < 0.25) f = Math.max(f, (1 - dt / 0.25) * (dt < 0.05 || dt > 0.08 ? 1 : 0.5));
      });
      flash.intensity = 16 * f;
      // the crows take off at the first thunder, flapping away over the trees
      ma.crows.forEach((c, i) => {
        const fly = Math.max(0, (u - FLASHES[0]) * (t1 - t0) - i * 0.08);
        c.g.position.copy(c.home).add(new THREE.Vector3((i - 1) * 2.2 * fly, 2.6 * fly + 0.5 * fly * fly, -1.5 * fly));
        for (const { p, s } of c.wings) p.rotation.z = fly > 0 ? s * 0.9 * Math.sin(t * 28 + i) : -s * 0.3;
      });
      const h = lerp(STOP + 6, STOP, ease(span(u, 0, 0.45)));
      const open = ease(span(u, 0.58, 0.9));
      for (const { pivot, s } of ma.leaves) pivot.rotation.y = -s * 1.5 * open;
      const startle = pulse(u, FLASHES[0] + 0.05, 0.06);
      co.all.forEach((P, i) => {
        const [dx, dz] = P.rank || [0, 0];
        stand(P);
        put(F, P, dx, h + dz, 0, -1);
        if (u < 0.45) marching(P, (h + dz) * 3.2 + (i % 2) * Math.PI, 0.5);
        else {
          P.r.g.rotation.set(P.standard ? -1.2 : -0.9, 0, -0.1); P.l.g.rotation.set(-0.9 - 0.4 * startle, 0, 0.2);
          nod(P, -0.2); // looking up at it
        }
        P.body.rotation.x = -0.12 * startle; // a start at the thunder
      });
      // the Knight steps up and pushes the doors with both hands
      const K = co.K;
      if (u > 0.48) {
        put(F, K, 0, lerp(STOP, MZ + 3.6, ease(span(u, 0.48, 0.62))), 0, -1);
        K.r.g.rotation.set(-1.5, 0, -0.1); K.l.g.rotation.set(-1.5, 0, 0.1);
        K.body.rotation.x = 0.2 * span(u, 0.55, 0.7);
      }
      holdStandard(co);
      placeTags(labels, group);
    },
  };
}

// --- the crypt: the trap, the fight, the relic, the slab; on day 3 the way out ---
// where the bandits stand round the Crusaders (the chief by the tomb), and where the Crusaders stand back to back
const BAND = [[-2.3, -1.5], [2.3, -1.3], [-2.5, 0.7], [2.5, 0.9], [-2.0, 2.9], [2.1, 3.1], [-1.0, -2.7], [1.2, -2.8]];
export const CHIEF = 6;
const RING = [[0, -0.1], [-0.95, 0.4], [0.95, 0.4], [-0.95, 1.5], [0.95, 1.5], [-0.3, 2.1], [0.4, 2.1]]; // the Knight first
const MID = [0, 0.8];
const TORCHES = [[-4.75, -3.5], [4.75, -3.5], [-4.75, -0.5], [4.75, -0.5], [-4.75, 2.5], [4.75, 2.5]];
export const facing = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
export function crypt(F, M, seed) {
  const g = new THREE.Group();
  g.position.set(0, CRYPT, MZ);
  let n = 0;
  const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(unfight(geo, n++), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  add(boxGeo(10, 0.3, 12.6), M.stoneDark, 0, -0.15, 0);
  add(boxGeo(10, 0.4, 12.6), M.stoneDark, 0, 4.4, 0);
  for (const s of [-1, 1]) add(boxGeo(0.4, 4.6, 12.6), M.stone, s * 5, 2.2, 0);
  add(boxGeo(10, 4.6, 0.4), M.stone, 0, 2.2, -6);
  // the front wall with the doorway (1.8 wide, 2.8 tall) and the steps up to the daylight beyond it
  for (const s of [-1, 1]) add(boxGeo(4.1, 4.6, 0.4), M.stone, s * 2.95, 2.2, 6.2);
  add(boxGeo(1.8, 1.8, 0.4), M.stone, 0, 3.7, 6.2);
  const day = new THREE.MeshBasicMaterial({ color: '#d8dee4' });
  add(boxGeo(1.8, 2.8, 0.05), day, 0, 1.4, 7.4).castShadow = false;
  for (let k = 0; k < 4; k++) add(boxGeo(1.8, 0.3, 0.3), M.stoneDark, 0, 0.15 + k * 0.3, 6.55 + k * 0.28);
  const doorLeaves = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.9, 0, 5.95);
    add(boxGeo(0.88, 2.75, 0.1).translate(-s * 0.44, 1.375, 0), M.woodDark, 0, 0, 0, pivot);
    g.add(pivot);
    return { pivot, s };
  });
  const pillars = [];
  for (const s of [-1, 1]) for (const z of [-3, 1]) pillars.push(add(cylGeo(0.3, 0.36, 4.3, 12), M.stone, s * 3, 2.15, z));
  // cracks down the pillars (seen once the crypt starts to come down)
  const crackMat = new THREE.MeshBasicMaterial({ color: '#1c1916' });
  const cracks = pillars.flatMap((p, i) => [0, 1].map((k) => { const c = add(boxGeo(0.04, 1.6 + k * 0.7, 0.03), crackMat, p.position.x + (i % 2 ? -0.31 : 0.31) * (k ? 0.6 : 1), 2.2 + k * 0.6, p.position.z + 0.2 + k * 0.08); c.rotation.z = (k ? -0.3 : 0.25); c.visible = false; return c; }));
  // the tomb at the back with the relic on its lid, on a red cushion (it slides aside on day 3: the steps under it)
  const tomb = new THREE.Group();
  tomb.position.set(0, 0, -4.4);
  g.add(tomb);
  add(boxGeo(2.4, 1.0, 1.2), M.stone, 0, 0.5, 0, tomb);
  add(boxGeo(2.6, 0.18, 1.4), M.stoneDark, 0, 1.09, 0, tomb);
  add(boxGeo(0.5, 0.12, 0.5), M.clothRed, 0, 1.24, 0.2, tomb);
  const hole = add(new THREE.PlaneGeometry(1.4, 1.0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#030303' }), 0, 0.012, -4.4);
  hole.castShadow = false;
  for (const [w2, d2, x, z] of [[1.6, 0.12, 0, -3.84], [1.6, 0.12, 0, -4.96], [0.12, 1.2, -0.76, -4.4], [0.12, 1.2, 0.76, -4.4]]) add(boxGeo(w2, 0.06, d2), M.stoneDark, x, 0.03, z);
  // the bandits' camp: crates, a sack
  for (const [x, z] of [[-3.6, -1.0], [3.7, -2.0], [-3.7, 3.6]]) add(boxGeo(0.7, 0.6, 0.7), M.wood, x, 0.3, z);
  // the slab that seals the way out: up in its slot over the doorway until it falls
  const slab = add(boxGeo(2.6, 3.1, 0.45), M.stoneDark, 0, 6.5, 5.55);
  // torches on the walls (lit by the shot: the trap lights them one by one)
  const flames = [], lights = [];
  for (const [x, z] of TORCHES) {
    add(cylGeo(0.04, 0.05, 0.5, 6), M.woodDark, x, 2.3, z);
    const f = add(new THREE.ConeGeometry(0.11, 0.32, 8).translate(0, 0.16, 0), flameMaterial('#ffb347'), x, 2.55, z);
    f.castShadow = false;
    flames.push(f);
    const l = new THREE.PointLight('#ffa552', 9, 12, 1.5);
    l.position.set(x * 0.85, 2.8, z);
    g.add(l);
    lights.push(l);
  }
  const daylight = new THREE.PointLight('#cfdcff', 0, 11, 1.2);
  daylight.position.set(0, 2.4, 5.2);
  g.add(daylight);
  const glow = new THREE.PointLight('#ffd060', 0, 6, 1.4);
  glow.position.set(0, 1.9, -4.0);
  g.add(glow);
  // dust falling from the ceiling while it shakes
  const dustMat = new THREE.MeshLambertMaterial({ color: '#7d7466' });
  const dustGeo = new THREE.BoxGeometry(0.025, 0.025, 0.025);
  const dust = Array.from({ length: 90 }, (_, i) => { const m = new THREE.Mesh(dustGeo, dustMat); m.castShadow = false; g.add(m); return { m, x: (rand01(seed, 'dust', i) - 0.5) * 9, z: (rand01(seed, 'dust', i, 1) - 0.5) * 11, ph: rand01(seed, 'dust', i, 2), k: rand01(seed, 'dust', i, 3) }; });
  const cloud = puffs(seed, 'cryptpuff');
  g.add(cloud.g);
  F.group.add(g);
  return {
    g, flames, lights, glow, daylight, doorLeaves, slab, cracks, tomb, hole, cloud,
    at: (x, y, z) => F.toWorld(x, CRYPT + y, MZ + z),
    /** Torch k lit by `lit(k)` (0..1). */
    torches(t, lit) { flames.forEach((f, k) => { const v = lit(k); f.visible = v > 0.02; flicker(f, t, k); f.scale.multiplyScalar(Math.max(0.05, v)); lights[k].intensity = 9 * v; }); },
    dust(t, amount) { for (const d of dust) { d.m.visible = d.k < amount; if (d.m.visible) d.m.position.set(d.x, 4.2 - ((t * 2.6 + d.ph * 4.2) % 4.2), d.z); } },
    /** The slab down over the way out (k 0..1). */
    seal(k) { slab.position.y = lerp(6.5, 1.55, k * k); },
  };
}
export function bandit(M, chief = false) {
  const P = person(M, BANDIT);
  const club = new THREE.Mesh(cylGeo(chief ? 0.06 : 0.04, chief ? 0.11 : 0.075, chief ? 1.0 : 0.8, 6).translate(0, -0.25, 0.08), M.woodDark);
  club.castShadow = true;
  P.r.hand.add(club);
  P.club = club;
  if (chief) P.root.scale.setScalar(1.14);
  return P;
}
/** A bandit knocked down (k 0..1): toppling back, away from the middle, onto the floor, arms out, out cold. */
function down(P, k, i) {
  const [x, z] = BAND[i];
  const h = facing(x, z, MID[0], MID[1]);
  const e = ease(k);
  stand(P);
  P.root.position.set(x - Math.sin(h) * 0.6 * e, 0.05 + 0.12 * e, z - Math.cos(h) * 0.6 * e);
  P.root.rotation.set(-1.45 * e, h + (i % 2 ? 0.3 : -0.3) * e, 0, 'YXZ');
  legPose(P, 0, -0.2 * e, 0.1 * e); legPose(P, 1, -0.2 * e, 0.3 * e);
  P.r.g.rotation.set(-1.6 * e, 0, -1.2 * e); P.l.g.rotation.set(-1.6 * e, 0, 1.2 * e);
}
/** A bandit on his feet at his place, club up (`ready` 0..1), swinging (`swing`), or crouched in the dark (`crouch`). */
function bandUp(P, i, t, { ready = 1, swing = 0, crouch = 0 } = {}) {
  const [x, z] = BAND[i];
  stand(P);
  P.root.rotation.set(0, facing(x, z, MID[0], MID[1]), 0, 'YXZ');
  P.root.position.set(x, kneel(P, crouch), z);
  P.body.rotation.x = 0.35 * crouch;
  const sw = swing ? Math.sin(t * 8 + i * 2) * swing : 0;
  P.r.g.rotation.set(lerp(-0.5, -2.2, ready) + 1.0 * sw, 0, 0.2);
  P.l.g.rotation.set(-0.6 * ready, 0, 0.3);
}
/** A Crusader at their place back to back (facing out from the middle), sword up. */
function ringPose(P, i, guard = 1) {
  const [x, z] = RING[i];
  stand(P);
  P.root.position.set(x, 0, z);
  P.root.rotation.y = i === 0 ? Math.PI : facing(MID[0], MID[1], x, z);
  P.r.g.rotation.set(lerp(-0.4, -1.9, guard), 0, -0.2);
  P.l.g.rotation.set(lerp(-0.3, -1.2, guard), 0, 0.35);
}
/** The crypt shots' cast: the company, the bandits, the apple; tags placed from the crypt's frame. */
export function cryptCast(args) {
  const { story, w, M, seed } = args;
  const F = country(w, M, seed);
  const cr = crypt(F, M, seed);
  const co = company(M, story, { banner: false });
  for (const P of co.all) cr.g.add(P.root);
  const bs = BAND.map((_, i) => { const P = bandit(M, i === CHIEF); cr.g.add(P.root); return P; });
  const apple = goldenApple(M);
  apple.position.set(0, 1.42, -4.2);
  cr.g.add(apple);
  const labels = tagsOf(co.all);
  const tmp = new THREE.Vector3();
  return {
    F, cr, co, bs, apple, labels, tmp,
    show(on) { F.group.visible = on; for (const l of [...cr.lights, cr.daylight, cr.glow]) l.visible = on; },
    tags() { for (const l of labels) { l.pos.copy(cr.g.localToWorld(tmp.copy(l.P.root.position).setY(l.P.root.position.y + 2.45))); l.hidden = !l.P.root.visible; } },
    /** The apple in the Knight's right hand (held up `up` 0..1). */
    held(up = 1) {
      co.K.sword.visible = false;
      co.K.r.g.rotation.set(-1.0 - 1.9 * up, 0, -0.15);
      co.K.r.hand.updateWorldMatrix(true, false);
      co.K.r.hand.getWorldPosition(tmp);
      cr.g.worldToLocal(tmp);
      apple.position.copy(tmp).add(new THREE.Vector3(0, 0.15, 0));
    },
  };
}
const FALL = [0.2, 0.3, 0.38, 0.47, 0.8, 0.87, 0.82, 0.56]; // the share of the fight at which each bandit goes down (the chief: 6)
function trapShot(args) {
  const X = cryptCast(args);
  const { cr, co, bs } = X;
  const SLAM = 0.33, LIGHT = [0.48, 0.55, 0.62, 0.69, 0.76, 0.83];
  return {
    group: X.F.group, labels: X.labels, interior: true, phase: 0.6, footer: FOOTER, low: true,
    banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < 0.5 ? 'Too quiet...' : "It's a trap!"),
    focus: cr.at(0, 1.2, 1),
    work: hitsAt([[SLAM, 'ram']]),
    cam(u) {
      // from up behind the tomb, the door at the far end: they come in, the door slams, the torches show the bandits
      const k = ease(span(u, 0.45, 1));
      return { pos: cr.at(0.6, 3.7 - 0.3 * k, -5.5), look: cr.at(0, 0.9 - 0.2 * k, 2.6 - 0.8 * k), fov: 78 };
    },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      X.show(on);
      if (!on) return;
      const u = (t - t0) / (t1 - t0);
      // the door: open, then slammed shut by the bandits outside; the daylight goes with it
      const shut = ease(span(u, SLAM - 0.04, SLAM));
      for (const { pivot, s } of cr.doorLeaves) pivot.rotation.y = -s * 1.45 * (1 - shut);
      cr.daylight.intensity = 22 * (1 - shut);
      cr.torches(t, (k) => ease(span(u, LIGHT[k], LIGHT[k] + 0.03)));
      cr.glow.intensity = 1.5;
      cr.seal(0);
      cr.dust(t, 0);
      // the Crusaders: in from the door, they spin round at the slam, then back to back, swords up
      co.all.forEach((P, i) => {
        const [x, z] = RING[i];
        const inn = ease(span(u, 0, 0.3));
        ringPose(P, i, span(u, 0.5, 0.62));
        P.root.position.set(lerp(x * 0.5, x, inn), 0, lerp(6.4 + i * 0.5, z, inn));
        if (u < SLAM) { P.root.rotation.y = Math.PI; stride(P, u * 30 + i, inn < 1 ? 0.5 : 0, { arms: false }); }
        else if (u < 0.48) P.root.rotation.y = lerp(Math.PI, 0, ease(span(u, SLAM, SLAM + 0.06))) + (i % 2 ? 0.3 : -0.3) * Math.sin(t * 4); // round to the door, looking about
      });
      // the bandits: crouched in the dark, up with their clubs as their torch flares
      bs.forEach((P, i) => {
        const rise = ease(span(u, LIGHT[i % 6], LIGHT[i % 6] + 0.06));
        bandUp(P, i, t, { ready: rise, crouch: 1 - rise });
      });
      X.apple.rotation.y = t * 1.2;
      X.tags();
    },
  };
}
function fightShot(args) {
  const X = cryptCast(args);
  const { cr, co, bs } = X;
  const K = co.K;
  // the chief's moment: the Knight's sword knocked away (HIT), the Knight down on a knee, the club lifted slowly over him,
  // a Crusader's shield takes it (BLOCK), the Knight up, he shoves the chief down (FALL[CHIEF])
  const HIT = 0.3, BLOCK = 0.6, SHOVE = 0.76;
  const blocker = co.men[2] || co.men[1];
  const flying = K.sword.clone();
  cr.g.add(flying);
  const foe = (j) => (j === 0 ? CHIEF : [0, 1, 2, 3, 4, 5][(j - 1) % 6]); // whom each fights (the Knight: the chief)
  const spot = (i, d = 1.15) => { const [x, z] = BAND[i]; const h = facing(x, z, MID[0], MID[1]); return [x + Math.sin(h) * d, z + Math.cos(h) * d]; };
  return {
    group: X.F.group, labels: X.labels, interior: true, phase: 0.6, footer: FOOTER, low: true,
    banner: null, bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < HIT ? 'Bandits!' : u < BLOCK ? 'The Knight is disarmed!' : u < 0.9 ? 'Shields up!' : 'The bandits give up!'; },
    focus: cr.at(0, 1.2, -1),
    work: hitsAt([...clangs(0.06, 0.28, 0.07), [HIT, 'clang'], [BLOCK, 'clang'], [BLOCK + 0.004, 'ram'], ...clangs(0.66, 0.9, 0.08), [SHOVE + 0.07, 'lance']]),
    cam(u) {
      // over the Crusaders' shoulders at the fight, then in close on the Knight and the chief, then back out
      const k = ease(span(u, 0.24, 0.34)) * (1 - ease(span(u, 0.86, 0.98)));
      return {
        pos: cr.at(lerp(0.9, 1.5, k), lerp(2.6, 1.5, k), lerp(4.6, 0.6, k)),
        look: cr.at(lerp(-0.3, -0.7, k), lerp(1.0, 1.25, k), lerp(-1.4, -2.2, k)), fov: lerp(64, 56, k),
      };
    },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      X.show(on);
      if (!on) return;
      const u = (t - t0) / (t1 - t0);
      for (const { pivot } of cr.doorLeaves) pivot.rotation.y = 0;
      cr.daylight.intensity = 0;
      cr.torches(t, () => 1);
      cr.glow.intensity = 3;
      cr.seal(0);
      cr.dust(t, 0);
      // a slower beat while the club is up over the Knight
      const slow = (x) => x - 0.65 * clamp01(x - 0.44) + 0.65 * clamp01(x - BLOCK);
      const tt = t0 + slow(u) * (t1 - t0);
      // the bandits: swinging until they go down
      bs.forEach((P, i) => {
        const k = ease(span(u, FALL[i], FALL[i] + 0.06));
        if (k > 0) { down(P, k, i); return; }
        bandUp(P, i, tt, { swing: i === CHIEF ? 0 : 1 });
        if (i === CHIEF) {
          // the swing that knocks the sword away, then the club up high, slowly; down on the shield
          const raise = ease(span(u, 0.36, 0.56)), smash = ease(span(u, 0.565, BLOCK));
          P.r.g.rotation.set(u < HIT + 0.02 ? -2.2 + 1.4 * ease(span(u, HIT - 0.05, HIT)) : lerp(-0.8, -3.0, raise) + 1.6 * smash, 0, 0.15);
          P.l.g.rotation.set(-0.6 - 2.0 * raise * (1 - smash), 0, 0.3);
          P.body.rotation.x = -0.15 * raise + 0.25 * smash;
          if (u > BLOCK) { P.r.g.rotation.x = -1.4 + 0.2 * Math.sin(t * 20) * (1 - span(u, BLOCK, BLOCK + 0.05)); }
          const shoved = ease(span(u, SHOVE, SHOVE + 0.05));
          const [x, z] = BAND[i];
          P.root.position.set(x - 0.3 * shoved, 0, z - 0.3 * shoved);
        }
      });
      // the Crusaders: each before their bandit, swinging; once theirs is down, sword up
      co.all.forEach((P, j) => {
        const b = foe(j);
        const [sx, sz] = spot(b, j === 0 ? 1.25 : 1.15);
        const [rx, rz] = RING[j] || RING[1];
        const go = ease(span(u, 0, 0.1));
        stand(P);
        P.root.position.set(lerp(rx, sx, go), 0, lerp(rz, sz, go));
        P.root.rotation.y = facing(sx, sz, BAND[b][0], BAND[b][1]);
        stride(P, u * 40 + j, go < 1 ? 0.5 : 0.1, { arms: false });
        const fighting = u < FALL[b] + 0.02;
        const sw = fighting ? Math.sin(tt * 9 + j * 1.3) : 0;
        P.r.g.rotation.set(fighting ? -2.0 + 1.1 * sw : -2.6, 0, -0.2 - 0.3 * sw);
        P.l.g.rotation.set(-1.2, 0, 0.35);
        P.body.rotation.x = fighting ? 0.1 * sw : 0;
      });
      // the Knight: the sword knocked out of his hand, back onto a knee, up again, the shove
      {
        const [sx, sz] = spot(CHIEF, 1.25);
        const h = facing(sx, sz, BAND[CHIEF][0], BAND[CHIEF][1]);
        const fall = ease(span(u, HIT, HIT + 0.08)) * (1 - ease(span(u, BLOCK + 0.04, BLOCK + 0.12)));
        if (u >= HIT) {
          stand(K);
          K.root.rotation.y = h;
          const back = 0.6 * ease(span(u, HIT, HIT + 0.08)) * (1 - ease(span(u, SHOVE - 0.06, SHOVE)));
          K.root.position.set(sx + Math.sin(h) * -back, kneel(K, fall), sz + Math.cos(h) * -back);
          K.body.rotation.x = -0.25 * fall + 0.35 * pulse(u, SHOVE + 0.02, 0.03);
          nod(K, -0.35 * fall); // looking up at the club
          K.r.g.rotation.set(u < SHOVE - 0.05 ? -0.6 - 0.4 * fall : -1.5, 0, -0.2);
          K.l.g.rotation.set(u < SHOVE - 0.05 ? -1.6 * fall - 0.4 : -1.5, 0, 0.3); // the shield arm up over his head, then both hands out
        }
        K.sword.visible = u < HIT;
        // the sword spinning away and clattering down by the wall
        flying.visible = u >= HIT;
        if (flying.visible) {
          const f = span(u, HIT, HIT + 0.12);
          flying.position.set(lerp(sx, 2.2, f), 1.3 + 1.2 * Math.sin(Math.PI * f) - 1.25 * f, lerp(sz, -3.6, f));
          flying.rotation.set(Math.PI / 2 * Math.min(1, f * 2), 0, f < 1 ? f * 14 : 0.4);
        }
        // the Crusader who throws his shield over the Knight
        if (blocker && u > 0.5) {
          const step = ease(span(u, 0.5, 0.58));
          const bx = lerp(blocker.root.position.x, sx + Math.sin(h) * 0.45 + 0.35, step), bz = lerp(blocker.root.position.z, sz + Math.cos(h) * 0.45, step);
          stand(blocker);
          blocker.root.position.set(bx, 0, bz);
          blocker.root.rotation.y = h;
          blocker.l.g.rotation.set(lerp(-1.2, -2.7, step), 0, lerp(0.35, -0.2, step) - 0.08 * pulse(u, BLOCK + 0.01, 0.015));
          // the sword hand out to the side (owner 2026-12-14: held down, the blade went through his own tabard)
          blocker.r.g.rotation.set(-1.45, 0, -0.55);
          blocker.body.rotation.x = -0.1 * pulse(u, BLOCK + 0.01, 0.02);
          if (u > 0.92) blocker.r.g.rotation.set(-2.6, 0, -0.2);
        }
      }
      X.apple.rotation.y = t * 1.2;
      X.tags();
    },
  };
}
function relicShot(args) {
  const X = cryptCast(args);
  const { cr, co, bs } = X;
  const RUMBLE = 0.6;
  const shot = {
    group: X.F.group, labels: X.labels, interior: true, phase: 0.6, footer: FOOTER, low: true,
    banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < RUMBLE ? 'The Golden Apple!' : 'The ground is shaking...'),
    focus: cr.at(0, 1.4, -2),
    cam(u) {
      // from behind the tomb, the Knight facing the camera as he lifts the apple; it shakes
      return shaken({ pos: cr.at(2.6 - 0.4 * u, 1.55, -5.5), look: cr.at(-0.2, 2.0, -2.6), fov: 60 }, shot.t ?? 0, 0.05 * span(u, RUMBLE, RUMBLE + 0.1));
    },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      X.show(on);
      if (!on) return;
      const u = (t - t0) / (t1 - t0);
      shot.t = t;
      cr.torches(t, () => 1);
      cr.daylight.intensity = 0;
      cr.seal(0);
      cr.dust(t, 0.9 * span(u, RUMBLE, RUMBLE + 0.15));
      const quake = span(u, RUMBLE, RUMBLE + 0.1);
      bs.forEach((P, i) => down(P, 1, i));
      co.all.forEach((P, i) => {
        stand(P);
        P.root.rotation.y = Math.PI;
        if (i === 0) {
          // the Knight at the tomb, the apple raised
          const walk = ease(span(u, 0, 0.3)), lift = ease(span(u, 0.35, 0.6));
          P.root.position.set(0, 0, lerp(-1.6, -3.4, walk));
          stride(P, u * 30, walk < 1 ? 0.45 : 0, { arms: false });
          P.l.g.rotation.set(-0.3, 0, 0.1);
          if (lift > 0) X.held(lift); else { P.sword.visible = true; P.r.g.rotation.set(-1.0, 0, -0.15); }
          nod(P, -0.4 * quake);
        } else {
          P.root.position.set(1.0 + (i % 2) * 1.2 - 0.6, 0, -1.6 + i * 0.7);
          const cheer = span(u, 0.5, 0.58) * (1 - quake);
          P.r.g.rotation.set(-0.8 - 2.0 * cheer + 0.15 * cheer * Math.sin(t * 8 + i), 0, -0.2);
          P.l.g.rotation.set(-0.7, 0, 0.2);
          nod(P, -0.5 * quake); // looking up at the ceiling
          P.root.rotation.y = Math.PI + (i % 2 ? 0.5 : -0.5) * quake;
        }
      });
      if (u <= 0.35) { X.apple.position.set(0, 1.42, -4.2); X.apple.rotation.y = t * 1.2; }
      cr.glow.intensity = 3 + 12 * ease(span(u, 0.45, 0.7)) * (1 + 0.1 * Math.sin(t * 6));
      cr.glow.position.copy(X.apple.position).add(new THREE.Vector3(0, 0.4, 0.4));
      X.tags();
    },
  };
  return shot;
}
function trappedShot(args) {
  const X = cryptCast(args);
  const { cr, co, bs } = X;
  const SLAM = 0.14;
  const shot = {
    group: X.F.group, labels: X.labels, interior: true, phase: 0.6, low: true, footer: 'Subscribe to see what happens tomorrow',
    banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < 0.58 ? 'The way out is sealed!' : 'To be continued...'),
    focus: cr.at(0, 1.2, 2),
    work: hitsAt([[SLAM, 'crash'], [SLAM + 0.01, 'ram'], [0.42, 'ram']]),
    cam(u) {
      // from the back of the crypt toward the door as the slab comes down; then up and away over them
      const k = ease(span(u, 0.3, 1));
      const c = { pos: cr.at(lerp(-0.8, -0.3, k), lerp(2.2, 3.9, k), lerp(-2.6, -5.4, k)), look: cr.at(0, lerp(1.5, 0.7, k), lerp(4.6, 1.2, k)), fov: lerp(62, 70, k) };
      return shaken(c, shot.t ?? 0, 0.06 * (1 - span(u, 0.2, 0.55)) + 0.025);
    },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      X.show(on);
      if (!on) return;
      shot.t = t;
      const u = (t - t0) / (t1 - t0);
      cr.torches(t, (k) => (k === 4 && u > 0.42 ? 0.15 : 1)); // a torch knocked out by a falling stone
      cr.daylight.intensity = 0;
      cr.seal(ease(span(u, SLAM - 0.05, SLAM)));
      cr.cloud.at(span(u, SLAM, SLAM + 0.4), 0, 1.0, 4.8, 3.2);
      cr.dust(t, 1);
      cr.cracks.forEach((c, k) => { c.visible = u > 0.25 + k * 0.04; });
      bs.forEach((P, i) => down(P, 1, i));
      co.all.forEach((P, i) => {
        ringPose(P, i, 1);
        if (i === 0) { P.root.rotation.y = 0; X.held(1); } // the Knight facing the sealed door, the apple up
        nod(P, -0.45 + 0.15 * Math.sin(t * 2 + i)); // looking up at the cracking ceiling
      });
      X.apple.rotation.y = t * 1.2;
      cr.glow.intensity = 5 * (1 + 0.1 * Math.sin(t * 6));
      cr.glow.position.copy(X.apple.position).add(new THREE.Vector3(0, 0.4, 0.4));
      X.tags();
    },
  };
  return shot;
}

// --- day 3: the way out ---
function shakingShot(args) {
  const X = cryptCast(args);
  const { cr, co, bs } = X;
  const shot = {
    group: X.F.group, labels: X.labels, interior: true, phase: 0.6, low: true, footer: FOOTER,
    banner: 'Trapped under the mausoleum',
    focus: cr.at(0, 1.4, 4.5),
    work: hitsAt([[0.35, 'ram'], [0.7, 'ram']]),
    cam(u) { return shaken({ pos: cr.at(2.9 - 0.5 * u, 2.5, 0.2 + 0.4 * u), look: cr.at(-0.2, 1.5, 5.3), fov: 58 }, shot.t ?? 0, 0.035); },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      X.show(on);
      if (!on) return;
      shot.t = t;
      const u = (t - t0) / (t1 - t0);
      cr.torches(t, (k) => (k === 4 ? 0.15 : 1));
      cr.daylight.intensity = 0;
      cr.seal(1);
      cr.dust(t, 0.8);
      cr.cracks.forEach((c) => { c.visible = true; });
      bs.forEach((P, i) => down(P, 1, i));
      // all together against the slab: leaning in, arms out, heaving in time; it does not move
      co.all.forEach((P, i) => {
        stand(P);
        const x = (i - (co.all.length - 1) / 2) * 0.5, z = 4.75 - Math.abs(x) * 0.15 - (i % 2) * 0.35;
        const heave = 0.5 + 0.5 * Math.sin(t * 5.5);
        P.root.position.set(x, 0, z - 0.08 * heave);
        P.root.rotation.y = 0;
        P.body.rotation.x = 0.4 + 0.12 * heave;
        legPose(P, 0, -0.5, 0.4); legPose(P, 1, 0.45, 0.2); // braced
        P.r.g.rotation.set(-1.55, 0, -0.15); P.l.g.rotation.set(-1.55, 0, 0.15);
        P.sword.visible = false;
        if (P.shield) P.shield.visible = false; // (owner 2026-12-14: the shields on their arms went through the next man's)
        if (i === 0) X.held(0.15);
      });
      X.tags();
    },
  };
  return shot;
}
function draughtShot(args) {
  const X = cryptCast(args);
  const { cr, co, bs } = X;
  const K = co.K;
  // the torch: a stick and a flame kept upright at the Knight's right hand (the flame leans with the draught)
  const torchG = new THREE.Group();
  const stick = new THREE.Mesh(cylGeo(0.03, 0.035, 0.6, 6).translate(0, 0.2, 0), args.M.woodDark);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 8).translate(0, 0.19, 0), flameMaterial('#ffb347'));
  flame.position.y = 0.5;
  torchG.add(stick, flame);
  cr.g.add(torchG);
  const torchLight = new THREE.PointLight('#ffa552', 3, 6, 1.5);
  torchG.add(torchLight);
  torchLight.position.y = 0.7;
  const hand = new THREE.Vector3();
  const PUSH = [0.5, 0.82];
  const shot = {
    group: X.F.group, labels: X.labels, interior: true, phase: 0.6, low: true, footer: FOOTER,
    banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < PUSH[1] ? 'A draught...' : 'A way out!'),
    focus: cr.at(0, 1.2, -3.6),
    work: hitsAt([[PUSH[0] + 0.02, 'ram']]),
    cam(u) {
      // close on the torch, the flame leaning toward the tomb; then wider as they push it aside
      const k = ease(span(u, 0.35, 0.55));
      // (from up over the tomb's front: the Knight's torch beside it, then the tomb pushed off the steps below)
      return shaken({ pos: cr.at(lerp(-0.2, 0.6, k), lerp(3.2, 3.7, k), lerp(-0.6, -0.8, k)), look: cr.at(lerp(0.9, 0.0, k), lerp(1.3, 0.2, k), lerp(-3.4, -4.3, k)), fov: lerp(56, 64, k) }, shot.t ?? 0, 0.012);
    },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      X.show(on);
      if (!on) return;
      shot.t = t;
      const u = (t - t0) / (t1 - t0);
      cr.torches(t, (k) => (k === 4 ? 0.15 : 1));
      cr.daylight.intensity = 0;
      cr.seal(1);
      cr.dust(t, 0.25);
      cr.cracks.forEach((c) => { c.visible = true; });
      bs.forEach((P, i) => down(P, 1, i));
      // the tomb slides aside (-x) on the floor: the steps under it
      const push = ease(span(u, PUSH[0], PUSH[1]));
      cr.tomb.position.x = -2.0 * push;
      X.apple.visible = false;
      // the Knight with the torch held out, the flame leaning toward the tomb; the others come to push
      stand(K);
      K.sword.visible = false;
      K.root.position.set(1.4, 0, -2.6);
      K.root.rotation.y = facing(1.4, -2.6, 0, -4.4) + 0.4 * span(u, 0.25, 0.4);
      K.r.g.rotation.set(-1.1, 0, -0.25); // the torch held out before him
      K.l.g.rotation.set(-0.3, 0, 0.1);
      nod(K, 0.25);
      K.r.hand.updateWorldMatrix(true, false);
      K.r.hand.getWorldPosition(hand);
      torchG.position.copy(cr.g.worldToLocal(hand));
      flicker(flame, t, 1);
      // the flame leans toward the tomb (-z), flickering in the draught
      flame.rotation.set(-0.9 * span(u, 0.08, 0.25) * (1 + 0.2 * Math.sin(t * 11)), 0, 0.15 * Math.sin(t * 7));
      torchG.visible = true;
      co.men.forEach((P, j) => {
        stand(P);
        P.sword.visible = false;
        const row = j % 3, deep = Math.floor(j / 3);
        // (owner 2026-12-14: the six were packed into one another; a little more room, the shields put away)
        const tx = 1.55 + deep * 0.65 - 2.0 * push, tz = -3.85 - row * 0.55;
        if (P.shield) P.shield.visible = false;
        const go = ease(span(u, 0.2, PUSH[0]));
        P.root.position.set(lerp(0.4 + (j % 2) * 0.8, tx, go), 0, lerp(-0.6 + j * 0.4, tz, go));
        P.root.rotation.y = go < 1 ? facing(P.root.position.x, P.root.position.z, tx, tz) : -Math.PI / 2;
        stride(P, u * 30 + j, go > 0 && go < 1 ? 0.5 : 0, { arms: false });
        if (go >= 1) {
          P.body.rotation.x = 0.45;
          legPose(P, 0, -0.5, 0.4); legPose(P, 1, 0.45, 0.2);
          P.r.g.rotation.set(-1.55, 0, -0.15); P.l.g.rotation.set(-1.55, 0, 0.15);
        }
      });
      X.tags();
    },
  };
  return shot;
}
function wakeShot(args) {
  const X = cryptCast(args);
  const { cr, co, bs } = X;
  const shot = {
    group: X.F.group, labels: X.labels, interior: true, phase: 0.6, low: true, footer: FOOTER,
    banner: 'Nobody stays behind',
    focus: cr.at(0, 1, -1),
    // (from over the steps behind the tomb: they come toward the camera and down)
    cam(u) { return shaken({ pos: cr.at(0.9 - 0.3 * u, 3.4, -5.4), look: cr.at(0, 0.5, 1.4 - 0.8 * u), fov: 72 }, shot.t ?? 0, 0.012); },
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      X.show(on);
      if (!on) return;
      shot.t = t;
      const u = (t - t0) / (t1 - t0);
      cr.torches(t, (k) => (k === 4 ? 0.15 : 1));
      cr.daylight.intensity = 0;
      cr.seal(1);
      cr.dust(t, 0.3);
      cr.cracks.forEach((c) => { c.visible = true; });
      cr.tomb.position.x = -2.0;
      X.apple.visible = false;
      // the bandits: shaken awake, sitting up dazed, on their feet, then off to the steps and down into the tunnel
      bs.forEach((P, i) => {
        const up = ease(span(u, 0.22 + 0.03 * (i % 4), 0.45 + 0.03 * (i % 4)));
        const go = span(u, 0.55 + 0.04 * (i % 5), 1);
        if (go <= 0) {
          down(P, 1 - up, i);
          nod(P, 0.35 * Math.sin(t * 5 + i) * up); // heads wobbling
          if (up > 0.9) { P.r.g.rotation.set(-2.6, 0, -0.3); } // a hand to the head
          return;
        }
        const [x, z] = BAND[i];
        const px = lerp(x, 0, go), pz = lerp(z, -4.4, go);
        stand(P);
        P.root.position.set(px, -1.6 * span(go, 0.8, 1), pz);
        P.root.rotation.y = facing(x, z, 0, -4.4);
        stride(P, t * 7 + i, 0.4, { arms: false });
        nod(P, 0.25 * Math.sin(t * 5 + i));
        P.root.visible = go < 1;
      });
      // the Crusaders: knelt by a bandit each, shaking a shoulder; then waving them on to the steps
      co.all.forEach((P, j) => {
        const b = j % BAND.length;
        const [x, z] = BAND[b];
        const h = facing(x, z, MID[0], MID[1]);
        stand(P);
        P.sword.visible = false;
        const k = 1 - ease(span(u, 0.45, 0.55));
        P.root.position.set(x + Math.sin(h) * 0.95, kneel(P, k), z + Math.cos(h) * 0.95);
        P.root.rotation.y = h + Math.PI;
        P.body.rotation.x = 0.35 * k;
        P.r.g.rotation.set(k > 0.5 ? -1.0 + 0.2 * Math.sin(t * 16 + j) : -1.8 + 0.6 * Math.sin(t * 6 + j), 0, -0.3);
        P.l.g.rotation.set(-0.4, 0, 0.2);
        if (j === 0) { X.held(0.2); }
      });
      X.tags();
    },
  };
  return shot;
}

// --- outside again: out of the tunnel, the mausoleum falls in; the bandits bow and run ---
const MOUND = [7, MZ + 3]; // the hillock the tunnel comes out of, beside the mausoleum; its mouth toward +z
export function mound(F, M, seed) {
  const g = new THREE.Group();
  const y = F.ground(MOUND[0], MOUND[1]);
  g.position.set(MOUND[0], y - 0.2, MOUND[1]);
  const grass = new THREE.MeshLambertMaterial({ color: '#56722f' });
  const m = new THREE.Mesh(new THREE.SphereGeometry(3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.62, 1), grass);
  m.castShadow = true; m.receiveShadow = true;
  g.add(m);
  const add = (geo, mat, x, yy, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, yy, z); o.castShadow = true; g.add(o); return o; };
  add(boxGeo(1.3, 1.4, 0.1), new THREE.MeshBasicMaterial({ color: '#040404' }), 0, 0.85, 2.72);
  for (const s of [-1, 1]) add(boxGeo(0.3, 1.6, 0.4), M.stoneDark, s * 0.8, 0.9, 2.75);
  add(boxGeo(1.9, 0.3, 0.45), M.stoneDark, 0, 1.8, 2.75);
  for (let i = 0; i < 6; i++) add(new THREE.DodecahedronGeometry(0.25 + rand01(seed, 'mound', i) * 0.25, 0), M.stoneDark, -1.6 + i * 0.65, 0.2, 2.9 + rand01(seed, 'mound', i, 1) * 0.4);
  F.group.add(g);
  return { g, mouth: [MOUND[0], MOUND[1] + 3.1] };
}
export function outsideCast(args) {
  const { story, w, M, seed } = args;
  const F = country(w, M, seed);
  const ma = mausoleum(M, seed);
  ma.g.position.set(0, F.ground(0, MZ) + 0.05, MZ);
  for (const c of ma.crows) c.g.visible = false; // long gone
  F.group.add(ma.g);
  const mo = mound(F, M, seed);
  const co = company(M, story, { banner: false });
  for (const P of co.all) F.group.add(P.root);
  const bs = BAND.map((_, i) => { const P = bandit(M, i === CHIEF); F.group.add(P.root); return P; });
  const apple = goldenApple(M);
  F.group.add(apple);
  const cloud = puffs(seed, 'fallpuff', 18);
  F.group.add(cloud.g);
  const labels = tagsOf(co.all);
  const tmp = new THREE.Vector3();
  return {
    F, ma, mo, co, bs, apple, cloud, labels,
    held(up = 1) {
      const K = co.K;
      K.sword.visible = false;
      K.r.g.rotation.set(-1.0 - 1.9 * up, 0, -0.15);
      K.r.hand.updateWorldMatrix(true, false);
      K.r.hand.getWorldPosition(tmp);
      F.group.worldToLocal(tmp);
      apple.position.copy(tmp).add(new THREE.Vector3(0, 0.15, 0));
    },
  };
}
/**
 * Run from the tunnel's mouth to (x, z), then duck down on a knee, the arms over the helmet (k 0..1 along the run, dive 0..1).
 * (Owner 2026-12-14, a critic's look at the last 10 videos: the dive flat in the grass looked like Crusaders lying hurt.)
 */
export function runOut(F, P, from, x, z, k, dive, ph) {
  const px = lerp(from[0], x, k), pz = lerp(from[1], z, k);
  stand(P);
  const h = Math.atan2(x - from[0], z - from[1]);
  P.root.rotation.set(0, h, 0, 'YXZ');
  if (dive <= 0) {
    P.root.position.set(px, F.ground(px, pz), pz);
    stride(P, ph, k > 0 && k < 1 ? 0.75 : 0, { arms: true });
  } else {
    const d = ease(dive);
    P.root.position.set(px, F.ground(px, pz) + kneel(P, d), pz);
    P.body.rotation.x = 0.35 * d;
    P.r.g.rotation.set(-2.75 * d, 0, -0.55 * d); P.l.g.rotation.set(-2.75 * d, 0, 0.55 * d);
    nod(P, 0.4 * d);
  }
}
function collapseShot(args) {
  const X = outsideCast(args);
  const { F, ma, mo, co, bs } = X;
  const FALLS = 0.58; // the mausoleum begins to fall in, just as the Knight dives out
  const out = [[-0.2, 10.6], [1.6, 11.6], [3.2, 12.3], [4.4, 11.0], [-1.4, 12.2], [2.4, 13.4]];
  return {
    group: F.group, labels: X.labels, phase: 0.45, fog: 0.008, low: true, footer: FOOTER,
    banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < FALLS ? 'Run!' : 'Just in time!'),
    focus: F.toWorld(3, 2, MZ + 4),
    work: hitsAt([[FALLS + 0.02, 'crash'], [FALLS + 0.05, 'ram'], [FALLS + 0.16, 'ram']]),
    cam(u) {
      return { pos: F.toWorld(3.8 - 0.8 * u, F.ground(3.8, MZ + 19.5) + 1.6, MZ + 19.5 - 1.5 * u), look: F.toWorld(2.0, F.ground(2, MZ + 3) + 2.4, MZ + 3), fov: 62 };
    },
    update(t, t0, t1) {
      F.group.visible = t >= t0 && t < t1;
      if (!F.group.visible) return;
      const u = (t - t0) / (t1 - t0);
      const fall = span(u, FALLS, FALLS + 0.3);
      fallIn(ma, fall);
      X.cloud.at(span(u, FALLS + 0.02, 1), 0, F.ground(0, MZ) + 2.2, MZ + 1, 7.5);
      const mouth = [mo.mouth[0], MOUND[1] + 3.3];
      // the Crusaders first, then the dazed bandits tumbling after, the Knight last with the apple held up
      co.men.forEach((P, j) => {
        const s = 0.02 + j * 0.05;
        const k = span(u, s, s + 0.16), dive = ease(span(u, s + 0.16, s + 0.2));
        const [x, z] = out[j % out.length];
        P.root.visible = u >= s;
        runOut(F, P, mouth, x, MZ + z, k, dive, t * 9 + j);
        P.sword.visible = false;
      });
      bs.forEach((P, i) => {
        const s = 0.3 + i * 0.022;
        const k = span(u, s, s + 0.18);
        P.root.visible = u >= s;
        const x = 6.6 + (i % 4) * 0.9 - 1.4, z = MZ + 9.5 + Math.floor(i / 4) * 1.2;
        runOut(F, P, mouth, x, z, k, k >= 1 ? 0.25 : 0, t * 8 + i);
        if (k >= 1) { P.root.rotation.x = 0; nod(P, 0.3 * Math.sin(t * 5 + i)); legPose(P, 0, -1.4, 1.6); legPose(P, 1, -1.4, 1.6); P.root.position.y -= 0.55; } // sat down, dazed
      });
      {
        const K = co.K, s = FALLS - 0.08;
        const k = span(u, s, s + 0.14), dive = ease(span(u, s + 0.14, s + 0.18)) * (1 - ease(span(u, 0.86, 0.94)));
        K.root.visible = u >= s;
        runOut(F, K, mouth, 1.0, MZ + 9.2, k, dive, t * 9);
        if (u > 0.86) { stand(K); K.root.position.set(1.0, F.ground(1, MZ + 9.2), MZ + 9.2); K.root.rotation.y = Math.PI * 0.85; X.held(ease(span(u, 0.88, 0.96))); }
        else X.held(0.3 + 0.7 * (1 - dive));
      }
      X.apple.visible = co.K.root.visible;
      placeTags(X.labels, F.group);
    },
  };
}
function banditsShot(args) {
  const X = outsideCast(args);
  const { F, ma, co, bs } = X;
  fallIn(ma, 1);
  const RUN = 0.45;
  return {
    group: F.group, labels: X.labels, phase: 0.35, fog: 0.008, low: true, footer: FOOTER,
    banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < RUN ? 'Thank you...?' : 'Off they run!'),
    focus: F.toWorld(0, 1.5, MZ + 11),
    cam(u) { return { pos: F.toWorld(0.6 - 0.4 * u, F.ground(0.6, MZ + 20.5) + 3.4, MZ + 20.5 - u), look: F.toWorld(0, F.ground(0, MZ + 10) + 0.9, MZ + 10), fov: 52 }; },
    update(t, t0, t1) {
      F.group.visible = t >= t0 && t < t1;
      if (!F.group.visible) return;
      const u = (t - t0) / (t1 - t0);
      X.cloud.at(0.75 + 0.25 * u, 0, F.ground(0, MZ) + 2.2, MZ + 1, 7.5); // the dust settling over the ruins
      // the bandits in a row before the ruins: two bows, then off at a run into the trees, both ways
      bs.forEach((P, i) => {
        const x = -2.6 + i * 0.75, z = MZ + 10.8 - (i % 2) * 0.5;
        const run = span(u, RUN + (i % 3) * 0.03, 1);
        stand(P);
        const side = i < 4 ? -1 : 1;
        if (run <= 0) {
          P.root.position.set(x, F.ground(x, z), z);
          P.root.rotation.y = 0;
          P.body.rotation.x = 0.75 * Math.max(0, Math.sin(Math.PI * span(u, 0.06, 0.4) * 2));
          P.r.g.rotation.set(-0.2, 0, -0.1); P.l.g.rotation.set(-0.2, 0, 0.1);
        } else {
          const px = x + side * 16 * run * run + side * 3 * run, pz = z - 3 * run;
          P.root.position.set(px, F.ground(px, pz), pz);
          P.root.rotation.y = side * Math.PI / 2;
          stride(P, t * 11 + i, 0.8);
          P.root.visible = Math.abs(px) < 22;
        }
      });
      // the Crusaders in front, their backs to the camera, laughing; swords up as the bandits run, the apple held high
      co.all.forEach((P, j) => {
        // (two groups, left and right, the bandits seen between them)
        const side = j % 2 ? 1 : -1, x = side * (1.6 + Math.floor(j / 2) * 0.8), z = MZ + 14.4 + Math.floor(j / 2) * 0.4;
        stand(P);
        P.root.position.set(x, F.ground(x, z), z);
        P.root.rotation.y = Math.PI + (j % 2 ? 0.15 : -0.15);
        const up = ease(span(u, RUN + 0.08, RUN + 0.2));
        P.body.rotation.x = -0.08 * Math.max(0, Math.sin(t * 14 + j)) * (1 - up); // laughing
        P.r.g.rotation.set(lerp(-0.4, -2.7 + 0.15 * Math.sin(t * 8 + j), up), 0, -0.2);
        P.l.g.rotation.set(-0.3, 0, 0.2);
      });
      X.held(1);
      placeTags(X.labels, F.group);
    },
  };
}

// --- home through the gate, the town cheering (as after the raid) ---
export function returnShot(args, { banner = 'Welcome home, Crusaders!', load = null } = {}) {
  const { story, w, M, seed, yFn } = args;
  const F = gateFrame(w, story, yFn);
  const { group } = F;
  const gate = doors(M);
  gate.set(1, 0, 0);
  group.add(gate.group);
  const co = company(M, story);
  for (const P of co.all) group.add(P.root);
  const apple = goldenApple(M);
  apple.position.set(0, -0.78, 0.05);
  if (load) for (const P of co.men) if (!P.standard) load(P, M); // (what they bring along: crusadeDen.js)
  co.K.l.hand.add(apple);
  const crowd = Array.from({ length: Math.max(12, (story.crowd || []).length + 4) }, (_, i) => {
    const c = story.crowd?.[i] || null;
    const P = castPerson(M, c ? JOBS[c.job]?.color || FOLK[i % 6] : FOLK[i % 6], c);
    P.c = c;
    const side = i % 2 ? 1 : -1;
    P.x = side * (4.6 + (Math.floor(i / 2) % 2) * 0.9);
    P.z = 7 + Math.floor(i / 2) * 1.6;
    put(F, P, P.x, P.z, -side, 0);
    P.ph = rand01(seed, 'crusadeclap', i) * 6;
    group.add(P.root);
    return P;
  });
  const labels = [...tagsOf(co.all), ...crowd.filter((P) => P.c).map((P) => ({ P, ...castTag(P.c) }))];
  // (owner 2026-11-07: a tree filled the frame) the first camera place from which the line to the gate is clear
  const obs = obstacles(F, args.state, args.nature, 30, -5).filter(([, oz]) => oz > 7);
  const blocked = ([x, z]) => obs.some(([ox, oz, r]) => {
    const t = Math.max(0, Math.min(1, ((ox - x) * -x + (oz - z) * (6 - z)) / (x * x + (6 - z) ** 2)));
    return Math.hypot(ox - (x - x * t), oz - (z + (6 - z) * t)) < r + 0.8;
  });
  const eye = [[1.2, 27], [1.2, 21], [-3, 24], [4, 24], [1.2, 17], [-5, 19], [5, 19], [1.2, 14]].find((p) => !blocked(p)) || [1.2, 15];
  return {
    group, labels, banner, footer: FOOTER, phase: 0.3,
    focus: F.toWorld(0, 1.6, 6),
    cam(u) { return { pos: F.toWorld(eye[0] - 0.6 * u, 2.9, eye[1] - 2 * u), look: F.toWorld(0, 1.6, 6) }; },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0);
      const head = -10 + 22 * ease(Math.min(1, u / 0.85));
      co.all.forEach((P, i) => {
        const [dx, dz] = P.rank || [0, 0];
        put(F, P, dx, head - dz, 0, 1);
        marching(P, (head - dz) * 3 + i, u < 0.85 ? 0.55 : 0);
      });
      co.K.l.g.rotation.set(-2.9 + 0.1 * Math.sin(t * 5), 0, 0.15); // the apple held high
      crowd.forEach((P) => {
        const c = Math.sin(t * 11 + P.ph);
        P.r.g.rotation.set(-1.3, 0, -0.35 - 0.25 * c);
        P.l.g.rotation.set(-1.3, 0, 0.35 + 0.25 * c);
        if (Math.sin(t * 1.7 + P.ph) > 0.8) P.r.g.rotation.set(-2.9, 0, 0);
      });
      holdStandard(co);
      placeTags(labels, group);
    },
  };
}

const SHOTS = {
  march: marchShot, bridge: bridgeShot, mausoleum: mausoleumShot, trap: trapShot, fight: fightShot, relic: relicShot, trapped: trappedShot,
  shaking: shakingShot, draught: draughtShot, wake: wakeShot, collapse: collapseShot, bandits: banditsShot, return: returnShot,
};

/** The scene of one shot of the Crusade's quest or its way home (args.story.shot). */
export function buildCrusade(args) {
  if (versionOf(args.story)) return denShot(args); // owner 2026-12-21: the second time, the bandits' den
  const f = SHOTS[args.story.shot];
  return f && args.story.gate ? f(args) : null;
}
