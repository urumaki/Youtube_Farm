# Trade levels, wave 1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `!upgrade` buys a villager's next trade level (100 x n gold); the tag shows it; guard, blacksmith, farmer, baker,
merchant and fisherman get their ten pieces in their work scenes (worn pieces in the stories too) and a purchase shot.

**Architecture:** Simulation in `src/sim/levels.js` (prices, purchase, the shot queue shared with signs). Rendering in
`src/render/scene/levels.js`: a `LADDERS` registry per job, `wearLevel(P, who, M)` for worn pieces on any rig, and
`setLevel(ws, job, level, M)` adding set pieces to a work scene. Callers pass `level` from `state.names[id].level`.

**Tech Stack:** Node 24, node:test, three 0.182 (pinned), Playwright stills.

**Spec:** `docs/superpowers/specs/2026-12-02-trade-levels-design.md`

## Global Constraints
- Price of level n: `100 * n`; `LEVEL_MAX = 10`. One level a day; never on credit; nothing past 10.
- `!upgrade` regex `/(^|\s)!\s*upgrade\b/i` only; nothing else of the comment kept; only commenters with a villager.
- Medieval, nothing magic, nobody hurt, no royal/noble insignia; the tag says `LV n`, never a rank.
- Stable world: pieces stay inside the work scene's own space; `tests/clip.test.js` passes at every level.
- Shots: at most 2 a day shared with signs (signs first); levels highest first, then oldest; dropped after 7 days.
- Worn pieces show in work scenes, away scenes (walls, sparring, river, boat) and story casts; a story's own costume wins.
- three stays at 0.182.0. Commit and push each task to `claude/gallant-fermat-pyz8n3` (pull --rebase first).

## Review Focus
- A commenter who writes `!upgrade` in two comments the same day: one level only.
- A villager who changes job keeps the level; the new job's ladder shows the same count.
- An apprentice: the ladder of the trade they wait for (`names[id].wants`), never 'apprentice'.
- A level bought for a job with no ladder yet (physician): tag only, no shot queued until the job has a ladder.
- A sign and three levels bought the same day: the next day shows the sign and the highest level only.

---

### Task 1: Simulation — price, purchase, queue
**Files:** Create `src/sim/levels.js`; modify `src/sim/requests.js` (`upgradeFromText`), `src/fetch/comments.js`
(`upgrade` field), `src/sim/simulate.js` (purchase in `assignNames`, `levelsToShow` next to `signsToShow`); test
`tests/levels.test.js`.
**Produces:** `LEVEL_MAX`, `levelPrice(n)`, `levelOf(state, id) -> 0..10`, `ladderJob(state, id) -> job` (the wanted job
for an apprentice), `HAS_LADDER: Set<job>` (filled by `src/sim/levels.js`, wave 1 jobs); `diff.levelsBought:
[{id, level}]`, `diff.levels: [{id, level, job, house}]`; `names[id].level`, `.levelDay`, `.levelShown`.
- [ ] Test: `upgradeFromText` true for `!upgrade`, `! upgrade please`, `!UPGRADE`; null for `upgrade`, `!upgrades`.
- [ ] Test: villager with 100 gold: `!upgrade` -> level 1, gold 0; second comment same day -> still 1; next day with 150
  gold -> nothing (needs 200); with 200 -> level 2, gold 0; level 10 + `!upgrade` -> nothing.
- [ ] Test: queue: day after, sign + levels 1, 3 bought by three villagers -> `diff.signs` 1, `diff.levels` [level 3 only];
  a purchase older than 7 days leaves the queue; a job outside `HAS_LADDER` never queues.
- [ ] Test: job change keeps `level`; apprentice `ladderJob` = wanted.
- [ ] Implement; run `node --test tests/levels.test.js` then `npm test`; commit.

### Task 2: Name tag
**Files:** modify `src/sim/requests.js` `tagSub(n, j)`; test in `tests/levels.test.js`.
- [ ] Test: `tagSub({ level: 4 }, 'fisherman')` ends with `· LV 4`; level 0 unchanged; title + level: `Potato Merchant · LV 2`.
- [ ] Implement, test, commit.

### Task 3: Render core
**Files:** create `src/render/scene/levels.js`; modify `src/render/scene/work.js` (`buildWorkScene({... level})` calls
`setLevel`), `main.js` (pass `level`/`who` to `workScene`, `awayScene` heroes), `wallwatch.js`, `drills.js`,
river/boat builders (call `wearLevel` on the hero rig), `src/pipeline.js`/`scripts/render.js` (`--level N` forces every
featured villager's level; `--gallery "job@N"`).
**Produces:** `LADDERS[job] = [{ name, kind: 'W'|'S', replaces?: k, build(ctx) }]` (10 entries), `wearLevel(P, who, M)`
(who `{ job, level }`), `setLevel(ws, job, level, M)`, `pieceName(job, level)`.
- [ ] Test (`tests/levels.test.js`): every wave-1 job has 10 pieces with names; `setLevel` at 10 adds meshes; a replaced
  piece is hidden; `clipCheck` passes for every wave-1 scene at levels 5, 6 and 10.
- [ ] Implement, test, commit.

### Tasks 4-9: The six ladders (guard, blacksmith, farmer, baker, merchant, fisherman)
One task per job, pieces as in the spec. For each: build the pieces, the animations marked (A), polish the job's existing
scenes (a secondary motion besides the main loop, a richer set where bare), clip test at 5/6/10 green, gallery stills at
levels 0, 3, 6, 10 checked by eye. The fisherman's boat pieces go in the boat and riverbank scenes; the baker's set pieces
in the bakehouse room; the guard's are all worn. Commit each job.

### Task 10: Worn pieces in the stories
**Files:** `src/render/scene/stories/common.js` (`castPerson(M, c, color?)` = `person` + `wearLevel`), `src/sim/stories.js`
(cast entries carry `level`), the story files creating a cast member with `person(M, JOBS[c.job]...)`.
- [ ] Test: `castPerson` of a level-3 guard has the helmet mesh; a costume applied after (plateArmor) hides it.
- [ ] Implement, `npm test`, stills of one story with a levelled guard, commit.

### Task 11: The purchase shot and its line
**Files:** create `src/render/scene/stories/level.js` (registered as `level` in `stories/index.js`); `timeline.js` (one
3.6 s shot per `diff.levels` entry after the signs); `src/audio/narration.js` (role `level`: ``A ${job} got ${piece}!``,
never the name); overlay card "LEVEL n" + piece name.
- [ ] Test: a diff with one level gets the shot and the line; `--story level` renders.
- [ ] Implement, stills, commit.

### Task 12: Docs and the owner's stills
- [ ] `docs/FEATURES.md` section "Trade levels"; CLAUDE.md commands (`--level`, gallery `job@N`); description line in
  `COINS_LINE` mentions `!upgrade`; coin card adds `!upgrade`.
- [ ] Stills: every wave-1 job at levels 0, 3, 6, 10 in `output/levels-wave1/`, sent to the owner. Commit and push.
