// The arms of every person in a scene, looked at frame by frame (owner 2026-12-28, on the episodes shield, crossbow and fullplate: a hand inside
// the body, an elbow that turns over, a weapon held through the shoulder):
//   node tests/helpers/armcheck.js <episode> [<episode> ...]
// inside: the middle of a hand or of a forearm in the chest or the head; flip: an elbow that jumps from one side of the arm to the other.
import * as THREE from 'three';
import { RIGS } from '../../src/render/scene/work.js';
import { play } from '../../src/render/scene/howto/index.js';
import { shotsFor } from './howtocheck.js';

const v = new THREE.Vector3(), shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
/** How deep `p` (body frame) is inside the chest or the head, in metres (0 or less: outside). */
const depth = (p) => {
  const y = THREE.MathUtils.clamp((p.y + 0.09) / 0.9, 0, 1), chest = p.y < -0.09 || p.y > 0.86 ? -1 : THREE.MathUtils.lerp(0.33, 0.19, y) - Math.hypot(p.x, p.z);
  return Math.max(chest, 0.17 - Math.hypot(p.x, p.y - 1.04, p.z));
};
/** What is wrong with the arms of the people under `group` now; `was` keeps the elbows from one call to the next (dt seconds apart). */
export function armFaults(group, was, dt) {
  const out = [];
  group.traverse((o) => {
    if (!o.userData.person || !shown(o)) { was.delete(o); return; }
    const P = RIGS.get(o); if (!P) return;
    const inv = P.body.matrixWorld.clone().invert(), now = {};
    for (const side of ['r', 'l']) {
      const S = P[side], hand = S.hand.getWorldPosition(v).applyMatrix4(inv).clone(), elbow = S.elbow.getWorldPosition(v).applyMatrix4(inv).clone(), fore = hand.clone().lerp(elbow, 0.45);
      const dh = depth(hand), df = depth(fore);
      if (dh > 0.03) out.push({ kind: 'inside', side, by: dh, text: `the ${side} hand ${(dh * 100).toFixed(0)} cm inside` });
      else if (df > 0.06) out.push({ kind: 'inside', side, by: df, text: `the ${side} forearm ${(df * 100).toFixed(0)} cm inside` });
      const old = was.get(o)?.[side]; if (old) { const e = elbow.distanceTo(old.elbow) / dt, h = hand.distanceTo(old.hand) / dt; if (e > 5 && e > 1.3 * h) out.push({ kind: 'flip', side, by: e, text: `the ${side} elbow turns over (${e.toFixed(1)} m/s)` }); }
      now[side] = { hand, elbow };
    }
    was.set(o, now);
  });
  return out;
}
/** The faults of an episode: [{ shot, at, till, text }], those that last less than two frames left out but for the flips. */
export function episodeArms(id, fps = 30) {
  const list = [];
  for (const s of shotsFor(id)) {
    const was = new Map(), open = new Map(), d = s.t1 - s.t0;
    for (let i = 0; i < Math.round(d * fps); i++) {
      const t = i / fps; play(s, s.t0 + t); const G = (s.part?.(t) || s).group; G.updateMatrixWorld(true);
      for (const f of armFaults(G, was, 1 / fps)) { const key = f.kind + f.side, k = open.get(key); if (k && t - k.till < 0.2) { k.till = t; k.n++; if (f.by > k.by) Object.assign(k, { by: f.by, text: f.text }); } else { const n = { shot: s.id, start: s.t0, at: t, till: t, n: 1, ...f }; open.set(key, n); list.push(n); } }
    }
  }
  return list.filter((f) => f.kind === 'flip' || f.n > 1);
}
if (process.argv[1]?.endsWith('armcheck.js')) for (const id of process.argv.slice(2)) for (const f of episodeArms(id)) console.log(id, f.shot, `${(f.start + f.at).toFixed(1)}-${(f.start + f.till).toFixed(1)}`, f.text);
