// The daily cycle and test renders, shared by scripts/daily.js and scripts/render.js.
import fs from 'node:fs';
import path from 'node:path';
import { genesis, advance, beginWorkshop } from './sim/simulate.js';
import { storyFor } from './sim/stories.js';
import { ZONES, withExplore } from './sim/explore.js';
import { HAPPENING, beginHappening, happeningCard } from './sim/happenings.js';
import { pickFeatured, shownJobs } from './sim/featured.js';
import { churchScene } from './sim/tiers.js';
import { indoorAct } from './sim/scenes.js';
import { AWAY_VARIANTS } from './sim/scenes.js';
import { baseStateFor, saveDay, lastKnownCount, migrate, STATE_DIR } from './sim/state.js';
import { getSubscriberCount } from './fetch/youtube.js';
import { fetchCommenters, markRiddle } from './fetch/comments.js';
import { jobsFromText, nameFromText, complainsFromText, giveFromText, buyFromText, headingFromText, deedsFromText } from './sim/requests.js';
import { buildScript, sentenceAnchors, spokenLength } from './audio/narration.js';
import { longScript, CLOSING } from './audio/longScript.js';
import { timeShots } from './audio/timing.js';
import { replanDay } from './sim/replan.js';
import { synthesize, captionPhrases } from './audio/tts/index.js';
import { mixSoundtrack, VOICE_DELAY } from './audio/mix.js';
import { hookOn } from './render/hook.js';
import { setProblem } from './sim/problem.js';
import { renderVideo, renderStills, renderGallery, preparePage, FPS, shotName } from './render/capture.js';
import { publish } from './publish/index.js';
import { renderTimelapse } from './render/timelapse.js';
import { HAS_LADDER } from './sim/levels.js';
import { takeHowto, produceHowto, testHowto } from './howto.js';

export function today() {
  return new Date().toISOString().slice(0, 10);
}

/** The count typed by hand: "3300", "3.300", "3,300" (2027-01-02: "3.300" was read as 3 villagers, "3,300" saved a day with no number). */
function subsOf(text) {
  const s = String(text ?? '').trim();
  if (!/^(\d+|\d{1,3}([., '’]\d{3})+)$/.test(s)) throw new Error(`--subs: "${s}" is not a whole number`);
  return Number(s.replace(/\D/g, ''));
}

export function parseArgs(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => argv[++i];
    if (k === '--subs') a.subs = subsOf(v());
    else if (k === '--from') a.from = Number(v());
    else if (k === '--date') a.date = v();
    else if (k === '--out') a.out = v();
    else if (k === '--quality') a.quality = v();
    else if (k === '--tts') a.tts = v();
    else if (k === '--seed') a.seed = Number(v());
    else if (k === '--dry-run') a.dryRun = true;
    else if (k === '--no-video') a.noVideo = true;
    else if (k === '--stills') a.stills = v() || '1,10,25';
    else if (k === '--state-dir') a.stateDir = v();
    else if (k === '--day') a.day = v(); // test renders: a saved day again (state/history/DATE.json), never saved
    else if (k === '--gallery') a.gallery = v(); // test renders: work scenes, e.g. "farmer:sow,blacksmith:anvil+guard:sword"
    else if (k === '--gallery-times') a.galleryTimes = v();
    else if (k === '--entrants') a.entrants = Number(v()); // test renders: the first N named guards commented "!join" (the joust's size)
    else if (k === '--award') a.award = Number(v()); // test renders: which of the King's prize-givings (0, 1, 2: common.js awardOf)
    else if (k === '--look') a.look = Number(v()); // test renders: the Grand Joust's look (0, 1: grandjoust.js lookOf)
    else if (k === '--found') a.found = Number(v()); // test renders: the first N other zones of the map already found (--story explore:<zone id>)
    else if (k === '--event') a.event = v(); // test renders: this timed event is on (passing, traders, banditcamp), near the last zone found or "traders:lake"
    else if (k === '--story') a.story = v(); // test renders: force today's story event (bandits, quarrel, merchants, halloween); `#n`: as told the n-th time (rebel#1, stories.js storyFor)
    else if (k === '--howto') a.howto = v(); // test renders: a "how it works" episode (src/sim/howto.js), with the villagers of the real state/ (read only)
    else if (k === '--replan') a.replan = true; // test renders: with --day, the saved day planned again (sim/replan.js), read only
    else if (k === '--real') a.real = true; // test renders: start from the real state/ (read only)
    else if (k === '--pov') a.pov = v(); // test renders: the first villager shot ('work') or the first alone ('stroll') seen through their eyes
    else if (k === '--church' || k === '--tavern') a[k.slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? v() : true; // test renders: the church (or the tavern) closes the video, with this act (sim/scenes.js CHURCH_ACTS, TAVERN_ACTS)
    else if (k === '--patron') a.patron = v(); // test renders: this building was paid for by the Treasury (owner 2026-12-01)
    else if (k === '--level') a.level = v(); // test renders: "6" or "6:fisherman", a level bought yesterday, its shot today (owner 2026-12-02)
    else if (k === '--signs') a.signs = Number(v()); // test renders: N named villagers bought a sign, shown today (owner 2026-12-01)
    else if (k === '--treasury') a.treasury = v(); // test renders: the Treasury's pot, "raised/price" (owner 2026-12-01)
    else if (k === '--crafters') a.crafters = v().split(',').map((s) => s.trim()); // test renders: the guild contest's four trades
    else if (k === '--built') a.built = v().split(',').map((s) => s.trim()).filter(Boolean); // test renders: these buildings stand finished
    else if (k === '--show') a.show = v().split(',').map((s) => s.trim()).filter(Boolean); // test renders: ...and get their "Completed!" shot
    else if (k === '--names') a.names = v().split(',').map((s) => s.trim()).filter(Boolean); // test renders: fake commenters
    else throw new Error(`unknown option ${k}`);
  }
  return a;
}

export function summarizeDiff(diff) {
  const pick = (k) => (Array.isArray(diff[k]) ? diff[k].length : diff[k]);
  return {
    date: diff.date, day: diff.day, from: diff.from, to: diff.to, delta: diff.delta,
    added: pick('added'), removed: pick('removed'), housesBuilt: pick('housesBuilt'), housesRebuilt: pick('housesRebuilt'), housesRaised: pick('housesRaised'),
    housesReoccupied: pick('housesReoccupied'), housesAbandoned: pick('housesAbandoned'), housesRuined: pick('housesRuined'),
    unlocked: diff.unlocked, buildingsStarted: diff.buildingsStarted, buildingsCompleted: diff.buildingsCompleted,
    weather: diff.weather, events: diff.events.map((e) => e.type + (e.name ? `:${e.name}` : '')), next: diff.next,
    newcomers: diff.added.slice(0, 5).map((v) => `${v.name ?? '(no name yet)'} (${v.job})`),
    named: (diff.named || []).map((v) => `${v.name} (${v.job})`),
    requests: (diff.requests || []).map((r) => `${r.name}: ${r.wanted}${r.granted ? '' : ' (apprentice)'}`),
    promoted: (diff.promoted || []).map((r) => `${r.name} -> ${r.job}`),
    renamed: (diff.renamed || []).map((r) => `${r.from} -> ${r.name}`),
  };
}

// the date picks the voice (Pocket TTS from 2026-11-26, VOICE_FROM) and seeds its takes, so a day made again sounds the same
const voiceOf = (state, diff) => ({ date: diff.date || state.date, seed: Number(String(diff.date || state.date).replace(/-/g, '')) % 2147483647 });
// owner 2026-10-29: a saved day made again always has the narrator (no silent video when the voice could not run)
const NO_VOICE = 'no narrator voice (is PYTHON set in .env for Kokoro?); pass --tts none for a silent test';

/**
 * A longer Short (diff.long, owner 2026-12-29) made ready for its frames: the page says which shots there are, the script gives each
 * its lines, the voice gives them their times, and the page set up again with those times gives the soundtrack its cues. `data` is
 * plain JSON with no comment text, so the frames can be made on other machines (render/parts.js). `keepPage`: the second page is
 * returned open as `prepared`, for renderVideo.
 */
/** When the music of the night (mix.js) ends, the day goes on in its own: with the last shot of the event. */
export const moodEnd = (cues) => cues.findLast((c) => c.whole || /^(ambush|crusade|raid)_/.test(c.id ?? ''))?.t1 ?? null;

export async function prepareLong(state, diff, { dir, quality, tts, needVoice = false, log = console, keepPage = false, open = preparePage }) {
  fs.mkdirSync(dir, { recursive: true });
  const base = JSON.parse(JSON.stringify({ mode: 'video', state, diff, quality, hook: hookOn(state.date) }));
  const first = await open(base, { log });
  const all = first.stats.cues || [];
  await first.browser.close();
  // a shot with nothing to show leaves with its lines (timeline.js `times.skip`)
  const skip = all.flatMap((c, i) => (c.missing ? [i] : []));
  const shots = all.filter((c) => !c.missing);
  const script = longScript(state, diff, shots);
  log.log(`[audio] script (${script.words} words): ${script.text}`);
  const time = (lengths) => timeShots([...shots, ...CLOSING], script.lines, lengths);
  let timed = null;
  const voice = await synthesize(script.lines, { outDir: dir, provider: tts, log, ...voiceOf(state, diff), estimate: spokenLength, timing: (lengths) => (timed = time(lengths)) });
  log.log(`[audio] ${voice.provider} narration ${voice.duration.toFixed(2)} s, video ${timed.seconds.toFixed(2)} s`);
  if (needVoice && voice.provider === 'none') throw new Error(NO_VOICE);
  // the times are the video's own seconds already: no VOICE_DELAY, neither for the captions nor in the mix
  const data = JSON.parse(JSON.stringify({ ...base, captions: captionPhrases(voice.words),
    times: { shots: timed.shots.slice(0, shots.length).map((t, i) => ({ ...t, of: shotName(shots[i]) })), clock: timed.clock, ...(skip.length ? { skip } : {}) } }));
  const prepared = await open(data, { log });
  let kept = false;
  try {
    const { cues = [], clock } = prepared.stats;
    const soundtrack = mixSoundtrack({ narration: voice.file, outDir: dir, seed: state.seed, date: state.date, weather: diff.weather, cues, clock,
      duration: timed.seconds, moodUntil: moodEnd(cues), delay: 0 });
    log.log(`[audio] soundtrack mixed with ${cues.length} camera cues`);
    kept = keepPage;
    return { data, soundtrack, seconds: timed.seconds, frames: Math.round(timed.seconds * FPS), cues, stats: prepared.stats, script, voice, ...(kept ? { prepared } : {}) };
  } finally {
    if (!kept) await prepared.browser.close();
  }
}

export const sidecar = (out, state, { script, voice, captions, result, ...more }) =>
  fs.writeFileSync(out.replace(/\.mp4$/, '.json'), JSON.stringify({ date: state.date, subscribers: state.subscriberCount, script: script.text, tts: voice.provider, captions, stats: result.stats, renderSeconds: result.seconds, ...more }, null, 1));

/** Narration -> TTS -> captions -> soundtrack -> frames -> MP4. */
export async function produceVideo(state, diff, { out, quality, tts, log = console, workDir, needVoice = false } = {}) {
  const dir = workDir || path.join('.cache', 'work', `${state.date}_en_${state.subscriberCount}`);
  fs.mkdirSync(dir, { recursive: true });
  if (diff.long) {
    const made = await prepareLong(state, diff, { dir, quality, tts, needVoice, log, keepPage: true });
    const { data, soundtrack, seconds, frames, script, voice, prepared } = made;
    const result = await renderVideo(data, out, { audioFile: soundtrack, frames, log, prepared }); // (closes the page)
    if (result.errors.length) log.error(`[render] browser console errors: ${result.errors.join(' | ')}`);
    sidecar(out, state, { script, voice, captions: data.captions, result, long: true, seconds });
    return { out, script, voice, result };
  }
  // the shot plan first, so each sentence can wait for the shot it talks about; the same page renders frames later
  const prepared = await preparePage({ mode: 'video', state, diff, quality, hook: hookOn(state.date) }, { log });
  let handed = false;
  try {
    const cues = prepared.stats.cues || [];
    const script = buildScript(state, diff, { shots: cues });
    log.log(`[audio] script (${script.words} words): ${script.text}`);
    const anchors = sentenceAnchors(script.sentences, cues);
    const sentences = script.sentences.map((s, i) => ({ ...s, at: anchors[i] === null ? null : anchors[i] - VOICE_DELAY }));
    const voice = await synthesize(sentences, { outDir: dir, provider: tts, log, ...voiceOf(state, diff) });
    log.log(`[audio] ${voice.provider} narration ${voice.duration.toFixed(2)} s`);
    if (needVoice && voice.provider === 'none') throw new Error(NO_VOICE);
    const captions = captionPhrases(voice.words, VOICE_DELAY);
    const data = { mode: 'video', state, diff, captions, quality, hook: hookOn(state.date) };
    const audio = async (stats) => {
      const file = mixSoundtrack({ narration: voice.file, outDir: dir, seed: state.seed, date: state.date, weather: diff.weather, cues: stats?.cues || [] });
      log.log(`[audio] soundtrack mixed with ${stats?.cues?.length || 0} camera cues`);
      return file;
    };
    handed = true; // renderVideo closes it
    const result = await renderVideo(data, out, { audio, log, prepared });
    if (result.errors.length) log.error(`[render] browser console errors: ${result.errors.join(' | ')}`);
    sidecar(out, state, { script, voice, captions, result });
    return { out, script, voice, result };
  } finally {
    if (!handed) await prepared.browser.close();
  }
}

/** --real: the next day of the real kingdom in state/ (never saved), with --names as today's commenters. */
function realNextDay({ subs, names = [], stateDir }) {
  const dir = stateDir || STATE_DIR;
  const cur = JSON.parse(fs.readFileSync(path.join(dir, 'kingdom.json'), 'utf8'));
  const date = new Date(Date.parse(cur.date) + 86400000).toISOString().slice(0, 10);
  const base = baseStateFor(date, { dir });
  const commenters = names.map(fakeCommenter(date, 'test'));
  return advance(base, { subscribers: subs, date, source: 'test', commenters, blocked: loadBlocked(dir) });
}

/** Build a two-day test kingdom ending at `subs` (default start: ~88% of it), without touching state/. */
export function testKingdom({ subs, from, date = today(), seed, names = [] }) {
  const start = from ?? (subs <= 3 ? 0 : Math.round(subs * 0.88) - 1);
  const d0 = new Date(Date.parse(date) - 2 * 86400000).toISOString().slice(0, 10);
  const d1 = new Date(Date.parse(date) - 86400000).toISOString().slice(0, 10);
  let s = genesis({ seed, date: d0 });
  s = advance(s, { subscribers: start, date: d1, source: 'test' }).state;
  const commenters = names.map(fakeCommenter(date, 'test'));
  return advance(s, { subscribers: subs, date, source: 'test', commenters });
}

/** --names "Mario=can I work at the tavern?,Luca": a fake commenter, optionally with a comment text. */
const fakeCommenter = (date, prefix) => (entry, i) => {
  const [name, said = ''] = entry.split('=');
  const { rest: text, trade, fight } = deedsFromText(said);
  const call = nameFromText(text);
  return { author: `${prefix}-${name}`, name, at: `${date}T00:00:${String(i).padStart(2, '0')}Z`, wants: jobsFromText(said), ...(call ? { call } : {}), ...(complainsFromText(text) ? { complains: true } : {}), ...(giveFromText(text) ? { give: giveFromText(text) } : {}), ...(buyFromText(text) ? { buy: buyFromText(text) } : {}), ...(headingFromText(text) ? { heading: headingFromText(text) } : {}), ...(trade ? { trade } : {}), ...(fight ? { fight } : {}) };
};

/** state/blocked.json: { "names": ["SomeName"], "authors": ["UC..."] } — names never to show. */
export function loadBlocked(dir) {
  try { return JSON.parse(fs.readFileSync(path.join(dir, 'blocked.json'), 'utf8')); } catch { return {}; }
}

/** The day worked out, nothing saved yet (for daily() and the first of GitHub's steps, steps.js): an episode of "how it works", or the next day of the kingdom. */
export async function simulateDay(args, log = console) {
  const date = args.date || today();
  const dir = args.stateDir || STATE_DIR;
  // a count typed by hand that empties the kingdom is a typing mistake (a dry run may ask for any)
  const last = lastKnownCount({ dir });
  if (!args.dryRun && args.subs < last * 0.8) throw new Error(`--subs ${args.subs}: the last saved day had ${last} subscribers, more than 20% fewer is refused`);
  // owner 2026-12-22: at most three days a month the Short explains how something works (src/sim/howto.js); the kingdom stands still, its next
  // day has the next number and reads the comments of both days
  const before = baseStateFor(date, { dir, seed: args.seed }), blocked = loadBlocked(dir);
  const howto = takeHowto(before, { date, dir, blocked, dryRun: args.dryRun });
  if (howto) {
    log.log(`[howto] ${howto.ep.title} (villager ${howto.teller.id}, ${howto.teller.job}); no day of the kingdom today`);
    return { date, dir, before, howto };
  }
  const { count, source, error } = await getSubscriberCount({ override: args.subs, lastKnown: last, log });
  log.log(`[fetch] ${count} subscribers (${source})${error ? ` — ${error}` : ''}`);
  const base = baseStateFor(date, { dir, seed: args.seed });
  const commenters = args.names
    ? args.names.map(fakeCommenter(date, 'manual'))
    : markRiddle(await fetchCommenters({ apiKey: process.env.YOUTUBE_API_KEY, handle: process.env.YOUTUBE_HANDLE || undefined, since: base.commentsSeen, log }), dir);
  log.log(`[names] ${commenters.length} new commenter${commenters.length === 1 ? '' : 's'}`);
  const { state, diff } = advance(base, { subscribers: count, date, source, commenters, blocked: loadBlocked(dir) });
  log.log('[sim] ' + JSON.stringify(summarizeDiff(diff), null, 1));
  return { date, dir, state, diff };
}

export async function daily(args, log = console) {
  const { date, dir, before, howto, state, diff } = await simulateDay(args, log);
  if (howto) {
    if (args.dryRun || args.noVideo) return { howto, saved: !args.dryRun };
    const out = args.out || path.join('output', `${date}_en.mp4`);
    // an explanation without its voice explains nothing: the run fails and is made again
    await produceHowto({ state: before, date, ...howto, out, quality: args.quality, tts: args.tts, needVoice: args.tts !== 'none', log });
    await publish({ video: out, state: { ...before, date }, diff: { howto: howto.ep }, log, stateDir: dir });
    return { howto, saved: true, video: out };
  }
  if (args.dryRun) return { state, diff, saved: false };
  saveDay(state, diff, { dir });
  log.log(`[state] saved day ${state.day} (${date}) to ${dir}`);
  if (args.noVideo) return { state, diff, saved: true };
  const out = args.out || path.join('output', `${date}_en.mp4`);
  // owner 2026-11-11: every 30th day the time-lapse of the last 30 saved days is the day's video (music and words, no narrator)
  if (diff.timelapse) await renderTimelapse({ to: date, out, stateDir: dir, log });
  else await produceVideo(state, diff, { out, quality: args.quality, tts: args.tts, log });
  await publish({ video: out, state, diff, log, stateDir: dir });
  return { state, diff, saved: true, video: out };
}

/**
 * --day 2026-10-20: a saved day again, from state/history (read only), with today's code. The villagers at
 * work are picked again (src/sim/featured.js), avoiding the jobs the day before showed.
 */
export function savedDay(date, stateDir = STATE_DIR) {
  const file = (d) => path.join(stateDir, 'history', `${d}.json`);
  if (!fs.existsSync(file(date))) throw new Error(`no saved day ${date} in ${path.join(stateDir, 'history')}`);
  const { state: raw, diff } = JSON.parse(fs.readFileSync(file(date), 'utf8'));
  const state = migrate(raw);
  const prevDate = fs.readdirSync(path.join(stateDir, 'history')).filter((f) => f.slice(0, 10) < date).sort().pop();
  const prev = prevDate ? migrate(JSON.parse(fs.readFileSync(path.join(stateDir, 'history', prevDate), 'utf8')).state) : null;
  // days saved since 2026-10-21 keep the villagers and scenes they were planned with
  if (diff.scenes) return { state, diff };
  diff.avoidJobs = prev ? shownJobs(prev) : [];
  diff.featured = state.featured = pickFeatured(state, { avoidJobs: diff.avoidJobs });
  return { state, diff };
}

export async function testRender(args, log = console) {
  if (args.howto) {
    const date = args.date || today();
    const state = baseStateFor(new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10), { dir: args.stateDir || STATE_DIR });
    return testHowto({ state, date, id: args.howto, stills: args.stills, quality: args.quality, tts: args.tts, out: args.out, log });
  }
  if (!args.day && !Number.isFinite(args.subs)) throw new Error('--subs N is required');
  if (args.day) args.subs ??= 0;
  const { state, diff } = args.day ? (args.replan ? replanDay(args.day, { stateDir: args.stateDir || STATE_DIR }) : savedDay(args.day, args.stateDir || STATE_DIR)) : args.real ? realNextDay(args) : testKingdom({ subs: args.subs, from: args.from, date: args.date, seed: args.seed, names: args.names });
  for (const id of args.show || []) if (!(args.built ||= []).includes(id)) args.built.push(id);
  for (const id of args.built || []) {
    const b = state.buildings.find((x) => x.id === id);
    if (b) Object.assign(b, { status: 'done', doneDay: state.day });
    else state.buildings.push({ id, tier: 'test', status: 'done', startedDay: state.day, doneDay: state.day, daysTotal: 0 });
    state.pendingConstruction = state.pendingConstruction.filter((p) => p.building !== id);
  }
  if (args.church || args.tavern) diff.scenes = state.scenes = { ...(diff.scenes || { variants: {}, ambient: null }), tavern: !args.church, church: args.church ? churchScene(state) : null, act: [args.church, args.tavern].find((x) => typeof x === 'string') || indoorAct(state, args.church ? 'church' : 'tavern') };
  // the Dungeon escape before anyone has asked to be a prisoner: three named villagers play them (a test render, never saved)
  if (args.story?.split(':')[0] === 'escape') {
    const free = Object.keys(state.names || {}).map(Number).filter((id) => id < state.villagers.length && !['guard', 'knight', 'cavalier'].includes(state.villagers[id].job));
    if (free.filter((id) => state.villagers[id].job === 'prisoner').length < 2) for (const id of free.slice(-3)) state.villagers[id].job = 'prisoner';
  }
  // the answer to the King's riddle with no answers yet: the first two named scholars solved it (a test render, never saved)
  if (args.story === 'riddle:answer' && !(state.riddleSolvers || []).length) {
    state.riddleSolvers = Object.keys(state.names || {}).map(Number).filter((id) => state.villagers[id]?.job === 'scholar').slice(0, 2);
  }
  if (args.entrants) state.gamesEntrants = Object.keys(state.names || {}).map(Number).filter((id) => state.villagers[id]?.job === 'guard' && id !== state.guardCaptain).slice(0, args.entrants);
  if (args.found !== undefined) {
    const zone = args.story?.split(':')[1];
    withExplore(state).explore.found = ZONES.filter((z) => z.id !== zone).slice(0, args.found).map((z) => ({ id: z.id, day: state.day - 1 }));
  }
  // a timed event that is on: its mark on the King's map (--story explore:<zone> shows it) and the coin card (a test render, never saved)
  if (args.event) {
    const [id, near] = args.event.split(':');
    if (HAPPENING[id]) { state.happening = null; Object.assign(beginHappening(withExplore(state), id), near ? { near } : {}); diff.happening = happeningCard(state); }
  }
  if (args.story) diff.story = state.story = storyFor(state, args.story);
  // a timed event's opening shot (owner 2026-12-19, happenings.js): it is on, so the coin card shows it (a test render, never saved);
  // `--story banditcamp:raid` shows the camp taken, `banditcamp:lost` found empty
  if (HAPPENING[diff.story?.id] && diff.story.step !== 'raid') { state.happening = null; beginHappening(state, diff.story.id); diff.happening = happeningCard(state); }
  // the result of the kingdom's vote with no votes yet: made-up numbers (a test render, never saved)
  if (args.award !== undefined && diff.story) diff.story.award = args.award;
  if (args.look !== undefined && diff.story) diff.story.look = args.look;
  if (args.story === 'vote:result' && diff.story && !(diff.story.tally.a + diff.story.tally.b)) Object.assign(diff.story, { tally: { a: 12, b: 31 }, winner: 'b' });
  if (args.story === 'riddle:answer') beginWorkshop(state, diff); // the Engineers' Workshop, as the daily simulation does
  if (args.crafters && diff.story?.crafters) diff.story.crafters = diff.story.crafters.map((c, i) => ({ ...c, job: args.crafters[i] || c.job }));
  // (and the first of them wins, as one who joined would: owner 2026-11-25)
  if (args.crafters && diff.story?.crafters) { const w = diff.story.crafters[0].id; diff.story.winner = w; if (!diff.story.finalists.includes(w)) diff.story.finalists = [w, diff.story.finalists[0]]; }
  if (args.show) { diff.buildingsCompleted = [...args.show]; diff.buildingsStarted = []; }
  // the Treasury's pot for the coin card (owner 2026-12-01): --treasury 340/1000 (a test render, never saved)
  if (args.treasury) {
    const [raised, price] = args.treasury.split('/').map(Number);
    diff.treasury = { ...(diff.treasury || { goal: 'court', building: 'court', label: 'the Hall of Justice' }), raised, price };
  }
  // a building the Treasury paid for: the first named villager is its patron, 12 gave (a test render, never saved)
  if (args.patron) {
    const id = Object.keys(state.names || {}).map(Number).find((i) => state.villagers[i]);
    state.patrons = { ...(state.patrons || {}), [args.patron]: { id, givers: 12, day: state.day } };
  }
  // signs bought with gold (owner 2026-12-01): the first N named villagers living in the kingdom (a test render, never saved)
  if (args.signs) {
    const ids = Object.keys(state.names || {}).map(Number).filter((id) => state.villagers[id]).slice(0, args.signs);
    for (const id of ids) state.names[id].sign = state.day - 1;
    diff.signs = ids.map((id) => ({ id, name: state.names[id].name, job: state.villagers[id].job, house: state.villagers[id].house }));
  }
  // a trade level bought yesterday (owner 2026-12-02, trade levels): the first named villager of that trade (any wave-1 trade
  // when none is given), or the first named villager made one; a test render, never saved
  if (args.level) {
    const [lv, want] = String(args.level).split(':');
    const level = Math.max(1, Math.min(10, Number(lv) || 1));
    const ids = Object.keys(state.names || {}).map(Number).filter((id) => state.villagers[id]);
    let id = ids.find((i) => (want ? state.villagers[i].job === want : HAS_LADDER.has(state.villagers[i].job)));
    if (id === undefined && ids.length) { id = ids[0]; state.villagers[id].job = want || 'blacksmith'; }
    if (id !== undefined) {
      Object.assign(state.names[id], { level, levelDay: state.day - 1 });
      diff.levels = [{ id, name: state.names[id].name, level, job: state.villagers[id].job, house: state.villagers[id].house }];
    }
  }
  if (args.pov && diff.scenes) {
    const f = (diff.featured || []).find((x) => (args.pov === 'work' ? !AWAY_VARIANTS.has(diff.scenes.variants?.[x.id]) : !x.with));
    diff.scenes = state.scenes = { ...diff.scenes, pov: f ? { id: f.id, mode: args.pov, forced: true } : null };
  }
  // the weather the story brings or needs, as the daily simulation does
  const sky = { storm: 'rain', christmas: 'snow', snowballs: 'snow', fogboat: 'fog', dayinlife: 'clear', eclipse: 'clear', falconer: 'clear', seastorm: 'rain', armsschool: 'clear', siege: 'clear', lastvoyage: 'clear', honeyhunt: 'clear', sleepyguard: 'clear' }[args.story?.split(':')[0]];
  if (sky) diff.weather = state.weather = sky;
  // the day's problem (owner 2026-12-18) follows the story asked for; a saved day keeps its own, unless PROBLEM=1 or 0 says otherwise
  if (!args.day || args.story || process.env.PROBLEM || process.env.PACE) setProblem(state, diff);
  if (diff.problem) log.log(`[problem] ${diff.problem.line}`);
  log.log('[sim] ' + JSON.stringify(summarizeDiff(diff)));
  if (args.gallery) {
    // "job:variant" or "job:variant+guestJob:pair"; "job@6:variant" at a trade level (owner 2026-12-02, levels.js)
    const items = args.gallery.split(',').map((s) => {
      const [host, guest] = s.trim().split('+');
      const [jobLv, variant = null] = host.split(':');
      const [job, lv] = jobLv.split('@');
      const [gjob, pair] = guest ? guest.split(':') : [];
      return { name: s.trim().replace(/[:+@]/g, '_'), job, variant, ...(lv ? { level: Math.max(0, Math.min(10, Number(lv) || 0)) } : {}), ...(guest ? { guest: gjob, pair: pair || 'visit' } : {}) };
    });
    const times = (args.galleryTimes || '0.6,1.6,2.4').split(',').map(Number);
    const r = await renderGallery({ mode: 'video', state, diff, quality: args.quality }, items, times, path.join('output', 'gallery'));
    if (r.errors.length) log.error('[render] browser errors: ' + r.errors.join(' | '));
    log.log(r.files.join('\n'));
    return r;
  }
  if (args.stills) {
    // --stills each: past the middle of every shot, the long ones (the group) three times
    const each = ({ cues = [] }) => cues.flatMap((c) => (c.kind === 'group' ? [0.1, 0.5, 0.9] : [0.6]).map((u) => Math.round((c.t0 + u * (c.t1 - c.t0)) * 10) / 10));
    const times = args.stills === 'each' ? each : args.stills.split(',').map(Number);
    const r = await renderStills({ mode: 'video', state, diff, quality: args.quality, hook: hookOn(state.date) }, times, path.join("output", `stills_${args.day || args.subs}${args.story ? `_${args.story.replace(/\W+/g, "_")}` : ""}${args.church || args.tavern ? `_${diff.scenes.act}` : ""}`));
    log.log('[shots] ' + (r.stats.cues || []).map((c) => `${c.kind}:${c.id ?? ''} ${c.t0.toFixed(1)}-${c.t1.toFixed(1)}`).join(' | '));
    if (r.errors.length) log.error('[render] browser errors: ' + r.errors.join(' | '));
    log.log(r.files.join('\n'));
    return r;
  }
  const out = args.out || path.join('output', args.day ? `${args.day}_en_again.mp4` : `test_${args.subs}_en.mp4`);
  return produceVideo(state, diff, { out, quality: args.quality, tts: args.tts, log, needVoice: !!args.day && args.tts !== 'none' });
}
