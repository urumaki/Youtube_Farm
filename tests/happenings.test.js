// The timed events (owner 2026-12-19, src/sim/happenings.js): a caravan, far traders, a bandit camp.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HAPPENINGS, HAPPENING, PAUSE_DAYS, TRADE_GOLD, BARGAINS, CAMP_STRENGTH, LOOT, beginHappening, dueHappening, countHappening, happeningCard } from '../src/sim/happenings.js';
import { deedsFromText, wantsFromText, brawlFromText } from '../src/sim/requests.js';
import { pickStory, storyFor, storyCue, STORIES } from '../src/sim/stories.js';
import { advance, planDay } from '../src/sim/simulate.js';
import { migrate } from '../src/sim/state.js';
import { buildScript } from '../src/audio/narration.js';
import { metadata } from '../src/publish/index.js';
import { STORY_PROBLEMS } from '../src/sim/problem.js';
import { rng } from '../src/sim/prng.js';

const saved = migrate(JSON.parse(fs.readFileSync(new URL('../state/history/2026-12-18.json', import.meta.url))).state);
const DECREES = Object.fromEntries(Object.entries(STORIES).filter(([, s]) => s.once).map(([k]) => [k, 1])); // (read already)
const JOBS = ['guard', 'guard', 'baker', 'explorer', 'guard', 'hunter'];
const kingdom = (extra = {}) => ({
  seed: 7, date: '2027-01-12', day: 90, subscriberCount: 3300, weather: 'clear', storyLog: { ...DECREES }, buildings: [], houses: [],
  villagers: JOBS.map((job, id) => ({ id, job })), nameQueue: [{ name: 'Q', author: 'queued' }],
  names: Object.fromEntries(JOBS.map((_, id) => [id, { name: `V${id}`, author: `a${id}`, day: 1 + id, seenDay: 89 - id }])),
  explore: { miles: 0, since: 85, votes: {}, found: [{ id: 'stones', day: 85 }] }, ...extra,
});
const gold = (s, a) => s.coins?.[a]?.gold ?? 100;
const r = () => rng(7, 'x');

test('"!trade" and "!fight": only with the mark, and no job or brawl asked', () => {
  for (const [t, trade, fight] of [['!trade', true, false], ['lets !Fight them', false, true], ['! trade !fight', true, true], ['!trade!fight', true, true], ['!north!fight', false, true], ['trade!', false, false], ['!traders', false, false], ['wow!fight', false, false]]) {
    const d = deedsFromText(t);
    assert.deepEqual([d.trade, d.fight], [trade, fight], t);
  }
  assert.deepEqual(wantsFromText(deedsFromText('!trade').rest), []);
  assert.deepEqual(wantsFromText(deedsFromText('!trade make me a baker').rest), ['baker']);
  assert.equal(brawlFromText(deedsFromText('!fight at the tavern').rest), false);
});

test('one begins only from 2027-01-02, with a zone found, none on and PAUSE_DAYS after the last; the one not seen for longest', () => {
  assert.ok(HAPPENING[dueHappening(kingdom(), r())]);
  assert.equal(dueHappening(kingdom({ date: '2027-01-01' }), r()), null);
  assert.equal(dueHappening(kingdom({ explore: { miles: 0, since: 85, votes: {}, found: [] } }), r()), null);
  assert.equal(dueHappening(kingdom({ explore: undefined }), r()), null);
  const on = kingdom(); beginHappening(on, 'passing');
  assert.equal(dueHappening(on, r()), null);
  const log = { passing: 60, traders: 70, banditcamp: 80 };
  assert.equal(dueHappening(kingdom({ happenings: { last: 90 - PAUSE_DAYS + 1, log } }), r()), null);
  assert.equal(dueHappening(kingdom({ happenings: { last: 90 - PAUSE_DAYS, log } }), r()), 'passing');
  // the merchants were here three days ago: no caravan, no traders
  assert.equal(dueHappening(kingdom({ happenings: { last: 60, log }, storyLog: { merchants: 87 } }), r()), 'banditcamp');
});

test('the caravan: 20 gold once a person, for three days of comments, then it is over', () => {
  const s = kingdom(); beginHappening(s, 'passing');
  assert.deepEqual(happeningCard(s), { id: 'passing', label: 'Merchant caravan', act: 'trade', left: 3 });
  const diff = {};
  s.day = 91; countHappening(s, [{ author: 'a0', trade: true }, { author: 'a0', trade: true }, { author: 'a1' }, { author: 'stranger', trade: true }], diff);
  assert.equal(diff.happeningGold, TRADE_GOLD);
  assert.equal(gold(s, 'a0'), 100 + TRADE_GOLD);
  assert.equal(gold(s, 'a1'), 100);
  countHappening(s, [{ author: 'queued', trade: true }], diff);
  assert.equal(gold(s, 'queued'), 100 + TRADE_GOLD);
  assert.equal(s.coins.stranger, undefined); // nobody's villager: no gold, and the trade is not used up
  assert.equal(happeningCard(s).left, 2);
  s.day = 92; countHappening(s, [{ author: 'a0', trade: true }], diff);
  assert.equal(gold(s, 'a0'), 100 + TRADE_GOLD);
  s.day = 93; countHappening(s, [{ author: 'a2', trade: true }], diff); // the last day still counts
  assert.equal(gold(s, 'a2'), 100 + TRADE_GOLD);
  assert.equal(s.happening, null);
  assert.equal(s.happenings.last, 93);
  assert.equal(happeningCard(s), null);
});

test('what the voice and the titles say of the events is what they are', () => {
  assert.deepEqual([TRADE_GOLD, HAPPENING.passing.days, HAPPENING.traders.days, HAPPENING.banditcamp.days], [20, 3, 3, 4], 'the numbers changed: change the words in src/audio/narration.js (passing, traders, banditcamp) too');
});

test('a fighter blocked before the camp falls gets no loot, and an event goes on after the state is saved and read', () => {
  let s = kingdom(); beginHappening(s, 'banditcamp');
  s.day = 91; countHappening(s, [{ author: 'a0', fight: true }, { author: 'a1', fight: true }]);
  s = JSON.parse(JSON.stringify(s));
  delete s.names[1]; // (what a block does: simulate.js)
  s.happening.strength = 500;
  s.day = 94; const diff = {}; countHappening(s, [{ author: 'a0' }], diff);
  assert.equal(s.happening.won, true);
  assert.equal(diff.happeningGold, LOOT);
  assert.equal(gold(s, 'a0'), 100 + LOOT);
  assert.equal(gold(s, 'a1'), 100);
});

test('the far traders: a bargain of the list, the same on two runs', () => {
  const run = () => { const s = kingdom(); beginHappening(s, 'traders'); s.day = 91; countHappening(s, JOBS.map((_, i) => ({ author: `a${i}`, trade: true }))); return JOBS.map((_, i) => gold(s, `a${i}`) - 100); };
  assert.deepEqual(run(), run());
  assert.ok(run().every((g) => BARGAINS.includes(g)));
  assert.ok(new Set(run()).size > 1);
});

test('the camp: a commenter is 1 a day, 3 with "!fight"; taken, the fighters are paid once; else nothing is lost', () => {
  const crowd = (n, fight = 0) => Array.from({ length: n }, (_, i) => ({ author: i < JOBS.length ? `a${i}` : `x${i}`, fight: i < fight }));
  const run = (n, fight) => { const s = kingdom(); beginHappening(s, 'banditcamp'); for (let d = 91; d <= 94; d++) { s.day = d; countHappening(s, crowd(n, fight)); } return s; };
  const one = kingdom(); beginHappening(one, 'banditcamp'); one.day = 91;
  countHappening(one, [{ author: 'a0' }, { author: 'a0', fight: true }, { author: 'a1' }]);
  assert.equal(one.happening.strength, 4);
  assert.deepEqual(happeningCard(one), { id: 'banditcamp', label: 'Bandit camp', act: 'fight', left: 3, strength: 4, need: CAMP_STRENGTH });
  const won = run(24, 3), lost = run(24, 0);
  assert.equal(won.happening.won, true);
  assert.equal(gold(won, 'a0'), 100 + LOOT);
  assert.equal(gold(won, 'a5'), 100);
  assert.equal(lost.happening.won, false); // the comments alone almost make it
  assert.ok(lost.happening.strength > CAMP_STRENGTH * 0.8);
  assert.equal(gold(lost, 'a0'), 100);
  assert.equal(happeningCard(won), null);
  won.day = 95; countHappening(won, crowd(24, 3)); // a day late for its end: nothing more is counted or paid
  assert.equal(gold(won, 'a0'), 100 + LOOT);
  const st = pickStory(won);
  assert.equal(storyCue(st), 'banditcamp_raid');
  assert.deepEqual([st.won, st.cast.slice(0, 3).map((c) => c.id)], [true, [0, 1, 2]]);
  assert.equal(won.happening, null);
  assert.equal(won.happenings.last, 95);
});

test('it begins on a free day: after a zone, before the rebel; a busy day and the end of the camp wait', () => {
  const s = kingdom(), st = pickStory(s);
  assert.ok(HAPPENING[st.id]);
  assert.equal(s.happening.id, st.id);
  assert.equal(s.happening.until, 90 + HAPPENING[st.id].days);
  assert.equal(st.cast[0].job, 'explorer');
  assert.equal(st.cast.length, 4);
  const zone = kingdom(); zone.explore.miles = 100;
  assert.equal(pickStory(zone).id, 'explore');
  assert.equal(zone.happening, undefined);
  const rebel = kingdom(); rebel.names[0].rebelDay = 89;
  assert.ok(HAPPENING[pickStory(rebel).id]);
  const noble = kingdom({ ennoble: [{ day: 90, id: 2 }], happening: { id: 'banditcamp', from: 86, until: 90, near: null, strength: 120, done: ['a0'], won: true } });
  assert.equal(pickStory(noble).id, 'noble');
  assert.equal(noble.happening.won, true);
  assert.equal(pickStory(noble).step, 'raid');
});

test('through advance: six weeks, one at a time, and a day planned again is the same with no gold paid twice', () => {
  let s = structuredClone(saved);
  const seen = [], date = (i) => new Date(Date.UTC(2027, 0, 2 + i)).toISOString().slice(0, 10);
  const authors = saved.namedAuthors.slice(0, 24);
  for (let i = 0; i < 42; i++) {
    const before = s;
    const { state, diff } = advance(s, { subscribers: s.subscriberCount, date: date(i), source: 'test',
      commenters: authors.map((author, k) => ({ author, name: `n${k}`, at: `${date(i)}T00:00:${String(k).padStart(2, '0')}Z`, wants: [], trade: k < 4, fight: k < 4 })) });
    if (HAPPENING[diff.story?.id]) {
      seen.push([state.day, storyCue(diff.story)]);
      if (diff.story.step !== 'raid') assert.equal(diff.happening?.left, HAPPENING[diff.story.id].days);
    }
    if (diff.happening && i < 20) { // (as scripts/replan-day.js does it)
      const again = structuredClone(state), d = structuredClone(diff), coins = structuredClone(state.coins);
      Object.assign(again, structuredClone(d.happeningBefore), { explore: structuredClone(d.exploreBefore), storyLog: { ...before.storyLog }, storyCount: { ...before.storyCount }, storyArc: before.storyArc, lastShown: { ...before.lastShown }, lastCast: { ...before.lastCast }, sceneLog: { ...before.sceneLog } });
      planDay(again, before, d);
      assert.deepEqual(d.story, diff.story);
      assert.deepEqual(again.happening, state.happening);
      assert.deepEqual(again.coins, coins);
    }
    s = state;
  }
  assert.ok(seen.length >= 4, JSON.stringify(seen));
  assert.deepEqual(new Set(seen.map(([, c]) => c.replace('_raid', ''))), new Set(HAPPENINGS.map((h) => h.id)), JSON.stringify(seen));
});

test('every shot has its line, voice and title; the voice names nobody', () => {
  const k = kingdom();
  for (const id of ['passing', 'traders', 'banditcamp', 'banditcamp:raid', 'banditcamp:lost']) {
    const story = storyFor(structuredClone(k), id), key = id === 'banditcamp' ? 'banditcamp:camp' : id.replace('lost', 'raid');
    assert.ok(STORY_PROBLEMS[key], key);
    const diff = { story, delta: 1, from: 3299, added: [], named: [], buildingsStarted: [], buildingsCompleted: [], unlocked: [], events: [{ type: 'weather' }], happening: story.step === 'raid' ? null : { id: story.id, left: 3 } };
    assert.ok(metadata({ state: saved, diff }).description.includes(story.step === 'raid' ? '!give' : '(3 days left)'), id);
    const said = buildScript({ ...structuredClone(saved), story }, { ...structuredClone(JSON.parse(fs.readFileSync(new URL('../state/history/2026-12-18.json', import.meta.url))).diff), ...diff }).sentences.map((x) => x.text).join(' ');
    assert.match(said, { passing: /caravan|Merchants/, traders: /traders/i, banditcamp: /bandit/i }[story.id], id);
    assert.doesNotMatch(said, /\bV\d\b/);
  }
});

// ---- the scenes (src/render/scene/stories/happening.js, banditcamp.js) --------------------------------------------------------
const SHOTS = { passing: 'passing', traders: 'traders', camp: 'banditcamp', won: 'banditcamp:raid', lost: 'banditcamp:lost' };
const JOBS6 = ['explorer', 'guard', 'baker', 'guard', 'hunter', 'guard'];
async function shotOf(id, n) {
  const { fakeMaterials, fakeCanvases } = await import('./helpers/scene.js');
  const { buildStory } = await import('../src/render/scene/stories/index.js');
  const { world } = await import('../src/sim/world.js');
  fakeCanvases();
  const story = { ...storyFor(kingdom(), SHOTS[id]), cast: JOBS6.slice(0, n).map((job, i) => ({ id: i, name: `V${i}`, job, day: 1 + i })) };
  return { st: buildStory({ story, state: saved, w: world(saved.seed), seed: saved.seed, M: fakeMaterials() }), w: world(saved.seed) };
}

for (const id of Object.keys(SHOTS)) {
  test(`the shot "${id}": nobody, one or all of the cast; from start to end on the ground, nobody in anybody or in anything, the camera in the open`, async () => {
    const THREE = await import('three');
    const { heightAt } = await import('../src/sim/world.js');
    const V = (x, y, z) => new THREE.Vector3(x, y, z), full = id === 'won' || id === 'lost' ? 6 : 4, T = 9;
    for (const n of [0, 1, full]) {
      const { st, w } = await shotOf(id, n), { set } = st, people = [...st.cast, ...st.extras];
      assert.ok(st.cast.length >= 4, 'the empty places are filled');
      assert.deepEqual(st.labels.map((l) => l.title), Array.from({ length: n }, (_, i) => `V${i}`)); // (no name for the others)
      assert.equal(st.bandits.length > 0, id === 'camp' || id === 'won');
      const solid = [];
      st.group.traverse((o) => { if (o.isMesh && !o.userData.soft) solid.push(o); });
      for (const P of people) P.root.traverse((o) => { const i = solid.indexOf(o); if (i >= 0) solid.splice(i, 1); });
      const ray = new THREE.Raycaster();
      ray.camera = new THREE.PerspectiveCamera();
      const hit = (from, d, far) => { ray.set(from, d); ray.far = far; return ray.intersectObjects(solid, false)[0]; };
      const last = new Map();
      let before = null;
      for (let k = 0; k <= 54; k++) {
        const u = k / 54, at = u.toFixed(2), cut = (st.cuts || []).some((x) => x > u - 1 / 54 - 1e-9 && x <= u + 1e-9); // (a hard cut to another picture)
        st.update(20 + T * u, 20, 20 + T);
        st.group.updateMatrixWorld(true);
        st.group.traverse((o) => { for (const v of o.matrixWorld.elements) assert.ok(Number.isFinite(v), `${o.name || o.type} at ${at}`); });
        people.forEach((P, i) => {
          const who = `${i < st.cast.length ? 'cast' : 'extra'} ${i} at ${at}`, here = set.toLocal(P.root.getWorldPosition(V(0, 0, 0)));
          const soles = P.legs.map((leg) => { const p = set.toLocal(leg.userData.foot.localToWorld(V(0, -0.04, 0.04))); return p.y - set.ground(p.x, p.z); });
          assert.ok(Math.min(...soles) > -0.1 && Math.min(...soles) < 0.32, `${who}: the soles at ${soles.map((s) => s.toFixed(2))}`);
          const up = P.body.getWorldQuaternion(new THREE.Quaternion()), y = V(0, 1, 0).applyQuaternion(up).y;
          assert.ok(y > 0.6, `${who} is down (${y.toFixed(2)})`);
          for (const Q of people) if (Q !== P) { const q = set.toLocal(Q.root.getWorldPosition(V(0, 0, 0))); assert.ok(Math.hypot(here.x - q.x, here.z - q.z) > 0.6, `${who} in ${people.indexOf(Q)} (${here.x.toFixed(1)}, ${here.z.toFixed(1)})`); }
          const was = last.get(P);
          if (was && !cut) assert.ok(Math.hypot(here.x - was.x, here.z - was.z) < 1.1, `${who} jumps`);
          last.set(P, here);
          if (k % 3 === 0) for (const h of [0.75, 1.1]) for (let a = 0; a < 8; a++) {
            const d = V(Math.cos((a * Math.PI) / 4), 0, Math.sin((a * Math.PI) / 4)).transformDirection(st.group.matrixWorld);
            const got = hit(st.group.localToWorld(here.clone().add(V(0, h, 0))), d, 0.3);
            assert.ok(!got, `${who}: ${got?.object.name || got?.object.material?.name} ${got?.distance.toFixed(2)} m away at ${h} m up (${here.x.toFixed(1)}, ${here.z.toFixed(1)})`);
          }
        });
        const c = st.cam(u), p = set.toLocal(c.pos);
        assert.ok(p.y > set.ground(p.x, p.z) + 0.8 && c.pos.y > heightAt(w, c.pos.x, c.pos.z) + 0.6, `the camera at ${at}`);
        if (before && !cut) assert.ok(before.distanceTo(c.pos) < 0.6, `the camera jumps at ${at}`);
        before = c.pos.clone();
        for (const P of people) assert.ok(P.root.getWorldPosition(V(0, 0, 0)).setY(c.pos.y).distanceTo(c.pos) > 1.2, `somebody at the camera at ${at}`);
        for (let a = 0; a < 14; a++) {
          const e = (a + 0.5) / 7 - 1, s = Math.sqrt(1 - e * e);
          assert.ok(!hit(c.pos, V(Math.cos(a * 2.4) * s, e, Math.sin(a * 2.4) * s), 0.7), `something at the camera at ${at}`);
        }
        // where they stand at last, room for every name (small tags, two heights) and nobody out of the picture
        if (u < 0.7) continue;
        const cam = new THREE.PerspectiveCamera(c.fov, 9 / 16, 1, 1000);
        cam.position.copy(c.pos); cam.lookAt(c.look); cam.updateMatrixWorld(true);
        st.cast.forEach((P, i) => { const s = P.body.localToWorld(V(0, 0.6, 0)).project(cam); assert.ok(Math.abs(s.x) < 0.95 && s.y > -0.75 && s.y < 0.4, `cast ${i} at ${s.x.toFixed(2)}, ${s.y.toFixed(2)} at ${at}`); });
        const tags = st.labels.map((l) => { const q = l.pos.clone().project(cam); return [540 + q.x * 540, 960 - q.y * 960]; }), half = n > 4 ? 125 : 145;
        for (const [i, [x, y]] of tags.entries()) assert.ok(x > 20 && x < 960 && y > 350 && y < 1340, `the name ${i} at ${x | 0}, ${y | 0} at ${at}`); // (overlay.js: where a tag shows)
        // (the tag's lower edge is on l.pos: above the hat of whoever it names, the highest point of it in the picture)
        st.labels.forEach((l, i) => {
          let top = Infinity; const p = V(0, 0, 0);
          l.P.hat.traverse((o) => { if (o.isMesh && o.visible) for (let j = 0, g = o.geometry.attributes.position; j < g.count; j++) top = Math.min(top, 960 - 960 * p.fromBufferAttribute(g, j).applyMatrix4(o.matrixWorld).project(cam).y); });
          assert.ok(top === Infinity || tags[i][1] < top - 4, `the name ${i} on its hat at ${at}: ${tags[i][1] | 0}, the hat ${top | 0}`);
        });
        const cx = (x) => Math.min(920 - half, Math.max(60 + half, x));
        tags.forEach((a, i) => tags.slice(i + 1).forEach((b, j) => assert.ok(Math.abs(cx(a[0]) - cx(b[0])) > 2 * half - 6 || Math.abs(a[1] - b[1]) > 52, `the names ${i} and ${i + j + 1} at ${at}: ${a.map(Math.round)}, ${b.map(Math.round)}`)));
      }
      // taken: every bandit out of the camp; nobody named ever lay down (above)
      if (id === 'won') for (const B of st.bandits) { const b = set.toLocal(B.root.getWorldPosition(V(0, 0, 0))); assert.ok(b.z < set.out, `a bandit still at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`); }
    }
  });
}

test('the captions: the command and the days, the end of the camp', async () => {
  const at = async (id, u) => { const { st } = await shotOf(id, 1); return st.bannerAt ? st.bannerAt(9 * u, 0, 9) : st.banner; };
  assert.equal(await at('passing', 0.5), 'Comment !trade\n3 days only');
  assert.equal(await at('traders', 0.5), 'Comment !trade\n3 days only');
  assert.equal(await at('camp', 0.5), 'Comment !fight\n4 days');
  assert.equal(await at('won', 0.9), '+25 gold\nto all who fought');
  assert.equal(await at('lost', 0.9), 'They got away!');
  assert.equal((await shotOf('lost', 1)).st.call, true); // (as large as the others, on one line: overlay.js)
  for (const id of ['won', 'lost']) assert.ok(!(await at(id, 0.3)), 'the end is not told before it is seen');
});

test('the same shot on every run, and a frame does not depend on the one before it', async () => {
  const look = (st) => { const all = []; st.group.updateMatrixWorld(true); for (const P of [...st.cast, ...st.extras]) P.root.traverse((o) => all.push(...o.matrixWorld.elements)); return all; };
  const places = (st) => [...st.cast, ...st.extras].flatMap((P) => [P.root.position.x, P.root.position.z, P.root.rotation.y]);
  for (const id of Object.keys(SHOTS)) {
    const [a, b] = [(await shotOf(id, 6)).st, (await shotOf(id, 6)).st];
    a.update(6.5, 0, 9);
    const first = look(a), at = places(a);
    for (const t of [1, 8.5, 4, 6.5]) a.update(t, 0, 9);
    const off = look(a).map((v, i) => Math.abs(v - first[i]));
    assert.ok(Math.max(...off) < 1e-6, `${id}: ${Math.max(...off)}`);
    b.update(6.5, 0, 9);
    assert.deepEqual(places(b), at);
  }
});

test('the map: the story has the event only while one is on, its mark on the way to the zone, clear of every name and drawing', async () => {
  const { riverOnMap, wallOnMap, drawZone, drawEvent, eventSpot, drawMap, fogAt, ZONE_SPOTS } = await import('../src/render/scene/mapArt.js');
  const { ZONES } = await import('../src/sim/explore.js');
  const { world } = await import('../src/sim/world.js');
  const { fakeCanvases } = await import('./helpers/scene.js');
  const due = (happening) => pickStory(kingdom({ happening, explore: { miles: 100, since: 85, votes: {}, found: [{ id: 'stones', day: 85 }] } }));
  assert.deepEqual(due({ id: 'traders', from: 89, until: 92, near: 'stones', strength: 0, done: [] }).happening, { id: 'traders', near: 'stones' });
  assert.ok(!('happening' in due(null)));
  // what it writes: nothing with no event, or when its zone is not found
  const { canvas, writes } = fakeCanvases(), wall = [[-159, -182], [150, -246], [482, 0], [273, 302]], river = [[-520, -1300], [-150, -80], [-50, 245], [2600, 420]];
  const said = (o) => { writes.length = 0; drawMap(canvas().getContext('2d'), { w: 1080, h: 1920, seed: 7, wall, river, before: ['stones', 'lake'], zone: 'abbey', name: 'The Broken Abbey', reveal: 1, left: [], ...o }); return writes.map((x) => x.text); };
  for (const [id, name] of [['passing', 'Caravan'], ['traders', 'Traders'], ['banditcamp', 'Bandits']]) {
    assert.ok(said({ happening: { id, near: 'lake' } }).includes(name));
    assert.ok(!said({ happening: { id, near: 'nomads' } }).includes(name));
    assert.ok(!said({}).includes(name));
  }
  const WIDE = { 'The Old': 193, Watchtower: 304, 'The Snow': 229, Pass: 99, 'The Great': 240, Forest: 162, 'The Nomad': 268, Camp: 126, 'The Silver': 241, Lake: 110, 'The Fishing': 276, Village: 179, 'The Standing': 324, Stones: 167, 'The Broken': 278, Abbey: 137, 'The Hill': 198, 'The Lost': 208, City: 105, 'The Mill': 203, 'The Fallen': 256, Fort: 114, Caravan: 188, Traders: 188, Bandits: 188 };
  // each drawing's lines and letters, on a canvas that only takes note
  const note = (ink, words) => { const px = (o) => parseFloat(o.font.match(/([\d.]+)px/)[1]); let at = null; return new Proxy({ font: '' }, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? (t) => ({ width: (WIDE[t] / 44) * px(o) })
    : k === 'moveTo' ? (x, y) => ink.push(at = [x, y]) : k === 'lineTo' ? (x, y) => { for (let i = 1; i <= 20; i++) ink.push([at[0] + ((x - at[0]) * i) / 20, at[1] + ((y - at[1]) * i) / 20]); at = [x, y]; }
    : k === 'fillText' ? (t, x, y) => { const half = (WIDE[t] / 88) * px(o); assert.ok(px(o) >= 44, t); words.push([x - half, y - px(o) * 0.74, x + half, y]); } : () => {}) }); };
  const boxOf = (draw) => { const ink = [], words = []; draw(note(ink, words)); return { ink, words }; };
  const round = (ink) => [Math.min(...ink.map((q) => q[0])), Math.min(...ink.map((q) => q[1])), Math.max(...ink.map((q) => q[0])), Math.max(...ink.map((q) => q[1]))];
  const meet = (a, b, gap) => a[0] - gap < b[2] && b[0] - gap < a[2] && a[1] - gap < b[3] && b[1] - gap < a[3];
  const on = (ink, b, gap) => ink.some(([x, y]) => x > b[0] - gap && x < b[2] + gap && y > b[1] - gap && y < b[3] + gap);
  const water = riverOnMap(world(saved.seed).riverPts, saved.seed), ring = wallOnMap(saved.wall2.pts), lines = [water, ring].map((pts) => boxOf((c) => pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q))).ink);
  const zones = ZONES.map((z) => ({ id: z.id, ...boxOf((c) => drawZone(c, z.id, z.name, saved.seed)) })), all = ZONES.map((z) => z.id);
  const sign = [0.523 * 1080 - 180, 0.548 * 1920 + 16 - 36, 0.523 * 1080 + 180, 0.548 * 1920 + 16]; // "The Kingdom"
  const d = (a, b) => Math.hypot((a[0] - b[0]) * 1080, (a[1] - b[1]) * 1920);
  for (const z of ZONES) for (const shown of [[z.id], all]) { // the only zone found, and with all the others
    const at = eventSpot(note([], []), z.id, shown, saved.seed, water, ring), far = d([0.5, 0.46], ZONE_SPOTS[z.id]);
    assert.ok(at, `${z.id}: no room`);
    if (shown.length === 1) assert.ok(d(at, ZONE_SPOTS[z.id]) < Math.max(far * 0.95, 330) && d(at, [0.5, 0.46]) < far * 1.05, `${z.id}: not on the way there`);
    for (const o of shown) if (o !== z.id) assert.ok(d(at, ZONE_SPOTS[o]) > d(at, ZONE_SPOTS[z.id]), `near ${z.id}: beside ${o}`);
    assert.equal(fogAt(...at.slice(0, 2), { before: [], zone: 'x', event: at }), 0);
    for (const id of ['passing', 'traders', 'banditcamp']) {
      const m = boxOf((c) => drawEvent(c, id, saved.seed, at));
      for (const b of [round(m.ink), ...m.words]) {
        assert.ok(b[0] >= 76 && b[2] <= 908, `${id} near ${z.id}: off the safe area`);
        if (at[2]) { for (const o of zones) for (const x of o.words) assert.ok(!meet(b, x, 0), `the seal of ${z.id} on the name of ${o.id}`); continue; }
        for (const l of lines) assert.ok(!on(l, b, 2), `${id} near ${z.id} on the river or the wall`);
        assert.ok(!meet(b, sign, 2), `${id} near ${z.id} on the kingdom's name`);
        for (const o of zones) if (shown.includes(o.id)) { for (const x of o.words) assert.ok(!meet(b, x, 3), `${id} near ${z.id} on the name of ${o.id}`); assert.ok(!on(o.ink, b, 1), `${id} near ${z.id} on the drawing of ${o.id}`); }
      }
    }
  }
});
