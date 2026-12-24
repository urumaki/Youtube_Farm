// Stories at one house: a fire put out by a bucket chain of neighbours (nobody gets hurt), and the next
// day the carpenters rebuilding it. House-local frame: x along the street, z toward the croft (the front
// door faces -z), y up from the house's floor.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { FLOOR_H } from '../houseKit.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo, roundDot } from '../work.js';
import { person, flameMaterial, flicker, castTag, clamp01, ease, castPerson, legPose } from './common.js';
import { bareBack } from './fight.js';
import { reach } from './masterpiece.js';
import { softCloud } from './soft.js';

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
  const NS = 14, NJ = 150, fumes = cloud(NS * burning.length, '#2a2522', 0.8), steam = cloud(30, '#f2f5f6', 0.42);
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

// The house rebuilt, the day after the fire (made again on 2026-12-24: the critic saw a whole house and poles across the faces). The front
// is a black, smoking shell; from two ladders the carpenters knock the burnt boards off and the house comes out new behind them. In the
// street one of them turns round with a long plank on the shoulder: the mate ducks the first time, not the second, and sits in the lime tub.
export function buildRebuild({ story, M, houses, seed }) {
  const st = houseStage(houses, story.house);
  if (!st) return null;
  const { group, W, D, wallH } = st, V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a)), fz = -D / 2 - 0.62;
  group.visible = false;
  const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const paint = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...extra }), pale = paint('#e3bb7c'), oak = paint('#7a4f2b'), lime = paint('#f4f1e8'), ember = paint('#2a0f06', { emissive: '#ff4a10', emissiveIntensity: 1.1 });
  const chars = ['#14100d', '#1d1713', '#0e0c0b'].map((c) => paint(c));
  // the burnt boards over the whole front, broken at the top, cracks between them; the last ones still glow at an edge
  const n = Math.max(12, Math.round((W + 0.7) / 0.34)), bw = (W + 0.7) / n, boards = Array.from({ length: n }, (_, k) => {
    const r = (q) => rand01(seed, 'char', k, q), h = wallH * (0.8 + 0.26 * r(0)), g = new THREE.Group(), x = -W / 2 - 0.35 + (k + 0.5) * bw;
    add(boxGeo(bw * 0.97, h, 0.09), chars[k % 3], 0, h / 2, 0, g); add(boxGeo(bw * 0.5, 0.35 + 0.4 * r(1), 0.09), chars[(k + 1) % 3], (r(2) - 0.5) * bw * 0.5, h + 0.12, 0, g); if (r(3) > 0.55) add(boxGeo(0.025, 0.3 + 0.7 * r(4), 0.02), ember, bw * (r(5) - 0.5) * 0.7, h * (0.35 + 0.5 * r(6)), -0.05, g);
    g.position.set(x, 0, fz); g.rotation.z = 0.05 * (r(7) - 0.5); group.add(g); return { g, x, h, tilt: g.rotation.z, r: r(8) };
  });
  const LX = [-W * 0.3, W * 0.3]; boards.forEach((b) => { const near = Math.min(Math.abs(b.x - LX[0]), Math.abs(b.x - LX[1])) / (W * 0.3); b.at = 0.1 + 0.6 * Math.min(1, near * 0.85 + 0.15 * b.r); });
  // two ladders and a carpenter with a mallet on each; the timber, the tub of lime
  const cast = story.cast || [], mk = (i) => { const c = cast[i] || null, P = bareBack(castPerson(M, c && i !== 1 ? JOBS[c.job]?.color || '#b0733a' : ['#b0733a', '#4f7a8a', '#9b5a3c', '#6f7d4a'][i], c)); for (const g of P.r.hand.children) if (g.isGroup) g.visible = false; group.add(P.root); return { P, c }; };
  const lean = 0.2, ladders = LX.map((x) => { const g = new THREE.Group(); for (const s of [-1, 1]) add(boxGeo(0.07, 4.3, 0.07), pale, s * 0.27, 2.15, 0, g); for (let k = 0; k < 13; k++) add(cylGeo(0.028, 0.028, 0.54, 7).rotateZ(Math.PI / 2), oak, 0, 0.3 + k * 0.31, 0, g); g.position.set(x, 0, fz - 1.05); g.rotation.x = lean; group.add(g); return g; });
  const men = [mk(0), mk(1), mk(2), mk(3)], [A, B, L1, L2] = men, up = [[L1, LX[0]], [L2, LX[1]]];
  for (const [m] of up) { const h = toolGeo('mallet', M); m.P.r.hand.add(h); }
  const zS = fz - 3.0, ax = 0.45; // (the street, the man with the plank)
  const plank = new THREE.Group(); add(boxGeo(0.3, 0.07, 3.7), pale, 0, 0, 0, plank); A.P.root.add(plank); plank.position.set(0.27, 1.53, 0.05);
  const tub = new THREE.Group(); tub.position.set(ax - 2.0, 0, zS - 0.75); group.add(tub); add(cylGeo(0.62, 0.52, 0.5, 26, 1, true), Object.assign(oak.clone(), { side: THREE.DoubleSide }), 0, 0.25, 0, tub); for (const y of [0.12, 0.4]) add(new THREE.TorusGeometry(0.545 + 0.2 * (y - 0.12), 0.022, 6, 34).rotateX(Math.PI / 2), M.iron, 0, y, 0, tub); const soup = add(cylGeo(0.57, 0.57, 0.02, 26), lime, 0, 0.38, 0, tub);
  for (let k = 0; k < 7; k++) add(boxGeo(2.6, 0.09, 0.28), pale, W / 2 + 0.4, 0.06 + Math.floor(k / 3) * 0.1, fz - 1.9 + (k % 3) * 0.32);
  const drops = Array.from({ length: 60 }, () => { const m = add(new THREE.SphereGeometry(0.03, 8, 6), lime, 0, 0, 0); m.visible = false; return m; });
  const smoke = softCloud(group, 40, '#a39a92', 0.4), dust = softCloud(group, 48, '#6a5f55', 0.55), lamp = new THREE.PointLight('#ffdcae', 14, 14, 1.2); lamp.position.set(0.5, 3.6, zS - 1.6); group.add(lamp);
  const labels = men.filter((m) => m.c).map((m) => ({ m, ...castTag(m.c) })), p = V(0, 0, 0);
  const T1 = [0.24, 0.4], T2 = [0.58, 0.72], BONK = 0.655; // (the two turns of the plank; the second finds the mate standing)
  return {
    group,
    labels,
    banner: 'Rebuilding the house',
    focus: st.toWorld(0, wallH * 0.5, fz),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [...[0.1, 0.24, 0.38, 0.52].map((u) => [u, 'thud']), [BONK, 'axe'], [BONK + 0.09, 'splash']].map(([u, k]) => [t0 + u * (t1 - t0), k]) },
    cam: (u) => { const k = ease(u); return { pos: st.toWorld(0.3 - 0.75 * k, 2.35, zS - 5.7 + 0.35 * k), look: st.toWorld(-0.45 - 0.45 * k, 2.0, fz), fov: 54 }; },
    update(t, t0, t1) {
      group.visible = t >= t0 && t <= t1;
      if (!group.visible) return;
      const T = t1 - t0, u = clamp01((t - t0) / T);
      boards.forEach((b, k) => { const s = (u - b.at) * T, g = b.g; g.visible = s < 0.95; g.position.set(b.x, s > 0 ? -5.2 * s * s : 0, fz - (s > 0 ? 0.35 * s : 0)); g.rotation.z = b.tilt + (s > 0 ? (b.r - 0.5) * 0.7 * s : 0.012 * Math.sin(t * 40) * (s > -0.25 ? 1 : 0)); for (let j = 0; j < 2; j++) { const q = clamp01((s - 0.12) / 1.0); p.set(b.x + (j - 0.5) * 0.7 * q, 0.25 + 0.75 * q * (0.5 + b.r), fz - 0.4 - 0.7 * q * (j + 0.4)); if (k * 2 + j < 48) dust.put(k * 2 + j, p, 0.2 + 0.5 * q, s > 0.12 && q < 1 ? 1 - q : 0); } });
      dust.end();
      for (let i = 0; i < 40; i++) { const q = (t * 0.3 + i / 40) % 1, b = boards[(i * 7) % n], on = u < b.at + 0.05; p.set(b.x + 0.25 * Math.sin(q * 5 + i), wallH * (0.5 + 0.35 * rand01(seed, 'smk', i)) + 2.0 * q, fz - 0.25 - 0.3 * q); smoke.put(i, p, 0.2 + 0.6 * q, on ? Math.min(1, q * 6) * (1 - q) : 0); }
      smoke.end();
      // on the ladders: a blow every half second, leaning toward the next board
      up.forEach(([m, x], i) => { const P = m.P, c = ((t + i * 0.27) / 0.55) % 1, high = c < 0.65 ? ease(c / 0.65) : 1 - ((c - 0.65) / 0.35) ** 2, y = 1.5; P.root.position.set(x, y, fz - 1.05 + y * Math.sin(lean) - 0.2); P.root.rotation.y = 0; P.body.rotation.set(0.1, (i ? -0.25 : 0.25) - 0.3 * high, 0); P.legs[0].rotation.set(-0.35, 0, 0); P.legs[1].rotation.set(0.05, 0, 0); reach(P, 'r', V(0.42, lerp(1.45, 1.85, high), lerp(0.55, 0.05, high))); reach(P, 'l', V(-0.24, 1.35, 0.32)); });
      // the man with the plank: he is called from one side, then from the other
      const turn = ease(span(u, ...T1)) - ease(span(u, ...T2)), bonk = (u - BONK) * T, jolt = bonk > 0 ? Math.exp(-bonk * 7) * Math.sin(bonk * 30) : 0, oops = ease(span(u, 0.8, 0.86));
      A.P.root.position.set(ax, 0, zS); A.P.root.rotation.y = -Math.PI / 2 + 0.1 - Math.PI * turn + 0.12 * jolt; A.P.body.rotation.set(0, 0, 0.04); const w = u < 0.16 || (u > T1[1] && u < T1[1] + 0.1); for (const [k, l] of A.P.legs.entries()) l.rotation.set((turn > 0.02 && turn < 0.98 ? 0.35 * Math.sin(t * 13 + k * Math.PI) : 0), 0, 0);
      reach(A.P, 'r', V(0.3, 1.5, 0.42)); if (oops > 0.1) reach(A.P, 'l', V(lerp(-0.4, -0.1, oops), lerp(1.0, 1.55, oops), 0.3)); else reach(A.P, 'l', V(w ? -0.5 : -0.36, w ? 1.75 + 0.12 * Math.sin(t * 14) : 0.95, 0.15)); plank.rotation.set(0.03 * Math.sin(t * 6), 0, 0);
      // the mate: busy at the tub, down just in time; then he stands and grins, and is swept into the lime
      const duck = ease(span(u, 0.26, 0.31)) * (1 - ease(span(u, 0.41, 0.46))), f = ease(span(u, BONK, BONK + 0.09)), sat = f, s = (u - BONK - 0.085) * T, bx = ax - 1.05, bz = zS - 0.75;
      B.P.root.position.set(lerp(bx, tub.position.x, f), 0.35 * Math.sin(Math.PI * f) - 0.55 * duck - 0.28 * sat, lerp(bz, tub.position.z, f)); B.P.root.rotation.y = lerp(lerp(-0.6, Math.PI - 0.5, ease(span(u, 0.44, 0.5))), Math.PI + 0.25, f); B.P.body.rotation.set(0.55 * duck - 0.35 * sat * (1 - ease(clamp01((s - 0.2) / 0.3))), 0, 0.12 * jolt);
      if (sat > 0.3) { legPose(B.P, 0, -1.55, 0.3); legPose(B.P, 1, -1.45, 0.4); } else if (duck > 0.05) { legPose(B.P, 0, -1.25 * duck, 1.9 * duck); legPose(B.P, 1, -1.25 * duck, 1.9 * duck); } else { legPose(B.P, 0, 0, 0); legPose(B.P, 1, 0, 0); }
      const laugh = u > 0.47 && u < BONK; if (sat > 0.05) { reach(B.P, 'r', V(0.62, 1.5 + 0.1 * Math.sin(t * 15) * (1 - clamp01(s)), 0.2)); reach(B.P, 'l', V(-0.62, 1.5 - 0.1 * Math.sin(t * 15) * (1 - clamp01(s)), 0.2)); } else if (duck > 0.3) { reach(B.P, 'r', V(0.16, 1.85, 0.05)); reach(B.P, 'l', V(-0.16, 1.85, 0.05)); } else if (laugh) { reach(B.P, 'r', V(0.62, 1.2 + 0.05 * Math.sin(t * 16), 0.4)); reach(B.P, 'l', V(-0.14, 1.05, 0.34)); } else { reach(B.P, 'r', V(0.16 + 0.12 * Math.sin(t * 8), 0.95, 0.42)); reach(B.P, 'l', V(-0.1 + 0.12 * Math.sin(t * 8), 1.0, 0.42)); }
      drops.forEach((m, i) => { const r = (k) => rand01(seed, 'lime', i, k), a = i * 2.4; m.visible = s > 0 && s < 1.1; const y = 0.5 + (2.2 + 2.4 * r(0)) * s - 4.9 * s * s; m.position.set(tub.position.x + Math.cos(a) * (0.35 + (0.6 + 1.2 * r(1)) * s), Math.max(0.03, y), tub.position.z + Math.sin(a) * (0.35 + (0.6 + 1.2 * r(2)) * s)); m.scale.setScalar(0.7 + 1.1 * r(3)); }); soup.position.y = 0.38 + 0.05 * f;
      for (const lb of labels) lb.pos.copy(lb.m.P.root.position).setY(lb.m.P.root.position.y + 2.4).applyMatrix4(group.matrix);
    },
  };
}
