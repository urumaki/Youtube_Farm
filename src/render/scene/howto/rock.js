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

  // the face: one rough skin of small triangles, whole at first. Each triangle belongs to one of the pieces (the nearest seed), so the cracks between
  // them are jagged and nothing shows before they open.
  const face = group(g, 0, 0, -2.4), NX = 24, NY = 18, FW = 4.6, FH = 3.5;
  const SEEDS = [[0.5, 1.95, 0], [0.52, 1.4, 0], [-0.3, 1.42, 1], [-0.25, 2.15, 2], [1.28, 1.6, 3], [0.65, 2.7, 4], [0.45, 0.65, 5], [-0.45, 0.62, 6], [-1.0, 1.85, 7], [-1.15, 1.05, 8], [1.35, 0.7, 9], [-0.35, 2.95, 10], [1.45, 2.6, 11], [2.05, 1.9, 12], [2.0, 0.4, 13], [-1.2, 2.75, 14], [-1.35, 0.25, 15], [-1.95, 1.6, 16], [-2.1, 2.6, 17], [-2.05, 0.7, 18], [2.1, 3.1, 19]];
  const vert = (i, j) => { const e = i > 0 && i < NX && j > 0 && j < NY ? 1 : 0, x = (i / NX - 0.5) * FW + e * (rand01('fx', i, j) - 0.5) * 0.13, y = (j / NY) * FH + e * (rand01('fy', i, j) - 0.5) * 0.13; return [x, y, 0.1 + 0.09 * Math.sin(2.1 * x + 1.3 * y) + 0.07 * Math.sin(3.7 * y - 1.9 * x + 2) + 0.13 * (rand01('fz', i, j) - 0.5)]; };
  const nearest = (x, y) => SEEDS.reduce((q, o) => { const d = Math.hypot(x - o[0], y - o[1]); return d < q[0] ? [d, o[2]] : q; }, [9, 0])[1], heart = (x, y) => Math.exp(-(x * x + (y - 1.3) ** 2) * 0.45);
  const tris = [], sides = new Map(); // a side of a triangle -> the pieces that share it
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    for (const c of (i + j) % 2 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) {
      const ij = c.map((k) => q[k]), v = ij.map((k) => vert(...k)), id = nearest((v[0][0] + v[1][0] + v[2][0]) / 3, (v[0][1] + v[1][1] + v[2][1]) / 3);
      tris.push({ id, v, tone: 0.84 + 0.28 * rand01('ft', tris.length) });
      for (let k = 0; k < 3; k++) { const a = ij[k], b2 = ij[(k + 1) % 3], key = [a, b2].map((o) => o.join()).sort().join('|'); if (!sides.has(key)) sides.set(key, []); sides.get(key).push({ id, a: v[k], b: v[(k + 1) % 3] }); }
    }
  }
  const DEEP = 0.5, stone = std('#ffffff', { roughness: 0.95, flatShading: true, vertexColors: true }), TONE = new THREE.Color('#7b736a'), FRESH = new THREE.Color('#6b665f'), RED = new THREE.Color('#d1421a');
  const blocks = Array.from({ length: 20 }, (_, id) => {
    const mine = tris.filter((x) => x.id === id), n = mine.length * 3, cx = mine.reduce((q, x) => q + x.v[0][0] + x.v[1][0] + x.v[2][0], 0) / n, cy = mine.reduce((q, x) => q + x.v[0][1] + x.v[1][1] + x.v[2][1], 0) / n, pos = [], tone = [];
    for (const { v, tone: k } of mine) for (const q of v) { pos.push(q[0] - cx, q[1] - cy, q[2]); tone.push([k, 0, heart(q[0], q[1])]); }
    for (const e of sides.values()) { const my = e.filter((x) => x.id === id); if (my.length !== 1) continue; const { a, b: c } = my[0], A = [a[0] - cx, a[1] - cy], C = [c[0] - cx, c[1] - cy], B = 0.82; const mid = (o, P) => { const j = (k) => rand01('side', id, Math.round(o[0] * 500), Math.round(o[1] * 500), k), q = 0.8 + 0.34 * j('r'); return [P[0] * q, P[1] * q, lerp(o[2], -DEEP, 0.3 + 0.4 * j('z'))]; }, F0 = [...A, a[2]], G0 = [...C, c[2]], F1 = mid(a, A), G1 = mid(c, C), F2 = [A[0] * B, A[1] * B, -DEEP], G2 = [C[0] * B, C[1] * B, -DEEP]; for (const q of [F0, G1, G0, F0, F1, G1, F1, G2, G1, F1, F2, G2]) { const o = q === F0 || q === F1 || q === F2 ? a : c; pos.push(...q); tone.push([0.9 + 0.2 * rand01('fs', pos.length), 1, heart(o[0], o[1])]); } }
    for (const { v } of mine) for (const q of [v[0], v[2], v[1]]) { pos.push((q[0] - cx) * 0.82, (q[1] - cy) * 0.82, -DEEP); tone.push([1, 1, 0]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); geo.computeVertexNormals();
    const o = mesh(geo, stone, face, cx, cy, 0); o.frustumCulled = false;
    return { o, geo, z0: pos.filter((_, i) => i % 3 === 2), tone, c: [cx, cy], near: heart(cx, cy), r: rand01('face', id, 'r') };
  });
  // the cracks before they open: a dark line along the joints, drawn outwards from the middle
  const joints = [...sides.values()].filter((e) => e.length === 2 && e[0].id !== e[1].id).map((e, i) => { const { a, b: c } = e[0], mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2; return { a, c, ids: [e[0].id, e[1].id], far: Math.hypot(mx - 0.2, my - 1.5) + 0.3 * rand01('fj', i) }; }).sort((x, y) => x.far - y.far);
  const crackM = new THREE.MeshBasicMaterial({ color: '#0d0806', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), crack = mesh(new THREE.BufferGeometry(), crackM, face), cp = new Float32Array(joints.length * 18);
  crack.geometry.setAttribute('position', new THREE.BufferAttribute(cp, 3)); crack.castShadow = crack.receiveShadow = false; crack.frustumCulled = false;
  const inside = mesh(new THREE.PlaneGeometry(4.6, 3.4), new THREE.MeshBasicMaterial({ color: '#ff5a1c' }), face, 0, 1.7, -0.36);
  inside.castShadow = false;
  { const p = rough(4.6, 3.6, 14, 11, 'behind', 0.22); p.computeVertexNormals(); mesh(p, std('#857a6c', { roughness: 0.95, flatShading: true }), face, 0, 1.7, -0.62); } // the fresh rock that shows once the pieces are down
  // where each loose piece comes to rest: x, y, z, how it turns, seconds in the air
  const REST = { 0: [0.55, 0.27, 0.98, [1.5, 0.05, 0.12], 0.66], 1: [-0.12, 0.3, 0.62, [1.1, 0.4, -0.5], 0.5], 2: [-0.32, 0.34, 1.0, [1.9, -0.5, 0.4], 0.6], 3: [1.4, 0.32, 0.66, [1.3, -0.4, 0.5], 0.52], 4: [0.95, 0.78, 0.86, [1.8, 0.6, 0.3], 0.62] };
  /** run: how far the cracks have run (0..1); open: how wide; swell: the hot middle comes forward, all of it as one until `apart` lets each part go its own way; hot: its red; glow: the cracks' own; soot, wet: darker; fall: piece -> seconds since it came loose. */
  const setFace = (t, { run = 0, open = 0, swell = 0, glow = 0, soot = 0, wet = 0, fall = null, tidy = false, apart = 1, hot = 0 }) => {
    const col = new THREE.Color(), s = blocks.map((_, i) => (fall && REST[i] ? fall(i) : -1)), part = (i) => swell * lerp(1, 0.35 + 1.3 * (blocks[i]?.r ?? 0.5), apart); // each part swells its own way
    blocks.forEach((k, i) => {
      const P0 = k.geo.attributes.position, C = k.geo.attributes.color, e = open * k.near;
      k.tone.forEach(([tn, in_, h], q) => { P0.array[q * 3 + 2] = k.z0[q] + part(i) * h; col.copy(in_ ? FRESH : TONE).multiplyScalar(tn * (in_ ? 1 : (1 - 0.6 * soot * Math.min(1, h * 1.3)) * (1 - 0.25 * wet * h))); if (hot && !in_) col.lerp(RED, 0.62 * hot * h * h); C.array[q * 3] = col.r; C.array[q * 3 + 1] = col.g; C.array[q * 3 + 2] = col.b; });
      P0.needsUpdate = C.needsUpdate = true;
      k.o.visible = true; k.o.position.set(k.c[0] * (1 + 0.012 * e), k.c[1], 0.12 * e * k.r); k.o.scale.set(1 - 0.08 * e, 1 - 0.08 * e, 1); k.o.rotation.set(0.05 * e * (k.r - 0.5), 0.06 * e * (0.5 - k.r), 0);
      if (s[i] > 0) { const [x, y, z, w, T] = REST[i], f = Math.min(1, s[i] / T), q = f * f; k.o.visible = !(tidy && f >= 1); k.o.position.set(lerp(k.c[0], x, f), lerp(k.c[1], y, q), z * Math.pow(f, 0.7)); k.o.rotation.set(w[0] * q, w[1] * q, w[2] * q); k.o.scale.setScalar(0.92); }
    });
    const n = Math.round(joints.length * run), W = 0.012 + 0.014 * run;
    crack.visible = n > 0; crack.geometry.setDrawRange(0, n * 6);
    joints.forEach(({ a, c, ids }, i) => {
      const off = i >= n || s[ids[0]] > 0 || s[ids[1]] > 0, dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1, w = W * (1 - 0.55 * (i / joints.length)), nx = (-dy / l) * w, ny = (dx / l) * w, ex = (dx / l) * w * 0.7, ey = (dy / l) * w * 0.7, sw = Math.max(part(ids[0]), part(ids[1])), za = a[2] + 0.02 + sw * heart(a[0], a[1]), zc = c[2] + 0.02 + sw * heart(c[0], c[1]);
      cp.set(off ? new Array(18).fill(0) : [a[0] - ex + nx, a[1] - ey + ny, za, a[0] - ex - nx, a[1] - ey - ny, za, c[0] + ex - nx, c[1] + ey - ny, zc, a[0] - ex + nx, a[1] - ey + ny, za, c[0] + ex - nx, c[1] + ey - ny, zc, c[0] + ex + nx, c[1] + ey + ny, zc], i * 18);
    });
    crack.geometry.attributes.position.needsUpdate = true;
    crackM.color.set('#0d0806').lerp(col.set('#d9480f'), glow); inside.visible = open > 0.02 && !s.some((x) => x > 0); inside.material.color.set('#0d0806').lerp(col, glow);
  };
  // ---- the logs piled against it, the fire, the steam
  const pile = group(g, 0, 0, -1.45), logs = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) { const across = r % 2, m = mesh(cylGeo(0.12, 0.13, across ? 1.9 : 1.0, 9).rotateZ(Math.PI / 2), i % 3 ? M.trunk : M.wood, pile); if (across) m.position.set(0.05 * (i % 2), 0.14 + r * 0.235, -0.45 + i * 0.22); else { m.position.set(-0.75 + i * (1.5 / Math.max(1, 5 - r)), 0.14 + r * 0.235, 0); m.rotation.y = Math.PI / 2; } logs.push(m); }
  const F = blaze(pile, { spots: [[-0.6, 0, 0.75], [0, 0.1, 1.0], [0.6, 0, 0.8], [-0.25, 0.3, 0.7], [0.35, 0.35, 0.6], [0.05, -0.25, 1.1]], y: 0.35, power: 30, light: V(0, 0.9, 0.9), key: 'minefire' });
  const smokeAt = V(0, 1.7, -1.4), smoke = puffs(g, { at: smokeAt, n: 16, r: 0.7, size: 0.55, rise: 1.7, color: '#4b443e', opacity: 0.4, key: 'minesmoke' });
  const black = puffs(g, { at: V(0, 2.15, -0.7), n: 34, r: 1.5, size: 0.75, rise: 0.75, color: '#1b1613', opacity: 0.85, speed: 0.3, key: 'mineblack' }); // it gathers under the roof
  const dustAt = V(0.5, 0.25, -1.4), dust = puffs(g, { at: dustAt, n: 16, r: 0.6, size: 0.42, rise: 0.9, color: '#a89c8b', opacity: 0.4, speed: 0.7, key: 'minedust' });
  const steam = puffs(g, { at: V(0, 0.8, -1.45), n: 24, r: 0.9, size: 0.6, rise: 2.4, opacity: 0.42, speed: 0.6, key: 'minesteam' });
  const embers = group(g, 0, 0, -1.4), ash = std('#2a2522', { roughness: 1, flatShading: true }), glowM = std('#2a0f08', { roughness: 1, flatShading: true, emissive: '#ff4a12', emissiveIntensity: 0.3 });
  for (let i = 0; i < 90; i++) { const a = rand01('ember', i) * 6.28, r = Math.sqrt(rand01('ember', i, 'r')), m = mesh(new THREE.IcosahedronGeometry(0.035 + 0.055 * rand01('ember', i, 's'), 0), i % 5 ? ash : glowM, embers, 1.05 * r * Math.cos(a), 0.1, 0.55 * r * Math.sin(a)); m.rotation.set(i, i * 2, 0); }
  const torch = group(g); mesh(cylGeo(0.02, 0.026, 0.62, 8), M.wood, torch, 0, 0, 0); mesh(cylGeo(0.05, 0.035, 0.14, 10), M.woodDark, torch, 0, 0.34, 0); const TF = blaze(torch, { spots: [[0, 0, 0.34], [0.02, 0.02, 0.24]], y: 0.38, power: 2.2, light: V(0, 0.2, 0.2), key: 'minetorch' });
  const carried = [0, 1].map(() => mesh(cylGeo(0.12, 0.13, 1.0, 9).rotateZ(Math.PI / 2), M.trunk, g));
  const stack = group(g); for (let q = 0; q < 6; q++) for (let c = 0; c < 4; c++) mesh(cylGeo(0.115, 0.125, 1.05, 10).rotateX(Math.PI / 2), (q + c) % 3 ? M.trunk : M.wood, stack, 0.72 + 0.24 * c + (q % 2 ? 0.06 : 0), 0.17 + 0.225 * q, 0.95 + 0.06 * (rand01('stack', q, c) - 0.5));
  // ---- people: the miner who tells it, two mates; a bucket and its water; a pick
  const P = makeTeller(M, teller), Q = [makeTeller(M, { job: 'miner', level: 0 }), makeTeller(M, { job: 'miner', level: 0 })];
  g.add(P.root, ...Q.map((q) => q.root));
  // the rival: the same trade, another tunic, no name; a pick of their own, whose head comes off
  const R = makeTeller(M, { job: 'miner', level: 0 }), dark = std('#2c2624', { roughness: 0.95 }); g.add(R.root); R.tunic.color.set('#6e2a1b'); R.hat.traverse((o) => { if (o.isMesh) o.material = dark; });
  const headGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.34, -0.09); s.quadraticCurveTo(0, 0.08, 0.34, -0.09); s.quadraticCurveTo(0, -0.02, -0.34, -0.09); return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 1 }).translate(0, 0, -0.02); })();
  const makePick = () => { const k = group(g); mesh(cylGeo(0.022, 0.026, 0.95, 8), M.wood, k, 0, 0, 0); return { k, head: mesh(headGeo, M.iron, k, 0, 0.44, 0) }; };
  const { k: pick } = makePick(), { k: pick2, head: head2 } = makePick(), bent = group(g), loose = mesh(headGeo, M.iron, g), crumb = mesh(new THREE.DodecahedronGeometry(0.075, 0), std('#a39a90', { roughness: 0.95, flatShading: true }), g);
  // the teller's own pick: its point is curled up like a snail
  { const s = new THREE.Shape(); s.moveTo(-0.34, -0.09); s.quadraticCurveTo(-0.1, 0.06, 0.12, 0.03); s.bezierCurveTo(0.36, 0, 0.36, -0.24, 0.2, -0.2); s.bezierCurveTo(0.27, -0.18, 0.27, -0.06, 0.12, -0.05); s.quadraticCurveTo(-0.1, -0.02, -0.34, -0.09); mesh(cylGeo(0.022, 0.026, 0.95, 8), M.wood, bent); mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 1 }).translate(0, 0, -0.02), std('#3b4047', { roughness: 0.55, metalness: 0.4, envMapIntensity: 1.6 }), bent, 0.03, 0.44, 0).scale.set(0.72, 0.85, 1); }
  const bucket = group(g); mesh(cylGeo(0.17, 0.13, 0.28, 16, 4, true), M.wood, bucket).material = std('#8a6238', { side: THREE.DoubleSide }); mesh(new THREE.TorusGeometry(0.165, 0.014, 6, 24).rotateX(Math.PI / 2), M.iron, bucket, 0, 0.08, 0); mesh(cylGeo(0.13, 0.13, 0.02, 16), M.woodDark, bucket, 0, -0.13, 0);
  const water = Array.from({ length: 260 }, (_, i) => { const m = mesh(new THREE.SphereGeometry(0.012 + 0.024 * rand01('wat', i, 's') ** 2, 8, 6), std('#7fb4c9', { roughness: 0.08, transparent: true, opacity: 0.55, envMapIntensity: 3, emissive: '#6fa9bf', emissiveIntensity: 0.3 }), g); m.castShadow = false; return { m, a: rand01('wat', i) - 0.5, b: rand01('wat', i, 'b'), c: rand01('wat', i, 'c') }; });
  const chipAt = V(0.1, 1.45, -2.0), chips = burst(g, { at: chipAt, n: 16, color: '#a39a90', size: 0.035, speed: 2.4, dir: V(0, 0.4, 1), spread: 0.9, g: 7, life: 0.7, key: 'chips' }), sparkAt = V(0.1, 1.45, -1.95), spark = burst(g, { at: sparkAt, n: 12, size: 0.018, speed: 3, dir: V(0, 0.5, 1), spread: 0.8, life: 0.4, key: 'pickspark' });
  const L = lamps(g, V(1.1, 3.0, 2.6), V(0, 1.1, -1.8), { power: 62, fill: 7, angle: 0.9 });
  const lan = group(g, -1.75, 0, 0.1); mesh(cylGeo(0.2, 0.24, 0.6, 12), M.trunk, lan, 0, 0.3, 0); mesh(cylGeo(0.06, 0.07, 0.14, 10), M.iron, lan, 0, 0.67, 0); mesh(new THREE.SphereGeometry(0.035, 10, 8).scale(1, 1.8, 1), M.flame, lan, 0, 0.8, 0).castShadow = false;
  const ll = new THREE.PointLight('#ffb869', 5, 0, 2); ll.position.set(-1.4, 1.2, 0.5); g.add(ll);
  const fillL = new THREE.PointLight('#ffc48a', 0, 0, 2); fillL.position.set(0, 1.9, 4.6); g.add(fillL); // on those who come toward us

  const HIPS = [P, ...Q, R].map((p) => p.body.position.y);
  /** Everything put away; each shot brings back what it needs. */
  const clear = (t) => { fillL.intensity = 0; for (const o of [R.root, pick2, bent, loose, crumb, pile, pick, bucket, embers, torch, stack, ...carried, ...Q.map((q) => q.root)]) o.visible = false; head2.visible = true; [P, ...Q, R].forEach((p, i) => { p.body.position.y = HIPS[i]; p.body.rotation.set(0, 0, 0); walkLegs(p, 0, 0); }); face.position.z = -2.4; face.scale.set(1, 1, 1); pile.position.z = -1.45; smokeAt.z = -1.4; logs.forEach((m) => { m.visible = true; }); chipAt.set(0.1, 1.45, -2.0); sparkAt.set(0.1, 1.45, -1.95); black.at(t, 0); dust.at(t, 0); TF.at(t, 0); P.root.visible = true; P.root.rotation.set(0, 0, 0); F.at(t, 0); smoke.at(t, 0); steam.at(t, 0); chips.at(-1); spark.at(-1); water.forEach(({ m }) => { m.visible = false; }); setFace(t, {}); L.spot.intensity = 62; };
  // the pick swung by hands at `at` against the face behind: k 0 back .. 1 on the rock
  const swing = (p, k, tool = pick) => {
    p.body.rotation.set(lerp(-0.16, 0.3, k), 0.1, 0);
    const lo = V(0.1, lerp(1.35, 1.12, k), lerp(0.18, 0.42, k)), dir = V(0, Math.cos(lerp(-0.5, 1.12, k)), Math.sin(lerp(-0.5, 1.12, k)));
    const hi = lo.clone().addScaledVector(dir, 0.3);
    talkArms(p, lo, hi);
    p.root.updateMatrixWorld(true);
    tool.visible = true; tool.position.copy(g.worldToLocal(p.root.localToWorld(lo.clone().addScaledVector(dir, 0.3))));
    const wd = dir.clone().applyQuaternion(p.root.quaternion), side = V(1, 0, 0).applyQuaternion(p.root.quaternion); // the head lies across the handle, in the plane of the swing
    tool.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(wd, side), wd, side));
  };
  const talkArms = (p, r, l) => { p.head.rotation.x = p.hat.rotation.x = 0; p.head.position.set(0, 0, 0); p.hat.position.set(0, 0, 0); reach(p, 'r', r); reach(p, 'l', l); };
  // steps on the spot while the root moves: the feet go back and forth, lifted by the walk's own bob
  const walkLegs = (p, ph, on) => legIK(p, [[-0.09, 0.22 * on * Math.sin(ph)], [0.09, -0.22 * on * Math.sin(ph)]]);
  const tag = (p = P) => () => p.root.position.clone().add(V(0, 1.98, 0));
  const back = Math.PI; // facing the rock
  const near = move(V(0.5, 1.55, 3.5), V(0.05, 1.25, -1), V(0.2, 1.5, 3.0), V(0.05, 1.25, -1), 44);
  /** The pick in a row of blows that land at `times` (shares of the shot): 0 raised, 1 on the rock. It stays a moment where it struck, then goes back up. */
  const blows = (u, times, d) => { const x = u * d; let k = 0; times.forEach((q, i) => { const s = x - q * d; if (s >= 0) k = 1 - (i === times.length - 1 ? 0.55 : 1) * ramp(s, 0.12, i === times.length - 1 ? 0.75 : 0.42); else if (s > -0.17) k = Math.max(k, (1 + s / 0.17) ** 2); }); return k; };
  const since = (u, times, d) => { const q = times.filter((x) => x <= u).pop(); return q === undefined ? -1 : (u - q) * d; };
  const RIVAL = (l, d) => [...Array.from({ length: 12 }, (_, i) => (0.25 + 0.55 * i) / d).filter((x) => x < l.word('crumb') - 0.3 / d), l.word('crumb') - 0.02, l.word('now')];
  const WORK = (l, d) => [l.word('pick'), l.word('wall'), l.word('off'), Math.max(l.word('off') + 0.75 / d, l.word('pieces') + 0.15 / d)], ALL = () => 9;
  const base = { group: g, indoor: 1, radius: 6 };

  return {
    ask: { flash: [{ of: 'heat', at: (l) => l.word('cracks'), before: 0.8, lasts: 1.6 }, { of: 'pick', at: (l) => l.word('off'), before: 0.35 }] }, // the fire on the whole rock, the first crack; then the wall comes down,
    teller: {
      ...base, name: tag(), cam: near,
      update(t, u, line, d) {
        clear(t); P.root.position.set(0.12, 0.05, -0.3); const k = ramp(u, line.word('and') - 0.02, line.word("rival's")), B = Array.from({ length: 5 }, (_, i) => (0.35 + 0.85 * i) / d);
        R.root.visible = true; R.root.position.set(-0.6, 0.05, -1.55); R.root.rotation.y = back + 0.8; swing(R, blows(u, B, d), pick2); sparkAt.set(-1.12, 1.4, -2.05); spark.at(since(u, B, d)); // at it behind the teller's back, half turned, so that the pick shows
        P.root.rotation.y = -0.1; const mine = 0.1 * Math.sin(t * 6) * during(u, 0.12, line.word('and'), 0.05), hand = V(0.4, 1.14 + 0.05 * Math.sin(t * 3), 0.4);
        talk(P, t, { r: hand, l: V(-lerp(0.42, 0.5, k), lerp(0.82, 1.32, k), lerp(0.34, -0.12, k)), turn: -0.25 * k }); /* a thumb over the shoulder */
        P.root.updateMatrixWorld(true); bent.visible = true; bent.position.copy(g.worldToLocal(P.r.hand.getWorldPosition(V()))).add(V(0.03, 0.08, 0.04)); bent.rotation.set(0.05, -0.1, -0.3 + mine); // held up for us to see
      },
      hits: (l, d) => Array.from({ length: 5 }, (_, i) => [(0.35 + 0.85 * i) / d, 'anvil']).filter(([u]) => u < 0.97),
    },
    rival: { // blow after blow; one crumb falls; then the head flies off the handle
      ...base, name: null, cam: move(V(1.75, 1.7, -0.1), V(-0.75, 1.3, -1.75), V(1.7, 1.65, 0.0), V(-0.6, 1.12, -1.55), 54),
      update(t, u, line, d) {
        clear(t); P.root.visible = false; L.spot.intensity = 90;
        const c = line.word('crumb'), last = line.word('now'), B = RIVAL(line, d), s = since(u, B, d), off = (u - last) * d, look = ramp(off, 0.5, 0.95);
        R.root.visible = true; R.root.position.set(-0.8, 0.05, -1.2); sparkAt.set(-0.75, 1.45, -1.95); R.root.rotation.y = back; chips.at(-1); spark.at(s);
        swing(R, off > 0 ? 1 - ramp(off, 0.1, 0.5) * 0.75 : blows(u, B, d), pick2);
        const f = (u - c) * d; crumb.visible = f > 0; { const q = Math.min(1, f / 0.55); crumb.position.set(-0.7 + 0.45 * q, lerp(1.45, 0.08, q * q), -2.0 + 0.75 * q); crumb.rotation.set(q * 7, q * 4, 0); }
        if (off <= 0) return;
        // the head turns over in the air, rings on the floor and lies there; the miner looks at a stick
        head2.visible = false; loose.visible = true;
        const q = Math.min(1, off / 0.75), hop = 0.12 * Math.sin(Math.PI * span(off, 0.75, 0.98)); loose.position.set(-0.75 + 0.75 * q, lerp(1.5, 0.07, q * q) + 1.5 * q * (1 - q) + hop, -1.95 + 0.35 * q); loose.rotation.set(lerp(0, Math.PI * 3.5, Math.min(1, off / 0.98)), 0.6 * q, 3.4 * q);
        if (look > 0) { R.body.rotation.set(lerp(R.body.rotation.x, 0.05, look), lerp(0.1, 0, look), 0); R.root.rotation.y = back - 1.55 * look; const lo = V(0.16, 1.05, 0.42), hi = V(0.05, 1.25, 0.46); talkArms(R, V(lerp(0.1, 0.16, look), lerp(1.28, 1.05, look), lerp(0.24, 0.46, look)), V(lerp(0.1, -0.1, look), lerp(1.5, 1.24, look), lerp(0.1, 0.52, look))); R.head.rotation.x = R.hat.rotation.x = 0.22 * look; R.root.updateMatrixWorld(true); const a = g.worldToLocal(R.r.hand.getWorldPosition(V())), b3 = g.worldToLocal(R.l.hand.getWorldPosition(V())), dr = b3.clone().sub(a).normalize(); pick2.position.copy(a).add(b3).multiplyScalar(0.5).addScaledVector(dr, 0.1); pick2.quaternion.setFromUnitVectors(V(0, 1, 0), dr); }
      },
      notes: [note('All day', V(-0.8, 2.35, -1.7), 0.04, (l) => l.word('one') - 0.02, { free: true }), note('One crumb', () => crumb.position.clone().add(V(0, 0.12, 0)), (l) => l.word('crumb') + 0.02, (l) => l.word('now') - 0.02)],
      hits: (l, d) => [...RIVAL(l, d).map((x) => [x, 'anvil']), [Math.min(0.98, l.word('now') + 0.75 / d), 'clang']],
    },
    fire: {
      ...base, cam: move(V(0.5, 1.75, 4.7), V(0, 1.4, -1.8), V(0.2, 1.8, 5.9), V(0, 1.45, -1.6), 44),
      update(t, u, line, d) {
        clear(t);
        const lit = line.word('light'), out = line.word('everybody'), f = ramp(u, lit + 0.08, lit + 0.2), put = lit - 0.13;
        pile.visible = true; F.at(t, 0.7 * f); smoke.at(t, 0.8 * f); black.at(t, ramp(u, out, line.word('smoke'))); setFace(t, { soot: 0.5 * f });
        const turn = ramp(u, out, out + 0.32 / d), go = span(u, out + 0.1 / d, 0.99), step = go > 0 && go < 1 ? 1 : 0;
        [P, Q[0]].forEach((p, i) => { // one brings the last log, the other lights the pile; then both out, toward us and past
          const x0 = [0.92, -0.82][i], from = line.word('pile') - 0.02, come = i ? ramp(u, from, put) : 1, tell = i ? 0 : 1 - ramp(u, from - 0.05, from + 0.03), z0 = lerp(1.5, [-0.7, -0.5][i], come), th = i ? back - 0.75 * ramp(come, 0.6, 1) : lerp(back + 0.75, 2 * back - 0.2, tell), w = Math.max(step, i && come > 0 && come < 1 ? 1 : 0), ph = t * 9 + i * 2;
          p.root.visible = true; p.root.position.set(lerp(x0, [1.5, -1.5][i], go), 0.05 + 0.03 * Math.abs(Math.sin(ph)) * w, lerp(z0, [3.3, 2.9][i], go)); p.root.rotation.y = lerp(th, i ? -0.2 : 2 * back + 0.2, turn); fillL.intensity = 9 * turn;
          const swingA = 0.1 * Math.sin(ph) * w, near2 = i ? 0 : during(u, lit - 0.12, lit + 0.16, 0.08), carry = i ? 1 - ramp(u, put, put + 0.08) : 0;
          talk(p, t + i, { r: i ? V(lerp(0.36, 0.3, carry), lerp(1.05 + swingA, 1.02, carry), lerp(0.32, 0.46, carry)) : V(0.3, lerp(1.2, 0.98, near2), lerp(0.36, 0.56, near2)), l: V(i ? lerp(-0.36, -0.3, carry) : -0.36, lerp(1.05 - swingA, 1.02, carry), lerp(0.32, 0.46, carry)), on: i ? 0.3 : lerp(0.3, 1, tell), lean: 0.14 * near2 });
          walkLegs(p, ph, w);
          if (i) { p.root.updateMatrixWorld(true); const m = carried[i - 1], k = ramp(u, put, put + 0.07); m.visible = true; m.position.copy(g.worldToLocal(p.root.localToWorld(V(0, 1.02, 0.52)))).lerp(V(-0.1, 1.02, -1.4), k); m.position.y += 0.1 * Math.sin(Math.PI * k); if (u > put + 0.07) m.position.set(-0.1, 1.02, -1.4); m.rotation.y = lerp(p.root.rotation.y, back + 0.08, k); }
          else { p.root.updateMatrixWorld(true); torch.visible = true; TF.at(t, 1); torch.position.copy(g.worldToLocal(p.root.localToWorld(V(0.3, lerp(1.2, 0.98, near2) + 0.14, lerp(0.42, 0.68, near2))))); torch.quaternion.setFromAxisAngle(V(0, 1, 0), th).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(u > lit ? 1.75 : lerp(0.15, 1.75, near2), 0, 0))); const thr = ease(span(u, lit - 0.03, lit + 0.05)); if (thr > 0) torch.position.lerp(V(0.2, 0.46, -1.1), thr); torch.visible = u < lit + 0.2; TF.at(t, 1 - ramp(u, lit + 0.05, lit + 0.12)); } // the torch is pushed into the foot of the pile and stays there, as he left it, until the fire hides it
        });
      },
      notes: [note('Out! The smoke kills', V(0, 1.95, -1.6), (l) => l.word('gets'), 1, { kind: 'bad', free: true })],
      hits: (l) => [[l.word('light') - 0.06, 'thud']],
    },
    heat: {
      ...base, cam: move(V(1.7, 1.75, 1.5), V(0.05, 1.45, -2.2), V(1.25, 1.65, 0.75), V(0.1, 1.55, -2.2), 50),
      update(t, u, line, d) {
        clear(t); P.root.visible = false; L.spot.intensity = 80;
        const c = line.word('cracks'), n = clamp01((u - c) / (1 - c) / 0.75);
        pile.visible = true; F.at(t, 0.5); smoke.at(t, 0.3);
        setFace(t, { soot: ramp(u, 0, 0.4), swell: 0.55 * ramp(u, line.word('swells') - 0.05, c - 0.08), hot: ramp(u, 0.08, line.word('swells') + 0.1), apart: ramp(u, c - 0.005, c + 0.05), run: 0.62 * Math.min(1, (Math.floor(n * 5) + ease(((n * 5) % 1) * 2)) / 5), glow: 0.22 });
        chipAt.set(0.25, 1.6, -1.85); chips.at((u - c) * d);
      },
      notes: [note('It swells', V(0, 2.55, -2.0), (l) => l.word('swells') - 0.02, (l) => l.word('part')), note('It cracks', V(0.2, 2.65, -2.1), (l) => l.word('cracks'), 1, { kind: 'good' })],
      hits: (l) => { const c = l.word('cracks'), e = (1 - c) * 0.75; return [[c, 'thud'], [c + 0.2 * e, 'chisel'], [c + 0.4 * e, 'chisel'], [c + 0.6 * e, 'chisel']]; },
    },
    water: {
      ...base, cam: move(V(1.6, 1.8, 1.85), V(-0.05, 1.4, -1.2), V(1.52, 1.7, 1.45), V(0.05, 1.45, -1.4), 54),
      update(t, u, line, d) {
        clear(t); L.spot.intensity = 85;
        const at = line.word('cold'), k = ramp(u, at - 0.14, at), s = (u - at + 0.02) * d, ag = line.word('cracks');
        embers.visible = true; P.root.position.set(-0.32, 0.05, -0.1); P.root.rotation.y = back - 0.6; // half turned to us, so that the bucket shows
        P.body.rotation.set(lerp(-0.1, 0.28, k), 0, 0);
        const c = V(0, lerp(0.95, 1.3, k), lerp(0.4, 0.56, k));
        talkArms(P, c.clone().add(V(0.17, 0, 0)), c.clone().add(V(-0.17, 0, 0)));
        P.root.updateMatrixWorld(true);
        bucket.visible = true; bucket.position.copy(P.root.localToWorld(c.clone().add(V(0, 0.02, 0.06)))); bucket.quaternion.copy(P.root.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(lerp(0, 1.5, k), 0, 0)));
        const from = bucket.position.clone();
        water.forEach(({ m, a, b: q, c: w }) => { const f = s * 1.5 - 0.22 * w; m.visible = f > 0 && f < 0.62 + 0.1 * q; if (!m.visible) return; const v = f / 0.65; m.position.set(from.x + 0.25 * v + a * (0.2 + 1.2 * v), from.y + (0.9 + 1.4 * q) * v - 1.1 * v * v, lerp(from.z - 0.2, -2.2, v)); m.scale.set(1, 1, 3.4); m.rotation.x = Math.atan2(0.9 + 1.4 * q - 2.2 * v, from.z + 2) * 1; });
        const cool = ramp(u, at + 0.04, at + 0.2), more = ramp(u, ag, ag + 0.16);
        glowM.emissiveIntensity = lerp(0.34, 0.05, cool) + 0.04 * Math.sin(t * 7) * (1 - cool); // the embers go out
        setFace(t, { soot: 1, swell: 0.5 * (1 - ramp(u, at + 0.05, line.word('shrinks') + 0.15)), glow: 0.22 * (1 - cool), wet: cool, run: 0.62 + 0.38 * more, open: 0.9 * more }); steam.at(t, during(u, at + 0.03, 1.3, 0.08) * (1 - 0.75 * ramp(u, ag - 0.12, ag + 0.05)));
        chipAt.set(0.35, 1.6, -2.0); chips.at((u - ag) * d);
      },
      notes: [note('Cracks again', V(0.1, 2.8, -2.1), (l) => l.word('cracks'), 1, { kind: 'good', free: true })],
      hits: (l) => { const c = l.word('cracks'); return [[l.word('cold') + 0.05, 'splash'], [c, 'thud'], [c + 0.05, 'chisel'], [c + 0.1, 'chisel']]; },
    },
    pick: {
      ...base, name: null, cam: move(V(1.75, 1.75, 1.35), V(0.02, 1.3, -1.7), V(1.6, 1.7, 1.2), V(0.05, 1.15, -1.7), 52),
      update(t, u, line, d) {
        clear(t); L.spot.intensity = 105;
        const B = WORK(line, d), s = since(u, B, d), big = (u - B[2]) * d;
        P.root.position.set(-0.5, 0.05, -0.98); P.root.rotation.y = back - 0.3; swing(P, blows(u, B, d));
        const free = { 1: B[0], 2: B[1], 0: B[2], 3: B[3], 4: B[3] + 0.06 / d };
        setFace(t, { soot: 1, wet: 0.6, run: 1, open: 0.9, fall: (i) => (u - free[i]) * d });
        chipAt.set(-0.12, 1.45, -2.05); chips.at(s); dust.at(t, during(big, 0.6, 2.6, 0.12));
      },
      notes: [note('In pieces', V(0.75, 1.05, -1.4), (l) => l.word('pieces'), 1, { kind: 'good' })],
      hits: (l, d) => { const [a, b2, c, e] = WORK(l, d); return [[a, 'chisel'], [a + 0.5 / d, 'thud'], [b2, 'chisel'], [c, 'chisel'], [c + 0.66 / d, 'thud'], [e, 'chisel'], [Math.min(0.99, e + 0.55 / d), 'thud']].sort((x, y) => x[0] - y[0]); },
    },
    wood: {
      ...base, cam: move(V(0.35, 1.8, 6.1), V(0.12, 1.42, -1), V(0.25, 1.75, 5.6), V(0.12, 1.42, -1), 44),
      update(t, u, line, d) {
        clear(t); P.root.visible = false;
        // fire after fire: the wall stands further back each time, and the stack of wood goes down
        const k = Math.min(2.999, u * 3), i = Math.floor(k), f = k - i, off = [0.8, 0.4, 0][i], T3 = d / 3;
        face.position.z = -2.4 + off; face.scale.set(1 + 0.1 * off, 1 + 0.1 * off, 1); /* no gap at the roof */ pile.position.z = -1.45 + off; smokeAt.z = -1.4 + off;
        pile.visible = true; logs.forEach((m, j) => { m.visible = j / logs.length < 1 - 0.85 * ramp(f, 0.3, 0.62); });
        stack.visible = true; stack.children.forEach((m, j) => { m.visible = j < 24 - 7 * i - Math.floor(6 * ramp(f, 0, 0.25)); });
        F.at(t, 0.85 * during(f, 0.08, 0.66, 0.1)); smoke.at(t, 0.5);
        setFace(t, { soot: 1, run: ramp(f, 0.2, 0.5), glow: 0.2 * during(f, 0.2, 0.7, 0.1), open: 0.7 * ramp(f, 0.45, 0.6), fall: (q) => (f - 0.6 - 0.035 * q) * T3 });
        dustAt.set(0.2, 0.3, -1.4 + off); dust.at(t, Math.max(during(f, 0.82, 1.2, 0.06), i ? 1 - ramp(f, 0, 0.15) : 0) * 1.6);
      },
      notes: [note('Fire after fire', V(0, 2.75, -1.6), 0.06, 1, { free: true })],
      hits: (l, d) => [0, 1, 2].map((i) => [Math.min(0.99, (i + 0.6) / 3 + 0.66 / d), 'thud']),
    },
    joke: {
      ...base, name: tag(), cam: move(V(0.4, 1.65, 4.5), V(0, 1.2, -0.5), V(0.2, 1.6, 4.0), V(0, 1.2, -0.5), 44),
      update(t, u) {
        clear(t);
        pile.visible = embers.visible = true; logs.forEach((m, i) => { m.visible = i < 6; }); L.spot.intensity = 44; F.at(t, 0.28); glowM.emissiveIntensity = 0.34; setFace(t, { soot: 1, run: 1, open: 0.9, fall: ALL, tidy: true }); // the wall is down, only a small fire is left: no smoke now
        P.root.position.set(0.0, 0.05, 0.25); P.root.rotation.y = lerp(back - 0.5, 0.25, ramp(u, 0.1, 0.32));
        [P, Q[0], R].forEach((p, i) => { p.root.visible = true; const w = 0.03 * Math.sin(t * 9 + i); if (i) { p.root.position.set(i > 1 ? 1.15 : -1.15, 0.05, -0.6); p.root.rotation.y = back + (i > 1 ? 0.75 : -0.75); } talk(p, t + i, { r: V(0.16 + w, 1.12, 0.46), l: V(-0.16 + w, 1.12, 0.46), on: i ? 0.4 : 1 }); });
      },
    },
    end: {
      ...base, name: null, cam: move(V(0.4, 1.6, 4.3), V(0.03, 1.22, -0.5), V(0.2, 1.55, 3.9), V(0.03, 1.22, -0.5), 44),
      update(t) { clear(t); pile.visible = embers.visible = true; logs.forEach((m, i) => { m.visible = i < 6; }); L.spot.intensity = 44; F.at(t, 0.28); glowM.emissiveIntensity = 0.34; setFace(t, { soot: 1, run: 1, open: 0.9, fall: ALL, tidy: true }); P.root.position.set(0, 0.05, 0.2); talk(P, t, { r: V(0.46 + 0.07 * Math.sin(t * 8), 1.62, 0.22), l: V(-0.4, 0.8, 0.24) }); },
    },
  };
}
