// "Why did smiths plunge a red-hot sword into water?" (src/sim/howto.js, episode 'sword'): a blade as long as a cart above the coals, in the
// barrel, broken like glass, and warmed again until the colours come.
import * as THREE from 'three';
import { boxGeo, cylGeo, Builder } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, tableSet, tellerSet, blaze, puffs, burst, lamps, makeTeller, talk, note, bigFist } from './kit.js';
import { JOBS } from '../../../sim/tiers.js';

const LEN = 4.6; // the blade, from the guard to the point
/** The blade along +y, its guard's end at the origin: `n` pieces, so that it can bend, break and glow piece by piece. */
function blade(parent, mats, { hilt = null, n = mats.length } = {}) {
  const g = group(parent), w = (k) => 0.33 * (1 - 0.35 * k) * (k > 0.86 ? Math.sqrt(Math.max(0, (1 - k) / 0.14)) : 1), parts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, geo = new THREE.BufferGeometry(), v = [], p = [];
    // a flat diamond in section: edges at the sides, a ridge on each face
    for (const k of [a, (a + b) / 2, b]) { const r = w(k), y = (k - a) * LEN; v.push([-r, y, 0], [0, y, 0.09 * (1 - 0.4 * k)], [r, y, 0], [0, y, -0.09 * (1 - 0.4 * k)]); }
    const tri = (...q) => q.forEach((j) => p.push(...v[j]));
    for (const o of [0, 4]) for (let j = 0; j < 4; j++) { const c = o + j, d = o + ((j + 1) % 4); tri(c, d, d + 4); tri(c, d + 4, c + 4); }
    tri(0, 2, 1); tri(0, 3, 2); tri(8, 9, 10); tri(8, 10, 11);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.computeVertexNormals();
    parts.push(mesh(geo, mats[i], g, 0, a * LEN, 0));
  }
  if (hilt) { mesh(boxGeo(1.5, 0.16, 0.24), hilt.metal, g, 0, -0.08, 0); mesh(cylGeo(0.12, 0.11, 1.0, 12), hilt.grip, g, 0, -0.66, 0); mesh(new THREE.SphereGeometry(0.2, 16, 12), hilt.metal, g, 0, -1.3, 0); }
  else mesh(boxGeo(0.2, 0.95, 0.09), mats[0], g, 0, -0.45, 0); // the bare tang
  const flat = parts.map((m, i) => m.geometry.attributes.position.array.map((x, j) => (j % 3 === 1 ? x + (i / n) * LEN : x)));
  return { g, parts, bend(a) { // the whole blade in one smooth arc that turns by `a` from the guard to the point
    const c = Math.abs(a) < 1e-4 ? 1e-4 : a / LEN;
    parts.forEach((m, i) => {
      const p = m.geometry.attributes.position;
      m.position.set(0, 0, 0);
      for (let j = 0; j < p.count; j++) { const x = flat[i][j * 3], th = c * flat[i][j * 3 + 1]; p.setXY(j, (Math.cos(th) - 1) / c + x * Math.cos(th), Math.sin(th) / c + x * Math.sin(th)); }
      p.needsUpdate = true; m.geometry.computeVertexNormals();
    });
  } };
}
/** The colour of hot steel, k 0 cold .. 1 bright red, on a material. */
const COLD = new THREE.Color('#8d959e'), HOT = [[0, '#2a0703'], [0.35, '#8f1406'], [0.65, '#d92a08'], [1, '#ff2e0a']].map(([k, c]) => [k, new THREE.Color(c)]);
function heat(m, k) {
  const i = Math.max(1, HOT.findIndex(([x]) => x >= k)), [a, ca] = HOT[i - 1], [b, cb] = HOT[i];
  m.emissive.copy(ca).lerp(cb, clamp01((k - a) / (b - a)));
  m.emissiveIntensity = lerp(1.1, 1.45, k) * Math.min(1, k * 4);
  // hot steel gives its own light: it does not mirror the room, or the dark red looks white
  const q = Math.min(1, k * 9);
  m.color.copy(COLD).multiplyScalar(1 - 0.97 * q); m.envMapIntensity = 3 * (1 - 0.95 * q); m.roughness = lerp(0.32, 0.95, q); m.metalness = 0.6 * (1 - q);
}

export function buildSword({ M, teller }) {
  const steelM = (o) => std('#8d959e', { roughness: 0.32, metalness: 0.6, envMapIntensity: 3, side: THREE.DoubleSide, flatShading: true, ...o });
  const T = tableSet(M, { power: 420 }), brass = steelM({ color: '#b98a3a' }), leather = std('#2b1a12', { roughness: 0.95 }); /* a dark grip: the blade is the only red thing */
  const sleeve = JOBS[teller.job].color, show0 = T.show; T.show = (name, t) => { show0(name, t); T.lights.spot.intensity = { brittle: 250, temper: 240 }[name] ?? 420; }; // softer where a big hand is near the lamp
  const row = (n) => Array.from({ length: n }, () => steelM());

  // ---- the barrel of water; the sword comes down into it, point first
  const barrel = (parent) => {
    const g = group(parent), H = 3.1;
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, s = mesh(boxGeo(0.44, H, 0.13, 2), i % 2 ? M.wood : M.woodDark, g, 1.32 * Math.sin(a), H / 2, 1.32 * Math.cos(a)); s.rotation.y = a; }
    for (const y of [0.45, 1.6, 2.7]) mesh(new THREE.TorusGeometry(1.41, 0.07, 6, 48).rotateX(Math.PI / 2).scale(1, 1.8, 1), M.iron, g, 0, y, 0);
    const water = mesh(new THREE.CircleGeometry(1.27, 40).rotateX(-Math.PI / 2), std('#27505e', { roughness: 0.12, metalness: 0.2, envMapIntensity: 2.5 }), g, 0, 2.78, 0);
    const ringsM = Array.from({ length: 3 }, () => { const m = mesh(new THREE.TorusGeometry(1, 0.03, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d9eef5', transparent: true, depthWrite: false }), g, 0, 2.81, 0); m.castShadow = false; return m; });
    return { g, water, top: 2.78, ripple(t, on) { ringsM.forEach((m, i) => { const k = (i / 3 + t * 0.9) % 1; m.visible = on > 0.01; m.scale.setScalar(0.2 + 1.0 * k); m.material.opacity = 0.6 * on * (1 - k); }); } };
  };
  const mkQuench = (name, key) => {
    const s = T.set(name), B = barrel(s), mats = row(14), S = blade(s, mats, { hilt: { metal: brass, grip: leather } });
    S.g.rotation.x = Math.PI; // point down
    bigFist(M, sleeve, S.g, V(0, -0.68, 0), V(0.9, -0.6, 0.35), 1);
    const st = puffs(s, { at: V(0, 2.9, 0), n: 26, r: 0.8, size: 0.75, rise: 4.6, opacity: 0.42, speed: 0.6, key }), glow = new THREE.PointLight('#ff7a2e', 0, 0, 2);
    s.add(glow);
    const drops = burst(s, { at: V(0, 2.95, 0), n: 40, color: '#dff2fa', size: 0.07, speed: 5, dir: V(0, 1, 0.2), spread: 0.7, g: 9, life: 1.0, key });
    // y: the height of the guard, low: the lowest it has been; what has been under water is cold in half a second
    return (t, y, since, low = y) => {
      S.g.position.set(0, y, 0);
      let hot = 0;
      mats.forEach((m, i) => { const h = y - ((i + 0.5) / mats.length) * LEN, wet = low - ((i + 0.5) / mats.length) * LEN < B.top; const k = wet ? clamp01(1 - Math.max(0, since) * 2.2 + 0.02 * i) : clamp01(1 - Math.max(0, since - 0.6) * 0.26); /* what stays out of the water loses its light more slowly */ heat(m, 0.92 * k); hot += h > B.top ? k : 0; });
      glow.position.set(0, Math.max(3.4, y - 1.6), 1.2); glow.intensity = 5 * hot;
      const on = since > 0 ? Math.min(1, since * 5) * (0.35 + 0.65 * Math.exp(-Math.max(0, since - 1.2) * 0.8)) : 0;
      st.at(t, on); drops.at(since); B.ripple(t, on);
    };
  };
  const dip = mkQuench('quench', 'qb');

  // ---- a bar of iron in the charcoal, cut open: black specks go into its skin
  const cb = T.set('carbon'), coals = [], coalGeo = new THREE.IcosahedronGeometry(0.42, 0), coalM = std('#1b1715', { roughness: 0.95, flatShading: true }), emberM = std('#3a0f06', { roughness: 0.9, emissive: '#ff4a12', emissiveIntensity: 1.1, flatShading: true });
  for (let i = 0; i < 90; i++) { const r = (k) => rand01('coal', i, k), m = mesh(coalGeo, i % 4 === 1 ? emberM : coalM, cb, (r('x') * 2 - 1) * 3.4, 0.15 + 0.62 * r('y') * (r('z') < 0.62 ? 1 : 0.4), -2.6 + 4.6 * r('z')); m.scale.setScalar(0.7 + 0.7 * r('s')); m.rotation.set(i, i * 2, 0); coals.push(m); }
  const bar = group(cb, 0, 2.15, 0.25), skinM = std('#5a3427', { roughness: 0.6, emissive: '#ff3a0c', emissiveIntensity: 0.26 }), coreM = std('#8a5a48', { roughness: 0.6, emissive: '#ff4a14', emissiveIntensity: 0.22 });
  bar.rotation.set(0.12, -0.62, 0);
  mesh(boxGeo(2.6, 1.7, 9), skinM, bar, 0, 0, -4.5);
  const core = mesh(new THREE.PlaneGeometry(2.6, 1.7), coreM, bar, 0, 0, 0.004), rims = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([x, y]) => ({ x, y, m: mesh(new THREE.PlaneGeometry(1, 1), std('#3b3f45', { roughness: 0.4, metalness: 0.5, envMapIntensity: 2 }), bar, 0, 0, 0.01) }));
  core.receiveShadow = false;
  const specks = Array.from({ length: 70 }, (_, i) => { const m = mesh(new THREE.IcosahedronGeometry(0.055, 0), new THREE.MeshBasicMaterial({ color: '#0d0b0a' }), bar); m.castShadow = false; const side = i % 4, f = rand01('speck', i) * 2 - 1; return { m, i, a: side < 2 ? V(f * 1.25, side ? -1.6 : 1.6, 0.08) : V(side === 2 ? 2.0 : -2.0, f * 0.8, 0.08), b: side < 2 ? V(f * 1.2, (side ? -1 : 1) * (0.6 + 0.2 * rand01('speck', i, 'd')), 0.05) : V((side === 2 ? 1 : -1) * (1.05 + 0.2 * rand01('speck', i, 'd')), f * 0.75, 0.05) }; });
  const cfire = blaze(cb, { spots: [[-2.2, -1.6, 0.9], [2.0, -1.9, 1.0], [0.2, -2.4, 1.1]], y: 0.5, power: 60, light: V(0, 1.6, 2.6), key: 'carbonfire' });

  // ---- the blade over the coals, its colour read by eye
  const co = T.set('colour'), hotMats = row(12), HB = blade(co, hotMats, { hilt: { metal: brass, grip: leather } });
  HB.g.rotation.set(-Math.PI / 2, -0.47, 0, 'YXZ'); HB.g.position.set(-0.95, 1.04, 1.9); // flat in the coals, the grip toward us
  for (let i = 0; i < 60; i++) { const r = (k) => rand01('coal2', i, k), m = mesh(coalGeo, i % 3 === 1 ? emberM : coalM, co, (r('x') * 2 - 1) * 2.6, 0.12 + 0.5 * r('y'), -2.7 + 4.1 * r('z')); m.scale.setScalar(0.6 + 0.6 * r('s')); m.rotation.set(i, i * 2, 0); }
  const cofire = blaze(co, { spots: [[-1.7, -1.0, 0.8], [2.0, -0.6, 0.6], [-0.6, -2.7, 0.9], [2.2, -2.4, 0.7]], y: 0.45, power: 40, light: V(0, 1.4, 2.4), key: 'colourfire' }), coGlow = new THREE.PointLight('#ff7a2e', 0, 0, 2);
  coGlow.position.set(0, 4, 2); co.add(coGlow);

  // ---- across the road: the rival, no name, in a hurry; a barrel, and a blade that is only dark red
  const road = new THREE.Group(), rb = new Builder();
  rb.add('trunk', boxGeo(9, 0.1, 7), 0, -0.05, 1); rb.add('plaster', boxGeo(8, 4.6, 0.2), 0, 2.3, -1.5);
  for (const x of [-2.4, -0.9, 0.95, 2.5]) rb.add('woodDark', boxGeo(0.2, 4.6, 0.12), x, 2.3, -1.36);
  for (const y of [0.12, 2.35]) rb.add('woodDark', boxGeo(8, 0.2, 0.14), 0, y, -1.35);
  rb.add('stoneDark', boxGeo(1.1, 0.8, 0.8), -1.35, 0.4, -0.85);
  road.add(rb.build(M)); const roadL = lamps(road, V(1.5, 2.9, 2.9), V(0, 1.1, 0), { power: 62, fill: 6 });
  const rforge = blaze(group(road, -1.35, 0.8, -0.8), { spots: [[0, 0, 0.24], [0.2, 0.05, 0.17], [-0.2, 0, 0.18]], power: 6, light: V(0.1, 0.6, 0.6), key: 'roadforge' });
  const RV = makeTeller(M, { job: 'blacksmith', level: 0 }), RB = barrel(road), rmats = row(18), RS = blade(road, rmats, { hilt: { metal: brass, grip: leather } }); road.add(RV.root);
  RV.tunic.color.set('#8a4a26'); RB.g.scale.setScalar(0.28); RB.g.position.set(0.36, 0, 0.66); RS.g.scale.setScalar(0.15);
  const rsteam = puffs(road, { at: V(0.36, 0.82, 0.55), n: 9, r: 0.1, size: 0.16, rise: 0.6, opacity: 0.3, speed: 0.7, key: 'roadsteam' }), rdrops = burst(road, { at: V(0.36, 0.84, 0.55), n: 18, color: '#dff2fa', size: 0.02, speed: 1.4, dir: V(0, 1, 0.2), spread: 0.7, g: 6, life: 0.6, key: 'roaddrops' });

  const GR = 1.5; // from the hammer's head to the hand on its handle
  // ---- hard as glass: the hammer comes down on the blade laid across two blocks
  const bt = T.set('brittle'), bmats = row(16), BB = blade(bt, bmats, { hilt: { metal: brass, grip: leather } }), ham = group(bt), BS = 0.8, BX = -1.3; BB.g.scale.setScalar(BS); // the guard at BX
  for (const x of [BX + 0.46, BX + 3.05]) mesh(boxGeo(0.75, 1.5, 1.6), M.stone, bt, x, 0.75, 0);
  mesh(boxGeo(0.95, 0.75, 0.75), M.iron, ham, 0, 0.37, 0); mesh(cylGeo(0.13, 0.15, 2.9, 12).rotateZ(Math.PI / 2), M.wood, ham, 1.2, 0.4, 0); bigFist(M, sleeve, ham, V(GR, 0.4, 0), V(1, -0.12, 0.5), 1);
  const FLAT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)));
  const shards = burst(bt, { at: V(0.5, 1.7, 0.1), n: 46, color: '#dfe6ee', size: 0.11, speed: 5.5, dir: V(0, 1, 0.5), spread: 1.1, g: 7, life: 1.3, key: 'shards' });

  // ---- warmed again: straw, purple, blue run along it; then it bends and springs back
  const tm = T.set('temper'), tmats = row(26), TB = blade(tm, tmats, { hilt: { metal: brass, grip: leather } }), TC = ['#8d959e', '#b98a2e', '#5c1f86', '#2f62c4'].map((c) => new THREE.Color(c));
  tmats.forEach((m) => { m.emissive.set('#000000'); }); TB.parts.forEach((m) => { m.receiveShadow = false; });
  const tcol = (k, out) => { const x = clamp01(k) * 3, i = Math.min(2, Math.floor(x)); return out.copy(TC[i]).lerp(TC[i + 1], ease(x - i)); };
  const bed = group(tm), vice = group(tm); mesh(boxGeo(1.9, 1.3, 1.1), M.stoneDark, vice, 0, 0.65, 0); mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 24).rotateX(Math.PI / 2), M.iron, vice, 0, 1.33, 0); // the grip stands in a hole of the stone
  // low coals under the blade, no flame near the hilt; the smith's hand lays it there
  for (let i = 0; i < 64; i++) { const r = (k) => rand01('coal3', i, k), m = mesh(coalGeo, i % 4 === 1 ? emberM : coalM, bed, (r('x') * 2 - 1) * 2.3, 0.1 + 0.42 * r('y'), -2.9 + 3.7 * r('z')); m.scale.setScalar(0.6 + 0.6 * r('s')); m.rotation.set(i, i * 2, 0); }
  const tfire = blaze(bed, { spots: [[-1.7, -1.6, 0.4], [2.0, -1.0, 0.36], [-0.5, -2.9, 0.42]], y: 0.4, power: 9, light: V(0, 1.2, -1.5), key: 'temperfire' }), tfist = bigFist(M, sleeve, TB.g, V(0, -0.7, 0), V(0.35, -1, 0.35), 1);
  // the tongs that pull the point aside: two iron arms from the jaws at the origin, along +x, to the hand
  const tongs = group(tm); for (const z of [-1, 1]) { mesh(boxGeo(0.75, 0.13, 0.1), M.iron, tongs, 0.08, 0, z * 0.14); const a = mesh(cylGeo(0.055, 0.055, 2.0, 8).rotateZ(Math.PI / 2), M.iron, tongs, 1.4, 0, z * 0.09); a.rotation.y = z * 0.06; } bigFist(M, sleeve, tongs, V(2.2, 0, 0), V(1, 0.25, 0.3), 1);

  // ---- the smithy
  const S = tellerSet(M, teller, { dress(b, Z) {
    b.add('stoneDark', boxGeo(1.3, 0.8, 0.8), -1.6, 0.4, Z + 0.5);
    for (let i = 0; i < 4; i++) { b.add('iron', boxGeo(0.05, 0.75, 0.02), -1.15 + i * 0.26, 1.95, Z + 0.05); b.add('woodDark', boxGeo(0.2, 0.04, 0.05), -1.15 + i * 0.26, 1.62, Z + 0.06); }
  } });
  const forge = blaze(group(S.g, -1.6, 0.8, S.back + 0.5), { spots: [[0, 0, 0.22], [0.2, 0.05, 0.16], [-0.2, 0, 0.17]], power: 5, light: V(0.1, 0.6, 0.6), key: 'forge' });
  const small = blade(S.g, row(10), { hilt: { metal: brass, grip: leather } });
  small.g.scale.setScalar(0.17);
  const lay = () => { small.g.visible = true; pair.forEach((g) => { g.visible = false; }); small.g.position.set(-0.42, S.top + 0.012, 0.72); small.g.rotation.set(0, 0, -Math.PI / 2); small.g.rotation.x = 0; };
  // the two blades of the last line, straw and blue, side by side on the counter
  const pair = ['#c9a040', '#3a6fd0'].map((c, i) => { const m = Array.from({ length: 10 }, () => steelM({ color: c, emissive: c, emissiveIntensity: 0.18 })), b = blade(S.g, m, { hilt: { metal: brass, grip: leather } }); b.g.scale.setScalar(0.17); b.g.position.set(-0.5, S.top + 0.012, 0.6 + 0.2 * i); b.g.rotation.set(0, 0, -Math.PI / 2); return b.g; });
  const thumb = group(S.g); mesh(new THREE.SphereGeometry(0.036, 14, 12).scale(1, 1.7, 1), std('#15110f', { roughness: 0.9 }), thumb, 0, 0.03, 0); mesh(cylGeo(0.03, 0.034, 0.07, 12), M.skin, thumb, 0, -0.02, 0);
  const soot = puffs(S.g, { at: V(0, 0, 0), n: 7, r: 0.02, size: 0.05, rise: 0.35, color: '#a8a29a', opacity: 0.45, key: 'thumb' });

  return {
    ask: { flash: { of: 'quench', at: (l) => l.word('now'), before: 1.95, tilt: 1.0 } },
    teller: S.shot({
      update(t, u) {
        const up = ramp(u, 0.05, 0.25);
        forge.at(t); lay(); thumb.visible = false; soot.at(t, 0);
        talk(S.P, t, { r: V(lerp(0.3, 0.22, up), lerp(1.24, 1.32, up), 0.5), l: V(-lerp(0.34, 0.3, up), lerp(1.0, 1.16, up), 0.46) });
        small.g.position.copy(S.hand('r', V(0, 0, 0.05))); small.g.rotation.set(0, 0, -0.42 - 0.06 * Math.sin(t * 1.3)); // held by the grip, the blade up beside the head
        small.g.position.add(V(0.045, 0.1, 0.02));
      },
    }),
    carbon: {
      group: T.g, radius: 8, cam: move(V(1.0, 4.4, 11.6), V(0, 2.1, 0), V(-0.4, 3.7, 9.2), V(-0.1, 2.2, 0)),
      update(t, u) {
        T.show('carbon', t); cfire.at(t, 1);
        const k = ramp(u, 0.34, 0.86), w = 0.34 * k;
        rims.forEach(({ x, y, m }) => { m.visible = k > 0.01; m.scale.set(x ? w : 2.6, y ? w : 1.7, 1); m.position.set(x * (1.3 - w / 2), y * (0.85 - w / 2), 0.012 + (x ? 0.002 : 0)); });
        specks.forEach(({ m, a, b, i }) => { const f = clamp01((u - 0.26 - 0.5 * rand01('speck', i, 't')) / 0.14); m.visible = f > 0; m.position.copy(a).lerp(b, ease(f)); m.scale.setScalar(Math.min(1, f * 5)); });
      },
      notes: [note('Soft iron', V(0, 2.4, 0.5), 0.06, 0.32), note('Carbon goes in', V(-0.95, 2.85, 0.4), 0.4, 0.7, { kind: 'bad' }), note('Steel', V(0.82, 2.72, 0.85), 0.74, 1, { kind: 'good' })],
    },
    colour: {
      group: T.g, radius: 8, cam: move(V(1.2, 7.4, 8.6), V(0, 1.0, -0.2), V(0.4, 7.0, 7.0), V(0, 1.1, -0.3)),
      update(t, u, line) { T.show('colour', t); cofire.at(t, 1); const k = lerp(0.2, 0.42, ramp(u, 0.02, line.word('yet'))); hotMats.forEach((m, i) => heat(m, clamp01(k * lerp(0.75, 1, Math.min(1, i / 3)) + 0.012 * Math.sin(t * 5 + i * 0.4)))); coGlow.intensity = 30 * k * k; },
      notes: [note('Dark red: wait', V(0.1, 1.2, -0.2), (l) => l.word('dark'), 1, { kind: 'bad' })],
    },
    rival: { // into the barrel at dark red, out again, held up with pride; then it hangs over like a wet leaf
      group: road, radius: 4, name: null, cam: move(V(0.9, 1.6, 4.5), V(0.36, 1.15, 0.2), V(0.62, 1.5, 4.0), V(0.42, 1.2, 0.2), 40),
      update(t, u, line, d) {
        const w = line.word('water'), an = line.word('and'), so = line.word('soft'), sp = line.word('spoon'), over = ramp(u, line.word('into') - 0.1, w - 0.04), down = Math.pow(span(u, w - 0.05, w + 0.01), 1.5), out = ramp(u, an - 0.05, an + 0.04), up = ramp(u, an + 0.03, an + 0.14), droop = ramp(u, so - 0.03, sp + 0.02), s = (u - w) * d;
        rforge.at(t); RV.root.position.set(0, 0, 0); RV.root.rotation.set(0, 0, 0);
        const h = V(0.42, 1.22, 0.42).lerp(V(0.36, 1.66, 0.4), over).lerp(V(0.36, 0.93, 0.42), down).lerp(V(0.36, 1.68, 0.4), out).lerp(V(0.4, 1.2, 0.46), up);
        talk(RV, t, { r: h, l: V(-0.34, lerp(1.0, 1.25, droop), lerp(0.4, 0.3, droop)), lean: 0.12 * during(u, w - 0.06, an, 0.04), turn: 0.22 * droop, on: 0.5 });
        RV.head.rotation.z = RV.hat.rotation.z = -0.1 * droop;
        // the blade: slanting up at first, over the water point down, then up again; it falls over toward the side
        const a = lerp(2 * Math.PI - 0.5, Math.PI, over) + (Math.PI - 0.12) * up; RV.root.updateWorldMatrix(true, true);
        RS.g.rotation.set(0, 0, a); RS.g.position.copy(road.worldToLocal(RV.r.hand.getWorldPosition(V()))).add(V(-0.1 * Math.sin(a), 0.1 * Math.cos(a), 0.05));
        RS.bend(-2.5 * droop - 0.12 * Math.sin(t * 7) * during(u, sp, 1.2, 0.03) - 0.001);
        const k = 0.33 * (s < 0 ? 1 : clamp01(1 - s * 2.5)); rmats.forEach((m) => { heat(m, k); if (k < 0.05) { m.color.set('#7b828a'); m.roughness = 0.85; m.metalness = 0.15; m.envMapIntensity = 0.8; } }); /* cold and dull, no white glare */
        rdrops.at(s); RB.ripple(t, s > 0 ? Math.exp(-s * 0.8) : 0); rsteam.at(t, s > 0 ? 0.7 * Math.exp(-s) : 0);
      },
      notes: [note('Dark red', () => RS.g.position.clone().add(V(0.05, 0.1, 0.1)), 0.05, (l) => l.word('water') - 0.03, { kind: 'bad' }), note('Soft as a spoon', V(0.55, 2.2, 0.4), (l) => l.word('soft') + 0.03, 1, { kind: 'bad', free: true })],
      hits: (l) => [[l.word('water'), 'splash']],
    },
    quench: {
      group: T.g, radius: 9, cam: move(V(-0.9, 5.4, 14.6), V(0, 3.6, 0), V(0.4, 4.6, 11.8), V(0, 3.4, 0)),
      update(t, u, line, d) {
        T.show('quench', t); // bright red above the barrel, into the water on "now"; it comes out grey on "cools so fast"
        const at = line.word('now'), low = lerp(7.75, 2.86, Math.pow(span(u, at - 0.09, at + 0.05), 1.6)) + 0.05 * Math.sin(t * 2.6) * (1 - ramp(u, at - 0.12, at - 0.08)), up = ramp(u, line.word('cools') - 0.02, line.word('fast') + 0.04);
        dip(t, low + 3.0 * up + 0.07 * Math.sin(t * 2.4) * up, Math.max(0, (u - at) * d), low);
      },
      notes: [note('Bright red: now!', V(0, 6.6, 0.3), (l) => l.word('bright'), (l) => l.word('cools') - 0.03, { kind: 'good', free: true }), note('Locked hard', V(0, 4.7, 0.3), (l) => l.word('locks'), 1, { kind: 'good' })],
      hits: (l) => [[l.word('now'), 'splash'], [l.word('cools') + 0.04, 'splash']],
    },
    brittle: {
      group: T.g, radius: 8, cam: move(V(1.4, 8.3, 9.6), V(0.35, 1.7, 0), V(0.8, 7.7, 8.7), V(0.35, 1.65, 0)),
      update(t, u, line, d) {
        T.show('brittle', t);
        const at = 0.56, k = Math.pow(span(u, at - 0.05, at), 2), tilt = (0.3 + 0.45 * ramp(u, 0.14, 0.4)) * (1 - k) + 0.4 * ramp(u, at + 0.05, at + 0.2), hand = lerp(2.35, 2.06, k) + 0.5 * ramp(u, at + 0.05, at + 0.2), s = Math.max(0, (u - at) * d), broke = u >= at;
        ham.rotation.z = -tilt; ham.position.set(0.5 + GR, hand, 0).sub(V(GR, 0.4, 0).applyAxisAngle(V(0, 0, 1), -tilt)); // it swings about the hand, which stays in the picture
        BB.g.position.set(BX, 1.59, 0); BB.g.quaternion.copy(FLAT); // its own x is toward us, y to the right, z up
        // broken in four: the ends stay on their blocks, the two in the middle fall between them, turn over once and lie on the table
        BB.parts.forEach((m, i) => {
          const y0 = (i / 16) * LEN, p = i < 5 ? 0 : i < 8 ? 1 : i < 11 ? 2 : 3, c = [0, 6.5, 9.5, 13][p] / 16 * LEN;
          m.position.set(0, y0, 0); m.rotation.set(0, 0, 0);
          if (!broke || !p) return; // the piece with the hilt stays where it lies
          const mid = p === 1 || p === 2, side = p < 2 ? -1 : 1, T1 = mid ? 0.58 : 0.34, f = Math.min(1, s / T1), hop = mid ? 0.28 * Math.sin(Math.PI * span(s, T1, T1 + 0.3)) : 0.3 * Math.sin(Math.PI * f);
          m.quaternion.setFromEuler(new THREE.Euler(mid ? side * Math.PI * f : side * 0.35 * Math.sin(Math.PI * f), 0, side * (mid ? 0.6 : 0.12) * ease(f)));
          m.position.set((mid ? 0.55 * (p === 1 ? 1 : 0.4) : 0.06) * f, c + (mid ? 0.1 : 0.16) * side * f, (mid ? (-1.5 / BS) * f * f : 0) + hop).add(V(0, y0 - c, 0).applyQuaternion(m.quaternion));
        });
        bmats.forEach((m) => { m.emissiveIntensity = 0; });
        shards.at(s);
      },
      notes: [note('Hard...', V(-0.3, 1.75, 0.2), 0.12, 0.46), note('...and brittle', V(0.3, 2.3, 0.2), 0.64, 1, { kind: 'bad', free: true })],
      hits: () => [[0.56, 'anvil'], [0.575, 'coins']],
    },
    temper: {
      group: T.g, radius: 8, cam(u) { const c = this.line.word('at') + 0.005; return u < c ? move(V(1.2, 7.4, 8.8), V(0, 1.0, -0.2), V(0.4, 7.2, 7.2), V(0, 1.1, -0.3))(u / c) : move(V(1.0, 5.0, 14.0), V(0.35, 3.4, 0), V(0.2, 4.7, 12.8), V(0.35, 3.5, 0))((u - c) / (1 - c)); },
      update(t, u, line, d) { // over the coals until it is blue; then upright in a stone, bent with the tongs and let go
        T.show('temper', t);
        const cut = line.word('at') + 0.005, coalsOn = u < cut, w0 = line.word('watch'), c = ['straw', 'purple', 'blue'].map((w) => line.word(w)), b0 = line.word('bends'), b1 = line.word('springs') + 0.01, k = 0.45 * ramp(u, w0, c[0] - 0.06) + 0.55 * ramp(u, c[0] - 0.06, c[0] + 0.02) + ramp(u, c[1] - 0.035, c[1] + 0.015) + ramp(u, c[2] - 0.05, c[2]), /* the first straw comes while we watch */ off = u - b1 - 0.02, bend = 0.8 * (ramp(u, b0 - 0.02, b1 - 0.02) - ramp(u, b1, b1 + 0.02)) + (off > 0 ? 0.16 * Math.exp(-off * 28) * Math.sin(off * 190) : 0);
        bed.visible = tfist.visible = coalsOn; vice.visible = tongs.visible = !coalsOn; tfire.at(t, 0.8);
        const laid = ramp(u, 0, 0.09);
        if (coalsOn) { TB.g.rotation.set(-Math.PI / 2 + 0.16 * (1 - laid), -0.47, 0, 'YXZ'); TB.g.position.set(-0.95, 1.04 + 1.1 * (1 - laid), 1.9 + 0.8 * (1 - laid)); } else { TB.g.rotation.set(0, 0, 0); TB.g.position.set(0, 1.95, 0); }
        TB.bend(-bend * 1.25);
        const a = -bend * 1.25 - 1e-4, th = a * 0.86, come = ramp(u, cut, b0 - 0.02), go = ramp(u, b1, b1 + 0.03); // the jaws on the blade near its point, pulling it over; they open and leave it
        tongs.rotation.z = a * 0.86; tongs.position.set(((Math.cos(th) - 1) / a) * LEN, 1.95 + (Math.sin(th) / a) * LEN, 0).add(V(3 * (1 - come), 0, 0)); if (go > 0) { const z = -1.0 * 0.86, q = -1.0 - 1e-4; tongs.rotation.z = z; tongs.position.set(((Math.cos(z) - 1) / q) * LEN + 3 * go, 1.95 + (Math.sin(z) / q) * LEN - 1.2 * go, 0); }
        TB.parts.forEach((m, i) => { tcol((k - 0.2 * Math.abs(i / 26 - 0.3) * (k < 2.9 ? 1 : 0)) / 3, tmats[i].color); });
      },
      notes: [...[['Straw', 'straw', 'purple'], ['Purple', 'purple', 'blue'], ['Blue', 'blue', 'bends', { kind: 'good' }]].map(([text, a, b, o]) => note(text, V(-1.15, 1.5, -1.0), (l) => l.word(a) - 0.015, (l) => (b === 'bends' ? l.word('at') : l.word(b) - 0.02), { free: true, ...o })), note('It springs back', V(0.5, 6.4, 0), (l) => l.word('springs') + 0.03, 1, { kind: 'good', free: true })],
      hits: (l) => [[l.word('springs') + 0.02, 'chisel']],
    },
    joke: S.shot({
      cam: move(V(0.25, 1.55, 4.1), V(0, 1.12, 0), V(0.25, 1.56, 3.0), V(0.05, 1.22, 0), 40),
      update(t, u, line) { // the hand stays behind the counter until "And black?"
        const black = line.word('black'), up = ramp(u, black - 0.03, black + 0.1);
        forge.at(t); lay(); small.g.visible = false; pair.forEach((g) => { g.visible = true; });
        talk(S.P, t, { r: V(lerp(0.32, 0.4, up), lerp(0.78, 1.62, up), lerp(0.14, 0.34, up)), turn: -0.1 * up, lean: -0.05 * up });
        thumb.visible = up > 0.1; thumb.position.copy(S.hand('r', V(-0.035, 0.07, 0.03))); thumb.rotation.set(0, 0, 0.25);
        soot.g.position.copy(thumb.position); soot.at(t, up);
      },
    }),
    end: S.end((t) => { forge.at(t); lay(); thumb.visible = false; soot.at(t, 0); }),
  };
}
