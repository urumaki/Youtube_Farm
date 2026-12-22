// Story events: at most one visible scene a day (bandits at the gate, a quarrel in the square, a
// merchant caravan, Halloween...). Deterministic: depends on the seed, the date and the state.
// Tone (owner's rule): named villagers are heroes or comic characters, never villains or victims, and
// nobody gets hurt. Calendar events always happen on their date; otherwise a story happens on about
// two days in three (65%), each kind with its own cooldown so the same scene does not repeat too often.
// Owner (2026-10-21): a story can go on for a few days, one step a day: the merchants arrive, dance round
// the fire at night, then leave (`steps`). (The rule of no story on days with 15 or more new commenters was
// dropped by the owner on 2026-10-22.)
import { rng } from './prng.js';
import { TIERS, JOBS } from './tiers.js';
import { world, heightAt, MANORS } from './world.js';
import { wallLayout, insideWall2 } from './wall.js';
import { RIDDLES, RIDDLE } from './riddles.js';
import { VOTES, VOTE, voteWinner } from './votes.js';
import { timelapseDay } from './featured.js';
import { grant, goldOf } from './coins.js';
import { ZONES, MILES_PER_ZONE, discover, openDirections, withExplore, islandDue } from './explore.js';
import { HAPPENING, CAMP_STRENGTH, LOOT, beginHappening, dueHappening, endHappening } from './happenings.js';

export const PARDON_GOLD = 100; // owner 2026-12-14

export const PLACES = ['Ashford', 'the Northern Marches', 'Kingsbridge', 'the Salt Coast', 'Ravenscar', 'the Amber Vale', 'Dunmoor', 'the Eastern Isles'];
export const GOODS = ['spices', 'wool', 'salt', 'silk', 'amber', 'wine', 'iron tools', 'honey', 'dyed cloth'];
const HEROES = ['knight', 'cavalier', 'warrior', 'guard', 'fletcher'];
// the guards' tournament: the chance that the guard named first (the older name) wins a bout
export const TOURNEY_ODDS = 0.85;
export const JOUST_LOOKS = 2; // the Grand Joust's looks (grandjoust.js), one after another (owner 2026-11-24)
const BUILDERS = ['carpenter', 'stonemason'];
const COSTUMES = ['ghost', 'scarecrow', 'pumpkin']; // folk costumes only, nothing magic (owner)
// owner 2026-11-14: the trial at the Hall of Justice, comic charges and sentences only (nobody is hurt, nobody a villain).
// Owner 2026-11-14 (later): one villager accuses another, and the charge fits the accused's job: "accused by the Farmer of
// buying their potatoes for far too little" ("their", "them": the accuser). Each job: [the charge, the accusers' jobs that
// fit it best (any other villager may accuse when none of them is there)]. The rebel: talking of overthrowing the King.
export const TRIAL_CHARGES = {
  peasant: [['letting a goat eat their washing', []]], farmer: [['selling them a cart of turnips that was mostly mud', ['merchant', 'cook', 'baker']]],
  woodcutter: [['felling a tree right onto their fence', ['farmer', 'shepherd']]], fisherman: [['selling them an old boot as the catch of the day', ['cook', 'innkeeper', 'merchant']]],
  blacksmith: [['hammering so loud they could not sleep for a week', []]], baker: [['selling them a loaf that was mostly air', ['merchant', 'cook', 'innkeeper']]],
  guard: [['falling asleep at the gate and letting their pigs out of town', ['farmer', 'shepherd', 'butcher']]], stonemason: [['building their chimney upside down', []]],
  merchant: [['buying their potatoes for far too little', ['farmer']], ['selling them a cabbage painted gold as a golden apple', []]],
  innkeeper: [['watering down their ale', ['brewer']]], priest: [['preaching so long that they missed the market', ['merchant', 'farmer']]],
  miller: [['keeping a sack of their flour', ['farmer', 'baker']]], carpenter: [['making them a chair with three legs', []]],
  reeve: [['counting their sheep twice for the tax', ['shepherd', 'farmer']]], sailor: [['using their washing line as a sail', []]],
  knight: [['riding a horse through their cabbage patch', ['farmer']]], cavalier: [['leaving a horse to graze in their garden', ['farmer']]],
  bishop: [['eating their share of the feast', ['cook']]], scholar: [['borrowing their book and writing all over it', ['librarian', 'teacher', 'philosopher']]],
  mayor: [['promising them a new well and forgetting all about it', []]], weaver: [['weaving their cloak two sizes too small', ['tailor']]],
  physician: [['telling them to cure the hiccups by standing on one leg for a day', []]], apothecary: [['selling them a hair tonic that turned their hair green', ['barber']]],
  bard: [['singing a song about their snoring in the tavern', []]], taxcollector: [['taxing their chickens twice', ['farmer', 'peasant']]],
  tailor: [['sewing their sleeves shut', ['weaver']]], potter: [['selling them a jug with a hole in the bottom', ['innkeeper', 'brewer']]],
  cobbler: [['making them two left boots', []]], cooper: [['selling them a barrel that let all the ale run out', ['brewer', 'innkeeper']]],
  beekeeper: [['letting the bees move into their chimney', ['chimneysweep']]], bellfounder: [['ringing the new bell under their window at dawn', ['priest']]],
  clockmaker: [['setting their clock an hour late on market day', ['merchant']]], chronicler: [['writing in the chronicle that they are afraid of chickens', []]],
  admiral: [['sailing the whole fleet through their fishing nets', ['fisherman']]], crier: [['shouting their secrets in the market square', []]],
  executioner: [['cracking walnuts on the chopping block under their window all night', []]], fletcher: [['plucking their goose for arrow feathers', ['farmer']]],
  weirdo: [['talking to their scarecrow for three hours', ['farmer']]], beggar: [['selling them their own lost hat', []]],
  jester: [['spilling wine on their best tunic', []]], warrior: [['practising with the sword on their haystack', ['farmer', 'stablehand']]],
  toolsmith: [['selling them a hammer with no handle', ['carpenter', 'stonemason']]], brewer: [['brewing an ale so strong they sang until morning', ['innkeeper']]],
  apprentice: [['breaking their best jug while trying to help', []]], ratcatcher: [['letting the rats loose in their cellar', ['baker', 'miller', 'cook']]],
  chimneysweep: [['leaving sooty footprints all over their floor', []]], falconer: [['letting a falcon snatch their lunch', []]],
  cook: [['putting far too much salt in their stew', ['innkeeper']]], hunter: [['chasing a hare through their washing', []]],
  butcher: [['selling them sausages that were mostly bread', ['cook', 'innkeeper']]], engineer: [['testing a catapult that threw cabbages into their garden', ['farmer']]],
  shepherd: [['letting the sheep eat their flowers', ['farmer', 'beekeeper']]], tanner: [['drying smelly hides on their fence', []]],
  teacher: [['giving them a hundred lines for sneezing', ['scholar', 'apprentice']]], philosopher: [['asking them "why?" until their bread burnt', ['baker']]],
  barber: [['cutting off half of their beard', []]], astronomer: [['waking them at midnight to look at a star', []]],
  stablehand: [['lending them the slowest horse in the stables', ['messenger', 'cavalier']]], adviser: [['advising them to plant turnips in the river', ['farmer']]],
  miner: [['digging a tunnel under their cellar', []]], librarian: [['shushing them at their own wedding', []]],
  prisoner: [['slipping out of the dungeon to eat their dinner, then slipping back in', ['guard']]],
  mercenary: [['charging them a silver coin to walk them home', ['merchant']]],
  explorer: [['leading the whole village down a shortcut that ended in their cabbage patch', ['farmer']]],
  messenger: [['delivering their love letter to the wrong house', []]], sweeper: [['sweeping all the dust into their doorway', []]],
  diplomat: [['promising their cow to a foreign envoy', ['farmer']]],
  physicist: [['rolling a bronze ball down a ramp straight into their market stall', ['merchant', 'cook', 'butcher']]], bailiff: [['locking them out of the Hall of Justice by mistake', []]],
  judge: [['falling asleep during their case', []]],
  rebel: [['talking of overthrowing the King', ['guard', 'knight', 'cavalier', 'bailiff']]],
};
const CHARGE_ANY = [['letting a goat eat their washing', []]];
/** "The Merchant stands accused by the Farmer of buying their potatoes for far too little" (job labels, never names). */
export function trialCharge(e) {
  const a = JOBS[e.accused?.job]?.label || 'Villager', b = JOBS[e.accuser?.job]?.label || 'Villager';
  return `The ${a} stands accused by ${a === b ? `a fellow ${b}` : `the ${b}`} of ${e.charge}`;
}
export const TRIAL_SENTENCES = {
  pillory: 'a day in the pillory', tankards: 'washing every tankard in the tavern', sweep: 'sweeping the market square for a week',
  water: 'carrying water for the whole town', song: 'singing an apology in the square', pies: 'baking a pie for every guard',
};

/**
 * Catalog. date: 'MM-DD' calendar event; minPop: population needed; cooldown: days before it can come
 * back; weight: how likely among the stories possible today; needs(state): extra condition; steps: the
 * story goes on over several days, one step each (story.step).
 */
export const STORIES = {
  halloween: { date: '10-31', minPop: 1 },
  newyear: { date: '12-31', minPop: 1 }, // the countdown round the bonfire
  bandits: { minPop: 25, cooldown: 10, weight: 2 }, // the guard tier: someone to chase them off
  // in the square; the next quiet day they make up and share it
  quarrel: { minPop: 50, cooldown: 6, weight: 3, needs: (s) => built(s, 'market'), steps: ['quarrel', 'peace'] },
  // they arrive, dance with the villagers round a fire at night, then leave
  merchants: { minPop: 50, cooldown: 8, weight: 3, needs: (s) => built(s, 'market'), steps: ['arrive', 'camp', 'leave'] },
  // a fire in a house (nobody hurt: the neighbours put it out with buckets), rebuilt the next day
  fire: { minPop: 25, cooldown: 20, weight: 1, needs: (s) => !['rain', 'snow'].includes(s.weather), next: (story, state) => ({ id: 'rebuild', day: state.day + 1, house: story.house }) },
  rebuild: { arc: true }, // only as the day after a fire
  wolves: { minPop: 10, cooldown: 12, weight: 2 },
  // only on grey days; the day turns to rain (src/sim/simulate.js)
  storm: { minPop: 1, cooldown: 14, weight: 2, needs: (s) => ['rain', 'cloudy'].includes(s.weather) },
  // the King (the channel's owner) rides through town in his carriage; named villagers cheer in the front row
  // he rides in, holds a feast in the square, then rides out again
  royal: { minPop: 30, cooldown: 12, weight: 2, needs: (s) => !['rain', 'snow', 'storm'].includes(s.weather), steps: ['arrive', 'feast', 'leave'] },
  pig: { minPop: 20, cooldown: 8, weight: 2 }, // a pig loose in the square, the farmer gives chase
  // sandbags on the bank; the next quiet day the water goes down and the wall has held
  flood: { minPop: 30, cooldown: 25, weight: 2, needs: (s) => s.weather === 'rain', steps: ['rise', 'recede'] },
  // the heats, then the final with the winner's rosette
  archery: { minPop: 40, cooldown: 12, weight: 2, needs: (s) => !['rain', 'snow'].includes(s.weather), steps: ['heats', 'final'] },
  // the guards' tournament (owner 2026-10-25): a knockout over three days among eight named guards, the winner becomes
  // Captain of the Guard (state.guardCaptain)
  tourney: { minPop: 60, cooldown: 30, weight: 2, needs: (s) => namedVillagers(s).filter((n) => n.job === 'guard').length >= 8 && !['rain', 'snow'].includes(s.weather), steps: ['round1', 'semis', 'final'] },
  // owner 2026-10-25: St Martin's Day, the new wine opened in the square; Christmas Eve round the Yule fire in the snow (the
  // day turns to snow, simulate.js)
  martinmas: { date: '11-11', minPop: 1 },
  christmas: { date: '12-24', minPop: 1 },
  // on the day the kingdom reaches a new goal the crier reads the proclamation to the square (before any other story)
  proclaim: { onUnlock: true, minPop: 1 },
  // the fisherman's huge catch carried into the square on a pole, roasted for everyone the next quiet day
  bigfish: { minPop: 10, cooldown: 14, weight: 2, steps: ['catch', 'roast'] },
  // a hen loose in the tavern, the drinkers chasing it between the tables until it flies out of the window
  chicken: { minPop: 50, cooldown: 10, weight: 2, needs: (s) => built(s, 'tavern') },
  // a gale spins the windmill's sails far too fast; the miller and two helpers haul on the brake rope
  windmill: { minPop: 100, cooldown: 14, weight: 2, needs: (s) => built(s, 'windmill') },
  // guards against farmers at the rope over a mud puddle; the losers slide into the mud
  tugofwar: { minPop: 50, cooldown: 12, weight: 2, needs: (s) => teamOf(s, GUARDS).length >= 2 && teamOf(s, LAND).length >= 2 && !['rain', 'snow'].includes(s.weather) },
  // a hay cart stuck in the mud of a gate of the Second Wall, pushed out by named villagers (the hay comes down on them)
  haycart: { minPop: 250, cooldown: 12, weight: 2, needs: (s) => built(s, 'wall2') && s.weather !== 'snow' },
  // a snowball fight in the square, two teams of named villagers; only on snowy days
  snowballs: { minPop: 20, cooldown: 5, weight: 3, needs: (s) => s.weather === 'snow' },
  // owner 2026-10-27: a commenter who talks of overthrowing the king ("kill the king", "revolution!") spends a day in the
  // pillory while named villagers pelt them with tomatoes and the executioner chops a cabbage on the block as a warning.
  // Comic, nobody hurt; never drawn otherwise, at most once every 10 days, the newest rebel of the last 10 days (rebelDay;
  // owner 2026-11-19: 10 days, was 7, so the other stories get more days).
  rebel: { onComment: true, minPop: 1, cooldown: 10, needs: (s) => built(s, 'pillory') },
  // owner 2026-10-28: the games at the Tournament Ground are two events of two days each, the chariot race and the joust.
  // Day 1 ('announce'): the town crier reads the proclamation in the square and every guard may enter by commenting "!join"
  // (owner 2026-10-29: `state.gamesEntrants`, guards only, simulate.js; emptied when a game is run). Day 2 ('results'): the
  // entrants are drawn among the guards who joined (the others
  // fill the places left), the longer a guard has had their name the better their chance (`drawGuards`); the race or the
  // joust, then the King names the winner in the throne room: a Cavalier for the race, a Knight for the joust. Only named
  // guards ride, never the Captain of the Guard
  race: { minPop: 100, cooldown: 14, weight: 3, needs: (s) => built(s, 'tournament') && jousters(s).length >= 4 && !['rain', 'snow'].includes(s.weather), steps: ['announce', 'results'] },
  // owner 2026-11-01: the joust's results day is the Grand Joust, a knockout of eight guards that takes the whole video
  // (`takeover` on that step, timeline.js; raid.js style), at least 14 days apart
  joust: { minPop: 100, cooldown: 14, weight: 3, takeover: ['results'], needs: (s) => built(s, 'tournament') && jousters(s).length >= 8 && !['rain', 'snow'].includes(s.weather), steps: ['announce', 'results'] },
  // owner 2026-10-27 (stories with a beginning and an end keep viewers watching): six more.
  // A merchant ship sails into the harbor with named villagers waving on the quay, the next day named porters unload it,
  // then it sails away
  ship: { minPop: 500, cooldown: 14, weight: 3, needs: (s) => built(s, 'harbor') && !['rain', 'snow'].includes(s.weather), steps: ['arrive', 'unload', 'leave'] },
  // a new bell for the church: the bronze poured into the mould at the Bell Foundry, the mould broken open and the bell
  // rung for the first time, then hauled up into the bell tower by named villagers on the rope
  bell: { minPop: 4000, cooldown: 40, weight: 3, needs: (s) => built(s, 'bell_foundry') && (built(s, 'cathedral') || built(s, 'chapel')), steps: ['pour', 'cool', 'raise'] },
  // only on foggy days: a fisherman lost in the fog on the river; named villagers light a beacon fire at the end of the
  // pier and ring a hand bell until the boat comes home
  fogboat: { minPop: 10, cooldown: 10, weight: 4, needs: (s) => s.weather === 'fog' && built(s, 'dock') },
  // the census at the Counting House: named villagers queue at the clerk's table, and the count reaches the kingdom's
  // number (1 subscriber = 1 villager)
  census: { minPop: 250, cooldown: 21, weight: 2, needs: (s) => built(s, 'counting_house') },
  // owner 2026-11-17 (a commenter asked for a tavern fight several days running): a brawl in the tavern. Two named villagers
  // (first the commenters who asked for one in the last 14 days, `brawlDay`) argue, then fight in slow motion while named
  // drinkers throw a tankard and a stool; the guards burst in, everyone freezes, and the two mend the broken table and sweep
  // up while the innkeeper fumes. Comic: every swing misses, nobody gets hurt. Much likelier while someone has asked
  // owner 2026-12-22, payday at the Counting House (stories/payday.js): the villagers whose commenters wrote last are handed their
  // purses, then the five with the most gold (coins.js) empty their sacks, the richest last. Nothing is paid for it: the gold
  // shown is what each has. Approved by the owner 2026-12-22
  payday: { minPop: 250, cooldown: 21, weight: 3, needs: (s) => built(s, 'counting_house') && richest(s, 5).length === 5 },
  brawl: { minPop: 50, cooldown: 12, weight: (s) => (brawlersWaiting(s).length ? 8 : 2), needs: (s) => built(s, 'tavern') && namedVillagers(s).length >= 2 },
  // a pie eating contest in the tavern: three named villagers, stacks of pies, one winner. Owner 2026-12-14: two days, as
  // mob football: the crier calls for eaters ('announce', anyone named enters with "!join", `state.eventEntrants`), then
  // the contest ('contest'); a contest the kingdom voted for goes straight to its contest day (still open to "!join")
  pies: { minPop: 50, cooldown: 12, weight: 2, steps: ['announce', 'contest'], needs: (s) => built(s, 'tavern') },
  // a rowing race on the river past the dock, three boats with named rowers, the crowd on the pier
  regatta: { minPop: 30, cooldown: 14, weight: 2, needs: (s) => built(s, 'dock') && !['rain', 'snow', 'fog'].includes(s.weather) },
  // owner 2026-10-28: the crier proclaims once that guards become Knights and Cavaliers only by winning at the Tournament
  // Ground (asking makes a guard), on the first day it can be once the Tournament Ground stands
  decree: { minPop: 100, once: true, needs: (s) => built(s, 'tournament') },
  // owner 2026-12-01, the coin shop: the crier proclaims once that the Royal Treasury opens (how gold is earned and spent:
  // treasury.js, overlay.js's coin card), on the first day it can be from the launch
  treasury: { minPop: 1, once: true, needs: (s) => s.date >= TREASURY_LAUNCH },
  // owner 2026-10-30 (the views were dropping: an event that breaks the format): the night raid, over two days that take
  // the whole video (`takeover`, timeline.js). Day 1 (`attack`): bandits out of the northern woods set roofs on fire with
  // burning arrows, the named guards run to the Second Wall, the gate gives way, a named villager's house burns, three
  // houses are lost and a named villager is missing. Day 2 (`rescue`, the very next day: `urgent` comes before the
  // calendar and a proclamation): the burnt houses are repaired, five named guards chase the bandits off and free the
  // missing villager, the town cheers them home through the gate, the crier proclaims the bandits gone. Nobody gets hurt.
  // At least 30 days apart; never on a day the video must show a building, nor the day before a calendar event.
  raid: { minPop: 500, cooldown: 30, weight: 3, urgent: true, takeover: true, steps: ['attack', 'rescue'],
    needs: (s, o = {}) => built(s, 'wall2') && teamOf(s, GUARDS).length >= 5 && !['rain', 'snow'].includes(s.weather) && !o.buildingShots
      && !Object.values(STORIES).some((x) => x.date === tomorrow(s)) },
  // owner 2026-11-01: a day in the life of one named villager takes the whole video, keeping the counter and the day line at
  // the start (src/render/scene/stories/dayinlife.js): the camera drops from the sun into their head, then their day, and
  // the night's moon turns back into the sun so the video loops. So far the scholar: the lane with an open book, the
  // University's great doors, its corridor full of talk, a lecture, reading by candlelight. Never on a day the video must
  // show a building
  dayinlife: { minPop: 1000, cooldown: 14, weight: 3, takeover: true,
    needs: (s, o = {}) => built(s, 'university') && namedVillagers(s).some((n) => n.job === 'scholar') && !['rain', 'snow', 'fog'].includes(s.weather) && !o.buildingShots },
  // owner 2026-11-05: two more stories that take the whole video (src/render/scene/stories/escape.js, eclipse.js), each
  // with "Subscribe to join the kingdom" at the bottom of their last shot. They keep the counter and the day line at the start and
  // end with the usual wide shot, goal and call to action. Never on a day the video must show a building.
  // The Dungeon escape: the named prisoners dig out of their cell with a spoon at night, come up through the paving of the
  // market square in the morning, the named guards give chase between the stalls, and they are caught at the bread cart
  // with their mouths full and marched back down, waving. Comic: nobody gets hurt
  escape: { minPop: 3250, cooldown: 30, weight: 3, takeover: true,
    needs: (s, o = {}) => built(s, 'dungeon') && built(s, 'market') && namedVillagers(s).filter((n) => n.job === 'prisoner').length >= 2
      && teamOf(s, GUARDS).length >= 2 && !['rain', 'snow'].includes(s.weather) && !o.buildingShots },
  // A solar eclipse at noon: the moon slides over the sun, the light fails, the square stops and stares, comic panic (a
  // bucket on a head, someone under a cart, the bell rung), the dark with the sun's ring and the stars, a scholar (or a
  // priest) explaining with a book that it is only the moon, then the light comes back and the town cheers. Nothing magic:
  // the narrator says what it is. Only on a clear day
  // owner 2026-11-07: a villager the owner makes a Noble (scripts/ennoble.js, `state.ennoble`), only by hand, never by chance
  // nor from a comment: the King gives the title in the throne room, then the Noble's new manor with its sign "Noble" and
  // the name under it (stories/manor.js). An honour, not a job: the villager keeps their job
  noble: { manual: true, minPop: 1 },
  // owner 2026-12-08 (the commenters asked for news of the Observatory, the new docks and the Mine): news from the kingdom,
  // only by hand (`state.news`: [{ day, places? }]), never by chance: one shot of each place with a named villager who works
  // there (stories/news.js); the same day the New Docks begin (COMMISSION_FROM in tiers.js)
  news: { manual: true, minPop: 1 },
  // owner 2026-12-14: each time the parser is fixed for jobs it changed wrongly, the story of it: an informant had lied to the
  // King about those villagers; found out, he runs off, and the King pardons them and gives each PARDON_GOLD gold (only by
  // hand, `state.pardon`: [{ day, ids }], scripts/pardon.js; stories/pardon.js: the throne room, then step 'gold')
  pardon: { manual: true, minPop: 1 },
  // owner 2026-12-19: the Explorers' miles (src/sim/explore.js): every MILES_PER_ZONE miles a zone is found, never by chance: on the
  // first free day (after the decrees read once, before the rebel), its set, then the King's map (stories/explore.js, step 'map')
  explore: { manual: true, minPop: 1 },
  // owner 2026-12-22: the first map is whole (explore.js islandDue): on the first free day after it, once, the Explorers unroll a much
  // larger one before the King, and the kingdom turns out to lie on an island (stories/island.js)
  island: { manual: true, minPop: 1 },
  // owner 2026-12-19, the timed events (src/sim/happenings.js, stories/happening.js): the shot that opens one; the bandits' camp has an
  // end too, the first free day from its last ('raid': taken, or found empty)
  passing: { manual: true, minPop: 1 },
  traders: { manual: true, minPop: 1 },
  banditcamp: { manual: true, minPop: 1, steps: ['camp', 'raid'] },
  // owner 2026-12-14: the Golden Apple stolen (stories/theft.js): at night a hooded thief lifts it off its pedestal in the
  // throne room and runs; in the morning the King storms, the named guards search and find nothing. Never found: the
  // Crusade can ride out to win it back (`crusade` needs it gone). At least 14 days after it came home.
  // `draft`: written, not yet approved by the owner: never picked by chance (test renders only: --story appletheft)
  // owner 2026-12-14 (a commenter's idea): the honey hunt in the forest (stories/bees.js): the named beekeeper and two named
  // villagers find a wild hive in an old oak; smoke, the ladder, the comb, the bees, a fall and a swollen face. One day, any
  // weather but rain and snow. `draft` until the owner approves it
  honeyhunt: { minPop: 200, cooldown: 21, weight: 3, draft: true,
    needs: (s) => built(s, 'apiary') && namedVillagers(s).length >= 3 && !['rain', 'snow'].includes(s.weather) },
  // owner 2026-12-14: a falconer's day takes the whole video (stories/falconer.js): the hood off in the hunters' clearing, the
  // falcon climbing out over the trees, through its eyes over the roofs and round the castle, behind it high over the
  // kingdom, the stoop on the lure, back on the glove. Clear skies only; never on a day the video must show a building
  falconer: { minPop: 500, cooldown: 30, weight: 3, takeover: true, // (approved by the owner 2026-12-14)
    needs: (s, o = {}) => namedVillagers(s).some((n) => n.job === 'falconer') && s.weather === 'clear' && !o.buildingShots },
  // owner 2026-12-14: the Founder's lesson takes the whole video (stories/lesson.js): a named scholar teaches six named
  // villagers how the kingdom began, the story in a thought bubble (the meadow and the Founder's flag, the first hut, the
  // houses, the castle); one pupil falls asleep and gets the ruler, another doodles and gets it on the knuckles. Any weather
  lesson: { minPop: 500, cooldown: 30, weight: 3, takeover: true, draft: true,
    needs: (s, o = {}) => namedVillagers(s).length >= 7 && !o.buildingShots },
  // owner 2026-12-14, more stories in the throne room (stories/hallstories.js), all `draft` until approved: a rival kingdom's
  // challenge; the King's nightmare; the newest named guards' night vigil and oath. (The pig's trial was dropped by the owner
  // the same day; the banquet and the deserter on 2026-12-15: "un subscriber non può mai essere un cattivo nel regno".)
  // The challenge has two days (owner 2026-12-14: "non ha senso se poi non si vede la challenge il giorno dopo"): the
  // letter in the throne room, then the champions' duel in the clearing (stories/forest.js buildChampions), won by ours.
  challenge: { minPop: 300, cooldown: 30, weight: 2, draft: true, steps: ['letter', 'champions'], needs: (s) => namedVillagers(s).length >= 4 && teamOf(s, ['knight', 'guard', 'cavalier']).length >= 1 && !['rain', 'snow'].includes(s.weather) },
  dream: { minPop: 300, cooldown: 30, weight: 2 }, // approved by the owner 2026-12-15
  oath: { minPop: 300, cooldown: 30, weight: 2, needs: (s) => teamOf(s, ['guard']).length >= 2 }, // approved by the owner 2026-12-15
  // owner 2026-12-14, three in the forest's clearing (stories/forest.js), `draft`: a duel at dawn between two named knights
  // (one wounded on the arm); the school of arms (a named sergeant, four named recruits, push-ups). (The knight errant's
  // bridge was dropped by the owner 2026-12-15.)
  duel: { minPop: 300, cooldown: 30, weight: 2, draft: true, needs: (s) => teamOf(s, ['knight', 'guard', 'cavalier']).length >= 2 && !['rain', 'snow'].includes(s.weather) },
  // owner 2026-12-15: the school of arms always has a knight giving the orders (a named knight, else nobody's knight), and he
  // sends the recruits apart before the push-ups
  armsschool: { minPop: 300, cooldown: 30, weight: 2, draft: true, needs: (s) => namedVillagers(s).length >= 5 && !['rain', 'snow'].includes(s.weather) },
  // (The barber-surgeon's tooth in the tavern was dropped by the owner 2026-12-15.)
  // (The serious ones in the market square, the plague doctor, the hungry winter, the granary fire and the old knight's
  // funeral, were all dropped by the owner 2026-12-15.)
  // owner 2026-12-14, two at the Second Wall's gate (stories/gate.js), `draft`: a named guard asleep on watch and the named
  // sergeant's bucket of water; the siege (an army camped before the gate, a volley, a named guard hit in the shoulder)
  sleepyguard: { minPop: 300, cooldown: 30, weight: 2, draft: true, needs: (s) => built(s, 'wall2') && teamOf(s, ['guard']).length >= 2 },
  siege: { minPop: 1000, cooldown: 60, weight: 1, draft: true, needs: (s) => built(s, 'wall2') && teamOf(s, ['guard']).length >= 4 && !['rain', 'snow'].includes(s.weather) },
  // owner 2026-12-14, two serious ones at the dock (stories/sea.js), `draft`: a named fisherman caught out in a storm, guided
  // home by lanterns and the bell; the oldest named fisherman's last voyage, his oars passed to the newest one
  seastorm: { minPop: 300, cooldown: 45, weight: 1, draft: true, needs: (s) => built(s, 'dock') && teamOf(s, ['fisherman']).length >= 1 && namedVillagers(s).length >= 3 },
  lastvoyage: { minPop: 300, cooldown: 90, weight: 1, draft: true, needs: (s) => built(s, 'dock') && teamOf(s, ['fisherman']).length >= 2 && !['rain', 'snow'].includes(s.weather) },
  appletheft: { minPop: 1000, cooldown: 30, weight: 3, draft: true,
    needs: (s) => appleHome(s) && s.day - (s.storyLog?.crusade ?? -99) >= 14 && namedVillagers(s).some((n) => n.job === 'guard') },
  // owner 2026-11-07: the Crusade, over two days, guards only. Day 1 ('announce'): the town crier calls for Crusaders to
  // win back the lost relic; guards enter by commenting "!join" (as for the games: `state.gamesEntrants`, simulate.js).
  // Day 2 ('quest') takes the whole video (stories/crusade.js): the guards who joined (up to six; the places left drawn
  // among the other named guards, the longest named first, as for the games) ride out as Crusaders in white and red over
  // their plate, a named Knight at their head, to an abandoned mausoleum; four bandits inside are knocked out cold and the
  // Golden Apple is brought home. Crusader is for that day only (`crusaderDay`): their job stays. Needs the Second Wall's
  // gate (the raid's), a named Knight and four named guards; never on a day the video must show a building
  // Owner 2026-12-05: three days. The quest ('quest') ends on a twist, a cliffhanger: as the Knight lifts the apple the
  // crypt shakes and a slab seals the way out. Day 3 ('home', the very next day: `urgent`) the same Crusaders find a tunnel,
  // carry the bandits out with them, the mausoleum falls behind them and the town cheers them home. `carry`: each step
  // hands its own story on to the next (the quest's cast to 'home'). Not begun when a calendar event or the time-lapse
  // falls on one of the next two days (the urgent steps would take their place)
  // Owner 2026-12-14: once home, the Golden Apple stays on show in the throne room (`appleHome`), and the Crusade rides out
  // again only after a thief has taken it (`appletheft`)
  crusade: { minPop: 1000, cooldown: 21, weight: 3, steps: ['announce', 'quest', 'home'], takeover: ['quest', 'home'], urgent: true, carry: true,
    needs: (s, o = {}) => !appleHome(s) && built(s, 'wall2') && namedVillagers(s).some((n) => n.job === 'knight') && jousters(s).length >= 4
      && !['rain', 'snow'].includes(s.weather) && !o.buildingShots
      && !Object.values(STORIES).some((x) => x.date === tomorrow(s) || x.date === tomorrow(s, 2)) && !timelapseDay(s.day + 1) && !timelapseDay(s.day + 2) },
  // owner 2026-11-07: the King's riddle, over two days. Day 1 ('announce'): the town crier reads a riddle (riddles.js) from
  // the dais in the market square: the King has a doubt, and whoever solves it is rewarded; scholars only, by commenting
  // "!answer" and the answer. Day 2 ('answer'): the first two named scholars who answered right on that video
  // (`state.riddleSolvers`, simulate.js) are made Engineers, and the crier reads the answer. Once the Engineers are in the
  // kingdom (2,500), with at least two named scholars; never on a day the video must show a building
  riddle: { minPop: 2500, cooldown: 14, weight: 3, steps: ['announce', 'answer'],
    needs: (s, o = {}) => built(s, 'market') && namedVillagers(s).filter((n) => n.job === 'scholar').length >= 2 && !o.buildingShots },
  // owner 2026-11-10 (the comments decide what happens): the kingdom's vote, over two days. Day 1 ('announce'): the town crier
  // asks the people to choose between two events (votes.js); every commenter votes once with "!vote A" or "!vote B". Day 2
  // ('result'): the crier reads the count (`state.voteTally`, simulate.js), and the event that won is the next day's story
  // (`state.storyArc`, whatever its cooldown). Never on a day the video must show a building
  vote: { minPop: 1000, cooldown: 7, weight: 4, steps: ['announce', 'result'],
    needs: (s, o = {}) => built(s, 'market') && !o.buildingShots && openVotes(s).length > 0 },
  // owner 2026-11-13: the ambush in the forest, over two days that take the whole video (stories/ambush.js). Day 1 ('ambush'):
  // the kingdom's cart on a path through the forest, two named merchants on the box, two named guards in front and four
  // behind; bandits leap out of the trees, the guards stand and fight, the merchants whip the horses and the cart gets away
  // to fetch help; it ends on the fight, a cliffhanger. Day 2 ('rescue', the very next day: `urgent`): the six guards, worn
  // out, a few bandits out cold round them, are slowly surrounded by more bandits, until the cavalry of the town (named
  // Cavaliers and Knights first, the cart behind them) charges in and the bandits run. Nobody gets hurt. At least 30 days
  // apart; never on a day the video must show a building, nor the day before a calendar event or a time-lapse
  ambush: { minPop: 500, cooldown: 30, weight: 3, urgent: true, takeover: true, steps: ['ambush', 'rescue'],
    needs: (s, o = {}) => teamOf(s, ['guard']).length >= 4 && !['rain', 'snow'].includes(s.weather) && !o.buildingShots
      && !Object.values(STORIES).some((x) => x.date === tomorrow(s)) && !timelapseDay(s.day + 1) },
  // owner 2026-11-14: the trial at the Hall of Justice, over two days. Day 1 ('trial'): a named villager accuses another of a
  // comic charge that fits the accused's job (TRIAL_CHARGES), both picked first among the villagers whose commenters wrote
  // since the day before (`names[id].seenDay`), so they are likely still around. Day 2 ('verdict'): the comments the two wrote
  // since are read (simulate.js `state.trialLikes`): the one whose comment has the most likes wins (a tie: the accused); the
  // only one who commented wins; neither: the court dismisses the case. The accuser wins: guilty, a comic sentence. A villager
  // who talked of overthrowing the King stands trial first once the court stands (pickStory: the rebel, accused by a guard),
  // and goes to the pillory the next day only if found guilty
  trial: { minPop: 1000, cooldown: 10, weight: 3, steps: ['trial', 'verdict'], needs: (s) => built(s, 'court') && namedVillagers(s).length >= 6 },
  eclipse: { minPop: 500, cooldown: 45, weight: 2, takeover: true,
    needs: (s, o = {}) => built(s, 'market') && s.weather === 'clear' && namedVillagers(s).length >= 4 && !o.buildingShots },
  // owner 2026-11-23: four more big events, for every weather (rain and fog blocked most of the others).
  // Mob football (stories/football.js): day 1 ('announce') the crier calls everyone to play, any named villager enters by
  // commenting "!join" (simulate.js `state.eventEntrants`); day 2 ('match') takes the whole video at the Tournament Ground,
  // Reds against Blues, ten a side (`FOOTBALL_SIDE`): those who joined first (by seniority when more joined), the other
  // named villagers fill the places. Comic: piles of players, falls in the mud, the ball in the hay. Any weather.
  football: { minPop: 200, cooldown: 21, weight: 3, steps: ['announce', 'match'], takeover: ['match'], needs: (s) => built(s, 'tournament') && namedVillagers(s).length >= 12 },
  // The guild contest (stories/guild.js): day 1 the crier calls the craftsmen, a named craftsman enters with "!join"; day 2
  // ('contest') takes the whole video in a pavilion on the market square (rain on its roof): four craftsmen of four trades
  // at their benches, two tasks, the King judges, two go on to the final, the winner gets the King's medal
  guild: { minPop: 200, cooldown: 21, weight: 3, steps: ['announce', 'contest'], takeover: ['contest'], needs: (s) => built(s, 'market') && crafters(s).length >= 4 },
  // The treasure of the Mine (stories/treasure.js), three days that take the whole video, underground (any weather): the
  // miners break through into an old tunnel ('breach', a cliffhanger), the expedition with lanterns and the rockfall behind
  // them ('tunnel', a cliffhanger: trapped, nobody hurt), the draught of air, the chest of old coins and the way out to
  // daylight, the town cheering the chest to the Counting House ('gold')
  treasure: { minPop: 500, cooldown: 30, weight: 3, urgent: true, takeover: true, steps: ['breach', 'tunnel', 'gold'],
    needs: (s) => built(s, 'mine') && namedVillagers(s).filter((n) => n.job === 'miner').length >= 2 },
  // The smugglers (stories/smugglers.js), two nights that take the whole video at the harbour (fog helps): the guards
  // hide and watch a boat with no lights unload, a guard sneezes ('watch', a cliffhanger); the chase on the quay, the
  // smugglers in the water, fished out with a net at dawn, their crates opened ('chase'). Smugglers have no names
  smugglers: { minPop: 500, cooldown: 30, weight: 3, urgent: true, takeover: true, steps: ['watch', 'chase'],
    needs: (s) => (built(s, 'harbor') || built(s, 'dock')) && namedVillagers(s).filter((n) => n.job === 'guard').length >= 4 },
};
// the trades of the guild contest (owner 2026-11-23): those whose work makes a thing at a bench or a forge
export const CRAFTS = ['blacksmith', 'toolsmith', 'carpenter', 'potter', 'cooper', 'cobbler', 'tailor', 'weaver', 'baker', 'brewer', 'fletcher', 'tanner', 'clockmaker', 'bellfounder'];
const crafters = (s) => namedVillagers(s).filter((n) => CRAFTS.includes(n.job));
export const TREASURY_LAUNCH = '2026-12-01'; // the Treasury's decree, read once from this day (owner 2026-12-01)
export const FOOTBALL_SIDE = 10; // players a side (owner 2026-11-23)
export const GUILD_SIZE = 4; // craftsmen in the contest
// owner 2026-12-21: the winner's piece breaks in the final (guild.js); the words on screen and in the narration
const GUILD_BREAK = { blacksmith: 'The sword breaks!', carpenter: 'The casket falls apart!', baker: 'The loaf falls apart!', fletcher: 'The bow snaps!' };
export const guildBreak = (job) => GUILD_BREAK[job] || 'It falls apart!';
export const GUILD_TASKS = ['something useful for the kingdom', 'something fit for the King', 'something for the winter'];
/** Who may enter the open event by "!join" (simulate.js): football and the pies anyone named, the guild contest a craftsman. */
export function canEnter(eventId, job) {
  return eventId === 'football' || eventId === 'pies' || (eventId === 'guild' && CRAFTS.includes(job));
}
/** The event taking "!join" today: the step after its announcement is next (or an announcement the owner set). */
export function openEvent(state) {
  const a = state.storyArc;
  if (!a) return null;
  if ((a.id === 'football' && a.step === 'match') || ((a.id === 'guild' || a.id === 'pies') && a.step === 'contest')) return a.id;
  if ((a.id === 'football' || a.id === 'guild' || a.id === 'pies') && a.step === 'announce' && a.owner) return a.id;
  return null;
}
/**
 * n named villagers for an event, those who commented "!join" first (`state.eventEntrants`, still allowed), then the
 * others; each pool weighted by seniority as the games' riders (`drawGuards`). `ok(villager)` says who may take part.
 */
function drawEntrants(state, r, n, ok, exclude = []) {
  const all = namedVillagers(state).filter((v) => ok(v) && !exclude.some((e) => e && e.id === v.id));
  const entered = new Set(state.eventEntrants || []);
  const joined = all.filter((v) => entered.has(v.id)), rest = all.filter((v) => !entered.has(v.id));
  const out = [];
  for (const pool of [joined, rest]) {
    const line = [...pool].sort((a, b) => a.day - b.day || a.id - b.id);
    const w = new Map(line.map((g, i) => [g.id, 1 + 0.9 * (line.length > 1 ? (line.length - 1 - i) / (line.length - 1) : 1)]));
    const left = [...line];
    while (out.length < n && left.length) {
      const g = r.weighted(left, (x) => w.get(x.id));
      out.push({ ...strip(g), joined: pool === joined });
      left.splice(left.indexOf(g), 1);
    }
  }
  return out;
}
// the votes whose two events the kingdom can hold (their buildings, their people; the weather is the day's own)
const holds = (s, id) => s.subscriberCount >= (STORIES[id].minPop ?? 1) && (!STORIES[id].needs || STORIES[id].needs({ ...s, weather: 'clear' }));
const openVotes = (s) => VOTES.filter((v) => holds(s, v.a.story) && holds(s, v.b.story));
const tomorrow = (s, n = 1) => new Date(Date.parse(s.date) + n * 86400000).toISOString().slice(5, 10);

/** True when the story ({ id, step }) takes the whole video (the raid; the Grand Joust's results day). */
export function takesOver(story) {
  const t = story && STORIES[story.id]?.takeover;
  return t === true || (Array.isArray(t) && t.includes(story.step));
}
const GUARDS = ['guard', 'knight'], LAND = ['farmer', 'peasant', 'shepherd'];
const teamOf = (s, jobs) => namedVillagers(s).filter((n) => jobs.includes(n.job));
const STORY_CHANCE = 0.65; // owner 2026-11-05: 65% (was 50%)
// owner 2026-11-19: a rainy day has a story 35% more often (65% -> 87.75%), from the stories rain allows
export const storyChance = (weather) => (weather === 'rain' ? STORY_CHANCE * 1.35 : STORY_CHANCE);

function built(state, id) {
  return state.buildings.some((b) => b.id === id && b.status === 'done');
}

/**
 * Named villagers living in the kingdom today, in the order the casts take them (owner 2026-12-01: the same four newest
 * villagers were in the stories of three days running, while those who comment every day were not seen): first those who
 * commented in the last ACTIVE_DAYS days (`names[id].seenDay`), the ones not in a story for the longest time first
 * (`state.lastCast`, never before all), then the latest to comment; then everyone else, newest first.
 */
const ACTIVE_DAYS = 7;
/**
 * The Golden Apple is in the throne room (owner 2026-12-14): brought home by the Crusade ('home' sets `state.goldenApple`), until
 * a thief takes it (`appletheft`). A kingdom saved before the flag: home once a Crusade was told and is not still running.
 */
export function appleHome(state) {
  if (!state) return false;
  if (state.goldenApple !== undefined) return state.goldenApple === 'home';
  return state.storyLog?.crusade !== undefined && state.storyArc?.id !== 'crusade';
}

function namedVillagers(state) {
  const seen = (n) => state.names[n.id]?.seenDay ?? n.day;
  const active = (n) => seen(n) >= state.day - ACTIVE_DAYS;
  const cast = (n) => state.lastCast?.[n.id] ?? -Infinity;
  return Object.entries(state.names || {})
    .map(([id, n]) => ({ id: Number(id), name: n.name, job: state.villagers[Number(id)]?.job ?? n.job, day: n.day ?? 0, ...(n.bow ? { bow: true } : {}) }))
    .filter((n) => n.id < state.villagers.length)
    .sort((a, b) => active(b) - active(a) || (active(a) && (cast(a) - cast(b) || seen(b) - seen(a))) || b.day - a.day || a.id - b.id);
}

/** The `n` named villagers with the most gold, the richest first (the one named earlier when they have the same). */
function richest(state, n) {
  return namedVillagers(state).filter((v) => state.names[v.id].author).map((v) => ({ ...v, gold: goldOf(state, state.names[v.id].author) }))
    .sort((a, b) => b.gold - a.gold || a.day - b.day || a.id - b.id).slice(0, n);
}

/** Remember who was in today's story (every named villager in it, its crowds and roles), for the casts of the next days. */
export function markCast(state, story) {
  if (!story) return;
  state.lastCast = { ...(state.lastCast || {}) };
  const walk = (v) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object' && Number.isInteger(v.id) && typeof v.name === 'string') state.lastCast[v.id] = state.day;
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  for (const [k, v] of Object.entries(story)) if (k !== 'id' && k !== 'step') walk(v);
}

/** A villager for the cast: a named one when possible (commenters like to see themselves). */
function castMember(state, r, pool, exclude = []) {
  const free = pool.filter((n) => !exclude.some((e) => e.id === n.id));
  if (free.length) return r.pick(free.slice(0, 12));
  const ids = state.villagers.map((v) => v.id).filter((id) => !exclude.some((e) => e.id === id));
  if (!ids.length) return null;
  const v = state.villagers[r.pick(ids)];
  return { id: v.id, name: v.name ?? null, job: v.job };
}

/**
 * Named villagers of these jobs for the other people in a role (owner 2026-10-25: the guards beside the heroes, the escort,
 * the folk with torches...): up to n, not already in the cast, picked among the newest; fewer when there are not enough.
 */
function roleCast(state, r, jobs, n, exclude = []) {
  const pool = namedVillagers(state).filter((v) => jobs.includes(v.job) && !exclude.some((e) => e.id === v.id)).slice(0, 12), out = [];
  while (out.length < n && pool.length) out.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
  return out;
}

export const NEWS_PLACES = ['observatory', 'mine', 'harbor'];

const BUILD = {
  halloween(state, r) {
    const named = namedVillagers(state).slice(0, 8);
    return { cast: named.map((n, i) => ({ ...n, costume: COSTUMES[(i + r.int(0, 2)) % COSTUMES.length] })) };
  },
  bandits(state, r) {
    const named = namedVillagers(state);
    const heroes = named.filter((n) => HEROES.includes(n.job)).slice(0, 2);
    if (!heroes.length && named.length) heroes.push(r.pick(named.slice(0, 12))); // a brave villager steps in
    const guards = r.int(2, 3);
    return { cast: heroes, bandits: r.int(5, 7), guards, guardCast: roleCast(state, r, ['guard', 'knight'], guards, heroes) };
  },
  quarrel(state, r, arc) {
    if (arc?.data) {
      // the same two make up; owner 2026-11-14: once the Hall of Justice stands, half the time before the Judge
      const court = built(state, 'court') && r.chance(0.5);
      const judge = court ? roleCast(state, r, ['judge'], 1, arc.data.cast)[0] || null : null;
      return { cast: arc.data.cast, over: arc.data.over, ...(court ? { court: true, judge: judge && strip(judge) } : {}) };
    }
    const named = namedVillagers(state);
    const a = castMember(state, r, named);
    const b = a && castMember(state, r, named, [a]);
    if (!a || !b) return null;
    return { cast: [a, b], over: r.pick(['chicken', 'goat', 'cabbage']) };
  },
  merchants(state, r, arc) {
    // at the camp fire the newest named villagers dance with the merchants; they wave goodbye when they leave
    if (arc?.data) return { ...arc.data, cast: namedVillagers(state).slice(0, arc.step === 'camp' ? 6 : 4) };
    return { cast: [], from: r.pick(PLACES), goods: r.pick(GOODS), wagons: r.int(2, 3) };
  },
  fire(state, r) {
    // a house without named villagers burns (they are never victims); named villagers lead the buckets
    const named = namedVillagers(state);
    const namedIds = new Set(named.map((n) => n.id));
    const houses = state.houses.filter((h) => h.status === 'occupied' && h.occupants.length && !h.occupants.some((id) => namedIds.has(id)));
    if (!houses.length) return null;
    const heroes = named.length ? [r.pick(named.slice(0, 12))] : [];
    const other = named.filter((n) => !heroes.includes(n));
    if (other.length) heroes.push(r.pick(other.slice(0, 12)));
    // the neighbours passing the buckets along the chain, named too (owner 2026-10-25)
    const chain = named.filter((n) => !heroes.includes(n)).slice(0, 12), passers = [];
    while (passers.length < 4 && chain.length) passers.push(chain.splice(r.int(0, chain.length - 1), 1)[0]);
    return { cast: heroes, chain: passers, house: r.pick(houses.slice(0, 200)).id };
  },
  rebuild(state, r, arc) {
    const house = arc?.house ?? BUILD.fire(state, r)?.house;
    if (house === undefined) return null;
    const named = namedVillagers(state);
    const crew = named.filter((n) => BUILDERS.includes(n.job)).slice(0, 3);
    if (!crew.length && named.length) crew.push(r.pick(named.slice(0, 12)));
    return { cast: crew, house };
  },
  wolves(state, r) {
    const named = namedVillagers(state);
    const heroes = named.filter((n) => HEROES.includes(n.job) || n.job === 'farmer' || n.job === 'peasant').slice(0, 2);
    if (!heroes.length && named.length) heroes.push(r.pick(named.slice(0, 12)));
    // the folk with torches behind them: farmers, peasants, shepherds, woodcutters
    return { cast: heroes, wolves: r.int(4, 6), folk: roleCast(state, r, ['farmer', 'peasant', 'shepherd', 'woodcutter'], Math.max(2, 4 - heroes.length), heroes) };
  },
  newyear(state) {
    return { cast: namedVillagers(state).slice(0, 8) };
  },
  flood(state, r) {
    const pool = namedVillagers(state).slice(0, 12), cast = [];
    while (cast.length < 5 && pool.length) cast.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    return { cast };
  },
  pig(state, r) {
    const named = namedVillagers(state);
    const farmers = named.filter((n) => n.job === 'farmer' || n.job === 'peasant');
    const chaser = farmers.length ? r.pick(farmers.slice(0, 8)) : castMember(state, r, named);
    return chaser ? { cast: [chaser] } : null;
  },
  archery(state, r, arc) {
    if (arc?.data) return { cast: arc.data.cast }; // the same three in the final
    // archers and guards first; the winner is the first of the cast
    const named = namedVillagers(state);
    const pool = [...named.filter((n) => n.job === 'fletcher' || HEROES.includes(n.job)), ...named.filter((n) => n.job !== 'fletcher' && !HEROES.includes(n.job))].slice(0, 8);
    const cast = [];
    while (cast.length < 3 && pool.length) cast.push(pool.splice(r.int(0, Math.min(pool.length - 1, 3)), 1)[0]);
    return { cast };
  },
  royal(state, r) {
    // (a new crowd in the front row, or at the feast table, every day)
    const pool = namedVillagers(state).slice(0, 16), cast = [];
    while (cast.length < 6 && pool.length) cast.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    // the King's two banner guards, named guards or knights
    return { cast, escort: roleCast(state, r, ['guard', 'knight'], 2, cast) };
  },
  tourney(state, r, arc) {
    if (arc?.data) {
      // the same bracket; the round of the day (its fighters are the cast); the champion is made captain on the last day
      const round = arc.step === 'final' ? 2 : arc.step === 'semis' ? 1 : 0;
      if (arc.step === 'final') state.guardCaptain = arc.data.champion;
      return { ...arc.data, cast: arc.data.rounds[round].flatMap((b) => [b.a, b.b]) };
    }
    // eight named guards drawn at random; in each bout the one named first (the older name) wins 85 times in 100, the
    // newer 15, two named the same day 50/50 (owner 2026-10-25). All three rounds are decided now, so the days agree.
    const pool = namedVillagers(state).filter((n) => n.job === 'guard'), entrants = [];
    while (entrants.length < 8 && pool.length) entrants.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    if (entrants.length < 8) return null;
    const odds = (a, b) => (a.day < b.day ? TOURNEY_ODDS : a.day > b.day ? 1 - TOURNEY_ODDS : 0.5);
    const rounds = [];
    let field = entrants.map(({ id, name, job, day }) => ({ id, name, job, day }));
    while (field.length > 1) {
      const bouts = [];
      for (let i = 0; i < field.length; i += 2) {
        const a = field[i], b = field[i + 1];
        bouts.push({ a, b, winner: (r.chance(odds(a, b)) ? a : b).id });
      }
      rounds.push(bouts);
      field = bouts.map((bt) => (bt.winner === bt.a.id ? bt.a : bt.b));
    }
    return { rounds, champion: field[0].id, cast: rounds[0].flatMap((b) => [b.a, b.b]) };
  },
  storm(state, r) {
    const pool = namedVillagers(state).slice(0, 12), cast = [];
    while (cast.length < 4 && pool.length) cast.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    return { cast };
  },
  martinmas(state, r) {
    // a named innkeeper or brewer opens the barrel; the newest named villagers raise their cups
    const keeper = roleCast(state, r, ['innkeeper', 'brewer'], 1)[0] || castMember(state, r, namedVillagers(state));
    if (!keeper) return null;
    return { cast: [keeper, ...namedVillagers(state).filter((n) => n.id !== keeper.id).slice(0, 6)] };
  },
  christmas(state, r) {
    // a named priest or bishop blesses the crowd (when the kingdom has one), the newest named villagers sing round the fire
    const priest = roleCast(state, r, ['priest', 'bishop'], 1)[0] || null;
    return { priest, cast: [...(priest ? [priest] : []), ...namedVillagers(state).filter((n) => n.id !== priest?.id).slice(0, 8)] };
  },
  proclaim(state, r, arc, tier) {
    const t = TIERS.find((x) => x.id === tier);
    if (!t) return null;
    // the crier reads it out (a named one when there is one), five named villagers cheer in front
    const crier = roleCast(state, r, ['crier'], 1)[0] || null;
    const crowd = roleCast(state, r, Object.keys(JOB_COUNT(state)), 5, crier ? [crier] : []);
    return { tier: t.id, title: t.title, crier, cast: [...(crier ? [crier] : []), ...crowd] };
  },
  treasury(state, r) {
    // the crier reads it out (a named one when there is one), today's commenters in front (namedVillagers' order)
    const crier = roleCast(state, r, ['crier'], 1)[0] || null;
    const crowd = namedVillagers(state).filter((n) => n.id !== crier?.id).slice(0, 5);
    return { crier, cast: [...(crier ? [crier] : []), ...crowd] };
  },
  decree(state, r) {
    // the crier reads it out (a named one when there is one), five named guards in front
    const crier = roleCast(state, r, ['crier'], 1)[0] || null;
    const guards = roleCast(state, r, ['guard'], 5, crier ? [crier] : []);
    return { crier, cast: [...(crier ? [crier] : []), ...guards] };
  },
  bigfish(state, r, arc) {
    // the next day the same fisherman roasts it for the newest named villagers
    if (arc?.data) return { ...arc.data, cast: [arc.data.cast[0], ...namedVillagers(state).filter((n) => n.id !== arc.data.cast[0].id).slice(0, 5)] };
    const named = namedVillagers(state);
    const fisher = roleCast(state, r, ['fisherman'], 1)[0] || castMember(state, r, named);
    if (!fisher) return null;
    return { cast: [fisher, ...roleCast(state, r, named.map((n) => n.job), 2, [fisher])] };
  },
  chicken(state, r) {
    const named = namedVillagers(state), cast = [];
    const pool = named.slice(0, 12);
    while (cast.length < 3 && pool.length) cast.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    return cast.length ? { cast } : null;
  },
  windmill(state, r) {
    const named = namedVillagers(state);
    const miller = roleCast(state, r, ['miller'], 1)[0] || castMember(state, r, named);
    if (!miller) return null;
    return { cast: [miller, ...roleCast(state, r, named.map((n) => n.job), 2, [miller])] };
  },
  tugofwar(state, r) {
    // up to four on each side; the side that wins is drawn now
    const guards = roleCast(state, r, GUARDS, 4), farmers = roleCast(state, r, LAND, 4, guards);
    if (guards.length < 2 || farmers.length < 2) return null;
    return { guards, farmers, winner: r.chance(0.5) ? 'guards' : 'farmers', cast: [...guards, ...farmers] };
  },
  haycart(state, r) {
    const named = namedVillagers(state);
    const carter = roleCast(state, r, LAND, 1)[0] || castMember(state, r, named);
    if (!carter) return null;
    return { cast: [carter, ...roleCast(state, r, named.map((n) => n.job), 4, [carter])] };
  },
  rebel(state, r, arc) {
    // the newest rebel not yet pilloried (test renders with none: the newest named villager), the executioner (a named one when
    // there is one) and up to four named villagers throwing tomatoes; owner 2026-11-14: the one found guilty at the trial
    // (`arc.rebel`, the day after the verdict)
    const named = namedVillagers(state);
    const rebel = (arc?.rebel !== undefined && named.find((n) => n.id === arc.rebel)) || rebelsWaiting(state)[0] || named[0];
    if (!rebel) return null;
    if (arc?.rebel !== undefined) state.names[rebel.id].pilloryDay = state.day;
    const executioner = roleCast(state, r, ['executioner'], 1, [rebel])[0] || null;
    const throwers = roleCast(state, r, Object.keys(JOB_COUNT(state)), 4, [rebel, ...(executioner ? [executioner] : [])]);
    return { rebel, executioner, throwers, cast: [rebel, ...(executioner ? [executioner] : []), ...throwers] };
  },
  snowballs(state, r) {
    const pool = namedVillagers(state).slice(0, 16), cast = [];
    while (cast.length < 8 && pool.length) cast.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    return cast.length >= 2 ? { cast } : null;
  },
  race(state, r, arc) {
    return game(state, r, arc, 'race');
  },
  joust(state, r, arc) {
    return game(state, r, arc, 'joust');
  },
  ship(state, r, arc) {
    // a new crowd every day: waving on the quay as it comes and goes, carrying crates and sacks when it is unloaded
    const unload = arc?.step === 'unload';
    const cast = unload ? roleCast(state, r, ['sailor', 'merchant', 'peasant', 'farmer', 'carpenter', 'cooper', 'woodcutter', 'fisherman'], 4) : [];
    const pool = namedVillagers(state).filter((n) => !cast.some((c) => c.id === n.id)).slice(0, 16);
    while (cast.length < (unload ? 4 : 6) && pool.length) cast.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    if (arc?.data) return { ...arc.data, cast };
    return { from: r.pick(PLACES), goods: r.pick(GOODS), name: r.pick(SHIPS), cast };
  },
  bell(state, r, arc) {
    // the bellfounder (a named one when there is one) leads all three days; named helpers, new ones every day
    const founder = arc?.data?.founder ?? (roleCast(state, r, ['bellfounder'], 1)[0] || castMember(state, r, namedVillagers(state)));
    if (!founder) return null;
    const helpers = roleCast(state, r, Object.keys(JOB_COUNT(state)), arc?.step === 'raise' ? 5 : 3, [founder]);
    return { founder, cast: [founder, ...helpers] };
  },
  fogboat(state, r) {
    // the fisherman out on the water (a named one when there is one); named villagers on the pier: one rings the bell,
    // the others hold torches by the beacon fire
    const named = namedVillagers(state);
    const fisher = roleCast(state, r, ['fisherman'], 1)[0] || castMember(state, r, named);
    if (!fisher) return null;
    const pier = roleCast(state, r, Object.keys(JOB_COUNT(state)), 4, [fisher]);
    return { fisher, cast: [fisher, ...pier] };
  },
  census(state, r) {
    // the clerk at the table (a named reeve, tax collector or teacher when there is one), five named villagers in the queue;
    // the count: the kingdom's number on the day
    const clerk = roleCast(state, r, ['taxcollector', 'reeve', 'teacher', 'philosopher'], 1)[0] || null;
    const queue = roleCast(state, r, Object.keys(JOB_COUNT(state)), 5, clerk ? [clerk] : []);
    return { clerk, count: state.subscriberCount, cast: [...(clerk ? [clerk] : []), ...queue] };
  },
  payday(state, r) {
    // the five richest, who are not in the queue; the collector (a named tax collector when there is one), five in the queue
    const rich = richest(state, 5);
    if (!rich.length) return null;
    const collector = roleCast(state, r, ['taxcollector', 'reeve'], 1, rich)[0] || null;
    const taken = [...rich, ...(collector ? [collector] : [])];
    const queue = namedVillagers(state).filter((v) => !taken.some((x) => x.id === v.id)).slice(0, 5);
    return { collector, queue, rich, cast: [...taken, ...queue] };
  },
  brawl(state, r) {
    // the two who fight: the commenters who asked first (the newest request first), then named villagers drawn among the
    // newest; the innkeeper (a named innkeeper or brewer when there is one), two named guards, two named drinkers who throw
    const fighters = brawlersWaiting(state).slice(0, 2);
    const pool = namedVillagers(state).filter((n) => !fighters.some((f) => f.id === n.id)).slice(0, 14);
    while (fighters.length < 2 && pool.length) fighters.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    if (fighters.length < 2) return null;
    for (const f of fighters) delete state.names[f.id]?.brawlDay; // asked and answered
    const keeper = roleCast(state, r, ['innkeeper', 'brewer'], 1, fighters)[0] || null;
    const guards = roleCast(state, r, GUARDS, 2, [...fighters, ...(keeper ? [keeper] : [])]);
    const throwers = roleCast(state, r, Object.keys(JOB_COUNT(state)).filter((j) => !GUARDS.includes(j)), 2, [...fighters, ...guards, ...(keeper ? [keeper] : [])]);
    return { fighters, keeper, guards, throwers, cast: [...fighters, ...(keeper ? [keeper] : []), ...guards, ...throwers] };
  },
  pies(state, r, arc) {
    if (arc?.step !== 'contest') {
      // owner 2026-12-14: the crier calls for eaters in the square, "!join" to sit at the table tomorrow
      const crier = roleCast(state, r, ['crier'], 1)[0] || null;
      const folk = namedVillagers(state).filter((n) => n.id !== crier?.id).slice(0, 5);
      return { game: 'pies', day: state.day, crier: crier && strip(crier), cast: [...(crier ? [crier] : []), ...folk].map(strip) };
    }
    // three named villagers at the table: first those who commented "!join" (owner 2026-12-14, `state.eventEntrants`), then
    // those who asked in words (owner 2026-12-09, `pieDay`, the last 14 days), each pool drawn when more than three, then
    // drawn among the newest; the winner drawn now
    const entered = new Set(state.eventEntrants || []);
    const pools = [namedVillagers(state).filter((n) => entered.has(n.id)), pieEatersWaiting(state).filter((n) => !entered.has(n.id))];
    const cast = [];
    for (const pool of pools) while (cast.length < 3 && pool.length) cast.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    const pool = namedVillagers(state).filter((n) => !cast.some((c) => c.id === n.id)).slice(0, 14);
    while (cast.length < 3 && pool.length) cast.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    if (cast.length < 2) return null;
    for (const c of cast) delete state.names[c.id]?.pieDay; // asked and answered
    state.eventEntrants = []; // the contest is eaten: the next event takes new entries
    return { cast: cast.map((c) => ({ ...c, joined: entered.has(c.id) })), winner: r.pick(cast).id, joined: cast.filter((c) => entered.has(c.id)).length };
  },
  regatta(state, r) {
    // three boats, a named rower in each (fishermen and sailors first), four named villagers cheering on the pier
    const named = namedVillagers(state);
    const rowers = roleCast(state, r, ['fisherman', 'sailor'], 3);
    rowers.push(...roleCast(state, r, Object.keys(JOB_COUNT(state)), 3 - rowers.length, rowers));
    if (rowers.length < 2) return null;
    const crowd = roleCast(state, r, named.map((n) => n.job), 4, rowers);
    return { rowers, crowd, winner: r.pick(rowers).id, cast: [...rowers, ...crowd] };
  },
  dayinlife(state, r) {
    // one of the newest named scholars
    const scholars = namedVillagers(state).filter((n) => n.job === 'scholar').slice(0, 12);
    if (!scholars.length) return null;
    const hero = r.pick(scholars);
    // the other named scholars talking in the corridor wear their names (owner 2026-11-01)
    return { job: 'scholar', hero, cast: [hero], others: roleCast(state, r, ['scholar'], 8, [hero]) };
  },
  seastorm(state, r) {
    const fisher = roleCast(state, r, ['fisherman'], 1)[0];
    if (!fisher) return null;
    const crowd = namedVillagers(state).filter((n) => n.id !== fisher.id).slice(0, 4);
    return { fisher: strip(fisher), crowd: crowd.map(strip), cast: [fisher, ...crowd].map(strip) };
  },
  lastvoyage(state) {
    const fishers = namedVillagers(state).filter((n) => n.job === 'fisherman').sort((a, b) => a.day - b.day || a.id - b.id);
    if (fishers.length < 2) return null;
    const old = fishers[0], young = fishers[fishers.length - 1];
    const crowd = namedVillagers(state).filter((n) => n.id !== old.id && n.id !== young.id).slice(0, 3);
    return { old: strip(old), young: strip(young), crowd: crowd.map(strip), cast: [old, young, ...crowd].map(strip) };
  },
  sleepyguard(state, r) {
    const gate = raidGate(world(state.seed), state);
    const [guard, sergeant] = roleCast(state, r, ['guard'], 2);
    if (!gate || !guard) return null;
    return { gate: { x: gate.x, z: gate.z, rot: gate.rot, in: gate.in, side: gate.side }, guard: strip(guard), sergeant: sergeant && strip(sergeant), cast: [guard, sergeant].filter(Boolean).map(strip) };
  },
  siege(state, r) {
    const gate = raidGate(world(state.seed), state);
    const guards = roleCast(state, r, ['guard'], 4);
    if (!gate || guards.length < 2) return null;
    return { gate: { x: gate.x, z: gate.z, rot: gate.rot, in: gate.in, side: gate.side }, guards: guards.map(strip), cast: guards.map(strip) };
  },
  duel(state, r) {
    const duelists = roleCast(state, r, ['knight', 'cavalier', 'guard'], 2);
    if (duelists.length < 2) return null;
    const seconds = roleCast(state, r, ['guard'], 2, duelists);
    return { duelists: duelists.map(strip), seconds: seconds.map(strip), loser: r.int(0, 1), cast: [...duelists, ...seconds].map(strip) };
  },
  armsschool(state, r) {
    const knight = roleCast(state, r, ['knight'], 1)[0] || null; // owner 2026-12-15: always a knight
    const recruits = namedVillagers(state).filter((n) => n.id !== knight?.id).sort((a, b) => b.day - a.day || b.id - a.id).slice(0, 4);
    if (recruits.length < 4) return null;
    const cast = [...(knight ? [knight] : []), ...recruits];
    return { knight: knight && strip(knight), recruits: recruits.map(strip), cast: cast.map(strip) };
  },
  challenge(state, r, arc) {
    if (arc?.step === 'champions') {
      // the kingdom's champion: a named knight if there is one, else a cavalier, else a guard
      const champion = roleCast(state, r, ['knight'], 1)[0] || roleCast(state, r, ['cavalier'], 1)[0] || roleCast(state, r, ['guard'], 1)[0];
      if (!champion) return null;
      const crowd = namedVillagers(state).filter((n) => n.id !== champion.id).slice(0, 2);
      return { champion: strip(champion), crowd: crowd.map(strip), cast: [champion, ...crowd].map(strip) };
    }
    const crowd = namedVillagers(state).slice(0, 8);
    return { crowd: crowd.map(strip), cast: crowd.map(strip) };
  },
  dream() {
    return { cast: [] };
  },
  oath(state) {
    // the newest named guards
    const recruits = namedVillagers(state).filter((n) => n.job === 'guard').sort((a, b) => b.day - a.day || b.id - a.id).slice(0, 4);
    return recruits.length ? { recruits: recruits.map(strip), cast: recruits.map(strip) } : null;
  },
  lesson(state, r) {
    const teacher = roleCast(state, r, ['scholar'], 1)[0] || null;
    const pool = namedVillagers(state).filter((n) => n.id !== teacher?.id).slice(0, 20);
    const pupils = [];
    while (pupils.length < 6 && pool.length) pupils.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    if (pupils.length < 3) return null;
    return { teacher: teacher && strip(teacher), pupils: pupils.map(strip), cast: [...(teacher ? [teacher] : []), ...pupils].map(strip) };
  },
  falconer(state, r) {
    const hero = roleCast(state, r, ['falconer'], 1)[0];
    return hero ? { hero: strip(hero), cast: [strip(hero)] } : null;
  },
  honeyhunt(state, r) {
    const keeper = roleCast(state, r, ['beekeeper'], 1)[0] || null;
    const rest = namedVillagers(state).filter((n) => n.id !== keeper?.id).slice(0, 14);
    const pick = () => (rest.length ? rest.splice(r.int(0, rest.length - 1), 1)[0] : null);
    const climber = pick(), laugher = pick();
    if (!climber) return null;
    const cast = [keeper, climber, laugher].filter(Boolean);
    return { keeper: keeper && strip(keeper), climber: strip(climber), laugher: laugher && strip(laugher), cast: cast.map(strip) };
  },
  appletheft(state, r) {
    const guards = roleCast(state, r, ['guard'], 2);
    if (!guards.length) return null;
    const crowd = namedVillagers(state).filter((n) => !guards.some((g) => g.id === n.id)).slice(0, 6);
    state.goldenApple = 'stolen'; // owner 2026-12-14: never found
    return { guards: guards.map(strip), crowd: crowd.map(strip), cast: [...guards, ...crowd].map(strip) };
  },
  crusade(state, r, arc) {
    if (arc?.step === 'home') {
      state.goldenApple = 'home'; // owner 2026-12-14: on show in the throne room from now on
      // owner 2026-12-05: the same Knight and Crusaders as the quest (while still in the kingdom and still guards or
      // knights: a place left empty is a nameless Crusader), a new crowd at the gate
      const { id: _id, step: _step, ...d } = arc.data || {};
      if (!d.gate) return null;
      const still = (c) => (c && state.names[c.id] && ['guard', 'knight'].includes(state.villagers[c.id]?.job) ? c : null);
      const crusaders = (d.crusaders || []).map(still);
      const knight = still(d.knight);
      const taken = [...crusaders, knight].filter(Boolean);
      const crowd = namedVillagers(state).filter((n) => !taken.some((x) => x.id === n.id)).slice(0, 8).map(strip);
      return { ...d, knight, crusaders, crowd, cast: [...taken, ...crowd].map(strip) };
    }
    if (arc?.step !== 'quest') {
      // the crier calls for Crusaders, named guards in front of the dais
      const crier = roleCast(state, r, ['crier'], 1)[0] || null;
      const guards = roleCast(state, r, ['guard'], 5, crier ? [crier] : []);
      return { day: state.day, crier: crier && strip(crier), cast: [...(crier ? [crier] : []), ...guards].map(strip) };
    }
    const w = world(state.seed);
    const gate = raidGate(w, state);
    const knight = roleCast(state, r, ['knight'], 1)[0] || null;
    if (!gate) return null;
    const crusaders = drawGuards(state, r, 6);
    if (crusaders.length < 2) return null;
    state.gamesEntrants = []; // the quest is run: the next games take new entries
    for (const c of crusaders) state.names[c.id].crusaderDay = state.day;
    const taken = [...crusaders, ...(knight ? [knight] : [])];
    const crowd = namedVillagers(state).filter((n) => !taken.some((x) => x.id === n.id)).slice(0, 8);
    return {
      gate: { x: gate.x, z: gate.z, rot: gate.rot, in: gate.in, side: gate.side }, knight: knight && strip(knight),
      crusaders: crusaders.map((c) => ({ ...strip(c), joined: !!c.joined })), joined: crusaders.filter((c) => c.joined).length,
      crowd: crowd.map(strip), cast: [...(knight ? [knight] : []), ...crusaders, ...crowd].map(strip),
    };
  },
  football(state, r, arc) {
    if (arc?.step !== 'match') {
      const crier = roleCast(state, r, ['crier'], 1)[0] || null;
      const folk = namedVillagers(state).filter((n) => n.id !== crier?.id).slice(0, 5);
      return { game: 'football', day: state.day, crier: crier && strip(crier), cast: [...(crier ? [crier] : []), ...folk].map(strip) };
    }
    const players = drawEntrants(state, r, FOOTBALL_SIDE * 2, () => true);
    if (players.length < 8) return null;
    state.eventEntrants = []; // the match is played: the next event takes new entries
    // the draw alternates the sides, so those who joined are on both
    const reds = players.filter((_, i) => i % 2 === 0), blues = players.filter((_, i) => i % 2 === 1);
    // (owner 2026-11-25: who commented "!join" wins: the side with more of them, a draw between the sides decided by chance)
    const nj = (side) => side.filter((p) => p.joined).length;
    const winner = nj(reds) > nj(blues) ? 'red' : nj(blues) > nj(reds) ? 'blue' : r.chance(0.5) ? 'red' : 'blue';
    const won = r.int(2, 3), lost = r.int(0, won - 1);
    // the goals in order: the losers' (if any) first, the winners' last one the winning goal (the video shows the last)
    const side = (s) => (s === 'red' ? reds : blues);
    const order = [...Array(lost).fill(winner === 'red' ? 'blue' : 'red'), ...Array(won).fill(winner)];
    // the winners' goals by those of them who joined, when there are (the last one is the winning goal)
    const scorers = (s) => (s === winner && side(s).some((p) => p.joined) ? side(s).filter((p) => p.joined) : side(s));
    const goals = order.map((s) => ({ side: s, by: r.pick(scorers(s)).id }));
    const taken = new Set(players.map((p) => p.id));
    const crowd = namedVillagers(state).filter((n) => !taken.has(n.id)).slice(0, 8).map(strip);
    return { reds, blues, winner, score: { red: winner === 'red' ? won : lost, blue: winner === 'blue' ? won : lost }, goals,
      joined: players.filter((p) => p.joined).length, crowd, cast: [...players, ...crowd].map(strip) };
  },
  guild(state, r, arc) {
    if (arc?.step !== 'contest') {
      const crier = roleCast(state, r, ['crier'], 1)[0] || null;
      const folk = crafters(state).filter((n) => n.id !== crier?.id).slice(0, 5);
      return { game: 'guild', day: state.day, crier: crier && strip(crier), cast: [...(crier ? [crier] : []), ...folk].map(strip) };
    }
    // four craftsmen, four trades when there are: those who joined first, then the others (one of each trade first)
    const out = [];
    const trades = new Set();
    for (const distinct of [true, false]) {
      while (out.length < GUILD_SIZE) {
        const next = drawEntrants(state, r, 1, (v) => CRAFTS.includes(v.job) && !(distinct && trades.has(v.job)), out)[0];
        if (!next) break;
        out.push(next);
        trades.add(next.job);
      }
    }
    if (out.length < 3) return null;
    state.eventEntrants = [];
    // owner 2026-12-21: the last contest's Master, a craftsman still, comes back to defend the title: a bench even without
    // "!join" (never the place of one who joined, and still four trades when it can be)
    const last = state.guildMaster || null;
    const master = last && namedVillagers(state).find((v) => v.id === last.id && CRAFTS.includes(v.job));
    if (master && !out.some((c) => c.id === master.id)) {
      const free = out.filter((c) => !c.joined);
      const seat = free.find((c) => c.job === master.job) || free.at(-1);
      if (seat) out[out.indexOf(seat)] = { ...strip(master), joined: false };
    }
    const champion = master && out.some((c) => c.id === master.id) ? master.id : null;
    // two tasks decide the final pair, the King's choice decides the winner
    // (owner 2026-11-25: who commented "!join" goes to the final first and wins over who did not)
    const ids = out.map((c) => c.id);
    const joinedIds = out.filter((c) => c.joined).map((c) => c.id);
    const finalists = [];
    for (const pool of [joinedIds.filter(() => true), ids.filter((id) => !joinedIds.includes(id))]) {
      // the Master to beat goes to the final before the others of the same pool (owner 2026-12-21)
      if (finalists.length < 2 && pool.includes(champion)) finalists.push(pool.splice(pool.indexOf(champion), 1)[0]);
      while (finalists.length < 2 && pool.length) finalists.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    }
    const winner = r.pick(finalists.filter((id) => joinedIds.includes(id)).length ? finalists.filter((id) => joinedIds.includes(id)) : finalists);
    // never the last contest's task again; the winner's piece breaks in the final, not two contests running (owner 2026-12-21)
    const task = r.pick(GUILD_TASKS.filter((x) => x !== last?.task));
    const broke = !!last && !last.broke;
    state.guildMaster = { id: winner, task, day: state.day, broke };
    const taken = new Set(ids);
    const crowd = namedVillagers(state).filter((n) => !taken.has(n.id)).slice(0, 8).map(strip);
    return { crafters: out, finalists, winner, champion, broke, task, joined: out.filter((c) => c.joined).length, crowd, cast: [...out, ...crowd].map(strip) };
  },
  treasure(state, r, arc) {
    if (arc?.step === 'tunnel' || arc?.step === 'gold') {
      const { id: _id, step: _step, ...d } = arc.data;
      const keep = (c) => (c && state.villagers[c.id] && state.names[c.id] ? c : null); // still in the kingdom
      const crew = (d.crew || []).map(keep);
      const out = { ...d, crew };
      if (arc.step === 'gold') {
        const taken = new Set(crew.filter(Boolean).map((c) => c.id));
        out.crowd = namedVillagers(state).filter((n) => !taken.has(n.id)).slice(0, 10).map(strip);
        out.coins = d.coins;
      }
      out.cast = [...crew.filter(Boolean), ...(out.crowd || [])].map(strip);
      return out;
    }
    // owner 2026-11-23: a crew of the Mine only, four miners (the last the old hand who reads the rock) and a guard
    const miners = roleCast(state, r, ['miner'], 4);
    if (miners.length < 2) return null;
    while (miners.length < 4) miners.push(null);
    const guard = roleCast(state, r, ['guard'], 1, miners.filter(Boolean))[0] || null;
    const crew = [...miners, guard].map((c) => c && strip(c));
    return { crew, coins: r.int(4, 9) * 100, cast: crew.filter(Boolean) };
  },
  smugglers(state, r, arc) {
    if (arc?.step === 'chase') {
      const { id: _id, step: _step, ...d } = arc.data;
      const still = (c) => (c && ['guard', 'knight', 'cavalier'].includes(state.villagers[c.id]?.job) ? c : null);
      const guards = (d.guards || []).map(still);
      const nets = roleCast(state, r, ['fisherman', 'sailor'], 2, guards.filter(Boolean)).map(strip);
      const taken = new Set([...guards, ...nets].filter(Boolean).map((c) => c.id));
      const crowd = namedVillagers(state).filter((n) => !taken.has(n.id)).slice(0, 6).map(strip);
      return { ...d, guards, nets, crowd, cast: [...guards.filter(Boolean), ...nets, ...crowd] };
    }
    const guards = roleCast(state, r, ['guard'], 4);
    if (guards.length < 3) return null;
    while (guards.length < 4) guards.push(null);
    const cargo = r.pick(['barrels of wine without the King\'s seal', 'wheels of cheese nobody paid the tax on', 'sacks of pepper hidden under fish', 'bolts of silk in herring barrels']);
    const sneezer = r.int(0, guards.filter(Boolean).length - 1);
    return { guards: guards.map((c) => c && strip(c)), sneezer, cargo, smugglers: r.int(4, 5),
      ...(turnOf(state, 'smugglers') % VERSIONS.smugglers === 1 ? { disguise: true } : {}), // owner 2026-12-21: every second time the guards play fishermen (smugglers.js)
      cast: guards.filter(Boolean).map(strip) };
  },
  riddle(state, r, arc) {
    const crier = roleCast(state, r, ['crier'], 1)[0] || null;
    if (arc?.step !== 'answer') {
      // the next riddle not asked yet, in order; once all have been asked, they start again
      state.riddlesAsked ??= [];
      if (state.riddlesAsked.length >= RIDDLES.length) state.riddlesAsked = [];
      const q = RIDDLES.find((x) => !state.riddlesAsked.includes(x.id));
      state.riddlesAsked.push(q.id);
      const scholars = roleCast(state, r, ['scholar'], 5, crier ? [crier] : []);
      return { riddle: q.id, day: state.day, crier: crier && strip(crier), cast: [...(crier ? [crier] : []), ...scholars].map(strip) };
    }
    // the first two who answered right and are scholars still: Engineers from today
    const riddle = arc.data?.riddle;
    if (!RIDDLE[riddle]) return null;
    const named = namedVillagers(state);
    const winners = (state.riddleSolvers || []).map((id) => named.find((n) => n.id === id)).filter((n) => n && n.job === 'scholar').slice(0, 2);
    for (const w of winners) promote(state, w.id, 'engineer');
    state.riddleSolvers = [];
    const others = roleCast(state, r, ['scholar'], 4, [...winners, ...(crier ? [crier] : [])]);
    return { riddle, winners: winners.map((w) => strip({ ...w, job: 'engineer' })), crier: crier && strip(crier),
      cast: [...(crier ? [crier] : []), ...winners.map((w) => ({ ...w, job: 'engineer' })), ...others].map(strip) };
  },
  vote(state, r, arc) {
    const crier = roleCast(state, r, ['crier'], 1)[0] || null;
    // the newest named villagers in front of the dais (today's commenters first)
    const crowd = namedVillagers(state).filter((n) => n.id !== crier?.id).slice(0, 5);
    const cast = [...(crier ? [crier] : []), ...crowd].map(strip);
    if (arc?.step !== 'result') {
      // the next vote not asked yet that the kingdom can hold, in order; once all have been asked, they start again
      const open = openVotes(state);
      if (!open.length) return null;
      state.votesAsked ??= [];
      if (open.every((v) => state.votesAsked.includes(v.id))) state.votesAsked = [];
      const q = open.find((v) => !state.votesAsked.includes(v.id));
      state.votesAsked.push(q.id);
      state.voteTally = { a: 0, b: 0 };
      return { vote: q.id, day: state.day, crier: crier && strip(crier), cast };
    }
    const q = VOTE[arc.data?.vote];
    if (!q) return null;
    const tally = { a: state.voteTally?.a ?? 0, b: state.voteTally?.b ?? 0 }, winner = voteWinner(tally);
    state.voteTally = null;
    // what won is tomorrow's story (pickStory hands an arc on only to a next step, so it is set here)
    // (owner 2026-12-14: a story with its own call, the pies, goes straight to the day after the call: the vote was the call)
    const won = q[winner].story, after = STORIES[won]?.steps?.[0] === 'announce' ? STORIES[won].steps[1] : undefined;
    state.storyArc = { id: won, ...(after ? { step: after } : {}), day: state.day + 1, voted: q.id };
    return { vote: q.id, tally, winner, crier: crier && strip(crier), cast };
  },
  noble(state, r, entry) {
    // the villager the owner named (`entry.id`); a test render with no one queued takes the first named villager
    const named = namedVillagers(state);
    const hero = entry ? named.find((n) => n.id === entry.id) : (state.ennoble || []).map((e) => named.find((n) => n.id === e.id)).find(Boolean) || named.at(-1);
    if (!hero) return null;
    state.names[hero.id].noble ??= state.day;
    // the newest named villagers line the carpet (today's commenters first)
    const crowd = named.filter((n) => n.id !== hero.id).slice(0, 6);
    return { hero: strip(hero), crowd: crowd.map(strip), cast: [hero, ...crowd].map(strip) };
  },
  news(state, r, entry) {
    // the places the owner named (default: the Observatory, the Mine, the Harbor), those standing; a named villager who works
    // at each (none: the place alone)
    const WORKS = { observatory: ['astronomer'], mine: ['miner'], harbor: ['sailor', 'fisherman'], dock: ['fisherman'] };
    const ids = (entry?.places || NEWS_PLACES).filter((p) => WORKS[p] && built(state, p));
    if (!ids.length) return null;
    const taken = [];
    const places = ids.map((p) => {
      const worker = WORKS[p].map((j) => roleCast(state, r, [j], 1, taken)[0]).find(Boolean) || null;
      if (worker) taken.push(worker);
      return { id: p, worker: worker && strip(worker) };
    });
    return { places, cast: taken.map(strip) };
  },
  pardon(state, r, entry) {
    // the villagers the owner named (`entry.ids`), those still named; a test render with none queued takes the newest three
    const named = namedVillagers(state);
    const heroes = entry ? entry.ids.map((id) => named.find((n) => n.id === id)).filter(Boolean) : named.slice(0, 3);
    if (!heroes.length) return null;
    // the gold, once, to the commenter of each (state.coins, by channel id)
    if (entry) for (const h of heroes) if (state.names[h.id]?.author) grant(state, state.names[h.id].author, PARDON_GOLD);
    const crowd = named.filter((n) => !heroes.some((h) => h.id === n.id)).slice(0, 6);
    return { heroes: heroes.map(strip), crowd: crowd.map(strip), gold: PARDON_GOLD, cast: [...heroes, ...crowd].map(strip) };
  },
  explore(state, r) {
    const since = state.explore?.since, found = discover(state, r); // (discover moves `since` to today)
    return found && exploreStory(state, found, since);
  },
  island: (state) => exploreStory(withExplore(state), {}),
  passing: (state) => happeningStory(state, 'passing'),
  traders: (state) => happeningStory(state, 'traders'),
  banditcamp(state, r, arc) {
    if (arc?.step !== 'raid') return happeningStory(state, 'banditcamp');
    // the ones who wrote "!fight" first, in the order they wrote, then guards: six named at most
    const { won = true, strength = CAMP_STRENGTH, done = [] } = state.happening || {};
    const named = namedVillagers(state), byAuthor = new Map(named.map((n) => [state.names[n.id].author, n]));
    const fighters = done.map((a) => byAuthor.get(a)).filter(Boolean).slice(0, 6);
    const cast = [...fighters, ...roleCast(state, r, ['guard'], Math.max(0, 4 - fighters.length), fighters)].map(strip);
    return { won, strength, need: CAMP_STRENGTH, loot: LOOT, fighters: done.length, cast };
  },
  escape(state, r) {
    // up to four named prisoners (the newest first), three named guards, the named baker at the cart when there is one, and
    // the newest named villagers watching from the stalls
    const prisoners = roleCast(state, r, ['prisoner'], 4);
    const guards = roleCast(state, r, GUARDS, 3, prisoners);
    if (prisoners.length < 2 || !guards.length) return null;
    const baker = roleCast(state, r, ['baker'], 1, [...prisoners, ...guards])[0] || null;
    const taken = [...prisoners, ...guards, ...(baker ? [baker] : [])];
    const crowd = namedVillagers(state).filter((n) => !taken.some((x) => x.id === n.id)).slice(0, 5);
    return { prisoners: prisoners.map(strip), guards: guards.map(strip), baker: baker && strip(baker), crowd: crowd.map(strip), cast: [...prisoners, ...guards, ...crowd].map(strip) };
  },
  eclipse(state, r) {
    // the one who explains it: a named scholar, else a named priest or bishop, else a nameless scholar; the crier rings the
    // bell; the newest named villagers (today's commenters first) look up in the square
    const wise = roleCast(state, r, ['scholar'], 1)[0] || roleCast(state, r, ['priest', 'bishop'], 1)[0] || null;
    const crier = roleCast(state, r, ['crier'], 1, wise ? [wise] : [])[0] || null;
    const taken = [wise, crier].filter(Boolean);
    const watchers = namedVillagers(state).filter((n) => !taken.some((x) => x.id === n.id)).slice(0, 6);
    if (watchers.length < 3) return null;
    return { wise: wise && strip(wise), crier: crier && strip(crier), watchers: watchers.map(strip), cast: [...watchers, ...taken].map(strip) };
  },
  ambush(state, r, arc) {
    if (arc?.step === 'rescue') {
      const { id: _id, step: _step, ...d } = arc.data; // (yesterday's story as saved, without its id and step)
      // the same guards and merchants (while they keep their job); the riders: named Cavaliers and Knights first, then guards
      const still = (c, jobs) => c && jobs.includes(state.villagers[c.id]?.job) ? c : null;
      const guards = (d.guards || []).map((c) => still(c, ['guard', 'knight']));
      const merchants = (d.merchants || []).map((c) => still(c, ['merchant']));
      const keep = [...guards, ...merchants].filter(Boolean);
      const riders = roleCast(state, r, ['cavalier', 'knight'], 6, keep);
      riders.push(...roleCast(state, r, ['guard'], 6 - riders.length, [...keep, ...riders]));
      return { ...d, guards, merchants, riders: riders.map(strip), ring: d.bandits + r.int(8, 12), downed: r.int(3, 5),
        cast: [...keep, ...riders].map(strip) };
    }
    const guards = roleCast(state, r, ['guard'], 6);
    if (guards.length < 4) return null;
    while (guards.length < 6) guards.push(null); // nameless guards fill the escort
    const merchants = roleCast(state, r, ['merchant'], 2, guards.filter(Boolean));
    while (merchants.length < 2) merchants.push(null);
    const cargo = r.pick(['the taxes of the eastern villages', 'grain for the winter', 'iron for the forge', 'cloth for the market']);
    return { guards: guards.map((c) => c && strip(c)), merchants: merchants.map((c) => c && strip(c)), bandits: r.int(14, 18), cargo,
      ...(turnOf(state, 'ambush') % VERSIONS.ambush === 1 ? { decoy: true } : {}), // owner 2026-12-21: every second time the guards hide in the cart (ambushDecoy.js)
      cast: [...merchants, ...guards].filter(Boolean).map(strip) };
  },
  trial(state, r, arc) {
    if (arc?.step === 'verdict') {
      const { id: _id, step: _step, ...d } = arc.data; // (yesterday's story as saved, without its id and step)
      // the most likes on a comment each of the two wrote since the trial (null: no comment; simulate.js)
      const likes = { accused: state.trialLikes?.accused ?? null, accuser: state.trialLikes?.accuser ?? null };
      state.trialLikes = null;
      const outcome = likes.accused === null && likes.accuser === null ? 'dismissed'
        : likes.accused === null ? 'guilty' : likes.accuser === null ? 'innocent'
          : likes.accuser > likes.accused ? 'guilty' : 'innocent'; // a tie: the accused walks free
      const guilty = outcome === 'guilty';
      const sentence = guilty ? (d.rebel ? 'pillory' : r.pick(Object.keys(TRIAL_SENTENCES).filter((k) => k !== 'pillory'))) : null;
      // a rebel found guilty goes to the pillory tomorrow (BUILD.rebel)
      if (guilty && d.rebel && state.villagers[d.accused.id]) state.storyArc = { id: 'rebel', day: state.day + 1, rebel: d.accused.id };
      return { ...d, likes, outcome, guilty, sentence };
    }
    // a named Judge and a named Bailiff when the kingdom has them; the two parties picked first among the villagers whose
    // commenters wrote in today's comments (then in the last three days, then any): the accused (the rebel waiting for the
    // pillory, `arc.rebel`, pickStory), the accuser (a villager whose job fits the charge when there is one); the newest named
    // villagers on the benches
    const named = namedVillagers(state);
    const judge = roleCast(state, r, ['judge'], 1)[0] || null;
    const bailiff = roleCast(state, r, ['bailiff'], 1, judge ? [judge] : [])[0] || null;
    const officers = [judge, bailiff].filter(Boolean);
    const seen = (n) => state.names[n.id]?.seenDay ?? -1;
    const free = (n, taken) => !taken.some((o) => o.id === n.id);
    const tiers = (taken) => [named.filter((n) => free(n, taken) && seen(n) === state.day), named.filter((n) => free(n, taken) && seen(n) >= state.day - 3), named.filter((n) => free(n, taken))];
    const rebel = arc?.rebel !== undefined ? named.find((n) => n.id === arc.rebel) : null;
    const accused = rebel || (() => { const pool = tiers(officers).find((p) => p.length); return pool && r.pick(pool.slice(0, 12)); })();
    if (!accused?.name) return null;
    const [text, fits] = r.pick(TRIAL_CHARGES[rebel ? 'rebel' : accused.job] || CHARGE_ANY);
    let accuser = null;
    for (const pool of tiers([...officers, accused])) {
      if (!pool.length) continue;
      const best = pool.filter((n) => fits.includes(n.job));
      accuser = r.pick((best.length ? best : pool).slice(0, 12));
      break;
    }
    if (!accuser) return null;
    const taken = [...officers, accused, accuser];
    const crowd = named.filter((n) => !taken.some((x) => x.id === n.id)).slice(0, 6);
    state.names[accused.id].trialDay = state.day;
    state.trialLikes = { accused: null, accuser: null };
    return {
      accused: strip(accused), accuser: strip(accuser), charge: text, rebel: !!rebel,
      judge: judge && strip(judge), bailiff: bailiff && strip(bailiff), crowd: crowd.map(strip),
      cast: [accused, accuser, ...officers, ...crowd].map(strip),
    };
  },
  raid(state, r, arc) {
    if (arc?.step === 'rescue') {
      const { id: _id, step: _step, ...d } = arc.data; // (yesterday's story as saved, without its id and step)
      // the guard first to the gate leads four other named guards; named carpenters and masons repair; the newest named
      // villagers (today's commenters first) cheer at the gate; the crier (a named one when there is one) reads the news
      const keep = [d.guard, d.owner, d.missing].filter(Boolean);
      const guards = [...(state.villagers[d.guard.id] && GUARDS.includes(state.villagers[d.guard.id].job) ? [d.guard] : []), ...roleCast(state, r, GUARDS, 5, keep)].slice(0, 5);
      const crew = roleCast(state, r, BUILDERS, 3, [...keep, ...guards]);
      const crier = roleCast(state, r, ['crier'], 1, [...keep, ...guards, ...crew])[0] || null;
      const taken = [...keep, ...guards, ...crew, ...(crier ? [crier] : [])];
      const crowd = namedVillagers(state).filter((n) => !taken.some((x) => x.id === n.id)).slice(0, 8).map(strip);
      return { ...d, guards: guards.map(strip), crew: crew.map(strip), crier: crier && strip(crier), crowd, cast: [...guards, ...(d.missing ? [d.missing] : []), ...crew, ...crowd].map(strip) };
    }
    const w = world(state.seed);
    const gate = raidGate(w, state);
    if (!gate) return null;
    const watchers = () => Math.max(5, Math.round(state.villagers.filter((v) => GUARDS.includes(v.job)).length / 20));
    // owner 2026-12-21: every second raid the guards have learned (raidTrap.js): a trap at the gate, no house burns, nobody is missing
    if (turnOf(state, 'raid') % VERSIONS.raid === 1) {
      const team = roleCast(state, r, GUARDS, 5);
      if (!team.length) return null;
      const guardCount = watchers();
      return { trap: true, gate: { x: gate.x, z: gate.z, rot: gate.rot, in: gate.in, side: gate.side }, houses: [], owner: null, guard: strip(team[0]), defenders: team.slice(1).map(strip), missing: null, chain: [],
        bandits: Math.max(30, Math.round((guardCount * 2 + r.int(-4, 4)) / 10) * 10), guardCount, population: state.subscriberCount, cast: team.map(strip) };
    }
    // three houses burn: the house with a named villager inside the wall nearest the gate (the one the video shows) and
    // the two next to it
    const named = namedVillagers(state), namedIds = new Set(named.map((n) => n.id));
    const plots = new Map(state.plots.map((p) => [p.id, p]));
    const near = state.houses.filter((h) => h.status === 'occupied' && h.occupants.length && plots.has(h.plot))
      .map((h) => ({ h, p: plots.get(h.plot) })).filter(({ p }) => insideWall2(state.wall2.pts, p.x, p.z, undefined, w))
      .map((o) => ({ ...o, d: Math.hypot(o.p.x - gate.x, o.p.z - gate.z) })).sort((a, b) => a.d - b.d || a.h.id - b.h.id);
    const shown = near.find((o) => o.h.occupants.some((id) => namedIds.has(id)));
    if (!shown) return null;
    const rest = near.filter((o) => o !== shown).sort((a, b) => Math.hypot(a.p.x - shown.p.x, a.p.z - shown.p.z) - Math.hypot(b.p.x - shown.p.x, b.p.z - shown.p.z) || a.h.id - b.h.id).slice(0, 2);
    const owner = named.find((n) => shown.h.occupants.includes(n.id));
    const guard = roleCast(state, r, GUARDS, 1, [owner])[0];
    if (!guard) return null;
    // the missing villager: a named villager who is no guard (the guards free them the next day)
    const others = named.filter((n) => !GUARDS.includes(n.job) && n.id !== owner.id);
    // (the owner may name them: storyArc.missing, a villager id; owner 2026-11-07: BENDYX20II. The draw is still made, so the
    // rest of the cast stays as it was)
    const drawn = others.length ? r.pick(others.slice(0, 12)) : null;
    const missing = (arc?.missing !== undefined && named.find((n) => n.id === arc.missing && n.id !== owner.id && n.id !== guard.id)) || drawn;
    // four more named guards on the wall and at the gate; the neighbours at the buckets in front of the burning house
    // (today's commenters first)
    const defenders = roleCast(state, r, GUARDS, 4, [owner, guard]);
    const chain = named.filter((n) => ![owner.id, guard.id, missing?.id, ...defenders.map((x) => x.id)].includes(n.id)).slice(0, 3);
    const watch = watchers();
    const bandits = Math.max(30, Math.round((watch * 2 + r.int(-4, 4)) / 10) * 10);
    return {
      gate: { x: gate.x, z: gate.z, rot: gate.rot, in: gate.in, side: gate.side }, houses: [shown.h.id, ...rest.map((o) => o.h.id)],
      owner: strip(owner), guard: strip(guard), defenders: defenders.map(strip), missing: missing && strip(missing), chain: chain.map(strip),
      // the guards on watch that night (one in twenty, at least five; the kingdom has hundreds) and about twice as many bandits
      bandits, guardCount: watch, population: state.subscriberCount,
      cast: [guard, ...defenders, owner, ...chain].map(strip),
    };
  },
};
// (owner 2026-11-15: an archer keeps the bow in the stories, `bow`)
/**
 * The Explorers of a discovery (owner 2026-12-19): named Explorers, those who commented since the last zone first, then the ones not in a story for the longest; four at most.
 * `happening`: the timed event that is on, for its mark on the King's map (mapArt.js), only when there is one.
 */
function exploreStory(state, found, since = state.explore.since) {
  const seen = (n) => state.names[n.id]?.seenDay ?? -1, cast = (n) => state.lastCast?.[n.id] ?? -Infinity;
  const explorers = namedVillagers(state).filter((n) => n.job === 'explorer')
    .sort((a, b) => (seen(b) >= since) - (seen(a) >= since) || cast(a) - cast(b)).slice(0, 4)
    .map(({ id, name, job }) => ({ id, name, job }));
  const on = state.happening && state.happening.won === undefined ? { happening: { id: state.happening.id, near: state.happening.near } } : {};
  return { ...found, explorers, cast: explorers, ...on };
}

/** The story that opens a timed event: where it is, its days, and up to four named villagers who look on (Explorers first, then the ones who wrote last). */
function happeningStory(state, id) {
  const seen = (n) => state.names[n.id]?.seenDay ?? -1;
  const cast = namedVillagers(state).sort((a, b) => (b.job === 'explorer') - (a.job === 'explorer') || seen(b) - seen(a)).slice(0, 4).map(strip);
  return { near: state.explore?.found.at(-1)?.id ?? null, days: HAPPENING[id].days, act: HAPPENING[id].act, cast };
}

const strip = ({ id, name, job, day, bow }) => ({ id, name, job, day, ...(bow && job === 'guard' ? { bow: true } : {}) });

/**
 * The gate of the Second Wall the bandits break (owner 2026-11-07: never a north gate; the one at the top of the hill stood
 * on a slope and the camera saw nothing). The town has grown past the wall, so most gates have houses outside: the gate
 * chosen has the wall straight beside it (the shots film along it), flat ground, at least three occupied houses inside near
 * it, and the widest road out clear of plots (the bandits run down it); ties: the fewest plots outside, then the northernmost. Else the old rule: the gate
 * with the fewest plots outside. side: where it stands seen from the castle (north is -z). `in` ([x, z]): the way into the
 * town, found by the wall itself (toward the castle is wrong where the wall bends); the frame's `x` runs along the wall.
 */
function raidGate(w, state) {
  if (!state.wall2?.pts) return null;
  const sideOf = (g) => ['east', 'north', 'west', 'south'][((Math.round(Math.atan2(-g.z, g.x) / (Math.PI / 2)) % 4) + 4) % 4];
  const gates = wallLayout(w, state.wall2.pts).gates.filter((g) => sideOf(g) !== 'north');
  if (!gates.length) return null;
  const pts = state.wall2.pts, inside = (x, z) => insideWall2(pts, x, z, undefined, w);
  const plots = new Map(state.plots.map((p) => [p.id, p]));
  const homes = state.houses.filter((h) => h.status === 'occupied' && plots.has(h.plot)).map((h) => plots.get(h.plot));
  const rated = gates.map((g) => {
    let ix = -Math.sin(g.rot), iz = Math.cos(g.rot);
    if (!inside(g.x + ix * 14, g.z + iz * 14)) { ix = -ix; iz = -iz; }
    const at = (x, z) => [g.x + iz * x + ix * z, g.z - ix * x + iz * z]; // frame (x along the wall, z in) to world
    const local = (p) => [(p.x - g.x) * iz - (p.z - g.z) * ix, (p.x - g.x) * ix + (p.z - g.z) * iz];
    let bent = 0;
    for (let x = -16; x <= 24; x += 4) if (inside(...at(x, -14)) || !inside(...at(x, 14))) bent++;
    const hs = [-50, -30, -10, 10, 30].map((z) => heightAt(w, ...at(0, z)));
    const slope = Math.max(...hs) - Math.min(...hs);
    const near = state.plots.map((p) => [...local(p), Math.max(p.hw || 5, p.hd || 5) + 2.3]).filter(([, z, r]) => z > -56 - r && z < -14 + r);
    let road = 0;
    for (let x = -24; x <= 24; x += 1.1) if (!near.some(([ox, , r]) => Math.abs(ox - x) < r)) road++;
    const outside = state.plots.filter((p) => { const [x, z] = local(p); return Math.abs(x) < 30 && z < -3 && z > -55; }).length;
    const homesIn = homes.filter((p) => { const [x, z] = local(p); return Math.abs(x) < 45 && z > 3 && z < 90; }).length;
    return { g, in: [ix, iz], bent, slope, road, outside, inside: homesIn };
  });
  const good = rated.filter((x) => !x.bent && x.slope < 3 && x.inside >= 3).sort((a, b) => b.road - a.road || a.outside - b.outside || a.g.z - b.g.z);
  const best = good[0] || [...rated].sort((a, b) => a.outside - b.outside || b.inside - a.inside)[0];
  const { g } = best;
  return { ...g, in: best.in.map((v) => Math.round(v * 1e6) / 1e6), side: sideOf(g) };
}
const SHIPS = ['the Sea Swallow', 'the Golden Gull', 'the Saint Brendan', 'the Merry Otter', 'the Northern Star', 'the Fair Wind'];

// the riders of the games at the Tournament Ground: named guards only (owner 2026-10-28), not the Captain of the Guard
function jousters(state) {
  return namedVillagers(state).filter((n) => n.job === 'guard' && n.id !== state.guardCaptain);
}

// how many ride in each game, and what the winner is made
// (owner 2026-11-23: the joust grows with the guards who commented "!join": 16 or 32 riders, `ridersFor`)
export const GAMES = { race: { riders: 4, title: 'cavalier' }, joust: { riders: 8, max: 32, title: 'knight', bracket: true } };

/**
 * How many ride (owner 2026-11-23): for the joust the most a knockout allows among those who joined (a power of two),
 * at least 8 (the other guards fill the places) and at most 32: 10 joined ride 8, 20 ride 16, 36 ride 32.
 */
export function ridersFor(state, id) {
  const g = GAMES[id];
  if (!g.max) return g.riders;
  const ids = new Set(jousters(state).map((x) => x.id));
  const joined = new Set((state.gamesEntrants || []).filter((x) => ids.has(x))).size;
  let n = g.riders;
  while (n * 2 <= Math.min(joined, g.max)) n *= 2;
  return n;
}

/**
 * The entrants of a game (owner 2026-10-28): n named guards drawn without replacement, first among those who commented
 * "!join" (state.gamesEntrants, still guards today), then among the other guards for the places left. Each draw is weighted
 * by seniority among the guards still in that pool: the one named longest ago weighs 1.9, the newest 1.0, the others in
 * between in proportion to their place in the line (ties: the lower id is the older).
 */
export function drawGuards(state, r, n) {
  const guards = jousters(state).map(({ id, name, job, day }) => ({ id, name, job, day }));
  const entered = new Set(state.gamesEntrants || []);
  const joined = guards.filter((g) => entered.has(g.id));
  const rest = guards.filter((g) => !joined.includes(g));
  const out = [];
  for (const pool of [joined, rest]) {
    const line = [...pool].sort((a, b) => a.day - b.day || a.id - b.id); // the oldest first
    const w = new Map(line.map((g, i) => [g.id, 1 + 0.9 * (line.length > 1 ? (line.length - 1 - i) / (line.length - 1) : 1)]));
    const left = [...line];
    while (out.length < n && left.length) {
      const g = r.weighted(left, (x) => w.get(x.id));
      out.push({ ...g, joined: pool === joined });
      left.splice(left.indexOf(g), 1);
    }
  }
  return out;
}

/** The chariot race or the joust: the announcement, then the results (and the title) the next day. */
function game(state, r, arc, id) {
  if (arc?.step !== 'results') {
    // the town crier (a named one when there is one) reads it; named guards in front of the dais, hoping to ride
    const crier = roleCast(state, r, ['crier'], 1)[0] || null;
    const guards = roleCast(state, r, ['guard'], 5, crier ? [crier] : []);
    return { game: id, day: state.day, crier, cast: [...(crier ? [crier] : []), ...guards] };
  }
  const since = arc.data?.day ?? state.day - 1;
  const riders = drawGuards(state, r, ridersFor(state, id));
  if (riders.length < 2) return null;
  state.gamesEntrants = []; // the game is run: the next games take new entries
  // the Grand Joust (owner 2026-11-01): a knockout in the order drawn, each bout 50/50, the rounds decided now (8, 16 or 32
  // riders, owner 2026-11-23: three, four or five rounds; the video shows the champion's last three)
  // (owner 2026-11-25: a guard who commented "!join" wins over one who did not: every bout between the two, the race)
  const joinedIds = new Set(riders.filter((x) => x.joined).map((x) => x.id));
  const rounds = GAMES[id].bracket ? knockout(riders, r, joinedIds) : null;
  const fast = riders.filter((x) => joinedIds.has(x.id));
  const winner = rounds ? rounds.at(-1)[0].winner : r.pick(fast.length ? fast : riders).id;
  // owner 2026-11-24: never the same Grand Joust twice running (the same shots again get fewer views): each one takes the
  // next look (grandjoust.js `LOOKS`; the jousts of days 17 and 40 were look 0)
  const look = rounds ? ((state.looks?.[id] ?? 0) + 1) % JOUST_LOOKS : undefined;
  if (rounds) state.looks = { ...state.looks, [id]: look };
  promote(state, winner, GAMES[id].title);
  // seven named villagers in the stands (with the riders, few enough tags that all show at once)
  const pool = namedVillagers(state).filter((n) => !riders.some((x) => x.id === n.id)).slice(0, 30), crowd = [];
  while (crowd.length < 7 && pool.length) crowd.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
  return { game: id, day: since, riders, ...(rounds ? { rounds, look } : {}), crowd, winner, joined: riders.filter((x) => x.joined).length, cast: [...riders, ...crowd] };
}

/** A knockout over the riders (as many as a power of two allows, in order): rounds of bouts { a, b, winner }. */
function knockout(riders, r, joined = new Set()) {
  let field = riders.slice(0, 2 ** Math.floor(Math.log2(riders.length))).map((x) => x.id);
  const rounds = [];
  while (field.length > 1) {
    const bouts = [];
    for (let i = 0; i < field.length; i += 2) {
      const a = field[i], b = field[i + 1], ja = joined.has(a), jb = joined.has(b);
      bouts.push({ a, b, winner: ja !== jb ? (ja ? a : b) : r.chance(0.5) ? a : b });
    }
    rounds.push(bouts);
    field = bouts.map((bt) => bt.winner);
  }
  return rounds;
}

/** The champion of the games becomes a Knight (owner 2026-10-27), the winner of the chariot race a Cavalier (2026-10-28). */
function promote(state, id, job) {
  const n = state.names?.[id];
  if (!n) return;
  // owner 2026-11-21: one Knight at a time: when a new one is made, the Knight before goes back to the guards (their
  // knightDay stays, as a record; the job is what counts)
  if (job === 'knight') {
    for (const [k, x] of Object.entries(state.names)) {
      if (Number(k) === Number(id) || x.job !== 'knight') continue;
      x.job = 'guard';
      x.guardAgainDay = state.day;
      if (state.villagers[k]) state.villagers[k].job = 'guard';
    }
  }
  n.job = job;
  n[job + 'Day'] = state.day;
  if (state.villagers[id]) state.villagers[id].job = job;
}
/** Named villagers who talked of overthrowing the king in the last 10 days and were not pilloried since, newest first. */
/** The named villagers who asked for a fight in the tavern in the last 14 days, the newest request first. */
function brawlersWaiting(state) {
  return namedVillagers(state).filter((n) => state.names[n.id].brawlDay >= state.day - 14)
    .sort((a, b) => state.names[b.id].brawlDay - state.names[a.id].brawlDay || b.day - a.day);
}

/** The named villagers who asked to be in the pie eating contest in the last 14 days. */
function pieEatersWaiting(state) {
  return namedVillagers(state).filter((n) => state.names[n.id].pieDay >= state.day - 14);
}

function rebelsWaiting(state) {
  return namedVillagers(state).filter((n) => {
    const x = state.names[n.id];
    // owner 2026-11-20: only someone never in the pillory before; with nobody new, no pillory scene
    return x.rebelDay !== undefined && x.rebelDay >= state.day - STORIES.rebel.cooldown && x.pilloryDay === undefined && !(x.trialDay >= x.rebelDay);
  }).sort((a, b) => state.names[b.id].rebelDay - state.names[a.id].rebelDay || b.day - a.day);
}

// every job some named villager has (anyone may cheer)
const JOB_COUNT = (state) => Object.fromEntries(namedVillagers(state).map((n) => [n.job, 1]));

/**
 * Today's story, or null. Records it in state.storyLog (id -> last day) for the cooldowns.
 * Call after the population and names of the day are settled.
 */
export function pickStory(state, options = {}) {
  const before = { count: { ...state.storyCount }, log: { ...state.storyLog } };
  const story = drawStory(state, options);
  if (!story) return story;
  // the turn of the story (`nth`): a new one at its first step, the same one on its later days
  const first = story.step === undefined || story.step === STORIES[story.id].steps?.[0];
  const n = turnOf({ storyCount: before.count, storyLog: before.log }, story.id);
  const nth = first ? n : Math.max(0, n - 1);
  (state.storyCount ??= {})[story.id] = nth + 1;
  return { ...story, nth };
}

/**
 * Owner 2026-12-21: an event that comes back is never told twice running the same way. `state.storyCount` counts the times each
 * story has been told; the story of a day carries its turn (`nth`, 0 the first time), and from it the scene takes its version
 * (VERSIONS: how many different scenes a story has, in turn) and the narrator the next line of the pool (storyLine in
 * src/audio/narration.js). A story saved before has no `nth`: the first version, as it was published.
 */
export const VERSIONS = { rebel: 3, proclaim: 3, raid: 2, ambush: 2, smugglers: 2,
  treasure: 2, football: 2, crusade: 2, escape: 2, eclipse: 2, falconer: 2, lesson: 2, joust: 2, dayinlife: 2 };
export const versionOf = (story) => (story?.nth ?? 0) % (VERSIONS[story?.id] || 1);
/** The key of a day's shots and script when a story has two versions: 'attack' the first time, 'attack2' the second (raid.js, ambush.js, smugglers.js). */
export const stepKey = (story) => (story.step ?? 'day') + (versionOf(story) ? versionOf(story) + 1 : '');
/** The turn a story would have if it began today (one told before the count began counts as once). */
export const turnOf = (state, id) => state.storyCount?.[id] ?? (state.storyLog?.[id] !== undefined ? 1 : 0);

function drawStory(state, { unlocked = [], buildingShots = 0 } = {}) {
  state.storyLog ??= {};
  const r = rng(state.seed, 'story', state.date);
  const pop = state.subscriberCount;
  const mmdd = state.date.slice(5);
  const possible = (id, s) => pop >= (s.minPop ?? 1) && (!s.needs || s.needs(state, { buildingShots }));
  // a story the owner set for a given day (state.storyArc with owner: true; owner 2026-10-29: the joust) comes before the
  // calendar and the proclamation of a new goal
  // so does the next step of an urgent story (the rescue the day after the raid)
  const ownerDay = !!((state.storyArc?.owner || STORIES[state.storyArc?.id]?.urgent) && state.storyArc.day <= state.day);
  let id = ownerDay ? undefined : Object.keys(STORIES).find((k) => STORIES[k].date === mmdd && possible(k, STORIES[k]));
  // a new goal reached today: the proclamation (the highest tier when several came at once)
  if (!id && unlocked.length && !ownerDay) {
    const story = BUILD.proclaim(state, r, null, unlocked[unlocked.length - 1]);
    if (story) { state.storyLog.proclaim = state.day; return { id: 'proclaim', ...story }; }
  }
  // a villager the owner ennobles (scripts/ennoble.js): on the day the owner set, or the first day after it that no owner
  // story, urgent step, calendar event or new goal takes
  const due = !id && !ownerDay && !unlocked.length && (state.ennoble || []).find((e) => e.day <= state.day);
  if (due) {
    state.ennoble = state.ennoble.filter((e) => e !== due);
    const story = BUILD.noble(state, r, due);
    if (story) { state.storyLog.noble = state.day; return { id: 'noble', ...story }; }
  }
  // news from the kingdom the owner set (owner 2026-12-08, `state.news`): on its day, or the first day after it, as the Noble
  const news = !id && !ownerDay && !unlocked.length && (state.news || []).find((e) => e.day <= state.day);
  if (news) {
    state.news = state.news.filter((e) => e !== news);
    const story = BUILD.news(state, r, news);
    if (story) { state.storyLog.news = state.day; return { id: 'news', ...story }; }
  }
  // the King's pardon the owner set (owner 2026-12-14, `state.pardon`): on its day, or the first day after it, as the news
  const pardon = !id && !ownerDay && !unlocked.length && (state.pardon || []).find((e) => e.day <= state.day);
  if (pardon) {
    state.pardon = state.pardon.filter((e) => e !== pardon);
    const story = BUILD.pardon(state, r, pardon);
    if (story) { state.storyLog.pardon = state.day; return { id: 'pardon', ...story }; }
  }
  // then a story that continues from an earlier day (the next step, or the house rebuilt after a fire)
  const arc = state.storyArc;
  if (!id && arc && arc.day <= state.day) {
    state.storyArc = null;
    if (arc.step !== undefined && !STORIES[arc.id]?.steps?.includes(arc.step)) return null; // a step that no longer exists
    const story = BUILD[arc.id](state, r, arc);
    if (story) {
      state.storyLog[arc.id] = state.day;
      if (arc.step === undefined) return { id: arc.id, ...story };
      const steps = STORIES[arc.id].steps, k = steps.indexOf(arc.step);
      // a story the owner starts at its first step (owner 2026-11-07: the raid) hands today's story on to the next step, as
      // one begun by chance does
      if (k + 1 < steps.length) state.storyArc = { id: arc.id, step: steps[k + 1], day: state.day + 1, data: STORIES[arc.id].carry ? story : arc.data ?? (k === 0 ? story : undefined) };
      return { id: arc.id, step: arc.step, ...story };
    }
  }
  // a decree read once, on the first day it can be (after the stories of several days, which it never breaks)
  for (const [k, s] of Object.entries(STORIES)) {
    if (id || !s.once || state.storyLog[k] !== undefined || !possible(k, s)) continue;
    const story = BUILD[k](state, r);
    if (story) { state.storyLog[k] = state.day; return { id: k, ...story }; }
  }
  // owner 2026-12-19: the end of the bandits' camp (happenings.js), the first free day from its last
  if (!id && !ownerDay && state.happening?.won !== undefined) {
    const story = BUILD.banditcamp(state, r, { step: 'raid' });
    endHappening(state);
    state.storyLog.banditcamp = state.day;
    return { id: 'banditcamp', step: 'raid', ...story };
  }
  // owner 2026-12-19: a zone found by the Explorers' miles, on the first free day (the miles wait, nothing is lost)
  if (!id && !ownerDay && state.explore?.miles >= MILES_PER_ZONE && openDirections(state.explore.found).length && possible('explore', STORIES.explore)) {
    const story = BUILD.explore(state, r);
    if (story) { state.storyLog.explore = state.day; return { id: 'explore', ...story }; }
  }
  // owner 2026-12-22: nothing is left to find on the first map: the larger one
  if (!id && !ownerDay && islandDue(state.explore) && possible('island', STORIES.island)) {
    const story = BUILD.island(state, r);
    state.explore.island = state.storyLog.island = state.day;
    return { id: 'island', ...story };
  }
  // owner 2026-12-19: a timed event begins (happenings.js), on a day with nothing else of its own
  const event = !id && !ownerDay && !unlocked.length ? dueHappening(state, r) : null;
  if (event) {
    const story = BUILD[event](state, r);
    beginHappening(state, event);
    state.storyLog[event] = state.day;
    return { id: event, ...(STORIES[event].steps ? { step: STORIES[event].steps[0] } : {}), ...story };
  }
  // a rebel waiting for the pillory (no more than once every 10 days)
  if (!id && rebelsWaiting(state).length && possible('rebel', STORIES.rebel)
    && (state.storyLog.rebel === undefined || state.day - state.storyLog.rebel >= STORIES.rebel.cooldown)) {
    // owner 2026-11-14: once the Hall of Justice stands, the rebel stands trial first and the commenters decide (no story is
    // waiting for a later day)
    const trialOk = possible('trial', STORIES.trial) && !state.storyArc && (state.storyLog.trial === undefined || state.day - state.storyLog.trial >= STORIES.trial.cooldown);
    const trial = trialOk ? BUILD.trial(state, r, { rebel: rebelsWaiting(state)[0].id }) : null;
    if (trial) {
      state.storyLog.trial = state.day;
      state.storyLog.rebel = state.day;
      state.storyArc = { id: 'trial', step: 'verdict', day: state.day + 1, data: trial };
      return { id: 'trial', step: 'trial', ...trial };
    }
    const story = BUILD.rebel(state, r);
    if (story) {
      state.storyLog.rebel = state.day;
      state.names[story.rebel.id].pilloryDay = state.day;
      return { id: 'rebel', ...story };
    }
  }
  if (!id) {
    if (!r.chance(storyChance(state.weather))) return null;
    // owner 2026-11-21: while a story the owner set for a later day waits (state.storyArc), no story of several days begins,
    // or it would take the owner's place
    const waiting = !!state.storyArc;
    const options = Object.entries(STORIES).filter(([k, s]) => !s.date && !s.arc && !s.onUnlock && !s.onComment && !s.once && !s.manual && !s.draft && possible(k, s)
      && !(waiting && (s.steps || s.next))
      && (state.storyLog[k] === undefined || state.day - state.storyLog[k] >= s.cooldown));
    if (!options.length) return null;
    id = r.weighted(options, ([, s]) => (typeof s.weight === 'function' ? s.weight(state) : s.weight))[0];
  }
  const story = BUILD[id](state, r);
  if (!story) return null;
  state.storyLog[id] = state.day;
  if (STORIES[id].next) state.storyArc = STORIES[id].next(story, state);
  const steps = STORIES[id].steps;
  if (steps) {
    state.storyArc = { id, step: steps[1], day: state.day + 1, data: story };
    return { id, step: steps[0], ...story };
  }
  return { id, ...story };
}

/**
 * A given story for today, whatever the calendar and cooldowns say (test renders: --story bandits). Its next version, or with
 * `#n` the one of turn n (--story rebel#1, --story raid:rescue#0).
 */
export function storyFor(state, what) {
  const [id, turn] = what.split('#'), name = id.split(':')[0];
  const nth = turn === undefined ? turnOf(state, name) : Number(turn);
  const story = storyOf(Object.assign(state, { storyCount: { ...state.storyCount, [name]: nth } }), id);
  return story && { ...story, nth };
}

function storyOf(state, id) {
  const [name, step] = id.split(':'); // "merchants:camp" for a later step
  if (name === 'explore') { // test renders (--story explore:<zone id>, --found N): the zone's set, no miles spent
    const zone = ZONES.find((z) => z.id === step) ?? ZONES.find((z) => !state.explore?.found.some((f) => f.id === z.id)) ?? ZONES[0];
    const before = (state.explore?.found || []).map((f) => f.id).filter((x) => x !== zone.id);
    return { id: 'explore', ...exploreStory(withExplore(state), { zone: zone.id, dir: zone.dir, name: zone.name, before, left: openDirections([...before, zone.id].map((x) => ({ id: x }))) }) };
  }
  if (id === 'banditcamp:lost') return { ...storyOf(state, 'banditcamp:raid'), won: false, strength: 60 }; // test renders: the camp found empty
  if (!BUILD[name]) throw new Error(`unknown story "${name}" (one of: ${Object.keys(BUILD).join(', ')})`);
  const r = rng(state.seed, 'story', state.date);
  const steps = STORIES[name].steps;
  if (step && !steps?.includes(step)) throw new Error(`story "${name}" has no step "${step}" (${(steps || []).join(', ') || 'one step only'})`);
  let story = BUILD[name](state, r, null, name === 'proclaim' ? state.unlockedTiers[state.unlockedTiers.length - 1] : undefined);
  // (owner 2026-11-14: a test render of the trial's verdict shows a guilty one, the accuser's comment 12 likes to 7, or
  // `trial:verdict` with TRIAL_LIKES="accused,accuser" ("-" for no comment); of the quarrel's peace once the Hall of Justice
  // stands, the one in court)
  if (name === 'trial' && step === 'verdict') {
    const [a, b] = (process.env.TRIAL_LIKES || '7,12').split(',').map((x) => (x === '-' ? null : Number(x)));
    state.trialLikes = { accused: a, accuser: b };
  }
  // (a story that hands each step's story on to the next, `carry`, is built step by step: the Crusade's 'home' the quest's)
  if (story && step && step !== steps[0] && STORIES[name].carry) {
    for (const k of steps.slice(1, steps.indexOf(step) + 1)) if (story) story = BUILD[name](state, r, { id: name, step: k, data: story });
  } else if (story && step && step !== steps[0]) story = BUILD[name](state, r, { id: name, step, data: story });
  if (story && name === 'quarrel' && step === 'peace' && built(state, 'court') && !story.court) {
    const judge = roleCast(state, r, ['judge'], 1, story.cast)[0] || null;
    story = { ...story, court: true, judge: judge && strip(judge) };
  }
  return story && { id: name, ...(steps ? { step: step || steps[0] } : {}), ...story };
}

/**
 * The Nobles (owner 2026-11-07), in the order they were made (the day, then the villager): each lives in the manor of
 * their place in the order (`manor0`, `manor1`... in world.js; none past the last manor). [{ id, name, day, lot }]
 */
export function nobles(state) {
  return Object.entries(state.names || {}).filter(([id, n]) => n.noble !== undefined && Number(id) < (state.villagers?.length ?? Infinity))
    .map(([id, n]) => ({ id: Number(id), name: n.name, day: n.noble })).sort((a, b) => a.day - b.day || a.id - b.id)
    .slice(0, MANORS).map((n, k) => ({ ...n, lot: `manor${k}` }));
}

/** The sound and narration key of a story's scene: 'merchants', or 'merchants_camp' for a later step. */
export function storyCue(story) {
  return story.step && story.step !== STORIES[story.id]?.steps?.[0] ? `${story.id}_${story.step}` : story.id;
}
