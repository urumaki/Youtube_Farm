// The spoken hook (owner 2026-12-02: Shorts stall at 1-1.5k views, viewers swipe away in the first seconds; the narrator
// opened on the day's news, which tells a new viewer nothing): from HOOK_LINE_FROM the first thing said is one line on what
// the kingdom is and what a viewer can do in it, in turn by day (src/audio/lines.js HOOK_LINES).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const day = (date) => JSON.parse(fs.readFileSync(new URL(`../state/history/${date}.json`, import.meta.url)));

test('the hook line is said first, from 2026-12-03, a different one each day', async () => {
  const { migrate } = await import('../src/sim/state.js');
  const { buildScript, spokenLength } = await import('../src/audio/narration.js');
  const { HOOK_LINES, HOOK_LINE_FROM } = await import('../src/audio/lines.js');
  assert.equal(HOOK_LINE_FROM, '2026-12-03');
  assert.ok(HOOK_LINES.length >= 6);
  for (const h of HOOK_LINES) assert.ok(spokenLength(h) <= 2.6, `"${h}" is too long for the first seconds`);
  const { state, diff } = day('2026-12-02');
  const shots = [{ kind: 'villager', id: 1, job: 'guard', t0: 0, t1: 4.2 }, { kind: 'ambient', id: 'laundry', t0: 4.2, t1: 8.5 }];
  const before = buildScript(migrate(state), diff, { shots });
  assert.ok(!HOOK_LINES.includes(before.sentences[0].text), 'not before the launch day');
  const seen = new Set();
  for (const [date, dayN] of [['2026-12-03', diff.day + 1], ['2026-12-04', diff.day + 2]]) {
    const s = buildScript(migrate(state), { ...diff, date, day: dayN }, { shots });
    assert.equal(s.sentences[0].role, 'hook');
    assert.ok(HOOK_LINES.includes(s.sentences[0].text), s.sentences[0].text);
    seen.add(s.sentences[0].text);
  }
  assert.equal(seen.size, 2, 'a different hook the next day');
});
