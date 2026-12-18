# The day's problem opens the video — design (2026-12-18)

## Why
The Shorts stall at about 1,150 views (median of the last 14 daily videos, 2026-12-04 to 12-17). A look at similar channels
suggests that a problem works better than a counter (one big case, Subscity; the cause is not proven). Our own titles that
named the day's event did not do better than the counter ones (median 1,354 against 1,242 since 11-15), so the change must be in
the first seconds, not only in the title. Goal: more people who do not know the channel stay past the first seconds.

## Decided by the owner
- The problem replaces the counter in the title; the day number goes last.
- The first seconds show **only the problem**: no counter, no "1 SUBSCRIBER = 1 VILLAGER", no "IS THIS YOU?".
- One written line for every story, and a few for the calm days, taken from the kingdom's real facts.
- A 14-day trial.

## Approaches
1. **A line written for each story (chosen).** Covers every day, so the trial is clean. Costs the writing of the lines.
2. Reuse of today's titles. Quicker, but many give the ending away and calm days would keep the counter: a mixed trial.
3. As 1, with the solution held until about 22 s. Every story cut again: large. The next step if 1 works.

## What the viewer gets
- **Screen:** the line in capitals, large, at the top of the safe area, from 0 to 2.6 s. The "Day N" line waits until it is gone. The
  villagers' name tags stay. The counter comes back over the wide shot at the end, as today.
- **Voice:** the same line, said at 0 s, in place of the spoken hook (`HOOK_LINES`). In the stories with a script of their own it
  takes the place of the script's first line; the other lines keep their times.
- **Title:** `The prisoners are escaping! — Day 70`. No villager count. A day that calls for `!join` says so, as the owner asked on
  2026-12-04: `The King needs Crusaders! Comment !join — Day 70`.
- **Picture:** the shot of the problem always opens the video. Today the same kind of shot cannot open two days running, so 3
  of the last 6 normal videos with a story opened on the caravan; that rule no longer applies to a story.

## Rules for a line
- True, and visible in the first shot. Never a problem that the video does not show.
- It does not give the ending away.
- One sentence or two very short ones, at most 2.6 s by `spokenLength`.
- Medieval, no magic. A subscriber is never a villain or a victim; no name in the line.

## The lines
| Story | Step | Line |
|---|---|---|
| halloween | | Who are these monsters in the square? |
| newyear | | The year is almost over! |
| bandits | | Bandits at the edge of town! |
| quarrel | quarrel | These two will not stop shouting! |
| quarrel | peace | Are these two still enemies? |
| merchants | arrive | Who are these strangers? |
| merchants | camp | Nobody is sleeping tonight! |
| merchants | leave | The merchants are leaving us! |
| fire | | A house is on fire! |
| rebuild | | The fire left only ashes. |
| wolves | | Wolves at the edge of town! |
| storm | | Run! The storm is here! |
| royal | arrive | The King is here. Is everyone ready? |
| royal | feast | Who can feed a whole royal court? |
| royal | leave | The King is leaving us! |
| pig | | Nobody can catch this pig! |
| flood | rise | The river is about to flood us! |
| flood | recede | Did the sandbags hold? |
| archery | heats | Only one of them can win. |
| archery | final | One arrow decides everything. |
| tourney | round1 | Eight guards. Only one can win. |
| tourney | semis | Four guards left. Who falls next? |
| tourney | final | One bout decides the new Captain! |
| martinmas | | Everyone wants this barrel! |
| christmas | | Christmas Eve, and it is freezing! |
| proclaim | | Everyone stop! The crier has news. |
| bigfish | catch | This fish is as big as a man! |
| bigfish | roast | Who can eat all of this fish? |
| chicken | | A hen is loose in the tavern! |
| windmill | | The windmill is out of control! |
| tugofwar | | Somebody is going into the mud! |
| haycart | | The gate is blocked! |
| snowballs | | Nobody is safe in the square! |
| rebel | | Someone wants to overthrow the King! |
| race | announce | The King needs a new Cavalier! |
| race | results | Only one becomes a Cavalier. |
| joust | announce | Who dares to ride in the joust? |
| joust | results | Only one becomes a Knight. |
| ship | arrive | A strange ship in our harbor! |
| ship | unload | What is inside these crates? |
| ship | leave | Hurry! The ship is leaving! |
| bell | pour | One mistake, and the bell is ruined! |
| bell | cool | Will the new bell even ring? |
| bell | raise | Do not let go of that rope! |
| fogboat | | A fisherman is lost in the fog! |
| census | | How many of us are there? |
| brawl | | A fight in the tavern! |
| pies | announce | Who is hungry enough for this? |
| pies | contest | Who can finish all these pies? |
| regatta | | Three boats. Only one can win. |
| decree | | The King has changed the rules! |
| treasury | | The kingdom needs your gold! |
| raid | attack | The kingdom was attacked tonight! |
| raid | rescue | One of us is still missing! (nobody missing: Three houses burned last night!) |
| dayinlife | | This scholar never stops reading! |
| escape | | The prisoners are escaping! |
| noble | | The King has sent for one of us! |
| news | | What is going on in the kingdom? (one place alone: What is going on in the Mine?) |
| pardon | | The informant lied to the King! |
| falconer | | Will the falcon come back? |
| dream | | The castle is falling down! |
| oath | | No sleep for the new guards tonight! |
| crusade | announce | The King needs Crusaders! |
| crusade | quest | Will the Crusaders ever come back? |
| crusade | home | They are still trapped underground! |
| riddle | announce | Can anyone solve the King's riddle? |
| riddle | answer | Did anyone solve the King's riddle? |
| vote | announce | The King cannot decide! |
| vote | result | The votes are in. Who won? |
| ambush | ambush | The royal cart is in danger! |
| ambush | rescue | Six guards, surrounded by bandits! |
| trial | trial | Who is telling the truth? |
| trial | verdict | Guilty or innocent? |
| eclipse | | Something is eating the sun! |
| football | announce | Reds or Blues? We need players! |
| football | match | Reds against Blues. Who wins? |
| guild | announce | Who is the best craftsman here? |
| guild | contest | Only one becomes Master of the Guild. |
| treasure | breach | What is behind this wall? |
| treasure | tunnel | What is hiding under the kingdom? |
| treasure | gold | They are still trapped underground! |
| smugglers | watch | Someone is out there in the dark! |
| smugglers | chase | The smugglers are getting away! |

Drafts, ready for when the owner approves the story:

| Story | Step | Line |
|---|---|---|
| honeyhunt | | The bees are not happy! |
| lesson | | Who built this kingdom? |
| challenge | letter | Another kingdom challenges our King! |
| challenge | champions | Our champion cannot lose today! |
| duel | | Two knights. Only one can win. |
| armsschool | | These recruits are not ready! |
| sleepyguard | | The guard is asleep! |
| siege | | An army at the gates! |
| seastorm | | One boat is still out there! |
| lastvoyage | | One last voyage for the old fisherman. |
| appletheft | | A thief in the throne room! |

## Calm days (no story)
The first one that is true today and was not the line of the last calm day; the shot it speaks of opens the video.

| When | Opening shot | Line (example) |
|---|---|---|
| a building begins | the building | We still have no Bank! |
| a building is finished | the building | Is the Dungeon ready at last? |
| an apprentice who waits for a trade is on screen | that apprentice | Our judge has no court! |
| fog, rain or snow | the caravan, else the castle | Nobody can see the road today! / Will this rain ever stop? / The kingdom is snowed in! |
| newcomers arrive | the caravan | Five strangers at the gate! / Who are these five strangers? |
| always true | the caravan, else the castle | We are still 140 villagers short! / The kingdom needs 140 more people! (the end says of what: the next goal) |

(Added while building: the sky and the second wordings, in turn, because two weeks simulated gave the same line too often.)

## How it is built
- One new module, `src/sim/problem.js`: the lines, and `problemOf(state, diff)` that returns the day's line and the shot that opens. Title,
  voice and screen all read it, so the three can never differ.
- It starts on a date (`PROBLEM_FROM`, the first daily video after the push). Days before it render as they were published.
- `PROBLEM=1` / `PROBLEM=0` force it in a test render, as `HOOK` does today.
- The 30th-day time-lapse keeps its own title and opening.

## Checks
- Every story and step in `STORIES` has a line (a test fails when a new story has none); every line fits 2.6 s; every title fits
  YouTube's 100 characters.
- A story always opens the video; the calm-day lines follow the facts of the day.
- Days before `PROBLEM_FROM` give the same title and script as now.
- Stills at 0.3, 1.5 and 3 s of a story day, a whole-video story and a calm day.

## The trial
- 14 daily videos with no other change to title, opening or length.
- Compare with the 14 before: median views at 48 hours (public), and "Stayed to watch" (only the owner sees it in YouTube Studio;
  57% on day 35).
- Limits: the trial runs over Christmas and New Year, and the Sundays of 11-22, 12-06 and 12-13 fell to 200-290 views for
  reasons we do not know. Only a clear change counts.

## Not included
The solution held to the end (approach 3), new stories, changes to the gold or the end card, the forest, the expedition.
