# Timed events and more fixed places — design (2026-12-19)

Owner 2026-12-19: "Fai in modo che esistano eventi a tempo (creane alcuni come carovana di passaggio o traders e campo di banditi) e
luoghi fissi come rovine, villaggi ecc." It builds on `2026-12-19-exploration-map-design.md`. The owner was away: everything below the
first heading is **our call**, to be corrected by the owner.
**Confirmed by the owner on 2026-12-20** ("implementa le tue scelte").

## Asked by the owner
- Events that last some days and then are over: a passing caravan or traders, a bandit camp.
- Fixed places, such as ruins and villages.

## Fixed places
Four more zones, the third of each direction, discovered and drawn on the map like the first eight, and there for good:

| Direction | id | Name | What they find | Opening line |
|---|---|---|---|---|
| north 3 | `hillvillage` | The Hill Village | stone huts with turf roofs on a slope, sheep, two nameless shepherds waving | There are people up here! |
| east 3 | `lostcity` | The Lost City | broken columns, half an arch, a fallen stone head, ivy | Who lived here? |
| south 3 | `millvillage` | The Mill Village | two windmills turning over wheat, cottages, nameless villagers waving | Whose windmills are these? |
| west 3 | `fallenfort` | The Fallen Fort | a burnt palisade and a broken gate on a mound, rusty shields | Who lost this battle? |

Twelve zones last about seven weeks at today's pace.

## Timed events
One at a time, only from 2027-01-02 and once a zone has been found. A new one begins at least 6 days after the last one ended, on the
first free day (after a discovery, before the rebel and the stories drawn by chance). The kind is the one seen the longest time ago (a tie: seeded).

| id | What | Comments count for | What the commenters do |
|---|---|---|---|
| `passing` | A merchant caravan stops on the road | 3 days | `!trade`: 20 gold, once a person |
| `traders` | Traders from the far lands lay their goods on the grass | 3 days | `!trade`: a bargain of 10, 15, 20, 30 or 40 gold, seeded, once a person |
| `banditcamp` | Bandits camp by the road | 4 days | every commenter is 1 strength a day, `!fight` makes it 3; 110 strength drive them out |

- Day 0 is the story that opens it. The comments of the next 3 (or 4) videos count; the coin card shows one line with the days left.
- The caravan and the traders leave without a story. The camp has an end: on its last day, or the first free day after it.
  **Won:** the camp is taken, the bandits run, everyone who wrote `!fight` gets 25 gold. **Lost:** the fighters find the fire cold and the
  camp empty, the bandits got away. Nobody is hurt, nobody named is a bandit, no gold is lost.
- A command needs a villager only for the gold. From a comment only these are kept: that its author commented, and the command (`PRIVACY.md`).
- The event is drawn on the map, on the road to the zone nearest in time found, if the map is shown while it lasts.
- `!trade` and `!fight` ask for no job and no tavern brawl.
- Progress must not need a command (the Treasury got 3 gold of 1,000 that way): plain comments alone almost take the camp.

## State
`state.happening = { id, from, until, near, strength, done: [author ids] } | null`, `state.happenings = { last, log: { [id]: day } }` (`last`: the day the last one ended).
A day planned again starts from `diff.happeningBefore`, as `diff.exploreBefore`.

## Video
- **Opening shot** (8 s): the place, up to four named villagers (Explorers first, then the ones who commented last) looking at it, a caption with the command and the days.
- **The camp's end** (9 s): up to six named fighters, the ones who wrote `!fight` first, then guards.
- Length of the video, opening line and title follow the rules of the other stories.

## Not here
Prices that change, goods, villages that join the kingdom, odds shown on screen: pieces 2 to 4 of the world.
