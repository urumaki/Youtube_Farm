# The longer daily Short: 1:00 to 1:30, timed by the voice

Owner 2026-12-29. Status: written, read by a builder, waiting for the owner's approval.

## Intent
The daily Short lasts 30 seconds whatever happened that day. Everything is squeezed to fit: the narrator speeds up, lines and shots are
dropped, and most people who choose a trade never see themselves. From 7 to 23 December 106 people chose a trade or arrived; 17 were seen at
work the same day, 32 within five days. The owner's words: "punterei tra 1minuto e 1:30m. la lunghezza può anche essere variabile così da
non avere più la voce ultra veloce o scene tagliate e così si riuscirebbe a mostrare quelli che scelgono un lavoro."

It works when: whoever chooses a trade finds themselves in that day's video, the narrator always speaks at one calm pace, and no line is
heard over the wrong shot.

## Decided by the owner
- The daily Short lasts between 1:00 and 1:30, a different length each day.
- No fast voice, no cut scenes.
- Those who chose a trade are shown. On crowded days ("Misto"): the first 8 have a scene each, the others are together in one last group
  scene, each with their name tag and the tools of their trade. Nobody is left out of their own day's video.
- The voice sets the length (approach A below).
- Nothing goes to the main branch (`claude/gallant-fermat-pyz8n3`, the one GitHub runs from) before all of it works. Until then the daily
  Short comes out as it does now.

Told to the owner with the approaches, no objection: whole-video events keep their scenes and the day's people are shown in the same video;
two people with the same trade share one scene; someone whose trade has no scene unseen for 3 days goes to the group scene; the rendering on
GitHub is split into parts that run together.

## Approaches
1. **The voice first (chosen).** Every shot has its lines, spoken at the usual pace; the shot lasts as long as they do. The "how it works"
   Shorts are made this way (`src/howto.js`). Removes the cause of the fast voice and of the lines over the wrong shot. The most work: the plan
   of the day, the narration, the overlay and the sounds are all tied to 30 seconds.
2. Today's 30 seconds, then a second part with the people. Quicker and safer, but the first part stays squeezed, and it is the part that
   decides who keeps watching.
3. A longer fixed length, 1:15 every day. Dropped: empty on calm days, squeezed again on crowded ones.

## The video, in order
| Part | Length | What |
|---|---|---|
| Opening | 5-9 s | As today: the day's problem, over the shot that opens the video (first part of the event, or its one shot) |
| News | 0-16 s | New buildings (at most 2), a house that got a storey or was left, one trade level, the signs bought: as today, each with its line |
| Ending of the event | 4-7 s | Only for events told in two parts. It comes about 20-30 s in; when there is too little news before it, the first people go before it |
| Caravan | about 4 s | The newcomers, when there are any |
| The people | 4-6 s each, up to 8 scenes | Those who chose a trade today, then the newcomers, one after the other |
| The group | 6-10 s | Only when some are left |
| Tavern or church act | 5-6 s | On the days it has its turn (the wrestling, the choir...), as today: whole, never under the coin card |
| Quiet shot | about 4 s | Under the coin card: the older villager whose trade has its turn, two days in three as today, else everyday life or the quiet tavern or church |
| Close | about 5 s | As today: the kingdom from above with the gold list and the goal or the story's payoff, then the call to action |

The people's part begins with one line that gives the number and invites them to look: "Nine of you chose a trade today. Find your name!"
(a pool of at least 6 wordings, in turn). The number counts only those who chose, never the newcomers who were given a trade; on a day
without any, another line opens the part. It holds the viewers who wrote.

### Example: 29 December, 17 people
Problem and riddle, the winners, the caravan, 8 scenes, the other 9 together, the quiet shot under the coin card, the close: about 1:25.
Of the 17, 6 chose a trade and 11 arrived: the 6 come first, then 2 newcomers; the other 9 are in the group.
A typical day of 6 people: about 1:05 to 1:10.

## Who is shown
- **People of the day:** everyone named today (`diff.named`), everyone whose request was read today, granted or waiting as an apprentice
  (`diff.requests`), and every apprentice who got the trade today (`diff.promoted`). Each counts once. As now, the people of a time-lapse day
  count for the day after.
- **Order:** a shot set by the owner, then someone who wrote that they could not find themselves, then those who
  chose a trade today, then the newcomers who did not ask for one (the caravan has already shown them); within each, in the order they wrote
  (the comment time is kept with the day for this).
- **Own scene:** the first 8 scenes. The scene is one of their trade not shown in the last 3 days; the trade itself may come back the next day
  with another scene (today a trade shown yesterday waits).
- **Same trade twice:** they share one scene, both with name tags, where the scene has room for a second person at work. Where it has none (on
  the walls, in a boat, in a room), the second gets another scene of the trade. A shared scene counts as one of the 8. A third and a fourth
  get another scene of the trade, as long as there is one unseen and a place among the 8: nobody of the day stands in the group while a scene
  of theirs and a place are free (11 December: 5 guards out of 7 people). Scenes of one trade never follow one another when others can go
  between.
- **Group:** everyone else of the day, and those whose trade has no scene free. They stand in a row (or two) in the kingdom, each holding or
  doing the work of their trade, as the named builders at a building site do; the camera goes along the row. Each name can be read for at least
  1.5 s. At least two people: one alone gets a scene even if it was seen lately. It takes 24; beyond that (never seen so far, the record is 17)
  the newest wait for the next day and come first.
- Everybody has room of their own in the group and in a shared scene; nobody passes through anybody or anything.
- **Someone already in the day's story** has no second shot, as now, unless they chose a trade today.
- **Whoever was only in the group** comes first when a quieter day within the next 5 has room for a scene.
- **The turn of the trades** (owner 2026-12-24) keeps its place, two days in three: it is the quiet shot.
- **Quiet days:** with fewer than 8 people of the day, more older villagers fill the video up to about a minute, chosen by today's rules (never
  seen first, the trade out of sight the longest).
- A visitor in somebody's scene stays possible only for the older villagers who fill a quiet day.

## Whole-video events
Raid, Grand Joust, a villager's day, escape, eclipse, Crusade, ambush, football, guild contest, treasure, smugglers, falconer, lesson.
- They keep their shots and their order. Where a line at the usual pace does not fit, the shot before it is held until the line is said; the
  table's times are the shortest, never squeezed.
- After them come the caravan, the people, the group, the quiet shot and the close, as on any day. This holds also for the days that end on a
  cliffhanger: "find out tomorrow" closes the event, then the people come.
- The simulation today shows nobody at work on those days; it now picks the people of the day there too, and the quiet shot.
- Endings written for the end of the video change: the last line of a villager's day, which runs into the first as the video loops, and the
  Grand Joust's, which has no goal or call to action. Action timed on the seconds of the video (the raid's fires) follows its own shot instead.

## The voice and the lengths
- Every line at the narrator's usual pace (`CHATTERBOX_TEMPO`, 1.085), the same for all; nothing raises it.
- A shot begins about 0.2 s before its first word and ends about 0.5 s after its last. Shortest lengths: a person 4 s, a building, a sign or a
  level 3.5 s, a part of an event what its action needs (`split.js`), the group 6 s.
- No shot is silent for more than 1.5 s, and no line runs into the next shot. The events told in several shots or taking the whole video keep
  the silences they were written with: no new lines are written for them.
- One or two lines a shot. In one video no wording comes twice, and the people's scenes do not all begin alike: what they are doing (the
  `WORK` pools), a wish granted, a welcome, an apprentice's wait, mixed. Names are still never read aloud.
- **1:30 is a hard limit.** The simulation plans for at most 85 s with estimated lengths (`spokenLength`), before the day is saved, so nobody
  counted as shown is dropped later. To stay inside: first the act in the tavern or church waits for another day (it does not lose its turn), then a second sign waits
  for the next day, then the last of the 8 joins the group. If the real voice still passes 90 s, second lines go, never people.
- **1:00 is an aim.** Under it, older villagers are added in the plan; if the real voice ends at 57 s, nothing is stretched.

## On the picture and in the sound
- Coin card, gold list, goal, call to action, the evening light, the drawbridge, the bell, the chime and the fade are counted from the end of
  the video instead of fixed seconds. The coin card covers only the quiet shot, never somebody of the day or the group.
- The music lasts as long as the video, with no break or restart heard.
- Name tags, narrator, captions, title, hashtags and description stay as they are.

## Making it on GitHub
Thirty seconds take 39 to 116 minutes there, so 1:30 could take almost six hours, past the job's limit of 340 minutes. The run becomes three
steps:
1. **Plan:** fetch, simulate, voice, lengths, soundtrack; everything the frames need, and the new state, go to the next steps as files.
2. **Frames:** 6 jobs at once, each a stretch of the video, cut only where one shot ends and the next begins, so no difference between
   machines can be seen. A failed part is tried again once by itself.
3. **Close:** joins the parts, checks length, frame count and sound, publishes, commits the state.

The state is committed only at the end, as now: a run that fails leaves the kingdom as it was and can be started again, and a video is never
uploaded twice. The upload keys go only to the last step (and to
the first if `COUNT_MODE` is `exact`, which reads the count with them; it is `public` unless set), never to the six in the middle. The files between steps hold what the
public state already holds, never comment text. The "how it works" Shorts go through the same steps; the time-lapse stays as it is. On the
owner's PC nothing changes: one command, about 5-7 minutes on the graphics card.

## Going live
- Built on the work branch, with local commits. The new length starts with a date in the code; days saved before it can still be made again as
  they were, at 30 s.
- Setting that date back returns to 30 s, without undoing the work.
- **It works when all of this is true:**
  1. All tests pass, the old ones for the 30 s days included.
  2. Five whole videos made on the PC from real saved days pass the format checks and the critic: calm (22 December, 3 people), typical
     (18 December, 6), crowded (29 December, 17), a whole-video event with its people (21 December, the guild contest), a cliffhanger (5 December, the Crusade's quest, 9 requests). Those days are planned again under the new rules, read only: a way to plan
     a saved day again and render it without saving has to be made (`scripts/replan-day.js` only prints). It keeps the story published that
     day and uses the opening of today (the problem, the event in two parts), which some of those days did not have yet.
     Checked in each: length, one pace, every person of the day on screen with a readable name, no line over the wrong shot.
  3. One whole run on GitHub from a separate trial branch, publishing nothing and saving nothing, in under 3 hours.
- Then the owner sees the videos, and on their yes it goes to the main branch.

## Limits and non-goals
- Not touched: the "how it works" and special Shorts' content, the time-lapse, new scenes for the ten trades that have only one, the voice,
  the parser, the 18 draft videos, the critic round on the scenes.
- The daily runs go on during the work and change the state on the main branch: it is brought in before going live.
- **It would be a failure if** it felt like a list of names after the story, if the first 20 seconds got slower, or if a day came out late or
  not at all.
- Viewers watch 14-22 s of 30 today. Compare two weeks before and after: seconds watched, views, comments that choose a trade. The trial of the
  day's problem as opening ends on 1 January 2027 and mixes with this one.

## Left to the builder
How the length reaches the scene (setting the page up a second time once the voice exists is fine: about 20 s on the PC), the wording of the
new lines, where the group stands, how a second person fits in a scene, the files passed between the GitHub steps, how old and new plans live
side by side in the code.
