// More everyday shots (see ambient.js): a shepherd with the flock on the open grass, and washing day at the
// river. Same interface as the story scenes: { group, labels, banner, focus, cam(u), update(t, t0, t1) }.
import * as THREE from 'three';
import { JOBS } from '../../sim/tiers.js';
import { heightAt, RIVER_HALF_WIDTH, WATER_LEVEL } from '../../sim/world.js';
import { rand01 } from '../../sim/prng.js';
import { boxGeo, cylGeo } from './kit.js';
import { sheep } from './beasts.js';
import { person } from './stories/common.js';
import { reach } from './stories/masterpiece.js';

/** A shepherd with a crook watches the flock grazing on the open grass beyond the fields. */
export function buildPasture({ w, M, seed, hero }) {
  // open grass just east of the farthest field lots (the lots themselves are bare earth)
  const far = [...w.fields].sort((a, b) => b.z * -1 - a.z * -1 || b.x - a.x).slice(0, 6).sort((a, b) => b.x - a.x)[0];
  if (!far) return null;
  const y = (x, z) => heightAt(w, x, z) + 0.02;
  const C = new THREE.Vector3(far.x + far.hw + 14, 0, far.z);
  C.y = y(C.x, C.z);
  const group = new THREE.Group();
  group.visible = false;
  const flock = Array.from({ length: 13 }, (_, i) => {
    const s = sheep(M);
    const a = rand01(seed, 'sheep-a', i) * Math.PI * 2, r = 1.2 + rand01(seed, 'sheep-r', i) * 4.2;
    group.add(s.g);
    return { ...s, x: C.x + Math.cos(a) * r, z: C.z + Math.sin(a) * r * 0.7, yaw: rand01(seed, 'sheep-y', i) * Math.PI * 2, ph: rand01(seed, 'sheep-p', i) * 10 };
  });
  const P = person(M, hero ? JOBS[hero.job]?.color || '#7a6a55' : '#7a6a55');
  const crook = new THREE.Group();
  crook.add(new THREE.Mesh(cylGeo(0.025, 0.025, 1.9, 6).translate(0, 0.35, 0.08), M.woodDark));
  crook.add(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 5, 10, Math.PI * 1.2).rotateY(Math.PI / 2).translate(0, 1.38, 0.18), M.woodDark));
  P.r.hand.add(crook);
  group.add(P.root);
  const at = new THREE.Vector3(C.x - 3.2, 0, C.z - 1.2);
  at.y = y(at.x, at.z);
  P.root.position.copy(at);
  P.root.rotation.y = Math.atan2(C.x - at.x, C.z - at.z);
  const labels = hero ? [{ pos: at.clone().setY(at.y + 2.4), title: hero.name, sub: 'Shepherd' }] : [];
  const focus = at.clone().add(new THREE.Vector3(0.75, 1.0, 0.45)); // (2026-12-24: on the shepherd's face, the flock before the crook; he was seen from behind)
  return {
    group,
    labels,
    banner: 'The flock at pasture',
    focus,
    cam(u) {
      const a = 1.25 - 0.45 * u;
      return { pos: focus.clone().add(new THREE.Vector3(Math.cos(a) * 7.2, 1.5, Math.sin(a) * 7.2)), look: focus };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      // the sheep amble a few steps, stop and graze; the shepherd leans on the crook and looks around
      for (const s of flock) {
        const c = (t + s.ph) / 4, k = c - Math.floor(c), walking = k < 0.3;
        const step = Math.floor(c) * 0.5 + (walking ? k / 0.3 : 1) * 0.5;
        const x = s.x + Math.sin(s.yaw) * step, z = s.z + Math.cos(s.yaw) * step;
        s.g.position.set(x, y(x, z), z);
        s.g.rotation.y = s.yaw;
        s.head.rotation.x = walking ? 0 : 0.7 + 0.1 * Math.sin(t * 3 + s.ph);
        s.g.position.y += walking ? 0.02 * Math.abs(Math.sin(t * 12)) : 0;
      }
      P.legs[0].rotation.x = P.legs[1].rotation.x = 0;
      P.r.g.rotation.set(-0.45, 0, -0.1);
      P.l.g.rotation.set(-0.5, 0, 0.35);
      P.body.rotation.set(0.05, 0.35 * Math.sin(t * 0.6), 0);
    },
  };
}

/**
 * Washing day at the river: villagers bent over tubs scrubbing linen on the bank, another hanging it on a
 * line between two poles, a basket of washing. On the castle's side of the river, nearest the castle.
 */
export function buildLaundry({ w, M, hero }) {
  let bi = 0, bd = Infinity;
  w.riverPts.forEach((p, i) => { const d = Math.hypot(p[0], p[1]); if (d < bd) { bd = d; bi = i; } });
  const p = w.riverPts[bi], q = w.riverPts[Math.min(w.riverPts.length - 1, bi + 1)];
  const along = new THREE.Vector3(q[0] - p[0], 0, q[1] - p[1]).normalize();
  const toLand = new THREE.Vector3(-along.z, 0, along.x);
  if (toLand.x * -p[0] + toLand.z * -p[1] < 0) toLand.negate();
  // the first dry ground beyond the water's edge (the water surface reaches under the low bank)
  const o = new THREE.Vector3();
  for (let d = RIVER_HALF_WIDTH * 0.6; d < RIVER_HALF_WIDTH + 40; d += 0.4) {
    o.set(p[0], 0, p[1]).addScaledVector(toLand, d);
    o.y = heightAt(w, o.x, o.z);
    if (o.y > WATER_LEVEL + 0.2) break;
  }
  const frame = new THREE.Group(); // +z toward the river, x along the bank
  frame.position.copy(o).addScaledVector(toLand, 1.2);
  frame.rotation.y = Math.atan2(-toLand.x, -toLand.z);
  frame.updateMatrixWorld(true);
  const ground = (x, z) => { const v = frame.localToWorld(new THREE.Vector3(x, 0, z)); v.y = heightAt(w, v.x, v.z) + 0.02; return v; };
  const group = new THREE.Group();
  group.visible = false;
  const put = (mesh, x, z, dy = 0) => { mesh.position.copy(ground(x, z)); mesh.position.y += dy; mesh.rotation.y = frame.rotation.y; mesh.castShadow = true; group.add(mesh); return mesh; };
  // two tubs with suds, a basket, the washing line with linen
  for (const x of [-1.3, 0.9]) {
    // (level with the one who washes: the bank falls to the river, and the tub stood too low for the hands)
    const up = ground(x, -0.05).y - ground(x, 0.5).y;
    put(new THREE.Mesh(cylGeo(0.42, 0.36, 0.42 + Math.max(0, up), 14), M.wood), x, 0.5, 0.21 + up / 2);
    put(new THREE.Mesh(cylGeo(0.4, 0.4, 0.05, 14), M.clothIvory), x, 0.5, 0.4 + up);
  }
  put(new THREE.Mesh(cylGeo(0.32, 0.26, 0.32, 10), M.wood), 2.3, -0.8, 0.16);
  put(new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8).scale(1, 0.5, 1), M.clothIvory), 2.3, -0.8, 0.33);
  const L0 = -2.9, L1 = 0.82, LZ = -2.2; // (its near post stood in front of the one at the first tub: the critic, 2026-12-24)
  for (const x of [L0, L1]) put(new THREE.Mesh(cylGeo(0.04, 0.05, 1.9, 6), M.woodDark), x, LZ, 0.95);
  const a = ground(L0, LZ), b = ground(L1, LZ);
  a.y += 1.8; b.y += 1.8;
  const rope = new THREE.Mesh(cylGeo(0.012, 0.012, a.distanceTo(b), 6), M.clothIvory); // (a line one pixel wide was not seen)
  rope.position.copy(a).lerp(b, 0.5); rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); group.add(rope);
  const sheets = ['#f1ece0', '#b5476b', '#e9e3d2', '#3f6b8a', '#e3b23c'].map((c, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.75).translate(0, -0.37, 0), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.9 }));
    // (a gap in the line between the camera and the one hanging it: owner 2026-12-16, a sheet hung over her face)
    m.position.copy(a).lerp(b, [0.05, 0.18, 0.31, 0.44, 0.56][i]);
    m.rotation.y = frame.rotation.y;
    m.castShadow = true;
    group.add(m);
    return m;
  });
  // two bend over the tubs, scrubbing; the third hangs the washing (the named villager scrubs at the first tub)
  const washers = [hero ? JOBS[hero.job]?.color || '#8a7a5c' : '#9b5a3c', '#5f7a8a', '#7a5b7d'].map((c, i) => {
    const P = person(M, c);
    P.root.position.copy(i < 2 ? ground([-1.3, 0.9][i], -0.05) : ground(-0.6, LZ + 0.45));
    P.root.rotation.y = frame.rotation.y + (i < 2 ? 0 : Math.PI);
    if (i < 2) { // (2026-12-25, the critic: hands that never reach the water) the linen between the two hands, the drops that fall from it, the suds
      const wash = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; P.root.add(o); return o; };
      P.linen = wash(new THREE.PlaneGeometry(0.5, 0.42, 6, 4).translate(0, -0.19, 0), new THREE.MeshStandardMaterial({ color: i ? '#c9545f' : '#f7f3ea', side: THREE.DoubleSide, roughness: 0.9 })); P.rope = wash(cylGeo(0.055, 0.055, 0.46, 10).rotateZ(Math.PI / 2), P.linen.material);
      P.drops = Array.from({ length: 8 }, () => wash(new THREE.SphereGeometry(0.016, 6, 5), new THREE.MeshStandardMaterial({ color: '#bfe3f5', roughness: 0.2 })));
      P.suds = Array.from({ length: 12 }, (_, k) => { const m = wash(new THREE.SphereGeometry(0.05 + 0.03 * (k % 3), 9, 7), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 })); m.home = [0.33 * Math.sin(k * 2.4) * (0.5 + 0.5 * (k % 2)), 0.44, 0.55 + 0.33 * Math.cos(k * 2.4) * (0.5 + 0.5 * (k % 2))]; return m; });
    }
    group.add(P.root);
    return P;
  });
  const sunny = new THREE.PointLight('#fff0d8', 30, 12, 1.5); sunny.position.copy(ground(0.2, 2.6)).setY(ground(0, 0).y + 2.4); group.add(sunny); // (the sun stands behind them: light on the faces)
  const labels = hero ? [{ pos: washers[0].root.position.clone().setY(washers[0].root.position.y + 2.2), title: hero.name, sub: 'Washing day' }] : [];
  const focus = ground(-1.05, -0.05).add(new THREE.Vector3(0, 1.0, 0));
  return {
    fill: sunny,
    group,
    labels,
    banner: 'Washing day',
    focus,
    cam(u) {
      // from along the bank, the river on one side and the washing line on the other
      // (2026-12-25: over the water, near, their faces and the tubs; before from behind, the washers tiny)
      const pos = frame.localToWorld(new THREE.Vector3(0.75 - 0.7 * u, 0, 4.3 - 0.5 * u));
      pos.y = focus.y + 0.75;
      return { pos, look: focus };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      washers.forEach((P, i) => {
        P.legs[0].rotation.x = P.legs[1].rotation.x = 0;
        if (i < 2) {
          // scrubbed up and down in the suds, then pulled out and wrung, the water running out of it
          const c = t / 3.2 + i * 0.5, u = c - Math.floor(c), sm = (a, b) => { const x = Math.min(1, Math.max(0, (u - a) / (b - a))); return x * x * (3 - 2 * x); };
          const out = sm(0.45, 0.58) * (1 - sm(0.92, 1)), wring = sm(0.64, 0.7) * (1 - sm(0.88, 0.93)), s = Math.sin(t * 9), y = 0.5 + 0.09 * s * (1 - out) + 0.62 * out, z = 0.52 + 0.04 * s * (1 - out) - 0.04 * out;
          P.body.rotation.set(0.72 - 0.52 * out + 0.05 * s * (1 - out), 0, 0); P.root.updateWorldMatrix(true, false);
          const tw = 0.07 * Math.sin(t * 7) * wring; reach(P, 'r', new THREE.Vector3(0.23, y + tw, z)); reach(P, 'l', new THREE.Vector3(-0.23, y - tw, z));
          P.linen.visible = wring < 0.5; P.linen.position.set(0, y, z); P.linen.scale.y = 0.25 + 0.75 * out; P.linen.rotation.x = 0.08 * Math.sin(t * 5); P.rope.visible = !P.linen.visible; P.rope.position.set(0, y, z); P.rope.rotation.set(t * 6 * wring, 0, 0.3 * tw);
          P.drops.forEach((m, k) => { const q = (((t * 2.1 + k / 8) % 1) + 1) % 1; m.visible = out > 0.6; m.position.set(0.17 * Math.sin(k * 2.6), y - 0.08 - (y - 0.5) * q * q, z); });
          P.suds.forEach((m, k) => { m.position.set(m.home[0], m.home[1] + 0.03 * Math.sin(t * 9 + k * 1.7) * (1 - out), m.home[2]); });
        } else {
          const s = Math.sin(t * 1.6);
          P.body.rotation.set(-0.05, 0, 0);
          P.r.g.rotation.set(-2.6 + 0.2 * s, 0, -0.15); P.l.g.rotation.set(-2.4 - 0.2 * s, 0, 0.15);
        }
      });
      sheets.forEach((m, i) => { m.rotation.x = 0.12 + 0.1 * Math.sin(t * 2.3 + i * 1.1); }); // flapping in the breeze
    },
  };
}
