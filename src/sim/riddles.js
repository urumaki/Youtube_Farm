// The King's riddles (owner 2026-11-07, story `riddle` in stories.js): the town crier reads one, and the named scholars
// who answer it right in a comment ("!answer the jester") are made Engineers the next day. Asked in this order, each once
// before any comes again. `re` is the fixed regex the answer is checked with (requests.js `answersFromText`); the comment's
// text itself is never kept. `hint`: what the narrator recalls of it the next day, in a second, for who missed the riddle;
// `clue`: the same in two lines, painted on the board above "Who am I?" until it turns over (critic of day 74: the hint alone said nothing).
export const RIDDLES = [
  // the owner's own
  { id: 'jester', text: "I'm colorful and I make noise. If I get something wrong, I don't go back home. Who am I?", answer: 'the jester', hint: 'Colorful, and noisy!', clue: ["I'm colorful", 'and I make noise.', 'Who am I?'],
    re: /\b(jester|fool|buffoon|joker|giullare|buffone)s?\b/ },
  { id: 'river', text: 'I run through the whole kingdom but I have no legs. I have a bed but I never sleep. What am I?', answer: 'the river', hint: 'It runs, without legs!', clue: ['I run, but I', 'have no legs.', 'What am I?'],
    re: /\b(river|stream|fiume|torrente)s?\b/ },
  { id: 'hole', text: 'The miners know me well: the more they take from me, the bigger I grow. What am I?', answer: 'a hole', hint: 'It grows as you dig!', clue: ['The more you take,', 'the bigger I grow.', 'What am I?'],
    re: /\b(hole|pit|shaft|buco|fossa|pozzo)s?\b/ },
  { id: 'key', text: 'I have teeth but I never bite, and every night I keep the castle shut tight. What am I?', answer: 'a key', hint: 'Teeth, but no bite!', clue: ['I have teeth,', 'but I never bite.', 'What am I?'],
    re: /\b(key|keys|chiave|chiavi)\b/ },
  { id: 'bell', text: 'I hang high in the tower with a tongue but no mouth, and when I am struck the whole town hears me. What am I?', answer: 'the bell', hint: 'A tongue, but no mouth!', clue: ['I have a tongue,', 'but no mouth.', 'What am I?'],
    re: /\b(bell|bells|campana|campane)\b/ },
  { id: 'candle', text: 'I am tall when I am young and short when I am old, and the scholars read by my light. What am I?', answer: 'a candle', hint: 'Short when it is old!', clue: ['Tall when young,', 'short when old.', 'What am I?'],
    re: /\b(candle|candles|candela|candele)\b/ },
];
export const RIDDLE = Object.fromEntries(RIDDLES.map((x) => [x.id, x]));
