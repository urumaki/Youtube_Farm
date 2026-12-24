// Population thresholds that unlock jobs and buildings.
// `unique` jobs go to the villagers who arrive exactly at the threshold (in order);
// `pool` jobs can be drawn by any later villager, weighted.
import { hash } from './prng.js';

// Jobs folded into another (owner 2026-10-22: the same work under two names). The tiers keep their old
// weights, so every other villager keeps their job; jobFor, the saves (migrate) and the comments map these.
// Owner 2026-10-23: the mayor and the reeve collect the taxes, the weaver is a tailor, the chronicler a scholar,
// the admiral a sailor. Owner 2026-11-01: the sailor is a job of its own again, by request (the Harbor stands); the sailors
// the Harbor tier draws (and its admiral) stay fishermen (DRAWN), so no villager changes job.
export const MERGED = {
  warrior: 'guard', toolsmith: 'blacksmith', weirdo: 'jester',
  mayor: 'taxcollector', reeve: 'taxcollector', weaver: 'tailor', chronicler: 'scholar', admiral: 'sailor',
};
export const mergedJob = (job) => MERGED[job] || job;
const DRAWN = { sailor: 'fisherman', admiral: 'fisherman' };
// an earned job (a Knight, a Cavalier) is never drawn: the villager is a guard
const drawnJob = (job) => { const j = DRAWN[job] || mergedJob(job); return JOBS[j]?.earned ? 'guard' : j; };

export const JOBS = {
  peasant: { label: 'Peasant', color: '#8a7a5c' },
  farmer: { label: 'Farmer', color: '#6f8f3a' },
  woodcutter: { label: 'Woodcutter', color: '#7a4f2a' },
  fisherman: { label: 'Fisherman', color: '#3f6f8f' },
  blacksmith: { label: 'Blacksmith', color: '#3b3b3f' },
  baker: { label: 'Baker', color: '#d9b77a' },
  guard: { label: 'Guard', color: '#7a1f2b' },
  stonemason: { label: 'Stonemason', color: '#9a9488' },
  merchant: { label: 'Merchant', color: '#2f5aa0' },
  innkeeper: { label: 'Innkeeper', color: '#a0522d' },
  priest: { label: 'Priest', color: '#e8e2d0' },
  miller: { label: 'Miller', color: '#c9c1a8' },
  carpenter: { label: 'Carpenter', color: '#9c6b3c' },
  reeve: { label: 'Reeve', color: '#4b3a6b' },
  // owner 2026-11-01, by request only: works the ships at the Harbor (before, a fisherman)
  sailor: { label: 'Sailor', color: '#1f4e79', requestOnly: true },
  // earned (owner 2026-10-28): only the winners at the Tournament Ground's games hold these, the joust's a Knight, the chariot
  // race's a Cavalier. Never drawn for a villager, never given on request: both are a guard instead (jobFor, requests.js)
  knight: { label: 'Knight', color: '#b0b7c0', earned: true },
  cavalier: { label: 'Cavalier', color: '#9b6b3a', earned: true },
  bishop: { label: 'Bishop', color: '#f2e9c9' },
  scholar: { label: 'Scholar', color: '#3a5a40' },
  mayor: { label: 'Mayor', color: '#c9a227' },
  weaver: { label: 'Weaver', color: '#b5476b' },
  physician: { label: 'Physician', color: '#4f7c82' },
  apothecary: { label: 'Apothecary', color: '#6b3fa0' },
  bard: { label: 'Bard', color: '#d1603d' },
  // owner 2026-12-24: the tax collector is a Banker ("mi sembra più adeguato"); the id stays, the saved villagers carry it
  taxcollector: { label: 'Banker', color: '#5b2a86' }, // owner 2026-10-22: no noble titles as jobs
  tailor: { label: 'Tailor', color: '#8e3b5e' },
  potter: { label: 'Potter', color: '#a8643c' },
  cobbler: { label: 'Cobbler', color: '#6a4a33' },
  cooper: { label: 'Cooper', color: '#7d5a2f' },
  beekeeper: { label: 'Beekeeper', color: '#d8b13a' },
  bellfounder: { label: 'Bell Founder', color: '#8a6a2a' },
  clockmaker: { label: 'Clockmaker', color: '#2f4f6f' },
  chronicler: { label: 'Chronicler', color: '#55443a' },
  admiral: { label: 'Admiral', color: '#0f3057' },
  crier: { label: 'Town Crier', color: '#c23b22' },
  executioner: { label: 'Executioner', color: '#2a2326' },
  // jobs that only exist because someone asked for them in a comment (see requests.js)
  fletcher: { label: 'Fletcher', color: '#5e7d3a', requestOnly: true },
  weirdo: { label: 'Town Weirdo', color: '#c04fb4', requestOnly: true },
  beggar: { label: 'Beggar', color: '#6d6152', requestOnly: true },
  jester: { label: 'Jester', color: '#e0a21b', requestOnly: true },
  warrior: { label: 'Warrior', color: '#8e2f2a', requestOnly: true },
  toolsmith: { label: 'Toolsmith', color: '#5b5f66', requestOnly: true },
  brewer: { label: 'Brewer', color: '#b07a2a', requestOnly: true },
  apprentice: { label: 'Apprentice', color: '#8c8c6a', requestOnly: true },
  ratcatcher: { label: 'Rat Catcher', color: '#5a5a48', requestOnly: true },
  chimneysweep: { label: 'Chimney Sweep', color: '#2b2b2e', requestOnly: true },
  falconer: { label: 'Falconer', color: '#6b5a2a', requestOnly: true },
  cook: { label: 'Cook', color: '#e6e0d0', requestOnly: true },
  // asked for in the comments of 2026-10-22 (owner 2026-10-23), by request only
  hunter: { label: 'Hunter', color: '#4f5e2e', requestOnly: true },
  butcher: { label: 'Butcher', color: '#8e2f2a', requestOnly: true },
  engineer: { label: 'Engineer', color: '#6d5a3a' }, // unlocked at 2500 (owner 2026-10-23), asked for before that: apprentice
  shepherd: { label: 'Shepherd', color: '#8a7b54', requestOnly: true },
  tanner: { label: 'Tanner', color: '#7a4f2c', requestOnly: true },
  // asked for in the comments up to 2026-10-25 (owner 2026-10-25), by request only
  teacher: { label: 'Teacher', color: '#5a6e8c', requestOnly: true },
  philosopher: { label: 'Philosopher', color: '#9a8f7a', requestOnly: true },
  barber: { label: 'Barber', color: '#b23a3a', requestOnly: true },
  astronomer: { label: 'Astronomer', color: '#2e3a6e', requestOnly: true },
  stablehand: { label: 'Stablehand', color: '#7a6a3a', requestOnly: true },
  adviser: { label: 'Royal Adviser', color: '#4a2e5e', requestOnly: true },
  // asked for in the comments of 2026-10-28 (owner 2026-10-29), by request only
  miner: { label: 'Miner', color: '#5b5650', requestOnly: true },
  // owner 2026-10-30, by request only: keeps the books of the University's library
  librarian: { label: 'Librarian', color: '#4e3b5c', requestOnly: true },
  // owner 2026-11-04: the commenters who ask to be a thief, a bandit, a usurper... sit in the cells of the Dungeon under the
  // castle. Only by request (never drawn, see the 'dungeon' tier), from 3250 on; asked for before that, an apprentice
  prisoner: { label: 'Prisoner', color: '#6b6250' },
  // owner 2026-11-13, by request only: the town's messenger (before, a crier) and the street sweeper (the spy, also of
  // 2026-11-13, removed by the owner 2026-12-04: no villager is a spy and the word asks for nothing)
  messenger: { label: 'Messenger', color: '#2f7a6b', requestOnly: true },
  sweeper: { label: 'Street Sweeper', color: '#8b8a6e', requestOnly: true },
  // owner 2026-12-14, by request (a sellsword, asked for in the comments): a sword for hire who guards the merchants' carts on the
  // road, sharpens his blade and drills at the straw dummy; nobody gets hurt
  mercenary: { label: 'Mercenary', color: '#5c4a3a', requestOnly: true },
  // owner 2026-12-19, by request (an explorer, a pathfinder, a cartographer; asked for from 2027-01-02, src/sim/explore.js): the
  // commenters' miles count 3 when their villager is an Explorer; draws the chart, loads the mule, looks out from a rise
  explorer: { label: 'Explorer', color: '#5b6b3a', requestOnly: true },
  // owner 2026-11-13: the kingdom's one Diplomat, only the commenter who asked for it day after day (`only`: their channel ids)
  diplomat: { label: 'Diplomat', color: '#1f5a5a', requestOnly: true, only: ['UC4EhWDIDSVx1mVTSKQk03gw'] },
  // owner 2026-11-15: the kingdom's one Physicist, only the commenter who asked for it day after day (before, a scholar)
  physicist: { label: 'Physicist', color: '#2f5f6f', requestOnly: true, only: ['UCuixh6sZ-0VEB4pjGfzzMkQ'] },
  // owner 2026-11-14: the court (the 'court' goal at 3,400): the Judge in a scarlet robe, the Bailiff with his mace at the door
  judge: { label: 'Judge', color: '#8c1c24' },
  bailiff: { label: 'Bailiff', color: '#33405a' },
};

export const BUILDINGS = {
  well: { label: 'the Well', days: 0 },
  fields: { label: 'the Fields', days: 0, plural: true },
  sawmill: { label: 'the Sawmill', days: 1 },
  dock: { label: 'the Fishing Dock', days: 1 },
  forge: { label: 'the Forge', days: 1 },
  bakery: { label: 'the Bakery', days: 1 },
  guardposts: { label: 'the Wall Guard', days: 0 },
  quarry: { label: 'the Quarry', days: 1 },
  market: { label: 'the Market Square', days: 2 },
  tavern: { label: 'the Tavern', days: 2 },
  crier_stand: { label: "the Crier's Stand", days: 1 },
  chapel: { label: 'the Chapel', days: 3 },
  windmill: { label: 'the Windmill', days: 2 },
  wall2: { label: 'the Second Wall', days: 7 },
  townhall: { label: 'the Town Hall', days: 5 },
  harbor: { label: 'the Harbor', days: 7 },
  cathedral: { label: 'the Cathedral', days: 21 },
  tournament: { label: 'the Tournament Ground', days: 5 },
  pillory: { label: 'the Pillory', days: 1 },
  tailor_stall: { label: "the Tailor's Stall", days: 1 },
  physician_booth: { label: "the Physician's Booth", days: 1 },
  potter_stall: { label: "the Potter's Stall", days: 1 },
  cobbler_stall: { label: "the Cobbler's Stall", days: 1 },
  cooperage: { label: 'the Cooperage', days: 2 },
  apiary: { label: 'the Beehives', days: 1, plural: true },
  mine: { label: 'the Mine', days: 3 },
  dungeon: { label: 'the Dungeon', days: 2 }, // owner 2026-11-04: cells under the castle, stairs down from its courtyard
  baths: { label: 'the Baths', days: 2, plural: true }, // owner 2026-11-07: steaming pools near the market square
  court: { label: 'the Hall of Justice', days: 4 }, // owner 2026-11-14: the court, near the Town Hall (the commenters asked for one)
  // owner 2026-11-07: begun by the first scholars who solve the King's riddle, on the day they become Engineers (stories.js)
  engineer_workshop: { label: "the Engineers' Workshop", days: 2 },
  bank: { label: 'the Bank', days: 3 }, // owner 2026-10-27: the money changers' bench under a loggia, on the East Ward's square
  bell_foundry: { label: 'the Bell Foundry', days: 3 },
  clock_tower: { label: 'the Clock Tower', days: 10 },
  stone_bridge: { label: 'the Great Bridge', days: 30 },
  fletcher_workshop: { label: "the Fletcher's Workshop", days: 1 },
  // owner 2026-11-25: a place for the trades that worked in their crofts (commissions)
  stables: { label: 'the Stables', days: 2 }, schoolhouse: { label: 'the Schoolhouse', days: 2 },
  observatory: { label: 'the Observatory', days: 3 }, tannery: { label: 'the Tannery', days: 2 },
  // owner 2026-12-08 (the commenters asked for news of the new docks): timber quays and piers east of the Harbor
  new_docks: { label: 'the New Docks', days: 3 },
  counting_house: { label: 'the Counting House', days: 2 }, // owner 2026-10-23: the tax collector's, a queue of taxpayers at its door
  apothecary_shop: { label: "the Apothecary's Shop", days: 2 }, // owner 2026-10-23: a queue of the sick and the lame at its door
  district_east: { label: 'the East Ward', days: 3 },
  charter_stone: { label: 'the Charter Stone', days: 1 },
  district_north: { label: 'the North Ward', days: 3 },
  university: { label: 'the University', days: 14 },
  district_south: { label: 'the South Ward', days: 3 },
  palace: { label: 'the Royal Palace', days: 30 },
  district_far: { label: 'the Far Ward', days: 3 },
  lighthouse: { label: 'the Lighthouse', days: 10 },
  colossus: { label: 'the Colossus of Subscribers', days: 60 },
};

export const TIERS = [
  { id: 'hamlet', at: 1, title: 'Hamlet', unique: ['farmer'], pool: { farmer: 6, peasant: 4 }, buildings: ['well', 'fields'] },
  { id: 'woodfolk', at: 5, title: 'Woodland Village', unique: ['woodcutter', 'fisherman'], pool: { woodcutter: 2, fisherman: 2 }, buildings: ['sawmill', 'dock'] },
  { id: 'crafts', at: 10, title: 'Craft Village', unique: ['blacksmith', 'baker'], pool: { blacksmith: 1, baker: 1.2 }, buildings: ['forge', 'bakery'], goal: 'the Blacksmith arrives' },
  { id: 'guard', at: 25, title: 'Guarded Village', unique: ['guard', 'stonemason'], pool: { guard: 2, stonemason: 1.2 }, buildings: ['guardposts', 'quarry'], goal: 'the Guard takes the walls' },
  { id: 'market', at: 50, title: 'Market Town', unique: ['merchant', 'innkeeper'], pool: { merchant: 1.5 }, buildings: ['market', 'tavern'], goal: 'the Market opens' },
  { id: 'faith', at: 100, title: 'Chapel Town', unique: ['priest', 'miller'], pool: { miller: 0.4 }, buildings: ['chapel', 'windmill'], goal: 'the Chapel bell rings' },
  // small in-between goals (owner, 2026-10-20): a new job and a small structure in the market square,
  // so the wait between two big goals is shorter. Only add tiers above the current population, or
  // existing villagers would change job.
  { id: 'crier', at: 175, title: 'Busy Town', unique: ['crier'], pool: {}, buildings: ['crier_stand'], goal: 'the Town Crier rings the bell' },
  // the reeve is the first tax collector (MERGED), so the Counting House comes with him
  { id: 'walled', at: 250, title: 'Walled Town', unique: ['reeve', 'carpenter'], pool: { carpenter: 1.2, guard: 1 }, buildings: ['wall2', 'townhall', 'counting_house'], goal: 'the Second Wall rises' },
  { id: 'harbor', at: 500, title: 'Harbor Town', unique: ['bishop', 'knight', 'fisherman'], pool: { sailor: 1.5, knight: 0.5 }, buildings: ['harbor', 'cathedral', 'tournament'], goal: 'the Harbor opens' },
  { id: 'justice', at: 750, title: 'Town of Law', unique: ['executioner'], pool: {}, buildings: ['pillory'], goal: 'the Executioner takes up the axe' },
  { id: 'pottery', at: 850, title: 'Town of Potters', unique: ['potter'], pool: { potter: 0.4 }, buildings: ['potter_stall'], goal: 'the Potter sets up the wheel' },
  // the University below the castle with its scholars, and the Noble Quarter round it (owner 2026-10-22, moved from 5000)
  { id: 'charter', at: 1000, title: 'University Town', unique: ['mayor', 'scholar'], pool: { scholar: 0.6, weaver: 1.2 }, buildings: ['university', 'charter_stone', 'district_east'], goal: 'the University opens' },
  // more in-between goals (owner 2026-10-22)
  { id: 'cloth', at: 1250, title: 'Town of Fine Cloth', unique: ['tailor'], pool: { tailor: 0.4 }, buildings: ['tailor_stall'], goal: 'the Tailor opens a stall' },
  { id: 'healers', at: 1500, title: 'Town of Healers', unique: ['physician'], pool: { physician: 0.5 }, buildings: ['physician_booth'], goal: 'the Physician arrives' },
  { id: 'shoes', at: 1750, title: 'Well-Shod Town', unique: ['cobbler'], pool: { cobbler: 0.4 }, buildings: ['cobbler_stall'], goal: 'the Cobbler opens a stall' },
  { id: 'barrels', at: 2000, title: 'Town of Barrels', unique: ['cooper'], pool: { cooper: 0.4 }, buildings: ['cooperage'], goal: 'the Cooper opens the cooperage' },
  // the Engineer took the Weaver's place here (owner 2026-10-23: the Weaver already comes at 1000)
  { id: 'north', at: 2500, title: 'Growing City', unique: ['engineer'], pool: { engineer: 0.2 }, buildings: ['district_north'], goal: 'the North Ward is founded' },
  // owner 2026-10-29: the Mine in the hills outside the walls, west of the Quarry
  { id: 'mine', at: 2750, title: 'Mining Town', unique: ['miner'], pool: { miner: 0.3 }, buildings: ['mine'], goal: 'the Mine opens in the hills' },
  { id: 'honey', at: 3000, title: 'Town of Honey', unique: ['beekeeper'], pool: { beekeeper: 0.3 }, buildings: ['apiary'], goal: 'the first beehives arrive' },
  // owner 2026-11-04: the Dungeon under the castle. The prisoner's weight 0 only unlocks the job for requests (availableJobs):
  // no villager is ever drawn a prisoner, nor does anyone change job
  { id: 'dungeon', at: 3250, title: 'Town of Iron Bars', unique: [], pool: { prisoner: 0 }, buildings: ['dungeon'], goal: 'the Dungeon opens beneath the castle' },
  // owner 2026-11-14: the Hall of Justice, the Judge and the Bailiffs (no villager before 3,400 changes job)
  { id: 'court', at: 3400, title: 'Town of Justice', unique: ['judge'], pool: { judge: 0.1, bailiff: 0.3 }, buildings: ['court'], goal: 'the Hall of Justice opens its doors' },
  { id: 'coin', at: 3500, title: 'Town of Coin', unique: [], pool: {}, buildings: ['bank'], goal: 'the Bank opens its doors' }, // owner 2026-10-27
  // owner 2026-11-07: the Baths, a goal of their own (no new job, so no villager changes job)
  { id: 'baths', at: 3750, title: 'Town of Baths', unique: [], pool: {}, buildings: ['baths'], goal: 'the Baths open their steaming pools' },
  { id: 'bells', at: 4000, title: 'Town of Bells', unique: ['bellfounder'], pool: { bellfounder: 0.2 }, buildings: ['bell_foundry'], goal: 'the Bell Foundry casts its first bell' },
  { id: 'learned', at: 5000, title: 'City of Song', unique: ['apothecary', 'bard'], pool: { apothecary: 0.3, bard: 0.6 }, buildings: ['district_south', 'apothecary_shop'], goal: 'the South Ward is founded' },
  { id: 'clock', at: 7500, title: 'Town of the Clock', unique: ['clockmaker'], pool: { clockmaker: 0.2 }, buildings: ['clock_tower'], goal: 'the Clock Tower strikes the hour' },
  { id: 'royal', at: 10000, title: 'Royal City', unique: ['taxcollector', 'chronicler'], pool: { taxcollector: 0.3, chronicler: 0.2 }, buildings: ['palace', 'district_far', 'stone_bridge'], goal: 'the Royal Palace is commissioned' }, // the Great Bridge too (owner 2026-10-23, was 250,000)
  { id: 'maritime', at: 100000, title: 'Maritime Realm', unique: ['admiral'], pool: { admiral: 0.05 }, buildings: ['lighthouse'], goal: 'the Lighthouse is lit' },
  { id: 'legend', at: 1000000, title: 'Legendary Kingdom', unique: [], pool: {}, buildings: ['colossus'], goal: 'the Colossus is raised' },
];

// Buildings the owner commissions with no goal: begun on the next day the kingdom runs, whatever its size
// (saved with tier 'commission'). No tier changes, so no villager changes job.
export const COMMISSIONS = [
  'fletcher_workshop', // owner 2026-10-23: the bows and arrows of the town (the Fletcher's job is still by request only)
  // owner 2026-11-25: the stablehands' Stables, the teachers' Schoolhouse, the astronomers' Observatory, the tanners' Tannery
  'stables', 'schoolhouse', 'observatory', 'tannery',
  'new_docks', // owner 2026-12-08: begun on 2026-12-10 (COMMISSION_FROM), the day of the news from the kingdom (stories.js `news`)
];
// a commission waits for the date the owner set (the day's date, YYYY-MM-DD)
export const COMMISSION_FROM = { new_docks: '2026-12-10' };

// villager index -> unique job, built once.
const UNIQUE = new Map();
for (const t of TIERS) t.unique.forEach((job, k) => UNIQUE.set(t.at - 1 + k, job));

export function tiersReached(population) {
  return TIERS.filter((t) => population >= t.at);
}

/** Job for villager #index (0-based). Depends only on seed and index. */
export function jobFor(seed, index) {
  if (UNIQUE.has(index)) return drawnJob(UNIQUE.get(index));
  const pool = new Map();
  for (const t of tiersReached(index + 1)) {
    for (const [job, w] of Object.entries(t.pool)) pool.set(job, (pool.get(job) || 0) + w);
  }
  let total = 0;
  for (const w of pool.values()) total += w;
  let r = (hash(seed, 'job', index) / 4294967296) * total;
  for (const [job, w] of pool) {
    r -= w;
    if (r < 0) return drawnJob(job);
  }
  return 'peasant';
}

/** Villagers per newly built house, so the map stays readable at large counts. */
export function houseCapacity(population) {
  if (population < 100) return 1;
  if (population < 500) return 2;
  if (population < 2000) return 4;
  return 8;
}

/** The church the video can go into (owner 2026-10-23): the Cathedral once built, else the Chapel; null before either. */
export function churchScene(state) {
  if (!Object.keys(state.names || {}).length) return null;
  const done = (id) => state.buildings.some((b) => b.id === id && b.status === 'done');
  return done('cathedral') ? 'cathedral' : done('chapel') ? 'chapel' : null;
}

/** The video shows the tavern interior on days with named villagers once the tavern is built. */
export function tavernScene(state) {
  return Object.keys(state.names || {}).length > 0 && state.buildings.some((b) => b.id === 'tavern' && b.status === 'done');
}
