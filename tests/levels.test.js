// Trade levels (owner 2026-12-02, docs/superpowers/specs/2026-12-02-trade-levels-design.md): "!upgrade" buys the next of
// ten levels of a villager's trade, level n for 100 x n gold; the pieces show in their scenes, a shot the day after.
import test from 'node:test';
import assert from 'node:assert/strict';
import { genesis, advance } from '../src/sim/simulate.js';

const C = (author, name, at, extra = {}) => ({ author, name, at, wants: [], ...extra });
const kingdom = (authors) => {
  let s = genesis({ seed: 11, date: '2026-01-01' });
  s = advance(s, { subscribers: 40, date: '2026-01-02' }).state;
  s = advance(s, { subscribers: 40, date: '2026-01-03', commenters: authors.map((a, i) => C(a, `N${a}`, `2026-01-02T1${i}:00:00Z`)) }).state;
  return s;
};
const idOf = (s, a) => Number(Object.keys(s.names).find((k) => s.names[k].author === a));
const day = (d) => `2026-01-${String(d).padStart(2, '0')}`;
const at = (d, h = 10) => `${day(d - 1)}T${String(h).padStart(2, '0')}:00:00Z`;

test('levels: !upgrade is read with a fixed regex, nothing else kept', async () => {
  const { upgradeFromText } = await import('../src/sim/requests.js');
  for (const t of ['!upgrade', '! upgrade please', '!UPGRADE my boat', 'yes !upgrade']) assert.equal(upgradeFromText(t), true, t);
  for (const t of ['upgrade', '!upgrades', 'I want to !upgradeX', '']) assert.equal(upgradeFromText(t), null, t);
});

test('levels: 100 x n gold, one a day, never on credit, never past 10', async () => {
  const { levelPrice, LEVEL_MAX, levelOf } = await import('../src/sim/levels.js');
  assert.equal(LEVEL_MAX, 10);
  assert.deepEqual([1, 2, 10].map(levelPrice), [100, 200, 1000]);
  let s = kingdom(['UCa']);
  const id = idOf(s, 'UCa');
  s.coins.UCa.gold = 100;
  let r = advance(s, { subscribers: 40, date: day(4), commenters: [C('UCa', 'NUCa', at(4), { upgrade: true }), C('UCa', 'NUCa', at(4, 11), { upgrade: true })] });
  s = r.state;
  assert.equal(levelOf(s, id), 1);
  assert.equal(s.coins.UCa.gold, 0);
  assert.deepEqual(r.diff.levelsBought, [{ id, level: 1 }]);
  s.coins.UCa.gold = 150;
  s = advance(s, { subscribers: 40, date: day(5), commenters: [C('UCa', 'NUCa', at(5), { upgrade: true })] }).state;
  assert.equal(levelOf(s, id), 1, 'level 2 costs 200');
  assert.equal(s.coins.UCa.gold, 150);
  s.coins.UCa.gold = 200;
  s = advance(s, { subscribers: 40, date: day(6), commenters: [C('UCa', 'NUCa', at(6), { upgrade: true })] }).state;
  assert.equal(levelOf(s, id), 2);
  assert.equal(s.coins.UCa.gold, 0);
  s.names[id].level = 10;
  s.coins.UCa.gold = 5000;
  s = advance(s, { subscribers: 40, date: day(7), commenters: [C('UCa', 'NUCa', at(7), { upgrade: true })] }).state;
  assert.equal(levelOf(s, id), 10);
  assert.equal(s.coins.UCa.gold, 5000);
});

test('levels: the level stays with the villager; an apprentice shows the trade they wait for', async () => {
  const { levelOf, ladderJob } = await import('../src/sim/levels.js');
  const s = { names: { 3: { level: 4, wants: 'judge' }, 4: { level: 2 } }, villagers: { 3: { job: 'apprentice' }, 4: { job: 'guard' } } };
  assert.equal(ladderJob(s, 3), 'judge');
  assert.equal(ladderJob(s, 4), 'guard');
  s.villagers[4].job = 'blacksmith';
  assert.equal(levelOf(s, 4), 2);
  assert.equal(ladderJob(s, 4), 'blacksmith');
  assert.equal(levelOf(s, 99), 0);
});

test('levels: the shots, from the next day, one a day (owner 2026-12-16), highest level first, two weeks at most', async () => {
  const { HAS_LADDER } = await import('../src/sim/levels.js');
  let s = kingdom(['UCa', 'UCb', 'UCc', 'UCd']);
  const ids = ['UCa', 'UCb', 'UCc', 'UCd'].map((a) => idOf(s, a));
  ids.forEach((id, i) => { s.villagers[id].job = ['guard', 'fisherman', 'farmer', 'weaver'][i]; });
  assert.ok(HAS_LADDER.has('guard') && HAS_LADDER.has('physician') && HAS_LADDER.has('scholar') && HAS_LADDER.has('tailor') && HAS_LADDER.has('potter') && !HAS_LADDER.has('weaver'));
  for (const a of ['UCa', 'UCb', 'UCc', 'UCd']) s.coins[a].gold = 1000;
  s.names[ids[1]].level = 2; // the fisherman buys level 3
  let r = advance(s, { subscribers: 40, date: day(4), commenters: [
    C('UCa', 'NUCa', at(4), { upgrade: true, buy: 'sign' }), C('UCb', 'NUCb', at(4, 11), { upgrade: true }),
    C('UCc', 'NUCc', at(4, 12), { upgrade: true }), C('UCd', 'NUCd', at(4, 13), { upgrade: true }),
  ] });
  assert.deepEqual(r.diff.levels, [], 'from the next day');
  r = advance(r.state, { subscribers: 40, date: day(5) });
  assert.equal(r.diff.signs.length, 1);
  assert.deepEqual(r.diff.levels.map((x) => [x.id, x.level, x.job]), [[ids[1], 3, 'fisherman']]);
  r = advance(r.state, { subscribers: 40, date: day(6) });
  assert.deepEqual(r.diff.levels.map((x) => x.id), [ids[0]], 'then the level 1s, one a day, oldest first');
  r = advance(r.state, { subscribers: 40, date: day(7) });
  assert.deepEqual(r.diff.levels.map((x) => x.id), [ids[2]], 'the other the day after');
  r = advance(r.state, { subscribers: 40, date: day(8) });
  assert.deepEqual(r.diff.levels, [], 'no ladder yet: no shot');
  // a purchase not shown within two weeks leaves the queue
  s = r.state;
  s.names[ids[0]].level = 5; s.names[ids[0]].levelDay = s.day - 14; delete s.names[ids[0]].levelShown;
  r = advance(s, { subscribers: 40, date: day(9) });
  assert.ok(!r.diff.levels.some((x) => x.id === ids[0]));
});

test('levels: the name tag says the level', async () => {
  const { tagSub } = await import('../src/sim/requests.js');
  assert.match(tagSub({ level: 4 }, 'fisherman'), /Fisherman · LV 4$/);
  assert.equal(tagSub({}, 'fisherman'), 'Fisherman');
  assert.equal(tagSub({ level: 2, title: 'Potato Merchant', titleJob: 'merchant' }, 'merchant'), 'Potato Merchant · LV 2');
});

// ---- the pieces (src/render/scene/levels.js) ----
import * as THREE from 'three';
import { LADDERS, piecesAt, pieceName, wearLevel, boatOf } from '../src/render/scene/levels.js';
import { rig, toolGeo } from '../src/render/scene/work.js';
import { clipCheck } from '../src/render/scene/clipcheck.js';
import { checkScene, fakeMaterials } from './helpers/scene.js';
import { VARIANTS } from '../src/sim/scenes.js';
import { HAS_LADDER } from '../src/sim/levels.js';

test('levels: every trade with a ladder has ten named pieces, each replacing only an earlier one', () => {
  assert.deepEqual(Object.keys(LADDERS).sort(), [...HAS_LADDER].sort());
  for (const [job, L] of Object.entries(LADDERS)) {
    assert.equal(L.length, 10, job);
    const names = L.map((p) => p.name);
    assert.equal(new Set(names).size, 10, `${job}: names repeat`);
    L.forEach((p, i) => {
      assert.ok(['W', 'S'].includes(p.kind), `${job} ${i + 1}`);
      assert.ok(typeof p.name === 'string' && p.name.length > 3 && !/\b(king|queen|royal|noble|lord|magic)\b/i.test(p.name), `${job} ${i + 1}: ${p.name}`);
      if (p.replaces) assert.ok(p.replaces >= 1 && p.replaces <= i, `${job} ${i + 1} replaces ${p.replaces}`);
    });
  }
  assert.equal(pieceName('fisherman', 6), 'a sail boat');
  assert.equal(pieceName('fisherman', 11), null);
  assert.equal(pieceName('scholar', 1), 'spectacles');
  assert.equal(pieceName('tailor', 1), 'a pair of shears at the belt');
  assert.equal(pieceName('potter', 1), 'a cutting wire at the belt');
  assert.equal(pieceName('explorer', 10), 'a great map of the known lands');
  assert.equal(pieceName('weaver', 1), null); // folded into the tailor (tiers.js MERGED): never anyone's job
});

test('levels: a replaced piece leaves, the boat grows', () => {
  assert.equal(boatOf(4), null);
  assert.equal(boatOf(5), 'row');
  assert.equal(boatOf(6), 'sail');
  assert.equal(boatOf(10), 'cog');
  assert.ok(!piecesAt('guard', 10).some((p) => p.k === 4), 'the plate armour replaces the mail');
  assert.equal(piecesAt('guard', 3).length, 3);
  assert.equal(piecesAt('guard', 0).length, 0);
});

test('levels: the worn pieces go on the rig, once, and only from level 1', () => {
  const M = fakeMaterials();
  const count = (P) => { let n = 0; P.root.traverse((o) => { if (o.isMesh) n++; }); return n; };
  const base = count(rig(M, '#777777'));
  const P0 = rig(M, '#777777');
  assert.equal(wearLevel(P0, { job: 'guard', level: 0 }, M), null);
  assert.equal(count(P0), base);
  for (const job of Object.keys(LADDERS)) {
    const P = rig(M, '#777777');
    wearLevel(P, { job, level: 10 }, M);
    const n = count(P);
    assert.ok(n > base, `${job}: nothing worn at level 10`);
    wearLevel(P, { job, level: 10 }, M);
    assert.equal(count(P), n, `${job}: worn twice`);
  }
  // a guard holding a spear gets the pennant on it, no second spear on the back (owner 2026-12-14: two spears in an X)
  const spears = (P) => { let n = 0; P.root.traverse((o) => { if (o.isMesh && o.geometry?.parameters?.height >= 2) n++; }); return n; };
  const S = rig(M, '#777777');
  S.r.hand.add(toolGeo('spear', M));
  wearLevel(S, { job: 'guard', level: 1 }, M);
  assert.equal(spears(S), 1);
  const B = rig(M, '#777777');
  wearLevel(B, { job: 'guard', level: 1 }, M);
  assert.equal(spears(B), 1); // without one in hand, the spear on the back
  // the guard's dog moves
  const D = rig(M, '#777777');
  const up = wearLevel(D, { job: 'guard', level: 8 }, M);
  assert.equal(typeof up, 'function');
  up(1.3);
});

// (in four parts, every fourth trade each, so that they can run side by side: together they are the slowest test)
for (const part of [0, 1, 2, 3]) test(`levels: the work scenes at levels 1, 5, 6 and 10 build, show more, and nothing clips (waves 1 to 5; the prisoner has his in his cell), part ${part + 1} of 4`, async () => {
  const bad = [];
  const { setsIn } = await import('../src/render/scene/levels.js');
  const WAVE4 = ['tailor', 'stablehand', 'bishop', 'woodcutter', 'librarian', 'fletcher', 'teacher', 'astronomer', 'philosopher', 'ratcatcher',
    'tanner', 'butcher', 'cobbler', 'adviser', 'barber',
    'brewer', 'miller', 'sailor', 'knight', 'cavalier', 'bard', 'apothecary', 'potter', 'cooper', 'bellfounder', 'clockmaker', 'physicist',
    'falconer', 'chimneysweep', 'messenger', 'sweeper', 'diplomat', 'judge', 'bailiff', 'explorer'];
  const SHOP = new Set(['carpenter', 'taxcollector', 'cook', 'barber', 'brewer']); // at a shop front's counter (shopfronts.js): the pieces' shop spots
  const jobs = ['blacksmith', 'farmer', 'merchant', 'baker', 'physician', 'taxcollector', 'jester', 'carpenter', 'innkeeper', 'beggar', 'priest', 'stonemason',
    'scholar', 'hunter', 'executioner', 'miner', 'cook', 'crier', 'shepherd', 'engineer', 'beekeeper', 'peasant', ...WAVE4];
  for (const job of jobs.filter((_, i) => i % 4 === part)) {
    // wave 4 from its first scene too (most of its trades have no other)
    for (const variant of (WAVE4.includes(job) ? [null, ...(VARIANTS[job] || [])] : VARIANTS[job]).filter((v) => !['fields', 'wheat'].includes(v) && setsIn(job, v))) {
      let last = -1, base = new Set();
      for (const level of [0, 1, 5, 6, 10]) {
        const { ws, env } = await checkScene(job, variant, { level, shop: SHOP.has(job) && variant !== 'rounds' });
        let n = 0;
        for (const o of [ws.group, ...env]) o.traverse((m) => { if (m.isMesh) n++; });
        if (n <= last) bad.push(`${job}:${variant}@${level}: no more pieces than the level before`);
        last = n;
        // what clips at level 0 is the scene's own (the sweep's brush up the croft's chimney, made for it): only new clips count
        const key = (h) => `${h.part}@${h.t} ${h.at}`;
        if (level === 0) { if (job === 'chimneysweep') base = new Set(clipCheck(ws, { env }).map(key)); continue; }
        const hits = clipCheck(ws, { env }).filter((h) => !base.has(key(h)));
        if (hits.length) bad.push(`${job}:${variant}@${level}: ${hits.map(key).join(' ')}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('levels: the comforts of the prisoner stand in his cell in the Dungeon, the pieces of the knight at the dummy', async () => {
  const THREE = await import('three');
  const { buildDungeon } = await import('../src/render/scene/dungeon.js');
  const { buildDummyDrill } = await import('../src/render/scene/drills.js');
  const { levelVariant } = await import('../src/render/scene/levels.js');
  const M = fakeMaterials();
  const count = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh) n++; }); return n; };
  const cell = (level) => buildDungeon({ variant: 'cell', anchor: new THREE.Vector3(), away: 0, M, seed: 7, id: 1, heightAt: () => 0, level });
  const [c0, c5, c10] = [0, 5, 10].map(cell);
  assert.ok(count(c0.room) < count(c5.room) && count(c5.room) < count(c10.room));
  c10.update(1.5, true); // the candles and the cat move
  assert.equal(levelVariant('prisoner', 4), 'cell');
  const drill = (level) => buildDummyDrill({ job: 'knight', anchor: new THREE.Vector3(), face: 0, M, seed: 7, id: 1, level, toCam: new THREE.Vector3(0, 0, 1) });
  const [d0, d10] = [0, 10].map(drill);
  assert.ok(count(d0.group) < count(d10.group));
  d10.update(1.5);
});

test('levels: the purchase shot, after the signs, its scene, the banner, the narrator (never the name)', async () => {
  const { makePlan } = await import('../src/render/scene/timeline.js');
  const { buildScript } = await import('../src/audio/narration.js');
  const { levelVariant } = await import('../src/render/scene/levels.js');
  assert.equal(levelVariant('fisherman', 6), 'boat');
  assert.equal(levelVariant('fisherman', 5), 'rod');
  assert.equal(levelVariant('guard', 3, (v) => v === 'dummy'), 'dummy');
  assert.equal(levelVariant('tailor', 3), null); // (its first scene: timeline.js shows it, tests/split.test.js)
  assert.equal(levelVariant('bishop', 3), 'shrine');
  assert.equal(levelVariant('hunter', 3), 'stag');
  assert.equal(levelVariant('carpenter', 3), 'bench');
  let s = kingdom(['A', 'B']);
  const id = Number(Object.keys(s.names)[0]);
  s.villagers[id].job = 'blacksmith';
  s.names[id].level = 4;
  const d = { day: s.day, date: '2026-12-05', added: [], named: [], buildingsStarted: [], buildingsCompleted: [], housesBuilt: [], housesRebuilt: [], housesRaised: [], housesAbandoned: [], housesRuined: [], housesReoccupied: [], removed: [], delta: 0, events: [],
    featured: [{ id }], levels: [{ id, name: s.names[id].name, level: 4, job: 'blacksmith', house: s.villagers[id].house }] };
  const plan = makePlan({ state: { ...s, unlockedTiers: [] }, diff: d, houses: { shapes: new Map() }, animated: new Map(), buildings: { items: {} }, castle: { keep: new THREE.Vector3() } });
  const shots = plan.targets.filter((t) => t.kind === 'villager' && t.id === id);
  assert.equal(shots.length, 1, 'one shot: the level, not at work again');
  assert.equal(shots[0].banner, 'Level 4: a second anvil, polished');
  assert.equal(shots[0].variant, 'anvil');
  assert.ok(/LV 4/.test(shots[0].label.sub));
  assert.ok(Math.abs(shots[0].t1 - shots[0].t0 - 3.6) < 1e-6);
  const script = buildScript(s, d, { shots: [{ kind: 'villager', id, job: 'blacksmith', level: 4, t0: shots[0].t0, t1: shots[0].t1 }] });
  assert.ok(/level 4: a second anvil/i.test(script.text), script.text);
  assert.ok(!script.text.includes(s.names[id].name));
});

test('levels: two bought the same day, the shots in the narrator\'s order, each line over its own shot (owner 2026-12-11)', async () => {
  const { makePlan } = await import('../src/render/scene/timeline.js');
  const { buildScript, sentenceAnchors } = await import('../src/audio/narration.js');
  const s = kingdom(['A', 'B']);
  const [a, b] = Object.keys(s.names).map(Number);
  s.villagers[a].job = 'baker'; s.names[a].level = 1;
  s.villagers[b].job = 'guard'; s.names[b].level = 1;
  const d = { day: s.day, date: '2026-12-11', added: [], named: [], buildingsStarted: [], buildingsCompleted: [], housesBuilt: [], housesRebuilt: [], housesRaised: [], housesAbandoned: [], housesRuined: [], housesReoccupied: [], removed: [], delta: 0, events: [],
    featured: [], levels: [{ id: a, level: 1, job: 'baker' }, { id: b, level: 1, job: 'guard' }] };
  const plan = makePlan({ state: { ...s, unlockedTiers: [] }, diff: d, houses: { shapes: new Map() }, animated: new Map(), buildings: { items: {} }, castle: { keep: new THREE.Vector3() } });
  const lv = plan.targets.filter((t) => t.levelUp);
  assert.deepEqual(lv.map((t) => t.id), [a, b], 'the baker first, as in diff.levels');
  assert.ok(lv[0].t0 < lv[1].t0);
  // the guard's shot first (an older plan): each line still waits for its own trade's shot
  const cues = [{ kind: 'villager', id: b, job: 'guard', level: 1, t0: 9, t1: 12.6 }, { kind: 'villager', id: a, job: 'baker', level: 1, t0: 12.6, t1: 16.2 }];
  const script = buildScript(s, d, { shots: cues });
  const at = sentenceAnchors(script.sentences, cues);
  const iBaker = script.sentences.findIndex((x) => x.role === 'level' && /peel/i.test(x.text));
  const iGuard = script.sentences.findIndex((x) => x.role === 'level' && /spear/i.test(x.text));
  assert.ok(iBaker >= 0 && iGuard >= 0, script.text);
  assert.ok(at[iGuard] >= 9 && at[iGuard] < 12.6 && at[iBaker] >= 12.6, JSON.stringify(at));
});

test('levels: the cast of a story wears its pieces (no dog in a crowd); an extra wears none', async () => {
  const { castPerson, setCastLevels } = await import('../src/render/scene/stories/common.js');
  const M = fakeMaterials();
  const count = (P) => { let n = 0; P.root.traverse((o) => { if (o.isMesh) n++; }); return n; };
  setCastLevels((id) => (id === 7 ? { job: 'guard', level: 9 } : null));
  try {
    const plain = count(castPerson(M, '#777777', null));
    const other = count(castPerson(M, '#777777', { id: 8, job: 'guard' }));
    const hero = castPerson(M, '#777777', { id: 7, job: 'guard' });
    assert.equal(other, plain);
    assert.ok(count(hero) > plain);
    let dog = false;
    hero.root.traverse((o) => { if (o.userData.level === 8) dog = true; });
    assert.equal(dog, false, 'the dog stays home in a story');
  } finally { setCastLevels(null); }
});
