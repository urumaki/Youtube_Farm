// What the critic of the finished "how it works" videos kept finding (2026-12-22/24), looked for in the scenes before any render (owner
// 2026-12-24: the findings become tests, so that fewer have to be looked for by eye). Runs under Node, a few seconds an episode:
//   node tests/helpers/howtocheck.js <id> [<id> ...]
// labels: shorter than they can be read, or on something out of the picture; people: two in the same place; hands: a tool's grip far from the
// hand that should hold it (hold() in arms.js marks it); jumps: a thing that is suddenly somewhere else; pops: a large thing that comes or goes
// in the middle of a shot. Jumps and pops are only a list to look at: a cut to a near picture inside a shot is one too.
import * as THREE from 'three';
import { fakeMaterials } from './scene.js';
import { EPISODE, tellerOf } from '../../src/sim/howto.js';
import { estimatedTimes, planShots, voiceDelay, voiceLines } from '../../src/howto.js';
import { buildShots, play } from '../../src/render/scene/howto/index.js';
import { noteSpan, noteSeen } from '../../src/render/scene/howto/kit.js';

const READ = 0.6; // seconds a label needs
const FPS = 30;
const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };

export function shotsFor(id) {
  const ep = EPISODE[id], lines = voiceLines(ep), teller = tellerOf({ villagers: [{ id: 0, job: ep.jobs?.[0] }], names: { 0: { name: 'Villager', author: 'a', day: 1 } } }, ep);
  return buildShots({ id, teller, shots: planShots(ep, lines, estimatedTimes(lines, voiceDelay(ep))) }, { M: fakeMaterials(), seed: 7 });
}

export function howtoFindings(id, { moves = true, fps = FPS } = {}) {
  const out = { labels: [], people: [], hands: [], jumps: [], pops: [] }, cam = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.05, 30000), v = new THREE.Vector3(), box = new THREE.Box3();
  const add = (kind, s, t, text) => { const l = out[kind], key = `${s.id}: ${text}`; if (!l.some((x) => x.key === key)) l.push({ key, at: +t.toFixed(1) }); };
  for (const s of shotsFor(id)) {
    const d = s.t1 - s.t0, look = (u, t) => { const c = s.cam(u, t); cam.fov = c.fov || 42; cam.position.copy(c.pos); cam.lookAt(c.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); };
    const meshes = []; let prev = null;
    if (moves && !s.flash) s.group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); meshes.push(o); } });
    for (const n of s.notes) {
      const [a, b] = noteSpan(n, s.line, d);
      if ((b - a) * d < READ) add('labels', s, s.t0 + a * d, `"${n.text}" only ${((b - a) * d).toFixed(2)} s`);
      for (const k of [0.15, 0.5, 0.85]) {
        const u = lerp(a, b, k); play(s, s.t0 + u * d); s.group.updateMatrixWorld(true); look(u, u * d);
        v.copy(s.group.localToWorld((typeof n.pos === 'function' ? n.pos(u) : n.pos).clone())).project(cam);
        if (v.z > 1 || !noteSeen(v.x) || (!n.free && Math.abs(v.y) > 1.1)) add('labels', s, s.t0 + u * d, `"${n.text}" points out of the picture (${v.x.toFixed(2)}, ${v.y.toFixed(2)})`);
      }
    }
    const N = Math.round(d * fps);
    for (let i = 0; i < N; i++) {
      const t = i / fps; play(s, s.t0 + t); s.group.updateMatrixWorld(true);
      if (i % 6 === 0) {
        const men = [], G = (s.part?.(t) || s).group; G.updateMatrixWorld(true); G.traverse((o) => { if (o.userData.person && shown(o)) men.push({ o, p: o.localToWorld(new THREE.Vector3(0, 0.9, 0)), k: o.getWorldScale(new THREE.Vector3()).x }); });
        men.forEach((a, x) => men.slice(x + 1).forEach((b) => { const gap = Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) / a.k; if (Math.abs(a.p.y - b.p.y) < 0.9 * a.k && gap < 0.42) add('people', s, s.t0 + t, `two people ${gap.toFixed(2)} m apart`); }));
        G.traverse((o) => { const h = o.userData.held; if (!h || !shown(o)) return; for (const { hand, at } of h) { const gap = hand.getWorldPosition(new THREE.Vector3()).distanceTo(o.localToWorld(at.clone())) / hand.getWorldScale(new THREE.Vector3()).x; if (gap > 0.25) add('hands', s, s.t0 + t, `${o.userData.name || 'a tool'}: the hand is ${(Math.round(gap * 10) / 10).toFixed(1)} m from its grip`); } });
      }
      if (!meshes.length) continue;
      look(t / d, t);
      const now = meshes.map((o) => { if (!shown(o)) return null; const sp = o.geometry.boundingSphere; v.copy(sp.center).applyMatrix4(o.matrixWorld); const dist = v.distanceTo(cam.position), r = (sp.radius * o.matrixWorld.getMaxScaleOnAxis()) / (dist * Math.tan((cam.fov * Math.PI) / 360)); v.project(cam); return v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && r > 0.03 ? { x: v.x * 0.56, y: v.y, r } : { off: true }; });
      if (prev) now.forEach((q, k) => {
        const p = prev.now[k], b = prev.before?.[k];
        if ((!q) !== (!p) && t > 0.1 && ((q && q.r > 0.16 && !q.off) || (p && p.r > 0.16 && !p.off))) add('pops', s, s.t0 + t, `${what(meshes[k])} ${q ? 'comes' : 'goes'}`);
        if (q && p && b && !q.off && !p.off && !b.off) { const step = Math.hypot(q.x - p.x, q.y - p.y), was = Math.hypot(p.x - b.x, p.y - b.y); if (step > 0.12 && step > 8 * (was + 0.004)) add('jumps', s, s.t0 + t, what(meshes[k])); }
      });
      prev = { now, before: prev?.now };
    }
  }
  return out;
}
const lerp = (a, b, k) => a + (b - a) * k;
const what = (o) => { for (let p = o; p; p = p.parent) if (p.userData.name) return p.userData.name; return `${o.geometry.type.replace('Geometry', '')} ${o.geometry.boundingSphere.radius.toFixed(2)}`; };

if (process.argv[1]?.endsWith('howtocheck.js')) for (const id of process.argv.slice(2)) {
  const f = howtoFindings(id);
  console.log(`== ${id}`);
  for (const [k, l] of Object.entries(f)) if (l.length) console.log(`${k}: ${l.slice(0, 14).map((x) => `${x.at}s ${x.key}`).join(' | ')}${l.length > 14 ? ` ... ${l.length}` : ''}`);
}
