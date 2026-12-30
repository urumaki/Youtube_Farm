"""Makes the narrator's voice file (assets/audio/voice/narrator.safetensors) from a recording. Needed only to change the voice.
Usage: python pocket_export.py RECORDING.wav VOICE.safetensors
Needs the weights that can clone, which the owner of a Hugging Face account gets by accepting the terms of kyutai/pocket-tts
(`hf auth login`, or languages/english/model.safetensors downloaded by hand and named in POCKET_WEIGHTS)."""
import os, sys, tempfile
from pathlib import Path
import yaml
import pocket_tts
from pocket_tts import TTSModel, export_model_state

recording, voice = sys.argv[1:3]
config = None
if os.environ.get("POCKET_WEIGHTS"):
    c = yaml.safe_load((Path(pocket_tts.__file__).parent / "config" / "english.yaml").read_text(encoding="utf-8"))
    c["weights_path"] = os.environ["POCKET_WEIGHTS"]
    config = Path(tempfile.mkdtemp()) / "english.yaml"
    config.write_text(yaml.safe_dump(c, allow_unicode=True), encoding="utf-8")
m = TTSModel.load_model(config=config) if config else TTSModel.load_model()
if not m.has_voice_cloning:
    sys.exit("these weights cannot clone a voice: see the top of this file")
export_model_state(m.get_state_for_audio_prompt(recording), voice)
print("saved", voice)
