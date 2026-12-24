// A vote on the crier's stage: under each sign one of the people shows what it stands for (the critic, 2026-12-24: two signs and a man
// who reads): a pie eaten, a rope pulled, an oar rowed; at the count those who won jump, and one who lost throws down the hat.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { clamp01, ease, legPose } from './common.js';
import { reach } from './masterpiece.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), span = (x, a, b) => clamp01((x - a) / (b - a)), TAU = Math.PI * 2;
const hands = (P, r, l) => { P.root.updateWorldMatrix(true, true); reach(P, 'r', r); reach(P, 'l', l); };

/** What each one holds, in the holder's own frame, and how they move: (P, prop, t, side). */
const MIME = {
  pies: { make(add) { const crust = '#d09a4c'; add(new THREE.SphereGeometry(0.24, 24, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.5, 1), crust, 0, 0.03, 0); add(cylGeo(0.24, 0.2, 0.08, 24), '#8a4a22', 0, 0, 0); },
    play(P, g, t) { const c = (t * 0.7) % 1, up = ease(span(c, 0, 0.25)) * (1 - ease(span(c, 0.55, 0.8))), y = 1.08 + 0.55 * up + 0.02 * Math.sin(t * 24) * up; g.position.set(0, y, 0.44 - 0.03 * up); g.rotation.x = -0.6 * up; P.body.rotation.x = 0.14 * up; hands(P, V(0.2, y - 0.03, 0.44), V(-0.2, y - 0.03, 0.44)); } },
  // two of them pull at a stake in the ground, one behind the other, the rope straight from their hands to it (2026-12-24: one held a stiff pole that went through the others)
  tugofwar: { free: true, make(add) { add(cylGeo(0.035, 0.035, 1, 10), '#d8b878', 0, 0, 0); add(cylGeo(0.03, 0.03, 1, 10), '#d8b878', 0, 0, 0); add(boxGeo(0.16, 0.3, 0.02), '#d23b2c', 0, 0, 0); add(cylGeo(0.08, 0.06, 1.0, 12), '#6b4427', 0, 0, 0); },
    play(P, g, t, s, { who, C, base }) {
      const w = Math.sin(t * 4.5), z = C.z + 0.42, X = (k) => C.x + s * k, slip = 0.07 * w, stake = V(X(0.1), 0.92, z), pull = who.slice(0, 2);
      const line = (m, p, q) => { m.position.copy(p).add(q).multiplyScalar(0.5); m.scale.set(1, p.distanceTo(q), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); };
      g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); const [rope, tail, flag, post] = g.children, end = V(X(1.95 + slip), 1.05, z); post.position.set(X(0.1), 0.45, z); post.rotation.z = -s * (0.1 + 0.05 * w); line(rope, stake, end); line(tail, end, V(X(2.1), 0.05, z + 0.12)); flag.position.set(X(0.42 + slip), 0.8, z + 0.01); flag.rotation.z = 0.12 * w;
      pull.forEach(({ P: Q }, i) => { const x = 0.88 + 0.7 * i; Q.root.position.set(X(x + slip * 1.6), base, z - 0.3); Q.root.rotation.y = Math.PI + s * 0.45; Q.body.rotation.set(0.05, 0, (0.32 + 0.12 * w) * -s * -1); legPose(Q, 0, -0.4, 0.45); legPose(Q, 1, 0.4, 0.2); const at = (k) => { Q.root.updateWorldMatrix(true, true); const y = 0.92 + (1.05 - 0.92) * ((k - 0.1) / 1.85); return Q.root.worldToLocal(g.parent.localToWorld(V(X(k), y, z))); }, near = at(x - 0.26 + slip), far = at(x + 0.12 + slip); hands(Q, near.x > far.x ? near : far, near.x > far.x ? far : near); });
    } },
  regatta: { make(add) { add(cylGeo(0.03, 0.035, 2.1, 12).rotateZ(Math.PI / 2), '#a9713c', 0, 0, 0); add(boxGeo(0.5, 0.2, 0.03), '#2f62c4', 1.15, 0, 0); },
    play(P, g, t) { const c = t * 4, z = 0.5 + 0.13 * Math.cos(c), y = 1.15 + 0.13 * Math.sin(c); g.position.set(0.25, y, z); g.rotation.set(0, 0.35 * Math.cos(c), -0.22 + 0.2 * Math.sin(c)); P.body.rotation.set(0.12 * Math.cos(c), 0, 0); hands(P, V(0.28, y - 0.04, z), V(-0.2, y + 0.06, z)); } },
};

export function choices({ group, M, C, story }) {
  const paint = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
  const sides = ['a', 'b'].map((k, i) => {
    const mime = MIME[story.flags.what?.[k]], g = new THREE.Group();
    group.add(g); mime?.make((geo, c, x, y, z) => { const m = new THREE.Mesh(geo, paint(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); });
    return { k, g, mime, side: i ? -1 : 1 };
  });
  return (t, u, crowd, DONE) => {
    for (const { k, g, mime, side } of sides) {
      const who = crowd.filter((c) => c.side === side), one = who[0], over = story.flags.count && u > DONE, won = story.flags[k] >= 1;
      g.visible = !!mime && !over;
      if (!one) continue;
      // in front of the dais, under their sign, their faces to us
      one.P.root.position.set(C.x + side * (over ? (won ? 1.3 : 1.5) : 1.02), 0, C.z + 0.1); one.P.root.rotation.y = Math.PI + side * 0.18;
      if (!over) { one.P.root.position.y = 0; if (mime) { mime.play(one.P, g, t, side, { who, C, base: 0 }); if (mime.free) continue; one.P.root.updateWorldMatrix(true, false); const at = one.P.root.localToWorld(g.position.clone()); group.worldToLocal(at); g.position.copy(at); g.rotation.y += one.P.root.rotation.y; } } else if (won) who.forEach(({ P }, i) => { P.root.position.y = 0.3 * Math.abs(Math.sin(t * 8 + i)); hands(P, V(0.36, 1.95, i ? 0.15 : 0.32), V(-0.36, 1.95, i ? 0.15 : 0.32)); }); /* (the first holds up the sign) */
      else who.forEach(({ P }, i) => { // the arms hang; the first throws down the hat and stamps
        P.root.position.y = 0; P.body.rotation.set(0.3, 0, 0); if (P.hat) { P.hat.userData.y0 ??= P.hat.position.y; P.hat.position.y = P.hat.userData.y0; P.hat.rotation.set(0, 0, 0); }
        if (i) return hands(P, V(0.3, 0.85, 0.16), V(-0.3, 0.85, 0.16));
        const f = span(u, DONE + 0.03, DONE + 0.1), s = Math.max(0, Math.sin(t * 9)); if (P.hat) { P.hat.position.set(0.1 * f, P.hat.userData.y0 - 1.85 * f * f, 0.62 * f); P.hat.rotation.x = 4 * f; } legPose(P, 0, -0.7 * s, 1.0 * s); hands(P, V(0.36, 1.25 - 0.3 * f, 0.4), V(-0.36, 1.25 - 0.3 * f, 0.4)); });
    }
  };
}
