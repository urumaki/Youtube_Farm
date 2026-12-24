// Two one-shot stories at the Second Wall's gate (owner 2026-12-14, the owner's pick of Claude's ideas; the raid's gate
// frame, raid.js `gateFrame`: x along the wall, z into the town, the gate at the origin; src/sim/stories.js, `draft`):
//  - sleepyguard: night, a torch by the gate; a named guard on watch sits down against the wall and nods off, snoring; the
//    named sergeant comes up from the town with a bucket and empties it over his head; he leaps up, dripping: double watch.
//  - siege: dusk, an army camped before the gate (tents, black and green banners, ranks of soldiers with nobody's names);
//    a volley of arrows; the named guards in the gateway raise their shields, arrows thud into them, one guard is hit in the
//    shoulder and pulled back by the others; "Hold the gate!".
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo, particles } from '../work.js';
import { person, stride, legPose, castTag, ease, clamp01, castPerson, flameMaterial, flicker } from './common.js';
import { gateFrame } from './raid.js';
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
  const spear = toolGeo('spear', M); G.r.hand.add(spear);
  const bucket = toolGeo('bucket', M); S.r.hand.add(bucket);
  // a torch on a post by the gate
  const post = new THREE.Mesh(cylGeo(0.05, 0.05, 2.2, 6).translate(0, 1.1, 0), M.woodDark); post.position.set(1.5, F.ground(1.5, 0.7), 0.7); F.group.add(post);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 8).translate(0, 0.19, 0), flameMaterial('#ffb347')); flame.position.set(1.5, F.ground(1.5, 0.7) + 2.2, 0.7); F.group.add(flame);
  const light = new THREE.PointLight('#ffb066', 0, 14, 1.5); light.position.set(1.7, F.ground(1.5, 0.7) + 2.5, 1.6); F.group.add(light);
  // the crate he slides down against
  const crate = new THREE.Mesh(boxGeo(0.95, 0.95, 0.6), M.wood); crate.position.set(2.5, F.ground(2.5, 0.42) + 0.47, 0.42); crate.castShadow = true; F.group.add(crate);
  const NW = 40, water = particles(NW, '#9fc7e6', 0.09, false); F.group.add(water);
  const gTag = { ...castTag(gC, 'On watch'), P: G }, sTag = { ...castTag(sC, 'Sergeant'), P: S };
  const labels = [];
  const SIT = 0.06, SLEEP = 0.16, COME = [0.4, 0.66], POUR = 0.7, JUMP = 0.75;
  return {
    group: F.group, labels, banner: null, phase: 1,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < POUR ? 'Asleep on watch...' : 'Double watch for a week!'),
    focus: W(2.6, 1.0, 1.6),
    cam: (u) => ({ pos: W(1.7 + 0.2 * u, 1.7, 6.4 - 0.7 * u), look: W(2.9, 1.0, 1.1), fov: 48 }),
    update(t, t0, t1) {
      if (!on(t, t0, t1)) { light.intensity = 0; return; }
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      flicker(flame, t, 1);
      light.intensity = 9 * (1 + 0.1 * Math.sin(t * 13));
      // the guard: standing, slides down to sit against the wall, head on his chest; up with a leap at the water
      const sit = span(u, SIT, SLEEP) * (1 - span(u, JUMP, JUMP + 0.04));
      at(G, 2.5, 1.0, 0);
      stride(G, 0, 0);
      legPose(G, 0, -1.5 * sit, 0.2 * sit); legPose(G, 1, -1.5 * sit, 0.2 * sit);
      G.root.position.y -= 0.62 * sit;
      G.root.position.y += u > JUMP ? 0.25 * Math.max(0, Math.sin((u - JUMP) * 30)) : 0;
      G.body.rotation.x = u > SLEEP && u < JUMP ? 0.45 + 0.04 * Math.sin(t * 1.6) : 0;
      G.r.g.rotation.set(sit > 0.5 ? -0.3 : -0.5, 0, 0); G.l.g.rotation.set(u > JUMP ? -2.6 : -0.2, 0, 0.3);
      // the sergeant: up from the town, the bucket raised, tipped over the sleeper's head
      const come = ease(span(u, COME[0], COME[1]));
      at(S, 6.6 - 3.1 * come, 4.4 - 3.2 * come, come < 1 ? -2.34 : -1.75); // up from the right, to the sleeper's side: he never hides him
      stride(S, come > 0 && come < 1 ? t * 6 : 0, come > 0 && come < 1 ? 0.4 : 0);
      const tip = span(u, COME[1], POUR);
      S.r.g.rotation.set(-1.0 - 1.6 * tip, 0, 0); S.l.g.rotation.set(u > JUMP ? -1.5 : -0.2, 0, 0); // then a finger in his face
      bucket.rotation.x = 2.2 * tip;
      const wp = water.geometry.attributes.position, f = span(u, POUR - 0.04, POUR + 0.05);
      for (let i = 0; i < NW; i++) { const a = i * 2.4, r = 0.05 + (i % 5) * 0.05; const y = 2.0 - 1.6 * ((f + (i % 7) / 14) % 1); wp.setXYZ(i, f > 0 && f < 1 ? 2.6 + Math.cos(a) * r : 0, f > 0 && f < 1 ? F.ground(2.5, 1) + y : -999, 1.2 + Math.sin(a) * r); }
      wp.needsUpdate = true;
      gTag.sub = u > JUMP ? 'Wide awake now!' : u > SLEEP ? 'Zzz...' : 'On watch';
      labels.push(gTag, ...(come > 0.2 ? [sTag] : []));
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
    shield.add(new THREE.Mesh(boxGeo(0.66, 0.05, 0.92), M.woodDark), new THREE.Mesh(boxGeo(0.58, 0.05, 0.84).translate(0, -0.012, 0), paint), new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8).scale(1, 0.6, 1).translate(0, -0.04, 0), M.iron));
    for (const m of shield.children) m.castShadow = true;
    F.group.add(P.root);
    return { P, shield, tag: { ...castTag(c), P }, i, stuck: [] };
  });
  // the arrows: a volley in the air, then stuck in the shields (and one in a guard's shoulder)
  const arrowGeo = cylGeo(0.012, 0.012, 0.7, 4).rotateX(Math.PI / 2);
  const NA = 24, arrows = Array.from({ length: NA }, (_, i) => { const a = new THREE.Mesh(arrowGeo, M.woodDark); F.group.add(a); return { a, i, x0: -7 + rand01(sn, 'ar', i) * 14, x1: -1.6 + rand01(sn, 'ar', i, 1) * 3.2, z1: -0.2 + rand01(sn, 'ar', i, 2) * 2 }; });
  guards.forEach((g) => { for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(arrowGeo, M.woodDark); s.position.set(-0.18 + k * 0.17, -0.32, 0.2 - 0.22 * ((k * 2) % 3)); s.rotation.set(Math.PI / 2 - 0.35 + 0.12 * k, 0, 0.1 * k); g.shield.add(s); s.visible = false; g.stuck.push(s); } });
  const hit = new THREE.Mesh(arrowGeo, M.woodDark);
  const labels = [];
  const CUT = 0.36, VOLLEY = [0.3, 0.52], HIT = 0.5, DRAG = 0.6;
  const wounded = guards[1] || guards[0];
  if (wounded) { hit.position.set(0.15, 0.95, 0.25); hit.rotation.set(-0.5, 0.3, 0); wounded.P.body.add(hit); hit.visible = false; }
  return {
    group: F.group, labels, banner: null, phase: 0.8,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < VOLLEY[0] ? 'An army at the gates' : 'Hold the gate!'),
    focus: W(0, 1.5, -10),
    // first over the guards' shoulders to the army in the field, then (as the arrows fly) from the field to the guards' faces
    cam: (u) => (u < CUT ? { pos: W(1.6 - 0.8 * u, 3.0, 4.6 - 1.5 * u), look: W(-0.4, 1.3, -12), fov: 46 }
      : { pos: W(2.4 - 0.8 * u, 1.9, -8.7 + 0.8 * u), look: W(0.1, 1.35, -0.6), fov: 48 }),
    update(t, t0, t1) {
      if (!on(t, t0, t1)) { torch.intensity = 0; return; }
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      torch.intensity = u < CUT ? 0 : 16;
      // the archers draw and loose; the spearmen stamp
      army.forEach(({ P, r }, i) => {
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
        const s = i - (guards.length - 1) / 2;
        let z = -0.8, yaw = Math.PI;
        if (P === wounded?.P && u > DRAG) z = -0.8 + 3 * ease(span(u, DRAG, DRAG + 0.25));
        at(P, s * 0.95, z, yaw);
        stride(P, 0, 0);
        const up = span(u, VOLLEY[0] - 0.08, VOLLEY[0]);
        P.l.g.rotation.set(-1.0 - 0.85 * up, 0, 0.12); // low, then up before the face, tilted to the sky
        P.r.g.rotation.set(-0.5, 0, 0);
        stuck.forEach((a, k) => { a.visible = u > HIT - 0.04 + k * 0.01; });
        if (P === wounded?.P) { const h = u > HIT; P.body.rotation.x = h ? -0.25 : 0; P.r.g.rotation.set(h ? -1.0 : -0.5, 0, h ? 0.6 : 0); }
      });
      if (wounded) { hit.visible = u > HIT; wounded.tag.sub = u > HIT ? 'Hit in the shoulder!' : 'Guard'; }
      labels.push(...guards.map((g) => g.tag));
      follow(labels);
    },
  };
}
