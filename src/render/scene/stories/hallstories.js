// One-shot stories in the throne room (owner 2026-12-14, the owner's pick of Claude's ideas; src/sim/stories.js). Each on the hall of hall.js, about 9 s:
//  - dream: night, the King asleep on the dais; in a thought bubble the castle's towers topple; he sits up with a start.
//  - oath: night, candles; the newest named guards kneel in a row with their swords before them, then rise, swords up.
// (The banquet and the deserter were dropped by the owner 2026-12-15: "un subscriber non può mai essere un cattivo nel regno".)
import * as THREE from 'three';
import { reach } from './masterpiece.js';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo } from '../work.js';
import { stride, legPose, castTag, ease, clamp01, castPerson } from './common.js';
import { hallStage } from './hall.js';
import { bubble } from './lesson.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const span = (u, a, b) => clamp01((u - a) / (b - a));

// ------------------------------------------------------------------ the King's dream
const lerp = THREE.MathUtils.lerp;

export function buildDream(args) {
  const { M } = args;
  const S = hallStage(args, { crowd: [], night: true, kingSeated: true });
  // a bed on the dais in front of the throne: the King asleep under a red cover
  const bed = new THREE.Group();
  const bb = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; bed.add(m); return m; };
  bb(boxGeo(1.2, 0.4, 2.2), M.woodDark, 0, 0.2, 0);
  bb(boxGeo(1.1, 0.12, 2.0), M.clothRed, 0, 0.46, 0.05);
  bb(boxGeo(0.7, 0.14, 0.4), M.clothIvory, 0, 0.5, -0.8);
  bed.position.set(0, 0.6, -7.9);
  S.group.add(bed);
  S.K.root.position.set(0, 0.95, -8.6);
  const B = bubble(M);
  B.g.position.set(-1.0, 3.2, -7.6);
  B.g.scale.setScalar(1.2);
  S.group.add(B.g);
  const D = B.d;
  D.hut.visible = true; D.houses.forEach((h) => { h.visible = true; }); D.castle.visible = true; D.flag.visible = false; D.founder.visible = false;
  const towers = D.castle.children.filter((m) => m.geometry?.type === 'CylinderGeometry' || m.geometry?.type === 'ConeGeometry');
  const labels = [];
  const WAKE = 0.72;
  return {
    group: S.group, labels, interior: true, banner: null,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < WAKE ? 'The King dreams...' : '...only a dream!'),
    focus: S.toWorld(V(0, 1.6, -8.0)),
    cam: (u) => ({ pos: S.toWorld(V(1.8 - 0.4 * u, 2.6, -3.6 - 0.6 * u)), look: S.toWorld(V(-0.4, 2.2, -8.0)), fov: 56 }),
    update(t, t0, t1) {
      if (!S.on(t, t0, t1, true)) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // lying, then sitting up with a start, his arms flung out
      const up = span(u, WAKE, WAKE + 0.04);
      S.K.root.rotation.order = 'YXZ';
      S.K.root.rotation.set(-Math.PI / 2 * (1 - up) + 0.1 * up, 0, 0);
      // (lying: the feet at the bed's foot, the head on the pillow; sitting up: in the bed, the legs under the cover)
      S.K.root.position.set(0, 1.2 - 0.53 * up + 0.01 * Math.sin(t * 2) * (1 - up), -7.0 - 0.1 * up);
      S.K.r.g.rotation.set(up > 0 ? -2.2 : -0.2, 0, -0.6 * up); S.K.l.g.rotation.set(up > 0 ? -2.2 : -0.2, 0, 0.6 * up);
      // the nightmare: the castle's towers topple one by one, the little villagers run; it pops at the waking
      towers.forEach((m, i) => { const f = span(u, 0.25 + i * 0.05, 0.4 + i * 0.05); m.rotation.z = (i % 2 ? 1 : -1) * 1.3 * ease(f); });
      D.folk.forEach((f, i) => { f.visible = true; f.position.x = Math.cos(i * 2.4) * (0.2 + 0.4 * span(u, 0.3, 0.7)); });
      B.g.visible = u < WAKE + 0.02;
      B.g.scale.setScalar(1.2 * (1 - span(u, WAKE - 0.02, WAKE + 0.02)) + 0.001);
      S.crowdDo(t, null);
      S.kTag.sub = u > WAKE ? 'Phew!' : 'Zzz...';
      labels.push(S.kTag);
      S.follow(labels);
    },
  };
}

// ------------------------------------------------------------------ the recruits' oath
export function buildOath(args) {
  const { story, M } = args;
  const S = hallStage(args, { crowd: [], night: true }), torches = [];
  const recruits = (story.recruits || []).slice(0, 4);
  const n = recruits.length;
  const row = recruits.map((c, i) => {
    const P = castPerson(M, JOBS.guard.color, c);
    P.root.position.set((i - (n - 1) / 2) * 1.05, 0, -6.2);
    P.root.rotation.y = Math.PI;
    S.group.add(P.root); for (const g of P.body.children) if (g.isGroup && g.position.z < -0.2) g.visible = false; // (no spear or shield on the back of one who swears: it crossed the King)
    const sword = toolGeo('sword', M);
    P.r.hand.add(sword);
    P.sword = sword; return { P, tag: { ...castTag(c, 'Recruit'), P } };
  });
  // candles on tall stands either side of the row
  const flames = [];
  for (const x of [-2.6, 2.6]) {
    const st = new THREE.Mesh(cylGeo(0.04, 0.05, 1.5, 6).translate(0, 0.75, 0), M.iron); st.position.set(x, 0, -5.3); S.group.add(st);
    const c = new THREE.Mesh(cylGeo(0.05, 0.05, 0.25, 8).translate(0, 1.62, 0), M.clothIvory); c.position.set(x, 0, -5.3); S.group.add(c);
    const l = new THREE.PointLight('#ffb066', 6, 6, 1.6); l.position.set(x, 1.9, -5.3); S.group.add(l); flames.push(l);
  }
  // (2026-12-24, the critic: backs that stay still) seen from the side (the King walks away from the camera along the row: toward it he filled the picture): they fight sleep, one lets himself down on his neighbour; at dawn the King
  // comes along the row and lays the sword on each one's shoulders; the sleeper's helmet he knocks on; then all the swords up together
  const labels = [], DAWN = 0.3, RISE = 0.76, SLEEPER = Math.min(1, n - 1), each = (RISE - 0.06 - DAWN - 0.04) / n;
  const steel = new THREE.MeshStandardMaterial({ color: '#d5dbe2', metalness: 0.6, roughness: 0.25 }), blade = new THREE.Group(), put = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; blade.add(o); };
  put(cylGeo(0.02, 0.045, 1.05, 4).scale(1, 1, 0.3).translate(0, 0.62, 0), steel); put(cylGeo(0.02, 0.02, 0.3, 8).rotateZ(Math.PI / 2).translate(0, 0.08, 0), M.gold); put(cylGeo(0.022, 0.022, 0.18, 8).translate(0, -0.03, 0), M.clothRed); put(new THREE.SphereGeometry(0.035, 12, 10).translate(0, -0.14, 0), M.gold); S.group.add(blade);
  const hands = (P, r, l) => { P.root.updateWorldMatrix(true, true); if (r) reach(P, 'r', r); if (l) reach(P, 'l', l); }, up1 = V(0, 1, 0), knock = DAWN + 0.04 + (SLEEPER + 0.45) * each;
  return {
    group: S.group, labels, interior: true, banner: null,
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < DAWN ? 'The night of the vigil' : 'Sworn to the kingdom!'),
    focus: S.toWorld(V(0, 1.2, -6.6)), work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + knock * (t1 - t0), 'clang'], [t0 + RISE * (t1 - t0), 'clang']] },
    cam: (u) => (u < DAWN ? { pos: S.toWorld(V(2.75 - 0.5 * u, 1.55, -8.35)), look: S.toWorld(V(0.05, 0.9, -6.25)), fov: 54 } /* (their faces, from the front) */ : u < RISE - 0.03 ? ((x) => ({ pos: S.toWorld(V(x + 1.0, 2.25, -4.2)), look: S.toWorld(V(x + 0.15, 1.3, -7.0)), fov: 50 }))(lerp(-(n - 1) / 2 * 1.05, (n - 1) / 2 * 1.05, span(u, DAWN + 0.06, RISE - 0.08))) /* (over their shoulders, along with the King: his face, the blade on each shoulder) */ : { pos: S.toWorld(V(0.3 - 0.3 * span(u, RISE - 0.03, 1), 1.75, -10.5)), look: S.toWorld(V(0, 1.8, -6.2)), fov: 70 }),
    update(t, t0, t1) {
      const u = clamp01((t - t0) / (t1 - t0)), T = t1 - t0;
      if (!S.on(t, t0, t1, u < DAWN)) return;
      if (!torches.length) S.group.traverse((o) => { if (o.isPointLight && !flames.includes(o) && o.position.x < -1.5) torches.push(o); });
      if (u >= DAWN && u < RISE - 0.03) for (const l of torches) l.intensity *= 0.35; // (the King passes right under them: he was a white blaze)
      labels.length = 0;
      for (const l of flames) l.intensity = (u >= RISE - 0.03 ? 9 : u >= DAWN ? (l.position.x < 0 ? 0.5 : 2.5) : 7) * (1 + 0.12 * Math.sin(t * 13 + l.position.x));
      // the King, along the row from the far end
      const q = (u - DAWN - 0.04) / each, k = Math.min(n - 1, Math.max(0, Math.floor(q))), f = clamp01(q - k), X = (i) => (i - (n - 1) / 2) * 1.05, done = u > RISE - 0.05, from = k ? X(k - 1) : X(0) - 0.05, kx = u < DAWN ? -6 : lerp(from, X(k), ease(Math.min(1, f / 0.25))), K = S.K;
      K.root.position.set(done ? lerp(X(n - 1), -0.9, ease(span(u, RISE - 0.05, RISE + 0.05))) : kx, 0, done ? -7.45 : -7.3); K.root.rotation.y = done || f > 0.22 ? 0 : 1.1; K.root.visible = u >= DAWN && u < RISE - 0.03; /* (then we see them as he does) */ K.body.rotation.set(0.08, 0, 0);
      const tap = f < 0.35 ? 0 : f < 0.6 ? 1 : f < 0.7 ? 0.5 : 0, bump = k === SLEEPER, side = f < 0.62 ? 1 : -1, lift = Math.abs(Math.sin(Math.PI * clamp01((f - 0.25) / 0.7) * 2)), tipAt = V(X(k) + (bump && f < 0.62 ? 0 : 0.42 * side), (bump && f < 0.62 ? 1.32 : 1.02) + 0.35 * (1 - lift), -6.35), h = done ? V(0.35, 1.95, 0.1) : V(side > 0 ? 0.62 : -0.34, 1.38 + 0.18 * (1 - lift), 0.3);
      hands(K, h, V(-0.35, 1.05, 0.2)); const hw = S.group.worldToLocal(K.root.localToWorld(h.clone())); blade.position.copy(hw); blade.quaternion.setFromUnitVectors(up1, done || f < 0.25 ? V(0, 1, 0.12).normalize() : tipAt.sub(hw).normalize()); blade.visible = K.root.visible;
      const rise = ease(span(u, RISE - 0.03, RISE + 0.02)), wake = (u - knock) * T;
      row.forEach(({ P }, i) => {
        const own = u >= DAWN && u < RISE - 0.03 ? ease(clamp01((q - i - 0.86) / 0.4)) : 0, kneel = 1 - Math.max(rise, own), me = i === SLEEPER, drowsy = u < DAWN + 0.03 ? 1 : 0, asleep = me && wake < 0 ? ease(span(u, 0.06, 0.2)) : 0, hop = me && wake > 0 ? Math.sin(Math.PI * Math.min(1, wake / 0.4)) : 0, dip = drowsy * Math.max(0, Math.sin(t * 2.1 + i * 1.9)) ** 3; P.root.position.y = -0.45 * kneel + 0.3 * hop + 0.09 * rise * Math.abs(Math.sin(t * 7 + 0.4 * i)); stride(P, 0, 0);
        legPose(P, 0, -1.9 * kneel, 1.9 * kneel); legPose(P, 1, 1.05 * kneel, 0.52 * kneel); P.body.rotation.set(lerp(0.12 + 0.35 * dip, 0, rise), 0, 0); if (asleep) P.body.rotation.set(0.2 + 0.04 * Math.sin(t * 2.4), 0, 0.42 * asleep); // (on the neighbour's shoulder)
        if (i === SLEEPER - 1 && asleep > 0.5 && u < DAWN) P.body.rotation.z = 0.12 + 0.05 * Math.sin(t * 9);
        if (rise > 0.3) hands(P, V(0.28, 2.0 + 0.04 * Math.sin(t * 7), 0.08), V(-0.3, 1.0, 0.15)); P.sword.quaternion.identity(); if (rise > 0.3) { P.root.updateWorldMatrix(true, true); P.sword.quaternion.copy(P.r.hand.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(P.root.getWorldQuaternion(new THREE.Quaternion()))); } else { hands(P, V(0.05, 1.42, 0.42), V(-0.05, 1.34, 0.42)); P.root.updateWorldMatrix(true, true); P.sword.quaternion.copy(P.r.hand.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(P.root.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI))); } /* (kneeling: the sword point down before them, both hands on it) */
      });
      S.crowdDo(t, null);
      if (K.root.visible) labels.push(S.kTag); labels.push(...row.map((r) => r.tag));
      S.follow(labels);
    },
  };
}
