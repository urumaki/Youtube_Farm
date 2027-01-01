#!/usr/bin/env node
// The record of the uploads (state/published.json) on GitHub, read from and written to the branch as it is now. A job started again
// ("Re-run failed jobs") has the files of its first start: with those alone, a video uploaded just before the job failed would go up twice.
//   node scripts/ledger.js pull    before the upload: the branch's record in the working folder
//   node scripts/ledger.js push    after it: the new entries alone, committed and pushed before anything else can fail
// The branch is GITHUB_REF_NAME. Only node built-ins.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const FILE = 'state/published.json';
const BOT = { name: 'subscriber-kingdom-bot', email: '41898282+github-actions[bot]@users.noreply.github.com' };
const gitIn = (cwd) => (args, { env = {}, input } = {}) => execFileSync('git', args, { cwd, input, encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['pipe', 'pipe', 'pipe'] }).trim();
// (no --depth: a shallow tip would have no common commit with ours, and the state could not be rebased on it)
const tipOf = (git, branch) => { git(['fetch', '--no-tags', 'origin', `refs/heads/${branch}`]); return git(['rev-parse', 'FETCH_HEAD']); };
const recordAt = (git, commit) => { try { return JSON.parse(git(['show', `${commit}:${FILE}`])); } catch { return {}; } };
const text = (ledger) => JSON.stringify(ledger, null, 1) + '\n';

/** The branch's record, in the working folder. */
export function pullLedger({ cwd = '.', branch }) {
  const git = gitIn(cwd), ledger = recordAt(git, tipOf(git, branch));
  fs.writeFileSync(path.join(cwd, FILE), text(ledger));
  return ledger;
}

/** The entries the branch does not have, on the branch as one commit of that file alone; true when they are there. The file is then as in
 *  HEAD again, so that the commit of the day does not touch it. */
export function pushLedger({ cwd = '.', branch, tries = 4 }) {
  const git = gitIn(cwd), ours = JSON.parse(fs.readFileSync(path.join(cwd, FILE), 'utf8'));
  const index = path.resolve(cwd, git(['rev-parse', '--git-dir']), 'ledger-index');
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const tip = tipOf(git, branch), theirs = recordAt(git, tip), added = Object.keys(ours).filter((k) => !theirs[k]);
      if (added.length) {
        const env = { GIT_INDEX_FILE: index, GIT_AUTHOR_NAME: BOT.name, GIT_AUTHOR_EMAIL: BOT.email, GIT_COMMITTER_NAME: BOT.name, GIT_COMMITTER_EMAIL: BOT.email };
        const blob = git(['hash-object', '-w', '--stdin'], { input: text({ ...theirs, ...Object.fromEntries(added.map((k) => [k, ours[k]])) }) });
        git(['read-tree', tip], { env });
        git(['update-index', '--add', '--cacheinfo', `100644,${blob},${FILE}`], { env });
        const commit = git(['commit-tree', git(['write-tree'], { env }), '-p', tip, '-m', `Uploaded: ${added.join(', ')}`], { env });
        git(['push', 'origin', `${commit}:refs/heads/${branch}`]); // (refused if the branch moved meanwhile: once more, on the new tip)
      }
      git(['checkout', 'HEAD', '--', FILE]);
      return true;
    } catch (e) {
      last = e;
    } finally {
      fs.rmSync(index, { force: true });
    }
  }
  console.error(`[ledger] not pushed, it goes with the state: ${last.stderr || last.message}`);
  return false;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const branch = process.env.GITHUB_REF_NAME, what = process.argv[2];
  if (!branch || !['pull', 'push'].includes(what)) { console.error('usage: GITHUB_REF_NAME=<branch> node scripts/ledger.js pull | push'); process.exit(1); }
  if (what === 'pull') console.log(`[ledger] ${Object.keys(pullLedger({ branch })).length} uploads on ${branch}`);
  else if (pushLedger({ branch })) console.log(`[ledger] recorded on ${branch}`);
}
