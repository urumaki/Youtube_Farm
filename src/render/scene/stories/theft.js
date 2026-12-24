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
import { reach } from './masterpiece.js';

const KING = new THREE.Vector3(0, 0.6, -8.15);
const NIGHT = 0.3, GONE = 0.46, CHEST = 0.58, HALL = 0.7, SHRUG = 0.87; // shares of the shot: the night, the empty cushion, the search, the shrug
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
  T.root.traverse((m) => { if (m.isMesh) m.material = black; }); // all black: sleeves, boots
  const glove = new THREE.MeshStandardMaterial({ color: '#8a6442', roughness: 0.8 }); for (const S of [T.r, T.l]) S.hand.traverse((m) => { if (m.isMesh) m.material = glove; });
  // the glove round the apple: two fingers over it, the thumb under (the apple's middle: GRIP in the hand's frame)
  const GRIP = V(0, -0.15, 0), arc = (x, from, len, r = 0.128) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.021, 8, 18, len).rotateZ(from).rotateY(Math.PI / 2), glove); m.position.copy(GRIP).setX(x); T.r.hand.add(m); return m; }; const fingers = [arc(-0.05, Math.PI / 2, -2.1), arc(0.0, Math.PI / 2, -2.3), arc(0.05, Math.PI / 2, -2.1), arc(0.0, Math.PI / 2, 1.6)];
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
  // somebody searches under the carpet: a hump, his legs still out at its edge, kicking (2026-12-24: the search stood still)
  const crawler = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: '#a5121f', roughness: 0.95 }), bumps = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), red); m.castShadow = true; crawler.add(m); return m; }); // back, head, two arms
  const kick = [-1, 1].map((k) => { const g = new THREE.Group(); g.add(new THREE.Mesh(cylGeo(0.085, 0.1, 0.62, 10).rotateZ(Math.PI / 2).translate(-0.31, 0, 0), M.leather || M.woodDark)); const b = new THREE.Mesh(boxGeo(0.14, 0.26, 0.16).translate(-0.66, 0.03, 0), M.woodDark); g.add(b); g.position.set(-0.72, 0.16, k * 0.14); g.traverse((m) => { m.castShadow = true; }); crawler.add(g); return g; });
  const tail = new THREE.Mesh(cylGeo(0.2, 0.3, 0.42, 14).rotateZ(-Math.PI / 2).translate(-0.62, 0.2, 0), new THREE.MeshStandardMaterial({ color: '#2f4a86', roughness: 0.9 })); tail.scale.y = 0.85; crawler.add(tail);
  group.add(crawler);
  const linen = ['#e8dcc0', '#c79a3a', '#7d1426', '#4a6a8a'].map((c) => { const m = new THREE.Mesh(boxGeo(0.34, 0.03, 0.26), new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 })); m.castShadow = true; group.add(m); return m; }); // out of the chest, over his shoulder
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
      if (u < CHEST) { const m = span(u, GONE, CHEST); return { pos: toWorld(V(0.2 - 0.2 * m, 2.35, 1.1 - 0.4 * m)), look: toWorld(V(-0.72, 0.4, -3.2)), fov: 46 }; } // under the carpet
      if (u < HALL) { const m = span(u, CHEST, HALL); return { pos: toWorld(V(0.35 + 0.2 * m, 2.1, -3.2 - 0.2 * m)), look: toWorld(V(1.85, 1.55, -6.9)), fov: 48 }; } // in the chest
      const m = ease(span(u, HALL, 1)); // the whole hall, from high at the back: the search
      return { pos: toWorld(V(0.7 - 0.3 * m, 3.1 - 0.2 * m, 0.4 - 0.8 * m)), look: toWorld(V(0.3, 1.0, -6.4)), fov: 60 };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      group.visible = on;
      const u = clamp01((t - t0) / (t1 - t0)), night = u < NIGHT;
      const n = u / NIGHT, taken = night && n > 0.55;
      for (const l of lights) {
        l.visible = on;
        const base = l === glow ? (u < NIGHT ? (taken ? 1.1 : 2.5) : 0) : l === fill ? (night ? 1.6 : 14) : (night ? 0.5 : 10);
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
        
        stride(T, 0, 0);
        T.root.position.set(rest.x - 0.75 - 0.5 * span(n, 0.6, 0.9), 0.3, rest.z + 0.2);
        // out of the dark to the apple, a moment's rest, then up and away with it
        const come = ease(span(n, 0.12, 0.45)), lift = ease(span(n, 0.56, 0.7)), away = ease(span(n, 0.68, 0.92));
        relic.position.copy(rest).add(V(-1.0 * away, 0.16 * lift, 0.25 * away)); relic.rotation.y = 0.4;
        T.root.position.set(rest.x - 0.72 - 0.55 * away, 0.3, rest.z + 0.1); T.body.rotation.x = 0.12; T.body.updateMatrixWorld(true);
        const grip = T.root.worldToLocal(group.localToWorld(relic.position.clone().add(V(-0.15 - 0.55 * (1 - come), 0.02 + 0.12 * (1 - come), 0)))); for (let k = 0; k < 5; k++) { reach(T, 'r', grip); T.root.updateWorldMatrix(true, true); tmp.copy(GRIP); T.r.hand.localToWorld(tmp); grip.add(T.root.worldToLocal(group.localToWorld(relic.position.clone().add(V(-0.45 * (1 - come), 0.1 * (1 - come), 0)))).sub(T.root.worldToLocal(tmp)).multiplyScalar(0.8)); } // (until the apple lies in the glove)
        if (taken) { tmp.copy(GRIP); T.r.hand.localToWorld(tmp); group.worldToLocal(tmp); relic.position.lerp(tmp, ease(span(n, 0.55, 0.66))); }
        relic.visible = n < 0.95;
        return;
      }
      relic.visible = false; // never found
      // the King: at the empty cushion, fists up; then in the search, his head hung
      const s = u > GONE;
      K.root.position.set(rest.x + 0.8, 0.6, rest.z - 0.7);
      K.root.rotation.y = -0.3;
      const fume = Math.sin(t * 9);
      K.body.rotation.x = u < SHRUG ? 0.1 * fume : 0.3; for (const [k, sx] of [['r', 1], ['l', -1]]) reach(K, k, V(sx * (0.3 + 0.02 * fume), u < SHRUG ? 1.72 : 1.6, u < SHRUG ? 0.12 : 0.42)); // his head in his hands
      labels.push(kTag);
      const shrug = u > SHRUG;
      const shrugArms = (P, y) => { P.r.g.rotation.set(-0.5, 0, -0.9); P.l.g.rotation.set(-0.5, 0, 0.9); P.body.rotation.x = 0; legPose(P, 0, 0, 0); legPose(P, 1, 0, 0); P.root.position.y = y; };
      // G0: up and down before the throne, the lantern held out, looking left and right
      const g0 = (t * 0.32) % 2, gx = g0 < 1 ? g0 : 2 - g0; G0.P.root.position.set(1.0 - 1.9 * gx, 0.6, -6.75); G0.P.root.rotation.y = shrug ? 0 : (g0 < 1 ? -1 : 1) * Math.PI / 2 + 0.5 * Math.sin(t * 4);
      if (!shrug) { stride(G0.P, t * 7, 0.45); G0.P.r.g.rotation.set(-1.45, 0, -0.1); G0.P.l.g.rotation.set(-0.5, 0, 0.2); G0.P.body.rotation.x = 0.12; } else { stride(G0.P, 0, 0); shrugArms(G0.P, 0.6); }
      flicker(lf, t, 3);
      // G1: prodding the banners on the back wall behind the pedestal with his spear
      const walk1 = span(u, GONE, SHRUG);
      G1.P.root.position.set(1.2 + 0.35 * walk1, 0.6, -8.6); G1.P.root.rotation.y = Math.PI;
      stride(G1.P, 0, 0);
      if (!shrug) { G1.P.r.g.rotation.set(-1.4 - 0.9 * Math.max(0, Math.sin(t * 7)), 0, 0); G1.P.l.g.rotation.set(-0.3, 0, 0.2); } else shrugArms(G1.P, 0.6);
      // G2: under the carpet, then up beside it
      const hz = -3.35 + 0.35 * span(u, GONE, SHRUG), wr = Math.sin(t * 8);
      G2.P.root.position.set(-1.5, 0, -3.0); G2.P.root.rotation.y = 0.2;
      crawler.visible = s && !shrug; crawler.position.set(-0.55 + 0.05 * wr, 0.03, hz); crawler.rotation.y = 0.12 * Math.sin(t * 4);
      [[-0.12, 0, 0.5, 0.36 + 0.03 * wr, 0.27], [0.5, 0.05 * wr, 0.2, 0.3, 0.19], [0.55 + 0.12 * wr, 0.28, 0.3, 0.13, 0.1], [0.55 - 0.12 * wr, -0.28, 0.3, 0.13, 0.1]].forEach(([x, z, a, b, c], k) => { bumps[k].position.set(x, 0, z); bumps[k].scale.set(a, b, c); });
      kick.forEach((g, k) => { g.rotation.z = -0.35 - 0.35 * Math.sin(t * 13 + k * Math.PI); });
      if (shrug) shrugArms(G2.P, 0);
      if (G3.P.hat) G3.P.hat.visible = shrug;
      // G3: fallen head first into the chest, his legs in the air
      lid.rotation.x = -1.6; G3.P.root.rotation.order = 'YXZ';
      if (!shrug) { G3.P.root.position.set(1.9, 2.42 + 0.04 * Math.sin(t * 12), -6.9); G3.P.root.rotation.set(Math.PI - 0.12, Math.PI, 0.05 * Math.sin(t * 7)); stride(G3.P, t * 13, 0.75); G3.P.r.g.rotation.set(-0.3 + 0.2 * Math.sin(t * 9), 0, -0.5); G3.P.l.g.rotation.set(-0.3 - 0.2 * Math.sin(t * 9), 0, 0.5); }
      linen.forEach((m, k) => { const q = (t * 1.15 + k / 4) % 1; m.visible = s && !shrug; m.position.set(1.9 + (k % 2 ? 0.75 : -0.85) * q, 1.05 + 4.6 * q * (1 - q) - 0.42 * q, -6.75 + (0.9 + 0.2 * k) * q); m.rotation.set(q * 6, k, q * 4); }); // (out it all flies)
      if (shrug) { G3.P.root.position.set(1.9, 0.6, -6.25); G3.P.root.rotation.set(0, 0, 0); shrugArms(G3.P, 0.6); }
      for (const g of [G0, G1, G2, G3]) {
        g.P.root.visible = s && (g !== G2 || shrug); // they come in for the search
        if (g.tag && g.P.root.visible) { g.tag.sub = shrug ? 'Nothing!' : 'Searching...'; labels.push(g.tag); }
      }
      for (const c of crowd) { c.P.r.g.rotation.set(-0.8, 0, -0.5); c.P.l.g.rotation.set(-0.8, 0, 0.5); if (s) labels.push(c.tag); }
      for (const l of labels) { l.P.root.getWorldPosition(tmp); l.pos.set(tmp.x, tmp.y + (l.h ?? 2.3), tmp.z); }
    },
  };
}
