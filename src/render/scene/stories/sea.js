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
import { castTag, ease, clamp01, castPerson, legPose, flameMaterial, flicker } from './common.js';
import { pierFrame } from './regatta.js';
import { reach } from './masterpiece.js';
import { rand01 } from '../../../sim/prng.js';

const span = (u, a, b) => clamp01((u - a) / (b - a));

function boatWith(M, c) {
  const boat = new THREE.Group();
  boat.add(rowboat(M));
  const R = rig(M, JOBS[c?.job]?.color || JOBS.fisherman?.color || '#5a6a7a', { seated: true });
  R.root.position.set(0, -0.04, -0.3);
  R.root.rotation.y = Math.PI;
  boat.add(R.root);
  boat.children[0].children.filter((o, i) => i === 3 || i === 4).forEach((o) => { o.visible = false; }); // (the oars laid in the boat: here they are in his hands)
  R.root.position.y = -0.34; // (sitting on the bench)
  for (const o of R.root.children) if (o.isMesh) o.visible = false; // (or his feet come out under the boat)
  const oars = [0, 1].map(() => { const o = oarMesh(M); boat.add(o); return o; });
  return { boat, R, oars };
}
const oarMesh = (M) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 2.7, 6).translate(0, 0.95, 0), M.wood); o.add(new THREE.Mesh(boxGeo(0.17, 0.5, 0.03).translate(0, 2.35, 0), M.wood)); return o; };
const UP = new THREE.Vector3(0, 1, 0), lock = new THREE.Vector3(), hv = new THREE.Vector3();
/** Each oar runs from the rower's hand through its place on the side into the water; `dip` -1..1 lifts the blades; `free`: his hands are busy, the oars rest. */
function oarsFollow(B, group, dip, free = false) {
  group.updateMatrixWorld(true);
  B.oars.forEach((o, i) => {
    const arm = i ? B.R.l : B.R.r, sd = i ? -1 : 1;
    if (free) hv.set(sd * -0.24, 0.6, -0.85); else { arm.hand.getWorldPosition(hv); B.boat.worldToLocal(hv); }
    arm.g.getWorldPosition(lock); B.boat.worldToLocal(lock); const e = Math.sign(lock.x) || sd; // (the side of the shoulder: a hand past the middle put both oars on one side)
    lock.set(e * 0.62, 0.6 + (free ? 0.09 : 0.1) * dip, hv.z * 0.4 - 0.12); o.position.copy(hv); o.quaternion.setFromUnitVectors(UP, lock.sub(hv).normalize()); o.position.addScaledVector(lock, 0.3); // (the hand near the handle's end: the two handles crossed before him)
  });
}
const lantern = (M) => {
  const g = new THREE.Group(), glass = new THREE.MeshBasicMaterial({ color: '#ffc861' });
  g.add(new THREE.Mesh(boxGeo(0.16, 0.22, 0.16), glass)); // (lit glass between its iron corners, a roof, a ring to hold it by)
  for (const x of [-0.085, 0.085]) for (const z of [-0.085, 0.085]) { const p = new THREE.Mesh(boxGeo(0.025, 0.26, 0.025), M.iron); p.position.set(x, 0, z); g.add(p); }
  for (const [y, r] of [[0.14, 0.15], [-0.13, 0.13]]) { const c = new THREE.Mesh(y > 0 ? new THREE.ConeGeometry(r, 0.1, 4).rotateY(Math.PI / 4) : boxGeo(0.2, 0.03, 0.2), M.iron); c.position.y = y; g.add(c); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14), M.iron); ring.position.y = 0.22; g.add(ring);
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), flameMaterial('#ffcf6a')); g.add(f);
  return { g, f };
};

/** Somebody who stands at `at`, turned by `yaw`, bent forward by `lean`, the hands at `r` and `l` (their own frame). */
function standing(P, { at, yaw, lean = 0, r = new THREE.Vector3(0.37, 0.85, 0.1), l = new THREE.Vector3(-0.37, 0.85, 0.1) }) {
  P.root.position.copy(at); P.root.rotation.set(0, yaw, 0); P.body.rotation.set(lean, 0, 0); reach(P, 'r', r); reach(P, 'l', l);
}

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
  const bl = lantern(M); bl.g.position.set(0.36, 1.62, -1.12); bl.g.scale.setScalar(1.3); B.boat.add(bl.g);
  for (const g of [cylGeo(0.028, 0.035, 1.75, 6).translate(0.36, 1.13, -1.4), cylGeo(0.022, 0.022, 0.34, 6).rotateX(Math.PI / 2).translate(0.36, 1.98, -1.25)]) { const m = new THREE.Mesh(g, M.woodDark); m.castShadow = true; B.boat.add(m); } // (its pole at the stern)
  const boatLight = new THREE.PointLight('#ffb066', 0, 10, 1.5); bl.g.add(boatLight);
  // the bell on a post at the end of the pier
  const post = new THREE.Mesh(cylGeo(0.06, 0.07, 2.2, 6).translate(0, 1.1, 0), M.woodDark); post.position.copy(at(-0.2, 0.9, deckY)); group.add(post);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 0.3, 10, 1, true), new THREE.MeshStandardMaterial({ color: '#b8892e', metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }));
  bell.position.copy(at(-0.2, 0.9, deckY + 1.95)); group.add(bell);
  const crowd = (story.crowd || []).slice(0, 4).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || '#6a5a4a', c);
    P.root.position.copy(at([-1.0, -0.2, -1.3, -1.5][i], [0.1, 0.2, -0.6, -1.5][i], deckY));
    P.root.lookAt(at(10, 6, deckY));
    group.add(P.root);
    const L = lantern(M); L.g.scale.setScalar(1.5); group.add(L.g); // (hung from the fist: update())
    return { P, L, tag: { ...castTag(c), P } };
  });
  // one of them rings: a rope from the bell to the hands
  const rope = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#b89a68', roughness: 1 })); group.add(rope);
  const pierLight = new THREE.PointLight('#ffb066', 0, 14, 1.5); pierLight.position.copy(at(1.5, -1.9, deckY + 1.9)); group.add(pierLight);
  // the heaving water, over the river's own; the boat rides on it
  const swell = (x, z, t) => 0.5 + 0.25 * Math.sin(0.5 * x + 0.25 * z + t * 1.9) + 0.18 * Math.sin(0.75 * z - 0.2 * x - t * 1.6 + 1) + 0.07 * Math.sin(1.7 * x + 1.4 * z + t * 2.7);
  const mid = at(4, 9, WATER_LEVEL), seaGeo = new THREE.PlaneGeometry(56, 56, 90, 90).rotateX(-Math.PI / 2), seaCol = new Float32Array(seaGeo.attributes.position.count * 3); seaGeo.setAttribute('color', new THREE.BufferAttribute(seaCol, 3));
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 })); sea.position.set(mid.x, WATER_LEVEL + 0.02, mid.z); group.add(sea);
  // slanted rain, and the spray round the boat
  const NR = 420, rain = new THREE.InstancedMesh(boxGeo(0.014, 0.75, 0.014), new THREE.MeshBasicMaterial({ color: '#c3d2de', transparent: true, opacity: 0.42 }), NR); rain.frustumCulled = false; group.add(rain);
  const NC = 110, caps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 8, 6).scale(0.8, 1.7, 0.8), new THREE.MeshStandardMaterial({ color: '#c9d8e0', roughness: 0.6, transparent: true, opacity: 0.8 }), NC); caps.frustumCulled = false; group.add(caps);
  const mt = new THREE.Matrix4(), qt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0.32)), one = new THREE.Vector3(1, 1, 1), sc = new THREE.Vector3(), lostOar = oarMesh(M); group.add(lostOar);
  const ashore = castPerson(M, JOBS[fC.job]?.color || JOBS.fisherman?.color || '#5a6a7a', fC); group.add(ashore.root); // (the same fisherman, out of the boat)
  const tag = { ...castTag(fC, 'Out in the storm'), P: B.R, h: 1.7 };
  const labels = [], RING = crowd.length > 1 ? 0 : -1;
  const LOST = 0.3, HOME = 0.75, SAFE = 0.89;
  // his way in: from far out to the pier's very end, the last stretch as quick as the first (2026-12-27, the critic: a boat that stood still at "row, row!")
  const come = (u) => 0.4 * ease(span(u, 0.05, HOME)) + 0.6 * span(u, 0.05, HOME), wx = (k) => 4 - 2.75 * k, wz = (k) => 10.5 - 10.6 * k;
  const pale = new THREE.MeshStandardMaterial({ color: '#d2a566', roughness: 0.8, emissive: '#4a3010', emissiveIntensity: 0.5 }); for (const o of [...B.oars, lostOar]) { o.material = pale; o.children[0].material = pale; } // (the oar that is left: it was lost against the dark boat)
  const tmp = new THREE.Vector3();
  return {
    group, labels, banner: null, phase: 0.74, fog: 0.02,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < HOME + 0.02 ? 'A storm on the water!' : 'Home safe!'),
    focus: at(6, 8, WATER_LEVEL + 0.8),
    // low over the water beside the pier, the crowd at the side of the frame, the boat coming at us
    // (2026-12-27, the critic: he floated up out of the boat and through the rail; now the picture cuts, and he is on the boards among them)
    cam: (u) => u > HOME + 0.02 ? { pos: at(4.3 - 0.5 * span(u, HOME, 1), -4.4 + 0.3 * span(u, HOME, 1), deckY + 1.7), look: at(0.1, -0.35, deckY + 0.7), fov: 55 } : ({ pos: at(3.9 - 1.0 * u, -7 + 0.4 * u + 1.0 * ease(span(u, LOST + 0.03, 0.56)), WATER_LEVEL + 2.4), look: (() => { const k = come(u), m = ease(span(u, LOST + 0.03, 0.56)); return at(wx(k) - 0.3, wz(k), WATER_LEVEL + 1.15).lerp(at(3.1 - 2.55 * ease(u) - 1.3 * ease(span(u, 0.42, 0.54)) * (1 - 0.55 * ease(span(u, 0.56, HOME))), 6 - 5.7 * ease(u), WATER_LEVEL + 1.1 + 0.85 * ease(u) + 0.85 * ease(span(u, 0.7, 0.85))), m); })(), fov: 24 + 35 * ease(span(u, LOST + 0.03, 0.56)) }),
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) { boatLight.intensity = 0; pierLight.intensity = 0; return; }
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the boat: far out, pitching and rolling, slowly fought in to the pier's end
      const k = come(u);
      const calm = 1 - 0.45 * k;
      const stroke = 1.55, beat = (u - LOST - 0.1) * (t1 - t0) * stroke, paddles = u > LOST + 0.1 && u < HOME; // (from here he paddles with the one oar, a pull on each side)
      const p = at(wx(k) + 0.3 * Math.sin(t * 0.9) * (1 - k), wz(k) - (paddles ? 0.22 * Math.sin(2 * Math.PI * beat - 1.2) : 0), WATER_LEVEL);
      const hAt = (dx, dz) => calm * swell(p.x + dx, p.z + dz, t), bump = u > HOME ? 0.06 * Math.exp(-(u - HOME) * 40) : 0; const hit = Math.exp(-(((u - LOST) * 34) ** 2)); p.y += 0.07 + hAt(0, 0) + 0.12 * hit; B.boat.position.copy(p);
      const q = at(wx(k) - 0.25 * (1 - k), wz(k) - 1, WATER_LEVEL);
      const yaw = Math.atan2(q.x - p.x, q.z - p.z), fx = Math.sin(yaw), fz = Math.cos(yaw); B.boat.rotation.order = 'YXZ'; B.boat.rotation.set(-1.1 * Math.atan2(hAt(fx, fz) - hAt(-fx, -fz), 2) - bump, yaw, 1.1 * Math.atan2(hAt(fz, -fx) - hAt(-fz, fx), 2) + bump + 0.28 * hit);
      // he rows: the hands go forward and back, each oar runs from its hand through its place on the side into the water; one is torn away
      const home = ease(span(u, HOME, HOME + 0.05)), r = Math.sin(t * 5.2), dip = Math.cos(t * 5.2);
      B.R.r.g.rotation.set(-1.15 + 0.62 * r, 0, -0.28); const grasp = span(u, LOST, LOST + 0.03) * (1 - span(u, LOST + 0.12, LOST + 0.18)); B.R.l.g.rotation.set(u > LOST ? -0.75 - 1.9 * home - 1.3 * grasp : -1.15 + 0.35 * r, 0, 0.28 + 0.9 * grasp); // (he reaches after it)
      B.R.body.rotation.x = 0.12 - 0.62 * r * (1 - home); B.R.root.position.y = -0.34 + 0.6 * ease(span(u, HOME - 0.008, HOME + 0.02)); // (he gets up from the bench: he seemed to sink)
      B.R.l.elbow.rotation.set(0, 0, 0); B.R.r.elbow.rotation.set(0, 0, 0);
      oarsFollow(B, group, dip); B.oars[1].visible = u < LOST; B.oars[0].visible = true;
      B.oars[0].scale.set(paddles ? 1.7 : 1, paddles ? 0.95 : 1, paddles ? 1.7 : 1);
      if (paddles) { // one end high over the head, the blade in the water beside him from the bow to the stern; then over to the other side
        const n = Math.floor(beat), f = beat - n, sd = n % 2 ? -1 : 1, over = ease(span(f, 0.62, 1)), pull = ease(span(f, 0.05, 0.6)), sx = sd * (1 - 2 * over), lift = Math.sin(Math.PI * over);
        const blade = new THREE.Vector3(sx * 1.3, -0.4 + 0.95 * lift, -1.25 + 0.95 * pull * (1 - over) - 0.4 * lift), top = new THREE.Vector3(-sx * 0.36, 0.98 + 0.04 * lift, -0.62 + 0.12 * pull * (1 - over)) /* (before his chest: it ran through his neck) */, dir = blade.clone().sub(top).normalize();
        B.oars[0].quaternion.setFromUnitVectors(UP, dir); B.oars[0].position.copy(blade).addScaledVector(dir, -2.35 * 0.95);
        B.R.body.rotation.x = 0.3 - 0.5 * pull * (1 - over); B.R.body.rotation.z = -0.14 * sx; group.updateMatrixWorld(true);
        const near = B.R.root.worldToLocal(B.boat.localToWorld(top.clone().addScaledVector(dir, 0.12))), far = B.R.root.worldToLocal(B.boat.localToWorld(top.clone().addScaledVector(dir, 0.62))); reach(B.R, 'l', near.x < far.x ? near : far); reach(B.R, 'r', near.x < far.x ? far : near);
      } else B.R.body.rotation.z = 0;
      if (u > HOME) { B.oars[0].position.set(0.22, 0.56, -1.1); B.oars[0].rotation.set(Math.PI / 2, 0, 0.06); } // (home: laid in the boat, along it)
      // home: a hand from the pier, a jump, and he stands among them
      const out = 0.92 + 0.08 * span(u, HOME + 0.035, SAFE), up = u > HOME + 0.02; B.R.root.visible = !up; ashore.root.visible = up;
      if (up) { // a real jump: down on his knees in the boat, the arms back; off, one leg before the other; down on the boards bent double; then up, his arms with him
        const h0 = p.clone().setY(p.y + 0.42), h1 = at(0.1, -0.55, deckY), e = span(out, 0.14, 0.7), air = Math.sin(Math.PI * e), crouch = 0.45 * Math.sin(Math.PI * Math.min(1, out / 0.3)) /* (deeper, he sank through the bottom) */, land = e >= 1 ? 1 - ease(span(out, 0.78, 0.98)) : 0, low = Math.max(e < 0.5 ? crouch : 0, 0.3 * land) /* (after the cut he stands on the boards, bent, out of breath; then up: lower down his legs were in the planks) */, w = Math.sin(t * 10), done = out >= 1;
        ashore.root.position.lerpVectors(h0, h1, e).y = THREE.MathUtils.lerp(h0.y, h1.y, e) + 1.15 * air - 0.3 * low; const face = Math.atan2(h1.x - h0.x, h1.z - h0.z), to = at(3.5, -6, 0), us = Math.atan2(to.x - h1.x, to.z - h1.z), rise = ease(span(out, 0.78, 0.98)); ashore.root.rotation.set(0, face + Math.atan2(Math.sin(us - face), Math.cos(us - face)) * Math.max(0.35, rise), 0); if (done) ashore.root.position.y += 0.16 * Math.abs(Math.sin(t * 7));
        legPose(ashore, 0, -1.15 * air - 0.9 * low, 0.6 * air + 1.5 * low); legPose(ashore, 1, 0.75 * air - 0.9 * low, 0.7 * air + 1.5 * low); ashore.body.rotation.x = 0.35 * air + 0.75 * (e < 0.5 ? low : 0) + 0.42 * land;
        for (const [k, sx] of [['r', 1], ['l', -1]]) reach(ashore, k, new THREE.Vector3(sx * 0.32, 0.95, 0.15).lerp(new THREE.Vector3(sx * 0.3, 1.0, -0.4), crouch * (e > 0 ? 0 : 1)).lerp(new THREE.Vector3(sx * 0.4, 1.65, 0.5), air).lerp(new THREE.Vector3(sx * (0.7 + 0.08 * w), 1.9, 0.1), rise)); }
      tag.P = up ? ashore : B.R;
      // the wave tears the oar out of his hand: it goes over and over through the air towards us, falls in with a splash and is taken away
      const gone = (u - LOST) * (t1 - t0), k0 = come(LOST), fl = clamp01(gone / 1.0); lostOar.visible = gone > 0 && gone < 1.9;
      if (lostOar.visible) { const a = at(4 - 3 * k0 - 1.1, 9.4 - 9 * k0, WATER_LEVEL + 1.0), b = at(4 - 3 * k0 - 1.9, 4.4 - 6 * k0, WATER_LEVEL + 0.35); lostOar.position.lerpVectors(a, b, fl); lostOar.position.y += 1.6 * fl * (1 - fl); if (fl >= 1) { lostOar.position.copy(at(4 - 3 * k0 - 1.9 - 0.9 * (gone - 1), 4.4 - 6 * k0, WATER_LEVEL)); lostOar.position.y += calm * swell(lostOar.position.x, lostOar.position.z, t) - 0.7 * ease(span(gone, 1.4, 1.9)); } lostOar.rotation.set(0, fl < 1 ? 0.5 - 5.2 * (1 - fl) : 0.5 + 0.5 * (gone - 1), Math.PI / 2 + (fl < 1 ? 0.35 * (1 - fl) : 0.12 * Math.sin(t * 3))); /* (it spins away flat: end over end it stood up before his name) */ lostOar.translateY(-0.95); }
      { const sp = seaGeo.attributes.position; for (let i = 0; i < sp.count; i++) { const h = calm * swell(sp.getX(i) + mid.x, sp.getZ(i) + mid.z, t), c = clamp01((h - 0.02 * calm) / (0.96 * calm)), w2 = c > 0.86 ? (c - 0.86) * 4 : 0; sp.setY(i, h); seaCol[3 * i] = 0.018 + 0.06 * c + 0.5 * w2; seaCol[3 * i + 1] = 0.05 + 0.12 * c + 0.5 * w2; seaCol[3 * i + 2] = 0.08 + 0.15 * c + 0.48 * w2; } sp.needsUpdate = true; seaGeo.attributes.color.needsUpdate = true; seaGeo.computeVertexNormals(); }
      flicker(bl.f, t, 2);
      bl.g.rotation.z = 0.5 * Math.sin(t * 3);
      boatLight.intensity = 11 * (1 - 0.6 * k); // (faint by the pier: its posts would glare)
      pierLight.intensity = (15 - 8 * ease(span(u, HOME, SAFE))) * (1 + 0.1 * Math.sin(t * 11));
      bell.rotation.z = 0.85 * Math.sin(t * 7);
      // the crowd: lanterns high, waving
      crowd.forEach(({ P, L }, i) => {
        const wave = Math.sin(t * 4 + i);
        P.root.position.y = deckY + (u > HOME ? 0.16 * Math.abs(Math.sin(t * 7 + i)) : 0); P.r.g.rotation.set(-0.35 + 0.15 * wave, 0, -2.05 - 0.12 * wave); if (i === RING && u < HOME) { const pull = 0.5 + 0.5 * Math.sin(t * 7); reach(P, 'r', new THREE.Vector3(0.1, 1.75 - 0.45 * pull, 0.38)); reach(P, 'l', new THREE.Vector3(-0.1, 1.6 - 0.45 * pull, 0.38)); }
        if (i !== RING || u > HOME) P.l.g.rotation.set(u > HOME ? -2.5 : -0.4, 0, 0.3);
        if (i !== RING && u < HOME) reach(P, 'r', new THREE.Vector3(0.42 + 0.05 * wave, 1.95, 0.55)); /* (held out before him: hung from the raised fist it hid the face) */ if (u > HOME + 0.02) { const g = Math.sin(t * 9 + i * 2); P.root.lookAt(at(0.1, -0.55, P.root.position.y)); reach(P, 'r', new THREE.Vector3(0.36, 1.05, 0.34)); reach(P, 'l', new THREE.Vector3(-0.62, 1.85 + 0.12 * g, 0.12)); } /* (all of them turn to him, the lanterns down, the other arm up) */
        L.g.visible = i !== RING; P.root.updateWorldMatrix(true, true); P.r.hand.getWorldPosition(tmp); group.worldToLocal(tmp); L.g.position.copy(tmp).y -= 0.36; L.g.rotation.z = 0.2 * wave;
        if (i === RING) { rope.position.copy(bell.position); rope.position.y -= 0.12; tmp.sub(rope.position); rope.visible = u < HOME; if (rope.visible) { const a = new THREE.Vector3(), b = tmp.clone(), c = b.clone().multiplyScalar(0.55); c.y -= 0.3 + 0.12 * Math.sin(t * 7); rope.geometry.dispose(); rope.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, c, b, b.clone().add(new THREE.Vector3(0.03, -0.45, 0.03))]), 20, 0.018, 6); } } // (it hangs slack, its end below his hands)
        flicker(L.f, t, i);
      });
      // rain and whitecaps
      for (let i = 0; i < NR; i++) { const a = rand01(sn, 'sr', i), b = rand01(sn, 'sr', i, 1), y = ((rand01(sn, 'sr', i, 2) * 8 - t * 13) % 8 + 8) % 8; tmp.copy(at(-4 + a * 14, -5.5 + b * 22, WATER_LEVEL + y)); tmp.x += 0.33 * y; rain.setMatrixAt(i, mt.compose(tmp, qt, one)); }
      rain.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NC; i++) { const a = rand01(sn, 'sc', i) * Math.PI * 2, f = (t * 1.5 + rand01(sn, 'sc', i, 2)) % 1, rr = 0.75 + (0.4 + rand01(sn, 'sc', i, 1)) * f; tmp.set(p.x + Math.cos(a) * rr, 0, p.z + Math.sin(a) * rr); if (gone > 1 && gone < 1.7 && i % 3) { tmp.copy(lostOar.position); const g = gone - 1, a3 = i * 2.4; tmp.x += Math.cos(a3) * g * 1.6; tmp.z += Math.sin(a3) * g * 1.6; tmp.y = WATER_LEVEL + 0.4 + (1.2 + 1.6 * rand01(sn, 'sq', i)) * g - 4.4 * g * g; caps.setMatrixAt(i, mt.compose(tmp, qt, sc.setScalar(1.3 * (1 - g) * Math.min(1, g * 7)))); continue; }
        tmp.y = WATER_LEVEL + calm * swell(tmp.x, tmp.z, t) + (0.2 + 0.7 * rand01(sn, 'sc', i, 3)) * 4 * f * (1 - f) * (calm + 1.6 * hit); caps.setMatrixAt(i, mt.compose(tmp, qt, sc.setScalar((0.5 + rand01(sn, 'sc', i, 4)) * (1 - f) * (1 + 0.4 * hit)))); }
      caps.instanceMatrix.needsUpdate = true;
      tag.h = up ? 2.2 : 2.45; tag.sub = up ? 'Home safe!' : u > LOST + 0.13 ? 'One oar left!' : 'Out in the storm';
      labels.push(tag, ...(u > HOME ? [] : crowd.slice(0, 2).map((c) => c.tag))); // (at the end he stands before them: only his name)
      group.updateMatrixWorld(true);
      for (const l of labels) { l.P.root.getWorldPosition(l.pos); l.pos.y += l.h ?? 2.3; }
    },
  };
}

// ------------------------------------------------------------------ the old fisherman's last voyage
export function buildLastVoyage({ story, w, M, buildings }) {
  const d = buildings.items.dock;
  if (!d?.pier) return null;
  const { at, deckY, out, along } = pierFrame(d, w);
  const group = new THREE.Group(); group.visible = false;
  const oC = story.old || { name: null, job: 'fisherman' }, yC = story.young || { name: null, job: 'fisherman' };
  const B = boatWith(M, oC); group.add(B.boat);
  // the white beard of the old man: seated in his boat, then standing in it at the pier
  const beard = () => new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.36, 16).rotateX(Math.PI).scale(1, 1, 0.6).rotateX(-0.22).translate(0, 0.83, 0.13), new THREE.MeshStandardMaterial({ color: '#e8e4dc', roughness: 1 }));
  B.R.body.add(beard());
  const O = castPerson(M, JOBS[oC.job]?.color || '#5a6a7a', oC); O.body.add(beard()); group.add(O.root);
  const Y = castPerson(M, '#a8583a', yC); group.add(Y.root); if (Y.hat) Y.hat.visible = false; // (another coat and no cap: who gives and who takes is seen at once)
  // the net: a sack of cord, the last catch in it, hauled over the side (2026-12-24: the round casting net read as a basket)
  const cord = new THREE.MeshStandardMaterial({ color: '#b8935a', roughness: 1 }), net = new THREE.Group(), wide = (h) => 0.05 + 0.3 * Math.sin(Math.PI * Math.min(1, h * 0.62)) ** 0.8; B.boat.add(net); // (its mouth at the origin, hanging down 1.1)
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832; for (const w of [0.5, -0.5]) net.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.2, 0.4, 0.6, 0.8, 1].map((h) => new THREE.Vector3(Math.cos(a + w * h * 2.4) * wide(h), -1.1 * h, Math.sin(a + w * h * 2.4) * wide(h)))), 14, 0.011, 5), cord)); }
  const fish = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10).scale(0.5, 0.75, 1.75), new THREE.MeshStandardMaterial({ color: i % 2 ? '#c8d4dc' : '#9fb4c2', roughness: 0.3, metalness: 0.45 })); m.add(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.12, 4).rotateX(Math.PI / 2).translate(0, 0, -0.2), m.material)); m.position.set(0.12 * Math.cos(i * 2.4), -0.55 - 0.07 * i, 0.12 * Math.sin(i * 2.4)); net.add(m); return m; });
  // the last sun, low over the trees, and its light
  const sun = new THREE.Group(); for (const [r, c, o, z] of [[3.1, '#ffe0a0', 1, 0], [4.6, '#ffb968', 0.4, -0.3], [7, '#ff9c4a', 0.2, -0.6], [11, '#ff8f45', 0.1, -0.9]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: o < 1, opacity: o, depthWrite: o === 1 })); m.position.z = z; sun.add(m); } sun.position.copy(at(15, 95, WATER_LEVEL + 10.5)); sun.lookAt(at(3, -5, WATER_LEVEL + 2)); group.add(sun);
  const warm = new THREE.DirectionalLight('#ff9a4d', 1.5); warm.position.copy(at(30, 60, WATER_LEVEL + 22)); warm.target.position.copy(at(1, 1, WATER_LEVEL)); group.add(warm, warm.target);
  const fill = new THREE.DirectionalLight('#ffc890', 0.9); fill.position.copy(at(12, -30, WATER_LEVEL + 14)); fill.target = warm.target; group.add(fill);
  const near = new THREE.PointLight('#ffd2a0', 20, 14, 1.4); near.position.copy(at(4.6, -2.6, deckY + 2.2)); group.add(near); // (the last light on their faces and the oars)
  const pale = new THREE.MeshStandardMaterial({ color: '#d9ab6a', roughness: 0.8 }), pair = new THREE.Group(); group.add(pair); // the two oars, one against the other, their middle at the origin
  for (const k of [-1, 1]) { // (crossed at the hands, the broad blades apart, turned to us: before, two sticks whose blades were out of the picture)
    const o = new THREE.Group(), blade = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.36, 6, 18).scale(1, 1, 0.17), pale), rib = new THREE.Mesh(cylGeo(0.026, 0.026, 1.95, 10), pale), knob = new THREE.Mesh(cylGeo(0.036, 0.036, 0.16, 12), M.woodDark), band = new THREE.Mesh(cylGeo(0.032, 0.032, 0.1, 12), M.clothRed); blade.position.y = 0.92; rib.position.y = -0.1; knob.position.y = -1.0; band.position.y = 0.52; for (const m of [blade, rib, knob, band]) { m.castShadow = true; o.add(m); }
    const qk = new THREE.Quaternion().setFromAxisAngle(out, k * 0.05); o.quaternion.copy(qk).multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(out.x, out.z))); o.position.addScaledVector(out, k * 0.03).addScaledVector(along, k * 0.09); pair.add(o); }
  // his cap goes to the young one with the oars (2026-12-27: the handing over was two people standing still)
  const cap = O.hat && Y.hat ? O.hat.clone() : null; if (cap) { cap.visible = true; cap.matrixAutoUpdate = false; group.add(cap); }
  const capA = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()], capB = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()], capM = new THREE.Matrix4();
  const drops = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshStandardMaterial({ color: '#dcebf2', roughness: 0.2, transparent: true, opacity: 0.85 })); B.boat.add(m); return m; }); // (the water runs out of the net)
  const crowd = (story.crowd || []).slice(0, 3).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || '#6a5a4a', c); group.add(P.root);
    return { P, at: at([-1.3, -1.5, -1.35][i], [-0.95, -1.8, 3.0][i], deckY), tag: { ...castTag(c), P } };
  });
  const oTag = { ...castTag(oC, 'Fifty years on the water'), P: B.R, h: 1.5 }, yTag = { ...castTag(yC, 'The new fisherman'), P: Y };
  const labels = [], GO = 0.29, SWING = 0.36, ROW = 0.435, CUT = 0.55, GIVE = [0.58, 0.66], END = 0.71;
  const yawOut = Math.atan2(out.x, out.z), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), q = new THREE.Quaternion();
  const tmp3 = new THREE.Matrix4(), capMid = (() => { const v = new THREE.Vector3(); if (!cap) return v; const b = new THREE.Box3(); cap.matrixAutoUpdate = true; cap.position.set(0, 0, 0); cap.rotation.set(0, 0, 0); cap.scale.set(1, 1, 1); group.remove(cap); b.setFromObject(cap); group.add(cap); cap.matrixAutoUpdate = false; b.getCenter(v); v.y = b.min.y + 0.3 * (b.max.y - b.min.y); return v; })(); // (where his hand holds it)
  const held = new THREE.Quaternion().setFromAxisAngle(out, 0.1), upright = new THREE.Quaternion(), yawA = Math.atan2(along.x, along.z), turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  const inFrame = (P, k, v = new THREE.Vector3()) => P.root.worldToLocal(group.localToWorld(v.copy(UP).multiplyScalar(k).applyQuaternion(pair.quaternion).add(pair.position).addScaledVector(along, 0.09))); // (round one of the two shafts) a grip on the oars, in the frame of the one who holds it
  return {
    group, labels, banner: null, phase: 0.52,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < CUT ? "The old fisherman's last voyage" : 'The oars pass on'),
    focus: at(3, 5, WATER_LEVEL + 0.8),
    // he leaves and the pier waves; out on the water, behind the boat; then from the water, both of them and the pier behind
    cam: (u) => (u < GO ? { pos: at(9.4 - 0.8 * span(u, 0, GO), -1.5 + 2.2 * span(u, 0, GO), WATER_LEVEL + 2.2), look: at(0.6, -0.35 + 2.3 * span(u, 0, GO), WATER_LEVEL + 2.5), fov: 46 } : u < CUT ? { pos: at(3.4, -4.9 + 0.8 * span(u, GO, CUT), WATER_LEVEL + 1.9), look: at(2.95, 3.6, WATER_LEVEL + 1.0), fov: 46 } : { pos: at(4.7 - 0.6 * ease(span(u, GIVE[1], 1)), -1.2 + 0.4 * ease(span(u, GIVE[1], 1)), deckY + 1.45), look: at(0.1, 0.36 + 0.24 * ease(span(u, GIVE[1], END)), deckY + 1.12), fov: 46 }),
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0)), sea = u < CUT;
      labels.length = 0; fill.intensity = u < GO ? 2.1 : 0.9;
      B.R.root.visible = sea; O.root.visible = pair.visible = !sea; B.oars.forEach((o) => { o.visible = sea; });
      // out on the water: he throws the net once more, hauls it in, and rows away
      const off = u < GO, far = 0, p = off ? at(2.75 + 0.5 * span(u, 0, GO), -0.75 + 2.9 * span(u, 0, GO), WATER_LEVEL + 0.03 * Math.sin(t * 2)) : sea ? at(2.9, 1.6 + 1.5 * span(u, ROW, CUT + 0.03), WATER_LEVEL + 0.03 * Math.sin(t * 2)) : at(1.45, 1, WATER_LEVEL + 0.02 * Math.sin(t * 2));
      B.boat.position.copy(p); B.boat.rotation.set(0, Math.atan2(along.x, along.z), 0.03 * Math.sin(t * 2.5));
      const busy = sea && !off && u < ROW, side = Math.sign(tmp.copy(out).applyAxisAngle(UP, -Math.atan2(along.x, along.z)).x) || 1, up = ease(span(u, GO - 0.05, SWING)), sw = ease(span(u, SWING, ROW - 0.02)), tug = busy && u < SWING ? 0.05 * Math.sin(t * 9) : 0;
      // hand over hand he hauls the net up over the side, full, and swings it into the boat
      net.position.set(side * (0.86 - 0.74 * ease(span(sw, 0.22, 0.62))), 0.52 + 0.42 * up + tug - 0.14 * ease(span(sw, 0.55, 0.9)), -0.95 - 0.22 * sw); net.scale.set(1 - 0.25 * sw, 1 - 0.62 * ease(span(sw, 0.0, 0.25)), 1 - 0.25 * sw); net.rotation.z = 0.05 * Math.sin(t * 5);
      drops.forEach((m, i) => { const f = (t * 1.9 + i * 0.381) % 1, wet = busy && sw < 0.75; m.visible = wet && f < 0.95; if (wet) m.position.set(net.position.x + 0.26 * Math.sin(i * 2.4), net.position.y - 0.5 * net.scale.y - 1.3 * f * f, net.position.z + 0.26 * Math.cos(i * 2.4)); });
      fish.forEach((m, i) => { m.rotation.set(0.7 * Math.sin(t * (11 + i) + i), i * 1.9, 0.5 * Math.sin(t * (13 - i) + i * 2)); });
      if (busy) { B.R.body.rotation.x = 0.12 + 0.08 * Math.sin(t * 9) * (1 - sw); B.boat.updateWorldMatrix(true, true); for (const [k, dy] of [['r', 1], ['l', -1]]) { const near = (k === 'l') === (side > 0); reach(B.R, k, B.R.root.worldToLocal(B.boat.localToWorld(near ? tmp.copy(net.position).add(tmp2.set(0, 0.02 + dy * tug, 0)) : tmp.set(-side * 0.42, 0.56, -0.72))).clone()); } } /* (the near hand hauls, the other holds on to the side) */ else { B.R.l.elbow.rotation.set(0, 0, 0); B.R.r.elbow.rotation.set(0, 0, 0); const r = Math.sin(t * 4.2); B.R.r.g.rotation.set(-1.15 + 0.35 * r, 0, -0.28); B.R.l.g.rotation.set(-1.15 + 0.35 * r, 0, 0.28); B.R.body.rotation.x = 0.12 - 0.26 * r; if (off) { const wv = ease(span(u, 0.1, 0.14)) * (1 - ease(span(u, 0.23, 0.27))); if (wv > 0) { B.R.l.g.rotation.x += (-2.7 - B.R.l.g.rotation.x) * wv; B.R.l.g.rotation.z = 0.3 + 0.35 * wv * Math.sin(t * 9); } } } /* (one hand off the oars: he waves back) */
      net.visible = !off;
      if (sea && !busy) { // both hands on their own oar, low before him, forward and back together (2026-12-25, the critic: a hand held an oar over the head)
        const r = Math.sin(t * 4.2); B.R.body.rotation.x = 0.1 - 0.3 * r; B.boat.updateWorldMatrix(true, true);
        for (const [k, s] of [['r', -1], ['l', 1]]) reach(B.R, k, B.R.root.worldToLocal(B.boat.localToWorld(tmp.set(s * 0.25, 0.66 - 0.06 * Math.cos(t * 4.2), -0.78 + 0.16 * r))).clone());
      }
      oarsFollow(B, group, busy ? 0 : Math.cos(t * 4.2), busy);
      // at the pier: he holds the oars up, both have them for a moment, then he lets go; the young one stands them at his side
      if (!sea) {
        const high = ease(span(u, 0.86, 0.9)), pump = high * 0.07 * Math.sin(t * 9), g = ease(span(u, GIVE[0], GIVE[1])), stand = ease(span(u, GIVE[1], END + 0.03)), bend = Math.sin(Math.PI * clamp01(span(u, CUT + 0.02, GIVE[1] + 0.03)));
        const near2 = ease(span(u, 0.65, 0.7)), oldAt = at(0.15, -0.2 + 0.42 * near2, deckY), youngAt = at(0.15, 1.05, deckY);
        const from = 1 - ease(span(u, CUT, GIVE[0])), side2 = Math.sin(Math.PI * stand);
        pair.position.copy(oldAt).addScaledVector(along, 0.42 - 0.2 * from).addScaledVector(out, 0.14 * from).setY(deckY + 1.15 + 0.12 * from + 0.1 * Math.sin(Math.PI * g)).lerp(tmp.copy(youngAt).addScaledVector(along, -0.42).setY(deckY + 1.15), g).lerp(tmp2.copy(youngAt).addScaledVector(out, 0.16).addScaledVector(along, 0.42).setY(deckY + 1.12), stand).addScaledVector(out, 0.34 * side2).addScaledVector(UP, 0.34 * side2 + 0.22 * high + pump);
        pair.quaternion.copy(held).slerp(upright, stand).premultiply(q.setFromAxisAngle(out, -0.16 * ease(span(u, GIVE[1] - 0.02, GIVE[1] + 0.012)) * (1 - ease(span(stand, 0.55, 1))))); /* (the blades go over first: they stood before his face) */ // (standing, the blades up: seen whole from the side)
        const yy = turn(yawA + Math.PI, yawOut, 0.32 + 0.53 * stand), oy = turn(yawA, yawOut, 0.2 + 0.6 * ease(span(u, 0.79, 0.85))); standing(Y, { at: youngAt, yaw: yy, lean: 0.08 * bend }); standing(O, { at: oldAt, yaw: oy, lean: 0.08 }); group.updateMatrixWorld(true);
        const grab = ease(span(u, CUT + 0.02, GIVE[0] + 0.05)), left = ease(span(u, GIVE[1] - 0.05, GIVE[1])), bye = ease(span(u, 0.85, 0.89)), take = ease(span(u, 0.665, 0.695)), give = ease(span(u, 0.705, 0.775)), rest = ease(span(u, 0.785, 0.83)); // (the arm back at his side as soon as the cap sits)
        const hi = -0.04 - 0.04 * stand, yh = [inFrame(Y, hi), inFrame(Y, hi - 0.36)], oh = [inFrame(O, 0.1), inFrame(O, -0.24)];
        const Yr = new THREE.Vector3(0.37, 0.85, 0.1).lerp(yh[0], grab), Yl = new THREE.Vector3(-0.37, 0.85, 0.1).lerp(yh[1], grab * (1 - ease(span(stand, 0.45, 0.9)))), /* (he stands them on his other side: the far hand keeps them, the near one is free) */ Or = oh[0].lerp(new THREE.Vector3(0.37, 0.85, 0.1), left), Ol = oh[1].lerp(new THREE.Vector3(-0.37, 0.85, 0.1).lerp(new THREE.Vector3(-0.66 - 0.08 * Math.sin(t * 8), 1.74, 0.24), bye), left); /* (he waves with the hand away from the young one) */
        standing(Y, { at: youngAt, yaw: yy, lean: 0.08 * bend - 0.06 * high, r: Yr, l: Yl }); // the cap: off his own head, over, and onto the young one's; his hand carries it
        if (cap) {
          standing(O, { at: oldAt, yaw: oy, lean: 0.08 }); group.updateMatrixWorld(true); capM.copy(group.matrixWorld).invert();
          tmp3.multiplyMatrices(capM, O.hat.matrixWorld).decompose(...capA); tmp3.multiplyMatrices(capM, Y.hat.matrixWorld).decompose(...capB);
          const c = capA[0].lerp(capB[0], give).addScaledVector(UP, 0.17 * Math.sin(Math.PI * give)); tmp3.compose(c, capA[1].slerp(capB[1], give), capA[2]); cap.matrix.copy(tmp3); cap.matrixWorldNeedsUpdate = true;
          O.hat.visible = false; if (take > 0 && rest < 1) Or.lerp(O.root.worldToLocal(group.localToWorld(tmp.copy(capMid).applyMatrix4(cap.matrix).addScaledVector(along, -0.17).addScaledVector(out, 0.1))).clone(), take * (1 - rest));
        }
        standing(O, { at: oldAt, yaw: oy, lean: 0.08, r: Or, l: Ol }); // (he turns half to us and waves)
      } else standing(Y, { at: at(0.2, 1, deckY), yaw: Math.atan2(p.x - Y.root.position.x, p.z - Y.root.position.z), r: new THREE.Vector3(0.36 + 0.16 * Math.sin(t * 7), 1.85, 0.3) });
      crowd.forEach(({ P, at: c }, i) => { const T = new THREE.Vector3(0.37, 0.85, 0.1).lerp(new THREE.Vector3(0.36 + 0.14 * Math.sin(t * 8 + i), 1.8, 0.3), sea ? 1 : ease(span(u, 0.85 + 0.02 * i, 0.9 + 0.02 * i))); standing(P, { at: c, yaw: Math.atan2(p.x - c.x, p.z - c.z), lean: sea ? 0 : 0.12 * ease(span(u, 0.6, 0.7)), r: T, ...(!sea && u > 0.88 ? { l: new THREE.Vector3(-0.36, 1.8 + 0.1 * Math.sin(t * 9 + i), 0.3) } : {}) }); });
      oTag.P = sea ? B.R : O; oTag.h = sea ? 2.0 + 0.09 * far : 2.3; oTag.sub = sea ? 'Fifty years on the water' : 'Home for good';
      if (sea) labels.push(oTag); else labels.push(yTag, oTag);
      group.updateMatrixWorld(true);
      for (const l of labels) { l.P.root.getWorldPosition(l.pos); l.pos.y += l.h ?? 2.3; if (l === yTag) { l.pos.addScaledVector(out, -0.12); l.pos.y += 0.2; } }
    },
  };
}
