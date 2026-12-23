// A falconer's day the second time (owner 2026-12-21: an event that comes back is never told the same way twice running): the
// falcon has other plans. The hood comes off in the clearing and she is gone before the falconer has said a word; in the
// market she takes a string of sausages out of a guard's hands; over the roofs with them; then she eats her lunch on a
// villager's hat, deaf to every call; and when at last she comes, she lands on the falconer's head. The clearing, the falcon
// and the flight are falconer.js's. Comic: nobody is scratched.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { CASTLE } from '../../../sim/world.js';
import { boxGeo, cylGeo } from '../kit.js';
import { nod } from '../work.js';
import { person, castPerson, castTag, stage, stride, ease, clamp01 } from './common.js';
import { handFalcon } from '../howto/raptor.js';
import { place } from './falconer.js';

export const THIEF_SHOTS = [['order', 0, 4.5], ['snatch', 4.5, 8.5], ['roofs', 8.5, 12.5], ['hat', 12.5, 18], ['head', 18, 23.5]];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp;
const span = (u, a, b) => clamp01((u - a) / (b - a));
const say = (at, a, b) => (t, t0, t1) => ((t - t0) / (t1 - t0) < at ? a : b);
const FOLK = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d', '#a0522d', '#56606e', '#b5476b'];

/** A string of sausages, hanging from its top. */
function sausages(n = 5) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#a8432f', roughness: 0.45 }), links = [];
  let parent = g;
  for (let i = 0; i < n; i++) {
    const l = new THREE.Group(), s = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.13, 4, 8).translate(0, -0.12, 0), m);
    s.castShadow = true;
    l.position.y = i ? -0.24 : 0;
    l.add(s);
    parent.add(l);
    links.push(l);
    parent = l;
  }
  return { g, swing(t, a, trail = 0) { links.forEach((l, i) => { l.rotation.x = (i ? 0.25 : 1) * trail + a * Math.sin(t * 6 + i * 0.7); l.rotation.z = a * 0.6 * Math.cos(t * 5 + i); }); } };
}
/** The falconer: glove on, `hero` in his clothes. */
function falconerOf(M, hero, group) {
  const P = castPerson(M, JOBS.falconer?.color || '#6b5a2a', hero);
  group.add(P.root);
  const gl = new THREE.Mesh(cylGeo(0.07, 0.06, 0.22, 8), new THREE.MeshStandardMaterial({ color: '#8a6a3a', roughness: 0.8 }));
  P.l.hand.add(gl);
  return P;
}

// ---- the clearing: the order, and off she goes
function orderShot(args) {
  const { story, M } = args, { A, town, side, glove, yaw } = place(args), group = new THREE.Group();
  group.visible = false;
  const hero = story.hero || { name: null, job: 'falconer' }, P = falconerOf(M, hero, group), F = handFalcon(), tag = castTag(hero, 'Falconer'), tmp = V(0, 0, 0), OFF = 0.5;
  P.root.position.copy(A);
  P.root.rotation.y = yaw;
  F.bird.scale.setScalar(1.25);
  group.add(F.bird);
  return {
    group, labels: [tag], banner: null, bannerAt: say(OFF + 0.06, 'One rabbit, please.', '...That is not the way.'), phase: 0.12, focus: A.clone().add(V(0, 1.5, 0)),
    cam: (u) => ({ pos: A.clone().addScaledVector(town, 3.9).addScaledVector(side, -2.2 + 0.7 * u).add(V(0, 1.75, 0)), look: glove.clone().add(V(0, 0.15 + 0.5 * ease(span(u, OFF, 0.75)), 0)), fov: 50 }),
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0), off = span(u, OFF, 0.95);
      stride(P, 0, 0);
      P.l.g.rotation.set(-1.35, 0, 0.35);
      P.r.g.rotation.set(u < 0.2 ? -1.5 : u < OFF ? -1.55 : -0.3 - 1.2 * span(u, 0.75, 0.85), 0, u < 0.2 ? 0.5 : u < OFF ? -0.5 : 0); // the hood off; "that way"; ...
      nod(P, u > OFF ? -0.35 : 0.1);
      P.head.rotation.y = P.hat.rotation.y = u > OFF ? 1.0 * span(u, OFF, 0.75) : 0;
      P.l.hand.getWorldPosition(tmp);
      const from = tmp.clone().add(V(0, 0.14, 0)), to = A.clone().addScaledVector(town, -9).addScaledVector(side, 5).add(V(0, 7, 0)), top = from.clone().lerp(to, 0.4).add(V(0, 1.6, 0));
      const at = (k) => from.clone().lerp(top, k).lerp(top.clone().lerp(to, k), k), b = at(off * off), d = at(Math.min(1, off * off + 0.02)).sub(b);
      F.bird.position.copy(b);
      F.bird.rotation.set(off > 0 ? -0.35 : 0, off > 0 ? Math.atan2(d.x, d.z) : yaw + 0.5 * Math.sin(t * 2.4), 0);
      F.hood.visible = u < 0.18;
      F.flap(t, off > 0 ? 1 : 0, off <= 0);
      tag.pos.copy(P.root.position).add(V(0, 2.4, 0));
    },
  };
}

// ---- the market frame
const Z = 3;
function market(args, n = 8) {
  const { M, buildings, story } = args, st = stage(buildings);
  if (!st) return null;
  const { group } = st;
  group.visible = false;
  const F = handFalcon(), S = sausages();
  F.bird.scale.setScalar(1.25);
  group.add(F.bird, S.g);
  const folk = Array.from({ length: n }, (_, i) => { const P = person(M, FOLK[i % FOLK.length]); group.add(P.root); return P; });
  return { st, group, F, S, folk, hero: story.hero || { name: null, job: 'falconer' } };
}
const local = (group, o, out = V(0, 0, 0)) => { o.updateWorldMatrix(true, false); return group.worldToLocal(o.getWorldPosition(out)); };
const put = (P, x, z, dx, dz, y = 0) => { stride(P, 0, 0); P.body.rotation.set(0, 0, 0); P.root.position.set(x, y, z); P.root.rotation.y = Math.atan2(dx, dz); P.r.g.rotation.set(0, 0, 0); P.l.g.rotation.set(0, 0, 0); nod(P, 0); P.head.rotation.y = P.hat.rotation.y = 0; };

// ---- a guard's lunch, and then no lunch
function snatchShot(args) {
  const K = market(args);
  if (!K) return null;
  const { st, group, F, S, folk } = K, { M } = args, G = person(M, JOBS.guard.color), GRAB = 0.42;
  group.add(G.root);
  // the butcher's table behind, sausages on a rail
  const mesh = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  mesh(boxGeo(2.8, 0.85, 0.9), M.wood, 0, 0.42, Z - 2.2);
  for (const x of [-1.3, 1.3]) mesh(boxGeo(0.09, 2.4, 0.09), M.woodDark, x, 1.2, Z - 2.6);
  mesh(boxGeo(2.8, 0.07, 0.07), M.woodDark, 0, 2.15, Z - 2.55);
  mesh(boxGeo(3.0, 0.07, 1.3), M.clothRed, 0, 2.42, Z - 2.35).rotation.x = 0.12;
  for (let i = 0; i < 6; i++) { const s = sausages(3); s.g.position.set(-1.1 + i * 0.44, 2.12, Z - 2.5); group.add(s.g); }
  const B = person(M, JOBS.butcher?.color || '#9b3b32');
  group.add(B.root);
  return {
    group, labels: [], banner: null, bannerAt: say(GRAB, 'Meanwhile, in the market...', 'Hey! My sausages!'), phase: 0.12, quietTown: true, low: true, focus: st.toWorld(0, 1.2, Z),
    cam: (u) => ({ pos: st.toWorld(1.9 - 0.4 * u, 1.55, Z + 4.6), look: st.toWorld(0.1 - 0.5 * span(u, GRAB, 0.8), 1.35 + 0.55 * ease(span(u, GRAB, 0.75)), Z - 0.2), fov: 52 }),
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0), gone = u >= GRAB;
      put(G, 0, Z, 0.25, 1);
      G.r.g.rotation.set(gone ? -1.9 : -2.35 + 0.1 * Math.sin(t * 5), 0, 0.12); // up to the mouth; still up, empty
      G.l.g.rotation.set(gone && u > 0.62 ? -2.7 : -0.6, 0, 0.4);
      nod(G, gone ? (u < 0.6 ? 0.25 : -0.4) : -0.15);
      if (gone && u > 0.62) G.root.position.y = 0.12 * Math.abs(Math.sin(t * 9)); // hopping after it
      put(B, 0.7, Z - 3.2, -0.2, 1);
      B.r.g.rotation.set(gone ? -2.6 : -0.7 + 0.3 * Math.sin(t * 6), 0, -0.3);
      const hand = local(group, G.r.hand).add(V(0, 0.02, 0.05));
      // down out of the sky from the right, through his hand, up and away to the left
      const inn = V(6.5, 6.5, Z + 1.0), out = V(-5.5, 6.2, Z - 1.5), k = gone ? span(u, GRAB, 0.95) : 1 - span(u, 0.1, GRAB), b = hand.clone().add(V(0, 0.2, 0)).lerp(gone ? out : inn, gone ? k : k);
      b.y += -0.9 * Math.sin(Math.PI * k) * 0.6;
      F.bird.visible = u > 0.1;
      F.bird.position.copy(b);
      F.bird.rotation.set(gone ? -0.4 : 0.55 * k, -Math.PI / 2 - 0.15, 0);
      F.hood.visible = false;
      F.flap(t, gone ? 1 : 0.15);
      S.g.position.copy(gone ? b.clone().add(V(0, -0.08, 0)) : hand);
      S.swing(t, gone ? 0.25 : 0.06, 0);
      folk.forEach((P, i) => { put(P, -5 + i * 1.5, Z - 4.2 - (i % 2) * 0.7, 0.1, 1); if (gone) P.r.g.rotation.set(i % 2 ? -2.2 : -1.6, 0, -0.1); });
    },
  };
}

// ---- over the roofs with them
function roofsShot(args) {
  const { M } = args, { curve } = place(args), group = new THREE.Group(), F = handFalcon(), S = sausages(6);
  group.visible = false;
  F.bird.scale.setScalar(1.6);
  S.g.scale.setScalar(1.7);
  group.add(F.bird, S.g);
  const s = (u) => 0.3 + 0.2 * u, at = (u) => curve.getPointAt(clamp01(s(u))), tan = (u) => curve.getTangentAt(clamp01(s(u)));
  return {
    group, labels: [], banner: 'Stop, thief!', phase: 0.12, low: true, focus: V(0, CASTLE.ground, 0),
    // ahead of her and a little below, looking back: the beak, the sausages, the roofs behind
    cam(u) { const b = at(u), d = tan(u), sd = V(-d.z, 0, d.x).normalize(); return { pos: b.clone().addScaledVector(d, 3.4 - 0.5 * u).addScaledVector(sd, 1.8).add(V(0, 0.75, 0)), look: b.clone().add(V(0, -0.45, 0)), fov: 60 }; },
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0)), b = at(u), d = tan(u);
      F.bird.position.copy(b);
      F.bird.rotation.set(-Math.asin(clamp01(d.y)) * 0.8, Math.atan2(d.x, d.z), 0);
      F.hood.visible = false;
      F.flap(t, 0.8);
      S.g.position.copy(b).add(V(0, -0.1, 0));
      S.g.rotation.y = Math.atan2(d.x, d.z);
      S.swing(t, 0.14, 0.5); // streaming out behind
    },
  };
}

// ---- lunch on a villager's hat
const HX = -0.7; // where he stands, stiff as a post
function perch(K, args, t, eating) {
  const { group, F, S } = K, { host } = K;
  put(host, HX, Z, 0.15, 1);
  host.r.g.rotation.set(-0.1, 0, -0.55); host.l.g.rotation.set(-0.1, 0, 0.55); // does not dare to move
  void args;
  F.hood.visible = false;
  F.bird.position.copy(local(group, host.head)).add(V(0, 1.5, -0.02)); // (the head's origin is at the hips)
  F.bird.rotation.set(eating ? 0.35 * Math.max(0, Math.sin(t * 7)) : 0, 0.3, 0);
  F.flap(t, 0, true);
  S.g.position.copy(F.bird.position).add(V(0.05, -0.02, 0.2));
  S.swing(t, 0.05, 0);
}
function hatShot(args) {
  const K = market(args, 9);
  if (!K) return null;
  const { st, group, F, folk, hero } = K, P = falconerOf(args.M, hero, group), tag = castTag(hero, 'Falconer'), G = person(args.M, JOBS.guard.color);
  K.host = folk[0];
  group.add(G.root);
  return {
    group, labels: [tag], banner: null, bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < 0.3 ? 'Lunch with a view' : u < 0.72 ? 'Come down. Please?' : 'No.'; }, phase: 0.12, quietTown: true, low: true, focus: st.toWorld(0, 1.3, Z),
    cam: (u) => ({ pos: st.toWorld(1.6 - 0.7 * u, 1.85, Z + 5.4 - 0.8 * u), look: st.toWorld(0.1, 1.55, Z), fov: 50 }),
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0), T = t - t0, run = ease(span(u, 0.05, 0.28));
      perch(K, args, t, u < 0.72);
      if (u >= 0.72) F.bird.rotation.y = 0.3 + Math.PI * ease(span(u, 0.72, 0.8)); // the back turned
      // the falconer runs up, whistles, holds the glove out, begs
      put(P, lerp(7, 0.55, run), Z + 0.25, run < 1 ? -1 : -0.9, run < 1 ? 0 : 0.35);
      if (run < 1) { stride(P, T * 13, 0.75); } else {
        P.l.g.rotation.set(-2.2 + 0.1 * Math.sin(t * 6), 0, -0.1);
        P.r.g.rotation.set(u < 0.5 ? -2.3 : -1.6 + 0.5 * Math.abs(Math.sin(t * 5)), 0, u < 0.5 ? 0.45 : -0.1); // two fingers in the mouth, then "here, here"
        nod(P, -0.3);
        if (u > 0.8) { P.l.g.rotation.set(-0.3, 0, 0.1); P.r.g.rotation.set(-2.5, 0, 0.75); nod(P, 0.3); } // a hand over the face
      }
      put(G, -2.6, Z - 0.5, 0.9, 0.5);
      G.r.g.rotation.set(-2.0 + 0.5 * Math.abs(Math.sin(t * 6)), 0, 0); G.l.g.rotation.set(-0.8, 0, 0.6);
      folk.slice(1).forEach((Q, i) => { put(Q, -4.6 + i * 1.25, Z - 2.6 - (i % 2) * 0.8, (i - 3.5) * -0.12, 1); Q.r.g.rotation.set(i % 3 === 0 ? -1.7 : 0, 0, 0); Q.body.rotation.x = i % 3 ? 0.14 * Math.abs(Math.sin(t * 8 + i)) : 0; });
      tag.pos.copy(P.root.position).setY(2.4).applyMatrix4(group.matrix);
    },
  };
}

// ---- and at last: on his head
function headShot(args) {
  const K = market(args, 9);
  if (!K) return null;
  const { st, group, F, S, folk, hero } = K, P = falconerOf(args.M, hero, group), tag = castTag(hero, 'Falconer');
  K.host = folk[0];
  const bit = sausages(1); // the last one, for the guard
  const G = person(args.M, JOBS.guard.color);
  group.add(G.root, bit.g);
  return {
    group, labels: [tag], banner: null, bannerAt: say(0.42, 'Not one sausage left', 'Good girl. ...The glove is down here.'), footer: 'Subscribe to join the kingdom', phase: 0.12, quietTown: true, low: true, focus: st.toWorld(0.6, 1.3, Z),
    cam: (u) => { const k = ease(span(u, 0.25, 0.6)); return { pos: st.toWorld(1.4 - 0.5 * k, 1.8, Z + 5.0 - 1.2 * k), look: st.toWorld(lerp(0, 0.55, k), 1.6, Z), fov: 50 }; },
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0), fly = span(u, 0.2, 0.36);
      perch(K, args, t, false);
      S.g.visible = false;
      const host = F.bird.position.clone();
      put(P, 0.55, Z + 0.25, lerp(-0.9, 0.05, ease(span(u, 0.36, 0.5))), 1);
      P.l.g.rotation.set(-1.45, 0, 0.3); // the glove held out, and nobody on it
      P.r.g.rotation.set(u > 0.7 ? -1.5 : -0.3, 0, u > 0.7 ? 0.45 : 0); // pointing at the glove
      nod(P, u > 0.42 ? -0.25 : -0.1);
      if (fly > 0) {
        const head = local(group, P.head).add(V(0, 1.3, -0.02)), b = host.lerp(head, ease(fly));
        b.y += 0.7 * Math.sin(Math.PI * fly);
        F.bird.position.copy(b);
        F.bird.rotation.set(0, fly < 1 ? Math.PI / 2 : 0.25 * Math.sin(t * 1.8), 0);
        F.flap(t, fly < 1 ? 1 : 0, fly >= 1);
        if (fly >= 1) { K.host.body.rotation.x = 0.45; K.host.r.g.rotation.set(-0.7, 0, 0); K.host.l.g.rotation.set(-0.7, 0, 0); } // he can breathe again
      }
      put(G, -2.4, Z - 0.1, 0.7, 0.8);
      G.r.g.rotation.set(-1.2, 0, 0); G.l.g.rotation.set(-0.2, 0, 0.2);
      nod(G, 0.45); // one small end of sausage in his hand
      bit.g.position.copy(local(group, G.r.hand)).add(V(0, 0.03, 0.05)); bit.g.scale.setScalar(0.8);
      folk.slice(1).forEach((Q, i) => { const c = Math.sin(t * 9 + i); put(Q, -4.6 + i * 1.25, Z - 2.6 - (i % 2) * 0.8, (i - 3.5) * -0.12, 1); if (u > 0.36) { Q.r.g.rotation.set(-2.5 + 0.3 * c, 0, -0.2); Q.l.g.rotation.set(i % 2 ? -2.5 - 0.3 * c : -0.3, 0, 0.2); } });
      tag.pos.copy(P.root.position).setY(2.75).applyMatrix4(group.matrix);
    },
  };
}

const SHOTS = { order: orderShot, snatch: snatchShot, roofs: roofsShot, hat: hatShot, head: headShot };
/** One shot of the falconer's other day. */
export function thiefShot(args) {
  const f = SHOTS[args.story.shot];
  return f ? f(args) : null;
}
