// One-shot stories in the throne room (owner 2026-12-14, the owner's pick of Claude's ideas; src/sim/stories.js, all
// `draft` until the owner approves them). Each on the hall of hall.js, about 9 s:
//  - challenge (its first day; the second, the champions, is forest.js buildChampions): a messenger in a rival kingdom's
//    green and black kneels with a sealed letter; the King reads it, throws it
//    down, draws his sword and raises it: the challenge is accepted, the hall cheers.
//  - dream: night, the King asleep on the dais; in a thought bubble the castle's towers topple; he sits up with a start.
//  - oath: night, candles; the newest named guards kneel in a row with their swords before them, then rise, swords up.
// (The banquet and the deserter were dropped by the owner 2026-12-15: "un subscriber non può mai essere un cattivo nel regno".)
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo } from '../work.js';
import { person, stride, legPose, castTag, ease, clamp01, castPerson } from './common.js';
import { hallStage, KING_AT } from './hall.js';
import { bubble } from './lesson.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const span = (u, a, b) => clamp01((u - a) / (b - a));
const sideCam = (S, k = 0) => ({ pos: S.toWorld(V(1.7 - 0.4 * k, 3.1, -1.2 - 1.2 * k)), look: S.toWorld(V(0, 1.2, -7.0)), fov: 58 });

/** A person walking from a to b over the share f (turned along the way), legs going while it moves. */
function walkTo(P, a, b, f, t, speed = 7) {
  P.root.position.copy(a).lerp(b, ease(f));
  P.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
  stride(P, f > 0 && f < 1 ? t * speed : 0, f > 0 && f < 1 ? 0.5 : 0);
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
