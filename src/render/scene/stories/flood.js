// The river floods after the rain: villagers carry sandbags from a cart and stack a wall along the bank
// by the houses, named villagers leading, while the water creeps up. Nobody gets hurt and the wall holds.
// (2026-12-24, the critic: the water never rose, the sacks were loaves, the carriers strolled through one another) A chain of hands now:
// the sacks fly from the cart to the wall, the river climbs, the wall bursts in the middle and sweeps one off his feet, two close it.
// The next quiet day (step 'recede') the water goes down behind the finished wall and they cheer on it.
import * as THREE from 'three';
import { RIVER_HALF_WIDTH, WATER_LEVEL } from '../../../sim/world.js';
import { JOBS } from '../../../sim/tiers.js';
import { rand01 } from '../../../sim/prng.js';
import { wagon } from '../caravan.js';
import { toolGeo } from '../work.js';
import { reach } from './masterpiece.js';
import { softCloud } from './soft.js';
import { legPose, ease, castTag, clamp01, castPerson } from './common.js';

const lerp = THREE.MathUtils.lerp;
const HELPERS = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a'];
const ROWS = 3, PER_ROW = 9, BAG_W = 0.62;
const RISE = 0.45; // how far the river comes up during the scene

export function buildFlood({ story, w, state, M, houses, yFn, seed, water }) {
  // the stretch of bank closest to an occupied house
  let best = null;
  for (const h of state.houses) {
    if (h.status !== 'occupied') continue;
    const sh = houses.shapes.get(h.id);
    if (!sh) continue;
    for (let i = 0; i < w.riverPts.length; i += 3) {
      const p = w.riverPts[i], d = Math.hypot(p[0] - sh.x, p[1] - sh.z);
      if (!best || d < best.d) best = { d, i, sh };
    }
  }
  if (!best) return null;
  const p = w.riverPts[best.i], q = w.riverPts[Math.min(w.riverPts.length - 1, best.i + 1)];
  const along = new THREE.Vector3(q[0] - p[0], 0, q[1] - p[1]).normalize();
  let toLand = new THREE.Vector3(-along.z, 0, along.x);
  if (toLand.x * (best.sh.x - p[0]) + toLand.z * (best.sh.z - p[1]) < 0) toLand.negate();
  // the scene's frame: origin on the bank, +z toward the river, x along it
  // the wall stands on the first ground well above the risen water (the water surface reaches under the
  // low bank, so the scene would be under it)
  const origin = new THREE.Vector3();
  for (let d = RIVER_HALF_WIDTH + 2; d < RIVER_HALF_WIDTH + 60; d += 0.5) {
    origin.set(p[0], 0, p[1]).addScaledVector(toLand, d);
    origin.y = yFn(origin.x, origin.z);
    if (origin.y > WATER_LEVEL + RISE + 0.5) break;
  }
  const frame = new THREE.Group();
  frame.position.copy(origin);
  frame.rotation.y = Math.atan2(-toLand.x, -toLand.z);
  frame.updateMatrixWorld(true);
  const group = new THREE.Group();
  group.visible = false;
  const local = (x, z) => frame.localToWorld(new THREE.Vector3(x, 0, z));
  const ground = (x, z) => { const v = local(x, z); v.y = yFn(v.x, v.z); return v; };
  // the sandbags: the wall grows as the bags arrive
  // a sack of sand: square shoulders, sagging middle, a tied neck at one end
  const bagGeo = new THREE.SphereGeometry(0.34, 22, 14), burlap = new THREE.MeshStandardMaterial({ color: '#a88d63', roughness: 1 }), burlap2 = new THREE.MeshStandardMaterial({ color: '#8f7752', roughness: 1 });
  { const q = bagGeo.attributes.position; for (let i = 0; i < q.count; i++) { const e = (v, p) => Math.sign(v) * Math.abs(v) ** p, x = e(q.getX(i) / 0.34, 0.6), y = e(q.getY(i) / 0.34, 0.7), z = e(q.getZ(i) / 0.34, 0.6); q.setXYZ(i, x * 0.33, y * 0.145 * (1 - 0.12 * Math.sin(x * 5)), z * 0.23 + 0.012 * Math.sin(x * 9 + y * 4)); } bagGeo.computeVertexNormals(); }
  const neckGeo = new THREE.ConeGeometry(0.075, 0.16, 9).rotateZ(-Math.PI / 2).translate(0.36, 0, 0);
  const sackOf = (k) => { const m = new THREE.Mesh(bagGeo, k % 3 ? burlap : burlap2); m.add(new THREE.Mesh(neckGeo, burlap2)); m.castShadow = m.receiveShadow = true; return m; };
  const bags = [], damp = new THREE.MeshStandardMaterial({ color: '#5d4b33', roughness: 0.7 });
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < PER_ROW - r; k++) {
    const x = (k - (PER_ROW - r - 1) / 2) * BAG_W;
    const pos = ground(x, 0.3);
    pos.y += 0.13 + r * 0.25;
    const m = sackOf(r + k); if (story.step === 'recede' && r < 2) m.material = damp; // (wet as high as the river stood)
    m.position.copy(pos);
    m.rotation.y = frame.rotation.y + (rand01(seed, 'bag', r, k) - 0.5) * 0.2;
    m.userData.home = pos.clone(); m.userData.ry = m.rotation.y;
    group.add(m);
    bags.push(m);
  }
  // the cart with more bags, a few metres inland
  const cart = wagon(M, seed + 3, 0, '#7b6a4a');
  cart.g.position.copy(ground(-4.6, -4.4));
  cart.g.rotation.y = frame.rotation.y - Math.PI / 2; // the ox faces away from the camera
  group.add(cart.g);
  // the water behind the wall, up to the second row of bags (the critic, 2026-12-24: the river never reached them)
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(70, 34, 60, 34).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4c6f7d', roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.93 }));
  const lap = sheet.geometry.attributes.position, lapZ = Float32Array.from({ length: lap.count }, (_, i) => lap.getZ(i));
  sheet.receiveShadow = true;
  const sheetAt = (level, t) => {
    const p = local(0, 0.42 + 17); sheet.position.set(p.x, origin.y + level, p.z); sheet.rotation.y = frame.rotation.y;
    for (let i = 0; i < lap.count; i++) { const x = lap.getX(i), z = lapZ[i]; lap.setY(i, 0.035 * Math.sin(x * 1.7 + t * 2.3) + 0.03 * Math.sin(z * 1.3 - t * 3.1 + x * 0.5)); }
    lap.needsUpdate = true; sheet.geometry.computeVertexNormals();
  };
  group.add(sheet);
  // three jets through the bags, and the drops that jump over the top
  const LEAKS = [[-0.55, 0.36, 0.06], [0.25, 0.42, 0.2], [1.0, 0.2, 0.34]].map(([x, y, at]) => ({ x, y, at }));
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 7, 5).scale(1, 1.7, 1), new THREE.MeshStandardMaterial({ color: '#8fc0d8', roughness: 0.15, transparent: true, opacity: 0.75 }), 420);
  drops.frustumCulled = false; group.add(drops);
  // the gush through the gap: one solid tongue of water under the drops
  const gush = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 12, 18), new THREE.MeshStandardMaterial({ color: '#8dbccd', roughness: 0.15, transparent: true, opacity: 0.88, side: THREE.DoubleSide })), tongue = gush.geometry.attributes.position;
  gush.visible = false; gush.frustumCulled = false; group.add(gush);
  const gushAt = (k, t, fade) => { // k: how far it has come (0..1); fade: it runs dry
    gush.visible = k > 0 && fade > 0; if (!gush.visible) return; gush.material.opacity = 0.88 * fade;
    for (let i = 0; i <= 18; i++) for (let j = 0; j <= 12; j++) { const s = (i / 18) * k, c = j / 12 - 0.5, v = local(0.25 + c * (0.95 + 2.1 * s), 0.45 - 3.3 * s); tongue.setXYZ(i * 13 + j, v.x, Math.max(origin.y + 0.07, origin.y + (0.62 + 0.5 * s - 2.4 * s * s) * (1 - 1.1 * c * c * (1 + s))) + 0.05 * Math.sin(s * 22 - t * 19 + c * 5), v.z); }
    tongue.needsUpdate = true; gush.geometry.computeVertexNormals();
  };
  // the wave of the end: a whole sheet of water that rears up behind the sacks, curls over and falls on this side (it was a cloud of puffs)
  const wave = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 36, 20), new THREE.MeshStandardMaterial({ color: '#7fb4c8', roughness: 0.12, transparent: true, opacity: 0.9, side: THREE.DoubleSide })), wv = wave.geometry.attributes.position;
  wave.visible = false; wave.frustumCulled = false; group.add(wave);
  const waveAt = (k, t) => { // k: 0 not there, 0.5 over the wall, 1 on the grass
    wave.visible = k > 0; if (!wave.visible) return; const high = 1.5 * Math.sin(Math.PI * Math.min(1, k * 0.92 + 0.08)), run = 0.7 - 3.3 * k;
    for (let i = 0; i <= 20; i++) for (let j = 0; j <= 36; j++) { const s = i / 20, x = (j / 36 - 0.5) * 7.4, ragged = 0.16 * Math.sin(x * 2.3 + t * 5) + 0.09 * Math.sin(x * 5.1 - t * 7), v = local(x, lerp(0.75, run + ragged, s) - 0.35 * Math.sin(Math.PI * s) * k); wv.setXYZ(i * 37 + j, v.x, Math.max(origin.y + 0.06 + 0.02 * s, origin.y + 0.5 * (1 - s) + high * Math.sin(Math.PI * Math.min(1, s * 0.86 + 0.04)) * (1 + 0.6 * ragged)), v.z); }
    wv.needsUpdate = true; wave.geometry.computeVertexNormals();
  };
  const dm = new THREE.Matrix4(), dv = new THREE.Vector3();
  // the carriers: named villagers first
  const cast = [...(story.cast || [])].slice(0, 5);
  while (cast.length < 5) cast.push(null);
  const carriers = cast.map((c, i) => {
    const P = castPerson(M, c ? JOBS[c.job]?.color || '#7a6a55' : HELPERS[i % HELPERS.length], c);
    const sack = toolGeo('sack', M);
    sack.position.set(-0.1, 0, -0.06); // hugged in front, the hand under it
    for (const g of [...P.r.hand.children, ...P.l.hand.children]) g.visible = false; // (no spear or horn across a face)
    P.r.hand.add(sack);
    group.add(P.root);
    return { P, c, sack, x: (i - (cast.length - 1) / 2) * 1.2 };
  });
  const recede = story.step === 'recede';
  // at the end they stand in two rows, a gap before each face; who wears a bow on the back at the far end (it crossed the next one's face)
  const rank = carriers.map((k, i) => ({ i, far: k.c?.job === 'hunter' ? 1 : 0 })).sort((a, b) => a.far - b.far || a.i - b.i).map((k) => k.i), PARTY = [[1.75, -0.75], [1.15, -1.65], [0.15, -0.8], [-0.55, -1.8], [-1.6, -0.9]];
  // the chain: from the cart to the wall, each a good step from the next; the sacks in the air between them
  const LINE = [[-3.55, -3.35], [-2.5, -2.65], [-1.45, -1.95], [-0.35, -1.45], [0.85, -1.2]], BEAT = 0.62, flying = recede ? [] : Array.from({ length: 6 }, (_, i) => { const m = sackOf(i); group.add(m); return m; });
  const BURST = 0.5, SHUT = 0.8, GAP = PER_ROW + 3, shutter = new Set([GAP, GAP + 1, PER_ROW + 4 - 1]), wet = softCloud(group, 110, '#dcecf2', 0.75);
  const labels = carriers.filter((k) => k.c).map((k) => ({ k, ...castTag(k.c), pos: new THREE.Vector3() }));
  const tmp = new THREE.Vector3();
  const focus = ground(0, -1.2).add(new THREE.Vector3(0, 1.0, 0));
  return {
    group,
    labels,
    banner: recede ? 'The wall held!' : 'The river floods!',
    focus,
    cam(u) {
      // from inland, to one side, looking over the carriers at the wall and the river
      // (from the end of the wall: the people who push on one side, on the other the river that sinks and the wet sacks)
      if (recede) { const k = u, e = ease(clamp01((u - 0.5) / 0.2)); return { pos: local(5.9 - 0.5 * k, 0.9 - 0.7 * e).setY(origin.y + 1.95 + 0.75 * e), look: local(0.4, -0.55 - 0.35 * e).setY(origin.y + 0.95 - 0.25 * e), fov: 50 + 8 * e }; } // (at the end the river too, low in its bed)
      return { pos: local(3.4 - 1.5 * u, -6.9 + 0.6 * u).setY(origin.y + 2.15), look: local(-0.95 + 0.35 * u, -0.7).setY(origin.y + 1.05), fov: 45 };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      group.visible = on;
      // the river rises during the scene (and only then)
      const u = clamp01((t - t0) / (t1 - t0));
      if (water) water.position.y = on ? RISE * (recede ? 1 - 0.8 * u : u) : 0;
      if (!on) return;
      const T = t - t0;
      // (level: metres over the foot of the wall)
      const high = recede ? 0.56 + 0.05 * Math.sin(t * 3.4) * (1 - clamp01((u - 0.55) * 9)) - 0.95 * ease(clamp01((u - (story.split ? 0.54 : 0.3)) / 0.26)) : -0.3 + 0.86 * ease(clamp01(u / 0.85)) + 0.05 * Math.sin(t * 3.2);
      sheetAt(high, t);
      sheet.visible = high > -0.4;
      const plug = (i) => recede && story.split && u > LEAKS[i].at + 0.1;
      for (let i = 0; i < (recede ? 420 : 0); i++) {
        const q = (T * 1.7 + i * 0.6180339) % 1, jet = i % 3;
        let on1 = false;
        if (recede && story.split && u < 0.55 && i < 105) { // a jet out of the wall, toward us, until somebody's hand is on it
          const L = LEAKS[jet]; on1 = u > L.at && !plug(jet);
          dv.copy(local(L.x + (rand01(seed, 'jet', i) - 0.5) * 0.16 * q, 0.05 - 1.5 * q)).setY(origin.y + L.y + 0.75 * q - 1.35 * q * q);
        } else if (high > 0.2 && u < 0.55) { // a wave that slaps the wall jumps over it
          const w = (t * 0.55 + 0.37 * (i % 5)) % 1; on1 = w < 0.45;
          dv.copy(local(((i % 5) - 2) * 1.15 + (rand01(seed, 'slap', i) - 0.5) * 0.9, 0.35 - 0.8 * w * rand01(seed, 'slap', i, 1))).setY(origin.y + 0.62 + (1.5 + rand01(seed, 'slap', i, 2)) * w - 4.2 * w * w);
        }
        drops.setMatrixAt(i, dm.makeTranslation(dv.x, on1 ? dv.y : -900, dv.z));
      }
      drops.instanceMatrix.needsUpdate = true;
      if (recede) {
        // the whole wall stands; the carriers line up behind it, cheering, arms up
        bags.forEach((b) => { b.visible = true; });
        carriers.forEach((k, i) => {
          k.P.root.position.copy(ground(...PARTY[rank.indexOf(i)]));
          k.P.root.rotation.y = frame.rotation.y + Math.PI / 2 - 0.25; // facing the camera, at the wall's end
          k.sack.visible = false;
          const ph = t * 8 + i * 1.3;
          k.P.legs[0].rotation.x = k.P.legs[1].rotation.x = 0;
          k.P.body.rotation.x = 0;
          if (story.split && u < 0.55) { // owner 2026-12-22, the event in two parts: first they watch the river, hands to the head
            // (the critic, 2026-12-24: four backs that stand still) one plugs the leaks: a hand, the other hand, and for the third
            // he sits on it; one bails with a sack, the others push at the wall
            const M0 = k.P, set = (x, z, ry) => { M0.root.position.copy(ground(x, z)); M0.root.rotation.y = frame.rotation.y + ry; };
            if (i === 2) {
              const sat = ease(clamp01((u - LEAKS[2].at - 0.06) / 0.05));
              set(0.95 * sat - 0.15 * (1 - sat), -0.5, Math.PI * sat);
              if (sat > 0.5) { M0.root.position.y = origin.y - 0.32; [0, 1].forEach((j) => legPose(M0, j, -1.35, j ? 0.5 : 0.2, 0.2)); M0.r.g.rotation.set(0.1, 0, 1.25); M0.l.g.rotation.set(0.1, 0, -1.25); M0.r.elbow?.rotation.set(0, 0, 0); M0.l.elbow?.rotation.set(0, 0, 0); M0.body.rotation.x = -0.28 + 0.05 * Math.sin(t * 9); }
              else {
                M0.body.rotation.x = 0.55; M0.root.updateWorldMatrix(true, true);
                const h = (side, L) => { const on2 = ease(clamp01((u - L.at - 0.05) / 0.05)), p = local(L.x, 0.02).setY(origin.y + L.y); reach(M0, side, M0.root.worldToLocal(p).lerp(new THREE.Vector3(side === 'r' ? 0.35 : -0.35, 1.0, 0.35), 1 - on2)); };
                h('r', LEAKS[0]); h('l', LEAKS[1]);
              }
            } else {
              const push = Math.sin(t * 3.4 + i * 1.7), x = [-2.6, -1.55, 0, 2.05, 3.0][i];
              set(x, -0.72 + 0.05 * push, 0); M0.body.rotation.x = 0.5 + 0.08 * push;
              legPose(M0, 0, -0.35, 0.5); legPose(M0, 1, 0.45, 0.12);
              M0.root.updateWorldMatrix(true, true);
              for (const [side, o] of [['r', 0.24], ['l', -0.24]]) reach(M0, side, M0.root.worldToLocal(local(x - o, 0.0).setY(origin.y + 0.62)));
            }
            return;
          }
          k.P.r.elbow?.rotation.set(0, 0, 0); k.P.l.elbow?.rotation.set(0, 0, 0);
          k.P.r.g.rotation.set(-2.6 + 0.3 * Math.sin(ph), 0, 0.5); // (the arms open, off the faces)
          k.P.l.g.rotation.set(i % 2 ? -2.5 + 0.3 * Math.sin(ph + 1) : -0.2, 0, i % 2 ? -0.5 : 0.2);
          k.P.root.position.y += 0.34 * Math.abs(Math.sin(ph * 0.8)); // they jump
        });
        for (const lb of labels) lb.pos.copy(tmp.copy(lb.k.P.root.position)).add(new THREE.Vector3(0, 2.3, 0));
        return;
      }
      // --- the rise: a beat to each throw
      const hold = (i, out) => { const [x, z] = LINE[i]; return out.copy(local(x + 0.24, z - 0.4)).setY(yFn(...((v) => [v.x, v.z])(local(x, z))) + 1.12); };
      const beat = T / BEAT, n0 = Math.floor(beat), q = beat - n0, fly = ease(clamp01((q - 0.3) / 0.6)), since = (u - BURST) * (t1 - t0), burst = since > 0 && u < SHUT, S = clamp01(since / 0.35);
      const base = 9, order = bags.map((_, i) => i).filter((i) => !shutter.has(i)), shown = base + n0;
      bags.forEach((m, i) => { const k = order.indexOf(i), hole = shutter.has(i); m.position.copy(m.userData.home); m.rotation.set(0, m.userData.ry, 0); m.visible = hole ? true : k < shown;
        if (hole) { // these fly out, and are slammed back in at the end
          const j = [...shutter].indexOf(i), back = u >= SHUT ? 1 : ease(clamp01((u - SHUT + 0.05) / 0.05)); if (since > 0 && back < 1) { const s = Math.min(since, 0.55 + 0.1 * j); m.position.copy(local(((i - PER_ROW) - 3.5) * 0.62 + (j - 1) * 1.4 * s, 0.3 - (2.6 + 0.5 * j) * s)); m.position.y = Math.max(origin.y + 0.14, m.userData.home.y + 1.5 * s - 4.9 * s * s); m.rotation.set(5 * s, m.userData.ry + 2 * s * (j - 1), 3 * s); m.position.lerp(m.userData.home, back); } } });
      const A = new THREE.Vector3(), B = new THREE.Vector3(), at = flying.map((m, i) => { // sack i goes from man i - 1 to man i; the last from the last man to the wall
        const next = bags[order[Math.min(order.length - 1, shown)]]; if (i === 0) A.copy(local(-4.5, -3.9)).setY(origin.y + 1.25); else hold(i - 1, A); if (i < 5) hold(i, B); else B.copy(next.userData.home);
        const p = A.clone().lerp(B, fly); p.y += (i === 5 ? 0.25 : 0.55) * 4 * fly * (1 - fly) * 0.6; m.visible = !(i === 5 && shown >= order.length) && !(since > 0 && i > 2); m.position.copy(p); m.rotation.set(0.9 * Math.sin(fly * Math.PI), frame.rotation.y + fly * (i % 2 ? 1 : -1), 1.2 * Math.sin(fly * Math.PI) * (i % 2 ? 1 : -1)); return p; });
      carriers.forEach((k, i) => {
        const P = k.P, [x, z] = LINE[i], swept = i === 3 ? S * (1 - ease(clamp01((u - 0.88) / 0.06))) : 0, rush = i === 4 && u > BURST ? ease(clamp01((u - 0.64) / 0.12)) : 0; k.sack.visible = false;
        P.root.position.copy(ground(lerp(x, 0.25, rush) - 0.5 * (i === 3 ? S : 0), lerp(z, -0.75, rush) - 1.0 * (i === 3 ? S : 0))); P.root.rotation.y = frame.rotation.y + Math.PI - 0.55 + (q < 0.3 ? 0.35 : 0.35 - 0.8 * fly) * (rush || swept ? 0 : 1) + rush * (Math.PI + 0.55); P.body.rotation.set(0.12 * Math.sin(q * Math.PI), 0, 0); P.root.updateWorldMatrix(true, true);
        if (swept > 0.05) { // off his feet, sliding on his seat, arms out
          P.root.position.y += 0.3 * Math.sin(Math.PI * S) - 0.42 * swept; P.body.rotation.x = -0.4 * swept; legPose(P, 0, -1.5 * swept, 0.3); legPose(P, 1, -1.35 * swept, 0.4); reach(P, 'r', new THREE.Vector3(0.62, 1.45 + 0.15 * Math.sin(t * 16), 0.1)); reach(P, 'l', new THREE.Vector3(-0.62, 1.45 - 0.15 * Math.sin(t * 16), 0.1)); return;
        }
        if (rush > 0.05 || (burst && i > 2)) { legPose(P, 0, -0.5, 0.5); legPose(P, 1, 0.45, 0.15); P.body.rotation.x = 0.45 * rush; P.root.updateWorldMatrix(true, true); if (rush > 0.6) for (const [side, o] of [['r', 0.26], ['l', -0.26]]) reach(P, side, P.root.worldToLocal(local(0.25 - o, 0.05).setY(origin.y + 0.55))); else { reach(P, 'r', new THREE.Vector3(0.2, 1.75, 0.2)); reach(P, 'l', new THREE.Vector3(-0.2, 1.75, 0.2)); } return; }
        // the sack that comes to him until it leaves the hands of the one before; then the one he throws
        const mine = fly < 0.5 ? (fly < 0.22 ? at[i + 1] : at[i]) : at[i], c = P.root.worldToLocal(mine.clone()); if (c.length() > 1.9) c.multiplyScalar(0.7); c.z = Math.max(c.z, 0.3); legPose(P, 0, -0.18, 0.3); legPose(P, 1, 0.22, 0.2);
        reach(P, 'r', new THREE.Vector3(THREE.MathUtils.clamp(c.x + 0.2, -0.2, 0.75), THREE.MathUtils.clamp(c.y - 0.06, 0.8, 1.7), Math.min(0.5, c.z))); reach(P, 'l', new THREE.Vector3(THREE.MathUtils.clamp(c.x - 0.2, -0.75, 0.2), THREE.MathUtils.clamp(c.y - 0.06, 0.8, 1.7), Math.min(0.5, c.z)));
      });
      gushAt(since > 0 ? clamp01(since * 1.9) : 0, t, 1 - clamp01((u - SHUT) / 0.05));
      // the water: slaps that jump the wall, the gush through the gap, the wave over everybody at the end
      const last = clamp01((u - 0.86) / 0.12) * 0.75; waveAt(clamp01((u - 0.85) / 0.15), t);
      for (let i = 0; i < 420; i++) {
        const r = (k) => rand01(seed, 'fd', i, k), w = (t * (i < 230 ? 1.5 : 0.8) + r(0)) % 1; let on1 = false;
        if (i < 230) { on1 = burst || (since > 0 && u < SHUT + 0.03); dv.copy(local(0.25 + (r(1) - 0.5) * (0.8 + 1.7 * w), 0.3 - 3.1 * w * (0.6 + 0.6 * r(2)))).setY(origin.y + 0.5 + (0.9 * r(3) + 0.2) * w - 1.6 * w * w + 0.05); dv.y = Math.max(dv.y, origin.y + 0.04); if (since < 0.5 && w > since * 2.2) on1 = false; }
        else if (last > 0 && i > 290) { on1 = last < 0.75; const g = last; dv.copy(local((r(1) - 0.5) * 6, 0.6 - 3.0 * g * (0.5 + r(2)))).setY(origin.y + 0.7 + (3.2 + 1.6 * r(3)) * g - 4.6 * g * g + 0.3 * r(0)); }
        else { on1 = w < 0.5 && u > 0.25; dv.copy(local(((i % 9) - 4) * 0.7 + (r(1) - 0.5) * 0.6, 0.45 - 0.8 * w * r(2))).setY(origin.y + 0.7 + (1.3 + r(3)) * w - 4.2 * w * w); }
        dm.makeScale(0.62, 0.95, 0.62).setPosition(dv.x, on1 ? dv.y : -900, dv.z); drops.setMatrixAt(i, dm);
      }
      drops.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 40; i++) { const w = (t * 1.6 + i / 40) % 1, on1 = burst && !(since < 0.5 && w > since * 2.2); dv.copy(local(0.25 + 0.5 * Math.sin(i * 2.4) * (0.5 + w), 0.2 - 2.7 * w)).setY(origin.y + 0.5 - 0.35 * w); wet.put(i, dv, 0.2 + 0.34 * w, on1 ? 1 - w : 0); }
      for (let i = 0; i < 70; i++) { const r = (k) => rand01(seed, 'crest', i, k), g = last - 0.12 * r(0); dv.copy(local((r(1) - 0.5) * 6.4, 0.7 - 2.6 * g * (0.4 + 0.8 * r(2)))).setY(origin.y + 0.55 + (3.4 + 1.2 * r(3)) * g - 4.6 * g * g); wet.put(40 + i, dv, 0.1 + 0.14 * g, g > 0 ? 0.6 * Math.min(1, g * 8) * (1 - 0.6 * g) : 0); } wet.end();
      for (const lb of labels) lb.pos.copy(tmp.copy(lb.k.P.root.position)).add(new THREE.Vector3(0, 2.3, 0));
    },
  };
}
