# Trade levels — design (owner 2026-12-02)

## Why
Gold (coins.js) has two uses today, `!give N` and `!buy sign`. Neither depends on the villager's job. The owner wants gold
to make each trade grow in a way the viewer can see: "10 levels for every job ... you must notice the difference between
one job and another. For the fisherman, the boat or the gear gets better at every level." Viewers comment to earn gold,
spend it on their villager's trade, and see it in the next videos. That gives a reason to comment every day for a long
time. The owner also asked to improve the existing work scenes while doing this.

## Decided by the owner (2026-12-02)
- 10 levels for every job. Level N costs N x 100 gold (100, 200 ... 1,000; 5,500 for all ten).
- Level 10 must take at least ~1.5 years of comments: +10 gold a video, still once per video however many comments
  (done: commit f3612d1).
- Approach A: each job has its own ten pieces, added to its own work scene, built in waves; new animations where a piece
  needs one; the existing scenes of each wave get improved in the same wave.

## Goals
- `!upgrade` in a comment buys the villager's next level.
- Each level adds or replaces one visible thing, specific to the trade, in that villager's work scene. Level 10 is the
  crowning piece. Two trades never share a ladder.
- The name tag shows the level ("FISHERMAN · LV 4").
- The day after a purchase, a short shot shows the new piece arriving (like the sign's shot).
- Every existing work scene of a wave gets a polish pass.

## Non-goals
- No buying of jobs, titles, ranks, houses or plots. Trade titles stay the owner's (scripts/title.js).
- No trading gold between commenters. No levels for villagers without a commenter.
- No change to the population, tiers or jobs: levels are looks only.

## Anti-goals
- Comment text stays untrusted: one fixed regex for `!upgrade`, nothing else from the comment is kept.
- Medieval only, nothing magic, nobody hurt. No crowns, thrones, coats of arms of a royal house, or noble insignia in a
  ladder. A level is not a rank: the tag says "LV 4", never "Sergeant".
- Stable world: no plot, house or building moves. Pieces live inside the work scene's own space.
- No level makes a scene clip (tests/clip.test.js must pass at every level).

## Rules
- Command: `!upgrade` (case-insensitive, `/(^|\s)!upgrade\b/i`, `requests.js upgradeFromText`). Only from a commenter with
  a villager. Buys one level a day at most. Buys only when the commenter has the full price (never on credit, never
  partial). At level 10 it does nothing.
- Price: `levelPrice(n) = 100 * n` for level n (`src/sim/levels.js`, new). `LEVEL_MAX = 10`.
- Stored on the villager: `names[id].level` (0 or absent = none), `names[id].levelDay` (the day of the last purchase).
- The level belongs to the villager, not the job. After a job change the villager shows the same level of the new job's
  ladder.
- An apprentice shows the ladder of the trade they wait for (their shot already shows that trade: `cue.job`).
- A titled villager (Potato Merchant) keeps their goods; the level adds to them.
- `diff.levelsBought`: [{ id, level }] today. `diff.levels`: the purchase shots to show today, from the day after, at most
  2 a day, shared with the signs (signs first). Claude's call: about 1,170 wallets hold 100 gold or more, so the first days
  bring far more level-1 purchases than 2 shots a day can show. The levels queue picks the highest level first (rarer, a
  bigger piece), then the oldest purchase; a purchase not shown within 7 days leaves the queue (its piece still shows in
  every video of that villager). Cost if wrong: some early buyers never get their own shot.
- Owner 2026-12-02 (approving the design): the worn pieces (W) of a villager's level show in the stories too (joust,
  crusade, trial, the casts of every story): a named villager in a story wears what their level gives them (helmet,
  apron, hat, tool), as in their work scene. A story's own costume (the joust's plate, a Crusader's armour) wins over a
  piece it would hide. Set pieces (S) stay in the work scene.
- Jobs whose wave has not landed yet: the purchase still works (gold, tag). No shot until the job has its ladder; then the
  shot comes in the usual queue.

## On screen
- **Name tag:** `tagSub` gets " · LV n" after the job (or title) when n >= 1, before the gold.
- **The work scene:** `buildWorkScene({... level})`. Each job has a ladder `LADDERS[job] = [10 piece builders]`. Pieces
  1..level are built, in order. A later piece may replace an earlier one (the rowing boat is replaced by the sail boat):
  the ladder says which (`replaces: k`). Pieces are of two kinds:
  - worn or carried (W): on the worker's rig (tool, hat, apron, armour, a dog at heel). Shown in every scene of that job,
    shared places included (the walls, the cathedral, the court, the mine gallery, the dungeon);
  - set (S): props in the work scene's own space. Shown only in the job's croft or shop scenes.
- **The purchase shot (~3 s, `stories/level.js`):** the villager at work in their scene, a neighbour (or a cart) brings
  the new piece and sets it down or hands it over; the villager tries it, two neighbours clap. A card: "LEVEL 4" and the
  piece's name ("A sail boat"). The narrator: "A fisherman got a sail boat!" (never the name). Title of the day when it is
  the day's best moment: no (signs do not either).
- **New animations:** where a piece needs one (the dog trots after the guard, the ox pulls the plough, the boat rows out,
  the helper works the bellows). Listed in the ladders with (A).
- **Scene polish (each wave):** every work scene of the wave's jobs gets at least one secondary motion besides the main
  loop (a glance, a pause, a second task, ambient life), a richer set where it is bare, and a stills check.

## Waves
Order by how many named villagers have the job (state 2026-12-02).
1. guard (284), blacksmith (65), farmer (40), baker (33), merchant (30), fisherman (28); plus the command, the tag, the
   shot, the apprentice rule.
2. physician (26), taxcollector (22), jester (21), carpenter (21), innkeeper (18), beggar (18), priest (15),
   stonemason (14).
3. scholar, hunter, executioner, miner, cook, crier, shepherd, engineer, beekeeper, peasant.
4. tailor, stablehand, bishop, woodcutter, librarian, fletcher, teacher, astronomer, philosopher, ratcatcher, tanner,
   butcher, cobbler, adviser, barber.
5. Every other job (toolsmith, brewer, miller, sailor, knight, warrior, cavalier, bard, apothecary, potter, cooper, weaver,
   bellfounder, clockmaker, chronicler, falconer, chimneysweep, spy, messenger, sweeper, diplomat, physicist, judge,
   bailiff, prisoner, weirdo, reeve, mayor, admiral).
Each wave ships on its own: tests green, stills for the owner (every job of the wave at levels 0, 3, 6 and 10).

## The ladders
(W) worn or carried, shown everywhere; (S) set in the job's own scene; (A) needs a new animation; (r k) replaces piece k.
Wave 1 in full; the rest as the plan for later waves (the builder of each wave may refine a piece, keeping its idea).

- **guard:** 1 spear with a pennant (W), 2 round shield painted in the kingdom's colours (W), 3 steel helmet (W), 4 mail
  shirt (W), 5 tabard with the kingdom's banner (W), 6 sword at the belt (W), 7 plume on the helmet (W), 8 a guard dog at
  heel (W, A), 9 cloak (W), 10 full plate armour, `plateArmor` (W, r 4).
- **blacksmith:** 1 a new anvil (S), 2 riveted leather apron (W), 3 a rack of tongs and hammers (S), 4 a stone quenching
  trough (S), 5 a grindstone worked by foot (S, A), 6 a rack of finished blades and horseshoes for sale (S), 7 an
  apprentice at the bellows (S, A), 8 a timber forge roof over the scene (S), 9 a horse waiting to be shod (S, A),
  10 a suit of armour on a stand, his masterpiece (S).
- **farmer:** 1 a new hoe or scythe (W), 2 straw hat (W), 3 hens pecking (S, A), 4 a wheelbarrow (S), 5 a scarecrow (S),
  6 haystacks (S), 7 two pigs in a pen (S, A), 8 an ox and plough (S, A), 9 a small barn (S), 10 a harvest wagon piled
  high with a farmhand loading it (S, A).
- **baker:** 1 a new peel (W), 2 floured apron and cap (W), 3 a shelf of loaves (S), 4 baskets of rolls (S), 5 a second
  kneading trough (S), 6 pies and cakes on the counter (S), 7 a helper shaping loaves (S, A), 8 a double oven (S, r of the
  oven; built as a handcart of loaves, 2026-12-02: no room for an oven in the bakehouse camera's view), 9 strings of pretzels hung from the beams (S), 10 a tall celebration cake on a stand (S).
- **merchant:** 1 brass scales (S), 2 a striped awning (S), 3 more crates of goods (S), 4 bolts of cloth on a rack (S),
  5 a donkey with packs (S, A), 6 a second table (S), 7 spice jars and a tasting bowl (S), 8 a covered wagon and horse
  (S, A), 9 a helper calling to customers (S, A), 10 a hanging shop sign and banner over a stall twice as large (S).
- **fisherman:** 1 a better rod (W), 2 a wicker creel (W), 3 waders and a wide hat (W), 4 a net drying on poles (S),
  5 a rowing boat (S, A), 6 a sail boat (S, A, r 5), 7 a fish-smoking rack (S), 8 a helper hauling nets (S, A), 9 his own
  jetty (S), 10 a fishing cog with a red sail (S, A, r 6).
- **physician:** 1 a leather bag (W), 2 a long robe and cap (W), 3 a shelf of jars (S), 4 a mortar and pestle in use (S, A),
  5 a herb-drying rack (S), 6 a cot for patients (S), 7 a booth with a canopy (S), 8 an assistant grinding herbs (S, A),
  9 a book of remedies on a lectern (S), 10 a small apothecary house front with a painted sign (S).
- **taxcollector:** 1 an abacus (W), 2 a ledger (W), 3 a coin chest (S), 4 a counting table with a green cloth (S),
  5 a feathered hat (W), 6 a guard escort (S, A), 7 a strongbox with three locks (S), 8 a clerk writing (S, A), 9 a mule
  carrying sacks of coin (S, A), 10 a cart of coin sacks with two guards (S, A).
- **jester:** 1 bells on the hat (W), 2 juggling balls (W, A), 3 a motley suit in brighter colours (W), 4 a fool's stick
  (W), 5 a little drum (S), 6 a painted backdrop (S), 7 a trained dog doing tricks (S, A), 8 a stilt walker friend (S, A),
  9 a small stage of planks (S), 10 a puppet booth with a striped curtain (S).
- **carpenter:** 1 a new saw (W), 2 a tool belt (W), 3 a sawhorse (S), 4 a stack of planks (S), 5 a lathe worked by foot
  (S, A), 6 a finished chair and table (S), 7 an apprentice planing (S, A), 8 a crane for beams (S), 9 a cart of timber
  (S), 10 a half-built house frame (S).
- **innkeeper:** 1 a clean apron (W), 2 a tray of tankards (W), 3 new barrels (S), 4 a bench and table outside (S), 5 a
  hanging inn sign (S), 6 a serving maid (S, A), 7 a roasting spit (S, A), 8 a lantern-lit awning (S), 9 a minstrel
  playing (S, A), 10 a fine two-storey inn front with flowers (S).
- **beggar:** (comic) 1 a blanket (W), 2 a wooden bowl (W), 3 a patched hat (W), 4 a stray dog friend (S, A), 5 a straw
  mattress (S), 6 a little roof of sticks (S), 7 a cooking pot on a fire (S, A), 8 a rocking chair (S, A), 9 a potted
  flower and a doormat (S), 10 a tidy hut with a sign "COME IN" (S).
- **priest:** 1 a rosary (W), 2 a new stole (W), 3 candles on a stand (S), 4 a lectern with a big book (S), 5 a bell on a
  frame (S, A), 6 a flower garden (S), 7 an altar boy (S, A), 8 a stone wayside shrine (S), 9 stained glass on a frame
  (S), 10 a small chapel front with a bell tower (S).
- **stonemason:** 1 a new chisel and mallet (W), 2 a leather apron (W), 3 a stack of dressed blocks (S), 4 a mason's
  bench (S), 5 a carved column (S), 6 a hoist with a pulley (S, A), 7 an apprentice carrying stone (S, A), 8 a statue
  half-carved (S), 9 a carved archway (S), 10 a finished statue on a plinth (S).
- **scholar:** 1 spectacles (W), 2 a quill and inkpot (W), 3 a pile of books (S), 4 a globe (S), 5 a map on an easel (S),
  6 a hourglass and astrolabe (S), 7 a student taking notes (S, A), 8 a tall bookcase (S), 9 a chalkboard of sums (S),
  10 a scriptorium desk with a hanging lamp (S).
- **hunter:** 1 a better bow (W), 2 a fur cap (W), 3 a hunting horn (W), 4 a hound (S, A), 5 a quiver of fletched arrows
  (W), 6 a game rack (S), 7 a second hound (S, A), 8 a hide-tanning frame (S), 9 a horse (S, A), 10 a hunting lodge front
  with antlers (S).
- **executioner:** (comic, nobody hurt) 1 a black hood with a feather (W), 2 a sharpening stone (S), 3 a pumpkin to chop
  (S), 4 a striped tent (S), 5 a crowd rope (S), 6 a drummer (S, A), 7 a stack of firewood he splits (S, A), 8 a cart of
  melons (S), 9 a bench for the audience (S), 10 a garden of prize pumpkins (S).
- **miner:** 1 a better pick (W), 2 a helmet with a candle (W), 3 a cart on rails (S), 4 a lantern on a post (S), 5 a
  pony pulling the cart (S, A), 6 timber props (S), 7 a second cart (S), 8 a crystal seam in the wall (S), 9 a windlass
  with a bucket (S, A), 10 a cart full of gold ore (S).
- **cook:** 1 a new ladle (W), 2 a tall cook's cap (W), 3 a spice shelf (S), 4 a second pot (S), 5 a roasting spit (S, A),
  6 strings of sausages and garlic (S), 7 a kitchen boy chopping (S, A), 8 a bread oven (S), 9 a long serving table (S),
  10 a feast table with a roast boar (S).
- **crier:** 1 a bigger bell (W), 2 a scroll with a seal (W), 3 a feathered hat (W), 4 a wooden dais (S), 5 a banner pole
  (S), 6 a drummer (S, A), 7 a notice board (S), 8 a trumpet (W, A), 9 a crowd that listens (S, A), 10 a covered stand
  with flags (S).
- **shepherd:** 1 a crook (W), 2 a cloak (W), 3 a sheepdog (S, A), 4 more sheep (S, A), 5 a flute (W, A), 6 a hurdle pen
  (S), 7 lambs (S, A), 8 a shepherd's hut on wheels (S), 9 a second dog (S, A), 10 a shearing frame with wool sacks (S).
- **engineer:** 1 a set square and compass (W), 2 rolled plans (W), 3 a drawing table (S), 4 a model catapult (S), 5 a
  pulley crane (S, A), 6 a water wheel model (S, A), 7 an assistant (S, A), 8 a big trebuchet frame (S), 9 a bridge model
  (S), 10 a working clock tower model (S, A).
- **beekeeper:** 1 a veil hat (W), 2 a smoker (W), 3 more skeps (S), 4 honey jars on a shelf (S), 5 a flower bed (S),
  6 a honey press (S, A), 7 wax candles on sale (S), 8 a helper (S, A), 9 a little roof over the skeps (S), 10 a stall
  of honey cakes and candles (S).
- **peasant:** 1 a better spade (W), 2 a straw hat (W), 3 a goat (S, A), 4 a vegetable patch (S), 5 a water butt (S),
  6 geese (S, A), 7 a wattle fence (S), 8 a donkey (S, A), 9 a lean-to shed (S), 10 a cottage garden with an apple tree (S).
- **wave 4 and 5 jobs:** each gets its own ten, built by the same pattern: levels 1-2 a better tool and garment (W),
  3-6 the trade's set grows (S), 7-8 a helper or an animal at work (S, A), 9 the work place gets a roof, a stall or a
  front (S), 10 the trade's masterpiece on show (S). The plan of each wave writes them out and the owner sees them before
  they are built. The prisoner (comic, by their own request) gets cell comforts: a pillow, a rug, a plant, books, a cat,
  a lamp, an armchair, a tea set, a painting, a little chandelier of candles.

## Tests
- Unit (`tests/levels.test.js`): `upgradeFromText`; price; one level a day; never on credit; nothing past 10; level kept
  across a job change; signs and levels share the 2-a-day queue; the tag says "LV n".
- Clip: `tests/clip.test.js` runs every work scene at level 10 too (and at the level where a piece is replaced).
- Stills: a `--level N` render flag (and `--gallery "fisherman@6"`), and the purchase shot with `--story level`.

## Left to the builder
- The exact model of each piece, its colours and place in the scene, within the job's scene space.
- How a piece is told to the shot (its name for the card).
- The polish of each existing scene, judged on stills.
