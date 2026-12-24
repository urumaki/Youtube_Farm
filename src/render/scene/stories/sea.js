// Two serious one-shot stories at the dock (owner 2026-12-14, the owner's pick of Claude's ideas; the regatta's pier frame,
// regatta.js `pierFrame`; src/sim/stories.js, `draft` until approved):
//  - seastorm: night, rain, the water heaving; a named fisherman's boat tossed out on the river, his lantern swinging; on the
//    end of the pier named villagers hold up lanterns and ring the bell to guide him, and he fights his way in, one oar
//    lost, to their arms.
//  - lastvoyage: sunset; the old fisherman (a named fisherman, the town's oldest) rows out for the last time, casts his net
//    once more, rows back, and on the pier hands his oars to a young named fisherman while the others take off their hats.
import * as THREE from 'three';
import { WATER_LEVEL } from '../../../sim/world.js';
import { JOBS } from '../../../sim/tiers.js';
import { cylGeo, boxGeo } from '../kit.js';
import { rig, toolGeo, particles } from '../work.js';
import { rowboat } from '../away.js';
import { castTag, ease, clamp01, castPerson, flameMaterial, flicker } from './common.js';
import { pierFrame } from './regatta.js';
import { rand01 } from '../../../sim/prng.js';

const span = (u, a, b) => clamp01((u - a) / (b - a));

function boatWith(M, c) {
  const boat = new THREE.Group();
  boat.add(rowboat(M));
  const R = rig(M, JOBS[c?.job]?.color || JOBS.fisherman?.color || '#5a6a7a', { seated: true });
  R.root.position.set(0, -0.04, -0.3);
  R.root.rotation.y = Math.PI;
  boat.add(R.root);
  const oars = [-1, 1].map((s) => { const o = new THREE.Mesh(cylGeo(0.025, 0.025, 2.2, 5).rotateZ(Math.PI / 2).translate(s * 1.0, 0.5, -0.3), M.wood); boat.add(o); return o; });
  return { boat, R, oars };
}
const lantern = (M) => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(boxGeo(0.14, 0.2, 0.14), M.iron));
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), flameMaterial('#ffcf6a')); g.add(f);
  return { g, f };
};

// ------------------------------------------------------------------ the storm
export function buildSeaStorm({ story, w, M, buildings, seed }) {
  const d = buildings.items.dock;
  if (!d?.pier) return null;
  const { at, deckY } = pierFrame(d, w);
  const sn = Number(seed || 1);
  const group = new THREE.Group(); group.visible = false;
  const fC = story.fisher || { name: null, job: 'fisherman' };
  const B = boatWith(M, fC);
  group.add(B.boat);
  const bl = lantern(M); bl.g.position.set(0, 1.4, -1.3); B.boat.add(bl.g);
  const boatLight = new THREE.PointLight('#ffb066', 0, 10, 1.5); bl.g.add(boatLight);
  // the bell on a post at the end of the pier
  const post = new THREE.Mesh(cylGeo(0.06, 0.07, 2.6, 6).translate(0, 1.3, 0), M.woodDark); post.position.copy(at(-0.2, 0.9, deckY)); group.add(post);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 0.3, 10, 1, true), new THREE.MeshStandardMaterial({ color: '#b8892e', metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }));
  bell.position.copy(at(-0.2, 0.9, deckY + 2.35)); group.add(bell);
  const crowd = (story.crowd || []).slice(0, 4).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || '#6a5a4a', c);
    P.root.position.copy(at(-0.7 - (i % 2) * 1.0, -1.4 + Math.floor(i / 2) * 1.2, deckY));
    P.root.lookAt(at(10, 6, deckY));
    group.add(P.root);
    const L = lantern(M); L.g.position.set(0, -0.15, 0); P.r.hand.add(L.g);
    return { P, L, tag: { ...castTag(c), P } };
  });
  const pierLight = new THREE.PointLight('#ffb066', 0, 14, 1.5); pierLight.position.copy(at(-0.8, 0, deckY + 2.2)); group.add(pierLight);
  // rain over the water
  const NR = 220, rain = particles(NR, '#9fb4c8', 0.06, false); group.add(rain);
  // whitecaps round the boat
  const NC = 40, caps = particles(NC, '#e8eef2', 0.18, false); group.add(caps);
  const tag = { ...castTag(fC, 'Out in the storm'), P: B.R, h: 1.7 };
  const labels = [];
  const LOST = 0.35, HOME = 0.86;
  const tmp = new THREE.Vector3();
  return {
    group, labels, banner: null, phase: 0.72, fog: 0.02,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < HOME ? 'A storm on the water!' : 'Home safe!'),
    focus: at(6, 8, WATER_LEVEL + 0.8),
    // low over the water beside the pier, the crowd at the side of the frame, the boat coming at us
    cam: (u) => ({ pos: at(3.9 - 0.4 * u, -7 + 0.4 * u, WATER_LEVEL + 2.4), look: at(3.1 - 3.2 * ease(u), 6 - 5.7 * ease(u), WATER_LEVEL + 1.1 + 0.85 * ease(u)), fov: 46 + 5 * ease(u) }),
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) { boatLight.intensity = 0; pierLight.intensity = 0; return; }
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the boat: far out, pitching and rolling, slowly fought in to the pier's end
      const k = ease(span(u, 0.05, HOME));
      const heave = 0.35 * Math.sin(t * 2.3) * (1 - 0.7 * k);
      const p = at(4 - 3 * k + 0.8 * Math.sin(t * 0.9) * (1 - k), 10 - 9 * k, WATER_LEVEL + 0.14 + heave);
      B.boat.position.copy(p);
      const q = at(4 - 3 * k, 10 - 9 * k - 1, WATER_LEVEL);
      B.boat.rotation.set(0.25 * Math.sin(t * 2.3 + 1) * (1 - 0.7 * k), Math.atan2(q.x - p.x, q.z - p.z), 0.35 * Math.sin(t * 1.7) * (1 - 0.7 * k));
      const r = Math.sin(t * 5);
      B.R.r.g.rotation.set(-1.2 + 0.6 * r, 0, -0.3); B.R.l.g.rotation.set(u > LOST ? -1.4 + 0.6 * r : -1.2 + 0.6 * r, 0, 0.3);
      B.R.body.rotation.x = -0.25 * r;
      B.oars[0].visible = u < LOST; // one oar torn away by a wave
      flicker(bl.f, t, 2);
      bl.g.rotation.z = 0.5 * Math.sin(t * 3);
      boatLight.intensity = 6 * (1 - 0.85 * k); // (faint by the pier: its posts would glare)
      pierLight.intensity = 1.1 * (1 + 0.1 * Math.sin(t * 11));
      bell.rotation.z = 0.5 * Math.sin(t * 7);
      // the crowd: lanterns high, waving
      crowd.forEach(({ P, L }, i) => {
        const wave = Math.sin(t * 4 + i);
        P.r.g.rotation.set(-2.7 + 0.2 * wave, 0, -0.2);
        P.l.g.rotation.set(u > HOME ? -2.5 : -0.4, 0, 0.3);
        flicker(L.f, t, i);
      });
      // rain and whitecaps
      const rp = rain.geometry.attributes.position;
      for (let i = 0; i < NR; i++) { const a = rand01(sn, 'sr', i), b = rand01(sn, 'sr', i, 1); const y = ((rand01(sn, 'sr', i, 2) * 8 - t * 14) % 8 + 8) % 8; tmp.copy(at(-4 + a * 14, -8 + b * 26, WATER_LEVEL + y)); rp.setXYZ(i, tmp.x, tmp.y, tmp.z); }
      rp.needsUpdate = true;
      const cp = caps.geometry.attributes.position;
      for (let i = 0; i < NC; i++) { const a = rand01(sn, 'sc', i) * Math.PI * 2, rr = 1 + rand01(sn, 'sc', i, 1) * 3.5; tmp.copy(p).add(new THREE.Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr)); tmp.y = WATER_LEVEL + 0.05 + 0.15 * Math.max(0, Math.sin(t * 3 + i)); cp.setXYZ(i, tmp.x, tmp.y, tmp.z); }
      cp.needsUpdate = true;
      tag.sub = u > HOME ? 'Home safe!' : u > LOST ? 'One oar left!' : 'Out in the storm';
      labels.push(tag, ...crowd.slice(0, 2).map((c) => c.tag));
      group.updateMatrixWorld(true);
      for (const l of labels) { l.P.root.getWorldPosition(l.pos); l.pos.y += l.h ?? 2.3; }
    },
  };
}

// ------------------------------------------------------------------ the old fisherman's last voyage
export function buildLastVoyage({ story, w, M, buildings }) {
  const d = buildings.items.dock;
  if (!d?.pier) return null;
  const { at, deckY } = pierFrame(d, w);
  const group = new THREE.Group(); group.visible = false;
  const oC = story.old || { name: null, job: 'fisherman' };
  const B = boatWith(M, oC);
  // a white beard on the old man
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.25, 8).rotateX(Math.PI).translate(0, 0.98, 0.16), new THREE.MeshStandardMaterial({ color: '#e8e4dc', roughness: 1 }));
  B.R.body.add(beard);
  group.add(B.boat);
  const net = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#6b5636', wireframe: true, transparent: true, opacity: 0.95 }));
  group.add(net); net.visible = false;
  const yC = story.young || { name: null, job: 'fisherman' };
  const Y = castPerson(M, JOBS[yC.job]?.color || '#5a6a7a', yC);
  Y.root.position.copy(at(-0.45, 0.5, deckY)); group.add(Y.root);
  const gift = new THREE.Group(); group.add(gift); gift.visible = false; // the two oars, from the old man's hands up into the young one's
  for (const s of [-1, 1]) gift.add(new THREE.Mesh(cylGeo(0.03, 0.03, 2.0, 6).rotateZ(Math.PI / 2).translate(s * 0.12, s * 0.035, 0), M.wood), new THREE.Mesh(boxGeo(0.42, 0.13, 0.03).translate(s * 1.2, s * 0.035, 0), M.wood));
  const mid = (P, out) => { P.root.updateWorldMatrix(true, true); P.r.hand.getWorldPosition(out); P.l.hand.getWorldPosition(tmp); out.add(tmp).multiplyScalar(0.5); return group.worldToLocal(out); };
  const handA = new THREE.Vector3(), handB = new THREE.Vector3();
  const crowd = (story.crowd || []).slice(0, 3).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || '#6a5a4a', c);
    P.root.position.copy(at(-1.5 - (i % 2) * 0.9, -1.0 + i * 0.9, deckY)); group.add(P.root);
    return { P, tag: { ...castTag(c), P } };
  });
  const oTag = { ...castTag(oC, 'Fifty years on the water'), P: B.R, h: 1.7 }, yTag = { ...castTag(yC, 'The new fisherman'), P: Y };
  const labels = [];
  const OUT = 0.24, CAST = [0.24, 0.42], BACK = 0.66, GIVE = 0.76;
  const tmp = new THREE.Vector3();
  return {
    group, labels, banner: null, phase: 0.42,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < BACK ? "The old fisherman's last voyage" : 'The oars pass on'),
    focus: at(3, 5, WATER_LEVEL + 0.8),
    cam: (u) => { const k = ease(span(u, CAST[1], BACK)); return { pos: at(3.7 + 1.0 * k, -6.2 + 0.9 * k, WATER_LEVEL + 2.2 + 0.9 * k), look: at(1.6 + 0.8 * ease(span(u, 0, OUT)) - 1.9 * k, 5 - 4.5 * k, WATER_LEVEL + 1.1 + 1.05 * k), fov: 46 + 3 * k }; },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the boat rows out from the pier, stops, the net is cast, rows back
      const go = ease(span(u, 0, OUT)), back = ease(span(u, CAST[1], BACK));
      const s = 1 + 6 * go - 6 * back, x = 1.2 + 2.0 * go - 2.0 * back;
      const p = at(x, s, WATER_LEVEL + 0.03 * Math.sin(t * 2));
      B.boat.position.copy(p);
      B.boat.rotation.set(0, Math.atan2(...(() => { const q = at(x, s + (u < CAST[1] ? 1 : -1), WATER_LEVEL); return [q.x - p.x, q.z - p.z]; })()), 0.03 * Math.sin(t * 2.5));
      const rowing = (u < OUT) || (u > CAST[1] && u < BACK);
      const r = rowing ? Math.sin(t * 4) : 0;
      const casting = u > CAST[0] && u < CAST[1];
      B.R.r.g.rotation.set(casting ? -2.4 + 1.6 * span(u, CAST[0], CAST[0] + 0.06) : u > GIVE ? -1.3 : -1.2 + 0.45 * r, 0, -0.3);
      B.R.l.g.rotation.set(casting ? -2.4 + 1.6 * span(u, CAST[0], CAST[0] + 0.06) : -1.2 + 0.45 * r, 0, 0.3);
      B.R.body.rotation.x = -0.15 * r;
      B.oars.forEach((o) => { o.visible = u < GIVE; });
      // the net: spread on the water beside the boat
      net.visible = u > CAST[0] + 0.05 && u < CAST[1] + 0.05;
      if (net.visible) { net.position.copy(at(x - 1.9, s - 0.5, WATER_LEVEL + 0.1)); const g = span(u, CAST[0] + 0.05, CAST[0] + 0.12); net.scale.set(g, 0.18, g); }
      // the young fisherman takes the oars on the pier; the others take off their hats
      gift.visible = u > GIVE;
      
      Y.root.lookAt(B.boat.position.x, Y.root.position.y, B.boat.position.z);
      const has = ease(span(u, GIVE + 0.05, GIVE + 0.12)), bow = ease(span(u, BACK, GIVE)) * (1 - 0.8 * has);
      Y.body.rotation.x = 0.5 * bow;
      Y.r.g.rotation.set(-0.2 - 0.8 * ease(span(u, BACK, GIVE)), 0, 0); Y.l.g.rotation.copy(Y.r.g.rotation);
      // he turns to the pier and holds the oars up
      const turn = ease(span(u, BACK, GIVE));
      B.R.root.rotation.y = Math.PI * (1 + turn);
      if (turn > 0) { B.R.body.rotation.x = 0; B.R.r.g.rotation.set(-1.3 - 1.1 * turn, 0, 0); B.R.l.g.rotation.set(-1.3 - 1.1 * turn, 0, 0); }
      if (gift.visible) { group.updateMatrixWorld(true); mid(B.R, handA); mid(Y, handB); gift.position.lerpVectors(handA, handB, has); gift.rotation.y = Y.root.rotation.y; }
      crowd.forEach(({ P }, i) => {
        P.root.lookAt(B.boat.position.x, P.root.position.y, B.boat.position.z);
        const off = u > BACK;
        P.r.g.rotation.set(off ? -1.4 : -0.2, 0, off ? -0.3 : 0);
        if (P.hat) P.hat.visible = !off;
        P.body.rotation.x = off ? 0.25 : 0;
      });
      labels.push(oTag, ...(u > BACK - 0.1 ? [yTag] : []), ...crowd.slice(0, 1).map((c) => c.tag));
      group.updateMatrixWorld(true);
      for (const l of labels) { l.P.root.getWorldPosition(l.pos); l.pos.y += l.h ?? 2.3; }
    },
  };
}
