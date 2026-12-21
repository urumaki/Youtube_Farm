# The map, the fog and the Explorer — design (2026-12-19)

Piece 1 of 4 of "the world around the kingdom" (owner 2026-12-18). Each later piece gets its own design:
2. **The monthly quest:** odds of success on screen, raised by `!join` and gold; it can fail.
3. **The neighbours:** villages to help and then annex, nomads who camp and trade, a rival kingdom.
4. **The management game:** food, wood, stone and iron from the lands discovered.

## Why
The owner wants a large step forward in the kingdom's view: a world around it, discovered slowly, in the spirit of Bannerlord,
and a kingdom that plays more like a management game. Subscribers grow the city, but slowly (3,200 to 3,260 in 26 days), so
something else must move the world outside. Reading of the goal (ours, not corrected by the owner): a reason to come back every
day, even while the subscribers stand still.

## Decided by the owner
- A new job, the Explorer. A map of the surroundings under a fog of war. Slow progress and expansion.
- The **comments** move the world outside; the subscribers grow the city.
- The map is in the video **only on the day a zone is discovered**.
- No guaranteed discovery: without comments the Explorers stand still (a zone every 10 days at the latest was proposed and taken out).
- The Explorer **hands the parchment to the King**, and the camera zooms into it: the parchment becomes the map.
- The map is **drawn**, and each zone is a **set of its own** outside the world, as the Crusade's country is.

## Proposed by us, approved by the owner on 2026-12-19
100 miles a zone, 1 mile a commenter, 3 for an Explorer, the direction chosen with commands, the first eight zones, the
Explorer by request only, the dates.

## Goals, non-goals, anti-goals
- **Goals:** every comment counts and people can see it; a discovery about every four days; a map that fills up.
- **Non-goals:** the monthly quest, odds, annexing, trade, resources, a rival kingdom; discovered places visible from the town;
  trade levels (`!upgrade`) for the Explorer (added 2026-12-20, after the owner confirmed our choices).
- **Anti-goals:** progress that needs a command (the Treasury got 3 gold of 1,000 that way); anybody named lost or hurt;
  a map too small to read on a phone; magic or monsters.

## Constraints
- Nothing here shows before **2027-01-02**: until then the 14-day trial of the opening allows no other change. Miles, the
  directions and the Explorer job all start that day. Before it the Explorer's words ask for nothing, as today.
- The rules in `CLAUDE.md` hold. From a comment only these are kept: that its author commented, and the direction.
- Same state and same comments give the same day (seeded, no `Math.random()`).

## Approaches
1. **A drawn map and separate sets (chosen by the owner).** Quickest. The town's own panorama stays as it is.
2. Real zones on the land round the town, seen from afar every day once discovered. More work for each zone, longer renders.
   This was our recommendation; a later piece can still do it for a single zone.
3. Only a flight from above, the clouds opening on the real land. Most work: the land is bare from that height.

## How it works for the viewer
**Miles.** Each person who commented since the last video is 1 mile, with or without a villager, whatever they wrote; several
comments count once. A commenter whose villager is an Explorer is 3 miles. Blocked authors count nothing. With today's comments
(median 24 people a video) a zone takes about four days.

**Discovery.** At 100 miles the next zone is discovered; miles over 100 go to the next one. There is no other way to discover a
zone: with few comments it takes longer.

**Direction.** `!north`, `!east`, `!south`, `!west` anywhere in a comment. One vote a person for each zone, the last one
counts. On the day of the discovery the most voted direction with a zone left wins. On a tie, or with no votes, the King decides
(seeded). Votes then start again. Once a direction has no zone left, its command does nothing and is no longer shown.

**Other days.** One line on the coin card: `Explorers: 63/100 miles · every comment is 1 mile`. Nothing else changes.

**Discovery day.** The discovery is the day's story:

| Shot | Seconds | What is seen |
|---|---|---|
| The place | about 6 | Up to four Explorers with name tags reach the zone and find its landmark |
| The throne room | about 3 | One of them, with a name tag, kneels and hands the rolled parchment to the King, who opens it |
| The map | about 4 | The camera zooms into the open parchment until it fills the frame, with no cut to be seen: it is the map. The fog over the zone burns away, its drawing and name appear |

The map is last. Its caption: `Where next? !north !east !south !west`, with only the directions left. The rest of the video is as
on any story day: the length does not change.

```
 +-----------------------------+
 |  ░░░░░░  /\/\  ░░░░░░░░░░░  |   ░ fog
 |  ░░░░  watchtower  ░░░░░░░  |
 |  ░░░░     |        ░░░░░░░  |
 |  ░░░~~ [ KINGDOM ] ░░░░░░░  |   the kingdom, wall and river
 |  ░░░░ ~~~~~~~~~~~~~~~~~ ░░  |   as in the real town
 |  ░░░░░░░░░░░░░░░░░░░░░░░░░  |
 +-----------------------------+
   Where next? !east !south !west
```

## The Explorer
- Asked for in a comment, as the other trades by request; never drawn, so no villager changes job.
- Words: explorer, pathfinder, trailblazer, adventurer, cartographer, map maker, esploratore, cartografo. "Scout" stays a guard,
  as today.
- Looks: a hooded travel cloak, a satchel, a walking staff. Three scenes at home: draws a map at a table, packs a mule, studies the road from
  a hill with a hand over the eyes. No spyglass (not medieval).
- Cast of a discovery: the Explorers who commented since the last discovery, then the others, the least recently shown first.
  Empty places go to nameless hooded explorers, so the first discovery works with no Explorer in the kingdom.

## The first eight zones
In each direction the first zone comes before the second. Together about a month of discoveries.

| Direction | Zone | What they find | Opening line (title and voice) |
|---|---|---|---|
| north 1 | The Old Watchtower | a ruined tower on a ridge, an old banner | Who built this tower? |
| north 2 | The Snow Pass | a pass between peaks, a shrine half under the snow | Is there a way through? |
| east 1 | The Great Forest | an oak as wide as a house | How old is this tree? |
| east 2 | The Nomad Camp | round tents, horses, cooking smoke; the nomads wave | Who lives out here? |
| south 1 | The Silver Lake | a lake at dawn, an old boat on the shore | Whose boat is this? |
| south 2 | The Fishing Village | a few huts and nets, the first neighbours | We are not alone! |
| west 1 | The Standing Stones | a ring of great stones in the grass | Who put these stones here? |
| west 2 | The Broken Abbey | roofless arches, ivy, a bell in the grass | What happened to this abbey? |

People met are friendly. They have no names and nothing to trade yet: that is piece 3.

When all eight are found, the miles stop, the line leaves the coin card and the commands do nothing, until new zones exist.
New zones are added at the end of a direction and never move an old one.

## Place among the stories
- A due discovery comes after what the owner set, calendar days, new goals, a Noble, news, a pardon and the next step of a story
  already begun; before the rebel and the stories drawn by chance.
- Never on a time-lapse day. A discovery that has to wait happens on the first free day, and miles go on counting.
- At most one discovery a day.

## What the kingdom remembers
The miles, the day of the last discovery, the votes for the next direction, and the zones found with their days. An older saved
kingdom starts with none. The map is drawn only from this, so any saved day can be rendered again.

## Checks
- Miles: one a person, three for an Explorer, a blocked author none, the rest carried over; no comments, no discovery.
- Directions: the last vote counts, ties, no votes, a direction used up, "north" without the mark is no vote.
- Nothing before 2027-01-02. No discovery on calendar or time-lapse days; a waiting one happens on the next free day.
- The job words; "scout" still asks for a guard; no existing villager changes job.
- A month simulated with 24 commenters a day: about seven discoveries, no zone twice.
- A test render of any zone, with and without named Explorers; frames of the zoom one after another, to see no jump; stills of all eight and of the map with 1, 4 and 8 zones, read at
  phone size.

## Left to the builder
The drawing style of the parchment, cameras, the sets' details, the narration's other lines, and how the code is divided.

## Order of work
1. Miles, directions, saved state and the line on the coin card. 2. The Explorer. 3. The map. 4. The first zone of each
direction, as any of them can be voted first. 5. The second zones.

Steps 1 and 2 are needed by 2027-01-02. At today's pace the first discovery comes about 2027-01-06, so steps 3 and 4 are needed by
then, and step 5 by about 2027-01-10. The eight zones last until early February: piece 2 or 3 should be ready by then.
