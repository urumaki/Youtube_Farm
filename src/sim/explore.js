// The Explorers' miles (owner 2026-12-19). Design: docs/superpowers/specs/2026-12-19-exploration-map-design.md.
// Every commenter walks 1 mile a day for the kingdom, 3 when their villager is an Explorer; 100 miles discover a zone. Of a comment
// only that its author wrote and the direction asked ("!north") are used; no text is kept (PRIVACY.md).
export const EXPLORE_FROM = '2027-01-02';
export const MILES_PER_ZONE = 100;
export const EXPLORER_MILES = 3;
export const DIRECTIONS = ['north', 'east', 'south', 'west'];

/** The zones, in the order they are found in their direction (the third of each: owner 2026-12-19, "rovine, villaggi"); a new one goes at the end. `line` opens the video (title and voice). */
export const ZONES = [
  { id: 'watchtower', dir: 'north', name: 'The Old Watchtower', line: 'Who built this tower?' },
  { id: 'snowpass', dir: 'north', name: 'The Snow Pass', line: 'Is there a way through?' },
  { id: 'greatforest', dir: 'east', name: 'The Great Forest', line: 'How old is this tree?' },
  { id: 'nomads', dir: 'east', name: 'The Nomad Camp', line: 'Who lives out here?' },
  { id: 'lake', dir: 'south', name: 'The Silver Lake', line: 'Whose boat is this?' },
  { id: 'fishers', dir: 'south', name: 'The Fishing Village', line: 'We are not alone!' },
  { id: 'stones', dir: 'west', name: 'The Standing Stones', line: 'Who put these stones here?' },
  { id: 'abbey', dir: 'west', name: 'The Broken Abbey', line: 'What happened to this abbey?' },
  { id: 'hillvillage', dir: 'north', name: 'The Hill Village', line: 'There are people up here!' },
  { id: 'lostcity', dir: 'east', name: 'The Lost City', line: 'Who lived here?' },
  { id: 'millvillage', dir: 'south', name: 'The Mill Village', line: 'Whose windmills are these?' },
  { id: 'fallenfort', dir: 'west', name: 'The Fallen Fort', line: 'Who lost this battle?' },
];

/** The other kingdoms of the island (owner 2026-12-22, docs/superpowers/specs/2026-12-22-island-design.md): places the merchants and the ships already came from (PLACES in stories.js). */
export const LANDS = [
  { id: 'marches', name: 'The Northern Marches' }, { id: 'ravenscar', name: 'Ravenscar' }, { id: 'dunmoor', name: 'Dunmoor' },
  { id: 'ambervale', name: 'The Amber Vale' }, { id: 'saltcoast', name: 'The Salt Coast' },
];

/** The first map is whole and nobody has seen the larger one yet: the island is due, on the first free day. */
export const islandDue = (e) => !!e && e.found.length > 0 && openDirections(e.found).length === 0 && e.island === undefined;

/** EXPLORE=1 or EXPLORE=0 in the environment turns it on or off for a test render. */
export function exploreOn(date, env = globalThis.process?.env?.EXPLORE) {
  if (env === '1') return true;
  if (env === '0') return false;
  return String(date) >= EXPLORE_FROM;
}

/** An older save has no miles yet: they start from its day. */
export function withExplore(s) {
  s.explore ??= { miles: 0, since: s.day, votes: {}, found: [] };
  return s;
}

/** The directions that still have a zone to find, in DIRECTIONS order. */
export function openDirections(found) {
  const got = new Set(found.map((f) => f.id));
  return DIRECTIONS.filter((d) => ZONES.some((z) => z.dir === d && !got.has(z.id)));
}

/**
 * The day's walkers, in time order: [{ author, explorer, heading? }]. One person is one walker for the day however many
 * comments (the best of their jobs, the last direction asked). The direction counts only while a zone is left there.
 */
export function countMiles(s, walkers) {
  const e = s.explore;
  if (openDirections(e.found).length === 0) return;
  const open = new Set(openDirections(e.found)), day = new Map();
  for (const w of walkers) {
    const w0 = day.get(w.author);
    day.set(w.author, { explorer: !!(w0?.explorer || w.explorer) });
    if (w.heading && open.has(w.heading)) e.votes[w.author] = w.heading;
  }
  for (const w of day.values()) e.miles += w.explorer ? EXPLORER_MILES : 1;
}

/** The coin card's numbers, or null when there is nothing left to find. */
export function exploreCard(s) {
  const e = s.explore;
  if (!e || openDirections(e.found).length === 0) return null;
  return { miles: e.miles, price: MILES_PER_ZONE };
}

/**
 * A due discovery: null under MILES_PER_ZONE; else takes 100 miles off, adds the zone to `found`, empties the votes and sets `since`.
 * The direction with the most votes among the open ones (a tie or no votes: `r.pick`), then its first zone not found.
 * Returns { zone, dir, name, before: ids found earlier, in order, left: the directions open afterwards }.
 */
export function discover(s, r) {
  const e = s.explore;
  if (!e || e.miles < MILES_PER_ZONE) return null;
  const open = openDirections(e.found);
  if (!open.length) return null;
  const tally = {};
  for (const d of Object.values(e.votes)) if (open.includes(d)) tally[d] = (tally[d] || 0) + 1;
  const best = Math.max(0, ...Object.values(tally));
  const dir = r.pick(best ? open.filter((d) => tally[d] === best) : open);
  const got = new Set(e.found.map((f) => f.id)), zone = ZONES.find((z) => z.dir === dir && !got.has(z.id));
  const before = e.found.map((f) => f.id);
  e.found.push({ id: zone.id, day: s.day });
  e.miles -= MILES_PER_ZONE;
  e.votes = {};
  e.since = s.day;
  return { zone: zone.id, dir, name: zone.name, before, left: openDirections(e.found) };
}
