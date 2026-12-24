// The honey hunt (owner 2026-12-14, src/sim/stories.js `honeyhunt`; a commenter's idea: an expedition for wild honey). One
// shot in the forest's clearing (the ambush's set, ambush.js `frame`): the named beekeeper leads two named villagers up the
// path to an old oak with a wild hive in its hollow; the beekeeper puffs smoke at the hollow, one villager climbs a ladder,
// reaches in and pulls out a great comb, and the bees burst out round his head: he flails, falls off the ladder onto his
// back and sits up with a swollen face, while the beekeeper catches the comb and holds it up and the other one laughs.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo, particles } from '../work.js';
import { stride, castTag, ease, clamp01, castPerson } from './common.js';
import { frame, CLEARING } from './ambush.js';
import { rand01 } from '../../../sim/prng.js';

const span = (u, a, b) => clamp01((u - a) / (b - a));
const IN = 0.18, SMOKE = [0.24, 0.42], CLIMB = [0.3, 0.44], PULL = 0.5, FALL = [0.6, 0.68], CATCH = 0.66;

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
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14).scale(0.8, 1.25, 1), new THREE.MeshBasicMaterial({ color: '#120c06' }));
  hole.rotation.y = -Math.PI / 2;
  hole.position.set(-0.7, 3.25, 0);
  oak.add(hole);
  const sun = new THREE.PointLight('#ffe6b8', 26, 16, 1.4); sun.position.set(-5, 4.6, 4); oak.add(sun); // (the sun through the leaves: the clearing is deep in shade)
  // the wild combs just inside the hollow's lip
  const combMat = new THREE.MeshStandardMaterial({ color: '#e0a526', roughness: 0.35, metalness: 0.1, emissive: '#5a3a00', emissiveIntensity: 0.25 });
  for (let i = 0; i < 3; i++) ob(boxGeo(0.06, 0.42 - i * 0.08, 0.2).translate(-0.66, 3.2 - i * 0.04, -0.12 + i * 0.12), combMat);
  oak.position.set(OX, g0(OX, OZ) - 0.2, OZ);
  F.group.add(oak);
  const HOLE = new THREE.Vector3(OX - 0.72, g0(OX, OZ) - 0.2 + 3.25, OZ);
  // the ladder against the trunk
  const ladder = new THREE.Group();
  const lb = (geo) => { const m = new THREE.Mesh(geo, M.wood); m.castShadow = true; ladder.add(m); };
  for (const s of [-0.22, 0.22]) lb(cylGeo(0.035, 0.035, 3.4, 6).translate(0, 1.7, s));
  for (let y = 0.3; y < 3.3; y += 0.34) lb(cylGeo(0.025, 0.025, 0.44, 5).rotateX(Math.PI / 2).translate(0, y, 0));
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
  F.group.add(comb);
  const lump = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: '#d0604a', roughness: 0.6 }));
  lump.position.set(0.06, 1.12, 0.16); // a sting on the face, swelling
  C.body.add(lump);
  const tags = [
    { ...castTag(cast[0]), P: K }, { ...castTag(cast[1]), P: C, sub0: castTag(cast[1]).sub }, { ...castTag(cast[2]), P: L, sub0: castTag(cast[2]).sub },
  ];
  const labels = [];
  // smoke from the smoker to the hollow, and the bees
  const NS = 36, smoke = particles(NS, '#d8d4cc', 0.45, false);
  smoke.material.opacity = 0.55;
  F.group.add(smoke);
  const NB = 80, bees = particles(NB, '#2b2412', 0.09, false);
  bees.material.opacity = 1;
  F.group.add(bees);
  const tmp = new THREE.Vector3(), head = new THREE.Vector3();
  // the stands: on the path into the clearing, then round the ladder's foot
  const start = (k) => new THREE.Vector3([OX - 2.6, OX - 4.0, OX - 6.6][k], 0, [OZ + 4.6, OZ + 3.4, OZ + 0.4][k]); // (already in sight as the video opens)
  const STAND = [new THREE.Vector3(OX - 1.9, 0, OZ + 1.6), new THREE.Vector3(OX - 2.35, 0, OZ - 0.05), new THREE.Vector3(OX - 4.6, 0, OZ - 1.4)];
  const FLOOR = new THREE.Vector3(OX - 3.7, 0, OZ + 0.1); // where the climber lands

  return {
    group: F.group, labels, banner: null, phase: 0.3,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < FALL[0] ? 'The honey hunt' : 'Honey! (and stings)'),
    focus: F.W(OX - 1.5, 2, OZ),
    cam(u) {
      const k = ease(u);
      return { pos: F.W(OX - 9.9 + 0.8 * k, 2.9, OZ + 6.6 - 0.7 * k), look: F.W(OX - 2.75, 1.75, OZ - 0.1), fov: 50 };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      F.show(on);
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // in from the path
      const walk = ease(span(u, 0, IN));
      [K, C, L].forEach((P, i) => {
        const p = start(i).lerp(STAND[i], walk);
        at(P, p.x, p.z);
        const d = STAND[i].clone().sub(start(i));
        P.root.rotation.set(0, walk < 1 ? Math.atan2(d.x, d.z) : (i === 2 ? 0.9 : Math.PI / 2), 0);
        stride(P, walk < 1 ? t * 7 + i : 0, walk < 1 ? 0.5 : 0);
      });
      // the beekeeper: puffs smoke up at the hollow, then catches the comb and holds it up
      const puff = u > SMOKE[0] && u < SMOKE[1];
      const caught = u >= CATCH;
      K.root.rotation.y = walk < 1 ? K.root.rotation.y : Math.PI / 2 - 0.25;
      if (caught) { K.r.g.rotation.set(-2.9 + 0.12 * Math.sin(t * 6), 0, -0.2); K.l.g.rotation.set(-2.6, 0, 0.2); }
      else if (puff) { K.r.g.rotation.set(-2.0 + 0.15 * Math.sin(t * 10), 0, 0); K.l.g.rotation.set(-0.3, 0, 0.2); }
      else { K.r.g.rotation.set(-0.4, 0, 0); K.l.g.rotation.set(-0.2, 0, 0.2); }
      smoker.visible = !caught;
      // the climber: up the ladder, reaches in, pulls the comb, the bees, the fall, sitting up dazed
      const climb = ease(span(u, CLIMB[0], CLIMB[1])), fall = span(u, FALL[0], FALL[1]);
      C.root.rotation.order = 'YXZ';
      if (u < FALL[0]) {
        const foot = LB.clone().add(new THREE.Vector3(-0.15 + 0.8 * climb, 2.2 * climb, 0));
        if (u >= CLIMB[0]) C.root.position.copy(foot);
        C.root.rotation.set(0, Math.PI / 2, 0);
        if (u >= CLIMB[0]) stride(C, climb < 1 ? t * 6 : 0, climb < 1 ? 0.35 : 0);
        const reach = span(u, CLIMB[1], PULL);
        const flail = u > PULL ? Math.sin(t * 26) : 0;
        if (u > PULL) { C.r.g.rotation.set(-2.6 + 0.8 * flail, 0, -0.5); C.l.g.rotation.set(-2.6 - 0.8 * flail, 0, 0.5); }
        else if (u >= CLIMB[0]) { C.r.g.rotation.set(-2.2 + 0.4 * reach, 0, 0); C.l.g.rotation.set(-2.4, 0, 0.1); }
        else { C.r.g.rotation.set(-0.2, 0, 0); C.l.g.rotation.set(-0.2, 0, 0); }
      } else {
        // off the ladder backwards, onto his back; then he sits up, his hands to his swollen face
        const top = LB.clone().add(new THREE.Vector3(0.65, 2.2, 0));
        const land = FLOOR.clone().setY(g0(FLOOR.x, FLOOR.z));
        const p = top.clone().lerp(land, fall);
        p.y = THREE.MathUtils.lerp(top.y, land.y, fall * fall);
        C.root.position.copy(p);
        const sit = ease(span(u, 0.8, 0.9));
        C.root.rotation.set(-Math.PI / 2 * (fall < 1 ? fall : 1 - 0.55 * sit), Math.PI / 2, 0);
        stride(C, 0, 0);
        C.r.g.rotation.set(fall < 1 ? -2.8 : -1.6 * sit, 0, -0.6); C.l.g.rotation.set(fall < 1 ? -2.8 : -1.6 * sit, 0, 0.6);
      }
      lump.visible = u > PULL + 0.05;
      lump.scale.setScalar(0.4 + 1.1 * span(u, PULL + 0.05, 0.85));
      // the comb: in the hollow, then in the climber's hand, flying as he falls, into the beekeeper's hands
      comb.visible = u > PULL - 0.02;
      if (u < FALL[0]) { C.r.hand.getWorldPosition(tmp); F.group.worldToLocal(tmp); comb.position.copy(tmp); }
      else if (!caught) {
        const f = span(u, FALL[0], CATCH);
        const a = LB.clone().add(new THREE.Vector3(0.65, 3.6, 0));
        K.r.hand.getWorldPosition(tmp); F.group.worldToLocal(tmp);
        comb.position.copy(a.lerp(tmp, f)).add(new THREE.Vector3(0, 1.4 * Math.sin(f * Math.PI), 0));
        comb.rotation.z = f * 6;
      } else { K.r.hand.getWorldPosition(tmp); F.group.worldToLocal(tmp); comb.position.copy(tmp).add(new THREE.Vector3(0, 0.15, 0)); comb.rotation.set(0, 0, 0); }
      // the bees: a few round the hollow, then a cloud out after the climber's head, then drifting home
      C.root.updateWorldMatrix(true, true);
      head.set(0, 1.25, 0); C.body.localToWorld(head); F.group.worldToLocal(head);
      const out = span(u, PULL, PULL + 0.05), home = span(u, 0.84, 1);
      const bp = bees.geometry.attributes.position;
      for (let i = 0; i < NB; i++) {
        const a = rand01(sn, 'bee', i) * 6.283 + t * (2 + rand01(sn, 'bee', i, 1) * 3), r = 0.25 + rand01(sn, 'bee', i, 2) * 0.55;
        const c = HOLE.clone().lerp(head, out * (1 - home));
        const spread = i < 10 ? 1 : out * (1 - home);
        bp.setXYZ(i, c.x + Math.cos(a) * r, c.y + Math.sin(a * 1.7) * r * 0.7, c.z + Math.sin(a) * r);
        if (!spread) bp.setXYZ(i, 0, -999, 0);
      }
      bp.needsUpdate = true;
      // the smoke
      const sp = smoke.geometry.attributes.position;
      smoker.getWorldPosition(tmp); F.group.worldToLocal(tmp);
      for (let i = 0; i < NS; i++) {
        const f = ((t * 0.6 + i / NS) % 1);
        const p = tmp.clone().lerp(HOLE, f).add(new THREE.Vector3(0, 0.3 * Math.sin(f * 3 + i), 0.3 * Math.cos(i)));
        sp.setXYZ(i, p.x, puff || (u > SMOKE[1] && u < SMOKE[1] + 0.06 && f > (u - SMOKE[1]) * 16) ? p.y : -999, p.z);
      }
      sp.needsUpdate = true;
      // the one who laughs: doubled up, slapping his knee, once the climber has fallen
      const laugh = u > FALL[1];
      L.body.rotation.x = laugh ? 0.35 + 0.12 * Math.sin(t * 14) : 0;
      if (laugh) { L.r.g.rotation.set(-0.6 + 0.4 * Math.sin(t * 14), 0, -0.3); L.l.g.rotation.set(-1.2, 0, 0.6); }
      else { L.r.g.rotation.set(walk < 1 ? L.r.g.rotation.x : -0.2, 0, 0); L.l.g.rotation.set(-0.2, 0, 0); }
      // the tags
      tags[1].sub = u > FALL[1] ? 'Ouch!' : u > PULL ? 'Bees!' : tags[1].sub0;
      tags[2].sub = laugh ? 'Ha ha ha!' : tags[2].sub0;
      for (const tg of tags) { tg.P.root.updateWorldMatrix(true, false); tg.P.root.getWorldPosition(tmp); tg.pos.set(tmp.x, tmp.y + 2.4, tmp.z); labels.push(tg); }
    },
  };
}
