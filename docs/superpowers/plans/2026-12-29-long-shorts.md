# Longer Daily Short Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The daily Short lasts 1:00 to 1:30, timed by a voice that never speeds up, and shows everybody who chose a trade, arrived or complained that day.

**Architecture:** A day saved with `diff.long` takes a second path; without it nothing changes. The simulation picks everybody to show and keeps the plan under 85 s; the scene page is set up once to learn the order of the shots, the script gives each shot its lines, the spoken lengths give each shot its times, and the page is set up again with them. On GitHub the frames are made by six jobs at once.

**Tech Stack:** Node 24, three 0.182.0, Playwright, ffmpeg, node:test, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-29-long-shorts-design.md` (approved 2026-12-29). Read it before any task.

## Global Constraints

- Local commits only, on `claude/crusade-scene-rework-70c07b`. Nothing goes to `claude/gallant-fermat-pyz8n3` before the owner has seen the videos and said yes.
- Days without `diff.long` render, sound and read exactly as today: the existing tests and `tests/fixtures/narration-before.json` stay untouched and green.
- Voice tempo 1.085 for every line. Shot = 0.2 s before its first word, 0.5 s after its last. Shortest: person 4 s, building, sign or level 3.5 s, group 6 s.
- Hard limit 90 s; the plan aims at 85 s at most; aim at 60 s at least.
- 8 scenes at most for the people of the day, 4 at most for complaints, 24 people at most in the group, each name readable 1.5 s.
- Names are never read aloud. Comment text is never stored. No key in the frame jobs. three stays at 0.182.0. No `Math.random()` in `src/sim/`.
- Nobody passes through anybody or anything.
- Longer events are not in this plan: they come last, with a design of their own (owner). An event's length must come from its shots and lines, never from a fixed second of the video.
- New owner decisions go in `docs/FEATURES.md`.

## Review Focus

1. A day with no people, no event and no building: the video still lasts 55 s or more with older villagers, and nothing crashes (Task 3).
2. One line's voice comes out much longer than estimated: the shots move, the video stays under 90 s, no person is dropped (Task 5).
3. A scene the page cannot build (`if (!st) continue` in `main.js`): its shot and its lines go together, and the later lines stay over their own shots (Task 6).
4. A villager who left the kingdom the same day they commented (`id >= subscriberCount`): in no scene and not in the group (Task 2).
5. The same day run twice (GitHub re-run, `--force`): same people, same scenes, same order, no second upload (Tasks 3 and 9).

## Files

| File | Responsibility |
|---|---|
| `src/sim/long.js` (new) | The switch, the numbers above, estimated length of a day |
| `src/sim/dayPeople.js` (new) | Who is shown: scenes, shared scenes, group, fillers |
| `src/sim/replan.js` (new) | A saved day planned again, read only (moved from `scripts/replan-day.js`) |
| `src/audio/longScript.js` (new) | The lines of each shot |
| `src/audio/timing.js` (new) | From spoken lengths to the times of shots and lines |
| `src/render/scene/longPlan.js` (new) | The order of the shots |
| `src/render/scene/group.js` (new) | The group shot; `buildMate` for a shared scene |
| `src/render/parts.js` (new) | Where to cut the frames, one part, joining them |
| `src/steps.js` (new) | The three steps GitHub runs |
| `simulate.js`, `scenes.js`, `featured.js`, `timeline.js`, `main.js`, `overlay.js`, `raid.js`, `narration.js`, `tts/index.js`, `sfx.js`, `mix.js`, `music.js`, `capture.js`, `pipeline.js`, `howto.js`, `daily.yml` | Changed where the tasks say |

---

### Task 1: The switch and the numbers

**Files:** Create `src/sim/long.js`; Test `tests/long.test.js`

**Interfaces:**
- Produces: `LONG_FROM: string`; `longOn(date, env = process.env.LONG): boolean`; `LONG = { lead: 0.2, tail: 0.5, tempo: 1.085, person: 4, small: 3.5, group: 6, close: 5, max: 90, plan: 85, aim: 60, scenes: 8, complaints: 4, groupMax: 24, readable: 1.5, promised: 3, owed: 5, indoorGap: 5, indoorPlan: 75 }`; `daySeconds(state, diff): number`.

- [ ] **Step 1: Failing tests**
  - `longOn('2026-12-29', undefined) === false`; `longOn(LONG_FROM, undefined) === true`; `longOn('2026-01-01', '1') === true`; `longOn('2999-01-01', '0') === false`.
  - `daySeconds` for: no event, 1 newcomer, 3 scenes, quiet shot: between 25 and 40. Each scene more adds 5; a group of 9 adds between 6 and 10; a whole-video event (`takesOver`) counts 30.
- [ ] **Step 2:** `node --test tests/long.test.js`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** `LONG_FROM = '2999-01-01'` until the owner's yes (Task 11). `daySeconds` adds: event (`30` if `takesOver`, else `splitOf(story).len + 2`, else `story.seconds ?? 8`, plus 5 for noble and the race or joust crown, 7 for explore, 5 for pardon; without an event 5 for the opening shot, counted once); 4.5 for each building (2 at most), raised house, loss, level and sign; caravan 4; each scene 5; group `Math.min(10, Math.max(6, 0.42 * n + 1))`; interior 6; quiet 4; close 5. Export the group's formula as `groupSeconds(n)`.
- [ ] **Step 4:** Same command. Expected: PASS.
- [ ] **Step 5:** Commit `Longer Short: the switch and the numbers`.

### Task 2: Who is shown

**Files:** Create `src/sim/dayPeople.js`; Modify `src/sim/featured.js` (`pickFeatured` takes `skip: Set<number>`), `src/sim/scenes.js`; Test `tests/daypeople.test.js`

**Interfaces:**
- Consumes: `LONG` (Task 1).
- Produces:
  - `peopleOfDay(state, diff): [{ id, name, job, scene, rank, at }]` in showing order. `rank`: 0 owner's shot or the problem's villager, 1 complaint, 2 chose a trade, 3 arrived, 4 changed name or a complaint past the fourth, 5 only in the group within 5 days, 6 own scene in the last 3 days.
  - `castDay(state, diff, { slots = 8 } = {}): { scenes: [{ id, name, job, today, with, pair, part: 'day' }], group: [{ id, name, job }], wait: [id] }`. `pair: 'mate'` marks two of one trade at work together.
  - `state.lastGroup: { [id]: day }`, `state.names[id].waitDay: day`.
  - in `scenes.js`: `freeVariants(state, job, id, { used, mate = false }): string[]` (ready, not in `used`, not within `SCENE_GAP`; `mate` leaves out `AWAY_VARIANTS`, `SOLO_VARIANTS` and every scene with a room of its own). A trade with one unnamed scene returns `[null]` when free.

- [ ] **Step 1: Failing tests**, on a small hand-made state (as in `tests/split.test.js`):
  - `8 choosers have a scene each, the 9th and 10th are in the group`
  - `order: complaint, then choosers by comment time, then newcomers`: 11 newcomers and 6 choosers give 6 chooser scenes and 2 newcomers; 9 in the group.
  - `7 complaints: 4 in the first scenes, 3 lead the group` and those 3 have rank 1 the next day, until day + 3 or a scene of their own.
  - `a complainer who also chose a trade is one person, in the new trade`
  - `a complainer with a scene of their own yesterday is in the group`, and takes no scene from a chooser.
  - `two of a trade share a scene where there is room`: two blacksmiths give one entry with `pair: 'mate'`; two guards give two entries with different variants.
  - `5 guards of 7 people: nobody in the group while a guard scene is free and a place is left`, and no two guard scenes touch when others can go between.
  - `one person left over gets a scene, not a group of one`
  - `27 left over: 24 in the group, the 3 newest wait and come first the next day`
  - `10 apprentices promoted at once are all on screen`
  - `someone in the story's cast is shown again only if they are of the day`; `a rebel, a vote or a "!join" alone makes nobody of the day`
  - `a villager past subscriberCount, or blocked, is nowhere` (Review Focus 4)
  - `an innkeeper, brewer, bard, priest or bishop of the day has a scene of their own`
  - `a time-lapse day's people count on the next day`
- [ ] **Step 2:** `node --test tests/daypeople.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Sources: `diff.complaints`, `requests`, `promoted`, `named`, `renamed`, `names[id].complainDay/waitDay/showDay`, `state.lastGroup`; "own scene in the last 3 days" reads `state.lastShown`. Rank 6 applies to everybody but rank 0. Order within a rank: `at`, then id. Assign scenes going down the list; a person whose trade has none free goes to the group. Last, reorder so that equal trades are apart (keep rank 0 first).
- [ ] **Step 4:** Same command, then `node --test tests/sim.test.js`. Expected: PASS.
- [ ] **Step 5:** Commit `Longer Short: everybody of the day has a place`.

### Task 3: The day's plan in the simulation

**Files:** Modify `src/sim/simulate.js` (`planDay`, `assignNames`), `src/sim/scenes.js` (`planScenes`, new `interiorToday`), `src/sim/problem.js` (`calmProblems` reads the scenes given); Create `src/sim/replan.js`; Modify `scripts/replan-day.js`; Test `tests/longday.test.js`

**Interfaces:**
- Consumes: Tasks 1 and 2.
- Produces:
  - `diff.long: true`; `diff.featured` = the scenes in order, `part: 'day' | 'fill' | 'quiet'` (the quiet one has `rota: true` when it is the turn of the trades); `diff.group: [{ id, name, job }]`; `diff.scenes` as now, with a variant for every featured id and for a mate; `at` (comment time) on `diff.requests`, `named`, `complaints`.
  - `interiorToday(state, diff): 'tavern' | 'chapel' | 'cathedral' | null`.
  - `planDay(s, prev, diff, { long = longOn(s.date), story } = {})`; `story` given: that story is kept, `pickStory` is not called.
  - `replanDay(date, { long, keepStory = true, stateDir = STATE_DIR }): { state, diff }`, writes nothing.

- [ ] **Step 1: Failing tests**
  - `the plan never passes 85 s`: for 0, 3, 6, 17, 40 people, with no story, a split story, the riddle, a raid: `daySeconds(state, diff) <= 85`; the drop order is interior, second sign, last scenes into the group; complaints never leave their scene; `scenes + group` always holds everybody.
  - `a day with nobody lasts about a minute`: `daySeconds >= 55`, fillers never of yesterday's trades when others exist, no crash with zero names (Review Focus 1).
  - `whole-video events show the people too`: with a raid, `featured` is not empty, `signs`, `levels` and buildings begun are, and `lastShown` holds everybody with a scene.
  - `tavern and church: about once a week`: 60 simulated days: never within 5 days of each other's last, never on a day with `chicken`, `brawl`, `pies` or a whole-video event, never when `daySeconds > 75`, turns alternate.
  - `the same day planned twice is the same` (Review Focus 5): `deepEqual` of `featured`, `group`, `scenes`.
  - `a day without long is planned as before`: `replanDay` on three saved days with `long: false` equals what `scripts/replan-day.js` prints today.
  - `a saved day planned again keeps its story` and leaves every file in `state/` byte for byte.
- [ ] **Step 2:** `node --test tests/longday.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Move the body of `scripts/replan-day.js` into `replanDay`; the script calls it and keeps its output and `--save`. In `planDay`, the long branch: story, sky, signs and levels (none on whole-video days), `castDay`, quiet shot (`rotaToday` villager, else ambient, else one older villager), fillers from `pickFeatured({ skip })` up to 60 s, `interiorToday`, then drop until 85 s, then `markShown`, `state.lastGroup`, `planScenes`, `setProblem`.
- [ ] **Step 4:** Same command, `node --test tests/sim.test.js tests/problem.test.js tests/turns.test.js`. Expected: PASS.
- [ ] **Step 5:** Commit `Longer Short: the simulation plans the whole day`.

### Task 4: Times counted from the end

**Files:** Modify `src/render/scene/timeline.js`, `overlay.js`, `main.js`, `src/audio/sfx.js`, `src/audio/mix.js`, `src/audio/music.js`; Test `tests/clock.test.js`

**Interfaces:**
- Produces: `plan.clock: { update, wide, end }` (30 s days: `{ 25, 27.8, 30 }`), also in `stats.clock`; `makeSfxTrack(file, { ..., clock })`; `mixSoundtrack({ ..., clock, moodUntil = null })`; `writeMusic(file, seed, date, mood, seconds)`.

- [ ] **Step 1: Failing tests**
  - `30 s days are what they were`: `evaluate(plan, t)` for t = 0, 1, 17, 24, 26, 28.5, 29.9 on the `tests/split.test.js` day equals values saved in `tests/fixtures/evaluate-before.json`; write that fixture from the code as it is, before changing it.
  - `the end moves with the video`: the same plan with `clock` `{ 70, 72.8, 75 }`: section `wide` at 71, `cta` at 73, bridge rising from 73.2, dusk between 61 and 70.
  - `music as long as the video`: `makeMusic(seed, date, 76)` has 76 s of samples and no 0.5 s of silence inside.
- [ ] **Step 2:** `node --test tests/clock.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Replace: dusk `smooth(16, 25)` by `smooth(update - 9, update)`; bridge `28.2` by `end - 1.8`; `DURATION`, `UPDATE_END`, `WIDE_END` in `evaluate` and in the overlay by the clock; bell `25.4` by `update + 0.4`; chime `27.9` by `wide + 0.1`; last chain `28.3` by `end - 1.7`; the chimney's `startAt: 21` by `update - 4`; coin card `[update - 3.5, update - 0.1]`, or `plan.card = [t0, t1]` when given. `moodUntil`: the raid music fades over 1 s into the day's at that second.
- [ ] **Step 4:** Same command, then the whole suite. Expected: PASS.
- [ ] **Step 5:** Commit `The video's closing times are counted from its end`.

### Task 5: The voice sets the times

**Files:** Create `src/audio/timing.js`; Modify `src/audio/tts/index.js` (`synthesize`, `assemble`, `silent`, `elevenlabs`); Test `tests/timing.test.js`

**Interfaces:**
- Consumes: `LONG`.
- Produces:
  - A line: `{ text, shot: number, role, offset?: number, second?: boolean, voice? }`; `offset`: seconds from its shot's start, a moment of the event.
  - A shot: `{ kind, id, part?, split?, min: number }`.
  - `timeShots(shots, lines, lengths): { shots: [{ t0, t1 }], at: (number | null)[], seconds, clock }`; `null`: line left out.
  - `synthesize(lines, { ..., timing: (lengths) => { at } })`: every line at tempo 1.085, no limit, no line dropped by the voice itself; the result gains `lengths`.

- [ ] **Step 1: Failing tests**
  - `lead 0.2, tail 0.5`: one person, a 2 s line gives a 4 s shot; a 5 s line gives 5.7 s, starting at 0.2.
  - `two lines in a shot`: 0.28 s between them.
  - `an event keeps its silences`: offsets 0.4 and 8.9 stay when the lines fit; a 10 s first line moves the second to its end + 0.28, and the shot grows by as much.
  - `a split event is told slower, never cut`: needs of 5 s and 6 s with `{ len: 7.5, a: 0.5, b: 0.42 }` give `len = max(7.5, 5 / 0.5, 6 / 0.58) = 10.35`, and the parts last `len * a` and `len * (1 - b)`.
  - `past 90 s second lines go, from the last shot back, never a person` (Review Focus 2): 20 shots with two lines; `seconds <= 90`; every shot still there; every first line kept.
  - `no silence over 1.5 s` between lines outside events, for lengths of 1 to 6 s, except where a shortest length asks for it.
  - `seconds` is a whole number of frames at 30 fps.
  - `synthesize` with provider `none` and `timing` puts each word at its line's `at`.
- [ ] **Step 2:** `node --test tests/timing.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** The close is two shots: `wide` (2.8 s or longer) and `cta` (2.2 s or longer); `clock` comes from them. ElevenLabs makes one file for all lines: with `timing` it throws, so the next voice is used.
- [ ] **Step 4:** Same command, then `node --test tests/audio.test.js`. Expected: PASS.
- [ ] **Step 5:** Commit `The voice sets the length of each shot`.

### Task 6: The shots in order

**Files:** Create `src/render/scene/longPlan.js`; Modify `src/render/scene/timeline.js`, `main.js`, `stories/raid.js`, `split.js`; Test `tests/longplan.test.js`

**Interfaces:**
- Consumes: `diff` of Task 3, `clock` of Task 4, times of Task 5.
- Produces:
  - `orderShots(targets, diff): targets`, each with `min` and `est` (seconds).
  - `makePlan({ ..., times })`; `times = { shots: [{ t0, t1 }], clock, card, len }`. Without `times`, estimated ones.
  - Target kinds `group` (`people`, `tags`) and `villager` with `pair: 'mate'`; `whole: true` on a whole-video event's own shots.
  - `ctx.stats.cues[i]` gains `min`, `split`, `whole`, and `missing: true` for a shot whose scene could not be built.

- [ ] **Step 1: Failing tests**
  - `order`: opening, buildings, raised or left house, level, signs, ending, caravan, people, group, interior, quiet; the workshop of the riddle's new Engineers right after the ending, never before it. The ending starts between 18 and 32 s by `est`; when the news are short, choosers who are not newcomers go before it; no newcomer before the caravan, whatever `diff.featured` says.
  - `events of two shots keep them together`: explore's place then map; noble then manor; the race or joust then the crown.
  - `whole-video events first`: a raid gives its own shots, then caravan, people, group, quiet; the counter, the labels and the card are back after the last `whole` shot; a cliffhanger day too.
  - `times are obeyed`: given `times`, every target has exactly those `t0`, `t1`.
  - `every event plays the same wherever it stands`: for every key of the own-shot tables and of `SPLIT`, build the scene, `update` at u = 0.1, 0.5, 0.9 in the windows (0, L) and (37, 37 + L): same position for every named object within 1 mm; list in the test, with the reason, any scene that only sways with absolute time. The raid's `IGNITE`, `BURNT` and `t > 24` fail it first.
  - `a scene that cannot be built takes its shot with it` (Review Focus 3): with cues `[a, missing, c]` the lines of `c` are at `c`'s times.
- [ ] **Step 2:** `node --test tests/longplan.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** `IGNITE` and `BURNT` become seconds from the start of the raid's own shots, scaled as those shots are (the fires are lit through `house` and `smoke`: pass `raid0`, the `arrow` shot's `t0`, on the story). `timeline.js` calls `orderShots` when `diff.long`; `arrange` stays for the 30 s days. A `missing` cue is removed before the script is written, and `makePlan` leaves out the same shot the second time (`times.skip: [index]`).
- [ ] **Step 4:** Same command, `node --test tests/split.test.js tests/problem.test.js tests/world.test.js`. Expected: PASS.
- [ ] **Step 5:** Commit `Longer Short: the shots in order, events first, people after`.

### Task 7: The group and the shared scene

**Files:** Create `src/render/scene/group.js`; Modify `main.js`, `overlay.js`, `src/audio/sfx.js`; Test `tests/group.test.js`

**Interfaces:**
- Consumes: `diff.group`, `groupSeconds` (Task 1), `buildWorkScene`.
- Produces: `buildGroup({ people, w, M, seed, buildings, houses, heightAt }): { group, labels, cam(u), focus, update(t), rigs }`; `buildMate({ host, person, M, seed, yFn, ... }): { group, labelPos2, update(t), work }`.

- [ ] **Step 1: Failing tests**
  - `rows`: up to 8 people one row, 9 to 24 two; 1.7 m between neighbours, 1.6 m between rows, the back row half a step aside.
  - `nobody inside anybody`: for 2, 8, 9, 17 and 24 people of the 12 commonest trades (`guard`, `blacksmith`, `farmer`, `baker`, `merchant`, `fisherman`, `physician`, `taxcollector` (the Banker), `jester`, `carpenter`, `prisoner`, `sailor`), the boxes of any two people with their tools do not overlap at 10 moments (use `clipcheck.js`).
  - `every name is readable`: walking `cam(u)` over `groupSeconds(n)` at 30 fps, each label is inside the safe area for 1.5 s or more.
  - `the ground`: every foot between `WATER_LEVEL + 0.3` and 1 m of its neighbours' height, outside every house and lot of the real `state/` world, on snow and grass.
  - `mate`: both people at work, 2.2 m or more apart, both labels in the frame, for every trade where `freeVariants(..., { mate: true })` is not empty.
- [ ] **Step 2:** `node --test tests/group.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Each person is a `buildWorkScene` with their trade's scene that has the smallest props and takes no room; a trade with none stands holding its tool (`person` and `toolGeo`). The place: the flattest free strip of 22 x 6 m within 120 m of the market, tried in a fixed order, so it is the same every day; none free: the strip in front of the castle gate. Overlay: the group's tags use class `tag`, front row nearest first, never one over another. Sounds: the beds of the first three trades at a third of their volume.
- [ ] **Step 4:** Same command. Then look: `LONG=1 RENDER_GL=d3d11 npm run render -- --real --subs 3300 --names "A,B,C,D,E,F,G,H,I,J,K,L" --stills each`. Expected: PASS, and pictures where every name is read and every tool is seen.
- [ ] **Step 5:** Commit `Longer Short: the group scene and two at the same work`.

### Task 8: The lines

**Files:** Create `src/audio/longScript.js`; Modify `src/audio/narration.js` (export the pools and the line makers it already has, no text changed), `src/audio/lines.js`; Test `tests/longscript.test.js`

**Interfaces:**
- Consumes: cues of Task 6, line shape of Task 5.
- Produces: `longScript(state, diff, cues): { lines, text, words }`; in `lines.js`: `FIND_YOURSELF` (6 or more), `FIND_YOURSELF_QUIET` (4), `PROMISE` (by `stepKey`), `GROUP_LINES` (6), `LEFT_LINES` (3).

- [ ] **Step 1: Failing tests**, over all 33 saved days planned again with `long: true`, and over every story and step through `storyFor`:
  - `every shot has a line`, except those of an event written silent; `no line without its shot`.
  - `no wording twice in a video`; no two people's scenes in a row begin with the same word.
  - `the people's part opens with the count`: 9 choosers give a line with "Nine"; the count leaves newcomers out; a day without choosers takes `FIND_YOURSELF_QUIET`; the same wording does not come back within 6 days.
  - `no name is ever said`: no line holds a name of `state.names` as a word of its own.
  - `find out tomorrow is the last thing before the call to action`: for `raid:attack`, `ambush:ambush`, `treasure:breach`, `treasure:tunnel`, `smugglers:watch`, `crusade:quest`, both versions: no event line holds "Find out tomorrow", the wide shot has a `PROMISE`, then a `cta`.
  - `calls are said at the start`: the line with "!join", "!vote" or "!answer" is in the first or second shot.
  - `whole-video events keep their lines and moments`: `offset` = the line's `at` minus its shot's `t0` in the 30 s script; goal and call to action come from the close.
  - `a villager's day and the Grand Joust end`: the first's last line is not one that runs into the opening; both have a close.
  - `an apprentice's line says when the trade comes`; `people who left with no shot of their own get one line over the quiet shot`.
  - `estimated length` with `spokenLength` and `timeShots` is 90 s or less on all 33 days, and 55 s or more.
- [ ] **Step 2:** `node --test tests/longscript.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Person: `WISH` for a chooser, a welcome for a newcomer, the waiting line for an apprentice, `WORK` otherwise or as `second`. Fixed texts:
  - `FIND_YOURSELF`: "{N} of you chose a trade today. Find your name!", "{N} new trades today. Is one of them yours?", "You asked, and {n} of you got to work.", "{N} of you picked a job. Look for yourself!", "Who chose a trade today? {N} of you. Watch closely!", "{N} villagers start a new job today. Are you here?"; for one: "One of you chose a trade today. Is it you?".
  - `FIND_YOURSELF_QUIET`: "Now, look for your name.", "Is one of these villagers you?", "Meanwhile, the kingdom is at work.", "Who is at work today? Maybe you."
  - `GROUP_LINES`: "And there are more of you. Look closely!", "All together now. Can you find your name?", "The rest of today's villagers, all in a row!", "Stand still, everybody. Who is missing?", "So many of you today! Find yourself.", "One row, and everyone has a name."
  - `LEFT_LINES`: "Some packed their things and left us today.", "A few beds are empty tonight.", "Not everybody stayed today."
  - `PROMISE`: `raid:attack` "What is left of the town? Find out tomorrow."; `raid:attack2` "Will the chief be back? Find out tomorrow."; `ambush:ambush` "Will they hold? Find out tomorrow."; `ambush:ambush2` "Where do the tracks lead? Find out tomorrow."; `treasure:breach` and `breach2` "What is down there? Find out tomorrow."; `treasure:tunnel` and `tunnel2` "Will they get out? Find out tomorrow."; `smugglers:watch` "Caught, or found out? Find out tomorrow."; `smugglers:watch2` "Do they fall for it? Find out tomorrow."; `crusade:quest` and `quest2` "Will the Crusaders come home? Find out tomorrow."
- [ ] **Step 4:** Same command, then `node --test tests/audio.test.js tests/narration-rotation.test.js`. Expected: PASS, the fixture unchanged.
- [ ] **Step 5:** Commit `Longer Short: a line over every shot`.

### Task 9: One command, one video

**Files:** Modify `src/pipeline.js`, `src/render/capture.js`, `scripts/verify-video.js`, `scripts/preview-day.js`, `scripts/render.js`; Create `src/render/parts.js`; Test `tests/longvideo.test.js`

**Interfaces:**
- Consumes: Tasks 3 to 8.
- Produces:
  - `prepareLong(state, diff, { dir, quality, tts, needVoice, log }): { data, soundtrack, seconds, frames, cues, script, voice }`: page, cues, script, voice with `timeShots`, page again with `times`, soundtrack.
  - `produceVideo` uses it when `diff.long`; `data.times` is what the page reads.
  - `cutParts(cues, frames, n = 6): [[from, to)]`, `renderPart(data, [from, to], file)`, `joinParts(files, soundtrack, out)`.
  - Test flags: `--replan` (with `--day`), `LONG=1|0`; the output's `.json` gains `seconds`.

- [ ] **Step 1: Failing tests**
  - `cutParts`: covers 0 to `frames` with no gap; every inner cut is a shot's end; no part longer than twice the shortest on the 29 December cues; fewer shots than parts gives fewer parts.
  - `verify-video` reads `seconds` from the `.json` beside the video; on long days it fails under 55 s and over 90.5 s.
  - `a day saved before the starting date renders at 30 s` whatever today's date is (`savedDay` without `--replan` never sets `long`).
  - `published twice`: `publish` with the day already in `published.json` uploads nothing (Review Focus 5).
- [ ] **Step 2:** `node --test tests/longvideo.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Parts are encoded alone (`libx264`, crf 18, first frame a key frame) and joined with `-c:v copy`. `renderVideo` keeps its interface.
- [ ] **Step 4:** Same command; then `LONG=1 PROBLEM=1 PACE=1 RENDER_GL=d3d11 node --env-file=C:/Users/cybot/Desktop/Youtube_Farm/.env scripts/render.js --day 2026-12-18 --replan` and `node scripts/verify-video.js output/2026-12-18_en_again.mp4`. Expected: PASS on every line, length between 60 and 80 s; and the same video made from 6 parts has the same frame count.
- [ ] **Step 5:** Commit `Longer Short: made whole on the PC`.

### Task 10: Three steps on GitHub

**Files:** Create `src/steps.js`, `scripts/step.js`; Modify `.github/workflows/daily.yml`, `src/howto.js`; Test `tests/steps.test.js`

**Interfaces:**
- Consumes: Task 9.
- Produces: `node scripts/step.js plan|frames <k>|close [--trial]`; folder `.cache/job/` with `job.json` (`{ kind: 'long' | 'howto' | 'whole', date, data, parts, frames, seconds, out }`), `soundtrack.m4a`, `state/`, `part_<k>.mp4`; `prepareHowto(...)` split out of `produceHowto`.

- [ ] **Step 1: Failing tests**, with provider `none` and `renderPart` replaced by a stub:
  - `plan, frames, close` on a copy of `state/` leaves the state `daily()` leaves.
  - `a missing part stops the close`: error, `state/` untouched, nothing published.
  - `close run twice uploads once`.
  - `--trial` publishes nothing and commits nothing.
  - `job.json holds no comment text and no key`: none of the test comments' texts, no value of `process.env` whose name holds KEY, SECRET or TOKEN.
  - `a time-lapse day and a 30 s day are kind 'whole'`: made in the close step, as now.
  - `the workflow`: `daily.yml` read as text: only `close` and (`COUNT_MODE == 'exact'`) `plan` name `YT_OAUTH`; `frames` names no secret; `strategy.matrix.part` has 6 values; `fail-fast: false`.
- [ ] **Step 2:** `node --test tests/steps.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Jobs: `check` (as now), `plan` (voices, tests, 120 min), `frames` (matrix 0-5, no Python, 150 min, the step tried twice), `close` (340 min, commit and upload as now). `concurrency.group` gets the branch name, so a trial never holds up the daily run. Input `trial` (boolean): `check` is passed over, `LONG=1`, `--trial`. `frames` is skipped for `whole`.
- [ ] **Step 4:** Same command. Then the three steps by hand on the PC with `--trial`. Expected: PASS, and a video equal in frames to Task 9's.
- [ ] **Step 5:** Commit `The daily run in three steps`.

### Task 11: Every case, the documents, the videos

**Files:** Modify `docs/FEATURES.md`, `CLAUDE.md` (one line on the length, one on `--replan`), `package.json` (description), `src/sim/long.js`; Test `tests/longcases.test.js`

- [ ] **Step 1:** One test for each row of the spec's "Every other case" that changes something and has none yet: write the list first, row by row, with the name of the test that covers it.
- [ ] **Step 2:** The whole suite. Expected: 0 fail.
- [ ] **Step 3:** `docs/FEATURES.md`: a section "The longer Short (owner 2026-12-29)" with the owner's decisions, the files and the test commands. Commit.
- [ ] **Step 4:** Five whole videos on the PC, `--day <date> --replan`: 22, 18, 29, 21 and 5 December. `verify-video` on each; then the critic on each, as for the other videos (length, one pace, every person of the day on screen with a readable name, no line over the wrong shot, nobody through anybody). Fix and make again what it finds.
- [ ] **Step 5:** Bring in the days saved meanwhile (`git merge origin/claude/gallant-fermat-pyz8n3`), the whole suite again.
- [ ] **Step 6:** The trial on GitHub: ask the owner before pushing the branch `trial/long-shorts`; one commit on that branch alone starts the run on a push to it, with `trial` on (that commit is never merged). Expected: green in under 3 hours, the video in the run's files, no upload, no commit.
- [ ] **Step 7:** Send the five videos to the owner. On their yes: `LONG_FROM` = the day after, commit, merge into the main branch, push. Setting `LONG_FROM` back returns to 30 s.

---

## After this plan
Longer events: a design of its own with the owner, once these videos are out. What it will find ready: an event's shots and lines are timed by `timeShots`, wherever they stand and however long they are.
