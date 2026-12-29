// Owner 2026-12-29, the longer Short: everybody of the day without a scene of their own stands in one row or two, the tool of their trade
// in the hand, and the camera goes along (buildGroup); and a second villager of the same trade at work beside the first (buildMate).
import * as THREE from 'three';
import { JOBS } from '../../sim/tiers.js';
import { groupSeconds, LONG } from '../../sim/long.js';
import { MARKET, heightAt, WATER_LEVEL } from '../../sim/world.js';
import { toolGeo, lute } from './work.js';
import { NEARER } from './timeline.js';
import { reach } from './stories/masterpiece.js';
import { castPerson, clamp01, ease } from './stories/common.js';

const STEP = 1.7, DEEP = 1.6, ONE = LONG.oneRow; // metres between neighbours and between the rows
const PACE = 0.225; // the camera goes along the row this many times its distance in a second, at most: each name is read in LONG.readable
const TAN = Math.tan((52 / 2) * (Math.PI / 180)) * (9 / 16); // half the width of the picture, a metre from the camera

/** What each trade holds. `up`: long, its foot on the ground; `held`: upright in the fist; the others as they are carried. */
const TOOLS = {
  peasant: 'spade', farmer: 'hoe', woodcutter: 'axe', fisherman: 'rod', blacksmith: 'hammer', baker: 'loaf', guard: 'spear', stonemason: 'mallet', merchant: 'sack', innkeeper: 'tankard',
  priest: 'book', miller: 'sack', carpenter: 'saw', reeve: 'staff', sailor: 'net', knight: 'sword', cavalier: 'sword', bishop: 'staff', scholar: 'book', mayor: 'staff', weaver: 'sack', physician: 'bottle',
  apothecary: 'bottle', bard: 'lute', taxcollector: 'sack', tailor: 'letter', potter: 'bowl', cobbler: 'hammer', cooper: 'mallet', beekeeper: 'comb', bellfounder: 'handbell', clockmaker: 'hammer',
  chronicler: 'book', admiral: 'staff', crier: 'handbell', executioner: 'axe', fletcher: 'bow', weirdo: 'fish', beggar: 'bowl', warrior: 'sword', toolsmith: 'hammer', brewer: 'tankard', apprentice: 'broom',
  ratcatcher: 'bucket', chimneysweep: 'broom', falconer: 'staff', cook: 'bowl', hunter: 'bow', butcher: 'cleaver', engineer: 'mallet', shepherd: 'crook', tanner: 'bucket', teacher: 'book',
  philosopher: 'book', barber: 'bowl', astronomer: 'book', stablehand: 'bucket', adviser: 'letter', miner: 'pick', librarian: 'book', messenger: 'letter', sweeper: 'broom', mercenary: 'sword',
  explorer: 'staff', diplomat: 'letter', physicist: 'book', judge: 'book', bailiff: 'mace',
};
const UP = new Set(['spade', 'hoe', 'axe', 'rod', 'spear', 'staff', 'broom', 'crook', 'pick']);
const HELD = new Set(['hammer', 'mallet', 'saw', 'sword', 'cleaver', 'mace']);

const Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), r = new THREE.Quaternion();

/** The points of a tool's meshes, in the frame of the hand. */
function points(tool) {
  const out = [];
  tool.updateMatrixWorld(true);
  tool.traverse((m) => {
    const pos = m.geometry?.attributes.position;
    for (let i = 0; pos && m.isMesh && i < pos.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
  });
  return out;
}

/** Someone standing with the tool of their trade: { rig, update(t, k) }, `k` 0..1 how much they greet. Their feet at the origin, facing +z. */
export function standing({ person, M, i = 0 }) {
  const job = person.sceneJob ?? person.job, P = castPerson(M, JOBS[job]?.color || '#7a6a55', person), kind = TOOLS[job];
  const at = new THREE.Vector3(0.36, 1.0, 0.36);
  let tool = null;
  const stay = new THREE.Quaternion(), shift = new THREE.Vector3(); // the tool in the person's own frame: how it is turned, and moved from the fist
  if (kind === 'lute') { P.body.add(lute(M)); at.set(0.1, 1.05, 0.42); }
  else if (kind) {
    tool = toolGeo(kind, M);
    if (UP.has(kind) || HELD.has(kind)) {
      const all = points(tool), far = all.reduce((a, b) => (b.lengthSq() > a.lengthSq() ? b : a));
      // along the shaft: from the middle of the points near its other end to the far one is the way the tool lies
      stay.setFromUnitVectors(far.clone().setX(0).normalize(), Y);
      if (HELD.has(kind)) stay.premultiply(r.setFromAxisAngle(v.set(1, 0, 0), 0.25));
      if (UP.has(kind)) shift.y = 0.03 - at.y - Math.min(...all.map((p) => p.applyQuaternion(stay).y));
    }
    P.r.hand.add(tool);
  }
  const update = (t, k = 0) => {
    const s = t * 1.7 + i * 2.1;
    P.body.rotation.set(0.015 * Math.sin(s), 0.05 * Math.sin(s * 0.6), 0);
    const lift = tool && !UP.has(kind) ? 0.12 * k : 0;
    reach(P, 'r', v.set(at.x, at.y + lift + 0.008 * Math.sin(s), at.z));
    if (kind === 'lute') reach(P, 'l', v.set(-0.3, 1.25, 0.34));
    else reach(P, 'l', v.set(-0.34, 0.78, 0.1).lerp(new THREE.Vector3(-0.42 + 0.07 * Math.sin(t * 9), 1.62, 0.34), k));
    if (!tool) return;
    // the tool keeps its own way up whatever the arm does
    P.root.updateWorldMatrix(true, true);
    P.r.hand.getWorldQuaternion(q).invert();
    P.root.getWorldQuaternion(r);
    q.multiply(r);
    tool.quaternion.copy(q).multiply(stay);
    tool.position.copy(shift).applyQuaternion(q);
  };
  update(0);
  return { rig: P, update };
}

/** Where `n` people stand: [{ x, z }], from the left of who looks at them, the front row at z 0. Up to ONE in one row, then two. */
export function rows(n) {
  const front = n <= ONE ? n : Math.ceil(n / 2), out = [], x0 = (-(front - 1) / 2) * STEP - (n > ONE ? STEP / 4 : 0);
  for (let k = 0; k < n; k++) out.push(k < front ? { x: x0 + k * STEP, z: 0 } : { x: x0 + (k - front + 0.5) * STEP, z: -DEEP });
  return out;
}

const inLot = (l, x, z, pad) => {
  const c = Math.cos(l.rot || 0), s = Math.sin(l.rot || 0), dx = x - l.x, dz = z - l.z;
  return Math.abs(dx * c - dz * s) < l.hw + pad && Math.abs(dx * s + dz * c) < l.hd + pad;
};
/**
 * Where the group stands, { x, z, rot } (rot: the way they face, 0 is +z): the south side of the market square, once there is a market; else
 * the first level and free strip round it, always tried in the same order; else in front of the castle gate. The plots and the lots count
 * whether they are built or not, so the place is the same every day.
 */
export function groupPlace({ w, market }) {
  if (market) return { x: MARKET.x, z: MARKET.z + 4.6, rot: Math.PI };
  const lots = Object.values(w.lots).filter((l) => l.hw > 0);
  const free = (x, z, y) => {
    const h = heightAt(w, x, z);
    return h > WATER_LEVEL + 0.4 && Math.abs(h - y) < 0.45 && !lots.some((l) => inLot(l, x, z, 1)) && !w.plots.some((p) => Math.abs(p.x - x) < 9 && Math.abs(p.z - z) < 9);
  };
  for (let d = 20; d <= 120; d += 5) for (let k = 0; k < 24; k++) for (const rot of [0, Math.PI / 2]) {
    const a = (k / 24) * Math.PI * 2, x = MARKET.x + d * Math.cos(a), z = MARKET.z + d * Math.sin(a), y = heightAt(w, x, z), c = Math.cos(rot), s = Math.sin(rot);
    let ok = true;
    for (let i = -11; ok && i <= 11; i += 2) for (const j of [-3, 0, 3]) ok &&= free(x + i * c + j * s, z - i * s + j * c, y);
    if (ok) return { x, z, rot };
  }
  return { x: 66, z: 0, rot: Math.PI / 2 };
}

const LETTER = { 'tag near': 21, tag: 14.5, 'tag small': 12 }; // the width of a letter of a name in the overlay, in pixels
const wide = (name, cls) => name.length * LETTER[cls] + 26;
/** The class of a name's tag in the overlay: the largest that fits between two neighbours, `room` pixels apart (a name longer still is cut). */
export const tagClass = (name, room, sub = '') => ['tag near', 'tag'].find((c) => wide(name, c) <= room && subWidth(sub, c) <= room) ?? 'tag small';
const GOLD = { 'tag near': 104, tag: 76, 'tag small': 62 }; // the coin, its number and the edges
/** The width of the line under the name: the trade and the gold. */
export const subWidth = (sub, cls) => (sub.length * LETTER[cls]) / 1.4 + GOLD[cls];
export const tagWidth = (name, sub, room) => { const cls = tagClass(name, room, sub); return Math.min(room, Math.max(wide(name, cls), subWidth(sub, cls))); };
/** Which tag is placed first (the others give way): in the middle of the picture before at its edges. Items { x, y }. */
export const tagOrder = (a, b, sw) => Math.abs(a.x - sw / 2) - Math.abs(b.x - sw / 2);
/** Where the tag of someone at `x` stands in a safe area `sw` wide: kept inside, but never far from who it names (null: not shown). */
export function tagSpot(x, width, sw) {
  const cx = Math.min(sw - width / 2, Math.max(width / 2, x));
  return Math.abs(cx - x) > 70 ? null : cx;
}

/**
 * The group: `people` [{ id, name, job, sceneJob, sub }] at `place`, on the ground `yFn`.
 * { group, people, rigs, labels, room, focus, cam(u), setWindow(t0, t1), update(t) }
 */
export function buildGroup({ people, M, place, yFn }) {
  const group = new THREE.Group(), n = people.length, spots = rows(n);
  group.position.set(place.x, 0, place.z);
  group.rotation.y = place.rot;
  group.updateMatrixWorld(true);
  const world = (x, y, z) => group.localToWorld(new THREE.Vector3(x, y, z)), ground = (x, z) => { const p = world(x, 0, z); return yFn(p.x, p.z); };
  const cast = people.map((person, i) => {
    const st = standing({ person, M, i }), { x, z } = spots[i];
    st.rig.root.position.set(x, ground(x, z), z);
    group.add(st.rig.root);
    return { ...st, x };
  });
  // (the names of the back row a little higher, over the front row's and never on them; in one row every other name, so that none pushes its neighbour's out at the edge)
  const labels = people.map((p, i) => ({ title: p.name, sub: p.sub ?? '', pos: world(spots[i].x, ground(spots[i].x, spots[i].z) + (spots[i].z ? 2.62 : n <= ONE && i % 2 ? 2.58 : 2.2), spots[i].z) }));
  const half = Math.max(...spots.map((s) => s.x)), left = Math.min(...spots.map((s) => s.x)), mid = (half + left) / 2;
  const far = n <= 3 ? 6.6 : n <= 5 ? 8.6 : 10.6;
  const room = Math.round(Math.min(n <= 3 ? 400 : 290, (STEP / (2 * (far + (n > ONE ? DEEP : 0)) * TAN)) * 1080 - 12)); // for a tag
  // the safe area is not in the middle of the picture (the buttons of the app on the right)
  const off = (50 / 540) * far * TAN, end = Math.max(0, (half - left) / 2 - Math.max(0, far * TAN * 0.42));
  const rest = Math.max(0.06, (1 - (2 * end) / (PACE * far * groupSeconds(n))) / 2); // it waits at the first and at the last, and goes at one pace between
  const y0 = ground(mid, 0);
  const cam = (u) => {
    const k = clamp01((u - rest) / (1 - 2 * rest)), x = mid - end + 2 * end * (0.9 * k + 0.1 * ease(k)) + off + (end ? 0 : 0.5 * (u - 0.5) * 0.6);
    return { pos: world(x, y0 + 2.9, far), look: world(x, y0 + 1.75, 0) };
  };
  let t0 = 0, t1 = groupSeconds(n);
  return {
    group, people, labels, room, cam, rigs: cast.map((c) => c.rig), focus: world(mid, y0 + 1, 0),
    setWindow(a, b) { t0 = a; t1 = b; },
    update(t) {
      group.visible = t >= t0 - 0.1 && t <= t1 + 0.1;
      if (!group.visible) return;
      const x = group.worldToLocal(cam(clamp01((t - t0) / (t1 - t0))).look).x - off;
      for (const c of cast) c.update(t, ease(clamp01((1.7 - Math.abs(x - c.x)) / 0.6)));
    },
  };
}

/**
 * A second villager of the trade, `person`, in the shot of the first, `host` (a work scene): at a work place of their own beside it
 * (`make(anchor)` builds it), or, where there is no room (`free(x, z)`), standing by with their tool. `away`: where the camera looks from.
 * { group, rig, working, labelPos2, focus, radius, arc, work, update(t) }
 */
export function buildMate({ host, make, person, sceneJob, M, away, yFn, free = () => true, t0, t1 }) {
  const side = new THREE.Vector3(-Math.sin(away), 0, Math.cos(away)), front = new THREE.Vector3(Math.cos(away), 0, Math.sin(away)), base = host.group.position;
  // how wide the work is along the line the two stand on
  const box = new THREE.Box3(), turn = host.group.rotation.y, a = side.clone().applyAxisAngle(Y, -turn), place = host.group.matrix.clone();
  const inv = new THREE.Matrix4();
  for (const t of [0, 0.3, 0.6, 1]) {
    host.update(t0 + t * (t1 - t0));
    host.group.updateMatrixWorld(true);
    inv.copy(host.group.matrixWorld).invert();
    host.group.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv));
    });
  }
  const size = box.getSize(new THREE.Vector3()).addScalar(0.15), d = Math.max(2.2, Math.min(size.x / Math.max(1e-3, Math.abs(a.x)), size.z / Math.max(1e-3, Math.abs(a.z))));
  const worker = host.rig?.root.getWorldPosition(new THREE.Vector3()) ?? base.clone(); // (the drill at the dummy, drills.js, has no rig of its own)
  const open = (p) => [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].every(([x, z]) => free(p.x + x, p.z + z)) && Math.abs(yFn(p.x, p.z) - base.y) < 0.6;
  const beside = (s, f = 0) => { const p = base.clone().addScaledVector(side, s).addScaledVector(front, f); return p.setY(yFn(p.x, p.z)); };
  const spot = d <= 4 ? [beside(d), beside(-d)].find(open) : null;
  let group, rig, update, labelPos2, work = null;
  if (spot) {
    const ws = make(spot);
    ({ group, rig, labelPos: labelPos2 } = ws);
    update = (t) => ws.update(t);
    if (ws.strikeTimes) work = ws;
  } else {
    const stay = [[2.2, 0.6], [-2.2, 0.6], [2.3, 1.4], [-2.3, 1.4], [2.7, 0.2], [-2.7, 0.2], [3.1, 0.6], [-3.1, 0.6], [3.6, 0.8], [-3.6, 0.8]].map(([s, f]) => beside(s, f)), st = standing({ person: { ...person, sceneJob }, M });
    const clear = (p) => { if (p.distanceTo(worker) < 2.1) return false; const l = p.clone().sub(base).applyAxisAngle(Y, -turn); return !(l.x > box.min.x - 0.45 && l.x < box.max.x + 0.45 && l.z > box.min.z - 0.45 && l.z < box.max.z + 0.45); };
    const at = stay.find((p) => open(p) && clear(p)) ?? stay.find(open) ?? stay[0];
    group = new THREE.Group();
    group.position.copy(at);
    group.rotation.y = away * -1 + Math.PI / 2 + 0.35 * Math.sign(at.clone().sub(base).dot(side)); // toward the camera, half turned to the other
    group.add(st.rig.root);
    ({ rig } = st);
    labelPos2 = at.clone().setY(at.y + 2.15);
    update = (t) => st.update(t, ease(clamp01((t - t0) / (t1 - t0) * 4 - 1)) * (1 - ease(clamp01((t - t0) / (t1 - t0) * 4 - 2.6))));
  }
  const mid = base.clone().lerp(spot ?? group.position, 0.5), apart = base.distanceTo(spot ?? group.position);
  const sounds = [host, work].filter((x) => x?.strikeTimes);
  return {
    group, rig, working: !!spot, labelPos2, focus: mid.setY(base.y + 0.95), arc: [0.22, -0.22, 1.5],
    radius: Math.max(6.4, (apart / 2 + 0.95) / TAN / 0.93) / NEARER,
    work: sounds.length ? { strikeTimes: (x, y) => sounds.flatMap((s) => s.strikeTimes(x, y)).sort((m, n) => m - n), sound: host.sound } : null,
    update(t) {
      group.visible = t >= t0 - 0.1 && t <= t1 + 0.1;
      if (group.visible) update(t);
    },
  };
}
