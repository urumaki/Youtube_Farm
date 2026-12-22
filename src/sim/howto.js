// "How it works" (owner 2026-12-22, docs/superpowers/specs/2026-12-22-howto-design.md): at most three days a month the Short explains how
// something of the Middle Ages works, told by a named villager of that trade. It always opens with a question. That day the kingdom
// stands still: nothing is simulated or saved, and the next day has the next number (src/howto.js).
// Every claim in a line has been checked against a source (the design lists them); look it up again before changing one.
import { rand01 } from './prng.js';
import { STORIES } from './stories.js';
import { timelapseDay } from './featured.js';

export const PER_MONTH = 3, GAP_DAYS = 7, CHANCE = 0.2;

/**
 * The episodes. jobs: who can tell it, the first trade that has a named villager; title: the question, on screen and in the title of the video;
 * answer: one line for the description; draft: waits for the owner's approval; shots: [{ id, say: [lines], hold }], `hold` seconds
 * of picture after the last word. The first line is always a question. The last shot is END, the same for all.
 */
export const END = { id: 'end', say: ['Subscribe to move in. Tomorrow, the kingdom goes on.'], hold: 1.6 };
export const EPISODES = [
  { id: 'coins', jobs: ['merchant'], draft: true, title: 'How did merchants spot a fake gold coin?',
    answer: 'By weight, by its edge, by what is under the gold, and by the mark it leaves on a touchstone.',
    shots: [
      { id: 'ask', say: ['How did merchants spot a fake gold coin?'], hold: 0.5 },
      { id: 'teller', say: ['One of these two is gold. The other one is a lie.'], hold: 0.4 },
      { id: 'scales', say: ['First, I weigh them. Gold is twice as heavy as copper. Same size, but too light? Fake.'], hold: 0.7 },
      { id: 'clip', say: ['Or somebody clipped it. Thieves shaved a little gold off the edge, coin after coin.'], hold: 0.5 },
      { id: 'cut', say: ['Then I look under the skin. A thin coat of gold, and inside, only copper.'], hold: 0.7 },
      { id: 'stone', say: ['But nobody wants to cut a good coin. So I rub it on a touchstone, a smooth black stone.', 'Next to it, I rub a needle of real gold. Same colour, good coin. Different colour, fake.'], hold: 0.6 },
      { id: 'bite', say: ['And biting it? That mostly tests your teeth.'], hold: 1.3 },
    ] },
  { id: 'arrows', jobs: ['fletcher'], draft: true, title: 'Why did archers carry different arrows?',
    answer: 'A broadhead cuts wide, a bodkin puts all its force on one point, and the feathers keep the point in front.',
    shots: [
      { id: 'ask', say: ['Why did archers carry different arrows?'], hold: 0.5 },
      { id: 'teller', say: ['Because every arrow has its own job. And the job is in the head.'], hold: 0.4 },
      { id: 'broad', say: ['This is a broadhead. Wide, with two sharp edges. It cuts deep, so hunters love it.'], hold: 0.6 },
      { id: 'bodkin', say: ['This is a bodkin. Long, narrow and square. All its force lands on one tiny point.'], hold: 0.5 },
      { id: 'mail', say: ['Against chain mail, that point slips into a single ring, and the ring can burst.'], hold: 0.8 },
      { id: 'plate', say: ['Against good steel plate? Most of the time, it just slides off.'], hold: 0.7 },
      { id: 'feathers', say: ['And the feathers? Without them, the arrow tumbles. With them, the tail drags behind, and the point stays in front.'], hold: 0.7 },
      { id: 'goose', say: ['The best ones come from a goose. That is why the geese do not like me.'], hold: 1.4 },
    ] },
  { id: 'owl', jobs: ['falconer', 'hunter'], draft: true, title: 'How does an owl hunt without a sound?',
    answer: 'A comb, a velvet and a fringe on its feathers quiet the air, and its round face gathers every squeak.',
    shots: [
      { id: 'ask', say: ['How does an owl hunt without a sound?'], hold: 0.6 },
      { id: 'teller', say: ['I hunt in these woods, and I never hear it coming. Neither does the mouse.'], hold: 0.4 },
      { id: 'face', say: ['First, it listens. That round face is a dish. It gathers every squeak and sends it to the ears.', 'One ear sits higher than the other, so the owl knows exactly where the mouse is.'], hold: 0.5 },
      { id: 'pigeon', say: ['Now, the wings. When a pigeon flies, the air rushes over the feathers and swirls. That is the noise you hear.'], hold: 0.5 },
      { id: 'comb', say: ['The owl has a tiny comb on the front edge. It splits the wind into small, quiet streams.'], hold: 0.6 },
      { id: 'fringe', say: ['On top, the feathers are soft as velvet. At the back, a loose fringe lets the air slip away without a hiss.'], hold: 0.6 },
      { id: 'swoop', say: ['Big wings, light body, slow flight. And the mouse hears nothing at all.'], hold: 2.0 },
    ] },
];
export const EPISODE = Object.fromEntries(EPISODES.map((e) => [e.id, e]));
export const shotsOf = (ep) => [...ep.shots, END];
/** The lines in order, each with the shot it belongs to. */
export const linesOf = (ep) => shotsOf(ep).flatMap((s, i) => s.say.map((text) => ({ text, shot: i })));

/** Who tells it: of the first of its trades that has any, the named villager who commented last; { id, name, job } or null. */
export function tellerOf(state, ep, blocked = {}) {
  const no = new Set((blocked.names || []).map((n) => String(n).toLowerCase().replace(/^@/, ''))), authors = new Set(blocked.authors || []);
  for (const job of ep.jobs) {
    const [best] = Object.entries(state.names || {}).map(([id, n]) => ({ id: Number(id), n }))
      .filter(({ id, n }) => id < state.villagers.length && state.villagers[id]?.job === job && n.name && !no.has(n.name.toLowerCase()) && !authors.has(n.author))
      .sort((a, b) => (b.n.seenDay ?? b.n.day ?? 0) - (a.n.seenDay ?? a.n.day ?? 0) || a.id - b.id);
    if (best) return { id: best.id, name: best.n.name, job };
  }
  return null;
}

const dayAfter = (date, n = 1) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
const holiday = (date) => Object.values(STORIES).some((s) => s.date === date.slice(5));

/** Nothing of the kingdom is waiting for this very day: no feast, no story to go on with, no guest of the King, no event running out. */
export function quietDay(state, date) {
  const next = state.day + 1;
  return !holiday(date) && !holiday(dayAfter(date)) && !state.storyArc && !state.happening && !timelapseDay(next)
    && ![...(state.ennoble || []), ...(state.pardon || [])].some((q) => q.day <= next);
}

/**
 * The episode of the day, or null. state: the kingdom as saved the day before; shown: [{ id, date, villager }] (state/howto.json).
 * The same date always gives the same answer, so a run made again after a failure makes the same video.
 */
export function howtoDue(state, { date, shown = [], blocked = {}, episodes = EPISODES }) {
  const today = shown.find((s) => s.date === date);
  if (today) {
    const ep = episodes.find((e) => e.id === today.id), teller = ep && tellerOf(state, ep, blocked);
    return teller ? { ep, teller } : null;
  }
  if (shown.filter((s) => s.date.slice(0, 7) === date.slice(0, 7)).length >= PER_MONTH) return null;
  if (shown.some((s) => Math.abs(Date.parse(date) - Date.parse(s.date)) < GAP_DAYS * 86400000)) return null;
  if (!quietDay(state, date) || rand01(state.seed, 'howto', date) >= CHANCE) return null;
  const free = episodes.filter((e) => !e.draft && !shown.some((s) => s.id === e.id)).map((ep) => ({ ep, teller: tellerOf(state, ep, blocked) })).filter((x) => x.teller);
  return free.length ? free[Math.floor(rand01(state.seed, 'howto-which', date) * free.length)] : null;
}
