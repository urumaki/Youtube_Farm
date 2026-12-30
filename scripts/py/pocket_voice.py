"""Pocket TTS (Kyutai: code MIT, weights CC BY 4.0) with a voice saved beforehand: one WAV per input line, at the model's own pace.
Usage: python pocket_voice.py VOICE.safetensors TEMPERATURE SEED OUT_DIR < lines.txt
Writes OUT_DIR/raw_<i>.wav (mono 16-bit, the model's rate) and prints one duration per line.
The speed is set afterwards (ffmpeg atempo, src/audio/tts/index.js), so a faster retry needs no new generation.
VOICE is the narrator's voice as the model remembers it (`export_model_state`): made once from a recording with the weights that can
clone (scripts/py/pocket_export.py), it is read by the public weights, which need no account.
(This file is not called pocket_tts.py: Python would import it in place of the package.)"""
import sys, wave, re
import torch
from pocket_tts import TTSModel

voice, temp, seed, out = sys.argv[1:5]
m = TTSModel.load_model(temp=float(temp))
narrator = m.get_state_for_audio_prompt(voice)

for i, line in enumerate(sys.stdin.buffer.read().decode("utf-8").splitlines()):
    # a digit is said as a word or two ("3,400": three thousand four hundred)
    letters = len(re.findall(r"\w", line)) + 3 * len(re.findall(r"\d", line))
    # a sampled voice can ramble on a short line: draw again (another seed) when it runs past what the line should take, and
    # keep the shortest take (as with the voice before, owner 2026-12-02)
    expect = 0.075 * letters + 0.6
    best = None
    for k in range(4):
        torch.manual_seed(int(seed) + 7919 * i + 104729 * k)
        samples = m.generate_audio(narrator, line)
        if best is None or len(samples) < len(best):
            best = samples
        if len(best) / m.sample_rate <= 1.35 * expect + 0.6:
            break
    pcm = (best.clamp(-1, 1) * 32767).short().numpy().astype("<i2")
    with wave.open(f"{out}/raw_{i}.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(m.sample_rate); w.writeframes(pcm.tobytes())
    print(f"{len(best) / m.sample_rate:.3f}", flush=True)
