// Owner 2026-11-25: gold coins, so commenters come back. Every commenter with a villager starts with 100 gold; each later
// video they comment on gives COIN_PER_VIDEO (once per video, however many comments; +1 until 2026-12-01, +5 on 2026-12-01, then +10).
// Owner 2026-12-01: the gold is spent in the coin shop: "!give N" to the Treasury (treasury.js), "!buy sign" (simulate.js). Kept by author in `state.coins`:
// { <author channel id>: { gold, videos: [the video ids already counted, the latest KEEP] } }. Only the author id and the
// video id of a comment are used, never its text. Backfilled from day 1 by scripts/backfill-coins.js.

export const START_GOLD = 100;
export const COIN_PER_VIDEO = 10; // owner 2026-12-02 (was 5 from 2026-12-01, 1 before): level 10 of a trade (5,500 gold) after ~1.5 years
export const SIGN_PRICE = 60; // a sign with the name at the gate (owner 2026-12-01)
export const VIDEO_RE = /^[A-Za-z0-9_-]{11}$/;
const KEEP = 40;

/** The gold of a commenter (START_GOLD for one the coins have not met yet). */
export const goldOf = (s, author) => s.coins?.[author]?.gold ?? START_GOLD;

/**
 * A comment by `author` on `video`. `first`: the comment that gave them their name (it counts the video, no coin).
 * Returns true when it paid a coin: a video they had not commented on before.
 */
export function payComment(s, author, video, { first = false } = {}) {
  s.coins ??= {};
  const w = (s.coins[author] ??= { gold: START_GOLD, videos: [] });
  if (typeof video !== 'string' || !VIDEO_RE.test(video) || w.videos.includes(video)) return false;
  w.videos.push(video);
  if (w.videos.length > KEEP) w.videos.splice(0, w.videos.length - KEEP);
  if (first) return false;
  w.gold += COIN_PER_VIDEO;
  return true;
}

/**
 * The end card (owner 2026-12-18: gold in place of the newest villagers, first those who commented since the last video): the
 * villagers who commented today (`names[id].seenDay`), the richest first, at most `max`; room left goes to those who wrote last.
 * { rows: [{ id, name, gold }], more } (more: today's commenters with no room)
 */
export function goldBoard(state, max = 18) {
  const count = state.villagers?.length ?? Infinity;
  const all = Object.entries(state.names || {}).filter(([id, n]) => Number(id) < count && n.author && n.seenDay !== undefined)
    .map(([id, n]) => ({ id: Number(id), name: n.name, gold: goldOf(state, n.author), seen: n.seenDay }))
    .sort((a, b) => b.seen - a.seen || b.gold - a.gold || a.id - b.id);
  return { rows: all.slice(0, max).map(({ id, name, gold }) => ({ id, name, gold })), more: Math.max(0, all.filter((p) => p.seen === state.day).length - max) };
}

/** Gives `n` gold to `author` (owner 2026-12-14: the King's pardon, 100 gold each). */
export function grant(s, author, n) {
  s.coins ??= {};
  const w = (s.coins[author] ??= { gold: START_GOLD, videos: [] });
  w.gold += Math.max(0, Math.floor(n) || 0);
  return w.gold;
}

/** Takes up to `n` gold from `author` (all they have when they have less); returns the gold taken. Never below 0. */
export function spend(s, author, n) {
  s.coins ??= {};
  const w = (s.coins[author] ??= { gold: START_GOLD, videos: [] });
  const take = Math.max(0, Math.min(Math.floor(n) || 0, w.gold));
  w.gold -= take;
  return take;
}
