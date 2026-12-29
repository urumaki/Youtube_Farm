// Villagers at work: a small animated scene per job (farmer hoeing, blacksmith at the anvil with
// sparks, woodcutter chopping...), placed in the villager's croft behind their house. Used for the
// shots of villagers named by commenters. Everything is a pure function of t, so frames are
// deterministic; strike times are exported for the sound effects.
import * as THREE from 'three';
import { horseModel } from './horse.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rand01 } from '../../sim/prng.js';
import { JOBS } from '../../sim/tiers.js';
import { cylGeo, boxGeo, gableGeo } from './kit.js';
import { sheep, boar, stag, rat, fish } from './beasts.js';
import { hen } from './fowl.js';
import { handFalcon } from './howto/raptor.js';
import { dress } from './outfits.js';
import { buildAct } from './acts.js';
import { reach } from './stories/masterpiece.js';
import { LADDERS, wearLevel, setPieces, setsIn, CAM_DIR } from './levels.js';

const ease = (x) => x * x * (3 - 2 * x);
const flat = (g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; };
const merged = (parts) => mergeGeometries(parts.map(flat));

/**
 * A person with arms on shoulder pivots so they can swing tools. Faces +z.
 * seated: hips at seat height (0.47), thighs forward and shins down to the floor (for benches).
 */
let rigCount = 0;
/** The person whose root is the key: for the checks of the arms (tests/helpers/armcheck.js). */
export const RIGS = new WeakMap();
export function rig(M, color, { seated = false, walk = false, ground = false } = {}) {
  const root = new THREE.Group();
  root.userData.person = true; // for the checks (tests/helpers/howtocheck.js)
  const body = new THREE.Group(); // bends at the hips
  body.position.y = ground ? 0.1 : seated ? 0.47 : 0.62;
  root.add(body);
  const tunic = M.people.clone();
  tunic.color.set(color);
  let walkLegs = null, legs2 = null;
  const add = (parent, geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
  if (ground) {
    // sitting on the ground, legs stretched out in front, feet up
    const legs = [];
    for (const x of [-0.1, 0.12]) {
      legs.push(cylGeo(0.08, 0.085, 0.62, 6).rotateX(Math.PI / 2).translate(x, 0.09, 0.3 + (x > 0 ? 0.04 : 0)));
      legs.push(boxGeo(0.13, 0.24, 0.08).translate(x, 0.13, 0.64 + (x > 0 ? 0.04 : 0)));
    }
    add(root, merged(legs), M.gear);
  } else if (seated) {
    const legs = [];
    for (const x of [-0.09, 0.09]) {
      legs.push(cylGeo(0.08, 0.085, 0.42, 6).rotateX(Math.PI / 2).translate(x, 0.47, 0.2)); // thigh on the seat
      legs.push(cylGeo(0.075, 0.08, 0.45, 6).translate(x, 0.24, 0.4)); // shin down to the floor
      legs.push(boxGeo(0.13, 0.08, 0.24).translate(x, 0.04, 0.45));
    }
    add(root, merged(legs), M.gear);
  } else if (walk) {
    // legs on hip pivots, for walking and running (story events)
    // (owner 2026-12-04: the walk looked stiff, each leg one straight stick): a knee halfway down (leg.userData.knee) and
    // an ankle (leg.userData.foot), bent by stride(); turning the leg group about x at the hip works as before
    walkLegs = [-0.09, 0.09].map((x) => {
      const g = new THREE.Group();
      g.position.set(x, 0.6, 0);
      root.add(g);
      add(g, cylGeo(0.08, 0.085, 0.31, 6).translate(0, -0.15, 0), M.gear);
      const knee = new THREE.Group();
      knee.position.y = -0.3;
      g.add(knee);
      add(knee, merged([new THREE.SphereGeometry(0.079, 8, 6), cylGeo(0.075, 0.08, 0.27, 6).translate(0, -0.13, 0)]), M.gear);
      const foot = new THREE.Group();
      foot.position.y = -0.26;
      knee.add(foot);
      add(foot, boxGeo(0.13, 0.08, 0.24).translate(0, 0, 0.04), M.gear);
      g.userData.knee = knee;
      g.userData.foot = foot;
      return g;
    });
  } else {
    // owner 2026-11-25: hip, knee and ankle joints, so the feet stay planted while the hips move (legIK)
    legs2 = [-0.09, 0.09].map((x) => {
      const hip = new THREE.Group();
      hip.position.set(x, 0.6, 0);
      root.add(hip);
      add(hip, merged([cylGeo(0.085, 0.08, 0.29, 6).translate(0, -0.135, 0)]), M.gear);
      const knee = new THREE.Group();
      knee.position.y = -0.27;
      hip.add(knee);
      add(knee, merged([new THREE.SphereGeometry(0.078, 8, 6), cylGeo(0.08, 0.075, 0.28, 6).translate(0, -0.135, 0)]), M.gear);
      const foot = new THREE.Group();
      foot.position.y = -0.27;
      knee.add(foot);
      add(foot, boxGeo(0.13, 0.08, 0.24).translate(0, -0.02, 0.04), M.gear);
      return { hip, knee, foot, x };
    });
  }
  add(body, merged([cylGeo(0.19, 0.33, 0.9, 12).translate(0, 0.36, 0),
    new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.25, 0.5, 0.85).translate(0, 0.8, 0),
    // owner 2026-12-19: a raised arm looked like a loose stick with a flat end: the shoulders reach out to the arms' joints
    ...[-1, 1].map((s) => new THREE.SphereGeometry(0.08, 10, 8).scale(1.6, 1, 1).translate(s * 0.2, 0.795, 0))]), tunic);
  add(body, cylGeo(0.235, 0.24, 0.07, 12).translate(0, 0.46, 0), M.gear); // the belt
  // the head piece is a group: the plain cap, or the hat of the job's outfit (outfits.js)
  const hat = new THREE.Group();
  body.add(hat);
  add(hat, merged([cylGeo(0.215, 0.2, 0.09, 12).translate(0, 1.17, 0), new THREE.ConeGeometry(0.2, 0.26, 12).translate(0, 1.34, 0)]), M.gear);
  const head = add(body, merged([new THREE.SphereGeometry(0.17, 12, 10).scale(1, 1.1, 1).translate(0, 1.04, 0), cylGeo(0.07, 0.08, 0.12, 8).translate(0, 0.88, 0)]), M.skin);
  const arm = (side) => {
    const g = new THREE.Group();
    g.position.set(side * 0.3, 0.8, 0);
    body.add(g);
    {
      // owner 2026-11-25: an elbow halfway down the arm; the hand hangs from the forearm
      add(g, merged([new THREE.SphereGeometry(0.083, 12, 10), cylGeo(0.078, 0.085, 0.33, 8).translate(0, -0.165, 0)]), tunic); // round at the shoulder
      const elbow = new THREE.Group();
      elbow.position.y = -0.32;
      g.add(elbow);
      add(elbow, new THREE.SphereGeometry(0.083, 8, 6), tunic);
      add(elbow, cylGeo(0.085, 0.095, 0.32, 8).translate(0, -0.16, 0), tunic);
      add(elbow, new THREE.SphereGeometry(0.06, 8, 6).translate(0, -0.34, 0), M.skin);
      const hand = new THREE.Group();
      hand.position.y = -0.34;
      elbow.add(hand);
      return { g, hand, elbow };
    }
  };
  const P = { root, body, r: arm(1), l: arm(-1), legs: walkLegs, tunic, hat, head, legs2 };
  if (walkLegs) { settleAfterStride(P); P.seed = (rigCount++ * 2.39996) % (Math.PI * 2); } // stride()'s idle, out of step
  RIGS.set(root, P);
  P.gait = null; // stride(): a person's own size and gait (stories/common.js castPerson)
  dress(P, color, M, { seated, ground });
  return P;
}

/**
 * The knee, ankle, elbow and hip sway that stride() (stories/common.js) adds, taken back when a scene poses the leg, the arm
 * or the person by hand afterwards (sitting, kneeling, raising an arm, standing still): many scenes set only the hip or the
 * shoulder, and a knee left folded from the last step would look broken. Checked when the matrices are made, each frame:
 * a joint still holding stride()'s value, under a hip or shoulder that no longer holds stride()'s, goes straight.
 */
function settleAfterStride(P) {
  const hook = (obj, fix) => {
    obj.updateMatrix = function () { fix(); THREE.Object3D.prototype.updateMatrix.call(this); };
  };
  const notStride = (g) => g.rotation.x !== g.userData.strideAt; // moved since stride() set it
  const posed = (g) => notStride(g) && g.rotation.x !== g.userData.poseAt; // ...and not by legPose() either
  const ours = (g) => g.rotation.x === g.userData.strideAt || g.rotation.x === g.userData.poseAt;
  for (const leg of P.legs) {
    const { knee, foot } = leg.userData;
    hook(knee, () => {
      if (!posed(leg)) return;
      if (ours(knee)) knee.rotation.x = 0;
      if (ours(foot)) foot.rotation.x = 0;
    });
  }
  for (const arm of [P.r, P.l]) {
    hook(arm.elbow, () => { if (notStride(arm.g) && arm.elbow.rotation.x === arm.elbow.userData.strideAt) arm.elbow.rotation.x = 0; });
  }
  hook(P.root, () => { if (notStride(P.legs[0]) && P.root.rotation.z === P.root.userData.strideAt) P.root.rotation.z = 0; });
  // the lean and the shoulders' turn stride() adds to the body: taken off again once the person stops walking
  hook(P.body, () => {
    const add = P.body.userData.strideAdd;
    if (!add || !notStride(P.legs[0])) return;
    if (P.body.rotation.x === add.atX) P.body.rotation.x -= add.x;
    if (P.body.rotation.y === add.atY) P.body.rotation.y -= add.y;
    P.body.userData.strideAdd = null;
  });
}

/**
 * Legs and arms swing; `ph` advances with the distance covered (strideLength), `amp` 0 = standing. Call after placing the
 * person (it adds the bob to root.position.y) and after posing the body (it adds a lean and a turn of the shoulders).
 * Owner 2026-12-04 ("can you improve how people walk?"): each leg reaches further forward than back, the knee folds as the
 * leg swings through and stays a little soft while it bears the weight, the foot rolls (heel down in front, toes off
 * behind), the hips bob twice a step and sway over the standing foot. Owner 2026-12-04, again ("now that there are more
 * joints"): each arm swings forward with the other side's leg (before, with its own side's, an amble), the shoulders turn
 * against the hips, the body leans into the walk; from amp 0.55 up the walk turns into a run (all of it by amp 0.85): the
 * knee driven up in front, the heel kicked up behind, both feet off the ground between steps, the elbows bent and pumping,
 * the body leaning forward.
 */
export function stride(P, ph, amp, { arms = true, ground = null } = {}) {
  const G = P.gait || NO_GAIT;
  // turning on the spot: a few short steps (owner 2026-12-04: they turned round on still feet)
  const turn = turnSteps(P);
  ph += turn.ph;
  amp = Math.max(amp, turn.amp);
  // a person's own gait: an old villager's shorter step, a taller one's longer; the phase still follows the ground covered
  const a = amp * G.step;
  if (amp > 1e-3) ph *= strideLength(amp) / (G.size * strideLength(a));
  amp = a;
  const s = Math.sin(ph), c = Math.cos(ph);
  const run = THREE.MathUtils.clamp((amp - 0.55) / 0.3, 0, 1);
  // standing (owner 2026-12-04): breathing, and the weight going slowly from foot to foot, the other knee easing
  const still = 1 - THREE.MathUtils.clamp(amp / 0.15, 0, 1), T = strideClock + (P.seed || 0) * 3;
  const shift = still * Math.sin(T * 0.5), breath = still * Math.sin(T * 1.8);
  // (each value is remembered: a scene that poses the joint by hand afterwards gets it straight again, settleAfterStride)
  const set = (o, v) => { o.rotation.x = v; o.userData.strideAt = o.rotation.x; o.userData.poseAt = undefined; };
  P.legs.forEach((leg, i) => {
    const p = i ? -1 : 1; // leg 0 goes back while sin(ph) > 0, leg 1 forward
    const ease = 0.16 * Math.max(0, (i ? 1 : -1) * shift); // the leg off the weight (the hips tip up on its side)
    // +x: the leg back; a longer reach forward (running, a shorter one: the thigh drives up with the knee bent instead)
    const hip = amp * p * s * (1 - 0.28 * run) - amp * 0.18 * (1 - run) - 0.1 * run - ease / 2;
    const swing = Math.max(0, -p * c); // the leg coming forward, off the ground
    const behind = Math.max(0, p * s), front = Math.max(0, -p * s);
    set(leg, hip);
    const knee = leg.userData.knee, foot = leg.userData.foot;
    const k = amp * (2.1 * swing * swing + (0.25 + 0.2 * run) * (1 - swing) + run * (2.2 * behind + 1.1 * front) * swing) + ease;
    if (knee) set(knee, k);
    // the foot stays near flat on the ground: it follows neither the thigh nor the shin (heel strike in front, toe-off
    // behind); running, it hangs from the shin while the leg swings through
    if (foot) set(foot, -(hip + (knee ? k : 0)) * (1 - 0.6 * run * swing) + amp * 0.35 * p * s * (1 - swing));
  });
  if (arms) {
    for (const [arm, p] of [[P.r, 1], [P.l, -1]]) {
      const fwd = amp * 0.9 * p * s * G.arm; // P.r (+x) forward with leg 0 (-x)
      arm.g.rotation.x = fwd - amp * 0.12 - 0.15 * run + 0.03 * breath * p;
      arm.g.userData.strideAt = arm.g.rotation.x;
      if (arm.elbow) {
        const reach = Math.max(0, -fwd / Math.max(amp * G.arm, 1e-6)); // 0 back .. 0.9 forward
        arm.elbow.rotation.x = THREE.MathUtils.lerp(-amp * (0.35 + 0.55 * reach), -1.3 - 0.3 * reach, run) - 0.12 * still;
        arm.elbow.userData.strideAt = arm.elbow.rotation.x;
      }
    }
  }
  // walking, up over the standing leg; running, up in the air between steps, down on the standing leg
  P.root.position.y += G.bob * ((1 - run) * amp * (0.09 * Math.abs(c) - 0.02) + run * amp * (0.05 * Math.abs(s) - 0.015));
  P.root.rotation.z = amp * 0.06 * s * (1 - 0.6 * run) + 0.03 * shift; // the hips sway over the standing foot
  P.root.userData.strideAt = P.root.rotation.z;
  if (ground) plantFeet(P, ground, set);
  // the lean and the shoulders' turn, added to the body's own pose (and the last frame's taken off, if the scene left it)
  const b = P.body, prev = b.userData.strideAdd;
  if (prev) { if (b.rotation.x === prev.atX) b.rotation.x -= prev.x; if (b.rotation.y === prev.atY) b.rotation.y -= prev.y; }
  const lx = 0.05 * amp * (1 - run) + 0.22 * run + G.stoop + 0.012 * breath, ly = 0.12 * amp * s * (1 - 0.5 * run);
  b.rotation.x += lx; b.rotation.y += ly;
  b.userData.strideAdd = { x: lx, y: ly, atX: b.rotation.x, atY: b.rotation.y };
}

const NO_GAIT = { size: 1, step: 1, arm: 1, bob: 1, stoop: 0 };
let strideClock = 0;
/** The render's time (main.js, each frame): stride() breathes and turns with it. */
export function setStrideClock(t) { strideClock = t; }

/**
 * The steps of a person turning on the spot, from how far root.rotation.y turned since the last frame: about two steps
 * for a quarter turn. Only between frames of one render (the clock moving on by less than 0.2 s); a jump (a cut, a still)
 * resets it.
 */
function turnSteps(P) {
  const st = (P.turn ||= { yaw: undefined, t: undefined, amp: 0, ph: 0 });
  const y = P.root.rotation.y, dt = strideClock - (st.t ?? -1);
  if (dt === 0) return st; // a second call in the same frame
  if (st.yaw !== undefined && dt > 0 && dt < 0.2) {
    let dy = Math.atan2(Math.sin(y - st.yaw), Math.cos(y - st.yaw));
    if (Math.abs(dy) / dt > 9) dy = 0; // a cut, not a turn
    st.ph += Math.abs(dy) * 4;
    st.amp += (THREE.MathUtils.clamp(Math.abs(dy) / dt / 2.5, 0, 1) * 0.28 - st.amp) * Math.min(1, dt * 8);
  } else st.amp = 0;
  st.yaw = y; st.t = strideClock;
  return st;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3();
/**
 * On sloping ground (`ground(x, z)`: the height there, world): the person down to the lower foot, the higher foot's knee
 * bent (owner 2026-12-04: one foot hung in the air, the other sank in). Only for someone standing on that ground.
 */
function plantFeet(P, ground, set) {
  _m.compose(P.root.position, _q.setFromEuler(P.root.rotation), P.root.scale);
  if (P.root.parent) _m.premultiply(P.root.parent.matrixWorld);
  _v.setFromMatrixPosition(_m);
  const h0 = ground(_v.x, _v.z);
  if (Math.abs(_v.y - h0) > 0.3) return;
  const h = P.legs.map((leg) => {
    const k = leg.userData.knee?.rotation.x || 0;
    _v.set(leg.position.x, 0, -0.3 * Math.sin(leg.rotation.x) - 0.3 * Math.sin(leg.rotation.x + k)).applyMatrix4(_m);
    return THREE.MathUtils.clamp(ground(_v.x, _v.z) - h0, -0.2, 0.2);
  });
  const base = Math.min(...h), sy = new THREE.Vector3().setFromMatrixScale(_m).y || 1;
  P.root.position.y += base / sy;
  P.legs.forEach((leg, i) => {
    const bend = 2 * Math.acos(Math.max(0.5, 1 - (h[i] - base) / (0.6 * sy)));
    if (!bend) return;
    set(leg, leg.rotation.x - bend / 2);
    if (leg.userData.knee) set(leg.userData.knee, leg.userData.knee.rotation.x + bend);
    if (leg.userData.foot) set(leg.userData.foot, leg.userData.foot.rotation.x - bend / 2);
  });
}

/** Ground covered by one stride() cycle (two steps) at `amp`, in metres: ph = distance / strideLength(amp) * 2 pi. */
export function strideLength(amp) {
  return 1.2 * (Math.sin(0.82 * amp) + Math.sin(1.18 * amp));
}

/**
 * Poses leg `i` of a walking rig by hand, knee and all (sitting, kneeling, crouching): `hip` and `knee` about x (+knee
 * folds the shin back), the foot flat on the ground unless `foot` (about x, from the shin) is given. The knee stays as set
 * until the leg is next posed or walks (settleAfterStride).
 */
export function legPose(P, i, hip, knee = 0, foot = -(hip + knee)) {
  const leg = P.legs?.[i];
  if (!leg) return;
  const set = (o, v) => { o.rotation.x = v; o.userData.poseAt = o.rotation.x; };
  set(leg, hip);
  if (leg.userData.knee) set(leg.userData.knee, knee);
  if (leg.userData.foot) set(leg.userData.foot, foot);
}

/** Bends a rig's head (and what is on it) forward by `a` about the neck: its geometry sits 1.04 m up the body's origin. */
export function nod(P, a) {
  for (const m of [P.head, P.hat]) { m.rotation.x = a; m.position.set(0, 1.04 * (1 - Math.cos(a)), -1.04 * Math.sin(a)); }
}


/**
 * Puts the legs of a standing rig (P.legs2) under its hips with the feet planted at `feet` ([[x, z], [x, z]], root frame):
 * the hip aims the leg at the ankle, the knee bends forward as much as the hips are lower than a straight leg, the foot stays flat.
 */
export function legIK(P, feet) {
  const A = 0.27, B = 0.27, bp = P.body.position, ry = P.body.rotation.y;
  // a foot out of reach (a long stride under hips pushed forward): the hips come down until both legs reach the ground
  let top = Infinity;
  P.legs2.forEach((L, i) => {
    const dx = feet[i][0] - (bp.x + L.x * Math.cos(ry)), dz = feet[i][1] - (bp.z - L.x * Math.sin(ry));
    top = Math.min(top, 0.06 + Math.sqrt(Math.max(0, (A + B - 2e-4) ** 2 - dx * dx - dz * dz)) + 0.02);
  });
  if (bp.y > top) bp.y = top;
  P.legs2.forEach((L, i) => {
    const hx = bp.x + L.x * Math.cos(ry), hy = bp.y - 0.02, hz = bp.z - L.x * Math.sin(ry);
    L.hip.position.set(hx, hy, hz);
    const dx = feet[i][0] - hx, dy = 0.06 - hy, dz = feet[i][1] - hz;
    // the leg bends in its own plane (hip pitch, knee), and that plane rolls sideways about the hip (order ZXY)
    const len = Math.hypot(dx, dy, dz), lc = Math.min(len, A + B - 1e-4), r = Math.hypot(dx, dy);
    const th = Math.atan2(-dz, r), phi = Math.atan2(dx, -dy);
    const al = Math.acos(THREE.MathUtils.clamp((A * A + lc * lc - B * B) / (2 * A * lc), -1, 1));
    const kn = Math.PI - Math.acos(THREE.MathUtils.clamp((A * A + B * B - lc * lc) / (2 * A * B), -1, 1));
    L.hip.rotation.set(th - al, 0, phi, 'ZXY');
    L.knee.rotation.x = kn;
    L.foot.rotation.set(-(th - al + kn), 0, -phi, 'XZY'); // flat on the ground again
  });
}

// a soft round dot, so particles are not drawn as squares (made once, in the browser only)
let dotTexture = null;
let horseCoat = null; // the stablehand's brown horse
let muleCoat = null; // the Explorer's mule
let parchmentMat = null; // the Explorer's chart
let riseGrass = null; // the Explorer's rise, the colour of the meadow round it
let mineDark = null, rockMat = null; // the miner's mine mouth and rough rock
let herbPurple = null; // the physician's lavender
let pageEdge = null, cabbageHeart = null; // (chopblock)
/** Pale rings of foam that turn with the paddle in a pot or a vat (props 'vat', 'cauldron'): swirl(add, colour, height)(t). */
const swirl = (add, color, y) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), r = [0.14, 0.24, 0.34].map((R, i) => { const o = add(new THREE.TorusGeometry(R, 0.012, 5, 30, 3.4 - 0.6 * i).rotateX(Math.PI / 2), m); o.position.set(-0.43, y, 1.79); o.userData.touch = true; return o; }); return (t) => r.forEach((o, i) => { o.rotation.y = -t * Math.PI + i * 1.9; }); };
let honeyMaterial = null; // the beekeeper's honey and combs
const honeyMat = () => (honeyMaterial ??= new THREE.MeshStandardMaterial({ color: '#e3a21a', roughness: 0.3, metalness: 0.05, emissive: '#3a2200' }));
let softTexture = null; // the same, fading from its middle out (steam)
export function roundDot(soft = false) {
  if (soft ? softTexture : dotTexture) return soft ? softTexture : dotTexture;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(soft ? 0.4 : 0.55, soft ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.9)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  if (soft) softTexture = tex; else dotTexture = tex;
  return tex;
}

export function particles(count, color, size, additive, soft = false) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const mat = new THREE.PointsMaterial({ color, size, map: roundDot(soft), sizeAttenuation: true, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: additive ? 1 : 0.85 });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

// ------------------------------------------------------------------ jobs
// period: seconds per stroke; hit: stroke fraction at the impact; raise/down: arm angles (rad, negative
// = forward/up); fx: particles at the impact; sound: sound effect per impact.
const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const JOB_SCENES = {
  farmer: { period: 1.35, hit: 0.7, raise: -2.0, down: -0.75, bend: 0.32, fx: 'dirt', sound: 'hoe', tool: 'hoe', props: 'field', both: true },
  peasant: { period: 1.5, hit: 0.7, raise: -2.2, down: -0.8, bend: 0.3, fx: 'dirt', sound: 'hoe', tool: 'spade', props: 'garden', both: true },
  blacksmith: { period: 0.8, hit: 0.72, raise: -2.6, down: -0.82, bend: 0.16, fx: 'sparks', sound: 'anvil', tool: 'hammer', props: 'anvil', left: -1.0 },
  // owner 2026-10-21: only the woodcutter's axe arm moves; the body and the other arm stay still
  woodcutter: { period: 1.45, hit: 0.72, raise: -2.8, down: -0.9, bend: 0, fx: 'chips', sound: 'chop', tool: 'axe', props: 'stump', left: -0.1, still: true },
  stonemason: { period: 0.55, hit: 0.75, raise: -1.75, down: -1.15, bend: 0.2, fx: 'dust', sound: 'chisel', tool: 'mallet', props: 'block', left: -1.05 },
  carpenter: { period: 0.6, hit: 0.75, raise: -1.9, down: -1.0, bend: 0.2, fx: 'chips', sound: 'chop', tool: 'hammer', props: 'bench', left: -0.9 },
  // the baker works inside the bakehouse (bakery.js), which builds the oven around the mouth; the peel is
  // highest when pushed into the oven and carries a loaf in
  baker: { period: 1.8, hit: 0.55, raise: -1.12, down: -1.05, slide: [-0.8, 0.5], bend: 0.1, fx: 'embers', sound: 'none', tool: 'peel', props: 'ovenmouth', frame: [0, 1.15], radius: 6.4, both: true, push: true, loaf: true },
  fisherman: { period: 2.6, hit: 0.5, raise: -2.2, down: -1.12, bend: 0.05, fx: 'splash', sound: 'none', tool: 'rod', props: 'pond', both: true },
  miller: { period: 1.5, hit: 0.6, raise: -1.6, down: -1.0, bend: 0.25, fx: 'dust', sound: 'none', tool: 'sack', props: 'sacks', both: true },
  guard: { period: 3.2, hit: 0.5, raise: -0.25, down: -0.25, bend: 0, fx: null, sound: 'none', tool: 'spear', props: 'post', left: -0.6, look: true },
  knight: { period: 3.2, hit: 0.5, raise: -0.25, down: -0.25, bend: 0, fx: null, sound: 'none', tool: 'sword', props: 'post', left: -0.6, look: true },
  // jobs asked for in the comments
  innkeeper: { period: 2.4, raise: -1.75, down: -0.45, bend: 0, sound: 'none', tool: 'tankard', props: 'tavern', smooth: true, left: -0.5 },
  // the town beggar (owner 2026-10-20): sitting against the back wall of his house, swigging from a
  // bottle; 'collapsed' is asleep on the ground, snoring; 'hat' stands by a crate raising a mug. `home`:
  // metres out from the house wall (not in the croft), `homeTurn`: yaw from facing the croft
  beggar: { period: 3.0, raise: -2.1, down: -0.6, bend: -0.2, sound: 'none', tool: 'bottle', props: 'slump', drink: true, left: -0.35, ground: true, home: 0.42, focusH: 0.75, labelH: 1.75, radius: 4.6 },
  // owner 2026-11-04: a prisoner waiting for the Dungeon (or for its cells to be dug) sulks against the back wall of his
  // house, arms on his knees; in the Dungeon he is seen in his cell (dungeon.js)
  prisoner: { period: 5.2, raise: -0.75, down: -0.55, bend: 0.1, sound: 'none', tool: null, props: 'none', smooth: true, ground: true, home: 0.42, focusH: 0.75, labelH: 1.75, radius: 4.6 },
  weirdo: { period: 1.1, raise: -2.6, down: -0.4, bend: 0, sound: 'none', tool: null, props: 'none', dance: true },
  jester: { period: 0.9, raise: -1.2, down: -0.8, bend: 0, sound: 'none', tool: null, props: 'none', juggle: true },
  fletcher: { period: 0.6, raise: -1.35, down: -1.05, bend: 0.22, sound: 'none', tool: null, props: 'fletch', smooth: true, left: -1.15 },
  // in-between goals: the town crier rings a hand bell by the notice board, the executioner (nobody gets
  // hurt in the kingdom) chops cabbages on the block
  crier: { period: 0.42, raise: -2.75, down: -2.2, bend: 0, sound: 'none', tool: 'handbell', props: 'notice', smooth: true, left: -1.3 },
  // owner 2026-10-23: up on the Crier's Stand (its own bell and notice board), half turned to the square
  'crier:stand': { period: 0.42, raise: -2.75, down: -2.2, bend: 0, sound: 'none', tool: 'handbell', props: 'none', smooth: true, left: -1.3, turn: 0.4, radius: 6.2, arc: [0.5, 0.2] },
  // owner 2026-10-23, more scenes away from the croft: the carpenter hauls a handcart of planks along (`haul`); the bard
  // plays the flute in the market square for a couple of listeners (`flute`); the jester juggles three burning torches
  // there (`torches`); the rat catcher chases rats in an alley between two houses; the chimney sweep sweeps a flue from a
  // fireplace inside a house (room.js); the cook ladles stew and holds out a bowl at a market stall, the butcher chops at
  // one under hanging hams; the hunter shoots at a boar or a stag at the edge of a field outside the walls, the arrow
  // hits and the animal goes down (owner 2026-12-16, viewers: "still missing at point-blank"; `once`: one shot per scene); the shepherd leans on the gate of
  // a sheep pen; the engineer checks the plan on a parchment in front of a building going up (`read`)
  'carpenter:cart': { period: 1.0, hit: 0.5, raise: 0.3, down: 0.3, bend: 0.18, sound: 'none', tool: null, props: 'none', haul: true, lamp: true, frame: [0, -4.05], turn: Math.PI / 2, radius: 8.8, arc: [0.3, 0.05] },
  'bard:square': { period: 0.6, hit: 0.5, raise: -1.3, down: -1.3, bend: -0.04, sound: 'none', tool: null, props: 'busk', flute: true, turn: 0.45, radius: 6.6, arc: [0.3, -0.1] },
  'jester:square': { period: 0.75, raise: -1.4, down: -0.7, bend: 0, sound: 'none', tool: null, props: 'busk', juggle: true, torches: true, turn: 0.45, radius: 6.6, labelH: 3.4 },
  'ratcatcher:alley': { period: 1.3, hit: 0.65, raise: -2.4, down: -0.6, bend: 0.35, fx: 'dirt', sound: 'hoe', tool: 'sack', props: 'alley', both: true, turn: Math.PI * 0.85, radius: 5.6 },
  'chimneysweep:house': { period: 1.2, hit: 0.5, raise: -2.75, down: -2.35, bend: 0, fx: 'soot', sound: 'none', tool: 'brush', props: 'hearth', push: true, left: -0.35 },
  'cook:stall': { period: 2.4, raise: -1.45, down: -0.55, bend: 0.08, fx: 'steam', sound: 'none', tool: 'bowl', props: 'dishes', smooth: true, left: -0.7, queue: 'customer', arc: [0.3, -0.12, 1.5], radius: 5.0 },
  'butcher:stall': { period: 1.3, hit: 0.72, raise: -1.95, down: -0.95, bend: 0.2, fx: null, sound: 'chop', tool: 'cleaver', props: 'meatstall', left: -0.9, queue: 'customer', arc: [0.25, -0.15, 1.0], radius: 5.1 },
  'hunter:boar': { period: 3.4, hit: 0.65, raise: -1.5, down: -1.5, bend: 0, fx: null, sound: 'none', tool: null, props: 'boar', archer: true, once: true, radius: 6.5, arc: [0.16, 0.04] },
  'hunter:stag': { period: 3.4, hit: 0.65, raise: -1.5, down: -1.5, bend: 0, fx: null, sound: 'none', tool: null, props: 'stag', archer: true, once: true, radius: 6.5, arc: [0.16, 0.04] },
  'shepherd:pen': { period: 3.2, hit: 0.5, raise: -0.25, down: -0.25, bend: 0, fx: null, sound: 'none', tool: 'crook', props: 'pen', left: -0.6, look: true, turn: 1.9, radius: 8 },
  'engineer:site': { period: 2.0, hit: 0.5, raise: -1.1, down: -1.1, bend: 0.15, sound: 'none', tool: null, props: 'none', read: true, turn: 2.0, radius: 7.4 },
  // owner 2026-10-22: the tailor sews at a table, the physician grinds a remedy, the tax collector counts coins
  tailor: { period: 0.9, raise: -1.55, down: -1.08, bend: 0.15, sound: 'none', tool: null, props: 'sewing', smooth: true, left: -1.05 },
  physician: { period: 1.3, raise: -1.15, down: -1.15, bend: 0.2, fx: 'dust', sound: 'none', tool: null, props: 'remedies', stir: true, left: -0.95 },
  // the University's scholars (owner 2026-10-22): writing in a book at a sloped desk
  scholar: { period: 1.8, raise: -1.3, down: -1.08, bend: 0.18, sound: 'none', tool: null, props: 'desk', smooth: true, left: -1.05, radius: 4.8 },
  taxcollector: { period: 0.75, raise: -1.3, down: -1.05, bend: 0.12, sound: 'none', tool: null, props: 'ledger', smooth: true, left: -1.1 },
  // goals added 2026-10-22: the potter at the wheel (the pot grows), the cobbler and the cooper hammering,
  // the beekeeper puffing smoke over the hives, the bell founder striking a new bell, the clockmaker at a
  // bench of turning gears
  potter: { period: 1.6, raise: -1.05, down: -0.9, bend: 0.3, sound: 'none', tool: null, props: 'wheel', smooth: true, both: true },
  cobbler: { period: 0.5, hit: 0.75, raise: -1.75, down: -1.0, bend: 0.25, fx: 'dust', sound: 'chisel', tool: 'hammer', props: 'last', left: -1.0 },
  cooper: { period: 0.75, hit: 0.72, raise: -2.3, down: -1.0, bend: 0.15, fx: 'chips', sound: 'chop', tool: 'mallet', props: 'barrel', left: -0.9 },
  beekeeper: { period: 2.0, hit: 0.5, raise: -1.4, down: -1.0, bend: 0.1, fx: 'steam', sound: 'none', tool: 'smoker', props: 'hives', smooth: true, left: -0.5, arc: [0.45, -0.3, 0.45] },
  bellfounder: { period: 1.6, hit: 0.72, raise: -2.2, down: -1.2, bend: 0.1, fx: null, sound: 'anvil', tool: 'mallet', props: 'bell', left: -0.4, radius: 6.9, arc: [0.05, -0.45] },
  clockmaker: { period: 1.1, raise: -1.3, down: -1.08, bend: 0.2, sound: 'none', tool: 'tongs', props: 'gears', smooth: true, left: -1.1 },
  // jobs only asked for in the comments: the rat catcher swings a sack at the rats (and misses), the chimney
  // sweep pushes a brush down a chimney (soot flies), the falconer's falcon flies off the glove and back,
  // the cook stirs a pot over the fire
  ratcatcher: { period: 1.3, hit: 0.65, raise: -2.4, down: -0.6, bend: 0.35, fx: 'dirt', sound: 'hoe', tool: 'sack', props: 'rats', both: true },
  chimneysweep: { period: 1.2, hit: 0.5, raise: -2.75, down: -2.35, bend: 0, fx: 'soot', sound: 'none', tool: 'brush', props: 'chimney', push: true, left: -0.35 },
  falconer: { period: 4.0, raise: -0.15, down: -0.15, bend: 0, sound: 'none', tool: null, props: 'falcon', smooth: true, left: -1.45, still: true },
  // owner 2026-10-23: in a meadow outside the walls, a wider shot, one flight of the falcon from the shot's start
  'falconer:meadow': { period: 3.4, hit: 0.5, raise: -0.15, down: -0.15, bend: 0, sound: 'none', tool: null, props: 'falcon', smooth: true, left: -1.45, still: true, once: true, focusH: 1.8, radius: 7.6 },
  cook: { period: 2.0, wrist: 0.3, stirA: 0.08, stirZ: 0.14, hit: 0.5, raise: -1.4, down: -1.4, bend: 0.15, fx: 'steam', sound: 'none', tool: 'paddle', props: 'cauldron', stir: true, both: true, arc: [0.5, 0.0] },
  executioner: { period: 1.6, hit: 0.72, raise: -2.6, down: -0.74, bend: 0.25, fx: 'leaves', sound: 'chop', tool: 'axe', props: 'chopblock', both: true, hood: true },
  // asked for in the comments of 2026-10-22 (owner 2026-10-23): the hunter practises with the bow on a straw
  // deer (no animal is hurt), the butcher chops a ham under a rack of sausages, the engineer hammers at a
  // model trebuchet that now and then throws a turnip, the shepherd leans on the crook watching the sheep
  // graze, the tanner scrapes a hide over the beam beside the soaking tub
  hunter: { period: 2.6, hit: 0.62, raise: -1.5, down: -1.5, bend: 0, fx: null, sound: 'straw', tool: null, props: 'deer', archer: true, arc: [0.04, -0.4] },
  butcher: { period: 1.3, hit: 0.72, raise: -2.5, down: -0.95, bend: 0.2, fx: null, sound: 'chop', tool: 'cleaver', props: 'butchery', left: -0.9 },
  engineer: { period: 0.7, hit: 0.75, raise: -1.9, down: -1.0, bend: 0.2, fx: 'chips', sound: 'chop', tool: 'mallet', props: 'trebuchet', left: -0.9 },
  shepherd: { period: 3.2, hit: 0.5, raise: -0.25, down: -0.25, bend: 0, fx: null, sound: 'none', tool: 'crook', props: 'flock', left: -0.6, look: true },
  tanner: { period: 1.1, hit: 0.5, raise: -1.25, down: -0.95, bend: 0.35, fx: null, sound: 'none', tool: null, props: 'hide', push: true, both: true },
  // asked for in the comments up to 2026-10-25 (owner 2026-10-25): the teacher points at a slate for two children on a bench,
  // the philosopher paces by a stone seat with his scrolls, gesturing; the barber shaves a customer on a stool; the astronomer
  // turns an armillary sphere beside a star chart; the stablehand brushes a horse; the royal adviser leans over a map
  teacher: { period: 2.4, raise: -2.2, down: -0.6, bend: 0, sound: 'none', tool: null, props: 'school', smooth: true, left: -0.4, turn: 0.9 },
  philosopher: { period: 3.2, raise: -2.0, down: -0.5, bend: -0.05, sound: 'none', tool: null, props: 'ponder', smooth: true, left: -1.0 },
  barber: { period: 1.4, raise: -1.45, down: -1.2, bend: 0.2, sound: 'none', tool: null, props: 'barberchair', stir: true, left: -1.1 },
  astronomer: { period: 3.0, raise: -1.55, down: -1.1, bend: 0.06, sound: 'none', tool: null, props: 'armillary', smooth: true, left: -0.9, arc: [0.5, 0.2] },
  stablehand: { period: 1.1, raise: -1.25, down: -1.0, bend: 0.1, sound: 'none', tool: null, props: 'stable', push: true, left: -0.3 },
  adviser: { period: 2.2, raise: -1.3, down: -1.08, bend: 0.25, sound: 'none', tool: null, props: 'mapdesk', smooth: true, left: -1.05 },
  // asked for in the comments of 2026-10-28 (owner 2026-10-29): the miner swings a pick at a rock face by a timbered mine mouth
  miner: { period: 1.6, hit: 0.72, raise: -2.8, down: -0.9, bend: 0.25, fx: 'dust', sound: 'chisel', tool: 'pick', props: 'rockface', both: true, arc: [0.4, 0.2], frame: [0, 1.4], radius: 7.4 },
  // owner 2026-11-13, by request: the messenger runs up to a door with a sealed letter, knocks, and hands it to the householder who opens; the street sweeper
  // sweeps leaves and straw into a heap with a broom; the Diplomat signs a treaty across a table from a foreign envoy,
  // then stands and shakes his hand, the two kingdoms' banners behind them
  messenger: { period: 3.0, raise: -1.3, down: -1.3, bend: 0, sound: 'none', tool: null, props: 'letterdoor', smooth: true, errand: true, frame: [0, 0.55], radius: 6.6, arc: [0.5, 0.25] },
  sweeper: { period: 1.5, hit: 0.5, raise: -0.8, down: -0.8, bend: 0.2, fx: 'dust', sound: 'none', tool: 'broom', props: 'litter', sweep: true, both: true },
  // owner 2026-11-15: the one Physicist rolls a bronze ball down a ramp past four bells (props 'ramp')
  physicist: { period: 4.0, raise: -1.2, down: -0.55, bend: 0.1, sound: 'none', tool: null, props: 'ramp', smooth: true, left: -0.45 },
  diplomat: { period: 5.2, raise: -1.3, down: -1.08, bend: 0.2, sound: 'none', tool: null, props: 'treaty', smooth: true, treaty: true, left: -1.05, radius: 6.6 },
  // owner 2026-11-14: the Judge reads the law at a desk in the croft (the scales of justice on it) and stamps the page with
  // his seal; the Bailiff drills with his mace at a post
  judge: { period: 2.4, hit: 0.5, raise: -1.55, down: -1.05, bend: 0.15, sound: 'none', tool: 'seal', props: 'lawdesk', left: -1.05 },
  bailiff: { period: 2.0, hit: 0.5, raise: -2.2, down: -0.6, bend: 0.05, sound: 'none', tool: 'mace', props: 'post', left: -0.6, look: true },
};
const DEFAULT_SCENE = { period: 2.4, hit: 0.5, raise: -2.6, down: -0.2, bend: 0, fx: null, sound: 'none', tool: null, props: 'market', wave: true };
// Other scenes of the same jobs, 'job:variant' (owner 2026-10-20: a job is not always shown the same way;
// VARIANTS in timeline.js picks one per villager and day). Motions: sweep = a sideways swing of the whole
// body (scythe, felling axe); stir = the hands go round in circles; archer = draw, loose, the arrow flies.
Object.assign(JOB_SCENES, {
  'farmer:sow': { period: 1.3, hit: 0.3, raise: -1.5, down: -0.35, bend: 0.05, fx: 'seeds', sound: 'none', tool: null, props: 'field', smooth: true, left: -0.55, pouch: true },
  'farmer:scythe': { period: 1.6, hit: 0.45, raise: -0.95, down: -0.95, bend: 0.25, fx: 'hay', sound: 'none', tool: 'scythe', props: 'wheat', sweep: true, both: true },
  'peasant:sow': { period: 1.3, hit: 0.3, raise: -1.5, down: -0.35, bend: 0.05, fx: 'seeds', sound: 'none', tool: null, props: 'garden', smooth: true, left: -0.55, pouch: true },
  'blacksmith:quench': { period: 2.2, hit: 0.55, raise: -1.3, down: -0.72, bend: 0.2, fx: 'steam', sound: 'none', tool: 'tongs', props: 'quench', smooth: true, left: -0.4 },
  'blacksmith:bellows': { period: 1.4, hit: 0.5, raise: -1.6, down: -0.8, bend: 0.15, fx: 'embers', sound: 'none', tool: null, props: 'bellows', smooth: true, both: true },
  'woodcutter:fell': { period: 1.5, hit: 0.7, raise: -2.7, down: -1.3, bend: 0, fx: 'chips', sound: 'chop', tool: 'axe', props: 'tree', left: -0.1, still: true },
  'stonemason:stack': { period: 2.4, hit: 0.5, raise: -1.45, down: -0.75, bend: 0.45, fx: 'dust', sound: 'none', tool: 'stone', props: 'wall', smooth: true, both: true },
  'carpenter:saw': { period: 0.7, hit: 0.5, raise: -1.2, down: -0.95, bend: 0.3, fx: 'sawdust', sound: 'none', tool: 'saw', props: 'trestle', push: true, left: -1.0 },
  'baker:knead': { period: 1.0, hit: 0.5, raise: -1.3, down: -1.0, bend: 0.3, fx: 'flour', sound: 'none', tool: null, props: 'dough', push: true, both: true },
  'fisherman:net': { period: 2.8, hit: 0.42, raise: -2.3, down: -0.8, bend: 0.15, fx: 'splash', sound: 'none', tool: 'net', props: 'pond', smooth: true, both: true, net: true },
  'miller:quern': { period: 1.2, hit: 0.5, raise: -1.1, down: -1.1, bend: 0.25, fx: 'flour', sound: 'none', tool: null, props: 'quern', stir: true, left: -0.9 },
  'fletcher:shoot': { period: 2.6, hit: 0.62, raise: -1.5, down: -1.5, bend: 0, fx: null, sound: 'straw', tool: null, props: 'butts', archer: true, turn: 2.87, arc: [0.24, 0.1], radius: 7 },
  // the bard plays the lute sitting on a stool by the house (stool and lute: props 'stool', cfg.lute)
  bard: { period: 0.5, raise: -0.8, down: -0.6, bend: -0.05, sound: 'none', tool: null, props: 'stool', lute: true, seated: true, focusH: 0.95, labelH: 2.0, turn: 0.35 },
  // the woodcutter loads logs from a pile onto a handcart (no longer picked, src/sim/scenes.js; old saves)
  'woodcutter:cart': { period: 2.3, hit: 0.5, raise: -1.45, down: -0.7, bend: 0.45, fx: null, sound: 'none', tool: 'logs', props: 'logcart', smooth: true, both: true, carry: true },
  'beggar:collapsed': { period: 3.8, raise: 0, down: 0, bend: 0, sound: 'none', tool: null, props: 'asleep', sleep: true, home: 2.4, homeTurn: Math.PI / 2, focusH: 0.45, labelH: 1.15, radius: 5.4, frame: [0, -1.6], arc: [0.35, 0.1, 1.6] },
  'beggar:hat': { period: 3.4, raise: -1.5, down: -0.35, bend: 0.28, sound: 'none', tool: 'tankard', props: 'begging', smooth: true, left: -0.15, sway: true },
  'innkeeper:barrel': { period: 2.6, hit: 0.4, raise: -1.15, down: -0.95, bend: 0.1, fx: 'ale', sound: 'none', tool: 'tankard', props: 'keg', smooth: true, left: -0.7 },
  'brewer:stir': { period: 2.0, wrist: 0.3, stirA: 0.08, stirZ: 0.14, hit: 0.5, raise: -1.4, down: -1.4, bend: 0.2, fx: 'hivesmoke', sound: 'none', tool: 'paddle', props: 'vat', stir: true, both: true, arc: [0.5, 0.0] },
  // owner 2026-10-23: at their own place, with people queueing in front of them (queue.js; `queue`): the tax collector at
  // the door of the Counting House with taxpayers holding their purses, the apothecary at the Apothecary's Shop with the
  // sick and the lame, the merchant behind a market stall weighing goods for a haggling customer
  'taxcollector:counting': { period: 0.75, raise: -1.3, down: -1.05, bend: 0.12, sound: 'none', tool: null, props: 'ledger', smooth: true, left: -1.1, queue: 'tax', arc: [0.8, 0.5], radius: 6.0 },
  apothecary: { period: 1.3, raise: -1.15, down: -1.15, bend: 0.2, fx: 'dust', sound: 'none', tool: null, props: 'remedies', stir: true, left: -0.95 },
  'apothecary:shop': { period: 1.3, raise: -1.15, down: -1.15, bend: 0.2, fx: 'dust', sound: 'none', tool: null, props: 'remedies', stir: true, left: -0.95, queue: 'sick', radius: 6.6 },
  'merchant:stall': { period: 2.2, raise: -1.35, down: -0.95, bend: 0.08, sound: 'none', tool: null, props: 'scales', smooth: true, left: -0.9, queue: 'customer', radius: 4.1, focusH: 1.36, arc: [0.3, -0.12, 1.45] },
  // owner 2026-10-25, a second scene for the jobs that had one: the tax collector goes door to door, his tally in hand,
  // a householder holding out a purse at the door; the merchant unloads sacks of goods from a cart onto a stack; the
  // physician at the Physician's Booth with a queue of the sick; the executioner sharpens his axe on a grindstone (sparks);
  // the jester juggles for two children; the crier reads a proclamation in the square to a small crowd; the priest (and the
  // bishop) blesses the fields with holy water, preaches in the square, or prays at a wayside cross by the house
  'taxcollector:rounds': { period: 2.0, raise: -1.1, down: -1.1, bend: 0.1, sound: 'none', tool: null, props: 'doorstep', read: true, smooth: true, turn: 1.1, radius: 6.4 },
  'merchant:cart': { period: 2.3, hit: 0.5, raise: -1.45, down: -0.7, bend: 0.45, fx: null, sound: 'none', tool: 'sack', props: 'goodscart', smooth: true, both: true, carry: true },
  'physician:booth': { period: 1.3, raise: -1.15, down: -1.15, bend: 0.2, fx: 'dust', sound: 'none', tool: null, props: 'remedies', stir: true, left: -0.95, queue: 'sick', radius: 6.6 },
  'executioner:grind': { period: 1.2, wrist: -0.8, flexAmp: 0.03, raise: -0.99, down: -0.95, bend: 0.03, fx: 'sparks', sound: 'none', tool: 'axe', props: 'grindstone', smooth: true, both: true, hood: true },
  'jester:kids': { period: 0.9, raise: -1.2, down: -0.8, bend: 0, sound: 'none', tool: null, props: 'kids', juggle: true, turn: 0.45, radius: 6.2 },
  'crier:proclaim': { period: 2.6, raise: -1.15, down: -1.15, bend: -0.05, sound: 'none', tool: null, props: 'crowd', read: true, smooth: true, turn: 0.45, radius: 6.8 },
  // owner 2026-10-29: the scholar lecturing at the front of a classroom of the University (room.js), pointing and gesturing
  'scholar:lecture': { period: 2.6, raise: -2.3, down: -0.7, bend: -0.05, sound: 'none', tool: null, props: 'none', smooth: true, left: -0.5, turn: 0.35 },
  // owner 2026-10-30: the librarian puts a book back on a tall shelf of the University's library (room.js), or before the
  // University stands, writes up the catalogue at a desk in the croft
  librarian: { period: 1.2, raise: -1.3, down: -1.08, bend: 0.18, sound: 'none', tool: null, props: 'desk', smooth: true, left: -1.05 },
  // owner 2026-11-01: the sailor coils a rope down on the quay, hand over hand, or hauls in a line round a bollard, leaning back
  sailor: { period: 1.5, raise: -1.25, down: -0.85, bend: 0.32, sound: 'none', tool: null, props: 'ropecoil', stir: true, both: true, radius: 6.2 },
  'sailor:haul': { period: 1.7, raise: -1.55, down: -0.75, bend: -0.22, sound: 'none', tool: null, props: 'bollard', push: true, both: true, radius: 6.2 },
  // owner 2026-11-08, a second scene for the jobs seen most with only one: the physician picks herbs in a herb bed by the
  // house, a basket of cut herbs beside him; the innkeeper (and the brewer) unloads kegs from a cart in front of the tavern
  // onto a stack by its door; the miner winds a bucket of ore up a shaft at a windlass in the Mine's yard
  'physician:herbs': { period: 2.2, raise: -1.2, down: -0.5, bend: 0.5, sound: 'none', tool: null, props: 'herbs', smooth: true, both: true },
  'innkeeper:delivery': { period: 2.4, hit: 0.5, raise: -1.45, down: -0.7, bend: 0.4, fx: null, sound: 'none', tool: 'keg', props: 'kegcart', smooth: true, both: true, carry: true },
  'miner:windlass': { period: 1.6, raise: -1.3, down: -1.3, bend: 0.1, sound: 'none', tool: null, props: 'windlass', stir: true, both: true },
  'librarian:library': { period: 3.0, raise: -2.7, down: -1.35, bend: -0.06, sound: 'none', tool: 'book', props: 'none', smooth: true, left: -0.55 },
  // owner 2026-12-14: the judge takes a book of laws down from the library's shelf (room.js)
  'judge:library': { period: 3.0, raise: -2.7, down: -1.35, bend: -0.06, sound: 'none', tool: 'book', props: 'none', smooth: true, left: -0.55 },
  priest: { period: 3.0, raise: -2.4, down: -0.5, bend: 0.05, sound: 'none', tool: null, props: 'shrine', smooth: true, left: -1.0 },
  'priest:bless': { period: 2.2, raise: -2.3, down: -0.9, bend: 0, fx: 'splash', sound: 'none', tool: null, props: 'none', smooth: true, left: -1.0, turn: 0.4 },
  'priest:preach': { period: 2.8, raise: -2.6, down: -0.8, bend: -0.05, sound: 'none', tool: null, props: 'crowd', smooth: true, left: -1.0, turn: 0.45, radius: 5.9, arc: [0.75, 0.45, 1.2] },
});
JOB_SCENES.warrior = JOB_SCENES.knight;
JOB_SCENES.cavalier = JOB_SCENES.knight;
// owner 2026-11-08: the scenes these jobs had alone, now one of two (scenes.js): the physician's table of remedies (before the
// Booth stands), the cook's stew pot over the fire, the engineer's model trebuchet, the miner at the rock face
JOB_SCENES['physician:remedies'] = JOB_SCENES.physician;
JOB_SCENES['cook:cauldron'] = JOB_SCENES.cook;
JOB_SCENES['engineer:trebuchet'] = JOB_SCENES.engineer;
JOB_SCENES['miner:face'] = JOB_SCENES.miner;
// owner 2026-11-13 (asked for as a horse trainer): the stablehand lunges a horse, trotting round him on a long line
// owner 2026-11-14: at the bench of the Hall of Justice (court.js): the Judge hears the case and stamps the record with his
// seal ('hearing'), or rises and raises his hand for the verdict ('verdict'); the Bailiff keeps the court's door, tapping
// his mace in his palm ('doorway')
JOB_SCENES['judge:hearing'] = { period: 2.6, hit: 0.5, raise: -1.5, down: -0.95, bend: 0.12, sound: 'none', tool: null, props: 'none' };
JOB_SCENES['judge:verdict'] = { period: 4.4, raise: -2.75, down: -0.45, bend: -0.05, sound: 'none', tool: null, props: 'none', smooth: true };
// owner 2026-12-14, the mercenary (by request): on watch by a merchant's loaded cart, hand on the sword, looking down the road
// ('escort', and his everyday scene); his sword on the grindstone ('grind'); the straw dummy is the guards' (drills.js)
JOB_SCENES.mercenary = { period: 3.2, hit: 0.5, raise: -0.25, down: -0.25, bend: 0, fx: null, sound: 'none', tool: 'sword', props: 'goodscart', left: -0.6, look: true };
JOB_SCENES['mercenary:escort'] = JOB_SCENES.mercenary;
JOB_SCENES['mercenary:grind'] = { ...JOB_SCENES['executioner:grind'], tool: 'sword', hood: false, wrist: 2.6 }; // the blade laid forward on the stone's top
// owner 2026-12-19, the Explorer (by request; src/sim/explore.js): draws the chart at a table, ties a pack on his mule, looks out from a rise
// with a hand over his eyes (the staff in the other). Nothing magic, no spyglass: the chart is a parchment with drawn lines
JOB_SCENES.explorer = { period: 1.4, raise: -1.3, down: -1.08, bend: 0.25, sound: 'none', tool: 'quill', props: 'chartdesk', smooth: true, left: -1.05, chart: true };
JOB_SCENES['explorer:chart'] = JOB_SCENES.explorer;
JOB_SCENES['explorer:mule'] = { period: 2.2, raise: -1.2, down: -1.0, bend: 0.3, sound: 'none', tool: null, props: 'muleload', smooth: true, pack: true, arc: [0.95, 0.55], radius: 5.7 };
JOB_SCENES['explorer:lookout'] = { period: 3.6, raise: -0.25, down: -0.25, bend: 0, sound: 'none', tool: 'staff', props: 'rise', smooth: true, lookout: true, focusH: 1.45, labelH: 2.85, radius: 5.0 };
JOB_SCENES['bailiff:doorway'] = { period: 1.6, raise: -1.4, down: -0.9, bend: 0, sound: 'none', tool: 'mace', props: 'none', smooth: true, turn: 0.3 };
JOB_SCENES['stablehand:lunge'] = { period: 6.0, raise: -1.35, down: -1.35, bend: 0, sound: 'none', tool: null, props: 'lunge', smooth: true, lunge: true, radius: 6.2 };
// at the Apiary (owner 2026-10-25): its own bench of skeps, so only the bees (main.js puts him at the bench's end)
JOB_SCENES['beekeeper:apiary'] = { ...JOB_SCENES.beekeeper, props: 'bees', fx: 'hivesmoke', raise: -1.02, down: -0.72, left: -0.35, frame: [0, 0.95], radius: 6.4 }; // (the smoker under the eaves: higher, the roof hid it)
// owner 2026-11-17: at the Mine (main.js), the miner and a mate push a cart of ore out of the adit along the plank way, tip it
// onto the ore pile beside it (a thud and dust) and pull it back into the dark (cfg.adit); the scene starts as the shot does
JOB_SCENES['miner:adit'] = { period: 4.2, hit: 0.46, raise: -1.4, down: -1.4, bend: 0.3, fx: 'dust', sound: 'hoe', tool: null, props: 'adit', smooth: true, once: true, adit: true, frame: [0.3, 0.45], radius: 7.4 };
// owner 2026-11-17, the beehives (in the croft, with skeps of its own): the beekeeper cuts a comb from an open skep and lays it in
// the honey tub (from 2026-12-27 ACT 'honey': he lifts it out, the honey runs); or a jester after the honey ends up with the skep on his own head, the
// bees round him (ACT 'swarm')
// owner 2026-11-15: a guard who asked to be an archer shoots at a target in the croft (scenes.js BOW_VARIANTS)
JOB_SCENES['guard:shoot'] = JOB_SCENES['fletcher:shoot'];
// owner 2026-12-24, after the critic's scores (docs/scene-scores.md): the scenes told by hand, acts.js. `rest: false`: no pause of the
// clock, the act has its own; the sounds follow `hit` as before
const ACT = (act, o) => ({ act, props: 'none', tool: null, fx: null, raise: -1, down: -1, bend: 0, smooth: true, left: -0.5, rest: false, sound: 'none', period: 2, hit: 0.5, ...o });
Object.assign(JOB_SCENES, {
  // 2026-12-25, after the critic's second round
  teacher: ACT('lesson', { period: 5, radius: 6.0, turn: 0.2 }),
  'miner:windlass': ACT('wind', { period: 1.6, radius: 5.8 }),
  'miller:quern': ACT('quern', { period: 1.3, radius: 5.0 }),
  physician: ACT('remedy', { period: 3.6, radius: 5.8, actOpts: { patient: true } }),
  'physician:remedies': ACT('remedy', { period: 3.6, radius: 5.8, actOpts: { patient: true } }),
  'physician:booth': ACT('remedy', { period: 2.9, radius: 5.9, lamp: true, actOpts: { patient: true } }), // (one patient in the clear: the queue stood behind the stall)
  weirdo: ACT('henDance', { period: 1.0, radius: 5.4 }),
  'beekeeper:honey': ACT('honey', { period: 4, radius: 5.4, arc: [0.55, 0.15] }),
  'peasant:sow': ACT('sow', { period: 1.45, radius: 5.9 }),
  'farmer:sow': ACT('sow', { period: 1.45, radius: 6.0, actOpts: { field: true } }),
  'beggar:collapsed': ACT('sleepOff', { home: 2.4, homeTurn: Math.PI / 2, labelH: 1.9, radius: 5.8, arc: [0.12, -0.2, 1.9] }),
  'innkeeper:tavern': ACT('pull', { period: 4.4, radius: 6, arc: [0.35, 0.15] }),
  'innkeeper:barrel': ACT('mugs', { period: 3.6, radius: 6.0, arc: [0.35, 0.05] }),
  'brewer:barrel': ACT('pull', { period: 3.3, radius: 5.7, arc: [0.3, -0.05] }),
  'guard:shoot': ACT('shoot', { period: 2.8, hit: 0.68, sound: 'straw', radius: 8, arc: [0.62, 0.4] }),
  'fletcher:shoot': ACT('shoot', { period: 2.8, hit: 0.68, sound: 'straw', radius: 7.6, arc: [0.85, 0.72] }),
  'jester:square': ACT('juggle', { period: 1.7, radius: 5.6, labelH: 3.1, turn: -0.75 }),
  'executioner:chop': ACT('split', { hood: true, lamp: true, period: 2, hit: 0.5, sound: 'chop', radius: 6, arc: [0.35, 0.1] }),
  'falconer:meadow': ACT('flight', { period: 4.4, radius: 6.6, labelH: 3.0, lamp: true }),
  'librarian:library': ACT('shelve', { period: 3.2, radius: 5.5 }),
  'judge:library': ACT('shelve', { period: 4, arc: [0.95, 0.55], actOpts: { out: true } }),
  'explorer:lookout': ACT('spy', { period: 3.4, radius: 5.8, labelH: 2.85 }),
  shepherd: ACT('stubborn', { period: 3.4, radius: 6 }),
  'explorer:mule': ACT('mule', { period: 3.3, radius: 6.7, arc: [0.35, 0.0] }),
  'priest:preach': ACT('preach', { period: 4, radius: 7.2, turn: 1.05, arc: [0.5, 0.1] }),
  'miller:sacks': ACT('stack', { period: 2.6, hit: 0.5, sound: 'hoe', radius: 7.2 }),
  cooper: ACT('hoop', { lamp: true, period: 0.85, hit: 0.6, sound: 'chop', radius: 5.3, arc: [0.5, 0.3] }),
  apothecary: ACT('remedy', { period: 3.6, radius: 5.8, actOpts: { patient: true } }),
  'apothecary:shop': ACT('remedy', { period: 3.6, radius: 6.0, queue: 'sick', lamp: true }),
  barber: ACT('barber', { period: 1.6, radius: 5.2, arc: [0.5, 0.05] }),
  // 2026-12-27, the critic's look at every scene and at what the narrator says over it
  carpenter: ACT('nails', { period: 0.85, hit: 0.5, sound: 'chop', radius: 5.2, arc: [0.45, 0.0] }),
  'carpenter:bench': ACT('nails', { period: 0.85, hit: 0.5, sound: 'chop', radius: 4.9, arc: [0.45, 0.0] }),
  'stonemason:block': ACT('mason', { period: 0.62, hit: 0.55, sound: 'chisel', radius: 5.2, arc: [0.45, 0.05] }),
  'woodcutter:fell': ACT('timber', { period: 0.85, hit: 0.55, sound: 'chop', radius: 7.9, arc: [0.35, 0.05], walk: true }),
  'woodcutter:chop': ACT('split', { period: 1.7, hit: 0.5, sound: 'chop', radius: 5.8, actOpts: { log: true } }),
  woodcutter: ACT('split', { period: 1.7, hit: 0.5, sound: 'chop', radius: 5.8, actOpts: { log: true } }),
  'butcher:stall': ACT('dogchop', { period: 3.3, hit: 0.26, sound: 'chop', radius: 4.2, arc: [0.5, 0.35, 0.9] }),
  'beekeeper:smoke': ACT('smoker', { period: 3, radius: 5.8, arc: [0.4, 0.05] }),
  'merchant:cart': ACT('loadcart', { period: 0.72, radius: 7.0, arc: [0.4, 0.05] }),
  'jester:kids': ACT('juggle', { period: 1.7, radius: 6.0, labelH: 3.1, arc: [0.35, 0.0], actOpts: { kids: true } }),
  'crier:proclaim': ACT('proclaim', { radius: 6.4, labelH: 2.9, turn: 0.45, arc: [0.4, 0.05] }),
  'beggar:hat': ACT('alms', { seated: true, radius: 6.0, arc: [0.4, 0.0], labelH: 2.1 }),
  'innkeeper:delivery': ACT('dodge', { period: 1.35, hit: 0.5, sound: 'hoe', walk: true, radius: 6.3, arc: [0.3, -0.05] }),
  'brewer:delivery': ACT('dodge', { period: 1.35, hit: 0.5, sound: 'hoe', walk: true, radius: 7.3, arc: [0.3, -0.05] }),
  'cook:stall': ACT('hotsoup', { radius: 5.0, arc: [0.5, 0.35, 0.55] }),
  // 2026-12-27, the second half of that day's round (acts2.js)
  'physician:herbs': ACT('goatherbs', { period: 1.9, radius: 6.3, arc: [0.3, -0.05] }),
  'taxcollector:rounds': ACT('moth', { radius: 5.6, arc: [0.4, 0.05], turn: 1.1 }),
  fletcher: ACT('sneeze', { radius: 5.2, arc: [0.45, 0.1] }),
  'sweeper:street': ACT('leafdog', { radius: 6.0, arc: [0.35, 0.05] }),
  explorer: ACT('chart', { period: 5, radius: 5.2 }),
  'explorer:chart': ACT('chart', { period: 5, radius: 5.2 }),
  physicist: ACT('roll', { radius: 6.4, arc: [0.35, 0.05] }),
  'physicist:ramp': ACT('roll', { radius: 6.5, arc: [0.35, 0.05] }),
  'stablehand:lunge': ACT('hatsteal', { radius: 6.5, arc: [0.3, 0.0], labelH: 2.6 }),
  'taxcollector:counting': ACT('tower', { queue: 'tax', stay: true, arc: [0.6, 0.3], radius: 5.0, shopYaw: 0 }),
  'farmer:hoe': ACT('mole', { period: 1.35, hit: 0.5, sound: 'hoe', radius: 6.2, arc: [0.4, 0.0] }),
  'hunter:boar': ACT('shoot', { period: 3.0, radius: 5.5, arc: [0.4, 0.2], actOpts: { prey: 'boar' } }),
  'hunter:stag': ACT('shoot', { period: 3.0, radius: 7.2, arc: [0.55, 0.3], actOpts: { prey: 'stag' } }),
  'baker:knead': ACT('dough', { radius: 5.4, arc: [0.2, -0.1] }),
  cobbler: ACT('cobbler', { period: 0.8, hit: 0.6, sound: 'chisel', radius: 4.9 }),
  tailor: ACT('tailor', { period: 1.7, radius: 5.6 }),
  'fletcher:fletch': ACT('sneeze', { radius: 5.2, arc: [0.45, 0.1] }),
  clockmaker: ACT('clock', { period: 3.8, radius: 6.0, focusH: 1.2, frame: [0, 0.85] }),
  adviser: ACT('advise', { period: 3.4, radius: 5.6, arc: [0.45, 0.12] }),
  diplomat: ACT('treaty', { period: 3.4, radius: 5.8, arc: [0.4, 0.22] }),
  'woodcutter:cart': ACT('loadlogs', { walk: true, period: 1.7, hit: 0.7, sound: 'chop', radius: 7.0 }),
  philosopher: ACT('philosopher', { period: 3.8, radius: 6.0, frame: [0, 1.6], arc: [0.3, 0.16] }),
  'peasant:spade': ACT('dig', { period: 2.4, hit: 0.24, sound: 'hoe', fx: 'dirt', radius: 6, frame: [0, 0.75] }),
  'farmer:scythe': ACT('scythe', { period: 1.7, radius: 6.4, walk: true, frame: [0, 0.95] }),
  'executioner:grind': ACT('grind', { hood: true, lamp: true, radius: 5.7, arc: [0.0, -0.35], frame: [0, 0.6], faceBy: -1.3 }),
  'mercenary:grind': ACT('grind', { actOpts: { blade: 'sword' }, radius: 6.0, frame: [0, 0.75] }),
  'stablehand:stable': ACT('brush', { period: 1.8, radius: 6.6, frame: [0.2, 0.8] }),
  'shepherd:pen': ACT('fence', { period: 3, radius: 7.2, frame: [0, 1.15], turn: 1.1 }),
  'priest:bless': ACT('bless', { period: 2, radius: 6.4, frame: [0, 0.8], turn: 0.95 }),
  'priest:shrine': ACT('candles', { radius: 4.8, frame: [0, 0.6], turn: -1.7, arc: [-0.45, -0.15] }),
  'sailor:coil': ACT('laycoil', { period: 0.95, radius: 5.4, frame: [0, 0.6], arc: [0.3, -0.05] }),
  'sailor:haul': ACT('hoist', { period: 1.7, radius: 7, focusH: 1.45, frame: [0, 0.8] }),
  tanner: ACT('scrape', { period: 1.7, radius: 6, frame: [0, 0.85] }),
  ratcatcher: ACT('trap', { radius: 5.8, frame: [0, 0.65] }),
  'ratcatcher:alley': ACT('trap', { radius: 3.7, turn: -0.12, lamp: true }),
  engineer: ACT('model', { period: 3.6, hit: 0.2, sound: 'chop', radius: 5.6, frame: [0, 0.8], lamp: true }),
  'engineer:trebuchet': ACT('model', { period: 3.6, hit: 0.2, sound: 'chop', radius: 5.9, frame: [0, 1.15], lamp: true }), // (its scene of before still stood here)
  'chimneysweep:house': ACT('flue', { period: 1.7, lamp: true, radius: 5.0 }),
  'judge:study': ACT('seal', { period: 1.3, hit: 0.44, sound: 'chop', radius: 4.9, arc: [0.35, 0.05, 1.75] }),
  'merchant:stall': ACT('toss', { period: 1.5, radius: 5.6, arc: [0.74, 0.58, 0.55] }),
  potter: ACT('wheel', { radius: 5.4, arc: [0.5, 0.1] }),
  'blacksmith:quench': ACT('quench', { radius: 5.8, arc: [0.45, 0.05] }),
  'engineer:site': ACT('plan', { period: 2.6, radius: 5.4, turn: 1.1 }),
  'mercenary:escort': ACT('escort', { walk: true, radius: 9.6, arc: [0.75, 0.55] }),
  'beekeeper:swarm': ACT('swarm', { period: 3.8, radius: 7.4, arc: [0.12, -0.05, 1.0] }),
  mercenary: ACT('escort', { walk: true, radius: 9.2 }),
  'bard:square': ACT('jig', { walk: true, radius: 7.3, arc: [0.4, 0.1], turn: 0.45 }),
  'bailiff:doorway': ACT('usher', { radius: 6.3, turn: 1.1, arc: [-0.12, -0.2] }),
  bailiff: ACT('recruits', { period: 2.8, radius: 8.4, arc: [0.75, 0.55, 0.8] }),
  'blacksmith:bellows': ACT('bellows', { period: 1.7, radius: 7, frame: [0, 0.95], arc: [0.45, 0.12] }),
  'carpenter:saw': ACT('saw', { period: 0.8, radius: 5.0, shopYaw: -1.0, arc: [0.5, 0.2] }), // (from his right side: the hand and the saw were behind him)
});
// the plain scene of a trade is its told one (the old crier had a scroll floating at his hip, the falcon was out of the picture: the critic, 2026-12-28)
for (const [k, v] of [['crier', 'proclaim'], ['beekeeper', 'smoke'], ['falconer', 'meadow'], ['priest', 'bless']]) JOB_SCENES[k] = JOB_SCENES[`${k}:${v}`];
for (const [from, to] of [['toolsmith', 'blacksmith'], ['brewer', 'innkeeper'], ['bishop', 'priest']]) {
  for (const k of Object.keys(JOB_SCENES)) if (k === to || k.startsWith(to + ':')) JOB_SCENES[from + k.slice(to.length)] ??= JOB_SCENES[k];
}

/** The scene settings of a job, or of one of its variants. */
export const sceneOf = (job, variant) => JOB_SCENES[`${job}:${variant}`] || JOB_SCENES[job] || DEFAULT_SCENE;

// Striking tools are held like real ones: the handle leaves the fist at an angle (beta, from the
// arm's line toward the back of the hand) and the head/blade faces -z of the hand, which is the
// direction the hand moves on the down-swing. `tip` marks the striking face for calibration.
function striker(g, M, { beta, len, back = 0.06, head }) {
  const h = new THREE.Vector3(0, -Math.cos(beta), Math.sin(beta)); // handle direction
  const p = new THREE.Vector3(0, -Math.sin(beta), -Math.cos(beta)); // toward the striking face
  const along = (geo, dir) => geo.rotateX(Math.atan2(dir.z, dir.y));
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); };
  const total = len + back;
  add(along(cylGeo(0.024, 0.026, total, 6), h).translate(...h.clone().multiplyScalar(len / 2 - back / 2).toArray()), M.woodDark);
  const end = h.clone().multiplyScalar(len);
  const tipOff = head(add, along, h, p, end);
  const tip = new THREE.Object3D();
  tip.position.copy(end).addScaledVector(p, tipOff);
  g.add(tip);
  g.userData.tip = tip;
}

// owner 2026-12-24 (the critic: tools and benches read as black lines against the dark houses): what is worked with is of lighter
// wood and brighter iron than the buildings; one set of materials for each town
const LIT = new WeakMap();
export function propMats(M) {
  if (M.lit) return M;
  if (!LIT.has(M)) {
    const tint = (m, color, o = {}) => { const c = m.clone(); c.color.set(color); return Object.assign(c, o); };
    LIT.set(M, { ...M, lit: true, wood: tint(M.wood, '#e0b98c'), woodDark: tint(M.woodDark, '#b58f6b'), iron: tint(M.iron, '#7f8a93', { metalness: 0.55, roughness: 0.4 }) });
  }
  return LIT.get(M);
}

export function toolGeo(kind, town) {
  const M = propMats(town);
  const wood = M.woodDark, iron = M.iron;
  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); };
  if (kind === 'hammer' || kind === 'mallet') {
    striker(g, M, { beta: 0.55, len: 0.4, head: (put, along, h, p, end) => {
      const geo = kind === 'hammer' ? along(boxGeo(0.085, 0.24, 0.085), p) : along(cylGeo(0.075, 0.075, 0.2, 10), p);
      put(geo.translate(...end.toArray()), kind === 'hammer' ? iron : M.wood);
      return 0.11;
    } });
  } else if (kind === 'axe') {
    striker(g, M, { beta: 0.3, len: 0.85, back: 0.1, head: (put, along, h, p, end) => {
      // the blade sticks out on the striking side, flat in the swing plane
      put(along(boxGeo(0.03, 0.24, 0.2), p).translate(...end.clone().addScaledVector(p, 0.12).toArray()), iron);
      put(along(boxGeo(0.06, 0.08, 0.1), p).translate(...end.clone().addScaledVector(p, -0.03).toArray()), iron);
      return 0.24;
    } });
  } else if (kind === 'pick') {
    striker(g, M, { beta: 0.3, len: 0.85, back: 0.1, head: (put, along, h, p, end) => {
      // an iron head across the handle: the point on the striking side, a shorter one behind
      put(along(new THREE.ConeGeometry(0.035, 0.3, 6), p).translate(...end.clone().addScaledVector(p, 0.15).toArray()), iron);
      put(along(new THREE.ConeGeometry(0.035, 0.22, 6).rotateX(Math.PI), p).translate(...end.clone().addScaledVector(p, -0.11).toArray()), iron);
      put(along(boxGeo(0.06, 0.08, 0.07), p).translate(...end.toArray()), iron);
      return 0.3;
    } });
  } else if (kind === 'hoe') {
    striker(g, M, { beta: 0.35, len: 1.25, back: 0.25, head: (put, along, h, p, end) => {
      put(along(boxGeo(0.24, 0.22, 0.03), p).translate(...end.clone().addScaledVector(p, 0.11).toArray()), iron);
      return 0.22;
    } });
  } else if (kind === 'spade') {
    striker(g, M, { beta: 0.2, len: 1.1, back: 0.25, head: (put, along, h, p, end) => {
      put(along(boxGeo(0.22, 0.3, 0.03), h).translate(...end.clone().addScaledVector(h, 0.15).toArray()), iron);
      return 0;
    } });
  } else if (kind === 'peel') {
    // a long handle held level in front of the waist (tilted up from the arm), the flat blade in line with
    // it, face up, with a loaf on it
    const p = new THREE.Group();
    p.rotation.x = -0.6;
    g.add(p);
    const put = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; p.add(m); return m; };
    put(cylGeo(0.02, 0.02, 1.5, 6).translate(0, -0.6, 0), wood);
    put(boxGeo(0.34, 0.4, 0.02).translate(0, -1.5, 0), M.wood);
    g.userData.axis = new THREE.Vector3(0, -Math.cos(0.6), Math.sin(0.6)); // along the handle, toward the blade
    const end = new THREE.Object3D(); end.position.set(0, -1.7, 0); p.add(end); g.userData.end = end; // the blade's far edge (clipcheck.js)
    g.userData.loaf = put(new THREE.SphereGeometry(0.15, 12, 9).scale(1.1, 1.35, 0.7).translate(0, -1.46, 0.1), M.hay);
  } else if (kind === 'rod') {
    add(cylGeo(0.012, 0.025, 2.6, 6).translate(0, -1.2, 0), wood);
  } else if (kind === 'spear') {
    g.userData.spear = true; // (a guard's level 1, the pennant, goes on this spear: levels.js)
    add(cylGeo(0.025, 0.025, 2.3, 6).translate(0, 0.5, 0.05), wood);
    add(new THREE.ConeGeometry(0.05, 0.25, 6).translate(0, 1.75, 0.05), iron);
  } else if (kind === 'sword') {
    add(boxGeo(0.05, 0.9, 0.015).translate(0, 0.45, 0.1), iron);
    add(boxGeo(0.2, 0.04, 0.04).translate(0, 0, 0.1), M.gold);
  } else if (kind === 'quill') { // the Explorer's pen: the shaft from the fist, the nib forward and down onto the parchment, the feather up behind
    add(cylGeo(0.008, 0.012, 0.223, 5).rotateX(0.343).translate(0, -0.055, -0.0175), M.clothIvory);
    add(new THREE.SphereGeometry(0.03, 6, 5).scale(0.5, 3.2, 0.9).rotateX(0.343).translate(0, 0.135, 0.051), M.clothIvory); // the feather
    add(new THREE.ConeGeometry(0.01, 0.05, 5).rotateX(0.343 + Math.PI).translate(0, -0.1835, -0.0635), M.iron); // the nib
  } else if (kind === 'staff') { // a walking staff with an iron ferrule, as tall as he is; the fist a third of the way up
    add(cylGeo(0.026, 0.03, 1.95, 7).translate(0, 0.05, 0.02), M.wood);
    add(cylGeo(0.034, 0.034, 0.07, 7).translate(0, -0.9, 0.02), M.iron);
    add(cylGeo(0.036, 0.036, 0.05, 7).translate(0, 0.0, 0.02), M.woodDark); // a leather grip
  } else if (kind === 'tankard') {
    add(cylGeo(0.095, 0.09, 0.24, 12).translate(0, -0.02, 0.12), M.wood);
    add(cylGeo(0.098, 0.098, 0.035, 12).translate(0, 0.115, 0.12), M.clothIvory); // foam
    add(new THREE.TorusGeometry(0.06, 0.015, 5, 10).rotateY(Math.PI / 2).translate(0, 0, 0.23), M.woodDark); // handle
  } else if (kind === 'bowl') { // a wooden bowl of stew held out flat
    add(cylGeo(0.13, 0.08, 0.08, 12).translate(0, -0.02, 0.14), M.wood);
    add(cylGeo(0.115, 0.115, 0.01, 12).translate(0, 0.02, 0.14), M.clay);
  } else if (kind === 'bucket') {
    add(cylGeo(0.16, 0.12, 0.26, 10).translate(0, -0.2, 0.1), M.wood);
    add(new THREE.TorusGeometry(0.13, 0.012, 4, 10, Math.PI).translate(0, -0.08, 0.1), M.iron);
  } else if (kind === 'bottle') {
    // held so that at the top of a swig (the beggar's arm at -2.1, -0.4) the neck is at the mouth
    const b = new THREE.Group();
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.48, 0.86, 0.19).normalize()); g.userData.bottle = b; b.userData.rest = b.quaternion.clone();
    g.add(b);
    for (const geo of [cylGeo(0.06, 0.065, 0.24, 10).translate(0, 0.1, 0), cylGeo(0.022, 0.05, 0.15, 8).translate(0, 0.29, 0)]) b.add(Object.assign(new THREE.Mesh(geo, M.greens), { castShadow: true }));
  } else if (kind === 'handbell') {
    add(cylGeo(0.025, 0.03, 0.2, 8).translate(0, 0.02, 0.06), wood);
    add(cylGeo(0.05, 0.13, 0.17, 12).translate(0, -0.15, 0.06), M.gold);
  } else if (kind === 'sack') {
    // pale cloth with a tied neck (the critic, 2026-12-24: the plain yellow ball looked like a potato)
    add(new THREE.LatheGeometry([[0.001, -0.42], [0.19, -0.41], [0.27, -0.28], [0.28, -0.1], [0.22, 0.08], [0.07, 0.17], [0.1, 0.23], [0.15, 0.29], [0.001, 0.27]].map(([x, y]) => new THREE.Vector2(x, y)), 16).scale(1, 1, 0.8).translate(0, 0, 0.25), M.clothIvory);
    add(new THREE.TorusGeometry(0.075, 0.018, 6, 14).rotateX(Math.PI / 2).scale(1, 1, 0.85).translate(0, 0.17, 0.25), M.woodDark);
  } else if (kind === 'scythe') {
    // a long snath along the arms with the blade at the far end, sweeping just above the ground
    add(cylGeo(0.022, 0.022, 1.6, 6).rotateX(-0.5).translate(0, -0.45, 0.35), wood);
    add(boxGeo(0.7, 0.025, 0.09).translate(-0.3, -1.15, 0.72), iron);
  } else if (kind === 'tongs') {
    add(boxGeo(0.03, 0.55, 0.03).translate(0.02, -0.27, 0.08), iron);
    add(boxGeo(0.03, 0.55, 0.03).translate(-0.02, -0.27, 0.08), iron);
    add(boxGeo(0.05, 0.35, 0.012).translate(0, -0.7, 0.08), M.ember); // the glowing blade
  } else if (kind === 'stone') {
    add(boxGeo(0.5, 0.28, 0.32).translate(-0.28, -0.12, 0.2), M.stone); // carried between both hands
  } else if (kind === 'keg') { // a small keg with two iron hoops, carried between both hands
    add(cylGeo(0.19, 0.19, 0.4, 12).translate(-0.28, -0.1, 0.2), M.wood);
    for (const y of [-0.24, 0.04]) add(new THREE.TorusGeometry(0.195, 0.014, 4, 14).rotateX(Math.PI / 2).translate(-0.28, y, 0.2), M.iron);
  } else if (kind === 'saw') {
    // the blade goes on along the arm, toothed edge down
    add(boxGeo(0.06, 0.14, 0.12).translate(0, 0, 0.06), wood);
    add(boxGeo(0.012, 0.7, 0.15).translate(0, -0.42, 0.1), iron);
  } else if (kind === 'net') {
    // the folded net: loops of cord hanging from the hand (a brown ball could not be told)
    for (let i = 0; i < 7; i++) add(new THREE.TorusGeometry(0.15 + 0.015 * (i % 3), 0.012, 5, 18).scale(0.62, 1.5, 1).rotateY(i * 0.42).translate(-0.1, -0.24, 0.08), M.hay);
  } else if (kind === 'paddle') {
    add(cylGeo(0.025, 0.025, 1.5, 6).translate(-0.12, -0.4, 0.03), wood); // between the hands, both on the shaft
    add(boxGeo(0.12, 0.35, 0.03).translate(-0.12, -1.2, 0.03), M.wood);
  } else if (kind === 'book') { // a closed book held by its spine, the cover red, the pages showing at the edge
    add(boxGeo(0.07, 0.3, 0.22).translate(0, -0.08, 0.1), M.clothRed);
    add(boxGeo(0.055, 0.28, 0.01).translate(0, -0.08, 0.215), (pageEdge ??= new THREE.MeshStandardMaterial({ color: '#a3977a', roughness: 1 }))); // (not ivory: near the lamps it shone like a candle)
  } else if (kind === 'loaf') {
    add(new THREE.SphereGeometry(0.13, 10, 8).scale(1.5, 0.75, 1).translate(0, -0.03, 0.1), M.hay);
  } else if (kind === 'fish') {
    const f = fish().g; f.scale.setScalar(0.24); f.rotation.z = Math.PI / 2; f.position.set(0, -0.24, 0.06); g.add(f); // hung by the head
  } else if (kind === 'cabbage') {
    add(new THREE.SphereGeometry(0.15, 10, 8).translate(0, -0.12, 0.12), M.greens);
  } else if (kind === 'sheaf') {
    // owner 2026-12-14 (the critic: it looked like a log): straw bound at the waist, the ears flaring at the top, held by the
    // band in front of the body
    const sheaf = new THREE.LatheGeometry([[0.001, 0], [0.11, 0], [0.1, 0.25], [0.085, 0.45], [0.11, 0.6], [0.18, 0.82], [0.13, 0.95], [0.001, 0.99]].map(([r, y]) => new THREE.Vector2(r, y)), 9);
    add(sheaf.scale(0.7, 0.7, 0.7).translate(0, -0.31, 0).rotateX(0.25).translate(0, 0.02, 0.24), M.hay);
    add(new THREE.TorusGeometry(0.065, 0.015, 4, 10).rotateX(Math.PI / 2).rotateX(0.25).translate(0, 0.02, 0.24), M.woodDark);
  } else if (kind === 'logs') {
    for (let i = 0; i < 3; i++) add(cylGeo(0.1, 0.1, 0.9, 8).rotateZ(Math.PI / 2).translate(-0.28, 0.05 + (i === 2 ? 0.17 : 0), 0.15 + (i % 2) * 0.17 - (i === 2 ? 0.08 : 0)), M.wood);
  } else if (kind === 'basket') {
    add(cylGeo(0.24, 0.18, 0.24, 10).translate(-0.28, -0.05, 0.08), M.wood); // carried between both hands, by its sides
    for (const y of [-0.12, 0.05]) add(new THREE.TorusGeometry(0.2 + 0.25 * (y + 0.12), 0.016, 5, 18).rotateX(Math.PI / 2).translate(-0.28, y, 0.08), M.woodDark);
    for (let i = 0; i < 3; i++) { const f = fish().g; f.scale.setScalar(0.17); f.position.set(-0.4 + 0.12 * i, 0.12 + 0.03 * (i % 2), 0.03 + 0.05 * i); f.rotation.set(0.2 * (i - 1), 0.3 * (i - 1), Math.PI / 2 + 0.5 * (i - 1)); g.add(f); } // the fish stand out of it
  } else if (kind === 'comb') { // a honeycomb cut from the skep on its wooden bar, honey running off it (owner 2026-11-17)
    add(boxGeo(0.3, 0.035, 0.05).translate(0, -0.02, 0.1), wood);
    add(new THREE.SphereGeometry(0.145, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 1.75, 0.13).translate(0, -0.03, 0.1), honeyMat()); // (the round-bottomed comb bees hang)
    const wax = (waxMat ??= new THREE.MeshStandardMaterial({ color: '#9a5f12', roughness: 0.6 }));
    for (let r = 0; r < 5; r++) for (let k = -3; k <= 3; k++) { const x = k * 0.04 + (r % 2 ? 0.02 : 0), y = -0.055 - r * 0.036, w = 0.145 * Math.sqrt(Math.max(0, 1 - ((y + 0.03) / 0.254) ** 2)); if (Math.abs(x) < w - 0.02) add(cylGeo(0.015, 0.015, 0.05, 6).rotateX(Math.PI / 2).translate(x, y, 0.1), wax); }
    for (const [x, y, l] of [[-0.05, -0.27, 0.05], [0.02, -0.29, 0.08], [0.075, -0.24, 0.04]]) add(new THREE.SphereGeometry(0.013, 8, 6).scale(1, l / 0.013, 1).translate(x, y, 0.1), honeyMat()); // drips
  } else if (kind === 'smoker') { // a small tin can with a spout, smoke comes out of it
    add(cylGeo(0.08, 0.08, 0.2, 10).rotateX(Math.PI / 2).translate(0, -0.05, 0.12), iron);
    add(new THREE.ConeGeometry(0.06, 0.12, 8).rotateX(Math.PI / 2).translate(0, -0.05, 0.28), iron);
  } else if (kind === 'brush') { // the sweep's brush: a long pole on from the raised arms, a round bristle head at the end
    add(cylGeo(0.02, 0.02, 2.2, 6).translate(0, -1.1, 0.02), wood);
    add(new THREE.SphereGeometry(0.2, 10, 8).scale(1, 0.6, 1).translate(0, -2.25, 0.02), M.gear);
  } else if (kind === 'seal') { // the Judge's seal: a turned wooden handle and a gold die
    add(cylGeo(0.025, 0.035, 0.16, 8).translate(0, -0.02, 0.1), M.woodDark);
    add(cylGeo(0.06, 0.06, 0.035, 12).translate(0, -0.11, 0.1), M.gold);
  } else if (kind === 'mace') { // the Bailiff's mace: a black staff with a gold head
    add(cylGeo(0.022, 0.026, 0.75, 8).translate(0, 0.2, 0.1), M.woodDark);
    add(new THREE.SphereGeometry(0.07, 10, 8).translate(0, 0.6, 0.1), M.gold);
    add(cylGeo(0.035, 0.035, 0.05, 8).translate(0, -0.18, 0.1), M.gold);
  } else if (kind === 'letter') { // a folded letter with a red wax seal, held up in the hand
    add(boxGeo(0.28, 0.02, 0.2).translate(0, -0.03, 0.12), M.clothIvory);
    add(cylGeo(0.045, 0.045, 0.012, 12).translate(0, -0.015, 0.12), M.clothRed);
  } else if (kind === 'broom') { // a long handle on from the hands, a bundle of twigs bound at the far end
    add(cylGeo(0.022, 0.022, 1.25, 6).translate(0, -0.37, 0.02), wood);
    add(new THREE.ConeGeometry(0.16, 0.36, 9).translate(0, -1.16, 0.02), M.hay);
    add(cylGeo(0.05, 0.05, 0.06, 8).translate(0, -0.99, 0.02), M.woodDark); // the binding
  } else if (kind === 'cleaver') { // a short handle and a wide square blade
    striker(g, M, { beta: 0.3, len: 0.32, back: 0.05, head: (put, along, h, p, end) => {
      put(along(boxGeo(0.025, 0.2, 0.26), p).translate(...end.clone().addScaledVector(p, 0.1).toArray()), iron);
      return 0.2;
    } });
  } else if (kind === 'crook') { // the shepherd's staff with its hook at the top
    add(cylGeo(0.025, 0.025, 1.9, 6).translate(0, 0.35, 0.08), wood);
    add(new THREE.TorusGeometry(0.1, 0.022, 5, 10, Math.PI * 1.2).rotateY(Math.PI / 2).translate(0, 1.38, 0.18), wood);
  } else if (kind === 'bow') {
    // held by the grip, the middle of the stave, the tips curving back toward the shoulder
    add(new THREE.TorusGeometry(0.5, 0.018, 5, 18, Math.PI * 0.8).rotateZ(Math.PI * 1.1).rotateY(Math.PI / 2).translate(0, 0.5, 0.05), M.woodDark);
  }
  return g;
}

/** A bottle lying on its side along x. */
const emptyBottle = () => merged([cylGeo(0.06, 0.065, 0.24, 10), cylGeo(0.022, 0.05, 0.15, 8).translate(0, 0.19, 0)]).rotateZ(Math.PI / 2);

/** Props around the worker, in the worker's frame (worker at origin facing +z). Returns impact point. */
// a heap of potatoes, lumpy and a little different each (the Potato Merchant's goods, owner 2026-12-02): rows x cols at
// the bottom, one fewer each layer up; x, y, z the bottom's centre
function potatoHeap(add, M, x, y, z, rows = 3, cols = 4, r = 0.055) {
  for (let l = 0; rows - l > 0 && cols - l > 0; l++) {
    for (let i = 0; i < rows - l; i++) for (let j = 0; j < cols - l; j++) {
      const k = (l * 7 + i * 3 + j * 5) % 4;
      add(new THREE.SphereGeometry(r, 7, 5).scale(1.3 - 0.08 * k, 0.8 + 0.05 * k, 1).rotateY(k * 0.9)
        .translate(x + (j - (cols - l - 1) / 2) * r * 2.3, y + r * 0.8 + l * r * 1.5, z + (i - (rows - l - 1) / 2) * r * 2.1), M.potato);
    }
  }
}

let waxMat = null, clayMat = null, ovenGlow = null;
function buildProps(kind, town, add, anim = [], holder = null, { onField = false, goods = null } = {}) {
  const M = propMats(town);
  const potatoes = goods === 'potatoes';
  const brown = M.soil;
  switch (kind) {
    case 'field': {
      // owner 2026-11-25: on one of the kingdom's fields the farmer works its own crop, no patch of soil laid on top of it
      if (onField) return new THREE.Vector3(0, 0.02, 0.85);
      add(boxGeo(5, 0.06, 4).translate(0, 0.03, 1.4), brown).name = 'soil';
      for (let i = -2; i <= 2; i++) add(boxGeo(0.35, 0.12, 3.6).translate(i * 0.95, 0.09, 1.6), brown).name = 'soil';
      for (const i of [-2, 2]) for (let k = 0; k < 6; k++) add(new THREE.ConeGeometry(0.12, 0.35, 5).translate(i * 0.95, 0.3, 0.2 + k * 0.55), M.greens); // not in the hoe's row
      add(cylGeo(0.28, 0.22, 0.32, 10).translate(-1.4, 0.16, -0.4), M.wood);
      return new THREE.Vector3(0, 0.08, 0.85);
    }
    case 'garden': {
      if (onField) return new THREE.Vector3(0, 0.02, 0.9); // owner 2026-11-25: the field's own soil
      add(boxGeo(3.2, 0.06, 2.6).translate(0, 0.03, 1.0), brown).name = 'soil';
      add(boxGeo(0.5, 0.35, 0.5).translate(-1.2, 0.18, 0.0), M.hay);
      return new THREE.Vector3(0, 0.08, 0.9);
    }
    case 'anvil': {
      add(cylGeo(0.3, 0.34, 0.55, 10).translate(0, 0.27, 0.62), M.woodDark);
      add(merged([boxGeo(0.5, 0.2, 0.24).translate(0, 0.65, 0.62), boxGeo(0.28, 0.14, 0.18).translate(0, 0.5, 0.62), new THREE.ConeGeometry(0.1, 0.3, 8).rotateZ(Math.PI / 2).translate(0.38, 0.68, 0.62)]), M.iron);
      add(boxGeo(0.34, 0.035, 0.05).translate(0.02, 0.77, 0.62), M.ember);
      // a small forge with glowing coals and a quench bucket
      add(boxGeo(1.1, 0.8, 0.9).translate(-1.45, 0.4, -0.7), M.stoneDark);
      add(boxGeo(0.86, 0.06, 0.66).translate(-1.45, 0.81, -0.7), M.gear); for (let i = 0; i < 20; i++) add(new THREE.IcosahedronGeometry(0.075 + 0.02 * (i % 3), 0).translate(-1.77 + (i % 5) * 0.16, 0.86 + 0.03 * (i % 2), -0.93 + Math.floor(i / 5) * 0.16), i % 3 ? M.ember : M.gear); // (coals: a flat red slab)
      add(cylGeo(0.22, 0.18, 0.4, 10).translate(1.0, 0.2, 0.4), M.wood);
      return new THREE.Vector3(0.02, 0.8, 0.62);
    }
    case 'stump': {
      add(cylGeo(0.38, 0.45, 0.5, 12).translate(0, 0.25, 0.75), M.wood);
      add(cylGeo(0.16, 0.16, 0.45, 8).translate(0, 0.72, 0.75), M.wood);
      for (let i = 0; i < 6; i++) add(cylGeo(0.13, 0.13, 1.1, 8).rotateZ(Math.PI / 2).translate(1.5, 0.13 + Math.floor(i / 3) * 0.24, 0.2 + (i % 3) * 0.28), M.wood);
      return new THREE.Vector3(0, 0.9, 0.75);
    }
    case 'block': {
      add(boxGeo(1.0, 0.7, 0.7).translate(0, 0.35, 0.7), M.stone);
      add(boxGeo(0.7, 0.4, 0.5).translate(1.2, 0.2, 0.3), M.stone);
      return new THREE.Vector3(0, 0.72, 0.42);
    }
    case 'bench': {
      add(boxGeo(1.6, 0.08, 0.6).translate(0, 0.8, 0.65), M.wood);
      for (const x of [-0.7, 0.7]) add(boxGeo(0.08, 0.8, 0.5).translate(x, 0.4, 0.65), M.woodDark);
      add(boxGeo(1.2, 0.1, 0.25).translate(0, 0.89, 0.6), M.wood);
      return new THREE.Vector3(0, 0.95, 0.55);
    }
    case 'clayoven': { // out of doors (a visit to the baker): an oven of clay on a stone base, its mouth toward him, the fire inside
      add(boxGeo(1.7, 0.8, 1.5).translate(0, 0.4, 2.75), M.stone);
      add(new THREE.SphereGeometry(0.82, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.95, 0.9).translate(0, 0.8, 2.8), (clayMat ??= new THREE.MeshStandardMaterial({ color: '#b98a62', roughness: 0.95 })));
      add(cylGeo(0.44, 0.44, 0.3, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(0, 0.86, 2.08), M.stone);
      add(cylGeo(0.33, 0.33, 0.02, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(0, 0.87, 1.925), (ovenGlow ??= new THREE.MeshBasicMaterial({ color: '#ff8a2c' })));
      add(cylGeo(0.1, 0.12, 0.5, 8).translate(0, 1.7, 3.1), M.stone);
      return new THREE.Vector3(0, 1.0, 1.9);
    }
    case 'ovenmouth': // the oven itself is part of the bakehouse (bakery.js)
      return new THREE.Vector3(0, 1.1, 1.95);
    case 'pond': {
      add(new THREE.CylinderGeometry(2.0, 2.0, 0.05, 24).translate(0, 0.03, 3.0), new THREE.MeshStandardMaterial({ color: '#46707f', roughness: 0.15, metalness: 0.1 }));
      add(new THREE.TorusGeometry(2.0, 0.18, 6, 24).rotateX(Math.PI / 2).translate(0, 0.04, 3.0), M.stone);
      add(cylGeo(0.25, 0.2, 0.3, 10).translate(-0.7, 0.15, 0.2), M.wood);
      return new THREE.Vector3(0, 0.06, 3.4);
    }
    case 'sacks': {
      for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.3, 10, 8).scale(1, 1.2, 0.8).translate(0.9 + (i % 3) * 0.5, 0.3 + Math.floor(i / 3) * 0.45, 0.6), M.hay);
      return new THREE.Vector3(0.9, 0.5, 0.6);
    }
    case 'post': {
      // (behind him, seen from the camera: it stood between him and the one who looks, 2026-12-24)
      add(boxGeo(0.2, 2.6, 0.2).translate(1.1, 1.3, 0.5), M.woodDark);
      add(boxGeo(0.06, 0.9, 0.7).translate(0.97, 2.05, 0.5), M.cloth);
      return new THREE.Vector3(0, 1.0, 0.5);
    }
    case 'tavern': {
      add(cylGeo(0.42, 0.42, 0.95, 12).rotateZ(Math.PI / 2).translate(1.5, 0.75, -0.6), M.wood); // barrel on its side, behind him (it hid him from the camera)
      add(boxGeo(0.9, 0.3, 0.7).translate(1.5, 0.15, -0.6), M.woodDark);
      add(boxGeo(1.4, 0.08, 0.8).translate(0.9, 0.8, 1.0), M.wood); // table with tankards
      for (const x of [-0.6, 0.6]) add(boxGeo(0.08, 0.8, 0.6).translate(0.9 + x, 0.4, 1.0), M.woodDark);
      for (const x of [0.6, 0.9, 1.2]) add(cylGeo(0.07, 0.07, 0.17, 10).translate(x, 0.92, 0.95), M.wood);
      return new THREE.Vector3(0, 1.3, 0.4);
    }
    case 'begging': {
      add(boxGeo(0.7, 0.45, 0.5).translate(0, 0.22, -0.35), M.wood); // crate he leans on
      add(cylGeo(0.2, 0.16, 0.12, 10).translate(0.15, 0.06, 0.6), M.gear); // the hat for coins
      for (let i = 0; i < 3; i++) add(cylGeo(0.035, 0.035, 0.01, 8).translate(0.1 + i * 0.05, 0.12, 0.58), M.gold);
      add(cylGeo(0.1, 0.1, 0.35, 8).rotateZ(1.3).translate(-0.5, 0.1, 0.5), M.clothIvory); // empty bottle
      return new THREE.Vector3(0, 1.2, 0.4);
    }
    case 'slump': { // an upturned hat with a few coins, empty bottles lying about
      add(cylGeo(0.2, 0.16, 0.12, 10).translate(0.55, 0.06, 0.45), M.gear);
      for (let i = 0; i < 3; i++) add(cylGeo(0.035, 0.035, 0.01, 8).translate(0.5 + i * 0.05, 0.12, 0.43), M.gold);
      for (const [x, z, r] of [[-0.6, 0.35, 0.4], [-1.0, 0.75, 2.6], [0.9, 0.9, 1.2]]) add(emptyBottle().rotateY(r).translate(x, 0.065, z), M.greens);
      return new THREE.Vector3(0, 0.9, 0.3);
    }
    case 'stool': { // a three-legged stool, an open lute case, a hat for coins
      add(cylGeo(0.22, 0.22, 0.06, 12).translate(0, 0.45, -0.05), M.wood);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; add(cylGeo(0.025, 0.03, 0.46, 5).translate(Math.cos(a) * 0.14, 0.22, -0.05 + Math.sin(a) * 0.14), M.woodDark); }
      add(boxGeo(0.4, 0.08, 0.8).translate(-0.7, 0.04, 0.3).rotateY(0.3), M.woodDark);
      add(cylGeo(0.18, 0.14, 0.1, 10).translate(0.6, 0.05, 0.7), M.gear);
      for (let i = 0; i < 3; i++) add(cylGeo(0.03, 0.03, 0.01, 8).translate(0.56 + i * 0.04, 0.1, 0.68), M.gold);
      return new THREE.Vector3(0, 1.0, 0.4);
    }
    case 'logcart': { // a two-wheeled handcart half full of logs in front, the woodpile behind on the left
      const wood = M.wood;
      add(boxGeo(1.1, 0.08, 1.6).translate(0.15, 0.62, 1.45), M.woodDark);
      for (const s of [-1, 1]) add(boxGeo(0.05, 0.3, 1.6).translate(0.15 + s * 0.53, 0.78, 1.45), M.woodDark);
      for (const s of [-1, 1]) {
        add(new THREE.TorusGeometry(0.42, 0.04, 6, 16).rotateY(Math.PI / 2).translate(0.15 + s * 0.65, 0.42, 1.55), M.woodDark);
        add(cylGeo(0.06, 0.06, 0.1, 8).rotateZ(Math.PI / 2).translate(0.15 + s * 0.65, 0.42, 1.55), M.iron);
      }
      for (const s of [-1, 1]) add(cylGeo(0.03, 0.03, 1.1, 6).rotateX(Math.PI / 2 - 0.25).translate(0.15 + s * 0.4, 0.45, 0.4), M.woodDark); // handles
      for (let i = 0; i < 5; i++) add(cylGeo(0.1, 0.1, 1.3, 8).rotateX(Math.PI / 2).translate(-0.17 + (i % 3) * 0.22, 0.76 + Math.floor(i / 3) * 0.19, 1.5), wood);
      for (let i = 0; i < 9; i++) add(cylGeo(0.11, 0.11, 1.2, 8).rotateZ(Math.PI / 2).translate(-1.35, 0.11 + Math.floor(i / 4) * 0.2, -0.5 + (i % 4) * 0.23), wood);
      return new THREE.Vector3(0.15, 0.9, 1.4);
    }
    case 'asleep': { // the bottle rolled away from the hand, a mug on its side, the hat fallen off
      add(emptyBottle().rotateY(0.5).translate(0.85, 0.065, -0.9), M.greens);
      add(cylGeo(0.095, 0.09, 0.24, 12).rotateZ(Math.PI / 2).translate(-0.7, 0.095, -0.4), M.wood);
      add(new THREE.ConeGeometry(0.2, 0.26, 12).rotateX(1.9).translate(-0.3, 0.14, -1.95), M.gear);
      // owner 2026-12-24 (the critic: a heap that does nothing): a sheep has found him and licks his face
      const S = sheep(); S.g.position.set(0.12, 0, -1.95); S.g.rotation.y = -0.1; holder.add(S.g); S.g.traverse((m) => { m.userData.touch = true; });
      const tongue = add(boxGeo(0.035, 0.012, 0.11).translate(0, 0, 0.06), M.clothRed); S.head.add(tongue); tongue.position.set(0, -0.09, 0.2);
      anim.push((t) => { const l = Math.sin(t * 7); S.head.rotation.x = 0.75 + 0.16 * l; S.head.rotation.y = 0.12 * Math.sin(t * 1.7); tongue.rotation.x = 0.5 - 0.6 * l; });
      return new THREE.Vector3(0, 0.3, -1.6);
    }
    case 'fletch': {
      add(boxGeo(1.4, 0.08, 0.6).translate(0, 0.8, 0.6), M.wood);
      for (const x of [-0.6, 0.6]) add(boxGeo(0.08, 0.8, 0.5).translate(x, 0.4, 0.6), M.woodDark);
      // arrows on the bench: iron heads on one end, three feathers on the other
      const shafts = [], heads = [], white = [], red = [];
      const arrow = (m, i) => { // m: matrix placing an arrow that lies along +x, head at +x
        shafts.push(cylGeo(0.012, 0.012, 0.75, 5).rotateZ(Math.PI / 2).applyMatrix4(m));
        heads.push(new THREE.ConeGeometry(0.022, 0.08, 4).rotateZ(-Math.PI / 2).translate(0.41, 0, 0).applyMatrix4(m));
        for (let k = 0; k < 3; k++) (i % 2 ? red : white).push(boxGeo(0.11, 0.035, 0.004).translate(-0.3, 0.022, 0).rotateX((k * 2 * Math.PI) / 3).applyMatrix4(m));
      };
      for (let i = 0; i < 7; i++) arrow(new THREE.Matrix4().makeTranslation(0, 0.865, 0.45 + i * 0.04), i);
      // a few more standing in the quiver, feathers up
      add(cylGeo(0.13, 0.11, 0.6, 10).translate(-0.9, 0.3, 0.2), M.gear);
      for (let i = 0; i < 4; i++) arrow(new THREE.Matrix4().makeRotationZ(-Math.PI / 2 + (i - 1.5) * 0.08).setPosition(-0.9 + (i - 1.5) * 0.035, 0.63, 0.2 + (i % 2) * 0.03), i);
      add(merged(shafts), M.wood); add(merged(heads), M.iron); add(merged(white), M.clothIvory); add(merged(red), M.clothRed);
      // the bow leans against the end of the bench, strung: a curved stave and a straight string
      const bow = new THREE.Matrix4().makeRotationZ(0.4).setPosition(0.75, 0.52, 0.6);
      add(new THREE.TorusGeometry(0.6, 0.02, 5, 20, Math.PI * 0.9).rotateZ(-Math.PI * 0.45).applyMatrix4(bow), M.woodDark); // tips at (0.094, ±0.593)
      add(cylGeo(0.006, 0.006, 1.19, 4).translate(0.094, 0, 0).applyMatrix4(bow), M.clothIvory); // the string
      return new THREE.Vector3(0, 0.9, 0.5);
    }
    case 'notice': {
      // (behind him, its papers toward the camera: it hid him)
      add(boxGeo(0.1, 1.9, 0.1).translate(1.0, 0.95, 0.9), M.woodDark); add(boxGeo(0.1, 1.9, 0.1).translate(1.0, 0.95, -0.3), M.woodDark);
      add(boxGeo(0.06, 0.9, 1.3).translate(1.0, 1.45, 0.3), M.wood);
      for (const [y, z] of [[1.6, 0.0], [1.35, 0.5], [1.65, 0.7]]) add(boxGeo(0.02, 0.36, 0.28).translate(0.96, y, z), M.clothIvory);
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8).rotateZ(Math.PI / 2).translate(-0.2, 0.95, 0.45), M.clothIvory); // the scroll
      return new THREE.Vector3(0, 1.2, 0.4);
    }
    case 'chopblock': {
      add(cylGeo(0.4, 0.46, 0.55, 12).translate(0, 0.27, 0.75), M.wood);
      { // the cabbage splits under the axe, the halves fly off either side; the next one is there for the next blow
        const whole = add(new THREE.SphereGeometry(0.2, 14, 10).translate(0, 0.72, 0.75), M.greens), pale = (cabbageHeart ??= new THREE.MeshStandardMaterial({ color: '#d9e8a4', roughness: 0.9 }));
        const half = [-1, 1].map((k) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI).rotateY((k * Math.PI) / 2), M.greens), new THREE.Mesh(new THREE.CircleGeometry(0.2, 20).rotateY((-k * Math.PI) / 2), pale)); g.traverse((m) => { m.castShadow = true; m.userData.touch = true; }); holder.add(g); return { g, k }; });
        whole.userData.touch = true;
        anim.push((t, c) => { const q = (c - Math.floor(c) - 0.72) * 1.6; whole.visible = q < 0; for (const { g, k } of half) { g.visible = q >= 0; g.position.set(k * (0.05 + 1.5 * q), Math.max(0.2, 0.76 + 1.9 * q - 6.5 * q * q), 0.75 + 0.3 * q); g.rotation.set(2 * q, 0, -k * 5 * q); } });
      }
      add(cylGeo(0.42, 0.34, 0.42, 12).translate(1.3, 0.21, 0.2), M.wood); // basket of cabbages
      for (const [x, z] of [[1.2, 0.15], [1.42, 0.27], [1.3, 0.05]]) add(new THREE.SphereGeometry(0.17, 8, 6).translate(x, 0.5, z), M.greens);
      return new THREE.Vector3(0, 0.82, 0.75);
    }
    case 'wheat': { // ripe wheat in rows, the cut part short
      if (onField) return new THREE.Vector3(0, 0.3, 1.2); // the field's own wheat (owner 2026-11-25)
      const stalks = [];
      for (let i = -8; i <= 8; i++) for (let k = 0; k < 12; k++) {
        const cut = k < 3 && i > -3, x = i * 0.24 + (k % 2) * 0.12, z = 0.7 + k * 0.22;
        if (cut) { stalks.push(cylGeo(0.035, 0.04, 0.1, 4).translate(x, 0.05, z)); continue; }
        const hgt = 0.75 + 0.15 * Math.sin(i * 3.1 + k * 1.7);
        stalks.push(cylGeo(0.012, 0.016, hgt, 3).translate(x, hgt / 2, z)); // the stalk
        stalks.push(new THREE.SphereGeometry(0.035, 4, 3).scale(1, 2.6, 1).translate(x, hgt + 0.06, z)); // the ear
      }
      add(merged(stalks), M.hay).userData.touch = true; // the scythe goes through the wheat it cuts
      add(boxGeo(4.2, 0.05, 3.2).translate(0, 0.025, 1.9), brown);
      return new THREE.Vector3(0.4, 0.35, 1.2);
    }
    case 'quench': { // the forge behind, a trough of water in front for the hot blade
      add(boxGeo(1.1, 0.8, 0.9).translate(-1.45, 0.4, -0.7), M.stoneDark);
      add(boxGeo(0.8, 0.08, 0.6).translate(-1.45, 0.82, -0.7), M.ember);
      add(cylGeo(0.3, 0.34, 0.55, 10).translate(-1.1, 0.27, 0.5), M.woodDark);
      add(boxGeo(0.5, 0.2, 0.24).translate(-1.1, 0.65, 0.5), M.iron);
      // the trough: four plank sides and a bottom round the water, which lies below its rim (owner 2026-11-07: the water
      // flickered when its top was the trough's top)
      for (const dz of [-0.25, 0.25]) add(boxGeo(0.9, 0.42, 0.05).translate(0.3, 0.21, 1.1 + dz), M.wood);
      for (const dx of [-0.425, 0.425]) add(boxGeo(0.05, 0.42, 0.45).translate(0.3 + dx, 0.21, 1.1), M.wood);
      add(boxGeo(0.8, 0.06, 0.45).translate(0.3, 0.03, 1.1), M.wood);
      add(boxGeo(0.79, 0.02, 0.44).translate(0.3, 0.34, 1.1), new THREE.MeshStandardMaterial({ color: '#3f5f6b', roughness: 0.2 })).userData.touch = true; // the water: the blade goes in
      return new THREE.Vector3(0.3, 0.45, 1.1); // owner 2026-11-25: the trough where the tongs reach (the new rig)
    }
    case 'bellows': { // a big leather bellows blowing into the forge; the top board goes up and down
      add(boxGeo(1.1, 0.9, 0.9).translate(0, 0.45, 1.3), M.stoneDark);
      add(boxGeo(0.8, 0.08, 0.6).translate(0, 0.92, 1.3), M.ember);
      add(boxGeo(0.5, 0.05, 0.6).translate(0, 0.62, 0.6), M.wood);
      for (const x of [-0.2, 0.2]) add(boxGeo(0.06, 0.62, 0.06).translate(x, 0.31, 0.45), M.woodDark);
      add(new THREE.ConeGeometry(0.06, 0.3, 6).rotateX(Math.PI / 2).translate(0, 0.66, 1.0), M.iron);
      const lid = new THREE.Group();
      lid.position.set(0, 0.66, 0.92);
      lid.add(Object.assign(new THREE.Mesh(boxGeo(0.5, 0.04, 0.62).translate(0, 0, -0.31), M.wood), { castShadow: true }));
      const skin = new THREE.Mesh(boxGeo(0.46, 1, 0.56).translate(0, 0.5, -0.3), M.gear); // the leather between the boards
      skin.position.set(0, 0.64, 0.92);
      holder.add(lid, skin);
      anim.push((t, c, swing) => {
        lid.rotation.x = THREE.MathUtils.lerp(0.5, 0.16, swing);
        skin.scale.y = Math.max(0.05, 0.6 * Math.sin(lid.rotation.x));
        skin.rotation.x = lid.rotation.x * 0.5;
      });
      return new THREE.Vector3(0, 0.95, 1.3);
    }
    case 'tree': { // a standing tree to fell, with a notch already cut
      add(cylGeo(0.26, 0.32, 3.4, 10).translate(0.25, 1.7, 1.35), M.wood);
      add(new THREE.ConeGeometry(1.3, 3.0, 8).translate(0.25, 4.6, 1.35), M.greens);
      add(new THREE.ConeGeometry(1.0, 2.2, 8).translate(0.25, 5.8, 1.35), M.greens);
      add(boxGeo(0.22, 0.18, 0.1).translate(0.2, 1.15, 1.06), M.hay);
      return new THREE.Vector3(0.25, 1.15, 1.05);
    }
    case 'wall': { // a dry-stone wall going up, a pile of stones beside it
      for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) add(boxGeo(0.46, 0.25, 0.4 - 0.03 * ((i + r) % 2)).translate(-0.75 + i * 0.5 + r * 0.25, 0.13 + r * 0.27, 0.95), M.stone); // (stone by stone: merged they lost the stone's drawing and were near black)
      for (let i = 0; i < 5; i++) add(boxGeo(0.45, 0.25, 0.35).translate(-1.3 + (i % 3) * 0.3, 0.13 + Math.floor(i / 3) * 0.26, -0.1 + (i % 2) * 0.2), M.stone);
      return new THREE.Vector3(0, 0.6, 0.9);
    }
    case 'trestle': { // a plank across two trestles, sawn at the end
      for (const x of [-0.7, 0.05]) for (const z of [0.4, 0.8]) add(boxGeo(0.06, 0.66, 0.06).translate(x, 0.33, z), M.woodDark);
      add(boxGeo(1.9, 0.06, 0.4).translate(-0.25, 0.69, 0.6), M.wood);
      add(boxGeo(0.4, 0.06, 0.3).translate(1.1, 0.03, 0.4), M.wood); // a sawn-off end on the ground
      return new THREE.Vector3(0.3, 0.7, 0.6);
    }
    case 'sewing': { // a table with a cloak being sewn, a bolt of cloth, shears and a spool
      add(boxGeo(1.5, 0.08, 0.75).translate(0, 0.8, 0.62), M.wood);
      for (const x of [-0.65, 0.65]) add(boxGeo(0.08, 0.8, 0.65).translate(x, 0.4, 0.62), M.woodDark);
      add(boxGeo(1.1, 0.02, 0.6).translate(0.05, 0.85, 0.6), M.clothRed);
      add(cylGeo(0.16, 0.16, 0.7, 10).rotateX(Math.PI / 2).translate(-0.55, 1.0, 0.6), M.clothBlue);
      add(cylGeo(0.05, 0.05, 0.1, 8).translate(0.55, 0.9, 0.85), M.clothIvory);
      add(boxGeo(0.22, 0.02, 0.05).rotateY(0.4).translate(0.45, 0.86, 0.4), M.iron);
      return new THREE.Vector3(0, 0.9, 0.55);
    }
    case 'remedies': { // a table with a mortar and pestle, jars of remedies and a bundle of herbs
      add(boxGeo(1.4, 0.08, 0.7).translate(0, 0.8, 0.62), M.wood);
      for (const x of [-0.6, 0.6]) add(boxGeo(0.08, 0.8, 0.6).translate(x, 0.4, 0.62), M.woodDark);
      add(cylGeo(0.16, 0.12, 0.16, 12).translate(0, 0.92, 0.55), M.stoneDark); // the mortar
      const pestle = add(cylGeo(0.03, 0.04, 0.32, 8).translate(0, 0.12, 0).rotateX(-0.4), M.wood);
      pestle.position.set(0, 0.92, 0.55);
      anim.push((t, c) => { pestle.rotation.y = c * Math.PI * 2; }); // round and round in the mortar
      // the jars on the right, the herbs on the left, where the free hand rests (owner 2026-11-25: the hand went into a jar)
      for (let i = 0; i < 4; i++) add(cylGeo(0.07, 0.08, 0.2 + (i % 2) * 0.08, 8).translate(0.3 + i * 0.11, 0.94, 0.92 - (i % 2) * 0.05), M.clay);
      add(new THREE.ConeGeometry(0.1, 0.35, 6).rotateZ(Math.PI / 2).translate(-0.5, 0.9, 0.85), M.greens);
      return new THREE.Vector3(0, 0.95, 0.55);
    }
    case 'desk': { // a sloped writing desk with an open book and a quill moving along the line, ink, books, a candle
      add(boxGeo(1.3, 0.08, 0.7).translate(0, 0.8, 0.62), M.wood);
      for (const x of [-0.55, 0.55]) add(boxGeo(0.08, 0.8, 0.6).translate(x, 0.4, 0.62), M.woodDark);
      add(boxGeo(0.8, 0.06, 0.5).rotateX(-0.25).translate(-0.05, 0.92, 0.6), M.woodDark); // the sloped top
      add(boxGeo(0.66, 0.03, 0.42).rotateX(-0.25).translate(-0.05, 0.96, 0.6), M.clothIvory); // the open book
      add(boxGeo(0.02, 0.04, 0.42).rotateX(-0.25).translate(-0.05, 0.97, 0.6), M.woodDark);
      // a goose feather one can see, its nib on the page, held in his right hand (the hand waved over the book beside a splinter, 2026-12-28)
      const quill = new THREE.Group(), feather = new THREE.Shape([[0, 0], [0.05, 0.08], [0.06, 0.24], [0, 0.36], [-0.03, 0.22], [-0.02, 0.06]].map(([x, y]) => new THREE.Vector2(x, y)));
      for (const [g, m] of [[cylGeo(0.008, 0.004, 0.24, 6).translate(0, 0.12, 0), M.woodDark], [new THREE.ExtrudeGeometry(feather, { depth: 0.008, bevelEnabled: false }).rotateY(-0.9).translate(0, 0.18, 0), M.clothIvory]]) { const o = new THREE.Mesh(g, m); o.castShadow = true; quill.add(o); }
      holder.add(quill); quill.rotation.order = 'YXZ'; holder.userData.quill = quill; for (let i = 0; i < 4; i++) add(boxGeo(0.24, 0.004, 0.012).rotateX(-0.25).translate(0.13, 0.975 + 0.02 * i, 0.5 + 0.07 * i), M.woodDark);
      anim.push((t, c) => { const lerp = THREE.MathUtils.lerp, d = ((t + 0.3) % 2) / 2, dip = d > 0.62 ? Math.sin(Math.PI * (d - 0.62) / 0.38) : 0; quill.position.set(lerp(-0.26 + 0.75 * d, 0.42, dip), lerp(0.985 + 0.01 * Math.sin(t * 24), 1.0, dip) + 0.2 * Math.sin(Math.PI * dip), lerp(0.56 + 0.012 * Math.sin(t * 17), 0.45, dip)); /* a line written, then the pen to the inkpot */ quill.rotation.set(-0.5, 0, -0.25 + Math.sin(t * 15) * 0.1); });
      add(cylGeo(0.05, 0.06, 0.08, 8).translate(0.42, 0.88, 0.45), M.iron); // the inkpot
      for (let i = 0; i < 6; i++) add(boxGeo(0.44 - 0.02 * (i % 3), 0.1, 0.34).rotateY(0.35 * Math.sin(i * 2.1)).translate(1.05, 0.05 + 0.1 * i, 0.5), [M.clothRed, M.woodDark, M.clothBlue, M.clothIvory][i % 4]); // the books he still has to read, on the floor
      add(cylGeo(0.24, 0.24, 0.05, 14).translate(-0.05, 0.5, -0.62), M.wood); for (let i = 0; i < 3; i++) add(cylGeo(0.022, 0.028, 0.5, 6).translate(-0.05 + 0.15 * Math.cos(i * 2.1), 0.25, -0.62 + 0.15 * Math.sin(i * 2.1)), M.woodDark); // his stool, pushed back
      for (let i = 0; i < 3; i++) add(boxGeo(0.34 - i * 0.03, 0.08, 0.25).rotateY(i * 0.25).translate(0.45, 0.88 + i * 0.08, 0.8), [M.clothRed, M.clothBlue, M.woodDark][i]);
      add(cylGeo(0.035, 0.035, 0.18, 8).translate(-0.5, 0.93, 0.85), M.clothIvory); // the candle
      add(new THREE.SphereGeometry(0.025, 6, 4).scale(1, 1.6, 1).translate(-0.5, 1.05, 0.85), M.lamp);
      add(cylGeo(0.05, 0.05, 0.4, 8).rotateZ(Math.PI / 2).translate(-0.3, 0.87, 0.95), M.clothIvory); // a scroll
      return new THREE.Vector3(-0.1, 0.98, 0.55);
    }
    case 'lawdesk': { // owner 2026-11-14: the Judge's desk: the open book of laws, the scales of justice, a candle, scrolls
      add(boxGeo(1.4, 0.08, 0.7).translate(0, 0.8, 0.62), M.wood);
      for (const x of [-0.6, 0.6]) add(boxGeo(0.08, 0.8, 0.6).translate(x, 0.4, 0.62), M.woodDark);
      add(boxGeo(0.56, 0.05, 0.4).translate(-0.1, 0.865, 0.55), M.clothIvory); // the open book
      add(boxGeo(0.02, 0.06, 0.4).translate(-0.1, 0.87, 0.55), M.clothRed);
      // the scales of justice: a gold post, a beam rocking slowly, two pans on chains
      add(cylGeo(0.02, 0.03, 0.42, 8).translate(0.45, 1.05, 0.75), M.gold);
      add(cylGeo(0.07, 0.08, 0.03, 10).translate(0.45, 0.855, 0.75), M.gold);
      const beam = new THREE.Group();
      beam.position.set(0.45, 1.26, 0.75);
      holder.add(beam);
      const bm = new THREE.Mesh(boxGeo(0.4, 0.018, 0.018), M.gold); bm.castShadow = true; beam.add(bm);
      for (const s of [-1, 1]) {
        const ch = new THREE.Mesh(boxGeo(0.006, 0.16, 0.006).translate(0, -0.08, 0), M.gold); ch.position.x = s * 0.19; beam.add(ch);
        const pan = new THREE.Mesh(cylGeo(0.06, 0.04, 0.015, 10).translate(0, -0.165, 0), M.gold); pan.position.x = s * 0.19; beam.add(pan);
      }
      anim.push((t) => { beam.rotation.z = 0.08 * Math.sin(t * 0.9); });
      for (let i = 0; i < 2; i++) add(cylGeo(0.035, 0.035, 0.42, 8).rotateZ(Math.PI / 2).translate(-0.45, 0.875 + i * 0.07, 0.85 - i * 0.05), M.clothIvory); // scrolls
      add(cylGeo(0.035, 0.035, 0.18, 8).translate(-0.55, 0.93, 0.45), M.clothIvory); // the candle
      add(new THREE.SphereGeometry(0.025, 6, 4).scale(1, 1.6, 1).translate(-0.55, 1.05, 0.45), M.lamp);
      return new THREE.Vector3(-0.05, 0.9, 0.5);
    }
    case 'ledger': { // a table with the open tax book, a coin chest and stacks of coins
      add(boxGeo(1.4, 0.08, 0.7).translate(0, 0.8, 0.62), M.wood);
      for (const x of [-0.6, 0.6]) add(boxGeo(0.08, 0.8, 0.6).translate(x, 0.4, 0.62), M.woodDark);
      add(boxGeo(0.5, 0.04, 0.36).translate(-0.35, 0.86, 0.6), M.clothIvory); // the open book
      add(boxGeo(0.02, 0.05, 0.36).translate(-0.35, 0.87, 0.6), M.woodDark);
      add(boxGeo(0.4, 0.3, 0.3).translate(0.55, 0.99, 0.75), M.woodDark); // the chest, lid open (clear of the counting hand)
      add(boxGeo(0.4, 0.04, 0.3).rotateX(-1.1).translate(0.55, 1.25, 0.95), M.woodDark);
      add(boxGeo(0.35, 0.05, 0.25).translate(0.55, 1.1, 0.75), M.gold);
      for (const [x, n] of [[0.0, 5], [0.12, 3], [0.2, 7]]) add(cylGeo(0.04, 0.04, n * 0.012, 10).translate(x, 0.84 + n * 0.006, 0.45), M.gold);
      return new THREE.Vector3(0.05, 0.9, 0.5);
    }
    case 'scales': { // a balance on the stall's counter (the market stall is the counter), apples, a bolt of cloth, a jug
      add(boxGeo(0.3, 0.04, 0.2).translate(0.25, 1.02, 0.75), M.woodDark);
      add(cylGeo(0.025, 0.03, 0.5, 6).translate(0.25, 1.27, 0.75), M.iron);
      const beam = new THREE.Group();
      beam.position.set(0.25, 1.52, 0.75);
      holder.add(beam);
      const bm = new THREE.Mesh(boxGeo(0.62, 0.025, 0.025), M.iron);
      beam.add(bm);
      const pans = [-1, 1].map((s) => {
        const pan = new THREE.Group();
        pan.position.x = s * 0.3;
        beam.add(pan);
        const cord = new THREE.Mesh(cylGeo(0.006, 0.006, 0.22, 4).translate(0, -0.11, 0), M.iron);
        const dish = new THREE.Mesh(cylGeo(0.11, 0.07, 0.03, 12).translate(0, -0.23, 0), M.gold);
        pan.add(cord, dish);
        return pan;
      });
      const apple = new THREE.Mesh(potatoes ? new THREE.SphereGeometry(0.05, 7, 5).scale(1.3, 0.85, 1).translate(0, -0.19, 0) : new THREE.SphereGeometry(0.05, 8, 6).translate(0, -0.18, 0), potatoes ? M.potato : M.clothRed);
      pans[0].add(apple);
      anim.push((t, c) => {
        beam.rotation.z = 0.16 * Math.sin(c * Math.PI * 2);
        for (const p of pans) p.rotation.z = -beam.rotation.z; // the pans hang straight down
      });
      if (potatoes) { // a heap of potatoes on the counter, an open sack of them on the ground and another heap beside it
        potatoHeap(add, M, -0.3, 1.0, 0.8, 3, 4);
        add(cylGeo(0.26, 0.3, 0.6, 10).translate(-0.75, 0.3, 1.25), M.hay);
        potatoHeap(add, M, -0.75, 0.58, 1.25, 3, 3, 0.06);
        potatoHeap(add, M, -0.2, 0, 1.45, 4, 5, 0.07);
      } else {
        for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.06, 8, 6).translate(-0.35 + (i % 3) * 0.12, 1.06 + Math.floor(i / 3) * 0.08, 0.7 + (i % 2) * 0.08), M.clothRed);
      }
      add(cylGeo(0.06, 0.08, 0.22, 8).translate(0.65, 1.11, 0.95), M.clay);
      return new THREE.Vector3(0.1, 1.1, 0.7);
    }
    case 'dough': { // a table with a lump of dough that squashes under the hands
      add(boxGeo(1.4, 0.08, 0.7).translate(0, 0.8, 0.62), M.wood);
      for (const x of [-0.6, 0.6]) add(boxGeo(0.08, 0.8, 0.6).translate(x, 0.4, 0.62), M.woodDark);
      add(new THREE.SphereGeometry(0.24, 10, 8).scale(1, 1.25, 0.8).translate(-1.0, 0.28, 0.1), M.hay); // flour sack
      const dough = add(new THREE.SphereGeometry(0.2, 12, 8).scale(1.3, 0.5, 1).translate(0, 0, 0), M.clothIvory);
      dough.position.set(-0.05, 0.88, 0.55);
      anim.push((t, c, swing) => { dough.scale.set(1 + 0.15 * swing, 1 - 0.3 * swing, 1 + 0.1 * swing); });
      return new THREE.Vector3(0, 0.9, 0.55);
    }
    case 'quern': { // a hand mill: the top stone turns round on the bottom one
      add(cylGeo(0.36, 0.42, 0.5, 12).translate(0, 0.25, 0.62), M.wood);
      add(cylGeo(0.33, 0.33, 0.1, 14).translate(0, 0.55, 0.62), M.stone);
      const top = new THREE.Group();
      top.position.set(0, 0.65, 0.62);
      holder.add(top);
      top.add(Object.assign(new THREE.Mesh(cylGeo(0.32, 0.32, 0.1, 14), M.stone), { castShadow: true }));
      top.add(Object.assign(new THREE.Mesh(cylGeo(0.025, 0.025, 0.3).translate(0.24, 0.18, 0), M.woodDark), { castShadow: true }));
      for (let i = 0; i < 3; i++) add(new THREE.SphereGeometry(0.27, 10, 8).scale(1, 1.2, 0.8).translate(0.95 + i * 0.25, 0.3, 0.2 - i * 0.2), M.clothIvory);
      anim.push((t, c) => { top.rotation.y = -c * Math.PI * 2; });
      return new THREE.Vector3(0, 0.72, 0.62);
    }
    case 'butts': { // an archery target on a stand a few metres away (inside the croft), along the line the archer shoots
      const d = new THREE.Vector3(-Math.cos(1.3), 0, Math.sin(1.3));
      const c = new THREE.Vector3(-0.26, 1.35, 0.92).addScaledVector(d, 3.3);
      const face = new THREE.Group();
      face.position.copy(c);
      face.rotation.y = Math.atan2(d.x, d.z);
      holder.add(face);
      const ring = (r, m, z) => face.add(Object.assign(new THREE.Mesh(cylGeo(r, r, 0.02, 20).rotateX(Math.PI / 2).translate(0, 0, z), m), { castShadow: true }));
      face.add(Object.assign(new THREE.Mesh(cylGeo(0.6, 0.6, 0.25, 20).rotateX(Math.PI / 2).translate(0, 0, 0.05), M.hay), { castShadow: true }));
      ring(0.45, M.clothIvory, -0.08); ring(0.3, M.clothRed, -0.09); ring(0.14, M.gold, -0.1);
      for (const x of [-0.45, 0.45]) face.add(new THREE.Mesh(boxGeo(0.07, 1.4, 0.07).translate(x, -0.65, 0.2), M.woodDark));
      return c;
    }
    case 'keg': { // a barrel on a stand with a tap, ale running into the tankard
      // owner 2026-11-25: 0.3 m further than before, the hand at the tankard clear of the barrel
      add(cylGeo(0.38, 0.38, 0.9, 12).rotateX(Math.PI / 2).translate(0.3, 1.1, 1.3), M.wood);
      for (const z of [1.0, 1.6]) add(boxGeo(0.8, 0.72, 0.08).translate(0.3, 0.36, z), M.woodDark);
      add(cylGeo(0.03, 0.03, 0.18, 6).rotateX(Math.PI / 2).translate(0.3, 0.92, 0.8), M.iron);
      return new THREE.Vector3(0.3, 0.88, 0.72);
    }
    case 'vat': { // a big brewing vat, steaming
      // owner 2026-11-25: centred where the paddle goes round (the new rig's stirring arms)
      add(cylGeo(0.72, 0.62, 0.8, 16, 4, true).translate(-0.43, 0.4, 1.79), M.wood); // open at the top: the paddle goes in
      add(cylGeo(0.66, 0.66, 0.02, 16).translate(-0.43, 0.74, 1.79), new THREE.MeshStandardMaterial({ color: '#8a5a1f', roughness: 0.3 })).userData.touch = true; // the brew: the paddle goes in
      anim.push(swirl(add, '#c99a55', 0.756));
      for (let i = 0; i < 2; i++) add(new THREE.TorusGeometry(0.7 - i * 0.05, 0.02, 4, 18).rotateX(Math.PI / 2).translate(-0.43, 0.25 + i * 0.5, 1.79), M.iron);
      return new THREE.Vector3(-0.43, 0.76, 1.79);
    }
    case 'wheel': { // a potter's wheel turning; the pot on it grows taller through the shot
      add(boxGeo(0.7, 0.62, 0.7).translate(0, 0.31, 0.62), M.woodDark);
      const wheel = add(cylGeo(0.36, 0.36, 0.06, 18).translate(0, 0.65, 0), M.wood);
      wheel.position.z = 0.62;
      const pot = add(new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.3, 1).translate(0, 0.2, 0), M.clay);
      pot.position.set(0, 0.68, 0.62);
      for (let i = 0; i < 3; i++) add(new THREE.SphereGeometry(0.13, 12, 8).scale(1, 1.4, 1).translate(-1.0 + i * 0.3, 0.18, 1.1), M.clay); // finished pots
      anim.push((t) => {
        wheel.rotation.y = pot.rotation.y = t * 7;
        pot.scale.y = 0.45 + 0.55 * Math.min(1, (t % 6) / 4);
      });
      return new THREE.Vector3(0, 0.92, 0.62);
    }
    case 'ropecoil': { // a coil of rope on the quay growing as it is laid down, the line running up into the hands, a barrel
      const turns = [];
      for (let i = 0; i < 6; i++) turns.push(add(new THREE.TorusGeometry(0.34 - i * 0.01, 0.035, 6, 20).rotateX(Math.PI / 2).translate(0, 0.04 + i * 0.065, 0.7), M.hay));
      const line = add(cylGeo(0.02, 0.02, 1, 5).translate(0, 0.5, 0), M.hay);
      add(cylGeo(0.3, 0.27, 0.8, 14).translate(1.0, 0.4, 0.35), M.wood);
      add(new THREE.TorusGeometry(0.3, 0.02, 4, 16).rotateX(Math.PI / 2).translate(1.0, 0.7, 0.35), M.iron);
      anim.push((t, c) => {
        const n = 2 + Math.floor((t % 9) / 1.5); // a turn more every coil of the arms
        turns.forEach((m, i) => { m.visible = i < n; });
        line.position.set(0.25 * Math.cos(c * Math.PI * 2), 0.05 + n * 0.065, 0.7 + 0.25 * Math.sin(c * Math.PI * 2));
        line.scale.y = 1.0 - n * 0.065;
        line.rotation.x = -0.25;
      });
      return new THREE.Vector3(0, 0.3, 0.7);
    }
    case 'bollard': { // a mooring bollard in front, the line round it running back past him up to the moored ship
      add(cylGeo(0.2, 0.24, 0.6, 12).translate(0, 0.3, 0.9), M.iron);
      add(cylGeo(0.28, 0.28, 0.08, 12).translate(0, 0.62, 0.9), M.iron);
      add(new THREE.TorusGeometry(0.24, 0.04, 6, 14).rotateX(Math.PI / 2).translate(0, 0.42, 0.9), M.hay);
      add(cylGeo(0.035, 0.035, 5.0, 5).translate(0, 2.5, 0).rotateX(-Math.PI / 2 - 0.32).translate(0.55, 0.42, 0.9), M.hay); // back to the ship
      add(cylGeo(0.03, 0.03, 0.75, 5).rotateX(-1.2).translate(0, 0.62, 0.55), M.hay); // the slack end, in the hands
      return new THREE.Vector3(0, 0.5, 0.9);
    }
    case 'last': { // a low bench with a shoe on an iron last
      add(boxGeo(1.2, 0.45, 0.5).translate(0.2, 0.22, 0.65), M.wood);
      add(cylGeo(0.05, 0.06, 0.3, 8).translate(0, 0.6, 0.65), M.iron);
      add(boxGeo(0.14, 0.12, 0.34).translate(0, 0.8, 0.65), M.woodDark); // the shoe
      for (const x of [0.5, 0.72]) add(boxGeo(0.14, 0.12, 0.32).translate(x, 0.51, 0.62), M.woodDark); // a finished pair
      return new THREE.Vector3(0, 0.86, 0.65);
    }
    case 'barrel': { // a barrel standing on end; the hoop is hammered down round its top
      add(cylGeo(0.36, 0.33, 0.9, 16).translate(0, 0.45, 0.75), M.wood);
      for (const y of [0.15, 0.75]) add(new THREE.TorusGeometry(0.36, 0.02, 4, 18).rotateX(Math.PI / 2).translate(0, y, 0.75), M.iron);
      for (let i = 0; i < 3; i++) add(cylGeo(0.36, 0.36, 0.9, 14).rotateZ(Math.PI / 2).translate(1.2, 0.36 + i * 0.0, 0.2 + i * 0.75), M.wood); // finished barrels
      return new THREE.Vector3(0, 0.9, 0.75);
    }
    case 'bees': { // bees circling the Apiary's skeps in front of him (lot x 1.6, 0.8, 0)
      const bees = [];
      for (const z of [1.0, 1.8, 2.6]) for (let k = 0; k < 7; k++) { const m = add(new THREE.SphereGeometry(0.05, 10, 8).scale(0.85, 0.85, 1.35), M.gold); m.add(new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.012, 5, 14), M.iron)); bees.push({ m, z, k }); }
      anim.push((t) => {
        for (const b of bees) {
          const a = t * (2.5 + b.k * 0.4) + b.k * 1.6 + b.z * 3;
          b.m.position.set(Math.cos(a) * (0.38 + 0.05 * b.k), 0.98 + 0.05 * b.k + 0.15 * Math.sin(a * 1.7), b.z + Math.sin(a) * (0.32 + 0.05 * b.k)); b.m.rotation.y = -a;
        }
      });
      return new THREE.Vector3(0, 0.95, 0.9); // the smoke over the nearest skep
    }
    case 'hives': { // straw skeps on a bench, bees circling them
      add(boxGeo(2.0, 0.5, 0.6).translate(0, 0.25, 0.9), M.woodDark);
      const bees = [];
      for (const x of [-0.65, 0, 0.65]) {
        add(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.3, 1).translate(x, 0.5, 0.9), M.hay);
        for (let k = 0; k < 4; k++) bees.push({ m: add(new THREE.SphereGeometry(0.036, 8, 6), k % 2 ? M.gold : M.hay), x, k });
      }
      anim.push((t) => {
        for (const b of bees) {
          const a = t * (2.5 + b.k * 0.4) + b.k * 1.6 + b.x * 3;
          b.m.position.set(b.x + Math.cos(a) * (0.35 + 0.1 * b.k), 0.75 + 0.15 * Math.sin(a * 1.7), 0.9 + Math.sin(a) * (0.35 + 0.1 * b.k));
        }
      });
      return new THREE.Vector3(0, 0.95, 0.8);
    }
    case 'honey': { // owner 2026-11-17: two skeps on a bench behind a honey tub; at his right an open skep on a stand, its combs
      // showing, its straw dome on the ground beside it; bees about (cfg.carry takes a comb from the stand to the tub)
      add(boxGeo(1.7, 0.45, 0.55).translate(-0.3, 0.225, 1.55), M.woodDark);
      for (const x of [-0.75, 0.05]) add(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.3, 1).translate(x, 0.45, 1.55), M.hay);
      add(cylGeo(0.3, 0.26, 0.46, 14).translate(0, 0.23, 0.72), M.wood); // the tub, full of honey
      for (const y of [0.08, 0.4]) add(new THREE.TorusGeometry(0.29, 0.015, 4, 16).rotateX(Math.PI / 2).translate(0, y, 0.72), M.iron);
      add(cylGeo(0.27, 0.27, 0.02, 14).translate(0, 0.44, 0.72), honeyMat());
      add(boxGeo(0.5, 0.36, 0.5).translate(0.95, 0.18, 0.35), M.wood); // the open skep's stand and its combs
      // the combs he takes the one he carries from (touch: the comb in his hand may brush them, three 0.187 found 1 cm)
      for (const dz of [-0.12, 0, 0.12]) add(boxGeo(0.28, 0.24, 0.035).translate(0.95, 0.5, 0.35 + dz), honeyMat()).userData.touch = true;
      add(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.3, 1).rotateX(1.7).translate(1.35, 0.3, 1.0), M.hay);
      const bees = [];
      for (const [x, y, z] of [[-0.75, 0.75, 1.55], [0.05, 0.75, 1.55], [0.95, 0.65, 0.35], [0, 0.6, 0.72]]) for (let k = 0; k < 4; k++) bees.push({ m: add(new THREE.SphereGeometry(0.036, 8, 6), k % 2 ? M.gold : M.hay), x, y, z, k });
      anim.push((t) => {
        for (const b of bees) {
          const a = t * (2.5 + b.k * 0.4) + b.k * 1.6 + b.x * 3;
          b.m.position.set(b.x + Math.cos(a) * (0.3 + 0.1 * b.k), b.y + 0.15 * Math.sin(a * 1.7), b.z + Math.sin(a) * (0.3 + 0.1 * b.k));
        }
      });
      return new THREE.Vector3(0, 0.5, 0.72);
    }
    case 'adit': { // owner 2026-11-17: at the Mine's adit (buildings.js mine; this frame is the lot's, 2 m out from the adit along the
      // plank way): a cart of ore and the miner's mate, an ore pile beside the planks, the stones that fall onto it (cfg.adit)
      const rock = (rockMat ??= new THREE.MeshStandardMaterial({ color: '#77736b', roughness: 0.95, flatShading: true }));
      const cart = new THREE.Group(), tip = new THREE.Group();
      holder.add(cart);
      cart.add(tip);
      tip.position.set(0.45, 0.3, 0); // the cart tips over its right-hand side, onto the pile
      const part = (g, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
      part(tip, boxGeo(0.9, 0.08, 1.0), M.woodDark, -0.45, 0.04, 0);
      for (const s of [-1, 1]) { part(tip, boxGeo(0.06, 0.42, 1.0), M.wood, -0.45 + s * 0.42, 0.25, 0); part(tip, boxGeo(0.9, 0.42, 0.06), M.wood, -0.45, 0.25, s * 0.47); }
      for (const s of [-1, 1]) part(tip, boxGeo(0.92, 0.05, 0.05), M.iron, -0.45, 0.45, s * 0.47);
      const load = [[-0.62, 0.42, -0.25], [-0.3, 0.45, -0.2], [-0.5, 0.48, 0.1], [-0.22, 0.4, 0.25], [-0.65, 0.44, 0.3]].map(([x, y, z], i) => part(tip, new THREE.DodecahedronGeometry(0.13 + 0.02 * (i % 2), 0), rock, x, y, z));
      const wheels = [];
      for (const x of [-0.45, 0.45]) for (const z of [-0.32, 0.32]) wheels.push(part(cart, cylGeo(0.17, 0.17, 0.06, 10).rotateZ(Math.PI / 2), M.iron, x, 0.17, z));
      const mate = rig(M, JOBS.miner.color, { walk: true });
      holder.add(mate.root);
      // the ore pile beside the planks, and the stones that tumble onto it
      for (const [x, y, z, r] of [[1.75, 0.08, 1.75, 0.14], [1.3, 0.07, 1.8, 0.12], [1.95, 0.07, 1.1, 0.13]]) part(holder, new THREE.DodecahedronGeometry(r, 0), rock, x, y, z);
      const falling = load.map((_, i) => part(holder, new THREE.DodecahedronGeometry(0.19 + 0.03 * (i % 2), 0), rock, 0, 0, 0)); // (they stay on top: the pile grows)
      holder.userData.adit = { cart, tip, wheels, mate, load, falling };
      return new THREE.Vector3(1.5, 0.35, 1.35);
    }
    case 'bell': { // a new bronze bell hanging from a timber frame; it swings a little when struck
      add(boxGeo(0.2, 2.4, 0.2).translate(0.95, 1.2, 0.95), M.wood); // (a gallows on the far side: no post before the bell)
      add(boxGeo(1.5, 0.17, 0.18).translate(0.35, 2.36, 0.95), M.wood);
      add(boxGeo(0.12, 0.85, 0.12).rotateZ(0.8).translate(0.66, 2.05, 0.95), M.wood);
      for (const z of [-0.5, 0.5]) add(boxGeo(0.16, 0.12, 1.0).translate(0.95, 0.06, 0.95 + z), M.woodDark);
      const bell = new THREE.Group();
      bell.position.set(0, 2.22, 0.9);
      holder.add(bell);
      for (const [geo, m] of [[cylGeo(0.28, 0.55, 0.85, 18, 1).translate(0, -0.55, 0), M.gold], [cylGeo(0.06, 0.06, 0.12, 8).translate(0, -0.06, 0), M.iron]]) {
        const o = new THREE.Mesh(geo, m); o.castShadow = true; bell.add(o);
      }
      anim.push((t, c, swing) => { bell.rotation.x = 0.08 * swing * Math.sin(t * 9); });
      return new THREE.Vector3(0, 1.45, 0.4);
    }
    case 'gears': { // a bench with brass gears turning and a clock face waiting for its hands
      add(boxGeo(1.4, 0.08, 0.7).translate(0, 0.8, 0.62), M.wood);
      for (const x of [-0.6, 0.6]) add(boxGeo(0.08, 0.8, 0.6).translate(x, 0.4, 0.62), M.woodDark);
      const gears = [[-0.35, 0.16, 1], [-0.1, 0.1, -1.6], [0.32, 0.13, 1.2]].map(([x, r, k]) => {
        const g = add(cylGeo(r, r, 0.03, 12), M.gold);
        g.position.set(x, 0.86, 0.6);
        return { g, k };
      });
      add(cylGeo(0.22, 0.22, 0.03, 20).rotateX(Math.PI / 2).translate(0.58, 1.08, 0.9), M.clothIvory); // clear of the tongs
      anim.push((t) => { for (const { g, k } of gears) g.rotation.y = t * k; });
      return new THREE.Vector3(0, 0.9, 0.55);
    }
    case 'rats': { // rats running round in front of the rat catcher, never caught
      const rats = [0, 1, 2].map(() => { const r = rat().g; r.scale.setScalar(1.1); holder.add(r); return r; });
      anim.push((t) => rats.forEach((r, i) => {
        const a = t * 2.2 + i * 2.1;
        r.position.set(Math.cos(a) * 0.7, 0.012 * Math.abs(Math.sin(t * 22 + i)), 1.0 + Math.sin(a) * 0.5);
        r.rotation.y = -a; // running round the circle
      }));
      add(cylGeo(0.3, 0.35, 0.5, 10).translate(1.2, 0.25, 0.4), M.wood); // a barrel they live under
      return new THREE.Vector3(0, 0.1, 1.0);
    }
    case 'chimney': { // a tall chimney stack at the croft's corner, the brush pushed into its top
      // under the brush head halfway through the push (the right arm at -2.55, the pole 2.25 m on from the hand)
      add(boxGeo(0.8, 3.4, 0.8).translate(0.3, 1.7, 1.65), M.stone);
      add(boxGeo(0.95, 0.15, 0.95).translate(0.3, 3.45, 1.65), M.stoneDark);
      return new THREE.Vector3(0.3, 3.6, 1.65);
    }
    case 'falcon': { // a perch; the falcon flies off the glove, circles low in front of the falconer and comes back
      // (owner 2026-10-23: always in the picture: a big bird, a small loop at head height, one flight per cycle)
      add(boxGeo(0.1, 1.5, 0.1).translate(-1.0, 0.75, 0.4), M.woodDark);
      add(boxGeo(0.5, 0.06, 0.06).translate(-1.0, 1.5, 0.4), M.woodDark);
      const F = handFalcon(), bird = F.bird;
      holder.add(bird);
      const glove = new THREE.Vector3(-0.3, 1.47, 0.66), C0 = new THREE.Vector3(0.1, 2.4, 1.95), R = 1.25;
      const loop = (a) => new THREE.Vector3(C0.x - Math.sin(a) * R, C0.y + 0.35 * Math.sin(a), C0.z - Math.cos(a) * R);
      const ahead = (a) => Math.atan2(-Math.cos(a), Math.sin(a)); // the way the loop goes, as a yaw
      anim.push((t, c) => {
        const u = c - Math.floor(c);
        let flap = 1, glide = 0;
        if (u < 0.14) { bird.position.copy(glove); bird.rotation.y = 0; flap = 0; }
        else if (u < 0.28) { const k = ease((u - 0.14) / 0.14); bird.position.copy(glove).lerp(loop(0), k); bird.rotation.y = ahead(0) * k; }
        else if (u < 0.8) { const a = ((u - 0.28) / 0.52) * Math.PI * 2; bird.position.copy(loop(a)); bird.rotation.y = ahead(a); glide = Math.sin(a * 2) > 0.3 ? 1 : 0; }
        else { const k = ease((u - 0.8) / 0.2); bird.position.copy(loop(Math.PI * 2)).lerp(glove, k); bird.rotation.y = ahead(0) * (1 - k); glide = 1; }
        bird.rotation.z = u >= 0.28 && u < 0.8 ? 0.35 : 0; // banking into the turn
        F.flap(t, glide ? 0 : flap, 1 - ease(Math.min(1, Math.max(0, (u - 0.13) / 0.05))) + ease(Math.min(1, Math.max(0, (u - 0.95) / 0.05)))); // shut and upright on the glove
      });
      return new THREE.Vector3(-0.3, 1.5, 0.66);
    }
    case 'cauldron': { // a pot on a tripod over a fire, the stew steaming
      // owner 2026-11-25: centred where the paddle goes round (the new rig's stirring arms)
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + 1.05; // (no leg before the pot)
        add(cylGeo(0.025, 0.025, 0.8, 5).translate(0, 0.4, 0).rotateZ(Math.cos(a) * 0.3).rotateX(-Math.sin(a) * 0.3).translate(-0.43 + Math.cos(a) * 0.8, 0, 1.79 + Math.sin(a) * 0.8), M.iron);
      }
      add(cylGeo(0.5, 0.38, 0.4, 16, 4, true).translate(-0.43, 0.57, 1.79), M.iron); // open at the top: the paddle goes in
      add(cylGeo(0.47, 0.47, 0.02, 16).translate(-0.43, 0.74, 1.79), M.clay).userData.touch = true; // the stew: the paddle goes in
      for (let i = 0; i < 4; i++) add(cylGeo(0.05, 0.06, 0.6, 6).rotateZ(Math.PI / 2).rotateY(i * 0.8).translate(-0.43, 0.08, 1.79), M.woodDark);
      add(new THREE.ConeGeometry(0.25, 0.35, 8).translate(-0.43, 0.25, 1.79), new THREE.MeshBasicMaterial({ color: '#ff9a3c' }));
      { // flames that lick the pot, and the stew that goes round with the paddle
        const hot = [new THREE.MeshBasicMaterial({ color: '#ff7a1e' }), new THREE.MeshBasicMaterial({ color: '#ffc14a' })], fl = Array.from({ length: 9 }, (_, i) => { const a = i * 0.698, m = add(new THREE.ConeGeometry(0.07, 0.4, 7).translate(0, 0.2, 0), hot[i % 2]); m.castShadow = false; m.position.set(-0.43 + 0.38 * Math.cos(a), 0.08, 1.79 + 0.38 * Math.sin(a)); m.rotation.set(0.22 * Math.sin(a), 0, -0.22 * Math.cos(a)); return m; });
        const sw = swirl(add, '#e08a52', 0.755); anim.push((t) => { fl.forEach((m, i) => m.scale.set(1, 0.75 + 0.45 * Math.abs(Math.sin(t * (6 + i % 4) + i * 2)), 1)); sw(t); });
      }
      return new THREE.Vector3(-0.43, 0.77, 1.79);
    }
    case 'deer': { // a straw deer for practice, side on a few metres away, a red mark on its flank
      const d = new THREE.Vector3(-Math.cos(1.3), 0, Math.sin(1.3));
      const c = new THREE.Vector3(-0.26, 1.0, 0.92).addScaledVector(d, 2.1);
      const deer = new THREE.Group();
      deer.position.copy(c);
      deer.rotation.y = Math.atan2(d.x, d.z);
      holder.add(deer);
      const part = (geo, m) => deer.add(Object.assign(new THREE.Mesh(geo, m), { castShadow: true }));
      part(cylGeo(0.24, 0.24, 1.0, 12).rotateZ(Math.PI / 2), M.hay);
      part(cylGeo(0.09, 0.11, 0.55, 8).rotateZ(0.6).translate(-0.55, 0.32, 0), M.hay); // the head toward the archer's side
      part(new THREE.SphereGeometry(0.13, 10, 8).scale(1.5, 0.9, 0.9).translate(-0.78, 0.58, 0), M.hay);
      for (const s of [-1, 1]) {
        part(cylGeo(0.015, 0.02, 0.35, 5).rotateX(s * 0.35).translate(-0.72, 0.82, s * 0.06), M.woodDark); // antlers
        part(cylGeo(0.012, 0.012, 0.16, 5).rotateZ(-0.8).rotateX(s * 0.35).translate(-0.66, 0.92, s * 0.1), M.woodDark);
      }
      for (const [x, z] of [[-0.38, -0.12], [-0.38, 0.12], [0.38, -0.12], [0.38, 0.12]]) part(boxGeo(0.06, 0.8, 0.06).translate(x, -0.6, z), M.woodDark);
      part(cylGeo(0.12, 0.12, 0.02, 14).rotateX(Math.PI / 2).translate(0, 0, -0.245), M.clothRed);
      return c;
    }
    case 'butchery': { // a chopping block with a ham on it, a rack of sausages and a ham hanging behind
      add(cylGeo(0.4, 0.46, 0.55, 12).translate(0, 0.27, 0.75), M.wood);
      add(new THREE.SphereGeometry(0.2, 10, 8).scale(1.4, 0.8, 1).translate(0.05, 0.68, 0.75), M.clay);
      for (const x of [-0.9, 0.9]) add(boxGeo(0.08, 2.0, 0.08).translate(x, 1.0, 1.6), M.woodDark);
      add(boxGeo(1.9, 0.07, 0.07).translate(0, 1.95, 1.6), M.woodDark);
      for (let k = 0; k < 5; k++) for (let i = 0; i < 3; i++) add(cylGeo(0.05, 0.05, 0.2, 8).translate(-0.6 + k * 0.3, 1.78 - i * 0.22, 1.6), M.clay);
      add(new THREE.SphereGeometry(0.2, 10, 8).scale(0.9, 1.5, 0.9).translate(0.75, 1.45, 1.6), M.clay); // a ham on a hook
      add(boxGeo(0.9, 0.75, 0.5).translate(-1.3, 0.37, 0.4), M.wood); // the meat box
      return new THREE.Vector3(0, 0.82, 0.75);
    }
    case 'trebuchet': { // a model trebuchet on a trestle; the arm throws a turnip now and then
      add(boxGeo(1.6, 0.08, 0.6).translate(0, 0.55, 0.8), M.wood);
      for (const x of [-0.7, 0.7]) add(boxGeo(0.08, 0.55, 0.5).translate(x, 0.27, 0.8), M.woodDark);
      // owner 2026-11-25: the model at the trestle's left end, the mallet's peg at its right end clear of the frames
      for (const z of [-0.2, 0.2]) for (const s of [-1, 1]) add(boxGeo(0.05, 0.75, 0.05).rotateZ(s * 0.3).translate(-0.3 + s * 0.12, 0.92, 0.8 + z), M.woodDark); // the A-frames
      const arm = new THREE.Group();
      arm.position.set(-0.3, 1.25, 0.8);
      holder.add(arm);
      arm.add(Object.assign(new THREE.Mesh(boxGeo(1.1, 0.04, 0.04).translate(0.25, 0, 0), M.woodDark), { castShadow: true }));
      arm.add(Object.assign(new THREE.Mesh(boxGeo(0.14, 0.14, 0.14).translate(-0.3, -0.08, 0), M.stoneDark), { castShadow: true }));
      const turnip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M.clothIvory);
      holder.add(turnip);
      anim.push((t) => {
        const u = (t % 4.5) / 4.5;
        arm.rotation.z = u < 0.08 ? -0.7 + (u / 0.08) * 2.2 : 1.5 - Math.min(1, (u - 0.08) / 0.5) * 2.2; // a fast throw, then wound back
        turnip.visible = u < 0.45;
        if (u < 0.08) turnip.position.set(0.25 + Math.cos(arm.rotation.z) * 0.8, 1.25 + Math.sin(arm.rotation.z) * 0.8, 0.8);
        else { const k = (u - 0.08) / 0.37; turnip.position.set(-0.2 - k * 3.0, 2.0 + 2.2 * k - 4.5 * k * k, 0.8 + k * 2.0); }
      });
      return new THREE.Vector3(0, 0.6, 0.6);
    }
    case 'flock': { // sheep grazing in front of the shepherd
      const flock = [[0.6, 1.8, 0.4], [-0.7, 2.3, -0.6], [0.1, 3.0, 2.4], [1.3, 2.7, 1.2]].map(([x, z, yaw], i) => {
        const s = sheep(M);
        s.g.position.set(x, 0, z);
        s.g.rotation.y = yaw;
        holder.add(s.g);
        return { ...s, ph: i * 1.7 };
      });
      anim.push((t) => flock.forEach((s) => { s.head.rotation.x = 0.55 + 0.25 * Math.sin(t * 1.3 + s.ph); }));
      return new THREE.Vector3(0, 1.2, 0.8);
    }
    case 'hide': { // the tanner's beam: a hide over a sloping log, a soaking tub and a hide drying on a frame
      // the beam slopes down away from the tanner; the hide lies over its upper half
      add(cylGeo(0.14, 0.16, 1.5, 10).rotateX(-1.0).translate(0, 0.45, 1.0), M.wood);
      add(cylGeo(0.17, 0.19, 0.8, 10).translate(0, 0.35, 0).rotateX(-1.0).translate(0, 0.45, 1.0), M.soil);
      add(boxGeo(0.5, 0.35, 0.08).translate(0, 0.17, 1.65), M.woodDark);
      add(cylGeo(0.45, 0.4, 0.6, 14).translate(1.3, 0.3, 0.6), M.wood);
      add(cylGeo(0.42, 0.42, 0.02, 14).translate(1.3, 0.56, 0.6), M.stoneDark);
      for (const x of [1.2, 2.2]) add(boxGeo(0.07, 1.8, 0.07).translate(x, 0.9, 1.9), M.woodDark); // the drying frame, behind
      for (const y of [0.35, 1.7]) add(boxGeo(1.1, 0.06, 0.06).translate(1.7, y, 1.9), M.woodDark);
      add(boxGeo(0.85, 1.2, 0.02).translate(1.7, 1.02, 1.9), M.soil);
      // owner 2026-10-23: a long rack of hides drying behind the tanner, stretched on frames, a few hung over a pole
      const hides = [M.soil, M.gear, M.clay];
      for (let i = 0; i < 4; i++) {
        const x = -1.9 + i * 1.15, z = -1.5 - (i % 2) * 0.25;
        for (const dx of [-0.5, 0.5]) add(boxGeo(0.07, 2.0, 0.07).translate(x + dx, 1.0, z), M.woodDark);
        for (const y of [0.4, 1.9]) add(boxGeo(1.1, 0.06, 0.06).translate(x, y, z), M.woodDark);
        add(boxGeo(0.82, 1.3 - (i % 3) * 0.12, 0.02).translate(x, 1.15, z), hides[i % 3]);
        for (let k = 0; k < 4; k++) add(cylGeo(0.006, 0.006, 0.16, 3).rotateZ(Math.PI / 2).translate(x + (k < 2 ? -0.47 : 0.47), 0.75 + (k % 2) * 0.75, z), M.clothIvory); // the lacing
      }
      add(boxGeo(4.4, 0.07, 0.07).translate(-0.2, 1.7, -2.6), M.woodDark);
      for (const x of [-2.4, 2.0]) add(boxGeo(0.08, 1.7, 0.08).translate(x, 0.85, -2.6), M.woodDark);
      for (let i = 0; i < 3; i++) add(boxGeo(0.7, 0.02, 0.9).rotateX(Math.PI / 2).translate(-1.3 + i * 1.3, 1.25, -2.6), hides[(i + 1) % 3]);
      return new THREE.Vector3(0, 0.82, 0.5);
    }
    case 'busk': { // a hat for coins in front, two listeners a few steps off, one clapping
      add(cylGeo(0.18, 0.14, 0.1, 10).translate(0.5, 0.05, 1.1), M.gear);
      for (let i = 0; i < 4; i++) add(cylGeo(0.03, 0.03, 0.01, 8).translate(0.45 + i * 0.04, 0.1, 1.08), M.gold);
      const fans = [[1.2, 0.62, '#3f5a7a'], [1.25, -0.4, '#8a6a3a']].map(([x, z, color], i) => {
        const P = rig(M, color);
        P.root.position.set(x, 0, z);
        P.root.rotation.y = Math.atan2(-x, -z);
        holder.add(P.root);
        return { P, i };
      });
      anim.push((t) => fans.forEach(({ P, i }) => {
        if (i === 0) { const k = Math.abs(Math.sin(t * 6)); P.r.g.rotation.set(-1.2, 0, -0.35 + 0.25 * k); P.l.g.rotation.set(-1.2, 0, 0.35 - 0.25 * k); } // clapping
        else { P.r.g.rotation.set(-0.15, 0, 0); P.l.g.rotation.set(-0.15, 0, 0); }
        P.body.rotation.z = 0.05 * Math.sin(t * 2.2 + i * 2);
      }));
      return new THREE.Vector3(0, 1.2, 0.4);
    }
    case 'doorstep': { // a house front with an open door; the householder in the doorway holds out a purse, now and then
      // the front faces halfway between the tax collector and the camera (which stands off to his right, `turn` 1.1)
      const front = new THREE.Group();
      front.position.set(0.1, 0, 1.75);
      front.rotation.y = Math.atan2(-0.85, -0.53);
      holder.add(front);
      const put = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; front.add(m); };
      put(boxGeo(3.4, 3.0, 0.25).translate(0, 1.5, -0.2), M.plaster);
      for (const x of [-1.6, 1.6]) put(boxGeo(0.18, 3.0, 0.3).translate(x, 1.5, -0.2), M.woodDark);
      put(boxGeo(3.4, 0.18, 0.3).translate(0, 2.95, -0.2), M.woodDark);
      put(boxGeo(1.1, 2.0, 0.3).translate(0, 1.0, -0.19), M.woodDark); // the doorway
      { const leaf = new THREE.Mesh(boxGeo(0.95, 1.95, 0.08).translate(0.475, 0, 0), M.wood); leaf.position.set(0.58, 0.98, 0.0); leaf.rotation.y = -0.5; leaf.castShadow = true; front.add(leaf); } // the door, swung open on the far side: the purse is seen going from hand to hand (the critic, 2026-12-24)
      put(boxGeo(1.3, 0.12, 0.5).translate(0, 0.06, 0.2), M.stone); // the step
      put(boxGeo(0.6, 0.5, 0.06).translate(1.05, 1.9, -0.05), M.woodDark); // a window
      const H = rig(M, '#8a6a3a');
      H.root.position.set(0, 0.12, 0.15);
      front.add(H.root);
      const purse = toolGeo('sack', M);
      purse.scale.setScalar(0.55);
      H.r.hand.add(purse);
      anim.push((t) => { const k = 0.5 + 0.5 * Math.sin(t * 1.4); H.r.g.rotation.set(-0.5 - 0.9 * k, 0, 0); H.l.g.rotation.set(-0.2, 0, 0); });
      return new THREE.Vector3(0, 1.2, 0.4);
    }
    case 'goodscart': { // a cart in front, loaded with crates and a barrel; sacks and crates stacked behind on the left
      add(boxGeo(1.3, 0.08, 1.8).translate(0.15, 0.62, 1.55), M.woodDark);
      for (const s of [-1, 1]) add(boxGeo(0.05, 0.32, 1.8).translate(0.15 + s * 0.63, 0.8, 1.55), M.woodDark);
      for (const s of [-1, 1]) {
        add(new THREE.TorusGeometry(0.44, 0.045, 6, 16).rotateY(Math.PI / 2).translate(0.15 + s * 0.76, 0.44, 1.6), M.woodDark);
        add(cylGeo(0.06, 0.06, 0.1, 8).rotateZ(Math.PI / 2).translate(0.15 + s * 0.76, 0.44, 1.6), M.iron);
      }
      for (const s of [-1, 1]) add(cylGeo(0.03, 0.03, 1.2, 6).rotateX(Math.PI / 2 - 0.25).translate(0.15 + s * 0.45, 0.45, 0.35), M.woodDark);
      for (const [x, z, m] of [[-0.25, 1.95, M.wood], [0.45, 1.2, M.woodDark], [0.05, 2.2, M.wood]]) add(boxGeo(0.45, 0.4, 0.45).translate(x, 0.86, z), m);
      add(cylGeo(0.22, 0.22, 0.5, 12).translate(0.45, 0.91, 1.95), M.wood);
      if (potatoes) { potatoHeap(add, M, 0.15, 0.66, 1.55, 3, 4, 0.08); potatoHeap(add, M, -1.45, 0.45, 0.45, 3, 3, 0.06); } // the crates full of potatoes
      for (const [x, y, z] of [[-1.4, 0.2, -0.6], [-1.4, 0.2, -0.1], [-1.4, 0.55, -0.35], [-1.85, 0.2, -0.35]]) add(new THREE.SphereGeometry(0.26, 10, 8).scale(1, 0.8, 0.9).translate(x, y, z), M.hay);
      add(boxGeo(0.5, 0.45, 0.5).translate(-1.45, 0.22, 0.45), M.wood);
      return new THREE.Vector3(0.15, 0.95, 1.45);
    }
    case 'grindstone': { // a grindstone on a wooden frame, turned by a treadle; a bucket of water beside it
      for (const s of [-1, 1]) add(boxGeo(0.08, 1.3, 0.08).translate(s * 0.3, 0.65, 1.4), M.woodDark);
      add(boxGeo(0.7, 0.08, 0.9).translate(0, 0.2, 1.4), M.woodDark);
      add(cylGeo(0.03, 0.03, 0.7, 6).rotateZ(Math.PI / 2).translate(0, 1.04, 1.4), M.iron);
      const wheel = new THREE.Mesh(cylGeo(0.38, 0.38, 0.12, 18).rotateZ(Math.PI / 2), M.stone);
      wheel.position.set(0, 0.72, 1.4);
      wheel.castShadow = true;
      holder.add(wheel);
      wheel.add(new THREE.Mesh(boxGeo(0.14, 0.05, 0.6), M.stoneDark)); // a mark, so the turning shows
      add(cylGeo(0.18, 0.15, 0.3, 10).translate(0.65, 0.15, 1.5), M.wood);
      anim.push((t) => { wheel.rotation.x = -t * 7; });
      return new THREE.Vector3(0, 1.1, 1.4); // owner 2026-11-25: under the axe's blade (the new rig)
    }
    case 'kids': // two children watching, one clapping, one jumping
    case 'crowd': { // a few listeners gathered round, nodding (the square, or the priest's flock)
      const kids = kind === 'kids';
      // off to the side away from the camera (it stands on the worker's -x side), as for the busker
      const spots = kids ? [[1.5, 1.2, '#c85a3a'], [2.2, 0.1, '#4a7ac2']] : [[1.3, 1.3, '#3f5a7a'], [2.0, 0.3, '#8a6a3a'], [1.8, 2.1, '#5d6b35']];
      const people = spots.map(([x, z, color], i) => {
        const P = rig(M, color);
        if (kids) P.root.scale.setScalar(0.62);
        P.root.position.set(x, 0, z);
        P.root.rotation.y = Math.atan2(-x, -z);
        holder.add(P.root);
        return { P, i };
      });
      anim.push((t) => people.forEach(({ P, i }) => {
        if (kids && i === 0) { const k = Math.abs(Math.sin(t * 6)); P.r.g.rotation.set(-1.2, 0, -0.35 + 0.25 * k); P.l.g.rotation.set(-1.2, 0, 0.35 - 0.25 * k); }
        else if (kids) { P.root.position.y = 0.18 * Math.abs(Math.sin(t * 4.5)); P.r.g.rotation.set(-2.6, 0, 0); P.l.g.rotation.set(-2.6, 0, 0); }
        else { P.r.g.rotation.set(-0.15, 0, 0); P.l.g.rotation.set(-0.15, 0, 0); P.head.rotation.x = 0.12 * Math.sin(t * 2 + i * 1.7); }
        P.body.rotation.z = 0.04 * Math.sin(t * 2.2 + i * 2);
      }));
      return new THREE.Vector3(0, 1.2, 0.4);
    }
    case 'school': { // a slate on an easel beside the teacher, two children on a bench in front, looking at it
      for (const s of [-1, 1]) add(boxGeo(0.06, 1.5, 0.06).rotateX(s * 0.15).translate(0.9, 0.75, 0.55 + s * 0.12), M.woodDark);
      add(boxGeo(0.9, 0.65, 0.04).rotateY(-0.5).translate(0.95, 1.35, 0.6), M.stoneDark);
      for (const [x, y] of [[0.8, 1.45], [1.0, 1.3], [0.9, 1.2]]) add(boxGeo(0.18, 0.02, 0.01).rotateY(-0.5).translate(x, y, 0.58), M.clothIvory);
      add(boxGeo(0.3, 0.08, 1.4).translate(2.1, 0.4, 0.9), M.wood);
      for (const z of [0.3, 1.5]) add(boxGeo(0.28, 0.4, 0.08).translate(2.1, 0.2, z), M.woodDark);
      const kids = [[0.55, '#c85a3a'], [1.25, '#4a7ac2']].map(([z, color], i) => {
        const P = rig(M, color, { seated: true });
        P.root.scale.setScalar(0.62);
        P.root.position.set(2.05, 0.12, z);
        P.root.rotation.y = -Math.PI / 2 - 0.3;
        holder.add(P.root);
        return { P, i };
      });
      anim.push((t) => kids.forEach(({ P, i }) => { P.r.g.rotation.set(i === 0 && Math.sin(t * 0.9) > 0.6 ? -2.8 : -0.4, 0, 0); P.head.rotation.x = 0.1 * Math.sin(t * 1.3 + i); }));
      return new THREE.Vector3(0.9, 1.3, 0.6);
    }
    case 'ponder': { // a stone seat with scrolls and an oil lamp on it, a scroll open on the ground
      add(boxGeo(1.0, 0.45, 0.5).translate(0.2, 0.22, 1.2), M.stone);
      for (const [x, r0] of [[0.0, 0.07], [0.2, 0.06], [0.42, 0.065]]) add(cylGeo(r0, r0, 0.4, 8).rotateZ(Math.PI / 2).translate(x, 0.52, 1.15), M.clothIvory);
      add(cylGeo(0.06, 0.08, 0.08, 8).translate(0.55, 0.5, 1.3), M.clay);
      add(new THREE.ConeGeometry(0.025, 0.07, 6).translate(0.55, 0.58, 1.3), M.flame);
      add(boxGeo(0.5, 0.01, 0.35).translate(-0.7, 0.01, 0.9), M.clothIvory);
      return new THREE.Vector3(0, 1.2, 0.5);
    }
    case 'barberchair': { // a customer on a stool facing away, a cloth round the shoulders; a basin on a stand, a mirror
      add(cylGeo(0.22, 0.24, 0.45, 10).translate(0, 0.22, 0.75), M.wood);
      const C = rig(M, '#6f7d4a', { seated: true });
      C.root.position.set(0, 0.0, 0.85);
      holder.add(C.root);
      add(cylGeo(0.24, 0.3, 0.28, 12, 1, true).translate(0, 0.9, 0.85), M.clothIvory); // the cloth
      add(cylGeo(0.05, 0.05, 0.85, 6).translate(0.85, 0.42, 0.6), M.woodDark);
      add(cylGeo(0.25, 0.18, 0.12, 12).translate(0.85, 0.9, 0.6), M.iron); // the basin
      // the mirror on a post, off to the customer's side and turned to him: in front of him it hid the shave from the camera
      add(boxGeo(0.45, 0.6, 0.04).rotateY(0.9).translate(-0.8, 1.25, 1.35), M.iron);
      add(boxGeo(0.06, 1.0, 0.06).translate(-0.82, 0.5, 1.37), M.woodDark);
      anim.push((t) => { C.head.rotation.y = 0.15 * Math.sin(t * 0.7); });
      return new THREE.Vector3(0, 1.35, 0.75);
    }
    case 'armillary': { // an armillary sphere on a stand turning slowly, a table with a star chart
      add(cylGeo(0.05, 0.08, 0.9, 8).translate(0.2, 0.45, 0.85), M.woodDark);
      const sphere = new THREE.Group();
      sphere.position.set(0.2, 1.32, 0.85); sphere.scale.setScalar(1.45);
      holder.add(sphere);
      for (const [rx, rz] of [[0, 0], [Math.PI / 2, 0], [0.4, Math.PI / 2], [Math.PI / 2, 0.41]]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.015, 6, 28), M.gold);
        ring.rotation.set(rx, 0, rz);
        sphere.add(ring);
      }
      sphere.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), M.clothBlue));
      anim.push((t) => { sphere.rotation.y = t * 0.6; });
      add(boxGeo(1.0, 0.06, 0.6).translate(-0.8, 0.78, 0.9), M.wood);
      for (const x of [-1.2, -0.4]) add(boxGeo(0.06, 0.76, 0.5).translate(x, 0.38, 0.9), M.woodDark);
      add(boxGeo(0.7, 0.01, 0.45).translate(-0.8, 0.82, 0.9), M.clothBlue); // the chart
      for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(0.012, 5, 4).translate(-1.08 + (i * 0.37) % 0.6, 0.83, 0.72 + ((i * 0.23) % 0.38)), M.gold);
      return new THREE.Vector3(0.2, 1.3, 0.6);
    }
    case 'stable': { // a brown horse side on, being brushed; a hay bale and a bucket
      const horse = new THREE.Group();
      horse.position.set(0.74, 0, 0.2); // clear of the brushing arm
      holder.add(horse);
      const coat = (horseCoat ??= new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.85 }));
      const H = horseModel(coat, { blaze: true }); // horse.js
      horse.add(H.g);
      anim.push((t) => { H.head.rotation.x = 0.06 * Math.sin(t * 0.8); H.tail.rotation.x = 0.1 * Math.sin(t * 1.3); });
      add(boxGeo(0.7, 0.4, 0.45).translate(-0.75, 0.2, 1.75), M.hay);
      add(cylGeo(0.18, 0.15, 0.3, 10).translate(1.3, 0.15, 0.3), M.wood);
      return new THREE.Vector3(0, 1.3, 0.5);
    }
    case 'herbs': { // a herb bed edged with planks: rows of sage, lavender and camomile; a basket of cut herbs beside it
      add(boxGeo(2.4, 0.16, 1.5).translate(0, 0.08, 1.05), brown);
      for (const s of [-1, 1]) {
        add(boxGeo(2.5, 0.22, 0.06).translate(0, 0.11, 1.05 + s * 0.78), M.wood);
        add(boxGeo(0.06, 0.22, 1.6).translate(s * 1.23, 0.11, 1.05), M.wood);
      }
      const lavender = (herbPurple ??= new THREE.MeshStandardMaterial({ color: '#8a6bb8', roughness: 0.8 }));
      [0.6, 1.05, 1.5].forEach((z, row) => {
        for (let k = 0; k < 5; k++) {
          const x = -0.9 + k * 0.45 + (row % 2) * 0.12;
          add(new THREE.SphereGeometry(0.15, 7, 6).scale(1, 0.75, 1).translate(x, 0.26, z), M.greens);
          if (row === 1) for (const d of [-0.06, 0.06]) add(cylGeo(0.02, 0.025, 0.16, 5).translate(x + d, 0.42, z), lavender);
          if (row === 2) add(new THREE.SphereGeometry(0.045, 6, 5).translate(x + 0.05, 0.38, z - 0.05), M.clothIvory);
        }
      });
      add(cylGeo(0.24, 0.18, 0.26, 10).translate(-1.15, 0.13, 0.05), M.wood); // the basket
      for (const [x, z] of [[-1.2, 0.0], [-1.08, 0.1]]) add(new THREE.SphereGeometry(0.1, 6, 5).scale(1.4, 0.6, 1).translate(x, 0.28, z), M.greens);
      return new THREE.Vector3(0, 0.26, 0.6);
    }
    case 'kegcart': { // a cart of kegs at his side (he turns to it), the stack by the tavern door growing in front of him
      add(boxGeo(1.2, 0.08, 1.8).translate(1.75, 0.62, 0.35), M.woodDark);
      for (const s of [-1, 1]) add(boxGeo(0.05, 0.3, 1.8).translate(1.75 + s * 0.58, 0.8, 0.35), M.woodDark);
      for (const s of [-1, 1]) {
        add(new THREE.TorusGeometry(0.44, 0.045, 6, 16).rotateY(Math.PI / 2).translate(1.75 + s * 0.72, 0.44, 0.4), M.woodDark);
        add(cylGeo(0.06, 0.06, 0.1, 8).rotateZ(Math.PI / 2).translate(1.75 + s * 0.72, 0.44, 0.4), M.iron);
      }
      for (const s of [-1, 1]) add(cylGeo(0.03, 0.03, 1.2, 6).rotateX(Math.PI / 2 + 0.25).translate(1.75 + s * 0.4, 0.45, -0.95), M.woodDark);
      const keg = (x, y, z) => {
        add(cylGeo(0.21, 0.21, 0.44, 12).translate(x, y, z), M.wood);
        for (const d of [-0.13, 0.13]) add(new THREE.TorusGeometry(0.215, 0.015, 4, 14).rotateX(Math.PI / 2).translate(x, y + d, z), M.iron);
      };
      for (const [x, z] of [[1.5, -0.15], [2.0, 0.2], [1.5, 0.6], [2.0, 0.95]]) keg(x, 0.88, z);
      for (const [x, y, z] of [[-0.25, 0.22, 1.2], [0.25, 0.22, 1.25], [0, 0.66, 1.22]]) keg(x, y, z);
      return new THREE.Vector3(0, 0.5, 1.0);
    }
    case 'windlass': { // a windlass over a shaft in front of him: the crank turns, the rope winds on, a bucket of ore comes up
      add(cylGeo(0.75, 0.82, 0.45, 14).translate(0, 0.22, 1.55), M.stone); // the shaft's rim, dark inside
      add(cylGeo(0.62, 0.62, 0.02, 14).translate(0, 0.455, 1.55), (mineDark ??= new THREE.MeshStandardMaterial({ color: '#141210', roughness: 1 })));
      for (const z of [0.72, 2.38]) add(boxGeo(0.16, 1.3, 0.16).translate(0, 0.65, z), M.woodDark);
      const drum = new THREE.Group(), crank = new THREE.Group();
      drum.position.set(0, 1.18, 1.55);
      crank.position.set(0, 1.18, 0.6);
      holder.add(drum, crank);
      const part = (g, geo, m) => g.add(Object.assign(new THREE.Mesh(geo, m), { castShadow: true }));
      part(drum, cylGeo(0.13, 0.13, 1.6, 10).rotateX(Math.PI / 2), M.wood);
      part(drum, cylGeo(0.155, 0.155, 0.5, 10).rotateX(Math.PI / 2).translate(0, 0, 0.1), M.hay); // the rope wound on
      part(crank, boxGeo(0.05, 0.16, 0.05).translate(0, 0.08, 0), M.iron); // a short arm: the hands go round with it
      part(crank, cylGeo(0.03, 0.03, 0.2, 6).rotateX(Math.PI / 2).translate(0, 0.16, -0.1), M.woodDark); // the handle
      const rope = new THREE.Mesh(cylGeo(0.015, 0.015, 1, 4).translate(0, -0.5, 0), M.hay);
      rope.position.set(0.155, 1.18, 1.65);
      holder.add(rope);
      const bucket = new THREE.Group();
      holder.add(bucket);
      part(bucket, cylGeo(0.2, 0.16, 0.3, 10).translate(0, 0.15, 0), M.wood);
      part(bucket, new THREE.TorusGeometry(0.17, 0.012, 4, 10, Math.PI).translate(0, 0.32, 0), M.iron);
      for (const [x, z] of [[-0.06, 0], [0.07, 0.04], [0, -0.07]]) part(bucket, new THREE.DodecahedronGeometry(0.08, 0).translate(x, 0.32, z), (rockMat ??= new THREE.MeshStandardMaterial({ color: '#77736b', roughness: 0.95, flatShading: true })));
      anim.push((t, c) => {
        crank.rotation.z = drum.rotation.z = -c * Math.PI * 2;
        // up out of the dark in three seconds, then down again for the next load (always seen in a shot)
        const q = (t % 4) / 4, h = q < 0.75 ? q / 0.75 : 1 - (q - 0.75) / 0.25;
        const y = 0.1 + 0.5 * h;
        bucket.position.set(0.155, y, 1.65);
        rope.scale.y = Math.max(0.05, 1.18 - (y + 0.34));
      });
      return new THREE.Vector3(0, 1.18, 0.6);
    }
    case 'rockface': { // a wall of rough rock struck at chest height, a mine mouth framed in timber in it, a cart of stone
      const rock = (rockMat ??= new THREE.MeshStandardMaterial({ color: '#77736b', roughness: 0.95, flatShading: true }));
      const mouth = (mineDark ??= new THREE.MeshStandardMaterial({ color: '#141210', roughness: 1 }));
      // the face the pick strikes is at z 1.05 (each rock's front: z - 0.8 r)
      for (const [x, y, z, r] of [[0, 0.6, 1.49, 0.75], [-0.8, 0.5, 1.8, 0.65], [0.55, 1.45, 1.85, 0.6], [-0.4, 1.5, 1.9, 0.62], [2.3, 0.7, 1.9, 0.75], [1.5, 2.05, 2.0, 0.6]]) {
        add(new THREE.DodecahedronGeometry(r, 0).scale(1.1, 1, 0.8).rotateY(x).translate(x, y, z), rock);
      }
      add(boxGeo(0.8, 1.5, 0.1).translate(1.35, 0.75, 1.55), mouth);
      for (const x of [0.88, 1.82]) add(boxGeo(0.14, 1.7, 0.14).translate(x, 0.85, 1.45), M.woodDark);
      add(boxGeo(1.15, 0.16, 0.18).translate(1.35, 1.75, 1.45), M.woodDark);
      for (const [x, z] of [[-0.35, 0.95], [0.3, 0.85], [0.05, 0.7]]) add(new THREE.DodecahedronGeometry(0.09, 0).translate(x, 0.07, z), rock);
      add(boxGeo(0.5, 0.36, 0.7).translate(-1.35, 0.4, 0.75), M.wood); // the cart
      for (const x of [-1.62, -1.08]) for (const z of [0.5, 1.0]) add(cylGeo(0.13, 0.13, 0.06, 10).rotateZ(Math.PI / 2).translate(x, 0.13, z), M.woodDark);
      for (const [x, z] of [[-1.42, 0.6], [-1.28, 0.75], [-1.4, 0.92], [-1.3, 0.55]]) add(new THREE.DodecahedronGeometry(0.11, 0).translate(x, 0.62, z), rock);
      return new THREE.Vector3(0, 1.0, 1.05);
    }
    case 'letterdoor': { // a house front with a door; it opens, the householder in the doorway takes the letter (cfg.errand)
      const front = new THREE.Group();
      front.position.set(0.15, 0, 1.45);
      front.rotation.y = -2.45;
      holder.add(front);
      const put = (geo, mat, parent = front) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
      put(boxGeo(3.4, 3.0, 0.25).translate(0, 1.5, -0.2), M.plaster);
      for (const x of [-1.6, 1.6]) put(boxGeo(0.18, 3.0, 0.3).translate(x, 1.5, -0.2), M.woodDark);
      put(boxGeo(3.4, 0.18, 0.3).translate(0, 2.95, -0.2), M.woodDark);
      put(boxGeo(1.1, 2.0, 0.3).translate(0, 1.0, -0.19), M.woodDark); // the doorway
      put(boxGeo(1.3, 0.12, 0.5).translate(0, 0.06, 0.2), M.stone); // the step
      put(boxGeo(0.6, 0.5, 0.06).translate(1.05, 1.9, -0.05), M.woodDark); // a window
      // the house behind it (a bare wall before, like a board in the grass)
      put(boxGeo(3.3, 3.0, 2.4).translate(0, 1.5, -1.5), M.plaster); put(boxGeo(3.36, 0.35, 2.46).translate(0, 0.17, -1.5), M.stone);
      for (const x of [-1.62, 1.62]) { put(boxGeo(0.14, 3.0, 0.18).translate(x, 1.5, -2.6), M.woodDark); put(boxGeo(0.1, 0.16, 2.4).translate(x, 1.7, -1.5), M.woodDark); }
      put(gableGeo(3.9, 3.2, 1.3).translate(0, 3.0, -1.35), M.roofTile);
      const door = new THREE.Group(); // hinged at its right edge, away from the messenger
      door.position.set(0.5, 0, -0.02);
      front.add(door);
      put(boxGeo(1.0, 1.95, 0.08).translate(-0.5, 0.98, 0), M.wood, door);
      put(new THREE.SphereGeometry(0.04, 6, 5).translate(-0.88, 1.0, 0.06), M.iron, door);
      const H = rig(M, '#8a6a3a');
      H.root.position.set(0, 0.12, 0.05);
      front.add(H.root);
      const letter = toolGeo('letter', M);
      H.r.hand.add(letter);
      holder.userData.door = { door, H, letter };
      return new THREE.Vector3(0, 1.2, 0.6);
    }
    case 'litter': { // a heap of swept leaves and straw ahead of the broom, a wooden bucket beside the sweeper
      add(new THREE.SphereGeometry(0.24, 9, 6).scale(1.3, 0.35, 1).translate(0.05, 0.02, 1.3), M.hay);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4, r = 0.12 + (i % 5) * 0.09;
        add(boxGeo(0.08, 0.015, 0.05).rotateY(a).translate(0.05 + Math.cos(a) * r, 0.05, 1.3 + Math.sin(a) * r * 0.7), i % 3 ? M.hay : M.greens);
      }
      add(cylGeo(0.18, 0.15, 0.34, 10).translate(-1.0, 0.17, 0.45), M.wood);
      add(new THREE.TorusGeometry(0.17, 0.012, 4, 14).rotateX(Math.PI / 2).translate(-1.0, 0.3, 0.45), M.iron);
      return new THREE.Vector3(0, 0.05, 1.1);
    }
    case 'ramp': { // owner 2026-11-15, the Physicist: a bronze ball rolls down a long ramp on trestles past four bells hung over it,
      // set so the ball rings them at equal times (each gap longer than the one before), and drops into a bucket at the end.
      // The ramp runs beside him and away to his front (+z), across the camera's view
      const X = 0.55, top = new THREE.Vector3(X, 1.15, -0.15), low = new THREE.Vector3(X, 0.48, 1.4);
      const along = low.clone().sub(top), len = along.length(), tilt = Math.atan2(-along.y, along.z);
      const mid = top.clone().lerp(low, 0.5);
      add(boxGeo(0.2, 0.04, len + 0.1).rotateX(tilt).translate(mid.x, mid.y, mid.z), M.wood);
      for (const dx of [-0.09, 0.09]) add(boxGeo(0.025, 0.05, len + 0.1).rotateX(tilt).translate(mid.x + dx, mid.y + 0.04, mid.z), M.woodDark); // the groove's rails
      for (const k of [0.04, 0.5, 0.96]) { // the trestles
        const p = top.clone().lerp(low, k);
        for (const dx of [-0.12, 0.12]) add(boxGeo(0.05, p.y, 0.06).translate(p.x + dx, p.y / 2, p.z), M.woodDark);
        add(boxGeo(0.3, 0.05, 0.08).translate(p.x, p.y - 0.04, p.z), M.woodDark);
      }
      add(cylGeo(0.16, 0.13, 0.3, 10, 1, true).translate(low.x, 0.15, low.z + 0.2), M.wood); // the bucket the ball drops into
      add(cylGeo(0.13, 0.13, 0.02, 10).translate(low.x, 0.02, low.z + 0.2), M.woodDark);
      // the bells, at the points the ball reaches after a quarter, a half, three quarters and all of its run (distance grows as
      // time squared), each on a post behind the ramp with an arm over it
      const RUN = [0.22, 0.8]; // the part of the cycle the ball rolls in
      const bells = [0.25, 0.5, 0.75, 0.97].map((tau) => {
        const p = top.clone().lerp(low, tau * tau);
        add(boxGeo(0.05, p.y + 0.42, 0.05).translate(p.x + 0.3, (p.y + 0.42) / 2, p.z), M.woodDark);
        add(boxGeo(0.34, 0.04, 0.04).translate(p.x + 0.15, p.y + 0.4, p.z), M.woodDark);
        const g = new THREE.Group();
        g.position.set(p.x, p.y + 0.38, p.z);
        holder.add(g);
        const bell = new THREE.Mesh(cylGeo(0.025, 0.065, 0.1, 10).translate(0, -0.08, 0), M.gold);
        bell.castShadow = true;
        g.add(bell);
        return { g, at: RUN[0] + tau * (RUN[1] - RUN[0]) };
      });
      // a little table on his other side with an hourglass and an open book of figures
      add(boxGeo(0.45, 0.05, 0.6).translate(-0.15, 0.72, -0.85), M.wood);
      for (const [x, z] of [[-0.33, -1.1], [0.03, -1.1], [-0.33, -0.6], [0.03, -0.6]]) add(boxGeo(0.05, 0.72, 0.05).translate(x, 0.36, z), M.woodDark);
      add(boxGeo(0.24, 0.02, 0.34).translate(-0.15, 0.755, -0.9), M.clothIvory);
      for (const [y, flip] of [[0.83, 0], [0.93, 1]]) add(new THREE.ConeGeometry(0.05, 0.1, 10).rotateX(flip ? 0 : Math.PI).translate(-0.1, y, -0.65), M.clothIvory);
      for (const y of [0.765, 0.995]) add(cylGeo(0.065, 0.065, 0.02, 10).translate(-0.1, y, -0.65), M.woodDark);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), M.gold);
      ball.castShadow = true;
      holder.add(ball);
      const up = new THREE.Vector3(0, Math.cos(tilt), Math.sin(tilt)).multiplyScalar(0.085);
      anim.push((t, c) => {
        const u = c - Math.floor(c);
        if (u < RUN[0]) ball.position.copy(top).add(up); // held at the top of the ramp
        else if (u < RUN[1]) { const tau = (u - RUN[0]) / (RUN[1] - RUN[0]); ball.position.copy(top).lerp(low, tau * tau).add(up); }
        else { const k = Math.min(1, (u - RUN[1]) / 0.05); ball.position.set(low.x, low.y + 0.085 - 0.45 * k * k, low.z + 0.2 * k); }
        ball.visible = u < RUN[1] + 0.06;
        ball.rotation.x = u * 40;
        for (const b of bells) {
          const since = (u - b.at) * 4.0; // seconds (the physicist's period)
          b.g.rotation.z = since > 0 ? 0.5 * Math.exp(-since * 2.2) * Math.sin(since * 16) : 0;
        }
      });
      return new THREE.Vector3(X, 0.85, 0.65);
    }
    case 'treaty': { // a table with the treaty, an inkpot and a seal; across it a foreign envoy (cfg.treaty); the two banners
      add(boxGeo(1.3, 0.07, 0.8).translate(0, 0.8, 0.72), M.wood);
      for (const x of [-0.55, 0.55]) add(boxGeo(0.08, 0.8, 0.7).translate(x, 0.4, 0.72), M.woodDark);
      add(boxGeo(0.5, 0.01, 0.36).translate(0, 0.84, 0.6), M.clothIvory);
      for (const x of [-0.27, 0.27]) add(cylGeo(0.025, 0.025, 0.38, 8).rotateX(Math.PI / 2).translate(x, 0.86, 0.6), M.clothIvory);
      add(cylGeo(0.045, 0.045, 0.012, 12).translate(0.14, 0.85, 0.7), M.clothRed); // the seal on the treaty
      add(cylGeo(0.05, 0.06, 0.09, 10).translate(0.5, 0.88, 0.45), M.iron); // the inkpot
      add(boxGeo(0.01, 0.26, 0.03).rotateZ(-0.35).translate(0.55, 1.0, 0.45), M.clothIvory); // a quill in it
      for (const [z, cloth, band] of [[-0.35, M.clothRed, M.gold], [2.0, M.clothBlue, M.gold]]) {
        add(cylGeo(0.035, 0.04, 2.6, 6).translate(1.5, 1.3, z), M.woodDark);
        add(boxGeo(0.04, 0.04, 0.62).translate(1.48, 2.45, z), M.woodDark);
        add(boxGeo(0.02, 0.85, 0.55).translate(1.46, 1.98, z), cloth);
        add(boxGeo(0.025, 0.1, 0.55).translate(1.45, 1.62, z), band);
      }
      const E = rig(M, '#3f6b4a');
      E.root.position.set(0.6, 0, 1.42);
      E.root.rotation.y = Math.PI;
      holder.add(E.root);
      E.hat.clear(); // the envoy's broad blue hat with a gold band (it nods with his head)
      for (const [geo, mat] of [[cylGeo(0.3, 0.3, 0.03, 16).translate(0, 1.19, 0), M.clothBlue], [cylGeo(0.17, 0.2, 0.2, 12).translate(0, 1.3, 0), M.clothBlue],
        [cylGeo(0.205, 0.205, 0.05, 12).translate(0, 1.24, 0), M.gold]]) E.hat.add(Object.assign(new THREE.Mesh(geo, mat), { castShadow: true }));
      // he nods along while the treaty is signed, then reaches across the table to shake hands (the Diplomat's cycle)
      anim.push((t, c) => {
        const u = c - Math.floor(c), shake = u > 0.62 && u < 0.92;
        E.r.g.rotation.set(shake ? -1.45 + 0.1 * Math.sin(t * 14) : -0.2, 0, 0);
        E.l.g.rotation.set(-0.2, 0, 0.05);
        nod(E, shake ? 0.05 : 0.2 + 0.08 * Math.sin(t * 1.3));
      });
      return new THREE.Vector3(0, 0.86, 0.6);
    }
    case 'lunge': { // a horse trotting round him on a long line, 3.2 m out (the line, his turning and the whip: cfg.lunge)
      const coat = (horseCoat ??= new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.85 }));
      const horse = new THREE.Group();
      holder.add(horse);
      const H = horseModel(coat, { blaze: true }); // horse.js
      horse.add(H.g);
      const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.62, 16, 1, true, Math.PI - 1.5, 3.0).rotateX(Math.PI / 2).translate(0, 1.33, 0.02),
        M.clothRed.clone()); // a saddle cloth over the back
      cloth.material.side = THREE.DoubleSide; cloth.castShadow = true;
      horse.add(cloth);
      const { tail, legs } = H;
      const R = 1.85;
      holder.userData.lunge = { horse, R };
      anim.push((t, c) => {
        // round him anticlockwise seen from above, a lap each period; a trot: the diagonal pairs of legs swing together
        const phi = c * Math.PI * 2;
        horse.position.set(R * Math.sin(phi), 0.05 * Math.abs(Math.sin(phi * 9)), R * Math.cos(phi));
        horse.rotation.y = phi + Math.PI / 2;
        legs.forEach((g, i) => { g.rotation.x = 0.42 * Math.sin(phi * 9 + (i === 0 || i === 3 ? 0 : Math.PI)); });
        tail.rotation.x = 0.15 * Math.sin(t * 6);
      });
      return new THREE.Vector3(0, 1.2, 0);
    }
    case 'chartdesk': { // owner 2026-12-19, the Explorer's table: a parchment with drawn lines (a coast, hills, a river, a route that grows, a compass), ink, dividers, a rolled chart, his staff against the end
      add(boxGeo(1.3, 0.07, 0.75).translate(0, 0.8, 0.65), M.wood);
      for (const x of [-0.55, 0.55]) add(boxGeo(0.08, 0.8, 0.65).translate(x, 0.4, 0.65), M.woodDark);
      const skin = (parchmentMat ??= new THREE.MeshStandardMaterial({ color: '#dfc98f', roughness: 0.9 })); // parchment, not paper
      add(boxGeo(1.0, 0.012, 0.6).translate(0.1, 0.846, 0.62), skin);
      for (const x of [-0.4, 0.6]) add(cylGeo(0.022, 0.022, 0.62, 8).rotateX(Math.PI / 2).translate(x, 0.858, 0.62), skin); // the rolled ends
      const ink = (x1, z1, x2, z2, mat = M.woodDark, w = 0.016) => add(boxGeo(Math.hypot(x2 - x1, z2 - z1) + w * 0.6, 0.004, w).rotateY(-Math.atan2(z2 - z1, x2 - x1)).translate((x1 + x2) / 2 + 0.12, 0.854, (z1 + z2) / 2), mat);
      const coast = [[-0.46, 0.84], [-0.36, 0.75], [-0.27, 0.77], [-0.18, 0.66], [-0.2, 0.57], [-0.1, 0.5], [0.04, 0.52], [0.14, 0.43]];
      for (let i = 1; i < coast.length; i++) ink(...coast[i - 1], ...coast[i]);
      const river = [[0.05, 0.9], [0.12, 0.78], [0.08, 0.68], [0.18, 0.6]];
      for (let i = 1; i < river.length; i++) ink(...river[i - 1], ...river[i], M.clothBlue, 0.014);
      for (const [x, z] of [[-0.05, 0.76], [0.0, 0.8], [0.27, 0.72], [0.33, 0.66]]) add(new THREE.ConeGeometry(0.035, 0.05, 5).translate(x + 0.12, 0.88, z), M.stone); // hills drawn in relief
      // the route: dots that come one after another as he draws on
      const dots = [[-0.3, 0.64], [-0.24, 0.6], [-0.15, 0.66], [-0.06, 0.64], [0.03, 0.6], [0.1, 0.66], [0.2, 0.7], [0.28, 0.6]].map(([x, z]) => add(cylGeo(0.016, 0.016, 0.006, 8).translate(x + 0.12, 0.856, z), M.clothRed));
      anim.push((t) => { const n = Math.floor((t * 0.8) % (dots.length + 3)); dots.forEach((d, i) => { d.visible = i < n; }); });
      add(new THREE.TorusGeometry(0.06, 0.006, 4, 16).rotateX(Math.PI / 2).translate(0.47, 0.856, 0.8), M.woodDark); // the compass rose
      ink(0.35, 0.72, 0.35, 0.88, M.woodDark, 0.008); ink(0.27, 0.8, 0.43, 0.8, M.woodDark, 0.008);
      add(cylGeo(0.05, 0.06, 0.08, 8).translate(0.55, 0.88, 0.45), M.iron); // the inkpot
      for (const s of [-1, 1]) add(boxGeo(0.012, 0.012, 0.2).rotateY(s * 0.28).translate(-0.56 + s * 0.04, 0.85, 0.5), M.iron); // the dividers
      add(cylGeo(0.045, 0.045, 0.42, 8).rotateZ(Math.PI / 2).translate(-0.4, 0.89, 0.93), M.clothIvory); // a rolled chart
      add(cylGeo(0.026, 0.03, 1.9, 7).rotateX(-0.12).translate(0.82, 0.95, 0.9), M.wood); // his staff, leaning against the table's end
      return new THREE.Vector3(0, 0.88, 0.55);
    }
    case 'muleload': { // owner 2026-12-19, the Explorer's mule, side on in front of him: a pack saddle, two bags, a bedroll and a map case, a strap to pull tight
      const mule = new THREE.Group();
      mule.position.set(0, 0, 1.05);
      mule.rotation.y = -Math.PI / 2; // its nose to -x (toward the camera), the near flank to him
      mule.scale.setScalar(0.82);
      holder.add(mule);
      const coat = (muleCoat ??= new THREE.MeshStandardMaterial({ color: '#7a6a58', roughness: 0.9 }));
      const H = horseModel(coat, { mane: new THREE.MeshStandardMaterial({ color: '#3b2f27', roughness: 0.95 }) }); // horse.js
      mule.add(H.g);
      for (const s of [-1, 1]) H.head.add(Object.assign(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.32, 6).scale(1, 1, 0.55).rotateZ(-s * 0.28).translate(s * 0.075, 0.3, -0.05), coat), { castShadow: true })); // a mule's long ears
      const put = (geo, mat) => Object.assign(new THREE.Mesh(geo, mat), { castShadow: true, receiveShadow: true });
      const pack = new THREE.Group();
      H.body.add(pack);
      const padd = (geo, mat) => { const m = put(geo, mat); pack.add(m); return m; };
      padd(boxGeo(0.62, 0.05, 1.0).translate(0, 1.63, 0), M.clothRed); // the blanket over the back
      for (const s of [-1, 1]) padd(boxGeo(0.04, 0.4, 1.0).rotateZ(s * 0.18).translate(s * 0.3, 1.43, 0), M.clothRed);
      for (const z of [-0.3, 0.3]) padd(boxGeo(0.66, 0.05, 0.07).translate(0, 1.69, z), M.woodDark); // the pack saddle's bars
      for (const s of [-1, 1]) { // a bag each side
        padd(boxGeo(0.22, 0.46, 0.9).translate(s * 0.44, 1.3, 0), M.hay);
        padd(boxGeo(0.23, 0.07, 0.92).translate(s * 0.44, 1.55, 0), M.woodDark); // its flap
      }
      padd(cylGeo(0.12, 0.12, 0.9, 10).rotateZ(Math.PI / 2).translate(0, 1.82, -0.12), M.clothBlue); // the bedroll across the top
      padd(cylGeo(0.022, 0.026, 1.7, 6).rotateX(Math.PI / 2).translate(0.17, 1.74, 0.25), M.wood); // his staff, slung along the top
      padd(cylGeo(0.05, 0.05, 0.5, 8).rotateX(Math.PI / 2).rotateZ(-0.2).translate(-0.58, 1.43, 0), M.woodDark).userData.touch = true; // the map case on the near bag
      for (const z of [-0.2, 0.2]) { padd(boxGeo(0.03, 0.5, 0.09).translate(-0.31, 1.0, z), M.woodDark); padd(boxGeo(0.03, 0.5, 0.09).translate(0.31, 1.0, z), M.woodDark); } // the girths under the belly
      const near = padd(boxGeo(0.03, 0.36, 0.08).translate(0, -0.18, 0), M.woodDark); // the strap he pulls tight, hanging from the near bag
      near.position.set(-0.56, 1.58, -0.34); near.userData.touch = true;
      holder.userData.pack = { strap: near };
      anim.push((t) => {
        const tug = Math.max(0, Math.sin((t / 2.2) * Math.PI * 2 - 0.4)); // (at each pull it lifts its head and stamps: it does not care for it)
        H.head.rotation.x = 0.08 * Math.sin(t * 0.7) + 0.05 - 0.34 * tug; H.head.rotation.y = 0.3 * tug; H.tail.rotation.x = 0.12 * Math.sin(t * 1.6) + 0.5 * tug * Math.sin(t * 13);
        H.legs[2].rotation.x = 0.35 * Math.max(0, Math.sin(t * 5.7)) * tug; // shifts a foot now and then
      });
      return new THREE.Vector3(0.1, 1.2, 0.72);
    }
    case 'rise': { // owner 2026-12-19, the Explorer's lookout: a grassy rise with stones and a cairn, he stands on top (cfg.lookout lifts him)
      const mound = new THREE.LatheGeometry([[1.6, 0], [1.35, 0.1], [0.95, 0.27], [0.55, 0.34], [0.001, 0.34]].map(([r, y]) => new THREE.Vector2(r, y)), 20);
      add(mound, (riseGrass ??= new THREE.MeshStandardMaterial({ color: '#48501f', roughness: 0.95 })));
      for (const [x, z, r, y] of [[-0.9, 0.5, 0.2, 0.18], [0.95, -0.2, 0.17, 0.2], [0.6, 0.75, 0.13, 0.12], [-0.35, -0.8, 0.18, 0.22]]) add(new THREE.SphereGeometry(r, 8, 6).scale(1.2, 0.7, 1).translate(x, y, z), M.stone);
      for (const [r, y] of [[0.2, 0.4], [0.15, 0.58], [0.1, 0.72]]) add(new THREE.SphereGeometry(r, 8, 6).scale(1.1, 0.7, 1).translate(0.4, y, -0.5), M.stoneDark); // a cairn on the far side
      return new THREE.Vector3(0, 0.34, 0.5);
    }
    case 'mapdesk': { // a table with a map of the kingdom, a candle, a little stack of letters with a seal
      add(boxGeo(1.3, 0.07, 0.75).translate(0, 0.8, 0.65), M.wood);
      for (const x of [-0.55, 0.55]) add(boxGeo(0.08, 0.8, 0.65).translate(x, 0.4, 0.65), M.woodDark);
      add(boxGeo(0.9, 0.01, 0.55).translate(-0.05, 0.84, 0.62), M.clothIvory);
      for (const [x, z, w] of [[-0.3, 0.55, 0.4], [0.1, 0.7, 0.3], [-0.1, 0.48, 0.25]]) add(boxGeo(w, 0.005, 0.015).translate(x, 0.85, z), M.clothBlue);
      add(new THREE.SphereGeometry(0.04, 8, 6).translate(0.15, 0.86, 0.55), M.clothRed);
      add(cylGeo(0.03, 0.03, 0.2, 6).translate(0.5, 0.94, 0.85), M.clothIvory);
      add(new THREE.ConeGeometry(0.025, 0.07, 6).translate(0.5, 1.08, 0.85), M.flame);
      add(boxGeo(0.25, 0.06, 0.18).translate(-0.48, 0.87, 0.85), M.clothIvory);
      return new THREE.Vector3(0, 0.88, 0.55);
    }
    case 'shrine': { // a wayside cross under a little roof, a candle and flowers at its foot
      add(boxGeo(0.14, 2.1, 0.14).translate(0, 1.05, 1.3), M.woodDark);
      add(boxGeo(0.8, 0.12, 0.12).translate(0, 1.6, 1.3), M.woodDark);
      add(gableGeo(1.0, 0.5, 0.25).translate(0, 2.1, 1.3), M.roofTile);
      add(boxGeo(0.5, 0.3, 0.4).translate(0, 0.15, 1.1), M.stone);
      add(cylGeo(0.03, 0.03, 0.18, 6).translate(0.12, 0.39, 1.05), M.clothIvory);
      add(new THREE.ConeGeometry(0.025, 0.07, 6).translate(0.12, 0.51, 1.05), M.flame);
      for (const [x, m] of [[-0.12, M.clothRed], [-0.02, M.gold]]) add(new THREE.SphereGeometry(0.05, 6, 5).translate(x, 0.34, 1.0), m);
      return new THREE.Vector3(0, 1.4, 0.6);
    }
    case 'alley': { // rats round the rat catcher's feet in a narrow alley, a barrel and a broken crate against the wall
      const rats = [0, 1, 2].map(() => { const r = rat().g; r.scale.setScalar(1.1); holder.add(r); return r; });
      anim.push((t) => rats.forEach((r, i) => {
        const a = t * 2.6 + i * 2.1;
        r.position.set(Math.cos(a) * 0.45, 0.012 * Math.abs(Math.sin(t * 22 + i)), 0.9 + Math.sin(a) * 0.5);
        r.rotation.y = -a;
      }));
      add(cylGeo(0.3, 0.35, 0.6, 10).translate(-0.55, 0.3, 1.9), M.wood);
      add(boxGeo(0.5, 0.35, 0.45).rotateY(0.4).rotateZ(0.25).translate(0.45, 0.2, 2.4), M.woodDark);
      return new THREE.Vector3(0, 0.1, 0.9);
    }
    case 'hearth': // the fireplace is part of the room (room.js): soot falls from the flue above the sweep
      return new THREE.Vector3(0, 2.2, 0.15);
    case 'dishes': { // a pot of stew steaming on a brazier on the stall's counter, a stack of bowls, a loaf, a ladle
      add(cylGeo(0.22, 0.25, 0.12, 10).translate(-0.72, 1.06, 0.95), M.iron); // the pot to one side: it hid him
      add(boxGeo(0.3, 0.05, 0.3).translate(-0.72, 1.12, 0.95), M.ember);
      add(cylGeo(0.24, 0.2, 0.3, 14).translate(-0.72, 1.3, 0.95), M.iron);
      add(cylGeo(0.22, 0.22, 0.02, 14).translate(-0.72, 1.44, 0.95), M.clay);
      { // the ladle goes round in the stew
        const ladle = new THREE.Mesh(cylGeo(0.016, 0.02, 0.5, 6).translate(0, 0.2, 0), M.woodDark); ladle.castShadow = true; holder.add(ladle);
        anim.push((t) => { const a = t * 3.2; ladle.position.set(-0.72 + 0.1 * Math.cos(a), 1.42, 0.95 + 0.1 * Math.sin(a)); ladle.rotation.set(-0.45 + 0.12 * Math.sin(a), 0, -0.45 + 0.12 * Math.cos(a)); });
      }
      for (let i = 0; i < 4; i++) add(cylGeo(0.11, 0.07, 0.06, 10).translate(0.62, 1.03 + i * 0.05, 0.72), M.wood); // the stack, clear of the ladle
      for (const x of [0.05, 0.4]) {
        add(cylGeo(0.11, 0.07, 0.06, 10).translate(x, 1.03, 1.0), M.wood);
        add(cylGeo(0.09, 0.09, 0.01, 10).translate(x, 1.06, 1.0), M.clay);
      }
      add(new THREE.SphereGeometry(0.12, 10, 8).scale(1.5, 0.7, 1).translate(0.85, 1.06, 0.95), M.hay);
      return new THREE.Vector3(-0.72, 1.5, 0.95);
    }
    case 'meatstall': { // a block on the stall's counter with a joint on it, hams and strings of sausages hanging from the awning
      add(cylGeo(0.22, 0.24, 0.16, 12).translate(0, 1.08, 0.75), M.wood);
      add(new THREE.SphereGeometry(0.13, 10, 8).scale(1.5, 0.7, 1).translate(0.05, 1.22, 0.75), M.clay);
      add(boxGeo(2.6, 0.06, 0.06).translate(0, 2.05, 1.15), M.woodDark);
      for (const x of [-1.25, 1.25]) { // (the butcher is seen between them)
        add(cylGeo(0.006, 0.006, 0.18, 3).translate(x, 1.95, 1.15), M.iron);
        add(new THREE.SphereGeometry(0.15, 10, 8).scale(0.85, 1.6, 0.85).translate(x, 1.62, 1.15), M.clay); // a ham
        add(cylGeo(0.04, 0.05, 0.12, 6).translate(x, 1.86, 1.15), M.clothIvory); // its bone
      }
      for (const x of [0.8, 1.0]) for (let i = 0; i < 3; i++) add(cylGeo(0.04, 0.04, 0.16, 6).translate(x, 1.93 - i * 0.17, 1.15), M.clay); // (on one side only: they hung over the butcher)
      for (let i = 0; i < 3; i++) add(new THREE.SphereGeometry(0.12, 8, 6).scale(1.6, 0.8, 1).translate(-0.6 + i * 0.32, 1.04, 0.95), M.clay);
      return new THREE.Vector3(0, 1.17, 0.75);
    }
    case 'boar':
    case 'stag': { // an animal at the edge of the trees: it grazes, looks up, the arrow hits it behind the shoulder, it goes down
      const d = new THREE.Vector3(-Math.cos(1.3), 0, Math.sin(1.3));
      const c = new THREE.Vector3(-0.26, 0, 0.92).addScaledVector(d, 4.2); // (nearer 2026-12-24: it was a small dark thing at the edge)
      const beast = new THREE.Group();
      beast.position.copy(c);
      beast.rotation.order = 'YXZ';
      beast.rotation.y = Math.atan2(d.x, d.z);
      holder.add(beast);
      const boarish = kind === 'boar', B = boarish ? boar() : stag(), { head, neck, legs } = B;
      B.g.rotation.y = -Math.PI / 2; // it looks along the beast's -x: side on to the hunter
      beast.add(B.g);
      // Owner 2026-12-16 (it used to land short and the animal bolted: two viewers asked how he could miss from there): the
      // arrow hits it behind the shoulder and stays there; its legs give way and it rolls on its side, away from the hunter
      const hit = 0.65, SX = boarish ? -0.22 : -0.28, SY = boarish ? 0.6 : 1.04, SIDE = boarish ? 0.24 : 0.2;
      const stuck = arrowGroup(M);
      stuck.rotation.y = Math.PI / 2; // along the shot (+z, away from the hunter)
      stuck.position.set(SX, SY, -SIDE - 0.62);
      beast.add(stuck);
      anim.push((t, cyc) => {
        const u = cyc - Math.floor(cyc);
        const buckle = ease(THREE.MathUtils.clamp((u - hit) / 0.09, 0, 1)), roll = ease(THREE.MathUtils.clamp((u - hit - 0.06) / 0.14, 0, 1));
        stuck.visible = u >= hit;
        beast.position.copy(c).addScaledVector(d, 0.12 * buckle);
        beast.rotation.x = 1.45 * roll;
        beast.position.y = -0.3 * SY * buckle * (1 - roll) + (boarish ? 0.22 : 0.2) * roll;
        if (boarish) head.rotation.x = u >= hit ? 0.3 * roll : 0.45 + 0.2 * Math.sin(t * 1.6); // grazing, head down
        else { // the stag grazes muzzle in the grass and throws its head up just before the arrow hits
          const graze = u >= hit ? 0 : Math.min(1, Math.max(0, (hit - 0.04 - u) / 0.1));
          neck.rotation.x = graze * (2.15 + 0.06 * Math.sin(t * 5)) + 0.5 * roll;
          head.rotation.x = -graze * 1.05;
        }
        legs.forEach((leg, i) => { leg.rotation.x = (i < 2 ? -0.5 : 0.6) * buckle * (1 - 0.6 * roll); });
      });
      // (the shot's line, from the hunter to the spot behind the shoulder: the animal's own x axis is across it)
      return c.clone().addScaledVector(new THREE.Vector3(d.z, 0, -d.x), SX).addScaledVector(d, -SIDE).setY(SY);
    }
    case 'pen': { // a pen of split rails with sheep in it, the shepherd at the gate
      const P0 = [-2.3, 0.6], P1 = [2.3, 4.6];
      const rails = [];
      for (const [ax, az, bx, bz] of [[P0[0], P0[1], P1[0], P0[1]], [P1[0], P0[1], P1[0], P1[1]], [P1[0], P1[1], P0[0], P1[1]], [P0[0], P1[1], P0[0], P0[1]]]) {
        const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 1.5);
        for (let i = 0; i <= n; i++) rails.push(boxGeo(0.1, 1.05, 0.1).translate(ax + ((bx - ax) * i) / n, 0.52, az + ((bz - az) * i) / n));
        for (const y of [0.45, 0.85]) {
          if (az === P0[1] && bz === P0[1] && y) { // the front side has the open gate in the middle
            for (const [x0, x1] of [[ax, -0.6], [0.6, bx]]) rails.push(boxGeo(Math.abs(x1 - x0), 0.07, 0.05).translate((x0 + x1) / 2, y, az));
            continue;
          }
          rails.push(boxGeo(len, 0.07, 0.05).rotateY(-Math.atan2(bz - az, bx - ax)).translate((ax + bx) / 2, y, (az + bz) / 2));
        }
      }
      add(merged(rails), M.woodDark);
      const gate = new THREE.Group();
      gate.position.set(0.6, 0, P0[1]);
      gate.rotation.y = -1.2; // swung open
      holder.add(gate);
      for (const y of [0.45, 0.85]) gate.add(Object.assign(new THREE.Mesh(boxGeo(1.2, 0.07, 0.05).translate(-0.6, y, 0), M.wood), { castShadow: true }));
      add(boxGeo(0.9, 0.08, 0.4).translate(1.6, 0.35, 3.9), M.wood); // a trough
      const flock = Array.from({ length: 7 }, (_, i) => {
        const s = sheep(M);
        s.g.position.set(-1.5 + (i % 4) * 1.0 + (i > 3 ? 0.5 : 0), 0, 1.7 + Math.floor(i / 4) * 1.5 + (i % 2) * 0.3);
        s.g.rotation.y = i * 1.9;
        holder.add(s.g);
        return { ...s, ph: i * 1.3 };
      });
      anim.push((t) => flock.forEach((s) => { s.head.rotation.x = 0.55 + 0.25 * Math.sin(t * 1.2 + s.ph); }));
      return new THREE.Vector3(0, 1.2, 2.4);
    }
    case 'none':
      return new THREE.Vector3(0, 1.2, 0.4);
    default: { // a little stall with goods
      add(boxGeo(1.8, 0.9, 0.7).translate(0, 0.45, 1.0), M.wood);
      if (potatoes) { // the counter heaped with potatoes, a full sack at its end
        potatoHeap(add, M, -0.2, 0.9, 1.0, 4, 9, 0.065);
        add(cylGeo(0.2, 0.24, 0.45, 10).translate(0.7, 1.12, 1.0), M.hay);
        potatoHeap(add, M, 0.7, 1.34, 1.0, 2, 2, 0.06);
      } else for (let i = 0; i < 5; i++) add(boxGeo(0.25, 0.2, 0.25).translate(-0.7 + i * 0.35, 1.0, 1.0), [M.roofTile, M.hay, M.greens, M.clothRed, M.clay][i % 5]);
      for (const x of [-0.85, 0.85]) add(boxGeo(0.07, 1.9, 0.07).translate(x, 0.95, 1.3), M.woodDark);
      add(boxGeo(2.0, 0.05, 1.0).translate(0, 1.9, 1.1), M.clothRed);
      return new THREE.Vector3(0, 1.0, 1.0);
    }
  }
}

const FX = {
  dirt: { n: 26, color: '#6b4a2d', size: 0.09, add: false, speed: [1.2, 2.6], up: [1.5, 3.2], life: 0.7 },
  sparks: { n: 50, color: '#ffc061', size: 0.045, add: true, speed: [2.5, 5.5], up: [1.0, 4.0], life: 0.55 },
  chips: { n: 22, color: '#d9b27c', size: 0.08, add: false, speed: [1.5, 3.5], up: [1.5, 3.5], life: 0.8 },
  dust: { n: 24, color: '#bdb7aa', size: 0.08, add: false, speed: [0.6, 1.6], up: [0.6, 1.6], life: 0.9 },
  embers: { n: 18, color: '#ff8a3d', size: 0.05, add: true, speed: [0.2, 0.8], up: [1.0, 2.2], life: 1.2 },
  leaves: { n: 26, color: '#6f9a3c', size: 0.09, add: false, speed: [1.2, 2.8], up: [1.2, 2.8], life: 0.8 },
  splash: { n: 20, color: '#cfe6f2', size: 0.07, add: false, speed: [0.5, 1.4], up: [1.5, 2.6], life: 0.7 },
  seeds: { n: 30, color: '#eadc9a', size: 0.05, add: false, speed: [1.2, 2.6], up: [0.3, 1.2], life: 0.75 },
  hay: { n: 24, color: '#d9c27a', size: 0.08, add: false, speed: [1.0, 2.5], up: [0.8, 2.0], life: 0.8 },
  // (owner 2026-12-23: wide, thin and soft, one cloud: it was a bunch of white balls)
  hivesmoke: { n: 26, color: '#e9edf0', size: 0.42, add: false, speed: [0.05, 0.35], up: [0.02, 0.22], life: 1.1, g: -0.05, bias: 0, op: 0.34, soft: true }, // (low over the skeps: the steam went up to the roof)
  steam: { n: 22, color: '#e9edf0', size: 0.55, add: false, speed: [0.05, 0.3], up: [0.5, 1.0], life: 1.6, g: -0.2, bias: 0, op: 0.3, soft: true },
  flour: { n: 22, color: '#f1ede2', size: 0.09, add: false, speed: [0.3, 1.0], up: [0.4, 1.2], life: 1.0, g: 1.5 },
  sawdust: { n: 20, color: '#e2c48e', size: 0.05, add: false, speed: [0.1, 0.5], up: [-0.2, 0.3], life: 0.7 },
  soot: { n: 26, color: '#2a2a2c', size: 0.12, add: false, speed: [0.3, 1.0], up: [0.8, 1.8], life: 1.1 },
  ale: { n: 14, color: '#c98a2b', size: 0.05, add: false, speed: [0, 0.05], up: [-0.6, -0.2], life: 0.35, bias: 0 },
};

/** A lute held across the chest (child of the body): pear-shaped body low right, the neck up to the left. */
export function lute(M) {
  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  add(new THREE.SphereGeometry(0.17, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1.3, 0.8), M.wood);
  add(cylGeo(0.155, 0.155, 0.01, 16).rotateX(Math.PI / 2).scale(1, 1.3, 1).translate(0, 0, 0.005), M.hay); // the soundboard
  add(cylGeo(0.035, 0.035, 0.01, 10).rotateX(Math.PI / 2).translate(0, 0.04, 0.012), M.gear); // the rose
  add(boxGeo(0.06, 0.42, 0.03).translate(0, 0.38, 0.01), M.woodDark); // the neck
  add(boxGeo(0.07, 0.14, 0.03).rotateX(-0.9).translate(0, 0.62, -0.04), M.woodDark); // the bent-back head
  g.position.set(0.08, 0.5, 0.29);
  g.rotation.set(0, 0, 0.95);
  g.scale.setScalar(1.35);
  return g;
}

/** A white letter Z on a sprite (browser only). */
export function zSprite() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.font = '800 54px Inter, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 8; g.strokeStyle = 'rgba(40,40,60,0.8)'; g.strokeText('Z', 32, 34);
  g.fillStyle = '#ffffff'; g.fillText('Z', 32, 34);
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
}

/** An arrow lying along -x, the head at x = -0.75 (the nock at the origin). */
function arrowGroup(M) {
  const g = new THREE.Group();
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); };
  add(cylGeo(0.012, 0.012, 0.72, 5).rotateZ(Math.PI / 2).translate(-0.36, 0, 0), M.wood);
  add(new THREE.ConeGeometry(0.022, 0.08, 4).rotateZ(Math.PI / 2).translate(-0.75, 0, 0), M.iron);
  add(merged([0, 1, 2].map((k) => boxGeo(0.11, 0.035, 0.004).translate(-0.07, 0.022, 0).rotateX((k * 2 * Math.PI) / 3))), M.clothRed);
  return g;
}

/**
 * Build the work scene for a villager.
 * @param anchor  world point (ground) where the worker stands
 * @param face    yaw the worker faces (radians, world)
 */
// bare: no props of its own (a scene that builds the place itself, like the wheat fields in ambient.js)
// goods: what a titled villager sells ('potatoes': the Potato Merchant, owner 2026-12-02)
export function buildWorkScene({ job, variant = null, anchor, face, M, seed, id, color = null, bare = false, t0 = 0, onField = false, goods = null, level = 0, ladder = job, toCam = null, shop = false }) {
  const cfg = sceneOf(job, variant);
  const group = new THREE.Group();
  group.position.copy(anchor);
  group.rotation.y = face;
  const P = rig(M, color || JOBS[job]?.color || '#7a6a55', { walk: !!cfg.walk || !!cfg.archer || !!cfg.haul || !!cfg.errand || !!cfg.adit, ground: !!cfg.ground, seated: !!cfg.seated });
  if (cfg.lute) P.body.add(lute(M));
  group.add(P.root);
  const propsG = new THREE.Group();
  group.add(propsG);
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; propsG.add(m); return m; };
  const anim = [];
  // a scene told by hand (acts.js): its own props, and the hands put on them after everything else
  const act = cfg.act ? buildAct(cfg.act, { M: propMats(M), P, props: propsG, base: (kind) => buildProps(kind, M, add, anim, propsG, { onField, goods }), yaw: shop ? cfg.shopYaw ?? 1.0 : 0, t0, goods, opts: cfg.actOpts }) : null;
  const impact = act ? act.at : buildProps(cfg.props === 'ovenmouth' && !variant ? 'clayoven' : cfg.props, M, add, anim, propsG, { onField, goods });
  propsG.visible = !bare;
  const tool = cfg.tool ? toolGeo(cfg.tool, M) : null;
  if (tool) P.r.hand.add(tool);
  if (cfg.pouch) { const pouch = toolGeo('sack', M); pouch.scale.setScalar(0.5); P.l.hand.add(pouch); }
  // calibrate: find the arm angle where the tool's face reaches the work surface, then slide the
  // props so the anvil/log/soil sits exactly under it
  const tipObj = tool?.userData.tip;
  let down = cfg.down;
  const at = new THREE.Vector3();
  const HITFLEX = cfg.flex?.[0] ?? 0.08;
  const tipAt = (a) => {
    P.r.g.rotation.set(a, 0, cfg.both ? -0.28 : 0);
    if (P.r.elbow) P.r.elbow.rotation.x = -HITFLEX; // the elbow almost straight at the hit
    P.body.rotation.x = cfg.bend;
    group.updateMatrixWorld(true);
    return group.worldToLocal(tipObj.getWorldPosition(at.set(0, 0, 0)));
  };
  if (tipObj && !act && !cfg.wave && !cfg.push && !cfg.look && !cfg.smooth && !cfg.sweep && !cfg.stir && !cfg.archer && !cfg.drink) {
    for (let a = cfg.raise + 0.6; a < 0.6; a += 0.01) {
      const tp = tipAt(a);
      if (tp.z > 0.15 && tp.y <= impact.y) { down = a; break; }
    }
    const tp = tipAt(down);
    propsG.position.set(tp.x - impact.x, 0, tp.z - impact.z);
    impact.set(tp.x, impact.y, tp.z);
  }
  // juggled balls, or burning torches: a wooden stick with a flame at one end, turning over in the air
  const torch = () => {
    const g = new THREE.Group();
    g.add(Object.assign(new THREE.Mesh(cylGeo(0.026, 0.032, 0.6, 6), propMats(M).woodDark), { castShadow: true }));
    g.add(new THREE.Mesh(cylGeo(0.05, 0.04, 0.1, 8).translate(0, 0.31, 0), M.gear));
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 7).translate(0, 0.5, 0), M.flame);
    g.add(flame);
    g.userData.flame = flame;
    return g;
  };
  const balls = cfg.juggle ? (cfg.torches ? [0, 1, 2].map(torch) : [M.clothRed, M.gold, M.clothBlue].map((m) => new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), m)))
    .map((b) => { b.castShadow = true; group.add(b); return b; }) : [];
  // the bard's flute, held across to the right of the mouth
  if (cfg.flute) { // a pipe from the lips down to the hands, a flared end
    P.body.add(Object.assign(new THREE.Mesh(cylGeo(0.024, 0.028, 0.52, 10).rotateX(2.14).translate(0, 0.84, 0.39), propMats(M).wood), { castShadow: true }));
    P.body.add(new THREE.Mesh(cylGeo(0.058, 0.03, 0.09, 12).rotateX(2.14).translate(0, 0.62, 0.6), M.gold));
  }
  // the engineer's plan: a parchment with blue lines, held open in both hands
  if (cfg.read) {
    const plan = new THREE.Group();
    plan.position.set(0, 0.78, 0.42);
    plan.rotation.x = -0.95;
    plan.add(new THREE.Mesh(boxGeo(0.56, 0.38, 0.008), M.clothIvory));
    for (const [w, h, x, y] of [[0.4, 0.012, 0, 0.1], [0.4, 0.012, 0, -0.1], [0.012, 0.2, -0.2, 0], [0.012, 0.2, 0.2, 0], [0.012, 0.2, 0, 0], [0.2, 0.012, -0.1, 0.02]]) plan.add(new THREE.Mesh(boxGeo(w, h, 0.004).translate(x, y, 0.006), M.clothBlue));
    for (const x of [-0.29, 0.29]) plan.add(new THREE.Mesh(cylGeo(0.022, 0.022, 0.4, 8).translate(x, 0, 0), M.clothIvory)); // the rolled ends
    P.body.add(plan);
  }
  // the messenger's letter (cfg.errand): in his left hand until the householder takes it (props 'letterdoor')
  const letterOut = cfg.errand ? toolGeo('letter', M) : null;
  if (letterOut) P.l.hand.add(letterOut);
  // the lunge line from the right hand to the horse's head, the long whip in the left hand (cfg.lunge)
  let line = null;
  if (cfg.lunge) {
    line = new THREE.Mesh(cylGeo(0.016, 0.016, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.9 })); // (a line one pixel wide was not seen)
    group.add(line);
    P.l.hand.add(Object.assign(new THREE.Mesh(cylGeo(0.012, 0.018, 1.9, 5).translate(0, -0.95, 0).rotateX(-0.7), propMats(M).woodDark), { castShadow: true }));
  }
  // the carpenter's handcart of planks, pulled along by its shafts
  let cart = null;
  if (cfg.haul) {
    cart = new THREE.Group();
    group.add(cart);
    const part = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; cart.add(o); return o; };
    part(boxGeo(1.05, 0.08, 1.5).translate(0, 0.62, -1.95), propMats(M).woodDark);
    for (const s of [-1, 1]) part(boxGeo(0.05, 0.28, 1.5).translate(s * 0.5, 0.8, -1.95), propMats(M).woodDark);
    for (const s of [-1, 1]) part(cylGeo(0.03, 0.03, 1.15, 6).rotateX(Math.PI / 2 - 0.12).translate(s * 0.3, 0.71, -0.75), propMats(M).woodDark); // the shafts
    for (let i = 0; i < 6; i++) part(boxGeo(0.22, 0.05, 2.1).translate(-0.3 + (i % 3) * 0.3, 0.69 + Math.floor(i / 3) * 0.06, -2.0), M.wood); // planks
    const fresh = new THREE.MeshStandardMaterial({ color: '#dcb67c', roughness: 0.85 }); for (let i = 0; i < 11; i++) { const y = Math.floor(i / 4); part(boxGeo(0.25, 0.065, 1.75 + 0.12 * (i % 3)).translate(-0.4 + 0.27 * (i % 4) + 0.12 * (y % 2), 0.98 + 0.085 * y, -1.98), fresh); } // new boards, pale, heaped above the cart's sides: the carpenter's trade
    const rider = hen({ color: '#b5673a' }); rider.g.position.set(0.05, 1.19, -2.2); rider.g.scale.setScalar(1.5); cart.add(rider.g); cart.userData.rider = rider; // (a hen rides along on the logs: he does not know)
    cart.userData.wheels = [-1, 1].map((s) => {
      const wh = new THREE.Group();
      wh.position.set(s * 0.6, 0.42, -2.05);
      cart.add(wh);
      wh.add(Object.assign(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 6, 18).rotateY(Math.PI / 2), propMats(M).woodDark), { castShadow: true }));
      for (let k = 0; k < 3; k++) wh.add(new THREE.Mesh(boxGeo(0.03, 0.78, 0.04).rotateX((k * Math.PI) / 3), propMats(M).woodDark));
      return wh;
    });
  }
  if (cfg.pouch) impact.set(0.45, 1.1, 0.6); // seeds fly from the sower's hand
  let pts = null, fx = null;
  if (cfg.fx) { fx = FX[cfg.fx]; pts = particles(fx.n * 2, fx.color, fx.size, fx.add, fx.soft); group.add(pts); }
  // the archer: a bow in the left hand, the string drawn back to the right hand, an arrow that flies
  let archer = null;
  if (cfg.archer) {
    const stave = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.02, 5, 20, Math.PI * 0.8).rotateZ(Math.PI * 0.6).translate(-0.36, 0.8, 0), propMats(M).woodDark);
    stave.castShadow = true;
    P.body.add(stave);
    const tipTop = new THREE.Vector3(-0.36 + 0.6 * Math.cos(Math.PI * 0.6), 0.8 + 0.6 * Math.sin(Math.PI * 0.6), 0);
    const tipLow = tipTop.clone().setY(1.6 - tipTop.y);
    const string = new THREE.Line(new THREE.BufferGeometry().setFromPoints([tipTop, tipTop, tipLow]), new THREE.LineBasicMaterial({ color: '#f1e9d6' }));
    string.frustumCulled = false;
    P.body.add(string);
    const nocked = arrowGroup(M), flying = arrowGroup(M);
    P.body.add(nocked);
    flying.rotation.y = 1.3; flying.scale.set(1.15, 2.2, 2.2); nocked.scale.set(1, 1.6, 1.6); // (thick enough to be followed by the eye)
    group.add(flying);
    const stuck = cfg.once ? [] : [0, 1, 2, 3].map(() => { const a = arrowGroup(M); a.rotation.y = 1.3; a.scale.copy(flying.scale); group.add(a); return a; });
    archer = { string, tipTop, tipLow, nocked, flying, stuck };
  }
  // snoring: Z letters float up from the sleeper's head and fade (sprites, so they always face the camera)
  const snores = cfg.sleep ? [0, 1, 2].map(() => zSprite()).filter(Boolean) : [];
  for (const z of snores) group.add(z);
  // the fisherman's net opens over the water and sinks
  let net = null;
  if (cfg.net) {
    net = new THREE.Mesh(new THREE.RingGeometry(0.05, 1, 16, 3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#efe8d8', wireframe: true, transparent: true }));
    net.position.copy(impact);
    group.add(net);
  }
  // a scene that happens once (the hunter's one shot) starts its cycle as the shot starts, the bow about to be drawn
  const offset = cfg.once ? cfg.period * 0.16 - t0 : cfg.act ? -t0 : /* (an act begins at its beginning: a 3 s shot of the mule never came to the carrot) */ rand01(seed, 'work', id) * cfg.period;
  // Owner 2026-11-25: a clock with some life in it. Every stroke a little longer or shorter and a little higher or lower, and now and
  // then a pause after a stroke (a hand to the brow, a stretch of the back, a look round). Strokes, particles and sounds follow it.
  const LIVE = !cfg.once && !cfg.archer && !cfg.errand && !cfg.adit && !cfg.sleep && !cfg.carry && !cfg.dance && !cfg.juggle && !cfg.net
    && !cfg.lute && !cfg.flute && !cfg.read && !cfg.drink && !cfg.wave && !cfg.haul && !cfg.look && !cfg.pack && !cfg.lookout;
  const STRIKE = LIVE && !cfg.push && !cfg.smooth && !cfg.stir && !cfg.sweep;
  // owner 2026-12-24 (the critic saw hammers that stop short): the tool stays on the work for a moment, or the blow is one frame long and nobody sees it
  const DWELL = STRIKE ? Math.min(0.1 / cfg.period, 0.9 - cfg.hit) : 0;
  let cyc = null;
  if (LIVE) {
    cyc = [];
    let s0 = -offset - 3 * cfg.period;
    for (let k = -3; s0 < 110; k++) {
      const d = cfg.period * (cfg.act ? 1 : 1 + 0.18 * (rand01(seed, 'cyc', id, k) - 0.5)); // (an act keeps its own time: the boar's arrow was in the air and in the boar, 2026-12-27)
      const pause = cfg.rest !== false && !cfg.stir && !cfg.sweep && k > 0 && rand01(seed, 'rest', id, k) < 0.16 ? 0.45 + 0.45 * rand01(seed, 'restd', id, k) : 0; // (2026-12-28: it was up to 2.2 s, and in a shot of 3 s the hammer hung in the air)
      cyc.push({ k, s: s0, d, pause, kind: Math.floor(rand01(seed, 'restk', id, k) * 3), amp: 1 + 0.16 * (rand01(seed, 'amp', id, k) - 0.5) });
      s0 += d + pause;
    }
  }
  const clock = (t) => {
    let lo = 0, hi = cyc.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cyc[m].s <= t) lo = m; else hi = m - 1; }
    const q = cyc[lo], e = t - q.s;
    return e < q.d ? { i: lo, q, u: e / q.d, restS: -1 } : { i: lo, q, u: 0.9999, restS: e - q.d };
  };
  const lerp = THREE.MathUtils.lerp;
  // sideways swings: wind the body back, sweep through the work at the hit, follow through
  const twist = (u) => (u < cfg.hit - 0.2 ? lerp(-0.1, 0.9, ease(u / (cfg.hit - 0.2)))
    : u < cfg.hit + 0.05 ? lerp(0.9, -0.5, ((u - cfg.hit + 0.2) / 0.25) ** 2)
      : lerp(-0.5, -0.1, ease((u - cfg.hit - 0.05) / (0.95 - cfg.hit))));
  const pose = (t) => {
    let c = (t + offset) / cfg.period, amp = 1;
    if (cfg.once) c = Math.min(0.999, Math.max(0, c)); // (owner 2026-12-16: the stag came back and grazed again at the end of the shot)
    if (cyc) { const ck = clock(t); c = ck.q.k + ck.u; amp = ck.q.amp; }
    const k = Math.floor(c), u = c - k;
    const cfgRaise = cfg.raise, R = down + (cfgRaise - down) * amp;
    // wind up slowly, strike fast, recover
    let a;
    if (cfg.sweep || cfg.archer) a = cfg.raise;
    else if (cfg.stir) a = cfg.raise + (cfg.stirA ?? 0.25) * Math.sin(c * Math.PI * 2);
    else if (cfg.wave) a = cfg.raise + 0.35 * Math.sin(t * 7);
    else if (cfg.smooth) a = THREE.MathUtils.lerp(down, R, Math.max(0, Math.sin(c * Math.PI * 2)) ** 1.5);
    else if (cfg.dance) a = THREE.MathUtils.lerp(cfg.down, cfg.raise, 0.5 + 0.5 * Math.sin(c * Math.PI * 2));
    else if (cfg.juggle) a = THREE.MathUtils.lerp(cfg.down, cfg.raise, 0.5 + 0.5 * Math.sin(c * Math.PI * 2));
    else if (cfg.push) a = THREE.MathUtils.lerp(down, R, 0.5 + 0.5 * Math.sin(c * Math.PI * 2));
    else if (u < cfg.hit - 0.12) a = THREE.MathUtils.lerp(down, R, ease(u / (cfg.hit - 0.12)));
    else if (u < cfg.hit) a = THREE.MathUtils.lerp(R, down, ((u - cfg.hit + 0.12) / 0.12) ** 2);
    else a = down - 0.12 * Math.sin(Math.min(1, Math.max(0, u - cfg.hit - DWELL) / 0.15) * Math.PI); // small rebound
    return { a, k, u };
  };
  const strikeTimes = (t0, t1) => {
    if (!cfg.sound || cfg.sound === 'none') return [];
    const out = [];
    if (cyc) { for (const q of cyc) { const h = q.s + cfg.hit * q.d; if (h >= t0 && h <= t1) out.push(h); } return out; }
    for (let k = Math.floor((t0 + offset) / cfg.period) - 1; ; k++) {
      const t = (k + cfg.hit) * cfg.period - offset;
      if (t > t1) break;
      if (t >= t0) out.push(t);
    }
    return out;
  };
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  const labelPos = anchor.clone().add(new THREE.Vector3(0, cfg.labelH ?? 2.45, 0));
  // honey running off the comb in drops (cfg.drip)
  const drips = cfg.drip ? particles(10, '#e3a21a', 0.05, false) : null;
  if (drips) group.add(drips);
  // the archer's target is a few metres away: frame the archer and the target together
  group.updateMatrixWorld(true);
  // Owner 2026-11-25: what makes the worker look alive, added on top of the job's pose: elbows that bend on the backswing and
  // straighten into the stroke, breathing, the weight going from one foot to the other with the feet planted (legIK), the
  // knees giving a little after a heavy stroke, the head on the work with a glance now and then, and the pauses of the clock
  const ph = rand01(seed, 'life', id) * 10;
  const FEET = cfg.feet ?? (cfg.push ? [[-0.11, 0.17], [0.11, -0.15]] : STRIKE && cfg.both ? [[-0.12, 0.1], [0.12, -0.08]] : [[-0.11, 0.03], [0.11, -0.03]]);
  const life = (t, a, c, u) => {
    const br = Math.sin((t + ph) * Math.PI * 2 / 3.6);
    if (!cfg.sleep) P.body.scale.set(1 + 0.012 * br, 1 + 0.006 * br, 1 + 0.018 * br);
    for (const s of [P.r, P.l]) s.g.position.y = 0.8 + 0.008 * br;
    if (!P.legs2 && !LIVE) return;
    const ck = cyc ? clock(t) : null, restS = ck ? ck.restS : -1;
    const g = restS < 0 ? 0 : Math.min(ease(Math.min(1, restS / 0.4)), ease(Math.min(1, (ck.q.pause - restS) / 0.4)));
    const s01 = THREE.MathUtils.clamp((a - cfg.raise) / ((down - cfg.raise) || 1), 0, 1); // 0 raised .. 1 down
    let dip = 0, pz = 0;
    if (LIVE) {
      // elbows: a lagging forearm, bent on the backswing, almost straight at the hit (as calibrated)
      const push = 0.5 + 0.5 * Math.sin(c * Math.PI * 2);
      const [f0, f1] = cfg.flex ?? [HITFLEX, HITFLEX + 0.8];
      // a blow: the elbow straightens just as it lands (bent until late: a whip), so the tool's face is where the props were
      // calibrated; after it the elbow draws the tool back out of the work before the arm goes up again
      let strike = 0, pull = 0;
      if (STRIKE) {
        const h0 = cfg.hit - 0.12, back = 1 - s01;
        pull = u > cfg.hit ? ease(Math.min(1, Math.max(0, u - cfg.hit - DWELL) / 0.12)) : u < h0 ? 1 - ease(Math.min(1, u / Math.max(0.05, h0))) : 0;
        strike = u >= h0 && u <= cfg.hit + DWELL ? f0 + (f1 - f0) * Math.sqrt(back) : f0 + (f1 - f0) * back + 0.45 * pull;
      }
      const flex = STRIKE ? strike : cfg.push ? 0.75 * (1 - push) + 0.1 : cfg.smooth ? 0.35 + (cfg.flexAmp ?? 0.2) * Math.sin(c * Math.PI * 2 - 0.7) : cfg.stir ? 0.45 + 0.12 * Math.cos(c * Math.PI * 2) : 0.25;
      P.r.elbow.rotation.x = -flex;
      // a peel slides through the baker's hands into the oven and back (cfg.slide: [from, how far], m along the handle)
      if (cfg.slide && tool?.userData.axis) tool.position.copy(tool.userData.axis).multiplyScalar(cfg.slide[0] + cfg.slide[1] * push);
      // the wrist keeps a long tool (a peel, a paddle) at the angle the shoulder gives it, so the elbow moves it, not tips it
      P.r.hand.rotation.x = (cfg.push || cfg.stir ? flex : cfg.smooth ? 0.5 * flex : 0) + (cfg.wrist ?? 0);
      P.l.elbow.rotation.x = cfg.both ? -flex : -(0.3 + 0.05 * br);
      if (STRIKE) {
        P.body.rotation.x -= 0.09 * (1 - s01) + 0.1 * pull; // leans back on the backswing and after the blow, drives through the stroke
        const after = (u - cfg.hit - DWELL) * cfg.period;
        if (after > 0 && after < 0.35) dip = 0.045 * Math.sin((after / 0.35) * Math.PI); // the knees give after the blow
      }
      if (cfg.push) { pz = 0.13 * Math.sin(c * Math.PI * 2); P.body.rotation.x += 0.12 * push; dip = 0.03 * push; }
      // the head on the work, a glance aside now and then
      const glance = 0.5 * Math.max(0, Math.sin((t + ph) * 0.55)) ** 6 * Math.sign(Math.sin((t + ph) * 0.21) + 0.3);
      nod(P, 0.18 + 0.1 * s01 - 0.12 * Math.abs(glance));
      P.head.rotation.y = P.hat.rotation.y = 0.08 * Math.sin((t + ph) * 0.9) + glance;
      if (g > 0) {
        // the pause: stand up straight, then a hand to the brow, a stretch of the back, or a look round
        const k = ck.q.kind, w = restS * 7;
        P.body.rotation.x = THREE.MathUtils.lerp(P.body.rotation.x, k === 1 ? -0.22 : -0.04, g);
        if (k !== 2) P.l.g.rotation.x = THREE.MathUtils.lerp(P.l.g.rotation.x, k === 0 ? -2.1 : 0.55, g); // a look round: the hand stays where it was
        if (k !== 2) P.l.g.rotation.z = THREE.MathUtils.lerp(P.l.g.rotation.z, k === 0 ? 0.55 + 0.18 * Math.sin(w) : -0.25, g);
        if (k !== 2) P.l.elbow.rotation.x = THREE.MathUtils.lerp(P.l.elbow.rotation.x, k === 0 ? -2.0 : -1.7, g);
        if (cfg.both) { P.r.g.rotation.z = THREE.MathUtils.lerp(P.r.g.rotation.z, 0, g); }
        const look = k === 2 ? 0.75 * Math.sin(restS * 1.9) : k === 1 ? 0 : 0.1;
        nod(P, THREE.MathUtils.lerp(P.head.rotation.x, k === 1 ? -0.25 : k === 0 ? 0.12 : 0, g));
        P.head.rotation.y = P.hat.rotation.y = THREE.MathUtils.lerp(P.head.rotation.y, look, g);
        dip *= 1 - g; pz *= 1 - g;
      }
    }
    if (!P.legs2) return;
    // the weight from one foot to the other, the spine tilting against it
    const sway = (cfg.sway ?? 0.028) * Math.sin((t + ph) * Math.PI * 2 / 4.7);
    P.body.position.set(sway, 0.62 - dip, pz);
    P.body.rotation.z += -0.7 * sway;
    legIK(P, FEET);
  };
  // owner 2026-12-24 (the critic: the anvil, the tree and the bell cut off at the picture's edge): the camera looks between the worker and
  // the work, not at the worker; cfg.frame [x, z] says where for the scenes whose props stand elsewhere
  // a lamp of the picture for those who work under an awning or in black: a tool against the dark is not seen (the critic, 2026-12-24)
  if (shop || cfg.hood || cfg.lamp) { const lamp = new THREE.PointLight('#ffe4bd', 11, 6.5, 1.5); lamp.position.set(0.9, 2.5, 2.3); group.add(lamp); }
  const between = act?.focus ? act.focus.clone() : cfg.frame ? new THREE.Vector3(cfg.frame[0], 0, cfg.frame[1]) : cfg.archer || cfg.props === 'none' || cfg.errand || cfg.adit || cfg.haul || cfg.lunge || cfg.juggle || cfg.dance ? new THREE.Vector3() : new THREE.Vector3(impact.x, 0, impact.z).multiplyScalar(0.55).clampLength(0, 0.62);
  const focus = cfg.archer ? group.localToWorld(new THREE.Vector3(0, 1.1, 0).lerp(impact, 0.4)) : group.localToWorld(between.setY(cfg.focusH ?? 1.1));
  const ws = {
    group,
    focus,
    labelPos,
    liveLabel: !!cfg.adit, // the miner walks out of the adit: the label goes with him
    arc: cfg.arc ?? (cfg.queue ? [0.5, 0.02] : undefined), // (the customers stand on the right: the camera stays clear of them)
    radius: cfg.radius, // closer than usual for people on the ground
    face,
    sound: cfg.sound,
    strikeTimes,
    rig: P,
    tool,
    rests: !!act?.rests, // (an act that puts its own tool aside while it gives something: visit.js `giving`)
    juggled: act?.juggled ?? balls, // the juggler's balls or torches (visit.js: caught and held while the juggler greets a guest)
    props: propsG, // the scene's props (clipcheck.js)
    impact, // where the tool strikes, scene frame
    cfg,
    /** The work's clock at t: { k (stroke), u (0..1 through it), restS (seconds into a pause, -1 outside one) }. */
    clock: (t) => { if (!cyc) { const c = (t + offset) / cfg.period; return { k: Math.floor(c), u: c - Math.floor(c), restS: -1 }; } const q = clock(t); return { k: q.q.k, u: q.u, restS: q.restS }; },
    // where the eyes rest while working (pov.js): the spot the tool strikes, the work on the bench
    workPoint: (out) => { group.updateMatrixWorld(true); return group.localToWorld(out.copy(impact)); },
    update(t) {
      P.l.g.rotation.set(0, 0, 0); P.body.rotation.set(0, 0, 0); if (P.legs2) P.body.position.set(0, 0.62, 0); // life() adds to a fresh pose
      const { a, k: cycleK, u: cycleU } = pose(t);
      const c = cyc || cfg.once ? cycleK + cycleU : (t + offset) / cfg.period;
      // facing the work again (a visitor turns the worker round, visit.js)
      P.root.rotation.y = 0;
      P.r.g.position.x = 0.3;
      P.r.g.rotation.set(a, 0, 0);
      if (cfg.both) { P.l.g.rotation.x = a * 0.95; P.l.g.rotation.z = 0.28; P.r.g.rotation.z = -0.28; } // hands meet on the handle
      else if (cfg.left !== undefined) P.l.g.rotation.x = cfg.left + (cfg.look || cfg.still ? 0 : 0.05 * Math.sin(t * 3));
      if (cfg.wave) { P.r.g.rotation.z = 0.35; }
      const swing = (a - cfg.raise) / ((down - cfg.raise) || 1); // 0 raised .. 1 down
      P.body.rotation.x = cfg.bend * THREE.MathUtils.clamp(swing, 0, 1);
      if (cfg.sweep || cfg.stir) P.body.rotation.x = cfg.bend;
      if (cfg.sweep) P.body.rotation.y = twist(cycleU);
      if (cfg.stir) {
        const z = (cfg.stirZ ?? 0.3) * Math.cos(c * Math.PI * 2);
        P.r.g.rotation.z = z - (cfg.both ? 0.28 : 0);
        if (cfg.both) { P.l.g.rotation.x = a; P.l.g.rotation.z = z + 0.28; }
      }
      if (archer) {
        // side on to the target: the bow arm points at it, the string comes back to the cheek
        const u = cycleU;
        const draw = u < 0.15 ? 0 : u < 0.45 ? ease((u - 0.15) / 0.3) : u < 0.55 ? 1 : 0;
        P.body.rotation.set(0, 1.3, 0);
        P.l.g.rotation.set(0, 0, -1.52);
        P.r.g.position.x = lerp(0.3, 0.42, draw);
        P.r.g.rotation.set(0, 0, lerp(-1.5, -1.75, draw));
        P.legs[0].rotation.x = 0.2; P.legs[1].rotation.x = -0.2;
        P.root.updateMatrixWorld(true);
        const nock = P.body.worldToLocal(P.r.hand.getWorldPosition(v));
        if (u >= 0.55 || u < 0.08) nock.set(archer.tipTop.x, 0.8, 0); // loosed: the string is straight again
        const s = archer.string.geometry.attributes.position;
        s.setXYZ(1, nock.x, nock.y, 0);
        s.needsUpdate = true;
        archer.nocked.visible = u >= 0.08 && u < 0.55;
        archer.nocked.position.set(nock.x, nock.y, 0);
        // in flight from the loose to the hit, then stuck in the target until the next one is drawn
        const q = THREE.MathUtils.clamp((u - 0.55) / (cfg.hit - 0.55), 0, 1);
        archer.flying.visible = u >= 0.55 && !(cfg.once && u >= cfg.hit); // (in the animal from then on)
        const from = group.worldToLocal(P.body.localToWorld(w.set(-0.25, 0.85, 0))).clone();
        const jitter = cfg.once ? 0 : (rand01(seed, 'arrow', id, cycleK) - 0.5) * 0.3;
        // the nock stops short of the target so that only the head is in the straw
        const end = v.set(-Math.cos(1.3), 0, Math.sin(1.3)).multiplyScalar(-0.62).add(impact).add(w.set(jitter, jitter * 0.7, 0));
        archer.flying.position.copy(from).lerp(end, q);
        // (2026-12-25, the critic: the arrow in the target vanished) those of the shots before stay in the straw; and the bow kicks as it looses
        archer.stuck?.forEach((m, j) => { const o = (rand01(seed, 'arrow', id, cycleK - 1 - j) - 0.5) * 0.3; m.position.copy(end).add(w.set(o - jitter, (o - jitter) * 0.7, 0)); });
        P.body.rotation.x += -0.13 * Math.exp(-((((u - 0.59) * cfg.period) / 0.09) ** 2));
      }
      if (net) {
        const u = cycleU, age = (u - cfg.hit) * cfg.period;
        net.visible = age >= 0;
        if (tool) tool.visible = !(u > cfg.hit && u < 0.9); // the bundle leaves the hands, then is pulled back in
        if (age >= 0) {
          const open = Math.min(1, age / 0.35);
          net.scale.setScalar(0.25 + 0.95 * ease(open));
          net.position.y = impact.y + lerp(0.6, 0.02, open);
          net.material.opacity = 0.9 * Math.min(1, (1 - u) * 6);
        }
      }
      for (const f of anim) f(t, c, THREE.MathUtils.clamp(swing, 0, 1));
      if (cfg.carry) {
        // pick a log up from the pile on the left, turn and lay it on the cart in front
        const u = cycleU, turn = u < 0.4 ? 1 - ease(u / 0.4) : u < 0.6 ? 0 : ease((u - 0.6) / 0.4);
        P.root.rotation.y = 1.25 * turn;
        const low = Math.abs(Math.cos(Math.PI * u)); // bent down at the pile and at the cart
        P.body.rotation.x = cfg.bend * low;
        if (tool) tool.visible = u > 0.05 && u < 0.5;
      }
      if (cfg.lute) {
        // strumming hand on the strings, the other hand moving along the neck, head nodding to the tune
        P.r.g.rotation.set(-0.75 + 0.12 * Math.sin(t * 13), 0, -0.45 + 0.1 * Math.sin(t * 13));
        P.l.g.rotation.set(-1.35 + 0.08 * Math.sin(t * 2.1), 0, -0.25);
        P.body.rotation.set(-0.05, 0.12 * Math.sin(t * 1.3), 0.05 * Math.sin(t * 2.6));
      }
      if (cfg.drink) {
        // most of the time the bottle rests on the lap; every few seconds a long swig, head back
        const u = cycleU, lift = u < 0.14 ? ease(u / 0.14) : u < 0.42 ? 1 : u < 0.55 ? 1 - ease((u - 0.42) / 0.13) : 0;
        P.r.g.rotation.set(lerp(down, cfg.raise, lift), 0, lerp(-0.05, -0.4, lift)); if (P.r.elbow) { P.r.g.rotation.z = lerp(-0.05, 0.6, lift); P.r.elbow.rotation.set(-1.5 * lift, 0, -1.2 * lift); }
        const flask = tool?.userData.bottle, gulp = 0.09 * lift * Math.max(0, Math.sin(t * 7)); // (two or three gulps: he held still for half of the shot)
        if (flask) flask.quaternion.copy(flask.userData.rest);
        if (flask && lift > 0.02) { // the neck to his mouth, the bottom up
          P.body.rotation.set(cfg.bend - 0.09 * lift - gulp + 0.03 * Math.sin(t * 1.1), 0, 0.05 * Math.sin(t * 0.7)); P.root.updateMatrixWorld(true);
          const V3 = (x, y, z) => new THREE.Vector3(x, y, z), low = P.root.worldToLocal(P.r.hand.getWorldPosition(V3(0, 0, 0))), high = P.root.worldToLocal(P.body.localToWorld(V3(0.17, 1.1, 0.42)));
          reach(P, 'r', low.lerp(high, lift)); P.root.updateMatrixWorld(true);
          const mouth = P.body.localToWorld(V3(0, 0.98, 0.2)), at = flask.getWorldPosition(V3(0, 0, 0)), q = flask.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
          flask.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), mouth.sub(at).normalize().applyQuaternion(q)), lift);
        } // (the elbow out to the side: a straight arm across hid his face)
        P.body.rotation.set(cfg.bend - 0.09 * lift - gulp + 0.03 * Math.sin(t * 1.1), 0, 0.05 * Math.sin(t * 0.7));
        P.l.g.rotation.set(cfg.left, 0, 0.12);
      }
      if (cfg.sleep) {
        // flat on his back, arms flung out, the chest rising and falling
        P.root.rotation.set(-Math.PI / 2, 0, 0);
        P.root.position.set(0, 0.24, 1.6); propsG.position.z = 0.9; /* (2026-12-25: along the picture's middle; before the head and the sheep were cut by its left edge) */
        P.r.g.rotation.set(0.1, 0, -1.25); P.l.g.rotation.set(-0.3, 0, 1.0);
        P.body.scale.set(1, 1, 1 + 0.07 * Math.sin(c * Math.PI * 2));
        P.body.rotation.set(0, 0.08 * Math.sin(t * 0.3), 0);
        snores.forEach((z, i) => {
          const q = (c * 0.5 + i / 3) % 1;
          z.position.set(0.15 + 0.25 * q, 0.55 + 0.9 * q, -0.65 + 0.1 * Math.sin(q * 6 + i));
          z.scale.setScalar(0.16 + 0.22 * q);
          z.material.opacity = Math.sin(Math.PI * q) * 0.95;
        });
      }
      if (cfg.look) P.root.rotation.y = 0.5 * Math.sin(t * 0.8);
      if (cfg.chart) {
        // the pen runs over the parchment, a stroke each way; the other hand holds it flat (the clock's pauses look up from it)
        P.r.g.rotation.z = 0.1 * Math.sin(c * Math.PI * 3) + 0.04;
      }
      if (cfg.pack) {
        // owner 2026-12-19: both hands on the straps of the pack, hauling the cinch tight: lean back, pull, ease, again
        const pull = 0.5 + 0.5 * Math.sin(c * Math.PI * 2);
        P.body.rotation.set(0.28 - 0.14 * pull, -0.08, 0);
        // (the arm angles that put the hands on the bag's strap, solved for the mule's place: pull 0 hands high and close, 1 low and out)
        P.r.g.rotation.set(lerp(-0.24, -0.44, pull), 0, lerp(0, 0.02, pull)); P.r.elbow.rotation.x = lerp(-1.9, -0.98, pull);
        P.l.g.rotation.set(lerp(-0.34, -0.68, pull), 0, lerp(0.06, 0.08, pull)); P.l.elbow.rotation.x = lerp(-1.6, -0.56, pull);
      }
      if (cfg.lookout) {
        // on the rise, the staff planted in the right hand; the left hand goes up over the eyes to look far, comes down, and he
        // turns slowly along the horizon (owner 2026-12-19: the hand beside the face, never through it)
        const sh = ease(THREE.MathUtils.clamp(0.5 + 0.9 * Math.sin(c * Math.PI * 2 - 0.6), 0, 1));
        P.root.position.y = 0.34;
        P.root.rotation.y = -0.6 + 0.55 * Math.sin(c * Math.PI) + 0.1 * Math.sin(t * 1.3); // (turning along the horizon, his face to the camera's side)
        P.r.g.rotation.set(-0.25, 0, 0.08); P.r.elbow.rotation.x = -0.2;
        P.l.g.rotation.set(lerp(-0.15, -1.8, sh), 0.2 * sh, lerp(0.08, 0.4, sh)); P.l.elbow.rotation.x = lerp(-0.15, -1.4, sh); // the hand at the brow
        P.body.rotation.set(0.03 + 0.07 * sh, 0, 0);
        nod(P, 0.04 - 0.12 * sh);
      }
      if (cfg.sway) P.root.rotation.z = 0.06 * Math.sin(t * 1.3);
      if (cfg.dance) {
        // flapping, hopping and spinning: the town weirdo
        const c = (t + offset) / cfg.period;
        P.l.g.rotation.set(THREE.MathUtils.lerp(cfg.raise, cfg.down, 0.5 + 0.5 * Math.sin(c * Math.PI * 2)), 0, 0.6 + 0.5 * Math.sin(c * Math.PI * 4));
        P.r.g.rotation.z = -0.6 - 0.5 * Math.sin(c * Math.PI * 4);
        P.root.position.y = 0.18 * Math.abs(Math.sin(c * Math.PI * 2));
        P.root.rotation.y = t * 1.8;
        P.body.rotation.z = 0.2 * Math.sin(c * Math.PI * 2);
      }
      if (cfg.juggle) {
        P.l.g.rotation.x = THREE.MathUtils.lerp(cfg.down, cfg.raise, 0.5 - 0.5 * Math.sin(((t + offset) / cfg.period) * Math.PI * 2));
        P.l.g.rotation.z = cfg.torches ? 0.42 : 0.32; P.r.g.rotation.z = cfg.torches ? -0.42 : -0.32;
        balls.forEach((b, i) => {
          const ph = ((t + offset) / (cfg.period * 1.5) + i / 3) % 1; // each ball flies from one hand to the other and back
          const side = ph < 0.5 ? 1 : -1, q = (ph % 0.5) * 2;
          const wide = cfg.torches ? 0.5 : 0.36; /* (round the face, not across it) */
          b.position.set(side * wide * Math.cos(Math.PI * q) * (1 + 0.25 * Math.sin(Math.PI * q)), 1.05 + 4 * q * (1 - q) * (cfg.torches ? 1.6 : 0.95), cfg.torches ? 0.72 : 0.5);
          if (cfg.torches) {
            b.rotation.set(0, 0, side * (0.4 + q * Math.PI * 2)); // a full turn in the air
            b.userData.flame.scale.set(1, 0.85 + 0.25 * Math.sin(t * 23 + i * 2), 1);
          }
        });
      }
      if (cfg.flute) {
        // both hands up at the flute, fingers busy, swaying to the tune
        P.r.g.rotation.set(-1.25, 0, -0.5 + 0.04 * Math.sin(t * 17));
        P.l.g.rotation.set(-1.45, 0, 0.5 + 0.04 * Math.sin(t * 13));
        P.body.rotation.set(-0.04 + 0.04 * Math.sin(t * 2.4), 0.12 * Math.sin(t * 1.2), 0.06 * Math.sin(t * 2.4));
      }
      if (cfg.read) {
        // reads the plan, then looks up at the building going up, then back down at the plan
        const up = ease(THREE.MathUtils.clamp(0.5 + 0.9 * Math.sin((t + offset) * 0.9), 0, 1));
        P.r.g.rotation.set(-1.05, 0, -0.32); P.l.g.rotation.set(-1.05, 0, 0.32);
        P.body.rotation.set(lerp(0.2, -0.08, up), lerp(0, 0.35, up) * Math.sin((t + offset) * 0.45), 0);
      }
      if (cart) {
        // walking along, the cart rolling behind; the camera waits halfway along the way
        // (in a longer shot he walked out of the picture, 29 December: slower, so that the way lasts to the cut)
        const last = (this?.shot?.t1 ?? t0 + 3) - t0, d = THREE.MathUtils.clamp(-1.36 + Math.min(0.85, 2.55 / last) * (t - t0), -2.2, 2.2);
        P.root.position.z = d;
        cart.position.z = d;
        for (const wh of cart.userData.wheels) wh.rotation.x = d / 0.42;
        { const { g, head } = cart.userData.rider, look = Math.sin(t * 1.7); g.rotation.set(0.05 * Math.sin(t * 7), 0.5 * look, 0.07 * Math.sin(t * 5.3)); g.position.y = 0.95 + 0.02 * Math.abs(Math.sin(t * 7)); head.rotation.set(0.1 + 0.12 * Math.sin(t * 9), 0.7 * Math.sin(t * 2.9), 0); }
        P.r.g.rotation.set(0.32, 0, -0.08); P.l.g.rotation.set(0.32, 0, 0.08); // arms back on the shafts
        P.body.rotation.set(cfg.bend, 0, 0);
        // the steps follow the ground covered (owner 2026-12-04: the legs were two sticks swinging), still at either end
        P.root.position.y = 0;
        stride(P, (d / strideLength(0.42)) * Math.PI * 2, Math.abs(d) < 2.2 ? 0.42 : 0, { arms: false });
      }
      if (cfg.errand) {
        // runs up to the door (the shot's first second), knocks, the door opens, the letter is handed over, a bow
        const s = t - t0, D = propsG.userData.door, run = s < 1.1, sph = s * 11;
        P.root.position.z = run ? -3.2 * (1 - s / 1.1) : 0;
        P.root.position.y = 0;
        const near = ease(THREE.MathUtils.clamp((s - 2.2) / 0.25, 0, 1)) * (1 - ease(THREE.MathUtils.clamp((s - 2.95) / 0.3, 0, 1))); if (!run) P.root.position.z = 0.3 * near; // (a step closer: the hands meet on the letter)
        const give = THREE.MathUtils.clamp((s - 2.3) / 0.4, 0, 1), handed = s > 2.75, bow = THREE.MathUtils.clamp((s - 2.9) / 0.3, 0, 1) * (1 - THREE.MathUtils.clamp((s - 3.5) / 0.3, 0, 1));
        P.body.rotation.set(run ? 0.2 : 0.4 * bow, 0, 0);
        P.r.g.rotation.set(run ? 0.7 * Math.sin(sph) : s < 1.9 ? -1.5 + 0.2 * Math.abs(Math.sin((s - 1.1) * Math.PI * 3.6)) : -0.1, 0, 0);
        P.l.g.rotation.set(run ? -1.2 : lerp(-1.0, -1.45, give) * (handed ? 0 : 1) - (handed ? 0.1 : 0), 0, 0.05);
        stride(P, sph, run ? 0.75 : 0, { arms: false }); // a run (owner 2026-12-04: the knees bend, the feet leave the ground)
        letterOut.visible = !handed;
        const open = THREE.MathUtils.clamp((s - 1.9) / 0.4, 0, 1);
        D.door.rotation.y = 2.75 * ease(open); // outward and round against the wall, on the side away from the messenger's bow (inward it vanished in the wall: the householder stood before a door that never opened, 2026-12-28)
        D.H.root.visible = open > 0.3;
        D.H.r.g.rotation.set(lerp(-0.2, -1.4, THREE.MathUtils.clamp((s - 2.35) / 0.4, 0, 1)) + (handed ? 0.5 * THREE.MathUtils.clamp((s - 2.8) / 0.4, 0, 1) : 0), 0, 0);
        D.letter.visible = handed;
        if (near > 0.3) { const meet = propsG.localToWorld(new THREE.Vector3(0.08, 1.05, 0.9)); reach(P, 'l', P.root.worldToLocal(meet.clone())); D.H.root.updateWorldMatrix(true, true); reach(D.H, 'r', D.H.root.worldToLocal(meet)); }
        nod(D.H, handed ? 0.3 : 0);
      }
      if (cfg.adit) {
        // out of the adit with the full cart, both pushing; tipped onto the pile; pulled back into the dark, empty
        const A = propsG.userData.adit, s = cycleU * cfg.period;
        const OUT = 1.4, TIP = [1.5, 1.9], HOLD = 2.4, BACK = [2.85, 5.6], Z0 = -3.0, Z1 = 1.4;
        const zc = s < OUT ? lerp(Z0, Z1, 1 - (1 - s / OUT) ** 2) : s < BACK[0] ? Z1 : lerp(Z1, Z0, ease(Math.min(1, (s - BACK[0]) / (BACK[1] - BACK[0]))));
        const moving = s < OUT || s > BACK[0], back = s > BACK[0];
        A.cart.position.set(0, 0, zc);
        A.cart.visible = zc > -2.5;
        for (const wh of A.wheels) wh.rotation.x = zc / 0.17;
        const ang = s < TIP[0] ? 0 : s < TIP[1] ? 1.9 * ease((s - TIP[0]) / (TIP[1] - TIP[0])) : s < HOLD ? 1.9 : s < HOLD + 0.35 ? 1.9 * (1 - ease((s - HOLD) / 0.35)) : 0;
        A.tip.rotation.z = -ang;
        const dt = s - TIP[0] - 0.25;
        A.load.forEach((m) => { m.visible = dt <= 0; });
        A.falling.forEach((m, i) => {
          m.visible = dt > 0 && s < BACK[1];
          if (!m.visible) return;
          const k = Math.min(1, dt / 0.45), ld = A.load[i].position;
          const fx = 0.65, fz = Z1 + ld.z, ex = 1.35 + 0.2 * (i % 3), ez = Z1 - 0.32 + 0.17 * i;
          m.position.set(lerp(fx, ex, k), lerp(0.75, 0.17 + 0.27 * (i % 2), k * k) + 0.25 * Math.sin(Math.PI * k), lerp(fz, ez, k));
          m.rotation.set(k * 5 + i, k * 3, i);
        });
        // the two behind the cart, hands on its back
        const zp = zc - 0.95, tipping = s >= TIP[0] - 0.1 && s < HOLD + 0.35;
        // owner 2026-11-25: far enough apart that their arms do not go through each other
        [[P, 0.5], [A.mate, -0.5]].forEach(([R, x], i) => {
          R.root.position.set(x, 0, zp);
          R.root.rotation.set(0, 0, 0);
          R.root.visible = zp > -2.05;
          const ph = s * 9 + i * 0.6, amp = moving ? 0.45 : 0;
          R.root.position.y = 0;
          R.body.rotation.set(back ? -0.05 : tipping ? 0.1 : 0.35, 0, 0);
          stride(R, ph, amp, { arms: false });
          R.r.g.position.x = 0.3;
          const lift = tipping ? Math.min(1, ang / 0.25) : 0, off = Math.min(1, Math.max(0, (ang - 0.9) / 0.3)); A.tip.updateMatrixWorld(true); R.root.updateMatrixWorld(true);
          for (const [q, hx] of [['r', 0.15], ['l', -0.15]]) { const h = new THREE.Vector3(hx, 0.78 + (back ? 0.02 * Math.sin(s * 9) : 0), 0.44); if (lift > 0) h.lerp(R.root.worldToLocal(A.tip.localToWorld(new THREE.Vector3(-0.45 + 0.5 * x + hx, 0.46, -0.53))), lift).lerp(new THREE.Vector3(2.3 * hx, 0.88, 0.16), off); reach(R, q, h); } // (both hands on the cart's back all the way, on its rim as it tips)
        });
        group.updateMatrixWorld(true);
        labelPos.copy(group.localToWorld(v.set(0.27, 2.35, Math.max(zp, -1.6))));
      }
      if (drips) {
        // honey running off the comb while it is carried to the tub
        const arr = drips.geometry.attributes.position.array, show = !!tool?.visible;
        group.updateMatrixWorld(true);
        const hand = group.worldToLocal(P.r.hand.getWorldPosition(v));
        for (let i = 0; i < 10; i++) {
          const q = (t * 1.7 + i / 10) % 1, y = hand.y - 0.28 - 0.9 * q * q;
          if (!show || y < 0.05) { arr[i * 3 + 1] = -1e4; continue; }
          arr[i * 3] = hand.x + 0.05 * Math.sin(i * 2.3); arr[i * 3 + 1] = y; arr[i * 3 + 2] = hand.z + 0.04 * Math.cos(i * 1.7);
        }
        drips.geometry.attributes.position.needsUpdate = true;
      }
      if (cfg.treaty) {
        // stands up from the treaty to shake the envoy's hand across the table (props 'treaty'), then back to the quill
        const u = cycleU;
        if (u > 0.55 && u < 0.98) {
          const shake = u > 0.62 && u < 0.92;
          P.body.rotation.set(shake ? 0.08 : 0, 0, 0);
          P.r.g.rotation.set(shake ? -1.45 + 0.1 * Math.sin(t * 14) : -0.5, 0, 0);
          P.l.g.rotation.set(-0.2, 0, 0.05);
        }
      }
      if (line) {
        // facing the horse as it goes round him, the line out to its head, the whip held out behind it
        const L = propsG.userData.lunge, phi = c * Math.PI * 2;
        P.root.rotation.y = phi;
        P.r.g.rotation.set(-1.35, 0, 0.25);
        P.l.g.rotation.set(-0.7, 0, -0.75);
        group.updateMatrixWorld(true);
        line.position.copy(group.worldToLocal(P.r.hand.getWorldPosition(v)));
        const head = group.worldToLocal(L.horse.localToWorld(w.set(0, 2.05, 1.2)));
        head.sub(line.position); line.scale.y = head.length(); line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), head.normalize());
      }
      // a loaf on the peel on the way into the oven, none on the way back
      if (cfg.loaf && tool?.userData.loaf) tool.userData.loaf.visible = Math.cos(c * Math.PI * 2) > 0;
      // particles from the last two impacts
      if (pts) {
        const arr = pts.geometry.attributes.position.array;
        const c = (t + offset) / cfg.period;
        // the impacts of the clock's strokes (none during a pause)
        const hits = [];
        if (cyc) for (let i = clock(t).i; i >= 0 && hits.length < 2; i--) { const h = cyc[i].s + cfg.hit * cyc[i].d; if (h <= t) hits.push([cyc[i].k, t - h]); }
        for (let slot = 0; slot < 2; slot++) {
          const k = cyc ? hits[slot]?.[0] ?? -99 : Math.floor(c - cfg.hit) - slot;
          const age = cyc ? hits[slot]?.[1] ?? -1 : (c - k - cfg.hit) * cfg.period;
          for (let i = 0; i < fx.n; i++) {
            const j = (slot * fx.n + i) * 3;
            if (age < 0 || age > fx.life) { arr[j] = arr[j + 1] = arr[j + 2] = 1e4; continue; }
            const r = (q) => rand01(seed, 'fx', id, k, i, q);
            const ang = r(0) * Math.PI * 2, sp = THREE.MathUtils.lerp(fx.speed[0], fx.speed[1], r(1)), up = THREE.MathUtils.lerp(fx.up[0], fx.up[1], r(2));
            v.set(Math.cos(ang) * sp, up, Math.sin(ang) * sp * 0.7 + (fx.bias ?? 0.4));
            arr[j] = impact.x + v.x * age;
            arr[j + 1] = Math.max(0.03, impact.y + v.y * age - (fx.g ?? 4.9) * age * age);
            arr[j + 2] = impact.z + v.z * age;
          }
        }
        pts.geometry.attributes.position.needsUpdate = true;
        pts.material.opacity = fx.op ?? (fx.add ? 1 : 0.85);
      }
      life(t, a, c, cycleU);
      if (job === 'crier' && variant === 'stand') { // the proclamation unrolled in his free hand, read out between the strokes of the bell
        if (!P.l.scroll) { const g = P.l.scroll = new THREE.Group(); for (const [o, m] of [[boxGeo(0.34, 0.44, 0.012).translate(0, -0.24, 0), M.clothIvory], [cylGeo(0.025, 0.025, 0.42, 8).rotateZ(Math.PI / 2), M.woodDark], [cylGeo(0.03, 0.03, 0.42, 8).rotateZ(Math.PI / 2).translate(0, -0.47, 0), M.clothIvory], ...[0, 1, 2, 3, 4].map((i) => [boxGeo(0.24, 0.014, 0.016).translate(0, -0.1 - 0.065 * i, 0), M.woodDark])]) { const q = new THREE.Mesh(o, m); q.castShadow = true; g.add(q); } propsG.add(g); }
        const g = P.l.scroll, at = new THREE.Vector3(-0.3, 1.24 + 0.015 * Math.sin(t * 5), 0.5); reach(P, 'l', at); P.root.updateMatrixWorld(true);
        propsG.worldToLocal(P.l.hand.getWorldPosition(g.position)); g.rotation.set(-0.25, 0, 0); nod(P, 0.22 + 0.08 * Math.sin(t * 2.6)); P.head.rotation.y = P.hat.rotation.y = -0.3;
      }
      if (propsG.userData.quill) { // the pen in his right hand, the left flat on the page
        const at = (x, y, z, o = propsG) => P.root.worldToLocal(o.localToWorld(new THREE.Vector3(x, y, z))); propsG.updateMatrixWorld(true);
        reach(P, 'r', at(0, 0.15, 0, propsG.userData.quill)); reach(P, 'l', at(-0.3, 0.97, 0.5)); nod(P, 0.3 + 0.07 * Math.sin(t * 3.4)); P.head.rotation.y = P.hat.rotation.y = -0.9 * propsG.userData.quill.position.x; // his eyes follow the line
      }
      if (cfg.props === 'anvil') { // the tongs from his free hand to the hot iron (it reached out to nothing)
        const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
        const G = (propsG.userData.tongs ??= (() => { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(cylGeo(0.013, 0.015, 1.16, 6).rotateZ(s * 0.03).translate(s * 0.014, 0.44, 0), M.iron); m.castShadow = true; g.add(m); } propsG.add(g); return g; })());
        const iron = V3(-0.12, 0.79, 0.62), near = P.root.worldToLocal(propsG.localToWorld(iron.clone()));
        reach(P, 'l', V3(-0.24, near.y + 0.2, Math.min(near.z - 0.3, 0.5))); P.root.updateMatrixWorld(true);
        const hand = propsG.worldToLocal(P.l.hand.getWorldPosition(V3(0, 0, 0))), d = iron.sub(hand);
        G.position.copy(hand); G.scale.set(1, d.length(), 1); G.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
      }
      act?.update({ t, giving: this?.giving?.(t) ?? 0, s: Math.max(0, t - t0), k: cycleK, u: cycleU, hit: cfg.hit ?? 0.5, period: cfg.period });
    },
  };
  return withLevel(ws, job, ladder, level, M, toCam, variant, shop);
}

/**
 * Trade levels (owner 2026-12-02, levels.js): the worn pieces on the worker, the set pieces of the work place around
 * the scene (in the scene's own frame: under the props, so clipcheck.js sees them, undoing the props' calibration shift).
 */
function withLevel(ws, job, ladder, level, M, toCam, variant = null, shop = false) {
  ws.level = level | 0;
  if (!ws.level || !LADDERS[ladder]) return ws;
  const worn = wearLevel(ws.rig, { job: ladder, level }, M);
  // the work place's pieces only in the trade's own scene (an apprentice wears the pieces, the yard stays his master's),
  // and only in the scenes that have room for them (levels2.js SET_SCENES: not out in the square or on a round of doors)
  const home = ladder === job && setsIn(ladder, variant);
  const set = setPieces(ws.props, ladder, home ? level : 0, 'work', M, { rig, shop, stall: variant === 'stall' });
  set.group.position.copy(ws.props.position).negate();
  // at a shop front the pieces stand along the front, in the worker's own frame (levels.js `shop` spots); from level 3
  // the camera steps back to take them in
  if (shop) { set.group.rotation.y = -ws.props.rotation.y; if (home && level >= 3 && set.group.children.length) ws.levelRadius = 8.6; }
  // the ladders are laid out for a camera on the scene's -x/+z side (CAM_DIR, a croft shot); a place whose camera stands
  // elsewhere (a field, the tavern's door) turns the layout round the worker to keep the pieces beside and behind them
  else if (toCam) {
    const q = ws.group.getWorldQuaternion(new THREE.Quaternion()).invert();
    const c = toCam.clone().setY(0).normalize().applyQuaternion(q);
    set.group.rotation.y = Math.atan2(c.x, c.z) - Math.atan2(CAM_DIR.x, CAM_DIR.z);
  }
  const base = ws.update;
  ws.update = function (t) { base.call(this, t); worn?.(t); set.update(t); };
  return ws;
}
