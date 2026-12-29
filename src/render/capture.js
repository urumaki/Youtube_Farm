// Deterministic frame capture: headless Chromium renders frame f (t = f/30) on demand, we screenshot it
// and pipe the JPEG frames into ffmpeg. Nothing is recorded in real time.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { buildRenderPage } from '../../scripts/build.js';

export const FPS = 30;
export const DURATION = 30;
export const WIDTH = 1080, HEIGHT = 1920;

// RENDER_GL=d3d11 draws on the graphics card (the owner's PC); without it the processor does (SwiftShader), as on GitHub.
const GL_ARGS = [...(process.env.RENDER_GL ? [`--use-angle=${process.env.RENDER_GL}`, '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
  '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--force-color-profile=srgb'];

// The page is bundled once per process: workers opening at the same time would otherwise rewrite dist/render.html
// while another browser is loading it.
let pageFile = null;
const renderPage = () => (pageFile ??= buildRenderPage().catch((e) => { pageFile = null; throw e; }));

export async function openPage({ log = console } = {}) {
  const page_file = await renderPage();
  const launch = { args: GL_ARGS };
  if (process.env.CHROMIUM_PATH) launch.executablePath = process.env.CHROMIUM_PATH;
  const browser = await chromium.launch(launch);
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('file://' + page_file);
  return { browser, page, errors, log };
}

/** What a shot is, whatever its times. */
export const shotName = (c) => (c ? [c.kind, c.slot, c.id].filter((x) => x !== undefined && x !== null).join(':') : 'nothing');

export async function setupScene(page, data) {
  page.setDefaultTimeout(0);
  const stats = await page.evaluate((d) => window.SK.setup(d), data);
  // the shots the voice of a longer Short was made for are the shots this page shows, or every line is over another scene
  (data.times?.shots || []).forEach((s, i) => {
    if (s.of && s.of !== shotName(stats.cues?.[i])) throw new Error(`shot ${i} is ${shotName(stats.cues?.[i])}, the voice was made for ${s.of}`);
  });
  return stats;
}

/** How the picture is encoded: the same for a whole video and for its parts (parts.js), which are joined without encoding again. */
export const videoArgs = () => [
  // JPEG frames are full range; newer ffmpeg keeps that (yuvj420p). Convert to limited-range yuv420p for players.
  '-vf', 'scale=in_range=full:out_range=limited',
  '-c:v', 'libx264', '-preset', process.env.X264_PRESET || 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-r', String(FPS),
  '-profile:v', 'high', '-level', '4.2', '-g', String(FPS * 2),
];
export const AUDIO_ARGS = ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2'];
export const frameName = (f) => `f${String(f).padStart(5, '0')}.jpg`;
export const ffmpeg = (args) => new Promise((res, rej) => spawn('ffmpeg', args, { stdio: 'inherit' }).on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`)))));

export async function captureFrame(page, f, type = 'jpeg') {
  await page.evaluate((n) => window.SK.frame(n), f);
  return page.screenshot({ type, quality: type === 'jpeg' ? 93 : undefined, clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT } });
}

/** The shot plan of a video (stats.cues: kind, t0, t1 per shot) without rendering any frame. */
export async function sceneCues(data, { log = console } = {}) {
  const { browser, page } = await openPage({ log });
  try {
    return (await setupScene(page, data)).cues || [];
  } finally {
    await browser.close();
  }
}

/**
 * A video's page set up before the narration exists: its shot plan (stats.cues) now, and worker 0 of renderVideo
 * later (pass it as `prepared`), so the scene is not built twice. The captions are handed over then (the overlay
 * reads data.captions only while frames render). Close it (browser.close()) if it never reaches renderVideo.
 */
export async function preparePage(data, { log = console } = {}) {
  const p = await openPage({ log });
  try {
    return { ...p, stats: await setupScene(p.page, data) };
  } catch (e) {
    await p.browser.close();
    throw e;
  }
}

/** Render stills at the given times (seconds) to PNG files. */
export async function renderStills(data, times, outDir, { log = console } = {}) {
  const { browser, page, errors } = await openPage({ log });
  try {
    const stats = await setupScene(page, data);
    fs.mkdirSync(outDir, { recursive: true });
    const files = [];
    for (const t of typeof times === 'function' ? times(stats) : times) { // (a function: the seconds from the shots)
      const f = Math.round(t * FPS);
      const buf = await captureFrame(page, f, 'png');
      const file = path.join(outDir, `t${String(t).replace('.', '_')}.png`);
      fs.writeFileSync(file, buf);
      files.push(file);
    }
    return { stats, files, errors };
  } finally {
    await browser.close();
  }
}

/** Test views of work scenes and visits (--gallery): items [{name, job, variant, guest, pair}] x times. */
export async function renderGallery(data, items, times, outDir) {
  const { browser, page, errors } = await openPage();
  try {
    const stats = await setupScene(page, { ...data, gallery: items });
    fs.mkdirSync(outDir, { recursive: true });
    const files = [];
    for (let i = 0; i < items.length; i++) for (const t of times) {
      await page.evaluate((a) => window.SK.galleryShot(a.i, a.t), { i, t });
      const file = path.join(outDir, `${items[i].name}_${String(t).replace('.', '_')}.png`);
      fs.writeFileSync(file, await page.screenshot({ type: 'png' }));
      files.push(file);
    }
    return { stats, files, errors };
  } finally {
    await browser.close();
  }
}

/** Render the full video. audioFile (optional) is muxed; output is exactly `frames` / 30 s (30.0 s by default), 30 fps, H.264 + AAC.
 * Frames are split across `workers` browser processes (each with its own software-GL process), written
 * as numbered JPEGs, then encoded in order. Every frame depends only on its time, so splitting is exact. */
export async function renderVideo(data, outFile, { audioFile, audio, log = console, frames = FPS * DURATION, workers = defaultWorkers(), prepared = null } = {}) {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(path.dirname(outFile), '.frames-'));
  const t0 = Date.now();
  let stats = null;
  const errors = [];
  let done = 0;
  try {
    const n = Math.max(1, Math.min(workers, 8));
    const chunk = Math.ceil(frames / n);
    let failed = false; // one worker failed: the others stop instead of rendering frames nobody will encode
    const results = await Promise.allSettled(Array.from({ length: n }, async (_, w) => {
      const reuse = w === 0 && prepared;
      const { browser, page, errors: errs } = reuse ? prepared : await openPage({ log });
      try {
        let st;
        if (reuse) {
          st = prepared.stats;
          await page.evaluate((c) => { window.__ctx.data.captions = c; }, data.captions || []);
        } else st = await setupScene(page, data);
        if (w === 0) { stats = st; log.log?.(`[render] scene ready in ${st.setupMs} ms: ${JSON.stringify(st)}`); }
        for (let f = w * chunk; f < Math.min(frames, (w + 1) * chunk) && !failed; f++) {
          fs.writeFileSync(path.join(tmp, frameName(f)), await captureFrame(page, f, 'jpeg'));
          if (++done % 60 === 0) log.log?.(`[render] ${done}/${frames} frames (${((Date.now() - t0) / 1000).toFixed(0)} s, ${n} workers)`);
        }
      } catch (e) {
        failed = true;
        throw e;
      } finally {
        errors.push(...errs);
        await browser.close();
      }
    }));
    const bad = results.find((r) => r.status === 'rejected');
    if (bad) throw bad.reason;
    // the soundtrack can depend on what the scene showed (cues from setup)
    if (!audioFile && audio) audioFile = await audio(stats);
    const args = ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, 'f%05d.jpg')];
    if (audioFile) args.push('-i', audioFile);
    else args.push('-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000');
    args.push(
      '-map', '0:v:0', '-map', '1:a:0',
      ...videoArgs(),
      ...AUDIO_ARGS,
      '-t', String(frames / FPS), '-movflags', '+faststart', outFile,
    );
    await ffmpeg(args);
    return { stats, errors, seconds: (Date.now() - t0) / 1000 };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

export function defaultWorkers() {
  // Software GL (SwiftShader) already uses every core, so extra browsers do not help on CPU-only
  // machines (measured: 2 workers ~ same throughput as 1 on 4 cores). Raise it on GPU machines.
  if (process.env.RENDER_WORKERS) return Number(process.env.RENDER_WORKERS);
  return Math.max(1, Math.floor(os.cpus().length / 8));
}
