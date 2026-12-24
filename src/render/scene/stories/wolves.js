// Wolves come out of the western forest at night along the sawmill track; villagers with torches (named
// heroes in front) wave them off, the pack howls once and runs back into the trees. Nobody gets hurt.
import * as THREE from 'three';
import { polyline } from '../../../sim/world.js';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { wolf as wolfModel } from '../beasts.js';
import { person, stride, torch, flicker, castTag, clamp01, ease, castPerson } from './common.js';

const FOLK = ['#7a5b3a', '#5f6f7a', '#8a6d4f', '#6f7d4a'];

/** A grey wolf facing +z, legs on pivots, eyes that catch the torchlight. */
function wolf(seed, k) {
  const W = wolfModel({ coat: ['#6d6a66', '#5a5753', '#7c7770', '#4f4c49'][k % 4] });
  W.g.scale.setScalar(0.95 + rand01(seed, 'wolf', k) * 0.2);
  return W;
}

export function buildWolves({ story, w, M, seed, yFn }) {
  const track = w.tracks.find((r) => r.id === 'saw') || w.roads[0];
  const pl = polyline(track.pts);
  const sM = pl.total * 0.45; // where they meet, at the forest edge by the sawmill track
  const group = new THREE.Group();
  group.visible = false;
  const wolves = Array.from({ length: story.wolves || 5 }, (_, k) => {
    const W = wolf(seed, k);
    W.lat = (k / Math.max(1, (story.wolves || 5) - 1) - 0.5) * 5;
    W.lag = rand01(seed, 'wlag', k) * 2.5;
    group.add(W.g);
    return W;
  });
  const heroes = (story.cast || []).map((c) => ({ c, P: castPerson(M, JOBS[c.job]?.color || FOLK[0], c) }));
  // the folk with torches: named farmers and peasants when there are some (owner 2026-10-25)
  const folk = Array.from({ length: Math.max(2, 4 - heroes.length) }, (_, i) => {
    const f = story.folk?.[i] || null;
    return { c: null, f, P: castPerson(M, f ? JOBS[f.job]?.color || FOLK[i % FOLK.length] : FOLK[i % FOLK.length], f) };
  });
  const people = [...heroes, ...folk];
  people.forEach((d, i) => {
    d.flame = torch(M, d.P.r.hand);
    const k = d.c ? i : i - heroes.length;
    d.lat = d.c ? (heroes.length > 1 ? (k ? 0.7 : -0.7) : 0) : (k % 2 ? 1 : -1) * (1.9 + Math.floor(k / 2) * 1.2);
    d.lead = d.c ? 0.7 : 0;
    group.add(d.P.root);
  });
  const torchLight = new THREE.PointLight('#ffa65a', 16, 20, 1.6);
  const moon = new THREE.HemisphereLight('#8fa6d6', '#1c1a16', 1.3);
  const cold = new THREE.PointLight('#a9c2ff', 26, 18, 1.6); // the moon on the pack
  group.add(torchLight, moon, cold);
  const labels = heroes.map((h) => castTag(h.c, 'Hero of the day'));
  const folkTags = folk.filter((d) => d.f).map((d) => ({ d, tag: castTag(d.f) }));
  labels.push(...folkTags.map((x) => x.tag));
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
  return {
    group,
    labels,
    banner: 'Wolves in the night!',
    phase: 0.8,
    focus: M0.clone().setY(M0.y + 1),
    cam(u) {
      // behind the villagers, along the track: the pack comes out of the dark toward the camera
      const pos = M0.clone().addScaledVector(tan, -7.6 + 1.2 * u).addScaledVector(nrm, 0.35);
      pos.y = yFn(pos.x, pos.z) + 2.7 - 0.3 * u; // (the critic, 2026-12-24: the pack was a row of dots)
      return { pos, look: M0.clone().addScaledVector(tan, 3.0).setY(M0.y + 0.75), fov: 50 };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      torchLight.visible = moon.visible = cold.visible = group.visible;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0));
      const fled = u > 0.6;
      // the wolves walk this way (they come toward lower s), stop and howl, then run back to the trees
      wolves.forEach((W, k) => {
        let s, trot;
        if (u < 0.4) { s = sM + 8.5 + W.lag - (6.2 + W.lag) * ease(u / 0.4); trot = 1; }
        else if (!fled) { s = sM + 2.3 + 0.4 * ease((u - 0.4) / 0.2); trot = 0; }
        else { s = sM + 2.7 + (u - 0.6) * 30; trot = 1.6; }
        place(W.g, s, W.lat, fled);
        const ph = s * 4 + k;
        W.legs.forEach((l, j) => { l.rotation.x = trot * 0.5 * Math.sin(ph + (j === 0 || j === 3 ? 0 : Math.PI)); });
        W.g.position.y += trot * 0.04 * Math.abs(Math.sin(ph));
        // the leader lifts its head and howls while the pack stands
        const howl = !fled && u > 0.28 && k === Math.floor(wolves.length / 2);
        W.head.rotation.x = howl ? -0.9 : 0.1 * Math.sin(t * 3 + k);
        W.tail.rotation.x = fled ? 0.5 : 0;
      });
      let cx = 0, cz = 0;
      people.forEach((d, i) => {
        let s, amp;
        if (u < 0.4) { s = sM - 6.5 + 4.5 * (u / 0.4) + d.lead; amp = 0.5; }
        else { s = sM - 2 + d.lead + 0.8 * ease((u - 0.4) / 0.4); amp = 0; }
        place(d.P.root, s, d.lat, true);
        stride(d.P, s * 3 + i, amp, { arms: false });
        // torches high and waving once the wolves stand in front of them
        d.P.r.g.rotation.x = u > 0.38 ? -2.6 + 0.35 * Math.sin(t * 8 + i) : -1.4;
        d.P.l.g.rotation.x = -0.4;
        flicker(d.flame, t, i);
        cx += d.P.root.position.x; cz += d.P.root.position.z;
      });
      torchLight.position.set(cx / people.length, M0.y + 2.6, cz / people.length).addScaledVector(tan, 1.2);
      cold.position.copy(M0).addScaledVector(tan, 5.5).addScaledVector(nrm, -3).setY(M0.y + 3.5);
      heroes.forEach((h, k) => labels[k].pos.copy(h.P.root.position).add(new THREE.Vector3(0, 2.3 + k * 0.5, 0)));
      folkTags.forEach(({ d, tag }) => tag.pos.copy(d.P.root.position).add(new THREE.Vector3(0, 2.3, 0)));
    },
  };
}
