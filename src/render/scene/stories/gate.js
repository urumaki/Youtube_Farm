// Two one-shot stories at the Second Wall's gate (owner 2026-12-14, the owner's pick of Claude's ideas; the raid's gate
// frame, raid.js `gateFrame`: x along the wall, z into the town, the gate at the origin; src/sim/stories.js, `draft`):
//  - sleepyguard: night, a torch by the gate; a named guard on watch sleeps sitting against a crate, snoring (great Zs go up); the
//    named sergeant comes up from the town with a bucket and empties it over his head; he leaps up, dripping: double watch.
//  - siege: dusk, an army camped before the gate (tents, black and green banners, ranks of soldiers with nobody's names); eight of
//    them run at the doors with a ram; inside, the named guards hold the doors with their backs, thrown forward at each blow;
//    at the last the ram breaks in two, and the army runs (told anew 2026-12-24: the volley of arrows read as nothing at all).
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo, particles, nod } from '../work.js';
import { person, stride, legPose, castTag, ease, clamp01, castPerson, flameMaterial, flicker } from './common.js';
import { gateFrame, doors } from './raid.js';
import { reach } from './masterpiece.js';
import { rand01 } from '../../../sim/prng.js';

const lerp = THREE.MathUtils.lerp;
const span = (u, a, b) => clamp01((u - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function setUp(args) {
  const F = gateFrame(args.w, args.story, args.yFn);
  const tmp = new THREE.Vector3();
  const at = (P, x, z, yaw = 0) => { P.root.position.set(x, F.ground(x, z), z); P.root.rotation.y = yaw; };
  const follow = (labels) => { for (const l of labels) { l.P.root.getWorldPosition(tmp); l.pos.set(tmp.x, tmp.y + (l.h ?? 2.3), tmp.z); } };
  const on = (t, t0, t1) => { const v = t >= t0 - 0.2 && t <= t1 + 0.2; F.group.visible = v; return v; };
  const W = (x, y, z) => F.toWorld(x, F.ground(x, z) + y, z);
  return { F, at, follow, on, W };
}

// ------------------------------------------------------------------ asleep on watch
export function buildSleepyGuard(args) {
  const { story, M } = args;
  if (!args.story.gate) return null;
  const { F, at, follow, on, W } = setUp(args);
  const gC = story.guard || { name: null, job: 'guard' };
  const sC = story.sergeant || { name: null, job: 'guard' };
  const G = castPerson(M, JOBS.guard.color, gC), S = person(M, JOBS.guard.color); // (no worn spear: his hands have the bucket)
  for (const g of G.body.children) if (g.isGroup && g.position.z < -0.2) g.visible = false; // (his spear stands against the crate, not on his back)
  F.group.add(G.root, S.root);
  const spear = toolGeo('spear', M); spear.position.set(1.93, F.ground(1.93, 0.5) + 0.95, 0.45); spear.rotation.set(-0.12, 0, -0.1); F.group.add(spear); // (left against the crate)
  const bucket = toolGeo('bucket', M); S.l.hand.add(bucket); // (the far hand: the near arm would hide his face)
  // a torch on a post by the gate
  const TX = 1.74, TZ = 0.75, gate = doors(M); F.group.add(gate.group); gate.set(0);
  const post = new THREE.Mesh(cylGeo(0.05, 0.06, 1.7, 8).translate(0, 0.85, 0), new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 0.9 })); post.position.set(TX, F.ground(TX, TZ), TZ); F.group.add(post);
  for (const [g, y] of [[cylGeo(0.15, 0.07, 0.16, 10, 1, true), 1.76], [new THREE.TorusGeometry(0.15, 0.018, 6, 18).rotateX(Math.PI / 2), 1.84]]) { const m = new THREE.Mesh(g, M.iron); m.position.set(TX, F.ground(TX, TZ) + y, TZ); F.group.add(m); }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 8).translate(0, 0.19, 0), flameMaterial('#ffb347')); flame.position.set(TX, F.ground(TX, TZ) + 1.76, TZ); F.group.add(flame);
  const light = new THREE.PointLight('#ffb066', 0, 14, 1.5); light.position.set(1.2, F.ground(1.5, 0.7) + 2.7, 3.0); const wash = new THREE.PointLight('#ffb870', 0, 9, 1.3); wash.position.set(2.7, F.ground(2.4, 1) + 3.3, 1.3); F.group.add(light, wash); // (the second: on the doors behind him, so the gate is seen)
  // the crate he slides down against
  const crate = new THREE.Mesh(boxGeo(0.95, 0.95, 0.6), M.wood); crate.position.set(2.86, F.ground(2.5, 0.42) + 0.47, 0.44); crate.rotation.y = -0.65; crate.castShadow = true; F.group.add(crate);
  // the water: a thick stream out of the bucket, the splash on the helmet, a puddle; drops off him afterwards
  const blue = new THREE.MeshStandardMaterial({ color: '#9fd0ea', roughness: 0.1, emissive: '#3a6f8f', emissiveIntensity: 0.55, transparent: true, opacity: 0.6 });
  const wetGround = new THREE.MeshStandardMaterial({ color: '#33444c', roughness: 0.08, transparent: true, opacity: 0.55, depthWrite: false });
  const NB = 90, stream = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), blue, NB), sm = new THREE.Matrix4(), sq = new THREE.Quaternion(), sv = new THREE.Vector3(), UP = V(0, 1, 0); stream.frustumCulled = false;
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 22).rotateX(Math.PI / 2), blue), puddle = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * 6.2832, r = 0.72 + 0.13 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5); return new THREE.Vector2(r * 1.25 * Math.cos(a), r * 0.8 * Math.sin(a)); }))).rotateX(-Math.PI / 2), wetGround); F.group.add(stream, crown, puddle);
  const NW = 110, drops = Array.from({ length: NW }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.014 + 0.018 * rand01(5, 'sg', i), 8, 6).scale(1, 2.4, 1), blue); F.group.add(m); return m; });
  // the snores
  const ivory = new THREE.MeshBasicMaterial({ color: '#a89c78', transparent: true }), zs = Array.from({ length: 3 }, () => { const g = new THREE.Group(), m = ivory.clone(), bar = (x, y, w, r) => { const b = new THREE.Mesh(boxGeo(w, 0.07, 0.04), m); b.position.set(x, y, 0); b.rotation.z = r; g.add(b); }; bar(0, 0.17, 0.36, 0); bar(0, -0.17, 0.36, 0); bar(0, 0, 0.44, 0.82); g.userData.m = m; F.group.add(g); return g; });
  const gTag = { ...castTag(gC, 'On watch'), P: G }, sTag = { ...castTag(sC, 'Sergeant'), P: S };
  const labels = [];
  const COME = [0.08, 0.5], RAISE = 0.58, POUR = 0.6, JUMP = 0.68;
  return {
    group: F.group, labels, banner: null, phase: 1,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < JUMP - 0.02 ? 'Asleep on watch...' : 'Double watch for a week!'),
    focus: W(2.6, 1.0, 1.6),
    cam: (u) => ({ pos: W(2.2 + 0.25 * u, 1.25 + 0.2 * ease(span(u, 0.3, 0.6)), 6.0 - 0.25 * u), look: W(2.75 + 0.2 * ease(span(u, 0.25, 0.5)), 0.95 + 0.3 * ease(span(u, 0.3, 0.6)), 1.0), fov: 48 }),
    update(t, t0, t1) {
      if (!on(t, t0, t1)) { light.intensity = wash.intensity = 0; return; }
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      flicker(flame, t, 1);
      light.intensity = 13 * (1 + 0.1 * Math.sin(t * 13)); wash.intensity = 6 * (1 + 0.08 * Math.sin(t * 11));
      // the guard: asleep from the first frame, the head going down and up with each snore; up with a leap at the water, then shivers
      const T = t - t0, D = t1 - t0, sit = 1 - ease(span(u, JUMP, JUMP + 0.05)), since = (u - JUMP) * D, wet = u > JUMP;
      at(G, 2.5 - 0.1 * (1 - sit), 1.0 + 0.25 * (1 - sit), -0.65 * sit); // (seated side on, his legs seen; up and away from the crate)
      stride(G, 0, 0);
      legPose(G, 0, -1.5 * sit, 0.2 * sit); legPose(G, 1, -1.5 * sit, 0.2 * sit);
      G.root.position.y += -0.46 * sit + (wet ? 0.45 * Math.max(0, Math.sin(Math.min(Math.PI, since * 6))) : 0);
      const breath = Math.sin(T * 2.6), up = wet ? Math.max(0, 1 - Math.max(0, since - 0.9) / 0.4) : 0, cold = wet && since > 1 ? 1 : 0;
      // he sinks forward until he nearly falls over, catches himself with a start, and sinks again
      const nod = (T % 2.3) / 2.3, sink = nod < 0.8 ? ease(nod / 0.8) : 1 - ease((nod - 0.8) / 0.08);
      G.body.rotation.x = wet ? -0.12 * up : 0.16 + 0.42 * sink + 0.03 * breath; G.body.rotation.z = wet ? 0.05 * Math.sin(t * 34) * cold : 0.1 + 0.05 * breath;
      G.r.g.rotation.set(wet ? -2.75 * up - 0.9 * (1 - up) : -0.35, 0, wet ? 0.12 * up + 0.35 * (1 - up) : -0.1); G.l.g.rotation.set(wet ? -2.75 * up - 0.9 * (1 - up) : -0.3, 0, wet ? -0.12 * up - 0.35 * (1 - up) : 0.15);
      if (wet && since > 1.35) reach(G, 'l', V(-0.24, lerp(1.2, 1.74, ease(span(since, 1.35, 1.6))), 0.26)); // (and salutes)
      zs.forEach((z, i) => { const q = (T * 0.42 + i / 3) % 1; z.visible = u < POUR; z.position.set(2.24 - 0.12 * q + 0.09 * Math.sin(q * 9), F.ground(2.5, 1) + 1.42 + 1.1 * q, 1.35); z.scale.setScalar(0.4 + 0.55 * q); z.rotation.z = 0.25 * Math.sin(q * 7 + i); z.userData.m.opacity = Math.min(1, q * 6) * Math.min(1, (1 - q) * 3); });
      // the sergeant: up from the right on tiptoe, the bucket raised over the helmet and tipped; then down, and a finger in his face
      const come = lerp(0.3, 1, ease(span(u, COME[0], COME[1]))), raise = ease(span(u, COME[1], RAISE)), tip = ease(span(u, POUR - 0.02, POUR + 0.04)), down = ease(span(u, JUMP - 0.01, JUMP + 0.04));
      at(S, 6.4 - 2.97 * come + 0.42 * down, 3.6 - 2.5 * come - 0.1 * down, -2.27 + 0.82 * ease(span(u, COME[1] - 0.05, COME[1] + 0.03)));
      stride(S, come > 0.3 && come < 1 ? t * 7 : 0, come > 0.3 && come < 1 ? 0.35 : 0);
      S.l.g.rotation.set(-0.5 - 2.05 * raise + 2.2 * down, 0, 0); S.r.g.rotation.set(-1.25 * down, 0, 0.22 * Math.sin(t * 11) * down);
      bucket.rotation.x = 0.5 + 2.05 * raise - 2.2 * down + 1.9 * tip * (1 - down); // (it hangs straight from his hand but for the pouring)
      // the water
      const g0 = F.ground(2.5, 1.0), w = (u - POUR) * D, HEAD = (F.group.updateMatrixWorld(true), F.group.worldToLocal(G.body.localToWorld(V(0.03, 1.24, 0.02)))); const lip = F.group.worldToLocal(bucket.getWorldPosition(V(0, 0, 0)));
      const flow = w > 0 && u < JUMP; stream.visible = flow; if (flow) { const f0 = Math.max(0.08, Math.min(1, w / 0.18)), arc = new THREE.QuadraticBezierCurve3(lip, V(lerp(lip.x, HEAD.x, 0.8), lip.y + 0.12, lerp(lip.z, HEAD.z, 0.8)), HEAD); for (let i = 0; i < NB; i++) { const f = (rand01(8, 'sg', i) + w * 2.6) % 1, a2 = i * 2.4, wide = (0.03 + 0.13 * f) * Math.sqrt(rand01(9, 'sg', i)), p = arc.getPoint(f), d = arc.getTangent(f); p.x += Math.cos(a2) * wide; p.z += Math.sin(a2) * wide; p.y += 0.05 * Math.sin(i * 5); const k = f > f0 ? 0 : (0.45 + 0.95 * rand01(10, 'sg', i)) * (1.25 - 0.55 * f); stream.setMatrixAt(i, sm.compose(p, sq.setFromUnitVectors(UP, d), sv.set(k, k * 1.9, k))); } stream.instanceMatrix.needsUpdate = true; }
      const land = w - 0.18; crown.visible = false; crown.position.copy(HEAD).add(V(0, 0.05, 0)); crown.scale.set(1 + 0.25 * Math.sin(t * 40), 1, 1 + 0.25 * Math.cos(t * 37));
      puddle.visible = land > 0; puddle.position.set(2.55, g0 + 0.03, 1.35); puddle.scale.setScalar(Math.min(1, 0.2 + Math.max(0, land)));
      drops.forEach((m, i) => { const fast = i < 100, cyc = 0.45, q = fast ? land - (i / 100) * 0.75 : ((T * 1.4 + i / 10) % 1) * 0.6; m.visible = fast ? q > 0 && q < cyc : wet && since > 0.3 && since < 1.9; if (!m.visible) return; const a2 = i * 2.4, sp = fast ? 1.1 + 1.1 * rand01(6, 'sg', i) : 0.2; const y0 = fast ? 1.0 : 1.35 - 0.5 * rand01(7, 'sg', i), y = y0 + (fast ? 1.9 : 0) * q - 4.9 * q * q; m.position.set(2.5 + Math.cos(a2) * (0.2 + sp * q), g0 + Math.max(0.03, y), 1.05 + Math.sin(a2) * (0.2 + sp * q)); });
      gTag.sub = wet ? 'Wide awake now!' : 'Zzz...';
      labels.push(...(u > POUR - 0.03 && u < JUMP ? [] : [gTag]) /* (not over the water) */, ...(come > 0.45 ? [sTag] : []));
      follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the siege
export function buildSiege(args) {
  const { story, M, seed } = args;
  if (!args.story.gate) return null;
  const { F, at, follow, on, W } = setUp(args);
  const sn = Number(seed || 1), add = (m, p = F.group) => { m.castShadow = true; p.add(m); return m; };
  // the enemy's camp in the field before the gate: tents, banners, ranks of soldiers
  const green = new THREE.MeshStandardMaterial({ color: '#2f5a38', roughness: 0.9 }), black = new THREE.MeshStandardMaterial({ color: '#16181a', roughness: 0.9, side: THREE.DoubleSide }), cream = new THREE.MeshStandardMaterial({ color: '#d9cfb8', roughness: 0.9 });
  for (let i = 0; i < 9; i++) {
    const x = -12 + i * 3 + rand01(sn, 'st', i) * 1.5, z = -27 - rand01(sn, 'st', i, 1) * 8;
    const tent = add(new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.4, 6).translate(0, 1.2, 0), i % 2 ? green : cream)); tent.position.set(x, F.ground(x, z), z);
    if (i % 2 === 0) { const pole = add(new THREE.Mesh(cylGeo(0.05, 0.05, 4.6, 5).translate(0, 2.3, 0), M.wood)); pole.position.set(x + 1.6, F.ground(x + 1.6, z), z); add(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9).translate(0.65, 4.1, 0), i % 4 ? black : green), pole); }
  }
  const army = [];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) {
    const P = person(M, r === 1 ? '#3a3f44' : '#2f5a38'), s = toolGeo('spear', M); P.r.hand.add(s); F.group.add(P.root); army.push({ P, x: -5.6 + k * 1.6 + (r % 2) * 0.8, z: -14.5 - r * 1.9 });
  }
  // the ram: a trunk with an iron head, in two halves (it breaks), four men on each side
  const R = 0.21, bark = new THREE.MeshStandardMaterial({ color: '#86694a', roughness: 0.95 }), bronze = new THREE.MeshStandardMaterial({ color: '#77726a', roughness: 0.45, metalness: 0.55 }), split = new THREE.MeshStandardMaterial({ color: '#c8995c', roughness: 0.95 });
  const half = (z) => { // (centre at z; the broken end toward the ram's middle: jagged pale splinters, hidden inside the trunk while it is whole)
    const g = new THREE.Group(), inner = z > -2.5 ? -1 : 1;
    add(new THREE.Mesh(cylGeo(R, R, 2.5, 14).rotateX(Math.PI / 2).translate(0, 0, z), bark), g);
    for (const q of [-0.6, 0.6]) add(new THREE.Mesh(cylGeo(R + 0.025, R + 0.025, 0.12, 14).rotateX(Math.PI / 2).translate(0, 0, z + q), M.iron), g);
    const jag = new THREE.Group(); g.add(jag); g.userData.jag = jag;
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.05 * Math.sqrt(i), l = 0.1 + 0.5 * rand01(sn, 'sp', i, z) ** 1.5; add(new THREE.Mesh(boxGeo(0.07, 0.045, l).rotateX(0.18 * Math.sin(i * 3)).rotateZ(a).translate(r * Math.cos(a), r * Math.sin(a), z + inner * (1.25 + l / 2 - 0.03)), split), jag); }
    F.group.add(g); return g;
  };
  // each half laid between its two ends (A: the end toward the gate)
  const lay = (g, zc, A, B) => { const d = A.clone().sub(B).normalize(); g.quaternion.setFromUnitVectors(V(0, 0, 1), d); g.position.copy(A).add(B).multiplyScalar(0.5).sub(V(0, 0, zc).applyQuaternion(g.quaternion)); };
  const front = half(-1.25), back = half(-3.75); add(new THREE.Mesh(cylGeo(0.15, 0.29, 0.5, 14).rotateX(Math.PI / 2).translate(0, 0, -0.18), bronze), front); add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), bronze), front).position.z = 0.04; // (the origin: its tip)
  for (const s of [-1, 1]) { const horn = add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 8, 20, 4.9).rotateY(Math.PI / 2), bronze), front); horn.position.set(s * 0.3, 0.04, -0.2); horn.rotation.x = 0.7; }
  const crew = Array.from({ length: 8 }, (_, i) => { const P = person(M, i % 3 ? '#2f5a38' : '#3a3f44'); F.group.add(P.root); return { P, sx: i % 2 ? 1 : -1, z: [-1.05, -1.85, -3.4, -4.25][Math.floor(i / 2)] }; }).filter(({ P, sx, z }) => { const see = sx < 0 || z < -4; /* (nobody before the iron head either: the blow was hidden) */ if (!see) F.group.remove(P.root); return see; }); // (the head and the middle, where it breaks, open to the camera's side)
  // the named guards inside, their backs against the doors
  const outside = new THREE.PointLight('#ffb878', 0, 22, 1.2), inside = new THREE.PointLight('#ffc080', 0, 18, 1.2); outside.position.set(2.6, 5.2, -4.4); inside.position.set(1.8, 3.4, 5.2); F.group.add(outside, inside);
  const guards = (story.guards || []).slice(0, 4).map((c) => { const P = castPerson(M, JOBS.guard.color, c); for (const g of P.body.children) if (g.isGroup && g.position.z < -0.2) g.visible = false; /* (no spear or shield on a back pressed to the doors) */ F.group.add(P.root); return { P, tag: { ...castTag(c), P } }; });
  const gate = doors(M); F.group.add(gate.group); gate.set(0);
  const crack = new THREE.Mesh(boxGeo(0.16, 7, 0.02), new THREE.MeshBasicMaterial({ color: '#ffdca0' })); crack.position.set(0, 3.6, -0.1); F.group.add(crack); // (the light of outside, through the doors at each blow)
  const dust = Array.from({ length: 34 }, (_, i) => { const m = new THREE.Mesh(boxGeo(0.09 + 0.16 * rand01(sn, 'du', i), 0.04, 0.03 + 0.05 * rand01(sn, 'dv', i)), new THREE.MeshStandardMaterial({ color: i % 3 ? '#d0a060' : '#8a6338', roughness: 1 })); F.group.add(m); return m; });
  // the wood gives a little more at each blow: dark cracks round the place it strikes
  const scars = Array.from({ length: 13 }, (_, i) => { const a = i * 2.4 + 0.5 * rand01(sn, 'sc', i), l = 0.35 + 0.5 * rand01(sn, 'sl', i), m = new THREE.Mesh(boxGeo(0.035, l, 0.02).translate(0, l / 2 + 0.06, 0), new THREE.MeshStandardMaterial({ color: '#160d07', roughness: 1 })); m.rotation.z = a; m.position.set(0, 1.0, 0); F.group.add(m); return m; });
  const labels = [], CUT = 0.45, IN = 0.45, OUT = 0.59, HITS = [0.385, 0.485, 0.55, 0.65], BACK = [0.27, 0.335], /* (they stop, swing it back, and in) */ SNAP = HITS[3], RUN = 0.76, CHEER = 0.84; // (it breaks as the voice says so)
  const jar = (u, c) => { for (const h of HITS) { const s = (u - h) * 11; /* (seconds, near enough) */ if (s < 0 || s > 0.5) continue; const k = 0.09 * Math.exp(-s * 8) * Math.cos(s * 48); c.pos.y += k; c.look.y -= 0.7 * k; } return c; };
  return {
    group: F.group, labels, banner: null, phase: 0.72,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < CUT ? 'An army at the gates' : (t - t0) / (t1 - t0) < SNAP + 0.02 ? 'Hold the gate!' : 'The gate holds!'),
    focus: W(0, 1.5, -6), quietTown: true, // (nobody walks through the battle)
    // from the gate: the army, the ram coming at us; inside, the guards' faces; outside again, the ram in two and all of them off
    // (each blow shakes the picture itself: 2026-12-27, the critic felt no blow)
    cam: (u) => jar(u, u >= CHEER ? { pos: W(0.9 - 2 * (u - CHEER), 1.9, 8.0), look: W(0.0, 1.35, 0.9), fov: 52 } /* (and those who held it) */ : u < CUT ? { pos: W(2.9 + 2.3 * ease(span(u, 0.16, 0.36)), 1.55 + 0.4 * ease(span(u, 0.16, 0.36)), -1.3 - 3.5 * ease(span(u, 0.16, 0.36))), look: W(-0.05, 1.0 + 0.15 * ease(span(u, 0.16, 0.36)), -7 + 5.25 * ease(span(u, 0.16, 0.36))), fov: 53 } /* (the blow itself in the picture: the ram's head and the gate) */
      : u < IN ? { pos: W(6.4 - 2.4 * (u - CUT), 1.7, -2.5), look: W(0, 1.15, -1.4), fov: 52 }
      : u < OUT ? { pos: W(1.9 - 1.6 * (u - IN), 1.85, 7.7 - 1.6 * (u - IN)), look: W(0.0, 1.3, 0.8), fov: 52 }
        : { pos: W(6.1 - 1.6 * ease(span(u, 0.8, 1)), 2.3 + 1.1 * ease(span(u, 0.8, 1)), -6.0 + 4.3 * ease(span(u, 0.8, 1))), look: W(0, 1.0 - 0.35 * ease(span(u, 0.8, 1)), -2.3 - 3.8 * ease(span(u, 0.8, 1))), fov: 52 }), // (from the side: the ram, the gate and the break in one picture)
    update(t, t0, t1) {
      if (!on(t, t0, t1)) { outside.intensity = inside.intensity = 0; return; }
      const u = clamp01((t - t0) / (t1 - t0)), D = t1 - t0, inn = u >= IN && u < OUT, win = u >= CHEER;
      labels.length = 0; const flee = ease(span(u, RUN, RUN + 0.05)); outside.position.z = -4.4 - 4 * flee; outside.intensity = inn || win ? 0 : u < CUT ? 46 - 14 * span(u, 0.16, 0.3) : 32 + 28 * flee; inside.intensity = inn || win ? 21 : 0;
      const since = Math.min(...HITS.map((h) => (u >= h ? (u - h) * D : 9))), kick = Math.exp(-since * 5), jolt = since < 0.16 ? 1 : Math.exp(-(since - 0.16) * 3); // (seconds since the last blow)
      const burst = inn ? Math.exp(-Math.max(0, since - 0.12) * 5) : 0; gate.set(inn ? 0.17 * burst : 0.3 * kick, (inn ? 3.4 : 6) * kick, t); crack.visible = inn && burst > 0.06; crack.scale.x = 5 * burst; /* (shut again: no light) */
      // the ram: at a run to the gate, back and in again for each blow; at the last it snaps
      const snap = u > SNAP, sw = Math.max(...HITS.map((h) => (u <= h ? span(u, h - 0.045, h) ** 2 : 1 - ease(span(u, h + 0.006, h + 0.062)))));
      const tip = u < HITS[0] ? (u < BACK[0] ? -7.6 + 6.3 * span(u, 0, BACK[0]) ** 1.1 : u < BACK[1] ? -1.3 - 0.85 * ease(span(u, BACK[0], BACK[1])) : -2.15 + 1.85 * span(u, BACK[1], HITS[0]) ** 2) : snap ? -0.3 - 0.6 * Math.min(1, since * 3) : (inn ? -0.3 + 1.05 * Math.exp(-Math.max(0, since - 0.12) * 5) : -0.3) - 2.1 * (1 - sw) /* (inside only while the doors stand open) */, run = u < BACK[0], bob = run ? 0.04 * Math.sin(t * 22) : 0, h = 0.98 + bob, broken = snap ? (u - SNAP) * D : 0, fall = Math.min(1, (broken / 0.55) ** 2), leap = ease(Math.min(1, broken / 0.4));
      const gy = F.ground(0, tip - 2);
      // whole: one straight trunk; broken: the middle jumps up, the halves part and come down on the ground
      const outer = Math.max(R, h - (h - R) * fall), mid = snap ? Math.max(R, h + 2.6 * broken - 7.5 * broken * broken) : h, part = 0.42 * Math.min(1, broken * 2.2);
      const down = (z) => lerp(gy, F.ground(0, z), fall) - 0.04 * fall; /* (each end on the ground where it lies) */
      lay(front, -1.25, V(0.1 * fall, down(tip) + outer, tip), V(-0.75 * fall, down(tip - 2.5) + mid, tip - 2.5 + part)); lay(back, -3.75, V(0.85 * fall, down(tip - 2.5) + mid, tip - 2.5 - part), V(-0.05 * fall, down(tip - 5) + outer, tip - 5));
      front.userData.jag.visible = back.userData.jag.visible = snap;
      crew.forEach(({ P, sx, z }, i) => {
        P.root.visible = !(sx > 0 && z > -2 && u >= OUT); /* (nobody before the place where it breaks) */ const go = Math.max(0, (u - RUN) * D - 0.16 * rand01(sn, 'cr', i)), zz = tip + z - 4.8 * go, x = sx * (0.52 + 0.75 * leap) + sx * 0.2 * go; at(P, x, zz, go > 0 ? Math.PI : snap ? -sx * 0.9 * leap : 0); if (snap && broken < 0.4) P.root.position.y += 0.22 * Math.sin(Math.PI * broken / 0.4); // (they jump clear of it)
        stride(P, run ? t * 12 + i : go > 0 ? go * 12 + i : t * 5, run ? 0.75 : go > 0 ? 0.9 : snap ? 0 : 0.25); P.body.rotation.x = run ? 0.16 : go > 0 ? 0.22 : snap ? -0.42 * leap * (1 - 0.6 * ease(span(broken, 0.6, 1.0))) : 0.08; /* (thrown back by it) */
        if (!snap) for (const [k, q] of [['r', 0.14], ['l', -0.14]]) reach(P, k, V(-sx * (0.52 - R) + q * 0.4, 0.98 + (h - 0.98) - 0.08, 0.3 + q)); // (hands under the trunk)
        else if (go > 0) { const sw2 = Math.sin(go * 12 + i); P.r.g.rotation.set(-0.35 + 1.1 * sw2, 0, 0.12); P.l.g.rotation.set(-0.35 - 1.1 * sw2, 0, -0.12); P.r.elbow?.rotation.set(-1.2, 0, 0); P.l.elbow?.rotation.set(-1.2, 0, 0); }
        else { const w = ease(span(broken, 0.45, 0.75)); for (const [k, q] of [['r', 1], ['l', -1]]) reach(P, k, V(q * lerp(0.72, 0.24, w), lerp(1.15, 1.5, w), lerp(0.3, 0.24, w))); } // (arms flung out, then hands to their faces: broken!)
      });
      army.forEach(({ P, x, z }, i) => { const go = Math.max(0, (u - RUN - 0.03) * D - 0.3 * rand01(sn, 'go', i)); at(P, x, z - 4.6 * go, go > 0 ? Math.PI : 0); stride(P, go > 0 ? go * 11 + i : 0, go > 0 ? 0.8 : 0); P.r.g.rotation.set(go > 0 ? -0.8 : -0.9 - 0.55 * Math.max(0, Math.sin(t * 7)), 0, 0); });
      // the guards: thrown a step forward by each blow, and back against the doors, heels in the ground
      guards.forEach(({ P }, i) => {
        // their backs flat on the wood, palms behind them, heels in the stones; at each blow all are thrown forward, and heave it shut again
        const s = i - (guards.length - 1) / 2, x = s * 1.2, j = jolt * (1 - 0.15 * (i % 2)), w = Math.sin(t * 7 + i * 1.7); P.root.visible = inn || win; if (win) { const q = Math.max(0, Math.sin(t * 9 + i * 1.3)); at(P, x, 1.05 + 0.2 * (i % 2), 0.25 * s); P.root.position.y += 0.22 * q; P.body.rotation.set(-0.08, 0, 0); nod(P, -0.15); for (const n of [0, 1]) legPose(P, n, 0.25 * q, 0.5 * q); P.root.updateWorldMatrix(true, true); for (const [k, m] of [['r', 1], ['l', -1]]) reach(P, k, V(m * 0.36, 1.95 + 0.06 * Math.sin(t * 13 + m), 0.1)); return; } /* (arms in the air: it held) */
        const z = 0.66 + 0.95 * j; at(P, x, z, 0.12 * s); P.root.position.y += 0.2 * Math.max(0, Math.sin(Math.min(Math.PI, since * 9))) * (since < 0.4 ? 1 : 0) - 0.06 * (1 - j); P.body.rotation.set(-0.2 * (1 - j) + 0.42 * j + 0.02 * w, 0, 0.05 * w); nod(P, 0.12 - 0.2 * j);
        legPose(P, 0, (-0.62 + 0.1 * w) * (1 - j) - 0.7 * j, 0.25 + 0.3 * j); legPose(P, 1, (-0.38 - 0.1 * w) * (1 - j) + 0.5 * j, 0.15 + 0.3 * j);
        P.root.updateWorldMatrix(true, true); for (const [k, q] of [['r', 1], ['l', -1]]) reach(P, k, V(q * 0.48, 1.02 + 0.03 * w * q, -0.08).lerp(V(q * 0.5, 1.3, 0.34), 0.75 * j));
      });
      const blows = HITS.filter((h) => u >= h).length; scars.forEach((m, i) => { m.visible = false; });
      // dust and splinters off the doors at each blow
      dust.forEach((m, i) => { const q = since - 0.12 * rand01(sn, 'dq', i), x = -2.2 + 4.4 * rand01(sn, 'dx', i), sd = inn ? 1 : -1; m.visible = q > 0 && q < 0.9 && (!inn || i % 4 === 0); if (!m.visible) return; if (!inn && (!snap || i % 2)) { const a = i * 2.4 + 1.3 * blows, s = 0.12 + (0.3 + 2.9 * rand01(sn, 'dz', i)) * q; /* (not a ring) */ m.position.set(Math.cos(a) * s, Math.max(0.03, 1.0 + 0.12 * Math.sin(a) + (0.4 + 2.4 * rand01(sn, 'dw', i)) * q - 7.5 * q * q), -0.3 - (0.3 + 1.6 * rand01(sn, 'dt', i)) * q); } /* (off the place it strikes) */ else m.position.set(x + 0.4 * q * Math.sin(i), Math.max(0.05, 2.0 + 0.8 * rand01(sn, 'dy', i) + 0.3 * q - 6 * q * q), sd * (0.35 + (0.5 + rand01(sn, 'dz', i)) * q)); if (snap && !inn && i % 2 === 0) m.position.set(1.6 * (rand01(sn, 'dx', i) - 0.5) * q * 2, gy + Math.max(0.03, h + (1 + 2.2 * rand01(sn, 'dy', i)) * q - 4.9 * q * q), tip - 2.5 + 2.4 * (rand01(sn, 'dz', i) - 0.5) * q); m.rotation.set(q * 9 + i, i, q * 7); });
      if (inn || win) labels.push(...guards.map((g, i) => { g.tag.sub = win ? 'It held!' : 'Holding the gate'; g.tag.h = (i % 2 ? 2.42 : 2.1) + (win ? 0.25 : 0); return g.tag; }));
      follow(labels);
    },
  };
}
