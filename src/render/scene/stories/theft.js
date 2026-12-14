// The Golden Apple stolen (owner 2026-12-14, src/sim/stories.js `appletheft`): the apple the Crusaders brought home rests on
// its pedestal by the throne (throne.js `throneHall`, `apple`). One shot in the throne room, two halves. Night: the torches
// low, the windows dark, the guard by the dais asleep on his feet; a hooded thief creeps up the side of the hall, lifts
// the apple off its cushion and runs out of the great door with it. Morning: the windows bright, the cushion empty; the
// King storms at the pedestal, the named guards look behind the pillars and under the carpet, the named villagers gasp.
// Nobody finds it: the thief is never seen again (and the Crusade can ride out again to win it back, stories.js).
// The thief is nobody's villager: no name, never a commenter.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { CASTLE } from '../../../sim/world.js';
import { cylGeo } from '../kit.js';
import { king, bannerGuard } from './royal.js';
import { throneHall } from './throne.js';
import { person, stride, castTag, ease, clamp01, flicker, castPerson } from './common.js';

const KING = new THREE.Vector3(0, 0.6, -8.15), DOOR_Z = 10.6;
const NIGHT = 0.56; // the share of the shot that is the night
const LIFT = 0.3, FLEE = 0.36; // the thief at the pedestal, then off to the door (shares of the night)

export function buildTheft(args) {
  const { story, M } = args;
  const group = new THREE.Group();
  group.position.set(0, CASTLE.ground - 60, 0); // under the castle, as the throne room
  group.visible = false;
  const toWorld = (v) => v.clone().add(group.position);
  const { flames, lights, fill, daylight, relic } = throneHall(M, group, { apple: true });
  const day = daylight.color.clone(), dark = new THREE.Color('#1b2236');
  const K = king(M, { seated: false });
  K.root.position.copy(KING);
  group.add(K.root);
  // the guard by the dais (no name): asleep in the night, gone in the morning (the named guards take over)
  const sleeper = bannerGuard(M).P;
  sleeper.root.position.set(-2.6, 0.6, -9.1);
  group.add(sleeper.root);
  const other = bannerGuard(M).P;
  other.root.position.set(2.6, 0.6, -9.1);
  group.add(other.root);
  const labels = [];
  const kTag = { pos: toWorld(new THREE.Vector3(KING.x, KING.y + 2.45, KING.z)), title: 'The King', sub: '', fixed: true };
  const tmp = new THREE.Vector3();

  // the thief: all in black, a hood over the head, a sack on the back
  const T = person(M, '#1d1b22');
  const black = new THREE.MeshStandardMaterial({ color: '#141218', roughness: 0.95, side: THREE.DoubleSide });
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10, Math.PI * 0.7, Math.PI * 1.6, 0, Math.PI * 0.62).translate(0, 1.16, -0.02), black);
  T.body.add(hood);
  if (T.hat) T.hat.visible = false;
  const mask = new THREE.Mesh(cylGeo(0.2, 0.2, 0.08, 12, 1, true).translate(0, 1.07, 0.02), black); // a cloth over the mouth
  T.body.add(mask);
  group.add(T.root);
  const tTag = { pos: new THREE.Vector3(), title: 'A Thief', sub: '???', P: T };
  // where the apple rests (lot frame of the hall), and the thief's path: up the left of the hall behind the pillars
  const rest = relic.position.clone();
  const path = [new THREE.Vector3(-1.6, 0, DOOR_Z - 0.4), new THREE.Vector3(-2.9, 0, 3.8), new THREE.Vector3(-2.9, 0, -4.6), new THREE.Vector3(rest.x + 0.15, 0.3, rest.z + 0.85)];
  const along = (f) => {
    const n = path.length - 1, k = Math.min(n - 1, Math.floor(f * n)), w = f * n - k;
    return path[k].clone().lerp(path[k + 1], w);
  };

  // the morning: the named guards searching, the named villagers in the hall
  const guards = (story.guards || []).slice(0, 2).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || JOBS.guard.color, c);
    group.add(P.root);
    const tag = { ...castTag(c), P };
    return { P, tag, i };
  });
  const crowd = (story.crowd || []).slice(0, 6).map((c, i) => {
    const s = i % 2 ? 1 : -1, z = -3.6 + Math.floor(i / 2) * 2.1;
    const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c);
    P.root.position.set(s * 2.0, 0, z);
    P.root.rotation.y = -s * Math.PI / 2 + s * 0.6;
    group.add(P.root);
    return { P, i, tag: { ...castTag(c), P } };
  });

  return {
    group, labels, interior: true,
    banner: null,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < NIGHT ? 'A thief in the night...' : 'The Golden Apple is gone!'),
    focus: toWorld(new THREE.Vector3(rest.x, 1.3, rest.z)),
    cam(u) {
      if (u < NIGHT) {
        // night: low by the right-hand pillars, looking across at the pedestal, then turning to watch him run
        const n = u / NIGHT, run = ease(clamp01((n - FLEE) / 0.5));
        return { pos: toWorld(new THREE.Vector3(1.9, 2.2 + 0.4 * run, -3.2 + 3.0 * run)), look: toWorld(new THREE.Vector3(rest.x + 0.4 * run, 1.2, rest.z + 9 * run)), fov: 58 };
      }
      // morning: in front of the empty pedestal, slowly closing in
      const m = ease((u - NIGHT) / (1 - NIGHT));
      return { pos: toWorld(new THREE.Vector3(1.7 - 0.5 * m, 2.9 - 0.3 * m, -0.4 - 1.6 * m)), look: toWorld(new THREE.Vector3(rest.x + 0.6, 1.3, rest.z + 1.2)), fov: 62 };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      group.visible = on;
      const u = clamp01((t - t0) / (t1 - t0)), night = u < NIGHT;
      for (const l of lights) { l.visible = on; l.intensity = on ? (l === fill ? (night ? 2 : 14) : (night ? 4 : 10)) * (1 + 0.08 * Math.sin(t * 11 + l.position.z)) : 0; }
      if (!on) return;
      daylight.color.copy(night ? dark : day);
      labels.length = 0;
      flames.forEach((f, k) => flicker(f, t, k * 2));
      if (night) {
        const n = u / NIGHT;
        // the King is abed: nobody on the dais but the two guards, one asleep, his head on his chest
        K.root.visible = false;
        sleeper.body.rotation.x = 0.35 + 0.05 * Math.sin(t * 1.3);
        sleeper.r.g.rotation.set(-0.2, 0, 0);
        other.root.visible = false;
        for (const g of guards) g.P.root.visible = false;
        for (const c of crowd) c.P.root.visible = false;
        // the thief: tiptoes up the hall, lifts the apple, runs to the door with it
        const walk = clamp01(n / LIFT), flee = clamp01((n - FLEE) / (1 - FLEE));
        T.root.visible = flee < 0.97;
        if (n < LIFT) {
          const p = along(ease(walk));
          T.root.position.copy(p);
          const q = along(Math.min(1, ease(walk) + 0.02));
          T.root.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
          stride(T, t * 5, 0.28);
          T.body.rotation.x = 0.4; // crouched
          T.r.g.rotation.set(-0.6, 0, -0.3); T.l.g.rotation.set(-0.6, 0, 0.3);
        } else if (n < FLEE) {
          T.root.position.copy(path[3]);
          T.root.rotation.y = Math.PI; // to the pedestal
          stride(T, 0, 0);
          const reach = clamp01((n - LIFT) / (FLEE - LIFT));
          T.body.rotation.x = 0.15;
          T.r.g.rotation.set(-1.5 + 0.3 * reach, 0, 0); T.l.g.rotation.set(-1.5 + 0.3 * reach, 0, 0);
        } else {
          const p = path[3].clone().lerp(new THREE.Vector3(0, 0, DOOR_Z + 0.5), ease(flee));
          T.root.position.copy(p);
          T.root.rotation.y = Math.atan2(-path[3].x, DOOR_Z - path[3].z);
          stride(T, t * 12, 0.6);
          T.body.rotation.x = 0.3;
          T.r.g.rotation.set(-1.6, 0, 0); T.l.g.rotation.set(-0.4 - 0.5 * Math.sin(t * 22), 0, 0.3);
        }
        // the apple: on its cushion, then in the thief's hand
        if (n < FLEE - 0.02) { relic.position.copy(rest); relic.rotation.y = t * 0.8; }
        else { T.r.hand.getWorldPosition(tmp); group.worldToLocal(tmp); relic.position.copy(tmp).add(new THREE.Vector3(0, 0.05, 0)); }
        relic.visible = flee < 0.97;
        tTag.sub = n < FLEE ? '???' : 'Running with the apple!';
        T.root.getWorldPosition(tmp);
        tTag.pos.copy(tmp).setY(tmp.y + 2.3);
        if (flee < 0.9) labels.push(tTag);
        return;
      }
      // the morning
      const m = (u - NIGHT) / (1 - NIGHT);
      T.root.visible = false;
      relic.visible = false; // never found
      K.root.visible = true;
      K.root.position.set(rest.x + 0.7, 0.6, rest.z - 0.9); // behind the empty cushion, facing the hall
      K.root.rotation.y = -0.2;
      const fume = Math.sin(t * 9);
      K.r.g.rotation.set(-2.4 + 0.4 * fume, 0, -0.3); K.l.g.rotation.set(-2.4 - 0.4 * fume, 0, 0.3); // fists up: where is it?!
      K.body.rotation.x = -0.1;
      kTag.pos.copy(toWorld(tmp.copy(K.root.position).setY(K.root.position.y + 2.45)));
      labels.push(kTag);
      sleeper.root.visible = false; other.root.visible = true;
      other.r.g.rotation.set(-0.35, 0, 0);
      // the guards: one looks behind a pillar, one lifts the edge of the carpet; then both shrug
      const shrug = m > 0.7;
      for (const g of guards) {
        g.P.root.visible = true;
        if (g.i === 0) {
          g.P.root.position.set(-3.1 + 0.3 * Math.sin(m * 6), 0, -4.6);
          g.P.root.rotation.y = -Math.PI / 2 + Math.sin(t * 2.5) * 0.8;
        } else {
          g.P.root.position.set(-0.6, 0, -4.9);
          g.P.root.rotation.y = Math.PI * 0.9;
          g.P.body.rotation.x = shrug ? 0 : 0.8; // bent over the carpet
        }
        if (shrug) { g.P.r.g.rotation.set(-0.5, 0, -0.9); g.P.l.g.rotation.set(-0.5, 0, 0.9); }
        else { g.P.r.g.rotation.set(-1.0, 0, -0.2); g.P.l.g.rotation.set(-0.3, 0, 0.2); }
        g.tag.sub = shrug ? 'Nothing here!' : 'Searching...';
        labels.push(g.tag);
      }
      for (const c of crowd) {
        c.P.root.visible = true;
        c.P.r.g.rotation.set(-0.8, 0, -0.5); c.P.l.g.rotation.set(-0.8, 0, 0.5); // a gasp: hands to the face
        labels.push(c.tag);
      }
      for (const l of labels) if (!l.fixed && l.P) l.pos.copy(toWorld(tmp.copy(l.P.root.position).setY(l.P.root.position.y + 2.3)));
    },
  };
}
