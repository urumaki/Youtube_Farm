// Trade levels (owner 2026-12-02, docs/superpowers/specs/2026-12-02-trade-levels-design.md): "!upgrade" in a comment buys
// the next of ten levels of the villager's trade, level n for 100 x n gold (5,500 for all ten; ~1.5 years at +10 a video).
// One level a day, only with the full price. The level belongs to the villager (names[id].level), not to the job: after a
// job change the new trade shows the same level. The pieces of each level are drawn by src/render/scene/levels.js; the
// day after a purchase a short shot shows the new piece (stories/level.js), one a day at most (owner 2026-12-16: two
// hunters levelled up one after the other), and two with the signs.
import { goldOf, spend } from './coins.js';

export const LEVEL_MAX = 10;
export const LEVELS_A_DAY = 1; // owner 2026-12-16: "metti massimo 1 upgrade a short"; the others wait for the next days
export const LEVEL_SHOT_DAYS = 14; // (a week until 2026-12-16, at two a day) a purchase not shown by then gets no shot (its piece still shows every video)

// Owner 2026-12-14: a guard rises in rank with each level bought; the rank stands in place of "Guard" on the name tag (still a
// guard: the same scenes, the same pieces). Level 10 is a Knight. No royal or noble rank; the Captain of the Guard is still
// the tournament's (timeline.js).
export const GUARD_RANKS = [null, 'Spearman', 'Shieldbearer', 'Sentry', 'Man-at-Arms', 'Corporal', 'Swordsman', 'Sergeant', 'Lieutenant', 'Champion', 'Knight'];
/** A guard's rank at a level (null for any other job or level 0). */
export const rankOf = (job, level) => (job === 'guard' && level > 0 ? GUARD_RANKS[Math.min(LEVEL_MAX, level)] : null);

/** The narrator's line over a guard's new level (owner 2026-12-30: it must be heard that this is a promotion). */
export const rankLine = (rank, piece) => `A guard rises in rank: now a${/^[AEIOU]/.test(rank) ? 'n' : ''} ${rank}, with ${piece}!`;

/** The price of level n. */
export const levelPrice = (n) => 100 * n;

/** A villager's level, 0 to LEVEL_MAX. */
export const levelOf = (s, id) => Math.max(0, Math.min(LEVEL_MAX, Number(s.names?.[id]?.level) || 0));

/** The trade whose ladder a villager shows: their job, or for an apprentice the trade they wait for. */
export function ladderJob(s, id) {
  const job = s.villagers?.[id]?.job ?? s.names?.[id]?.job;
  return job === 'apprentice' && s.names?.[id]?.wants ? s.names[id].wants : job;
}

/** The trades whose ten pieces are built (waves, owner 2026-12-02); the others get the level on the tag, no shot yet. */
export const HAS_LADDER = new Set(['guard', 'blacksmith', 'farmer', 'baker', 'merchant', 'fisherman', // wave 1
  'physician', 'taxcollector', 'jester', 'carpenter', 'innkeeper', 'beggar', 'priest', 'stonemason', // wave 2
  'scholar', 'hunter', 'executioner', 'miner', 'cook', 'crier', 'shepherd', 'engineer', 'beekeeper', 'peasant', // wave 3
  'tailor', 'stablehand', 'bishop', 'woodcutter', 'librarian', 'fletcher', 'teacher', 'astronomer', 'philosopher', 'ratcatcher',
  'tanner', 'butcher', 'cobbler', 'adviser', 'barber', // wave 4
  'brewer', 'miller', 'sailor', 'knight', 'cavalier', 'bard', 'apothecary', 'potter', 'cooper', 'bellfounder', 'clockmaker', 'physicist', // wave 5
  'falconer', 'chimneysweep', 'messenger', 'sweeper', 'diplomat', 'judge', 'bailiff', 'prisoner', // wave 5, second part
  'explorer']); // owner 2026-12-20

/**
 * "!upgrade" from the commenter of villager `id` today: the next level when they have its full price and bought none
 * today. Returns the new level, or 0.
 */
export function buyLevel(s, id, author) {
  const n = s.names?.[id];
  if (!n || n.levelDay === s.day) return 0;
  if (!HAS_LADDER.has(ladderJob(s, id))) return 0; // a trade with no pieces (the mercenary): no gold taken for nothing (2026-12-20)
  const next = levelOf(s, id) + 1;
  if (next > LEVEL_MAX || goldOf(s, author) < levelPrice(next)) return 0;
  spend(s, author, levelPrice(next));
  n.level = next;
  n.levelDay = s.day;
  delete n.levelShown;
  return next;
}

/**
 * The purchase shot for today (LEVELS_A_DAY, and `room` at most: what the signs left of the two a day): bought before today, not shown
 * yet (or shown today: a day planned again shows the same), within LEVEL_SHOT_DAYS, of a trade with its ladder; the
 * highest level first, then the oldest purchase.
 */
export function levelsToShow(s, room) {
  const out = Object.entries(s.names || {})
    .map(([id, n]) => ({ id: Number(id), n }))
    .filter(({ id, n }) => n.level > 0 && n.levelDay !== undefined && n.levelDay < s.day && s.day - n.levelDay <= LEVEL_SHOT_DAYS
      && (n.levelShown === undefined || n.levelShown === s.day) && s.villagers[id] && HAS_LADDER.has(ladderJob(s, id)))
    .sort((a, b) => b.n.level - a.n.level || a.n.levelDay - b.n.levelDay || a.id - b.id)
    .slice(0, Math.max(0, Math.min(LEVELS_A_DAY, room)));
  for (const { n } of out) n.levelShown = s.day;
  return out.map(({ id, n }) => ({ id, name: n.name, level: n.level, job: ladderJob(s, id), house: s.villagers[id].house }));
}
