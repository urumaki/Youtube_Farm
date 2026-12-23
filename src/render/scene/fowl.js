// The yard's and the wood's birds (owner 2026-12-23: the animals redone like the falcon): hen, goose, a small bird on a perch. Soft bodies
// (sculpt.js) with the feathers painted on; they look along +z and stand on y = 0. The falcon, the pigeon and the crow are in howto/raptor.js.
import * as THREE from 'three';
import { limb } from './camel.js';
import { sculpt, ball, bone, chain } from './sculpt.js';
import { FUR, plain, put, joint, eyes, lighter, darker } from './beasts.js';

/** Rows of feathers drawn on a body: each scale's rim lighter, `n` scales to the metre; not above `top`. */
const scales = (rim, n, k = 0.4, top = 9) => { const R = new THREE.Color(rim); return (c, x, y, z) => {
  if (y > top) return; const v = z * n, r = Math.floor(v), u = (y + Math.abs(x) * 0.6) * n + (r % 2) * 0.5, d = Math.hypot(u - Math.floor(u) - 0.5, (v - r) * 0.9);
  if (d > 0.52) c.lerp(R, k); else c.multiplyScalar(0.94 + 0.12 * d);
}; };
/** Two legs with three toes in front and one behind (or webbed), their feet on the ground. */
function feet(g, key, { x, y, z = 0, r, toe, color, web = false }) {
  const P = [bone([x, y, z], [x, r, z + 0.005], r, r * 0.8, color, r), ...[-0.5, 0, 0.5].map((a) => bone([x, r * 0.8, z], [x + toe * Math.sin(a), r * 0.55, z + toe * Math.cos(a)], r * 0.8, r * 0.5, color, r)), bone([x, r * 0.8, z], [x, r * 0.5, z - toe * 0.5], r * 0.7, r * 0.4, color, r)];
  if (web) P.push(ball([x, r * 0.5, z + toe * 0.5], [toe * 0.42, r * 0.5, toe * 0.45], color, r));
  put(sculpt(key, P, { cell: r * 0.75 }), FUR, g);
}

/** A hen about 0.4 m high: { g, head, wings }. The head pecks about its x axis; the wings beat about z (wings[0] is at -x). */
export function hen({ color = '#c9a878', tail = null, sits = false } = {}) {
  const g = new THREE.Group(), K = `hen${color}`, D = darker(color, 0.3), L = lighter(color, 0.5), T = tail ?? darker(color, 0.45), RED = '#c9281f', LEG = '#dba437';
  put(sculpt(`${K}${T}`, [ball([0, 0.19, 0.03], [0.098, 0.1, 0.115], color, 0.05), ball([0, 0.205, -0.06], [0.085, 0.083, 0.1], color, 0.05), bone([0, 0.22, 0.09], [0, 0.325, 0.115], 0.066, 0.042, color, 0.05),
    ...[[0, 0.33, -0.17, -0.5], [0.022, 0.315, -0.185, -0.7], [0.036, 0.29, -0.19, -0.95]].map(([x, y, z, a]) => ball([x, y, z], [0.013, 0.085, 0.034], T, 0.025, [a, 0, 0])), ball([0, 0.25, -0.13], [0.045, 0.06, 0.06], color, 0.04), ball([0.045, 0.115, 0.0], [0.034, 0.042, 0.042], color, 0.05)], { cell: 0.0105, paint: (() => { const P = new THREE.Color(L), Q = new THREE.Color(D); return (c, x, y, z, ny) => { if (ny < 0) c.lerp(P, Math.min(0.7, -ny * 0.8)); if (z < -0.02 && y < 0.3) c.lerp(Q, 0.35 * Math.max(0, Math.sin(z * 210 + 6 * Math.abs(x)))); }; })() }), FUR, g);
  if (!sits) feet(g, `${K}/feet`, { x: 0.042, y: 0.1, r: 0.0085, toe: 0.055, color: LEG });
  const head = joint(g, [0, 0.33, 0.115]);
  put(sculpt(`${K}/head`, [bone([0, -0.045, -0.006], [0, 0.035, 0.012], 0.05, 0.038, color, 0.02), bone([0, 0.032, 0.045], [0, 0.024, 0.083], 0.016, 0.004, '#e3a92f', 0.006), ball([0.012, 0.0, 0.043], [0.009, 0.021, 0.01], RED, 0.008), ball([0.027, 0.036, 0.031], [0.013, 0.013, 0.013], RED, 0.003),
    ...[[0.038, 0.074, 0.014], [0.017, 0.087, 0.016], [-0.006, 0.083, 0.014], [-0.026, 0.066, 0.011]].map(([z, y, r]) => ball([0, y, z], [0.0095, r, r * 0.8], RED, 0.006))], { cell: 0.0056 }), FUR, head);
  eyes(head, [0.0335, 0.041, 0.034], 0.0078, { iris: '#d9822b' });
  const wings = [-1, 1].map((s) => {
    const w = joint(g, [s * 0.078, 0.24, 0.03]), P = [ball([0.01, -0.03, -0.015], [0.018, 0.05, 0.08], color, 0.02)];
    for (let i = 0; i < 4; i++) P.push(ball([0.016 + 0.002 * i, -0.02 - 0.018 * i, -0.075 - 0.005 * i], [0.0105, 0.0145, 0.062], i % 2 ? D : color, 0.004, [0.12, 0, 0]));
    const m = put(sculpt(`${K}/wing`, P, { cell: 0.0065, sym: false, paint: (() => { const Q = new THREE.Color(D); return (c, x, y, z) => { if (z < -0.05) c.lerp(Q, Math.min(0.6, (-0.05 - z) * 9)); }; })() }), FUR, w); m.scale.x = s;
    return w;
  });
  return { g, head, wings };
}

const swan = (pts, ra, rb, color) => { const C = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = 14, P = Array.from({ length: n + 1 }, (_, i) => C.getPoint(i / n).toArray()); return P.slice(1).map((p, i) => bone(P[i], p, ra + (rb - ra) * Math.min(1, (i / n) * 1.6), ra + (rb - ra) * Math.min(1, ((i + 1) / n) * 1.6), color, 0.012)); };
/** A goose about 0.65 m high: { g, neck }; the neck dips to the grass about its x axis. */
export function goose({ color = '#f3f0e8' } = {}) {
  const g = new THREE.Group(), K = `goose${color}`, O = '#e58a27', S = '#cfc8b8';
  put(sculpt(K, [ball([0, 0.25, 0.02], [0.118, 0.112, 0.18], color, 0.06), ball([0, 0.27, -0.14], [0.092, 0.085, 0.13], color, 0.06), bone([0, 0.29, -0.22], [0, 0.345, -0.33], 0.05, 0.016, color, 0.05), bone([0, 0.27, 0.11], [0, 0.37, 0.19], 0.088, 0.055, color, 0.06), ball([0.055, 0.17, -0.01], [0.04, 0.05, 0.055], color, 0.06),
    ...[0, 1, 2].map((i) => ball([0.1 - 0.012 * i, 0.292 - 0.026 * i, -0.06 - 0.05 * i], [0.02, 0.05 - 0.008 * i, 0.15], i ? S : color, 0.016, [0.14, 0.12, 0]))], { cell: 0.0125, paint: scales('#d8d1c1', 17, 0.3, 0.33) }), FUR, g);
  feet(g, `${K}/feet`, { x: 0.055, y: 0.14, r: 0.0115, toe: 0.085, color: O, web: true });
  const neck = joint(g, [0, 0.34, 0.18]);
  put(sculpt(`${K}/neck`, [...swan([[0, -0.03, -0.02], [0, 0.06, 0.028], [0, 0.15, 0.035], [0, 0.24, 0.022], [0, 0.3, 0.035]], 0.058, 0.033, color), ball([0, 0.305, 0.05], [0.041, 0.041, 0.055], color, 0.03), bone([0, 0.3, 0.095], [0, 0.285, 0.155], 0.026, 0.0145, O, 0.012), ball([0, 0.325, 0.09], [0.016, 0.017, 0.018], O, 0.01)], { cell: 0.0108 }), FUR, neck);
  eyes(neck, [0.036, 0.317, 0.066], 0.0085);
  return { g, neck };
}

/** A small bird on a perch at y = 0, its wings shut (a tit, a pigeon, a tame hawk): { g, head }. s: its size; about 0.32 m high at 1. */
export function smallBird({ body = '#7a5a3a', breast = '#d9c9a8', s = 1 } = {}) {
  const g = new THREE.Group(), G = joint(g, [0, 0, 0]), K = `bird${body}${breast}`, D = darker(body, 0.4), LEG = '#c79a4a';
  G.scale.setScalar(s);
  put(sculpt(K, [ball([0, 0.13, 0.0], [0.076, 0.105, 0.082], body, 0.03, [0.35, 0, 0]), ball([0, 0.125, 0.035], [0.062, 0.088, 0.062], breast, 0.03, [0.2, 0, 0]), ball([0, 0.2, 0.012], [0.055, 0.06, 0.055], body, 0.04), bone([0, 0.07, -0.06], [0, -0.05, -0.115], 0.03, 0.018, D, 0.03), ball([0, -0.05, -0.115], [0.034, 0.035, 0.009], D, 0.02, [0.45, 0, 0]),
    ball([0.066, 0.13, -0.012], [0.019, 0.085, 0.048], body, 0.012, [0.45, 0, 0.08]), ball([0.064, 0.085, -0.043], [0.013, 0.085, 0.026], D, 0.008, [0.5, 0, 0.12]), bone([0.028, 0.05, 0.02], [0.028, 0.008, 0.024], 0.0075, 0.0055, LEG, 0.008), ...[-0.4, 0, 0.4].map((a) => bone([0.028, 0.006, 0.02], [0.028 + 0.03 * Math.sin(a), 0.004, 0.02 + 0.034 * Math.cos(a)], 0.0052, 0.0038, LEG, 0.003))], { cell: 0.0072, paint: (() => { const L = new THREE.Color(lighter(body, 0.3)); return (c, x, y, z) => { if (z < 0.03 && y < 0.19) c.lerp(L, 0.3 * Math.max(0, Math.sin(y * 150 + Math.abs(x) * 30))); }; })() }), FUR, G);
  const head = joint(G, [0, 0.245, 0.018]);
  put(sculpt(`${K}/head`, [ball([0, 0.01, 0], [0.053, 0.05, 0.055], body, 0.02), ball([0, -0.016, 0.024], [0.037, 0.032, 0.034], breast, 0.02)], { cell: 0.0082 }), FUR, head);
  const beak = put(new THREE.ConeGeometry(0.0125, 0.042, 14).rotateX(Math.PI / 2), plain('#d9a637', 0.5), head, [0, 0.002, 0.068]); beak.rotation.x = 0.2;
  eyes(head, [0.0415, 0.018, 0.031], 0.0094);
  return { g, head };
}
