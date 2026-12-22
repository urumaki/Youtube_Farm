// "How does an owl hunt without a sound?" (src/sim/howto.js, episode 'owl'): a wood by moonlight, the owl's face and ears, a pigeon's noisy
// wing, then the owl's own wing as large as a roof: the comb in front, the velvet above, the fringe behind.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { nod } from '../work.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, wood, featherGeo, streams, makeTeller, talk, note } from './kit.js';

/**
 * A bird flying toward +z, its body's middle at the origin, about 2 long and 5 across. Returns { g, head, pose(flap, fold, spread) }: flap the
 * angle of the wings (rad, up > 0), fold 0 open .. 1 shut against the body.
 */
export function bird(parent, { back, belly, wing, tipCol, dots = null, headR = 0.5, inner = 1.05, chord = 1.15, outer = 1.6, round = 1 }) {
  const g = group(parent), m = (c, o) => std(c, { roughness: 0.95, side: THREE.DoubleSide, ...o });
  const Mb = m(back), Mu = m(belly), Mw = m(wing), Mt = m(tipCol), Md = dots && m(dots);
  mesh(new THREE.SphereGeometry(1, 28, 20).scale(0.44, 0.42, 0.95), Mb, g);
  mesh(new THREE.SphereGeometry(1, 28, 20).scale(0.41, 0.42, 0.9), Mu, g, 0, -0.06, 0.04);
  for (let i = -3; i <= 3; i++) { const t = mesh(featherGeo(0.85, 0.24, { tip: 0.75 }), i % 2 ? Mw : Mb, g, 0.05 * i, 0.05 - 0.004 * Math.abs(i), -0.7); t.rotation.y = Math.PI / 2 + 0.07 * i; }
  const legs = group(g, 0, -0.35, -0.05);
  // the wings shut against the sides: shown in place of the open ones on a perch
  const shut = [1, -1].map((s) => {
    const w = group(g, s * 0.36, 0.1, -0.12);
    w.rotation.set(0.1, s * 0.1, 0);
    mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.13, 0.33, 0.78), Mb, w, 0, 0, 0.12);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { // rows of feathers down the side, their vanes upright
      const f = mesh(featherGeo(0.62 + 0.12 * r, 0.2, { tip: 0.62 }).rotateX(Math.PI / 2), (i + r) % 2 ? Mw : r === 3 ? Mt : Mb, w, s * (0.15 - 0.016 * r - 0.012 * Math.abs(i - 2)), 0.24 - 0.12 * i, 0.55 - 0.32 * r);
      f.rotation.y = Math.PI / 2;
      if (Md && r < 3) { const d = mesh(new THREE.SphereGeometry(0.03, 6, 4).scale(0.4, 1, 1), Md, w); d.position.copy(f.position).add(V(s * 0.016, 0, -0.46)); }
    }
    return w;
  });
  const wings = [1, -1].map((s) => {
    const sh = group(g, s * 0.3, 0.16, 0.32), flip = group(sh), hand = group(flip, inner, 0, 0);
    flip.scale.x = s; // the left wing is the right one in a mirror
    // the arm, then the feathers from the body out: the inner ones point back, the outer ones fan out to the side
    mesh(new THREE.SphereGeometry(1, 16, 10).scale(inner * 0.62, 0.1, 0.17), Mb, flip, inner * 0.48, 0.01, -0.04);
    mesh(new THREE.SphereGeometry(1, 16, 10).scale(outer * 0.32, 0.07, 0.12), Mb, hand, outer * 0.24, 0.01, -0.05);
    for (let i = 0; i < 8; i++) mesh(featherGeo(chord * (1 - 0.02 * i), 0.3, { tip: 0.7 }), i % 2 ? Mw : Mt, flip, (inner * i) / 7, -0.012 * (i % 2), -0.03).rotation.y = Math.PI / 2 - 0.03 * i;
    for (let i = 0; i < 9; i++) {
      const k = i / 8, f = mesh(featherGeo(lerp(chord, outer, Math.sin(k * 1.5) ** (round ? 1.2 : 0.8)), 0.29, { tip: round ? 0.72 : 0.35 }), i % 2 ? Mt : Mw, hand, 0.02 * i, -0.012 * (i % 2) - 0.004 * i, -0.03);
      f.rotation.y = lerp(Math.PI / 2 - 0.2, round ? 0.12 : 0.3, k);
    }
    for (const [row, l, w] of [[0, 0.62, 0.24], [1, 0.36, 0.2]]) for (let i = 0; i < 9; i++) { // the coverts lie over the roots
      const f = mesh(featherGeo(l, w, { tip: 0.6 }), row ? Mb : i % 2 ? Mb : Mw, flip, (inner * (i + 0.5)) / 9, 0.03 + 0.03 * row, -0.02);
      f.rotation.y = Math.PI / 2;
      const h = mesh(featherGeo(l * 1.05, w, { tip: 0.6 }), row ? Mb : i % 2 ? Mw : Mb, hand, 0.05 * i, 0.03 + 0.03 * row, -0.02);
      h.rotation.y = lerp(Math.PI / 2, 0.25, i / 8);
      if (Md) for (const [par, o] of [[flip, f], [hand, h]]) { const d = mesh(new THREE.SphereGeometry(0.032, 6, 4).scale(1, 0.4, 1), Md, par); d.position.copy(o.position).add(V(l * 0.72, 0.022, 0).applyAxisAngle(V(0, 1, 0), o.rotation.y)); }
    }
    return { sh, hand, s };
  });
  const head = group(g, 0, 0.3, 0.92);
  mesh(new THREE.SphereGeometry(headR, 28, 20), Mb, head);
  return { g, head, legs, headR, /** From open (k 0) to shut (k 1) with no jump: the open wings sweep back and shrink under the shut ones. */ close(flap, k) { shut.forEach((w) => { const a = ramp(k, 0.3, 0.85); w.visible = a > 0.02; w.scale.setScalar(Math.max(0.02, a)); }); for (const w of wings) { w.sh.visible = k < 0.98; w.sh.scale.setScalar(1 - 0.75 * ramp(k, 0.25, 1)); w.sh.rotation.set(0, w.s * 1.35 * ramp(k, 0, 0.8), w.s * lerp(flap, -0.3, ramp(k, 0, 0.7))); w.hand.rotation.set(0, 0.9 * ramp(k, 0, 0.8), flap * 0.55 * (1 - k)); } }, pose(flap, fold = 0) { shut.forEach((w) => { w.visible = fold > 0.5; w.scale.setScalar(1); }); for (const w of wings) { w.sh.scale.setScalar(1); w.sh.visible = fold <= 0.5; w.sh.rotation.set(0, w.s * 0.8 * fold, w.s * flap); w.hand.rotation.set(0, 0.7 * fold, flap * 0.55); } } };
}

/** The owl: gold above, white below, the round white face with its rim. The face looks along +z of `head`. */
function owl(parent) {
  const B = bird(parent, { back: '#b98a4e', belly: '#f2e9d8', wing: '#d3aa6c', tipCol: '#a87c48', dots: '#4a382a', headR: 0.52 });
  const face = group(B.head, 0, 0, 0.2), white = std('#f7f1e6', { roughness: 1, side: THREE.DoubleSide }), rim = std('#8d5f33', { roughness: 1 }), black = std('#0b0908', { roughness: 0.12 });
  // one heart-shaped dish, hollow, with a ridge down its middle; `edge(a)` is its rim, `at(a, k)` a point k of the way out to it
  const edge = (a) => { const x = Math.cos(a), y = Math.sin(a), top = Math.max(0, y); return 0.5 * (1 + 0.12 * Math.abs(x) * top - 0.24 * Math.exp(-((a - Math.PI / 2) ** 2) * 14) + 0.06 * Math.max(0, -y) * (1 - Math.abs(x))); };
  const at = (a, k) => { const r = edge(a) * k, x = r * Math.cos(a), y = r * Math.sin(a); return V(x, y, 0.16 + 0.17 * k * k - 0.16 * k ** 4 * Math.abs(Math.cos(a)) + 0.13 * Math.exp(-((x / 0.055) ** 2)) * clamp01((y + 0.3) * 4) * (1 - k ** 6)); };
  const RAD = 16, SEG = 72, dg = new THREE.PlaneGeometry(1, 1, SEG, RAD), dp = dg.attributes.position;
  for (let i = 0; i < dp.count; i++) { const p = at(Math.PI / 2 - (dp.getX(i) + 0.5) * Math.PI * 2 + (dp.getX(i) + 0.5 > 0.25 ? Math.PI * 2 : 0), dp.getY(i) + 0.5); dp.setXYZ(i, p.x, p.y, p.z); }
  dg.computeVertexNormals();
  mesh(dg, white, face);
  // the head behind it: flatter and further back, or it pushes through the hollow; a collar closes the gap from the rim to it
  const skull = B.head.children[0]; skull.position.z = -0.18; skull.scale.set(0.98, 1, 0.8);
  const cg = new THREE.PlaneGeometry(1, 1, SEG, 6), cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) { const a = (cp.getX(i) + 0.5) * Math.PI * 2, k = cp.getY(i) + 0.5, p = at(a > Math.PI ? a - Math.PI * 2 : a, 1), z = lerp(p.z, -0.32, k), s = 1 + 0.07 * Math.sin(Math.PI * k); cp.setXYZ(i, p.x * s, p.y * s, z); }
  cg.computeVertexNormals(); mesh(cg, std('#b98a4e', { roughness: 0.95, side: THREE.DoubleSide }), face);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => at((i / 48) * Math.PI * 2, 1)), true), 96, 0.028, 8, true), rim, face).castShadow = false;
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.1, 18, 14), black, face, s * 0.19, 0.05, 0.19);
    e.castShadow = false;
    mesh(new THREE.SphereGeometry(0.06, 14, 10).scale(0.8, 1.3, 0.4), std('#cfa777', { roughness: 1 }), face, s * 0.1, -0.05, 0.2).castShadow = false; // darker feathers between the eye and the beak
  }
  const beak = mesh(new THREE.ConeGeometry(0.05, 0.2, 8).rotateX(Math.PI), std('#dcb9a0', { roughness: 0.4 }), face, 0, -0.19, 0.34);
  beak.rotation.x = -0.25;
  for (const s of [-1, 1]) { const l = group(B.legs, s * 0.16, 0, 0); mesh(cylGeo(0.09, 0.05, 0.5, 10), white, l, 0, -0.2, 0); for (let i = -1; i <= 1; i++) mesh(new THREE.ConeGeometry(0.03, 0.26, 6).rotateX(Math.PI / 2 + 0.35), std('#3a2f28'), l, 0.05 * i, -0.48, 0.1).rotation.y = 0.35 * i; }
  return { ...B, face };
}

export function pigeon(parent) {
  const B = bird(parent, { back: '#a39f9a', belly: '#c4bfb8', wing: '#8d8a88', tipCol: '#5f5d5e', headR: 0.27, inner: 0.85, chord: 0.85, outer: 1.5, round: 0 });
  B.head.position.set(0, 0.42, 1.12);
  mesh(new THREE.SphereGeometry(1, 20, 14).scale(0.27, 0.3, 0.42), std('#4f7f78', { roughness: 0.35, metalness: 0.3 }), B.g, 0, 0.22, 0.85).rotation.x = -0.6; // the shining neck
  mesh(new THREE.ConeGeometry(0.07, 0.26, 10).rotateX(Math.PI / 2), std('#c9b3a6'), B.head, 0, -0.03, 0.34);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.05, 10, 8), std('#d9622b', { roughness: 0.2 }), B.head, s * 0.2, 0.05, 0.14);
  return B;
}

function mouse(parent) {
  const g = group(parent), f = std('#8b7460', { roughness: 1 }), pink = std('#d99a90'), black = std('#0c0a09', { roughness: 0.15 });
  mesh(new THREE.SphereGeometry(1, 16, 12).scale(0.1, 0.095, 0.15), f, g, 0, 0.1, 0);
  const head = group(g, 0, 0.15, 0.14);
  mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.07, 0.068, 0.09), f, head);
  for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.05, 12, 8).scale(1, 1, 0.3), pink, head, s * 0.06, 0.065, -0.03); mesh(new THREE.SphereGeometry(0.014, 8, 6), black, head, s * 0.035, 0.025, 0.066); }
  mesh(new THREE.SphereGeometry(0.014, 8, 6), pink, head, 0, 0, 0.093);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.07, -0.13), V(0.05, 0.03, -0.24), V(-0.04, 0.02, -0.34), V(0.03, 0.03, -0.43)]), 16, 0.011, 6), pink, g);
  return { g, head };
}

/** A lamp that stands for the moon: cold, from the upper left, with shadows. */
function moonlight(g) {
  const l = new THREE.SpotLight('#b9ceff', 2.6, 0, 0.5, 0.8, 0);
  l.castShadow = true;
  l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.camera.near = 1; l.shadow.camera.far = 60;
  const back = new THREE.DirectionalLight('#8fa9e8', 1.3);
  g.add(l, l.target, back, back.target, new THREE.HemisphereLight('#8ea6dc', '#3c4a3a', 1.1));
  return { on(at, d = 14, k = 1, spread = 0.5) { l.position.copy(at).add(V(-0.45, 0.75, 0.55).multiplyScalar(d)); l.target.position.copy(at); l.intensity = 2.6 * k; l.angle = spread; back.position.copy(at).add(V(6, 7, -9)); back.target.position.copy(at); } };
}

export function buildOwl({ M, teller }) {
  const night = new THREE.Group();
  const trees = Array.from({ length: 70 }, (_, i) => { const a = -Math.PI * (0.02 + 0.96 * rand01('owl', 'a', i)), r = 9 + 34 * rand01('owl', 'r', i); return [Math.cos(a) * r, Math.sin(a) * r - 1, 8 + 7 * rand01('owl', 'h', i), i % 3 ? 'fir' : 'oak']; });
  const W = wood(M, { trees, r: 9, tufts: 420, key: 'owl', ground: '#46613a', dark: 1.15, clear: (x, z) => Math.hypot(x, z - 0.3) > 0.7 }); night.add(W);
  const disc = mesh(new THREE.CircleGeometry(15, 48), new THREE.MeshBasicMaterial({ color: '#f4f1de', fog: false }), night, -42, 118, -250);
  disc.castShadow = false;
  const L = moonlight(night), props = {}, set = (name) => (props[name] = group(night));
  const show = (names) => { for (const [k, p] of Object.entries(props)) p.visible = names.includes(k); W.position.x = 0; };
  const glow = (color, r) => { const m = mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true }), null); m.castShadow = false; m.renderOrder = 5; return m; };

  const O = owl(set('owl')), PG = pigeon(set('pigeon')), MS = mouse(set('mouse'));

  // ---- the branch the owl listens from, the mouse on a stump below
  const br = set('branch'), By = 5;
  mesh(cylGeo(0.16, 0.24, 9, 12).rotateZ(Math.PI / 2 - 0.06), M.trunk, br, 0, By - 0.17, 0);
  mesh(cylGeo(0.05, 0.09, 2, 8).rotateZ(-0.9), M.trunk, br, 2.4, By + 0.5, -0.1);
  mesh(cylGeo(0.5, 0.66, 4.0, 18), M.trunk, br, 1.05, By - 3.3, 2.2);
  mesh(cylGeo(0.48, 0.48, 0.04, 18), M.wood, br, 1.05, By - 1.29, 2.2);
  const SQ = V(1.05, By - 0.9, 2.3), FACE = V(0, By + 1.55, 0.75), waves = Array.from({ length: 7 }, () => {
    const w = mesh(new THREE.TorusGeometry(1, 0.035, 6, 30, 1.7).rotateZ(Math.PI / 2 - 0.85), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, depthWrite: false }), br);
    w.castShadow = false;
    return w;
  });
  const earL = glow('#ffd35a', 0.1), earR = glow('#ffd35a', 0.1), rays = [earL, earR].map(() => { const m = mesh(cylGeo(0.018, 0.018, 1, 6), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.8 }), br); m.castShadow = false; return m; });
  br.add(earL, earR);

  // ---- a piece of the owl's wing as large as a roof: the wind comes from the left, over the front edge
  const wg = set('wing'), Wy = 5, HALF = 6.4, WIDE = HALF / 3.6, buff = [std('#c99a5b', { roughness: 1, side: THREE.DoubleSide }), std('#b5854a', { roughness: 1, side: THREE.DoubleSide }), std('#dcb67c', { roughness: 1, side: THREE.DoubleSide })];
  const topAt = (x) => Wy + 0.62 * Math.sqrt(clamp01((x + 2.4) / 1.3)) * (1 - 0.72 * clamp01((x + 1.1) / 4.2)) + 0.02; // the upper side, x from -2.4 to 3
  const sec = new THREE.Shape();
  sec.moveTo(-2.4, Wy);
  for (let i = 1; i <= 24; i++) sec.lineTo(-2.4 + (4.6 * i) / 24, topAt(-2.4 + (4.6 * i) / 24) - 0.03);
  sec.lineTo(2.2, Wy + 0.02); sec.quadraticCurveTo(-0.6, Wy + 0.12, -2.4, Wy);
  mesh(new THREE.ExtrudeGeometry(sec, { depth: HALF * 2, bevelEnabled: false }).translate(0, 0, -HALF), buff[1], wg);
  for (const [x0, len, n, lift] of [[0.6, 2.5, 14, 0.03], [-0.7, 2.0, 18, 0.07], [-1.7, 1.6, 22, 0.1]]) for (let i = 0; i < n; i++) { // rows of feathers, from the back edge to the front
    const z = -HALF + ((i + 0.5) * HALF * 2) / n, w = (HALF * 2.5) / n, geo = featherGeo(len, w, { tip: 0.72, seg: 16, thick: 0.02 }), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) + topAt(Math.min(3, x0 + p.getX(k))) + lift * (1 - (0.6 * p.getX(k)) / len));
    geo.computeVertexNormals();
    mesh(geo, buff[(i + n) % 3], wg, x0, 0.006 * (i % 2), z);
    mesh(cylGeo(0.012, 0.02, len * 0.8, 5).rotateZ(Math.PI / 2), buff[1], wg, x0 + len * 0.42, topAt(x0 + len * 0.42) + lift + 0.01, z).rotation.z = -0.1;
  }
  // the comb: a row of stiff little hooks on the front edge
  const hook = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.12, 0.05, 0), V(-0.28, 0.12, 0), V(-0.55, 0.36, 0.03), V(-0.62, 0.7, 0.1)]), 12, 0.03, 6), N = Math.round(44 * WIDE), comb = new THREE.InstancedMesh(hook, std('#f0e3cb', { roughness: 0.7 }), N), m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) comb.setMatrixAt(i, m4.makeTranslation(-2.36, Wy + 0.02, -HALF + ((i + 0.5) * HALF * 2) / N));
  comb.castShadow = true; comb.frustumCulled = false;
  wg.add(comb);
  // the velvet: a short down all over; the fringe: loose threads behind
  const DOWN = 26000, down = new THREE.InstancedMesh(new THREE.ConeGeometry(0.019, 0.11, 3).translate(0, 0.045, 0), std('#d9b983', { roughness: 1 }), DOWN), eu = new THREE.Euler(), q = new THREE.Quaternion();
  for (let i = 0; i < DOWN; i++) { const x = -1.5 + 4.1 * rand01('down', i), z = (rand01('down', i, 'z') * 2 - 1) * HALF; down.setMatrixAt(i, m4.compose(V(x, topAt(x) + 0.07 * (1 - clamp01((x + 1) / 5)), z), q.setFromEuler(eu.set(0, 0, -0.9 + 0.4 * rand01('down', i, 'r'))), V(1, 0.7 + 0.8 * rand01('down', i, 'h'), 1))); }
  down.frustumCulled = false; wg.add(down);
  const FR = Math.round(230 * WIDE), fringe = new THREE.InstancedMesh(new THREE.ConeGeometry(0.016, 0.95, 4).rotateZ(-Math.PI / 2).translate(0.47, 0, 0), std('#f0dcb8', { roughness: 1 }), FR);
  fringe.frustumCulled = false; fringe.castShadow = true;
  wg.add(fringe);
  const sway = (t) => { for (let i = 0; i < FR; i++) { const z = -HALF + ((i + 0.5) * HALF * 2) / FR; fringe.setMatrixAt(i, m4.compose(V(2.78 + 0.2 * Math.sin(i * 1.7) * 0.5, topAt(3) + 0.02, z), q.setFromEuler(eu.set(0, 0.16 * Math.sin(i * 2.3 + t * 2.4), 0.13 * Math.sin(t * 3 + i * 0.35) - 0.08)), V(0.7 + 0.5 * rand01('fr', i), 1, 1))); } fringe.instanceMatrix.needsUpdate = true; };
  const zl = (l, n) => -3.1 + (l * 6.2) / (n - 1);
  const thick = streams(wg, { lanes: 6, n: 3, len: 0.3, width: 0.17, color: '#5aa6ff', opacity: 0.85, path: (k, l) => [-7 + 4.6 * k, Wy + 0.32 + 0.14 * Math.sin(k * 7 + l), zl(l, 6)] });
  const fine = streams(wg, { lanes: 26, n: 3, len: 0.2, width: 0.05, color: '#5aa6ff', opacity: 0.9, path: (k, l) => { const x = -2.5 + 7.5 * k; return [x, (x < 3 ? topAt(x) : lerp(topAt(3), Wy + 0.05, clamp01((x - 3) / 2))) + 0.24 + 0.05 * (l % 3), zl(l, 26)]; } });

  // the pigeon's wake: the air closes behind the wings in swirls
  const pw = set('wake'), Py = 5.2;
  const rough = streams(pw, { lanes: 14, n: 4, len: 0.1, width: 0.05, color: '#ffb48a', opacity: 0.9, seg: 14, path: (k, l) => {
    const side = l % 2 ? 1 : -1, z0 = side * (0.6 + 0.24 * Math.floor(l / 2)), x = 2.2 - 6.2 * k, w = clamp01((0.2 - x) / 2.2), a = 9 * k * 2.4 + l * 1.9;
    return [x + 0.32 * w * Math.cos(a), Py + 0.35 + 0.18 * Math.exp(-((x - 0.4) ** 2)) + 0.42 * w * Math.sin(a) + 0.1 * (l % 3), z0];
  } });
  const noise = Array.from({ length: 5 }, () => { const w = mesh(new THREE.TorusGeometry(1, 0.03, 6, 30, 1.5).rotateZ(Math.PI / 2 - 0.75), new THREE.MeshBasicMaterial({ color: '#ff8a66', transparent: true, depthWrite: false }), pw); w.castShadow = false; return w; });

  // ---- the hunter by a lantern, a stump beside; the mouse's meadow and its hole
  const camp = set('camp'), P = makeTeller(M, teller);
  camp.add(P.root);
  mesh(cylGeo(0.3, 0.36, 0.62, 16), M.trunk, camp, -0.72, 0.31, 0.35); mesh(cylGeo(0.29, 0.29, 0.03, 16), M.wood, camp, -0.72, 0.63, 0.35);
  mesh(cylGeo(0.3, 0.36, 0.95, 16), M.trunk, camp, 0.7, 0.47, -0.1); mesh(cylGeo(0.29, 0.29, 0.03, 16), M.wood, camp, 0.7, 0.96, -0.1);
  const lan = group(camp, -0.72, 0.65, 0.35);
  mesh(cylGeo(0.09, 0.1, 0.03, 10), M.iron, lan, 0, 0.015, 0); mesh(cylGeo(0.05, 0.1, 0.07, 10), M.iron, lan, 0, 0.27, 0);
  for (let i = 0; i < 4; i++) mesh(cylGeo(0.008, 0.008, 0.22, 5), M.iron, lan, 0.08 * Math.cos(i * 1.57 + 0.78), 0.13, 0.08 * Math.sin(i * 1.57 + 0.78));
  mesh(new THREE.SphereGeometry(0.035, 10, 8).scale(1, 1.8, 1), M.flame, lan, 0, 0.11, 0).castShadow = false;
  const lamp = new THREE.PointLight('#ffb869', 5, 0, 2);
  lamp.position.set(-0.55, 1.5, 1.35);
  camp.add(lamp);
  const field = set('field'), hole = group(field, 0.95, 0, 1.5);
  mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.55, 0.36, 0.5), std('#5d4a34', { roughness: 1 }), hole);
  mesh(new THREE.CircleGeometry(0.17, 24), new THREE.MeshBasicMaterial({ color: '#050403' }), hole, -0.4, 0.17, 0.32).rotation.set(-0.35, -0.85, 0);
  for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.03, 8, 6).scale(1, 0.7, 1.5), M.hay, field, 0.05 * (i % 3) - 0.05, 0.02, 1.86 + 0.05 * (i % 2));

  const ZOOM = 0.22; // the share of the comb's shot that shows the owl itself
  const N1 = { group: night, phase: 1, indoor: 0, deep: 1, radius: 10 };
  const tag = () => V(0, 1.98, 0);
  const HEAD = V(0, 0.3, 0.92);
  const fly = (at, s, ry, rx, flap, fold = 0) => { O.legs.rotation.x = 0; O.legs.scale.setScalar(1); O.head.position.copy(HEAD); O.g.position.copy(at); O.g.scale.setScalar(s); O.g.rotation.order = 'YXZ'; O.g.rotation.set(rx, ry, 0); O.pose(flap, fold); O.head.rotation.set(-rx, 0, 0); };
  // sitting: `up` is how upright; the head comes forward, before the chest, and the legs stay under the body
  const sit = (up) => { O.head.position.copy(HEAD).add(V(0, -0.12 * up, 0.16 * up)); O.legs.rotation.x = up; O.legs.scale.setScalar(lerp(1, 0.78, up)); };
  const perch = (at, s, ry, up = 1.0) => { O.g.position.copy(at); O.g.scale.setScalar(s); O.g.rotation.order = 'YXZ'; O.g.rotation.set(-up, ry, 0); O.pose(-0.35, 1); O.head.rotation.set(up, 0, 0); sit(up); };
  const shade = [1, 0.8, 0.6].map((r) => { const m = mesh(new THREE.CircleGeometry(r, 36).rotateX(-Math.PI / 2).scale(1.25, 1, 0.75), new THREE.MeshBasicMaterial({ color: '#04060a', transparent: true, depthWrite: false }), field, 0, 0.03 + 0.004 * (1 - r), 1.62); m.castShadow = m.receiveShadow = false; return m; }); // the owl's shadow over the mouse
  const glide = (t) => 0.16 + 0.1 * Math.sin(t * 1.6);

  return {
    ask: {
      ...N1, cam: move(V(0, 2.3, 6.4), V(0, 3.0, 0), V(0.1, 2.3, 5.8), V(0, 3.05, 0), 46),
      update(t, u) { show(['owl']); const p = V(-1.5, 4.2, -9).lerp(V(0.25, 2.75, 1.4), ease(u * 0.96)); L.on(p, 12, 1.1); fly(p, 0.52, 0.14 - 0.1 * u, 0.12, 0.2 + 0.32 * Math.sin(t * 2.6)); },
    },
    teller: {
      ...N1, radius: 5, name: tag, cam: move(V(0.3, 1.55, 4.4), V(0, 1.2, 0), V(0.1, 1.5, 3.9), V(0, 1.22, 0), 40),
      update(t, u) {
        show(['camp', 'owl']);
        L.on(V(0, 1, 0), 10, 0.8);
        P.root.position.set(0, 0, 0);
        const ear = ramp(u, 0.35, 0.5);
        talk(P, t, { r: V(lerp(0.4, 0.3, ear), lerp(0.75, 1.62, ear), lerp(0.25, 0.1, ear)), l: V(-0.4, 0.78, 0.24), turn: 0.15 * ear });
        fly(V(lerp(2.3, -2.3, span(u, 0.2, 0.95)), 2.5 - 0.12 * Math.sin(Math.PI * u), -1.5), 0.3, -Math.PI / 2, 0, glide(t));
      },
    },
    face: {
      ...N1, radius: 7, cam: (u) => { const k = ease(u); return { pos: V(lerp(1.0, 0.5, k), By + lerp(1.3, 1.5, k), lerp(9.4, 7.8, k)), look: V(lerp(0.4, 0.34, k), By + lerp(-0.1, 0.05, k), 0.6), fov: 42 }; },
      update(t, u, line) {
        show(['owl', 'branch', 'mouse']);
        L.on(V(0, By + 0.8, 0), 11, 1.15);
        perch(V(0, By + 0.62, 0), 1, 0);
        O.head.rotation.z = 0.12 * Math.sin(t * 0.9);
        MS.g.position.set(SQ.x, By - 1.27, SQ.z); MS.g.scale.setScalar(2.6); MS.g.rotation.set(0, -0.7 + 0.2 * Math.sin(t * 3), 0); MS.head.rotation.x = 0.25 * Math.sin(t * 9);
        const b = line(1), ears = ramp(u, b + 0.02, b + 0.1), dir = FACE.clone().sub(SQ);
        waves.forEach((w, i) => { const k = (i / 7 + t * 0.32) % 1; w.visible = ears < 1; w.position.copy(SQ).addScaledVector(dir, k); w.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); w.scale.setScalar(0.12 + 0.6 * k); w.material.opacity = Math.min(1, k * 6, (1 - k) * 5) * (1 - ears); });
        O.head.updateWorldMatrix(true, false);
        [[earL, V(0.4, 0.2, 0.42), 0], [earR, V(-0.4, -0.12, 0.42), 1]].forEach(([e, p, i]) => {
          e.visible = rays[i].visible = ears > 0;
          night.worldToLocal(O.head.localToWorld(e.position.copy(p)));
          e.scale.setScalar(Math.max(0.01, ears * (1 + 0.2 * Math.sin(t * 7 + i))));
          const v = e.position.clone().sub(SQ);
          rays[i].position.copy(SQ).addScaledVector(v, 0.5 * ears); rays[i].scale.set(1, Math.max(0.01, v.length() * ears), 1); rays[i].quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
        });
      },
      notes: [note('A dish for sound', V(0.1, By + 2.25, 0.9), 0.14, (l) => l(1) - 0.02), note('Ear, higher', () => earL.position.clone(), (l) => l(1) + 0.08, 1), note('Ear', () => earR.position.clone(), (l) => l(1) + 0.08, 1, { down: true })],
    },
    pigeon: {
      ...N1, radius: 7, cam: move(V(3.6, 7.4, 10.4), V(-0.3, Py + 0.2, 0), V(2.6, 7.6, 9.8), V(-0.5, Py + 0.2, 0), 44),
      update(t, u) {
        show(['pigeon', 'wake']); W.position.x = lerp(3.5, -4.5, u); // the wood passes below
        L.on(V(0, Py, 0), 12, 1.25);
        const f = Math.sin(t * 11);
        PG.g.position.set(0.3, Py - 0.1 * f, 0); PG.g.rotation.set(0, Math.PI / 2, 0); PG.pose(0.15 + 0.62 * f);
        rough.at(t, 0.42, ramp(u, 0.25, 0.4));
        noise.forEach((w, i) => { const k = (i / 5 + t * 0.7) % 1, on = ramp(u, 0.5, 0.6); w.visible = on > 0; w.position.set(-0.6 - 1.6 * k, Py + 0.7 + 1.3 * k, 0.4); w.quaternion.setFromUnitVectors(V(0, 1, 0), V(-0.75, 0.66, 0)); w.scale.setScalar(0.3 + 1.1 * k); w.material.opacity = on * Math.min(1, k * 5, (1 - k) * 3); });
      },
      notes: [note('Swirls make the noise', V(-1.6, Py + 2.3, 0), 0.55, 1, { kind: 'bad', free: true })],
    },
    comb: {
      ...N1, radius: 8, cam: (u) => { // the whole owl first, then into the front edge of its wing
        const A = ease(span(u, 0, ZOOM)), B = ease(span(u, ZOOM, 1)), mix = (a, b, k) => a.clone().lerp(b, k);
        return u < ZOOM ? { pos: mix(V(-6.4, Wy + 3.4, 6.6), V(-2.0, Wy + 1.25, 3.6), A), look: mix(V(-0.2, Wy, 0.3), V(-0.45, Wy + 0.1, 1.75), A), fov: 40 } : { pos: mix(V(-6.0, Wy + 4.4, 8.6), V(-5.6, Wy + 2.9, 5.9), B), look: mix(V(-1.6, Wy + 0.2, 0.4), V(-2.0, Wy + 0.35, 0.8), B), fov: 40 };
      },
      update(t, u) {
        if (u < ZOOM) { show(['owl']); W.position.x = lerp(-3, 3, u / ZOOM); L.on(V(0, Wy, 0), 12, 1.2); fly(V(0, Wy, 0), 1, -Math.PI / 2, 0, 0.12); return; }
        show(['wing']); L.on(V(-1.4, Wy, 0), 13, 1.2); sway(t); thick.at(t, 0.32, 1); fine.at(t, 0.3, ramp(u, 0.35, 0.55)); },
      notes: [note('The comb', V(-2.9, Wy + 0.75, 0.9), 0.26, 0.56), note('Small, quiet streams', V(-0.2, Wy + 1.0, 0), 0.58, 1, { kind: 'good' })],
    },
    fringe: {
      ...N1, radius: 8, cam: move(V(2.4, Wy + 4.6, 7.6), V(0.4, Wy + 0.4, 0.2), V(6.4, Wy + 3.0, 6.4), V(2.5, Wy + 0.2, 0.4), 40),
      update(t) { show(['wing']); L.on(V(1.2, Wy, 0), 13, 1.2); sway(t); thick.at(t, 0.3, 0); fine.at(t, 0.3, 1); },
      notes: [note('Velvet', V(0.6, Wy + 0.7, 1.2), 0.1, 0.44), note('Loose fringe', V(3.3, Wy + 0.2, 1.6), 0.5, 1, { down: true })],
    },
    swoop: {
      ...N1, radius: 6, cam: move(V(1.5, 1.25, 5.9), V(0.15, 0.85, 0), V(0.9, 1.15, 5.0), V(0.25, 0.28, 0.8), 44),
      update(t, u) {
        show(['owl', 'mouse', 'field']);
        L.on(V(0, 0.8, 0.8), 11, 1.15);
        // one long glide out of the open sky, the feet forward at the end; its shadow falls on the mouse, which dives into the hole by a hair
        const k = span(u, 0, 0.74), run = span(u, 0.635, 0.735), land = span(u, 0.7, 0.86), dark = ramp(u, 0.46, 0.64) * (1 - ramp(u, 0.72, 0.84)), up = lerp(0.5 * ramp(k, 0.78, 1), 0.55, ramp(land, 0, 1));
        const p = V(-1.6, 0, -7.5).lerp(V(0, 0, 1.3), ease(k)); p.y = lerp(lerp(4.3, 0.6, Math.pow(k, 1.6)), 0.385, ramp(land, 0.1, 0.8));
        const pitch = 0.18 * (1 - ramp(k, 0.7, 0.85)) - up, flap = lerp(glide(t), 0.75, ramp(k, 0.78, 0.96));
        O.g.position.copy(p); O.g.scale.setScalar(0.42); O.g.rotation.order = 'YXZ'; O.g.rotation.set(pitch, 0.2 * (1 - k), 0);
        O.close(flap, land); sit(up); O.legs.scale.setScalar(1);
        const look = lerp(lerp(0.1, 0.5, k), 0.1, ramp(u, 0.86, 0.92)); // at the hole, then at us
        O.head.rotation.set(-pitch + look, lerp(0, 0.75, ramp(u, 0.74, 0.8)) * (1 - ramp(u, 0.86, 0.92)), 0.75 * ramp(u, 0.89, 0.96));
        shade.forEach((m, i) => { m.visible = dark > 0.01; m.material.opacity = 0.26 * dark; m.scale.setScalar(lerp(0.35, 1.05, ramp(u, 0.46, 0.7)) * (1 + 0.02 * i)); });
        // the mouse: it nibbles, freezes in the shadow, runs round and into the black opening
        const a = V(0, 0, 1.65), c = V(0.12, 0, 2.12), e = V(0.98, 0, 1.42), at = (q) => a.clone().multiplyScalar((1 - q) ** 2).addScaledVector(c, 2 * q * (1 - q)).addScaledVector(e, q * q), m0 = at(run), m1 = at(Math.min(1, run + 0.05)).sub(at(Math.max(0, run - 0.05)));
        const scare = ramp(u, 0.56, 0.6);
        MS.g.visible = run < 0.92; MS.g.scale.setScalar(1.15 * (1 - 0.5 * ramp(run, 0.45, 0.72))); MS.g.position.copy(m0); MS.g.position.y = 0.05 * Math.abs(Math.sin(run * 14)); MS.g.rotation.set(0, run > 0 ? lerp(0.35, Math.atan2(m1.x, m1.z), ramp(run, 0, 0.15)) : 0.35, 0);
        MS.head.rotation.x = run > 0 ? 0 : lerp(0.35 + 0.2 * Math.sin(t * 14), -0.55, scare);
      },
      notes: [note('Not today', V(0.75, 0.62, 1.75), 0.84, 1, { free: true, kind: 'good' })],
    },
    end: {
      ...N1, radius: 5, name: null, cam: move(V(0.3, 1.55, 4.4), V(0, 1.2, 0), V(0.1, 1.5, 4.0), V(0, 1.2, 0), 40),
      update(t) {
        show(['camp', 'owl', 'mouse']);
        L.on(V(0, 1, 0), 10, 0.8);
        MS.g.visible = true;
        P.root.position.set(0, 0, 0);
        talk(P, t, { r: V(-0.1, 0.95, 0.4), l: V(-0.46 - 0.07 * Math.sin(t * 8), 1.62, 0.22) });
        perch(V(0.68, 1.19, -0.08), 0.25, -0.25, 0.6); O.head.rotation.set(0.6, 0, 0.35 * Math.sin(t * 1.3));
        MS.g.position.set(-0.55, 0.645, 0.45); MS.g.scale.setScalar(0.8); MS.g.rotation.set(0, 0.5, 0); MS.head.rotation.x = 0.2 * Math.sin(t * 12);
      },
    },
  };
}
