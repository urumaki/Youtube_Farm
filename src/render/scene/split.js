// Owner 2026-12-22: the day's event in two parts. YouTube Analytics (57 Shorts) says that since the event opens the video
// (2026-11-11) and is over in 4.5 s, viewers who are not subscribed leave at 5-8 s, right after its ending. So the event opens
// the video and stops before it ends; the ending comes near 20 s, under the voice that tells it (`arrange` in timeline.js).
// Both parts are the same scene on the same people: the scene plays once, from 0 to 1 in `len` seconds, cut in two: the first
// part shows it from 0 to `a` (always before the ending), the second from `b` (a little earlier, so it is known again) to 1.
// Pure data and arithmetic: the plan (timeline.js), the scene (main.js) and the voice (narration.js) read it.
import { storyCue, versionOf } from '../../sim/stories.js';

const USUAL = { len: 7.5, a: 0.5, b: 0.42 };
/** The stories whose ending is seen in their one shot, by cue (storyCue). A story not here has no ending to keep back. */
export const SPLIT = {
  pig: USUAL, chicken: USUAL, windmill: USUAL, tugofwar: USUAL, wolves: USUAL, regatta: USUAL, fogboat: USUAL,
  haycart: USUAL, bandits: USUAL,
  fire: { len: 8, a: 0.42, b: 0.4 },
  rebel: { len: 9, a: 0.44, b: 0.44 }, // (its own hard cut: the speech on the crate, then the punishment; rebel.js)
  royal_feast: USUAL, bigfish: { len: 7.5, a: 0.48, b: 0.42 },
  ship: USUAL, ship_unload: USUAL, ship_leave: USUAL,
  flood_recede: USUAL,
  bell: { len: 8, a: 0.45, b: 0.4 }, bell_cool: { len: 10, a: 0.29, b: 0.27 }, bell_raise: USUAL,
  archery_final: USUAL, tourney: USUAL, tourney_semis: USUAL, tourney_final: USUAL,
  pies_contest: { len: 8, a: 0.5, b: 0.45 },
  census: { len: 8.5, a: 0.46, b: 0.42 },
  payday: { len: 10.5, a: 0.4, b: 0.4 }, // (its own hard cut: the pay, then the richest five; payday.js)
  island: { len: 11, a: 0.44, b: 0.38 }, // (the roll laid over the old map, then the camera into it and back out)
  newyear: { len: 10, a: 0.31, b: 0.3 },
  proclaim: { len: 9.5, a: 0.36, b: 0.34 }, vote_result: { len: 9.5, a: 0.4, b: 0.36 }, riddle_answer: { len: 9.5, a: 0.4, b: 0.36 },
  trial_verdict: { len: 12, a: 0.34, b: 0.32 },
  quarrel_peace: USUAL, quarrel_peace_court: { len: 8, a: 0.47, b: 0.42 },
  banditcamp_raid: { len: 9, a: 0.45, b: 0.42 },
  brawl: { len: 11, a: 6.2 / 11, b: 6.2 / 11 }, // (its own hard cut: the fight, then the guards at the door)
};
/** The two-part cut of a story's shot ({ len, a, b }), or null. */
export function splitOf(story) {
  if (!story) return null;
  const cue = storyCue(story);
  if (cue === 'fire' && story.raging) return null;
  return SPLIT[`${cue}@${versionOf(story)}`] || (story.court && SPLIT[`${cue}_court`]) || SPLIT[cue] || null;
}

/** How a part of a split shot (its target: part, split, t0, t1) reads the scene: `u` of the shot to `u` of the whole scene. */
export const partU = (tg, u) => (tg.part === 'b' ? tg.split.b + u * (1 - tg.split.b) : u * tg.split.a);
/** The moment `u` of the event, as a moment of the shot `tg` shows it in (0 before it). */
export const shotU = (tg, u) => (tg.part === 'b' ? Math.max(0, (u - tg.split.b) / (1 - tg.split.b)) : tg.part === 'a' ? u / tg.split.a : u);
/**
 * The scene's own clock for its two shots `A` and `B`: it always plays from A.t0 for `len` seconds. Between the two shots, and
 * after the second, it is over (its people are off the set).
 */
export function sceneClock(A, B) {
  const { len, b } = A.split, from = A.t0, shift = B.t0 - (from + b * len);
  return { t0: from, t1: from + len, shift, at: (t) => (t < A.t1 ? t : t >= B.t0 ? t - shift : from + len + 60) };
}
/** Sounds at their times (seconds, or [seconds, kind]) in the whole scene, moved to the part that shows them. */
export function partTimes(tg, clock, times) {
  const at = (x) => (Array.isArray(x) ? x[0] : x), shift = tg.part === 'b' ? clock.shift : 0;
  return times.map((x) => (Array.isArray(x) ? [x[0] + shift, ...x.slice(1)] : x + shift)).filter((x) => at(x) >= tg.t0 && at(x) < tg.t1);
}
