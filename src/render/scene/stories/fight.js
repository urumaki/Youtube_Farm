// Armed fights for the stories (the owner and the critic, 2026-12-24: battles in which nobody struck a blow): a weapon that points where
// it is told, two people who trade blows that meet, the sparks where they do. Lengths in metres, a person's own frame (+z ahead).
import * as THREE from 'three';
import { toolGeo } from '../work.js';
import { rand01 } from '../../../sim/prng.js';
import { legPose, clamp01, ease } from './common.js';
import { reach } from './masterpiece.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a));
const steel = new THREE.MeshStandardMaterial({ color: '#d3dbe2', metalness: 0.35, roughness: 0.3, emissive: '#6a757e', emissiveIntensity: 0.55 });

/** Takes the spear and shield off somebody's back: they are in his hands now, or not needed. */
export function bareBack(P) { for (const g of P.body.children) if (g.isGroup && g.position.z < -0.2) g.visible = false; return P; }

/** A sword or a club in the hand `side`; the returned aim(x, y, z) points it that way in the person's own frame (the arm posed first). */
export function weapon(M, P, kind = 'sword', side = 'r') {
  const g = new THREE.Group(), q = new THREE.Quaternion(), p = new THREE.Quaternion();
  if (kind === 'club') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.035, 0.95, 9).translate(0, 0.32, 0), M.wood); c.castShadow = true; g.add(c); }
  else { const t = toolGeo('sword', M); t.traverse((o) => { if (o.isMesh && o.material === M.iron) { o.material = steel; o.scale.set(1.5, 1, 1); } }); t.position.z = -0.1; g.add(t); }
  P[side].hand.add(g);
  const aim = (x, y, z) => { P.root.updateWorldMatrix(true, true); P[side].hand.getWorldQuaternion(q).invert(); g.quaternion.copy(q).multiply(P.root.getWorldQuaternion(p)).multiply(q.setFromUnitVectors(UP, V(x, y, z).normalize())); };
  aim.g = g; return aim;
}

/** Feet apart, the left one ahead; `give` bends the knees back under a blow. */
export function stance(P, give = 0, t = 0) { legPose(P, 0, -0.42 - 0.2 * give, 0.25 + 0.2 * give); legPose(P, 1, 0.38 + 0.15 * give, 0.2); P.root.position.y -= 0.045 + 0.03 * give + 0.012 * Math.sin(t * 7); }

const BEAT = 0.5; // (the part of a stroke at which the weapons meet)
/**
 * One stroke of `A` against `B`, both already standing face to face about 1.5 m apart. `f` 0..1 through the stroke; `a`, `b`: their aims.
 * Returns how far B gives way (0..1), to be added to where they stand.
 */
export function blow(A, B, a, b, f, k = 0) {
  const up = ease(span(f, 0, 0.3)), down = ease(span(f, 0.36, BEAT)), back = ease(span(f, 0.68, 1)), high = up * (1 - down), hit = f >= BEAT ? Math.exp(-(f - BEAT) * 9) : 0, side = k % 2 ? -1 : 1;
  A.body.rotation.set(-0.14 * high + 0.26 * down * (1 - back), side * (0.45 * high - 0.25 * down * (1 - back)), 0);
  const rest = 1 - Math.max(high, down * (1 - back)), g = down * (1 - back);
  reach(A, 'r', V(0.3 * rest + side * 0.42 * high + 0.08 * g, 1.12 * rest + 1.86 * high + 1.22 * g, 0.38 * rest - 0.02 * high + 0.55 * g)); reach(A, 'l', V(-0.34, 1.05 + 0.25 * high, 0.3 - 0.2 * high));
  a(side * 0.35 * high, 0.75 * rest + 0.75 * high + 0.42 * g, 0.65 * rest - 0.55 * high + 1.0 * g);
  const guard = ease(span(f, 0.22, 0.44)) * (1 - ease(span(f, 0.72, 0.95)));
  B.body.rotation.set(0.08 - 0.3 * hit, 0, 0);
  reach(B, 'r', V(lerp(0.32, 0.3, guard), lerp(1.08, 1.42, guard) - 0.1 * hit, lerp(0.36, 0.48, guard) - 0.1 * hit)); reach(B, 'l', V(-0.32, lerp(1.0, 1.2, guard), 0.32));
  b(lerp(0.1, -1, guard), lerp(0.8, 0.42 - 0.15 * hit, guard), lerp(0.6, 0.12, guard));
  return hit;
}
export const metAt = (f) => (f >= BEAT ? f - BEAT : -1);

/** Sparks that fly off where two weapons meet: burst(slot, place, age in seconds); call end() once a frame. */
export function sparks(group, slots, per = 16, big = 0.16) {
  const n = slots * per, m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.13, 0.018), new THREE.MeshBasicMaterial({ color: '#ffdf8c' }), n), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), d = V(0, 0, 0), s = V(0, 0, 0), p = V(0, 0, 0);
  const flash = Array.from({ length: slots }, () => { const f = new THREE.Mesh(new THREE.OctahedronGeometry(big, 0).scale(1, 1.7, 1), new THREE.MeshBasicMaterial({ color: '#fff3c4' })); f.visible = false; group.add(f); return f; });
  m.frustumCulled = false; group.add(m);
  return {
    burst(slot, at, age) {
      const on = age >= 0 && age < 0.42; flash[slot].visible = age >= 0 && age < 0.09; if (flash[slot].visible) { flash[slot].position.copy(at); flash[slot].scale.setScalar(1 - age * 7); flash[slot].rotation.z = 0.6; }
      for (let i = 0; i < per; i++) {
        const a = i * 2.4, e = rand01(3, 'spark', slot, i), v = 1.4 + 2.4 * rand01(4, 'spark', slot, i); d.set(Math.cos(a) * (0.4 + e), 0.4 + 0.9 * e, Math.sin(a) * (0.4 + e)).normalize().multiplyScalar(v); p.copy(at).addScaledVector(d, age); p.y -= 5 * age * age; d.y -= 10 * age;
        m.setMatrixAt(slot * per + i, mt.compose(p, q.setFromUnitVectors(UP, d.normalize()), s.setScalar(on ? 1 - age / 0.42 : 0)));
      }
    },
    end() { m.instanceMatrix.needsUpdate = true; },
  };
}
