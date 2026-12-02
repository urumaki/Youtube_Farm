// A trade title the owner gives by hand (owner 2026-12-02: the merchant who asked every day for the potato monopoly is the
// "Potato Merchant"): the name tag shows it while the villager keeps that job. Never a royal or noble title.
import test from 'node:test';
import assert from 'node:assert/strict';

test("an owner's trade title shows on the tag while the villager keeps that job", async () => {
  const { tagSub } = await import('../src/sim/requests.js');
  const n = { name: 'lorenzo4797', job: 'merchant', title: 'Potato Merchant', titleJob: 'merchant' };
  assert.equal(tagSub(n, 'merchant'), 'Potato Merchant');
  assert.equal(tagSub(n, 'baker'), 'Baker', 'another job: the title is gone');
  assert.equal(tagSub({ job: 'apprentice', wants: 'judge' }, 'apprentice'), 'Apprentice Judge · at 3,400');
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
