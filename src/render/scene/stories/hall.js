// The throne room as a stage for the one-shot stories of owner 2026-12-14 (the pig's trial, the challenge, the banquet, the
// King's dream, the deserter, the recruits' oath): throne.js's hall under the castle (the Golden Apple on show when it is
// home), the King, two banner guards, the named villagers along the carpet, torches; day or night.
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { CASTLE } from '../../../sim/world.js';
import { king, bannerGuard } from './royal.js';
import { throneHall } from './throne.js';
import { castPerson, castTag, flicker } from './common.js';
import { appleHome } from '../../../sim/stories.js';

export const KING_AT = new THREE.Vector3(0, 0.6, -8.15);

export function hallStage(args, { crowd = [], night = false, kingSeated = false } = {}) {
  const { M, state } = args;
  const group = new THREE.Group();
  group.position.set(0, CASTLE.ground - 60, 0);
  group.visible = false;
  const toWorld = (v) => v.clone().add(group.position);
  const hall = throneHall(M, group, { apple: appleHome(state) });
  const K = king(M, { seated: kingSeated });
  K.root.position.copy(kingSeated ? new THREE.Vector3(0, 0.95, -9.6) : KING_AT);
  group.add(K.root);
  const guards = [-1, 1].map((s) => { const g = bannerGuard(M); g.P.root.position.set(s * 2.6, 0.6, -9.1); group.add(g.P.root); return g.P; });
  const kTag = { pos: new THREE.Vector3(), title: 'The King', sub: '', P: K, h: kingSeated ? 2.0 : 2.45 };
  const people = crowd.slice(0, 8).map((c, i) => {
    const s = i % 2 ? 1 : -1, z = -4.2 + Math.floor(i / 2) * 2.1;
    const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c);
    P.root.position.set(s * 2.0, 0, z);
    P.root.rotation.y = -s * Math.PI / 2 + s * 0.35;
    group.add(P.root);
    return { P, i, c, tag: { ...castTag(c), P } };
  });
  const day = hall.daylight.color.clone(), dark = new THREE.Color('#1b2236');
  const tmp = new THREE.Vector3();
  return {
    group, toWorld, K, kTag, guards, people, relic: hall.relic,
    /** Shows the hall from t0 to t1 and lights it; false when off screen. */
    on(t, t0, t1, isNight = night) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      group.visible = on;
      for (const l of hall.lights) { l.visible = on; l.intensity = on ? (l === hall.fill ? (isNight ? 2 : 14) : (isNight ? 5 : 10)) * (1 + 0.08 * Math.sin(t * 11 + l.position.z)) : 0; }
      if (on) { hall.daylight.color.copy(isNight ? dark : day); hall.flames.forEach((f, k) => flicker(f, t, k * 2)); }
      return on;
    },
    /** The crowd's arms: 'gasp', 'cheer', 'point' (at x,z), 'laugh' or still. */
    crowdDo(t, how) {
      for (const { P, i } of people) {
        const ph = t * 7 + i;
        if (how === 'gasp') { P.r.g.rotation.set(-0.8, 0, -0.5); P.l.g.rotation.set(-0.8, 0, 0.5); }
        else if (how === 'cheer') { P.r.g.rotation.set(-2.7 + 0.3 * Math.sin(ph), 0, -0.2); P.l.g.rotation.set(i % 2 ? -2.5 : -0.2, 0, 0.2); }
        else if (how === 'point') { P.r.g.rotation.set(-1.45 + 0.1 * Math.sin(ph), 0, 0); P.l.g.rotation.set(-0.2, 0, 0.2); }
        else if (how === 'laugh') { P.body.rotation.x = 0.25 + 0.1 * Math.sin(t * 14 + i); P.r.g.rotation.set(-0.6, 0, -0.4); P.l.g.rotation.set(-0.6, 0, 0.4); }
        else { P.r.g.rotation.set(-0.15, 0, -0.2); P.l.g.rotation.set(-0.15, 0, 0.2); P.body.rotation.x = 0; }
      }
      for (const G of guards) G.r.g.rotation.set(-0.35, 0, 0);
    },
    /** Places the tags over their people (h: height over the feet). */
    follow(labels) {
      for (const l of labels) if (l.P) { l.P.root.getWorldPosition(tmp); l.pos.set(tmp.x, tmp.y + (l.h ?? 2.3), tmp.z); }
    },
  };
}
