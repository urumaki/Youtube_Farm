// A one-shot story in the forest's clearing (owner 2026-12-14; the ambush's set, ambush.js `frame`; `draft` in src/sim/stories.js until
// approved), about 9 s. (The duel at dawn and the champions' duel were dropped by the owner 2026-12-24, the knight errant's bridge 2026-12-15.)
//  - armsschool: a knight drills four named recruits with wooden swords; one whacks another on the head, one drops his
//    sword; the knight roars, sends them apart and they all drop to do push-ups (owner 2026-12-15).
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo } from '../kit.js';
import { stride, castTag, ease, clamp01, castPerson } from './common.js';
import { plateArmor } from '../outfits.js';
import { frame, CLEARING } from './ambush.js';
import { reach } from './masterpiece.js';

const span = (u, a, b) => clamp01((u - a) / (b - a));

function setUp(args) {
  const F = frame(args);
  const X = CLEARING.x, Z = CLEARING.z;
  const tmp = new THREE.Vector3();
  const place = (P, x, z, yaw = 0, dy = 0) => { P.root.position.set(x, F.ground(x, z) + dy, z); P.root.rotation.y = yaw; };
  const follow = (labels) => { for (const l of labels) { l.P.root.getWorldPosition(tmp); l.pos.set(tmp.x, tmp.y + (l.h ?? 2.35), tmp.z); } };
  return { F, X, Z, place, follow };
}

// ------------------------------------------------------------------ the school of arms
// Owner 2026-12-15: always a knight giving the orders (a named knight, else nobody's knight in plate), and he sends the
// recruits apart before the push-ups, so that nobody lies inside his neighbour. Told anew on 2026-12-24 (dark, the swords not seen, bodies one
// behind the other): three recruits in a row before us, too close, hit one another; a wooden sword slips out of a hand and lands on the knight's
// helmet; he turns, roars, sends them an arm's length apart, and they do their push-ups side by side, the last one flat on his face.
export function buildArmsSchool(args) {
  const { story, M } = args;
  const { F, X, Z, place, follow } = setUp(args);
  const kC = story.knight || { name: null, job: 'knight' };
  const K = castPerson(M, JOBS.knight.color, kC);
  plateArmor(K, M, { helmet: false });
  F.group.add(K.root);
  const sun = new THREE.PointLight('#ffe9c4', 60, 22, 1.4); sun.position.set(X + 4.5, F.ground(X, Z) + 5, Z + 1.5); F.group.add(sun); // (the sun through the leaves)
  const kTag = { ...castTag(kC, kC.name ? 'Knight' : 'Master-at-arms'), P: K };
  // where each one stands, from the left of the picture to the right (-z): too close, then apart
  const TIGHT = [-0.15, 0.55, 1.25], WIDE = [-0.5, 0.5, 1.5], KX = -1.5;
  const sword = () => { const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: '#d9a860', roughness: 0.8 }); for (const geo of [boxGeo(0.07, 0.035, 0.85).translate(0, 0, 0.55), boxGeo(0.3, 0.05, 0.05).translate(0, 0, 0.12), boxGeo(0.045, 0.045, 0.26)]) { const o = new THREE.Mesh(geo, w); o.castShadow = true; g.add(o); } return g; };
  const recruits = (story.recruits || []).slice(0, 3).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c), stick = sword();
    P.r.hand.add(stick); F.group.add(P.root); P.root.rotation.order = 'YXZ';
    return { P, stick, tag: { ...castTag(c, 'Recruit'), P, h: i === 1 ? 2.75 : 2.35 }, i };
  });
  const loose = sword(); F.group.add(loose);
  const labels = [], v = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3();
  const OW = [0.13, 0.34], SLIP = 0.42, HIT = 0.49, ROAR = 0.57, SPREAD = [0.64, 0.73], PUSH = 0.76, FLAT = 0.9;
  const hand = (P, side, x, y, z) => { P.root.updateWorldMatrix(true, true); reach(P, side, P.root.worldToLocal(F.group.localToWorld(v.set(x, y, z))).clone()); };
  return {
    group: F.group, labels, banner: null, phase: 0.3,
    bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < ROAR ? 'The school of arms' : u < PUSH - 0.02 ? 'Spread out!' : 'Twenty push-ups!'; },
    focus: F.W(X, 1.2, Z),
    cam: (u) => { const k = ease(span(u, SPREAD[0], PUSH + 0.02)); return { pos: F.W(X + 7.9 + 1.0 * k, 1.9 + 1.5 * k, Z + 0.1), look: F.W(X + 0.3 * k, 1.3 - 0.45 * k, Z + 0.1 - 0.1 * k), fov: 47 }; },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      F.show(on);
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the knight walks up and down beside them; the sword on his helmet; he turns slowly; he roars; he counts
      const calm = u < HIT, bonk = span(u, HIT, HIT + 0.012) * (1 - span(u, HIT + 0.012, HIT + 0.05)), roar = ease(span(u, ROAR - 0.01, ROAR + 0.015)) * (1 - ease(span(u, SPREAD[1], PUSH))), push = u > PUSH;
      place(K, X + 0.55, Z - KX, Math.PI / 2 + (calm ? 0.25 : 0.25 + 0.75 * ease(span(u, HIT + 0.035, ROAR - 0.015))));
      stride(K, 0, 0);
      const shake = roar * 0.12 * Math.sin(t * 30), sweep = u > SPREAD[0] && u < SPREAD[1] ? 0.35 * Math.sin(t * 9) : 0, count = push ? Math.sin(t * 5.5) : 0;
      K.body.rotation.x = 0.22 * bonk - 0.1 * roar + (push ? 0.12 : 0);
      K.r.g.rotation.set(calm ? -0.12 : -0.12 - 2.3 * roar - (push ? 0.9 + 0.35 * count : 0), 0, -0.12 - (0.35 + sweep) * roar + shake); K.l.g.rotation.set(-0.12 - 2.3 * roar, 0, 0.12 + (0.35 + sweep) * roar - shake);
      for (const r of recruits) {
        const { P, i } = r, go = ease(span(u, SPREAD[0] + 0.01 * i, SPREAD[1])), z = Z - (TIGHT[i] + (WIDE[i] - TIGHT[i]) * go), down = ease(span(u, PUSH, PUSH + 0.035)), scared = ease(span(u, HIT, HIT + 0.03));
        place(P, X - 0.7 * down, z); P.root.rotation.set(0, Math.PI / 2, 0); P.body.rotation.set(0, 0, 0);
        const walking = go > 0 && go < 1; stride(P, walking ? t * 9 + i : 0, walking ? 0.35 : 0);
        r.stick.visible = !(i === 2 && u > SLIP) && u < SPREAD[1]; r.stick.rotation.set(0, 0, 0);
        if (down > 0) {
          // the body stiff from the feet, the hands on the ground under the shoulders; the last one gives up
          const flat = i === 2 ? ease(span(u, FLAT - 0.03, FLAT)) : 0, k = (0.5 - 0.5 * Math.cos(t * 5.5 + i * 0.35)) * (1 - flat), tilt = (0.04 + 0.27 * k) * (1 - 0.7 * flat);
          P.root.rotation.set((Math.PI / 2 - tilt) * down, Math.PI / 2, 0); P.root.position.y += (0.27 - 0.06 * flat) * down;
          const gx = X - 0.7 + 1.42, gy = F.ground(gx, z) + 0.05; hand(P, 'r', gx + 0.35 * flat, gy, z - 0.36 - 0.12 * flat); hand(P, 'l', gx + 0.35 * flat, gy, z + 0.36 + 0.12 * flat);
        } else if (scared > 0) {
          // all of them still, at attention
          P.r.g.rotation.set(-0.35, 0, 0); P.l.g.rotation.set(-0.05, 0, 0.05); r.stick.rotation.x = 1.0; P.body.rotation.x = -0.06 * scared;
        } else {
          // wild swings, up and down; the one on the left hits the middle one, who gives it back
          const hitting = (i === 0 && Math.abs(u - OW[0]) < 0.035) || (i === 1 && Math.abs(u - OW[1]) < 0.035), hurt = (i === 1 && u > OW[0] && u < OW[0] + 0.11) || (i === 0 && u > OW[1] && u < OW[1] + 0.08), w = Math.sin(t * (6.2 + i * 0.7) + i * 2.1);
          if (hitting) { const k = i ? 1 - span(u, OW[1] - 0.035, OW[1]) : 1 - span(u, OW[0] - 0.035, OW[0]); P.r.g.rotation.set(-2.5, 0, 0); r.stick.rotation.set(0.6, 0, 0); hand(P, 'r', X + 0.42, F.ground(X, z) + 1.75 + 0.45 * k, z + (i ? 0.02 : -0.02)); r.stick.rotation.set(0.2, i ? -1.3 : 1.3, 0); }
          else if (hurt) { const g = F.ground(X, z); hand(P, 'r', X + 0.12, g + 1.95, z - 0.2); hand(P, 'l', X + 0.12, g + 1.95, z + 0.2); P.body.rotation.x = 0.2; r.stick.rotation.x = 0.4; }
          else { P.r.g.rotation.set(-1.9 + 0.75 * w, 0, -0.1); P.l.g.rotation.set(-0.5 - 0.3 * w, 0, 0.35); r.stick.rotation.x = 0.55 + 0.75 * w; P.body.rotation.x = 0.1 * w; }
        }
        r.tag.sub = (i === 1 && u > OW[0] && u < OW[0] + 0.13) || (i === 0 && u > OW[1] && u < OW[1] + 0.09) ? 'Ow!' : i === 2 && u > SLIP && u < SPREAD[0] ? 'Oops...' : i === 2 && u > FLAT ? 'One...' : 'Recruit';
      }
      // the wooden sword: out of the last one's hand, over the others, onto the helmet, to the ground
      const last = recruits.at(-1); loose.visible = !!last && u > SLIP;
      if (loose.visible) {
        const g = F.ground(X, Z), fly = span(u, SLIP, HIT), drop = span(u, HIT, HIT + 0.05); from.set(X + 0.45, g + 2.0, Z - TIGHT[2]); to.set(X + 0.6, g + 2.08, Z - KX - 0.1);
        if (fly < 1) { loose.position.lerpVectors(from, to, fly); loose.position.y += 1.7 * fly * (1 - fly) * 1.6; loose.rotation.set(fly * 15, 0, 0); } else { loose.position.set(X + 0.6 + 0.65 * drop, g + 0.05 + (2.03) * (1 - drop * drop) + 0.5 * drop * (1 - drop), Z - KX - 0.1 - 0.35 * drop); loose.rotation.set(15 + 0.7 * drop > 15.7 ? 15.7 : 15 + 0.708 * drop, 0.6 * drop, 0); }
      }
      labels.push(kTag, ...recruits.map((r) => r.tag));
      follow(labels);
      if (u > PUSH) for (const r of recruits) { r.tag.pos.x += r.P.root.parent.localToWorld(v.set(X + 1.0, 0, 0)).x - r.P.root.parent.localToWorld(to.set(X - 0.7, 0, 0)).x; r.tag.pos.z += v.z - to.z; r.tag.pos.y += 0.95 - (r.tag.h ?? 2.35); }
    },
  };
}
