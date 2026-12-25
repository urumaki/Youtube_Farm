// A merchant ship at the harbor (owner 2026-10-27), three days. 'arrive': she sails in along the quay and comes alongside
// the end of the middle pier, the named villagers on the pier waving. 'unload': moored there, named porters carry crates
// and sacks down the gangplank and along the pier to a pile on the quay. 'leave': she sails out again, the crowd waving.
// In the harbor lot's frame (harbor in buildings.js): x along the quay, +z out over the water, the piers at x -24, 0, 24.
import * as THREE from 'three';
import { WATER_LEVEL } from '../../../sim/world.js';
import { JOBS } from '../../../sim/tiers.js';
import { Builder, boxGeo, cylGeo } from '../kit.js';
import { hen } from '../fowl.js';
import { reach } from './masterpiece.js';
import { person, legPose, stride, castTag, ease, clamp01, castPerson } from './common.js';

const BERTH = new THREE.Vector3(0, 0, 28.0); // off the end of the middle pier (its deck ends at z 25.5, 0.73 up)
const DECK = 0.73;
const CROWD = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d', '#a0522d'];

/**
 * A cog: bow at +x, high sided, the deck 3.1 m over the water (level with the harbor's piers), one mast with a square sail.
 * Returns { g, sail, flag }.
 */
export function cog(M) {
  const b = new Builder();
  const D = 3.1; // the deck over the water
  b.add('wood', boxGeo(8.6, 0.12, 3.9), -0.9, D + 0.02, 0); // the deck
  for (const s of [-1, 1]) b.add('wood', boxGeo(7.0, 0.45, 0.12), -1.2, D + 0.28, s * 2.12); // the bulwarks
  b.add('woodDark', boxGeo(2.9, 1.8, 3.9), -3.9, D + 0.9, 0); // the stern castle
  b.add('wood', boxGeo(3.1, 0.4, 4.1), -3.9, D + 2.0, 0);
  b.add('woodDark', boxGeo(1.7, 1.0, 2.3), 4.6, D + 0.7, 0); // the forecastle
  b.add('woodDark', cylGeo(0.18, 0.22, 12, 8), 0.4, D + 6, 0); // the mast
  b.add('wood', cylGeo(0.09, 0.09, 6.8, 6).rotateX(Math.PI / 2), 0.55, D + 10.4, 0); // the yard
  b.add('woodDark', cylGeo(0.07, 0.1, 3.2, 6).rotateZ(-1.2), 7.2, D + 1.4, 0); // the bowsprit
  for (const [x, z] of [[-2.2, -0.9], [-2.2, 0.9], [5.6, 1.2]]) b.add('wood', cylGeo(0.36, 0.32, 0.8, 10), x, D + 0.42, z); // barrels on deck
  b.add('wood', boxGeo(1.0, 0.7, 1.0), -1.6, D + 0.37, -1.0); // a crate
  const g = b.build(M);
  // the hull (the critic, 2026-12-24: it was a pile of boxes): ribs from the stern to the pointed bow, rising at both ends, its strakes
  const beam = (x) => 2.25 * Math.max(0.02, 1 - Math.max(0, (x - 0.5) / 6.9) ** 2.4) * (1 - 0.16 * Math.max(0, (-x - 2) / 3.4) ** 2), rise = (x) => D + 0.05 + 0.022 * (x - 0.3) ** 2;
  const NX = 26, NA = 12, pos = [], uv = [], idx = [];
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NA; j++) { const x = -5.4 + (12.7 * i) / NX, a = (j / NA) * Math.PI - Math.PI / 2, y = Math.cos(a), z = Math.sin(a); pos.push(x + 0.5 * Math.max(0, (x - 4) / 3) * (1 - y), rise(x) - (rise(x) + 0.8) * y ** 0.55, beam(x) * Math.sign(z) * Math.abs(z) ** 0.6); uv.push(i * 0.5, j * 0.4); }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, c = a + NA + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hg.setIndex(idx); hg.computeVertexNormals();
  const plank = new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.85, side: THREE.DoubleSide }), pale = new THREE.MeshStandardMaterial({ color: '#c08a52', roughness: 0.8 }), red = new THREE.MeshStandardMaterial({ color: '#a8322a', roughness: 0.8 });
  const part = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  part(hg, plank);
  part(boxGeo(0.14, D - 0.4, 3.6), plank).position.set(-5.35, (D + 0.6) / 2, 0); // the stern's flat end
  for (const [h, r, m] of [[0.02, 0.09, pale], [0.75, 0.06, red], [1.35, 0.045, pale]]) for (const sd of [-1, 1]) {
    const line = Array.from({ length: 22 }, (_, i) => { const x = -5.4 + (12.5 * i) / 21, y = rise(x) - h, q = Math.min(1, h / (rise(x) + 0.8)), yy = q ** (1 / 0.55); return new THREE.Vector3(x + 0.5 * Math.max(0, (x - 4) / 3) * (1 - yy), y, sd * (beam(x) * Math.sqrt(Math.max(0, 1 - yy * yy)) ** 0.6 + 0.02)); });
    part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 50, r, 6), m);
  }
  // the sail hangs from the yard; scale.y furls it
  const sail = new THREE.Group();
  sail.position.set(0.75, D + 10.3, 0);
  const cloth = new THREE.Mesh(boxGeo(0.06, 5.6, 6.2).translate(0, -2.8, 0), M.clothIvory);
  const stripe = new THREE.Mesh(boxGeo(0.07, 1.3, 6.22).translate(0, -2.8, 0), M.clothRed);
  for (const m of [cloth, stripe]) { m.castShadow = true; sail.add(m); }
  g.add(sail);
  const flag = new THREE.Mesh(boxGeo(1.2, 0.7, 0.04).translate(-0.6, 0, 0), M.clothRed);
  flag.position.set(0.4, D + 11.8, 0);
  g.add(flag);
  return { g, sail, flag };
}

export function buildShip({ story, M, buildings, seed }) {
  const item = buildings.items.harbor;
  if (!item) return null;
  const step = story.step || 'arrive';
  const group = new THREE.Group();
  group.matrixAutoUpdate = false;
  group.matrix.copy(item.group.matrix);
  group.visible = false;
  const toWorld = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(group.matrix);
  const wl = WATER_LEVEL - item.base; // the water in the lot's frame
  const ship = cog(M);
  ship.g.rotation.y = Math.PI; // bow toward -x: she comes in from +x along the quay and leaves the same way, on to -x
  group.add(ship.g);
  // where she is along the quay at u (0..1 of the shot)
  const xAt = step === 'arrive' ? (u) => 34 * (1 - ease(Math.min(1, u / 0.8))) : step === 'leave' ? (u) => -1.2 * clamp01(u / 0.3) - 26 * ease(clamp01((u - 0.2) / 0.8)) ** 1.3 : () => 0;
  const labels = [];
  const people = [];
  let slip = null; const TRIP = 0.6; // 'unload': the share of the shot when he falls
  if (step === 'unload') {
    // the gangplank from the pier's end up to the deck, the pile growing on the pier near the quay
    const plank = new THREE.Mesh(boxGeo(1.0, 0.08, 2.4), M.wood);
    plank.position.set(1.5, (DECK + wl + 3.14) / 2, 25.7);
    plank.rotation.x = -Math.atan2(wl + 3.14 - DECK, 2.2);
    plank.castShadow = true;
    group.add(plank);
    story.cast.slice(0, 4).forEach((c, i) => {
      const P = castPerson(M, JOBS[c.job]?.color || CROWD[i], c);
      group.add(P.root);
      const load = new THREE.Mesh(i % 2 ? new THREE.SphereGeometry(0.32, 10, 8).scale(1.1, 0.8, 0.8) : boxGeo(0.6, 0.45, 0.5), i % 2 ? M.hay : M.wood);
      load.position.set(0, 1.62, 0.12);
      load.castShadow = true;
      P.body.add(load);
      labels.push({ ...castTag(c), P });
      people.push({ P, load, i });
    });
    for (let k = 0; k < 6; k++) { // the pile on the pier by the quay
      const m = new THREE.Mesh(k % 3 === 2 ? new THREE.SphereGeometry(0.34, 10, 8).scale(1.1, 0.8, 0.8) : boxGeo(0.62, 0.48, 0.52), k % 3 === 2 ? M.hay : M.wood);
      m.position.set(-1.3 + (k % 3) * 0.66, DECK + 0.25 + Math.floor(k / 3) * 0.5, 13.2);
      m.castShadow = true;
      group.add(m);
    }
    // two of the crates are open: oranges in one, rolls of cloth in the other ("What is inside these crates?")
    const fruit = new THREE.MeshStandardMaterial({ color: '#e8871e', roughness: 0.6 });
    for (const [x, z, k] of [[1.35, 17.2, 0], [1.4, 18.5, 1]]) {
      const c = new THREE.Group(); c.position.set(x, DECK, z); c.rotation.y = 0.2 - 0.35 * k; group.add(c);
      const put = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; c.add(o); return o; };
      for (const s of [-1, 1]) { put(boxGeo(0.9, 0.55, 0.05), M.wood, 0, 0.28, s * 0.33); put(boxGeo(0.05, 0.55, 0.62), M.wood, s * 0.43, 0.28, 0); }
      put(boxGeo(0.84, 0.04, 0.62), M.woodDark, 0, 0.04, 0);
      if (k) [M.clothRed, M.clothBlue, M.clothIvory, M.gold].forEach((m, i) => put(cylGeo(0.12, 0.12, 0.8, 14).rotateZ(Math.PI / 2), m, 0, 0.5 + (i > 2 ? 0.19 : 0), i > 2 ? 0 : (i - 1) * 0.21));
      else for (let i = 0; i < 17; i++) put(new THREE.SphereGeometry(0.095, 14, 10), fruit, i < 12 ? -0.3 + (i % 4) * 0.2 : -0.2 + ((i - 12) % 3) * 0.2, i < 12 ? 0.52 : 0.66, i < 12 ? (Math.floor(i / 4) - 1) * 0.2 : (Math.floor((i - 12) / 3) - 0.5) * 0.2);
    }
    // "What is inside these crates?" (the critic, 2026-12-24: nobody ever saw): one of the crew trips on a plank, his crate bursts: silk, oranges, and a hen
    const P = person(M, '#6b4a8a'); group.add(P.root); const box = new THREE.Mesh(boxGeo(0.62, 0.48, 0.52), M.wood); box.castShadow = true; group.add(box);
    const boards = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(boxGeo(0.62, 0.035, 0.24), M.wood); m.castShadow = true; group.add(m); return { m, a: i * 1.05 + 0.3, d: 0.75 + 0.3 * (i % 2) }; });
    const goods = Array.from({ length: 17 }, (_, i) => { const roll = i < 5, m = new THREE.Mesh(roll ? cylGeo(0.1, 0.1, 0.62, 14).rotateZ(Math.PI / 2) : new THREE.SphereGeometry(0.095, 14, 10), roll ? [M.clothRed, M.clothBlue, M.gold, M.clothIvory, M.clothRed][i] : fruit); m.castShadow = true; group.add(m); return { m, a: i * 2.4, d: 0.3 + 0.11 * (i % 7), h: 0.6 + 0.12 * (i % 5), r: roll ? 0.1 : 0.095 }; });
    const bird = hen({ color: '#f1ece2' }); bird.g.scale.setScalar(1.3); group.add(bird.g);
    const peep = hen({ color: '#c98a4a' }); peep.g.scale.setScalar(1.45); group.add(peep.g); // (another one looks out from among the oranges)
    slip = { P, box, boards, goods, bird, peep };
  } else {
    // the crowd at the end of the pier, waving
    story.cast.slice(0, 6).forEach((c, i) => {
      const P = castPerson(M, JOBS[c.job]?.color || CROWD[i], c);
      P.root.position.set(-1.5 + (i % 3) * 1.5, DECK, 24.6 - Math.floor(i / 3) * 1.5);
      P.root.rotation.y = step === 'arrive' ? 0.5 : -0.4; // toward where she comes from or goes
      group.add(P.root);
      labels.push({ ...castTag(c), P });
      people.push({ P, i });
    });
  }
  // those who sail wave back from the rail
  const aboard = step === 'leave' ? ['#3f6f8a', '#a0522d', '#6f7d4a', '#8a3b4a'].map((col, i) => { const P = person(M, col); group.add(P.root); return { P, i }; }) : [];
  // she leaves: a merchant comes late, runs down the pier with his sack, leaps, and lands on the deck on his belly
  let late = null;
  if (step === 'leave') { late = person(M, '#7b2f86'); const sack = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 9).scale(1, 1.15, 0.9), M.hay); sack.position.set(0, 0.95, -0.36); sack.castShadow = true; late.body.add(sack); group.add(late.root); }
  const LEAP = [0.24, 0.33];
  // the ship's own tag: her name and her port
  const from = `from ${story.from}`;
  const shipTag = { pos: new THREE.Vector3(), title: story.name, sub: from };
  labels.push(shipTag);
  const banner = step === 'unload' ? 'Unloading the ship!'
    : step === 'leave' ? 'The ship sets sail' : 'A ship comes in!';
  // the walk of a porter: down the plank, along the pier to the pile, back with empty hands
  const PLANK_TOP = new THREE.Vector3(1.5, wl + 3.14, 27.2), PLANK_FOOT = new THREE.Vector3(1.5, DECK, 24.4), PILE = new THREE.Vector3(0.6, DECK, 14.2);
  const porter = (k) => {
    const c = ((k % 1) + 1) % 1; // 0..1 round trip
    const legs = [[PLANK_TOP, PLANK_FOOT, 0.18], [PLANK_FOOT, PILE, 0.4], [PILE, PLANK_FOOT, 0.3], [PLANK_FOOT, PLANK_TOP, 0.12]];
    let acc = 0;
    for (const [k, [a, b, d]] of legs.entries()) {
      if (c <= acc + d || k === legs.length - 1) return { p: a.clone().lerp(b, clamp01((c - acc) / d)), dir: b.clone().sub(a), loaded: k < 2 };
      acc += d;
    }
  };
  // the harbor's own ships moored off the piers (life.js) are in her way: off the water for this shot
  const inv = item.group.matrix.clone().invert();
  const moored = () => (buildings.boats || []).filter((bt) => bt.mesh && bt.pos.clone().applyMatrix4(inv).z > 15 && Math.abs(bt.pos.clone().applyMatrix4(inv).x) < 45);
  let hidden = null;
  return {
    group,
    labels,
    banner,
    focus: toWorld(0, 3, 24),
    cam(u) {
      if (step === 'unload') { const q = ease(clamp01((u - TRIP - 0.02) / 0.08)); return { pos: toWorld(2.3 - 0.5 * u - 0.45 * q, DECK + 2.3 - 0.4 * q, 11.7 + 0.5 * u + 0.35 * q), look: toWorld(0.3 + 0.45 * q, DECK + 1.0 - 0.45 * q, 18.6 - 2.2 * q), fov: 52 }; } // (nearer when it bursts)
      // from the quay, off to the side the ship comes from (or goes to): the crowd at the end of the pier, the ship following
      const x = xAt(u), side = step === 'leave' ? 1 : -1;
      if (step === 'leave') return { pos: toWorld(8.6 - 1.2 * u, 4.3, 14.6), look: toWorld(0.45 * x - 0.4, 2.7 + 1.2 * u, 26), fov: 52 };
      return { pos: toWorld(side * 12, 6.5, 8.5), look: toWorld(0.6 * x + side * -1, 4.0, 27) };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      hidden ??= moored();
      for (const bt of hidden) bt.mesh.visible = !group.visible;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0));
      const x = xAt(u);
      ship.g.position.set(BERTH.x + x, wl + 0.06 * Math.sin(t * 1.3), BERTH.z);
      ship.g.rotation.z = 0.015 * Math.sin(t * 1.1); // rolling a little (the bow is at -x)
      // the sail: set while she moves, furled at the quay
      const set = step === 'arrive' ? 1 - ease(clamp01((u - 0.75) / 0.2)) : step === 'leave' ? ease(clamp01(u / 0.25)) : 0;
      ship.sail.scale.y = Math.max(0.12, set);
      ship.sail.rotation.z = 0.08 * set;
      ship.flag.rotation.y = 0.25 * Math.sin(t * 5);
      if (step === 'unload') {
        for (const { P, load, i } of people) {
          const T = t1 - t0, since = t - t0 - (TRIP + 0.05) * T, { p, dir, loaded } = porter(Math.min(t - t0, (TRIP + 0.05) * T) / 5.5 + i * 0.25);
          if (p.z < 18.8) p.z = 18.8; // (they put it down short of where he comes to grief)
          P.root.position.copy(p).add(new THREE.Vector3(i % 2 ? -0.35 : 0.35, 0, 0));
          { const dz = Math.abs(P.root.position.z - (17.2 - 1.9 * Math.min(0, t - t0 - TRIP * T))), dx = P.root.position.x - 0.75, room = 0.75 * ease(clamp01((1.7 - dz) / 0.8)); if (Math.abs(dx) < room && P.root.position.z < 24.2) P.root.position.x = 0.75 + (i % 2 ? -1 : 1) * room; } // (they let the one who hurries by)
          P.root.rotation.y = Math.atan2(dir.x, dir.z);
          stride(P, (t - t0) * 8 + i, 0.5, { arms: false });
          load.visible = loaded;
          if (since > 0) { // the others stand and laugh
            const b = Math.abs(Math.sin(t * 9 + i)); P.root.rotation.y = Math.atan2(0.75 - P.root.position.x, 15.8 - P.root.position.z); stride(P, 0, 0); P.body.rotation.x = 0.16 * b;
            if (loaded) { P.r.g.rotation.set(-2.7, 0, -0.3); P.l.g.rotation.set(-2.7, 0, 0.3); } else { P.root.updateWorldMatrix(true, true); reach(P, 'r', new THREE.Vector3(0.12, i % 2 ? 1.0 : 1.3, i % 2 ? 0.36 : 0.72)); reach(P, 'l', new THREE.Vector3(-0.12, 1.0, 0.36)); }
            continue;
          }
          // both hands up holding the load on the shoulders, or swinging when empty
          if (loaded) { P.r.g.rotation.set(-2.7, 0, -0.3); P.l.g.rotation.set(-2.7, 0, 0.3); } else { P.r.g.rotation.set(0.4 * Math.sin((t - t0) * 8 + i), 0, -0.1); P.l.g.rotation.set(-0.4 * Math.sin((t - t0) * 8 + i), 0, 0.1); }
        }
        if (slip) {
          const T = t1 - t0, s = t - t0 - TRIP * T, { P, box, boards, goods, bird, peep } = slip, x = 0.75, z = s < 0 ? 17.2 - 1.9 * s : 17.2 - 0.55 * Math.min(1, s / 0.35), down = ease(clamp01(s / 0.38)), sit = ease(clamp01((s - 1.1) / 0.35)), hit = s - 0.4, C0 = new THREE.Vector3(x, DECK, 15.7);
          P.root.visible = z < 24; P.root.position.set(x, DECK + 0.16 * down * (1 - sit) - 0.4 * sit, z); P.root.rotation.set(1.4 * down * (1 - sit), Math.PI, 0, 'YXZ'); P.body.rotation.set(0, 0, 0);
          if (s < 0) stride(P, t * 9, 0.6, { arms: false }); else for (const j of [0, 1]) legPose(P, j, -1.45 * sit - (1 - sit) * 0.3 * (j ? 1 : -1) * Math.min(1, s * 4), 0.35 * sit + 0.5 * (1 - sit) * Math.max(0, Math.sin(t * 14 + j * 3)) * Math.min(1, s * 4));
          P.root.updateWorldMatrix(true, true); if (s < 0) { reach(P, 'r', new THREE.Vector3(0.3, 1.75, 0.18)); reach(P, 'l', new THREE.Vector3(-0.3, 1.75, 0.18)); } else if (sit < 0.5) { reach(P, 'r', new THREE.Vector3(0.24, 1.95, 0.2)); reach(P, 'l', new THREE.Vector3(-0.24, 1.95, 0.2)); } else { reach(P, 'r', new THREE.Vector3(0.24, 1.72, 0.1)); reach(P, 'l', new THREE.Vector3(-0.24, 1.72, 0.1)); } // (both hands to his head)
          const f = clamp01(s / 0.4); box.visible = hit < 0 && z < 24; if (s < 0) box.position.set(x, DECK + 2.0 + 0.03 * Math.sin(t * 18), z - 0.12); else box.position.set(x, DECK + 0.24 + 1.76 * (1 - f * f) + 0.5 * f * (1 - f), 17.08 - 1.38 * f); box.rotation.x = s < 0 ? 0 : -2.2 * f;
          boards.forEach(({ m, a, d }) => { const q = clamp01(hit / 0.5); m.visible = hit > 0; m.position.set(C0.x + Math.cos(a) * d * q, DECK + 0.03 + 2.4 * q * (1 - q), C0.z + Math.sin(a) * d * q); m.rotation.set(q < 1 ? hit * 13 : 0, a, 0); });
          goods.forEach(({ m, a, d, h, r }) => { const q = clamp01(hit / (0.5 + 0.3 * h)); m.visible = hit > 0; m.position.set(C0.x + Math.cos(a) * d * (q + 0.25 * clamp01(hit - 0.6)), DECK + r + 4 * h * q * (1 - q), C0.z + 0.1 + Math.sin(a) * d * (q + 0.25 * clamp01(hit - 0.6))); m.rotation.set(0, a, q < 1 ? hit * 9 : 0); });
          { const q = (t - t0) % 2.4, k = ease(clamp01((q - 0.35) / 0.18)) * (1 - ease(clamp01((q - 1.75) / 0.12))); peep.g.visible = k > 0.02; peep.g.position.set(1.42, DECK + 0.02 + 0.5 * k, 17.15); peep.g.rotation.y = Math.PI - 0.1 + 0.7 * Math.sin(Math.floor(t * 3.2) * 2.1); }
          const fly = clamp01(hit / 1.1); bird.g.visible = hit > 0; bird.g.position.set(C0.x - 0.9 * fly - 0.8 * Math.max(0, hit - 1.1), DECK + 0.1 + 5.2 * fly * (1 - fly), C0.z + 0.2 * fly - 0.5 * Math.max(0, hit - 1.1)); bird.g.rotation.y = -1.9 + 0.3 * Math.sin(t * 5); bird.wings?.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.7 + 0.7 * Math.sin(t * 34)) * (fly < 1 ? 1 : 0.3); });
        }
      } else {
        for (const { P, i } of people) {
          const ph = t * 6 + i * 1.3;
          P.r.g.rotation.set(-2.7 + 0.3 * Math.sin(ph), 0, -0.4 + 0.3 * Math.sin(ph));
          P.l.g.rotation.set(i % 2 ? -2.5 : -0.2, 0, 0.2);
        }
      }
      if (late) {
        for (const { P, i } of aboard) { P.root.position.set(ship.g.position.x + [-4.4, -3.3, 1.6, 2.8][i], wl + 3.16, ship.g.position.z - 1.45); P.root.rotation.y = Math.PI + 0.25 * (i - 1.5); const w3 = 0.35 * Math.sin(t * 7 + i * 1.7); P.r.g.rotation.set(-2.6 + w3, 0, -0.35); P.l.g.rotation.set(i % 2 ? -2.5 - w3 : -0.4, 0, 0.3); }
        const run = clamp01(u / LEAP[0]), j = clamp01((u - LEAP[0]) / (LEAP[1] - LEAP[0])), up2 = clamp01((u - LEAP[1] - 0.05) / 0.06), dy = wl + 3.16;
        const sx = xAt(u) - xAt(LEAP[1]);
        late.root.position.set(0.1 - 1.1 * j + (j >= 1 ? sx : 0), DECK + (dy - DECK) * j + 1.0 * Math.sin(Math.PI * j), 15.5 + 9.8 * run + 2.3 * j);
        late.root.rotation.set(j > 0 ? 1.15 * j * (1 - up2) : 0, 0, 0);
        stride(late, (t - t0) * 13, j > 0 ? 0.15 : 0.9, { arms: false });
        const w2 = 0.35 * Math.sin(t * 13); late.r.g.rotation.set(j > 0 ? -2.7 + (up2 >= 1 ? w2 : 0) : -1.6 + w2, 0, -0.2); late.l.g.rotation.set(j > 0 ? (up2 >= 1 ? -0.3 : -2.7) : -1.6 - w2, 0, 0.2);
        for (const { P } of people) P.root.position.x = (P.root.userData.x0 ??= P.root.position.x + Math.sign(P.root.position.x - 0.1 || 1) * 0.35 + (Math.abs(P.root.position.x) < 0.3 ? 0.55 : 0)); // the way is free in the middle
      }
      for (const l of labels) if (l.P) l.pos.copy(l.P.root.position).setY(l.P.root.position.y + 2.3).applyMatrix4(group.matrix);
      shipTag.pos.copy(ship.g.position).setY(ship.g.position.y + 16.2).applyMatrix4(group.matrix);
    },
  };
}
