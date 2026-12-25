// The King's second day (src/sim/stories.js, royal step 'feast'): a long table in the square, the King on
// a high-backed chair at its head with two banner guards behind him, named villagers on the benches with
// tankards. Made again on 2026-12-24 (the critic: people who sit with a cup): two cooks run up with a whole roast boar, one trips, the
// boar flies up and comes down on its platter; the King tastes it while nobody breathes; he likes it, and the tankards go up.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { rig, toolGeo } from '../work.js';
import { king, bannerGuard } from './royal.js';
import { person, stride, stage, castTag, ease, clamp01 } from './common.js';
import { reach } from './masterpiece.js';
import { softCloud } from './soft.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, span = (x, a, b) => clamp01((x - a) / (b - a));
const hands = (P, r, l) => { P.root.updateWorldMatrix(true, true); if (r) reach(P, 'r', r); if (l) reach(P, 'l', l); };

const EXTRAS = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d', '#a0522d'];
const LEN = 6.4, TOP = 0.82, BENCH = 0.47; // table length and heights
const SEATS = [-2.4, -0.8, 0.8]; // along the table (x), on both sides
const TOAST = 0.72; // the share of the shot when everybody toasts the King
const TRIP = 0.2, DOWN = 0.38, TASTE = 0.5; // the cook trips; the boar is on the table; the King's bite

export function buildFeast({ story, M, buildings, seed }) {
  const st = stage(buildings);
  if (!st) return null;
  const { group } = st;
  group.visible = false;
  const C = st.square ? new THREE.Vector3(2, 0, 2.5) : new THREE.Vector3(0, 0, 5);
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(C.x + x, y, C.z + z); o.castShadow = true; o.receiveShadow = true; group.add(o); return o; };
  // the table, a white cloth, the benches
  add(boxGeo(LEN, 0.08, 1.15), M.wood, 0, TOP, 0);
  add(boxGeo(LEN + 0.1, 0.02, 1.25), M.clothIvory, 0, TOP + 0.05, 0);
  for (const x of [-LEN / 2 + 0.3, LEN / 2 - 0.3]) for (const z of [-0.45, 0.45]) add(boxGeo(0.1, TOP, 0.1), M.woodDark, x, TOP / 2, z);
  for (const z of [-0.95, 0.95]) {
    add(boxGeo(LEN - 0.6, 0.07, 0.34), M.wood, -0.3, BENCH - 0.035, z);
    for (const x of [-2.9, 2.3]) add(boxGeo(0.08, BENCH - 0.07, 0.3), M.woodDark, x, (BENCH - 0.07) / 2, z);
  }
  // the King's chair at the head of the table (+x), facing along it
  const HX = LEN / 2 + 0.55;
  add(boxGeo(0.7, 0.08, 0.7), M.clothRed, HX, BENCH, 0);
  add(boxGeo(0.1, 1.5, 0.75), M.clothRed, HX + 0.38, BENCH + 0.75, 0);
  add(boxGeo(0.12, 0.08, 0.8), M.gold, HX + 0.38, BENCH + 1.52, 0);
  for (const z of [-0.3, 0.3]) for (const x of [-0.28, 0.28]) add(boxGeo(0.07, BENCH, 0.07), M.woodDark, HX + x, BENCH / 2, z);
  const K = king(M);
  K.root.position.set(C.x + HX, BENCH - 0.47, C.z);
  K.root.rotation.y = -Math.PI / 2;
  const goblet = toolGeo('tankard', M);
  K.l.hand.add(goblet);
  group.add(K.root);
  const guards = [-1, 1].map((s) => {
    const g = bannerGuard(M);
    g.P.root.position.set(C.x + HX + 1.1, 0, C.z + s * 1.0);
    g.P.root.rotation.y = -Math.PI / 2;
    group.add(g.P.root);
    return g;
  });
  // food down the middle: a roast on a platter, loaves, a bowl of apples
  // the boar: whole, roasted, an apple in the mouth, on a board with greens; the two cooks who carry it
  const skin = new THREE.MeshStandardMaterial({ color: '#8f4a22', roughness: 0.72 }), dark = new THREE.MeshStandardMaterial({ color: '#5c2c14', roughness: 0.8 }), board = new THREE.Group(), boar = new THREE.Group(); group.add(board, boar);
  const bit = (p, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  bit(board, cylGeo(0.62, 0.6, 0.06, 28).scale(1, 1, 0.62), M.wood, 0, 0, 0); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; bit(board, new THREE.SphereGeometry(0.1, 10, 8).scale(1.2, 0.4, 0.8), M.greens, Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.3).rotation.y = -a; }
  bit(boar, new THREE.SphereGeometry(0.25, 26, 18).scale(1.55, 0.9, 0.95), skin, 0, 0.25, 0); bit(boar, new THREE.SphereGeometry(0.19, 22, 16).scale(1.15, 0.95, 0.95), skin, 0.42, 0.29, 0); bit(boar, cylGeo(0.075, 0.1, 0.18, 16).rotateZ(-Math.PI / 2), skin, 0.63, 0.25, 0); bit(boar, new THREE.SphereGeometry(0.075, 16, 12), M.clothRed, 0.74, 0.22, 0);
  for (const s of [-1, 1]) { bit(boar, new THREE.SphereGeometry(0.085, 14, 10).scale(0.35, 1, 0.75), dark, 0.36, 0.46, s * 0.14).rotation.x = s * 0.75; /* (ears that hang: the points read as horns) */ bit(boar, new THREE.SphereGeometry(0.02, 10, 8), M.iron, 0.55, 0.36, s * 0.1); for (const x of [-0.24, 0.22]) bit(boar, new THREE.SphereGeometry(0.09, 14, 10).scale(1.5, 0.75, 0.8), dark, x, 0.13, s * 0.2); }
  for (let i = 0; i < 4; i++) bit(boar, new THREE.TorusGeometry(0.225, 0.012, 6, 26).rotateY(Math.PI / 2), dark, -0.22 + i * 0.14, 0.25, 0); bit(boar, new THREE.TorusGeometry(0.05, 0.014, 6, 14, 5), dark, -0.4, 0.34, 0);
  const cooks = [0, 1].map((i) => { const P = person(M, '#efe9dc'); bit(P.body, cylGeo(0.17, 0.14, 0.12, 18), M.clothIvory, 0, 1.24, 0); bit(P.body, new THREE.SphereGeometry(0.19, 18, 12).scale(1, 0.62, 1), M.clothIvory, 0, 1.35, 0); group.add(P.root); return P; });
  const steam = softCloud(group, 26, '#f6f1e6', 0.5), glow = new THREE.PointLight('#ffdca8', 0, 11, 1.3); group.add(glow); const v = V(0, 0, 0);
  const fork = new THREE.Group(); bit(fork, cylGeo(0.022, 0.022, 0.3, 10), M.clothIvory, 0, 0, 0); bit(fork, new THREE.SphereGeometry(0.115, 20, 14).scale(1, 1.45, 0.95).translate(0, 0.1, 0), skin, 0, 0.16, 0); for (const x of [-0.02, 0.02]) bit(fork, new THREE.SphereGeometry(0.032, 12, 10), M.clothIvory, x, -0.16, 0); // (a whole leg of the boar, the bone in his fist)
  group.add(fork);
  for (const x of [-2.2, -1.1, 0.3, 1.0]) add(new THREE.SphereGeometry(0.15, 10, 8).scale(1.6, 0.7, 1), M.hay, x, TOP + 0.13, (rand01(seed, 'loaf', x) - 0.5) * 0.4);
  add(cylGeo(0.2, 0.14, 0.12, 12), M.wood, -1.6, TOP + 0.12, 0.1);
  for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.06, 8, 6), M.clothRed, -1.6 + (i % 3 - 1) * 0.08, TOP + 0.2, 0.1 + (i < 3 ? 0 : 0.08));
  // the guests: named villagers first (on the far bench, facing the camera), neighbours to fill the benches
  const cast = (story.cast || []).slice(0, 6);
  const guests = [];
  for (let i = 0; i < SEATS.length * 2; i++) {
    const side = i % 2 ? -1 : 1, x = SEATS[Math.floor(i / 2)];
    const c = cast[i] || null;
    const P = rig(M, c ? JOBS[c.job]?.color || '#7a6a55' : EXTRAS[i % EXTRAS.length], { seated: true });
    P.root.position.set(C.x + x, BENCH - 0.47, C.z + side * 0.95);
    P.root.rotation.y = side > 0 ? Math.PI : 0; // facing the table
    P.r.hand.add(toolGeo('tankard', M));
    group.add(P.root);
    guests.push({ P, c, ph: rand01(seed, 'feast', i) * 6, side });
  }
  const labels = [{ pos: new THREE.Vector3(), title: 'The King', sub: 'Cheers!' }];
  for (const g of guests) if (g.c) labels.push({ g, ...castTag(g.c), pos: new THREE.Vector3() });
  // the King's banner guards behind his chair: named guards or knights when there are some (owner 2026-10-25)
  guards.forEach((g, k) => { if (story.escort?.[k]) labels.push({ ...castTag(story.escort[k]), pos: g.P.root.position.clone().add(new THREE.Vector3(0, 2.6, 0)) }); });
  const tmp = new THREE.Vector3();
  return {
    group,
    labels,
    banner: 'A feast for the King',
    focus: st.toWorld(C.x + 0.8, 1.1, C.z),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[TRIP, 'thud'], [TRIP + 0.09, 'splat'], [DOWN, 'thud'], [TOAST + 0.03, 'clang']].map(([b, k]) => [t0 + b * (t1 - t0), k]) },
    cam(u) {
      // along the table with the cooks; the King close, as he tastes; the whole table with the tankards up
      const w = (x, y, z) => st.toWorld(C.x + x, y, C.z + z);
      if (u < DOWN + 0.05) { const x = lerp(-LEN / 2 - 1.3, HX - 1.45, span(u, 0, DOWN - 0.05)), k = ease(span(u, DOWN - 0.08, DOWN)); return { pos: w(x + 1.7 - 1.75 * k, 1.75 + 0.2 * k, -6.1 + 1.0 * k), look: w(x + 0.1 + 0.1 * k, 1.62 - 0.3 * k, -1.4 + 0.9 * k), fov: 52 }; } // (before the cooks, who run at us)
      if (u < TOAST) { const k = ease(span(u, DOWN + 0.05, TOAST)); return { pos: w(HX - 1.95 + 0.25 * k, 1.8, -2.75), look: w(HX - 0.78, 1.2, 0.0), fov: 50 }; }
      const k = ease(span(u, TOAST, 1)); return { pos: w(HX - 1.35 - 0.3 * k, 2.3 + 0.1 * k, -4.7 - 0.3 * k), look: w(HX - 0.72, 1.35, 0), fov: 52 }; // (the King and those beside him, near)
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      const T = t1 - t0, u = clamp01((t - t0) / T), all = span(u, TOAST, TOAST + 0.03), hush = span(u, DOWN + 0.02, DOWN + 0.06) * (1 - all), gasp = span(u, TRIP, TRIP + 0.02) * (1 - span(u, TRIP + 0.14, TRIP + 0.17));
      // the cooks along the near bench, the board between them on their shoulders; the first one trips, the boar flies
      const run = span(u, 0, DOWN - 0.05), dx = lerp(-LEN / 2 - 1.3, HX - 1.45, run), since = (u - TRIP) * T, trip = since > 0 && since < 0.95 ? Math.sin(Math.PI * since / 0.95) : 0, set = ease(span(u, DOWN - 0.07, DOWN)), bx = lerp(dx, HX - 1.15, set), bz = lerp(-1.62, 0, set), by = lerp(1.62 - 0.38 * trip + 0.03 * Math.abs(Math.sin(t * 13)), TOP + 0.09, set);
      board.position.set(C.x + bx, by, C.z + bz); board.rotation.z = -0.3 * trip; board.visible = true; boar.position.copy(board.position); boar.position.y += 0.03 + 1.25 * Math.max(0, trip); boar.rotation.set(0, 0, since > 0 && since < 0.95 ? -Math.PI * 2 * ease(since / 0.95) : -0.02);
      cooks.forEach((P, i) => {
        const away = span(u, DOWN + 0.02, DOWN + 0.3), x = bx + (i ? -0.85 : 0.85) - 0.35 * set - 1.2 * away, z = lerp(-1.62, -1.42, set) - 0.7 * away; P.root.position.set(C.x + x, i === 0 ? -0.16 * trip : 0, C.z + z); P.root.rotation.y = Math.PI / 2 - (set > 0 ? 1.4 * set * (i ? -0.6 : 1) : 0); P.body.rotation.set(i === 0 ? 0.5 * trip : -0.12 * trip, 0, 0); stride(P, t * 13 + i * 2, run < 1 && !trip ? 0.62 : 0, { arms: false }); P.root.visible = u < DOWN + 0.05 || u > TOAST; if (u > TOAST) { P.root.position.set(C.x + HX - (i ? 2.6 : 1.0), 0.05 * Math.abs(Math.sin(t * 7 + i)), C.z + 1.95); P.root.rotation.y = Math.PI; } /* (they cheer behind the table) */
        if (set < 1) hands(P, V(0.22, by + 0.02 - P.root.position.y, 0.3 * (i ? 1 : -1)), V(-0.22, by + 0.02 - P.root.position.y, 0.3 * (i ? 1 : -1))); else hands(P, V(0.35, 1.9, 0.1), V(-0.35, 1.9, 0.1));
      });
      for (let i = 0; i < 26; i++) { const w = (t * 0.7 + i * 0.381) % 1; steam.put(i, v.copy(board.position).add(V(0.35 * Math.sin(i * 2.4), 0.55 + 0.75 * w, 0.18 * Math.cos(i * 2.4))), 0.07 + 0.1 * w, 0.26 * (1 - w) * (trip ? 0 : 1)); } steam.end();
      glow.position.set(C.x + (u > TOAST ? 0 : bx - 0.6), 2.7, C.z - 1.2); glow.intensity = 12;
      // the guests: eat; hands up at the fall; lean in and hold still; then the tankards, ale over the rim
      guests.forEach(({ P, ph }, i) => {
        const b = Math.sin(t * 9 + ph); P.body.rotation.set(0.05 + 0.06 * Math.sin(t * 5 + ph) * (1 - hush), 0, 0); P.root.position.y = BENCH - 0.47 + 0.09 * all * Math.max(0, b);
        if (all) hands(P, V(0.26, 1.72 + 0.09 * b, 0.32), V(-0.38, 1.2, 0.3)); else if (gasp > 0.3) hands(P, V(0.36, 1.68, 0.2), V(-0.36, 1.68, 0.2)); else if (hush > 0.3) { P.body.rotation.set(0.2, 0, 0); hands(P, V(0.12, 0.92, 0.45), V(-0.08, 1.05, 0.38)); } else hands(P, V(0.2, 0.98 + 0.28 * Math.max(0, Math.sin(t * 3 + ph)), 0.42 - 0.12 * Math.max(0, Math.sin(t * 3 + ph))), V(-0.22, 0.93, 0.42));
        if (!all) P.body.rotation.y = P.side * (u < DOWN ? clamp01((bx - (P.root.position.x - C.x)) * 0.5 + 0.5) * 0.9 - 0.45 : 0.55) * -1;
      });
      goblet.visible = all > 0; // (it hid his mouth while he ate)
      // the King: rubs his hands; takes the bite, chews, stops, thinks; and throws his arms up
      const up = ease(span(u, TASTE - 0.06, TASTE)), chew = u > TASTE && u < TASTE + 0.13, think = u >= TASTE + 0.13 && !all, b = Math.sin(t * 9), mouth = V(0.05, 1.27, 0.34), plate = V(0.18, 0.98, 0.55), tug = u > DOWN + 0.02 && u < TASTE - 0.06 ? Math.sin(Math.PI * 3 * span(u, DOWN + 0.02, TASTE - 0.06)) : 0, bite = chew ? Math.abs(Math.sin(Math.PI * 2.5 * span(u, TASTE, TASTE + 0.13))) : 0, at = all ? V(0.32, 1.85 + 0.07 * b, 0.2) : plate.lerp(mouth, up * (think ? 0.25 : 1 - 0.22 * bite)); K.body.rotation.set(chew ? 0.16 * (1 - bite) + 0.03 * Math.sin(t * 21) : think ? -0.05 : 0.04 + 0.2 * (1 - up) * (u > DOWN ? 1 : 0) - 0.3 * Math.max(0, tug), think ? 0.22 * Math.sin(t * 3) : 0, 0); K.root.position.y = BENCH - 0.47 + (all ? 0.16 * Math.abs(b) : 0);
      if (u < DOWN) hands(K, V(0.05 + 0.04 * Math.sin(t * 16), 1.05, 0.38), V(-0.24, 1.0, 0.4)); else hands(K, at, all ? V(-0.56, 1.62 - 0.07 * b, 0.26) : think ? V(-0.08, 0.95, 0.3) : u < TASTE - 0.06 ? V(-0.02, 1.0, 0.5) : V(-0.05, at.y - 0.04, at.z + 0.1));
      K.root.updateWorldMatrix(true, true); fork.visible = u > DOWN && u < TOAST + 0.25; fork.position.copy(group.worldToLocal(K.root.localToWorld(at.clone()))); fork.rotation.set(0, 0, all ? 0 : lerp(1.4, -0.5, up)); fork.children[1].scale.setScalar(1 - 0.42 * span(u, TASTE + 0.01, TASTE + 0.12)); // (three bites, and it is smaller)
      guards.forEach(({ P, flag }, k) => {
        P.r.g.rotation.set(-0.5, 0, 0);
        P.legs[0].rotation.x = P.legs[1].rotation.x = 0;
        flag.rotation.y = 0.15 * Math.sin(t * 2 + k);
      });
      group.updateMatrixWorld(true);
      labels[0].pos.copy(K.root.getWorldPosition(tmp)).add(new THREE.Vector3(0, 2.0, 0));
      for (const lb of labels) if (lb.g) lb.pos.copy(lb.g.P.root.getWorldPosition(tmp)).add(new THREE.Vector3(0, 1.75, 0));
    },
  };
}
