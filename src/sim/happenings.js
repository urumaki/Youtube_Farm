// The timed events (owner 2026-12-19): something comes near the kingdom, stays some days, and is over. Design:
// docs/superpowers/specs/2026-12-19-timed-events-and-places-design.md. A caravan or far traders buy and sell ("!trade"), bandits camp
// by the road and every commenter helps to drive them out ("!fight" more). One at a time, only once a zone is found (explore.js).
// Of a comment only that its author wrote and the command are used; no text is kept (PRIVACY.md).
import { exploreOn } from './explore.js';
import { grant } from './coins.js';
import { rng } from './prng.js';

export const PAUSE_DAYS = 6; // from the end of one to the next
export const TRADE_GOLD = 20;
export const BARGAINS = [10, 15, 20, 30, 40];
export const CAMP_STRENGTH = 110; // a commenter is 1 a day, 3 with "!fight": the comments alone almost make it (about 24 a day, 4 days)
export const FIGHT_STRENGTH = 3;
export const LOOT = 25; // gold for each who wrote "!fight", when the camp is taken

/** `days`: how many days of comments count; `act`: the command; `like`: stories too close to it to come within PAUSE_DAYS. */
export const HAPPENINGS = [
  { id: 'passing', days: 3, act: 'trade', label: 'Merchant caravan', like: ['merchants'] },
  { id: 'traders', days: 3, act: 'trade', label: 'Far traders', like: ['merchants'] },
  { id: 'banditcamp', days: 4, act: 'fight', label: 'Bandit camp', like: ['bandits', 'raid', 'ambush'] },
];
export const HAPPENING = Object.fromEntries(HAPPENINGS.map((h) => [h.id, h]));

/** Begins the event `id` today (its story opens it). */
export function beginHappening(s, id) {
  s.happenings ??= { last: null, log: {} };
  s.happenings.log[id] = s.day;
  s.happening = { id, from: s.day, until: s.day + HAPPENING[id].days, near: s.explore?.found.at(-1)?.id ?? null, strength: 0, done: [] };
  return s.happening;
}

/** The event that may begin today (its id), or null: the one seen the longest time ago, a tie drawn with `r`. */
export function dueHappening(s, r) {
  if (!exploreOn(s.date) || !s.explore?.found.length || s.happening) return null;
  const { last = null, log = {} } = s.happenings || {};
  if (last !== null && s.day - last < PAUSE_DAYS) return null;
  const free = HAPPENINGS.filter((h) => !h.like.some((k) => s.storyLog?.[k] !== undefined && s.day - s.storyLog[k] < PAUSE_DAYS));
  if (!free.length) return null;
  const seen = (h) => log[h.id] ?? -Infinity, oldest = Math.min(...free.map(seen));
  return r.pick(free.filter((h) => seen(h) === oldest)).id;
}

/**
 * The day's comments, [{ author, trade?, fight? }], on the event that is on. Called before the day's plan, so a day planned again
 * pays nothing twice. Trades pay at once, one for each person; on the camp's last day the strength decides (`won`) and the fighters
 * are paid, then its end waits to be told (stories.js). The others are simply over on their last day.
 * diff.happeningGold: the gold paid today.
 */
export function countHappening(s, comments, diff = {}) {
  diff.happeningGold = 0;
  const h = s.happening;
  if (!h || h.won !== undefined) return;
  const { act } = HAPPENING[h.id], owns = new Set([...Object.values(s.names || {}), ...(s.nameQueue || [])].map((n) => n.author)); // a villager, or one on the way
  const pay = (author, n) => { grant(s, author, n); diff.happeningGold += n; };
  const today = new Map(); // one person is one, whatever they wrote and however often
  for (const c of comments) today.set(c.author, today.get(c.author) || !!c[act]);
  for (const [author, acts] of today) {
    if (act === 'fight') h.strength += acts ? FIGHT_STRENGTH : 1;
    if (!acts || !owns.has(author) || h.done.includes(author)) continue;
    h.done.push(author);
    if (act === 'trade') pay(author, h.id === 'passing' ? TRADE_GOLD : rng(s.seed, 'bargain', h.from, author).pick(BARGAINS));
  }
  if (s.day < h.until) return;
  if (act === 'fight') {
    h.won = h.strength >= CAMP_STRENGTH;
    if (h.won) for (const author of h.done) if (owns.has(author)) pay(author, LOOT); // (not one blocked since)
  } else endHappening(s);
}

/** The event is over: the next one waits PAUSE_DAYS. */
export function endHappening(s) {
  s.happenings ??= { last: null, log: {} };
  s.happenings.last = s.day;
  s.happening = null;
}

/** The coin card's line, or null when no comment counts any more: { id, label, act, left (days of comments), strength?, need? }. */
export function happeningCard(s) {
  const h = s.happening;
  if (!h || h.won !== undefined || s.day >= h.until) return null;
  const { label, act } = HAPPENING[h.id];
  return { id: h.id, label, act, left: h.until - s.day, ...(act === 'fight' ? { strength: h.strength, need: CAMP_STRENGTH } : {}) };
}
