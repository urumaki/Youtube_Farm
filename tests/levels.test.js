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

test('levels: the shots, from the next day, shared with the signs (2 a day), highest level first, a week at most', async () => {
  const { HAS_LADDER } = await import('../src/sim/levels.js');
  let s = kingdom(['UCa', 'UCb', 'UCc', 'UCd']);
  const ids = ['UCa', 'UCb', 'UCc', 'UCd'].map((a) => idOf(s, a));
  ids.forEach((id, i) => { s.villagers[id].job = ['guard', 'fisherman', 'farmer', 'physician'][i]; });
  assert.ok(HAS_LADDER.has('guard') && !HAS_LADDER.has('physician'));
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
  assert.deepEqual(r.diff.levels.map((x) => x.id), [ids[0], ids[2]].slice(0, 2), 'then the level 1s, oldest first');
  assert.ok(!r.diff.levels.some((x) => x.id === ids[3]), 'no ladder yet: no shot');
  // a purchase not shown within 7 days leaves the queue
  s = r.state;
  s.names[ids[0]].level = 5; s.names[ids[0]].levelDay = s.day - 8; delete s.names[ids[0]].levelShown;
  r = advance(s, { subscribers: 40, date: day(7) });
  assert.ok(!r.diff.levels.some((x) => x.id === ids[0]));
});

test('levels: the name tag says the level', async () => {
  const { tagSub } = await import('../src/sim/requests.js');
  assert.match(tagSub({ level: 4 }, 'fisherman'), /Fisherman · LV 4$/);
  assert.equal(tagSub({}, 'fisherman'), 'Fisherman');
  assert.equal(tagSub({ level: 2, title: 'Potato Merchant', titleJob: 'merchant' }, 'merchant'), 'Potato Merchant · LV 2');
});
