// Owner 2026-12-29: on GitHub the day is made in three steps (.github/workflows/daily.yml), so that 1:30 of video fits the time
// limits: `plan` works the day out and, for a long one, makes its voice and soundtrack; `frames` draws one part of it on a machine
// of its own; `close` joins the parts, checks them, saves the state and publishes. Between the steps everything is in the job folder.
// The new state is there too and reaches state/ only in `close`, once the video is made: a run that fails leaves the kingdom as it was.
// Nothing in the folder comes from a comment's text, or from a key (the repository, and so its artifacts, are public).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { simulateDay, prepareLong, produceVideo, sidecar } from './pipeline.js';
import { prepareHowto, howtoSidecar } from './howto.js';
import { EPISODE } from './sim/howto.js';
import { saveDay, writeAtomic, STATE_DIR } from './sim/state.js';
import { preparePage, FPS } from './render/capture.js';
import { cutParts, renderPart as drawPart, joinParts } from './render/parts.js';
import { renderTimelapse } from './render/timelapse.js';
import { publish } from './publish/index.js';

export const JOB = path.join('.cache', 'job');
const jobFile = (dir) => path.join(dir, 'job.json');
const partFile = (dir, k) => path.join(dir, `part_${k}.mp4`);
const readJob = (dir) => JSON.parse(fs.readFileSync(jobFile(dir), 'utf8'));

/**
 * job.json: kind 'long' | 'howto' (frames in parts) | 'whole' (a 30 s day, the time-lapse: made in `close`), date (decided here, so
 * that a run past midnight stays one day), data, parts, frames, seconds, out; beside it soundtrack.m4a and state/.
 */
export async function planStep(args, { jobDir = JOB, log = console, open = preparePage } = {}) {
  fs.rmSync(jobDir, { recursive: true, force: true });
  const stateDir = path.join(jobDir, 'state');
  fs.cpSync(args.stateDir || STATE_DIR, stateDir, { recursive: true });
  const { date, before, howto, state, diff } = await simulateDay({ ...args, stateDir, dryRun: false }, log);
  const job = { kind: 'whole', date, trial: !!args.trial, quality: args.quality, tts: args.tts, out: args.out || path.join('output', `${date}_en.mp4`),
    // what `close` copies to state/: only what the day writes, never the record of the uploads
    stateFiles: howto ? ['howto.json'] : ['kingdom.json', `history/${date}.json`] };
  if (!howto) {
    saveDay(state, diff, { dir: stateDir });
    log.log(`[state] day ${state.day} (${date}) planned; state/ is written by the last step`);
  }
  let soundtrack = null, cues = null;
  if (howto) {
    const made = await prepareHowto({ state: before, date, ...howto, quality: args.quality, tts: args.tts, needVoice: args.tts !== 'none', log });
    const page = await open(made.data, { log }); // (the soundtrack follows what the page shows)
    try {
      soundtrack = await made.audio(page.stats);
    } finally {
      await page.browser.close();
    }
    cues = made.shots;
    Object.assign(job, { kind: 'howto', data: made.data, frames: made.frames, seconds: made.seconds,
      side: { id: howto.ep.id, teller: howto.teller, script: made.script, tts: made.voice.provider, stats: page.stats } });
  } else if (diff.long && !diff.timelapse) {
    const made = await prepareLong(state, diff, { dir: path.join('.cache', 'work', `${date}_en_${state.subscriberCount}`), quality: args.quality, tts: args.tts, log, open });
    soundtrack = made.soundtrack;
    cues = made.cues;
    Object.assign(job, { kind: 'long', data: made.data, frames: made.frames, seconds: made.seconds,
      side: { script: made.script.text, tts: made.voice.provider, stats: made.stats } });
  } else job.data = { state, diff };
  if (soundtrack) {
    fs.copyFileSync(soundtrack, path.join(jobDir, 'soundtrack.m4a'));
    job.parts = cutParts(cues, job.frames);
  }
  const text = JSON.stringify(job);
  writeAtomic(jobFile(jobDir), text);
  log.log(`[step] plan: ${date}, ${job.kind}${job.parts ? `, ${job.seconds.toFixed(2)} s, ${job.frames} frames in ${job.parts.length} parts` : ''}`);
  return JSON.parse(text);
}

/** The frames of part `k`; none for a day made whole, or with fewer parts than machines. */
export async function framesStep(k, { jobDir = JOB, log = console, renderPart = drawPart } = {}) {
  const job = readJob(jobDir), part = job.parts?.[k];
  if (!part) { log.log(`[step] frames: no part ${k} today`); return null; }
  const { errors } = await renderPart(job.data, part, partFile(jobDir, k), { log });
  if (errors.length) log.error(`[render] browser console errors: ${errors.join(' | ')}`);
  return partFile(jobDir, k);
}

/** Length, frame count and sound, before anything is saved or published. */
function checkVideo(file, frames) {
  const { streams, format } = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file], { encoding: 'utf8' }));
  const video = streams.find((s) => s.codec_type === 'video'), got = Number(video?.nb_frames);
  if (got !== frames) throw new Error(`${file}: ${got} frames, ${frames} expected`);
  if (Math.abs(Number(format.duration) - frames / FPS) > 0.05) throw new Error(`${file}: ${format.duration} s, ${(frames / FPS).toFixed(2)} expected`);
  if (!streams.some((s) => s.codec_type === 'audio')) throw new Error(`${file}: no sound`);
}

export async function closeStep(args = {}, { jobDir = JOB, log = console, env = process.env, fetchImpl = fetch, produce = produceVideo, timelapse = renderTimelapse } = {}) {
  const job = readJob(jobDir), stateDir = args.stateDir || STATE_DIR, planned = path.join(jobDir, 'state');
  const out = args.out || job.out, { state, diff } = job.data;
  if (job.kind === 'whole') { // as daily() makes it
    if (diff.timelapse) await timelapse({ to: job.date, out, stateDir: planned, log });
    else await produce(state, diff, { out, quality: job.quality, tts: job.tts, log });
  } else {
    const files = job.parts.map((_, k) => partFile(jobDir, k));
    const missing = files.flatMap((f, k) => (fs.existsSync(f) ? [] : [k]));
    if (missing.length) throw new Error(`missing part(s) ${missing.join(', ')} of ${files.length}: the run stops, state/ is untouched`);
    await joinParts(files, path.join(jobDir, 'soundtrack.m4a'), out);
    checkVideo(out, job.frames);
    const { script, tts, stats, teller, id } = job.side;
    if (job.kind === 'howto') howtoSidecar(out, { date: job.date, id, teller, script, tts, seconds: job.seconds, stats });
    else sidecar(out, state, { script: { text: script }, voice: { provider: tts }, captions: job.data.captions, result: { stats }, long: true, seconds: job.seconds });
  }
  log.log(`[step] close: ${out}`);
  if (job.trial || args.trial) { log.log('[step] trial: nothing saved, nothing published'); return { out, job }; }
  for (const f of job.stateFiles) writeAtomic(path.join(stateDir, f), fs.readFileSync(path.join(planned, f)));
  const what = job.kind === 'howto' ? { state: { date: job.date }, diff: { howto: EPISODE[job.side.id] } } : { state, diff };
  await publish({ video: out, ...what, log, env, stateDir, fetchImpl });
  return { out, job };
}
