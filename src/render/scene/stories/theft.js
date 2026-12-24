// The Golden Apple stolen (owner 2026-12-14, src/sim/stories.js `appletheft`): the apple the Crusaders brought home rests on
// its pedestal by the throne (throne.js `throneHall`, `apple`). One shot in the throne room, three parts (owner 2026-12-14,
// after the first render: "più nascosto il furto della mela e mostrare che almeno le guardie ci abbiano provato a cercarla"):
//  - night: the hall dark, only the apple's glow; close on the cushion, a gloved hand reaches out of the dark and takes it,
//    and the glow goes out. The thief is never seen, only a black sleeve.
//  - morning: the cushion empty, the King storms at it.
//  - the search: four guards turn the hall over: one with a lantern under the throne, one prodding the tapestries with his
//    spear, one under the carpet, one in a chest; they shrug, and the King hangs his head. Never found.
// Nobody finds it: the Crusade can ride out again to win it back (stories.js). The thief is nobody's villager.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { CASTLE } from '../../../sim/world.js';
import { cylGeo, boxGeo } from '../kit.js';
import { king, bannerGuard } from './royal.js';
import { throneHall } from './throne.js';
import { person, stride, legPose, castTag, ease, clamp01, flicker, castPerson, flameMaterial } from './common.js';
import { toolGeo } from '../work.js';

const KING = new THREE.Vector3(0, 0.6, -8.15);
const NIGHT = 0.3, GONE = 0.5, SHRUG = 0.84; // shares of the shot: the night, the empty cushion, the search, the shrug
const span = (u, a, b) => clamp01((u - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildTheft(args) {
  const { story, M } = args;
  const group = new THREE.Group();
  group.position.set(0, CASTLE.ground - 60, 0); // under the castle, as the throne room
  group.visible = false;
  const toWorld = (v) => v.clone().add(group.position);
  const { flames, lights, fill, daylight, relic } = throneHall(M, group, { apple: true });
  const glow = lights[lights.length - 1]; // the apple's own light (throne.js)
  const day = daylight.color.clone(), dark = new THREE.Color('#06080f');
  const K = king(M, { seated: false });
  group.add(K.root);
  const kTag = { pos: V(0, 0, 0), title: 'The King', sub: '', P: K, h: 2.45 };
  const tmp = new THREE.Vector3();
  const rest = relic.position.clone();

  // the thief: only a black sleeve and glove ever in the frame, out of the dark at the left of the cushion
  const T = person(M, '#0c0b10');
  if (T.hat) T.hat.visible = false;
  const black = new THREE.MeshStandardMaterial({ color: '#0a090d', roughness: 0.95 });
  T.body.add(new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10).translate(0, 1.12, 0), black)); // a hood over the whole head
  T.root.traverse((m) => { if (m.isMesh) m.material = black; }); // all black: gloves, sleeves, boots
  T.root.position.set(rest.x - 0.75, 0.3, rest.z + 0.2);
  T.root.rotation.y = Math.PI / 2; // facing the pedestal
  group.add(T.root);

  // the guards of the search: two named, two of the King's own (no names)
  const named = (story.guards || []).slice(0, 2).map((c) => { const P = castPerson(M, JOBS[c.job]?.color || JOBS.guard.color, c); group.add(P.root); return { P, tag: { ...castTag(c), P } }; });
  const extra = Array.from({ length: 4 - named.length }, () => { const P = bannerGuard(M).P; P.r.hand.clear(); group.add(P.root); return { P, tag: null }; }); // (no banner pole: searching)
  const [G0, G1, G2, G3] = [...named, ...extra];
  // a lantern for the one under the throne, a spear for the tapestries, a chest with its lid
  const lantern = new THREE.Group();
  lantern.add(new THREE.Mesh(boxGeo(0.14, 0.2, 0.14), M.iron));
  const lf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), flameMaterial('#ffcf6a'));
  lantern.add(lf);
  lantern.position.set(0, -0.12, 0.1);
  G0.P.r.hand.add(lantern);
  const spear = toolGeo('spear', M); G1.P.r.hand.add(spear);
  const chest = new THREE.Group();
  chest.add(new THREE.Mesh(boxGeo(1.0, 0.55, 0.6).translate(0, 0.275, 0), M.woodDark));
  const lid = new THREE.Group(); lid.position.set(0, 0.55, -0.3);
  lid.add(new THREE.Mesh(boxGeo(1.02, 0.1, 0.62).translate(0, 0.05, 0.31), M.wood));
  chest.add(lid);
  chest.position.set(1.9, 0.6, -6.9);
  group.add(chest);
  // somebody searches under the carpet: a hump that crawls along it (2026-12-24: the search stood still)
  const hump = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a5121f', roughness: 0.95 }));
  hump.castShadow = true;
  const crawler = new THREE.Group(), bumps = [hump, ...Array.from({ length: 5 }, () => hump.clone())]; crawler.add(...bumps); group.add(crawler); // back, head, two arms, two legs
  // the crowd: the named villagers gather at the back of the hall in the morning
  const crowd = (story.crowd || []).slice(0, 4).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c);
    P.root.position.set(-1.6 + i * 1.05, 0, 1.4 + (i % 2) * 0.6);
    P.root.rotation.y = Math.PI;
    group.add(P.root);
    return { P, tag: { ...castTag(c), P } };
  });
  const labels = [];
  return {
    group, labels, interior: true,
    banner: null,
    bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < NIGHT ? 'A thief in the night...' : u < GONE ? 'The Golden Apple is gone!' : u < SHRUG ? 'The guards search everywhere...' : '...but it is never found.'; },
    focus: toWorld(V(rest.x, 1.3, rest.z)),
    cam(u) {
      if (u < NIGHT) return { pos: toWorld(V(rest.x + 0.85, rest.y + 0.25, rest.z + 1.25)), look: toWorld(V(rest.x - 0.1, rest.y - 0.05, rest.z)), fov: 38 }; // close on the cushion
      if (u < GONE) { const m = ease(span(u, NIGHT, GONE)); return { pos: toWorld(V(rest.x + 2.0 - 0.3 * m, 2.5, rest.z + 4.2 - 0.6 * m)), look: toWorld(V(rest.x + 0.9, 1.4, rest.z)), fov: 56 }; }
      const m = ease(span(u, GONE, 1)); // the whole hall, from high at the back: the search
      return { pos: toWorld(V(0.7 - 0.3 * m, 3.1 - 0.2 * m, 0.4 - 0.8 * m)), look: toWorld(V(0.3, 1.0, -6.4)), fov: 60 };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      group.visible = on;
      const u = clamp01((t - t0) / (t1 - t0)), night = u < NIGHT;
      const n = u / NIGHT, taken = night && n > 0.55;
      for (const l of lights) {
        l.visible = on;
        const base = l === glow ? (u < NIGHT ? (taken ? 0 : 2.5) : 0) : l === fill ? (night ? 0.3 : 14) : (night ? 0.5 : 10);
        l.intensity = on ? base * (1 + 0.08 * Math.sin(t * 11 + l.position.z)) : 0;
      }
      if (!on) return;
      daylight.color.copy(night ? dark : day);
      labels.length = 0;
      flames.forEach((f, k) => { flicker(f, t, k * 2); f.visible = !night; }); // the torches out for the night
      for (const g of [G0, G1, G2, G3]) g.P.root.visible = !night;
      for (const c of crowd) c.P.root.visible = !night;
      K.root.visible = !night;
      T.root.visible = night;
      if (night) {
        // the hand: out of the dark, onto the apple, back into the dark with it
        const reach = span(n, 0.2, 0.5) - span(n, 0.6, 0.85);
        stride(T, 0, 0);
        T.root.position.set(rest.x - 0.75 - 0.5 * span(n, 0.6, 0.9), 0.3, rest.z + 0.2);
        T.r.g.rotation.set(-1.5 - 0.15 * reach, 0, 0);
        T.r.g.position.z = 0;
        T.body.rotation.x = 0.1 + 0.25 * reach; // leaning in
        if (!taken) { relic.position.copy(rest); relic.rotation.y = t * 0.8; }
        else { T.r.hand.getWorldPosition(tmp); group.worldToLocal(tmp); relic.position.copy(tmp).add(V(0, 0.04, 0)); }
        relic.visible = n < 0.88;
        return;
      }
      relic.visible = false; // never found
      // the King: at the empty cushion, fists up; then in the search, his head hung
      const s = u > GONE;
      K.root.position.set(rest.x + 0.8, 0.6, rest.z - 0.7);
      K.root.rotation.y = -0.3;
      const fume = Math.sin(t * 9);
      if (u < SHRUG) { K.r.g.rotation.set(-2.4 + 0.4 * fume, 0, -0.3); K.l.g.rotation.set(-2.4 - 0.4 * fume, 0, 0.3); K.body.rotation.x = -0.1; }
      else { K.r.g.rotation.set(-1.6, 0, 0.4); K.l.g.rotation.set(-1.6, 0, -0.4); K.body.rotation.x = 0.35; } // head in his hands
      labels.push(kTag);
      const shrug = u > SHRUG;
      const shrugArms = (P, y) => { P.r.g.rotation.set(-0.5, 0, -0.9); P.l.g.rotation.set(-0.5, 0, 0.9); P.body.rotation.x = 0; legPose(P, 0, 0, 0); legPose(P, 1, 0, 0); P.root.position.y = y; };
      // G0: on his knees by the throne, the lantern held low under it
      G0.P.root.position.set(0.9, 0.6, -7.3); G0.P.root.rotation.y = -Math.PI * 0.75;
      if (!shrug) { legPose(G0.P, 0, -1.9, 1.9); legPose(G0.P, 1, -1.9, 1.9); G0.P.root.position.y = 0.6 - 0.5; G0.P.body.rotation.x = 0.9; G0.P.r.g.rotation.set(-1.2, 0, 0); G0.P.l.g.rotation.set(-0.6, 0, 0.3); }
      else shrugArms(G0.P, 0.6);
      flicker(lf, t, 3);
      // G1: prodding the banners on the back wall behind the pedestal with his spear
      const walk1 = span(u, GONE, SHRUG);
      G1.P.root.position.set(1.2 + 0.35 * walk1, 0.6, -8.6); G1.P.root.rotation.y = Math.PI;
      stride(G1.P, 0, 0);
      if (!shrug) { G1.P.r.g.rotation.set(-1.4 - 0.9 * Math.max(0, Math.sin(t * 7)), 0, 0); G1.P.l.g.rotation.set(-0.3, 0, 0.2); } else shrugArms(G1.P, 0.6);
      // G2: crawling under the carpet, then up beside it
      const crawl = t * 5.5, hz = -5.0 + 1.7 * span(u, GONE, SHRUG) + 0.05 * Math.sin(crawl);
      G2.P.root.position.set(-1.25, 0, hz - 0.2); G2.P.root.rotation.y = 0.2;
      crawler.visible = s && !shrug; crawler.position.set(-0.1 + 0.15 * Math.sin(crawl / 3), 0.005, hz); crawler.rotation.y = 0.25 * Math.sin(crawl / 3);
      const st = Math.sin(crawl); [[0, 0, 0.27, 0.32 + 0.03 * st, 0.45], [0, 0.62, 0.19, 0.27, 0.2], [0.3, 0.55 + 0.16 * st, 0.1, 0.13, 0.27], [-0.3, 0.55 - 0.16 * st, 0.1, 0.13, 0.27], [0.17, -0.6 - 0.14 * st, 0.12, 0.15, 0.35], [-0.17, -0.6 + 0.14 * st, 0.12, 0.15, 0.35]].forEach(([x, z, a, b, c], k) => { bumps[k].position.set(x, 0, z); bumps[k].scale.set(a, b, c); });
      if (shrug) shrugArms(G2.P, 0);
      // G3: fallen head first into the chest, his legs in the air
      lid.rotation.x = -1.6; G3.P.root.rotation.order = 'YXZ';
      if (!shrug) { G3.P.root.position.set(1.9, 2.42 + 0.04 * Math.sin(t * 12), -6.9); G3.P.root.rotation.set(Math.PI - 0.12, Math.PI, 0.05 * Math.sin(t * 7)); stride(G3.P, t * 13, 0.75); G3.P.r.g.rotation.set(-0.3 + 0.2 * Math.sin(t * 9), 0, -0.5); G3.P.l.g.rotation.set(-0.3 - 0.2 * Math.sin(t * 9), 0, 0.5); }
      else { G3.P.root.position.set(1.9, 0.6, -6.25); G3.P.root.rotation.set(0, 0, 0); shrugArms(G3.P, 0.6); }
      for (const g of [G0, G1, G2, G3]) {
        g.P.root.visible = s && (g !== G2 || shrug); // they come in for the search
        if (g.tag && g.P.root.visible) { g.tag.sub = shrug ? 'Nothing!' : 'Searching...'; labels.push(g.tag); }
      }
      for (const c of crowd) { c.P.r.g.rotation.set(-0.8, 0, -0.5); c.P.l.g.rotation.set(-0.8, 0, 0.5); if (s) labels.push(c.tag); }
      for (const l of labels) { l.P.root.getWorldPosition(tmp); l.pos.set(tmp.x, tmp.y + (l.h ?? 2.3), tmp.z); }
    },
  };
}
