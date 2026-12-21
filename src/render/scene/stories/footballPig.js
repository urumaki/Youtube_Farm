// Mob football the second time (owner 2026-12-21: an event that comes back is never told the same way twice running): the
// same field, sides, scorer and score (football.js), another match. The ball is thrown up and a pig trots out between the
// two sides and takes it; all twenty run after the pig; they dive on it and it walks out of the heap, the ball still on its
// snout; the ball flies off, and the winner's scorer, waving at the stands, gets it on the head: goal; the winners carry
// the scorer to the water trough and drop them in.
import * as THREE from 'three';
import { boxGeo } from '../kit.js';
import { ease, clamp01, legPose } from './common.js';
import { pitch, stand, run, face, fallen, scorerOf, named, GX, ZM } from './football.js';
import { pigModel } from './pig.js';
import { rand01 } from '../../../sim/prng.js';

export const MATCH2 = [['pig', 0, 4.5], ['pigrun', 4.5, 9], ['heap', 9, 13.5], ['header', 13.5, 18.5], ['trough', 18.5, 23.5]];
const lerp = THREE.MathUtils.lerp;
const span = (u, a, b) => clamp01((u - a) / (b - a));

/** The pig (pig.js), trotting: put(x, z, heading, t, going, hop). */
function pigOf(M, F) {
  const pig = pigModel(M);
  F.group.add(pig.g);
  return (x, z, h, t, going = 1, hop = 0) => {
    pig.g.position.set(x, hop + 0.05 * going * Math.abs(Math.sin(t * 16)), z);
    pig.g.rotation.set(0, h, 0.05 * going * Math.sin(t * 16));
    pig.legs.forEach((l, i) => { l.rotation.x = going * 0.8 * Math.sin(t * 16 + ([0, 3].includes(i) ? 0 : Math.PI)); });
  };
}
/** The ball just in front of the pig's snout. */
const onSnout = (B, x, z, h, t, going) => B.position.set(x + Math.sin(h) * 0.86, 0.24 + 0.08 * going * Math.abs(Math.sin(t * 13)), z + Math.cos(h) * 0.86);

const SHOTS = {
  // the two sides crouched face to face, the ball in the air; it comes down in front of a pig, which trots off with it
  pig(F, M) {
    const pig = pigOf(M, F);
    const spot = (P) => [(P.team === 'red' ? -1 : 1) * (2.6 + (P.i % 2) * 1.2 + Math.floor(P.i / 5) * 0.4), ZM - 5.4 + (P.i % 5) * 2.4 + (Math.floor(P.i / 2) % 2) * 0.4];
    const labels = [...named(F.T.reds, 3), ...named(F.T.blues, 3)].map((P) => F.tag(P));
    return {
      labels, banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) < 0.5 ? 'Mob football! Reds against Blues' : 'Is that... a pig?'),
      focus: [0, 1.2, ZM],
      cam: (u) => { const e = ease(u); return [[-1.6 + 1.6 * e, 4.6 - 2.2 * e, ZM + 13.5 - 4 * e], [0, 1.0, ZM + 0.5]]; },
      play(t, u) {
        for (const P of F.all) {
          const [x, z] = spot(P);
          stand(P);
          P.root.position.set(x, 0, z);
          const seen = u > 0.62 + 0.02 * (P.i % 5);
          face(P, -Math.sign(x), seen ? 0.7 : 0);
          if (!seen) { P.r.g.rotation.x = -0.3 + 0.1 * Math.sin(t * 6 + P.i); P.body.rotation.x = 0.2; }
          else if (P.i % 3 === 0) P.r.g.rotation.set(-1.55, 0, 0); // pointing at the pig
          else { P.r.g.rotation.set(-2.5, 0, 0.7); P.l.g.rotation.set(-0.3, 0, 0.3); } // scratching their heads
        }
        // up, down, two bounces; the pig is there when it stops
        const b = span(u, 0.1, 0.42), b2 = span(u, 0.42, 0.55), z1 = ZM + 1.4;
        const k = span(u, 0.62, 1), px = -0.86 + 4.2 * k * 0, pz = lerp(ZM - 6.5, z1 - 0.9, ease(span(u, 0.2, 0.56))) + 5.2 * k * k;
        F.B.position.set(0, 0.2 + 4.6 * 4 * b * (1 - b) * (b < 1 ? 1 : 0) + 0.7 * 4 * b2 * (1 - b2) + (b === 0 ? 0 : 0), lerp(ZM, z1, b));
        if (u > 0.56) onSnout(F.B, px + 0.86, pz, 0, t, k > 0 ? 1 : 0);
        pig(0, pz, 0, t, u < 0.2 || (u > 0.56 && u < 0.62) ? 0 : 1);
        F.cheer(t, 0.5 + 0.4 * k);
      },
    };
  },
  // all twenty after the pig, the ball on its snout
  pigrun(F, M, seed) {
    const pig = pigOf(M, F);
    const order = [...F.all].sort((a, b) => (b.c?.name ? 1 : 0) - (a.c?.name ? 1 : 0) || rand01(seed, 'pigrun', a.team, a.i) - rand01(seed, 'pigrun', b.team, b.i));
    const labels = order.slice(0, 4).filter((P) => P.c?.name).map((P) => F.tag(P));
    const at = (k) => [-11 + 21 * k, ZM + 1 + 1.5 * Math.sin(k * 8)];
    return {
      labels, banner: 'After that pig!', focus: [0, 0.8, ZM], low: true,
      cam: (u) => { const [x] = at(u); return [[x + 5.6, 1.9, ZM + 7.2], [x - 1.4, 0.75, ZM + 0.8]]; },
      play(t, u) {
        const [x, z] = at(u), [x2, z2] = at(u + 0.01), h = Math.atan2(x2 - x, z2 - z);
        pig(x, z, h, t);
        onSnout(F.B, x, z, h, t, 1);
        order.forEach((P, k) => {
          const back = u - 0.085 - Math.floor(k / 2) * 0.05, [px, pz] = at(back);
          stand(P);
          P.root.position.set(px, 0, pz + (k % 2 ? 0.75 : -0.75));
          face(P, 1, 0.1 * Math.cos(back * 8));
          run(P, t * 12 + k, 0.8, 0.25);
          if (k < 5) { P.r.g.rotation.set(-1.5, 0, 0.1); P.l.g.rotation.set(-1.4, 0, -0.1); } // reaching for it
        });
        F.cheer(t, 0.9);
      },
    };
  },
  // six dive on it; the heap lies still, and the pig comes out at the other side with the ball
  heap(F, M) {
    const pig = pigOf(M, F), DIVE = 0.2;
    const divers = [...named(F.T.reds, 3), ...named(F.T.blues, 3)];
    for (const P of F.all) if (divers.length < 6 && !divers.includes(P)) divers.push(P);
    const rest = F.all.filter((P) => !divers.includes(P));
    const labels = divers.filter((P) => P.c?.name).slice(0, 4).map((P) => F.tag(P));
    return {
      labels, banner: null, bannerAt: (t, t0, t1) => { const u = (t - t0) / (t1 - t0); return u < 0.42 ? 'Got it!' : u > 0.6 ? 'No, they have not.' : null; }, focus: [0, 0.6, ZM + 1], low: true,
      cam: (u) => [[2.2 + 1.0 * u, 3.3, ZM + 9.6 - 0.9 * u], [0.3 + 1.6 * ease(span(u, 0.4, 0.9)), 0.6, ZM + 1]],
      play(t, u, len) {
        divers.forEach((P, i) => {
          stand(P);
          const a = (i / 6) * Math.PI * 2 + 0.3, d = span(u, DIVE + i * 0.012, DIVE + 0.1 + i * 0.012), r = lerp(4.2, 1.75, ease(span(u, 0, DIVE + 0.08)));
          P.root.position.set(Math.cos(a) * r, 0, ZM + 1 + Math.sin(a) * r * 0.8);
          face(P, -Math.cos(a), -Math.sin(a));
          if (d <= 0) run(P, t * 12 + i, 0.8, 0.3);
          else {
            fallen(P, d);
            P.root.position.y += 0.6 * Math.sin(Math.PI * d);
            const up = ease(span(u, 0.62 + i * 0.02, 0.76 + i * 0.02)); // heads up: where is it?
            P.body.rotation.x = lerp(P.body.rotation.x, 0.75, up);
            P.r.g.rotation.x = lerp(P.r.g.rotation.x, -1.5, up);
          }
        });
        rest.forEach((P, i) => {
          stand(P);
          P.root.position.set(-5.2 + (i % 7) * 1.7, 0, ZM - 2.6 - Math.floor(i / 7) * 1.1);
          face(P, 0, 1);
          if (u > 0.55) { P.r.g.rotation.set(-1.5, 0, -0.5); P.body.rotation.x = 0.12 * Math.abs(Math.sin(t * 9 + i)); } else P.r.g.rotation.x = -2.6;
        });
        const out = span(u, 0.5, 1), px = lerp(-0.2, 3.0, out), pz = ZM + 1 + 1.9 * out;
        pig(px, pz, 1.15, t, u < DIVE + 0.1 ? 0 : out > 0 ? 0.55 : 0);
        onSnout(F.B, px, pz, 1.15, t, 0);
        F.burst(0, ZM + 1, (u - DIVE - 0.08) * len);
        F.cheer(t, u > 0.55 ? 1 : 0.7);
      },
    };
  },
  // the scorer waves at the stands with their back to it all; the ball comes over, off their head, into the goal
  header(F, M, seed, story) {
    const pig = pigOf(M, F), scorer = scorerOf(F.T, story), dir = story.winner === 'blue' ? -1 : 1;
    const losers = story.winner === 'blue' ? F.T.reds : F.T.blues, keeper = losers[9], mates = losers.slice(0, 3);
    const gx = dir * GX, sx = gx - dir * 4.6, HIT = 0.5, IN = 0.62;
    const labels = [F.tag(scorer)];
    return {
      labels, banner: null, bannerAt: (t, t0, t1) => ((t - t0) / (t1 - t0) > IN + 0.06 ? 'GOAL! With the head!' : null), focus: [gx - dir * 3, 1, ZM], hits: [[HIT, 'ram']],
      cam: (u) => { const k = ease(span(u, 0.1, 0.5)); return [[sx - dir * (5.4 - 0.6 * k), 2.0, ZM + 3.4 - 0.8 * k], [sx + dir * 2.6, 1.35, ZM - 0.2], 56]; },
      play(t, u, len) {
        stand(scorer);
        scorer.root.position.set(sx, 0, ZM + 0.5);
        const joy = span(u, IN + 0.08, 1);
        if (u < HIT) { face(scorer, -dir * 0.3, 1); scorer.r.g.rotation.set(-2.9, 0, 0.35 * Math.sin(t * 9)); } // hello, mother!
        else if (joy <= 0) { face(scorer, dir * 0.5, 0.6); scorer.r.g.rotation.set(-2.4, 0, 0.7); scorer.body.rotation.x = 0.35 * Math.sin(Math.PI * span(u, HIT, IN)); }
        else { face(scorer, -dir, 0.6); scorer.r.g.rotation.set(-2.9, 0, 0.2); scorer.l.g.rotation.set(-2.9, 0, -0.2); scorer.root.position.y = 0.25 * Math.abs(Math.sin(t * 9)); }
        const a = span(u, 0.12, HIT), b = span(u, HIT, IN);
        if (b <= 0) F.B.position.set(lerp(sx - dir * 7, sx, a), lerp(0.4, 1.9, a) + 3.4 * 4 * a * (1 - a) * 0.6, lerp(ZM + 2.6, ZM + 0.5, a));
        else F.B.position.set(lerp(sx, gx + dir * 0.8, b), lerp(1.9, 0.95, b) + 1.2 * Math.sin(Math.PI * b), lerp(ZM + 0.5, ZM - 0.9, b));
        stand(keeper);
        const dv = ease(span(u, HIT + 0.02, IN + 0.05)); // the keeper is looking at the pig
        keeper.root.position.set(gx - dir * 0.5, -0.3 * dv, ZM + 0.2 + 1.5 * dv);
        face(keeper, -dir, 0);
        keeper.root.rotation.z = dir * 1.3 * dv;
        keeper.r.g.rotation.set(-2.2, 0, 0); keeper.l.g.rotation.set(-2.2, 0, 0);
        const pk = span(u, 0, 1);
        pig(sx - dir * (3.4 - 2.2 * pk), ZM - 1.9, dir * Math.PI / 2, t, 0.6);
        mates.forEach((P, i) => { stand(P); P.root.position.set(sx - dir * (5.2 + i * 0.9 - 3 * ease(span(u, 0, 0.6))), 0, ZM - 2.6 - i * 0.7); face(P, dir, 0); if (u < 0.6) run(P, t * 11 + i, 0.7); else { P.r.g.rotation.set(-2.6, 0, 0.6); P.l.g.rotation.set(-2.6, 0, -0.6); } });
        for (const P of F.all) if (P !== scorer && P !== keeper && !mates.includes(P)) P.root.position.set(0, -50, 0);
        F.burst(gx + dir * 0.8, ZM - 0.9, (u - IN) * len);
        F.cheer(t, b > 0 ? 1 : 0.6);
      },
    };
  },
  // on their shoulders to the water trough, and in; the pig looks on
  trough(F, M, seed, story) {
    const pig = pigOf(M, F), scorer = scorerOf(F.T, story), DROP = 0.46, TX = 1.6;
    const win = (story.winner === 'blue' ? F.T.blues : F.T.reds).filter((P) => P !== scorer), lose = story.winner === 'blue' ? F.T.reds : F.T.blues;
    const bearers = win.slice(0, 4), rest = win.slice(4), sc = story.score || { red: 0, blue: 0 };
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; F.group.add(m); return m; };
    for (const s of [-1, 1]) { add(boxGeo(2.6, 0.7, 0.1), M.wood, TX, 0.35, ZM + s * 0.6); add(boxGeo(0.1, 0.7, 1.2), M.wood, TX + s * 1.3, 0.35, ZM); }
    const water = add(boxGeo(2.5, 0.04, 1.1), new THREE.MeshStandardMaterial({ color: '#4f8296', roughness: 0.15 }), TX, 0.55, ZM);
    F.B.position.set(0, -50, 0);
    const labels = [F.tag(scorer, 'Scored the winner!'), ...named(rest, 3).map((P) => F.tag(P))];
    return {
      labels, banner: `REDS ${sc.red} – ${sc.blue} BLUES`, focus: [TX, 1.2, ZM], hits: [[DROP + 0.05, 'splash']],
      cam: (u) => [[TX - 2.6 + 1.8 * u, 2.7 - 0.4 * u, ZM + 8.2 - 1.4 * u], [TX - 0.6 + 0.6 * ease(u), 1.15, ZM]],
      play(t, u, len) {
        const k = ease(span(u, 0, DROP - 0.06)), cx = lerp(-4.4, TX - 2.1, k), d = span(u, DROP - 0.04, DROP + 0.06), after = span(u, DROP + 0.06, 1);
        bearers.forEach((P, i) => {
          stand(P);
          P.root.position.set(cx + (i % 2 ? 0.45 : -0.45), 0, ZM + (i < 2 ? -0.4 : 0.4));
          face(P, 1, 0);
          if (k < 1) run(P, t * 8 + i, 0.35, 0.05);
          const arms = d < 1 ? -2.9 + 1.5 * d : -2.6 + 0.3 * Math.sin(t * 9 + i);
          P.r.g.rotation.set(arms, 0, 0); P.l.g.rotation.set(arms, 0, 0);
        });
        // up on their hands, over the edge, and sitting in the water, arms high
        stand(scorer);
        scorer.root.position.set(lerp(cx, TX, d), lerp(1.55, -0.1, d * d) + 0.7 * Math.sin(Math.PI * d) + 0.04 * Math.sin(t * 8), ZM);
        face(scorer, 0, 1);
        if (d > 0.5) scorer.legs.forEach((l, j) => legPose(scorer, j, -1.45, j ? 0.35 : 0.2, 0.2));
        scorer.r.g.rotation.set(-2.9 + 0.2 * Math.sin(t * 9), 0, 0.3); scorer.l.g.rotation.set(-2.9 + 0.2 * Math.cos(t * 9), 0, -0.3);
        water.position.y = 0.55 + 0.03 * Math.sin(t * 9) * (1 - after);
        rest.forEach((P, i) => { stand(P); P.root.position.set(TX - 1.6 + i * 1.05, 0.15 * Math.abs(Math.sin(t * 8 + i)), ZM - 1.9 - (i % 2) * 0.7); face(P, 0, 1); P.r.g.rotation.set(-2.8, 0, 0.2); P.l.g.rotation.set(i % 2 ? -2.8 : -0.3, 0, -0.2); });
        lose.forEach((P, i) => { stand(P); P.root.position.set(TX - 6.5 + i * 1.3, 0, ZM - 4.4 - (i % 2) * 0.6); face(P, 0.1, 1); if (i % 2) { P.r.g.rotation.x = -1.4 + 0.3 * Math.sin(t * 10 + i); P.l.g.rotation.x = -1.4 - 0.3 * Math.sin(t * 10 + i); } else P.body.rotation.x = 0.15 * Math.abs(Math.sin(t * 7 + i)); });
        pig(TX + 2.9, ZM + 1.0, -Math.PI / 2 - 0.3, t, 0);
        F.burst(TX, ZM, (u - DROP - 0.05) * len);
        F.cheer(t, 1);
      },
    };
  },
};

/** One shot of the match with the pig. */
export function pigMatch(args) {
  const F = pitch(args, 0.8);
  const make = SHOTS[args.story.shot];
  if (!F || !make) return null;
  const d = make(F, args.M, args.seed, args.story);
  const V = (a) => F.toWorld(...a);
  return {
    group: F.group, labels: d.labels, banner: d.banner, ...(d.bannerAt ? { bannerAt: d.bannerAt } : {}), phase: 0.2, ...(d.low ? { low: true } : {}), focus: V(d.focus),
    ...(d.hits ? { work: { strikeTimes: () => [], sound: null, hits: (t0, t1) => d.hits.map(([u, k]) => [t0 + u * (t1 - t0), k]) } } : {}),
    cam(u) { const [p, l, fov] = d.cam(u); return { pos: V(p), look: V(l), ...(fov ? { fov } : {}) }; },
    update(t, t0, t1) {
      F.group.visible = t >= t0 - 0.05 && t <= t1 + 0.05;
      if (!F.group.visible) return;
      d.play(t, clamp01((t - t0) / (t1 - t0)), t1 - t0);
      F.place(d.labels);
    },
  };
}
