// "How did miners break solid rock without explosives?" (src/sim/howto.js, episode 'rock'): a fire against the face of the mine, the cracks, the
// cold water, the pick.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { reach } from '../stories/masterpiece.js';
import { legIK } from '../work.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, lamps, blaze, puffs, burst, makeTeller, talk, note } from './kit.js';

export function buildRock({ M, teller }) {
  const g = new THREE.Group(), rock = std('#6f675e', { roughness: 0.95, flatShading: true }), rock2 = std('#5d564f', { roughness: 0.95, flatShading: true });
  // ---- the end of a gallery: rough walls all round, props of timber, the face at z -2.4
  const rough = (w, h, sx, sy, key, k = 0.35) => { const p = new THREE.PlaneGeometry(w, h, sx, sy), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const e = Math.min(1, (w / 2 - Math.abs(a.getX(i))) * 3, (h / 2 - Math.abs(a.getY(i))) * 3); a.setZ(i, (rand01(key, i) - 0.5) * k * (0.4 + 0.6 * e)); } return p.toNonIndexed(); };
  const wall = (geo, x, y, z, ry, rx = 0, m = rock2) => { geo.computeVertexNormals(); const o = mesh(geo, m, g, x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); return o; };
  wall(rough(7, 7, 12, 12, 'floor', 0.12), 0, 0, 0.6, 0, -Math.PI / 2, std('#57483a', { roughness: 1, flatShading: true }));
  wall(rough(7, 4.2, 12, 8, 'left'), -2.3, 2.0, 0.6, Math.PI / 2); wall(rough(7, 4.2, 12, 8, 'right'), 2.3, 2.0, 0.6, -Math.PI / 2);
  wall(rough(4.8, 7, 9, 12, 'roof'), 0, 3.5, 0.6, 0, Math.PI / 2);
  const b = new Builder();
  for (const z of [-1.2, 1.2]) { for (const s of [-1, 1]) b.add('woodDark', cylGeo(0.11, 0.13, 3.2, 9), s * 1.95, 1.6, z, 0, 0, -s * 0.05); b.add('woodDark', cylGeo(0.13, 0.13, 4.2, 9).rotateZ(Math.PI / 2), 0, 3.22, z); }
  g.add(b.build(M));
  mesh(boxGeo(7, 5, 0.3), rock2, g, 0, 2.2, -4.0);

  // the face is made of blocks that fit together: the cracks open between them, and they come away one by one
  const face = group(g, 0, 0, -2.4), CX = 6, CY = 5, W = 4.5 / CX, H = 3.4 / CY, pt = (i, j) => [-2.25 + i * W + (i > 0 && i < CX ? (rand01('face', i, j) - 0.5) * W * 0.55 : 0), j * H + (j > 0 && j < CY ? (rand01('face', i, j, 'y') - 0.5) * H * 0.55 : 0)];
  const blocks = [];
  for (let i = 0; i < CX; i++) for (let j = 0; j < CY; j++) {
    const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], c = [q.reduce((s, p) => s + p[0], 0) / 4, q.reduce((s, p) => s + p[1], 0) / 4], bump = 0.16 + 0.16 * rand01('face', i, j, 'z');
    const f = q.map(([x, y]) => [x - c[0], y - c[1], 0]), a = f.map(([x, y]) => [x * 0.94, y * 0.94, 0.07]), top = [0, 0, bump], back = f.map(([x, y]) => [x, y, -1.2]), v = [], tri = (...p) => p.forEach((o) => v.push(...o));
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; tri(a[k], a[n], top); tri(f[k], f[n], a[n]); tri(f[k], a[n], a[k]); tri(back[k], back[n], f[n]); tri(back[k], f[n], f[k]); }
    tri(back[0], back[2], back[1]); tri(back[0], back[3], back[2]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
    const m = std('#77706a', { roughness: 0.95, flatShading: true, side: THREE.DoubleSide });
    m.color.multiplyScalar(0.85 + 0.3 * rand01('face', i, j, 'c'));
    const base = m.color.clone(), d = Math.hypot(c[0], c[1] - 1.1);
    blocks.push({ o: mesh(geo, m, face, c[0], c[1], 0), m, base, c, d, r: rand01('face', i, j, 'r') });
  }
  const inside = mesh(new THREE.PlaneGeometry(4.6, 3.6), new THREE.MeshBasicMaterial({ color: '#ff5a1c' }), face, 0, 1.7, -0.45);
  inside.castShadow = false;
  { const p = rough(4.6, 3.6, 10, 8, 'behind', 0.4); p.computeVertexNormals(); mesh(p, rock2, face, 0, 1.7, -0.85); } // the rock that shows once the blocks are down
  const loose = blocks.filter((x) => Math.abs(x.c[0]) < 1.3 && x.c[1] > 0.5 && x.c[1] < 2.6).sort((x, y) => y.c[1] + y.r - x.c[1] - x.r);
  /** open: how wide the cracks are; hot: the glow of the middle; wet: darker; gone: how many blocks have come away (a share falls). */
  const setFace = (t, { open = 0, hot = 0, wet = 0, gone = 0, tidy = false }) => {
    inside.visible = open > 0.02 && !gone; inside.material.color.set('#ff5a1c').multiplyScalar(0.01 + 1.05 * hot);
    for (const k of blocks) {
      const near = Math.exp(-k.d * k.d * 0.28), e = open * near;
      k.o.position.set(k.c[0] * (1 + 0.012 * e), k.c[1], 0.22 * e * k.r); k.o.scale.set(1 - 0.09 * e, 1 - 0.09 * e, 1); k.o.rotation.set(0.05 * e * (k.r - 0.5), 0.06 * e * (0.5 - k.r), 0); k.o.visible = true;
      k.m.emissive.set('#ff3c0a'); k.m.emissiveIntensity = 0.55 * hot * near; k.m.color.copy(k.base).multiplyScalar(1 - 0.35 * wet * near - 0.25 * open * near);
      const i = loose.indexOf(k), f = i < 0 ? 0 : clamp01(gone - i);
      if (f > 0) { if (tidy && f >= 1) k.o.visible = false; const q = f, y0 = k.c[1], side = k.r - 0.5; k.o.position.set(k.c[0] + side * 0.9 * q, Math.max(0.16 + 0.24 * (i % 3 === 0 ? k.r : 0), y0 - 5 * q * q), 0.25 + 0.42 * Math.sqrt(q) + 0.25 * k.r); k.o.rotation.set(1.9 * q * (0.6 + k.r), q * side * 3, q * 1.2); const sc = lerp(0.8, 0.5, Math.min(1, q * 2)); k.o.scale.set(sc, sc, sc * 0.55); }
    }
  };
  // ---- the logs piled against it, the fire, the steam
  const pile = group(g, 0, 0, -1.45), logs = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) { const across = r % 2, m = mesh(cylGeo(0.12, 0.13, across ? 1.9 : 1.0, 9).rotateZ(Math.PI / 2), i % 3 ? M.trunk : M.wood, pile); if (across) m.position.set(0.05 * (i % 2), 0.14 + r * 0.235, -0.45 + i * 0.22); else { m.position.set(-0.75 + i * (1.5 / Math.max(1, 5 - r)), 0.14 + r * 0.235, 0); m.rotation.y = Math.PI / 2; } logs.push(m); }
  const F = blaze(pile, { spots: [[-0.6, 0, 0.75], [0, 0.1, 1.0], [0.6, 0, 0.8], [-0.25, 0.3, 0.7], [0.35, 0.35, 0.6], [0.05, -0.25, 1.1]], y: 0.35, power: 30, light: V(0, 0.9, 0.9), key: 'minefire' });
  const smoke = puffs(g, { at: V(0, 1.7, -1.4), n: 16, r: 0.7, size: 0.55, rise: 1.7, color: '#4b443e', opacity: 0.4, key: 'minesmoke' });
  const steam = puffs(g, { at: V(0, 0.8, -1.9), n: 24, r: 0.9, size: 0.6, rise: 2.4, opacity: 0.42, speed: 0.6, key: 'minesteam' });
  const embers = group(g, 0, 0, -1.4), ash = std('#2a2522', { roughness: 1, flatShading: true }), glowM = std('#2a0f08', { roughness: 1, flatShading: true, emissive: '#ff4a12', emissiveIntensity: 0.8 });
  for (let i = 0; i < 90; i++) { const a = rand01('ember', i) * 6.28, r = Math.sqrt(rand01('ember', i, 'r')), m = mesh(new THREE.IcosahedronGeometry(0.05 + 0.07 * rand01('ember', i, 's'), 0), i % 3 ? ash : glowM, embers, 1.05 * r * Math.cos(a), 0.1, 0.55 * r * Math.sin(a)); m.rotation.set(i, i * 2, 0); }
  // ---- people: the miner who tells it, two mates; a bucket and its water; a pick
  const P = makeTeller(M, teller), Q = [makeTeller(M, { job: 'miner', level: 0 }), makeTeller(M, { job: 'miner', level: 0 })];
  g.add(P.root, ...Q.map((q) => q.root));
  const pick = group(g); mesh(cylGeo(0.022, 0.026, 0.95, 8), M.wood, pick, 0, 0, 0);
  { const s = new THREE.Shape(); s.moveTo(-0.34, -0.09); s.quadraticCurveTo(0, 0.08, 0.34, -0.09); s.quadraticCurveTo(0, -0.02, -0.34, -0.09); mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 1 }).translate(0, 0, -0.02), M.iron, pick, 0, 0.44, 0); }
  const bucket = group(g); mesh(cylGeo(0.17, 0.13, 0.28, 16, 4, true), M.wood, bucket).material = std('#8a6238', { side: THREE.DoubleSide }); mesh(new THREE.TorusGeometry(0.165, 0.014, 6, 24).rotateX(Math.PI / 2), M.iron, bucket, 0, 0.08, 0); mesh(cylGeo(0.13, 0.13, 0.02, 16), M.woodDark, bucket, 0, -0.13, 0);
  const water = Array.from({ length: 170 }, (_, i) => { const m = mesh(new THREE.SphereGeometry(0.014 + 0.026 * rand01('wat', i, 's') ** 2, 8, 6), std('#7fb4c9', { roughness: 0.08, transparent: true, opacity: 0.75, envMapIntensity: 2.5, emissive: '#3f7d96', emissiveIntensity: 0.35 }), g); m.castShadow = false; return { m, a: rand01('wat', i) - 0.5, b: rand01('wat', i, 'b'), c: rand01('wat', i, 'c') }; });
  const chips = burst(g, { at: V(0.1, 1.45, -2.0), n: 16, color: '#a39a90', size: 0.035, speed: 2.4, dir: V(0, 0.4, 1), spread: 0.9, g: 7, life: 0.7, key: 'chips' }), spark = burst(g, { at: V(0.1, 1.45, -1.95), n: 12, size: 0.018, speed: 3, dir: V(0, 0.5, 1), spread: 0.8, life: 0.4, key: 'pickspark' });
  const L = lamps(g, V(1.1, 3.0, 2.6), V(0, 1.1, -1.8), { power: 62, fill: 7, angle: 0.9 });
  const lan = group(g, -1.75, 0, 0.1); mesh(cylGeo(0.2, 0.24, 0.6, 12), M.trunk, lan, 0, 0.3, 0); mesh(cylGeo(0.06, 0.07, 0.14, 10), M.iron, lan, 0, 0.67, 0); mesh(new THREE.SphereGeometry(0.035, 10, 8).scale(1, 1.8, 1), M.flame, lan, 0, 0.8, 0).castShadow = false;
  const ll = new THREE.PointLight('#ffb869', 5, 0, 2); ll.position.set(-1.4, 1.2, 0.5); g.add(ll);

  /** Everything put away; each shot brings back what it needs. */
  const clear = (t) => { for (const o of [pile, pick, bucket, embers, ...Q.map((q) => q.root)]) o.visible = false; P.root.visible = true; P.root.rotation.set(0, 0, 0); F.at(t, 0); smoke.at(t, 0); steam.at(t, 0); chips.at(-1); spark.at(-1); water.forEach(({ m }) => { m.visible = false; }); setFace(t, {}); L.spot.intensity = 62; };
  // the pick swung by hands at `at` against the face behind: k 0 back .. 1 on the rock
  const swing = (p, k) => {
    p.body.rotation.set(lerp(-0.16, 0.3, k), 0.1, 0);
    const lo = V(0.1, lerp(1.35, 1.12, k), lerp(0.18, 0.42, k)), dir = V(0, Math.cos(lerp(-0.5, 1.12, k)), Math.sin(lerp(-0.5, 1.12, k)));
    const hi = lo.clone().addScaledVector(dir, 0.3);
    talkArms(p, lo, hi);
    p.root.updateMatrixWorld(true);
    pick.visible = true; pick.position.copy(g.worldToLocal(p.root.localToWorld(lo.clone().addScaledVector(dir, 0.3))));
    const wd = dir.clone().applyQuaternion(p.root.quaternion), side = V(1, 0, 0).applyQuaternion(p.root.quaternion); // the head lies across the handle, in the plane of the swing
    pick.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(wd, side), wd, side));
  };
  const talkArms = (p, r, l) => { p.head.rotation.x = p.hat.rotation.x = 0; p.head.position.set(0, 0, 0); p.hat.position.set(0, 0, 0); reach(p, 'r', r); reach(p, 'l', l); };
  // steps on the spot while the root moves: the feet go back and forth, lifted by the walk's own bob
  const walkLegs = (p, ph, on) => legIK(p, [[-0.09, 0.22 * on * Math.sin(ph)], [0.09, -0.22 * on * Math.sin(ph)]]);
  const tag = (p = P) => () => p.root.position.clone().add(V(0, 1.98, 0));
  const back = Math.PI; // facing the rock
  const near = move(V(0.5, 1.55, 3.5), V(0.05, 1.25, -1), V(0.2, 1.5, 3.0), V(0.05, 1.25, -1), 44), SW = (u, a, n, len) => { const x = clamp01((u - a) / len) * n, f = x % 1; return x >= n ? 0 : f < 0.62 ? 1 - ease(f / 0.62) : ease((f - 0.62) / 0.38) ** 2; };
  const base = { group: g, indoor: 1, radius: 6 };

  return {
    ask: {
      ...base, phase: 0.2, cam: move(V(2.0, 1.75, 0.75), V(-0.05, 1.42, -1.5), V(1.95, 1.65, 0.45), V(-0.05, 1.42, -1.5), 54),
      update(t, u, line, d) { clear(t); P.root.position.set(0.05, 0.05, -1.2); P.root.rotation.y = back; const n = 2, k = SW(u, 0, n, 0.8); swing(P, k); const s = (u * n) / 0.8, last = (Math.min(n, Math.floor(s)) * 0.8 / n) * d; if (s >= 1) { chips.at(t - last); spark.at(t - last); } },
      hits: () => [[0.4, 'anvil'], [0.8, 'anvil']],
    },
    teller: {
      ...base, name: tag(), cam: near,
      update(t, u) { clear(t); P.root.position.set(0, 0.05, -0.8); const k = ramp(u, 0.6, 0.75); talk(P, t, { r: V(lerp(0.42, 0.36, k), lerp(0.8, 1.28, k), lerp(0.25, 0.44, k)), l: V(-0.4, 0.95 + 0.1 * Math.sin(t * 2), 0.3) }); pick.visible = true; pick.position.set(0.95, 0.52, -1.1); pick.rotation.set(-0.3, 0.6, -0.25); },
    },
    fire: {
      ...base, cam: move(V(0.5, 1.75, 4.7), V(0, 1.3, -1.8), V(0.2, 1.8, 5.9), V(0, 1.3, -1.6), 44),
      update(t, u) {
        clear(t);
        pile.visible = true; logs.forEach((m, i) => { m.visible = u > 0.02 + 0.3 * (i / logs.length); });
        const f = ramp(u, 0.42, 0.62); F.at(t, f); smoke.at(t, ramp(u, 0.6, 0.75)); setFace(t, { hot: 0.25 * f });
        // everybody out, toward us and past
        [P, ...Q].forEach((p, i) => { const k = span(u, 0.6 + 0.04 * i, 0.98), x = [0.95, -1.05, -1.35][i], z0 = [-0.75, -0.7, 0.15][i]; p.root.visible = true; p.root.position.set(lerp(x, x * 0.6, k), 0.05 + 0.03 * Math.abs(Math.sin(t * 9 + i)) * (k > 0 ? 1 : 0), lerp(z0, 2.9, k)); p.root.rotation.y = k > 0 ? 0 : i ? back - 0.7 : back + 0.7; talk(p, t + i, { r: V(0.36, 1.1 + 0.1 * Math.sin(t * 9 + i) * (k > 0 ? 1 : 0), 0.36), l: V(-0.36, 1.1 - 0.1 * Math.sin(t * 9 + i) * (k > 0 ? 1 : 0), 0.36), on: 0.3 }); walkLegs(p, t * 9 + i, k > 0 ? 1 : 0); });
      },
      notes: [note('Out! The smoke kills', V(0, 2.75, -1.6), 0.66, 1, { kind: 'bad', free: true })],
    },
    heat: {
      ...base, cam: move(V(0.5, 1.7, 3.4), V(0, 1.5, -2.2), V(0.1, 1.6, 2.1), V(0, 1.5, -2.2), 44),
      update(t, u) { clear(t); P.root.visible = false; pile.visible = true; F.at(t, 1 - 0.35 * ramp(u, 0.5, 0.9)); smoke.at(t, 0.6); setFace(t, { hot: lerp(0.3, 1, ramp(u, 0, 0.5)), open: ramp(u, 0.52, 0.92) * 0.85 }); },
      notes: [note('It swells', V(0, 2.7, -2.1), 0.2, 0.46), note('It cracks', V(0.2, 2.7, -2.1), 0.72, 1, { kind: 'good' })],
      hits: () => [[0.6, 'chisel'], [0.72, 'chisel'], [0.84, 'thud']],
    },
    water: {
      ...base, cam: move(V(1.6, 1.8, 1.85), V(-0.15, 1.35, -1.2), V(1.52, 1.7, 1.55), V(-0.15, 1.35, -1.3), 54),
      update(t, u, line, d) {
        clear(t);
        const at = 0.36, k = ramp(u, 0.2, at), s = (u - at + 0.02) * d;
        embers.visible = true; P.root.position.set(-0.12, 0.05, -0.1); P.root.rotation.y = back - 0.75; // half turned to us, so that the bucket shows
        P.body.rotation.set(lerp(-0.1, 0.28, k), 0, 0);
        const c = V(0, lerp(0.95, 1.3, k), lerp(0.4, 0.56, k));
        talkArms(P, c.clone().add(V(0.17, 0, 0)), c.clone().add(V(-0.17, 0, 0)));
        P.root.updateMatrixWorld(true);
        bucket.visible = true; bucket.position.copy(P.root.localToWorld(c.clone().add(V(0, 0.02, 0.06)))); bucket.quaternion.copy(P.root.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(lerp(0, 1.5, k), 0, 0)));
        const from = bucket.position.clone();
        water.forEach(({ m, a, b: q, c: w }) => { const f = s * 1.5 - 0.18 * w; m.visible = f > 0 && f < 0.62 + 0.1 * q; if (!m.visible) return; const v = f / 0.65; m.position.set(from.x - 0.2 * v + a * (0.2 + 1.9 * v), from.y + (0.9 + 1.4 * q) * v - 1.1 * v * v, lerp(from.z - 0.2, -2.2, v)); m.scale.set(1, 1, 4.2); m.rotation.x = Math.atan2(0.9 + 1.4 * q - 2.2 * v, from.z + 2) * 1; });
        const cool = ramp(u, at + 0.04, 0.8); setFace(t, { hot: 0.8 * (1 - cool), open: lerp(0.8, 1.5, ramp(u, at + 0.05, at + 0.2)), wet: cool }); steam.at(t, during(u, at + 0.03, 1.2, 0.08) * (1 - 0.6 * ramp(u, 0.7, 1)));
      },
      notes: [note('Cracks again', V(0.1, 2.8, -2.1), 0.62, 1, { kind: 'good', free: true })],
      hits: () => [[0.42, 'splash'], [0.5, 'chisel'], [0.58, 'chisel']],
    },
    pick: {
      ...base, name: null, cam: move(V(2.0, 1.8, 0.95), V(0.0, 1.3, -1.5), V(1.95, 1.7, 0.7), V(0.0, 1.3, -1.5), 54),
      update(t, u, line, d) {
        clear(t);
        const n = 3, a = 0.1, len = 0.8, k = SW(u, a, n, len), hit = clamp01((u - a) / len) * n, done = Math.floor(hit);
        P.root.position.set(0.15, 0.05, -0.92); P.root.rotation.y = back + 0.1; swing(P, k);
        setFace(t, { open: 1.5, wet: 1, gone: clamp01((u - a - len / n) / 0.62) * 7 });
        if (done >= 1) { const last = (a + (done * len) / n) * d; chips.at(t - last); }
      },
      notes: [note('In pieces', V(-0.9, 1.1, -0.9), 0.6, 1, { kind: 'good', free: true })],
      hits: () => [1, 2, 3].flatMap((i) => [[0.1 + (i * 0.8) / 3, 'chisel'], [Math.min(1, 0.14 + (i * 0.8) / 3), 'thud']]),
    },
    wood: {
      ...base, cam: move(V(0.6, 1.8, 4.4), V(0, 1.3, -1.6), V(0.2, 1.7, 3.8), V(0, 1.3, -1.6), 44),
      update(t, u) {
        clear(t); P.root.visible = false;
        // fire after fire: the pile burns down and is there again, the face goes back
        const k = Math.min(2.999, u * 3), i = Math.floor(k), f = k - i;
        pile.visible = true; logs.forEach((m, j) => { m.visible = j / logs.length < 1 - 0.85 * ramp(f, 0.4, 0.95); });
        F.at(t, during(f, 0.12, 0.96, 0.12)); smoke.at(t, 0.5); setFace(t, { hot: 0.8 * during(f, 0.15, 1, 0.2), open: 0.9, gone: 2.4 * (i + ramp(f, 0.72, 1)), tidy: true });
      },
      notes: [note('Fire after fire', V(0, 2.8, -1.6), 0.1, 1, { free: true })],
    },
    joke: {
      ...base, name: tag(), cam: move(V(0.4, 1.65, 4.5), V(0, 1.2, -0.5), V(0.2, 1.6, 4.0), V(0, 1.2, -0.5), 44),
      update(t, u) {
        clear(t);
        pile.visible = true; logs.forEach((m, i) => { m.visible = i < 9; }); F.at(t, 0.55); setFace(t, { hot: 0.3, open: 0.6 });
        P.root.position.set(0.0, 0.05, 0.25); P.root.rotation.y = lerp(back - 0.5, 0.25, ramp(u, 0.1, 0.32));
        [P, ...Q].forEach((p, i) => { p.root.visible = true; const w = 0.03 * Math.sin(t * 9 + i); if (i) { p.root.position.set(i > 1 ? 1.15 : -1.15, 0.05, -0.6); p.root.rotation.y = back + (i > 1 ? 0.75 : -0.75); } talk(p, t + i, { r: V(0.16 + w, 1.12, 0.46), l: V(-0.16 + w, 1.12, 0.46), on: i ? 0.4 : 1 }); });
      },
    },
    end: {
      ...base, name: null, cam: move(V(0.4, 1.6, 4.3), V(0.03, 1.22, -0.5), V(0.2, 1.55, 3.9), V(0.03, 1.22, -0.5), 44),
      update(t) { clear(t); pile.visible = true; logs.forEach((m, i) => { m.visible = i < 9; }); F.at(t, 0.55); setFace(t, { hot: 0.3, open: 0.6 }); P.root.position.set(0, 0.05, 0.2); talk(P, t, { r: V(0.46 + 0.07 * Math.sin(t * 8), 1.62, 0.22), l: V(-0.4, 0.8, 0.24) }); },
    },
  };
}
