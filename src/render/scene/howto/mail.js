// "How can a shirt full of holes stop a sword?" (src/sim/howto.js, episode 'mail'): rings as large as plates, linked four in one, under a
// giant blade; one ring riveted; an egg under the padding; a point that bursts one ring.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tableSet, tellerSet, burst, puffs, sheet, talk, note } from './kit.js';

const DX = 1.3, DY = 0.35, TILT = 0.6, R = 0.5; // four in one: found by trying (every ring linked once with its four neighbours, 0.2 apart)
const steelM = () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.32, metalness: 0.85, envMapIntensity: 1.5 });
/** Mail lying in the plane x, y (z toward the one who looks): set(push(x, y) -> [dx, dy, dz], paint(i, j) -> colour or null, skip(i, j)). */
export function mailSheet(parent, nx, ny, { wire = 0.085, seg = 28 } = {}) {
  const im = new THREE.InstancedMesh(new THREE.TorusGeometry(R, wire, 10, seg), steelM(), nx * ny), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1, 1), p = V(), c = new THREE.Color(), nil = V(0, 0, 0);
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; parent.add(im);
  const at = (i, j) => [(i - (nx - 1) / 2) * DX + (j % 2 ? DX / 2 : 0) - DX / 4, (j - (ny - 1) / 2) * DY];
  const set = (push = null, paint = null, skip = null, turn = null) => {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const [x, y] = at(i, j), d = push ? push(x, y, i, j) : null, k = j * nx + i, w = 0.02;
      e.set((j % 2 ? 1 : -1) * TILT + (push ? (push(x, y + w, i, j)[2] - push(x, y - w, i, j)[2]) / (2 * w) : 0), push ? -(push(x + w, y, i, j)[2] - push(x - w, y, i, j)[2]) / (2 * w) : 0, turn ? turn(i, j) : 0); q.setFromEuler(e);
      p.set(x + (d ? d[0] : 0), y + (d ? d[1] : 0), d ? d[2] : 0); im.setMatrixAt(k, m.compose(p, q, skip?.(i, j) ? nil : one));
      im.setColorAt(k, c.set(paint?.(i, j) || (rand01('ring', i, j) > 0.5 ? '#aab0b6' : '#989ea5')));
    }
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
  };
  set();
  return { im, set, at };
}

/** A sword's blade and hilt, the point toward -y at the origin... the edge toward -z. */
function blade(M, parent, l = 9, w = 0.9) {
  const g = group(parent), s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w * 0.42, 1.1); s.lineTo(w * 0.5, l); s.lineTo(-w * 0.5, l); s.lineTo(-w * 0.42, 1.1); s.closePath();
  const steel = new THREE.MeshStandardMaterial({ color: '#cfd5da', roughness: 0.22, metalness: 0.9, envMapIntensity: 1.6 });
  mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.07, bevelSegments: 1 }).translate(0, 0, -0.025), steel, g);
  mesh(boxGeo(0.16, l * 0.75, 0.2), std('#8f979f', { roughness: 0.35, metalness: 0.8 }), g, 0, l * 0.6, 0);
  mesh(boxGeo(w * 3.2, 0.3, 0.34), M.iron, g, 0, l + 0.12, 0); mesh(cylGeo(0.17, 0.2, 2.1, 12), std('#5a3323', { roughness: 0.8 }), g, 0, l + 1.3, 0); mesh(new THREE.SphereGeometry(0.4, 18, 12), M.gold, g, 0, l + 2.6, 0);
  return g;
}

export function buildMail({ M, teller }) {
  const T = tableSet(M, { power: 330, candles: true });
  const spot = (parent, x, y, z, p = 60) => { const l = new THREE.PointLight('#ffe6c4', p, 0, 2); l.position.set(x, y, z); parent.add(l); return l; };
  // ---- the weave: a sheet that stands up toward the camera
  const wv = T.set('weave'), hang = group(wv, 0, 3.6, 0), W = mailSheet(hang, 7, 17); hang.rotation.x = -0.12; spot(wv, -2.5, 6.5, 6, 45);
  mesh(cylGeo(0.09, 0.09, 11, 12).rotateZ(Math.PI / 2), M.wood, hang, 0, 8 * DY + 0.42, 0);
  const CI = 3, CJ = 8, near = (i, j) => { const [x, y] = W.at(i, j), [cx, cy] = W.at(CI, CJ), dx = x - cx, dy = y - cy; return Math.abs(Math.abs(dx) - DX / 2) < 0.02 && Math.abs(Math.abs(dy) - DY) < 0.02 ? (dy > 0 ? 1 : 2) : 0; };
  // ---- the cut: the sheet over a hump, the blade across it
  const ct = T.set('cut'), flat = group(ct, 0, 1.55, 0); flat.rotation.x = -Math.PI / 2; const C = mailSheet(flat, 9, 25), bl = blade(M, ct, 4.4, 0.8); spot(ct, 3, 7, 6, 40);
  mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(6.4, 1.32, 4.4), std('#7c2f38', { roughness: 1 }), ct, 0, 0, 0); // a cushion under it
  const hump = (x, y) => { const k = 1 - (x / 6.6) ** 2 - (y / 4.6) ** 2; return k > 0 ? 1.45 * Math.sqrt(k) - 1.3 : -1.3; };
  const sparks = burst(ct, { at: V(-0.7, 1.8, 0.8), n: 44, speed: 7, dir: V(0, 1, 0.7), spread: 1.3, size: 0.09, g: 9, life: 0.6, key: 'mailspark' });
  const glow = Array.from({ length: 1 }, () => new THREE.PointLight('#ffb45e', 0, 0, 2)); glow[0].position.set(-0.6, 2.8, 1.6); ct.add(glow[0]);
  // ---- one ring, how it is closed: left open ends, right the rivet
  const rv = T.set('rivet'), ringM = new THREE.MeshStandardMaterial({ color: '#a9afb5', roughness: 0.34, metalness: 0.85, envMapIntensity: 1.5 }), hot = std('#e3b23c', { roughness: 0.35, metalness: 0.7 }); spot(rv, 0, 6, 6, 45);
  const openRing = (gap) => new THREE.TorusGeometry(1.15, 0.2, 14, 60, Math.PI * 2 - gap).rotateZ(Math.PI / 2 + gap / 2);
  const bad = group(rv, 0, 2.6, 0), wire = (gap) => (1.15 * (Math.PI * 2 - 0.05)) / (Math.PI * 2 - gap), STEPS = 24, GAP = (i) => 0.05 + (1.75 * i) / (STEPS - 1), bends = Array.from({ length: STEPS }, (_, i) => { const g = GAP(i), r = wire(g); return mesh(new THREE.TorusGeometry(r, 0.2, 14, 60, Math.PI * 2 - g).rotateZ(Math.PI / 2 + g / 2), ringM, bad, 0, r - 1.15, 0); }); // the same length of wire, bent wider and wider
  const good = group(rv, 0, 2.6, 0); mesh(openRing(0.5), ringM, good); const ends = [-1, 1].map((s) => { const f = mesh(new THREE.SphereGeometry(1, 20, 14), ringM, good, s * 0.16, 1.15, s * 0.085); f.rotation.z = -s * 0.14; return { f, s }; });
  const rivet = group(good, 0, 1.15, 0); mesh(cylGeo(0.09, 0.09, 0.5, 14).rotateX(Math.PI / 2), hot, rivet); const head = mesh(new THREE.SphereGeometry(0.15, 16, 10).scale(1, 1, 0.55), hot, rivet, 0, 0, 0.22);
  const hooks = [-1, 1].map((s) => { const h = group(rv); mesh(cylGeo(0.13, 0.13, 4, 12).rotateZ(Math.PI / 2), M.iron, h, s * 2.0, 0, 0); mesh(new THREE.TorusGeometry(0.3, 0.12, 10, 24, Math.PI * 1.5).rotateZ(s > 0 ? Math.PI * 0.25 + Math.PI / 2 : -Math.PI * 0.75 + Math.PI / 2 + Math.PI), M.iron, h, -s * 0.05, 0, 0); return h; });
  const poke = blade(M, rv, 5.2, 0.8), pSparks = burst(rv, { at: V(0, 3.98, 0.3), n: 30, speed: 5, dir: V(0, 0.8, 0.8), spread: 1.2, size: 0.07, g: 9, life: 0.5, key: 'pokespark' });
  poke.children[0].material.color.set('#7d858c'); poke.children[0].material.roughness = 0.5;
  const hammer = group(rv); mesh(cylGeo(0.13, 0.15, 3.6, 12), M.wood, hammer, 0, 0, 1.9).rotation.x = Math.PI / 2; mesh(cylGeo(0.4, 0.4, 1.5, 18), M.iron, hammer, 0, 0, 0);
  // ---- an egg, the mail and the padded coat under a mace
  const eg = T.set('padding'), eggM = std('#c98f5e', { roughness: 0.5 }), egg = mesh(new THREE.SphereGeometry(0.62, 32, 24).scale(1.25, 1, 1), eggM, eg, 0, 0.62, 0.0); spot(eg, 0, 5, 8, 40);
  const yolk = mesh(new THREE.SphereGeometry(0.5, 24, 14).scale(1.5, 0.35, 1.3), std('#f2a81d', { roughness: 0.25 }), eg, 0.1, 0.12, 0.3), white = mesh(new THREE.CircleGeometry(1.7, 40).rotateX(-Math.PI / 2), std('#f4f1e6', { roughness: 0.2, transparent: true, opacity: 0.85 }), eg, 0, 0.03, 0.2), shells = Array.from({ length: 9 }, (_, i) => { const m = mesh(new THREE.SphereGeometry(0.62, 8, 6, i, 0.8, 0.6 + 0.3 * (i % 3), 0.7), eggM, eg); m.material.side = THREE.DoubleSide; return m; });
  const quilt = group(eg), Q = (() => { // one padded cloth, stitched in channels: a band with a thick edge toward us
    const N = 220, H = 3.1, Z = 2.0, pos = new Float32Array(N * 6 * 3), col = new Float32Array(N * 6 * 3), idx = [], a = new THREE.Color('#a83a30'), b = new THREE.Color('#4a1512'), c = new THREE.Color();
    for (let i = 0; i < N - 1; i++) for (const [p, q, f] of [[0, 1, 1], [2, 3, 1], [4, 5, 1]]) { const w = [i * 6 + p, i * 6 + q, i * 6 + 6 + p, i * 6 + 6 + q]; idx.push(w[0], w[1], w[2], w[1], w[3], w[2]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
    const m = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), quilt); m.frustumCulled = false;
    return (mid, thick) => { for (let i = 0; i < N; i++) { const x = lerp(-H, H, i / (N - 1)), puff = Math.abs(Math.cos((x * Math.PI) / 0.62)) ** 0.55, y = mid(x), h = (0.17 + 0.27 * puff) * thick(x), top = y + h, low = y - h; c.copy(b).lerp(a, clamp01(puff * 1.6));
      [[top, -Z], [top, Z - 0.12], [top - 0.02, Z - 0.12], [low, Z], [low, Z], [low, -Z]].forEach(([yy, zz], k) => { const o = (i * 6 + k) * 3; pos[o] = x; pos[o + 1] = yy; pos[o + 2] = zz; col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; }); }
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); };
  })();
  const eSheetG = group(eg), E = (() => { eSheetG.rotation.x = -Math.PI / 2; eSheetG.scale.setScalar(0.62); return mailSheet(eSheetG, 8, 19); })();
  const mace = group(eg); mesh(cylGeo(0.14, 0.17, 6, 12), M.wood, mace, 0, 3.4, 0); mesh(new THREE.SphereGeometry(0.62, 20, 14), M.iron, mace); for (let i = 0; i < 6; i++) mesh(boxGeo(0.16, 1.15, 0.85), M.iron, mace, 0.5 * Math.cos(i * 1.047), 0, 0.5 * Math.sin(i * 1.047)).rotation.y = -i * 1.047;
  // ---- the point: a long spike in one ring
  const pt = T.set('point'), pg = group(pt, 0, 3.2, 0), PT = mailSheet(pg, 7, 17), spikeM = new THREE.MeshStandardMaterial({ color: '#d5dbe0', roughness: 0.2, metalness: 0.9, envMapIntensity: 1.6 }), spike = group(pt); spot(pt, 2, 6, 6, 50); pg.rotation.y = 0.35;
  mesh(new THREE.ConeGeometry(0.46, 4.6, 4).rotateX(-Math.PI / 2).translate(0, 0, 2.3), spikeM, spike); mesh(cylGeo(0.5, 0.5, 0.3, 20).rotateX(Math.PI / 2), M.gold, spike, 0, 0, 4.7); mesh(cylGeo(0.26, 0.26, 2.4, 14).rotateX(Math.PI / 2), std('#5a3323'), spike, 0, 0, 6);
  const PI_ = 3, PJ = 8, [PX, PY] = PT.at(PI_, PJ), burstRing = [-1, 1].map((s) => mesh(new THREE.TorusGeometry(R, 0.085, 10, 20, Math.PI * 0.94).rotateZ(s > 0 ? -Math.PI / 2 : Math.PI / 2), std('#ff5a3c', { roughness: 0.35, metalness: 0.4 }), pg)), pSpark = burst(pt, { at: V(0.1, 3.3, 0.5), n: 26, speed: 4, dir: V(0, 0.2, 1), spread: 1, size: 0.07, key: 'pspark', life: 0.5 });

  // ---- the knight's own room
  const SX = -0.98; // the shirt's stand, over his shoulder
  const sleeve = new THREE.MeshStandardMaterial({ color: '#6f767d', roughness: 0.55, metalness: 0.65 }), S = tellerSet(M, teller, { dress(b, Z) { b.add('woodDark', boxGeo(0.12, 1.9, 0.12), SX, 0.95, Z + 0.6); b.add('woodDark', boxGeo(0.9, 0.1, 0.1), SX, 1.5, Z + 0.6); } });
  const coat = group(S.g, SX, 0.95, S.back + 0.64), Co = mailSheet(coat, 9, 38, { seg: 14 }); coat.scale.setScalar(0.078); // his shirt on its stand
  for (const a of [S.P.r, S.P.l]) a.g.traverse((o) => { if (o.isMesh && o.parent !== a.hand) o.material = sleeve; }); // sleeves of mail
  coat.position.y = 1.02;
  const sample = group(S.g), Sa = mailSheet(sample, 15, 33, { seg: 14, wire: 0.1 }); sample.scale.setScalar(0.042);
  const snow = Array.from({ length: 70 }, (_, i) => { const m = mesh(new THREE.SphereGeometry(0.012 + 0.012 * rand01('sn', i, 's'), 6, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' }), S.g); m.castShadow = false; return m; }), breath = puffs(S.g, { at: V(0, 1.6, 0.3), n: 8, r: 0.05, size: 0.1, rise: 0.25, opacity: 0.35, drift: 0.2, key: 'breath' }), cold = new THREE.PointLight('#8fb8ff', 0, 0, 2); cold.position.set(-1.6, 2.2, 1.6); S.g.add(cold);
  const heap = mesh(new THREE.ConeGeometry(0.1, 0.16, 18), std('#b9c6da', { roughness: 1 }), S.P.body, 0, 1.46, 0);
  const winter = (t, k) => { snow.forEach((m, i) => { m.visible = k > 0; const y = 3 - ((t * (0.5 + 0.4 * rand01('sn', i, 'v')) + 3 * rand01('sn', i)) % 3); m.position.set(-2.4 + 4.8 * rand01('sn', i, 'x') + 0.1 * Math.sin(t * 2 + i), y, -1.2 + 3.2 * rand01('sn', i, 'z')); }); breath.at(t, k); cold.intensity = 26 * k; heap.visible = k > 0; heap.scale.setScalar(Math.max(0.01, k)); };
  /** Which rings are not there: the outline of a shirt. A sheet nx by ny, body half as wide as b, a neck n wide. */
  const cutShirt = (sheet, w, h, b, n) => (i, j) => { const [x, y] = sheet.at(i, j), a = Math.abs(x) / w, v = (h - y) / (2 * h); return (v > 0.36 && a > b) || (v < 0.36 && a > 0.98 - 0.1 * v) || (a < n && v < 0.1 * (1 - (a / n) ** 2) + 0.02); }; /* v: 0 at the top, 1 at the hem */
  const shirtA = cutShirt(Sa, 9.2, 5.6, 0.6, 0.24), shirtB = cutShirt(Co, 5.8, 6.6, 0.66, 0.24);
  const G = '#ffc93c', B1 = '#ff7a4d', B2 = '#5fb8ff';
  return {
    ask: { flash: { of: 'cut', at: (l) => l.word('many'), before: 1.0 } },
    teller: S.shot({ update(t, u, line) {
      winter(t, 0); Co.set(null, null, shirtB); const p = ramp(u, 0.02, 0.14), y = lerp(0.95, 1.36, p); sample.visible = true;
      talk(S.P, t, { r: V(0.2, y, 0.56), l: V(-0.2, y, 0.56) }); // he holds it up by the shoulders, and it hangs and sways
      sample.position.set(0, y - 0.2, 0.62); Sa.set((x, yy) => [0, 0, 0.6 * Math.sin(t * 3 + yy * 0.4) * (1 - (yy + 5.6) / 11.2) + 0.012 * x * x], null, shirtA);
    } }),
    weave: { group: T.g, radius: 9, cam: move(V(0.8, 4.6, 12.5), V(0, 3.6, 0), V(W.at(CI, CJ)[0], 4.0, 6.4), V(W.at(CI, CJ)[0], 3.6, 0)),
      update(t, u, line) {
        T.show('weave', t); const a = line.word('ring') - 0.02, b = line.word('above'), c = line.word('below');
        W.set((x, y) => [0, 0, 0.1 * Math.sin(t * 1.6 + x * 0.6 + y)], (i, j) => { if (i === CI && j === CJ && u > a) return G; const n = near(i, j); return n === 1 && u > b - 0.04 ? B1 : n === 2 && u > c - 0.04 ? B2 : null; });
      },
      notes: [note('Two above', V(0, 3.6 + DY + 0.45, 0.5), (l) => l.word('above') - 0.04, (l) => l.word('no') - 0.02), note('Two below', V(0, 3.6 - DY - 0.5, 0.5), (l) => l.word('below') - 0.04, (l) => l.word('no') - 0.02, { down: true })],
      hits: (l) => [[l.word('above') - 0.03, 'coins'], [l.word('below') - 0.03, 'coins']] },
    cut: { group: T.g, radius: 9, cam: move(V(2.6, 6.2, 13.0), V(0.2, 2.5, 0), V(1.6, 5.4, 11.2), V(0.1, 2.1, 0)),
      update(t, u, line, d) {
        T.show('cut', t); const hit = line.word('many') - 0.01, s = (u - hit) * d, down = s < 0 ? ease(clamp01((s + 0.42) / 0.42)) ** 2 : 1, back = s > 0 ? 0.55 * Math.exp(-s * 6) * Math.abs(Math.sin(s * 16)) : 0, press = s > 0 ? 0.34 * Math.exp(-s * 1.2) * (1 - 0.5 * Math.exp(-s * 9)) + 0.16 : 0, lift = ramp(u, line.word('edge') + 0.1, 1);
        bl.position.set(-1.95, lerp(4.6, 1.92 - press, down) + back + 0.5 * lift, 0.5); bl.rotation.set(0, 0, -Math.PI / 2 + lerp(1.15, 0.4, down) + 0.06 * lift, 'YXZ'); // the whole sword in the frame, the hilt up on the right: it lands with the part near its point
        const w = ramp(u, line.word('share') - 0.04, line.word('share') + 0.1);
        C.set((x, y) => [0, 0, hump(x, y) - press * Math.exp(-((y + 0.5) ** 2) / (0.5 + 1.6 * w) - ((x + 1.1) ** 2) / (1.4 + 2 * w))], (i, j) => { const [x, y] = C.at(i, j); return s > 0 && Math.hypot((x + 1.1) / 1.5, y + 0.5) < 0.7 + 1.5 * w ? '#ffc93c' : null; });
        sparks.at(s); glow[0].intensity = s > 0 ? 45 * Math.exp(-s * 8) : 0;
      },
      notes: [note('Many rings share it', V(-0.5, 1.7, 2.0), (l) => l.word('share') - 0.02, 1, { kind: 'good', down: true })],
      hits: (l) => [[l.word('many') - 0.01, 'clang']] },
    rivet: { group: T.g, radius: 9, cam: move(V(0.6, 4.2, 10.5), V(0, 2.7, 0), V(-3.8, 4.1, 8.2), V(0.1, 2.8, 0)),
      update(t, u, line, d) {
        T.show('rivet', t); const sw = line.word('flatten') - 0.012, isBad = u < sw, op = line.word('blow'), tipY = (s, y0) => lerp(8.2, y0, clamp01(s / 0.28 + 1) ** 2), k = clamp01((3.95 - tipY((u - op) * d, 2.75)) / 1.15) /* as wide as the blade that is between the ends */, hold = line.word('rivet') + 1.0 / d;
        bad.visible = isBad; good.visible = !isBad; const jerk = isBad && k > 0 ? 0.05 * Math.sin(t * 60) * (1 - k) : 0, back = ramp(u, line.word('so') - 0.01, sw - 0.004), open = k * lerp(1, 0.26, back), bi = Math.round(open * (STEPS - 1)), wide = wire(GAP(bi)), hit1 = sw + 0.4 / d;
        bends.forEach((m, i) => { m.visible = i === bi; }); bad.position.x = jerk;
        const rv0 = line.word('rivet'), seat = ramp(u, line.word('close') - 0.02, rv0 - 0.04), flat = ramp(u, hit1 - 0.004, hit1 + 0.008), test = u > hold ? Math.exp(-(u - hold) * d * 5) : 0;
        { const at = isBad ? op : hold, s = (u - at) * d, y0 = isBad ? 2.75 : 3.98, y = s < 0 ? tipY(s, y0) : isBad ? y0 + 5.4 * ease(clamp01((s - 0.35) / 0.4)) : y0 + 1.5 * Math.sin(Math.min(1.57, s * 6)) * Math.exp(-s * 0.4); poke.visible = s > -0.28 && y < 8.1; poke.position.set(isBad ? 0 : 0.5 * clamp01(s * 3), y, 0.02); poke.rotation.z = isBad ? 0 : -0.35 * clamp01(s * 4); pSparks.at(isBad ? -1 : s); }
        hooks.forEach((h, i) => { h.visible = false; });
        good.scale.setScalar(1); rivet.visible = u > line.word('close') - 0.03; rivet.position.z = lerp(3, 0, seat); head.scale.setScalar(lerp(0.7, 1.25, ramp(u, rv0 - 0.01, rv0 + 0.02))); ends.forEach(({ f, s }) => { f.scale.set(lerp(0.3, 0.52, flat), lerp(0.2, 0.27, flat), lerp(0.2, 0.1, flat)); f.position.set(s * lerp(0.36, 0.16, flat), lerp(1.1, 1.15, flat), s * 0.085 * flat); }); /* round ends, beaten flat until one lies on the other */ const q = (Math.abs(u - hit1) < Math.abs(u - rv0) ? u - hit1 : u - rv0) * d, h1 = q < 0 ? clamp01(q / 0.42 + 1) ** 2 : 1 - ease(clamp01(q / 0.4)); hammer.visible = !isBad && h1 > 0.001; hammer.position.set(lerp(3.4, 0, h1), lerp(5.6, 3.75, h1), lerp(3.4, 1.12, h1)); hammer.rotation.set(Math.PI / 2 + 0.7 * (1 - h1), 0, 2.2, 'ZXY'); good.position.x = 0.03 * test * Math.sin(t * 38);
      },
      notes: [note('Ends only touch', V(0, 4.0, 0.2), (l) => l.word('ends') - 0.03, (l) => l.word('blow') - 0.02), note('Open!', V(0, 1.0, 0.2), (l) => l.word('blow') + 0.02, (l) => l.word('flatten') - 0.02, { kind: 'bad', free: true }), note('The rivet', V(0, 3.5, 0.4), (l) => l.word('rivet') + 0.05, 1, { kind: 'good', down: true })],
      hits: (l, d) => [[l.word('blow'), 'clang'], [l.word('flatten') - 0.012 + 0.4 / d, 'chisel'], [l.word('rivet'), 'chisel'], [l.word('rivet') + 1.0 / d, 'clang']] },
    padding: { group: T.g, radius: 9, cam: move(V(0.6, 4.0, 10.5), V(0, 1.7, 0), V(-0.4, 3.4, 9.6), V(0, 1.6, 0)),
      update(t, u, line, d) {
        // first the mail alone on the egg, then the padded coat between them
        T.show('padding', t); const h1 = line.word('punch'), sw = line.word('them') - 0.02, land = ramp(u, 0.05, 0.17), h2 = line.word('coat') + 0.05, two = u > sw, h = two ? h2 : h1, s = (u - h) * d, dn = s < 0 ? clamp01((s + 0.3) / 0.3) ** 2 : 1, up = clamp01((s - 0.35) / 0.5), smash = !two && s > 0;
        const slide = two ? 1 - ramp(u, sw, sw + 0.1) : 0, sq = two && s > 0 ? 0.34 * Math.exp(-s * 2.2) : 0, topY = two ? 2.18 - sq * 0.9 : smash ? 0.5 : 1.36;
        mace.position.set(0.02, lerp(5.4, topY + 0.62, dn) + 2.6 * ease(up), 0); mace.rotation.z = -0.35 * (1 - dn) - 0.2 * up; mace.visible = !two || u > sw + 0.08;
        egg.visible = !smash; yolk.visible = white.visible = smash; const g = clamp01(s * 4); white.scale.setScalar(0.2 + 0.8 * g); shells.forEach((m, i) => { m.visible = smash; const a = i * 0.7; m.position.set(Math.cos(a) * 1.5 * g, 0.05 + 0.5 * Math.sin(Math.PI * clamp01(s * 2.4)), 0.4 + Math.sin(a) * 0.9 * g); m.rotation.set(a, a * 2, g * 2); });
        quilt.visible = two; quilt.position.set(0, 1.62 + 3.2 * slide, 0); if (two) Q((x) => -1.05 * (1 - Math.exp(-x * x / 2.4)) - sq * 0.55 * Math.exp(-x * x * 1.2), (x) => 1 - 1.3 * sq * Math.exp(-x * x * 1.2));
        eSheetG.position.set(0, two ? 2.18 + 3.2 * slide : 1.36 + 2.5 * (1 - land), 0); E.set((x, y) => { const X = x * 0.62, over = two ? Math.exp(-X * X / 2.4) : Math.exp(-(X * X) / 0.9 - (y * y * 0.38) / 1.2), hgt = two ? 1.05 : 1.25 * lerp(0.12, 1, land ** 3); return [0, 0, (-hgt * (1 - over) - (two ? sq * 0.9 * Math.exp(-X * X * 1.2) : smash ? 0.86 * Math.exp(-X * X) : 0)) / 0.62]; });
      },
      notes: [note('Mail alone', V(-0.9, 0.9, 1.0), 0.16, (l) => l.word('punch') - 0.03), note('A padded coat', V(-1.6, 1.7, 1.6), (l) => l.word('padded') - 0.05, 1, { down: true, kind: 'good' })],
      hits: (l) => [[l.word('punch'), 'splat'], [l.word('coat') + 0.05, 'thud']] },
    point: { group: T.g, radius: 9, cam: move(V(-5.0, 4.4, 9.4), V(0.2, 3.2, 0.6), V(-3.4, 3.9, 6.6), V(0.1, 3.2, 0.3)),
      update(t, u, line, d) {
        T.show('point', t); const inn = line.word('goes'), b = line.word('bursts') - 0.01, s = (u - b) * d, k = ramp(u, inn - 0.1, inn), push = ramp(u, line.word('pushes') - 0.02, b), thr = s > 0 ? ease(clamp01(s / 0.22)) : 0;
        const deep = 0.75 * push * (1 - 0.6 * thr), seek = 1 - k, z = lerp(lerp(2.5, 0.9, ramp(u, 0.0, inn - 0.1)), -0.02, k) - 0.75 * push * 1.0 - 1.6 * thr; pg.updateWorldMatrix(true, false); spike.rotation.y = 0.35; spike.position.copy(pt.worldToLocal(pg.localToWorld(V(PX + 0.35 * seek * Math.sin(t * 1.9), PY + 0.45 * seek * Math.sin(t * 2.7), z))));
        const tremble = u > inn && s < 0 ? 0.02 * Math.sin(t * 45) * push : 0;
        PT.set((x, y, i, j) => { const r2 = (x - PX) ** 2 + (y - PY) ** 2, open = thr * 0.24 * Math.exp(-r2 / 0.6), l = Math.sqrt(r2) || 1; return [((x - PX) / l) * open, ((y - PY) / l) * open + tremble, -deep * Math.exp(-r2 / 1.5)]; }, (i, j) => (i === PI_ && j === PJ && u > inn - 0.02 ? (push > 0.3 ? '#ff5a3c' : G) : null), (i, j) => s > 0 && i === PI_ && j === PJ);
        burstRing.forEach((m, i) => { const q = i ? 1 : -1; m.visible = s > 0 && s < 1.6; m.position.set(PX + q * (0.1 + 2.2 * Math.max(0, s)), PY + 1.6 * s - 4.5 * s * s, 0.2 + 1.8 * Math.max(0, s)); m.rotation.set(s * 7, s * 5 * q, 0); }); pSpark.at(s);
      },
      notes: [note('One single ring', () => V(-0.2, 3.75, 0.3), (l) => l.word('single') - 0.03, (l) => l.word('bursts') - 0.02, { kind: 'bad' })],
      hits: (l) => [[l.word('bursts') - 0.01, 'clang']] },
    joke: S.shot({ update(t, u, line) {
      const k = ramp(u, line.word('cold') - 0.14, line.word('cold') - 0.02), sh = 0.012 * k * Math.sin(t * 42); winter(t, k); Co.set(null, null, shirtB); sample.visible = k < 0.95; const fold = 0.5 + 0.5 * Math.sin(t * 3.2), hy = 1.36 - 0.1 * fold; /* the shirt bends in his hands like cloth */
      const dw = ramp(u, line.word('cold') - 0.14, line.word('cold') - 0.08), up = ramp(u, line.word('cold') - 0.07, line.word('cold') - 0.01), rub = 0.05 * up * Math.sin(t * 15), hand = (q) => V(q * lerp(0.2, 0.045, up), lerp(lerp(hy, 0.85, dw), 1.47, up) + q * rub + sh, lerp(0.56, 0.44, up)); sample.position.set(0, lerp(hy, 0.5, dw) - 0.2, 0.62); Sa.set((x, y) => [0, 0, 1.3 * Math.sin(t * 3.2 + y * 0.5) * (1 - (y + 5.6) / 11.2) + (0.012 + 0.05 * fold) * x * x], null, shirtA);
      talk(S.P, t, { r: hand(1), l: hand(-1), lean: 0.14 * up }); S.P.root.position.set(sh, -0.04 * k, 0);
    } }),
    end: S.end((t) => { winter(t, 0); Co.set(null, null, shirtB); sample.visible = false; S.P.root.position.set(0, 0, 0); }),
  };
}
