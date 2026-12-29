// Final soundtrack: narration on top, music ducked under the voice (sidechain), ambience below,
// loudness-normalized for social platforms, exactly 30.0 s.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { writeMusic } from './music.js';
import { makeSfxTrack } from './sfx.js';

export const VOICE_DELAY = 0.35; // seconds of music before the narrator speaks

/** Use a user-provided bed from assets/audio if present (see assets/audio/LICENSES.md), else generate. */
function pickTrack(kind, dir, generate) {
  const custom = ['mp3', 'wav', 'ogg', 'm4a', 'flac'].map((e) => path.resolve('assets/audio', `${kind}.${e}`)).find((f) => fs.existsSync(f));
  return custom || generate(path.join(dir, `${kind}.wav`));
}

export function mixSoundtrack({ narration, outDir, seed, date, weather, cues = [], duration = 30, clock, moodUntil = null, hush = null, delay = VOICE_DELAY }) {
  // delay: when the narration begins; below 0, that much of it is cut off (the King's Short speaks from the very first frame)
  // hush [from, to]: the music all but stops (the King has stopped time, howto/kingtalk.js)
  // the night of the raid has its own drums (music.js makeRaidMusic)
  // (and the ambush in the forest, owner 2026-11-13)
  // (and the Crusade's quest and its way home, owner 2026-12-05)
  const mood = cues.some((c) => c.id === 'raid_arrow' || c.id === 'raid_hush' || String(c.id).startsWith('ambush_') || String(c.id).startsWith('crusade_')) ? 'raid' : null;
  const day = () => pickTrack('music', outDir, (f) => writeMusic(f, seed, date, null, duration + 1));
  const music = mood ? writeMusic(path.join(outDir, 'music_raid.wav'), seed, date, mood, duration + 1) : day();
  // moodUntil: the raid's music gives way to the day's at that second, over 1 s (a longer Short goes on after the night)
  const after = mood && moodUntil !== null ? day() : null;
  // effects follow the camera; a custom assets/audio/ambience.* file replaces the whole effects track
  const amb = pickTrack('ambience', outDir, (f) => makeSfxTrack(f, { cues, seed, date, weather, duration, clock, workDir: outDir }));
  const out = path.join(outDir, 'soundtrack.m4a');
  const ms = Math.round(Math.max(0, delay) * 1000), skip = delay < 0 ? `atrim=start=${-delay},asetpts=PTS-STARTPTS,` : '';
  const bed = 'aresample=48000,aformat=channel_layouts=stereo,aloop=loop=-1:size=2e9';
  const filter = [
    `[0:a]${skip}aresample=48000,aformat=channel_layouts=stereo,adelay=${ms}|${ms},apad,volume=1.6,asplit=2[v][key]`,
    // (two beds: each padded with silence or looped forever, so volume=2 undoes amix's division all the way through)
    ...(after ? [
      `[1:a]${bed},atrim=0:${moodUntil + 1},afade=t=out:st=${moodUntil}:d=1,apad[m1]`,
      `[3:a]${bed},afade=t=in:st=${moodUntil}:d=1[m2]`,
      `[m1][m2]amix=inputs=2:duration=longest,volume=2[bed]`,
    ] : []),
    `${after ? '[bed]' : `[1:a]${bed},`}volume=${hush ? `'0.42*(1-0.9*between(t,${hush[0].toFixed(2)},${hush[1].toFixed(2)}))':eval=frame` : '0.42'}[m]`,
    `[m][key]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=350:makeup=1[md]`,
    `[2:a]aresample=48000,aformat=channel_layouts=stereo,apad,volume=0.9[a]`,
    // amix divides by the input count; volume=3 undoes it (same as normalize=0, which ffmpeg < 4.4 lacks).
    // All three inputs are padded or looped forever, so the divisor stays 3 for the whole mix.
    `[v][md][a]amix=inputs=3:duration=longest,volume=3,atrim=0:${duration},afade=t=out:st=${duration - 0.6}:d=0.6,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[out]`,
  ].join(';');
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', narration, '-i', music, '-i', amb, ...(after ? ['-i', after] : []), '-filter_complex', filter, '-map', '[out]', '-t', String(duration), '-c:a', 'aac', '-b:a', '192k', out], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg mix failed: ' + r.stderr);
  return out;
}
