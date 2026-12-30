// Installs the narrator's voice (owner 2026-12-30, in place of Chatterbox): Pocket TTS (Kyutai) in its own Python venv,
// tools/pocket-venv (git-ignored, apart from Kokoro's packages), CPU torch, and downloads the model (~220 MB, into HF_HOME or
// ~/.cache/huggingface). Needs Python 3.10-3.13: POCKET_BASE_PYTHON, else PYTHON, else python3.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pocketConfig } from '../src/audio/tts/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VENV = path.join(ROOT, 'tools', 'pocket-venv'), PINS = path.join(ROOT, 'scripts', 'py', 'pocket_requirements.txt');
const base = process.env.POCKET_BASE_PYTHON || process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const cfg = pocketConfig({}), run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit' });

if (!fs.existsSync(cfg.python)) {
  console.log('creating', VENV, 'with', base);
  run(base, ['-m', 'venv', VENV]);
}
// installed again only when a version changes
const stamp = path.join(VENV, `.installed-${createHash('sha256').update(fs.readFileSync(PINS, 'utf8').replace(/\r/g, '')).digest('hex').slice(0, 12)}`);
if (!fs.existsSync(stamp)) {
  run(cfg.python, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', '-r', PINS]);
  fs.writeFileSync(stamp, '');
}
// downloads the model once (later runs read the cache) and reads the voice with it
run(cfg.python, ['-c', 'import sys; from pocket_tts import TTSModel; TTSModel.load_model().get_state_for_audio_prompt(sys.argv[1]); print("Pocket TTS ready")', cfg.voice]);
