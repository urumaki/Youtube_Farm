#!/usr/bin/env node
// Upload one of the King's own Shorts (SPECIALS in src/sim/howto.js) beside the day's video, only on the owner's word:
// node scripts/publish-special.js kingtalk [output/howto/kingtalk.mp4] [--at HH:MM] [--dry-run]
// Public right away, or scheduled for today's HH:MM UTC with --at. Its entry in state/published.json is its id, so it never goes up
// twice and the day's own entry stays as it is; the kingdom does not change. --dry-run prints the title and description only.
import fs from 'node:fs';
import path from 'node:path';
import { loadEnv } from './env.js';
import { SPECIALS } from '../src/sim/howto.js';
import { STATE_DIR } from '../src/sim/state.js';
import { metadata, publish } from '../src/publish/index.js';
import { publishAtFor } from '../src/publish/youtube.js';

loadEnv();
const args = process.argv.slice(2);
const ep = SPECIALS.find((e) => e.id === args[0]);
const at = args.includes('--at') ? args[args.indexOf('--at') + 1] : '';
const video = args.find((a) => a.endsWith('.mp4')) || path.join('output', 'howto', `${args[0]}.mp4`);
if (!ep || !fs.existsSync(video)) throw new Error(`usage: node scripts/publish-special.js ${SPECIALS.map((e) => e.id).join('|')} [video.mp4] [--at HH:MM]`);
if (args.includes('--at') && !publishAtFor(at)) throw new Error('--at takes HH:MM (UTC), at least 15 minutes from now');
const state = JSON.parse(fs.readFileSync(path.join(STATE_DIR, 'kingdom.json'), 'utf8')), diff = { howto: ep };
if (args.includes('--dry-run')) console.log(JSON.stringify({ video, at: publishAtFor(at) || 'now', ...metadata({ state, diff }) }, null, 1));
else {
  const r = await publish({ video, state, diff, key: ep.id, env: { ...process.env, PUBLISH_TARGETS: 'youtube', YT_PUBLISH_AT: at } });
  if (!r.youtube) process.exitCode = 1;
}
