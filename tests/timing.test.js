// The longer Short (owner 2026-12-29): the voice sets the length of each shot.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { timeShots } from '../src/audio/timing.js';
import { synthesize } from '../src/audio/tts/index.js';

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1 / 30 + 1e-9, `${msg ?? ''} ${a} is not ${b}`);
const person = (i) => ({ kind: 'villager', id: i, min: 4 });
const line = (shot, more = {}) => ({ text: 'x', shot, role: 'work', ...more });
const len = (s) => s.t1 - s.t0;

test('lead 0.2, tail 0.5', () => {
  const short = timeShots([person(1)], [line(0)], [2]);
  near(len(short.shots[0]), 4);
  near(short.at[0], 0.2);
  const long = timeShots([person(1)], [line(0)], [5]);
  near(len(long.shots[0]), 5.7);
  near(long.at[0], 0.2);
});

test('two lines in a shot are 0.28 s apart', () => {
  const t = timeShots([person(1)], [line(0), line(0, { second: true })], [2, 3]);
  near(t.at[1] - (t.at[0] + 2), 0.28);
  near(len(t.shots[0]), 0.2 + 2 + 0.28 + 3 + 0.5);
});

test('an event keeps its silences', () => {
  const shots = [{ kind: 'event', id: 'raid', min: 12 }], lines = [line(0, { offset: 0.4 }), line(0, { offset: 8.9 })];
  const fits = timeShots(shots, lines, [2, 2]);
  near(fits.at[0], 0.4);
  near(fits.at[1], 8.9);
  near(len(fits.shots[0]), 12);
  const slow = timeShots(shots, lines, [10, 2]);
  near(slow.at[1], 0.4 + 10 + 0.28);
  near(len(slow.shots[0]), 12 + (0.4 + 10 + 0.28 - 8.9));
});

test('a split event is told slower, never cut', () => {
  const split = { len: 7.5, a: 0.5, b: 0.42 };
  const t = timeShots([{ kind: 'event', id: 'pig', part: 'a', split, min: 3.75 }, person(1), { kind: 'event', id: 'pig', part: 'b', split, min: 4.35 }],
    [line(0), line(2)], [5 - 0.7, 6 - 0.7]);
  const whole = 6 / 0.58;
  near(len(t.shots[0]), whole * 0.5);
  near(len(t.shots[2]), whole * 0.58);
});

test('past 90 s second lines go, from the last shot back, never a person', () => {
  const shots = Array.from({ length: 20 }, (_, i) => person(i));
  const lines = shots.flatMap((_, i) => [line(i), line(i, { second: true })]);
  const t = timeShots(shots, lines, lines.map(() => 2.5));
  assert.ok(t.seconds <= 90, String(t.seconds));
  assert.equal(t.shots.length, 20);
  shots.forEach((_, i) => assert.notEqual(t.at[2 * i], null));
  const kept = shots.map((_, i) => t.at[2 * i + 1] !== null);
  assert.ok(kept.includes(false) && kept[0]);
  assert.ok(kept.lastIndexOf(true) < kept.indexOf(false), 'the last shots lose theirs first');
});

test('no silence over 1.5 s between lines outside events, but what a shortest length asks', () => {
  const shots = Array.from({ length: 12 }, (_, i) => ({ kind: 'villager', id: i, min: 4 }));
  const lengths = shots.map((_, i) => 1 + (i % 6));
  const t = timeShots(shots, shots.map((_, i) => line(i)), lengths);
  t.shots.forEach((s, i) => {
    if (!i) return;
    const quiet = t.at[i] - (t.at[i - 1] + lengths[i - 1]);
    const forced = len(t.shots[i - 1]) <= shots[i - 1].min + 1 / 30;
    assert.ok(forced || quiet <= 1.5, `${quiet} s before line ${i}`);
  });
});

test('the close gives the clock, and the video is a whole number of frames', () => {
  const t = timeShots([person(1), { kind: 'wide', min: 2.8 }, { kind: 'cta', min: 2.2 }], [line(0), line(1), line(2)], [3.33, 1.11, 1.07]);
  near(t.clock.update, t.shots[1].t0);
  near(t.clock.wide, t.shots[2].t0);
  assert.equal(t.clock.end, t.seconds);
  near(len(t.shots[1]), 2.8);
  near(len(t.shots[2]), 2.2);
  assert.ok(Math.abs(t.seconds * 30 - Math.round(t.seconds * 30)) < 1e-6);
});

test('the voice with timing: every word at its line, a line left out has none', async () => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'timing-'));
  let seen;
  const out = await synthesize([{ text: 'One two three.' }, { text: 'Left out.' }, { text: 'Four five.' }],
    { outDir, provider: 'none', log: {}, timing: (lengths) => { seen = lengths; return { at: [0.5, null, 40] }; } });
  assert.equal(seen.length, 3);
  assert.deepEqual(out.lengths, seen);
  assert.deepEqual(out.words.map((w) => w.w), ['One', 'two', 'three.', 'Four', 'five.']);
  near(out.words[0].s, 0.5);
  near(out.words[3].s, 40);
  assert.ok(out.duration > 40);
  fs.rmSync(outDir, { recursive: true, force: true });
});

test('a person is not left silent: the shot ends 1.3 s after the last word, never under 3.5 s; other shots keep their length', () => {
  const shot = { ...person(1), min: 4.5, ends: true };
  near(len(timeShots([shot], [line(0)], [2.8]).shots[0]), 0.2 + 2.8 + 1.3);
  near(len(timeShots([shot], [line(0)], [1]).shots[0]), 3.5);
  near(len(timeShots([shot], [line(0)], [6]).shots[0]), 6.7);
  near(len(timeShots([{ ...shot, ends: undefined }], [line(0)], [1]).shots[0]), 4.5);
});
