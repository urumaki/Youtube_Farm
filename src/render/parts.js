// The frames of a longer Short in parts (owner 2026-12-29), each made alone (on GitHub: on a machine of its own) and encoded
// alone, then joined without encoding the picture again. Every frame depends only on its time, so the parts are the video.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { openPage, setupScene, captureFrame, videoArgs, AUDIO_ARGS, frameName, ffmpeg, FPS } from './capture.js';

/** [[from, to)] of at most `n` parts of about the same length, covering 0 to `frames`, cut only where a shot ends. */
export function cutParts(cues, frames, n = 6) {
  const ends = [...new Set(cues.map((c) => Math.round(c.t1 * FPS)))].filter((f) => f > 0 && f < frames).sort((a, b) => a - b);
  const at = [0, ...ends, frames], count = Math.max(1, Math.min(n, at.length - 1));
  // the cuts with the smallest sum of squared lengths: the most even there are
  let best = at.map((f, i) => (i ? { cost: f * f, cuts: [0, f] } : null));
  for (let k = 1; k < count; k++) {
    best = at.map((f, i) => {
      let out = null;
      for (let j = 1; j < i; j++) {
        if (!best[j]) continue;
        const cost = best[j].cost + (f - at[j]) ** 2;
        if (!out || cost < out.cost) out = { cost, cuts: [...best[j].cuts, f] };
      }
      return out;
    });
  }
  const { cuts } = best.at(-1);
  return cuts.slice(1).map((to, i) => [cuts[i], to]);
}

/** The frames [from, to) of the video of `data` (prepareLong) in `file`: picture only, the first frame a key frame. */
export async function renderPart(data, [from, to], file, { log = console } = {}) {
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(path.dirname(path.resolve(file)), '.frames-'));
  let browser = null;
  try {
    const p = await openPage({ log });
    browser = p.browser;
    await setupScene(p.page, data);
    for (let f = from; f < to; f++) {
      fs.writeFileSync(path.join(tmp, frameName(f)), await captureFrame(p.page, f, 'jpeg'));
      if ((f - from + 1) % 60 === 0) log.log?.(`[render] part ${from}-${to}: ${f - from + 1} frames`);
    }
    await ffmpeg(['-y', '-loglevel', 'error', '-framerate', String(FPS), '-start_number', String(from), '-i', path.join(tmp, 'f%05d.jpg'), ...videoArgs(), '-an', file]);
    return { file, errors: p.errors };
  } finally {
    if (browser) await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// (the number only: a part keeps the colour profile of its JPEG frames, and ffprobe writes a comma after the count)
const framesOf = (file) => parseInt(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', file], { encoding: 'utf8' }), 10);

/** The parts in order with the soundtrack: `out`, as long as their frames. */
export async function joinParts(files, soundtrack, out) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  const list = `${out}.parts.txt`;
  fs.writeFileSync(list, files.map((f) => `file '${path.resolve(f).replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  try {
    const seconds = files.reduce((s, f) => s + framesOf(f), 0) / FPS;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', soundtrack,
      '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', ...AUDIO_ARGS, '-t', String(seconds), '-movflags', '+faststart', out], { stdio: 'inherit' });
  } finally {
    fs.rmSync(list, { force: true });
  }
  return out;
}
