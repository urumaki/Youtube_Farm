// 5 December made again as a longer Short (2026-12-29): the last word of a line stayed two or three frames over the next scene.
import test from 'node:test';
import assert from 'node:assert/strict';
import { captionAt } from '../src/render/scene/overlay.js';

const a = { start: 1, end: 3.05, words: [] }, b = { start: 3.4, end: 4, words: [] };

test('a caption leaves at the cut, not over the next scene', () => {
  assert.equal(captionAt([a, b], 2.9, [3]), a);
  assert.equal(captionAt([a, b], 3.01, [3]), undefined);
  assert.equal(captionAt([a, b], 3.5, [3]), b);
  assert.equal(captionAt([{ start: 2.95, end: 4 }], 3.2, [3]).start, 2.95, 'a line that begins just before the cut belongs to the next scene');
  assert.equal(captionAt([{ start: 1, end: 4.5 }], 3.2, [3]).start, 1, 'a sentence that goes on over the cut stays');
});

test('no cuts given (a day of 30 s): a moment after the last word, as before', () => {
  assert.equal(captionAt([a], 3.15), a);
  assert.equal(captionAt([a], 3.25), undefined);
});
