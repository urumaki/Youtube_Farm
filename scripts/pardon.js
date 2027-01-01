// Owner 2026-12-14: each time the parser is fixed for jobs it changed wrongly, the story of it: the King's informant had
// lied about those villagers; found out, he runs off, and the King pardons them and gives each 100 gold.
//   node scripts/pardon.js "<name>" ["<name>" ...] [--day N] [--list]
// Queues the villagers in `state.pardon` (kingdom.json and the latest history file, which the next run starts from): on day
// N (default: the next run's day), or the first day after it that no owner story, urgent step, calendar event, new goal,
// Noble or news takes, the video shows the throne room (src/sim/stories.js `pardon`, stories/pardon.js) and each one's
// commenter gets the gold that day. Commit and push state/ afterwards. --list shows the queue.
import fs from 'node:fs';
import path from 'node:path';
import { noRun } from './no-run.js';

const STATE = 'state';
const args = process.argv.slice(2);
const flag = (k) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const day = flag('--day');
const list = args.includes('--list');
const names = args.filter((a) => a !== '--list').map((a) => a.trim()).filter(Boolean);

const read = (f) => { const raw = fs.readFileSync(f, 'utf8'); return { raw, json: JSON.parse(raw) }; };
// keep each file's own layout: kingdom.json indented by one space, the history files on one line
const write = (f, raw, json) => fs.writeFileSync(f, JSON.stringify(json, null, raw.startsWith('{\n') ? 1 : 0) + (raw.endsWith('\n') ? '\n' : ''));

const kFile = path.join(STATE, 'kingdom.json');
const k = read(kFile);
const s = k.json;
const hFile = path.join(STATE, 'history', `${s.date}.json`);
const h = fs.existsSync(hFile) ? read(hFile) : null;
if (h && h.json.state.day !== s.day) throw new Error(`${hFile} is day ${h.json.state.day}, kingdom.json day ${s.day}`);

const who = (id) => `#${id} ${s.names[id]?.name}`;
if (list) {
  console.log('Queued:', (s.pardon || []).map((e) => `day ${e.day}: ${e.ids.map(who).join(', ')}`).join('; ') || 'none');
  process.exit(0);
}
if (!names.length) { console.error('usage: node scripts/pardon.js "<name>" ["<name>" ...] [--day N] [--list]'); process.exit(1); }

const ids = [];
for (const name of names) {
  const matches = Object.entries(s.names || {}).filter(([, n]) => n.name?.toLowerCase() === name.toLowerCase());
  if (matches.length !== 1) {
    const near = Object.values(s.names || {}).map((n) => n.name).filter((n) => n && n.toLowerCase().includes(name.toLowerCase())).slice(0, 10);
    console.error(matches.length ? `"${name}" names ${matches.length} villagers` : `no villager named "${name}"${near.length ? ` (did you mean: ${near.join(', ')})` : ''}`);
    process.exit(1);
  }
  ids.push(Number(matches[0][0]));
}
await noRun();
const entry = { day: day !== undefined ? Number(day) : s.day + 1, ids: [...new Set(ids)] };
if (!Number.isInteger(entry.day) || entry.day <= s.day) { console.error(`--day must be after the last saved day (${s.day})`); process.exit(1); }

for (const [file, f, st] of [[kFile, k, s], ...(h ? [[hFile, h, h.json.state]] : [])]) {
  st.pardon = [...(st.pardon || []), entry];
  write(file, f.raw, f.json);
}
console.log(`${entry.ids.map(who).join(', ')}: pardoned by the King on day ${entry.day} (100 gold each). Commit and push state/.`);
