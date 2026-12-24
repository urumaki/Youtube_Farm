// Bandits with torches come down the mill track at dusk; the guards (with the named heroes in front) run into them, swords against
// clubs, one bandit lands on his back, and off they all go, without their sack (told anew 2026-12-24: the two lines only stood and
// looked at each other; now it is seen from the side of the track, and they fight: fight.js).
import * as THREE from 'three';
import { polyline } from '../../../sim/world.js';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { toolGeo } from '../work.js';
import { person, stride, torch, flicker, castTag, clamp01, ease, castPerson, legPose } from './common.js';
import { bareBack, weapon, stance, blow, metAt, sparks } from './fight.js';
import { reach } from './masterpiece.js';

const RAGS = ['#3b3026', '#2e2a2a', '#4a3b2a', '#3a3328', '#2f2b33', '#45382c', '#353029'];
const GUARD = '#7a1f2b';

export function buildBandits({ story, w, M, seed, yFn }) {
  const track = w.tracks.find((r) => r.id === 'mill') || w.roads[0];
  const pl = polyline(track.pts);
  const sM = Math.min(55, pl.total * 0.4); // where they meet, among the fields
  const group = new THREE.Group();
  group.visible = false;
  const hood = new THREE.ConeGeometry(0.25, 0.55, 10).translate(0, 1.15, -0.02);
  const hoodMat = M.people.clone();
  hoodMat.color.set('#1d1a17');
  const bandits = Array.from({ length: story.bandits || 6 }, (_, i) => {
    const P = person(M, RAGS[i % RAGS.length]);
    const h = new THREE.Mesh(hood, hoodMat); h.castShadow = true; P.body.add(h);
    if (i % 2) P.flame = torch(M, P.l.hand);
    P.aim = weapon(M, P, 'club');
    P.lag = rand01(seed, 'band', i) * 2.2;
    group.add(P.root);
    return P;
  });
  // the last bandit carries the loot and drops it when they turn tail
  const sack = toolGeo('sack', M);
  const thief = bandits.length - 1; if (bandits[thief].flame) bandits[thief].flame.visible = false; bandits[thief].l.hand.add(sack);
  const dropped = toolGeo('sack', M);
  dropped.visible = false;
  group.add(dropped);
  const heroes = (story.cast || []).map((c) => ({ c, P: castPerson(M, JOBS[c.job]?.color || GUARD, c) }));
  // the guards on the ends of the line: named guards when there are some (owner 2026-10-25), in the guards' blue
  const guards = Array.from({ length: story.guards || 2 }, (_, i) => ({ c: null, g: story.guardCast?.[i] || null, P: person(M, GUARD) }));
  const defenders = [...heroes, ...guards];
  const duels = Math.min(defenders.length, bandits.length - 1, 4), LAT = [2.2, 0.75, -0.7, -2.1]; // (across the track, the nearest to us first)
  defenders.forEach((d, i) => { bareBack(d.P); d.aim = weapon(M, d.P, 'sword'); d.lat = LAT[i] ?? -3.2 - i; d.off = [0, 0.8, -0.5, 0.5][i] ?? 0; group.add(d.P.root); });
  bandits.forEach((B, i) => { B.lat = i < duels ? LAT[i] : (i - duels) * 1.5 - 1.2; B.off = i < duels ? defenders[i].off : 0; });
  for (const k of [sack, dropped]) k.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set('#a08a62'); o.material.emissive?.set('#000000'); } }); // (a white sack by the torches glared like a lamp)
  const flash = sparks(group, 4);
  // torchlight that travels with the bandits, and a cool moonlight fill so everybody stays readable
  const light = new THREE.PointLight('#ffa860', 34, 30, 1.6);
  group.add(light);
  const moon = new THREE.HemisphereLight('#c3d0ea', '#4a3c28', 2.1);
  group.add(moon);
  const labels = heroes.map((h) => castTag(h.c, 'Hero of the day'));
  const guardTags = guards.filter((d) => d.g).map((d) => ({ d, tag: castTag(d.g) }));
  labels.push(...guardTags.map((x) => x.tag));
  const P = new THREE.Vector3();
  const place = (obj, s, lateral, back) => {
    const [x, z, ang] = pl.at(Math.max(0, Math.min(pl.total, s)));
    P.set(x - Math.sin(ang) * lateral, 0, z + Math.cos(ang) * lateral);
    P.y = yFn(P.x, P.z);
    if (obj) { obj.position.copy(P); obj.rotation.y = -ang - Math.PI / 2 + (back ? Math.PI : 0); }
    return ang;
  };
  const meet = place(null, sM, 0);
  const M0 = P.clone(), tan = new THREE.Vector3(Math.cos(meet), 0, Math.sin(meet)), nrm = new THREE.Vector3(-Math.sin(meet), 0, Math.cos(meet));
  const club = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.035, 0.95, 9), M.wood); club.castShadow = true; club.visible = false; group.add(club);
  const MEET = 0.11, FLEE = 0.72, SIDE = 1; // (when they meet, when the bandits run; the side of the track we look from)
  return {
    group,
    labels,
    banner: 'Bandits attack!',
    phase: 0.735, // at dusk (the timeline's own value for night stories is replaced by this one)
    focus: M0.clone().setY(M0.y + 1),
    cam(u) {
      // from the side of the track, a little behind the defenders: they come from the left, the bandits from the right, and meet before us
      const end = ease(clamp01((u - FLEE - 0.08) / 0.12)), pos = M0.clone().addScaledVector(tan, -1.9 + 0.8 * u - 0.6 * end).addScaledVector(nrm, SIDE * (6.9 - 0.9 * ease(clamp01(u / 0.4)) - 0.4 * end));
      pos.y = yFn(pos.x, pos.z) + 2.1;
      return { pos, look: M0.clone().addScaledVector(tan, 0.55 + 1.0 * ease(clamp01((u - 0.3) / 0.3)) + 1.3 * ease(clamp01((u - FLEE + 0.03) / 0.06)) - 2.6 * ease(clamp01((u - FLEE - 0.09) / 0.09))).setY(M0.y + 1.05), fov: 52 };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      light.visible = moon.visible = group.visible;
      if (!group.visible) return;
      const D = t1 - t0, u = (t - t0) / D, T = u * D, meetT = MEET * D, fightT = T - meetT, STROKE = 0.92;
      const press = 1.2 * ease(clamp01((u - MEET) / (FLEE - MEET))); // (the defenders win ground)
      let cx = 0, cz = 0;
      bandits.forEach((B, i) => {
        const run = Math.min(0, fightT), go = Math.max(0, T - (FLEE * D + 0.13 * ((i * 3) % 5) + (i === 0 ? 0.55 : 0))), back = i < duels ? 0 : 1.9 + 0.5 * (i % 2);
        B.s = sM + 0.75 + B.off + back + press - run * 2.1 + go * go * 1.2 + go * 3.4; B.give = 0; B.go = go;
        B.up = go > 0; place(B.root, B.s, B.lat, go > 0.12);
        if (run < 0 || go > 0) stride(B, B.s * 3.2 + i, 0.85, { arms: false }); else stance(B, 0, t + i);
        B.body.rotation.set(go > 0 ? 0.24 : run < 0 ? 0.18 : 0.08, 0, 0);
        const w = Math.sin(t * 9 + i * 2);
        if (go > 0) { reach(B, 'r', new THREE.Vector3(0.42, 1.62 + 0.14 * w, 0.2)); reach(B, 'l', new THREE.Vector3(-0.42, 1.62 - 0.14 * w, 0.2)); B.aim(0.3, 1, -0.2 + 0.3 * w); }
        else { reach(B, 'r', new THREE.Vector3(0.4, 1.7 + 0.12 * w, 0.12)); B.aim(0.25, 1, 0.15 + 0.35 * w); reach(B, 'l', new THREE.Vector3(-0.4, B.flame ? 1.5 : 0.8, 0.28)); }
        if (B.flame) flicker(B.flame, t, i);
      });
      defenders.forEach((d, i) => {
        const run = Math.min(0, fightT), won = Math.max(0, T - FLEE * D - 0.25), s = sM - 0.75 + d.off + press + run * 2.4 + [0.7, -0.7, 1.4, -1.6][i % 4] * ease(clamp01(won / 0.6));
        d.s = s; place(d.P.root, s, d.lat - (won > 0 ? 0.9 * ease(clamp01(won / 0.6)) * (i === 0) : 0), true);
        if (run < 0) { stride(d.P, s * 3 + i, 0.85, { arms: false }); d.P.body.rotation.set(0.18, 0, 0); reach(d.P, 'r', new THREE.Vector3(0.38, 1.62, 0.2)); d.aim(0.1, 1, 0.35); reach(d.P, 'l', new THREE.Vector3(-0.34, 1.05, 0.3)); }
        else if (won > 0) { // they are gone: everybody turns to us, the swords go up
          const k = ease(clamp01(won / 0.45)), w = Math.sin(t * 9 + i), y0 = d.P.root.rotation.y; d.P.root.rotation.y = y0 + SIDE * 1.75 * k; legPose(d.P, 0, 0, 0); legPose(d.P, 1, 0, 0); d.P.root.position.y += 0.16 * k * Math.abs(Math.sin(t * 6.5 + i)); d.P.body.rotation.set(-0.06 * k, 0, 0);
          reach(d.P, 'r', new THREE.Vector3(0.36, 1.2 + 0.8 * k + 0.05 * w, 0.2)); d.aim(0.15 + 0.15 * w, 1, 0.1); reach(d.P, 'l', new THREE.Vector3(-0.38, 1.0 + 0.95 * k - 0.05 * w, 0.15));
        } else stance(d.P, 0, t + i);
      });
      // the blows, each pair in its own time, the two taking turns; the first one's opponent goes down on his back before they run
      for (let i = 0; i < 4; i++) {
        const A = defenders[i], B = bandits[i], x = fightT / STROKE + i * 0.43, n = Math.floor(x), f = x - n;
        let age = -1; const on = i < duels && fightT > 0 && B.go <= 0 && T < FLEE * D + 0.25;
        const DOWN = FLEE * D - 1.15, fell = i === 0 ? clamp01((T - DOWN) / 0.32) : 0;
        if (on && !fell) {
          const mine = n % 2 === 0; if (mine) blow(A.P, B, A.aim, B.aim, f, n); else blow(B, A.P, B.aim, A.aim, f, n);
          const hit = metAt(f), push = hit >= 0 ? 0.16 * Math.sin(Math.min(1, hit / 0.4) * Math.PI) : 0; place(mine ? B.root : A.P.root, mine ? B.s + push : A.s - push, mine ? B.lat : A.lat, !mine); stance(mine ? B : A.P, push * 5, t + i);
          age = hit >= 0 ? hit * STROKE : -1;
        } else if (i === 0 && fell && B.go <= 0) { // on his back in the dust, the feet in the air
          B.root.position.addScaledVector(tan, 0.95 * ease(fell)); B.root.position.y += 0.12 * ease(fell) - 0.32 * fell * (fell > 0.99 ? 1 : 0) + 0.35 * Math.sin(Math.PI * fell); B.root.rotation.x = 0; B.body.rotation.x = -1.35 * ease(fell); const kick = Math.sin(t * 13); legPose(B, 0, -1.7 * fell + 0.3 * kick, 0.5); legPose(B, 1, -1.5 * fell - 0.3 * kick, 0.5); B.root.position.y -= 0.3 * ease(fell);
          reach(B, 'r', new THREE.Vector3(0.55, 1.0, -0.4)); reach(B, 'l', new THREE.Vector3(-0.55, 1.0, -0.4)); reach(A.P, 'r', new THREE.Vector3(0.2, 1.3, 0.55)); A.aim(0, 0.05, 1); reach(A.P, 'l', new THREE.Vector3(-0.34, 1.0, 0.2)); // (his club has flown off)
        }
        if (i === 0) { const fl = clamp01((T - DOWN) / 0.8); B.aim.g.visible = fl <= 0; club.visible = fl > 0; if (fl > 0) { place(club, B.s0 ?? (B.s0 = B.s), B.lat, false); club.position.addScaledVector(tan, 1.6 * fl).addScaledVector(nrm, SIDE * 1.1 * fl); club.position.y += 1.3 * (1 - fl) + 3.6 * fl * (1 - fl) + 0.07; club.rotation.set(1.57, 0, 0.6 + 15 * fl * (1 - 0.0 * fl)); if (fl < 0.12) age = fl; } }
        const at = on || age >= 0 ? (A ? A.P.root.position.clone().lerp(B.root.position, 0.52).setY(A.P.root.position.y + 1.42) : null) : null; flash.burst(i, at || M0, at ? age : -1);
      }
      flash.end();
      bandits.forEach((B) => { cx += B.root.position.x; cz += B.root.position.z; });
      const left = bandits[thief].go > 0; sack.visible = !left; dropped.visible = left;
      if (left) { const q = clamp01(bandits[thief].go / 0.35); place(dropped, sM + 0.75 + press + 1.9 + 0.5 * (thief % 2), bandits[thief].lat, false); dropped.position.y += 0.25 + 0.7 * (1 - q * q); }
      light.position.set(cx / bandits.length, M0.y + 4.6, cz / bandits.length).lerp(new THREE.Vector3(M0.x, M0.y + 4.6, M0.z).addScaledVector(nrm, SIDE * 3.4), 0.6);
      heroes.forEach((h, k) => labels[k].pos.copy(h.P.root.position).add(new THREE.Vector3(0, 2.3 + k * 0.5, 0)));
      guardTags.forEach(({ d, tag }) => tag.pos.copy(d.P.root.position).add(new THREE.Vector3(0, 2.3, 0)));
    },
  };
}
