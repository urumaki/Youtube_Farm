#!/usr/bin/env node
// Owner 2026-12-02: GitHub starts the scheduled run hours late, so the owner starts it by hand and the late scheduled
// run then made the same day again (2026-12-01: uploaded at 19:42, simulated again at 20:59 over the published state).
// The daily workflow runs this first: a day whose video is already uploaded (state/published.json) is not made again.
// A day simulated but not uploaded is made again (a retry). A day listed in state/skip-days.json gets no video at all (owner
// 2026-12-30): the kingdom stands still, and the next day starts from the last one saved. Only node built-ins: it runs before `npm ci`.
//   node scripts/day-done.js [YYYY-MM-DD] [stateDir]   prints "done=true" or "done=false" (for $GITHUB_OUTPUT)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** True when the day's video is already uploaded (the ledger key `${date}_en` has a youtube id), or the owner wants none that day. */
export function dayDone(date, stateDir = 'state') {
  const read = (file) => { try { return JSON.parse(fs.readFileSync(path.join(stateDir, file), 'utf8')); } catch { return null; } };
  const skip = read('skip-days.json');
  return !!read('published.json')?.[`${date}_en`]?.youtube || (Array.isArray(skip) && skip.includes(date));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const date = process.argv[2] || new Date().toISOString().slice(0, 10);
  console.log(`done=${dayDone(date, process.argv[3] || 'state')}`);
}
