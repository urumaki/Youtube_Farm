# Subscriber Kingdom — features and owner decisions

The detail behind `CLAUDE.md`: every feature as built, with the owner's decision and date, the files and names
in the code, and the command to test it. Moved out of `CLAUDE.md` on 2026-10-27 so it is read only when needed.
Add new owner decisions here.

## Scripts
- `node scripts/thumbnail.js [--job guard] [--title "IS THIS YOU?"] [--sub ...] [--phase 0.25] [--weather clear]` — the video's
  thumbnail (owner 2026-10-26, `thumb` in `main.js`): the latest saved day, the castle seen from the market square, a
  villager waving in the foreground cut off at the waist, the name tag above them blurred (nobody can read the name), a
  short title; `output/thumbnail_<date>.png`, 1080x1920, read only.
- `node scripts/map.js` — map of the town from above (`output/map.png`): houses by storeys, free plots,
  fields, the Second Wall with gates, buildings standing / going up / still to come with their goal.
- `node scripts/zfight.js [building ...]` — owner 2026-11-07 (walls and the blacksmith's water flickered): lists the faces
  of the buildings that lie in one plane with another part's face and overlap it (z-fighting). Since then every part a
  `Builder` (kit.js) or a house's `Parts` (houseKit.js) takes is grown by a few millimetres round its middle, a different
  amount for each of seventeen parts in turn (`unfight` in kit.js, 3 to 43 mm), so no two faces stay in one plane: from
  over 400 shared faces to 16 small ones (iron bars of one material). The blacksmith's quench trough is now four plank
  sides and a bottom with the water below the rim (`work.js` `quench`), and the chapel's square bell tower stands alone
  (a round tower in the same place hid its door and rose window): a pointed door with its frame and a step, toward the
  market square (`buildings.js` `chapel`).

## How it works
- `src/sim/` deterministic simulation (seeded PRNG); `state/kingdom.json` + `state/history/`.
  Villagers are nameless until someone comments on a channel video: `src/fetch/comments.js` reads public
  comments (same API key), `assignNames` in `src/sim/simulate.js` gives one villager per commenter.
  `state/blocked.json` removes names. Comment text is never stored (see `PRIVACY.md`).
  Untrusted input (owner 2026-10-23): comment text goes only through `plainText` (2000 chars, no control or
  zero-width characters) and fixed regexes; author ids and times are checked for their shape (`comments.js`);
  a name is cleaned to letters, digits, space and . _ - and dropped if it reads like code or a prompt
  (`looksLikeCode`) or is offensive. Bad words: `src/sim/badwords.js`, generated from the LDNOOBW lists
  (CC BY 4.0, six languages) minus real names and harmless words; whole words, phrases and long roots.
  Nothing from a comment is ever run, given to a shell, or sent to a language model.
  Gold coins (owner 2026-11-25, so commenters come back): every commenter with a villager has gold, 100 to start; each later
  video they comment on gives +1, once per video however many comments (`src/sim/coins.js` `payComment`, called in
  `assignNames`; the comment that gives the name counts its video, no coin). Kept by author id in `state.coins`
  (`{ gold, videos }`, the last 40 video ids; `comments.js` keeps a comment's `video` id when it has the shape of one).
  Only top-level comments count, like the names. Backfilled from day 1 on 2026-11-25 (`node scripts/backfill-coins.js
  [--save]`: all 3,089 comments up to `commentsSeen`, 1,165 wallets, the most 136). Every name tag shows it after the job:
  a gold coin and the number (`overlay.js` `.gold`, looked up by name; a name two villagers share shows none). `diff.coins`:
  coins paid that day. Test: "gold coins" in `tests/sim.test.js`; stills `npm run render -- --real --subs N --stills 6`.
  The coin shop (owner 2026-12-01; spec `docs/superpowers/specs/2026-12-01-coin-shop-design.md`): +5 gold a video from
  that day, +10 from 2026-12-02 (`COIN_PER_VIDEO`; owner: level 10 of a trade after ~1.5 years of comments; still once
  per video however many comments; past balances kept). Two commands, fixed regexes (`giveFromText`, `buyFromText` in
  `requests.js`; only the item is kept), only from a commenter with a villager, gold never below 0
  (`spend`):
  - `!give` to the Treasury (`src/sim/treasury.js`, `state.treasury`). Owner 2026-12-02: 1 gold whatever number follows
    ("!give 20" gives 1; everyone starts with 100 and could fund a building in a day), once a day for each commenter
    (Claude's call); a goal the kingdom reaches first loses the gold given for it (it does not pass on). It pays
    for the next goal's building before the kingdom reaches it. First the Hall of Justice (owner's pick: asked for for
    weeks), then the lowest goal not reached or paid for with a building (the Dungeon, the Bank...). Price 1,000, +500
    for each goal paid for. Paid: the goal goes in `state.funded`, its buildings begin like a goal's (tier `funded`), its
    jobs can be asked for (`availableJobs(pop, funded)`), but the goal is not reached (no villager's job changes); the
    next goal starts from nothing. The top giver is the patron (`state.patrons[building]`): once it stands, a
    plaque "PATRON" and the name at its front (`buildings.js`), and the narrator says how many paid for it.
  - `!buy sign` (60 gold, once): `names[id].sign`; a plain sign on a post before the house in every video (`houses.js`
    `SIGN`), and from the next day, two a day, a short shot (`stories/sign.js`): the camera on the sign, "HOME OF" and
    the name, then back to the house, the villager waving, two neighbours clapping (`diff.signs`).
  - `!upgrade`: trade levels (owner 2026-12-02; spec `docs/superpowers/specs/2026-12-02-trade-levels-design.md`, plan
    `docs/superpowers/plans/2026-12-02-trade-levels-wave1.md`). Ten levels for each trade, level n costs 100 x n gold
    (5,500 for all ten: ~1.5 years of comments at +10 a video); one level a day, only with the full price, never past 10
    (`src/sim/levels.js` `buyLevel`, regex `upgradeFromText`). The level belongs to the villager (`names[id].level`,
    `levelDay`): a new job shows the same level with its own pieces; an apprentice wears the pieces of the trade they
    wait for (`ladderJob`). The name tag says "· LV n" (`tagSub`; no title).
    A guard rises in rank (owner 2026-12-14, "fai in modo che salgano di rango con upgrade... livello 10 è knight"): the
    rank stands in place of "Guard" on the name tag, "Sergeant · LV 7" (`src/sim/levels.js` `GUARD_RANKS`, `rankOf`):
    1 Spearman, 2 Shieldbearer, 3 Sentry, 4 Man-at-Arms, 5 Corporal, 6 Swordsman, 7 Sergeant, 8 Lieutenant, 9 Champion,
    10 Knight. Only the name changes: still a guard (the same scenes, pieces, stories; the tournaments' Knights and the
    Captain of the Guard as before, and the Captain's tag still wins). The level's shot: the banner "Level 7 · Sergeant: a
    red plume", the voice "A guard rises in rank: now a Sergeant, with a red plume!" (owner 2026-12-30: it must be heard that this is a
    promotion; `rankLine`; in the 30 s Short, whose shot is too short for it, "Promoted to Sergeant!"). An owner's title still comes first. Test: "a guard rises
    in rank" (`tests/titles.test.js`); stills `npm run render -- --real --subs N --level 7:guard --stills 3.2`. Each level adds a piece
    (`src/render/scene/levels.js` `LADDERS`): worn ones on the villager (W: a straw hat, a helmet, a cloak, plate
    armour at 10, a dog at heel) everywhere they are drawn, the work scene, the walls, the river, the stories (owner:
    the pieces show in the stories too; a story's costume wins: the new Knight's armour, the Noble's attire, Halloween);
    set ones round the work place (S: racks, a grindstone that turns, an apprentice at the bellows, hens that peck, an ox,
    a barn, a pack donkey, a boy calling to customers, the bakehouse filling up, the fisherman's bank and boat: a rowing
    boat at 5, a sail at 6, a fishing cog with a red sail at 10). A piece may replace an earlier one (`replaces`).
    The work-frame pieces stand behind the worker and to the frame's free side as a croft camera sees them (`cam(d, l)`)
    and turn with a place whose camera stands elsewhere (`toCam`, `work.js` `withLevel`); the baker's in the
    bakehouse room, the fisherman's on the jetty behind him (the drying net, the helper) and on the bank behind him as
    the camera sees him, his boat moored beside the jetty (`away.js`). Wave 1 (owner
    2026-12-02): guard, blacksmith, farmer, baker, merchant, fisherman (`HAS_LADDER`). Wave 2 (owner 2026-12-03,
    `src/render/scene/levels2.js`): physician, tax collector, jester, carpenter, innkeeper, beggar (comic: his corner
    against the wall gets cosier, up to a hut with a sign COME IN), priest, stonemason. A wave 2 trade's set pieces stand
    only in its scenes with room for them (`SET_SCENES`: not in the square, the fields, a round of doors, a cart on the
    move or inside the tavern; the innkeeper's in front of the tavern's door, a flowered arch over the way at 10); at a
    shop front's counter (the carpenter, the tax collector's booth) they stand at their `shop` spots along the front and
    the camera steps back from level 3 (`levelRadius`). Wave 3 (owner 2026-12-03, `src/render/scene/levels3.js`):
    scholar, hunter (shed antlers, hounds, a lodge front), executioner (comic: a pumpkin show), miner, cook (also at his
    shop front: the sausages hang from a pole across its top; the feast table replaces the serving table), crier,
    shepherd, engineer, beekeeper, peasant; their set pieces not in a room, down the Mine, at a market stall, on the
    Crier's Stand, at a building site or among the Apiary's benches (`SET_SCENES3`). The hunter's stag (owner
    2026-12-03, remade): a deep chest, long legs with a hock, a dark neck, a pale rump, branching antlers; it grazes muzzle in
    the grass, throws its head up before the arrow lands and runs head high. Every horse (owner 2026-12-03, "the horse is
    unwatchable, remake it like the stag"): one model, `src/render/scene/horse.js` (a barrel between a round chest and croup, an
    arched neck with a crest mane, a long head with a muzzle, ears and a forelock, legs with a knee or a hock over hooves, a full
    tail), for the stablehand's horse and lunge, the royal carriage, the joust, the ambush cart and the level pieces. Wave 4 (owner 2026-12-03, "continua",
    `src/render/scene/levels4.js`): tailor, stablehand, bishop, woodcutter, librarian, fletcher, teacher, astronomer,
    philosopher, rat catcher (comic: the rat sits unhurt in its cage), tanner, butcher, cobbler, adviser, barber (also at his
    shop front). A piece the trade already wore is swapped (the spec's wave 4 notes: the bishop's mitre, the tailor's tape,
    the barber's apron and chair...). The butcher (market stall) and the rat catcher (alley) show only their worn pieces and the
    animals at heel (the rat catcher's terrier and cat, the butcher's cat) in their scenes; their yards show in the purchase
    shot. Not in the library, on the lunge ring or at the shooting butts (`SET_SCENES4`). Wave 5 (owner 2026-12-03, "Sì, wave 5",
    `levels5.js` and `levels6.js`): brewer (also at his shop front), miller, sailor, knight and cavalier (one ladder; their
    pieces at the dummy, `drills.js`), bard, apothecary, potter, cooper, bellfounder, clockmaker, physicist, falconer, chimney
    sweep, messenger, street sweeper, diplomat, judge, bailiff and the
    prisoner (comic: a nightcap and a shawl, then the comforts of his cell in the Dungeon, `dungeon.js` frame 'cell': a rug, a
    plant, a cat asleep on the bed, a lamp, an armchair, a tea set, a painting of the sea, a little chandelier; the shot then looks straight in through the bars, not along them). The spec's
    toolsmith, warrior, weaver, chronicler, reeve, mayor, admiral and weirdo are folded into other trades (`tiers.js` MERGED):
    nobody has those jobs, so they get no ladder. Every trade now has its ten (an apprentice wears the trade they wait for). From the next day, sharing the signs' two shots a day (signs first, then the
    highest level, then the oldest purchase, within 14 days: `levelsToShow`, `diff.levels`; owner 2026-12-16, two hunters
    levelled up back to back on day 61: one upgrade a video at most, `LEVELS_A_DAY`, the others wait), a 3.6 s shot of the villager
    at work where the piece shows best (`levelVariant`), the banner "Level n: <piece>", the narrator "A <trade> reaches
    level n: <piece>!" (never the name); that villager is not at work again that day. Owner 2026-12-11 (days 56-57: two
    levels the same day, the narrator spoke of the peel over the guard's spear): the shots go in the order of `diff.levels`,
    the narrator's (`timeline.js`), and each line waits for its own trade's shot (`levelJob`, `narration.js`). Tests: `tests/levels.test.js`
    (prices, a day, credit, the tag, the shot queue, ten named pieces a trade, worn once, nothing clips at levels 1, 5,
    6, 10). Stills: `npm run render -- --subs 118 --from 72 --gallery "fisherman@6:boat,blacksmith@10:anvil"`.
  Explaining it: the Treasury's decree, read once from 2026-12-01 (story `treasury`, the crier's dais, title "The Royal
  Treasury opens 🪙", the coin card's three lines one by one); every day the coin card from 21.5 to 24.9 s (`overlay.js`
  `.coins`: the gold a video, the Treasury's pot and bar, the commands; owner 2026-12-03: "!upgrade was not explained well",
  so its own line says the price and what it does: "!upgrade (100 gold × level): your villager levels up, with new gear on
  screen"); the comment line of the narration, on its days, says
  how to give; every description carries `COINS_LINE` (`src/publish/index.js`); the owner pins a comment with it.
  Tests: "coins: +5", "!give and !buy sign", "treasury:", "signs:", "the Treasury decree" (`tests/sim.test.js`),
  `tests/publish.test.js`, `tests/audio.test.js`. Stills: `npm run render -- --real --subs N --signs 2 --treasury 340/1000
  --stills 6,22`; `--story treasury --show court --patron court --stills 2,3.5,5.5`.
- `src/render/scene/` Three.js scene rendered frame by frame in headless Chromium (`capture.js`).
  Shot plan in `timeline.js`. Days with named villagers (owner's choice, 2026-10-19): the video opens on the
  caravan of today's named villagers with name tags (`caravan.js`, no castle hook; the counter shows over it
  for 2 s; owner 2026-10-23: smaller tags at three heights, and those that would overlap take turns
  through the shot, so every newcomer's name and job shows for a while, `overlay.js`; they walk three abreast, up to 60, the rest
  ride in the wagons) → up to 2 new buildings, ~2.5 s each → 3 named villagers at work (`work.js`) → wide shot with
  credits (25-27.8 s, owner 2026-12-03: the end used to start at 23.5 s and felt too long; a still card; owner 2026-12-18: no longer the newest names but the gold of
  the villagers whose commenters wrote since the last video, the richest first, at most 18 and "and N more"; room left goes to
  those who wrote last: `goldBoard`, `src/sim/coins.js`) → call to action (27.8-30 s; the goal and payoff lines at 24.5 s, the call to action at 27.3 s, `FIXED_AT`
  in `narration.js`; the whole-video events that end on the usual wide shot keep their own shot tables and line times,
  stretched by 25/23.5, `timeline.js` and `ownSentences`). The caravan shot lasts 4.5 s (owner: 4-5 s at most); the other shots share the
  rest by weight. New houses are not shown one by one on those days. Once the tavern is built,
  the "at work" part is 2 villagers in their crofts plus the tavern interior (`tavern.js`, hard cut in and
  out): named innkeepers/brewers behind the bar, other named villagers drinking at the tables with name
  tags, its own warm lamps (`env.set(..., interior)`). Days without any named
  villager keep the old order: castle hook → new buildings → new houses → wide shot → call to action.
  The opening shot (owner 2026-11-10, `pickOpening` in `src/sim/scenes.js`, `diff.scenes.opening`): the videos did worse
  and every one opened the same way (the caravan, or the flight to the castle), so the video now opens at 0 s on the
  day's strongest shot: the story event (with the shots that follow it), else the first new building, else the caravan,
  else the first villager at work; never the kind that opened yesterday's video when the day has another one
  (`state.sceneLog['open:<kind>']`), `castle` (the old flight) when it has none. `makePlan` moves that shot to the front,
  the others keep their order; the narrator says that shot's line first, then the day (`coldOpen` in `narration.js`), and
  the caravan's line waits for the caravan. The counter still shows over the first 2.2 s. Days saved before (no
  `scenes.opening`) and the stories that take the whole video keep their order. Test: `npm run render -- --real --subs
  <n> --story pig --names "A,B" --stills 0.6,2.5,6` (the `[shots]` line starts with `event:pig 0.0-4.5`).
  The hook (owner 2026-11-21, `src/render/hook.js`, `overlay.js`; day 35's short: 57% stayed, 43% swiped away): from the
  video of 2026-11-23 on (after the week without hashtags, so the two trials are not mixed), the line
  "1 SUBSCRIBER = 1 VILLAGER" sits at the very top of the frame, above the counter, for the whole first scene (the
  opening shot, or the flight to the castle), and for the first 2.2 s "IS THIS YOU?" points at the villager's name nearest
  the middle of the opening shot (that tag enlarged, the names under the question hidden). Only a person's name, never a
  building's label, and only a name below the counter: with none (a story shot whose names sit behind the counter) the
  question is left out. `HOOK=1` / `HOOK=0` force it on or off in a test render. The time-lapse, the thumbnail and the
  gallery never show it. Test: `HOOK=1 npm run render -- --day 2026-11-20 --stills 1,3,4.3,4.8`.
  The spoken hook (owner 2026-12-02: the Shorts stall at 1-1.5k views, viewers swipe away early, and the narrator opened on
  the day's news, which tells a new viewer nothing): from 2026-12-03 the first thing said, at 0 s, is one line on what the
  kingdom is and what a viewer can do in it ("Every villager here is a real subscriber.", "Subscribe, and tomorrow you live
  here.", "Comment a job, and your villager does it."...), in turn by day (`src/audio/lines.js` `HOOK_LINES`, role `hook`,
  never dropped; each <= 2.6 s). Not in the stories with a script of their own (raid, joust results, takeovers). Test:
  `tests/hookline.test.js`.
  The day's problem (owner 2026-12-18, `src/sim/problem.js`; a 14-day trial from 2026-12-19, design in
  `docs/superpowers/specs/2026-12-18-problem-opening-design.md`): one line a day opens the video in place of the counter, of "1 SUBSCRIBER =
  1 VILLAGER", of "IS THIS YOU?" and of the spoken hook. On screen alone from 0 to 2.6 s (no day line, banner, bracket or captions), said
  at 0 s, and in the title ("The prisoners are escaping! — Day 70", with "Comment !join" on the days that ask for it; no count of
  villagers). One written line for every story and every day of it (`STORY_PROBLEMS`; a test fails when a new story has none); on a
  calm day what is true: a building begun or finished, an apprentice without their workplace, fog, rain or snow, the newcomers, the villagers short of the
  next goal (two wordings in turn), never the last calm day's again. A line is true, seen in the first shot, never the ending, at most 2.6 s, no name. Its shot always
  opens the video (the rule below "never the kind that opened yesterday's video" no longer holds for a story). Kept in the day
  (`diff.problem`): days saved before stay as they were published. In the stories with a script of their own the old first line is kept after it
  when it fits before the second. `PROBLEM=1` / `PROBLEM=0` force it in a test render. To compare: median views at 48 hours with the 14 daily
  videos before (about 1,150), and "Stayed to watch" (57% on day 35). Test: `tests/problem.test.js`; `PROBLEM=1 npm run render -- --day
  2026-12-18 --stills 0.3,1.5,3`.
  The event in two parts (owner 2026-12-22, "Sì, falli adesso", without waiting for the end of the 14-day trial). YouTube Analytics on
  57 Shorts: since the event opens the video (2026-11-11), viewers who are not subscribed are 68% at 8 s (86% before) and 33% at 23 s (45%
  before), the same at 3 s; the median views went from 2,630 to 1,163. The event was over at 4.5 s and a caravan of 1-3 people followed. So,
  from the video of 2026-12-22 on (`PACE_FROM` in `src/sim/problem.js`, kept in the day as `diff.pace`; the days saved before stay as they were
  published), `arrange` in `timeline.js`:
  - the event opens the video and stops before its ending; the ending comes near 17-21 s. `src/render/scene/split.js` says for each story
    how long its scene lasts (`len`) and where it is cut (`a`, `b`): one scene on the same people, on its own clock (`sceneClock`), filmed by
    two shots. The first part has no title, no footer and no cheers (they would tell the ending), only the day's problem; the story's
    line is said over the second. A new story with an ending goes in that table. The stories of two shots (the race and the joust with the title,
    the Noble, the pardon, the new land) keep the second one for then. The stories that take the whole video do not change.
  - a story with no ending of its own (a call, a vote, an arrival) is one shot, as long as the problem and its line take to say
    (`leadSeconds` in `narration.js`): on 2026-12-20 the voice still spoke of the contest over the caravan.
  - the caravan never comes second when there is another shot; with fewer than 10 newcomers it lasts 2 s, just before the ending, with a line of
    its own length (`CARAVAN_SHORT`). A calm day that opens on the caravan does not change.
  - one more shot (a villager, everyday life, the tavern, the church) comes after the ending, under the coin card.
  - "comment exclamation mark join" is written "!join" in the captions (`captionPhrases`), and "comment join, with an exclamation mark in front"
    is said the short way.
  To judge after 7 videos (from 2026-12-29): the share of not subscribed viewers left at 8 s and at 23 s, against 68% and 33%. `PACE=1` / `PACE=0`
  force it in a test render. Test: `tests/split.test.js`; `npm run render -- --real --subs <n> --story pig --stills 1,3.5,17.6,19,21`.
  Narration sentences follow the same order (`src/audio/narration.js`).
  Owner 2026-11-22 (the preview of day 38 heard the shepherd 1.3 s and the bishop 1.8 s before their shots): when the
  script is too long for its shots, the voice pulls lines forward so the rest fits in 30 s. `startsEarly` in `narration.js`
  plays the voice's schedule with the estimated lengths; while a line that waits for its shot would start more than 0.7 s
  before it (the camera still flying in), the lines take their shorter wording (lowest priority first; the comment
  invitation, the goal and the call to action have one too), then lines are dropped, those with no shot of their own
  first (the weather, the new houses...). The goal and the call to action keep their own times. Tested in "no long
  silences" (days 2026-11-10, 11-12 and 11-21 had lines that early).
  Routine lines in turn (owner 2026-11-25, after a video on why AI Shorts stall: YouTube holds back a Short that copies
  others, and ours copied themselves: of ~9 lines a day, 6-7 were the same bookkeeping; spec and plan in
  `docs/superpowers/`). From `NARRATION_FROM` (2026-11-26, `src/audio/rotation.js`) a day says at most 2 of the routine lines
  (the day, the newcomers, the comment invitation, the goal: `routineRoles`, the list turned by `day % 4`), plus the call to
  action always; the goal also when 20 or fewer villagers are missing, villagers leaving and milestones always. Every wording
  comes from its pool in turn by day (`turn`), never the same two days running, and has no alts. "The Lord granted N job
  requests" is gone: the request is said over the shot of a villager on screen who got their job today (`WISH`), else not at
  all. The freed words: `WORK` (`src/audio/lines.js`), what each villager on screen is doing (by job, or `job:variant`), one or
  two lines over their shot; `PAYOFF`, how the day's story ended, over the wide shot at 24.5 s on days the goal is not said
  (with no payoff, the goal takes the place of the second routine line). On a caravan day without the count, a line from
  `CARAVAN_QUIET`. The comment invitation has no shot of its own (`free`) and fills a silence. Days before 2026-11-26 read as
  published (`tests/fixtures/narration-before.json`). Tests: `tests/narration-rotation.test.js`.
- English only (owner 2026-10-28: the project will never be in Italian): narration, on-screen titles and tags, the video's
  title and description, the voices. The Italian templates, word tables and the `--lang` option are gone; file names and
  `state/published.json` keys keep `_en` (the days already published use them), and the narration's draws still use
  the `'en'` seed so a saved day reads the same. Comments in Italian are still understood (`requests.js` keywords, the
  bad-word list): that is input, not output.
- Story events (`src/sim/stories.js`, scenes in `src/render/scene/stories/`): at most one a day, 4.5 s shot
  right after the caravan, hard cut in and out, own camera, banner and name tags. Calendar events always
  happen on their date (Halloween 31/10); otherwise ~65% of days (owner 2026-11-05, was 50%; on a rainy day 35% more often, 87.75%, owner 2026-11-19:
  `storyChance`), each kind with a cooldown
  (`state.storyLog`). Done: quarrel in the square (chicken/goat/cabbage), merchant caravan on the
  south-east road, bandits at dusk on the mill track chased off by guards with named heroes, Halloween
  bonfire with named villagers in costume (ghost, scarecrow, pumpkin). Added 2026-10-20: house fire put out
  by a bucket chain (never a named villager's house; named villagers are the heroes) and rebuilt by the
  carpenters the next day (`state.storyArc`), wolves at night on the sawmill track scared off with
  torches, thunderstorm over the square (only on grey days; the day turns to rain). Owner 2026-11-19: rain is at least 50% rarer
  (`weatherFor` in `src/sim/events.js`, its weight x0.4: autumn 18% -> 8% of days), since it keeps the outdoor stories away. Picked by the owner
  2026-10-20: the King (the owner) rides through town in an open carriage while the crowd cheers (`royal.js`),
  a pig loose in the square chased by the farmer (`pig.js`), an archery contest with a winner's rosette
  (`archery.js`), the river flooding with a sandbag wall on rainy days (`flood.js`), New Year's Eve
  countdown round the bonfire on 31/12 (`newyear.js`; the big title changes over time via `bannerAt`).
  Owner: medieval only, nothing magic
  (no wizards, witches, spells; the alchemist became the Apothecary, "speziale"). Tone rule (owner): named villagers are heroes or comic, never
  villains or victims. (Owner 2026-12-14: the rule "nobody gets hurt" is dropped; a story may hurt someone. The stories
  written before keep their own "nobody hurt" notes below, as they were made.) Test one with `npm run render -- --real --subs N --story bandits`.
  The guards' tournament (owner 2026-10-25, `tourney`, scene `stories/tourney.js`): a knockout over three quiet days
  (`round1`, `semis`, `final`) among eight named guards drawn at random, in a rope ring on the market square, two bouts
  abreast, every fighter with a name tag; late in the shot each loser lowers the sword and bows, the winner raises it
  ("Goes through!"). In each bout the guard named on an earlier day wins 85% (`TOURNEY_ODDS`), the one named later 15%,
  two named the same day 50%; the whole bracket is drawn on the first day (`rounds`, `champion`), so the days agree. On
  the last day the champion becomes Captain of the Guard (`state.guardCaptain`; the tag reads "Captain of the Guard" in
  the final and on that guard's work shots, `jobSub` in `timeline.js`). Needs 8 named guards, no rain or snow on the first
  day, cooldown 30 days. Test a day with `--story tourney`, `--story tourney:semis`, `--story tourney:final`.
  More stories (owner 2026-10-25, one scene file each in `stories/`): St Martin's Day on 11/11 (`martinmas`: the new wine
  opened from a barrel on trestles under bunting, a named innkeeper at the tap, named villagers raising their tankards
  together); Christmas Eve on 24/12 (`christmas`, at night, the day turns to snow: the Yule fire, a decked evergreen tree,
  named villagers singing round the fire with candles, a named priest blessing them); the proclamation (`proclaim`, on the
  day a new goal is reached, before any other story, never drawn otherwise: the crier rings the bell on a draped dais, reads
  the scroll, the named crowd cheers; banner "Hear ye! <tier title>!"; `pickStory(state, { unlocked })`); the big catch
  (`bigfish`, steps `catch`/`roast`: a huge fish carried into the square on a pole beside the named fisherman, roasted on a
  spit for named villagers with bowls the next quiet day); a hen in the tavern (`chicken`, inside the tavern with its own
  lamps, `interior` on the shot; never on a tavern day: named villagers chase it between the tables until it flies out of the
  window); the windmill runs wild (`windmill`: a gale spins the sails, `extra` turns on the sail in `life.js`; the named
  miller and two helpers haul on the brake rope and sit down hard when it stops); tug of war (`tugofwar`: named guards
  against named farmers over a mud puddle, the losing side's front two end up sitting in the mud; needs two of each, no
  rain or snow); the hay cart stuck in a gate of the Second Wall (`haycart`, needs the wall finished: pushed free by named
  villagers, the top of the load slides off onto them); a snowball fight (`snowballs`, only on snowy days: two teams behind
  snow walls). Test with `--story martinmas`, `christmas`, `proclaim`, `bigfish`, `bigfish:roast`, `chicken`, `windmill`,
  `tugofwar`, `haycart --built wall2`, `snowballs` (the test render gives `christmas` and `snowballs` snow).
  The would-be rebel (owner 2026-10-27, `rebel`, scene `stories/rebel.js`): a comment talking of overthrowing the king
  ("overthrow / kill / dethrone the king", "down with the king", "revolution", "abbasso il re"...; `rebelFromText` in
  `requests.js`, only a flag is kept: `names[id].rebelDay`, `diff.rebels`) puts the newest such commenter of the last 10 days
  in the pillory (needs the Pillory; at most once every 10 days, owner 2026-11-19, was 7, never drawn otherwise, after calendar days, the proclamation
  and a story going on; `pilloryDay`: owner 2026-11-20, nobody goes to the pillory twice, and with nobody new there is no
  pillory scene). Asked for as an execution; the owner chose this
  comic version instead (nobody hurt, as the tone rule says): bent in the stocks with head and hands through the board, named
  villagers pelt them with tomatoes that stick, the hooded executioner brings the axe down on the cabbage on the block as a
  warning and the rebel flinches. Synced sounds: the axe (a whoosh, then a deep thunk) and each tomato's splat (`hits` on
  the story's `work`, `makeSfxTrack`). Test with `--story rebel`.
  The Grand Joust (owner 2026-11-01): the joust's results day is a knockout of eight guards that takes the whole video like
  the night raid (`takeover: ['results']`, `takesOver` in `stories.js`; `JOUST_SHOTS` in `stories/grandjoust.js`). Eight
  riders drawn as before (`drawGuards`: those who commented "!join" first, `GAMES.joust.riders` 8; the joust needs eight
  named guards), the whole bracket decided that day, each bout 50/50 (`knockout`), the champion made a Knight. Shots: the
  riders lined up before the far stand (0-3.5 s), the champion's quarter-final, semi-final and final (to 21.5 s: a charge,
  the last strides and the blow in slow motion with the camera closing in, the loser knocked out of the saddle onto the
  sand, where he sits up dazed and waves; the winner rides on, lance up), the King knights him in the throne room
  (throne.js, to 25.5 s), the new Knight rides along the lists (to 30 s). The
  bracket of the eight names (`bracketHTML` in `overlay.js`, like the owner's picture: grey boxes, a black bar, a green bar
  for who went on, lines joining each pair, no backdrop): big over the line-up and the end (with the champion and a cup),
  small at the start of each bout with that bout's two names outlined. Own narration (`grandJoustScript`, names on screen
  only), title "Day N: The Grand Joust ⚔️ ...", lance and fall sounds synced. At least 14 days apart (cooldown 14, tested).
  Owner 2026-11-23: the joust grows with those who joined (`ridersFor` in `stories.js`, `GAMES.joust.max` 32): the most a
  knockout allows among the guards who commented "!join" (the Captain does not count), at least 8 and at most 32: up to 15
  joined ride 8 (other guards fill the places), 16-31 ride 16, 32 or more ride 32, drawn by seniority as before. With 16 or
  32 (`JOUST_SHOTS_BIG`): the line-up takes 0-5 s, every rider in rows of eight, the camera higher; over it all the names
  in columns of eight (`rosterHTML` in `overlay.js`, `mode: 'roster'`), and the first rounds are decided one after the
  other (losers fade, those still in get the green bar, "32 RIDERS · 16 LEFT · 8 LEFT"); then the champion's last three
  bouts (5-10, 10-15, 15-21.5 s) under the bracket of the last eight, the crowning and the ride as with eight. The narration:
  "Thirty-two guards ride for one title. After the first rounds, only eight are left. Lances down!". Test:
  `npm run render -- --real --subs 3200 --story joust:results --entrants 36 --stills 1,2.6,4.4,5.6,28` (`--entrants N`: the
  first N named guards commented "!join"); `the joust grows with those who joined`.
  Owner 2026-11-24 ("the same shots again get fewer views"): never the same Grand Joust twice running. Each takes the next
  look (`state.looks.joust`, `story.look`, `JOUST_LOOKS` in `stories.js`; `lookOf` in `grandjoust.js`); days 17 and 40 as
  first published were look 0. Look 1: the riders parade in a file past a low camera by the rail, pennants on their
  lances, each dipping his lance to the King's box as he passes; the quarter-final seen from behind the champion's
  shoulder, the loser turning a whole somersault off the horse's quarters; the semi-final with the camera turning round
  the blow through the slow motion, the loser spinning round and sliding off the side away from the tilt (owner 2026-11-24: never into its planks); the final from high above coming
  down to the sand where the loser lands (owner 2026-11-24: no heap of hay); the new Knight's horse rears before the lap
  of honour while the stands throw their hats. Test: `--look 0|1` (`npm run render -- --day 2026-11-24 --look 1 --stills
  ...`). Day 40 was replayed in look 1 with Clunkiesttunic0 among the riders (his "!join" lost to the bug fixed that day).
  The day of 2026-11-01 (blueberry9333 knighted, DawleyTownFc in the final) was set as such a bracket in its saved story,
  the other six riders from those who had commented "!join". Test with `npm run render -- --real --subs N --story
  joust:results` or `--day 2026-11-01`.
  Owner's second look (2026-11-01): no "!join" call at the end, in the footer or the narration (that is the
  announcement's). The bracket as wide as the safe area (860 px) with taller boxes and bigger names (smaller for long
  ones), shown in every bout as it begins (the pair outlined) and again once the loser is down (from 0.78 of the shot:
  the round decided, the champion's new place outlined; after the final the cup), so it stays up across the cut from
  one round to the next. More narration through the bouts (at the blows of about 6.4, 11.9 and 18.2 s and before the
  final charge). More show: each round seen another way (side on from the near stands, wide and low along the tilt, a
  crane coming down for the final), the camera shaken by the blow, red, gold and white petals thrown from the stands
  once the final is won and all through the new Knight's ride. The champion comes to be knighted in plate armour
  (`plateArmor` in `outfits.js`: polished breastplate with a gold ridge and belt, pauldrons, vambraces, gauntlets,
  greaves, blue surcoat and cape, an open-faced helmet with a blue and white plume) and rides the lists in it.
  Four more big events (owner 2026-11-23: "there are few events unless I push them"), each taking the whole video like the
  Grand Joust (`football`, `guild`, `treasure`, `smugglers` in `stories.js`; one scene file each in `stories/`, the shots in
  `timeline.js` `EVENT_SHOTS`, own narration `eventScript` in `narration.js`, sounds `ev_<story>_<shot>` in `sfx.js`, titles
  in `publish/index.js`). None of them is stopped by the weather (the guild and the Mine are indoors, the harbour is a night
  in the mist, football is played in the mud). Weather that stops the other events: rain and snow stop the fire, archery,
  the tourney, the tug of war, the race, the joust, the ship, the raid, the Crusade (all three days) and the ambush; the royal visit also the
  storm; the regatta and a day in the life also fog; the hay cart only snow; the eclipse wants a clear day, the storm rain
  or clouds, the flood rain, the snowballs snow, the boat in the fog fog.
  - Mob football (`football`, needs the Tournament Ground and 12 named): the crier announces it ('football:announce', the
    games' announcement, "Everyone: comment !join"), the next day the match. Anyone named may join, a newcomer too once
    named (`eventEntrants`, `openEvent`/`canEnter` in `stories.js`, `simulate.js`; the owner's own announce counts the same
    day). Ten a side (`FOOTBALL_SIDE`), twenty players: those who joined first (drawn by seniority past twenty), the other
    named fill the empty places. Shots (`FOOTBALL_SHOTS`): the line-up and the ball thrown up, the scrum (three rings round
    the ball), the slide (four down side by side, mud on a wet day), the winning goal seen from behind the scorer (the
    keeper dives the wrong way, the scorer turns to the camera), the scorer carried on the winners' shoulders, the score.
  - The guild contest (`guild`, needs the market and 4 named craftsmen): announced, then four craftsmen of four trades at
    their benches in the Guild Hall (under the castle like the throne room), the King inspects, two go on to the final at
    double speed, the King gives the guild's rosette. Only craftsmen may join (`CRAFTS`). A comment's "craftsman" /
    "craftsmen" / "artisan" asks for the carpenter only from one who is not a craftsman yet: a blacksmith who writes
    "this tournament of craftsmen! !join" stays a blacksmith (owner 2026-11-25; requests.js token `craftsman`).
    Owner 2026-11-25 ("animazioni diverse rispetto alle solite"; "non mi piace come il re da la coccarda"): the craftsmen
    do not do their everyday work (work.js) but make a masterpiece for the King at a contest bench
    (`stories/masterpiece.js`), growing from the first work shot to the end of the final: the blacksmith's sword (hot,
    hammered with tongs and sparks, quenched, guard and grip), the carpenter's casket (planed board, walls, lid, gold
    corners), the fletcher's bow (shaved, bent, strung, arrows; every few seconds drawn to test it), the baker's crown
    loaf (kneaded, braided, baked golden by a little oven); any other trade's piece grows from small to full. Every few
    seconds each stops to look the piece over in their hands. Arms reach for points on the work (`reach`, two-bone arm).
    The prize: a page holds the rosette on a red cushion, the King takes it, steps up to the winner, who bows, pins it on
    the chest with both hands and pats the shoulder; the winner straightens and the award follows. Test renders:
    `--crafters carpenter,fletcher,baker,blacksmith` sets the four trades. Tests: `tests/guild.test.js`.
    Owner 2026-12-21 (the second contest must not look like the first one again): `state.guildMaster` ({ id, task, day,
    broke }) keeps the last contest. Its Master, a craftsman still, comes back to defend the title: a bench even without
    "!join" (never the place of one who joined), the final before the others of the same pool, last time's rosette on the
    chest, "Master <trade>" on the tag, the second bench (in view in the first shot). One who joined still beats a Master who
    did not. The task is never the last one again. In the final the winner's piece comes apart (`story.broke`: from the
    second contest, never two running; `broken(k)` of each piece in `masterpiece.js`: the sword snaps, the casket falls
    open, the bow snaps, the loaf burns and falls apart, any other piece in two halves), close up, hands on the head, the
    hall silent; then it is made again at triple speed. The narrator has other lines for it ("Still the Master of the
    Guild!" / "We have a new Master of the Guild!"). The Master of 2026-11-26 was written by hand into the saved state.
  - The treasure of the Mine (`treasure`, urgent, three days, needs the Mine and 2 named miners): the breach into an old
    tunnel (cliffhanger), the expedition and the rockfall behind them (cliffhanger, nobody hurt), the draught, the chest of
    old coins, daylight and the chest carried through the market. The crew is of the Mine only: four miners (the fourth
    the old hand who reads the carvings) and a guard, no scholar (owner 2026-11-23).
  - The smugglers (`smugglers`, urgent, two nights, needs the harbour and named guards): the guards hide behind barrels, a
    dark boat unloads, a guard sneezes (cliffhanger); the chase, the smugglers off the jetty into the water, fished out in a
    net, the goods seized. A deep moonlit night, not the purple of dusk (`deep` on the shot, `env.set`).
  Owner 2026-11-25: in every competition entered by "!join" (the guild contest, the match, the race, the joust) one who
  joined wins over one who did not: the guild's final takes those who joined first and one of them is the Master; the
  side with more who joined wins the match and one of them scores the winning goal; the race goes to a guard who joined;
  in the joust's knockout a guard who joined beats one who did not (two who joined, or two who did not: 50/50).
  Test: `"!join" wins (owner 2026-11-25)`.
  Owner 2026-11-23, checked on every one of them: people never pass through one another (`apart` in `stories/common.js`
  pushes the rigs at least a body apart after each frame's placing), and the King's prize-giving is not always the same
  (`awardOf` in `stories/common.js`, from the day): in the throne room (race and joust) (0) the sword on each shoulder,
  (1) a red cloak laid on the kneeling winner and the arm raised under petals, (2) a golden cup lifted to the hall (a Noble
  always gets the sword); in the Guild Hall the rosette, then (0) the work held up, (1) the arm raised by the King under
  petals, (2) the guild's banner waved, the other three holding up their work. Tests: `four more big events (owner
  2026-11-23)`; renders `npm run render -- --real --subs 3200 --story football:match|guild:contest|treasure:breach|
  smugglers:watch --stills ...`, and `--award 0|1|2` with `--story joust:results` or `guild:contest` (which prize-giving).
  A day in the life (owner 2026-11-01): one named villager's day takes the whole video like the Grand Joust (`dayinlife`
  in `stories.js`, `takeover: true`; `DAY_SHOTS` and the scenes in `stories/dayinlife.js`), but it keeps the counter and
  the day line at the start (`plan.stats`, `ev.stats` in `overlay.js`). So far only the scholar (`story.job`; one of the
  newest named scholars, once the University stands, no rain, snow or fog, never on a day a building must be shown,
  cooldown 14). Shots: the camera looks at the sun, tilts down over the lane to the University and drops into the
  scholar's head, the big name and job label over it (0-4.5 s); he walks the lane reading an open book (to 9 s); the
  gatehouse's great doors swing open and he walks in (to 12.5 s); a vaulted corridor, scholars talking in twos and
  threes, the background voices (`chatter` bed) (to 17 s); the lecture (room.js, he takes notes in the front row) (to
  21.5 s); night in his room inside the gatehouse, reading by candlelight at a desk under a closed arched window, the
  moon in its panes (to 26 s); the camera flies out through the window toward the moon, the moon turns into the sun and
  the last frame is the first one (the video loops). Own narration (`dayInLifeScript`, the last line runs into the
  first), title "Day N: A day as a Scholar 📜 ...". Shot options this added: a story's big label (`label`, `labelPos`,
  `labelFrom`), the light changing through a shot (`phaseAt`), from inside to outside (`interiorAt`), a shot's near
  plane (`camera.near`), eye-level shots (`low`). Test with `npm run render -- --real --subs N --built university
  --story dayinlife --stills 3,6,10,14,19,23,27.5,29.5` (forced, the day is clear).
  Owner's first look (2026-11-01): the camera stays in the scholar's eyes (pov.js) from the drop into his head (now one
  smooth curve in behind his head, no cut to black) to the flight out of the window: the book in his hands (placed between
  them each frame), the doors swinging open before him (a pause while they open; a painted passage behind them, since the
  gatehouse's own door stands there), the corridor's talkers wearing the names of the kingdom's other named scholars
  (`story.others`, nearest first), his own page in the lecture and by the candle. Every student in the lecture now has an
  ink bottle beside the book and a quill (`quill` in room.js), bends over the desk and writes. Local renders need the
  Kokoro Python: a worktree without `.env` falls back to no voice, so pass `PYTHON=tools/venv/Scripts/python.exe`.
  Owner 2026-12-19 (the short of that day: "quando si aprono le porte ci sono ancora le porte chiuse", "le sbarre della
  finestra che si chiudono male", then every other error of the kind): most came from `unfight` (kit.js, 2026-11-07), which
  grows each part by up to 4.3 cm a side: `Builder.exact = true` keeps the size of thin parts (window bars, chalk, a page).
  The doors now open on a real vaulted passage with torches, the courtyard at its end: the shot cuts a way through the
  gatehouse, its closed door with it (`passageCut`, clipping planes on copies of its materials). The window has a round
  frame and thin bars up to the arch. The University has steps from the lane to its doors (`gateSteps`, `GATE_STEPS`), in
  every video. The camera turns half round while it looks down at the start (it flipped in one frame; a shot may give
  `camera.up`). The corridor is wider, its scholars clear of one another. One pixel that is not a number no longer turns a
  quarter of a frame black (env.js, before the bloom, every video). Captions: the outline under the letters, not over them.
  Everyone's shoulders (owner 2026-12-19: "correggi le spalle"): the body reaches the arms' joints and the sleeves are round
  there, so a raised arm no longer looks like a loose stick (`rig` in work.js; `roundSleeve` in life.js for the crowd).
  Test: `tests/dayinlife.test.js`, `npm run render -- --real --subs 3260 --story dayinlife --stills 1,2,9.3,11,13.6,18.3,22.5,25.8`.
  The Crusade (owner 2026-11-07; story `crusade`, `stories/crusade.js`): guards only, like the games. Owner 2026-12-05
  ("deve essere più elaborata e ci devono essere momenti drammatici", "lungo anche 3 shorts"): three days, the call, the
  quest ending on a twist, the way home. From 1,000, once the Second Wall stands, with a named Knight and four named guards,
  no rain or snow, never on a day a building must be shown, nor when a calendar event or the time-lapse falls on one of the
  next two days (`urgent`: each step comes the very next day, before the calendar); cooldown 21, weight 3. Day 1
  (`announce`): the town crier on the dais (`games.js`): "A Crusade! Guards: comment !join", "Ride as a Crusader to win
  back the lost relic" at the bottom; the narrator: "Hear ye! A Crusade to win back the lost Golden Apple! Guards: comment
  exclamation mark join to ride as Crusaders!". A "!join" in the comments on that video enters a guard from before that day
  (`state.gamesEntrants`, as for the games). Days 2 and 3 take the whole video (`takeover: ['quest', 'home']`,
  `CRUSADE_SHOTS`) and keep the counter at the start. Up to six Crusaders: those who joined first, the places left drawn
  among the other named guards (`drawGuards`, the longest named first); Crusader is for that day only
  (`names[id].crusaderDay`, their job stays guard). Day 3 keeps the quest's Knight and Crusaders (`carry`: each step hands
  its own story on to the next) while they are still guards or knights; a place left empty is a nameless Crusader. They
  wear the Knight's plate with a white surcoat and cape, a white tabard with a red cross, a red and white plume, a long
  sword and a white kite shield with the red cross (`paladinArmor` in `outfits.js`); one carries the white standard with
  the red cross. A named Knight leads them (`story.knight`). Every one wears their name tag ("Knight", "Crusader").
  Day 2 (`quest`, a cliffhanger to 30 s, no goal and no call to action): the march from below the waist, in front of the
  Knight (0-3.5 s); an old rope bridge over a gorge (two cliffs 12 m over a river, planks on a sagging curve, hand ropes),
  single file, a plank snaps under the Crusader behind the Knight, he drops and hangs from the planks, the Knight turns,
  kneels, catches his wrist and pulls him up ("Hold on!", to 8.5); a storm over the abandoned mausoleum (cracked and mossy
  walls, a corner of the roof fallen in, a broken column, a dead tree, toppled gravestones, a rusted fence, an old door
  hanging off a hinge), dark clouds, two strokes of lightning with thunder (storm.js `bolt`, `FLASHES`), the crows fly
  off, the Knight pushes the doors open (to 12); the crypt: the door slams behind them, the daylight goes, the torches
  flare one by one and eight bandits rise from their crouch all round ("It's a trap!", to 15.5); the fight: the bandits
  go down one by one, the chief (bigger, a bigger club) knocks the Knight's sword spinning away, the Knight falls back on
  a knee, the club goes up slowly over him, a Crusader throws his shield over the Knight, the Knight shoves the chief down
  (to 21); the Knight lifts the Golden Apple (gold, glowing) from the tomb, then the floor shakes and dust falls (to 25);
  a great slab crashes down over the way out, a cloud of dust, the pillars crack, the Crusaders back to back, the camera
  rising: "To be continued...", "Subscribe to see what happens tomorrow" (to 30). Day 3 (`home`, ends at 25 s with the
  usual wide shot, goal and call to action): they heave at the slab, it does not move ("Trapped under the mausoleum", to
  3.5); the Knight's torch flame leans toward the tomb, a draught; they push the tomb aside: steps down under it ("A way
  out!", to 7.5); they shake the bandits awake and take them along, down the steps ("Nobody stays behind", to 11); out of
  a hillock beside the mausoleum they run and dive into the grass, the dazed bandits after them, the Knight last with the
  apple as the mausoleum falls in on itself in a cloud of dust (to 15.5); the dusty bandits bow twice and run off into the
  trees both ways, the Crusaders laugh and raise their swords (to 19); home through the Second Wall's gate, the Knight
  holding the apple high, the town cheering (as after the raid; the camera takes the first place with no tree or house
  between it and the gate) (to 23.5, 25 s since 2026-12-04). Nobody gets hurt: the Crusader on the bridge is caught, the
  bandits are knocked out cold and carried out of the crypt. The country (x 7000, east of the map, where the land is flat
  and the town's ground ends behind the fog: grass, a dirt road, copses, low hills; the gorge at z 88), the crypt under
  it. Sounds: the raid's drums both days (`mix.js`), no drawbridge and no chime (`sfx.js` `own`), thunder, the plank's
  crack (`lance`), the door and the slab (`ram`, `crash`), sword clangs (synced hits from the shots' `work`). Narration
  (`takeoverScript`, lines at fixed times): day 2 "Day N. Two guards answered the call. Crusaders, ride!" / "The old rope
  bridge creaks..." / "Crack! A plank gives way!" / "The Knight catches him!" / "A storm over the old mausoleum. The door
  creaks open..." / "The door slams shut behind them!" / "It's a trap!" / "Bandits everywhere! Swords out!" / "The Knight
  loses his sword!" / "A shield, just in time!" / "The Golden Apple! The relic is theirs!" / "Wait... the ground is
  shaking!" / "The way out is sealed!" / "Will they get out? Find out tomorrow."; day 3 "Day N. Still trapped under the
  mausoleum." / "Then... the torch flame bends. A draught!" / "Under the tomb, a tunnel!" / "Nobody stays behind. Not even
  the bandits." / "Run! The mausoleum is coming down!" / "Out, just in time!" / "The bandits say thank you... and run for
  it!" / "The Golden Apple comes home! The whole town cheers!", goal and call to action. Titles: the call "Day N: A Crusade
  tomorrow! Guards: comment !join — ..." (owner 2026-12-04), day 2 "Day N: Trapped under the mausoleum — ...", day 3 "Day
  N: The Crusaders brought the Golden Apple home — ...". Tests: `tests/sim.test.js` (the Crusade). Test renders: `npm run
  render -- --real --subs N --story crusade:quest --stills 1.5,4.8,5.9,7.3,9.3,11.1,12.6,14.6,16.4,18.2,18.9,20.6,22.8,24.6,26,29`
  and `--story crusade:home --stills 1.5,4.5,6.8,8.5,10.5,12.5,14.5,16.5,18.5,22`.
  An event that comes back is never told the same way twice running (owner 2026-12-21: "find other events and improvements to make
  them less repetitive", then "yes, go on" to the first three groups and the rule for all). `state.storyCount` counts how many times
  each story was told; the story of a day carries its turn, `nth` (0 the first time; the same one on its later days; a story saved
  before has none and keeps the first scene). From it come the scene (`VERSIONS`, `versionOf` in `stories.js`), the narrator's line and
  the payoff (`storyLine` in `narration.js`: the pool `cue@version` first, else the story's own, in turn). One told before the count
  counts as once; the counts of guild, Halloween, Noble, brawl and pardon were set by hand to 2, so that their next line
  is not the last one said (the Crusade's to 1: its second version comes next).
  - The would-be rebel, three punishments (`rebel.js`, `punishments.js`): 0 the pillory, a tomato lands on the executioner's hood; 1 a
    ride through the square sitting backwards on a donkey, a paper crown on; 2 the castle's mountain of pots to wash, and one falls on
    the head. Six lines, two for each.
  - The crier's proclamation, three gags (`proclaim.js`): 0 the wind steals the scroll; 1 no voice until a sip from the mug; 2 the scroll
    never ends and rolls down off the dais. Behind him the masons at work on the new building, its name on the scaffold. Only for the
    real proclamation (a new goal), not the other calls the crier makes on the same dais.
  - "The guards have learned": every second raid, ambush and smugglers' night (`story.trap`, `story.decoy`, `story.disguise`; the
    shots and scripts under `attack2`, `rescue2`, `ambush2`, `watch2`, `chase2`: `stepKey`). The raid (`raidTrap.js`): the gate opens
    by itself, the ram's crew trips over a rope and a net falls on them all, no house burns, nobody is missing, the chief escapes; the
    next day the bandits mend the gate and he is caught with his loot. The ambush (`ambushDecoy.js`): a cart with no escort, six guards and
    a hen under the canvas; the next day on tiptoe to the den, the ring, hands up. The smugglers (`smugglers.js`, `WATCH2`,
    `CHASE2`): the guards as fishermen carry the crates themselves until a hat falls off the helmet; the next day the boat is
    still tied to the jetty, and the real fishermen want their hats back. Own problem lines, titles and sounds.
  - The stories with a script of their own have a second version too, every second time (owner 2026-12-21: "a second version for
    those that still repeat"): other scenes, script, title, problem line and sounds, dispatched by `versionOf` in each story's file.
    Treasure (`treasureLake.js`): the Mine under water, a raft on an underground lake, a chest with one old boot, and a ring that lets
    the lake run dry over the gold. Football (`footballPig.js`): a pig takes the ball, the winning goal by a head that was not looking,
    the scorer into the trough. Crusade (`crusadeDen.js`): a thief has the Golden Apple; the swamp, the bandits' den by night, the
    apple on the chief's belly swapped for a cabbage, a bucket, the cage; next day the key fished with a pole, the boots knotted, the
    rope bridge taken along. Escape (`escapeBarrels.js`): three barrels with legs, a guard's lunch, a sneeze, and they roll back to
    the Dungeon's door. Eclipse (`eclipseFair.js`): benches and a countdown, the hens go to bed, the town dances, one wakes up in a
    barrel. Falconer (`falconThief.js`): the falcon steals a guard's sausages, eats them on a hat, lands on the falconer's head. Lesson
    (`lessonGoose.js`, still a draft): the teacher asleep, a pupil tells of the giant goose. A day in the life (`dayLate.js`, still a loop):
    the scholar is late. The Grand Joust (`grandjoust.js` `twist`): same shots and rules, other endings of the three bouts (back to front
    in the saddle; the champion hangs on; into the hay).
  Pools whose second line was the last one said before the count start again from their first (`SAID_SECOND` in `narration.js`; the
  lines keep their order, the days saved before must read the same). Fixed with it: legs with no body in "Changing of the guard"
  (`hideGuards` in `life.js`).
  Test: `tests/turns.test.js`; renders with a turn after `#`: `npm run render -- --real --subs N --story "rebel#1"|"proclaim#2"|"raid#1"|
  "raid:rescue#1"|"ambush#1"|"smugglers:chase#1"|"crusade:quest#1"|"escape#1" --stills ...` (without it, the turn that comes next).
  The ambush in the forest (owner 2026-11-13; story `ambush`, `stories/ambush.js`): two days that both take the whole video
  (`takeover: true`, `AMBUSH_SHOTS`), the second the very next day (`urgent`). From 500, with four named guards, no rain or
  snow, never on a day a building must be shown, nor the day before a calendar event or a time-lapse; cooldown 30, weight 3.
  Cast (`BUILD.ambush`): six guards (named first, nameless ones fill), two named merchants on the cart's box, 14-18
  bandits and the cart's cargo; day 2 keeps the same guards and merchants (while they keep their job) and draws six riders
  (named Cavaliers and Knights first, then named guards), the bandits of the ring (8-12 more) and those out cold (3-5).
  The forest is a set of its own east of the map (x 7000, as the Crusade's country, built once and shared by the shots):
  firs and oaks thick along a bending dirt path, bushes, rocks, a fallen trunk, a clearing at z -21 where the cart stops
  and they fight both days; the right of the path is kept clear where the cameras stand. Cameras are placed above the
  ground there (it is about 2.7 m up). Day 1 (`ambush`, runs to the end, a cliffhanger): from above the trees, the
  kingdom's cart (a covered wagon in blue and gold, the banner at the back, two horses), two guards in front and four
  behind (0-4.5 s); beside it at eye level, the name tags (to 8.5); from behind the bushes ahead, the convoy slows, the
  bandits leap out, the horses rear, the guards draw ("Bandits!", to 12.5); the guards round the cart against the bandits
  out of the trees, sword clangs ("Defend the cart!", to 17); the merchant cracks the whip and the cart breaks through
  and races past the camera, the fight behind ("Ride for help!", to 21.5); six guards back to back as more bandits pour
  out of the trees, the camera rising over them ("Six against the forest", then "To be continued..." and "Subscribe to see
  what happens tomorrow", to 30). Day 2 (`rescue`, ends with the usual wide shot, goal and call to action): the guards
  worn out, a few bandits out cold ("Still standing"); more bandits ring them, from above ("Surrounded!"); between two
  guards, the ring closing; a horn, the cavalry gallops down the path past the camera, the leader with the kingdom's
  banner, the cart behind ("The cavalry!"); in the clearing the bandits drop their clubs and run into the trees ("Run for
  it!"); the guards cheer, swords up, the riders circling, the merchants arriving ("Saved!", to 23.5). Nobody gets hurt.
  Narration (`ambushScript`, lines at fixed times): day 1 "The kingdom's cart, deep in the forest." ... "Bandits!" ...
  "Ride! Ride for the town and bring help!" ... "Will they hold? Find out tomorrow."; day 2 "The six guards are still
  standing. Barely." ... "Then... a horn! The cavalry of the kingdom!" ... "Saved! Every guard rides home tonight.", goal
  and call to action. The raid's drums (`mix.js`), sounds `ev_ambush_*` (`sfx.js`), no drawbridge. Titles "Day N: Bandits
  attacked the royal cart 🗡️ ..." and "Day N: The cavalry came just in time 🐎 ...". Test: `npm run render -- --real
  --subs N --story ambush --stills 2,6.5,11.5,14.5,19,23,28.5` and `--story ambush:rescue --stills 2,6.5,11,15,19.5,22.5`.
  The Hall of Justice (owner 2026-11-14; the commenters asked for a court). A goal of its own at 3,400 ("Town of Justice",
  tier `court`, "the Hall of Justice opens its doors"): the building `court` (4 days) and two jobs, the Judge (the villager
  at 3,400, `unique`, and now and then later: pool 0.1) and the Bailiff (pool 0.3); no villager before 3,400 changes job.
  Asking for a judge, a magistrate, a lawyer, a prosecutor, a justiciar ("giudice", "avvocato") now makes a Judge, a bailiff
  ("usciere") a Bailiff (`requests.js`; before, both were the tax collector's). Its lot (`world.js`, laid out last, virtual,
  trees cleared) is the free ground nearest the Town Hall. The building (`buildings.js` `court`): a tall stone hall under a
  slate roof, a portico of six columns on a raised step with a pediment, a great pointed door, tall windows, the gold scales
  of justice on the pediment, two banners on the roof. The courtroom inside (`court.js`) is a room of its own under the
  castle (like the throne room), lit by its own lights: the Judge's high bench on a dais with the kingdom's arms, two
  banners and the gold scales behind it, the clerk's table, the witness stand, the dock, three rows of public benches, a red
  carpet up the aisle, tall windows. Outfits: the Judge in a white coif, a gold chain and a scarlet robe; the Bailiff in a
  black cap and a blue tabard with a black mace with a gold head. Scenes (`VARIANTS`): the Judge `hearing` (at the bench,
  stamping the record with his seal, the clerk writing, a nameless accused in the dock, the public whispering) and
  `verdict` (he rises, his hand up, filmed from beside the dock), both in the courtroom once the Hall stands and with no
  visitor; else `study` (the book of laws at a desk in the croft, the scales of justice rocking on it, his seal). The
  Bailiff: `doorway` (at the foot of the Hall's steps, the mace tapped in his palm) once it stands, else `drill` (the mace
  at a post). The trial (story `trial`, two days, from 1,000 once the Hall stands, six named villagers, cooldown 10,
  weight 3). Owner 2026-11-14 (later): no more "!guilty" / "!innocent" votes; one named villager accuses another, and the
  likes on the two's own comments decide. Day 1 (`trial`): the accused in the dock, the accuser pointing from the witness
  stand, the named Judge and Bailiff when the kingdom has them, the newest named villagers on the benches; both picked first
  among the villagers whose commenters wrote in that day's comments (`names[id].seenDay`, set by simulate.js whenever a
  commenter with a villager or in the name queue writes), then in the last three days, then anyone, so they are likely
  still around. The charge fits the accused's job (`TRIAL_CHARGES`, one or more for every job: the Merchant "buying their
  potatoes for far too little", the Jester "spilling wine on their best tunic", the Farmer "selling them a cart of turnips
  that was mostly mud"...; "their"/"them" is the accuser), and the accuser is a villager whose job fits it when there is one
  (the Farmer accuses the Merchant). "Order in the court!", at the bottom "Accused of ... You two, comment: most likes
  wins!"; the narrator reads "The Merchant stands accused by the Farmer of ..." (`trialCharge`, job labels, never names)
  and asks the two to comment. Day 2 (`verdict`): simulate.js keeps, for each of the two, the most likes on one comment
  they wrote since (`likeCount`, read with the comments; `state.trialLikes`, null for no comment; only the number is kept).
  The one with more likes wins (a tie: the accused); the only one who commented wins; neither: "CASE DISMISSED!", the dock
  and the stand stay empty and the Judge waves the case away. "The verdict...", then "GUILTY!" (the accuser won) or
  "INNOCENT!", the likes under the two names and at the bottom with the sentence; innocent: the accused jumps for joy and
  the public cheers; guilty: a comic sentence (`TRIAL_SENTENCES`: washing every tankard in the tavern, sweeping the market
  square for a week...), the public gasps and the Bailiff leads the accused out up the aisle. The likes are counted once,
  when the next day's run reads the comments. Once the Hall stands, a villager who talked of overthrowing the King stands
  trial first (pickStory, the rebel's turn: charge "talking of overthrowing the King", accused by a guard, a knight, a
  cavalier or the bailiff when there is one; `names[id].trialDay`) and goes to the pillory the
  next day only if found guilty (`storyArc` rebel with `rebel: id`); innocent, they are not pilloried. The quarrel (story
  `quarrel`): once the Hall stands, half the time the two make up before the Judge (`court` on the 'peace' step,
  `buildCourtQuarrel`): the Judge speaks and points, the Bailiff cuts the cabbage in two with a cleaver (the chicken or the
  goat is shared), they shake hands, the public cheers ("Order in the court!", "Case closed!"). Test: `npm run render --
  --real --subs N --built court --gallery "judge:hearing,judge:verdict,judge:study,bailiff:doorway,bailiff:drill"`, and
  `--built court --story trial` / `--story trial:verdict` (a test render shows a guilty verdict, the accuser 12 likes to 7; `TRIAL_LIKES=accused,accuser`
  sets them, `-` for no comment: `TRIAL_LIKES=-,-` the case dismissed) / `--story quarrel:peace`.
  The King's riddle (owner 2026-11-07; story `riddle`, `stories/riddle.js`, the riddles in `src/sim/riddles.js`): over
  two days, like the games, once the Engineers are in the kingdom (2,500), with at least two named scholars and the market
  square, never on a day a building must be shown, cooldown 14, weight 3. Day 1 (`announce`): the town crier reads the
  riddle from the dais in the market square (`proclaim.js`), the named scholars in front; the title says "The King's
  riddle! Scholars: comment !answer", the riddle is written at the bottom of the frame (`footer`) and the narrator reads
  it: "Hear ye! The King has a riddle, and a reward for whoever solves it. ... Scholars: comment exclamation mark answer,
  and your answer!" (a longer shot, weight 4.4). Day 2 (`answer`): the crier reads the answer ("The answer: the
  jester"), the first two named scholars who answered right on the riddle's video stand in front, "Now an Engineer!", and
  are made Engineers (their job; `promote`); nobody right: "Nobody solved the riddle!". Right after the crier (owner 2026-11-07), the first time anyone solves a riddle: the Engineers' Workshop is begun (`engineer_workshop`, two days to build, a lot of its own after the Baths in `world.js`), its building shot "Construction begins" with the new Engineers on the site first ("New Engineer!", `timeline.js`) and the line "The new Engineers break ground for their workshop!"; the construction step keeps a building shot free for it on the answer day (`simulate.js`). Once built, later riddles have no building. How to answer: a comment with
  "!answer" and the answer after it, to the end of the line or the next "!" (`answerFromText` in `requests.js`: only the
  riddles' fixed regexes read it, nothing of the text is kept, and the answer is taken out of the comment before its job
  and name requests are read, so "!answer the jester" never asks to be a jester). Only from a villager who was a scholar
  before that day and is one still after that comment's own request (`state.riddleSolvers`, in comment time order,
  `simulate.js`). The six riddles, asked in order, each once before any comes again (`state.riddlesAsked`): the owner's
  "I'm colorful and I make noise. If I get something wrong, I don't go back home. Who am I?" (the jester, or fool,
  buffoon, joker); the river ("I run through the whole kingdom but I have no legs. I have a bed but I never sleep.");
  a hole ("The miners know me well: the more they take from me, the bigger I grow."); a key ("I have teeth but I never
  bite, and every night I keep the castle shut tight."); the bell ("I hang high in the tower with a tongue but no mouth,
  and when I am struck the whole town hears me."); a candle ("I am tall when I am young and short when I am old, and the
  scholars read by my light."). Italian answers count too (giullare, fiume, buco, chiave, campana, candela). Test:
  `npm run render -- --real --subs N --story riddle` and `--story riddle:answer` (with no answers yet, the first two
  named scholars solved it, for the render only).
  News from the kingdom, by the owner's hand only (owner 2026-12-08, after the commenters of days 52-53 asked for news of
  the Observatory, the new docks and the Mine; story `news`, `manual: true`): `state.news` holds `[{ day, places? }]`
  (kingdom.json and the latest history file); on that day, or the first day after it that no owner story, urgent step,
  calendar event or new goal takes (`pickStory`, after the Noble), one story shot of ~2.6 s for each place standing
  (default `NEWS_PLACES`: the Observatory, the Mine, the Harbor), the camera easing in, a named villager who works there
  (astronomer, miner, sailor or else fisherman; none: the place alone) waving in front with their name tag, the title
  "News from the Observatory" (`stories/news.js`). The first: day 56, 2026-12-10, the day the New Docks begin. Owner
  2026-12-11: one place alone (`places: ['mine']`) gets a 6 s shot, its own line (`NEWS_SOLO` in
  `narration.js`: "News from the Mine! Deep under the hill...") and the title "News from the Mine". Test:
  `npm run render -- --real --subs N --story news --show new_docks`; "news from the kingdom" (`tests/sim.test.js`).
  The King's pardon, by the owner's hand only (owner 2026-12-14: "each time we fix the parser for wrong jobs", an informant
  had lied to the King about those villagers; then the King pardons them and gives each 100 gold; story `pardon`, `manual:
  true`). `node scripts/pardon.js "<name>" ["<name>" ...] [--day N]` (`--list` shows the queue) queues
  `{ day, ids }` in `state.pardon` (kingdom.json and the latest history file); on that day, or the first free one after it
  (`pickStory`, after the news), two shots in the throne room (`stories/pardon.js`, the hall from `throneHall` in
  throne.js): (1) the informant (no name, nobody's villager: a drab cloak and a deep hood) kneels, the King reads his
  scroll, shakes his head, tears it in two and points to the door, the informant scurries off down the carpet and out
  (comic, nobody hurt) while the hall gasps and points; the pardoned stand at the front of the carpet with their tags;
  (2) `pardon_gold`: they stand in a row before the dais, the King comes down and puts a purse from the open chest in each
  hand, they turn to the hall and hold it up under a shower of coins, the tag "Pardoned! +100 gold". The gold (`PARDON_GOLD`,
  stories.js) goes to each one's commenter that day (`grant` in coins.js, `state.coins`). Title "The informant lied to the
  King". The first: DiesAlotol (made a baker, then a would-be traitor, by the parser; fixed 2026-12-11 and 12-14). Test:
  `npm run render -- --real --subs N --story pardon` and `--story pardon:gold`; "the King's pardon" (`tests/sim.test.js`).
  A Noble, by the owner's hand only (owner 2026-11-07; story `noble`, `manual: true`: never drawn by chance, never from a
  comment). `node scripts/ennoble.js "<name>" [--day N]` (exact name, any case; `--list` shows the Nobles and the queue)
  queues the villager in `state.ennoble` (kingdom.json and the latest history file). On that day (default: the next run),
  or the first day after it that no owner story, urgent step, calendar event or new goal takes (`pickStory`), the King
  gives the title in the throne room (`throne.js`, as for a Knight: the hero walks up the carpet past the newest named
  villagers, kneels, the sword on each shoulder, "Now a Noble!"), then a second shot (`noble_manor`, `stories/manor.js`):
  the camera on the sign by the garden gate, "NOBLE" in gold and the name under it (`plaqueTexture`), pulling back to the
  manor (stone and timber, slate roof, a round corner tower with its pennant, a walled garden), the Noble waving at the
  gate, the neighbours cheering. Narration: "By order of the King, one of our villagers kneels... and rises a Noble!" and
  "And every Noble needs a manor. Read the name on the sign!" (names never read). An honour, not a job: the villager keeps
  their job; `names[id].noble` is the day. In both shots the Noble is dressed as one (owner 2026-11-07: light blue, with a
  cloak; `nobleAttire` in `outfits.js`): a light blue tunic, a light blue cloak with a white fur collar, a gold clasp,
  chain and belt, a soft light blue cap with a white feather. The manors: `MANORS` (8) lots `manor0`... on free ground nearest the Noble
  Quarter (`world.js`, laid out last; virtual, so the Second Wall's line never moves; `clearTrees`). The k-th Noble (by
  day, then id: `nobles()` in `stories.js`) lives in the k-th, and it stands in every video from then on (`buildings.js`
  `manor`). The first Noble: jeff-games-CW (#0, the kingdom's first villager), queued for day 23, so after the night raid
  (days 23-24). Test: `npm run render -- --real --subs N --story noble --stills ...` (the first queued villager).
  Two more stories that take the whole video (owner 2026-11-05: "Subscribe to join the kingdom" at the bottom,
  `footer`; owner 2026-11-07: once, on the last story shot only, not on every shot: `main.js`). Like a day in the life, they keep the counter and the day line at the start
  (`plan.stats`). Unlike it, they end at 23.5 s with the usual wide shot, goal and call to action (`OWN` in `makePlan`,
  `timeline.js`; the wide shot in the light of their own day, `dusk`). Both have their own narration (`takeoverScript`
  in `narration.js`: one line a shot, then the goal and the call to action, names never read aloud), title and sounds
  (`ev_escape_*`, `ev_eclipse_*` in `sfx.js`). Never on a day a building must be shown.
  - The Dungeon escape (`escape`, `stories/escape.js`, `ESCAPE_SHOTS`): from 3,250, once the Dungeon stands, with at
    least two named prisoners and a named guard, no rain or snow, cooldown 30, weight 3. Shots: at night in a cell (a
    set under the stair head), a named prisoner pulls the loose stone out of the back wall and crawls into the tunnel
    behind it, the other named prisoner after him (0-4.5 s); in the morning a paving slab of the market square lifts,
    the prisoners climb out one by one and tiptoe off, a woman drops her basket (to 9 s); a named guard runs up out of
    the Dungeon's stairs and blows his horn, two more after him (to 12.5 s); the chase between the stalls, a prisoner
    leaps a barrel, a guard slips on the cabbages of a tipped cart and sits down (to 17.5 s); caught at the bread cart
    with their mouths full (the named baker behind it when there is one), hands up, and marched off chewing and waving
    (to 23.5 s). Up to four named prisoners, three named guards (`story.prisoners`, `guards`, `baker`). Comic: nobody
    gets hurt. Title "Day N: The prisoners escaped! ⛓️ ...". Test before anyone is a prisoner: `--story escape` makes
    three named villagers prisoners for the render only (`testRender` in `pipeline.js`):
    `npm run render -- --real --subs 3300 --built dungeon --story escape --stills 1.5,3.8,6.5,8.3,11,13.5,15.8,19,22.5`.
  - The solar eclipse (`eclipse`, `stories/eclipse.js`, `ECLIPSE_SHOTS`): from 500, only on a clear day, with at least
    three named villagers, cooldown 45, weight 2. Noon in the market square, the camera tilts from the people up to the
    sun as the moon's edge touches it (0-4.5 s); the light fails, the named villagers stop, stare and point (to 9 s);
    comic panic: one runs in circles, one hides under the handcart, one walks about with a bucket on his head, the named
    crier hurries across ringing his bell (to 13.5 s); the total eclipse, the black sun with its ring and the stars,
    torches lit, the camera tilting down to a named scholar (else a priest or bishop) on a barrel, book held up, his tag
    "It's only the moon!" (to 18.5 s); the light comes back and the square cheers (to 23.5 s). Nothing magic: the
    narrator says it is the moon. The moon and the dark are `env.js`'s (`set(..., eclipse)`: the moon's disc slides over
    the sun, the sun and sky light fail in the last part, the corona and the brightest stars come out, the town's lamps
    light), driven by the shot's `eclipseAt(u)`. Title "Day N: The sun went dark at noon 🌑 ...". Test with
    `npm run render -- --real --subs 3300 --story eclipse --stills 2,4.2,6.5,8.5,11,14.5,16.5,17.8,20,22.5` (forced clear).
  The games at the Tournament Ground (owner 2026-10-27, reworked 2026-10-28): two events of their own, the chariot race
  (`race`) and the joust (`joust`), each over two days once the Tournament Ground stands (no rain or snow, cooldown 14).
  Day 1 (`announce`, scene `stories/games.js` on the crier's dais of `proclaim.js`): the town crier reads the
  proclamation, named guards in front; the title says "Guards: comment !join" and the narration says every guard may
  enter by commenting join with an exclamation mark. Owner 2026-10-29: only "!join", anywhere in the comment
  (`joinFromText` in `requests.js`, a fixed regex; a plain "join" does not count; owner 2026-11-23: "join!" counts too, the voice said "type join!"; owner 2026-11-24: "! join" with a space too, not after a word, "Great video! Join the rebels" does not count), from a commenter whose villager is a
  guard since before that day and still one after that comment (never one made a guard that day, never the Captain of
  the Guard) puts the villager once on `state.gamesEntrants`
  (`simulate.js`, `diff.joins`; owner 2026-11-24: "a guard since before that day" is the job before the day's comments,
  `jobBefore`, so a guard whose earlier comment asked for the job they already had, "I wish to join the joust", still
  enters: Clunkiesttunic0 was left out of the joust of day 40 that way); the list is emptied when a game is run. Owner 2026-11-01: a "!join" counts only in the
  comments read on the results day, the ones on the announcement (`gameOpen` in `simulate.js`), so the list is empty for
  the next games. Owner 2026-11-23: a games' announcement the owner set (`storyArc.owner`) also takes the "!join" read on
  its own day, the comments on the video before (the owner's pinned invitation of 2026-11-22: The_Knight_Of_Dice and
  The_Kubas182 had been left out of the joust and were put on the list by hand). Day 2 (`results`): the riders are drawn
  (`drawGuards` in `stories.js`) among the guards on the list (still guards that day), then the other named guards fill
  the places left (owner: fill with random guards); each draw is weighted
  by seniority, the guard named longest ago 1.9, the newest 1.0, the rest in proportion. Only named guards, never the
  Captain of the Guard; the race needs four, the joust two (`GAMES`). The owner can set a game for a day:
  `state.storyArc = { id: 'joust', step: 'announce', day, owner: true }` (in kingdom.json and the latest history file) comes
  before the calendar and a new goal's proclamation (`pickStory`); owner 2026-10-29: the joust announced on 2026-10-30,
  the results after Halloween. Owner 2026-11-07: the night raid forced the same way for day 23 (`{ id: 'raid', step: 'attack',
  day: 23, owner: true }`); a story the owner starts at its first step now hands that day's story on to the next step
  (the rescue needs it), as one begun by chance does. The owner may also name the raid's missing villager (`missing`, a villager id, on that
  `storyArc`; owner 2026-11-07: #219 BENDYX20II instead of the drawn Fish-geo-dash; the draw is still made so the rest of
  the cast stays the same). The race (four chariots on the far straight) or the
  joust (two riders over the tilt: the winner's lance breaks on the shield, the loser rocks in the saddle, nobody falls;
  scene `stories/joust.js`), then a second shot in the new throne room (`stories/throne.js`, step `crown`, added by
  `timeline.js`): the winner walks up the red carpet between the other riders and named villagers, kneels, the King
  (the channel's owner, the same King as the royal visit, standing) touches each shoulder with his sword, and the winner
  becomes a Cavalier (race; job `cavalier`) or a Knight (joust): `promote` sets the job and
  `names[id].cavalierDay` / `knightDay`. The throne room is a closed hall of its own under the castle (pillars,
  banners, the royal arms over the throne, torches with their own lights). The quintain is gone. A saved arc of the old
  three-day games is dropped (`pickStory`: a step that no longer exists). Seven named villagers sit in the far stand with
  name tags. The Cavalier fights like a knight (sparring and the straw dummy in the lists).
  Earned titles (owner 2026-10-28): the Knight, the Cavalier and the Captain of the Guard are only won at their tournaments
  (the joust, the chariot race, the guards' tourney). Both jobs are `earned` in `tiers.js`: never drawn for a villager
  (`jobFor` makes the Harbor tier's knights guards), never in `availableJobs`. Asking for a knight, captain, commander,
  cavalry and the like makes a guard (`requests.js`). The 80 or so villagers who had asked to be knights before became
  guards on the next day (`assignNames`: an earned job with no `knightDay` / `cavalierDay`, or an apprentice waiting for one).
  Test with `npm test` ("a Knight and a Cavalier are only won").
  One Knight at a time (owner 2026-11-21, `promote` in `stories.js`): when the joust makes a new Knight, the Knight before
  goes back to the guards (`names[id].guardAgainDay`; their `knightDay` stays as a record, the job is what counts), so
  they may ride the next joust. While a story the owner set for a later day waits (`state.storyArc`), no story of several
  days begins at random (it would take the owner's place). Owner 2026-11-21: the joust forced for day 39 (2026-11-23, the
  announcement; rain that day) and day 40 (2026-11-24, the Grand Joust), `state.storyArc = { id: 'joust', step: 'announce',
  day: 39, owner: true }`; blueberry9333 (Knight since day 17) goes back to the guards on day 40. Tested in "the games at the
  Tournament Ground".
  The decree (owner 2026-10-28): the rule is announced once. Story `decree` (`once: true` in `STORIES`, read on the first
  day it can be once the Tournament Ground stands, after a story of several days and before the pillory; never drawn at
  random): the crier's dais of `proclaim.js` (`buildDecree` in `stories/games.js`), five named guards in front, the title
  "Knight or Cavalier? Win the tournament!"; the narrator: "Hear ye, hear ye! From this day, guards become Knights and
  Cavaliers only by winning at the Tournament Ground!". Test with `npm run render -- --real --subs 2310 --story decree --stills 3.5,5.5`. The lists are bare earth (the Tournament Ground's pad is `dirt`, not paving). Synced lance sounds (`lance` hit, `hooves` bed, the fanfare in the throne room). Test with
  `--story race`, `race:results`, `joust`, `joust:results` (`--built tournament` on a kingdom without one).
  Six more stories (owner 2026-10-27, after the YouTube stats: the days with a story kept more viewers to the end):
  - The ship (`ship`, `stories/ship.js`, from 500 subscribers once the Harbor stands, no rain or snow, cooldown 14): a
    merchant cog with a name (`SHIPS`) and a port sails along the quay and comes alongside the end of
    the middle pier while six named villagers wave; the next day four named porters (sailors, merchants and the land's folk
    first) carry crates and sacks down the gangplank to a pile by the quay; then she sails away. The harbor's own moored
    ships (`life.js`, `boats[].mesh`) are hidden during these shots. Test with `--story ship`, `ship:unload`,
    `ship:leave` (`--built harbor` on a kingdom without one).
  - The new bell (`bell`, `stories/bell.js`, from 4000 subscribers once the Bell Foundry stands, and a Cathedral or a
    Chapel, cooldown 40): the bellfounder (a named one when there is one, the same all three days) knocks out the furnace's
    tap and the bronze runs down a clay channel into the mould; the mould broken open, the bell rung three times in a timber
    frame; then hauled up the face of the Cathedral's south-west tower (else the Chapel's) by five named villagers on the
    rope. Test with `--story bell`, `bell:cool`, `bell:raise` (`--built bell_foundry,cathedral`).
  - Lost in the fog (`fogboat`, `stories/fogboat.js`, only on foggy days, once the dock stands, cooldown 10): a fisherman
    rows home up the river out of a thick fog (the shot's own fog density, `fog` on the story, `env.set(..., fog)`); on the
    end of the pier named villagers keep a beacon fire burning, ring a hand bell and wave torches, and cheer when the boat
    comes alongside. The Lighthouse (100000 subscribers) is not needed. Test with `--story fogboat` (the test render makes
    the day foggy).
  - The census (`census`, `stories/census.js`, from 250 subscribers once the Counting House stands, cooldown 21): a clerk
    (a named reeve, tax collector, teacher or philosopher when there is one) writes in a ledger at a table by the door while
    five named villagers step up one by one; the title counts up to the kingdom's number (`count`, the subscribers), and the
    narration says it. Test with `--story census`.
  - The pie eating contest (`pies`, `stories/pies.js`, from 50 subscribers once the tavern stands, cooldown 12): three
    named villagers at the far table of the tavern (`freeTable` in `tavern.js`), a stack of six pies each; the winner
    (`story.winner`) clears the stack and throws up their arms, the other two slump over their last pie. Test with
    `--story pies`. Owner 2026-12-09 (from the comments of day 54, the day before the contest, six asked to be in it): a
    comment asking to join, enter, take part in or be put in the (pie eating) contest, or just "Pie", puts the commenter at
    the table (`pieFromText` in `requests.js`, `names[id].pieDay`, the last 14 days; more than three asked, three drawn
    among them; cleared once they have eaten, the others wait for the next contest). The places left are drawn as before.
  - The regatta (`regatta`, `stories/regatta.js`, from 30 subscribers once the dock stands, no rain, snow or fog, cooldown
    14): three rowing boats in red, blue and gold race down the river to the end of the pier, a named rower in each
    (fishermen and sailors first), four named villagers cheering by the finish pennant; the winner crosses first and raises
    an arm. Test with `--story regatta`.
  - The brawl in the tavern (owner 2026-11-17, a commenter had asked for a tavern fight several days running; `brawl`,
    `stories/brawl.js`, from 50 subscribers once the tavern stands, cooldown 12, weight 2, or 8 while someone who asked in
    the last 14 days waits). Who fights: first the commenters who asked ("tavern fight", "bar brawl", "a fight in the
    tavern", "rissa in taverna": `brawlFromText` in `requests.js`, `names[id].brawlDay`, cleared once they have fought; the
    words are taken out before the job requests are read, so they never ask for the innkeeper or the guard), then named
    villagers drawn among the newest; a named innkeeper or brewer behind the bar, two named guards, two named drinkers who
    throw. One shot of 11 s (`BRAWL_SECONDS`, `seconds` in `timeline.js`) with hard cuts inside it, all in the open strip along
    the tavern's front wall (the drinkers on the two benches along it are gone): the two argue and one shoves the other;
    slow motion (`SLOWS`, a quarter speed, `act`/`real` turn the shot's seconds into action time and back): over the shoulder
    of a drinker winding up a tankard, side on as a haymaker misses (the other ducks, only their hat flies off) and the
    tankard spins between the two heads spilling ale, then from low behind them as a counter-swing misses and a stool hurled
    from the top of the bar smashes on the floor behind them; full speed, the one who dodged staggers into a small table and
    sits down hard as it tips over. The door bursts open (slow motion again: the leaf, daylight and dust), everyone freezes,
    two named guards stride in and one points. The bill: one hammers the table back together, the other sweeps up the stool,
    the innkeeper stomps with both arms up, red in the face, steam over the head ("Furious!"), the guards look on. Name tags
    over the heads in every part (at most four), banners "A brawl in the tavern!", "The guards!", "Fix what you broke!"; synced
    sounds (the shove, the tankard, the stool, the table, the door, the hammer); title "A brawl broke out in the tavern 🍺".
    Comic: every swing misses, nobody gets hurt. Never on a tavern day (the brawl is the tavern's shot). Test with
    `npm run render -- --real --subs 3140 --story brawl --stills ...` (the shot's times are in the `[shots]` line).
  The night raid (owner 2026-10-30, after the views of the shorts dropped: an event that breaks the format; `raid`, scene
  `stories/raid.js`): two days that take the whole video (`takeover` in `STORIES`; `makePlan` in `timeline.js` lays out
  `RAID_SHOTS` with hard cuts, no hook, no counter or day label; nobody is shown at work, so nobody loses their turn). Day 1
  (`attack`, at night, all 30 s, the video loops): a burning arrow into a roof (0-2 s), the bandits come out of the
  northern woods with torches while the named guards run along the Second Wall (2-6), close on the named guard first to
  the gate (tag "First to the gate", 6-11), outside the gate the ram and the named guards on the gatehouse with the small
  line "Subscribe to join the defense" at the bottom (`footer`, 11-15), the doors burst open and the bandits pour in
  (15-18), a named villager's house burns with their name on the door ("Their home") and named neighbours at the buckets
  (18-24), smoke and silence over the three burning roofs, the camera back on the first shot's view (24-30). Day 2
  (`rescue`, the very next day: `urgent`, before the calendar and a proclamation; nothing begins that day): named
  carpenters and masons repair the house (0-5), five named guards (the one first to the gate leads) charge the bandits'
  camp at the edge of the woods, the bandits run, the missing named villager is untied ("Free!", 5-12), they walk home
  through the open gate between named villagers clapping ("Welcome home!", 12-19), the crier: "The bandits are gone!"
  (19-23.5), then the usual wide shot, goal and call to action. The narrator has a script of its own, each line at its
  time (`raidScript` in `narration.js`; names never read aloud: "And one of them was first to the gate.", "Look whose
  house is burning." while the name is on screen). The numbers: the guards on watch that night (one guard in twenty, at
  least five; the kingdom had 439 guards, "only 439 guards" against 40 bandits made no sense) and about twice as many
  bandits (30 at least), the population. The gate: open land outside (no plot within 55 m of the road out, so the camera
  outside films the gate), houses inside, the northernmost such gate (changed 2026-11-07, below); the narrator names its side ("The north gate
  fell."). The three houses: the named villager's house inside the wall nearest the gate and the two next to it; they
  are not changed in the state (repaired the next day). Bandits have no names: black clothes, a black bandana round the
  head, a dark red one over the face (`BANDIT` in `outfits.js`). Titles: "Day N: The kingdom was attacked tonight 🔥 +X
  villagers — N in the kingdom 👑 #shorts", then "Day N: The guards brought them home 🛡️ ..." (`metadata` in
  `src/publish/index.js`). Sound: war drums that quicken to the breach and stop at 23.5 s, no tune (`makeRaidMusic`), the
  ram (`ram`) and the gate giving way (`crash`) as synced hits, no birds, drawbridge or chime that night. Drawn at random
  (weight 3) from 500 subscribers once the Second Wall stands with five named guards, no rain or snow, never on a day the
  video must show a building, nor on the eve of a calendar event; cooldown 30 days. The owner allowed for this event a
  named villager whose house burns and one who goes missing (freed the next day); still nobody gets hurt.
  Owner's changes to day 1 (2026-10-30, after the first preview): nobody but the bandits outside the walls, and the streets
  empty all night (`quietTown` on the shots: `life.hideWalkers`, the castle guards off); the bandits run straight down
  lanes clear of the land's trees and the houses (`obstacles`, `clearLanes`; the woods leave those lanes free), never
  through them; the guards on the wall stand on the wall walk (`wallWalk`: the top of the nearest piece of the Second
  Wall); the run to the gate filmed from higher and to the side so the guard and the four behind him are all in the frame;
  the guards on the gatehouse are named and shoot arrows (bows, white fletching) that stick in the ground in front of the
  bandits; at the breach each of four guards holds off one bandit a step apart (blow for blow, clangs) while the others run
  in single file through the middle of the gate and fan out only past them; more flames on the burning roofs, flames in
  every front window with black smoke pouring out (`blaze`); the neighbours throw the buckets onto the house, not the
  street (`buildFire`, also the ordinary fire story); the three houses turn black, windows dark, when the narrator says
  they are gone (24.4 s: they are built on their own like the houses built that day, `burn(k)` in `houses.js`). The loop
  is kept. Owner's changes to day 2 (2026-10-30): the bandits' camp is in a clearing deep in the woods, far from any house
  (`campSite`: at least 80 m from every plot, dry ground, no tree of the land within 13 m, the guards' way in and the
  bandits' ways out clear; `clearing` rings it with trees), and two of the five named guards stop and shoot arrows at the
  ground just behind the bandits as they run (nobody hurt). Owner's changes 2026-11-08 (day 24: the town had grown out to
  the camp, which stood among the houses outside the wall, and the rescue shot began inside a house; the carpenters of the
  morning-after shot stood still inside the house's oversailing upper floor): the camp is far from everything, best by a
  wood (`campSite` in the gate's frame up to 500 m out and 400 m to either side: 90 m from every plot, lot and field, 30 m
  from roads and tracks, clear of the river, fairly level; the spot with the most trees of the land 16-70 m round it); the
  camera's height is taken from the ground there. The camp exists only in the shot, nothing of it is in the kingdom. The
  rebuild's scaffold stands 0.5 m further out, clear of the jetty (`buildRebuild` in `house.js`), and the crew lean into
  each blow and look along the wall. Test: `npm run render -- --day 2026-11-08 --stills 3.5,5.2,8`. Owner's changes 2026-11-07 (the first video of day 23 was at
  the north gate on the hill: on a slope, some shots showed nothing): never a north gate (`raidGate` in `stories.js`). The
  town has grown past the Second Wall, so every gate has houses outside: the gate chosen has the wall straight beside it,
  flat ground, three occupied houses inside near it, and the widest road out clear of plots (ties: the fewest plots
  outside, then the northernmost); its way into the town (`gate.in`) is found by the wall itself, not toward the castle (wrong
  where the wall bends). On the night of the attack the houses outside the wall in front of the gate (45 m either side of
  the road, 90 m out: `outsideGate` in `raid.js`) are not drawn; they stand again the next morning. The bandits come out of
  the woods along at most 12 lanes, so the trees stand between them. "Subscribe to join the kingdom" at the bottom of the
  last shot of day 1 only (owner 2026-11-07: once at the end, not on every shot; "...the defense" on the fight is gone; day 2
  ends with the usual call to action), the narrator says the woods on the gate's side,
  and the last line of day 1 is "And one villager was missing. Was it you?". Test with
  `npm run render -- --real --subs N --story raid` and `--story raid:rescue` (stills: `--stills 0.4,4.5,8,13,16.5,20,26`).
  The people in a role are named villagers of that job when the kingdom has them (owner 2026-10-25, `roleCast` in
  `stories.js`): the guards beside the heroes against the bandits (`guardCast`) and the King's banner guards in the
  procession and at the feast (`escort`) are named guards or knights, the folk with torches against the wolves named
  farmers, peasants, shepherds or woodcutters (`folk`), the neighbours passing buckets in the fire's chain named villagers
  (`chain`), up to three named carpenters and masons rebuild, five named villagers carry sandbags. An event with more than
  four name tags shows them small, taking turns (`overlay.js`). The fire and the rebuilding are seen from high over the
  street in front of the house (the old camera over the roofs across the street hid the people in the terraced rows).
- Owner rules 2026-10-21: (1) a commenter who writes they could not find themselves in the last short
  ("can't see myself", "my name wasn't there", "non mi vedo"; `complainsFromText` in `requests.js`) gets
  `complainDay` and comes first in the next video (`featured.js`). Owner 2026-10-27: so does one asking to be seen, "Day 3
  of asking to be a baker", "am I a guard?", "what job do I have", "my comments haven't been heard" (same regex).
  Owner 2026-12-08: "I wasn't there" is a complaint only alone or followed by "in the video"; "I wasn't there for the
  battle" speaks of the story's event.
  The waiting list (owner 2026-12-02, from the comments of 2026-11-28..30: those asking every day, "day 27 of asking", the
  judge for 28 days, felt ignored, yet most were apprentices waiting for a trade not reached yet; spec
  `docs/superpowers/specs/2026-12-02-waiting-list-design.md`): an apprentice's name tag reads "Apprentice Judge · at 3,400"
  (`apprenticeLabel` in `requests.js`, the tier that brings the trade; `overlay.js`, `timeline.js`), and with an apprentice
  on screen the narrator says how many wait for that goal's building and when: "2 apprentices wait for the Hall of Justice:
  3,400 subscribers, or 1,000 gold in the Treasury." (`waitingList`; the gold only while the Treasury saves for that goal,
  what it still needs; the shorter line without the gold when the shot is short). It counts every apprentice of that goal,
  not only today's requests, and plays for an apprentice shown for a complaint too. No extra seconds of video (the owner
  chose tag + voice over a card). On a short apprentice shot (2026-12-01: 2.6 s) the line takes a shorter wording, down to
  "Judges at 3,400!", and the apprentice's routine work line ("Learning the trade") is not said. Test:
  `node --test tests/waiting.test.js`.
  Trade titles by the owner's hand (owner 2026-12-02: lorenzo4797, merchant, "day 27 of asking the monopoly of potatoes", is
  the "Potato Merchant"): `node scripts/title.js "<name>" "<Title>"` (`--remove`, `--list`) sets `names[id].title` and
  `titleJob` in kingdom.json and the latest history file; the name tag shows the title in place of the job while the villager
  keeps that job (`tagSub` in `requests.js`, `overlay.js`, `timeline.js`). Never from a comment; never a royal, noble or earned
  title (`giveTitle` refuses king, lord, duke, noble, sir, knight, captain...). Owner 2026-12-02: the Potato Merchant sells
  potatoes: a title with "potato" fills his stall (the little stall, the market stall's counter and its scales) and his cart
  with heaps of potatoes and a sack (`goodsOf` in `main.js`, `goods` in `buildWorkScene`, `potatoHeap` in `work.js`,
  `M.potato`). Test: `node --test tests/titles.test.js`. (2) Dropped 2026-10-22 (owner): there was no
  story event on days with 15 or more new commenters; now a story can happen on any day. (3) No scene
  again within 3 days (`src/sim/scenes.js`, `state.sceneLog`): the simulation now picks the tavern yes/no,
  each villager's scene variant and the everyday shot, and saves them as `diff.scenes` (the renderer uses
  them; older saves still pick in `timeline.js`). (4) Stories over several quiet days (`steps`, one a day,
  `state.storyArc` waits for the next quiet day): merchants arrive / dance round a fire at night with named
  villagers (`camp.js`) / leave with named villagers waving; the King arrives / holds a feast in the square
  (`feast.js`) / rides home; archery heats / final; flood rises / recedes ("the wall held"); quarrel / peace.
  Test a step with `--story merchants:camp`. `node scripts/replan-day.js <day> [--save]` plans a saved day
  again with the current rules (used for 2026-10-21, whose short the owner took down).
- Second Wall (owner 2026-10-21: never over houses, may leave houses outside, must reach the river): its
  route is planned on the day it begins (`src/sim/wall.js`, saved as `state.wall2.pts`): a zigzag line on
  rays from the town centre, chosen to miss houses, lots and fields, from the west bank round the north and
  east to the south bank (the river closes the rest), a tower at every corner, gates where roads cross,
  square to the road (owner 2026-10-21; the wall turns into the gate towers; roads are drawn up to the
  gates, `terrain.js`). Houses in its way move to the next free plot, checked every day so a change to
  `wallLayout` moves them too (`ensureWall2`, `diff.housesMoved`); new houses skip plots on it
  (`nextFreePlot`, `state.nextPlot`).
  Never over a field or a building lot either (owner 2026-10-22: it crossed two wheat fields and then the
  quarry): the route may go far out (up to 2x the first plan) round them, and a saved route that crosses one
  is planned again once (`crossesFields`, `ensureWall2`).
  It goes up in stretches from the gate nearest the market, over low foundations along the whole route.
  `w.wall2` (the old ellipse) still only shapes the plot list, so plot ids and positions stay stable.
- Taller houses (owner 2026-10-22): once the Second Wall is begun, a newcomer with no free bed first makes
  the lowest house inside the walls one storey taller (`raiseHouse` in `simulate.js`, `insideWall2` in
  `wall.js`; up to 3 storeys, +2 beds each; `h.floors`, `h.cap0` = capacity as built, `diff.housesRaised`);
  new plots (outside the walls) only when every house inside has 3 storeys. `houseFloors` gives a house's
  storeys for the simulation and the renderer. The video shows one raised house: the scaffold goes up and
  the new top storey rises under its roof (`buildAnimatedHouse(..., { raised })`; the top storey is its own
  layer, `top`, in `houseKit.js`), with the narrator line `raised`. No gardens behind the houses (owner
  2026-10-22): no vegetable beds, sheds, carts or wattle fences; only a woodpile and barrels beside them.
- Guards on the walls (owner 2026-10-21, `wallwatch.js`): day watch (walks, stops, looks out), night watch
  by a brazier at dusk, changing of the guard (march up, salute, the old guard leaves), on the castle walls
  (guard variants `walls`, `wallnight`, `change`) and on the Second Wall once finished (`wall2`,
  `wall2night`, `wall2change`; `sceneReady` in `scenes.js`). About 40% of the guards up there carry a bow
  and quiver instead of the spear. The everyday guard shots are patrol, sparring or the changing of the
  guard. The castle's background guards (`life.js`) are hidden during these shots. Test with
  `--real --gallery "guard:change,guard:wall2night"` (the Second Wall ones need a state where it is done).
- Terraced houses and dense plots (owner 2026-10-23): inside the Second Wall every house fills its plot's frontage
  and the gap to the next, square to the street with its front on one line (`streetLine` in `houses.js`), so
  the streets read as rows. New houses take the dense plots (`w.densePlots`, ids from `DENSE_ID`, narrow
  5-7 m frontages close together, laid out after everything else; `s.plotsV` 2, `s.nextDense`), passing over any
  plot a standing house covers, so houses already built never move and more fit on each street (at 1300
  subscribers, 47 of the new houses stand inside the walls). The old plot list (`w.plots`) stays for them.
- More house looks (owner 2026-10-23, `houseKit.js`): of the timber-framed houses, 3 in 10 turn their gable to the
  street (`gabled`), 2 in 10 have a shop on the ground floor with a counter of goods and a red or blue awning
  (`shop`), 1 in 10 are red brick with crow-stepped gables front and back (`brick`, material `brick`); picked by
  plot id in `houseShape` (`houses.js`).
- Training yard (owner 2026-10-23, `castle.js`): a sanded square in the castle courtyard between the well and
  the barracks, with a rail fence, two straw dummies, a rack of spears and two shields. The guards' and knights'
  straw dummy drill (variant `dummy`) now happens there instead of in their croft (`castle.training`,
  `workPlace` in `main.js`); the sparring shot is right beside it.
- Woodcutter (owner 2026-10-21): only the arm holding the axe moves (one-handed overhead chop, the body
  and the other arm stay still); the handcart scene is no longer picked.
- Wheat fields (owner 2026-10-22, `buildWheat` in `ambient.js`, everyday shot `wheat`): many farmers in one
  field. July to November the harvest (three reapers with scythes at the edge of the ripe wheat, two
  binding sheaves, one loading a cart, stooks), March to June hoeing and sowing in the young green wheat.
  Test with `--gallery ambient:wheat` (add `--date 2026-04-15` for spring).
- Who is shown at work (`src/sim/featured.js`, owner 2026-10-20): picked by the simulation and saved as
  `state.featured`: villagers named today first (the narrator welcomes only jobs on screen), then granted
  requests, never a job the previous video showed (`diff.avoidJobs`), one per job. Owner 2026-10-29: never the same
  scene twice in a video, so one villager per job on screen with no exception (two blacksmiths who had both complained
  were shown at the forge with a fisherman each); a complaint keeps its place until they are shown, up to 3 days, so the
  one left out comes first the next day (`pickFeatured` in `featured.js`). Saves without
  `featured` use the old rule to know what the previous video showed.
- Nobody of the day's story has another shot that day (owner 2026-12-25: the rebel of day 71 was the rat catcher five seconds later).
  `pickFeatured` takes the story's `cast` and leaves them out; a granted request waits for the next days. Exceptions: a shot the
  owner asked for (`spot`), a complaint, or a day with too few others. Test: `tests/sim.test.js`. The same for the pews and the
  tavern's tables: today's newcomers and the story's people are not seated there (`elsewhere` in `timeline.js`, `tests/split.test.js`).
- The narrator tells only what is on screen (owner 2026-12-26: day 72 told "our guard spots a fox on the walls" and "Level 1: a ledger of
  counsel!" over 11 s of the tavern). A line on something seen (a level, the day's small event, a house, a building's progress: `SEEN` in
  `narration.js`) is said over its own shot or not at all, and the weather is never told in a room. The acts in the tavern and in the church
  have three lines: how they begin and go on (`MORE.act`, in that order), and how they end, at that very moment (`ACT_END` in `lines.js`). The caravan's lines
  name only what the caravan has. A level bought is always shown, also in the trades with one scene only (until then twenty-three of them were
  told and never seen). Tests: `tests/audio.test.js`, `tests/split.test.js`, `tests/indooracts.test.js`.
- A "how it works" episode on a day the owner asks for: write it in `state/howto.json` with that date (`{ "id", "date", "villager" }`), and the
  daily run takes it, whatever the chance and the gap say. It counts as one of the month's three (owner 2026-12-26: the moat on 2026-12-27).
- `npm run render -- --day 2026-10-20` renders a saved day again with today's code (read only,
  `output/<day>_en_again.mp4`). Replacing a published video is the owner's call:
  `node scripts/republish-day.js <day>` uploads the re-render (old id kept under `replaced` in
  `state/published.json`; the old video is left as it is). Day 2026-10-21 was replaced (FtbcqR75UUc, then uploaded again as aUlKLkUDX88 at the owner's request).
- Everyday shots (`ambient.js`, `everyday.js`, owner 2026-10-20): when the update has room, guards
  (odd days, and in winter: patrolling the castle wall walk or sparring in the courtyard), else one of
  farmers hoeing in the field nearest the castle, a shepherd with the flock on the grass beyond the fields,
  or washing day at the river; never a job already shown yesterday or today; a named guard, farmer or
  peasant not shown elsewhere gets the name tag. Test one with `--gallery ambient:pasture`.
  They also introduce new villagers (owner 2026-10-23, `INTRO`/`introVariant` in `scenes.js`): a villager named today
  whose job has an everyday shot is shown in it with the big name label, alone (no visit, `intro` in `pickFeatured`):
  a new guard comes on duty at the changing of the guard (on the Second Wall once it stands), a knight spars, a farmer
  works in the wheat or the fields with the others, a peasant at the washing by the river, a shepherd with the flock.
  Not in winter for the land ones, not a scene shown in the last 3 days. They are also ordinary scenes of those jobs
  (`fields`, `wheat`, `laundry`, `pasture` in `VARIANTS`, away scenes drawn by `ambientScene` via `awayScene`).
- Villager shots vary (owner 2026-10-20): every common job has 2-3 scenes, one picked per villager and day
  (`VARIANTS` in `timeline.js`; `'job:variant'` entries in `JOB_SCENES`, `work.js`): guards on the walls,
  sparring or at the straw dummy (`drills.js`); farmers hoeing, sowing or reaping; the smith at the anvil,
  quenching or at the bellows; the fletcher shooting at a target... The croft shots cut in hard and move
  the camera a different way each time (`CAM_STYLES`). Through their eyes (owner 2026-10-29, `pov.js`; OFF for now, `POV_ON = false` in `scenes.js`:
  two bodies showed one inside the other; saves that planned one render the usual shot, `--pov` still forces one): one villager shot,
  not again within 3 days (`state.sceneLog.pov`, `diff.scenes.pov = { id, mode }` from `planScenes`), starts behind
  and above the villager, pushes in through the back of the head and stays at the eyes (wider lens 74, near plane 0.05, the
  head and what is on it hidden, the name label kept up in the view). 'work': in their own place, looking between the work
  and the hands; a visitor walks up face to face. 'stroll' (alone in the shot, or a scene with its own camera: the walls,
  the boat, the tavern, the bakehouse): walking down the street nearest home by day, people going by (`buildStroll`,
  `away.js`). Test: `npm run render -- --real --subs 2310 --pov work --stills 12.5`, `npm run render -- --subs 300 --from
  200 --names "Alda,Bertoldo,Cunegonda" --pov stroll --stills 17`. Name labels pop in. Bakers never work in the
  open (owner 2026-10-20): a bakehouse stands in their croft (`bakery.js`), with the oven beside them,
  the peel, its own wide-lens camera and a hard cut in and out like the tavern; guests walk in by the door.
  The beggar sits against the back wall of his house swigging from a bottle, or lies asleep by it snoring
  (Z sprites), or stands by a crate with a mug (`home`/`homeTurn` in `JOB_SCENES` place a scene by the house).
  Bards strum a lute on a stool (and one always plays in the tavern); woodcutters also load a handcart.
  Scenes away from the croft (`AWAY_VARIANTS`, own camera, hard cut): guards on the walls, sparring, or on
  the night watch with a lantern at dusk; fishermen always on the river (owner 2026-10-22): in a rowing boat,
  or on a plank jetty at the bank near their house casting a rod or throwing a round net and hauling it in
  (`buildRiverbank` in `away.js`). The fisherman is never a visit host (`VISIT_HOSTS`): he is not at home;
  a guest planned on older saved days stands on the jetty with him and cheers at the catch.
- Paved streets (owner 2026-10-22): every street, lane and track inside the Second Wall is cobbled, the
  roads outside stay dirt. `buildOverlay` (`terrain.js`) draws a mask of the paved stretches and the terrain
  shader puts a tiled cobble texture there in world space (the overlay is about a pixel a metre).
- Ships in the harbor and boats at the dock (owner 2026-10-22, `ship` in `life.js`): a lofted hull (pointed
  bow, sheer rising to both ends, planks and a dark wale, tarred below the waterline), a deck, stem and stern
  posts; ships get a rudder, a bellied square sail on a yard, a bowsprit and, when big, castles fore and aft.
- Everybody gets a turn (owner 2026-10-20): `state.lastShown` records the day each named villager was
  last on screen; after today's names and requests, those never shown and those waiting longest come
  first. A shot can show two villagers together (`PAIRS` in `featured.js`, `visit.js`): the guest walks
  into the host's croft and gets something (a sword, a bow, a mended tool, bread...) or brings something
  (flour, wheat, fish, logs); anyone never shown may just drop by. Up to 6 named villagers per video.
- Story casts take today's commenters, in turn (owner 2026-12-01: the stories of 11-28, 11-29 and 11-30 had the same four
  newest villagers in their crowds, while those who comment every day said they had not seen themselves in a while):
  `namedVillagers` in `stories.js` puts first the named villagers who commented in the last 7 days (`names[id].seenDay`), the
  ones not in a story for the longest time first (`state.lastCast`, the day each was last in a story's cast, crowd or role,
  written by `markCast` when the day's story is picked), then everyone else, newest first. Test: `story casts: who
  commented` in `tests/sim.test.js`.
- Every job gets its turn (owner 2026-11-13; the last 16 days had shown only 10 jobs at work, the same smiths,
  fletchers, farmers and bakers, because most villagers were never shown and every tie went to `INTEREST`):
  - A tie goes to the job whose scenes were seen longest ago (never first, `jobLastShown` in `scenes.js`), then to
    the rarer job (the one Diplomat before one of 23 physicians), then `INTEREST`, then the day's coin toss.
  - A job with a scene never shown yet scores +2 (`novelJob`), and that scene is picked first (`pickVariant`'s
    `isNew`). When none of those new scenes has room for a visitor (the Diplomat, the lunge), the
    villager is shown alone.
  - The villager picked keeps their own scene: they host the visit or are shown alone, never a visitor in
    somebody else's croft (the guard visited 7 times in 16 days and was never on the walls). Nobody who asked
    for their job, or whose job's new scenes have no room for a visitor, is taken as a visitor.
  - A granted request keeps its +3 until they are shown, for up to 5 days, +0.2 a day waited (the older first).
  - The visitor is first somebody whose job's scenes were all seen (a woodcutter, a smith), the job away from the
    screen longest, so the rarer jobs keep their own shot for the next days.
  - Most jobs now take a visitor (`VISIT_HOSTS`, checked in test frames with a visitor): the merchant, the tax
    collector, the physician, the jester, the scholar, the clergy, the engineer, the cook, the butcher, the beekeeper,
    the tailor, the shepherd, the stablehand, the teacher, the potter, the philosopher, the barber, the tanner, the
    cobbler, the astronomer, the adviser. Not the hunter, the miner, the rat catcher, the beggar, the apprentice or
    the new jobs by request. The market stalls, the Physician's Booth and the Counting House take no visitor
    (`SOLO_VARIANTS`): they have their own queue, and the visitor stood behind the counter or out of the frame.
  - Simulated over the next 20 days from the saved state: 39 jobs at work in their own scene, about 3.6
    people per video (4.6 before, with only 10 jobs).
  - Test: `node --test --test-name-pattern="rotate through every job|granted request keeps" tests/sim.test.js`.
- `npm run render -- --subs 80 --gallery "farmer:sow,blacksmith:anvil+guard:sword"` renders test views
  of work scenes and visits (`output/gallery/`), in the croft of the first named villager.
- The new rig at work (owner 2026-11-25: "less robotic"; built on the branch `claude/work-animations-shops`; the owner had it merged on 2026-11-25, before their
  return, so the guild contest's second day has the new rig):
  - Every villager has an elbow halfway down each arm and, standing, hips, knees and ankles: the feet stay planted where
    they stand while the hips move (`legIK` in `work.js`). At rest every joint is straight, so story scenes look as before.
  - The life layer (`life()` in `buildWorkScene`): breathing; the weight going from foot to foot; the elbow bent on the
    backswing and straight at the blow (a whip), then drawing the tool back out of the work; a lean back on the backswing;
    the knees giving after a heavy blow; the head on the work with a glance now and then.
  - The work's clock: each stroke a little longer or shorter (±9%) and higher or lower (±8%); about one stroke in six is
    followed by a pause of 1.4-2.2 s (a hand to the brow, a stretch of the back, a look round). Strokes, props,
    particles and sounds all follow it (`strikeTimes`, `clock`); scripted scenes (the archer, the messenger, the cart out
    of the adit, the musicians, the sleeper...) keep the plain clock.
  - Pushing jobs no longer slide on their feet: the baker's peel slides through the hands into the oven's open mouth
    (`slide`), the hips go forward over staggered feet. Long tools keep their angle with the wrist (`wrist`); stirring
    is a small circle in the middle of the vat or pot (`stirA`, `stirZ`). Farmers on the kingdom's fields work the
    field itself: no patch of soil over it (`onField`, the croft keeps it), the everyday shot in the fields too.
  - The clip check (`src/render/scene/clipcheck.js`): every work scene (137) is sampled over 8 s and no tool, hand, arm,
    head or body may cross a prop (or the bakehouse round the baker) outside the strike point; held props that move
    (a bowl being filled) only count against arms, body and head. `node tests/helpers/worklist.js [filter]` lists any.
  - Tests: `tests/rig.test.js` (feet planted, blows land within 0.12 m, no blow or spark in a pause, strokes vary),
    `tests/clip.test.js` (no scene clips).
- Walking and running with the joints (owner 2026-12-04: "migliora come camminano le persone del regno"): one gait for
  every walking rig, `stride(P, phase, amp)` in `work.js` (stories, visits, the messenger, the cart, the errands, the
  adit's pushers, the swarm's jester). Each arm swings with the other side's leg (they went with their own side's); the
  knee folds as the leg swings through and stays soft under the weight; from amp 0.55 up the walk blends into a run:
  a lean forward, both feet off the ground between steps, the heel kicked up behind, the elbows bent. The lean and the
  twist of the shoulders add to the scene's own body pose, once. The steps follow the ground covered
  (`strideLength(amp)`), so feet do not slide; the guest of a visit shortens the steps while slowing to a stop.
  `legPose(P, i, hip, knee)`: a leg posed by hand with its knee (kneeling before the throne, sitting on benches and
  logs, crouching, the barrel leap); the knees go straight again when the hips are next turned without it. The town's
  walkers (`life.js`) have sleeves and hands that swing against the legs; the walking wall guards step too.
  Test: `node --test --test-name-pattern="walking" tests/clip.test.js`; stills `--gallery "messenger:letter,carpenter:cart,jester+baker:square"`.
- More life in the walk (owner 2026-12-04, "continua con i 5 miglioramenti"):
  - Standing still (`stride(P, ph, 0)`): breathing, and the weight going slowly from foot to foot with the other knee easing
    (the render's clock: `setStrideClock(t)`, set by `main.js` each frame).
  - Turning on the spot: a couple of short steps for a quarter turn, from how far the person turned since the last frame
    (`turnSteps`); a cut or a single still resets it.
  - Each villager their own height (0.95-1.05) and walk (arm swing, bounce), from their id (`gait()` in
    `stories/common.js`, used by `castPerson` and the visiting guest); about one in eight walks like an old villager,
    stooping, with short steps. The steps still follow the ground covered.
  - On a slope (`stride(..., { ground })`, the visiting guest): the body goes down to the lower foot and the higher foot's
    knee bends. The town's walkers do the same on the streets (not in the flat castle courtyard).
  - The town's walkers (`life.js`, `strolls.js`): each their own height and gait, a few old ones stooping; some stop to look
    at the houses and shop fronts on their side (stepping out of the lane, turning to them, some pointing), and two meeting
    from the two lanes of a street stop face to face and chat, one moving a hand, then the other. The stopper steps 0.85 m
    out of the lane while the ones behind pass, and walks on half a gap behind its old place, so no two walkers ever come
    closer than 0.8 m. On a road without houses (`noLook`) they only stop to chat. `hideWalkers` now hides their legs, arms and hands too (they were left showing, alone).
  - Tests: `node --test tests/strolls.test.js`, `node --test --test-name-pattern="standing breathes" tests/clip.test.js`.
- Shops (owner 2026-11-25): the trades with no workplace of their own work at shop fronts on the street side of houses,
  several per trade, each with a number of workers that fits it (`src/sim/shops.js`, `SHOP_SIZE`): carpenter 5 (22 shops
  at 3,210 subscribers), tax collector 4 (6: the first group at the Counting House), cook 3 (3), barber 1 (2), brewer 2
  (1), weaver 2. A trade's villagers in index order make groups; a group's shop is on its first member's house that stands
  occupied and has no other shop; a new shop opens as a trade grows. Worked out at render time, nothing saved.
  - The fronts (`shopfronts.js`, drawn by `buildHouses`, on the map and in every shot): a lean-to on two posts, a sign
    out over the street, each trade's own things (planks and tools, a shelf of bowls, the barber's pole, barrels, a
    loom). The tax counters are timber booths with iron bars over the counter, the collector inside, two guards with
    spears beside every one; the Counting House has one in front of its left windows (`out.extras` in `buildings.js`).
  - The scenes at the shop (`SHOP_SCENES`): the carpenter's bench and saw (not the cart), the tax collector's counting,
    the cook's pot, the brewer's vat, every barber scene. The taxpayers bring sacks of coins: the first puts it on the
    counter and walks off along the front, the others step up (`queue.js`).
  - Philosopher and physicist on the University's lawn, adviser and Diplomat on the Town Hall's steps (`PLACES`).
  - Tests: `tests/shops.test.js`.
- Hashtags (owner 2026-10-20): at most 5 per video, title and description together, none repeated
  (`#shorts` in the title, four niche tags in the description; tested).
  Owner 2026-11-16, a week's trial (the videos of 2026-11-16 to 2026-11-22): no hashtags at all, in the title or the
  description (`HASHTAGS = false` in `src/publish/index.js`; the hidden metadata tags stay). Then compare the average views and
  the share watched to the end with the week before, and set `HASHTAGS` back to true or keep it off.
- Description (owner 2026-12-04: no emoji, written better; `metadata` in `src/publish/index.js`, tested): plain lines in three
  blocks: what the kingdom is ("Subscriber Kingdom is a medieval town where every subscriber is one villager..."), how to
  join (subscribe; comment and a villager takes your name; say the job you want), then the gold (`COINS_LINE`: 10 gold a
  video commented, then one line each for !give, !buy sign and !upgrade). The time-lapse has the first two blocks and a line
  on the thirty days.
- Titles from 2026-12-19: the day's problem, then the day ("The day's problem" above); the titles below are those before it.
- Titles without emoji (owner 2026-12-04, tested): the day's event, the change and the count apart, a dash between them:
  "Day 50: Trapped under the mausoleum — +10 villagers — 3230 in the kingdom"; a day with no event "Day 50: 1 new
  villager — 3230 in the kingdom". The titles quoted elsewhere in this file show the emoji they had before.
- Title (owner 2026-10-29, `metadata` in `src/publish/index.js`): the hook first for new viewers, the numbers after:
  "Your name could be in this kingdom 👑 Day 14 · +70 villagers #shorts" (before: "Day 14: +70 villagers — 2310 in the kingdom 👑").
  Tried on 2026-10-29 with the day first ("Day 14 · Your name could be in this kingdom 👑 +140 villagers #shorts"):
  that short flopped, so the owner went back to the hook first on 2026-10-30, then the same day to the first title of
  all: "Day 15: +X villagers — N in the kingdom 👑 #shorts" (`#shorts` kept for the hashtag count).
  Owner 2026-11-17 (day 33 read "+0" though people came): above 1,000 YouTube gives the count rounded to tens, so a day can
  read the same. Then the title counts the villagers named today ("Day 33: 3 new villagers — 3130 in the kingdom 👑"), or
  leaves the change out when nobody was ("Day 33: 3130 in the kingdom 👑"); the counter in the video says "3 new villagers!"
  in place of "No change today" (`metadata` in `src/publish/index.js`, `overlay.js`).
- In-between goals (owner, 2026-10-20): tier at 175 (Town Crier + Crier's Stand) and 750 (Executioner,
  who chops cabbages, + Pillory). Their structures are virtual lots on the market square (`onPlaza`), so
  house plots never move. Only add tiers above the current population, or existing villagers change job.
  Added 2026-10-22: 1250 Tailor + Tailor's Stall, 1500 Physician (moved from 2500) + Physician's Booth
  (both on the market square, work scenes `sewing` and `remedies`). The Noble at 10,000 became the Tax
  Collector (no noble titles as jobs; comments asking for lord, landlord, noble, duke or baron get it).
  Jobs folded together (owner 2026-10-22, `MERGED` in `tiers.js`): Warrior into Guard, Sailor into
  Fisherman, Toolsmith into Blacksmith, Town Weirdo into Jester. The tier weights are unchanged (so no other
  villager changes job); `jobFor`, `migrate` (names, requests waiting) and the comment keywords map them.
  The Sailor is a job of its own again (owner 2026-11-01, the Harbor stands): by request only (sailor, seaman, deckhand,
  pirate, a boat or ship captain, admiral, marinaio), the Admiral folds into the Sailor; the Harbor tier's draws of
  "sailor" and its admiral stay fishermen (`DRAWN` in `tiers.js`), so no villager changes job. Scenes (`VARIANTS.sailor`):
  `coil` (a rope laid down in a growing coil, hands circling, a barrel beside) and `haul` (hauling the line round a
  bollard, leaning back, the line running back up to the ship; needs the Harbor). Once the Harbor stands both are on its
  middle pier (lot -0.4, 0.73, 17.5, `workPlace` in `main.js`), facing along the quay with the moored cog and its sail behind
  him; before, in the croft. A red knitted cap (`outfits.js`). LiamMossor, who asked for a boat captain, made a sailor.
  Test with `npm run render -- --real --subs 2700 --gallery "sailor:coil,sailor:haul"`.
  Also added 2026-10-22, each with a work scene: 850 Potter + Potter's Stall, 1750 Cobbler + Cobbler's
  Stall (market square), 2000 Cooper + Cooperage (East Ward square), 3000 Beekeeper + Beehives (corner of
  a field west of the castle), 4000 Bell Founder + Bell Foundry (North Ward square), 7500 Clockmaker +
  Clock Tower (South Ward square). The Great Bridge (owner 2026-10-23: at 10,000 with the Royal Palace, was
  250,000) crosses the river where the Noble Quarter's avenue ends, so a road can run on to it. The Royal Palace
  stands on the free ground beside the University (`placePalace` in `world.js`, after the plots; its first lot in
  the east stays reserved so the streets there do not move).
  The ward squares' fountains (owner 2026-10-28): the water sits a little above the basin's stone top under a stone lip
  (they shared one plane and flickered).
  The Bank (owner 2026-10-27, tier `coin` "Town of Coin" at 3500, no new job): a stone palazzo on the East Ward's
  square across the fountain from the Cooperage, its loggia of three round arches facing the fountain (`rot: Math.PI`;
  `plazaFrame` now turns a lot on a square by its own `rot`), the money changers' bench with green cloth, coin piles and
  scales under the loggia, a strongbox, a gold coin sign, banners on the upper floor. Check with `node scratch/audit-buildings.js bank` (scratch, not in git) or `--built bank`.
- University and Noble Quarter (owner 2026-10-22): the open ground below the castle (between it and the
  river) is kept for them. The University is the 1000 goal (moved from 5000, which is now the South Ward)
  with its scholars (work scene `desk`: writing in a book at a sloped desk): a quadrangle with a cloister,
  a chapel with a spire and a gatehouse on the lane from the avenue. The Noble Quarter: an avenue from the
  castle approach southwards with cross streets (`buildNobleQuarter` in `world.js`, laid out after the
  plots so plot ids never move; `w.finePlots`, ids from 100000). From the day the University is begun,
  newcomers who are merchants, knights, scholars, physicians, the mayor, reeve, bishop and the like live
  there (`FINE_JOBS` in `simulate.js`, `s.nextFine`), 8 to a house, and nobody else does. Their houses
  (`arch: 'fine'` in `houseKit.js`): a stone ground floor with a carved doorway, timber-framed upper floors
  oversailing the street, an oriel window, two chimneys and two dormers, three storeys. The river closes the
  town where the Second Wall does not run, so `insideWall2(..., w)` counts that ground as inside (paved
  streets, taller houses). Check views with `node scripts/viewer.js` (`window.__controls` moves the camera). The beehives
  and the bridge are virtual lots added after the plots (`world.js`), so plots never move. Jobs only by
  request: Rat Catcher, Chimney Sweep, Falconer, Cook, and (owner 2026-10-23, from the comments of 2026-10-22)
  Hunter (shoots at a straw deer, no animal hurt), Butcher (cleaver, ham, sausages), Engineer (hammers a model
  trebuchet that throws a turnip; unlocked at 2500 in place of the Weaver, before that asking makes an apprentice), Shepherd (crook, sheep grazing in the croft), Tanner (scrapes a hide on the
  beam). The same day more comment words were added for jobs the kingdom has (typos like "gaurd", weaponsmith,
  pub, harbour, herbalist, messenger, bishop, politician/lawyer for the reeve, architect for the mason...), and a
  name asked for ("call me Hunter") is never read as a job request.
- More comment words and six new jobs (owner 2026-10-25, from the 802 public comments, `requests.js`): typos and synonyms that
  found no job now reach one (soldier misspelt solider/soilder/solder: guard; crusader, jouster, cavalry/calvary, hussar:
  knight, a guard since 2026-10-28; "apocethary": apothecary; homeless: beggar; seller, vendor, grocer, store manager: merchant; professor: scholar;
  announcer, newspaper seller: crier; craftsman, artisan: carpenter; citizen: peasant; nitwit: jester). New jobs by request
  only, each with a croft scene (`work.js`): Teacher (points at a slate for two children on a bench, `school`), Philosopher
  (gestures by a stone seat with scrolls and a lamp, `ponder`), Barber (shaves a customer on a stool before a mirror,
  `barberchair`), Astronomer (an armillary sphere turning beside a star chart; astrologer asks for it, `armillary`),
  Stablehand (brushes a brown horse, `stable`), Royal Adviser (leans over a map of the kingdom, `mapdesk`; "consigliere"
  now asks for it, no longer the tax collector). Their keywords stay narrow ("school", "stars", "horses", "advice" alone
  ask for nothing). Not made, by the owner's rules: king, queen, royalty, pope (titles), wizard, witch (magic), and the
  rude or villainous ones.
- From the comments of 2026-10-28 (owner 2026-10-29, `requests.js`): "my lord", "my noble lord" and "Signore," are how
  people speak to the king, so they no longer ask for the tax collector (only "a lord", "be a lord", "a nobleman",
  "un signore" do; "Hello my Lord, may I be a guard" had made tax collectors). Sawbones and surgeon ask for the barber;
  carriage, coachman and wagon driver for the stablehand. Also: "Kinght", paladin and "chief of war" ask for a guard (a knight is won); banker and money changer for the
  merchant (no banker job before the Bank); physicist for the scholar; chemist for the apothecary; "claim the king's
  throne" makes a rebel. Not mapped: villainous ones, assassin, mafia (the street sweeper is a job since 2026-11-13).
- Miner (owner 2026-10-29, by request only: miner, mining, "a minor in the cave", quarryman, pickaxe, minatore;
  "mine" alone asks for nothing): in a grey hood and a leather apron, swings a pick with both hands at a wall of rough
  rock beside a mine mouth framed in timber, dust at each blow, a cart of stone beside him (`work.js` `rockface`, tool
  `pick`). Test: `npm run render -- --real --subs 2310 --gallery miner`.
- A lecture at the University (owner 2026-10-29): the scholar's second scene once the University stands (`scholar:
  ['desk', 'lecture']`, `NEEDS.lecture` in `scenes.js`). Inside a stone classroom (`buildLectureRoom` in `room.js`, an
  indoor scene with its own camera and a hard cut, like the sweep's room): the named scholar teaches from the front by a
  lectern and a slate with chalk circles and lines, pointing at it; six scholars in their caps on two benches write in
  their books, one raises a hand now and then; tall windows with daylight. No visitor, never the POV shot. The camera
  pushes in from the back of the room over the students' heads. Test: `npm run render -- --real --subs 2310 --gallery
  scholar:lecture`.
- Librarian (owner 2026-10-30, by request only: librarian, library, bibliotecario, "keeper of books"; before, these asked
  for the scholar): in a brown cap, no robe (owner). Once the University stands, inside its library (`librarian:
  ['library']`, `NEEDS.library`; `buildLibraryRoom` in `room.js`, an indoor scene like the lecture, placed on the
  University's lawn the other side of the gate from the scholar): puts a red book back in a gap on a tall shelf, shelves
  full of books of many colours on the back and left walls, a rolling ladder, a reading table with candles where two
  scholars read and turn their pages; the camera walks up to the librarian between the shelves and the table. Before the
  University (and with a visitor), writes the catalogue at a desk in the croft (`desk`). Cavan357 and ChezzKahn, who had
  asked for it, set from scholar to librarian in the state. Test: `npm run render -- --real --subs 2500 --gallery
  "librarian:library,librarian"`.
- Gwain, who calls the town to arms under every video (owner 2026-12-18): a Prisoner in the Dungeon, the job of those who
  go against the kingdom, set by hand in both saved files (`requestDay` 64, so he has one of the first cells). No trade of
  his own: the Rebel made for him the same day was a misunderstanding and is gone.
- Mercenary (owner 2026-12-14, "Crea il mestiere del mercenario", from the ideas in the comments: by request only;
  `tiers.js`, `requests.js`, `work.js`, `outfits.js`, `scenes.js`, `lines.js`, `events.js`, `stories.js`). Mercenary,
  mercenario, sellsword (sell-sword), "sword for hire", "hired sword/blade", "soldier of fortune", condottiero, landsknecht;
  before, "mercenary" asked for a guard, and a sword alone ("swordsman") still does. A sword for hire who keeps the merchants'
  goods safe; nobody gets hurt. A dark hood over a mail collar, a purse for his pay, a dark leather brown (#5c4a3a).
  - `escort` (and his everyday scene): on watch by a merchant's loaded cart (`goodscart`), sword in hand, looking down the
    road like the guard at his post.
  - `grind`: his sword on the grindstone, sparks (the executioner's `grind` with the sword).
  - `dummy`: the guards' straw dummy in the castle's training yard (`drills.js`).
  - No trade levels, and `!upgrade` takes no gold from him (2026-12-20); the first-day line "guards a
    merchant's cart all the way to market for one silver coin"; a quarrel: "charging them a silver coin to walk them home".
  - Test: "the mercenary, by request" (`tests/sim.test.js`); stills `npm run render -- --real --subs N --gallery
    "mercenary:escort,mercenary:grind,mercenary:dummy"`.
- Messenger, Street Sweeper and the one Diplomat (owner 2026-11-13, by request only; `tiers.js`, `requests.js`,
  `work.js`, `outfits.js`, `scenes.js`). No villager had any of them before.
  - No spy (owner 2026-12-04: "Toglila"). The Spy of 2026-11-13 is gone: its job, its words (spy, espionage, informant,
    spia...: they ask for nothing now), its scene behind the barrels and its trade levels. HelloTyrfks, the one spy, is a
    fisherman again (their job before), in `state/kingdom.json` and `state/history/2026-12-04.json`.
  - Messenger (messenger, "messager", messanger, courier, postman, mail carrier, letter carrier, messaggero, corriere; before,
    these asked for the crier): a red beret with a feather and a leather letter satchel. In the shot's first second he runs
    up to a house front with a sealed letter (`letterdoor`, cfg.errand, timed from the shot's start like the carpenter's
    cart), knocks, the door swings open, the householder takes the letter, he bows (`messenger: ['letter']`).
  - Street Sweeper ("street sweeper", "sweep the streets", street cleaner, spazzino, netturbino; "sweep" alone is still
    the chimney sweep): a grey knitted cap and a canvas apron. Sweeps from side to side with a twig broom (tool `broom`),
    dust at each stroke, toward a heap of leaves and straw, a bucket beside him (`litter`). In the market square once the
    market stands, else in the croft (`sweeper: ['square', 'street']`).
  - Diplomat (diplomat, ambassador, envoy, emissary, embassy, ambasciatore): a broad navy hat, a gold chain and a long navy
    robe. Signs a treaty at a table with an inkpot and a red seal; across it a foreign envoy in green with a broad blue hat
    nods along; then the Diplomat stands and they shake hands across the table; the two kingdoms' banners (red, and blue)
    behind them (`treaty`, `diplomat: ['treaty']`). Only one: `JOBS.diplomat.only` holds the channel id of the commenter
    who asked for it day after day (myiastephens6303); the same words from anyone else are no request at all
    (`assignNames` in `simulate.js`). Set to Diplomat in the state.
  - Horse trainer ("stalliere"): the stablehand already existed (stablehand, stable boy, ostler, stalliere...). Horse trainer,
    horse breaker and horse whisperer now ask for it too. Its second scene (`stablehand: ['stable', 'lunge']`): on the grass
    beyond the fields, a way along from the shepherd's pen, he lunges a brown horse with a red saddle cloth. The horse trots
    round him on a long line, 2.8 m out, a lap every 6 s. He turns with it, the line in one hand and a long whip in the other.
    It has its own camera, far enough back for the whole ring (`lunge` in `main.js`). filter_error, who asked to be a horse
    trainer, was set to stablehand in the state.
  - With a visitor, or in a POV shot: none of `peek`, `letter`, `treaty` or `lunge` (`SOLO_VARIANTS`).
  - Test: `npm run render -- --real --subs 3100 --gallery "messenger:letter,sweeper:square,sweeper:street,diplomat:treaty,stablehand:lunge" --gallery-times 0.6,1.5,2.4,3.1`.
- Archers and the one Physicist (owner 2026-11-15, from the comments: `requests.js`, `simulate.js`, `scenes.js`, `work.js`).
  - An archer is a guard who always carries a bow. Archer, bowman, crossbowman, longbowman, arciere, balestriere (owner 2026-12-08: and "a guard / warrior / soldier
    with a bow") give the token
    'archer' (`requests.js`); `applyRequest` (`simulate.js`) makes a guard and sets `names[id].bow`; a later request for
    another job removes it. Fletcher, bow, arrow, bowyer, crossbow, longbow still ask for the fletcher (who makes them).
  - The archer's own shots are only `BOW_VARIANTS` (`scenes.js`, `pickVariant`'s `bow`): on the walls with a bow
    (`wallwatch.js`), or shooting at a target in the croft (`guard:shoot`, the fletcher's `shoot`); never the spear or the
    sword. In the stories the cast keeps `bow` (`strip` in `stories.js`): the ambush's guards (`ambush.js`) and the raid's
    (`guardRig` in `raid.js`) hold his bow.
  - The 14 villagers whose commenters had asked to be an archer (found by running the comments since 2026-10-16 through
    `fetchCommenters` and the new regexes; 12 had become fletchers, one was a guard, one had no job) set to guard with the bow
    in the state. Those who asked for another job later kept it.
  - Physicist (physicist, physics): only one, `JOBS.physicist.only` holds the channel id of the commenter who asked for it
    day after day (GreenfewFewgreen, a scholar before); the same words from anyone else are no request. Before, physicist asked
    for the scholar. A dark teal cap and robe. Scene `ramp` (`physicist: ['ramp']`): a bronze ball rolls down a long ramp on
    trestles past four bells hung over it, set so it rings them at equal times, and drops into a bucket; an hourglass and an
    open book on a table beside him. Set to Physicist in the state.
  - `names[id].showDay` (`featured.js`, score +60): the owner's shot for a villager on that day, or the first one after it
    with villager shots. The Physicist's is day 33 (2026-11-17), after the ambush (day 31) and its rescue (day 32).
  - Test: `npm run render -- --real --subs 3330 --gallery "physicist:ramp,guard:shoot" --gallery-times 0.3,1.5,2.4,3.4`.
- One more scene for the miner, two for the beekeeper (owner 2026-11-17, `scenes.js`, `work.js`, `main.js`):
  - `miner:adit` (needs the Mine, no visitor): at the Mine's own adit, its frame the lot's (2 m out along the plank way, the
    camera to the front and the ore-pile side): the miner and a mate push a cart of ore out of the dark, tip it onto an ore
    pile beside the planks (a thud and dust, the stones tumbling), set it back and pull it back into the adit (`cfg.adit`,
    `once`: it starts as the shot does, 4.2 s; the name tag walks with the miner, `liveLabel`; the cart rumbling).
  - `beekeeper: ['smoke', 'honey', 'swarm']` (smoke: the old scene, at the Apiary's bench once it stands; the other two always
    in the croft with skeps of their own). `honey`: from an open skep on a stand at his right he cuts a comb and lays it in a
    honey tub in front, honey dripping off it (`cfg.drip`, tool `comb`). `swarm` (no visitor): a jester creeps up behind the
    bench and reaches into the middle skep, the bees pour out, he jumps and runs round and round the bench with the swarm a
    step behind his head, arms flailing; the beekeeper turns to follow him, pointing and shaking with laughter (`cfg.swarm`,
    `once`, 3.8 s). Nobody gets stung on screen.
  - Test: `npm run render -- --real --subs 3140 --gallery "miner:adit,beekeeper:honey,beekeeper:swarm" --gallery-times 0.6,1.3,1.9,2.9,3.6`.
- From a critic's look at the last 10 videos (owner 2026-12-14, "Sì, correggi"): the coin card (`overlay.js` `.coins`) is
  anchored 270 px over the bottom of the safe area (it was at top 980 and, with its lines wrapped, lay under the captions at
  0:22-0:25 every day; a little smaller too); a guard who holds a spear (on the walls, the night watch, a tax counter) gets
  level 1's pennant on that spear, not a second spear on the back (two crossed in an X; `levels.js`, `toolGeo` tags the
  spear); no sowing or reaping in the croft in winter (`SUMMER` in `scenes.js` has `sow` and `scythe`: "harvest time" was
  said in December, seed sown on the snow); the sheaf (`toolGeo`) is straw bound at the waist with the ears flaring, as in the
  wheat field, held in front by the band, and a bulky gift (sheaf, sack, cabbage) is held out in front, not over the head
  (`visit.js`: the sheaf went through the guest's head). Tests: "villagers introduced today" (`tests/sim.test.js`), "the
  worn pieces go on the rig" (`tests/levels.test.js`); `npm run render -- --real --subs N --gallery
  "farmer:hoe+tailor:visit,miller+farmer:grain,guard@1:walls" --gallery-times 1.5,2.1,2.6` and `--stills 23`.
- Payday (owner 2026-12-22: "fai 3", the third of the scenes proposed from the comments, which ask every day for "my gold" and how much
  they have; story `payday`, `stories/payday.js`; approved the same day, first told on day 69,
  2026-12-23, set by `storyArc.owner`). In front of the Counting House a named tax
  collector hands purses over a table to the five villagers who wrote last; the third one's is so heavy that it pulls them down, and they
  drag it off on a rope. Then the five with the most gold (`richest` in `stories.js`, from `state.coins`) empty a sack each, the fifth
  first; the richest one's does not stop and the heap lifts them over everybody, while the others hold their heads. The gold shown is
  what each has: nobody is paid for being in it. In two parts (`split.js`): the pay opens the video ("Who is the richest of us all?"),
  the five come near 20 s. From 250 subscribers, with the Counting House and five commenters, at most every 21 days. The coins are synced
  hits (`coins` in `sfx.js`). Test: `npm run render -- --real --subs N --story payday --stills 2.9,3.6,17,20.6`; "payday" in
  `tests/split.test.js`.
- From a look at the comments of days 69-73 (owner 2026-12-29). The riddle's video (day 73) made two villagers jesters: they had answered it
  without "!answer". Owner: the comments on the video in which the King asks his riddle change nobody's job, on whatever day they are read
  (`markRiddle` in `src/fetch/comments.js` finds the video in `published.json` and the day's story; `c.riddle` in `simulate.js`); a new
  commenter still gets a villager, and a name asked for and every command still count. Nor are requests: a siege one would like to see (only
  siege engines, weapons and the like are the engineer's), a job denied with "ain't", "retire from being a baker" (the other job named
  is), an order placed with a tradesman, others named with "among the". Seven jobs given by mistake set right in the saved state.
  Later that day, the owner: on the riddle's own video the answer's word is enough, without "!answer" (`guessesFromText` in `requests.js`,
  `solves` in `simulate.js`). Who wins: a scholar, or a villager who never chose a job (a newcomer of that day too); one with a job they
  chose keeps it. Day 74 was planned again and remade (a critic's 6.90): the workshop of the new Engineers begins after the answer, by day,
  not before it; when every shot would get less than 2.2 s the tavern or the church is left out (`arrange` in `timeline.js`); no line at the
  bottom under the captions, only the crier and the winners have a tag, the winners' large, and none in the first part, where the narrator
  recalls the riddle in a second (`hint` in `riddles.js`); the winners hop down with their tools already in hand; the coin card waits for the
  end of the story's ending (`cardFrom`); the guard shoos the crow as it lands; a large caravan gets 3.6 s instead of 4.5 s when the other
  shots would be too short; the workshop after the answer has a short line of its own, begun just before its shot; the villagers who wait
  for the answer sway on the spot (`stageProps.js`: they drifted a little each frame, until they stood before the board). After a second look (7.90): the
  board carries the riddle in short until it turns over (`clue` in `riddles.js`), and the camera looks down at the new Engineers at work,
  between the workshop's sign and the coin card (`low` in `timeline.js`). Owner 2026-12-30: it looked asked and answered on the same day. The opening line, the board and
  the voice now say "yesterday's riddle" (`recallLines` in `stageProps.js`). Test: `the riddle solved` in `tests/split.test.js`.
- From a look at the comments and the video of day 69 (owner 2026-12-23). Comments: a joker is the jester; one villager who had asked
  for it was set right by hand (state/, both files), and lorenzo4797 is the Potato Merchant again (a guard since day 55 by a misread
  comment). Video: the guards on the Second Wall use only pieces with room between the towers
  (`freeWalk` in `wallwatch.js`: the new guard came out of a tower that has no door), and the old guard turns about slowly; a guest
  stops and walks where the host's things leave room (`clearOf` in `visit.js`: a baker stood in the forge); the named prisoner is seen
  from across the corridor, through a hatch in the bars, with the gaoler's torch already near (`dungeon.js`, `HATCH`); steam is one soft
  cloud (`work.js`, `soft`); a second line on the work must end with its shot (`fitShots` in `narration.js`). Tests: `tests/clip.test.js`,
  `tests/audio.test.js`, `requests: a joker` in `tests/sim.test.js`.
- From a look at the comments on day 68 (owner 2026-12-23): the job one gives up is no request ("bank owner instead of tax collector",
  "rather than a farmer"; `GIVEN_UP` in `requests.js`); a bank owner or manager is the merchant, as the banker is; a researcher is the
  scholar. Complaints too: a role "never given", "not a ... nor a ...", "please recognize my comment". One name blocked by hand in
  `state/blocked.json`. Test: `requests: the job given up` in `tests/sim.test.js`.
- From a look at the comments on days 65-67 (owner 2026-12-22): five villagers had been given a job they never asked for, set right by
  hand (state/, both files): The_Knight_Of_Dice and Clunkiesttunic0 guards again, DiesAlotol a hunter, 12etsgfs a prisoner, MrHappyYeti
  with no job of their own choosing. No longer a request (`requests.js`): one's own taxes, or taxes paid and raised; someone one compares
  oneself with ("more than the..."); someone one gives something to; "who will be the..."; "my fellow..."; "the next two...";
  "I'm not a..." (but "not a guard yet" and "why am I not a guard" still ask). A banner holder is a guard. The mark alone ("!", or the
  mark, a space and other words) enters an open event as "!join" does: on 2026-12-20 the caption showed "exclamation mark" and four
  people wrote just that. A rebel's speech that never says "rebel" is one; a misspelt "where am I" is a complaint. Checked against the
  channel's 3,778 comments, old parser and new. Test: `requests: taxes paid` in `tests/sim.test.js`.
- From a look at day 61's video and its comments (owner 2026-12-16):
  - The hunt: two viewers asked how the hunter could miss from there. The arrow hits and stays in the animal, which goes down
    (`work.js`, `case 'stag'`); the cycle no longer starts again inside the shot; the camera stands over the hunter's shoulder
    with the animal in the frame from the start (`timeline.js` `orbitPose`).
  - Hoods are open over the face (`outfits.js` `HATS.hood`); the arrowheads sit in the quiver; the caravan's walkers move
    their legs; no name tag over the coin card; a finished building is whole by mid-shot and its tag says "Final touches"
    until the bar is full, then "Completed!".
  - When the shots that share the time would get under 1.9 s each, the everyday scene (`ambient`) is dropped (`MIN_SHARED`).
  - Requests (`requests.js`): cleric is the priest, arsonist the prisoner; bringing or sharing bread asks for no baker; a trade
    called out to somebody ("your services") is no request.
  - Washing day (owner 2026-12-18, "perchè continua a venire washing day?"): in winter it is the only country scene (no fields,
    no pasture) and it had two keys in `sceneLog`. Now one key, `peasant:laundry`, and at least 10 days between two
    (`LONG_GAP`, `scenes.js`); with no guards' scene either, the day has no everyday shot and the others last longer.
  - A rally ("citizens, join me") asks for no trade (`RALLY`, `requests.js`; owner 2026-12-18).
  - The rest of that look (owner 2026-12-16, "Sì, correggili"): the Mine's adit is dark up to the lintel and its torch hangs on
    the right post (`buildings.js` `mine`); from high up (wide shot, end card, flights) every house is drawn in full detail
    (`main.js`, `updateLod`; about 1 s more a frame); no sheet between the camera and the face of the one hanging the washing
    (`everyday.js`); the hunter's level 1 longbow is a whole stave with its string across the back (`levels3.js`).
  - Test: `npm run render -- --day 2026-12-15 --stills 1.5,10.7,11.6,12.1,12.8,14,18.2,19,23.2,25.5,29`.
- The rest of the critic's list (owner 2026-12-14, "continua poi correggendo gli errori restanti"):
  - Name tags never cover the counter in the opening (the top 430 px of the safe area) nor the banner ("Level 1: ..." was
    under the villager's tag), nor the day and the weather: `overlay.js` `floor`, the highest a tag's top edge may go; a big label moves down to it, a
    small tag under it is hidden.
  - "Apprentice Judge · at 3,400 subs" (a commenter asked what "at 3,400" meant; `requests.js` `apprenticeLabel`).
  - The judge (premierak56, the apprentice judge who asks every day, had the same desk in 4 of the 10 videos) also reads the
    law in the University's library, the librarian's room (`scenes.js` `judge: [..., 'library']`, only until the Hall of
    Justice stands: `JOB_UNTIL`; `room.js` `buildLibraryRoom({ job })`, `work.js` `judge:library`, `main.js` at the
    librarian's place).
  - The voice behind the shots (1-3 s on 12-04, 12-07, 12-10, 12-11: the real voice took longer than the estimate and every
    line after it slid): `tts/index.js` `lateness` (the most a line that waits for its shot starts after it) and
    `fasterTempo`: more than `LATE` (0.6 s) late, the voice is made a little faster, at most x1.3 (x1.35
    Kokoro), as for a script too long. Test: "a voice late on its shots speeds up" (`tests/audio.test.js`).
  - The camera on a villager at work (`timeline.js` `keepActor`): it looked at the scene's middle, so the hunter stood at
    the edge of the frame (the middle is between him and the boar) and a 'reveal' started inside the farmer's coat (12-12).
    The villager (`tg.actor`, `main.js`) stays within 0.1 rad of the middle of the frame and at least 3 m away.
  - The pie contest (12-09: about 4 s, the winner never named): 7 s, the winner clears the stack at 70% of the shot and the
    banner says "<name> wins!" (`pies.js` `liveBanner`, `main.js` reads the story's banner every frame).
  - The Crusade (`stories/crusade.js`): the standard stands upright whatever the arm does (`holdStandard`; it pointed down
    the arm and the banner dragged on the cobbles of the gate on 12-06); on the rope bridge the Knight steps back as he pulls
    the Crusader up and they end 0.6 m apart (they were one inside the other); the shields are put away to push the slab and
    the tomb, a little more room between them (the shields went through the next man); the blocker's sword out to the side
    (the blade went through his own tabard); out of the tunnel they duck on a knee, arms over the helmet, no longer flat on
    the grass (it looked like Crusaders lying hurt); "The bandits give up!" for "Out cold!".
  - Checks: `--stills` of the saved days (`--day 2026-12-12 --stills 9.5,19`), `--real --level 1:guard --stills 3.2`,
    `--gallery "judge:library"`, `--story crusade:quest --stills 6.5,7.5,19`, `--story crusade:home --stills 1.5,6.5,13.5,23.5`.
- From the comments of 12-09..12-13 (owner 2026-12-14, the last five videos in the browser and the runs' comments with the API key,
  `requests.js`): tales of others ("I remember tales of the bakers sweets" had made the hunter DiesAlotol a baker) and
  people one remembers are no request; "why am I a would be traitor?? I've been loyal" is no rebel (a question "am I", the
  video's "would-be" label; DiesAlotol's rebelDay of day 58 taken out of the state, both files); the rebel army's "WHO WILL
  JOIN ME" counts however long the comment, and laying siege to the kingdom makes a rebel; one's own bow ("upgrade my armor
  and bow") asks for no fletcher; "i can be" asks. Test: `parser (owner 2026-12-14` in `tests/sim.test.js`.
- From the comments on the day 55-57 videos (owner 2026-12-11, read in the browser; `requests.js`): someone else's treason
  ("I'm curious as to what the traitor did", of the video's rebel: it had put a loyal baker, DiesAlotol, in the pillory on
  day 57) makes no rebel: the word after "the", "that", "this"; the rebel army calling for followers ("... WHO WILL JOIN
  ME") and "rise up and rebel" make one; waiting for the Dungeon ("I'm waiting for the dungeon") asks for no cell; "am I
  the tax collector that appeared the most" is no complaint ("am I a/the ... that/who"). Test: `parser (owner 2026-12-11`
  in `tests/sim.test.js`.
- From the comments on the day 44-46 videos (owner 2026-12-01, read with yt-dlp; `requests.js`): burning, razing, sacking,
  pillaging the kingdom makes a rebel; one's own army ("my army", "our little army") asks for no guard ("can I join the
  army" still does); fighting in the Dungeon ("may I battle in the dungeon with my hawk") asks for no cell, so the hawk
  makes a falconer. Test: `requests: own armies burning the kingdom` in `tests/sim.test.js`.
- From the comments on the day 35 video (owner 2026-11-20, read with yt-dlp; `requests.js`): a rebel army of one's own ("my",
  "our") and attacking, invading or besieging the kingdom make a rebel, and a rebel army asks for no guard; hoping or praying
  for no rebellion, or forgiving a rebel, makes none; the Dungeon named as a place ("once the dungeon opens", "at the gate of
  the dungeon") asks for no prisoner; taking care of horses asks for the stablehand; "<Name> is gonna be my villager's name"
  and "my villager's name is <Name>" choose the name. Set back in the state (day 36): Torturle and Slade no rebels, Gwain a
  rebel again, sumosino a stablehand (made a peasant), CaouetteNoob5678 named Tony as asked.
- From the comments on the day 31 and 32 videos (owner 2026-11-17, read with yt-dlp; `requests.js`): a suggestion ("might I give
  a suggestion", "my suggestion") is no request even after "may I"; helping with someone else's crops (his, her, their) asks
  for no farmer; cheering others ("hail", "glory to", "cheers for", "long live") asks for nothing; the people one leads
  ("lead the peasants' militia") are not the request, except guards; "garde", "gurd", "milita" ask for a guard. Set back in the
  state: The_Knight_Of_Dice guard with the bow (made a blacksmith), beetlekight4501 guard (made a farmer), DiesAlotol hunter
  (made a guard), RandomPerson-hello guard (made a peasant), Pan-nie-wiadomka guard (asked, got nothing).
- From the comments on the day 14 video (owner 2026-10-30, `requests.js`): "begger" asks for the beggar, and "crazy"
  before a beggar or drunk no longer makes a jester; "townsguard", flag or standard bearer ask for a guard; "captain of a
  ship" and sea captain for the fisherman (a sailor), not a guard; herding pigs, ducks, goats or cows for the shepherd;
  slaughter for the butcher, and "Ministry of Trade" is not a trade. Street sweeper asked for nothing then (it had become
  a chimney sweep). Names: "be named as X" and "my name is sir X". Complaints: "still not in this village", "still
  looking for myself". Not made: toilet scrubber, noble, witch.
- From the comments on the day 16 video (owner 2026-11-01, `requests.js`, read by the 2026-11-01 run): buying from someone
  is no request ("can I buy armor from the blacksmith", "get a crossbow from the craft smith"; `NOT_ASKED`, unless "job",
  "role"... follows the job word), nor is a question about others ("why is a bishop drinking", "where are the
  stonemasons", "are there ranks for the guards"); a boat or ship captain asks for the fisherman; the job after "a job
  of", "work as"... comes first ("ordinary citizen, will take a job of hunter": `JOB_OF`). Set right in
  `state/kingdom.json` and `state/history/2026-11-01.json`: Furina-Nunsa8849 and The_Knight_Of_Dice back to guard (made
  blacksmith and bishop by those remarks), AlfredoMaglasang hunter (was peasant), LiamMossor fisherman (asked for a boat
  captain, was left a guard). The day 17 video (2026-11-01) was still private, its comments not read yet.
- From the comments on the day 18 and day 19 videos (owner 2026-11-04, `requests.js`; 132 comments, read by the 2026-11-03
  and 2026-11-04 runs): visiting or robbing someone is no request ("i shall visit the blacksmith for new tools", "rob a
  fisherman"), nor "for new tools", nor a curse at the start of a comment ("BLOODY TAX COLLECTOR") (`NOT_ASKED`); a church
  named as a place ("on the church doors") asks for nothing; something on its way is no request ("hope the bee hives get
  here", `ARRIVES`); "I'm already a baker but... can I also be a blacksmith" asks for the blacksmith (`NOW_BEFORE`); "mine
  worker", "mine builder" ask for the miner; "bakler", "woodcuter". A villain's name is never taken ("named thief":
  `NOT_NAMES`). Complaints: "part nine of asking", "Day 5 Ov asking", "haven't seen my name / my guard self", "can I be in
  the next one", "have i become a butcher yet", "unsure if I have found employment". Set right in `state/kingdom.json` and
  `state/history/2026-11-04.json`: griffin0045 merchant (was made an apprentice beekeeper), srojok19 baker (stonemason),
  Simonheller carpenter (blacksmith), BENDYX20II rat catcher (tax collector), AlfredoMaglasang named so again and a jester as
  asked (renamed "Thief", fisherman), FinnTomkinson blacksmith, Sorij miner, StefBaars woodcutter; the seven missed
  complaints got their `complainDay`. Not changed (no effect: the villager has that job already): "gurd", "crusaider".
- From the comments on the day 20 video (owner 2026-11-05, `requests.js`; 63 comments, 56 read by the 2026-11-05 run; the
  day 21 video was not public yet): fighting someone is no request, the rest of that sentence included ("I wish to fight
  the knight at the tavern when he's drunk. Or just beg near the other beggars" asks for the beggar; "fight as a knight"
  still asks for a guard); the job after "want / wish / request to be" comes first (`JOB_OF`: "as the first priest i request
  to be archbishop" asks for the bishop); "archbishop", "messager" (crier), "owner of the mine" (miner), "game warden"
  (hunter), "enginner", "a dumb person" (jester); a name after "name me as". Complaints: "Day 8 or 9 of asking", "waht abot
  meee", "I never got my job", "I still wait for an employment". Set right in `state/kingdom.json` and
  `state/history/2026-11-05.json`: Voidvision crier (was left a tailor), lolstar2569 beggar (made a guard), tortermer
  renamed Torturle as asked, costcocrusaderking bishop (priest), Gnb13 miner; XiJi, Mr.EdwardEh and Gnb13 marked as
  complaints.
- Drinking is no request (owner 2027-01-02, the comments of day 76 read again): "getting drunk", "I'm drinking" (`DRINKS`); "the town
  drunk", "let me drink all day" still ask for the beggar. DiesAlotol set right in both files of `state/`: a hunter again.
- The jobs given by the old keywords set right in `state/kingdom.json` (owner 2026-10-29, `ffd110a`): each villager's own
  requests read again by hand; 26 changed (14 tax collectors made by "my lord", guards made by "sir", thanks read as a
  request), 6 who never asked for a job back to the job they were born to. "Bozo" ("I come for bread") is the drunkard (beggar), the owner says.
- The Mine (owner 2026-10-29): a goal at 2,750 ("Mining Town", the miner's tier, before the Beehives at 3,000), 3 days to
  build. In the hills west of the Quarry, outside the Second Wall, with a dirt track on from the Quarry's (`placeMine` in
  `world.js`, laid out last so nothing moves): a hill of rough rock (`crag`) with the adit framed in timber, a plank way
  to a cart of ore, a spoil heap, a windlass over a shaft, on a dirt yard (`buildings.js` `mine`). Once it stands the
  miner works at its rock face (`PLACES` in `main.js`). Test: `npm run render -- --real --subs 2760 --stills 9.5,10.8`,
  `--built mine --gallery miner`.
- The Baths (owner 2026-11-07): a goal at 3,750 ("Town of Baths", after the Bank, before the Bell Foundry), 2 days to
  build, no new job (so no villager changes job). Their lot (`baths`, 18 x 14 m) is the free ground nearest the market
  square that fronts a street, laid out last in `world.js` (virtual, `clearTrees`). The building (`buildings.js` `baths`):
  a stone bathhouse with tall arched windows, a slate roof and a dome over the hot room, two furnace chimneys, and in
  front an open pool of warm water behind a stone rim, columns at its corners, steam rising off it. Test with
  `npm run render -- --real --subs N --show baths --stills 3,4.5` (`--show`: the building stands finished and gets its
  "Completed!" shot).
- The Dungeon (owner 2026-11-04): a goal at 3,250 ("Town of Iron Bars", after the Beehives, before the Bank), 2 days to
  build. Cells under the castle, reached by stairs from inside its walls: the stair head stands in the castle courtyard
  between the keep and the south wall's stair (`w.lots.dungeon`, a virtual lot laid out last in `world.js`), a squat stone
  house with an arched door onto the dark of the steps, its iron gate open, a torch each side, two barred vents in the
  paving (`buildings.js` `dungeon`). The commenters who ask to be a thief, a robber, a bandit, a brigand, a criminal, an
  outlaw, a usurper, a traitor... (also "rob", "steal", Italian ladro, brigante...) get the new job Prisoner (`requests.js`;
  a jailer, a turnkey or a dungeon keeper is a guard). Only by request: the tier's pool gives the prisoner weight 0, which
  unlocks the job at 3,250 and never draws it, so nobody changes job; asked for before, an apprentice. The owner's rule that
  named villagers are never villains: prisoners are comic and never hurt, and a villain's name ("named thief") is still never
  taken. The scene (`dungeon.js`, like the library: a room deep under the stair head, own camera, a hard cut): a vaulted
  corridor at the foot of the stairs, four barred cells each side with straw, a bucket, a plank bed, rings in the wall; a
  guard comes down the last steps with a torch held high, a ring of keys at his belt, and walks along the corridor; his
  torch is the warm light that shows the cells as he passes. In the cells: a prisoner with his arms through the bars, one
  slumped on the straw against the wall, one running a tin cup along the bars, one waving at the torch, one with his head in
  his hands. Two scenes (`scenes.js`): the guard's 'dungeon' (the named guard walking, the camera going back ahead of him by
  the right-hand bars, looking across into the left-hand cell he passes; his label follows him) and the prisoner's 'cell'
  (the camera across from the named prisoner's cell, the guard coming along and stopping there, the prisoner waving at
  him); both need the Dungeon built. The other named prisoners sit in the cells with their name tags, the latest to ask
  first (`tg.labels` with `keepLabel`). Before the Dungeon stands, a prisoner sulks against the back wall of his house
  (`work.js` `prisoner`); the prisoner bareheaded, a rope belt (`outfits.js`). Test: `npm run render -- --subs 118 --from
  72 --built dungeon --gallery "guard:dungeon,prisoner:cell"`; the stair head: `--real --subs 3260 --stills 9.6,10.9`.
- All the public comments read again (owner 2026-10-29, 1,420 of them; comments with no job: 455 down to 414): "sir"
  alone is how people speak, not a knight ("a sir", "be a sir" still ask for it); "I'm the town crier but can I be a
  teacher" asks for the teacher (the job someone has, said before "but", is passed over); "army engineer" and "military
  engineer" ask for the engineer. New words: "kight", "the king's night", men-at-arms, military, defender, "protect the
  kingdom", retinue: guard; crossbow, longbow: fletcher; metalsmith, goldsmith, smithy: blacksmith; craftman, woodworker,
  carver, shipwright: carpenter; monastery, monastic, deacon, nun: priest; medic, pediatrician, clinic: physician;
  "sawbonee": barber; winery, vintner, moonshine: brewer; stable worker: stablehand; town speaker: crier; laborer:
  peasant; hobo: beggar; mechanic: engineer; academic: scholar; justiciar, prosecutor, lawman: tax collector. Still not
  read right: "the guards threw food at me... a city sweeper" (guard), "the inn needs a cook" (innkeeper). No job for:
  adventurer, assistant, aviation pioneer, crackhead, thief, assassin, wizard, witch, prince, queen.
  Owner 2026-11-07, from the comments of 2026-11-06/07 (`tests/sim.test.js`): no request for a job named as someone else's
  ("the executioner's friend") or as taken ("blacksmith was taken so I want priest": "I want priest" is the request), after
  serving or sending someone ("serving a Swordmaster", "send in the knights"), after this/that/these/those ("this bow",
  "those filthy bandits") or "any" ("if any farmers have rats"); a plural thief, bandit... is someone else (the night
  raid's bandits never ask for a cell), unless the commenter is one of them ("a band of brigands", "become robbers");
  bailiff: tax collector; crusaider: guard; "I wish to fight" (no one named): guard; "eradicate the entire kingdom": a
  rebel. Five villagers read wrong by the day-23 run were set by hand to what they asked (state/, both files):
  God_of_greed_666 tax collector again, The_Knight_Of_Dice fletcher ("a promotion, an Archer"), MOREneenee rat catcher,
  uknown guard (crusader), Bobith tax collector (bailiff).
  Owner 2026-11-09, from the comments of 2026-11-07/09 (`tests/sim.test.js`; over 2341 comments since 2026-10-20 the new
  rules change 14 readings, all for the better): no request in "an investigation into the guard team" or "the numbers of
  guards", in "free beer" (brewer) or "production of honey" (beekeeper), in trade relations ("establish trade and alliance
  relations", "trade deals": merchant), nor in one's own farm ("the bandits destroyed my farm, I join the militia" asks for
  the guard); a comment that only gives the lord advice ("I advise", "I recommend", "my advice", "in my opinion") with no
  request of its own ("make me", "can I", "I want to be") asks for no job; "a captain of a beautiful ship": sailor (a word
  may stand between); furniture maker, joiner, cabinet maker: carpenter; councillor: adviser. Set by hand (state/, both
  files): Kyorinrina, Inugami0622 and NotaMinecraftCreeper back to the job they were born to, LaughRL innkeeper again,
  Mossy75 guard, jasonhaberman2655 carpenter, Mysterious_wind adviser.
- Buildings begin only when the video can show them (owner 2026-10-23): at most 2 a day once villagers have
  names (3 before), as `timeline.js` shows them (`SHOWN_STARTS` in `simulate.js`); the others wait in
  `s.buildQueue` (in tier order, commissions last) and begin on the next days (`diff.buildingsWaiting`). The
  fields, the wall guard and the charter stone have no shot and take no room.
- Jobs folded together again (owner 2026-10-23, `MERGED`): the Mayor and the Reeve into the Tax Collector (so tax
  collectors come from 250, the Reeve's tier; apprentices waiting for the job were promoted), the Weaver into the Tailor,
  the Chronicler into the Scholar, the Admiral into the Sailor (so the Fisherman). Comment words follow; `availableJobs`
  and `tierOfJob` map through `mergedJob`.
- Own places instead of the croft (owner 2026-10-23), variants that need a building (`NEEDS` in `scenes.js`, else the job's
  usual croft scene): merchants behind one of the market stalls weighing goods on a balance for a haggling customer
  (`merchant:stall`); the tax collector at a table by the door of the Counting House with a queue of taxpayers holding
  their purses (`taxcollector:counting`); the apothecary at the Apothecary's Shop with a queue of the sick and the lame
  (crutches, a bandaged head, an arm in a sling, a cough; `apothecary:shop`). The queues are `queue.js` (`queue` in the
  scene config); `workPlace` in `main.js` gives the place and the way the worker faces. The Counting House (tier 250,
  with the first tax collector) and the Apothecary's Shop (tier 5000) are workshops on free ground by a street near the
  market (`placeStreetLot` in `world.js`, after the dense plots so nothing moves). A building added later to a tier the
  kingdom already reached is queued like a new one (the Counting House on the real kingdom). Test with
  `npm run render -- --real --subs 775 --built counting_house,apothecary_shop --gallery "merchant:stall,taxcollector:counting,apothecary:shop"`
  (`--built` makes buildings stand finished in a test render).
  More of them (owner 2026-10-23, `PLACES` in `main.js`; owner 2026-10-29: two villagers of the job on screen the same
  day, two blacksmiths, share the spot, so each is seen only in their own shot, `ownShotOnly`, never one inside the other):
  once their building stands, every scene of the job happens in
  front of it with the croft scene's props (visits too): the smith in the forge's yard under the awning, the woodcutter by
  the sawmill's log pile, the mason on the quarry floor, the miller at the windmill door, the executioner chopping cabbages
  at the foot of the pillory (the camera on the market square); farmers work in one of the odd fields (no hay bales there),
  standing on the crop (`atField`). The crier rings his bell up on the Crier's Stand (`crier:stand`, no visit: a host with a
  guest stays in the croft, `SOLO_VARIANTS`). Innkeepers and brewers serve behind the bar inside the tavern once it is open
  (`inside`: `buildTavernInterior(..., { bar: true, guest })`, own camera and lamps, a visitor stands at the counter; never
  on a tavern day); their croft scenes are no longer picked then (`UNTIL` in `scenes.js`). Test with
  `npm run render -- --real --subs 1400 --gallery "blacksmith:anvil,woodcutter:chop,stonemason:block,miller:sacks,farmer:hoe,executioner,crier:stand,innkeeper:inside+fisherman"`.
  And (owner 2026-10-23, same day): the carpenter hauls a handcart of planks and logs through his croft (`carpenter:cart`,
  `haul`, walks across the shot); the bard plays a pipe in the market square for two listeners, a hat for coins at his feet
  (`bard:square`), or the lute in the tavern's corner (`bard:inn`, `buildTavernInterior(..., { minstrel })`, own camera); the
  jester juggles three burning torches in the square (`jester:square`, `torches`); the rat catcher chases rats in an alley
  between two houses near his own (`alleyBy` in `main.js`: beside a house, clear front to back, the next house 1.5-3 m away;
  the camera looks down it from the street, `cam` from `workPlace`); the chimney sweep sweeps the flue from a big fireplace
  inside a house (`chimneysweep:house`, `room.js`: a room at his croft seen only during the shot, like the bakehouse); the
  cook ladles stew and holds out a bowl at a market stall (`cook:stall`), the butcher chops under hanging hams at one
  (`butcher:stall`; two stall scenes in one video never share a stall, `stallOf`); the hunter shoots at a boar or a stag in a
  clearing outside the Second Wall (`hunter:boar`/`stag`, `huntSpot` in `wall.js`: out from the wall's northernmost corner past
  every plot, lot, field and road; no trees there, `nature.js`); the arrow hits and the animal goes down (owner 2026-12-16; `once`: one
  shot per scene, from the shot's start, the end pose held); the falconer in the same clearing, his falcon flying a low loop in front of him and back to the glove, always in the
  picture (`falconer:meadow`, own side camera, one flight from the shot's start); the shepherd at the gate of a sheep pen on the grass beyond the fields
  (`shepherd:pen`); the tanner with a long rack of hides drying behind him; the engineer checks a plan on a parchment in front
  of a building going up (`engineer:site`, only while something other than the wall is under construction). Every jester
  wears a jester's cap and every chimney sweep has a face black with soot, in every scene (`dress`, by the
  job's own tunic colour; since 2026-10-28 every job has its outfit, see below). Test with `--gallery "carpenter:cart,bard:square,bard:inn,jester:square,ratcatcher:alley,chimneysweep:house,cook:stall,butcher:stall,hunter:boar,shepherd:pen,tanner,engineer:site"`.
- Outfits for every job (owner 2026-10-28, like the jester's cap; `src/render/scene/outfits.js`, put on by `rig` in every
  scene). The head piece replaces the plain cap in `P.hat` (now a group, so a scene that takes the hat off still does):
  straw hat (farmer, stablehand; the beekeeper's with a veil), steel kettle hat and mail collar (guard), bascinet, mail
  collar and blue tabard (knight), plumed steel cap and red tabard (cavalier), white toque and apron (baker, cook), knitted
  cap (woodcutter, fisherman, cooper, brewer), linen coif (peasant, innkeeper, miller, apprentice, stonemason, potter,
  butcher, barber, apothecary), beret with a feather (bard, tailor with a measuring tape, fletcher with a quiver, crier
  with a blue tabard, falconer with a leather glove on the left arm), a shaven crown (priest), a two-peaked mitre (bishop), a close black hood with eyes (executioner: a tall cone read as a wizard's hat), hood with a short cape (beggar, rat catcher, hunter
  with a quiver, shepherd), wide felt hat and a purse (merchant), a navy round cap over a white coif (astronomer: under a pointed hood, a wizard), flat cap (carpenter, cobbler, bellfounder,
  engineer, chimney sweep with the soot), round scholar's cap and a long robe (scholar, physician, teacher; the
  clockmaker with spectacles and no robe), chaperon and robe (tax collector; the adviser with a gold chain), the
  executioner's black hood (no longer added by the pillory scene), bare head and leather apron (blacksmith, tanner), a
  long linen robe and bare head (philosopher). Aprons: leather, canvas, clay or white by trade (the tavern's barkeepers
  get theirs from the innkeeper's outfit now). Long robes only standing (sitting, the tunic is enough). Clergy, jester and
  sweep as before. Medieval only, no pointed wizard hats. A crowd colour that happens to be a job's colour gets that
  job's outfit. Test with `npm run render -- --real --subs 2310 --gallery "<jobs, comma-separated>" --gallery-times 1.2`.
- Fixes of 2026-10-23 (owner, after the day's re-render): roofs are closed underneath (`gableGeo` has a bottom face; seen
  from below the eaves the forge's roof looked as if it floated) and the forge's awning is a slate lean-to on a beam and two
  posts; neighbouring houses that ran into each other give up half the overlap (`fitNeighbours` in `houses.js`: side walls
  stand 0.3 m apart, more beside a gable turned to the street, whose eaves are on the sides); the raised house's shot looks
  at it square from high over the street (`pose` in `timeline.js`); more narrator lines about buildings and houses, never
  the same one twice in a video (`fresh` in `narration.js`), and every line fits its shot (owner, same day: with the new
  lines the voice ran 2 s late over the shots): `fitShots` estimates how long each line takes (`spokenLength`), takes a
  shorter variant of a line that would run past its shot (each template list has short ones: "Up goes the Potter's
  Stall!"), drops a line that would still run into the next shot or whose shot another line took, then applies the word
  budget. Owner 2026-11-13 (day 29 was silent for 5 s; the saved days since 2026-10-23 replayed over their shots had 19
  silences over 2 s, 50 s in all, now 10 of at most 2.5 s, 22 s in all):
  - with the shot plan known the budget is 85 words, not 68 (fitShots has already timed every line), and the lines with no
    shot of their own go first (day 29 lost the shepherd's line over the pasture to the count);
  - a second line about the same villager follows the first over that shot when there is time left in it (the tax
    collector buying bread after "Say hello to our new baker!");
  - a line with no shot of its own dropped where it stood (the new houses, the weather, market day, the apprentices, the
    invitation to comment) is said in the first silence it fits in, before a line that waits for its shot;
  - the everyday shots' lines have the other line as a shorter alt;
  - the raid: "They poured into the streets" over the breach, "Smoke rose over the rooftops" over the burning house,
    "Bread and ale for the brave guards tonight!" over the return (they were silent for 2 to 4.5 s);
  - test in `audio.test.js` ("no long silences").
  Then the lines naming a job or a building take their shots first, one welcome per villager shot; the tavern seats 14 with name tags that take turns like the
  caravan's (`overlay.js`), and the one playing the lute always has a name: a named bard, else another named villager
  tagged "Bard tonight" (`musician`).
- Builders at building sites (owner 2026-10-24): every building shot (going up or completed) shows 3-5 named villagers at
  work in front of it with name tags, the big building label kept: one reads the plan, the others hammer at a bench, cut
  stone, saw, lay stones (`crewRoles` in `timeline.js`: their own trade's role first). Picked in `makePlan` (`tg.builders`):
  nobody already on screen elsewhere in the video, engineers, carpenters and masons first, then those waiting longest
  (`state.lastShown`). Placed in `main.js` (`crews`) on the line from the camera to the building, low in the narrow frame,
  stepping out of the building toward the camera (squares are open paving). Spots in front of a lot are on the ground under
  them (`floorOf`: a foundation's top, a square's sloping side, else the terrain): before 2026-10-24 `atLot` put the
  woodcutter by the sawmill and his visitor 0.25 m up in the air.
- Construction bar (owner 2026-10-29): the big label over a building in a building shot has a gold percentage bar under it
  (`overlay.js`, `buildSpan`). It fills from yesterday's share to today's (`1 - daysLeft / daysTotal`) while the building
  goes up in the shot: 0% the day construction begins, 100% the day it is completed. A building still going up with no
  event today is labelled "Under construction" (`timeline.js`), the number is on the bar. Test: `npm run render -- --subs 300
  --from 200 --stills 8` (a site that begins), `npm run render -- --real --subs 2310 --stills 7.6` (one completed).
- Second scenes and own places (owner 2026-10-25, for the jobs that had one scene, `work.js`, `scenes.js`, `main.js`): the tax
  collector goes door to door with his tally, a householder holding out a purse in a doorway (`taxcollector:rounds`, a house
  front turned halfway to the camera, props `doorstep`); the merchant loads sacks from a stack onto a cart (`merchant:cart`);
  the physician works at the Physician's Booth with a queue of the sick once it stands (`physician:booth`); the executioner
  sharpens his axe on a grindstone at the pillory (`executioner:grind`, sparks); the jester juggles for two children
  (`jester:kids`); the crier reads a proclamation to a small crowd in the market square (`crier:proclaim`); priests and
  bishops (red stole; the bishop a mitre, `dress`) bless a field with holy water (`priest:bless`, needs the fields), preach
  to a crowd in the square (`priest:preach`) or pray at a wayside cross by the house (`shrine`); `bishop:*` uses the
  priest's scenes. Listeners and children stand on the side away from the camera (`crowd`, `kids`). The potter, the tailor
  and the cobbler work in front of their stalls on the market square, the scholar on the University's lawn, the cooper,
  the bell founder and the clockmaker in front of their workshops (`PLACES`), once those stand. Test with
  `npm run render -- --real --subs 1900 --built physician_booth,tailor_stall,university,cobbler_stall --gallery "taxcollector:rounds,merchant:cart,physician:booth,executioner:grind,jester:kids,crier:proclaim,priest:bless,priest:preach,priest,bishop:preach,potter,tailor,scholar,cobbler"`.
- A second scene for the five jobs with the most villagers and only one scene (owner 2026-11-08; a scene is not shown again
  within 3 days, so a job with one scene was always the same and seen less): the physician picks herbs in a herb bed by the
  house, rows of sage, lavender and camomile, a basket of cut herbs beside him (`physician:herbs`; his old table of remedies,
  `remedies`, only before the Physician's Booth stands, `UNTIL`); innkeepers and brewers unload kegs from a cart onto a stack
  in front of the tavern's door (`delivery`, needs the tavern, the `carry` motion, tool `keg`); the miner turns the crank of a
  windlass over a shaft on the far side of the Mine's yard from the Mine's own, a bucket of ore coming up out of the dark
  (`miner:windlass`, needs the Mine; `face`, the rock face, is the old scene); the cook's stew pot over the fire in the croft
  (`cook:cauldron`) and the engineer's model trebuchet (`engineer:trebuchet`, in front of the Engineers' Workshop once it
  stands) are picked again, their old only scenes, which the stall and the building site had taken over. `delivery` and
  `windlass` have no visitors (`SOLO_VARIANTS`). Test with
  `npm run render -- --real --subs 3800 --built engineer_workshop --gallery "physician:herbs,innkeeper:delivery,miner:windlass,cook:cauldron,engineer:trebuchet"`.
- At their own buildings too (owner 2026-10-25): the baker bakes inside the town's Bakery once it stands (the bakehouse room of
  `bakery.js` built inside its walls, door to the front, `workPlace` in `main.js`); the beekeeper tends the Apiary's skeps from
  the end of its bench (`beekeeper:apiary`, only the bees as props); knights spar and cut at the straw dummy in the lists of the
  Tournament Ground (`buildSparring(..., { at })`, banner "Training in the lists") and no longer go on the castle walls once it
  stands (`JOB_UNTIL` in `scenes.js`; `sceneReady` takes the job); fishermen fish from the far end of the town's dock
  (`buildRiverbank(..., { dock })`, no jetty of their own) and row out a little downriver of it (`buildBoat(..., { shift })`).
  Test with `npm run render -- --real --subs 3100 --built tournament,apiary --gallery "baker:oven,beekeeper,knight:dummy,knight:sparring,fisherman:rod,fisherman:boat"`.
- What happens in the tavern and in the church (owner 2026-12-24: "la scena della taverna e della chiesa si ripetono spesso crea delle scene
  alternative sempre con taverna e chiesa cosi se ri escono ruotano tra piu scene"): `indooracts.js`. The tavern: `wrestle` (two arm-wrestle over a
  barrel, the loser goes over backwards), `keg` (the tap flies out of the new keg, everybody under the jet), `dance` (a row of dancers, one slips and
  they all go down), `tale` (a fish that grows with the story, until a friend brings the real one), `evening` (the quiet one of `tavern.js`). The
  church: `snore` (one asleep in the front pew, the priest shuts the great book under his nose), `candles` (the light from hand to hand, a sneeze),
  `dove` (it sits on the bishop's mitre, two try to catch it), `choir` (one sings a little longer), `prayer` (the quiet one of `church.js`). Each day
  the one out of sight the longest (`indoorAct` in `scenes.js`, `state.sceneLog['tavern:wrestle']`, `diff.scenes.act`), its own banner and
  narrator's lines (`MORE.act`). The first named villagers play it, the others stay at the tables or in the pews. Never under the coin card: on
  those days a villager at work closes the video. Test with `--tavern wrestle` or `--church dove` (with `--real --subs 3270`).
- Church interior (owner 2026-10-23, `church.js`): the Chapel, or the Cathedral once built, with pews both sides of a red
  carpet, villagers praying on them (hands together, heads bowed), stained glass, candles, the priest blessing from behind
  the altar (in the Cathedral always a bishop with mitre and crozier; another named cleric reads at the lectern). The
  newest named villagers sit in the front pews with small name tags that take turns, as in the caravan (12 in the
  Chapel, 16 in the Cathedral). It closes the "at work" part like the tavern (two villager shots), never on a tavern day
  and not again within 3 days (`churchToday` in `scenes.js`, `diff.scenes.church`); on that day priests and bishops are
  only shown there (`pickFeatured`); on the other days they are out at work (below). The building's outside is hidden while the camera is in (the
  Cathedral's transept and aisles are solid boxes across the nave). Test with `npm run render -- --real --subs 775 --church
  [--built cathedral] --stills 19,21,23`.
- Doors and windows (owner 2026-10-27: the Cathedral had none on the side the building shots see, from the lot's +z): the
  Cathedral was turned round, its west front with two towers, three pointed portals and a rose window now faces +z, the
  apse with tall windows -z, pointed windows along the aisles and clerestory, roses over the transept doors (the interior
  in `church.js` is no longer turned). Doors and windows added where they were missing: sawmill, forge, bakery, bell
  foundry, clock tower (its door moved to the front), tavern (its back, the side the shots see), town hall, the harbor's
  warehouses, palace, lighthouse. Helpers `door`, `lancet`, `rose` in `buildings.js`, `lancetGeo` in `kit.js`; the
  `stained` glass is blue by day. `node scratch/audit-buildings.js [ids]` (a local script, not in git) rendered each building as its shot sees it.
- The dock and the harbor reach the land (owner 2026-10-27: the pier stood out in the river): the dock's pier finds the bank
  from the ground round its lot and runs from a stone abutment in the bank straight out over the water on piles down to the
  river bed (the lot itself does not move: plots and roads depend on it); the fisherman stands at its end (`pier` on the
  item, `dockPier` in `main.js`). The harbor's quay is one stone block from under the warehouses down into the water.
- Commissions (owner 2026-10-23): buildings with no goal, begun on the next day the kingdom runs, whatever its
  size (`COMMISSIONS` in `tiers.js`, saved with tier `commission`). Owner 2026-12-08: a commission may wait for a date (`COMMISSION_FROM`): the New Docks
  from 2026-12-10, timber quays on piles along the bank on the first free ground east of the Harbor, three piers, a treadwheel
  crane lifting a crate off a boat, a gear shed, crates and barrels (`new_docks` in `buildings.js`, 3 days; test "the New
  Docks..." in `tests/world.test.js`). Owner 2026-11-25: the Stables (stablehands brushing a horse in front;
  the lunge stays on the far grass), the Schoolhouse (teachers), the Observatory (astronomers) and the Tannery on the river bank
  (tanners), on lots laid out after everything else (`placeStreetLot`, `placeRiverLot` in `world.js`); a goal's buildings
  begin before the commissions waiting in the queue. Tests: "the new lots of 2026-11-25 move nothing", "the tannery is by the
  river" (`tests/world.test.js`), "commissions wait behind a goal's buildings" (`tests/sim.test.js`). The first is the Fletcher's Workshop: a
  thatched timber workshop with bows on the wall, a fletching bench under a lean-to, a barrel of arrows, staves
  drying and a straw target (`fletcher_workshop` in `buildings.js`, one day to build), on the free ground nearest the market
  that fronts a street (`placeFletcherWorkshop` in `world.js`, after the plots, so nothing moves).
  Once it stands, Fletchers work in its yard instead of their croft (`workPlace` in `main.js`: fletching at
  a bench, shooting at a target, visits), with the street and the camera in front.
- `src/audio/` narration templates (names are never read aloud), Pocket TTS (Kokoro `am_adam` before 2026-11-26 and as fallback), procedural
  music, camera-driven sound effects with strikes synced to the work animations (`sfx.js`).
  Owner 2026-11-24: Kokoro read "Long live" as "laiv"; `sayForKokoro` in `tts/index.js` spells it "liv" for the voice
  only (the subtitles keep "live"). Other words it gets wrong go in the same place.
  The narrator (owner 2026-12-30, "usa la 4 e togliamo chatterbox"): Pocket TTS (Kyutai, `pocket-tts` 4.0.1; code MIT, weights CC BY 4.0,
  so the description of a video it speaks in ends with `VOICE_LINE`, `src/publish/index.js`: the voice is read from the `.json` next to the video) with the voice the channel has had since the video of 2026-11-26
  (am_adam's timbre: `assets/audio/voice/narrator_ref.wav`, a Kokoro recording). It replaced Chatterbox, which its authors left in
  August 2026: 73 s of speech took it nine and a half minutes on the owner's PC, Pocket TTS takes less than one.
  The voice is a file, `assets/audio/voice/narrator.safetensors` (10.5 MB), read by the public weights: no account, on GitHub either. To
  change it: `scripts/py/pocket_export.py RECORDING.wav VOICE.safetensors`, with the weights that can clone (the owner accepts the terms of
  kyutai/pocket-tts with their Hugging Face account and downloads `model.safetensors`; `POCKET_WEIGHTS` names it). Of the ready voices,
  Cosette and Jean may not be used on the channel (non-commercial licence).
  `VOICE_FROM` and `voiceChain` in `tts/index.js`: with `TTS_PROVIDER=kokoro` (the default) a day from 2026-11-26 tries
  Pocket TTS first, then Kokoro, Piper, silence; days before keep Kokoro. A day between 2026-11-26 and the change made again has the new
  voice, not the takes it was published with. `--tts pocket` forces it on any day.
  `scripts/py/pocket_voice.py` writes one `raw_<i>.wav` per sentence, seeded by the date (the same take when a day is made again), and
  draws again (up to 4 takes, the shortest kept) when a line runs far past its length; the speed is set afterwards by ffmpeg `atempo`
  (none usually: the model's own pace is the pace of the voice before; at most x1.08, `MAX_TEMPO`, heard like the old x1.17). Install:
  `npm run setup:pocket` (venv `tools/pocket-venv`, model ~220 MB; the daily workflow caches both in `tools/`, and if the setup fails the
  video keeps Kokoro). Every version is fixed in `scripts/py/pocket_requirements.txt`: a newer `tokenizers` broke it on 2026-12-30.
  `POCKET_PYTHON` points elsewhere (a worktree: another checkout's venv). Test: "the narrator is Pocket TTS" (`tests/audio.test.js`).
  The voice follows the shots: `produceVideo` first sets the scene up once to get the shot plan
  (`sceneCues`), `sentenceAnchors` gives each sentence the start of the shot it talks about (goal at
  23.7 s, call to action at 27.1 s), and `schedule` in `tts/index.js` waits for those times but never
  so long that the rest no longer fits. With the shot plan known, `buildScript` puts the sentences in the
  order of the shots they wait for and keeps the ones with a shot of their own (day 7, 2026-10-22: the
  narrator fell silent over the raised house while a sentence waited for a later villager); a sentence about
  a building waits for that building's shot. On caravan days there is no "+N villagers" sentence.
- `src/publish/` YouTube upload (resumable, OAuth); `state/published.json` prevents double uploads.
  `YT_PUBLISH_AT` (HH:MM UTC, repo variable, 19:00) schedules the upload for that time today. Owner 2026-12-02: an upload
  after that time (or less than 15 minutes before it) goes public at once (`publishAtFor`, `src/publish/youtube.js`), never
  the next day: the video of 2026-12-01 was uploaded at 19:42 UTC and waited until 19:00 UTC of 2026-12-02.
  Owner 2026-12-02, one run a day: GitHub starts the 03:17 UTC run hours late, so the owner starts it by hand (Actions, Daily
  kingdom, Run workflow). The workflow's first job (`check`, `scripts/day-done.js`) skips the day when its video is already
  uploaded (`state/published.json`), so the late scheduled run no longer makes the day again over the published state; a day
  simulated but not uploaded runs again. The `force` input of a run by hand makes the day again anyway (never a second upload).
  Owner 2026-12-30, a day with no video: its date in `state/skip-days.json` (`["2026-12-30"]`), committed and pushed before the
  run; the kingdom stands still that day (`force` makes it anyway).
- The run's safety (audit, owner 2027-01-02; `tests/safety.test.js`, `tests/publish.test.js`, `tests/ledger.test.js`): the last step
  ends the run red when the day's video is not in `state/published.json` ("Re-run failed jobs" makes it and uploads it; the day is
  decided once, in `check`); an upload whose answer is lost is asked for (and goes on from where it was) before a second one begins;
  the upload is recorded on the branch at once (`scripts/ledger.js`); `--subs` takes whole numbers only ("3.300" is 3300) and, unless
  it is a dry run, refuses more than 20% below the last saved day; lines of `state/` changed on both sides keep the new day's.
- `.github/workflows/daily.yml` runs at 03:17 UTC (GitHub often starts it hours late);
  `voice-samples.yml` renders TTS samples on demand.

- Parser check (owner 2026-11-10, `requests.js`; made-up comments, the real ones are never shown to a language model): no
  request was missed, but 29 of 47 comments that only talk about the video named a job ("the tavern looks great", "send
  him to jail", "this channel is the goat", "in general", "not a single", "we are so cooked", "I bow to the king") and
  changed the job of the commenter's villager. Now a commenter who already has a villager changes job only when the
  comment asks (`asksFromText`, the `asks` flag of a commenter, `assignNames`): a word of asking ("can I", "make me", "I
  want", "job", "please", "voglio", "posso"...) or a comment of one or two words ("blacksmith", "guard now"). A first
  comment still takes the job it names. A cell in the Dungeon is by request in a first comment too: "jail", "dungeon"
  alone ask for nothing. Rebels: the words alone ("revolution!", "treason") only in a comment of a few words, or said of
  oneself ("we start a revolution"); "the rebels got tomatoes" and "I would never betray the king" make no rebel. Names:
  "the so called king" and "call me maybe" name nobody, "call me Sir Lancelot" is Lancelot. Owner 2026-11-23: no royal or
  noble title is a name ("i want to be called lord of potatoes" had renamed lorenzo4797 Lord; set right by hand). Still read wrong: "my friend
  is called Bob" renames the commenter's villager Bob. Test: `requests: talk about the video changes no job`.

- The kingdom's vote (owner 2026-11-10: the comments decide what happens; story `vote` in `stories.js`, catalog in
  `src/sim/votes.js`, scene `stories/vote.js` on the crier's dais, as the riddle). Day 1 (`announce`): the crier asks the
  people to choose between two events; the title says "You decide! Comment !vote A or !vote B", the two choices are at the
  bottom of the frame. Every commenter, with a villager or not, votes once: `!vote A`, `!vote B`, `!vote 1`, `!vote 2`
  (`voteFromText` in `requests.js`, a fixed regex, only the letter is kept; the exclamation mark is needed, as for
  `!join`; blocked authors never count). Owner 2026-12-08 (from the comments of days 52-53, many votes were lost): also
  `!A` anywhere, `A!` at the start, and the letter alone as the whole comment ("B ,"); "Great! A boat race" is no vote, nor
  is a choice said in words. Day 2 (`result`): the crier reads the count (`state.voteTally`, `diff.votes`);
  the most votes win, A when level or when nobody voted ("the King decides"). What won is the next day's story
  (`state.storyArc`, whatever its cooldown). Votes so far, asked in order (`state.votesAsked`): a pie eating contest or a
  boat race, a tug of war or a pie eating contest, a boat race or a tug of war; only the votes whose two events the
  kingdom can hold. From 1,000 villagers, at least 7 days apart, weight 4, never on a day the video must show a
  building. To add a vote: one line in `VOTES` with two stories of a single day. Test: `npm run render -- --real --subs
  <n> --story vote --stills 3.5`, `--story vote:result` (made-up numbers, 12 to 31).
- Inside the Mine (owner 2026-11-10, `src/render/scene/mine.js`, the miner's third scene `gallery`, once the Mine stands):
  a gallery in the rock under the Mine, timber sets, lanterns, rails; the named miner swings a pick at a boulder with a
  seam of gold, another miner pushes a cart of ore toward the camera, two more work the wall, the windlass's bucket goes
  up the shaft at the far end. The other named miners wear their names (the cart first, the latest to ask first). An
  interior like the Dungeon: own camera, a hard cut in and out, no visitor, no shot through the villager's eyes. Test:
  `npm run render -- --real --subs <n> --gallery "miner:gallery"` (`output/gallery/`).

- The kingdom's time-lapse (owner 2026-11-11: every 30 days, the month against the one before; `scripts/timelapse.js`): one
  frame of the whole town for each saved day (`state/history/`), always from the same place in the sky over the last
  day's town, turning slowly, in clear daylight whatever the day's weather was (fog, rain and snow would hide the town),
  no story event, every house in full detail; "DAY N" and the number of villagers over it. The frames fade into one
  another, the kingdom's own music under them. Owner 2026-11-11: only the town growing, nothing cut from the daily videos,
  and 31 s long (`--seconds`). Three parts: the camera comes down over day 1 ("27 days in 30 seconds", 2.5 s); the growth,
  the days sharing the seconds left (0.73 s a day for 27 days); the camera flies down and round the last day's town while
  the month's numbers come up one at a time (villagers, named by you, houses, buildings), then "Subscribe to move in" (9.5
  s). The two flights are drawn at 12 frames a second and blended up to 30 (a frame of the whole town takes seconds). A
  Short of its own, 1080 x 1920. Read only: nothing saved, nothing published (the owner uploads it by hand). The last 30
  saved days by default (`--days`), or `--from` / `--to`; `--frames-only` keeps the frames in `output/timelapse/`.
- The time-lapse in place of the daily video (owner 2026-11-11: "al posto del day 30/60/90"; `timelapseDay` in
  `featured.js`, `planDay`, `daily` in `pipeline.js`, `src/render/timelapse.js`). Every 30th day of the kingdom (30, 60,
  90...) the daily workflow makes the time-lapse of the last 30 saved days and publishes it as that day's video: music and
  words only, no narrator (owner). Title "Day 30: 30 days of the kingdom in 30 seconds", the tag #timelapse. The day itself
  is simulated and saved as always (villagers, names, jobs, votes counted), but: no story begins or goes on (the pending
  step in `state.storyArc` waits for the next day; a calendar story or the proclamation of a goal reached that very day is
  not shown), no building with a shot begins (it waits in the queue), nobody is shown at work and no scene is used up. The
  villagers named or given a job that day count as "today's" on the day after, so they come first in that video.
  Test: the workflow "Time-lapse (test)" (`.github/workflows/timelapse.yml`, by hand: nothing saved, nothing published, the
  video is the run's artifact); locally `node scripts/daily.js --state-dir <a copy of state/> --date <day 30> --subs N`.

- From the comments on the day 26 video (owner 2026-11-11, `requests.js`; 44 comments read by Claude at the owner's
  request, on the public page: `PRIVACY.md` says so since that day). Asking: "asking to be a fisher", "Can l be a doctor" (a
  small L), "permit me" ask; "work in the mines" asks for the miner. No request: the job one leaves ("quit my job as guard
  and become a landlord" kept a guard a guard), asking how ("How can I be a Noble?" made a tax collector). Complaints:
  "13. Day of asking for a job", "how do I see who I am". What the commenters ask for most, not built: a way to find one's
  own villager, ranks and units for the guards, a tannery, a court, trade with other cities, iron for the blacksmith.

- The Explorers and the King's map (owner 2026-12-19; nothing of it before 2027-01-02, `EXPLORE_FROM` in `src/sim/explore.js`;
  design: `docs/superpowers/specs/2026-12-19-exploration-map-design.md`). The subscribers grow the town, the comments discover
  the land round it.
  Decided by the owner: a new job, the Explorer; a map under a fog that opens slowly; the comments move it; the map is in the
  video only on the day a zone is found; no zone is found without comments; an Explorer hands the parchment to the King and
  the camera goes into it; the map is drawn and every place is a set of its own. Our proposal, approved by the owner the same
  day: the miles, the directions by command, the job by request only, the first eight places. Added by the owner after that:
  ruins and villages, so four more places. Owner 2026-12-20, on the list of our choices: "correct the defects and implement your
  choices": what is marked "ours" here and under the timed events stays as it is.
  **Miles** (`countMiles`): each person who commented since the last video walks 1 mile, an Explorer 3, whatever was written and
  however many comments. At 100 miles a zone is found (`discover`) and the miles over 100 stay for the next one. The coin card
  shows the count (`exploreCard`; 100/100 while a discovery waits for a free day). **Directions**: `!north`, `!east`, `!south`, `!west` in a comment, the last one of each person
  counts; the most asked for wins, a tie or no vote is the King's choice (seeded). Only a direction with a zone left is asked for.
  Saved in `state.explore` (miles, votes by author id, zones found with their day); no text of a comment is kept.
  **The Explorer** (`JOBS.explorer`): asked for in a comment ("explorer", "pathfinder", "cartographer", "map maker"...; a scout
  is still a guard), never drawn. His ten trade levels (owner 2026-12-20; `src/render/scene/levels7.js`): a coil of
  rope, a broad hat with a feather, a water flask, a bedroll, a campfire with a pot, a pack donkey, a signpost, a tent, a lantern on a
  pole, a great map of the known lands. His table stands in the hunter's clearing, where there is room for the camp (in a croft the house
  is 4 m behind him). A trade with no pieces (the mercenary) pays no gold for `!upgrade` (`HAS_LADDER`). Hood, cloak and satchel; three scenes: the chart at a table, a pack on a mule, a hand over the
  eyes on a rise. No spyglass (not medieval).
- The day a zone is found (the story `explore`, `src/render/scene/stories/explore.js`) has two shots: the place (6 s), then the
  throne room and the map (7 s, step `map`). It is the day's story, its line opens the video as the day's problem and title. Up to
  four Explorers: the named ones who commented since the last zone first; nameless ones fill the empty places.
  At the place they come in with their names, stop, the first one points at what they found, another holds a hand over the eyes.
  Before the King one of them kneels and gives him the parchment; his name goes with it (ours: from behind the King's shoulder the
  tag hung between the two). The camera then enters the sheet with no cut and the clouds burn away over the new zone.
- The twelve places (`src/render/scene/stories/zones.js`, one function each in `ZONE_SETS`; the shared pieces in `zoneKit.js`: land
  and light, grass, trees, mountains, broken walls, huts, smoke, mist, water, the people of the place). They stand on the Crusade's
  empty country (`country` in `crusade.js`), far from the town, with fog enough to hide it. In the order they are found:
  north: the Old Watchtower (ruined tower, old red banner), the Snow Pass (two peaks, a shrine half under the snow, snow in every
  season), the Hill Village (stone huts with grass roofs, sheep, two shepherds); east: the Great Forest (an oak as wide as a
  house), the Nomad Camp (round tents, horses, three nomads), the Lost City (columns, half an arch, a fallen stone head); south:
  the Silver Lake (dawn, an old boat on the shore), the Fishing Village (huts on stilts, nets, two villagers), the Mill Village (two
  windmills turning, wheat, three villagers); west: the Standing Stones (a ring in the mist), the Broken Abbey (a great empty
  window, ivy, the bell in the grass), the Fallen Fort (burnt palisade and gate, rusty shields; empty, no bodies).
  The people who live there are nameless and friendly. Ours: the cameras, and for each place its own colours and light whatever the
  day's weather is, so that it is known at a glance behind the line at the top of the frame.
- The map (`src/render/scene/mapArt.js`) is ink on parchment: the kingdom in the middle with its real wall and river, each zone found with
  a drawing and its name, clouds over the rest, "Where next?" with the directions still open. Room for all twelve at once
  (`ZONE_SPOTS`, ours): for it the town is drawn at 0.30 pixels a metre, the drawings at 0.74 of their first size, the compass is at
  the top on the right; the names keep their 44 px. No name touches another name, a drawing, the river or the wall
  (`tests/explore.test.js` measures it). To add a zone: a line at the end of `ZONES`, a set in `ZONE_SETS`, a drawing in `DRAWINGS`, a
  free spot in `ZONE_SPOTS`, its sentence in `src/audio/narration.js`.
  Test: `npm run render -- --real --subs <n> --story explore:<zone id> --found N --stills 0.5,5,12` (`N` other zones already found: 11
  shows the whole map; 0.5 and 5 are the place, 12 the map); `EXPLORE=1` before the command turns the miles and the job on before their
  day; `node --test tests/explore.test.js`.

- The island (owner 2026-12-22, design `docs/superpowers/specs/2026-12-22-island-design.md`; story `island`, once, on the first free day
  after the twelfth place, `islandDue` in `src/sim/explore.js`, its day kept in `state.explore.island`). Decided by the owner: when the first
  map is wholly free of fog an Explorer unrolls a much larger one on the table; we live on an island large enough for later expansions, with
  several small kingdoms; ours is small for now, in the south-west, not beside the sea, and the river explains why it grew little on
  that side. With the last place found every cloud leaves the first map (`rest` in `mapArt.js`).
  The scene (`src/render/scene/stories/island.js`, 11 s in two parts, `split.js`): the King over his old map, the Explorers with a roll 2 m
  wide, unrolled over the old map up to the King, who lifts his hands; then the camera goes into the sheet, close over our kingdom,
  and draws back to the whole island ("Is this the whole world?", "An island!").
  The map (`drawIsland` in `mapArt.js`, painted at three times the frame's size): the first map with its twelve places is a small part of it
  round the kingdom (`ISLAND_HOME`, `OLD`), with the real river going on to the southern sea; five kingdoms (`LANDS`, `LAND_SPOTS`: the
  Northern Marches, Ravenscar, Dunmoor, the Amber Vale, the Salt Coast) and the Eastern Isles, names the merchants already came from; clouds
  over the inland. Our land grows with the subscribers (`landOf`). After it the miles stand still until new places are added.
  Test: `npm run render -- --real --subs <n> --story island --stills 0.3,3.7,4.7,16.6,19.9`; `node --test tests/explore.test.js`.
- The timed events (owner 2026-12-19: "events that last some days: a passing caravan, traders, a bandit camp", tied to the map and the
  comments; the rest is our call. Nothing of it before 2027-01-02, nor before a zone is found; `src/sim/happenings.js`, design:
  `docs/superpowers/specs/2026-12-19-timed-events-and-places-design.md`). One at a time, `PAUSE_DAYS` (6) after the last one, the one
  seen the longest time ago first; it begins on a free day, as that day's story, near the last zone found.
  **The merchant caravan** (`passing`, 3 days) and **the far traders** (`traders`, 3 days): `!trade` in a comment, once a person: 20 gold
  from the caravan (`TRADE_GOLD`), a bargain of 10 to 40 from the traders (`BARGAINS`, seeded). **The bandit camp** (`banditcamp`, 4
  days): everyone who comments adds 1 a day, 3 with `!fight`; at 110 (`CAMP_STRENGTH`) the camp is taken and each who wrote `!fight`
  gets 25 gold (`LOOT`); else they are gone in the night and nobody loses anything. The end is a story of its own (step `raid`).
  The coin card shows the event and its days left (`happeningCard`), in the place of the `!give` and `!buy sign` row. Only who wrote and the command are used, no text is kept.
  Beside `!trade`, `!fight` or a direction a comment changes a job only when it asks outright ("make me a baker", "can I be a
  guard", "I want to join the guards"): "!trade with the traders please" makes no merchant (`jobsFromText` in `src/sim/requests.js`).
- Their shots (9 s each; `src/render/scene/stories/happening.js` the caravan and the traders, `banditcamp.js` the camp and its end,
  `happeningKit.js` the pieces they share, `src/render/scene/camel.js` the camels), on the empty country as the zones are. The
  caravan: three covered wagons on the road, mules, bales, a villager pays a coin for a painted jug. The traders: a striped awning,
  carpets, spices, lamps, camels lying down, long robes and wound headcloths; a villager buys a length of patterned silk (no oil lamps:
  with a spout and a handle they read as a genie's). The camp: dusk, a
  clearing among firs, tents, a fire, the stolen chests; the villagers watch from behind the bushes. Taken: the fighters run in with
  blades raised, the bandits throw up their hands and run off into the trees, arms go up over the chests; no blow lands. Found
  empty: cold ashes, the pot on its side, a tent fallen in; they look about and one scratches his head.
  The merchants, the traders and the bandits (faces covered) have no name. Up to four named villagers (six in the raid); nameless
  ones fill the empty places, guards in the raid. Ours: what to comment is the caption of the shot, on two lines, the first large and
  gold (`.banner.call` in `overlay.js`: any banner with a line break, or the shot's `call`); at the end "+25 gold to all who fought" or "They got away!".
- On the King's map an event that is on has a small mark in bright colours (a wagon, an awning, two swords) with one word under it
  ("Caravan", "Traders", "Bandits"), `drawEvent` in `mapArt.js`, if the zone it is near was found earlier. `eventSpot` looks for the
  free place nearest to the way from the kingdom to that zone, on no name, drawing, river or wall, among the zones on that day's map.
  Always closer to that zone than to any other; where no such place is left (nearly all twelve on the map) it is a seal, a red ring
  round the drawing without the word, on the zone's own drawing (2026-12-20: "Bandits" had ended beside another zone).
  Test: `npm run render -- --real --subs <n> --story <passing|traders|banditcamp|banditcamp:raid|banditcamp:lost> --stills 0.5,4,7.5,23`
  (23 is the coin card); the map: `--story explore:abbey --found 5 --event traders:lake --stills 12` (`--event <id>[:<zone>]`: this
  event is on, near the last zone found or the given one); `node --test tests/happenings.test.js`.

- The critic on every animation (owner 2026-12-24: "questo critico usalo anche per tutte le animazioni del regno così da migliorarle"). The
  scores, first and after the rework, are in `docs/scene-scores.md`. What changed for all work scenes:
  - The camera stands nearer (6.1 instead of 6.8) and looks at the middle between the worker and the work, so neither is cut; `--gallery`
    films the same way. In `JOB_SCENES` a scene may set `frame: [x, z]` (what the camera looks at) and `arc: [from, to]` (the camera's way round:
    archers side on, a counter with customers from the free side).
  - A struck tool rests on the work about 0.1 s (`DWELL`).
  - Tools, tables and iron things are of lighter wood and brighter iron than the buildings (`propMats`, `work.js`).
  - Customers and queues stand to the worker's left along the counter, never before them (`queue.js`).
  - The weakest scenes are told by hand in `src/render/scene/acts.js` (`cfg.act`): real tools that stay in the hands and a work that changes
    (the barber cuts, the saw goes through the plank, the ratcatcher's trap falls, the bellows feed the fire, the model engine throws...).
  - Rooms: the Judge is filmed near his bench, the chimney sweep has light, the innkeeper is seen over the counter.
  - Story scenes staged anew so that the thing told is near and moves: the wolves come up to the torches; the hay cart blocks a real gate (frame
    and two leaves); the regatta is seen from behind the boats, oars and blades moving, and the lead changes; the archers are filmed side on
    with their targets; the hen flies over the tables; the boat lost in the fog has a lantern; the ship has a pointed hull and a late merchant
    leaps aboard; the census is filmed at the clerk's table; the wall of the mine cracks and the chest is heaped with gold, open to the camera;
    in the storm one slips; the big fish lashes out; the loser of a tournament bout lands on the seat, the sword flying.
  - Votes: two flags, A and B, stand beside the dais (`story.flags` in `proclaim.js`); on the day of the result each climbs to its share.
    Whoever solved the King's riddle stands on a block beside the crier, facing the people (`story.heroes`).
  - Second look at the weakest story scenes: the new bell is poured seen over the fountain's rim; the two of the quarrel shake hands in the
    court; the guilty one sweeps before the bailiff; the hen lays her egg on the near table; passengers wave from the leaving ship; the
    rowers' hands are on the oars; the bandits mend the gate in the light, with new pale planks. The Noble's sign was blank (the board
    covered the name after `unfight`): the plaque now stands clear of it, as the patron's does.
  - A torch held in a raised hand stays upright (`flicker` in `common.js`). Snow, rain and sparks are round (`roundDot`), not squares.
- "How it works" Shorts (owner 2026-12-22; design and sources: `docs/superpowers/specs/2026-12-22-howto-design.md`): at most three days a
  month (`PER_MONTH`) the Short explains how something of the Middle Ages works, told by a named villager of that trade. Always opens
  with a question, no 31 s limit, no "Day X": the kingdom stands still, nothing is simulated or saved, and the next day has the next
  number and reads the comments of both days. When: `howtoDue` in `src/sim/howto.js`, drawn by date (`CHANCE`), a week apart, never on a
  feast or the day before one, with a story, an ennobling or a pardon due, a timed event on, or before the time-lapse.
  `state/howto.json` keeps what came out and when.
  The queue (owner 2026-12-23, `queueOf`): the first approved episode of the list with someone to tell it; a new one is written at the TOP of
  `EPISODES`; once published it goes to the bottom, so it comes back only when all the others have been out. The teller is the villager of the trade who commented last; the owl is told by a
  hunter while no named villager is a falconer. In first person, by the usual voice; the name is only on the tag.
  Episodes: `EPISODES` (question, shots with their lines, `hold` = seconds of picture after the last word). `draft: true` = never comes out
  until the owner approves it. Every claim is checked against a source first. To add one: its texts there, its sets in
  `src/render/scene/howto/<id>.js` (one entry for each shot: `group`, `cam(u)`, `update(t, u, line, d)`, `notes`, `hits`), its line in
  `BUILD` (`howto/index.js`).
  The voice comes first and sets the length (`src/howto.js`: `planShots`): a shot begins with its first word. Without a voice the run
  fails: it is made again. The sets are small and without the town (`howto/kit.js`: workshop, big table, wood, air streaks).
  Title and hashtags on YouTube (owner 2026-12-23: a title that makes one curious, hashtags that fit, never more than 5): `video` and `tags` of
  each episode. Chosen from 67 Shorts on the same subjects with more than a million views each: their titles are short (4 to 9 words), about one
  concrete thing with something odd in it ("Owls Make No Sound When They Fly", 203 million; "The Sword That Couldn't Cut an Apple"), a third
  have no hashtag at all and most of the rest 1 to 5; the common ones are #history (18), #medieval (17), #shorts (13), then the subject
  (#archery, #falcon, #sword, #owl, #nature). So: no hashtag in the title, two or three on the subject, #history and #medieval where they fit,
  #shorts. The question stays on screen and in the voice. The daily videos keep `HASHTAGS = false`.
  Birds seen near (owner 2026-12-23: a better falcon) are made in `howto/raptor.js`: `flier()` gives one body with its plumage painted on and
  wings with shoulder, elbow and wrist (`close(flap, k)`: spread at 0, shut at 1); `falcon` and `dove` are two sets of its numbers.
  The twelve (2026-12-22): `coins` (merchant: weight, clipped edges, copper under the gold, touchstone),
  `owl` (hunter: face and ears, a pigeon's noise, comb, velvet and fringe), `arrows` (fletcher: seven kinds of arrows), `sword` (blacksmith: carbon,
  quench, temper colours), `sleep` (crier: the first and the second sleep), `arch` (stonemason), `leech` (physician: the four humours), `rock` (miner:
  fire-setting), `ink` (scholar: oak galls), `mill` (miller: the post mill), `falcon` (hunter or falconer: the stoop), `stairs` (guard: the clockwise myth).
  Owner 2026-12-22: facts, above all the historical ones, are looked up online before a text is written; the owner reads what each one explains
  and its length before any render; as soon as a render ends, the next one starts and a subagent watches the finished one for mistakes and scores it
  from 1.00 to 10.00. Texts and sources of
  the next ten (arrows told again as the kinds of arrows): `docs/superpowers/specs/2026-12-22-howto-stories.md`.
  Only what people commonly did, never something that happened once; best of all, habits that make us wonder today why they did it
  (owner 2026-12-22).
  Owner 2026-12-23, to make them more gripping: (1) the question stands over the strongest moment of the story, already moving (`ask:
  { flash: { of, at, before } }` plays a piece of another shot; the arch and the mill have an opening of their own); (2) where it fits, the
  viewer is asked to guess and the answer comes near the end; (3) somebody tries the obvious way and fails, comic and unhurt: not always an
  apprentice, also an unnamed rival of the same trade.
  Owner 2026-12-23: look for Shorts with more than a million views, medieval and not only about trades, also animals like the falcon, and add them to
  the list (up to 50: `docs/howto-ideas.md`); render them and show them before any is added. The first ten: `moat` and `trebuchet` (engineer),
  `mail` and `helm` (knight), `oil` (cook), `chest` (priest), `honey` (beekeeper), `crane` (carpenter), `toilet` (jester), `woodpecker` (woodcutter).
  Their outdoor sets share `howto/yard.js`: the ground cut open like a cake, walls of blocks that fall, water, splashes, people who walk.
  Owner 2026-12-24: all 22 episodes approved after the last renders and the critic's third look (average 8.13 of 10, 6.40 the first time): none is a
  draft any more, and they come out by the queue. The remade animals (`sculpt.js`: dog, sheep, ox, wolf, pig, boar, goat, stag, horse, donkey, cat,
  mouse, rat, fish, fowl) are approved the same day.
  Owner 2026-12-24: the eleven of war and armour are made too, `draft` until the owner has seen them: `gatetrap` (stonemason), `cannon` (engineer), `shield`
  (carpenter), `linen` (tailor), `halberd` and `greatsword` (guard), `crossbow` (fletcher), `pigface` and `lance` (knight), `fullplate`
  (blacksmith), `arrowout` (physician). Weapons, armour, riders and falls on hay are shared in `howto/arms.js`. What the critic kept finding is
  now looked for before a render: `docs/howto-scenes.md`, `tests/howtoscenes.test.js`.
  Owner 2026-12-28: a Short in which the King himself tells the viewer how the channel is doing (`kingtalk`, list `SPECIALS` in
  `src/sim/howto.js`, scene `howto/kingtalk.js`): a messenger brings a parchment, the King unrolls it, sighs, looks into the camera, and the
  world stands still in grey while he talks (`freeze` and `thaw` of a shot; the music falls to 10%, `hush` in `src/audio/mix.js`). Specials are
  never drawn: they come out only when the owner says so, beside the day's video or in its place (`node scripts/publish-special.js kingtalk --at HH:MM`, UTC;
  their entry in `state/published.json` is their id; `kingtalk` was scheduled for 2026-12-28 21:00 UTC), have their own `end`, and their numbers are true on the
  day they were written (2026-12-28: 155,000 views; YouTube's rules from 2027-02-01): look at them again before.
  Owner, the same day, after the first version: the pauses between the scenes are too long, the length does not matter, say at once what is
  happening, a strong scene in the first second ("The kingdom is doomed!"). So the messenger runs at the camera shouting it, and the shots follow one another after 0.1-0.3 s; only the sigh keeps a second.
  After the critic (8.00): the line on the letter is drawn while he speaks; the days drop on their stand one by one, as he names them; our one coin
  is in his hand, as big as each coin of the tower, with the number over it; the sign "Subscribe" goes away before the last joke (`ctaTo`).
  Owner, the same day: the King must say that YouTube is changing these rules, that the channel is not monetized yet and that a group of friends
  runs it. So two shots more: `purse` (the King's purse turned upside down: a moth) and `friends` (four friends push the cart with the kingdom
  on it, the King rides and waves; they are outside the story, so they keep their colours). In every scene of the throne room the red carpet of the
  dais now ends on the upper step (it hung in the air, through the legs of the King on the lower one) and the long one lies flat on the floor.
  Owner, the same day ("cambia la voce del messaggero"): the messenger has a voice of his own, no longer the narrator's made higher: `voice` of a
  line in `SPECIALS` names one of `VOICES` (`src/audio/tts/index.js`).
  Owner, the same day ("subito nell'istante in cui si apre lo short deve parlare", "usa la terza voce per il messaggero e fallo urlare"): this Short speaks
  from the first frame (`atOnce` of the episode: no music before the voice, `voiceDelay` in `src/howto.js`; the other videos keep their 0.35 s).
  The shout made with filters on that third voice sounded awful to them; from five takes without filters they chose the second: the voice that comes with
  Chatterbox (a person's), exaggeration 1.3, weight 0.4, seed 11. (Chatterbox was removed on 2026-12-30: made again, the messenger
  speaks with Kokoro's `am_fenrir`.) Changing a voice: let the owner hear takes first, in one mp4 with the numbers on it.
  Test: `npm run render -- --howto <id> --stills each` (or `--stills 1,8,20`); `node --test tests/howto.test.js`; a finished video:
  `node scripts/verify-video.js output/x.mp4 --seconds <its length>`.
- **The Q&A Short** (owner 2026-12-29, `qa` in `SPECIALS`, scene `src/render/scene/qa.js`): the questions asked under the King's Short, told in our own
  words, and the owner's own answers. The one who answers is put together in Blender's window, piece by piece, by a hand that is not perfect (it goes a
  little too far and comes back); then the mouse asks for the rendered view and the kingdom stands round him exactly as he stood there. He walks through the
  town with those who ask and answers on the way, sits on the Harbor's pier with the last two, casts a line, and the kingdom slowly shows in the water.
  - Owner, the same day: only the little man is made in Blender, nothing else; he must be made exactly as the people of the kingdom are, so that all of it
    looks made in Blender. So `scripts/blender/export-villager.js` writes out the geometry of `rig()` itself and `scripts/blender/littleman.py` assembles it.
    `src/render/blender.js` runs both once for each plan of the shots: Blender's window (1080x1920) stands on the desktop for some seconds. It needs a PC with
    Blender (`BLENDER=path` if it is not where Windows installs it), so this Short is never rendered on GitHub.
  - Owner, the same evening: the part in Blender must look as if a person were doing it, and a critic tries to find out whether it is made by an AI. So nothing is
    moved by the script any more: it is the hand. `littleman.py` sends Blender's window mouse and keys (`--enable-event-simulate`), and header numbers, axis lines,
    menus and lists are Blender's own. He sets the hat askew and moves it again, turns the arm the wrong way up and turns it once more, looks round the man, copies arm and
    leg along X. The work is shown about 4 to 7 times faster, as people show it; from the last piece to the click it is real time. The man does not move in
    Blender: he stands a moment in its true rendered view, then the kingdom is there and he hops and waves. The page draws only the mouse, which no screenshot
    has. Blind judges (chance that somebody who uses Blender believes in a person): 3% for the scripted version, 65% for the first one made with events,
    82% for the last (60-65% if they pause; 93% of ordinary viewers). What is left: every piece goes a little too far and comes back, and the last orbit ends exactly on the axis.
  - He wears a blue that is no trade's colour (`CREATOR`) and has no name tag: he is no subscriber. The question about rebels against guards gets no answer:
    a guard puts a hand over his mouth and the picture goes black (no spoilers).
  - Critic's first look (2026-12-29, 7.40), corrected the same day: who asked before does not follow behind his back, he stays and waves; the answer has a camera of
    its own (`ANSWER_CAM`), always from the front with him on the right; he gestures with the hand away from who asks; the first man to fly has room for his
    wings; the guard comes from the side; he holds up the list his parser writes. The check `no black frames` of `verify-video.js` fails on purpose here (the black after "Although...").
  - The askers speak with Kokoro's voices (`VOICES` in `src/audio/tts/index.js`), he with the narrator's. Finished takes are used again when the words, the
    seed and the settings are the same (`takes.json` in the work folder).
  - What the answers promise is listed in `to_implement.md`; a question left without an answer of the owner's is left out.
  - Test: `npm run render -- --howto qa [--stills 3.6,3.8,24]`, `tests/qa.test.js`. It comes out like the King's: `node scripts/publish-special.js qa <video> [--at HH:MM]`.
- Owner 2026-12-28 (day 73: "la voce va troppo veloce e in alcune scene non c'è"), the pace of the voice:
  - Found: one long riddle line, late on its shot, had the whole video read at x1.30 (normal: x1.085; the same on 12-15 and 12-26), and the word
    budget had thrown out the line of the day's goal, so its shot was mute.
  - Never faster than x1.17 (`MAX_TEMPO`, `src/audio/tts/index.js`; x1.08 with Pocket TTS, heard the same), and only the stretch that is late (`paces`); a line that would still be
    more than a second late makes the least needed line before it (`spare`) go away. The line of the goal is never thrown out.
  - Every shot has at least 2.2 s (`LEAST`, `timeline.js`); the everyday shot is left out when it would get less than 2.6 s (`CALM`).
  - The riddle: the voice reads only the riddle, then "Scholars: comment exclamation mark answer!" after a breath (" | " in a story line). The riddle
    stands written in place of the captions from the first picture on; each wrong guess gets a red cross on the board.
  - In the shot of a new level the name tag stands low, clear of the new gear, and the crow lands on the guard after the line of the level.
  - The beekeeper's comb hangs by a cord from a wooden arm behind the tub (owner: "il miele galleggiava quando l'apicoltore salutava").
  - A caravan of at most three newcomers is seen from near, with small tags and without passers-by round it. It passes before the shots of those it
    brings (`arrange`, `timeline.js`): the new farmer hoed first and arrived after.
  - The guesses of the riddle lie on the scholars' palms; the mole ducks before the hoe comes down; a host whose act has its own tool (`rests`) stands
    it aside in the left hand, takes the gift from behind him and hands it over (`giving`, `visit.js`).
- Owner 2026-12-24 ("ci sono scene che non vedo da molto tempo negli shorts"), what comes out and how often:
  - Found: in the 30 days before, 41 of the 47 villager shots went to newcomers and granted requests (about 5 requests a day for 2-3
    shots). Trades nobody asks for were not seen for 40 days (baker, carpenter, stonemason, woodcutter) or never (18 trades with
    named villagers, 40 scenes).
  - A turn of the trades (`featured.js` `rota`, `scenes.js` `rotaToday`): two days in three, when there is room for an everyday shot,
    one more villager at work in its place, of the trade out of sight the longest. Newcomers and requests keep their shots.
    In a simulation of the next 34 days: 49 trades and 63 scenes instead of 33 and 44.
  - Stories (`stories.js` `waited`): a story's weight grows with the time since it was last told, up to three times; one never told
    counts as three.
  - Stories that cannot come out: `falconer` until a named villager is a falconer; `crusade` until the Golden Apple is stolen
    (`appletheft`, still a `draft`).
  - `duel` and `challenge` (with the champions) are removed; `lesson` is approved: no longer a `draft`.
  - The tax collector is now the Banker ("mi sembra più adeguato"). Only the label and the words change: the id `taxcollector` stays, as
    the saved villagers carry it. Those who ask for "banker", "bank owner" or "money lender" get it (before, a merchant); "tax
    collector", mayor, reeve and landlord still do.
  - Tests: `tests/sim.test.js` ("a turn of the trades", "a bank owner").

### The longer Short (owner 2026-12-29)
"30 seconds are too few": a daily Short lasts between about one minute and 1:30, as long as its voice needs, and everybody who chose a trade,
arrived or complained that day is in it. Design: `docs/superpowers/specs/2026-12-29-long-shorts-design.md`. It starts on `LONG_FROM` in
`src/sim/long.js` (far in the future until the owner's yes); a day saved with `diff.long` takes the second path everywhere, any other day is made as before, at 30 s. Setting `LONG_FROM` back returns to 30 s.
- **Owner's decisions:** the mix of scenes and one last group ("Misto"); every person of the day is seen; the tavern and the church are not in every video (`interiorToday`: about once a week); everything has an answer (the
  table "Every other case" of the design, each row with its test: `tests/longcases.test.js`); nothing goes to the main branch before it all works; longer events are a project of their own, later.
  Owner 2026-12-30: the events are to be made again from scratch, each at least one minute long, not stretched with extra shots; not now, only when the
  owner says so. To settle with the owner then: how a one-minute event and the people of the day fit under the 90 s limit.
- **Who is shown** (`src/sim/dayPeople.js`): `peopleOfDay` in order (complaints, at most 4 of the scenes; those who chose a trade, in the order they wrote; newcomers; the others), `castDay` gives 8 scenes at most, two of a trade sharing one where
  there is room, and puts the others in the group (24 at most; whoever is left waits for the next day and comes first). Calm days are filled with older villagers up to 10 scenes.
- **The order** (`src/render/scene/longPlan.js`): the event's first part, the day's news, its ending at 18-32 s, the caravan, the people, the group, the scenes of the night, the quiet shot under the coin card, the close. A whole-video event comes first, whole.
- **The group** (`src/render/scene/group.js`): everybody stands with the tool of their trade in one row (two from 7 people) in the market square; the camera goes along, each name can be read for 1.5 s.
- **The lines** (`src/audio/longScript.js`, new wordings at the end of `src/audio/lines.js`): one over every shot, a second one where the shot would be silent for more than 1.5 s, none twice, names never read; how many chose a trade is said over the first who asked;
  about half of those who chose a trade or arrived begin with what they do, not with the wish granted (the critic heard a list, 2026-12-29);
  "Find out tomorrow" is said at the close (`PROMISE`).
- **Nothing seen or heard twice** (owner 2026-12-30, after the trial of day 75 on GitHub: a guard and a mercenary at the straw dummy, "Whack!" both times;
  the jester's two lines the same as on the 29th): the scenes of different trades round the same thing count as one in a video (`THINGS` in
  `scenes.js`: the dummy, the target, the grindstone, the library's shelf, the table of remedies, the sowing). Every scene of a trade has at least
  six lines (`WORK` in `lines.js` and `WORK_MORE` in `workLines.js`, read by `workLines`): the longer Short says two over a shot and goes on from there
  the next time (`state.sceneCount`), so three shots of a scene in a row say nothing twice. A new line must be true at any moment of the scene
  and speak only of what is seen there; no "he" or "she" for a villager. The 30 s video keeps its two lines. Tests: `tests/daypeople.test.js`,
  `tests/longscript.test.js`.
- **The times** (`src/audio/timing.js`): the voice is made first, at its one pace, and sets the length of every shot; 90 s is a hard limit (second lines go, never a person).
  A person's shot, and a group of three at most, ends 1.3 s after its last word (3.5 s at least): nobody stands waiting for the cut. Captions leave at the cut.
- **After an event that fills the video** the day line and a line that leads on ("And what else happened today?") keep the voice from falling silent; whoever rides with the
  Crusaders that day is not shown at home; "some left us today" is said over a wide shot. The night's music lasts to the last shot of the event (`moodEnd`), the glow is lower at dusk (`glowShare`).
- **A time-lapse day** shows nobody: who was promoted or renamed then (`promotedDay`, `renamedDay`) is in the next day's video.
- **The guard:** every shot carries its name (`shotName` in `capture.js`): a page that shows other shots than those the voice was made for stops the video.
- **On GitHub** (`daily.yml`, `src/steps.js`): `plan` (simulate, voice, soundtrack), `frames` on 6 machines, `close` (join, check, save, publish); the state is saved only by `close`. Input `trial`: a test, nothing saved or published; `trial_day` says which day, long or 30 s. The record of the uploads (`state/published.json`) is read from the branch just before the upload and pushed alone right after it (`scripts/ledger.js`), so "Re-run failed jobs" never uploads twice. The public state keeps the order of the day's comments (`writtenOrder`), never the second they were written.
- **Tests:** `node --test tests/long.test.js tests/daypeople.test.js tests/longday.test.js tests/longplan.test.js tests/timing.test.js tests/group.test.js tests/longscript.test.js tests/longcases.test.js tests/longvideo.test.js`.
- **Test renders:** `LONG=1` in the environment makes any test render a long day; `npm run render -- --day <date> --replan` plans a saved day again under these rules, read only, and makes it whole (`output/<date>_en_again.mp4`).

## Open ideas the owner mentioned
- Done 2026-11-25: a less robotic free voice (am_adam's timbre from 2026-11-26, see `src/audio/`).
- Done: comment text picks a job and a name (`src/sim/requests.js`), end credits roll in the wide shot
  (`overlay.js`). Owner does not want royal family or noble titles (prince, princess) as jobs for now. Done: tavern interior with named patrons.
  Ideas not done: narrator jokes for refused requests ("clone me", "landlord").

## Status (2026-10-25)
- Daily upload works (first videos 74VLgbuvzGU, YQjmBQNZlo4, 2mydn7mgvjU; 2026-10-23 is bb3qhk45GRw, 2026-10-24 is
  aUC-A_Qbiyg; all ids in `state/published.json`). Day 9 (2026-10-24): 1880 subscribers, 508 named villagers, ~150 new
  commenters a day.
- More story events the owner may pick: wedding, villager leaving with a bundle on unsubscribe, carnival, May Day, harvest
  festival, a fair, a cooking contest, pilgrims, a visiting ambassador (done: the tournament and the events of 2026-10-25).
- Voice: Kokoro `am_adam` until 2026-11-25, Chatterbox (am_adam's timbre, storyteller, x1.085) from 2026-11-26, the same voice with Pocket TTS from the first longer Short (2026-12-30).
- Owner pinned (or will pin) a comment: "call me <name>" + a job, "watch the end credits".
- Clean-up of 2026-10-25: the old Blender pipeline and Python uploaders (`legacy/`) are gone (in git history), unused exports
  removed, `state/kingdom.json` no longer stores the villagers (derived again on load, like the history snapshots),
  `.gitattributes` keeps text files LF.

- Owner 2026-12-14, four changes:
  - The pie eating contest has two days, like mob football. Day 1 (`pies:announce`): the crier asks for eaters, who comment "!join". Day 2 (`pies:contest`): those who joined sit at the table first, then those who asked in words (`pieDay`). A contest won in a vote goes straight to its contest day.
  - The Golden Apple sits on a pedestal in the throne room once the Crusade brings it home (`appleHome`, `state.goldenApple`; throne.js `throneHall`).
  - The Crusade only runs again after a theft (`appletheft`, stories/theft.js): at night a thief steals the apple, and in the morning the guards find nothing.
  - The honey hunt in the forest (`honeyhunt`, stories/bees.js): smoke, a ladder, the comb, the bees, a jump, and round and round with the swarm
    behind (2026-12-24: told from near the hollow, nobody walks in first).
  - `appletheft` and `honeyhunt` are marked `draft`: the daily run never picks them by chance until the owner approves the renders.
  - Test with `npm run render -- --real --subs 3250 --story appletheft|honeyhunt|pies:announce --stills ...`.
  - Two more stories take the whole video, both `draft` until the owner approves them:
    - A falconer's day (`falconer`, stories/falconer.js, FALCONER_SHOTS):
      - the hood comes off in the hunters' clearing;
      - from behind the falcon as it climbs;
      - "Through the falcon's eyes", over the roofs and round the castle;
      - from behind again, high over the kingdom;
      - the stoop on the lure;
      - back on the glove.
      - Clear skies only.
    - The Founder's lesson (`lesson`, stories/lesson.js, LESSON_SHOTS):
      - a named scholar teaches six named villagers in the lecture room (room.js with `master: false`);
      - a thought bubble shows a little model: the meadow and the Founder's flag, the first hut, the houses, the castle;
      - a sleeper gets the ruler on the desk, a doodler gets it on the knuckles.
    - Both use the event shots in timeline.js (`EVENT_SHOTS`; step 'day' for stories without steps) and the narration's `EVENT_LINES`.
  - Owner 2026-12-14 also asked for Claude's own ideas ("fai anche quelle che hai suggerito tu"). That gave 18 more one-shot stories,
    about 9 s each.
    - Owner 2026-12-28: no hand or forearm goes into the body, no elbow turns over, a weapon is held at its grip and stops on what it hits, and
      everybody the line speaks of stays in the picture to the end of the shot (`tests/howto-arms.test.js`, `tests/helpers/armcheck.js`).
    - They are all `draft` until the owner approves the test renders ("creami i render quando sono pronte tutte le storie e dopo le
      approverò").
    - Test any of them with `npm run render -- --real --subs 3250 --story <id> --stills 3.5,6.5,9.5`.
    - The stories, by place:
      - Throne room (stories/hall.js `hallStage`, stories/hallstories.js):
        - `dream`: the King dreams in a thought bubble, then wakes up. Approved by the owner 2026-12-15.
        - `oath`: the newest named guards swear their oath at night. Approved by the owner 2026-12-15.
      - Forest clearing (stories/forest.js):
        - `armsschool`: the school of arms; three recruits too close hit one another, a wooden sword lands on the knight's helmet, he sends them apart, then push-ups.
      - Second Wall gate (stories/gate.js, the raid's `gateFrame`):
        - `sleepyguard`: a guard asleep on watch gets the sergeant's bucket of water.
        - `siege`: eight men with a ram; inside, the named guards hold the doors with their backs; the ram breaks (told anew 2026-12-24).
      - Dock (stories/sea.js, the regatta's `pierFrame`):
        - `seastorm`: a fisherman out in a storm is guided home by lanterns and the bell.
        - `lastvoyage`: the oldest named fisherman's last trip; his oars go to the newest.
  - Owner 2026-12-14, after the first approval renders:
    - The falconer's day is approved: no longer `draft`.
    - The pig's trial is removed.
    - The apple theft changes:
      - At night the hall is dark; only a black glove takes the apple and its glow goes out, so the thief is never seen.
      - Then four guards search the hall: a lantern under the throne, a spear at the banners, under the carpet, in a chest.
      - Nothing is found; the King hangs his head (11 s).
    - The lesson's slate drops the master's astronomy diagram. Now it is the story in chalk: the Founder with his flag, the
      first hut, the castle (room.js with `master: false`).
    - The pie contest's `!join` sign-up is approved.
  - Owner 2026-12-15, after the second batch of approval renders:
    - `dream` and `oath` are approved: no longer `draft`.
    - Removed: `banquet` (not liked), `deserter` ("un subscriber non può mai essere un cattivo nel regno": no story makes a
      villager of the kingdom a villain, named or not), the knight errant's `bridge`, the plague doctor (`plague`).
    - After the critic's look at the first renders (2026-12-24, 4.15 to 5.40 of 10) `siege`, `sleepyguard`, `seastorm`, `lastvoyage`, `honeyhunt` and `armsschool` were
      staged anew: the strongest moment is on screen from the first second, the camera is near, the hands hold what they use, the end is seen.
    - `armsschool`: always a knight giving the orders, a named knight if there is one, else nobody's knight in plate as
      master-at-arms. Before the push-ups he points the recruits apart ("Spread out!"): two rows of two, each lying along
      the row, so nobody lies inside his neighbour.
    - Later the same day: `granaryfire`, `famine`, `funeral` and the `barber` story are removed too (stories/square.js and
      stories/barber.js are gone; the Barber trade stays). On the funeral: "il corpo
      non deve mai avere il nome di un subscriber": no scene may show a dead body with a subscriber's name on it or over it.
