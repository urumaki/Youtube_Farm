# Waiting list: when an apprentice's trade arrives (short design)

## Intent
The comments of 2026-11-28..30 show the strongest signal is people who ask every day ("day 27 of asking", the judge for
28 days, the lawyer "since day 4") feeling ignored. Most of them did get their request: they are apprentices waiting for
a trade the kingdom does not have yet (2026-12-02: 10 prisoners, Dungeon at 3,250; 2 judges, Hall of Justice at 3,400 or
the Treasury's 1,000 gold; 10 bards and 8 apothecaries, 5,000). The video never says when the trade arrives. Goal: every
apprentice on screen tells the viewer when.

## Owner's choice (2026-12-02)
Name tag + narrator line, no extra seconds of video (not a dedicated card, not the description only).

## Design
- **Name tag** (`src/render/scene/overlay.js`, `job()`): an apprentice reads `Apprentice Judge · at 3,400` (the
  subscriber count of the tier that unlocks the wanted job, `tierOfJob`). A trade the Treasury already paid for never
  waits (the apprentice is promoted that day), so there is no "funded" case.
- **Narrator** (`src/audio/narration.js`): the apprentice line names the nearest goal instead of only counting:
  "Ten apprentices wait for the Dungeon. It opens at 3,250 subscribers." When the Treasury's current goal is that tier,
  it adds "...or when the Treasury raises 1,000 gold." The count is every apprentice in the state waiting for that tier,
  not only today's requests. The line plays whenever an apprentice is on screen (today it needs a request made today, so
  a long-time asker shown for a complaint got no line).
- Numbers are said aloud; names never (unchanged rule).

## Non-goals
No new card, no change to how requests are granted, no new state field.

## Approaches considered
1. Tag + voice (picked): zero added length, answers the person on screen.
2. A "WAITING LIST" card (~2 s): clearer, but makes the video longer, like the coin card.
3. Description only: no render work, few read it.

## Left to the builder
The goal's spoken name per tier (Dungeon, Hall of Justice, the City of Song's trades), the exact wording variants.
