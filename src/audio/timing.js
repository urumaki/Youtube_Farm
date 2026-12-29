// The longer Short (owner 2026-12-29): from the spoken lengths of the lines to the times of the shots and of the lines.
// A shot begins LONG.lead before its first word and ends LONG.tail after its last; nothing makes the voice faster.
import { LONG } from '../sim/long.js';
import { GAP } from './tts/index.js';

const FPS = 30;
const CLOSE = { wide: 2.8, cta: 2.2 }; // the shortest of the two closing shots

/** The shots one after the other with the lines that are kept: their times, on whole frames. */
function lay(shots, lines, lengths, kept) {
  const at = lines.map(() => null);
  const said = shots.map((shot, s) => {
    const own = [];
    let end = null, shift = 0; // shift: how far an event's moment has been pushed by the lines before it
    lines.forEach((l, i) => {
      if (l.shot !== s || !kept[i]) return;
      const from = end === null ? l.offset ?? LONG.lead : Math.max(l.offset ?? 0, end + GAP);
      if (l.offset !== undefined) shift = from - l.offset;
      own.push([i, from]);
      end = from + lengths[i];
    });
    return { own, need: end === null ? 0 : end + LONG.tail, shift };
  });
  const share = (shot) => (shot.part === 'b' ? 1 - shot.split.b : shot.split.a);
  let frame = 0;
  const times = shots.map((shot, s) => {
    // a person's shot (`ends`) is over soon after the last word: nobody stands there waiting for the cut
    const min = shot.ends && said[s].need ? Math.max(LONG.small, Math.min(shot.min, said[s].need - LONG.tail + LONG.silent - LONG.lead)) : shot.min ?? CLOSE[shot.kind] ?? 0;
    let length = Math.max(min + said[s].shift, CLOSE[shot.kind] ?? 0, said[s].need);
    // the two parts of a split event are one scene, told slower for both when either needs it (split.js)
    if (shot.split) length = share(shot) * Math.max(shot.split.len, ...shots.map((o, k) => (o.split && o.id === shot.id ? said[k].need / share(o) : 0)));
    const t0 = frame / FPS;
    for (const [i, from] of said[s].own) at[i] = t0 + from;
    frame += Math.ceil(length * FPS - 1e-6);
    return { t0, t1: frame / FPS };
  });
  return { shots: times, at, seconds: frame / FPS };
}

/**
 * The times of the shots ({ kind, id, part?, split?, min }) and of the lines ({ shot, offset?, second? }) from the lines' spoken
 * `lengths`. `at[i]` is null for a line left out: past LONG.max the second lines go, from the last shot back, never a first one.
 * `clock` comes from the two closing shots (kinds 'wide' and 'cta').
 */
export function timeShots(shots, lines, lengths) {
  const kept = lines.map(() => true);
  let out = lay(shots, lines, lengths, kept);
  while (out.seconds > LONG.max) {
    const drop = lines.reduce((best, l, i) => (l.second && kept[i] && (best < 0 || l.shot >= lines[best].shot) ? i : best), -1);
    if (drop < 0) break;
    kept[drop] = false;
    out = lay(shots, lines, lengths, kept);
  }
  const wide = out.shots[shots.findIndex((s) => s.kind === 'wide')], end = out.seconds;
  return { ...out, clock: { update: wide?.t0 ?? end, wide: wide?.t1 ?? end, end } };
}
