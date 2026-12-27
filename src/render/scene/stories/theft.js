// The Golden Apple stolen (owner 2026-12-14, src/sim/stories.js `appletheft`): the apple the Crusaders brought home rests on
// its pedestal by the throne (throne.js `throneHall`, `apple`). One shot in the throne room, three parts (owner 2026-12-14,
// after the first render: "più nascosto il furto della mela e mostrare che almeno le guardie ci abbiano provato a cercarla"):
//  - night: the hall dark, only the apple's glow; close on the cushion, a gloved hand reaches out of the dark and takes it,
//    and the glow goes out. The thief is a dark hood with two eyes, nobody's face.
//  - morning: the cushion empty, the King storms at it.
//  - the search: one paces with a lantern, one looks into a jug and gets his head stuck, one throws everything out of a chest; they shrug,
//    and behind them the thief tiptoes past the throne, the apple in his hand, a finger on his lips (the critic, 2026-12-24). Never found.
// Nobody finds it: the Crusade can ride out again to win it back (stories.js). The thief is nobody's villager.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { CASTLE } from '../../../sim/world.js';
import { cylGeo, boxGeo } from '../kit.js';
import { king, bannerGuard } from './royal.js';
import { throneHall } from './throne.js';
import { person, stride, legPose, castTag, ease, clamp01, flicker, castPerson, flameMaterial } from './common.js';
import { reach } from './masterpiece.js';

const KING = new THREE.Vector3(0, 0.6, -8.15);
const NIGHT = 0.34, GONE = 0.44, CHEST = 0.56, HALL = 0.68, SHRUG = 0.77, PEEP = 0.83; // shares of the shot: the night, the empty cushion, the search, the shrug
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
  const cloth = new THREE.MeshStandardMaterial({ color: '#39456e', roughness: 1, side: THREE.DoubleSide }), cloak = new THREE.MeshStandardMaterial({ color: '#262c47', roughness: 1 }), skin = new THREE.MeshStandardMaterial({ color: '#e0b48f', roughness: 1 }), stripe = new THREE.MeshStandardMaterial({ color: '#14131a', roughness: 0.9 }), white = new THREE.MeshBasicMaterial({ color: '#f6f1e2' }), pupil = new THREE.MeshBasicMaterial({ color: '#0b0c12' });
  T.root.traverse((m) => { if (m.isMesh) m.material = cloak; });
  // a pointed hood with a rolled rim, a face in its shadow, a black band with the eyes on it
  const mask = new THREE.Group(); mask.position.set(0, 1.14, 0); T.body.add(mask);
  const cowl = new THREE.LatheGeometry([[0.33, -0.3], [0.27, -0.2], [0.265, -0.06], [0.285, 0.06], [0.265, 0.17], [0.19, 0.27], [0.09, 0.36], [0, 0.41]].map(([x, y]) => new THREE.Vector2(x, y)), 36, 0.86, 6.2832 - 1.72), cp = cowl.attributes.position;
  for (let i = 0; i < cp.count; i++) { const y = cp.getY(i); if (y > 0.1) cp.setZ(i, cp.getZ(i) - 0.9 * (y - 0.1) ** 1.35); } // (its point hangs back)
  cowl.computeVertexNormals();
  const rimPts = (side) => [[0.33, -0.3], [0.27, -0.2], [0.265, -0.06], [0.285, 0.06], [0.265, 0.17], [0.19, 0.27]].map(([r, y]) => V(side * Math.sin(0.86) * r, y, Math.cos(0.86) * r - (y > 0.1 ? 0.9 * (y - 0.1) ** 1.35 : 0) + 0.008));
  const roll = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...rimPts(1), V(0, 0.315, 0.09), ...rimPts(-1).reverse()]), 48, 0.022, 8);
  for (const [g, m, x, y, z] of [[cowl, cloth, 0, 0, 0], [roll, cloth, 0, 0, 0], [new THREE.SphereGeometry(0.215, 26, 18), skin, 0, 0, 0], [new THREE.SphereGeometry(0.221, 28, 10, 0, 6.2832, 1.18, 0.52), stripe, 0, 0, 0], [new THREE.SphereGeometry(0.03, 10, 8), skin, 0, -0.035, 0.218], ...[0.078, -0.078].flatMap((x) => [[new THREE.SphereGeometry(0.044, 14, 10).scale(1, 1.1, 0.45), white, x, 0.032, 0.203], [new THREE.SphereGeometry(0.02, 10, 8).scale(1, 1, 0.6), pupil, x + 0.008, 0.028, 0.222]])]) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); mask.add(o); }
  const glove = new THREE.MeshStandardMaterial({ color: '#8a6442', roughness: 0.8 }); for (const S of [T.r, T.l]) S.hand.traverse((m) => { if (m.isMesh) m.material = glove; });
  // the glove round the apple: two fingers over it, the thumb under (the apple's middle: GRIP in the hand's frame)
  const GRIP = V(0, -0.15, 0), arc = (x, from, len, r = 0.128) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.021, 8, 18, len).rotateZ(from).rotateY(Math.PI / 2), glove); m.position.copy(GRIP).setX(x); T.r.hand.add(m); return m; }; const fingers = [arc(-0.05, Math.PI / 2, -2.1), arc(0.0, Math.PI / 2, -2.3), arc(0.05, Math.PI / 2, -2.1), arc(0.0, Math.PI / 2, 1.6)];
  T.root.position.set(rest.x - 0.75, 0.3, rest.z + 0.2);
  T.root.rotation.y = Math.PI / 2; // facing the pedestal
  group.add(T.root);
  const rim = new THREE.PointLight('#8fa8e0', 0, 5, 1.6); rim.position.set(rest.x - 1.7, 2.5, rest.z - 0.9); group.add(rim); // (the moon on his shoulders)

  // the guards of the search: two named, one of the King's own (no name)
  const named = (story.guards || []).slice(0, 2).map((c) => { const P = castPerson(M, JOBS[c.job]?.color || JOBS.guard.color, c); group.add(P.root); return { P, tag: { ...castTag(c), P } }; });
  const extra = Array.from({ length: 3 - named.length }, () => { const P = bannerGuard(M).P; P.r.hand.clear(); group.add(P.root); return { P, tag: null }; }); // (no banner pole: searching)
  const [G0, G1, G2] = [...named, ...extra]; for (const { P } of [G0, G1, G2]) for (const o of P.body.children) if (o.isGroup && o.position.z < -0.2) o.visible = false; // (no spears on their backs: they are searching)
  // a lantern for the one under the throne, a chest, its lid beside it
  const lantern = new THREE.Group();
  lantern.add(new THREE.Mesh(boxGeo(0.2, 0.03, 0.2).translate(0, -0.14, 0), M.iron), new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.1, 4).rotateY(Math.PI / 4).translate(0, 0.17, 0), M.iron)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) lantern.add(new THREE.Mesh(boxGeo(0.018, 0.27, 0.018).translate(x * 0.085, -0.005, z * 0.085), M.iron));
  const lf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10).scale(1, 1.35, 1), flameMaterial('#ffcf6a'));
  lantern.add(lf);
  lantern.position.set(0, -0.26, 0.06);
  G0.P.r.hand.add(lantern);
  const chest = new THREE.Group();
  for (const [w, h, d, x, y, z] of [[1, 0.55, 0.06, 0, 0.275, 0.27], [1, 0.55, 0.06, 0, 0.275, -0.27], [0.06, 0.55, 0.48, 0.47, 0.275, 0], [0.06, 0.55, 0.48, -0.47, 0.275, 0], [1, 0.04, 0.6, 0, 0.02, 0]]) chest.add(new THREE.Mesh(boxGeo(w, h, d).translate(x, y, z), M.wood)); // (open and hollow)
  chest.add(new THREE.Mesh(boxGeo(0.88, 0.02, 0.48).translate(0, 0.3, 0), new THREE.MeshBasicMaterial({ color: '#0d0805' }))); for (const x of [-0.36, 0.36]) chest.add(new THREE.Mesh(boxGeo(0.07, 0.56, 0.62).translate(x, 0.275, 0), M.iron));
  const lid = new THREE.Group(); lid.position.set(-0.62, 0.02, -0.3); lid.rotation.z = 1.25;
  lid.add(new THREE.Mesh(boxGeo(1.02, 0.1, 0.62).translate(0, 0.05, 0.31), M.wood));
  chest.add(lid);
  chest.position.set(1.9, 0.6, -6.9);
  group.add(chest);
  // somebody looks into a big jug: his head stays stuck in it (2026-12-24: the one under the carpet read as a body)
  const clay = new THREE.MeshStandardMaterial({ color: '#a9bcc2', roughness: 0.45, side: THREE.DoubleSide }), jug = new THREE.Group(); jug.add(new THREE.Mesh(new THREE.LatheGeometry([[0.23, -0.16], [0.25, -0.14], [0.21, -0.06], [0.24, 0.04], [0.33, 0.2], [0.35, 0.34], [0.3, 0.5], [0.2, 0.6], [0, 0.62]].map(([x, y]) => new THREE.Vector2(x, y)), 28), clay));
  for (const x of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 16), clay); h.position.set(x * 0.3, 0.06, 0); jug.add(h); } const band = new THREE.Mesh(new THREE.TorusGeometry(0.338, 0.016, 6, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2c4c86', roughness: 0.6 })); band.position.y = 0.24; jug.add(band);
  jug.scale.setScalar(0.78); jug.traverse((m) => { m.castShadow = true; }); G2.P.body.add(jug); if (G2.P.hat) G2.P.hat.visible = false;
  const helm2 = G2.P.body.children.find((o) => o.isMesh && o.material === M.iron && o.geometry.type === 'SphereGeometry') || G2.P.body.children.find((o) => o.isMesh && o.material === M.iron); // (his helmet: it came through the jug)
  // what comes out of the chest: a boot, a pan, a cabbage, a shirt
  const mat = (c, metalness = 0, roughness = 0.9) => new THREE.MeshStandardMaterial({ color: c, metalness, roughness, side: THREE.DoubleSide }), thing = (...parts) => { const g = new THREE.Group(); for (const [geo, m] of parts) { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); } group.add(g); return g; }, boot = mat('#6b4427'), iron = mat('#55585e', 0.6, 0.45), leaf = mat('#7fae4c');
  const junk = [
    thing([cylGeo(0.085, 0.075, 0.3, 14).translate(0, 0.08, 0), boot], [new THREE.SphereGeometry(0.1, 14, 10).scale(0.85, 0.65, 1.7).translate(0, -0.09, 0.09), boot], [cylGeo(0.1, 0.1, 0.05, 14).translate(0, 0.22, 0), mat('#8d6238')]),
    thing([cylGeo(0.2, 0.17, 0.07, 22), iron], [cylGeo(0.17, 0.17, 0.02, 22).translate(0, 0.03, 0), mat('#2c2d31', 0.3, 0.7)], [boxGeo(0.05, 0.03, 0.36).translate(0, 0.01, 0.35), iron]),
    thing([new THREE.IcosahedronGeometry(0.16, 2), leaf], [new THREE.SphereGeometry(0.175, 14, 8, 0.4, 2.2, 0.6, 1.7), mat('#a8cc6c')], [new THREE.SphereGeometry(0.18, 14, 8, 3.4, 2.0, 0.5, 1.6), mat('#94bd5a')]),
    thing([cylGeo(0.19, 0.19, 0.15, 24), mat('#e3b23c')], [cylGeo(0.195, 0.195, 0.03, 24).translate(0, 0.05, 0), mat('#b8402c')], [cylGeo(0.195, 0.195, 0.03, 24).translate(0, -0.05, 0), mat('#b8402c')]) /* (a round cheese: the shirt read as something else) */,
  ];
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
    bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < NIGHT ? 'A thief in the night...' : u < GONE + 0.02 ? 'The Golden Apple is gone!' : u < SHRUG ? 'The guards search everywhere...' : '...but it is never found.'; },
    focus: toWorld(V(rest.x, 1.3, rest.z)),
    cam(u) {
      if (u < NIGHT) return { pos: toWorld(V(rest.x + 1.0, rest.y + 0.32, rest.z + 1.75)), look: toWorld(V(rest.x - 0.2, rest.y + 0.18, rest.z)), fov: 44 }; // close on the cushion
      if (u < GONE) { const m = ease(span(u, NIGHT, GONE)); return { pos: toWorld(V(rest.x + 2.0 - 0.3 * m, 2.5, rest.z + 4.2 - 0.6 * m)), look: toWorld(V(rest.x + 0.9, 1.4, rest.z)), fov: 56 }; }
      if (u < CHEST) { const m = span(u, GONE, CHEST); return { pos: toWorld(V(1.5 - 0.2 * m, 1.75, -0.75 - 0.35 * m)), look: toWorld(V(-0.2, 1.4, -3.6)), fov: 52 }; } // the head in the jug
      if (u < HALL) { const m = span(u, CHEST, HALL); return { pos: toWorld(V(0.85 + 0.2 * m, 2.25, -3.7 - 0.25 * m)), look: toWorld(V(1.72, 1.62, -7.3)), fov: 50 }; } // everything out of the chest
      const m = ease(span(u, PEEP - 0.05, PEEP + 0.05)), l = (a, b) => a + (b - a) * m; // the hall with the three of them; then nearer, to the throne's side
      return { pos: toWorld(V(l(0.6, 0.6), l(2.7, 2.35), l(-0.3, -4.5))), look: toWorld(V(l(0.1, 0.62), l(1.15, 1.85), -8.2)), fov: l(57, 54) };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      group.visible = on;
      const u = clamp01((t - t0) / (t1 - t0)), night = u < NIGHT;
      const n = u / NIGHT, taken = night && n > 0.55; skin.color.set(night ? '#a3785a' : '#e0b48f'); // (the town's own skin; by night, a hand from the lamp, it burned white)
      for (const l of lights) {
        l.visible = on;
        const base = l === glow ? (u < NIGHT ? (taken ? 0.7 : 1.3) : 0) : l === fill ? (night ? 1.6 : 14) : (night ? 0.5 : 10);
        l.intensity = on ? base * (1 + 0.08 * Math.sin(t * 11 + l.position.z)) : 0;
      }
      rim.intensity = on && night ? 15 : 0;
      if (!on) return;
      daylight.color.copy(night ? dark : day);
      labels.length = 0;
      flames.forEach((f, k) => { flicker(f, t, k * 2); f.visible = !night; }); // the torches out for the night
      for (const g of [G0, G1, G2]) g.P.root.visible = !night;
      for (const c of crowd) c.P.root.visible = !night;
      K.root.visible = !night;
      T.root.visible = night || u > PEEP - 0.03;
      if (night) {
        // the hand: out of the dark, onto the apple, back into the dark with it
        
        stride(T, 0, 0);
        T.root.position.set(rest.x - 0.75 - 0.5 * span(n, 0.6, 0.9), 0.3, rest.z + 0.2);
        // out of the dark to the apple, a moment's rest, then up and away with it
        const come = ease(span(n, 0.12, 0.45)), lift = ease(span(n, 0.56, 0.7)), away = ease(span(n, 0.8, 1.02));
        relic.position.copy(rest).add(V(-1.0 * away, 0.09 * lift, 0.25 * away)); fingers[3].visible = come > 0.92; relic.rotation.y = 0.4;
        T.root.position.set(rest.x - 0.72 - 0.55 * away, 0.3, rest.z + 0.1); T.body.rotation.x = 0.3; mask.rotation.y = 0.5 * Math.sin(n * 9) * (1 - come) + 0.35 * away; mask.rotation.x = 0.25 * come; T.body.updateMatrixWorld(true);
        const grip = T.root.worldToLocal(group.localToWorld(relic.position.clone().add(V(-0.15 - 0.55 * (1 - come), 0.02 + 0.12 * (1 - come), 0)))); for (let k = 0; k < 5; k++) { reach(T, 'r', grip); T.root.updateWorldMatrix(true, true); tmp.copy(GRIP); T.r.hand.localToWorld(tmp); grip.add(T.root.worldToLocal(group.localToWorld(relic.position.clone().add(V(-0.45 * (1 - come), 0.1 * (1 - come), 0)))).sub(T.root.worldToLocal(tmp)).multiplyScalar(0.8)); } // (until the apple lies in the glove)
        if (taken) { tmp.copy(GRIP); T.r.hand.localToWorld(tmp); group.worldToLocal(tmp); relic.position.lerp(tmp, ease(span(n, 0.55, 0.66))); }
        relic.visible = n < 0.99; T.root.rotation.set(0, Math.PI / 2, 0); T.body.rotation.z = 0; relic.scale.setScalar(1);
        return;
      }
      // never found: he tiptoes past behind them, shows what he has, a finger on his lips, and is gone
      relic.visible = T.root.visible;
      if (T.root.visible) {
        const come2 = span(u, PEEP - 0.03, PEEP + 0.02), go2 = span(u, 0.955, 1), out = ease(come2) * (1 - ease(go2)), step = (come2 > 0 && come2 < 1) || go2 > 0, show = ease(span(u, PEEP + 0.025, PEEP + 0.05)), hush = ease(span(u, PEEP + 0.075, PEEP + 0.095));
        T.root.position.set(2.7 - 1.65 * out, 0.6 + (step ? 0.05 * Math.abs(Math.sin(t * 12)) : 0), -9.05); T.root.rotation.set(0, go2 > 0 ? 1.4 * ease(span(go2, 0, 0.3)) : -1.4 * (1 - ease(span(come2, 0.7, 1))), 0); stride(T, t * 12, step ? 0.5 : 0); T.body.rotation.set(step ? 0.25 : 0.1, 0, 0); mask.rotation.set(0, 0.5 * Math.sin((u - PEEP) * 60) * (1 - show), 0.12 * show);
        reach(T, 'r', V(0.36, 0.95 + 0.4 * show, 0.34)); reach(T, 'l', V(-0.3 + 0.27 * hush, 0.85 + 0.68 * hush, 0.22 + 0.14 * hush)); T.root.updateWorldMatrix(true, true);
        tmp.copy(GRIP); T.r.hand.localToWorld(tmp); group.worldToLocal(tmp); relic.position.copy(tmp); relic.rotation.y = 0.4;
        if (glow) { glow.position.copy(tmp).add(V(0.1, 0.25, 0.7)); glow.intensity = 3.2 * show * out; }
      }
      // the King: at the empty cushion, fists up; then in the search, his head hung
      const s = u >= GONE;
      K.root.position.set(rest.x + 0.8, 0.6, rest.z - 0.7);
      K.root.rotation.y = -0.3 + (u < CHEST ? 0.45 * Math.sin(t * 3.4) : 0); /* (he looks left, he looks right) */
      const fume = Math.sin(t * 9);
      K.body.rotation.x = u < SHRUG ? 0.1 * fume : 0.3; for (const [k, sx] of [['r', 1], ['l', -1]]) reach(K, k, V(sx * (0.3 + 0.02 * fume), u < SHRUG ? 1.72 : 1.6, u < SHRUG ? 0.12 : 0.42)); // his head in his hands
      labels.push(kTag);
      const shrug = u > SHRUG;
      const shrugArms = (P, y) => { P.r.g.rotation.set(-0.5, 0, -0.9); P.l.g.rotation.set(-0.5, 0, 0.9); P.body.rotation.x = 0; legPose(P, 0, 0, 0); legPose(P, 1, 0, 0); P.root.position.y = y; };
      // G0: up and down before the throne, the lantern held out, looking left and right
      const g0 = (t * 0.32) % 2, gx = g0 < 1 ? g0 : 2 - g0; G0.P.root.position.set(shrug ? -0.2 : u < CHEST ? 1.7 - 0.4 * gx : u < HALL ? -0.4 - 0.65 * gx : 0.9 - 0.75 * gx, 0, -6.1); G0.P.root.rotation.y = shrug ? 0 : (g0 < 1 ? -1 : 1) * Math.PI / 2 + 0.5 * Math.sin(t * 4);
      if (!shrug) { stride(G0.P, t * 7, 0.45); G0.P.r.g.rotation.set(-1.45, 0, -0.1); G0.P.l.g.rotation.set(-0.5, 0, 0.2); G0.P.body.rotation.x = 0.12; } else { stride(G0.P, 0, 0); shrugArms(G0.P, 0); }
      { const a = -G0.P.r.g.rotation.x - G0.P.body.rotation.x; lantern.rotation.x = a; lantern.position.set(0, -0.06 - 0.24 * Math.cos(a), 0.02 - 0.24 * Math.sin(a)); } // (it hangs straight down from the fist)
      flicker(lf, t, 3);
      // G1: behind the chest, both arms in it; up he comes with something, looks at it, and over his shoulder it goes
      const ts = (u - CHEST) * (t1 - t0), BEAT = 0.72, n1 = Math.floor(ts / BEAT), q1 = ts / BEAT - n1, dig = shrug ? 0 : 1 - ease(span(q1, 0.3, 0.45)) * (1 - ease(span(q1, 0.86, 1))), P1 = G1.P;
      P1.root.position.set(1.9 + 0.5 * ease(span(u, PEEP - 0.06, PEEP - 0.01)), 0.6, -7.62); P1.root.rotation.y = 0; stride(P1, 0, 0);
      if (shrug) shrugArms(P1, 0.6);
      else { P1.body.rotation.x = 0.4 * dig; const sw = ease(span(q1, 0.6, 0.76)), w = 0.08 * Math.sin(t * 22) * dig; reach(P1, 'r', V(0.3 + 0.1 * sw, 0.5 + 0.92 * (1 - dig) + 0.2 * sw, 0.62 - 0.35 * sw + w)); reach(P1, 'l', V(-0.28, 0.5 + 0.42 * (1 - dig), 0.62 - 0.2 * (1 - dig) - w)); }
      P1.root.updateWorldMatrix(true, true); tmp.set(0, -0.02, 0.06); P1.r.hand.localToWorld(tmp); group.worldToLocal(tmp);
      junk.forEach((g, k) => {
        const thrown = (k + 0.7) * BEAT, a = ts - thrown, side = k % 2 ? 1 : -1; g.visible = s && ts > (k + 0.28) * BEAT;
        if (a < 0) { g.position.copy(tmp); g.rotation.set(0.2, 0.5, 0); if (k === 1) { g.rotation.set(-0.25, Math.PI, 0); g.position.add(V(0, 0.1, 0.42)); } /* (the pan by its handle) */ return; }
        const F = 0.62, q = Math.min(1, a / F), x1 = side < 0 ? 0.62 - 0.12 * k : 1.55 + 0.18 * k, z1 = -6.2 + 0.3 * k; // (then it lies on the floor)
        g.position.set(2.25 + (x1 - 2.25) * q, 2.4 + (0.72 - 2.4) * q + 3.4 * q * (1 - q), -7.4 + (z1 + 7.4) * q); g.rotation.set(q < 1 ? q * 9 : 0, k * 1.3 + q * 3, q < 1 ? q * 5 : k === 3 ? 0 : 0);
      });
      // G2: looks into the jug... and it is over his head; he staggers, then sits and pulls, and it never comes off
      const sit = u >= CHEST, w2 = span(u, GONE, CHEST), stuck = ease(span(w2, 0.5, 0.64)), tug = sit || w2 > 0.72 ? Math.max(0, Math.sin(t * 9)) : 0, P2 = G2.P, peer = 1 - stuck;
      jug.position.set(0, 1.1 + 0.035 * tug + 0.2 * peer, 0.5 * peer); jug.rotation.set(0.95 * peer, /* (tilted, not end on: from the bottom it was a grey ball) */ 0, 0.07 * Math.sin(t * 9) * stuck); if (P2.hat) P2.hat.visible = !sit && stuck < 0.2; if (helm2) helm2.visible = !sit && stuck < 0.2;
      if (!sit) { const wob = span(w2, 0.68, 0.76); P2.root.position.set(-0.86 + 0.2 * stuck + 0.12 * wob * Math.sin(t * 7), 0, -3.6 + 0.1 * wob * Math.sin(t * 5)); P2.root.rotation.y = 1.25 - 0.55 * stuck + 0.3 * wob * Math.sin(t * 5); stride(P2, t * 9, 0.4 * wob); P2.body.rotation.x = 0.22 * peer - 0.12 * tug + 0.2 * Math.sin(Math.PI * stuck); P2.body.rotation.z = 0.12 * wob * Math.sin(t * 5); }
      else { P2.root.position.set(-0.45, -0.52, -4.5); P2.root.rotation.y = 0.45; stride(P2, 0, 0); legPose(P2, 0, -1.45 + 0.12 * tug, 0.1); legPose(P2, 1, -1.45 - 0.12 * tug, 0.1); P2.body.rotation.x = shrug ? 0.12 : -0.05 - 0.12 * tug; P2.body.rotation.z = 0; }
      for (const [k, sx] of [['r', 1], ['l', -1]]) { if (shrug) reach(P2, k, V(sx * 0.55, 0.85, 0.35)); else reach(P2, k, V(sx * 0.36, 1.72 - 0.12 * peer + 0.03 * tug, 0.05 + 0.42 * peer)); }
      for (const g of [G0, G1, G2]) {
        g.P.root.visible = s; // they come in for the search
        if (g.tag && g.P.root.visible) { g.tag.sub = shrug ? 'Nothing!' : 'Searching...'; if (g === G0) g.tag.h = 2.0; labels.push(g.tag); }
      }
      for (const c of crowd) { c.P.r.g.rotation.set(-0.8, 0, -0.5); c.P.l.g.rotation.set(-0.8, 0, 0.5); if (s && u < CHEST) labels.push(c.tag); } // (from near the throne their names would lie over the King)
      for (const l of labels) { l.P.root.getWorldPosition(tmp); l.pos.set(tmp.x, tmp.y + (l.h ?? 2.3), tmp.z); }
    },
  };
}
