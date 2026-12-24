# "How it works" Shorts: ten texts, approved by the owner on 2026-12-22

Owner 2026-12-22: the arrows episode must be the fletcher going through the different kinds of arrows; look things up online first, above all
the history; at least ten stories, with a report of what each explains and its length before any render; after a render a subagent watches
it for mistakes (movement, shapes) and scores how interesting it is from 1.00 to 10.00.
Owner 2026-12-22, later: only what people commonly did, never something that happened once; best of all, habits of the past that make us
wonder today why they did it. So the bakers' trial of 1327 and the arrow in the prince's face are out; leeches and the two sleeps are in (bread plates were turned down too).

With fake coins (41 s) and the owl (47 s), already in `src/sim/howto.js`, they are twelve. "arrows" replaces the episode of the same id.
Lengths are estimates: words timed as in `src/howto.js`, corrected by the real voice of the first three (+8%). END follows each one.

## arrows (fletcher, about 54 s): Why did archers carry so many kinds of arrows?
- `ask` (0.5) Why did archers carry so many kinds of arrows?
- `teller` (0.3) Because every arrow has its own job.
- `guess` (1) And one of mine, the enemy can never shoot back. Guess which.
- `broad` (0.6) The broadhead, for hunting. Wide and sharp, with two barbs. It goes in easy. It does not come out easy.
- `mail` (0.8) The bodkin, for war. Long and thin, it bursts the rings of chain mail.
- `plate` (0.7) But on good steel plate, it mostly slides off.
- `string` (0.7) Marco Polo wrote about riders with heavy, wide arrows. Up close, they even cut the string of the enemy's bow.
- `whistle` (0.7) This one has holes in its head. It screams through the air. That is a signal: attack!
- `fire` (0.8) The fire arrow. A bag of powder behind the point, and a slow fuse. First it lands. Then it burns.
- `nock` (0.7) And the one they cannot shoot back? This one. It has no notch at the back. A little ring on my string holds it. / The enemy picks it up, and it slips right off his string.
- `joke` (1.4) He can only throw it. Good luck.

Sources: Broadhead for large game, bodkin against mail, plate mostly holds: [arrow trauma study](https://core.ac.uk/download/74204637.pdf), [Bodkin point](https://en.wikipedia.org/wiki/Bodkin_point). Heavy broad arrows that cut the enemy's bowstrings: Marco Polo, book 4, ch. 2 ([Yule's translation](https://www.gutenberg.org/files/12410/12410-h/12410-h.htm)); it is the shot that cuts the string, not a blade that cuts the thief's own: for that no source was found. Whistling arrows as signals: [Selby](https://www.atarn.org/chinese/whistle/whistle.htm). Fire arrow, bag of powder and fuse, does not burn in flight: [Medieval Gunpowder Research Group 2009](https://ahc.leeds.ac.uk/download/downloads/id/84/no-9-firepots-and-fire-arrows-september-2009.pdf). Arrow without a nock, "an enemy ignorant of the art cannot shoot them back": [Arab Archery, ch. XLIV](https://www.archerylibrary.com/books/faris-elmer/arab-archery/docs/xliv.html), Arabic manuscript of about 1500.

## sword (blacksmith, about 45 s): Why did smiths plunge a red-hot sword into water?
- `ask` (0.5) Why did smiths plunge a red-hot sword into water?
- `teller` (0.4) Because that one second decides if the sword is good, or broken.
- `carbon` (0.6) Pure iron is soft. Bake it for hours in charcoal, and its skin drinks in carbon. Now it is steel.
- `colour` (0.4) I have no thermometer, so I read the colour. Dark red? Not yet.
- `rival` (1) The smith across the road never waits. Into the water, too cold. And his sword stays soft as a spoon.
- `quench` (0.8) Mine? Bright red, now! The steel cools so fast that it locks into its hardest form. (not "bright orange": too hot for hardening, about 800 °C)
- `brittle` (0.8) But now it is hard like glass. And it breaks like glass.
- `temper` (0.7) So I warm it again, gently, and watch the colours come. Straw, then purple, then blue. At blue, it bends and springs back.
- `joke` (1.4) Straw keeps an edge. Blue takes a blow. And black? That is my thumb.

Sources: Carbon from charcoal, quench judged by colour: [Tricks of Smiths](https://www.tf.uni-kiel.de/matwis/amat/iss/kap_b/illustr/sb_1_1.html), [How were swords made](https://thearma.org/essays/How_Were_Swords_Made.htm). Straw, purple, blue: [Tempering colours](https://www.westyorkssteel.com/technical-information/steel-heat-treatment/tempering-temperatures/).

## sleep (crier, about 48 s): Why did people sleep twice every night?
- `ask` (0.5) Why did people sleep twice every night?
- `teller` (0.4) I walk these streets at night. And at midnight, I see candles in the windows.
- `first` (0.6) Candles cost money. So soon after dark, people went to bed. They called it the first sleep.
- `wake` (0.7) But the night was longer than their sleep. So in the middle, many of them woke up. And no, it was not my bell! (changed after the check of the first render: the title asked why and nobody answered)
- `busy` (0.8) They prayed, they talked, they fed the fire. Some even went to see the neighbours.
- `second` (0.7) After a while, back to bed, for a second sleep, until the morning.
- `debate` (0.6) Did everybody do it? Historians still argue. But the first sleep turns up in hundreds of old texts.
- `lamps` (0.7) Then came better lamps, and later evenings. And slowly, two sleeps became one.
- `joke` (1.5) So if you wake up at three in the morning, do not worry. You are just medieval.

Sources: Roger Ekirch, more than 500 references to a first sleep, what people did between the two, lamps and the end of the habit: [Medievalists](https://www.medievalists.net/2023/11/sleep-middle-ages/), [review](https://pmc.ncbi.nlm.nih.gov/articles/PMC4763365). How common it was is disputed ([Boyce and Ekirch, Medical History](https://www.cambridge.org/core/product/B70D0BFF8E77CFB81A839E9B72240CF2/core-reader)): the text says so.

## arch (stonemason, about 44 s): Why doesn't a stone arch fall down?
- `ask` (0.5) Why doesn't a stone arch fall down?
- `teller` (0.4) You think it is the mortar. It is not. It is the shape.
- `frame` (0.5) First, we build a frame of wood, and we lay the stones on it.
- `wedge` (0.6) Each stone is a wedge, wider at the top. It wants to drop, but its neighbours are in the way.
- `early` (1.3) My apprentice was in a hurry. One stone was missing, and he took the wood away.
- `key` (0.6) That stone goes in the middle: the keystone. Now the ring is closed.
- `strike` (1) Then comes the scary part. We take the wood away. It settles a little, and it stands.
- `push` (0.7) But the weight still pushes, down and out, on both sides. So we need thick walls, or a stone arm outside to push back.
- `joke` (1.4) Its own weight holds it together. I wish my knees worked like that.

Sources: [Arch](https://www.wikipedia.org/wiki/Arch), [Flying buttress](https://www.wikipedia.org/wiki/Arc-boutant), [Construction techniques](https://www.encyclopedia.com/humanities/culture-magazines/construction-techniques).

## leech (physician, about 52 s): Why did doctors put leeches on sick people?
- `ask` (0.5) Why did doctors put leeches on sick people?
- `teller` (0.4) Today it sounds mad. But to us, it made perfect sense.
- `humours` (0.6) We believed the body holds four juices. Blood, phlegm, yellow bile and black bile.
- `balance` (0.7) When they are in balance, you are well. A fever, a red face? Too much blood. So some of it has to go.
- `small` (0.6) A knife can do that. But on the gums, or the nose? A little leech reaches where my knife cannot.
- `bite` (0.8) It has three tiny jaws, and its spit numbs the skin. It drinks until it is full, and then it lets go.
- `wrong` (0.6) Did it work? For most illnesses, no. The four juices were a mistake.
- `today` (0.7) But that spit also keeps blood flowing. So surgeons still use leeches today, to help save a finger they have sewn back on.
- `joke` (1.4) So, who is mad now? Next patient, please!

Sources: Four humours, leeches where other tools did not reach (gums, nose, lips): [British Library](https://www.bl.uk/stories/blogs/posts/bloodletting-and-leeches-not-so-ancient), [Wellcome Collection](https://wellcomecollection.org/stories/bloodletting-at-the-barber-surgeon-s). Three jaws, saliva that numbs and keeps blood flowing, used today on reattached fingers: [review](https://pmc.ncbi.nlm.nih.gov/articles/PMC3933224), [Pharmacy Times](https://www.pharmacytimes.com/view/2005-11-5004). Shown on a wooden arm: no blood.

## rock (miner, about 42 s): How did miners break solid rock without explosives?
- `ask` (0.5) How did miners break solid rock without explosives?
- `teller` (0.4) This rock laughs at my pick. And at the pick of my rival.
- `rival` (1) He hits it all day. One crumb. And now he needs a new pick.
- `fire` (0.6) Me, I do not hit it. I cook it. We pile wood against the wall and light it. Then everybody gets out, because the smoke can kill.
- `heat` (1.3) The rock gets hot, and it swells. But not every part swells the same. So it cracks.
- `water` (0.8) Then some of us throw cold water on it. It shrinks, and it cracks again.
- `pick` (1.2) And now the pick works. The wall comes off in pieces.
- `wood` (0.6) It is slow, and it eats mountains of wood. But people opened mines like this for thousands of years.
- `joke` (1.4) The best part? In winter, nobody is ever late for work.

Sources: [Fire-setting](https://en.wikipedia.org/wiki/Fire-setting), [Showcaves](https://showcaves.com/english/explain/Mining/Fire.html).

## ink (scholar, librarian, about 40 s): How did a wasp help write medieval books?
- `ask` (0.5) How did a wasp help write medieval books?
- `teller` (0.4) Without her, this page would be empty. She gives me the ink.
- `gall` (0.7) She lays an egg in an oak twig. The tree grows a hard little ball around it. We call it a gall.
- `crush` (0.5) I crush the galls, and soak them in water or wine. The juice is brown and very bitter.
- `iron` (0.9) Then I add a pinch of iron salt. Watch. Black!
- `gum` (0.5) A little gum from a tree, and it flows from the pen and stays on the page.
- `knife` (0.7) And if I make a mistake? The knife in my other hand. The page is animal skin, so I scrape the word away.
- `joke` (1.4) So be kind to wasps. They have beautiful handwriting.

Sources: [St Edmund Hall](https://www.seh.ox.ac.uk/blog/a-medieval-ink-recipe), [UCL](https://www.ucl.ac.uk/research/domains/sites/research_domains/files/iron-gall-ink-backgroun.pdf); knife in the left hand: [British Library](https://www.bl.uk/stories/blogs/posts/the-burden-of-writing-scribes-in-medieval-manuscripts).

## mill (miller, about 42 s): How did a windmill turn to face the wind?
- `ask` (0.5) How did a windmill turn to face the wind?
- `teller` (0.4) Somebody has to push it. Me. And I push the whole house.
- `post` (0.6) All of it sits on one giant post, like a hat on a stick.
- `pole` (0.7) This long beam at the back is my lever. I push, and the sails, the stones and the flour all turn with me.
- `gears` (0.6) The wind turns the sails. The big wheel turns the small one, and the small one spins the stone.
- `stones` (0.7) The top stone turns, the bottom one never moves. The gap between them can be as thin as paper. And they must not touch.
- `thumb` (0.6) So I feel the flour with my thumb. Too coarse? I bring the stones closer.
- `joke` (1.5) Perfect. And now the wind has changed.

Sources: [Post mill](https://en.wikipedia.org/wiki/Post_mill), stones, gap and thumb: [Penn State](https://www.engr.psu.edu/mtah/articles/pdf/grist_milling_process.pdf).

## falcon (falconer, hunter, about 43 s): How does a falcon strike before its prey can escape?
- `ask` (0.5) How does a falcon strike before its prey can escape?
- `teller` (0.4) It does not sneak up like the owl. It climbs, so high that I lose it. And then it falls.
- `fold` (0.7) It folds its wings and becomes a drop. The air can hardly slow it down.
- `speed` (0.6) More than three hundred kilometres an hour. No animal is faster.
- `eye` (0.6) That wind would blind you. The falcon has a third eyelid, thin enough to see through.
- `turn` (0.7) And speed helps it steer. The faster the air, the harder its wings can turn. The pigeon dodges, and the falcon follows.
- `hood` (0.6) Back on my glove, I give it a little hood. What it cannot see, it does not fear.
- `joke` (1.4) It always comes back. For the meat, not for me.

Sources: [Peregrine](https://www.wikipedia.org/wiki/Duck_hawk), speed helps it turn (a simulation): [Physics World](https://physicsworld.com/a/falcons-high-speed-dive-generates-forces-needed-to-catch-agile-prey/), third eyelid: [Center of the West](https://centerofthewest.org/2020/01/28/adaptations-for-speedy-life-style-of-peregrine-falcons/), hood: [Falconry training](https://en.wikipedia.org/wiki/Falconry_training_and_technique).

## stairs (guard, about 44 s): Why do castle stairs turn clockwise?
- `ask` (0.5) Why do castle stairs turn clockwise?
- `teller` (0.4) You know the story. Everybody tells it. Come, I will show you.
- `story` (0.8) The enemy climbs, and the middle post blocks his sword arm. I stand above, and mine is free. Clever, right?
- `doubt` (0.6) Too clever. Nobody has ever found a medieval text that says so.
- `fencer` (0.7) The idea shows up around 1902, from a writer who loved fencing.
- `both` (0.8) And many castles have stairs that turn the other way. Same walls. Same enemies.
- `why` (0.4) So why clockwise? Maybe it was easier to walk.
- `habit` (0.6) Maybe it was just how the masons did it. Nobody knows for sure.
- `joke` (1.5) And if the enemy is already on my stairs, I have a bigger problem.

Sources: [Newcastle Castle](https://www.newcastlecastle.co.uk/castle-blog/spiral-stairs), [James Wright](https://triskeleheritage.triskelepublishing.com/mediaeval-mythbusting-blog-2-the-man-who-invented-the-spiral-staircase-myth/), stairs the other way are common: [Tastes of History](https://www.tastesofhistory.co.uk/post/dispelling-some-myths-spiral-staircases).

# Ten more, from the list of 2026-12-23 (`docs/howto-ideas.md`)

Drafts: the owner sees the finished videos first. The number is the pause after the line, as above.

## moat (engineer, guard): What was a castle moat really for?
- `ask` What was a castle moat really for?
- `teller` You think it is there because soldiers cannot swim. No. Look under the wall.
- `tunnel` My worst enemy does not climb. He digs. A tunnel, right under my wall, held up with wooden props.
- `fall` Then he sets fire to the props, and he runs. The tunnel falls in. And my wall comes down with it.
- `flood` Now, dig the same tunnel under a moat. One crack in the roof, and the water comes in first.
- `tower` And up here? The ram, the ladder, the big tower on wheels. None of them can roll across water.
- `dry` Many moats had no water at all. A deep, dry ditch is still a very bad place to stand.
- `joke` And if it was wet, do not swim in it. Our toilets empty there.

Sources: [Moat](https://en.wikipedia.org/wiki/Moat), [PBS NOVA](https://www.pbs.org/wgbh/nova/lostempires/trebuchet/moat.html), [history.co.uk](https://www.history.co.uk/articles/how-to-defend-a-medieval-castle).

## mail (knight, cavalier, guard): How can a shirt full of holes stop a sword?
- `ask` How can a shirt full of holes stop a sword?
- `teller` My shirt is made of thousands of little iron rings. And I trust it with my life.
- `weave` Each ring goes through four others. Two above, two below. So no ring is ever alone.
- `cut` A sword cut lands on many rings at once. They share it, and the edge cannot bite.
- `rivet` But look how a ring is closed. If the ends only touch, a hard blow opens it. So we flatten them, and close them with a tiny rivet.
- `padding` The rings stop the edge, not the punch. So under them, I wear a thick padded coat.
- `point` What do I fear? A thin, sharp point. It goes into one single ring, and pushes until it bursts.
- `joke` It bends like cloth, and it stops a sword. It is also very, very cold in winter.

Sources: [Chain mail](https://en.wikipedia.org/wiki/Chain_mail), [ACOUP](https://acoup.blog/2019/06/21/collections-punching-through-some-armor-myths/).

## trebuchet (engineer, carpenter): How did a trebuchet throw a stone so far?
- `ask` How did a trebuchet throw a stone so far?
- `teller` No spring. No twisted rope. Just something heavy, that wants to fall.
- `box` This box is full of earth and stones. It weighs as much as a small herd of cows.
- `lever` It hangs on the short arm. The stone is on the long arm. So when the box drops a little, the other end flies a long way.
- `sling` But here is the real trick. The sling. It swings round like a second arm, and makes the stone much faster.
- `pin` One end is tied. The other is only a ring, on a hook. At the right moment, it slips off. And the stone is free.
- `bend` Bend the hook a little, and the ring slips off sooner, or later.
- `aim` Sooner, and the stone flies high. Later, and it flies low. That is how I aim.
- `wall` Then we do it again. The same place, all day long. And in the end, the wall gives up.
- `joke` Always stand at the side. Never behind it. Ask my hat.

Sources: [Trebuchet](https://en.wikipedia.org/wiki/Trebuchet), [NOVA: the sling](https://www.pbs.org/wgbh/nova/lostempires/trebuchet/sling.html), [arXiv](https://arxiv.org/pdf/2502.19442v2).

## oil (cook): Did castles really pour boiling oil on the enemy?
- `ask` Did castles really pour boiling oil on the enemy?
- `teller` My good oil? On them? Do you know what oil costs?
- `price` We cook with it, and we light our lamps with it. And in a siege, nobody can bring us more.
- `water` So we use what we have. Water. It is free, it boils, and it gets in through every gap.
- `sand` Even better, hot sand. It slides under the armour, and it stays there. You cannot shake it out.
- `holes` See these holes in the floor, right above the gate? That is what they are for. That, and big stones.
- `fire` And cold water, too. When they light a fire against our gate, we put it out from up here.
- `debate` Did anybody ever use oil? A few old stories say so. But it was rare.
- `joke` Oil is for onions. For enemies, we have yesterday's soup.

Sources: [English Heritage](https://www.english-heritage.org.uk/visit/inspire-me/10-things-sieges/), [Tastes of History](https://www.tastesofhistory.co.uk/post/dispelling-some-myths-mediæval-murder-holes).

## chest (priest, bishop): Why did this chest need three keys?
- `ask` Why did this chest need three keys?
- `teller` Inside is the money of the whole village. And one of my two helpers loves money.
- `log` First, the chest. We hollowed it out of one big oak, and wrapped it in iron. Good luck carrying it away.
- `wards` Now look inside a lock. Little iron walls stand in the way. Only a key with the right gaps can turn.
- `wrong` The wrong key? It hits a wall, and it stops.
- `three` But a key can be stolen, and a man can be tempted. So, three locks. Three keys. Three different people.
- `alone` One of us comes back at night, alone. Click. One lock opens. The other two just look at him.
- `open` It only opens when all three of us stand here together. So everybody watches everybody.
- `joke` It works very well. Until one of us loses his key.

Sources: [Building Conservation](https://buildingconservation.com/articles/church-chests/church-chests.html), [Parish chest](https://en.wikipedia.org/wiki/Parish_chest), [Warded lock](https://en.wikipedia.org/wiki/Warded_lock).

## honey (beekeeper): How do bees turn flowers into honey?
- `ask` How do bees turn flowers into honey?
- `teller` What the flower gives them is not honey. It is sweet water. The bees do the rest.
- `flower` She drinks it with her long tongue, and carries it home in a second stomach, made only for that.
- `pass` At home, she gives it to another bee. From mouth to mouth. And something in their spit begins to change the sugar.
- `fan` Then they spread it in the comb, and they all beat their wings. The wind dries it. Hour after hour.
- `thick` The flower's juice is mostly water. Honey has very little. So nothing can live in it, and it does not go bad.
- `cap` When it is thick enough, they close the little room with a lid of wax. Food for the winter.
- `one` And one bee, in her whole life? She makes about one small drop of it. Less than a spoon.
- `joke` So I say thank you before I take it. And then I run.

Sources: [NC State](https://news.ncsu.edu/2013/06/how-do-bees-make-honey), [Discover Wildlife](https://www.discoverwildlife.com/wildlife/insects-invertebrates/how-bees-make-honey), one twelfth of a teaspoon: [How It Works](https://www.howitworksdaily.com/how-much-honey-does-a-bee-make-in-its-lifetime/).

## crane (carpenter, stonemason): How did they lift stones to the top of a cathedral?
- `ask` How did they lift stones to the top of a cathedral?
- `teller` No engine. No ox could climb up here. So we built a wheel, and we put a man inside.
- `walk` He just walks. Up, up, up, and he never gets anywhere. But the wheel turns.
- `axle` The rope winds round this thin axle. The wheel is ten times wider. So he pulls ten times his strength, only slowly.
- `grip` Iron claws hold the stone. The harder it hangs, the harder they bite.
- `brake` Most of our cranes had no brake. So he must never trip. If the stone falls, the wheel spins, and he spins with it.
- `climb` And when the wall grows, the crane goes up with it, floor after floor, until it stands under the roof.
- `left` Nobody takes it down. One day the roof will need it again. So in a few old churches, the wheel is still up there today.
- `joke` He walks all day, and at night he is still in the same place. Like my mother says about me.

Sources: [Treadwheel crane](https://en.wikipedia.org/wiki/Treadwheel_crane), [Low-tech Magazine](https://www.lowtechmagazine.com/2010/03/history-of-human-powered-cranes.html), [Salisbury](https://historicengland.org.uk/images-books/photos/item/BB71/02462).

## toilet (jester, beggar): Where did castle toilets empty?
- `ask` Where did castle toilets empty?
- `teller` Down. Just down. Come, I will show you the little box on the wall.
- `box` It hangs outside, over nothing. A stone seat, with a hole. And under the hole, fresh air.
- `drop` So everything falls. Into the moat, if you have one. Never walk along that side.
- `shaft` Other castles hide it inside the wall. A long shaft, down to a pit.
- `pit` And one day, the pit is full. So a man comes with a shovel, at night, because of the smell. They paid him very well.
- `clothes` And we hung our best clothes right beside it. People said the smell kept the fleas and the moths away.
- `name` So the toilet and the clothes room had one name. The garderobe. It is the same word as your wardrobe.
- `joke` So yes, my best clothes smell terrible. But look! No holes.

Sources: [Garderobe](https://en.wikipedia.org/wiki/Garderobe), [World History](https://www.worldhistory.org/article/1239/toilets-in-a-medieval-castle), [Gong farmer](https://en.wikipedia.org/wiki/Gong_farmer).

## woodpecker (woodcutter, hunter): Why does a woodpecker never get a headache?
- `ask` Why does a woodpecker never get a headache?
- `teller` I hit this tree all day, and my head hurts. He hits it with his face.
- `fast` Up to twenty times in one second. Watch it slowly. The neck pulls back, and the whole body throws the beak.
- `cushion` People say there is a cushion in its head. But a cushion makes a bad hammer. The skull is stiff, and it wastes nothing.
- `brain` The secret is smaller. Its brain weighs almost nothing. A small, light thing can take a much harder stop.
- `eye` Just before each blow, it shuts its eyes. So no splinters get in.
- `tongue` And now the strange part. Its tongue is so long that it goes round the back of its skull.
- `grub` Into the hole, round the corner, and there is the worm. It never knocked on the door. Well, it did.
- `joke` He eats, and I still have half a tree. I think I need a longer tongue.

Sources: [Smithsonian](https://www.smithsonianmag.com/smart-news/woodpecker-skulls-dont-absorb-shock-like-previously-thought-180980426/), [NPR](https://www.npr.org/2022/07/14/1110581385/a-woodpeckers-brain-takes-a-big-hit-with-every-peck-study), eyelid: [Bay Nature](https://baynature.org/article/natures-safety-goggles), tongue: [ABC](https://abcbirds.org/blog21/woodpecker-tongues/).

## helm (cavalier, knight, guard): Why was this knight blind when the lance hit him?
- `ask` Why was this knight blind when the lance hit him?
- `teller` Because he wanted to be. Look at this helmet. Where are the eyes?
- `slit` Up here. One thin slit, almost on top. If I sit up straight, I see only the sky.
- `lean` So I ride leaning forward. Now the slit looks straight ahead, and I can aim.
- `lift` Then, one moment before the hit, I sit up. And I see nothing but sky.
- `hit` The lance breaks into a thousand splinters. And they find no eyes. Only smooth steel.
- `fixed` The helmet is screwed to my chest. So my head cannot snap back. It cannot turn, either.
- `war` For war, it was useless. You must see who is behind you. This one was only for the game.
- `joke` Did I win? I have no idea. I did not see it.

Sources: [Frog-mouth helm](https://en.wikipedia.org/wiki/Frog-mouth_helm), [Met](https://www.metmuseum.org/art/collection/search/23216).

# War and armour, from the list of 2026-12-23 (asked for by the owner on 2026-12-24)

Drafts: the owner sees the finished videos first.

## arrowout (physician, barber): How do you get an arrow out of a man?
- `ask` How do you get an arrow out of a man?
- `teller` Everybody says: pull it. Please, do not pull it. Look, I will show you on a ham.
- `hooks` See these two hooks? Going in, they slide. Coming out, they open everything on the way.
- `pull` My neighbour pulled anyway. He pulled very hard. He got the stick. The point stayed inside.
- `push` So, is the point nearly out on the other side? Then I push. It leaves the way it was going, point first, hooks and all.
- `reeds` If not, the old books have a trick. Two hollow reeds, one over each hook. Now the hooks touch nothing. And out it comes.
- `honey` Then I wash the wound with wine, and I cover it with honey. I do not know why it works. But it works.
- `joke` The man is fine. And the ham? The ham was delicious.

Sources: barbs and split reed pens: [Celsus, De Medicina 7.5](https://fgh.perseids.org/read/latinLit/phi0836/phi002/perseus-eng2/7.4-7.5); cutting over the point, pushing it through: [Medievalists](https://www.medievalists.net/2014/10/surgery-14th-century/); the shaft comes out and the head stays: [the prince in 1403](https://www.medievalists.net/2023/08/prince-hal-head-wound/); wine and honey: [History of wound care](https://en.wikipedia.org/wiki/History_of_wound_care). Shown on a ham: no blood.

## fullplate (blacksmith): What could stop a man in full armour?
- `ask` What could stop a man in full armour?
- `teller` I make this armour. So I know exactly how to beat it. Do not tell my customers.
- `slide` First idea: a sword. No. Every plate is round. The edge finds nothing to bite, and it slides away.
- `hammer` So they brought a hammer. It does not cut the steel. It bends it in. And the head inside rings like a bell.
- `gaps` But a man in armour must still bend. So there are gaps. Under the arm. Behind the knee. And here, at the eyes.
- `half` So hold your sword by the blade. Yes, by the blade. Now it is a short spear, and the point goes into the gap.
- `wrestle` And if nothing works, pull him over. On his back, with a dagger at his nose, every knight becomes very polite.
- `joke` In twenty years, nobody has come back to complain about my armour. I hope that is a good sign.

Sources: the edge slides, half-sword, gaps, wrestling and dagger: [ARMA](https://thearma.org/essays/armoredlongsword.html), [Academie Duello](https://www.academieduello.com/learn/arts/armoured), [Wiktenauer](https://wiktenauer.com/wiki/Armored_fencing).

## lance (knight, cavalier, guard): Why was a joust's lance made to break?
- `ask` Why was a joust's lance made to break?
- `teller` For war, I want a lance that never breaks. For the joust, I want a bad one. A very bad one.
- `wood` So we take light, soft wood. We cut grooves all along it. Some lances were even hollow.
- `crown` And no sharp point. A little crown, with three blunt teeth. They hold on to the steel, and share the blow.
- `break` So at the hit, the lance bends, and it bursts. The wood breaks, so my ribs do not.
- `oak` My rival did not trust soft wood. He brought solid oak. It did not break at all. So something else had to fly.
- `points` And a broken lance is a point for me. But if only the little tip breaks, it counts for almost nothing.
- `joke` And who wins every joust? The carpenter. Today, he sold us forty lances.

Sources: light wood, fluted or hollow, crown of three or four points: [World History](https://www.worldhistory.org/Jousting), [Medievalists](https://www.medievalists.net/2022/11/lance/); points for a broken lance, little for the tip only: [scoring](https://www.macs.hw.ac.uk/~hwloidl/hundredyearswar.com/Books/History/Scoring.htm).

## greatsword (guard): How fast was a sword as long as a man?
- `ask` How fast was a sword as long as a man?
- `teller` You think it is too heavy to move. Everybody does. So let us weigh it.
- `weigh` On this side, my sword. On that side, my cat. And the cat wins.
- `lever` Three kilos. And look at the long handle. One hand pulls, the other pushes. A little move here, a very big one up there.
- `roll` And I never stop it. One cut rolls into the next. It is stopping that makes you tired.
- `circle` That is why guards loved it. One man, one big circle. And a whole crowd stays away from his master.
- `beam` But use it outside. My friend tried it in the tavern. The sword is still there.
- `joke` What is the hardest enemy of a sword like this? A door.

Sources: about 1.4 to 3.2 kg, heavier ones for parades, the lever and the swing kept going: [ARMA](https://thearma.org/essays/twohandedgreatsword.html), [Zweihander](https://en.wikipedia.org/wiki/Zweih%C3%A4nder); one against many, bodyguards: [Iberian montante](https://ageaeditora.com/en/an-overview-of-the-iberian-montante).

## pigface (knight, cavalier, guard): Why does this helmet have a pig's face?
- `ask` Why does this helmet have a pig's face?
- `teller` Go on, laugh. Everybody laughs. But this nose has saved my own nose many times.
- `flat` This one is flat. The point comes straight at it, and the whole blow goes into my face.
- `slope` Now the nose. There is nothing flat to hit. The same point slides off to the side, and it is gone.
- `holes` And it is full of holes, to breathe. But most are on the right. The left side is the one the enemy hits.
- `lift` Too hot? Too dark? It opens like a door. And if I pull out two little pins, the whole face comes off.
- `dog` And we never called it a pig. The Germans called it the hound's hood. So please. It is a dog.
- `joke` But he is quite sure that we are family.

Sources: the muzzle turns blows away, breathing holes mostly on the right, hinged and removable visor: [Musee de l'Armee](https://www.musee-armee.fr/en/collections/museum-treasures/hounskull-bascinet.html), [Bascinet](https://en.wikipedia.org/wiki/Bascinet), [myArmoury](https://myarmoury.com/feature_spot_bascinet.html); Hundsgugel, hound's hood: the same pages.

## crossbow (fletcher): Why was the crossbow so slow and so feared?
- `ask` Why was the crossbow so slow and so feared?
- `teller` I make arrows for the bow. In one minute, a good archer shoots ten. The crossbow? Two. Maybe three.
- `stirrup` Because this little bow is too strong for your arms. So put your foot in the ring, hook the string to your belt, and stand up.
- `nut` The string sits behind this little wheel. It holds it for as long as you like. Now touch the trigger. The wheel turns, and it is gone.
- `learn` And here is why it was feared. An archer needs years to learn. With this, the baker needs a few weeks.
- `armour` A baker who can stop a knight in armour. You can imagine what the knights thought about that.
- `ban` In eleven thirty-nine, the Church forbade it between Christians. Everybody listened. And almost nobody obeyed.
- `joke` Me? I like the bow. Ten arrows a minute. I sell them one by one.

Sources: two to four bolts a minute against ten or more arrows, weeks against years: [History Hit](https://www.historyhit.com/what-was-the-difference-between-the-crossbow-and-longbow-in-medieval-warfare/); stirrup, belt hook, nut: [h2g2](https://h2g2.com/entry/A1128827); the council of 1139: [Lateran II](https://brewminate.com/lateran-ii-medieval-crossbow-ban/).

## halberd (guard): How did one weapon do the work of three?
- `ask` How did one weapon do the work of three?
- `teller` This is a halberd. A long stick, with some iron on top. And knights were afraid of it.
- `point` One. The point. Put ten of us in a row, and no horse wants to come any closer.
- `axe` Two. The axe. On a stick this long, it comes down much faster than any sword.
- `guess` And three, this thing at the back. What is it for? No, not for my hat.
- `hook` It is a hook. It catches the rider from behind. One good pull, and he walks home.
- `farmer` It is cheap, and any farmer can learn it. With this, Swiss farmers beat an army of knights.
- `joke` And in September, it is also very good for apples.

Sources: point, axe and hook, cheap, the main Swiss weapon of the time: [Halberd](https://en.wikipedia.org/wiki/Halberd), [Met](https://www.metmuseum.org/art/collection/search/25898); Morgarten 1315, knights pulled off their horses: [EBSCO](https://www.ebsco.com/research-starters/military-history-and-science/swiss-victory-morgarten-over-habsburg-forces), [warhistoryonline](https://www.warhistoryonline.com/medieval/battle-morgarten-mm.html).

## linen (tailor): Could armour made of cloth stop an arrow?
- `ask` Could armour made of cloth stop an arrow?
- `teller` People laugh at the tailor. Then the arrows come, and nobody laughs any more.
- `one` One layer of linen stops nothing. So I take thirty. One on top of the other, and I sew them together, very tight.
- `brake` Now look inside. The arrow has to cut every single one. Each layer takes a little of its speed. And here, it stops.
- `close` Always? No. A strong bow, from very close, can still go through. So do not stand very close.
- `rival` Another tailor wanted to save cloth. He put in only three layers. His customer came back. Very fast.
- `cheap` And it is made of old shirts and old sheets. So a poor soldier could buy one. And a rich knight wore it too, under his steel.
- `joke` There is only one problem. Summer.

Sources: twenty-five to thirty layers and a deerskin: [Book and Sword](https://www.bookandsword.com/armour-in-texts/french-and-burgundian-military-ordinances/); shot at with a bow: [test](https://willscommonplacebook.blogspot.com/2011/12/english-longbow-testing-against-various.html); under and over other armour, old linen: [Gambeson](https://en.wikipedia.org/wiki/Gambeson).

## shield (carpenter): Why didn't a wooden shield split in two?
- `ask` Why didn't a wooden shield split in two?
- `teller` Hit a board with an axe, and you have two small boards. So a shield is much more than wood.
- `planks` We start with thin planks of light wood, glued side by side. Light, because you must hold it up all day.
- `skin` Then the skin, glued on both faces. And round the edge, a strip of wet hide. It dries, it shrinks, and it squeezes everything tight.
- `trap` Now the axe comes. It bites into the edge, and it stays there. Turn your shield, and he has lost his axe.
- `grip` And how do you hold it? By one handle, in the middle, behind this iron bowl. So your hand is safe, and the shield can turn.
- `push` Do not hide behind it. Push it forward, and stop the blow before it is strong. The iron bowl is also very good for noses.
- `joke` My rival made one of solid oak. The best shield in the world. Nobody ever lifted it.

Sources: light planks, skin, rawhide rim, the shield used actively: [ScienceNordic](https://sciencenordic.com/denmark-history-society--culture/archaeologist-discovers-a-new-style-of-viking-combat/1439059); the blade caught in the edge: [Shield damages](https://www.patreon.com/posts/shield-damages-42237130), [myArmoury](https://myarmoury.com/talk/viewtopic.php?p=87393).

## cannon (engineer): Why did the first cannons blow up?
- `ask` Why did the first cannons blow up?
- `teller` The enemy was afraid of our new cannon. But not as much as we were.
- `barrel` Nobody could make one big tube of iron. So we made it like a barrel. Long iron bars, side by side, and red-hot rings around them.
- `load` The powder goes in its own pot, at the back. A wooden wedge keeps it shut. And a round stone goes in at the front.
- `fire` Touch it with fire, and the powder turns into hot gas. It wants to get out. And the only way out is behind the stone.
- `burst` But one bad joint between two bars, or a stone that gets stuck, and the gas finds another way out.
- `bell` So who saved us? The men who make the bells. They poured it in bronze, all in one piece. No joints at all.
- `joke` Did our cannon work? What? Speak louder. I cannot hear you.

Sources: bars and hoops, powder chamber and wedge, stone balls, gas that leaks, bad welds: [Bombard](https://en.wikipedia.org/wiki/Bombard_(weapon)), [Cabinet Oxford](https://www.cabinet.ox.ac.uk/node/7221), [NPS](https://www.nps.gov/casa/historyculture/cannon.htm); cast by bell founders: [first guns](https://webarchive.library.unt.edu/glasstire/20130115232920/http:/www.riv.co.nz/rnza/hist/gun/firstgun.htm), [founders](https://losthistory.net/rnza/hist/gun/found.htm).

## gatetrap (stonemason): Why was it a trap to walk through a castle gate?
- `ask` Why was it a trap to walk through a castle gate?
- `teller` A gate is a hole in my wall. It is the weakest place of all. So I made it the worst place to be.
- `turn` In some castles, the way in turns. So you cannot run at the door with a ram. And your side is open to my archers.
- `passage` Behind the door, a long passage. The first men run in. They shout. They think they have won.
- `shut` Then an iron gate falls in front of them. And another one falls behind. Now they are in a box.
- `holes` Look at the walls. Little slits. Now look up. Holes in the ceiling. And we have a lot of stones up there.
- `streets` And the crooked streets of the town? People say that they were a trap too. No. We just cannot build straight.
- `joke` Last week, both gates came down on the baker. We had fresh bread all night.

Sources: several portcullises, holes above, slits at the sides: [PBS](https://www.pbs.org/wgbh/nova/lostempires/trebuchet/gatehouse.html), [HowStuffWorks](https://history.howstuffworks.com/historical-figures/castle3.htm); the way in that turns: [Bent entrance](https://en.wikipedia.org/wiki/Bent_entrance). Crooked streets as a planned trap: not confirmed, said to be only houses.
