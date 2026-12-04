// The people walking the streets stop to look at the houses or to chat (owner 2026-12-04), and still never touch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { laneLoop, planStops, stopAt, placeAt as place } from '../src/render/scene/strolls.js';

const WALK = 1.25;

function street(seed) {
  // a long street with a bend, as the town's
  const pts = [];
  for (let s = 0; s <= 220; s += 6) pts.push([s, s > 110 ? (s - 110) * 0.45 : 0]);
  const lp = laneLoop(pts, 1.5, () => 0);
  const n = Math.floor(lp.total / 3.2);
  const walkers = Array.from({ length: n }, (_, j) => ({ loop: 0, s0: (j * lp.total) / n }));
  planStops([lp], walkers, { seed, walk: WALK });
  return { lp, walkers };
}

const placeAt = (lp, wk, t) => place(lp, wk, t, WALK, {});

test('walkers stop to look at the houses and to chat, and never touch (owner 2026-12-04)', () => {
  for (const seed of [1, 7, 42]) {
    const { lp, walkers } = street(seed);
    const looks = walkers.filter((w) => w.stop && !w.stop.chat).length, chats = walkers.filter((w) => w.stop?.chat).length;
    assert.ok(looks >= 3, `seed ${seed}: ${looks} looks`);
    assert.ok(chats >= 2 && chats % 2 === 0, `seed ${seed}: ${chats} chatting`);
    let min = Infinity;
    for (let t = 0; t < 45; t += 0.05) {
      const ps = walkers.map((w) => placeAt(lp, w, t));
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) min = Math.min(min, Math.hypot(ps[i].x - ps[j].x, ps[i].z - ps[j].z));
    }
    assert.ok(min > 0.8, `seed ${seed}: two walkers ${min.toFixed(2)} m apart`);
    // a chatting pair stands face to face, a step apart
    const a = walkers.find((w) => w.stop?.chat);
    const b = walkers.find((w) => w !== a && w.stop?.chat && w.stop.tA === a.stop.tA);
    const tm = a.stop.tA + 0.7 + a.stop.D / 2;
    const d = Math.hypot(placeAt(lp, a, tm).x - placeAt(lp, b, tm).x, placeAt(lp, a, tm).z - placeAt(lp, b, tm).z);
    assert.ok(d > 1 && d < 1.8, `the pair ${d.toFixed(2)} m apart`);
    const pa = placeAt(lp, a, tm), pb = placeAt(lp, b, tm);
    const facing = (p, q) => (Math.cos(p.face) * (q.x - p.x) + Math.sin(p.face) * (q.z - p.z)) / Math.hypot(q.x - p.x, q.z - p.z);
    assert.ok(facing(pa, pb) > 0.8 && facing(pb, pa) > 0.8, 'face to face');
    // one looking at the houses steps away from the other lane and looks that way, toward the houses
    const l = walkers.find((w) => w.stop && !w.stop.chat), pl = placeAt(lp, l, l.stop.tA + 0.7 + l.stop.D / 2);
    const across = lp.at(lp.total - pl.s - 3, {}); // the other lane, across the street (the loop comes back down it)
    const away = { x: pl.x - across.x, z: pl.z - across.z }, len = Math.hypot(away.x, away.z);
    assert.ok(len > 3.5, `stepped out to ${len.toFixed(2)} m from the other lane`);
    assert.ok((Math.cos(pl.face) * away.x + Math.sin(pl.face) * away.z) / len > 0.8, 'looking away from the street, at the houses');
  }
});

test('a stop: slows, stands a few seconds, walks on', () => {
  const st = { tA: 5, D: 3, side: 1 };
  assert.deepEqual(stopAt(st, 4, WALK).lag, 0);
  assert.equal(stopAt(st, 6.5, WALK).speed, 0);
  assert.equal(stopAt(st, 6.5, WALK).aside, 1);
  assert.ok(Math.abs(stopAt(st, 20, WALK).lag - WALK * 3.7) < 1e-9);
  // the lag never jumps
  for (let t = 4; t < 10; t += 0.01) assert.ok(Math.abs(stopAt(st, t + 0.01, WALK).lag - stopAt(st, t, WALK).lag) <= WALK * 0.01 + 1e-9);
});
