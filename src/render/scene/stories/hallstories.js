// Six one-shot stories in the throne room (owner 2026-12-14, the owner's pick of Claude's ideas; src/sim/stories.js, all
// `draft` until the owner approves them). Each on the hall of hall.js, about 9 s:
//  - pigtrial: the baker's pig on trial for stealing a loaf; the baker points, the pig squeals, the King: guilty! The hall
//    laughs as the guards lead it away.
//  - challenge: a messenger in a rival kingdom's green and black kneels with a sealed letter; the King reads it, throws it
//    down, draws his sword and raises it: the challenge is accepted, the hall cheers.
//  - banquet: a long table, a roast boar carried in on a platter; the cook slips, the boar slides off the end of the table
//    and two dogs run off with it out of the door; the King's head in his hands.
//  - dream: night, the King asleep on the dais; in a thought bubble the castle's towers topple; he sits up with a start.
//  - deserter: a guard who ran from his post (nobody's villager) brought in between two guards; the King points to the
//    door: exile. He walks out alone down the carpet, his helmet left on the floor.
//  - oath: night, candles; the newest named guards kneel in a row with their swords before them, then rise, swords up.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo } from '../work.js';
import { person, stride, legPose, castTag, ease, clamp01, castPerson } from './common.js';
import { hallStage, KING_AT } from './hall.js';
import { pigModel } from './pig.js';
import { bubble } from './lesson.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const span = (u, a, b) => clamp01((u - a) / (b - a));
const DOOR_Z = 10.6;
const sideCam = (S, k = 0) => ({ pos: S.toWorld(V(1.7 - 0.4 * k, 3.1, -1.2 - 1.2 * k)), look: S.toWorld(V(0, 1.2, -7.0)), fov: 58 });

/** A person walking from a to b over the share f (turned along the way), legs going while it moves. */
function walkTo(P, a, b, f, t, speed = 7) {
  P.root.position.copy(a).lerp(b, ease(f));
  P.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
  stride(P, f > 0 && f < 1 ? t * speed : 0, f > 0 && f < 1 ? 0.5 : 0);
}

function dog(M, color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const add = (geo) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  add(boxGeo(0.24, 0.24, 0.6).translate(0, 0.42, 0));
  add(boxGeo(0.2, 0.2, 0.26).translate(0, 0.6, 0.38));
  add(boxGeo(0.1, 0.08, 0.14).translate(0, 0.56, 0.56));
  add(cylGeo(0.025, 0.02, 0.3, 5).rotateX(-0.8).translate(0, 0.56, -0.38));
  const legs = [[-0.08, -0.22], [0.08, -0.22], [-0.08, 0.22], [0.08, 0.22]].map(([x, z]) => {
    const l = new THREE.Group(); l.position.set(x, 0.3, z);
    const m = new THREE.Mesh(boxGeo(0.06, 0.3, 0.06).translate(0, -0.15, 0), mat); l.add(m); g.add(l); return l;
  });
  return { g, legs };
}

// ------------------------------------------------------------------ the pig on trial
export function buildPigTrial(args) {
  const { story, M } = args;
  const S = hallStage(args, { crowd: story.crowd || [] });
  const pig = pigModel(M);
  pig.g.rotation.y = Math.PI; // to the throne
  S.group.add(pig.g);
  const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8).scale(1.6, 0.8, 1), new THREE.MeshStandardMaterial({ color: '#c58a44', roughness: 0.85 }));
  pig.g.add(loaf);
  loaf.position.set(0, 0.44, 0.78);
  const bakerC = story.baker || { name: null, job: 'baker' };
  const B = castPerson(M, JOBS.baker?.color || '#d9c7a0', bakerC);
  B.root.position.set(1.2, 0, -5.8);
  B.root.rotation.y = -Math.PI * 0.75;
  S.group.add(B.root);
  const bTag = { ...castTag(bakerC, 'The accuser'), P: B };
  const pTag = { pos: V(0, 0, 0), title: 'The Pig', sub: 'The accused', P: { root: pig.g }, h: 1.2 };
  const labels = [];
  const VERDICT = 0.55, AWAY = 0.72;
  return {
    group: S.group, labels, interior: true, banner: null,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < VERDICT ? 'The pig on trial' : 'Guilty! No slops for a week'),
    focus: S.toWorld(V(0, 1.2, -6.5)),
    cam: (u) => sideCam(S, u),
    update(t, t0, t1) {
      if (!S.on(t, t0, t1)) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the pig: on the carpet chewing, a squeal at the verdict, then trotting off between two guards to the door
      const away = span(u, AWAY, 1);
      pig.g.position.set(0.15 * Math.sin(u * 30) * (u > VERDICT && u < AWAY ? 1 : 0), 0, -6.2 + (DOOR_Z + 6.2) * ease(away));
      pig.g.rotation.y = away > 0 ? 0 : Math.PI;
      pig.legs.forEach((l, i) => { l.rotation.x = away > 0 ? 0.6 * Math.sin(t * 16 + i * Math.PI / 2) : 0; });
      loaf.visible = u < VERDICT; // gulped down at the verdict
      // the baker points at it, the King reads the verdict and points to the door
      B.r.g.rotation.set(u < VERDICT ? -1.5 : -2.6 + 0.3 * Math.sin(t * 8), 0, 0); // pointing, then fists up: justice!
      S.K.r.g.rotation.set(u > VERDICT ? -1.6 : -0.9 + 0.2 * Math.sin(t * 3), 0, 0.1);
      S.K.l.g.rotation.set(-0.3, 0, 0.15);
      S.crowdDo(t, u > VERDICT ? 'laugh' : 'point');
      S.guards.forEach((G, i) => { if (u > AWAY) G.root.position.set((i ? 1 : -1) * 0.8, 0, pig.g.position.z - 0.4); });
      labels.push(S.kTag, bTag, pTag, ...S.people.slice(0, 4).map((p) => p.tag));
      pTag.sub = u > VERDICT ? 'Guilty!' : 'The accused';
      S.follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the letter of challenge
export function buildChallenge(args) {
  const { story, M } = args;
  const S = hallStage(args, { crowd: story.crowd || [] });
  const R = person(M, '#24402a'); // the rival's green
  const tabard = new THREE.Mesh(boxGeo(0.5, 0.62, 0.36).translate(0, 0.72, 0), new THREE.MeshStandardMaterial({ color: '#16181a', roughness: 0.9 }));
  R.body.add(tabard);
  S.group.add(R.root);
  const scroll = new THREE.Mesh(cylGeo(0.04, 0.04, 0.32, 8).rotateZ(Math.PI / 2), M.clothIvory);
  const seal = new THREE.Mesh(cylGeo(0.035, 0.035, 0.02, 10).rotateX(Math.PI / 2).translate(0, 0, 0.045), M.clothRed);
  scroll.add(seal);
  S.group.add(scroll);
  const sword = toolGeo('sword', M);
  S.K.r.hand.add(sword);
  const rTag = { pos: V(0, 0, 0), title: 'A Messenger', sub: 'from a rival kingdom', P: R };
  const labels = [];
  const IN = 0.25, GIVE = 0.35, READ = 0.55, THROW = 0.62, DRAW = 0.72;
  return {
    group: S.group, labels, interior: true, banner: null,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < DRAW ? 'A letter from a rival kingdom' : 'The King accepts the challenge!'),
    focus: S.toWorld(V(0, 1.4, -7.0)),
    cam: (u) => sideCam(S, u),
    update(t, t0, t1) {
      if (!S.on(t, t0, t1)) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the messenger: up the carpet, a bow, the letter held out; he backs off at the throw
      const a = V(0, 0, 2), b = V(0, 0, -6.6);
      if (u < IN) walkTo(R, a, b, u / IN, t);
      else { R.root.position.copy(b).add(V(0, 0, 1.5 * span(u, THROW, 1))); R.root.rotation.y = Math.PI; stride(R, 0, 0); }
      R.body.rotation.x = u > IN && u < GIVE + 0.05 ? 0.45 : 0;
      R.r.g.rotation.set(u > IN && u < GIVE ? -1.5 : -0.2, 0, 0);
      // the letter: in his hand, in the King's two hands, thrown down onto the carpet
      if (u < GIVE) { R.r.hand.getWorldPosition(scroll.position); S.group.worldToLocal(scroll.position); }
      else if (u < THROW) { S.K.r.hand.getWorldPosition(scroll.position); S.group.worldToLocal(scroll.position); scroll.position.y += 0.1; }
      else { const f = span(u, THROW, THROW + 0.06); scroll.position.set(0.3 * f, 1.7 - 1.68 * f * f + 0.6 * Math.sin(f * Math.PI), KING_AT.z + 0.6 + 1.2 * f); }
      seal.visible = u < READ - 0.05; // the seal broken
      // the King: takes it, reads, throws it down, draws and raises his sword
      const up = span(u, DRAW, DRAW + 0.08);
      sword.visible = u > DRAW;
      if (u > DRAW) { S.K.r.g.rotation.set(-1.6 - 1.4 * up, 0, -0.1); S.K.l.g.rotation.set(-0.3, 0, 0.15); }
      else if (u > GIVE) { S.K.r.g.rotation.set(-1.35, 0, 0.25); S.K.l.g.rotation.set(-1.35, 0, -0.25); }
      else { S.K.r.g.rotation.set(-0.9, 0, 0); S.K.l.g.rotation.set(-0.3, 0, 0.15); }
      S.crowdDo(t, u > DRAW ? 'cheer' : u > THROW ? 'gasp' : null);
      labels.push(S.kTag, rTag, ...S.people.slice(0, 4).map((p) => p.tag));
      S.follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the royal banquet
export function buildBanquet(args) {
  const { story, M } = args;
  const S = hallStage(args, { crowd: [] });
  // the long table down the carpet, the King at its head (seated on a bench end), the named guests either side
  const T = new THREE.Group();
  const tb = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; T.add(m); return m; };
  tb(boxGeo(1.4, 0.08, 7.0), M.wood, 0, 0.82, -2.0);
  for (const z of [-5.2, -2.0, 1.2]) for (const x of [-0.6, 0.6]) tb(boxGeo(0.1, 0.8, 0.1), M.woodDark, x, 0.4, z);
  for (let i = 0; i < 10; i++) tb(cylGeo(0.12, 0.1, 0.03, 10), M.iron, (i % 2 ? 0.45 : -0.45), 0.88, -4.6 + Math.floor(i / 2) * 1.3); // plates
  S.group.add(T);
  S.K.root.position.set(0, 0, -6.0); S.K.root.rotation.y = 0; // at the head of the table, facing down it
  const guests = (story.crowd || []).slice(0, 6).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c);
    const s = i % 2 ? 1 : -1;
    P.root.position.set(s * 1.05, 0, -4.6 + Math.floor(i / 2) * 1.3);
    P.root.rotation.y = -s * Math.PI / 2;
    S.group.add(P.root);
    return { P, tag: { ...castTag(c), P } };
  });
  const cookC = story.cook || { name: null, job: 'cook' };
  const C = castPerson(M, JOBS[cookC.job]?.color || '#e8e0cc', cookC);
  S.group.add(C.root);
  const cTag = { ...castTag(cookC, 'The cook'), P: C };
  const boar = new THREE.Group();
  const roast = new THREE.MeshStandardMaterial({ color: '#7a3e1c', roughness: 0.6 });
  const plat = new THREE.Mesh(cylGeo(0.42, 0.38, 0.04, 16), M.iron); boar.add(plat);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8).scale(0.9, 0.75, 1.5).translate(0, 0.2, 0), roast); boar.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8).translate(0, 0.24, 0.38), roast); boar.add(head);
  const apple = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6).translate(0, 0.22, 0.54), M.clothRed); boar.add(apple);
  S.group.add(boar);
  const dogs = [dog(M, '#8a6a4a'), dog(M, '#3a3330')];
  for (const d of dogs) S.group.add(d.g);
  const labels = [];
  const CARRY = 0.3, SLIP = 0.38, SLIDE = 0.55, GRAB = 0.62;
  return {
    group: S.group, labels, interior: true, banner: null,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < SLIP ? 'The royal banquet' : 'The dogs got the feast!'),
    focus: S.toWorld(V(0, 1.0, -2.0)),
    cam: (u) => ({ pos: S.toWorld(V(3.2, 3.4, 3.2 - 0.6 * u)), look: S.toWorld(V(0.2, 0.9, -2.4 + 2.5 * span(u, GRAB, 1))), fov: 60 }),
    update(t, t0, t1) {
      if (!S.on(t, t0, t1)) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the cook carries the boar in from the door along the table's side, slips and goes down
      const slip = span(u, SLIP, SLIP + 0.05);
      walkTo(C, V(3.6, 0, 1.4), V(0.95, 0, 1.2), clamp01(u / CARRY), t); // in from the side of the hall
      if (u > SLIP) { C.root.rotation.order = 'YXZ'; C.root.rotation.x = -Math.PI / 2 * slip; C.root.position.y = 0.1 * slip; }
      C.r.g.rotation.set(u < SLIP ? -1.5 : -2.8, 0, -0.3); C.l.g.rotation.set(u < SLIP ? -1.5 : -2.8, 0, 0.3);
      // the boar: on the platter in his hands, onto the table, sliding down it and off the end, then dragged out by the dogs
      if (u < SLIP) { C.r.hand.getWorldPosition(boar.position); S.group.worldToLocal(boar.position); boar.position.x -= 0.25; boar.rotation.set(0, 0, 0); }
      else if (u < SLIDE) { const f = span(u, SLIP, SLIDE); boar.position.set(0.1, 0.88, 1.2 - 5.8 * f); boar.rotation.y = f * 3; }
      else { const g = span(u, SLIDE, GRAB); boar.position.set(0.1 + 0.4 * g, 0.88 - 0.85 * g, -4.6 - 0.8 * g); }
      if (u > GRAB) { const f = span(u, GRAB, 1); boar.position.set(0.5 + 1.6 * f, 0.1, -5.4 + 16 * ease(f)); boar.rotation.y = Math.PI; }
      plat.visible = u < SLIDE;
      // the dogs: under the table, they jump up at it and run off down the hall with it
      dogs.forEach((d, i) => {
        const f = span(u, GRAB, 1);
        if (u < GRAB) { d.g.position.set(1.4 + i * 0.5, 0, -5.0 + 0.3 * i); d.g.rotation.y = -Math.PI / 2; }
        else { d.g.position.set(0.9 + 1.6 * f + i * 0.4, 0, -5.2 + 16 * ease(f) - i * 0.5); d.g.rotation.y = 0; }
        d.legs.forEach((l, k) => { l.rotation.x = u > GRAB ? 0.7 * Math.sin(t * 18 + k * Math.PI / 2) : 0; });
      });
      // the King: a knife and spoon up, waiting; then his head in his hands
      if (u > SLIDE) { S.K.r.g.rotation.set(-2.4, 0, 0.6); S.K.l.g.rotation.set(-2.4, 0, -0.6); S.K.body.rotation.x = 0.3; }
      else { S.K.r.g.rotation.set(-1.0, 0, 0); S.K.l.g.rotation.set(-1.0, 0, 0); S.K.body.rotation.x = 0; }
      for (const g of guests) { g.P.r.g.rotation.set(u > SLIDE ? -0.8 : -1.0, 0, -0.4); g.P.l.g.rotation.set(u > SLIDE ? -0.8 : -0.3, 0, 0.4); }
      S.crowdDo(t, null);
      labels.push(S.kTag, cTag, ...guests.slice(0, 4).map((g) => g.tag));
      S.follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the King's dream
export function buildDream(args) {
  const { M } = args;
  const S = hallStage(args, { crowd: [], night: true, kingSeated: true });
  // a bed on the dais in front of the throne: the King asleep under a red cover
  const bed = new THREE.Group();
  const bb = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; bed.add(m); return m; };
  bb(boxGeo(1.2, 0.4, 2.2), M.woodDark, 0, 0.2, 0);
  bb(boxGeo(1.1, 0.12, 2.0), M.clothRed, 0, 0.46, 0.05);
  bb(boxGeo(0.7, 0.14, 0.4), M.clothIvory, 0, 0.5, -0.8);
  bed.position.set(0, 0.6, -7.9);
  S.group.add(bed);
  S.K.root.position.set(0, 0.95, -8.6);
  const B = bubble(M);
  B.g.position.set(-1.0, 3.2, -7.6);
  B.g.scale.setScalar(1.2);
  S.group.add(B.g);
  const D = B.d;
  D.hut.visible = true; D.houses.forEach((h) => { h.visible = true; }); D.castle.visible = true; D.flag.visible = false; D.founder.visible = false;
  const towers = D.castle.children.filter((m) => m.geometry?.type === 'CylinderGeometry' || m.geometry?.type === 'ConeGeometry');
  const labels = [];
  const WAKE = 0.72;
  return {
    group: S.group, labels, interior: true, banner: null,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < WAKE ? 'The King dreams...' : '...only a dream!'),
    focus: S.toWorld(V(0, 1.6, -8.0)),
    cam: (u) => ({ pos: S.toWorld(V(1.8 - 0.4 * u, 2.6, -3.6 - 0.6 * u)), look: S.toWorld(V(-0.4, 2.2, -8.0)), fov: 56 }),
    update(t, t0, t1) {
      if (!S.on(t, t0, t1, true)) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // lying, then sitting up with a start, his arms flung out
      const up = span(u, WAKE, WAKE + 0.04);
      S.K.root.rotation.order = 'YXZ';
      S.K.root.rotation.set(-Math.PI / 2 * (1 - up) + 0.1 * up, 0, 0);
      // (lying: the feet at the bed's foot, the head on the pillow; sitting up: in the bed, the legs under the cover)
      S.K.root.position.set(0, 1.2 - 0.53 * up + 0.01 * Math.sin(t * 2) * (1 - up), -7.0 - 0.1 * up);
      S.K.r.g.rotation.set(up > 0 ? -2.2 : -0.2, 0, -0.6 * up); S.K.l.g.rotation.set(up > 0 ? -2.2 : -0.2, 0, 0.6 * up);
      // the nightmare: the castle's towers topple one by one, the little villagers run; it pops at the waking
      towers.forEach((m, i) => { const f = span(u, 0.25 + i * 0.05, 0.4 + i * 0.05); m.rotation.z = (i % 2 ? 1 : -1) * 1.3 * ease(f); });
      D.folk.forEach((f, i) => { f.visible = true; f.position.x = Math.cos(i * 2.4) * (0.2 + 0.4 * span(u, 0.3, 0.7)); });
      B.g.visible = u < WAKE + 0.02;
      B.g.scale.setScalar(1.2 * (1 - span(u, WAKE - 0.02, WAKE + 0.02)) + 0.001);
      S.crowdDo(t, null);
      S.kTag.sub = u > WAKE ? 'Phew!' : 'Zzz...';
      labels.push(S.kTag);
      S.follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the deserter
export function buildDeserter(args) {
  const { story, M } = args;
  const S = hallStage(args, { crowd: story.crowd || [] });
  const Dz = person(M, JOBS.guard.color);
  S.group.add(Dz.root);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.18, 0), M.iron);
  Dz.body.add(helm);
  const dropped = helm.clone();
  dropped.geometry = helm.geometry.clone().translate(0, -1.18, 0);
  S.group.add(dropped);
  const escort = (story.guards || []).slice(0, 2).map((c, i) => {
    const P = castPerson(M, JOBS.guard.color, c);
    S.group.add(P.root);
    return { P, tag: { ...castTag(c), P }, s: i ? 1 : -1 };
  });
  const dTag = { pos: V(0, 0, 0), title: 'A Deserter', sub: 'He left his post', P: Dz };
  const labels = [];
  const IN = 0.3, VERDICT = 0.5, OFF = 0.58, OUT = 0.66;
  return {
    group: S.group, labels, interior: true, banner: null,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < VERDICT ? 'He ran from his post' : 'Exiled from the kingdom'),
    focus: S.toWorld(V(0, 1.4, -6.0)),
    cam: (u) => { const k = span(u, OUT, 1); return { pos: S.toWorld(V(1.5, 2.6 + 0.6 * k, -2.4 + 4.5 * k)), look: S.toWorld(V(0, 1.3, -6.6 + 13 * ease(k))), fov: 58 }; },
    update(t, t0, t1) {
      if (!S.on(t, t0, t1)) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // marched up the carpet between the guards, kneels, the helmet taken off; then out alone, head down
      const at = V(0, 0, -6.4);
      if (u < IN) walkTo(Dz, V(0, 0, 3), at, u / IN, t, 5);
      else if (u < OUT) { Dz.root.position.copy(at); Dz.root.rotation.y = Math.PI; stride(Dz, 0, 0); legPose(Dz, 0, -1.9 * (u < VERDICT ? 1 : 0), 1.9 * (u < VERDICT ? 1 : 0)); }
      else walkTo(Dz, at, V(0, 0, DOOR_Z + 0.5), span(u, OUT, 1), t, 4);
      Dz.body.rotation.x = u > IN && u < OUT ? 0.35 : u > OUT ? 0.25 : 0;
      Dz.root.position.y = u > IN && u < VERDICT ? -0.45 : 0;
      helm.visible = u < OFF; dropped.visible = u >= OFF;
      dropped.position.set(0.35, 0.2, -6.2);
      Dz.root.visible = span(u, OUT, 1) < 0.97;
      for (const e of escort) {
        if (u < IN) walkTo(e.P, V(e.s * 0.8, 0, 3.4), V(e.s * 0.8, 0, -6.0), u / IN, t, 5);
        else { e.P.root.position.set(e.s * 0.8, 0, -6.0); e.P.root.rotation.y = Math.PI; stride(e.P, 0, 0); }
        e.P.r.g.rotation.set(-0.35, 0, 0);
      }
      S.K.r.g.rotation.set(u > VERDICT ? -1.55 : -0.3, 0, 0); // the arm out to the door
      S.K.l.g.rotation.set(-0.3, 0, 0.15);
      S.crowdDo(t, u > VERDICT ? 'gasp' : null);
      dTag.sub = u > VERDICT ? 'Exiled' : 'He left his post';
      labels.push(S.kTag, dTag, ...escort.map((e) => e.tag));
      S.follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the recruits' oath
export function buildOath(args) {
  const { story, M } = args;
  const S = hallStage(args, { crowd: [], night: true });
  const recruits = (story.recruits || []).slice(0, 4);
  const n = recruits.length;
  const row = recruits.map((c, i) => {
    const P = castPerson(M, JOBS.guard.color, c);
    P.root.position.set((i - (n - 1) / 2) * 1.05, 0, -6.2);
    P.root.rotation.y = Math.PI;
    S.group.add(P.root);
    const sword = toolGeo('sword', M);
    P.r.hand.add(sword);
    return { P, tag: { ...castTag(c, 'Recruit'), P } };
  });
  // candles on tall stands either side of the row
  const flames = [];
  for (const x of [-2.6, 2.6]) {
    const st = new THREE.Mesh(cylGeo(0.04, 0.05, 1.5, 6).translate(0, 0.75, 0), M.iron); st.position.set(x, 0, -6.6); S.group.add(st);
    const c = new THREE.Mesh(cylGeo(0.05, 0.05, 0.25, 8).translate(0, 1.62, 0), M.clothIvory); c.position.set(x, 0, -6.6); S.group.add(c);
    const l = new THREE.PointLight('#ffb066', 6, 6, 1.6); l.position.set(x, 1.9, -6.6); S.group.add(l); flames.push(l);
  }
  const labels = [];
  const RISE = 0.62;
  return {
    group: S.group, labels, interior: true, banner: null,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < RISE ? 'The night of the vigil' : 'Sworn to the kingdom!'),
    focus: S.toWorld(V(0, 1.2, -6.6)),
    cam: (u) => ({ pos: S.toWorld(V(3.0 - 0.4 * u, 1.7, -3.4 - 0.3 * u)), look: S.toWorld(V(-0.2, 0.9, -6.5)), fov: 52 }), // from the front, to one side
    update(t, t0, t1) {
      if (!S.on(t, t0, t1, true)) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      for (const l of flames) l.intensity = 6 * (1 + 0.12 * Math.sin(t * 13 + l.position.x));
      const up = span(u, RISE, RISE + 0.08);
      row.forEach(({ P }, i) => {
        const kneel = 1 - up;
        P.root.position.y = -0.45 * kneel;
        stride(P, 0, 0);
        legPose(P, 0, -1.9 * kneel, 1.9 * kneel); legPose(P, 1, 1.05 * kneel, 0.52 * kneel);
        P.body.rotation.x = 0.35 * kneel;
        // the sword held point down before them while kneeling, raised at the oath
        P.r.g.rotation.set(up > 0 ? -2.9 + 0.1 * Math.sin(t * 3 + i) : -1.1, 0, 0);
        P.l.g.rotation.set(up > 0 ? -0.3 : -1.1, 0, 0.1);
      });
      S.K.r.g.rotation.set(u > 0.3 && u < RISE ? -1.4 : -0.4, 0, 0); // his hand out over them
      S.K.l.g.rotation.set(-0.3, 0, 0.15);
      S.crowdDo(t, null);
      labels.push(S.kTag, ...row.map((r) => r.tag));
      S.follow(labels);
    },
  };
}
