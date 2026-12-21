// The Dungeon escape the second time (owner 2026-12-21: an event that comes back is never told the same way twice running):
// no hole in the wall, three empty barrels. At night the prisoners climb into the empty barrels that go out in the morning;
// at noon three barrels with legs tiptoe across the market whenever the guard looks away; the guard sits down on one of them
// to eat, and it sneezes; the barrels tip over and roll away, the guards after them; and they roll all the way... back to
// the Dungeon's door, where three dizzy heads pop out. Comic: nobody gets hurt. The cast is escape.js's.
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { nod } from '../work.js';
import { person, stride, legPose, stage, flameMaterial, flicker, ease, clamp01, castPerson } from './common.js';
import { frameOf, mesh, put, still, look, tags, placeTags, loafGeo, breadMat, PRISONER, GUARD, FOLK, NIGHT, MORNING } from './escape.js';

export const BARREL_SHOTS = [['hide', 0, 4.5], ['tiptoe', 4.5, 9.5], ['sit', 9.5, 14], ['roll', 14, 19], ['back', 19, 23.5]];
const FOOTER = 'Subscribe to join the kingdom';
const lerp = THREE.MathUtils.lerp;
const span = (u, a, b) => clamp01((u - a) / (b - a));
const say = (at, a, b) => (t, t0, t1) => ((t - t0) / (t1 - t0) < at ? a : b);
const R = 0.46, H = 1.15; // a barrel

/** A barrel about its own middle: `g` its place, `spin` turned about the barrel's axis; feet for when it lies down. */
function barrel(M, parent) {
  const g = new THREE.Group(), spin = new THREE.Group(), lid = new THREE.Group(), feet = new THREE.Group();
  g.rotation.order = 'YXZ';
  const pts = [0, 0.25, 0.5, 0.75, 1].map((k) => new THREE.Vector2(R * (0.86 + 0.14 * Math.sin(Math.PI * k)), (k - 0.5) * H));
  const body = mesh(new THREE.LatheGeometry(pts, 14), M.wood, spin);
  body.material = M.wood.clone(); body.material.side = THREE.DoubleSide;
  mesh(cylGeo(R * 0.84, R * 0.84, 0.05, 14), M.woodDark, spin, 0, -H / 2 + 0.04, 0);
  for (const y of [-0.4, -0.16, 0.16, 0.4]) mesh(new THREE.TorusGeometry(R * (y > 0.3 || y < -0.3 ? 0.93 : 1.0), 0.022, 6, 20).rotateX(Math.PI / 2), M.iron, spin, 0, y, 0);
  mesh(boxGeo(0.12, H * 0.8, 0.05), M.woodDark, spin, 0, 0, R * 0.95); // a dark stave: the roll shows
  mesh(cylGeo(R * 0.85, R * 0.85, 0.06, 14), M.woodDark, lid, 0, H / 2 + 0.02, 0);
  mesh(boxGeo(0.3, 0.05, 0.08), M.wood, lid, 0, H / 2 + 0.07, 0);
  spin.add(lid);
  for (const s of [-1, 1]) mesh(boxGeo(0.15, 0.14, 0.3), M.gear || M.woodDark, feet, s * 0.15, -H / 2 - 0.05, 0.05);
  spin.add(feet);
  g.add(spin);
  parent.add(g);
  return {
    g, spin, lid, feet,
    /** Standing at (x, z), its foot at height y. */
    stand(x, z, y = 0, ry = 0) { g.position.set(x, y + H / 2, z); g.rotation.set(0, ry, 0); spin.rotation.y = 0; feet.visible = false; },
    /** Lying at (x, z), rolling toward (dx, dz), `d` metres rolled; `tip` 0 standing .. 1 on its side. */
    roll(x, z, dx, dz, d, tip = 1, y = 0) { g.position.set(x, y + lerp(H / 2, R, tip), z); g.rotation.set(0, Math.atan2(dx, dz), (Math.PI / 2) * tip); spin.rotation.y = -d / R; feet.visible = tip > 0.3; },
  };
}
const crewOf = (M, story, group, n = 3) => Array.from({ length: n }, (_, i) => { const P = person(M, PRISONER); group.add(P.root); return { P, c: story.prisoners?.[i] || null, i }; });
const guardsOf = (M, story, group, n) => Array.from({ length: n }, (_, i) => { const c = story.guards?.[i] || null, P = castPerson(M, c ? JOBS[c.job]?.color || GUARD : GUARD, c); group.add(P.root); return { P, c, i }; });
const spear = (M, P) => mesh(cylGeo(0.02, 0.02, 1.9, 5).translate(0, -0.2, 0.05), M.woodDark, P.r.hand);
/** In the barrel, only the legs under it. */
function legsOnly(P, on = true) { P.body.visible = !on; }

// ---- night: into the empty barrels
function hideShot({ story, M, buildings }) {
  const F = frameOf(buildings, 'dungeon');
  if (!F) return null;
  const { group } = F, room = new THREE.Group();
  room.position.y = -40;
  group.add(room);
  mesh(boxGeo(7, 0.2, 7, 3), M.stoneDark, room, 0, -0.1, 0);
  mesh(boxGeo(7, 0.2, 7), M.stoneDark, room, 0, 3.0, 0);
  mesh(boxGeo(7, 3, 0.4), M.stone, room, 0, 1.5, -2.6);
  for (const s of [-1, 1]) mesh(boxGeo(0.4, 3, 7), M.stone, room, s * 3.0, 1.5, 0);
  mesh(boxGeo(7, 3, 0.4), M.stone, room, 0, 1.5, 3.6);
  mesh(boxGeo(1.1, 2.1, 0.08), M.woodDark, room, 1.9, 1.05, -2.38); // the door they go out by
  for (const y of [0.4, 1.1, 1.8]) mesh(boxGeo(1.12, 0.08, 0.04), M.iron, room, 1.9, y, -2.33);
  mesh(boxGeo(0.7, 0.4, 0.05), new THREE.MeshBasicMaterial({ color: '#9fb4d8' }), room, -0.4, 2.4, -2.38).castShadow = false;
  for (const x of [-0.6, -0.4, -0.2]) mesh(boxGeo(0.03, 0.42, 0.04), M.iron, room, x, 2.4, -2.34);
  const moon = new THREE.PointLight('#8fa6d6', 3, 8, 1.5), lamp = new THREE.PointLight('#ffb366', 26, 11, 1.3);
  moon.position.set(-0.4, 2.2, -1.6); lamp.position.set(-1.6, 2.3, 2.0);
  room.add(moon, lamp);
  const flame = mesh(new THREE.ConeGeometry(0.05, 0.16, 6), flameMaterial('#ffc266'), room, -2.7, 1.9, 0.6);
  flame.castShadow = false;
  mesh(cylGeo(0.03, 0.03, 0.4, 6), M.woodDark, room, -2.74, 1.65, 0.6);
  const X = [-1.2, -0.05, 1.1], Z = -1.1, bs = X.map(() => barrel(M, room)), lids = bs.map((b) => { const l = b.lid; return l; });
  const crew = crewOf(M, story, room), labels = tags(crew);
  return {
    group, labels, banner: null, bannerAt: say(0.5, 'Three empty barrels...', '...and three prisoners.'), footer: FOOTER, phase: NIGHT, interior: true, focus: F.toWorld(0, -39, 0),
    cam: (u) => ({ pos: F.toWorld(0.7 - 0.6 * u, -37.95, 3.3 - 0.15 * u), look: F.toWorld(-0.05, -39.0, -1.2), fov: 70 }),
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0);
      flicker(flame, t, 1);
      lamp.intensity = 26 * (1 + 0.08 * Math.sin(t * 19));
      crew.forEach((x, i) => {
        const P = x.P, a = 0.08 + i * 0.24, hop = span(u, a, a + 0.12), sink = ease(span(u, a + 0.14, a + 0.26)), shut = ease(span(u, a + 0.27, a + 0.33));
        still(P);
        bs[i].stand(X[i], Z);
        put(P, X[i], lerp(Z + 1.05, Z, hop), 0, hop > 0 && sink <= 0 ? -1 : hop > 0 ? 1 : -1, hop <= 0 ? 0 : hop < 1 ? 0.12 + 1.25 * Math.sin(Math.PI * Math.min(1, hop * 0.75)) * 0.95 : lerp(0.12, -1.35, sink));
        if (hop > 0 && hop < 1) { legPose(P, 0, -1.3, 1.6); legPose(P, 1, -1.1, 1.5); }
        P.r.g.rotation.set(hop > 0 ? -3.0 : -0.9, 0, hop > 0 ? 0.12 : -0.2); P.l.g.rotation.set(hop > 0 ? -3.0 : -0.9, 0, hop > 0 ? -0.12 : 0.2);
        if (hop <= 0) look(P, 0.7 * Math.sin(t * 3 + i * 2));
        P.root.visible = shut < 0.6;
        // the lid: leaning on the barrel's side, then on
        lids[i].position.set(lerp(0, 0, shut), lerp(0.75, 0, shut), lerp(-0.62, 0, shut));
        lids[i].rotation.x = lerp(-1.35, 0, shut);
        lids[i].visible = true;
        if (shut >= 1 && u < a + 0.55) bs[i].g.rotation.z = 0.05 * Math.sin(t * 22); // settling down inside
      });
      for (const l of labels) {
        const y = l.x.P.root.visible ? l.x.P.root.position.y : -0.7;
        l.pos.set(X[l.x.i], Math.max(1.75, y + 2.3), l.x.P.root.position.z).add(room.position).applyMatrix4(group.matrix);
      }
    },
  };
}

// ---- noon: three barrels with legs, whenever the guard looks away
const Z0 = 2.6;
function marketSet({ story, M, buildings, seed }, nGuards) {
  const st = stage(buildings);
  if (!st) return null;
  const { group } = st;
  group.visible = false;
  const crew = crewOf(M, story, group), guards = guardsOf(M, story, group, nGuards), bs = crew.map(() => barrel(M, group));
  for (const x of guards) spear(M, x.P);
  const folk = FOLK.map((col, i) => { const P = person(M, col); group.add(P.root); return { P, i, r: (k) => rand01(seed, 'brl', i, k) }; });
  return { st, group, crew, guards, bs, folk, labels: [...tags(crew), ...tags(guards)] };
}
function tiptoeShot(args) {
  const S = marketSet(args, 1);
  if (!S) return null;
  const { st, group, crew, guards, bs, folk, labels } = S;
  // steps and stops: how far they are at u (m), and whether they walk
  const LEGS = [[0, 0.3], [0.46, 0.72], [0.9, 1.0]];
  const going = (u) => LEGS.some(([a, b]) => u >= a && u < b);
  const dist = (u) => LEGS.reduce((s, [a, b]) => s + clamp01((u - a) / (b - a)) * (b - a), 0) * 5.4;
  return {
    group, labels, banner: null, bannerAt: say(0.34, 'Since when do barrels have legs?', 'Nobody saw anything.'), footer: FOOTER, phase: MORNING, quietTown: true, low: true, focus: st.toWorld(0, 1, Z0),
    cam: (u) => ({ pos: st.toWorld(-0.7 + 1.6 * u, 1.7, Z0 + 7.0), look: st.toWorld(-0.9 + 2.0 * u, 1.15, Z0 - 0.4), fov: 52 }),
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0), go = going(u), d = dist(u);
      crew.forEach((x, i) => {
        const P = x.P, px = -0.9 - i * 1.35 + d, up = go ? 0.38 + 0.06 * Math.abs(Math.sin(t * 9 + i)) : 0;
        still(P);
        legsOnly(P);
        put(P, px, Z0, 1, 0);
        P.legs.forEach((l) => { l.visible = go; });
        if (go) stride(P, d * 5.5 + i, 0.5, { arms: false });
        bs[i].stand(px, Z0, up, Math.PI / 2);
        if (go) bs[i].g.rotation.z = 0.05 * Math.sin(t * 9 + i);
      });
      // the guard behind them, whistling; he turns round each time they stop
      const G = guards[0].P, back = u > 0.3 && u < 0.46 ? 1 : u > 0.72 && u < 0.9 ? 1 : 0;
      still(G);
      put(G, 0.9, Z0 - 2.6, back ? 0 : 0.35, back ? 1 : -1);
      G.r.g.rotation.set(-0.45, 0, -0.1);
      if (back) { look(G, 0.7 * Math.sin((u * (t1 - t0)) * 5)); G.l.g.rotation.set(-2.2, 0, 0.8); } // a hand over the eyes
      folk.forEach(({ P, i }) => {
        still(P);
        put(P, -6.5 + i * 1.9, Z0 - 4.6 - (i % 2) * 0.8, 0.2 * (i % 3 - 1), i === 2 || i === 5 ? 1 : -1);
        if (i === 2 && go) { P.r.g.rotation.set(-1.5, 0, 0); P.l.g.rotation.set(-2.4, 0, 0.7); } // a child of nobody: "Look!"
        else if (i % 2) P.r.g.rotation.set(-0.8 + 0.3 * Math.sin(t * 4 + i), 0, 0);
      });
      placeTags(labels, group, 2.05);
    },
  };
}

// ---- the guard's lunch: on the middle barrel
function sitShot(args) {
  const S = marketSet(args, 1);
  if (!S) return null;
  const { st, group, crew, guards, bs, folk, labels } = S, { M } = args, SNEEZE = 0.62;
  const loaf = mesh(loafGeo(), breadMat(M), guards[0].P.l.hand, 0, -0.1, 0.05);
  const X = [-1.5, 0, 1.5];
  return {
    group, labels, banner: null, bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < 0.4 ? 'A nice place for lunch' : u < SNEEZE ? 'Ah... ah...' : 'ATCHOO!'; }, footer: FOOTER, phase: MORNING, quietTown: true, low: true, focus: st.toWorld(0, 1, Z0),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + SNEEZE * (t1 - t0), 'ram']] },
    cam: (u) => ({ pos: st.toWorld(1.5 - 0.6 * u, 1.75, Z0 + 5.2 - 0.5 * u), look: st.toWorld(0, 1.25, Z0), fov: 50 }),
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0), G = guards[0].P, sit = ease(span(u, 0.1, 0.18)), boo = span(u, SNEEZE, SNEEZE + 0.14), ah = span(u, 0.4, SNEEZE);
      crew.forEach((x, i) => {
        still(x.P); legsOnly(x.P); x.P.legs.forEach((l) => { l.visible = false; });
        put(x.P, X[i], Z0, 0, 1);
        bs[i].stand(X[i], Z0);
        if (i === 1) {
          bs[i].g.position.y += 0.1 * ah * Math.abs(Math.sin(t * 7)) + 0.35 * Math.sin(Math.PI * boo);
          bs[i].g.rotation.z = 0.05 * ah * Math.sin(t * 25);
          bs[i].lid.position.y = 1.2 * Math.sin(Math.PI * span(u, SNEEZE, SNEEZE + 0.2)); bs[i].lid.rotation.z = 5 * span(u, SNEEZE, SNEEZE + 0.2);
        } else if (boo > 0 && u > SNEEZE + 0.2) bs[i].g.rotation.z = 0.06 * Math.sin(t * 28); // the others tremble
      });
      still(G);
      if (boo <= 0) {
        put(G, 0, Z0 + lerp(1.2, 0.12, sit), 0, 1, lerp(0, H - 0.52, sit) + 0.1 * ah * Math.abs(Math.sin(t * 7)));
        if (sit > 0) { legPose(G, 0, -1.45 * sit, 1.4 * sit); legPose(G, 1, -1.4 * sit, 1.25 * sit); }
        G.l.g.rotation.set(-1.7 - 0.5 * Math.abs(Math.sin(t * 5)), 0, 0.35); // eating
        G.r.g.rotation.set(-0.5, 0, -0.35);
        nod(G, ah > 0.3 ? 0.5 : 0.05 * Math.sin(t * 10)); // a look down between his knees
      } else {
        const j = span(u, SNEEZE, SNEEZE + 0.16);
        put(G, 0.35 * j, Z0 + 0.12 + 1.25 * j, u > SNEEZE + 0.2 ? -0.4 : 0, u > SNEEZE + 0.2 ? -1 : 1, lerp(H - 0.52, 0, j) + 1.1 * Math.sin(Math.PI * j));
        G.r.g.rotation.set(-2.8, 0, -0.5); G.l.g.rotation.set(-2.8, 0, 0.5);
        if (j < 1) { legPose(G, 0, -0.9, 0.6); legPose(G, 1, 0.5, 0.6); }
        if (u > SNEEZE + 0.24) { G.r.g.rotation.set(-0.5, 0, -0.2); G.l.g.rotation.set(-1.55, 0, 0); } // pointing at it
      }
      loaf.visible = u < SNEEZE;
      folk.forEach(({ P, i }) => { still(P); put(P, -6.5 + i * 1.9, Z0 - 4.6 - (i % 2) * 0.8, 0, boo > 0 ? 1 : -1); if (boo > 0) P.r.g.rotation.set(i % 2 ? -1.5 : -2.6, 0, -0.2); });
      placeTags(labels, group, 2.05);
      for (const l of labels) if (l.x.P === crew[1].P) l.hidden = boo <= 0; // (the guard sits there)
    },
  };
}

// ---- tipped over and off they roll
function rollShot(args) {
  const S = marketSet(args, 3);
  if (!S) return null;
  const { st, group, crew, guards, bs, folk, labels } = S;
  let T = 5;
  const lead = (u) => -7 + 17 * (u * u * 0.35 + u * 0.65);
  return {
    group, labels, banner: null, bannerAt: say(0.45, 'Stop those barrels!', 'They can not stop!'), footer: FOOTER, phase: MORNING, quietTown: true, focus: st.toWorld(0, 1, 3),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [[t0 + 0.04 * (t1 - t0), 'ram'], [t0 + 0.08 * (t1 - t0), 'ram'], [t0 + 0.13 * (t1 - t0), 'ram']] },
    setWindow(t0, t1) { T = t1 - t0; },
    cam: (u) => { const x = lead(u); return { pos: st.toWorld(x + 2.6, 1.9, Z0 + 6.8), look: st.toWorld(x - 1.5, 0.95, Z0 - 0.2), fov: 56 }; },
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / T, x0 = lead(u);
      crew.forEach((x, i) => {
        const d = x0 - i * 1.45, z = Z0 + 0.25 * (i - 1) + 0.25 * Math.sin(d * 0.6 + i), tip = ease(span(u, 0.02 + i * 0.04, 0.1 + i * 0.04));
        still(x.P); legsOnly(x.P); x.P.legs.forEach((l) => { l.visible = false; });
        put(x.P, d, z, 1, 0);
        bs[i].roll(d, z, 1, 0, d + 9, tip, 0.12 * Math.abs(Math.sin(d * 1.6 + i)));
      });
      guards.forEach((x, i) => {
        const P = x.P, d = x0 - 4.6 - i * 1.1 - 1.2 * u;
        still(P);
        put(P, d, Z0 + (i % 2 ? 0.7 : -0.5), 1, 0);
        stride(P, d * 2.6 + i, 0.85);
        P.l.g.rotation.set(-1.7, 0, 0); // reaching after them
        P.body.rotation.x = 0.2;
      });
      // the town jumps out of the way, on both sides
      folk.forEach(({ P, i }) => {
        const px = -5 + i * 2.1, near = clamp01(1 - Math.abs(px - x0 + 0.6) / 2.2), past = x0 > px - 1.6;
        still(P);
        const j = past ? 1 - near : near;
        put(P, px, Z0 - 0.7 - 1.7 * ease(past ? 1 : near), past ? 1 : -1, past ? 0 : 0.3, 0.55 * Math.sin(Math.PI * clamp01(near)));
        P.r.g.rotation.set(-2.8 * Math.max(near, past ? 0.55 : 0), 0, -0.4); P.l.g.rotation.set(-2.8 * near, 0, 0.4);
        void j;
      });
      placeTags(labels, group, 1.75);
    },
  };
}

// ---- and they roll... back to the Dungeon's door
function backShot({ story, M, buildings }) {
  const F = frameOf(buildings, 'dungeon');
  if (!F) return null;
  const { group } = F, crew = crewOf(M, story, group), guards = guardsOf(M, story, group, 3), bs = crew.map(() => barrel(M, group)), labels = [...tags(crew), ...tags(guards)];
  for (const x of guards) spear(M, x.P);
  const X = [-1.3, 0, 1.3], STOP = 2.4;
  return {
    group, labels, banner: null, bannerAt: say(0.4, 'Wait. Is that the Dungeon?', 'All the way back home.'), footer: FOOTER, phase: MORNING, quietCastle: true, low: true, focus: F.toWorld(0, 1.2, 2),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [0.2, 0.27, 0.34].map((k) => [t0 + k * (t1 - t0), 'ram']) },
    cam: (u) => ({ pos: F.toWorld(2.4 - 0.8 * u, 1.85, 8.6 - 0.7 * u), look: F.toWorld(0, 1.05, 2.0), fov: 54 }),
    update(t, t0, t1) {
      group.visible = t >= t0 && t < t1;
      if (!group.visible) return;
      const u = (t - t0) / (t1 - t0);
      crew.forEach((x, i) => {
        const P = x.P, hit = 0.2 + i * 0.07, k = span(u, hit - 0.24, hit), z = lerp(10.5, STOP, k), rise = ease(span(u, hit + 0.04, hit + 0.14)), pop = ease(span(u, 0.46 + i * 0.06, 0.54 + i * 0.06));
        still(P);
        if (rise <= 0) bs[i].roll(X[i], z, 0, -1, 10.5 - z);
        else bs[i].roll(X[i], STOP, 0, -1, 8.1, 1 - rise);
        bs[i].feet.visible = rise < 0.5;
        legsOnly(P, pop <= 0);
        P.legs.forEach((l) => { l.visible = false; });
        // up out of the barrel to the waist, the lid on his head, going round and round
        put(P, X[i], STOP, 0, 1, lerp(-0.9, 0.08, pop));
        P.r.g.visible = P.l.g.visible = pop > 0.9;
        P.r.g.rotation.set(-1.0, 0, -0.9); P.l.g.rotation.set(-1.0, 0, 0.9); // the hands on the rim
        P.body.rotation.set(0.12 * Math.sin(t * 4 + i), 0, 0.14 * Math.cos(t * 4 + i));
        look(P, 0.6 * Math.sin(t * 4 + i * 2));
        bs[i].lid.visible = pop <= 0;
        P.root.visible = pop > 0;
      });
      guards.forEach((x, i) => {
        const P = x.P, run = ease(span(u, 0.34, 0.6));
        still(P);
        put(P, lerp([-8, 8, 9][i], [-2.5, 2.5, 3.2][i], run), lerp([5, 4.4, 2.6][i], [3.0, 3.1, 1.9][i], run), [1, -1, -1][i], -0.2);
        if (run > 0 && run < 1) stride(P, u * 40, 0.7);
        else if (run >= 1) { P.body.rotation.x = 0.16 * Math.abs(Math.sin(t * 9 + i)); P.l.g.rotation.set(-1.5, 0, 0); } // laughing, pointing
        P.root.visible = u > 0.3;
      });
      placeTags(labels, group, 2.3);
      for (const l of labels) l.hidden = !l.x.P.root.visible;
    },
  };
}

const SHOTS = { hide: hideShot, tiptoe: tiptoeShot, sit: sitShot, roll: rollShot, back: backShot };
/** One shot of the second escape. */
export function barrelShot(args) {
  const f = SHOTS[args.story.shot];
  return f ? f(args) : null;
}
