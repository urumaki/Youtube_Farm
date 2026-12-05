# The Crusade over three days — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** The Crusade's quest becomes two whole-video days: `quest` (a cliffhanger to 30 s) and `home` (the escape and
the return, then the usual wide shot).

**Architecture:** Same machinery as the ambush (takeover steps, urgent next step, cliffhanger to 30 s) and the treasure
(three steps). Shots stay in `src/render/scene/stories/crusade.js`, one builder per shot.

**Tech Stack:** Node 24, node:test, three 0.182.0, headless Chromium capture.

**Spec:** `docs/superpowers/specs/2026-12-05-crusade-three-days-design.md`

## Global Constraints
- Nobody gets hurt; bandits nameless, knocked out cold, saved from the collapse; no magic.
- Names on screen only, never read aloud.
- Deterministic: `rand01(seed, ...)`, no `Math.random()`.
- `npm test` stays green.

## Review Focus
- A Crusader who stopped being a guard between quest and home: their place is empty (null), the scene still builds.
- No named Knight on day 3 (left the kingdom): a nameless Knight leads.
- A calendar event or time-lapse the day after tomorrow: the Crusade does not begin.
- The quest's comments: "!join" still only read on the call's video (`gameOpen` for step `quest`), never on `home`.
- Old saved arcs `{ id: 'crusade', step: 'quest', data: <announce story> }` still play (step exists).

---

### Task 1: Simulation — three steps, urgent, the quest's cast carried
**Files:** `src/sim/stories.js`, `tests/sim.test.js`
- [ ] Test (in the Crusade test): `STORIES.crusade.steps` deep-equals `['announce','quest','home']`;
  `takesOver({id:'crusade',step:'home'})`; after `pickStory` builds the quest, `state.storyArc` is
  `{ id:'crusade', step:'home', day: day+1, data }` with `data.crusaders` the quest's; `storyFor(s,'crusade:home')` keeps
  the same crusader ids and the Knight; the plan's targets for `home` are
  `['shaking','draught','wake','collapse','bandits','return']`; for `quest`
  `['march','bridge','mausoleum','trap','fight','relic','trapped']`, `plan.end === 30`.
- [ ] `STORIES.crusade`: `steps` as above, `takeover: ['quest','home']`, `urgent: true`, `carry: true`; `needs` adds
  no calendar event on day+1 or day+2 and no `timelapseDay(s.day+1)`/`(s.day+2)`.
- [ ] `pickStory`: next step's data = `STORIES[arc.id].carry ? story : (arc.data ?? ...)`.
- [ ] `BUILD.crusade` step `home`: from `arc.data` keep crusaders still `guard`/`knight`, Knight if still in the kingdom,
  new crowd; `storyFor` passes the quest story as data.

### Task 2: Render — the shots
**Files:** `src/render/scene/stories/crusade.js`, `src/render/scene/timeline.js`
- [ ] `CRUSADE_SHOTS = { quest: [...7 shots to 30], home: [...6 shots to 23.5] }` (times from the spec);
  timeline picks `CRUSADE_SHOTS[step]`.
- [ ] New builders: bridge, trap, fight (chief + shield block), relic (rumble), trapped (slab, "To be continued...",
  footer 'Subscribe to see what happens tomorrow'), shaking, draught, wake, collapse, bandits; mausoleum gets storm
  clouds, lightning and crows taking off. Clang hits on the fights (`work.hits`).

### Task 3: Audio and titles
**Files:** `src/audio/narration.js`, `src/audio/sfx.js`, `src/audio/mix.js`, `src/publish/index.js`, tests
- [ ] Narration per step at fixed times; quest no goal/CTA; home goal + CTA.
- [ ] `ev_crusade_<shot>` beds for every new shot; drums (`mood: 'raid'`) for `crusade_` cues of quest/home; no
  drawbridge/chime on those days (`own`).
- [ ] Titles: quest 'Trapped under the mausoleum', home 'The Crusaders brought the Golden Apple home'.

### Task 4: Check and record
- [ ] `npm test`; stills of both days; `docs/FEATURES.md` Crusade section rewritten; commit, push.
