// "How does an owl hunt without making a sound?" (src/sim/howto.js, episode 'owl'): a wood by moonlight, the owl's face and ears, a pigeon's noisy
// wing, then the owl's own wing as large as a roof: the comb in front, the velvet above, the fringe behind.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { mouse } from '../beasts.js';
import { flier, plumage, talons, dove } from './raptor.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, wood, featherGeo, streams, makeTeller, talk, note } from './kit.js';

/** The owl: gold above, white below, the round white face with its rim. The face looks along +z of `head`. */
function owl(parent) {
  const GOLD = '#c4935a', B = flier(parent, {
    back: GOLD, secTop: '#cda068', primTop: '#b98850', tailTop: '#cda068', feather: { edge: '#e2c493', under: '#f3ecdf', bar: '#d9c7a6' }, bars: true,
    rows: [[-0.95, 0.1, 0.08, 0.1, 0.04], [-0.7, 0.26, 0.2, 0.28, 0.02], [-0.2, 0.42, 0.34, 0.42, -0.02], [0.3, 0.46, 0.37, 0.46, -0.02], [0.65, 0.4, 0.34, 0.4, 0.08], [0.95, 0.32, 0.28, 0.32, 0.24]],
    paint: (c, w, h) => {
      plumage({ back: GOLD, light: '#ecd2a4', dark: '#8f8a86', belly: '#f7f0e2', mark: null, edge: 0.25 })(c, w, h);
      for (let n = 0; n < 420; n++) { const x = rand01('fleck', n), y = rand01('fleck', n, 'y'), front = x < 0.25 || x > 0.75; if (front && n % 3) continue; c.fillStyle = front ? '#8a6a48' : n % 2 ? '#4a4540' : '#f4e8cc'; c.beginPath(); c.ellipse(x * w, y * h, front ? 3 : 3.6, front ? 4 : 6.5, 0, 0, 7); c.fill(); } // grey and white flecks, a few on the breast
    },
    head: [0, 0.3, 0.92], tail: 0.62, bones: [0.42, 0.52, 0.4], sec: 0.88, prim: 1.34, wide: 1.3, side: 0.44,
  });
  mesh(new THREE.SphereGeometry(0.52, 36, 26), std(GOLD, { roughness: 0.95 }), B.head);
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
  const T = talons(B.legs, { thigh: '#f7f0e2', foot: '#cdb79a', claw: '#2b241f', size: 1.05 });
  return { ...B, ...T, face };
}

/** The owl that lives on a perch at y = 0, about 0.45 m high: { g, head }. */
export function tameOwl() {
  const g = new THREE.Group(), O = owl(g), s = 0.19;
  O.g.scale.setScalar(s); O.g.rotation.x = -1; O.pose(-0.35, 1); O.tuck(0); O.legs.rotation.x = 1; O.legs.scale.setScalar(0.78);
  O.head.position.y -= 0.12; O.head.position.z += 0.16; O.head.rotation.x = 1; O.g.position.y = 0.2;
  return { g, head: O.head };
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

  const O = owl(set('owl')), PG = dove(set('pigeon')), MS = mouse();
  set('mouse').add(MS.g); PG.tuck(1);

  // ---- the branch the owl listens from, the mouse on a stump below
  const br = set('branch'), By = 5;
  mesh(cylGeo(0.16, 0.24, 9, 12).rotateZ(Math.PI / 2 - 0.06), M.trunk, br, 0, By - 0.17, 0);
  mesh(cylGeo(0.05, 0.09, 2, 8).rotateZ(-0.9), M.trunk, br, 2.4, By + 0.5, -0.1);
  mesh(cylGeo(0.5, 0.66, 4.0, 18), M.trunk, br, 1.05, By - 3.3, 2.2);
  mesh(cylGeo(0.48, 0.48, 0.04, 18), std('#d9bb8a', { roughness: 0.9 }), br, 1.05, By - 1.29, 2.2);
  const SQ = V(1.05, By - 0.9, 2.3), FACE = V(0, By + 1.55, 0.75), waves = Array.from({ length: 7 }, () => {
    const w = mesh(new THREE.TorusGeometry(1, 0.035, 6, 30, 1.7).rotateZ(Math.PI / 2 - 0.85), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, depthWrite: false }), br);
    w.castShadow = false;
    return w;
  });
  const earL = glow('#ffd35a', 0.1), earR = glow('#ffd35a', 0.1), rays = [earL, earR].map(() => { const m = mesh(cylGeo(0.018, 0.018, 1, 6), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.8 }), br); m.castShadow = false; return m; });
  br.add(earL, earR);

  // ---- a piece of the owl's wing as large as a roof: the wind comes from the left, over the front edge
  const wg = set('wing'), Wy = 5, HALF = 6.4, WIDE = HALF / 3.6, buff = [std('#c99a5b', { roughness: 1, side: THREE.DoubleSide }), std('#b5854a', { roughness: 1, side: THREE.DoubleSide }), std('#cda267', { roughness: 1, side: THREE.DoubleSide })];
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
  const hook = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.12, 0.05, 0), V(-0.28, 0.12, 0), V(-0.55, 0.36, 0.03), V(-0.62, 0.7, 0.1)]), 12, 0.019, 6), N = Math.round(68 * WIDE), comb = new THREE.InstancedMesh(hook, std('#f0e3cb', { roughness: 0.7 }), N), m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) comb.setMatrixAt(i, m4.makeTranslation(-2.36, Wy + 0.02, -HALF + ((i + 0.5) * HALF * 2) / N));
  comb.castShadow = true; comb.frustumCulled = false;
  wg.add(comb);
  // the velvet: a short down all over; the fringe: loose threads behind
  const soft = new THREE.MeshPhysicalMaterial({ color: '#c99c60', roughness: 1, sheen: 1, sheenRoughness: 0.45, sheenColor: '#ffe6bd' }), DOWN = 80000, down = new THREE.InstancedMesh(new THREE.ConeGeometry(0.03, 0.05, 3).translate(0, 0.016, 0), soft, DOWN), eu = new THREE.Euler(), q = new THREE.Quaternion();
  for (let i = 0; i < DOWN; i++) { const x = -1.5 + 4.1 * rand01('down', i), z = (rand01('down', i, 'z') * 2 - 1) * HALF; down.setMatrixAt(i, m4.compose(V(x, topAt(x) + 0.075 * (1 - clamp01((x + 1) / 5)), z), q.setFromEuler(eu.set(0, 0, -0.9 + 0.4 * rand01('down', i, 'r'))), V(1, 0.7 + 0.8 * rand01('down', i, 'h'), 1))); }
  down.frustumCulled = false; wg.add(down);
  const fluff = group(wg); { const g2 = featherGeo(1.5, 0.42, { tip: 0.6, seg: 18, thick: 0.012 }), pp = g2.attributes.position; for (let k = 0; k < pp.count; k++) pp.setY(k, pp.getY(k) + 0.3 * ((pp.getX(k) - 0.6) / 0.9) ** 2); g2.computeVertexNormals(); mesh(g2, std('#d2c19b', { roughness: 1, side: THREE.DoubleSide }), fluff); const quillLine = new THREE.CatmullRomCurve3(Array.from({ length: 7 }, (_, i) => { const x = -0.3 + 0.28 * i; return V(x, 0.03 + 0.3 * ((x - 0.6) / 0.9) ** 2, 0); })); mesh(new THREE.TubeGeometry(quillLine, 16, 0.016, 6), std('#8a6a48', { roughness: 0.8 }), fluff); }
  const FR = Math.round(230 * WIDE), fringe = new THREE.InstancedMesh(new THREE.ConeGeometry(0.016, 0.95, 4).rotateZ(-Math.PI / 2).translate(0.47, 0, 0), std('#f0dcb8', { roughness: 1 }), FR);
  fringe.frustumCulled = false; fringe.castShadow = true;
  wg.add(fringe);
  const sway = (t) => { for (let i = 0; i < FR; i++) { const z = -HALF + ((i + 0.5) * HALF * 2) / FR; fringe.setMatrixAt(i, m4.compose(V(2.78 + 0.2 * Math.sin(i * 1.7) * 0.5, topAt(3) + 0.02, z), q.setFromEuler(eu.set(0, 0.16 * Math.sin(i * 2.3 + t * 2.4), 0.13 * Math.sin(t * 3 + i * 0.35) - 0.08)), V(0.7 + 0.5 * rand01('fr', i), 1, 1))); } fringe.instanceMatrix.needsUpdate = true; };
  const zl = (l, n) => -3.1 + (l * 6.2) / (n - 1);
  const thick = streams(wg, { lanes: 6, n: 3, len: 0.3, width: 0.17, color: '#5aa6ff', opacity: 0.85, path: (k, l) => [-7 + 4.6 * k, Wy + 0.32 + 0.14 * Math.sin(k * 7 + l), zl(l, 6)] });
  const fine = streams(wg, { lanes: 26, n: 3, len: 0.2, width: 0.05, color: '#5aa6ff', opacity: 0.9, path: (k, l) => { const x = -2.5 + 7.5 * k; return [x, (x < 3 ? topAt(x) : lerp(topAt(3), Wy + 0.05, clamp01((x - 3) / 2))) + 0.24 + 0.05 * (l % 3), zl(l, 26)]; } });

  // the pigeon's wake: the air closes behind the wings in swirls
  const pw = set('wake'), Py = 5.2;
  const laneZ = (l) => (l % 2 ? 1 : -1) * (0.62 + 0.75 * Math.floor(l / 2)), smooth = streams(pw, { lanes: 6, n: 2, len: 0.3, width: 0.06, color: '#ffe3c8', opacity: 0.85, seg: 16, path: (k, l) => { const x = 3.4 - 4.0 * k; return [x, Py + 0.3 + 0.28 * Math.exp(-((x - 0.5) ** 2) * 1.2), laneZ(l)]; } });
  const rough = streams(pw, { lanes: 4, n: 2, len: 0.36, width: 0.075, color: '#ff9d6b', opacity: 0.95, seg: 60, path: (k, l) => { // loops that grow as they drift back
    const a = Math.PI * 2 * 4 * k + l * 0.8, R = 0.44 * Math.sqrt(k);
    return [-0.5 - 3.6 * k + R * Math.sin(a), Py + 0.32 + R * (Math.cos(a) - 0.4), laneZ(l)];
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
  const fly = (at, s, ry, rx, flap, fold = 0) => { O.tuck(1); O.legs.rotation.x = 0; O.legs.scale.setScalar(1); O.head.position.copy(HEAD); O.g.position.copy(at); O.g.scale.setScalar(s); O.g.rotation.order = 'YXZ'; O.g.rotation.set(rx, ry, 0); O.pose(flap, fold); O.head.rotation.set(-rx, 0, 0); };
  // sitting: `up` is how upright; the head comes forward, before the chest, and the legs stay under the body
  const sit = (up) => { O.tuck(1 - ramp(up, 0.05, 0.4)); O.head.position.copy(HEAD).add(V(0, -0.12 * up, 0.16 * up)); O.legs.rotation.x = up; O.legs.scale.setScalar(lerp(1, 0.78, up)); };
  const perch = (at, s, ry, up = 1.0) => { O.g.position.copy(at); O.g.scale.setScalar(s); O.g.rotation.order = 'YXZ'; O.g.rotation.set(-up, ry, 0); O.pose(-0.35, 1); O.head.rotation.set(up, 0, 0); sit(up); };
  const shade = [1, 0.8, 0.6].map((r) => { const m = mesh(new THREE.CircleGeometry(r, 36).rotateX(-Math.PI / 2).scale(1.25, 1, 0.75), new THREE.MeshBasicMaterial({ color: '#04060a', transparent: true, depthWrite: false }), field, 0, 0.03 + 0.004 * (1 - r), 1.62); m.castShadow = m.receiveShadow = false; return m; }); // the owl's shadow over the mouse
  const glide = (t) => 0.16 + 0.1 * Math.sin(t * 1.6);

  return {
    ask: { flash: { of: 'swoop', at: () => 0.6, before: 2.4, cam: move(V(1.25, 1.3, 5.2), V(0.1, 1.5, 0), V(0.95, 1.2, 4.9), V(0.15, 1.1, 0.5), 48) } },
    teller: {
      ...N1, radius: 5, name: tag, cam: move(V(0.3, 1.6, 4.5), V(0, 1.43, 0), V(0.1, 1.55, 4.1), V(0, 1.45, 0), 40),
      update(t, u) {
        show(['camp', 'owl']);
        L.on(V(0, 1, 0), 10, 0.8);
        P.root.position.set(0, 0, 0);
        const ear = ramp(u, 0.35, 0.5);
        talk(P, t, { r: V(lerp(0.4, 0.3, ear), lerp(0.75, 1.62, ear), lerp(0.25, 0.1, ear)), l: V(-0.4, 0.78, 0.24), turn: 0.15 * ear });
        fly(V(lerp(2.3, -2.3, span(u, 0.2, 0.95)), 2.84 - 0.08 * Math.sin(Math.PI * u), -1.5), 0.33, -Math.PI / 2, 0, glide(t));
      },
    },
    face: {
      ...N1, radius: 7, cam(u) { const b = this.line(1) - 0.01; if (u > b) return move(V(0.35, By + 1.55, 5.0), V(0.2, By + 1.15, 0.7), V(0.5, By + 1.5, 7.8), V(0.34, By + 0.05, 0.6))(ramp(u, b + 0.45 * (1 - b), 1)); /* near the face for the ears, then back to the mouse */ const k = ease(u); return { pos: V(lerp(1.0, 0.5, k), By + lerp(1.3, 1.5, k), lerp(9.4, 7.8, k)), look: V(lerp(0.4, 0.34, k), By + lerp(-0.1, 0.05, k), 0.6), fov: 42 }; },
      update(t, u, line) {
        show(['owl', 'branch', 'mouse']);
        L.on(V(0, By + 0.8, 0), 11, 1.15);
        perch(V(0, By + 0.62, 0), 1, 0);
        O.head.rotation.z = 0.12 * Math.sin(t * 0.9);
        MS.g.visible = true; MS.g.position.set(SQ.x, By - 1.27, SQ.z); MS.g.scale.setScalar(2.6); MS.g.rotation.set(0, -0.7 + 0.2 * Math.sin(t * 3), 0); MS.head.rotation.x = 0.25 * Math.sin(t * 9);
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
      update(t, u, line) {
        show(['pigeon', 'wake']); W.position.x = lerp(3.5, -4.5, u); // the wood passes below
        L.on(V(0, Py, 0), 12, 1.25);
        const f = Math.sin(t * 11);
        PG.g.position.set(0.3, Py - 0.1 * f, 0); PG.g.rotation.set(0, Math.PI / 2, 0); PG.pose(0.15 + 0.62 * f);
        smooth.at(t, 0.7, ramp(u, line.word('air') - 0.03, line.word('air') + 0.05)); rough.at(t, 0.3, ramp(u, line.word('feathers') - 0.02, line.word('feathers') + 0.08));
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
        fluff.visible = false; if (u < ZOOM) { show(['owl']); W.position.x = lerp(-3, 3, u / ZOOM); L.on(V(0, Wy, 0), 12, 1.2); fly(V(0, Wy, 0), 1, -Math.PI / 2, 0, 0.12); return; }
        show(['wing']); L.on(V(-1.4, Wy, 0), 13, 1.2); sway(t); thick.at(t, 0.32, 1); fine.at(t, 0.3, ramp(u, 0.35, 0.55)); },
      notes: [note('The comb', V(-2.9, Wy + 0.75, 0.9), 0.26, 0.56), note('Small, quiet streams', V(-0.2, Wy + 1.0, 0), 0.58, 1, { kind: 'good' })],
    },
    fringe: {
      ...N1, radius: 8, cam: (u) => { // the owl from behind first, then its back feathers
        const A = ease(span(u, 0, 0.17)), B = ease(span(u, 0.17, 1)), mix = (a, b, k) => a.clone().lerp(b, k);
        return u < 0.17 ? { pos: mix(V(6.2, Wy + 3.8, 6.4), V(3.4, Wy + 2.0, 4.6), A), look: mix(V(0, Wy, 0.3), V(0.1, Wy + 0.1, 1.5), A), fov: 40 } : { pos: mix(V(2.4, Wy + 4.6, 7.6), V(6.4, Wy + 3.0, 6.4), B), look: mix(V(0.4, Wy + 0.4, 0.2), V(2.5, Wy + 0.2, 0.4), B), fov: 40 };
      },
      update(t, u) {
        if (u < 0.17) { show(['owl']); W.position.x = lerp(-3, 0, u / 0.17); L.on(V(0, Wy, 0), 12, 1.2); fly(V(0, Wy, 0), 1, -Math.PI / 2, 0, 0.12); O.head.rotation.y = 1.75 * ramp(u, 0.01, 0.08); /* it looks back at us, as owls can */ return; }
        show(['wing']); L.on(V(1.2, Wy, 0), 13, 1.2); sway(t); { const k = span(u, 0.17, 0.36), y = topAt(1.2) + 0.1; fluff.visible = true; fluff.scale.setScalar(0.8); fluff.position.set(1.2 + 0.35 * (1 - k) * Math.sin(k * 9), y + 2.2 * (1 - k) - 0.05 * Math.sin(Math.PI * span(u, 0.36, 0.42)), 2.3); fluff.rotation.set(0.5 * (1 - k) * Math.sin(k * 11), 0.5 + 1.2 * k, 0.35 * (1 - k) * Math.cos(k * 9)); } thick.at(t, 0.3, 0); fine.at(t, 0.3, 1); },
      notes: [note('Velvet', V(0.6, Wy + 0.7, 1.2), 0.19, 0.46), note('Loose fringe', V(3.3, Wy + 0.2, 1.6), 0.5, 1, { down: true })],
    },
    swoop: {
      ...N1, radius: 6, cam: move(V(1.3, 1.3, 5.2), V(0.1, 0.72, 0), V(0.8, 1.15, 4.7), V(0.25, 0.18, 0.8), 44),
      update(t, u) {
        show(['owl', 'mouse', 'field']);
        L.on(V(0, 0.8, 0.8), 11, 1.15);
        // one long glide out of the open sky, the feet forward at the end; its shadow falls on the mouse, which dives into the hole by a hair
        const k = span(u, 0, 0.74), run = span(u, 0.7, 0.775), land = span(u, 0.7, 0.86), dark = ramp(u, 0.56, 0.69) * (1 - ramp(u, 0.72, 0.84)), up = lerp(0.5 * ramp(k, 0.78, 1), 0.55, ramp(land, 0, 1));
        const p = V(-1.0, 0, -5.0).lerp(V(0, 0, 1.3), ease(k)); p.y = lerp(lerp(2.9, 0.6, Math.pow(k, 1.6)), 0.385, ramp(land, 0.1, 0.8));
        const pitch = 0.18 * (1 - ramp(k, 0.7, 0.85)) - up, flap = lerp(glide(t), 0.75, ramp(k, 0.78, 0.96));
        O.g.position.copy(p); O.g.scale.setScalar(0.42); O.g.rotation.order = 'YXZ'; O.g.rotation.set(pitch, 0.2 * (1 - k), 0);
        O.close(flap, land); sit(up); O.legs.scale.setScalar(1);
        const look = lerp(lerp(0.1, 0.5, k), 0.1, ramp(u, 0.86, 0.92)); // at the hole, then at us
        O.head.rotation.set(-pitch + look, lerp(0, 0.75, ramp(u, 0.74, 0.8)) * (1 - ramp(u, 0.86, 0.92)), 0.75 * ramp(u, 0.89, 0.96));
        shade.forEach((m, i) => { m.visible = dark > 0.01; m.material.opacity = 0.26 * dark; m.scale.setScalar(lerp(0.35, 1.05, ramp(u, 0.56, 0.72)) * (1 + 0.02 * i)); });
        // the mouse: it hears nothing and nibbles until the claws are over it, runs round and into the black opening
        const a = V(0, 0, 1.65), c = V(0.12, 0, 2.12), e = V(0.98, 0, 1.42), at = (q) => a.clone().multiplyScalar((1 - q) ** 2).addScaledVector(c, 2 * q * (1 - q)).addScaledVector(e, q * q), m0 = at(run), m1 = at(Math.min(1, run + 0.05)).sub(at(Math.max(0, run - 0.05)));
        const scare = ramp(u, 0.68, 0.695);
        MS.g.visible = run < 0.92; MS.g.scale.setScalar(1.15 * (1 - 0.45 * ramp(run, 0.72, 0.92))); MS.g.position.copy(m0); MS.g.position.y = 0.05 * Math.abs(Math.sin(run * 14)); MS.g.rotation.set(0, run > 0 ? lerp(0.35, Math.atan2(m1.x, m1.z), ramp(run, 0, 0.15)) : 0.35, 0);
        MS.head.rotation.x = run > 0 ? 0 : lerp(0.35 + 0.2 * Math.sin(t * 14), -0.55, scare);
      },
      notes: [note('The shadow!', V(0.8, 0.5, 1.75), 0.655, 0.785, { free: true }), note('Not today', V(0.75, 0.62, 1.75), 0.84, 1, { free: true, kind: 'good' })],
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
