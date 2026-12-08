// News from the kingdom (owner 2026-12-08, the commenters asked for news of the Observatory, the new docks and the Mine):
// one cut for each place the story names (stories.js `news`), the camera easing in on it, a named villager who works there
// in front of it waving to the viewer with their name tag, the title "News from the Observatory". The New Docks begun the
// same day get their own "Construction begins" shot after this one (timeline.js).
import * as THREE from 'three';
import { JOBS, BUILDINGS } from '../../../sim/tiers.js';
import { castPerson, castTag, ease, clamp01 } from './common.js';

// for each place, in the lot's frame (+z its front): where the villager stands (y: 'ground' or metres over the lot's base),
// the camera's start and end, where it looks
const SPOTS = {
  observatory: { at: [2.2, 'ground', 5.4], from: [10, 4, 25], to: [7, 4, 18], look: [0, 4.6, 0] },
  mine: { at: [2.2, 0.05, 7.5], from: [9, 4, 18], to: [6, 3.2, 13], look: [0, 2.2, 2] }, // close: the Mine is small
  harbor: { at: [1.0, 0.73, 15], from: [-15, 5, 5], to: [-10, 4, 8], look: [1, 1.5, 16] }, // from the quay, out over the water
  dock: { at: [0, 0.75, 4], from: [10, 4, 22], to: [7, 3.5, 16], look: [0, 1.5, 3] },
};

export function buildNews({ story, M, buildings, yFn }) {
  const parts = (story.places || []).map((p) => ({ ...p, item: buildings.items[p.id], spot: SPOTS[p.id] })).filter((p) => p.item && p.spot);
  if (!parts.length) return null;
  const group = new THREE.Group();
  group.visible = false;
  const W = (it, [x, y, z]) => it.toWorld([x, y, z]);
  const labels = [];
  for (const p of parts) {
    const [x, y, z] = p.spot.at;
    const g = W(p.item, [x, 0, z]);
    const floor = y === 'ground' ? yFn(g.x, g.z) : p.item.base + y;
    p.stand = new THREE.Vector3(g.x, floor, g.z);
    p.camFrom = W(p.item, p.spot.from);
    p.camTo = W(p.item, p.spot.to);
    p.look = W(p.item, p.spot.look);
    // the camera stays a little over the ground (the Mine's yard climbs the hill)
    for (const c of [p.camFrom, p.camTo]) c.y = Math.max(c.y, yFn(c.x, c.z) + 2.2);
    if (p.worker) {
      p.P = castPerson(M, JOBS[p.worker.job]?.color || '#6f7d4a', p.worker);
      p.P.root.position.copy(p.stand);
      const d = p.camTo.clone().sub(p.stand);
      p.P.root.rotation.y = Math.atan2(d.x, d.z); // turned to the viewer
      group.add(p.P.root);
      const tag = { ...castTag(p.worker), P: p.P };
      labels.push(tag);
      p.tag = tag;
    }
  }
  const n = parts.length;
  const partAt = (u) => Math.min(n - 1, Math.floor(clamp01(u) * n));
  const title = (id) => (BUILDINGS[id]?.label || id).replace(/^the /, 'the ');
  return {
    group,
    labels,
    banner: `News from ${title(parts[0].id)}`,
    bannerAt: (t, t0, t1) => `News from ${title(parts[partAt((t - t0) / (t1 - t0))].id)}`,
    focus: parts[0].item.focus.clone(),
    cam(u) {
      const k = partAt(u), p = parts[k], v = ease(clamp01(u * n - k));
      return { pos: p.camFrom.clone().lerp(p.camTo, v), look: p.look.clone() };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      if (!group.visible) return;
      const k = partAt((t - t0) / (t1 - t0));
      parts.forEach((p, i) => {
        if (!p.P) return;
        p.P.root.visible = i === k;
        p.tag.hidden = i !== k;
        // a wave: the right arm up, the hand swinging
        p.P.r.g.rotation.set(-2.5, 0, -0.35 + 0.35 * Math.sin(t * 7));
        p.P.l.g.rotation.set(0, 0, 0.08);
        p.tag.pos.copy(p.P.root.position).setY(p.P.root.position.y + 2.3);
      });
    },
  };
}
