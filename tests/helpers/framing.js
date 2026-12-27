// node tests/helpers/framing.js [filter] — how each work scene sits in its picture, without drawing it: who is cut by an edge,
// for how long, and how tall the villager is. The camera is the video's own (timeline.js orbitPose), over the shot's 3 s.
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { orbitPose } from '../../src/render/scene/timeline.js';
import { allScenes } from '../../src/render/scene/clipcheck.js';
import { sceneOf } from '../../src/render/scene/work.js';
import { workScene } from './scene.js';

const FOV = 52, ASPECT = 9 / 16, SECONDS = 3, STEP = 0.25, EDGE = 1.0;
const v = new THREE.Vector3();

/** The head and the feet of a person, in the picture (x, y from -1 to 1), or null when they are not to be seen (behind, hidden, under the ground). */
function placeOf(root, camera) {
  for (let o = root; o; o = o.parent) if (!o.visible) return null;
  const at = (y) => root.localToWorld(v.set(0, y, 0)).clone();
  const head = at(1.55), feet = at(0.1);
  if (head.y < 0.2) return null;
  const h = head.project(camera), f = feet.project(camera);
  return h.z > 1 ? null : { x: h.x, y: h.y, tall: Math.hypot((h.x - f.x) * ASPECT, h.y - f.y) / 2 };
}

/** { tall: the villager's height (part of the picture's), hero: moments of the villager's head outside, others: the same for the people beside, of: moments } */
export function framing(job, variant = null, { fov = FOV } = {}) {
  const ws = workScene(job, variant, { face: Math.PI / 2 + (sceneOf(job, variant).turn ?? 1.1) });
  if (ws.room) return null; // (its own camera)
  const camera = new THREE.PerspectiveCamera(fov, ASPECT, 0.1, 500), people = [], root = ws.rig.root;
  ws.group.traverse((o) => { if (o.userData.person && o !== root) people.push(o); });
  const out = { tall: 0, hero: 0, others: 0, of: 0 };
  for (let t = 0; t <= SECONDS + 1e-9; t += STEP) {
    ws.update(t, false);
    ws.group.updateMatrixWorld(true);
    const c = orbitPose({ kind: 'villager', away: 0, variant, pos: ws.focus.clone(), radius: ws.radius ?? 6.1, arc: ws.arc, act: !!ws.cfg?.act, actor: root.getWorldPosition(new THREE.Vector3()) }, t / SECONDS);
    camera.position.copy(c.pos); camera.lookAt(c.look); camera.updateMatrixWorld(true);
    const me = placeOf(root, camera), off = (p) => p && (Math.abs(p.x) > EDGE || Math.abs(p.y) > EDGE);
    out.of++;
    if (me) out.tall = Math.max(out.tall, me.tall);
    if (off(me)) out.hero++;
    if (people.some((p) => off(placeOf(p, camera)))) out.others++;
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const only = process.argv[2];
  for (const key of allScenes()) {
    if (only && !key.includes(only)) continue;
    const [job, variant = null] = key.split(':');
    try {
      const f = framing(job, variant);
      if (!f) continue;
      const say = [f.hero ? `villager out ${f.hero}/${f.of}` : '', f.others ? `others out ${f.others}/${f.of}` : '', f.tall < 0.2 ? 'small' : ''].filter(Boolean);
      console.log(key.padEnd(24), f.tall.toFixed(2), say.join(', '));
    } catch (e) { console.log(key.padEnd(24), 'ERROR', e.message.split('\n')[0]); }
  }
}
