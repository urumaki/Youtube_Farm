// A thunderstorm over the market square: heavy rain, two lightning strikes that light up the town, and
// villagers running for cover with their arms over their heads.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { person, stride, legPose, stage, castTag, clamp01, ease, castPerson } from './common.js';

const FOLK = ['#5f6f7a', '#8a6d4f', '#6f7d4a', '#7a5b7d', '#9b5a3c'];
export const FLASHES = [0.3, 0.72]; // when the lightning strikes, as a fraction of the shot
const RAIN = 1800;

export function bolt(seed, k) {
  // a jagged line of thin boxes from the clouds down to the horizon
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#f4f7ff', fog: false });
  let x = 0, y = 70;
  while (y > 6) {
    const nx = x + (rand01(seed, 'bolt', k, y) - 0.5) * 9, ny = y - 6 - rand01(seed, 'bolty', k, y) * 5;
    const len = Math.hypot(nx - x, ny - y);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.5, len, 0.5), mat);
    seg.position.set((x + nx) / 2, (y + ny) / 2, 0);
    seg.rotation.z = Math.atan2(-(nx - x), ny - y);
    g.add(seg);
    x = nx; y = ny;
  }
  g.visible = false;
  return g;
}

const lerp = THREE.MathUtils.lerp;

export function buildStorm({ story, M, buildings, seed }) {
  const st = stage(buildings);
  if (!st) return null;
  const { group } = st;
  group.visible = false;
  // rain streaks in a box around the square
  const pos = new Float32Array(RAIN * 6);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#dfe7f1', transparent: true, opacity: 0.8 }));
  rain.frustumCulled = false;
  group.add(rain);
  const bolts = FLASHES.map((_, k) => { const b = bolt(seed, k); b.position.set(-18 + 34 * k, 0, 55 + 10 * k); group.add(b); return b; });
  const flash = new THREE.HemisphereLight('#dfe8ff', '#404650', 0);
  group.add(flash);
  // villagers running across the square for the shelter of the stalls
  const cast = story.cast || [];
  const runners = Array.from({ length: Math.max(9, cast.length + 5) }, (_, i) => {
    const c = cast[i] || null;
    const P = castPerson(M, c ? JOBS[c.job]?.color || FOLK[0] : FOLK[i % FOLK.length], c);
    group.add(P.root);
    const dir = i % 2 ? 1 : -1;
    return { P, c, dir, z: i === 0 ? -3.2 : i < 5 ? -1.9 + i * 1.1 : 3.4 + (i - 5) * 0.9, x0: dir * (i === 0 ? -5 : -9 + 18 * ((i * 0.382 + 0.2 * rand01(seed, 'rx', i)) % 1)), speed: 3.6 + rand01(seed, 'rs', i) * 1.2 };
  });
  const labels = runners.filter((r) => r.c).map((r) => ({ r, ...castTag(r.c) }));
  // the splash of the one who slips, in front of the camera (the critic, 2026-12-24: the square was empty)
  const water = new THREE.MeshStandardMaterial({ color: '#b9d3e0', roughness: 0.2, transparent: true, opacity: 0.75 }), drops = Array.from({ length: 40 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03 + 0.03 * rand01(seed, 'dr', i), 6, 5), water); m.visible = false; group.add(m); return m; });
  const SLIP = 0.3, UP = 0.68, tmp = new THREE.Vector3();
  // he runs with the others, his feet go from under him, he slides on his seat through a puddle, looks up at the sky, and off again
  function slips(R, u, T, D) {
    const { P, dir } = R, run = Math.min(u, SLIP) / SLIP, s = clamp01((u - SLIP) * D / 0.8), down = clamp01((u - SLIP) * D / 0.3) ** 2 * (1 - ease(clamp01((u - UP) / 0.08))), off = Math.max(0, u - UP - 0.08);
    P.root.position.set(dir * (-5 + 4.4 * run + 1.5 * (1 - (1 - s) ** 2) + 26 * off), -0.62 * down, R.z);
    P.root.rotation.y = dir * lerp(Math.PI / 2, 2.5, down); // (toward the camera as he sits)
    const go = u < SLIP || off > 0;
    stride(P, T * 14, go ? 0.8 : 0, { arms: false });
    if (!go) { legPose(P, 0, -1.45 * down, 0.3 * down); legPose(P, 1, -1.3 * down, 0.45 * down); }
    P.body.rotation.x = go ? 0.25 : -0.25 * down;
    const w = 0.4 * Math.sin(T * 26) * (1 - s);
    P.r.g.rotation.set(go ? -2.7 : -2.2 * (1 - s) + 0.5 * s + w, 0, go ? -0.5 : -0.8); P.l.g.rotation.set(go ? -2.7 : -2.2 * (1 - s) + 0.5 * s - w, 0, go ? 0.5 : 0.8);
    drops.forEach((m, i) => { const q = (u - SLIP) * D - 0.22 - 0.012 * i, a = i * 2.4, r = 0.3 + 1.5 * q * (0.6 + rand01(seed, 'dv', i)); m.visible = q > 0 && q < 0.7; m.position.set(P.root.position.x + r * Math.cos(a), Math.max(0.03, 0.1 + 2.6 * q * (0.6 + rand01(seed, 'dy', i)) - 4.9 * q * q), R.z + r * Math.sin(a)); });
  }
  return {
    group,
    labels,
    banner: 'Storm over the kingdom!',
    phase: 0.6,
    focus: st.toWorld(0, 1.2, 0),
    cam(u) {
      // inside the square between the two rows of stalls (no lamp posts in front of the lens)
      return { pos: st.toWorld(-1.2 + 2.2 * u, 2.2, -8.6), look: st.toWorld(-0.2 + 0.8 * u, 1.35, 2) };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      flash.visible = group.visible;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0));
      for (let i = 0; i < RAIN; i++) {
        const r = (q) => rand01(seed, 'rain', i, q);
        const x = (r(0) - 0.5) * 44, z = (r(1) - 0.5) * 36 - 4, y = 22 - ((r(2) * 22 + t * 19) % 22);
        pos.set([x, y, z, x - 0.35, y + 1.4, z], i * 6);
      }
      geo.attributes.position.needsUpdate = true;
      // lightning: a bright flash that fades in a quarter second, the bolt visible for a moment
      let f = 0;
      FLASHES.forEach((at, k) => {
        const dt = (u - at) * (t1 - t0);
        const on = dt >= 0 && dt < 0.25;
        bolts[k].visible = dt >= 0 && dt < 0.12;
        if (on) f = Math.max(f, (1 - dt / 0.25) * (dt < 0.05 || dt > 0.08 ? 1 : 0.5)); // a double flicker
      });
      flash.intensity = 1.1 + 16 * f;
      runners.forEach((R, i) => {
        if (i === 0) { slips(R, u, t - t0, t1 - t0); return; }
        let x = R.x0 + R.dir * R.speed * (t - t0);
        x = R.dir * ((((x * R.dir + 9) % 18) + 18) % 18 - 9); // (once off the square, another comes in)
        R.P.root.position.set(x, 0, R.z);
        R.P.root.rotation.y = R.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        stride(R.P, (t - t0) * R.speed * 3 + i, 0.75, { arms: false });
        R.P.r.g.rotation.set(-2.7, 0, -0.5); // arms over the head against the rain
        R.P.l.g.rotation.set(-2.7, 0, 0.5);
        R.P.body.rotation.x = 0.25;
      });
      labels.forEach((lb, k) => lb.pos.copy(tmp.copy(lb.r.P.root.position).setY(2.3 + (k % 2) * 0.45)).applyMatrix4(group.matrix));
    },
  };
}
