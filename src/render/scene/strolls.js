// The people walking the streets (life.js): their lane loops, and the stops they make on the way.
// Owner 2026-12-04 ("pensa ad altri miglioramenti"): now and then a walker stops to look at the houses and shop fronts on
// their side of the street, or two walkers meeting from the two lanes of a street stop and chat a while.
// A stop never brings two walkers together. The walkers of a loop are evenly spaced and all walk at the same speed; the one
// stopping steps out of the lane (ASIDE, turning to face the houses or the other walker) while the ones behind go by, and
// walks on (k + 1/2) gaps behind where it was (k = 0 or 1): it ends halfway between two others, and no two stoppers end in
// the same gap (each one's gap is fixed by its place in the loop). Pure functions of time, like the rest of life.js.
import { rand01 } from '../../sim/prng.js';

export const RAMP = 0.7; // s to slow to a stop, and to get going again
export const ASIDE = 0.85; // m out of the lane while stopped

/** Closed loop: up the right lane, U-turn, back down the left lane. Returns arc-length sampler. */
export function laneLoop(pts, lane, yFn) {
  const L = [], R = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const nx = -Math.sin(ang), nz = Math.cos(ang);
    R.push([pts[i][0] + nx * lane, pts[i][1] + nz * lane]);
    L.push([pts[i][0] - nx * lane, pts[i][1] - nz * lane]);
  }
  const loop = [...R, ...L.reverse()];
  loop.push(loop[0]);
  const acc = [0];
  for (let i = 1; i < loop.length; i++) acc.push(acc[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]));
  const total = acc.at(-1);
  const ys = loop.map(([x, z]) => yFn(x, z));
  return {
    total,
    lenR: acc[R.length - 1], // the right lane's end: then the U-turn, the left lane, the U-turn back
    lane,
    at(s, out) {
      s = ((s % total) + total) % total;
      let lo = 0, hi = acc.length - 1;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (acc[mid] <= s) lo = mid; else hi = mid; }
      const t = (s - acc[lo]) / (acc[hi] - acc[lo] || 1);
      out.x = loop[lo][0] + (loop[hi][0] - loop[lo][0]) * t;
      out.z = loop[lo][1] + (loop[hi][1] - loop[lo][1]) * t;
      out.y = ys[lo] + (ys[hi] - ys[lo]) * t;
      out.dir = Math.atan2(loop[hi][1] - loop[lo][1], loop[hi][0] - loop[lo][0]);
      return out;
    },
  };
}

const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** How long a stop stands still, for walkers `sp` m apart walking at `walk` m/s: it loses (k + 1/2) gaps in all. */
export function standTime(sp, walk) {
  const k = (0.5 * sp) / walk - RAMP >= 2.4 ? 0 : 1;
  return ((k + 0.5) * sp) / walk - RAMP;
}

/**
 * Where a walker with stop `st` ({ tA, D, side, ... } or null) is at time t: `lag` m behind the evenly spaced place,
 * `speed` 0..1 of the walking pace, `aside` 0..1 (stepped out of the lane and turned to face the side), `stand` 0..1 (in
 * the still part of the stop) and `half` (in its second half).
 */
export function stopAt(st, t, walk) {
  const none = { lag: 0, speed: 1, aside: 0, stand: 0, half: false };
  if (!st) return none;
  const u = t - st.tA, D = st.D;
  if (u <= 0) return none;
  if (u < RAMP) return { lag: (walk * u * u) / (2 * RAMP), speed: 1 - u / RAMP, aside: ease(u / RAMP), stand: 0, half: false };
  if (u < RAMP + D) {
    const w = u - RAMP;
    return { lag: walk * (RAMP / 2 + w), speed: 0, aside: 1, stand: Math.min(1, w / 0.4, (D - w) / 0.4), half: w > D / 2 };
  }
  const v = u - RAMP - D;
  if (v < RAMP) return { lag: walk * (RAMP / 2 + D + v - (v * v) / (2 * RAMP)), speed: v / RAMP, aside: 1 - ease(v / RAMP), stand: 0, half: true };
  return { lag: walk * (RAMP + D), speed: 1, aside: 0, stand: 0, half: true };
}

/**
 * Where walker `wk` ({ s0, stop }) of loop `lp` is at time t, into `out`: x, y, z, dir (the way the lane goes), face (the way
 * they look: the lane's way, or turned to the side while stopped), s (along the loop) and k (stopAt()).
 */
export function placeAt(lp, wk, t, walk, out) {
  const k = stopAt(wk.stop, t, walk);
  out.s = wk.s0 + t * walk - k.lag;
  lp.at(out.s, out);
  // stopped: out of the lane and turned to the houses (side 1) or to the one they chat with (side -1, toward the middle)
  const side = (wk.stop?.side || 0) * k.aside;
  out.x -= Math.sin(out.dir) * ASIDE * side;
  out.z += Math.cos(out.dir) * ASIDE * side;
  out.face = out.dir + (side * Math.PI) / 2;
  out.k = k;
  return out;
}

/**
 * Gives some walkers a stop (wk.stop): chats between two walkers meeting from the two lanes of a loop, then looks at the
 * houses. `walkers` [{ loop, s0 }], `loops` from laneLoop(); loops with `noStops` (the castle courtyard) keep walking, and
 * along ones with `noLook` (a road without houses) they only stop to chat.
 * Stops start between t0 and t1 (s), away from the U-turns at the loop's ends, and never two near one another in the loop
 * at the same time.
 */
export function planStops(loops, walkers, { seed, walk, t0 = 1.5, t1 = 34, look = 0.3, chats = 0.06 }) {
  const A = {}, B = {};
  loops.forEach((lp, li) => {
    if (lp.noStops) return;
    const ws = walkers.filter((w) => w.loop === li).sort((a, b) => a.s0 - b.s0);
    const n = ws.length;
    if (n < 6) return;
    const sp = lp.total / n, D = standTime(sp, walk), span = D + 2 * RAMP;
    const taken = [];
    const placeOk = (s) => {
      s = ((s % lp.total) + lp.total) % lp.total;
      const m = 8, u = 2 * lp.lane;
      return (s > m && s < lp.lenR - m) || (s > lp.lenR + u + m && s < lp.total - u - m);
    };
    const free = (k, tA) => !ws[k].stop && taken.every((o) => {
      const dk = Math.min(Math.abs(k - o.k), n - Math.abs(k - o.k));
      return dk > 3 || Math.abs(tA - o.tA) > span + 1.5;
    });
    const where = (k, tA) => ws[k].s0 + walk * (tA + RAMP / 2); // where it stands
    const give = (k, st) => { ws[k].stop = { D, ...st }; taken.push({ k, tA: st.tA }); };
    // chats: a walker, and the first one coming the other way who passes close enough
    const tries = Math.ceil(n * chats);
    for (let j = 0; j < tries; j++) {
      const ka = Math.floor(rand01(seed, 'chat', li, j) * n);
      const tStart = t0 + RAMP + rand01(seed, 'chatT', li, j) * (t1 - t0 - span - RAMP);
      let found = null;
      for (let t = tStart; t < t1 - span && !found; t += 0.25) {
        lp.at(ws[ka].s0 + walk * t, A);
        for (let kb = 0; kb < n && !found; kb++) {
          if (kb === ka) continue;
          lp.at(ws[kb].s0 + walk * t, B);
          if (Math.hypot(A.x - B.x, A.z - B.z) > 2 * lp.lane + 0.6 || Math.cos(A.dir - B.dir) > -0.9) continue;
          // the moment they are abreast
          let tm = t, best = Infinity;
          for (let u = t - 0.4; u <= t + 0.4; u += 0.01) {
            lp.at(ws[ka].s0 + walk * u, A); lp.at(ws[kb].s0 + walk * u, B);
            const d = Math.hypot(A.x - B.x, A.z - B.z);
            if (d < best) { best = d; tm = u; }
          }
          const tA = tm - RAMP / 2;
          if (tA < t0 || !placeOk(where(ka, tA)) || !placeOk(where(kb, tA)) || !free(ka, tA) || !free(kb, tA)) continue;
          found = { kb, tA };
        }
      }
      if (!found) continue;
      const lead = rand01(seed, 'lead', li, j) < 0.5;
      give(ka, { tA: found.tA, side: -1, chat: true, lead });
      give(found.kb, { tA: found.tA, side: -1, chat: true, lead: !lead });
    }
    // looking at the houses and the shop fronts on their side of the street (where there are some: not `noLook`)
    for (let k = 0; k < n && !lp.noLook; k++) {
      if (rand01(seed, 'look', li, k) > look) continue;
      const tA = t0 + rand01(seed, 'lookT', li, k) * (t1 - t0 - span);
      if (!placeOk(where(k, tA)) || !free(k, tA)) continue;
      give(k, { tA, side: 1, chat: false, point: rand01(seed, 'point', li, k) < 0.5 });
    }
  });
}
