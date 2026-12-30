// A saved day planned again (scripts/replan-day.js, and the test renders of the longer Short): its population, names, buildings and
// comments stay, the story, the villagers shown and the scenes are chosen again. Read only: nothing here writes a file.
import fs from 'node:fs';
import path from 'node:path';
import { migrate, STATE_DIR } from './state.js';
import { planDay, ensureWall2 } from './simulate.js';
import { tavernScene } from './tiers.js';
import { exploreCard } from './explore.js';
import { happeningCard } from './happenings.js';
import { pickVariant, sceneKey } from './scenes.js';

/** What the planning knew on the morning of a saved day: { state, diff, prev }. `keepStory`: the day's story stays, and what it left behind. */
export function morningOf(date, { keepStory = true, stateDir = STATE_DIR } = {}) {
  const hist = path.join(stateDir, 'history');
  const read = (d) => JSON.parse(fs.readFileSync(path.join(hist, `${d}.json`), 'utf8'));
  const prevDate = fs.readdirSync(hist).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f.slice(0, 10) < date).sort().pop()?.slice(0, 10);
  if (!prevDate) throw new Error(`no day saved before ${date}`);
  const { state: raw, diff } = read(date);
  const prev = migrate(read(prevDate).state);
  const s = migrate(raw);
  if (!keepStory) {
    s.storyLog = { ...(prev.storyLog || {}) };
    if (prev.storyCount) s.storyCount = { ...prev.storyCount };
    else delete s.storyCount;
    s.storyArc = prev.storyArc ?? null;
    s.lastCast = { ...(prev.lastCast || {}) };
    if (diff.exploreBefore) s.explore = structuredClone(diff.exploreBefore); // the miles as the morning had them: not spent twice
    if (diff.happeningBefore) Object.assign(s, structuredClone(diff.happeningBefore)); // (the gold of the day is paid already, and stays)
  }
  s.lastShown = { ...(prev.lastShown || {}) };
  s.lastGroup = { ...(prev.lastGroup || {}) };
  s.sceneLog = { ...(prev.sceneLog || {}) };
  if (prev.sceneCount) s.sceneCount = { ...prev.sceneCount };
  else delete s.sceneCount;
  if (!prev.sceneLog) {
    // saves from before the scene log: what the previous video showed (the old rule, see timeline.js)
    if (tavernScene(prev)) s.sceneLog.tavern = prev.day;
    const used = new Set();
    for (const f of (prev.featured || []).slice(0, tavernScene(prev) ? 2 : 3)) {
      const v = pickVariant(f.job, prev.seed, prev.day, f.id, used, { croft: !!f.with });
      if (v) used.add(v);
      s.sceneLog[sceneKey(f.job, v)] = prev.day;
    }
  }
  // the Second Wall's route round the houses (saves from before it was planned; houses in its way move)
  diff.housesMoved ??= [];
  ensureWall2(s, undefined, diff);
  return { state: s, diff, prev };
}

/** The saved day planned again: { state, diff }. `long`: as a longer Short (default: by its date). */
export function replanDay(date, { long, keepStory = true, stateDir = STATE_DIR } = {}) {
  const { state, diff, prev } = morningOf(date, { keepStory, stateDir });
  planDay(state, prev, diff, { ...(long === undefined ? {} : { long }), ...(keepStory ? { story: diff.story ?? null } : {}) });
  if (!keepStory) {
    if (diff.exploreBefore) diff.explore = exploreCard(state); // the card after the zone is paid
    if (diff.happeningBefore) diff.happening = happeningCard(state);
  }
  return { state, diff };
}
