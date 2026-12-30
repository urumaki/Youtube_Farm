// A trade title the owner gives by hand (owner 2026-12-02: the merchant who asked every day for the potato monopoly is the
// "Potato Merchant"): the name tag shows it while the villager keeps that job. Never a royal or noble title.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test("an owner's trade title shows on the tag while the villager keeps that job", async () => {
  const { tagSub } = await import('../src/sim/requests.js');
  const n = { name: 'lorenzo4797', job: 'merchant', title: 'Potato Merchant', titleJob: 'merchant' };
  assert.equal(tagSub(n, 'merchant'), 'Potato Merchant');
  assert.equal(tagSub(n, 'baker'), 'Baker', 'another job: the title is gone');
  assert.equal(tagSub({ job: 'apprentice', wants: 'judge' }, 'apprentice'), 'Apprentice Judge · at 3,400 subs');
  assert.equal(tagSub({ job: 'guard' }, 'guard'), 'Guard');
});

test('a title is never royal or noble', async () => {
  const { giveTitle } = await import('../src/sim/requests.js');
  const s = { names: { 936: { name: 'lorenzo4797', job: 'merchant' } } };
  assert.equal(giveTitle(s, 936, 'Potato Merchant'), 'Potato Merchant');
  assert.deepEqual([s.names[936].title, s.names[936].titleJob], ['Potato Merchant', 'merchant']);
  for (const bad of ['Potato King', 'Lord of Potatoes', 'Duke Spud', 'Noble Merchant', 'Prince', 'x'.repeat(31)]) assert.throws(() => giveTitle(s, 936, bad), bad);
  assert.equal(s.names[936].title, 'Potato Merchant');
});

test("the Potato Merchant's stalls and cart show potatoes, other merchants keep their goods (owner 2026-12-02)", async () => {
  const { workScene, fakeMaterials } = await import('./helpers/scene.js');
  const M = fakeMaterials();
  const potatoes = (ws) => { let n = 0; ws.group.traverse((o) => { if (o.material === M.potato) n++; }); return n; };
  for (const variant of [null, 'stall', 'cart']) {
    assert.ok(potatoes(workScene('merchant', variant, { M, goods: 'potatoes' })) >= 10, `${variant}: a heap of potatoes`);
    assert.equal(potatoes(workScene('merchant', variant, { M })), 0, `${variant}: no potatoes without the title`);
  }
});

test('a guard rises in rank with each level, a Knight at 10 (owner 2026-12-14)', async () => {
  const { tagSub } = await import('../src/sim/requests.js');
  const { GUARD_RANKS, rankOf } = await import('../src/sim/levels.js');
  assert.equal(GUARD_RANKS.length, 11);
  assert.equal(tagSub({ job: 'guard' }), 'Guard');
  assert.equal(tagSub({ job: 'guard', level: 1 }), 'Spearman · LV 1');
  assert.equal(tagSub({ job: 'guard', level: 7 }), 'Sergeant · LV 7');
  assert.equal(tagSub({ job: 'guard', level: 10 }), 'Knight · LV 10');
  assert.equal(tagSub({ job: 'farmer', level: 3 }), 'Farmer · LV 3'); // only the guards
  assert.equal(tagSub({ job: 'guard', level: 4, title: 'Gate Keeper', titleJob: 'guard' }), 'Gate Keeper · LV 4'); // the owner's title first
  assert.equal(rankOf('knight', 5), null);
  for (const r of GUARD_RANKS.slice(1, 10)) assert.ok(!/king|queen|prince|lord|duke|noble|royal|captain/i.test(r), r);
});

test("a guard's new level is told as a promotion in the longer Short (owner 2026-12-30)", async () => {
  const { longScript } = await import('../src/audio/longScript.js');
  const { state, diff } = JSON.parse(fs.readFileSync(new URL('../state/history/2026-12-29.json', import.meta.url), 'utf8')); // a guard bought level 2
  const shot = { kind: 'villager', slot: 'level', id: diff.levels[0].id, job: 'guard', level: 2, variant: 'walls' };
  const want = 'A guard rises in rank: now a Shieldbearer, with a painted shield!';
  const { lines } = longScript(state, { ...diff, long: true }, [shot]);
  assert.ok(lines.some((l) => l.text === want), lines.map((l) => l.text).join(' / '));
});
