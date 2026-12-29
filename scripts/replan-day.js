#!/usr/bin/env node
// Plan a saved day again with today's rules (story event, villagers shown, scenes), keeping its population,
// names and buildings: node scripts/replan-day.js 2026-10-21 [--save]
// Without --save it only prints the new plan. With --save it rewrites state/history/<day>.json (and
// state/kingdom.json when it is the latest day), so `npm run render -- --day <day>` renders the new plan.
// Replacing the video already published for that day is the owner's call.
import fs from 'node:fs';
import path from 'node:path';
import { saveDay, writeAtomic, STATE_DIR } from '../src/sim/state.js';
import { replanDay } from '../src/sim/replan.js';

const date = process.argv[2];
const save = process.argv.includes('--save');
if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new Error('usage: node scripts/replan-day.js YYYY-MM-DD [--save]');
const hist = path.join(STATE_DIR, 'history');
const saved = JSON.parse(fs.readFileSync(path.join(hist, `${date}.json`), 'utf8')).diff;
const before = { story: saved.story?.id ?? null, featured: (saved.featured || []).map((f) => f.name + (f.with ? ` + ${f.with.name}` : '')) };
const { state: s, diff } = replanDay(date, { keepStory: false });
if (diff.housesMoved.length) console.log(`  houses moved off the Second Wall: ${diff.housesMoved.map((m) => m.house).join(', ')}`);
console.log(`[replan] ${date} (+${diff.delta} subscribers)`);
console.log(`  story:    ${before.story} -> ${diff.story ? diff.story.id + (diff.story.step ? ':' + diff.story.step : '') : null}`);
console.log(`  featured: ${before.featured.join(', ')} -> ${diff.featured.map((f) => f.name + (f.with ? ` + ${f.with.name}` : '')).join(', ')}`);
console.log(`  scenes:   ${JSON.stringify(diff.scenes)}`);
if (save) {
  const latest = JSON.parse(fs.readFileSync(path.join(STATE_DIR, 'kingdom.json'), 'utf8')).date === date;
  if (latest) saveDay(s, diff);
  else writeAtomic(path.join(hist, `${date}.json`), JSON.stringify({ diff, state: (({ villagers, ...rest }) => rest)(s) }));
  console.log(`[replan] saved ${latest ? 'state/kingdom.json and ' : ''}state/history/${date}.json`);
}
