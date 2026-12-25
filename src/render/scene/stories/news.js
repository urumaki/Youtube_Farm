// News from the kingdom (owner 2026-12-08, the commenters asked for news of the Observatory, the new docks and the Mine):
// one cut for each place the story names (stories.js `news`), the camera easing in on it, a named villager who works there
// at it with their name tag, and something that happens there (the critic, 2026-12-24: three people who wave): at the Mine a cart of gold runs out
// of the adit into the full one, on the Harbor's pier a net comes up and a fish slaps the sailor, the astronomer walks backward with his
// quadrant into a tub of water; the title "News from the Observatory". The New Docks begun the
// same day get their own "Construction begins" shot after this one (timeline.js).
import * as THREE from 'three';
import { JOBS, BUILDINGS } from '../../../sim/tiers.js';
import { castPerson, castTag, ease, clamp01, stride, legPose } from './common.js';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { fish } from '../beasts.js';
import { reach } from './masterpiece.js';
import { softCloud } from './soft.js';

// for each place, in the lot's frame (+z its front): where the villager stands (y: 'ground' or metres over the lot's base),
// the camera's start and end, where it looks
const SPOTS = {
  observatory: { at: [1.5, 'ground', 3.6], from: [4.9, 2.3, 13.0], to: [3.7, 2.0, 11.8], look: [1.35, 1.55, 6.9], play: tubPlay, floor: true },
  mine: { at: [1.75, 0.05, 6.3], from: [4.9, 2.7, 14], to: [3.6, 2.3, 11.6], look: [0.5, 1.35, 4.2], play: cartPlay }, // close: the Mine is small
  harbor: { at: [0.7, 0.73, 15], from: [-3.6, 2.4, 11.1], to: [-2.5, 2.2, 12.1], look: [0.95, 1.55, 15], play: netPlay }, // over the water beside the pier
  dock: { at: [0, 0.75, 4], from: [8, 3.6, 17], to: [5, 2.9, 11.5], look: [0, 1.6, 3.5] },
};
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a)), TAU = Math.PI * 2;
const hands = (P, r, l) => { P.root.updateWorldMatrix(true, true); if (r) reach(P, 'r', r); if (l) reach(P, 'l', l); };
const mesh = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const paint = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
/** Drops or lumps thrown up at one moment: n of them, `at(i, r)` the start and the speed ([p, v]); set(k): k seconds after. */
function burst(g, n, geo, mat, at, floor = 0) {
  const all = Array.from({ length: n }, (_, i) => ({ m: mesh(g, geo, mat), i, o: at(i, (k) => rand01(5, 'news', n, i, k)) }));
  return (k) => { for (const { m, i, o: [p, v] } of all) { m.visible = k > 0; if (k <= 0) continue; const y = p.y + v.y * k - 4.9 * k * k, land = (v.y + Math.sqrt(v.y * v.y + 19.6 * Math.max(0.01, p.y - floor))) / 9.8, q = Math.min(k, land * 1.15); m.position.set(p.x + v.x * q, Math.max(floor, y), p.z + v.z * q); m.rotation.set(q * 7 + i, i, q * 5); } };
}

// Each play is set up in the place's own frame (y 0 its base, or the ground where `floor`), with P its worker; play(s, t): s from 0 to 1 of its cut.
/** The Mine: a cart of gold out of the dark on the rails, into the one that stands there; the gold flies, the miner jumps, and holds up a lump. */
function cartPlay({ g, P, at }) {
  const wood = paint('#8a5a34'), dark = paint('#4a2f1c'), gold = paint('#ffc83a', { metalness: 0.55, roughness: 0.35, emissive: '#8a5a00', emissiveIntensity: 0.7 }), lump = new THREE.DodecahedronGeometry(0.17, 0);
  const cart = new THREE.Group(), wheels = []; g.add(cart); mesh(cart, boxGeo(1.15, 0.65, 1.5), wood, 0, 0.62, 0); for (const y of [0.42, 0.86]) mesh(cart, boxGeo(1.2, 0.07, 1.55), dark, 0, y, 0);
  for (const x of [-0.62, 0.62]) for (const z of [-0.5, 0.5]) wheels.push(mesh(cart, cylGeo(0.25, 0.25, 0.1, 14).rotateZ(Math.PI / 2), dark, x, 0.25, z));
  for (let i = 0; i < 20; i++) { const o = mesh(cart, lump, gold, (rand01(3, i) - 0.5) * 0.9, 0.98 + 0.22 * rand01(3, i, 1), (rand01(3, i, 2) - 0.5) * 1.2); o.scale.setScalar(0.8 + 0.8 * rand01(3, i, 3)); }
  const fly = burst(g, 26, lump, gold, (i, r) => [V((r(0) - 0.5) * 0.8, 1.2, 4.1), V((r(1) - 0.4) * 3.4, 2.4 + 2.8 * r(2), 1.8 + 3.6 * r(3))], 0.14), dust = softCloud(g, 14, '#cdbfa8', 0.5), big = mesh(g, new THREE.DodecahedronGeometry(0.26, 0), gold), glow = new THREE.PointLight('#ffc860', 0, 7, 1.6); g.add(glow);
  const HIT = 0.4, v = V(0, 0, 0);
  return { hits: [[HIT, 'crash']], play(s, t, sec) {
    const k = clamp01(s / HIT), z = lerp(-1.6, 3.55, k * k * 0.6 + k * 0.4), after = (s - HIT) * sec, back = after > 0 ? 0.3 * Math.exp(-after * 3) * Math.sin(Math.min(after * 7, Math.PI)) : 0;
    cart.position.set(0, after > 0 ? 0.16 * Math.exp(-after * 4) * Math.abs(Math.sin(after * 11)) : 0.02 * Math.abs(Math.sin(t * 30)), z - back); cart.rotation.set(after > 0 ? 0.3 * Math.exp(-after * 4) * Math.abs(Math.sin(after * 9)) : 0, 0, 0.02 * Math.sin(t * 26) * (after < 0)); wheels.forEach((w) => { w.rotation.x = z / 0.25; });
    fly(after); glow.position.set(0, 1.9, z); glow.intensity = 9;
    for (let i = 0; i < 14; i++) { const w = after / 0.9; v.set((i % 7 - 3) * 0.25 * (1 + 2 * w), 0.3 + 0.9 * w * rand01(9, i), 4.3 + 1.2 * w * (rand01(9, i, 1) - 0.3)); dust.put(i, v, 0.25 + 0.6 * w, w > 0 && w < 1 ? 0.8 * (1 - w) : 0); } dust.end();
    const fright = span(s, 0.2, 0.28), up = ease(span(s, 0.56, 0.68)), jump = after > 0 ? Math.sin(Math.PI * clamp01(after / 0.45)) : 0;
    P.root.position.copy(at).add(V(0.45 * ease(span(s, HIT, HIT + 0.12)), 0.35 * jump + 0.12 * up * Math.abs(Math.sin(t * 8)), 0)); P.root.rotation.y = lerp(-2.4, 0.45, ease(span(s, 0.45, 0.58))); P.body.rotation.set(-0.15 * fright * (1 - up), 0, 0);
    if (s < 0.5) hands(P, V(0.34, lerp(1.0, 1.95, fright), 0.3), V(-0.34, lerp(1.0, 1.95, fright), 0.3)); else hands(P, V(0.16, lerp(0.95, 2.0, up), 0.36), V(-0.16, lerp(0.95, 2.0, up), 0.36));
    big.visible = s > 0.5; big.position.copy(V(0, lerp(0.98, 2.08, up), 0.36).applyAxisAngle(V(0, 1, 0), P.root.rotation.y).add(P.root.position)); big.rotation.y = t * 2;
  } };
}
/** The Harbor: a full net hand over hand out of the water; the biggest fish leaps out and slaps the sailor, who sits down among them. */
function netPlay({ g, P, at }) {
  const rope = paint('#c9b27a'), silver = Array.from({ length: 11 }, (_, i) => { const f = fish(); f.g.scale.setScalar(0.2 + 0.06 * rand01(4, i)); g.add(f.g); return f.g; }), EDGE = 2.25, y0 = at.y;
  const net = new THREE.Group(); g.add(net); const bag = new THREE.SphereGeometry(0.62, 14, 10).scale(1, 0.95, 1); net.add(new THREE.LineSegments(new THREE.WireframeGeometry(bag), new THREE.LineBasicMaterial({ color: '#e6d3a0' })));
  const line = mesh(g, cylGeo(0.022, 0.022, 1, 6), rope), drops = softCloud(g, 24, '#dff2ff', 0.7), v = V(0, 0, 0), SLAP = 0.6;
  return { hits: [[0.5, 'splash'], [SLAP, 'splat']], play(s, t, sec) {
    const up = ease(span(s, 0.0, 0.42)), swing = ease(span(s, 0.4, 0.52)), n = V(at.x + lerp(EDGE, 1.15, swing), lerp(-0.9, y0 + 0.95, up) - 0.42 * ease(span(s, 0.48, 0.54)), at.z + 0.1), pull = Math.sin(t * 9) * (1 - swing);
    net.position.copy(n); net.scale.set(1 + 0.25 * span(s, 0.5, 0.56), 1 - 0.35 * span(s, 0.5, 0.56), 1); net.rotation.y = t * 0.8 * (1 - swing);
    const slap = span(s, 0.52, SLAP), hit = (s - SLAP) * sec, sit = ease(span(s, SLAP, SLAP + 0.09));
    P.root.rotation.y = Math.PI / 2 - 0.55; P.root.position.copy(at).add(V(-0.35 * sit, 0, 0)); P.root.position.y = at.y - 0.55 * sit; P.body.rotation.set(0.12 + 0.18 * pull * (1 - sit) - 0.35 * sit * Math.exp(-Math.max(0, hit) * 1.5), 0, 0);
    if (sit > 0) for (const j of [0, 1]) legPose(P, j, -1.5 * sit, 0.35 * sit); else for (const j of [0, 1]) legPose(P, j, j ? 0.3 : -0.35, 0.25);
    const r = V(0.18, 1.2 + 0.16 * pull, 0.5), l = V(-0.18, 1.2 - 0.16 * pull, 0.55); if (sit < 0.5) hands(P, r, l); else hands(P, V(0.42, 1.55 + 0.1 * Math.sin(t * 12), 0.25), V(-0.42, 1.5, 0.25));
    const grip = P.root.position.clone().add(V(0, 1.2, 0.52).applyAxisAngle(V(0, 1, 0), P.root.rotation.y)), top = n.clone().add(V(0, 0.55, 0)); line.visible = sit < 0.2; line.position.lerpVectors(grip, top, 0.5); line.scale.y = grip.distanceTo(top); line.quaternion.setFromUnitVectors(V(0, 1, 0), top.clone().sub(grip).normalize());
    const face = V(at.x + 0.12, at.y + 1.45, at.z + 0.1);
    silver.forEach((f, i) => { const a = i * 2.4, q = 0.4 * Math.sqrt(i / 11);
      if (!i) { f.scale.setScalar(0.5); if (s < 0.52) f.position.copy(n); else if (hit < 0) { f.position.lerpVectors(n, face, slap).y += 0.8 * Math.sin(Math.PI * slap); f.rotation.set(0, 0, 5 * slap); } else { const k = Math.min(hit, 0.6); f.position.set(face.x + 0.8 * k, Math.max(y0 + 0.1, face.y + 1.2 * k - 4.9 * k * k) + 0.1 * Math.abs(Math.sin(t * 13)), face.z + 0.9 * k); f.rotation.set(0, 0, 0.9 * Math.sin(t * 19)); } return; }
      const out = span(s, 0.5, 0.62); f.position.set(n.x + Math.cos(a) * q * (1 + 1.1 * out), n.y - 0.2 * (1 - out) + 0.3 * Math.sin(a * 3) * (1 - out) - out * (n.y - y0 - 0.12) + out * 0.13 * Math.abs(Math.sin(t * 12 + i)), n.z + Math.sin(a) * q * (1 + 1.6 * out)); f.rotation.set(0, a, 0.6 * Math.sin(t * 17 + i * 2)); });
    for (let i = 0; i < 24; i++) { const w = (t * 1.6 + i / 24) % 1, big = hit > 0 && hit < 0.6 && i > 11; if (big) v.copy(face).add(V((rand01(6, i) - 0.5) * 2.4 * hit, 1.4 * hit - 3 * hit * hit, (rand01(6, i, 1) - 0.5) * 2.4 * hit)); else v.set(n.x + (rand01(6, i) - 0.5) * 0.9, n.y - 0.5 - 1.3 * w * w, n.z + (rand01(6, i, 1) - 0.5) * 0.9); drops.put(i, v, big ? 0.07 : 0.05, big ? 1 : up > 0.4 && s < 0.7 ? 0.9 : 0); } drops.end();
  } };
}
/** The Observatory: his quadrant at his eye, step by step backward to see a higher star, and into the tub of rain water; one arm still points up. */
function tubPlay({ g, P, at }) {
  const wood = paint('#8a5a34'), brass = paint('#d9a53a', { metalness: 0.6, roughness: 0.35 }), T = V(at.x + 0.1, 0, at.z + 4.3), FALL = 0.56;
  const tub = new THREE.Group(); tub.position.copy(T); g.add(tub); mesh(tub, cylGeo(0.72, 0.62, 0.62, 26, 1, true), new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.85, side: THREE.DoubleSide }), 0, 0.31, 0); for (const y of [0.14, 0.5]) mesh(tub, new THREE.TorusGeometry(0.66 + 0.09 * y, 0.025, 8, 36).rotateX(Math.PI / 2), paint('#3c4046'), 0, y, 0); const water = mesh(tub, cylGeo(0.68, 0.68, 0.02, 30), paint('#5aa3cc', { roughness: 0.15 }), 0, 0.52, 0);
  const quad = new THREE.Group(); g.add(quad); mesh(quad, new THREE.CylinderGeometry(0.34, 0.34, 0.03, 24, 1, false, 0, Math.PI / 2).rotateX(Math.PI / 2), brass); mesh(quad, boxGeo(0.4, 0.03, 0.05), wood, 0.17, 0.01, 0);
  const drop = burst(g, 40, new THREE.SphereGeometry(0.05, 8, 6), paint('#bfe4f7', { roughness: 0.1 }), (i, r) => [T.clone().add(V((r(0) - 0.5) * 0.9, 0.6, (r(1) - 0.5) * 0.9)), V((r(2) - 0.5) * 3.4, 2 + 2.6 * r(3), (r(4) - 0.5) * 3.4)], -0.02);
  const sun = new THREE.PointLight('#ffe8c4', 22, 12, 1.3); sun.position.set(at.x + 2.4, 3.6, at.z + 5.2); g.add(sun); // (in the tower's shadow he was a dark spot)
  return { hits: [[FALL, 'splash']], play(s, t, sec) {
    const back = clamp01(s / FALL), z = lerp(at.z + 0.6, T.z - 0.62, back), f = ease(span(s, FALL - 0.05, FALL + 0.02)), after = (s - FALL) * sec;
    P.root.position.set(at.x, at.y - 0.12 * f, lerp(z, T.z + 0.02, f)); P.root.rotation.y = lerp(Math.PI, Math.PI + 0.0, f); P.body.rotation.set(-0.12 - 0.3 * f, 0, 0);
    if (f < 0.3) { stride(P, -s * 34, 0.35); } else for (const j of [0, 1]) legPose(P, j, -1.75 + 0.2 * Math.sin(t * 13 + j * 3) * Math.exp(-Math.max(0, after)), 0.5);
    if (f < 0.5) hands(P, V(0.12, 1.72, 0.42), V(-0.12, 1.66, 0.42)); else hands(P, V(0.42, 1.6 + 0.1 * Math.sin(t * 11), 0.15), V(-0.3, 2.0, 0.3));
    water.position.y = 0.52 - 0.1 * f; drop(after); quad.position.copy(V(-0.05, 1.74, 0.45).applyAxisAngle(V(0, 1, 0), P.root.rotation.y).add(P.root.position)); quad.rotation.set(0, P.root.rotation.y + Math.PI / 2, 0.5);
    if (after > 0) { const k = Math.min(after, 0.9); quad.position.set(at.x - 0.5 - 0.7 * k, Math.max(0.05, 1.8 + 2.2 * k - 4.9 * k * k), T.z + 0.4 + 0.6 * k); quad.rotation.x = 1.5 * Math.min(1, k * 2); }
  } };
}

export function buildNews({ story, M, buildings, yFn }) {
  const parts = (story.places || []).map((p) => ({ ...p, item: buildings.items[p.id], spot: SPOTS[p.id] })).filter((p) => p.item && p.spot);
  if (!parts.length) return null;
  const group = new THREE.Group();
  group.visible = false;
  const W = (it, [x, y, z]) => it.toWorld([x, y, z]);
  const labels = [];
  for (const p of parts) {
    const [x, y, z] = p.spot.at;
    const g = W(p.item, [x, 0, z]);
    const floor = y === 'ground' ? yFn(g.x, g.z) : p.item.base + y;
    p.stand = new THREE.Vector3(g.x, floor, g.z);
    p.camFrom = W(p.item, p.spot.from);
    p.camTo = W(p.item, p.spot.to);
    p.look = W(p.item, p.spot.look);
    // the camera stays a little over the ground (the Mine's yard climbs the hill)
    for (const c of [p.camFrom, p.camTo]) c.y = Math.max(c.y, yFn(c.x, c.z) + 2.2);
    // the place's own frame, for what happens there
    const o0 = W(p.item, [0, 0, 0]), z1 = W(p.item, [0, 0, 1]), g0 = new THREE.Group(); g0.position.set(o0.x, floor - (y === 'ground' ? 0 : y), o0.z); g0.rotation.y = Math.atan2(z1.x - o0.x, z1.z - o0.z); group.add(g0); p.frame = g0;
    if (p.worker) {
      p.P = castPerson(M, JOBS[p.worker.job]?.color || '#6f7d4a', p.worker);
      p.P.root.position.copy(p.stand);
      const d = p.camTo.clone().sub(p.stand);
      p.P.root.rotation.y = Math.atan2(d.x, d.z); // turned to the viewer
      group.add(p.P.root);
      if (p.spot.play) { g0.add(p.P.root); p.act = p.spot.play({ g: g0, P: p.P, at: V(x, y === 'ground' ? 0 : y, z) }); }
      const tag = { ...castTag(p.worker), P: p.P };
      labels.push(tag);
      p.tag = tag;
    }
  }
  const n = parts.length;
  const partAt = (u) => Math.min(n - 1, Math.floor(clamp01(u) * n));
  const title = (id) => (BUILDINGS[id]?.label || id).replace(/^the /, 'the ');
  return {
    group,
    labels,
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => parts.flatMap((p, i) => (p.act?.hits || []).map(([s, kind]) => [t0 + ((i + s) / n) * (t1 - t0), kind])) },
    banner: `News from ${title(parts[0].id)}`,
    bannerAt: (t, t0, t1) => `News from ${title(parts[partAt((t - t0) / (t1 - t0))].id)}`,
    focus: parts[0].item.focus.clone(),
    cam(u) {
      const k = partAt(u), p = parts[k], v = ease(clamp01(u * n - k));
      return { pos: p.camFrom.clone().lerp(p.camTo, v), look: p.look.clone() };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      if (!group.visible) return;
      const k = partAt((t - t0) / (t1 - t0));
      parts.forEach((p, i) => {
        if (!p.P) return;
        p.frame.visible = i === k;
        if (p.act) { p.tag.hidden = i !== k; if (i !== k) return; p.act.play(clamp01(((t - t0) / (t1 - t0)) * n - k), t, (t1 - t0) / n); p.P.root.updateWorldMatrix(true, false); p.P.body.localToWorld(p.tag.pos.set(0, 1.45, 0)); return; }
        p.P.root.visible = i === k;
        p.tag.hidden = i !== k;
        // a wave: the right arm up, the hand swinging
        p.P.r.g.rotation.set(-2.5, 0, -0.35 + 0.35 * Math.sin(t * 7));
        p.P.l.g.rotation.set(0, 0, 0.08);
        p.tag.pos.copy(p.P.root.position).setY(p.P.root.position.y + 2.3);
      });
    },
  };
}
