// The "how it works" Shorts (owner 2026-12-22, src/sim/howto.js): the voice first, then the shots timed on it (they have no fixed length),
// then the soundtrack, the frames and the file. The kingdom is only read: `state/howto.json` keeps which episode came out and when.
import fs from 'node:fs';
import path from 'node:path';
import { EPISODE, howtoDue, linesOf, shotsOf, tellerOf } from './sim/howto.js';
import { synthesize, captionPhrases } from './audio/tts/index.js';
import { mixSoundtrack, VOICE_DELAY } from './audio/mix.js';
import { spokenLength } from './audio/narration.js';
import { renderVideo, renderStills, FPS } from './render/capture.js';
import { filmBlender } from './render/blender.js';

const LEAD = 0.15; // a shot begins this much before its first word
const MAX = 170; // seconds: YouTube takes a Short of up to three minutes

/** When the voice begins: at once where the episode says so (`atOnce`, owner 2026-12-28; a line's file has 0.03 s before its first sound). */
export const voiceDelay = (ep) => (ep.atOnce ? -0.03 : VOICE_DELAY);

export const shownFile = (dir) => path.join(dir, 'howto.json');
export function loadShown(dir) {
  try { return JSON.parse(fs.readFileSync(shownFile(dir), 'utf8')).shown || []; } catch { return []; }
}
export function saveShown(dir, shown) {
  fs.writeFileSync(shownFile(dir), JSON.stringify({ shown }, null, 1) + '\n');
}

/** Today's episode as howtoDue() finds it, written down in state/howto.json (unless dryRun); null on a day of the kingdom (one already simulated stays one). */
export function takeHowto(state, { date, dir, blocked, dryRun = false, episodes }) {
  const shown = loadShown(dir);
  if (fs.existsSync(path.join(dir, 'history', `${date}.json`))) return null;
  const due = howtoDue(state, { date, shown, blocked, episodes });
  if (due && !dryRun && !shown.some((s) => s.date === date)) saveShown(dir, [...shown, { id: due.ep.id, date, villager: due.teller.id }]);
  return due;
}

/** The lines for the voice: a pause before the first line of each shot, the `hold` of the one before it. */
export function voiceLines(ep) {
  const shots = shotsOf(ep);
  return linesOf(ep).map((l, i, all) => ({ ...l, pause: i && all[i - 1].shot !== l.shot ? shots[l.shot - 1].hold : 0 }));
}

/** When each line is heard, from the voice's timed words (seconds of the video): [[start, end, [[word, start], ...]], ...]. */
export function lineTimes(lines, words, delay = VOICE_DELAY) {
  let k = 0;
  return lines.map((l) => {
    const said = l.text.split(/\s+/).filter(Boolean), n = said.length, a = words[k], b = words[k + n - 1], at = said.map((w, i) => [w, words[k + i].s + delay]);
    k += n;
    return [a.s + delay, b.e + delay, at];
  });
}

/** The same without a voice, for stills. */
export function estimatedTimes(lines, delay = VOICE_DELAY) {
  let t = Math.max(0, delay);
  return lines.map((l) => { const a = t + l.pause, b = a + spokenLength(l.text); t = b + 0.28; let c = 0; const said = l.text.split(/\s+/).filter(Boolean), all = l.text.length + 1; return [a, b, said.map((w) => { const s = a + ((b - a) * c) / all; c += w.length + 1; return [w, s]; })]; });
}

/** The shots: [{ id, t0, t1, says: [[start, end], ...] }], one after the other from 0; the last ends with its hold. */
export function planShots(ep, lines, times) {
  const shots = shotsOf(ep).map((s, i) => ({ id: s.id, says: times.filter((_, k) => lines[k].shot === i), hold: s.hold }));
  shots.forEach((s, i) => { s.t0 = i ? s.says[0][0] - LEAD : 0; if (i) shots[i - 1].t1 = s.t0; });
  const last = shots.at(-1);
  last.t1 = Math.ceil((last.says.at(-1)[1] + last.hold) * FPS) / FPS;
  return shots.map(({ id, t0, t1, says }) => ({ id, t0, t1, says }));
}

/** The Q&A's page: the whole kingdom on a clear day with nothing new in it (scene/qa.js), who asks what, and Blender's pictures (`film`: a folder for them). */
const townData = ({ state, date, ep, shots, captions, quality, film, log }) => ({
  mode: 'qa', quality, captions, state, date, diff: { weather: 'clear', housesBuilt: [], housesRebuilt: [], housesRaised: [], story: null },
  howto: { id: ep.id, title: ep.title, screen: filmBlender({ shots, dir: film, log }), shots: shots.map((s, i) => ({ ...s, asks: shotsOf(ep)[i].asks, ask: shotsOf(ep)[i].say[0] })) },
});

export const sceneData = ({ state, date, ep, teller, shots, captions, quality, film, log }) => (ep.town ? townData({ state, date, ep, shots, captions, quality, film, log }) : {
  mode: 'howto', quality, captions,
  howto: { id: ep.id, title: ep.title, shots, teller: { ...teller, level: state.names?.[teller.id]?.level ?? 0 } },
  seed: state.seed, date,
});

/** The captions without those of a first line that is the title itself, which stands on the picture already. */
const besideTitle = (ep, lines, times, captions) => (lines[0].text === ep.title ? captions.filter((c) => c.start > times[0][1] - 0.05) : captions);

/** All that comes before the frames: the voice, the shots timed on it, the page's data, and `audio` for the soundtrack once the page has said its cues. */
export async function prepareHowto({ state, date, ep, teller, quality, tts, needVoice = false, log = console }) {
  const dir = path.join('.cache', 'work', `${date}_howto_${ep.id}`);
  fs.mkdirSync(dir, { recursive: true });
  const lines = voiceLines(ep);
  const voice = await synthesize(lines, { outDir: dir, provider: tts, log, date, seed: Number(date.replace(/-/g, '')) % 2147483647, maxDuration: MAX });
  if (needVoice && voice.provider === 'none') throw new Error('no narrator voice for a "how it works" video');
  const delay = voiceDelay(ep), times = lineTimes(lines, voice.words, delay), shots = planShots(ep, lines, times), seconds = shots.at(-1).t1;
  log.log(`[howto] ${ep.id}, told by villager ${teller.id} (${teller.job}): ${seconds.toFixed(1)} s, voice ${voice.provider}`);
  const data = sceneData({ state, date, ep, teller, shots, captions: besideTitle(ep, lines, times, captionPhrases(voice.words, delay)), quality, film: dir, log });
  const audio = async (stats) => mixSoundtrack({ narration: voice.file, outDir: dir, seed: state.seed, date, weather: 'clear', cues: stats?.cues || [], duration: seconds, hush: stats?.hush, delay });
  return { data, audio, shots, seconds, frames: Math.round(seconds * FPS), voice, script: lines.map((l) => l.text).join(' ') };
}

/** The .json beside the video. */
export const howtoSidecar = (out, { date, id, teller, script, tts, seconds, stats, renderSeconds }) =>
  fs.writeFileSync(out.replace(/\.mp4$/, '.json'), JSON.stringify({ date, howto: id, teller, script, tts, seconds, stats, renderSeconds }, null, 1));

export async function produceHowto({ state, date, ep, teller, out, quality, tts, needVoice = false, log = console }) {
  const { data, audio, frames, seconds, voice, script } = await prepareHowto({ state, date, ep, teller, quality, tts, needVoice, log });
  const result = await renderVideo(data, out, { audio, log, frames });
  if (result.errors.length) log.error(`[render] browser console errors: ${result.errors.join(' | ')}`);
  howtoSidecar(out, { date, id: ep.id, teller, script, tts: voice.provider, seconds, stats: result.stats, renderSeconds: result.seconds });
  return { out, voice, result, seconds };
}

/** npm run render -- --howto <id> [--stills 1,8,20 | --stills each]: read only; `each`: the middle and the end of every shot. */
export async function testHowto({ state, date, id, stills, quality, tts, out, log = console }) {
  const ep = EPISODE[id];
  if (!ep) throw new Error(`no such episode: ${id} (${Object.keys(EPISODE).join(', ')})`);
  const teller = tellerOf(state, ep) || { id: 0, name: 'Villager', job: ep.jobs[0] };
  if (!stills) return produceHowto({ state, date, ep, teller, quality, tts, log, out: out || path.join('output', `howto_${id}.mp4`) });
  const lines = voiceLines(ep), times = estimatedTimes(lines, voiceDelay(ep)), shots = planShots(ep, lines, times);
  const captions = captionPhrases(lines.flatMap((l, i) => { const w = l.text.split(/\s+/), d = (times[i][1] - times[i][0]) / w.length; return w.map((x, k) => ({ w: x, s: times[i][0] + k * d, e: times[i][0] + (k + 1) * d })); }));
  const at = stills === 'each' ? shots.flatMap((s) => [0.45, 0.92].map((u) => Math.round((s.t0 + u * (s.t1 - s.t0)) * 10) / 10)) : stills.split(',').map(Number);
  const film = path.join('.cache', 'work', `${date}_howto_${ep.id}_stills`);
  fs.mkdirSync(film, { recursive: true });
  const r = await renderStills(sceneData({ state, date, ep, teller, shots, captions: besideTitle(ep, lines, times, captions), quality, film, log }), at, path.join('output', `howto_${id}`));
  log.log('[shots] ' + shots.map((s) => `${s.id} ${s.t0.toFixed(1)}-${s.t1.toFixed(1)}`).join(' | '));
  if (r.errors.length) log.error('[render] browser errors: ' + r.errors.join(' | '));
  log.log(r.files.join('\n'));
  return r;
}
