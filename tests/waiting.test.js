// The waiting list (owner 2026-12-02, from the comments of 2026-11-28..30: those asking for days felt ignored): an
// apprentice's name tag and the narrator say when the trade arrives (docs/superpowers/specs/2026-12-02-waiting-list-design.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('the waiting list: apprentices counted by the goal that brings their trade, nearest first', async () => {
  const { waitingList } = await import('../src/sim/requests.js');
  const state = {
    subscriberCount: 3210, treasury: { goal: 'court', raised: 150, price: 1000 },
    names: {
      1: { job: 'apprentice', wants: 'bard' }, 2: { job: 'apprentice', wants: 'prisoner' }, 3: { job: 'apprentice', wants: 'prisoner' },
      4: { job: 'apprentice', wants: 'judge' }, 5: { job: 'guard' }, 6: { job: 'apprentice', wants: 'apothecary' },
    },
  };
  assert.deepEqual(waitingList(state).map((w) => [w.tier, w.at, w.count, w.gold ?? null]),
    [['dungeon', 3250, 2, null], ['court', 3400, 1, 850], ['learned', 5000, 2, null]]);
  assert.deepEqual(waitingList({ subscriberCount: 10, names: {} }), []);
});

test("an apprentice's name tag says at how many subscribers the trade arrives", async () => {
  const { apprenticeLabel } = await import('../src/sim/requests.js');
  assert.equal(apprenticeLabel('judge'), 'Apprentice Judge · at 3,400 subs');
  assert.equal(apprenticeLabel('prisoner'), 'Apprentice Prisoner · at 3,250 subs');
  assert.equal(apprenticeLabel('nosuchjob'), 'Apprentice nosuchjob');
});

test('an apprentice on screen: the narrator says when their trade arrives (day 2026-12-01, the judge who complained)', async () => {
  const { migrate } = await import('../src/sim/state.js');
  const { buildScript } = await import('../src/audio/narration.js');
  const { state, diff } = JSON.parse(fs.readFileSync(new URL('../state/history/2026-12-01.json', import.meta.url)));
  const text = buildScript(migrate(state), diff).text;
  // 2 apprentices wait for the judge in that state; the Treasury saves for the court, 1,000 gold (none raised yet)
  assert.match(text, /2 apprentices wait for the Hall of Justice: 3,400 subscribers, or 1,000 gold in the Treasury\./);
  // no apprentice on screen: no line
  const none = { ...diff, featured: diff.featured.filter((f) => f.job !== 'apprentice') };
  assert.doesNotMatch(buildScript(migrate(state), none).text, /apprentices? waits?/);
});

test('the waiting line fits a short apprentice shot (2026-12-01: 2.6 s)', async () => {
  const { migrate } = await import('../src/sim/state.js');
  const { buildScript } = await import('../src/audio/narration.js');
  const { state, diff } = JSON.parse(fs.readFileSync(new URL('../state/history/2026-12-01.json', import.meta.url)));
  const shots = [{ kind: 'event', id: 'quarrel_peace', t0: 0, t1: 4.5 }, { kind: 'caravan', id: 'caravan', t0: 4.5, t1: 9 },
    { kind: 'building', id: 'tannery', t0: 9, t1: 11.2 }, { kind: 'villager', id: 936, job: 'merchant', t0: 11.2, t1: 14.7 },
    // an apprentice's cue carries the job they want (timeline.js sceneJob, main.js cue.job), not 'apprentice': the real
    // render of 2026-12-01 had job 'judge' here, and the line found no shot and was dropped
    { kind: 'villager', id: 1181, job: 'astronomer', t0: 14.7, t1: 18.2 }, { kind: 'villager', id: 634, job: 'judge', t0: 18.183, t1: 20.842 },
    { kind: 'ambient', id: 'sparring', t0: 20.842, t1: 23.5 }];
  assert.match(buildScript(migrate(state), diff, { shots }).text, /Judges at 3,400!|The judge comes at 3,400!|apprentices wait for the Hall of Justice/);
});
