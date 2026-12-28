// Villager scenes away from their croft, with their own camera and a hard cut in and out (like the guards
// on the castle walls): the fisherman out in a rowing boat on the river, and the night watch walking a
// street by lantern light at dusk. Same interface as the castle scenes: { group, cam, focus, labelPos,
// update(t, t0, t1), work? }.
import * as THREE from 'three';
import { RIVER_HALF_WIDTH, WATER_LEVEL, polyline } from '../../sim/world.js';
import { JOBS } from '../../sim/tiers.js';
import { boxGeo, cylGeo } from './kit.js';
import { rig, toolGeo } from './work.js';
import { wearHero, setPieces, rigBoat } from './levels.js';
import { fish as bigFish } from './beasts.js';
import { reach as grab } from './stories/masterpiece.js';
import { person, stride, flameMaterial, flicker, ease, clamp01 } from './stories/common.js';

/** A small rowing boat, bow at +z. */
// the hull, one skin of planks bent round to a point at the bow: at each station (z) half its width at the bottom and at the
// rail, the height of the bottom and of the rail; `inset`: the inner skin, which carries the rail out to the outer one
const HULL = [[-1.45, 0.4, 0.54, 0.02, 0.52], [-0.6, 0.47, 0.64, 0, 0.5], [0.4, 0.44, 0.62, 0, 0.5], [1.1, 0.3, 0.48, 0.02, 0.54], [1.7, 0.13, 0.25, 0.08, 0.6], [2.1, 0.01, 0.02, 0.2, 0.68]];
function hullGeo(inset) {
  const pos = [], uv = [];
  const quad = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) { pos.push(...p); uv.push(p[2] * 0.5, p[0] * 0.5 + p[1]); } };
  const at = ([z, wb, wt, yb, yt], s, top) => [s * Math.max(0.005, (top ? wt : wb) - inset), top ? yt : yb + inset, z === -1.45 ? z + inset : z - inset * 0.8];
  for (let i = 0; i + 1 < HULL.length; i++) {
    const [A, B] = [HULL[i], HULL[i + 1]];
    for (const s of [-1, 1]) {
      quad(at(A, s, 0), at(B, s, 0), at(B, s, 1), at(A, s, 1));
      if (inset) quad(at(A, s, 1), at(B, s, 1), [s * B[2], B[4], B[0]], [s * A[2], A[4], A[0]]);
    }
    quad(at(A, -1, 0), at(B, -1, 0), at(B, 1, 0), at(A, 1, 0));
  }
  const S = HULL[0];
  quad(at(S, -1, 0), at(S, 1, 0), at(S, 1, 1), at(S, -1, 1));
  if (inset) quad(at(S, -1, 1), at(S, 1, 1), [S[2], S[4], S[0]], [-S[2], S[4], S[0]]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
let planks = null;
const boatWood = (M) => { if (!planks) { planks = M.wood.clone(); planks.side = THREE.DoubleSide; } return planks; };

export function rowboat(M) {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  add(hullGeo(0), boatWood(M)); // the planks outside
  add(hullGeo(0.07), boatWood(M)); // and inside, with the rail between them
  add(boxGeo(1.05, 0.06, 0.3).translate(0, 0.4, -0.3), M.woodDark); // the thwart he sits on
  for (const s of [-1, 1]) add(cylGeo(0.025, 0.025, 2.2, 6).rotateX(Math.PI / 2 - 0.08).translate(s * 0.5, 0.48, 0.2), M.wood); // oars shipped
  add(cylGeo(0.2, 0.16, 0.25, 10).translate(0.15, 0.24, 0.85), M.wood); // the catch basket
  return g;
}

/**
 * The fisherman in a boat on the river, near their house: casts, waits for a bite, pulls a fish out.
 * @param home  {x, z} of the villager's house
 */
export function buildBoat({ w, M, hero, home, heightAt, shift = 0 }) {
  // the stretch of river closest to home, the boat a few metres out from that bank
  let bi = 0, bd = Infinity;
  w.riverPts.forEach((p, i) => { const d = Math.hypot(p[0] - home.x, p[1] - home.z); if (d < bd) { bd = d; bi = i; } });
  const p = w.riverPts[bi], q = w.riverPts[Math.min(w.riverPts.length - 1, bi + 1)];
  const along = new THREE.Vector3(q[0] - p[0], 0, q[1] - p[1]).normalize();
  let toLand = new THREE.Vector3(-along.z, 0, along.x);
  if (toLand.x * (home.x - p[0]) + toLand.z * (home.z - p[1]) < 0) toLand.negate();
  // `shift` metres along the river: off the end of the town's dock (owner 2026-10-25), clear of its pier
  const at = new THREE.Vector3(p[0], WATER_LEVEL, p[1]).addScaledVector(toLand, RIVER_HALF_WIDTH * 0.35).addScaledVector(along, shift);
  const group = new THREE.Group();
  group.visible = false;
  const boat = new THREE.Group();
  boat.position.copy(at);
  boat.rotation.y = Math.atan2(along.x, along.z); // bow downstream, the land on one side
  group.add(boat);
  const hull = rowboat(M);
  boat.add(hull);
  // trade levels (owner 2026-12-02): from level 6 a sail, at 10 the fishing cog (levels.js)
  const boatKind = hero.level && (hero.ladder ?? hero.job) === 'fisherman' ? setPieces(new THREE.Group(), 'fisherman', hero.level, 'river', M, { rig }).boat?.boat : null;
  rigBoat(hull, boatKind, M);
  // the fisherman sits facing the land side, the rod out over the water on the other side
  const P = rig(M, JOBS[hero.job]?.color || JOBS.fisherman.color, { seated: true });
  const worn = wearHero(P, hero, M);
  P.root.position.set(0, 0.43 - 0.47, -0.3); // hips on the thwart
  boat.add(P.root);
  // the rod: from the hands out and up over the stern side; the line hangs to a float
  const rod = new THREE.Group();
  rod.position.set(0.12, 0.55, 0.35);
  P.body.add(rod);
  rod.add(Object.assign(new THREE.Mesh(cylGeo(0.012, 0.028, 2.6, 6).translate(0, 1.3, 0), M.woodDark), { castShadow: true }));
  const tip = new THREE.Object3D();
  tip.position.y = 2.6;
  rod.add(tip);
  const float = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), M.clothRed);
  group.add(float);
  const line = new THREE.Mesh(cylGeo(0.011, 0.011, 1, 5).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#f4f0e4' }));
  line.frustumCulled = false;
  group.add(line);
  const fish = toolGeo('fish', M);
  fish.visible = false;
  group.add(fish);
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.2, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#dfeaf0', transparent: true, depthWrite: false }));
  group.add(ripple);
  const labelPos = new THREE.Vector3();
  const water = at.clone().addScaledVector(toLand, -2.6).addScaledVector(along, 1.2); // where the float lies
  water.y = WATER_LEVEL + 0.03;
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const focus = at.clone().add(new THREE.Vector3(0, 0.9, 0)).addScaledVector(toLand, -0.8);
  // he sits turned toward the float
  boat.updateMatrixWorld(true);
  const wl = boat.worldToLocal(water.clone());
  P.root.rotation.y = Math.atan2(wl.x, wl.z + 0.3);
  // the camera on the bank, low, looking out at the boat with the far bank behind
  const camBase = at.clone().addScaledVector(toLand, 5.2).addScaledVector(along, -2.0);
  camBase.y = Math.max(heightAt(camBase.x, camBase.z), WATER_LEVEL) + 1.4;
  return {
    group,
    labelPos,
    focus,
    cam(u) {
      const pos = camBase.clone().addScaledVector(along, 1.6 * u).addScaledVector(toLand, -0.8 * ease(u));
      return { pos, look: focus.clone().addScaledVector(toLand, -0.3).setY(WATER_LEVEL + 1.05) };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.1 && t <= t1 + 0.1;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0));
      // the boat rocks on the water
      boat.position.y = at.y + 0.04 * Math.sin(t * 1.7);
      boat.rotation.z = 0.04 * Math.sin(t * 1.3);
      boat.rotation.x = 0.02 * Math.sin(t * 1.1 + 1);
      worn?.(t);
      // waiting, a bite (the float dips), then a strike: the rod comes up and the fish flies out
      const BITE = 0.45, STRIKE = 0.6;
      const yank = ease(clamp01((u - STRIKE) / 0.08));
      P.body.rotation.set(-0.1 - 0.15 * yank, 0, 0);
      rod.rotation.set(1.05 - 0.45 * yank, 0, 0); // out over the water, raised at the strike
      P.r.g.rotation.set(-1.0 - 0.6 * yank, 0, -0.35); P.l.g.rotation.set(-0.85 - 0.6 * yank, 0, 0.3);
      boat.updateMatrixWorld(true);
      const tipW = tip.getWorldPosition(tmp);
      const dip = u > BITE && u < STRIKE ? 0.06 * Math.abs(Math.sin(t * 14)) : 0;
      if (u < STRIKE) {
        float.position.copy(water).setY(water.y + 0.02 * Math.sin(t * 2) - dip);
        fish.visible = false;
      } else {
        // the fish swings up on the line toward the boat
        const k = ease(clamp01((u - STRIKE) / 0.2));
        float.position.copy(water).lerp(tmp2.copy(tipW).setY(tipW.y - 0.95), k);
        fish.visible = true;
        fish.position.copy(float.position).setY(float.position.y - 0.05);
        fish.rotation.set(0, 0, 0.3 * Math.sin(t * 18));
      }
      const cord = float.position.clone().sub(tipW), len = Math.max(0.001, cord.length()); line.position.copy(tipW); line.scale.y = len; line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cord.divideScalar(len));
      // rings spread from the float
      const r = ((t * 0.8) % 1);
      ripple.position.copy(water);
      ripple.scale.setScalar(1 + 5 * r);
      ripple.material.opacity = u < STRIKE ? 0.6 * (1 - r) : 0;
      P.root.getWorldPosition(labelPos);
      labelPos.y += 1.9;
    },
  };
}

/** The bank of the river closest to home: where the water ends, the directions along it and to land. */
function riverBank(w, home, heightAt) {
  let bi = 0, bd = Infinity;
  w.riverPts.forEach((p, i) => { const d = Math.hypot(p[0] - home.x, p[1] - home.z); if (d < bd) { bd = d; bi = i; } });
  const i0 = Math.min(bi, w.riverPts.length - 2);
  const p = w.riverPts[i0], q = w.riverPts[i0 + 1];
  const along = new THREE.Vector3(q[0] - p[0], 0, q[1] - p[1]).normalize();
  const toLand = new THREE.Vector3(-along.z, 0, along.x);
  if (toLand.x * (home.x - p[0]) + toLand.z * (home.z - p[1]) < 0) toLand.negate();
  const at = (d) => new THREE.Vector3(p[0] + toLand.x * d, 0, p[1] + toLand.z * d);
  // the waterline, and the point inland where the ground reaches the jetty's deck
  let edge = RIVER_HALF_WIDTH * 0.6;
  while (edge < RIVER_HALF_WIDTH * 2.5 && heightAt(at(edge).x, at(edge).z) < WATER_LEVEL + 0.05) edge += 0.25;
  const deckY = WATER_LEVEL + 0.55;
  let land = edge;
  while (land < edge + 6 && heightAt(at(land).x, at(land).z) < deckY - 0.1) land += 0.25;
  return { along, toLand, at, edge, land, deckY };
}

/** A plank jetty from the bank out over the water; local +z points out over the river. */
function jetty(M, length) {
  const g = new THREE.Group();
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  for (let i = 0; i < Math.round(length / 0.32); i++) add(boxGeo(1.5, 0.08, 0.28).translate(0, -0.04, 0.16 + i * 0.32), i % 3 ? M.wood : M.woodDark);
  for (const s of [-1, 1]) add(boxGeo(0.1, 0.12, length).translate(s * 0.62, -0.14, length / 2), M.woodDark); // the stringers
  for (let z = 0.4; z < length; z += 1.6) for (const s of [-1, 1]) add(cylGeo(0.09, 0.1, 2.6, 6).translate(s * 0.7, -1.25, z), M.woodDark); // posts
  for (const s of [-1, 1]) add(cylGeo(0.09, 0.1, 3.1, 6).translate(s * 0.7, -1.1, length - 0.12), M.woodDark); // the end posts stand up a little
  add(cylGeo(0.2, 0.16, 0.25, 10).translate(-0.45, 0.125, length - 1.3), M.wood); // the catch basket
  return g;
}

/**
 * The fisherman on a jetty at the river bank near their house (owner 2026-10-22: fishing is on the river):
 * 'rod' casts a line, waits for a bite and pulls a fish out; 'net' throws a round net and hauls it in.
 * @param home  {x, z} of the villager's house
 * @param dock  once the town's dock stands (owner 2026-10-25), its pier instead of a jetty of his own: `origin` on the deck
 *              at its land end, `out` along it over the water, `along` the river, `reach` to where he stands
 */
export function buildRiverbank({ w, M, hero, home, heightAt, mode = 'rod', guest = null, dock = null }) {
  const B = dock ? { along: dock.along, deckY: dock.origin.y } : riverBank(w, home, heightAt);
  const reach = dock ? dock.reach : B.land - B.edge + 2.6; // from the dry bank out to 2.6 m over the water
  const base = dock ? dock.origin.clone() : B.at(B.land).setY(B.deckY);
  const out = dock ? dock.out.clone() : B.toLand.clone().negate();
  const group = new THREE.Group();
  group.visible = false;
  const pier = dock ? new THREE.Group() : jetty(M, reach + 0.4);
  pier.position.copy(base);
  if (!dock) pier.position.addScaledVector(B.toLand, 0.4);
  pier.rotation.y = Math.atan2(out.x, out.z);
  group.add(pier);
  const P = rig(M, JOBS[hero.job]?.color || JOBS.fisherman.color);
  P.root.position.set(0.15, 0, reach - 0.2);
  pier.add(P.root);
  // trade levels (owner 2026-12-02, levels.js): what he wears, and what stands on the bank behind him; his boat moored
  // beside the jetty
  const worn = wearHero(P, hero, M);
  const lv = hero.level && (hero.ladder ?? hero.job) === 'fisherman' ? hero.level : 0;
  const set = setPieces(group, 'fisherman', lv, 'river', M, { rig }); // laid out on the bank once the camera is known
  // and on the jetty behind him (frame 'jetty': z from where he stands)
  const onJetty = setPieces(pier, 'fisherman', lv, 'jetty', M, { rig });
  for (const pg of onJetty.group.children) pg.position.z += reach - 0.2;
  if (set.boat) {
    const moored = new THREE.Group();
    moored.add(rowboat(M));
    rigBoat(moored.children[0], set.boat.boat, M);
    moored.position.set(-1.9, WATER_LEVEL - base.y, Math.max(1.6, reach - 1.6));
    pier.add(moored);
    set.moored = moored;
  }
  // a villager visiting the fisherman (saved days planned before the fishing moved to the river) stands
  // on the jetty behind him, watching, and cheers at the catch
  const G = guest ? rig(M, JOBS[guest.job]?.color || '#7a6a55') : null;
  if (G) { G.root.position.set(mode === 'rod' ? -0.6 : 0.55, 0, reach - (mode === 'rod' ? 0.75 : 1.1)); G.root.rotation.y = mode === 'rod' ? 0.3 : -0.3; pier.add(G.root); }
  const water = base.clone().addScaledVector(out, reach + (mode === 'net' ? 1.5 : 3.2)).addScaledVector(B.along, mode === 'net' ? 0.6 : 0.9);
  water.y = WATER_LEVEL + 0.03;
  pier.updateMatrixWorld(true);
  const wl = pier.worldToLocal(water.clone());
  P.root.rotation.y = Math.atan2(wl.x - P.root.position.x, wl.z - P.root.position.z);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const line = new THREE.Mesh(cylGeo(0.011, 0.011, 1, 5).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#f4f0e4' }));
  line.frustumCulled = false;
  group.add(line);
  const setLine = (a, b) => {
    const d = b.clone().sub(a), l = Math.max(0.001, d.length()); line.position.copy(a); line.scale.y = l; line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l)); // (a cord, not a hair's breadth: the float and the fish hung in the sky)
  };
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.2, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#dfeaf0', transparent: true, depthWrite: false }));
  ripple.position.copy(water);
  group.add(ripple);
  const fish = [0, 1].map(() => { const f = toolGeo('fish', M); f.scale.multiplyScalar(1.7); f.visible = false; group.add(f); return f; });
  const lerp = THREE.MathUtils.lerp;
  let pose;
  if (mode === 'rod') {
    const rod = new THREE.Group();
    rod.position.set(0.12, 0.5, 0.42);
    P.body.add(rod);
    rod.add(Object.assign(new THREE.Mesh(cylGeo(0.018, 0.042, 2.3, 8).translate(0, 1.15, 0), M.wood), { castShadow: true }));
    const tip = new THREE.Object3D();
    tip.position.y = 2.3;
    rod.add(tip);
    const float = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), M.clothRed);
    group.add(float);
    // 2026-12-27: something pulls; he pulls back, harder; out comes a fish as long as he is tall, straight into his arms
    const BITE = 0.1, STRIKE = 0.46, HUG = 0.64, F = bigFish().g, from = new THREE.Quaternion(), to = new THREE.Quaternion(), arms = new THREE.Vector3(), Y = P.root.rotation.y, home0 = P.root.position.clone(); F.scale.setScalar(0.72); F.visible = false; group.add(F);
    const drops = Array.from({ length: 30 }, (_, k) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.05 + 0.03 * ((k * 7) % 5) / 5, 8, 6), new THREE.MeshStandardMaterial({ color: '#d6ecf6', roughness: 0.15, emissive: '#3a6a80', emissiveIntensity: 0.4 })); d.visible = false; group.add(d); return { d, v: [Math.sin(k * 2.4) * (0.5 + ((k * 3) % 7) / 7), 2.6 + ((k * 5) % 9) / 4, Math.cos(k * 2.4) * (0.5 + ((k * 3) % 7) / 7)] }; });
    // the rod he let go of leans on the rail beside him
    const dropped = new THREE.Mesh(cylGeo(0.018, 0.042, 2.3, 8).rotateX(Math.PI / 2), M.wood); dropped.castShadow = true; dropped.visible = false; pier.add(dropped);
    pose = (t, u, dur = 3) => {
      const bite = u > BITE ? 1 : 0, fight = bite * (u < STRIKE ? 1 : 0), tug = fight * Math.sin((u - BITE) * 38), fly = clamp01((u - STRIKE) / (HUG - STRIKE)), held = u >= HUG, a = (u - HUG) * dur, heave = ease(clamp01((u - STRIKE + 0.05) / 0.08));
      const back = held ? 0.42 * (1 - Math.exp(-5 * a)) : 0, sway = held ? Math.sin(a * 9) * Math.exp(-a * 0.9) : 0;
      P.root.position.copy(home0); P.root.position.x -= Math.sin(Y) * (back - 0.16 * fight * (0.5 + 0.5 * tug)); P.root.position.z -= Math.cos(Y) * (back - 0.16 * fight * (0.5 + 0.5 * tug)); P.root.position.y = 0;
      const r = lerp(1.0 + 0.16 * tug, 0.2, heave); rod.rotation.set(r, 0, 0); rod.visible = !held; { const f = clamp01(a / 0.3); dropped.visible = held; dropped.position.set(home0.x + 0.6, 1.14, home0.z - 0.1 - 0.35 * f); dropped.rotation.set(-Math.PI / 2 + 0.12 + 0.5 * (1 - f), 0, 0.1); }
      P.body.rotation.set(held ? -0.24 + 0.05 * sway : lerp(0.12 + (0.1 * tug - 0.18) * bite, -0.2, heave), 0, 0.12 * sway);
      P.r.g.rotation.set(-1.0 - 0.4 * (1 - clamp01(r)), 0, -0.3); P.l.g.rotation.set(-0.85 - 0.4 * (1 - clamp01(r)), 0, 0.3);
      group.updateMatrixWorld(true);
      const tipW = tip.getWorldPosition(tmp), dip = bite ? 0.12 + 0.06 * Math.sin(t * 30) : 0.02 * Math.sin(t * 5);
      float.visible = !held && u < STRIKE; float.position.copy(water).setY(water.y + 0.04 - dip); if (fight) { float.position.addScaledVector(B.along, 0.35 * Math.sin((u - BITE) * 26)); }
      F.visible = u >= STRIKE; const wag = Math.sin(t * 21);
      P.root.localToWorld(arms.set(0.02 + 0.05 * sway, 1.06 + 0.03 * wag * Math.exp(-Math.max(0, a) * 0.6), 0.56));
      from.setFromEuler(new THREE.Euler(0, Y, 1.3)); to.setFromEuler(new THREE.Euler(0, Math.atan2(5 * out.x - 3.5 * B.along.x, 5 * out.z - 3.5 * B.along.z), 1.45 + (held ? 0.16 * wag * Math.exp(-a * 0.8) : 0))); // (upright in his arms, its side to the camera: as tall as he is)
      F.position.copy(water).lerp(arms, fly); F.position.y += 4 * 0.75 * fly * (1 - fly); F.quaternion.copy(from).slerp(to, ease(fly));
      if (held) { P.root.updateWorldMatrix(true, false); grab(P, 'r', new THREE.Vector3(0.28, 1.04, 0.6)); grab(P, 'l', new THREE.Vector3(-0.28, 1.04, 0.6)); }
      drops.forEach(({ d, v }, k) => { const q = (u - STRIKE) * dur, y = water.y + v[1] * q - 4.6 * q * q; d.visible = q > 0 && y > water.y; d.position.set(water.x + v[0] * q, y, water.z + v[2] * q); });
      line.visible = !held; setLine(tipW, u < STRIKE ? float.position : F.position);
      const rr = (t * (bite ? 2.2 : 0.8)) % 1;
      ripple.scale.setScalar(1 + (bite ? 7 : 5) * rr);
      ripple.material.opacity = u < HUG ? 0.7 * (1 - rr) : 0;
    };
  } else {
    // a round casting net: a flat cone of mesh, the rope tied at its top
    // (cords with a thickness: drawn as hairlines the net could not be seen against the water, 2026-12-28)
    const cord = new THREE.MeshStandardMaterial({ color: '#f3e3b4', roughness: 0.9, transparent: true }), net = new THREE.Group(), LONG = Math.hypot(1, 0.6);
    net.material = cord;
    for (let i = 0; i < 16; i++) for (const lean of [-0.28, 0.28]) { const a = (i / 16) * Math.PI * 2, foot = new THREE.Vector3(Math.sin(a + lean), -0.6, Math.cos(a + lean)), m = new THREE.Mesh(cylGeo(0.012, 0.012, LONG, 4), cord); m.position.copy(foot).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), foot.normalize()); net.add(m); }
    for (const q of [0.35, 0.68, 1]) net.add(new THREE.Mesh(new THREE.TorusGeometry(q, q === 1 ? 0.028 : 0.012, 5, 28).rotateX(Math.PI / 2).translate(0, -0.6 * q, 0), cord));
    group.add(net);
    // hauled up it is a bag closed at the bottom, the fish inside
    const bag = new THREE.Group(); bag.visible = false; group.add(bag);
    const side = [[0, 0], [0.45, -0.3], [0.85, -0.75], [1, -1.2], [0.8, -1.6], [0, -1.85]];
    for (let i = 0; i < 12; i++) for (const lean of [-0.5, 0.5]) { const a = (i / 12) * Math.PI * 2; bag.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(side.map(([r, y], k) => new THREE.Vector3(r * Math.sin(a + lean * k * 0.3), y, r * Math.cos(a + lean * k * 0.3)))), 14, 0.022, 4), cord)); }
    const bundle = toolGeo('net', M);
    P.r.hand.add(bundle);
    const THROW = 0.2, LAND = 0.4, HAUL = 0.56;
    const handW = new THREE.Vector3();
    pose = (t, u) => {
      // wind up to the side, throw, let it sink, haul it in hand over hand
      const twist = u < THROW - 0.08 ? lerp(0, 0.7, ease(u / (THROW - 0.08))) : u < THROW + 0.04 ? lerp(0.7, -0.45, ease((u - THROW + 0.08) / 0.12))
        : u < HAUL ? lerp(-0.45, 0, ease(clamp01((u - THROW - 0.04) / 0.15))) : 0;
      P.body.rotation.set(u > HAUL ? 0.25 : 0.1, twist, 0);
      const swing = clamp01((u - THROW + 0.08) / 0.12);
      if (u < THROW + 0.04) {
        P.r.g.rotation.set(lerp(-0.6, -1.5, swing), 0, -0.5 + 0.4 * swing);
        P.l.g.rotation.set(-0.7, 0, 0.4);
      } else if (u < HAUL) {
        P.r.g.rotation.set(-1.2, 0, -0.2); P.l.g.rotation.set(-1.0, 0, 0.2);
      } else {
        const s = Math.sin(t * 7);
        P.r.g.rotation.set(-1.0 - 0.45 * s, 0, -0.15); P.l.g.rotation.set(-1.0 + 0.45 * s, 0, 0.15);
      }
      bundle.visible = u < THROW;
      group.updateMatrixWorld(true);
      P.r.hand.getWorldPosition(handW);
      net.material.opacity = 0.9;
      if (u < THROW) {
        net.visible = false;
      } else if (u < LAND) {
        const k = (u - THROW) / (LAND - THROW);
        net.visible = true;
        net.position.copy(handW).lerp(water, k).setY(lerp(handW.y, water.y + 0.3, k) + 2.0 * k * (1 - k));
        const op = ease(clamp01((k - 0.12) / 0.8)); net.scale.set(lerp(0.12, 1.3, op), lerp(0.75, 0.25, op), lerp(0.12, 1.3, op)); // (leaves the hand as a bundle and opens in the air)
        net.rotation.y = k * 1.5;
      } else if (u < HAUL) {
        const k = (u - LAND) / (HAUL - LAND);
        net.position.copy(water).setY(water.y + 0.3 - 0.25 * k);
        net.scale.set(1.3, 0.25, 1.3);
        net.material.opacity = 0.9 - 0.5 * k;
      } else {
        // pulled in: the net closes into a bag and comes up out of the water under the jetty's end
        const k = ease(clamp01((u - HAUL) / 0.36));
        const end = handW.clone().addScaledVector(out, 0.5).setY(handW.y - 0.25);
        net.position.copy(water).lerp(end, k).setY(lerp(water.y + 0.05, end.y, k ** 2));
        net.scale.set(lerp(1.3, 0.4, k), lerp(0.25, 1.35, k), lerp(1.3, 0.4, k)); bag.position.copy(net.position); bag.scale.set(lerp(1.0, 0.44, k), lerp(0.2, 0.6, k), lerp(1.0, 0.44, k)); bag.rotation.y = 0.5 * k;
        net.material.opacity = lerp(0.4, 0.95, k);
      }
      bag.visible = u >= HAUL; if (bag.visible) net.visible = false; bundle.rotation.z = 0.1 * Math.sin(t * 5);
      if (u >= HAUL) { // hand over hand, both on the rope
        const w = (t * 1.6) % 1, a = new THREE.Vector3(0.02, 0.98, 0.42), q = P.root.worldToLocal(net.position.clone()).sub(a).normalize(), on = (h) => { const z = (w + h) % 1, pull = z < 0.6 ? 1 - z / 0.6 : (z - 0.6) / 0.4; return a.clone().addScaledVector(q, 0.02 + 0.3 * pull).add(new THREE.Vector3(0, z < 0.6 ? 0 : 0.08 * Math.sin((Math.PI * (z - 0.6)) / 0.4), 0)); };
        grab(P, 'r', on(0)); grab(P, 'l', on(0.5)); P.root.localToWorld(handW.copy(a));
      }
      fish.forEach((f, i) => {
        f.visible = u > HAUL + 0.2;
        f.position.copy(net.position).add(tmp2.set(0.07 * (i ? 1 : -1), -0.45 * bag.scale.y, 0));
        f.rotation.set(0, i * 1.4, 0.4 * Math.sin(t * 16 + i * 2));
      });
      setLine(handW, net.visible || bag.visible ? net.position : handW);
      const rr = (t * 0.8) % 1;
      ripple.scale.setScalar(1.5 + 4 * rr);
      ripple.material.opacity = u > LAND && u < HAUL + 0.1 ? 0.6 * (1 - rr) : 0;
    };
  }
  const labelPos = new THREE.Vector3(), labelPos2 = new THREE.Vector3();
  const CATCH = mode === 'rod' ? 0.64 : 0.8;
  const stand = pier.localToWorld(new THREE.Vector3(0.15, 0, reach - 0.2));
  const focus = stand.clone().lerp(water, mode === 'rod' ? 0.16 : 0.35).setY(B.deckY + 0.9);
  // with a guest, frame the two of them: the focus moves toward the guest, the camera steps back
  if (G) focus.lerp(G.root.getWorldPosition(new THREE.Vector3()).setY(B.deckY + 0.9), 0.55);
  // the camera low over the water, turned back toward the fisherman with the bank behind him (the bank
  // itself has houses and roofs that would stand in front of a camera on land)
  const side = mode === 'net' ? -1 : 1; // the float lies a little downstream, the camera is on the other side
  const camBase = stand.clone().addScaledVector(out, G ? 6.6 : mode === 'net' ? 5.6 : 5.0).addScaledVector(B.along, -3.5 * side); // (2026-12-25, the critic: a small figure on a pier; nearer and a little higher)
  camBase.y = WATER_LEVEL + 2.3;
  // the bank pieces (levels.js, frame 'river': x across the view, z < 0 back from the water): on the bank behind him as
  // the camera sees him, from where the line from the camera through him reaches dry ground, each facing the camera
  {
    const back = stand.clone().sub(camBase).setY(0).normalize(), across = new THREE.Vector3(back.z, 0, -back.x);
    let d = 1;
    while (d < 30 && heightAt(stand.x + back.x * d, stand.z + back.z * d) < WATER_LEVEL + 0.25) d += 0.5;
    for (const pg of set.group.children) {
      const x = pg.position.x, z = pg.position.z;
      const p = stand.clone().addScaledVector(back, d + 1 - z).addScaledVector(across, x);
      pg.position.set(p.x, Math.max(heightAt(p.x, p.z), WATER_LEVEL), p.z);
      pg.rotation.y += Math.atan2(-back.x, -back.z);
    }
  }
  return {
    group,
    labelPos,
    labelPos2: G ? labelPos2 : null,
    focus,
    cam(u) {
      const pos = camBase.clone().addScaledVector(B.along, 1.2 * side * ease(u)).addScaledVector(out, -0.8 * u);
      return { pos, look: mode === 'net' ? focus.clone().setY(focus.y - 1.1) : focus }; // (the net under the water was below the picture)
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.1 && t <= t1 + 0.1;
      if (!group.visible) return;
      const u = clamp01((t - t0) / (t1 - t0));
      pose(t, u, t1 - t0);
      worn?.(t);
      set.update(t);
      onJetty.update(t);
      if (set.moored) { set.moored.position.y = WATER_LEVEL - base.y + 0.04 * Math.sin(t * 1.5); set.moored.rotation.z = 0.03 * Math.sin(t * 1.2); }
      P.root.getWorldPosition(labelPos);
      labelPos.y += 1.95;
      if (G) {
        const cheer = u > CATCH ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
        G.r.g.rotation.set(u > CATCH ? -2.6 - 0.3 * cheer : -0.1, 0, u > CATCH ? -0.2 : -0.1);
        G.l.g.rotation.set(-0.1, 0, 0.1);
        G.root.getWorldPosition(labelPos2);
        labelPos2.y += 2.15;
      }
    },
  };
}

/** The street nearest home: { pl, s } (a road polyline and the distance along it closest to home). */
function streetNear(w, home) {
  let best = null;
  for (const road of w.roads) {
    const pl = polyline(road.pts);
    for (let s = 0; s < pl.total; s += 4) {
      const [x, z] = pl.at(s), d = Math.hypot(x - home.x, z - home.z);
      if (!best || d < best.d) best = { d, s, pl };
    }
  }
  return best;
}

/**
 * A stroll (owner 2026-10-29): the villager walks down the street nearest home by day, swinging their arms, and the shot is
 * seen through their eyes (pov.js): the street ahead, the houses going by, the people on their way.
 */
export function buildStroll({ w, M, hero, home, heightAt }) {
  const { pl, s: near } = streetNear(w, home);
  const SPEED = 1.15;
  // walk the long way along the street, the town ahead
  const dir = near < pl.total / 2 ? 1 : -1;
  const s0 = Math.max(4, Math.min(pl.total - 4, near));
  const place = (s, lateral = 0) => {
    const [x, z, ang] = pl.at(Math.max(0, Math.min(pl.total, s)));
    const v = new THREE.Vector3(x - Math.sin(ang) * lateral, 0, z + Math.cos(ang) * lateral);
    v.y = heightAt(v.x, v.z) + 0.03;
    return { v, ang };
  };
  const group = new THREE.Group();
  group.visible = false;
  const P = person(M, JOBS[hero.job]?.color || '#7a6a55');
  group.add(P.root);
  let T0 = 0, T1 = 1;
  const at = (t) => s0 + dir * (t - T0) * SPEED;
  const pose = (t) => {
    const { v, ang } = place(at(t), 0.9 * dir);
    P.root.position.copy(v);
    P.root.rotation.y = Math.PI / 2 - ang + (dir < 0 ? Math.PI : 0);
    stride(P, (t - T0) * 6.2, 0.45);
  };
  return {
    group,
    rig: P,
    labelPos: new THREE.Vector3(),
    focus: place(s0).v.add(new THREE.Vector3(0, 1.2, 0)),
    setWindow(t0, t1) { T0 = t0; T1 = t1; pose(t0); },
    // the eyes look down the street, a little below the horizon
    look(eye, fwd, out) { return out.copy(eye).addScaledVector(fwd, 9).add(new THREE.Vector3(0, -1.1, 0)); },
    update(t, t0, t1) {
      const on = t >= t0 - 0.1 && t <= t1 + 0.1;
      group.visible = on;
      if (on) pose(t);
    },
  };
}

/** The night watch: a guard walks a street near their house at dusk, a lantern held up, a spear. */
export function buildNightWatch({ w, M, hero, home, heightAt }) {
  // the street closest to home
  const best = streetNear(w, home);
  const { pl } = best;
  const s0 = Math.max(4, Math.min(pl.total - 12, best.s - 4));
  const place = (s, lateral = 0) => {
    const [x, z, ang] = pl.at(s);
    const v = new THREE.Vector3(x - Math.sin(ang) * lateral, 0, z + Math.cos(ang) * lateral);
    v.y = heightAt(v.x, v.z) + 0.03;
    return { v, ang };
  };
  const group = new THREE.Group();
  group.visible = false;
  const P = person(M, JOBS[hero.job]?.color || JOBS.guard.color);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.18, 0), M.iron);
  helm.castShadow = true;
  helm.userData.helm = true; // a level's helmet takes its place (levels.js)
  P.body.add(helm);
  P.r.hand.add(toolGeo('spear', M));
  const worn = wearHero(P, hero, M); // trade levels (owner 2026-12-02)
  // the lantern hangs from the raised left hand by its ring, straight down whatever the arm does: an iron frame, a candle
  // flame, warm light
  const hang = new THREE.Group();
  hang.rotation.order = 'ZYX'; // undoes the arm: its x turn, then its z turn
  P.l.hand.add(hang);
  const lantern = new THREE.Group();
  lantern.position.set(0, -0.19, 0);
  hang.add(lantern);
  lantern.add(new THREE.Mesh(boxGeo(0.16, 0.22, 0.16).translate(0, -0.12, 0), new THREE.MeshBasicMaterial({ color: '#ffd38a', transparent: true, opacity: 0.55 })));
  for (const [x, z] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]]) lantern.add(new THREE.Mesh(boxGeo(0.02, 0.24, 0.02).translate(x, -0.12, z), M.iron));
  lantern.add(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.08, 4).rotateY(Math.PI / 4).translate(0, 0.03, 0), M.iron));
  lantern.add(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 4, 10, Math.PI).translate(0, 0.14, 0), M.iron)); // the ring in the hand
  lantern.add(new THREE.Mesh(cylGeo(0.01, 0.01, 0.08, 4).translate(0, 0.1, 0), M.iron));
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 6).translate(0, -0.12, 0), flameMaterial('#ffb347'));
  lantern.add(flame);
  const light = new THREE.PointLight('#ffb867', 0, 9, 1.8);
  light.position.set(0, -0.12, 0);
  lantern.add(light);
  light.visible = false;
  group.add(P.root);
  const labelPos = new THREE.Vector3();
  const SPEED = 1.0;
  const at = (t, t0) => s0 + (t - t0) * SPEED;
  let T0 = 0, T1 = 1;
  const tmp = new THREE.Vector3();
  return {
    group,
    labelPos,
    phase: 1, // dusk, windows lit
    focus: place(s0 + 2).v.add(new THREE.Vector3(0, 1.2, 0)),
    setWindow(t0, t1) { T0 = t0; T1 = t1; },
    cam(u) {
      // ahead of the guard and a little to the side, looking back down the street
      const s = at(T0 + u * (T1 - T0), T0);
      const { v: g } = place(s), { v: ahead } = place(s + 5.4 - 1.9 * u, 1.4); // (he comes nearer: at one distance all along he seemed to walk on the spot)
      return { pos: ahead.clone().setY(ahead.y + 1.9), look: g.clone().setY(g.y + 1.25) };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.1 && t <= t1 + 0.1;
      group.visible = on;
      light.visible = on;
      if (!on) return;
      const s = at(t, t0);
      const { v, ang } = place(s, 0.6);
      P.root.position.copy(v);
      P.root.rotation.y = Math.PI / 2 - ang; // walking toward larger s
      stride(P, (t - t0) * 3.6, 0.42, { arms: false });
      worn?.(t);
      P.r.g.rotation.set(-0.35, 0, 0); // spear upright
      // lantern held out in front; half way a noise in the dark: he lifts it high and looks to that side
      const q = (t - t0) / Math.max(0.1, t1 - t0), hark = ease(clamp01((q - 0.34) / 0.1)) * (1 - ease(clamp01((q - 0.76) / 0.1)));
      P.l.g.rotation.set(-1.1 - 0.75 * hark + 0.05 * Math.sin(t * 3.6), 0, 0.15 - 0.5 * hark); P.body.rotation.y = 0.45 * hark; P.head.rotation.y = P.hat.rotation.y = (0.45 + 0.15 * Math.sin(t * 5)) * hark;
      hang.rotation.set(-P.l.g.rotation.x, 0, -P.l.g.rotation.z); // hangs straight down whatever the arm does
      flicker(flame, t, 1);
      light.intensity = 6 * (1 + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 31));
      P.root.getWorldPosition(tmp);
      labelPos.copy(tmp).setY(tmp.y + 2.45);
    },
  };
}
