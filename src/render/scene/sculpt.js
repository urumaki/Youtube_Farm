// Soft bodies in code (owner 2026-12-23: the animals redone like the falcon): a form is a list of round parts that melt into one another
// (a signed distance field), turned once into one smooth mesh with its colours painted on the vertices. Used by beasts.js.
import * as THREE from 'three';

const COL = new Map(), hex = (c) => { if (!COL.has(c)) COL.set(c, new THREE.Color(c)); return COL.get(c); };
/** A colour between two, as '#rrggbb'. */
export const blend = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

/** An ellipsoid: its middle, its three half sizes, its colour; k: how far it melts into the rest; rot: [x, y, z] turns. */
export const ball = (c, r, color, k = 0.06, rot = null) => {
  const part = { c, r, k, color: hex(color), R: Math.max(...r) };
  if (rot) part.m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).invert().elements;
  return part;
};
/** A round limb from a to b, as thick as ra at a and rb at b. */
export const bone = (a, b, ra, rb, color, k = 0.06) => ({ a, b, ra, rb, k, color: hex(color), d: b.map((x, i) => x - a[i]), l2: b.reduce((s, x, i) => s + (x - a[i]) ** 2, 0) });
/** A limb through several points, as thick as `rs` says at each. */
export const chain = (pts, rs, color, k = 0.05) => pts.slice(1).map((p, i) => bone(pts[i], p, rs[i], rs[i + 1], Array.isArray(color) ? color[i] : color, k));

/** The same part with a wider fade of its colour into its neighbour's (s metres), its shape unchanged. */
export const soft = (part, s) => ({ ...part, s });
/** Parts moved by (x, y, z), and told which joint they follow (`j`, see beasts.js). */
export const moved = (parts, [x, y, z], j = 0) => parts.flat(3).map((p) => (p.c ? { ...p, j, c: [p.c[0] + x, p.c[1] + y, p.c[2] + z] } : { ...p, j, a: [p.a[0] + x, p.a[1] + y, p.a[2] + z], b: [p.b[0] + x, p.b[1] + y, p.b[2] + z] }));

function dist(p, x, y, z) {
  if (p.c) {
    let X = x - p.c[0], Y = y - p.c[1], Z = z - p.c[2];
    if (p.m) { const e = p.m; [X, Y, Z] = [e[0] * X + e[4] * Y + e[8] * Z, e[1] * X + e[5] * Y + e[9] * Z, e[2] * X + e[6] * Y + e[10] * Z]; }
    const a = X / p.r[0], b = Y / p.r[1], c = Z / p.r[2], k0 = Math.sqrt(a * a + b * b + c * c), k1 = Math.sqrt((a / p.r[0]) ** 2 + (b / p.r[1]) ** 2 + (c / p.r[2]) ** 2);
    return k1 < 1e-9 ? -Math.min(...p.r) : (k0 * (k0 - 1)) / k1;
  }
  const X = x - p.a[0], Y = y - p.a[1], Z = z - p.a[2], t = p.l2 ? Math.max(0, Math.min(1, (X * p.d[0] + Y * p.d[1] + Z * p.d[2]) / p.l2)) : 0;
  return Math.hypot(X - p.d[0] * t, Y - p.d[1] * t, Z - p.d[2] * t) - (p.ra + (p.rb - p.ra) * t);
}

/** A soft noise, -1..1 (no random numbers: the same every day). */
export const mottle = (x, y, z) => (Math.sin(x * 1.7 + 2.1 * Math.sin(y * 1.3 + z)) + Math.sin(y * 2.3 + 1.7 * Math.sin(z * 1.9 + x * 0.7)) + Math.sin(z * 2.1 + 1.9 * Math.sin(x * 1.1 + y * 1.6))) / 3;

const made = new Map();
/**
 * The mesh of a form, built once for each `key`. parts: ball() and bone(), mirrored left and right (x is taken as |x|) unless sym is false;
 * cell: the size of its facets (metres); floor: cut flat below this height (feet); bump(x, y, z): metres added to the skin (wool);
 * paint(color, x, y, z, ny, own): changes the colour of a point (stripes, a pale belly); own: how much of it is body, not a jointed part.
 * joints: the parts that move, for a skin that bends without a seam: [{ at: its pivot, w: how wide the bend is, pair: one on each side,
 * paint(color, x, y, z, ny) seen from the pivot }]; the parts of joint number i carry j = i + 1 (moved()).
 */
export function sculpt(key, parts, { cell = 0.03, sym = true, floor = -Infinity, paint = null, joints = null } = {}) {
  if (made.has(key)) return made.get(key);
  parts = parts.flat(3);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of parts) for (let i = 0; i < 3; i++) {
    const [a, b] = p.c ? [p.c[i] - (p.m ? p.R : p.r[i]), p.c[i] + (p.m ? p.R : p.r[i])] : [Math.min(p.a[i] - p.ra, p.b[i] - p.rb), Math.max(p.a[i] + p.ra, p.b[i] + p.rb)];
    lo[i] = Math.min(lo[i], a); hi[i] = Math.max(hi[i], b); (p.lo ??= [])[i] = a - p.k * 2.5 - 3 * cell; (p.hi ??= [])[i] = b + p.k * 2.5 + 3 * cell;
  }
  const swell = Math.max(...parts.map((p) => p.k)) * 0.5; for (let i = 0; i < 3; i++) { lo[i] -= swell; hi[i] += swell; } // (where parts melt together the skin swells past them)
  if (sym) { hi[0] = Math.max(hi[0], -lo[0]); lo[0] = -hi[0]; }
  lo[1] = Math.max(lo[1], floor - cell);
  const field = (x, y, z) => {
    const X = sym ? Math.abs(x) : x; let d = 1e9;
    for (const p of parts) { if (z < p.lo[2] || z > p.hi[2] || y < p.lo[1] || y > p.hi[1] || X < p.lo[0] || X > p.hi[0]) continue; const e = dist(p, X, y, z), h = Math.max(0, p.k - Math.abs(d - e)) / p.k; d = Math.min(d, e) - (h * h * p.k) / 4; }
    return floor > -1e9 ? Math.max(d, floor - y) : d;
  };
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 4), o = lo.map((x, i) => x - (n[i] * cell - (hi[i] - lo[i])) / 2 + cell / 2), [nx, ny, nz] = n, at = (i, j, k) => i + nx * (j + ny * k);
  const f = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[at(i, j, k)] = field(o[0] + i * cell, o[1] + j * cell, o[2] + k * cell);
  // one point in every cell the skin passes through (surface nets), then a quad over every edge it crosses
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, sx = 0, sy = 0, sz = 0;
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2, u = e & 1, v = (e >> 1) & 1, A = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], B2 = [...A]; B2[ax] = 1;
      const a = f[at(i + A[0], j + A[1], k + A[2])], b = f[at(i + B2[0], j + B2[1], k + B2[2])];
      if (a < 0 === b < 0) continue;
      const t = a / (a - b); c++; sx += A[0] + (ax === 0 ? t : 0); sy += A[1] + (ax === 1 ? t : 0); sz += A[2] + (ax === 2 ? t : 0);
    }
    if (c) { id[at(i, j, k)] = pos.length / 3; pos.push(o[0] + (i + sx / c) * cell, o[1] + (j + sy / c) * cell, o[2] + (k + sz / c) * cell); }
  }
  const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) >= 0) idx.push(...(flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d])); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = f[at(i, j, k)] < 0;
    if (s !== f[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== f[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== f[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const near = joints && [0, ...joints], SI = joints && new Uint16Array((pos.length / 3) * 4), SW = joints && new Float32Array((pos.length / 3) * 4), tmp = new THREE.Color();
  const nor = new Float32Array(pos.length), col = new Float32Array(pos.length), c = new THREE.Color(), e = cell * 0.35;
  for (let i = 0; i < pos.length; i += 3) {
    let [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], g;
    const grad = () => { const a = field(x + e, y, z) - field(x - e, y, z), b = field(x, y + e, z) - field(x, y - e, z), q = field(x, y, z + e) - field(x, y, z - e), l = Math.hypot(a, b, q) || 1; return [a / l, b / l, q / l]; };
    g = grad(); const d = Math.max(-cell, Math.min(cell, field(x, y, z))); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; g = grad(); // onto the skin itself
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; nor.set(g, i);
    const X = sym ? Math.abs(x) : x; let best = 1e9;
    parts.forEach((p, j) => { const q = dist(p, X, y, z), w = Math.max((p.s ?? p.k) * 0.5, cell * 0.9); if (!j) { c.copy(p.color); best = q; return; } c.lerp(p.color, Math.max(0, Math.min(1, 0.5 + (best - q) / (2 * w)))); best = Math.min(best, q); });
    c.multiplyScalar(1 + 0.05 * mottle(x / cell / 2.5, y / cell / 2.5, z / cell / 5)); // (never one flat colour)
    let own = 1;
    if (joints) { // how much each joint holds this point: all of it where its parts are the nearest, half at the fold
      const D = near.map(() => 1e9), v = i / 3 * 4; for (const p of parts) D[p.j ?? 0] = Math.min(D[p.j ?? 0], dist(p, X, y, z));
      const W = joints.map((J, n) => { let o = 1e9; D.forEach((d, m) => { if (m !== n + 1) o = Math.min(o, d); }); let w = Math.max(0, Math.min(1, 0.5 + (o - D[n + 1]) / (2 * J.w))); w = w * w * (3 - 2 * w); return J.pair ? w * Math.min(1, X / (0.45 * J.at[0])) : w; }), sum = Math.max(1, W.reduce((a, b) => a + b, 0));
      const top = W.map((w, n) => [w / sum, n]).sort((a, b) => b[0] - a[0]).slice(0, 3); let slot = 1, bone = 1; const first = joints.map((J) => { const b = bone; bone += J.pair ? 2 : 1; return b; });
      for (const [w, n] of top) { own -= w; SI[v + slot] = first[n] + (joints[n].pair && x > 0 ? 1 : 0); SW[v + slot++] = w; if (w > 0 && joints[n].paint) { const a = joints[n].at; tmp.copy(c); joints[n].paint(tmp, joints[n].pair ? x - Math.sign(x) * a[0] : x - a[0], y - a[1], z - a[2], g[1]); c.lerp(tmp, w); } }
      SW[v] = Math.max(0, own);
    }
    paint?.(c, x, y, z, g[1], own);
    col.set([c.r, c.g, c.b], i);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  if (joints) { geo.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); }
  made.set(key, geo);
  return geo;
}
