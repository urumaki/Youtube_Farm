// The people of the day (owner 2026-12-29, the longer Short, docs/superpowers/specs/2026-12-29-long-shorts-design.md): whoever chose
// a trade, arrived or wrote they could not see themselves is in that day's video. The first eight have a scene each, the others
// stand together in one last scene, the group. Nothing is written in the state here but by `markCast`.
import { LONG } from './long.js';
import { timelapseDay } from './featured.js';
import { freeVariants, sceneLook } from './scenes.js';

const LATE = '~'; // no comment of today (a promotion): after those who wrote

/**
 * Everybody of the day and whoever is still owed a scene, in the order they are shown: [{ id, name, job, scene, rank, at, today,
 * owed }]. `scene`: the trade they are shown at (an apprentice's: the one they wait for). `owed`: nothing happened to them today, they
 * only have a scene if there is a place. `rank`: 0 a shot the owner set, or the villager the day's problem speaks of; 1 they
 * complained (or waited yesterday, with no place at all); 2 chose a trade; 3 arrived; 4 changed name, or a complaint past the
 * fourth; 5 only in the group in the last days; 6 a scene of their own in the last days, whatever they wrote today.
 */
export function peopleOfDay(state, diff) {
  const day = state.day, out = new Map();
  // the time-lapse shows nobody: its people are the next day's
  const fresh = (d) => d === day || (d === day - 1 && timelapseDay(d));
  const own = new Set([...(diff.signs || []), ...(diff.levels || [])].map((p) => p.id)); // the sign's or the level's shot is their scene
  const cast = new Set((diff.story?.cast || []).map((c) => c?.id));
  const away = diff.story?.id === 'crusade' && diff.story.step === 'quest' ? cast : new Set(); // seen under the ruins: not at home in the same video
  const add = (id, rank, at, owed = false) => {
    const n = state.names?.[id], job = state.villagers?.[id]?.job ?? n?.job;
    if (!n || !job || !(id < state.subscriberCount) || own.has(id) || away.has(id) || (owed && cast.has(id))) return;
    const p = out.get(id);
    if (p && p.rank <= rank) { p.owed &&= owed; return; }
    out.set(id, { id, name: n.name, job, scene: job === 'apprentice' && n.wants ? n.wants : job, rank, at: at ?? LATE, today: fresh(n.day), owed: owed && (p?.owed ?? true) });
  };
  const list = (key) => diff[key] || [];
  for (const r of list('requests')) add(r.id, 2, r.at);
  for (const r of list('promoted')) add(r.id, 2);
  for (const r of list('named')) add(r.id, 3, r.at);
  for (const r of list('renamed')) add(r.id, 4, r.at);
  if (diff.problem?.id !== undefined) add(diff.problem.id, 0);
  const complaintAt = new Map(list('complaints').map((c) => [c.id, c.at]));
  for (const [key, n] of Object.entries(state.names || {})) {
    const id = Number(key), last = state.lastShown?.[id] < day ? state.lastShown[id] : undefined, since = (d) => !(last >= d);
    if (n.showDay !== undefined && day >= n.showDay && since(n.showDay)) add(id, 0);
    if (n.waitDay !== undefined && n.waitDay < day && day - n.waitDay <= LONG.promised && since(n.waitDay)) add(id, 1, '');
    // the oldest complaint first: whoever was only in the group comes first the next day
    if (n.complainDay !== undefined && day - n.complainDay <= LONG.promised && since(n.complainDay)) add(id, 1, `${String(n.complainDay).padStart(6, '0')} ${complaintAt.get(id) ?? ''}`, !fresh(n.complainDay));
    if (n.requestDay !== undefined && n.requestDay < day && fresh(n.requestDay)) add(id, 2, '');
    if (n.promotedDay < day && fresh(n.promotedDay)) add(id, 2, '');
    if (n.day !== undefined && n.day < day && fresh(n.day)) add(id, 3, '');
    if (n.renamedDay < day && fresh(n.renamedDay)) add(id, 4, '');
    const g = state.lastGroup?.[id];
    if (g !== undefined && g < day && day - g <= LONG.owed && since(g)) add(id, 5, String(g).padStart(6, '0'), true);
  }
  const waiting = (p) => state.names[p.id].waitDay !== undefined && p.at === '';
  const sort = (l) => l.sort((a, b) => a.rank - b.rank || (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id - b.id));
  for (const p of out.values()) {
    const last = state.lastShown?.[p.id];
    if (p.rank && last < day && day - last <= LONG.promised) p.rank = 6;
  }
  sort([...out.values()]).filter((p) => p.rank === 1 && !waiting(p)).slice(LONG.complaints).forEach((p) => { p.rank = p.owed ? 5 : 4; });
  return sort([...out.values()]);
}

// two scenes of one trade never follow one another when others can go between; `list` keeps its order otherwise
function apart(list) {
  const left = [...list], out = [];
  while (left.length) {
    const prev = out.at(-1)?.scene, many = {};
    for (const s of left) many[s.scene] = (many[s.scene] || 0) + 1;
    const most = Object.keys(many).find((k) => many[k] > left.length - many[k] && k !== prev); // no room to wait for this one
    let i = left.findIndex((s) => (most ? s.scene === most : s.scene !== prev));
    if (i < 0) i = 0;
    out.push(...left.splice(i, 1));
  }
  return out;
}

/**
 * Who has a scene, who is in the group, who waits for tomorrow: { scenes: [{ id, name, job, today, with, pair, variant, part: 'day' }],
 * group: [{ id, name, job }], wait: [id] }. `pair: 'mate'`: two of one trade at work together. `slots`: how many scenes at most.
 */
export function castDay(state, diff, { slots = LONG.scenes } = {}) {
  const people = peopleOfDay(state, diff), used = new Set(), scenes = [];
  const twin = (p) => people.some((q) => q !== p && !q.owed && q.scene === p.scene && q.job === p.job);
  const open = (p, recent = false) => {
    const find = (mate) => freeVariants(state, p.scene, p.id, { used, mate, recent })[0];
    let variant = p.rank && twin(p) ? find(true) : undefined; // a scene with room for the other one of the trade
    const mate = variant !== undefined;
    if (!mate) variant = find(false);
    if (variant === undefined) return false;
    used.add(sceneLook(p.scene, variant));
    scenes.push({ p, scene: p.scene, variant, mate, other: null });
    return true;
  };
  let left = [];
  for (const p of people) {
    const host = !p.owed && p.rank && scenes.find((s) => s.mate && !s.other && s.scene === p.scene && s.p.job === p.job);
    if (host) host.other = p;
    else if (!(scenes.length < slots && open(p)) && !p.owed) left.push(p);
  }
  // a group is two people at least: one alone has a scene, even one seen lately; with no place left, the last scene joins them
  if (left.length === 1) {
    const owed = scenes.findLastIndex((s) => s.p.owed);
    if (scenes.length >= slots && owed >= 0) scenes.splice(owed, 1);
    if (scenes.length < slots && open(left[0], true)) left = [];
    else {
      const i = scenes.findLastIndex((s) => s.p.rank > 1);
      if (i >= 0) left = [...[scenes[i].p, scenes[i].other].filter(Boolean), ...left], scenes.splice(i, 1);
    }
  }
  // in the group: those who complained in front, then as they came; past the 24 the newest wait
  const complained = (p) => (diff.complaints || []).some((c) => c.id === p.id);
  const group = [...left.filter(complained), ...left.filter((p) => !complained(p))];
  const wait = [];
  while (group.length > LONG.groupMax) {
    const i = Math.max(group.findLastIndex((p) => p.rank === 3), -1);
    wait.unshift(...group.splice(i < 0 ? group.length - 1 : i, 1));
  }
  const entry = (p) => ({ id: p.id, name: p.name, job: p.job, today: p.today });
  const first = scenes.filter((s) => !s.p.rank), rest = apart(scenes.filter((s) => s.p.rank));
  return {
    scenes: [...first, ...rest].map((s) => ({ ...entry(s.p), with: s.other ? entry(s.other) : null, pair: s.other ? 'mate' : null, variant: s.variant, part: 'day' })),
    group: group.map(({ id, name, job }) => ({ id, name, job })),
    wait: wait.map((p) => p.id),
  };
}

/** Remembers who was only in the group (`state.lastGroup`) and who had no place at all (`names[id].waitDay`), for the next days. */
export function markCast(state, { group, wait }) {
  state.lastGroup = Object.fromEntries(Object.entries(state.lastGroup || {}).filter(([, d]) => d < state.day && state.day - d <= LONG.owed));
  for (const p of group) state.lastGroup[p.id] = state.day;
  for (const id of wait) state.names[id].waitDay = state.day;
}
