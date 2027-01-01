// 2027-01-02, the audit of the repository: a count typed wrongly, a hand fix during a run, a run green without its video.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseArgs, daily } from '../src/pipeline.js';
import { runOn } from '../scripts/no-run.js';

// (on Windows Git's own: the `bash` of the PATH may be WSL's)
const BASH = process.platform === 'win32' ? path.join(execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim(), '../../../bin/bash.exe') : 'bash';
const quiet = { log() {}, error() {} };
const yml = fs.readFileSync('.github/workflows/daily.yml', 'utf8').replace(/\r/g, '');

test('--subs takes whole numbers, with or without the thousands apart, and nothing else', () => {
  for (const s of ['3300', '3.300', '3,300', '3 300', "3'300", ' 3300 ']) assert.equal(parseArgs(['--subs', s]).subs, 3300, s);
  assert.equal(parseArgs(['--subs', '1.234.567']).subs, 1234567);
  assert.equal(parseArgs(['--subs', '80']).subs, 80);
  for (const s of ['3.3', '3,30', '3.3000', '3.3k', '-5', 'abc', '', '33..300']) assert.throws(() => parseArgs(['--subs', s]), /--subs/, s);
  assert.throws(() => parseArgs(['--subs']), /--subs/);
});

test('a day asked for with a count far below the last one stops, and nothing is saved', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'subs-')), opts = { stateDir: dir, tts: 'none', noVideo: true, names: ['Ada'] };
  await daily({ ...opts, subs: 100, date: '2026-11-01' }, quiet);
  const saved = fs.readFileSync(path.join(dir, 'kingdom.json'), 'utf8');
  await assert.rejects(daily({ ...opts, subs: 79, date: '2026-11-02' }, quiet), /79/);
  assert.equal(fs.readFileSync(path.join(dir, 'kingdom.json'), 'utf8'), saved);
  await daily({ ...opts, subs: 79, date: '2026-11-02', dryRun: true }, quiet); // (a trial of the numbers, never saved)
  await daily({ ...opts, subs: 80, date: '2026-11-02' }, quiet);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'kingdom.json'), 'utf8')).subscriberCount, 80);
});

test('a hand fix waits for the run that is on; with no answer from GitHub it only warns', async () => {
  const says = (...runs) => async () => ({ ok: true, json: async () => ({ workflow_runs: runs.map((status) => ({ status })) }) });
  assert.equal(await runOn(says('completed', 'completed')), false);
  for (const s of ['in_progress', 'queued', 'waiting']) assert.equal(await runOn(says('completed', s)), true, s);
  assert.equal(await runOn(async () => ({ ok: false, status: 403 })), null);
  assert.equal(await runOn(async () => { throw new Error('offline'); }), null);
  for (const f of ['pardon', 'title', 'ennoble']) assert.match(fs.readFileSync(`scripts/${f}.js`, 'utf8'), /await noRun\(\)/, f);
});

test('the state of the day goes on the branch even when the same lines changed there during the run', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'commit-')), branch = 'main';
  const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'core.autocrlf=false', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const hub = path.join(root, 'hub.git'), owner = path.join(root, 'owner'), job = path.join(root, 'job');
  const put = (dir, o) => fs.writeFileSync(path.join(dir, 'state', 'kingdom.json'), JSON.stringify(o, null, 1) + '\n');
  git(root, 'init', '-q', '--bare', '-b', branch, hub);
  git(root, 'clone', '-q', hub, owner); git(owner, 'checkout', '-q', '-B', branch);
  fs.mkdirSync(path.join(owner, 'state')); put(owner, { day: 76, gold: 1, title: 'a' });
  git(owner, 'add', '.'); git(owner, 'commit', '-qm', 'day 76'); git(owner, 'push', '-q', 'origin', branch);
  git(root, 'clone', '-q', hub, job); git(job, 'config', 'core.autocrlf', 'false');
  put(owner, { day: 76, gold: 1, title: 'b' }); git(owner, 'commit', '-qam', 'a hand fix'); git(owner, 'push', '-q', 'origin', branch);
  put(job, { day: 77, gold: 5, title: 'a c' });
  // the step of the workflow itself
  const step = yml.split('- name: Commit state and history\n')[1].split('run: |\n')[1].split(/\n\n {6}- /)[0].replace(/^ {10}/gm, '').replace(/Kingdom day \$\(.*\)"/, 'Kingdom day 77"');
  execFileSync(BASH, ['-e', '-c', step], { cwd: job, env: { ...process.env, GITHUB_REF_NAME: branch, DAY: '2027-01-02' }, stdio: 'pipe' });
  assert.deepEqual(JSON.parse(git(hub, 'show', `${branch}:state/kingdom.json`)), { day: 77, gold: 5, title: 'a c' });
});

test('the run ends red when the video of the day is not up: the last step of the workflow', () => {
  const last = yml.trimEnd().split(/\n {6}- /).pop();
  assert.match(last, /PUBLISH_TARGETS/);
  const step = last.split('run: |\n')[1].replace(/^ {10}/gm, ''), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'last-'));
  for (const d of ['scripts', 'state', '.cache/job']) fs.mkdirSync(path.join(dir, d), { recursive: true });
  fs.copyFileSync('scripts/day-done.js', path.join(dir, 'scripts', 'day-done.js')); fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  fs.writeFileSync(path.join(dir, '.cache', 'job', 'job.json'), JSON.stringify({ date: '2027-01-02' }));
  const run = () => { try { execFileSync(BASH, ['-e', '-c', step], { cwd: dir, env: { ...process.env, DAY: '2027-01-02' }, stdio: 'pipe' }); return 0; } catch (e) { return e.status; } };
  assert.equal(run(), 1);
  fs.writeFileSync(path.join(dir, 'state', 'published.json'), JSON.stringify({ '2027-01-02_en': { youtube: 'x' } }));
  assert.equal(run(), 0);
});
