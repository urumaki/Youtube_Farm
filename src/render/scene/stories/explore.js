// The Explorers' discovery (owner 2026-12-19, src/sim/explore.js): the shot at the zone (its set: zones.js): up to four Explorers
// walk in with their names, stop before the landmark, and the first one points at it. Then (step 'map') the throne room: an
// Explorer kneels and holds out a rolled parchment, the King takes it, steps back and opens it, and the camera goes over his
// shoulder into the sheet until it fills the frame. The sheet is the map itself (mapArt.js, one canvas on one plane), so there is
// no cut: its clouds burn away over the zone found today while the camera stands still before it.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { CASTLE } from '../../../sim/world.js';
import { appleHome } from '../../../sim/stories.js';
import { cylGeo } from '../kit.js';
import { drawMap, CROP } from '../mapArt.js';
import { king, bannerGuard } from './royal.js';
import { throneHall } from './throne.js';
import { reach } from './masterpiece.js';
import { ZONE_SETS } from './zones.js';
import { toolGeo, nod } from '../work.js';
import { stride, strideLength, legPose, castTag, castPerson, ease, clamp01, flicker } from './common.js';

const TAKE = 0.2, OPEN = [0.28, 0.38], ZOOM = [0.4, 0.55], BURN = [0.55, 0.8]; // the shares of the shot
const FOV = 62;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const span = (u, [a, b]) => clamp01((u - a) / (b - a));
const lerp = THREE.MathUtils.lerp;
export const TORCHLIT = new THREE.Color().setRGB(0.6, 0.5, 0.36), FULL = new THREE.Color().setRGB(1.04, 0.97, 0.8); // the sheet in the hall's light; filling the frame (warm, as the tone curve greys it, and under the bloom)

// the sheet, 9:16 as the frame; open, it lies before the King, tipped toward his face (NORMAL), the map's north away from him
const SW = 0.36, SH = 0.64, TILT = THREE.MathUtils.degToRad(60);
const NORMAL = v3(0, Math.sin(TILT), -Math.cos(TILT)), NORTH = v3(0, Math.cos(TILT), Math.sin(TILT));
// the King on the dais's lower step as he takes it, then a step back to read; the Explorers on the carpet, the first one kneeling
const KING_AT = [v3(0, 0.3, -7.3), v3(0, 0.3, -7.65)];
const CAST_AT = [v3(0, -0.45, -6.2), v3(-0.95, 0, -5.1), v3(0.95, 0, -4.8), v3(0.1, 0, -4.1)];
const HANDED = v3(0, 1.22, -6.86), READ = KING_AT[1].clone().add(v3(0, 1.1, 0.66)); // the parchment's middle: between the two, then open
// the camera: from the Explorer's side while the parchment changes hands, behind the King's shoulder, then round his head (never through it) and square on the sheet
const CAM = [v3(3.0, 1.9, -5.5), v3(1.05, 2.4, -8.2)], ROUND = v3(0.8, 2.45, -7.35);
const INTO = READ.clone().addScaledVector(NORMAL, ((SH / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / CROP);

export function buildExplore(args) {
  return args.story.step === 'map' ? hallShot(args) : zoneShot(args);
}

/** The cast: the named Explorers first, nameless ones in the empty places. */
export const castOf = (story, M, n = 4) => Array.from({ length: n }, (_, i) => { const c = story.explorers?.[i] ?? null; return { c, P: castPerson(M, JOBS.explorer.color, c) }; });

// ------------------------------------------------------------------ at the zone
// where each stands round the walk: across it and behind its end; when each arrives, as a share of the shot
const PLACES = [[0, 0], [1.65, 0.3], [-1.65, 0.2], [-0.75, 1.25]], ARRIVE = [0.44, 0.47, 0.45, 0.49], POINT = [0.54, 0.62], AMP = 0.42, FACES = [0.5, 0.78];
/** How far along a walk one is at the share `x` of its time: steady, then slowing down over the last quarter. */
const along = (x) => { const c = 0.25, y = Math.max(0, x - (1 - c)); return (Math.min(x, 1 - c) + y - (y * y) / (2 * c)) / (1 - c / 2); };

function zoneShot(args) {
  const { story, M } = args, make = ZONE_SETS[story.zone];
  if (!make) return null;
  const set = make(args), { group, ground, landmark } = set, [from, to] = set.walk;
  group.visible = false;
  const L = Math.hypot(to[0] - from[0], to[1] - from[1]), dir = [(to[0] - from[0]) / L, (to[1] - from[1]) / L], yaw = Math.atan2(dir[0], dir[1]);
  const cast = castOf(story, M), labels = [];
  const UP = set.people ? [2.14 + (set.tagsUp ?? 0), 1.86 + (set.tagsUp ?? 0)] : [2.52, 2.1]; // (where the zone's people wave, the names are at the Explorers' hoods, not over the arms behind them)
  const spots = set.offsets ?? PLACES, row = spots.map((_, i) => i).sort((a, b) => spots[a][0] - spots[b][0]); // from the left
  cast.forEach(({ c, P }, i) => {
    group.add(P.root);
    if (c) labels.push({ ...castTag(c), P, up: UP[row.indexOf(i) % 2] }); // (one name higher than the next: no tag over another)
    if (i === 2) { P.staff = toolGeo('staff', M); P.r.hand.add(P.staff); } // one leans on his staff
  });
  const q = new THREE.Quaternion(), qr = new THREE.Quaternion();
  return {
    group, labels, set, cast: cast.map((k) => k.P), banner: story.name, phase: set.phase, fog: set.fog, low: true,
    focus: set.toWorld(landmark.x, landmark.y, landmark.z),
    faces: FACES, // (the share of the shot that looks back at them)
    cam(u) { // the place; then their faces as they see it, one who points (the critic, 2026-12-24: four backs that stand); then the place again
      if (u < FACES[0] || u >= FACES[1]) return set.cam(u);
      const k = (u - FACES[0]) / (FACES[1] - FACES[0]), at = (a, s, h) => { const x = to[0] + dir[0] * a - dir[1] * s, z = to[1] + dir[1] * a + dir[0] * s; return set.toWorld(x, ground(x, z) + h, z); };
      return { pos: at(4.6 - 0.5 * k, -0.35, 1.8), look: at(-0.7, -0.35, 1.42), fov: 56 };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.05 && t <= t1 + 0.05;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0));
      set.update(t, u);
      cast.forEach(({ P }, i) => {
        const [wide, back] = spots[i], x = clamp01(u / ARRIVE[i]), far = L * along(x), side = wide * lerp(0.8, 1, along(x)); // (they spread out as they come)
        // (the walk's right hand is (-dir z, dir x))
        const px = from[0] + dir[0] * (far - back) - dir[1] * side, pz = from[1] + dir[1] * (far - back) + dir[0] * side;
        P.root.position.set(px, ground(px, pz), pz); P.jump = 0; // (the name does not jump with them)
        const there = ease(clamp01((u - ARRIVE[i]) / 0.1)), face = Math.atan2(landmark.x - px, landmark.z - pz) + [0, -0.35, 0.3, 0.15][i];
        P.root.rotation.y = yaw + Math.atan2(Math.sin(face - yaw), Math.cos(face - yaw)) * there;
        P.body.rotation.set(0, 0, 0);
        nod(P, 0);
        const slow = clamp01((1 - x) / 0.25);
        stride(P, (far / strideLength(AMP)) * Math.PI * 2 + i * 1.9, AMP * Math.sqrt(slow), { ground: set.worldGround });
        if (i === 0 && u > POINT[0]) { // the arm goes up to the landmark
          const k = ease(clamp01((u - POINT[0]) / (POINT[1] - POINT[0])));
          const at = group.localToWorld(landmark.clone());
          P.root.updateWorldMatrix(true, true);
          const sh = P.l.g.getWorldPosition(v3(0, 0, 0)), low = sh.clone().add(v3(0, -0.6, 0)), up = sh.clone().addScaledVector(at.sub(sh).normalize(), 1);
          reach(P, 'l', P.root.worldToLocal(low.lerp(up, k))); // (the rig's l is the hand on our right, seen from behind)
        }
        if (i === 1) { // a hand over the eyes
          const k = ease(clamp01((u - 0.6) / 0.08)); P.body.rotation.z = 0.06 * k * Math.sin(t * 5);
          if (k > 0) { P.l.g.rotation.set(lerp(-0.15, -1.8, k), 0.2 * k, lerp(0.08, 0.4, k)); P.l.elbow.rotation.x = lerp(-0.15, -1.4, k); nod(P, -0.08 * k); }
        }
        if (P.staff) { // upright whatever the arm does, its foot on the ground
          P.r.g.rotation.set(-0.62, 0, 0.14); P.r.elbow.rotation.x = -0.75;
          P.root.updateWorldMatrix(true, true);
          P.r.hand.getWorldQuaternion(q); P.root.getWorldQuaternion(qr);
          P.staff.quaternion.copy(q.invert().multiply(qr));
        }
        if (i === 3) { nod(P, 0.12 * Math.sin(t * 2.2) * there * (u > 0.66 ? 1 : 0)); if (u > 0.52) { const w = 0.12 * Math.sin(t * 13); P.jump = 0.16 * Math.abs(Math.sin(t * 8)); P.root.position.y += P.jump; P.root.updateWorldMatrix(true, true); reach(P, 'r', v3(0.42, 1.95 + w, 0.15)); reach(P, 'l', v3(-0.42, 1.95 - w, 0.15)); } } // jumps for joy
      });
      for (const l of labels) l.pos.copy(l.P.root.position).setY(l.P.root.position.y - (l.P.jump || 0) + l.up).applyMatrix4(group.matrixWorld);
    },
  };
}

// ------------------------------------------------------------------ before the King
function hallShot({ story, w, state, M, seed }) {
  const group = new THREE.Group();
  group.position.set(0, CASTLE.ground - 60, 0); // under the castle, as the throne room
  group.visible = false;
  const toWorld = (v) => v.clone().add(group.position);
  const { flames, lights, fill } = throneHall(M, group, { apple: appleHome(state) });
  const K = king(M, { seated: false });
  group.add(K.root);
  const guards = [-1, 1].map((s) => { const { P } = bannerGuard(M); P.root.position.set(s * 2.8, 0.3, -9.1); group.add(P.root); return P; });
  const labels = [{ pos: new THREE.Vector3(), title: 'The King', sub: '', P: K }];
  // four Explorers: the named ones first, nameless ones in the empty places
  const cast = castOf(story, M, CAST_AT.length).map(({ c, P }, i) => {
    P.root.position.copy(CAST_AT[i]);
    P.root.rotation.y = Math.PI;
    group.add(P.root);
    if (c) labels.push({ ...castTag(c), P });
    return P;
  });
  const [E, ...others] = cast;

  // ------------------------------------------------------------------ the parchment
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = 1920;
  const ctx = canvas.getContext('2d'), tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  let shown = null;
  const paint = (reveal) => { // only when the fog has moved
    if (reveal === shown) return;
    shown = reveal;
    drawMap(ctx, { w: 1080, h: 1920, seed, wall: state.wall2?.pts, river: w.riverPts, before: story.before, zone: story.zone, name: story.name, reveal, left: story.left, happening: story.happening });
    tex.needsUpdate = true;
  };
  const front = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, fog: false });
  const hide = new THREE.MeshStandardMaterial({ color: '#d9c79c', roughness: 0.95, side: THREE.DoubleSide });
  const sheet = new THREE.Group();
  sheet.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(v3(-1, 0, 0), NORTH, NORMAL));
  group.add(sheet);
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; sheet.add(m); return m; };
  const map = add(new THREE.PlaneGeometry(SW, SH), front);
  map.name = 'map';
  const back = add(new THREE.PlaneGeometry(SW * 0.97, SH * 0.98).translate(0, 0, -0.004), hide);
  const rolls = [-1, 1].map((s) => ({ s, m: add(cylGeo(1, 1, SW, 14).rotateZ(Math.PI / 2), hide) }));
  const ribbon = add(new THREE.TorusGeometry(0.052, 0.009, 6, 20).rotateY(Math.PI / 2).scale(1, 1.55, 1), M.clothRed);
  /** `k` 0 rolled up, 1 open flat. */
  const unroll = (k) => {
    map.visible = back.visible = k > 0.02;
    map.scale.y = back.scale.y = Math.max(0.02, k);
    tex.repeat.y = Math.max(0.02, k); tex.offset.y = (1 - tex.repeat.y) / 2;
    const r = 0.005 + 0.031 * Math.sqrt(1 - k);
    for (const { s, m } of rolls) { m.visible = k < 0.999; m.scale.set(1, r, r); m.position.set(0, s * Math.max(r, (k * SH) / 2), -r * k); }
    ribbon.visible = k === 0;
  };
  /** The hand of `side` at a point of the hall. */
  const hold = (P, side, v) => { P.root.updateWorldMatrix(true, false); reach(P, side, P.root.worldToLocal(toWorld(v))); };
  /** A point of the sheet, in the hall. */
  const onSheet = (x, y, z) => v3(x, y, z).applyQuaternion(sheet.quaternion).add(sheet.position);

  const live = { banner: 'The King gets a map!' };
  return {
    group, labels, interior: true, liveBanner: true,
    get banner() { return live.banner; },
    focus: toWorld(v3(0, 1.3, -6.9)),
    cam(u) {
      const near = 0.05, along = ease(span(u, [0.12, ZOOM[0]])), k = ease(span(u, ZOOM));
      const a = CAM[0].clone().lerp(CAM[1], along);
      const pos = a.multiplyScalar((1 - k) ** 2).addScaledVector(ROUND, 2 * k * (1 - k)).addScaledVector(INTO, k * k);
      const look = v3(0, 1.2, -6.75).lerp(v3(0, 1.35, -6.9), along).lerp(READ, ease(clamp01(k * 1.6)));
      return { pos: toWorld(pos), look: toWorld(look), up: v3(0, 1, 0).lerp(NORTH, k).normalize(), fov: FOV, near };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      group.visible = on;
      for (const l of lights) { l.visible = on; l.intensity = on ? (l === fill ? 14 : 10) * (1 + 0.08 * Math.sin(t * 11 + l.position.z)) : 0; }
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      // the parchment: held out, taken, brought before the King's face and opened; in full light once the camera is on it
      const taken = ease(span(u, [TAKE, OPEN[0]])), open = ease(span(u, OPEN));
      sheet.position.copy(HANDED).lerp(READ, taken);
      sheet.position.y += 0.02 * Math.sin(Math.PI * taken) + 0.012 * Math.sin(t * 1.7) * (1 - taken);
      unroll(open);
      front.color.copy(TORCHLIT).lerp(FULL, ease(span(u, ZOOM)));
      paint(Math.round(250 * ease(span(u, BURN))) / 250);
      // the King: bends for it, takes it by its two ends, steps back with it and spreads it out
      const bend = ease(span(u, [0.08, 0.17]));
      K.root.position.copy(KING_AT[0]).lerp(KING_AT[1], taken);
      K.body.rotation.set(lerp(0.02, 0.3, bend) - 0.2 * taken, 0, 0);
      if (taken > 0 && taken < 1) stride(K, -taken * Math.PI, 0.22, { arms: false });
      else for (const i of [0, 1]) legPose(K, i, 0);
      // (by its ends while rolled, by the near corners once open; the sleeves draw clear of the sheet as the camera comes over it)
      const x = lerp(lerp(0.14, SW / 2 + 0.05, open), SW / 2 + 0.09, span(u, ZOOM));
      for (const [side, s] of [['r', -1], ['l', 1]]) { // (the sheet's x runs to the King's right)
        const grip = onSheet(s * x, -0.25 * open, -0.045), rest = K.root.position.clone().add(v3(-s * 0.34, 0.85, 0.12));
        hold(K, side, rest.lerp(grip, bend));
      }
      // the Explorer on one knee, the parchment on the two open hands, then the hands on the knee and the eyes on the King
      const gave = ease(span(u, [TAKE + 0.01, TAKE + 0.07]));
      legPose(E, 0, -1.9, 1.9); legPose(E, 1, 1.05, 0.52);
      E.body.rotation.set(lerp(0.22, 0.02, gave), 0, 0);
      for (const [side, s] of [['r', -1], ['l', 1]]) hold(E, side, HANDED.clone().add(v3(s * 0.08, -0.06, 0.03)).lerp(v3(s * 0.2, 0.62, -6.5), gave));
      for (const P of others) { P.root.position.y = 0; stride(P, 0, 0); }
      for (const P of guards) P.r.g.rotation.set(-0.35, 0, 0);
      flames.forEach((f, k) => flicker(f, t, k * 2));
      // the sheet is the picture now: no names, no title over it
      const still = u < ZOOM[0];
      live.banner = still ? 'The King gets a map!' : '';
      // (the kneeling Explorer's name goes with the parchment: from behind the King's shoulder it would hang between the two)
      for (const l of labels) { l.hidden = !still || (l.P === E && u > TAKE + 0.07); l.pos.copy(toWorld(l.P.root.position)).y += l.P === E ? 1.95 : 2.3; } // (he kneels, bent forward)
    },
  };
}
