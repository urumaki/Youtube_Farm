// The tavern interior: a warm room inside the tavern building with a bar, barkeepers, tables full of
// drinking villagers, a fireplace and a candle chandelier. Named villagers sit in the most visible
// seats and get name tags. Everything is in the tavern lot's local frame (x along the 13 m front,
// z across the 9 m depth, y up from the foundation) and is a pure function of t.
import * as THREE from 'three';
import { rand01 } from '../../sim/prng.js';
import { JOBS } from '../../sim/tiers.js';
import { Builder, boxGeo, cylGeo } from './kit.js';
import { rig, nod, toolGeo, lute } from './work.js';
import { reach } from './stories/masterpiece.js';
import { hound } from './beasts.js';
import { TAVERN } from './indooracts.js';

const F = 0.3; // floor top above the lot level (above the neighbouring bakery's pad)
const HX = 6.3, HZ = 4.3, CEIL = 3.5; // inner half sizes and ceiling height
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const PATRON_COLORS = ['#7b3b2a', '#3f5a7a', '#5d6b35', '#8a6a3a', '#6a4a6e', '#9a8a6a', '#4a6a64', '#a0522d', '#56606e', '#7a5a4a'];

/** The bard's left hand on the neck of the lute, sliding from note to note. */
function onNeck(P, t) {
  const k = 0.42 + 0.07 * Math.sin(t * 2.1);
  P.body.updateMatrix();
  reach(P, 'l', new THREE.Vector3(0.08 - 1.1 * k, 0.5 + 0.785 * k, 0.33).applyMatrix4(P.body.matrix));
}

// tables (centre x, z); a bench on each long side, two seats per bench

export const TABLES = [[-2.2, -1.2], [1.2, -1.0], [-1.0, 2.2], [1.8, 2.4]];
const BAR_X = 3.5;
const SITTERS = 14;

/** The name tags of people who move (`P`: their rig, `h`: how high over the feet). */
export function follow(labels, toWorld) { for (const l of labels) if (l.P) l.pos.copy(toWorld(l.P.root.position.x, l.P.root.position.y + l.h, l.P.root.position.z)); }

/**
 * @param item     buildings.items.tavern (its group carries the lot transform)
 * @param patrons  [{ name, job }] named villagers drinking at the tables
 * @param keepers  [{ name, job }] named innkeepers/brewers behind the bar (up to 2)
 * @param bar      the shot of one innkeeper or brewer at work (owner 2026-10-23): no small name tags (the shot's own big
 *                 label names them), a closer camera on the bar, and `guest` ({ name, job } or null) standing at the counter
 * @param minstrel the shot of one bard at work (owner 2026-10-23): { name } plays in the corner by the fireplace, no small
 *                 name tags, a camera on them
 * @param musician { name, job }: the named villager who plays the lute in the corner when no named bard drinks here
 *                 (owner 2026-10-23: the one playing has a name too)
 * @param act       what goes on tonight (indooracts.js TAVERN: 'wrestle', 'dance'...); null: the quiet evening
 * @param freeTable the index of a table (TABLES) left empty for a story (the pie eating contest, stories/pies.js)
 */
export function buildTavernInterior({ item, M, seed, patrons = [], keepers = [], bar = false, guest = null, minstrel = null, musician = null, freeTable = -1, act = null }) {
  const A = TAVERN[act] || null, skip = A?.skip || [], cast = [];
  if (minstrel) patrons = [{ name: minstrel.name, job: 'bard' }];
  const group = new THREE.Group();
  item.group.add(group);
  const toWorld = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(item.group.matrix);
  const mats = {
    ...M,
    daylight: new THREE.MeshBasicMaterial({ color: '#dfe8ef' }),
    candle: new THREE.MeshStandardMaterial({ color: '#efe3c4', roughness: 0.6 }),
    bottleG: new THREE.MeshStandardMaterial({ color: '#2f5a3a', roughness: 0.15, metalness: 0.1 }),
    bottleB: new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.15, metalness: 0.1 }),
  };

  // ---------------------------------------------------------------- the room
  const b = new Builder();
  b.add('woodDark', boxGeo(2 * HX, F, 2 * HZ, 2), 0, F / 2, 0); // plank floor (thick: the bakery's foundation pad pokes into the room)
  b.add('plaster', boxGeo(2 * HX, 0.15, 2 * HZ), 0, CEIL + 0.07, 0); // ceiling
  for (let x = -5; x <= 5; x += 2.5) b.add('woodDark', boxGeo(0.28, 0.3, 2 * HZ), x, CEIL - 0.15, 0); // ceiling beams
  // walls: plaster above a dark wood wainscot, timber posts
  for (const s of [-1, 1]) {
    b.add('plaster', boxGeo(2 * HX, CEIL, 0.1), 0, CEIL / 2, s * (HZ + 0.05));
    b.add('plaster', boxGeo(0.1, CEIL, 2 * HZ), s * (HX + 0.05), CEIL / 2, 0);
    b.add('wood', boxGeo(2 * HX, 1.0, 0.06), 0, F + 0.5, s * (HZ - 0.02));
    b.add('wood', boxGeo(0.06, 1.0, 2 * HZ), s * (HX - 0.02), F + 0.5, 0);
    for (let x = -HX + 0.15; x <= HX; x += 2.1) b.add('woodDark', boxGeo(0.22, CEIL, 0.12), x, CEIL / 2, s * (HZ - 0.04));
    for (let z = -HZ + 0.15; z <= HZ; z += 2.1) b.add('woodDark', boxGeo(0.12, CEIL, 0.22), s * (HX - 0.04), CEIL / 2, z);
  }
  // front wall: three windows with daylight (they match the outside windows) and the door
  for (const x of [-5, 0, 5]) {
    b.add('daylight', boxGeo(1.0, 1.3, 0.04), x, 2.2, -HZ + 0.02);
    b.add('woodDark', boxGeo(1.2, 0.1, 0.12), x, 2.2 - 0.7, -HZ + 0.05); b.add('woodDark', boxGeo(1.2, 0.1, 0.12), x, 2.2 + 0.7, -HZ + 0.05);
    b.add('woodDark', boxGeo(0.08, 1.3, 0.1), x, 2.2, -HZ + 0.05);
  }
  // the door, a mesh of its own: the brawl swings its own leaf open in its place and hides this one (stories/brawl.js)
  const door = new THREE.Mesh(boxGeo(1.5, 2.5, 0.12), M.woodDark);
  door.position.set(1.5, F + 1.25, -HZ + 0.06);
  door.castShadow = door.receiveShadow = true;
  // a royal banner on the back wall
  b.add('cloth', new THREE.PlaneGeometry(1.4, 2.0).rotateY(Math.PI), -0.6, 2.2, HZ - 0.08);

  // fireplace on the front face of the chimney stack (the stack stands at x -4.5, z 1.5 in the building)
  const fx = -4.5, fz = 0.9 - 0.02;
  b.add('stoneDark', boxGeo(1.6, 1.2, 0.3), fx, F + 0.6, fz - 0.15);
  b.add('iron', boxGeo(0.9, 0.75, 0.32), fx, F + 0.47, fz - 0.14); // dark firebox
  b.add('woodDark', boxGeo(1.9, 0.14, 0.45), fx, F + 1.25, fz - 0.2); // mantel
  for (let i = 0; i < 3; i++) b.add('wood', cylGeo(0.07, 0.07, 0.6, 6).rotateZ(Math.PI / 2), fx + (i - 1) * 0.05, F + 0.18 + i * 0.07, fz - 0.25 - i * 0.04);
  b.add('ember', boxGeo(0.6, 0.06, 0.25), fx, F + 0.14, fz - 0.25);
  for (const x of [-0.5, 0.5]) b.add('iron', cylGeo(0.06, 0.07, 0.22, 8), fx + x, F + 1.43, fz - 0.2); // pots on the mantel

  // the bar: a long counter across the room, shelves and barrels behind it
  b.add('woodDark', boxGeo(0.7, 1.05, 6.2), BAR_X, F + 0.52, 0);
  b.add('wood', boxGeo(0.9, 0.08, 6.4), BAR_X - 0.05, F + 1.09, 0);
  if (bar) { // the barkeeper's own shot: the barrel lies along the counter on a stand, its tap toward him, so that the pouring is seen
    b.add('woodDark', boxGeo(0.5, 0.16, 0.55), BAR_X + 0.1, F + 1.21, -0.12);
    b.add('wood', cylGeo(0.3, 0.3, 0.6, 16).rotateX(Math.PI / 2), BAR_X + 0.1, F + 1.59, -0.12);
    for (const z of [-0.34, 0.1]) b.add('iron', cylGeo(0.306, 0.306, 0.05, 16).rotateX(Math.PI / 2), BAR_X + 0.1, F + 1.59, z);
    b.add('iron', cylGeo(0.03, 0.03, 0.18, 8).rotateX(Math.PI / 2), BAR_X + 0.1, F + 1.5, -0.5); b.add('iron', cylGeo(0.012, 0.012, 0.14, 6), BAR_X + 0.1, F + 1.57, -0.54);
  }
  for (const z of bar ? [2.6] : [-0.5, 2.6]) { // tap barrels on the counter, clear of the barkeepers seen from the door
    b.add('wood', cylGeo(0.3, 0.3, 0.6, 12).rotateZ(Math.PI / 2), BAR_X + 0.1, F + 1.43, z);
    b.add('iron', cylGeo(0.035, 0.035, 0.2, 6).rotateZ(Math.PI / 2), BAR_X + 0.47, F + 1.37, z);
  }
  for (const y of [1.45, 2.15]) {
    b.add('woodDark', boxGeo(0.35, 0.06, 4.2), HX - 0.2, y, 0);
    for (let i = 0; i < 9; i++) {
      const z = -1.8 + i * 0.45, k = i % 3;
      if (k === 0) b.add('bottleG', cylGeo(0.06, 0.07, 0.3, 8), HX - 0.22, y + 0.18, z);
      else if (k === 1) b.add('bottleB', cylGeo(0.05, 0.07, 0.26, 8), HX - 0.22, y + 0.16, z);
      else b.add('wood', cylGeo(0.08, 0.075, 0.18, 10), HX - 0.22, y + 0.12, z);
    }
  }
  for (const [z0, dir] of [[-3.6, 1], [3.6, -1]]) { // stacked barrels in the corners behind the bar
    for (let i = 0; i < 3; i++) b.add('wood', cylGeo(0.36, 0.36, 0.85, 12).rotateX(Math.PI / 2), HX - 0.5 - i * 0.75, F + 0.36, z0);
    for (let i = 0; i < 2; i++) b.add('wood', cylGeo(0.36, 0.36, 0.85, 12).rotateX(Math.PI / 2), HX - 0.87 - i * 0.75, F + 1.0, z0);
    b.add('woodDark', boxGeo(2.4, 0.06, 0.9), HX - 1.25, F + 0.02, z0 + dir * 0.05);
  }

  // tables, benches, candles
  const candles = [];
  for (const [k, [tx, tz]] of TABLES.entries()) {
    if (skip.includes(k)) continue; // (the floor is clear for tonight's act)
    b.add('wood', boxGeo(1.9, 0.09, 0.95), tx, F + 0.78, tz);
    for (const s of [-1, 1]) {
      b.add('woodDark', boxGeo(0.1, 0.74, 0.7), tx + s * 0.75, F + 0.37, tz);
      b.add('wood', boxGeo(1.8, 0.07, 0.32), tx, F + 0.43, tz + s * 0.78);
      for (const k of [-1, 1]) b.add('woodDark', boxGeo(0.08, 0.4, 0.26), tx + k * 0.75, F + 0.2, tz + s * 0.78);
    }
    b.add('candle', cylGeo(0.035, 0.04, 0.16, 8), tx + 0.25, F + 0.9, tz + 0.1);
    candles.push(new THREE.Vector3(tx + 0.25, F + 1.02, tz + 0.1));
    b.add('iron', cylGeo(0.12, 0.14, 0.03, 10), tx + 0.25, F + 0.83, tz + 0.1);
    b.add('wood', boxGeo(0.4, 0.05, 0.28), tx - 0.4, F + 0.84, tz); // a board of bread and cheese
    b.add('hay', new THREE.SphereGeometry(0.11, 8, 6).scale(1.4, 0.7, 1), tx - 0.45, F + 0.9, tz);
  }
  // chandelier: an iron ring of candles hanging from the middle beam
  const CH = new THREE.Vector3(-0.5, CEIL - 0.85, 0.5);
  b.add('iron', new THREE.TorusGeometry(0.6, 0.03, 6, 24).rotateX(Math.PI / 2), CH.x, CH.y, CH.z);
  for (let i = 0; i < 4; i++) b.add('iron', cylGeo(0.012, 0.012, 0.85, 4).rotateZ(0.6 * Math.cos(i * Math.PI / 2)).rotateX(0.6 * Math.sin(i * Math.PI / 2)), CH.x + 0.3 * Math.cos(i * Math.PI / 2), CH.y + 0.4, CH.z + 0.3 * Math.sin(i * Math.PI / 2));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, x = CH.x + Math.cos(a) * 0.6, z = CH.z + Math.sin(a) * 0.6;
    b.add('candle', cylGeo(0.03, 0.035, 0.14, 8), x, CH.y + 0.09, z);
    candles.push(new THREE.Vector3(x, CH.y + 0.2, z));
  }
  const room = b.build(mats);
  group.add(room, door);

  // flames: candles and the hearth flicker by scaling small cones
  const flames = [];
  const flameGeo = new THREE.ConeGeometry(0.03, 0.09, 6).translate(0, 0.045, 0);
  candles.forEach((p, i) => {
    const m = new THREE.Mesh(flameGeo, M.flame);
    m.position.copy(p);
    group.add(m);
    flames.push({ m, k: i, base: 1 });
  });
  const hearthGeo = new THREE.ConeGeometry(0.16, 0.5, 7).translate(0, 0.25, 0);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(hearthGeo, M.flame);
    m.position.set(fx + (i - 1) * 0.22, F + 0.16, fz - 0.26);
    group.add(m);
    flames.push({ m, k: 100 + i, base: 1.4 - Math.abs(i - 1) * 0.4 });
  }

  // warm light sources, switched on only while the camera is inside (see update)
  const lights = [
    { l: new THREE.PointLight('#ff9a48', 0, 9, 1.6), p: [fx, F + 0.8, fz - 0.8], i: 11 },
    { l: new THREE.PointLight('#ffc27a', 0, 11, 1.6), p: [CH.x, CH.y - 0.1, CH.z], i: A ? 6 : 16 }, // (an act's crowd stands right under it: white faces, 2026-12-26)
    { l: new THREE.PointLight('#ffb866', 0, 8, 1.6), p: [BAR_X + 0.2, CEIL - 0.6, -0.2], i: bar ? 5 : 12 },
    ...(bar ? [{ l: new THREE.PointLight('#ffd9a0', 0, 6, 1.4), p: [BAR_X + 1.5, F + 1.75, -2.2], i: 7 }] : []) // the barkeeper's own shot: he and his hands in the light,
  ];
  if (A) lights.push({ l: new THREE.PointLight('#ffdcae', 0, 8, 1.3), p: [0.2, F + 2.5, -3.0], i: 15 }); // tonight's act seen from the front
  if (bar) { // on the counter before him: a candle on a dish, two empty mugs, coins (its bare dark front was a third of the picture: the critic, 2026-12-27)
    const put = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(BAR_X + x, F + 1.13 + y, z); o.castShadow = true; group.add(o); return o; }, tallow = new THREE.MeshStandardMaterial({ color: '#f3e6c4', roughness: 0.7 }), flame = new THREE.MeshBasicMaterial({ color: '#ffd27a' });
    put(cylGeo(0.09, 0.07, 0.025, 18), M.iron, -0.36, 0.012, -1.56); put(cylGeo(0.032, 0.036, 0.17, 14), tallow, -0.36, 0.1, -1.56); put(new THREE.SphereGeometry(0.02, 10, 8).scale(1, 2.2, 1), flame, -0.36, 0.225, -1.56).castShadow = false;
    for (const [x, z] of [[-0.3, -0.35], [-0.38, -0.56]]) { const m = toolGeo('tankard', M); m.position.set(BAR_X + x, F + 1.13 + 0.1, z); if (m.children[1]) m.children[1].visible = false; group.add(m); }
    for (let i = 0; i < 5; i++) put(cylGeo(0.03, 0.03, 0.01, 14), M.gold, -0.4 + 0.05 * (i % 3), 0.006 + 0.01 * (i > 2), -1.0 + 0.055 * (i % 2) + 0.02 * i);
    lights.push({ l: new THREE.PointLight('#ffb866', 0, 4, 1.4), p: [BAR_X - 0.75, F + 1.5, -1.5], i: 1.8 });
  }
  if (bar) lights.push({ l: new THREE.PointLight('#ffc98a', 0, 5, 1.3), p: [BAR_X - 1.7, F + 0.7, -1.2], i: 4.2 }); // the counter's front, half the picture, was black
  if (minstrel) lights.push({ l: new THREE.PointLight('#ffd9a0', 0, 8, 1.3), p: [-2.6, F + 2.4, 1.2], i: 13 }); // the bard, the dog and the corner in the light
  for (const { l, p } of lights) { l.position.set(...p); l.visible = false; group.add(l); }

  // ---------------------------------------------------------------- people
  const labels = [];
  const people = [];
  // seats: far benches (facing the camera) first, then the near ones
  const seats = [];
  for (const side of [1, -1]) for (const [k, [tx, tz]] of TABLES.entries()) for (const dx of [-0.45, 0.45]) if (k !== freeTable && !skip.includes(k)) seats.push({ x: tx + dx, z: tz + side * 0.78, face: side > 0 ? Math.PI : 0 });
  // a bard plays in the corner by the fireplace: a named bard when one is among the patrons, else `musician`, else a
  // travelling one
  const bardIdx = patrons.findIndex((p) => p.job === 'bard');
  const bard = bardIdx >= 0 ? patrons[bardIdx] : musician;
  if (bardIdx >= 0) patrons = patrons.filter((p, i) => i !== bardIdx);
  if (A) { cast.push(...patrons.slice(0, A.cast)); patrons = patrons.slice(cast.length); } // the first ones play tonight's act
  // owner 2026-10-23: more names at the tables (14 of the 16 seats taken)
  const total = Math.min(SITTERS, seats.length), nAnon = total - Math.min(patrons.length, total);
  const sitters = [...patrons.slice(0, total).map((p) => ({ ...p, named: true }))];
  for (let i = 0; i < nAnon; i++) sitters.push({ name: null, job: null });
  // spread the anonymous drinkers over the free seats, deterministically
  const free = seats.map((s, i) => i).slice(patrons.length);
  const order = free.map((i) => ({ i, r: rand01(seed, 'tavern-seat', i) })).sort((a, c) => a.r - c.r).map((o) => o.i);
  sitters.forEach((p, n) => {
    const s = seats[p.named ? n : order[n - patrons.length]];
    if (!s) return;
    const color = p.job ? JOBS[p.job]?.color || '#7a6a55' : PATRON_COLORS[Math.floor(rand01(seed, 'tavern-color', n) * PATRON_COLORS.length)];
    const P = rig(M, color, { seated: true });
    P.root.position.set(s.x, F, s.z);
    P.root.rotation.y = s.face;
    P.r.hand.add(toolGeo('tankard', M));
    group.add(P.root);
    people.push({ P, kind: 'drinker', period: 4.2 + rand01(seed, 'tavern-period', n) * 2.6, offset: rand01(seed, 'tavern-off', n) * 6, talk: rand01(seed, 'tavern-talk', n) });
    if (p.named) labels.push({ pos: toWorld(s.x, F + 2.0, s.z), title: p.name, sub: JOBS[p.job]?.label || p.job });
  });
  {
    const B = rig(M, JOBS.bard.color);
    const at = A?.bardAt || [-4.2, 0, 2.9];
    B.root.position.set(at[0], F + at[1], at[2]);
    B.root.rotation.y = A?.bardAt ? Math.PI : 2.5; // facing the door corner, where the camera ends up
    B.body.add(lute(M));
    group.add(B.root);
    people.push({ P: B, kind: 'bard', y: F + at[1] });
    if (minstrel) { // the inn's dog sings along, and he does not like it (2026-12-27, the critic: dark and still)
      const D = hound({ coat: '#8a5a32' }); D.g.scale.setScalar(1.25); D.g.position.set(-3.55, F, 2.4); D.g.rotation.y = 2.5 - 1.5; group.add(D.g); const jaw = new THREE.Group(), cream = new THREE.MeshStandardMaterial({ color: '#a8987f', roughness: 0.95 }); jaw.position.set(0, -0.045, 0.07); jaw.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.08, 6, 12).rotateX(Math.PI / 2).scale(1.1, 0.6, 1).translate(0, -0.012, 0.06), cream), new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.06, 6, 10).rotateX(Math.PI / 2).scale(1, 0.5, 1).translate(0, 0.012, 0.062), new THREE.MeshStandardMaterial({ color: '#c8485a', roughness: 0.7 }))); D.head.add(jaw);
      people.push({ P: B, kind: 'duet', pose: (t, t0) => {
        const c = (t - t0) % 3.6, howl = Math.min(1, Math.max(0, (c - 0.7) / 0.2)) * Math.min(1, Math.max(0, (3.3 - c) / 0.2)), cross = ease(Math.min(1, Math.max(0, (c - 1.7) / 0.25))) * Math.min(1, Math.max(0, (3.4 - c) / 0.2));
        D.head.rotation.x = (-1.0 - 0.22 * Math.sin(t * 9.5)) * howl; D.g.rotation.x = -0.22 * howl; D.tail.rotation.z = 0.5 * Math.sin(t * 13); jaw.rotation.x = (0.6 + 0.2 * Math.sin(t * 9.5)) * howl; jaw.visible = howl > 0.05;
        B.body.rotation.y += -0.4 * cross; nod(B, 0.3 * cross); B.head.rotation.y = B.hat.rotation.y = -0.55 * cross; onNeck(B, t); B.root.position.y = F + 0.06 * Math.abs(Math.sin(t * 6)) * (1 - cross);
      } });
    }
    if (bard && !minstrel) labels.push({ pos: toWorld(at[0], F + at[1] + 2.3, at[2]), title: bard.name, sub: bard.job === 'bard' ? JOBS.bard.label : 'Bard tonight' });
  }
  // barkeepers behind the counter, facing the room: one pours from the tap, one wipes the counter
  const barSpots = [{ z: -1.5, kind: 'pour' }, { z: 1.3, kind: 'wipe' }];
  barSpots.forEach((spot, i) => {
    const k = keepers[i];
    const P = rig(M, k ? JOBS[k.job]?.color || '#a0522d' : '#a0522d');
    P.root.position.set(BAR_X + 0.75, F, spot.z);
    P.root.rotation.y = -Math.PI / 2;
    if (spot.kind === 'pour' && !bar) P.r.hand.add(toolGeo('tankard', M));
    else if (spot.kind !== 'pour') P.r.hand.add(new THREE.Mesh(boxGeo(0.22, 0.04, 0.16), M.clothIvory)); // the rag
    group.add(P.root);
    people.push({ P, kind: spot.kind });
    if (bar && spot.kind === 'pour') { // his own shot: he stands at the barrel, the ale runs into the mug, the mug goes over the counter (2026-12-24: he held a mug, nothing was poured)
      P.root.position.z = -0.8; /* (near the barrel: his arm was a pole) */
      const mug = toolGeo('tankard', M), ale = new THREE.Mesh(cylGeo(0.026, 0.032, 1, 10).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: '#ffc23a', roughness: 0.3, emissive: '#a86a10', emissiveIntensity: 0.5 })), foam = mug.children[1];
      P.root.add(mug); ale.position.set(BAR_X + 0.1, F + 1.49, -0.57); group.add(ale);
      people[people.length - 1].kind = 'tap';
      people[people.length - 1].pose = (t) => {
        const c = (t / 3.0) % 1, on = c < 0.5, give = c < 0.5 ? 0 : c < 0.66 ? ease((c - 0.5) / 0.16) : c < 0.9 ? 1 : 1 - ease((c - 0.9) / 0.1);
        const at = new THREE.Vector3(0.23, 1.2, 0.53).lerp(new THREE.Vector3(-0.2, 1.27, 0.6), give); at.y += 0.12 * Math.sin(Math.PI * give);
        P.body.rotation.set(0.04 + 0.14 * give, 0.6 * (1 - give), 0); reach(P, 'l', at.clone().add(new THREE.Vector3(-0.085, 0.02, 0))); mug.position.copy(at); /* (his hand on its side all the way) */ mug.rotation.set(0, 0, 0);
        reach(P, 'r', new THREE.Vector3(0.34, 1.62, 0.6).lerp(new THREE.Vector3(0.42, 1.18, 0.45), give)); // the hand on the tap's side turns it (the other one, across, was a bar before the face)
        nod(P, -0.12 * (1 - give) - 0.32 * give); if (P.hat) { const a = P.hat.rotation.x, b = a - 0.42, y = 1.24; P.hat.rotation.x = b; P.hat.position.y += y * (Math.cos(a) - Math.cos(b)); P.hat.position.z += y * (Math.sin(a) - Math.sin(b)); } /* (the cap pushed back about the middle of the head: it hid his whole face) */ ale.visible = on; ale.scale.y = 0.31 - 0.12 * Math.min(1, c / 0.5); if (foam) foam.visible = !on || c > 0.3;
      };
    }
    if (k && !bar) labels.push({ pos: toWorld(BAR_X + 0.75, F + 2.45, spot.z), title: k.name, sub: JOBS[k.job]?.label || k.job });
  });
  // a visitor at the counter, tankard in hand, facing the barkeeper
  if (guest) {
    const G = rig(M, JOBS[guest.job]?.color || '#7a6a55');
    G.root.position.set(BAR_X - 0.75, F, -0.85);
    G.root.rotation.y = Math.PI / 2 - 0.35;
    G.r.hand.add(toolGeo('tankard', M));
    group.add(G.root);
    people.push({ P: G, kind: 'guest' });
  }

  // tonight's act on the clear floor (indooracts.js)
  const play = A?.build({ group, M, F, seed, cast, labels, people }) || null;

  // ---------------------------------------------------------------- camera
  // along the front wall from the door corner: first the bar and the barkeepers, then a slow turn
  // over the tables toward the fireplace
  const camFrom = toWorld(-5.5, 2.45, -3.55), camTo = toWorld(0.6, 2.25, -3.6);
  const lookFrom = toWorld(BAR_X + 0.6, 1.35, -0.4), lookTo = toWorld(-3.4, 1.05, 1.0);
  const cam = (u) => {
    const k = ease(u);
    return { pos: camFrom.clone().lerp(camTo, k), look: lookFrom.clone().lerp(lookTo, ease(Math.max(0, (u - 0.25) / 0.75))) };
  };
  // the barkeeper's own shot: in front of the counter, a slow dolly toward the one pouring
  const barFrom = toWorld(1.3, 1.95, -2.25), barTo = toWorld(1.75, 1.9, -1.95), barLook = toWorld(BAR_X + 0.4, F + 1.5, -0.84); // (2026-12-24: nearer, half the picture was the counter)
  const barCam = (u) => ({ pos: barFrom.clone().lerp(barTo, ease(u)), look: barLook.clone() });
  // the bard's own shot: from the middle of the room, high over the tables, slowly toward the corner
  const bardFrom = toWorld(-0.95, 2.35, 0.62), bardTo = toWorld(-1.6, 2.2, 1.1), bardLook = toWorld(-3.86, F + 1.0, 2.76);
  if (minstrel) for (const p of people) if (p.kind !== 'bard' && Math.hypot(p.P.root.position.x + 1.7, p.P.root.position.z - 1.2) < 1.7) p.P.root.visible = false; // (right under the camera: a blurred shoulder in the picture's corner)
  const bardCam = (u) => ({ pos: bardFrom.clone().lerp(bardTo, ease(u)), look: bardLook.clone(), fov: 44 });

  return {
    group,
    labels,
    door, // the front door (the brawl hides it while its own leaf swings open)
    people, // the rigs and what they do ({ P, kind: 'drinker' | 'bard' | 'guest' | 'pour' | 'wipe' }): a story may pose them after update (the brawl)
    work: play ? { strikeTimes: () => [], sound: null, hits: (t0, t1) => play.hits.map(([u, k]) => [t0 + u * (t1 - t0), k]) } : null,
    cam: play ? (u) => { const c = play.cam(u); return { ...c, pos: toWorld(...c.pos.toArray()), look: toWorld(...c.look.toArray()) }; } : minstrel ? bardCam : bar ? barCam : cam,
    focus: minstrel ? toWorld(-4.2, F + 1.0, 2.9) : bar ? toWorld(BAR_X + 0.75, F + 1.2, barSpots[0].z) : toWorld(0, 1.2, 0),
    labelPos: minstrel ? toWorld(-4.2, F + 2.3, 2.9) : toWorld(BAR_X + 0.75, F + 2.45, barSpots[0].z),
    labelPos2: guest ? toWorld(BAR_X - 0.75, F + 2.15, -0.85) : null,
    update(t, inside, t0 = 0, t1 = 1) {
      for (const { l, i } of lights) {
        l.visible = inside; // a light count change recompiles shaders once, only on the cut in and out
        l.intensity = inside ? i * (0.85 + (bar ? 0.35 : 1) * (0.1 * Math.sin(t * 9.1) + 0.05 * Math.sin(t * 23.7))) : 0;
      }
      for (const f of flames) {
        const s = f.base * (0.85 + 0.12 * Math.sin(t * 11 + f.k * 1.7) + 0.06 * Math.sin(t * 27 + f.k));
        f.m.scale.set(f.base * (0.9 + 0.1 * Math.sin(t * 7 + f.k)), s, f.base);
      }
      for (const p of people) {
        const { P } = p;
        if (p.kind === 'drinker') {
          // most of the time the tankard rests on the table; every few seconds a long swig
          const c = (t + p.offset) / p.period, u = c - Math.floor(c);
          const lift = u < 0.12 ? ease(u / 0.12) : u < 0.3 ? 1 : u < 0.4 ? 1 - ease((u - 0.3) / 0.1) : 0;
          P.r.g.rotation.set(THREE.MathUtils.lerp(-0.95, -2.05, lift), 0, 0);
          P.body.rotation.x = -0.16 * lift + 0.06 * (1 - lift);
          // the talkers gesture with the free hand and turn to their neighbours
          const talk = p.talk > 0.45 ? 1 : 0.3;
          P.l.g.rotation.set(-0.6 - talk * 0.35 * Math.max(0, Math.sin(t * 2.3 + p.offset * 3)), 0, 0.05);
          P.body.rotation.y = talk * 0.18 * Math.sin(t * 0.9 + p.offset);
          P.body.rotation.z = 0.03 * Math.sin(t * 1.7 + p.offset);
        } else if (p.kind === 'bard') {
          P.r.g.rotation.set(-0.78 + 0.26 * Math.sin(t * 11), 0, -0.45 + 0.2 * Math.sin(t * 11));
          P.body.rotation.set(-0.05, 0.12 * Math.sin(t * 1.3), 0.05 * Math.sin(t * 2.6)); onNeck(P, t);
          P.root.position.y = p.y + (A ? 0.1 : 0.03) * Math.abs(Math.sin(t * (A ? 9.5 : 4.2))); // tapping along
        } else if (p.kind === 'guest') { // leans on the counter, a swig now and then
          const u = (t / 3.6) % 1, lift = u < 0.15 ? ease(u / 0.15) : u < 0.35 ? 1 : u < 0.45 ? 1 - ease((u - 0.35) / 0.1) : 0;
          P.r.g.rotation.set(THREE.MathUtils.lerp(-1.0, -2.1, lift), 0, 0);
          P.l.g.rotation.set(-1.05, 0, 0.1);
          P.body.rotation.x = 0.1 - 0.15 * lift;
        } else if (p.kind === 'tap') p.pose(t);
        else if (p.kind === 'duet') p.pose(t, t0);
        else if (p.kind === 'pour') {
          // a mug under the tap, then set on the counter before the next one
          const c = (t / 2.6) % 1, give = c < 0.55 ? 0 : c < 0.68 ? ease((c - 0.55) / 0.13) : c < 0.86 ? 1 : 1 - ease((c - 0.86) / 0.14);
          P.r.g.rotation.set(-1.35 + 0.04 * Math.sin(t * 2) + 0.28 * give, 0, 0.1 * give);
          P.l.g.rotation.set(-1.0 - 0.45 * (1 - give), 0, 0.15 - 0.35 * (1 - give));
          P.body.rotation.set(0.08 + 0.12 * give, 0.55 * give, 0);
        } else {
          P.r.g.rotation.set(-1.15, 0, -0.1 + 0.35 * Math.sin(t * 3.6));
          P.l.g.rotation.set(-0.5, 0, 0.1);
          P.body.rotation.x = 0.16;
          P.root.position.z = 1.3 + 0.12 * Math.sin(t * 1.8);
        }
      }
      if (play && inside) { play.update(t, Math.max(0, Math.min(1, (t - t0) / (t1 - t0))), t1 - t0); follow(labels, toWorld); }
    },
  };
}
