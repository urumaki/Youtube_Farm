# A "how it works" scene: what to look at before a render

What the critic of the finished videos found again and again (2026-12-22 to 24, 33 episodes, several looks at each). A render takes about
eight minutes and a look by the critic costs tokens, so these are looked for first.

## Looked for by the tests (`tests/howtoscenes.test.js`, `tests/helpers/howtocheck.js`)

- A label that stays less than 0.8 s cannot be read (`noteSpan` in `howto/kit.js` lengthens it), or points at something out of the picture.
- Two people in the same place.
- A tool far from the hand that holds it (`hold()` in `howto/arms.js` marks the grip).
- A sound that does not exist, a word that is not said in its shot, a point that is not a number (`tests/howto.test.js`).

`node tests/helpers/howtocheck.js <id>` also lists what jumps and what appears or vanishes in the middle of a shot. That list is only to be
looked at: a cut to a near picture is in it too.

## Looked for by eye, on stills (`--howto <id> --stills ...`, one every second)

- The picture shows what is being said at that word, not a second later.
- What matters is inside the frame: from a camera at distance d, half the width of the picture is 0.216 d (fov 42).
- The moment of the opening is under the question, not behind it (`flash: { tilt }`).
- The cause is seen before the effect: a thing breaks when it is hit, and the hit is seen.
- A weapon is held by its handle, the blade away from the holder, and comes from the side of the person who strikes.
- Limbs bend the right way, a joint opens where a joint is, both feet are on the ground.
- Water, metal and white cloth are not burnt white by the light; dark things stand on a light ground.
- What goes into a body or a wall leaves its hole when it comes out.
- A thing seen from behind has a back: a single face disappears.
- Nobody is hurt to make us laugh: a fall ends on hay.

## Looked for in the text

- The question can be understood by itself, in plain English, and its answer is near the end.
- One idea for each shot; the number, when there is one, is on the screen.
- Somebody tries the obvious way and fails, not always the apprentice.
- Only what people commonly did; each fact has its source in `docs/superpowers/specs/2026-12-22-howto-stories.md`.
