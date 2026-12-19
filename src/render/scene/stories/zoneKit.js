// What the places the Explorers find are built with (owner 2026-12-19, zones.js): the land with its light, and the pieces several
// of them share: grass, trees, rocks, mountains, broken walls, huts, smoke, mist, water, birds, the people who live there.
// A zone's frame: the Explorers come from +z, the landmark stands toward -z, y is the world's height. Nothing here knows of the town.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rand01 } from '../../../sim/prng.js';
import { Builder, boxGeo, cylGeo, gableGeo } from '../kit.js';
import { broadleafGeo, coniferGeo } from '../nature.js';
import { softSprite, detailTexture } from '../textures.js';
import { stride, person, ease } from './common.js';
import { country } from './crusade.js';

export const lerp = THREE.MathUtils.lerp;
export const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const soft = (o) => { o.userData.soft = true; return o; }; // grass, water, far birds: one walks through it, or never comes near
let dot = null;
const dotMap = () => (typeof document === 'undefined' ? null : (dot ??= softSprite()));

/**
 * The land of a zone and the tools to build on it. `phase` the light (0 afternoon, 1 dusk), `sun` where it stands, in degrees from
 * behind the camera (90: on the right, 180: behind the landmark), `fog` the haze, `rise` and `tint`: country() (crusade.js).
 */
export function site({ w, M, seed, story, water }, { phase = 0, sun = 60, fog = 0.004, rise = null, tint = null } = {}) {
  const yaw = lerp(0.95, 0.35, phase) + 0.6 - THREE.MathUtils.degToRad(sun); // (env.js: where the sun stands at this hour)
  const F = country(w, M, seed, { yaw, rise, tint, cells: 130, bare: true });
  const { group, ground, toWorld, land } = F;
  if (typeof document !== 'undefined') { // the land's own grain, as the town's terrain has
    const map = detailTexture(seed);
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(46, 46);
    land.material.map = map; land.material.color.setScalar(3.6); // (the texture is a middle grey)
  }
  const b = new Builder(), own = new Map(), ups = [], folk = [], inv = group.matrixWorld.clone().invert();
  const S = {
    M, seed, group, ground, toWorld, folk, water,
    r: (...k) => rand01(seed, 'zone', story?.zone ?? '', ...k),
    toLocal: (v) => v.clone().applyMatrix4(inv),
    worldGround: (x, z) => { const p = S.toLocal(V(x, 0, z)); return ground(p.x, p.z); }, // (stride() asks with the world's own x and z)
    onFrame: (fn) => ups.push(fn),
    /** A plain material of this colour; its key for put(). */
    tone(color, o = {}) {
      const key = `${color}${JSON.stringify(o)}`;
      if (!own.has(key)) own.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.92, ...o }));
      return key;
    },
    /** One of the kingdom's own materials, dyed. */
    dyed(key, color) { const k = `${key}${color}`; if (!own.has(k)) { const m = M[key].clone(); m.color?.set(color); own.set(k, m); } return k; },
    mat: (key) => own.get(key) ?? M[key],
    /** A still piece, its y the zone's own height; on(): its y over the ground there. All of one material become one mesh. */
    put(key, geo, x, y, z, ry = 0, rx = 0, rz = 0) { b.add(key, geo, x, y, z, ry, rx, rz); },
    on(key, geo, x, y, z, ry = 0, rx = 0, rz = 0) { b.add(key, geo, x, ground(x, z) + y, z, ry, rx, rz); },
    /** Pieces in a frame of their own standing at (x, y, z). */
    frame(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) {
      const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s));
      return (key, geo, px = 0, py = 0, pz = 0, pry = 0, prx = 0, prz = 0) => b.addM(key, geo, m.clone().multiply(new THREE.Matrix4().compose(V(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(prx, pry, prz, 'YXZ')), V(1, 1, 1))));
    },
    /** A mesh of its own (it moves, or is the only one of its kind). */
    mesh(geo, mat, x = 0, y = 0, z = 0, parent = group) {
      const o = new THREE.Mesh(geo, typeof mat === 'string' ? S.mat(mat) : mat);
      o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
      parent.add(o);
      return o;
    },
    done(rest) {
      const still = b.build(new Proxy({}, { get: (_, k) => S.mat(k) }));
      group.add(still);
      return { group, ground, toWorld, toLocal: S.toLocal, worldGround: S.worldGround, phase, fog, folk: folk.map((f) => f.P), update(t, u) { for (const f of ups) f(t, u); }, ...rest };
    },
  };
  return S;
}

/** The camera's slow move from one place to another: [x, height over the ground, z] and what it looks at, [x, height, z]. */
export function view(S, from, to, look, look1 = look, fov = 56) {
  const p = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const eye = S.ground(0, 0);
  return (u) => {
    const k = ease(u), q = p(from, to, k), l = p(look, look1, k);
    return { pos: S.toWorld(q[0], S.ground(q[0], q[2]) + q[1], q[2]), look: S.toWorld(l[0], eye + l[1], l[2]), fov };
  };
}

/** A cloth that hangs or flies: `w` x `h`, its torn foot, moved by the wind each frame (`fly`: it streams along x, else it hangs). */
export function banner(S, w, h, color, at, { fly = false, ry = 0 } = {}) {
  const g = new THREE.PlaneGeometry(w, h, 10, 10).translate(fly ? w / 2 : 0, -h / 2, 0), p = g.attributes.position, base = p.array.slice();
  for (let i = 0; i < p.count; i++) { // the torn edge
    const x = base[i * 3], y = base[i * 3 + 1], far = fly ? x / w : -y / h;
    if (far > 0.75) base[i * 3 + (fly ? 0 : 1)] += (fly ? -w : h) * 0.22 * S.r('torn', Math.round((fly ? y : x) * 20)) * (far - 0.75) * 4;
  }
  const o = soft(S.mesh(g, S.tone(color, { side: THREE.DoubleSide }), at.x, at.y, at.z));
  o.rotation.y = ry;
  S.onFrame((t) => {
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], far = fly ? x / w : -y / h;
      p.setXYZ(i, x, y - (fly ? 0.12 * far * w : 0), 0.16 * far * Math.sin(t * 3.2 - far * 5 + (fly ? 0 : x * 2)));
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  });
  return o;
}

// ------------------------------------------------------------------ what grows
/** Grass takes the light as the ground under it does: no black blades. */
const lit = (g) => { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.25, 0.97, n.getZ(i) * 0.25); return g; };
const clump = (n, r, ears) => lit(mergeGeometries(Array.from({ length: n }, (_, i) => {
  const a = i * 2.4, lean = ears ? 0.05 + 0.06 * (i % 3) : 0.25 + 0.16 * (i % 3);
  const g = new THREE.ConeGeometry(0.02 + 0.008 * (i % 3), 1, 3).translate(0, 0.5, 0);
  const all = ears ? mergeGeometries([g, new THREE.SphereGeometry(0.035, 4, 3).scale(1, 3.4, 1).translate(0, 0.95, 0)]) : g;
  return all.rotateX(lean).rotateY(a).translate(Math.sin(a) * r, 0, Math.cos(a) * r);
})));
/**
 * `n` tufts where `at(i)` says ([x, z] or null): `h` metres high, coloured from `colors`; `wide` thickens the blades (ferns, reeds),
 * `ears`: standing wheat.
 */
export function tufts(S, n, at, { colors, h = [0.14, 0.34], wide = 1, blades = 7, ears = false } = {}) {
  const spots = Array.from({ length: n }, (_, i) => at(i)).filter(Boolean);
  const im = new THREE.InstancedMesh(clump(blades, ears ? 0.14 : 0.07, ears), new THREE.MeshLambertMaterial({ color: '#ffffff' }), spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  spots.forEach(([x, z], i) => {
    const k = S.r('tuft', i), y = lerp(...h, S.r('tufth', i));
    im.setMatrixAt(i, m.compose(V(x, S.ground(x, z) - 0.02, z), q.setFromEuler(e.set(0, k * 6.28, 0)), V(wide * (0.8 + k * 0.6), y, wide * (0.8 + k * 0.6))));
    im.setColorAt(i, c.set(colors[i % colors.length]).offsetHSL(0, 0, (S.r('tuftl', i) - 0.5) * 0.08));
  });
  im.receiveShadow = true;
  im.name = 'tufts';
  S.group.add(soft(im));
  return im;
}
/** A spot in what the camera sees near by (from `z0` back to `z1`, wider as it goes), for tufts(). */
export const meadow = (S, key, z0 = 8, z1 = -30, wide = 0.34) => (i) => {
  const z = z0 + (z1 - z0) * S.r(key, i) ** 1.5;
  return [(S.r(key, i, 1) - 0.5) * 2 * (2.6 + (11 - z) * wide), z];
};

/** Trees at [{ x, z, s, c }]: 'fir' or 'broad', coloured from `colors`. */
export function woods(S, kind, list, colors) {
  if (!list.length) return;
  const im = new THREE.InstancedMesh(kind === 'fir' ? coniferGeo(8) : broadleafGeo(2), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  list.forEach(({ x, z, s, dy = 0 }, i) => {
    im.setMatrixAt(i, m.compose(V(x, S.ground(x, z) - 0.25 + dy, z), q.setFromEuler(e.set(0, S.r('tree', i) * 6.28, 0)), V(s, s * (0.9 + 0.3 * S.r('tree', i, 1)), s)));
    im.setColorAt(i, c.set(colors[Math.floor(S.r('tree', i, 2) * colors.length)]).offsetHSL(0, 0, (S.r('tree', i, 3) - 0.5) * 0.05));
  });
  im.castShadow = im.receiveShadow = true;
  im.name = 'trees';
  im.computeBoundingSphere();
  S.group.add(im);
}
/** A wood round the back and the sides, `n` trees between `r0` and `r1` metres from (0, cz), open toward the camera; `keep` clears a place. */
export const edge = (S, key, n, r0, r1, cz = -10, keep = () => true, s = [0.9, 1.6]) => Array.from({ length: n }, (_, i) => {
  const a = -Math.PI * (0.02 + 0.96 * S.r(key, i)), r = r0 + (r1 - r0) * Math.sqrt(S.r(key, i, 1));
  return { x: Math.cos(a) * r, z: cz + Math.sin(a) * r, s: lerp(...s, S.r(key, i, 2)) };
}).filter((t) => keep(t.x, t.z)).sort((a, b) => a.z - b.z);

// ------------------------------------------------------------------ stone
export function rocks(S, list, key = 'crag') {
  list.forEach(([x, z, s, dy = 0.1], i) => S.on(key, new THREE.DodecahedronGeometry(s, 0).scale(1.2, 0.72, 1), x, s * dy, z, S.r('rock', i) * 6.28, S.r('rock', i, 1) * 0.5, S.r('rock', i, 2) * 0.4));
}

/** Mountains and hills: [{ x, z, r, h, snow }], ridged and broken; `snow` the height (a share) the snow begins at. */
export function mountains(S, list, { rock = ['#6f6a63', '#8b857b'], snow = '#f1f5fb', foot = null, rough = 1 } = {}) {
  const c = new THREE.Color(), A = new THREE.Color(rock[0]), B = new THREE.Color(rock[1]), W = new THREE.Color(snow), G = foot && new THREE.Color(foot);
  const geos = list.map(({ x, z, r, h, snow: line = 9, y = 0 }, n) => {
    const seg = 56, rings = 18, pos = [], col = [], idx = [], ph = [0, 1, 2, 3].map((k) => S.r('peak', n, k) * 6.28), base = S.ground(x, z) + y;
    for (let j = 0; j <= rings; j++) for (let i = 0; i < seg; i++) {
      const p = j / rings, a = (i / seg) * Math.PI * 2;
      // ridges running down from the top, smaller ones between them
      const rid = Math.abs(Math.sin(a * 1.5 + ph[0] + p * 0.8)) * 0.6 + Math.abs(Math.sin(a * 3.5 + ph[1] - p * 1.3)) * 0.3 + Math.abs(Math.sin(a * 8 + ph[2])) * 0.16;
      const jit = (S.r('pk', n, j, i) - 0.5) * rough;
      const rr = r * p * (1 + (rid - 0.5) * 0.35 + jit * 0.05), k = 1 - p;
      const top = h * (k ** 1.18 + rough * (rid - 0.55) * 0.5 * p * k * 1.6 + jit * 0.06 * Math.min(1, p * 6) * k);
      pos.push(x + Math.cos(a) * rr, base + (j === rings ? -1.5 : top), z + Math.sin(a) * rr);
      const e = top / h + jit * 0.12 - (rid - 0.5) * 0.25;
      c.copy(A).lerp(B, S.r('pkc', n, j, i));
      if (G) c.lerp(G, smooth(0.5, 0.15, top / h));
      c.lerp(W, smooth(line - 0.07, line + 0.07, e));
      col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const q = j * seg + i, p = j * seg + ((i + 1) % seg);
      idx.push(q, p, q + seg, p, p + seg, q + seg);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  });
  const geo = mergeGeometries(geos);
  geo.computeVertexNormals();
  const o = S.mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: rough > 0.5, side: THREE.DoubleSide }));
  o.name = 'mountains'; o.castShadow = false;
  return o;
}

/** A block whose stones go on from its neighbour's: `s` how far along the wall its middle is, `y` how high. */
function block(w, h, d, s, y, tile = 4) {
  const g = boxGeo(w, h, d, tile), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + s / tile, uv.getY(i) + y / tile);
  return g;
}
export const line = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); return { L, at: (s) => [x0 + ((x1 - x0) * s) / L, z0 + ((z1 - z0) * s) / L] }; };
export const ring = (cx, cz, R, a0 = 0, a1 = Math.PI * 2) => ({ L: Math.abs(a1 - a0) * R, round: R, at: (s) => { const a = a0 + (s / R) * Math.sign(a1 - a0); return [cx + Math.sin(a) * R, cz + Math.cos(a) * R]; } });
/**
 * A wall of cut stone along `path` (line, ring), `th` thick, its top at `top(s)` metres broken off in courses; `holes`: [{ a, b, y0, y1 }]
 * openings from a to b along it; `level` one height for its foot (a tower's), else it follows the ground.
 */
export function wall(S, key, path, { th = 0.8, top, holes = [], step = 0.7, course = 0.42, level = null, foot = 0.6 }) {
  const n = Math.max(1, Math.round(path.L / step)), w = path.L / n, wide = path.round ? (w * (path.round + th / 2)) / path.round + 0.02 : w + 0.02;
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * w, [x, z] = path.at(s), [p, q] = [path.at(s - 0.05), path.at(s + 0.05)];
    const ry = Math.atan2(p[1] - q[1], q[0] - p[0]), y0 = level ?? S.ground(x, z);
    const h = Math.max(course, Math.round((top(s) + (S.r('wall', key, i, path.L) - 0.5) * 0.5) / course) * course);
    let from = -foot;
    for (const o of [...holes.filter((k) => s > k.a && s < k.b).sort((a, b) => a.y0 - b.y0), { y0: h, y1: h }]) {
      const to = Math.min(o.y0, h);
      if (to - from > 0.05) S.put(key, block(wide, to - from, th * (1 + 0.05 * (S.r('wallt', i, path.L) - 0.5)), s, (from + to) / 2), x, y0 + (from + to) / 2, z, ry);
      from = Math.max(from, o.y1);
    }
  }
}

/** The points of a pointed arch, `w` wide and `h` tall to the point, its foot at (x, y). */
export function lancet(x, y, w, h, n = 7) {
  const r = w / 2, hs = y + Math.max(0, h - w * 0.866), side = (cx, a0, a1) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + cx + Math.cos(a) * w, hs + Math.sin(a) * w]; });
  return [[x - r, y], [x + r, y], ...side(-r, 0, Math.PI / 3), ...side(r, (2 * Math.PI) / 3, Math.PI).slice(1)];
}
/** A wall with openings cut through it: the outline and the holes as points, `d` thick (a frame's put draws it). */
export function cutWall(outline, holes, d, tile = 4) {
  const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(...p)));
  shape.holes = holes.map((h) => new THREE.Path(h.map((p) => new THREE.Vector2(...p))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  return g;
}

/** Ivy over a wall: leaves on a face, from (x, y) hanging and spreading; `put` the frame, `nz` the side it grows on. */
export function ivy(S, put, key, spots, { n = 60, w = 1.4, h = 3, z = 0.4, s = 0.16 } = {}) {
  spots.forEach(([x, y, k = 1], j) => {
    for (let i = 0; i < n * k; i++) {
      const f = S.r('ivy', key, j, i), a = (S.r('ivy', key, j, i, 1) - 0.5) * w * k * (0.35 + f);
      put(key, new THREE.IcosahedronGeometry(s * (0.7 + 0.7 * S.r('ivy', key, j, i, 2)), 0).scale(1, 1, 0.45), x + a, y - f * h * k, z + 0.05 * S.r('ivy', key, j, i, 3), S.r('ivy', j, i, 4) * 2, 0, S.r('ivy', j, i, 5) * 3);
    }
  });
}

// ------------------------------------------------------------------ homes
/** A hut at (x, z), its door toward `ry`: walls, a pitched roof with deep eaves, a door, a window; `stilts` lifts it. Returns its chimney's place. */
export function hut(S, x, z, ry, { w = 4.4, d = 3.8, h = 2.1, roof = 1.9, walls = 'wood', top = 'thatch', post = 'woodDark', stilts = 0, chimney = null } = {}) {
  const at = (px, pz) => [x + px * Math.cos(ry) + pz * Math.sin(ry), z - px * Math.sin(ry) + pz * Math.cos(ry)];
  const gs = [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]].map((q) => S.ground(...at(...q)));
  const y = (stilts ? Math.max(...gs) : Math.min(...gs) + (Math.max(...gs) - Math.min(...gs)) * 0.75) + stilts, H = S.frame(x, y, z, ry), deep = stilts ? 0.12 : 1.4;
  H(walls, boxGeo(w, h + deep, d), 0, (h - deep) / 2, 0);
  H(walls, gableGeo(w, d, roof), 0, h, 0);
  // the roof: two slabs past the walls, a ridge over them
  const run = d / 2 + 0.5, a = Math.atan2(roof, d / 2), L = run / Math.cos(a);
  for (const s of [-1, 1]) H(top, boxGeo(w + 0.9, 0.3, L, 3), 0, h + roof - (run / 2) * Math.tan(a) + 0.16, (s * run) / 2, 0, s * a, 0);
  H(top, cylGeo(0.2, 0.2, w + 0.94, 8).rotateZ(Math.PI / 2), 0, h + roof + 0.2, 0);
  H(post, boxGeo(1.05, 1.75, 0.1), -w * 0.12, 0.87, d / 2 + 0.03);
  H('soil', boxGeo(0.8, 1.55, 0.06), -w * 0.12, 0.8, d / 2 + 0.07);
  H(post, boxGeo(0.72, 0.62, 0.08), w * 0.27, 1.25, d / 2 + 0.03);
  H('window', boxGeo(0.5, 0.42, 0.06), w * 0.27, 1.25, d / 2 + 0.06);
  for (const px of [-1, 1]) for (const pz of [-1, 1]) {
    const [gx, gz] = at((px * w) / 2, (pz * d) / 2), low = y - S.ground(gx, gz) + 0.5;
    H(post, cylGeo(0.11, 0.13, h + low, 7), (px * w) / 2, (h - low) / 2, (pz * d) / 2);
  }
  if (stilts) H(post, boxGeo(w + 0.5, 0.14, d + 0.5), 0, 0, 0);
  const c = chimney ?? [w * 0.26, 0];
  if (chimney) H('stoneDark', boxGeo(0.6, 1.5, 0.6), c[0], h + roof + 0.3, c[1]);
  const [cx, cz] = at(...c);
  return V(cx, y + h + roof + (chimney ? 1.1 : 0.3), cz);
}

// ------------------------------------------------------------------ air
/** Smoke from a point: puffs that rise, spread and thin out. */
export function plume(S, at, { n = 10, h = 7, size = 1.5, color = '#d9dadc', a = 0.34, wind = 2.2, speed = 0.11 } = {}) {
  const puffs = Array.from({ length: n }, () => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotMap(), color, transparent: true, depthWrite: false })); S.group.add(p); return p; });
  S.onFrame((t) => puffs.forEach((p, k) => {
    const f = (t * speed + k / n) % 1, s = size * (0.35 + 1.5 * f);
    p.position.set(at.x + wind * f * f + 0.25 * f * Math.sin(t * 0.8 + k * 2), at.y + h * f, at.z + 0.2 * Math.sin(k));
    p.scale.set(s, s, 1);
    p.material.opacity = a * Math.min(1, f * 7) * (1 - f) ** 0.8;
  }));
}
/** Mist lying on the ground: [[x, y over the ground, z, width, height]]. */
export function mist(S, list, { color = '#e8edf2', a = 0.32 } = {}) {
  list.forEach(([x, y, z, w, h], k) => {
    const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotMap(), color, transparent: true, depthWrite: false, opacity: a }));
    p.scale.set(w, h, 1);
    S.group.add(p);
    S.onFrame((t) => p.position.set(x + 0.5 * Math.sin(t * 0.25 + k * 1.7), S.ground(x, z) + y, z));
  });
}
/** Birds on the wing, round (x, y, z). */
export function birds(S, n, [x, y, z], R, color = '#20201f', size = 1) {
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.12, 0, 0, 0.14, 0.62, 0, -0.1], 3));
  wing.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  for (let k = 0; k < n; k++) {
    const g = new THREE.Group(), ws = [1, -1].map((s) => { const m = soft(new THREE.Mesh(wing, mat)); m.scale.x = s; g.add(m); return m; });
    g.scale.setScalar(size); S.group.add(g);
    const r = R * (0.6 + 0.6 * S.r('bird', k)), a0 = S.r('bird', k, 1) * 6.28, v = (0.16 + 0.1 * S.r('bird', k, 2)) * (k % 2 ? -1 : 1);
    S.onFrame((t) => {
      const a = a0 + t * v;
      g.position.set(x + Math.cos(a) * r, y + 1.6 * Math.sin(a * 2 + k) + k * 0.4, z + Math.sin(a) * r * 0.6);
      g.rotation.set(0, -a + (v > 0 ? Math.PI : 0), v > 0 ? -0.2 : 0.2);
      const f = 0.45 * Math.sin(t * 8 + k * 2) * smooth(-0.3, 0.4, Math.sin(t * 0.7 + k)) + 0.12;
      ws[0].rotation.z = f; ws[1].rotation.z = -f;
    });
  }
}
/** Water in the zone's hollows, `y` its level: the kingdom's own (terrain.js) when the render hands it over, in another colour. */
export function pool(S, { x0, x1, z0, z1, y, color }) {
  const base = S.water?.userData?.material, geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  geo.setAttribute('flow', new THREE.Float32BufferAttribute([0.3, 0.3, 0.3, 0.3], 1));
  const mat = base ? base.clone() : new THREE.MeshStandardMaterial({ roughness: 0.1 });
  if (base) mat.onBeforeCompile = base.onBeforeCompile;
  mat.color.set(color); mat.opacity = 0.94;
  const o = soft(S.mesh(geo, mat));
  o.castShadow = false;
  return o;
}

// ------------------------------------------------------------------ who lives there
/** Somebody of the place, nameless: stands, looks at the Explorers and waves (`wave` from which share of the shot on, or never). */
export function local(S, { x, z, color, look = [0, 2], wave = 0.1, side = 1, hat = null, size = 1 }) {
  const P = person(S.M, color), k0 = S.folk.length;
  P.root.scale.setScalar(size);
  if (hat) { for (const c of P.hat.children) c.visible = false; hat(P); }
  S.group.add(P.root);
  const f = { P };
  S.folk.push(f);
  S.onFrame((t, u) => {
    P.root.position.set(x, S.ground(x, z), z);
    P.root.rotation.set(0, Math.atan2(look[0] - x, look[1] - z), 0);
    P.body.rotation.set(0, 0, 0);
    const k = smooth(wave, wave + 0.06, u), [up, down] = side > 0 ? [P.r, P.l] : [P.l, P.r];
    up.g.rotation.set(-0.1 - 0.15 * k, 0, side * (0.08 + (2.5 + 0.3 * Math.sin(t * 7 + k0)) * k));
    up.elbow.rotation.set(-0.15 - 0.2 * k, 0, 0);
    down.g.rotation.set(-0.12, 0, -side * 0.08);
    down.elbow.rotation.set(-0.2, 0, 0);
    P.body.rotation.z = -side * 0.04 * k;
    stride(P, 0, 0, { arms: false, ground: S.worldGround });
  });
  return P;
}
