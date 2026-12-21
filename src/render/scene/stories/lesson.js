// The Founder's lesson (owner 2026-12-14, src/sim/stories.js `lesson`): takes the whole video, keeping the counter and the day
// line at the start, then the usual wide shot, goal and call to action. In the University's lecture room (room.js, no master
// of its own) a named scholar teaches six named villagers how the kingdom began, and the story plays in a thought bubble
// over the teacher's head, a little model coming to life: an empty meadow where the Founder (the channel's owner) plants a
// flag ('meadow'), the first hut, then houses and villagers ('hut'), the castle and a crowd ('castle'). Meanwhile one pupil
// falls asleep and gets the ruler on the desk ('ruler'), another doodles instead of writing and gets it on the knuckles.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { versionOf } from '../../../sim/stories.js';
import { gooseShot } from './lessonGoose.js';
import { boxGeo, cylGeo } from '../kit.js';
import { rig, nod } from '../work.js';
import { buildLectureRoom } from '../room.js';
import { person, castTag, ease, clamp01, stride } from './common.js';

export const LESSON_SHOTS = [['class', 0, 4], ['meadow', 4, 8.5], ['hut', 8.5, 12], ['ruler', 12, 15.5], ['castle', 15.5, 19.5], ['end', 19.5, 23.5]];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEACH = V(0.35, 0.18, 0.35); // the teacher's place on the dais (room frame), facing the class (+z)
const BUBBLE = V(-1.25, 3.0, 0.55); // the thought bubble's middle
const SLEEPER = 1, DOODLER = 2; // the front row's middle and right seats (room.js students: i = row * 3 + seat)

/** The little model in the bubble: the meadow, the Founder and his flag, the hut, the houses, the castle, tiny villagers. */
function diorama(M) {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const grass = new THREE.MeshStandardMaterial({ color: '#6c9a3e', roughness: 0.9 });
  add(cylGeo(0.62, 0.62, 0.05, 24), grass, 0, 0, 0);
  const founder = new THREE.Group();
  add(cylGeo(0.03, 0.04, 0.12, 8), M.clothRed, 0, 0.085, 0, founder); // a red cloak
  add(new THREE.SphereGeometry(0.03, 8, 6), M.skin || M.clothIvory, 0, 0.17, 0, founder);
  add(cylGeo(0.033, 0.033, 0.015, 8), M.gold, 0, 0.2, 0, founder); // a gold band
  g.add(founder);
  const flag = new THREE.Group();
  add(cylGeo(0.005, 0.005, 0.32, 5), M.woodDark, 0, 0.16, 0, flag);
  add(new THREE.PlaneGeometry(0.12, 0.08), M.cloth || M.clothRed, 0.06, 0.28, 0, flag).material.side = THREE.DoubleSide;
  flag.position.set(0.08, 0.02, -0.12);
  g.add(flag);
  const hut = new THREE.Group();
  add(boxGeo(0.14, 0.1, 0.12), M.wood, 0, 0.075, 0, hut);
  add(new THREE.ConeGeometry(0.12, 0.1, 4).rotateY(Math.PI / 4), M.hay, 0, 0.17, 0, hut);
  hut.position.set(-0.22, 0, 0.08);
  g.add(hut);
  const houses = [[0.3, 0.2], [-0.42, -0.18], [0.36, -0.25], [-0.05, 0.36], [0.18, 0.42]].map(([x, z], i) => {
    const h = hut.clone();
    h.position.set(x, 0, z);
    h.rotation.y = i * 1.3;
    g.add(h);
    return h;
  });
  const castle = new THREE.Group();
  add(boxGeo(0.26, 0.24, 0.26), M.stone, 0, 0.14, 0, castle);
  for (const [x, z] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) {
    add(cylGeo(0.05, 0.05, 0.34, 8), M.stone, x, 0.19, z, castle);
    add(new THREE.ConeGeometry(0.065, 0.1, 8), M.clothRed, x, 0.41, z, castle);
  }
  castle.position.set(0, 0, -0.3);
  g.add(castle);
  const folk = Array.from({ length: 14 }, (_, i) => {
    const f = new THREE.Group();
    add(cylGeo(0.018, 0.024, 0.07, 6), [M.clothRed, M.wood, M.cloth || M.wood, M.hay][i % 4], 0, 0.06, 0, f);
    add(new THREE.SphereGeometry(0.018, 6, 4), M.clothIvory, 0, 0.11, 0, f);
    const a = i * 2.4, r = 0.18 + (i % 4) * 0.09;
    f.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r + 0.12);
    g.add(f);
    return f;
  });
  return { g, founder, flag, hut, houses, castle, folk };
}

/** The bubble: a white cloud of puffs, three small puffs down to the teacher's head, and the model inside it. */
export function bubble(M) {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.95, emissive: '#bfbdb4', emissiveIntensity: 0.35 });
  for (const [x, y, r] of [[0, 0, 0.62], [-0.55, -0.05, 0.42], [0.55, -0.05, 0.42], [-0.3, 0.3, 0.4], [0.3, 0.3, 0.42], [0, -0.3, 0.4]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12).scale(1, 0.75, 0.35), white);
    m.position.set(x, y, -0.25);
    g.add(m);
  }
  const trail = [[0.95, -0.75, 0.09], [1.15, -0.98, 0.06], [1.3, -1.15, 0.04]].map(([x, y, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), white);
    m.position.set(x, y, 0);
    g.add(m);
    return m;
  });
  const d = diorama(M);
  d.g.position.set(0, -0.28, 0.05);
  d.g.rotation.x = 0.45; // tipped toward the class so the model reads from below
  d.g.scale.setScalar(0.95);
  g.add(d.g);
  return { g, d, trail };
}

function shot(args, kind) {
  const { story, M, seed } = args;
  const anchor = V(-900, 150, 900); // the room floats far off, seen only during its shots (as the scholar's day)
  const lr = buildLectureRoom({ variant: 'lecture', anchor, away: 0, M, seed, id: 1, heightAt: () => anchor.y, rig, color: JOBS.scholar.color, master: false });
  const room = lr.room;
  const w = (x, y, z) => room.localToWorld(V(x, y, z));
  const teacherC = story.teacher || { name: null, job: 'scholar' };
  const T = person(M, JOBS.scholar.color);
  T.root.position.copy(TEACH);
  room.add(T.root);
  const ruler = new THREE.Mesh(boxGeo(0.04, 0.012, 0.5).translate(0, 0, 0.25), M.wood);
  T.r.hand.add(ruler);
  const B = bubble(M);
  B.g.position.copy(BUBBLE);
  room.add(B.g);
  const pupils = (story.pupils || []).slice(0, 6);
  const tags = [];
  const tTag = { ...castTag(teacherC, 'Teacher'), pos: V(0, 0, 0), at: () => w(T.root.position.x, 2.35, T.root.position.z) };
  const fTag = { pos: V(0, 0, 0), title: 'The Founder', sub: 'Day 1', at: () => B.d.founder.getWorldPosition(new THREE.Vector3()).add(V(0, 0.32, 0)) };
  const seatTag = (i, sub) => {
    const s = lr.students.find((x) => x.i === i);
    const c = pupils[i];
    return c && s ? { ...castTag(c, sub), pos: V(0, 0, 0), at: () => s.P.root.getWorldPosition(new THREE.Vector3()).add(V(0, 1.75, 0)) } : null;
  };
  const sleepTag = seatTag(SLEEPER, 'Zzz...'), doodleTag = seatTag(DOODLER, 'Doodling...');
  const labels = [];
  const banner = { class: "Today's lesson: the Founder", meadow: 'Day 1: an empty meadow', hut: 'The first hut', ruler: 'No sleeping in class!', castle: 'One subscriber, one villager', end: 'Write it down!' }[kind];
  const stageAt = (u) => ({ class: 0, meadow: 0, hut: 1 + u, ruler: 2, castle: 3, end: 3 }[kind]);
  const cams = {
    class: (u) => lr.cam(u * 0.6),
    meadow: (u) => ({ pos: w(1.3 - 0.3 * u, 1.75, 3.1 - 0.5 * u), look: w(-0.75, 2.55, 0.45), fov: 52 }),
    hut: (u) => ({ pos: w(0.2 - 0.3 * u, 2.2, 2.6 - 0.3 * u), look: w(-1.15, 2.75, 0.55), fov: 48 }),
    ruler: (u) => ({ pos: w(2.3, 2.7 - 0.2 * u, 0.5), look: w(-0.1, 0.9, 1.9), fov: 50 }), // from the dais's corner, over the front row
    castle: (u) => ({ pos: w(1.1, 1.9, 3.0 - 0.4 * u), look: w(-0.5, 2.3, 0.9), fov: 56 }),
    end: (u) => ({ pos: w(0.2, 2.6 - 0.2 * u, 5.4 - 0.8 * u), look: w(-0.3, 2.0, 0.3), fov: 58 }),
  };
  const tmp = new THREE.Vector3();
  return {
    group: new THREE.Group().add(room), interior: true, labels, banner,
    focus: w(0, 1.8, 0.5),
    cam: cams[kind],
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      lr.update(t, on);
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the model in the bubble, stage by stage
      const st = stageAt(u), D = B.d;
      const walk = kind === 'meadow' ? clamp01(u / 0.5) : 1;
      D.founder.position.set(0.25 - 0.17 * ease(walk), 0.02, 0.3 - 0.4 * ease(walk));
      D.founder.rotation.y = t * (walk < 1 ? 0 : 0.6);
      D.founder.position.y = 0.02 + (walk < 1 ? 0.01 * Math.abs(Math.sin(t * 12)) : 0);
      D.flag.visible = kind !== 'meadow' || u > 0.5;
      D.flag.scale.y = kind === 'meadow' ? ease(clamp01((u - 0.5) / 0.15)) || 0.001 : 1;
      D.hut.visible = st >= 1;
      D.hut.scale.setScalar(kind === 'hut' ? Math.max(0.001, ease(clamp01(u / 0.35))) : 1);
      D.houses.forEach((h, i) => { h.visible = st >= 1.4 + i * 0.12; });
      D.castle.visible = st >= 3;
      D.castle.scale.y = kind === 'castle' ? Math.max(0.001, ease(clamp01(u / 0.45))) : 1;
      D.folk.forEach((f, i) => {
        f.visible = st >= 1.5 + (i < 4 ? i * 0.1 : 1.5);
        f.position.y = 0.02 + 0.015 * Math.abs(Math.sin(t * 6 + i));
      });
      B.g.visible = kind !== 'ruler';
      B.g.scale.setScalar(kind === 'class' ? ease(clamp01((u - 0.55) / 0.3)) || 0.001 : 1);
      B.d.g.rotation.y = Math.sin(t * 0.4) * 0.25;
      // the teacher: talking, a hand up toward the bubble; to the sleeper's desk with the ruler, then back
      let pos = TEACH.clone(), face = 0;
      const toDesk = (x) => V(x, 0, 1.2);
      if (kind === 'ruler') {
        const go = ease(clamp01(u / 0.3)), back = ease(clamp01((u - 0.8) / 0.2));
        pos = TEACH.clone().lerp(toDesk(-0.1), go).lerp(TEACH, back);
        if (go < 1 || back > 0) stride(T, t * 7, 0.4); else stride(T, 0, 0);
      } else if (kind === 'castle' && u > 0.55) {
        const go = ease(clamp01((u - 0.55) / 0.2));
        pos = TEACH.clone().lerp(toDesk(1.6), go);
        stride(T, go < 1 ? t * 7 : 0, go < 1 ? 0.4 : 0);
      } else stride(T, 0, 0);
      T.root.position.copy(pos);
      T.root.rotation.y = face;
      const whackAt = kind === 'ruler' ? 0.45 : kind === 'castle' ? 0.82 : -1;
      const whack = whackAt > 0 ? Math.exp(-(((u - whackAt) / 0.025) ** 2)) : 0;
      ruler.visible = kind === 'ruler' || kind === 'castle' || kind === 'end';
      if (whackAt > 0 && Math.abs(u - whackAt) < 0.12) { T.r.g.rotation.set(-2.6 + 1.9 * whack, 0, -0.2); T.body.rotation.x = 0.25 * whack; }
      else if (kind === 'end') { T.r.g.rotation.set(-2.2, 0, 0.5); T.body.rotation.x = 0; } // pointing at the slate behind
      else { T.r.g.rotation.set(-1.2 + 0.25 * Math.sin(t * 3), 0, -0.2); T.body.rotation.x = 0; }
      T.l.g.rotation.set(kind === 'meadow' || kind === 'hut' ? -2.5 + 0.15 * Math.sin(t * 2) : -0.4 + 0.2 * Math.sin(t * 2.6), 0, 0.3);
      nod(T, 0.08 * Math.sin(t * 5));
      // the sleeper: head down on the desk from the 'hut' shot, up with a jolt at the ruler
      const sl = lr.students.find((x) => x.i === SLEEPER)?.P;
      const asleep = kind === 'hut' ? u > 0.4 : kind === 'ruler' ? u < 0.45 : false;
      const jolt = kind === 'ruler' ? Math.exp(-(((u - 0.5) / 0.06) ** 2)) : 0;
      if (sl) {
        if (asleep) { sl.body.rotation.x = 0.75 + 0.03 * Math.sin(t * 1.5); sl.l.g.rotation.set(-1.4, 0, 0.6); sl.r.g.rotation.set(-1.4, 0, -0.6); nod(sl, 0.5); }
        else if (kind === 'ruler') { sl.body.rotation.x = -0.15 * jolt; sl.l.g.rotation.set(-2.8 * jolt - 0.6, 0, 0.3); sl.r.g.rotation.set(-2.8 * jolt - 0.6, 0, -0.3); }
        sl.root.position.y = 0.12 * jolt;
      }
      // the doodler: scribbling with his arm wide in the castle shot, the ruler on his knuckles
      const dd = lr.students.find((x) => x.i === DOODLER)?.P;
      if (dd && kind === 'castle') {
        const hit = Math.exp(-(((u - 0.84) / 0.04) ** 2));
        if (u < 0.84) dd.l.g.rotation.set(-1.25, 0.5 * Math.sin(t * 9), 0.7 + 0.25 * Math.sin(t * 7));
        else { dd.l.g.rotation.set(-1.0 - 1.4 * hit, 0, 0.2); dd.r.g.rotation.set(-1.4 - 1.0 * hit, 0, -0.2); }
      }
      // the tags
      labels.push(tTag);
      if (kind === 'meadow' || kind === 'hut') labels.push(fTag);
      fTag.sub = kind === 'meadow' ? (u > 0.5 ? 'Plants the flag' : 'Day 1') : 'Builds the first hut';
      if (sleepTag && (kind === 'ruler' || (kind === 'hut' && u > 0.5))) { sleepTag.sub = kind === 'ruler' && u > 0.45 ? 'OUCH!' : 'Zzz...'; labels.push(sleepTag); }
      if (doodleTag && kind === 'castle') { doodleTag.sub = u > 0.84 ? 'Ow, my knuckles!' : 'Doodling...'; labels.push(doodleTag); }
      room.updateMatrixWorld(true);
      for (const l of labels) l.pos.copy(l.at());
      void tmp;
    },
  };
}

/** One shot of the Founder's lesson (story.shot). */
export function buildLesson(args) {
  if (versionOf(args.story)) return gooseShot(args); // owner 2026-12-21: the second time, the teacher asleep and the goose
  return LESSON_SHOTS.some(([k]) => k === args.story.shot) ? shot(args, args.story.shot) : null;
}
