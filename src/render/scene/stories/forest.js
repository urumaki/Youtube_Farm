// A one-shot story in the forest's clearing (owner 2026-12-14; the ambush's set, ambush.js `frame`; `draft` in src/sim/stories.js until
// approved), about 9 s. (The duel at dawn and the champions' duel were dropped by the owner 2026-12-24, the knight errant's bridge 2026-12-15.)
//  - armsschool: a knight drills four named recruits with wooden swords; one whacks another on the head, one drops his
//    sword; the knight roars, sends them apart and they all drop to do push-ups (owner 2026-12-15).
import * as THREE from 'three';
import { JOBS } from '../../../sim/tiers.js';
import { boxGeo, cylGeo } from '../kit.js';
import { stride, castTag, ease, clamp01, castPerson } from './common.js';
import { plateArmor } from '../outfits.js';
import { frame, CLEARING } from './ambush.js';
import { reach } from './masterpiece.js';
import { nod } from '../work.js';
import { sparks } from './fight.js';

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
  const TIGHT = [-0.42, 0.5, 1.42], ROW = [-3.1, -0.15, 2.35], ASIDE = [0.1, 0.55, 0.5], KX = -1.42; // (then one behind the other, side on: their push-ups are seen)
  const sword = () => { const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: '#d9a860', roughness: 0.8 }); for (const geo of [boxGeo(0.12, 0.06, 0.95).translate(0, 0, 0.6), boxGeo(0.36, 0.08, 0.08).translate(0, 0, 0.12), boxGeo(0.045, 0.045, 0.26)]) { const o = new THREE.Mesh(geo, w); o.castShadow = true; g.add(o); } return g; };
  const recruits = (story.recruits || []).slice(0, 3).map((c, i) => {
    const P = castPerson(M, JOBS[c.job]?.color || '#7a6a55', c), stick = sword();
    P.r.hand.add(stick); F.group.add(P.root); P.root.rotation.order = 'YXZ';
    return { P, stick, tag: { ...castTag(c, 'Recruit'), P, h: i === 1 ? 2.75 : 2.35 }, i };
  });
  // what the lesson uses, in the grass before them: straw, round shields, more wooden swords
  const straw = new THREE.MeshStandardMaterial({ color: '#c9a64c', roughness: 1 }), lay = (geo, mat, x, y, z, rx = 0, ry = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, F.ground(x, z) + y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.castShadow = o.receiveShadow = true; F.group.add(o); return o; };
  lay(boxGeo(0.7, 0.5, 1.15), straw, X - 2.3, 0.25, Z + 1.5, 0, 0.25);
  for (const [x, z, y, rx] of [[X - 1.85, Z + 1.7, 0.36, 1.2], [X - 1.8, Z + 0.95, 0.36, 1.2]]) { lay(cylGeo(0.4, 0.4, 0.07, 20), M.wood, x, y, z, rx, 1.57); lay(cylGeo(0.34, 0.34, 0.08, 20), new THREE.MeshStandardMaterial({ color: z > Z + 1.2 ? '#a8382c' : '#2f5f9a', roughness: 0.7 }), x, y, z, rx, 1.57); lay(cylGeo(0.12, 0.14, 0.13, 12), M.iron, x + (rx > 1 ? 0.03 : 0), y + 0.04, z, rx, 1.57); }
  for (const k of [0, 1]) { const g = sword(); g.position.set(X - 2.4 + 0.22 * k, F.ground(X - 2.3, Z + 1.5) + 0.55 + 0.03 * k, Z + 1.1); g.rotation.y = 0.35 - 0.5 * k; F.group.add(g); }
  const loose = sword(); F.group.add(loose);
  /* the others drop theirs */ const thrown = recruits.slice(0, 2).map(() => { const g = sword(); F.group.add(g); return g; }); // (the others throw theirs down)
  const labels = [], v = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3();
  const lerp = THREE.MathUtils.lerp, OW = [0.09, 0.25], SLIP = 0.39, HIT = 0.47, ROAR = 0.58, SPREAD = [0.63, 0.73], PUSH = 0.76, FLAT = 0.9;
  const flash = sparks(F.group, 3, 26, 0.03); /* (splinters only: the flash was a pale diamond in the air) */
  const push0 = (u, a) => ease(span(u, a - 0.045, a - 0.02)); // (the knight turns on the one who rests)
  const hand = (P, side, x, y, z) => { P.root.updateWorldMatrix(true, true); reach(P, side, P.root.worldToLocal(F.group.localToWorld(v.set(x, y, z))).clone()); };
  /** The sword in this hand along `dir` (the clearing's frame), its flat side towards us. */
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), mb = new THREE.Matrix4(), bx = new THREE.Vector3(), flat1 = new THREE.Vector3(1, 0, 0);
  const point = (r, dir) => { r.P.r.hand.updateWorldMatrix(true, false); dir.normalize(); bx.crossVectors(flat1, dir).normalize(); mb.makeBasis(bx, new THREE.Vector3().crossVectors(dir, bx), dir); qb.setFromRotationMatrix(mb).premultiply(F.group.getWorldQuaternion(qa)); r.stick.quaternion.copy(r.P.r.hand.getWorldQuaternion(qa).invert().multiply(qb)); };
  return {
    group: F.group, labels, banner: null, phase: 0.3,
    bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < 0.695 ? 'The school of arms' : u < PUSH - 0.02 ? 'Spread out!' : 'Twenty push-ups!'; },
    focus: F.W(X, 1.2, Z),
    cam: (u) => { const k = ease(span(u, SPREAD[0], PUSH + 0.02)); return { pos: F.W(X + 8.5 - 0.1 * k, 2.1 + 3.1 * k, Z + 0.02), look: F.W(X + 0.2 * k, 1.05 - 0.85 * k, Z + 0.02), fov: 46.5 }; },
    update(t, t0, t1) {
      const on = t >= t0 - 0.2 && t <= t1 + 0.2;
      F.show(on);
      if (!on) return;
      const u = clamp01((t - t0) / (t1 - t0));
      labels.length = 0;
      // the knight walks up and down beside them; the sword on his helmet; he turns slowly; he roars; he counts
      const calm = u < HIT, scold = push0(u, FLAT), bonk = span(u, HIT, HIT + 0.01) * (1 - span(u, HIT + 0.03, HIT + 0.1)), roar = ease(span(u, ROAR - 0.01, ROAR + 0.015)) * (1 - ease(span(u, SPREAD[0] + 0.02, SPREAD[0] + 0.055))), push = u > PUSH; /* (the arm down again before the last one passes in front) */
      const near = ease(span(u, HIT + 0.07, HIT + 0.1)) * (1 - ease(span(u, SPREAD[0], SPREAD[1]))); place(K, X + 0.55, Z - KX - 0.3 * near, Math.PI / 2 + (calm ? 0.25 : 0.25 + 0.75 * ease(span(u, HIT + 0.035, ROAR - 0.015))));
      stride(K, near > 0 && near < 1 ? t * 10 : 0, near > 0 && near < 1 ? 0.3 : 0); if (scold) K.root.rotation.y -= 0.75 * scold;
      const shake = roar * 0.12 * Math.sin(t * 30), sweep = u > SPREAD[0] && u < SPREAD[1] ? 0.35 * Math.sin(t * 9) : 0, count = push ? Math.sin(t * 5.5) : 0;
      K.body.rotation.x = 0.24 * bonk - 0.1 * roar + (push ? 0.12 + 0.12 * scold : 0); K.root.position.y -= 0.13 * bonk; nod(K, 0.5 * bonk);
      K.r.g.rotation.set(calm ? -0.12 : -0.12 - 1.5 * roar - (push ? 1.35 + 0.65 * count : 0) + shake, 0, -0.12 + (0.1 + sweep) * roar); K.l.g.rotation.set(0.1 * roar, 0, 0.12 + 0.1 * roar); if (roar > 0.3 && !push) hand(K, 'r', X + 1.0, F.ground(X, Z) + 1.5 + 0.25 * shake, Z - KX - 0.3 * near - 0.4); if (push) hand(K, 'r', X + 1.05 + 0.1 * scold, F.ground(X, Z) + 1.0 + 0.16 * count, Z - KX - 0.62); // (he points at them: apart!)
      for (const r of recruits) {
        const { P, i } = r, go = ease(span(u, SPREAD[0] + 0.01 * i, SPREAD[1])), z0 = Z - TIGHT[i], z = z0 + (Z + ASIDE[i] - z0) * (i === 2 ? go ** 4 : go), x0 = X + ROW[i] * go, yaw = Math.PI / 2 + (Math.PI / 2) * ease(span(u, SPREAD[1] - 0.02, PUSH)), down = ease(span(u, PUSH, PUSH + 0.035)), scared = ease(span(u, HIT, HIT + 0.03));
        place(P, x0, z); P.root.rotation.set(0, yaw, 0); P.body.rotation.set(0, 0, 0);
        const walking = go > 0 && go < 1; stride(P, walking ? t * 9 + i : 0, walking ? 0.35 : 0); nod(P, 0);
        r.stick.visible = !(i === 2 && u > SLIP) && u < HIT + 0.02 + 0.012 * i; r.stick.rotation.set(0, 0, 0);
        if (thrown[i]) { const q = (u - HIT - 0.02 - 0.012 * i) * (t1 - t0), gx = X + lerp(0.45, i ? 0.95 : 0.8, clamp01(q / 0.3)), gz = z0 - 0.15; thrown[i].visible = q >= 0; thrown[i].position.set(gx, F.ground(gx, gz) + Math.max(0.04, 0.8 - 8.5 * q * q), gz); thrown[i].rotation.set(0, Math.PI / 2 + (i ? 0.35 : -0.3), 0); }
        if (down > 0) {
          // the body stiff from the feet, the hands on the ground under the shoulders; the last one lies there and rests... until the knight sees it
          const flat = i === 2 ? 1 - ease(span(u, FLAT - 0.01, FLAT + 0.015)) : 0, k = (0.5 - 0.5 * Math.cos(t * (i === 2 ? 15 : 7.5))) * (1 - flat), tilt = (0.02 + 0.44 * k) * (1 - 0.8 * flat);
          P.root.rotation.set((Math.PI / 2 - tilt) * down, yaw, 0); P.root.position.y += (0.2 - 0.03 * flat) * down;
          const gz = z - 1.26 + 0.56 * flat, gy = F.ground(x0, gz) + 0.05; hand(P, 'r', x0 - 0.36 - 0.12 * flat, gy, gz); hand(P, 'l', x0 + 0.36 + 0.12 * flat, gy, gz); nod(P, -0.55 - 0.25 * flat);
          if (flat > 0) { hand(P, 'r', x0 - 0.14, gy + 0.12, z - 1.72); hand(P, 'l', x0 + 0.14, gy + 0.12, z - 1.72); P.root.position.y += 0.012 * Math.sin(t * 5); if (P.legs) P.legs.forEach((l, j) => { l.rotation.x = 0.35 * Math.max(0, Math.sin(t * 6 + 3.14 * j)) * flat; }); } /* (comfortable: his chin on his hands, his feet in the air) */
        } else if (scared > 0) {
          // all of them still; the two point at the third, who points at nobody
          const tell = i < 2 ? ease(span(u, HIT + 0.035, HIT + 0.06)) * (1 - ease(span(u, ROAR - 0.01, ROAR + 0.02))) : 0, g = F.ground(X, z);
          P.r.g.rotation.set(-0.35, 0, 0); P.l.g.rotation.set(-0.05, 0, 0.05); r.stick.rotation.x = 1.0; P.body.rotation.x = -0.06 * scared; { const q = ease(span(u, HIT + 0.08 + 0.012 * i, HIT + 0.105 + 0.012 * i)) * (1 - go); P.body.rotation.z = -(0.24 - 0.04 * i) * q; P.root.position.y -= 0.05 * q; P.root.position.x += 0.012 * Math.sin(t * 38 + i) * q; } /* (away from him, and trembling) */
          if (tell > 0) { P.body.rotation.y = 0.5 * tell; hand(P, 'l', X + 0.1 + 0.42 * tell, g + 0.8 + 0.62 * tell, z - 0.36 - 0.06 * tell); /* (out before him, toward the third: straight across, it went through the next one) */ }
          if (i === 2) { hand(P, 'r', X + 0.3, g + 1.62, z + 0.1); hand(P, 'l', X + 0.3, g + 1.6, z - 0.12); } /* (his hands before his mouth) */
        } else {
          // one thing at a time (the critic, 2026-12-24): the first hits the second on the head, the second gives it back, the third shows how it is done
          const g = F.ground(X, z), lift = (at) => ease(span(u, at - 0.075, at - 0.03)) * (1 - ease(span(u, at - 0.02, at))), mine = i < 2 && u > OW[i] - 0.085 && u < OW[i] + 0.035, sore = i === 1 ? span(u, OW[0], OW[0] + 0.01) * (1 - span(u, OW[0] + 0.07, OW[0] + 0.09)) : i === 0 ? span(u, OW[1], OW[1] + 0.01) * (1 - span(u, OW[1] + 0.11, OW[1] + 0.13)) : 0, show = i === 2 ? span(u, OW[1] + 0.05, OW[1] + 0.07) : 0;
          if (mine) { const k = lift(OW[i]), way = i ? 1 : -1, rise = u < OW[i] - 0.03, a = rise ? 1.67 : -0.08 + 1.75 * k; hand(P, 'r', X + (i ? 0.5 : 0.4), g + (rise ? lerp(1.3, 1.96, k) : 2.08 - 0.12 * k), z + (i ? 0.42 : 0.3) * way); point(r, new THREE.Vector3(0, Math.sin(a), way * Math.cos(a))); P.body.rotation.x = -0.04 * k; } /* (up beside his head, seen whole, and flat down on the other's hat) */
          else if (sore > 0) { P.r.g.rotation.set(-0.55, 0, 0.05); hand(P, 'l', X + 0.14, g + 1.93, z + 0.1); P.body.rotation.x = 0.22 * sore; P.root.position.y -= 0.1 * sore; r.stick.rotation.x = 0.6; } // (a hand on the bump; his own sword hangs down)
          else if (show > 0) { const w = t * 13, q = span(u, SLIP - 0.02, SLIP); if (u < SLIP) { hand(P, 'r', X + 0.42 + 0.1 * Math.cos(w), g + 1.7 + 0.22 * Math.sin(w) + 0.3 * q, z - 0.25 + 0.2 * Math.cos(w)); r.stick.rotation.set(w, 0, 0); } else { hand(P, 'r', X + 0.35, g + 2.05, z + 0.05); hand(P, 'l', X + 0.4, g + 1.25, z - 0.3); P.body.rotation.x = -0.12; } }
          else { P.r.g.rotation.set(-0.9, 0, 0.05); P.l.g.rotation.set(-0.75, 0, 0.2); r.stick.rotation.x = -0.55 + 0.06 * Math.sin(t * 2.4 + i); P.body.rotation.x = 0.02 * Math.sin(t * 2 + i); }
        }
        r.tag.sub = (i === 1 && u > OW[0] && u < OW[0] + 0.1) || (i === 0 && u > OW[1] && u < OW[1] + 0.09) ? 'Ow!' : i === 2 && u > SLIP && u < SPREAD[0] ? 'Oops...' : i === 2 && u > PUSH + 0.03 ? (u < FLAT ? 'Resting...' : 'Twenty!') : 'Recruit';
      }
      // the wooden sword: out of the last one's hand, over the others, onto the helmet, to the ground
      const last = recruits.at(-1); loose.visible = !!last && u > SLIP;
      if (loose.visible) {
        const g = F.ground(X, Z), fly = span(u, SLIP, HIT); from.set(X + 0.45, g + 2.0, Z - TIGHT[2]); to.set(X + 0.42, g + 1.8, Z - KX - 0.06);
        if (fly < 1) { loose.position.lerpVectors(from, to, fly); loose.position.y += 2.6 * fly * (1 - fly); loose.rotation.set(-1.57 - fly * 12.566, 0, 0); } else { const q = Math.min(0.85, (u - HIT) * (t1 - t0)), y = Math.max(0.05, 1.85 + 1.0 * q - 4.4 * q * q), k = Math.min(1, q / 0.82); loose.position.set(X + 0.75 + 1.25 * k, g + y, Z - KX - 0.1 + 0.95 * k); loose.rotation.set(-6.283 * k, 0.6 * k, 0); } // (clonk: it springs off the helmet and falls in the grass)
      }
      const sec = (a) => { const q = (u - a) * (t1 - t0); return q >= 0 ? q : -1; }, top = F.ground(X, Z) + 2.0;
      flash.burst(0, v.set(X + 0.3, top, Z - TIGHT[1] + 0.05), sec(OW[0])); flash.burst(1, v.set(X + 0.3, top, Z - TIGHT[0] - 0.05), sec(OW[1])); flash.burst(2, v.set(X + 0.45, top - 0.12, Z - KX - 0.05), sec(HIT)); flash.end();
      labels.push(kTag, ...(u > SPREAD[0] && u < PUSH ? [] : recruits.map((r) => r.tag))); // (no names while they change places: one stood over another's head)
      follow(labels);
      if (u > PUSH) for (const r of recruits) { r.P.root.parent.localToWorld(v.set(X + ROW[r.i], F.ground(X, Z) + [1.45, 1.12, 1.1][r.i], Z - 0.5)); r.tag.pos.copy(v); }
    },
  };
}
