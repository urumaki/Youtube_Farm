// The narrator's lines of a longer Short (owner 2026-12-29, docs/superpowers/specs/2026-12-29-long-shorts-design.md): at least one over every
// shot, each said while its shot is on. The voice sets the length of the shots (timing.js), so no line is shortened, hurried or left out.
import { JOBS, BUILDINGS, mergedJob } from '../sim/tiers.js';
import { storyCue, stepKey } from '../sim/stories.js';
import { splitOf } from '../render/scene/split.js';
import { pieceName } from '../render/scene/levels.js';
import { rankOf } from '../sim/levels.js';
import { LONG } from '../sim/long.js';
import { turn, routineRoles } from './rotation.js';
import { timeShots } from './timing.js';
import { L, FIRST_PART, TREASURY_LINES, buildScript, storyLine, apprenticeLines, spokenLength } from './narration.js';
import { MORE, ACT_END, CARAVAN_QUIET, WISH, WORK, WORK_THEN, PAYOFF, FIND_YOURSELF, FIND_YOURSELF_ONE, FIND_YOURSELF_QUIET, GROUP_LINES, WISH_MORE, WELCOME_MORE, HOOK_LINES, LEFT_LINES, SIGN_LINES, PROMISE } from './lines.js';

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const number = (n) => NUMBERS[n] ?? String(n);
const jobName = (j) => (JOBS[j]?.label ?? j).toLowerCase();
const firstWord = (s) => s.split(/\s+/)[0].toLowerCase();
const text = (f, args) => (typeof f === 'function' ? f(...args) : f);
const TOMORROW = /find out tomorrow/i, CALL = /exclamation mark/i;

/** The two closing shots, after those of the plan. */
export const CLOSING = [{ kind: 'wide' }, { kind: 'cta' }];
/** How long the video is expected to be before the voice is made: timing.js with the estimated lengths of the lines. */
export const estimate = (cues, lines) => timeShots([...cues, ...CLOSING], lines, lines.map((l) => spokenLength(l.text)));

/** { lines: [{ shot, text, role, offset?, second? }], text, words }: `shot` counts the cues, then the wide shot and the call to action. */
export function longScript(state, diff, cues) {
  const lines = [], said = new Set(), day = diff.day, story = diff.story;
  const add = (shot, line, role, more = {}) => { if (line && !said.has(line)) { said.add(line); lines.push({ shot, text: line, role, ...more }); return true; } return false; };
  /** A line of the pool, in turn by day: the first not said yet, that does not begin like `after`. */
  const pick = (pool, args = [], k = 0, after = '') => {
    const all = pool.map((_, i) => text(turn(pool, day, k + i), args)).filter((l) => l && !said.has(l));
    return all.find((l) => firstWord(l) !== after) ?? all[0] ?? null;
  };
  const wide = cues.length, cta = wide + 1, extras = []; // extras: said while the video is shorter than LONG.aim
  const more = (shot, line, role) => { if (line) extras.push([shot, line, role]); };

  // ---- the event
  const whole = cues.findIndex((c) => c.whole);
  if (whole >= 0) {
    // a whole-video event has a script of its own, each line at its moment: the same moment of the same shot
    for (const s of buildScript(state, { ...diff, long: false }).sentences) {
      if (s.at === undefined || ['goal', 'cta', 'payoff'].includes(s.role)) continue;
      const shot = cues.findLastIndex((c) => c.whole && s.at >= c.table[0] - 1e-6);
      if (shot < 0 || s.at >= cues[shot].table[1]) continue;
      const line = s.text.split(/(?<=[.!?])\s+/).filter((x) => !TOMORROW.test(x)).join(' ');
      add(shot, line, s.role, { offset: Math.round((s.at - cues[shot].table[0]) * 100) / 100, ...(s.voice ? { voice: s.voice } : {}) });
    }
  } else add(0, diff.problem?.line ?? turn(HOOK_LINES, day), 'hook'); // (on a day with no problem of its own: what the kingdom is, as in the 30 s video)
  const events = cues.map((c, i) => [c, i]).filter(([c]) => c.kind === 'event' && !c.whole && !/^sign_/.test(c.id));
  if (events.length) {
    const cue = storyCue(story), split = !!splitOf(story);
    const pool = (split && L.story[`${cue}_end`]) || (story.court && L.story[`${cue}_court`]) || L.story[cue] || L.story[story.id];
    const own = pool && (story.nth === undefined || pool === L.story[`${cue}_end`] ? pick(pool, [story], 0) : text(storyLine(L.story, story), [story]));
    const [first, second] = events.map(([, i]) => i), parts = own ? own.split(' | ') : [];
    if (split) {
      if (FIRST_PART[cue]) add(first, pick(FIRST_PART[cue], [story]), 'story');
      // (a call to write something is said at the start, not at the end)
      parts.forEach((p) => add(second === undefined || CALL.test(p) ? first : second, p, 'story'));
    } else parts.forEach((p) => add(first, p, 'story'));
    const then = { noble: L.story.noble_manor, pardon: L.story.pardon_gold, explore: L.story.explore_map }[story.id];
    if (second !== undefined && !split) add(second, pick(then ?? L.story[`${cue}_crown`] ?? L.crown, [story]), 'story');
  }

  // ---- the day's people
  const newcomers = new Set((diff.named || []).map((n) => n.id));
  const chose = new Set((diff.requests || []).filter((q) => q.granted && !newcomers.has(q.id)).map((q) => q.id));
  const shown = new Map((diff.featured || []).map((f) => [f.id, f]));
  const people = cues.map((c, i) => [c, i]).filter(([c]) => c.slot === 'day' || c.slot === 'fill');
  if (people.length) {
    const n = chose.size, fill = (l) => l.replace('{N}', cap(number(n))).replace('{n}', number(n));
    add(people[0][1], n === 0 ? pick(FIND_YOURSELF_QUIET) : fill(turn(n === 1 ? FIND_YOURSELF_ONE : FIND_YOURSELF, day)), 'count');
  }
  let before = '';
  const work = (c, k) => { const pool = WORK[`${c.job}:${c.variant}`] || WORK[c.job] || WORK[mergedJob(c.job)] || MORE.work; return pool && pick(pool, [], k, before); };
  const person = (c, i) => {
    const f = shown.get(c.id), both = [f, f?.with].filter(Boolean), j = jobName(c.job);
    const waits = both.find((p) => p.job === 'apprentice' && state.names?.[p.id]?.wants), when = waits && apprenticeLines(state, waits.id)?.filter((l, k, all) => spokenLength(l) <= 5 || k === all.length - 1); // (the numbers take long to say: 11 s over one apprentice)
    const line = when ? when.find((l) => firstWord(l) !== before) ?? when[0]
      : both.some((p) => chose.has(p.id)) ? pick([...WISH, ...WISH_MORE], [j], 5 + i, before)
        : both.some((p) => newcomers.has(p.id)) ? pick([...L.welcome, ...WELCOME_MORE], [{ job: j }], i, before) : work(c, c.id);
    const main = line && !said.has(line) ? line : work(c, c.id) ?? pick(WISH, [j], i, before);
    add(i, main, 'person');
    before = firstWord(main ?? before);
    more(i, pick(WORK_THEN[`${c.job}:${c.variant}`] ?? [], [], c.id) ?? work(c, c.id + 1), 'work');
  };

  // ---- every other shot
  let gone = (diff.removed || []).length > 0 || diff.delta < 0;
  cues.forEach((c, i) => {
    if (c.slot === 'day' || c.slot === 'fill') person(c, i);
    else if (c.kind === 'caravan') { add(i, pick([...L.caravan, ...CARAVAN_QUIET], [(diff.named || []).length], 4), 'caravan'); more(i, null); }
    else if (c.kind === 'group') add(i, pick(GROUP_LINES), 'group');
    else if (c.kind === 'building') {
      const label = BUILDINGS[c.id]?.label ?? c.id, patron = state.patrons?.[c.id];
      add(i, c.id === 'engineer_workshop' && story?.workshop ? 'And now, their own workshop!'
        : !(diff.buildingsCompleted || []).includes(c.id) ? pick(L.unlocked, [label], i) : c.id === 'fields' ? 'The fields are ready to sow!'
          : patron ? `${cap(label)} opens! Paid for by ${patron.givers} ${patron.givers === 1 ? 'villager' : 'villagers'}. Read the patron's name!` : pick(BUILDINGS[c.id]?.plural ? L.completedPlural : L.completed, [label], i), 'building');
    } else if (c.level) {
      const p = pieceName(c.job, c.level), rank = rankOf(c.job, c.level);
      add(i, p ? rank ? `A guard is now a${/^[AEIOU]/.test(rank) ? 'n' : ''} ${rank}: ${p}!` : `A ${jobName(c.job)} reaches level ${c.level}: ${p}!` : work(c, 0), 'level');
      more(i, pick(WORK_THEN[`${c.job}:${c.variant}`] ?? [], [], 5), 'work');
    } else if (/^sign_/.test(c.id ?? '')) add(i, pick(SIGN_LINES, [], i), 'sign');
    else if (c.kind === 'house') add(i, c.raised ? pick(L.raised, [diff.housesRaised.length]) : c.rebuilt ? pick(L.rebuilt, [diff.housesRebuilt.length]) : diff.housesBuilt.length === 1 ? pick(L.houses1) : pick(L.houses, [diff.housesBuilt.length.toLocaleString('en-US')]), 'houses');
    else if (c.kind === 'loss') { gone = false; add(i, pick(L.abandoned, [diff.housesAbandoned.length || 1], i) ?? pick(LEFT_LINES), 'loss'); }
    else if (c.kind === 'tavern' || c.kind === 'church') {
      const act = MORE.act[diff.scenes?.act], pool = c.kind === 'tavern' ? [...L.tavern, ...MORE.tavern] : [...(L.church[c.id] || L.church.chapel), ...(MORE.church[c.id] || [])];
      add(i, act ? act[0] : pick(pool, [], 6), c.kind);
      if (act) { const [when, ends] = ACT_END[diff.scenes.act]; add(i, pick(ends, [], 7), c.kind, { offset: Math.round(when * (c.min ?? 5) * 100) / 100 }); }
    } else if (c.slot === 'quiet' || c.kind === 'ambient') {
      add(i, (c.kind === 'ambient' ? pick(L.ambient[c.id] ?? []) : work(c, c.id)) ?? pick(L.open, [diff]), 'quiet');
      if (gone) add(i, pick(LEFT_LINES), 'left');
      if (diff.treasury && routineRoles(diff).has('comment')) more(i, pick(TREASURY_LINES, [BUILDINGS[diff.treasury.building].label], 1), 'comment');
    } else if (['castle', 'gate', 'story'].includes(c.kind)) add(i, pick([...L.open, ...MORE.open], [diff]), 'open');
  });

  // ---- the close
  const cue = story && storyCue(story), promise = story && PROMISE[`${story.id}:${stepKey(story)}`];
  const payoff = !promise && cue && PAYOFF[cue] && (story.nth === undefined ? pick(PAYOFF[cue], [story], 10) : text(storyLine(PAYOFF, story), [story]));
  const goal = diff.next && pick([...L.goal, ...MORE.goal], [diff.next.remaining.toLocaleString('en-US'), diff.next.goal], 3);
  add(wide, promise || payoff || goal || pick([...L.open, ...MORE.open], [diff]), promise || payoff ? 'payoff' : 'goal');
  add(cta, pick([...L.cta, ...MORE.cta], [], 2), 'cta');
  // a second line over the shots, one at a time from the first, while the video is short
  for (const [shot, line, role] of extras) {
    if (estimate(cues, lines).seconds >= LONG.aim) break;
    add(shot, line, role, { second: true });
  }
  lines.sort((a, b) => a.shot - b.shot || (a.offset ?? 0) - (b.offset ?? 0));
  const all = lines.map((l) => l.text).join(' ');
  return { lines, text: all, words: all.split(/\s+/).filter(Boolean).length };
}
