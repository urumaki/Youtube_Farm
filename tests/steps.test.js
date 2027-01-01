// Owner 2026-12-29: on GitHub the day is made in three steps (plan, frames, close), so that 1:30 of video fits the time limits.
// The new state travels with the job and reaches state/ only at the end.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { planStep, framesStep, closeStep } from '../src/steps.js';
import { daily } from '../src/pipeline.js';
import { takeHowto } from '../src/howto.js';
import { baseStateFor } from '../src/sim/state.js';
import { fakePages } from './helpers/fakepages.js';

const quiet = { log() {}, error() {}, warn() {} };
const roots = [];
const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'steps-')); roots.push(d); return d; };
after(() => roots.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

/** Every file under a folder with its text, to compare two states. */
const filesOf = (dir) => Object.fromEntries(fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(dir, f)).isFile())
  .sort().map((f) => [f.replace(/\\/g, '/'), fs.readFileSync(path.join(dir, f), 'utf8')]));
const stateCopy = () => { const d = path.join(tmp(), 'state'); fs.cpSync('state', d, { recursive: true }); return d; };

const SAID = ['zebra quartz, can I be a blacksmith please', 'mango trumpet, can I join the guard'];
const NAMES = [`Alfa=${SAID[0]}`, `Bravo=${SAID[1]}`, 'Charlie'];
const SUBS = JSON.parse(fs.readFileSync('state/kingdom.json', 'utf8')).subscriberCount; // (a count far below it is refused)
const argsFor = (date, stateDir, out) => ({ date, stateDir, out, subs: SUBS, names: NAMES, tts: 'none' });

const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
/** A part with the right frames and nothing drawn in them. */
const renderPart = async (data, [from, to], file) => {
  ff('-f', 'lavfi', '-i', 'color=c=gray:size=64x64:rate=30', '-frames:v', String(to - from), '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', file);
  return { file, errors: [] };
};

const KEYS = { PUBLISH_TARGETS: 'youtube', YT_OAUTH_CLIENT_ID: 'id', YT_OAUTH_CLIENT_SECRET: 'sec', YT_OAUTH_REFRESH_TOKEN: 'rt' };
/** YouTube, pretended: every call is kept. */
const youtube = () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    if (String(url).includes('token')) return { ok: true, json: async () => ({ access_token: 'AT' }) };
    if (String(url).includes('uploadType')) return { ok: true, headers: { get: () => 'https://upload.test/1' } };
    return { ok: true, json: async () => ({ id: 'vid123', status: { privacyStatus: 'public' } }) };
  };
  return { calls, fetchImpl };
};

async function withLong(value, run) {
  const before = process.env.LONG;
  process.env.LONG = value;
  try { return await run(); } finally { if (before === undefined) delete process.env.LONG; else process.env.LONG = before; }
}

// one long day planned once; each test works on a copy of it
// (the first day after the saved ones that is a day of the kingdom, not a "how it works" one)
const DATE = (() => {
  for (let t = Date.parse(JSON.parse(fs.readFileSync('state/kingdom.json', 'utf8')).date) + 86400000; ; t += 86400000) {
    const date = new Date(t).toISOString().slice(0, 10);
    if (!takeHowto(baseStateFor(date, { dir: 'state' }), { date, dir: 'state', blocked: {}, dryRun: true })) return date;
  }
})();
let planned = null;
const plannedLong = () => (planned ??= withLong('1', async () => {
  const real = stateCopy(), before = filesOf(real), jobDir = path.join(tmp(), 'job'), { open } = fakePages();
  const args = argsFor(DATE, real);
  const job = await planStep(args, { jobDir, log: quiet, open });
  return { job, jobDir, real, before };
}));
async function copyOfLong() {
  const { jobDir, real, job } = await plannedLong();
  const dir = tmp(), r = path.join(dir, 'state'), j = path.join(dir, 'job');
  fs.cpSync(real, r, { recursive: true });
  fs.cpSync(jobDir, j, { recursive: true });
  return { job, jobDir: j, real: r, args: { stateDir: r }, out: path.join(dir, 'v.mp4') };
}
const allFrames = async (jobDir, job) => { for (let k = 0; k < 6; k++) await framesStep(k, { jobDir, log: quiet, renderPart }); return job; };

test('plan leaves state/ alone and writes the job: a long day in parts, with its soundtrack', async () => {
  const { job, jobDir, real, before } = await plannedLong();
  assert.equal(job.kind, 'long');
  assert.equal(job.date, DATE);
  assert.ok(job.parts.length > 1 && job.parts.length <= 6);
  assert.equal(job.parts.at(-1)[1], job.frames);
  assert.equal(job.frames, Math.round(job.seconds * 30));
  assert.deepEqual(filesOf(real), before);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(jobDir, 'job.json'), 'utf8')), job);
  assert.ok(fs.statSync(path.join(jobDir, 'soundtrack.m4a')).size > 0);
  assert.ok(fs.existsSync(path.join(jobDir, 'state', 'history', `${DATE}.json`)));
});

test('plan, frames, close leave the state daily() leaves', async () => withLong('1', async () => {
  const c = await copyOfLong(), other = stateCopy();
  await daily({ ...argsFor(DATE, other), noVideo: true }, quiet);
  await allFrames(c.jobDir, c.job);
  await closeStep({ ...c.args, out: c.out }, { jobDir: c.jobDir, log: quiet, env: {} });
  assert.deepEqual(filesOf(c.real), filesOf(other));
}));

test('the closed video has every frame and the files daily leaves beside it', async () => {
  const c = await copyOfLong();
  await allFrames(c.jobDir, c.job);
  const job = JSON.parse(fs.readFileSync(path.join(c.jobDir, 'job.json'), 'utf8'));
  fs.writeFileSync(path.join(c.jobDir, 'job.json'), JSON.stringify({ ...job, out: c.out }));
  await closeStep(c.args, { jobDir: c.jobDir, log: quiet, env: {} });
  const n = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', c.out], { encoding: 'utf8' });
  assert.equal(parseInt(n, 10), job.frames);
  const side = JSON.parse(fs.readFileSync(c.out.replace(/\.mp4$/, '.json'), 'utf8'));
  assert.equal(side.long, true);
  assert.equal(side.seconds, job.seconds);
  assert.ok(side.script.length && side.captions.length && side.stats.cues.length);
  assert.ok(fs.existsSync(c.out.replace(/\.mp4$/, '.publish.json')));
});

test('a missing part stops the close: state/ untouched, nothing published', async () => {
  const c = await copyOfLong(), before = filesOf(c.real), yt = youtube();
  await allFrames(c.jobDir, c.job);
  fs.rmSync(path.join(c.jobDir, 'part_1.mp4'));
  await assert.rejects(closeStep({ ...c.args, out: c.out }, { jobDir: c.jobDir, log: quiet, env: KEYS, fetchImpl: yt.fetchImpl }), /missing part.*1/);
  assert.deepEqual(filesOf(c.real), before);
  assert.equal(yt.calls.length, 0);
  assert.ok(!fs.existsSync(c.out));
});

test('a part with frames short stops the close too', async () => {
  const c = await copyOfLong(), before = filesOf(c.real);
  await allFrames(c.jobDir, c.job);
  const [from, to] = c.job.parts[0];
  await renderPart(null, [from, to - 5], path.join(c.jobDir, 'part_0.mp4'));
  await assert.rejects(closeStep({ ...c.args, out: c.out }, { jobDir: c.jobDir, log: quiet, env: {} }), /frames/);
  assert.deepEqual(filesOf(c.real), before);
});

test('close run twice uploads once', async () => {
  const c = await copyOfLong(), yt = youtube();
  await allFrames(c.jobDir, c.job);
  const run = () => closeStep({ ...c.args, out: c.out }, { jobDir: c.jobDir, log: quiet, env: KEYS, fetchImpl: yt.fetchImpl });
  await run();
  await run();
  assert.equal(yt.calls.filter((u) => u.includes('uploadType')).length, 1);
  assert.equal(JSON.parse(fs.readFileSync(path.join(c.real, 'published.json'), 'utf8'))[`${DATE}_en`].youtube, 'vid123');
});

test('--trial publishes nothing and commits nothing', async () => {
  for (const where of ['plan', 'close']) {
    const c = await copyOfLong(), before = filesOf(c.real), yt = youtube();
    await allFrames(c.jobDir, c.job);
    // the mark is in the job when the plan was a trial: a close without the flag still keeps still
    if (where === 'plan') fs.writeFileSync(path.join(c.jobDir, 'job.json'), JSON.stringify({ ...c.job, trial: true }));
    await closeStep({ ...c.args, out: c.out, ...(where === 'close' ? { trial: true } : {}) }, { jobDir: c.jobDir, log: quiet, env: KEYS, fetchImpl: yt.fetchImpl });
    assert.deepEqual(filesOf(c.real), before, where);
    assert.equal(yt.calls.length, 0, where);
    assert.ok(fs.existsSync(c.out), 'the video is there to be seen');
  }
});

test('job.json holds no comment text and no key', async () => {
  const before = { ...process.env };
  Object.assign(process.env, { YOUTUBE_API_KEY: 'sentinel-api-key-0001', TEST_SECRET: 'sentinel-secret-0002', TEST_TOKEN: 'sentinel-token-0003' });
  try {
    const real = stateCopy(), jobDir = path.join(tmp(), 'job');
    await withLong('1', () => planStep(argsFor(DATE, real), { jobDir, log: quiet, open: fakePages().open }));
    const text = fs.readFileSync(path.join(jobDir, 'job.json'), 'utf8') + Object.values(filesOf(path.join(jobDir, 'state'))).join('');
    for (const word of ['zebra quartz', 'mango trumpet']) assert.ok(!text.includes(word), word);
    for (const [name, value] of Object.entries(process.env)) {
      if (/KEY|SECRET|TOKEN/i.test(name) && value.length >= 8) assert.ok(!text.includes(value), name);
    }
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in before)) delete process.env[k];
    Object.assign(process.env, before);
  }
});

test('a time-lapse day and a 30 s day are kind "whole": made in the close step, as now', async () => withLong('0', async () => {
  for (const timelapse of [false, true]) {
    const real = stateCopy(), jobDir = path.join(tmp(), 'job'), out = path.join(tmp(), 'v.mp4');
    if (timelapse) { // the day before the next 30th day
      const last = fs.readdirSync(path.join(real, 'history')).filter((f) => f < `${DATE}.json`).sort().at(-1), file = path.join(real, 'history', last);
      const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
      saved.state.day = 89;
      fs.writeFileSync(file, JSON.stringify(saved));
    }
    const before = filesOf(real), made = [];
    const job = await planStep(argsFor(DATE, real, out), { jobDir, log: quiet, open: () => assert.fail('no page in the plan') });
    assert.equal(job.kind, 'whole');
    assert.ok(!job.parts);
    assert.equal(!!job.data.diff.timelapse, timelapse);
    await framesStep(0, { jobDir, log: quiet, renderPart: () => assert.fail('no parts') });
    const produce = async (state, diff, o) => { made.push(['day', state.day, o.out]); assert.ok(state.villagers.length); fs.writeFileSync(o.out, 'video'); };
    const lapse = async (o) => { made.push(['timelapse', o.to, o.out]); assert.ok(fs.existsSync(path.join(o.stateDir, 'history', `${DATE}.json`))); fs.writeFileSync(o.out, 'video'); };
    assert.deepEqual(filesOf(real), before);
    await closeStep({ stateDir: real }, { jobDir, log: quiet, env: {}, produce, timelapse: lapse });
    assert.deepEqual(made, [timelapse ? ['timelapse', DATE, out] : ['day', job.data.state.day, out]]);
    assert.ok(fs.existsSync(path.join(real, 'history', `${DATE}.json`)));
  }
}));

test('a video that cannot be made leaves state/ as it was', async () => withLong('0', async () => {
  const real = stateCopy(), jobDir = path.join(tmp(), 'job'), before = filesOf(real);
  await planStep(argsFor(DATE, real, path.join(tmp(), 'v.mp4')), { jobDir, log: quiet });
  await assert.rejects(closeStep({ stateDir: real }, { jobDir, log: quiet, env: {}, produce: async () => { throw new Error('no ffmpeg'); } }), /no ffmpeg/);
  assert.deepEqual(filesOf(real), before);
}));

test('a how-it-works day goes through the same steps, and daily() leaves the same state', async () => {
  const real = stateCopy(), other = stateCopy(), jobDir = path.join(tmp(), 'job'), out = path.join(tmp(), 'v.mp4'), yt = youtube();
  for (const d of [real, other]) fs.writeFileSync(path.join(d, 'howto.json'), JSON.stringify({ shown: [{ id: 'moat', date: DATE }] }));
  const open = async () => ({ browser: { close: async () => {} }, errors: [], stats: { cues: [] } });
  const job = await planStep({ date: DATE, stateDir: real, out, tts: 'none' }, { jobDir, log: quiet, open });
  assert.equal(job.kind, 'howto');
  assert.ok(job.parts.length > 1);
  await allFrames(jobDir, job);
  await closeStep({ stateDir: real }, { jobDir, log: quiet, env: KEYS, fetchImpl: yt.fetchImpl });
  await daily({ date: DATE, stateDir: other, noVideo: true }, quiet);
  const [a, b] = [filesOf(real), filesOf(other)];
  assert.ok(JSON.parse(a['published.json'])[`${DATE}_en`].youtube);
  delete a['published.json']; delete b['published.json'];
  assert.deepEqual(a, b);
  const side = JSON.parse(fs.readFileSync(out.replace(/\.mp4$/, '.json'), 'utf8'));
  assert.equal(side.howto, 'moat');
});

/** The jobs of the workflow, each its own text. */
function jobsOf(yml) {
  const body = yml.slice(yml.indexOf('\njobs:\n'));
  const marks = [...body.matchAll(/^  ([a-z_]+):$/gm)];
  return Object.fromEntries(marks.map((m, i) => [m[1], body.slice(m.index, marks[i + 1]?.index)]));
}

test('the workflow: the upload keys only where they are needed, six parts, nothing expanded inside a script', () => {
  const yml = fs.readFileSync('.github/workflows/daily.yml', 'utf8').replace(/\r\n/g, '\n').replace(/^\s*#.*\n/gm, '');
  const jobs = jobsOf(yml);
  assert.deepEqual(Object.keys(jobs), ['check', 'plan', 'frames', 'close']);
  for (const [name, text] of Object.entries(jobs)) if (!['plan', 'close'].includes(name)) assert.ok(!text.includes('YT_OAUTH'), name);
  for (const line of jobs.plan.split('\n').filter((l) => l.includes('secrets.YT_OAUTH'))) assert.match(line, /vars\.COUNT_MODE == 'exact' &&/);
  for (const line of jobs.close.split('\n').filter((l) => /secrets\.|PUBLISH_TARGETS:/.test(l) && !/ELEVENLABS/.test(l))) assert.match(line, /inputs\.trial != 'true' &&/);
  assert.ok(!/secrets\.|GITHUB_TOKEN|github\.token/.test(jobs.frames));
  assert.ok(!/setup-python|setup:tts/.test(jobs.frames), 'no voices for the frames');
  assert.match(jobs.frames, /part: \[0, 1, 2, 3, 4, 5\]/);
  assert.match(jobs.frames, /fail-fast: false/);
  assert.match(jobs.frames, /step\.js frames "\$PART".*\|\| node scripts\/step\.js frames "\$PART"/);
  assert.match(jobs.close, /contents: write/);
  assert.equal(yml.match(/contents: write/g).length, 1);
  assert.match(jobs.close, /if: github\.event\.inputs\.trial != 'true'\n/); // (the commit)
  // the review of 2026-12-30: a trial can be of a 30 s day too, the one made whole in `close`
  assert.match(jobs.plan, /LONG: \$\{\{ github\.event\.inputs\.trial == 'true' && \(github\.event\.inputs\.trial_day == '30 s' && '0' \|\| '1'\) \|\| '' \}\}/);
  // ...every job works on the commit `check` saw, not on the one of when the run was queued
  assert.match(jobs.check, /sha: \$\{\{ steps\.done\.outputs\.sha \}\}/);
  for (const name of ['plan', 'frames', 'close']) {
    assert.match(jobs[name], /actions\/checkout@v7\n +with:\n +ref: \$\{\{ needs\.check\.outputs\.sha \}\}/, name);
    assert.match(jobs[name], /needs: (check|\[check, )/, name);
  }
  // ...and the record of the uploads is the branch's: read just before the upload, written right after it, before the state
  const at = ['ledger.js pull', 'step.js close', 'ledger.js push', 'git add state/'].map((s) => jobs.close.indexOf(s));
  assert.ok(at.every((x, i) => x > 0 && (i === 0 || x > at[i - 1])), String(at));
  assert.match(yml, /group: daily-kingdom-\$\{\{ github\.ref_name \}\}/);
  assert.match(yml, /cron: '17 3 \* \* \*'/);
  // every run: script, one line or a block
  const scripts = [...yml.matchAll(/^( +)(?:- )?run: (\|\n(?:\1 .*\n|\n)+|.*\n)/gm)].map((m) => m[2]);
  assert.ok(scripts.length > 8);
  for (const s of scripts) assert.ok(!s.includes('${{'), s);
});
