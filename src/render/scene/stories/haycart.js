// The hay cart stuck in the gate (owner 2026-10-25): a cart piled high with hay sits tilted with a wheel in the mud of a
// gateway of the Second Wall (the one nearest the market). The carter (a named farmer or peasant when there is one) hauls
// on the shafts, four named villagers push from behind; it lurches free, and the top of the load slides off backwards
// onto the pushers, who come up out of the hay. Comic, nobody hurt. Made again on 2026-12-24 (the critic: a cart that hardly moves, hay out of
// nowhere): the cart rocks harder at each heave, bales come down one after another, the pushers pop up with straw on their heads.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { wall2Layout } from '../buildings.js';
import { reach } from './masterpiece.js';
import { stride, castTag, ease, clamp01, castPerson, legPose } from './common.js';
import { softCloud } from './soft.js';

const CROWD = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a'];
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a)), TAU = Math.PI * 2;
const hands = (P, r, l) => { P.root.updateWorldMatrix(true, true); if (r) reach(P, 'r', r); if (l) reach(P, 'l', l); };
const FREE = 0.6; // the share of the shot when the cart comes out of the mud

export function buildHayCart({ story, w, state, M, yFn }) {
  if (!state.wall2) return null;
  const gates = wall2Layout(w, state).gates;
  const g = [...gates].sort((a, b) => Math.hypot(a.x - 102, a.z) - Math.hypot(b.x - 102, b.z))[0];
  if (!g) return null;
  const group = new THREE.Group();
  group.visible = false;
  // the road's way through the gate (into town: toward the market) and the wall's way
  const along = new THREE.Vector3(Math.cos(g.rot), 0, Math.sin(g.rot));
  let road = new THREE.Vector3(-along.z, 0, along.x);
  if (road.x * (102 - g.x) + road.z * (0 - g.z) < 0) road.negate();
  const at = (r, s) => { const p = new THREE.Vector3(g.x, 0, g.z).addScaledVector(road, r).addScaledVector(along, s); p.y = yFn(p.x, p.z); return p; };
  const yaw = Math.atan2(road.x, road.z);
  // the mud and the cart (its own frame: +z along the road into town)
  const mudAt = at(0, 0);
  const mud = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5a3a1e', roughness: 0.6 }));
  mud.position.copy(mudAt).setY(mudAt.y + 0.04);
  group.add(mud);
  const cart = new THREE.Group();
  group.add(cart);
  const add = (geo, mat, x, y, z, parent = cart) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  add(boxGeo(1.6, 0.12, 2.6), M.wood, 0, 0.7, 0);
  for (const s of [-1, 1]) {
    add(boxGeo(0.08, 0.4, 2.6), M.woodDark, s * 0.8, 0.9, 0);
    add(cylGeo(0.48, 0.48, 0.1, 14).rotateZ(Math.PI / 2), M.woodDark, s * 0.9, 0.48, -0.2);
    add(boxGeo(0.07, 0.07, 1.9), M.woodDark, s * 0.45, 0.62, 2.1); // the shafts
  }
  add(boxGeo(1.7, 1.2, 2.5), M.hay, 0, 1.35, 0);
  // the bales on top, tied with cord: they come down one after another (`to`: where each ends, behind the cart as it stood)
  const cord = new THREE.MeshStandardMaterial({ color: '#7a5a30' }), bales = [[-0.42, 0, 0.8], [0.42, 0, 0.8], [-0.42, 0, 0], [0.42, 0, 0], [-0.42, 0, -0.8], [0.42, 0, -0.8], [-0.2, 1, 0.45], [0.25, 1, -0.4], [0, 2, 0]].map(([x, l, z], i) => { const g = new THREE.Group(); group.add(g); add(boxGeo(0.8, 0.5, 0.74), M.hay, 0, 0, 0, g); for (const k of [-0.22, 0.22]) add(boxGeo(0.03, 0.52, 0.76), cord, k, 0, 0, g); return { g, at: V(x, 2.2 + 0.5 * l, z), rank: [8, 7, 5, 4, 1, 2, 3, 0, 6][i], turn: 0.12 * Math.sin(i * 5) }; });
  const TO = [[-0.55, -2.3], [0.5, -2.5], [-0.9, -3.3], [0.85, -3.4], [0.05, -3.0], [-1.45, -2.4], [1.5, -2.6], [-0.35, -4.2], [0.55, -4.3]];
  const chaff = softCloud(group, 60, '#e3c263', 0.8), splash = softCloud(group, 20, '#6a4a2c', 0.8), v = V(0, 0, 0), warm = new THREE.PointLight('#fff0d0', 0, 16, 1.3); group.add(warm);
  // what falls round it: a heap, not a block in the air
  const heap = Array.from({ length: 22 }, (_, i) => { const a = i * 2.4, m = add(new THREE.IcosahedronGeometry(1, 1), M.hay, 0, 0, 0); m.rotation.set(a, a * 2, 0); m.visible = false; return { m, x: Math.cos(a) * (0.95 + 0.25 * (i % 3)), z: Math.sin(a) * (0.85 + 0.25 * (i % 3)), r: 0.42 + 0.1 * (i % 4), at: (i % 7) / 7 }; });
  // the gate's timber frame and its two leaves, half open on both sides of the cart (the critic, 2026-12-24: no gate was seen)
  const frame = new THREE.Group();
  frame.position.copy(at(1.2, 0)); frame.rotation.y = yaw; group.add(frame);
  for (const s of [-1, 1]) {
    add(boxGeo(0.4, 4.4, 0.4), M.woodDark, s * 2.0, 2.2, 0, frame); add(boxGeo(2.6, 4.4, 0.3), M.stone, s * 3.45, 2.2, 0, frame);
    const leaf = new THREE.Group(); leaf.position.set(s * 1.8, 0, 0.1); leaf.rotation.y = s * 1.15; frame.add(leaf);
    for (let i = 0; i < 5; i++) add(boxGeo(0.33, 3.7, 0.1), i % 2 ? M.wood : M.woodDark, -s * (0.17 + i * 0.34), 1.9, 0, leaf);
    for (const y of [0.8, 2.9]) add(boxGeo(1.7, 0.14, 0.14), M.iron, -s * 0.85, y, -0.02, leaf);
  }
  add(boxGeo(4.8, 0.5, 0.5), M.woodDark, 0, 4.3, 0, frame); add(boxGeo(9.5, 1.1, 0.4), M.stone, 0, 5.0, 0, frame);
  const cast = story.cast;
  const carter = castPerson(M, JOBS[cast[0]?.job]?.color || JOBS.farmer.color, cast[0]);
  group.add(carter.root);
  const pushers = [1, 2, 3, 4].map((i) => {
    const c = cast[i] || null, P = castPerson(M, c ? JOBS[c.job]?.color || CROWD[i - 1] : CROWD[i - 1], c);
    group.add(P.root);
    const tuft = new THREE.Group(); P.hat.add(tuft); for (let k = 0; k < 16; k++) { const m = add(cylGeo(0.012, 0.012, 0.42, 5), M.hay, 0.17 * Math.sin(k * 2.4), 1.3, 0.17 * Math.cos(k * 2.4), tuft); m.rotation.set(1.1 * Math.cos(k * 1.7), k, 1.1 * Math.sin(k * 2.9)); }
    return { P, c, tuft, s: [-0.62, 0.62, -0.4, 0.5][i - 1], back: i < 3 ? 1.95 : 2.85 };
  });
  const labels = [...(cast[0] ? [{ ...castTag(cast[0]), P: carter }] : []), ...pushers.filter((p) => p.c).map((p) => ({ ...castTag(p.c), P: p.P }))];
  const fwd = (u) => 2.6 * ease(clamp01((u - FREE) / 0.18));
  return {
    group,
    labels,
    banner: 'The hay cart is stuck!',
    focus: at(0, 0).setY(at(0, 0).y + 1.4),
    cam(u) {
      // outside the wall, from the side: the wheel in the mud, the pushers, the carter in the gate; closer when they are under the hay
      const k = ease(span(u, FREE, 0.8)), p = at(-6.4 + 1.0 * u, -4.3 + 0.7 * k), l = at(-0.6 - 1.2 * k, 0.1);
      return { pos: p.setY(p.y + 2.6 - 0.2 * k), look: l.setY(l.y + 1.6 - 0.3 * k), fov: 56 };
    },
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => { const T = t1 - t0; return [[t0 + FREE * T, 'crash'], ...[0, 2, 4, 6].map((i) => [t0 + FREE * T + 0.62 + 0.12 * i, 'thud'])]; } },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      const T = t1 - t0, u = clamp01((t - t0) / T), free = u > FREE, f = fwd(u), sec = (u - FREE) * T;
      // the cart: at each heave it climbs out of the hole, more each time, and falls back; then out it jumps
      const beat = 0.8, n = FREE * T / beat, x = Math.min(n, (u * T) / beat), q = x - Math.floor(x + 1e-6), grow = 0.35 + 0.65 * (x / n), heave = free ? 0 : grow * (q < 0.62 ? ease(q / 0.62) : (1 - ease((q - 0.62) / 0.16)) * (q < 0.78 ? 1 : 0)), slap = !free && q > 0.76 ? (q - 0.76) * beat : -1;
      const hop = free ? 0.32 * Math.sin(Math.PI * span(sec, 0, 0.45)) : 0; warm.intensity = 12; warm.position.copy(at(-3, -3)).y += 3.4;
      cart.position.copy(at(f + 0.85 * heave, 0)); cart.position.y += -0.22 + 0.2 * heave + (free ? 0.22 : 0) + hop; cart.rotation.set((free ? 0.22 * Math.sin(Math.PI * span(sec, 0, 0.5)) : -0.15 + 0.2 * heave), yaw, free ? 0 : 0.18 - 0.2 * heave + 0.03 * heave * Math.sin(t * 21), 'YXZ'); cart.updateMatrix();
      mud.scale.set(1.15, 1, 1.15);
      for (let i = 0; i < 20; i++) { const s = slap >= 0 ? slap : free ? sec : -1, w = s / 0.6, r = Math.abs(Math.sin(i * 12.9) * 4375.5) % 1; v.copy(at(-0.2, 0.9)).add(V(Math.cos(i * 2.4) * (0.4 + 1.1 * w), 0.2 + 1.9 * w * r - 1.9 * w * w, Math.sin(i * 2.4) * (0.4 + 1.1 * w))); splash.put(i, v, 0.09 + 0.06 * r, w > 0 && w < 1 ? 1 - w : 0); } splash.end();
      // the bales: rocked with the cart, then off the back of it one by one, in an arc, onto the pushers
      const world = (a) => a.clone().applyMatrix4(cart.matrix);
      bales.forEach(({ g, at: a, rank, turn }) => {
        const k = clamp01((sec - 0.12 - 0.12 * rank) / 0.5), rest = world(a), to = at(TO[rank][1] + 0.35, TO[rank][0]); to.y += 0.25 + (rank > 4 ? 0.4 : 0);
        if (free && k > 0) { const s0 = at(fwd(FREE + (0.12 + 0.12 * rank) / T) + a.z, a.x); s0.y = rest.y; g.position.lerpVectors(s0, to, k); g.position.y += 1.3 * 4 * k * (1 - k) * 0.6; g.rotation.set(-k * (4.7 + turn * 8), yaw + turn * 4 * k, k * turn * 6); } else { g.position.copy(rest); g.rotation.copy(cart.rotation); g.rotation.y += turn; g.position.y += 0.06 * heave * a.y * 0.3; }
      });
      const pile = ease(span(sec, 0.55, 1.35)); heap.forEach(({ m, x, z, r, at: k }) => { const w = clamp01((pile - 0.7 * k) / 0.3); m.visible = w > 0; if (m.parent !== group) group.add(m); m.position.copy(at(-2.6 + z * 1.15, x * 1.35)); m.position.y += r * 0.3 - 0.4 * (1 - w); m.scale.set(r * 1.15, r * 0.7, r * 1.15); });
      for (let i = 0; i < 60; i++) { const r = Math.abs(Math.sin(i * 12.9) * 4375.5) % 1, r2 = Math.abs(Math.sin(i * 7.3) * 971.5) % 1, w = (sec - 0.4 - 0.9 * r) / 1.3; v.copy(at(-2.6 + 2.4 * (r2 - 0.5) * (1 + w), 3.2 * (r - 0.5) * (1 + w))); v.y += 0.6 + 2.2 * w - 1.7 * w * w + 0.8 * r2; chaff.put(i, v, 0.05 + 0.05 * r2, w > 0 && w < 1 ? 1 - w : 0); } chaff.end();
      // the carter: hauls with all he has; when it comes free he goes flat on his face in the road, and sits up
      const fall = ease(span(sec, 0.05, 0.4)), sit = ease(span(sec, 1.1, 1.5)), front = at((free ? 3.3 + 1.7 * fall : 3.3 + 0.5 * heave), free ? -0.35 * fall : 0);
      carter.root.position.copy(front); carter.root.position.y += 0.18 * fall * (1 - sit) - 0.4 * sit; carter.root.rotation.set(1.45 * fall * (1 - sit), yaw + 2.6 * sit, 0, 'YXZ'); carter.body.rotation.x = free ? 0 : 0.35 + 0.3 * heave;
      if (!free) { stride(carter, x * 5, 0.35, { arms: false }); hands(carter, V(0.42, 0.72, -0.12), V(-0.42, 0.72, -0.12)); } else { for (const j of [0, 1]) legPose(carter, j, -1.45 * sit, 0.4 * sit); if (sit > 0.5) hands(carter, V(0.2, 1.7, 0.1), V(-0.4, 0.75, 0.2)); else hands(carter, V(0.3, 1.9, 0.25), V(-0.3, 1.9, 0.25)); }
      pushers.forEach(({ P, s, back, tuft }, i) => {
        const under = ease(span(sec, 0.35 + 0.07 * i, 0.62 + 0.07 * i)), pop = ease(span(sec, 1.55 + 0.22 * i, 1.72 + 0.22 * i)); tuft.visible = under > 0.9;
        P.root.position.copy(at(-back + (free ? 0.55 : 0.85 * heave), s)); P.root.position.y += -1.0 * under * (1 - pop) - 0.45 * pop + 0.35 * Math.sin(Math.PI * pop); P.root.rotation.y = yaw + 2.7 * pop * (i % 2 ? 1 : -1);
        if (under < 0.1) { P.body.rotation.x = 0.4 + 0.22 * heave; stride(P, x * 5 + i, 0.32, { arms: false }); const bent = free ? 1.6 : 0; hands(P, V(0.2, (i < 2 ? 1.3 : 1.1) + bent * 0.3, 0.62), V(-0.2, (i < 2 ? 1.3 : 1.1) + bent * 0.3, 0.62)); }
        else { P.body.rotation.x = 0; for (const j of [0, 1]) legPose(P, j, 0, 0); const w = 0.14 * Math.sin(t * 13 + i); if (pop > 0.9) hands(P, V(0.42, 1.55 + w, 0.25), V(-0.42, 1.55 - w, 0.25)); else hands(P, V(0.25, 1.9, 0.15), V(-0.25, 1.9, 0.15)); }
      });
      for (const l of labels) l.pos.copy(l.P.root.position).setY(Math.max(l.P.root.position.y, yFn(l.P.root.position.x, l.P.root.position.z)) + 2.45);
    },
  };
}
