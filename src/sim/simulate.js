// Deterministic daily simulation step: (previous state, subscriber count, date) -> (new state, diff).
import { hash, rng } from './prng.js';
import { cleanName, isOffensive, looksLikeCode } from './names.js';
import { availableJobs } from './requests.js';
import { payComment, COIN_PER_VIDEO, SIGN_PRICE, goldOf, spend } from './coins.js';
import { refreshTreasury, donate, treasuryCard } from './treasury.js';
import { buyLevel, levelsToShow } from './levels.js';
import { TIERS, BUILDINGS, JOBS, COMMISSIONS, COMMISSION_FROM, jobFor, houseCapacity, tiersReached, mergedJob } from './tiers.js';
import { world } from './world.js';
import { dailyEvents } from './events.js';
import { pickStory, takesOver, GAMES, openEvent, canEnter, CRAFTS, markCast } from './stories.js';
import { pickFeatured, featuredPeople, shownJobs, markShown, timelapseDay } from './featured.js';
import { planScenes, tavernToday, churchToday, staleJob, introVariant, jobLastShown, novelJob, rotaToday, freeVariants, interiorToday, sceneLook } from './scenes.js';
import { exploreOn, withExplore, countMiles, exploreCard } from './explore.js';
import { countHappening, happeningCard } from './happenings.js';
import { setProblem } from './problem.js';
import { LONG, longOn, daySeconds } from './long.js';
import { castDay, markCast as markPeople } from './dayPeople.js';
import { planWall2, wallBlockers, insideWall2, crossesFields } from './wall.js';
import { obbOverlap, obbAabb, SpatialHash } from './geometry.js';

export const SCHEMA_VERSION = 1;
export const ABANDON_DAYS = 7;
export const DEFAULT_SEED = hash('Subscriber Kingdom');
// new buildings the video can show on one day, and the ones with no shot of their own (see timeline.js)
const SHOWN_STARTS = 2;
const NO_SHOT = new Set(['fields', 'guardposts', 'charter_stone']);
const ARCHER = 'archer'; // requests.js: a guard with a bow (owner 2026-11-15)
const CRAFTSMAN = 'craftsman'; // requests.js: the carpenter, unless a craftsman already (owner 2026-11-25)

export function genesis({ seed = DEFAULT_SEED, date = '1970-01-01' } = {}) {
  return {
    schemaVersion: SCHEMA_VERSION,
    seed,
    day: 0,
    date,
    subscriberCount: 0,
    peakPopulation: 0,
    countSource: 'genesis',
    villagers: [],
    houses: [],
    plots: [],
    buildings: [],
    unlockedTiers: [],
    pendingConstruction: [],
    weather: 'clear',
    events: [],
    names: {},        // villager id -> { name, author }: given by commenters, see assignNames()
    nameQueue: [],    // commenters waiting for an unnamed villager
    namedAuthors: [], // every commenter who ever received a name (one villager per person)
    commentsSeen: null, // publishedAt of the newest comment already processed
    coins: {},        // owner 2026-11-25: author -> { gold, videos } (src/sim/coins.js)
    storyLog: {},     // story event id -> last day it happened (cooldowns)
    storyCount: {},   // story event id -> how many times it was told: the next one takes another version and another line (stories.js pickStory)
    story: null,      // today's story event
    storyArc: null,   // a story to continue on a later day: { id, day, step?, data? }
    sceneLog: {},     // scene key -> last day shown (src/sim/scenes.js)
    wall2: null,      // the Second Wall's route, planned when it begins (src/sim/wall.js)
  };
}

/** Older saves have no name fields. */
export function withNameFields(s) {
  s.names ??= {};
  s.nameQueue ??= [];
  s.namedAuthors ??= [];
  if (!('commentsSeen' in s)) s.commentsSeen = null;
  s.coins ??= {};
  withExplore(s); // owner 2026-12-19: the Explorers' miles
  for (const n of [...Object.values(s.names), ...s.nameQueue]) n.name = cleanName(n.name) || n.name; // re-clean old saves
  if (Array.isArray(s.villagers)) for (const v of s.villagers) if (v && s.names[v.id]) v.name = s.names[v.id].name;
  return s;
}

/** A villager is nameless (null) until a commenter's name is assigned to them. */
export function villagerFor(seed, id, house, names = {}) {
  return { id, name: names[id]?.name ?? null, job: mergedJob(names[id]?.job ?? jobFor(seed, id)), house };
}

/** Rebuild the villager list from house occupancy (used for compact history snapshots). */
export function deriveVillagers(state) {
  const v = new Array(state.subscriberCount);
  for (const h of state.houses) for (const id of h.occupants) v[id] = villagerFor(state.seed, id, h.id, state.names);
  return v;
}

export function houseStyle(seed, plotId) {
  const h = hash(seed, 'house', plotId);
  return {
    roof: h % 6,              // palette index
    wall: (h >>> 3) % 5,
    chimney: ((h >>> 6) & 3) !== 0,
    garden: ((h >>> 8) & 3) === 0,
    fence: ((h >>> 10) & 1) === 1,
    timber: ((h >>> 11) % 3) !== 0,
    scale: 0.86 + ((h >>> 13) % 15) / 100,
  };
}

/**
 * How many storeys a house has: what it was built with (by its size, as it always looked), or more once
 * floors were added (`floors`, raiseHouse).
 */
export function houseFloors(seed, house) {
  if (house.floors) return house.floors;
  const cap = house.cap0 ?? house.capacity, h = hash(seed, 'arch', house.plot);
  return cap >= 8 ? 3 : cap >= 4 ? 2 : cap === 2 ? (h % 3 === 0 ? 1 : 2) : (h >>> 4) % 3 === 0 ? 2 : 1;
}

/**
 * Advance one day. Never mutates `prev`.
 * @param {object} prev  previous state
 * @param {{subscribers:number, date:string, source?:string}} input
 */
export function advance(prev, { subscribers, date, source = 'api', commenters = [], blocked = {} }) {
  const s = withNameFields(structuredClone(prev));
  const seed = s.seed;
  const w = world(seed);
  if (s.plotsV !== 2) { s.plotsV = 2; s.nextDense = 0; } // new houses take the dense plots from now on
  const target = Math.max(0, Math.floor(subscribers));
  s.day += 1;
  s.date = date;
  s.countSource = source;
  const day = s.day;
  const diff = {
    date, day, from: prev.subscriberCount, to: target, delta: target - prev.subscriberCount,
    added: [], removed: [], housesBuilt: [], housesRebuilt: [], housesReoccupied: [],
    housesAbandoned: [], housesRuined: [], housesMoved: [], housesRaised: [], unlocked: [], buildingsStarted: [], buildingsCompleted: [],
    events: [], weather: null, named: [],
  };

  // 1. Time passes: abandoned houses decay, construction progresses.
  for (const h of s.houses) {
    if (h.status === 'abandoned' && day - h.abandonedDay >= ABANDON_DAYS) {
      h.status = 'ruin';
      h.ruinDay = day;
      diff.housesRuined.push(h.id);
    }
  }
  for (const p of s.pendingConstruction) p.daysLeft -= 1;
  for (const p of s.pendingConstruction.filter((p) => p.daysLeft <= 0)) {
    const b = s.buildings.find((b) => b.id === p.building);
    b.status = 'done';
    b.doneDay = day;
    diff.buildingsCompleted.push(b.id);
  }
  s.pendingConstruction = s.pendingConstruction.filter((p) => p.daysLeft > 0);

  // 2. Population change. Villager ids are always 0..count-1: leavers are the most recent.
  const byId = new Map(s.houses.map((h) => [h.id, h]));
  while (s.villagers.length > target) {
    const v = s.villagers.pop();
    const h = byId.get(v.house);
    h.occupants = h.occupants.filter((id) => id !== v.id);
    diff.removed.push({ id: v.id, name: v.name, job: v.job, house: h.id });
    // the commenter keeps their right to a villager: back to the front of the queue
    if (s.names[v.id]) { s.nameQueue.unshift(s.names[v.id]); delete s.names[v.id]; }
    if (h.occupants.length === 0) {
      h.status = 'abandoned';
      h.abandonedDay = day;
      diff.housesAbandoned.push(h.id);
    }
  }
  let scan = 0;
  while (s.villagers.length < target) {
    const id = s.villagers.length;
    const house = findHome(s, w, id, day, diff, () => scan, (v) => { scan = v; }, byId);
    const v = villagerFor(seed, id, house.id, s.names);
    house.occupants.push(id);
    s.villagers.push(v);
    diff.added.push({ id, name: v.name, job: v.job, house: house.id });
  }
  s.subscriberCount = target;
  s.peakPopulation = Math.max(s.peakPopulation, target);
  const walkers = []; // owner 2026-12-19: who commented today, for the Explorers' miles (src/sim/explore.js)
  assignNames(s, commenters, blocked, diff, walkers);
  diff.treasury = treasuryCard(s); // the day's coin card (overlay.js; owner 2026-12-01)
  diff.explore = null;
  if (exploreOn(date)) { countMiles(s, walkers); diff.explore = exploreCard(s); diff.exploreBefore = structuredClone(s.explore); } // (planned again from these: replan-day.js)

  countHappening(s, walkers, diff); // owner 2026-12-19: the timed event the comments work on (src/sim/happenings.js)
  diff.happeningBefore = structuredClone({ happening: s.happening ?? null, happenings: s.happenings ?? null }); // (planned again from these)

  // 3. Unlocks (tiers never re-lock; history is never deleted).
  const begin = (b, tier) => {
    const days = BUILDINGS[b].days;
    s.buildings.push({ id: b, tier, status: days > 0 ? 'construction' : 'done', startedDay: day, doneDay: days > 0 ? null : day, daysTotal: days });
    if (days > 0) { s.pendingConstruction.push({ building: b, daysLeft: days, daysTotal: days }); diff.buildingsStarted.push(b); }
    else diff.buildingsCompleted.push(b);
  };
  // Owner 2026-10-23: a building begins only on a day the video can show it. The video has room for SHOWN_STARTS
  // new buildings (2 once villagers have names, as in timeline.js); the others wait in s.buildQueue and begin on
  // the next days, in order. Buildings without a shot of their own (the fields, the wall guard, the charter
  // stone) take no room.
  s.buildQueue ||= [];
  const queued = (b) => s.buildQueue.some((q) => q.id === b) || s.buildings.some((x) => x.id === b);
  for (const t of tiersReached(target)) {
    if (!s.unlockedTiers.includes(t.id)) {
      s.unlockedTiers.push(t.id);
      diff.unlocked.push(t.id);
    }
    // also a building added to a tier the kingdom had already reached (the Counting House, owner 2026-10-23)
    for (const b of t.buildings) if (!queued(b)) s.buildQueue.push({ id: b, tier: t.id });
  }
  // the goals the Treasury paid for before the kingdom reached them (owner 2026-12-01, treasury.js): their buildings begin
  // like a goal's; reaching the goal later queues nothing again
  for (const t of TIERS) if ((s.funded || []).includes(t.id)) for (const b of t.buildings) if (!queued(b)) s.buildQueue.push({ id: b, tier: 'funded' });
  // buildings the owner commissions with no goal (COMMISSIONS in tiers.js)
  // (owner 2026-12-08: some only from the date the owner set, COMMISSION_FROM)
  for (const b of COMMISSIONS) if (!queued(b) && !(COMMISSION_FROM[b] && s.date < COMMISSION_FROM[b])) s.buildQueue.push({ id: b, tier: 'commission' });
  // owner 2026-11-25: a goal's buildings begin before the commissions waiting in the queue (the order kept otherwise)
  s.buildQueue = [...s.buildQueue.filter((q) => q.tier !== 'commission'), ...s.buildQueue.filter((q) => q.tier === 'commission')];
  let room = Object.keys(s.names || {}).length > 0 ? SHOWN_STARTS : SHOWN_STARTS + 1;
  // a day whose story takes the whole video (the day after the raid, the Grand Joust; owner 2026-10-30): nothing begins
  if (takesOver(s.storyArc) && s.storyArc.day <= day) room = 0;
  if (timelapseDay(day)) room = 0; // the time-lapse is the day's video: a building with a shot begins tomorrow
  // the answer to the King's riddle keeps a shot free for the Engineers' Workshop (planDay; owner 2026-11-07)
  if (s.storyArc?.id === 'riddle' && s.storyArc.step === 'answer' && s.storyArc.day <= day && !s.buildings.some((b) => b.id === 'engineer_workshop')) room = Math.max(0, room - 1);
  const waiting = [];
  for (const q of s.buildQueue) {
    const shot = !NO_SHOT.has(q.id);
    if (shot && room <= 0) { waiting.push(q); continue; }
    begin(q.id, q.tier);
    if (shot) room--;
  }
  s.buildQueue = waiting;
  if (waiting.length) diff.buildingsWaiting = waiting.map((q) => q.id);

  // The Second Wall's route is planned round the houses standing when it begins (src/sim/wall.js)
  ensureWall2(s, w, diff);

  // 4. Daily life: weather + at least one event, always.
  const { weather, events } = dailyEvents(s, diff);
  s.weather = weather;
  diff.weather = weather;
  diff.events = events;
  s.events = events;
  // 5-6. The day's story, the villagers shown at work and the scenes
  diff.population = target;
  diff.next = nextGoal(target, s.unlockedTiers); // (before the plan: the day's problem counts the villagers short of it)
  planDay(s, prev, diff);
  if (diff.exploreBefore) diff.explore = exploreCard(s); // after the plan: a zone paid today is no longer in the miles
  diff.happening = happeningCard(s); // (after the plan too: an event may begin today)
  return { state: s, diff };
}

export const SIGNS_A_DAY = 2;
/**
 * The signs to show today (owner 2026-12-01): villagers living in the kingdom with a sign bought before today and not
 * shown yet (or shown today: a day planned again shows the same), the oldest buy first, SIGNS_A_DAY at most.
 */
function signsToShow(s) {
  const out = Object.entries(s.names || {})
    .map(([id, n]) => ({ id: Number(id), n }))
    .filter(({ id, n }) => n.sign !== undefined && n.sign < s.day && (n.signShown === undefined || n.signShown === s.day) && s.villagers[id])
    .sort((a, b) => a.n.sign - b.n.sign || a.id - b.id)
    .slice(0, SIGNS_A_DAY);
  for (const { n } of out) n.signShown = s.day;
  return out.map(({ id, n }) => ({ id, name: n.name, job: s.villagers[id].job, house: s.villagers[id].house }));
}

/**
 * The parts of the video the simulation picks (and remembers for the next days): at most one story event
 * with its own scene, the named villagers shown at work (not yesterday's jobs again;
 * those never shown first) and the scenes (none shown again within three days). Also used to plan a saved
 * day again (src/sim/replan.js): `s` must then hold yesterday's storyLog, storyArc, lastShown and sceneLog. `story`: the day's
 * story is this one (null: none), nothing is drawn. `long`: a longer Short (src/sim/long.js).
 */
export function planDay(s, prev, diff, { long = longOn(s.date), story } = {}) {
  const shownBuildings = new Set([...diff.buildingsStarted, ...diff.buildingsCompleted]).size;
  // owner 2026-11-11: a time-lapse day (featured.js). No story begins or goes on (state.storyArc waits for tomorrow), nobody
  // is shown at work and no scene is used up; the scenes are still planned, for the time-lapse's frame of this day
  if (timelapseDay(s.day)) {
    diff.timelapse = true;
    diff.story = s.story = null;
    diff.avoidJobs = [];
    diff.featured = s.featured = [];
    diff.signs = [];
    diff.levels = [];
    const log = { ...(s.sceneLog || {}) };
    diff.scenes = s.scenes = planScenes(s, { featured: [], tavern: false, church: false, avoidJobs: [], buildingShots: 0 });
    s.sceneLog = log;
    return;
  }
  diff.story = story !== undefined ? story : pickStory(s, { unlocked: diff.unlocked || [], buildingShots: shownBuildings });
  s.story = diff.story;
  markCast(s, diff.story); // the next days' casts take others first (owner 2026-12-01)
  beginWorkshop(s, diff);
  // the storm brings the rain to the whole video, Christmas Eve the snow
  const sky = { storm: 'rain', christmas: 'snow' }[diff.story?.id];
  if (sky) {
    s.weather = diff.weather = sky;
    diff.events[0].weather = sky;
  }
  diff.avoidJobs = prev.day > 0 ? shownJobs(prev) : [];
  // (the hen in the tavern, and the brawl, owner 2026-11-17, are the tavern's shot that day); a story that takes the whole video (the raid) shows nobody at
  // work, so nobody loses their turn
  if (long) return planLong(s, diff);
  const takeover = takesOver(diff.story);
  const tavern = !takeover && !['chicken', 'brawl'].includes(diff.story?.id) && tavernToday(s), church = !takeover && churchToday(s, tavern);
  diff.featured = takeover ? [] : pickFeatured(s, { cast: diff.story?.cast, rota: rotaToday(s, Math.min(2, shownBuildings)), avoidJobs: diff.avoidJobs, tavern, church, stale: (job) => staleJob(s, job), intro: (job) => !!introVariant(s, job),
    lastJob: (job) => jobLastShown(s, job), novel: (job) => novelJob(s, job) });
  s.featured = diff.featured;
  // owner 2026-12-01: the signs bought ("!buy sign"), shown from the day after, two a day (stories/sign.js)
  diff.signs = takeover ? [] : signsToShow(s);
  // owner 2026-12-02: the trade levels bought, one a day, in what the signs left of the two shots a day (stories/level.js)
  diff.levels = takeover ? [] : levelsToShow(s, SIGNS_A_DAY - diff.signs.length);
  markShown(s, diff.featured);
  diff.scenes = planScenes(s, { featured: diff.featured, tavern, church, avoidJobs: diff.avoidJobs, buildingShots: Math.min(2, shownBuildings), story: !!diff.story && !takeover, arrivals: (diff.named || []).length });
  s.scenes = diff.scenes;
  setProblem(s, diff); // owner 2026-12-18: the line that opens the video, and the shot it speaks of
}

/**
 * The people and the scenes of a longer Short (owner 2026-12-29, src/sim/long.js): everybody of the day (dayPeople.js), older villagers up
 * to about a minute, the quiet shot under the coin card, and the tavern or the church now and then. Too long: a second sign waits
 * for tomorrow, then the last scenes join the group.
 */
/** Who is on screen already, or waits: no older villager to fill the day. A sign or a level bought has a shot of its own. */
export const olderSkip = (cast, diff) => new Set([...featuredPeople(cast.scenes), ...cast.group, ...cast.wait.map((id) => ({ id })), ...diff.signs, ...diff.levels].map((p) => p.id));
/** The place of a comment among the day's, as text that sorts: the state is public and keeps the order, never the second it was written. */
export const writtenOrder = (day, k) => `${String(day).padStart(5, '0')}.${String(k).padStart(5, '0')}`;

function planLong(s, diff) {
  const takeover = takesOver(diff.story);
  diff.long = true;
  diff.signs = takeover ? [] : signsToShow(s);
  diff.levels = takeover ? [] : levelsToShow(s, SIGNS_A_DAY - diff.signs.length);
  const quiet = { part: 'quiet' }; // counted before it is chosen
  let slots = LONG.scenes, cast;
  const fit = () => {
    cast = castDay(s, diff, { slots });
    diff.featured = [...cast.scenes, quiet];
    diff.group = cast.group;
    return daySeconds(s, diff) <= LONG.plan;
  };
  if (!fit() && diff.signs.length > 1) {
    delete s.names[diff.signs.pop().id].signShown;
    fit();
  }
  while (daySeconds(s, diff) > LONG.plan && slots > 1) { slots -= 1; fit(); }
  // the older villagers: today's rules (featured.js), none of yesterday's trades nor of those on screen already while there are others
  const people = cast.scenes, busy = new Set(featuredPeople(people).map((p) => p.job));
  const skip = olderSkip(cast, diff);
  const used = new Set(people.map((f) => sceneLook(s.names[f.id]?.wants && f.job === 'apprentice' ? s.names[f.id].wants : f.job, f.variant)));
  const trade = (id) => { const job = s.villagers[id]?.job; return job === 'apprentice' ? s.names[id].wants ?? job : job; };
  const ids = Object.keys(s.names).map(Number);
  // asked again and again while a thousand villagers are put in order: each trade looked up once
  const once = (f) => { const m = new Map(); return (job) => (m.has(job) || m.set(job, f(job)), m.get(job)); };
  const known = { stale: once((job) => staleJob(s, job)), lastJob: once((job) => jobLastShown(s, job)), novel: once((job) => novelJob(s, job)) };
  const older = (options) => {
    for (const pass of [0, 1]) {
      const avoid = new Set(pass ? [] : [...diff.avoidJobs, ...busy]), no = new Set(skip);
      const some = once((job) => freeVariants(s, job, -1, { used }).length > 0); // trades with a scene left to show today
      for (const id of ids) if (!some(trade(id))) no.add(id);
      if (!pass) for (const id of ids) if (avoid.has(s.villagers[id]?.job)) no.add(id);
      for (;;) {
        const [f] = pickFeatured(s, { cast: diff.story?.cast, tavern: false, church: null, skip: no, avoidJobs: [...busy],
          ...known, ...options });
        if (!f) break;
        const job = trade(f.id);
        let [variant] = f.with ? freeVariants(s, job, f.id, { used, mate: true }) : [];
        if (variant === undefined) { f.with = f.pair = null; [variant] = freeVariants(s, job, f.id, { used }); }
        if (variant === undefined) { no.add(f.id); for (const id of ids) if (trade(id) === job) no.add(id); continue; } // nothing of that trade to show today
        for (const p of featuredPeople([f])) { skip.add(p.id); busy.add(p.job); }
        used.add(sceneLook(job, variant));
        return { ...f, variant };
      }
    }
    return null;
  };
  // the turn of the trades is chosen before the others, or its trade would be gone
  const turn = rotaToday(s) ? older({ slots: 0, rota: true }) : null;
  const fill = [];
  for (;;) {
    diff.featured = [...people, ...fill, quiet];
    if (people.length + fill.length >= LONG.fillScenes || daySeconds(s, diff) >= LONG.fill) break;
    const f = older({ slots: 1 });
    if (!f) break;
    fill.push({ ...f, part: 'fill' });
  }
  const inside = interiorToday(s, diff);
  const scenes = (last) => {
    diff.featured = [...people, ...fill, ...(last ? [{ ...last, part: 'quiet' }] : [])];
    return planScenes(s, { featured: diff.featured, tavern: inside === 'tavern', church: inside === 'tavern' ? null : inside, avoidJobs: diff.avoidJobs, long: true,
      buildingShots: takeover ? 0 : Math.min(2, new Set([...diff.buildingsStarted, ...diff.buildingsCompleted]).size), story: !!diff.story && !takeover, arrivals: (diff.named || []).length });
  };
  const log = s.sceneLog, count = s.sceneCount;
  diff.scenes = scenes(turn);
  if (!turn && !diff.scenes.ambient) { // no everyday shot left to show: one older villager more
    const one = older({ slots: 1 });
    if (one) { s.sceneLog = log; s.sceneCount = count; diff.scenes = scenes(one); }
  }
  s.scenes = diff.scenes;
  s.featured = diff.featured;
  markShown(s, diff.featured);
  markPeople(s, cast);
  setProblem(s, diff);
}

/**
 * Owner 2026-11-07: the scholars who solved the King's riddle, Engineers from today, begin the Engineers' Workshop (the video
 * shows it right after the crier; timeline.js). Once: when it stands, the next riddles have no building.
 */
export function beginWorkshop(s, diff) {
  if (diff.story?.id !== 'riddle' || diff.story.step !== 'answer' || !diff.story.winners?.length) return;
  if (s.buildings.some((b) => b.id === 'engineer_workshop')) return;
  const days = BUILDINGS.engineer_workshop.days;
  s.buildings.push({ id: 'engineer_workshop', tier: 'riddle', status: 'construction', startedDay: s.day, doneDay: null, daysTotal: days });
  s.pendingConstruction.push({ building: 'engineer_workshop', daysLeft: days, daysTotal: days });
  diff.buildingsStarted.push('engineer_workshop');
  diff.story.workshop = true;
}

/**
 * Commenters name villagers: each new commenter (oldest comment first, one villager per person)
 * joins the queue; queued names go to the unnamed villagers with the lowest ids.
 * commenters: [{ author, name, at, wants?, asks?, vote?, call?, complains?, rebel?, brawl?, pie?, join? }] (call: a name asked for in the comment); blocked: { authors?: [], names?: [] }.
 */
function assignNames(s, commenters, blocked, diff, walkers = []) {
  const blockedAuthors = new Set(blocked.authors || []);
  const blockedNames = new Set((blocked.names || []).map((n) => String(n).toLowerCase().replace(/^@/, '')));
  const known = new Set(s.namedAuthors);
  diff.requests = [];
  diff.promoted = [];
  diff.renamed = [];
  diff.complaints = [];
  diff.rebels = []; // commenters talking of overthrowing the king (the pillory, stories.js)
  diff.answers = []; // scholars who answered the King's riddle right ("!answer ...", owner 2026-11-07; stories.js riddle)
  s.riddleSolvers ??= [];
  diff.joins = []; // guards whose commenter wrote "!join": entered for the next games at the Tournament Ground (stories.js)
  // owner 2026-10-29: the guards entered for the next games, emptied when a game is run (stories.js)
  s.gamesEntrants ??= [];
  s.eventEntrants ??= []; // owner 2026-11-23: football and the guild contest, any named villager who may take part
  const event = openEvent(s);
  // owner 2026-11-10: the kingdom's vote (stories.js `vote`): the comments since the crier asked, one vote for each commenter
  // (with a villager or not), counted until the crier reads the result (`state.voteTally`)
  const voting = s.storyArc?.id === 'vote' && s.storyArc.step === 'result', voted = new Set();
  if (voting) { diff.votes = { a: 0, b: 0 }; s.voteTally ??= { a: 0, b: 0 }; }
  // owner 2026-11-14: the trial (stories.js `trial`): the day of the verdict, the most likes on a comment each of the two
  // parties wrote since (null: none); only the count of likes is kept, never the comment
  const trialData = s.storyArc?.id === 'trial' && s.storyArc.step === 'verdict' ? s.storyArc.data : null;
  const parties = trialData ? { accused: s.names[trialData.accused?.id]?.author, accuser: s.names[trialData.accuser?.id]?.author } : null;
  if (parties) s.trialLikes ??= { accused: null, accuser: null };
  diff.coins = 0; // owner 2026-11-25: coins paid today (src/sim/coins.js)
  diff.gifts = 0; // owner 2026-12-01: gold given to the Treasury today ("!give", 1 each, src/sim/treasury.js)
  const gaveToday = new Set();
  diff.funded = null; // a goal the Treasury paid for today
  diff.signsBought = []; // villagers who bought a sign today ("!buy sign")
  diff.levelsBought = []; // owner 2026-12-02: trade levels bought today ("!upgrade", src/sim/levels.js)
  refreshTreasury(s);
  diff.newCommenters = 0; // people commenting for the first time (no story on busy days, stories.js)
  // names are untrusted: cleaned to letters, digits and . _ -, never one that reads like code or an instruction
  const valid = (raw) => { const n = cleanName(raw); return n && !isOffensive(n) && !looksLikeCode(raw) && !looksLikeCode(n) && !blockedNames.has(n.toLowerCase()) ? n : null; };
  // the goals the Treasury paid for give their jobs too (owner 2026-12-01)
  const avail = availableJobs(s.subscriberCount, s.funded);
  const villagerOf = (author) => Object.keys(s.names).find((id) => s.names[id].author === author);
  // a request sets the job if the kingdom has it, otherwise the villager is an apprentice until it does;
  // only the first job named counts (owner 2026-10-23: never a later one in its place)
  // owner 2026-11-15: an archer is a guard who always carries a bow (names[id].bow, the render's guards; requests.js 'archer')
  const applyRequest = (id, wants, at) => { // (`at`: when they wrote it, the order of the longer Short's scenes)
    const n = s.names[id];
    const archer = wants[0] === ARCHER;
    const want = archer || JOBS[wants[0]].earned ? 'guard' : wants[0]; // a Knight or a Cavalier is won, not asked for (a request saved before)
    if (archer) n.bow = true; else delete n.bow;
    const pick = avail.has(want) ? want : null;
    n.job = pick || 'apprentice';
    if (pick) delete n.wants; else n.wants = want;
    n.requestDay = s.day;
    if (s.villagers[id]) s.villagers[id].job = n.job;
    diff.requests.push({ id: Number(id), name: n.name, job: n.job, wanted: want, granted: !!pick, ...(at ? { at } : {}) });
  };
  // owner 2026-10-28: a Knight or a Cavalier is only won at the Tournament Ground's games (names[id].knightDay, cavalierDay);
  // the villagers who asked to be one before are guards
  for (const [id, n] of Object.entries(s.names)) {
    if (JOBS[n.wants]?.earned) n.wants = 'guard';
    if (!JOBS[n.job]?.earned || n[n.job + 'Day']) continue;
    n.job = 'guard';
    if (s.villagers[id]) s.villagers[id].job = 'guard';
  }
  // the jobs before today's comments: "a guard before today" (the games' "!join") and "a scholar before today" (the riddle's
  // "!answer") read them, not requestDay (owner 2026-11-24, day 40: a guard who wrote "I wish to join the joust", read as
  // asking for the job they already had, lost the "!join" written after it)
  const riddleNow = s.storyArc?.id === 'riddle' && s.storyArc.step === 'answer' ? s.storyArc.data?.riddle : null;
  const solves = (c, riddle) => (c.answers || []).includes(riddle) || (!!c.riddle && (c.guesses || []).includes(riddle));
  const jobBefore = Object.fromEntries(Object.keys(s.names).map((id) => [id, s.villagers[id]?.job ?? s.names[id].job]));
  for (const [k, c] of [...commenters].sort((a, b) => String(a.at).localeCompare(String(b.at))).entries()) {
    const at = c.at ? writtenOrder(s.day, k) : undefined;
    if (c.at && (!s.commentsSeen || c.at > s.commentsSeen)) s.commentsSeen = c.at;
    if (!c.author || blockedAuthors.has(c.author)) continue;
    { const v = villagerOf(c.author); walkers.push({ author: c.author, explorer: v !== undefined && jobBefore[v] === 'explorer', heading: c.heading, trade: !!c.trade, fight: !!c.fight }); }
    if (voting && (c.vote === 'a' || c.vote === 'b') && !voted.has(c.author)) { voted.add(c.author); diff.votes[c.vote] += 1; s.voteTally[c.vote] += 1; }
    if (parties) {
      const likes = Number.isSafeInteger(c.likes) && c.likes >= 0 ? c.likes : 0;
      for (const k of ['accused', 'accuser']) if (parties[k] && c.author === parties[k]) s.trialLikes[k] = Math.max(s.trialLikes[k] ?? 0, likes);
    }
    // owner 2026-11-13: a job only some commenters may have (the Diplomat, tiers.js `only`) is no request from anyone else
    // owner 2026-12-19: nobody asks to be an Explorer before the miles start (src/sim/explore.js)
    // owner 2026-12-29: nor is anything on the riddle's video, where an answer without "!answer" reads as a job (comments.js markRiddle)
    const said = (Array.isArray(c.wants) && !c.riddle ? c.wants : []).filter((j) => typeof j === 'string' && (j !== 'explorer' || exploreOn(s.date)) && (j === ARCHER || j === CRAFTSMAN || Object.hasOwn(JOBS, j)) && (j === ARCHER || j === CRAFTSMAN || !JOBS[j].only || JOBS[j].only.includes(c.author)));
    // "craftsman": the carpenter, but nothing for a villager who is a craftsman already (owner 2026-11-25)
    const craftsman = () => { const v = villagerOf(c.author); return v !== undefined && CRAFTS.includes(jobBefore[v]); };
    const wants = [...new Set(said.flatMap((j) => (j === CRAFTSMAN ? (craftsman() ? [] : ['carpenter']) : [j])))];
    const call = c.call ? valid(c.call) : null; // "call me Violet"
    if (known.has(c.author)) {
      // owner 2026-11-25: a gold coin for each new video a villager's commenter comes back to (src/sim/coins.js)
      if (payComment(s, c.author, c.video)) diff.coins += COIN_PER_VIDEO;
      // someone who already has a villager asks for a (new) job or a new name
      const id = villagerOf(c.author);
      const q = id === undefined ? s.nameQueue.find((n) => n.author === c.author) : null;
      // owner 2026-11-14: the day the commenter last wrote (the trial's parties are picked among the latest, stories.js)
      if (id !== undefined) s.names[id].seenDay = s.day; else if (q) q.seenDay = s.day;
      // owner 2026-12-01, the coin shop: "!give" to the Treasury, only from a commenter with a villager; owner 2026-12-02:
      // 1 gold, once a day for each commenter (Claude's call: more comments in a day do not give more)
      if (c.give && id !== undefined && !gaveToday.has(c.author)) { gaveToday.add(c.author); diff.gifts += donate(s, c.author, diff); }
      // "!buy sign": a sign with the name at the gate, once, for SIGN_PRICE gold (never on credit)
      if (c.buy === 'sign' && id !== undefined && s.names[id].sign === undefined && goldOf(s, c.author) >= SIGN_PRICE) {
        spend(s, c.author, SIGN_PRICE);
        s.names[id].sign = s.day;
        diff.signsBought.push(Number(id));
      }
      // owner 2026-12-02: "!upgrade", the next level of the villager's trade (one a day, the full price only)
      if (c.upgrade && id !== undefined) { const lv = buyLevel(s, id, c.author); if (lv) diff.levelsBought.push({ id: Number(id), level: lv }); }
      if (call && id !== undefined && s.names[id].name !== call) {
        diff.renamed.push({ id: Number(id), from: s.names[id].name, name: call });
        if (timelapseDay(s.day)) s.names[id].renamedDay = s.day; // (that video shows nobody: dayPeople.js, the next day)
        s.names[id].name = call;
        if (s.villagers[id]) s.villagers[id].name = call;
      } else if (call && q) q.name = call;
      // "I can't see myself": first in line for the next video (featured.js)
      if (c.complains && id !== undefined) { s.names[id].complainDay = s.day; diff.complaints.push({ id: Number(id), name: s.names[id].name, ...(at ? { at } : {}) }); }
      if (c.rebel && id !== undefined) { s.names[id].rebelDay = s.day; diff.rebels.push({ id: Number(id), name: s.names[id].name }); }
      else if (c.rebel && q) q.rebel = true;
      // owner 2026-11-17: asked for a fight in the tavern (stories.js `brawl`: one of the two who fight)
      if (c.brawl && id !== undefined) s.names[id].brawlDay = s.day; else if (c.brawl && q) q.brawl = true;
      // owner 2026-12-09: asked to be in the pie eating contest (stories.js `pies`: one of the three at the table)
      if (c.pie && id !== undefined) s.names[id].pieDay = s.day; else if (c.pie && q) q.pie = true;
      // "!join" (owner 2026-10-29): only a villager who was a guard before today enters the games, and is one still after
      // this comment's own request; never one made a guard today, never the Captain of the Guard. Owner 2026-11-01: only
      // in the comments on the announcement (the day before the results), so the list is empty for the next games
      // (and the Crusade, owner 2026-11-07: the comments on its call, the day before the quest)
      // (owner 2026-11-23: also the comments read on the day of a games' announcement the owner set, stories.js
      // `storyArc.owner`: the owner may ask for "!join" the day before in a pinned comment, as for the joust of day 39)
      const gameOpen = (s.storyArc?.id in GAMES && (s.storyArc.step === 'results' || (s.storyArc.step === 'announce' && s.storyArc.owner)))
        || (s.storyArc?.id === 'crusade' && s.storyArc.step === 'quest');
      // "!answer" (owner 2026-11-07): the comments on the riddle's day, from a villager who was a scholar before today and is
      // one still after this comment's own request; the first right answers come first (the comments are in time order)
      const riddle = riddleNow;
      const isScholar = () => (s.villagers[id]?.job ?? s.names[id].job) === 'scholar';
      // owner 2026-12-29: on the riddle's own video the word is enough, without "!answer"; and a villager who never chose a job wins too
      const solved = riddle && solves(c, riddle);
      const scholarBefore = id !== undefined && jobBefore[id] === 'scholar', noJobYet = () => !s.names[id].job && !s.names[id].wants;
      const isGuard = () => (s.villagers[id]?.job ?? s.names[id].job) === 'guard';
      const guardBefore = id !== undefined && jobBefore[id] === 'guard' && Number(id) !== s.guardCaptain;
      // (owner 2026-11-10: a villager who has a job changes it only when the comment asks, `asks` from requests.js; a
      // commenter made without it, in tests and test renders, asks)
      if (id !== undefined && wants.length && c.asks !== false) applyRequest(id, wants, at);
      else if (wants.length && q) q.wants = wants;
      if (c.join && gameOpen && guardBefore && isGuard() && !s.gamesEntrants.includes(Number(id))) {
        s.gamesEntrants.push(Number(id));
        diff.joins.push({ id: Number(id), name: s.names[id].name });
      }
      // owner 2026-11-23: "!join" for the match (anyone named) or the guild contest (a craftsman after this comment's own
      // request), on the comments of its announcement
      const job = s.villagers[id]?.job ?? s.names[id]?.job;
      if (c.join && event && id !== undefined && canEnter(event, job) && !s.eventEntrants.includes(Number(id))) {
        s.eventEntrants.push(Number(id));
        diff.joins.push({ id: Number(id), name: s.names[id].name, event });
      }
      if (solved && id !== undefined && ((scholarBefore && isScholar()) || noJobYet()) && !s.riddleSolvers.includes(Number(id))) {
        s.riddleSolvers.push(Number(id));
        diff.answers.push({ id: Number(id), name: s.names[id].name });
      }
      continue;
    }
    const name = call || valid(c.name);
    if (!name) continue;
    known.add(c.author);
    s.namedAuthors.push(c.author);
    payComment(s, c.author, c.video, { first: true }); // 100 gold to start
    diff.newCommenters += 1;
    s.nameQueue.push({ name, author: c.author, seenDay: s.day, ...(at ? { at } : {}), ...(wants.length ? { wants } : {}), ...(c.rebel ? { rebel: true } : {}), ...(c.brawl ? { brawl: true } : {}), ...(c.pie ? { pie: true } : {}), ...(c.join && event ? { join: true } : {}), ...(riddleNow && solves(c, riddleNow) ? { solved: s.day } : {}) });
  }
  // names blocked after they were given are taken back
  for (const [id, n] of Object.entries(s.names)) {
    if (blockedAuthors.has(n.author) || blockedNames.has(n.name.toLowerCase())) {
      delete s.names[id];
      if (s.villagers[id]) { s.villagers[id].name = null; s.villagers[id].job = jobFor(s.seed, Number(id)); }
    }
  }
  s.nameQueue = s.nameQueue.filter((n) => !blockedAuthors.has(n.author) && !blockedNames.has(n.name.toLowerCase()));
  for (const v of s.villagers) {
    if (!s.nameQueue.length) break;
    if (s.names[v.id]) continue;
    const { wants, rebel, brawl, pie, join, solved, at, ...n } = s.nameQueue.shift();
    s.names[v.id] = { ...n, day: s.day, ...(rebel ? { rebelDay: s.day } : {}), ...(brawl ? { brawlDay: s.day } : {}), ...(pie ? { pieDay: s.day } : {}) };
    if (rebel) diff.rebels.push({ id: v.id, name: n.name });
    // a newcomer who solved today's riddle and asked for no job (owner 2026-12-29)
    if (solved === s.day && !n.job && !wants?.length) { s.riddleSolvers.push(v.id); diff.answers.push({ id: v.id, name: n.name }); }
    if (n.job) v.job = n.job; // a named villager who left and came back keeps the job they chose
    if (typeof wants === 'string') s.names[v.id].wants = wants; // still an apprentice
    else if (wants?.length) applyRequest(v.id, wants, at);
    v.name = n.name;
    // a newcomer's "!join" (owner 2026-11-23: everyone may play): entered once named, if the event still takes entries
    if (join && openEvent(s) && canEnter(openEvent(s), v.job) && !s.eventEntrants.includes(v.id)) { s.eventEntrants.push(v.id); diff.joins.push({ id: v.id, name: n.name, event: openEvent(s) }); }
    diff.named.push({ id: v.id, name: n.name, job: v.job, house: v.house, ...(at ? { at } : {}) });
    const added = diff.added.find((a) => a.id === v.id);
    if (added) { added.name = n.name; added.job = v.job; }
  }
  // apprentices whose job has just been unlocked are promoted
  for (const [id, n] of Object.entries(s.names)) {
    if (n.job !== 'apprentice' || !n.wants || !avail.has(n.wants)) continue;
    n.job = n.wants;
    delete n.wants;
    if (s.villagers[id]) s.villagers[id].job = n.job;
    diff.promoted.push({ id: Number(id), name: n.name, job: n.job });
    if (timelapseDay(s.day)) n.promotedDay = s.day;
  }
}

// The Noble Quarter (owner 2026-10-22): once the University is begun, these newcomers live in the finer
// houses on the wide plots below the castle (world.js finePlots), and nobody else does.
const FINE_JOBS = new Set(['merchant', 'knight', 'scholar', 'physician', 'bishop', 'taxcollector']);
const FINE_CAPACITY = 8; // three storeys

function findHome(s, w, id, day, diff, getScan, setScan, byId) {
  const reopen = (h) => {
    if (h.status === 'ruin') {
      h.capacity = Math.max(h.capacity, h.fine ? FINE_CAPACITY : houseCapacity(id + 1));
      h.rebuiltDay = day;
      diff.housesRebuilt.push(h.id);
    } else diff.housesReoccupied.push(h.id);
    h.status = 'occupied';
    delete h.abandonedDay;
    delete h.ruinDay;
    return h;
  };
  const newHouse = (plot, capacity) => {
    const { x, z, y, yMin, hw, hd, rot, facing, road, fine } = plot;
    s.plots.push({ id: plot.id, x, z, y, yMin, hw, hd, rot, facing, road, ...(fine ? { fine } : {}) });
    const h = { id: s.houses.length, plot: plot.id, capacity, status: 'occupied', builtDay: day, occupants: [], ...(fine ? { fine } : {}) };
    s.houses.push(h);
    byId.set(h.id, h);
    diff.housesBuilt.push(h.id);
    return h;
  };
  if (FINE_JOBS.has(mergedJob(s.names[id]?.job ?? jobFor(s.seed, id))) && s.buildings.some((b) => b.id === 'university')) {
    const h = s.houses.find((h) => h.fine && h.status === 'occupied' && h.occupants.length < h.capacity)
      || s.houses.find((h) => h.fine && h.status !== 'occupied');
    if (h) return h.status === 'occupied' ? h : reopen(h);
    const plot = nextFinePlot(s, w);
    if (plot) return newHouse(plot, FINE_CAPACITY);
  }
  // a) a lived-in house with a free bed
  for (let i = getScan(); i < s.houses.length; i++) {
    const h = s.houses[i];
    if (h.status === 'occupied' && h.occupants.length < h.capacity && !h.fine) { setScan(i); return h; }
  }
  setScan(s.houses.length);
  // b) an abandoned house is re-occupied, c) then ruins are rebuilt, before any new plot.
  for (const status of ['abandoned', 'ruin']) {
    const h = s.houses.find((h) => h.status === status && !h.fine);
    if (h) {
      setScan(Math.min(getScan(), s.houses.indexOf(h)));
      return reopen(h);
    }
  }
  // d) once the Second Wall is begun, a house inside it gets another storey before any new plot is used
  // (owner 2026-10-22: the town grows upward inside the walls before it spreads beyond them)
  const up = raiseHouse(s, day, diff);
  if (up) { setScan(Math.min(getScan(), s.houses.indexOf(up))); return up; }
  // e) a new house on the next free plot
  const plot = nextFreePlot(s, w);
  if (!plot) {
    // Every plot is used: squeeze into the least crowded house (never crash the daily run).
    return s.houses.reduce((a, b) => (b.occupants.length / b.capacity < a.occupants.length / a.capacity ? b : a));
  }
  return newHouse(plot, houseCapacity(id + 1));
}

/** The next wide plot of the Noble Quarter (s.nextFine), or null once all are used. */
function nextFinePlot(s, w) {
  const i = s.nextFine ?? 0;
  if (!w.finePlots[i]) return null;
  s.nextFine = i + 1;
  return w.finePlots[i];
}

const MAX_FLOORS = 3;
const FLOOR_ROOM = 2; // villagers a new storey makes room for
const INSIDE = new WeakMap(); // per wall route: plot id -> inside the walls

/** The lowest house inside the Second Wall gets one more storey (diff.housesRaised); null when none can. */
function raiseHouse(s, day, diff) {
  if (!s.wall2) return null;
  if (!INSIDE.has(s.wall2)) INSIDE.set(s.wall2, new Map());
  const inside = INSIDE.get(s.wall2);
  const plots = new Map(s.plots.map((p) => [p.id, p]));
  let best = null, bestF = MAX_FLOORS;
  for (const h of s.houses) {
    if (h.status !== 'occupied') continue;
    const f = houseFloors(s.seed, h);
    if (f >= bestF) continue;
    const p = plots.get(h.plot);
    if (!p) continue;
    if (!inside.has(p.id)) inside.set(p.id, insideWall2(s.wall2.pts, p.x, p.z, undefined, world(s.seed)));
    if (!inside.get(p.id)) continue;
    best = h; bestF = f;
  }
  if (!best) return null;
  best.cap0 ??= best.capacity;
  best.floors = bestF + 1;
  best.capacity += FLOOR_ROOM;
  best.raisedDay = day;
  if (!diff.housesRaised.includes(best.id)) diff.housesRaised.push(best.id);
  return best;
}

/**
 * The next plot for a new house in the order the town grows, never one on the Second Wall's route.
 * `s.nextPlot` is where to look next (plots before it are used or lie on the wall). From 2026-10-23 (owner: houses
 * closer together, more plots) new houses take the dense plots (`s.plotsV` 2, `s.nextDense`), passing over the
 * ones a standing house already covers.
 */
function nextFreePlot(s, w) {
  if (s.plotsV === 2) {
    const wall = s.wall2 ? blockersOf(w, s.wall2) : [];
    const built = new SpatialHash(40);
    for (const p of s.plots) built.insert(obbAabb(p), p);
    const taken = (p) => wall.some((b) => obbOverlap(b, p)) || [...built.query(obbAabb(p))].some((q) => obbOverlap(p, q));
    let i = s.nextDense ?? 0;
    while (w.densePlots[i] && taken(w.densePlots[i])) i++;
    s.nextDense = i + 1;
    const p = w.densePlots[i];
    if (!p) return null;
    const { id, x, z, y, yMin, hw, hd, rot, facing, road } = p;
    return { id, x, z, y, yMin, hw, hd, rot, facing, road };
  }
  let i = s.nextPlot ?? s.plots.length;
  const wall = s.wall2 ? blockersOf(w, s.wall2) : [];
  while (w.plots[i] && wall.some((b) => obbOverlap(b, w.plots[i]))) i++;
  s.nextPlot = i + 1;
  const p = w.plots[i];
  if (!p) return null;
  const { id, x, z, y, yMin, hw, hd, rot, facing, road } = p;
  return { id, x, z, y, yMin, hw, hd, rot, facing, road };
}

const BLOCKERS = new WeakMap();
function blockersOf(w, wall2) {
  if (!BLOCKERS.has(wall2)) BLOCKERS.set(wall2, wallBlockers(w, wall2.pts));
  return BLOCKERS.get(wall2);
}

/**
 * Once the Second Wall is begun: plan its route round today's houses, and move any house still in its way
 * to the next free plot (diff.housesMoved). Also used for saves from before the route was planned, and
 * every day after, so a house the wall's towers or gates come to stand on (a change to wallLayout) moves too.
 */
export function ensureWall2(s, w = world(s.seed), diff = null) {
  if (!s.buildings.some((b) => b.id === 'wall2')) return;
  s.wall2 ??= planWall2(w, s);
  // routes planned before the wall kept off the fields (owner 2026-10-22) are planned again, once
  if (crossesFields(w, s.wall2.pts)) s.wall2 = planWall2(w, s);
  const wall = blockersOf(w, s.wall2);
  for (const [k, p] of s.plots.entries()) {
    if (!wall.some((b) => obbOverlap(b, p))) continue;
    const to = nextFreePlot(s, w);
    if (!to) break;
    s.plots[k] = to;
    for (const h of s.houses) if (h.plot === p.id) { h.plot = to.id; diff?.housesMoved?.push({ house: h.id, from: p.id, to: to.id }); }
  }
}

export function nextGoal(population, unlocked = []) {
  const t = TIERS.find((t) => population < t.at && !unlocked.includes(t.id));
  if (!t) return null;
  const goal = t.goal || `the ${JOBS[t.unique[0]].label} arrives`;
  return { tier: t.id, at: t.at, remaining: t.at - population, goal, title: t.title };
}

export { TIERS, BUILDINGS, JOBS };
