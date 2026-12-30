// More of what the villagers on screen are doing, for the longer Short (owner 2026-12-30, after the trial of day 75: "altre frasi per ogni
// scena di lavoro, dette a turno"): with the two of WORK (lines.js) every scene has six, and the longer Short says two over a shot, going on
// from where it stopped the last time (state.sceneCount, longScript.js). They are true at any moment of the scene: how an act ends is in WORK.
// Keys as in WORK: 'job:variant', or the job alone for a trade with one scene. No "he" or "she": the villager is somebody's.
const DUMMY = ['The straw dummy never hits back.', 'Left, right, and once more!', 'Straw today, bandits tomorrow.', 'A dummy with a very hard job.'];
const TARGET = ['Eyes on the target, breath held.', 'One arrow after the other.', 'Nobody stand behind that target!', 'A steady hand and a good string.'];
const SPAR = ['Clang! Blade against blade.', 'One step back, two steps forward.', 'It is only practice. Mostly.', 'Neither of them wants to lose.'];
const TOWN_WALL = ['The whole kingdom in sight from here.', 'Nothing on the road. So far.', 'A long walk, with a good view.', 'Cold wind, warm helmet.'];
const NIGHT_WALL = ['The town sleeps. The wall does not.', 'One fire, and a lot of darkness.', 'All quiet. Keep it that way.', 'It is a long time until sunrise.'];
const CHANGE = ['One goes to bed, one stays awake.', 'Your turn, my friend!', 'The wall is never left alone.', 'All quiet? All quiet.'];
const ANVIL = ['Hot iron waits for nobody.', 'The whole street hears this trade.', 'Strike while it glows!', 'Soft as butter, while it is red.'];
const BELLOWS = ['Without air there is no fire.', 'The forge breathes in and out.', 'It is always summer at the forge.', 'More air! The coals are hungry.'];
const QUENCH = ['Red iron goes in, hard iron comes out.', 'Mind the steam!', 'Too slow, and the steel is soft.', 'A bucket nobody should drink from.'];
const SOW = ['A handful here, a handful there.', 'The hen follows every step.', 'Half for the field, half for the hen.', 'Bread begins like this.'];
const PEW_WATER = ['Hold still, and mind your eyes.', 'Everybody gets a drop or two.', 'Heads down, please.', 'A good word costs nothing.'];
const SERMON = ['A long sermon, and hard to sit through.', 'Some listen. Some try to.', 'And there is a second part.', 'The back row is very quiet.'];
const SHRINE = ['A small light for a big wish.', 'It is quiet here, even at noon.', 'One candle for every worry.', 'Not a sound but the wind.'];
const MASON = ['Dust on the sleeves, dust on the nose.', 'A stone does not hurry. Nor does this.', 'One wrong tap, and start again.', 'Tap by tap, a shape comes out.'];
const NAILS = ['Hold the nail, watch the hammer.', 'The nail is small. The hammer is not.', 'Small nails, big thumbs.', 'Aim for the nail, please.'];
const LOG = ['Winter is long. So is the woodpile.', 'Stand back, and mind your toes!', 'The axe does half of the work.', 'A warm house starts here.'];
const DOG = ['Watch the dog. Everybody watch the dog.', 'The dog is the best customer.', 'Somebody has been waiting all morning.', 'Four paws and no money.'];
const REMEDY = ['It smells bad, so it must be good.', 'A pinch of this, a drop of that.', 'Sit still, this will not take long.', 'The cure is worse than the cough.'];
const SHEEP = ['Wool everywhere, and no plan at all.', 'Who leads whom, exactly?', 'Sheep never read the signs.', 'All of them say the same thing: baa.'];
const POUR = ['No empty mug on this side of town.', 'The foam is the best part.', 'Thirsty work, on both sides.', 'Put it on the bill, please.'];
const KEGS = ['Round things like to roll.', 'Somebody should have tied them down.', 'Ale on the move!', 'The street is steep, the kegs are full.'];
const VAT = ['The whole street smells of malt.', 'Not ready yet. Hands off!', 'A big spoon for a big soup of ale.', 'Slowly. Good ale hates a hurry.'];
const ARROWS = ['A straight shaft and three feathers.', 'Every feather has its place.', 'Glue on the fingers, as usual.', 'The geese know this workshop well.'];
const MASTER = ['Shoulders back, eyes in front!', 'That mace is heavier than it looks.', 'Two recruits, four left feet.', 'Again, from the beginning!'];
const LEDGER = ['One for the pile, one for the pile...', 'The numbers must agree tonight.', 'Do not sneeze near those coins.', 'Every copper is written down.'];
const TREBUCHET = ['It works on paper. Now for real.', 'Nobody stand in front of it!', 'Small machine, big plans.', 'The turnips are getting nervous.'];
const YARD = ['Boots in the dust since sunrise.', 'Armour on, whatever the weather.', 'Every day the sword feels lighter.', 'Again! And this time faster.'];
const WAX = ['Bees first, breakfast later.', 'Slow hands make calm bees.', 'Thousands of workers, one queen.', 'Nobody make a sudden move.'];
const GLOVE = ['Sharp eyes, sharper claws.', 'A thick glove is a good idea.', 'Up there, the whole land is hers.', 'She comes back. She always does.'];
const POT = ['It needs salt. It always needs salt.', 'The whole street can smell supper.', 'One pot, and a very long queue.', 'Nobody asks what is in it.'];
const MULE = ['The mule has made up its mind.', 'Four legs, and not one of them moves.', 'The mountains can wait, it seems.', 'Who is the boss here?'];
const CHART = ['Here a river, there a hill.', 'Careful, the ink is still wet.', 'The empty part is the best part.', 'Somebody has to go there first.'];
const SPY = ['What is behind that hill?', 'Hand over the eyes, feet on the edge.', 'So much land, and one pair of boots.', 'Far away, something is moving.'];
const LEAVES = ['Sweep here, and it blows over there.', 'The broom never gets a holiday.', 'One more corner, then it is clean.', 'The wind works against the broom.'];
const PICK = ['Dust, sweat, and a bit of ore.', 'The mountain gives nothing for free.', 'Swing, crack, and swing again.', 'Somewhere in there, it shines.'];
const LAW = ['Page after page of rules.', 'It must be written here somewhere.', 'The law is long, the day is short.', 'Nobody else has read this far.'];
const CELL = ['The bed is hard, the bread is harder.', 'Room with a view of a wall.', 'The rat pays no rent at all.', 'Plenty of time to think it over.'];

export const WORK_MORE = {
  'guard:dummy': DUMMY, 'mercenary:dummy': ['Paid by the day, not by the blow.', ...DUMMY.slice(0, 3)], 'knight:dummy': DUMMY, 'warrior:dummy': DUMMY, 'cavalier:dummy': DUMMY,
  'guard:shoot': TARGET, 'fletcher:shoot': TARGET,
  'guard:sparring': SPAR, 'knight:sparring': SPAR, 'warrior:sparring': SPAR, 'cavalier:sparring': SPAR,
  'guard:walls': TOWN_WALL, 'knight:walls': TOWN_WALL, 'warrior:walls': TOWN_WALL, 'cavalier:walls': TOWN_WALL, 'guard:wall2': TOWN_WALL,
  'guard:wallnight': NIGHT_WALL, 'guard:wall2night': NIGHT_WALL, 'guard:change': CHANGE, 'guard:wall2change': CHANGE,
  'guard:night': ['Every shadow gets a second look.', 'Sleep well. Somebody is awake.', 'Footsteps, and nobody else around.', 'Who goes there? Nobody.'],
  'guard:dungeon': ['Mind the steps, they are wet.', 'Down here it is always night.', 'Every lock is tried twice.', 'It is cold, dark, and very quiet.'],
  guard: YARD, knight: YARD, warrior: YARD, cavalier: YARD,
  'farmer:hoe': ['A field with a tenant in it.', 'Holes everywhere, and no carrots.', 'Somebody lives under this field.', 'The hoe comes down. Where is the mole?'],
  'farmer:sow': SOW, 'peasant:sow': SOW.map((l) => l.replace('field', 'garden')),
  'farmer:scythe': ['The whole field, one swing at a time.', 'Keep your feet behind the blade.', 'Gold on the field, bread on the table.', 'A sharp blade and a slow step.'],
  'farmer:fields': ['Weeds never take a day off.', 'Row after row, until sundown.', 'The birds are watching every move.', 'It is quiet out here. Hard, but quiet.'],
  'farmer:wheat': ['It grows while nobody looks.', 'Many hands make a short row.', 'Weeds out, wheat in.', 'Next year’s bread is still green.'],
  'peasant:spade': ['The worms are not happy about it.', 'A good hole takes its time.', 'Muddy boots, proud face.', 'Something will grow here. Maybe.'],
  'peasant:laundry': ['Soap, water, and strong arms.', 'That stain was there last week too.', 'The wind does the drying.', 'Whose sock is this?'],
  'woodcutter:chop': LOG, 'woodcutter:fell': ['The forest is one tree shorter.', 'Which way will it fall? Good question.', 'A tree takes a hundred years to grow.', 'Everybody out of the way!'],
  'stonemason:block': MASON, 'stonemason:stack': ['Heavy, heavier, and one more.', 'Stone by stone, and mind the fingers.', 'A wall starts as a pile.', 'Bend the knees, not the back.'],
  'blacksmith:anvil': ANVIL, 'toolsmith:anvil': ANVIL, 'blacksmith:quench': QUENCH, 'toolsmith:quench': QUENCH, 'blacksmith:bellows': BELLOWS, 'toolsmith:bellows': BELLOWS,
  'carpenter:bench': NAILS, 'carpenter:saw': ['Sawdust in the hair, as always.', 'Straight, straight... nearly straight.', 'Measure first, saw later.', 'Half a plank is no use to anybody.'],
  'carpenter:cart': ['Somebody is getting a new floor.', 'The cart squeaks at every turn.', 'Out of the way, planks coming!', 'It is uphill, of course.'],
  'baker:oven': ['Hot in here, cold out there.', 'A long peel saves the eyebrows.', 'The first loaf never reaches the shop.', 'Up before the rooster, every day.'],
  'baker:knead': ['Flour on the nose, flour on the floor.', 'The dough fights back.', 'Push, fold, and push again.', 'It has to rest. The baker does not.'],
  'fisherman:rod': ['Quiet! You will scare them away.', 'Patience is the best bait.', 'Something is pulling down there.', 'The river keeps its secrets.'],
  'fisherman:net': ['Heavy net, happy cook.', 'Pull! And pull again!', 'What did the river bring today?', 'Wet to the elbows, as usual.'],
  'fisherman:boat': ['Sit down, the boat is small.', 'No hurry out on the water.', 'It rocks a little. That is fine.', 'Only the ducks for company.'],
  'miller:sacks': ['White dust from head to toe.', 'Each sack weighs as much as a sheep.', 'Tomorrow’s bread is in there.', 'And another one on top.'],
  'miller:quern': ['Slow and steady makes fine flour.', 'The arms go round with the stone.', 'It takes a while to fill one bag.', 'The stone sings, the miller hums.'],
  'fletcher:fletch': ARROWS,
  'innkeeper:inside': POUR, 'brewer:inside': POUR, 'innkeeper:tavern': POUR, 'brewer:tavern': POUR, 'innkeeper:barrel': ['Just a little sip, to check.', 'Somebody has to try the ale.', 'The barrel is winning.', 'Is it noon already? Cheers!'],
  'innkeeper:delivery': KEGS, 'brewer:delivery': KEGS, 'brewer:stir': VAT,
  'beggar:wall': ['A good seat costs nothing.', 'The best wall in the whole street.', 'No boss, no bell, no hurry.', 'The bottle is nearly empty.'],
  'beggar:collapsed': ['Quiet, please. Somebody is resting.', 'The softest stones in town.', 'It was a long night, clearly.', 'You can hear it from the market.'],
  'beggar:hat': ['Kind people walk down this street.', 'Any coin will do, big or small.', 'The hat has seen better days.', 'A good word is welcome too.'],
  'merchant:stall': ['Two for the price of two!', 'Look, smell, touch, then pay.', 'The scales are honest. Mostly.', 'Come closer, it is all fresh!'],
  'merchant:cart': ['The cart is not getting any bigger.', 'The wheels are already complaining.', 'Just one more, and off we go.', 'Stacked with care. Some care.'],
  'taxcollector:counting': LEDGER, 'taxcollector:rounds': ['Knock, knock. It is the bank.', 'Nobody is ever home on this day.', 'It all goes in the big book.', 'A polite smile and an open hand.'],
  'apothecary:shop': REMEDY, 'physician:booth': REMEDY, 'physician:remedies': REMEDY,
  'physician:herbs': ['Half of the garden is medicine.', 'This leaf is good for a cough.', 'Pick the green ones, leave the roots.', 'Goats know what tastes good.'],
  'crier:stand': ['Everybody hears it here first.', 'Ding! Come closer, good people!', 'A loud voice and a loud bell.', 'Rumours cost nothing. This is official.'],
  'crier:proclaim': ['There is more on the back.', 'Point one, of many.', 'Are you still listening? Good.', 'A scroll as long as the street.'],
  'executioner:chop': ['The scariest cook in town.', 'Vegetables only, we promise.', 'Not one cabbage has escaped yet.', 'The hood is for the onions.'],
  'executioner:grind': ['Sharp enough for any cabbage.', 'Round goes the stone.', 'Do not touch the edge.', 'A dull blade ruins the soup.'],
  'mercenary:grind': ['A dull sword earns no gold.', 'Round goes the stone.', 'Do not touch the edge.', 'Ready for the next job.'],
  'mercenary:escort': ['Hand on the sword, eyes on the road.', 'The cargo is worth more than the cart.', 'It is quiet. Too quiet.', 'No coin, no guard. That is the deal.'],
  'priest:bless': PEW_WATER, 'bishop:bless': PEW_WATER, 'priest:preach': SERMON, 'bishop:preach': SERMON, 'priest:shrine': SHRINE, 'bishop:shrine': SHRINE,
  'bard:square': ['Try to stand still. You cannot.', 'The oldest song in the kingdom.', 'Feet are tapping all round.', 'Everybody knows the chorus.'],
  'bard:inn': ['Not everybody has an ear for music.', 'The second verse is even louder.', 'Somebody hide the lute.', 'Play the other one! The short one!'],
  'jester:square': ['Do not blink, do not cough.', 'Up, up, and round they go.', 'The bells on the hat keep time.', 'It took a hundred broken plates to learn.'],
  'jester:kids': ['Again! Again! They want more.', 'Little hands clap the loudest.', 'Nobody wants to go home for supper.', 'Look up, or you will miss it!'],
  'butcher:stall': DOG,
  'ratcatcher': ['They are fast. And there are many.', 'The cheese is only for guests.', 'The cats have given up already.', 'Something moved in the corner!'],
  'chimneysweep': ['Black hands, black face, big smile.', 'Do not wear white around here.', 'A clean flue is a warm house.', 'Everything in here needs a wash now.'],
  'hunter:boar': ['Not a sound. It has good ears.', 'Tusks like that need a brave heart.', 'One chance, one arrow.', 'It is big, and it is not friendly.'],
  'hunter:stag': ['Step softly, the leaves are dry.', 'Even the birds are holding still.', 'One arrow, and no second try.', 'What a crown it wears!'],
  'shepherd:pen': SHEEP.slice(0, 1).concat('Breakfast is served, ladies.', 'All of them say the same thing: baa.', 'Count them. No, do not fall asleep!'), 'shepherd:pasture': SHEEP,
  'falconer:meadow': GLOVE,
  'scholar:desk': ['Ink on the fingers, ink on the nose.', 'One more page, then bed.', 'Every word is copied by hand.', 'The book is thick, the day is short.'],
  'scholar:lecture': ['Sit up straight, this is important.', 'Any questions? Anybody?', 'It will be in the test.', 'Listen well and write it down.'],
  'librarian:library': ['A finger on the lips: silence!', 'Every book has its own place.', 'Which shelf was it again?', 'Dust, paper, and peace.'],
  'sailor:coil': ['A tidy rope is a safe ship.', 'Round and round, and no knots.', 'Nobody trips over this one.', 'Somebody has to keep it tidy.'],
  'sailor:haul': ['All together now, and pull!', 'Lean back and dig in your heels.', 'The rope burns, the ship moves.', 'Strong arms and salty words.'],
  prisoner: CELL,
  'miner:face': PICK, 'miner:gallery': PICK, 'miner:windlass': ['Round goes the handle, up goes the load.', 'It is heavier than it looks.', 'What did they find down there?', 'Do not let go of it now.'],
  'miner:adit': ['Mind your toes, the cart is full.', 'From the dark into the daylight.', 'One pushes, one shouts.', 'The pile gets a little bigger.'],
  'cook:stall': ['A bowl of soup for the brave.', 'Blow on it first, please.', 'It is fresh from the fire.', 'Spoons ready, everybody!'], 'cook:cauldron': POT,
  'engineer:site': ['That line should be longer.', 'It stands on paper already.', 'The plan is upside down. No, wait.', 'Here a beam, there a wall.'],
  'engineer:trebuchet': TREBUCHET,
  messenger: ['Running all day, whatever the weather.', 'Who writes to whom? No peeking!', 'The seal is still warm.', 'Good news, or a bill?'],
  'sweeper:square': LEAVES, 'sweeper:street': LEAVES,
  'diplomat:treaty': ['Smile, nod, and read the small print.', 'Two banners, one table.', 'Peace is cheaper than war.', 'A good pen beats a sharp sword.'],
  'stablehand:stable': ['The horse enjoys it more than a bath.', 'Never stand behind a horse.', 'Straw in the boots, every day.', 'Who is a good horse?'],
  'stablehand:lunge': ['Round and round on a long line.', 'The horse knows a trick or two.', 'Who is training whom here?', 'Nice and easy, no galloping.'],
  'explorer:chart': CHART, 'explorer:mule': MULE, 'explorer:lookout': SPY,
  'judge:hearing': ['One at a time, please!', 'Everybody has a story here.', 'It began with a goose, they say.', 'The bench is hard for everyone.'],
  'judge:verdict': ['Silence in the court!', 'The whole room holds its breath.', 'Fair is fair, in this court.', 'Both sides look at the floor.'],
  'judge:study': LAW, 'judge:library': LAW,
  'bailiff:doorway': ['No papers, no court.', 'Wipe your boots before you enter.', 'Nobody gets past that mace.', 'One by one, and no pushing.'],
  'bailiff:drill': MASTER,
  physicist: ['Why does it roll? Good question.', 'The same ball, a hundred times.', 'Four bells, one ball, and big ideas.', 'Write that down, quickly!'],
  'beekeeper:smoke': WAX, 'beekeeper:honey': ['Sticky fingers are allowed today.', 'The bees worked all year for this.', 'Bread is all that is missing.', 'Somebody is going to lick that spoon.'],
  'beekeeper:swarm': ['Run first, ask questions later.', 'The bees do not find it funny.', 'Never take honey without asking.', 'A very loud hat, that one.'],
  // the trades with one scene
  reeve: ['The quill never rests.', 'Who paid, and who forgot?', 'One line for every house.', 'The big book knows it all.'],
  mayor: ['Sign here, and here, and here.', 'The pile never gets any smaller.', 'Somebody has to run this town.', 'One more paper, then lunch.'],
  weaver: ['Over, under, over, under.', 'A new coat begins with one thread.', 'A little wool, a lot of patience.', 'Do not pull that loose end!'],
  tailor: ['Measure twice, and breathe in.', 'It will fit. After supper, maybe not.', 'Tiny stitches, one after the other.', 'A coat fit for a feast day.'],
  potter: ['Wet hands and a steady foot.', 'It was a lump a moment ago.', 'Up it grows, nice and slowly.', 'One sneeze, and it is a plate.'],
  cobbler: ['These boots have walked a long way.', 'Somebody walks barefoot today.', 'Leather, nails, and a good eye.', 'Good for another hundred miles.'],
  cooper: ['Round the barrel, hammer in hand.', 'Not one drop will get out.', 'The ale is waiting for its new home.', 'Wood, iron, and a lot of knocking.'],
  bellfounder: ['Listen closely. Hear that?', 'Bronze, fire, and a good ear.', 'It is heavier than an ox.', 'They will hear it in the hills.'],
  clockmaker: ['Every tooth in its place.', 'One gear moves all the others.', 'Time takes time.', 'Do not touch anything. Anything!'],
  chronicler: ['Somebody has to remember it all.', 'Is your name in that book?', 'Ink today, history tomorrow.', 'Another day, another page.'],
  admiral: ['Every ship answers to this hat.', 'Which way does the wind blow?', 'Boots polished, eyes on the water.', 'No storm gets past those eyes.'],
  weirdo: ['One more spin, and then another.', 'The hen started it.', 'Do not ask. Just enjoy it.', 'There is no music. There never was.'],
  apprentice: ['Hands in the pockets are no help.', 'Every master began like this.', 'Watch first, touch later.', 'So many tools, so little time.'],
  tanner: ['Hold your nose, it is worth it.', 'A pair of boots begins here.', 'It smells like honest work.', 'Soft leather takes strong arms.'],
  teacher: ['Hands up, if you know the answer.', 'No whispering in the back.', 'It does look like a hen. Almost.', 'Chalk on every finger.'],
  philosopher: ['The skull has not answered yet.', 'To think, one needs a good seat.', 'Is a hen still a hen at night?', 'Deep thoughts on an empty stomach.'],
  barber: ['Hold still, and do not laugh.', 'A little off the sides?', 'Somewhere under there is a chin.', 'Best news and best cut in town.'],
  astronomer: ['The sky moves, and so do the rings.', 'Every star has its own path.', 'The best work begins at sunset.', 'Look up. It is all written there.'],
  adviser: ['So many plans, so little table.', 'The King will want to see this one.', 'Good advice is hard to find.', 'Paper everywhere, and one idea.'],
};
