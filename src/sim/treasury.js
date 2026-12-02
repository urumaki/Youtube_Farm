// The Kingdom's Treasury (owner 2026-12-01, the coin shop): commenters give their gold ("!give", 1 gold each, requests.js) and the
// Treasury pays for the next goal's building before the kingdom reaches it. First the Hall of Justice (the commenters had
// asked for a court for weeks), then the lowest goal not reached or paid for yet that has a building: the Dungeon, the
// Bank, the Baths... A paid goal's buildings begin like any goal's (simulate.js, tier 'funded') and its jobs can be asked
// for (requests.js availableJobs), but the goal itself is not reached: no villager's job changes (tiers.js jobFor).
// state.treasury = { goal, raised, price, givers: { author: gold } }; state.funded = [tier ids]; state.patrons =
// { building: { id (the top giver's villager), givers (how many gave), day } }.
import { TIERS, BUILDINGS, tiersReached } from './tiers.js';
import { spend } from './coins.js';

export const FIRST_PRICE = 1000;
export const PRICE_STEP = 500; // each goal paid for costs this much more than the one before
export const FIRST_GOAL = 'court';

const reached = (s, id) => tiersReached(s.subscriberCount ?? 0).some((t) => t.id === id);
const open = (s, t) => t.buildings.length > 0 && !reached(s, t.id) && !(s.funded || []).includes(t.id);

/** The goal the Treasury saves for today: a tier id, or null when every goal is reached or paid for. */
export function treasuryGoal(s) {
  const first = TIERS.find((t) => t.id === FIRST_GOAL);
  if (first && open(s, first)) return first.id;
  return TIERS.find((t) => open(s, t))?.id ?? null;
}

const priceNow = (s) => FIRST_PRICE + PRICE_STEP * (s.funded || []).length;

/** The building a goal pays for (its first one with a label), for the cards and the plaque. */
export function goalBuilding(tierId) {
  const t = TIERS.find((x) => x.id === tierId);
  return t?.buildings.find((b) => BUILDINGS[b]?.label) ?? t?.buildings[0] ?? null;
}

/**
 * The day's Treasury: a goal reached by the population (or none yet) passes to the next. Owner 2026-12-02: the gold given
 * for a goal the kingdom reached first is lost, it does not pass to the next goal.
 */
export function refreshTreasury(s) {
  s.funded ??= [];
  s.patrons ??= {};
  s.treasury ??= { goal: null, raised: 0, price: FIRST_PRICE, givers: {} };
  const goal = treasuryGoal(s);
  if (s.treasury.goal !== goal) Object.assign(s.treasury, { goal, raised: 0, givers: {} });
  s.treasury.price = priceNow(s);
  return s.treasury;
}

/** Owner 2026-12-02: a "!give" is 1 gold, whatever number was written (people start with 100: no building in a day). */
export const GIFT = 1;

/**
 * `author` gives GIFT gold. Returns the gold taken (0 when there is no goal or no gold). Reaching the price pays for the
 * goal (`diff.funded`); the next goal starts from nothing.
 */
export function donate(s, author, diff) {
  const tr = refreshTreasury(s);
  if (!tr.goal) return 0;
  const take = spend(s, author, GIFT);
  if (!take) return 0;
  tr.raised += take;
  tr.givers[author] = (tr.givers[author] || 0) + take;
  if (tr.raised >= tr.price) {
    const tier = tr.goal, building = goalBuilding(tier);
    // the patron: the one who gave most (the first to reach that sum on a tie: givers keep their order)
    const top = Object.entries(tr.givers).reduce((a, b) => (b[1] > a[1] ? b : a));
    const id = Object.keys(s.names || {}).find((k) => s.names[k].author === top[0]);
    const patron = id === undefined ? null : Number(id);
    const givers = Object.keys(tr.givers).length;
    s.funded.push(tier);
    if (building) s.patrons[building] = { id: patron, givers, day: s.day };
    diff.funded = { tier, building, givers, patron };
    Object.assign(tr, { goal: treasuryGoal(s), raised: 0, givers: {} });
    tr.price = priceNow(s);
  }
  return take;
}

/** What the day's coin card shows: the goal's building, the gold raised, the price (null with no goal). */
export function treasuryCard(s) {
  const tr = s.treasury;
  if (!tr?.goal) return null;
  const building = goalBuilding(tr.goal);
  return { goal: tr.goal, building, label: BUILDINGS[building]?.label ?? building, raised: tr.raised, price: tr.price };
}
