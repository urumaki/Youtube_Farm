// The eclipse the second time (owner 2026-12-21: an event that comes back is never told the same way twice running): nobody is
// afraid any more, the kingdom has made a feast of it. Benches in the square and everybody with a piece of smoked glass; the
// count down with the wise one on the barrel; the hens think it is night and file off to bed; in the dark of the total
// eclipse the town dances round the fire; and when the light is back one villager comes out of a barrel in a nightcap and
// wishes everybody a good morning. The square, the sun and the moon are eclipse.js's and env.js's.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo } from '../kit.js';
import { nod } from '../work.js';
import { stride, legPose, castTag, bonfire, ease, clamp01, castPerson } from './common.js';
import { chicken } from './quarrel.js';
import { square, mesh, put, still, wiseOf, C, BARREL } from './eclipse.js';

export const FAIR_SHOTS = [['seats', 0, 4.5], ['count', 4.5, 9], ['roost', 9, 13.5], ['dance', 13.5, 18.5], ['morning', 18.5, 23.5]];
const FOOTER = 'Subscribe to join the kingdom';
const lerp = THREE.MathUtils.lerp;
const span = (u, a, b) => clamp01((u - a) / (b - a));
const say = (at, a, b) => (t, t0, t1) => ((t - t0) / (t1 - t0) < at ? a : b);
// how far the moon is over the sun through each shot (0 none, 1 total)
const COVER = {
  seats: (u) => lerp(0.05, 0.3, u),
  count: (u) => lerp(0.35, 0.86, u),
  roost: (u) => lerp(0.86, 0.96, u),
  dance: (u) => Math.min(1, lerp(0.97, 1.1, u)),
  morning: (u) => lerp(1, 0.35, ease(Math.min(1, u * 1.6))),
};
// two benches facing the sun (+x), four on each
const SEAT = (i) => [C.x + (i < 4 ? 0.9 : -0.8), C.z - 1.9 + (i % 4) * 1.15];

/** One shot of the second eclipse. */
export function fairShot(args) {
  const shot = args.story.shot, sq = FAIR_SHOTS.some((s) => s[0] === shot) ? square(args, shot) : null;
  if (!sq) return null;
  const { story, M } = args, { st, group, sun, crowd } = sq, at = (x, y, z) => st.toWorld(x, y, z), cover = COVER[shot];
  const FIRE = new THREE.Vector3(C.x, 0, C.z);
  const sky = (from, k) => from.clone().addScaledVector(sun, k);
  const wiseC = wiseOf(story), W = castPerson(M, JOBS[wiseC.job]?.color || JOBS.scholar.color, wiseC);
  group.add(W.root);
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1d1a17', roughness: 0.15, transparent: true, opacity: 0.85 });
  const glass = (hand) => { const g = new THREE.Group(); mesh(boxGeo(0.26, 0.2, 0.015), glassMat, g); for (const y of [-0.11, 0.11]) mesh(boxGeo(0.3, 0.025, 0.03), M.wood, g, 0, y, 0); g.position.set(0, -0.1, 0.1); g.rotation.x = Math.PI / 2; hand.add(g); return g; };
  const seated = shot === 'seats' || shot === 'count';
  if (seated) {
    for (const x of [C.x + 0.9, C.x - 0.8]) {
      mesh(boxGeo(0.42, 0.08, 4.9), M.wood, group, x, 0.46, C.z - 0.17);
      for (const z of [-2.3, 0, 2.0]) mesh(boxGeo(0.34, 0.44, 0.09), M.woodDark, group, x, 0.22, C.z + z - 0.05);
    }
    for (const x of crowd) glass(x.P.r.hand);
  }
  // the hens and their house, a ladder up to its door
  const HOUSE = new THREE.Vector3(1.4, 0, -1.7), hens = [];
  if (shot === 'roost') {
    const h = new THREE.Group();
    h.position.copy(HOUSE);
    group.add(h);
    for (const x of [-0.7, 0.7]) for (const z of [-0.5, 0.5]) mesh(boxGeo(0.1, 0.8, 0.1), M.woodDark, h, x, 0.4, z);
    mesh(boxGeo(1.7, 1.0, 1.3), M.wood, h, 0, 1.25, 0);
    mesh(boxGeo(0.5, 0.55, 0.03), new THREE.MeshBasicMaterial({ color: '#0b0806' }), h, 0, 1.08, 0.66);
    for (const s of [-1, 1]) { const r = mesh(boxGeo(1.2, 0.07, 1.6), M.hay, h, s * 0.48, 2.02, 0); r.rotation.z = -s * 0.65; }
    const ladder = mesh(boxGeo(0.5, 0.05, 1.75), M.woodDark, h, 0, 0.42, 1.35);
    ladder.rotation.x = 0.51;
    for (let i = 0; i < 7; i++) { const c = chicken(M); c.scale.setScalar(1.15); group.add(c); hens.push(c); }
    const l = new THREE.PointLight('#ffc27a', 9, 9, 1.4);
    l.position.set(HOUSE.x + 1.6, 2.4, HOUSE.z + 3.4);
    group.add(l);
  }
  const fire = shot === 'dance' ? bonfire(group, M, FIRE, 60) : null;
  // the sleeper: in a barrel behind them, a nightcap, a candle
  const nap = shot === 'morning' ? crowd[2] : null, NAP = new THREE.Vector3(C.x + 4.4, 0, C.z + 0.4), nb = new THREE.Group();
  if (nap) {
    nb.position.copy(NAP);
    group.add(nb);
    const pts = [0, 0.5, 1].map((k) => new THREE.Vector2(0.44 + 0.06 * Math.sin(Math.PI * k), k * 1.0));
    const b = mesh(new THREE.LatheGeometry(pts, 14), M.wood.clone(), nb); b.material.side = THREE.DoubleSide;
    for (const y of [0.15, 0.85]) mesh(new THREE.TorusGeometry(0.47, 0.022, 6, 20).rotateX(Math.PI / 2), M.iron, nb, 0, y, 0);
    nap.P.hat.visible = false;
    const cap = mesh(new THREE.ConeGeometry(0.19, 0.5, 10).translate(0, 0.2, 0), M.clothIvory, nap.P.head.parent, 0, 0, 0);
    cap.position.copy(nap.P.head.position).add(new THREE.Vector3(0, 1.13, -0.05)); cap.rotation.x = -0.5; // (the head's origin is at the hips)
    mesh(new THREE.SphereGeometry(0.06, 8, 6), M.clothRed, cap, 0, 0.46, 0);
  }
  const cast = crowd.filter((x) => x.c), pick = { seats: cast.slice(0, 4), count: cast.slice(0, 3), roost: [], dance: cast.slice(0, 4), morning: nap?.c ? [nap] : [] }[shot];
  const labels = pick.map((x) => ({ x, ...castTag(x.c) }));
  if (wiseC.name && shot !== 'roost' && shot !== 'morning') labels.unshift({ x: { P: W }, ...castTag(wiseC) });
  const cams = {
    seats: (u) => ({ pos: at(C.x + 7.6 - 0.8 * u, 1.75, C.z - 1.6 + 1.4 * u), look: at(C.x, 1.2, C.z - 0.1), fov: 52 }),
    // over their heads up to the sun, half eaten
    count: (u) => { const p = new THREE.Vector3(-5.4 + 0.5 * u, 1.9, 0.5), k = ease(span(u, 0.25, 0.85)); return { pos: at(p.x, p.y, p.z), look: at(...new THREE.Vector3(BARREL.x, 1.8, BARREL.z - 1.2).lerp(sky(p, 12), k).toArray()) }; },
    roost: (u) => ({ pos: at(HOUSE.x + 3.6 - 0.8 * u, 1.55, HOUSE.z + 5.2 - 0.6 * u), look: at(HOUSE.x + 0.1, 0.95, HOUSE.z + 1.0), fov: 50 }),
    // the black sun and its ring, then down to the dance
    dance: (u) => { const p = new THREE.Vector3(C.x - 7.2 + 0.6 * u, 2.3, C.z + 0.8), k = ease(span(u, 0.14, 0.42)); return { pos: at(p.x, p.y, p.z), look: at(...sky(p, 12).lerp(new THREE.Vector3(C.x, 1.1, C.z), k).toArray()) }; },
    morning: (u) => ({ pos: at(NAP.x + 4.4 - 0.6 * u, 1.75, NAP.z + 1.7 - 0.4 * u), look: at(NAP.x - 0.8, 1.35, NAP.z - 0.2), fov: 50 }),
  };
  const texts = { seats: say(0.55, 'Eclipse day!', 'The best seats in the kingdom'), count: say(0.5, 'Five... four... three...', 'Two... one...'), roost: say(0.6, 'The hens think it is night', 'Good night, hens.'), dance: say(0.32, 'A total eclipse', 'Dance in the dark!'), morning: say(0.42, 'The sun is back!', 'Good morning, everybody!') };
  return {
    group, labels, banner: null, bannerAt: texts[shot], footer: FOOTER, phase: 0, quietTown: true, low: true, focus: at(C.x, 1.2, C.z), eclipseAt: cover, cam: cams[shot],
    update(t, t0, t1) {
      const on = t >= t0 && t < t1;
      group.visible = on;
      fire?.update(t, on);
      if (!on) return;
      const u = (t - t0) / (t1 - t0), T = t - t0;
      crowd.forEach((x) => {
        const { P, i } = x, ph = t * 8 + i * 1.7;
        still(P);
        P.root.visible = true;
        if (seated) {
          const [sx, sz] = SEAT(i);
          put(P, sx, sz, 1, 0, -0.2);
          legPose(P, 0, -1.5, 1.45); legPose(P, 1, -1.45, 1.35);
          const up = shot === 'count' || u > 0.45 + 0.04 * i;
          P.r.g.rotation.set(up ? -2.15 : -0.8, 0, up ? 0.12 : 0); // the glass before the eyes
          P.l.g.rotation.set(up && i % 3 === 0 ? -2.5 : -0.7, 0, 0.15);
          if (up) nod(P, -0.4); else P.root.rotation.y += 0.5 * Math.sin(t * 1.5 + i); // a chat with the neighbour
          if (shot === 'count' && Math.floor(T * 1.3) % 2 === 0) P.root.position.y += 0.04; // on every number
        } else if (shot === 'roost') {
          put(P, HOUSE.x - 3.4 + i * 0.95, HOUSE.z - 1.6 - (i % 2) * 0.6, 0.1, 1);
          P.r.g.rotation.set(i % 2 ? -1.5 : -0.6, 0, 0.2); // look at them!
          nod(P, 0.15);
        } else if (shot === 'dance') {
          // hand in hand round the fire
          const a = (i / 8) * Math.PI * 2 + T * 0.75, r = 2.35;
          put(P, FIRE.x + Math.cos(a) * r, FIRE.z + Math.sin(a) * r, -Math.cos(a) - 0.7 * Math.sin(a), -Math.sin(a) + 0.7 * Math.cos(a), 0.16 * Math.abs(Math.sin(t * 6 + (i % 2) * 1.57)));
          stride(P, t * 6 + i, 0.55, { arms: false });
          P.r.g.rotation.set(-0.5, 0, -1.25 - 0.15 * Math.sin(t * 6)); P.l.g.rotation.set(-0.5, 0, 1.25 + 0.15 * Math.sin(t * 6));
        } else if (x === nap) {
          const up = ease(span(u, 0.36, 0.5));
          put(P, NAP.x, NAP.z, 1, 0.25, lerp(-1.25, 0.12, up));
          P.root.visible = up > 0;
          P.legs.forEach((l) => { l.visible = false; });
          const st2 = u > 0.5 && u < 0.72 ? 1 : 0; // a long stretch, then a wave, then a look round
          P.r.g.rotation.set(st2 ? -2.9 : u >= 0.72 ? -2.5 : -2.8, 0, st2 ? -0.5 : u >= 0.72 ? -0.4 + 0.3 * Math.sin(t * 9) : 0.1);
          P.l.g.rotation.set(st2 ? -2.9 : u >= 0.72 ? -0.4 : -2.8, 0, st2 ? 0.5 : u >= 0.72 ? 0.3 : -0.1);
          nod(P, st2 ? -0.45 : 0);
        } else {
          // the others behind: cheering the sun, then all round to the barrel, laughing
          const turned = u > 0.52 + 0.02 * i, k = i > 2 ? i - 1 : i;
          put(P, NAP.x - 2.3 - (k % 2) * 0.8, NAP.z - 2.6 + k * 0.85, 1, 0, turned ? 0 : 0.2 * Math.abs(Math.sin(ph)));
          P.r.g.rotation.set(turned ? (k % 2 ? -1.5 : -0.9) : -2.8 + 0.3 * Math.sin(ph), 0, turned && !(k % 2) ? 0.6 : -0.2);
          P.l.g.rotation.set(turned ? -0.9 : -2.7, 0, turned ? -0.6 : 0.2);
          if (turned) P.body.rotation.x = 0.16 * Math.abs(Math.sin(t * 9 + i));
        }
      });
      // the wise one on the barrel: counting on the fingers, then beating time
      still(W);
      W.root.visible = shot !== 'roost' && shot !== 'morning';
      put(W, BARREL.x, BARREL.z, -1, -0.5, 0.85);
      const beat = Math.abs(Math.sin(t * (shot === 'dance' ? 6 : 4)));
      W.r.g.rotation.set(shot === 'seats' ? -2.6 : -2.3 - 0.5 * beat, 0, -0.4);
      W.l.g.rotation.set(shot === 'dance' ? -2.3 - 0.5 * beat : -0.5, 0, 0.35);
      // the hens in a file, up the ladder and in
      hens.forEach((c, i) => {
        const d = T * 1.05 - i * 0.62 + 1.2, L = 3.0; // metres along the path: the paving, then the ladder
        const z = d < L ? HOUSE.z + 2.2 + (L - d) : HOUSE.z + 2.2 - Math.min(1.7, (d - L) * 0.87), y = d < L ? 0 : Math.min(0.85, (d - L) * 0.5);
        c.position.set(HOUSE.x + 0.25 * Math.sin(Math.max(0, L - d) * 1.4), y + 0.05 * Math.abs(Math.sin(t * 11 + i)), z);
        c.rotation.set(0, Math.PI, 0.1 * Math.sin(t * 11 + i));
        c.visible = d < L + 1.75;
      });
      for (const l of labels) {
        l.pos.copy(l.x.P.root.position).setY(l.x.P.root.position.y + 2.35).applyMatrix4(group.matrix);
        l.hidden = !l.x.P.root.visible;
      }
    },
  };
}
