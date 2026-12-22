// Payday (owner 2026-12-22, the third of the scenes proposed from the comments, where "my gold" and "how much do I have" come
// back every day; src/sim/stories.js `payday`): one shot of PAYDAY_SECONDS told in two parts, with a hard cut inside it (split.js
// gives each part its own place in the video). The pay: in front of the Counting House the collector (a named tax collector when
// there is one) hands purses over a table, from an open chest, to the villagers whose commenters wrote last; the third one's is so
// heavy that it pulls them down, and they drag it off. The richest five: in a row along the street each empties a sack at their
// feet, the fifth first; the richest one's sack does not stop, and the heap lifts them up over everybody. The gold is each one's
// own (src/sim/coins.js): nothing is paid for being here. In the Counting House lot's frame: the door and the street at +z.
// story: collector, queue, rich ([{ id, name, job, gold }], the richest first).
import * as THREE from 'three';
import { rand01 } from '../../../sim/prng.js';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { toolGeo } from '../work.js';
import { stride, legPose, castTag, ease, clamp01, castPerson } from './common.js';

export const PAYDAY_SECONDS = 10.5; // the shot's length (timeline.js); the times below are seconds of it
export const PAY_CUT = 4.2; // the hard cut: the pay | the richest five
const TABLE = { x: 1.4, z: 3.0 };
const SPOT = { x: TABLE.x + 1.35, z: TABLE.z + 0.25 }; // where a villager is paid, at the table's end
const GAP = 1.0; // between villagers in the queue
const PAID = [0.4, 1.35, 2.2]; // when each of the first three gets the purse
const STEP_UP = 0.45, LEAVE = 0.3; // seconds to step up to the table, seconds after the purse before walking off
const ROW_Z = 4.6, ROW_GAP = 1.75, ROW_X = -2.7; // the row of the richest: the first at ROW_X, the others toward +x
// when each one's sack is tipped, the richest first, and when their heap is done
const TIP = [7.7, 6.9, 6.1, 5.3, 4.5], DONE = [9.7, 7.7, 6.9, 6.1, 5.3];
const HEAP = [1.45, 0.62, 0.5, 0.4, 0.32]; // the heaps' heights
const HEAVE = 0.55; // seconds the third one is bent over the sack before dragging it off
const COLORS = ['#8a6d4f', '#5f7a8a', '#9b5a3c', '#6f7d4a', '#7a5b7d'];
const ramp = (s, a, b) => ease(clamp01((s - a) / (b - a)));
const ORDINAL = ['The richest', '2nd', '3rd', '4th', '5th'];

export function buildPayday({ story, M, buildings, yFn, seed }) {
  const item = buildings.items.counting_house;
  if (!item || !story.rich?.length) return null;
  const group = new THREE.Group();
  group.matrixAutoUpdate = false;
  group.matrix.copy(item.group.matrix);
  group.visible = false;
  const toWorld = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(group.matrix);
  const gy = (x, z) => { const p = toWorld(x, 0, z); return Math.max(0.05, yFn(p.x, p.z) - item.base); };
  const mesh = (geo, mat, parent = group) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const gold = new THREE.MeshStandardMaterial({ color: '#ffcf40', metalness: 0.85, roughness: 0.3, emissive: '#7a5200', emissiveIntensity: 0.55 });
  const coinGeo = cylGeo(0.055, 0.055, 0.018, 10);
  const labels = [];
  // the front lies in the shade of the house: a warm light from the street
  const light = new THREE.PointLight('#ffe2b0', 0, 26, 1.4);
  group.add(light);
  const tagOf = (c, P, sub, dy = 2.3) => { const l = { ...castTag(c, sub), P, dy, hidden: true }; labels.push(l); return l; };
  const colorOf = (c, i) => JOBS[c?.job]?.color || COLORS[i % COLORS.length];
  const person = (c, i) => { const P = castPerson(M, colorOf(c, i), c); group.add(P.root); return P; };

  // ---- the pay: the table with its cloth and piles of coins, the open chest beside it, the collector behind
  const pay = new THREE.Group();
  group.add(pay);
  const y0 = gy(TABLE.x, TABLE.z);
  pay.position.set(TABLE.x, y0, TABLE.z);
  mesh(boxGeo(1.8, 0.08, 0.85).translate(0, 0.78, 0), M.wood, pay);
  for (const x of [-0.8, 0.8]) for (const z of [-0.35, 0.35]) mesh(boxGeo(0.08, 0.78, 0.08).translate(x, 0.39, z), M.woodDark, pay);
  mesh(boxGeo(1.9, 0.5, 0.02).translate(0, 0.58, 0.44), M.clothRed, pay);
  for (const [x, z, n] of [[-0.7, 0.2, 7], [-0.52, 0.05, 4], [-0.35, 0.22, 9], [-0.15, 0.1, 5], [0.05, 0.24, 3]]) {
    for (let k = 0; k < n; k++) mesh(coinGeo, gold, pay).position.set(x + 0.008 * Math.sin(k * 4), 0.83 + 0.019 * k, z);
  }
  const chest = new THREE.Group();
  chest.position.set(-1.55, 0, 0.35);
  chest.rotation.y = 0.35;
  pay.add(chest);
  mesh(boxGeo(1.0, 0.55, 0.65).translate(0, 0.28, 0), M.woodDark, chest);
  for (const x of [-0.4, 0, 0.4]) mesh(boxGeo(0.06, 0.57, 0.67).translate(x, 0.29, 0), M.iron, chest);
  const lid = new THREE.Group();
  lid.position.set(0, 0.55, -0.32);
  lid.rotation.x = -1.9;
  chest.add(lid);
  mesh(cylGeo(0.32, 0.32, 1.0, 12).rotateZ(Math.PI / 2).scale(1, 0.5, 1).translate(0, 0, 0.32), M.woodDark, lid);
  for (let i = 0; i < 40; i++) {
    const c = mesh(coinGeo, gold, chest);
    c.position.set(-0.4 + rand01(seed, 'pay-c', i) * 0.8, 0.55 + rand01(seed, 'pay-c', i, 1) * 0.07, -0.26 + rand01(seed, 'pay-c', i, 2) * 0.52);
    c.rotation.set(rand01(seed, 'pay-c', i, 3) - 0.5, 0, rand01(seed, 'pay-c', i, 4) - 0.5);
  }
  const C = person(story.collector, 0);
  if (!story.collector) C.root.scale.setScalar(1);
  C.root.position.set(TABLE.x + 0.45, y0, TABLE.z - 0.75);
  const cTag = story.collector ? tagOf(story.collector, C, 'Pays the gold') : null;
  const give = toolGeo('sack', M);
  C.r.hand.add(give);
  const load = toolGeo('sack', M); // the third one's, on the ground
  load.scale.setScalar(1.5);
  const rope = mesh(cylGeo(0.022, 0.022, 1, 6).translate(0, 0.5, 0).rotateX(Math.PI / 2), M.clothIvory); // from the hands to its neck
  const toLocal = group.matrix.clone().invert(), pa = new THREE.Vector3(), pb = new THREE.Vector3();
  group.add(load);
  const queue = (story.queue || []).slice(0, 5).map((c, i) => {
    const P = person(c, i + 1), purse = toolGeo('sack', M);
    P.r.hand.add(purse);
    return { P, i, purse, tag: tagOf(c, P) };
  });

  // ---- the richest five: a sack each, the heap at their feet
  const row = story.rich.slice(0, 5).map((c, k) => {
    const P = person(c, k), sack = toolGeo('sack', M);
    P.root.add(sack); // held in front between both hands
    const x = ROW_X + k * ROW_GAP, H = HEAP[k], R = 0.42 + H * 0.55, y = gy(x, ROW_Z);
    const heap = new THREE.Group();
    heap.position.set(x, y - 0.02, ROW_Z);
    group.add(heap);
    // a mound with coins lying all over it
    const at = (f) => H * (1 - f ** 1.5); // its profile: the height at the share f of its foot
    mesh(new THREE.LatheGeometry([1, 0.85, 0.65, 0.45, 0.25, 0.1, 0].map((f) => new THREE.Vector2(Math.max(0.001, R * f), at(f))), 20), gold, heap);
    const n = Math.round(90 + 190 * H), coins = new THREE.InstancedMesh(coinGeo, gold, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++) {
      const f = Math.sqrt(rand01(seed, 'pay-h', k, i)) * 1.06, a = rand01(seed, 'pay-a', k, i) * Math.PI * 2;
      q.setFromEuler(e.set((rand01(seed, 'pay-r', k, i) - 0.5) * 1.5, 0, (rand01(seed, 'pay-s', k, i) - 0.5) * 1.5));
      coins.setMatrixAt(i, m4.compose(new THREE.Vector3(Math.cos(a) * R * f, Math.max(0.015, at(Math.min(1, f))), Math.sin(a) * R * f), q, new THREE.Vector3(1, 1, 1)));
    }
    coins.castShadow = coins.receiveShadow = true;
    heap.add(coins);
    // the coins falling out of the sack
    const fall = Array.from({ length: k ? 14 : 26 }, (_, i) => ({ m: mesh(coinGeo, gold), f: rand01(seed, 'pay-f', k, i), dx: rand01(seed, 'pay-x', k, i) - 0.5, dz: rand01(seed, 'pay-z', k, i) - 0.5 }));
    return { P, k, sack, x, y, H, heap, fall, tag: tagOf(c, P, ORDINAL[k]) };
  });
  const top = story.rich[0].gold ?? 0;

  function poseArms(P, r, l = r, spread = 0.12) { P.r.g.rotation.set(r, 0, spread); P.l.g.rotation.set(l, 0, -spread); } // (the right arm at +x)

  function payUpdate(s, t) {
    const n = queue.length;
    // who is at the table: the one not yet paid and gone
    const gone = (i) => PAID[i] !== undefined && s >= PAID[i] + LEAVE;
    // (nobody steps up after the third: they all look at the sack)
    const served = Math.min(2, queue.filter((q) => gone(q.i)).length), since = served ? PAID[served - 1] + LEAVE : -9;
    const up = served < n ? ramp(s, since, since + STEP_UP) : 1;
    for (const { P, i, purse, tag } of queue) {
      P.root.visible = true;
      P.body.rotation.set(0, 0, 0);
      const heavy = i === 2, got = PAID[i] !== undefined && s >= PAID[i];
      purse.visible = got && !heavy;
      purse.scale.setScalar(0.45);
      tag.hidden = false;
      if (heavy && got) drag(P, s - PAID[2], t);
      else if (!gone(i)) {
        const k = i - served, from = served && k >= 0 ? k + 1 : k, place = from + (k - from) * up;
        const x = SPOT.x + place * GAP;
        P.root.position.set(x, gy(x, SPOT.z), SPOT.z);
        P.root.rotation.y = -Math.PI / 2 - (k === 0 ? 0.35 : 0);
        stride(P, s * 7 + i, up < 1 && served ? 0.35 : 0, { arms: true });
        if (k === 0 && up > 0.6) poseArms(P, got ? -1.2 : -1.35, -0.3);
      } else { // off past the table to the left, the purse held high
        const w = s - PAID[i] - LEAVE, x = SPOT.x - 1.9 * w, z = SPOT.z + 1.2 * ease(clamp01(w / 0.6)) + 0.1 * w;
        P.root.position.set(x, gy(x, z), z);
        P.root.rotation.y = -Math.PI / 2 + 0.75 * (1 - ease(clamp01((w - 0.3) / 0.5)));
        stride(P, s * 8, 0.45, { arms: true });
        P.r.g.rotation.set(-2.75 + 0.12 * Math.sin(t * 9), 0, 0.2);
      }
    }
    // the collector: takes the next purse from the table, holds it out
    const next = PAID.findIndex((p) => s < p), wait = next < 0 ? 9 : PAID[next] - s;
    give.visible = next >= 0 && next < n && wait < 0.5;
    give.scale.setScalar(next === 2 ? 1.3 : 0.45);
    C.root.rotation.y = 0.9 * (wait < 0.5 ? 1 : 0.4);
    poseArms(C, wait < 0.5 ? -1.35 : -0.75 + 0.1 * Math.sin(t * 7), next === 2 && wait < 0.5 ? -1.35 : -0.7);
    C.body.rotation.x = wait < 0.5 ? 0.22 : 0.1;
  }
  /** The third one, `w` seconds after the sack is handed over: it drops like a stone and they with it, then they haul it off behind them. */
  function drag(P, w, t) {
    const k = ramp(w, 0.05, 0.25), off = clamp01((w - HEAVE) / 0.3), e = Math.max(0, w - HEAVE), T = 0.4;
    const tug = Math.floor(e / T) + ease(clamp01((e % T) / (0.65 * T))), dx = -0.42, dz = 0.62, go = 0.42 * tug; // a heave at a time
    // bent over it, face to the table; then turned to the street, leaning into the pull, the sack behind
    const hx = SPOT.x - 0.5 + dx * go / 0.75, hz = SPOT.z + 0.15 + dz * go / 0.75; // the sack's place
    load.visible = true;
    load.position.set(hx, gy(hx, hz) + 0.3 + 0.75 * (1 - k), hz);
    load.rotation.set(0, 0.6, 0.12 * Math.sin(t * 16) * off);
    const x = THREE.MathUtils.lerp(SPOT.x, hx - 0.42, ease(off)), z = THREE.MathUtils.lerp(SPOT.z, hz + 0.62, ease(off));
    P.root.position.set(x, gy(x, z), z);
    P.root.rotation.y = -Math.PI / 2 - 0.35 + (0.35 + Math.PI / 2 + Math.atan2(dx, dz)) * ease(off);
    stride(P, e * 9, 0.28 * off);
    if (off < 0.5) { legPose(P, 0, -0.5 * k, 0.8 * k); legPose(P, 1, -0.3 * k, 0.6 * k); P.root.position.y -= 0.08 * k; }
    P.body.rotation.x = off < 1 ? THREE.MathUtils.lerp(0.9 * k, 0.5, off) : 0.45 + 0.12 * Math.sin((e / T) * Math.PI * 2);
    const arm = THREE.MathUtils.lerp(-1.3 + 0.45 * k, 0.3, off);
    poseArms(P, arm, arm, -0.1);
    rope.visible = off > 0.6;
    if (rope.visible) {
      group.updateMatrixWorld(true);
      P.r.hand.getWorldPosition(pa).applyMatrix4(toLocal);
      P.l.hand.getWorldPosition(pb).applyMatrix4(toLocal);
      pa.lerp(pb, 0.5);
      load.localToWorld(pb.set(0, 0.18, 0.25)).applyMatrix4(toLocal); // (the sack hangs off its handle: work.js toolGeo)
      rope.position.copy(pa);
      rope.scale.set(1, 1, pa.distanceTo(pb));
      rope.lookAt(pb.applyMatrix4(group.matrix));
    }
  }

  function richUpdate(s, t) {
    for (const { P, k, sack, x, y, H, heap, fall, tag } of row) {
      const u = clamp01((s - TIP[k]) / (DONE[k] - TIP[k])), on = s >= TIP[k], pour = on && u < 1, first = k === 0;
      const grow = on ? 0.12 + 0.88 * (first ? u : ease(u)) : 0;
      heap.visible = on;
      heap.scale.setScalar(Math.max(0.01, grow));
      P.root.visible = true;
      // the richest one's heap lifts them; the others stand behind theirs
      const lift = first ? Math.max(0, H * grow - 0.06) : 0, z = first ? ROW_Z : ROW_Z - 0.75 - H * 0.3;
      P.root.position.set(x, (first ? y : gy(x, z)) + lift, z);
      P.root.rotation.y = 0;
      P.body.rotation.set(0, 0, 0);
      stride(P, 0, 0);
      const tip = ramp(s, TIP[k] - 0.3, TIP[k]);
      if (first && s > DONE[0] - 0.35) { // on top of it all
        poseArms(P, -2.75 + 0.15 * Math.sin(t * 9), -2.75 - 0.15 * Math.sin(t * 9), 0.3);
      } else if (!first && s > TIP[0] + 0.7) { // the others look over: it does not stop
        const look = ramp(s, TIP[0] + 0.7 + 0.12 * k, TIP[0] + 1 + 0.12 * k);
        P.root.rotation.y = -1.15 * look;
        poseArms(P, -0.3 - 2.1 * look, -0.3 - 2.1 * look, 0.12 - 0.5 * look); // hands to the head
      } else {
        poseArms(P, -0.75 - 0.6 * tip + (pour ? 0.08 * Math.sin(t * 18) : 0), undefined, -0.12);
        if (first && pour) { P.body.rotation.z = 0.07 * Math.sin(t * 6); legPose(P, 0, 0.12 * Math.sin(t * 6), 0.1); }
      }
      sack.visible = s < DONE[k] + (first ? -0.35 : 0.25);
      sack.scale.setScalar(first ? 1.1 : 0.75);
      sack.position.set(0, 0.95 + 0.2 * tip + (pour ? 0.02 * Math.sin(t * 18) : 0), 0.5);
      sack.rotation.x = 2.3 * tip; // mouth down
      const mouth = P.root.position.y + 0.95, foot = y + H * grow * (first ? 0.55 : 0.95);
      for (const c of fall) {
        const f = ((s - TIP[k]) * 2.2 + c.f) % 1;
        c.m.visible = pour && s - TIP[k] > c.f * 0.3;
        c.m.position.set(x + c.dx * (0.18 + 0.4 * f), mouth + (foot - mouth) * f * f, (first ? ROW_Z + 0.62 : z + 0.62) + c.dz * 0.25 + (first ? 0.25 * f : 0));
        c.m.rotation.set(t * 11 + c.f * 6, 0, t * 7 + c.dx * 6);
      }
      tag.hidden = s < TIP[k] - 0.15;
      tag.dy = 2.3;
    }
  }

  const pour = TIP.flatMap((a, k) => Array.from({ length: Math.round((DONE[k] - a) / 0.2) }, (_, i) => a + 0.12 + i * 0.2));
  return {
    group, labels,
    banner: 'Payday!',
    bannerAt: (t, t0, t1) => (((t - t0) / (t1 - t0)) * PAYDAY_SECONDS < TIP[0] ? 'Payday: the richest five' : `The richest: ${top.toLocaleString('en-US')} gold!`),
    focus: toWorld(TABLE.x, y0 + 1.2, TABLE.z),
    work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => [...PAID.slice(0, queue.length), ...pour].map((s) => [t0 + (s / PAYDAY_SECONDS) * (t1 - t0), 'coins']).concat(queue.length > 2 ? [[t0 + ((PAID[2] + 0.22) / PAYDAY_SECONDS) * (t1 - t0), 'hoe']] : []) }, // (and the thud of the big sack)
    cam(u) {
      const s = u * PAYDAY_SECONDS;
      if (s < PAY_CUT) {
        const k = ease(s / PAY_CUT), pan = 0.9 * ramp(s, PAID[2] + HEAVE - 0.2, PAY_CUT); // (with the one who drags)
        return { pos: toWorld(TABLE.x + 2.6 - 0.9 * k - 0.6 * pan, y0 + 2.5 - 0.3 * k, TABLE.z + 7.2 - 1.2 * k + 0.9 * pan), look: toWorld(TABLE.x + 0.75 - 0.8 * pan, y0 + 1.05, TABLE.z) };
      }
      // along the row, one sack after the other, then back and up with the richest
      const last = row.length - 1, xOf = (k) => ROW_X + Math.min(k, last) * ROW_GAP;
      let x = xOf(4);
      for (let k = 3; k >= 0; k--) x += (xOf(k) - xOf(k + 1)) * ramp(s, TIP[k] - 0.45, TIP[k] + 0.05);
      const back = ramp(s, TIP[0] + 0.3, DONE[0]), y = gy(ROW_X, ROW_Z);
      return { pos: toWorld(x + 0.9 + 0.7 * back, y + 1.7 + 0.5 * back, ROW_Z + 4.9 + 2.3 * back), look: toWorld(x + 0.05 + 0.45 * back, y + 1.05 + 0.75 * back, ROW_Z - 0.3) };
    },
    update(t, t0, t1) {
      group.visible = t >= t0 - 0.2 && t <= t1 + 0.2;
      if (!group.visible) return;
      const s = ((t - t0) / (t1 - t0)) * PAYDAY_SECONDS, first = s < PAY_CUT;
      for (const l of labels) l.hidden = true;
      for (const r of row) { if (!first) break; r.P.root.visible = r.heap.visible = false; for (const c of r.fall) c.m.visible = false; }
      for (const q of queue) if (!first) q.P.root.visible = false;
      pay.visible = C.root.visible = first;
      load.visible = rope.visible = false;
      light.intensity = 26;
      light.position.set(first ? TABLE.x + 0.5 : ROW_X + 1.5, y0 + 3.6, ROW_Z + 3.2);
      if (first) { payUpdate(s, t); if (cTag) cTag.hidden = false; } else richUpdate(s, t);
      for (const l of labels) l.pos.copy(l.P.root.position).setY(l.P.root.position.y + l.dy).applyMatrix4(group.matrix);
    },
  };
}
