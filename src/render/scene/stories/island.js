// The larger map (owner 2026-12-22; docs/superpowers/specs/2026-12-22-island-design.md): once, when the first map is whole. One shot of
// ISLAND_SECONDS told in two parts (split.js). In the throne hall the King bends over his old map on a long table; the Explorers
// come up the carpet, the first one with a roll as long as they are tall, lays it down at the far end and unrolls it over the old map,
// all the way to the King, who has to lift his hands. Then the camera goes over the table and into the sheet, close over our kingdom,
// and draws back until the whole island and the sea fill the frame. The sheet is the map itself (mapArt.js drawIsland), painted once
// at three times the frame's size, so that it is sharp from close by; its south is on the King's side, so he and we read it upright.
import * as THREE from 'three';
import { CASTLE } from '../../../sim/world.js';
import { ZONES } from '../../../sim/explore.js';
import { appleHome } from '../../../sim/stories.js';
import { boxGeo, cylGeo } from '../kit.js';
import { drawMap, drawIsland, CROP, ISLAND_HOME } from '../mapArt.js';
import { king, bannerGuard } from './royal.js';
import { throneHall } from './throne.js';
import { reach } from './masterpiece.js';
import { castOf, TORCHLIT, FULL } from './explore.js';
import { nod } from '../work.js';
import { stride, legPose, castTag, ease, clamp01, flicker } from './common.js';

export const ISLAND_SECONDS = 11;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp;
const span = (u, a, b) => clamp01((u - a) / (b - a)), ramp = (u, a, b) => ease(span(u, a, b));
// the shares of the shot
const WALK = 0.2, LAID = 0.26, UNROLL = [0.28, 0.43], DIVE = [0.465, 0.585], BACK = [0.65, 0.87];
const FOV = 62, TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const TOP = 0.84, MID = -4.2; // the table's height, its middle on the carpet
const SW = 2.0, SH = SW * (16 / 9), TW = 1.84, TL = 3.32; // the sheet, the table a little smaller: its edges hang over
const NORTH = MID + SH / 2, SOUTH = MID - SH / 2; // the sheet's ends: the north toward the door, the south toward the King
const OLD_W = 0.66, KING_Z = -6.42, NEAR = 0.36; // the first map; where the King stands; how much of the sheet's width is in the closest frame
/** A point of the map (its own pixels) on the table. */
const onTable = (x, y) => v3(-(x / 1080 - 0.5) * SW, TOP, SOUTH + (1 - y / 1920) * SH);
const FULL_H = (SH / 2) / TAN / CROP; // the camera's height over the sheet when it is the whole frame
// where the Explorers come from and stand: the first one behind the north end, the others at the corners and behind
const LANES = [[0, 1.35, NORTH + 0.42], [-1.3, 2.0, NORTH + 0.35], [1.3, 2.3, NORTH + 0.3], [-0.62, 3.0, NORTH + 1.25]];

export function buildIsland({ story, w, state, M, seed }) {
  const group = new THREE.Group();
  group.position.set(0, CASTLE.ground - 60, 0); // under the castle, as the throne room
  group.visible = false;
  const toWorld = (v) => v.clone().add(group.position);
  const { flames, lights, fill } = throneHall(M, group, { apple: appleHome(state) });
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  add(boxGeo(TW, 0.09, TL), M.wood, 0, TOP - 0.05, MID);
  for (const x of [-1, 1]) for (const z of [-1, 1]) add(boxGeo(0.13, TOP - 0.09, 0.13), M.woodDark, x * (TW / 2 - 0.12), (TOP - 0.09) / 2, MID + z * (TL / 2 - 0.14));
  for (const x of [-1, 1]) add(boxGeo(0.07, 0.12, TL - 0.3), M.woodDark, x * (TW / 2 - 0.12), TOP - 0.16, MID);

  // ------------------------------------------------------------------ the people
  const K = king(M, { seated: false });
  group.add(K.root);
  const guards = [-1, 1].map((s) => { const { P } = bannerGuard(M); P.root.position.set(s * 2.8, 0.3, -9.1); group.add(P.root); return P; });
  const labels = [{ pos: new THREE.Vector3(), title: 'The King', sub: '', P: K, up: 2.3 }];
  const cast = castOf(story, M, LANES.length).map(({ c, P }, i) => {
    P.root.rotation.y = Math.PI;
    group.add(P.root);
    if (c) labels.push({ ...castTag(c), P, up: [2.0, 2.3, 2.3, 2.62][i] });
    return P;
  });

  // ------------------------------------------------------------------ the two sheets
  const paper = (k, paint) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080 * k; canvas.height = 1920 * k;
    paint(canvas.getContext('2d'), canvas.width, canvas.height);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    return new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, fog: false, side: THREE.DoubleSide });
  };
  const wall = state.wall2?.pts, river = w.riverPts;
  const oldMat = paper(1, (ctx, cw, ch) => drawMap(ctx, { w: cw, h: ch, seed, wall, river, before: ZONES.map((z) => z.id), reveal: 1 }));
  const newMat = paper(3, (ctx, cw, ch) => drawIsland(ctx, { w: cw, h: ch, seed, wall, river, subs: state.subscriberCount }));
  const old = new THREE.Mesh(new THREE.PlaneGeometry(OLD_W, OLD_W * (16 / 9)).rotateX(-Math.PI / 2).rotateY(Math.PI), oldMat);
  old.position.set(0.24, TOP + 0.004, SOUTH + 0.95); old.rotation.y = 0.05;
  old.name = 'old'; group.add(old);
  // the large one: a grid laid out by hand, `k` of its length unrolled from the north end, the rest inside the roll
  const NX = 24, NZ = 64, geo = new THREE.PlaneGeometry(SW, SH, NX, NZ), pos = geo.attributes.position;
  const sheet = new THREE.Mesh(geo, newMat);
  sheet.name = 'map'; sheet.frustumCulled = false; group.add(sheet);
  const hide = new THREE.MeshStandardMaterial({ color: '#d9c79c', roughness: 0.95, side: THREE.DoubleSide });
  const roll = add(cylGeo(1, 1, SW, 20).rotateZ(Math.PI / 2), hide), ribbon = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.09, 6, 24).rotateY(Math.PI / 2), M.clothRed); m.position.x = s * 0.45; group.add(m); return m; });
  let laid = '';
  /** Past the table's edge the skin bends down (`d` 1), or lies flat all the way out (0, once only the camera over it sees it). */
  const hang = (over, d) => (over > 0 ? [over * (1 - 0.62 * d), -over * 0.78 * d] : [over, 0]);
  const spread = (k, d) => {
    if (laid === `${k} ${d}`) return;
    laid = `${k} ${d}`;
    for (let j = 0, i = 0; j <= NZ; j++) for (let q = 0; q <= NX; q++, i++) {
      const x0 = (q / NX - 0.5) * SW, far = Math.min((j / NZ) * SH, k * SH); // from the north end
      const z0 = SH / 2 - far, [ox, dx] = hang(Math.abs(x0) - TW / 2, d), [oz, dz] = hang(Math.abs(z0) - TL / 2, d);
      pos.setXYZ(i, -Math.sign(x0) * (TW / 2 + ox), TOP + 0.012 + dx + dz, MID + Math.sign(z0) * (TL / 2 + oz));
    }
    pos.needsUpdate = true;
  };
  const radius = (k) => 0.035 + 0.085 * Math.sqrt(1 - k);

  const live = { banner: '' };
  const HOME = onTable(...ISLAND_HOME), CENTRE = v3(0, TOP, MID);
  const EYE = [v3(0.72, 3.15, -8.0), v3(1.0, 3.35, -8.5)], LOOK = [v3(0.06, 0.8, -4.7), v3(0, 0.95, -3.6)], OVER = v3(0.7, 4.2, -6.2);
  /** Straight over the sheet, `k` 0 close to our kingdom .. 1 the whole sheet: the kingdom stays where it is while all the rest comes in. */
  const above = (k) => {
    const h = FULL_H * NEAR ** (1 - k), f = (h / FULL_H - NEAR) / (1 - NEAR), at = HOME.clone().lerp(CENTRE, f);
    return { at, eye: at.clone().add(v3(0, h, 0)) };
  };
  return {
    group, labels, people: [K, ...cast], interior: true, liveBanner: true, call: true,
    get banner() { return live.banner; },
    focus: toWorld(v3(0, 1.2, MID)),
    cam(u) {
      const k = ramp(u, 0.1, 0.3), dive = ramp(u, ...DIVE), eye = EYE[0].clone().lerp(EYE[1], k), look = LOOK[0].clone().lerp(LOOK[1], k);
      if (!dive) return { pos: toWorld(eye), look: toWorld(look), up: v3(0, 1, 0), fov: FOV, near: 0.05 };
      const { at, eye: over } = above(ramp(u, ...BACK));
      const pos = eye.multiplyScalar((1 - dive) ** 2).addScaledVector(OVER, 2 * dive * (1 - dive)).addScaledVector(over, dive * dive);
      return { pos: toWorld(pos), look: toWorld(look.lerp(at, ease(clamp01(dive * 1.4)))), up: v3(0, 1 - dive, 0).add(v3(0, 0, dive)).normalize(), fov: FOV, near: 0.05 };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      group.visible = on;
      for (const l of lights) { l.visible = on; l.intensity = on ? (l === fill ? 14 : 10) * (1 + 0.08 * Math.sin(t * 11 + l.position.z)) : 0; }
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0)), s = u * ISLAND_SECONDS;
      const down = ramp(u, WALK, LAID), k = Math.round(400 * ramp(u, ...UNROLL)) / 400, close = ramp(u, ...DIVE);
      // the Explorers up the carpet
      cast.forEach((P, i) => {
        const [x, from, to] = LANES[i], end = WALK + [0, 0.02, 0.03, 0.05][i], q = span(u, 0, end), far = 1 - (1 - q) * (1 - q * q * q * 0.35);
        P.root.position.set(x, 0, lerp(from, to, far));
        P.root.rotation.y = Math.PI + [0, -0.3, 0.3, -0.05][i] * ramp(u, end - 0.03, end + 0.04);
        P.body.rotation.set(0, 0, 0);
        nod(P, 0);
        const gait = 0.42 * Math.min(1, (1 - q) * 6);
        stride(P, s * 6.4 + i * 1.7, gait);
        if (i && u > UNROLL[1]) nod(P, 0.22 * ramp(u, UNROLL[1], UNROLL[1] + 0.04)); // they look down at it
      });
      const [E] = cast, r = radius(k);
      // the roll: across the first one's forearms, laid down at the north end, then pushed toward the King
      const edge = MID + TL / 2 - r - 0.02, carried = v3(0, 1.16 + 0.015 * Math.sin(s * 12.8) * (1 - down), E.root.position.z - 0.43);
      const at = down < 1 ? carried.lerp(v3(0, TOP + r, edge), down) : v3(0, TOP + r + 0.012, lerp(edge, SOUTH + 0.1, k));
      roll.position.copy(at);
      roll.scale.set(1, r, r);
      roll.visible = k < 0.995;
      ribbon.forEach((m, i) => { m.position.set((i ? 1 : -1) * 0.45, at.y, at.z); m.scale.set(1, r, r); m.visible = down < 1; });
      sheet.visible = k > 0.03;
      spread(k, 1 - Math.round(20 * span(u, DIVE[0] + 0.04, DIVE[1])) / 20);
      old.visible = k < 0.98;
      if (u < UNROLL[1] + 0.03) { // both hands under the roll, then on its back, then on the sheet's end
        const push = ramp(u, LAID, UNROLL[0] + 0.02), let_ = ramp(u, UNROLL[0] + 0.02, UNROLL[0] + 0.06);
        E.body.rotation.x = 0.42 * ramp(u, WALK + 0.01, LAID) * (1 - 0.4 * let_);
        for (const [side, x] of [['r', 0.3], ['l', -0.3]]) { // (he faces the King: his right hand is at -x)
          const under = v3(-x, at.y - r - 0.03, at.z + 0.02), hold = v3(-x, TOP + 0.07, MID + TL / 2 - 0.12);
          reach(E, side, E.root.worldToLocal(toWorld(under.lerp(hold, push))));
        }
      }
      // the King: over his old map, both hands beside it; up they go as the roll comes, a step back; then he bends over the new one
      const up = ramp(u, 0.355, 0.395), again = ramp(u, 0.44, 0.5);
      K.root.position.set(0, 0, KING_Z - 0.3 * up + 0.12 * again);
      K.root.rotation.y = 0;
      if (up > 0 && up < 1) stride(K, -up * Math.PI, 0.25, { arms: false }); else for (const i of [0, 1]) legPose(K, i, 0);
      K.body.rotation.set(0.3 * (1 - up) + 0.24 * again, 0, 0);
      const grip = v3(0.42, TOP + 0.05, MID - TL / 2 + 0.1), air = v3(0.52, 1.95, K.root.position.z + 0.3), rest = v3(0.36, 0.95, K.root.position.z + 0.42);
      K.root.updateWorldMatrix(true, false);
      for (const [side, x] of [['r', 1], ['l', -1]]) {
        const h = grip.clone().lerp(air, up).lerp(rest, again);
        reach(K, side, K.root.worldToLocal(toWorld(v3(h.x * x, h.y, h.z))));
      }
      for (const P of guards) P.r.g.rotation.set(-0.35, 0, 0);
      flames.forEach((f, i) => flicker(f, t, i * 2));
      const lit = ramp(u, DIVE[0] + 0.02, DIVE[1]);
      newMat.color.copy(TORCHLIT).lerp(FULL, lit);
      oldMat.color.copy(TORCHLIT);
      live.banner = u > BACK[1] - 0.08 ? 'An island!' : close ? '' : 'A larger map!';
      for (const l of labels) { l.hidden = close > 0; l.pos.copy(toWorld(l.P.root.position)).y += l.up; }
    },
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + LAID * (t1 - t0), 'hoe']] }, // the roll set down on the table
  };
}
