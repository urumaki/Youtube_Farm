// Birds seen near (owner 2026-12-23: a better falcon): one body from the neck to the tail with its plumage painted on, and wings with a
// shoulder, an elbow and a wrist, so that the same feathers are spread in flight and lie along the body when the wing is shut.
import * as THREE from 'three';
import { cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, clamp01, ease, mesh, group, std, sheet } from './kit.js';

const RAD = Math.PI / 180, mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
/** One feather along +x from the origin, a little hollow, its top and its underside coloured apart; `bars` dark bands below. */
function quill(l, w, { top, edge, under, bar, bars = 0, tip = 0.5, bend = 0.05 }) {
  const n = 18, m = 6, pos = [], col = [], idx = [], c = new THREE.Color(), T = new THREE.Color(top), D = new THREE.Color(edge), U = new THREE.Color(under), B = new THREE.Color(bar);
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const k = i / n, v = (j / m) * 2 - 1; // the vane: narrow at the root, full in the middle, its end rounded
      const half = (w / 2) * Math.min(1, 0.35 + k * 3.2) * (k > tip ? Math.sqrt(Math.max(0, 1 - ((k - tip) / (1 - tip)) ** 2.4)) : 1);
      pos.push(k * l, side * 0.004 - bend * l * k * k * 0.5 - 0.09 * w * v * v, v * half);
      if (side > 0) c.copy(T).lerp(D, Math.max(clamp01((Math.abs(v) - 0.72) * 3), clamp01((k - 0.93) * 12)) * 0.75).multiplyScalar(Math.abs(v) < 0.1 ? 0.72 : 1);
      else c.copy(U).lerp(B, bars && Math.sin(k * bars * Math.PI * 2) > 0.1 ? 0.8 : clamp01((k - 0.86) * 6) * 0.8);
      col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = base + i * (m + 1) + j, b = a + m + 1; if (side > 0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** The body: rings from the root of the tail (z -0.95) to the neck, wide at the shoulders; `paint(c, w, h)` draws its plumage (x: once round from the breast's middle, y: tail below, neck above). */
function trunk(parent, rows, paint) {
  const N = 48, L = 44, pos = [], uv = [], idx = [], at = (z) => { let i = 0; while (i < rows.length - 2 && z > rows[i + 1][0]) i++; const k = ease((z - rows[i][0]) / (rows[i + 1][0] - rows[i][0])); return rows[i].map((x, j) => lerp(x, rows[i + 1][j], j ? k : 0)); };
  const z0 = rows[0][0], z1 = rows.at(-1)[0];
  for (let i = 0; i <= L; i++) { const z = lerp(z0, z1, i / L), [, w, up, dn, y] = at(z); for (let j = 0; j <= N; j++) { const a = (j / N) * Math.PI * 2, s = Math.sin(a), c = -Math.cos(a); pos.push(w * s, y + (c > 0 ? up : dn) * c, z); uv.push(j / N, i / L); } }
  for (let i = 0; i < L; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const { mat } = sheet(1024, 1024, paint); mat.side = THREE.DoubleSide; mat.roughness = 1;
  return mesh(g, mat, parent);
}

/**
 * A bird in flight or on a perch: { g, head, legs, close(flap, k), pose(flap, fold), tail(spread) }. It looks along +z.
 * close: the wings raised by `flap` (radians), spread at k 0, shut along the body at k 1, every step between.
 */
export function flier(parent, o) {
  const g = group(parent), vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), slate = std(o.back, { roughness: 1 });
  trunk(g, o.rows, o.paint);
  const head = group(g, ...o.head), legs = group(g, 0, -0.33, -0.12);
  // the tail: twelve feathers, one over the other, that open like a fan
  const T = Array.from({ length: 12 }, (_, i) => { const k = (i - 5.5) / 5.5, f = mesh(quill(o.tail * (1 - 0.1 * k * k), 0.2, { ...o.feather, top: i % 2 ? o.tailTop : mix(o.tailTop, '#000', 0.12), bars: o.bars ? 5 : 0, tip: 0.8, bend: 0.02 }), vc, g, 0.05 * k, 0.05 - 0.012 * Math.abs(k), -0.72); f.userData.k = k; return f; });
  const tail = (s) => T.forEach((f) => { f.rotation.y = Math.PI / 2 - f.userData.k * lerp(0.06, 0.5, s); });
  tail(0);
  const NS = 10, NP = 10, [LA, LB, LH] = o.bones, wings = [1, -1].map((s) => {
    const side = group(g), sh = group(side), hand = group(sh); side.scale.x = s; sh.rotation.order = 'YXZ';
    const bone = (p, l, r0, r1) => mesh(new THREE.SphereGeometry(1, 18, 12).scale(l * 0.6, r0, r1), slate, p);
    const arm = bone(sh, LA, 0.062, 0.12), fore = bone(sh, LB, 0.056, 0.1), palm = bone(hand, LH, 0.05, 0.075), fs = [];
    const add = (i, prim, row) => {
      const n = prim ? NP : NS, k = i / (n - 1), full = prim ? lerp(o.sec * 1.12, o.prim, Math.sin(k * 1.75) ** 0.9) : o.sec * (1 - 0.06 * k), l = full * [1, 0.56, 0.32][row], w = [prim ? 0.2 : 0.25, 0.2, 0.17][row] * (o.wide || 1);
      const top = mix(row ? o.back : prim ? o.primTop : o.secTop, i % 2 ? '#ffffff' : '#000000', 0.05 + 0.05 * rand01('quill', i, row));
      const m = mesh(quill(l, w, { ...o.feather, top, bars: row || !o.bars ? 0 : prim ? 7 : 5, tip: prim && !row ? 0.42 : 0.68, bend: prim ? 0.05 : 0.08 }), vc, prim ? hand : sh); fs.push({ m, k, prim, row });
    };
    for (let row = 0; row < 3; row++) { for (let i = 0; i < NS; i++) add(i, false, row); for (let i = 0; i < NP; i++) add(i, true, row); }
    return { sh, hand, arm, fore, palm, fs };
  });
  const dir = (a) => [Math.cos(a * RAD), Math.sin(a * RAD)], lay = (m, x, z, a) => { m.position.x = x; m.position.z = z; m.rotation.y = -a * RAD; };
  const close = (flap, fold = 0) => {
    const k = clamp01(fold), q = ease(k), a1 = lerp(-14, -104, k), a2 = lerp(16, 76, k), a3 = lerp(-12, -88, k), d1 = dir(a1), d2 = dir(a2), d3 = dir(a3), E = [LA * d1[0], LA * d1[1]], W = [E[0] + LB * d2[0], E[1] + LB * d2[1]];
    for (const { sh, hand, arm, fore, palm, fs } of wings) {
      sh.position.set(lerp(0.22, o.side, q), lerp(0.13, 0.25, q), 0.36); sh.rotation.set(0, lerp(0, 0.2, q), lerp(flap, -1.2, q));
      hand.position.set(W[0], -0.01 - 0.02 * q, W[1]); hand.rotation.z = flap * 0.5 * (1 - q);
      lay(arm, E[0] / 2, E[1] / 2, a1); lay(fore, (E[0] + W[0]) / 2, (E[1] + W[1]) / 2, a2); lay(palm, (LH * d3[0]) / 2, (LH * d3[1]) / 2, a3); arm.position.y = 0.01; arm.scale.setScalar(1 - 0.35 * q); fore.scale.set(1, 1, 1 + 0.5 * q); fore.position.x += 0.12 * q;
      for (const { m, k: i, prim, row } of fs) {
        const y = 0.02 * row + 0.004 * (prim ? -i : i) * 4 * (1 - 0.4 * q), on = 0.035 * row; // the shorter rows lie over the roots
        if (prim) { const r = LH * i, x = r * d3[0] + lerp(0, 0.17 + 0.06 * i, q), z = r * d3[1] * lerp(1, 0.6, q) + on; lay(m, x, z, lerp(lerp(-84, -20, i ** 0.85), -89 + 3 * i, q)); m.position.y = y; }
        else { // from beside the body to the wrist
          const s = i * (LA + LB), p = s < LA ? [d1[0] * s, d1[1] * s] : [E[0] + d2[0] * (s - LA), E[1] + d2[1] * (s - LA)], shut = [lerp(-0.03, 0.25, i), lerp(-0.42, 0.0, i)];
          lay(m, lerp(p[0], shut[0], q), lerp(p[1], shut[1], q) + on, lerp(lerp(-93, -84, i), -91 + 3 * i, q)); m.position.y = y + 0.012 * q;
        }
      }
    }
  };
  close(0, 0);
  return { g, head, legs, tail, close, pose: close };
}

// ---- what is painted on a body
export const plumage = ({ back, light, dark, belly, mark, edge = 0.27, neck = null }) => (c, w, h) => {
  const hex = (x) => `#${new THREE.Color(x).getHexString()}`;
  c.fillStyle = hex(back); c.fillRect(0, 0, w, h);
  // the back's feathers: rows of scales, each with a pale rim, the free end toward the tail
  for (let r = 0; r < 30; r++) for (let i = -1; i < 27; i++) { const x = ((i + (r % 2) / 2) / 26) * w, y = h - 14 - (r / 30) * h; c.beginPath(); c.ellipse(w - x, h - y, w / 46, h / 24, 0, 0, 7); c.fillStyle = hex(mix(back, dark, 0.45 * rand01('scale', r, i))); c.fill(); c.lineWidth = 2.5; c.strokeStyle = hex(mix(back, light, 0.5)); c.stroke(); }
  // breast and belly: cream in the middle of both ends of the sheet, its border torn like feathers
  for (const s of [0, 1]) { c.beginPath(); c.moveTo(s * w, 0); for (let i = 0; i <= 60; i++) { const y = (i / 60) * h, k = 1 - i / 60, e = (edge + 0.03 * Math.sin(k * 5) + 0.018 * (rand01('rag', s, i) - 0.5) - 0.02 * (k > 0.9 ? (k - 0.9) * 10 : 0)) * w; c.lineTo(s ? w - e : e, y); } c.lineTo(s * w, h); c.closePath(); c.fillStyle = hex(belly); c.fill(); }
  if (mark) for (let r = 0; r < 25; r++) { // dark bars across the belly, small drops on the breast, none at the throat
    const k = r / 28, y = h - (0.04 + k) * h, big = 1 - k; if (k > 0.86) continue;
    for (const s of [0, 1]) for (let i = 0; i < 6; i++) { const x = (0.022 + i * 0.044 + (r % 2) * 0.02) * w; if (x > edge * w * 0.95) continue; c.fillStyle = hex(mark); c.beginPath(); c.ellipse(s ? w - x : x, y, (4 + 15 * big) * (0.8 + 0.4 * rand01('bar', r, i)), 3.2 + 1.8 * big, (s ? 1 : -1) * 0.12, 0, 7); c.fill(); }
  }
  neck?.(c, w, h);
};
const SLATE = '#5b6878', BUFF = '#e8dbc2', DARK = '#262d36';
/** The falcon's head about its own middle (radius r), the beak toward +z: dark cap, pale cheeks, the moustache, yellow round the eye; lid(k) draws the third eyelid across. */
export function falconHead(parent, r, fine = 1) {
  const root = group(parent), g = group(root), cap = std('#38414d', { roughness: 0.95 }), dark = std(DARK, { roughness: 0.9 }), yel = std('#e7b52c', { roughness: 0.45 }), horn = std('#566370', { roughness: 0.3 }), S = Math.round(40 * fine);
  g.scale.set(0.94, 0.92, 1.1); // longer than it is high, the crown flat
  // one ball coloured by where it is: cap above and behind, throat and cheek pale, a dark stripe under the eye
  const geo = new THREE.SphereGeometry(r, S * 2, S), p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), CAP = new THREE.Color('#38414d'), PALE = new THREE.Color(BUFF), DK = new THREE.Color(DARK);
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i)) / r, y = p.getY(i) / r, z = p.getZ(i) / r, wob = 0.04 * Math.sin(z * 9) * Math.sin(x * 11);
    const st = Math.exp(-(((z - 0.36 + 0.3 * (y + 0.2)) / 0.19) ** 2)) * clamp01((x - 0.25) * 4) * clamp01((y + 0.72) * 5);
    c.copy(PALE).lerp(CAP, clamp01((y - 0.1 + wob + 0.55 * clamp01((-z - 0.12) * 2.5)) * 9)); c.lerp(DK, clamp01(st * 1.7) * (y < 0.3 ? 1 : 0)); col.set([c.r, c.g, c.b], i * 3);
    if (y > 0.55) p.setY(i, r * (0.55 + (y - 0.55) * 0.72));
  }
  geo.computeVertexNormals(); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), g);
  // the beak: short, deep and hooked, yellow at its root with the round nostril
  mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.3 * r, 0.29 * r, 0.3 * r), yel, g, 0, -0.08 * r, 0.86 * r);
  const cv = new THREE.CatmullRomCurve3([V(0, 0.02, 0.9), V(0, 0.03, 1.18), V(0, -0.12, 1.4), V(0, -0.42, 1.42)].map((v) => v.multiplyScalar(r))), hook = new THREE.TubeGeometry(cv, 24, 1, 14), hp = hook.attributes.position, q = V();
  for (let i = 0; i < hp.count; i++) { const k = Math.floor(i / 15) / 24; cv.getPointAt(k, q); const w = r * 0.26 * (1 - 0.93 * k ** 1.5); hp.setXYZ(i, q.x + (hp.getX(i) - q.x) * w * 0.8, q.y + (hp.getY(i) - q.y) * w, q.z + (hp.getZ(i) - q.z) * w); } hook.computeVertexNormals();
  mesh(hook, horn, g, 0, -0.05 * r, 0); mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.16 * r, 0.09 * r, 0.24 * r), horn, g, 0, -0.22 * r, 0.98 * r); // the lower half
  const lids = [];
  for (const s of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.032 * r, 10, 8), dark, g, s * 0.17 * r, 0.0, 1.1 * r);
    const e = group(g, s * 0.77 * r, 0.17 * r, 0.47 * r), R = 0.225 * r; e.rotation.y = s * 1.05; // looks along its own +z
    mesh(new THREE.TorusGeometry(R, 0.042 * r, 10, 32), yel, e, 0, 0, 0.07 * r).castShadow = false;
    mesh(new THREE.SphereGeometry(R, 32, 24), std('#1c0f08', { roughness: 0.04, envMapIntensity: 3 }), e).castShadow = false;
    if (fine > 1) { mesh(new THREE.SphereGeometry(R * 1.002, 32, 24, 0, Math.PI * 2, 0, 0.78).rotateX(Math.PI / 2), std('#5a3216', { roughness: 0.25 }), e).castShadow = false; mesh(new THREE.SphereGeometry(R * 1.005, 32, 24, 0, Math.PI * 2, 0, 0.46).rotateX(Math.PI / 2), std('#050302', { roughness: 0.1 }), e).castShadow = false; } // near: brown iris and pupil, seen through the lid
    mesh(new THREE.SphereGeometry(0.024 * r, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), e, 0.07 * r, 0.08 * r, R * 0.92).castShadow = false; // a glint
    const brow = mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.4 * r, 0.1 * r, 0.2 * r), cap, e, 0, 0.21 * r, 0.06 * r); brow.rotation.set(0.25, 0, s * 0.2); // the ridge that makes it look fierce
    // the third eyelid: a thin milky shell that slides from the beak's side backwards
    const lidM = new THREE.MeshStandardMaterial({ color: '#c9d8e4', transparent: true, opacity: 0.3, roughness: 0.6, envMapIntensity: 0.3, depthWrite: false });
    const l = mesh(new THREE.SphereGeometry(R * 1.045, 32, 24, 0, Math.PI), lidM, group(e)); l.castShadow = false; l.renderOrder = 3; lids.push({ l, s });
  }
  return { g: root, lid(k) { lids.forEach(({ l, s }) => { l.visible = k > 0.01; l.rotation.y = -s * (1 - k) * Math.PI * 0.62; l.material.opacity = 0.2 * Math.min(1, k * 4); }); } };
}

/** Two feet with their feathered thighs: tuck(k) lets them trail under the tail. */
export function talons(legs, { thigh, foot, claw, size = 1 }) {
  const yel = std(foot, { roughness: 0.5 }), black = std(claw, { roughness: 0.4 }), th = std(thigh, { roughness: 1 });
  const feet = [-1, 1].map((s) => {
    const l = group(legs, s * 0.16, 0, 0); mesh(new THREE.SphereGeometry(1, 16, 12).scale(0.11 * size, 0.2, 0.13 * size), th, l, 0, -0.03, 0.02); mesh(cylGeo(0.045 * size, 0.04 * size, 0.3, 10), yel, l, 0, -0.34, 0);
    l.paw = group(l, 0, -0.5, 0); mesh(new THREE.SphereGeometry(0.06 * size, 10, 8), yel, l.paw, 0, 0.01, 0);
    for (const [a, n] of [[-0.5, 0.24], [0, 0.29], [0.5, 0.24], [Math.PI, 0.16]]) { const t = group(l.paw); t.rotation.y = a; mesh(cylGeo(0.022 * size, 0.034 * size, n, 8).rotateX(Math.PI / 2), yel, t, 0, 0, n / 2); mesh(new THREE.SphereGeometry(0.032 * size, 8, 6), yel, t, 0, 0, n); mesh(new THREE.ConeGeometry(0.022 * size, 0.13 * size, 8).rotateX(Math.PI / 2 + 0.8), black, t, 0, -0.035 * size, n + 0.05 * size); }
    return l;
  });
  return { feet, tuck(k) { feet.forEach((f) => { f.rotation.x = 1.35 * k; f.position.y = 0.1 * k; f.paw.rotation.x = 1.7 * k; }); } };
}

/** The peregrine: broad shoulders, long pointed wings that reach the end of the tail when shut. */
export function falcon(parent) {
  const B = flier(parent, {
    back: SLATE, secTop: '#4f5b6a', primTop: '#343d48', tailTop: '#536070', feather: { edge: '#8894a2', under: '#d8d0c0', bar: '#6c6a68' }, bars: true,
    rows: [[-0.98, 0.07, 0.06, 0.07, 0.04], [-0.75, 0.19, 0.15, 0.2, 0.02], [-0.3, 0.34, 0.27, 0.35, -0.02], [0.2, 0.42, 0.33, 0.42, -0.02], [0.52, 0.38, 0.31, 0.38, 0.04], [0.8, 0.26, 0.24, 0.27, 0.13], [1.06, 0.2, 0.19, 0.2, 0.2]],
    paint: plumage({ back: SLATE, light: '#97a3b1', dark: '#3f4a57', belly: BUFF, mark: '#4b443d', neck: (c, w, h) => { const G = c.createLinearGradient(0, 0, 0, h * 0.16); G.addColorStop(0, '#38414d'); G.addColorStop(1, 'rgba(56,65,77,0)'); c.fillStyle = G; c.fillRect(w * 0.3, 0, w * 0.4, h * 0.16); } }),
    head: [0, 0.22, 1.06], tail: 0.85, bones: [0.4, 0.5, 0.42], sec: 0.68, prim: 1.5, side: 0.4,
  });
  const H = falconHead(B.head, 0.29); H.lid(0);
  return { ...B, H, ...talons(B.legs, { thigh: BUFF, foot: '#e0ad2e', claw: '#15120f' }) };
}

/** The pigeon of the falcon's episode: rounder, shorter wings, the neck that shines, the wing with its two dark bars. */
export function dove(parent) {
  const B = flier(parent, {
    back: '#9aa0a8', secTop: '#a7acb3', primTop: '#6a6d74', tailTop: '#858a92', feather: { edge: '#c3c7cc', under: '#dfe0e0', bar: '#8f9297' }, bars: false,
    rows: [[-0.95, 0.09, 0.07, 0.09, 0.04], [-0.7, 0.22, 0.17, 0.24, 0.02], [-0.2, 0.38, 0.3, 0.38, -0.03], [0.3, 0.42, 0.33, 0.46, -0.03], [0.62, 0.34, 0.3, 0.36, 0.08], [0.84, 0.23, 0.23, 0.24, 0.24], [1.0, 0.18, 0.18, 0.18, 0.36]],
    paint: plumage({ back: '#9aa0a8', light: '#c6cad0', dark: '#7f858e', belly: '#b9bcc1', mark: null, neck: (c, w, h) => { const G = c.createLinearGradient(0, 0, 0, h * 0.27); G.addColorStop(0, '#4a5560'); G.addColorStop(0.35, '#3f7f76'); G.addColorStop(0.7, '#7a5a86'); G.addColorStop(1, 'rgba(122,90,134,0)'); c.fillStyle = G; c.fillRect(0, 0, w, h * 0.27); } }),
    head: [0, 0.42, 1.06], tail: 0.72, bones: [0.38, 0.46, 0.36], sec: 0.74, prim: 1.12, wide: 1.1, side: 0.4,
  });
  mesh(new THREE.SphereGeometry(1, 28, 20).scale(0.205, 0.2, 0.235), std('#5c6670', { roughness: 0.8 }), B.head);
  mesh(new THREE.ConeGeometry(0.05, 0.24, 12).rotateX(Math.PI / 2 + 0.12), std('#4c4a4d', { roughness: 0.6 }), B.head, 0, -0.045, 0.31); mesh(new THREE.SphereGeometry(1, 12, 8).scale(0.05, 0.035, 0.06), std('#e9e6e0'), B.head, 0, 0.0, 0.245);
  for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.046, 14, 10), std('#e0702c', { roughness: 0.2 }), B.head, s * 0.172, 0.045, 0.09); mesh(new THREE.SphereGeometry(0.026, 12, 8), std('#0c0a09', { roughness: 0.1 }), B.head, s * 0.2, 0.047, 0.1); }
  return { ...B, ...talons(B.legs, { thigh: '#b9bcc1', foot: '#c4554a', claw: '#3a3032', size: 0.75 }) };
}

/**
 * The falcon of the daily scenes, about 0.5 m long, its middle at the origin: { g, bird (the same), head, hood, flap(t, k, perched) }. k: how hard
 * it beats its wings (0: it glides); perched: 1 upright on its feet with the wings shut, 0 in the air, or every step between.
 */
export function handFalcon({ scale = 0.21, perched = false } = {}) {
  const g = new THREE.Group(), F = falcon(g), S = F.g, UP = 0.95; S.scale.setScalar(scale);
  const leather = std('#7a3226', { roughness: 0.8 }), hood = group(F.head);
  mesh(new THREE.SphereGeometry(0.33, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(1, 0.95, 1.12), leather, hood).rotation.x = -0.25;
  mesh(cylGeo(0.02, 0.05, 0.22, 8), std('#d9b13b', { roughness: 0.5 }), hood, 0, 0.42, -0.02); // its plume
  hood.visible = false;
  const flap = (t, k = 1, on = false) => {
    const p = ease(clamp01(Number(on)));
    F.close(0.12 + k * 0.62 * Math.sin(t * 15), p); F.tuck(1 - p); F.tail(0.35 * (1 - p));
    S.rotation.x = -UP * p; F.head.rotation.x = UP * p; F.legs.rotation.x = UP * p; // the head looks ahead, the legs stand
    S.position.y = 0.1 * p * (scale / 0.21);
  };
  flap(0, 0, perched);
  return { g, bird: g, head: F.head, hood, flap };
}

/** A pigeon at rest on a perch at y = 0, about 0.3 m high at s 1: { g, head }. */
export function perchedPigeon(s = 1) {
  const g = new THREE.Group(), B = dove(g), k = 0.155 * s, UP = 0.45; B.g.scale.setScalar(k);
  B.close(0, 1); B.tuck(0); B.g.rotation.x = -UP; B.head.rotation.x = UP; B.legs.rotation.x = UP; B.legs.scale.set(1, 0.72, 1); B.g.position.y = 0.84 * k;
  return { g, head: B.head };
}

/** A crow about 0.55 m long, its middle at the origin: { g, pose(flap, fold) }; fold 1: it stands with the wings shut. */
export function crow() {
  const g = new THREE.Group(), INK = '#2b2f3b', S = flier(g, {
    back: INK, secTop: '#333846', primTop: '#20232c', tailTop: '#2a2e3a', feather: { edge: '#59617a', under: '#262a34', bar: '#262a34' }, bars: false,
    rows: [[-0.95, 0.08, 0.07, 0.08, 0.04], [-0.7, 0.2, 0.16, 0.21, 0.02], [-0.2, 0.33, 0.27, 0.34, -0.02], [0.3, 0.37, 0.3, 0.38, -0.02], [0.62, 0.31, 0.27, 0.31, 0.06], [0.88, 0.23, 0.22, 0.23, 0.15], [1.06, 0.19, 0.18, 0.19, 0.2]],
    paint: plumage({ back: INK, light: '#6a748f', dark: '#1d2028', belly: '#2f3340', mark: null }), head: [0, 0.22, 1.1], tail: 0.72, bones: [0.4, 0.5, 0.4], sec: 0.76, prim: 1.28, wide: 1.2, side: 0.36,
  }), T = talons(S.legs, { thigh: INK, foot: '#1b1d24', claw: '#101116', size: 0.75 });
  mesh(new THREE.SphereGeometry(1, 28, 20).scale(0.235, 0.225, 0.27), std(INK, { roughness: 0.75 }), S.head);
  mesh(new THREE.ConeGeometry(0.1, 0.42, 16).rotateX(Math.PI / 2 + 0.1).scale(0.8, 1.1, 1), std('#4a4e5a', { roughness: 0.45 }), S.head, 0, -0.03, 0.4); // the strong straight beak
  for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.04, 14, 10), std('#07070a', { roughness: 0.08 }), S.head, s * 0.19, 0.06, 0.15); mesh(new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), S.head, s * 0.222, 0.078, 0.168); }
  S.g.scale.setScalar(0.24);
  const pose = (flap, fold = 0) => { S.close(flap, fold); S.tail(0.5 * (1 - fold)); T.tuck(1 - fold); S.g.rotation.x = -0.5 * fold; S.head.rotation.x = 0.5 * fold; S.legs.rotation.x = 0.5 * fold; };
  pose(0, 0);
  return { g, pose };
}
