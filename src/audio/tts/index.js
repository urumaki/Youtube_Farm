// Text-to-speech behind one interface. Providers: 'kokoro' (default: free, local, Apache-2.0 model widely used
// for narration), 'piper' (free, local, lighter), 'elevenlabs' (cloud), 'none' (silent).
// synthesize() never throws: it falls back kokoro -> piper -> none so the daily video is always produced.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readWav, writeWav, speechBounds } from '../wav.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const exe = process.platform === 'win32' ? '.exe' : '';
export const GAP = 0.28; // seconds between sentences

export function piperConfig(env = process.env) {
  const dir = path.join(ROOT, 'tools', 'piper');
  return {
    bin: env.PIPER_BIN || path.join(dir, 'piper', 'piper' + exe),
    model: env.PIPER_VOICE_EN || path.join(dir, 'voices', 'en-us-libritts-high.onnx'),
    speaker: env.PIPER_SPEAKER_EN ?? '20',
  };
}

/** Spread a sentence's words over its audible span, weighted by length. */
function timeWords(text, start, end) {
  const ws = text.split(/\s+/).filter(Boolean);
  const weight = ws.map((w) => w.replace(/[^\p{L}\p{N}]/gu, '').length + 1.5);
  const total = weight.reduce((a, b) => a + b, 0);
  let t = start;
  return ws.map((w, i) => {
    const d = ((end - start) * weight[i]) / total;
    const o = { w, s: t, e: t + d };
    t += d;
    return o;
  });
}

export function kokoroConfig(env = process.env) {
  const dir = path.join(ROOT, 'tools', 'kokoro');
  return {
    python: env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),
    model: env.KOKORO_MODEL || path.join(dir, 'kokoro-v1.0.onnx'),
    voices: env.KOKORO_VOICES || path.join(dir, 'voices-v1.0.bin'),
    voice: env.KOKORO_VOICE_EN || 'am_adam',
    lang: (env.KOKORO_VOICE_EN || 'am_adam').startsWith('b') ? 'en-gb' : 'en-us',
    speed: Number(env.KOKORO_SPEED || 1.05),
  };
}

/**
 * The text as Kokoro should say it (its phonemizer gets some words wrong); the subtitles keep the real spelling.
 * Owner 2026-11-24: "Long live the new Knight!" was read "laiv" (as in a live show): spelt "liv" it is /lɪv/.
 */
export const sayForKokoro = (text) => text.replace(/\b(long)([\s-]+)live\b/gi, '$1$2liv');

function kokoro(sentences, { outDir, speed, limit, timing }) {
  const cfg = kokoroConfig();
  if (!fs.existsSync(cfg.model) || !fs.existsSync(cfg.voices)) throw new Error(`kokoro model not found in ${path.dirname(cfg.model)} (run npm run setup:tts)`);
  const script = path.join(ROOT, 'scripts', 'py', 'kokoro_tts.py');
  const r = spawnSync(cfg.python, [script, cfg.model, cfg.voices, cfg.voice, cfg.lang, String(speed ?? cfg.speed), path.resolve(outDir)], {
    input: sentences.map((s) => sayForKokoro(s.text.replace(/\s+/g, ' '))).join('\n'), encoding: 'utf8', maxBuffer: 1 << 24,
  });
  if (r.status !== 0) throw new Error(`kokoro failed: ${(r.stderr || r.error?.message || '').slice(-400)}`);
  return assemble(sentences, sentences.map((_, i) => readWav(path.resolve(outDir, `tts_${i}.wav`))), outDir, 'kokoro', limit, timing);
}

/**
 * Owner 2026-12-30: the narrator is Pocket TTS (Kyutai), about fifteen times faster on a processor than Chatterbox, which its authors
 * left in August 2026. It speaks with the voice the channel has had since 2026-11-26: `voice` was made from the same recording
 * (narrator_ref.wav, Kokoro's am_adam; scripts/py/pocket_export.py), number 4 of the comparison. The model's own pace is the pace
 * of the voice before (17.0 s against 17.2 s for the same lines). Kokoro stays as the fallback, and the voice of the days before.
 */
export const VOICE_FROM = '2026-11-26';
export function pocketConfig(env = process.env) {
  const venv = path.join(ROOT, 'tools', 'pocket-venv');
  return {
    python: env.POCKET_PYTHON || path.join(venv, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python'),
    voice: env.POCKET_VOICE || path.join(ROOT, 'assets', 'audio', 'voice', 'narrator.safetensors'),
    temp: Number(env.POCKET_TEMP || 0.3),
    tempo: Number(env.POCKET_TEMPO || 1),
  };
}

/** Who else speaks: voices of Kokoro's. (The messenger of the King's Short shouted with a voice of Chatterbox's own, 2026-12-28; that Short is out.) */
const VOICES = { messenger: { kokoro: 'am_fenrir' },
  // the people who ask in the Q&A (owner 2026-12-29): voices of Kokoro's, one for each, so that nobody takes them for the one who answers
  george: { kokoro: 'bm_george' }, lewis: { kokoro: 'bm_lewis' }, michael: { kokoro: 'am_michael' }, fenrir: { kokoro: 'am_fenrir' }, puck: { kokoro: 'am_puck' },
  heart: { kokoro: 'af_heart' }, bella: { kokoro: 'af_bella' }, emma: { kokoro: 'bf_emma' } };

/** Generate each sentence once (raw_<i>.wav, the model's pace); the tempo is applied by ffmpeg, so a retry is cheap. */
function pocketRaw(all, { outDir, seed }) {
  const mine = all.map((s, i) => i).filter((i) => !VOICES[all[i].voice]?.kokoro), sentences = mine.map((i) => all[i]), own = mine.length === all.length ? outDir : path.join(outDir, 'own'); // (the askers' lines are Kokoro's)
  fs.mkdirSync(own, { recursive: true });
  const cfg = pocketConfig();
  // the same words with the same seed and settings are the same takes: a video made again does not wait ten minutes for them (2026-12-29)
  const stamp = path.join(outDir, 'takes.json'), made = takesKey(all, cfg, seed);
  if (fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === made && all.every((_, i) => fs.existsSync(path.join(outDir, `raw_${i}.wav`)))) return;
  fs.rmSync(stamp, { force: true });
  if (!fs.existsSync(cfg.python)) throw new Error(`Pocket TTS not found at ${cfg.python} (run npm run setup:pocket)`);
  const script = path.join(ROOT, 'scripts', 'py', 'pocket_voice.py');
  const r = spawnSync(cfg.python, [script, cfg.voice, String(cfg.temp), String(seed), path.resolve(own)], {
    input: sentences.map((s) => s.text.replace(/\s+/g, ' ')).join('\n'), encoding: 'utf8', maxBuffer: 1 << 24, timeout: 40 * 60 * 1000,
  });
  if (r.status !== 0) throw new Error(`Pocket TTS failed: ${(r.stderr || r.error?.message || '').slice(-400)}`);
  if (own !== outDir) mine.forEach((i, k) => fs.copyFileSync(path.join(own, `raw_${k}.wav`), path.join(outDir, `raw_${i}.wav`)));
  kokoroRaw(all, outDir);
  fs.writeFileSync(stamp, made);
}

/** What the takes depend on. */
export const takesKey = (all, cfg, seed) => JSON.stringify([all.map((s) => [s.text, VOICES[s.voice] || null]), 'pocket', cfg.voice, cfg.temp, seed]);

/** The lines of the speakers with a voice of Kokoro's, in place of the takes just made (one run of the model for each voice). */
function kokoroRaw(sentences, outDir) {
  const cfg = kokoroConfig(), dir = path.join(outDir, 'askers');
  for (const voice of new Set(sentences.map((s) => VOICES[s.voice]?.kokoro).filter(Boolean))) {
    const at = sentences.map((s, i) => (VOICES[s.voice]?.kokoro === voice ? i : -1)).filter((i) => i >= 0);
    fs.mkdirSync(dir, { recursive: true });
    const r = spawnSync(cfg.python, [path.join(ROOT, 'scripts', 'py', 'kokoro_tts.py'), cfg.model, cfg.voices, voice, voice[0] === 'b' ? 'en-gb' : 'en-us', '1.08', path.resolve(dir)], {
      input: at.map((i) => sayForKokoro(sentences[i].text.replace(/\s+/g, ' '))).join('\n'), encoding: 'utf8', maxBuffer: 1 << 24 });
    if (r.status !== 0) throw new Error(`kokoro (${voice}) failed: ${(r.stderr || r.error?.message || '').slice(-400)}`);
    at.forEach((i, k) => fs.copyFileSync(path.join(dir, `tts_${k}.wav`), path.join(outDir, `raw_${i}.wav`)));
  }
}

/** The takes of these lines (raw_<i>.wav), each at its tempo (tts_<i>.wav). */
function atTempo(lines, outDir) {
  return lines.map(({ s, i, tempo }) => {
    const out = path.resolve(outDir, `tts_${i}.wav`);
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.resolve(outDir, `raw_${i}.wav`), '-af', `atempo=${tempo.toFixed(4)}${VOICES[s.voice]?.kokoro ? ',volume=3dB,alimiter=limit=0.9:level=0' : ''}`, '-c:a', 'pcm_s16le', out]);
    if (r.status !== 0) throw new Error(`ffmpeg atempo failed: ${String(r.stderr).slice(-200)}`);
    return readWav(out);
  });
}

function pocketAt(sentences, { outDir, tempo, limit, log, timing }) {
  // a longer Short (owner 2026-12-29): every line at the narrator's usual pace, none left out here, the shots follow the voice
  if (timing) {
    const lines = sentences.map((s, i) => ({ s, i, tempo: s.voice ? 1 : tempo })); // (a second speaker: as the owner heard it)
    return { ...assemble(sentences, atTempo(lines, outDir), outDir, 'pocket', limit, timing), tempo };
  }
  // how long each line is at the model's own pace, as `assemble` will cut it
  let lines = sentences.map((s, i) => { const b = speechBounds(readWav(path.resolve(outDir, `raw_${i}.wav`))); return { s, i, raw: b.end - b.start + 0.09 }; });
  for (;;) {
    const at = lines.map((l) => l.s.at), pauses = lines.map((l) => l.s.pause), p = paces(lines.map((l) => l.raw), at, limit, pauses, tempo);
    lines.forEach((l, k) => { l.tempo = l.s.voice ? 1 : p[k]; }); // (a second speaker: as the owner heard it)
    const drop = lineToDrop(lines.map((l) => l.s), schedule(lines.map((l) => l.raw / l.tempo), at, limit, pauses));
    if (drop < 0) break;
    log?.log?.(`[tts] no time for "${lines[drop].s.text}"`);
    lines = lines.filter((_, k) => k !== drop);
  }
  sentences = lines.map((l) => l.s);
  const parts = atTempo(lines, outDir);
  return { ...assemble(sentences, parts, outDir, 'pocket', limit), tempo: Math.max(...lines.map((l) => l.tempo)) };
}

/**
 * When each sentence starts: right after the previous one, or later at its anchor (`at`, seconds on the
 * narration track) so it lines up with its shot; never so late that the rest no longer fits in `limit`.
 */
export function schedule(lengths, anchors = [], limit = Infinity, pauses = []) {
  const n = lengths.length, starts = [];
  const rest = new Array(n + 1).fill(0); // speech still to come from sentence i on, with pauses
  for (let i = n - 1; i >= 0; i--) rest[i] = rest[i + 1] + lengths[i] + GAP;
  let t = 0;
  for (let i = 0; i < n; i++) {
    const at = anchors[i];
    t += pauses[i] || 0; // a longer silence before this one (the shots of src/howto.js)
    if (at !== null && at !== undefined) t = Math.max(t, Math.min(at, limit - rest[i] + GAP));
    starts.push(t);
    t += lengths[i] + GAP;
  }
  return starts;
}

/** The shots the lines wait for: of two lines over the same shot only the first does, the second follows it (day 76: it counted as late). */
const firstOf = (anchors) => anchors.map((at, i) => (i && at === anchors[i - 1] ? null : at));

/**
 * How late the voice is (seconds): the most a sentence that waits for its shot starts after it (owner 2026-12-14, a critic's
 * look at the last 10 videos: the voice ran 1-3 s behind the shots on 12-04, 12-07, 12-10, 12-11, when the real voice took
 * longer than the estimated lengths and every line after it slid).
 */
export function lateness(starts, anchors = []) {
  anchors = firstOf(anchors);
  return starts.reduce((m, t, i) => (anchors[i] === null || anchors[i] === undefined ? m : Math.max(m, t - anchors[i])), 0);
}
// a line that starts more than this after its shot makes the voice a little faster (at most x1.3, as for a script too long)
export const LATE = 0.6;
/** The next tempo when the voice runs long or late, or null when it does not (Kokoro, the fallback). */
export function fasterTempo(out, tempo, maxDuration, max = 1.3) {
  const k = Math.max(out.speech > maxDuration ? (out.speech / maxDuration) * 1.03 : 1, out.late > LATE ? 1 + (out.late - LATE / 2) / out.speech : 1);
  return k > 1 && tempo < max ? Math.min(max, tempo * k) : null;
}

/**
 * Owner 2026-12-28 (day 73: "the voice goes too fast, and in some scenes there is none"): one long line late on its shots made the whole
 * video x1.3 fast. Now every stretch between two lines that wait for their shots has a pace of its own, never past MAX_TEMPO; only a
 * stretch too long for its time goes faster. lengths: the lines at the model's own pace. Returns a tempo for each line.
 * (1.08 of Pocket TTS's pace is heard as fast as the 1.17 of Chatterbox's, whose own pace was slower and usually sped up x1.085.)
 */
export const MAX_TEMPO = 1.08;
export function paces(lengths, anchors = [], limit = Infinity, pauses = [], base = 1, max = MAX_TEMPO) {
  anchors = firstOf(anchors);
  const n = lengths.length, out = new Array(n).fill(base), waits = (i) => anchors[i] !== null && anchors[i] !== undefined;
  for (let i = 0, t = 0; i < n;) {
    let j = i + 1;
    while (j < n && !waits(j)) j++;
    let said = 0, still = 0;
    for (let k = i; k < j; k++) { said += lengths[k]; still += GAP + (pauses[k] || 0); }
    const from = waits(i) ? Math.max(t, anchors[i]) : t, room = (j < n ? anchors[j] + LATE / 2 : limit + GAP) - from - still;
    const tempo = Math.min(max, Math.max(base, room > 0 ? said / room : max));
    out.fill(tempo, i, j);
    t = from + said / tempo + still;
    i = j;
  }
  return out;
}
/**
 * The line to leave out when even the fastest pace leaves another more than TOO_LATE after its shot (its place, or -1): the least
 * important (`spare`, from the script) of those that make it late: said since the last line that began on time.
 */
export const TOO_LATE = 1;
export function lineToDrop(sentences, starts) {
  const behind = firstOf(sentences.map((s) => s.at)).map((at, i) => (at === null || at === undefined ? null : starts[i] - at));
  const late = behind.findIndex((b) => b > TOO_LATE), from = behind.findLastIndex((b, i) => i < late && b !== null && b <= 0.01);
  const free = sentences.map((s, i) => i).filter((i) => i >= from && i < late && sentences[i].spare !== undefined);
  return late < 0 || !free.length ? -1 : free.reduce((a, b) => (sentences[b].spare <= sentences[a].spare ? b : a));
}

/**
 * Where the lines go and which words are heard. With `timing` (the longer Short) the measured lengths are given to it first and
 * it answers with each line's start (null: left out, its words too); without it, `schedule` places them within `limit`.
 */
function place(sentences, lengths, limit, timing) {
  if (!timing) return schedule(lengths, sentences.map((s) => s.at), limit, sentences.map((s) => s.pause));
  return timing(lengths).at;
}
const endOf = (starts, lengths) => starts.reduce((m, t, i) => (t === null ? m : Math.max(m, t + lengths[i])), 0) + GAP;

/** Trim each sentence to its audible span, place it at its scheduled start, time the words. */
function assemble(sentences, parts, outDir, provider, limit, timing) {
  const rate = parts[0].rate;
  const segs = parts.map((p) => {
    const b = speechBounds(p);
    const a = Math.max(0, Math.floor((b.start - 0.03) * rate)), z = Math.min(p.samples.length, Math.ceil((b.end + 0.06) * rate));
    return p.samples.subarray(a, z);
  });
  const lengths = segs.map((g) => g.length / rate);
  const starts = place(sentences, lengths, limit, timing), end = endOf(starts, lengths);
  const words = [];
  const all = new Float32Array(Math.round(end * rate) + 1);
  segs.forEach((g, i) => {
    if (starts[i] === null) return;
    all.set(g, Math.min(all.length - g.length, Math.round(starts[i] * rate)));
    words.push(...timeWords(sentences[i].text, starts[i] + 0.03, starts[i] + lengths[i] - 0.06));
  });
  const file = path.join(outDir, 'narration.wav');
  writeWav(file, [all], rate);
  // speech: the length without the waits for the shots (what a faster voice can shorten)
  const speech = lengths.reduce((a, b) => a + b + GAP, 0);
  if (timing) return { file, duration: all.length / rate, speech, late: 0, words, provider, lengths };
  return { file, duration: all.length / rate, speech, late: lateness(starts, sentences.map((s) => s.at)), words, provider };
}

function piper(sentences, { outDir, lengthScale = 1, limit, timing }) {
  const cfg = piperConfig();
  if (!fs.existsSync(cfg.bin)) throw new Error(`piper binary not found at ${cfg.bin} (run npm run setup:piper)`);
  if (!fs.existsSync(cfg.model)) throw new Error(`piper voice not found at ${cfg.model}`);
  const parts = [];
  sentences.forEach((s, i) => {
    const out = path.resolve(outDir, `tts_${i}.wav`);
    const args = ['--model', path.resolve(cfg.model), '--output_file', out, '--length_scale', String(lengthScale), '--sentence_silence', '0'];
    if (cfg.speaker !== undefined && cfg.speaker !== '') args.push('--speaker', String(cfg.speaker));
    const r = spawnSync(cfg.bin, args, { input: s.text, encoding: 'utf8', cwd: path.dirname(cfg.bin) });
    if (r.status !== 0 || !fs.existsSync(out)) throw new Error(`piper failed: ${r.stderr?.slice(-400)}`);
    parts.push(readWav(out));
  });
  return assemble(sentences, parts, outDir, 'piper', limit, timing);
}

async function elevenlabs(sentences, { outDir, env = process.env }) {
  const key = env.ELEVENLABS_API_KEY;
  if (!key) throw new Error('ELEVENLABS_API_KEY not set');
  const voice = env.ELEVENLABS_VOICE_ID || 'JBFqnCBsd6RMkjVDRZzb';
  const text = sentences.map((s) => s.text).join(' ');
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ text, model_id: env.ELEVENLABS_MODEL || 'eleven_multilingual_v2', language_code: 'en' }),
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new Error(`ElevenLabs HTTP ${res.status}`);
  const body = await res.json();
  const mp3 = path.join(outDir, 'narration.mp3');
  fs.writeFileSync(mp3, Buffer.from(body.audio_base64, 'base64'));
  const file = path.join(outDir, 'narration.wav');
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp3, '-ac', '1', '-ar', '44100', '-c:a', 'pcm_s16le', file]);
  if (r.status !== 0) throw new Error('ffmpeg could not decode ElevenLabs audio');
  const al = body.alignment || body.normalized_alignment;
  const words = [];
  let cur = null;
  al.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { if (cur) words.push(cur); cur = null; return; }
    if (!cur) cur = { w: '', s: al.character_start_times_seconds[i], e: 0 };
    cur.w += ch;
    cur.e = al.character_end_times_seconds[i];
  });
  if (cur) words.push(cur);
  return { file, duration: readWav(file).duration, words, provider: 'elevenlabs' };
}

function silent(sentences, { outDir, limit, timing, estimate }) {
  // (the longer Short with no voice: its shots are timed with the narrator's own estimate, `estimate`)
  const lengths = sentences.map((s) => (timing && estimate ? estimate(s.text) : s.text.split(/\s+/).filter(Boolean).length / 2.7));
  const starts = place(sentences, lengths, limit, timing);
  const words = sentences.flatMap((s, i) => (starts[i] === null ? [] : timeWords(s.text, starts[i], starts[i] + lengths[i])));
  const t = endOf(starts, lengths);
  const rate = 22050, file = path.join(outDir, 'narration.wav');
  writeWav(file, [new Float32Array(Math.round(t * rate))], rate);
  return { file, duration: t, speech: lengths.reduce((a, b) => a + b + GAP, 0), words, provider: 'none', ...(timing ? { lengths } : {}) };
}

/**
 * The voices to try, in order. 'kokoro' (the default, TTS_PROVIDER in .env and the daily workflow) means the day's voice:
 * Pocket TTS from VOICE_FROM, then Kokoro; 'pocket' forces it on any day.
 */
export function voiceChain(provider, date) {
  const p = provider === 'kokoro' && date && date >= VOICE_FROM ? 'pocket' : provider;
  return { elevenlabs: ['elevenlabs', 'kokoro', 'piper', 'none'], pocket: ['pocket', 'kokoro', 'piper', 'none'], kokoro: ['kokoro', 'piper', 'none'], piper: ['piper', 'none'], none: ['none'] }[p] || ['kokoro', 'piper', 'none'];
}

/**
 * Synthesize the script. maxDuration: if the voice runs long, retry faster before giving up.
 * A sentence with `at` (seconds on the narration track) waits until then, to line up with its shot.
 * `timing(lengths) -> { at }` (the longer Short, timing.js): every line at its usual pace, no limit, and the result has `lengths`.
 */
export async function synthesize(sentences, { outDir, provider = process.env.TTS_PROVIDER || 'kokoro', maxDuration = 28.95, log = console, date = null, seed = 1, timing = null, estimate = null } = {}) {
  fs.mkdirSync(outDir, { recursive: true });
  const chain = voiceChain(provider, date);
  for (const p of chain) {
    try {
      // (ElevenLabs makes one file for all the lines: it cannot place them one by one, the next voice does)
      if (p === 'elevenlabs' && timing) throw new Error('no line by line timing');
      if (p === 'elevenlabs') return await elevenlabs(sentences, { outDir });
      const limit = timing ? Infinity : maxDuration;
      if (p === 'pocket') {
        pocketRaw(sentences, { outDir, seed });
        const out = pocketAt(sentences, { outDir, tempo: pocketConfig().tempo, limit, log, timing });
        log.log?.(`[tts] fastest line x${out.tempo.toFixed(3)}${out.late > LATE ? `; the voice is ${out.late.toFixed(1)} s late on a shot` : ''}`);
        return out;
      }
      if (p === 'kokoro') {
        if (timing) return kokoro(sentences, { outDir, speed: kokoroConfig().speed, limit, timing });
        let speed = kokoroConfig().speed;
        let out = kokoro(sentences, { outDir, speed, limit });
        for (let k = 0, next; k < 3 && (next = fasterTempo(out, speed, maxDuration, 1.2)); k++) {
          speed = next;
          out = kokoro(sentences, { outDir, speed, limit });
        }
        return out;
      }
      if (p === 'piper') {
        let out = piper(sentences, { outDir, limit, timing });
        if (timing) return out;
        if (out.speech > maxDuration) out = piper(sentences, { outDir, limit, lengthScale: Math.max(0.82, maxDuration / out.speech) });
        return out;
      }
      return silent(sentences, { outDir, limit, timing, estimate });
    } catch (e) {
      log.error?.(`[tts] ${p} failed: ${e.message}`);
    }
  }
  return silent(sentences, { outDir, limit: maxDuration, timing, estimate });
}

/**
 * Owner 2026-12-22: the voice says "comment exclamation mark join", the caption shows what to type, "!join" (2026-12-20 showed
 * "Comment exclamation mark"): the three words are one, for as long as they are heard.
 */
function asWritten(words) {
  const out = [];
  for (let i = 0; i < words.length; i++) {
    if (/^exclamation$/i.test(words[i].w) && /^mark$/i.test(words[i + 1]?.w) && words[i + 2]) {
      out.push({ w: `!${words[i + 2].w}`, s: words[i].s, e: words[i + 2].e });
      i += 2;
    } else out.push(words[i]);
  }
  return out;
}

/** Group timed words into short caption phrases (<= 4 words, <= 24 chars, never across a sentence end). */
export function captionPhrases(words, offset = 0) {
  const out = [];
  let cur = [];
  const flush = () => { if (cur.length) out.push({ text: cur.map((w) => w.w).join(' '), start: cur[0].s, end: cur.at(-1).e, words: cur }); cur = []; };
  asWritten(words).forEach((w, i) => {
    const ww = { w: w.w, s: w.s + offset, e: w.e + offset };
    const len = cur.reduce((n, x) => n + x.w.length + 1, 0) + ww.w.length;
    const shortTail = /[.!?]$/.test(ww.w) && ww.w.length <= 4 && cur.length < 5; // don't strand "2." on its own
    if ((cur.length >= 4 || len > 24) && !shortTail) flush();
    cur.push(ww);
    if (/[.!?]$/.test(ww.w)) flush();
    void i;
  });
  flush();
  // keep each phrase on screen until the next one starts
  for (let i = 0; i < out.length - 1; i++) out[i].end = Math.max(out[i].end, Math.min(out[i + 1].start, out[i].end + 0.5));
  return out;
}
