// The longer daily Short (owner 2026-12-29, docs/superpowers/specs/2026-12-29-long-shorts-design.md): a day saved with
// `diff.long` lasts as long as its voice needs. Here: its switch, its numbers, and how long a day is expected to be.
import { takesOver } from './stories.js';
import { splitOf } from '../render/scene/split.js';

/** The first day made long; far in the future until the owner has seen the videos and said yes. */
export const LONG_FROM = '2999-01-01';
/** Is this day long? LONG=1 or LONG=0 in the environment forces it, for test renders. */
export const longOn = (date, env = process.env.LONG) => (env === '1' ? true : env === '0' ? false : date >= LONG_FROM);

export const LONG = {
  lead: 0.2, tail: 0.5, // of a shot, before its first word and after its last
  silent: 1.5, // the longest silence in a shot, the events apart
  tempo: 1.085, // the narrator's usual pace, for every line
  person: 4.5, small: 3.5, group: 6, close: 5, // shortest shots (small: a building, a sign or a level)
  max: 90, plan: 85, aim: 60, // the whole video: hard limit, what the plan stays under, what it tries to reach
  fill: 68, fillScenes: 10, // older villagers come in until the day is expected to be this long: `daySeconds` counts more than the voice takes on a day of short lines
  scenes: 8, complaints: 4, groupMax: 24, oneRow: 6, readable: 1.5, // each name in the group is readable this long
  promised: 3, owed: 5, indoorGap: 5, indoorPlan: 75,
};

/** The group shot's length for `n` people. */
export const groupSeconds = (n) => (n <= 3 ? 3 + n / 2 : Math.min(10, Math.max(LONG.group, 0.42 * n + 1)));

/** The estimated length of the day's video in seconds, before the voice is made: the plan keeps it under LONG.plan. */
export function daySeconds(state, diff) {
  const story = diff.story;
  let s = 0;
  if (!story) s += 5; // the opening shot
  else {
    const split = splitOf(story);
    s += takesOver(story) ? 30 : split ? split.len + 2 : story.seconds ?? 8;
    if (!takesOver(story)) {
      // the events that go on in a second shot
      if (story.id === 'noble' || (story.step === 'results' && ['race', 'joust'].includes(story.id))) s += 5;
      else if (story.id === 'explore') s += 7;
      else if (story.id === 'pardon') s += 5;
    }
  }
  const started = new Set([...(story?.workshop ? ['engineer_workshop'] : []), ...(diff.buildingsStarted || []), ...(diff.buildingsCompleted || [])]);
  s += 4.5 * (Math.min(2, started.size)
    + Math.min(1, (diff.housesRaised || []).length)
    + Math.min(2, (diff.housesAbandoned || []).length + (diff.housesRuined || []).length)
    + (diff.levels || []).length + (diff.signs || []).length);
  if ((diff.named || []).length || (diff.added || []).length) s += 4; // the caravan
  s += 5 * (diff.featured || []).filter((f) => f.part !== 'quiet').length;
  if ((diff.group || []).length) s += groupSeconds(diff.group.length);
  if (diff.scenes?.tavern || diff.scenes?.church) s += 6;
  return s + 4 + LONG.close; // the quiet shot and the close
}
