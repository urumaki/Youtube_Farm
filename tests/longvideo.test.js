// Owner 2026-12-29, the longer Short made whole: the voice sets its length, and it can be rendered in parts.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { makePlan } from '../src/render/scene/timeline.js';
import { cueOf } from '../src/render/scene/longPlan.js';
import { longScript, CLOSING } from '../src/audio/longScript.js';
import { timeShots } from '../src/audio/timing.js';
import { spokenLength } from '../src/audio/narration.js';
import { replanDay } from '../src/sim/replan.js';
import { cutParts, joinParts } from '../src/render/parts.js';
import { prepareLong, savedDay, parseArgs } from '../src/pipeline.js';
import { publish } from '../src/publish/index.js';

const DATE = '2026-12-29', quiet = { log() {}, error() {} };
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'longvideo-'));
const at = () => new THREE.Vector3();
/** A map that has every id (makePlan only asks for the places it films). */
class Any extends Map { constructor(make) { super([[-1, make()]]); this.make = make; } get() { return this.make(); } has() { return true; } }
const any = (make) => new Any(make);
const items = new Proxy({}, { get: () => ({ focus: at(), lot: { rot: 0, hw: 5, hd: 5 }, toWorld: at }), has: () => true });
const shape = () => ({ x: 0, z: 0, rot: 0, side: 1, W: 8, D: 8, H: 6, matrix: new THREE.Matrix4(), chimneyTop: at(), top: 6, base: 0 });
const planOf = (state, diff, times = null) => makePlan({ state, diff, times, houses: { shapes: any(shape) }, animated: any(shape), buildings: { items }, castle: { keep: at(), signPos: at(), training: null } });

/** The day of 29 December as a longer Short, its cues timed with the estimated lengths of the lines. */
function day() {
  const { state, diff } = replanDay(DATE, { long: true });
  const cues = planOf(state, diff).targets.map(cueOf), { lines } = longScript(state, diff, cues);
  const timed = timeShots([...cues, ...CLOSING], lines, lines.map((l) => spokenLength(l.text)));
  return { state, diff, cues: cues.map((c, i) => ({ ...c, ...timed.shots[i] })), frames: Math.round(timed.seconds * 30) };
}

test('the parts cover every frame once, each cut at the end of a shot, none twice as long as another', () => {
  const { cues, frames } = day(), parts = cutParts(cues, frames);
  assert.equal(parts.length, 6);
  assert.equal(parts[0][0], 0);
  assert.equal(parts.at(-1)[1], frames);
  const ends = new Set(cues.map((c) => Math.round(c.t1 * 30)));
  parts.slice(1).forEach(([from], i) => { assert.equal(from, parts[i][1]); assert.ok(ends.has(from), `cut at ${from}`); });
  const lengths = parts.map(([a, b]) => b - a);
  assert.ok(Math.min(...lengths) > 0 && Math.max(...lengths) <= 2 * Math.min(...lengths), `${lengths}`);
});

test('fewer shots than parts: fewer parts', () => {
  assert.deepEqual(cutParts([{ t1: 4 }, { t1: 9 }], 420), [[0, 120], [120, 270], [270, 420]]);
  assert.deepEqual(cutParts([], 90), [[0, 90]]);
});

test('parts joined without encoding the picture again: every frame, with the soundtrack', async () => {
  const dir = tmp(), f = (n) => path.join(dir, n);
  const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
  // (the browser's JPEG frames carry a colour profile, which the parts keep: ffprobe then lists more than the frame count)
  ff('-f', 'lavfi', '-i', 'testsrc=size=108x192', '-frames:v', '1', f('plain.jpg'));
  const jpg = fs.readFileSync(f('plain.jpg')), icc = Buffer.alloc(132);
  icc.writeUInt32BE(132, 0); icc.write('acsp', 36);
  const app2 = Buffer.concat([Buffer.from([0xff, 0xe2, 0, 2 + 14 + icc.length]), Buffer.from('ICC_PROFILE\0\x01\x01', 'latin1'), icc]);
  fs.writeFileSync(f('frame.jpg'), Buffer.concat([jpg.subarray(0, 2), app2, jpg.subarray(2)]));
  const part = (n, frames) => { ff('-framerate', '30', '-loop', '1', '-i', f('frame.jpg'), '-frames:v', String(frames), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', f(n)); return f(n); };
  const files = [part('a.mp4', 45), part('b.mp4', 32)];
  ff('-f', 'lavfi', '-i', 'sine=duration=3', '-c:a', 'aac', f('s.m4a'));
  await joinParts(files, f('s.m4a'), f('out.mp4'));
  const p = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-print_format', 'json', '-show_streams', '-show_format', f('out.mp4')], { encoding: 'utf8' }));
  assert.equal(Number(p.streams.find((s) => s.codec_type === 'video').nb_read_frames), 77);
  assert.ok(p.streams.some((s) => s.codec_type === 'audio'));
  assert.ok(Math.abs(Number(p.format.duration) - 77 / 30) < 0.05);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('verify-video takes the length from the .json beside the video; a long day lasts 55 to 90.5 s', () => {
  const dir = tmp(), script = fileURLToPath(new URL('../scripts/verify-video.js', import.meta.url));
  const check = (seconds, said = seconds) => {
    const file = path.join(dir, `v${seconds}_${said}.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `color=c=gray:size=1080x1920:rate=30:duration=${seconds}`,
      '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest', '-t', String(seconds), '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', file]);
    fs.writeFileSync(file.replace(/\.mp4$/, '.json'), JSON.stringify({ long: true, seconds: said }));
    return spawnSync(process.execPath, [script, file, '--frames', '1'], { encoding: 'utf8' });
  };
  const good = check(56);
  assert.equal(good.status, 0, good.stdout + good.stderr);
  assert.match(good.stdout, /PASS {2}duration 56\.0 s/);
  assert.match(check(56, 60).stdout, /FAIL {2}duration 60\.0 s/);
  assert.match(check(54).stdout, /FAIL {2}long day/);
  assert.match(check(91).stdout, /FAIL {2}long day/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a day saved before the starting date renders at 30 s, whatever today is', () => {
  const before = process.env.LONG;
  process.env.LONG = '1';
  try { assert.ok(!savedDay(DATE).diff.long); } finally { if (before === undefined) delete process.env.LONG; else process.env.LONG = before; }
  assert.equal(parseArgs(['--day', DATE, '--replan']).replan, true);
});

test('published twice: the day already uploaded uploads nothing', async () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'published.json'), JSON.stringify({ [`${DATE}_en`]: { youtube: 'abc' } }));
  const { state, diff } = savedDay(DATE);
  const out = await publish({ video: path.join(dir, 'v.mp4'), state, diff, log: quiet, env: { PUBLISH_TARGETS: 'youtube' }, stateDir: dir,
    fetchImpl: () => assert.fail('nothing may leave') });
  assert.deepEqual(out, {});
  fs.rmSync(dir, { recursive: true, force: true });
});

/** A page that builds nothing: the plan of timeline.js, the shot `lost` with nothing to show. */
function fakePages(lost) {
  const pages = [];
  const open = async (data) => {
    const plan = planOf(structuredClone(data.state), structuredClone(data.diff), data.times ? structuredClone(data.times) : null);
    const p = { data, closed: false, browser: { close: async () => { p.closed = true; } }, errors: [],
      stats: { clock: plan.clock, cues: plan.targets.map((t, i) => ({ ...cueOf(t), ...(!data.times && i === lost ? { missing: true } : {}) })) } };
    pages.push(p);
    return p;
  };
  return { open, pages };
}

test('prepareLong: the voice gives the shots their times, a shot with nothing to show leaves with its lines', async () => {
  const dir = tmp(), { state, diff } = day(), { open, pages } = fakePages(3);
  const out = await prepareLong(state, diff, { dir, tts: 'none', log: quiet, open });
  const all = pages[0].stats.cues;
  assert.equal(pages.length, 2);
  assert.ok(pages.every((p) => p.closed), 'no page left open');
  assert.equal(pages[0].data.times, undefined);
  assert.deepEqual(out.data.times.skip, [3]);
  assert.equal(out.cues.length, all.length - 1);
  assert.equal(out.data.times.shots.length, out.cues.length);
  assert.equal(out.frames, Math.round(out.seconds * 30));
  assert.equal(out.data.times.clock.end, out.seconds);
  // no voice: the estimate, and the captions on the video's own seconds (no VOICE_DELAY)
  const lines = out.script.lines, timed = timeShots([...out.cues, ...CLOSING], lines, lines.map((l) => spokenLength(l.text)));
  assert.equal(out.seconds, timed.seconds);
  assert.ok(Math.abs(out.data.captions[0].start - timed.at[0]) < 0.05);
  assert.deepEqual(JSON.parse(JSON.stringify(out.data)), out.data, 'plain JSON');
  assert.ok(fs.statSync(out.soundtrack).size > 0);
  const probe = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out.soundtrack], { encoding: 'utf8' });
  assert.ok(Math.abs(Number(probe) - out.seconds) < 0.1, `${probe} ${out.seconds}`);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('prepareLong: a voice that is needed and fails throws, with no page left open', async () => {
  const dir = tmp(), { state, diff } = day(), { open, pages } = fakePages(-1);
  await assert.rejects(prepareLong(state, diff, { dir, tts: 'none', needVoice: true, log: quiet, open }), /no narrator voice/);
  assert.ok(pages.length && pages.every((p) => p.closed));
  fs.rmSync(dir, { recursive: true, force: true });
});
