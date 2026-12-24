// The windmill runs wild (owner 2026-10-25): a gale spins the sails far too fast. Made again on 2026-12-24 (the critic: one still picture of
// three people by a rope): the miller (a named one when there is one) jumps to catch a sail as it comes by, and is carried off round and
// round, hanging by the hands, while two helpers haul on the brake rope; it stops with him at the bottom, he lets go, reels about dizzy
// and sits down in the flour. Comic, nobody hurt. The sails are life.js's: `extra` turns them as this shot needs.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { cylGeo } from '../kit.js';
import { toolGeo } from '../work.js';
import { stride, legPose, castTag, ease, clamp01, castPerson } from './common.js';
import { reach } from './masterpiece.js';
import { softCloud } from './soft.js';

const CROWD = ['#8a6d4f', '#5f7a8a', '#9b5a3c'];
const SLOW = 0.62, STOP = 0.8, ROUNDS = 2, BEFORE = 4; // the sails at full speed until SLOW, still at STOP; the rounds he is carried, the turn before he jumps (radians)
const RATE = (ROUNDS * 2 * Math.PI + BEFORE) / ((SLOW + STOP) / 2); // radians in the whole shot at full speed
const GRAB = BEFORE / RATE, HUB = 11.5, GRIP = 8.5; // when he catches it; the hub's height, how far out along the sail he hangs
/** The turn of the sails at `u` of the shot; the first sail points down at PI. */
const turnAt = (u) => Math.PI - BEFORE + RATE * (u < SLOW ? u : (SLOW + STOP) / 2 - (Math.max(0, STOP - u) ** 2) / (2 * (STOP - SLOW)));
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a)), TAU = Math.PI * 2;
const hands = (P, r, l) => { P.root.updateWorldMatrix(true, true); if (r) reach(P, 'r', r); if (l) reach(P, 'l', l); };

export function buildWindmill({ story, M, buildings, nature, yFn }) {
  const item = buildings.items.windmill, sail = buildings.sails.find((s) => s.len === 9) || buildings.sails[0];
  if (!item || !sail) return null;
  // all in the lot's frame: the sails turn at z 3.4, the door and the camera at +z
  const group = new THREE.Group();
  group.visible = false; group.matrixAutoUpdate = false;
  const o = item.toWorld([0, 0, 0]);
  group.matrix.makeBasis(item.toWorld([1, 0, 0]).sub(o), item.toWorld([0, 1, 0]).sub(o), item.toWorld([0, 0, 1]).sub(o)).setPosition(o);
  const toWorld = (v) => v.clone().applyMatrix4(group.matrix), gy = (x, z) => { const p = item.toWorld([x, 0, z]); return Math.max(yFn(p.x, p.z) - o.y, Math.max(Math.abs(x), Math.abs(z)) < 7 ? 0.05 : -9); }; // (the mill's paved yard is 7 m to each side)
  // the camera's side: the first angle with no tree in the way
  const hub = item.toWorld([0, HUB, 3.6]), trees = nature?.trees || [], from = (a, d, y) => V(Math.sin(a) * d, y, 3.4 + Math.cos(a) * d);
  const clear = (a) => { const cam = toWorld(from(a, 19, 7)); for (let k = 0; k <= 12; k++) { const q = cam.clone().lerp(hub, k / 12); if (trees.some((t) => Math.hypot(t.x - q.x, t.z - q.z) < 3.2 * t.s + 1 && q.y < t.y + 10 * t.s)) return false; } return true; };
  const A = [0.3, -0.3, 0, 0.55, -0.55, 0.8, -0.8].find(clear) ?? 0, S = A < 0 ? -1 : 1; // (S: the side the camera is on)
  const team = [0, 1, 2].map((i) => { const c = story.cast[i] || null, P = castPerson(M, JOBS[c?.job]?.color || CROWD[i], c); group.add(P.root); return { P, c }; });
  const labels = team.filter((m) => m.c).map((m) => ({ ...castTag(m.c), P: m.P }));
  const rope = new THREE.Mesh(cylGeo(0.035, 0.035, 1, 7), new THREE.MeshStandardMaterial({ color: '#c8b48a', roughness: 0.9 })); rope.frustumCulled = false; group.add(rope);
  const LAND = V(0, 0, 4.75), SEAT = V(-1.35 * S, 0, 5.5), sacks = [[-0.55, -0.35], [0.5, -0.45], [0, -0.75], [-1.0, 0.2]].map(([x, z], i) => { const g = toolGeo('sack', M); g.scale.setScalar(1.25); g.position.set(SEAT.x + x, gy(SEAT.x + x, SEAT.z + z) + 0.32, SEAT.z + z); g.rotation.y = i; group.add(g); return g; });
  const flour = softCloud(group, 34, '#fbf7ec', 0.85), gust = softCloud(group, 46, '#d8c48a', 0.8), v = V(0, 0, 0), q = new THREE.Quaternion(), UP = V(0, 1, 0);
  let T0 = 0, T1 = 1;
  const tip = (u) => { const a = turnAt(u); return V(Math.sin(a) * GRIP, HUB + Math.cos(a) * GRIP, 4.25); };
  const self = {
    group, labels, banner: 'The windmill runs wild!', focus: item.toWorld([0, 6, 4]),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + 0.935 * (t1 - t0), 'thud']] },
    setWindow(t0, t1) {
      T0 = t0; T1 = t1;
      sail.extra = (t) => { const at = self.clock ? self.clock.at(t) : t; return at >= T0 - 0.05 && at <= T1 + 0.05 ? turnAt(clamp01((at - T0) / (T1 - T0))) - t * 0.9 : 0; };
    },
    cam(u) {
      const near = (k) => ({ pos: toWorld(V((4.6 - 0.8 * k) * S, 1.95, 11.2 - 0.6 * k)), look: toWorld(V((-0.35 - 1.6 * Math.max(0, k - 1)) * S, 1.8, 4.4)), fov: 58 });
      if (u < GRAB + 0.015) return near(u / GRAB);
      if (u > STOP + 0.01) return near(1 + 0.4 * ease(span(u, STOP, 1)));
      const k = span(u, GRAB, STOP), p = tip(u - 0.006); // he goes round: the camera out in front, turned after him
      return { pos: toWorld(from(A, 15.5 - 2.5 * k, 8.2)), look: toWorld(V(p.x * 0.62, lerp(HUB - 1.6, p.y - 1.2, 0.66), 3.6)), fov: 56 };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0)), T = t1 - t0, sec = t - t0, blow = 1 - ease(span(u, SLOW, STOP));
      for (const { P } of team) { P.root.rotation.set(0, 0, 0); P.body.rotation.set(0, 0, 0); if (P.hat) { P.hat.userData.y0 ??= P.hat.position.y; P.hat.position.y = P.hat.userData.y0; P.hat.rotation.set(0, 0, 0); } }
      // the miller
      const H = team[0].P, g0 = gy(LAND.x, LAND.z), hang = 2.02;
      if (u < GRAB) { // runs up, crouches, jumps at it
        const k = span(u, 0, GRAB * 0.62), z = lerp(6.7, LAND.z, ease(k)), j = span(u, GRAB * 0.8, GRAB), p = tip(GRAB); H.root.position.set(1.6 * S * (1 - ease(k)), lerp(gy(0, z), p.y - hang, j * (2 - j)), lerp(z, p.z, j)); H.root.rotation.y = Math.PI;
        if (k < 1) stride(H, sec * 13, 0.7, { arms: true }); else { const c = 1 - Math.abs(span(u, GRAB * 0.62, GRAB * 0.8) * 2 - 1); for (const i of [0, 1]) legPose(H, i, -0.7 * c, 1.2 * c); H.body.rotation.x = 0.25 * c; hands(H, V(0.17, lerp(1.2, 2.0, span(u, GRAB * 0.7, GRAB)), 0.3), V(-0.17, lerp(1.2, 2.0, span(u, GRAB * 0.7, GRAB)), 0.3)); }
      } else if (u < STOP + 0.055) { // hangs on, the legs kicking, the body swung out behind
        const a = turnAt(u), p = tip(u), fast = blow, drop = ease(span(u, STOP + 0.03, STOP + 0.055)); H.root.position.set(p.x, lerp(p.y - hang, g0, drop), p.z + 0.25 * drop); H.root.rotation.set(0, 0, 0.55 * fast * Math.cos(a - Math.PI));
        const c = H.root.rotation.z; H.root.position.x += Math.sin(c) * hang; H.root.position.y += (1 - Math.cos(c)) * hang * (1 - drop);
        for (const i of [0, 1]) legPose(H, i, (0.75 * Math.sin(t * 15 + i * Math.PI) - 0.2) * (1 - drop), 0.6 * (1 - drop)); H.body.rotation.x = -0.05; const w = drop * 0.3; hands(H, V(0.12 + w, 1.98 - w, -0.3 + w), V(-0.12 - w, 1.98 - w, -0.3 + w)); if (H.hat) H.hat.rotation.z = 0.2 * Math.sin(t * 21) * fast;
      } else { // dizzy: round in a ring on unsteady legs, then down into the flour
        const k = span(u, STOP + 0.055, 0.925), sit = ease(span(u, 0.92, 0.945)), a = k * 7; H.root.position.set(lerp(LAND.x, SEAT.x, ease(k)) + 0.28 * Math.sin(a) * (1 - k), 0, lerp(LAND.z, SEAT.z, ease(k)) + 0.2 * Math.sin(a * 1.4) * (1 - k)); H.root.position.y = gy(H.root.position.x, H.root.position.z) - 0.42 * sit; H.root.rotation.y = lerp(0, 0.35 * S, k) + 1.1 * Math.sin(a) * (1 - k);
        H.body.rotation.set(0.12 * Math.sin(t * 6), 0, 0.22 * Math.sin(t * 7.3)); if (!sit) stride(H, sec * 8, 0.4, { arms: false }); else for (const i of [0, 1]) legPose(H, i, -1.45 * sit, 0.5 * sit); const w = 0.18 * Math.sin(t * 8); if (sit < 0.5) hands(H, V(0.62, 1.2 + w, 0.25), V(-0.62, 1.2 - w, 0.25)); else hands(H, V(0.14, 1.72, 0.12), V(-0.14, 1.72, 0.12));
      }
      // the two on the brake rope, down from the hub, leaning back and dragged; then their arms up, and they laugh at him
      const pull = 0.35 * Math.sin(t * 8) * blow, done = ease(span(u, STOP, STOP + 0.05));
      team.slice(1).forEach(({ P }, i) => {
        const x = (2.2 + 0.95 * i) * S, z = 5.6 + 0.75 * i - 0.5 * ease(span(u, 0, STOP)) + 0.12 * pull; P.root.position.set(x, gy(x, z), z); const yaw = Math.atan2(-x, 3.4 - z); P.root.rotation.y = lerp(yaw, Math.atan2(H.root.position.x - x, H.root.position.z - z) + (S > 0 ? 0 : 0), done);
        if (done < 0.5) { P.body.rotation.x = -0.42 + 0.12 * pull; for (const j of [0, 1]) legPose(P, j, j ? -0.75 : -0.15, 0.25); hands(P, V(0.12, 1.28, 0.6), V(-0.06, 1.2, 0.5)); } else { for (const j of [0, 1]) legPose(P, j, 0, 0); const h = Math.abs(Math.sin(t * 9 + i)); P.body.rotation.x = 0.2 * h; if (i) hands(P, V(0.12, 0.98, 0.34), V(-0.12, 0.98, 0.34)); else hands(P, V(0.16, 1.3, 0.72), V(-0.14, 1.0, 0.34)); P.root.position.y += 0.05 * h; }
      });
      const G = team[1].P; G.root.updateWorldMatrix(true, true); const a = V(0, HUB - 0.2, 3.9), b = done < 0.5 ? group.worldToLocal(G.body.localToWorld(V(0, 0.6, 0.55))) : V(2.4 * S, gy(2.4 * S, 6) + 0.1, 5.4); v.subVectors(a, b); rope.scale.y = v.length(); rope.position.lerpVectors(a, b, 0.5); rope.quaternion.copy(q.setFromUnitVectors(UP, v.normalize()));
      // the gale: straw across the picture; the flour he sits down in
      for (let i = 0; i < 46; i++) { const r = Math.abs(Math.sin(i * 12.99) * 43758.5) % 1, r2 = Math.abs(Math.sin(i * 78.2) * 9631.7) % 1, x = ((t * (0.55 + 0.5 * r) + r2) % 1) * 26 - 13; gust.put(i, v.set(-x * S, 0.4 + 16 * r * r + 0.5 * Math.sin(t * 5 + i), 3 + 7 * r2), 0.06 + 0.05 * r, blow * 0.9); } gust.end();
      const puff = (u - 0.935) * T; for (let i = 0; i < 34; i++) { const r = Math.abs(Math.sin(i * 12.99) * 43758.5) % 1, c = i * 2.4, w = puff / 1.1, d = 0.3 + 1.3 * r * Math.min(1, w * 2.4); flour.put(i, v.set(SEAT.x + Math.cos(c) * d, gy(SEAT.x, SEAT.z) + 0.35 + 1.5 * r * Math.min(1, w * 2), SEAT.z + Math.sin(c) * d * 0.7), 0.25 + 0.6 * Math.min(1, w * 2), puff > 0 ? 0.75 * (1 - 0.6 * Math.min(1, w)) : 0); } flour.end();
      sacks.forEach((g, i) => { g.scale.setScalar(1.25 * (1 + 0.12 * Math.exp(-Math.max(0, puff) * 6) * (puff > 0 ? Math.sin(puff * 30 + i) : 0))); });
      for (const l of labels) { l.pos.copy(l.P.root.position).setY(l.P.root.position.y + 2.35).applyMatrix4(group.matrix); }
    },
  };
  return self;
}
