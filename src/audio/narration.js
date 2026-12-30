// Narration script from the day's diff: template-based with seeded variation, ~60-75 words for 30 s.
import { rng } from '../sim/prng.js';
import { JOBS, BUILDINGS, tavernScene, mergedJob } from '../sim/tiers.js';
import { storyCue, versionOf, stepKey, VERSIONS, TRIAL_SENTENCES, trialCharge, guildBreak } from '../sim/stories.js';
import { RIDDLE } from '../sim/riddles.js';
import { VOTE, voteWinner } from '../sim/votes.js';
import { featuredPeople, visitItem } from '../sim/featured.js';
import { NARRATION_FROM, routineRoles, turn } from './rotation.js';
import { MORE, ACT_END, CARAVAN_QUIET, CARAVAN_SHORT, WISH, WORK, WORK_THEN, PAYOFF, HOOK_LINES, HOOK_LINE_FROM } from './lines.js';
import { COIN_PER_VIDEO } from '../sim/coins.js';
import { waitingList, tierOfJob } from '../sim/requests.js';
import { goalBuilding } from '../sim/treasury.js';
import { pieceName } from '../render/scene/levels.js'; // owner 2026-12-02, trade levels
import { rankOf } from '../sim/levels.js';
import { splitOf } from '../render/scene/split.js'; // owner 2026-12-22, the event in two parts

// owner 2026-12-01, the coin shop: how gold is given to the Treasury (the coin card shows the numbers)
export const TREASURY_LINES = [(b) => `Comment exclamation mark give: one gold a day builds ${b} sooner.`, (b) => `Your gold is on your name tag. Give it, and ${b} rises sooner!`];

// the first part of a split event (split.js), right after the problem: 1.5 s at most
export const FIRST_PART = { rebel: ['With a crown made of paper!', 'And the crown is made of paper!'], riddle_answer: [(s) => RIDDLE[s.riddle]?.hint] };

// owner 2026-12-11: the news of one place alone (a longer shot, timeline.js), two wordings each
const NEWS_SOLO = {
  mine: ['News from the Mine! Deep under the hill, the miners dig for gold, and the carts roll out full of ore!',
    'Down in the Mine, picks ring on the rock, and the miners bring the ore up into the light!'],
  observatory: ['News from the Observatory! The astronomers map the stars, night after night!', 'Up in the Observatory, the astronomers count the stars and chart the sky!'],
  harbor: ['News from the Harbor! Ships come and go, and the quays are busier than ever!', 'Down at the Harbor, sailors load the ships, and the gulls cry over the quay!'],
};
const newsSolo = (s, k) => (s.places?.length === 1 ? NEWS_SOLO[s.places[0].id]?.[k] : null);

// owner 2026-12-19: what the Explorers found, over the zone's shot (src/sim/explore.js ZONES): no name, no direction
const EXPLORE_FIND = {
  watchtower: 'The Explorers found an old watchtower, standing alone on a hill!',
  snowpass: 'The Explorers found a pass through the snowy mountains!',
  greatforest: 'The Explorers found a forest older than the kingdom!',
  nomads: 'The Explorers found a camp of wandering nomads!',
  lake: 'The Explorers found a silver lake, and a boat on it!',
  fishers: 'The Explorers found a whole village of fishers!',
  stones: 'The Explorers found a ring of standing stones!',
  abbey: 'The Explorers found an abbey, broken and empty!',
  hillvillage: 'The Explorers found a village of shepherds, high in the hills!',
  lostcity: 'The Explorers found the ruins of a lost city!',
  millvillage: 'The Explorers found a village with two great windmills!',
  fallenfort: 'The Explorers found an old fort, burnt and silent!',
};

export const L = {
  open: [
    (d) => `Day ${d.day} in Subscriber Kingdom.`,
    (d) => `Welcome back to Subscriber Kingdom, day ${d.day}.`,
    (d) => `Subscriber Kingdom, day ${d.day}.`,
  ],
  up1: ['One new villager arrived today!', 'A single brave soul joined the kingdom today!'],
  up: [(n) => `${n} new villagers arrived today!`, (n) => `${n} new faces walked through the gate today!`, (n) => `The kingdom grew by ${n} villagers today!`],
  down1: ['One villager packed their things and left.'],
  down: [(n) => `${n} villagers packed their things and left.`, (n) => `Sad news: ${n} villagers left the kingdom.`],
  same: ['No new faces today, but life goes on.', 'The gate stayed quiet today, yet the kingdom kept busy.'],
  // names are never read aloud (many YouTube names are unreadable); they appear on screen instead
  welcome: [(v) => `Welcome our new ${v.job}!`, (v) => `Please welcome our new ${v.job}!`, (v) => `Say hello to our new ${v.job}!`],
  person: [(v) => `A new ${v.job} settles in.`, (v) => `A new ${v.job} moves in by the road.`],
  comment: ['Comment below, and a villager takes your name.', 'Leave a comment to name a villager.'],
  granted: [(n, j) => (n === 1 ? `A wish was granted: we have a new ${j}!` : `The Lord granted ${n} job requests today!`)],
  apprentice: [(n) => `${n === 1 ? 'One apprentice waits' : `${n} apprentices wait`} for their trade to arrive.`],
  promoted: [(j) => `An apprentice finally becomes a ${j}!`],
  caravan: [(n) => (n === 1 ? 'A traveler arrives with a cart full of belongings!' : `A caravan of ${n} newcomers rolls into town!`),
    (n) => (n === 1 ? 'A traveler rolls in!' : `${n} newcomers roll in!`)],
  // story events (src/sim/stories.js): named villagers are heroes or comic characters, nobody gets hurt
  story: {
    quarrel: [(e) => `Two villagers are quarrelling in the square over ${OVER_EN[e.over]}!`, (e) => `Trouble in the square: a loud quarrel over ${OVER_EN[e.over]}!`],
    merchants: [(e) => `Merchants from ${e.from} pass through with ${e.goods}.`, (e) => `A merchant caravan from ${e.from} rolls in, selling ${e.goods}.`],
    bandits: [(e) => (e.cast.length ? 'Bandits crept up at dusk, but our heroes chased them away!' : 'Bandits crept up at dusk, but the guards chased them away!'), () => 'Bandits attacked the fields, and ran off empty-handed!'],
    halloween: ['Happy Halloween! The villagers dance in costume around the bonfire.', 'Happy Halloween! Pumpkins glow all around the square tonight.'],
    fire: [(e) => (e.cast.length ? 'Fire! A house is burning, but our heroes lead the buckets and save it!' : 'Fire! A house is burning, but the neighbours put it out with buckets!'), () => 'A roof caught fire today, and the whole street formed a bucket chain!'],
    rebuild: ['The carpenters are already rebuilding the burnt house.', 'Hammers ring on the street: the burnt house is being rebuilt.'],
    wolves: ['Wolves crept out of the forest tonight, but torches sent them running!', 'A pack of wolves howled at the edge of town, then fled from the torches!'],
    storm: ['A storm breaks over the kingdom, and everyone runs for cover!', 'Thunder rolls over the square as the rain pours down!'],
    royal: ['Make way! The King rides through town, and the people cheer!', 'Long live the King! The royal carriage rolls down the main street!'],
    pig: ['A pig got loose in the square, and the farmer gives chase!', 'Catch that pig! It runs circles around the whole square!'],
    flood: ['The river is rising! Everyone grabs a sandbag to save the houses.', 'After the rain the river floods, and the villagers build a wall of sandbags!'],
    newyear: ['Three, two, one... Happy New Year from the whole kingdom!', 'The villagers gather round the bonfire to count down to the New Year!'],
    archery: ['An archery contest in the square! The best shot wins a golden rosette.', 'Bows drawn! Three archers compete for the golden rosette.'],
    // the next steps of the stories told over several days
    merchants_camp: ['Tonight the merchants dance round the fire with the villagers!', 'A night of music and dancing with the merchants!'],
    merchants_leave: ['The merchants move on, and the villagers wave goodbye.', 'Farewell, merchants! The wagons roll out of town.'],
    royal_feast: ['The King holds a feast in the square, and everyone raises a toast!', 'A royal feast! Long tables, roast and ale for all.'],
    royal_leave: ['The King rides home, and the town waves him goodbye.', 'Farewell, Your Majesty! The royal carriage leaves town.'],
    archery_final: ['The archery final! Who will win the golden rosette?', 'The final round: three archers, one golden rosette.'],
    tourney: ['The guards’ tournament begins: eight guards, one champion!', 'Swords up! Eight guards fight for the title of Captain.'],
    tourney_semis: ['The semi-finals of the guards’ tournament!', 'Four guards left in the tournament.'],
    tourney_final: ['The final! The winner becomes Captain of the Guard.', 'One last bout, and a new Captain of the Guard!'],
    flood_recede: ['The water goes down: the sandbag wall held!', 'The river falls back, and the wall of sandbags held.'],
    // owner 2026-11-14: the trial at the Hall of Justice; the two must comment, the comment with the most likes wins
    trial: [(e) => `Order in the court! ${trialCharge(e)}. Accused and accuser, leave a comment! Tomorrow, the comment with the most likes wins the case.`,
      (e) => `The court is in session! ${trialCharge(e)}. You two, comment! The comment with the most likes wins, so like the one you believe!`],
    trial_verdict: [(e) => trialVerdict(e), (e) => trialVerdict(e).replace('The verdict!', 'The Judge has decided!')],
    quarrel_peace_court: [(e) => (e.over === 'cabbage' ? 'The quarrel goes to court! The Judge hears them both, and cuts the cabbage in two. Case closed!'
      : `The quarrel goes to court! The Judge rules the ${e.over} belongs to them both. Case closed!`),
      (e) => `Still not friends, so off to the Judge! And the ruling: ${e.over === 'cabbage' ? 'half a cabbage each' : `they share the ${e.over}`}!`],
    quarrel_peace: ['Yesterday they quarrelled, today they shake hands. Friends again!', 'Peace in the square: the two make up!'],
    martinmas: ['Happy St Martin’s Day! The new wine is open, and the whole square raises a cup.', 'St Martin’s Day: a barrel of new wine, and cheers all round!'],
    christmas: ['Merry Christmas Eve! The villagers sing round the Yule fire in the snow.', 'Snow, candles and carols: Christmas Eve in the kingdom!'],
    proclaim: [(e) => `Hear ye, hear ye! The crier proclaims: we are now ${e.title}!`, (e) => `By order of the crier: the kingdom is now ${e.title}!`],
    // owner 2026-12-21: three proclamations in turn (proclaim.js): the wind, the lost voice, the endless scroll
    'proclaim@0': [(e) => `Hear ye! We are now ${e.title}! And there goes the scroll, with the wind!`, (e) => `The wind stole the scroll, but he knows it by heart: ${e.title}!`],
    'proclaim@1': [(e) => `Big news today, and the crier has lost his voice! We are now ${e.title}!`, (e) => `He opens his mouth... nothing! A sip, and: we are ${e.title}!`],
    'proclaim@2': [(e) => `News so long that the scroll rolls off the stage! We are now ${e.title}!`, (e) => `Mind the scroll! It says we are now ${e.title}!`],
    bigfish: ['What a catch! The fisherman brings in a giant fish.', 'A fish as big as a man, carried into the square on a pole!'],
    bigfish_roast: ['The giant fish turns on the spit: roast fish for everyone!', 'Yesterday’s catch is today’s feast!'],
    chicken: ['A hen got into the tavern, and nobody can catch it!', 'Chaos in the tavern: a hen runs between the tables!'],
    windmill: ['A gale! The windmill spins out of control, and the miller holds on tight!', 'The wind goes wild, and so does the windmill!'],
    tugofwar: ['Tug of war over the mud: guards against farmers!', 'Pull! Guards and farmers heave on the rope, and somebody ends up in the mud!'],
    haycart: ['A hay cart is stuck in the gate, and everyone pushes!', 'Push! The hay cart is stuck in the mud of the gate.'],
    snowballs: ['A snowball fight in the square!', 'Snow day! The villagers pelt each other with snowballs.'],
    // owner 2026-12-21: three punishments in turn (rebel.js): the pillory, backwards on a donkey, the castle's pots
    'rebel@0': ['To the pillory with the rebel! Wait, who hit the executioner?', 'Tomatoes for the rebel! And one for the executioner. Oops!'],
    'rebel@1': ['Treason! The rebel rides through town, backwards on a donkey!', 'Backwards on a donkey, past the whole town: that is what a rebel gets!'],
    'rebel@2': ['Plot against the King, and you wash his pots. All of them!', 'A mountain of dirty pots from the castle, and one rebel to wash them!'],
    rebel: ['Treason! A would-be rebel spends the day in the pillory.', 'Plotting against the king? To the pillory, and here come the tomatoes!'],
    // the games at the Tournament Ground (owner 2026-10-28): the crier's announcement, then the results and the title
    race: ['Hear ye! A chariot race at the Tournament Ground! Every guard may enter: comment join, with an exclamation mark in front!', 'A chariot race is announced! Guards, comment exclamation mark join to take the reins!'],
    race_results: ['The chariot race! Then the King makes the winner a Cavalier.', 'Chariots thunder round the lists, and the winner kneels before the King!'],
    joust: ['Hear ye! A joust at the Tournament Ground! Every guard may enter: comment join, with an exclamation mark in front!', 'A joust is announced! Guards, comment exclamation mark join to take up the lance!'],
    joust_results: ['The joust! Then the King knights the winner.', 'Lances down! And the winner kneels before the King to be knighted!'],
    // owner 2026-11-23: the announcements of the match and of the guild contest
    football: ['Hear ye! Mob football tomorrow, Reds against Blues! Anyone may play: comment join, with an exclamation mark in front!', 'A football match is called for tomorrow! Everyone can play: comment exclamation mark join!'],
    guild: ['Hear ye! A contest of the guilds tomorrow, before the King! Craftsmen: comment join, with an exclamation mark in front!', 'The King calls the craftsmen to a contest! Comment exclamation mark join to win his medal!'],
    // owner 2026-11-07: a villager the owner makes a Noble, then their manor (a second line over its shot); names never read
    noble: ['By order of the King, one of our villagers kneels... and rises a Noble!', 'A great honour today: the King makes one of our villagers a Noble!'],
    // owner 2026-12-08: news from the kingdom, a cut for each place (the commenters asked for news of them)
    // (owner 2026-12-11: news of one place alone, the Mine on 2026-12-12: its own line, NEWS_SOLO)
    news: [(s) => newsSolo(s, 0) || 'News from the kingdom! The astronomers map the stars, the miners dig for gold, and the harbor keeps growing!',
      (s) => newsSolo(s, 1) || 'Here is the news! Stars at the Observatory, gold in the Mine, and busy days at the harbor!'],
    // owner 2026-12-14: the King's pardon (the parser fixed: the informant's lies), then the gold
    pardon: ['Scandal at the castle! The King\'s informant lied about some of our villagers... and now the truth is out!',
      'The King\'s informant told tales! He swore some villagers had changed their trade... and none of it was true!'],
    // owner 2026-12-14: six stories in the throne room
    seastorm: ['A storm on the water, and one boat is still out there! Lanterns up, ring the bell... One oar is gone. Row, row! Home at last!', 'Thunder and waves. A fisherman fights his way home, and the whole pier lights the way. Home at last!'],
    lastvoyage: ["Fifty years on the water. Today he rows out one last time... and then the oars pass on. And the cap, too!", "One last net, one last sunset. The old fisherman hands his oars to the youngest. And his cap, too!"],
    sleepyguard: ['Night watch at the gate. Very quiet... too quiet. Snoring? Here comes the sergeant, with a bucket. Splash! Good morning, soldier.', 'One guard on watch, fast asleep. The sergeant has a cold surprise for him. Double watch, all week!'],
    siege: ['An army at the gates! And they have brought a ram. Boom! Backs to the doors... hold the gate! And the ram breaks first.', 'The kingdom is under siege! The ram strikes, the guards push back... and the gate holds.'],
    armsschool: ['The school of arms! Wooden swords, new recruits... and ouch! The knight is not impressed. Spread out! Twenty push-ups... no cheating!', 'Three new recruits, three wooden swords... and one sore knight. Spread out! Twenty push-ups... one of them is already tired.'],
    dream: ['The King sleeps, and in his dream the castle crumbles... until he wakes with a start!', 'A nightmare in the royal bed: the towers are falling! Only a dream.'],
    oath: ['Night in the throne room. The new guards keep their vigil... and at dawn they swear to defend the kingdom.', 'Candles, swords and a vow: the new guards swear their oath to the kingdom.'],
    lesson: ['School day: the story of the Founder!', 'A history lesson: how the kingdom began!'], // (its own script: EVENT_LINES)
    falconer: ['A day with the falconer, and a flight over the kingdom!', 'The falcon takes to the sky over the kingdom!'], // (its own script: EVENT_LINES)
    // owner 2026-12-14: the honey hunt in the forest
    honeyhunt: ['A honey hunt in the forest! A wild hive in an old oak... a little smoke, a ladder, and... the bees are not happy!',
      'Wild honey in the old oak! One brave villager climbs up for it. The bees have other ideas.'],
    // owner 2026-12-14: the Golden Apple stolen, never found
    appletheft: ['In the dead of night, a thief creeps in... and the Golden Apple is gone! The guards search everywhere. Nothing.',
      'Someone stole the Golden Apple right from under the King\'s nose! The guards turn the castle upside down, and find nothing.'],
    // owner 2026-12-19: the Explorers' discovery: what they found (no direction, no name), then the King's map
    explore: [(s) => EXPLORE_FIND[s.zone] || 'The Explorers are back, with news of a new place!'],
    // owner 2026-12-22: the larger map, told once; `_end` over the second part, the camera drawing back from our kingdom
    island: ['A map ten times larger! Sea on every side: we live on an island!'],
    island_end: ['Look how small we are! Five kingdoms around us, and the sea on every side. We live on an island!'],
    explore_map: [(s) => (s.left?.length ? 'A new piece of the map! Where should they go next?' : 'The whole map is ours!'),
      (s) => (s.left?.length ? 'The King unrolls the map, and it has grown! Which way now?' : 'There is nothing left to find: the map is whole!')],
    // owner 2026-12-19: the timed events (src/sim/happenings.js): what is there, the command and the days; then the end of the camp
    passing: ['A merchant caravan is resting on our road, for three days only! Comment trade, with an exclamation mark in front, for twenty gold!', 'Merchants on the road! They leave in three days. Comment exclamation mark trade, and earn twenty gold!'],
    traders: ['Traders from far away, with goods nobody here has seen! Three days only: comment trade, with an exclamation mark in front!', 'Far traders lay out their goods! For three days, comment exclamation mark trade, and strike a bargain!'],
    banditcamp: ['Stolen chests and masked bandits! We have four days to drive them out: comment fight, with an exclamation mark in front!', 'A bandit camp by the road! Every comment makes us stronger. Comment exclamation mark fight, and join the raid!'],
    banditcamp_raid: [(s) => (s.won ? 'The kingdom storms the camp... and the bandits run for their lives! Gold for everyone who fought!' : 'The kingdom storms the camp... and it is empty! The bandits got away. Next time, we need more fighters!'),
      (s) => (s.won ? 'Charge! The bandit camp falls, and the road is ours again! Gold for everyone who fought!' : 'Charge! But the tents are empty, and the fire is still warm. They got away!')],
    pardon_gold: ['So the King pardons them all, and gives each of them one hundred gold!', 'Forgiven by the King, and one hundred gold each to make up for it!'],
    noble_manor: ['And every Noble needs a manor. Read the name on the sign!', 'A new manor for the new Noble, name and all!'],
    // owner 2026-11-07: the King's riddle, read out (scholars answer with "!answer"), then answered the next day
    // (owner 2026-12-28, day 73: forty words in ten seconds. The problem has just said that the King has a riddle: the riddle itself, a breath, the call)
    riddle: [(s) => `${RIDDLE[s.riddle].text} | Scholars: comment exclamation mark answer!`,
      (s) => `${RIDDLE[s.riddle].text} | Do you know, scholars? Comment exclamation mark answer!`],
    riddle_answer: [(s) => (s.winners?.length
      ? `The answer to yesterday's riddle: ${RIDDLE[s.riddle].answer}! ${s.winners.length === 1 ? 'The one who solved it is' : 'The first two to solve it are'} now Engineers!`.replace('is now Engineers', 'is now an Engineer')
      : `Nobody solved yesterday's riddle! The answer was ${RIDDLE[s.riddle].answer}.`)],
    // owner 2026-11-10: the kingdom's vote, asked, then counted (what won happens the day after)
    vote: [(s) => `Hear ye! The people decide: ${VOTE[s.vote].a.label}, or ${VOTE[s.vote].b.label}? Comment exclamation mark vote A, or vote B!`,
      (s) => `The King cannot choose, so you will: ${VOTE[s.vote].a.label}, or ${VOTE[s.vote].b.label}? Comment exclamation mark vote A, or vote B!`],
    vote_result: [(s) => {
      const w = voteWinner(s.tally), l = w === 'a' ? 'b' : 'a', q = VOTE[s.vote];
      return s.tally.a + s.tally.b ? `The people have spoken! ${cap(q[w].label)} wins, ${s.tally[w]} ${s.tally[w] === 1 ? 'vote' : 'votes'} to ${s.tally[l]}. It begins tomorrow!` : `Nobody voted, so the King decides: ${q[w].label}, tomorrow!`;
    }],
    // owner 2026-11-07: the Crusade's call (its quest, the next day, has its own script)
    crusade: ['Hear ye! A Crusade to win back the lost Golden Apple! Guards: comment exclamation mark join to ride as Crusaders!', 'Guards of the kingdom! Comment exclamation mark join, and ride tomorrow as Crusaders!'],
    // owner 2026-10-28: the decree, read once
    // owner 2026-12-01: the Royal Treasury opens (the coin shop), read once
    treasury: [`Hear ye! Your gold is on your name tag. Comment on a video, earn ${COIN_PER_VIDEO} more. Give it to the Treasury, and the kingdom builds sooner!`],
    decree: ['Hear ye, hear ye! From this day, guards become Knights and Cavaliers only by winning at the Tournament Ground!', 'Hear ye! No more asking to be a knight: guards win the title at the Tournament Ground!'],
    // owner 2026-10-27: six more stories
    ship: [(e) => `A ship from ${e.from} sails into the harbor!`, (e) => `Ship ahoy! A merchant ship from ${e.from} comes in.`],
    ship_unload: [(e) => `Unloading the ship: crates of ${e.goods} come ashore!`, (e) => `All hands to the pier: the ship's ${e.goods} come ashore!`],
    ship_leave: ['The ship sets sail again, and the harbor waves goodbye.', 'Fair winds! The ship sails out of the harbor.'],
    bell: ['At the foundry, molten bronze pours into the mould of a new bell!', 'A new bell is cast: the bronze glows as it pours!'],
    bell_cool: ['The mould is broken open, and the new bell rings for the first time!', 'Listen! The new bell sings out over the town.'],
    bell_raise: ['Heave! The new bell is hauled up into the bell tower.', 'Everyone on the rope: up goes the new bell!'],
    fogboat: ['A fisherman is lost in the fog! The villagers light a beacon on the pier.', 'Thick fog on the river: a fire and a bell guide the fisherman home!'],
    census: [(e) => `The census! The clerk counts every villager: ${(e.count || 0).toLocaleString('en-US')} in all.`, (e) => `Line up for the census! The kingdom counts ${(e.count || 0).toLocaleString('en-US')} villagers.`],
    // owner 2026-12-22: payday, the richest five
    payday: ['Payday! Ten gold for every video you comment on. And the richest of us all? Look at that pile!',
      'The purses are out! Every comment made you richer, and this sack just keeps pouring!',
      'Gold for everyone who comments! Five sacks, five fortunes, and one of them will not stop!'],
    // owner 2026-11-17: the brawl in the tavern (11 s shot)
    brawl: ['A brawl in the tavern! Fists swing, tankards fly, a stool smashes... until the guards burst in. Now they fix it all, and the innkeeper is furious!',
      'Chaos in the tavern! Swings, misses, flying tankards... then the guards walk in. Time to mend the table, while the innkeeper fumes!'],
    // owner 2026-12-22: the event in two parts (split.js): the line of the second part only, when the usual one tells it all
    brawl_end: ['The guards burst in! Now they fix it all, and the innkeeper is furious!', 'Enough! The guards are here, and somebody has to mend that table!'],
    // owner 2026-12-14: the call for eaters ("!join"), then the contest
    pies: ['Hear ye! A pie eating contest in the tavern tomorrow! Want a seat at the table? Comment join, with an exclamation mark in front!', 'Pies, pies, pies! Tomorrow three villagers eat for glory. Comment exclamation mark join to take a seat!'],
    pies_contest: ['A pie eating contest in the tavern! Who can finish the stack first?', 'Three hungry villagers, a mountain of pies, and only one winner!'],
    regatta: ['The regatta! Three boats race down the river to the pier.', 'Row, row, row! A boat race on the river!'],
  },
  // everyday shots (src/render/scene/ambient.js)
  ambient: {
    patrol: ['Up on the walls, the guards keep watch.', 'The castle guards walk their rounds.'],
    sparring: ['In the castle yard, the guards train with sword and shield.', 'Clang! The guards practise in the courtyard.'],
    change: ['On the walls, the changing of the guard.', 'A new guard takes the post up on the walls.'],
    fields: ['Out in the fields, the farmers work the soil.', 'In the fields, the hoes never rest.'],
    wheat: ['The whole village is out in the wheat fields.', 'Many hands make light work in the wheat.'],
    pasture: ['Out on the meadow, the shepherd watches over the flock.', 'The sheep graze in peace beyond the fields.'],
    laundry: ['It is washing day down by the river.', 'Down at the river, the linen is scrubbed and hung to dry.'],
  },
  // two villagers in one shot (src/sim/featured.js): h = the host's job, g = the guest's
  pair: {
    sword: (h, g) => `The ${h} hands a brand new sword to the ${g}.`,
    arrows: (h, g) => `The ${g} collects a fine new bow from the ${h}.`,
    tools: (h, g) => `The ${h} mended a tool for the ${g}.`,
    flour: (h, g) => `The ${g} brings fresh flour to the ${h}.`,
    grain: (h, g) => `The ${g} brings a sheaf of wheat to the ${h}.`,
    fish: (h, g) => `The ${g} brings the catch of the day to the ${h}.`,
    logs: (h, g) => `The ${g} brings a load of logs to the ${h}.`,
    loaf: (h, g) => `The ${g} stops by the ${h} for fresh bread.`,
    tankard: (h, g) => `The ${g} drops by the ${h} for a drink.`,
    fishbuy: (h, g) => `The ${g} buys a fresh fish from the ${h}.`,
    cabbage: (h, g) => `The ${g} picks up a cabbage from the ${h}.`,
    sheaf: (h, g) => `The ${g} picks up a sheaf of wheat from the ${h}.`,
    sack: (h, g) => `The ${g} collects a sack of flour from the ${h}.`,
    chat: (h, g) => `The ${g} drops by for a chat with the ${h}.`,
  },
  tavern: ['Meanwhile, the tavern is full tonight!', 'Over at the tavern, the mugs are full!', 'At the tavern, the cider is flowing!'],
  church: { chapel: ['In the chapel, the villagers pray for the kingdom.', 'The chapel pews are full today!'], cathedral: ['Under the great vaults, the cathedral is full!', 'The bishop blesses a full cathedral.'] },
  // owner 2026-10-23: more lines about building, the narrator repeated himself too often
  houses1: ['A new house rises along the road.', 'Builders finished a fresh new home.', 'One more family gets a roof over their heads.', 'Another home joins the street.'],
  houses: [(n) => `${n} new houses rise along the roads.`, (n) => `Builders raised ${n} new homes.`, (n) => `${n} more families move into new homes.`, (n) => `The streets fill up with ${n} new houses.`],
  rebuilt: [(n) => `${n === 1 ? 'An old ruin was' : `${n} old ruins were`} rebuilt.`],
  raised: [(n) => `Inside the walls, ${n === 1 ? 'a house grows' : `${n} houses grow`} a new storey.`, () => 'No room left? The town builds upward!',
    (n) => `Up go the roofs: ${n === 1 ? 'a house gains' : `${n} houses gain`} another floor.`, () => 'Short of land, the town grows taller.', () => 'The houses grow taller!'],
  abandoned: [(n) => `${n === 1 ? 'One house stands' : `${n} houses stand`} empty now.`],
  ruined: [(n) => `${n === 1 ? 'An abandoned house has' : `${n} abandoned houses have`} fallen into ruin.`],
  unlocked: [(b) => `The kingdom has grown enough for ${b}!`, (b) => `Hear ye! Work begins on ${b}!`, (b) => `The builders break ground for ${b}.`,
    (b) => `Stone and timber arrive: ${b} is on its way!`, (b) => `Today the first stone is laid for ${b}.`, (b) => `Scaffolding goes up for ${b}.`,
    (b) => `The masons start work on ${b}.`, (b) => `By royal decree, ${b} will be built!`, (b) => `Work begins on ${b}!`, (b) => `Up goes ${b}!`],
  completed: [(b) => `${cap(b)} is finally complete!`, (b) => `${cap(b)} opens its doors today!`, (b) => `The last stone is set: ${b} is done!`,
    (b) => `The scaffolding comes down from ${b}.`, (b) => `${cap(b)} stands finished at last.`, (b) => `The builders put down their tools: ${b} is ready!`, (b) => `${cap(b)} is done!`],
  // buildings with a plural name (the Baths, the Beehives; owner 2026-11-07: they were told "the fields are ready to sow")
  completedPlural: [(b) => `${cap(b)} are finally complete!`, (b) => `${cap(b)} open today!`, (b) => `The scaffolding comes down from ${b}.`,
    (b) => `The builders put down their tools: ${b} are ready!`],
  // the Engineers' Workshop, begun by the scholars who solved the King's riddle (owner 2026-11-07)
  workshop: ['The new Engineers break ground for their workshop!', 'And the new Engineers begin their very own workshop!'],
  progress: [(b, p) => `${cap(b)} is ${p} percent built.`, (b, p) => `Work on ${b} goes on: ${p} percent done.`, (b, p) => `${cap(b)} is rising, ${p} percent so far.`],
  milestone: [(m) => `We passed ${m} villagers!`],
  goal: [(n, g) => `${n} more villagers until ${g}.`, (n, g) => `Just ${n} more villagers and ${g}.`],
  cta: ['Subscribe to become a villager.', 'Subscribe, and you move in tomorrow.', 'Subscribe to claim your house in the kingdom.'],
  weather: { clear: 'The sun shines over the walls.', cloudy: 'Grey clouds drift over the towers.', fog: 'A thick fog rolls over the moat.', rain: 'Rain drums on every rooftop.', snow: 'Snow settles softly on the roofs.' },
  events: {
    spotlight: (e) => `Meanwhile, our ${JOBS[e.job].label.toLowerCase()} ${e.activity}.`,
    festival: (e) => `Tonight the villagers celebrate ${e.name}!`,
    harvest: () => 'The farmers bring in a golden harvest.',
    fieldwork: () => 'Out in the fields, the farmers are hard at work.',
    market_day: () => 'It is market day, and the square is buzzing.',
    trade: (e) => `Traders arrived from ${e.from} with ${e.goods}.`,
    weather_story: (e) => ({ rain: 'Everyone hurries home through the rain.', snow: 'Children build a snowman by the well.', fog: 'Lanterns glow through the fog.' })[e.weather] || '',
    empty: () => 'The castle waits for its very first villager.',
  },
};

// owner 2026-11-25: every story cue has its payoff (src/audio/lines.js PAYOFF); the pools that take turns from 2026-11-26
export const STORY_CUES = Object.keys(L.story).filter((k) => !k.includes('@') && !k.endsWith('_end')); // (the lines of one version of a story aside)
export const BASE_POOLS = { open: L.open, comment: L.comment, cta: L.cta, goal: L.goal, tavern: L.tavern, church: L.church, weather: L.weather };

/**
 * Owner 2026-12-21: the line of a story told again is never the one of the last time. The pool of its version when it has one
 * ('rebel@1': the second scene of VERSIONS in src/sim/stories.js), else the story's own; in turn by how many times it was told.
 */
// the pools whose second line was the one said the last time before the count (2026-12-21): the next time starts from the first
const SAID_SECOND = { line: ['crusade', 'royal_feast', 'royal_leave', 'flood_recede', 'ship_leave', 'ship_unload'], payoff: ['vote', 'news', 'crusade'] };
export function storyLine(pools, story) {
  const cue = storyCue(story), v = versionOf(story), of = VERSIONS[story.id] || 1;
  const own = pools[`${cue}@${v}`];
  const pool = own || (story.court && pools[`${cue}_court`]) || pools[cue] || pools[story.id];
  const from = (pools === PAYOFF ? SAID_SECOND.payoff : SAID_SECOND.line).includes(cue) ? 1 : 0;
  return pool[((own ? Math.floor(story.nth / of) : story.nth) + from) % pool.length];
}

const OVER_EN = { chicken: 'a runaway chicken', goat: 'a stubborn goat', cabbage: 'the last cabbage' };
function plural(j) { return j.endsWith('man') ? j.slice(0, -3) + 'men' : j + 's'; }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
const words = (s) => s.split(/\s+/).filter(Boolean).length;

/**
 * @returns {{ sentences: {text:string, role:string}[], text: string, words: number }}
 */
function trialVerdict(e) {
  const sentence = e.sentence ? ` The sentence: ${TRIAL_SENTENCES[e.sentence]}.` : '';
  const { accused: a, accuser: b } = e.likes || {};
  if (e.outcome === 'dismissed') return 'The verdict... but neither of them came to court! The Judge dismisses the case.';
  if (a === null) return `The verdict... the accused never came to court: guilty!${sentence}`;
  if (b === null) return 'The verdict... the accuser never came to court: innocent! The accused walks free.';
  const n = (x) => `${x} like${x === 1 ? '' : 's'}`;
  return e.guilty ? `The verdict! The accuser's comment got ${n(b)}, the accused's ${n(a)}: guilty!${sentence}`
    : `The verdict! The accused's comment got ${n(a)}, the accuser's ${n(b)}: innocent! The accused walks free.`;
}

/** What is said over the apprentice `id`, who waits for a trade: when it comes, counted over every apprentice waiting for that goal, the longest way first; null if it is not known. */
export function apprenticeLines(state, id) {
  const wants = state.names?.[id]?.wants, wait = wants && waitingList(state).find((w) => w.tier === tierOfJob(wants)?.id);
  if (!wait) return null;
  const at = wait.at.toLocaleString('en-US'), job = (JOBS[wants]?.label ?? wants).toLowerCase();
  const head = `${wait.count === 1 ? 'One apprentice waits' : `${wait.count} apprentices wait`} for ${BUILDINGS[goalBuilding(wait.tier)].label}`;
  const short = `${head}, at ${at} subscribers.`;
  return [wait.gold ? `${head}: ${at} subscribers, or ${wait.gold.toLocaleString('en-US')} gold in the Treasury.` : short, short, `The ${job} comes at ${at}!`, `${cap(job.replace(/y$/, 'ie') + 's')} at ${at}!`];
}

export function buildScript(state, diff, options = {}) {
  const script = dayScript(state, diff, options);
  return diff.problem ? openOnProblem(script, diff.problem.line) : script;
}

/**
 * Owner 2026-12-18: the day's problem is the first thing said (src/sim/problem.js). In the usual script it is the 'hook' line already; in the
 * stories with a script of their own it comes before the first line, which is kept (without its "Day N.") only when it ends before the
 * second one: the others keep their times.
 */
function openOnProblem(script, line) {
  const [first, second] = script.sentences;
  if (first.role === 'hook') return script;
  const text = first.text.replace(/^Day \d+\. /, ''), at = Math.round((0.35 + spokenLength(line) + 0.5) * 100) / 100;
  const fits = at + spokenLength(text) + 0.2 <= (second?.at ?? Infinity);
  const sentences = [{ ...first, text: line, role: 'hook', at: 0 }, ...(fits ? [{ ...first, text, role: 'story', at }] : []), ...script.sentences.slice(1)];
  const all = sentences.map((s) => s.text).join(' ');
  return { sentences, text: all, words: words(all) };
}

// owner 2026-12-22: "comment join, with an exclamation mark in front" is said as "comment exclamation mark join": shorter, and the
// caption shows "!join" (captionPhrases in tts/index.js)
const shortCall = (text) => text.replace(/\b(comment) (\w+), with an exclamation mark in front/gi, '$1 exclamation mark $2');

// a caravan that does not open the video and lasts a couple of seconds (timeline.js `arrange`, owner 2026-12-22)
const smallCaravan = (shots) => shots.some((c) => c.kind === 'caravan' && c.t0 > 0 && c.t1 - c.t0 < 3);

/**
 * Owner 2026-12-22: how long (seconds) the event's shot must last when it opens the video whole: the day's problem, then its line,
 * both heard over it. Before, a line of 4-6 s after the problem ran over the next shot (2026-12-20: the contest over the caravan).
 */
export function leadSeconds(diff) {
  const cue = storyCue(diff.story), own = VERSIONS[diff.story.id] ? L.story[`${cue}@${versionOf(diff.story)}`] : null;
  const pool = own || (diff.story.court && L.story[`${cue}_court`]) || L.story[cue] || L.story[diff.story.id];
  if (!pool || !diff.problem) return 0;
  const all = diff.story.nth === undefined ? pool : [storyLine(L.story, diff.story)];
  const line = Math.max(...all.map((f) => shortCall(typeof f === 'function' ? f(diff.story) : f).split(' | ').reduce((t, x, i) => t + spokenLength(x) + (i ? GAP + BREATH : 0), 0)));
  return Math.round((FIRST + spokenLength(diff.problem.line) + GAP + line + 0.3) * 10) / 10;
}

function dayScript(state, diff, { seed = state.seed, shots = [] } = {}) {
  const r = rng(seed, 'narration', diff.date, 'en'); // 'en' keeps the draws of the days already published
  const pick = (a) => r.pick(a);
  if (diff.story?.id === 'raid') return raidScript(state, diff, pick);
  if (diff.story?.id === 'ambush') return ambushScript(diff, pick);
  if (['football', 'guild', 'treasure', 'smugglers', 'falconer', 'lesson'].includes(diff.story?.id) && EVENT_LINES[diff.story.id]?.[stepKey(diff.story)]) return eventScript(diff, pick);
  if (diff.story?.id === 'joust' && diff.story.step === 'results' && diff.story.rounds) return grandJoustScript(diff);
  if (diff.story?.id === 'dayinlife') return dayInLifeScript(diff);
  if (diff.story?.id === 'escape' || diff.story?.id === 'eclipse' || (diff.story?.id === 'crusade' && ['quest', 'home'].includes(diff.story.step))) return takeoverScript(diff, pick);
  // never the same line twice in one video (two buildings begun the same day)
  const said = new Set();
  const fresh = (a) => { const free = a.filter((f) => !said.has(f)), x = r.pick(free.length ? free : a); said.add(x); return x; };
  const bname = (id) => BUILDINGS[id].label;
  const job = (j) => (JOBS[j]?.label ?? j).toLowerCase();
  const S = []; // {text, role, priority} lower priority dropped first when too long
  // about: the job it names; building: the building it names (it waits for that building's shot)
  // alts: the other lines that say the same; a shorter one is taken when the line would not fit its shot (fitShots)
  const add = (text, role, priority, about = null, building = null, alts = null) => text && S.push({ text: diff.pace ? shortCall(text) : text, role, priority, job: about, building, alts });
  const line = (f, args) => (typeof f === 'function' ? f(...args) : f);
  // a line picked from a list of templates, with the others as alts
  const addT = (list, args, role, priority, about = null, building = null, choose = pick) => add(line(choose(list), args), role, priority, about, building, list.map((f) => line(f, args)));
  // owner 2026-11-25 (src/audio/rotation.js): from NARRATION_FROM at most 2 routine lines a day, in turn, each wording from
  // its pool in turn by day, and the freed words go to what is on screen
  const v2 = diff.date >= NARRATION_FROM;
  const say = v2 ? routineRoles(diff) : null;
  // (owner 2026-12-21: a story with its turn takes the payoff of its turn, never the one of the time before)
  const payoff = v2 && diff.story && PAYOFF[storyCue(diff.story)] ? (diff.story.nth === undefined ? PAYOFF[storyCue(diff.story)] : [storyLine(PAYOFF, diff.story)]) : null;
  // with no payoff to say over the wide shot, the goal takes the place of the second routine line (never silence there)
  if (v2 && !payoff && diff.next && !say.has('goal')) { say.delete([...say].at(-1)); say.add('goal'); }
  const addR = (pool, args, role, priority, k, about = null) => {
    // no other wording as an alt: a shorter one taken to fit a shot came back the next day ("90 to go" two days running)
    add(line(turn(pool, diff.day, k), args), role, priority, about, null, null);
  };

  // owner 2026-12-02: the first thing said tells a new viewer what the kingdom is (lines.js HOOK_LINES, in turn by day)
  if (diff.problem) add(diff.problem.line, 'hook', 10); // owner 2026-12-18: the day's problem in its place
  else if (diff.date >= HOOK_LINE_FROM) add(turn(HOOK_LINES, diff.day), 'hook', 10);
  if (!v2) addT(L.open, [diff], 'open', 9);
  else if (say.has('open')) addR([...L.open, ...MORE.open], [diff], 'open', 9, 0);
  const d = diff.delta;
  // on caravan days the counter already shows "+N villagers" and the caravan sentence says it: the
  // opening stays short enough to end with the caravan shot (4.5 s)
  if ((diff.named || []).length && d >= 0) { /* no delta sentence */ }
  else if (v2 && d >= 0 && !say.has('newcomers')) { /* routine: not today */ }
  else if (d === 1) add(pick(L.up1), 'delta', 10);
  else if (d > 1) add(pick(L.up)(d.toLocaleString('en-US')), 'delta', 10);
  else if (d === -1) add(pick(L.down1), 'delta', 10);
  else if (d < -1) add(pick(L.down)((-d).toLocaleString('en-US')), 'delta', 10);
  else add(pick(L.same), 'delta', 10);

  // villagers named by commenters today are welcomed by job; otherwise up to two newcomers (special jobs first)
  if ((diff.named || []).length && !v2) addT(L.caravan, [diff.named.length], 'caravan', 9);
  else if (diff.pace && smallCaravan(shots)) addR(CARAVAN_SHORT, [], 'caravan', 9, 4); // (2 s of it: the shortest lines)
  else if ((diff.named || []).length) {
    addR(say.has('newcomers') ? L.caravan : CARAVAN_QUIET, [diff.named.length], 'caravan', 9, 4);
    if (diff.pace) S.at(-1).alts = [turn(CARAVAN_SHORT, diff.day, 4)]; // (after the problem and the day there may be a second left: day 72 told of the ox over the adviser)
  }
  const granted = (diff.requests || []).filter((q) => q.granted), waiting = (diff.requests || []).filter((q) => !q.granted);
  // the villagers the video shows at work (src/sim/featured.js): the narrator only names jobs on screen
  // (hosts and the guests who visit them)
  const featured = diff.featured ? featuredPeople(diff.featured) : null;
  const onScreen = new Set((featured || []).map((f) => f.job));
  const g0 = granted.find((q) => onScreen.has(q.job)) || granted[0];
  // from NARRATION_FROM the request is said over the villager who got it, only when that villager is on screen
  const people = (diff.featured || []).flatMap((f) => [f, f.with].filter(Boolean));
  const grantedIds = new Set(granted.map((q) => q.id));
  const wished = v2 && people.find((p) => grantedIds.has(p.id));
  if (!v2 && granted.length) add(pick(L.granted)(granted.length, job(g0.job)), 'requests', 9, g0.job);
  if (wished) addR(WISH, [job(wished.job)], 'requests', 9, 5, wished.job);
  if (!v2 && waiting.length) add(pick(L.apprentice)(waiting.length), 'requests', 6);
  // owner 2026-12-02, the waiting list: an apprentice on screen (asked today, or shown for a complaint) hears when the trade
  // arrives, counted over every apprentice waiting for that goal (waitingList in requests.js)
  const app = v2 && people.find((p) => p.job === 'apprentice' && state.names?.[p.id]?.wants);
  const wait = app && waitingList(state).find((w) => w.tier === tierOfJob(state.names[app.id].wants)?.id);
  if (wait) {
    const [long, short, tiny, tiniest] = apprenticeLines(state, app.id);
    // an apprentice's shot (its cue) carries the job they want, not 'apprentice' (timeline.js sceneJob): the line waits for it
    add(long, 'requests', 8, state.names[app.id].wants, null, [long, short, tiny, tiniest]);
  }
  else if (v2 && waiting.length && people.some((p) => p.job === 'apprentice')) {
    const a = people.find((p) => p.job === 'apprentice');
    add(pick(L.apprentice)(waiting.length), 'requests', 6, state.names?.[a.id]?.wants || 'apprentice');
  }
  if ((diff.promoted || []).length) add(pick(L.promoted)(job(diff.promoted[0].job)), 'requests', 8, diff.promoted[0].job);
  const welcomed = featured ? (diff.named || []).filter((v) => featured.some((f) => f.today && f.job === v.job)) : (diff.named || []).slice(0, 3);
  // one welcome per shot: the host named today, else the guest (two welcomes over one shot ran into the next shots)
  const byJob = featured ? (diff.featured || []).map((f) => (f.today ? f.job : f.with?.today ? f.with.job : null)).filter(Boolean).slice(0, 2)
    : [...new Set(welcomed.map((v) => v.job))].slice(0, 2);
  byJob.forEach((j, i) => {
    const n = welcomed.filter((v) => v.job === j).length;
    const text = n > 1 ? `Welcome our ${n === 2 ? 'two' : 'three'} new ${plural(job(j))}!` : pick(L.welcome)({ job: job(j) });
    add(text, 'person', 9 - i, j);
  });
  // two villagers together: what happens between them (the shot is the host's)
  for (const f of (diff.featured || []).filter((x) => x.pair).slice(0, 2)) {
    const key = f.pair === 'visit' ? ({ fish: 'fishbuy' })[visitItem(f.job)] || visitItem(f.job) || 'chat' : f.pair;
    if (L.pair[key]) add(L.pair[key](job(f.job), job(f.with.job)), 'pair', 7, f.job);
  }
  // what each villager on screen is doing (src/audio/lines.js WORK), over their shot
  if (v2) for (const f of diff.featured || []) {
    if (wait && f.job === 'apprentice') continue; // the waiting line is said over the apprentice (owner 2026-12-02)
    const v = diff.scenes?.variants?.[f.id];
    const pool = (v && WORK[`${f.job}:${v}`]) || WORK[f.job] || WORK[mergedJob(f.job)];
    if (pool) addR(pool, [], 'work', 6, f.id, f.job);
    // a second line over a long shot (fitShots drops it when the shot has no time left for it)
    if (WORK_THEN[`${f.job}:${v}`]) addR(WORK_THEN[`${f.job}:${v}`], [], 'work', 3, f.id, f.job);
    else if (pool?.length > 1) addR(pool, [], 'work', 3, f.id + 1, f.job);
  }
  if (!(diff.named || []).length) {
    const special = diff.added.filter((v) => !['farmer', 'peasant'].includes(v.job));
    const shown = [...special, ...diff.added.filter((v) => !special.includes(v))].slice(0, special.length ? 2 : 1);
    shown.forEach((v, i) => add(pick(L.person)({ job: job(v.job) }), 'person', 6 - i, v.job));
  }
  const storyLines = diff.pace && splitOf(diff.story) && L.story[`${storyCue(diff.story)}_end`] || diff.story && ((diff.story.court && L.story[`${storyCue(diff.story)}_court`]) || L.story[storyCue(diff.story)] || L.story[diff.story.id]);
  if (storyLines) { const f = diff.story.nth === undefined || storyLines === L.story[`${storyCue(diff.story)}_end`] ? pick(storyLines) : storyLine(L.story, diff.story); (typeof f === 'function' ? f(diff.story) : f).split(' | ').forEach((x, i) => { add(x, 'story', 9); if (i) S.at(-1).pause = BREATH; }); }
  // (day 71, 2026-12-25) the first part of an event has a short word of its own after the problem: two seconds without a voice at the very start
  if (diff.pace && splitOf(diff.story) && FIRST_PART[storyCue(diff.story)]) { const n = S.length; add(line(pick(FIRST_PART[storyCue(diff.story)]), [diff.story]), 'story', 9); if (S.length > n) S.at(-1).at = 2.35; }
  if (diff.story?.id === 'noble') add(pick(L.story.noble_manor), 'story', 9); // over the manor's shot
  if (diff.story?.id === 'pardon') add(pick(L.story.pardon_gold), 'story', 9); // over the gold's shot
  if (diff.story?.id === 'explore') add(L.story.explore_map[0](diff.story), 'story', 9); // over the map's shot
  // owner 2026-12-02, trade levels: over the shot of a level bought with gold, the trade and the new piece (never the name)
  for (const lv of diff.levels || []) {
    const p = pieceName(lv.job, lv.level);
    // (owner 2026-12-14: a guard's new rank, "A guard is now a Sergeant: a red plume!")
    const rank = rankOf(lv.job, lv.level);
    if (p && add(rank ? `A guard is now a${/^[AEIOU]/.test(rank) ? 'n' : ''} ${rank}: ${p}!` : `A ${job(lv.job)} reaches level ${lv.level}: ${p}!`, 'level', 8, null, null,
      [rank ? `${rank}: ${p}!` : `Level ${lv.level}: ${p}!`])) S[S.length - 1].levelJob = lv.job;
    // (day 73: the crow on the new Spearman's helmet was told by nobody) how that shot goes on, when there is time left in it
    const seen = shots.find((c) => c.kind === 'villager' && c.level && c.job === lv.job), then = seen && WORK_THEN[`${lv.job}:${seen.variant}`];
    if (p && then) { addR(then, [], 'work', 4, 5); S.at(-1).over = seen.id; }
  }
  // the tavern interior is shown on these days (see makePlan in src/render/scene/timeline.js)
  // shots: the renderer's shot plan, when known (an everyday shot gets a short line)
  const amb = shots.find((c) => c.kind === 'ambient');
  if (amb && L.ambient[amb.id]) addT(L.ambient[amb.id], [], 'ambient', 4); // the other line as an alt (a shorter one fits)
  const tavernToday = diff.scenes ? diff.scenes.tavern : tavernScene(state);
  const act0 = v2 && MORE.act[diff.scenes?.act], out = diff.pace && shots.length > 0 && !shots.some((c) => c.kind === 'tavern' || c.kind === 'church');
  const act = out ? null : act0, told = !!act0;
  if (act) {
    const [when, ends] = ACT_END[diff.scenes.act], role = tavernToday ? 'tavern' : 'church';
    add(act[0], role, 6);
    add(act[1], role, 3); S.at(-1).until = when; // when there is time for it before the end
    addR(ends, [], role, 5, 7); S.at(-1).when = when; // said when it happens (sentenceCues)
  }
  else if (out) { /* the tavern or the church has no shot today */ }
  else if (tavernToday && !v2) add(pick(L.tavern), 'tavern', 6);
  else if (tavernToday) addR([...L.tavern, ...MORE.tavern], [], 'tavern', 6, 6);
  if (told) { /* (told above, or its shot left out: `arrange` in timeline.js) */ } else if (diff.scenes?.church && !v2) add(pick(L.church[diff.scenes.church]), 'church', 6);
  else if (diff.scenes?.church && !(diff.pace && shots.length && !shots.some((c) => c.kind === 'church'))) addR([...L.church[diff.scenes.church], ...MORE.church[diff.scenes.church]], [], 'church', 6, 7);
  const nb = diff.housesBuilt.length;
  if (nb === 1) addT(L.houses1, [], 'houses', 5);
  else if (nb > 1) addT(L.houses, [nb.toLocaleString('en-US')], 'houses', 5);
  if (diff.housesRebuilt.length) add(pick(L.rebuilt)(diff.housesRebuilt.length), 'rebuilt', 5);
  // the raised house has its own shot: its sentence is kept, or the narrator is silent over it
  if (diff.housesRaised?.length) addT(L.raised, [diff.housesRaised.length], 'raised', shots.some((c) => c.raised) ? 8 : 7);
  for (const b of diff.buildingsStarted.slice(0, 2)) {
    if (b === 'engineer_workshop' && diff.story?.workshop) {
      // (after the answer, the workshop is the last shot before the wide one, whose goal is long: a short line that begins over the winners. Day 74:
      // there was no time for the long one, and the narrator was silent for two seconds)
      const after = diff.pace && shots.find((c) => c.kind === 'building' && c.id === b && c.t0 > 20);
      if (after) { add('And now, their own workshop!', 'unlocked', 8, null, b); S.at(-1).at = Math.round((after.t0 - 0.45) * 100) / 100; } else add(pick(L.workshop), 'unlocked', 8, null, b);
    }
    else addT(L.unlocked, [bname(b)], 'unlocked', 8, null, b, fresh);
  }
  for (const b of diff.buildingsCompleted.slice(0, 2)) {
    if (b === 'fields') add('The fields are ready to sow!', 'completed', 8, null, b);
    // a building the Treasury paid for (owner 2026-12-01): who paid for it, not how it was built
    else if (state.patrons?.[b]) add(`${cap(bname(b))} opens! Paid for by ${state.patrons[b].givers} ${state.patrons[b].givers === 1 ? 'villager' : 'villagers'}. Read the patron's name!`, 'completed', 8, null, b);
    else addT(BUILDINGS[b].plural ? L.completedPlural : L.completed, [bname(b)], 'completed', 8, null, b, fresh);
  }
  if (diff.housesAbandoned.length) add(pick(L.abandoned)(diff.housesAbandoned.length), 'abandoned', 7);
  if (diff.housesRuined.length) add(pick(L.ruined)(diff.housesRuined.length), 'ruined', 7);
  const milestone = diff.events.filter((e) => e.type === 'milestone').at(-1); // the biggest one passed today
  if (milestone) add(pick(L.milestone)(milestone.value.toLocaleString('en-US')), 'milestone', 7);
  const story = !diff.story && diff.events.find((e) => L.events[e.type]); // a story event replaces the flavor line
  if (story) add(L.events[story.type](story), 'event', 4);
  const prog = diff.events.find((e) => e.type === 'construction' && !diff.buildingsStarted.includes(e.building));
  if (prog) addT(L.progress, [bname(prog.building), Math.round(prog.progress * 100)], 'progress', 3);
  if (!v2) add(L.weather[diff.weather], 'weather', 2);
  else if (L.weather[diff.weather]) addR([L.weather[diff.weather], ...MORE.weather[diff.weather]], [], 'weather', 2, 8);
  if (diff.next && !v2) {
    addT(L.goal, [diff.next.remaining.toLocaleString('en-US'), diff.next.goal], 'goal', 8); // (the other way as an alt: startsEarly)
  }
  if (v2 && diff.next && say.has('goal')) addR([...L.goal, ...MORE.goal], [diff.next.remaining.toLocaleString('en-US'), diff.next.goal], 'goal', 8, 3);
  else if (v2 && payoff) addR(payoff, [], 'payoff', 8, 10); // how the day's story ended, over the wide shot
  if (!v2) addT(L.cta, [], 'cta', 10);
  else addR([...L.cta, ...MORE.cta], [], 'cta', 10, 2);
  if (!v2) addT(L.comment, [], 'comment', 7);
  // (no shot of its own: it fills a silence; anchored to the tavern it was moved into an earlier gap, then waited there)
  // owner 2026-12-01: while the Treasury saves for a goal, the comment line on its days tells how to give (the coin card)
  else if (say.has('comment') && diff.treasury) { addR(TREASURY_LINES, [bname(diff.treasury.building)], 'comment', 7, 1); S.at(-1).free = true; }
  else if (say.has('comment')) { addR([...L.comment, ...MORE.comment], [], 'comment', 7, 1); S.at(-1).free = true; }
  if (!v2 && S.reduce((n, x) => n + words(x.text), 0) < 60) {
    const pop = state.subscriberCount.toLocaleString('en-US');
    add(`The kingdom now counts ${pop} souls.`, 'weather', 2);
  }

  // fit to ~60-75 words: drop the lowest-priority sentences until short enough
  // same order as the shots: caravan, new buildings, villagers at work, then the rest
  // the comment invitation comes with the named villagers (tavern), so the goal and the call to action keep the end
  const order = ['hook', 'open', 'delta', 'caravan', 'story', 'level', 'completed', 'unlocked', 'raised', 'requests', 'count', 'person', 'work', 'pair', 'ambient', 'tavern', 'church', 'comment', 'houses', 'rebuilt', 'abandoned', 'ruined', 'milestone', 'event', 'progress', 'weather', 'payoff', 'goal', 'cta'];
  const must = v2 ? MUST_V2 : MUST;
  S.sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role));
  // between equals, a sentence about a shot of its own stays (it fills that shot)
  const own = new Set(shots.length ? S.filter((s, i) => sentenceAnchors(S, shots)[i] !== null && !(s.role in FIXED_AT)) : []);
  // with the shot plan known, the sentences follow the shots they wait for: a sentence about a later shot
  // spoken first leaves the narrator silent until that shot (day 2026-10-22: "64 job requests" waited for
  // the third villager over the raised house). A sentence with no shot stays after the one before it.
  // a video that opens on its strongest shot (owner 2026-11-10, diff.scenes.opening): the line about that shot is the first
  // thing said, the day and the numbers come right after it
  if (shots.length) {
    const at = sentenceAnchors(S, shots);
    let key = coldOpen(shots) ? shots[0].t0 + 0.3 : 0;
    const keyed = S.map((s, i) => ({ s, i, k: (key = at[i] ?? key) }));
    keyed.sort((a, b) => a.k - b.k || a.i - b.i);
    S.splice(0, S.length, ...keyed.map((x) => x.s));
    fitShots(S, shots, r, must);
  }
  // owner 2026-11-13: day 29 lost the shepherd's line over the pasture shot to the word count (76 words) and the narrator was
  // silent for 5 s. With the shot plan known, fitShots has already made every line fit its time, so the count goes to 85,
  // and the lines with no shot of their own go before a line that is the only one over its shot
  const total = () => S.reduce((n, s) => n + words(s.text), 0);
  while (total() > (shots.length ? 85 : 68)) {
    // (day 73, 2026-12-28: the goal went first, and the wide shot had no voice for three seconds)
    const victim = S.filter((s) => !shots.length || !must.has(s.role)).sort((a, b) => (shots.length ? own.has(a) - own.has(b) : 0) || a.priority - b.priority || own.has(a) - own.has(b))[0];
    if (!victim || victim.priority >= 9) break;
    S.splice(S.indexOf(victim), 1);
  }
  // owner 2026-11-22: day 38's preview heard the shepherd 1.3 s and the bishop 1.8 s before their shots. The script was too
  // long for its shots, and the voice (`schedule` in src/audio/tts/index.js) pulls lines forward so the rest fits in the
  // video. First the shorter way of saying a line (the lowest priority first), then lines are dropped, those with no shot of
  // their own first (the lowest priority first), until every line that waits for its shot can start with it
  if (shots.length) {
    // (day 71, 2026-12-25: only the lines from the early one on take its time. The lines before it were dropped too, all of
    // them, for nothing: the narrator was silent from 2 to 14 s)
    for (const s of [...S].sort((a, b) => a.priority - b.priority)) {
      const early = earlyLine(S, shots);
      if (early < 0) break;
      if (S.indexOf(s) < early) continue;
      const short = (s.alts || []).filter((a) => !S.some((o) => o.text === a)).reduce((x, y) => (spokenLength(y) < spokenLength(x) ? y : x), s.text);
      s.text = short;
    }
    for (let early; (early = earlyLine(S, shots)) >= 0;) {
      const at = sentenceAnchors(S, shots);
      const anchored = new Set(S.filter((_, i) => at[i] !== null));
      const victim = S.filter((s, i) => i >= early && !must.has(s.role) && s.priority < 9).sort((a, b) => anchored.has(a) - anchored.has(b) || a.priority - b.priority)[0];
      if (!victim) break;
      S.splice(S.indexOf(victim), 1);
    }
  }
  if (shots.length) closeGap(S, shots);
  const text = S.map((s) => s.text).join(' ');
  return { sentences: S.map(({ text, role, priority, job: about, building, free, levelJob, when, until, at, over, pause }) => ({ text, role, ...(must.has(role) ? {} : { spare: priority }), ...(over !== undefined ? { over } : {}), ...(pause ? { pause } : {}), ...(about ? { job: about } : {}), ...(building ? { building } : {}), ...(free ? { free } : {}), ...(levelJob ? { levelJob } : {}), ...(when ? { when } : {}), ...(until ? { until } : {}), ...(at !== undefined ? { at } : {}) })), text, words: words(text) };
}

/**
 * The night raid (owner 2026-10-30): its own script, each line at a fixed time over its shot (`at`, video seconds; the
 * shots in RAID_SHOTS, src/render/scene/stories/raid.js). Names are never read aloud: the guard first to the gate and the
 * owner of the burning house are on screen when the narrator talks of them. The second day ends as usual (goal, call to
 * action).
 */
function raidScript(state, diff, pick) {
  const e = diff.story, n = (x) => Number(x || 0).toLocaleString('en-US');
  const side = { east: 'eastern', west: 'western', south: 'southern' }[e.gate?.side] || 'northern', five = ['One', 'Two', 'Three', 'Four', 'Five'][(e.guards || []).length - 1] || 'Five';
  // owner 2026-12-21: the second raid, the trap at the gate (raidTrap.js)
  const lines = e.trap && e.step === 'rescue' ? [
    [`Day ${diff.day}. They broke the gate, so they mend it.`, 0.4],
    ['No breakfast until it is done!', 3.1],
    [`${five} guards follow the chief's footprints to his camp.`, 5.3],
    ['Hands up! And there is all he ever stole.', 9.2],
    ['Home they come, with the chief and his chests!', 12.4],
    ['The whole town came out to see his face.', 15.4],
    [`Hear ye! The ${side} woods are safe again!`, 19.3],
    ...(diff.next ? [[pick(L.goal)(n(diff.next.remaining), diff.next.goal), FIXED_AT.goal]] : []),
    [pick(L.cta), FIXED_AT.cta],
  ] : e.trap ? [
    ['They came back at midnight.', 0.4],
    [`The same woods. ${n(e.bandits)} of them.`, 2.4],
    ['But this time, the guards were waiting.', 4.7],
    ['A net above. A rope below. Shh...', 7.0],
    ['The ram swings at the gate.', 9.2],
    ['Nobody inside makes a sound.', 11.3],
    ['And the gate opens by itself!', 13.7],
    ['Over they go... and down comes the net!', 15.7],
    ['Caught like herrings!', 18.3],
    ['Not one house burned tonight.', 20.2],
    ['Every bandit, under one net.', 22.4],
    ['Every bandit... but their chief.', 25.1],
    ['Will he be back? Find out tomorrow.', 27.2],
  ] : e.step === 'rescue' ? [
    [`Day ${diff.day}. The morning after the raid, the town starts to rebuild.`, 0.4],
    [`At dawn, ${['one', 'two', 'three', 'four', 'five'][(e.guards || []).length - 1] || 'five'} guards tracked the bandits to their camp.`, 5.3],
    [e.missing ? 'The bandits ran, and the missing villager was free!' : 'The bandits ran for their lives!', 8.9],
    ['The whole town came out to cheer them home.', 12.6],
    // owner 2026-11-13: the return's shot lasts 7 s and was silent for its last 4.5
    ['Bread and ale for the brave guards tonight!', 15.2],
    ['Hear ye! The bandits have fled the kingdom!', 19.3],
    ...(diff.next ? [[pick(L.goal)(n(diff.next.remaining), diff.next.goal), FIXED_AT.goal]] : []),
    [pick(L.cta), FIXED_AT.cta],
  ] : [
    ['They came at midnight.', 0.4],
    [`Bandits from the ${{ east: 'eastern', west: 'western', south: 'southern' }[e.gate?.side] || 'northern'} woods. ${n(e.bandits)} of them.`, 2.3],
    [`Only ${n(e.guardCount)} guards stood between them and ${n(e.population ?? state.subscriberCount)} villagers.`, 6.3],
    ['And one of them was first to the gate.', 9.6],
    [`The ${e.gate?.side || 'east'} gate fell.`, 15.3],
    // owner 2026-11-13: the breach and the burning house were silent for 2 and 4.5 s
    ['They poured into the streets.', 16.5],
    ['Look whose house is burning.', 18.4],
    ['Smoke rose over the rooftops.', 20.7],
    ['By morning, three houses were gone.', 24.4],
    [e.missing ? 'And one villager was missing. Was it you?' : 'And the bandits were gone.', 26.3], // owner 2026-11-07: "Was it you?"
  ];
  const sentences = ownSentences(lines);
  const text = sentences.map((x) => x.text).join(' ');
  return { sentences, text, words: words(text) };
}

/**
 * The ambush in the forest (owner 2026-11-13): its own script, each line at a fixed time over its shot (AMBUSH_SHOTS in
 * src/render/scene/stories/ambush.js). The first day ends on the fight (no goal: a cliffhanger and the call to come back);
 * the second ends as usual (goal, call to action). Names stay on screen, never read aloud.
 */
function ambushScript(diff, pick) {
  const e = diff.story, n = (x) => Number(x || 0).toLocaleString('en-US');
  // owner 2026-12-21: the second ambush, the decoy cart (ambushDecoy.js)
  const lines = e.decoy && e.step === 'rescue' ? [
    [`Day ${diff.day}. Six guards follow the tracks, on tiptoe.`, 0.4],
    ['Shh...', 3.8],
    ["There! The bandits' den, and all they ever stole.", 5.3],
    ['Supper time. Nobody is on watch.', 8.2],
    ['So the guards sent for the cavalry.', 10.4],
    ['Step by step, the ring closes.', 12.7],
    ['Drop your clubs! You are surrounded!', 15.3],
    ['Not one blow was struck.', 17.4],
    ['And the stolen goods ride home.', 19.3],
    ['The forest road is safe again!', 21.4],
    ...(diff.next ? [[pick(L.goal)(n(diff.next.remaining), diff.next.goal), FIXED_AT.goal]] : []),
    [pick(L.cta), FIXED_AT.cta],
  ] : e.decoy ? [
    [`Day ${diff.day}. The kingdom's cart, alone in the forest.`, 0.4],
    ['Not one guard. Or so it looks...', 3.0],
    ['Six of them, under the canvas! And a hen.', 5.0],
    ['Nobody move. Nobody sneeze.', 7.6],
    ['Then the forest goes quiet...', 9.8],
    ['Out they jump!', 11.8],
    ['Nobody to stop them. Easy gold!', 14.1],
    ['Surprise!', 16.2],
    ['Six swords, and one very angry hen!', 17.0],
    [`${n(e.bandits)} bandits, and not one looks back.`, 19.3],
    ['Two of them should have looked ahead.', 21.6],
    ['But they left tracks, deep into the dark woods.', 24.3],
    ['Where do they lead? Find out tomorrow.', 27.2],
  ] : e.step === 'rescue' ? [
    [`Day ${diff.day}. The six guards are still standing. Barely.`, 0.4],
    [`${['No', 'One', 'Two', 'Three', 'Four', 'Five'][e.downed] || n(e.downed)} bandits lie out cold.`, 3.4],
    [`But more come out of the trees. ${n(e.ring)} of them.`, 5.0],
    ['The ring closes in. Back to back, swords up.', 9.6],
    ['Then... a horn! The cavalry of the kingdom!', 13.7],
    ['The merchants made it to town!', 16.3],
    ['The bandits drop their clubs and run!', 18.2],
    ['Saved! Every guard rides home tonight.', 21.1],
    ...(diff.next ? [[pick(L.goal)(n(diff.next.remaining), diff.next.goal), FIXED_AT.goal]] : []),
    [pick(L.cta), FIXED_AT.cta],
  ] : [
    [`Day ${diff.day}. The kingdom's cart, deep in the forest.`, 0.4],
    [`It carries ${e.cargo || 'goods for the kingdom'}.`, 3.5],
    ['Two merchants on the box. Six guards around it.', 5.8],
    ['Then the forest went quiet...', 8.6],
    ['Bandits!', 10.9],
    ['Swords out! Defend the cart!', 12.6],
    ['Steel against clubs, and nobody gives an inch!', 14.4],
    ['Ride! Ride for the town and bring help!', 17.1],
    ['The cart breaks through!', 19.3],
    [`Six guards, against ${n(e.bandits)} bandits.`, 21.6],
    ['And more are coming out of the trees...', 24.3],
    ['Will they hold? Find out tomorrow.', 27.1],
  ];
  const sentences = ownSentences(lines);
  const text = sentences.map((x) => x.text).join(' ');
  return { sentences, text, words: words(text) };
}

/**
 * The Grand Joust (owner 2026-11-01): its own script, each line at the start of its shot (JOUST_SHOTS in
 * src/render/scene/stories/grandjoust.js). Names stay on screen.
 */
function grandJoustScript(diff) {
  const n = diff.story.riders.length, word = { 32: 'Thirty-two', 16: 'Sixteen', 8: 'Eight', 4: 'Four', 2: 'Two' }[n] || String(n);
  const joined = diff.story.joined || 0;
  // owner 2026-11-01 (second look): more lines through the bouts, for the thrill; no call to "!join" at the end (that is
  // the announcement's), the blows at about 6.4, 11.9 and 18.2 s (grandjoust.js)
  // owner 2026-12-21: the second joust, whose bouts end another way (grandjoust.js `twist`)
  const again = versionOf(diff.story) === 1;
  const lines = again ? [
    [`The Grand Joust is back! ${word} riders, one title.`, 0.4],
    [joined ? `${joined === 1 ? 'One of them' : `${joined} of them`} asked to ride. Here they come!` : 'The first bout. Here they come!', 3.9],
    ['Crack! ...Wait, that is the wrong way round!', 6.5],
    ['The semi-final. Hold on tight.', 9.4],
    ['Falling... falling... no! Still in the saddle!', 12.0],
    ['The final. One of these two becomes a Knight.', 14.9],
    ['Here it comes...', 17.2],
    ['Into the hay! It is over!', 18.5],
    ['On one knee... and up again, a Knight!', 21.9],
    ['The kingdom has its new Knight. And somebody is still in the hay.', 25.9],
  ] : [
    [`The Grand Joust! ${word} guards ride for one title.`, 0.4],
    [joined ? `${joined === 1 ? 'One of them' : `${joined} of them`} answered the call. Lances down!` : 'The first round. Lances down!', 3.9],
    ['What a blow! Out of the saddle!', 6.5],
    ['The semi-final! Only four are left.', 9.4],
    ['Crack! Down he goes, into the sand!', 12.0],
    ['The final! The winner becomes a Knight.', 14.9],
    ['One last charge... for glory!', 16.9],
    ['Unhorsed! We have a champion!', 18.5],
    ['Kneel... and rise, a Knight of the kingdom!', 21.9],
    ['Hear the crowd roar! Long live the new Knight!', 25.9],
  ];
  // owner 2026-11-23: 16 or 32 riders (JOUST_SHOTS_BIG: a longer line-up, the bouts from 5 s, the blows at about 7.6 and
  // 12.6 s): the first rounds go by in the bracket, then the last eight ride
  if (n > 8 && again) lines.splice(1, 4, ['Only eight are still in it. Here they come!', 3.2], ['Crack! ...Wait, that is the wrong way round!', 7.7],
    ['The semi-final. Hold on tight.', 10.4], ['Falling... falling... no! Still in the saddle!', 12.7]);
  else if (n > 8) lines.splice(1, 4, ['After the first rounds, only eight are left. Lances down!', 3.2], ['What a blow! Out of the saddle!', 7.7],
    ['The semi-final! Only four are left.', 10.4], ['Crack! Down he goes, into the sand!', 12.7]);
  const sentences = ownSentences(lines);
  const text = sentences.map((x) => x.text).join(' ');
  return { sentences, text, words: words(text) };
}

/**
 * A day in the life (owner 2026-11-01): its own script, one line at the start of each shot (DAY_SHOTS in
 * src/render/scene/stories/dayinlife.js); the last line runs into the first, as the video loops. The name stays on screen.
 */
function dayInLifeScript(diff) {
  // owner 2026-12-21: the second time the scholar is late (dayLate.js)
  const lines = versionOf(diff.story) === 1 ? [
    [`Day ${diff.day}. Inside the head of a scholar who read all night.`, 0.4],
    ['Wait. Is that the bell? We are late!', 4.7],
    ['The doors are closing. Hold them! Hold them!', 8.6],
    ['No running in the halls... mind the books!', 12.7],
    ['Too late.', 15.6],
    ['The whole class is looking. Good morning.', 17.3],
    ['At night, one more page. Just... one...', 21.8],
    ['...and the moon carries us off, until the sun is up again.', 26.2],
  ] : [
    [`Day ${diff.day}. Today we step inside the head of a scholar.`, 0.4],
    ['Morning. Never without a book, not even on the road.', 4.7],
    ['The great doors of the University swing open.', 8.6],
    ['In the halls, everyone is arguing about something.', 12.7],
    ['The lesson begins. Every word goes into the book.', 17.2],
    ['Night falls. One more page by candlelight...', 21.7],
    ['...until the moon becomes the sun, and it all begins again.', 26.2],
  ];
  const sentences = ownSentences(lines);
  const text = sentences.map((x) => x.text).join(' ');
  return { sentences, text, words: words(text) };
}

/**
 * Owner 2026-11-23: the four events that take the whole video (mob football's match, the guild contest, the treasure of the
 * Mine, the smugglers): one script each day, each line at its shot (the SHOTS of each one's file in
 * src/render/scene/stories/). A day that ends on a cliffhanger runs to the end (no goal); the others end with the goal and
 * the call to action. Names stay on screen, never read aloud.
 */
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const EVENT_LINES = {
  // owner 2026-12-14: the Founder's lesson (LESSON_SHOTS in src/render/scene/stories/lesson.js)
  lesson: {
    day: (e, d) => [
      [`Day ${d}. School day! Today's lesson: how our kingdom began.`, 0.4],
      ['Once, there was nothing here but grass. Then the Founder came, and planted a flag.', 4.4],
      ['The Founder built the first hut by hand. Then the first villagers came...', 8.9],
      ['Hey! No sleeping in class!', 12.5],
      ['One subscriber, one villager. And the castle rose. Stop doodling!', 15.9],
      ['And that is how our kingdom began. Write it down!', 19.9],
    ],
    // owner 2026-12-21: the second time, a pupil tells it (lessonGoose.js)
    day2: (e, d) => [
      [`Day ${d}. A lesson so long that the teacher falls asleep.`, 0.4],
      ['So a pupil goes up to tell it. The Founder... and the giant goose!', 4.7],
      ['It stole the flag! Round and round the meadow they ran!', 9.2],
      ['So they built walls. High ones. And the goose is still knocking.', 13.2],
      ['The teacher is awake. What goose?', 17.6],
      ['There was no goose. Back to work, everybody!', 20.2],
    ],
  },
  // owner 2026-12-14: a falconer's day (FALCONER_SHOTS in src/render/scene/stories/falconer.js)
  falconer: {
    day: (e, d) => [
      [`Day ${d}. A day with the falconer. First, the hood comes off...`, 0.4],
      ['...and she is away, up over the trees.', 4.7],
      ['Now see the kingdom through her eyes. Every roof, every road, the castle!', 8.2],
      ['From up here, the whole kingdom fits under one wing.', 13.2],
      ['A whistle, the lure, and down she comes like a stone!', 17.2],
      ['Back on the glove. Good bird.', 20.7],
    ],
    // owner 2026-12-21: the second time, the falcon steals the sausages (falconThief.js)
    day2: (e, d) => [
      [`Day ${d}. The falconer asks for a rabbit. The falcon has other plans.`, 0.4],
      ['In the market, a guard and a nice string of sausages...', 4.7],
      ['Gone! Stop that bird!', 7.2],
      ['Over the roofs she goes, and nobody can catch her.', 8.8],
      ['Lunch, on top of a hat. Come down, please?', 12.9],
      ['No.', 16.6],
      ['And now she comes back. Not to the glove. To the head!', 18.4],
    ],
  },
  football: {
    match: (e, d) => [
      [`Day ${d}. Mob football! Reds against Blues, ten a side.`, 0.4],
      [e.joined ? `${e.joined} of them answered the call.` : 'Here comes the ball!', 2.6],
      ['Everyone piles in. Where is the ball?', 4.3],
      ['There it goes!', 7.4],
      ['And down they go, all of them!', 9.6],
      ['One more run at the goal...', 12.8],
      ['Past the keeper... GOAL!', 15.6],
      [`The ${e.winner === 'blue' ? 'Blues' : 'Reds'} win, ${Math.max(e.score?.red ?? 0, e.score?.blue ?? 0)} to ${Math.min(e.score?.red ?? 0, e.score?.blue ?? 0)}!`, 18.4],
      ['And the losers just laugh it off in the mud.', 20.8],
    ],
    // owner 2026-12-21: the second match, with a pig in it (footballPig.js)
    match2: (e, d) => [
      [`Day ${d}. Reds against Blues. And... a pig?`, 0.4],
      ['The pig has the ball!', 2.7],
      ['Twenty players, and nobody can catch it.', 4.8],
      ['They all dive... got it!', 9.2],
      ['No. They have not.', 11.7],
      ['The ball flies off, over everybody...', 13.7],
      ['With the head! GOAL!', 16.5],
      [`${Math.max(e.score?.red ?? 0, e.score?.blue ?? 0)} to ${Math.min(e.score?.red ?? 0, e.score?.blue ?? 0)} for the ${e.winner === 'blue' ? 'Blues' : 'Reds'}!`, 18.7],
      ['And the scorer gets a nice cold bath.', 20.9],
    ],
  },
  guild: {
    contest: (e, d) => {
      const at = (id) => (e.crafters || []).find((c) => c.id === id);
      const again = e.champion !== undefined && e.champion !== null, kept = again && e.winner === e.champion;
      const rivals = NUM[(e.crafters || []).length - 1] || 'Three';
      // owner 2026-12-21: another contest, other words: the Master defends the title, the winner's piece breaks in the final
      if (again || e.broke) return [
        [again ? `Day ${d}. The Master of the Guild defends the title!` : `Day ${d}. The Guild Contest is back!`, 0.4],
        // (the day's problem may take the first line's place: the Master is named again here)
        [again ? `The Master defends the title against ${rivals.toLowerCase()} rivals!` : `The task: ${e.task || 'something useful'}.`, 3.4],
        [again ? 'Can anyone win?' : 'Who will be the new Master?', 7.0],
        ['The King takes a very close look.', 9.3],
        ['Only two are left!', 12.0],
        ['The final! Faster, faster!', 13.6],
        ...(e.broke ? [[`Oh no! ${guildBreak(at(e.winner)?.job)}`, 15.4], ['Start again! Quick!', 17.0]] : []),
        ['The King has decided.', 18.8],
        [kept ? 'Still the Master of the Guild!' : 'We have a new Master of the Guild!', 20.6],
      ];
      return [
      [`Day ${d}. The Guild Contest, before the King himself.`, 0.4],
      ['Four craftsmen, four trades. The task: ' + (e.task || 'something useful') + '.', 2.4],
      ['Hammers ring, ovens roar, needles fly!', 5.0],
      ['The King looks over every piece...', 9.3],
      ['Two go on to the final!', 12.0],
      ['The final! Twice as fast now!', 13.8],
      ['And the rosette goes to...', 18.8],
      ['the new Master of the Guild!', 20.6],
      ];
    },
  },
  treasure: {
    breach: () => [
      ['Deep in the Mine, the miners dig on.', 0.4],
      ['Then a pick strikes the rock... and it rings hollow.', 5.2],
      ['Stand back!', 10.2],
      ['The wall falls in!', 11.6],
      ['Behind it, an old tunnel. Nobody knew it was there.', 15.3],
      ['Old carvings on the walls...', 21.2],
      ['And a cold draught, from somewhere deep below.', 23.5],
      ['What is down there? Find out tomorrow.', 26.8],
    ],
    tunnel: () => [
      ['The expedition: four miners and a guard.', 0.4],
      ['Down the old steps, lanterns up.', 4.8],
      ['A great cavern, untouched for a thousand years!', 10.2],
      ['Then... a rumble.', 15.2],
      ['Run! The roof is coming down!', 16.8],
      ['Everyone made it. But the way back is gone.', 21.3],
      ['Trapped under the kingdom. Will they find a way out? Find out tomorrow.', 24.4],
    ],
    gold: (e) => [
      ['The oldest miner feels a draught. Air means a way out!', 0.4],
      ['And in a side chamber... an old iron chest.', 4.8],
      ['Gold! Hundreds of old coins!', 7.6],
      ['Now dig upward... Daylight!', 10.3],
      [`${Number(e.coins || 500).toLocaleString('en-US')} gold coins for the kingdom! The whole town cheers the crew home.`, 15.3],
    ],
    // owner 2026-12-21: the second time the Mine is under water (treasureLake.js)
    breach2: () => [
      ['Somewhere in the Mine... drip. Drip. Drip.', 0.4],
      ['Did you hear that?', 3.7],
      ['The rock bursts! Water, everywhere!', 6.6],
      ['Plug it! With a board! With a helmet!', 10.2],
      ['It is not working.', 12.8],
      ['And there goes the wall!', 16.4],
      ['The water runs off, down some old steps.', 18.4],
      ['Nobody ever knew they were here.', 21.3],
      ['And at the bottom, something golden is shining.', 23.6],
      ['What is it? Find out tomorrow.', 26.8],
    ],
    tunnel2: () => [
      ['The steps are under water. So they build a raft.', 0.4],
      ['All aboard! Four miners, one guard.', 4.8],
      ['Down into the dark, as quiet as they can.', 7.4],
      ['A whole lake, under the kingdom!', 10.3],
      ['Nobody has ever been here before.', 12.6],
      ['So quiet down here...', 15.2],
      ['Crack! They hit something!', 17.1],
      ['An old stone king, under the water.', 19.0],
      ['Everybody swims for the island. The raft is gone.', 21.4],
      ['No raft, no way back. What now? Find out tomorrow.', 25.0],
    ],
    gold2: (e) => [
      ['A chest on the island! And in it... one old boot.', 0.4],
      ['But what is this ring for?', 4.8],
      ['Pull!', 6.7],
      ['The lake is running dry!', 7.6],
      ['And the gold was under the water the whole time!', 10.3],
      ['Look at it all!', 13.3],
      [`${Number(e.coins || 500).toLocaleString('en-US')} gold coins for the kingdom! And one old boot.`, 15.4],
      ['The whole town comes out to see it.', 18.9],
    ],
  },
  smugglers: {
    watch: (e) => [
      ['Midnight at the harbour. Mist on the water.', 0.4],
      ['Four guards lie in wait behind the barrels.', 4.8],
      ['A boat... with no lights.', 9.3],
      ['Smugglers! Carrying crates to the shed.', 14.3],
      [`Their cargo: ${e.cargo || 'crates nobody paid the tax on'}.`, 16.8],
      ['Then one of the guards... has to sneeze.', 20.3],
      ['They heard it. Caught... or found out? Find out tomorrow.', 25.0],
    ],
    chase: (e) => [
      ['In the name of the King! Drop those crates!', 0.4],
      ['After them!', 4.3],
      ['Along the quay, over the nets, and one guard slips on a fish!', 5.4],
      ['Off the end of the jetty... SPLASH!', 9.4],
      ['At dawn, the fishermen haul them out in a net.', 13.8],
      [`And in the crates: ${e.cargo || 'smuggled goods'}. Seized for the kingdom!`, 18.8],
    ],
    // owner 2026-12-21: the second time, the guards play fishermen (smugglers.js)
    watch2: () => [
      ['Midnight at the harbour. Some fishermen mend their nets.', 0.4],
      ['Odd fishermen. They have never held a needle.', 4.7],
      ['And is that... a helmet?', 7.5],
      ['Here comes a boat, all dark.', 9.8],
      ['You there! Help us with these crates!', 13.7],
      ["So the guards carry them. Straight to the King's shed.", 16.0],
      ['Careful now... hold on to that hat...', 20.2],
      ['Oh no.', 22.6],
      ['Fishermen do not wear armour. What now? Find out tomorrow.', 25.0],
    ],
    chase2: (e) => [
      ['Surprise! In the name of the King!', 0.4],
      ['Back to the boat, quick!', 2.7],
      ['They row. And row. And row...', 4.9],
      ['Who tied the boat to the jetty?', 7.0],
      ['Heave! Pulled back in, like one big fish.', 9.4],
      ['At dawn, the real fishermen want their hats back.', 13.8],
      [`The crates? Full of ${String(e.cargo || 'smuggled goods').replace(/^(barrels|wheels|sacks|bolts) of /, '')}. All for the kingdom!`, 18.8],
    ],
  },
};
function eventScript(diff, pick) {
  const e = diff.story, n = (x) => Number(x || 0).toLocaleString('en-US');
  const lines = EVENT_LINES[e.id][stepKey(e)](e, diff.day);
  // a cliffhanger day runs to the end; the others end with the goal and the call to action
  const cliff = (e.id === 'treasure' && e.step !== 'gold') || (e.id === 'smugglers' && e.step === 'watch');
  if (!cliff) {
    if (diff.next) lines.push([pick(L.goal)(n(diff.next.remaining), diff.next.goal), FIXED_AT.goal]);
    lines.push([pick(L.cta), FIXED_AT.cta]);
  }
  const sentences = ownSentences(lines);
  const text = sentences.map((x) => x.text).join(' ');
  return { sentences, text, words: words(text) };
}

/**
 * The Dungeon escape and the eclipse (owner 2026-11-05): their own scripts, one line at the start of each shot
 * (ESCAPE_SHOTS in src/render/scene/stories/escape.js, ECLIPSE_SHOTS in eclipse.js), then the goal and the call to action
 * over the usual wide shot. Names stay on screen.
 */
function takeoverScript(diff, pick) {
  const n = (x) => Number(x || 0).toLocaleString('en-US');
  const word = (k) => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][k] || String(k);
  // owner 2026-12-05: the Crusade over three days. The quest (CRUSADE_SHOTS.quest in src/render/scene/stories/crusade.js)
  // ends on a twist and runs to the end of the video, no goal and no call to action: come back tomorrow; the way home ends
  // as usual
  const quest = diff.story.id === 'crusade' && diff.story.step === 'quest';
  // owner 2026-12-21: the second time, another script (crusadeDen.js, escapeBarrels.js, eclipseFair.js)
  const second = versionOf(diff.story) === 1 ? {
    quest: [
      [`Day ${diff.day}. A thief has the Golden Apple! Crusaders, ride!`, 0.4],
      ['The road ends in a swamp.', 3.8],
      ['Pull! Pull!', 5.8],
      ['One boot stays behind.', 7.0],
      ["Night. The bandits' den, and everybody is asleep.", 8.8],
      ['Not a sound now. On tiptoe...', 12.3],
      ["The apple is on the chief's belly!", 15.7],
      ['Slowly...', 17.7],
      ['A cabbage in its place. He will never know.', 18.6],
      ['Got it! Now out, quietly...', 21.0],
      ['Clang! Who left a bucket there?', 22.6],
      ['Caught! The whole company, in one cage.', 25.1],
      ['How do they get out? Find out tomorrow.', 27.2],
    ],
    home: [
      [`Day ${diff.day}. The Crusaders are in a cage, and a bandit has the key.`, 0.4],
      ['The bandit is asleep. So they go fishing.', 3.8],
      ['Got it!', 6.4],
      ['Now a small present: one knot in every pair of boots.', 7.7],
      ['A cabbage?! After them!', 11.2],
      ['And down they all go.', 13.4],
      ['Over the bridge... and the bridge comes along too.', 15.8],
      ['The Golden Apple is home! And so are all the Crusaders.', 19.3],
    ],
    escape: [
      [`Day ${diff.day}. Night in the Dungeon. Three empty barrels...`, 0.4],
      ['Morning in the market. Since when do barrels have legs?', 4.8],
      ['A guard sits down for lunch. On the wrong barrel.', 9.7],
      ['There they go! Stop those barrels!', 14.2],
      ['They can not stop. They can not even see.', 16.4],
      ['And they roll right back to the Dungeon door. Home again!', 19.3],
    ],
    eclipse: [
      [`Day ${diff.day}. Eclipse day! This time, the whole town brought benches.`, 0.4],
      ['Five... four... three... two... one...', 5.0],
      ['Dark! The hens think it is night, and go to bed.', 9.2],
      ['Good night, hens.', 12.2],
      ['And the town? The town dances in the dark!', 14.7],
      ['The light is back! And one villager slept through it all.', 18.8],
    ],
  }[diff.story.id === 'crusade' ? diff.story.step : diff.story.id] : null;
  const lines = second ? second : quest ? [
    [diff.story.joined ? `Day ${diff.day}. ${word(diff.story.joined)} ${diff.story.joined === 1 ? 'guard' : 'guards'} answered the call. Crusaders, ride!` : `Day ${diff.day}. The Crusaders ride out, a Knight at their head.`, 0.4],
    ['The old rope bridge creaks...', 3.7],
    ['Crack! A plank gives way!', 5.2],
    ['The Knight catches him!', 6.7],
    ['A storm over the old mausoleum. The door creaks open...', 8.7],
    ['The door slams shut behind them!', 12.2],
    ["It's a trap!", 13.8],
    ['Bandits everywhere! Swords out!', 15.7],
    ['The Knight loses his sword!', 17.6],
    ['A shield, just in time!', 19.2],
    ['The Golden Apple! The relic is theirs!', 21.2],
    ['Wait... the ground is shaking!', 23.4],
    ['The way out is sealed!', 25.3],
    ['Will they get out? Find out tomorrow.', 27.0],
  ] : diff.story.id === 'crusade' ? [
    [`Day ${diff.day}. Still trapped under the mausoleum.`, 0.4],
    ['Then... the torch flame bends. A draught!', 3.7],
    ['Under the tomb, a tunnel!', 5.8],
    ['Nobody stays behind. Not even the bandits.', 7.7],
    ['Run! The mausoleum is coming down!', 11.1],
    ['Out, just in time!', 13.6],
    ['The bandits say thank you... and run for it!', 15.7],
    ['The Golden Apple comes home! The whole town cheers!', 19.2],
  ] : diff.story.id === 'escape' ? [
    [`Day ${diff.day}. Midnight, in the Dungeon. A loose stone...`, 0.4],
    ['Morning in the market. Something is coming up through the floor!', 4.8],
    ['The cells are empty! The guards sound the alarm!', 9.2],
    ['After them! Mind the cabbages!', 12.8],
    ['Caught at the bread cart, with their mouths full. Back to the Dungeon!', 17.8],
  ] : [
    [`Day ${diff.day}. Noon in the market, and something is eating the sun.`, 0.4],
    ['The moon is sliding over it. The day is going dark!', 4.8],
    ['Panic in the square! Somebody ring the bell!', 9.2],
    ['A total eclipse. Only the moon, hiding the sun for a moment.', 13.9],
    ['And there it is! The sun is back!', 18.8],
  ];
  if (!quest) {
    if (diff.next) lines.push([pick(L.goal)(n(diff.next.remaining), diff.next.goal), FIXED_AT.goal]);
    lines.push([pick(L.cta), FIXED_AT.cta]);
  }
  const sentences = ownSentences(lines);
  const text = sentences.map((x) => x.text).join(' ');
  return { sentences, text, words: words(text) };
}

// About how long a line takes to say (the voice of 2026-10-23: ~18 letters a second, numbers and pauses slower)
export const spokenLength = (t) => 0.055 * (t.match(/\p{L}/gu) || []).length + 0.4 * (t.match(/\d/g) || []).length + 0.3 * (t.match(/[,:;?]/g) || []).length;
const BREATH = 0.6; // before the second half of a line in two (" | "), more than the usual pause
const GAP = 0.28, FIRST = 0.38; // the pause between sentences and the first word (src/audio/tts/index.js)
// never dropped for time: the opening, the story event, the goal and the call to action
const MUST = new Set(['open', 'delta', 'caravan', 'story', 'goal', 'cta']);
// from NARRATION_FROM the day line and the newcomers are routine lines (owner 2026-11-25); the story's payoff is kept
const MUST_V2 = new Set(['hook', 'caravan', 'story', 'goal', 'payoff', 'cta']);
// the last moment the voice may end, video time (synthesize's maxDuration 28.95 s on the narration track, which starts
// VOICE_DELAY 0.35 s into the video), and how early a line may start before its shot: 0.7 s, while the camera still flies
// into it (the comment line of day 29 needs that much to stay; day 38 heard lines 1.3 and 1.8 s early)
const VOICE_END = 29.3, EARLY = 0.7;

/**
 * True when some line that waits for its shot would start more than EARLY before it: the voice's own schedule
 * (src/audio/tts/index.js) with the estimated lengths, each line after the one before or at its shot, but never so late
 * that the rest no longer fits before VOICE_END.
 */
export const startsEarly = (S, shots) => earlyLine(S, shots) >= 0;

/** The first line that would start too early (its place in S), or -1. */
function earlyLine(S, shots) {
  const at = sentenceAnchors(S, shots), len = S.map((s) => spokenLength(s.text));
  const rest = new Array(S.length + 1).fill(0);
  for (let i = S.length - 1; i >= 0; i--) rest[i] = rest[i + 1] + len[i] + GAP;
  let t = FIRST;
  for (let i = 0; i < S.length; i++) {
    if (at[i] !== null) {
      t = Math.max(t, Math.min(at[i], VOICE_END - rest[i] + GAP));
      // (the goal and the call to action have times of their own, FIXED_AT, that the end of the video moves: no shot)
      if (t < at[i] - EARLY && !(S[i].role in FIXED_AT)) return i;
    }
    t += len[i] + GAP;
  }
  return -1;
}

/**
 * Owner 2026-10-23: the voice ran late over the shots (a building shot lasts 2.3 s; a long line about it ran into the next
 * shot and pushed everything after it). With the shot plan known, each sentence must end by the end of its shot and
 * before the next sentence that waits for a shot: when it would not, it takes one of its alts that fits (the shortest
 * when none does); a sentence that would still run past its shot into the next (or, with no shot of its own, into the
 * next sentence's shot) is dropped, unless it is a must (MUST), and so is a line about a villager or a building that got no
 * shot (another line took it). Runs before the word budget, on all the sentences.
 */
/**
 * Owner 2026-12-04 (the end moved to 25 s): the goal or the story's payoff, said a little before the wide shot (FIXED_AT), comes
 * earlier when the line before it ends long before, so the voice is never silent for long there (never before 23.8 s). Run on
 * the final lines (with the voice's estimated schedule, as startsEarly).
 */
function closeGap(S, shots) {
  const at = sentenceAnchors(S, shots);
  let t = FIRST - GAP;
  S.forEach((s, i) => {
    if ((s.role === 'goal' || s.role === 'payoff') && at[i] !== null && s.at === undefined && at[i] - t > 2.2) s.at = at[i] = Math.round(Math.max(t + 1.6, 23.8) * 100) / 100;
    t = Math.max(t + GAP, at[i] ?? 0) + spokenLength(s.text);
  });
}

function fitShots(S, shots, r, must = MUST) {
  const cues = sentenceCues(S, shots);
  const out = [], kept = []; // kept: when each kept line is said ({ s, start, end, anchored })
  let t = FIRST;
  S.forEach((s, i) => {
    const c = cues[i], start = Math.max(t + (s.pause || 0), c?.at ?? t);
    const next = cues.slice(i + 1).find(Boolean);
    const end = Math.min(c?.end ?? Infinity, next?.at ?? Infinity);
    // (2026-12-27: "10 villagers packed their things and left" was heard over a level just bought, and the level's own line had no room left:
    // a line without a shot waits for a silence)
    const nx = cues.findIndex((q, j) => j > i && q); if (!c && !must.has(s.role) && nx > 0 && S[nx].role === 'level' && start + spokenLength(s.text) > cues[nx].at) return;
    if (s.alts && spokenLength(s.text) > end - start) {
      const fit = s.alts.filter((a) => spokenLength(a) <= end - start && !out.some((o) => o.text === a));
      s.text = fit.length ? r.pick(fit) : s.alts.reduce((a, b) => (spokenLength(b) < spokenLength(a) ? b : a));
    }
    // past its own shot, or (with no shot of its own) into the time of the next sentence that waits for a shot
    // (owner 2026-12-23: a second line on the work itself, the hiss or the hammer, must end with the shot: day 69's "A red-hot blade hits the water",
    // after "A blacksmith, as requested!", was heard over the guards on the wall)
    const over = c ? (c.end ?? Infinity) + (s.until ? 0.2 : c.second && s.role === 'work' ? (s.over === undefined ? 0 : 0.35) : 0.6) : (next?.at ?? Infinity) + 0.3;
    if (start + spokenLength(s.text) > over && !must.has(s.role)) return;
    // a line about a villager or a building whose shot another line took would be heard over some other shot
    if (!c && (s.job || s.building || SEEN.has(s.role)) && !must.has(s.role)) return;
    // (nor the weather in a room, nor over the end of a story: "Rain patters on the square" over a man just saved from the sea, 2026-12-27)
    if (s.role === 'weather' && noSky(shots, start)) return;
    out.push(s);
    kept.push({ s, start, end: start + spokenLength(s.text), anchored: !!c });
    t = start + spokenLength(s.text) + GAP;
  });
  // owner 2026-11-13: a line with no shot of its own (the new houses, the weather, market day, the apprentices...) dropped
  // where it stood is said in the first silence it fits in, before a line that waits for its shot (day 2026-11-06: 3 s of
  // silence over a villager shot while "It is market day, and the square is buzzing" was dropped)
  const spare = S.filter((s, i) => !out.includes(s) && !cues[i] && !s.job && !s.building && !SEEN.has(s.role)).sort((a, b) => b.priority - a.priority);
  for (const s of spare) {
    const texts = [s.text, ...[...(s.alts || [])].sort((a, b) => spokenLength(a) - spokenLength(b))];
    place: for (const text of texts) {
      if (kept.some((k) => k.s.text === text)) continue;
      for (let k = 0; k < kept.length; k++) {
        const from = (k ? kept[k - 1].end : FIRST - GAP) + GAP, len = spokenLength(text);
        if (!kept[k].anchored || from + len + GAP > kept[k].start || (s.role === 'weather' && noSky(shots, from))) continue;
        s.text = text;
        kept.splice(k, 0, { s, start: from, end: from + len, anchored: false });
        break place;
      }
    }
  }
  S.splice(0, S.length, ...kept.map((k) => k.s));
}

// owner 2026-12-26 (day 72: "our guard spots a fox on the walls" and "Level 1: a ledger of counsel!" over 11 s of the tavern): what
// is told as seen is said over its own shot, or not at all
const SEEN = new Set(['level', 'event', 'progress', 'houses', 'rebuilt', 'raised', 'abandoned', 'ruined', 'ambient', 'tavern', 'church']);
const noSky = (shots, t) => { const c = shots.find((x) => t >= x.t0 && t < x.t1); return !!c && (c.kind === 'tavern' || c.kind === 'church' || (c.kind === 'event' && !!c.story)); };

// Which shot each kind of sentence talks about (see makePlan in src/render/scene/timeline.js).
// (the caravan's line waits for the caravan only when another shot opens the video: at 0 s it follows the opening line)
const coldOpen = (shots) => shots[0]?.t0 === 0 && shots[0].kind !== 'caravan';
const SHOT_OF = {
  caravan: (c) => c.kind === 'caravan' && c.t0 > 0,
  // (the first part of an event has only the day's problem, said at 0 s; its line waits for the ending: split.js;
  // and a sign bought with gold comes before that ending)
  story: (c) => c.kind === 'event' && c.part !== 'a' && !/^sign_/.test(c.id), completed: (c) => c.kind === 'building', unlocked: (c) => c.kind === 'building',
  // a villager's shot, and the shot of a level bought (timeline.js, `level` on its cue) for the 'level' line only
  requests: (c) => c.kind === 'villager' && !c.level, person: (c) => c.kind === 'villager' && !c.level, work: (c) => c.kind === 'villager' && !c.level, pair: (c) => c.kind === 'villager' && !c.level, level: (c) => c.kind === 'villager' && !!c.level, tavern: (c) => c.kind === 'tavern', church: (c) => c.kind === 'church', comment: (c) => c.kind === 'tavern', ambient: (c) => c.kind === 'ambient',
  event: (c) => c.kind === 'story', // (a quiet day's own shot of it, timeline.js)
  progress: (c) => c.kind === 'building',
  houses: (c) => c.kind === 'house' && !c.raised, rebuilt: (c) => c.kind === 'house' && !c.raised, raised: (c) => c.kind === 'house' && c.raised, abandoned: (c) => c.kind === 'loss', ruined: (c) => c.kind === 'loss',
};
// owner 2026-12-04: the end of the video moved from 23.5 s to 25 s (timeline.js UPDATE_END). The whole-video events' scripts
// (their lines at times of their own) that end with the usual wide shot (a call to action at FIXED_AT.cta) were timed for
// 23.5 s: their shots are stretched to 25 s (timeline.js), and so are their lines' times. A script that runs to the end stays.
const OLD_UPDATE_END = 23.5, UPDATE_END = 25;
function ownSentences(lines) {
  const k = lines.some(([, at]) => at === FIXED_AT.cta) ? UPDATE_END / OLD_UPDATE_END : 1;
  return lines.map(([text, at], i) => ({ text, role: i ? 'story' : 'open', at: at < FIXED_AT.goal ? Math.round(at * k * 100) / 100 : at }));
}
// fixed parts of the video: the wide shot with the goal (25 s since 2026-12-04, timeline.js UPDATE_END) and the call to action
// (27.8 s, WIDE_END). The goal and the call to action take about 5 s to say and the sound fades out from 29.4 s (mix.js): the goal
// line starts a little before the wide shot, as the camera leaves the last shot
const FIXED_AT = { hook: 0, goal: 24.5, payoff: 24.5, cta: 27.3 };

/**
 * Video time at which each sentence should start, so the narrator talks about what is on screen:
 * the first sentence about a shot waits for that shot. null = right after the previous sentence.
 * cues: the shots from the renderer ([{kind, t0, t1}]).
 */
export function sentenceAnchors(sentences, cues = []) {
  return sentenceCues(sentences, cues).map((c) => (c ? c.at : null));
}

/** For each sentence, when it should start and when its shot ends ({ at, end }; no end for the fixed parts), or null. */
function sentenceCues(sentences, cues = []) {
  const used = new Set();
  // the sentences naming a job or a building take their shots first, then the others take the shots left
  // (2026-10-23: "16 apprentices wait..." took the carpenter's shot and the carpenters' welcome lost it)
  const named = (s) => !!(s.building || s.job);
  const out = new Array(sentences.length).fill(null);
  for (const pass of [true, false]) sentences.forEach((s, i) => { if (named(s) === pass) out[i] = cueOf(s); });
  return out;
  function cueOf(s) {
    if (s.at !== undefined) return { at: s.at }; // a line with a time of its own (the raid)
    if (FIXED_AT[s.role] !== undefined) return { at: FIXED_AT[s.role] };
    if (s.free) return null;
    if (s.over !== undefined) { const c = cues.find((x) => x.kind === 'villager' && x.level && x.id === s.over); return c ? { at: c.t0 + 0.55 * (c.t1 - c.t0), end: c.t1, second: true } : null; } // (as the crow lands: day 74, he shooed it two seconds before)
    // (the critic, 2026-12-24: "10 villagers packed their things and left" was heard over the bees) the count of those who left waits for the event's end
    if (s.role === 'delta' && /\bleft\b/.test(s.text)) { const e = cues.find(SHOT_OF.story); return e ? { at: e.t1 + 0.1 } : null; }
    const match = SHOT_OF[s.role];
    // (how an act goes on and how it ends: ACT_END)
    if (s.when || s.until) { const c = cues.find(match), u = c && c.t0 + (s.when || s.until) * (c.t1 - c.t0); return !c ? null : s.when ? { at: u, end: c.t1, second: true } : { at: c.t0 + 0.26, end: u, second: true }; }
    // a sentence naming a job waits for that villager's shot (and for no other; a visiting villager is in
    // the host's shot); otherwise the next shot of its kind
    // a sentence naming a building waits for that building's shot, or for none
    const aboutJob = s.job && (s.role === 'person' || s.role === 'requests' || s.role === 'pair' || s.role === 'work');
    // (a level's line waits for the shot of that trade's level, owner 2026-12-11: days 56-57 heard them swapped)
    const cue = match && (s.building ? cues.find((c) => match(c) && c.id === s.building && !used.has(c))
      : s.levelJob ? cues.find((c) => match(c) && c.job === s.levelJob && !used.has(c)) || cues.find((c) => match(c) && !used.has(c))
      : aboutJob ? cues.find((c) => match(c) && (c.job === s.job || c.job2 === s.job) && !used.has(c))
        : cues.find((c) => match(c) && !used.has(c)));
    // owner 2026-11-13: a second line about the same villager follows the first over that shot when there is time left in
    // it (fitShots drops it when there is not): day 29's baker shot heard only "Say hello to our new baker!" and 2.5 s of
    // silence, the line about the tax collector buying bread lost
    if (!cue && aboutJob) {
      const again = cues.find((c) => match(c) && (c.job === s.job || c.job2 === s.job));
      if (again) return { at: again.t0 + 0.25, end: again.t1, second: true };
    }
    if (!cue) return null;
    used.add(cue);
    return { at: cue.t0 + 0.25, end: cue.t1 };
  }
}
