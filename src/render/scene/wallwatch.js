// Guards up on the walls (owner 2026-10-21), on the castle's wall walk or on top of the Second Wall once it
// is finished: the day watch (a guard walks the wall, stops and looks out over the land), the night watch
// (the same at dusk, by a brazier burning on the wall walk) and the changing of the guard (the new guard
// marches up, both salute, the old guard marches off and the new one takes the post). Some guards carry a
// bow and a quiver instead of the spear. Same interface as the other away scenes: { group, labels,
// labelPos, banner, focus, cam, update, phase? }.
import * as THREE from 'three';
import { JOBS } from '../../sim/tiers.js';
import { rand01 } from '../../sim/prng.js';
import { heightAt } from '../../sim/world.js';
import { wallLayout } from '../../sim/wall.js';
import { ROYAL } from './textures.js';
import { boxGeo, cylGeo } from './kit.js';
import { toolGeo, nod } from './work.js';
import { crow } from './howto/raptor.js';
import { wearHero } from './levels.js';
import { person, stride, castTag, flameMaterial, flicker, ease, clamp01 } from './stories/common.js';
import { reach } from './stories/masterpiece.js';

const lerp = THREE.MathUtils.lerp;
// from one heading toward another the short way round
const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
const WALL2_H = 9; // the Second Wall's height above the ground (buildings.js buildWall2)
const BOW_SHARE = 0.4; // about this many guards on the walls carry a bow

/** A longbow held at the side in the left hand (hand frame, arm along -y): stave upright, string inward. */
function bow(M) {
  const g = new THREE.Group();
  const stave = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.02, 5, 20, Math.PI * 0.8).rotateZ(Math.PI * 0.6).translate(0.62, 0, 0), M.wood);
  stave.castShadow = true;
  g.add(stave);
  const end = [0.62 + 0.62 * Math.cos(Math.PI * 0.6), 0.62 * Math.sin(Math.PI * 0.6)];
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(end[0], end[1], 0), new THREE.Vector3(end[0], -end[1], 0)]), new THREE.LineBasicMaterial({ color: '#efe6d2' })));
  g.rotation.y = Math.PI / 2; // the bow's plane along the way the guard faces
  return g;
}

/** A quiver of arrows on the back. */
function quiver(M) {
  const g = new THREE.Group();
  g.add(Object.assign(new THREE.Mesh(cylGeo(0.08, 0.07, 0.6, 8), M.woodDark), { castShadow: true }));
  for (let i = 0; i < 4; i++) g.add(new THREE.Mesh(boxGeo(0.07, 0.1, 0.01).translate((i % 2 - 0.5) * 0.06, 0.36, (i < 2 ? -1 : 1) * 0.02), M.clothIvory));
  g.position.set(0.12, 0.62, -0.24);
  g.rotation.z = -0.35;
  return g;
}

const OUT = -0.3; // ...and the bow's arm how far to the side
const HOLD = 0.8; // how far forward the arm with the spear is held: lower, the hand was lost against the coat (the critic, 2026-12-27)
/** A guard with a helmet and a spear, or (archer) a bow and a quiver. */
function guard(M, color, archer, main = archer ? 'l' : 'r') { // main: the hand with the weapon, the one toward the camera (from behind the body the spear seemed to stand alone, the critic, 2026-12-28)
  const P = person(M, color);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.18, 0), M.iron);
  helm.castShadow = true;
  helm.visible = !P.hat?.children.some((c) => !c.visible); // (a trade with its own helmet wears that one alone: outfits.js)
  helm.userData.helm = true; // a level's helmet takes its place (levels.js)
  P.body.add(helm);
  if (archer) { const b = bow(M), up = new THREE.Group(); up.add(b); up.rotation.x = HOLD; P[main].hand.add(up); /* (upright in the hand held before him: at his side it hung through the coat, the critic, 2026-12-28) */ const q = quiver(M); q.position.y -= 0.14; P.body.add(q); /* (the arrows' ends stood beside his cheek) */ } else { const sp = toolGeo('spear', M); sp.rotation.x = HOLD; sp.translateY(-0.12); P[main].hand.add(sp); } // (upright in a hand held 0.35 forward: it slanted across the body, the critic, 2026-12-27)
  P.archer = archer; P.main = P[main]; P.free = P[main === 'r' ? 'l' : 'r']; P.freeSide = main === 'r' ? 'l' : 'r'; P.sd = main === 'r' ? -1 : 1; // (sd: the free hand's side)
  return P;
}

/** Arms while walking: the spear upright at the shoulder, or the bow carried low at the side. */
function carry(P, ph) {
  P.r.elbow?.rotation.set(0, 0, 0); P.l.elbow?.rotation.set(0, 0, 0);
  const s = Math.sin(ph);
  P.main.g.rotation.set(-HOLD, 0, P.archer ? OUT * P.sd : 0); P.free.g.rotation.set(0.3 * P.sd * -s, 0, 0);
}

/** Standing and looking out: the free hand shades the eyes now and then. */
function lookOut(P, q, t) {
  const shade = q * clamp01(Math.sin(t * 0.9) * 3 + 1.5);
  const hand = P.free;
  const sx = P.sd;
  hand.elbow?.rotation.set(0, 0, 0); hand.g.rotation.set(0, 0, 0);
  if (shade > 0.01) { // the flat hand at the brow, the elbow bent (a straight arm stood up beside the helmet)
    P.root.updateMatrixWorld(true); const at = (x, y, z) => P.root.worldToLocal(P.body.localToWorld(new THREE.Vector3(x, y, z)));
    reach(P, P.freeSide, at(sx * 0.34, 0.2, 0.08).lerp(at(sx * 0.09, 1.12, 0.3), shade));
  }
  P.main.g.rotation.set(-HOLD, 0, P.archer ? OUT * P.sd : 0);
}

/** A fire basket on three legs, lit at dusk. Returns { group, update(t) }. */
function brazier(M) {
  const group = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(cylGeo(0.025, 0.025, 1.0, 5), M.iron);
    leg.position.set(Math.cos(a) * 0.2, 0.48, Math.sin(a) * 0.2);
    leg.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
    group.add(leg);
  }
  group.add(new THREE.Mesh(cylGeo(0.32, 0.18, 0.22, 10).translate(0, 1.0, 0), M.iron));
  const flames = [['#ff7a1a', 0.26, 0.6], ['#ffb347', 0.18, 0.45], ['#ffe08a', 0.1, 0.3]].map(([c, r, h], k) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8).translate(0, h / 2, 0), flameMaterial(c));
    f.position.y = 1.08;
    f.userData.k = k;
    group.add(f);
    return f;
  });
  const light = new THREE.PointLight('#ff9a4a', 11, 16, 1.8);
  light.position.y = 1.5;
  group.add(light);
  return {
    group,
    update(t, on) {
      light.visible = on;
      for (const f of flames) flicker(f, t, f.userData.k * 3);
      light.intensity = 11 * (1 + 0.1 * Math.sin(t * 17) + 0.06 * Math.sin(t * 29));
    },
  };
}

// the scene along the walk: the new guard starts BEHIND before the post, the camera stands AHEAD after it
const BEHIND = 6.5, AHEAD = 5.5, SCENE = BEHIND + AHEAD + 1;

/** The stretch of a piece of the Second Wall clear of its towers and gate towers: [from, to], metres from its start. */
export function freeWalk(s, { towers, gates }) {
  const c = Math.cos(s.rot), sn = Math.sin(s.rot);
  let from = 0, to = s.hw * 2;
  const block = (x, z, r) => {
    const along = (x - s.x) * c + (z - s.z) * sn, across = Math.abs((z - s.z) * c - (x - s.x) * sn);
    if (across > r + 1.5 || Math.abs(along) > s.hw + r) return;
    if (along < 0) from = Math.max(from, s.hw + along + r); else to = Math.min(to, s.hw + along - r);
  };
  for (const [x, z] of towers) block(x, z, 4.4); // (buildings.js buildWall2)
  for (const g of gates) for (const k of [-1, 1]) block(g.x + Math.cos(g.rot) * k * 7, g.z + Math.sin(g.rot) * k * 7, 3.5);
  return [from, to];
}

/**
 * The stretch of wall walk the scene uses: { a, dir, len, inside } (a at the walking height, dir along the
 * walk, inside: across it toward the town or the courtyard). The castle: one of its three long wall walks;
 * the Second Wall: a long straight piece near the town, picked per day.
 */
function walkOf({ where, castle, w, state, pick }) {
  if (where === 'wall2') {
    // owner 2026-12-23: only a piece with room for the whole scene between its towers (they have no door on the wall walk: the new
    // guard of day 69 came out of the stone); `free` is the clear stretch along the piece
    const layout = wallLayout(w, state.wall2.pts);
    const all = layout.pieces.filter((s) => s.hw * 2 >= 12).map((s) => ({ s, free: freeWalk(s, layout) }));
    const roomy = all.filter((p) => p.free[1] - p.free[0] >= SCENE);
    const pieces = (roomy.length ? roomy : all).sort((p, q) => Math.hypot(p.s.x - 102, p.s.z) - Math.hypot(q.s.x - 102, q.s.z)).slice(0, 6);
    const { s, free } = pieces[Math.floor(pick * pieces.length)];
    const c = Math.cos(s.rot), sn = Math.sin(s.rot);
    const y = Math.max(heightAt(w, s.x, s.z), 1.6) + WALL2_H;
    const out = ((s.x - 150) * -sn + s.z * c) > 0 ? 1 : -1; // as the battlements in buildWall2
    return { a: new THREE.Vector3(s.x - c * s.hw, y, s.z - sn * s.hw), dir: new THREE.Vector3(c, 0, sn), len: s.hw * 2, inside: new THREE.Vector3(sn * out, 0, -c * out), lane: 0.4, free };
  }
  const walk = castle.guardWalks[Math.floor(pick * 3)];
  const a = new THREE.Vector3(...walk.a), b = new THREE.Vector3(...walk.b);
  const dir = b.clone().sub(a).normalize();
  const mid = a.clone().lerp(b, 0.5);
  const inside = new THREE.Vector3(-dir.z, 0, dir.x);
  if (inside.x * -mid.x + inside.z * -mid.z < 0) inside.negate(); // toward the keep
  return { a, dir, len: a.distanceTo(b), inside, lane: 0.5, free: [0, a.distanceTo(b)] };
}

/**
 * @param where  'castle' | 'wall2'
 * @param mode   'day' | 'night' | 'change'
 * @param later  the crow comes this much later in the shot (a new level is told first, then the crow: day 73)
 * @param hero   the named guard shown (or null); `tag` puts a small name tag on them (everyday shots)
 */
export function buildWallWatch({ where = 'castle', mode = 'day', castle, w, state, M, seed, hero, tag = true, later = 0 }) {
  const pick = rand01(seed, 'wallwatch', state.day, hero?.id ?? -1);
  const { a, dir, len, inside, lane, free } = walkOf({ where, castle, w, state, pick });
  const at = (s, side = lane) => a.clone().addScaledVector(dir, s).addScaledVector(inside, side);
  const faceAlong = Math.atan2(dir.x, dir.z), faceBack = Math.atan2(-dir.x, -dir.z), faceOut = Math.atan2(-inside.x, -inside.z);
  const group = new THREE.Group();
  group.visible = false;
  // owner 2026-11-15: a guard who asked to be an archer always carries the bow (names[id].bow)
  const archer = (id) => hero?.job === 'guard' && (!!state.names?.[id]?.bow || rand01(seed, 'bow', id) < BOW_SHARE);
  const heroColor = hero ? JOBS[hero.job]?.color || ROYAL.blue : ROYAL.blue;
  const near = -inside.z * dir.x + inside.x * dir.z > 0 ? 'r' : 'l'; // the hand on the camera's side, walking along the wall or looking out
  const H = guard(M, heroColor, hero ? archer(hero.id) : rand01(seed, 'bow', state.day) < BOW_SHARE, near);
  group.add(H.root);
  const worn = wearHero(H, hero, M); // trade levels (owner 2026-12-02)
  const mid = len / 2;
  // the post: where the guard stops and looks out (by the brazier at night)
  // (kept clear of the towers at both ends of the walk: `free`)
  const post = Math.max(free[0] + BEHIND + 0.5, Math.min(mid + 0.8, free[1] - AHEAD - 0.5));
  const fire = mode === 'night' ? brazier(M) : null;
  if (mode !== 'night' && where === 'castle') { const fill = new THREE.PointLight('#fff0d6', 16, 9, 1.4); fill.position.copy(at(post, lane + 1.6)).y += 3; group.add(fill); } // (the walk stands in the castle's shade: two dark coats on dark stones)
  if (fire) {
    fire.group.position.copy(at(post + 0.1, lane - 1.0));
    group.add(fire.group);
  }
  // the changing of the guard: the old guard stands at the post when the new one marches up
  const old = mode === 'change' ? guard(M, ROYAL.blue, !H.archer && rand01(seed, 'bow2', state.day) < 0.5, near) : null;
  if (old) group.add(old.root);
  const sub = mode === 'change' ? 'Changing of the guard' : mode === 'night' ? 'Night watch' : 'On patrol';
  const labels = hero && tag ? [castTag(hero, sub)] : [];
  const labelPos = new THREE.Vector3();
  const second = where === 'wall2';
  const banner = mode === 'change' ? 'Changing of the guard'
    : mode === 'night' ? (second ? 'Night on the Second Wall' : 'Night on the walls')
      : second ? 'Watch on the Second Wall' : 'Watch on the walls';
  // the day and night watch: walk 3.5 m to the post (60% of the shot, 38% by day), turn and look out
  const DAY = mode === 'day', WALK = DAY ? 2.4 : 1.0, STOP = DAY ? 0.38 : 0.26; // (by day he is at the post sooner: the crow is the scene, 2026-12-27)
  const walkS = (u) => post - WALK + WALK * ease(clamp01(u / STOP));
  // the changing of the guard: the new guard marches up (to 35%), both salute (to 60%), the old guard
  // marches off along the wall while the new one steps onto the post and turns to look out
  const GAP = 1.9; // between the two as they salute: nearer, their spears made one bundle (the critic, 2026-12-28)
  const newS = (u) => (u < 0.35 ? lerp(post - 4.1, post - GAP, u / 0.35) : u < 0.6 ? post - GAP : lerp(post - GAP, post, ease(clamp01((u - 0.6) / 0.2))));
  const oldS = (u) => (u < 0.68 ? post : post + (u - 0.68) * 5.2);
  const focus = at(post - 1, 0).setY(a.y + 1.2);
  const tmp = new THREE.Vector3();
  // (2026-12-25, the critic: a guard who only stands there) a crow on the parapet: it flies up and settles on the helmet, and is waved off
  const bird = mode === 'day' ? crow() : null; if (bird) { bird.g.scale.multiplyScalar(1.1); group.add(bird.g); }
  const perch = at(post + 0.35, lane - 1.55).setY(a.y + 1.15), top = new THREE.Vector3(), gone = at(post + 1.5, -3).setY(a.y + 3.0);
  const OFF = later ? 0.9 : 0.72; // (when she is waved off)
  const crowAt = (u, t) => {
   
    top.set(0, 1.36, -0.02).applyMatrix4(H.body.matrixWorld); const f = ease(clamp01((u - 0.34 - later) / 0.1)), g = clamp01((u - OFF - 0.12 + later / 2) / 0.14), fly = Math.max(Math.sin(Math.PI * f), u > OFF ? 1 : 0);
    bird.g.position.lerpVectors(perch, top, f).lerp(gone, g * g); const hop = clamp01((u - OFF) / 0.03) * (1 - g); bird.g.position.y += 0.5 * Math.sin(Math.PI * f) + hop * (0.16 + 0.16 * Math.abs(Math.sin(t * 9))); bird.g.rotation.y = faceOut + (f < 0.5 ? Math.PI : 0.6); const peck = u > 0.48 + later && u < OFF ? Math.max(0, Math.sin((u - 0.48 - later) * 52)) ** 3 : 0; bird.g.rotation.order = 'YXZ'; bird.g.rotation.x = 0.75 * peck; bird.g.position.y -= 0.03 * peck; bird.pose(fly > 0.05 ? 0.8 * Math.sin(t * 24) : 0, 1 - Math.min(1, fly * 3));
  };
  return {
    group,
    guards: [H.root, old?.root].filter(Boolean), // (tests)
    labels,
    labelPos,
    banner,
    phase: mode === 'night' ? 1 : undefined, // dusk, the windows lit
    quietCastle: where === 'castle', // the castle's own walking guards keep off (main.js)
    focus,
    cam(u) {
      if (mode === 'change') {
        // down the wall walk from ahead, above the inner parapet: the new guard marching up, both guards
        // face to face, the old one leaving past the camera on the outer side
        const c = at(post + 4.5 - 0.7 * u, second ? 3.7 : 2.5); // (from over the town side: from straight ahead the one hid the other)
        return { pos: c.setY(a.y + (second ? 3.7 : 4.6)), look: at(post - 1.35 + 2.0 * ease(clamp01((u - 0.55) / 0.3)), 0).setY(a.y + 1.0) };
      }
      // ahead of the guard and over the town side, looking back at them; it slows with them at the post
      const g = at(walkS(u), 0);
      return { pos: g.clone().addScaledVector(dir, 5 - 0.8 * u).addScaledVector(inside, 1.7).setY(a.y + 2.75), look: g.clone().addScaledVector(inside, -0.1).setY(a.y + 1.1) };
    },
    update(t, t0, t1) {
      const on = t >= t0 - 0.1 && t <= t1 + 0.1;
      group.visible = on;
      fire?.update(t, on);
      if (!on) return;
      worn?.(t);
      const u0 = clamp01((t - t0) / (t1 - t0)), u = mode === 'change' ? (u0 < 0.5 ? 0.2 + 0.8 * u0 : 0.6 + 0.8 * (u0 - 0.5)) : u0; // (the change begins with the new guard near: the handover was read only at the end)
      if (mode !== 'change') {
        const s = walkS(u), moving = u < STOP;
        H.root.position.copy(at(s));
        const turn = ease(clamp01((u - STOP) / 0.12));
        H.root.rotation.y = turnTo(faceAlong, faceOut, turn);
        stride(H, s * 3.2, moving ? 0.45 * (1 - clamp01((u - STOP + 0.08) / 0.08)) : 0, { arms: false });
        if (turn < 0.5) carry(H, s * 3.2); else lookOut(H, fire ? 0 : clamp01((u - STOP - 0.12) / 0.1), t); // (at night no hand at the brow: it was lost behind the head)
        if (fire && turn >= 0.5) { // the night watch warms the free hand over the fire, then looks along the wall both ways (the critic, 2026-12-28)
          const warm = clamp01((u - STOP - 0.08) / 0.08) * (1 - clamp01((u - 0.8) / 0.06)), sd = H.sd;
          if (warm > 0) reach(H, H.freeSide, new THREE.Vector3(sd * 0.36, 0.72, 0.1).lerp(new THREE.Vector3(sd * 0.02, 1.28 + 0.1 * Math.sin(t * 5), 0.62), ease(warm)));
          H.head.rotation.y = 0.8 * Math.sin(clamp01((u - 0.45) / 0.55) * Math.PI * 2); nod(H, 0.2 * warm);
          H.body.rotation.x = 0.14 * warm; stride(H, t * 7, 0.28 * warm, { arms: false }); // (he leans to the fire and stamps his cold feet: he stood still)
        }
        if (bird) {
          const on = clamp01((u - 0.44 - later) / 0.04) * (1 - clamp01((u - OFF - 0.16) / 0.05)), shoo = clamp01((u - OFF) / 0.05), hand = H.free;
          nod(H, -0.22 * on); H.head.rotation.y = 0.55 * Math.sin((u - 0.48 - later) * 26) * on * (1 - shoo); if (u > OFF) { hand.elbow?.rotation.set(0, 0, 0); hand.g.rotation.set(lerp(-0.2, -2.75, shoo), 0, -H.sd * (0.05 + 0.4 * Math.sin(t * 18)) * shoo); }
          H.root.updateMatrixWorld(true); crowAt(u, t);
        }
      } else {
        // the new guard (the hero)
        H.body.rotation.x = old.body.rotation.x = 0;
        const s = newS(u);
        H.root.position.copy(at(s, lane + 0.45 * (1 - ease(clamp01((u - 0.68) / 0.12))))); // (beside the old one, not behind him: the two spears crossed)
        const walking = u < 0.35 || (u > 0.6 && u < 0.8);
        const turnOut = ease(clamp01((u - 0.8) / 0.1));
        H.root.rotation.y = turnTo(faceAlong, faceOut, turnOut);
        stride(H, s * 3.2, walking ? 0.45 : 0, { arms: false });
        const salute = Math.sin(Math.PI * clamp01((u - 0.4) / 0.18));
        if (turnOut > 0.5) lookOut(H, clamp01((u - 0.9) / 0.08), t);
        else if (salute > 0) salute1(H, salute);
        else carry(H, s * 3.2);
        // the old guard: looking out, turns to face the new one, salutes, then turns and marches off
        const so = oldS(u);
        old.root.position.copy(at(so, lerp(lane, -0.5, ease(clamp01((u - 0.66) / 0.1))))); // leaves on the outer side
        const toNew = ease(clamp01((u - 0.28) / 0.08)), away = ease(clamp01((u - 0.58) / 0.12)); // (an about-turn, not a spin: owner 2026-12-23)
        const half = turnTo(faceOut, faceBack, 0.4 * toNew); old.root.rotation.y = u < 0.58 ? half : turnTo(half, faceAlong, away); // (half a turn to the new one, then along the wall: with a whole one the spear went behind his back)
        stride(old, so * 3.2, u > 0.68 ? 0.45 : 0, { arms: false });
        if (u < 0.3) lookOut(old, 1, t + 2);
        else if (salute > 0) salute1(old, salute);
        else carry(old, so * 3.2);
      }
      H.root.getWorldPosition(tmp);
      labelPos.copy(tmp).setY(a.y + 2.45);
      if (labels[0]) labels[0].pos.copy(labelPos);
    },
  };
}

/** The salute: the spear raised in front, or the right hand to the brow (an archer). */
function salute1(P, q) {
  P.body.rotation.x = 0.16 * q; // (a bow to each other: with the spears alone the greeting was not seen, the critic, 2026-12-28)
  if (P.archer) { P.free.g.rotation.set(lerp(0, -2.5, q), 0, lerp(0, 0.6, q) * P.sd); P.main.g.rotation.set(-HOLD, 0, OUT * P.sd); }
  else { P.main.g.rotation.set(-HOLD + 0.16 * q, 0, 0); P.free.g.rotation.set(-2.3 * q, 0, -0.3 * P.sd * q); /* (a hand up: hello) */ }
}
