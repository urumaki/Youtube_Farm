# The day's problem opens the video — implementation plan

> Executed inline in the owner's session (superpowers:executing-plans), without subagents.

**Goal:** one written line a day, the kingdom's problem, opens the video on screen, in the voice and in the title.

**Architecture:** `src/sim/problem.js` picks the line and stores it in the day (`diff.problem`). The title, the narrator, the timeline and the
overlay only read `diff.problem`; a saved day without it renders and reads as before.

**Spec:** `docs/superpowers/specs/2026-12-18-problem-opening-design.md`

## Global constraints
- A line is true, seen in the first shot, at most 2.6 s by `spokenLength`; no subscriber's name; no ending given away.
- Starts at `PROBLEM_FROM` = 2026-12-19; `PROBLEM=1|0` forces it in a test render. The time-lapse day has none.
- Title: `<line> — Day N`, with `Comment !join` after the line on the days that call for it; at most 100 characters.

## Review focus
- A building with a plural name ("Are the Baths ready at last?"). → task 1
- A goal more than 999 villagers away, or no goal left: the number does not fit 2.6 s. → task 1
- The same test render planned twice gives the same line. → task 1
- A whole-video story whose second line comes at once: the voice must not run over it. → task 2
- The Grand Joust's bracket sits where the line is. → task 3 (stills)

## Task 1: the line of the day
Files: create `src/sim/problem.js`, `tests/problem.test.js`; modify `src/sim/simulate.js` (end of the day's planning).
Produces: `PROBLEM_FROM`, `problemOn(date, env)`, `STORY_PROBLEMS` (`'id'` or `'id:step'` → string or `(story) => string`),
`setProblem(state, diff, { on })` → `diff.problem = { line, opening, id?, join? }` and `diff.scenes.opening = opening`, or no `problem`.
- [ ] Tests: every story and step has a line of at most 2.6 s; each calm fact gives its line and its shot, not the last calm day's
  again; plural; far goal; twice the same; none on a time-lapse day or before the date.
- [ ] Implement; run `node --test tests/problem.test.js`.

## Task 2: title, voice, opening shot
Files: `src/publish/index.js`, `src/audio/narration.js` (`buildScript`), `src/render/scene/timeline.js` (an apprentice's own shot leads),
`src/pipeline.js` (`testRender`).
- [ ] Tests: title with and without `!join`; first sentence = the line at 0 s, no `HOOK_LINES`; in an own script the old first line is kept
  after it only when it ends before the second; days without `diff.problem` unchanged.
- [ ] Implement; run `tests/problem.test.js`, `tests/publish.test.js`, `tests/hookline.test.js`, `tests/audio.test.js`.

## Task 3: on screen
Files: `src/render/scene/overlay.js`.
- [ ] The line from 0 to 2.6 s; counter, premise, question, day line, banner, bracket and captions wait until it is gone; names below it.
- [ ] Stills at 0.3, 1.5 and 3 s: a story day, a whole-video story, the Grand Joust, a calm day.

## Task 4: whole suite, `docs/FEATURES.md`, commit, push
