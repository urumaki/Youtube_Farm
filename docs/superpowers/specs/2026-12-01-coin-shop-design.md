# Coin shop — design (owner 2026-12-01)

## Why
Gold coins (2026-11-25) were made so commenters come back. Viewers see their gold on their name tag, but nothing uses it. In
the comments of days 44-46, 5-6 people asked how to spend it: buying the mine, investing in the empty house, starting a
business, helping build the observatory. Coins that do something on screen give a reason to comment every day. The
population has stalled at about 3,210, and the next goals (the Dungeon at 3,250, the Hall of Justice at 3,400) are far off.
The judges and the would-be thieves have been asking for weeks.

## Goals
- Two ways to spend gold, both seen in the video:
  - `!give N`: a donation to the Kingdom's Treasury, which builds the next goal's building before its time;
  - `!buy sign`: a sign with your name at your house's gate.
- Earning: +5 gold per video commented (was +1).
- Tell people how coins work: a Treasury decree on the launch day, a daily coin card near 0:23, the video description, and a pinned comment.

## Non-goals (for now)
- No stall, banner, house upgrade, moving into an empty house, or owning the mine. They can come later if this works.
- No trading gold between commenters. No gold for replies (only top-level comments count, as now).

## Anti-goals
- Comment text stays untrusted: only fixed regexes read the command, and only the number and the item are kept.
- No royal or noble titles for sale. A sign shows the name, never a title ("NOBLE" stays the owner's alone).
- Stable world: no plot or building moves. A funded building stands where its goal would have put it.
- Names are never read aloud.

## Approaches considered
- A, personal goods only (sign, banner, stall): personal, but a new model and a new shot for each item.
- B, donations only: one shot, collective; less personal.
- **C, donations plus the sign (owner's pick):** one collective sink that answers "help build / invest / buy the mine", plus
  one personal item that reuses the Noble's sign (`plaqueTexture`) and its gate shot.
- What donations build (owner's pick): the next goal's building, early. The other options were speeding up the
  2-4 day building sites (too small an effect, and often there is no site) and new public works (a new model each).

## The design
**Earning.** `payComment` gives +5 instead of +1 from the first run after this ships. Past balances stay as they are.

**Commands** (`src/fetch/comments.js`, fixed regexes in `requests.js`, top-level comments only, from a commenter with a
villager):
- `!give 20`, `! give 20`, `!give20`: 1 to 9999. A donation of more gold than the giver has gives everything they have.
- `!buy sign` (also `!buy a sign`): 60 gold. Once per villager; a second buy does nothing. Not enough gold: nothing happens.
- Spent in comment time order within a run. Gold never goes below 0.

**Treasury** (`state.treasury = { target, raised, givers: { authorId: gold } }`):
- The first target is the Hall of Justice (owner 2026-12-01: the commenters have asked for the court for weeks, and the
  Dungeon comes anyway at 3,250). After it comes the lowest tier not reached or funded yet that has a building with a
  model: the Dungeon (unless the population got there first), the Bank, the Baths...
- Price: 1,000 gold for the first funded goal, +500 for each one after.
- When `raised` reaches the price:
  - the tier's buildings join `buildQueue` with tier `funded` and begin like any goal's;
  - the tier's jobs become available by request (`availableJobs` also takes the funded tiers);
  - the tier itself is not unlocked, so `jobFor` and existing villagers do not change.
- When the population later reaches that tier, it unlocks as normal. Its building is already there, so it is not queued
  again.
- The top giver's name goes on a plaque on the building (`plaqueTexture('PATRON', name)`).
- Then the treasury moves on to the next goal.

**Sign** (`names[id].sign = day`): stands at the gate of the buyer's house in every video from then on. On the day after
the buy, up to 2 buyers get the Noble's gate shot (`stories/manor.js` pattern, a plain house instead of a manor): the camera
on the sign with "HOME OF" and the name, pulling back to the house, the villager waving. Buyers beyond 2 wait their turn.

**In the video:**
- A coin card, about 2.5 s around 0:21-0:24, over the shot then on screen:
  - a gold coin and "Treasury: 340 / 1,000 for the Hall of Justice";
  - "comment !give 20 to build it now";
  - "!buy sign 60".
- One narration line on card days, rotated with the routine lines:
  "Comment exclamation mark give and a number, and your gold builds the Hall of Justice sooner."
- The day a funded building opens, the opening shot shows the patron's plaque and the line "Paid for by N villagers!".

**Explaining the coins** (owner 2026-12-01: nobody was ever told how the coins work). Four places, each saying how to
earn and how to spend:
1. **The launch day, the Treasury decree.** A story read once, on the first run with the shop (`once: true`, like the
   Tournament's `decree`: the crier's dais of `proclaim.js`, named villagers in front, today's commenters first). It shows
   three cards, one at a time:
   - "The Royal Treasury opens!";
   - "+5 gold for every video you comment on";
   - "!give 20: build the Hall of Justice sooner · !buy sign: your name at your gate (60 gold)".

   Narration: "Hear ye! Your gold is on your name tag. Comment on a video, earn five more. Give it to the Treasury, and the
   kingdom builds sooner!" Title: "Day N: The Royal Treasury opens 🪙 ...".
2. **Every day, the coin card** at about 0:21-0:24 (above). It gets a first line, "+5 🪙 for each video you comment on".
3. **The video description** (`src/publish/index.js`), on every video: "🪙 Your gold is on your name tag: +5 for each video
   you comment on. Comment !give 20 to build the next building sooner, !buy sign (60) for a sign with your name at your house."
4. **A pinned comment**, written by the owner by hand, with the same text as the description. Claude drafts it; the owner
   posts and pins it.

**Test renders:**
- `--treasury 940/1000` sets the treasury, to check the card.
- `--story sign` shows the sign shot.

## Left to the builder
- Exact card layout and timing, within the shot that holds about 0:21-0:24.
- Where the sign stands on each house kind (the gate, or beside the door when the house has no garden).
- Narration wording, within the routine-line rotation (`docs/superpowers/specs/2026-11-25-narration-rotation-design.md`).

## Calls I made (the owner can change them)
- Past balances keep their +1s.
- Prices: sign 60; the first goal 1,000, then +500 each.
- Order of funded goals: the next one by population (the Dungeon before the Hall of Justice).
- Phase 1 has no ribbon ceremony: the plaque and a line of text.
