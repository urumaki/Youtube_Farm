// The honey hunt (owner 2026-12-14, src/sim/stories.js `honeyhunt`; a commenter's idea: an expedition for wild honey). One
// shot in the forest's clearing (the ambush's set, ambush.js `frame`): near the hollow of an old oak full of combs a named villager is
// already up the ladder, the named beekeeper puffs smoke from below; he pulls out a great comb and the bees burst out at his head: the picture
// opens, he jumps off, the comb flies into the beekeeper's hands, and he runs in circles with the swarm behind him while the third one laughs.
// (2026-12-24, after a look at the first render: nearer, the feet on the rungs, bees that are seen, no walk before the story.)
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo } from '../work.js';
import { stride, legPose, castTag, ease, clamp01, castPerson } from './common.js';
import { frame, CLEARING } from './ambush.js';
import { reach } from './masterpiece.js';
import { softCloud } from './soft.js';
import { rand01 } from '../../../sim/prng.js';

const span = (u, a, b) => clamp01((u - a) / (b - a));
const SMOKE = [0.0, 0.5], CLIMB = [0.0, 0.34], SLIP = [0.13, 0.24], PULL = 0.54, TOSS = 0.6, FALL = [0.62, 0.77], CATCH = 0.65, UPTO = 1.5, LEAN = 0.36, LATE = 0.82;

export function buildHoneyHunt(args) {
  const { story, M, seed } = args;
  const F = frame(args);
  const sn = Number(seed || 1);
  const OX = CLEARING.x + 6, OZ = CLEARING.z - 2; // the old oak at the clearing's edge
  const g0 = (x, z) => F.ground(x, z);
  const at = (P, x, z) => P.root.position.set(x, g0(x, z), z);
  // the oak: a thick old trunk, a dark hollow facing the clearing, a broad crown
  const oak = new THREE.Group();
  const ob = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; oak.add(m); return m; };
  const bark = new THREE.MeshStandardMaterial({ color: '#7d6248', roughness: 0.95 });
  ob(cylGeo(0.62, 0.95, 7.5, 10).translate(0, 3.5, 0), bark);
  ob(new THREE.IcosahedronGeometry(4.2, 1).scale(1, 0.75, 1).translate(0, 9.2, 0), new THREE.MeshStandardMaterial({ color: '#3d5e2a', roughness: 0.95 }));
  ob(cylGeo(0.25, 0.35, 3.2, 6).rotateZ(1.0).translate(-1.6, 6.4, 0.4), bark); // a bough over the clearing
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24).scale(0.85, 1.25, 1), new THREE.MeshBasicMaterial({ color: '#120c06' }));
  hole.rotation.y = -Math.PI / 2; hole.position.set(-0.78, 3.25, 0); oak.add(hole);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 28).scale(0.85, 1.25, 1).rotateY(-Math.PI / 2), bark); lip.position.copy(hole.position); oak.add(lip);
  const sun = new THREE.PointLight('#ffe6b8', 26, 16, 1.4); sun.position.set(-5, 4.6, 4); oak.add(sun); // (the sun through the leaves: the clearing is deep in shade)
  // the wild combs just inside the hollow's lip
  const combMat = new THREE.MeshStandardMaterial({ color: '#e0a526', roughness: 0.35, metalness: 0.1, emissive: '#5a3a00', emissiveIntensity: 0.25 });
  for (let i = 0; i < 3; i++) ob(new THREE.SphereGeometry(1, 14, 10).scale(0.07, 0.3 - i * 0.05, 0.1).translate(-0.8, 3.36 - i * 0.03, -0.17 + i * 0.17), combMat);
  oak.position.set(OX, g0(OX, OZ) - 0.2, OZ);
  F.group.add(oak);
  const HOLE = new THREE.Vector3(OX - 0.8, g0(OX, OZ) - 0.2 + 3.25, OZ);
  // the ladder against the trunk
  const ladder = new THREE.Group();
  const lb = (geo) => { const m = new THREE.Mesh(geo, M.wood); m.castShadow = true; ladder.add(m); };
  for (const s of [-0.22, 0.22]) lb(cylGeo(0.035, 0.035, 3.4, 6).translate(0, 1.7, s).scale(1, 0.84, 1));
  for (let y = 0.3; y < 2.8; y += 0.34) lb(cylGeo(0.025, 0.025, 0.44, 5).rotateX(Math.PI / 2).translate(0, y, 0));
  const LB = new THREE.Vector3(OX - 1.95, g0(OX - 1.95, OZ), OZ);
  ladder.position.copy(LB);
  ladder.rotation.z = -0.36; // leaning onto the trunk
  F.group.add(ladder);

  // the cast: the beekeeper (hero), the climber, the one who laughs
  const cast = [story.keeper, story.climber, story.laugher].map((c, i) => (c ? c : { name: null, job: ['beekeeper', 'farmer', 'farmer'][i] }));
  const [K, C, L] = cast.map((c) => {
    const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c);
    F.group.add(P.root);
    return P;
  });
  const smoker = toolGeo('smoker', M);
  K.r.hand.add(smoker);
  const comb = toolGeo('comb', M);
  comb.scale.setScalar(1.7);
  F.group.add(comb);
  const lump = new THREE.Group(), sore = new THREE.MeshStandardMaterial({ color: '#d0604a', roughness: 0.6 }); // the stings on the face, swelling: the nose, a cheek, the brow
  const stings = [[0, 1.0, 0.2, 0.06], [0.12, 0.96, 0.16, 0.04], [-0.09, 1.07, 0.18, 0.038]].map(([x, y, z, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), sore); m.position.set(x, y, z); lump.add(m); return m; });
  C.body.add(lump);
  const tags = [
    { ...castTag(cast[0]), P: K }, { ...castTag(cast[1]), P: C, sub0: castTag(cast[1]).sub }, { ...castTag(cast[2]), P: L, sub0: castTag(cast[2]).sub },
  ];
  const labels = [];
  // smoke from the smoker to the hollow, and the bees
  const NS = 34, smoke = softCloud(F.group, NS, '#dcd8d0', 0.4);
  const NB = 70, bees = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6).scale(1.5, 1, 1), new THREE.MeshStandardMaterial({ color: '#f0b429', roughness: 0.6, emissive: '#6a4600', emissiveIntensity: 0.5 }), NB);
  const bands = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0475, 8, 6).scale(0.5, 1, 1), new THREE.MeshStandardMaterial({ color: '#20180c', roughness: 0.7 }), NB), wings = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 6, 4).scale(0.7, 0.12, 1.7).translate(-0.01, 0.045, 0), new THREE.MeshBasicMaterial({ color: '#eef4f8', transparent: true, opacity: 0.7 }), NB);
  for (const m of [bees, bands, wings]) { m.frustumCulled = false; F.group.add(m); }
  const mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  const tmp = new THREE.Vector3(), head = new THREE.Vector3();
  const NP = 22, dust = softCloud(F.group, NP, '#cdbd8e', 0.5);
  // the stands: the beekeeper by the trunk, the one who laughs behind; the ring the climber runs in
  const STAND = [new THREE.Vector3(OX - 1.05, 0, OZ + 1.65), null, new THREE.Vector3(OX - 2.75, 0, OZ - 2.2)], RING = { x: OX - 3.4, z: OZ + 1.45, r: 0.8, a: Math.atan2(-1.45, 1.45) };
  const hand = (P, side, x, y, z) => { P.root.updateWorldMatrix(true, true); reach(P, side, P.root.worldToLocal(F.group.localToWorld(v.set(x, y, z))).clone()); };
  const rung = (h) => [LB.x + h * Math.sin(LEAN), LB.y + h * Math.cos(LEAN)]; // (h: along the ladder)

  return {
    group: F.group, labels, banner: null, phase: 0.3,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < FALL[0] ? 'The honey hunt' : 'Honey! (and stings)'),
    focus: F.W(OX - 1.5, 2, OZ),
    // near the hollow, then back to see the whole clearing as the bees come out
    cam(u) {
      const rise = 1 - ease(span(u, 0, 0.42)); // (up the tree with him: it used to stand still for five seconds)
      const drop = ease(span(u, FALL[0] - 0.02, FALL[0] + 0.025)), k = ease(span(u, FALL[1] - 0.05, FALL[1] + 0.05)), l = (a, b) => a + (b - a) * k;
      return { pos: F.W(l(OX - 5.4 - 1.7 * drop - 0.5 * rise, OX - 8.3), l(3.0 - 0.7 * drop - 1.3 * rise, 2.6), l(OZ + 4.6 + 1.2 * drop + 0.5 * rise, OZ + 7.1)), look: F.W(l(OX - 1.05 - 1.15 * drop, OX - 2.4), l(2.5 - 0.85 * drop - 0.55 * rise, 1.35), l(OZ + 0.4, OZ + 0.35)), fov: 48 + 3 * k };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      F.show(on);
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      [K, null, L].forEach((P, i) => { if (!P) return; at(P, STAND[i].x, STAND[i].z); P.root.rotation.set(0, i ? 0.5 : -Math.PI / 2 - 0.5, 0); stride(P, 0, 0); });
      // the beekeeper: puffs smoke up at the hollow, then catches the comb and holds it up
      const puff = u >= SMOKE[0] && u < SMOKE[1];
      const caught = u >= CATCH;
      if (u >= TOSS) { const yy = 1.12 + (caught ? 0.03 * Math.sin(t * 6) - 0.14 * Math.sin(Math.PI * span(u, CATCH, CATCH + 0.03)) : 0.1); reach(K, 'r', new THREE.Vector3(0.13, yy, 0.46)); reach(K, 'l', new THREE.Vector3(-0.13, yy, 0.46)); }
      else { const low = ease(span(u, SMOKE[1] + 0.045, TOSS - 0.01)); K.r.g.rotation.set(-2.2 + (puff ? 0.15 * Math.sin(t * 10) : 0) + 1.8 * low, 0, 0); K.l.g.rotation.set(-0.3 + 0.1 * low, 0, 0.2); } /* (down only when the smoke is gone) */
      // (dropped at the beekeeper's feet when both hands are needed for the comb: it used to vanish)
      if (u < TOSS) { if (smoker.parent !== K.r.hand) { K.r.hand.add(smoker); smoker.position.set(0, 0, 0); smoker.rotation.set(0, 0, 0); } } else if (smoker.parent !== F.group) { F.group.add(smoker); } if (u >= TOSS) { const f = Math.min(1, ((u - TOSS) * (t1 - t0)) / 0.5); smoker.position.copy(K.root.position).add(new THREE.Vector3(-0.42 - 0.34 * f, 0.14 + 0.72 * (1 - f * f), 0.3 + 0.1 * f)); smoker.rotation.set(0, 0.6, 1.2 * f); } /* (it falls) */
      // the climber: up the rungs, a hand into the hollow, the comb, the bees, the jump, and round and round with the swarm behind
      const fall = span(u, FALL[0], FALL[1]), ph = RING.a + Math.max(0, u - FALL[1]) * (t1 - t0) * 3.1, on2 = (a) => [RING.x + RING.r * Math.cos(a), RING.z + RING.r * Math.sin(a)];
      C.root.rotation.order = 'YXZ'; C.body.rotation.x = 0;
      if (u < FALL[0]) {
        const slip = Math.sin(Math.PI * span(u, SLIP[0], SLIP[1])), kick = slip * Math.sin(t * 19), h = 0.35 + (UPTO - 0.35) * (0.5 * ease(span(u, CLIMB[0], SLIP[0])) + 0.5 * ease(span(u, SLIP[1], CLIMB[1]))) - 0.22 * slip, up = u < CLIMB[1] && !slip, step = Math.sin(t * 6), [x, y] = rung(h), look = ease(span(u, CLIMB[1], CLIMB[1] + 0.06)), grab = ease(span(u, 0.45, 0.52)), out = ease(span(u, PULL - 0.03, PULL + 0.02)), fl = u > PULL + 0.02 ? Math.sin(t * 26) : 0, wind = ease(span(u, TOSS - 0.03, TOSS - 0.008)), thr = ease(span(u, TOSS - 0.008, TOSS + 0.012));
        C.root.position.set(x - 0.24, y - 0.04, LB.z); C.root.rotation.set(LEAN, Math.PI / 2, 0.16 * slip); stride(C, 0, 0);
        // a foot on each rung in turn; at the slip both legs kick in the air (2026-12-24: he hung beside the ladder)
        for (const k of [0, 1]) { const up1 = up ? Math.max(0, Math.sin(t * 6 + k * Math.PI)) : k ? 0.55 : 0.15; legPose(C, k, slip ? (-0.35 - 0.9 * (k ? kick : -kick)) * slip - 0.3 * (1 - slip) : -0.3 - 0.75 * up1, slip ? 0.5 * slip : 0.35 + 1.05 * up1); }
        const g = (o) => { const q = rung(h + 1.15 + o); return [q[0], q[1]]; }, a = g(up ? 0.17 * step : 0.1), b = g(up ? -0.17 * step : -0.1);
        // his right hand (towards us) goes into the hollow and comes out with the comb, held up beside his head
        const H = [HOLE.x - 0.08, HOLE.y - 0.05, HOLE.z + 0.05], R = [a[0], a[1], LB.z + 0.2].map((c, i) => c + (H[i] - c) * grab), O = [x + 0.1 - 0.1 * wind + 0.2 * thr, y + 1.42 + 0.06 * fl + 0.45 * wind - 0.5 * thr, LB.z + 0.84 + 0.05 * thr];
        hand(C, 'r', ...R.map((c, i) => c + (O[i] - c) * out)); hand(C, 'l', b[0] - (fl ? 0.4 : 0.35 * slip), b[1] + (fl ? 0.5 + 0.25 * fl : (0.35 + 0.3 * kick) * slip), LB.z - 0.2 - 0.25 * slip); // (one hand off at the slip, waving at the bees)
        C.body.rotation.x = 0.08 * look;
      } else if (fall < 1) {
        // backwards off the ladder, arms and legs in the air, onto his seat in the grass; there he sits, sees them come, and is up and away
        const air = span(fall, 0, 0.3), land = fall >= 0.3 ? (fall - 0.3) * (FALL[1] - FALL[0]) * (t1 - t0) : 0, off = ease(span(fall, 0.8, 1)), [x0, y0] = rung(UPTO), [x1, z1] = on2(RING.a), sx = x1 + 0.35, g = g0(sx, z1), hop = land > 0 && land < 0.3 ? 0.16 * Math.sin((land / 0.3) * Math.PI) : 0, sit = 1 - off;
        C.root.position.set(x0 - 0.24 + (sx - x0 + 0.24) * air ** 0.6 + (x1 - sx) * off, air < 1 ? y0 + (g - 0.4 - y0) * air * air + 0.12 * Math.sin(Math.PI * air) : g - (0.4 + 0.06 * span(fall, 0.3, 0.36)) * sit + hop, LB.z + (z1 - LB.z) * Math.min(1, air * 1.8));
        C.root.rotation.set((LEAN - 0.75 * Math.sin(Math.PI * air) - 0.1) * (1 - span(fall, 0.3, 0.36)), Math.PI / 2 - 1.1 * air + (0.55 - Math.PI + 0.55) * off, 0); stride(C, 0, 0); C.body.rotation.x = -(air < 1 ? 0.5 : 0.5 - 0.36 * span(fall, 0.3, 0.4)) * sit; /* (sitting up in the grass: he lay on the air at half height) */
        const w = Math.sin(t * 20), look = span(fall, 0.5, 0.6);
        if (sit > 0.3) for (const k of [0, 1]) legPose(C, k, -1.45 + (air < 1 ? 0.3 * (k ? w : -w) : 0), air < 1 ? 0.5 : 0.12); else stride(C, 1.2, 0.5 * off);
        for (const k of ['r', 'l']) { const m = k === 'r' ? -1 : 1; C[k].g.rotation.set(air < 1 ? -2.3 + 0.6 * w * m : (0.45 * (1 - look) - 2.6 * look) * sit - 2.7 * off, 0, m * (0.55 - 0.1 * look)); }
      } else {
        const [x, z] = on2(ph); at(C, x, z); C.root.position.y += 0.07 * Math.abs(Math.sin(t * 11)); C.root.rotation.set(0, Math.atan2(-Math.sin(ph), Math.cos(ph)), 0); stride(C, t * 11, 0.85);
        const fl = Math.sin(t * 22); C.body.rotation.x = 0.14; C.r.g.rotation.set(-2.6 + 0.5 * fl, 0, -0.2); C.l.g.rotation.set(-2.6 - 0.5 * fl, 0, 0.2);
      }
      lump.visible = u > PULL + 0.05;
      for (const m of stings) m.scale.setScalar(0.4 + 0.75 * span(u, PULL + 0.05, 0.85));
      // the comb: in the hollow, then in the climber's hand, flying as he falls, into the beekeeper's hands
      comb.visible = u > PULL - 0.035; comb.scale.setScalar(0.5 + 1.2 * ease(span(u, PULL - 0.035, PULL + 0.01))); /* (out of the dark of the hollow, in his hand) */
      if (u < TOSS) { C.r.hand.getWorldPosition(tmp); F.group.worldToLocal(tmp); comb.position.copy(tmp); }
      else if (!caught) {
        const f = span(u, TOSS, CATCH);
        const a = new THREE.Vector3(rung(UPTO)[0] + 0.2, rung(UPTO)[1] + 1.37, LB.z + 0.89);
        tmp.set(0, 1.18, 0.46); K.root.localToWorld(tmp); F.group.worldToLocal(tmp); // (into both his hands)
        comb.position.set(a.x + (tmp.x - a.x) * f - 0.25 * Math.sin(f * Math.PI), a.y + (tmp.y - a.y) * f + 1.1 * f * (1 - f), a.z + (tmp.z - a.z) * f);
        comb.rotation.z = f * 6.283; if (f > 0.55) { const k = ease(span(f, 0.55, 1)); K.r.hand.getWorldPosition(v); F.group.worldToLocal(v); comb.position.y = Math.max(comb.position.y, v.y + 0.06 + 0.9 * (1 - k)); } /* (down into the hands, never under them) */
      } else { K.r.hand.getWorldPosition(tmp); F.group.worldToLocal(tmp); comb.position.copy(tmp); K.l.hand.getWorldPosition(tmp); F.group.worldToLocal(tmp); comb.position.lerp(tmp, 0.5).add(v.set(0, 0.06, 0)); comb.rotation.set(0, 0, 0); }
      // the bees: a few round the hollow, then a cloud out after the climber's head, then drifting home
      C.root.updateWorldMatrix(true, true);
      head.set(0, 1.25, 0); C.body.localToWorld(head); F.group.worldToLocal(head);
      const out = span(u, PULL, PULL + 0.05);
      for (let i = 0; i < NB; i++) {
        const a = rand01(sn, 'bee', i) * 6.283 + t * (2.4 + rand01(sn, 'bee', i, 1) * 3), stay = i < 14, r = (stay ? 0.24 : u < FALL[1] ? 0.4 : 0.32) + rand01(sn, 'bee', i, 2) * 0.4, late = 0.35 * rand01(sn, 'bee', i, 3), scout = i >= 14 && i < 30, go = stay ? 0 : Math.max(ease(clamp01(out * 1.35 - late)) * (1 - 0.75 * ease(span(u, FALL[0], FALL[0] + 0.03)) * (1 - ease(span(u, FALL[0] + 0.07 + 0.05 * late, FALL[1] - 0.02 + 0.05 * late)))), scout ? 0.55 + 0.35 * Math.sin(t * 1.3 + i) * Math.sin(Math.PI * span(u, 0, SLIP[1] + 0.1)) : 0);
        v.copy(HOLE); v.x -= 0.25; v.lerp(head, go); if (go === 1 && u > FALL[1]) { const [bx, bz] = on2(ph - 0.25 - 1.0 * late); v.x += bx - C.root.position.x; v.z += bz - C.root.position.z; } // (the swarm trails behind him)
        if (u > LATE - 0.03 && i % 3 === 0 && !stay) { const w = ease(span(u, LATE - 0.03, LATE + 0.03)), fx = STAND[2].x - 3.6 * Math.max(0, u - LATE) * (t1 - t0) + 0.5; v.lerp(tmp.set(fx, g0(fx, STAND[2].z) + 1.9, STAND[2].z), w); }
        v.x += Math.cos(a) * r; v.y += Math.sin(a * 1.7) * r * 0.7; v.z += Math.sin(a) * r * 0.8 - (stay ? 0 : 0.15); /* (behind him rather than before us: they covered the words) */
        qt.setFromEuler(eu.set(0, -a - Math.PI / 2, 0)); mt.compose(v, qt, one.setScalar(stay || scout || out > 0 ? 1 : 0)); bees.setMatrixAt(i, mt); bands.setMatrixAt(i, mt);
        qt.setFromEuler(eu.set(0.5 * Math.sin(t * 60 + i), -a - Math.PI / 2, 0)); mt.compose(v, qt, one); wings.setMatrixAt(i, mt);
      }
      for (const m of [bees, bands, wings]) m.instanceMatrix.needsUpdate = true;
      // the smoke
      const low = HOLE.clone().add(new THREE.Vector3(0.05, -0.42, 0.4)); // (at the lower side of the hollow: his face stays clear)
      smoker.getWorldPosition(tmp); F.group.worldToLocal(tmp); tmp.y += 0.22; // (from its spout)
      for (let i = 0; i < NS; i++) { // each puff grows on its way up and thins out at the hollow
        const f = (t * 0.45 + i / NS) % 1, seen = puff || (u >= SMOKE[1] && f > (u - SMOKE[1]) * 14);
        v.copy(tmp).lerp(low, f); v.x += 0.1 * Math.sin(f * 5 + i * 2.4) * f; v.y += 0.25 * Math.sin(f * 3); v.z += 0.22 * Math.cos(i * 1.9) * f;
        smoke.put(i, v, 0.1 + 0.3 * f, seen ? Math.min(1, (1 - f) * 4) * (0.6 + 0.4 * Math.sin((t - f / 0.45) * 5)) : 0);
      }
      smoke.end();
      const thud = (u - FALL[0] - 0.3 * (FALL[1] - FALL[0])) * (t1 - t0), [dx, dz] = on2(RING.a);
      for (let i = 0; i < NP; i++) { const q = clamp01(thud / 0.8), a = i * 2.4, r = 0.25 + (0.5 + 0.35 * rand01(sn, 'dust', i)) * Math.sqrt(q); v.set(dx + 0.35 + Math.cos(a) * r, 0, dz + Math.sin(a) * r); v.y = g0(v.x, v.z) + 0.08 + 0.25 * q; dust.put(i, v, 0.16 + 0.42 * q, thud > 0 && q < 1 ? 1 - q : 0); }
      dust.end();
      // the one who laughs: doubled up, slapping his knee, once the climber has fallen
      const laugh = u > FALL[1];
      L.body.rotation.x = laugh ? 0.35 + 0.12 * Math.sin(t * 14) : 0;
      if (laugh) { L.r.g.rotation.set(-0.6 + 0.4 * Math.sin(t * 14), 0, -0.3); L.l.g.rotation.set(-1.2, 0, 0.6); }
      else { L.r.g.rotation.set(-0.2, 0, 0); L.l.g.rotation.set(-0.2, 0, 0); }
      // ...until the bees find him too: he runs for it, out of the picture
      const flee = Math.max(0, u - LATE) * (t1 - t0);
      if (flee > 0) { at(L, STAND[2].x - 3.6 * flee, STAND[2].z - 0.5 * flee); L.root.rotation.y = -Math.PI / 2; L.body.rotation.x = 0.2; stride(L, t * 13, 0.95); L.r.g.rotation.set(-2.7 + 0.4 * Math.sin(t * 21), 0, -0.4); L.l.g.rotation.set(-2.7 - 0.4 * Math.sin(t * 21), 0, 0.4); }
      // the tags
      tags[1].sub = u > FALL[1] ? 'Ouch!' : u > PULL ? 'Bees!' : u > SLIP[0] && u < SLIP[1] + 0.05 ? 'Whoa!' : tags[1].sub0;
      tags[2].sub = u > LATE ? 'Not me!' : laugh ? 'Ha ha ha!' : tags[2].sub0;
      for (const tg of tags) { tg.P.root.updateWorldMatrix(true, false); tmp.set(0, 1.0, 0); tg.P.body.localToWorld(tmp); tg.pos.set(tmp.x, tmp.y + 0.75, tmp.z); if (u > 0.24 && (tg.P !== L || u > FALL[1] - 0.02)) labels.push(tg); }
    },
  };
}
