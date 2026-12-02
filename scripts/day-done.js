#!/usr/bin/env node
// Owner 2026-12-02: GitHub starts the scheduled run hours late, so the owner starts it by hand and the late scheduled
// run then made the same day again (2026-12-01: uploaded at 19:42, simulated again at 20:59 over the published state).
// The daily workflow runs this first: a day whose video is already uploaded (state/published.json) is not made again.
// A day simulated but not uploaded is made again (a retry). Only node built-ins: it runs before `npm ci`.
//   node scripts/day-done.js [YYYY-MM-DD] [stateDir]   prints "done=true" or "done=false" (for $GITHUB_OUTPUT)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** True when the day's video is already uploaded (the ledger key `${date}_en` has a youtube id). */
export function dayDone(date, stateDir = 'state') {
  try {
    const ledger = JSON.parse(fs.readFileSync(path.join(stateDir, 'published.json'), 'utf8'));
    return !!ledger[`${date}_en`]?.youtube;
  } catch {
    return false;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const date = process.argv[2] || new Date().toISOString().slice(0, 10);
  console.log(`done=${dayDone(date, process.argv[3] || 'state')}`);
}
