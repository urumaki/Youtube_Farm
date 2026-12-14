// Four serious one-shot stories in the market square (owner 2026-12-14, the owner's pick of Claude's ideas: "not comic";
// src/sim/stories.js, all `draft` until approved), about 9-10 s each, in the square's lot frame (common.js `stage`):
//  - plague: grey fog; the plague doctor in his beaked mask and long black coat crosses the square with his cane, a bell
//    tolls from a cart of sacks; a named villager lies sick on a pallet, the doctor kneels over him, and at last helps him
//    sit up: the doctor will not give up.
//  - famine: winter, empty stalls, named villagers in a line with empty bowls; the King comes with his guards and a cart of
//    sacks from the royal stores and puts a loaf in each one's hands.
//  - fire: night; the granary on the square burns, named villagers pass buckets in a chain; one runs into the smoke and
//    comes out carrying a child, his sleeve burnt, and falls to his knees coughing while the others cheer.
//  - funeral: four named guards carry the old knight's bier across the square under his banner, his shield on top; the
//    villagers bow their heads as it passes. The old knight is nobody's villager.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo, particles } from '../work.js';
import { stage, person, stride, legPose, castTag, ease, clamp01, castPerson, flameMaterial, flicker } from './common.js';
import { king } from './royal.js';
import { rand01 } from '../../../sim/prng.js';

const span = (u, a, b) => clamp01((u - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = V(3, 0, 2); // the square's middle in the lot frame (as the pig's chase, pig.js)

function setUp(args) {
  const st = stage(args.buildings);
  if (!st) return null;
  const tmp = new THREE.Vector3();
  const follow = (labels) => { for (const l of labels) { l.P.root.getWorldPosition(tmp); l.pos.set(tmp.x, tmp.y + (l.h ?? 2.3), tmp.z); } };
  const on = (t, t0, t1) => { const v = t >= t0 - 0.2 && t <= t1 + 0.2; st.group.visible = v; return v; };
  return { ...st, follow, on };
}
const walk = (P, a, b, f, t, speed = 6, len = 0.45) => {
  P.root.position.copy(a).lerp(b, f);
  P.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
  stride(P, f > 0 && f < 1 ? t * speed : 0, f > 0 && f < 1 ? len : 0);
};
const people = (M, group, list) => list.map((c) => { const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c); group.add(P.root); return { P, c, tag: { ...castTag(c), P } }; });

// ------------------------------------------------------------------ the sickness
export function buildPlague(args) {
  const { story, M } = args;
  const S = setUp(args);
  if (!S) return null;
  const D = person(M, '#121214');
  const black = new THREE.MeshStandardMaterial({ color: '#111113', roughness: 0.7 });
  const coat = new THREE.Mesh(cylGeo(0.26, 0.46, 1.05, 14, 1, true).translate(0, 0.4, 0), black); D.body.add(coat);
  const brim = new THREE.Mesh(cylGeo(0.32, 0.32, 0.03, 16).translate(0, 1.36, 0), black); D.body.add(brim);
  const crown = new THREE.Mesh(cylGeo(0.17, 0.19, 0.22, 14).translate(0, 1.48, 0), black); D.body.add(crown);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42, 8).rotateX(Math.PI / 2).translate(0, 1.1, 0.36), new THREE.MeshStandardMaterial({ color: '#d9cfb8', roughness: 0.8 })); D.body.add(beak);
  for (const x of [-0.07, 0.07]) { const g = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6).translate(x, 1.18, 0.17), new THREE.MeshStandardMaterial({ color: '#2a3a40', metalness: 0.6, roughness: 0.2 })); D.body.add(g); }
  if (D.hat) D.hat.visible = false;
  const cane = new THREE.Mesh(cylGeo(0.015, 0.015, 1.3, 5).translate(0, -0.55, 0), M.woodDark); D.r.hand.add(cane);
  S.group.add(D.root);
  const dTag = { pos: V(0, 0, 0), title: 'The Plague Doctor', sub: '', P: D, h: 2.5 };
  const sickC = story.sick || { name: null, job: 'farmer' };
  const [sick] = people(M, S.group, [sickC]);
  const pallet = new THREE.Mesh(boxGeo(0.8, 0.12, 2.0).translate(0, 0.06, 0), M.hay); pallet.position.set(C.x + 1.0, 0, C.z - 0.5); S.group.add(pallet);
  const watchers = people(M, S.group, (story.crowd || []).slice(0, 4));
  const mask = new THREE.MeshStandardMaterial({ color: '#e8e2d2', roughness: 0.9 });
  for (const w of watchers) w.P.body.add(new THREE.Mesh(boxGeo(0.2, 0.12, 0.05).translate(0, 1.04, 0.19), mask)); // cloths over their mouths
  // the cart of sacks with its bell
  const cart = new THREE.Group();
  cart.add(new THREE.Mesh(boxGeo(1.2, 0.4, 2.0).translate(0, 0.6, 0), M.woodDark));
  for (const s of [-1, 1]) cart.add(new THREE.Mesh(cylGeo(0.4, 0.4, 0.08, 12).rotateZ(Math.PI / 2).translate(s * 0.65, 0.4, 0), M.woodDark));
  for (let i = 0; i < 4; i++) cart.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6).scale(1, 0.6, 1.4).translate(-0.25 + (i % 2) * 0.5, 0.95, -0.5 + Math.floor(i / 2) * 0.9), M.hay));
  cart.position.set(C.x - 3.2, 0, C.z + 2.4); cart.rotation.y = 0.4;
  S.group.add(cart);
  const labels = [];
  const ARRIVE = 0.4, KNEEL = 0.45, RISE = 0.78;
  return {
    group: S.group, labels, banner: null, phase: 0.55, fog: 0.012,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < RISE ? 'The sickness comes to town' : 'The doctor will not give up'),
    focus: S.toWorld(C.x + 0.6, 1.0, C.z),
    cam: (u) => ({ pos: S.toWorld(C.x + 4.2 - 0.8 * u, 2.1, C.z + 4.2 - 0.8 * u), look: S.toWorld(C.x, 0.8, C.z + 0.6), fov: 56 }),
    update(t, t0, t1) {
      if (!S.on(t, t0, t1)) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the doctor: slow steps across the square to the pallet, kneels, works; then helps the sick man sit up
      walk(D, V(C.x - 4, 0, C.z + 3.5), V(C.x + 0.3, 0, C.z - 0.2), ease(span(u, 0, ARRIVE)), t, 4, 0.35);
      if (u > ARRIVE) D.root.rotation.y = Math.PI / 2;
      const k = span(u, ARRIVE, KNEEL);
      legPose(D, 0, -1.9 * k, 1.9 * k); legPose(D, 1, 1.05 * k, 0.52 * k);
      D.root.position.y = -0.45 * k;
      D.body.rotation.x = 0.4 * k;
      D.r.g.rotation.set(u > KNEEL ? -1.1 + 0.15 * Math.sin(t * 3) : -0.4, 0, 0);
      D.l.g.rotation.set(u > RISE ? -1.5 : -0.3, 0, 0.2);
      // the sick man: lying, then helped up to sitting
      const sit = ease(span(u, RISE, RISE + 0.12));
      const P = sick.P;
      P.root.position.set(C.x + 1.0, 0.12, C.z - 1.2);
      P.root.rotation.order = 'YXZ';
      P.root.rotation.set(-Math.PI / 2 * (1 - 0.75 * sit), 0, 0);
      stride(P, 0, 0);
      P.r.g.rotation.set(-0.2, 0, -0.1); P.l.g.rotation.set(u > RISE ? -1.2 : -0.2, 0, 0.1);
      // the watchers keep their distance by the cart
      watchers.forEach(({ P: W }, i) => { W.root.position.set(C.x - 2.6 + i * 0.8, 0, C.z + 1.6 + (i % 2) * 0.5); W.root.rotation.y = Math.PI * 0.75; W.r.g.rotation.set(-1.4, 0, -0.3); });
      sick.tag.sub = u > RISE ? 'On the mend' : 'Sick';
      labels.push(dTag, sick.tag, ...watchers.map((w) => w.tag));
      S.follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the hungry winter
export function buildFamine(args) {
  const { story, M } = args;
  const S = setUp(args);
  if (!S) return null;
  const line = people(M, S.group, (story.crowd || []).slice(0, 6));
  const bowls = line.map(({ P }) => { const b = toolGeo('bowl', M); P.r.hand.add(b); const l = toolGeo('loaf', M); P.l.hand.add(l); l.visible = false; return { b, l }; });
  const K = king(M, { seated: false });
  S.group.add(K.root);
  const kTag = { pos: V(0, 0, 0), title: 'The King', sub: '', P: K, h: 2.45 };
  const guards = [0, 1].map(() => { const G = person(M, JOBS.guard.color); S.group.add(G.root); return G; });
  const cart = new THREE.Group();
  cart.add(new THREE.Mesh(boxGeo(1.2, 0.4, 2.0).translate(0, 0.6, 0), M.woodDark));
  for (let i = 0; i < 6; i++) cart.add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6).scale(1, 0.75, 1.3).translate(-0.3 + (i % 2) * 0.6, 0.95, -0.6 + Math.floor(i / 2) * 0.6), M.hay));
  S.group.add(cart);
  const bread = toolGeo('loaf', M); K.r.hand.add(bread);
  const labels = [];
  const ARRIVE = 0.35;
  return {
    group: S.group, labels, banner: null, phase: 0.45,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < ARRIVE ? 'A hungry winter' : 'The King opens his stores'),
    focus: S.toWorld(C.x, 1.0, C.z),
    cam: (u) => ({ pos: S.toWorld(C.x + 5.2, 2.4, C.z + 4.6 - 1.2 * u), look: S.toWorld(C.x - 0.2, 1.0, C.z), fov: 55 }),
    update(t, t0, t1) {
      if (!S.on(t, t0, t1)) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the line along the square, bowls held out, heads low
      const at = (i) => V(C.x - 0.6, 0, C.z - 2.4 + i * 0.85);
      const give = (i) => ARRIVE + 0.08 + i * 0.09; // the King comes down the line
      line.forEach(({ P }, i) => {
        const p = at(i); P.root.position.copy(p); P.root.rotation.y = Math.PI / 2; stride(P, 0, 0);
        const got = u > give(i);
        P.body.rotation.x = got ? 0 : 0.2;
        P.r.g.rotation.set(-1.2, 0, 0); P.l.g.rotation.set(got ? -1.0 : -0.2, 0, 0);
        bowls[i].l.visible = got;
      });
      // the King and his guards with the cart; the King walks down the line handing out loaves
      const kf = span(u, ARRIVE, ARRIVE + 0.08 + line.length * 0.09);
      const kp = V(C.x + 0.4, 0, C.z - 2.4 + (line.length - 1) * 0.85 * kf);
      if (u < ARRIVE) walk(K, V(C.x + 4, 0, C.z - 4), V(C.x + 0.4, 0, C.z - 2.4), ease(u / ARRIVE), t, 5);
      else { K.root.position.copy(kp); K.root.rotation.y = -Math.PI / 2; stride(K, kf > 0 && kf < 1 ? t * 4 : 0, kf < 1 ? 0.2 : 0); }
      K.r.g.rotation.set(u > ARRIVE ? -1.3 + 0.2 * Math.sin(t * 6) : -0.3, 0, 0);
      cart.position.set(C.x + 2.0, 0, C.z - 2.4 + 2.5 * ease(span(u, 0, ARRIVE)));
      guards.forEach((G, i) => { G.root.position.set(C.x + 2.0 + (i ? 0.9 : -0.9), 0, cart.position.z - 1.4); G.root.rotation.y = Math.PI; stride(G, u < ARRIVE ? t * 5 : 0, u < ARRIVE ? 0.4 : 0); });
      labels.push(kTag, ...line.map((l) => l.tag));
      S.follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the granary fire
export function buildFire(args) {
  const { story, M, seed } = args;
  const S = setUp(args);
  if (!S) return null;
  const sn = Number(seed || 1);
  const barn = new THREE.Group();
  const bw = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; barn.add(m); return m; };
  bw(boxGeo(3.2, 2.4, 2.6), M.wood, 0, 1.2, 0);
  bw(new THREE.ConeGeometry(2.4, 1.4, 4).rotateY(Math.PI / 4).scale(1, 1, 0.85), M.hay, 0, 3.1, 0);
  bw(boxGeo(1.0, 1.6, 0.05), new THREE.MeshBasicMaterial({ color: '#1a0c04' }), 0, 0.8, 1.31); // the open door, dark
  barn.position.set(C.x - 1.2, 0, C.z - 3.2);
  S.group.add(barn);
  const flames = Array.from({ length: 14 }, (_, i) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.35 + 0.25 * rand01(sn, 'gf', i), 1.4 + rand01(sn, 'gf', i, 1), 8).translate(0, 0.7, 0), flameMaterial(i % 3 ? '#ff9a3c' : '#ffd36a'));
    f.position.set(-1.4 + rand01(sn, 'gf', i, 2) * 2.8, 2.2 + rand01(sn, 'gf', i, 3) * 1.4, -1.0 + rand01(sn, 'gf', i, 4) * 2.0);
    barn.add(f);
    return f;
  });
  const glow = new THREE.PointLight('#ff8a3c', 0, 22, 1.4); glow.position.set(0, 3.5, 1.5); barn.add(glow);
  const NS = 60, smoke = particles(NS, '#3a3634', 0.9, false); smoke.material.opacity = 0.5; S.group.add(smoke);
  const chain = people(M, S.group, (story.crowd || []).slice(0, 5));
  const buckets = chain.map(({ P }) => { const b = toolGeo('bucket', M); P.r.hand.add(b); return b; });
  const heroC = story.hero || { name: null, job: 'guard' };
  const [hero] = people(M, S.group, [heroC]);
  const child = person(M, '#c9a24a'); child.root.scale.setScalar(0.55); S.group.add(child.root);
  const burnt = new THREE.Mesh(cylGeo(0.07, 0.06, 0.45, 8).translate(0, -0.2, 0), new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 1 }));
  hero.P.r.g.add(burnt); burnt.visible = false;
  const cTag = { pos: V(0, 0, 0), title: 'A child', sub: 'Saved!', P: child, h: 1.35 };
  const labels = [];
  const IN = 0.3, OUT = 0.55, KNEE = 0.62;
  const tmp = new THREE.Vector3();
  return {
    group: S.group, labels, banner: null, phase: 1,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < OUT ? 'Fire in the granary!' : 'A hero in the smoke'),
    focus: S.toWorld(C.x - 1.2, 2.0, C.z - 3.2),
    cam: (u) => ({ pos: S.toWorld(C.x + 5.5 - 0.8 * u, 2.6, C.z + 4.4 - 0.6 * u), look: S.toWorld(C.x - 0.8, 1.5, C.z - 1.8), fov: 58 }),
    update(t, t0, t1) {
      if (!S.on(t, t0, t1)) { glow.intensity = 0; return; }
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      flames.forEach((f, i) => flicker(f, t, i));
      glow.intensity = 40 * (1 + 0.15 * Math.sin(t * 17));
      const sp = smoke.geometry.attributes.position;
      for (let i = 0; i < NS; i++) { const f = (t * 0.25 + i / NS) % 1; sp.setXYZ(i, barn.position.x + (rand01(sn, 'gs', i) - 0.5) * 3 + f * 1.5, 3 + f * 9, barn.position.z + (rand01(sn, 'gs', i, 1) - 0.5) * 2); }
      sp.needsUpdate = true;
      // the bucket chain from the well side to the barn, passing buckets
      chain.forEach(({ P }, i) => {
        P.root.position.set(C.x + 2.6 - i * 0.75, 0, C.z - 0.6 - i * 0.45);
        P.root.rotation.y = -Math.PI * 0.75;
        stride(P, 0, 0);
        const ph = Math.sin(t * 6 + i * 1.2);
        P.r.g.rotation.set(-1.2 + 0.5 * ph, 0, -0.4 * ph); P.l.g.rotation.set(-1.0 - 0.4 * ph, 0, 0.3);
        P.body.rotation.y = 0.4 * ph;
      });
      // the hero: runs into the door, gone in the smoke, out with the child in his arms, down on his knees
      const door = V(C.x - 1.2, 0, C.z - 1.6), start = V(C.x + 1.5, 0, C.z + 1.2), out = V(C.x + 0.6, 0, C.z + 0.4);
      const H = hero.P;
      if (u < IN) walk(H, start, door, ease(u / IN), t, 11, 0.6);
      else if (u < OUT) { H.root.position.copy(door).add(V(0, 0, -1.2)); }
      else walk(H, door, out, span(u, OUT, KNEE), t, 9, 0.5);
      H.root.visible = !(u > IN && u < OUT);
      const kn = span(u, KNEE, KNEE + 0.05);
      if (u > KNEE) { legPose(H, 0, -1.9 * kn, 1.9 * kn); legPose(H, 1, 1.05 * kn, 0.52 * kn); H.root.position.y = -0.45 * kn; H.root.rotation.y = 0.6; H.body.rotation.x = 0.3 + 0.1 * Math.sin(t * 9); } // coughing
      H.r.g.rotation.set(u > OUT ? -1.2 : -0.4, 0, u > OUT ? 0.4 : 0); H.l.g.rotation.set(u > OUT ? -1.2 : -0.4, 0, -0.4);
      burnt.visible = u > OUT;
      // the child: in his arms, then on her feet beside him
      child.root.visible = u > OUT;
      if (u > OUT && u < KNEE + 0.06) { H.r.hand.getWorldPosition(tmp); S.group.worldToLocal(tmp); child.root.position.copy(tmp).add(V(0, -0.4, 0.15)); child.root.rotation.y = H.root.rotation.y; }
      else if (u >= KNEE + 0.06) { child.root.position.set(H.root.position.x + 0.6, 0, H.root.position.z + 0.3); child.root.rotation.y = -0.6; child.r.g.rotation.set(-1.2, 0, 0); }
      hero.tag.sub = u > OUT ? 'Burnt, but alive' : u > IN ? 'Into the smoke!' : hero.tag.sub;
      labels.push(hero.tag, ...(u > OUT ? [cTag] : []), ...chain.slice(0, 3).map((c) => c.tag));
      S.follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the old knight's funeral
export function buildFuneral(args) {
  const { story, M } = args;
  const S = setUp(args);
  if (!S) return null;
  const bearers = people(M, S.group, (story.bearers || []).slice(0, 4));
  const bier = new THREE.Group();
  bier.add(new THREE.Mesh(boxGeo(0.8, 0.12, 2.3), M.woodDark));
  bier.add(new THREE.Mesh(boxGeo(0.7, 0.3, 2.0).translate(0, 0.2, 0), new THREE.MeshStandardMaterial({ color: '#1f2a52', roughness: 0.8 }))); // the pall in the old knight's blue
  const shield = new THREE.Mesh(boxGeo(0.5, 0.05, 0.62).translate(0, 0.38, 0.1), M.iron); bier.add(shield);
  const cross = new THREE.Mesh(boxGeo(0.08, 0.06, 0.5).translate(0, 0.42, 0.1), M.clothRed); bier.add(cross);
  const sword = toolGeo('sword', M); sword.rotation.x = Math.PI / 2; sword.position.set(0, 0.42, -0.6); bier.add(sword);
  S.group.add(bier);
  const banner = new THREE.Group();
  banner.add(new THREE.Mesh(cylGeo(0.03, 0.03, 3.0, 6).translate(0, 1.5, 0), M.woodDark));
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.1).translate(0.38, 2.4, 0), new THREE.MeshStandardMaterial({ color: '#1f2a52', side: THREE.DoubleSide })); banner.add(cloth);
  const bearerOfBanner = person(M, JOBS.guard.color); S.group.add(bearerOfBanner.root); bearerOfBanner.r.hand.add(banner); banner.position.set(0, -0.8, 0);
  const mourners = people(M, S.group, (story.crowd || []).slice(0, 6));
  const labels = [];
  const bTag = { pos: V(0, 0, 0), title: 'The Old Knight', sub: 'Forty years at the gate', P: { root: bier }, h: 0.9 };
  return {
    group: S.group, labels, banner: 'Farewell to the old knight', phase: 0.5, fog: 0.012,
    focus: S.toWorld(C.x, 1.2, C.z),
    // well out to the side: the procession crosses the frame, the far row of mourners behind it
    cam: (u) => ({ pos: S.toWorld(C.x + 8.5, 2.6, C.z + 1.0), look: S.toWorld(C.x - 0.5, 1.0, C.z - 3 + 5 * u), fov: 52 }),
    update(t, t0, t1) {
      if (!S.on(t, t0, t1)) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // slow steps across the square
      const z0 = C.z - 6, z1 = C.z + 6;
      const z = z0 + (z1 - z0) * u;
      bier.position.set(C.x, 1.05, z);
      bearers.forEach(({ P }, i) => {
        P.root.position.set(C.x + (i % 2 ? 0.45 : -0.45), 0, z + (i < 2 ? 0.8 : -0.8));
        P.root.rotation.y = 0;
        stride(P, t * 3, 0.25);
        P.r.g.rotation.set(i % 2 ? -0.3 : -2.6, 0, 0); P.l.g.rotation.set(i % 2 ? -2.6 : -0.3, 0, 0); // a hand up under the bier
      });
      bearerOfBanner.root.position.set(C.x, 0, z + 2.0); bearerOfBanner.root.rotation.y = 0; stride(bearerOfBanner, t * 3, 0.25);
      bearerOfBanner.r.g.rotation.set(-0.5, 0, 0);
      cloth.rotation.y = 0.15 * Math.sin(t * 1.5);
      // the mourners along the way, heads bowed as it passes
      mourners.forEach(({ P }, i) => {
        const s = i % 2 ? 1 : -1, mz = C.z - 3 + Math.floor(i / 2) * 3;
        P.root.position.set(C.x + s * 2.4, 0, mz);
        P.root.rotation.y = -s * Math.PI / 2;
        const bow = clamp01(1 - Math.abs(z - mz) / 2.5);
        P.body.rotation.x = 0.45 * bow;
        P.r.g.rotation.set(-0.5 * bow, 0, 0.3 * bow); P.l.g.rotation.set(-0.5 * bow, 0, -0.3 * bow);
      });
      labels.push(bTag, ...bearers.slice(0, 2).map((b) => b.tag), ...mourners.slice(0, 2).map((m) => m.tag));
      S.follow(labels);
    },
  };
}
