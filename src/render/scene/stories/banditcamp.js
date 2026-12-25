// The bandits' camp by the road, one of the timed events (owner 2026-12-19, src/sim/happenings.js): found at dusk, the villagers
// watching it from behind a rise (step 'camp'); then its end (step 'raid'), after some days of comments: taken (`won`: the bandits
// drop everything and run off among the trees, nobody is struck), or found cold and empty. The same clearing for all three.
// The bandits have no name and no face; nobody named is hurt, falls or is one of them.
import * as THREE from 'three';
import { boxGeo, cylGeo } from '../kit.js';
import { nod, toolGeo } from '../work.js';
import { site, view, smooth, lerp, tufts, meadow, woods, edge, rocks, plume, mist } from './zoneKit.js';
import { bareBack, blow, metAt, sparks, stance } from './fight.js';
import { V, TAU, bump, held, stand, kneel, sit, hold, hand, company, extra, wear, shot, route, barrel, bale, chest, coinMat, campfire, bush } from './happeningKit.js';

const DARK = ['#2c4a2c', '#2f4f30', '#264028', '#33502e'];
const FIRE = [-0.2, -6.3], HOARD = [0.1, -3.1]; // (the fire in the middle of the camp, the stolen chests before it)
const OUT = -20; // past it the trees have them

/** A rough tent, open at the front (+z of its own frame): two poles and a ridge, a patched cloth hanging slack; `down`: fallen in on itself. */
function tent(S, x, z, ry, { w = 2.5, l = 3.0, h = 1.9, color = '#8d7a5c', down = false } = {}) {
  const y = S.ground(x, z), g = new THREE.Group(), N = 10, K = 12, pos = [], col = [], idx = [], c = new THREE.Color();
  g.position.set(x, y, z); g.rotation.y = ry; S.group.add(g);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) {
    const a = i / N, s = (j / K) * 2 - 1, k = 1 - Math.abs(s), n = S.r('tent', x, i, j);
    const ridge = h * (1 - 0.09 * Math.sin(Math.PI * a)), top = down ? lerp(0.62, 0.16, a) + 0.22 * Math.sin(a * 9 + x) * Math.sin(s * 4) ** 2 + 0.12 * n : ridge;
    pos.push(s * (w / 2) * (1 + 0.05 * Math.sin(a * 11) * (1 - k)) * (down ? 1.15 : 1), k ** (down ? 0.6 : 1.12) * top - 0.04 * (k === 0) + (down ? 0.02 : 0), (0.5 - a) * l);
    const patch = Math.sin(Math.floor(a * 3.2) * 7.1 + Math.floor((s + 1) * 2.4) * 3.7 + x);
    c.set(color).offsetHSL(0.01 * patch, 0, 0.045 * patch + 0.05 * (n - 0.5)); col.push(c.r, c.g, c.b);
    if (i && j) { const q = i * (K + 1) + j; idx.push(q - K - 2, q - 1, q - K - 1, q - K - 1, q - 1, q); }
  }
  const geo = new THREE.BufferGeometry(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  S.mesh(geo, mat, 0, 0, 0, g).name = 'tent';
  const H = S.frame(x, y, z, ry);
  if (down) { H('woodDark', cylGeo(0.045, 0.05, 2.1, 6), 0.35, 0.7, l / 2 - 0.2, 0.4, 1.05); return; }
  const back = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map((q) => new THREE.Vector2(...q)));
  H(S.tone('#4a3f30', { side: THREE.DoubleSide }), new THREE.ShapeGeometry(back), 0, 0, -l / 2 + 0.04);
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) H('woodDark', cylGeo(0.045, 0.05, h + 0.75, 6).translate(0, (h + 0.75) / 2 - 0.15, 0), (s * w) / 2, 0, (e * l) / 2, 0, 0, s * Math.atan2(w / 2, h));
    H(S.tone('#b9a67e'), boxGeo(0.012, 0.9, 0.012), s * (w / 2 + 0.28), 0.28, l / 2 - 0.2, 0, 0, s * 0.8);
  }
  H('woodDark', cylGeo(0.045, 0.045, l + 0.5, 6).rotateX(Math.PI / 2), 0, h + 0.02, 0);
  H(S.tone('#6b5b45'), new THREE.CapsuleGeometry(0.24, 1.3, 5, 10).rotateX(Math.PI / 2).scale(1.3, 0.5, 1), 0.3, 0.14, 0.1); // a bedroll
}

/** A bandit: rags, a round hood with a cape, a scarf over the face to the eyes. */
function bandit(S, i) {
  const P = extra(S, ['#4c3b2c', '#3f4a3a', '#5a3a34', '#3c4250', '#55492f'][i % 5]), hood = S.mat(S.tone(['#262129', '#2c2a20', '#33211f', '#20262e', '#2f2a24'][i % 5], { side: THREE.DoubleSide }));
  for (const c of P.hat.children) c.visible = false;
  wear(P.hat, new THREE.SphereGeometry(0.235, 18, 12, Math.PI * 0.72, Math.PI * 1.56, 0, Math.PI * 0.66).translate(0, 1.08, -0.02), hood); // (open at the face, where +z is)
  wear(P.hat, new THREE.SphereGeometry(0.183, 16, 8, 0, TAU, Math.PI * 0.5, Math.PI * 0.42).scale(1.03, 1.12, 1.05).translate(0, 1.03, 0), S.mat(S.tone(['#8d2f2a', '#2f2f35', '#7a6a3a', '#8d2f2a', '#35506a'][i % 5])));
  wear(P.body, new THREE.CylinderGeometry(0.2, 0.36, 0.44, 16, 2, true).translate(0, 0.68, -0.01), hood);
  return P;
}
/** A blade or a club in the right fist; the returned aim(x, y, z) points it that way in the person's own frame (the arm posed first). */
function arm(S, P, kind) {
  const t = kind === 'club' ? new THREE.Group() : toolGeo(kind, S.M), g = new THREE.Group(), q = new THREE.Quaternion(), p = new THREE.Quaternion(), up = V(0, 1, 0);
  if (kind === 'club') wear(t, new THREE.CylinderGeometry(0.065, 0.035, 0.95, 8).translate(0, 0.32, 0.1), S.M.woodDark);
  else t.traverse((o) => { if (o.isMesh && o.material === S.M.iron) { o.material = S.mat(S.tone('#cdd6de', { metalness: 0.35, roughness: 0.3, emissive: '#5c666e', emissiveIntensity: 0.6 })); o.scale.set(1.5, 1, 1); } }); // (bright steel and a broader blade: the kit's dark iron was a black stick at dusk)
  t.position.z = -0.1; // (made a little before the fist: through it)
  g.add(t); P.r.hand.add(g);
  const aim = (x, y, z) => { P.root.updateWorldMatrix(true, true); P.r.hand.getWorldQuaternion(q).invert(); g.quaternion.copy(q).multiply(P.root.getWorldQuaternion(p)).multiply(q.setFromUnitVectors(up, V(x, y, z).normalize())); };
  aim.g = g; return aim;
}

/** The clearing: the trees round it, the road's edge, the rise the villagers come over. `state`: 'on' (they are here), 'gone' (cold and empty). */
function clearing(args, { state = 'on', phase, fog = 0.008 }) {
  const gone = state === 'gone';
  const S = site(args, { phase, sun: gone ? 72 : 118, fog, rise: (x, z) => 0.95 * smooth(0.5, 5, z) + 2.5 * smooth(-26, -70, z), tint: (c, x, z) => { c.offsetHSL(0, -0.08, -0.05); if (Math.hypot((x + 0.2) / 1.35, z + 6) < 5) c.lerp(new THREE.Color('#6b5a40'), 0.55 * smooth(5, 3, Math.hypot((x + 0.2) / 1.35, z + 6))); } });
  campfire(S, ...FIRE, { lit: !gone, power: 30, size: 1.25, pot: gone ? null : 'hung' });
  if (!gone) plume(S, V(FIRE[0], S.ground(...FIRE) + 1.6, FIRE[1]), { h: 8, size: 1.3, wind: 1.6, color: '#9a8f88', a: 0.3 });
  tent(S, -3.9, -9.2, 0.6, { color: '#a08a62' }); tent(S, 3.9, -9.6, -0.55, { color: '#7d7f6a', down: gone }); tent(S, 0.3, -12.4, 0.05, { w: 2.9, h: 2.2, color: '#94704f' });
  for (const [x, z, ry, l] of [[-2.15, -6.5, 1.45, 1.7], [1.7, -6.9, 1.75, 1.6]]) S.on('woodDark', cylGeo(0.2, 0.22, l, 10).rotateZ(Math.PI / 2), x, 0.17, z, ry); // logs to sit on
  const [hx, hz] = HOARD;
  if (!gone) { // what they stole, where the fire shines on it
    chest(S, hx, hz, 0.06, { s: 1.15, open: true }); chest(S, hx - 1.05, hz - 0.35, 0.5, { s: 0.95 }); chest(S, hx + 1.08, hz - 0.3, -0.45, { s: 0.95 }); chest(S, hx + 1.04, hz - 0.34, -0.3, { s: 0.7, up: 0.74 });
    bale(S, hx - 1.0, hz - 1.0, 0.9, '#8f7a55', [0.8, 0.5, 0.55]);
    barrel(S, 3.5, -6.0, 0.36); barrel(S, 4.1, -6.6, 0.33);
  } else { // gone in the night: the pot on its side, the poles down, a torn sack, bones of their supper, tracks to the trees
    const y = S.ground(0.25, -4.4);
    S.put('iron', new THREE.SphereGeometry(0.36, 18, 12, 0, TAU, 1.1, 2.04), 0.25, y + 0.28, -4.4, 0.9, 1.75); S.put('iron', new THREE.TorusGeometry(0.325, 0.03, 6, 22).rotateX(Math.PI / 2), 0.25 + 0.13, y + 0.25, -4.4 + 0.1, 0.9, 1.75);
    S.on(S.tone('#a8935c', { roughness: 0.5 }), new THREE.SphereGeometry(1, 18, 6, 0, TAU, 0, Math.PI / 2).scale(0.5, 0.035, 0.36), 0.72, 0.0, -4.0, 0.6);
    for (const [x, z, a] of [[-0.9, -5.1, 0.4], [-1.15, -5.35, 1.0], [0.6, -7.4, -0.4]]) S.on('woodDark', cylGeo(0.035, 0.04, 2.1, 6).rotateZ(Math.PI / 2), x, 0.05, z, a);
    for (let i = 0; i < 7; i++) S.on(S.tone('#e6dcc2'), new THREE.CapsuleGeometry(0.025, 0.2, 3, 6).rotateZ(Math.PI / 2), -1.5 + 1.2 * S.r('bone', i), 0.04, -4.6 + S.r('bone', i, 1), i * 1.3);
    S.on(S.tone('#a3905f'), new THREE.SphereGeometry(0.4, 12, 8).scale(1.2, 0.35, 0.85), -3.1, 0.1, -5.0, 0.4); barrel(S, 3.7, -6.1, 0.36);
    mist(S, [[-5, 0.9, -15, 16, 3], [6, 0.9, -18, 18, 3.2], [0, 1.2, -26, 34, 5]], { color: '#dfe5ea', a: 0.3 });
  }
  const way = (x, z) => [-1, 1].every((s) => Math.abs(x - s * (6.6 + 0.12 * (-12 - z))) > 1.8) && Math.abs(x) > 1.5; // (how they get away)
  woods(S, 'fir', [...[[-7.6, -7.4, 1.0], [-9.3, -11, 1.2], [8.6, -6.6, 1.05], [9.6, -11.4, 1.2], [-3.2, -17.4, 1.15], [3.6, -17.8, 1.1], [-10.4, -3.8, 1.1], [11.2, -2.2, 1.15], [-5.0, -23, 1.3], [4.6, -24, 1.3]].map(([x, z, s]) => ({ x, z, s })), ...edge(S, 'camp', 190, 15, 88, -10, (x, z) => way(x, z) && Math.hypot(x, z + 8) > 13, [1, 1.7])], DARK);
  for (const [x, z, s] of [[-2.35, 3.6, 0.95], [-0.72, 3.45, 0.72], [0.24, 3.5, 0.66], [1.2, 3.4, 0.74], [2.75, 3.6, 0.95]]) if (state === 'on' && args.story.step === 'camp') bush(S, x, z, s, ['#5c7d3c', '#6b8c45', '#4f6f36']);
  bush(S, -6.4, -3.0, 0.9); bush(S, 6.3, -3.4, 0.95); bush(S, -5.9, -12.4, 0.8);
  rocks(S, [[-4.4, -1.4, 0.5], [4.7, -0.9, 0.42], [5.4, -5.2, 0.5]]);
  tufts(S, 1500, (i) => { const p = meadow(S, 'camp', 8, -22)(i); return Math.hypot((p[0] + 0.2) / 1.35, p[1] + 6) > 4 ? p : null; }, { colors: ['#4f6a34', '#5c7a3c', '#43592c', '#6d7a42'], h: [0.16, 0.4] });
  return S;
}
const evening = (S) => { // the evening's light on the villagers in front, so they stay readable
  const l = new THREE.HemisphereLight('#aebfe0', '#3a3022', 0.9); S.group.add(l);
};

// ------------------------------------------------------------------ the camp found
// (The critic, 2026-12-24: eight seconds of one far, dark picture.) Three pictures: by their fire, gold thrown in the air and a sack from hand to
// hand; the villagers' faces among the leaves, until one sneezes; and from behind them the watch who comes with a torch, all heads down.
const CUT1 = 0.36, CUT2 = 0.64, SNEEZE = 0.55;
export function buildCamp(args) {
  const S = clearing(args, { phase: 0.7 }), T = 8.5;
  const sky = new THREE.HemisphereLight('#b9c8ea', '#4a3b28', 1.9); S.group.add(sky);
  const glow = new THREE.PointLight('#ffb066', 16, 14, 1.6); glow.position.set(1.2, S.ground(1.2, -1.6) + 2.6, -1.6); S.group.add(glow); // the fire on whoever looks at it
  const { people, labels } = company(S, args.story, 4, { hats: true, ups: [2.0] }), B = Array.from({ length: 5 }, (_, i) => bandit(S, i));
  const tankard = toolGeo('tankard', S.M); B[0].r.hand.add(tankard);
  const AT = [[-1.15, 4.5], [-0.24, 4.75], [0.7, 4.65], [1.6, 4.45]], who = Math.min(3, people.length - 1);
  const coins = Array.from({ length: 26 }, () => held(S.mesh(cylGeo(0.075, 0.075, 0.022, 14), coinMat(S))));
  const sack = new THREE.Group(); { const m = S.mat(S.tone('#b39a66', { roughness: 0.95 })), put = (g, y) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = true; sack.add(o); }; put(new THREE.SphereGeometry(0.24, 18, 12).scale(1, 0.95, 0.9), 0); put(new THREE.CylinderGeometry(0.1, 0.05, 0.12, 12), 0.25); } S.group.add(sack); held(sack);
  const torch = new THREE.Group(), fl = []; torch.add(new THREE.Mesh(cylGeo(0.03, 0.025, 0.7, 8).translate(0, 0.2, 0), S.M.woodDark));
  for (const [c, r, h] of [['#ff7a1a', 0.13, 0.42], ['#ffe08a', 0.07, 0.26]]) { const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12).translate(0, h / 2 + 0.5, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); torch.add(o); fl.push(o); }
  const beam = new THREE.PointLight('#ffa050', 0, 13, 1.5); beam.position.y = 0.9; torch.add(beam); S.group.add(torch); held(torch);
  const walk = route(S, [[1.35, -4.65], [2.75, -3.9], [2.5, -2.2], [1.5, -0.9]], 2.0);
  // the sneeze: his hat jumps off his head and leaves fly up out of the bush
  const hatW = people[who].hat, hatY = hatW?.position.y ?? 0, leaves = Array.from({ length: 34 }, (_, i) => held(S.mesh(new THREE.SphereGeometry(0.07, 6, 4).scale(1, 0.25, 0.6), S.mat(S.tone(['#5c7d3c', '#7c9c4a', '#4f6f36'][i % 3], { roughness: 0.9 })))));
  S.onFrame((t, u) => {
    const gs = (u - SNEEZE) * T, [wx, wz] = AT[who]; if (hatW) { hatW.position.y = hatY + (gs > 0 && gs < 0.72 ? Math.max(0, 3.4 * gs - 4.75 * gs * gs) : 0); hatW.rotation.z = gs > 0 && gs < 0.72 ? 8.7 * gs : 0; }
    leaves.forEach((m, i) => { const r = (k) => S.r('leaf', i, k), g = gs - 0.04 * r(0); m.visible = g > 0 && g < 1.3; if (m.visible) m.position.set(wx + (r(1) - 0.5) * (0.5 + 2.4 * g), S.ground(wx, wz - 0.7) + Math.max(0.1, 1.0 + (1.6 + 2.2 * r(2)) * g - 4.2 * g * g), wz - 0.55 - 1.5 * r(3) * g); m.rotation.set(t * 6 + i, i, t * 5); });
    const s = u * T, sneeze = smooth(SNEEZE - 0.03, SNEEZE, u) * (1 - smooth(SNEEZE + 0.012, SNEEZE + 0.03, u)), hush = smooth(SNEEZE + 0.02, SNEEZE + 0.05, u);
    people.forEach((P, i) => { // low behind the bushes: the heads come up one after another; a sneeze, and they are gone
      const [x, z] = AT[i] ?? [0, 5.8], up = bump(CUT1 + 0.02 + 0.03 * i, SNEEZE + 0.03, u, 0.035), late = smooth(0.88 + 0.02 * i, 0.93 + 0.02 * i, u), low = Math.max(1 - up, 0) * (1 - 0.8 * late);
      kneel(S, P, x, z, Math.PI - x * 0.14 + (i === who ? 0 : 0.5 * Math.sign(AT[who][0] - x) * bump(SNEEZE, SNEEZE + 0.04, u, 0.015)), { bend: 0.16 + 0.5 * low + (i === who ? 0.35 * sneeze : 0) });
      nod(P, -0.05 - 0.25 * low * (1 - hush) + (i === who ? -0.45 * bump(SNEEZE - 0.07, SNEEZE - 0.02, u, 0.03) + 0.4 * sneeze : 0));
      if (hush > 0.3 && late < 0.5) { hand(P, 'r', 0.13, 1.52 - 0.1 * low, 0.24); hand(P, 'l', -0.13, 1.52 - 0.1 * low, 0.24); } // hands on their mouths
      else { hand(P, 'r', 0.24, 0.9, 0.46); hand(P, 'l', -0.24, 0.9, 0.46); }
      if (i === 1 && u > CUT1 && !hush) { const k = bump(0.43, 0.52, u); hand(P, 'l', -0.2, lerp(0.9, 1.5, k), lerp(0.46, 0.7, k)); } // "look at that!"
    });
    // round the fire: one drinks to the last drop, one slaps his knees; two throw a sack from hand to hand; one flings gold in the air
    const [fx, fz] = FIRE, face = (x, z) => Math.atan2(fx - x, fz - z), stop = smooth(CUT2 - 0.02, CUT2, u);
    sit(S, B[0], -2.12, -6.4, face(-2.12, -6.4) - 0.5, { bend: 0.1 - 0.42 * bump(0.06, 0.2, u, 0.06) }); const sip = bump(0.06, 0.22, u) + bump(0.72, 0.8, u) * (1 - stop);
    hand(B[0], 'r', lerp(0.3, 0.12, sip), lerp(0.9, 1.42, sip), lerp(0.42, 0.34, sip)); hand(B[0], 'l', -0.26, 0.72, 0.36); nod(B[0], -0.35 * sip);
    const laugh = (1 - stop) * Math.abs(Math.sin(t * 9)); sit(S, B[1], 1.66, -6.75, face(1.66, -6.75) + 0.4, { bend: -0.1 + 0.3 * laugh }); hand(B[1], 'r', 0.2, 0.68 + 0.2 * laugh, 0.42); hand(B[1], 'l', -0.2, 0.68 + 0.2 * laugh, 0.42);
    const beat = 0.95, n = Math.floor(s / beat), q = s / beat - n, from = n % 2, A = [[-1.45, -4.75], [1.35, -4.65]], fly = smooth(0, 1, Math.min(1, Math.max(0, (q - 0.35) / 0.6)));
    const grip = (j) => V(A[j][0] * 0.66, S.ground(...A[j]) + 1.18, A[j][1] + 0.18), keep = [2, 4].map((k) => B[k]);
    keep.forEach((P, j) => {
      const away = j === 1 && u > CUT2; // (the watch, later on: below)
      if (away) return;
      const mine = j === from, swing = mine ? Math.sin(Math.PI * Math.min(1, q / 0.35)) : 0, got = !mine && q > 0.9 ? 1 : 0;
      stand(S, P, ...A[j], (j ? -1 : 1) * (Math.PI / 2 - 0.45), { bend: 0.22 * swing + 0.12 * got }); const h = grip(j), y = h.y - 0.3 * swing + (mine && q > 0.35 ? 0.35 * (1 - smooth(0.35, 0.7, q)) : 0);
      hold(S, P, 'r', V(h.x, y, h.z + 0.13)); hold(S, P, 'l', V(h.x, y, h.z - 0.13)); nod(P, mine ? 0.1 : -0.1);
    });
    const g0 = grip(from), g1 = grip(1 - from); sack.position.lerpVectors(g0, g1, fly); sack.position.y += (q < 0.35 ? -0.3 * Math.sin(Math.PI * (q / 0.35)) : 0) + 1.1 * 4 * fly * (1 - fly) * 0.6; sack.rotation.set(0, 0, (from ? 1 : -1) * fly * TAU); sack.visible = u < CUT2;
    const cx = HOARD[0] - 0.12, cz = HOARD[1] - 1.45, y = S.ground(cx, cz), c = (t * 0.62) % 1, dip = 1 - smooth(0.12, 0.3, c) + smooth(0.85, 1, c), up2 = (1 - dip) * (1 - stop);
    stand(S, B[3], cx, cz, 0.05, { bend: 0.42 * dip * (1 - stop) - 0.1 * up2 }); nod(B[3], -0.35 * up2);
    hand(B[3], 'r', lerp(0.2, 0.5, up2), lerp(0.85, 1.95, up2), 0.42); hand(B[3], 'l', -lerp(0.2, 0.5, up2), lerp(0.85, 1.95, up2), 0.42);
    coins.forEach((m, i) => { const r = (k) => S.r('coin', i, k), a = (c - 0.24 - 0.05 * r(0)) / 0.62; m.visible = a > 0 && a < 1 && u < CUT2; const v = a * 1.0; m.position.set(cx + (r(1) - 0.5) * (0.5 + 1.5 * v), y + 1.7 + (2.4 + 1.2 * r(2)) * v - 4.9 * v * v, cz + 0.5 + (r(3) - 0.35) * 0.9 * v); m.rotation.set(t * 9 + i, i, t * 7); if (m.position.y < y + 0.1) m.visible = false; });
    // the watch: he heard something; the torch high, he comes to look, turns it to and fro, and shrugs
    const W = B[4], g = (u - CUT2 - 0.01) * T;
    if (u > CUT2) { if (g < 2) walk.run(W, Math.max(0, g)); else stand(S, W, 1.5, -0.9, 0.1 + 0.55 * Math.sin((g - 2) * 3), { bend: 0.12 }); hand(W, 'l', -0.36, 0.85, 0.1); }
    torch.visible = u > CUT2; beam.intensity = u > CUT2 ? 26 * (1 + 0.12 * Math.sin(t * 19)) : 0;
    if (torch.visible) { const p = W.root.localToWorld(V(0.42, 1.75, 0.45)); S.group.worldToLocal(p); hold(S, W, 'r', p); torch.position.copy(p); fl.forEach((o, i) => o.scale.set(1 + 0.12 * Math.sin(t * 21 + i), 1 + 0.2 * Math.sin(t * 17 + i * 2), 1)); }
    if (u > CUT2) [B[0], B[1], B[2], B[3]].forEach((P, i) => { if (i > 1) stand(S, P, ...(i === 2 ? A[0] : [cx, cz]), 0.1 - 0.1 * i); hand(P, 'r', 0.3, 0.9, 0.25); hand(P, 'l', -0.3, 0.9, 0.25); }); // all quiet, all look this way
  });
  const one = view(S, [1.0, 1.85, 0.5], [0.35, 1.7, -0.5], [0, 1.15, -4.8], [0, 1.25, -4.8]), two = view(S, [0.6, 1.95, -1.7], [1.15, 1.9, 0.2], [0.3, 1.75, 4.6], [1.2, 1.75, 4.6]) /* (towards the one who sneezes) */, three = view(S, [0.9, 3.9, 10.4], [0.75, 3.8, 9.9], [0.1, 1.75, -1], [0.1, 1.7, -1]);
  const cam = (u) => (u < CUT1 ? one(u / CUT1) : u < CUT2 ? two((u - CUT1) / (CUT2 - CUT1)) : three((u - CUT2) / (1 - CUT2)));
  return shot(S, S.done(), { cast: people, labels, extras: B, bandits: B, cuts: [CUT1, CUT2], banner: 'Comment !fight\n4 days', focus: [0, 2, -5], cam });
}

// ------------------------------------------------------------------ its end
export function buildRaid(args) {
  const { won, loot = 25 } = args.story, S = clearing(args, { state: won ? 'on' : 'gone', phase: won ? 0.52 : 0.3, fog: won ? 0.008 : 0.012 });
  if (won) { evening(S); const l = new THREE.PointLight('#ffd9a8', 17, 16, 1.4); l.position.copy(V(0.6, S.ground(0, 3) + 3.6, 3.4)); S.group.add(l); } // (and light on those who fight in front)
  const T = 9, { people, labels } = company(S, args.story, 5, { job: 'guard', ups: won ? [3.2, 2.52, 2.86, 2.86, 2.52, 3.2] : [2.72, 2.3, 2.95, 2.95, 2.24, 2.2] });
  const blades = people.map((P, i) => arm(S, P, ['guard', 'knight', 'cavalier', 'warrior'].includes(args.story.cast?.[i]?.job ?? 'guard') ? 'sword' : 'club'));
  const B = won ? Array.from({ length: 5 }, (_, i) => bandit(S, i)) : [];
  // where each comes from, the way round the chests (or into the empty camp), where he stands at last and which way he looks
  const WAYS = won
    ? [[[-0.9, 3.6], [-2.25, -1.4], [-2.25, -3.6], [-1.95, -3.95]], [[0.95, 3.9], [2.35, -1.4], [2.35, -3.6], [1.98, -3.95]], [[-2.0, 4.5], [-2.95, -1.2], [-2.7, -3.8], [-1.22, -4.6]], [[2.05, 4.8], [3.05, -1.0], [2.75, -3.8], [0.42, -4.8]], [[-3.1, 4.9], [-3.2, 2.2], [-3.1, -0.8], [-2.7, -3.9], [-0.42, -4.8]], [[1.0, 5.6], [1.9, 1.4], [2.9, -0.8], [2.4, -3.7], [1.25, -4.6]]]
    : [[[-0.35, 3.6], [-0.35, 0.5], [-0.1, -2.9]], [[0.9, 3.9], [1.0, 0.4], [1.2, -3.3]], [[-1.55, 4.4], [-2.35, 0.4], [-2.35, -3.9]], [[2.1, 4.8], [2.5, 0.2], [2.4, -4.5]], [[-0.45, 5.2], [-0.95, 2.0], [-0.85, -1.5]], [[1.1, 5.7], [1.6, 1.8], [1.85, -1.8]]];
  const DUR = won ? [3.7, 3.9, 4.1, 4.3, 3.7, 4.5] : [3.2, 3.4, 3.6, 3.9, 3.4, 3.7];
  const runs = people.map((_, i) => route(S, WAYS[i], DUR[i]));
  // the bandits: where they sit or stand, then off round the tents into the trees
  const SEATS = [[-2.12, -6.4], [1.66, -6.75], [0.75, -8.0], [-0.05, -4.6], [3.0, -3.9]];
  const OFF = [[[-2.12, -6.4], [-4.6, -6.4], [-6.5, -9.5], [-7.2, -18], [-9, -32]], [[1.66, -6.75], [3.3, -7.3], [6.2, -9.2], [7.2, -18], [8.6, -33]], [[0.75, -8.0], [1.9, -9.6], [2.1, -13], [0.4, -17.5], [0.2, -33]], [[-0.05, -4.6], [-1.5, -5.2], [-2.0, -8.2], [-1.7, -12.5], [-0.4, -19.2], [-0.7, -30]], [[3.0, -3.9], [5.0, -5.4], [6.9, -8.6], [8.0, -18], [10.4, -32]]];
  const YAW = [1.5, -1.6, 0.1, 0.0, 0.25], GO = [0.75, 0.6, 0.95, 0.35, 0.15], GONE = [5.2, 5.4, 4.9, 5.6, 5.5], flights = B.map((_, i) => route(S, OFF[i], GONE[i], { stop: false, amp: 0.95 }));
  // what they let fall: a tankard, a sack, a club
  const drops = !won ? [] : [[0, 'tankard', 1], [3, 'sack', 1], [4, 'sack', 1]].map(([i, kind]) => { const g = new THREE.Group(); g.add(toolGeo(kind, S.M)); S.group.add(g); held(g); return { i, g, kind }; });
  const DONE = 0.52, UP = 0.6;
  // (the critic, 2026-12-24: nobody fought) the first three guards each meet a bandit before the chests and trade blows, until the bandits have enough
  const FIGHT = 1.35, BREAK = 3.75, LATER = [0.5, 0.1, 0.2], AT = [[-0.62, 0.7], [0.85, -0.75], [-0.75, -1.9]], duels = won ? Math.min(3, people.length) : 0, clubs = B.map((P) => arm(S, P, 'club')), flash = won ? sparks(S.group, 3) : null;
  people.forEach(bareBack);
  const rush = AT.map(([x, z], i) => route(S, [WAYS[i][0], [x - 0.76, z]], FIGHT + 0.1)), charge = AT.map(([x, z], i) => won && route(S, [[[-2.3, -4.9], [2.1, -5.6], [1.9, -7.2]][i], [[-2.0, -1.6], [2.2, -2.6], [1.95, -4.6]][i], [x + 0.76, z]], FIGHT)), away = AT.map(([x, z], i) => won && route(S, [[x + 0.76, z], ...[[[-2.7, -1.2], [-3.3, -4.4]], [[3.2, -2.2], [4.95, -5.3]], [[2.5, -2.2], [4.8, -5.2]]][i], ...OFF[[0, 4, 1][i]].slice(-3)], 6.5, { stop: false, amp: 0.95 })), after = AT.map(([x, z], i) => won && route(S, [[x - 0.76, z], ...[[[-2.0, -1.2]], [[1.9, -1.9]], [[-2.3, -3.1]]][i], WAYS[i].at(-1)], 1.45));
  const duel = (t, s) => {
    for (let i = 0; i < duels; i++) {
      const G = people[i], K = B[i], x = (s - FIGHT) / 0.92 + i * 0.41, n = Math.floor(x), f2 = x - n, mine = n % 2 === 0; let age = -1;
      if (s < FIGHT) { rush[i].run(G, s + 0.05); hand(G, 'r', 0.42, 1.5, 0.24); blades[i](0.1, 1, 0.4); charge[i].run(K, s); hand(K, 'r', 0.42, 1.55, 0.2); clubs[i](0.1, 1, 0.3); }
      else if (s < BREAK + LATER[i]) {
        const [cx, cz] = AT[i], hit = metAt(f2), push = hit >= 0 ? 0.15 * Math.sin(Math.min(1, hit / 0.4) * Math.PI) : 0;
        stand(S, G, cx - 0.76 - (mine ? 0 : push), cz, Math.PI / 2); stand(S, K, cx + 0.76 + (mine ? push : 0), cz, -Math.PI / 2); stance(G, mine ? 0 : push * 5, t); stance(K, mine ? push * 5 : 0, t + 1);
        if (mine) blow(G, K, blades[i], clubs[i], f2, n); else blow(K, G, clubs[i], blades[i], f2, n); age = hit >= 0 ? hit * 0.92 : -1;
      }
      flash.burst(i, V(AT[i][0], S.ground(...AT[i]) + 1.42, AT[i][1]), age);
    }
    flash.end();
  };
  S.onFrame((t, u) => {
    const s = u * T;
    if (won) { for (let i = 0; i < duels; i++) for (const P of [people[i], B[i]]) P.body.rotation.set(0, 0, 0); duel(t, s); }
    people.forEach((P, i) => {
      if (i < duels && s < BREAK + LATER[i]) return;
      if (i < duels && s < BREAK + LATER[i] + 1.45) { after[i].run(P, s - BREAK - LATER[i]); hand(P, 'r', 0.42, 1.5 + 0.07 * Math.sin(s * 9 + i), 0.24); blades[i](0.1, 1, 0.3); return; }
      const R = runs[i], there = smooth(R.T - 0.1, R.T + 0.55, s), [ex, ez] = R.end;
      const yaw = R.run(P, s + 0.35), on = (f, g) => { // (they are already running when the shot begins)
        if (s + 0.35 < R.T) hand(P, 'r', 0.42, 1.5 + 0.07 * Math.sin(s * 9 + i), 0.24); else { stand(S, P, ex, ez, f(yaw)); g(); }
        const up = won ? smooth(UP + i * 0.012, UP + 0.07 + i * 0.012, u) : 0, k = there * (1 - up); // raised as they run, low as they stand, then up again
        blades[i](0.16, lerp(0.9, -0.74, k), lerp(0.45 * (1 - up), 0.66, k));
      };
      const toward = (to) => (from) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * there;
      if (won) on(toward(-ex * 0.1), () => { // over the chests, every arm goes up
        const up = smooth(UP + i * 0.012, UP + 0.07 + i * 0.012, u), w = 0.07 * Math.sin(t * 8 + i * 1.7) * up;
        hand(P, 'r', lerp(0.36, 0.33, up), lerp(1.0, 2.0 + w, up), lerp(0.3, 0.06, up)); hand(P, 'l', -lerp(0.36, 0.34, up), lerp(0.85, 1.98 - w, up), lerp(0.1, 0.06, up)); nod(P, -0.1 * up);
      });
      else LOOKS[i](P, on, toward, t, u);
    });
    B.forEach((P, i) => {
      if (i < duels) { const g = s - BREAK - LATER[i]; if (g >= 0) { away[i].run(P, g, { bend: 0.2 }); const a = Math.sin(s * 11 + i); hand(P, 'r', 0.46, 1.6 + 0.16 * a, 0.2); hand(P, 'l', -0.46, 1.6 - 0.16 * a, 0.2); clubs[i](0, 1, 0); clubs[i].g.visible = false; } else clubs[i].g.visible = true; P.root.visible = P.root.position.z > -31; return; }
      const go = GO[i], [x, z] = SEATS[i], f = smooth(0.1, go, s);
      if (s < go) { // the first moment: the hands go up in fright
        const yaw = YAW[i];
        if (i < 2) sit(S, P, x, z, yaw, { drop: 0.26 * (1 - f), bend: 0.1 }); else stand(S, P, x, z, yaw, { bend: -0.08 * f });
        hand(P, 'r', 0.46, lerp(1.0, 1.6, f), 0.3); hand(P, 'l', -0.46, lerp(1.0, 1.6, f), 0.3);
      } else { flights[i].run(P, s - go, { bend: 0.12 }); const a = Math.sin(s * 11 + i); hand(P, 'r', 0.46, 1.6 + 0.16 * a, 0.2); hand(P, 'l', -0.46, 1.6 - 0.16 * a, 0.2); } // hands in the air
      P.root.visible = P.root.position.z > -31;
    });
    for (const { i, g, kind } of drops) {
      const [x, z] = SEATS[i], k = Math.min(1, Math.max(0, (s - GO[i]) / 0.4));
      if (s < GO[i]) { const h = S.toLocal(B[i].r.hand.getWorldPosition(V(0, 0, 0))); g.position.copy(h); } // still in his hand
      else { const a = YAW[i], h = [x + 0.46 * Math.cos(a) + 0.3 * Math.sin(a), z - 0.46 * Math.sin(a) + 0.3 * Math.cos(a)], y = S.ground(...h); g.position.set(h[0], y + lerp(1.6, kind === 'sack' ? 0.3 : 0.1, k * k), h[1]); }
      g.rotation.set(kind === 'sack' ? 0 : 1.5 * k, 0.4 * i, 0);
    }
  });
  const LOOKS = [
    (P, on, to, t, u) => on(to(0.3), () => { // the leader, his back to the cold fire: a hand goes to his head
      const k = smooth(DONE, DONE + 0.07, u); hand(P, 'r', 0.36, 0.8, 0.1); nod(P, 0.06 * k);
      hand(P, 'l', lerp(-0.36, -0.14, k) + 0.035 * k * Math.sin(t * 13), lerp(0.82, 1.86, k), lerp(0.06, 0.12, k)); P.body.rotation.z = 0.06 * k;
    }),
    (P, on, to, t, u) => on(to(Math.PI * 0.8), () => { hand(P, 'r', 0.36, 0.8, 0.1); const k = bump(0.5, 0.86, u, 0.07); hand(P, 'l', -0.24, 0.82 + 0.42 * k, 0.1 + 0.5 * k); nod(P, 0.2 * k); }), // points at the pot
    (P, on, to, t, u) => on(to(2.5 + 0.9 * Math.sin((u - DONE) * 9)), () => { hand(P, 'r', 0.36, 0.8, 0.1); const k = smooth(DONE, DONE + 0.06, u); hand(P, 'l', lerp(-0.36, -0.1, k), lerp(0.82, 1.66, k), lerp(0.06, 0.3, k)); }), // a hand over his eyes, all round
    (P, on, to, t, u) => on(to(-2.7 - 0.8 * Math.sin((u - DONE) * 8)), () => { hand(P, 'r', 0.36, 0.8, 0.1); nod(P, 0.12); }),
    (P, on, to, t, u) => on(to(-0.5), () => { const k = smooth(0.6, 0.68, u); hand(P, 'r', lerp(0.36, 0.52, k), lerp(0.8, 1.1, k), 0.3 * k + 0.05); hand(P, 'l', -lerp(0.36, 0.52, k), lerp(0.8, 1.1, k), 0.3 * k + 0.05); nod(P, 0.08 * Math.sin(t * 5) * k); }), // shrugs
    (P, on, to, t, u) => on(to(-2.2 + 0.7 * Math.sin((u - DONE) * 10)), () => { hand(P, 'r', 0.36, 0.8, 0.1); nod(P, 0.05); }),
  ];
  const END = won ? `+${loot} gold\nto all who fought` : 'They got away!';
  return shot(S, S.done({ out: OUT }), {
    cast: people, labels, extras: B, bandits: B, call: true, banner: '', bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) > UP ? END : ''), focus: [0, 2, -5],
    cam: won ? view(S, [0.7, 2.2, 7.0], [0.35, 2.5, 4.4], [0, 1.25, -1.6], [0.05, 1.9, -4]) : view(S, [0.9, 2.6, 10.4], [0.3, 3.0, 6.0], [0, 1.4, -4], [0.0, 1.65, -4]),
  });
}

