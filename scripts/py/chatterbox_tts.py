"""Chatterbox TTS (Resemble AI, MIT) with a reference voice: one WAV per input line, at the model's own pace.
Usage: python chatterbox_tts.py REF_AUDIO EXAGGERATION CFG_WEIGHT SEED OUT_DIR < lines.txt
Writes OUT_DIR/raw_<i>.wav (mono 16-bit, the model's rate) and prints one duration per line.
A line "REF<tab>EXAGGERATION<tab>SEED<tab>text" is spoken by another voice (a second speaker: the messenger of the King's Short), the same take
on every day.
The speed is set afterwards (ffmpeg atempo, src/audio/tts/index.js), so a faster retry needs no new generation.
Owner 2026-11-25: sample 16 of the voice comparison, am_adam's timbre (Kokoro) read as a storyteller (0.7 / 0.35)."""
import sys, wave, re
import numpy as np
import torch
from chatterbox.tts import ChatterboxTTS

ref, exaggeration, cfg, seed, out = sys.argv[1:6]
m = ChatterboxTTS.from_pretrained(device="cpu")
m.prepare_conditionals(ref, exaggeration=float(exaggeration))
narrator, voices = m.conds, {}

def voice(ref, exag):
    if (ref, exag) not in voices:
        m.prepare_conditionals(ref, exaggeration=float(exag))
        voices[ref, exag] = m.conds
    return voices[ref, exag]

def say(line, s, exag):
    torch.manual_seed(s)
    wav = m.generate(line, exaggeration=float(exag), cfg_weight=float(cfg))
    return wav.squeeze(0).numpy()

for i, line in enumerate(sys.stdin.read().splitlines()):
    *other, line = line.split("\t")
    m.conds = voice(*other[:2]) if other else narrator
    exag = other[1] if other else exaggeration
    first = int(other[2]) if other else int(seed) + 7919 * i
    # a digit is said as a word or two ("3,400": three thousand four hundred)
    letters = len(re.findall(r"\w", line)) + 3 * len(re.findall(r"\d", line))
    # a sampled voice can ramble or trail off on a short line: draw again (another seed) when it runs past what the
    # line should take, and keep the shortest take. Good takes run 0.75-0.97 of `expect`; owner 2026-12-02: "The
    # astronomer reads the stars." came out garbled at 1.6 times (4.1 s for 2.55), under the old limit (2.2x + 1 s)
    expect = 0.075 * letters + 0.6
    best = None
    for k in range(4):
        samples = say(line, first + 104729 * k, exag)
        if best is None or len(samples) < len(best):
            best = samples
        if len(best) / m.sr <= 1.35 * expect + 0.3:
            break
    pcm = (np.clip(best, -1, 1) * 32767).astype("<i2")
    with wave.open(f"{out}/raw_{i}.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(m.sr); w.writeframes(pcm.tobytes())
    print(f"{len(best) / m.sr:.3f}", flush=True)
