// The day's problem (owner 2026-12-18): one line that opens the video on screen (overlay.js), in the voice (narration.js) and in
// the title (src/publish/index.js), in place of the counter and of the line on what the kingdom is. The shot it speaks of opens
// the video. Design: docs/superpowers/specs/2026-12-18-problem-opening-design.md.
// Rules for a line: true and seen in the first shot, never the ending, at most 2.6 s to say, no subscriber's name, nobody a villain.
// Chosen once, when the day is planned, and kept in the day (diff.problem): a day saved without it stays as it was published.
import { BUILDINGS, JOBS } from './tiers.js';
import { STORIES, versionOf } from './stories.js';
import { ZONES } from './explore.js';

export const PROBLEM_FROM = '2026-12-19';
export const PROBLEM_SECONDS = 2.6; // how long the line stays on screen

/** PROBLEM=1 or PROBLEM=0 in the environment turns it on or off for a test render. */
export function problemOn(date, env = globalThis.process?.env?.PROBLEM) {
  if (env === '1') return true;
  if (env === '0') return false;
  return String(date) >= PROBLEM_FROM;
}

// Owner 2026-12-22: from this day the event is told in two parts (src/render/scene/split.js) and a small caravan never comes second
// (`arrange` in src/render/scene/timeline.js). Kept in the day (diff.pace): the days saved before stay as they were published.
export const PACE_FROM = '2026-12-22';
/** PACE=1 or PACE=0 in the environment turns it on or off for a test render. */
export function paceOn(date, env = globalThis.process?.env?.PACE) {
  return env === '1' || (env !== '0' && String(date) >= PACE_FROM);
}

/** 'story' or 'story:step': the line, or a function of the story when the day changes what is true. */
export const STORY_PROBLEMS = {
  halloween: 'Who are these monsters in the square?',
  newyear: 'The year is almost over!',
  bandits: 'Bandits at the edge of town!',
  'quarrel:quarrel': 'These two will not stop shouting!', 'quarrel:peace': 'Are these two still enemies?',
  'merchants:arrive': 'Who are these strangers?', 'merchants:camp': 'Nobody is sleeping tonight!', 'merchants:leave': 'The merchants are leaving us!',
  fire: 'A house is on fire!',
  rebuild: 'The fire left only ashes.',
  wolves: 'Wolves at the edge of town!',
  storm: 'Run! The storm is here!',
  'royal:arrive': 'The King is here. Is everyone ready?', 'royal:feast': 'Who can feed a whole royal court?', 'royal:leave': 'The King is leaving us!',
  pig: 'Nobody can catch this pig!',
  'flood:rise': 'The river is about to flood us!', 'flood:recede': 'Did the sandbags hold?',
  'archery:heats': 'Only one of them can win.', 'archery:final': 'One arrow decides everything.',
  'tourney:round1': 'Eight guards. Only one can win.', 'tourney:semis': 'Four guards left. Who falls next?', 'tourney:final': 'One bout decides the new Captain!',
  martinmas: 'Everyone wants this barrel!',
  christmas: 'Christmas Eve, and it is freezing!',
  proclaim: 'Everyone stop! The crier has news.',
  'bigfish:catch': 'This fish is as big as a man!', 'bigfish:roast': 'Who can eat all of this fish?',
  chicken: 'A hen is loose in the tavern!',
  windmill: 'The windmill is out of control!',
  tugofwar: 'Somebody is going into the mud!',
  haycart: 'The gate is blocked!',
  snowballs: 'Nobody is safe in the square!',
  rebel: 'Someone wants to overthrow the King!',
  'race:announce': 'The King needs a new Cavalier!', 'race:results': 'Only one becomes a Cavalier.',
  'joust:announce': 'Who dares to ride in the joust?', 'joust:results': 'Only one becomes a Knight.',
  'ship:arrive': 'A strange ship in our harbor!', 'ship:unload': 'What is inside these crates?', 'ship:leave': 'Hurry! The ship is leaving!',
  'bell:pour': 'One mistake, and the bell is ruined!', 'bell:cool': 'Will the new bell even ring?', 'bell:raise': 'Do not let go of that rope!',
  fogboat: 'A fisherman is lost in the fog!',
  census: 'How many of us are there?',
  payday: 'Who is the richest of us all?', // owner 2026-12-22
  brawl: 'A fight in the tavern!',
  'pies:announce': 'Who is hungry enough for this?', 'pies:contest': 'Who can finish all these pies?',
  regatta: 'Three boats. Only one can win.',
  decree: 'The King has changed the rules!',
  treasury: 'The kingdom needs your gold!',
  'raid:attack': (e) => (e.trap ? 'The bandits are back tonight!' : 'The kingdom was attacked tonight!'), 'raid:rescue': (e) => (e.trap ? 'The bandit chief got away!' : e.missing ? 'One of us is still missing!' : 'Three houses burned last night!'),
  dayinlife: 'This scholar never stops reading!',
  escape: 'The prisoners are escaping!',
  noble: 'The King has sent for one of us!',
  news: (e) => `What is going on in the ${(e.places?.length === 1 && NEWS_PLACE[e.places[0].id]) || 'kingdom'}?`,
  pardon: 'The informant lied to the King!',
  island: 'Is this the whole world?', // owner 2026-12-22
  explore: (e) => ZONES.find((z) => z.id === e.zone)?.line ?? 'What is out there?', // owner 2026-12-19: the zone the Explorers found
  // owner 2026-12-19, the timed events (happenings.js)
  passing: 'Who is on our road?', traders: 'What are they selling?',
  'banditcamp:camp': 'Bandits are camping by our road!', 'banditcamp:raid': 'Can we drive the bandits out?',
  falconer: 'Will the falcon come back?',
  dream: 'The castle is falling down!',
  oath: 'No sleep for the new guards tonight!',
  'crusade:announce': 'The King needs Crusaders!', 'crusade:quest': 'Will the Crusaders ever come back?', 'crusade:home': 'They are still trapped underground!',
  'riddle:announce': "Can anyone solve the King's riddle?", 'riddle:answer': "Did anyone solve the King's riddle?",
  'vote:announce': 'The King cannot decide!', 'vote:result': 'The votes are in. Who won?',
  'ambush:ambush': (e) => (e.decoy ? 'Nobody is guarding the royal cart!' : 'The royal cart is in danger!'), 'ambush:rescue': (e) => (e.decoy ? 'Where are the bandits hiding?' : 'Six guards, surrounded by bandits!'),
  'trial:trial': 'Who is telling the truth?', 'trial:verdict': 'Guilty or innocent?',
  eclipse: 'Something is eating the sun!',
  'football:announce': 'Reds or Blues? We need players!', 'football:match': 'Reds against Blues. Who wins?',
  'guild:announce': 'Who is the best craftsman here?', 'guild:contest': 'Only one becomes Master of the Guild.',
  'treasure:breach': 'What is behind this wall?', 'treasure:tunnel': 'What is hiding under the kingdom?', 'treasure:gold': 'They are still trapped underground!',
  'smugglers:watch': (e) => (e.disguise ? 'Those are not real fishermen!' : 'Someone is out there in the dark!'), 'smugglers:chase': (e) => (e.disguise ? 'They know who we are!' : 'The smugglers are getting away!'),
  // drafts, for when the owner approves the story
  honeyhunt: 'The bees are not happy!',
  lesson: 'Who built this kingdom?',
  'challenge:letter': 'Another kingdom challenges our King!', 'challenge:champions': 'Our champion cannot lose today!',
  duel: 'Two knights. Only one can win.',
  armsschool: 'These recruits are not ready!',
  sleepyguard: 'The guard is asleep!',
  siege: 'An army at the gates!',
  seastorm: 'One boat is still out there!',
  lastvoyage: 'One last voyage for the old fisherman.',
  appletheft: 'A thief in the throne room!',
};
// owner 2026-12-21: the second version of the stories that take the whole video has another problem (VERSIONS in stories.js)
const SECOND_PROBLEMS = {
  'crusade:quest': 'Someone stole the Golden Apple!', 'crusade:home': 'The Crusaders are in a cage!',
  'treasure:breach': 'Water is coming into the Mine!', 'treasure:tunnel': 'What is shining down there?', 'treasure:gold': 'Trapped on an island, underground!',
  'football:match': 'A pig stole the ball!', 'joust:results': 'Who can stay in the saddle?',
  dayinlife: 'This scholar is late for school!', escape: 'Why do these barrels have legs?', eclipse: 'Today, the sun goes out!',
  falconer: 'This falcon is a thief!', lesson: 'The teacher fell asleep!',
};
const NEWS_PLACE = { mine: 'Mine', observatory: 'Observatory', harbor: 'harbor', dock: 'dock' };
// the days whose crier asks for "!join": the title asks for it too (owner 2026-12-04)
const JOIN = new Set(['crusade:announce', 'football:announce', 'pies:announce', 'race:announce', 'joust:announce', 'guild:announce']);

const storyKey = (e) => {
  const steps = STORIES[e.id]?.steps;
  return steps ? `${e.id}:${steps.includes(e.step) ? e.step : steps[0]}` : e.id;
};

const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
// the trades that wait for a workplace of their own, and how it is called ("Our judge has no court!"); the others wait for a ward
const WORKPLACE = { judge: ['court', 'court'], bailiff: ['court', 'court'], bellfounder: ['bell_foundry', 'Bell Foundry'], apothecary: ['apothecary_shop', 'shop'], clockmaker: ['clock_tower', 'Clock Tower'] };
const SKY = { fog: 'Nobody can see the road today!', rain: 'Will this rain ever stop?', snow: 'The kingdom is snowed in!' };
const bare = (id) => BUILDINGS[id].label.replace(/^the /, '');

/** What is true on a day without a story, the strongest first: [{ kind, line, opening, id? }]. The last one always is. */
function calmProblems(state, diff) {
  const out = [];
  // the first building of the day is the shot that opens (timeline.js), the ones that begin first; some stand the same day
  const first = diff.buildingsStarted?.[0] ?? diff.buildingsCompleted?.[0];
  const done = diff.buildingsCompleted?.includes(first) ? first : null, begun = done ? null : first;
  if (begun) out.push({ kind: 'begun', line: `We still have no ${bare(begun)}!`, opening: 'building' });
  else if (done) out.push({ kind: 'done', line: `${BUILDINGS[done].plural ? 'Are' : 'Is'} ${BUILDINGS[done].label} ready at last?`, opening: 'building' });
  const inside = diff.scenes?.tavern || diff.scenes?.church; // an interior takes the third villager's shot (scenes.js)
  for (const f of (diff.featured || []).slice(0, inside ? 2 : 3)) {
    const wants = f.job === 'apprentice' ? state.names?.[f.id]?.wants : null;
    const [b, place] = WORKPLACE[wants] || [];
    if (!b || state.buildings?.some((x) => x.id === b && x.status === 'done')) continue;
    out.push({ kind: 'apprentice', line: `Our ${JOBS[wants].label.toLowerCase()} has no ${place}!`, opening: 'villager', id: f.id });
    break;
  }
  const n = (diff.named || []).length, arrive = n ? 'caravan' : 'castle', turn = state.day % 4 < 2; // two wordings in turn
  if (SKY[diff.weather]) out.push({ kind: 'sky', line: SKY[diff.weather], opening: arrive });
  if (n === 1) out.push({ kind: 'caravan', line: turn ? 'A stranger at the gate!' : 'Who is this stranger?', opening: arrive });
  else if (n) out.push({ kind: 'caravan', line: turn ? `${NUM[n] || n} strangers at the gate!` : `Who are these ${NUM[n]?.toLowerCase() || n} strangers?`, opening: arrive });
  const short = diff.next?.remaining;
  out.push({ kind: 'short', opening: arrive,
    line: short === 1 ? 'We are still one villager short!' : short > 0 && short < 1000 ? (turn ? `We are still ${short} villagers short!` : `The kingdom needs ${short} more people!`) : 'We are still far too few!' });
  return out;
}

/**
 * Chooses the day's line: `diff.problem` = { line, opening, id?, join? }, and the video opens on its shot (diff.scenes.opening).
 * A calm day does not say the last calm day's line again when another is true (state.sceneLog['problem:<kind>']).
 */
export function setProblem(state, diff, { on = problemOn(state.date) } = {}) {
  delete diff.problem;
  delete diff.pace;
  if (!on || diff.timelapse) return null;
  if (diff.story) {
    const key = storyKey(diff.story), said = (versionOf(diff.story) === 1 && SECOND_PROBLEMS[key]) || STORY_PROBLEMS[key];
    if (said) diff.problem = { line: typeof said === 'function' ? said(diff.story) : said, opening: 'story', ...(JOIN.has(key) ? { join: true } : {}) };
  }
  if (!diff.problem) {
    const log = (state.sceneLog ??= {});
    const last = Object.entries(log).filter(([k, d]) => k.startsWith('problem:') && d < state.day).sort((a, b) => b[1] - a[1])[0]?.[0];
    const can = calmProblems(state, diff);
    const { kind, ...p } = can.find((c) => `problem:${c.kind}` !== last) || can[0];
    log[`problem:${kind}`] = state.day;
    diff.problem = p;
  }
  for (const sc of [diff.scenes, state.scenes]) if (sc) sc.opening = diff.problem.opening;
  if (paceOn(state.date)) diff.pace = true;
  return diff.problem;
}
