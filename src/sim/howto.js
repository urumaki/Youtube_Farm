// "How it works" (owner 2026-12-22, docs/superpowers/specs/2026-12-22-howto-design.md): at most three days a month the Short explains how
// something of the Middle Ages works, told by a named villager of that trade. It always opens with a question. That day the kingdom
// stands still: nothing is simulated or saved, and the next day has the next number (src/howto.js).
// Every claim in a line has been checked against a source (docs/superpowers/specs/2026-12-22-howto-*.md); look it up again before changing one.
import { rand01 } from './prng.js';
import { STORIES } from './stories.js';
import { timelapseDay } from './featured.js';

export const PER_MONTH = 3, GAP_DAYS = 7, CHANCE = 0.2;

/** The one who answers in the Q&A Short: a villager like any other (the plain rig and cap), in a blue nobody's trade wears. No subscriber. */
export const CREATOR = { color: '#2f6fc4' };

/**
 * The episodes, in the order of the queue: write a new one at the TOP (owner 2026-12-23, queueOf below). jobs: who can tell it, the first trade that has a named villager; title: the question, on screen;
 * video: the title on YouTube, tags: its hashtags, 5 at most (chosen 2026-12-23 from 67 like Shorts with more than a million views, docs/FEATURES.md);
 * answer: one line for the description; draft: waits for the owner's approval; shots: [{ id, say: [lines], hold }], `hold` seconds
 * of picture after the last word. The first line is always a question. The last shot is END, the same for all.
 */
export const END = { id: 'end', say: ['Subscribe to move in. Tomorrow, the kingdom goes on.'], hold: 1.6 };
export const EPISODES = [
  { id: 'arrowout', jobs: ['physician', 'barber'], draft: true, title: 'How do you get an arrow out of a man?',
    video: 'Never Pull an Arrow Out. Do This Instead', tags: '#medieval #medicine #history #didyouknow #shorts',
    answer: 'Not by pulling: the hooks tear. The healer pushed it through, or covered the hooks with hollow reeds and drew it out, then washed the wound with wine and dressed it with honey.',
    shots: [
      { id: 'ask', say: ['How do you get an arrow out of a man?'], hold: 0.5 },
      { id: 'teller', say: ['Everybody says: pull it. Please, do not pull it. Look, I will show you on a ham.'], hold: 0.4 },
      { id: 'hooks', say: ['See these two hooks? Going in, they slide. Coming out, they open everything on the way.'], hold: 0.8 },
      { id: 'pull', say: ['My neighbour pulled anyway. He pulled very hard. He got the stick. The point stayed inside.'], hold: 0.9 },
      { id: 'push', say: ['So, is the point nearly out on the other side? Then I push. It leaves the way it was going, point first, hooks and all.'], hold: 0.8 },
      { id: 'reeds', say: ['If not, the old books have a trick. Two hollow reeds, one over each hook. Now the hooks touch nothing. And out it comes.'], hold: 1 },
      { id: 'honey', say: ['Then I wash the wound with wine, and I cover it with honey. I do not know why it works. But it works.'], hold: 0.8 },
      { id: 'joke', say: ['The man is fine. And the ham? The ham was delicious.'], hold: 1.5 },
    ] },
  { id: 'fullplate', jobs: ['blacksmith'], draft: true, title: 'What could stop a man in full armour?',
    video: 'How to Beat a Knight in Full Armour', tags: '#armor #knight #medieval #history #shorts',
    answer: 'Not the edge of a sword: it slides off. A hammer that bends the steel, a point in the gaps, or wrestling him to the ground.',
    shots: [
      { id: 'ask', say: ['What could stop a man in full armour?'], hold: 0.5 },
      { id: 'teller', say: ['I make this armour. So I know exactly how to beat it. Do not tell my customers.'], hold: 0.4 },
      { id: 'slide', say: ['First idea: a sword. No. Every plate is round. The edge finds nothing to bite, and it slides away.'], hold: 0.8 },
      { id: 'hammer', say: ['So they brought a hammer. It does not cut the steel. It bends it in. And the head inside rings like a bell.'], hold: 0.9 },
      { id: 'gaps', say: ['But a man in armour must still bend. So there are gaps. Under the arm. Behind the knee. And here, at the eyes.'], hold: 0.7 },
      { id: 'half', say: ['So hold your sword by the blade. Yes, by the blade. Now it is a short spear, and the point goes into the gap.'], hold: 0.9 },
      { id: 'wrestle', say: ['And if nothing works, pull him over. On his back, with a dagger at his nose, every knight becomes very polite.'], hold: 1 },
      { id: 'joke', say: ['In twenty years, nobody has come back to complain about my armour. I hope that is a good sign.'], hold: 1.5 },
    ] },
  { id: 'lance', jobs: ['knight', 'cavalier', 'guard'], draft: true, title: 'Why was a jousting lance made to break?',
    video: 'Why Jousting Lances Were Made to Break', tags: '#jousting #knight #medieval #history #shorts',
    answer: 'A weak lance takes the blow by breaking, so the riders live, and every broken lance gave points.',
    shots: [
      { id: 'ask', say: ['Why was a jousting lance made to break?'], hold: 0.5 },
      { id: 'teller', say: ['For war, I want a lance that never breaks. For the joust, I want a very bad one.'], hold: 0.4 },
      { id: 'wood', say: ['So we take light, soft wood. We cut grooves all along it. Some lances were even hollow.'], hold: 0.7 },
      { id: 'crown', say: ['And no sharp point. A little crown, with three blunt teeth. They hold on to the steel, and share the blow.'], hold: 0.7 },
      { id: 'break', say: ['So at the hit, the lance bends, and it bursts. The wood breaks, so my ribs do not.'], hold: 1.1 },
      { id: 'oak', say: ['My rival did not trust soft wood. He brought solid oak. It did not break at all. So something else had to fly.'], hold: 1.1 },
      { id: 'points', say: ['And a broken lance is a point for me. But if only the little tip breaks, it counts for almost nothing.'], hold: 0.8 },
      { id: 'joke', say: ['And who wins every joust? The carpenter. Today, he sold us forty lances.'], hold: 1.5 },
    ] },
  { id: 'greatsword', jobs: ['guard'], draft: true, title: 'Could you fight with a sword as long as a man?',
    video: 'Were Giant Swords Really Slow and Heavy?', tags: '#sword #medieval #weapons #history #shorts',
    answer: 'Faster than it looks: it weighed about three kilos, the long handle is a lever, and one cut rolls into the next.',
    shots: [
      { id: 'ask', say: ['Could you fight with a sword as long as a man?'], hold: 0.5 },
      { id: 'teller', say: ['You think it is too heavy to move. Everybody does. So let us weigh it.'], hold: 0.4 },
      { id: 'weigh', say: ['On this side, my sword. On that side, my cat. And the cat wins.'], hold: 1 },
      { id: 'lever', say: ['Three kilos. And look at the long handle. One hand pulls, the other pushes. A little move here, a very big one up there.'], hold: 0.7 },
      { id: 'roll', say: ['And I never stop it. One cut rolls into the next. It is stopping that makes you tired.'], hold: 0.8 },
      { id: 'circle', say: ['That is why some guards loved it. One man, one big circle. And a whole crowd stays away from the master he guards. But only use it outside.'], hold: 0.6 },
      { id: 'beam', say: ['My friend tried it in the tavern. The sword is still there.'], hold: 1 },
      { id: 'joke', say: ['What is the worst enemy of a sword like this? A door.'], hold: 1.6 },
    ] },
  { id: 'pigface', jobs: ['knight', 'cavalier', 'guard'], draft: true, title: 'Why does this helmet have a pig\'s face?',
    video: 'Why Knights Wore a Pig\'s Face', tags: '#knight #helmet #medieval #history #shorts',
    answer: 'The long nose turns blows aside, leaves room to breathe, and the whole face lifts like a lid.',
    shots: [
      { id: 'ask', say: ['Why does this helmet have a pig\'s face?'], hold: 0.5 },
      { id: 'teller', say: ['Go on, laugh. Everybody laughs. But this nose has saved my own nose many times.'], hold: 0.4 },
      { id: 'flat', say: ['This one is flat. The point comes straight at it, and the whole blow goes into my face.'], hold: 0.8 },
      { id: 'slope', say: ['Now the nose. There is nothing flat to hit. The same point slides off to the side, and it is gone.'], hold: 0.9 },
      { id: 'holes', say: ['And it is full of holes, to breathe. But most are on the right. The left side is the one the enemy hits.'], hold: 0.8 },
      { id: 'lift', say: ['Too hot? Too dark? It lifts like the lid of a pot. And if I pull out two little pins, the whole face comes off.'], hold: 0.8 },
      { id: 'dog', say: ['And we never called it a pig. The Germans called it the hound\'s hood. So please. It is a dog.'], hold: 0.8 },
      { id: 'joke', say: ['But the pig is quite sure that we are family.'], hold: 1.8 },
    ] },
  { id: 'crossbow', jobs: ['fletcher'], draft: true, title: 'Why was the crossbow so slow and so feared?',
    video: 'The Weapon the Church Tried to Ban', tags: '#crossbow #medieval #weapons #history #shorts',
    answer: 'It is bent with the legs, so it shoots only two or three times a minute, but very hard, and anybody can learn it in weeks.',
    shots: [
      { id: 'ask', say: ['Why was the crossbow so slow and so feared?'], hold: 0.5 },
      { id: 'teller', say: ['I make arrows for the bow. In one minute, a good archer shoots ten. The crossbow? Two. Maybe three.'], hold: 0.4 },
      { id: 'stirrup', say: ['Because this little bow is too strong for your arms. So put your foot in the ring, hook the string to your belt, and stand up.'], hold: 0.9 },
      { id: 'nut', say: ['The string sits behind this little wheel. It holds it for as long as you like. Now touch the trigger. The wheel turns, and it is gone.'], hold: 0.3 },
      { id: 'learn', say: ['And here is why it was feared. An archer needs years to learn. With this, the baker needs a few weeks.'], hold: 0.9 },
      { id: 'armour', say: ['A baker who can stop a knight in armour. You can imagine what the knights thought about that.'], hold: 0.8 },
      { id: 'ban', say: ['In eleven thirty-nine, the Church forbade it between Christians. The bow too. Everybody listened. And almost nobody obeyed.'], hold: 0.8 },
      { id: 'joke', say: ['Me? I like the bow. Ten arrows a minute. I sell them one by one.'], hold: 1.5 },
    ] },
  { id: 'halberd', jobs: ['guard'], draft: true, title: 'How did one weapon do the work of three?',
    video: 'Three Weapons on One Pole: the Halberd', tags: '#halberd #medieval #weapons #history #shorts',
    answer: 'The halberd: a point to keep riders away, an axe to strike from far, and a hook to pull a knight off his horse.',
    shots: [
      { id: 'ask', say: ['How did one weapon do the work of three?'], hold: 0.5 },
      { id: 'teller', say: ['This is a halberd. A long stick, with some iron on top. And knights were afraid of it.'], hold: 0.4 },
      { id: 'point', say: ['One. The point. Put ten of us in a row, and no horse wants to come any closer.'], hold: 0.9 },
      { id: 'axe', say: ['Two. The axe. On a stick this long, it hits much harder than any sword.'], hold: 0.9 },
      { id: 'guess', say: ['And three, this thing at the back. What is it for? No, not for my hat.'], hold: 0.7 },
      { id: 'hook', say: ['It is a hook. It catches the rider from behind. One good pull, and he walks home.'], hold: 1.1 },
      { id: 'farmer', say: ['It is cheap, and any farmer can learn it. With this, Swiss farmers beat an army of knights.'], hold: 0.8 },
      { id: 'joke', say: ['And in September, it is also very good for apples.'], hold: 1.8 },
    ] },
  { id: 'linen', jobs: ['tailor'], draft: true, title: 'Could armour made of cloth stop an arrow?',
    video: 'Cloth Armour That Could Stop an Arrow', tags: '#armor #medieval #sewing #history #shorts',
    answer: 'Often, yes: twenty-five to thirty layers of old linen each take a little of its speed. A strong bow from very near could still go through.',
    shots: [
      { id: 'ask', say: ['Could armour made of cloth stop an arrow?'], hold: 0.5 },
      { id: 'teller', say: ['People laugh at the tailor. Then the arrows come, and nobody laughs any more.'], hold: 0.4 },
      { id: 'one', say: ['One layer of linen stops nothing. So I take thirty. One on top of the other, and I sew them together, very tight.'], hold: 0.8 },
      { id: 'brake', say: ['Now look inside. The arrow has to cut every single one. Each layer takes a little of its speed. And here, it stops.'], hold: 1 },
      { id: 'close', say: ['Always? No. A strong bow, from very close, can still go through. So do not stand very close.'], hold: 0.8 },
      { id: 'rival', say: ['Another tailor wanted to save cloth. He put in only three layers. His customer came back. Very fast.'], hold: 1.1 },
      { id: 'cheap', say: ['A good one is made of old shirts and old sheets. So a poor soldier could buy one. And a rich knight wore one too, under his steel.'], hold: 0.7 },
      { id: 'joke', say: ['There is only one problem. Summer.'], hold: 1.8 },
    ] },
  { id: 'shield', jobs: ['carpenter'], draft: true, title: 'Why didn\'t wooden shields split in two?',
    video: 'Why Wooden Shields Didn\'t Split in Two', tags: '#shield #viking #medieval #history #shorts',
    answer: 'Skin glued on both faces and a rawhide rim hold the light planks together, and the edge catches the blade.',
    shots: [
      { id: 'ask', say: ['Why didn\'t wooden shields split in two?'], hold: 0.5 },
      { id: 'teller', say: ['Hit a board with an axe, and you have two smaller boards. So a shield is much more than wood.'], hold: 0.4 },
      { id: 'planks', say: ['We start with thin planks of light wood, glued side by side. Light, because you must hold it up all day.'], hold: 0.7 },
      { id: 'skin', say: ['Then the skin, glued on both faces. And round the edge, a strip of wet hide. It dries, it shrinks, and it squeezes everything tight.'], hold: 0.9 },
      { id: 'trap', say: ['Now the axe comes. It bites into the edge, and it stays there. Turn your shield, and he has lost his axe.'], hold: 1.1 },
      { id: 'grip', say: ['And how do you hold it? By one handle, in the middle, behind this iron bowl. So your hand is safe, and the shield can turn.'], hold: 0.7 },
      { id: 'push', say: ['Do not hide behind it. Push it forward, and stop the blow before it has its full force. The iron bowl is also very good for noses.'], hold: 1 },
      { id: 'joke', say: ['My rival made one of solid oak. The best shield in the world. Nobody ever lifted it.'], hold: 1.6 },
    ] },
  { id: 'cannon', jobs: ['engineer'], draft: true, title: 'Why did the first cannons blow up?',
    video: 'Why the First Cannons Blew Up', tags: '#cannon #medieval #engineering #history #shorts',
    answer: 'They were built like a barrel, of iron bars and rings: one bad joint, a wrong ball or too strong a powder, and the gas broke out at the side.',
    shots: [
      { id: 'ask', say: ['Why did the first cannons blow up?'], hold: 0.5 },
      { id: 'teller', say: ['The enemy was afraid of our new cannon. But not as much as we were.'], hold: 0.4 },
      { id: 'barrel', say: ['Nobody could make one big tube of iron. So we made it like a barrel. Long iron bars, side by side, and red-hot rings around them.'], hold: 0.8 },
      { id: 'load', say: ['The powder goes in its own pot, at the back. A wooden wedge keeps it shut. And a round stone goes in at the front.'], hold: 0.7 },
      { id: 'fire', say: ['Touch it with fire, and the powder turns into hot gas. It wants to get out. And the only way out is past the stone.'], hold: 1 },
      { id: 'burst', say: ['But one bad joint between two bars, or a stone that gets stuck, and the gas finds another way out.'], hold: 1.1 },
      { id: 'bell', say: ['So who saved us? The men who make the bells. They poured our cannon in bronze, all in one piece. No joints at all.'], hold: 0.9 },
      { id: 'joke', say: ['Did our cannon work? What? Speak louder. I cannot hear you.'], hold: 1.6 },
    ] },
  { id: 'gatetrap', jobs: ['stonemason'], draft: true, title: 'Why was walking through a castle gate a trap?',
    video: 'Why a Castle Gate Was a Deadly Trap', tags: '#castle #medieval #architecture #history #shorts',
    answer: 'Behind the gate lay a passage with a second gate, holes in the ceiling and slits in the walls: whoever ran in was shut in a box.',
    shots: [
      { id: 'ask', say: ['Why was walking through a castle gate a trap?'], hold: 0.5 },
      { id: 'teller', say: ['A gate is a hole in my wall. So I made it the worst place to be.'], hold: 0.4 },
      { id: 'turn', say: ['In some castles, the way in turns. So you cannot run at the door with a ram. And your side is open to my archers.'], hold: 0.8 },
      { id: 'passage', say: ['Behind the door, a long passage. The first men run in. They shout. They think they have won.'], hold: 0.6 },
      { id: 'shut', say: ['Then a heavy gate, oak and iron, falls in front of them. And another one falls behind. Now they are in a box.'], hold: 1 },
      { id: 'holes', say: ['Look at the walls. Little slits. Now look up. Holes in the ceiling. And we have a lot of stones up there.'], hold: 1.1 },
      { id: 'joke', say: ['Last week, both gates shut the baker in. We had fresh bread all night.'], hold: 1.6 },
    ] },
  { id: 'moat', jobs: ['engineer', 'guard'], title: 'What was a castle moat really for?',
    video: 'What a Castle Moat Was Really For', tags: '#castle #medieval #history #didyouknow #shorts',
    answer: 'Above all it stopped the enemy from digging a tunnel under the wall, and kept rams, ladders and siege towers away from it.',
    shots: [
      { id: 'ask', say: ['What was a castle moat really for?'], hold: 0.5 },
      { id: 'teller', say: ['You think it is there because soldiers cannot swim. No. Look under the wall.'], hold: 0.4 },
      { id: 'tunnel', say: ['My worst enemy does not climb. He digs. A tunnel, right under my wall, held up with wooden props.'], hold: 0.7 },
      { id: 'fall', say: ['Then he sets fire to the props, and he runs. The tunnel falls in. And my wall comes down with it.'], hold: 1.4 },
      { id: 'flood', say: ['Now, dig the same tunnel under a moat. One crack in the roof, and the water comes in first.'], hold: 1.2 },
      { id: 'tower', say: ['And up here? The ram, the ladder, the big tower on wheels. None of them can cross water.'], hold: 0.8 },
      { id: 'dry', say: ['Many moats had no water at all. A deep, dry ditch is still a very bad place to stand.'], hold: 0.7 },
      { id: 'joke', say: ['And if it was wet, do not swim in it. Our toilets empty there.'], hold: 1.5 },
    ] },
  { id: 'mail', jobs: ['knight', 'cavalier', 'guard'], title: 'How can a shirt full of holes stop a sword?',
    video: 'A Shirt Full of Holes That Stops a Sword', tags: '#chainmail #medieval #armor #history #shorts',
    answer: 'The edge lands on many linked rings at once, each riveted shut, and the padding under them takes the blow.',
    shots: [
      { id: 'ask', say: ['How can a shirt full of holes stop a sword?'], hold: 0.5 },
      { id: 'teller', say: ['My shirt is made of thousands of little iron rings. And I trust it with my life.'], hold: 0.4 },
      { id: 'weave', say: ['Each ring goes through four others. Two above, two below. So no ring is ever alone.'], hold: 0.7 },
      { id: 'cut', say: ['A sword cut lands on many rings at once. They share it, and the edge cannot bite.'], hold: 0.9 },
      { id: 'rivet', say: ['But look how a ring is closed. If the ends only touch, a hard blow opens it. So we flatten them, and close them with a tiny rivet.'], hold: 1.2 },
      { id: 'padding', say: ['The rings stop the edge, not the punch. So under them, I wear a thick padded coat.'], hold: 0.7 },
      { id: 'point', say: ['What do I fear? A thin, sharp point. It goes into one single ring, and pushes until it bursts.'], hold: 0.9 },
      { id: 'joke', say: ['It bends like cloth, and it stops a sword. It is also very, very cold in winter.'], hold: 1.5 },
    ] },
  { id: 'trebuchet', jobs: ['engineer', 'carpenter'], title: 'How did a trebuchet throw a stone so far?',
    video: 'The Trick That Made the Trebuchet So Deadly', tags: '#trebuchet #medieval #engineering #history #shorts',
    answer: 'A heavy box falls on the short arm, the long arm whips up, and the sling lets the stone go at the right moment.',
    shots: [
      { id: 'ask', say: ['How did a trebuchet throw a stone so far?'], hold: 0.5 },
      { id: 'teller', say: ['No spring. No twisted rope. Just something heavy, that wants to fall.'], hold: 0.4 },
      { id: 'box', say: ['This box is full of earth and stones. It weighs as much as a small herd of cows.'], hold: 0.7 },
      { id: 'lever', say: ['It hangs on the short arm. The stone is on the long arm. So when the box drops a little, the other end flies a long way.'], hold: 0.8 },
      { id: 'sling', say: ['But here is the real trick. The sling. It swings round like a second arm, and makes the stone much faster.'], hold: 0.8 },
      { id: 'pin', say: ['One end is tied. The other is only a ring, on a hook. At the right moment, it slips off. And the stone is free.'], hold: 1 },
      { id: 'bend', say: ['Bend the hook a little, and the ring slips off sooner, or later.'], hold: 0.4 },
      { id: 'aim', say: ['Sooner, and the stone flies high. Later, and it flies low. That is how I aim.'], hold: 0.7 },
      { id: 'wall', say: ['Then we do it again. The same place, all day long. And in the end, the wall gives up.'], hold: 1.4 },
      { id: 'joke', say: ['Always stand at the side. Never in front of it. Ask my hat.'], hold: 1.5 },
    ] },
  { id: 'oil', jobs: ['cook'], title: 'Did castles really pour boiling oil on the enemy?',
    video: 'The Boiling Oil Myth', tags: '#castle #medieval #history #mythbusting #shorts',
    answer: 'Almost never: oil was too precious. Boiling water, hot sand and stones did the job.',
    shots: [
      { id: 'ask', say: ['Did castles really pour boiling oil on the enemy?'], hold: 0.5 },
      { id: 'teller', say: ['My good oil? On them? Do you know what oil costs?'], hold: 0.5 },
      { id: 'price', say: ['We cook with it, and we light our lamps with it. And in a siege, nobody can bring us more.'], hold: 0.7 },
      { id: 'water', say: ['So we use what we have. Water. It is free, it boils, and it gets in through every gap.'], hold: 1.1 },
      { id: 'sand', say: ['Even better, hot sand. It slides under the armour, and it stays there. You cannot shake it out.'], hold: 1.1 },
      { id: 'holes', say: ['See these holes in the floor, right above the gate? That is what they are for. That, and big stones.'], hold: 0.9 },
      { id: 'fire', say: ['And cold water, too. When they light a fire against our gate, we put it out from up here.'], hold: 0.9 },
      { id: 'debate', say: ['Did anybody ever use oil? A few old stories say so. But it was rare.'], hold: 0.6 },
      { id: 'joke', say: ['Oil is for onions. For enemies, we have yesterday\'s soup.'], hold: 1.5 },
    ] },
  { id: 'chest', jobs: ['priest', 'bishop'], title: 'Why did this chest need three keys?',
    video: 'Why This Chest Needed Three People to Open It', tags: '#history #medieval #locks #didyouknow #shorts',
    answer: 'Three people each kept one key, so none of them could open it alone.',
    shots: [
      { id: 'ask', say: ['Why did this chest need three keys?'], hold: 0.5 },
      { id: 'teller', say: ['Inside is the money of the whole village. And one of my two helpers loves money.'], hold: 0.5 },
      { id: 'log', say: ['First, the chest. We hollowed it out of one big oak, and wrapped it in iron. Good luck carrying it away.'], hold: 0.7 },
      { id: 'wards', say: ['Now look inside a lock. Little iron walls stand in the way. Only a key with the right gaps can turn.'], hold: 0.8 },
      { id: 'wrong', say: ['The wrong key? It hits a wall, and it stops.'], hold: 0.8 },
      { id: 'three', say: ['But a key can be stolen, and a man can be tempted. So, three locks. Three keys. Three different people.'], hold: 0.8 },
      { id: 'alone', say: ['One of us comes back at night, alone. Click. One lock opens. The other two just look at him.'], hold: 1.1 },
      { id: 'open', say: ['It only opens when all three of us stand here together. So everybody watches everybody.'], hold: 0.9 },
      { id: 'joke', say: ['It works very well. Until one of us loses his key.'], hold: 1.5 },
    ] },
  { id: 'honey', jobs: ['beekeeper'], title: 'How do bees turn flowers into honey?',
    video: 'How Bees Really Make Honey', tags: '#bees #honey #nature #beekeeping #shorts',
    answer: 'They carry nectar home, pass it from mouth to mouth, and fan it with their wings until most of the water is gone.',
    shots: [
      { id: 'ask', say: ['How do bees turn flowers into honey?'], hold: 0.5 },
      { id: 'teller', say: ['What the flower gives them is not honey. It is sweet water. The bees do the rest.'], hold: 0.4 },
      { id: 'flower', say: ['She drinks it with her long tongue, and carries it home in a second stomach, made only for that.'], hold: 0.7 },
      { id: 'pass', say: ['At home, she gives it to another bee. From mouth to mouth. And something in their spit begins to change the sugar.'], hold: 0.7 },
      { id: 'fan', say: ['Then they spread it in the comb, and they all beat their wings. The wind dries it. Hour after hour.'], hold: 0.8 },
      { id: 'thick', say: ['Nectar is mostly water. Honey has very little. So nothing can grow in it, and it does not go bad.'], hold: 0.7 },
      { id: 'cap', say: ['When it is thick enough, they close the little room with a lid of wax. Food for the winter.'], hold: 0.8 },
      { id: 'one', say: ['And one bee, in her whole life? She makes about one small drop of it. Less than a spoon.'], hold: 0.9 },
      { id: 'joke', say: ['So I say thank you before I take it. And then I run.'], hold: 1.5 },
    ] },
  { id: 'crane', jobs: ['carpenter', 'stonemason'], title: 'How did they lift stones to the top of a cathedral?',
    video: 'The Human Hamster Wheel That Built Cathedrals', tags: '#cathedral #engineering #medieval #history #shorts',
    answer: 'With a wheel as tall as a house: a man walked inside it, and its axle wound up the rope.',
    shots: [
      { id: 'ask', say: ['How did they lift stones to the top of a cathedral?'], hold: 0.5 },
      { id: 'teller', say: ['No engine. No ox could climb up here. So we built a wheel, and we put a man inside.'], hold: 0.4 },
      { id: 'walk', say: ['He just walks. Up, up, up, and he never gets anywhere. But the wheel turns.'], hold: 0.7 },
      { id: 'axle', say: ['The rope winds round this thin axle. The wheel is ten times wider. So he pulls with ten times his strength, but slowly.'], hold: 0.8 },
      { id: 'grip', say: ['Iron claws hold the stone. The heavier the stone, the harder they bite.'], hold: 0.8 },
      { id: 'brake', say: ['Most of our cranes had no brake. So he must never trip. If the stone falls, the wheel spins, and he spins with it.'], hold: 1.3 },
      { id: 'climb', say: ['And when the wall grows, the crane goes up with it, floor after floor, until it stands under the roof.'], hold: 0.8 },
      { id: 'left', say: ['Nobody takes it down. One day the roof will need it again. So in a few old churches, the wheel is still up there today.'], hold: 0.8 },
      { id: 'joke', say: ['He walks all day, and at night he is still in the same place. Like my mother says about me.'], hold: 1.5 },
    ] },
  { id: 'toilet', jobs: ['jester', 'beggar'], title: 'Where did castle toilets empty?',
    video: 'Where a Castle Toilet Really Went', tags: '#castle #medieval #history #funfacts #shorts',
    answer: 'Straight down: a seat in the thick wall, over a drop into the moat or a pit that somebody had to empty.',
    shots: [
      { id: 'ask', say: ['Where did castle toilets empty?'], hold: 0.5 },
      { id: 'teller', say: ['Down. Just down. Come, I will show you the little box on the wall.'], hold: 0.4 },
      { id: 'box', say: ['It hangs outside, over nothing. A stone seat, with a hole. And under the hole, fresh air.'], hold: 0.8 },
      { id: 'drop', say: ['So everything falls. Into the moat, if you have one. Never walk along that side.'], hold: 1 },
      { id: 'shaft', say: ['Other castles hide it inside the wall. A long shaft, down to a pit.'], hold: 0.7 },
      { id: 'pit', say: ['And one day, the pit is full. So a man comes with a shovel, at night, because of the smell. They paid him very well.'], hold: 0.8 },
      { id: 'clothes', say: ['And we hung our best clothes right beside it. People said the smell kept the fleas and the moths away.'], hold: 0.8 },
      { id: 'name', say: ['So the toilet and the clothes room had one name. The garderobe. It is the same word as your wardrobe.'], hold: 0.7 },
      { id: 'joke', say: ['So yes, my best clothes smell terrible. But look! No holes.'], hold: 1.5 },
    ] },
  { id: 'woodpecker', jobs: ['woodcutter', 'hunter'], title: 'Why does a woodpecker never get a headache?',
    video: 'Why a Woodpecker Never Gets a Headache', tags: '#woodpecker #birds #nature #naturefacts #shorts',
    answer: 'Not because of a cushion: its head is a stiff hammer, and its brain is so small and light that the blow does not hurt it.',
    shots: [
      { id: 'ask', say: ['Why does a woodpecker never get a headache?'], hold: 0.5 },
      { id: 'teller', say: ['I hit this tree all day, and my head hurts. He hits it with his face.'], hold: 0.4 },
      { id: 'fast', say: ['Up to twenty times in one second. Watch it slowly. The neck pulls back, and the whole body throws the beak.'], hold: 0.7 },
      { id: 'cushion', say: ['People say there is a cushion in its head. But a cushion makes a bad hammer. The skull is stiff, and it wastes nothing.'], hold: 0.7 },
      { id: 'brain', say: ['The secret is smaller. Its brain weighs almost nothing. A small, light thing can take a much harder stop.'], hold: 0.8 },
      { id: 'eye', say: ['Just before each blow, it shuts its eyes. So no splinters get in.'], hold: 0.7 },
      { id: 'tongue', say: ['And now the strange part. Its tongue is so long that it goes round the back of its skull.'], hold: 0.9 },
      { id: 'grub', say: ['Into the hole, round the corner, and there is the worm. It never knocked on the door. Well, it did.'], hold: 1 },
      { id: 'joke', say: ['He eats, and I still have half a tree. I think I need a longer tongue.'], hold: 1.5 },
    ] },
  { id: 'helm', jobs: ['cavalier', 'knight', 'guard'], title: 'Why was this knight blind when the lance hit him?',
    video: 'Why Knights Went Blind Right Before Impact', tags: '#knight #medieval #jousting #history #shorts',
    answer: 'His helmet has one slit, far up: he sees only while he leans forward, and he lifts his head just before the blow.',
    shots: [
      { id: 'ask', say: ['Why was this knight blind when the lance hit him?'], hold: 0.5 },
      { id: 'teller', say: ['Because he wanted to be. Look at this helmet. Where are the eyes?'], hold: 0.5 },
      { id: 'slit', say: ['Up here. One thin slit, almost on top. If I sit up straight, I see only the sky.'], hold: 0.8 },
      { id: 'lean', say: ['So I ride leaning forward. Now the slit looks straight ahead, and I can aim.'], hold: 0.8 },
      { id: 'lift', say: ['Then, one moment before the hit, I sit up. And I see nothing but sky.'], hold: 0.3 },
      { id: 'hit', say: ['The lance breaks into a thousand splinters. And they find no eyes. Only smooth steel.'], hold: 1.3 },
      { id: 'fixed', say: ['The helmet is screwed to my chest. So my head cannot snap back. It cannot turn, either.'], hold: 0.8 },
      { id: 'war', say: ['For war, it was useless. You must see who is behind you. This one was only for the joust.'], hold: 0.7 },
      { id: 'joke', say: ['Did I win? I have no idea. I did not see it.'], hold: 1.5 },
    ] },
  { id: 'coins', jobs: ['merchant'], title: 'How did merchants spot a fake gold coin?',
    video: 'One of These Gold Coins Is Fake. Can You Tell?', tags: '#history #medieval #coins #gold #shorts',
    answer: 'By its edge, by the mark it leaves on a touchstone, by its weight, and by what is under the gold.',
    shots: [
      { id: 'ask', say: ['How did merchants spot a fake gold coin?'], hold: 0.5 },
      { id: 'teller', say: ['One of these two is a fake. Left, or right? Guess now.'], hold: 0.6 },
      { id: 'clip', say: ['First, the edge. Thieves shaved a little gold off, coin after coin. But these two are whole.'], hold: 0.5 },
      { id: 'stone', say: ['Then the touchstone, a smooth black stone. I rub both coins on it, next to a needle of real gold.', 'Same colour. All of them. A thin coat of gold can fool the stone.'], hold: 0.6 },
      { id: 'scales', say: ['So I weigh them. Gold is heavier than almost any metal. And the right one goes up. Too light!'], hold: 0.9 },
      { id: 'cut', say: ['Look under its skin. A thin coat of gold, and inside, only copper.'], hold: 0.7 },
      { id: 'bite', say: ['Did you guess it? And do not bite them. That mostly tests your teeth.'], hold: 1.3 },
    ] },
  { id: 'owl', jobs: ['falconer', 'hunter'], title: 'How does an owl hunt without making a sound?',
    video: 'Why You Never Hear an Owl Coming', tags: '#owl #birds #nature #naturefacts #shorts',
    answer: 'A comb, a velvet and a fringe on its feathers quiet the air, and its round face gathers every squeak.',
    shots: [
      { id: 'ask', say: ['How does an owl hunt without making a sound?'], hold: 0.6 },
      { id: 'teller', say: ['I hunt in these woods, and I never hear it coming. Neither does the mouse.'], hold: 0.4 },
      { id: 'face', say: ['First, it listens. That round face is a dish. It gathers every squeak and sends it to the ears.', 'One ear sits higher than the other, so the owl knows exactly where the mouse is.'], hold: 0.5 },
      { id: 'pigeon', say: ['Now, the wings. When a pigeon flies, the air rushes over the feathers and swirls. That is the noise you hear.'], hold: 0.5 },
      { id: 'comb', say: ['The owl has a tiny comb on the front edge. It splits the wind into small, quiet streams.'], hold: 0.6 },
      { id: 'fringe', say: ['On top, the feathers are soft as velvet. At the back, a loose fringe lets the air slip away without a hiss.'], hold: 0.6 },
      { id: 'swoop', say: ['Big wings, light body, slow flight. And the mouse hears nothing at all.'], hold: 2.8 },
    ] },
  { id: 'arrows', jobs: ['fletcher'], title: 'Why did archers carry so many kinds of arrows?',
    video: "The Arrow Your Enemy Can't Shoot Back", tags: '#archery #medieval #history #weapons #shorts',
    answer: 'Broad barbs to hunt, a thin point against mail, a whistle for signals, a bag of powder for fire, and one the enemy cannot shoot back.',
    shots: [
      { id: 'ask', say: ['Why did archers carry so many kinds of arrows?'], hold: 0.5 },
      { id: 'teller', say: ['Because every arrow has its own job.'], hold: 0.3 },
      { id: 'guess', say: ['And there is one the enemy can never shoot back. Guess which.'], hold: 1 },
      { id: 'broad', say: ['The broadhead, for hunting. Wide and sharp, with two barbs. It goes in easy. It does not come out easy.'], hold: 0.6 },
      { id: 'mail', say: ['The bodkin, for war. Long and thin, it bursts the rings of chain mail.'], hold: 0.8 },
      { id: 'plate', say: ['But on good steel plate, it mostly slides off.'], hold: 0.7 },
      { id: 'string', say: ['Marco Polo wrote about riders with heavy, wide arrows. Up close, they even cut the string of the enemy\'s bow.'], hold: 0.7 },
      { id: 'whistle', say: ['This one has holes in its head. It screams through the air. That is a signal: attack!'], hold: 0.7 },
      { id: 'fire', say: ['The fire arrow. A bag of powder behind the point, and a slow fuse. First it lands. Then it burns.'], hold: 0.8 },
      { id: 'reveal', say: ['And the one they cannot shoot back? This one.'], hold: 1.1 },
      { id: 'nock', say: ['It has no notch at the back. A little ring on my string holds it.', 'The enemy picks it up, and it slips right off his string.'], hold: 0.7 },
      { id: 'joke', say: ['He can only throw it. Good luck.'], hold: 1.4 },
    ] },
  { id: 'sword', jobs: ['blacksmith'], title: 'Why did smiths plunge a red-hot sword into water?',
    video: 'The One Second That Makes or Breaks a Sword', tags: '#sword #blacksmith #medieval #history #shorts',
    answer: 'The sudden cold locks the steel into its hardest form; a gentle second heat makes it tough again.',
    shots: [
      { id: 'ask', say: ['Why did smiths plunge a red-hot sword into water?'], hold: 0.5 },
      { id: 'teller', say: ['Because that one second decides if the sword is good, or broken.'], hold: 0.4 },
      { id: 'carbon', say: ['Pure iron is soft. Bake it for hours in charcoal, and its skin drinks in carbon. Now it is steel.'], hold: 0.6 },
      { id: 'colour', say: ['I have no thermometer, so I read the colour. Dark red? Not yet.'], hold: 0.4 },
      { id: 'rival', say: ['The smith across the road never waits. Into the water, too early. And his sword stays soft as a spoon.'], hold: 1 },
      { id: 'quench', say: ['Mine? Bright red, now! The steel cools so fast that it locks into its hardest form.'], hold: 0.8 },
      { id: 'brittle', say: ['But now it is hard like glass. And it breaks like glass.'], hold: 0.8 },
      { id: 'temper', say: ['So the next one, I warm again, gently, and watch the colours come. Straw, then purple, then blue. At blue, it bends and springs back.'], hold: 0.7 },
      { id: 'joke', say: ['Straw keeps an edge. Blue takes a blow. And black? That is my thumb.'], hold: 1.4 },
    ] },
  { id: 'sleep', jobs: ['crier'], title: 'Why did people sleep twice every night?',
    video: 'Why Medieval People Slept Twice a Night', tags: '#history #medieval #sleep #didyouknow #shorts',
    answer: 'Many went to bed at dusk, woke for a while in the middle of the night, and slept again until morning.',
    shots: [
      { id: 'ask', say: ['Why did people sleep twice every night?'], hold: 0.5 },
      { id: 'teller', say: ['I walk these streets at night. And at midnight, I see candles in the windows.'], hold: 0.4 },
      { id: 'first', say: ['Candles cost money. So soon after dark, people went to bed. They called it the first sleep.'], hold: 0.6 },
      { id: 'wake', say: ['But the night was longer than their sleep. So in the middle, many of them woke up. And no, it was not my bell!'], hold: 0.7 },
      { id: 'busy', say: ['They prayed, they talked, they fed the fire. Some even went to see the neighbours.'], hold: 0.8 },
      { id: 'second', say: ['After a while, back to bed, for a second sleep, until the morning.'], hold: 0.7 },
      { id: 'debate', say: ['Did everybody do it? Historians still argue. But the first sleep turns up in hundreds of old texts.'], hold: 0.6 },
      { id: 'lamps', say: ['Then came better lamps, and later evenings. And slowly, two sleeps became one.'], hold: 0.7 },
      { id: 'joke', say: ['So if you wake up at three in the morning, do not worry. You are just medieval.'], hold: 1.5 },
    ] },
  { id: 'arch', jobs: ['stonemason'], title: 'Why doesn\'t a stone arch fall down?',
    video: 'Take Out One Stone and the Whole Arch Falls', tags: '#engineering #architecture #history #medieval #shorts',
    answer: 'Every stone is a wedge held by its neighbours: its own weight keeps it closed, as long as something holds its feet.',
    shots: [
      { id: 'ask', say: ['Why doesn\'t a stone arch fall down?'], hold: 0.5 },
      { id: 'teller', say: ['You think it is the mortar. It is not. It is the shape.'], hold: 0.4 },
      { id: 'frame', say: ['First, we build a frame of wood, and we lay the stones on it.'], hold: 0.5 },
      { id: 'wedge', say: ['Each stone is a wedge, wider at the top. It wants to drop, but its neighbours are in the way.'], hold: 0.6 },
      { id: 'early', say: ['My apprentice was in a hurry. One stone was missing, and he took the wood away.'], hold: 1.9 },
      { id: 'key', say: ['That stone goes in the middle: the keystone. Now the ring is closed.'], hold: 0.6 },
      { id: 'strike', say: ['Then comes the scary part. We take the wood away. It settles a little, and it stands.'], hold: 1 },
      { id: 'push', say: ['But the weight still pushes, down and out, on both sides. So we need thick walls, or a stone arm outside to push back.'], hold: 0.7 },
      { id: 'joke', say: ['Its own weight holds it together. I wish my knees worked like that.'], hold: 1.4 },
    ] },
  { id: 'leech', jobs: ['physician'], title: 'Why did doctors put leeches on sick people?',
    video: 'Why Surgeons Still Use Leeches Today', tags: '#history #medicine #medieval #didyouknow #shorts',
    answer: 'They believed illness came from too much blood. For most it did not help, yet surgeons still use leeches today.',
    shots: [
      { id: 'ask', say: ['Why did doctors put leeches on sick people?'], hold: 0.5 },
      { id: 'teller', say: ['Today it sounds mad. But to us, it made perfect sense.'], hold: 0.4 },
      { id: 'humours', say: ['We believed the body holds four juices. Blood, phlegm, yellow bile and black bile.'], hold: 0.6 },
      { id: 'balance', say: ['When they are in balance, you are well. A fever, a red face? Too much blood. So some of it has to go.'], hold: 0.7 },
      { id: 'small', say: ['A knife can do that. But on the gums, or the nose? A little leech reaches where my knife cannot.'], hold: 0.6 },
      { id: 'bite', say: ['It has three tiny jaws, and its spit numbs the skin. It drinks until it is full, and then it lets go.'], hold: 0.8 },
      { id: 'wrong', say: ['Did it work? For most illnesses, no. The four juices were a mistake.'], hold: 0.6 },
      { id: 'today', say: ['But that spit also keeps blood flowing. So surgeons still use leeches today, to help save a finger they have sewn back on.'], hold: 0.7 },
      { id: 'joke', say: ['So, who is mad now? Next patient, please!'], hold: 1.4 },
    ] },
  { id: 'rock', jobs: ['miner'], title: 'How did miners break solid rock without explosives?',
    video: 'How Miners Broke Solid Rock With Fire', tags: '#history #mining #medieval #engineering #shorts',
    answer: 'They lit a fire against the rock, let the heat crack it, threw on cold water, and picked off the pieces.',
    shots: [
      { id: 'ask', say: ['How did miners break solid rock without explosives?'], hold: 0.5 },
      { id: 'teller', say: ['This rock laughs at my pick. And at my rival\'s pick.'], hold: 0.4 },
      { id: 'rival', say: ['He hits it all day. One crumb. And now he needs a new pick.'], hold: 1 },
      { id: 'fire', say: ['Me, I do not hit it. I cook it. We pile wood against the wall and light it. Then everybody gets out, because the smoke can kill.'], hold: 0.6 },
      { id: 'heat', say: ['The rock gets hot, and it swells. But not every part swells the same. So it cracks.'], hold: 1.3 },
      { id: 'water', say: ['Then some of us throw cold water on it. It shrinks, and it cracks again.'], hold: 0.8 },
      { id: 'pick', say: ['And now the pick works. The wall comes off in pieces.'], hold: 1.2 },
      { id: 'wood', say: ['It is slow, and it eats mountains of wood. But people opened mines like this for thousands of years.'], hold: 0.6 },
      { id: 'joke', say: ['The best part? In winter, nobody is ever late for work.'], hold: 1.4 },
    ] },
  { id: 'ink', jobs: ['scholar', 'librarian'], title: 'How did a wasp help write medieval books?',
    video: 'The Wasp That Helped Write Medieval Books', tags: '#history #medieval #books #calligraphy #shorts',
    answer: 'She lays her egg in an oak twig, the tree grows a gall around it, and the gall gives the ink.',
    shots: [
      { id: 'ask', say: ['How did a wasp help write medieval books?'], hold: 0.5 },
      { id: 'teller', say: ['Without her, this page would be empty. She gives me the ink.'], hold: 0.4 },
      { id: 'gall', say: ['She lays an egg in an oak twig. The tree grows a hard little ball around it. We call it a gall.'], hold: 0.7 },
      { id: 'crush', say: ['I crush the galls, and soak them in water or wine. The juice is brown and very bitter.'], hold: 0.5 },
      { id: 'iron', say: ['Then I add a pinch of iron salt. Watch. Black!'], hold: 0.9 },
      { id: 'gum', say: ['A little gum from a tree, and it flows from the pen and stays on the page.'], hold: 0.5 },
      { id: 'knife', say: ['And if I make a mistake? The knife in my other hand. The page is animal skin, so I scrape it away.'], hold: 1.5 },
      { id: 'joke', say: ['So be kind to wasps. They have beautiful handwriting.'], hold: 1.4 },
    ] },
  { id: 'mill', jobs: ['miller'], title: 'How did a windmill turn to face the wind?',
    video: 'Why Millers Had to Push the Whole Windmill', tags: '#windmill #engineering #history #medieval #shorts',
    answer: 'The whole house stood on one post, and the miller pushed it round with a long beam.',
    shots: [
      { id: 'ask', say: ['How did a windmill turn to face the wind?'], hold: 0.5 },
      { id: 'teller', say: ['Somebody has to push it. Me. And I push the whole house.'], hold: 0.4 },
      { id: 'post', say: ['All of it sits on one giant post, like a hat on a stick.'], hold: 0.6 },
      { id: 'pole', say: ['This long beam at the back is my lever. I push, and the sails, the stones and the flour all turn with me.'], hold: 0.7 },
      { id: 'gears', say: ['The wind turns the sails. The big wheel turns the small one, and the small one spins the stone.'], hold: 0.6 },
      { id: 'stones', say: ['The top stone turns, the bottom one never moves. The gap between them can be as thin as paper. And they must not touch.'], hold: 0.7 },
      { id: 'thumb', say: ['So I feel the flour with my thumb. Too coarse? I bring the stones closer.'], hold: 0.6 },
      { id: 'joke', say: ['Perfect. And now the wind has changed.'], hold: 1.5 },
    ] },
  { id: 'falcon', jobs: ['falconer', 'hunter'], title: 'How does a falcon strike before its prey can escape?',
    video: 'How a Falcon Strikes at 300 km/h', tags: '#falcon #peregrinefalcon #birdsofprey #nature #shorts',
    answer: 'It climbs high, folds its wings and falls at more than three hundred kilometres an hour.',
    shots: [
      { id: 'ask', say: ['How does a falcon strike before its prey can escape?'], hold: 0.5 },
      { id: 'teller', say: ['It does not sneak up like the owl. It climbs, so high that I lose it. And then it falls.'], hold: 0.4 },
      { id: 'fold', say: ['It folds its wings and becomes a drop. The air can hardly slow it down.'], hold: 0.7 },
      { id: 'speed', say: ['More than three hundred kilometres an hour. No animal is faster.'], hold: 0.6 },
      { id: 'eye', say: ['That wind would blind you. The falcon has a third eyelid, thin enough to see through.'], hold: 0.6 },
      { id: 'turn', say: ['And speed helps it steer. The faster the air, the sharper it can turn. The pigeon dodges, and the falcon follows.'], hold: 1.2 },
      { id: 'hood', say: ['Back on my glove, I give it a little hood. What it cannot see, it does not fear.'], hold: 0.6 },
      { id: 'joke', say: ['It comes back. For the meat, not for me.'], hold: 1.4 },
    ] },
  { id: 'stairs', jobs: ['guard'], title: 'Why do castle stairs turn clockwise?',
    video: 'The Castle Stairs Myth Everybody Believes', tags: '#castle #medieval #history #didyouknow #shorts',
    answer: 'Not for sword fights, as far as anybody can prove: that story appears around 1902, and many stairs turn the other way.',
    shots: [
      { id: 'ask', say: ['Why do castle stairs turn clockwise?'], hold: 0.5 },
      { id: 'teller', say: ['You know the story. Everybody tells it. Come, I will show you.'], hold: 0.4 },
      { id: 'story', say: ['The enemy climbs, and the middle post blocks his sword arm. I stand above, and mine is free. Clever, right?'], hold: 0.8 },
      { id: 'doubt', say: ['Too clever. Nobody has ever found a medieval text that says so.'], hold: 0.6 },
      { id: 'fencer', say: ['The idea shows up around 1902, from a writer who loved fencing.'], hold: 0.7 },
      { id: 'both', say: ['And many castles have stairs that turn the other way. Same walls. Same enemies.'], hold: 0.8 },
      { id: 'why', say: ['So why clockwise? Maybe it was easier to walk.'], hold: 0.4 },
      { id: 'habit', say: ['Maybe it was just how the masons did it. Nobody knows for sure.'], hold: 0.6 },
      { id: 'joke', say: ['And if the enemy is already on my stairs, I have a bigger problem.'], hold: 1.0 },
    ] },
];
/**
 * Shorts told by the King himself (owner 2026-12-28), out of the queue: they come out only on a day the owner names (state/howto.json) and
 * have an ending of their own (`end`). Their numbers are true on the day they are written: look at them again before they come out.
 */
export const SPECIALS = [
  { id: 'kingtalk', king: true, atOnce: true, title: 'The kingdom is doomed!',
    video: 'The King Stopped Time to Tell You This', tags: '#medieval #animation #story #kingdom #shorts',
    answer: 'This channel is not monetized yet: a group of friends keeps it going. Our Shorts stop at about a thousand views, and YouTube is changing its rules: from February 1, 2027 a new channel needs 20 million Shorts views in 90 days (or 8,000 watch hours) to earn from ads, twice as many as before. Tell the King what you want to see.',
    shots: [
      // (owner 2026-12-28: a strong first second, what is happening said at once, short pauses between the shots; `voice`: who else speaks, line by line: the messenger has a voice of his own)
      { id: 'ask', say: ['The kingdom is doomed!', 'Doomed? Give me that.'], voice: ['messenger'], hold: 0.1 },
      { id: 'read', say: ['Our videos are dying. Hardly anybody watches us any more.', 'Oh, no.'], hold: 1.0 },
      { id: 'stop', say: ['Stop. Everybody, stop.', 'You, with the phone. Come closer. I will tell you everything.'], hold: 0.1 },
      { id: 'views', say: ['Once, twelve thousand people watched one single day of my kingdom.', 'Now almost every video stops at about a thousand.'], hold: 0.15 },
      // (owner 2026-12-28: say that YouTube is changing these rules, that the channel is not monetized yet and that a group of friends runs it)
      { id: 'purse', say: ['And this channel is not monetized yet. YouTube pays us nothing.'], hold: 0.5 },
      { id: 'friends', say: ['It is run by a group of friends.', 'They push. I wave.'], hold: 0.3 },
      { id: 'gate', say: ['Now YouTube is changing the rules. In February, the gate gets higher. To earn from Shorts, a channel like ours will need twenty million views in ninety days. Twice as many as today.', 'We have one hundred and fifty five thousand. In total.'], hold: 0.3 },
      { id: 'same', say: ['And our videos must not all look the same.', 'Day sixty two. Day sixty three. Day sixty four.', 'Even I mix them up.'], hold: 0.15 },
      { id: 'you', say: ['But this kingdom is yours too. So tell me, what do you want to see here?', 'Write it below. I am listening.'], hold: 0.3 },
    ],
    end: { id: 'end', say: ['Subscribe. Stay with us. And everybody else, as you were.'], hold: 1.9 } },
  // owner 2026-12-29: the questions asked under the King's Short (in our own words) and the owner's answers. `town`: played in the whole kingdom
  // (scene/qa.js); the shot of `screen` shows Blender, where the one who answers is made (scripts/blender/). `asks`: the villager who puts the question.
  { id: 'qa', town: true, atOnce: true, title: 'You asked. I answer.',
    video: 'You Asked, I Answer: War, Magic, Discord and More', tags: '#medieval #animation #blender #kingdom #shorts',
    answer: 'Your questions under the last Short, answered on a walk through the kingdom. Wars and sieges come with the age of exploration, new jobs soon, the Hall of Justice at 3,400 subscribers. Ask the next one in the comments.',
    shots: [
      { id: 'ask', screen: true, say: ['You asked. I answer.', 'One second. I still need my legs.', "Good. Let's take a walk."], hold: 0.7 },
      { id: 'war', asks: 1095, say: ['Will there be wars, sieges, rival kingdoms?', 'Yes, yes and yes. They all come with the age of exploration.'], voice: ['george'], hold: 0.25 },
      { id: 'sea', asks: 300, say: ['And battles at sea?', "I hadn't thought of that one. But yes, for sure.", "After the battles on land, because I haven't modeled anything for it yet. Right now I'm fixing meshes, and making the old scenes better.", 'Did you notice? Better shadows. And I made all the animals again.'], voice: ['michael'], hold: 0.25 },
      { id: 'choice', asks: 1056, say: ['Can we have more choices?', "Yes. But first I'm polishing the fights, and the whole kingdom. And the age of exploration is heavy to record."], voice: ['heart'], hold: 0.25 },
      { id: 'less', asks: 1209, say: ['Why not fewer videos, but better ones?', "When we are busy, we use old scenes again. So that's not a problem."], voice: ['emma'], hold: 0.25 },
      { id: 'rebel', asks: 113, say: ['Rebels against guards. One big battle?', 'No spoilers. Although...'], voice: ['fenrir'], hold: 2.0 },
      { id: 'never', asks: 1001, say: ['I comment every day. Why am I never in a video?', 'So many of you join, or change jobs. My parser reads the comments, and writes your job and your name in a text file.', "That's why, sometimes, I get the job wrong.", "And you don't always all fit. So I split you over more Shorts."], voice: ['puck'], hold: 0.25 },
      { id: 'discord', asks: 1056, say: ['Will there be a Discord?', "Ah, Discord. I don't know. Too much work. I'll think about it."], voice: ['heart'], hold: 0.25 },
      { id: 'site', asks: 60, say: ['A website, to check on my villager?', 'After we are monetized. A website costs money to run.'], voice: ['bella'], hold: 0.25 },
      { id: 'voices', asks: 60, say: ['And real voices?', "Yes, yes and yes! But I can't stand my own voice. And none of us wants to hear himself in a video."], voice: ['bella'], hold: 0.4 },
      { id: 'crown', asks: 87, say: ['Can I steal the crown, and leave clues?', 'My friend makes stories like that, in our long videos.'], voice: ['lewis'], hold: 0.3 },
      { id: 'jobs', asks: 1205, say: ['New jobs? A bank? A marching band?', 'Yes. And soon.'], voice: ['michael'], hold: 0.3 },
      { id: 'hall', asks: 219, say: ['When does the Hall of Justice open?', 'At three thousand four hundred subscribers. Please, be patient! I read you under every Short.'], voice: ['emma'], hold: 0.3 },
      { id: 'fly', asks: 245, say: ['Can I be the first man to fly?', "It's the Middle Ages."], voice: ['puck'], hold: 1.2 },
      { id: 'guns', asks: 495, say: ['Will we get guns?', "Not for now. Probably in the future. We still can't decide what to discover, magic or firepower. But that is not our concern now."], voice: ['george'], hold: 0.4 },
      { id: 'last', asks: 376, say: ['Will the kingdom end?', 'Not for now. We are all still focused on it.'], voice: ['lewis'], hold: 0.6 },
    ],
    end: { id: 'end', say: ["Now, let's see what bites."], hold: 7.5 } },
];
export const EPISODE = Object.fromEntries([...EPISODES, ...SPECIALS].map((e) => [e.id, e]));
export const shotsOf = (ep) => [...ep.shots, ep.end || END];
/** The lines in order, each with the shot it belongs to. */
export const linesOf = (ep) => shotsOf(ep).flatMap((s, i) => s.say.map((text, k) => ({ text, shot: i, ...(s.voice?.[k] ? { voice: s.voice[k] } : {}) })));

/** Who tells it: of the first of its trades that has any, the named villager who commented last; { id, name, job } or null. */
export function tellerOf(state, ep, blocked = {}) {
  if (ep.king) return { id: null, name: 'The King', job: 'guard' }; // (no name tag: everybody knows him)
  if (ep.town) return { id: null, name: '', job: 'peasant' }; // (the one who answers is no villager with a name: scene/qa.js)
  const no = new Set((blocked.names || []).map((n) => String(n).toLowerCase().replace(/^@/, ''))), authors = new Set(blocked.authors || []);
  for (const job of ep.jobs) {
    const [best] = Object.entries(state.names || {}).map(([id, n]) => ({ id: Number(id), n }))
      .filter(({ id, n }) => id < state.villagers.length && state.villagers[id]?.job === job && n.name && !no.has(n.name.toLowerCase()) && !authors.has(n.author))
      .sort((a, b) => (b.n.seenDay ?? b.n.day ?? 0) - (a.n.seenDay ?? a.n.day ?? 0) || a.id - b.id);
    if (best) return { id: best.id, name: best.n.name, job };
  }
  return null;
}

const dayAfter = (date, n = 1) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
const holiday = (date) => Object.values(STORIES).some((s) => s.date === date.slice(5));

/** Nothing of the kingdom is waiting for this very day: no feast, no story to go on with, no guest of the King, no event running out. */
export function quietDay(state, date) {
  const next = state.day + 1;
  return !holiday(date) && !holiday(dayAfter(date)) && !state.storyArc && !state.happening && !timelapseDay(next)
    && ![...(state.ennoble || []), ...(state.pardon || [])].some((q) => q.day <= next);
}

/**
 * The queue (owner 2026-12-23): the episodes never shown, in the order of the list (a new one is written at its top), then the shown ones,
 * the one that came out longest ago first: once out, an episode goes to the bottom, and it comes back when all the others have been out.
 */
export function queueOf(episodes, shown = []) {
  const last = (e) => shown.reduce((d, s) => (s.id === e.id && s.date > d ? s.date : d), '');
  return episodes.map((e, i) => ({ e, i, d: last(e) })).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.i - b.i)).map((x) => x.e);
}

/**
 * The episode of the day, or null: the first of the queue that is approved and has someone to tell it (the others keep their place). state: the kingdom as saved the day before; shown: [{ id, date, villager }] (state/howto.json).
 * The same date always gives the same answer, so a run made again after a failure makes the same video.
 */
export function howtoDue(state, { date, shown = [], blocked = {}, episodes = EPISODES }) {
  const today = shown.find((s) => s.date === date);
  if (today) {
    const ep = episodes.find((e) => e.id === today.id) || EPISODE[today.id], teller = ep && tellerOf(state, ep, blocked);
    return teller ? { ep, teller } : null;
  }
  if (shown.filter((s) => s.date.slice(0, 7) === date.slice(0, 7)).length >= PER_MONTH) return null;
  if (shown.some((s) => Math.abs(Date.parse(date) - Date.parse(s.date)) < GAP_DAYS * 86400000)) return null;
  if (!quietDay(state, date) || rand01(state.seed, 'howto', date) >= CHANCE) return null;
  return queueOf(episodes, shown).filter((e) => !e.draft).map((ep) => ({ ep, teller: tellerOf(state, ep, blocked) })).find((x) => x.teller) ?? null;
}
