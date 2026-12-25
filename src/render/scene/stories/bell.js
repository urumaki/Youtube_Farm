// A new bell for the church (owner 2026-10-27), three days; made again on 2026-12-24 (the critic: a rod that did nothing, one small tap,
// a rope nobody held). 'pour': in front of the Bell Foundry the bellfounder knocks the plug out of the furnace and the glowing bronze runs
// down a clay channel into the mould, cut open so that the bell is seen to fill; a spark lands on a helper. 'cool': the clay is broken
// off the bell with a mallet, then it is struck, and it swings back at the founder. 'raise': at the foot of the bell tower (the
// Cathedral's south-west tower, else the Chapel's) named villagers haul on the rope; it slips once, then the bell is up, and rings.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo } from '../work.js';
import { stride, castTag, flameMaterial, flicker, ease, clamp01, castPerson, legPose } from './common.js';
import { bareBack } from './fight.js';
import { reach } from './masterpiece.js';
import { softCloud } from './soft.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a)), UP = V(0, 1, 0);
const BREAKS = [0.06, 0.14, 0.22], STRIKES = [0.36, 0.55]; // 'cool': the mallet on the clay, then on the bell
const AT = [-7.4, 1.2]; // (beside the fountain, whose water filled the picture: the place of the casting from the Foundry's door)
const KNOCKS = [0.05, 0.12], POP = 0.13, SLIP = 0.44; // 'pour': the rod on the plug; 'raise': the rope slips

/** The bell, its lip at y = 0 (hang it by its crown at y = 1.9). */
function newBell(bronze, iron) {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  add(cylGeo(0.62, 1.05, 1.35, 22).translate(0, 0.72, 0), bronze);
  add(new THREE.SphereGeometry(0.62, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.38, 0), bronze);
  add(new THREE.TorusGeometry(1.03, 0.07, 6, 24).rotateX(Math.PI / 2).translate(0, 0.08, 0), bronze); // the lip
  add(boxGeo(0.12, 0.36, 0.36).translate(0, 2.08, 0), iron); // the crown's loop
  add(cylGeo(0.97, 0.97, 0.01, 30).translate(0, 0.02, 0), new THREE.MeshStandardMaterial({ color: '#2a1a0c', roughness: 1 })); add(new THREE.SphereGeometry(0.2, 14, 10).translate(0, 0.02, 0), iron); // (seen from below: the dark inside, the clapper)
  return g;
}

export function buildBell({ story, M, buildings, yFn, seed = 1 }) {
  const step = story.step || 'pour', tower = step === 'raise' ? (buildings.items.cathedral ? 'cathedral' : 'chapel') : 'bell_foundry', item = buildings.items[tower];
  if (!item) return null;
  const group = new THREE.Group(); group.matrixAutoUpdate = false; group.matrix.copy(item.group.matrix); group.visible = false;
  const toWorld = (x, y, z) => V(x, y, z).applyMatrix4(group.matrix);
  // the ground under a spot of the lot's frame, in the lot's frame
  const gy = (x, z) => { const p = toWorld(x, 0, z); return Math.max(0.05, yFn(p.x, p.z) - item.base); };
  const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const bronze = new THREE.MeshStandardMaterial({ color: '#d09a48', metalness: 0.55, roughness: 0.3, emissive: '#4a2c08', emissiveIntensity: 0.6 });
  const bell = newBell(bronze, M.iron); group.add(bell);
  const labels = [], [founderC, ...helpersC] = story.cast;
  const mk = (c, i) => { const P = bareBack(castPerson(M, JOBS[c?.job]?.color || ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d', '#a0522d'][i % 6], c)); for (const g of P.r.hand.children) if (g.isGroup) g.visible = false; group.add(P.root); if (c) labels.push({ ...castTag(c), P }); return P; };
  const make = { pour: pourScene, cool: coolScene, raise: raiseScene }[step] || pourScene;
  const S = make({ group, add, gy, bell, bronze, founder: mk(founderC, 0), crew: Array.from({ length: step === 'raise' ? 5 : 3 }, (_, i) => mk(helpersC[i] || null, i + 1)), M, seed, tower });
  return {
    group,
    labels,
    banner: step === 'cool' ? 'The new bell rings!' : step === 'raise' ? 'Up goes the bell!' : 'Casting the bell!',
    focus: toWorld(S.focus.x, S.focus.y, S.focus.z),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => S.hits.map(([u, k]) => [t0 + u * (t1 - t0), k]) },
    cam(u) { const [p, l, fov] = S.cam(clamp01(u)); return { pos: toWorld(p.x, p.y, p.z), look: toWorld(l.x, l.y, l.z), ...(fov ? { fov } : {}) }; },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (S.light) S.light.visible = group.visible;
      if (!group.visible) return;
      S.update(t, clamp01((t - t0) / (t1 - t0)), t1 - t0);
      for (const l of labels) l.pos.copy(l.P.root.position).setY(l.P.root.position.y + 2.35).applyMatrix4(group.matrix);
    },
  };
}

/** Both hands of `P` on a pole that lies along own +z, its near end at `z`. */
const onPole = (P, y, z) => { reach(P, 'r', V(0.16, y, z)); reach(P, 'l', V(-0.1, y, z + 0.42)); };

function pourScene({ group, add, gy, bell, founder, crew, M, seed }) {
  bell.visible = false;
  const F = V(AT[0] - 2.3, 0, AT[1] + 5.4), C = V(AT[0] + 0.75, 0, AT[1] + 7.0), dir = V(C.x - F.x, 0, C.z - F.z).normalize(), back = V(dir.z, 0, -dir.x); // (furnace, mould, from one to the other, away from the camera)
  const g0 = gy(C.x, C.z), hot = () => new THREE.MeshBasicMaterial({ color: '#ff9a1f', toneMapped: false }), clay = new THREE.MeshStandardMaterial({ color: '#a8744c', roughness: 0.95 }), stone = new THREE.MeshStandardMaterial({ color: '#7b746c', roughness: 0.95 });
  // the furnace: a stone tower with its tap high on the side of the mould
  const fur = new THREE.Group(); fur.position.set(F.x, g0, F.z); fur.rotation.y = Math.atan2(dir.x, dir.z); group.add(fur);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 12; i++) { const a = ((i + (r % 2) / 2) / 12) * Math.PI * 2, w = 0.95 - r * 0.035; const b = add(boxGeo(0.5, 0.4, 0.3), (i + r) % 3 ? stone : M.stoneDark, Math.sin(a) * w, 0.2 + r * 0.41, Math.cos(a) * w, fur); b.rotation.y = a; }
  add(cylGeo(0.42, 0.62, 1.3, 14), M.stoneDark, 0, 3.0, 0, fur);
  const mouth = add(cylGeo(0.2, 0.2, 0.1, 20).rotateX(Math.PI / 2), hot(), 0, 1.62, 1.08, fur), plug = add(cylGeo(0.13, 0.17, 0.24, 14).rotateX(Math.PI / 2), clay, 0, 1.62, 1.16, fur);
  const flames = [0, 1, 2].map((k) => { const f = add(new THREE.ConeGeometry(0.34 - k * 0.08, 1.0, 10).translate(0, 0.4, 0), flameMaterial(['#ff7a1a', '#ffb347', '#ffe08a'][k]), 0, 3.6, 0, fur); f.castShadow = false; return f; });
  // the channel on its trestles, from the tap to the pouring cup
  const a = V(F.x, g0 + 1.5, F.z).addScaledVector(dir, 1.05), b = V(C.x, g0 + 1.3, C.z).addScaledVector(dir, -0.25), L = a.distanceTo(b), ch = new THREE.Group();
  ch.position.copy(a); ch.quaternion.setFromUnitVectors(V(0, 0, 1), b.clone().sub(a).normalize()); group.add(ch);
  add(boxGeo(0.5, 0.08, L), clay, 0, -0.06, L / 2, ch); for (const s of [-1, 1]) add(boxGeo(0.08, 0.2, L), clay, s * 0.24, 0.03, L / 2, ch);
  for (const k of [0.3, 0.72]) { const p = a.clone().lerp(b, k); for (const s of [-1, 1]) add(cylGeo(0.05, 0.05, p.y - g0, 7), M.woodDark, p.x + back.x * s * 0.22, (p.y + g0) / 2 - 0.05, p.z + back.z * s * 0.22); }
  const metal = add(boxGeo(0.38, 0.1, 1).translate(0, 0, 0.5), hot(), 0, 0.03, 0, ch), lumps = Array.from({ length: 9 }, (_, i) => add(new THREE.SphereGeometry(0.1, 10, 6).scale(1.2, 0.35, 2.1), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffe07a' : '#ff6f12', toneMapped: false }), 0, 0.075, 0, ch));
  // the mould, cut open toward us: the hollow of a bell in the clay, which fills from its lip up
  const cut = new THREE.Group(); cut.position.set(C.x, g0, C.z); cut.rotation.y = 0.22; group.add(cut);
  add(boxGeo(2.1, 1.28, 1.0), clay, 0, 0.64, -0.5, cut); for (const y of [0.22, 1.02]) add(boxGeo(2.16, 0.09, 1.06), M.iron, 0, y, -0.5, cut); add(cylGeo(0.36, 0.26, 0.2, 20), clay, 0, 1.36, -0.32, cut);
  const N = 72, wide = (y) => (y > 0.93 ? 0.46 * Math.sqrt(Math.max(0, 1 - ((y - 0.93) / 0.22) ** 2)) : 0.46 + 0.36 * ((0.93 - y) / 0.93) ** 2.4), soot = new THREE.MeshBasicMaterial({ color: '#24130b' }), strips = [];
  for (let i = 0; i < N; i++) { const y = 0.08 + (1.07 * (i + 0.5)) / N, w = wide(y), core = y > 0.86 ? 0 : w - 0.17; for (const s of core ? [-1, 1] : [0]) { const ww = core ? w - core : 2 * w, x = core ? s * (w + core) / 2 : 0; add(boxGeo(ww, 1.09 / N, 0.02), soot, x, y, 0.035, cut); const m = add(boxGeo(ww, 1.1 / N, 0.02), hot(), x, y, 0.05, cut); m.castShadow = false; strips.push({ m, at: i / N }); } }
  add(boxGeo(0.12, 0.16, 0.02), soot, 0, 1.2, 0.035, cut); const neck = add(boxGeo(0.1, 0.2, 0.02), hot(), 0, 1.2, 0.05, cut), cup = add(cylGeo(0.3, 0.3, 0.04, 20), hot(), 0, 1.46, -0.32, cut);
  // full: the whole bell glows out of the clay, round, not a flat outline any more
  const glow = new THREE.MeshStandardMaterial({ color: '#ff8a1e', emissive: '#ff6a08', emissiveIntensity: 0.9, roughness: 0.6 }), whole = newBell(glow, glow); whole.scale.set(0.78, 0.55, 0.42); whole.position.set(0, 0.06, -0.05); whole.visible = false; cut.add(whole);
  const light = new THREE.PointLight('#ff9340', 0, 12, 1.6); group.add(light);
  const fill = new THREE.PointLight('#ffe2bd', 9, 14, 1.3); fill.position.set(C.x + 1.6, g0 + 3.4, C.z + 2.6); group.add(fill);
  const sparks = Array.from({ length: 70 }, () => { const m = add(new THREE.SphereGeometry(0.028, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffd98a' }), 0, 0, 0); m.castShadow = false; return m; }), smoke = softCloud(group, 26, '#cfc6bb', 0.32);
  const rod = new THREE.Group(); add(cylGeo(0.028, 0.028, 1.75, 8).rotateX(Math.PI / 2).translate(0, 0, 0.875), M.iron, 0, 0, 0, rod); founder.root.add(rod);
  const tap = V(F.x, 0, F.z).addScaledVector(dir, 1.2), stand = tap.clone().addScaledVector(dir, 0.55).addScaledVector(back, -1.5); // (on our side of the channel: behind it only a head was seen)
  founder.root.position.set(stand.x, gy(stand.x, stand.z), stand.z); const aim = Math.atan2(tap.x - stand.x, tap.z - stand.z);
  const spots = [[-0.35, 1.75], [0.75, 1.55], [1.75, 0.75]].map(([d, r]) => V(C.x, 0, C.z).addScaledVector(dir, d).addScaledVector(back, r)); spots.forEach((p, i) => { crew[i].root.position.set(p.x, gy(p.x, p.z), p.z); });
  const p = V(0, 0, 0), CLOSE = 0.3, near = V(F.x, 0, F.z).addScaledVector(dir, 2.35).addScaledVector(back, -1.0), post = V(C.x, 0, C.z).addScaledVector(dir, 1.5).addScaledVector(back, -0.4);
  return {
    light, focus: V(C.x - 0.8, g0 + 1.2, C.z), hits: [[KNOCKS[0], 'anvil'], [KNOCKS[1], 'anvil'], [0.8, 'whoosh']],
    cam(u) { const k = ease(span(u, 0.2, 1)); if (u >= CLOSE) { const q = span(u, CLOSE, 1); return [V(C.x + 0.35 - 0.25 * q, g0 + 3.0 - 0.5 * q, C.z + 6.7 - 0.6 * q), V(C.x - 0.15, g0 + 1.15, C.z - 0.3), 50 + 5 * ease(span(u, 0.74, 0.84))]; } /* (then near: the mould that fills, the founder at the channel, the guard who bends over it) */ return [V(C.x + 0.4 + 0.2 * k, g0 + 3.9 - 0.7 * k, C.z + 7.4 - 1.4 * k), V(C.x - 1.35 + 0.12 * k, g0 + 1.45 - 0.2 * k, C.z - 0.5), 52 - 3 * k + 5 * ease(span(u, 0.74, 0.84))]; },
    update(t, u, T) {
      const run = ease(span(u, POP, POP + 0.12)), up = span(u, POP + 0.1, 0.78), full = u > 0.78, s = (u - POP) * T, over = clamp01((u - 0.78) / 0.05);
      const S = u >= CLOSE ? near : stand;
      // two thrusts of the rod; the plug flies out, and the founder leaps back from the bronze
      let push = 0; for (const k of KNOCKS) push = Math.max(push, Math.exp(-((((u - k) * T) / 0.09) ** 2))); const leap = ease(clamp01((s - 0.05) / 0.35)), stir = ease(span(u, 0.27, 0.33)) * (1 - ease(span(u, 0.76, 0.8))), away = leap * (1 - stir), sway = Math.sin(t * 4.4);
      founder.root.rotation.y = aim - 0.75 * away + stir * (0.16 * sway - 0.2); founder.root.position.set(S.x - back.x * 0.35 * away, gy(S.x, S.z) + 0.18 * Math.sin(Math.PI * clamp01((s - 0.05) / 0.35)), S.z - back.z * 0.35 * away); founder.body.rotation.set(0.28 * push - 0.12 * away + stir * (0.2 + 0.14 * Math.cos(t * 4.4)), 0, 0); // (then he drives the bronze along with the rod, big strokes)
      rod.position.set(0.04, 1.34, -0.28 + 0.4 * push - 0.1 * away + 0.16 * stir * Math.cos(t * 4.4)); rod.rotation.set(-0.12 - 0.5 * away + 0.16 * stir, 0, 0); if (over > 0.5) { reach(founder, 'l', V(-0.3, 1.95, 0.1)); reach(founder, 'r', V(0.14, 1.5, 0.12)); } else onPole(founder, 1.34, 0.0 + 0.35 * push + 0.12 * stir * Math.cos(t * 4.4));
      plug.visible = s < 1.2; if (s > 0) { plug.position.set(0.5 * s, 1.62 + 1.6 * s - 4 * s * s, 1.16 + 2.4 * s); plug.rotation.x = s * 9; } else { plug.position.set(0, 1.62, 1.16 - 0.03 * push); }
      mouth.scale.setScalar(s > 0 ? 1.15 : 0.9); metal.visible = run > 0.01 && u < 0.86; metal.scale.z = Math.max(0.01, L * run); lumps.forEach((m, i) => { const q = (t * 0.75 + i / 9) % 1; m.visible = metal.visible && q < run; m.position.set(0.08 * Math.sin(i * 5), 0.08, q * L); });
      strips.forEach(({ m, at }, i) => { m.visible = at < up; m.material.color.setHSL(0.045 + 0.025 * (0.5 + 0.5 * Math.sin(t * 4 + at * 7)), 1, at > up - 0.05 && !full ? 0.8 : 0.54); }); neck.visible = cup.visible = run > 0.95; cup.scale.setScalar(1 + 0.06 * Math.sin(t * 15));
      whole.visible = over > 0; { const g = ease(over); whole.scale.set(0.78 * (0.9 + 0.1 * g), 0.55 * (0.92 + 0.08 * g), 0.42 * Math.max(0.05, g)); glow.emissiveIntensity = 0.75 + 0.35 * Math.sin(t * 6); }
      light.position.set(lerp(a.x, C.x + 0.3, Math.max(run * 0.6, up)), g0 + 1.7, lerp(a.z, C.z + 1.1, up)); light.intensity = (3 + 7 * run + 12 * over * Math.max(0, 1 - (u - 0.83) * 5)) * (1 + 0.12 * Math.sin(t * 19));
      flames.forEach((f, k) => { flicker(f, t, k * 3); f.scale.multiplyScalar(1 + 0.9 * Math.max(0, 1 - Math.abs(s - 0.2) * 2)); });
      sparks.forEach((m, i) => { const r = (k) => rand01(seed, 'spark', i, k, Math.floor(t * 1.5 + i * 0.618)), q = (t * 1.5 + i * 0.618) % 1, top = i > 34; m.visible = top ? over > 0 : run > 0.02; if (!m.visible) return; if (top) p.set(C.x, g0 + 1.5, C.z - 0.2); else p.copy(a).lerp(b, r(0) * run); m.position.set(p.x + (r(1) - 0.5) * (top ? 3 : 1.3) * q, p.y + (top ? 3.4 : 2.2) * q * (0.5 + r(2)) - 3.2 * q * q, p.z + (r(3) - 0.5) * (top ? 3 : 1.3) * q); m.scale.setScalar(1.6 - 1.4 * q); });
      for (let i = 0; i < 26; i++) { const q = (t * 0.35 + i / 26) % 1; p.set(C.x + 0.5 * Math.sin(i * 2.4) * (0.4 + q), g0 + 1.5 + 2.4 * q, C.z - 0.3 + 0.3 * Math.cos(i * 1.7)); smoke.put(i, p, 0.18 + 0.5 * q, (run > 0.9 ? 1 : 0) * Math.min(1, q * 5) * (1 - q)); } smoke.end();
      // the helpers: an arm against the heat; the middle one gets a spark on the seat and hops; a cheer when it is full
      crew.forEach((P, i) => { if (i === 0) { const q = u >= CLOSE ? post : spots[0]; P.root.position.set(q.x, gy(q.x, q.z), q.z); } const h = ease(clamp01(s / 0.3)), burn = i === 1 ? ease(span(u, 0.42, 0.45)) * (1 - ease(span(u, 0.66, 0.7))) : 0, c = over, b = Math.abs(Math.sin(t * 9 + i)); P.root.rotation.y = Math.atan2(C.x - P.root.position.x, C.z + 0.6 - P.root.position.z) + burn * (1.9 + 0.5 * Math.sin(t * 6)); P.root.position.y = gy(P.root.position.x, P.root.position.z) + 0.22 * burn * b + 0.12 * c * b; P.body.rotation.set(-0.12 * h * (1 - c), 0, 0);
        if (c > 0.3) { reach(P, 'r', V(0.36, 1.95, 0.1)); reach(P, 'l', V(-0.36, 1.95, 0.1)); } else if (burn > 0.2) { reach(P, 'r', V(0.3, 0.92 + 0.12 * Math.sin(t * 26), -0.24)); reach(P, 'l', V(-0.3, 0.92 - 0.12 * Math.sin(t * 26), -0.24)); } else { reach(P, 'r', V(lerp(0.34, 0.1, h), lerp(0.9, 1.62, h), lerp(0.1, 0.38, h))); reach(P, 'l', V(-0.34, lerp(0.9, 1.15, h), 0.15 + 0.15 * h)); } });
    },
  };
}

function coolScene({ group, add, gy, bell, founder, crew, M, seed }) {
  const C = V(AT[0] + 1.0, 0, AT[1] + 6.2), g0 = gy(C.x, C.z), clay = new THREE.MeshStandardMaterial({ color: '#a8744c', roughness: 0.95 }), HUNG = 1.0, TOP = 3.35;
  for (const x of [-1.65, 1.65]) { add(boxGeo(0.24, TOP + 0.2, 0.24), M.woodDark, C.x + x, g0 + TOP / 2, C.z); const s = add(boxGeo(0.16, 1.5, 0.16), M.woodDark, C.x + x, g0 + 0.6, C.z - 0.45); s.rotation.x = 0.6; }
  add(boxGeo(3.75, 0.28, 0.3), M.woodDark, C.x, g0 + TOP + 0.1, C.z);
  // the bell hangs from the beam on a pivot; the clay is on it in plates
  const hang = new THREE.Group(); hang.position.set(C.x, g0 + TOP, C.z); group.add(hang); hang.add(bell); bell.position.set(0, HUNG - TOP, 0);
  const plates = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const y = 0.12 + r * 0.42, w = (h) => 1.12 - 0.42 * (h / 1.7) + 0.06, geo = new THREE.CylinderGeometry(w(y + 0.42), w(y), 0.41, 5, 1, true, (i / 9) * Math.PI * 2 + 0.02, Math.PI * 2 / 9 - 0.04); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: ['#a8744c', '#9a6844', '#b57f55'][(i + r) % 3], roughness: 1, side: THREE.DoubleSide })); m.castShadow = true; const a = ((i + 0.5) / 9) * Math.PI * 2; group.add(m); plates.push({ m, a, y: g0 + HUNG + y + 0.2, off: V(Math.sin(a), 0, Math.cos(a)), n: r === 3 ? 0 : Math.min(2, Math.floor(rand01(seed, 'plate', r, i) * 3)), v: rand01(seed, 'platev', r, i), r: w(y) }); }
  const cap = add(new THREE.SphereGeometry(0.8, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1), clay, C.x, g0 + HUNG + 1.7, C.z), rings = [0, 1, 2, 3, 4, 5].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 6, 60), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, depthWrite: false })); group.add(m); return m; });
  const dust = softCloud(group, 24, '#c9a07a', 0.6), lamp = new THREE.PointLight('#ffdcae', 14, 14, 1.2); lamp.position.set(C.x - 0.6, g0 + 3.2, C.z + 3.4); group.add(lamp);
  const birds = Array.from({ length: 7 }, () => { const b = new THREE.Group(), w = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.13).translate(s * 0.15, 0, 0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f4f0e6', side: THREE.DoubleSide })); b.add(m); return m; }); add(new THREE.SphereGeometry(0.07, 8, 6).scale(0.8, 0.8, 2), w[0].material, 0, 0, 0, b); group.add(b); return { b, w }; });
  const mallet = new THREE.Group(); add(cylGeo(0.035, 0.035, 1.25, 8).translate(0, 0.4, 0), M.woodDark, 0, 0, 0, mallet); add(cylGeo(0.17, 0.17, 0.44, 18).rotateX(Math.PI / 2), M.wood, 0, 1.0, 0, mallet); founder.root.add(mallet);
  const home = V(C.x + 1.45, 0, C.z + 2.1), face = Math.atan2(C.x - home.x, C.z - home.z), hgy = gy(home.x, home.z), spots = [[-2.3, 0.9], [-2.0, -0.75], [2.5, -0.5]], p = V(0, 0, 0), all = [...BREAKS, ...STRIKES];
  spots.forEach(([x, z], i) => crew[i].root.position.set(C.x + x, gy(C.x + x, C.z + z), C.z + z));
  const BUMP = 0.625;
  return {
    light: null, focus: V(C.x, g0 + 1.6, C.z), hits: [...BREAKS.map((u) => [u, 'thud']), ...STRIKES.map((u) => [u, 'bell']), [BUMP + 0.035, 'thud']],
    cam(u) { const k = ease(u); return [V(C.x - 1.7 + 1.1 * k, g0 + 2.4 - 0.1 * k, C.z + 7.9 + 0.5 * k), V(C.x + 0.55 + 0.95 * ease(span(u, 0.4, 0.62)) - 1.0 * ease(span(u, 0.76, 0.86)), g0 + 1.45 + 0.25 * ease(span(u, 0.76, 0.86)), C.z)]; },
    update(t, u, T) {
      // the mallet: raised high before each blow, then round
      let wind = 0, hit = 0; for (const s of all) { const d = (u - s) * T; if (d > -0.5 && d < 0) { wind = Math.max(wind, d < -0.12 ? ease((d + 0.5) / 0.38) : 1 - (d + 0.12) / 0.12); hit = Math.max(hit, d > -0.12 ? (d + 0.12) / 0.12 : 0); } else if (d >= 0 && d < 0.3) hit = Math.max(hit, 1 - ease(d / 0.3)); }
      const down = ease(span(u, BUMP, BUMP + 0.05)), up = ease(span(u, 0.8, 0.86)), sat = down * (1 - up), arm = Math.max(wind, hit), h = V(lerp(0.3, 0.2, arm), lerp(1.05, 1.0, arm) + 0.78 * wind + 0.32 * hit, lerp(0.3, 0.05, arm) + 0.42 * hit - 0.1 * wind);
      founder.root.position.set(home.x + 0.5 * down, hgy + 0.35 * Math.sin(Math.PI * down) - 0.42 * sat, home.z + 0.6 * down); founder.root.rotation.y = face; founder.body.rotation.set(-0.2 * wind + 0.25 * hit - 0.3 * sat, 0.5 * wind - 0.3 * hit, 0);
      if (sat > 0.3) { legPose(founder, 0, -1.35, 0.25); legPose(founder, 1, -1.5, 0.35); } else for (const l of founder.legs) l.rotation.set(0, 0, 0);
      if (down < 0.05) { reach(founder, 'r', h); reach(founder, 'l', V(h.x - 0.28, h.y - 0.05, h.z + 0.04)); mallet.position.copy(h); mallet.rotation.set(lerp(lerp(0.55, -0.75, wind), 1.35, hit), 0, 0); } else { reach(founder, 'r', V(0.46, lerp(1.3, 0.75, sat) + 1.0 * up, -0.15 * sat)); reach(founder, 'l', V(-0.46, lerp(1.3, 0.75, sat) + 1.0 * up, -0.15 * sat)); mallet.position.set(0.95, 0.12 + 0.42 * sat, -0.1); mallet.rotation.set(1.57, 0, 0.6); }
      // the clay falls in three goes, the bell shines out
      for (const q of plates) { const s = (u - BREAKS[q.n]) * T, m = q.m; m.position.set(C.x, q.y, C.z); m.rotation.set(0, 0, 0); if (s > 0) { const fall = Math.min(s, 0.75), out = (0.9 + 1.5 * q.v) * fall; m.position.addScaledVector(q.off, out); m.position.y = Math.max(g0 + 0.18, q.y + 0.9 * q.v * fall - 4.9 * fall * fall); m.rotation.set(q.off.z * 1.5 * fall * (1 + q.v), 0, -q.off.x * 1.5 * fall * (1 + q.v)); } m.visible = s < 1.2 || q.v > 0.45; if (s > 0) { m.position.x -= q.off.x * q.r * 0; } }
      const cs = (u - BREAKS[2]) * T; cap.visible = cs < 0.6; cap.position.set(C.x - 1.6 * Math.max(0, cs), g0 + HUNG + 1.7 + (cs > 0 ? 1.5 * cs - 5 * cs * cs : 0), C.z + 0.6 * Math.max(0, cs)); cap.rotation.z = Math.max(0, cs) * 3;
      let near = -1; for (const s of BREAKS) if (u >= s) near = (u - s) * T; for (let i = 0; i < 24; i++) { const a = i * 2.4, q = clamp01(near / 0.9); p.set(C.x + Math.cos(a) * (0.9 + 0.8 * q), g0 + 0.7 + 1.3 * rand01(seed, 'dust', i) + 0.3 * q, C.z + 0.4 + Math.sin(a) * (0.7 + 0.5 * q)); dust.put(i, p, 0.15 + 0.35 * q, near >= 0 && u < STRIKES[0] ? 1 - q : 0); } dust.end();
      // it swings away from the blow and back: the second time it meets the founder
      let sw = 0; for (const [i, s] of STRIKES.entries()) { const d = (u - s) * T; if (d > 0) sw += (i ? 0.6 : 0.26) * Math.exp(-d * 0.45) * Math.sin(d * 4.2); } const dirX = C.x - home.x, dirZ = C.z - home.z, L = Math.hypot(dirX, dirZ); hang.rotation.set(-(dirZ / L) * sw * -1 * -1, 0, (dirX / L) * -sw * -1);
      rings.forEach((m, i) => { const s = STRIKES[i > 2 ? 1 : 0], d = (u - s) * T - (i % 3) * 0.16; m.visible = d > 0 && d < 0.9; m.position.set(C.x, g0 + HUNG + 0.75, C.z + 0.2); m.scale.setScalar(1.05 + 2.6 * Math.max(0, d)); m.material.opacity = Math.max(0, 0.75 * (1 - d / 0.9)); });
      birds.forEach(({ b, w }, i) => { const d = (u - STRIKES[0]) * T - i * 0.05; b.visible = d < 3.5; const x = C.x - 1.4 + i * 0.46; if (d < 0) { b.position.set(x, g0 + TOP + 0.31, C.z); w.forEach((m, k) => { m.rotation.z = (k ? -1 : 1) * 1.3; }); b.rotation.y = i; } else { const a = -1.2 + 0.4 * i; b.position.set(x + Math.sin(a) * 1.5 * d, g0 + TOP + 0.3 + 1.7 * d, C.z + Math.cos(a) * 1.1 * d); b.rotation.y = a; w.forEach((m, k) => { m.rotation.z = (k ? 1 : -1) * 0.9 * Math.sin(t * 24 + i); }); } });
      const ring = u > STRIKES[0] && u < 0.8, ears = ring ? ease(clamp01(((u - STRIKES[0]) * T) / 0.2)) : 0, joy = up;
      crew.forEach((P, i) => { const b = Math.abs(Math.sin(t * 8 + i)); P.root.rotation.y = Math.atan2(C.x - P.root.position.x, C.z + (i ? 1.6 : 0) - P.root.position.z); P.root.position.y = gy(P.root.position.x, P.root.position.z) + 0.13 * joy * b; P.body.rotation.set(0.18 * ears, 0, 0.05 * ears * Math.sin(t * 40)); if (joy > 0.3 || (!ears && near >= 0 && near < 0.8)) { reach(P, 'r', V(0.38, 1.9 + 0.08 * b, 0.12)); reach(P, 'l', V(-0.38, 1.9 - 0.08 * b, 0.12)); } else { reach(P, 'r', V(lerp(0.3, 0.27, ears), lerp(1.0, 1.66, ears), lerp(0.25, 0.05, ears))); reach(P, 'l', V(lerp(-0.3, -0.27, ears), lerp(1.0, 1.66, ears), lerp(0.25, 0.05, ears))); } });
    },
  };
}

function raiseScene({ group, add, gy, bell, founder, crew, M, seed, tower }) {
  // the tower's face, where the bell goes up, and the beam out of the belfry with its pulley
  const B = tower === 'cathedral' ? { x: 5.5, face: 21.3, top: 26.2, beam: 30 } : { x: 0, face: 12.1, top: 9.4, beam: 12.6 }, zb = B.face + 2.1, g0 = Math.max(gy(B.x, zb), 0), Zh = B.face + 6.2;
  // (the rope to the crew runs over a second wheel beside the bell: it went through it)
  const SIDE = 1.95; add(boxGeo(SIDE + 0.9, 0.24, 0.24), M.woodDark, B.x - SIDE / 2, B.beam + 0.02, zb); add(cylGeo(0.26, 0.26, 0.16, 18).rotateZ(Math.PI / 2), M.wood, B.x - SIDE, B.beam - 0.28, zb);
  add(boxGeo(0.3, 0.3, 2.6), M.woodDark, B.x, B.beam, B.face + 1.1); const wheel = add(cylGeo(0.26, 0.26, 0.16, 18).rotateZ(Math.PI / 2), M.wood, B.x, B.beam - 0.28, zb), end = V(B.x, B.beam - 0.28, zb), end2 = V(B.x - SIDE, B.beam - 0.28, zb);
  const cordM = new THREE.MeshStandardMaterial({ color: '#d8b878', roughness: 0.9 }), ropes = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(cylGeo(0.05, 0.05, 1, 7).translate(0, 0.5, 0), cordM); m.castShadow = true; group.add(m); return m; });
  const d = V(0, 0, 0), stretch = (m, a, b) => { d.copy(b).sub(a); m.position.copy(a); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); }, from = V(0, 0, 0), to = V(0, 0, 0), p = V(0, 0, 0);
  const dust = softCloud(group, 20, '#cbb796', 0.55), lamp = new THREE.PointLight('#ffdcae', 14, 13, 1.2); group.add(lamp);
  const birds = Array.from({ length: 8 }, () => { const b = new THREE.Group(), w = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.15).translate(s * 0.17, 0, 0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f4f0e6', side: THREE.DoubleSide })); b.add(m); return m; }); add(new THREE.SphereGeometry(0.08, 8, 6).scale(0.8, 0.8, 2), w[0].material, 0, 0, 0, b); group.add(b); return { b, w }; });
  const H = B.top - 0.4 - g0, high = (u, w = 1) => { const c = [[0, 0.1, 0], [0.2, 1.9, 0.5], [SLIP, 5.2, 1.4], [SLIP + 0.07, 2.4, 0.7], [0.56, 2.3, 0.7], [0.8, H, 2.3], [1, H, 2.3]]; for (let i = 1; i < c.length; i++) if (u <= c[i][0]) return lerp(c[i - 1][w], c[i][w], ease(span(u, c[i - 1][0], c[i][0]))); return c[6][w]; }; // (w 1: metres the bell is up; 2: metres the crew walked)
  const HAUL = 0.5, CREW = 0.76; // (cuts: close on the crew; from below on the bell; the crew; the belfry)
  founder.root.position.set(B.x - 1.9, gy(B.x - 1.9, Zh + 1.2), Zh + 1.2);
  return {
    light: null, focus: V(B.x, g0 + 3, B.face + 5), hits: [[SLIP, 'rope'], [SLIP + 0.07, 'thud'], [0.84, 'bell'], [0.93, 'bell']],
    cam(u) {
      if (u < 0.24) { const k = u / 0.24; return [V(B.x + 4.7 - 0.3 * k, g0 + 1.8, Zh - 4.0 + 0.3 * k), V(B.x + 0.1, g0 + 1.15, Zh + 1.3 + 0.4 * k), 52]; }
      if (u < HAUL - 0.01) { const k = span(u, 0.24, HAUL); return [V(B.x + 5.4 - 0.4 * k, g0 + 0.9, Zh + 8.6), V(B.x - 0.9, g0 + 3.1 + 0.5 * k, zb + 1.6), 60]; } // (from low down: those who pull and the bell that goes up, together)
      if (u < CREW) { const k = span(u, HAUL, CREW); return [V(B.x + 4.7, g0 + 1.7 + 0.2 * k, Zh - 3.8 + 0.8 * k), V(B.x + 0.1, g0 + 1.05, Zh + 1.2 + 1.2 * k), 52]; }
      const k = ease(span(u, CREW, 1)); return [V(B.x + 3.6 - 0.9 * k, g0 + H + 0.2 + 0.5 * k, zb + 5.6 - 0.4 * k), V(B.x, g0 + H + 1.25, zb - 0.3)];
    },
    update(t, u, T) {
      const heave = u < CREW && !(u > SLIP && u < 0.56) ? 0.11 * Math.sin(t * 5) : 0, y = g0 + 0.05 + Math.max(0, high(u) + heave * span(u, 0, 0.1)), k = high(u) / H, slip = u > SLIP && u < 0.56, since = (u - SLIP) * T, rung = u > 0.82 ? Math.min(1, (u - 0.82) * 14) : 0, walk = high(u, 2);
      const lean = rung ? 0.3 * rung * Math.sin((u - 0.82) * T * 5) : 0.06 * Math.sin(t * 2.4) + (slip ? 0.16 * Math.sin(since * 11) : 0), eye = y + 2.24; // (it swings from its crown, where the rope holds it)
      bell.position.set(B.x + 2.24 * Math.sin(lean), eye - 2.24 * Math.cos(lean), zb); bell.rotation.set(0, 0, lean); wheel.rotation.x = k * 60;
      const slide = slip ? ease(clamp01(since / 0.5)) * (1 - ease(span(u, 0.54, 0.56))) : 0; let first = null, last = null;
      crew.forEach((P, i) => {
        // each on the other side of the rope, leaning back; when it slips they are dragged on their heels, the first onto his seat
        const s = i % 2 ? 1 : -1, z = Zh + i * 0.92 + walk + (slip ? 0 : 0), x = B.x + s * 0.4, fall = i === 0 ? slide : 0, pull = Math.sin(t * 5 + i * 0.5), done = u > CREW; P.root.rotation.y = Math.PI; P.root.position.set(x, gy(x, z) - 0.4 * fall, z);
        if (u > 0.02 && !slip && !done) stride(P, -t * 5 + i, 0.32, { arms: false }); else { legPose(P, 0, -0.75 - 0.7 * fall, 0.1); legPose(P, 1, -0.45 - 1.0 * fall, 0.15); }
        P.body.rotation.set(-0.3 - 0.06 * pull - 0.2 * slide, 0, 0); P.root.updateMatrix(); const ry = 1.18 - 0.35 * fall + 0.02 * i; reach(P, 'r', V(0.4 * -s * -1, ry, 0.36)); reach(P, 'l', V(0.4 * -s * -1 - 0.02, ry, 0.62)); 
        if (i === 0) first = from.set(B.x, P.root.position.y + ry, z - 0.66).clone(); last = to.set(B.x, P.root.position.y + ry, z + 0.3).clone();
      });
      stretch(ropes[0], end, p.set(B.x, eye, zb)); stretch(ropes[3], end2, end); stretch(ropes[1], end2, first); stretch(ropes[2], first, last);
      for (let i = 0; i < 20; i++) { const q = clamp01(since / 0.9), z = Zh + walk + (i % 5) * 0.92 - 0.4; p.set(B.x + (i % 2 ? 0.4 : -0.4) + 0.4 * q * Math.sin(i * 2.4), g0 + 0.12 + 0.35 * q, z - 0.3 * q); dust.put(i, p, 0.12 + 0.35 * q, slip ? 1 - q : 0); } dust.end();
      const F = founder, shout = u < CREW; F.root.rotation.y = Math.PI / 2 + 0.3 + (slip ? 0.5 * Math.sin(t * 8) : 0); F.body.rotation.set(slip ? 0.1 : -0.12, 0, 0); if (slip) { reach(F, 'r', V(0.2, 1.88, 0.14)); reach(F, 'l', V(-0.2, 1.88, 0.14)); } else { const w = Math.max(0, Math.sin(t * 5)); reach(F, 'r', V(0.4, 1.35 + 0.6 * w, 0.3)); reach(F, 'l', V(-0.38, shout ? 0.95 : 1.9, 0.12)); }
      if (u > CREW) lamp.position.set(B.x + 1.2, g0 + H + 2.5, zb + 3.4); else lamp.position.set(B.x + 1.8, g0 + 2.9, Zh - 0.4);
      birds.forEach(({ b, w }, i) => { const s = (u - 0.84) * T - i * 0.06; b.visible = s > 0; const a = -1.3 + 0.36 * i; b.position.set(B.x - 0.8 + 0.22 * i + Math.sin(a) * 2.0 * s, g0 + H + 1.6 + 1.1 * s, zb - 0.6 + Math.cos(a) * 2.2 * s); b.rotation.y = a; w.forEach((m, j) => { m.rotation.z = (j ? 1 : -1) * 0.9 * Math.sin(t * 24 + i); }); });
    },
  };
}
