// The narrator's lines of a longer Short (owner 2026-12-29, docs/superpowers/specs/2026-12-29-long-shorts-design.md): at least one over every
// shot, each said while its shot is on. The voice sets the length of the shots (timing.js), so no line is shortened, hurried or left out.
import { JOBS, BUILDINGS, mergedJob } from '../sim/tiers.js';
import { storyCue, stepKey } from '../sim/stories.js';
import { splitOf } from '../render/scene/split.js';
import { pieceName } from '../render/scene/levels.js';
import { rankLine, rankOf } from '../sim/levels.js';
import { LONG } from '../sim/long.js';
import { sceneKey } from '../sim/scenes.js';
import { turn, routineRoles } from './rotation.js';
import { timeShots } from './timing.js';
import { L, FIRST_PART, TREASURY_LINES, buildScript, storyLine, apprenticeLines, spokenLength } from './narration.js';
import { MORE, ACT_END, CARAVAN_QUIET, CARAVAN_SHORT, THEN_WORK, THEN_BUILDING, THEN_SITE, THEN_LOSS, THEN_PLACE, WISH, workLines, WORK_THEN, PAYOFF, FIND_YOURSELF, FIND_YOURSELF_ONE, FIND_YOURSELF_QUIET, GROUP_LINES, GROUP_FEW, LEAD_ON, WISH_MORE, WELCOME_MORE, HOOK_LINES, LEFT_LINES, SIGN_LINES, PROMISE } from './lines.js';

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
  const wide = cues.length, cta = wide + 1, seconds = new Map(); // seconds: what else can be said over a shot, the lists in order
  const inTurn = new WeakSet(); // the lines of a scene, already in the order of this time
  const more = (shot, ...pools) => seconds.set(shot, pools.filter(Boolean));

  // ---- the event
  const whole = cues.findIndex((c) => c.whole);
  if (whole >= 0) {
    // a whole-video event has a script of its own, each line at its moment: the same moment of the same shot
    const closing = new Set([...L.cta, ...(diff.next ? L.goal.map((f) => f(diff.next.remaining.toLocaleString('en-US'), diff.next.goal)) : [])]); // (said at the close of this video)
    for (const s of buildScript(state, { ...diff, long: false }).sentences) {
      if (s.at === undefined || ['goal', 'cta', 'payoff'].includes(s.role) || closing.has(s.text)) continue;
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
  // the count: also those who chose a trade that does not exist yet and wait for it (they are on screen as well)
  const away = new Set(story?.id === 'crusade' && story.step === 'quest' ? (story.cast || []).map((c) => c?.id) : []); // (dayPeople.js: not shown at home)
  const asked = new Set((diff.requests || []).filter((q) => !newcomers.has(q.id) && !away.has(q.id)).map((q) => q.id));
  const shown = new Map((diff.featured || []).map((f) => [f.id, f]));
  const people = cues.map((c, i) => [c, i]).filter(([c]) => c.slot === 'day' || c.slot === 'fill');
  if (people.length) {
    const n = asked.size, all = FIND_YOURSELF.filter((l) => asked.size === chose.size || !/got to work|start a new job/.test(l)), fill = (l) => l.replace('{N}', cap(number(n))).replace('{n}', number(n));
    // over the first who really asked: one who only complained may come before them
    const [, first] = people.find(([c]) => asked.has(c.id) || asked.has(shown.get(c.id)?.with?.id)) ?? people[0];
    add(first, n === 0 ? pick(FIND_YOURSELF_QUIET) : fill(turn(n === 1 ? FIND_YOURSELF_ONE : all, day)), 'count');
  }
  let before = '', told = false; // told: the last one began with a wish or a welcome
  // ("No. No. This plan gets the seal." is right at one moment of the act only: said at another, words and picture are reversed)
  // a scene goes on with its lines where it stopped the last time, two for each time it was shown (owner 2026-12-30: with the turn by day the
  // jester said the same two on two days)
  const pools = (c) => {
    const lines = workLines(c.job, c.variant, mergedJob(c.job))?.filter((l) => !/^No\. No\./.test(l)), n = lines?.length;
    if (!n) return null;
    const times = state.sceneCount?.[sceneKey(c.job, c.variant)] ?? day + 1, list = lines.map((_, i) => lines[(2 * (times - 1) + i) % n]);
    inTurn.add(list);
    return list;
  };
  const next = (list, after) => { const all = list.filter((l) => !said.has(l)); return all.find((l) => firstWord(l) !== after) ?? all[0] ?? null; };
  const work = (c) => { const list = pools(c); return list && next(list, before); };
  const person = (c, i) => {
    const f = shown.get(c.id), both = [f, f?.with].filter(Boolean), j = jobName(c.job);
    const waits = both.find((p) => p.job === 'apprentice' && state.names?.[p.id]?.wants), when = waits && apprenticeLines(state, waits.id)?.filter((l, k, all) => spokenLength(l) <= 5 || k === all.length - 1); // (the numbers take long to say: 11 s over one apprentice)
    // the wish or the welcome for every other one, the others begin with what they do: the same words every time make a list
    const news = !when && both.some((p) => chose.has(p.id) || newcomers.has(p.id)), plain = news && told ? work(c) ?? pick(THEN_WORK, [], i, before) : null;
    const line = plain ? plain : when ? when.find((l) => firstWord(l) !== before) ?? when[0]
      : both.some((p) => chose.has(p.id)) ? pick([...WISH, ...WISH_MORE], [j], 5 + i, before)
        : both.some((p) => newcomers.has(p.id)) ? pick([...L.welcome, ...WELCOME_MORE], [{ job: j }], i, before) : work(c);
    const main = line && !said.has(line) ? line : work(c) ?? pick(WISH, [j], i, before);
    add(i, main, 'person', news && main && main !== plain ? { about: 'wish' } : {});
    if (news) told = main !== plain;
    before = firstWord(main ?? before);
    more(i, WORK_THEN[`${c.job}:${c.variant}`], pools(c), THEN_WORK);
  };

  // ---- every other shot
  let gone = (diff.removed || []).length > 0 || diff.delta < 0;
  cues.forEach((c, i) => {
    if (c.slot === 'day' || c.slot === 'fill') person(c, i);
    else if (c.kind === 'caravan') { add(i, pick([...L.caravan, ...CARAVAN_QUIET], [(diff.named || []).length], 4), 'caravan'); more(i, CARAVAN_SHORT); }
    else if (c.kind === 'group') {
      const later = cues.slice(i + 1).some((x) => x.slot === 'day' || x.slot === 'fill'); // (scenes of the night come after the group)
      const pool = c.count <= 3 ? GROUP_FEW : GROUP_LINES.filter((l) => (c.count <= LONG.oneRow || !/\brow\b/.test(l)) && !(later && /rest of/.test(l)));
      add(i, pick(pool), 'group'); more(i, pool); }
    else if (c.kind === 'building') {
      const label = BUILDINGS[c.id]?.label ?? c.id, patron = state.patrons?.[c.id];
      add(i, c.id === 'engineer_workshop' && story?.workshop ? 'And now, their own workshop!'
        : !(diff.buildingsCompleted || []).includes(c.id) ? pick(L.unlocked, [label], i) : c.id === 'fields' ? 'The fields are ready to sow!'
          : patron ? `${cap(label)} opens! Paid for by ${patron.givers} ${patron.givers === 1 ? 'villager' : 'villagers'}. Read the patron's name!` : pick(BUILDINGS[c.id]?.plural ? L.completedPlural : L.completed, [label], i), 'building');
      more(i, (diff.buildingsCompleted || []).includes(c.id) ? THEN_BUILDING : THEN_SITE);
    } else if (c.level) {
      const p = pieceName(c.job, c.level), rank = rankOf(c.job, c.level);
      add(i, p ? rank ? rankLine(rank, p) : `A ${jobName(c.job)} reaches level ${c.level}: ${p}!` : work(c), 'level');
      more(i, WORK_THEN[`${c.job}:${c.variant}`], THEN_WORK);
    } else if (/^sign_/.test(c.id ?? '')) { add(i, pick(SIGN_LINES, [], i), 'sign'); more(i, SIGN_LINES); }
    else if (c.kind === 'house') { more(i, THEN_BUILDING); add(i, c.raised ? pick(L.raised, [diff.housesRaised.length]) : c.rebuilt ? pick(L.rebuilt, [diff.housesRebuilt.length]) : diff.housesBuilt.length === 1 ? pick(L.houses1) : pick(L.houses, [diff.housesBuilt.length.toLocaleString('en-US')]), 'houses'); }
    else if (c.kind === 'loss') { gone = false; more(i, THEN_LOSS); add(i, pick(L.abandoned, [diff.housesAbandoned.length || 1], i) ?? pick(LEFT_LINES), 'loss'); }
    else if (c.kind === 'tavern' || c.kind === 'church') {
      const act = MORE.act[diff.scenes?.act], pool = c.kind === 'tavern' ? [...L.tavern, ...MORE.tavern] : [...(L.church[c.id] || L.church.chapel), ...(MORE.church[c.id] || [])];
      add(i, act ? act[0] : pick(pool, [], 6), c.kind);
      more(i, act ? null : pool);
      if (act) { const [when, ends] = ACT_END[diff.scenes.act]; add(i, pick(ends, [], 7), c.kind, { offset: Math.round(when * (c.min ?? 5) * 100) / 100 }); }
    } else if (c.slot === 'quiet' || c.kind === 'ambient') {
      add(i, (c.kind === 'ambient' ? pick(L.ambient[c.id] ?? []) : work(c)) ?? pick(L.open, [diff]), 'quiet');
      more(i, diff.treasury && routineRoles(diff).has('comment') && TREASURY_LINES.map((f) => f(BUILDINGS[diff.treasury.building].label)), c.kind === 'ambient' ? L.ambient[c.id] : pools(c), c.kind === 'ambient' ? THEN_PLACE : THEN_WORK);
    } else if (['castle', 'gate', 'story'].includes(c.kind)) add(i, pick([...L.open, ...MORE.open], [diff]), 'open');
    if (!seconds.has(i) && c.kind !== 'event') more(i, THEN_PLACE);
  });

  // ---- the close
  const cue = story && storyCue(story), promise = story && PROMISE[`${story.id}:${stepKey(story)}`];
  const payoff = !promise && cue && PAYOFF[cue] && (story.nth === undefined ? pick(PAYOFF[cue], [story], 10) : text(storyLine(PAYOFF, story), [story]));
  const goal = diff.next && pick([...L.goal, ...MORE.goal], [diff.next.remaining.toLocaleString('en-US'), diff.next.goal], 3);
  if (gone) add(wide, pick(LEFT_LINES), 'left'); // over the whole town: over a scene of somebody at work it was about nobody there
  add(wide, promise || payoff || goal || pick([...L.open, ...MORE.open], [diff]), promise || payoff ? 'payoff' : 'goal');
  add(cta, pick([...L.cta, ...MORE.cta], [], 2), 'cta');
  // a second line over a shot that would stay silent longer than LONG.silent after its own; then, while the video is short, over the others
  const second = (shot) => {
    const third = cues[shot]?.ends && lines.some((l) => l.shot === shot && l.second); // (a third one only fills the gap: it must be short)
    const line = (seconds.get(shot) ?? []).reduce((l, pool) => l ?? (() => {
      const list = third ? pool.filter((x) => spokenLength(x) <= 1.6) : pool, after = firstWord(lines.findLast((x) => x.shot === shot)?.text ?? '');
      return inTurn.has(pool) ? next(list, after) : pick(list, [], shot, after);
    })(), null);
    return add(shot, line, 'second', { second: true });
  };
  const silent = (shot) => { const e = estimate(cues, lines), last = lines.findLastIndex((l) => l.shot === shot); return e.shots[shot].t1 - e.at[last] - spokenLength(lines[last].text); };
  // a whole-video event keeps its own silences, but not after its hook, nor at its end: there the video seemed to be over (the critic, 2026-12-29)
  if (whole >= 0) {
    const last = cues.findLastIndex((c) => c.whole);
    if (last > 0 && silent(0) > LONG.silent + 0.5 && lines.filter((l) => l.shot === 0).length === 1) add(0, `Day ${day} in Subscriber Kingdom.`, 'open', { second: true });
    if (last < cues.length - 1 && silent(last) > LONG.silent) {
      const line = pick(LEAD_ON), e = estimate(cues, lines), i = lines.findLastIndex((l) => l.shot === last), t0 = e.shots[last].t0;
      const after = i < 0 ? LONG.lead : e.at[i] - t0 + spokenLength(lines[i].text) + 0.35;
      add(last, line, 'open', { second: true, offset: Math.round(Math.max(after, e.shots[last].t1 - t0 - spokenLength(line) - LONG.tail - 0.1) * 100) / 100 });
    }
  }
  for (const shot of seconds.keys()) while (silent(shot) + LONG.lead > LONG.silent && second(shot));
  for (const shot of seconds.keys()) if (estimate(cues, lines).seconds < LONG.aim && !lines.some((l) => l.shot === shot && l.second)) second(shot);
  lines.sort((a, b) => a.shot - b.shot || (a.offset ?? 0) - (b.offset ?? 0));
  const all = lines.map((l) => l.text).join(' ');
  return { lines, text: all, words: all.split(/\s+/).filter(Boolean).length };
}
