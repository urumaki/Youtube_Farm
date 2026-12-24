// The line about villagers who left is never said over the day's event (the critic, 2026-12-24).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sentenceAnchors } from '../src/audio/narration.js';

test('the count of those who left waits for the end of the event', () => {
  const S = [{ text: 'The bees are not happy!', role: 'hook', at: 0 }, { text: 'The honey hunt!', role: 'story' }, { text: '10 villagers packed their things and left.', role: 'delta' }, { text: '4 new villagers arrived today!', role: 'delta' }];
  const whole = [{ kind: 'event', id: 'honeyhunt', t0: 0, t1: 11 }, { kind: 'villager', job: 'guard', t0: 11, t1: 16 }];
  const at = sentenceAnchors(S, whole);
  assert.ok(at[2] >= 11, `at ${at[2]}`);
  assert.equal(at[3], null, 'newcomers are said as before');
  const split = [{ kind: 'event', id: 'honeyhunt', part: 'a', t0: 0, t1: 3.4 }, { kind: 'event', id: 'honeyhunt', part: 'b', t0: 16.6, t1: 21.4 }];
  assert.ok(sentenceAnchors(S, split)[2] >= 21.4);
  assert.equal(sentenceAnchors(S, [])[2], null, 'without an event: right after the line before');
});
