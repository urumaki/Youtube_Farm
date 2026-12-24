// Two one-shot stories at the Second Wall's gate (owner 2026-12-14, the owner's pick of Claude's ideas; the raid's gate
// frame, raid.js `gateFrame`: x along the wall, z into the town, the gate at the origin; src/sim/stories.js, `draft`):
//  - sleepyguard: night, a torch by the gate; a named guard on watch sleeps sitting against a crate, snoring (great Zs go up); the
//    named sergeant comes up from the town with a bucket and empties it over his head; he leaps up, dripping: double watch.
//  - siege: dusk, an army camped before the gate (tents, black and green banners, ranks of soldiers with nobody's names);
//    a volley of arrows; the named guards before the shut doors raise their shields, arrows thud into them, one guard is hit in
//    the shoulder and sits down against the gate; "Hold the gate!"; the army turns and runs.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo, particles } from '../work.js';
import { person, stride, legPose, castTag, ease, clamp01, castPerson, flameMaterial, flicker } from './common.js';
import { gateFrame, doors } from './raid.js';
import { rand01 } from '../../../sim/prng.js';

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
  const G = castPerson(M, JOBS.guard.color, gC), S = castPerson(M, JOBS.guard.color, sC);
  F.group.add(G.root, S.root);
  const spear = toolGeo('spear', M); spear.position.set(1.93, F.ground(1.93, 0.5) + 0.95, 0.45); spear.rotation.set(-0.12, 0, -0.1); F.group.add(spear); // (left against the crate)
  const bucket = toolGeo('bucket', M); S.r.hand.add(bucket);
  // a torch on a post by the gate
  const post = new THREE.Mesh(cylGeo(0.05, 0.05, 2.2, 6).translate(0, 1.1, 0), M.woodDark); post.position.set(1.5, F.ground(1.5, 0.7), 0.7); F.group.add(post);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 8).translate(0, 0.19, 0), flameMaterial('#ffb347')); flame.position.set(1.5, F.ground(1.5, 0.7) + 2.2, 0.7); F.group.add(flame);
  const light = new THREE.PointLight('#ffb066', 0, 14, 1.5); light.position.set(1.7, F.ground(1.5, 0.7) + 2.5, 1.6); F.group.add(light);
  // the crate he slides down against
  const crate = new THREE.Mesh(boxGeo(0.95, 0.95, 0.6), M.wood); crate.position.set(2.5, F.ground(2.5, 0.42) + 0.47, 0.42); crate.castShadow = true; F.group.add(crate);
  // the water: a thick stream out of the bucket, the splash on the helmet, a puddle; drops off him afterwards
  const blue = new THREE.MeshStandardMaterial({ color: '#9fd0ea', roughness: 0.1, emissive: '#3a6f8f', emissiveIntensity: 0.55, transparent: true, opacity: 0.85 });
  const stream = new THREE.Mesh(cylGeo(0.13, 0.2, 1, 12).translate(0, 0.5, 0), blue), crown = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 22).rotateX(Math.PI / 2), blue), puddle = new THREE.Mesh(new THREE.CircleGeometry(0.75, 26).rotateX(-Math.PI / 2), blue); F.group.add(stream, crown, puddle);
  const NW = 60, drops = Array.from({ length: NW }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.035 + 0.03 * rand01(5, 'sg', i), 8, 6), blue); F.group.add(m); return m; });
  // the snores
  const ivory = new THREE.MeshBasicMaterial({ color: '#a89c78', transparent: true }), zs = Array.from({ length: 3 }, () => { const g = new THREE.Group(), m = ivory.clone(), bar = (x, y, w, r) => { const b = new THREE.Mesh(boxGeo(w, 0.07, 0.04), m); b.position.set(x, y, 0); b.rotation.z = r; g.add(b); }; bar(0, 0.17, 0.36, 0); bar(0, -0.17, 0.36, 0); bar(0, 0, 0.44, 0.82); g.userData.m = m; F.group.add(g); return g; });
  const gTag = { ...castTag(gC, 'On watch'), P: G }, sTag = { ...castTag(sC, 'Sergeant'), P: S };
  const labels = [];
  const COME = [0.24, 0.5], RAISE = 0.58, POUR = 0.6, JUMP = 0.68;
  return {
    group: F.group, labels, banner: null, phase: 1,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < JUMP + 0.05 ? 'Asleep on watch...' : 'Double watch for a week!'),
    focus: W(2.6, 1.0, 1.6),
    cam: (u) => ({ pos: W(2.2 + 0.25 * u, 1.25 + 0.2 * ease(span(u, 0.3, 0.6)), 6.0 - 0.25 * u), look: W(2.75 + 0.2 * ease(span(u, 0.25, 0.5)), 0.95 + 0.3 * ease(span(u, 0.3, 0.6)), 1.0), fov: 48 }),
    update(t, t0, t1) {
      if (!on(t, t0, t1)) { light.intensity = 0; return; }
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      flicker(flame, t, 1);
      light.intensity = 9 * (1 + 0.1 * Math.sin(t * 13));
      // the guard: asleep from the first frame, the head going down and up with each snore; up with a leap at the water, then shivers
      const T = t - t0, D = t1 - t0, sit = 1 - ease(span(u, JUMP, JUMP + 0.04)), since = (u - JUMP) * D, wet = u > JUMP;
      at(G, 2.5, 1.0, 0);
      stride(G, 0, 0);
      legPose(G, 0, -1.5 * sit, 0.2 * sit); legPose(G, 1, -1.5 * sit, 0.2 * sit);
      G.root.position.y += -0.62 * sit + (wet ? 0.45 * Math.max(0, Math.sin(Math.min(Math.PI, since * 6))) : 0);
      const breath = Math.sin(T * 2.6), up = wet ? Math.max(0, 1 - Math.max(0, since - 0.9) / 0.4) : 0, cold = wet && since > 1 ? 1 : 0;
      G.body.rotation.x = wet ? -0.12 * up : 0.12 + 0.1 * breath; G.body.rotation.z = wet ? 0.05 * Math.sin(t * 34) * cold : 0.1 + 0.05 * breath;
      G.r.g.rotation.set(wet ? -2.75 * up - 0.9 * (1 - up) : -0.35, 0, wet ? 0.5 * up + 0.35 * (1 - up) : -0.1); G.l.g.rotation.set(wet ? -2.75 * up - 0.9 * (1 - up) : -0.3, 0, wet ? -0.5 * up - 0.35 * (1 - up) : 0.15);
      zs.forEach((z, i) => { const q = (T * 0.42 + i / 3) % 1; z.visible = u < POUR; z.position.set(2.75 + 0.75 * q + 0.09 * Math.sin(q * 9), F.ground(2.5, 1) + 1.15 + 1.25 * q, 1.35); z.scale.setScalar(0.4 + 0.55 * q); z.rotation.z = 0.25 * Math.sin(q * 7 + i); z.userData.m.opacity = Math.min(1, q * 6) * Math.min(1, (1 - q) * 3); });
      // the sergeant: up from the right on tiptoe, the bucket raised over the helmet and tipped; then down, and a finger in his face
      const come = ease(span(u, COME[0], COME[1])), raise = ease(span(u, COME[1], RAISE)), tip = ease(span(u, POUR - 0.02, POUR + 0.04)), down = ease(span(u, JUMP + 0.06, JUMP + 0.13));
      at(S, 6.4 - 3.02 * come, 3.6 - 2.5 * come, -2.27 + 0.82 * ease(span(u, COME[1] - 0.05, COME[1] + 0.03)));
      stride(S, come > 0 && come < 1 ? t * 7 : 0, come > 0 && come < 1 ? 0.35 : 0);
      S.r.g.rotation.set(-0.5 - 1.75 * raise + 1.9 * down, 0, 0); S.l.g.rotation.set(-1.25 * down, 0, 0.22 * Math.sin(t * 11) * down);
      bucket.rotation.x = (0.5 + 1.75 * raise) * (1 - down) + 1.9 * tip * (1 - down);
      // the water
      const g0 = F.ground(2.5, 1.0), w = (u - POUR) * D, HEAD = V(2.5, g0 + 0.95, 1.08); F.group.updateMatrixWorld(true); const lip = F.group.worldToLocal(bucket.getWorldPosition(V(0, 0, 0)));
      const flow = w > 0 && u < JUMP; stream.visible = flow; if (flow) { const f0 = Math.min(1, w / 0.18), to = lip.clone().lerp(HEAD, f0), d = lip.clone().sub(to), l = Math.max(0.05, d.length()); stream.position.copy(to); stream.scale.set(1, l, 1); stream.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
      const land = w - 0.18; crown.visible = land > 0 && flow; crown.position.copy(HEAD).add(V(0, 0.05, 0)); crown.scale.set(1 + 0.25 * Math.sin(t * 40), 1, 1 + 0.25 * Math.cos(t * 37));
      puddle.visible = land > 0; puddle.position.set(2.55, g0 + 0.03, 1.35); puddle.scale.setScalar(Math.min(1, 0.2 + Math.max(0, land)));
      drops.forEach((m, i) => { const fast = i < 44, cyc = 0.7, q = fast ? land - (i / 44) * 0.75 : ((T * 1.4 + i / 16) % 1) * 0.6; m.visible = fast ? q > 0 && q < cyc : wet && since > 0.3; if (!m.visible) return; const a2 = i * 2.4, sp = fast ? 1.1 + 1.1 * rand01(6, 'sg', i) : 0.2; const y0 = fast ? 1.0 : 1.35 - 0.5 * rand01(7, 'sg', i), y = y0 + (fast ? 1.9 : 0) * q - 4.9 * q * q; m.position.set(2.5 + Math.cos(a2) * (0.2 + sp * q), g0 + Math.max(0.03, y), 1.05 + Math.sin(a2) * (0.2 + sp * q)); });
      gTag.sub = wet ? 'Wide awake now!' : 'Zzz...';
      labels.push(gTag, ...(come > 0.45 ? [sTag] : []));
      follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the siege
export function buildSiege(args) {
  const { story, M, seed } = args;
  if (!args.story.gate) return null;
  const { F, at, follow, on, W } = setUp(args);
  const sn = Number(seed || 1);
  // the enemy's camp in the field before the gate: tents, banners, ranks of soldiers
  const green = new THREE.MeshStandardMaterial({ color: '#24402a', roughness: 0.9 }), black = new THREE.MeshStandardMaterial({ color: '#16181a', roughness: 0.9, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const x = -16 + i * 4 + rand01(sn, 'st', i) * 1.5, z = -34 - rand01(sn, 'st', i, 1) * 8;
    const tent = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.4, 6).translate(0, 1.2, 0), i % 2 ? green : new THREE.MeshStandardMaterial({ color: '#d9cfb8', roughness: 0.9 }));
    tent.position.set(x, F.ground(x, z), z); F.group.add(tent);
    if (i % 3 === 0) { const pole = new THREE.Mesh(cylGeo(0.04, 0.04, 4, 5).translate(0, 2, 0), M.woodDark); pole.position.set(x + 2, F.ground(x + 2, z), z); F.group.add(pole); const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7).translate(0.5, 3.6, 0), black); pole.add(flag); }
  }
  const army = [];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) {
    const P = person(M, r === 0 ? '#16181a' : '#24402a');
    const x = -8 + k * 2.2 + (r % 2) * 1.1, z = -11 - r * 1.8;
    at(P, x, z, 0);
    if (r === 0) { const b = toolGeo('bow', M); P.l.hand.add(b); }
    else { const s = toolGeo('spear', M); P.r.hand.add(s); }
    F.group.add(P.root);
    army.push({ P, r, k });
  }
  // the named guards in the gateway, shields up
  const paint = new THREE.MeshStandardMaterial({ color: '#c79a2e', roughness: 0.7 });
  const torch = new THREE.PointLight('#ffb878', 0, 16, 1.3); torch.position.set(1.4, 3.4, -4.2); F.group.add(torch); // (the gate's torches, on the guards' faces)
  const guards = (story.guards || []).slice(0, 4).map((c, i) => {
    const P = castPerson(M, JOBS.guard.color, c);
    const shield = new THREE.Group(); shield.position.set(-0.12, -0.1, 0.12); P.l.hand.add(shield); // (the arm held forward: the hand's y points at the enemy, its z up)
    shield.add(new THREE.Mesh(boxGeo(0.6, 0.05, 0.74), M.woodDark), new THREE.Mesh(boxGeo(0.52, 0.05, 0.66).translate(0, -0.012, 0), paint), new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8).scale(1, 0.6, 1).translate(0, -0.04, 0), M.iron));
    for (const m of shield.children) m.castShadow = true;
    F.group.add(P.root);
    return { P, shield, tag: { ...castTag(c), P }, i, stuck: [] };
  });
  // the arrows: a volley in the air, then stuck in the shields (and one in a guard's shoulder)
  const shaft = cylGeo(0.02, 0.02, 0.75, 6).rotateX(Math.PI / 2), feather = boxGeo(0.012, 0.13, 0.2).translate(0, 0, -0.3), pale = new THREE.MeshStandardMaterial({ color: '#c9a25e', roughness: 0.8 }), white = new THREE.MeshStandardMaterial({ color: '#e9e2d0', roughness: 0.9 });
  const newArrow = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(shaft, pale)); for (const q of [0, Math.PI / 2]) { const m = new THREE.Mesh(feather, white); m.rotation.z = q; g.add(m); } for (const m of g.children) m.castShadow = true; return g; }; // (flies along +z, its feathers behind)
  const gate = doors(M); F.group.add(gate.group); gate.set(0);
  const NA = 24, arrows = Array.from({ length: NA }, (_, i) => { const a = newArrow(); F.group.add(a); return { a, i, x0: -7 + rand01(sn, 'ar', i) * 14, x1: -1.6 + rand01(sn, 'ar', i, 1) * 3.2, z1: -0.2 + rand01(sn, 'ar', i, 2) * 2 }; });
  guards.forEach((g) => { for (let k = 0; k < 3; k++) { const s = newArrow(); s.position.set(-0.17 + k * 0.16, -0.3, 0.16 - 0.17 * ((k * 2) % 3)); s.rotation.set(-Math.PI / 2 - 0.3 + 0.12 * k, 0, 0.1 * k); g.shield.add(s); s.visible = false; g.stuck.push(s); } });
  const hit = newArrow();
  const labels = [];
  const CUT = 0.36, VOLLEY = [0.3, 0.52], HIT = 0.5, FALL = 0.6, BACK = 0.8;
  const wounded = guards[1] || guards[0];
  if (wounded) { hit.position.set(-0.24, 0.8, 0.4); hit.rotation.set(0.35, Math.PI + 0.25, 0); wounded.P.body.add(hit); hit.visible = false; }
  return {
    group: F.group, labels, banner: null, phase: 0.8,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < VOLLEY[0] ? 'An army at the gates' : (t - t0) / (t1 - t0) < BACK + 0.03 ? 'Hold the gate!' : 'The gate holds!'),
    focus: W(0, 1.5, -10),
    // first over the heads of the army to the shut gate and the few guards before it, then (as the arrows fly) the guards' faces, then the army runs
    cam: (u) => (u < CUT ? { pos: W(3.4 - 1.5 * u, 4.6 - 1.2 * u, -21.5 + 5 * u), look: W(0, 2.3, -2), fov: 46 }
      : u < BACK ? { pos: W(1.5 - 0.6 * (u - CUT), 1.85, -7.5 + 1.3 * (u - CUT)), look: W(0, 1.15, -1), fov: 46 }
        : { pos: W(2.6, 3.9, -20.5 - 3 * (u - BACK)), look: W(0, 2.0, -2), fov: 46 }),
    update(t, t0, t1) {
      if (!on(t, t0, t1)) { torch.intensity = 0; return; }
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      torch.intensity = u < CUT ? 10 : 9;
      // the archers draw and loose; the spearmen stamp
      const run = Math.max(0, (u - BACK - 0.01) * (t1 - t0));
      army.forEach(({ P, r, k }, i) => {
        const go = Math.max(0, run - 0.25 * rand01(sn, 'go', i)), x = -8 + k * 2.2 + (r % 2) * 1.1; at(P, x, -11 - r * 1.8 - 4.6 * go, go > 0 ? Math.PI : 0); stride(P, go * 11 + i, go > 0 ? 0.8 : 0);
        if (r === 0) { const draw = span(u, 0.18, 0.28) * (1 - span(u, VOLLEY[0], VOLLEY[0] + 0.03)); P.l.g.rotation.set(-1.6 - 0.3 * draw, 0, 0); P.r.g.rotation.set(-1.6, 0, -0.6 * draw); }
        else { P.r.g.rotation.set(-0.5 + 0.1 * Math.sin(t * 4 + i), 0, 0); }
      });
      // the arrows fly in an arc from the archers' line to the gateway
      arrows.forEach(({ a, i, x0, x1, z1 }) => {
        const f = span(u, VOLLEY[0] + (i % 6) * 0.01, VOLLEY[1] - (i % 4) * 0.01);
        a.visible = f > 0 && f < 1;
        if (!a.visible) return;
        const z = -11 + (z1 + 11) * f, x = x0 + (x1 - x0) * f, y = 2 + 7 * Math.sin(f * Math.PI) - 1.2 * f;
        a.position.set(x, F.ground(x, z) + y, z);
        const dz = (z1 + 11), dy = 7 * Math.PI * Math.cos(f * Math.PI);
        a.rotation.set(-Math.atan2(dy, dz), 0, 0);
      });
      // the guards: shields up over their heads at the volley, arrows stuck in them; one hit and pulled back
      guards.forEach(({ P, stuck, i }) => {
        const s = i - (guards.length - 1) / 2, mine = P === wounded?.P, h = mine && u > HIT, down = mine ? ease(span(u, FALL, FALL + 0.1)) : 0;
        at(P, s * 0.78, (i % 2 ? -1.75 : -1.2) + (mine ? 0.95 * down : 0), Math.PI);
        stride(P, 0, 0);
        const up = span(u, VOLLEY[0] - 0.08, VOLLEY[0]), jolt = Math.max(0, 1 - Math.abs(u - HIT) / 0.02) * 0.12;
        P.l.g.rotation.set(h ? -0.35 : -1.0 - 0.32 * up + jolt, 0, h ? -0.35 : 0.12); // (shield up to the chin: the faces are seen over it)
        P.r.g.rotation.set(-0.5, 0, 0);
        stuck.forEach((a, k) => { a.visible = u > HIT - 0.04 + k * 0.01 && !mine; });
        if (mine) { legPose(P, 0, -1.5 * down, 0.2 * down); legPose(P, 1, -1.5 * down, 0.2 * down); P.root.position.y -= 0.62 * down; P.body.rotation.x = h ? -0.22 + 0.1 * down : 0; }
      });
      if (wounded) { hit.visible = u > HIT; wounded.tag.sub = u > HIT ? 'Hit in the shoulder!' : 'Guard'; }
      if (u > CUT && u < BACK) labels.push(...guards.map((g) => g.tag));
      follow(labels);
    },
  };
}
