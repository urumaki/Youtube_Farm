// Story event scenes (see src/sim/stories.js). Each builder returns
// { group, labels, banner, cam(u), update(t, t0, t1), phase?, setWindow?(t0, t1) } or null.
import { buildQuarrel } from './quarrel.js';
import { buildMerchants } from './merchants.js';
import { buildBandits } from './bandits.js';
import { buildHalloween } from './halloween.js';
import { buildFire, buildRebuild } from './house.js';
import { buildWolves } from './wolves.js';
import { buildStorm } from './storm.js';
import { buildRoyal } from './royal.js';
import { buildPig } from './pig.js';
import { buildArchery } from './archery.js';
import { buildFlood } from './flood.js';
import { buildNewYear } from './newyear.js';
import { buildCamp } from './camp.js';
export { storyCue } from '../../../sim/stories.js';
import { buildFeast } from './feast.js';
import { buildTourney } from './tourney.js';
import { buildMartinmas } from './martinmas.js';
import { buildChristmas } from './christmas.js';
import { buildProclaim } from './proclaim.js';
import { buildBigFish } from './bigfish.js';
import { buildChicken } from './chicken.js';
import { buildWindmill } from './windmill.js';
import { buildTugOfWar } from './tugofwar.js';
import { buildHayCart } from './haycart.js';
import { buildSnowballs } from './snowballs.js';
import { buildRebel } from './rebel.js';
import { buildJoust } from './joust.js';
import { buildGamesAnnounce, buildDecree, buildTreasuryDecree } from './games.js';
import { buildThrone } from './throne.js';
import { buildShip } from './ship.js';
import { buildBell } from './bell.js';
import { buildFogBoat } from './fogboat.js';
import { buildCensus } from './census.js';
import { buildPayday } from './payday.js';
import { buildNews } from './news.js';
import { buildPies } from './pies.js';
import { buildRegatta } from './regatta.js';
import { buildRaid } from './raid.js';
import { buildDayInLife } from './dayinlife.js';
import { buildTheft } from './theft.js';
import { buildHoneyHunt } from './bees.js';
import { buildFalconer } from './falconer.js';
import { buildLesson } from './lesson.js';
import { buildSeaStorm, buildLastVoyage } from './sea.js';
import { buildSleepyGuard, buildSiege } from './gate.js';
import { buildDuel, buildArmsSchool, buildChampions } from './forest.js';
import { buildChallenge, buildDream, buildOath } from './hallstories.js';
import { buildEscape } from './escape.js';
import { buildEclipse } from './eclipse.js';
import { buildManor } from './manor.js';
import { buildSign } from './sign.js';
import { buildRiddle } from './riddle.js';
import { buildVote } from './vote.js';
import { buildCrusade } from './crusade.js';
import { buildAmbush } from './ambush.js';
import { buildBrawl } from './brawl.js';
import { buildFootball } from './football.js';
import { buildGuild } from './guild.js';
import { buildTreasure } from './treasure.js';
import { buildSmugglers } from './smugglers.js';
import { buildTrial, buildCourtQuarrel } from '../court.js';
import { buildPardon } from './pardon.js';
import { buildHappening } from './happening.js';
import { buildExplore } from './explore.js';
import { buildIsland } from './island.js';

const BUILDERS = {
  // owner 2026-11-14: the quarrel made up before the Judge once the Hall of Justice stands (court.js)
  quarrel: (a) => (a.story.court && a.story.step === 'peace' ? buildCourtQuarrel(a) : buildQuarrel(a)), merchants: buildMerchants, bandits: buildBandits, halloween: buildHalloween,
  fire: buildFire, rebuild: buildRebuild, wolves: buildWolves, storm: buildStorm, royal: buildRoyal, pig: buildPig, archery: buildArchery, flood: buildFlood, newyear: buildNewYear,
  tourney: buildTourney, martinmas: buildMartinmas, christmas: buildChristmas, proclaim: buildProclaim, bigfish: buildBigFish,
  chicken: buildChicken, windmill: buildWindmill, tugofwar: buildTugOfWar, haycart: buildHayCart, snowballs: buildSnowballs,
  rebel: buildRebel, race: buildJoust, joust: buildJoust, ship: buildShip, bell: buildBell, fogboat: buildFogBoat, census: buildCensus, payday: buildPayday, pies: buildPies, regatta: buildRegatta,
  decree: buildDecree, treasury: buildTreasuryDecree, raid: buildRaid, // the raid: one scene per shot (story.shot, raid.js)
  dayinlife: buildDayInLife, // a villager's day: one scene per shot too (dayinlife.js)
  escape: buildEscape, eclipse: buildEclipse,
  riddle: buildRiddle,
  vote: buildVote, // the kingdom's vote: asked, then counted (vote.js)
  trial: buildTrial, // the trial at the Hall of Justice (owner 2026-11-14): the charge, then the verdict (court.js)
  brawl: buildBrawl, // the brawl in the tavern (owner 2026-11-17): one long shot, slow motion and cuts inside it (brawl.js)
  ambush: buildAmbush, // the ambush in the forest (owner 2026-11-13): one scene per shot, both days (ambush.js)
  // owner 2026-11-23: mob football and the guild contest (their match and contest days), the treasure of the Mine, the
  // smugglers: one scene per shot
  football: buildFootball, guild: buildGuild, treasure: buildTreasure, smugglers: buildSmugglers,
  crusade: buildCrusade, // the Crusade's quest: one scene per shot (crusade.js); its call is 'crusade:announce' // the King's riddle: read out, then answered (riddle.js)
  sign: buildSign, // a sign bought with gold (owner 2026-12-01, the coin shop): one shot each (sign.js)
  news: buildNews, // news from the kingdom (owner 2026-12-08): one cut for each place (news.js)
  // owner 2026-12-14: six one-shot stories in the throne room (hallstories.js)
  sleepyguard: buildSleepyGuard, siege: buildSiege, // owner 2026-12-14: at the Second Wall's gate (gate.js)
  seastorm: buildSeaStorm, lastvoyage: buildLastVoyage, // owner 2026-12-14: at the dock (sea.js)
  duel: buildDuel, armsschool: buildArmsSchool, // owner 2026-12-14: in the forest's clearing (forest.js)
  challenge: buildChallenge, dream: buildDream, oath: buildOath,
  lesson: buildLesson, // the Founder's lesson (owner 2026-12-14): one scene per shot (lesson.js)
  falconer: buildFalconer, // a falconer's day (owner 2026-12-14): one scene per shot (falconer.js)
  honeyhunt: buildHoneyHunt, // the honey hunt in the forest (owner 2026-12-14, bees.js)
  appletheft: buildTheft, // the Golden Apple stolen in the night (owner 2026-12-14, theft.js)
  pardon: buildPardon, // the King's pardon (owner 2026-12-14): the informant found out, then the gold (step 'gold', pardon.js)
  island: buildIsland, // the larger map (owner 2026-12-22)
  explore: buildExplore, // the Explorers' discovery (owner 2026-12-19): the zone, then the King's map (step 'map', explore.js, mapArt.js)
  passing: buildHappening, traders: buildHappening, banditcamp: buildHappening, // the timed events (owner 2026-12-19): a caravan, far traders, a bandits' camp and its end (step 'raid') (happening.js, banditcamp.js)
  noble: buildThrone, // a villager the owner makes a Noble: the throne room, then the manor (step 'manor', manor.js) // the Dungeon escape and the eclipse: one scene per shot (escape.js, eclipse.js)
};

// later steps of a story told over several days (src/sim/stories.js) with a scene of their own; the other
// steps are told by the story's own scene (story.step)
// (the games at the Tournament Ground: the announcement in the square, the results, then the title in the throne room as a
// second shot of the results day, step 'crown', timeline.js)
const STEP_BUILDERS = {
  'merchants:camp': buildCamp, 'royal:feast': buildFeast,
  'race:announce': buildGamesAnnounce, 'joust:announce': buildGamesAnnounce, 'race:crown': buildThrone, 'joust:crown': buildThrone, 'noble:manor': buildManor, 'pardon:gold': buildPardon, 'crusade:announce': buildGamesAnnounce, 'football:announce': buildGamesAnnounce, 'guild:announce': buildGamesAnnounce,
  'challenge:champions': buildChampions, // owner 2026-12-14: the challenge's second day (forest.js)
  'pies:announce': buildGamesAnnounce, // owner 2026-12-14: the crier calls for pie eaters ("!join"), the contest the next day
};

export function buildStory(args) {
  const { id, step } = args.story || {};
  const fn = STEP_BUILDERS[`${id}:${step}`] || BUILDERS[id];
  return fn ? fn(args) : null;
}

/** Scenes that play at dusk: the shot cuts in and out instead of flying (the light changes). */
export const NIGHT_STORIES = new Set(['bandits', 'halloween', 'wolves', 'newyear', 'christmas']);
