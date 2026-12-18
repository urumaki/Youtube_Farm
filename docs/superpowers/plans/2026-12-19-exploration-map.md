# Map, Fog and Explorer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The commenters' miles send the Explorers out; every 100 miles a zone is discovered, handed to the King as a parchment that becomes the map.

**Architecture:** `src/sim/explore.js` owns the zones, the miles and the directions (pure, no rendering). `pickStory` turns a due discovery
into a story `explore`, shown in two shots: the zone's set, then the throne room with the zoom into the map. The map is drawn on a canvas used
as the parchment's texture, so the zoom and the map are one shot with no cut.

**Tech Stack:** Node 24, node:test, three 0.182.0 (pinned), Playwright for the renders.

**Spec:** `docs/superpowers/specs/2026-12-19-exploration-map-design.md`

## Global Constraints

- Nothing shows before `2027-01-02`: no miles, no directions, no Explorer job, no line on the coin card.
- 100 miles a zone; 1 mile a commenter, 3 when their villager is an Explorer; no guaranteed discovery.
- The map is in the video only on a discovery day. The video's length does not change.
- Of a comment only two things are used: that its author commented, and the direction. No text is stored (`PRIVACY.md`).
- Deterministic: `rng(seed, ...)`, never `Math.random()`.
- Medieval only, no magic, no spyglass. Nobody named is lost, hurt or a villain. Names are never read aloud.
- No existing villager changes job: the Explorer is `requestOnly`, in no tier's pool.
- Check with stills; a full video only when the owner asks. `npm test` green before each commit; commit and push each task.

## Review Focus

1. One person comments on two videos, or twice: 1 mile, not 2 (Task 1).
2. "Let's go north!", "!northern", "!North !south" in one comment: no vote, no vote, south (Task 1).
3. A discovery due on a calendar or time-lapse day: it waits, the miles are kept, one zone only on the free day (Task 2).
4. A discovery day planned again (`scripts/replan-day.js`) or rendered again: the same zone, the miles not spent twice (Task 2).
5. No Explorer in the kingdom, or fewer than four: nameless explorers fill the places, nothing crashes (Tasks 2 and 5).

## Files

| File | Responsibility |
|---|---|
| `src/sim/explore.js` (new) | zones, miles, directions, discovery, the card's numbers |
| `src/render/scene/mapArt.js` (new) | the parchment map on a canvas: places, fog, drawing |
| `src/render/scene/stories/explore.js` (new) | the two shots: cast at the zone; throne room, zoom and map |
| `src/render/scene/stories/zones.js` (new) | the eight sets, one function each |
| `tests/explore.test.js` (new) | all tests of this plan unless a step names another file |

---

### Task 1: Miles, directions and the card

**Files:** Create `src/sim/explore.js`, `tests/explore.test.js`. Modify `src/sim/requests.js`, `src/fetch/comments.js`, `src/sim/simulate.js`
(`withNameFields`, `assignNames`, `advance`), `src/pipeline.js` (`fakeCommenter`), `src/render/scene/overlay.js`, `PRIVACY.md`.

**Interfaces — Produces:**
- `EXPLORE_FROM = '2027-01-02'`, `MILES_PER_ZONE = 100`, `EXPLORER_MILES = 3`, `DIRECTIONS = ['north','east','south','west']`
- `ZONES`: array of `{ id, dir, name, line }` in the spec's table order; ids `watchtower, snowpass, greatforest, nomads, lake, fishers, stones, abbey`.
  `line` is the table's opening line, `name` its zone name.
- `exploreOn(date, env = process.env): boolean` (`EXPLORE=1|0` forces it, for test renders, as `PROBLEM` does)
- `state.explore = { miles: 0, since: <day of the last discovery or the start>, votes: { [author]: dir }, found: [{ id, day }] }`
- `openDirections(found): string[]` in `DIRECTIONS` order
- `countMiles(state, walkers)`, `walkers: [{ author, explorer, heading? }]` in time order; changes `state.explore`
- `exploreCard(state): { miles, price } | null`, saved as `diff.explore`
- `headingFromText(text): 'north'|'east'|'south'|'west'|null` in `requests.js`; commenter field `heading`

- [ ] **Step 1: Failing tests**

```js
test('a person is one mile, an Explorer three, however many comments', () => {
  const s = { day: 80, date: '2027-01-05', explore: fresh() };
  countMiles(s, [{ author: 'a' }, { author: 'a' }, { author: 'b', explorer: true }]);
  assert.equal(s.explore.miles, 4);
});
test('the direction: only with the mark, the last one counts', () => {
  for (const [t, d] of [['!north', 'north'], ['go ! West please', 'west'], ['!North !south', 'south'], ["Let's go north!", null], ['!northern', null], ['north', null]])
    assert.equal(headingFromText(t), d, t);
  const s = { day: 80, date: '2027-01-05', explore: fresh() };
  countMiles(s, [{ author: 'a', heading: 'north' }, { author: 'a', heading: 'east' }, { author: 'b' }]);
  assert.deepEqual(s.explore.votes, { a: 'east' });
});
test('a direction with no zone left takes no vote; all found: no miles, no card', () => {
  const north = ZONES.filter((z) => z.dir === 'north').map((z) => ({ id: z.id, day: 70 }));
  assert.deepEqual(openDirections(north), ['east', 'south', 'west']);
  const s = { day: 80, date: '2027-01-05', explore: { ...fresh(), found: north } };
  countMiles(s, [{ author: 'a', heading: 'north' }]);
  assert.deepEqual(s.explore.votes, {});
  s.explore.found = ZONES.map((z) => ({ id: z.id, day: 70 })); s.explore.miles = 0;
  countMiles(s, [{ author: 'a' }]);
  assert.equal(s.explore.miles, 0);
  assert.equal(exploreCard(s), null);
});
test('through advance: nothing before 2027-01-02; a blocked author walks nothing', () => {
  assert.equal(step('2027-01-01', ['a', 'b']).diff.explore, null);
  assert.deepEqual(step('2027-01-02', ['a', 'b', 'bad'], { blocked: { authors: ['bad'] } }).diff.explore, { miles: 2, price: 100 });
});
```
`fresh()` returns an empty `explore` with `since: 70`; `step(date, authors, { blocked })` calls `advance` once on the saved day `2026-12-18`.

- [ ] **Step 2:** `node --test tests/explore.test.js` — FAIL, `explore.js` not found.
- [ ] **Step 3: Implement.** `headingFromText` takes the last match of `/!\s*(north|east|south|west)(?![\p{L}\p{N}])/giu` on `plainText`. In
  `assignNames` collect one walker for each commenter past the blocked check; `explorer` reads `jobBefore`, so a job asked for today counts from tomorrow.
  `withNameFields` gives older saves an empty `explore` with `since: s.day`. On the card, after the Treasury's line:
  `Explorers: <b>63/100 miles</b> · every comment is 1 mile`, only with `diff.explore`. `fakeCommenter` passes `heading` on.
  `PRIVACY.md`: the direction voted is kept with the channel id until the next discovery.
- [ ] **Step 4:** `npm test` — all pass.
- [ ] **Step 5:** Still of the card with `EXPLORE=1 npm run render -- --real --subs 3260 --stills 23`: one line each, nothing over the tags. Commit and push.

### Task 2: A discovery is the day's story

**Files:** Modify `src/sim/explore.js`, `src/sim/stories.js` (`STORIES`, `BUILD`, `pickStory`, `storyFor`), `src/sim/problem.js`, `src/sim/simulate.js`,
`scripts/replan-day.js`, `src/publish/index.js`, `src/audio/narration.js`, `src/audio/lines.js`, `src/audio/sfx.js`, `src/render/scene/timeline.js`, `src/pipeline.js`.

**Interfaces**
- Consumes: Task 1.
- Produces: `discover(state, r): { zone, dir, name, before: string[], left: string[] } | null` — null under 100 miles; otherwise takes 100 miles off, adds the
  zone to `found`, empties `votes`, sets `since`. `before`: ids found earlier, in order; `left`: directions open afterwards.
- `diff.story = { id: 'explore', zone, dir, name, before, left, explorers: [{ id, name, job }] (0 to 4), cast }`
- Timeline targets `explore` (`seconds: 6`) and, right after it, `explore_map` (`story.step = 'map'`, `seconds: 7`, `cut: true`), added as `pardon_gold` is.
- `diff.exploreBefore`: copy of `state.explore` after the miles, before the plan.
- Test flags: `--story explore:<zone id>`, `--found N` (the first N other zones of `ZONES` already on the map).

- [ ] **Step 1: Failing tests**, on a small kingdom as in the pardon's test (`tests/sim.test.js`) with `explore.miles` set:
  - 99 miles: `pickStory` never gives `explore` in 40 days; 100: gives it, miles 0; 130: miles 30.
  - votes `{ a: 'west', b: 'west', c: 'north' }`: `zone === 'stones'`; with `stones` found: `'abbey'`; a tie or no votes: an open direction, the same on two runs.
  - on `12-24`, with a Noble due, and with a step of a story due: not `explore`, miles unchanged; the next free day: `explore`, one zone.
  - a rebel waiting and 100 miles: `explore`. Through `planDay` on a time-lapse day: no story, miles unchanged.
  - Explorers: those with `seenDay >= since` first, then by `lastCast`; at most 4; none named: `explorers` is `[]`.
  - `setProblem`: the line is the zone's `line`, `opening` is `'story'`; `STORY_PROBLEMS.explore({})` returns `'What is out there?'`.
  - `makePlan`: `explore_map` follows `explore`; with the shots timed, the last one before the wide shot ends at `UPDATE_END`, as on any day.
  - the script for every zone: no villager's name; the line over the map names no direction that is not in `left`.
  - planning the day twice from `diff.exploreBefore`: same zone, same miles.
- [ ] **Step 2:** Run them — FAIL.
- [ ] **Step 3: Implement.** `STORIES.explore = { manual: true, minPop: 1 }`. In `pickStory` after the decrees read once, before the rebel, only with `!id`. Direction:
  most votes among the open ones, ties and no votes with `r.pick`; then the first zone of that direction not found. `replan-day.js` restores
  `s.explore` from `diff.exploreBefore` when there is one. Narration: the zone's find over the first shot, `A new piece of the map! Where should they go next?` over
  the second, `The whole map is ours!` when `left` is empty. Sounds: `ev_explore` (wind, steps), `ev_explore_map` (fanfare, cheer). Title without a problem
  line: `The Explorers found ${name}`.
- [ ] **Step 4:** Month test: from the saved `2026-12-18`, 40 days from `2027-01-02`, 24 known commenters a day. Expect 7 or 8 zones found (there are 8), all different, each on a day
  without another story, none on a time-lapse day. `npm test` — all pass.
- [ ] **Step 5:** Commit and push. (No scene yet: `buildStory` returns null for it. Tasks 4 and 5 must land before 2027-01-06.)

### Task 3: The Explorer

**Files:** Modify `src/sim/tiers.js`, `src/sim/requests.js`, `src/sim/simulate.js`, `src/sim/scenes.js`, `src/sim/events.js`, `src/render/scene/outfits.js`,
`src/render/scene/work.js`, `src/audio/lines.js`. Follow every place `mercenary` is named in `src/`.

**Interfaces — Produces:** `JOBS.explorer = { label: 'Explorer', color: '#5b6b3a', requestOnly: true }`; `VARIANTS.explorer = ['chart', 'mule', 'lookout']`.

- [ ] **Step 1: Failing tests:** `wantsFromText` gives `['explorer']` for "can I be an explorer", "pathfinder", "trailblazer", "adventurer please", "I want to be a
  cartographer", "map maker", "mapmaker", "esploratore", "cartografo"; `['guard']` for "make me a scout"; nothing for "explore the map". Through `advance`: asked on 2027-01-01 no job
  changes, on 2027-01-02 the job is `explorer`. `jobFor` gives `explorer` to none of the first 12,000 villagers.
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3: Implement.** In `assignNames` drop `'explorer'` from `said` while `!exploreOn(s.date)`. Looks: hooded travel cloak, satchel, staff. Scenes: `chart` draws at a
  table, `mule` ties a pack on a mule, `lookout` on a rise with a hand over the eyes.
- [ ] **Step 4:** `npm test`, with `tests/clip.test.js` green for the three scenes.
- [ ] **Step 5:** Stills `--gallery "explorer:chart,explorer:mule,explorer:lookout"`; look at them, send them to the owner. Commit and push.

### Task 4: The throne room, the zoom and the map

**Files:** Create `src/render/scene/mapArt.js`, `src/render/scene/stories/explore.js`. Modify `src/render/scene/stories/index.js`.

**Interfaces**
- Consumes: `diff.story` of Task 2; `throneHall` (`throne.js`), `king`, `bannerGuard` (`royal.js`), `castPerson`, `castTag` (`common.js`).
- Produces: `ZONE_SPOTS: { [zone id]: [x, y] }` in shares of the map (y down, north up, the kingdom at `[0.5, 0.46]`);
  `fogAt(x, y, { before, zone, reveal }): 0..1`; `drawMap(ctx, { w, h, seed, wall, river, before, zone, name, reveal, left })`;
  `buildExplore(args)` — `story.step === 'map'` the hall, else the zone's set.

- [ ] **Step 1: Failing tests:** every zone has a spot; all x in 0.14-0.86, y in 0.16-0.74, at least 0.15 apart and from the kingdom; north ones above it, south below, west left, east right.
  `fogAt`: 0 at the kingdom and at a zone in `before`; 1 at an unknown zone; at `zone` 1 with `reveal` 0 and 0 with `reveal` 1.
  `buildExplore` with 0, 1 and 4 explorers returns a scene whose `update` runs from start to end without an error.
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3: Implement the hall** (shares of 7 s): 0-0.2 the Explorer kneels and holds out the rolled parchment; 0.2-0.4 the King takes and opens it; 0.4-0.55 the camera, over his
  shoulder, goes into the sheet until it fills the frame; 0.55-0.8 `reveal` 0 to 1; 0.8-1 still. The sheet is one 9:16 plane with a 1080x1920 canvas texture on a
  `MeshBasicMaterial`, its brightness blended from the hall's light to full during the zoom. Tags and banner hide from 0.4. With no named Explorer a nameless one kneels.
- [ ] **Step 4: Implement the map.** Ivory parchment, brown ink; kingdom from `state.wall2.pts` and `w.riverPts`; an ink drawing for each zone; names at least 44 px; fog as soft grey clouds, its
  edge burning amber at the new zone. Caption `Where next? !north !east ...` from `left`, at least 52 px, inside the overlay's safe area; none when `left` is empty.
- [ ] **Step 5:** `npm test`, then stills of `explore_map` with `--found 0`, `3` and `7`, and ten frames across the zoom, one every 0.1 s: no jump in size, place or light. Read the map at 360 px
  wide. Send the owner the map stills. Commit and push.

### Task 5: The first zone of each direction

**Files:** Create `src/render/scene/stories/zones.js`. Modify `src/render/scene/stories/explore.js`, `src/render/scene/stories/crusade.js` (export `country`).

**Interfaces — Produces:** `ZONE_SETS: { [zone id]: (args) => { group, ground(x, z), walk: [[x, z], [x, z]], landmark: Vector3, cam(u), phase, update?(t, u) } }`. `explore.js` places the
cast on `walk`: up to four explorers come in, stop, and one points at the landmark.

- [ ] **Step 1: Failing test:** for `watchtower`, `greatforest`, `lake`, `stones`: the set exists, its walk is above `ground` level, no walker ends inside another or in the landmark, the camera stays over the ground.
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3: Implement the four sets** as the spec's table describes them, on `country`'s land, clear of the Crusade's own pieces.
- [ ] **Step 4:** `npm test`, then for each zone `--story explore:<id> --stills 0.5,2,4,5.5`, once with named Explorers and once with none. The landmark is readable behind the problem's line at 0.5 s.
- [ ] **Step 5:** Send the owner one still a zone. `docs/FEATURES.md`: the whole feature, owner's decisions and test commands. Commit and push. Due before 2027-01-06.

### Task 6: The second zones

**Files:** Modify `src/render/scene/stories/zones.js`.

- [ ] **Step 1:** Extend Task 5's test to every id in `ZONES`: `assert.deepEqual(Object.keys(ZONE_SETS).sort(), ZONES.map((z) => z.id).sort())`. Run — FAIL.
- [ ] **Step 2: Implement** `snowpass` (snow on the ground whatever the season), `nomads` (round tents, horses, smoke, three nomads waving, nameless), `fishers` (huts, nets, two villagers waving,
  nameless) and `abbey`.
- [ ] **Step 3:** `npm test`; the same stills and the same check as Task 5; send them to the owner. Commit and push. Due before 2027-01-10.

### Task 7: The first real day

- [ ] **Step 1:** `EXPLORE=1 npm run daily -- --dry-run --subs 3260` on the latest saved day: miles counted from the real comments, nothing saved (`git status` clean).
- [ ] **Step 2:** Ask the owner whether to render a full test video of a discovery (about 30-60 minutes on their PC).
