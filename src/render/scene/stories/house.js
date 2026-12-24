// Stories at one house: a fire put out by a bucket chain of neighbours (nobody gets hurt), and the next
// day the carpenters rebuilding it. House-local frame: x along the street, z toward the croft (the front
// door faces -z), y up from the house's floor.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { FLOOR_H } from '../houseKit.js';
import { toolGeo, roundDot } from '../work.js';
import { person, flameMaterial, flicker, castTag, clamp01, castPerson } from './common.js';

const NEIGHBOURS = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d', '#7b6a43'];

export function houseStage(houses, id) {
  const sh = houses.shapes.get(id);
  if (!sh) return null;
  const group = new THREE.Group();
  group.matrixAutoUpdate = false;
  group.matrix.copy(sh.matrix);
  const toWorld = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(sh.matrix);
  const wallH = sh.floors * FLOOR_H;
  return { sh, group, toWorld, W: sh.W, D: sh.D, wallH, roofH: sh.D * 0.5 };
}

/**
 * Down the street in front of the house, at first-floor height, looking along the front at the people and up at the roof.
 * (Owner 2026-10-25: from high over the roofs across the street, the house opposite hid the bucket chain and the
 * carpenters with their name tags; inside the walls the houses stand in rows.)
 */
function streetCam(st, u) {
  return { pos: st.toWorld(st.W / 2 + 6 - 3 * u, st.wallH + 5, -st.D / 2 - 3.8), look: st.toWorld(-1, st.wallH * 0.4, -st.D / 2 - 0.6) };
}

function particles(n, color, size, opacity) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map: roundDot(), transparent: true, opacity, depthWrite: false }));
  pts.frustumCulled = false;
  return pts;
}

/** story.raging (the night raid, raid.js): the fire never goes out and the house's owner is named on the door (story.door). */
export function buildFire({ story, M, houses, seed, roofs = [] }) {
  const st = houseStage(houses, story.house);
  if (!st) return null;
  const { group, W, D, wallH, roofH } = st;
  group.visible = false;
  // flames on the front slope of the roof and in two windows; the roof surface is found by casting a ray
  // down onto the town's houses (roof shapes vary)
  houses.group.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(), top = wallH + roofH + 1.6;
  const roofAt = (x, z) => {
    ray.set(st.toWorld(x, 40, z), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObjects([houses.group, ...roofs], true).find((h) => h.point.y - st.sh.base < top); // (nothing that floats over the house)
    return hit ? hit.point.y - st.sh.base - 0.25 : wallH + roofH * (1 - Math.abs(z) / (D / 2));
  };
  const roofY = roofAt(0, 0);
  const spots = [[-W * 0.25, roofAt(-W * 0.25, -D * 0.15), -D * 0.15, 2.0], [W * 0.12, roofAt(W * 0.12, -D * 0.05), -D * 0.05, 2.4], [W * 0.33, roofAt(W * 0.33, -D * 0.25), -D * 0.25, 1.7],
    [-W * 0.25, 1.5, -D / 2 - 0.05, 0.6], [W * 0.22, 1.5, -D / 2 - 0.05, 0.55],
    [-W * 0.3, wallH - 1.3, -D / 2 - 0.5, 0.95], [W * 0.02, wallH - 1.2, -D / 2 - 0.5, 1.15], [W * 0.32, wallH - 1.35, -D / 2 - 0.5, 0.85]];
  // (the critic and the owner, 2026-12-24: flat cones on the wall, no smoke, the water a few dots on the plaster, a house as new afterwards)
  const wallAt = (x, y) => { // the front of the house at this place, in the house's own z
    const from = st.toWorld(x, y, -D / 2 - 4); ray.set(from, st.toWorld(x, y, 0).sub(from).normalize());
    const hit = ray.intersectObject(houses.group, true)[0]; return hit && hit.distance < 4.6 ? -D / 2 - 4 + hit.distance : -D / 2;
  };
  const tongue = (r, h) => { const g = new THREE.LatheGeometry([[0, 0], [0.7, 0.06], [1, 0.2], [0.86, 0.4], [0.52, 0.64], [0.2, 0.86], [0, 1]].map(([x, y]) => new THREE.Vector2(x * r, y * h)), 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.22 * h * (p.getY(i) / h) ** 2); return g; };
  const flames = [], mats = ['#ff5a14', '#ffa53a', '#ffe9a0'].map((c) => flameMaterial(c));
  spots.forEach(([x, y, z, s], i) => {
    const front = i > 2, zz = front ? wallAt(x, y + 0.3) - 0.08 : z;
    for (let k = 0; k < 7; k++) {
      const m = k < 3 ? 0 : k < 5 ? 1 : 2, dx = (((k * 0.37 + i * 0.21) % 1) - 0.5) * 0.95 * s * (1 - 0.25 * m), h = s * [1.5, 1.05, 0.62][m] * (0.75 + 0.5 * rand01(seed, 'fl', i, k));
      const f = new THREE.Mesh(tongue(0.27 * s * (1 - 0.22 * m), h), mats[m]);
      f.position.set(x + dx, y, zz - 0.05 * m); f.rotation.y = k % 2 ? Math.PI : 0;
      f.userData = { k: i * 3 + k, base: s, spot: i };
      group.add(f);
      flames.push(f);
    }
  });
  // soot over each window, smoke out of it, steam where the water strikes
  const burning = spots.map((q, i) => i).filter((i) => i > 2); // (the windows, in the order they are put out)
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 96; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 66, 4, 32, 60, 34); gr.addColorStop(0, 'rgba(12,9,7,1)'); gr.addColorStop(0.6, 'rgba(16,12,9,0.88)'); gr.addColorStop(1, 'rgba(20,15,12,0)'); cx.setTransform(1, 0, 0, 1.0, 0, 0); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 96);
  const sootMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false });
  const soot = burning.map((i) => { const [x, y, , s] = spots[i], m = new THREE.Mesh(new THREE.PlaneGeometry(2.1 * s, 3.4 * s), sootMat); m.rotation.y = Math.PI; m.position.set(x, y + 1.35 * s, wallAt(x, y + 1.5 * s) - 0.09); group.add(m); return m; });
  // smoke and steam: soft discs turned to the camera (balls read as bubbles)
  const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 64; const c2 = cv2.getContext('2d'), g2 = c2.createRadialGradient(32, 32, 2, 32, 32, 31); g2.addColorStop(0, 'rgba(255,255,255,0.85)'); g2.addColorStop(0.5, 'rgba(255,255,255,0.42)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); c2.fillStyle = g2; c2.fillRect(0, 0, 64, 64);
  const soft = new THREE.CanvasTexture(cv2), eye = story.raging ? new THREE.Vector3(W / 2 + 5, wallH + 5, -D / 2 - 3.8) : new THREE.Vector3(-W * 0.15 - 4.2, 2, -D / 2 - 4.5);
  const face = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), eye.sub(new THREE.Vector3(0, wallH * 0.7, -D / 2)).normalize());
  const cloud = (n, color, opacity) => { // (each disc with its own strength: `fade`)
    const g = new THREE.PlaneGeometry(2, 2), fade = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), mat = new THREE.MeshBasicMaterial({ color, map: soft, transparent: true, opacity, depthWrite: false }); g.setAttribute('fade', fade);
    mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float fade; varying float vFade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vFade;'); };
    const m = new THREE.InstancedMesh(g, mat, n); m.userData.fade = fade; m.frustumCulled = false; group.add(m); return m;
  };
  const NS = 14, NJ = 150, fumes = cloud(NS * burning.length, '#2a2522', 0.8), steam = cloud(30, '#f2f5f6', 0.8);
  const jet = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#b9def0', roughness: 0.08, emissive: '#4f8cab', emissiveIntensity: 0.4, transparent: true, opacity: 0.62 }), NJ * 2); jet.frustumCulled = false; group.add(jet);
  const im = new THREE.Matrix4(), iq = new THREE.Quaternion(), iv = new THREE.Vector3(), ip = new THREE.Vector3(), idir = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), put = (mesh, i, x, y, z, k, a) => { mesh.setMatrixAt(i, im.compose(ip.set(x, y, z), face, iv.set(k, k, k))); mesh.userData.fade.setX(i, a); };
  const glow = new THREE.PointLight('#ff7a2a', 90, 26, 2);
  glow.position.set(0, wallH * 0.75, -D / 2 - 2.2);
  group.add(glow);
  // smoke over the roof, dark while it burns and pale when the fire is out
  const smoke = particles(140, '#3a3633', 1.5, 0.4);
  group.add(smoke);
  // the bucket chain: from a trough along the street to the front of the house
  const lineZ = -D / 2 - 2.6, x0 = W / 2 + 3.2;
  const trough = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 0.9).translate(0, 0.3, 0), M.wood);
  trough.position.set(x0 + 1.3, 0, lineZ);
  group.add(trough);
  const water = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.7), new THREE.MeshStandardMaterial({ color: '#46707f', roughness: 0.15 }));
  water.position.set(x0 + 1.3, 0.55, lineZ);
  group.add(water);
  const cast = story.cast || [];
  // the named neighbours passing buckets along the chain (owner 2026-10-25), from the trough end
  const chainCast = story.chain || [];
  const passerOf = (i) => chainCast[5 - i] || null;
  const chain = Array.from({ length: 6 }, (_, i) => {
    const c = i < cast.length ? cast[i] : null;
    const n = c || passerOf(i);
    const P = castPerson(M, n ? JOBS[n.job]?.color || '#7a6a55' : NEIGHBOURS[i], n);
    // the heroes throw the water, at the house end of the line
    const x = c ? -W * 0.15 + i * 1.6 : x0 - (5 - i) * 1.0;
    P.root.position.set(x, 0, c ? lineZ + 0.9 : lineZ);
    P.root.rotation.y = c ? 0 : Math.PI / 2; // throwers face the house (+z), the chain faces along the street
    group.add(P.root);
    return { P, c, x, n };
  });
  const throwers = chain.filter((m) => m.c);
  if (!throwers.length) { // no named villagers: the first two neighbours throw
    chain.slice(0, 2).forEach((m, i) => { m.x = -W * 0.15 + i * 1.6; m.P.root.position.set(m.x, 0, lineZ + 0.9); m.P.root.rotation.y = 0; throwers.push(m); });
  }
  const passers = chain.filter((m) => !throwers.includes(m));
  for (const m of [...throwers, ...passers]) m.P.r.hand.add(toolGeo('bucket', M));
  const labels = throwers.filter((m) => m.c).map((m) => ({ m, ...castTag(m.c, 'Hero of the day') }));
  for (const m of chain) if (!m.c && m.n && !throwers.includes(m)) labels.push({ m, ...castTag(m.n) });
  const door = story.door && { ...castTag(story.door, 'Their home'), at: new THREE.Vector3(0, 2.7, -D / 2 - 0.15) };
  if (door) labels.unshift(door);
  const tmp = new THREE.Vector3();
  return {
    group,
    labels,
    banner: story.raging ? null : 'Fire!',
    focus: st.toWorld(0, wallH, 0),
    // from the street, near the ones who throw: the chain behind them, the burning front above (2026-12-24: from the roofs no flame was seen)
    cam: (u) => (story.raging ? streetCam(st, u) : { pos: st.toWorld(-W * 0.15 - 4.6 + 0.8 * u, 1.9 + 0.3 * u, -D / 2 - 4.5), look: st.toWorld(W * 0.12, wallH * 0.62, -D / 2 - 0.9), fov: 58 }),
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      glow.visible = group.visible;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0));
      const fire = story.raging ? 1 : 1 - 0.92 * clamp01((u - 0.3) / 0.6); // the buckets win
      // the throws, one every `step` seconds, the two heroes in turn; the first ones only damp the fire, then each puts a window out
      const DUR = t1 - t0, T = story.raging ? t : u * DUR, step = Math.min(0.8, 0.09 * DUR), HIT = 1.62 * step, first = story.raging ? 1e9 : Math.ceil((0.45 * DUR - HIT) / step), last = first + burning.length - 1;
      const left = (i) => 1 - clamp01((T - (first + i - 3) * step - HIT) / 0.35); // (how much of the fire is left at a window)
      for (const f of flames) { const k = f.userData.spot < 3 ? fire : left(f.userData.spot); flicker(f, t, f.userData.k); f.scale.multiplyScalar(Math.max(0.05, k)); f.scale.y *= 1 + 0.22 * Math.sin(t * 9 + f.userData.k * 1.7); f.visible = k > 0.04; }
      soot.forEach((m, n) => { const k = clamp01(0.55 + u * 0.9); m.scale.set(0.8 + 0.2 * k, k, 1); });
      burning.forEach((i, n) => { const [x, y, , s] = spots[i], hot = left(i); for (let k = 0; k < NS; k++) { const q = (t * 0.45 + k / NS + n * 0.13) % 1, r = rand01(seed, 'fu', n, k); put(fumes, n * NS + k, x + (r - 0.5) * 0.7 * s + 0.5 * q * q, y + 0.9 * s + 3.4 * q, soot[n].position.z - 0.45 - 0.6 * q, (0.42 + 0.85 * q) * s, Math.min(1, q * 6) * Math.min(1, (1 - q) * 1.6) * (hot > 0.5 ? 0.85 : 0.3)); } });
      fumes.instanceMatrix.needsUpdate = fumes.userData.fade.needsUpdate = true; fumes.material.color.set(fire > 0.4 ? '#2a2522' : '#6f6a66');
      glow.intensity = 90 * fire * (1 + 0.15 * Math.sin(t * 19));
      const sp = smoke.geometry.attributes.position.array;
      for (let i = 0; i < 140; i++) {
        const r = (q) => rand01(seed, 'smoke', i, q);
        const age = ((t * 0.6 + r(0)) % 1);
        sp[i * 3] = (r(1) - 0.5) * W * 0.7 + age * 2.5;
        sp[i * 3 + 1] = roofY + 0.8 + age * 9;
        sp[i * 3 + 2] = (r(2) - 0.5) * D * 0.5 + age * 1.2;
      }
      smoke.geometry.attributes.position.needsUpdate = true;
      smoke.material.color.set(fire > 0.4 ? '#3a3633' : '#9a9590');
      // buckets pass along the line (arms swing from one side to the other)
      passers.forEach(({ P }, i) => {
        const ph = t * 4.2 + i * 1.3;
        P.r.g.rotation.set(-0.9 - 0.4 * Math.sin(ph), 0, 0.6 * Math.sin(ph));
        P.l.g.rotation.set(-0.9 - 0.4 * Math.sin(ph), 0, 0.6 * Math.sin(ph));
        P.body.rotation.y = 0.5 * Math.sin(ph);
        P.legs[0].rotation.x = P.legs[1].rotation.x = 0;
      });
      // the throwers swing the bucket up at the fire
      // each throw goes in one arc to its window, and steam comes off it; when the last flame is out, the buckets go up
      let puff = -1, px = 0, py = 0, pz = 0;
      throwers.slice(0, 2).forEach(({ P }, k) => {
        const n = 2 * Math.floor((T / step - k) / 2) + k, c = (T / step - n) / 2, done = n > last, joy = done && !story.raging ? Math.min(1, (T - (last + 1) * step - HIT + step) * 3) : 0;
        const i0 = burning[n >= first ? Math.min(burning.length - 1, Math.max(0, n - first)) : ((n % burning.length) + burning.length) % burning.length], [ax, ay, , as] = spots[i0], az = soot[i0 - 3].position.z;
        const up = done ? 0 : c < 0.5 ? 0 : c < 0.62 ? (c - 0.5) / 0.12 : Math.max(0, 1 - (c - 0.68) / 0.24), back = done ? 0 : c < 0.5 ? Math.sin((c / 0.5) * Math.PI) : 0;
        const arm = joy > 0 ? -0.7 - joy * (1.95 + 0.25 * Math.sin(t * 10 + k)) : -0.7 - 1.5 * up + 0.55 * back;
        P.r.g.rotation.set(arm, 0, -0.2 + 0.4 * Math.max(0, joy)); P.l.g.rotation.set(arm, 0, 0.2 - 0.4 * Math.max(0, joy));
        P.body.rotation.x = 0.16 * back - 0.16 * up; P.root.rotation.y = -2.1 * Math.max(0, joy); // (and they turn round, glad)
        P.legs[0].rotation.x = -0.25 * up; P.legs[1].rotation.x = 0.2 * up;
        const X = P.root.position.x, Z = P.root.position.z + 0.55, w = (c - 0.57) / 0.24;
        for (let i = 0; i < NJ; i++) {
          const r1 = rand01(seed, 'spl', k, i, 0), a = i * 2.4, wide = Math.sqrt(rand01(seed, 'spl', k, i, 1)), r3 = rand01(seed, 'spl', k, i, 2), f = w * 1.45 - 0.45 * r1, g = 1 - f;
          const spread = (0.06 + 0.34 * f) * wide, on = !done && f > 0 && f < 1, rr = on ? (0.016 + 0.03 * r3) * (1.3 - 0.4 * f) : 0;
          idir.set(ax - X, 2 * g * (ay - 0.05) + 2 * f * (0.35 * as - 1.9), az - Z).normalize();
          jet.setMatrixAt(k * NJ + i, im.compose(ip.set(X * g + ax * f + Math.cos(a) * spread, 1.95 * g * g + 2 * f * g * (ay + 1.9) + f * f * (ay + 0.35 * as) + Math.sin(a) * spread, Z * g + az * f), iq.setFromUnitVectors(UP, idir), iv.set(rr, rr * 2.2, rr)));
        }
        const q = (T - n * step - HIT * 0.96) / (0.9 * step + 0.2); if (!done && q > 0 && q < 1) { puff = q; px = ax; py = ay; pz = az; }
        const old = (T - (n - 2) * step - HIT * 0.96) / (0.9 * step + 0.2); if (puff < 0 && n - 2 <= last && old > 0 && old < 1) { const j = burning[n - 2 >= first ? Math.max(0, Math.min(burning.length - 1, n - 2 - first)) : ((n - 2) % burning.length + burning.length) % burning.length]; puff = old; [px, py] = spots[j]; pz = soot[j - 3].position.z; }
      });
      for (let i = 0; i < 30; i++) { const r1 = rand01(seed, 'st', i, 0), r2 = rand01(seed, 'st', i, 1), q = Math.max(0, puff); put(steam, i, px + (r1 - 0.5) * (0.7 + 1.5 * q), py + 0.3 + 0.7 * r2 + 1.7 * q * (0.4 + r2), pz - 0.8 - 0.5 * r1 * q, 0.35 + 0.7 * q, puff < 0 ? 0 : 0.6 * Math.sin(Math.sqrt(q) * Math.PI)); }
      steam.instanceMatrix.needsUpdate = steam.userData.fade.needsUpdate = jet.instanceMatrix.needsUpdate = true;
      for (const lb of labels) lb.pos.copy(lb.at ? tmp.copy(lb.at) : tmp.copy(lb.m.P.root.position).setY(2.3 + 0.45 * labels.indexOf(lb))).applyMatrix4(group.matrix);
    },
  };
}

export function buildRebuild({ story, M, houses, seed }) {
  const st = houseStage(houses, story.house);
  if (!st) return null;
  const { group, W, D, wallH } = st;
  group.visible = false;
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; group.add(m); return m; };
  // scaffolding along the front, a plank on it, a cart of fresh timber and a sawhorse; (owner 2026-11-08: day 24's carpenters
  // stood inside the wall) clear of the upper floors, which oversail the street by up to 0.45 m (houseKit.js `jetty`)
  const J = 0.5, fz = -D / 2 - 1.1 - J;
  for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 3) for (const z of [fz, -D / 2 - 0.15 - J]) add(new THREE.CylinderGeometry(0.08, 0.08, wallH + 1.5, 6), M.wood, x, (wallH + 1.5) / 2, z);
  add(new THREE.BoxGeometry(W + 0.6, 0.1, 1.0), M.wood, 0, 2.6, fz + 0.45);
  add(new THREE.BoxGeometry(W + 0.6, 0.08, 0.08), M.woodDark, 0, 3.6, fz);
  for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(3.2, 0.12, 0.3), M.wood, W / 2 + 4.2, 0.5 + Math.floor(i / 3) * 0.13, -D / 2 - 4 + (i % 3) * 0.32);
  add(new THREE.BoxGeometry(0.2, 0.7, 1.6), M.woodDark, W / 2 + 4.2, 0.35, -D / 2 - 3.7);
  add(new THREE.BoxGeometry(1.4, 0.08, 0.3), M.wood, -W / 2 - 2.5, 0.8, -D / 2 - 3);
  for (const x of [-0.55, 0.55]) add(new THREE.BoxGeometry(0.08, 0.8, 0.5), M.woodDark, -W / 2 - 2.5 + x, 0.4, -D / 2 - 3);
  // the burnt front (the critic, 2026-12-24: the house stood whole): charred boards, gaps between them, and fresh pale ones nailed over them
  // one after another, from the two on the scaffold outward
  const char = new THREE.MeshStandardMaterial({ color: '#17110d', roughness: 1 }), fresh = new THREE.MeshStandardMaterial({ color: '#d9ab6c', roughness: 0.8 });
  const nCol = Math.round(W / 0.42), bw = W / nCol, y0 = 2.7, bh = Math.max(1.2, wallH - y0), boards = [];
  for (let i = 0; i < nCol; i++) {
    const r = (k) => rand01(seed, 'char', i, k), x = -W / 2 + (i + 0.5) * bw, h = bh * (0.55 + 0.45 * r(0));
    const old = add(new THREE.BoxGeometry(bw * 0.86, h, 0.07), char, x, y0 + h / 2, -D / 2 - J - 0.02); old.rotation.z = 0.1 * (r(1) - 0.5);
    const board = add(new THREE.BoxGeometry(bw * 0.95, bh, 0.07), fresh, x, y0 + bh / 2, -D / 2 - J - 0.06);
    boards.push({ old, board, at: 0.05 + 0.85 * ((Math.min(Math.abs(x + W * 0.2), Math.abs(x - W * 0.25)) / (W * 0.45)) * 0.9 + 0.1 * r(2)) });
  }
  // the crew: one on the scaffold hammering at the wall, one at the sawhorse, one carrying a plank
  const cast = story.cast || [];
  const spots = [[-W * 0.2, 2.65, fz + 0.45, 1.0], [-W / 2 - 2.5, 0, -D / 2 - 2.35, Math.PI], [W * 0.25, 2.65, fz + 0.45, -1.0]];
  const crew = spots.map(([x, y, z, ry], i) => {
    const c = cast[i] || null;
    const P = castPerson(M, c ? JOBS[c.job]?.color || '#9c6b3c' : JOBS.carpenter.color, c);
    P.root.position.set(x, y, z);
    P.root.rotation.y = ry;
    P.r.hand.add(toolGeo('hammer', M));
    group.add(P.root);
    return { P, c };
  });
  const labels = crew.filter((m) => m.c).map((m) => ({ m, ...castTag(m.c) }));
  const tmp = new THREE.Vector3();
  const offset = (i) => rand01(seed, 'reb', i) * 0.6;
  return {
    group,
    labels,
    banner: 'Rebuilding the house',
    focus: st.toWorld(0, wallH, 0),
    cam: (u) => ({ pos: st.toWorld(1.2 - 1.6 * u, 3.9, -D / 2 - 7.6 + 0.6 * u), look: st.toWorld(0, 3.35, -D / 2), fov: 56 }),
    strikePeriod: 0.6,
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0));
      for (const { board, at } of boards) { const k = clamp01((u - at) / 0.05); board.visible = k > 0; board.position.z = -D / 2 - J - 0.06 - 0.5 * (1 - k); board.rotation.x = -0.35 * (1 - k); }
      crew.forEach(({ P }, i) => {
        const c = ((t + offset(i)) / 0.6) % 1;
        const a = c < 0.6 ? -1.0 - 0.9 * (c / 0.6) : -1.9 + 0.9 * ((c - 0.6) / 0.4) ** 2;
        P.r.g.rotation.set(a, 0, 0);
        P.l.g.rotation.set(-1.0, 0, 0.2);
        P.legs[0].rotation.x = P.legs[1].rotation.x = 0;
        // leaning into each blow, and now and then turning to look along the wall
        P.body.rotation.set(0.12 * Math.max(0, -Math.sin(c * Math.PI * 2)), 0.25 * Math.sin(t * 0.7 + i * 2), 0);
      });
      for (const lb of labels) lb.pos.copy(tmp.copy(lb.m.P.root.position).add(new THREE.Vector3(0, 2.3, 0))).applyMatrix4(group.matrix);
    },
  };
}
