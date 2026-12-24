// Wolves come out of the western forest at night along the sawmill track (made again on 2026-12-24: the critic saw two rows that stood
// still). Seen from the side, low: the pack comes on snarling, the leader leaps at a hero, who thrusts the torch into its face; it rolls
// away with its tail smoking, the villagers charge, and the pack runs back into the trees.
import * as THREE from 'three';
import { polyline } from '../../../sim/world.js';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { wolf as wolfModel } from '../beasts.js';
import { stride, castTag, clamp01, ease, castPerson, legPose } from './common.js';
import { bareBack, sparks } from './fight.js';
import { reach } from './masterpiece.js';
import { softCloud, softFlames } from './soft.js';

const QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const FOLK = ['#b3703a', '#3f7a8a', '#9b5a3c', '#7f8d3a'];
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a));
const STAND = 0.24, LEAP = 0.5, MEET = 0.56, LAND = 0.63, FLEE = 0.68; // (shares of the shot; the first part of the video ends at 0.5: in the leap)

/** A grey wolf facing +z, legs on pivots, eyes that catch the torchlight. */
function wolf(seed, k) {
  const W = wolfModel({ coat: ['#8a8782', '#6f6c68', '#958f86', '#66625e'][k % 4] });
  W.size = 1.18 + rand01(seed, 'wolf', k) * 0.2 + (k ? 0 : 0.18); W.g.scale.setScalar(W.size);
  W.g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return W;
}

export function buildWolves({ story, w, M, seed, yFn }) {
  const track = w.tracks.find((r) => r.id === 'saw') || w.roads[0], pl = polyline(track.pts), sM = pl.total * 0.45; // where they meet, at the forest edge
  const group = new THREE.Group(); group.visible = false;
  // the scene's own frame: x along the track toward the forest, z across it toward the camera
  const [mx, mz, ang] = pl.at(sM), tan = V(Math.cos(ang), 0, Math.sin(ang)), nrm = V(-Math.sin(ang), 0, Math.cos(ang));
  const at = (x, z, up = 0, out = V(0, 0, 0)) => { out.set(mx, 0, mz).addScaledVector(tan, x).addScaledVector(nrm, z); out.y = yFn(out.x, out.z) + up; return out; };
  const head = (dx, dz) => Math.atan2(tan.x * dx + nrm.x * dz, tan.z * dx + nrm.z * dz); // a heading given in the scene's frame
  const n = Math.max(3, story.wolves || 5), wolves = Array.from({ length: n }, (_, k) => { const W = wolf(seed, k); W.home = k ? [1.75 + 0.95 * Math.floor((k + 1) / 2) + 0.4 * rand01(seed, 'wx', k), (k % 2 ? -1 : 1) * (0.75 + 0.5 * Math.floor((k + 1) / 2))] : [1.35, 0.1]; W.r = rand01(seed, 'wlag', k); group.add(W.g); return W; });
  const heroes = (story.cast || []).slice(0, 2).map((c) => ({ c, P: bareBack(castPerson(M, JOBS[c.job]?.color || FOLK[0], c)) }));
  // the folk with torches: named farmers and peasants when there are some (owner 2026-10-25)
  const folk = Array.from({ length: Math.max(2, 4 - heroes.length) }, (_, i) => { const f = story.folk?.[i] || null; return { c: null, f, P: castPerson(M, f ? JOBS[f.job]?.color || FOLK[i % 4] : FOLK[i % 4], f) }; });
  const people = [...heroes, ...folk], spots = [[-1.35, 0.15], [-2.0, -1.05], [-2.55, 1.15], [-3.3, -0.35], [-3.6, -1.6], [-4.2, 0.6]];
  people.forEach((d, i) => { for (const g of d.P.r.hand.children) if (g.isGroup) g.visible = false; d.held = new THREE.Group(); d.P.r.hand.add(d.held); const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.032, 0.85, 10).translate(0, 0.28, 0), M.woodDark); stick.castShadow = true; d.held.add(stick); d.tip = new THREE.Object3D(); d.tip.position.y = 0.74; d.held.add(d.tip); d.at = spots[i % spots.length]; group.add(d.P.root); });
  const torchLight = new THREE.PointLight('#ff9d4d', 7, 15, 1.0), moon = new THREE.HemisphereLight('#8fa6d6', '#26231e', 1.5), cold = new THREE.PointLight('#b9cfff', 22, 16, 1.4); group.add(torchLight, moon, cold);
  const labels = heroes.map((h) => ({ ...castTag(h.c, 'Hero of the day'), P: h.P })); for (const d of folk) if (d.f) labels.push({ ...castTag(d.f), P: d.P });
  const fire = softFlames(group, people.length), S = sparks(group, 1, 26), smoke = softCloud(group, 16, '#b9b2a6', 0.5), dust = softCloud(group, 14, '#8d7a5c', 0.5), hit = V(0, 0, 0), p = V(0, 0, 0), M0 = at(0, 0);
  return {
    group,
    labels,
    banner: 'Wolves in the night!',
    phase: 0.8,
    focus: M0.clone().setY(M0.y + 1),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + MEET * (t1 - t0), 'whoosh'], [t0 + LAND * (t1 - t0), 'thud']] },
    cam(u) {
      // low beside the first of the villagers: the pack comes at us; then along with the charge
      const k = ease(span(u, 0, LEAP)), c = ease(span(u, FLEE - 0.02, 1)), pos = at(lerp(-4.6, -4.0, k) + 0.5 * c, lerp(4.5, 3.9, k) + 0.4 * c), look = at(lerp(0.5, 0.25, k) + 1.3 * c, -0.35);
      pos.y = Math.max(pos.y, M0.y) + 1.75 + 0.35 * c; look.y = M0.y + 0.95;
      return { pos, look, fov: 52 };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      torchLight.visible = moon.visible = cold.visible = group.visible;
      if (!group.visible) return;
      const T = t1 - t0, u = clamp01((t - t0) / T), fled = Math.max(0, u - FLEE) * T, since = (u - MEET) * T;
      wolves.forEach((W, k) => {
        const [hx, hz] = W.home, come = ease(span(u, 0, STAND + 0.05 * W.r)), gone = fled > 0.08 * k ? fled - 0.08 * k : 0; let x = hx + 3.4 * (1 - come), z = hz * (1 + 0.5 * (1 - come)), up = 0, dx = -1, dz = -hz * 0.12, pitch = 0, trot = come < 0.98 ? 1 : 0, roll = 0, twist = 0;
        if (trot === 0 && !gone) { const s = Math.sin(t * 2.2 + k * 1.7); x += 0.22 * s; z += 0.2 * Math.cos(t * 1.7 + k); trot = 0.3; pitch = 0.1; } // (crouched, to and fro)
        if (k === 0) { // the leader: down on its haunches, the leap, the torch, over and over
          const f = span(u, LEAP - 0.03, MEET), b = span(u, MEET, LAND), low = span(u, 0.38, LEAP - 0.03) * (1 - f); x = lerp(x, -0.52, f) - 0.0; z = lerp(z, 0.12, f); up = 1.05 * Math.sin(f * Math.PI * 0.62) - 0.12 * low; pitch = 0.1 - 0.62 * f * (1 - b); if (f > 0) trot = 0;
          if (b > 0) { x = lerp(-0.52, 1.9, ease(b)); up = 0.98 * (1 - b * b) + 0.3 * Math.sin(b * Math.PI); roll = -0.55 * Math.sin(Math.PI * b); twist = Math.PI * ease(b); } // (the torch turns it round in the air: it lands on its feet, tail to us; before, it lay on its back)
        }
        if (gone) { x += 5.2 * gone; z += hz * 0.25 * gone; dx = 1; dz = hz * 0.05; trot = 1.7; up = 0.22 * Math.abs(Math.sin(gone * 9 + k)); pitch = 0; }
        at(x, z, up, W.g.position); W.g.rotation.set(0, head(dx, dz) + (gone ? 0 : twist), 0, 'YXZ'); W.g.rotation.x = pitch; W.g.rotation.z = roll; if (roll) W.g.position.y += 0.35 * Math.sin(Math.min(1, span(u, MEET, LAND)) * Math.PI);
        const ph = gone ? gone * 20 + k : x * 5 + k, air = k === 0 && u > LEAP - 0.03 && u < LAND;
        W.legs.forEach((l, j) => { l.rotation.x = air ? (j < 2 ? -1.0 : 0.9) : trot * 0.55 * Math.sin(ph + (gone ? (j < 2 ? 0 : Math.PI * 0.8) : j === 0 || j === 3 ? 0 : Math.PI)); });
        const howl = u < 0.2 && k === 1; W.head.rotation.x = howl ? -0.9 : air ? -0.15 : gone ? 0.05 : 0.22 + 0.16 * Math.max(0, Math.sin(t * 5 + k * 2)); W.head.rotation.y = gone ? 0 : 0.12 * Math.sin(t * 3 + k); W.tail.rotation.x = gone ? 0.9 : 0.1 * Math.sin(t * 6 + k);
        if (k === 0) { for (let i = 0; i < 16; i++) { const q = (t * 1.1 + i / 16) % 1; p.copy(W.g.position).addScaledVector(tan, -(gone ? 0.9 + 2.4 * q : 0.1)); p.y += 0.7 + 0.8 * q; smoke.put(i, p, 0.1 + 0.3 * q, gone ? 1 - q : 0); } smoke.end(); const q = span(u, LAND - 0.02, LAND + 0.09); for (let i = 0; i < 14; i++) { at(1.9 + Math.cos(i * 2.4) * 0.9 * q, 0.1 + Math.sin(i * 2.4) * 0.6 * q, 0.12 + 0.3 * q, p); dust.put(i, p, 0.15 + 0.3 * q, q > 0 && q < 1 ? 1 - q : 0); } dust.end(); }
      });
      people.forEach((d, i) => {
        const [sx, sz] = d.at, come = ease(span(u, 0, 0.2)), P = d.P, chase = fled > 0 ? 1.5 * Math.min(fled, 1.5) * (1 - 0.12 * i) : 0, thrust = i ? 0.35 + 0.35 * Math.max(0, Math.sin(t * 7 + i * 2)) : ease(span(u, LEAP, MEET - 0.005)) * (1 - ease(span(u, LAND, FLEE))) , flinch = i ? 0 : span(u, LEAP - 0.03, LEAP + 0.02) * (1 - span(u, LEAP + 0.02, MEET)), x = sx - 0.7 * (1 - come) + chase - 0.35 * flinch, moving = come < 1 || (fled > 0 && fled < 1.5);
        at(x, sz, 0, P.root.position); P.root.rotation.y = head(1, -sz * 0.18); P.body.rotation.set(0.12 + 0.3 * thrust - 0.4 * flinch, 0.35 * thrust, 0);
        if (moving) stride(P, x * 4 + i, 0.6, { arms: false }); else { legPose(P, 0, -0.45 - 0.35 * thrust, 0.3); legPose(P, 1, 0.42, 0.2); P.root.position.y -= 0.05; }
        const win = fled > 1.0 && i < 3 ? ease(clamp01((fled - 1.0) / 0.25)) : 0; reach(P, 'r', V(lerp(lerp(0.4, 0.12, thrust), 0.42, win), lerp(lerp(1.55, 1.38, thrust), 1.95 + 0.06 * Math.sin(t * 9 + i), win), lerp(lerp(0.3, 0.62, thrust), 0.1, win))); reach(P, 'l', V(-0.38, lerp(1.1 + 0.35 * flinch, 1.9, i === 0 ? win : 0), 0.32));
        /* the torch: up and ahead, thrust forward at the wolf */ { P.root.updateWorldMatrix(true, true); const q = P.r.hand.getWorldQuaternion(QA).invert(), fwd = Math.max(0, thrust * (i ? 0.7 : 1.15)) * (1 - win); d.held.quaternion.copy(q).multiply(P.root.getWorldQuaternion(QB)).multiply(QA.setFromUnitVectors(UP, p.set(0, 1 - 0.8 * Math.min(1, fwd), 0.25 + fwd).normalize())); }
        d.held.updateWorldMatrix(false, true); d.tip.getWorldPosition(p); fire.put(i, p, t, i ? 1.25 : 1.35 + 0.8 * thrust); if (i === 0) hit.copy(p);
      });
      fire.end(); S.burst(0, hit, since); S.end();
      at(-0.9, 2.1, 2.9, torchLight.position); torchLight.position.addScaledVector(tan, fled > 0 ? Math.min(2, fled * 1.4) : 0); torchLight.intensity = 7 * (1 + 0.1 * Math.sin(t * 17)) + (since > 0 && since < 0.3 ? 14 * (1 - since / 0.3) : 0);
      at(3.4, 1.8, 3.4, cold.position);
      for (const l of labels) l.pos.copy(l.P.root.position).setY(l.P.root.position.y + 2.4);
    },
  };
}
