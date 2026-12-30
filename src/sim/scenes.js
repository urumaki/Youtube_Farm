// Which scenes the day's video uses, picked by the simulation and saved (diff.scenes), so that the next days
// know what was shown. Owner (2026-10-21): the same scene does not come back within SCENE_GAP days: the
// tavern interior, a guard on the walls, the carpenter at the saw, washing day at the river...
// `state.sceneLog` maps a scene key ('tavern', 'carpenter:saw', 'ambient:pasture') to the last day shown.
import { rand01 } from './prng.js';
import { tavernScene, churchScene } from './tiers.js';
import { featuredPeople, shotCount } from './featured.js';
import { takesOver } from './stories.js';
import { LONG, daySeconds } from './long.js';

export const SCENE_GAP = 3;

// Owner (2026-10-20): a job is not always shown the same way. Each job has a few scenes, one picked per
// villager and day (the first is the job's usual scene; the others are 'job:variant' in work.js): guards
// on the castle walls, sparring in the courtyard or at the straw dummy; farmers hoeing, sowing or reaping...
// The woodcutter's handcart scene is no longer picked (owner 2026-10-21: only the arm with the axe moves).
// Guards up on the walls (owner 2026-10-21, src/render/scene/wallwatch.js): the day watch, the night watch
// and the changing of the guard, on the castle walls ('walls', 'wallnight', 'change') or on the Second Wall
// once it is finished ('wall2', 'wall2night', 'wall2change').
const FIGHTER_SCENES = ['walls', 'sparring', 'dummy'];
export const VARIANTS = {
  guard: [...FIGHTER_SCENES, 'night', 'wallnight', 'change', 'wall2', 'wall2night', 'wall2change'], knight: ['sparring', 'dummy', 'walls'], warrior: ['sparring', 'dummy', 'walls'], cavalier: ['sparring', 'dummy', 'walls'],
  farmer: ['hoe', 'sow', 'scythe', 'fields', 'wheat'], peasant: ['spade', 'sow', 'laundry'], woodcutter: ['chop', 'fell'], stonemason: ['block', 'stack'],
  blacksmith: ['anvil', 'quench', 'bellows'], toolsmith: ['anvil', 'quench', 'bellows'], carpenter: ['bench', 'saw', 'cart'],
  baker: ['oven', 'knead'], fisherman: ['rod', 'net', 'boat'], miller: ['sacks', 'quern'], fletcher: ['fletch', 'shoot'],
  // owner 2026-10-23: innkeepers and brewers serve behind the bar inside the tavern once it stands ('inside')
  innkeeper: ['inside', 'tavern', 'barrel', 'delivery'], brewer: ['inside', 'tavern', 'stir', 'delivery'], beggar: ['wall', 'collapsed', 'hat'],
  // owner 2026-10-23: at their own place once it stands (else their usual scene in the croft), with a queue in front;
  // the crier calls out from the Crier's Stand
  merchant: ['stall', 'cart'], taxcollector: ['counting', 'rounds'], apothecary: ['shop'], crier: ['stand', 'proclaim'],
  // owner 2026-10-25: a second scene for the jobs that had one, the physician at the Physician's Booth, the clergy at work
  executioner: ['chop', 'grind'], priest: ['bless', 'preach', 'shrine'], bishop: ['bless', 'preach', 'shrine'],
  // owner 2026-10-23: the bard plays the flute in the market square or the lute in the tavern, the jester juggles burning
  // torches in the square, the cook and the butcher keep a market stall, the rat catcher works in an alley, the chimney
  // sweep inside a house, the hunter at the edge of a field outside the walls (a boar or a stag), the shepherd at a sheep
  // pen, the engineer in front of a building going up (src/render/scene/work.js, main.js)
  bard: ['square', 'inn'], jester: ['square', 'kids'], butcher: ['stall'], ratcatcher: ['alley'], chimneysweep: ['house'],
  hunter: ['boar', 'stag'], shepherd: ['pen', 'pasture'], falconer: ['meadow'],
  // owner 2026-10-29: a scholar also teaches the other scholars in a classroom of the University once it stands
  scholar: ['desk', 'lecture'],
  // owner 2026-10-30: the librarian shelves books in the University's library once it stands (else at a desk in the croft)
  librarian: ['library'],
  // owner 2026-11-01: the sailor on the Harbor's quay (else in the croft) coils a rope, or hauls in a line at a bollard
  sailor: ['coil', 'haul'],
  // owner 2026-11-04: in the Dungeon under the castle (dungeon.js) a guard comes down the stairs with a torch and walks past
  // the cells ('dungeon', among the guard's scenes above), the torch lighting a prisoner in his cell ('cell')
  prisoner: ['cell'],
  // owner 2026-11-08, a second scene for the jobs seen most with only one: the physician picks herbs in a herb bed by the
  // house (his table of remedies before the Physician's Booth stands); innkeepers and brewers unload kegs from a cart at the
  // tavern door ('delivery', above); the miner winds up ore at a windlass in the Mine's yard; the cook's stew pot in the
  // croft and the engineer's model trebuchet (in front of the Engineers' Workshop once it stands), their old only scenes
  // owner 2026-11-10: inside the Mine (mine.js), the miner at a seam of gold in a timbered gallery, the other named miners
  // around him ('gallery')
  physician: ['booth', 'herbs', 'remedies'], miner: ['face', 'windlass', 'gallery'], cook: ['stall', 'cauldron'], engineer: ['site', 'trebuchet'],
  // owner 2026-11-13: the new jobs by request (work.js): the messenger at a door with a letter, the
  // street sweeper in the market square (or in the croft), the Diplomat's treaty; the stablehand also lunges a horse on the
  // grass beyond the fields (asked for as a horse trainer)
  messenger: ['letter'], sweeper: ['square', 'street'], diplomat: ['treaty'], stablehand: ['stable', 'lunge'],
  // owner 2026-12-14: the mercenary on watch by a merchant's cart, at the grindstone, at the straw dummy (work.js, drills.js)
  mercenary: ['escort', 'grind', 'dummy'],
  // owner 2026-12-19: the Explorer draws the chart at a table, ties a pack on his mule, looks out from a rise with a hand over his eyes (work.js)
  explorer: ['chart', 'mule', 'lookout'],
  // owner 2026-11-14: the Judge hears a case at the bench of the Hall of Justice or gives the verdict there (court.js), else
  // reads the law at a desk in the croft; the Bailiff keeps the court's door, else drills with his mace at a post
  // owner 2026-12-14 (a critic's look at the last 10 videos: premierak56, the apprentice judge, had the same desk in 4 of
  // them): before the Hall of Justice stands, the judge also reads the law in the University's library (room.js)
  judge: ['hearing', 'verdict', 'study', 'library'], bailiff: ['doorway', 'drill'],
  // owner 2026-11-15: the one Physicist rolls a bronze ball down a long ramp past a row of bells (work.js 'ramp')
  physicist: ['ramp'],
  // owner 2026-11-17: the beekeeper smokes the skeps (the old scene), cuts a comb into the honey tub, or a jester after the honey
  // is chased off by the bees (work.js; in the croft, with skeps of its own, even once the Apiary stands)
  beekeeper: ['smoke', 'honey', 'swarm'],
};
// owner 2026-11-17: the miner and a mate push a cart of ore out of the Mine's adit and tip it onto the ore pile ('adit')
VARIANTS.miner.push('adit');
// owner 2026-11-15: a guard who asked to be an archer (names[id].bow) always carries a bow: on the walls (wallwatch.js) or
// shooting at a target in the croft ('shoot', the fletcher's), never with a spear or a sword
export const BOW_VARIANTS = ['shoot', 'walls', 'wallnight', 'change', 'wall2', 'wall2night', 'wall2change'];
/** True when the villager is a guard with a bow (an archer, owner 2026-11-15). */
export const archerOf = (state, id, job) => job === 'guard' && !!state?.names?.[id]?.bow;
VARIANTS.guard.push('dungeon');
// scenes away from the croft (at the castle, on the river, in the street at dusk): own camera, a hard cut in and out
// the fisherman always fishes on the river (owner 2026-10-22): from a jetty with a rod or a net, or in a boat
export const AWAY_VARIANTS = new Set(['walls', 'sparring', 'boat', 'rod', 'net', 'night', 'wallnight', 'change', 'wall2', 'wall2night', 'wall2change',
  'fields', 'wheat', 'laundry']); // (the shepherd's pasture is a work scene from 2026-12-25: acts.js, `stubborn`)
// the everyday shots (ambient.js, everyday.js) as a villager's own scene, with the name tag (owner 2026-10-23): a villager
// introduced today is shown in one of them when the job has one (a new guard comes on duty at the changing of the guard,
// a new farmer works in the wheat with the others...), so the presentations change from day to day
export const INTRO = { guard: ['wall2change', 'change'], knight: ['sparring'], farmer: ['wheat', 'fields'], peasant: ['laundry'], shepherd: ['pasture'] };
// out on the land: not in winter (as the everyday shots); nor sowing and reaping in the croft (owner 2026-12-14, the critic
// of the last 10 videos: "harvest time, the scythe cuts the wheat" in December, seed sown on the snow)
export const SUMMER = new Set(['fields', 'wheat', 'pasture', 'sow', 'scythe']);
// scenes at dusk (the light changes for the shot)
export const NIGHT_VARIANTS = new Set(['night', 'wallnight', 'wall2night']);
// scenes that need a building finished
const NEEDS = { wall2: 'wall2', wall2night: 'wall2', wall2change: 'wall2', stall: 'market', counting: 'counting_house', shop: 'apothecary_shop', inside: 'tavern', stand: 'crier_stand',
  square: 'market', inn: 'tavern', proclaim: 'market', preach: 'market', bless: 'fields', booth: 'physician_booth', lecture: 'university', library: 'university', haul: 'harbor',
  dungeon: 'dungeon', cell: 'dungeon', delivery: 'tavern', windlass: 'mine', gallery: 'mine', adit: 'mine', hearing: 'court', verdict: 'court', doorway: 'court' };
// croft scenes no longer used once the building stands (the innkeeper's barrel in the croft, once the tavern is open)
const UNTIL = { tavern: 'tavern', barrel: 'tavern', stir: 'tavern', remedies: 'physician_booth' };
// the same for one job only (owner 2026-10-25): knights train in the lists of the Tournament Ground once it stands, no
// longer on the castle walls
const JOB_UNTIL = { knight: { walls: 'tournament' }, warrior: { walls: 'tournament' }, cavalier: { walls: 'tournament' }, judge: { library: 'court' } };
// scenes with no room for a visitor (on a platform, on the move, inside a house): a host with a guest stays in the croft
// scenes in a place with its own camera (the tavern's bar, the bakehouse): a villager seen through their eyes walks instead
// owner 2026-10-29: the shots through a villager's eyes are off for now (two bodies showed one inside the other); saves that
// planned one render the usual shot (timeline.js), test renders can still ask for one with --pov
export const POV_ON = false;
const POV_AWAY = new Set(['inside', 'inn', 'house', 'lecture', 'library', 'dungeon', 'cell', 'gallery', 'hearing', 'verdict']);
// owner 2026-11-13: the market stalls, the Physician's Booth and the Counting House have their own queue, and a visitor stood
// behind the counter or out of the frame
const SOLO_VARIANTS = new Set(['stall', 'booth', 'counting', 'stand', 'cart', 'inn', 'house', 'rounds', 'proclaim', 'preach', 'bless', 'lecture', 'library', 'dungeon', 'cell', 'delivery', 'windlass', 'gallery', 'adit', 'swarm', 'letter', 'treaty', 'lunge', 'hearing', 'verdict', 'doorway']);
// buildings with no shot of their own: no engineer stands in front of them
const NO_SITE = new Set(['wall2', 'fields', 'guardposts', 'charter_stone']);
const built = (state, id) => !!state?.buildings?.some((b) => b.id === id && b.status === 'done');
/** False for a scene whose place is not built yet (the Second Wall's wall walk, the Counting House...) or no longer used. */
export const sceneReady = (state, variant, job = null) => (!NEEDS[variant] || built(state, NEEDS[variant])) && !(UNTIL[variant] && built(state, UNTIL[variant]))
  && !(JOB_UNTIL[job]?.[variant] && built(state, JOB_UNTIL[job][variant]))
  && (variant !== 'site' || !!state?.pendingConstruction?.some((p) => !NO_SITE.has(p.building)))
  && !(SUMMER.has(variant) && winter(state));
const winter = (state) => { const m = Number(state?.date?.slice(5, 7)); return m === 12 || m <= 2; };
// the guards' everyday shots are the same scenes as a guard's own walls and sparring shots
// washing day too (owner 2026-12-18: it came back every 2-3 days, once as a peasant's own shot and once as the everyday one)
const AMBIENT_KEY = { patrol: 'guard:walls', sparring: 'guard:sparring', change: 'guard:change', laundry: 'peasant:laundry' };
// scenes that wait longer than SCENE_GAP: in winter washing day is the only country scene left (no fields, no pasture)
const LONG_GAP = { 'peasant:laundry': 10 };
const FIGHTERS = ['guard', 'knight', 'warrior', 'cavalier'];

export const sceneKey = (job, variant) => (variant ? `${job}:${variant}` : job);
export const ambientKey = (id) => AMBIENT_KEY[id] || `ambient:${id}`;

/** True when the scene was shown in the last SCENE_GAP days, or LONG_GAP for a scene that waits longer (today's own entries do not count). */
export function recentScene(state, key) {
  const d = state.sceneLog?.[key];
  return d !== undefined && d < state.day && state.day - d < (LONG_GAP[key] ?? SCENE_GAP);
}

// Owner 2026-12-29, the longer Short: up to eight villagers' scenes in one video. Trades that share their scenes (the two smiths, the
// fighters...) count as one here, or the same place would be seen twice.
const LOOKS = { toolsmith: 'blacksmith', knight: 'guard', warrior: 'guard', cavalier: 'guard', brewer: 'innkeeper', bishop: 'priest' };
// owner 2026-12-30 (the trial of day 75: a guard and a mercenary at the straw dummy, "Whack!" twice): the scenes of different trades round
// the same thing count as one too: the dummy, the target, the grindstone, the library's shelf, the table of remedies, the sowing
const THINGS = { 'mercenary:dummy': 'guard:dummy', 'fletcher:shoot': 'guard:shoot', 'mercenary:grind': 'executioner:grind', 'judge:library': 'librarian:library',
  'peasant:sow': 'farmer:sow', 'apothecary:shop': 'physician:booth', 'physician:remedies': 'physician:booth', apothecary: 'physician:booth' };
/** What a scene looks like on screen, whoever is in it: the key of `used` in `freeVariants`. */
export const sceneLook = (job, variant) => { const key = sceneKey(LOOKS[job] || job, variant); return THINGS[key] || key; };
// rooms with a place for one at work, besides those of SOLO_VARIANTS and POV_AWAY: the baker's bakehouse
const ONE_ROOM = new Set(['baker']);
/**
 * The scenes a villager of this trade can have today: ready, not on screen already (`used`, a set of `sceneLook`), not shown in the
 * last days, those never shown first; [null] for a trade with one scene and no name for it. `mate`: only those where a second
 * villager of the trade can work beside the first (not up on the walls, in a boat, in a room).
 */
export function freeVariants(state, job, id, { used = new Set(), mate = false, recent = false } = {}) {
  if (mate && ONE_ROOM.has(job)) return [];
  const opts = archerOf(state, id, job) ? BOW_VARIANTS : VARIANTS[job] ?? [null];
  const free = opts.filter((v) => (v === null || (sceneReady(state, v, job) && !(mate && (AWAY_VARIANTS.has(v) || SOLO_VARIANTS.has(v) || POV_AWAY.has(v)))))
    && !used.has(sceneLook(job, v)) && (recent || !recentScene(state, sceneKey(job, v))));
  const seen = (v) => state.sceneLog?.[sceneKey(job, v)] !== undefined;
  const k = free.length ? Math.floor(rand01(state.seed, 'variant', state.day, id) * free.length) : 0;
  const order = free.map((_, i) => free[(k + i) % free.length]);
  return [...order.filter((v) => !seen(v)), ...order.filter(seen)];
}

/** True when every scene of the job was shown in the last days. */
export function staleJob(state, job) {
  const opts = VARIANTS[job];
  return opts ? opts.every((v) => recentScene(state, sceneKey(job, v))) : recentScene(state, job);
}

/** The last day a scene of the job was shown (its own shots and the everyday shots of it), or undefined. */
export function jobLastShown(state, job) {
  let last;
  for (const [k, d] of Object.entries(state.sceneLog || {})) if ((k === job || k.startsWith(job + ':')) && !(last >= d)) last = d;
  return last;
}

/**
 * Owner 2026-11-13: 0, or 1 when the job has a scene ready today that was never shown (the new jobs, the new scenes of the
 * old ones), 2 when none of those scenes has room for a visitor (the Diplomat's treaty, the lunge...).
 */
export function novelJob(state, job) {
  const log = state.sceneLog || {};
  const opts = VARIANTS[job]?.filter((v) => sceneReady(state, v, job));
  const fresh = opts?.length ? opts.filter((v) => log[sceneKey(job, v)] === undefined) : log[job] === undefined ? [null] : [];
  if (!fresh.length) return 0;
  return fresh.every((v) => v && (AWAY_VARIANTS.has(v) || SOLO_VARIANTS.has(v))) ? 2 : 1;
}

/**
 * Owner 2026-12-24: two days in three the everyday shot (the walls, washing day...) leaves its place to a turn of the trades: one
 * more villager at work, of the trade out of sight the longest (featured.js `rota`), when there is room for an everyday shot.
 */
export const rotaToday = (state, buildingShots = 0) => state.day % 3 !== 0 && buildingShots <= 1;

// Owner 2026-12-24 ("la scena della taverna e della chiesa si ripetono spesso [...] cosi se ri escono ruotano tra piu scene"): what goes on
// in there changes every time: the one out of sight the longest, those never shown first, in this order (src/render/scene/indooracts.js;
// 'evening' and 'prayer' are the quiet ones of tavern.js and church.js). `state.sceneLog['tavern:<act>']`: the last day.
export const TAVERN_ACTS = ['wrestle', 'keg', 'dance', 'tale', 'evening'], CHURCH_ACTS = ['snore', 'candles', 'dove', 'choir', 'prayer'];
export function indoorAct(state, place) {
  const list = place === 'tavern' ? TAVERN_ACTS : CHURCH_ACTS, seen = (a) => state.sceneLog?.[`${place}:${a}`] ?? -1;
  return list.reduce((best, a) => (seen(a) < seen(best) ? a : best));
}

/** The tavern closes the video when it stands, but not again within SCENE_GAP days. */
export function tavernToday(state) {
  return tavernScene(state) && !recentScene(state, 'tavern');
}

/**
 * The church interior (owner 2026-10-23: villagers praying in the pews, many names at once) closes the video on a day
 * without the tavern, not again within SCENE_GAP days: 'chapel', 'cathedral' or null.
 */
export function churchToday(state, tavern) {
  const church = churchScene(state);
  return !tavern && church && !recentScene(state, 'church') ? church : null;
}

/** The everyday scene a villager introduced today is shown in (INTRO), or null: ready today, not shown in the last days. */
export function introVariant(state, job, used = new Set()) {
  return INTRO[job]?.find((v) => !used.has(v) && sceneReady(state, v, job) && !recentScene(state, sceneKey(job, v))) ?? null;
}

/**
 * The scene for a villager of this job today (null: the job's only scene), not one already used today and,
 * when there is a choice, not one shown in the last days (`isRecent(variant)`); one never shown yet first (`isNew(variant)`,
 * owner 2026-11-13); an archer's scenes only (`bow`, BOW_VARIANTS).
 */
export function pickVariant(job, seed, day, id, used = new Set(), { croft = false, isRecent = () => false, ready = () => true, isNew = () => false, bow = false } = {}) {
  const opts = (bow ? BOW_VARIANTS : VARIANTS[job])?.filter((v) => !(croft && (AWAY_VARIANTS.has(v) || SOLO_VARIANTS.has(v))) && ready(v));
  if (!opts?.length) return null;
  const k = Math.floor(rand01(seed, 'variant', day, id) * opts.length);
  const order = opts.map((_, i) => opts[(k + i) % opts.length]);
  return order.find((v) => !used.has(v) && isNew(v)) || order.find((v) => !used.has(v) && !isRecent(v)) || order.find((v) => !used.has(v)) || opts[k];
}

// Owner 2026-11-10: the video opens on the day's strongest shot, not on the same shot every day (the caravan or the
// castle opened every video, and returning viewers swiped away): the story event, else a new building, else the caravan
// of newcomers, else a villager at work; never the kind that opened yesterday's video when there is another one today.
// 'castle' (the old flight to the castle) when the day has none of them. `state.sceneLog['open:<kind>']`: the last day.
export const OPENINGS = ['story', 'building', 'caravan', 'villager'];
export function pickOpening(state, has) {
  const can = OPENINGS.filter((k) => has[k]);
  return can.find((k) => state.sceneLog?.[`open:${k}`] !== state.day - 1) || can[0] || 'castle';
}

/**
 * The everyday shot of the day, or null: guards on the walls, sparring or changing the guard (odd days), else farmers in the
 * field, a shepherd with the flock or washing day at the river; never a job already seen yesterday or
 * today, never a scene shown in the last days
 */
function pickAmbient(state, shots, avoidJobs) {
  const day = state.day;
  const month = Number(state.date.slice(5, 7)), winter = month === 12 || month <= 2;
  const seen = new Set([...avoidJobs, ...featuredPeople(shots).map((p) => p.job), ...shots.map((f) => state.names[f.id]?.wants).filter(Boolean)]);
  const fresh = (id) => !recentScene(state, ambientKey(id));
  const guardsOk = state.unlockedTiers.includes('guard') && !FIGHTERS.some((j) => seen.has(j));
  const GUARDS = ['patrol', 'sparring', 'change'];
  const k = Math.floor(rand01(state.seed, 'ambient', day) * GUARDS.length);
  const guards = (guardsOk ? GUARDS.map((_, i) => GUARDS[(k + i) % GUARDS.length]) : []).filter(fresh);
  // many farmers together in a wheat field (owner 2026-10-22): the harvest, or hoeing and sowing in spring
  const country = [!winter && !seen.has('farmer') && !seen.has('peasant') && 'fields', !winter && !seen.has('farmer') && !seen.has('peasant') && 'wheat', !winter && !seen.has('peasant') && 'pasture', !seen.has('peasant') && 'laundry']
    .filter((id) => id && fresh(id));
  const life = country[Math.floor(rand01(state.seed, 'country', day) * country.length)];
  return guards.length && (day % 2 === 1 || !life) ? guards[0] : life || null;
}

/**
 * The church or the tavern in a longer Short (owner 2026-12-29: "la scena della taverna o chiesa non deve essere obbligatoria ogni
 * giorno"): 'tavern', 'chapel', 'cathedral' or null. At least LONG.indoorGap days after the last one, in turns, with room left in
 * the video (LONG.indoorPlan), never beside a story in the tavern, a story that takes the whole video or a villager's own scene there.
 */
export function interiorToday(state, diff) {
  if (takesOver(diff.story) || ['chicken', 'brawl', 'pies'].includes(diff.story?.id)) return null;
  const last = (k) => state.sceneLog?.[k] ?? -Infinity, church = churchScene(state), tavern = tavernScene(state);
  if (state.day - Math.max(last('tavern'), last('church')) < LONG.indoorGap) return null;
  if (daySeconds(state, { ...diff, scenes: { tavern: true } }) > LONG.indoorPlan) return null;
  const pick = tavern && (!church || last('tavern') <= last('church')) ? 'tavern' : church || null;
  return pick === 'tavern' && (diff.featured || []).some((f) => ['inside', 'inn'].includes(f.variant)) ? null : pick;
}

/**
 * The day's scenes: { tavern, church, variants: { villagerId: variant }, ambient, opening }. Call after the featured
 * villagers are picked (with `tavern` from tavernToday, `church` from churchToday). Records them in state.sceneLog.
 * `buildingShots`: how many new-building shots the video shows (they leave less room for an everyday shot).
 * `long`: a longer Short (owner 2026-12-29): every villager in `featured` has a scene, `variant`; the everyday shot takes the quiet one's place.
 * `story`: the day's story event has a shot of its own; `arrivals`: how many villagers got a name today (the caravan).
 */
export function planScenes(state, { featured, tavern, church = null, avoidJobs = [], buildingShots = 0, story = false, arrivals = 0, long = false }) {
  const inside = tavern || !!church; // an interior closes the video: one villager shot less
  const day = state.day;
  const named = Object.keys(state.names || {}).length > 0;
  const variants = {};
  const used = new Set();
  const shots = long ? featured : featured.slice(0, shotCount(featured, inside));
  for (const f of shots) {
    if (long) { variants[f.id] = f.variant; continue; } // chosen with the people (dayPeople.js, simulate.js)
    const n = state.names[f.id];
    const job = f.job === 'apprentice' && n?.wants ? n.wants : f.job;
    // no innkeeper or bard shot inside the tavern on the day the tavern interior closes the video
    const v = (f.today && !f.with && introVariant(state, job, used)) || pickVariant(job, state.seed, day, f.id, used, { croft: !!f.with, isRecent: (x) => recentScene(state, sceneKey(job, x)), isNew: (x) => state.sceneLog?.[sceneKey(job, x)] === undefined, ready: (x) => sceneReady(state, x, job) && !(LONG_GAP[sceneKey(job, x)] && recentScene(state, sceneKey(job, x))) && !(tavern && (x === 'inside' || x === 'inn')), bow: archerOf(state, f.id, job) });
    if (v) used.add(v);
    variants[f.id] = v;
  }
  // an everyday shot when there is room (pickAmbient)
  // (owner 2026-12-24: not on the days with a turn of the trades, which takes its place: `rotaToday`)
  let ambient = null;
  if (long) ambient = shots.some((f) => f.part === 'quiet') ? null : pickAmbient(state, shots, avoidJobs);
  else if (named && !shots.some((f) => f.rota) && buildingShots + shots.length <= (inside ? 3 : 4)) ambient = pickAmbient(state, shots, avoidJobs);
  // one villager seen through their own eyes (owner 2026-10-29, pov.js), not again within SCENE_GAP days: at work in their
  // own place ('work', a visitor walking up to them too) or walking down the street near home ('stroll', alone in the shot);
  // never the scenes with a camera of their own (the walls, the boat, the tavern, the bakehouse), which take the walk instead
  let pov = null;
  if (POV_ON && named && !recentScene(state, 'pov')) {
    const own = (f) => {
      const job = state.names[f.id]?.wants && f.job === 'apprentice' ? state.names[f.id].wants : f.job;
      const v = variants[f.id];
      return !AWAY_VARIANTS.has(v) && !POV_AWAY.has(v) && !(job === 'baker' && v) && !(job === 'chimneysweep' && v === 'house');
    };
    const f = shots.find((x) => !x.with || own(x));
    if (f) pov = { id: f.id, mode: f.with || (own(f) && rand01(state.seed, 'pov', day) < 0.5) ? 'work' : 'stroll' };
  }
  state.sceneLog = { ...(state.sceneLog || {}) };
  if (pov) state.sceneLog.pov = day;
  const act = tavern ? indoorAct(state, 'tavern') : church ? indoorAct(state, 'church') : null;
  if (tavern) state.sceneLog.tavern = state.sceneLog[`tavern:${act}`] = day;
  if (church) state.sceneLog.church = state.sceneLog[`church:${act}`] = day;
  for (const f of shots) {
    const n = state.names[f.id];
    state.sceneLog[sceneKey(f.job === 'apprentice' && n?.wants ? n.wants : f.job, variants[f.id])] = day;
  }
  // how many times a longer Short showed each scene: its lines go on from there (audio/longScript.js); it begins at the day's number, so
  // that days made again from old saves differ
  if (long) {
    state.sceneCount = { ...(state.sceneCount || {}) };
    for (const f of shots) {
      const n = state.names[f.id], key = sceneKey(f.job === 'apprentice' && n?.wants ? n.wants : f.job, variants[f.id]);
      state.sceneCount[key] = (state.sceneCount[key] ?? day) + 1;
    }
  }
  if (ambient) state.sceneLog[ambientKey(ambient)] = day;
  const opening = pickOpening(state, { story, building: buildingShots > 0, caravan: arrivals > 0, villager: named && shots.length > 0 });
  state.sceneLog[`open:${opening}`] = day;
  return { tavern, church, ...(act ? { act } : {}), variants, ambient, pov, opening };
}
