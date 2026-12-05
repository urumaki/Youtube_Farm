# The Crusade over three days (owner 2026-12-05)

## Intent
The owner: the Crusade must be more elaborate, with dramatic moments, over three shorts: day 1 the call ("!join",
as today), day 2 the action ending on a twist (a cliffhanger), day 3 the end of the twist and the return to town.
Story days keep viewers (memory: story retention); a cliffhanger brings them back the next day (ambush, treasure).

## Rules kept
Medieval, no magic. Nobody gets hurt: the bandits are knocked out cold and are saved from the collapse, the Crusader
who falls through the bridge is caught. Named villagers are heroes. Names on screen, never read aloud. No rain or snow.

## Approaches
1. Two whole-video days after the call, like the ambush (chosen): `quest` becomes a cliffhanger running to 30 s, a new
   step `home` the very next day ends with the usual wide shot, goal and call to action. Reuses the takeover,
   cliffhanger and urgent-step machinery the ambush and the treasure already have.
2. Keep one quest day and only make it denser: not what the owner asked (three shorts).
3. A vote between the days on how to escape: more work, the owner did not ask for it.

## Simulation (`src/sim/stories.js`)
- `crusade.steps = ['announce', 'quest', 'home']`, `takeover: ['quest', 'home']`, `urgent: true` (each step the very
  next day, before calendar events), `needs` also: no calendar event and no time-lapse in the next two days.
- `home` keeps the quest's cast: the Knight and the same Crusaders while they are still guards/knights, a new crowd.
  `pickStory` hands today's story on as the next step's data for a story with `carry: true` (the quest's cast, not the
  call's).

## Day 2, `quest` (to 30 s, "To be continued...")
| shot | s | what |
|---|---|---|
| march | 0-3.5 | the ride out from below (as today) |
| bridge | 3.5-8.5 | an old rope bridge over a gorge; a plank snaps, a Crusader drops, the Knight catches his wrist and pulls him up |
| mausoleum | 8.5-12 | dark clouds, a lightning flash and thunder, the crows fly off, the Knight pushes the door |
| trap | 12-15.5 | inside, the door slams behind them, dark; torches flare one by one, bandits all round ("It's a trap!") |
| fight | 15.5-21 | the fight; the chief knocks the Knight's sword away, his club up, a Crusader's shield blocks it; bandits down out cold |
| relic | 21-25 | the Knight lifts the Golden Apple; a rumble, dust from the ceiling |
| trapped | 25-30 | a slab crashes over the stairs out, the columns crack, the Crusaders back to back; "To be continued..." |

## Day 3, `home` (to 23.5 scaled to 25 s, then the wide shot)
| shot | s | what |
|---|---|---|
| shaking | 0-3.5 | the crypt shaking, dust; they push the slab, it does not move ("Trapped!") |
| draught | 3.5-7.5 | a torch flame bends: a draught behind the tomb; together they shove the tomb aside, a tunnel |
| wake | 7.5-11 | they shake the bandits awake and pull them along ("Nobody stays behind") |
| collapse | 11-15.5 | outside on the hillside: Crusaders dive out of the tunnel, the dazed bandits tumble after, the mausoleum falls in a cloud of dust; the Knight last, the apple held up |
| bandits | 15.5-19 | the bandits bow, sheepish, and run into the trees; the Crusaders raise their swords |
| return | 19-23.5 | home through the gate, the town cheering (as today) |

## Sound, narration, titles
Narration lines at fixed times per shot (day 2 no goal: "Will they get out? Find out tomorrow."). Sounds from the
existing generators: thunder, creak, thud, stone, chatter, clang hits, cheer, fanfare. The raid drums (`mix.js`) on
both days. Titles: day 2 "Trapped in the mausoleum" style, day 3 "The Crusaders brought the Golden Apple home".

## Left to the builder
Exact camera moves, set dressing, the banners' wording, sound gains.
