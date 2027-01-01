import { WORK_MORE } from './workLines.js';
// Owner 2026-11-25 (docs/superpowers/specs/2026-11-25-narration-rotation-design.md): the narration's lines from 2026-11-26,
// all written by hand (no names, nothing from a comment, medieval, nothing magic, nobody hurt).
// WORK: what a villager on screen is doing ('job:variant' when the scene differs, else the job); short enough for a shot.
// PAYOFF: how the day's story ended, said over the wide shot at the end of the video.

// more wordings for the lines that come back every day; in turn by day (rotation.js `turn`), after those in `L`
export const MORE = {
  open: [(d) => `It's day ${d.day} in Subscriber Kingdom.`, (d) => `Day ${d.day}, and the kingdom is awake.`],
  comment: ['Comment, and a villager gets your name.', 'Want a villager named after you? Comment!', 'Your name could be next. Leave a comment.', 'Comment below to join the kingdom.'],
  cta: ['Subscribe, and a house waits for you.', 'Subscribe to live in the kingdom.', 'Subscribe, and walk in tomorrow.'],
  goal: [(n, g) => `${n} villagers more, and ${g}.`, (n, g) => `${n} to go, then ${g}.`],
  // owner 2026-12-24: what goes on in the tavern and in the church changes every time (sim/scenes.js indoorAct)
  // (in this order: how it begins, how it goes on; then ACT_END)
  act: {
    wrestle: ['Arm wrestling at the tavern! Who is stronger?', 'Two arms, one barrel, and a crowd that shouts!'],
    keg: ['A new keg at the tavern. Careful with the tap!', 'Three blows of the mallet, and everyone gets wet!'],
    dance: ['Tonight, the whole tavern dances!', 'Arm in arm, faster and faster!'],
    tale: ['The fish was this big. No, this big!', 'Every time they tell it, the fish grows.'],
    snore: ['Someone snores in the front pew. Not for long!', 'The priest has a cure for sleepy villagers.'],
    candles: ['One candle lights the whole church.', 'From hand to hand, the light reaches everyone.'],
    dove: ['A dove in the church. Hold on to your hats!', 'It wants the priest’s hat, of course.'],
    choir: ['The choir has practised all week.', 'Every voice in tune. So far!'],
  },
  tavern: ['Over at the tavern, every stool is taken!', 'The tavern roars with songs tonight!'],
  church: {
    chapel: ['A quiet prayer in the little chapel.', 'Candles flicker in the chapel.'],
    cathedral: ['Bells and hymns fill the cathedral.', 'The cathedral glows with candles.'],
  },
  weather: {
    clear: ['Not a cloud over the kingdom.', 'A bright day over the walls.', 'Sunshine on every roof.'],
    cloudy: ['Clouds roll in over the hills.', 'A grey sky hangs over the town.', 'The sun hides behind the clouds.'],
    fog: ['Fog swallows the towers.', 'Mist creeps through the streets.', 'The fog is thick as porridge.'],
    rain: ['Rain patters on the square.', 'Puddles fill the market square.', 'Wet boots all over town.'],
    snow: ['And still the snow falls.', 'The streets turn white.', 'Snowflakes drift over the towers.'],
  },
};

// the second line over a villager at work, where something happens halfway through the shot (wallwatch.js: a crow lands on the helmet)
const CROW = ['A crow on the helmet!', 'Shoo! Not on the helmet!'];
export const WORK_THEN = { 'guard:walls': CROW, 'knight:walls': CROW, 'cavalier:walls': CROW, 'warrior:walls': CROW };

// owner 2026-12-26 ("la voce non descrive la scena e rimane bloccata ad altre scene"): how the act ends, said when it happens: [the
// moment in the shot (0 to 1), its lines]. The moments are those of indooracts.js (SLAM, SLIP, CUT...)
export const ACT_END = {
  wrestle: [0.6, ['Almost lost... almost!', 'Bang! Down goes the loser!']],
  keg: [0.62, ['Plugged! Well, almost.', 'Hold it... hold it... oh no!']],
  dance: [0.6, ['One slips, and down they all go!', 'And there goes the whole row!']],
  tale: [0.68, ['And then a friend brings the real fish.', 'And here is the real one!']],
  snore: [0.6, ['Good morning! Back to the sermon.', 'Awake now? Good.']],
  candles: [0.66, ['Bless you! Light them again.', 'One sneeze, and out they go!']],
  dove: [0.76, ['Two villagers, one dove, no luck.', 'Missed! The dove wins.']],
  choir: [0.44, ['Everyone is quiet. Except one.', 'The choir stops. Well, almost all of it.']],
};

// the caravan's shot on a day the number of newcomers is not said (only what the shot shows: an ox, a wagon, its load, people on foot;
// day 72 spoke of a dog that is not there)
export const CARAVAN_QUIET = [
  'An ox, a wagon, and a whole life packed in it.',
  'Rolls of cloth, sacks and a chest: a new life in town.',
  'There are new boots on the road today. Say hello!',
  'Fresh from the road, and already home. Welcome!',
  'The ox is tired, but the long road is over.',
  'Here they come, everything they own piled on a cart.',
  'Dusty boots and big dreams roll into town today.',
  'The road brings us new neighbours today. Make room!',
]

// over a caravan of a few newcomers that passes in 2 s in the middle of the video (owner 2026-12-22, timeline.js `arrange`)
export const CARAVAN_SHORT = ['Someone new in town!', 'Fresh from the road!', 'Make room, everyone!', 'A new home awaits!', 'Somebody just moved in!', 'Another cart, another friend!'];

// over the shot of a villager who got the job they asked for today
const a = (j) => `${/^[aeiou]/i.test(j) ? 'an' : 'a'} ${j}`; // ("an explorer")
export const WISH = [
  (j) => `This one asked to be ${a(j)}. Done!`,
  (j) => `Wanted to be ${a(j)}? Wish granted!`,
  (j) => `${a(j).replace(/^a/, 'A')}, as requested!`,
];

export const WORK = {
  peasant: ['A peasant turns the soil.', 'A peasant digs a hole in the garden.'],
  'peasant:spade': ['Spade in, soil up, again and again.', 'A peasant digs a hole in the garden.'],
  'peasant:sow': ['Seeds fly, and the hen is pleased.', 'The peasant sows the furrows.'],
  'peasant:laundry': ['Laundry day: scrub and hang.', 'Wet linen flaps on the line.'],
  farmer: ['The farmer works the field.', 'Out in the field since dawn.'],
  'farmer:hoe': ['One small mole, one angry farmer.', 'The mole is faster than the hoe.'],
  'farmer:sow': ['The farmer sows the next harvest.', 'Seeds fly from the farmer’s hand.'],
  'farmer:scythe': ['Swish! The scythe cuts the wheat.', 'Harvest time: the scythe sings.'],
  'farmer:fields': ['The farmer hoes beside the woods.', 'Hoe up, hoe down, all morning.'],
  'farmer:wheat': ['Two farmers hoe the young crop.', 'The wheat is still young.'],
  woodcutter: ['Chop! One log becomes two.', 'Firewood for the whole street.'],
  'woodcutter:chop': ['Chop! One log becomes two.', 'Firewood for the whole street.'],
  'woodcutter:fell': ['Two more blows, and... timber!', 'Timber! Mind your heads!'],
  'woodcutter:cart': ['Logs go onto the cart.', 'A cart of firewood for winter.'],
  fisherman: ['The fisherman waits for a bite.', 'Fish for supper, maybe.'],
  'fisherman:rod': ['A bite! And a very big fish.', 'The fish is as big as him.'],
  'fisherman:net': ['The net comes up full of fish.', 'Haul the net!'],
  'fisherman:boat': ['A catch from the little boat.', 'Waiting for a bite on the water.'],
  blacksmith: ['The blacksmith hammers hot iron.', 'Clang! The anvil rings.'],
  'blacksmith:anvil': ['Clang! The blacksmith shapes the iron.', 'Sparks fly from the anvil.'],
  'blacksmith:quench': ['Hiss! Hot iron meets the water.', 'The blacksmith quenches the steel.'],
  'blacksmith:bellows': ['The bellows wake the fire.', 'Pump, pump: the forge glows.'],
  baker: ['The baker fills the oven.', 'Fresh bread, straight from the fire.'],
  'baker:oven': ['Loaves slide into the hot oven.', 'The bakehouse smells of bread.'],
  'baker:knead': ['Up goes the dough. Down it comes.', 'The baker wears the dough today.'],
  guard: ['A guard keeps watch.', 'The guard stands firm at the post.'],
  'guard:shoot': ['Practice with the bow. Straight in!', 'Draw, hold... and in the target!'], // (day 71: "A guard keeps watch" over an archer)
  'guard:walls': ['A guard walks the walls.', 'Eyes open, up on the wall.'],
  'guard:sparring': ['Two guards cross swords in practice.', 'Practice makes a better guard.'],
  'guard:dummy': ['Whack! The straw dummy loses again.', 'Sword drill on the straw dummy.'],
  'guard:night': ['A lantern, a spear, a long night.', 'The night watch begins.'],
  'guard:wallnight': ['A guard keeps watch by the fire.', 'Up on the wall, a guard keeps watch.'],
  'guard:change': ['Changing of the guard!', 'A new guard takes the watch.'],
  'guard:wall2': ['A crow visits the guard.', 'The Second Wall has its watchman.'],
  'guard:wall2night': ['Firelight on the Second Wall.', 'Night watch on the new wall.'],
  'guard:wall2change': ['Changing of the guard on the new wall.', 'Fresh guards for the Second Wall.'],
  'guard:dungeon': ['A guard checks the cells below.', 'Torchlight in the dungeon.'],
  stonemason: ['Knock, knock. Who is in the stone?', 'Every block hides something. A hen!'],
  'stonemason:block': ['Knock, knock. Who is in the stone?', 'Every block hides something. A hen!'],
  'stonemason:stack': ['Stone on stone, the pile grows.', 'Blocks stacked for the next wall.'],
  merchant: ['The merchant counts the coins.', 'Goods for sale, good prices!'],
  'merchant:stall': ['Catch! One more from the merchant.', 'Fresh goods, thrown over the counter!'],
  'merchant:cart': ['One more sack. It will hold.', 'How many sacks fit on a cart?'],
  innkeeper: ['The innkeeper pours another round.', 'Ale for everyone!'],
  'innkeeper:inside': ['The innkeeper fills a tankard.', 'Behind the bar, pouring ale.'],
  'innkeeper:tavern': ["One mug poured, one mug gone.", "The innkeeper pours, the guest drinks."],
  'innkeeper:barrel': ['One mug too many.', 'Nobody breathe near the mugs.'],
  'innkeeper:delivery': ['The barrels have their own plans!', 'Jump! Runaway barrels!'],
  priest: ['The priest blesses the faithful.', 'A blessing for everyone.'],
  'priest:bless': ['The priest sprinkles holy water.', 'A blessing for the neighbours.'],
  'priest:preach': ['One listener is fast asleep. Was.', 'The priest wakes up a sleeper.'],
  'priest:shrine': ['Candles at the little shrine.', 'The priest tends the shrine.'],
  miller: ['The miller grinds the grain.', 'Flour for the whole town.'],
  'miller:sacks': ['Flour sacks, piled by the mill.', 'The miller hauls another sack.'],
  'miller:quern': ['Round and round goes the quern.', 'Grain in, flour out.'],
  carpenter: ['One nail, two nails... ouch!', 'Mind the thumb, carpenter!'],
  'carpenter:bench': ['One nail, two nails... ouch!', 'Mind the thumb, carpenter!'],
  'carpenter:saw': ['Back and forth goes the saw.', 'The carpenter cuts a plank.'],
  'carpenter:cart': ['The carpenter pulls his cart along.', 'A cart full of fresh planks.'],
  reeve: ['The reeve checks the accounts.', 'Every coin in its place.'],
  sailor: ['The sailor coils the ropes.', 'Ready to sail at dawn.'],
  'sailor:coil': ['A sailor coils the rope neatly.', 'Ropes ready for the next voyage.'],
  'sailor:haul': ['Heave! Up goes the cargo.', 'Heave! The sailor hauls the line.'],
  knight: ['A knight trains with the sword.', 'The knight keeps the blade sharp.'],
  'knight:sparring': ['The knight spars with a guard.', 'Swords clash in the yard.'],
  'knight:dummy': ['The knight strikes the dummy.', 'Whack! Perfect form.'],
  'knight:walls': ['A knight stands watch on the walls.', 'Plate armour, up on the walls.'],
  cavalier: ['The cavalier trains in the yard.', 'A cavalier never stops training.'],
  'cavalier:walls': ['The cavalier keeps watch on the wall.', 'A cavalier, up on the walls.'],
  bishop: ['The bishop blesses the town.', 'A blessing from the bishop.'],
  'bishop:bless': ['A splash of holy water.', 'The bishop blesses his flock.'],
  'bishop:preach': ['One listener is fast asleep. Was.', 'The bishop wakes a sleepy listener.'],
  'bishop:shrine': ['The bishop lights the shrine candles.', 'Candles at the bishop’s shrine.'],
  scholar: ['The scholar reads by the window.', 'Books, ink and big ideas.'],
  'scholar:desk': ['The scholar writes at his desk.', 'Quill scratching all day.'],
  'scholar:lecture': ['The scholar teaches a student.', 'A lesson at the university.'],
  mayor: ['The mayor signs the papers.', 'Busy day at the town hall.'],
  weaver: ['The weaver weaves new cloth.', 'Thread by thread, cloth grows.'],
  physician: ['The physician mixes a remedy.', 'Herbs and remedies for all.'],
  'physician:booth': ['The patient would rather not.', 'A remedy at the physician’s stall.'],
  'physician:herbs': ['The goat eats the physician’s herbs.', 'Fresh herbs. The goat agrees.'],
  'physician:remedies': ['A bandaged patient waits for medicine.', 'The physician mixes a remedy.'],
  apothecary: ["Drink up, and do not ask what is in it.", "The patient saw what went in."],
  'apothecary:shop': ['A green remedy for a sore foot.', 'The apothecary mixes a remedy.'],
  bard: ['The bard plays a merry tune.', 'A song for the whole street.'],
  'bard:square': ['One tune, and the square dances.', 'The bard plays, the neighbours dance.'],
  'bard:inn': ['The dog sings louder than the bard.', 'A song for two. One is a dog.'],
  taxcollector: ['The banker counts the coins.', 'Every coin is counted twice.'],
  'taxcollector:counting': ['One coin too many on that tower.', 'The coin tower was so tall.'],
  'taxcollector:rounds': ['A purse opens. Out flies a moth.', 'The purse holds only a moth.'],
  tailor: ['The tailor stitches bright red cloth.', 'Needle, thread and patience.'],
  potter: ['The potter shapes the wet clay.', 'Clay spins on the wheel.'],
  cobbler: ['The cobbler mends a boot.', 'Tap, tap: new soles.'],
  cooper: ['A new barrel, tight and round.', 'The cooper hoops a barrel.'],
  beekeeper: ['The beekeeper tends the hives.', 'Smoke keeps the bees calm.'],
  'beekeeper:smoke': ['A puff of smoke, and the bees nap.', 'Smoke first, then the honey.'],
  'beekeeper:honey': ['A fresh comb, heavy with honey.', 'The honey runs, thick and golden.'],
  'beekeeper:swarm': ['The jester only wanted some honey.', 'That is one way to wear a beehive!'],
  bellfounder: ['He taps the shiny new bell.', 'Does the new bell sing?'],
  clockmaker: ['The clockmaker fits the great gears.', 'Tick, tock, almost done.'],
  chronicler: ['The chronicler writes it all down.', 'Today goes in the chronicle.'],
  admiral: ['The admiral studies the sea.', 'The admiral checks the ropes.'],
  crier: ['The crier reads out the news.', 'Hear ye! The news of the day.'],
  'crier:stand': ['The crier rings his bell.', 'Fresh news on the board.'],
  'crier:proclaim': ['The news today is rather long.', 'Hear ye! And it goes on...'],
  executioner: ['The executioner chops cabbages.', 'Thunk! Another cabbage.'],
  'executioner:chop': ['Thunk! The cabbage loses.', 'Soup tonight: chop, chop.'],
  'executioner:grind': ['The executioner sharpens the axe.', 'Sparks on the grindstone.'],
  fletcher: ['Never sneeze next to loose feathers.', 'One sneeze, and feathers everywhere.'],
  'fletcher:fletch': ['Never sneeze next to loose feathers.', 'One sneeze, and feathers everywhere.'],
  'fletcher:shoot': ['Thwack! Right in the target.', 'The fletcher tests an arrow.'],
  weirdo: ["The weirdo dances, the hen comes too.", "Nobody knows why. Nobody asks."],
  beggar: ['The beggar waits for a coin.', 'A coin, kind neighbours?'],
  'beggar:wall': ['The beggar rests against the wall.', 'Another sip for the beggar.'],
  'beggar:collapsed': ['Snoring, with a hen on top.', 'The beggar is fast asleep.'],
  'beggar:hat': ['A coin at last... oh, the hat!', 'This hat has a hole in it.'],
  jester: ['The jester juggles for the crowd.', 'Three balls, one jester.'],
  'jester:square': ['The jester juggles in the square.', 'Juggling for laughs.'],
  'jester:kids': ['Three clubs, and three little fans.', 'The jester juggles for the kids.'],
  warrior: ['A warrior trains in the yard.', 'Sword up, shield up.'],
  'warrior:walls': ['A warrior walks the wall.', 'A warrior keeps watch up there.'],
  'warrior:dummy': ['Whack! Straw flies off the dummy.', 'Sword up, and down it comes.'],
  toolsmith: ['The toolsmith hammers red-hot iron.', 'Tools for every trade.'],
  'toolsmith:bellows': ['The toolsmith pumps the forge bellows.', 'Pump, pump: the forge glows.'],
  'toolsmith:quench': ['Hiss! Hot iron meets the water.', 'Tools for every trade.'],
  brewer: ['The brewer stirs the mash.', 'Tomorrow’s ale is brewing.'],
  'brewer:inside': ['The brewer pours a fresh ale.', 'Behind the bar, a mug fills.'],
  'brewer:tavern': ["The brewer pours, the guest drinks.", "One mug poured, one mug gone."],
  'brewer:barrel': ["Straight from the barrel, straight down.", "The brewer pours, the guest drinks."],
  'brewer:stir': ['Stir the vat, round and round.', 'The brewer stirs the mash.'],
  'brewer:delivery': ['The barrels have their own plans!', 'Jump! Runaway barrels!'],
  apprentice: ['An apprentice watches and learns.', 'Learning the trade, step by step.'],
  ratcatcher: ["Cheese in the trap, a rat inside.", "Squeak! One more."],
  chimneysweep: ['A hat full of soot.', 'One puff, and soot all over his hat.'],
  falconer: ['The falcon lands on the falconer’s glove.', 'The falconer calls the bird.'],
  'falconer:meadow': ['The falconer flies his falcon.', 'The falconer calls the bird.'],
  cook: ['The cook stirs the big pot.', 'Stew for everyone!'],
  'cook:stall': ['Careful, that soup is hot!', 'One sip, and steam from the ears!'],
  'cook:cauldron': ['A big pot over the fire.', 'Stir and stir. Supper soon.'],
  hunter: ['The hunter takes aim.', 'Hold still... and loose!'],
  'hunter:boar': ['One arrow, and the boar is down.', 'Roast boar for supper tonight.'],
  'hunter:stag': ['The stag looks up. Too late.', 'The whole street eats stag tonight.'],
  butcher: ['Chop! The dog catches a sausage.', 'This dog never pays.'],
  'butcher:stall': ['Chop! The dog catches a sausage.', 'This dog never pays.'],
  engineer: ["The engineer tests a little trebuchet.", "A little trebuchet flings a turnip."],
  'engineer:site': ['The engineer checks the plans.', 'Measure twice, build once.'],
  'engineer:trebuchet': ["A little trebuchet flings a turnip.", "The engineer tests a little trebuchet."],
  shepherd: ["The shepherd pushes. The sheep will not go.", "One sheep has other plans."],
  'shepherd:pen': ['The straw lands on a sheep.', 'Fresh straw for hungry sheep.'],
  'shepherd:pasture': ["The shepherd pushes. The sheep will not go.", "One sheep has other plans."],
  tanner: ['The tanner scrapes a hide.', 'Scrape, scrape: soon it is leather.'],
  teacher: ["The teacher draws a hen on the slate.", "Lessons for the village children."],
  philosopher: ['The philosopher asks a skull for advice.', 'Big questions, no answers yet.'],
  barber: ['Less beard with every snip.', 'That is a lot of beard.'],
  astronomer: ['The astronomer reads the stars.', 'Round go the golden rings.'],
  stablehand: ['The stablehand mucks out the stable.', 'Fresh straw for the horses.'],
  'stablehand:stable': ["Brush, brush: a horse likes to shine.", "The stablehand brushes a horse."],
  'stablehand:lunge': ['The horse takes the stablehand’s hat.', 'That hat belongs to the horse now.'],
  adviser: ['No. No. This plan gets the seal.', 'Bad plans fly. A good one stays.'],
  miner: ['The miner swings the pick.', 'Down in the mine, digging.'],
  'miner:face': ['The pick bites the rock face.', 'Chips of stone fly off.'],
  'miner:windlass': ['Up comes the ore bucket.', 'The windlass creaks.'],
  'miner:gallery': ['Deep underground, a miner digs.', 'Lamplight in the gallery.'],
  'miner:adit': ['Two miners tip a cart of stone.', 'Stones tumble from the mine cart.'],
  librarian: ['The librarian sorts the books.', 'Shh! The library is open.'],
  'librarian:library': ["One book in, one book out!", "The librarian has too many books."],
  prisoner: ['Supper in the cell... and a rat takes it!', 'A rat runs off with the bread!'],
  messenger: ['The messenger brings a letter.', 'A letter for this door!'],
  mercenary: ["The mercenary guards the merchant's cart.", "A bandit hides in the bush."],
  'mercenary:escort': ['The mercenary guards the merchant\'s cart.', 'A bandit hides in the bush.'],
  'mercenary:grind': ['The mercenary sharpens his sword.', 'Sparks fly from the grindstone.'],
  'mercenary:dummy': ['The mercenary drills on the straw dummy.', 'Whack! Paid to be ready.'],
  explorer: ['The explorer draws the road ahead.', 'Every mile goes on the chart.'],
  'explorer:chart': ['The explorer draws the chart.', 'A new line for the map.'],
  'explorer:mule': ["No carrot, no journey, says the mule.", "The mule wants its carrot first."],
  'explorer:lookout': ['The explorer marks the map.', 'A red cross on the map.'],
  sweeper: ['All swept. Then came the dog.', 'The dog loves a leaf pile.'],
  'sweeper:square': ['The sweeper sweeps the square.', 'A clean square, at last.'],
  diplomat: ['The diplomat signs the treaty.', 'A deal with the next kingdom.'],
  'diplomat:treaty': ['The signature, then a handshake.', 'A deal with the next kingdom.'],
  physicist: ['The ball rolls, rings, and splashes.', 'Down the ramp, into the water.'],
  judge: ['The judge reads the law.', 'Order, order!'],
  'judge:hearing': ['The list of complaints has no end.', 'That is a long list, judge.'],
  'judge:verdict': ['The judge brings down the gavel.', 'Bang! There goes the gavel head.'],
  'judge:study': ['The judge seals paper after paper.', 'Stamp, stamp! The judge at work.'],
  'judge:library': ['A law book from the shelf.', 'The judge looks up the law.'],
  bailiff: ["The bailiff trains two recruits.", "Watch the mace, recruits!"],
  'bailiff:doorway': ['The bailiff guards the court door.', 'The bailiff checks their papers.'],
  'bailiff:drill': ['The bailiff trains two recruits.', 'Watch the mace, recruits!'],
};

/** All the lines of a scene, those of the longer Short too (workLines.js). `merged`: the trade this one was merged into. */
export const workLines = (job, variant, merged = null) => {
  const of = (t, j) => t[`${j}:${variant}`] || t[j], own = of(WORK, job) || (merged && of(WORK, merged));
  return own && [...new Set([...own, ...(of(WORK_MORE, job) || (merged && of(WORK_MORE, merged)) || [])])];
};

export const PAYOFF = {
  quarrel: ['And the quarrel? Still going.', 'Nobody won the quarrel. Again.'],
  merchants: ['And the merchants? They sold out by noon.', 'Open your purses, the wagons are here!'],
  bandits: ['And the bandits? Still running.', 'The bandits won’t be back soon.'],
  halloween: ['And the costumes? Best in the land.', 'Sleep well. If you can.'],
  fire: ['And the house? Saved, a little smoky.', 'Not a single bucket left dry.'],
  rebuild: ['And the house? Better than before.', 'Stronger than before!'],
  wolves: ['And the wolves? Back in the forest.', 'No wolf will try that again.'],
  storm: ['And the storm? Gone by supper.', 'Tomorrow, everything dries.'],
  royal: ['And the King? Waving all the way.', 'Best clothes on, everyone!'],
  pig: ['And the pig? Asleep in the farmer’s kitchen.', 'The pig won. The farmer needs a nap.'],
  flood: ['And the sandbags? Still holding.', 'Tomorrow, the water goes down. Hopefully.'],
  newyear: ['And the bonfire? Burning till dawn.', 'A whole new year ahead!'],
  archery: ['And the rosette? Pinned on proudly.', 'Tomorrow, the final arrow.'],
  merchants_camp: ['And the dancing? It went on till dawn.', 'Sore feet in the morning.'],
  merchants_leave: ['Come back soon, merchants!', 'Empty wagons, full purses.'],
  royal_feast: ['And the feast? Not a crumb left.', 'The cooks can finally sit down.'],
  royal_leave: ['The King will be back. Kings always are.', 'The town can breathe again.'],
  archery_final: ['And the winner? Already practising again.', 'Not one arrow wasted.'],
  tourney: ['Only four guards left. Who goes on?', 'Tomorrow, the semi-finals!'],
  tourney_semis: ['Two guards left. The final is next!', 'Two left. One final.'],
  tourney_final: ['A new Captain of the Guard!', 'Salute the new Captain!'],
  flood_recede: ['And the river? Back where it belongs.', 'Dry feet again, at last.'],
  trial: ['The comments decide. Go and like!', 'Like the one you believe!'],
  trial_verdict: ['Justice is served. Case closed!', 'The court has spoken. Next case!'],
  quarrel_peace_court: ['Case closed. Nobody asks again.', 'The Judge has the last word.'],
  quarrel_peace: ['Friends again. Until next time.', 'Peace, for now.'],
  martinmas: ['And the wine? All gone by dusk.', 'Not a drop left in the barrel.'],
  christmas: ['Merry Christmas from the kingdom!', 'A warm fire and a merry Christmas!'],
  proclaim: ['A bigger town, and more to build!', 'A new name, and plenty to build!'],
  bigfish: ['And the giant fish? Dinner tomorrow.', 'Tomorrow, everyone eats fish.'],
  bigfish_roast: ['And the fish? Bones, and happy faces.', 'Not one fish bone left over.'],
  chicken: ['And the hen? Laid an egg on the bar.', 'The hen won. The tavern lost.'],
  windmill: ['And the windmill? Still in one piece.', 'The miller needs to lie down.'],
  tugofwar: ['And the losers? Covered in mud.', 'Somebody needs a bath.'],
  haycart: ['And the hay? On everyone’s head.', 'Next time, a smaller cart.'],
  snowballs: ['Nobody won. Everybody’s wet.', 'Cold hands, warm ale.'],
  'rebel@1': ['And the donkey? It enjoyed the ride.', 'The donkey kept its dignity. Just.'], // owner 2026-12-21
  'rebel@2': ['And the pots? More of them tomorrow.', 'The cleanest pots in the kingdom.'],
  rebel: ['The rebel learned a lesson. Maybe.', 'And the tomatoes? All used up.'],
  race: ['Guards, comment to race!', 'Chariots ready. Who drives?'],
  race_results: ['A new Cavalier rides tonight!', 'The crowd has a new hero!'],
  joust: ['Guards, comment to ride!', 'The lances are ready. Are you?'],
  joust_results: ['Arise, the new Knight!', 'The kingdom has a new Knight!'],
  football: ['Tomorrow: Reds against Blues!', 'Reds or Blues? Tomorrow we know.'],
  guild: ['Tomorrow, the King picks a master.', 'Tomorrow, one medal for one master.'],
  noble: ['A Noble, and a manor to match!', 'Bow to the new Noble!'],
  noble_manor: ['Bow when you pass the manor.', 'A fine house for a fine name.'],
  pardon: ['And the informant? Still running.', 'And the liar? Far away by now.'],
  pardon_gold: ['Spend it well, and trust no informant!', 'All is forgiven, and paid for!'],
  explore: ['And beyond? Nobody knows yet.', 'And past those hills? Who knows.'],
  island: ['Five neighbours. Who will we meet first?', 'So much land, and so little of it seen.'], // owner 2026-12-22
  explore_map: ['The map grows with every mile.', 'Every mile fills in the map.'],
  passing: ['Three days, then they are gone.', 'Trade while the wagons are here.'],
  traders: ['Strike your bargain before they leave.', 'They came far. Do not let them wait.'],
  banditcamp: ['Four days. Every comment counts.', 'Fight with us. Four days!'],
  banditcamp_raid: ['The road is quiet again.', 'Nobody camps by our road.'],
  riddle: ['Scholars, the King is waiting.', 'Think hard. The King is patient.'],
  riddle_answer: ['The King will have another riddle soon.', 'Scholars, rest your heads.'],
  vote: ['Vote now. Tomorrow, we count!', 'A or B? You decide.'],
  vote_result: ['The people have spoken!', 'Your votes built this.'],
  crusade: ['Tomorrow, the Crusaders ride!', 'Saddle up. We ride tomorrow!'],
  decree: ['Want a title? Win it in the lists.'],
  treasury: ['Every coin counts. Comment tomorrow too!'],
  ship: ['And the cargo? Tomorrow, we unload.', 'Tomorrow, crates and more crates.'],
  ship_unload: ['Every crate ashore, and none dropped!', 'The harbor is full to the roof!'],
  ship_leave: ['Fair winds, and come back soon!', 'Another sail on the horizon.'],
  bell: ['Now we wait for the bronze to cool.', 'Bronze needs patience.'],
  bell_cool: ['And the bell? Perfect, first try.', 'Hear that? Perfect.'],
  bell_raise: ['Listen: the new bell rings out!', 'Everyone will hear it now!'],
  fogboat: ['And the fisherman? Home and dry.', 'Home, by the light of a fire.'],
  census: ['And the clerk? Still counting.', 'Everybody counted. Probably.'],
  payday: ['Comment tomorrow, and your pile grows.', 'Ten gold a video. It adds up!', 'Next time, that pile could be yours.'], // owner 2026-12-22
  news: ['More news soon, from every corner of the kingdom.', 'And the news? Spreading round the tavern already.'],
  brawl: ['And the innkeeper? Still furious.', 'The table? Good as new. Almost.'],
  appletheft: ['Who took it? Nobody knows.', 'The thief is still out there.'],
  honeyhunt: ['Sweet honey. Swollen face.', 'Worth every sting. Almost.'],
  falconer: ['Tomorrow, she flies again.', 'The sky belongs to her.'],
  lesson: ['Class dismissed!', 'And now you know.'],
  seastorm: ['Every boat came home.', 'All home, and soaked.'], lastvoyage: ['Fair winds, old friend.', 'The river will miss him.'], // owner 2026-12-14
  sleepyguard: ['He will not sleep tonight.', 'Wide awake now!'], siege: ['The gate still stands.', 'They will think twice next time.'], // owner 2026-12-14
  armsschool: ['Tomorrow, more push-ups.', 'Sore arms, proud faces.'], // owner 2026-12-14
  dream: ['Back to sleep, Your Majesty.', 'Only a dream. Probably.'], oath: ['New guards on the walls tonight.', 'Sworn, and ready.'], // owner 2026-12-14
  pies: ['Tomorrow: three seats, a mountain of pies.', 'Tomorrow, nobody leaves hungry.'], // the call (owner 2026-12-14)
  pies_contest: ['And the winner? Never eating pie again.', 'Somebody call for a wheelbarrow.'],
  regatta: ['And the rowers? Too tired to stand.', 'Fast oars, wet boots.'],
};

// Owner 2026-12-02: the Shorts stall at 1-1.5k views, viewers swipe away in the first seconds, and the narrator opened on
// the day's news, which tells a new viewer nothing. From HOOK_LINE_FROM the first thing said is one of these: what the
// kingdom is and what a viewer can do in it, in turn by day. Each fits the first ~2.5 s (spokenLength <= 2.6).
export const HOOK_LINE_FROM = '2026-12-03';
export const HOOK_LINES = [
  'Every villager here is a real subscriber.',
  'Subscribe, and tomorrow you live here.',
  'One subscriber, one villager. Is one you?',
  'Comment a job, and your villager does it.',
  'This kingdom only grows when you subscribe.',
  'Your name could be on one of these villagers.',
  'Comment, and your villager earns gold.',
  'Each of these people is a real subscriber.',
];

// Owner 2026-12-29, the longer Short (longScript.js). What opens the shots of the day's people: how many chose a trade ({N} the number at the
// start of a line, {n} inside it), or, on a day when nobody did, a word to whoever looks for their name.
export const FIND_YOURSELF = ['{N} of you chose a trade today. Find your name!', '{N} new trades today. Is one of them yours?', 'You asked, and {n} of you got to work.', '{N} of you picked a job. Look for yourself!',
  'Who chose a trade today? {N} of you. Watch closely!', '{N} villagers start a new job today. Are you here?',
  // (six of them stay on a day when somebody waits for the trade they asked for)
  'Do you see yourself? {N} of you chose a trade.', '{N} of you wanted a trade. Spot your villager!'];
export const FIND_YOURSELF_ONE = ['One of you chose a trade today. Is it you?'];
export const FIND_YOURSELF_QUIET = ['Now, look for your name.', 'Is one of these villagers you?', 'Meanwhile, the kingdom is at work.', 'Who is at work today? Maybe you.'];
// over everybody in one row (group.js), over the quiet shot when somebody left, over a sign bought with gold
export const GROUP_LINES = ['And there are more of you. Look closely!', "All together now. Can you find your name?", "The rest of today's villagers, all in a row!", 'Stand still, everybody. Who is missing?', 'So many of you today! Find yourself.', 'One row, and everyone has a name.',
  'Front and back, everybody is here!', 'Left to right: is that you?'];
// over one person's scene, when more of them chose a trade (or moved in) than the lists of the 30 s video have wordings: no two begin alike
export const WISH_MORE = [(j) => `You wanted to be ${a(j)}? Here you are!`, (j) => `Somebody asked to be ${a(j)}. Done!`, (j) => `Look, our ${j} already knows the trade!`, (j) => `One comment, and here is a new ${j}.`,
  (j) => `First day as ${a(j)}. So far, so good!`, (j) => `New clothes, new tools: ${a(j)}!`, (j) => `There goes ${a(j)}, straight to work.`, (j) => `Granted! The kingdom has another ${j}.`];
export const WELCOME_MORE = [(v) => `Just moved in, and already ${a(v.job)}!`, (v) => `New in town: ${a(v.job)}.`, (v) => `Our new ${v.job} wastes no time.`, (v) => `Meet the new ${v.job}!`];
// (two or three of them are no crowd)
export const GROUP_FEW = ['And look who else is here!', 'Did you spot your name?', 'Nobody is left out today.', 'Say hello to them as well!'];
export const LEFT_LINES = ['Some packed their things and left us today.', 'A few beds are empty tonight.', 'Not everybody stayed today.'];
export const SIGN_LINES = ['A new sign over the door, paid in gold!', 'Somebody hangs up their own sign!', 'Sixty gold, and the house has a sign.'];
// the last thing said before the call to action when the event goes on tomorrow, by the event and its step (stories.js stepKey)
export const PROMISE = {
  'raid:attack': 'What is left of the town? Find out tomorrow.', 'raid:attack2': 'Will the chief be back? Find out tomorrow.',
  'ambush:ambush': 'Will they hold? Find out tomorrow.', 'ambush:ambush2': 'Where do the tracks lead? Find out tomorrow.',
  'treasure:breach': 'What is down there? Find out tomorrow.', 'treasure:breach2': 'What is down there? Find out tomorrow.',
  'treasure:tunnel': 'Will they get out? Find out tomorrow.', 'treasure:tunnel2': 'Will they get out? Find out tomorrow.',
  'smugglers:watch': 'Caught, or found out? Find out tomorrow.', 'smugglers:watch2': 'Do they fall for it? Find out tomorrow.',
  'crusade:quest': 'Will the Crusaders come home? Find out tomorrow.', 'crusade:quest2': 'Will the Crusaders come home? Find out tomorrow.',
};
// second lines, for a shot whose own line ends long before it does (no silence over 1.5 s): over somebody at work, over a building, over an empty house
export const THEN_WORK = ['Look at those hands go!', 'The neighbors are impressed.', 'And that was only the morning.', 'Work first, supper after.', 'No time to wave at you today.', 'One more, and then a rest.', 'Not bad. Not bad at all!',
  'The King would be proud.', 'Steady now, steady...', 'It looks easier than it is.', 'Nobody dares to interrupt.', 'Every day, rain or shine.', 'That takes years to learn.', 'You can almost hear the whistling.', 'Back at it again tomorrow.'];
export const THEN_BUILDING = ['The whole town came to look.', 'It was only a drawing once.', 'Every beam in its place.', 'The builders can rest at last.'];
export const THEN_SITE = ['Mind the ladders!', 'Stone by stone, beam by beam.', 'The builders roll up their sleeves.', 'Measure twice, cut once.'];
export const THEN_LOSS = ['The door stays open, just in case.', 'Only the wind lives there now.', 'Come back any time!'];
export const THEN_PLACE = ['A good day to be in the kingdom.', 'Nobody is in a hurry here.', 'Some days are just like this.', 'You could stay and watch for hours.'];
/** After an event that took the first half of the video: the way back to the people. */
export const LEAD_ON = ['And what else happened today?', 'Meanwhile, in the rest of the kingdom...', 'But that was not all of today.', 'And the rest of the kingdom?'];
