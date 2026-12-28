// "How did a trebuchet throw a stone so far?" (src/sim/howto.js, episode 'trebuchet'): the whole engine at its own size, thrown by the weight
// alone (its swing is worked out once, step by step, from the falling box), seen from the side; its hook seen near; a small one on the counter.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { ox } from '../beasts.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tellerSet, rod, makeTeller, talk, note } from './kit.js';
import { soldier, act, blockWall, castle, dustCloud, hills } from './yard.js';

const AX = 5.2, LONG = 6.6, SHORT = 1.7, SL = 5.6, FLOOR = 0.32, G = 9.8, A0 = -2.42; // the axle's height, both arms, the sling; the arm's angle at rest
/**
 * The throw: the arm (angle a of its long end, 0 = straight up, negative = behind) driven by a box of 9 tonnes, the sling a rope whose stone
 * first slides along the trough. Samples every 1/240 s: [a, stone x, stone y]; `free` is the moment the ring slips off when the hook lets go at `off` radians.
 */
function swing(off = 0.62) {
  const dt = 1 / 2400, out = []; let a = A0, w = 0, x, y, vx = 0, vy = 0, free = null;
  const tip = (q) => [LONG * Math.sin(q), AX + LONG * Math.cos(q)]; { const [tx] = tip(a); x = tx + Math.sqrt(SL * SL - (tip(a)[1] - FLOOR) ** 2); y = FLOOR; }
  for (let i = 0; i < 2400 * 3.2; i++) {
    const m1 = 9000, m2 = 900, acc = (G * (m1 * SHORT * Math.sin(-a) * 1 + (m2 * LONG * 0.42) * Math.sin(a))) / (m1 * SHORT * SHORT + m2 * LONG * LONG * 0.3) * 0.62; // the box down, the beam up
    const drag = free ? 0.35 + 1.5 * Math.max(0, a) : 0.05; w += (acc - drag * w) * dt; a += w * dt;
    const [tx, ty] = tip(a);
    vy -= G * dt; let nx = x + vx * dt, ny = y + vy * dt;
    if (!free) { const dx = nx - tx, dy = ny - ty, l = Math.hypot(dx, dy); if (l > SL) { nx = tx + (dx / l) * SL; ny = ty + (dy / l) * SL; } if (ny < FLOOR && nx < 7) ny = FLOOR; }
    vx = (nx - x) / dt; vy = (ny - y) / dt; x = nx; y = ny;
    if (!free && a > -0.9) { const dir = Math.atan2(vy, vx); if (vx > 0 && vy > 0 && dir < off) free = i / 2400; }
    if (i % 10 === 0) out.push([a, x, y]);
  }
  return { out, free: free ?? 9 };
}
const FLY = swing(), LOW = swing(0.18); // the second lets go later: a low throw

/** The engine: { g, set(s, rock) }, s seconds since it was let go (negative: at rest). */
function engine(M, parent, { fly = FLY, stoneR = 0.42 } = {}) {
  const g = group(parent), b = new Builder();
  for (const z of [-1.25, 1.25]) { b.add('woodDark', boxGeo(9.4, 0.34, 0.34), 0, 0.2, z); for (const s of [-1, 1]) b.add('wood', boxGeo(0.34, 5.75, 0.3), s * 1.45, 2.75, z, 0, 0, s * 0.5); b.add('woodDark', boxGeo(3.0, 0.24, 0.24), 0, 2.4, z); b.add('iron', cylGeo(0.34, 0.34, 0.2, 18).rotateX(Math.PI / 2), 0, AX, z); }
  for (const x of [-4.2, -1.7, 1.7, 4.2]) b.add('woodDark', boxGeo(0.3, 0.3, 2.9), x, 0.2, 0);
  b.add('wood', boxGeo(9.8, 0.1, 0.9), 0.4, 0.12, 0); // the trough
  g.add(b.build(M)); mesh(cylGeo(0.13, 0.13, 3.0, 14).rotateX(Math.PI / 2), M.iron, g, 0, AX, 0);
  const arm = group(g, 0, AX, 0), oak = std('#a8743f', { roughness: 0.75 }); // it turns about z; its long end is up at angle 0
  mesh(cylGeo(0.15, 0.3, LONG + SHORT, 12), oak, arm, 0, (LONG - SHORT) / 2, 0); for (let i = 0; i < 7; i++) mesh(new THREE.TorusGeometry(0.2 + 0.013 * (7 - i), 0.05, 8, 18).rotateX(Math.PI / 2), std('#d9c48e', { roughness: 1 }), arm, 0, 0.6 + i * 0.85, 0);
  const hook = mesh(cylGeo(0.03, 0.05, 0.4, 8), M.iron, arm, 0, LONG + 0.15, 0);
  const box = group(g), bb = new Builder(); for (let i = 0; i < 5; i++) for (const z of [-0.85, 0.85]) bb.add(i % 2 ? 'wood' : 'timber', boxGeo(2.0, 0.34, 0.1), 0, -1.15 - i * 0.345, z); for (let i = 0; i < 5; i++) for (const x of [-1, 1]) bb.add(i % 2 ? 'timber' : 'wood', boxGeo(0.1, 0.34, 1.7), x, -1.15 - i * 0.345, 0); bb.add('woodDark', boxGeo(2.1, 0.14, 1.8), 0, -2.75, 0); for (const z of [-0.93, 0.93]) for (const x of [-0.7, 0.7]) bb.add('iron', boxGeo(0.12, 1.9, 0.05), x, -1.85, z); for (const x of [-0.75, 0.75]) bb.add('iron', boxGeo(0.09, 1.25, 0.09), x * 0.5, -0.5, 0, 0, 0, x * 0.85);
  box.add(bb.build(M)); const load = group(box); for (let i = 0; i < 26; i++) mesh(new THREE.DodecahedronGeometry(0.22 + 0.13 * rand01('load', i), 0), std(['#8d8171', '#6b4c33', '#9c907c'][i % 3], { roughness: 1 }), load, -0.75 + 1.5 * rand01('load', i, 'x'), -1.0 + 0.16 * rand01('load', i, 'y'), -0.6 + 1.2 * rand01('load', i, 'z'));
  const rope = std('#d8c79a', { roughness: 1 }), ropes = [rod(g, rope, 0.055, 6), rod(g, rope, 0.055, 6)], rock = mesh(new THREE.DodecahedronGeometry(stoneR, 1), std('#9a907f', { roughness: 0.95 }), g), pouch = mesh(new THREE.SphereGeometry(stoneR * 1.12, 16, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), std('#7a4e2c', { roughness: 1, side: THREE.DoubleSide }), g);
  const ringM = mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 20), M.iron, g);
  const tipAt = (a, out = 0) => V((LONG + out) * Math.sin(a), AX + (LONG + out) * Math.cos(a), 0);
  return { g, arm, box, load, rock, hook, tipAt, fly,
    set(s, { floor = FLOOR } = {}) {
      const F = fly.out, i = clamp01(s / ((F.length - 1) / 240)) * (F.length - 1), k = Math.floor(i), f = i - k, A = F[k], B = F[Math.min(F.length - 1, k + 1)], a = lerp(A[0], B[0], f), x = lerp(A[1], B[1], f), y = lerp(A[2], B[2], f), loose = s > fly.free;
      arm.rotation.z = -a; box.position.set(-SHORT * Math.sin(a), AX - SHORT * Math.cos(a), 0); box.rotation.z = s > 0 ? 0.16 * Math.sin(s * 3.1) * Math.min(1, s * 2) * Math.exp(-s * 0.4) : 0;
      const tip = tipAt(a, 0.05); let P = V(x, y, 0);
      if (loose) { const n = Math.round(fly.free * 240), p = F[n], q = F[n - 1], vx = (p[1] - q[1]) * 240, vy = (p[2] - q[2]) * 240, d = s - fly.free; P = V(p[1] + vx * d, p[2] + vy * d - 4.9 * d * d, 0); }
      rock.position.copy(P); rock.rotation.z = -s * 3; rock.visible = P.y > floor - 0.2 && true;
      let end = P, tail = null;
      if (loose) { // the tied rope stays on the arm and whips over the top; the ring's rope trails behind it
        const n = Math.round(fly.free * 240), t0 = tipAt(F[n][0], 0.05), th0 = Math.atan2(F[n][1] - t0.x, F[n][2] - t0.y), q = s - fly.free, th = th0 + (Math.PI - th0) * (1 - Math.exp(-q * 2.6)), l = SL * 0.97, back = th0 + Math.PI - (Math.PI + 0.5) * (1 - Math.exp(-q * 4));
        end = V(tip.x + l * Math.sin(th), Math.max(0.3, tip.y + l * Math.cos(th)), 0); tail = V(end.x + l * Math.sin(back), Math.max(0.2, end.y + l * Math.cos(back)), 0.25);
      }
      ropes[0].set(tip.clone().add(V(0, 0, 0.05)), end.clone().add(V(0, 0, stoneR * 0.8))); if (loose) ropes[1].set(end, tail); else ropes[1].set(tip.clone().add(V(0, 0, -0.05)), end.clone().add(V(0, 0, -stoneR * 0.8)));
      pouch.position.copy(end); if (!loose) { const d = tip.clone().sub(P).normalize(); pouch.quaternion.setFromUnitVectors(V(0, 1, 0), d); }
      ringM.position.copy(tail || tip);
      return { a, tip, P, loose };
    } };
}

export function buildTrebuchet({ M, teller }) {
  const F = new THREE.Group(); hills(F, { near: 1, ground: '#76934a' });
  const E = engine(M, F), T0 = FLY.free, E2 = engine(M, F, { fly: LOW }); /* the same place: one is shown at a time */
  const far = castle(M, F, { x: 19, z: -62, w: 30, h: 11, d: 3, tower: -9 }); far.visible = true;
  const Tl = makeTeller(M, teller), crew = [soldier(M, '#2f4a7a'), soldier(M, '#2f4a7a'), soldier(M, '#3d6a45')]; [Tl, ...crew].forEach((P) => F.add(P.root)); crew.forEach((P) => { P.cap.visible = false; P.hat.visible = true; });
  // dotted ways: the short arm's end, the long arm's end, the stone in the sling
  const dots = (color, n, r) => { const mt = new THREE.MeshBasicMaterial({ color }), ge = new THREE.SphereGeometry(r, 10, 8), ms = Array.from({ length: n }, () => { const m = mesh(ge, mt, F, 0, -9, 0.7); m.castShadow = m.receiveShadow = false; return m; }); return { show(at, k) { ms.forEach((m, i) => { m.visible = i / n < k; if (m.visible) { const p = at(i / (n - 1)); m.position.set(p.x, p.y, 0.75); } }); }, hide() { ms.forEach((m) => { m.visible = false; }); } }; };
  const dShort = dots('#ff6a3d', 16, 0.09), dLong = dots('#ffd35a', 46, 0.09), dStone = dots('#ffffff', 60, 0.13), aim = ['#ffd35a', '#ff6a3d'].map((c) => dots(c, 34, 0.22));
  const armAt = (s) => { const i = Math.min(FLY.out.length - 1, Math.round(s * 240)); return FLY.out[i][0]; }, stoneAt = (s) => { const p = FLY.out[Math.min(FLY.out.length - 1, Math.round(s * 240))]; return V(p[1], p[2], 0); };
  // the box on a balance against a herd
  const bal = group(F, 0, 0, 60), herd = Array.from({ length: 9 }, (_, i) => { const o = ox({ coat: ['#7a5436', '#a8794e', '#4e382a'][i % 3] }); o.g.scale.setScalar(0.92); return o; });
  mesh(boxGeo(0.7, 5.4, 0.7), M.woodDark, bal, 0, 2.7, -0.3); mesh(boxGeo(2.4, 0.4, 2.4), M.woodDark, bal, 0, 0.2, -0.3); const beam = group(bal, 0, 5.4, 0.2); mesh(boxGeo(6.3, 0.42, 0.42), std('#a8743f'), beam); for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 20), M.iron, beam, s * 2.75, -0.3, 0); mesh(cylGeo(0.35, 0.35, 0.7, 18).rotateX(Math.PI / 2), M.iron, beam);
  const pans = [-1, 1].map((s) => { const p = group(bal); mesh(boxGeo(4.0, 0.22, 4.4), M.wood, p); for (const x of [-1.9, 1.9]) for (const z of [-2.1, 2.1]) rod(p, std('#d8c79a', { roughness: 1 }), 0.045, 6).set(V(x, 0, z), V(0, 3.1, 0)); return p; });
  const box2 = E.box.clone(); pans[0].add(box2); box2.position.set(0, 2.95, 0); box2.rotation.set(0, 0, 0); box2.scale.setScalar(1.0);
  herd.forEach((o, i) => { pans[1].add(o.g); o.g.position.set(-1.25 + (i % 3) * 1.25, 0.11, -1.35 + Math.floor(i / 3) * 1.4); o.g.rotation.y = i % 2 ? 0.15 : Math.PI - 0.1; o.g.scale.setScalar(0.62); });
  // the wall that is hit
  const W = new THREE.Group(); hills(W, { near: 1, ground: '#76934a' }); const wall = blockWall(M, W, { nx: 6, ny: 9, w: 1.15, h: 0.72, d: 1.6, key: 'hit', dir: 0 }); for (const x of [-7.4, 7.4]) castle(M, W, { x, z: 0, w: 8, h: 6.48, d: 1.8 }); wall.list.forEach((b) => { b.o = Math.min(0.62, 0.07 * Math.abs(b.p.x) + (b.p.y > 3.2 ? 0.045 * (b.p.y - 3.2) : 0.13 * (3.2 - b.p.y))); }); // it gives way where it was hit, and what stood on top comes down at once
  const shots3 = [0, 1, 2].map((i) => mesh(new THREE.DodecahedronGeometry(0.5, 1), std('#8f8576', { roughness: 0.95 }), W)), puffsW = [0, 1, 2].map((i) => dustCloud(W, V(0.2, 3.2, 1.2), { size: i === 2 ? 1.7 : 0.6, r: i === 2 ? 2.8 : 0.6, rise: i === 2 ? 2.4 : 0.8, last: i === 2 ? 3 : 1.1, key: `w${i}` })), man = soldier(M, '#7c3b30'); W.add(man.root);
  // the hook near: the arm's end as thick as a tree
  const K = new THREE.Group(); hills(K, { near: 1, y: -9 }); const kArm = group(K); mesh(cylGeo(0.75, 0.95, 9, 24), std('#a8743f', { roughness: 0.75 }), kArm, 0, -4.5, 0); mesh(new THREE.TorusGeometry(0.86, 0.13, 10, 36).rotateX(Math.PI / 2), M.iron, kArm, 0, -0.35, 0); for (let i = 0; i < 5; i++) mesh(new THREE.TorusGeometry(0.88, 0.1, 8, 32).rotateX(Math.PI / 2), std('#d9c48e', { roughness: 1 }), kArm, 0, -2.2 - i * 0.2, 0);
  const pinG = group(kArm), pin = (bend) => { const c = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 0.9, 0), V(0.42 * bend, 1.75, 0), V(1.15 * bend, 2.35, 0)]); return new THREE.TubeGeometry(c, 30, 0.13, 14); }, pinMesh = mesh(pin(0.35), new THREE.MeshStandardMaterial({ color: '#7d848b', roughness: 0.35, metalness: 0.85 }), pinG), ropeM = std('#d8c79a', { roughness: 1 });
  const ringK = mesh(new THREE.TorusGeometry(0.36, 0.09, 12, 36), new THREE.MeshStandardMaterial({ color: '#c9a03c', roughness: 0.35, metalness: 0.8 }), K), rA = rod(K, ropeM, 0.12, 12), rB = rod(K, ropeM, 0.12, 12), rockK = mesh(new THREE.DodecahedronGeometry(1.1, 1), std('#9a907f', { roughness: 0.95 }), K), bagK = mesh(new THREE.SphereGeometry(1.2, 20, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), std('#7a4e2c', { roughness: 1, side: THREE.DoubleSide }), K), bar = group(kArm), barB = [mesh(cylGeo(0.2, 0.2, 0.7, 16), M.iron, bar, 0, 0.1, 0), mesh(cylGeo(0.17, 0.14, 3.6, 14), std('#7a4e2c', { roughness: 0.9 }), bar, 0, 2.2, 0)], tied = mesh(new THREE.TorusGeometry(0.95, 0.12, 10, 36).rotateX(Math.PI / 2), ropeM, kArm, 0, -0.75, 0);

  const S = tellerSet(M, teller, { dress(b, Z) { b.add('woodDark', cylGeo(0.3, 0.3, 0.06, 20).rotateX(Math.PI / 2), -1.5, 1.0, Z + 0.3); b.add('wood', boxGeo(0.7, 0.9, 0.4), -1.5, 0.45, Z + 0.4); } });
  const toy = engine(M, S.g, { stoneR: 0.6 }); toy.g.scale.setScalar(0.082); toy.g.position.set(-0.64, S.top, 0.72); const pebble = mesh(new THREE.DodecahedronGeometry(0.05, 1), std('#9a907f', { roughness: 0.95 }), S.g); pebble.visible = false;
  const cap = group(S.g); cap.add(S.P.hat.clone()); cap.children[0].position.y = -1.2; cap.visible = false;
  const out = { group: F, indoor: 0, phase: 0.3, radius: 14 }, follow = (word) => function cam(u) { const go = this.line.word(word) - 0.05, k = ease(clamp01((u - go) / Math.max(0.05, 0.9 - go))), n = 0.04 * u; return { pos: V(0.6, 5.2, 26.5 - 30 * n).lerp(V(-0.6, 9.6, 43), k), look: V(-1.3, 3.3, 0).lerp(V(-0.9, 7.4, 0), k), fov: 42 }; };
  const people = (t, s) => { crew.forEach((P, i) => act(P, t, { at: [[-7.2, 0, 3.0], [3.4, 0, 3.4], [4.7, 0, 2.8]][i], yaw: [0.9, -0.6, -0.9][i], look: s > 0.4 ? -0.35 : 0, r: s > T0 ? V(0.4, 1.7, 0.2) : null, l: s > T0 && i !== 1 ? V(-0.4, 1.68, 0.2) : null })); Tl.root.visible = false; };
  const clean = () => { dShort.hide(); dLong.hide(); dStone.hide(); aim.forEach((a) => a.hide()); bal.visible = false; E.g.visible = true; E2.g.visible = false; far.visible = true; keep.visible = false; flying.forEach((m) => { m.visible = false; }); landed.forEach((l) => l(-1, 0)); };
  const keep = group(F); castle(M, keep, { x: 17.2, z: 0, w: 9, h: 7, d: 1.8, ry: -Math.PI / 2 }); mesh(boxGeo(3.2, 2.4, 5), M.timber, keep, 21.2, 1.2, 0); mesh(new THREE.CylinderGeometry(0.05, 2.6, 2.0, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 1.5), std('#7c3b30', { roughness: 1 }), keep, 21.2, 3.4, 0); keep.visible = false;
  const ways = [{ x1: 21, y1: 4, v: 50, T: 1.35 }, { x1: 16.2, y1: 3.6, v: 8, T: 0.9 }].map((w) => ({ ...w, at(q) { const [, x0, y0] = FLY.out[Math.round(FLY.free * 240)]; return V(lerp(x0, w.x1, q), y0 + w.v * q - (y0 + w.v - w.y1) * q * q, 0); } })), flying = ways.map(() => mesh(new THREE.DodecahedronGeometry(0.7, 1), std('#5f574b', { roughness: 0.95 }), F)), landed = ways.map((w, i) => dustCloud(F, V(w.x1, w.y1, 1), { size: 1.0, r: 1.2, rise: 1.4, last: 1.2, key: `aim${i}` })); flying.forEach((m) => { m.visible = false; });
  const flight = (fl, k) => { const n = Math.round(fl.free * 240), p = fl.out[n], q = fl.out[n - 1], vx = (p[1] - q[1]) * 240, vy = (p[2] - q[2]) * 240, d = k * 1.15; return V(p[1] + vx * d, Math.max(0, p[2] + vy * d - 4.9 * d * d), 0); };
  return {
    ask: { flash: [{ of: 'lever', at: (l) => l.word('flies') + 0.02, before: 0.35, lasts: 1.95 }, { of: 'wall', at: (l) => l.word('gives') + 0.02, before: 0.3 }] }, // the throw, and what it does
    teller: S.shot({ update(t, u, line, d) { S.P.hat.visible = true; pebble.visible = false; const drop = line.word('fall') - 0.02, s = (u - drop) * d; toy.set(s * 0.9 - 0.02); talk(S.P, t, { r: V(0.42, 1.12, 0.5), l: V(-0.44, lerp(0.99, 1.12, during(u, 0.2, 0.5, 0.08)), 0.4) }); }, hits: (l) => [[l.word('fall') - 0.02, 'thud']] }),
    box: { ...out, cam: move(V(1.6, 4.8, 87), V(0, 2.6, 60), V(-0.4, 4.2, 84.5), V(0, 2.7, 60)), radius: 10,
      update(t, u, line, d) {
        clean(); people(t, -1); crew.forEach((P) => { P.root.visible = false; }); bal.visible = true; E.g.visible = false; far.visible = false;
        const k = ramp(u, line.word('much') - 0.05, line.word('cows') + 0.02), sw = 0.05 * Math.sin((u - line.word('cows')) * d * 3) * Math.exp(-Math.max(0, (u - line.word('cows')) * d)) * (u > line.word('cows') ? 1 : 0), tilt = lerp(0.2, 0, k) + sw; beam.rotation.z = tilt;
        pans.forEach((p, i) => { const q = i ? 1 : -1; p.position.set(q * 2.75 * Math.cos(tilt), 5.4 + q * 2.75 * Math.sin(tilt) - 3.55, 0.2); }); const on = (u - line.word('much') + 0.05) / Math.max(0.01, line.word('cows') - line.word('much') + 0.03) * 9;
        herd.forEach((o, i) => { const f = clamp01(on - i); o.g.visible = on > i; o.g.position.y = 0.11 + 1.6 * (1 - f) * (1 - f); });
      },
      notes: [note('Earth and stones', () => pans[0].position.clone().add(V(0, 2.0, 61.2)), (l) => l.word('full'), (l) => l.word('much')), note('A herd of cows', () => pans[1].position.clone().add(V(0, 1.7, 61.8)), (l) => l.word('herd') - 0.03, 1)],
      hits: (l) => [[l.word('cows'), 'thud']] },
    lever: { ...out, cam: follow('drops'),
      update(t, u, line, d) { // it falls on "drops", in slow motion, and leaves its two ways in the air
        clean(); const go = line.word('drops') - 0.03, s = (u - go) * d * 0.62; E.set(s); people(t, s); const k = clamp01(s / T0);
        if (s > 0) { dShort.show((q) => { const a = armAt(q * T0); return V(-SHORT * Math.sin(a), AX - SHORT * Math.cos(a), 0); }, k); dLong.show((q) => E.tipAt(armAt(q * T0)), k); }
      },
      notes: [note('Short arm', () => V(-SHORT * Math.sin(A0), AX - SHORT * Math.cos(A0) + 0.2, 0.6), (l) => l.word('short') - 0.02, (l) => l.word('stone') - 0.02), note('Long arm', () => E.tipAt(A0).multiplyScalar(0.72).add(V(0, 1.6, 0.6)), (l) => l.word('long') - 0.02, (l) => l.word('drops') - 0.05), note('A little', V(1.9, 7.6, 0.8), (l) => l.word('flies') - 0.02, 1, { free: true }), note('A long way', V(3.4, 12.6, 0.8), (l) => l.word('way') - 0.06, 1, { kind: 'good', free: true })],
      hits: (l, d) => [[l.word('drops') - 0.03, 'thud'], [Math.min(0.97, l.word('drops') - 0.03 + T0 / 0.62 / d), 'lance']] },
    sling: { ...out, cam: follow('swings'),
      update(t, u, line, d) { // slower still: the stone's own way
        clean(); const go = line.word('swings') - 0.05, s = (u - go) * d * 0.5; E.set(s); people(t, s); if (s > 0) dStone.show((q) => stoneAt(q * T0), clamp01(s / T0));
      },
      notes: [note('The sling', () => E.tipAt(A0).lerp(stoneAt(0), 0.5).add(V(0, 0.3, 0.6)), (l) => l.word('sling') - 0.03, (l) => l.word('swings') - 0.06), note('Much faster', V(3.0, 13.6, 0.8), (l) => l.word('faster') - 0.02, 1, { kind: 'good', free: true })],
      hits: (l, d) => [[Math.min(0.97, l.word('swings') - 0.05 + T0 / 0.5 / d), 'lance']] },
    pin: { group: K, indoor: 0, phase: 0.3, radius: 8, cam: (u) => { const k = ease(clamp01(u / 0.62)); return { pos: V(1.2, 2.0, 15).lerp(V(0.6, 2.8, 22), k), look: V(-0.3, -0.9, 0).lerp(V(0.7, 1.9, 0), k), fov: 42 }; },
      update(t, u, line, d) { // the arm's end comes up and over; the ropes swing past it; the ring slides up the hook and off
        const slip = line.word('slips'), s = (u - slip) * d * 0.34, /* slow motion once it is free */ k = ramp(u, line.word('moment') - 0.12, slip + 0.03), a = lerp(-0.75, -0.02, k) + 0.4 * (1 - Math.exp(-Math.max(0, s))), up = ease(clamp01((u - line.word('right')) / Math.max(0.01, slip - line.word('right')))); if (kArm.userData.b !== 0.35) { pinMesh.geometry = pin(0.35); kArm.userData.b = 0.35; }
        bar.visible = false; kArm.rotation.z = -a; kArm.position.set(0, -0.6, 0); const L = V(0, 0.25 + 1.9 * up, 0), curve = V(0.35 * 0.55 * Math.max(0, up - 0.3) * 1.6, L.y, 0); K.updateWorldMatrix(true, true); const on = K.worldToLocal(kArm.localToWorld(curve.clone())), RL = 4.4, dir = lerp(-2.5, -0.42, k), rockP = V(on.x + RL * Math.sin(dir), on.y + RL * Math.cos(dir), 0);
        const root = K.worldToLocal(kArm.localToWorld(V(0.75, -0.75, 0.6))); let ringP = on, rp = rockP, bag = rockP;
        if (s > 0) { // only the stone leaves: the tied rope swings over with the empty sling, the ring behind it
          const w0 = Math.atan2(rockP.x - root.x, rockP.y - root.y), l = rockP.distanceTo(root), th = w0 + 2.5 * (1 - Math.exp(-s * 1.5)), r0 = Math.atan2(on.x - rockP.x, on.y - rockP.y), l2 = on.distanceTo(rockP), rb = r0 + (r0 > 0 ? -1 : 1) * 3.0 * (1 - Math.exp(-s * 2.2));
          bag = V(root.x + l * Math.sin(th), root.y + l * Math.cos(th), 0.9 * clamp01(s * 4)); ringP = V(bag.x + l2 * Math.sin(rb), bag.y + l2 * Math.cos(rb), 0.9 * clamp01(s * 4) + 0.3); rp = V(rockP.x + 8.6 * s, rockP.y + 4.2 * s - 1.2 * s * s, 0);
        }
        ringK.position.copy(ringP); ringK.rotation.set(Math.PI / 2 - 0.5 + (s > 0 ? s * 9 : 0), 0, -a, 'ZXY'); rockK.position.copy(rp); rockK.rotation.z = -t; rA.set(root, bag); rA.m.visible = true; rB.set(ringP, bag); bagK.visible = true; bagK.position.copy(bag); bagK.quaternion.setFromUnitVectors(V(0, 1, 0), root.clone().sub(bag).normalize());
      },
      notes: [note('Tied', () => K.worldToLocal(kArm.localToWorld(V(0.9, -0.75, 0.6))), (l) => l.word('tied') - 0.06, (l) => l.word('moment'), { down: true }), note('Only a ring', () => ringK.position.clone().add(V(0, 0.4, 0.3)), (l) => l.word('ring') - 0.04, (l) => l.word('moment')), note('Free!', V(-2.3, 3.4, 0.4), (l) => l.word('slips') + 0.03, 1, { kind: 'good', free: true })],
      hits: (l) => [[l.word('slips'), 'coins']] },
    bend: { group: K, indoor: 0, phase: 0.3, radius: 8, cam: move(V(0.8, 2.0, 11), V(0.1, 0.3, 0), V(0.5, 2.0, 10), V(0.2, 0.4, 0)),
      update(t, u, line, d) { // the hook is bent by hand, straighter or more; the ring shows how far it must climb
        const a = line.word('sooner'), b = line.word('later'), v = lerp(lerp(0.35, 0.1, ramp(u, line.word('bend') + 0.02, a - 0.08)), 1.0, ramp(u, a + 0.06, b)); pinMesh.geometry.dispose(); pinMesh.geometry = pin(v); kArm.userData.b = v;
        bar.visible = true; bar.position.set(1.0 * v, 2.2, 0); bar.rotation.z = -Math.atan2(1.15 * v * 0.8, 0.85); kArm.rotation.z = 0.35; kArm.position.set(0, -0.6, 0); K.updateWorldMatrix(true, true); const wob = 0.5 + 0.5 * Math.sin(t * 5), on = K.worldToLocal(kArm.localToWorld(V(v * 0.1 * wob, 0.35 + 0.5 * wob, 0))), rp = V(on.x - 6, on.y - 1.2, 0); /* toward the stone, on the left as in the shot before */ ringK.position.copy(on); ringK.rotation.set(Math.PI / 2 - 0.4, 0, 0.35, 'ZXY'); rockK.position.copy(rp); rB.set(on, rp); rA.m.visible = true; bagK.visible = false; rA.set(K.worldToLocal(kArm.localToWorld(V(-0.8, -0.75, 0.3))), rp);
      },
      notes: [note('Straighter: sooner', V(1.15, 1.3, 0.3), (l) => l.word('little') - 0.02, (l) => l.word('later') - 0.06, { free: true }), note('Bent: later', V(-1.0, 1.9, 0.3), (l) => l.word('later'), 1, { free: true })],
      hits: (l) => [[l.word('bend') + 0.03, 'chisel'], [l.word('sooner'), 'chisel'], [l.word('later'), 'chisel']] },
    aim: { ...out, radius: 26, cam(u) { return u < this.line.word('later') - 0.05 ? move(V(4, 12, 74), V(6.9, 11.0, 0), V(6, 12, 71), V(7.1, 11.0, 0))(u) : move(V(-17, 17, 70), V(6.9, 10.0, 0), V(-14, 16, 68), V(7.1, 10.0, 0))(u); }, // a cut to another side: the machine is loaded again
      update(t, u, line, d) { clean(); people(t, 1); const a = line.word('flies') - 0.06, b = line.word('flies', 1) - 0.06; far.visible = false; keep.visible = true; const sa = T0 + (u - a) * d, sb = T0 + (u - b) * d, s = sa, second = u >= line.word('later') - 0.05; E2.g.visible = second; E.g.visible = !second; E.set(s); E.rock.visible = s < T0; E2.set(LOW.free + (u - b) * d); E2.rock.visible = u < b;
        ways.forEach((w, i) => { const s2 = (u - [a, b][i]) * d, k = clamp01(s2 / w.T); if (s2 > 0) aim[i].show((q) => w.at(q), k); flying[i].visible = s2 > 0 && k < 1; flying[i].position.copy(w.at(k)); flying[i].rotation.set(t * 3, 0, -t * 5); landed[i](s2 - w.T, t); }); },
      notes: [note('Sooner: high', () => ways[0].at(0.42), (l) => l.word('flies'), 1), note('Later: low', () => ways[1].at(0.5), (l) => l.word('flies', 1), 1, { down: true })],
      hits: (l) => [[l.word('flies') - 0.06, 'lance'], [l.word('flies', 1) - 0.06, 'lance']] },
    wall: { group: W, indoor: 0, phase: 0.3, radius: 13, cam: move(V(3.5, 4.0, 24), V(0, 3.2, 0), V(1.5, 4.4, 20), V(0, 3.0, 0)),
      update(t, u, line, d) {
        const hits = [line.word('again'), line.word('place'), line.word('gives') + 0.02], s3 = (u - hits[2]) * d; let jolt = 0; hits.forEach((h, i) => { const s = (u - h) * d, k = s + 0.9, m = shots3[i]; m.visible = k > 0; const p0 = V(9 - i, 9, 26), p1 = V(0.25 * (i - 1), 3.2, 1.0); if (s < 0) { const f = k / 0.9; m.position.set(lerp(p0.x, p1.x, f), lerp(p0.y, p1.y, f) + 5 * f * (1 - f), lerp(p0.z, p1.z, f)); } else m.position.set(p1.x + (i - 1 || 0.4) * 1.7 * Math.min(1, s), Math.max(0.45, p1.y - 0.6 * s - 4.9 * s * s), p1.z + (2.6 + 0.6 * i) * Math.min(1, s)); const spin = s < 0 ? t : (h * d) + Math.min(1, s); m.rotation.set(spin * 4, spin * 3, 0); puffsW[i](s, t); if (s > 0 && s < 0.3) jolt = Math.sin(s * 60) * 0.05 * (1 - s / 0.3); });
        wall.fall(clamp01(s3 / 1.5)); wall.list.forEach(({ m, p }, i) => { const n = hits.filter((h, j) => j < 2 && u > h).length, near = Math.exp(-((p.x) ** 2 + (p.y - 3.2) ** 2) / 1.6); m.position.z += jolt * near * 3 - 0.32 * n * near; m.rotation.x += 0.1 * n * near * (rand01('jt', i) - 0.5); m.rotation.y += 0.22 * n * near * (rand01('jt', i, 'y') - 0.5); m.rotation.z += 0.14 * n * near * (rand01('jt', i, 'z') - 0.5); });
        const f = clamp01((s3 - 0.3) / 0.9); act(man, t, { at: [2.4 + 0.3 * f, 6.5 - 6.5 * f * f + 0.9 * f * (1 - f) * 4 * 0.5, 4.6 * f], look: 0.2, r: u > hits[0] ? V(0.4, 1.7 + 0.08 * Math.sin(t * 20), 0.2) : null, l: u > hits[0] ? V(-0.4, 1.7 - 0.08 * Math.sin(t * 20), 0.2) : null, roll: 0.5 * Math.sin(Math.PI * f) }); man.root.visible = true;
      },
      hits: (l) => [[l.word('again'), 'ram'], [l.word('place'), 'ram'], [l.word('gives') + 0.02, 'crash']] },
    joke: S.shot({ update(t, u, line, d) { // the little engine takes the hat off his head
      const go = line.word('front') - 0.02, s = (u - go) * d; toy.set(Math.min(s * 0.9 - 0.02, T0 + 0.1)); toy.rock.visible = s < T0 / 0.9; const h = s - T0 / 0.9 - 0.13, fl = clamp01(h / 0.13 + 1); pebble.visible = h > -0.13 && h < 0.9; { const R = FLY.out[Math.round(T0 * 240)], p0 = V(-0.64 + 0.082 * R[1], S.top + 0.082 * R[2], 0.72), p1 = V(-0.1, 1.85, 0.16); if (h < 0) pebble.position.lerpVectors(p0, p1, fl); else pebble.position.set(p1.x + 2.4 * h, p1.y + 1.6 * h - 4.9 * h * h, p1.z - 1.2 * h); } S.P.hat.visible = h < 0.02;
      cap.visible = h >= 0.02 && h < 1.1; if (cap.visible) { cap.position.set(0.9 * h, 1.78 + 2.2 * h - 4.4 * h * h, 0.05 - 1.3 * h); cap.rotation.set(-h * 6, 0, h * 4); }
      const f = ramp(h, 0.3, 0.7); talk(S.P, t, { r: V(lerp(0.36, 0.16, f), lerp(1.0, 1.76, f), lerp(0.42, 0.06, f) + 0.25 * Math.sin(Math.PI * f)), l: V(-0.36, 1.0, 0.36) });
    }, hits: (l, d) => [[Math.min(0.97, l.word('front') - 0.02 + (T0 / 0.9 + 0.13) / d), 'thud']] }),
    end: S.end(() => { S.P.hat.visible = false; cap.visible = pebble.visible = false; toy.set(-1); }),
  };
}
