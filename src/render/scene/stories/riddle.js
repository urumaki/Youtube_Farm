// The King's riddle (owner 2026-11-07, src/sim/stories.js `riddle`): on the dais in the market square (proclaim.js) the
// town crier reads the riddle, the named scholars in front; the riddle is written at the bottom of the frame and the title
// says how to answer ("Scholars: comment !answer"). The next day the crier reads the answer and the first two scholars who
// solved it stand in front, now Engineers. While the riddle is read three scholars try a guess each (a goose, a fish, a tankard): no, no and no.
import { RIDDLE } from '../../../sim/riddles.js';
import { buildProclaim } from './proclaim.js';

export function buildRiddle(args) {
  const { story } = args;
  const q = RIDDLE[story.riddle];
  if (!q) return null;
  const st = buildProclaim({ ...args, story: { ...story, title: "The King's riddle", show: 'riddle', answer: q.answer, clue: story.step === 'answer' ? q.clue : null, heroes: story.step === 'answer' ? (story.winners || []).map((w) => w.id) : [] } });
  if (!st) return null;
  if (story.step === 'answer') {
    const won = new Set((story.winners || []).map((w) => w.id));
    for (const l of st.labels) if (story.cast.some((c) => won.has(c.id) && c.name === l.title)) l.sub = 'Now an Engineer!';
    st.banner = won.size ? (won.size === 1 ? 'Riddle solved! A new Engineer' : 'Riddle solved! Two new Engineers') : 'Nobody solved the riddle!';
    // owner 2026-12-29 (day 74): the board and the narrator give the answer (a line at the bottom gave it two seconds before, under the
    // captions); only the crier and the winners have a tag, large; none of them in the first part, that would tell who won
    if (won.size) st.labels = st.labels.filter((l) => l.sub === 'Now an Engineer!' || l.P === st.crier);
    st.firstLabels = st.labels.filter((l) => l.P === st.crier);
    st.reveal = 0.6; // the title and the tags of the winners after the board has turned (stageProps.js): they told who won before the answer (the critic, 2026-12-29)
  } else {
    st.banner = "The King's riddle! Scholars: comment !answer";
    st.footer = `"${q.text}"`;
    st.quote = true; // (large, in place of the captions)
    // from the whole stage to the crier and the one who guesses, and back (day 73: one picture for thirteen seconds)
    const far = st.cam;
    st.cam = (u) => { if (u < 0.29 || u >= 0.61) return far(u); const p = far(0.45), k = (u - 0.29) / 0.32; return { pos: p.pos.clone().lerp(p.look, 0.15 + 0.1 * k), look: p.look.clone().setY(p.look.y - 0.05) }; };
  }
  return st;
}
