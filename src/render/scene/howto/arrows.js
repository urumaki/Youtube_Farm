// "Why did archers carry so many kinds of arrows?" (src/sim/howto.js, episode 'arrows'): the heads as tall as a man, a shirt of mail and a
// breastplate in slow motion, a bowstring cut, the arrow that screams, the one that burns, and the one that cannot be shot back.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { rand01 } from '../../../sim/prng.js';
import { V, lerp, clamp01, ease, span, ramp, during, mesh, group, std, move, workshop, bigTable, wood, streams, burst, blaze, puffs, rod, makeTeller, talk, note } from './kit.js';

/** A broadhead, point up, its socket's foot at the origin: a flat blade with two barbs. About 2.6 tall. */
function broadhead(steel, edge, parent) {
  const g = group(parent), s = new THREE.Shape();
  s.moveTo(0, 2.6); s.quadraticCurveTo(0.62, 1.7, 0.92, 0.55); s.lineTo(0.62, 0.62); s.quadraticCurveTo(0.36, 0.75, 0.17, 0.95); s.lineTo(-0.17, 0.95); s.quadraticCurveTo(-0.36, 0.75, -0.62, 0.62); s.lineTo(-0.92, 0.55); s.quadraticCurveTo(-0.62, 1.7, 0, 2.6);
  mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.07, bevelSegments: 1, curveSegments: 14 }).translate(0, 0, -0.015), steel, g);
  mesh(cylGeo(0.05, 0.19, 2.1, 14).translate(0, 1.05, 0), edge, g);
  return g;
}
/** A bodkin: a long narrow point, square, on a round socket. About 2.9 tall. */
function bodkin(steel, edge, parent) {
  const g = group(parent);
  mesh(new THREE.ConeGeometry(0.21, 1.9, 4).rotateY(Math.PI / 4).translate(0, 1.95, 0), steel, g).material.flatShading = true;
  mesh(cylGeo(0.13, 0.19, 1.05, 14).translate(0, 0.5, 0), edge, g);
  return g;
}
/** The shaft under a head: down from the origin, `l` long. */
const shaft = (M, parent, l = 6) => mesh(cylGeo(0.15, 0.15, l, 14).translate(0, -l / 2, 0), M.wood, parent);
/** The heavy head of the horsemen: a fan as wide as a hand, its edge in front. About 1.9 tall. */
function fanhead(steel, edge, parent) {
  const g = group(parent), s = new THREE.Shape();
  s.moveTo(-0.14, 0.7); s.quadraticCurveTo(-0.3, 1.3, -0.98, 1.72); s.quadraticCurveTo(0, 2.08, 0.98, 1.72); s.quadraticCurveTo(0.3, 1.3, 0.14, 0.7);
  mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 14 }).translate(0, 0, -0.015), steel, g);
  mesh(cylGeo(0.12, 0.19, 0.95, 14).translate(0, 0.47, 0), edge, g);
  return g;
}
/** The whistle: a hollow ball of bone with holes behind a small point. */
function whistlehead(steel, bone, parent) {
  const g = group(parent), hole = new THREE.MeshBasicMaterial({ color: '#120c07' });
  mesh(new THREE.LatheGeometry([[0.17, 0], [0.24, 0.12], [0.5, 0.55], [0.55, 0.85], [0.42, 1.25], [0.2, 1.5], [0, 1.52]].map(([x, y]) => new THREE.Vector2(x, y)), 28), bone, g);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6, h = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 18).rotateX(Math.PI / 2), hole, g, 0.485 * Math.sin(a), 1.07, 0.485 * Math.cos(a)); h.rotation.set(-0.32, a, 0, 'YXZ'); h.castShadow = false; }
  mesh(new THREE.ConeGeometry(0.16, 0.8, 4).translate(0, 1.85, 0), steel, g);
  return g;
}
/** The fire arrow: a long point, a bag of powder tied behind it, a fuse out of the bag. */
function firehead(steel, M, parent) {
  const g = group(parent), linen = std('#8f7d58', { roughness: 1 }), cord = std('#5a452c', { roughness: 1 });
  mesh(new THREE.ConeGeometry(0.17, 1.3, 4).translate(0, 2.35, 0), steel, g);
  mesh(cylGeo(0.09, 0.12, 0.5, 10).translate(0, 1.6, 0), steel, g);
  const bag = mesh(new THREE.LatheGeometry([[0.12, 0], [0.2, 0.08], [0.46, 0.45], [0.5, 0.8], [0.36, 1.2], [0.15, 1.42], [0.2, 1.52]].map(([x, y]) => new THREE.Vector2(x, y)), 24), linen, g);
  for (const y of [0.08, 1.4]) mesh(new THREE.TorusGeometry(y > 1 ? 0.17 : 0.2, 0.035, 6, 20).rotateX(Math.PI / 2), cord, g, 0, y, 0);
  const path = new THREE.CatmullRomCurve3([V(0.4, 0.95, 0.2), V(0.72, 0.75, 0.3), V(0.62, 0.3, 0.34), V(0.78, -0.1, 0.3), V(0.62, -0.5, 0.3)]);
  const wick = mesh(new THREE.TubeGeometry(path, 30, 0.045, 6), std('#b39c74', { roughness: 1 }), g);
  mesh(cylGeo(0.1, 0.12, 1.7, 10).translate(0, 0.8, 0), cord, g); // the shaft goes on inside the bag
  return { g, bag, fuse: (k) => { wick.geometry.setDrawRange(0, Math.ceil((1 - clamp01(k)) * 30) * 36); return path.getPointAt(Math.ceil((1 - clamp01(k)) * 30) / 30); } };
}
/** A bow standing up, its string to the right, the middle at the origin: pose(bend, x, y): the string's middle pulled to x, or cut when `cut` > 0. */
function bow(M, parent, H = 2.5) {
  const g = group(parent), N = 26, limbs = Array.from({ length: N }, () => rod(g, M.wood, 0.1, 10)), tips = [1, -1].map(() => mesh(new THREE.SphereGeometry(0.1, 10, 8), M.gear, g));
  const grip = mesh(cylGeo(0.14, 0.14, 0.7, 14), M.clothRed, g), str = std('#7d725b', { roughness: 1 }), S = [rod(g, str, 0.028), rod(g, str, 0.028)], tails = [0, 1].map(() => Array.from({ length: 10 }, () => rod(g, str, 0.028)));
  return { g, pose(bend, x = 0, y = 0, cut = 0, t = 0) {
    const h = H * (1.06 - 0.09 * bend), at = (k) => V(-1.15 * bend * (1 - (2 * k - 1) ** 2) - 0.0, lerp(-h, h, k), -0.27 * Math.sin(Math.PI * k));
    for (let i = 0; i < N; i++) limbs[i].set(at(i / N), at((i + 1) / N));
    tips[0].position.copy(at(1)); tips[1].position.copy(at(0)); grip.position.copy(at(0.5));
    const top = V(0, h, 0), low = V(0, -h, 0), mid = V(x, y, 0);
    S[0].m.visible = S[1].m.visible = !cut;
    if (!cut) { S[0].set(top, mid); S[1].set(low, mid); }
    tails.forEach((tl, j) => { // each half whips and then hangs from its end of the bow
      const l = (h - (j ? -y : y)) / 10, from = (j ? low : top).clone(), die = Math.exp(-cut * 1.6);
      let a = 0;
      tl.forEach((r, i) => { r.m.visible = cut > 0; if (!cut) return; a = (i + 1) * 0.16 * Math.sin(cut * 13 - i * 0.55) * die; const down = j ? lerp(1, -1, ease(cut * 1.3)) : -1; const d = V(Math.sin(a) + (j ? 0.7 * (1 - Math.abs(down)) : 0), down * Math.cos(a), 0.1 * (j ? 1 : 0)).normalize(), to = from.clone().addScaledVector(d, l); if (to.y < -2.94) to.copy(from).add(V(l * 0.8, 0, l * 0.6)).setY(-2.94); r.set(from, to); from.copy(to); });
    });
  } };
}

/** Three feathers on a shaft that runs down from the origin, from `y0` up, `l` long. */
function fletching(M, parent, y0, l = 1.5) {
  const pale = std('#9d9482', { roughness: 1 });
  for (let k = 0; k < 3; k++) { const s = new THREE.Shape(); s.moveTo(0.13, y0); s.lineTo(0.6, y0 - 0.12); s.quadraticCurveTo(0.6, y0 + 0.7 * l, 0.13, y0 + l); s.closePath(); mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), k ? pale : M.clothRed, parent).rotation.y = (k * 2 * Math.PI) / 3 + 0.4; }
}

/** An arrow of real proportions lying along +x, its middle at the origin: 3.6 long. */
function arrow(M, steel, parent, { feathers = true } = {}) {
  const g = group(parent), tail = group(g);
  mesh(cylGeo(0.045, 0.045, 3.4, 10).rotateZ(Math.PI / 2), M.wood, g);
  mesh(new THREE.ConeGeometry(0.075, 0.42, 4).rotateZ(-Math.PI / 2).translate(1.86, 0, 0), steel, g);
  if (feathers) for (let k = 0; k < 3; k++) {
    const s = new THREE.Shape(); s.moveTo(-1.62, 0.04); s.lineTo(-1.72, 0.3); s.quadraticCurveTo(-1.3, 0.3, -0.85, 0.04); s.closePath();
    const f = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }), k ? M.clothIvory : M.clothRed, tail);
    f.rotation.x = (k * 2 * Math.PI) / 3;
  }
  mesh(cylGeo(0.05, 0.05, 0.1, 10).rotateZ(Math.PI / 2), M.clothRed, g, -0.8);
  return g;
}

export function buildArrows({ M, teller }) {
  const metal = (color, o) => std(color, { roughness: 0.35, metalness: 0.6, envMapIntensity: 3, emissive: color, emissiveIntensity: 0.04, side: THREE.DoubleSide, ...o });
  const steel = metal('#aeb6bf'), dark = metal('#6d747c', { roughness: 0.5 }), ringM = metal('#8b929b');
  const table = bigTable(M, { power: 520 }), props = {};
  const show = (name, t) => { for (const [k, p] of Object.entries(props)) p.visible = k === name; table.lights.spot.intensity = name === 'guess' ? 230 : name === 'plate' ? 300 : 520; table.update(t); };
  const set = (name) => (props[name] = group(table.g));

  // ---- the riddle: six arrows upright, numbered; five end in a notch for the string, the fourth is plain and round
  const bone = std('#a3987b', { roughness: 0.8 }), gs = set('guess'), ODD = 3;
  const row = [broadhead, (s, d, p) => whistlehead(s, bone, p), bodkin, bodkin, fanhead, (s, d, p) => firehead(s, M, p).g].map((make, i) => {
    const g = group(gs, (i - 2.5) * 0.9 - (i ? 0 : 0.1), 3.35, 0); g.scale.setScalar(0.62); make(steel, dark, g); shaft(M, g, 4.3); fletching(M, g, -3.7);
    if (i === ODD) { mesh(cylGeo(0.15, 0.11, 0.4, 14).translate(0, -4.5, 0), M.wood, g); mesh(new THREE.SphereGeometry(0.11, 14, 10), M.wood, g, 0, -4.7, 0); }
    else { mesh(cylGeo(0.17, 0.17, 0.35, 14).translate(0, -4.4, 0), M.clothRed, g); for (const x of [-1, 1]) mesh(boxGeo(0.11, 0.45, 0.24), M.clothRed, g, x * 0.13, -4.75, 0); }
    return g;
  });
  const br = set('broad'), b1 = group(br, 0, 1.6, 0);
  broadhead(steel, dark, b1); shaft(M, b1);
  // a bale of straw it goes into, and which comes up with it
  const bale = group(br), BH = 2.75, WX = 1.1, W0 = 0.16, W1 = 2.4; // cut open in front (WX, W0..W1), so that the barbs are seen inside
  mesh(boxGeo(3, BH, 0.8, 2), M.hay, bale, 0, BH / 2, -0.55); for (const x of [-1, 1]) mesh(boxGeo(1.5 - WX, BH, 0.4), M.hay, bale, x * (1.5 + WX) / 2, BH / 2, 0.05);
  mesh(boxGeo(2 * WX, W0, 0.4), M.hay, bale, 0, W0 / 2, 0.05); mesh(boxGeo(2 * WX, BH - W1, 0.4), M.hay, bale, 0, (BH + W1) / 2, 0.05);
  mesh(boxGeo(2 * WX, W1 - W0, 0.02), std('#b08436', { roughness: 1 }), bale, 0, (W0 + W1) / 2, -0.13);
  for (const x of [-1.3, 1.3]) mesh(boxGeo(0.07, BH + 0.05, 1.28), M.trunk, bale, x, BH / 2, -0.35);
  for (let i = 0; i < 150; i++) { const s = mesh(cylGeo(0.016, 0.016, 0.6, 5).rotateZ(Math.PI / 2), M.hay, bale, 1.55 * (rand01('inside', i) - 0.5), W0 + 0.05 + (W1 - W0 - 0.1) * rand01('inside', i, 'y'), -0.1); s.rotation.z = 1.2 * (rand01('inside', i, 'q') - 0.5); }
  for (let i = 0; i < 70; i++) { if (rand01('bale', i, 'f') >= 0.5) continue; /* none across the opening */ const s = mesh(cylGeo(0.016, 0.016, 0.7, 5).rotateZ(Math.PI / 2), M.hay, bale, 2.3 * (rand01('bale', i) - 0.5), rand01('bale', i, 'f') < 0.5 ? BH + 0.01 : 0.15 + (BH - 0.3) * rand01('bale', i, 'y'), 0.25 - 1.15 * rand01('bale', i, 'z')); s.rotation.y = (rand01('bale', i, 'f') < 0.5 ? 1.2 : 0.2) * (rand01('bale', i, 'r') - 0.5); s.rotation.z = 0.5 * (rand01('bale', i, 'q') - 0.5); }
  const chaff = burst(br, { at: V(0, BH, 0.2), n: 26, color: '#d9b45c', size: 0.05, speed: 2.4, g: 5, life: 0.9, key: 'chaff' });

  // ---- the mail: rings linked row by row, a padded coat behind; the arrow comes from our side
  const flight = (parent, l = 9) => { const g = group(parent), h = bodkin(steel, dark, g), f = group(shaft(M, h, l)); f.scale.set(0.6, 1, 0.6); fletching(M, f, 0.2 - l); g.rotation.x = -Math.PI / 2; return g; }; // point toward -z, the socket's foot at the origin
  const ml = set('mail'), RX = 0.46, RY = 0.4, C = 11, ROWS = 15, rings = [], hit = [5, 7];
  const ringGeo = new THREE.TorusGeometry(0.34, 0.055, 8, 22), im = new THREE.InstancedMesh(ringGeo, ringM, C * ROWS);
  im.castShadow = im.receiveShadow = true;
  im.frustumCulled = false;
  ml.add(im);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < C; c++) rings.push({ x: (c - 5 + (r % 2) * 0.5) * RX, y: 2.6 + (r - 7) * RY, r, c });
  const HX = rings[hit[1] * C + hit[0]].x, HY = rings[hit[1] * C + hit[0]].y;
  const broken = mesh(new THREE.TorusGeometry(0.34, 0.055, 8, 22, Math.PI * 1.72).rotateZ(0.44 + Math.PI / 2), ringM, ml);
  const coat = new THREE.PlaneGeometry(5.6, 6.4, 40, 46), coatM = mesh(coat, std('#b9a880', { roughness: 1, side: THREE.DoubleSide }), ml, 0, 2.6, -0.62), coat0 = coat.attributes.position.array.slice();
  const ma = flight(ml), sparks = burst(ml, { at: V(HX, HY, 0.1), n: 30, dir: V(0.2, 0.3, 1), spread: 0.9, speed: 3.4, g: 5, life: 0.9, size: 0.045, key: 'mail' });
  const q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), one = V(1, 1, 1);

  // ---- the plate: a breastplate on a stand; the arrow strikes off its middle and slides away
  const pl = set('plate'), chest = group(pl, 0, 2.75, -0.4);
  // its outline from the waist (v 0) to the neck (v 1): narrow, broad at the breast, cut away for the arms, a dip for the neck
  const W = [[0, 1.12], [0.25, 1.42], [0.5, 1.62], [0.66, 1.5], [0.8, 1.02], [0.92, 0.9], [1, 0.86]];
  const width = (v) => { const i = Math.max(1, W.findIndex(([x]) => x >= v)), [x0, a] = W[i - 1], [x1, b] = W[i]; return lerp(a, b, ease((v - x0) / (x1 - x0))); };
  const skinAt = (v, a, out = 0) => { // a: round the chest, -1..1
    const w = width(v), x = w * Math.sin(a * 1.45), dip = 0.42 * Math.pow(v, 8) * Math.exp(-x * x * 5), y = -1.5 + 3.1 * v - dip;
    const deep = 0.62 + 0.62 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.8)) - 0.25 * v;
    return V(x * (1 + out), y, deep * Math.cos(a * 1.45) * (1 + out) + 0.12 * Math.exp(-x * x * 26));
  };
  const cg = new THREE.PlaneGeometry(1, 1, 56, 44), cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) { const o = skinAt(cp.getY(i) + 0.5, cp.getX(i) * 2); cp.setXYZ(i, o.x, o.y, o.z); }
  cg.computeVertexNormals();
  const plateM = metal('#b4bcc6', { roughness: 0.24 });
  mesh(cg, plateM, chest);
  // the rolled rim all round, the skirt of three steel bands, the linen body it stands on
  const rim = (pts) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.055, 8), dark, chest);
  rim(Array.from({ length: 25 }, (_, i) => skinAt(1, i / 12 - 1)));
  for (const e of [-1, 1]) rim(Array.from({ length: 25 }, (_, i) => skinAt(i / 24, e)));
  for (let i = 0; i < 3; i++) mesh(new THREE.CylinderGeometry(1.17 + 0.1 * i, 1.3 + 0.1 * i, 0.36, 48, 1, true, -1.35, 2.7).scale(1, 1, 0.68), i % 2 ? plateM : dark, chest, 0, -1.62 - 0.3 * i, 0);
  const linen = std('#7d6f58', { roughness: 1 });
  mesh(new THREE.SphereGeometry(1, 32, 24).scale(1.0, 1.75, 0.5), linen, chest, 0, -0.1, -0.02);
  mesh(cylGeo(0.3, 0.42, 0.7, 20), linen, chest, 0, 1.72, 0);
  mesh(new THREE.SphereGeometry(0.33, 20, 14).scale(1, 0.5, 1), M.woodDark, chest, 0, 2.08, 0);
  mesh(cylGeo(0.12, 0.14, 2.4, 10), M.woodDark, pl, 0, 0.6, -0.6);
  mesh(cylGeo(0.7, 0.8, 0.16, 20), M.woodDark, pl, 0, 0.08, -0.6);
  const pa = flight(pl, 5), GO = V(0.86, 0, -0.5), P0 = skinAt(0.56, 0.14).add(V(0, 2.75, -0.38)), sparks2 = burst(pl, { at: P0, n: 42, dir: V(1, 0.45, 0.5), spread: 0.55, speed: 5, g: 5, life: 1.0, size: 0.05, key: 'plate' });
  // the point runs along the steel from P0 to the side of the chest, and leaves its scratch
  const skid = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => skinAt(0.56 + 0.03 * (i / 11), 0.14 + 0.5 * (i / 11), 0.02).add(V(0, 2.75, -0.4)))), scratch = mesh(new THREE.TubeGeometry(skid, 40, 0.02, 5), new THREE.MeshBasicMaterial({ color: '#3d434a' }), pl);
  scratch.castShadow = false;

  // ---- the string: an enemy's bow, and the wide head that comes past its wood
  const sg = set('string'), BW = bow(M, group(sg, 0.55, 3.0, 0)), fan = group(sg), fh = fanhead(steel, dark, fan);
  shaft(M, fh, 7); fletching(M, fh, -6.7);
  fh.rotation.set(0, 1.0, -Math.PI / 2, 'ZYX'); // along +x, the blade across the string
  fh.scale.setScalar(0.62);

  // ---- the fire arrow in a roof of thatch
  const fr = set('fire'), roof = group(fr, -0.1, 1.9, -0.4);
  roof.rotation.z = -0.62;
  for (let i = 0; i < 5; i++) mesh(boxGeo(1.25, 0.5, 5.2, 2), i % 2 ? M.thatch : M.hay, roof, -2.5 + i * 1.12, 0.1 - 0.05 * i + 0.02 * (i % 2), 0).rotation.z = 0.06;
  for (let i = 0; i < 90; i++) { const s = mesh(cylGeo(0.018, 0.018, 0.9, 5).rotateZ(Math.PI / 2), M.hay, roof, -2.9 + 5.4 * rand01('thatch', i), 0.36, -2.4 + 4.8 * rand01('thatch', i, 'z')); s.rotation.y = 0.5 * (rand01('thatch', i, 'r') - 0.5); }
  const fa = group(fr), FH = firehead(steel, M, fa);
  shaft(M, FH.g, 4.5);
  FH.g.rotation.z = 2.3; // point down to the left, square to the roof
  FH.g.scale.setScalar(0.85);
  fletching(M, FH.g, -4.4);
  const flash = burst(fr, { at: V(0.1, 2.75, 0.3), n: 46, color: '#ffb347', size: 0.085, speed: 6, dir: V(0.2, 1, 0.4), spread: 1.2, g: 5, life: 1.0, key: 'flash' });
  const spark = mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff8a1e' }), fr), halo = mesh(new THREE.SphereGeometry(0.15, 12, 10), new THREE.MeshBasicMaterial({ color: '#ff6a10', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }), spark), spl = new THREE.PointLight('#ffb347', 0, 0, 2);
  spark.castShadow = halo.castShadow = false; fr.add(spl);
  const FIRE = V(0.25, 2.3, 0.2), burn = blaze(group(fr, FIRE.x, FIRE.y, FIRE.z), { spots: [[0, 0, 1.0], [0.55, 0.2, 0.75], [-0.5, -0.2, 0.8], [0.2, -0.6, 0.9], [0.9, -0.3, 0.6]], power: 90, light: V(0, 1.6, 1.4), key: 'thatchfire' });
  const smoke = puffs(fr, { at: FIRE.clone().add(V(0, 1.4, -0.3)), n: 14, r: 0.5, size: 0.55, rise: 3.4, color: '#6d655c', opacity: 0.35, key: 'thatchsmoke' });

  const onHead = (v) => { fr.updateWorldMatrix(true, true); return fr.worldToLocal(FH.g.localToWorld(v)); };

  // ---- no nock: a ring on the string holds the pointed tail
  const nk = set('nock'), NB = bow(M, group(nk, -0.45, 3.0, 0)), EB = bow({ ...M, wood: M.woodDark, clothRed: M.clothBlue }, group(nk, -0.45, 3.0, 0)), /* the enemy's: dark wood, a blue grip */ ring = mesh(new THREE.TorusGeometry(0.15, 0.04, 10, 24).rotateY(Math.PI / 2), std('#c79a3a', { roughness: 0.35, metalness: 0.6, emissive: '#c79a3a', emissiveIntensity: 0.1 }), nk);
  const na = group(nk), nb = group(na, -1.7, 0, 0); // the arrow lies along -x, its tail at the origin
  mesh(cylGeo(0.075, 0.075, 3.25, 14).rotateZ(Math.PI / 2), M.wood, nb, -0.02, 0, 0);
  mesh(cylGeo(0.055, 0.075, 0.18, 14).rotateZ(-Math.PI / 2), M.wood, nb, 1.69, 0, 0); mesh(new THREE.SphereGeometry(0.055, 12, 8), M.wood, nb, 1.78, 0, 0); // a plain round end
  mesh(new THREE.ConeGeometry(0.13, 0.75, 4).rotateZ(Math.PI / 2), steel, nb, -1.95, 0, 0);
  const pale = std('#9d9482', { roughness: 1 });
  for (let k = 0; k < 3; k++) { const s = new THREE.Shape(); s.moveTo(1.2, 0.06); s.lineTo(1.3, 0.36); s.quadraticCurveTo(0.7, 0.36, 0.2, 0.06); s.closePath(); mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), k ? pale : M.clothRed, nb).rotation.x = (k * 2 * Math.PI) / 3; }
  // a common arrow beside it, to compare: the same feathers, a red fork for the string
  const nn = group(nk), nf = nb.clone(); nf.children[1].visible = nf.children[2].visible = false; nn.add(nf);
  mesh(cylGeo(0.09, 0.09, 0.12, 14).rotateZ(Math.PI / 2), M.clothRed, nn, -0.07, 0, 0); for (const y of [-1, 1]) mesh(boxGeo(0.24, 0.05, 0.13), M.clothRed, nn, 0.1, y * 0.065, 0);

  // ---- in flight: we ride beside the whistle, the wood runs past
  const air = new THREE.Group(), belt = [0, 1].map(() => { const g = wood(M, { r: 30, tufts: 0, key: 'belt', trees: Array.from({ length: 34 }, (_, i) => [i * 4.7 - 80 + 3 * rand01('belt', i), -20 - 26 * rand01('belt', i, 'z'), 7 + 5 * rand01('belt', i, 'h'), i % 3 ? 'oak' : 'fir']) }); air.add(g); return g; });
  belt[1].children[0].visible = false; // one ground is enough
  const wh = group(air), wa = whistlehead(steel, bone, wh);
  shaft(M, wa, 4.6); wa.rotation.z = -Math.PI / 2;
  for (let k = 0; k < 3; k++) { const s = new THREE.Shape(); s.moveTo(-4.4, 0.1); s.lineTo(-4.55, 0.62); s.quadraticCurveTo(-3.6, 0.62, -2.9, 0.1); s.closePath(); mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), k ? M.clothIvory : M.clothRed, wh).rotation.x = (k * 2 * Math.PI) / 3; }
  const AY = 6.6, wind = streams(air, { lanes: 9, n: 4, len: 0.14, width: 0.055, color: '#ffffff', opacity: 0.8, path: (k, l) => { const x = 4 - 8 * k, d = l - 4, near = Math.exp(-(((x + 0.1) / 0.7) ** 2)), wake = clamp01((-0.75 - x) / 0.8); return [x, AY + d * 0.16 + Math.sign(d || 1) * 0.42 * near * (Math.abs(d) < 3 ? 1 : 0.4) + wake * 0.09 * Math.sin(x * 4.5 + l * 2.2), 0.62]; } });
  const cry = Array.from({ length: 6 }, () => { const m = mesh(new THREE.TorusGeometry(1, 0.035, 8, 44), new THREE.MeshBasicMaterial({ color: '#ffd35a', transparent: true, depthWrite: false }), air); m.castShadow = false; return m; });

  // ---- the fletcher's shop: arrows in barrels and on the wall, a goose who has not forgiven
  const shop = workshop(M, { dress(b, Z) {
    b.add('wood', cylGeo(0.24, 0.2, 0.6, 14), -1.3, 0.3, Z + 0.4);
    for (let i = 0; i < 9; i++) { const x = -1.3 + 0.14 * Math.cos(i * 2.4), z = Z + 0.4 + 0.14 * Math.sin(i * 2.4); b.add('wood', cylGeo(0.012, 0.012, 1.0, 6), x, 0.75, z, 0, 0.04 * Math.sin(i), 0.04 * Math.cos(i)); b.add(i % 2 ? 'clothRed' : 'clothIvory', boxGeo(0.055, 0.17, 0.055), x, 1.17, z, i); }
    for (let i = 0; i < 4; i++) { b.add('wood', cylGeo(0.013, 0.013, 1.1, 6).rotateZ(Math.PI / 2), -0.75, 1.75 + i * 0.16, Z + 0.06); b.add('iron', boxGeo(0.09, 0.05, 0.02), -0.17, 1.75 + i * 0.16, Z + 0.06); b.add('hay', boxGeo(0.16, 0.06, 0.03), -1.22, 1.75 + i * 0.16, Z + 0.06); }
  } });
  const P = makeTeller(M, teller);
  shop.g.add(P.root);
  const mini = (feathers) => { const g = group(shop.g), a = arrow(M, steel, g, { feathers }); a.scale.setScalar(0.24); return g; };
  const hA = mini(true), hB = mini(true), wide = broadhead(steel, dark, hB); wide.scale.setScalar(0.055); wide.rotation.z = -Math.PI / 2; wide.position.x = 0.37;
  for (let i = 0; i < 4; i++) { const a = mini(true); a.position.set(-0.45, shop.counter + 0.02, 0.62 + i * 0.05); a.rotation.y = 0.06 * (i - 1.5); }
  const plume = group(shop.g, 0.55, shop.counter + 0.01, 0.72);
  for (let i = 0; i < 6; i++) { const f = mesh(new THREE.SphereGeometry(0.1, 10, 6).scale(1, 0.08, 0.24), M.clothIvory, plume, 0.05 * (i % 3), 0.012 * i, 0.04 * (i % 2)); f.rotation.y = i * 1.3; }
  const tag = () => shop.g.localToWorld(V(-0.05, 2.12, 0));
  const hold = (a, side, tilt = 0) => { P.root.updateWorldMatrix(true, true); shop.g.worldToLocal(P[side].hand.getWorldPosition(a.position)); a.position.z += 0.05; a.rotation.set(0, 0, Math.PI / 2 + tilt); };
  const near = move(V(0.35, 1.55, 4.3), V(0, 1.12, 0), V(0.12, 1.5, 3.75), V(0, 1.12, 0), 40);

  return {
    ask: { flash: { of: 'mail', at: () => 0.42, before: 0.7 } },
    teller: {
      group: shop.g, radius: 4, name: tag, cam: near,
      update(t, u) {
        const a = ramp(u, 0.02, 0.2), b = ramp(u, 0.25, 0.45);
        talk(P, t, { r: V(lerp(0.38, 0.42, a), lerp(1.46, 1.54, a), 0.46), l: V(-lerp(0.38, 0.42, b), lerp(1.46, 1.54, b), 0.46) });
        hA.visible = hB.visible = true;
        hold(hA, 'r', -0.1); hold(hB, 'l', 0.1);
      },
    },
    broad: {
      group: table.g, radius: 8, cam: move(V(1.6, 4.0, 9.6), V(0, 2.7, 0), V(0.5, 3.0, 8.3), V(0, 2.45, 0)),
      update(t, u, line, d) { // shown, turned over, down into the straw; then three pulls: the barbs catch under the straw, and the whole bale comes up with them
        show('broad', t);
        const over = ramp(u, 0.36, 0.48), down = span(u, 0.52, 0.565), pull = [0.74, 0.82, 0.9].reduce((a, x, i) => a + (0.36 + 0.14 * i) * during(u, x, x + 0.055, 0.025), 0), lift = Math.max(0, pull - 0.1), a = Math.PI * over;
        const c = V(0, lerp(lerp(2.9, 4.1, over), 1.5, down * down) + pull, 0); // the middle of the head
        b1.rotation.set(0, (0.5 * Math.sin(t * 1.1) - 0.1) * (1 - over), a); b1.position.copy(c).sub(V(0, 1.3, 0).applyAxisAngle(V(0, 0, 1), a));
        bale.position.set(5.5 * (1 - ramp(u, 0.34, 0.48)), lift, 0); bale.rotation.z = 0.12 * lift * Math.sin(t * 9);
        chaff.at((u - 0.56) * d);
      },
      notes: [note('Sharp edges', V(0.55, 3.5, 0.1), 0.18, 0.36), note('Barbs hold it in', () => V(0.85, 2.3 + b1.position.y - 2.8, 0.1), 0.7, 1, { kind: 'bad' })],
      hits: () => [[0.56, 'straw'], [0.8, 'thud'], [0.88, 'thud'], [0.96, 'thud']],
    },
    mail: {
      group: table.g, radius: 8, cam: move(V(3.6, 4.2, 8.6), V(-0.1, 2.6, 0.4), V(2.7, 3.5, 6.1), V(0, 2.6, 0)),
      update(t, u, line, d) {
        show('mail', t);
        const at = 0.42, go = u < at ? lerp(6.5, 3.0, Math.pow(span(u, 0, at), 1)) : 3.0 - 1.5 * ramp(u, at, 0.72); // the foot of the head; the point is 2.9 before it
        ma.position.set(HX, HY, go);
        ma.rotation.y = 0;
        const push = u < at ? 0 : ramp(u, at, 0.55), open = ramp(u, at + 0.08, at + 0.2), shiver = Math.max(0, 1 - span(u, at, at + 0.3));
        rings.forEach((o, i) => {
          const dx = o.x - HX, dy = o.y - HY, r = Math.hypot(dx, dy), near = Math.exp(-r * r * 1.3), first = o.r === hit[1] && o.c === hit[0];
          q.setFromEuler(new THREE.Euler(0, o.r % 2 ? 0.45 : -0.45, 0));
          im.setMatrixAt(i, m4.compose(V(o.x + (r ? (dx / r) * 0.07 * near * open : 0), o.y + (r ? (dy / r) * 0.07 * near * open : 0), -0.42 * near * push + 0.03 * shiver * push * Math.sin(t * 40 + i)), q, first && open > 0 ? V(0, 0, 0) : one));
        });
        im.instanceMatrix.needsUpdate = true;
        broken.visible = open > 0;
        broken.position.set(HX + 0.1 * open, HY - 0.08 * open, -0.3 + 0.25 * open);
        broken.scale.setScalar(1 + 0.35 * open);
        broken.rotation.set(0.5 * open, -0.45, 0.2 * open);
        const a = coat.attributes.position;
        for (let i = 0; i < a.count; i++) { const x = coat0[i * 3], y = coat0[i * 3 + 1], r2 = (x - HX) ** 2 + (y + 2.6 - HY) ** 2; a.setZ(i, 0.05 * Math.cos(x * 7.5) * Math.cos(x * 7.5) - 0.75 * push * Math.exp(-r2 * 2.2)); }
        a.needsUpdate = true; coat.computeVertexNormals();
        sparks.at((u - at - 0.06) * d);
      },
      notes: [note('The ring bursts', V(HX + 0.3, HY + 0.35, 0.2), 0.62, 1)],
      hits: () => [[0.44, 'chisel']],
    },
    plate: {
      group: table.g, radius: 8, cam: move(V(0.6, 3.9, 10.2), V(0.1, 2.6, 0), V(1.0, 3.6, 9.2), V(0.35, 2.65, 0)),
      update(t, u, line, d) {
        show('plate', t);
        const at = 0.4, off = span(u, at, 1), foot = pa.children[0];
        // from the left, aslant, until the point touches; then it runs on along the steel, past the side, and flies on the way it came
        const run = span(off, 0, 0.32), dir = GO.clone().add(V(0, 0.12 * ramp(off, 0.05, 0.5), 0)).normalize();
        const tip = u < at ? skid.getPointAt(0).addScaledVector(dir, -6 * (1 - span(u, 0, at))) : skid.getPointAt(run).addScaledVector(dir, 16 * Math.pow(Math.max(0, off - 0.32), 1.15)).add(V(0, 0, 0.7 * ramp(off, 0.2, 0.5))); /* thrown a little off the steel */
        pa.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
        pa.position.copy(tip).addScaledVector(dir, -2.9);
        foot.rotation.y = t * 2 * off;
        chest.rotation.y = -0.07 * Math.exp(-off * 7) * Math.sin(off * 40) * (u > at ? 1 : 0);
        scratch.visible = u > at; scratch.geometry.setDrawRange(0, Math.floor(40 * run) * 30);
        sparks2.at((u - at) * d);
      },
      notes: [note('It slides off', V(0.7, 3.7, 0.6), 0.52, 1)],
      hits: () => [[0.4, 'anvil']],
    },
    string: {
      group: table.g, radius: 8, cam: move(V(1.4, 3.8, 12.4), V(0.1, 2.9, 0), V(0.5, 3.4, 10.4), V(0.2, 2.95, 0)),
      update(t, u, line, d) {
        show('string', t);
        // the heavy head is shown from the first word, turning; then it comes past the wood and through the string, on the word
        const at = line.word('cut'), HIT = 0.55, len = 1.9 * 0.62, k = Math.pow(span(u, at - 0.09, at), 1.5), near = ramp(u, 0, 0.12), x = u < at ? lerp(lerp(-3.4, -1.95, near), HIT - len, k) : HIT - len + 9 * span(u, at, at + 0.3);
        fh.rotation.y = lerp(1.0, 0.25 + 0.5 * Math.sin(t * 1.3), 1 - ramp(u, at - 0.24, at - 0.1));
        fan.position.set(x, 3.25, 0.56);
        const cut = Math.max(0, (u - at) * d);
        BW.pose(cut ? 1 - 0.62 * ease(Math.min(1, cut * 5)) + 0.1 * Math.sin(cut * 22) * Math.exp(-cut * 4) : 1, 0, 0.25, cut, t);
      },
      notes: [note('Wide and heavy', () => fan.position.clone().add(V(0.85, 0.5, 0)), (l) => l.word('heavy') - 0.02, (l) => l.word('up')), note('No string, no bow', V(0.55, 5.6, 0), (l) => l.word('cut') + 0.1, 1, { kind: 'good', free: true })],
      hits: (l) => [[l.word('cut'), 'axe']],
    },
    whistle: {
      group: air, indoor: 0, phase: 0.12, radius: 14, cam: move(V(2.6, 7.4, 12.0), V(-0.4, 6.7, 0), V(1.2, 7.0, 10.4), V(-0.3, 6.7, 0), 44),
      update(t, u) {
        const L = 160, x = (t * 26) % L;
        belt[0].position.x = 80 - x; belt[1].position.x = 80 - x - (x > 80 ? -L : L) * 1;
        wh.position.set(-0.75 + 0.06 * Math.sin(t * 1.4), AY + 0.05 * Math.sin(t * 2.2), 0); wh.rotation.set(t * 2.2, 0, 0.012 * Math.sin(t * 9));
        wind.at(t, 0.8, 1);
        const on = ramp(u, 0.26, 0.4);
        cry.forEach((m, i) => { const k = (i / 6 + t * 0.6) % 1; m.visible = on > 0; m.position.set(0.05, AY, 0); m.scale.setScalar(0.5 + 2.4 * k); m.material.opacity = on * 0.85 * Math.min(1, k * 6) * (1 - k); });
      },
      notes: [note('Holes', () => V(0.25, AY + 0.5, 0.3), 0.08, 0.4), note('Attack!', () => V(0.6, AY + 2.4, 0), 0.68, 1, { kind: 'bad', free: true })],
    },
    fire: {
      group: table.g, radius: 8, cam: move(V(1.5, 5.4, 12.6), V(1.2, 3.1, 0), V(0.1, 4.4, 9.8), V(0.4, 2.5, 0)),
      update(t, u, line, d) { // shown in the air first, its bag and its fuse each on its word; it lands on "lands", the bag goes off on "burns"
        show('fire', t);
        const at = line.word('lands'), go = line.word('burns'), k = Math.pow(span(u, at - 0.05, at), 1.4), back = ramp(u, at - 0.16, at - 0.06), dir = V(-Math.sin(2.3), Math.cos(2.3), 0), rest = V(0.1, 2.25, 0.2).addScaledVector(dir, -2.1);
        const shake = u > at ? 0.04 * Math.exp(-(u - at) * 40) * Math.sin((u - at) * 300) : 0;
        fa.position.copy(rest).addScaledVector(dir, -(1.65 + 0.07 * Math.sin(t * 1.7) + 0.15 * back) * (1 - k)); fa.rotation.z = shake;
        const f = span(u, 0.04, go), lit = u < go, puff = span(u, go, go + 0.03);
        FH.bag.visible = puff < 1; FH.bag.scale.setScalar(1 + 0.5 * puff); flash.at((u - go) * d);
        fa.updateWorldMatrix(true, true);
        spark.visible = lit; spark.position.copy(table.g.worldToLocal(FH.g.localToWorld(FH.fuse(f)))); spark.scale.setScalar(1 + 0.5 * Math.sin(t * 31));
        spl.position.copy(spark.position).add(V(0, 0.2, 0.4)); spl.intensity = lit ? 1.4 + 0.5 * Math.sin(t * 27) : 0;
        const b = ramp(u, go, go + 0.12);
        burn.at(t, b); smoke.at(t, b);
      },
      notes: [note('Bag of powder', () => onHead(V(-0.3, 1.1, 0.3)), (l) => l.word('bag') - 0.01, (l) => l.word('and') - 0.01), note('Slow fuse', () => spark.position.clone().add(V(-0.05, 0.22, 0)), (l) => l.word('slow') - 0.01, (l) => l.word('lands') - 0.05)],
      hits: (l) => [[l.word('lands'), 'thud'], [l.word('burns'), 'splash']],
    },
    reveal: { // the row of the riddle again, with its numbers: number 4 comes out of it, and stays
      group: table.g, radius: 9, cam: move(V(0.4, 3.6, 15.6), V(0, 2.75, 0), V(0.4, 3.3, 12.0), V(0.3, 2.9, 0)),
      update(t, u, line) { show('guess', t); const k = ramp(u, line.word('this') - 0.04, line.word('this') + 0.07); row.forEach((g, i) => { const it = i === ODD; g.rotation.y = 0.35 * Math.sin(t * 1.3 + i * 0.4) * (it ? 1 - k : 1) + (it ? 2 * Math.PI * k : 0); g.position.set((i - 2.5) * 0.9 - (i ? 0 : 0.1), 3.35 + (it ? 0.35 : -1.1) * k, it ? 1.4 * k : -0.6 * k); }); },
      notes: [...row.map((g, i) => note(String(i + 1), V((i - 2.5) * 0.9 - (i ? 0 : 0.1), 5.15, 0), 0, (l) => l.word('this') - 0.04, { free: true })), note('It was number 4', V(0.4, 5.7, 1.4), (l) => l.word('this') + 0.02, 1, { kind: 'good', free: true })],
      hits: (l) => [[l.word('this'), 'chisel']],
    },
    nock: {
      group: table.g, radius: 8, cam(u) { const l = this.line; return u < l(1) ? move(V(1.0, 3.5, 9.4), V(0.1, 3.0, 0), V(0.3, 3.4, 10.2), V(0, 3.0, 0))(u / l(1)) : move(V(-3.4, 3.7, 10.2), V(-0.1, 2.7, 0), V(-2.6, 3.4, 9.6), V(0, 2.5, 0))((u - l(1)) / (1 - l(1))); },
      update(t, u, line) {
        show('nock', t); NB.g.visible = u < line(1); EB.g.visible = !NB.g.visible;
        const b = line(1), mine = u < b, X = -0.45, ri = line.word('ring'), sl = line.word('slips');
        if (mine) { // the pointed tail goes into the ring; drawn, and gone
          const inn = ramp(u, ri - 0.12, ri), draw = ramp(u, ri + 0.03, b - 0.09), shot = span(u, b - 0.06, b - 0.01), px = X + 1.15 * draw * (1 - (shot > 0 ? 1 : 0)) + (shot > 0 ? 0.12 * Math.sin(u * 260) * (1 - shot) : 0);
          NB.pose(1 + 0.22 * draw * (shot > 0 ? 0 : 1), px - X, 0);
          ring.visible = true; ring.position.set(px, 3, 0);
          na.visible = shot < 1; const off = 1 - inn; na.position.set(px + 0.17 + 1.55 * off - 1.3 * Math.sin(Math.PI * inn) - 9 * shot, 3 + (0.05 * Math.sin(t * 2) - 0.45) * off, 4.2 * off); na.rotation.z = 0; // its tail first near us, then into the ring
          nn.visible = off > 0.02; nn.position.set(px + 1.72 - 6 * ramp(u, ri - 0.14, ri - 0.03), 3.5 + 0.05 * Math.sin(t * 2 + 1), 4.2);
        } else { // on their string there is no ring: the tail slips off it, and the arrow falls
          const inn = ramp(u, b + 0.02, sl - 0.06), slip = ramp(u, sl, sl + 0.05), fall = span(u, sl + 0.04, sl + 0.12);
          EB.pose(1, 0.08 * inn * (1 - slip), 0);
          ring.visible = nn.visible = false; na.visible = true;
          na.position.set(X + 0.02 - 1.1 * (1 - inn) + 0.5 * slip, lerp(3, 0.12, fall * fall), 0.24 * slip + 0.5 * fall); na.rotation.z = -0.35 * slip * (1 - ease(fall * fall));
        }
      },
      notes: [note('Other arrows: a notch', () => nn.position.clone().add(V(0.05, 0.12, 0.1)), 0.02, (l) => l.word('ring') - 0.14), note('No notch', () => na.position.clone().add(V(0.05, 0.12, 0.1)), (l) => l.word('no'), (l) => l.word('ring') - 0.12), note('A ring on my string', () => ring.position.clone().add(V(0, 0.15, 0.1)), (l) => l.word('ring') - 0.02, (l) => l(1) - 0.05), note('Their string: no ring', V(-0.4, 3.4, 0.1), (l) => l.word('slips'), 1, { kind: 'bad' })],
      hits: (line) => [[line(1) - 0.06, 'axe'], [line.word('slips') + 0.12, 'thud']],
    },
    guess: {
      group: table.g, radius: 9, cam: move(V(0.4, 3.6, 15.6), V(0, 2.75, 0), V(0, 3.0, 14.4), V(0, 2.6, 0)),
      update(t) { show('guess', t); row.forEach((g, i) => { g.rotation.y = 0.35 * Math.sin(t * 1.3 + i * 0.4); g.position.set((i - 2.5) * 0.9 - (i ? 0 : 0.1), 3.35 + 0.04 * Math.sin(t * 2 + i), 0); }); },
      notes: row.map((g, i) => note(String(i + 1), V(g.position.x, 5.15, 0), 0.05 + 0.06 * i, 1, { free: true })),
      hits: () => row.map((_, i) => [0.05 + 0.06 * i, 'chisel']),
    },
    joke: {
      group: shop.g, radius: 4, name: tag, cam: move(V(0.25, 1.55, 4.1), V(0, 1.12, 0), V(0.3, 1.5, 3.6), V(0.05, 1.14, 0), 40),
      update(t, u) {
        // thrown by hand it goes nowhere; the goose looks after it
        const wind = ramp(u, 0.06, 0.24), go = ramp(u, 0.26, 0.34), k = span(u, 0.31, 0.47), hop = span(u, 0.47, 0.57), shrug = ramp(u, 0.56, 0.7);
        P.root.position.set(0, 0, 0);
        talk(P, t, { r: V(lerp(0.36, 0.42, wind), lerp(lerp(1.1, 1.62, wind), 1.3, go), lerp(lerp(0.44, 0.02, wind), 0.52, go) - 0.06 * shrug), l: V(-0.4 - 0.08 * shrug, lerp(1.0, 1.28, shrug), 0.42), turn: 0.25 * (wind - go) });
        hA.visible = true; hB.visible = false;
        if (k <= 0) { hold(hA, 'r', 0); hA.rotation.set(0, -0.55, 0.22); }
        else { hA.position.set(lerp(0.42, 0.46, k), lerp(1.36, shop.counter + 0.02, k * k) + 0.16 * Math.sin(Math.PI * k) + 0.05 * Math.sin(Math.PI * hop), lerp(0.6, 0.82, k)); hA.rotation.set(0, lerp(-0.55, -0.35, k), lerp(0.22, 0, k) - 0.55 * Math.sin(Math.PI * k) * k + 0.08 * Math.sin(Math.PI * hop)); /* its nose drops at once, it flops on the table and hops */ }
      },
      hits: () => [[0.47, 'chisel']],
    },
    end: {
      group: shop.g, radius: 4, name: null, cam: near,
      update(t) {
        P.root.position.set(0, 0, 0);
        talk(P, t, { r: V(0.46 + 0.07 * Math.sin(t * 8), 1.62, 0.22) });
        hA.visible = true; hB.visible = false; hA.position.set(0.46, shop.counter + 0.02, 0.82); hA.rotation.set(0, -0.35, 0); // where it fell
      },
    },
  };
}
