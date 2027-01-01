// The review of the whole branch (2026-12-30): "Re-run failed jobs" checks out the files of the first start, so a video uploaded just
// before the job failed went up a second time. The record of the uploads is read from the branch as it is, and pushed alone at once.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pullLedger, pushLedger } from '../scripts/ledger.js';
import { publish } from '../src/publish/index.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-'));
after(() => fs.rmSync(root, { recursive: true, force: true }));
const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'core.autocrlf=false', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const put = (dir, file, data) => { fs.mkdirSync(path.join(dir, 'state'), { recursive: true }); fs.writeFileSync(path.join(dir, 'state', file), JSON.stringify(data, null, 1) + '\n'); };
const read = (dir, file) => JSON.parse(fs.readFileSync(path.join(dir, 'state', file), 'utf8'));
const branch = 'main', quiet = { log() {}, error() {} };

/** A repository on GitHub with one day published, and a way to check it out as a job does (shallow, at a commit). */
function repository(name) {
  const hub = path.join(root, `${name}.git`), owner = path.join(root, `${name}-owner`);
  git(root, 'init', '-q', '--bare', '-b', branch, hub);
  git(root, 'clone', '-q', hub, owner);
  git(owner, 'checkout', '-q', '-B', branch);
  put(owner, 'published.json', { '2026-12-28_en': { youtube: 'old' } });
  put(owner, 'kingdom.json', { day: 73 });
  git(owner, 'add', '.'); git(owner, 'commit', '-qm', 'day 73'); git(owner, 'push', '-q', 'origin', branch);
  const sha = git(owner, 'rev-parse', 'HEAD');
  let n = 0;
  const job = () => {
    const dir = path.join(root, `${name}-job${n++}`);
    git(root, 'clone', '-q', '--depth', '1', `file://${hub.replace(/\\/g, '/')}`, dir);
    git(dir, 'config', 'core.autocrlf', 'false');
    if (git(dir, 'rev-parse', 'HEAD') !== sha) { git(dir, 'fetch', '-q', '--depth', '1', 'origin', sha); git(dir, 'checkout', '-q', '--detach', sha); }
    return dir;
  };
  const tip = (file) => JSON.parse(git(hub, 'show', `${branch}:state/${file}`));
  return { owner, job, tip, hub };
}

test('a job started again after its upload does not upload twice', async () => {
  const r = repository('again');
  let uploads = 0;
  const fetchImpl = async (url) => {
    if (String(url).includes('token')) return { ok: true, json: async () => ({ access_token: 'AT' }) };
    if (String(url).includes('uploadType')) { uploads++; return { ok: true, headers: { get: () => 'https://upload.test/1' } }; }
    return { ok: true, json: async () => ({ id: 'vid1', status: { privacyStatus: 'public' } }) };
  };
  const env = { PUBLISH_TARGETS: 'youtube', YT_OAUTH_CLIENT_ID: 'a', YT_OAUTH_CLIENT_SECRET: 'b', YT_OAUTH_REFRESH_TOKEN: 'c' };
  const saved = JSON.parse(fs.readFileSync('state/kingdom.json', 'utf8'));
  const { diff } = JSON.parse(fs.readFileSync(`state/history/${saved.date}.json`, 'utf8'));
  for (let start = 0; start < 2; start++) {
    const dir = r.job();
    assert.equal(read(dir, 'published.json')[`${saved.date}_en`], undefined, 'the files of the first start');
    const video = path.join(dir, 'v.mp4');
    fs.writeFileSync(video, 'video');
    pullLedger({ cwd: dir, branch });
    await publish({ video, state: saved, diff, env, stateDir: path.join(dir, 'state'), fetchImpl, log: quiet });
    pushLedger({ cwd: dir, branch }); // and here the job fails
  }
  assert.equal(uploads, 1);
  assert.equal(r.tip('published.json')[`${saved.date}_en`].youtube, 'vid1');
});

test('the record goes alone, beside what the branch got meanwhile, and the day can still be committed on top', () => {
  const r = repository('alone'), dir = r.job();
  pullLedger({ cwd: dir, branch });
  put(r.owner, 'published.json', { '2026-12-28_en': { youtube: 'old' }, qa: { youtube: 'special' } });
  git(r.owner, 'commit', '-qam', 'a Short beside'); git(r.owner, 'push', '-q', 'origin', branch);
  put(dir, 'kingdom.json', { day: 74 });
  put(dir, 'published.json', { ...read(dir, 'published.json'), '2026-12-29_en': { youtube: 'new' } });
  assert.equal(pushLedger({ cwd: dir, branch }), true);
  assert.deepEqual(Object.keys(r.tip('published.json')), ['2026-12-28_en', 'qa', '2026-12-29_en']);
  assert.equal(r.tip('kingdom.json').day, 73, 'the state is not in this commit');
  assert.deepEqual(read(dir, 'kingdom.json'), { day: 74 });
  // what "Commit state and history" does
  git(dir, 'add', 'state/');
  assert.equal(git(dir, 'diff', '--cached', '--name-only'), 'state/kingdom.json');
  git(dir, 'commit', '-qm', 'day 74'); git(dir, 'pull', '-q', '--rebase', 'origin', branch); git(dir, 'push', '-q', 'origin', `HEAD:${branch}`);
  assert.equal(r.tip('kingdom.json').day, 74);
  assert.equal(r.tip('published.json').qa.youtube, 'special');
});

test('a branch that cannot be reached leaves the record in the folder, for the commit of the state', () => {
  const r = repository('gone'), dir = r.job();
  put(dir, 'published.json', { x: { youtube: 'new' } });
  git(dir, 'remote', 'set-url', 'origin', path.join(root, 'nowhere.git'));
  assert.equal(pushLedger({ cwd: dir, branch, tries: 1 }), false);
  assert.deepEqual(read(dir, 'published.json'), { x: { youtube: 'new' } });
});
