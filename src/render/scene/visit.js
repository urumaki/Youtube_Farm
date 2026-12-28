// Two named villagers in one shot (src/sim/featured.js): the guest walks into the host's croft while the
// host works. The host stops, turns and hands something over (a sword, a bow, a mended tool, a loaf...),
// or the guest puts down what they brought (flour, wheat, fish, logs); then the host goes back to work and
// the guest waves or shows off what they got.
import * as THREE from 'three';
import { JOBS } from '../../sim/tiers.js';
import { visitItem } from '../../sim/featured.js';
import { toolGeo } from './work.js';
import { sword } from './drills.js';
import { reach as reachTo } from './stories/masterpiece.js';
import { person, gait, stride, strideLength, ease, clamp01 } from './stories/common.js';

const lerp = THREE.MathUtils.lerp;
// the guest receives it from the host / the guest brings it and puts it down
const GIVEN = { sword: 'sword', arrows: 'bow' };
const BROUGHT = { flour: 'sack', grain: 'sheaf', fish: 'basket', logs: 'logs' };
const DROP_Y = { sack: 0.36, sheaf: 0.12, basket: 0.17, logs: 0.06 }; // lifts that put each one on the ground
const LONG = new Set(['executioner', 'woodcutter']);
const BULKY = new Set(['sheaf', 'sack', 'cabbage']);
const TOOL_FOR = { farmer: 'hoe', peasant: 'spade', woodcutter: 'axe', stonemason: 'mallet', carpenter: 'hammer', fisherman: 'rod' };

function item(kind, M) {
  return kind === 'sword' ? sword(M) : toolGeo(kind, M);
}

/**
 * Whether a person can walk from one spot to another (world) without touching the host's props: every solid thing up to 3 m
 * wide that stands higher than a doorstep (rugs, puddles and whole rooms are walked on or in).
 */
function clearOf(host) {
  const boxes = [];
  host.group.updateMatrixWorld(true);
  host.props?.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const b = new THREE.Box3().setFromObject(o);
    const w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z), y = host.group.position.y;
    if (w > 0.05 && w < 3 && b.max.y > y + 0.2 && b.min.y < y + 1.7) boxes.push(b);
  });
  const R = 0.38; // half a person's width
  return (to, from) => {
    for (let k = 0; k <= 16; k++) {
      const x = to.x + ((from.x - to.x) * k) / 16, z = to.z + ((from.z - to.z) * k) / 16;
      if (boxes.some((b) => Math.hypot(x - Math.max(b.min.x, Math.min(b.max.x, x)), z - Math.max(b.min.z, Math.min(b.max.z, z))) < R)) return false;
    }
    return true;
  };
}

// what the guest does with it once it is theirs: a drink is drunk, a tool or a sword is held up in front (they are seen from the side: beside the head is behind it),
// the bow at the side (the critic, 2026-12-24: arms went up behind the helmets, the greeting hand lay on the host's own face)
const SHOW = { tankard: [0.1, 1.44, 0.4], bow: [0.32, 1.2, 0.62], hoe: [0.36, 1.2, 0.6], spade: [0.36, 1.2, 0.6], rod: [0.36, 1.2, 0.6] };
const wave = (t, out) => out.set(0.34 + 0.12 * Math.sin(t * 9), 1.84, 0.62 + 0.08 * Math.sin(t * 9));
/** The host's or the guest's right hand to a point in front of them, `k` of the way from where the pose has it. */
const handTo = (P, target, k) => {
  if (k <= 0) return;
  P.root.updateMatrixWorld(true);
  reachTo(P, 'r', P.root.worldToLocal(P.r.hand.getWorldPosition(new THREE.Vector3())).lerp(target, k));
};

// the parts of the shot, as fractions of its length
const ARRIVE = 0.33, GIVE = 0.42, PASS = 0.54, BACK = 0.68;

/**
 * @param host   the host's work scene (work.js), already in the scene
 * @param away   the direction the camera looks from (radians, world, as in the croft shots)
 * @param yFn    ground height
 */
export function buildVisit({ host, hostJob, guest, pair, away, M, yFn, t0, t1 }) {
  const group = new THREE.Group();
  group.visible = false;
  const dir = new THREE.Vector3(Math.cos(away), 0, Math.sin(away)); // toward the camera
  const perp = new THREE.Vector3(-Math.sin(away), 0, Math.cos(away));
  let leant = null;
  const base = host.group.position;
  // owner 2026-12-23: where the guest stops, and the way there, are clear of the host's things (day 69's baker stood in the
  // smith's forge): the usual place, else a step nearer the camera, else further aside, else the other side of the host
  const clear = clearOf(host);
  const [stand, start] = [[1.35, 0.55], [1.35, 1.1], [1.35, 1.6], [1.8, 1.4], [1.1, 1.9], [2.2, 1.2], [-2.0, 0.3], [-2.0, 0.9], [-1.6, 0.6], [-1.35, 1.1], [-1.35, 1.6]]
    .map(([s, f]) => {
      const at = base.clone().addScaledVector(perp, s).addScaledVector(dir, f);
      return [at, at.clone().addScaledVector(perp, 3.2 * Math.sign(s)).addScaledVector(dir, 0.5)];
    }).find(([p, q]) => clear(p, q)) ?? [
    base.clone().addScaledVector(perp, 1.35).addScaledVector(dir, 0.55), base.clone().addScaledVector(perp, 4.55).addScaledVector(dir, 1.05)];
  stand.y = yFn(stand.x, stand.z);
  start.y = yFn(start.x, start.z);
  const G = person(M, JOBS[guest.job]?.color || '#7a6a55');
  gait(G, Number.isInteger(guest.id) ? guest.id : `guest-${guest.job}`); // their own height and walk (stories/common.js)
  group.add(G.root);
  const givenKind = GIVEN[pair] || (pair === 'tools' ? TOOL_FOR[guest.job] || 'hammer' : pair === 'visit' ? visitItem(hostJob) : null);
  const broughtKind = BROUGHT[pair] || null;
  const given = givenKind ? item(givenKind, M) : null;
  if (givenKind === 'sheaf') { given.rotation.x = 1.3; given.position.y = 0.2; } // (upright in the fist: it hung in the air beside it, day 73)
  if (givenKind === 'sword') given.rotation.y = Math.PI / 2; // (its flat toward the camera, not its edge)
  const brought = broughtKind ? item(broughtKind, M) : null;
  if (brought) G.r.hand.add(brought);
  const dropped = brought ? item(broughtKind, M) : null; // the same thing, put down on the ground
  if (dropped) { dropped.visible = false; group.add(dropped); }
  const labelPos2 = new THREE.Vector3();
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const bent = { r: null, l: null }; // (his elbows as the work had them, straightened while he gives: { set, was })
  let bentTo = null; // (the greeting bends the host's elbow: given back after, unless the work sets it itself)
  const span = t1 - t0;
  // an act with a tool of its own puts it aside first (0 at work .. 1 aside); then his free hand fetches the gift from behind him
  if (host.rests) host.giving = (t) => { const u = clamp01((t - t0) / span); return ease(clamp01((u - GIVE + 0.24) / 0.12)) * (1 - ease(clamp01((u - BACK - 0.03) / 0.12))); };
  const own = given && { p: given.position.clone(), q: given.quaternion.clone() }, mA = new THREE.Matrix4(), pA = new THREE.Vector3(), qA = new THREE.Quaternion(), sA = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  const inHandover = (t) => t > t0 + (GIVE - 0.04) * span && t < t0 + (BACK + 0.04) * span;
  return {
    group,
    stand,
    labelPos2,
    // no work sounds while the host stops to hand things over
    work: host.strikeTimes ? { strikeTimes: (a, b) => host.strikeTimes(a, b).filter((t) => !inHandover(t)), sound: host.sound } : null,
    update(t) {
      group.visible = t >= t0 - 0.1 && t <= t1 + 0.1;
      if (!group.visible) return;
      const u = clamp01((t - t0) / span);
      // the guest walks in, then turns to face the host
      const walk = ease(clamp01(u / ARRIVE));
      G.root.position.copy(start).lerp(stand, walk);
      G.root.position.y = lerp(start.y, stand.y, walk);
      const heading = Math.atan2(stand.x - start.x, stand.z - start.z);
      const toHost = Math.atan2(base.x - stand.x, base.z - stand.z);
      G.root.rotation.y = lerp(heading, toHost + (toHost - heading > Math.PI ? -2 * Math.PI : toHost - heading < -Math.PI ? 2 * Math.PI : 0), clamp01((u - ARRIVE + 0.06) / 0.1));
      G.body.rotation.set(0, 0, 0);
      // owner 2026-12-04: the steps follow the ground covered (the feet slid while the guest sped up and slowed down), and
      // they shorten as the guest slows to a stop instead of ending mid-stride
      const x = clamp01(u / ARRIVE), pace = Math.min(1, 1.6 * 4 * x * (1 - x));
      stride(G, ((walk * start.distanceTo(stand)) / strideLength(0.5)) * Math.PI * 2, u < ARRIVE ? 0.5 * pace : 0, { arms: !brought, ground: yFn });
      if (brought || u >= ARRIVE) G.r.elbow.rotation.x = 0;
      if (brought) {
        // carried in front with both hands, then put down at the host's feet
        const down = clamp01((u - GIVE) / (PASS - GIVE));
        G.r.g.rotation.set(-0.9 + 0.3 * down, 0, -0.28); G.l.g.rotation.set(-0.9 + 0.3 * down, 0, 0.28);
        G.body.rotation.x = 0.45 * Math.sin(Math.PI * down);
        brought.visible = u < PASS;
        dropped.visible = u >= PASS;
        if (u >= PASS && !dropped.userData.placed) {
          // where it lies: in front of the guest, on the ground
          dropped.position.copy(stand).add(tmp.set(Math.sin(toHost), 0, Math.cos(toHost)).multiplyScalar(0.55));
          dropped.position.y = yFn(dropped.position.x, dropped.position.z) + DROP_Y[broughtKind];
          dropped.rotation.set(0, toHost, 0);
          dropped.userData.placed = true;
        }
        if (u > BACK) { G.r.g.rotation.set(0, 0, 0); G.l.g.rotation.set(0, 0, 0.1); handTo(G, wave(t, tmp2), ease(clamp01((u - BACK) / 0.07))); } // a wave goodbye
      } else if (u >= ARRIVE) {
        // reach out for it, then show it off (or wave, after a chat)
        const reach = clamp01((u - GIVE) / 0.06) * (1 - clamp01((u - PASS - 0.04) / 0.06));
        G.r.g.rotation.set(lerp(0, -1.25, reach), 0, 0);
        G.l.g.rotation.set(0, 0, 0);
        // (a bulky gift, the sheaf or a sack, is held out in front, not over the head: the sheaf went through it, owner
        // 2026-12-14)
        if (u > PASS + 0.04) {
          if (BULKY.has(givenKind)) G.r.g.rotation.set(-1.3, 0, 0);
          else handTo(G, given ? tmp2.fromArray(SHOW[givenKind] ?? [0.34, 1.66, 0.6]) : wave(t, tmp2), ease(clamp01((u - PASS - 0.04) / 0.1)));
        }
      } else { G.r.g.rotation.set(0, 0, 0); G.l.g.rotation.set(0, 0, 0); }
      // the host stops work, turns to the guest and hands it over
      const P = host.rig;
      for (const s of ['r', 'l']) { const e = P[s].elbow, b = bent[s]; if (b && e.rotation.x === b.x && e.rotation.y === b.y && e.rotation.z === b.z) e.rotation.copy(b.was); bent[s] = null; }
      if (bentTo !== null && P.r.elbow.rotation.x === bentTo) P.r.elbow.rotation.x = 0;
      bentTo = null;
      const h = clamp01((u - GIVE + 0.05) / 0.06) * (1 - clamp01((u - BACK) / 0.08));
      if (h > 0) {
        const local = host.group.worldToLocal(tmp.copy(stand));
        const turn = Math.atan2(local.x, local.z);
        P.root.rotation.y = lerp(P.root.rotation.y, turn, h);
        P.root.position.z = lerp(P.root.position.z, 0, h);
        P.body.rotation.x = lerp(P.body.rotation.x, 0, h);
        P.body.rotation.y = lerp(P.body.rotation.y, 0, h);
        P.r.g.position.x = 0.3;
        P.r.g.rotation.set(lerp(P.r.g.rotation.x, given ? -1.25 : -0.2, h), 0, lerp(P.r.g.rotation.z, given ? 0 : 0.3, h));
        if (!given && pair === 'visit') { handTo(P, wave(t, tmp2).setY(1.46 + 0.1 * Math.sin(t * 9)), h); bentTo = P.r.elbow.rotation.x; } // a greeting, the arm out in front, below the chin (higher it crossed the face, seen from the camera)
        // (day 73: the farmer's elbow stayed bent as on the hoe, and he gave the sheaf to his own face)
        if (given) for (const s of host.rests ? ['r'] : ['r', 'l']) { const e = P[s].elbow, was = e.rotation.clone(); e.rotation.set(was.x * (1 - h), was.y * (1 - h), was.z * (1 - h)); bent[s] = { was, x: e.rotation.x, y: e.rotation.y, z: e.rotation.z }; }
        if (!host.rests) P.l.g.rotation.set(lerp(P.l.g.rotation.x, host.tool ? -0.45 : -0.15, h), 0, lerp(P.l.g.rotation.z, 0.1, h));
        if (host.rests && given) P.r.g.rotation.x = lerp(P.r.g.rotation.x, 0.85, Math.sin(Math.PI * clamp01((u - GIVE + 0.05) / 0.12)) * (u < PASS ? 1 : 0));
      }
      // the tool goes to the other hand meanwhile (2026-12-24: it vanished and came back)
      if (host.tool) { const to = h < 0.5 ? P.r.hand : P.l.hand; if (host.tool.parent !== to && (host.tool.parent === P.r.hand || host.tool.parent === P.l.hand)) to.add(host.tool); else if (host.tool.parent !== to) host.tool.visible = h < 0.5; }
      // the executioner's axe hangs head down at his side meanwhile: it lay across the visitor
      // (the baker's peel, longer than the way between them, stands against the oven meanwhile: it went through the visitor)
      if (host.tool && hostJob === 'baker') { const away = host.tool.parent === P.l.hand; if (away && !leant) { leant = host.tool.clone(); leant.position.set(-0.62, 0.95, 1.78); leant.rotation.set(-0.2, 0, 0); host.group.add(leant); } host.tool.visible = !away; if (leant) leant.visible = away; }
      if (host.tool && LONG.has(hostJob)) { const low = host.tool.parent === P.l.hand; if (low !== !!host.tool.userData.low) { host.tool.rotation.x += low ? 1.15 : -1.15; host.tool.userData.low = low; } if (low) P.l.g.rotation.x = -0.05; }
      // owner 2026-12-04: a juggler who stops to greet catches what was in the air (the torches went on turning over in the
      // empty air): held together in the left hand, upright in front of the forearm, until the juggling starts again
      if (host.juggled?.length) {
        const held = h > 0.2;
        host.juggled.forEach((b, i) => {
          const to = held ? P.l.hand : b.home ?? host.group;
          if (b.parent !== to) { b.removeFromParent(); to.add(b); }
          if (held) { b.position.set(0.05 * (i - 1), b.userData.flame ? 0.12 : -0.08, b.userData.flame || b.home ? 0.12 : 0.06 + 0.04 * (i % 2)); b.rotation.set(0, 0, 0.12 * (i - 1)); }
        });
      }
      if (given) {
        // in the host's hand from the turn to the pass, then in the guest's hand
        const holder = u < PASS ? (h > 0.5 ? P.r.hand : null) : G.r.hand;
        if (given.parent !== holder) { given.removeFromParent(); if (holder) holder.add(given); }
        given.scale.setScalar(u < PASS ? Math.max(0.01, clamp01((h - 0.5) / 0.35)) : 1); // (it came out of nothing in one step)
        given.position.copy(own.p); given.quaternion.copy(own.q);
        const s = clamp01((u - PASS) / 0.08);
        if (holder === G.r.hand && s < 1) { // from hand to hand, not in one step
          P.root.updateWorldMatrix(true, true); G.root.updateWorldMatrix(true, true);
          mA.compose(own.p, own.q, ONE).premultiply(P.r.hand.matrixWorld).premultiply(G.r.hand.matrixWorld.clone().invert()).decompose(pA, qA, sA);
          given.position.lerp(pA, 1 - ease(s)); given.quaternion.slerp(qA, 1 - ease(s));
        }
      }
      G.root.updateMatrixWorld(true);
      labelPos2.copy(G.root.getWorldPosition(tmp)).setY(G.root.position.y + 2.15);
    },
  };
}
