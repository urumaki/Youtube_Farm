# "How it works" Shorts: a trade of the kingdom explains itself

Owner 2026-12-22. Approved in the session ("si procedi") after the approaches and the sample episode.

## Intent
At most 3 days a month the Short explains how something of the Middle Ages works, told by a villager of that trade: how to spot a fake
coin, why arrows have different heads, how an owl flies without a sound. It always opens with a question. For viewers who do not know the
kingdom: each one stands on its own. In time, one for every trade.

## Decided by the owner
- One subject for each trade (smith, falconer, fletcher, merchant...), not only the falconer and the smith.
- At most 3 a month; the day does not count as a "Day X".
- No 31 s limit. It always begins with a question.
- The teller is a villager of the kingdom, with their name on screen.
- Scenes that look like the kingdom's.
- Way of building: workshop and demonstration (below).

## Approaches
1. **Workshop and demonstration (chosen).** The villager asks at their workplace, the camera goes into the thing itself, rebuilt large and
   slow, and comes back to them. Shows what cannot be seen; each episode needs scenes of its own.
2. Parchment: animated drawings on a scroll. Cheaper, less like the kingdom.
3. Workshop only: the villager works, the voice explains. Fastest, but the air over a wing or the inside of a coin stays unseen.

## Rules (Claude's calls, told to the owner)
- In place of the day's video. The kingdom stands still: no simulation, no saved day; the next day has the next number and reads the
  comments of both days (gold is paid per video, so nobody loses any).
- Never on a calendar day or the day before one, when a story, an ennobling or a pardon is due next, while a timed event is on, or when
  the next day is the time-lapse. At least 7 days apart. Drawn by date, about one free day in five.
- The teller: of the villagers with that trade, the one who commented last. An episode with nobody to tell it waits. Owls and falcons are
  told by a hunter until there is a falconer.
- First person, the usual narrator's voice. The name is read on screen, never aloud.
- The voice sets the length: each shot lasts as long as its lines. About 45 s with the real voice.
- An episode is a draft until the owner approves it; drafts never come out by themselves.
- Every claim is checked against a source before it is written. What is disputed is left out or said as such.

## The first three
Texts in `src/sim/howto.js`. Sources:
- **Fake coins** (merchant): coin weights and folding scales; clipping; gilded copper forgeries, given away by weight or a damaged edge
  (gold 19.3 g/cm3, copper 8.96); touchstone and touch needles (reliable for gold, not for silver with copper, so the coin is gold).
  Biting is a joke, not a method. [Royal Mint](https://royalmint.com/corporate/facts/pyx.aspx),
  [Science Museum](https://collection.sciencemuseumgroup.org.uk/objects/co20009/touchstone-and-gold-alloy-needles),
  [Museum Wales](https://museum.wales/blog/1722/Counterfeit-Coins/).
- **Arrows** (fletcher): broadhead and bodkin; mail alone did not stop arrows well, padding under it helped, plate usually turned them;
  goose feathers. [Bodkin point](https://en.wikipedia.org/wiki/Bodkin_point),
  [tests against mail and padding](https://www.cambridge.org/core/books/abs/journal-of-medieval-military-history/experimental-tests-of-arrows-against-mail-and-padding/BEBF228DC18DB9A7F8CACE58AFAEA4C3),
  [Fletchers' Company](https://fletchers.org.uk/index.php/history/item/21-arrowhistory).
- **The owl** (hunter): the face as a dish, one ear higher than the other (which one is disputed: not said), comb, velvet and fringe, large
  wings for a light body. [Audubon](https://www.audubon.org/magazine/silent-flight-of-owls-explained),
  [Cambridge](https://www.cam.ac.uk/research/features/the-owl-and-the-wind-turbine-how-stealth-feathers-could-help-reduce-noise-pollution),
  [Stanford](https://web.stanford.edu/group/stanfordbirds/text/essays/How_Owls_Hunt.html).

## How it is built
- `src/sim/howto.js`: the episodes (trade, question, shots with their lines), when one is due, who tells it.
- `src/howto.js`: voice first, then the shots timed on it, then frames, sound and file; `state/howto.json` keeps which came out.
- `src/render/scene/howto/`: its own small sets, without the town. A frame still costs about as much as a daily one (it is
  nearly all pixels), so 45 s take half as long again to render: about 3 to 4 h on GitHub, whose limit for the job is 5 h 40.
- Test: `npm run render -- --howto coins [--stills 1,8,20]`.

## Left out
More episodes, viewers choosing the next subject, other voices.
