// The timed events' shots (owner 2026-12-19, src/sim/happenings.js): a merchant caravan passing on the road, traders from far away.
// Each is a set on the empty country, as the zones are (zoneKit.js), and must be told from the other at a glance: the caravan by its
// three covered wagons in a row on the road, the traders by their awning, their carpets and their camels. One villager buys, the
// others look on; who sells has no name. The bandits' camp and its end: banditcamp.js.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { wagon } from '../caravan.js';
import { camelModel } from '../camel.js';
import { awningTexture, carpetTexture, silkTexture } from '../textures.js';
import { nod } from '../work.js';
import { site, view, smooth, lerp, tufts, meadow, woods, edge, rocks, mountains, plume, mist } from './zoneKit.js';
import { V, TAU, bump, held, stand, kneel, hold, hand, folded, company, extra, wear, shot, route, road, barrel, bale, jar, coinMat, chest, mule, campfire } from './happeningKit.js';
import { buildCamp, buildRaid } from './banditcamp.js';
import { softCloud } from './soft.js';

const GRASS = ['#5f7f38', '#6f9040', '#4f6f30', '#86984a'], LEAVES = ['#3f6b2a', '#4c7a31', '#5b8a36', '#355d28'];
const PASS_CUT = 0.34; // the caravan: how long it is seen rolling in
const CALL = 'Comment !trade\n3 days only';
const skins = ['#c98f66', '#a56c44', '#d9a67c', '#8a5636']; // (the traders' faces: each his own)


/** Two people over a bargain, face to face: the coin goes from B's hand to S's, then the thing from S's to B's. At `m`, between them. */
function bargain(S, B, T, m, coin, thing, u, { give = 0.3, take = 0.52, cloth = false } = {}) {
  const gap = 0.56;
  stand(S, B, m.x - gap, m.z, Math.PI / 2, { bend: 0.07 });
  stand(S, T, m.x + gap, m.z, -Math.PI / 2, { bend: 0.07 });
  const y = S.ground(m.x, m.z), at = (x, h, z) => V(m.x + x, y + h, m.z + z);
  // near the camera the coin, behind it the thing (B's near hand is his 'r' at +x of his own frame: toward -z is the far one)
  const pay = smooth(give - 0.12, give, u), paid = u > give, got = u > take, look = smooth(take + 0.02, take + 0.12, u);
  const cB = at(-0.3, 1.02, 0.2).lerp(at(0, 1.3, 0.2), pay * (1 - smooth(give + 0.02, give + 0.1, u)));
  const cT = at(0.3, 1.08, 0.2).lerp(at(0, 1.3, 0.2), pay * (1 - smooth(give + 0.02, give + 0.1, u)));
  const hand2 = bump(take - 0.06, take + 0.01, u, 0.08);
  const tT = (cloth ? at(0.1, 1.5, -0.14) : at(0.26, 1.42, -0.16)).lerp(at(0, 1.3, -0.12), hand2), tB = (cloth ? at(-0.1, 1.46, -0.14) : at(-0.28, 1.05, -0.16)).lerp(at(0, 1.3, -0.12), hand2).lerp(at(cloth ? -0.1 : -0.14, 1.52, -0.12), look);
  const near = (P) => (Math.sign(Math.cos(P.root.rotation.y - Math.PI / 2)) > 0 ? 'l' : 'r'); // (whose near side is which hand)
  const far = (P) => (near(P) === 'l' ? 'r' : 'l');
  hold(S, B, near(B), cB); hold(S, T, near(T), cT); hold(S, T, far(T), got ? tT.lerp(at(0.3, 0.95, -0.16), look) : tT); hold(S, B, far(B), tB);
  coin.position.copy(paid ? cT : cB).add(V(0, 0.09, 0)); coin.rotation.set(Math.PI / 2, 0, 0.5 * Math.sin(u * 20));
  thing.position.copy(got ? tB : tT).add(cloth ? V(0, -0.04, 0.1) : V(0, 0.07, 0)); thing.rotation.y = cloth ? 0.12 * Math.sin(u * 9) : u * 5; // (a cloth hangs before the arm that holds it, its face to the picture)
  nod(B, got ? -0.05 : 0.18); nod(T, 0.12 + 0.1 * Math.sin(u * 22) * bump(give + 0.04, take - 0.1, u));
}
const coinOf = (S) => held(S.mesh(cylGeo(0.085, 0.085, 0.025, 18), coinMat(S)));
/** A little painted jug. */
function jug(S, color) {
  const g = new THREE.Group(), glaze = S.mat(S.tone(color, { roughness: 0.3 })), gold = S.mat('gold');
  wear(g, new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.12, 0.08], [0.13, 0.15], [0.06, 0.25], [0.055, 0.31], [0.085, 0.35]].map((q) => new THREE.Vector2(...q)), 16), glaze);
  wear(g, new THREE.TorusGeometry(0.131, 0.014, 6, 20).rotateX(Math.PI / 2).translate(0, 0.13, 0), gold);
  wear(g, new THREE.TorusGeometry(0.08, 0.018, 6, 14).translate(0.1, 0.22, 0), gold);
  S.group.add(g);
  return held(g);
}

// ------------------------------------------------------------------ the merchant caravan
const FELT = ['#5a3d28', '#39505c', '#6a2f2f', '#4d5a33'];
/** A merchant of the road: a cloak over the shoulders, a broad felt hat. */
function pedlar(S, i, color) {
  const P = extra(S, color), felt = S.mat(S.tone(FELT[i % FELT.length])), cloak = S.mat(S.tone(FELT[(i + 1) % FELT.length], { side: THREE.DoubleSide }));
  for (const c of P.hat.children) c.visible = false;
  wear(P.hat, cylGeo(0.36, 0.36, 0.03, 20).translate(0, 1.15, 0), felt); wear(P.hat, new THREE.SphereGeometry(0.19, 14, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.95, 1).translate(0, 1.15, 0), felt);
  wear(P.hat, new THREE.ConeGeometry(0.03, 0.3, 5).rotateZ(-0.5).rotateX(-0.4).translate(0.2, 1.33, -0.04), S.mat(S.tone('#e8ddc0')));
  wear(P.body, new THREE.CylinderGeometry(0.22, 0.37, 0.7, 16, 1, true, Math.PI * 0.62, Math.PI * 0.76).translate(0, 0.45, -0.03), cloak);
  return P;
}

function passing(args) {
  const S = site(args, { phase: 0.14, sun: 66, fog: 0.0045, rise: (x, z) => 3 * smooth(-30, -80, z) + 1.1 * smooth(0.8, -4.5, z) });
  const WAY = [[26, 3], [12, -2.2], [4, -4.6], [-4, -9.8], [-13, -18], [-30, -38], [-46, -70]], off = road(S, WAY);
  // the wagons, one behind the other on the road, their covers against the sky
  const covers = ['#c8372d', '#2f64a8', '#e0a526'];
  // (the critic, 2026-12-24: a huddle and no road) they roll in first, behind their oxen, and halt where they are seen after
  const way = new THREE.CatmullRomCurve3(WAY.map(([x, z]) => V(x, 0, z))), LONG = way.getLength(), spot = V(0, 0, 0), ahead = V(0, 0, 0);
  const wagons = [[2.5, -4.2, 1.2, 1.3], [-3.2, -9.5, 0.96, 1.3], [-9.0, -14.6, 0.86, 1.3]].map(([x, z, ry, s], k) => {
    const W = wagon(S.M, S.seed + 7, k, covers[k]); W.g.scale.setScalar(s); S.group.add(W.g); W.g.traverse((o) => { o.userData.soft = true; });
    let rest = 0, best = Infinity; for (let i = 0; i <= 300; i++) { const d = way.getPointAt(i / 300).distanceTo(V(x, 0, z)); if (d < best) { best = d; rest = (i / 300) * LONG; } }
    return { ...W, x, z, ry, s, rest };
  });
  const roll = (left, t) => wagons.forEach((W, k) => { // `left`: metres still to go
    const q = Math.min(0.999, (W.rest + left) / LONG), h = Math.min(1, left / 2), rock = 0.02 * Math.sin(t * 9 + k * 2) * h;
    way.getPointAt(q, spot); way.getTangentAt(q, ahead); const yaw = Math.atan2(-ahead.x, -ahead.z), x = lerp(W.x, spot.x, h), z = lerp(W.z, spot.z, h);
    W.g.position.set(x, S.ground(x, z), z); W.g.rotation.set(rock, W.ry + Math.atan2(Math.sin(yaw - W.ry), Math.cos(yaw - W.ry)) * h, rock * 1.3);
    for (const w of W.wheels) w.rotation.x = -left / (0.6 * W.s); W.legs.forEach((l, i) => { l.rotation.x = 0.42 * h * Math.sin(left * 2.6 + i * Math.PI * (i % 2 ? 1 : 0.5) + k); });
  });
  // what they have taken down: bales, barrels, crates; a trestle with the small things
  barrel(S, 3.0, 0.5, 0.33); barrel(S, 3.35, -0.35, 0.36); barrel(S, 2.55, -0.45, 0.3);
  bale(S, -2.75, -0.6, 0.35, '#b98a4a'); bale(S, -2.55, -1.5, -0.2, '#7d97b0'); bale(S, -2.7, -1.0, 0.15, '#c8b07c', undefined, 0.58);
  chest(S, -3.4, 0.6, 0.6, { s: 0.85 });
  const tx = 0.15, tz = 1.35, y = S.ground(tx, tz), H = S.frame(tx, y, tz, 0);
  H('wood', boxGeo(2.1, 0.07, 0.7), 0, 0.86, 0); H(S.tone('#9b2f35'), boxGeo(2.14, 0.3, 0.02), 0, 0.74, 0.36); H(S.tone('#9b2f35'), boxGeo(2.14, 0.02, 0.74), 0, 0.905, 0);
  for (const a of [-0.85, 0.85]) for (const s of [-1, 1]) H('woodDark', boxGeo(0.07, 0.92, 0.07), a, 0.42, s * 0.2, 0, s * -0.22);
  for (const [x, z, s, c] of [[-0.85, 0.05, 0.1, '#2f64a8'], [-0.58, -0.1, 0.12, '#d98e2b'], [0.55, 0.05, 0.1, '#3f8a5a'], [0.85, -0.08, 0.13, '#b8452c']]) jar(S, S.tone(c, { roughness: 0.35 }), tx + x, tz + z, s, 0.91);
  H(S.tone('#d9c089'), boxGeo(0.34, 0.16, 0.24), -0.1, 1.0, -0.12, 0.2); H('gold', cylGeo(0.12, 0.07, 0.1, 14), 0.22, 0.97, 0.05);
  // the fire on the verge, the mules at the grass
  campfire(S, -4.3, -4.4, { pot: 'hung', power: 5 });
  plume(S, V(-4.3, S.ground(-4.3, -4.4) + 1.2, -4.4), { h: 6, size: 1.0, wind: 2.4, a: 0.4 });
  mule(S, 5.6, -9.2, -1.9, { eats: true, k: 1 }); mule(S, 3.4, -11.6, -2.2, { color: '#5d5045', k: 2.4 });
  mule(S, -6.9, -6.4, 1.9, { color: '#8d7c69', bare: true, eats: true, k: 4 });
  mountains(S, [{ x: -60, z: -120, r: 54, h: 17 }, { x: 24, z: -128, r: 60, h: 21 }, { x: 96, z: -104, r: 50, h: 16 }], { rock: ['#5c7a4a', '#6b8a55'], rough: 0.3 });
  woods(S, 'broad', [{ x: 8.6, z: -19, s: 1.25 }, { x: 12, z: -24, s: 1.5 }, { x: -15.5, z: -28, s: 1.2 }, ...edge(S, 'caravan', 46, 34, 92, -12, (x, z) => off(x, z) > 5)], LEAVES);
  tufts(S, 1700, (i) => { const p = meadow(S, 'verge', 8, -26)(i); return off(...p) > 1.5 ? p : null; }, { colors: GRASS });
  rocks(S, [[-3.6, 3.2, 0.26], [3.9, 2.4, 0.3]]);

  const { people, labels } = company(S, args.story, 4, { ups: [2.24, 2.5] }), seller = pedlar(S, 0, '#a8552b'), cook = pedlar(S, 1, '#4f7396'), porter = pedlar(S, 2, '#7a5a86');
  const coin = coinOf(S), thing = jug(S, '#2f6fc0'), deal = { x: -0.1, z: 3.1 };
  const pack = held(S.mesh(new THREE.CapsuleGeometry(0.24, 0.42, 5, 12).rotateZ(Math.PI / 2), S.tone('#c9b07a')));
  // the roll of silk, let fall over the trestle's back for all to see; dust behind the wheels
  const silk = new THREE.PlaneGeometry(1.9, 1, 24, 20), sq = silk.attributes.position, sp = sq.array.slice(), cloth = S.mesh(silk, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, side: THREE.DoubleSide, map: typeof document === 'undefined' ? null : silkTexture(['#c0265a', '#8a1540', '#ffd35a', '#fff0c0']) })); held(cloth);
  const dust = softCloud(S.group, 30, '#cdb58c', 0.5), CUT = PASS_CUT, at3 = V(0, 0, 0);
  const fruit = [0, 1, 2].map(() => held(S.mesh(new THREE.SphereGeometry(0.11, 16, 12), S.tone('#e8871e'))));
  S.onFrame((t, u) => {
    const left = 11 * (1 - smooth(0, 1, Math.min(1, u / (CUT * 1.04)))) , v2 = Math.max(0, (u - CUT) / (1 - CUT)); roll(left, t);
    for (let i = 0; i < 30; i++) { const W = wagons[i % 3], w = (t * 0.9 + i / 30) % 1, side = i % 2 ? 1 : -1; dust.put(i, V(side * 0.9, 0.15 + 0.7 * w, -1.4 - 1.6 * w).applyQuaternion(W.g.quaternion).add(W.g.position), 0.25 + 0.6 * w, Math.min(1, left / 2) * (1 - w)); } dust.end();
    bargain(S, people[0], seller, deal, coin, thing, 0.12 + 0.88 * v2);
    const [, a, b, c] = people;
    stand(S, a, -1.45, 2.15, 1.15, { bend: 0.1 + 0.04 * Math.sin(t * 1.3) }); folded(a); nod(a, 0.1);
    // one tries the oranges: three in the air, eyes on them; the fourth looks on from the wagon (the critic, 2026-12-24: a huddle that never changes)
    const jug3 = smooth(0.5, 0.56, v2), w9 = Math.sin(t * 11); stand(S, b, 1.5, 2.3, lerp(-0.95, -0.1, jug3), { bend: -0.06 * jug3 });
    if (jug3 > 0.5) { hand(b, 'r', 0.3, 1.1 + 0.09 * w9, 0.42); hand(b, 'l', -0.3, 1.1 - 0.09 * w9, 0.42); nod(b, -0.28); } else { hand(b, 'l', -0.1, 1.28, 0.62, smooth(0.12, 0.2, u)); hand(b, 'r', 0.36, 0.82, 0.08); nod(b, 0.14); }
    b.root.updateWorldMatrix(true, false); fruit.forEach((m, i) => { m.visible = jug3 > 0.5; const q = (t * 0.95 + i / 3) % 1, up = q < 0.8, k = up ? q / 0.8 : (q - 0.8) / 0.2; at3.set(up ? lerp(0.3, -0.3, k) : lerp(-0.3, 0.3, k), up ? 1.2 + 3.4 * k * (1 - k) : 1.2, 0.46); m.position.copy(S.group.worldToLocal(b.root.localToWorld(at3))); });
    stand(S, c, 0.95, 0.35, -0.5, { bend: 0.05 }); hand(c, 'r', 0.4, 1.8 + 0.1 * Math.sin(t * 8), 0.2, v2 > 0.3 ? 1 : 0); nod(c, -0.04);
    if (people[4]) stand(S, people[4], -2.6, 0.9, 0.7);
    for (const P of [a, b, c]) P.root.visible = u >= CUT; // (on the road first only the merchant, not a customer cut by the edge)
    kneel(S, cook, -3.5, -3.7, -2.3); hand(cook, 'r', 0.12 + 0.06 * Math.sin(t * 3), 1.02, 0.5 + 0.05 * Math.cos(t * 3)); // stirs
    pack.visible = cloth.visible = u >= CUT;
    if (u < CUT) { // he walks by the first ox and hails the viewer
      walkIn.run(porter, u * 9, { bend: 0.03 }); hand(porter, 'r', 0.42, 1.85 + 0.1 * Math.sin(t * 9), 0.2); nod(porter, -0.05);
    } else { // the roll high over his head: it falls open, and he shakes it so that it runs in waves
      const open = smooth(0.1, 0.3, v2), y0 = S.ground(0.1, 0.35), h = y0 + lerp(1.3, 2.1, smooth(0.0, 0.1, v2)), len = 0.12 + 1.1 * open;
      stand(S, porter, 0.1, 0.35, 0, { bend: -0.05 }); const k = 0.05 * Math.sin(t * 7) * open; hold(S, porter, 'r', V(0.62, h + k, 0.62)); hold(S, porter, 'l', V(-0.42, h - k, 0.62));
      pack.position.set(0.1, h - len, 0.72 + 0.1 * open); pack.scale.set(1.5, 0.7 - 0.45 * open, 0.7 - 0.45 * open); pack.rotation.x = open * 9;
      for (let i = 0; i < sq.count; i++) { const a = sp[i * 3], d = 0.5 - sp[i * 3 + 1]; sq.setXYZ(i, 0.1 + a, h - d * len + k * 2 * (a / 0.95) * (1 - d), 0.68 + 0.09 * d * Math.sin(d * 7 - t * 7 + a * 1.5) * open + 0.04 * Math.sin(a * 9) * d); } sq.needsUpdate = true; silk.computeVertexNormals();
      const wow = smooth(0.2, 0.3, v2) * (1 - smooth(0.5, 0.6, v2)); // hands up at the sight of it
      for (const [P, i] of [[a, 0], [b, 1], [c, 2]]) if (P && wow > 0) { hand(P, 'r', 0.3, lerp(1.0, 1.75 + 0.06 * Math.sin(t * 8 + i), wow), 0.35); hand(P, 'l', -0.3, lerp(1.0, 1.75 - 0.06 * Math.sin(t * 8 + i), wow), 0.35); nod(P, -0.15 * wow); }
    }
  });
  const walkIn = route(S, [[-1.2, -4.4], [2.2, -2.6], [6.2, -1.0]], 9 * PASS_CUT * 1.04);
  const roadside = view(S, [9.6, 2.1, 4.6], [9.0, 2.0, 4.2], [-0.8, 1.9, -5.5], [1.6, 1.7, -4.2], 54), deals = view(S, [1.1, 2.2, 9.1], [0.7, 2.1, 8.6], [-0.05, 1.7, -1], [0.0, 1.7, -1], 54);
  return shot(S, S.done(), { cast: people, labels, extras: [seller, cook, porter], banner: CALL, focus: [0, 2, -2], cuts: [PASS_CUT], cam: (u) => (u < PASS_CUT ? roadside(u / PASS_CUT) : deals((u - PASS_CUT) / (1 - PASS_CUT))) });
}

// ------------------------------------------------------------------ the traders from far away
/** A trader: a long robe to the ankles, a sash, a wound headcloth; the beard of the older one. */
function trader(S, i, robe, cloth, sash, beard = null) {
  const P = extra(S, robe), m = S.mat(S.tone(robe, { side: THREE.DoubleSide })), head = S.mat(S.tone(cloth));
  P.head.material = P.head.material.clone(); P.head.material.color.set(skins[i % skins.length]);
  for (const A of [P.l, P.r]) A.elbow.traverse((o) => { if (o.isMesh && o.material === S.M.skin) o.material = P.head.material; });
  for (const c of P.hat.children) c.visible = false;
  wear(P.hat, new THREE.SphereGeometry(0.2, 16, 10, 0, TAU, 0, Math.PI * 0.55).translate(0, 1.11, 0), head);
  for (const [r, y, tilt] of [[0.185, 1.15, 0.16], [0.175, 1.21, -0.14], [0.15, 1.27, 0.1]]) wear(P.hat, new THREE.TorusGeometry(r, 0.055, 8, 22).rotateX(Math.PI / 2 + tilt).rotateZ(tilt * 0.7).translate(0, y, 0), head);
  wear(P.hat, new THREE.CylinderGeometry(0.1, 0.16, 0.36, 10, 1, true, Math.PI * 0.7, Math.PI * 0.6).translate(0, 0.96, -0.08), S.mat(S.tone(cloth, { side: THREE.DoubleSide }))); // its end, down the neck
  P.skirt = wear(P.body, cylGeo(0.26, 0.4, 0.62, 18, 4, true).translate(0, -0.2, 0), m);
  wear(P.body, new THREE.TorusGeometry(0.235, 0.05, 8, 22).rotateX(Math.PI / 2).scale(1, 1.2, 1).translate(0, 0.42, 0), S.mat(S.tone(sash)));
  if (beard) wear(P.hat, new THREE.SphereGeometry(0.12, 12, 8).scale(0.95, 1.15, 0.7).translate(0, 0.93, 0.1), S.mat(S.tone(beard)));
  return P;
}
/** A carpet lying on the grass, its long side along the frame's z. */
function carpet(S, x, z, ry, w, d, colors, up = 0.03) {
  const g = new THREE.PlaneGeometry(w, d, 8, 12).rotateX(-Math.PI / 2).rotateY(ry).translate(x, 0, z), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, S.ground(p.getX(i), p.getZ(i)) + up + 0.008 * Math.sin(p.getX(i) * 5 + p.getZ(i) * 4));
  g.computeVertexNormals();
  const o = S.mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, map: typeof document === 'undefined' ? null : carpetTexture(colors) }));
  o.name = 'carpet'; o.userData.soft = true; o.castShadow = false;
}
/** A striped cloth on four poles, `h0` high in front and `h1` at the back, hanging between them, its scalloped edge moved by the wind. */
function awning(S, x, z, ry, { w, d, h0, h1, colors, poles = 'wood' }) {
  const y = S.ground(x, z), H = S.frame(x, y, z, ry), g = new THREE.Group(), N = 20;
  g.position.set(x, y, z); g.rotation.y = ry; S.group.add(g);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide, map: typeof document === 'undefined' ? null : awningTexture(...colors) });
  const top = (a, b) => lerp(h1, h0, b) - 0.2 * Math.sin(Math.PI * b) - 0.1 * Math.sin(Math.PI * a) * Math.sin(Math.PI * b) - 0.07 * (1 - Math.cos(TAU * a)) * 0.5;
  const roof = new THREE.PlaneGeometry(w, d, N, 10).rotateX(-Math.PI / 2), q = roof.attributes.position;
  for (let i = 0; i < q.count; i++) q.setY(i, top(q.getX(i) / w + 0.5, q.getZ(i) / d + 0.5));
  roof.computeVertexNormals();
  S.mesh(roof, mat, 0, 0, 0, g);
  const edge = new THREE.PlaneGeometry(w, 0.42, N * 4, 1), p = edge.attributes.position, base = p.array.slice();
  S.mesh(edge, mat, 0, 0, d / 2, g);
  S.onFrame((t) => {
    for (let i = 0; i < p.count; i++) { const X = base[i * 3], a = X / w + 0.5, low = base[i * 3 + 1] < 0; p.setXYZ(i, X, top(a, 1) - (low ? 0.2 + 0.16 * Math.abs(Math.sin(a * Math.PI * 8)) : 0), low ? 0.05 + 0.05 * Math.sin(t * 2.4 + X * 2.2) : 0); }
    p.needsUpdate = true;
  });
  for (const a of [-1, 1]) {
    H(poles, cylGeo(0.05, 0.06, h0 + 0.5, 8), (a * w) / 2, h0 / 2 - 0.1, d / 2); H(poles, cylGeo(0.05, 0.06, h1 + 0.5, 8), (a * w) / 2, h1 / 2 - 0.1, -d / 2);
    H('gold', new THREE.SphereGeometry(0.09, 10, 8), (a * w) / 2, h0 + 0.2, d / 2);
  }
  H(poles, cylGeo(0.035, 0.035, w, 7).rotateZ(Math.PI / 2), 0, h0 - 0.09, d / 2 - 0.05);
}
/** A brass lantern on its chain, (x, y, z) where it hangs from; or standing, on the carpet. */
function lamp(S, x, y, z, s = 1, chain = 0.3) {
  const brass = S.tone('#d9a132', { metalness: 0.75, roughness: 0.28 }), glow = S.tone('#ffcf70', { emissive: '#ffb030', emissiveIntensity: 1.3 }), y0 = y - chain - 0.3 * s;
  if (chain) S.put('iron', cylGeo(0.01, 0.01, chain, 5), x, y - chain / 2, z);
  S.put(brass, new THREE.ConeGeometry(0.12 * s, 0.14 * s, 8), x, y0 + 0.24 * s, z); S.put(glow, cylGeo(0.09 * s, 0.09 * s, 0.17 * s, 8), x, y0 + 0.085 * s, z);
  for (let i = 0; i < 4; i++) S.put(brass, boxGeo(0.018, 0.18 * s, 0.018), x + 0.095 * s * Math.cos(i * 1.571 + 0.4), y0 + 0.085 * s, z + 0.095 * s * Math.sin(i * 1.571 + 0.4));
  S.put(brass, cylGeo(0.12 * s, 0.07 * s, 0.07 * s, 8), x, y0 - 0.03 * s, z);
}
/** A bolt of patterned silk, a length of it unrolled and hanging; held by the roll (the group's origin), its face to +z. */
function silk(S, colors, { w = 0.46, l = 0.86 } = {}) {
  const g = new THREE.PlaneGeometry(w, l, 12, 20).translate(0, -l / 2, 0), p = g.attributes.position, base = p.array.slice(), o = new THREE.Group();
  wear(o, g, new THREE.MeshStandardMaterial({ roughness: 0.42, side: THREE.DoubleSide, map: typeof document === 'undefined' ? null : silkTexture(colors) }));
  wear(o, cylGeo(0.075, 0.075, w, 18).rotateZ(Math.PI / 2).translate(0, 0, -0.075), S.mat(S.tone(colors[0], { roughness: 0.42 })));
  for (const s of [-1, 1]) wear(o, cylGeo(0.078, 0.078, 0.05, 18).rotateZ(Math.PI / 2).translate(s * (w / 2 - 0.024), 0, -0.075), S.mat(S.tone(colors[2], { roughness: 0.42 }))); // the gold borders on the roll
  wear(o, cylGeo(0.024, 0.024, w + 0.12, 8).rotateZ(Math.PI / 2).translate(0, 0, -0.075), S.mat('woodDark'));
  S.group.add(o);
  S.onFrame((t) => {
    for (let i = 0; i < p.count; i++) { const x = base[i * 3], b = -base[i * 3 + 1] / l; p.setZ(i, b * (0.025 * Math.sin(x * 22) + 0.04 * Math.sin(t * 2.1 + b * 4 + x * 3))); }
    p.needsUpdate = true; g.computeVertexNormals();
  });
  return held(o);
}
/** A bowl heaped with spice. */
function spice(S, x, z, color, s = 0.3, up = 0.03) {
  S.on(S.tone('#b5773f'), new THREE.LatheGeometry([[0, 0], [s * 0.5, 0], [s * 0.9, s * 0.3], [s, s * 0.52], [s * 0.9, s * 0.5], [0, s * 0.4]].map((q) => new THREE.Vector2(...q)), 20), x, up, z);
  S.on(S.tone(color), new THREE.ConeGeometry(s * 0.88, s * 0.95, 20), x, up + s * 0.48 + s * 0.46, z);
}

function traders(args) {
  const S = site(args, { phase: 0.3, sun: 68, fog: 0.005, rise: (x, z) => 2.6 * smooth(-34, -80, z) + 1.25 * Math.exp(-(((x + 4.2) / 3.4) ** 2) - ((z + 6.2) / 3.6) ** 2), tint: (c) => c.lerp(new THREE.Color('#8a8a44'), 0.3) });
  const off = road(S, [[30, -10], [12, -12.5], [0, -14], [-14, -18], [-34, -34]]);
  awning(S, 1.9, -4.4, -0.1, { w: 4.6, d: 3.4, h0: 2.5, h1: 3.75, colors: ['#c22f2a', '#f6ead0'] });
  // under it and before it: carpets, spices, rolls of cloth, lanterns
  carpet(S, 1.8, -3.6, 1.5, 3.2, 4.8, ['#8e1f2a', '#1f3f73', '#e7c77e', '#2a1620']);
  carpet(S, 0.35, 5.0, 1.49, 1.75, 3.1, ['#1f5a6b', '#a8302b', '#f0d9a0', '#14262e'], 0.035);
  carpet(S, 2.35, 0.3, -0.16, 1.8, 2.8, ['#b5521f', '#4a1f4f', '#f2d27a', '#2c1420'], 0.04);
  const tilt = S.frame(4.4, S.ground(4.4, -2.6), -2.6, -0.35, -0.12); // one hung on a rack
  for (const s of [-0.85, 0.85]) tilt('wood', cylGeo(0.04, 0.05, 2.3, 7), s, 1.1, 0);
  tilt('wood', cylGeo(0.035, 0.035, 1.9, 7).rotateZ(Math.PI / 2), 0, 2.1, 0);
  const hung = S.mesh(new THREE.PlaneGeometry(1.5, 1.95), new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, map: typeof document === 'undefined' ? null : carpetTexture(['#26437f', '#c08a2a', '#f4e3b2', '#151d3a']) }), 4.4, S.ground(4.4, -2.6) + 1.12, -2.48);
  hung.rotation.set(-0.12, -0.35, 0, 'YXZ');
  [['#e08a17', -0.72, 5.1], ['#b3261c', -0.05, 4.75], ['#e6c21c', 0.2, 5.4], ['#6f7d2a', 0.72, 4.9], ['#7a3b1c', 1.4, 5.15]].forEach(([c, x, z], i) => spice(S, x, z, c, 0.28 + 0.03 * (i % 2), 0.05));
  [['#c22f6a', 0], ['#2f8f9a', 1], ['#e2a52b', 2], ['#5b3a91', 3], ['#f0e2c4', 4], ['#b03a2a', 5]].forEach(([c, i]) => { // the rolls, three and two and one
    const row = i < 3 ? 0 : i < 5 ? 1 : 2, k = i < 3 ? i : i < 5 ? i - 2.5 : 1, r = 0.15;
    S.on(S.tone(c), new THREE.CylinderGeometry(r, r, 1.15, 16).rotateZ(Math.PI / 2), 2.45, 0.05 + r + row * r * 1.73, -0.1 + (k - 1) * r * 2, -0.16);
  });
  lamp(S, 2.0, 0.42 + S.ground(2, 1.2), 1.15, 1.35, 0); lamp(S, 2.6, 0.36 + S.ground(2.6, 1.3), 1.25, 1.1, 0);
  for (const [x, c, s] of [[-0.6, 0.12, 1.5], [0.35, 0.34, 1.7], [1.4, 0.16, 1.5], [2.4, 0.36, 1.7], [3.3, 0.12, 1.5]]) { const X = 1.9 + (x - 1.3) * 0.995 - 0.165, Z = -4.4 + 1.65 + (x - 1.3) * 0.1; lamp(S, X, S.ground(1.9, -4.4) + 2.38, Z, s * 0.9, c); }
  jar(S, 'clay', 3.6, -4.6, 0.36); jar(S, S.tone('#2f5f86', { roughness: 0.4 }), 2.9, -5.0, 0.32);
  // the camels, and the packs taken off them
  const coats = [['#c79a5e', '#6b4a2c'], ['#b58550', '#5a3d25'], ['#d8b681', '#7a5a38']].map(([a, b]) => [S.mat(S.tone(a)), S.mat(S.tone(b))]);
  [[-3.3, -4.9, 0.95, 1.25, '#8e1f2a', '#e7b53c'], [-5.6, -9.4, 1.2, 1.25, '#1f4f7a', '#e8d5a0'], [6.6, -9.2, -0.9, 1.15, '#7a2f6a', '#e7b53c']].forEach(([x, z, ry, s, cloth, trim], i) => {
    const C = camelModel({ coat: coats[i][0], dark: coats[i][1], cloth: S.mat(S.tone(cloth)), trim: S.mat(S.tone(trim)), wood: S.mat('woodDark') });
    C.g.position.set(x, S.ground(x, z) - 0.02, z); C.g.rotation.y = ry; C.g.scale.setScalar(s); S.group.add(C.g);
    S.onFrame((t) => { C.neck.rotation.set(0.05 * Math.sin(t * 0.9 + i * 2), 0.12 * Math.sin(t * 0.6 + i), 0); C.head.rotation.set(0.06 * Math.sin(t * 3.1 + i), 0.15 * Math.sin(t * 0.5 + i * 2), 0.03 * Math.sin(t * 6.2 + i)); C.tail.rotation.z = 0.3 * Math.sin(t * 1.9 + i); });
  });
  
  mountains(S, [{ x: -50, z: -116, r: 50, h: 15 }, { x: 40, z: -124, r: 60, h: 20 }], { rock: ['#8a8a50', '#9a9558'], rough: 0.3 });
  woods(S, 'broad', [{ x: -11, z: -22, s: 1.2 }, { x: 10.5, z: -20, s: 1.2 }, ...edge(S, 'traders', 40, 34, 92, -12, (x, z) => off(x, z) > 5)], LEAVES);
  const bare = [[1.8, -3.6, 2.6], [-0.4, 5, 0.95], [0.35, 5, 0.95], [1.1, 5, 0.95], [2.35, 0.3, 1.7]];
  tufts(S, 1500, (i) => { const p = meadow(S, 'camel', 8, -24)(i); return off(...p) > 1.5 && bare.every(([x, z, r]) => Math.hypot(p[0] - x, p[1] - z) > r) ? p : null; }, { colors: ['#8a9440', '#a09a4c', '#6f8038', '#b3a558'] });
  mist(S, [[-10, 1.2, -44, 40, 7], [18, 1.2, -50, 40, 7]], { color: '#f3dfbd', a: 0.25 });

  const { people, labels } = company(S, args.story, 4, { ups: [2.46, 2.24, 2.5, 2.16] });
  const chief = trader(S, 0, '#1f5f78', '#f3e7cb', '#d99a2b', '#3a2a20'), clerk = trader(S, 1, '#8a2f4a', '#e3b23c', '#2f5f86');
  const coin = coinOf(S), thing = silk(S, ['#7a2483', '#3d1248', '#f2c14a', '#fff0cf']);
  const deal = { x: -0.75, z: 2.6 };
  S.onFrame((t, u) => {
    bargain(S, people[0], chief, deal, coin, thing, u, { cloth: true });
    const [, a, b, c] = people;
    stand(S, a, 0.62, 2.85, -1.5, { bend: 0.1 }); folded(a); nod(a, 0.12);
    stand(S, b, 1.34, 1.7, 2.75); hand(b, 'l', -0.2, 1.3, 0.55, smooth(0.16, 0.26, u)); hand(b, 'r', 0.36, 0.82, 0.06); nod(b, -0.06); // points at the lanterns
    kneel(S, c, 1.8, 4.2, -0.9, { bend: 0.4 }); hand(c, 'l', -0.16, 0.78, 0.6, smooth(0.2, 0.3, u)); hand(c, 'r', 0.3, 0.8, 0.3); nod(c, 0.2); // at the spices
    if (people[4]) stand(S, people[4], -1.7, 3.9, 2.4);
    stand(S, clerk, 0.35, -3.1, 0.15); hand(clerk, 'r', 0.34, 1.75 + 0.1 * Math.sin(t * 6), 0.2, bump(0.3, 0.85, u, 0.08)); hand(clerk, 'l', -0.3, 0.95, 0.3);
  });
  return shot(S, S.done(), { cast: people, labels, extras: [chief, clerk], banner: CALL, focus: [0, 2, -2], cam: view(S, [1.5, 2.9, 11.4], [0.9, 2.85, 10.4], [0.05, 2.35, -2], [0.05, 2.4, -2], 54) });
}

// ------------------------------------------------------------------ which of them
const SHOTS = { passing, traders, camp: buildCamp, raid: buildRaid };
export const buildHappening = (args) => SHOTS[args.story.id === 'banditcamp' ? args.story.step : args.story.id](args);
