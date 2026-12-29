// The order of the shots of a longer Short (owner 2026-12-29, docs/superpowers/specs/2026-12-29-long-shorts-design.md): the event opens,
// the news, its ending near 20-30 s, then everybody of the day. Pure arithmetic on the targets of timeline.js, which gives each its times.
import { splitOf } from './split.js';
import { LONG, groupSeconds } from '../../sim/long.js';
import { NIGHT_VARIANTS } from '../../sim/scenes.js';

const dark = (t) => (t.slot === 'day' || t.slot === 'fill') && NIGHT_VARIANTS.has(t.variant);

const ENDING = [18, 32]; // when the second part of an event may begin
const NEWS = new Set(['building', 'house', 'loss', 'story', 'gate']);
const ROOM = new Set(['tavern', 'church']);

/** The shortest length of a shot and the length expected before the voice is made: { min, est }. */
export function lengthsOf(tg) {
  if (tg.whole) return { min: tg.table[1] - tg.table[0], est: tg.table[1] - tg.table[0] };
  if (tg.split) { const min = tg.split.len * (tg.part === 'b' ? 1 - tg.split.b : tg.split.a); return { min, est: Math.max(min, 5) }; }
  if (tg.kind === 'event') return tg.sign ? { min: LONG.small, est: 4.5 } : { min: tg.seconds ?? 4.5, est: Math.max(tg.seconds ?? 0, 6) };
  if (tg.kind === 'group') { const s = groupSeconds(tg.people.length); return { min: s, est: s }; }
  if (tg.kind === 'caravan') return { min: LONG.small, est: 4 };
  if (ROOM.has(tg.kind)) return { min: 5, est: 6 };
  if (tg.levelUp || NEWS.has(tg.kind)) return { min: LONG.small, est: 4.5 };
  return { min: LONG.person, est: tg.slot === 'quiet' ? 4 : 5 }; // a villager, everyday life, the castle
}

/**
 * The targets in the order of the video, the event of one shot told in two parts (split.js), each with `min` and `est`.
 * `opening`: the kind of shot that opens (diff.scenes.opening); `castle`: a shot of the castle, for a day that opens on it.
 */
export function orderShots(targets, diff, { castle } = {}) {
  const left = [...targets], take = (f) => { const out = left.filter(f); for (const t of out) left.splice(left.indexOf(t), 1); return out; };
  const fresh = new Set((diff.named || []).map((n) => n.id)), newcomer = (t) => t.slot && (fresh.has(t.id) || fresh.has(t.guest?.id));
  const whole = take((t) => t.whole);
  const quiet = take((t) => t.slot === 'quiet' || t.kind === 'ambient').slice(0, 1);
  const caravan = take((t) => t.kind === 'caravan'), group = take((t) => t.kind === 'group'), room = take((t) => ROOM.has(t.kind));
  for (const t of caravan) t.cutIn = true;
  let out;
  if (whole.length) out = [...whole, ...caravan, ...take((t) => t.slot), ...group, ...room, ...quiet];
  else {
    const event = take((t) => t.kind === 'event' && !t.sign), signs = take((t) => t.sign), workshop = diff.story?.workshop ? take((t) => t.id === 'engineer_workshop') : [];
    let ending = [];
    const split = event.length === 1 ? splitOf(diff.story) : null;
    if (split) {
      const [a] = event, story = { ...a.story, split: true };
      ending = [{ ...a, story, labels: [], part: 'b', split: { ...split } }];
      Object.assign(a, { story, part: 'a', split: { ...split } });
    }
    const levels = take((t) => t.levelUp), about = diff.problem?.id, people = take((t) => t.slot);
    const news = left; // buildings, a house that grew or was left
    const opening = diff.scenes?.opening;
    const first = event.length ? event
      : about !== undefined && people.some((t) => t.id === about) ? people.splice(people.findIndex((t) => t.id === about), 1)
      : opening === 'building' && news.some((t) => t.kind === 'building') ? news.splice(news.findIndex((t) => t.kind === 'building'), 1)
      : opening === 'caravan' && caravan.length ? caravan.splice(0)
      : opening === 'villager' && people.length ? people.splice(0, 1)
      : castle && !news.some((t) => t.kind === 'castle') ? [castle] : [];
    out = [...first, ...(ending.length ? [] : workshop), ...news, ...levels, ...signs];
    if (ending.length) {
      const length = () => out.reduce((s, t) => s + lengthsOf(t).est, 0);
      const early = (list, f) => { for (let i = 0; i < list.length && length() < ENDING[0];) if (f(list[i])) out.push(...list.splice(i, 1)); else i += 1; };
      early(people, (t) => !newcomer(t) && !dark(t));
      early(caravan, () => true);
      if (!caravan.length) early(people, (t) => !dark(t));
      out.push(...ending, ...workshop);
    }
    out.push(...caravan, ...people, ...group, ...room, ...quiet);
  }
  // one change from day to night in a video: scenes of the night (a guard's lantern) go last, before the shot at dusk
  const night = out.filter((t, i) => i && dark(t));
  if (night.length) { out = out.filter((t) => !night.includes(t)); out.splice(quiet.length ? out.indexOf(quiet[0]) : out.length, 0, ...night); }
  for (const t of out) Object.assign(t, lengthsOf(t));
  return out;
}

/** The times of a plan before the voice is made: each shot as long as expected, then the wide shot and the call to action. */
export function expectedTimes(targets) {
  let t = 0;
  const shots = targets.map((tg) => ({ t0: t, t1: (t += tg.est) }));
  return { shots, clock: { update: t, wide: t + 2.8, end: t + LONG.close } };
}

/** What a shot shows, for the narrator and the sounds (main.js stats.cues adds what only the built scene knows). */
export const cueOf = (t) => ({
  kind: t.kind, id: t.id ?? null, story: t.kind === 'event' && !!t.story, ...(t.part ? { part: t.part } : {}), t0: t.t0, t1: t.t1, ...(t.min !== undefined ? { min: t.min, slot: t.slot ?? null, count: t.people?.length ?? t.count, ...(['day', 'fill'].includes(t.slot) || t.people?.length <= 3 ? { ends: true } : {}), ...(t.people ? { jobs: [...new Set(t.people.map((p) => p.sceneJob))].slice(0, 3) } : {}), ...(t.split ? { split: t.split } : {}), ...(t.whole ? { whole: true, table: t.table } : {}), ...(t.missing ? { missing: true } : {}) } : {}), completed: t.completed ?? null, rebuilt: !!t.rebuilt, raised: !!t.raised,
  job: t.sceneJob ?? t.job ?? null, level: t.levelUp?.level ?? null, variant: t.variant ?? null, job2: t.guest?.job ?? null, pair: t.pair ?? null,
});

/** The glow of a scene near the camera on a longer day: its last shots are at dusk, where it burnt the white sheep and the straw (29 December). `night` 0-1. */
export const glowShare = (diff, kind, night) => (diff.long && ['villager', 'ambient'].includes(kind) ? 1 - 0.7 * night : 1);
