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

## arch (stonemason, about 44 s): Why does a stone arch not fall down?
- `ask` (0.5) Why does a stone arch not fall down?
- `teller` (0.4) You think it is the mortar. It is not. It is the shape.
- `frame` (0.5) First, we build a frame of wood, and we lay the stones on it.
- `wedge` (0.6) Each stone is a wedge, wider at the top. It wants to drop, but its neighbours are in the way.
- `early` (1.3) My apprentice was in a hurry. One stone was missing, and he took the wood away.
- `key` (0.6) That stone goes in the middle: the keystone. Now the ring is closed.
- `strike` (1) Then comes the scary part. We take the wood away. It settles a little, and it stands.
- `push` (0.7) But the weight still pushes, down and out, at both feet. So we need thick walls, or a stone arm outside to push back.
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
- `story` (0.8) The enemy climbs, and the wall blocks his sword arm. I stand above, and mine is free. Clever, right?
- `doubt` (0.6) Too clever. Nobody has ever found a medieval text that says so.
- `fencer` (0.7) The idea shows up around 1902, from a writer who loved fencing.
- `both` (0.8) And many castles have stairs that turn the other way. Same walls. Same enemies.
- `why` (0.4) So why clockwise? Maybe it was easier to walk.
- `habit` (0.6) Maybe it was just how the masons did it. Nobody knows for sure.
- `joke` (1.5) And if the enemy is already on my stairs, I have a bigger problem.

Sources: [Newcastle Castle](https://www.newcastlecastle.co.uk/castle-blog/spiral-stairs), [James Wright](https://triskeleheritage.triskelepublishing.com/mediaeval-mythbusting-blog-2-the-man-who-invented-the-spiral-staircase-myth/), stairs the other way are common: [Tastes of History](https://www.tastesofhistory.co.uk/post/dispelling-some-myths-spiral-staircases).
