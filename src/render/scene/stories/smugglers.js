// The smugglers (owner 2026-11-23, src/sim/stories.js `smugglers`): two nights that take the whole video, one shot after
// another (timeline.js, SMUGGLER_SHOTS), at a harbour of its own east of the map (like the Crusade's country), at night and
// in the mist. Day 1 ('watch'): the harbour at midnight, the guards hidden behind barrels and crates, a boat with no lights
// glides out of the mist to the jetty, dark figures carry crates to the shed, a guard holds back a sneeze... and sneezes;
// the smugglers freeze and turn: "To be continued...". Day 2 ('chase'): the guards leap up, the smugglers drop the crates
// and run, the chase along the quay, the smugglers off the end of the jetty into the water one after another, fished out
// in a net at dawn by the fishermen, and the crates opened: the smuggled goods (story.cargo). Then the usual wide shot,
// goal and call to action. Smugglers have no names (outfits.js BANDIT); the guards wear theirs (story.guards). Nobody
// gets hurt: a splash and a cold bath.
// Frame: x along the quay, z toward the land (the water at z < 0), y up from the quay's deck.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { heightAt } from '../../../sim/world.js';
import { boxGeo, cylGeo } from '../kit.js';
import { BANDIT } from '../outfits.js';
import { particles, nod } from '../work.js';
import { person, stride, castTag, flameMaterial, flicker, ease, clamp01, apart } from './common.js';
import { NIGHT, nightLights } from './raid.js';
import { reach } from './masterpiece.js';
import { stepKey } from '../../../sim/stories.js';

export const SMUGGLER_SHOTS = {
  watch: [['harbor', 0, 4.5], ['hide', 4.5, 9], ['boat', 9, 14], ['unload', 14, 20], ['sneeze', 20, 30]],
  // owner 2026-12-21: the second time the guards play fishermen (WATCH2, CHASE2 below)
  watch2: [['quay', 0, 4.5], ['disguise', 4.5, 9.5], ['boat', 9.5, 13.5], ['help', 13.5, 20], ['armour', 20, 30]],
  chase2: [['reveal', 0, 4.5], ['tied', 4.5, 9], ['haul', 9, 13.5], ['hats', 13.5, 18.5], ['crates', 18.5, 23.5]],
  chase: [['caught', 0, 4], ['run', 4, 9], ['splash', 9, 13.5], ['net', 13.5, 18.5], ['crates', 18.5, 23.5]],
};
const X0 = 7000, Z0 = 0; // the set's place in the world
const JX = 6, JEND = -10; // the jetty: its x, how far out it goes
const SHED = new THREE.Vector3(-6, 0, 6.5); // the shed's door
const HIDE = new THREE.Vector3(-12, 0, 3); // the barrels the guards hide behind
const WATER = -1.3, DAWN_SEA = new THREE.Color('#5b87a0'), DAWN_WOOD = new THREE.Color('#6e4a2c');
const lerp = THREE.MathUtils.lerp;
const span = (u, a, b) => clamp01((u - a) / (b - a));

let SET = null;
/** The harbour, built once and shared by the shots (each shot's group takes it while on screen). */
function harbour(w, M, seed) {
  if (SET && SET.M === M && SET.seed === seed) return SET;
  // the deck stands above the land's own heights there, so the camera never meets the ground
  let top = -Infinity;
  for (let x = -40; x <= 40; x += 8) for (let z = -40; z <= 20; z += 8) top = Math.max(top, heightAt(w, X0 + x, Z0 + z));
  const y0 = top + 2;
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#16293a', roughness: 0.4, metalness: 0, specularIntensity: 0.09 }));
  water.position.set(0, WATER, -150);
  g.add(water);
  // the quay: a stone wall to the water, a deck of planks, the land behind
  add(boxGeo(60, 2, 1.2), M.stoneDark, 0, -1, 0.1);
  add(boxGeo(60, 0.25, 14), M.wood, 0, -0.12, 7.4);
  add(boxGeo(80, 1, 60), M.dirt, 0, -0.62, 44);
  // the jetty on posts
  add(boxGeo(2.2, 0.2, -JEND), M.wood, JX, -0.1, JEND / 2);
  for (let z = -1; z > JEND; z -= 2.2) for (const s of [-1, 1]) add(cylGeo(0.12, 0.14, 2.6, 6), M.woodDark, JX + s * 1.0, -1.2, z);
  // the shed
  add(boxGeo(7, 3.6, 5), M.timber || M.plaster, SHED.x, 1.8, SHED.z + 2.6);
  add(boxGeo(7.6, 0.25, 6).rotateZ(0), M.slate || M.roofRed, SHED.x, 3.75, SHED.z + 2.6);
  add(boxGeo(1.6, 2.4, 0.1), M.woodDark, SHED.x, 1.2, SHED.z + 0.08);
  // barrels and crates: the guards' hiding place, and stacks along the quay
  const barrel = cylGeo(0.42, 0.42, 1.0, 12);
  for (let i = 0; i < 6; i++) add(barrel, M.wood, HIDE.x - 1.5 + (i % 3) * 0.95, 0.5, HIDE.z - 1.2 + Math.floor(i / 3) * 0.9);
  for (let i = 0; i < 3; i++) add(barrel, M.wood, HIDE.x - 1.0 + i * 0.95, 1.5, HIDE.z - 0.75);
  for (let i = 0; i < 5; i++) add(boxGeo(0.9, 0.8, 0.9), M.woodDark, 12 + (i % 3) * 1.0, 0.4 + Math.floor(i / 3) * 0.8, 3 + (i % 2) * 0.3);
  // moored fishing boats, masts up
  for (const [x, z] of [[-18, -2.6], [-26, -2.6], [16, -2.6]]) {
    add(boxGeo(1.8, 0.7, 4.6), M.woodDark, x, WATER + 0.25, z, Math.PI / 2);
    add(cylGeo(0.07, 0.08, 5, 6), M.wood, x, WATER + 2.8, z);
  }
  // two lanterns on posts along the quay (warm pools of light in the mist)
  const lamps = [];
  for (const x of [-15, 9.5]) {
    add(cylGeo(0.08, 0.1, 3, 6), M.woodDark, x, 1.5, 1.2);
    const f = add(new THREE.ConeGeometry(0.1, 0.3, 8), flameMaterial('#ffb347'), x, 3.05, 1.2);
    const l = new THREE.PointLight('#ffb066', 0, 14, 1.6);
    l.position.set(x, 3.1, 1.2);
    g.add(l);
    lamps.push({ f, l });
  }
  // the smugglers' boat: dark, low, no light
  const boat = new THREE.Group();
  const bb = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; boat.add(o); return o; };
  const tar = new THREE.MeshStandardMaterial({ color: '#1a1512', roughness: 0.8 });
  bb(boxGeo(2.2, 0.9, 6.2), tar, 0, 0, 0);
  bb(boxGeo(1.6, 0.2, 5.4), M.woodDark, 0, 0.4, 0);
  bb(cylGeo(0.08, 0.09, 4.5, 6), M.woodDark, 0, 2.6, -0.5);
  bb(new THREE.PlaneGeometry(2.2, 2.6), new THREE.MeshStandardMaterial({ color: '#2d2a28', side: THREE.DoubleSide }), 0, 2.8, -0.45).rotation.y = Math.PI / 2;
  for (let i = 0; i < 4; i++) bb(boxGeo(0.7, 0.6, 0.7), M.woodDark, -0.45 + (i % 2) * 0.9, 0.75, -1.5 + Math.floor(i / 2) * 1.6);
  g.add(boat);
  const moon = nightLights(g, 1.7); // (the dark of midnight: a stronger moonlight keeps the people readable)
  // the moon over the sea: a rim of light on everybody and a path on the water (the critic, 2026-12-24: nearly black)
  const rim = new THREE.DirectionalLight('#a9c6ff', 1.0), disc = new THREE.Mesh(new THREE.CircleGeometry(5, 40), new THREE.MeshBasicMaterial({ color: '#e9efff', fog: false }));
  rim.position.set(-26, 24, -90); disc.position.set(-27, 27, -140); moon.add(disc); g.add(rim, rim.target);
  const splash = particles(90, '#cfe3ee', 0.13, false);
  g.add(splash);
  const dawn = new THREE.HemisphereLight('#ffe6cc', '#5a4a40', 0); g.add(dawn); // (the morning on the planks and the people)
  SET = { M, seed, g, y0, lamps, boat, moon, rim, splash, dawn, water };
  return SET;
}

/** The guards (named first) and the smugglers as rigs. */
function people(M, story, group) {
  const guards = (story.guards || []).slice(0, 4).map((c, i) => {
    const P = person(M, JOBS.guard.color);
    P.c = c || { name: null, job: 'guard' };
    P.i = i;
    group.add(P.root);
    return P;
  });
  const smugglers = Array.from({ length: story.smugglers || 4 }, (_, i) => {
    const P = person(M, BANDIT);
    P.i = i;
    const crate = new THREE.Mesh(boxGeo(0.6, 0.5, 0.5), M.woodDark);
    crate.castShadow = true;
    crate.position.set(0, 1.02, 0.46);
    P.root.add(crate);
    P.crate = crate;
    group.add(P.root);
    return P;
  });
  return { guards, smugglers };
}

function base(args) {
  const { story, M, w, seed } = args;
  const S = harbour(w, M, seed);
  const group = new THREE.Group();
  group.position.set(X0, S.y0, Z0);
  group.visible = false;
  const { guards, smugglers } = people(M, story, group);
  const toWorld = (x, y, z) => new THREE.Vector3(X0 + x, S.y0 + y, Z0 + z);
  const tags = guards.filter((P) => P.c?.name).map((P) => ({ P, ...castTag(P.c), pos: new THREE.Vector3() }));
  const tmp = new THREE.Vector3();
  const place = (ls) => { group.updateMatrixWorld(true); for (const l of ls) l.pos.copy(l.P.root.getWorldPosition(tmp)).setY(tmp.y + 2.3); };
  return { S, group, guards, smugglers, toWorld, tags, place, seed, sneezer: story.sneezer ?? 0, story, M };
}

/** The crate against the chest, a hand on each side. */
const carrying = (P) => { P.root.updateWorldMatrix(true, true); reach(P, 'r', new THREE.Vector3(0.33, 0.98, 0.46)); reach(P, 'l', new THREE.Vector3(-0.33, 0.98, 0.46)); };
const pose0 = (P) => { for (const e of [P.r.elbow, P.l.elbow]) if (e) { e.userData.rest ??= e.rotation.clone(); e.rotation.copy(e.userData.rest); } if (P.crate) P.crate.position.y = 1.02; P.body.rotation.set(0, 0, 0); for (const l of P.legs) l.rotation.set(0, 0, 0); P.r.g.rotation.set(0, 0, 0); P.l.g.rotation.set(0, 0, 0); P.root.rotation.set(0, 0, 0); };
const at = (P, x, z, dx, dz, y = 0) => { P.root.position.set(x, y, z); P.root.rotation.y = Math.atan2(dx, dz); };
/** Crouched behind the barrels (k 1) or standing (0). */
const crouch = (P, k) => { P.root.position.y -= 0.45 * k; P.body.rotation.x = 0.5 * k; for (const l of P.legs) l.rotation.x = -0.9 * k; };
/** Where the smugglers' boat is: gliding in out of the mist (k 0..1) to the end of the jetty. */
function boatAt(S, k, bob = 0) {
  S.boat.position.set(JX + 2.4, WATER + 0.35 + bob, lerp(-45, JEND + 1.5, ease(k)));
  S.boat.rotation.set(0, 0, 0.03 * Math.sin(bob * 20));
}
function splashAt(S, seed, x, z, age) {
  const arr = S.splash.geometry.attributes.position.array;
  for (let i = 0; i < 90; i++) {
    if (age < 0 || age > 1.1) { arr[i * 3 + 1] = -1e4; continue; }
    const a = rand01(seed, 'smsp', i) * 6.28, v = 0.6 + rand01(seed, 'smsp', i, 1) * 1.6;
    arr[i * 3] = x + Math.cos(a) * v * age;
    arr[i * 3 + 1] = WATER + (2.5 + rand01(seed, 'smsp', i, 2) * 2.5) * age - 4.9 * age * age;
    arr[i * 3 + 2] = z + Math.sin(a) * v * age;
  }
  S.splash.geometry.attributes.position.needsUpdate = true;
}

function shot(args, def) {
  const B = base(args);
  const { seed } = args;
  def.setup?.(B);
  return {
    group: B.group, labels: def.labels ? def.labels(B) : B.tags, banner: def.banner ?? null, phase: def.phase ?? NIGHT, fog: def.fog ?? 0.018,
    deep: def.deep ?? ((def.phase ?? NIGHT) >= 0.9 ? 1 : 0), // the moonlit dark of midnight (env.js), not the purple of dusk
    ...(def.hits ? { work: { strikeTimes: () => [], sound: null, hits: def.hits } } : {}), ...(def.footer ? { footer: def.footer } : {}),
    ...(def.bannerAt ? { bannerAt: def.bannerAt } : {}), ...(def.low ? { low: true } : {}), ...(def.phaseAt ? { phaseAt: def.phaseAt } : {}),
    focus: B.toWorld(...def.focus),
    cam: (u) => { const c = def.cam(u); return { pos: B.toWorld(...c[0]), look: B.toWorld(...c[1]) }; },
    update(t, t0, t1) {
      const on = t >= t0 - 0.05 && t <= t1 + 0.05;
      if (on && B.S.g.parent !== B.group) B.group.add(B.S.g);
      B.group.visible = on;
      if (!on) return; // (the set is shared: a shot that is off must not put out the lights of the one that is on; until 2026-12-24 it did)
      for (const { f, l } of B.S.lamps) { l.visible = true; l.intensity = (def.phase ?? NIGHT) >= 0.9 ? 9 : 1.5; /* (by day the lamps burnt the faces white) */ flicker(f, t, l.position.x); }
      B.S.moon.visible = (def.phase ?? NIGHT) > 0.5; B.S.rim.visible = (def.phase ?? NIGHT) >= 0.9; B.S.moon.children[0].visible = (def.phase ?? NIGHT) >= 0.9; // (no pale disc in the morning mist)
      const day = clamp01((0.9 - (def.phase ?? NIGHT)) / 0.15); B.S.dawn.visible = day > 0; B.S.dawn.intensity = 1.9 * day; B.S.boat.children[0].material.color.set('#1a1512').lerp(DAWN_WOOD, day); B.S.water.material.color.set('#16293a').lerp(DAWN_SEA, 0.42 * day);
      const u = clamp01((t - t0) / (t1 - t0));
      for (const P of [...B.guards, ...B.smugglers]) pose0(P);
      splashAt(B.S, seed, 0, 0, -1);
      B.S.boat.children[3].visible = true; // the sail
      if (B.rack) B.rack.visible = false; // (only while they mend: nobody walks through the net)
      if (B.glow) { const [x, y, z, p, col] = def.glow || [0, 3, 0, 0]; B.glow.color.set(col || '#ffb870'); B.glow.position.set(x, y, z); B.glow.intensity = p * (1 + 0.05 * Math.sin(t * 13)); }
      boatAt(B.S, 0);
      def.play(B, t, u, t1 - t0);
      apart([...B.guards, ...B.smugglers, ...(B.nets || []), ...(B.crowd || [])], 0.55); // nobody through anybody (owner 2026-11-23)
      B.place(def.labels ? def.labels(B) : B.tags);
    },
  };
}

// guards behind the barrels, where each one crouches
const HIDDEN = [[-12.8, 4.6], [-11.8, 4.9], [-10.8, 4.6], [-12.2, 5.6]];
const hidden = (B, k = 1, look = 0) => B.guards.forEach((P, i) => { at(P, ...HIDDEN[i], 0.4 + look, -1); crouch(P, k); });
/** The smugglers along their way from the boat to the shed (s 0..1 each, staggered). */
function carry(B, t, u, { from = 0, to = 1 } = {}) {
  B.smugglers.forEach((P, i) => {
    const s = clamp01(lerp(from, to, u) * 1.6 - i * 0.18);
    // the jetty from its end to the quay, then along the quay to the shed's door
    const leg1 = clamp01(s / 0.55), leg2 = clamp01((s - 0.55) / 0.45);
    const x = leg2 > 0 ? lerp(JX, SHED.x + 0.5, leg2) : JX + (i % 2 ? 0.35 : -0.35);
    const z = leg2 > 0 ? lerp(0.8, SHED.z - 0.4, leg2) : lerp(JEND + 1, 0.8, leg1);
    at(P, x, z, leg2 > 0 ? -1 : 0, leg2 > 0 ? 0.4 : 1);
    if (s > 0 && s < 1) stride(P, t * 7 + i, 0.4);
    carrying(P);
    P.root.visible = s > 0;
  });
}

const WATCH = {
  harbor: {
    banner: 'The harbour, at midnight', focus: [0, 1, 0], fog: 0.016,
    cam: (u) => [[-5 + 4 * u, 3.0, 11.5 - u], [2, 0.4, -6]],
    labels: () => [],
    play(B, t) { hidden(B); for (const P of B.smugglers) P.root.visible = false; boatAt(B.S, 0); },
  },
  hide: {
    banner: 'The guards lie in wait', focus: [HIDE.x, 0.8, HIDE.z + 1.5], low: true,
    cam: (u) => [[HIDE.x + 7 - 0.8 * u, 2.0, HIDE.z + 5.5], [HIDE.x - 0.6, 0.7, HIDE.z + 2.4]],
    play(B, t, u) {
      hidden(B);
      B.guards[1] && (B.guards[1].root.rotation.y += 0.8 * Math.sin(Math.PI * span(u, 0.3, 0.7))); // a whisper to the next one
      B.guards[0] && B.guards[0].r.g.rotation.set(-2.2, 0, 0.4); // "shh"
      for (const P of B.smugglers) P.root.visible = false;
    },
  },
  boat: {
    banner: 'A boat with no lights...', focus: [JX + 2, 0, -8], fog: 0.022,
    cam: (u) => [[JX - 3, 1.4, 3.5], [JX + 2.4, 0.4, lerp(-30, -9, ease(u))]],
    labels: () => [],
    play(B, t, u) { hidden(B); boatAt(B.S, u, 0.05 * Math.sin(t * 2)); for (const P of B.smugglers) P.root.visible = false; },
  },
  unload: {
    banner: 'Smugglers!', focus: [0, 1, 2],
    cam: (u) => [[HIDE.x + 1.5, 1.3, HIDE.z + 2.4], [lerp(JX, SHED.x, u), 0.9, lerp(-4, 4, u)]],
    labels: (B) => B.tags.slice(0, 2),
    play(B, t, u) { hidden(B, 1, -0.3); boatAt(B.S, 1, 0.04 * Math.sin(t * 2)); carry(B, t, u, { from: 0, to: 0.8 }); },
  },
  sneeze: {
    banner: null, focus: [HIDE.x, 1, HIDE.z],
    bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < 0.3 ? 'Ah... ah...' : u < 0.5 ? 'ACHOO!' : 'To be continued...'; },
    // close on the sneezing guard, then from behind the smugglers frozen on the quay, staring at the barrels
    cam: (u) => (u < 0.42 ? [[HIDE.x + 4.6, 1.5, HIDE.z + 5.0], [HIDE.x - 0.6, 0.8, HIDE.z + 2.2]] : [[2.5 - 2 * u, 2.1, -2 - u], [HIDE.x, 0.8, HIDE.z]]),
    labels: (B) => B.tags.filter((l) => l.P.i === (B.sneezer ?? 0)),
    play(B, t, u) {
      hidden(B);
      const S = B.guards[B.sneezer ?? 0] || B.guards[0];
      // the sneeze: head back, back, back... then forward
      const build = span(u, 0.05, 0.3), snap = span(u, 0.3, 0.34);
      S.body.rotation.x = 0.5 - 0.6 * build + 1.0 * snap * (1 - span(u, 0.34, 0.45));
      S.r.g.rotation.set(-2.4 * (1 - snap), 0, 0.3);
      boatAt(B.S, 1, 0.04 * Math.sin(t * 2));
      // the smugglers stop dead, turn their heads to the barrels
      B.smugglers.forEach((P, i) => {
        at(P, -2 + i * 1.4, 1.5 + (i % 2) * 0.6, u > 0.36 ? -1 : -0.2, u > 0.36 ? 0.35 : 1);
        carrying(P);
        P.root.visible = true;
      });
    },
  },
};

const CHASE = {
  caught: {
    banner: 'In the name of the King!', focus: [-6, 1, 2],
    cam: (u) => [[-3, 1.8, 7.5 - u], [-8, 1.1, 2.5]],
    play(B, t, u) {
      const up = ease(span(u, 0, 0.3));
      B.guards.forEach((P, i) => { at(P, ...HIDDEN[i], 0.5, -1); crouch(P, 1 - up); if (up >= 1) P.r.g.rotation.set(-2.6, 0, 0.1); });
      boatAt(B.S, 1, 0.04 * Math.sin(t * 2));
      const drop = span(u, 0.35, 0.5), run = span(u, 0.5, 1);
      B.smugglers.forEach((P, i) => {
        at(P, -2 + i * 1.4 + 5 * run * run, 1.5 + (i % 2) * 0.6, run > 0 ? 1 : -1, run > 0 ? -0.3 : 0.35);
        P.crate.visible = drop < 1;
        P.crate.position.y = lerp(1.02, 0.25, drop);
        if (drop <= 0) carrying(P); else { P.r.g.rotation.set(-2.6, 0, 0.3); P.l.g.rotation.set(-2.6, 0, -0.3); } // hands up... then run
        if (run > 0) stride(P, t * 12 + i, 0.8);
      });
    },
  },
  run: {
    banner: 'After them!', focus: [2, 1, 2], low: true,
    cam: (u) => { const x = lerp(-6, 3, u); return [[x - 1, 1.8, 9.5], [x + 0.5, 0.9, 1.6]]; },
    play(B, t, u) {
      boatAt(B.S, 1, 0.04 * Math.sin(t * 2));
      B.smugglers.forEach((P, i) => { P.crate.visible = false; at(P, lerp(0, JX - 0.5, u) + 1.2 - i * 0.9, 1.2 + (i % 2) * 0.7, 1, -0.2); stride(P, t * 12 + i, 0.85); P.body.rotation.x = 0.2; });
      B.guards.forEach((P, i) => {
        at(P, lerp(-6, JX - 3, u) - i * 1.1, 1.6 + (i % 2) * 0.5, 1, 0);
        // one slips on a fish and slides on his back, the others jump over him
        if (i === 2 && u > 0.45) { P.root.rotation.z = 1.2 * ease(span(u, 0.45, 0.55)); P.root.position.y = -0.5 * span(u, 0.45, 0.55); P.root.position.x += 1.2 * span(u, 0.45, 0.9); }
        else { stride(P, t * 12 + i, 0.85); P.body.rotation.x = 0.2; P.r.g.rotation.set(-1.5, 0, 0); }
      });
    },
  },
  splash: {
    banner: 'SPLASH!', focus: [JX, 0, JEND + 2],
    cam: (u) => [[JX - 5.5, 1.6, JEND + 6 - u], [JX + 1, 0, JEND + 0.5]],
    play(B, t, u, T) {
      // the boat has drifted off the jetty: one after another they run off the end into the water
      B.S.boat.position.set(JX + 5, WATER + 0.35, JEND - 3);
      B.smugglers.forEach((P, i) => {
        P.crate.visible = false;
        const s = clamp01(u * 1.7 - i * 0.22);
        const off = clamp01((s - 0.5) / 0.3);
        const z = lerp(-2, JEND - 0.2, Math.min(1, s / 0.5)) - 1.2 * off;
        at(P, JX + (i % 2 ? 0.3 : -0.3), z, 0, -1, -0.3 - 2.6 * off * off + (off >= 1 ? 0 : 0));
        if (off >= 1) { P.root.position.y = WATER - 0.9 + 0.1 * Math.sin(t * 3 + i); P.r.g.rotation.set(-2.8, 0, 0); P.l.g.rotation.set(-2.8, 0, 0); P.root.position.z = JEND - 1.6 - i * 0.6; P.root.position.x = JX + (i - 1.5) * 0.9; }
        else if (s > 0) { stride(P, t * 12 + i, 0.85); P.r.g.rotation.set(-2.4 * off, 0, 0); }
      });
      const first = clamp01(u * 1.7) >= 0.8 ? (u - 0.8 / 1.7) * T : -1;
      splashAt(B.S, B.seed, JX, JEND - 1.6, first);
      B.guards.forEach((P, i) => { at(P, JX + (i % 2 ? 0.5 : -0.5), -1.5 - i * 0.9, 0, -1); P.r.g.rotation.set(u > 0.6 ? -2.6 : -1.4, 0, 0); if (u < 0.6) stride(P, t * 10 + i, 0.6); });
    },
  },
  net: {
    banner: 'Fished out!', focus: [JX, 0, JEND], phase: 0.72, fog: 0.02,
    cam: (u) => [[JX - 4.5 + u, 1.5, JEND + 4.5], [JX + 0.5, -0.4, JEND - 0.5]],
    labels: (B) => [...B.tags.slice(0, 2), ...(B.netTags || [])],
    setup(B) {
      B.nets = (B.story.nets || []).slice(0, 2).map((c) => { const P = person(B.M, JOBS.fisherman?.color || '#4a6a7a'); P.c = c; B.group.add(P.root); return P; });
      B.netTags = B.nets.filter((P) => P.c?.name).map((P) => ({ P, ...castTag(P.c), pos: new THREE.Vector3() }));
    },
    play(B, t, u) {
      // the fishermen haul the net up onto the jetty, the smugglers in it, dripping
      const haul = ease(span(u, 0.1, 0.75));
      B.smugglers.forEach((P, i) => {
        P.crate.visible = false;
        at(P, JX - 0.85 + i * 0.57, JEND - 1.2 + haul * 1.6 + (i % 2) * 0.3, 0, 1, lerp(WATER - 0.9, 0.05, haul));
        P.body.rotation.x = 0.3; P.r.g.rotation.set(-1.0, 0, 0.6);
      });
      B.guards.forEach((P, i) => { at(P, JX + (i % 2 ? 0.6 : -0.6), JEND + 2.5 + i * 0.7, 0, -1); P.r.g.rotation.set(-0.4, 0, 0); P.body.rotation.x = -0.1 * Math.abs(Math.sin(t * 8 + i)); }); // laughing
      B.nets.forEach((P, i) => { pose0(P); at(P, JX + (i ? 0.9 : -0.9), JEND + 0.6, 0, -1); P.body.rotation.x = -0.25; P.r.g.rotation.set(-1.4 - 0.4 * Math.sin(t * 4), 0, 0); P.l.g.rotation.set(-1.4 - 0.4 * Math.sin(t * 4), 0, 0); });
    },
  },
  crates: {
    banner: null, focus: [-3, 1, 3], phase: 0.5, fog: 0.012, glow: [0.5, 6.5, 10.0, 85, '#fff1dc'],
    bannerAt: () => 'Seized!',
    cam: (u) => [[0.4 - 0.8 * u, 2.3, 8.3 - 0.8 * u], [-2.9, 0.95, 3.0]],
    labels: (B) => [...B.tags, ...(B.crowdTags || [])],
    setup(B) {
      const args0 = B;
      if (!B.glow) { B.glow = new THREE.PointLight('#fff1dc', 0, 26, 1.7); B.group.add(B.glow); }
      {
        B.goods = [];
        const cheese = new THREE.MeshStandardMaterial({ color: '#c08a2c', roughness: 0.9 }), wine = new THREE.MeshStandardMaterial({ color: '#6b1f2a' });
        const kind = /cheese/.test(args0.story.cargo) ? 'cheese' : /wine/.test(args0.story.cargo) ? 'wine' : /silk/.test(args0.story.cargo) ? 'silk' : 'pepper';
        for (let i = 0; i < 4; i++) {
          const c = new THREE.Mesh(boxGeo(0.9, 0.7, 0.9), args0.M.woodDark);
          c.position.set(-5 + i * 1.3, 0.35, 3.5);
          B.group.add(c);
          const lid = new THREE.Mesh(boxGeo(0.95, 0.08, 0.95), args0.M.wood);
          lid.position.set(-5 + i * 1.3 + 0.2, 0.05, 4.4);
          B.group.add(lid);
          const g = kind === 'cheese' ? new THREE.Mesh(cylGeo(0.35, 0.35, 0.22, 14), cheese) : kind === 'wine' ? new THREE.Mesh(cylGeo(0.06, 0.08, 0.4, 8), wine)
            : new THREE.Mesh(boxGeo(0.6, 0.15, 0.6), new THREE.MeshStandardMaterial({ color: kind === 'silk' ? '#c23b6b' : '#6a4a2a' }));
          g.position.set(-5 + i * 1.3, 0.8, 3.5);
          if (kind === 'cheese') { const cut = new THREE.Mesh(cylGeo(0.355, 0.355, 0.225, 5, 1, false, 0.3, 0.75), new THREE.MeshStandardMaterial({ color: '#f0dd9c', roughness: 0.9 })); const rind = new THREE.Mesh(cylGeo(0.33, 0.33, 0.2, 14), cheese); rind.position.set(0.12, 0.2, -0.05); g.add(cut, rind); } // (two wheels, a slice cut: a yellow disc alone was not read as cheese)
          B.group.add(g);
          B.goods.push(g);
        }
        B.crowd = (args0.story.crowd || []).slice(0, 6).map((c, i) => { const P = person(args0.M, JOBS[c.job]?.color || '#7a6a55'); P.c = c; B.group.add(P.root); return P; });
        B.crowdTags = B.crowd.slice(0, 3).map((P) => ({ P, ...castTag(P.c), pos: new THREE.Vector3() }));
      }
    },
    play(B, t, u) {
      // the crates opened on the quay, the smugglers marched off between two guards, the town come to look
      B.goods.forEach((g, i) => { const k = ease(span(u, 0.06 + 0.12 * i, 0.2 + 0.12 * i)); g.position.y = lerp(0.3, 0.76, k) + 0.3 * Math.sin(Math.PI * k); g.rotation.y = 0.4 * i + 2 * k; /* (each crate gives up its goods in turn) */ });
      B.smugglers.forEach((P, i) => { P.crate.visible = false; at(P, 1.4 - 5 * u + i * 0.95, 2.35, -1, 0); stride(P, t * 5 + i, 0.3); P.body.rotation.x = 0.35; P.r.g.rotation.set(0.3, 0, 0); });
      B.guards.forEach((P, i) => { at(P, (i ? 1.4 + (B.smugglers.length + i - 1) * 0.95 : 0.3) - 5 * u, 2.35, -1, 0); stride(P, t * 5 + i, 0.3); P.r.g.rotation.set(-0.2, 0, 0); });
      B.crowd.forEach((P, i) => { pose0(P); at(P, -6.4 + i * 1.3, 1.15 + (i % 2) * 0.3, 0.2, 1); P.r.g.rotation.set(-2.4 + 0.3 * Math.sin(t * 9 + i), 0, -0.2); });
    },
  },
};

// ===== The second time (owner 2026-12-21: "the guards have learned"; story.disguise) =====
// Day 1: under the lantern four fishermen mend their nets, very badly: a helmet shines under a straw hat; the boat with no
// lights comes in, the smugglers call them over to help, and the guards carry the crates themselves... until a hat falls off
// and the helmet rings on the planks. Day 2: "Surprise!"; the smugglers row for their lives, but the boat is still tied to the
// jetty; the guards pull it back in; at dawn the real fishermen want their hats back; the crates opened (CHASE.crates).
const STRAW = '#c9a65a', SMOCK = '#5d7f8c';
/** The fisherman's smock and straw hat over a guard: P.guise { hat, smock }. */
function disguise(M, P) {
  const straw = new THREE.MeshStandardMaterial({ color: STRAW, roughness: 1 }), wool = new THREE.MeshStandardMaterial({ color: SMOCK, roughness: 1, side: THREE.DoubleSide });
  const smock = new THREE.Mesh(cylGeo(0.235, 0.42, 0.82, 14, 1, true).translate(0, 0.3, 0), wool);
  const hat = new THREE.Group();
  hat.add(new THREE.Mesh(cylGeo(0.44, 0.47, 0.04, 20), straw), new THREE.Mesh(cylGeo(0.2, 0.27, 0.24, 16).translate(0, 0.12, 0), straw));
  for (const o of [smock, ...hat.children]) o.castShadow = true;
  hat.position.y = HAT_Y;
  P.body.add(smock);
  P.hat.add(hat);
  P.guise = { hat, smock };
}
const HAT_Y = 1.24;
const NETS = [[0.1, 2.7], [1.4, 3.1], [2.8, 3.1], [4.1, 2.7]]; // where they mend, by lantern light
/** The net hung between two posts before the menders, sagging. */
function netRack(B) {
  const map = typeof document === 'undefined' ? null : (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = c.getContext('2d');
    x.strokeStyle = '#e5dcc0'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(32, 32); x.moveTo(32, 0); x.lineTo(0, 32); x.stroke();
    const m = new THREE.CanvasTexture(c);
    m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(24, 5);
    return m;
  })();
  const geo = new THREE.PlaneGeometry(5.4, 0.9, 30, 4), a = geo.attributes.position;
  for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i), a.getY(i) - 0.22 * Math.cos((a.getX(i) / 5.4) * Math.PI) , 0.08 * Math.sin(a.getX(i) * 5));
  geo.computeVertexNormals();
  const g = new THREE.Group(), net = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#cfc4a0', map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 }));
  net.position.set(2.1, 0.62, 2.0);
  g.add(net);
  for (const x of [-0.6, 4.8]) {
    const p = new THREE.Mesh(cylGeo(0.05, 0.06, 1.9, 6), B.M.woodDark), l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd08a' }));
    p.position.set(x, 0.95, 2.0); p.castShadow = true; l.position.set(x, 1.98, 2.0); g.add(p, l); // a lantern on each
  }
  B.group.add(g);
  B.rack = g;
}
/** What the guards' second night needs: the smocks and hats, a needle each, a crate each (hidden), the net. */
function dressUp(B) {
  for (const P of B.guards) {
    disguise(B.M, P);
    P.needle = new THREE.Mesh(cylGeo(0.014, 0.02, 0.3, 5), B.M.wood);
    P.r.hand.add(P.needle);
    P.crate = new THREE.Mesh(boxGeo(0.6, 0.5, 0.5), B.M.woodDark);
    P.crate.castShadow = true; P.crate.position.set(0, 1.02, 0.46); P.crate.visible = false;
    P.root.add(P.crate);
  }
  netRack(B);
  B.glow = new THREE.PointLight('#ffb870', 0, 26, 1.7); // the lanterns' light, where the shot needs it (def.glow)
  B.group.add(B.glow);
}
/** Mending: big clumsy stitches, facing the water. */
function mend(B, t) {
  B.rack.visible = true;
  B.guards.forEach((P, i) => {
    at(P, ...NETS[i], (2.1 - NETS[i][0]) * 0.12, -1);
    const s = Math.sin(t * 3.2 + i * 1.8);
    P.r.g.rotation.set(-1.25 - 0.45 * s, 0, 0.1); P.l.g.rotation.set(-1.15, 0, -0.1);
    P.body.rotation.set(0.12, 0.1 * s, 0);
    P.crate.visible = false; P.needle.visible = true;
  });
}
const gone = (B) => { for (const P of B.smugglers) P.root.visible = false; };
const rope = (B, a, b, sag) => {
  B.ropes ??= Array.from({ length: 14 }, () => { const m = new THREE.Mesh(cylGeo(0.035, 0.035, 1, 5), new THREE.MeshStandardMaterial({ color: '#c9a668', roughness: 1 })); B.group.add(m); return m; });
  const n = B.ropes.length, up = new THREE.Vector3(0, 1, 0), P = (k) => a.clone().lerp(b, k).add(new THREE.Vector3(0, -sag * 4 * k * (1 - k), 0));
  B.ropes.forEach((m, i) => { const p = P(i / n), q = P((i + 1) / n), d = q.clone().sub(p); m.visible = true; m.position.copy(p).lerp(q, 0.5); m.scale.y = d.length() * 1.05; m.quaternion.setFromUnitVectors(up, d.normalize()); });
};
/** The smugglers in their boat, rowing (k: how hard), the boat at z with its bow out to sea. */
function rowing(B, t, z, k, fear = 0) {
  B.S.boat.children[3].visible = false; // (no sail up: they row)
  B.S.boat.position.set(JX, WATER + 0.35 + 0.06 * Math.sin(t * 5), z);
  B.S.boat.rotation.set(0.03 * Math.sin(t * 7) * k, 0, 0.04 * Math.sin(t * 3));
  B.oars ??= [-1, 1].map((s) => { const m = new THREE.Mesh(cylGeo(0.035, 0.05, 3.2, 6).translate(0, -1.0, 0), B.M.wood); m.castShadow = true; B.group.add(m); m.s = s; return m; });
  const st = Math.sin(t * 9);
  for (const o of B.oars) { o.visible = true; o.position.set(JX + o.s * 1.0, WATER + 1.15, z + 0.2); o.rotation.set(0.7 * st * k, 0, o.s * 1.05); }
  B.smugglers.forEach((P, i) => {
    P.crate.visible = false; P.root.visible = true;
    at(P, JX + (i % 2 ? 0.45 : -0.45), z + 1.5 - Math.floor(i / 2) * 1.25, 0, 1, WATER + 0.5); // backs to the bow, as one rows: they see the jetty not getting any smaller
    P.r.g.rotation.set(-1.35 - 0.45 * st * k, 0, 0.15); P.l.g.rotation.set(-1.35 - 0.45 * st * k, 0, -0.15);
    P.body.rotation.x = 0.35 * st * k;
    if (i < 2) { const o = B.oars[i % 2 ? 1 : 0]; o.position.set(JX + o.s * 0.95, WATER + 1.5, z + 0.95); B.group.updateWorldMatrix(true, true); const end = (y) => P.root.worldToLocal(o.localToWorld(new THREE.Vector3(0, y, 0))), a = end(0.52), b = end(0.2), near = a.x > b.x; reach(P, 'r', near ? a : b); reach(P, 'l', near ? b : a); } // (the oars' ends in the hands of the first two)
    if (fear && i === B.smugglers.length - 1) { P.r.g.rotation.set(-1.6, 0, 0); P.body.rotation.x = 0.2; } // "the rope!"
  });
}

const WATCH2 = {
  quay: {
    banner: 'The harbour, at midnight', focus: [2, 1, 2], fog: 0.018, setup: dressUp, labels: () => [], glow: [2.1, 2.9, 0.6, 34],
    cam: (u) => [[0.2 + 1.2 * u, 1.7, -4.4 + 1.2 * ease(u)], [2.05, 1.05, 2.6]],
    play(B, t, u) { // a gust off the water: the first one's hat tips up and the steel shines under it; he claps it down and looks left and right
      mend(B, t); gone(B); boatAt(B.S, 0); const G = B.guards[1], gust = ease(span(u, 0.22, 0.32)) * (1 - ease(span(u, 0.62, 0.7))), grab = span(u, 0.42, 0.5) * (1 - span(u, 0.86, 0.94));
      G.guise.hat.position.set(0, HAT_Y + 0.12 * gust, -0.22 * gust); G.guise.hat.rotation.x = -1.15 * gust + 0.12 * gust * Math.sin(t * 21); if (grab > 0.3) { G.l.g.rotation.set(-2.75, 0, 0.1); G.r.g.rotation.set(-2.75, 0, -0.1); G.body.rotation.y = 0.5 * Math.sin(t * 6) * grab; }
    },
  },
  disguise: {
    banner: 'Fishermen? Really?', focus: [2.1, 1, 2.8], low: true, setup: dressUp, glow: [2.1, 2.9, 0.4, 30],
    cam: (u) => [[1.7 + 0.5 * u, 1.75, -2.7 + 0.5 * u], [2.1, 1.1, 2.9]],
    play(B, t, u) {
      mend(B, t); gone(B); boatAt(B.S, 0);
      // one pricks a finger and shakes the hand; one's hat slides off behind, the helmet shines, he pulls it back on
      const [, A, C] = B.guards, ouch = span(u, 0.2, 0.24) * (1 - span(u, 0.42, 0.46)), slip = ease(span(u, 0.5, 0.58)) * (1 - ease(span(u, 0.8, 0.88)));
      if (ouch) { A.l.g.rotation.set(-1.9, 0, 0.35 * Math.sin(t * 26)); A.body.rotation.x = -0.12; }
      C.guise.hat.position.set(0, HAT_Y - 0.16 * slip, -0.33 * slip); C.guise.hat.rotation.x = -0.95 * slip;
      if (u > 0.74 && u < 0.92) { C.l.g.rotation.set(-2.75, 0, 0.1); C.r.g.rotation.set(-2.75, 0, -0.1); }
    },
  },
  boat: {
    ...WATCH.boat, setup: dressUp, glow: [JX + 5.4, 3.6, JEND + 4.2, 230, '#a8c4ff'],
    // from the water beside the jetty: the boat comes out of the mist under the moon, the smugglers on it
    cam: (u) => [[JX + 4.6 - 0.3 * u, 1.0, JEND + 8.4 - 1.2 * u], [JX + 2.0, 1.15 + 0.35 * (1 - u), lerp(-24, JEND + 0.5, ease(u))]],
    play(B, t, u) {
      mend(B, t); B.guards.forEach((P) => { P.root.visible = false; }); B.rack.visible = false; boatAt(B.S, 0.68 + 0.32 * u, 0.05 * Math.sin(t * 2));
      // one trips over a crate and knocks it; the one at the bow turns round: "shh!"
      const { x, y, z } = B.S.boat.position, bump = span(u, 0.38, 0.46), up = ease(span(u, 0.62, 0.74));
      B.smugglers.forEach((P, i) => {
        P.crate.visible = i > 1; const hush = i === 0 && u > 0.5 && u < 0.86;
        at(P, x + [0, 0.45, -0.5, 0.45][i % 4], z + [2.5, 1.5, 0.4, -0.9][i % 4], hush ? 0.5 : 0.05, hush ? -1 : 1, y + 0.5);
        if (i > 1) return carrying(P);
        P.root.updateWorldMatrix(true, true);
        if (i === 0) { if (hush) { reach(P, 'r', new THREE.Vector3(0.03, 1.62, 0.26)); reach(P, 'l', new THREE.Vector3(-0.3, 1.0 + 0.12 * Math.sin(t * 14), 0.42)); } else { reach(P, 'r', new THREE.Vector3(0.16, 1.82, 0.26)); P.body.rotation.x = 0.14; } } // a hand over the eyes: is anybody there?
        else { const k = ease(bump) * (1 - up); P.root.rotation.x = 0.95 * k; reach(P, 'r', new THREE.Vector3(0.4, 1.35 + 0.35 * k, 0.4)); reach(P, 'l', new THREE.Vector3(-0.4, 1.35 + 0.35 * k, 0.4)); if (k > 0 && k < 1) stride(P, t * 14, 0.6, { arms: false }); }
      });
    },
    hits: (t0, t1) => [[t0 + 0.45 * (t1 - t0), 'thud']],
  },
  help: {
    banner: '"You there! Give us a hand!"', focus: [JX, 1, 1], setup: dressUp, glow: [3.0, 6.4, 7.6, 130],
    cam: (u) => [[2.3 - 1.4 * u, 1.95, 7.2], [lerp(4.4, 2.5, u), 1.05, 1.2]],
    play(B, t, u) {
      boatAt(B.S, 1, 0.04 * Math.sin(t * 2));
      // each smuggler comes up the jetty with a crate; the "fisherman" takes it at its head and carries it off to the left
      B.guards.forEach((P, i) => {
        const S = B.smugglers[i], g0 = 0.1 + i * 0.17, give = g0 + 0.17, off = ease(span(u, give + 0.03, give + 0.75)), s = span(u, g0 - 0.1, give);
        const hx = JX - 0.4 - 0.25 * (i % 2), hz = 0.9 + 0.35 * i, come = ease(span(u, g0 - 0.18, give - 0.04));
        const x = off > 0 ? lerp(hx - 1.0, SHED.x, off) : lerp(3.3 - 1.5 * i, hx - 1.0, come), z = off > 0 ? lerp(hz + 0.5, 3.6, ease(span(off, 0, 0.3))) : lerp(0.9, hz + 0.5, come); // (they wait in a file by the water, and carry off in another nearer to us)
        at(P, x, z, off > 0 ? -1 : come < 1 ? -1 : 1, off > 0 ? 0.2 : come < 1 ? -0.4 : -0.4);
        const has = u > give;
        P.crate.visible = has; P.needle.visible = false;
        if (has) carrying(P); else if (come >= 1) { P.r.g.rotation.set(-1.4, 0, 0.1); P.l.g.rotation.set(-1.4, 0, -0.1); }
        if (off > 0 ? off < 1 : come > 0 && come < 1) stride(P, t * 7 + i, 0.4, { arms: !has });
        if (!S) return;
        const back = ease(span(u, give + 0.05, give + 0.4));
        at(S, lerp(JX + (i % 2 ? 0.35 : -0.1), hx, s), back > 0 ? lerp(hz, JEND + 2, back) : lerp(JEND + 1, hz, s), back > 0 ? 0.1 : s >= 1 ? -1 : 0, back > 0 ? -1 : s >= 1 ? 0.4 : 1);
        S.crate.visible = !has; S.root.visible = s > 0 && back < 1;
        if (has) S.r.g.rotation.set(-0.2, 0, 0); else carrying(S);
        if ((s > 0 && s < 1) || (back > 0 && back < 1)) stride(S, t * 7 + i, 0.4, { arms: has });
      });
      for (const S of B.smugglers.slice(B.guards.length)) { at(S, JX + 0.8, 0.9, -1, 0.3); S.crate.visible = false; S.r.g.rotation.set(-1.5 + 0.15 * Math.sin(t * 5), 0, 0.2); } // "over there, over there"
    },
  },
  armour: {
    banner: null, focus: [-2, 1, 3], setup: dressUp, glow: [0.6, 4.4, 6.4, 74], footer: 'Subscribe to see what happens tomorrow',
    bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < 0.25 ? 'Careful...' : u < 0.5 ? 'CLANG!' : 'To be continued...'; },
    hits: (t0, t1) => [0.25, 0.29, 0.32].map((k) => [t0 + k * (t1 - t0), 'clang']),
    cam: (u) => (u < 0.42 ? [[-2.2, 1.55, 7.2 - 0.6 * u], [-2.3, 1.15, 3.0]] : [[-6.2 + 0.8 * u, 2.0, 6.6 - 1.2 * u], [0.9, 1.0, 1.6]]),
    labels: (B) => B.tags.filter((l) => l.P.i === (B.sneezer ?? 0)),
    play(B, t, u) {
      boatAt(B.S, 1, 0.04 * Math.sin(t * 2));
      const S = B.guards[B.sneezer ?? 0] || B.guards[0], rest = B.guards.filter((P) => P !== S), fall = span(u, 0.16, 0.25), still = u > 0.26;
      // the hat slides, and off it goes, the helmet with it: it rings on the planks and spins to a stop
      at(S, lerp(-0.9, -2.3, span(u, 0, 0.16)), 3.0, still ? 0.5 : -1, still ? 0.6 : 0.25);
      if (u < 0.16) stride(S, t * 6, 0.35, { arms: false });
      S.crate.visible = true; S.needle.visible = false; carrying(S);
      S.guise.hat.position.set(0.25 * fall, HAT_Y - (HAT_Y + 0.55) * fall * fall, 0.55 * fall); S.guise.hat.rotation.set(1.3 * fall, 0, 0.4 * fall);
      S.body.rotation.x = 0.12 * fall;
      if (still) S.body.rotation.set(0, 0, 0);
      rest.forEach((P, i) => {
        at(P, -3.9 - i * 1.1, 3.0 + (i % 2) * 0.8, still ? 1 : -1, still ? -0.1 : 0.1);
        P.crate.visible = true; P.needle.visible = false; carrying(P);
        if (u < 0.16) stride(P, t * 6 + i, 0.3, { arms: false });
      });
      // the smugglers: stopped dead, one points slowly at the helmet
      B.smugglers.forEach((P, i) => {
        at(P, 1.4 + i * 0.95, 1.2 + (i % 2) * 0.9, -1, still ? 0.35 : 0.1);
        P.crate.visible = i > 1; if (i > 1) carrying(P);
        if (!still && u < 0.16) stride(P, t * 5 + i, 0.2, { arms: false });
        if (i === 0) P.r.g.rotation.set(-1.5 * ease(span(u, 0.5, 0.62)), 0, 0.05);
        if (i === 1) P.l.g.rotation.set(-2.3 * ease(span(u, 0.34, 0.4)), 0, 0.5); // scratching his head
      });
    },
  },
};

const CHASE2 = {
  reveal: {
    banner: 'Surprise!', focus: [-2, 1, 3], setup: dressUp, phase: 0.78, fog: 0.01, glow: [1.6, 6.5, 8.6, 60],
    cam: (u) => [[4.9, 2.2, 5.8 - 0.3 * u], [-1.4 + 0.6 * u, 1.15, 2.3]],
    hits: (t0, t1) => [[t0 + 0.3 * (t1 - t0), 'chop'], [t0 + 0.36 * (t1 - t0), 'chop']],
    play(B, t, u) {
      boatAt(B.S, 1, 0.04 * Math.sin(t * 2));
      const off = span(u, 0.08, 0.34), run = span(u, 0.36, 1);
      B.guards.forEach((P, i) => {
        at(P, -2.6 - (i % 2) * 1.2 + (i > 1 ? -0.4 : 0) + 3.2 * run * run, 2.0 + i * 0.75, 1, -0.1);
        P.needle.visible = false; P.crate.visible = off < 0.35; if (off < 0.35) carrying(P);
        // hats in the air, the smocks after them
        P.guise.hat.position.set(-0.8 * off, HAT_Y + 3.2 * off - 2.4 * off * off, -0.6 * off); P.guise.hat.rotation.set(-5 * off, 0, 2 * off); P.guise.hat.visible = off < 1;
        P.guise.smock.position.set(-0.9 * off, 2.0 * off, -0.5 * off); P.guise.smock.rotation.z = 2.2 * off; P.guise.smock.visible = off < 1;
        if (off >= 0.35) { P.r.g.rotation.set(-2.7, 0, -0.15); P.l.g.rotation.set(-0.8, 0, 0.3); }
        if (run > 0) stride(P, t * 11 + i, 0.7, { arms: false });
      });
      B.smugglers.forEach((P, i) => {
        at(P, 1.2 + (i % 3) * 0.9 + 5 * run * run, 1.2 + (i % 2) * 0.9 + (i > 2 ? 1.2 : 0), run > 0 ? 1 : -1, run > 0 ? -0.35 : 0.3);
        P.crate.visible = false;
        const fright = ease(span(u, 0.1, 0.2));
        P.r.g.rotation.set(-2.7 * fright, 0, -0.35); P.l.g.rotation.set(-2.7 * fright, 0, 0.35);
        P.body.rotation.x = run > 0 ? 0.2 : -0.18 * fright;
        if (run > 0) stride(P, t * 12 + i, 0.85);
      });
    },
  },
  tied: {
    banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < 0.5 ? 'Row! ROW!' : 'Oh. The rope.'), focus: [JX, 0, JEND - 3], setup: dressUp, labels: () => [], phase: 0.7, deep: 0, fog: 0.006, glow: [JX - 9.0, 7.5, JEND - 3.0, 190, '#c9d6ff'],
    cam: (u) => (u < 0.5 ? [[JX - 4.4 + 0.3 * u, 1.9, JEND + 0.9 - 0.8 * u], [JX - 0.1, 0.05, JEND - 3.6]] : [[JX - 7.6 + 0.5 * u, 2.3, JEND - 2.2], [JX + 0.5, 0.35, JEND - 3.3]]), // (the oars, the backs that pull; then closer on the faces, the rope taut)
    play(B, t, u) {
      B.guards.forEach((P) => { P.root.visible = false; });
      // away they go, the rope runs out... and that is as far as it goes
      const far = JEND - 5.6, go = ease(span(u, 0, 0.42)), z = lerp(JEND - 3.2, far, go) + (u > 0.42 ? 0.3 * Math.exp(-(u - 0.42) * 14) * Math.sin((u - 0.42) * 60) : 0);
      rowing(B, t, z, 1, u > 0.55);
      rope(B, new THREE.Vector3(JX + 0.9, 0.35, JEND + 0.3), new THREE.Vector3(JX, WATER + 0.9, z + 3.0), 0.9 * (1 - go) + 0.03);
      const c = (t * 1.3) % 1;
      splashAt(B.S, B.seed, JX + (Math.floor(t * 1.3) % 2 ? 1.9 : -1.9), z + 0.6, c * 0.8);
    },
  },
  haul: {
    banner: 'Heave!', focus: [JX, 0, JEND + 1], setup: dressUp, phase: 0.7, deep: 0, fog: 0.006, glow: [JX - 9.0, 7.5, JEND - 5.0, 260, '#c9d6ff'],
    cam: (u) => [[JX - 4.6 + 0.3 * u, 2.9, JEND - 9.2 + 0.4 * u], [JX, 0.35, JEND - 1.0]],
    play(B, t, u) {
      const pull = Math.sin(t * 4.2), z = lerp(JEND - 5.6, JEND - 3.3, u) + 0.12 * pull;
      rowing(B, t, z, 1);
      const bow = new THREE.Vector3(JX, WATER + 0.9, z + 3.0), hands = new THREE.Vector3(JX, 1.05, JEND + 1.2);
      rope(B, hands, bow, 0.02);
      B.guards.forEach((P, i) => {
        P.guise.hat.visible = i === 3; P.guise.smock.visible = false; P.crate.visible = P.needle.visible = false;
        at(P, JX + (i % 2 ? 0.28 : -0.28), JEND + 1.3 + i * 0.85, 0, -1);
        P.body.rotation.x = -0.28 - 0.16 * pull; P.r.g.rotation.set(-1.45, 0, 0.12); P.l.g.rotation.set(-1.3, 0, -0.12);
        for (const [k, l] of P.legs.entries()) l.rotation.x = k ? -0.55 : 0.15;
      });
    },
  },
  hats: {
    banner: 'And our hats, please', focus: [JX, 1, 3], phase: 0.68, fog: 0.008, glow: [4.4, 5.0, 9.0, 22, '#ffd9a8'],
    cam: (u) => (u < 0.5 ? [[3.75, 1.85, 6.9 - 0.8 * u], [3.42, 1.2, 2.4]] : [[5.35, 1.85, 6.9 - 0.8 * (u - 0.5)], [5.68, 1.2, 2.4]]), // (one pair, then the other)
    labels: (B) => [...(B.netTags || []), ...B.tags.slice(0, 2)],
    setup(B) { dressUp(B); CHASE.net.setup(B); },
    play(B, t, u) {
      // two real fishermen, a hand out each; two guards take the hats off their helmets and give them back, ashamed
      boatAt(B.S, 1, 0.04 * Math.sin(t * 2));
      B.nets.forEach((P, i) => { pose0(P); at(P, i ? 5.0 : 4.1, 2.7, i ? 1 : -1, 0.15); P.l.g.rotation.set(0.1, 0, 0.6); P.r.g.rotation.set(-1.25 + 0.16 * Math.sin(t * 9 + i), 0, 0.1); nod(P, 0.12 * Math.sin(t * 5)); }); // ("come on, give it here")
      B.guards.forEach((P, i) => {
        P.needle.visible = P.crate.visible = false;
        const k = ease(span(u, 0.14 + 0.46 * i, 0.3 + 0.46 * i));
        if (i < 2) {
          at(P, i ? 6.35 : 2.75, 2.7, i ? -1 : 1, 0.15);
          // off the head, down into the hands and over
          P.guise.hat.position.set(0, HAT_Y + 0.35 * Math.sin(Math.PI * k) - 0.62 * k, 0.62 * k); P.guise.hat.rotation.x = 0.2 * k;
          const a = lerp(k > 0 ? -2.7 : -0.2, -1.3, k); P.r.g.rotation.set(a, 0, 0.12); P.l.g.rotation.set(a, 0, -0.12);
          P.body.rotation.x = 0.16 * k;
        } else {
          at(P, i === 2 ? 2.7 : 6.4, 0.85, i === 2 ? 1 : -1, 0.6); P.guise.hat.visible = false; P.guise.smock.visible = false;
          P.r.g.rotation.set(-1.4, 0, 0); // these two hold the smugglers
        }
      });
      B.smugglers.forEach((P, i) => { P.crate.visible = false; at(P, 3.35 + i * (2.5 / Math.max(1, B.smugglers.length - 1)), 0.8, 0, 1); P.r.g.rotation.set(0.5, 0, 0.4); P.l.g.rotation.set(0.5, 0, -0.4); P.body.rotation.x = 0.3; });
    },
  },
  crates: CHASE.crates,
};

const DAYS = { watch: WATCH, chase: CHASE, watch2: WATCH2, chase2: CHASE2 };

/** The scene of one shot of the smugglers' two nights (args.story.step, args.story.shot). */
export function buildSmugglers(args) {
  const def = DAYS[stepKey(args.story)]?.[args.story.shot];
  if (!def) return null;
  return shot(args, def);
}
