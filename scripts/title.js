// Owner 2026-12-02: give a villager a trade title by hand ("Potato Merchant"), shown on their name tag in place of the job
// while they keep the job they have now (src/sim/requests.js giveTitle, tagSub). Never from a comment; never a royal, noble
// or earned title. Writes kingdom.json and the latest history file (the next run starts from it); commit and push state/.
//   node scripts/title.js "<name>" "<Title>"     node scripts/title.js "<name>" --remove     node scripts/title.js --list
import fs from 'node:fs';
import path from 'node:path';
import { noRun } from './no-run.js';
import { giveTitle } from '../src/sim/requests.js';

const STATE = 'state';
const args = process.argv.slice(2);
const read = (f) => { const raw = fs.readFileSync(f, 'utf8'); return { raw, json: JSON.parse(raw) }; };
// keep each file's own layout: kingdom.json indented by one space, the history files on one line
const write = (f, raw, json) => fs.writeFileSync(f, JSON.stringify(json, null, raw.startsWith('{\n') ? 1 : 0) + (raw.endsWith('\n') ? '\n' : ''));

const kFile = path.join(STATE, 'kingdom.json');
const k = read(kFile);
const s = k.json;
const hFile = path.join(STATE, 'history', `${s.date}.json`);
const h = fs.existsSync(hFile) ? read(hFile) : null;
if (h && h.json.state.day !== s.day) throw new Error(`${hFile} is day ${h.json.state.day}, kingdom.json day ${s.day}`);

if (args[0] === '--list') {
  const titled = Object.entries(s.names || {}).filter(([, n]) => n.title).map(([id, n]) => `#${id} ${n.name}: ${n.title} (while ${n.titleJob})`);
  console.log(titled.length ? titled.join('\n') : 'no titles');
  process.exit(0);
}
const [name, title] = args;
if (!name || !title) { console.error('usage: node scripts/title.js "<name>" "<Title>" | "<name>" --remove | --list'); process.exit(1); }
const matches = Object.entries(s.names || {}).filter(([, n]) => n.name?.toLowerCase() === name.toLowerCase());
if (matches.length !== 1) { console.error(matches.length ? `"${name}" names ${matches.length} villagers` : `no villager named "${name}"`); process.exit(1); }
await noRun();
const id = matches[0][0];

for (const [file, f, st] of [[kFile, k, s], ...(h ? [[hFile, h, h.json.state]] : [])]) {
  if (title === '--remove') { delete st.names[id].title; delete st.names[id].titleJob; }
  else giveTitle(st, id, title);
  write(file, f.raw, f.json);
}
const n = s.names[id];
console.log(title === '--remove' ? `#${id} ${n.name}: title removed.` : `#${id} ${n.name} (${n.job}) is now "${n.title}". Commit and push state/.`);
