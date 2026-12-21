// The Founder's lesson the second time (owner 2026-12-21: an event that comes back is never told the same way twice running):
// the teacher falls asleep in the middle of a word, and a pupil goes up to the dais and tells it another way: the Founder
// against a giant goose. The tale plays in the bubble (lesson.js): the goose steals the flag, chases the Founder round and
// round the meadow, and the castle goes up only to keep it out. Then the teacher wakes up.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo } from '../kit.js';
import { rig, nod } from '../work.js';
import { buildLectureRoom } from '../room.js';
import { person, castPerson, castTag, ease, clamp01, stride } from './common.js';
import { bubble } from './lesson.js';
import { chicken } from './quarrel.js';

export const GOOSE_SHOTS = [['nap', 0, 4.5], ['goose', 4.5, 9], ['chase', 9, 13], ['walls', 13, 16.5], ['wake', 16.5, 20], ['truth', 20, 23.5]];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp;
const span = (u, a, b) => clamp01((u - a) / (b - a));
const say = (at, a, b) => (t, t0, t1) => ((t - t0) / (t1 - t0) < at ? a : b);
const TELLER = 1; // the pupil who goes up: the front row's middle seat (room.js students: i = row * 3 + seat)
const DESK = V(-1.0, 0.18, 0.2), STAGE = V(0.75, 0.18, 0.55); // the teacher asleep on the lectern; the teller's place

/** One shot of the lesson nobody planned (story.shot). */
export function gooseShot(args) {
  const { story, M, seed } = args, kind = story.shot;
  if (!GOOSE_SHOTS.some(([k]) => k === kind)) return null;
  const anchor = V(-900, 150, 900);
  const lr = buildLectureRoom({ variant: 'lecture', anchor, away: 0, M, seed, id: 1, heightAt: () => anchor.y, rig, color: JOBS.scholar.color, master: false });
  const room = lr.room, w = (x, y, z) => room.localToWorld(V(x, y, z));
  const teacherC = story.teacher || { name: null, job: 'scholar' }, tellC = story.pupils?.[TELLER] || null;
  const T = person(M, JOBS.scholar.color), K = castPerson(M, JOBS.scholar.color, tellC);
  room.add(T.root, K.root);
  const seat = lr.students.find((s) => s.i === TELLER).P, up = kind !== 'nap';
  const B = bubble(M), D = B.d;
  B.g.position.set(-0.75, 3.0, 0.55);
  room.add(B.g);
  // the goose: longer in the neck than a hen, orange feet, and as tall as a house
  const goose = new THREE.Group(), bird = chicken(M);
  bird.children[2].visible = false; // no comb
  const neck = new THREE.Mesh(boxGeo(0.09, 0.3, 0.09).translate(0, 0.56, 0.2), M.clothIvory);
  bird.children[1].position.y = 0.2; bird.children[3].position.y = 0.2; bird.children[3].scale.set(1.5, 1.5, 1.3);
  bird.add(neck);
  goose.add(bird);
  goose.scale.setScalar(0.5);
  D.g.add(goose);
  const flag = D.flag, flagHome = flag.position.clone();
  const labels = [], tTag = { ...castTag(teacherC, 'Teacher'), pos: V(0, 0, 0) }, kTag = tellC ? { ...castTag(tellC, 'Storyteller'), pos: V(0, 0, 0) } : null, gTag = { title: 'The Goose', sub: 'Very big', pos: V(0, 0, 0) }, fTag = { title: 'The Founder', sub: 'Running', pos: V(0, 0, 0) };
  const texts = {
    nap: say(0.5, 'A lesson about the Founder', 'Zzz...'), goose: say(0.45, 'I know how it really went!', 'The Founder... and the giant goose'), chase: () => 'Round and round the meadow!',
    walls: () => 'So they built walls. High ones.', wake: say(0.4, null, 'WHAT goose?!'), truth: say(0.5, 'Everybody back to work', 'The goose stays in the book.'),
  };
  const near = (u) => ({ pos: w(0.75 - 0.35 * u, 2.15, 2.9 - 0.3 * u), look: w(-0.55, 2.72, 0.55), fov: 50 });
  const cams = {
    nap: (u) => ({ pos: w(0.6 - 0.9 * u, 2.1 - 0.15 * u, 4.4 - 1.9 * ease(u)), look: w(-0.55 - 0.3 * u, 1.45, 0.1), fov: 54 }),
    goose: (u) => { const k = ease(span(u, 0.35, 0.65)), a = { pos: w(1.5, 1.95, 3.6), look: w(0.1, 1.75, 0.4) }, b = near(0); return { pos: a.pos.lerp(b.pos, k), look: a.look.lerp(b.look, k), fov: lerp(58, 50, k) }; },
    chase: near, walls: (u) => near(1 - u),
    wake: (u) => ({ pos: w(0.4 - 0.4 * u, 2.0, 3.7 - 0.5 * u), look: w(-0.2, 1.5, 0.3), fov: 56 }),
    truth: (u) => ({ pos: w(1.8, 2.5 - 0.1 * u, 0.1), look: w(-0.1, 0.95, 2.6), fov: 58 }), // from the dais, over the class
  };
  return {
    group: new THREE.Group().add(room), interior: true, labels, banner: null, bannerAt: texts[kind], focus: w(0, 1.8, 0.5), cam: cams[kind],
    ...(kind === 'wake' ? { work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + 0.36 * (t1 - t0), 'chop']] } } : {}),
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      lr.update(t, on);
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // ---- the teacher: talking, slower, slower... asleep on the lectern; awake with a jump
      const woke = kind === 'truth' ? 1 : kind === 'wake' ? span(u, 0.34, 0.4) : 0, asleep = kind === 'nap' ? ease(span(u, 0.3, 0.52)) : 1 - woke;
      stride(T, 0, 0);
      T.root.position.copy(DESK).add(V(0, 0.3 * Math.sin(Math.PI * woke), 0.28 * woke));
      T.root.position.z -= 0.62; // behind the lectern
      T.root.rotation.y = kind === 'truth' ? 0.5 : 0.35 * woke;
      T.body.rotation.x = 0.62 * asleep + 0.02 * asleep * Math.sin(t * 1.6);
      nod(T, 0.55 * asleep);
      T.r.g.rotation.set(lerp(-1.2 + 0.3 * Math.sin(t * 3), -1.5, asleep), 0, lerp(-0.2, -0.45, asleep)); T.l.g.rotation.set(lerp(-0.5, -1.5, asleep), 0, lerp(0.3, 0.45, asleep));
      if (kind === 'wake' && u > 0.36) { T.r.g.rotation.set(-2.7, 0, -0.35); T.l.g.rotation.set(-2.5, 0, 0.45); }
      if (kind === 'truth') { T.r.g.rotation.set(-1.55 + 0.12 * Math.sin(t * 9), 0, 0); T.l.g.rotation.set(-0.2, 0, 0.7); } // a finger at the class
      // ---- the teller: out of the seat, up on the dais, telling it with both arms; frozen when the teacher wakes; back in the seat
      seat.root.visible = !up || kind === 'truth';
      K.root.visible = up && kind !== 'truth';
      const go = kind === 'goose' ? ease(span(u, 0, 0.3)) : 1;
      K.root.position.copy(V(0.95, 0, 1.6).lerp(STAGE, go));
      K.root.rotation.y = go < 1 ? Math.PI : 0;
      stride(K, go < 1 ? t * 8 : 0, go < 1 ? 0.4 : 0);
      const c = Math.sin(t * 4.5);
      if (kind === 'goose' && go >= 1) { K.r.g.rotation.set(-2.6, 0, -0.5 + 0.2 * c); K.l.g.rotation.set(-2.6, 0, 0.5 - 0.2 * c); } // THIS big
      else if (kind === 'chase') { K.r.g.rotation.set(-1.6 + 0.6 * c, 0, 0.3 * c); K.l.g.rotation.set(-1.6 - 0.6 * c, 0, 0.3 * c); }
      else if (kind === 'walls') { K.r.g.rotation.set(-1.4 - 1.3 * span(u, 0, 0.5), 0, 0.1); K.l.g.rotation.set(-1.4 - 1.3 * span(u, 0, 0.5), 0, -0.1); }
      else if (kind === 'wake') { K.r.g.rotation.set(u < 0.36 ? -2.6 + 0.3 * c : -2.9, 0, -0.3); K.l.g.rotation.set(u < 0.36 ? -1.2 : -2.9, 0, 0.3); K.root.rotation.y = -0.9 * ease(span(u, 0.42, 0.5)); nod(K, u > 0.5 ? 0.35 : 0); }
      // ---- the class: all ears, laughing; heads down over the page at the end
      for (const { P, i } of lr.students) {
        if (kind === 'truth') { if (i === TELLER) nod(P, 0.6); continue; }
        if (kind === 'nap' && u < 0.6) continue;
        const l = Math.abs(Math.sin(t * 7 + i * 1.3)), stop = kind === 'wake' && u > 0.36;
        P.body.rotation.x = stop ? 0 : 0.02 + 0.12 * l * (i % 2);
        nod(P, -0.12);
        P.r.g.rotation.set(stop ? -0.9 : i % 3 === 0 ? -1.7 : -1.0, 0, -0.2); P.l.g.rotation.set(-1.0, 0, 0.25);
      }
      // ---- the tale in the bubble
      B.g.visible = ['goose', 'chase', 'walls', 'wake'].includes(kind) && !(kind === 'wake' && u > 0.38);
      B.g.scale.setScalar(kind === 'goose' ? Math.max(0.001, ease(span(u, 0.36, 0.52))) : 1);
      B.trail.forEach((m, i) => { m.position.x = [1.0, 1.2, 1.35][i]; });
      D.g.rotation.y = 0.15 * Math.sin(t * 0.5);
      D.castle.visible = kind === 'walls' || kind === 'wake';
      D.castle.scale.setScalar(1).setY(kind === 'walls' ? Math.max(0.001, ease(span(u, 0.1, 0.45))) : 1);
      D.hut.visible = false;
      for (const h of D.houses) h.visible = false;
      D.folk.forEach((f, i) => { f.visible = D.castle.visible && i < 5 && (kind === 'wake' || u > 0.4); f.position.set(-0.1 + i * 0.05, 0.02 + 0.02 * Math.abs(Math.sin(t * 8 + i)), -0.02); });
      const F = D.founder, turn = (o, a, r) => { o.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r); o.rotation.y = -a; };
      flag.visible = true; flag.scale.y = 1; flag.position.copy(flagHome); flag.rotation.set(0, 0, 0);
      F.rotation.set(0, 0, 0);
      const hop = 0.03 * Math.abs(Math.sin(t * 12));
      if (kind === 'goose') { // it comes over the edge of the world, and looks down at him
        F.position.set(0.2, 0.02, 0.18);
        goose.position.set(lerp(-1.0, -0.2, ease(span(u, 0.55, 0.85))), 0.02 + hop * (u < 0.85 ? 1 : 0), 0.02); goose.rotation.set(0, 1.35, 0);
        bird.rotation.x = 0.2 * span(u, 0.88, 1);
      } else if (kind === 'chase') { // round and round, the flag in its beak
        const a = t * 3.1;
        turn(F, a, 0.44); F.position.y += hop; F.rotation.x = 0.2;
        turn(goose, a - 1.25, 0.4); goose.position.y += hop; goose.rotation.y += 0.1; bird.rotation.x = 0.12;
        flag.position.copy(goose.position).add(V(-Math.sin(a - 1.25) * 0.15, 0.34, Math.cos(a - 1.25) * 0.15)); flag.rotation.z = 1.35;
      } else { // outside the walls it can only knock
        F.position.set(0, 0.42, -0.24); // on the castle, waving
        F.visible = kind === 'wake' || u > 0.42;
        goose.position.set(0.36, 0.02, 0.2); goose.rotation.set(0, Math.PI + 0.75, 0);
        bird.rotation.x = 0.25 * Math.max(0, Math.sin(t * 9));
        flag.position.set(0.42, 0.02, -0.3);
      }
      room.updateMatrixWorld(true);
      const over = (o, y) => o.getWorldPosition(V(0, 0, 0)).add(V(0, y, 0));
      tTag.sub = asleep > 0.5 ? 'Zzz...' : 'Teacher';
      tTag.pos.copy(over(T.root, asleep > 0.5 ? 2.0 : 2.4));
      if (!['chase', 'walls', 'goose'].includes(kind) && kind !== 'truth') labels.push(tTag);
      if (kTag && K.root.visible && (kind === 'goose' ? u < 0.45 : kind === 'wake')) { kTag.pos.copy(over(K.root, 2.4)); labels.push(kTag); }
      if (kind === 'goose' && u > 0.72) { gTag.pos.copy(over(goose, 0.5)); labels.push(gTag); }
      if (kind === 'chase') { fTag.pos.copy(over(F, 0.3)); labels.push(fTag); }
    },
  };
}
