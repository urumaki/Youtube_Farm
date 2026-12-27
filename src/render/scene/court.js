// The courtroom of the Hall of Justice (owner 2026-11-14): a stone hall with the Judge's high bench on a dais at the back, the
// kingdom's arms and two banners behind it, the clerk's table with scrolls and a quill, the witness stand, the dock for the
// accused in the middle, benches for the public in rows toward the door, tall windows with daylight and candles on the
// bench. A closed room of its own deep under the castle mound (like the throne room), seen only in its shots and lit by its
// own lights while the camera is in (interior). Used by:
// - the Judge at work (`judge:hearing`: he reads the charge from a long scroll and looks over it at the accused; `judge:verdict`:
//   two knocks of the gavel on its block, then it points at the dock), the public on the benches and a nameless accused in the dock;
// - the trial (stories.js `trial`): day 1 the named accused in the dock, the named accuser pointing from the witness stand, the
//   named public; day 2 the verdict (the likes on the two's comments): the accused cheers, or is led out by the Bailiff to the
//   sentence; neither came: the dock and the stand stay empty and the Judge dismisses the case;
// - the quarrel made up in court (stories.js `quarrel`, step 'peace' with `court`): the two before the Judge, the cabbage cut
//   in two (or the chicken, the goat shared), a handshake.
// Room frame: x across, y up from the floor, z from the bench (-z) toward the door (+z). Nobody gets hurt.
import * as THREE from 'three';
import { JOBS } from '../../sim/tiers.js';
import { CASTLE } from '../../sim/world.js';
import { TRIAL_SENTENCES } from '../../sim/stories.js';
import { Builder, boxGeo, cylGeo } from './kit.js';
import { rig, nod, toolGeo, buildWorkScene } from './work.js';
import { reach } from './stories/masterpiece.js';
import { person, stride, legPose, castTag, flameMaterial, flicker, ease, clamp01 } from './stories/common.js';
import { chicken, goat } from './stories/quarrel.js';
import { folded } from './stories/happeningKit.js';

export const COURT_AT = new THREE.Vector3(0, CASTLE.ground - 100, 0); // under the castle, below the throne room
const HX = 5, Z0 = -5, Z1 = 7, H = 6.2;
const JUDGE = [0, 0.5, -3.7]; // the Judge on the dais behind the bench, facing the room (+z)
const DOCK = [0, 0.1, 0.65]; // the accused, facing the bench (-z)
const WITNESS = [3.0, 0.3, -1.5];
const CLERK = [-3.0, 0, -2.25];
const BAILIFF = [-1.35, 0, 0.95];
const FOLK = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d', '#7b6a43', '#5a6f6a', '#8e6a5a'];
// the seats on the public benches, front rows first, nearest the aisle first (x, z)
const SEATS = [];
for (const z of [2.6, 3.8, 5.0]) for (const dx of [0.95, 1.85, 2.75]) for (const s of [-1, 1]) SEATS.push([s * dx, z]);
const span = (u, a, b) => clamp01((u - a) / (b - a));
const lerp = THREE.MathUtils.lerp;

/** The room, its lights and its people's places. `toWorld(x, y, z)`: a room point in the world. */
function courtroom(M, { dock = true } = {}) {
  const group = new THREE.Group();
  group.position.copy(COURT_AT);
  group.visible = false;
  const toWorld = (x, y, z) => new THREE.Vector3(x, y, z).add(COURT_AT);
  const b = new Builder();
  const W = 2 * HX, D = Z1 - Z0, cz = (Z0 + Z1) / 2;
  b.add('stoneDark', boxGeo(W, 0.3, D, 2), 0, -0.15, cz);
  b.add('clothRed', boxGeo(1.4, 0.03, Z1 - 1.4), 0, 0.015, (1.4 + Z1) / 2); // the aisle's carpet, from the dock to the door
  for (const s of [-1, 1]) b.add('stone', boxGeo(0.4, H, D + 0.8), s * (HX + 0.2), H / 2, cz);
  b.add('stone', boxGeo(W + 0.8, H, 0.4), 0, H / 2, Z0 - 0.2);
  b.add('stone', boxGeo(W + 0.8, H, 0.4), 0, H / 2, Z1 + 0.2);
  b.add('woodDark', boxGeo(W + 0.8, 0.3, D + 0.8), 0, H + 0.15, cz);
  for (let z = Z0 + 1; z < Z1; z += 2) b.add('woodDark', boxGeo(W, 0.3, 0.3), 0, H - 0.15, z); // the beams
  b.add('woodDark', boxGeo(2.2, 3.4, 0.2), 0, 1.7, Z1 - 0.05); // the door
  // the dais and the Judge's high bench: its front panel hides him to the chest, a tall chair back behind him
  b.add('stone', boxGeo(5.4, 0.5, 2.3), 0, 0.25, -3.85);
  b.add('woodDark', boxGeo(4.4, 1.41, 0.3), 0, 0.705, -2.85); // (owner 2026-11-14: lower, so the Judge shows to the chest)
  b.add('wood', boxGeo(4.6, 0.09, 0.85), 0, 1.45, -3.1);
  b.add('clothRed', boxGeo(1.6, 0.8, 0.02), 0, 0.9, -2.69); // a red cloth hanging down the bench's front
  b.add('woodDark', boxGeo(1.0, 2.7, 0.14), 0, 1.85, -4.45);
  b.add('clothRed', boxGeo(0.8, 1.2, 0.03), 0, 2.4, -4.37);
  // on the bench: a book, two candles, an inkpot
  b.add('clothIvory', boxGeo(0.55, 0.04, 0.38), -0.75, 1.515, -3.1);
  for (const x of [-1.9, 1.9]) { b.add('clothIvory', cylGeo(0.04, 0.04, 0.22, 8), x, 1.61, -3.2); b.add('lamp', new THREE.SphereGeometry(0.03, 6, 4).scale(1, 1.6, 1), x, 1.76, -3.2); }
  b.add('iron', cylGeo(0.05, 0.06, 0.09, 10), 0.9, 1.54, -3.0);
  // the clerk's table, a stool, scrolls
  b.add('wood', boxGeo(1.4, 0.07, 0.65), CLERK[0], 0.77, CLERK[2] + 0.65);
  for (const [dx, dz] of [[-0.6, 0.38], [0.6, 0.38], [-0.6, 0.92], [0.6, 0.92]]) b.add('woodDark', boxGeo(0.07, 0.76, 0.07), CLERK[0] + dx, 0.38, CLERK[2] + dz);
  b.add('woodDark', boxGeo(0.45, 0.45, 0.4), CLERK[0], 0.22, CLERK[2] - 0.1);
  for (let i = 0; i < 3; i++) b.add('clothIvory', cylGeo(0.04, 0.04, 0.4, 8).rotateZ(Math.PI / 2), CLERK[0] + 0.35, 0.84 + i * 0.075, CLERK[2] + 0.75 - i * 0.04);
  b.add('clothIvory', boxGeo(0.45, 0.02, 0.32), CLERK[0] - 0.2, 0.82, CLERK[2] + 0.6);
  // the witness stand: a low platform with a rail on three sides
  b.add('woodDark', boxGeo(1.2, 0.3, 1.2), WITNESS[0], 0.15, WITNESS[2]);
  b.add('wood', boxGeo(1.2, 0.08, 0.08), WITNESS[0], 1.35, WITNESS[2] + 0.56);
  b.add('woodDark', boxGeo(1.2, 1.05, 0.05), WITNESS[0], 0.82, WITNESS[2] + 0.58);
  for (const s of [-1, 1]) b.add('woodDark', boxGeo(0.05, 1.05, 1.2), WITNESS[0] + s * 0.58, 0.82, WITNESS[2]);
  // the dock: a wooden pen open at the back
  if (dock) {
  b.add('wood', boxGeo(1.5, 0.1, 1.1), DOCK[0], 0.05, DOCK[2]);
  b.add('woodDark', boxGeo(1.5, 1.0, 0.07), DOCK[0], 0.6, DOCK[2] - 0.55);
  b.add('wood', boxGeo(1.6, 0.08, 0.12), DOCK[0], 1.12, DOCK[2] - 0.55);
  for (const s of [-1, 1]) { b.add('woodDark', boxGeo(0.07, 1.0, 1.1), DOCK[0] + s * 0.75, 0.6, DOCK[2]); b.add('wood', boxGeo(0.12, 0.08, 1.15), DOCK[0] + s * 0.75, 1.12, DOCK[2]); }
  }
  // the public benches, a seat and a back each
  for (const z of [2.6, 3.8, 5.0]) for (const s of [-1, 1]) {
    b.add('wood', boxGeo(3.0, 0.07, 0.42), s * 1.85, 0.44, z);
    b.add('woodDark', boxGeo(3.0, 0.55, 0.06), s * 1.85, 0.75, z + 0.24);
    for (const dx of [-1.35, 1.35]) b.add('woodDark', boxGeo(0.08, 0.42, 0.38), s * 1.85 + dx, 0.21, z);
  }
  group.add(b.build(M));
  const add = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); return m; };
  // the kingdom's arms over the bench, a banner each side, the gold scales of justice above
  add(new THREE.PlaneGeometry(1.8, 1.8), M.arms, 0, 4.25, Z0 + 0.02);
  for (const s of [-1, 1]) add(new THREE.PlaneGeometry(1.0, 2.6), M.cloth, s * 2.3, 3.6, Z0 + 0.03);
  add(boxGeo(0.08, 0.7, 0.06), M.gold, 0, 5.55, Z0 + 0.05);
  add(boxGeo(1.4, 0.07, 0.06), M.gold, 0, 5.85, Z0 + 0.05);
  for (const s of [-1, 1]) { add(boxGeo(0.03, 0.4, 0.03), M.gold, s * 0.65, 5.65, Z0 + 0.06); add(cylGeo(0.2, 0.12, 0.06, 12), M.gold, s * 0.65, 5.45, Z0 + 0.12); }
  // tall windows with daylight down both side walls
  const daylight = new THREE.MeshBasicMaterial({ color: '#dfe8ef' });
  for (const s of [-1, 1]) for (const z of [-1.5, 2.0, 5.2]) add(new THREE.PlaneGeometry(1.0, 2.6), daylight, s * (HX - 0.01), 3.6, z, -s * Math.PI / 2);
  // the lights: daylight from the windows, a warm fill over the bench, the candles
  const lights = [];
  const light = (color, i, d, x, y, z) => { const l = new THREE.PointLight(color, 0, d, 1.4); l.position.set(x, y, z); l.visible = false; l.userData.i = i; group.add(l); lights.push(l); return l; };
  light('#dfe6ee', 11, 13, -3.6, 3.6, 0.5); light('#dfe6ee', 11, 13, 3.6, 3.6, 0.5); light('#dfe6ee', 8, 12, 0, 3.8, 4.5); light('#ffe6c4', 9, 9, 1.6, 3.6, -1.2);
  light('#ffd9a8', 7, 11, 0, 5.4, 0.8); // (owner 2026-11-14: nearer the bench it burnt the Judge's face white)
  light('#ffe9cf', 9, 2.7, 0.5, 2.3, -0.75); // (2026-12-24: on the one in the dock, seen from the bench)
  const flames = [-1.9, 1.9].map((x) => add(new THREE.ConeGeometry(0.035, 0.1, 6).translate(0, 0.05, 0), flameMaterial('#ffb347'), x, 1.76, -3.2));
  return {
    group, toWorld, spot: lights[lights.length - 1],
    setOn(on, t) {
      group.visible = on;
      for (const l of lights) { l.visible = on; l.intensity = on ? 0.62 * l.userData.i * (1 + 0.04 * Math.sin(t * 9 + l.position.x)) : 0; }
      if (on) flames.forEach((f, k) => flicker(f, t, k));
    },
  };
}

/** Somebody at a room spot, turned `ry` (0: facing +z, toward the door). */
function at(P, [x, y, z], ry) {
  P.root.position.set(x, y, z);
  P.root.rotation.set(0, ry, 0);
}
/** The public on the benches: the named first (tags), then nameless villagers; `n` people in all. */
function benches(R, M, named = [], n = 10) {
  return Array.from({ length: Math.max(n, named.length) }, (_, i) => {
    const c = named[i] || null;
    const P = rig(M, c ? JOBS[c.job]?.color || FOLK[i % FOLK.length] : FOLK[i % FOLK.length], { seated: true });
    const [x, z] = SEATS[i % SEATS.length];
    at(P, [x, 0, z], Math.PI);
    P.c = c; P.i = i;
    R.group.add(P.root);
    return P;
  });
}
/** The public: heads turning to whisper, now and then a hand to the mouth; `cheer` 0..1 arms up, `gasp` 0..1 hands to the head. */
function murmur(people, t, { cheer = 0, gasp = 0 } = {}) {
  for (const P of people) {
    const ph = t * 1.3 + P.i * 1.7;
    P.head.rotation.y = P.hat.rotation.y = 0.35 * Math.sin(ph) * (1 - cheer);
    const whisper = Math.max(0, Math.sin(ph * 0.7)) ** 8;
    if (cheer > 0 && P.i % 3 !== 2) { P.r.g.rotation.set(-2.7 * cheer + 0.25 * Math.sin(t * 9 + P.i), 0, -0.2); P.l.g.rotation.set(-2.6 * cheer, 0, 0.2); }
    else if (gasp > 0) { P.r.g.rotation.set(-2.6 * gasp, 0, -0.5 * gasp); P.l.g.rotation.set(-2.6 * gasp, 0, 0.5 * gasp); }
    else { P.r.g.rotation.set(-0.5 - 0.9 * whisper, 0, -0.1); P.l.g.rotation.set(-0.5, 0, 0.1); }
  }
}
/** A standing person of the room (walking legs), dressed for their job. */
function standing(R, M, c, color, spot, ry) {
  const P = person(M, color);
  P.c = c;
  at(P, spot, ry);
  R.group.add(P.root);
  return P;
}
const tagFor = (c, fallback, sub) => (c ? castTag(c, sub) : { pos: new THREE.Vector3(), title: fallback, sub: sub ?? '' });
function placeTags(R, labels, tmp = new THREE.Vector3()) {
  for (const l of labels) l.pos.copy(R.toWorld(0, 0, 0)).add(tmp.copy(l.P.root.position).setY(l.P.root.position.y + (l.h ?? 2.4)));
}

// ===== the Judge at work =====

/** The Judge at the bench: hearing a case (stamping the record) or giving a verdict (rising, the hand up). */
export function buildCourtJob({ variant, M, seed, id }) {
  const R = courtroom(M);
  const ws = buildWorkScene({ job: 'judge', variant, anchor: R.toWorld(...JUDGE), face: 0, M, seed, id });
  R.group.attach(ws.group);
  const clerk = rig(M, '#4e5a6a', { seated: true });
  at(clerk, CLERK, 0);
  R.group.add(clerk.root);
  const accused = standing(R, M, null, FOLK[2], DOCK, Math.PI);
  const bailiff = standing(R, M, null, JOBS.bailiff.color, BAILIFF, Math.PI);
  bailiff.r.hand.add(toolGeo('mace', M));
  const pub = benches(R, M, [], 10);
  const verdict = variant === 'verdict', gavel = new THREE.Group(), loose = new THREE.Group();
  if (verdict) {
    gavel.add(new THREE.Mesh(cylGeo(0.018, 0.022, 0.34, 8).translate(0, 0.14, 0), M.wood), new THREE.Mesh(cylGeo(0.06, 0.06, 0.18, 14).rotateX(Math.PI / 2).translate(0, 0.31, 0), M.wood)); gavel.children[1].geometry.rotateY(Math.PI / 2);
    for (const s of [-1, 1]) gavel.add(new THREE.Mesh(cylGeo(0.064, 0.064, 0.025, 14).rotateZ(Math.PI / 2).translate(s * 0.075, 0.31, 0), M.gold));
    gavel.scale.setScalar(1.35); loose.add(...gavel.children.slice(1).map((m) => m.clone())); loose.scale.setScalar(1.35); for (const m of loose.children) m.geometry = m.geometry.clone().translate(0, -0.31, 0); ws.rig.root.add(loose);
    ws.rig.root.add(gavel);
  }
  const block = new THREE.Mesh(cylGeo(0.13, 0.15, 0.08, 18), verdict ? new THREE.MeshStandardMaterial({ color: '#c99455', roughness: 0.7 }) : M.wood), scroll = new THREE.Group();
  if (verdict) { block.position.set(0.42, 1.55, JUDGE[2] + 0.81); R.group.add(block); }
  else {
    const paper = new THREE.Mesh(boxGeo(0.4, 0.46, 0.008).translate(0, -0.2, 0), M.clothIvory); scroll.add(paper); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(boxGeo(0.28, 0.018, 0.004), new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.9 })); m.position.set(0, -0.08 - 0.09 * i, 0.006); paper.add(m); }
    for (const y of [0.03, -0.43]) { scroll.add(new THREE.Mesh(cylGeo(0.026, 0.026, 0.42, 10).rotateZ(Math.PI / 2).translate(0, y, 0), M.clothIvory)); for (const s of [-1, 1]) scroll.add(new THREE.Mesh(cylGeo(0.018, 0.018, 0.08, 8).rotateZ(Math.PI / 2).translate(s * 0.25, y, 0), M.wood)); }
    scroll.add(new THREE.Mesh(cylGeo(0.05, 0.05, 0.02, 14).rotateX(Math.PI / 2).translate(0.1, -0.34, 0.012), M.clothRed)); // the seal
    ws.rig.root.add(scroll); scroll.children.slice(4).forEach((m) => { m.visible = false; }); // (one long sheet: from the hands to the bench and down its front)
    // the list of complaints: it unrolls over the bench and down its front, all the way to the floor (2026-12-27)
    const lines = new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.9 }), strip = new THREE.Group(); ws.rig.root.add(strip); scroll.userData.strip = strip;
    const flat = new THREE.Mesh(boxGeo(0.4, 0.008, 1).translate(0, 0, 0.5), M.clothIvory), front = new THREE.Mesh(boxGeo(0.4, 1, 0.01).translate(0, -0.5, 0), M.clothIvory), roll = new THREE.Mesh(cylGeo(0.055, 0.055, 0.44, 14).rotateZ(Math.PI / 2), M.clothIvory), marks = Array.from({ length: 16 }, () => new THREE.Mesh(boxGeo(0.28, 0.018, 0.004), lines)); strip.add(flat, front, roll, ...marks); Object.assign(strip.userData, { flat, front, roll, marks });
  }
  const look = R.toWorld(0, 2.15, JUDGE[2]);
  const cam = (u) => {
    const k = ease(u);
    // over the heads of the public, in toward the bench (2026-12-24: he was a dot at the end of the room)
    return verdict
      ? { pos: R.toWorld(lerp(1.35, 1.1, k), lerp(2.4, 2.35, k), lerp(0.0, -0.5, k)), look: look.clone().setY(look.y - 0.12), fov: 46 }
      : { pos: R.toWorld(lerp(1.3, 1.05, k), lerp(2.35, 2.3, k), lerp(0.0, -0.4, k)), look: look.clone().setY(look.y - 0.55), fov: 50 };
  };
  return {
    ...ws,
    group: new THREE.Group(), // the Judge is part of the room
    room: R.group,
    cam,
    floorAt: () => COURT_AT.y,
    focus: R.toWorld(0, 2.0, JUDGE[2]),
    labelPos: R.toWorld(0, JUDGE[1] + 2.5, JUDGE[2]),
    update(t, inside, t0 = 0) {
      R.setOn(!!inside, t);
      ws.update(t);
      if (!verdict) { // he reads the charge, line after line, then lowers the scroll and looks over it at the one in the dock
        const c = inside ? t - t0 : t % 5, drop = ease(Math.min(1, Math.max(0, (c - 0.7) / 1.1))), P = ws.rig, y = 1.36 + 0.02 * Math.sin(t * 5), z = 0.4, U = scroll.userData.strip.userData;
        reach(P, 'r', new THREE.Vector3(0.24, y, z)); reach(P, 'l', new THREE.Vector3(-0.24, y, z)); scroll.position.set(0, y, z + 0.03); scroll.rotation.x = -0.35;
        // bench frame of the Judge: its top at 1.0, its front edge at 1.03
        const topY = 1.03, edge = 1.1, z0 = z + 0.2, len = 0.12 + 1.75 * drop, along = Math.min(edge - z0, len), fall = Math.max(0, len - along);
        U.flat.position.set(0, topY, z0); U.flat.scale.z = Math.max(0.01, along); U.front.visible = fall > 0.01; U.front.position.set(0, topY, edge); U.front.scale.y = Math.max(0.01, fall); U.roll.position.set(0, fall > 0.01 ? topY - fall : topY + 0.05, fall > 0.01 ? edge + 0.05 : z0 + along); U.roll.rotation.x = len * 9; U.roll.scale.setScalar(1.35 - 0.55 * drop);
        U.marks.forEach((m, i) => { const d = 0.1 + i * 0.1; m.visible = d < len - 0.05; if (d < along) { m.rotation.x = -Math.PI / 2; m.position.set(0, topY + 0.008, z0 + d); } else { m.rotation.x = 0; m.position.set(0, topY - (d - along), edge + 0.009); } });
        const look = ease(Math.min(1, Math.max(0, (c - 1.7) / 0.3))); P.body.rotation.x = 0.04; P.body.rotation.y = 0.05 * Math.sin(t * 5) * (1 - look); P.head.rotation.y = 0.3 * Math.sin(t * 6) * (1 - look); nod(P, 0.14 * (1 - look) - 0.16 * look + 0.04 * Math.sin(t * 5));
      }
      if (verdict) { // three blows on the block; at the third the gavel's head flies off, and the Judge looks at the stick in his hand (2026-12-27)
        const P = ws.rig, c = inside ? t - t0 : t % 3.2, BLOWS = [0.45, 1.15, 1.9], sp = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a))), last = BLOWS[2], down = Math.max(...BLOWS.map((a) => sp(c, a - 0.1, a) ** 2 * (1 - ease(sp(c, a + (a === last ? 0.3 : 0.2), a + (a === last ? 0.6 : 0.38)))))), stare = ease(sp(c, last + 0.35, last + 0.65)), off = c - last;
        const hand = new THREE.Vector3(0.5, 1.74, 0.24).lerp(new THREE.Vector3(0.42, 1.17, 0.4), down).lerp(new THREE.Vector3(0.3, 1.5, 0.48), stare); P.body.rotation.x = 0.14 * down - 0.05 * stare; reach(P, 'r', hand); P.root.updateMatrixWorld(true); gavel.position.copy(P.root.worldToLocal(P.r.hand.getWorldPosition(hand))); /* (the handle in the fist, also where the arm does not reach) */
        gavel.rotation.x = lerp(lerp(-0.45, 1.5, down), 0.1, stare); gavel.children.forEach((m, i) => { m.visible = i === 0 || off < 0; }); loose.visible = off >= 0;
        if (off >= 0) { const q = Math.min(off, 0.86); loose.position.set(0.42 + 0.35 * q, 1.17 + 3.0 * q - 3.55 * q * q, 0.82 + 0.1 * q); loose.rotation.set(0, 0.5 * q, q * 14); /* (end over end, side on to us) */ if (off > 0.86) { loose.rotation.set(0, 0.6, 0); loose.position.y = 1.1; } }
        block.position.y = 1.55 + BLOWS.reduce((m, a) => Math.max(m, c > a ? 0.05 * Math.max(0, Math.sin(Math.min(1, (c - a) / 0.16) * Math.PI)) * (a === last ? 1.6 : 1) : 0), 0) * (down < 0.95 ? 1 : 0);
        reach(P, 'l', new THREE.Vector3(-0.28, 1.18, 0.5).lerp(new THREE.Vector3(-0.42, 1.45, 0.42), stare)); nod(P, 0.12 * down - 0.2 * (1 - stare) + 0.1 * stare); P.head.rotation.y = P.hat.rotation.y = 0.35 * stare + 0.12 * Math.sin(t * 7) * stare;
      }
      clerk.r.g.rotation.set(-0.95 + 0.06 * Math.sin(t * 7), 0, -0.1 * Math.sin(t * 2)); clerk.l.g.rotation.set(-0.9, 0, 0); nod(clerk, 0.4);
      accused.r.g.rotation.set(-0.2, 0, -0.1); accused.l.g.rotation.set(-0.2, 0, 0.1); nod(accused, verdict ? -0.15 : 0.1 * Math.sin(t * 0.8));
      bailiff.r.g.rotation.set(-0.5, 0, 0); bailiff.l.g.rotation.set(-0.3, 0, 0.1);
      murmur(pub, t);
    },
  };
}

// ===== the trial =====
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hands = (P, r, l) => { P.root.updateWorldMatrix(true, true); if (r) reach(P, 'r', r); if (l) reach(P, 'l', l); };
/** The Judge's gavel and its block on the bench; `pose(J, k)`: 0 up by his ear, 1 on the block. */
function gavelOf(M, R, J) {
  const g = new THREE.Group(), add = (geo, mat, p) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; p.add(m); return m; };
  add(cylGeo(0.022, 0.026, 0.4, 10).translate(0, 0.16, 0), M.wood, g); add(cylGeo(0.085, 0.085, 0.24, 18).rotateX(Math.PI / 2).translate(0, 0.38, 0), M.wood, g); for (const s of [-1, 1]) add(cylGeo(0.09, 0.09, 0.03, 18).rotateX(Math.PI / 2).translate(0, 0.38, s * 0.09), M.gold, g);
  J.root.add(g);
  add(cylGeo(0.14, 0.16, 0.08, 20), M.wood, R.group).position.set(0.4, 1.535, JUDGE[2] + 0.86);
  return { g, pose(k) { const h = V(0.42, 1.72, 0.12).lerp(V(0.4, 1.12, 0.44), k); g.position.copy(h); g.rotation.x = lerp(-0.4, 1.5, k); hands(J, h, null); J.body.rotation.x = 0.16 * k; } };
}
/** How far down the gavel is (0..1) at time `t`, for blows at `times` (seconds). */
const blow = (t, times) => Math.max(0, ...times.map((b) => (t < b ? span(t, b - 0.12, b) ** 2 : 1 - ease(span(t, b + 0.2, b + 0.4)))));
/** What the one found guilty does down the aisle, by sentence: { update(A, t, step) }. */
function penance(M, A, sentence) {
  const g = new THREE.Group(), add = (geo, mat, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; }; A.root.add(g);
  if (sentence === 'water') {
    const blue = new THREE.MeshStandardMaterial({ color: '#7fb6d6', roughness: 0.2 }), drops = Array.from({ length: 16 }, () => add(new THREE.SphereGeometry(0.035, 10, 8), blue, 0, -5, 0)), pails = [-1, 1].map((q) => { const p = new THREE.Group(); p.scale.setScalar(1.3); p.position.set(q * 0.6, 1.44, 0); g.add(p); add(cylGeo(0.012, 0.012, 0.5, 6), M.iron, 0, -0.25, 0, p); add(new THREE.CylinderGeometry(0.2, 0.15, 0.34, 18, 1, true), M.wood, 0, -0.66, 0, p).material = Object.assign(new THREE.MeshStandardMaterial({ color: '#b98d58', roughness: 0.8 }), { side: THREE.DoubleSide }); add(cylGeo(0.185, 0.185, 0.02, 18), blue, 0, -0.52, 0, p); for (const y of [-0.55, -0.76]) add(new THREE.TorusGeometry(y > -0.6 ? 0.195 : 0.17, 0.014, 6, 22).rotateX(Math.PI / 2), M.iron, 0, y, 0, p); return p; });
    add(cylGeo(0.055, 0.055, 1.5, 12).rotateZ(Math.PI / 2), M.wood, 0, 1.46, 0.06); // (the yoke: light wood, thick, seen before the shoulders)
    return (t, w) => { g.rotation.z = 0.09 * Math.sin(w * 0.5); pails.forEach((p, i) => { p.rotation.set(0.3 * Math.sin(w + i), 0, 0.36 * Math.sin(w * 0.5 + i) - g.rotation.z); }); drops.forEach((d, i) => { const q = (t * 1.6 + i * 0.37) % 1, z = i % 2 ? 1 : -1; d.position.set(z * (0.6 + 0.32 * q * (1 + (i % 3))/2), 0.95 + 0.9 * q - 2.0 * q * q, 0.2 * Math.sin(i * 2.4)); }); hands(A, V(0.42, 1.5, 0.06), V(-0.42, 1.5, 0.06)); A.body.rotation.x = 0.14; };
  }
  if (sentence === 'sweep') { const br = toolGeo('broom', M); A.r.hand.add(br); return (t) => { const w = Math.sin(t * 6); A.body.rotation.set(0.22, 0.3 * w, 0); hands(A, V(0.2 + 0.18 * w, 1.0, 0.45), V(-0.05 + 0.18 * w, 1.25, 0.42)); }; }
  if (sentence === 'song') return (t) => { const w = Math.sin(t * 3.2); A.body.rotation.set(-0.14, 0, 0.12 * w); nod(A, -0.3 - 0.1 * Math.abs(w)); hands(A, w > 0 ? V(0.62, 1.55, 0.35) : V(0.1, 1.12, 0.34), w > 0 ? V(-0.1, 1.12, 0.34) : V(-0.62, 1.55, 0.35)); };
  // a tower of tankards, or of pies, up over the head, that leans one way and the other
  const n = sentence === 'pies' ? 8 : 7, tower = Array.from({ length: n }, () => { const p = new THREE.Group(); g.add(p); if (sentence === 'pies') { add(cylGeo(0.24, 0.19, 0.1, 20), M.hay, 0, 0.05, 0, p); add(new THREE.SphereGeometry(0.21, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1), M.hay, 0, 0.1, 0, p); } else { add(cylGeo(0.13, 0.12, 0.2, 16), M.wood, 0, 0.1, 0, p); for (const y of [0.04, 0.16]) add(cylGeo(0.135, 0.135, 0.02, 16), M.iron, 0, y, 0, p); add(new THREE.TorusGeometry(0.06, 0.016, 6, 14), M.iron, 0.16, 0.1, 0, p); } return p; });
  const H = sentence === 'pies' ? 0.17 : 0.205;
  return (t, w) => { const lean = 0.05 * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 5.3); tower.forEach((p, i) => { p.position.set(lean * i * i * 0.42, 1.02 + i * H, 0.46); p.rotation.set(0, i, -lean * i * 0.8); }); hands(A, V(0.16, 0.99, 0.45), V(-0.16, 0.99, 0.45)); A.body.rotation.set(-0.06, 0, -lean * 2.5); nod(A, -0.25); };
}

/** The trial (stories.js `trial`): the accusation (step 'trial') or the verdict (step 'verdict'), one shot each. */
export function buildTrial({ story, M }) {
  if (!story.accused) return null;
  const R = courtroom(M);
  const verdict = story.step === 'verdict';
  const J = standing(R, M, story.judge, JOBS.judge.color, JUDGE, 0);
  const A = standing(R, M, story.accused, JOBS[story.accused.job]?.color || FOLK[0], DOCK, Math.PI);
  const Wt = story.accuser ? standing(R, M, story.accuser, JOBS[story.accuser.job]?.color || FOLK[1], WITNESS, -0.75) : null;
  const B = standing(R, M, story.bailiff, JOBS.bailiff.color, BAILIFF, Math.PI);
  B.r.hand.add(toolGeo('mace', M));
  const clerk = rig(M, '#4e5a6a', { seated: true });
  at(clerk, CLERK, 0);
  R.group.add(clerk.root);
  const pub = benches(R, M, (story.crowd || []).slice(0, 6), 12);
  // the verdict: the likes under the names; a party who never commented is not in court
  const likes = story.likes || {}, dismissed = story.outcome === 'dismissed';
  const n = (x) => `${x} like${x === 1 ? '' : 's'}`;
  const sub = (role, k) => (verdict && likes[k] !== null && likes[k] !== undefined ? `${role} · ${n(likes[k])}` : role);
  const away = { accused: verdict && (likes.accused ?? null) === null, accuser: verdict && (likes.accuser ?? null) === null };
  if (away.accused) A.root.visible = false;
  if (Wt && away.accuser) Wt.root.visible = false;
  const gv = gavelOf(M, R, J);
  const labels = [
    ...(away.accused ? [] : [{ P: A, ...tagFor(story.accused, 'Accused', sub('Accused', 'accused')) }]),
    { P: J, ...tagFor(story.judge, 'The Judge', story.judge ? 'Judge' : ''), h: 2.5 },
    ...(Wt && !away.accuser ? [{ P: Wt, ...tagFor(story.accuser, 'Accuser', sub('Accuser', 'accuser')), h: 2.3 }] : []),
    ...(story.bailiff ? [{ P: B, ...tagFor(story.bailiff, 'Bailiff', 'Bailiff') }] : []),
    ...pub.filter((P) => P.c).slice(0, 3).map((P) => ({ P, ...castTag(P.c), h: 1.6 })),
  ];
  const guilty = !!story.guilty, REVEAL = 0.42, there = !away.accused, act = guilty && there ? penance(M, A, story.sentence) : null;
  if (act) for (const c of A.root.children) if (c !== A.body && c.isGroup && !A.legs.includes(c)) c.visible = false; // (its load only when it walks)
  const load = act ? A.root.children[A.root.children.length - 1] : null;
  // (2026-12-24, the critic: one still picture from behind a hat) pictures: the accuser shouts over the rail, the Judge bangs for order, the
  // accused seen from the bench; the verdict: the accused bites his nails, the Judge gets up and strikes, then down the aisle with the sentence
  const bees = !verdict && /bee/i.test(story.charge || '') ? Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8).scale(1, 0.85, 1.4), M.gold); for (const z of [-0.012, 0.018]) m.add(new THREE.Mesh(new THREE.TorusGeometry(0.0275, 0.006, 6, 16), new THREE.MeshBasicMaterial({ color: '#1c1410' })).translateZ(z)); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 6).scale(1.1, 0.12, 0.6).translate(s * 0.036, 0.03, 0), new THREE.MeshStandardMaterial({ color: '#eef6fa', transparent: true, opacity: 0.75 })); w.userData.s = s; m.add(w); } m.scale.setScalar(1.25); R.group.add(m); return m; }) : [];
  const front = (k) => ({ pos: R.toWorld(lerp(1.0, 0.75, k), 2.0, lerp(-2.25, -1.85, k)), look: R.toWorld(-0.05, 1.42, 0.7), fov: 50 }), judge = (k) => ({ pos: R.toWorld(0.75 - 0.2 * k, 2.15, lerp(-0.75, -1.05, k)), look: R.toWorld(0.02, lerp(1.95, 2.1, k), -3.7), fov: 50 });
  const BANGS = [0.35, 0.415, 0.48], CUTS = [0.3, 0.54], DUCK = 0.17, WALK = 0.6;
  if (verdict) for (const P of pub) if (Math.abs(P.root.position.x) < 1) P.root.position.x = 1.25 * Math.sign(P.root.position.x); // (room in the aisle for the buckets)
  const why = dismissed ? 'Neither of them commented' : away.accused ? 'The accused never commented' : away.accuser ? 'The accuser never commented'
    : guilty ? `Accuser ${n(likes.accuser)} · Accused ${n(likes.accused)}` : `Accused ${n(likes.accused)} · Accuser ${n(likes.accuser)}`;
  return {
    group: R.group, labels, interior: true, low: true,
    banner: verdict ? 'The verdict...' : 'Order in the court!',
    bannerAt: verdict ? (t, t0, t1) => ((t - t0) / (t1 - t0) < REVEAL ? 'The verdict...' : dismissed ? 'CASE DISMISSED!' : guilty ? 'GUILTY!' : 'INNOCENT!') : undefined,
    footer: verdict
      ? `${why}${guilty && story.sentence ? ` · Sentence: ${TRIAL_SENTENCES[story.sentence]}` : ''}`
      : `Accused of ${story.charge}. You two, comment: most likes wins!`,
    focus: R.toWorld(0, 1.6, -1.2),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => (verdict ? [0.25, 0.31, REVEAL] : BANGS).map((b) => [t0 + b * (t1 - t0), 'chop']) },
    cam(u) {
      if (!verdict) {
        if (Wt && there && u >= 0.8) { const k = span(u, 0.8, 1); return { pos: R.toWorld(1.05 + 0.15 * k, 2.0, -0.05), look: R.toWorld(2.95, 1.95, -1.5), fov: 54 }; } /* (and the accuser again: whom do you believe?) */
        if (u >= CUTS[1]) return there ? front(ease(span(u, CUTS[1], 1))) : judge(1);
        if (u >= CUTS[0]) return judge(span(u, CUTS[0], CUTS[1]));
        if (u >= DUCK && there) return front(span(u, DUCK, CUTS[0]));
        const k = ease(u / DUCK); return Wt ? { pos: R.toWorld(lerp(0.95, 1.2, k), 2.0, lerp(0.0, -0.15, k)), look: R.toWorld(2.95, 1.98, -1.5), fov: 56 } : judge(k); // (the accuser's face, then the accused who ducks)
      }
      if (!there || dismissed) { const k = ease(u); return u < REVEAL + 0.1 ? judge(k) : { pos: R.toWorld(lerp(-1.8, -1.4, k), lerp(3.0, 2.7, k), lerp(4.2, 3.3, k)), look: R.toWorld(1.0, 1.3, -1.6), fov: 57 }; }
      if (u < 0.2) return front(u / 0.2);
      if (u < REVEAL + 0.045) return judge(span(u, 0.2, REVEAL));
      if (u < WALK) return front(0.4 + 0.6 * span(u, REVEAL, WALK));
      const z = A.root.position.z; return { pos: R.toWorld(0.5 - 0.4 * span(u, WALK, 1), 1.95, z + 3.5), look: R.toWorld(0, 0.82, z), fov: 56 };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      R.setOn(on, t);
      if (!on) return;
      const T = t1 - t0, u = clamp01((t - t0) / T), sec = t - t0;
      clerk.r.g.rotation.set(-0.95 + 0.06 * Math.sin(t * 7), 0, 0); clerk.l.g.rotation.set(-0.9, 0, 0); nod(clerk, 0.4);
      B.r.g.rotation.set(-0.5, 0, 0); B.l.g.rotation.set(-0.3, 0, 0.1); at(B, BAILIFF, Math.PI);
      for (const P of [J, A, B, ...(Wt ? [Wt] : [])]) { P.body.rotation.set(0, 0, 0); stride(P, 0, 0); if (P.head) nod(P, 0); }
      J.root.position.y = JUDGE[1]; const shake = 0.02 * Math.sin(t * 41);
      if (!verdict) {
        // the accuser shouts over the rail, jumps and points; at the gavel he is quiet, then mutters on
        if (Wt) { const mad = u < CUTS[0] + 0.03 || u >= 0.79 ? 1 : 0, b = Math.sin(t * 12), near = V(-2.2, 1.5, 1.6); Wt.root.position.y = WITNESS[1] + 0.13 * Math.max(0, b) * mad; Wt.root.rotation.y = -0.95; Wt.body.rotation.x = mad ? 0.24 + 0.08 * b : 0; hands(Wt, mad ? V(0.22, 1.28 + 0.07 * b, 0.66) : V(0.1, 1.05, 0.36), mad ? V(-0.56, 1.78 + 0.16 * b, 0.12) : V(-0.1, 1.05, 0.36)); }
        const strike = blow(sec, BANGS.map((b) => b * T)); gv.pose(u < CUTS[0] - 0.05 ? 0.75 : strike); J.root.position.y += 0.06 * strike; hands(J, null, u < CUTS[1] ? V(-0.45, 1.5 + 0.06 * Math.sin(t * 9), 0.4) : V(-0.3, 1.05, 0.45));
        // the accused: starts back; then, seen from the bench: "me? never!", points back at the accuser, wipes the brow
        const v = span(u, CUTS[1], 1), one = v < 0.36, two = v >= 0.36 && v < 0.66; A.root.rotation.y = u < CUTS[1] ? Math.PI - 0.75 : Math.PI + (two ? 0.65 : 0) + 0.12 * Math.sin(t * 9) * (one ? 1 : 0); A.root.position.x = DOCK[0] + shake * (v > 0.66 ? 1 : 0);
        A.root.position.y = DOCK[1]; for (const j of [0, 1]) legPose(A, j, 0, 0);
        if (u < CUTS[0]) { const q = Math.max(0, Math.sin((u - DUCK) / (CUTS[0] - DUCK) * Math.PI * 4)); A.root.position.y -= 0.26 * q; for (const j of [0, 1]) legPose(A, j, -0.6 * q, 1.2 * q); A.body.rotation.x = 0.1 * q; hands(A, V(0.4, 1.45 + 0.35 * q, 0.2), V(-0.4, 1.45 + 0.35 * q, 0.2)); } // (each word ducked, the hands by the hat)
        else if (one) { const w = Math.sin(t * 11); hands(A, V(0.42 + 0.1 * w, 1.35, 0.45), V(-0.42 + 0.1 * w, 1.35, 0.45)); A.body.rotation.y = 0.18 * w; } else if (two) { hands(A, V(0.2, 1.42 + 0.05 * Math.sin(t * 14), 0.7), V(-0.3, 0.95, 0.2)); A.body.rotation.x = 0.14; } else hands(A, V(0.52, 1.78 + 0.03 * Math.sin(t * 8), 0.14), V(-0.02, 1.16, 0.34)); /* I swear it: a hand up, the other on the heart */
        bees.forEach((m, i) => { const a = t * (3.2 + 0.4 * (i % 4)) + i * 2.4, r = 0.36 + 0.12 * Math.sin(t * 5 + i); m.position.set(DOCK[0] + Math.cos(a) * r, 1.72 + 0.28 * Math.sin(t * 4 + i * 1.7), DOCK[2] + Math.sin(a) * r); m.rotation.y = -a; for (const w of m.children) if (w.userData.s) w.rotation.z = w.userData.s * (0.35 + 0.5 * Math.sin(t * 60 + i)); });
        murmur(pub, t); if (v > 0) pub.forEach((P) => { P.body.rotation.x = P.i % 2 ? 0.14 * Math.abs(Math.sin(t * 9 + P.i)) : 0.05; if (P.i % 3 === 0) hands(P, V(0.1, 1.05, 0.6), null); });
      } else {
        const after = span(u, REVEAL, REVEAL + 0.04), rise = ease(span(u, 0.24, 0.34)); J.root.position.y += 0.16 * rise * (1 - span(u, 0.6, 0.66)); gv.pose(u > REVEAL && u < WALK ? 1 : blow(sec, [0.25 * T, 0.31 * T, REVEAL * T])); hands(J, null, after ? V(-0.2, 1.4, 0.62) : V(-0.3, 1.05, 0.45)); if (Wt) { const w = Math.sin(t * 10); if (after && guilty) hands(Wt, V(0.35, 1.9 + 0.08 * w, 0.1), V(-0.35, 1.9 - 0.08 * w, 0.1)); else if (after) hands(Wt, V(0.14, 1.7, 0.2), V(-0.14, 1.7, 0.2)); else hands(Wt, V(0.1, 1.3, 0.4), V(-0.1, 1.3, 0.4)); }
        if (dismissed) { const w = after * Math.sin(t * 6); hands(J, V(0.5 + 0.15 * w, 1.5, 0.45), null); murmur(pub, t); }
        else if (there) {
          const go = span(u, WALK, 1), zw = go > 0 ? 1.3 + (guilty ? 0.75 : 1.5) * go : DOCK[2]; if (go > 0) R.spot.position.set(0.6, 2.2, zw + 1.7); else R.spot.position.set(0.5, 2.3, -0.75); if (load) load.visible = go > 0 && act;
          if (!after) { at(A, [DOCK[0] + shake, DOCK[1], DOCK[2]], Math.PI); hands(A, V(0.05 + 0.02 * Math.sin(t * 26), 1.42, 0.3), V(-0.07, 1.4, 0.3)); for (const j of [0, 1]) legPose(A, j, 0, 0.14 + 0.14 * Math.sin(t * 24 + j)); }
          else if (guilty) {
            if (!go) { const w = Math.sin(t * 5); at(A, [DOCK[0], DOCK[1] - 0.22 * ease(after), DOCK[2]], Math.PI); for (const j of [0, 1]) legPose(A, j, -0.55 * after, 1.1 * after); hands(A, V(0.36, 1.82, 0.08), V(-0.36, 1.82, 0.08)); A.body.rotation.set(-0.12, 0.22 * w, 0); }
            else { const w = go * T * 7; const sag = Math.max(0, Math.sin(go * Math.PI * 3)) ** 3; at(A, [0.2 * Math.sin(w * 0.33), -0.16 * sag, zw], 0.22 * Math.sin(w * 0.33)); stride(A, w, 0.45, { arms: false }); A.root.rotation.z = 0.13 * Math.sin(w * 0.33); act(t, w); A.body.rotation.x += 0.16 * sag; /* (the knees give way under the load, three times) */ at(B, [-0.32, 0, zw - 1.15], 0); stride(B, w + 1, 0.4, { arms: false }); hands(B, V(0.3, 1.0, 0.3), V(-0.12, 1.5 + 0.05 * Math.sin(t * 8), 0.66)); }
          } else { const h = Math.abs(Math.sin(t * 8)), w = go * T * 7; at(A, [go ? 0.15 * Math.sin(w * 0.4) : DOCK[0], (go ? 0 : DOCK[1]) + 0.2 * h * after, zw], go ? 0.5 * Math.sin(t * 4) : Math.PI); if (go) stride(A, w, 0.5, { arms: false }); hands(A, V(0.42, 1.95, 0.1 + 0.1 * h), V(-0.42, 1.95 - 0.1 * h, 0.1)); }
          murmur(pub, t, guilty ? { gasp: after * (1 - span(u, 0.52, 0.58)) } : { cheer: after });
          if (guilty && go > 0) pub.forEach((P) => { const q = Math.abs(Math.sin(t * 9 + P.i)); P.root.rotation.y = Math.PI + Math.sign(P.root.position.x) * 0.9; P.body.rotation.x = 0.1 * q; if (story.sentence === 'song') hands(P, V(0.2, 1.38, 0.02), V(-0.2, 1.38, 0.02)); else if (P.i % 2) hands(P, V(0.12, 1.0, 0.6), null); }); // (they laugh and point; at the song they hold their ears)
        }
      }
      // seen from the bench the accused's name goes on the chest, and no name of the public lies over the face
      const close = there && (verdict ? !dismissed && (u < 0.2 || (u >= REVEAL + 0.045 && u < WALK)) : u >= CUTS[1] || (u >= DUCK && u < CUTS[0]));
      for (const l of labels) { if (l.P === A) l.h = close ? 1.12 : 2.4; else if (pub.includes(l.P)) l.hidden = close || (verdict && u >= WALK); }
      placeTags(R, labels);
    },
  };
}

// ===== the quarrel made up in court =====

/** The two who quarrelled before the Judge (stories.js `quarrel`, step 'peace', `court`): the ruling, then a handshake. */
export function buildCourtQuarrel({ story, M }) {
  const [a, b] = story.cast || [];
  if (!a || !b) return null;
  const R = courtroom(M, { dock: false }); R.spot.userData.i = 0; // (the light on the dock hung over a head here and burnt the helmet white)
  const J = standing(R, M, story.judge, JOBS.judge.color, JUDGE, 0), gv = gavelOf(M, R, J);
  const B = standing(R, M, null, JOBS.bailiff.color, BAILIFF, Math.PI);
  const cleaver = toolGeo('cleaver', M);
  B.r.hand.add(cleaver);
  const two = [a, b].map((c, i) => standing(R, M, c, JOBS[c.job]?.color || FOLK[i], [i ? 0.8 : -0.8, 0, -1.0], Math.PI));
  const pub = benches(R, M, [], 10);
  // what they quarrelled over, on the floor between them: the cabbage (in two halves that come apart), the chicken, the goat
  const item = new THREE.Group();
  item.position.set(0, 0, -1.0);
  R.group.add(item);
  const halves = [];
  if (story.over === 'chicken' || story.over === 'goat') {
    const animal = story.over === 'chicken' ? chicken(M) : goat(M);
    item.add(animal); item.userData.animal = animal; animal.scale.setScalar(1.25);
  } else {
    const leaf = new THREE.MeshStandardMaterial({ color: '#6f9a3a', roughness: 0.9 });
    for (const s of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, s < 0 ? Math.PI : 0, Math.PI), leaf);
      h.rotation.y = Math.PI / 2;
      h.position.y = 0.2;
      h.castShadow = true;
      item.add(h);
      halves.push({ h, s });
    }
  }
  const labels = [
    ...two.map((P) => ({ P, ...castTag(P.c) })),
    { P: J, ...tagFor(story.judge, 'The Judge', story.judge ? 'Judge' : ''), h: 2.5 },
  ];
  // (2026-12-24, the critic: two who stand still) back to back they sulk; the animal butts one, then the other, into turning round (the
  // cabbage: the cleaver comes down, and they jump into each other's arms); they laugh, and shake hands on it
  const CUT = 0.5, SHAKE = 0.66, BUTT = [0.17, 0.35], pet = item.userData.animal;
  return {
    group: R.group, labels, interior: true, low: true,
    banner: 'Order in the court!',
    bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < CUT ? 'Order in the court!' : 'Case closed!'),
    focus: R.toWorld(0, 1.4, -1.6),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => (halves.length ? [[CUT, 'chop']] : BUTT.map((b) => [b, 'thud'])).concat([[0.9, 'chop']]).map(([b, k]) => [t0 + (t1 - t0) * b, k]) },
    cam(u) { const k = ease(u), n = ease(span(u, SHAKE - 0.06, SHAKE + 0.04)) - 2.2 * ease(span(u, 0.85, 0.9)); /* (nearer for the handshake) */ return { pos: R.toWorld(lerp(0.9, 0.25, k), 2.0 - 0.3 * n, lerp(2.9, 2.0, k) - 0.35 * n), look: R.toWorld(0, lerp(1.2, 1.25, k) - 0.05 * n, -1.4), fov: 55 }; },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      R.setOn(on, t);
      if (!on) return;
      const T = t1 - t0, u = clamp01((t - t0) / T), sec = t - t0, b = Math.sin(t * 12);
      J.body.rotation.set(0, 0, 0); gv.pose(blow(sec, [0.05 * T, 0.9 * T])); hands(J, null, u > SHAKE ? V(-0.35, 1.7, 0.2) : V(-0.2, 1.4 + 0.05 * b, 0.6));
      // the Bailiff steps up and cuts the cabbage in two (the chicken and the goat stay whole: shared)
      const step = halves.length ? span(u, 0.26, 0.4) * (1 - span(u, 0.6, 0.7)) : 0, chop = span(u, CUT - 0.05, CUT);
      at(B, [lerp(-1.9, 0, step), 0, lerp(0.95, -0.1, step)], Math.PI); stride(B, t * 6, step > 0 && step < 1 ? 0.35 : 0); B.body.rotation.x = step > 0.9 ? 0.4 * chop : 0; if (halves.length && step > 0.9) hands(B, V(0.05, lerp(2.0, 0.75, chop), lerp(0.1, 0.62, chop)), V(-0.05, lerp(1.95, 0.75, chop), lerp(0.15, 0.6, chop))); else { B.r.g.rotation.set(-0.4, 0, 0); B.l.g.rotation.set(-0.2, 0, 0); }
      const apart = ease(span(u, CUT, CUT + 0.12)); for (const { h, s } of halves) h.position.x = s * (0.02 + 0.35 * apart);
      // the animal: looks from one to the other, takes a run at each; at the end it hops about for joy
      if (pet) { let x = 0, y = 0, ry = 0.5 * Math.sin(t * 2), z = 0.85; BUTT.forEach((h, i) => { const d = i ? 1 : -1, r = u < h ? span(u, h - 0.05, h) ** 2 : 1 - ease(span(u, h + 0.02, h + 0.08)), w = span(u, h - 0.12, h - 0.06) * (1 - span(u, h + 0.05, h + 0.1)); x += d * (0.34 * r - 0.22 * w * (1 - r)); if (w > 0) ry = lerp(ry, d * 2.35, w); z = lerp(z, 0.42, w * r); }); /* (before them all the time: turning between them it went through both) */ if (u > SHAKE) { y = 0.1 + 0.45 * Math.abs(Math.sin(t * 6)); ry = 0.5 * Math.sin(t * 5); z = -0.85; } item.position.set(x, y, -1.0 + z); item.rotation.y = ry; }
      two.forEach((P, i) => {
        const s = i ? 1 : -1, hit = pet ? BUTT[i] : CUT, since = (u - hit) * T, turn = ease(span(u, hit + 0.02, hit + 0.07)), close = ease(span(u, SHAKE - 0.07, SHAKE)), hug = halves.length ? ease(span(u, CUT, CUT + 0.03)) * (1 - ease(span(u, 0.6, 0.64))) : 0;
        P.body.rotation.set(0, 0, 0); stride(P, t * 8, close > 0 && close < 1 ? 0.3 : 0, { arms: false }); [P.r, P.l].forEach((arm) => arm.elbow.rotation.set(0, 0, 0));
        P.root.rotation.y = s * (Math.PI / 2) * lerp(1, -1, turn) + (turn < 1 ? 0.25 * s : 0); P.root.position.set(s * (lerp(0.7, 0.45, Math.max(close, hug)) + (since > 0 ? 0.22 * Math.sin(Math.PI * Math.min(1, since / 0.45)) : 0)), since > 0 ? 0.26 * Math.sin(Math.PI * Math.min(1, since / 0.35)) : 0, -1.0);
        if (since <= 0) { folded(P); P.body.rotation.x = -0.05; legPose(P, 0, 0, 0, -0.45 * Math.max(0, Math.sin(t * 13 + i))); } // (sulking, one foot taps)
        else if (hug > 0.1) { hands(P, V(0.2, 1.4, 0.6), V(-0.2, 1.3, 0.6)); P.root.position.x += 0.015 * Math.sin(t * 40); }
        else if (close < 1) { const q = Math.abs(Math.sin(t * 9 + i)); if (pet && since < 1.1) { hands(P, V(0.18, 0.92, -0.22), V(-0.18, 0.92, -0.22)); P.body.rotation.x = -0.12; } else { P.body.rotation.x = 0.18 * q; hands(P, V(0.12, 0.98, 0.34), V(-0.12, 0.98, 0.34)); } } // (a hand on the sore place; then they laugh)
        else { const up = u > 0.87; if (up) { P.root.rotation.y = -s * lerp(Math.PI / 2, 0.15, ease(span(u, 0.87, 0.9))); P.root.position.x = s * 0.62; hands(P, V(0.45, 1.88 + 0.05 * b, 0.05), V(-0.45, 1.88 - 0.05 * b, 0.05)); /* (toward us, the arms off their faces) */ P.root.position.y = 0.12 * Math.abs(Math.sin(t * 8 + i)); } else { hands(P, V(0, 1.1 + 0.2 * Math.sin(t * 11), 0.45), i ? V(-0.25, 1.0, 0.2) : V(-0.3, 1.35 + 0.08 * Math.max(0, b), 0.62)); P.body.rotation.x = 0.08; } }
      });
      murmur(pub, t, { cheer: span(u, SHAKE + 0.05, SHAKE + 0.15) });
      placeTags(R, labels);
    },
  };
}
