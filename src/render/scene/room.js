// The chimney sweep at work inside a house (owner 2026-10-23): a room with a big open fireplace, the sweep standing
// in it and pushing the brush up the flue, soot falling on him; a table, a stool, a window with daylight, a dust
// sheet on the floor. The room stands at the sweep's croft but is only seen during the shot (the camera is inside,
// like the bakehouse in bakery.js: own camera, wide lens, a hard cut in and out). A pure function of t.
import * as THREE from 'three';
import { Builder, boxGeo, cylGeo } from './kit.js';
import { buildWorkScene, nod } from './work.js';
import { rand01 } from '../../sim/prng.js';
import { softCloud } from './stories/soft.js';

const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// Room frame: origin at the sweep's spot on the floor, +z toward the camera; the fireplace in the back wall (-z)
const X0 = -2.7, X1 = 2.7, Z0 = -0.75, Z1 = 4.0, CEIL = 3.0, WALL = 0.2;
const FIRE = { hw: 1.05, depth: 0.95, h: 2.15 }; // the opening of the fireplace, from the back wall
export const FOV = 70;

export function buildSweepRoom({ variant, anchor, away, M, seed, id, heightAt, t0 = 0 }) {
  const room = new THREE.Group();
  const yaw = Math.atan2(Math.cos(away), Math.sin(away)); // local +z along `away`
  room.rotation.y = yaw;
  room.position.copy(anchor);
  room.updateMatrixWorld(true);
  let hi = -Infinity;
  const v = new THREE.Vector3();
  for (let i = 0; i <= 4; i++) for (let k = 0; k <= 4; k++) {
    room.localToWorld(v.set(X0 + (X1 - X0) * (i / 4), 0, Z0 + (Z1 - Z0) * (k / 4)));
    hi = Math.max(hi, heightAt(v.x, v.z));
  }
  room.position.y = hi + 0.12;
  room.updateMatrixWorld(true);
  const toWorld = (x, y, z) => room.localToWorld(new THREE.Vector3(x, y, z));

  const mats = { ...M, daylight: new THREE.MeshBasicMaterial({ color: '#dfe8ef' }), sooty: new THREE.MeshStandardMaterial({ color: '#1d1a19', roughness: 1 }) };
  const b = new Builder();
  const W = X1 - X0, D = Z1 - Z0, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  b.add('woodDark', boxGeo(W, 0.06, D, 2), cx, -0.03, cz);
  for (const x of [X0 - WALL / 2, X1 + WALL / 2]) b.add('plaster', boxGeo(WALL, CEIL, D + 2 * WALL), x, CEIL / 2, cz);
  for (const z of [Z0 - WALL / 2, Z1 + WALL / 2]) b.add('plaster', boxGeo(W, CEIL, WALL), cx, CEIL / 2, z);
  b.add('plaster', boxGeo(W + 2 * WALL, 0.12, D + 2 * WALL), cx, CEIL + 0.06, cz);
  for (let z = Z0 + 0.8; z < Z1; z += 1.3) b.add('woodDark', boxGeo(W, 0.2, 0.22), cx, CEIL - 0.1, z);
  for (const x of [X0 + 0.05, X1 - 0.05]) for (const z of [Z0 + 0.05, Z1 - 0.05]) b.add('woodDark', boxGeo(0.18, CEIL, 0.18), x, CEIL / 2, z);
  // the fireplace: stone jambs, a mantel beam, the chimney breast up to the ceiling, the back black with soot, cold ashes
  for (const s of [-1, 1]) b.add('stone', boxGeo(0.35, FIRE.h, FIRE.depth), s * (FIRE.hw + 0.17), FIRE.h / 2, Z0 + FIRE.depth / 2);
  b.add('woodDark', boxGeo(2 * FIRE.hw + 0.9, 0.24, 0.3), 0, FIRE.h + 0.12, Z0 + FIRE.depth - 0.1);
  b.add('stone', boxGeo(2 * FIRE.hw + 0.7, CEIL - FIRE.h - 0.24, FIRE.depth), 0, (CEIL + FIRE.h + 0.24) / 2, Z0 + FIRE.depth / 2);
  b.add('sooty', boxGeo(2 * FIRE.hw, FIRE.h, 0.04), 0, FIRE.h / 2, Z0 + 0.02);
  b.add('stoneDark', boxGeo(2 * FIRE.hw + 0.7, 0.06, FIRE.depth + 0.35), 0, 0.03, Z0 + (FIRE.depth + 0.35) / 2);
  b.add('stoneDark', new THREE.SphereGeometry(0.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.4, 0.35, 1), 0.55, 0.06, Z0 + 0.4); // the ashes
  // the dust sheet in front, a table and a stool pushed aside, a window with daylight, a jug on the table
  b.add('gear', boxGeo(2.2, 0.02, 1.1), 0, 0.02, Z0 + FIRE.depth + 0.75);
  b.add('wood', boxGeo(1.3, 0.07, 0.75), X0 + 0.9, 0.76, Z1 - 1.2);
  for (const dx of [-0.55, 0.55]) for (const dz of [-0.3, 0.3]) b.add('woodDark', boxGeo(0.07, 0.74, 0.07), X0 + 0.9 + dx, 0.37, Z1 - 1.2 + dz);
  b.add('clay', cylGeo(0.08, 0.1, 0.24, 10), X0 + 0.7, 0.92, Z1 - 1.25);
  b.add('wood', cylGeo(0.2, 0.2, 0.05, 10), X0 + 1.9, 0.45, Z1 - 0.9);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; b.add('woodDark', cylGeo(0.025, 0.03, 0.44, 5), X0 + 1.9 + Math.cos(a) * 0.13, 0.22, Z1 - 0.9 + Math.sin(a) * 0.13); }
  b.add('daylight', boxGeo(0.04, 1.0, 0.9), X1 - 0.01, 1.7, Z0 + 2.4);
  for (const y of [1.2, 2.2]) b.add('woodDark', boxGeo(0.1, 0.08, 1.1), X1 - 0.05, y, Z0 + 2.4);
  b.add('woodDark', boxGeo(0.1, 1.0, 0.07), X1 - 0.05, 1.7, Z0 + 2.4);
  // the sweep's spare brushes and a soot sack by the fireplace
  b.add('gear', new THREE.SphereGeometry(0.3, 10, 8).scale(1, 1.3, 0.85), -FIRE.hw - 0.75, 0.38, Z0 + FIRE.depth + 0.3);
  b.add('woodDark', cylGeo(0.02, 0.02, 1.9, 5).rotateZ(0.12), -FIRE.hw - 0.4, 0.95, Z0 + FIRE.depth + 0.15);
  b.add('gear', new THREE.SphereGeometry(0.18, 10, 8).scale(1, 0.6, 1), -FIRE.hw - 0.52, 1.88, Z0 + FIRE.depth + 0.15);
  room.add(b.build(mats));

  const lights = [
    { l: new THREE.PointLight('#dfe6ee', 0, 9, 1.4), p: [X1 - 1.0, 1.9, Z0 + 2.4], i: 11 }, // daylight from the window
    { l: new THREE.PointLight('#ffd7a0', 0, 8, 1.6), p: [0.3, CEIL - 0.5, Z1 - 1.2], i: 5 },
    { l: new THREE.PointLight('#ffe0b4', 0, 5, 1.5), p: [-0.3, 1.5, Z0 + 2.2], i: 8 }, // a lamp by the hearth: black on black was not seen
  ];
  for (const { l, p } of lights) { l.position.set(...p); l.visible = false; room.add(l); }

  // the sweep, side on in the fireplace, pushing the brush up the flue
  const ws = buildWorkScene({ job: 'chimneysweep', color: '#3a3f4b', variant, anchor: toWorld(0, 0, Z0 + 0.45), face: yaw + Math.PI / 2, M, seed, id });
  room.attach(ws.group);
  // (2026-12-25, the critic: a man with a stick) the soot comes down on him all at once, out into the room, and leaves his face spotted with it
  const fall = softCloud(room, 60, '#453d38', 0.5), lumps = Array.from({ length: 46 }, (_, i) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.03 + 0.035 * rand01('lump', i, 0), 0), new THREE.MeshStandardMaterial({ color: i % 3 ? '#1d1917' : '#4a423c', roughness: 1 })); m.castShadow = true; m.visible = false; room.add(m); return m; }) /* (the cloud alone was a smudge on the picture: the critic, 2026-12-27) */, at = new THREE.Vector3(), face = ws.rig.head, skin = face?.material?.color.clone(), grime = new THREE.Color('#77706a'); if (skin) face.material = face.material.clone();
  // a heap of it on his hat and shoulders, a grey face with a smudge on the nose (2026-12-27: spots on the face read as holes)
  const sootMat = new THREE.MeshStandardMaterial({ color: '#2b2623', roughness: 1 }), sootHat = new THREE.MeshStandardMaterial({ color: '#5a514a', roughness: 1 }) /* (blacker, it was lost against the back of the hearth) */, marks = face ? Array.from({ length: 34 }, (_, i) => { const r = (k) => rand01('smut', i, k), a = i * 2.4, up = i < 24, d = 0.2 * Math.sqrt(r(0)); const m = new THREE.Mesh(new THREE.IcosahedronGeometry(up ? 0.03 + 0.03 * r(1) : 0.05 + 0.03 * r(1), 1), sootMat); if (up) m.position.set(d * Math.cos(a), 1.5 - 1.3 * d + 0.05 * r(2), d * Math.sin(a)); else m.position.set((i % 2 ? 1 : -1) * (0.14 + 0.12 * r(2)), 0.86 + 0.03 * r(3), 0.1 * (r(4) - 0.5)); m.userData.touch = true; m.castShadow = true; (up ? ws.rig.hat : ws.rig.body).add(m); return m; }) : [], hatM = []; ws.rig.hat?.traverse((o) => { if (o.isMesh && o.material !== sootMat) hatM.push([o, o.material]); }); // (the hat itself goes black, its shape still there)
  const soot = (t) => {
    const q = t - t0 - 0.7; marks.forEach((m, i) => { m.visible = q > 0.22 + 0.01 * i; }); hatM.forEach(([o, m]) => { o.material = q > 0.25 ? sootHat : m; }); if (skin) face.material.color.copy(skin).lerp(grime, q > 0.25 ? 0.4 : 0).multiplyScalar(0.62); /* (the lamp made the clean face a white lamp) */
    for (let i = 0; i < 60; i++) { const r = (k) => rand01('soot', i, k), g = q - 0.35 * r(0), k = g / 1.15; at.set((r(1) - 0.5) * (0.7 + 1.9 * Math.max(0, k)), Math.max(0.12 + 0.35 * r(2) * Math.min(1, Math.max(0, k) * 2), 2.3 - 4.2 * Math.max(0, g) ** 2), Z0 + 0.5 + 0.35 * (r(3) - 0.5) + 1.5 * r(4) * Math.max(0, k)); fall.put(i, at, 0.14 + 0.3 * Math.max(0, k), g > 0 && k < 1 ? 1 - k * k : 0); }
    fall.end();
    lumps.forEach((m, i) => { const r = (k) => rand01('lump', i, k), g = q - 0.3 * r(1), T = 0.68, b = Math.max(0, g - T); m.visible = g > 0; const f = Math.min(g, T); m.position.set((r(2) - 0.5) * (0.7 + 0.5 * f) + (r(2) - 0.5) * 0.9 * Math.min(0.35, b), Math.max(0.06, 2.3 - 4.9 * f * f + (b > 0 && b < 0.35 ? 1.2 * b * (1 - b / 0.35) : 0)), Z0 + 0.5 + 0.5 * (r(3) - 0.3) + 0.7 * r(3) * Math.min(0.35, b)); m.rotation.set(5 * f + i, 3 * f, i); });
  };
  const cam = (u) => {
    const k = ease(u);
    return { pos: toWorld(THREE.MathUtils.lerp(1.3, 0.8, k), THREE.MathUtils.lerp(1.65, 1.5, k), THREE.MathUtils.lerp(Z1 - 0.35, Z1 - 0.9, k)), look: toWorld(0, 1.45, Z0 + 0.4), fov: FOV };
  };
  room.visible = false;
  return {
    ...ws,
    group: new THREE.Group(), // the sweep is part of the room
    room,
    cam,
    floorAt: () => room.position.y,
    focus: toWorld(0, 1.3, Z0 + 0.45),
    labelPos: toWorld(0, 2.5, Z0 + 0.9),
    update(t, inside) {
      room.visible = !!inside;
      ws.update(t); soot(t);
      for (const { l, i } of lights) {
        l.visible = !!inside;
        l.intensity = inside ? i : 0;
      }
    },
  };
}

// A lecture at the University (owner 2026-10-29): the named scholar teaches from the front of a classroom, before a slate
// with chalk diagrams, pointing and gesturing; six scholars in their caps on two benches listen, write in their books
// and now and then one raises a hand. Tall windows with daylight on one side. Like the sweep's room: it stands at the
// scholar's place and is only seen during the shot (own camera from the back of the room, a hard cut in and out).
const L = { X0: -3.6, X1: 3.6, Z0: -1.4, Z1: 6.0, CEIL: 4.0 };

export function buildLectureRoom({ variant, anchor, away, M, seed, id, heightAt, rig, color, level = 0, master = true }) {
  const { X0, X1, Z0, Z1, CEIL } = L;
  const room = new THREE.Group();
  const yaw = Math.atan2(Math.cos(away), Math.sin(away)); // local +z along `away`, toward the camera
  room.rotation.y = yaw;
  room.position.copy(anchor);
  room.updateMatrixWorld(true);
  let hi = -Infinity;
  const v = new THREE.Vector3();
  for (let i = 0; i <= 4; i++) for (let k = 0; k <= 4; k++) {
    room.localToWorld(v.set(X0 + (X1 - X0) * (i / 4), 0, Z0 + (Z1 - Z0) * (k / 4)));
    hi = Math.max(hi, heightAt(v.x, v.z));
  }
  room.position.y = hi + 0.12;
  room.updateMatrixWorld(true);
  const toWorld = (x, y, z) => room.localToWorld(new THREE.Vector3(x, y, z));

  const mats = { ...M, daylight: new THREE.MeshBasicMaterial({ color: '#dfe8ef' }), chalk: new THREE.MeshBasicMaterial({ color: '#e9e6dc' }), board: new THREE.MeshStandardMaterial({ color: '#2b2f31', roughness: 0.95 }) };
  const b = new Builder();
  const W = X1 - X0, D = Z1 - Z0, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  b.add('woodDark', boxGeo(W, 0.06, D, 2), cx, -0.03, cz);
  for (const x of [X0 - WALL / 2, X1 + WALL / 2]) b.add('stone', boxGeo(WALL, CEIL, D + 2 * WALL), x, CEIL / 2, cz);
  for (const z of [Z0 - WALL / 2, Z1 + WALL / 2]) b.add('stone', boxGeo(W, CEIL, WALL), cx, CEIL / 2, z);
  b.add('plaster', boxGeo(W + 2 * WALL, 0.12, D + 2 * WALL), cx, CEIL + 0.06, cz);
  for (let z = Z0 + 0.9; z < Z1; z += 1.5) b.add('woodDark', boxGeo(W, 0.24, 0.26), cx, CEIL - 0.12, z);
  // the master's dais, the lectern with an open book, the slate on the front wall with chalk circles and lines
  b.add('wood', boxGeo(4.2, 0.18, 1.6), 0, 0.09, Z0 + 0.8);
  b.add('woodDark', boxGeo(0.55, 1.05, 0.45), -1.0, 0.7, -0.15);
  b.add('woodDark', boxGeo(0.7, 0.05, 0.55).rotateX(0.35), -1.0, 1.25, -0.15);
  b.add('clothIvory', boxGeo(0.5, 0.03, 0.38).rotateX(0.35), -1.0, 1.29, -0.15);
  // (owner 2026-12-19: each part's true size: grown by kit.js `unfight`, the slate swallowed the chalk and the lines were planks)
  b.exact = true;
  b.add('woodDark', boxGeo(3.4, 1.6, 0.08), 0, 2.15, Z0 + 0.04);
  b.add('board', boxGeo(3.2, 1.4, 0.04), 0, 2.15, Z0 + 0.09);
  if (!master) b.exact = false;
  if (master) {
    b.add('chalk', new THREE.TorusGeometry(0.42, 0.012, 4, 32), -0.8, 2.2, Z0 + 0.12);
    b.add('chalk', new THREE.TorusGeometry(0.2, 0.012, 4, 24), -0.8, 2.2, Z0 + 0.12);
    b.add('chalk', boxGeo(0.95, 0.02, 0.01).rotateZ(0.5), -0.8, 2.2, Z0 + 0.12);
    for (let i = 0; i < 4; i++) b.add('chalk', boxGeo(0.9 - i * 0.12, 0.02, 0.01), 0.75, 2.55 - i * 0.22, Z0 + 0.12);
    b.add('chalk', boxGeo(0.02, 0.6, 0.01), 0.35, 1.95, Z0 + 0.12);
    b.exact = false;
  } else {
    // (owner 2026-12-14) the Founder's lesson: the story in chalk, left to right: the Founder with his flag, an arrow, the
    // first hut, an arrow, the castle (stories/lesson.js)
    const line = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1; b.add('chalk', boxGeo(Math.hypot(dx, dy) + 0.02, 0.022, 0.01).rotateZ(Math.atan2(dy, dx)), (x1 + x2) / 2, (y1 + y2) / 2, Z0 + 0.12); };
    const poly = (pts) => pts.slice(1).forEach((q, i) => line(...pts[i], ...q));
    // the Founder: a stick man, the flag in his hand
    b.add('chalk', new THREE.TorusGeometry(0.07, 0.011, 4, 20), -1.25, 2.42, Z0 + 0.12);
    line(-1.25, 2.35, -1.25, 2.05); line(-1.25, 2.05, -1.35, 1.8); line(-1.25, 2.05, -1.15, 1.8); line(-1.25, 2.25, -1.38, 2.12); line(-1.25, 2.25, -1.1, 2.3);
    line(-1.1, 1.85, -1.1, 2.7); poly([[-1.1, 2.7], [-0.88, 2.6], [-1.1, 2.5]]);
    // an arrow
    line(-0.85, 2.15, -0.6, 2.15); line(-0.6, 2.15, -0.67, 2.21); line(-0.6, 2.15, -0.67, 2.09);
    // the first hut: walls, a door, the roof
    poly([[-0.5, 1.85], [-0.5, 2.15], [-0.1, 2.15], [-0.1, 1.85], [-0.5, 1.85]]); poly([[-0.55, 2.13], [-0.3, 2.38], [-0.05, 2.13]]);
    poly([[-0.35, 1.85], [-0.35, 2.0], [-0.25, 2.0], [-0.25, 1.85]]);
    // an arrow
    line(0.02, 2.15, 0.27, 2.15); line(0.27, 2.15, 0.2, 2.21); line(0.27, 2.15, 0.2, 2.09);
    // the castle: two towers and the wall between with its battlements and gate, a flag on top
    poly([[0.4, 1.8], [0.4, 2.45], [0.6, 2.45], [0.6, 1.8]]); poly([[1.2, 1.8], [1.2, 2.45], [1.4, 2.45], [1.4, 1.8]]);
    poly([[0.6, 2.2], [0.65, 2.2], [0.65, 2.27], [0.73, 2.27], [0.73, 2.2], [0.82, 2.2], [0.82, 2.27], [0.9, 2.27], [0.9, 2.2], [0.98, 2.2], [0.98, 2.27], [1.06, 2.27], [1.06, 2.2], [1.2, 2.2]]);
    line(0.4, 1.8, 1.4, 1.8); poly([[0.8, 1.8], [0.8, 1.98], [0.9, 2.05], [1.0, 1.98], [1.0, 1.8]]);
    line(0.5, 2.45, 0.5, 2.7); poly([[0.5, 2.7], [0.66, 2.63], [0.5, 2.56]]);
  }
  // two rows of benches with a writing board in front, books open on them
  const rows = [2.3, 3.9], seats = [-1.7, 0, 1.7];
  for (const z of rows) {
    b.add('wood', boxGeo(5.6, 0.07, 0.4), 0, 0.45, z + 0.1);
    for (const x of [-2.6, 0, 2.6]) b.add('woodDark', boxGeo(0.08, 0.45, 0.35), x, 0.22, z + 0.1);
    b.add('wood', boxGeo(5.6, 0.05, 0.5).rotateX(0.18), 0, 0.78, z - 0.55);
    for (const x of [-2.6, 0, 2.6]) b.add('woodDark', boxGeo(0.08, 0.64, 0.4), x, 0.32, z - 0.55); // (its top under the sloping board's low edge)
    for (const x of seats) {
      b.add('clothIvory', boxGeo(0.42, 0.03, 0.3).rotateX(0.18), x, 0.82, z - 0.55);
      b.add('iron', cylGeo(0.035, 0.042, 0.07, 8), x + 0.5, 0.86, z - 0.62); // the ink bottle at the writing hand (owner 2026-11-01)
    }
  }
  // tall windows with daylight down the right wall, a candle stand by the lectern
  for (const z of [0.8, 3.1, 5.0]) {
    b.add('daylight', boxGeo(0.04, 1.8, 0.8), X1 - 0.01, 2.2, z);
    for (const y of [1.3, 3.1]) b.add('woodDark', boxGeo(0.1, 0.08, 1.0), X1 - 0.05, y, z);
    b.add('woodDark', boxGeo(0.1, 1.8, 0.06), X1 - 0.05, 2.2, z);
  }
  b.add('iron', cylGeo(0.03, 0.03, 1.3, 6), -1.75, 0.65, -0.3);
  b.add('clothIvory', cylGeo(0.04, 0.04, 0.2, 8), -1.75, 1.4, -0.3);
  b.add('flame', new THREE.ConeGeometry(0.03, 0.08, 6), -1.75, 1.54, -0.3);
  room.add(b.build(mats));

  const lights = [
    { l: new THREE.PointLight('#dfe6ee', 0, 12, 1.3), p: [X1 - 1.0, 2.4, 1.6], i: 11 }, // daylight from the windows
    { l: new THREE.PointLight('#dfe6ee', 0, 12, 1.3), p: [X1 - 1.0, 2.4, 4.2], i: 8 },
    { l: new THREE.PointLight('#ffd7a0', 0, 7, 1.6), p: [-1.6, 1.8, 0.1], i: 4 }, { l: new THREE.PointLight('#ffe9cc', 0, 7, 1.4), p: [0.7, 2.6, 1.6], i: 4 },
  ];
  for (const { l, p } of lights) { l.position.set(...p); l.visible = false; room.add(l); }

  // the students: seated scholars in their caps facing the master, writing; one raises a hand now and then
  const students = [];
  rows.forEach((z, r) => seats.forEach((x, k) => {
    const P = rig(M, color, { seated: true });
    P.root.position.set(x + (r ? 0.12 : -0.1), 0, z + 0.12);
    P.root.rotation.y = Math.PI + (x ? -Math.sign(x) * 0.12 : 0);
    P.l.hand.add(quill(M)); // the rig's `l` arm is the right hand (it faces +z)
    room.add(P.root);
    if (master && (r || k === 2)) P.root.visible = false; // (the camera stands over the back row: an arm and a quill of it came into the picture)
    students.push({ P, i: r * 3 + k });
  }));
  const hand = master ? 0 : 1 + (id % 5); // which student asks a question

  // the master, standing at the front facing the class, pointing at the slate and gesturing
  // (owner 2026-12-14: `master` false: no master of its own, the founder's lesson brings its teacher, stories/lesson.js)
  const ws = master ? buildWorkScene({ job: 'scholar', variant, anchor: toWorld(0, 0, 0.25), face: yaw, M, seed, id, level }) // the worn pieces of a level (levels3.js)
    : { group: new THREE.Group(), update() {} };
  room.attach(ws.group);
  const cam = (u) => {
    const k = ease(u);
    return { pos: toWorld(THREE.MathUtils.lerp(1.25, 1.1, k), THREE.MathUtils.lerp(2.75, 2.6, k), THREE.MathUtils.lerp(4.3, 3.9, k)), look: toWorld(-0.02, 1.25, 0.7), fov: FOV };
  };
  room.visible = false;
  return {
    ...ws,
    group: new THREE.Group(), // the master is part of the room
    room,
    cam,
    floorAt: () => room.position.y,
    students, // { P, i }: the front row's middle seat is i 1 (a villager's day sits there, stories/dayinlife.js)
    asker: hand,
    focus: toWorld(0, 1.4, 0.25),
    labelPos: toWorld(0, 2.75, 0.4),
    update(t, inside) {
      room.visible = !!inside;
      ws.update(t);
      // owner 2026-12-19: a raised arm passed before his face: it goes out to the side as it rises
      if (master && ws.rig.r.elbow) { // (2026-12-25, the critic: he raised an arm once: now one arm goes up to the slate again and again, the other beats the words)
        const g = 0.5 - 0.5 * Math.cos(t * 2.4); ws.rig.r.g.rotation.set(-0.35 - 1.9 * g, 0, 0.25); ws.rig.r.elbow.rotation.set(-0.5 * (1 - g), 0, 0);
        ws.rig.l.g.rotation.set(-0.75 - 0.2 * Math.sin(t * 6), 0, -0.1); ws.rig.l.elbow.rotation.set(-0.8 - 0.35 * Math.sin(t * 6), 0, 0);
      }
      if (master) for (const [arm, out] of [[ws.rig.r, 0.3], [ws.rig.l, -0.65]]) arm.g.rotation.z += out * THREE.MathUtils.smoothstep(-arm.g.rotation.x, 0.8, 2.0);
      for (const { P, i } of students) {
        const up = i === hand && Math.sin(t * 0.7 + 1) > 0.55;
        // writing (owner 2026-11-01): bent over the desk, the quill on the page in small strokes, the hand moving along the line
        P.body.rotation.x = up ? 0.05 : 0.25;
        // (the bend at the hips swings the arms back: more lift here)
        P.l.g.rotation.set(up ? -0.6 : -1.2 + 0.03 * Math.sin(t * 11 + i), up ? 0 : 0.14 * Math.sin(t * 1.7 + i * 2.1), up ? -0.1 : 0.35 + 0.02 * Math.sin(t * 13 + i)); // in over the page
        P.r.g.rotation.set(up ? -2.9 : -1.1, 0, up ? 0.1 : -0.25); // holding the page, or a hand up
        nod(P, up ? -0.1 : 0.3 + 0.25 * Math.max(0, Math.sin(t * 0.8 + i * 1.7)));
      }
      for (const { l, i } of lights) {
        l.visible = !!inside;
        l.intensity = inside ? i : 0;
      }
    },
  };
}

/**
 * A goose quill held in a hand (the arm along -y): the nib down at the page, the long white feather standing up out of the
 * fingers (local +z: up when the arm reaches forward to write), so it shows from the writer's own eyes too.
 */
export function quill(M) {
  const g = new THREE.Group();
  const nib = new THREE.Mesh(cylGeo(0.005, 0.009, 0.07, 6).rotateX(Math.PI / 2).translate(0, -0.05, -0.02), M.iron);
  const shaft = new THREE.Mesh(cylGeo(0.006, 0.006, 0.3, 6).rotateX(Math.PI / 2).translate(0, -0.03, 0.14), M.clothIvory);
  const vane = new THREE.Mesh(boxGeo(0.006, 0.055, 0.22).translate(0, -0.005, 0.19), M.clothIvory);
  for (const m of [nib, shaft, vane]) { m.rotation.x = 0.35; g.add(m); }
  return g;
}

// The University's library (owner 2026-10-30): the named librarian puts a book back on a tall shelf, reaching up to the
// gap it came from; shelves full of books along the back and left walls, a rolling ladder, a long reading table with
// candles where two scholars read and turn their pages. Like the lecture room: it stands at the librarian's place on the
// University's lawn and is only seen during the shot (own camera, a hard cut in and out).
const LIB = { X0: -3.4, X1: 3.4, Z0: -1.4, Z1: 5.6, CEIL: 4.4 };
const SHELF = { depth: 0.42, levels: [0.12, 0.62, 1.12, 1.62, 2.12, 2.62, 3.12], top: 3.6 };
const SPINES = ['#7a2a22', '#2f4a3a', '#2c3b5e', '#6b4a2a', '#8a6a2a', '#4a2f45', '#3b3328'];

export function buildLibraryRoom({ job = 'librarian', variant, anchor, away, M, seed, id, heightAt, rig, color }) {
  const { X0, X1, Z0, Z1, CEIL } = LIB;
  const room = new THREE.Group();
  const yaw = Math.atan2(Math.cos(away), Math.sin(away)); // local +z along `away`, toward the camera
  room.rotation.y = yaw;
  room.position.copy(anchor);
  room.updateMatrixWorld(true);
  let hi = -Infinity;
  const v = new THREE.Vector3();
  for (let i = 0; i <= 4; i++) for (let k = 0; k <= 4; k++) {
    room.localToWorld(v.set(X0 + (X1 - X0) * (i / 4), 0, Z0 + (Z1 - Z0) * (k / 4)));
    hi = Math.max(hi, heightAt(v.x, v.z));
  }
  room.position.y = hi + 0.12;
  room.updateMatrixWorld(true);
  const toWorld = (x, y, z) => room.localToWorld(new THREE.Vector3(x, y, z));

  const mats = { ...M, daylight: new THREE.MeshBasicMaterial({ color: '#dfe8ef' }) };
  SPINES.forEach((c, i) => { mats[`spine${i}`] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }); });
  const b = new Builder();
  const W = X1 - X0, D = Z1 - Z0, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  b.add('woodDark', boxGeo(W, 0.06, D, 2), cx, -0.03, cz);
  for (const x of [X0 - WALL / 2, X1 + WALL / 2]) b.add('stone', boxGeo(WALL, CEIL, D + 2 * WALL), x, CEIL / 2, cz);
  for (const z of [Z0 - WALL / 2, Z1 + WALL / 2]) b.add('stone', boxGeo(W, CEIL, WALL), cx, CEIL / 2, z);
  b.add('plaster', boxGeo(W + 2 * WALL, 0.12, D + 2 * WALL), cx, CEIL + 0.06, cz);
  for (let z = Z0 + 0.9; z < Z1; z += 1.5) b.add('woodDark', boxGeo(W, 0.24, 0.26), cx, CEIL - 0.12, z);
  // a run of shelves along a wall: uprights, boards, and the books on them, of many heights and colours, now and then one
  // leaning; `gap` leaves the place the librarian's book goes back to. `place(geo, u, y)` puts a piece u metres along the wall
  const r = (k) => rand01(seed, 'library', id, k);
  const shelves = (len, place, gap = null) => {
    const bays = Math.round(len / 1.2);
    for (let i = 0; i <= bays; i++) b.add('woodDark', place(boxGeo(0.07, SHELF.top, SHELF.depth), (len * i) / bays, SHELF.top / 2));
    for (const y of [...SHELF.levels, SHELF.top]) b.add('wood', place(boxGeo(len, 0.04, SHELF.depth), len / 2, y - 0.02));
    SHELF.levels.forEach((y, li) => {
      for (let u = 0.06, k = 0; u < len - 0.12; k++) {
        const key = `${len}:${li}:${k}`;
        const wd = 0.05 + 0.04 * r(`w${key}`), h = 0.28 + 0.14 * r(`h${key}`);
        if (gap && li === gap.level && Math.abs(u - gap.u) < 0.21) { u = gap.u + 0.215; continue; }
        if (r(`e${key}`) < 0.04) { u += 0.15; continue; } // an empty slot now and then
        const lean = r(`l${key}`) < 0.06 ? 0.22 : 0;
        b.add(`spine${Math.floor(r(`c${key}`) * SPINES.length)}`, place(boxGeo(wd, h, SHELF.depth - 0.08).rotateZ(lean), u + wd / 2 + lean * 0.12, y + h / 2));
        u += wd + 0.008 + lean * 0.2;
      }
    });
  };
  // the back wall (along +x from X0) and the left wall (along +z from the back shelves, as far as the reading table)
  const GAP = { level: 3, u: 2.8 }; // the shelf at 1.62 m, at the height of the librarian's eyes
  const back = (geo, u, y) => geo.translate(X0 + 0.1 + u, y, Z0 + SHELF.depth / 2);
  const left = (geo, u, y) => geo.rotateY(Math.PI / 2).translate(X0 + SHELF.depth / 2, y, Z0 + SHELF.depth + 0.1 + u);
  shelves(W - 0.2, back, GAP);
  shelves(3.6, left);
  // the rolling ladder against the back shelves, leaning in at the top
  const LX = 1.7;
  for (const s of [-1, 1]) b.add('woodDark', boxGeo(0.06, 3.7, 0.07).rotateX(-0.2), LX + s * 0.24, 1.82, Z0 + SHELF.depth + 0.42);
  for (let y = 0.3; y < 3.5; y += 0.36) b.add('wood', boxGeo(0.5, 0.04, 0.05), LX, y, Z0 + SHELF.depth + 0.79 - y * 0.2);
  // the long reading table with benches, open books, a pile of books, a candle at each end
  const TX = 1.9, TZ = 3.2, TL = 2.6; // to the right, clear of the camera
  b.add('wood', boxGeo(1.1, 0.07, TL), TX, 0.78, TZ);
  for (const dx of [-0.45, 0.45]) for (const dz of [-1.15, 1.15]) b.add('woodDark', boxGeo(0.08, 0.76, 0.08), TX + dx, 0.38, TZ + dz);
  for (const s of [-1, 1]) {
    b.add('wood', boxGeo(0.34, 0.06, TL - 0.2), TX + s * 0.85, 0.45, TZ);
    for (const dz of [-1.0, 1.0]) b.add('woodDark', boxGeo(0.3, 0.44, 0.07), TX + s * 0.85, 0.22, TZ + dz);
  }
  for (const [dx, dz] of [[-0.25, -0.5], [0.25, 0.6]]) b.add('clothIvory', boxGeo(0.3, 0.03, 0.4), TX + dx, 0.83, TZ + dz);
  for (let i = 0; i < 4; i++) b.add(`spine${i}`, boxGeo(0.22, 0.06, 0.3), TX + 0.1, 0.85 + i * 0.06, TZ - 1.0 + (i % 2) * 0.02);
  for (const dz of [-1.05, 1.05]) {
    b.add('clothIvory', cylGeo(0.035, 0.035, 0.18, 8), TX - 0.3, 0.9, TZ + dz);
    b.add('flame', new THREE.ConeGeometry(0.028, 0.07, 6), TX - 0.3, 1.03, TZ + dz);
  }
  // tall windows with daylight down the right wall
  for (const z of [0.6, 2.6, 4.6]) {
    b.add('daylight', boxGeo(0.04, 1.9, 0.8), X1 - 0.01, 2.4, z);
    for (const y of [1.45, 3.35]) b.add('woodDark', boxGeo(0.1, 0.08, 1.0), X1 - 0.05, y, z);
    b.add('woodDark', boxGeo(0.1, 1.9, 0.06), X1 - 0.05, 2.4, z);
  }
  room.add(b.build(mats));

  const lights = [
    { l: new THREE.PointLight('#dfe6ee', 0, 12, 1.3), p: [X1 - 1.0, 2.6, 1.0], i: 10 }, // daylight from the windows
    { l: new THREE.PointLight('#dfe6ee', 0, 12, 1.3), p: [X1 - 1.0, 2.6, 4.0], i: 8 },
    { l: new THREE.PointLight('#ffd7a0', 0, 7, 1.6), p: [TX, 2.3, TZ], i: 2 }, // the candles
    { l: new THREE.PointLight('#ffe2b8', 0, 7, 1.5), p: [-0.6, 2.2, Z0 + 3.0], i: 10 }, // on the shelves
  ];
  for (const { l, p } of lights) { l.position.set(...p); l.visible = false; room.add(l); }

  // two scholars reading at the table, facing each other across it; now and then one turns a page
  const readers = [-1, 1].map((s, i) => {
    const P = rig(M, color, { seated: true });
    P.root.position.set(TX + s * 0.85, 0, TZ + (i ? 0.6 : -0.5));
    P.root.rotation.y = -s * Math.PI / 2;
    room.add(P.root);
    return { P, i };
  });

  // the librarian along the back shelves, seen from the side (from behind it was a head without a face), at the gap with the book (acts.js, `shelve`)
  const LZ = Z0 + SHELF.depth + 0.55, GX = X0 + 0.1 + GAP.u;
  // (owner 2026-12-14: or the judge, reading the law there before the Hall of Justice stands)
  const ws = buildWorkScene({ job, variant, anchor: toWorld(GX - 0.42, 0, LZ), face: yaw + Math.PI / 2, M, seed, id });
  room.attach(ws.group);
  const look = toWorld(GX - 0.15, 1.42, LZ);
  const cam = (u) => {
    const k = ease(u);
    return { pos: toWorld(THREE.MathUtils.lerp(0.85, 0.5, k), /* (a little before him: beside him a cap hid his face) */ THREE.MathUtils.lerp(1.95, 1.85, k), THREE.MathUtils.lerp(2.55, 2.1, k)), look, fov: FOV };
  };
  room.visible = false;
  return {
    ...ws,
    group: new THREE.Group(), // the librarian is part of the room
    room,
    cam,
    floorAt: () => room.position.y,
    focus: toWorld(GX - 0.15, 1.4, LZ),
    labelPos: toWorld(GX - 0.35, 2.55, LZ + 0.15),
    update(t, inside) {
      room.visible = !!inside;
      ws.update(t);
      const dim = job === 'judge' ? 0.55 : 1; // (a white wig and a white page: they burned)
      for (const { P, i } of readers) {
        const turn = Math.max(0, Math.sin(t * 0.6 + i * 2.1)) ** 6; // a page turned now and then
        P.r.g.rotation.set(-0.95 - 0.35 * turn, 0, -0.5 * turn);
        P.l.g.rotation.set(-0.95, 0, 0);
        nod(P, 0.35 + 0.05 * Math.sin(t * 0.9 + i));
      }
      for (const { l, i } of lights) {
        l.visible = !!inside;
        l.intensity = inside ? i * dim : 0;
      }
    },
  };
}
