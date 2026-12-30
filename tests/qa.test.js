// The Q&A Short (owner 2026-12-29): scene/qa.js, scripts/blender/.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { EPISODE, CREATOR, shotsOf } from '../src/sim/howto.js';
import { JOBS } from '../src/sim/tiers.js';
import { WALKS, PIER } from '../src/render/scene/qa.js';
import { takesKey } from '../src/audio/tts/index.js';

const ep = EPISODE.qa;

test('every shot of the Q&A has its place, one walk or the pier, in the order they are told', () => {
  const placed = [...WALKS.flatMap((k) => k.shots), ...PIER];
  assert.deepEqual(placed, shotsOf(ep).map((s) => s.id));
});

test('every question is put by a villager and spoken in a voice that is not the one of who answers', () => {
  for (const s of ep.shots) if (!s.screen) assert.ok(Number.isInteger(s.asks) && s.voice?.[0] && s.voice.slice(1).every((v) => !v), s.id);
  assert.equal(ep.shots.filter((s) => s.screen).length, 1);
});

test('the one who answers wears a colour of nobody\'s trade', () => {
  assert.ok(!Object.values(JOBS).some((j) => j.color === CREATOR.color));
});

test('the little man made in Blender is the villager of the kingdom, all of him', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-')), out = path.join(dir, 'man.json');
  execFileSync(process.execPath, ['scripts/blender/export-villager.js', out]);
  const man = JSON.parse(fs.readFileSync(out, 'utf8'));
  fs.rmSync(dir, { recursive: true });
  assert.deepEqual(man.map((p) => p.name).sort(), ['Arm.L', 'Arm.R', 'Cap', 'Head', 'Leg.L', 'Leg.R', 'Tunic']);
  const z = man.flatMap((p) => p.verts.map((v) => v[2] + p.at[2]));
  assert.ok(Math.min(...z) > -0.03 && Math.min(...z) < 0.05 && Math.max(...z) > 2 && Math.max(...z) < 2.2, `${Math.min(...z)} ${Math.max(...z)}`);
  assert.ok(man.find((p) => p.name === 'Tunic').colors.includes(CREATOR.color));
});

test('a voice\'s takes are used again only for the same words, voices, seed and settings', () => {
  const cfg = { voice: 'a.safetensors', temp: 0.3 }, all = [{ text: 'One.' }, { text: 'Two?', voice: 'emma' }], k = takesKey(all, cfg, 1);
  assert.equal(takesKey(all.map((l) => ({ ...l, pause: 1 })), cfg, 1), k);
  for (const other of [takesKey(all, cfg, 2), takesKey(all, { ...cfg, temp: 0.7 }, 1), takesKey(all, { ...cfg, voice: 'b.safetensors' }, 1), takesKey([all[0], { ...all[1], voice: 'lewis' }], cfg, 1), takesKey([{ text: 'One!' }, all[1]], cfg, 1)]) assert.notEqual(other, k);
});
