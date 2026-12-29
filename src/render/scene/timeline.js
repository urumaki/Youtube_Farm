// The 30-second shot plan, computed from the day's diff. evaluate(t) gives camera pose, light phase,
// construction progress, visible labels and overlay state. Pure function of (plan, t).
import * as THREE from 'three';
import { BUILDINGS, JOBS, tavernScene } from '../../sim/tiers.js';
import { CASTLE } from '../../sim/world.js';
import { tagSub } from '../../sim/requests.js';
import { pieceName, levelVariant } from './levels.js'; // owner 2026-12-02: the owner's trade title, "Apprentice Judge · at 3,400"
import { rankOf } from '../../sim/levels.js'; // owner 2026-12-14: a guard's rank
import { NIGHT_STORIES, storyCue } from './stories/index.js';
import { splitOf } from './split.js'; // owner 2026-12-22: the event in two parts
import { leadSeconds } from '../../audio/narration.js';
import { stepKey, versionOf } from '../../sim/stories.js';
import { RAID_SHOTS } from './stories/raid.js';
import { joustShots } from './stories/grandjoust.js';
import { DAY_SHOTS } from './stories/dayinlife.js';
import { ESCAPE_SHOTS } from './stories/escape.js';
import { ECLIPSE_SHOTS } from './stories/eclipse.js';
import { CRUSADE_SHOTS } from './stories/crusade.js';
import { AMBUSH_SHOTS } from './stories/ambush.js';
import { FOOTBALL_SHOTS } from './stories/football.js';
import { FALCONER_SHOTS } from './stories/falconer.js';
import { LESSON_SHOTS } from './stories/lesson.js';
import { GUILD_SHOTS } from './stories/guild.js';
import { TREASURE_SHOTS } from './stories/treasure.js';
import { SMUGGLER_SHOTS } from './stories/smugglers.js';
// owner 2026-12-21: the second versions (versionOf in src/sim/stories.js)
import { MATCH2 } from './stories/footballPig.js';
import { LAKE_SHOTS } from './stories/treasureLake.js';
import { DEN_SHOTS } from './stories/crusadeDen.js';
import { GOOSE_SHOTS } from './stories/lessonGoose.js';
import { LATE_SHOTS } from './stories/dayLate.js';
import { BARREL_SHOTS } from './stories/escapeBarrels.js';
import { FAIR_SHOTS } from './stories/eclipseFair.js';
import { THIEF_SHOTS } from './stories/falconThief.js';
// owner 2026-11-23: the four events that take the whole video on some of their days (by step), and the light of the usual
// wide shot after them
const EVENT_SHOTS = { football: [{ match: FOOTBALL_SHOTS, match2: MATCH2 }, 0.25], guild: [{ contest: GUILD_SHOTS }, 0.25], treasure: [{ ...TREASURE_SHOTS, ...LAKE_SHOTS }, 0.25], smugglers: [SMUGGLER_SHOTS, 0.3],
  falconer: [{ day: FALCONER_SHOTS, day2: THIEF_SHOTS }, 0.1], lesson: [{ day: LESSON_SHOTS, day2: GOOSE_SHOTS }, 0.1] }; // owner 2026-12-14: one day, no steps ('day')
import { BRAWL_SECONDS } from './stories/brawl.js';
import { PAYDAY_SECONDS } from './stories/payday.js';
import { ISLAND_SECONDS } from './stories/island.js';
import { orderShots, expectedTimes } from './longPlan.js';
import { pickFeatured, shotCount, featuredPeople } from '../../sim/featured.js';
import { rand01 } from '../../sim/prng.js';
import { BAKEHOUSE_VARIANTS } from './bakery.js';
import { VARIANTS, AWAY_VARIANTS, NIGHT_VARIANTS, pickVariant, sceneReady, POV_ON, archerOf } from '../../sim/scenes.js';

export const DURATION = 30;
// the wide shot with the goal and the end credits is short so the daily update keeps the time; owner 2026-12-04: the end
// (wide shot and call to action) started at 0:23 and lasted too long, it starts at 0:25 (wide 2.8 s, call to action 2.2 s)
const HOOK = 2, UPDATE_END = 25, WIDE_END = 27.8;
// when the shots end (update), when the wide shot ends (wide) and the video's end: a longer Short (src/sim/long.js) has its own
const CLOCK = { update: UPDATE_END, wide: WIDE_END, end: DURATION };
// the whole-video events' shot tables (stories/*.js) were timed for the old end at 23.5 s: one that ends there is stretched to
// end at UPDATE_END (and its narration's own times with it, narration.js ownSentences); one that runs to the end stays
const OLD_UPDATE_END = 23.5;
const CARAVAN_SECONDS = 4.5, STORY_SECONDS = 4.5;
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// the scenes of each job and the ones away from the croft live in the simulation, which picks the day's
// scenes (src/sim/scenes.js); older saves without `diff.scenes` pick them here
export { VARIANTS, AWAY_VARIANTS, pickVariant };
// scenes inside a building (the baker's bakehouse, bakery.js; the chimney sweep's room, room.js): own camera, a hard cut
// in and out
export const indoorScene = (job, variant) => (job === 'baker' && BAKEHOUSE_VARIANTS.has(variant)) || (job === 'chimneysweep' && variant === 'house') ||
  (job === 'scholar' && variant === 'lecture') || ((job === 'librarian' || job === 'judge') && variant === 'library') || dungeonScene(variant) || mineScene(variant) || courtScene(job, variant);
// the courtroom of the Hall of Justice (owner 2026-11-14, court.js): the Judge at the bench
export const courtScene = (job, variant) => job === 'judge' && (variant === 'hearing' || variant === 'verdict');
// the Dungeon under the castle (owner 2026-11-04, dungeon.js): a guard with a torch past the cells, or a prisoner in his cell
export const dungeonScene = (variant) => variant === 'dungeon' || variant === 'cell';
// inside the Mine (owner 2026-11-10, mine.js): the miner at a seam in a timbered gallery
export const mineScene = (variant) => variant === 'gallery';
// the innkeeper or brewer behind the bar of the tavern, or the bard in its corner (tavern.js): own camera, a hard cut in
// and out, the room's lamps
export const barScene = (variant) => variant === 'inside' || variant === 'inn';
// the croft shots move the camera in different ways, never the same way twice in a row
export const CAM_STYLES = ['push', 'reveal', 'orbit', 'low'];

/**
 * The shots of the day and their times. `times` (a longer Short, diff.long, once its voice is made; src/audio/timing.js): { shots: [{ t0, t1 }], clock,
 * skip? }, the shots in the order this function gave them the first time, less those of `skip` (scenes that could not be built).
 */
export function makePlan({ state, diff, houses, animated, buildings, castle, maxTargets = 7, times = null }) {
  const long = !!diff.long;
  if (long) maxTargets = 99;
  const targets = [];
  const addedByHouse = new Map();
  for (const a of diff.added) if (!addedByHouse.has(a.house)) addedByHouse.set(a.house, a);
  const jobLabel = (j) => JOBS[j]?.label || j;
  // the night raid takes the whole video (owner 2026-10-30): its shots one after the other with hard cuts, no hook; the
  // second day ends with the usual wide shot and call to action, the first runs to the end. So does the Grand Joust (owner
  // 2026-11-01): the riders, the champion's three bouts, the crowning, the new Knight, the bracket drawn over them
  // A villager's day (owner 2026-11-01, dayinlife.js) too, but it keeps the counter and the day line at the start (`stats`)
  // and stays in daylight unless a shot says otherwise
  // The Dungeon escape and the eclipse (owner 2026-11-05, escape.js, eclipse.js) keep the counter and the day line too, and
  // end at 23.5 s (UPDATE_END since 2026-12-04) with the usual wide shot, goal and call to action (in the light of their own day: `dusk`)
  // and the Crusade's quest (owner 2026-11-07, crusade.js), its second day; owner 2026-12-05: and its third ('home'), the
  // quest running to the end (a cliffhanger)
  // owner 2026-11-13: both days of the ambush in the forest (ambush.js); the first runs to the end (the cliffhanger)
  const crusade = diff.story?.id === 'crusade' ? { ...CRUSADE_SHOTS, ...DEN_SHOTS }[stepKey(diff.story)] : null;
  const OWN = diff.story?.id === 'crusade' ? (crusade ? [crusade, 0.3] : null)
    : diff.story?.id === 'ambush' ? (AMBUSH_SHOTS[stepKey(diff.story)] ? [AMBUSH_SHOTS[stepKey(diff.story)], 0.25] : null)
    : EVENT_SHOTS[diff.story?.id] ? (EVENT_SHOTS[diff.story.id][0][stepKey(diff.story)] ? [EVENT_SHOTS[diff.story.id][0][stepKey(diff.story)], EVENT_SHOTS[diff.story.id][1]] : null)
    : { escape: [versionOf(diff.story) ? BARREL_SHOTS : ESCAPE_SHOTS, 0.45], eclipse: [versionOf(diff.story) ? FAIR_SHOTS : ECLIPSE_SHOTS, 0.3] }[diff.story?.id];
  const day = diff.story?.id === 'dayinlife' ? versionOf(diff.story) && diff.story.job === 'scholar' ? LATE_SHOTS : DAY_SHOTS[diff.story.job] : OWN ? OWN[0] : null;
  const ownShots = diff.story?.id === 'raid' ? RAID_SHOTS[stepKey(diff.story)] : diff.story?.id === 'joust' && diff.story.step === 'results' && diff.story.rounds ? joustShots(diff.story) : day;
  if (ownShots) {
    const k = ownShots.at(-1)[2] === OLD_UPDATE_END ? UPDATE_END / OLD_UPDATE_END : 1;
    const own = ownShots.map(([shot, t0, t1]) => [shot, t0 * k, t1 * k]).map(([shot, t0, t1]) => ({
      kind: 'event', id: `${diff.story.id}_${shot}`, story: { ...diff.story, shot, ...(shot === 'crown' ? { step: 'crown' } : {}) }, pos: castle.keep.clone(), radius: 12, front: 0,
      label: null, labels: [], cut: true, t0, t1, ...(diff.story.rounds ? { bracket: bracketAt(diff.story, shot) } : {}),
    }));
    // owner 2026-12-29: in a longer Short the day's people come after them
    if (long) targets.push(...own.map((t) => ({ ...t, story: { ...t.story }, whole: true, table: [t.t0, t.t1] })));
    else return { targets: own, ...kingdomBox(houses), story: null, dusk: OWN ? OWN[1] : day ? 0 : 0.8, start: 0, end: own.at(-1).t1, takeover: true, stats: !!day, clock: { ...CLOCK } };
  }
  // Days with named villagers follow the owner's order: the caravan opens the video (no castle hook),
  // then a few seconds of new buildings, then the named villagers at work. New houses are not shown
  // one by one on those days (they still appear finished in the town and in the wide shot).
  const people = (diff.named || []).length > 0 || Object.keys(state.names || {}).length > 0;
  const maxBuildings = people ? 2 : 3;
  // 1) buildings unlocked or finished today: a new building is the day's headline
  // (the Engineers' Workshop begun by the riddle's new Engineers first: it follows the crier, owner 2026-11-07)
  const workshop = diff.story?.workshop ? ['engineer_workshop'] : [];
  for (const id of [...workshop, ...diff.buildingsStarted, ...diff.buildingsCompleted]) {
    const it = buildings.items[id];
    if (!it || targets.some((t) => t.id === id) || targets.length >= maxBuildings) continue;
    const SMALL = ['crier_stand', 'pillory', 'tailor_stall', 'physician_booth', 'potter_stall', 'cobbler_stall', 'apiary', 'dungeon'];
    const big = ['cathedral', 'palace', 'tournament', 'harbor', 'wall2', 'university', 'colossus', 'townhall', 'stone_bridge'].includes(id);
    targets.push({
      kind: 'building', id, pos: it.focus.clone(), radius: big ? 70 : SMALL.includes(id) ? 13 : id === 'engineer_workshop' ? 15 : 30, front: (it.lot?.rot ?? 0) + Math.PI / 2,
      label: { title: BUILDINGS[id].label.replace(/^the /, 'The '), sub: diff.buildingsCompleted.includes(id) ? 'Completed!' : 'Construction begins' },
      completed: diff.buildingsCompleted.includes(id), crew: big ? 5 : SMALL.includes(id) ? 3 : 4,
      weight: people ? 0.9 : 1, // "a few seconds" each when the caravan and the workers share the video
    });
  }
  // houses inside the Second Wall that got another storey today (owner 2026-10-22): one shot of the new
  // storey going up under its roof
  const raised = (diff.housesRaised || []).filter((id) => animated.get(id)?.raised);
  if (raised.length) {
    const id = raised[0], a = animated.get(id), n = diff.housesRaised.length;
    targets.push({
      kind: 'house', id, raised: true, pos: a.mid.clone(), labelPos: a.top.clone(), radius: 22, front: a.shape.rot + (a.shape.side > 0 ? -Math.PI / 2 : Math.PI / 2),
      label: { title: 'Building upward', sub: n === 1 ? 'A house gets a new storey' : `${n} houses get a new storey` }, extra: 0, weight: people ? 0.9 : 1,
    });
  }
  // 2) the caravan of villagers named today, then a few named villagers at work
  const today = diff.named || [];
  const wholeVideo = long && ownShots;
  if (today.length) targets.unshift({ kind: 'caravan', id: 'caravan', pos: new THREE.Vector3(), radius: 14, front: 0, label: null, labels: [], weight: 2.8, count: today.length });
  // the day's story event (bandits, a quarrel, merchants, Halloween...) comes right after the caravan
  if (diff.story && !wholeVideo) {
    const night = NIGHT_STORIES.has(diff.story.id);
    targets.splice(today.length ? 1 : 0, 0, {
      kind: 'event', id: storyCue(diff.story), story: diff.story, pos: (buildings.items.market || buildings.items.well)?.focus.clone() ?? castle.keep.clone(),
      // a hard cut in and out ("meanwhile..."): no high flight over the town, and dusk scenes change the light
      // the King's riddle is read out in full (owner 2026-11-07): a longer shot (`seconds`); the brawl in the tavern too (11 s,
      // owner 2026-11-17: its slow motion and its cuts, brawl.js)
      radius: 12, front: 0, label: null, labels: [], weight: 2, seconds: diff.story.id === 'riddle' && diff.story.step !== 'answer' ? 9.5 : diff.story.id === 'vote' ? (diff.story.step === 'result' ? 6 : 7.5) : diff.story.id === 'brawl' ? BRAWL_SECONDS : diff.story.id === 'payday' ? PAYDAY_SECONDS : diff.story.id === 'island' ? ISLAND_SECONDS : diff.story.id === 'pardon' || diff.story.id === 'explore' ? 6 : diff.story.id === 'appletheft' ? 11 : diff.story.id === 'honeyhunt' ? 10 : ['dream', 'oath', 'armsschool', 'sleepyguard', 'siege', 'seastorm', 'lastvoyage', 'passing', 'traders', 'banditcamp'].includes(diff.story.id) ? 9 : diff.story.id === 'pies' && diff.story.step !== 'announce' ? 7 : diff.story.id === 'news' ? ((diff.story.places?.length || 1) === 1 ? 6 : 2.6 * diff.story.places.length) : undefined, cut: true, phase: night ? 1 : undefined,
    });
    // the results of a game at the Tournament Ground: right after it, the King gives the winner their title in the throne
    // room (owner 2026-10-28, stories/throne.js)
    // a new Noble (owner 2026-11-07): right after the throne room, their new manor and its sign (stories/manor.js)
    if (diff.story.id === 'noble') {
      targets.splice(today.length ? 2 : 1, 0, {
        kind: 'event', id: 'noble_manor', story: { ...diff.story, step: 'manor' }, pos: castle.keep.clone(),
        radius: 12, front: 0, label: null, labels: [], weight: 1.8, cut: true,
      });
    }
    // the King's pardon (owner 2026-12-14): right after the informant runs off, the gold for the pardoned (stories/pardon.js)
    if (diff.story.id === 'pardon') {
      targets.splice(today.length ? 2 : 1, 0, {
        kind: 'event', id: 'pardon_gold', story: { ...diff.story, step: 'gold' }, pos: castle.keep.clone(),
        radius: 12, front: 0, label: null, labels: [], weight: 1.8, cut: true, seconds: 5,
      });
    }
    // the Explorers' discovery (owner 2026-12-19): right after the zone's set, the King's map (stories/explore.js)
    if (diff.story.id === 'explore') {
      targets.splice(today.length ? 2 : 1, 0, {
        kind: 'event', id: 'explore_map', story: { ...diff.story, step: 'map' }, pos: castle.keep.clone(),
        radius: 12, front: 0, label: null, labels: [], weight: 1.8, cut: true, seconds: 7,
      });
    }
    if (diff.story.step === 'results' && ['race', 'joust'].includes(diff.story.id)) {
      targets.splice(today.length ? 2 : 1, 0, {
        kind: 'event', id: `${diff.story.id}_crown`, story: { ...diff.story, step: 'crown' }, pos: castle.keep.clone(),
        radius: 12, front: 0, label: null, labels: [], weight: 1.8, cut: true,
      });
    }
  }
  // owner 2026-12-01, the coin shop: the signs bought with gold, one short shot each after the story (stories/sign.js)
  for (const sg of diff.signs || []) {
    targets.push({ kind: 'event', id: `sign_${sg.id}`, sign: true, story: { id: 'sign', sign: sg }, pos: castle.keep.clone(), radius: 12, front: 0, label: null, labels: [], weight: 1, seconds: 3.6, cut: true });
  }
  const INTEREST = ['blacksmith', 'toolsmith', 'woodcutter', 'baker', 'stonemason', 'fisherman', 'carpenter', 'miller', 'guard', 'knight', 'farmer', 'peasant'];
  // requests granted today come first ("you asked, the Lord granted"), then the newest names
  const asked = (n) => (n.requestDay === state.day ? 1 : 0);
  const named = Object.entries(state.names || {}).map(([id, n]) => ({ id: Number(id), ...n, job: state.villagers[Number(id)]?.job }))
    .filter((n) => n.id < state.villagers.length)
    .sort((a, b) => asked(b) - asked(a) || (b.day ?? 0) - (a.day ?? 0) || (INTEREST.indexOf(a.job) + 1 || 99) - (INTEREST.indexOf(b.job) + 1 || 99) || a.id - b.id);
  // the tavern interior closes the "at work" part when the tavern stands: named innkeepers and brewers
  // serve behind the bar, other named villagers drink at the tables
  // (not within three days of the last time: diff.scenes, src/sim/scenes.js)
  const scenes = diff.scenes || null;
  // owner 2026-12-25: nobody in two shots (the newcomer asleep in the front pew at 9 s came with the caravan at 14 s): today's
  // newcomers and the story's people sit in no pew and at no table, unless too few others are left
  const ofDay = new Set(long ? [...featuredPeople(diff.featured), ...(diff.group || [])].map((p) => p.id) : []); // each has a scene of their own, or a place in the group
  const elsewhere = new Set([...today, ...(diff.story?.cast || []), ...[...ofDay].map((id) => ({ id }))].map((n) => n?.id));
  const free = (list) => { const rest = list.filter((n) => !elsewhere.has(n.id)); return rest.length >= 6 ? rest : list; };
  const tavern = people && named.length > 0 && buildings.items.tavern && (scenes ? scenes.tavern : tavernScene(state));
  const keepers = tavern ? named.filter((n) => (n.job === 'innkeeper' || n.job === 'brewer') && !ofDay.has(n.id)).slice(0, 2) : [];
  // or the church interior (owner 2026-10-23): named villagers praying in the pews, the priest or bishop at the altar
  const church = people && named.length > 0 && scenes?.church && buildings.items[scenes.church] ? scenes.church : null;
  const clergy = church ? named.filter((n) => (n.job === 'priest' || n.job === 'bishop') && !elsewhere.has(n.id)).sort((a, b) => (b.job === (church === 'cathedral' ? 'bishop' : 'priest')) - (a.job === (church === 'cathedral' ? 'bishop' : 'priest'))).slice(0, 2) : [];
  // who is shown at work comes from the simulation (src/sim/featured.js): today's named villagers first,
  // never yesterday's jobs again, one per job; older saves fall back to the same rule without yesterday
  // a shot can show two villagers: the guest visits the host at work (src/render/scene/visit.js)
  const featured = diff.featured || pickFeatured(state);
  // owner 2026-12-02, trade levels: a villager bought a level yesterday (diff.levels, src/sim/levels.js): a short shot of
  // them at work with the new piece, after the signs, the level and the piece on the banner; not at work again today
  const levelIds = new Set();
  // in the order of diff.levels, the narrator's order (owner 2026-12-11: days 56-57 inserted each one before the last, and the
  // narrator spoke of the peel over the guard's spear)
  let levelAt = targets.findLastIndex((t) => t.kind === 'event' || t.kind === 'caravan') + 1;
  for (const lv of diff.levels || []) {
    const n = named.find((x) => x.id === lv.id), piece = pieceName(lv.job, lv.level);
    if (!n || !piece) continue;
    // (null: the trade's first scene. Owner 2026-12-26: it was taken for "no scene", so the levels of twenty-three trades, the adviser of
    // day 72 first, were told by the narrator and never shown)
    const variant = levelVariant(lv.job, lv.level, (x) => sceneReady(state, x, lv.job));
    levelIds.add(n.id);
    const castleShot = AWAY_VARIANTS.has(variant), indoor = indoorScene(lv.job, variant);
    targets.splice(levelAt++, 0, {
      kind: 'villager', id: n.id, job: n.job, sceneJob: lv.job, variant, pos: new THREE.Vector3(), labelPos: new THREE.Vector3(), radius: 6.1, front: 0,
      label: { title: n.name, sub: tagSub(n) }, work: null, weight: 1, seconds: 3.6, cut: true, cutIn: true, interior: indoor,
      camStyle: castleShot || indoor ? null : 'orbit', banner: `Level ${lv.level}${rankOf(lv.job, lv.level) ? ` · ${rankOf(lv.job, lv.level)}` : ''}: ${piece}`, levelUp: { level: lv.level, piece },
      labels: [], keepLabel: true, // the banner shows with `labels` (overlay.js), the big name tag with `keepLabel`
    });
  }
  const shots = featured.map((f) => ({ f, n: named.find((n) => n.id === f.id), g: f.with ? named.find((n) => n.id === f.with.id) : null }))
    .filter(({ n, g }) => n && !keepers.includes(n) && !clergy.includes(n) && !levelIds.has(n.id) && !(g && levelIds.has(g.id)))
    .slice(0, long ? undefined : tavern || church || people ? shotCount(featured, tavern || church) : Math.min(3, Math.max(2, maxTargets - targets.length - 2)));
  const atWork = shots.flatMap(({ n, g }) => (g ? [n, g] : [n])); // everyone on screen at work
  const camFrom = Math.floor(rand01(state.seed, 'camstyle', state.day) * CAM_STYLES.length);
  const usedVariants = new Set();
  let crofts = 0;
  // the winner of the guards' tournament is the Captain of the Guard (owner 2026-10-25, state.guardCaptain)
  const jobSub = (n) => (n.id === state.guardCaptain && n.job === 'guard' ? 'Captain of the Guard' : tagSub(n));
  for (const { f, n, g } of shots) {
    const apprentice = n.job === 'apprentice' && n.wants;
    const sceneJob = apprentice ? n.wants : n.job;
    // a host with a guest stays at home (the castle scenes have no croft to walk into)
    const variant = scenes && n.id in scenes.variants ? scenes.variants[n.id] : pickVariant(sceneJob, state.seed, state.day, n.id, usedVariants, { croft: !!g, ready: (v) => sceneReady(state, v, sceneJob), bow: archerOf(state, n.id, sceneJob) });
    if (variant) usedVariants.add(variant);
    // through the villager's own eyes, at work or on a walk down the street (owner 2026-10-29, diff.scenes.pov)
    const pov = (POV_ON || scenes?.pov?.forced) && scenes?.pov?.id === n.id && !(g && scenes.pov.mode === 'stroll') ? scenes.pov.mode : null;
    const castleShot = AWAY_VARIANTS.has(variant) && !pov;
    const indoor = (indoorScene(sceneJob, variant) || barScene(variant)) && !pov;
    targets.push({
      kind: 'villager', id: n.id, job: n.job, sceneJob, variant, ...(f.rota ? { rota: true } : {}), ...(long ? { slot: f.part } : {}), pos: new THREE.Vector3(), labelPos: new THREE.Vector3(), radius: 6.1, front: 0,
      // a hard cut into each villager (a flight down into a croft only shows roofs and grass)
      label: { title: n.name, sub: jobSub(n) }, work: null, weight: g ? 1.45 : 1.1, cut: castleShot || indoor || !!pov, cutIn: true, interior: indoor, phase: NIGHT_VARIANTS.has(variant) && !pov ? 1 : undefined,
      camStyle: castleShot || indoor || pov ? null : CAM_STYLES[(camFrom + crofts++) % CAM_STYLES.length], pov,
      ...(g ? { pair: f.pair, guest: { id: g.id, name: g.name, job: g.job }, label2: { title: g.name, sub: jobSub(g) }, labelPos2: new THREE.Vector3() } : {}),
    });
  }
  // an everyday shot when there is time for it: a guard patrolling the castle walls or farmers hoeing
  // (not in winter); a named guard or farmer not shown elsewhere gets the name tag
  const month = Number(state.date.slice(5, 7)), winter = month === 12 || month <= 2;
  const flexible = targets.filter((t) => t.kind !== 'caravan' && t.kind !== 'event').length;
  let ambient = null;
  if (scenes) {
    ambient = scenes.ambient && makeAmbient(scenes.ambient);
  } else if (people && flexible <= (tavern ? 3 : 4)) {
    // not a job the previous video or today's workers already showed (diff.avoidJobs: yesterday's jobs)
    const seen = new Set([...(diff.avoidJobs || []), ...atWork.map((n) => n.job), ...atWork.map((n) => n.wants).filter(Boolean)]);
    const wallsOk = state.unlockedTiers.includes('guard') && !['guard', 'knight', 'warrior', 'cavalier'].some((j) => seen.has(j));
    const fieldsOk = !winter && !seen.has('farmer') && !seen.has('peasant');
    // the guards either walk the walls or spar in the courtyard; on the other days, life around town:
    // farmers in the fields, a shepherd with the flock, washing day at the river
    const guards = rand01(state.seed, 'ambient', state.day) < 0.5 ? 'patrol' : 'sparring';
    const country = [fieldsOk && 'fields', !winter && !seen.has('peasant') && 'pasture', !seen.has('peasant') && 'laundry'].filter(Boolean);
    const life = country[Math.floor(rand01(state.seed, 'country', state.day) * country.length)];
    const id = wallsOk && (state.day % 2 === 1 || !life) ? guards : life || null;
    ambient = id && makeAmbient(id);
  }
  function makeAmbient(id) {
    const jobs = id === 'fields' || id === 'wheat' ? ['farmer', 'peasant'] : id === 'pasture' || id === 'laundry' ? ['peasant', 'farmer'] : ['guard', 'knight', 'warrior', 'cavalier'];
    const hero = named.find((n) => jobs.includes(n.job) && !atWork.includes(n) && !keepers.includes(n) && !ofDay.has(n.id)) || null;
    return { kind: 'ambient', id, pos: castle.keep.clone(), radius: 8, front: 0, label: null, labels: [], weight: 1.1, cut: true,
      hero: hero && { id: hero.id, name: hero.name, job: hero.job }, sceneJob: id === 'fields' || id === 'wheat' ? 'farmer' : null };
  }
  if (ambient) targets.push(ambient);
  // everybody of the day who has no scene of their own (owner 2026-12-29, group.js), each with a name tag
  const row = long ? (diff.group || []).map((p) => named.find((n) => n.id === p.id)).filter(Boolean) : [];
  if (row.length) {
    targets.push({ kind: 'group', id: 'group', pos: new THREE.Vector3(), radius: 12, front: 0, label: null, labels: [], cut: true,
      people: row.map((n) => ({ id: n.id, name: n.name, job: n.job, sceneJob: n.job === 'apprentice' && n.wants ? n.wants : n.job, sub: jobSub(n).split(' · at ')[0] })) });
  }
  if (tavern) {
    // owner 2026-10-23: more names at the tables, and the one playing the lute has a name: a named bard, else another
    // named villager who plays tonight
    const idle = free(named.filter((n) => !keepers.includes(n) && !atWork.includes(n) && n.id !== ambient?.hero?.id));
    const patrons = idle.slice(0, 13);
    const musician = patrons.some((n) => n.job === 'bard') ? null : idle.find((n) => n.job === 'bard') || idle[13] || null;
    targets.push({
      kind: 'tavern', id: 'tavern', act: scenes?.act || null, pos: buildings.items.tavern.focus.clone(), radius: 10, front: 0, label: null, labels: [],
      weight: scenes?.act && scenes.act !== 'evening' ? 2.4 : 1.8, cut: true, // a hard cut inside (and out again): the camera never flies through the walls
      patrons: patrons.map((n) => ({ id: n.id, name: n.name, job: n.job })), keepers: keepers.map((n) => ({ name: n.name, job: n.job })),
      musician: musician && { id: musician.id, name: musician.name, job: musician.job },
    });
  }
  if (church) {
    // the newest names in the front pews
    const worshippers = free(named.filter((n) => !clergy.includes(n) && !atWork.includes(n) && n.id !== ambient?.hero?.id)).slice(0, church === 'cathedral' ? 16 : 12);
    targets.push({
      kind: 'church', id: church, act: scenes.act || null, pos: buildings.items[church].focus.clone(), radius: 10, front: 0, label: null, labels: [],
      weight: scenes.act && scenes.act !== 'prayer' ? 2.4 : 1.8, cut: true, // a hard cut inside and out, as for the tavern
      clergy: clergy.map((n) => ({ name: n.name, job: n.job })), worshippers: worshippers.map((n) => ({ id: n.id, name: n.name, job: n.job })),
    });
  }
  // 3) new or rebuilt houses fill the rest (a spread of them), only on days without named villagers
  const fresh = [...diff.housesBuilt, ...diff.housesRebuilt].filter((id) => animated.has(id) && !animated.get(id).raised);
  const houseIdx = people ? [] : pickSpread(fresh.length, Math.min(Math.max(0, maxTargets - targets.length), fresh.length));
  for (const i of houseIdx) {
    const id = fresh[i];
    const a = animated.get(id);
    const v = addedByHouse.get(id);
    targets.push({
      kind: 'house', id, pos: a.mid.clone(), labelPos: a.top.clone(), radius: 24, front: a.shape.rot + (a.shape.side > 0 ? -Math.PI / 2 : Math.PI / 2),
      label: v?.name ? { title: v.name, sub: jobLabel(v.job) } : { title: 'New home', sub: v ? jobLabel(v.job) : '' },
      rebuilt: diff.housesRebuilt.includes(id), extra: 0,
    });
  }
  // losses
  for (const id of [...diff.housesAbandoned, ...diff.housesRuined].slice(0, 2)) {
    const sh = houses.shapes.get(id);
    if (!sh || targets.length >= maxTargets) continue;
    const who = diff.removed.find((r) => r.house === id);
    targets.push({
      kind: 'loss', id, pos: new THREE.Vector3(sh.x, sh.base + 5, sh.z), radius: 27, front: sh.rot + Math.PI / 2,
      label: { title: who?.name ? `${who.name} left` : diff.housesRuined.includes(id) ? 'A house falls to ruin' : 'A family moved away', sub: diff.housesRuined.includes(id) ? 'Ruins' : 'Abandoned' },
    });
  }
  const extraHouses = fresh.length - houseIdx.length;
  const firstHouse = targets.find((t) => t.kind === 'house');
  if (extraHouses > 0 && firstHouse) firstHouse.extra = extraHouses;
  // a quiet day: show the story event
  const story = diff.events.find((e) => e.type !== 'weather' && e.type !== 'construction' && e.type !== 'milestone') || diff.events[0];
  if (targets.length < 2) {
    const ev = story?.type;
    if (ev === 'spotlight') {
      const v = state.villagers[story.villager];
      const sh = v && houses.shapes.get(v.house);
      if (sh) targets.push({ kind: 'story', pos: new THREE.Vector3(sh.x, sh.base + 4, sh.z), radius: 22, front: sh.rot + Math.PI / 2, label: { title: v.name || `The ${JOBS[v.job].label.toLowerCase()}`, sub: JOBS[v.job].label } });
    } else if ((ev === 'market_day' || ev === 'festival' || ev === 'trade') && buildings.items.market) {
      targets.push({ kind: 'story', pos: buildings.items.market.focus.clone(), radius: 40, front: Math.PI / 2, label: null });
    } else if (ev === 'trade' && buildings.items.dock) {
      targets.push({ kind: 'story', pos: buildings.items.dock.focus.clone(), radius: 30, front: 0, label: null });
    }
    for (const p of state.pendingConstruction) {
      if (targets.length >= 2) break;
      const it = buildings.items[p.building];
      if (it && !targets.some((t) => t.id === p.building)) targets.push({ kind: 'building', id: p.building, pos: it.focus.clone(), radius: 40, front: (it.lot?.rot ?? 0) + Math.PI / 2, label: { title: BUILDINGS[p.building].label.replace(/^the /, 'The '), sub: 'Under construction' } }); // the share built is on the bar under it (overlay.js)
    }
  }
  if (targets.length < 2) targets.push({ kind: 'castle', pos: castle.keep.clone(), radius: 62, front: 0.6, label: null });
  if (targets.length < 2) targets.push({ kind: 'gate', pos: castle.signPos.clone(), radius: 30, front: 0, label: null });
  // builders at every building going up (owner 2026-10-24): named villagers in front of it, one reading the plan, the
  // others hammering, sawing, cutting and laying stone, each with a name tag. Not anyone already on screen elsewhere;
  // engineers, carpenters and masons first, then those who have waited longest to be shown
  const onScreen = new Set([...atWork, ...keepers, ...clergy, ...row].map((n) => n.id));
  for (const tg of targets) {
    if (tg.hero) onScreen.add(tg.hero.id);
    for (const p of [...(tg.patrons || []), ...(tg.worshippers || []), ...(tg.clergy || []), tg.musician].filter(Boolean)) if (p.id !== undefined) onScreen.add(p.id);
  }
  const trade = (n) => BUILDER_JOBS.indexOf(n.job === 'apprentice' ? n.wants : n.job);
  const last = (n) => state.lastShown?.[n.id] ?? -1;
  const pool = named.filter((n) => !onScreen.has(n.id))
    .sort((a, b) => (trade(a) < 0) - (trade(b) < 0) || last(a) - last(b) || a.id - b.id);
  // (the riddle's new Engineers at the Engineers' Workshop they begin, before anyone else; owner 2026-11-07)
  const winners = diff.story?.workshop ? (diff.story.winners || []).map((w) => named.find((n) => n.id === w.id)).filter(Boolean) : [];
  for (const tg of targets) {
    if (tg.kind !== 'building') continue;
    const first = tg.id === 'engineer_workshop' ? winners : [];
    const crew = [...first, ...pool.filter((n) => !first.includes(n)).slice(0, Math.max(0, (tg.crew ?? 4) - first.length))];
    for (const n of crew) if (pool.includes(n)) pool.splice(pool.indexOf(n), 1);
    if (!crew.length) continue;
    tg.builders = crewRoles(crew.map((n) => ({ id: n.id, name: n.name, job: n.job, sub: first.includes(n) ? 'New Engineer!' : jobSub(n), trade: n.job === 'apprentice' ? n.wants : n.job })));
  }

  const { center, extent } = kingdomBox(houses);

  // overcast days keep more light at the end so the wide shot stays readable
  const dusk = ['fog', 'rain', 'snow', 'cloudy'].includes(diff.weather) ? 0.55 : 0.8;
  if (long) {
    const all = orderShots(targets, diff, { castle: { kind: 'castle', id: 'castle', pos: castle.keep.clone(), radius: 62, front: 0.6, label: null, cutIn: true } });
    const list = all.filter((_, i) => !times?.skip?.includes(i)), t = times ?? expectedTimes(list);
    list.forEach((tg, i) => { tg.t0 = t.shots[i].t0; tg.t1 = t.shots[i].t1; });
    if (times) for (const tg of list) if (tg.part === 'a') for (const x of list) if (x.split) x.split.len = (tg.t1 - tg.t0) / tg.split.a; // told as slowly as its lines need
    const own = list.filter((tg) => tg.whole), quiet = list.at(-1);
    // the second of the event's own table shown at second `t` of the video, whatever its shots last
    const table = (s) => { const x = own.find((tg) => s < tg.t1) ?? own.at(-1); return s > x.t1 ? x.table[1] + s - x.t1 : x.table[0] + (s - x.t0) * (x.table[1] - x.table[0]) / (x.t1 - x.t0); };
    for (const tg of own) tg.story.at = table;
    return { targets: list, center, extent, story, dusk, start: 0, clock: { ...t.clock }, card: quiet?.slot === 'quiet' || quiet?.kind === 'ambient' ? [quiet.t0 + 0.1, quiet.t1 - 0.1] : null,
      ...(own.length ? { takeover: true, stats: !!day, own: { end: own.at(-1).t1, dusk: OWN ? OWN[1] : day ? 0 : 0.8, table } } : {}) };
  }

  // the shot that opens the video (owner 2026-11-10, diff.scenes.opening, src/sim/scenes.js): the story event (with the
  // shots that follow it: the throne room, the manor), the first new building, the caravan or the first villager at work
  // moves to the front, the others keep their order. Saves without it keep the old order (the caravan first).
  const LEAD = { story: (t) => t.kind === 'event', building: (t) => t.kind === 'building' && t.id !== 'engineer_workshop', caravan: (t) => t.kind === 'caravan', villager: (t) => t.kind === 'villager' };
  // owner 2026-12-18: the villager the day's problem speaks of (src/sim/problem.js), not the first one
  const about = diff.problem?.id === undefined ? null : targets.find((t) => t.kind === 'villager' && t.id === diff.problem.id && !t.levelUp);
  const lead = about ? [about] : LEAD[scenes?.opening] ? targets.filter(LEAD[scenes.opening]).slice(0, scenes.opening === 'story' ? undefined : 1) : [];
  if (lead.length) targets.splice(0, targets.length, ...lead, ...targets.filter((t) => !lead.includes(t)));
  // a shot that opens the video replaces the castle hook: it starts at 0 s, the counter overlay still shows over it
  const start = lead.length || targets[0]?.kind === 'caravan' ? 0 : HOOK;
  // some shots have a fixed length (owner: the caravan lasts 4-5 s at most); the rest share the remaining
  // time by weight
  // what happens in the tavern or in the church (indooracts.js, 2026-12-24) is never under the coin card: a villager at work goes last
  const inside = targets.findIndex((tg) => tg.act && !QUIET.has(tg.act)), after = targets.findLastIndex((tg, i) => i > 0 && tg.kind === 'villager' && !tg.levelUp);
  if (inside > after && after > 0) targets.push(targets.splice(after, 1)[0]);
  if (diff.pace) arrange(targets, diff, start);
  const fixedLen = (tg) => (targets.length < 2 ? null : fixedSeconds(tg));
  const fixedTotal = targets.reduce((a, tg) => a + (fixedLen(tg) ?? 0), 0);
  // owner 2026-12-16 (day 61: five shots in 7 s, the narrator a shot behind): when the shots that share the time would get
  // less than MIN_SHARED each, the scene of everyday life (no line of its own) gives its time to the others
  const MIN_SHARED = 1.9, shared = targets.filter((tg) => fixedLen(tg) === null), idle = targets.findIndex((tg, i) => i > 0 && (tg.kind === 'ambient' || tg.rota));
  if (!diff.pace && idle > 0 && shared.length > 1 && (UPDATE_END - start - fixedTotal) / shared.length < MIN_SHARED) targets.splice(idle, 1);
  const totalW = targets.reduce((a, tg) => a + (fixedLen(tg) === null ? tg.weight || 1 : 0), 0);
  let tc = start;
  for (const tg of targets) {
    tg.t0 = tc;
    tc += fixedLen(tg) ?? ((UPDATE_END - start - fixedTotal) * (tg.weight || 1)) / totalW;
    tg.t1 = tc;
  }
  return { targets, center, extent, story, dusk, start, clock: { ...CLOCK } };
}

/** The length of a shot that has one of its own (null: it shares the time left with the others). */
const fixedSeconds = (tg) => tg.paced ?? (tg.kind === 'caravan' ? CARAVAN_SECONDS : tg.kind === 'event' ? tg.seconds ?? STORY_SECONDS : tg.levelUp ? tg.seconds : null);

/**
 * Owner 2026-12-22 (YouTube Analytics: viewers who are not subscribed leave at 5-8 s, when the event that opens the video is over
 * and a small caravan follows): the order and the length of the shots, in place.
 * - The event opens and stops before its ending (split.js); the ending comes near 20 s. An event of two shots (the race and the
 *   title, the Noble and the manor, the pardon and its gold, the new land and the map) keeps its second one for then. An event
 *   with no ending of its own (a call, an arrival) is one shot, long enough for the problem and its line (leadSeconds).
 * - The caravan is not the second shot; with fewer than SMALL_CARAVAN newcomers it passes in SMALL_SECONDS, before the ending
 *   and before the shots of those it brings.
 * - One more shot comes after the ending, under the coin card (21.5-24.9 s, overlay.js).
 */
const QUIET = new Set(['evening', 'prayer']);
const SMALL_CARAVAN = 10, SMALL_SECONDS = 2, TAIL_SECONDS = 3.6, LEAST = 2.2, CALM = 2.6; // (LEAST was 1.9: too short for a line, and the bard of day 73 had 1.6 s and no voice)
function arrange(targets, diff, start) {
  const [opener, ...out] = targets, ofDay = (tg) => tg.kind === 'event' && diff.story && tg.story.id === diff.story.id;
  let ending = null;
  if (ofDay(opener)) {
    const next = out.findIndex(ofDay), split = next < 0 ? splitOf(diff.story) : null;
    if (next >= 0) ending = out.splice(next, 1)[0];
    if (split) {
      const story = { ...opener.story, split: true };
      ending = { ...opener, story, labels: [], part: 'b', split, paced: split.len * (1 - split.b) };
      Object.assign(opener, { story, part: 'a', split, paced: split.len * split.a });
    } else opener.paced = Math.max(opener.seconds ?? STORY_SECONDS, leadSeconds(diff));
  }
  const at = out.findIndex((tg) => tg.kind === 'caravan'), caravan = at < 0 ? null : out.splice(at, 1)[0];
  if (caravan) Object.assign(caravan, { cutIn: true, paced: caravan.count < SMALL_CARAVAN ? SMALL_SECONDS : CARAVAN_SECONDS });
  const loose = () => [opener, ...out].filter((tg) => fixedSeconds(tg) === null);
  const left = () => UPDATE_END - start - [opener, ...out, caravan, ending].reduce((s, tg) => s + ((tg && fixedSeconds(tg)) ?? 0), 0);
  // everyday life gives its time to the others when they would get less than CALM each
  const idle = out.findIndex((tg) => tg.kind === 'ambient' || tg.rota);
  if (idle >= 0 && loose().length > 1 && left() / loose().length < CALM) out.splice(idle, 1);
  // owner 2026-12-29 (day 74): the workshop of the riddle's new Engineers begins after the answer, not before it (it told who had won)
  const at3 = ending && diff.story?.workshop ? out.findIndex((tg) => tg.id === 'engineer_workshop') : -1, workshop = at3 < 0 ? null : out.splice(at3, 1)[0];
  if (workshop) Object.assign(workshop, { paced: CALM, phase: 0, radius: 17, low: true }); // (by day: the evening begins at 16 s and nobody saw the builders; `low`: the camera looks down at them, between the sign and the coin card)
  // ...and when every shot would get less than LEAST (three of 1.6 s that day, their lines a shot late), the tavern or the church is left out
  const room = out.findIndex((tg) => tg.kind === 'tavern' || tg.kind === 'church'), time = left() - (workshop ? CALM : 0);
  if (room >= 0 && loose().length > 1 && time / loose().length < LEAST) out.splice(room, 1);
  // a large caravan gives a second to the others when they would get less than CALM each (day 74: the adviser's line ended over the farmer)
  if (caravan?.paced === CARAVAN_SECONDS && loose().length > 1 && (left() - (workshop ? CALM : 0)) / loose().length < LEAST + 0.2) caravan.paced = CARAVAN_SECONDS - 0.9;
  // the shot after the ending: the last villager or interior; when it is the only one left it stays before the ending, and the
  // caravan closes
  // (the acts of the tavern and the church only when there is nothing else: the card would hide them)
  const lastOf = (kinds) => out.findLastIndex((tg) => kinds.includes(tg.kind) && !tg.levelUp && !(tg.act && !QUIET.has(tg.act))), some = lastOf(['villager', 'ambient', 'tavern', 'church']);
  const last = ending || caravan ? (some >= 0 ? some : out.findLastIndex((tg) => tg.act)) : -1;
  let tail = null;
  if (workshop) tail = workshop;
  else if (last >= 0 && out.length > 1) {
    const free = left(), n = loose().length - 1;
    tail = out.splice(last, 1)[0];
    if (n) tail.paced = Math.max(LEAST, Math.min(TAIL_SECONDS, free - n * LEAST)); // (never so long that the others get less)
  } else if (ending) tail = caravan;
  // nobody gets less than LEAST: a line must fit over each shot (the weights share only what is left)
  const free = loose(), rest = left() - (tail && tail !== caravan ? fixedSeconds(tail) : 0), each = Math.min(LEAST, rest / free.length), all = free.reduce((s, tg) => s + (tg.weight || 1), 0);
  if (free.length > 1) for (const tg of free) tg.paced = each + (rest - each * free.length) * (tg.weight || 1) / all;
  // a newcomer is seen at work after the caravan that brings them, not before (day 73: the new farmer hoed, then arrived)
  const fresh = new Set((diff.named || []).map((n) => n.id)), at2 = tail === caravan ? -1 : out.findIndex((tg) => tg.kind === 'villager' && fresh.has(tg.id));
  const early = caravan && at2 > 0 ? out.splice(at2) : [];
  targets.splice(0, targets.length, ...[opener, ...out, tail === caravan ? null : caravan, ...early, ending, tail].filter(Boolean));
  // every length fixed: the time left goes to the last shot that can take it
  if (!loose().length && fixedSeconds(targets.at(-1)) !== null) {
    const into = targets.findLast((tg) => !tg.part) || targets.at(-1);
    into.paced = fixedSeconds(into) + left() - (tail && tail !== caravan ? fixedSeconds(tail) : 0);
  }
}

/**
 * The bracket drawn over a shot of the Grand Joust (overlay.js): the rounds, the riders' names, how many rounds are decided
 * so far, the bout being ridden: big (the lined-up riders, the end) or a bout's (its start and its end, overlay.js), or none.
 */
function bracketAt(story, shot) {
  const names = Object.fromEntries(story.riders.map((r) => [r.id, r.name]));
  // owner 2026-11-23: with 16 or 32 riders the line-up shows them all and the first rounds decided one after the other
  // (the losers fade, `steps`); then the bracket of the last eight, as with eight riders
  const early = story.rounds.length - 3;
  if (shot === 'intro' && early > 0) {
    return { rounds: story.rounds.slice(0, early), names, mode: 'roster', decided: 0, current: null, champion: null,
      steps: Array.from({ length: early }, (_, k) => ({ from: 0.3 + 0.3 * k, decided: k + 1 })) };
  }
  if (early > 0) story = { ...story, rounds: story.rounds.slice(early) };
  const round = { quarter: 0, semi: 1, final: 2 }[shot];
  if (shot === 'intro' || shot === 'outro') {
    const done = shot === 'outro';
    return { rounds: story.rounds, names, mode: 'big', decided: done ? story.rounds.length : 0, current: null, champion: done ? story.winner : null };
  }
  const bout = round !== undefined ? story.rounds[round].find((b) => b.a === story.winner || b.b === story.winner) : null;
  if (!bout) return null;
  // in a bout: the pair outlined as it begins; from `from` (the loser down, grandjoust.js) the round decided, the champion's
  // new place outlined
  return {
    rounds: story.rounds, names, mode: 'round', decided: round, current: [bout.a, bout.b], champion: null,
    end: { from: 0.78, decided: round + 1, current: [story.winner], champion: round === story.rounds.length - 1 ? story.winner : null },
  };
}

/** The kingdom's extent, for the wide shot. */
function kingdomBox(houses) {
  const box = new THREE.Box3(new THREE.Vector3(-60, 0, -60), new THREE.Vector3(80, 30, 60));
  for (const sh of houses.shapes.values()) box.expandByPoint(new THREE.Vector3(sh.x, sh.base, sh.z));
  const size = box.getSize(new THREE.Vector3());
  return { center: box.getCenter(new THREE.Vector3()), extent: Math.max(size.x, size.z) };
}

// the work at a building site, in the order the builders stand along its front (work.js scenes): the plan, the hammer,
// the mallet, the saw, laying stones
export const BUILDER_JOBS = ['engineer', 'carpenter', 'stonemason'];
const ROLES = ['engineer:site', 'carpenter:bench', 'stonemason:block', 'carpenter:saw', 'stonemason:stack'];
/** Each builder gets a role: their own trade's when it is free, else the next one free. */
export function crewRoles(crew) {
  const roles = ROLES.slice(0, Math.max(crew.length, 1)), out = [];
  const free = new Set(roles);
  const left = [];
  for (const b of crew) {
    const own = roles.find((r) => free.has(r) && r.startsWith(`${b.trade}:`));
    if (own) { free.delete(own); out.push({ ...b, role: own }); } else left.push(b);
  }
  for (const b of left) { const r = roles.find((x) => free.has(x)); free.delete(r); out.push({ ...b, role: r }); }
  return out.sort((a, b) => roles.indexOf(a.role) - roles.indexOf(b.role));
}

function pickSpread(n, k) {
  if (k <= 0) return [];
  if (k >= n) return [...Array(n).keys()];
  return [...Array(k).keys()].map((i) => Math.round((i * (n - 1)) / (k - 1 || 1)));
}

// ---------------------------------------------------------------- camera
const HOOK_FROM = { pos: new THREE.Vector3(150, 44, 64), look: new THREE.Vector3(CASTLE.half, CASTLE.ground + 10, 0) };
const HOOK_TO = { pos: new THREE.Vector3(72, 17, -13), look: new THREE.Vector3(CASTLE.half + 4, CASTLE.ground + 9, 0) };

// owner 2026-12-14, a critic's look at the last 10 videos: the camera looks at the scene's middle, not at the villager. On
// 12-12 the hunter stood at the edge of the frame (the middle is between him and the boar) and the camera came within a
// metre of the farmer's coat. The villager (tg.actor, where they stand, main.js) stays near the middle of the frame and at
// least ACTOR_NEAR metres from the camera.
const ACTOR_NEAR = 3.0, ACTOR_ANGLE = 0.1;
const ACT_ANGLE = 0.128; // (2026-12-27: a small act, acts.js, has its joke beside the villager, and the picture's edge cut it off)
const UNDER_CARD = 20.9; // a villager's shot from here on has the coin card over it (overlay.js COIN_CARD)
const LOWER = 0.16; // ...and how much lower it looks (a share of the distance)
// (2026-12-25, the critic's most common fault: a small villager over a third of empty ground) the common shot stands this much nearer
export const NEARER = 0.84;
const _toA = new THREE.Vector3(), _toL = new THREE.Vector3();
export function keepActor(tg, pose) {
  const A = tg.actor;
  if (!A) return pose;
  const dx = pose.pos.x - A.x, dz = pose.pos.z - A.z, d = Math.hypot(dx, dz);
  if (d < ACTOR_NEAR) {
    const k = d > 1e-3 ? ACTOR_NEAR / d : 0;
    pose.pos.set(A.x + (k ? dx * k : ACTOR_NEAR), pose.pos.y, A.z + (k ? dz * k : 0));
  }
  const head = new THREE.Vector3(A.x, A.y + 1.1, A.z);
  const ang = _toA.subVectors(head, pose.pos).normalize().angleTo(_toL.subVectors(pose.look, pose.pos).normalize());
  const most = tg.act ? ACT_ANGLE : ACTOR_ANGLE;
  if (ang > most) pose.look = pose.look.clone().lerp(head, 1 - most / ang);
  return pose;
}
/** The camera of a shot at `u` (0-1); a villager's shot under the coin card looks lower, so the work is seen above the card (day 71, 2026-12-25). */
export function orbitPose(tg, u) {
  const pose = poseOf(tg, u);
  if (tg.kind !== 'villager' || !(tg.min ? tg.slot === 'quiet' : tg.t0 > UNDER_CARD) || !pose?.look) return pose;
  return { ...pose, look: pose.look.clone().setY(pose.look.y - LOWER * pose.pos.distanceTo(pose.look)) };
}
/**
 * The turn of the camera round a scene at work, clear of the houses (`blocked`: a point is in one): the scenes of two people stand
 * further back than those of one. As it is when nothing is in the way; else the widest open turn near it, or the same from nearer.
 */
export function clearView(tg, blocked) {
  const [a0, a1, up] = tg.arc ?? [0.45, -0.45], STEP = 0.05, NEAR = 2.2; // (the last metres: their own house is behind them)
  const sees = (a, radius) => {
    const { pos } = poseOf({ ...tg, camStyle: null, arc: [a, a, up], radius }, 0), share = 1 - NEAR / Math.max(NEAR + 0.1, pos.distanceTo(tg.pos));
    for (let k = 0; k <= 12; k++) if (blocked(pos.clone().lerp(tg.pos, (k / 12) * share))) return false;
    return true;
  };
  const kept = { arc: tg.arc, radius: tg.radius }, from = Math.min(a0, a1), to = Math.max(a0, a1), mid = (from + to) / 2;
  const angles = (x, y) => Array.from({ length: Math.round((y - x) / STEP) + 1 }, (_, i) => x + i * STEP);
  if (angles(from, to).every((a) => sees(a, tg.radius))) return kept;
  for (const k of [1, 0.9, 0.8, 0.7]) {
    const radius = tg.radius * k, runs = [];
    let run = null;
    for (const a of angles(mid - 0.95, mid + 0.95)) {
      if (!sees(a, radius)) run = null;
      else if (run) run[1] = a;
      else runs.push((run = [a, a]));
    }
    const best = runs.map(([x, y]) => {
      const width = Math.min(to - from, y - x), centre = Math.min(y - width / 2, Math.max(x + width / 2, mid)); // as near the turn it had as it can be
      return { width, centre };
    }).filter((r) => r.width >= 0.25).sort((x, y) => y.width - x.width || Math.abs(x.centre - mid) - Math.abs(y.centre - mid))[0];
    if (best) { const s = Math.sign(a0 - a1) || 1; return { arc: [best.centre + s * best.width / 2, best.centre - s * best.width / 2, up], radius }; }
  }
  return kept;
}
function poseOf(tg, u) {
  if (tg.cam) return tg.cam(u); // scenes with their own camera (tavern interior, story events)
  if (tg.kind === 'caravan' && tg.track) {
    // in the road ahead of the column, looking back at it as it comes into town
    const t = tg.t0 + u * (tg.t1 - tg.t0);
    const h = tg.track(t);
    // ahead and to one side, so the column runs diagonally across the frame and the name tags spread
    const a = h.dir + 0.62 - 0.22 * u;
    if (tg.count <= 3) return { // one, two or three: near, their faces and the name to be read (day 73: a dot in the snow)
      pos: new THREE.Vector3(h.pos.x + Math.cos(a) * 5.4, h.pos.y + 2.3, h.pos.z + Math.sin(a) * 5.4),
      look: h.pos.clone().add(new THREE.Vector3(-Math.cos(h.dir) * 2.4, 0.85, -Math.sin(h.dir) * 2.4)),
    };
    return {
      pos: new THREE.Vector3(h.pos.x + Math.cos(a) * 10.5, h.pos.y + 4.3, h.pos.z + Math.sin(a) * 10.5),
      look: h.pos.clone().add(new THREE.Vector3(-Math.cos(h.dir) * 6.5, 0.6, -Math.sin(h.dir) * 6.5)),
    };
  }
  if (tg.kind === 'villager' && tg.away !== undefined) {
    // at work in the croft: the camera stands on the open side, the house behind as a backdrop
    const R = tg.radius, e = ease(u);
    let a, r, h, lookY;
    // over the hunter's shoulder, the animal beside him in the frame from the start (owner 2026-12-16: it came in late)
    if (tg.variant === 'stag' || tg.variant === 'boar') { a = tg.away + 0.16 - 0.12 * u; r = R * 1.12; h = 1.7; lookY = 0; } // (2026-12-24: further round, his head was in front of the bow and the animal; and further back, the animal was out of the picture)
    else if (tg.camStyle === 'push') { a = tg.away + 0.3 - 0.4 * u; r = R * (1.4 - 0.65 * e); h = 3.4 - 2.1 * e; lookY = -0.35 + 0.25 * e; } // from wide and high, a dolly in to a close shot
    else if (tg.camStyle === 'reveal') { a = tg.away - 0.55 + 0.85 * e; r = 2.7 + (R - 2.7) * e; h = 0.75 + 1.0 * e; lookY = -0.4 + 0.3 * e; } // close on the hands, pulling back to show the scene
    else if (tg.camStyle === 'low') { a = tg.away + 0.75 - 1.5 * u; r = R * 0.8; h = 0.1; lookY = 0.35; } // low angle, tracking past
    else { const [a0, a1, up = 1.45] = tg.arc ?? [0.45, -0.45]; a = tg.away + a0 + (a1 - a0) * u; r = R * NEARER; h = up; lookY = 0.16; } // (the third number of an arc: the camera's height)
    return keepActor(tg, {
      pos: new THREE.Vector3(tg.pos.x + Math.cos(a) * r, tg.pos.y + h, tg.pos.z + Math.sin(a) * r),
      look: tg.pos.clone().add(new THREE.Vector3(0, lookY, 0)),
    });
  }
  if (tg.raised) {
    // a raised house stands in a terraced row (owner 2026-10-23: the neighbours filled the frame): high over the street,
    // nearly square to the front, over the roofs across the street, the new storey in the middle of the frame
    const a = tg.front + 0.15 - 0.3 * u;
    return {
      pos: new THREE.Vector3(tg.pos.x + Math.cos(a) * 26, tg.pos.y + 11, tg.pos.z + Math.sin(a) * 26),
      look: tg.pos.clone().add(new THREE.Vector3(0, 1.2, 0)),
    };
  }
  const r = tg.radius;
  const small = tg.kind === 'house' || tg.kind === 'loss' || tg.kind === 'story' || tg.kind === 'villager';
  const a = tg.front + 0.55 - 0.7 * u;
  const h = r * (small ? 0.3 : 0.5);
  if (tg.low) return {
    pos: new THREE.Vector3(tg.pos.x + Math.cos(a) * r, tg.pos.y + h, tg.pos.z + Math.sin(a) * r),
    look: tg.pos.clone().add(new THREE.Vector3(Math.cos(a) * r * 0.68, -0.5, Math.sin(a) * r * 0.68)),
  };
  return {
    pos: new THREE.Vector3(tg.pos.x + Math.cos(a) * r, tg.pos.y + h, tg.pos.z + Math.sin(a) * r),
    look: tg.pos.clone().add(new THREE.Vector3(0, small ? -1 : -2, 0)),
  };
}
function widePose(plan, u) {
  const e = Math.max(260, plan.extent);
  const a = 0.75 - 0.25 * u;
  return {
    pos: new THREE.Vector3(plan.center.x + Math.cos(a) * e * 0.85, e * 0.55 + 40, plan.center.z + Math.sin(a) * e * 0.85),
    look: plan.center.clone().add(new THREE.Vector3(-e * 0.05, 0, 0)),
  };
}
function mixPose(a, b, k) {
  return { pos: a.pos.clone().lerp(b.pos, k), look: a.look.clone().lerp(b.look, k) };
}
/** Fly between poses: lerp plus a lift so long moves arc above the town. */
function fly(a, b, k) {
  const p = mixPose(a, b, ease(k));
  p.pos.y += Math.sin(Math.PI * k) * Math.min(60, a.pos.distanceTo(b.pos) * 0.25);
  return p;
}

export function evaluate(plan, t) {
  const clock = plan.clock ?? CLOCK;
  // stay in daylight through the update shots, then go to dusk for the wide shot
  const out = { phase: (plan.dusk ?? 0.8) * smooth(clock.update - 9, clock.update, t), bridge: 1, labels: [], progress: new Map(), shadowRadius: 120 };
  // drawbridge lowers in the hook and rises again at the end so the video loops
  out.bridge = t < 1.8 ? ease(t / 1.8) : t > clock.end - 1.8 ? 1 - ease((t - (clock.end - 1.8)) / 1.8) : 1;
  let pose;
  const start = plan.start ?? HOOK, end = plan.end ?? clock.update;
  out.takeover = !!plan.takeover && t < (plan.own?.end ?? end);
  if (plan.own && t < plan.own.end) out.phase = plan.own.dusk * smooth(CLOCK.update - 9, CLOCK.update, plan.own.table(t)); // the light the event has in its own video
  // the raid's own shots: no counter, credits or call to action over them
  out.stats = !!plan.stats; // ...but a villager's day keeps the counter and the day line
  // the end of the video's first scene (the flight to the castle, or the shot that opens the video)
  // owner 2026-12-29 (day 74): the coin card covered the riddle's winners as they won: it waits for the end of the story's ending
  out.cardFrom = plan.card ? 0 : plan.targets.find((x) => x.part === 'b' && x.t1 > clock.update - 3.5 && x.t1 <= clock.update - 2.4)?.t1 ?? 0;
  // the coin card's seconds (overlay.js): just before the wide shot, unless the plan gives them
  out.card = plan.card ?? [clock.update - 3.5, clock.update - 0.1];
  out.clock = clock;
  out.firstEnd = start > 0 ? start : plan.targets[0]?.t1 ?? end;
  if (t < start) {
    pose = mixPose(HOOK_FROM, HOOK_TO, easeOut(t / HOOK));
    out.shadowRadius = 140;
  } else if (t < end) {
    const i = plan.targets.findIndex((tg) => t >= tg.t0 && t < tg.t1);
    const tg = plan.targets[Math.max(0, i)];
    const u = (t - tg.t0) / (tg.t1 - tg.t0);
    const here = orbitPose(tg, u);
    // the first shot flies in from the hook, unless the video opens directly on it (caravan)
    // shots marked `cut` (the tavern interior) start and end with a hard cut, `cutIn` only start with one
    const prev = tg.cut || tg.cutIn || plan.targets[i - 1]?.cut ? null : i <= 0 ? (start > 0 ? HOOK_TO : null) : orbitPose(plan.targets[i - 1], 1);
    const flyT = Math.min(1.1, (tg.t1 - tg.t0) * 0.35);
    out.flying = !!prev && t - tg.t0 < flyT;
    pose = out.flying ? fly(prev, here, (t - tg.t0) / flyT) : here;
    out.shadowRadius = Math.max(80, tg.radius * 2.6);
    out.active = tg;
    out.activeU = u;
    if (tg.phase !== undefined) out.phase = tg.phase; // dusk scenes (cut in and out)
    if (tg.phaseAt) out.phase = tg.phaseAt(u); // a shot whose light changes (night to day, dayinlife.js)
  } else if (t < clock.wide) {
    const last = orbitPose(plan.targets.at(-1), 1);
    const wide = widePose(plan, (t - clock.update) / (clock.wide - clock.update));
    pose = !plan.targets.at(-1).cut && t - clock.update < 1.4 ? fly(last, wide, (t - clock.update) / 1.4) : wide;
    out.shadowRadius = Math.max(260, plan.extent * 0.75);
  } else {
    pose = fly(widePose(plan, 1), HOOK_FROM, (t - clock.wide) / (clock.end - clock.wide));
    out.shadowRadius = 260;
  }
  // construction progress for each target, tied to its segment
  for (const tg of plan.targets) {
    if (tg.kind === 'house') {
      const p = t < tg.t0 ? 0 : t > tg.t1 ? 1 : ease(Math.min(1, (t - tg.t0) / ((tg.t1 - tg.t0) * 0.82)));
      out.progress.set('h' + tg.id, p);
    } else if (tg.kind === 'building') {
      out.progress.set('b' + tg.id, t < tg.t0 ? 0 : ease(Math.min(1, (t - tg.t0) / ((tg.t1 - tg.t0) * (tg.completed ? 0.5 : 0.8))))); // (finished by mid-shot, then seen whole)
    }
  }
  out.camera = pose;
  out.section = t < start ? 'hook' : t < end ? 'update' : t < clock.wide ? 'wide' : 'cta';
  return out;
}

function smooth(a, b, x) { return ease((x - a) / (b - a)); }
function easeOut(x) { return 1 - (1 - x) ** 3; }
export { HOOK, UPDATE_END, WIDE_END };
