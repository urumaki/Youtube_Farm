# The longer daily Short: 1:00 to 1:30, timed by the voice

Owner 2026-12-29. Status: approved by the owner the same day ("si approvo").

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
- The tavern and the church are not in every video.
- Those who complain, the events of several days and every other case have an answer here ("tutto deve avere una risposta").
- The events themselves can become longer too, but last, after this work: how to lengthen them has to be thought out with the owner first ("Quelli
  facciamoli per ultimi che bisogna pensare su come allungarli"). A design of its own; here they keep their shots.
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
| The people | 4-6 s each, up to 8 scenes | Those who complained, those who chose a trade today, then the newcomers, one after the other |
| The group | 6-10 s | Only when some are left |
| Tavern or church | 5-6 s | Only some days, about once a week (below) |
| Quiet shot | about 4 s | Under the coin card: the older villager whose trade has its turn, two days in three as today, else everyday life |
| Close | about 5 s | As today: the kingdom from above with the gold list and the goal or the story's payoff, then the call to action |

The people's part begins with one line that gives the number and invites them to look: "Nine of you chose a trade today. Find your name!"
(a pool of at least 6 wordings, in turn). The number counts only those who chose, never the newcomers who were given a trade; on a day
without any, another line opens the part. It holds the viewers who wrote.

### Example: 29 December, 19 people
Problem and riddle, the winners, the caravan, 8 scenes, the other 11 together, the quiet shot under the coin card, the close: about 1:25.
2 complained, 6 chose a trade, 11 only arrived: the first 8 have the scenes, the 11 newcomers are in the caravan and in the group.
A typical day of 6 people: about 1:05 to 1:10.

## Who is shown
**People of the day:** those who complained today, those whose request was read today, granted or waiting as an apprentice
(`diff.requests`), every apprentice who got the trade today (`diff.promoted`), everyone named today (`diff.named`), those who changed their
name. Each counts once. Everyone among them is seen, with their name, in the video of that day.

**Who comes first for the 8 scenes:**
1. A shot set by the owner, and the villager the day's problem speaks of (they open the video).
2. Those who complained today, or in the last 3 days and had no scene of their own yet, at most 4 (below).
3. Those who chose a trade today, in the order they wrote (the comment time is kept with the day for this).
4. The newcomers who did not ask for one; the caravan has already shown them.
5. Those who changed their name, then any other complaint.
6. Whoever in the last 5 days was only in the group.
7. Whoever had a scene of their own in the last 3 days, whatever they wrote today. (Some write the same request every day.)

**Own scene.** One of their trade not shown in the last 3 days; the trade itself may come back the next day with another scene (today a trade
shown yesterday waits). A scene in a building or a season that is not there is never chosen, as now.

**Same trade twice.** They share one scene, both with name tags, where there is room for a second person at work; a shared scene counts as one
of the 8. Where there is no room (on the walls, in a boat, in a room), the second gets another scene of the trade. So do a third and a fourth,
as long as there is one unseen and a place among the 8 (11 December: 5 guards out of 7 people). Scenes of one trade never follow one another
when others can go between.

**Group.** Everyone else of the day, and those whose trade has no scene free. They stand in a row (or two) in the kingdom, each holding or
doing the work of their trade, as the named builders at a building site do; the camera goes along the row. Each name can be read for at least
1.5 s, and everybody has room of their own: nobody passes through anybody or anything. At least two people: one alone gets a scene even if it
was seen lately. It takes 24; beyond that (never seen so far, the record is 19 with the complaints) the newest wait for the next day and come
first.

**Quiet days.** With fewer than 8 people of the day, older villagers fill the video up to about a minute, chosen by today's rules (never seen
first, the trade out of sight the longest). A visitor in somebody's scene stays possible only for them. A day with nobody at all has the event,
4-6 older villagers, the quiet shot and the close.

### Those who complain ("I can't see myself")
From 26 November to 29 December there were 50 complaints, by 19 people: 11 of them complained more than once, one 16 times. 29 were shown the
same day, 19 within three days, 2 never; 6 had been in the video the day before and missed themselves.
- They are seen **the same day**, always: today some wait up to three days.
- They have the first scenes, as the owner decided on 2026-10-21, but at most 4 of the 8, or a day like 23 December (7 complaints) would leave
  nothing for those who chose a trade. The others are in the front of the group.
- Whoever complained and was only in the group comes first the next day, for up to 3 days, until they have a scene of their own.
- Whoever complains but had a scene of their own in the last 3 days is in the group: they are seen again, and take nobody's place.
- Whoever complains and has no villager yet gets one, as now, and is a newcomer.
- Whoever complains and asks for a trade in the same comments (30 of the 50) is one person, with one scene, in the new trade.
- One who is in the day's event gets their own scene too, as now.
- The narrator does not speak of complaints, and the name is still only read on screen. The line that opens the people's part tells everybody to
  look for their name.

## The tavern and the church
Today one of the two is in about two videos in three. From now on they are never needed:
- Only when three things are true: at least 5 days since the last scene in either; there is room (the plan stays under 75 s with it); nobody
  of the day loses a scene for it. The two take turns, and so do their acts (the wrestling, the choir...). In practice about once a week.
- They never fill a short video: an older villager at work does.
- On a day with an event in the tavern (the hen, the brawl, the pies) or on a whole-video event there is neither.
- An innkeeper, brewer, bard, priest or bishop of the day has their own scene on any day, never only a place in the background.

## Events of several days
Quarrel, merchants, the King's visit, flood, archery, the guards' tournament, the big fish, race, joust, ship, bell, pies, raid, ambush,
treasure, smugglers, Crusade, football, guild contest, riddle, vote, trial, the bandits' camp, the fire and the rebuilding.
- **One part a day, as now.** Two parts never go in one video, however long: the wait for tomorrow is what brings people back. The order, what
  makes a part wait (a calendar day, a new goal, the owner's news or pardon) and the urgent ones do not change.
- **Each part opens its day's video** with its own problem ("They are still trapped underground!"), which tells a new viewer where things
  stand. No summary of the day before.
- **A day's part with an ending** is told in two pieces, the ending at 20-30 s. One with none (a call, an arrival) is one piece, at the start.
- **The calls** ("!join", "!vote", "!answer") are spoken at the start, where nearly everybody still hears them, and stay in the title as now.
- **Those who joined** are in the event itself the next day. One who joined and was not picked is not a person of the day for that alone.
- **"Find out tomorrow":** the event ends on its twist, and the promise is said at the close, over the kingdom from above, so it is still the
  last thing heard: about ten short lines, one for each event that ends so, both versions. The call to action follows.
- **The people of the day** are in every one of these videos. In the days of an event nobody waits any more until it is over.
- **Someone in the event** has no second shot that day, unless they are a person of the day.
- **A wait in between** (the ship, 12 to 17 December): that day has its own story, as now.

### Timed events (from 2 January: the caravan passing, the far traders, the bandits' camp)
The day they begin and, for the camp, the day it ends they are the day's event. On the days between, only the row on the coin card with the
days left, as now. Whoever wrote "!trade" or "!fight" is not a person of the day for that alone. New land found by the Explorers: its two
shots (the place, the King's map) stay one after the other, the map as the ending.

## Whole-video events
Raid, Grand Joust, a villager's day, escape, eclipse, Crusade, ambush, football, guild contest, treasure, smugglers, falconer, lesson.
- They keep their shots and their order. Where a line at the usual pace does not fit, the shot before it is held until the line is said; the
  table's times are the shortest, never squeezed.
- After them come the caravan, the people, the group, the quiet shot and the close, as on any day. For the days that end on a cliffhanger see
  "Events of several days".
- The simulation today shows nobody at work on those days; it now picks the people of the day there too, and the quiet shot.
- Endings written for the end of the video change: the last line of a villager's day, which runs into the first as the video loops, and the
  Grand Joust's, which has no goal or call to action. Action timed on the seconds of the video (the raid's fires) follows its own shot instead.

## The voice and the lengths
- Every line at the narrator's usual pace (`CHATTERBOX_TEMPO`, 1.085), the same for all; nothing raises it.
- A shot begins about 0.2 s before its first word and ends about 0.5 s after its last. Shortest lengths: a person 4 s, a building, a sign or a
  level 3.5 s, a part of an event what its action needs (`split.js`), the group 6 s.
- No shot is silent for more than 1.5 s, and no line runs into the next shot. The events told in several shots or taking the whole video keep
  the silences they were written with: no new lines are written for them, except the promises at the close.
- One or two lines a shot. In one video no wording comes twice, and the people's scenes do not all begin alike: what they are doing (the
  `WORK` pools), a wish granted, a welcome, an apprentice's wait, mixed. Names are still never read aloud.
- **1:30 is a hard limit.** The simulation plans for at most 85 s with estimated lengths (`spokenLength`), before the day is saved, so nobody
  counted as shown is dropped later. To stay inside: first the tavern or church waits for another day (it does not lose its turn), then a second sign waits
  for the next day, then the last of the 8 joins the group (never one of the complaints). If the real voice still passes 90 s, second lines go, never people.
- **1:00 is an aim.** Under it, older villagers are added in the plan; if the real voice ends at 57 s, nothing is stretched.

## Every other case
| Case | Answer |
|---|---|
| No event that day | The video opens on a new building, the caravan or a villager, as now; there is no ending |
| New goal reached | The crier's proclamation is the day's event, as now |
| Many get their trade at once (13 December: 10 prisoners) | Scenes while there are some, the others in the group |
| Trade that does not exist yet | They wait as apprentices: a scene of the trade they want, with the line that says when it comes |
| Knight, Cavalier, noble titles | As now: a guard, or no request |
| Asked again for the trade they have | Counts as a request; after a scene of their own in the last 3 days they come last |
| Several trades in one comment, or two comments | One person, one scene, as the parser decides now |
| Rebels | Only in the pillory or on trial, when their turn comes, as now; no shot for it before |
| Asked for the brawl, the pies, the games | They wait for that event, as now |
| Riddle solved | The winners are in the event. A new Engineer needs no second scene; the workshop is in the news |
| Votes, "!give" | Counted, on the coin card or in the result; no shot, as now |
| Sign bought | Shown the day after, at most 2 a day, as now |
| Someone of the day whose sign or level is shown too | That shot is their own scene: not twice |
| Trade level bought | One a video, the day after (owner 2026-12-16); the others wait up to 14 days, as now |
| New Noble, pardon, news | The day's event with its two shots, as now |
| Building paid by the Treasury | As now, in the news, with the patron's name |
| Someone left the kingdom | The house left behind in the news; with no such shot, one line over the quiet shot |
| Name blocked | Removed before the video, as now |
| Two villagers with the same name | Two people, two tags |
| Name too long or with other letters | Shown as now; in the group the tags are smaller and never cover one another |
| Two crowded days in a row | Whoever was only in the group on the first comes after the people of the second |
| Winter | Scenes of the fields stay out; the group stands on the snow |
| Rain, snow, fog | As now; the group is told by the narrator, so nobody depends on seeing far |
| Night events | Their own light; after them the day's light, and the evening only in the last 9 seconds |
| 25 December, New Year and other fixed dates | The day's event, with the people after it, as on any day |
| Time-lapse, every 30th day (next: day 90) | Stays 30 s, nobody at work; its people and complaints are the next day's |
| "How it works" day | No day of the kingdom; the next one reads both days' comments, so it is often a crowded one: up to 24 in the group |
| The narrator's voice cannot run | The next voice in line, as now, and the lengths follow that voice |
| A part of the video fails on GitHub | Tried again by itself; if it fails again nothing is saved and the day can be run again |
| Upload fails | The day is saved and the video kept, as now |
| GitHub starts late | As now; the video is ready within 3 hours of the start |
| Test renders, previews, a day made again | All use the new length from the starting date, the old one before |
| Drafts | Stay drafts |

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
     (18 December, 6), crowded (29 December, 19 with the complaints), a whole-video event with its people (21 December, the guild contest), a cliffhanger (5 December, the Crusade's quest, 9 requests). Those days are planned again under the new rules, read only: a way to plan
     a saved day again and render it without saving has to be made (`scripts/replan-day.js` only prints). It keeps the story published that
     day and uses the opening of today (the problem, the event in two parts), which some of those days did not have yet.
     Checked in each: length, one pace, every person of the day on screen with a readable name, no line over the wrong shot.
  3. Every row of "Every other case" and every rule on complaints that changes something has a test.
  4. One whole run on GitHub from a separate trial branch, publishing nothing and saving nothing, in under 3 hours.
- Then the owner sees the videos, and on their yes it goes to the main branch.

## Limits and non-goals
- Longer events: the next project. This one must not stand in its way: an event's length comes from its shots and lines, never from a fixed
  second of the video.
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
