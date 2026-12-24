"""Synthesize each scene's voiceover with Kokoro-82M (Apache-2.0) via kokoro-onnx.

Reads .build/scripts.json ({id: {script, voice}}), writes .build/<id>.voice.wav
and .build/<id>.cues.json with per-sentence start/end seconds (relative to the
start of the voice track). Model files are looked up in $KOKORO_DIR.
"""

import json
import os
import re
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

BUILD = os.path.join(os.path.dirname(__file__), ".build")
MODEL_DIR = os.environ.get("KOKORO_DIR", os.path.expanduser("~/models"))
GAP = 0.42
SPEED = 0.9
PRONOUNCE = {"HeyKiki": "Hey Kee-kee", "Kiki": "Kee-kee"}


def trim(samples, sr, threshold=0.012):
    loud = np.where(np.abs(samples) > threshold)[0]
    if len(loud) == 0:
        return samples
    start = max(0, loud[0] - int(0.02 * sr))
    end = min(len(samples), loud[-1] + int(0.06 * sr))
    return samples[start:end]


def main():
    kokoro = Kokoro(
        os.path.join(MODEL_DIR, "kokoro-v1.0.onnx"),
        os.path.join(MODEL_DIR, "voices-v1.0.bin"),
    )
    scripts = json.load(open(os.path.join(BUILD, "scripts.json")))
    only = set(sys.argv[1:])
    for scene_id, spec in scripts.items():
        if only and scene_id not in only:
            continue
        sentences = re.findall(r"[^.!?]+[.!?]", spec["script"])
        pieces, cues, cursor, sr = [], [], 0.0, 24000
        for sentence in sentences:
            text = sentence.strip()
            spoken = text
            for word, sound in PRONOUNCE.items():
                spoken = spoken.replace(word, sound)
            samples, sr = kokoro.create(spoken, voice=spec["voice"], speed=SPEED, lang="en-us")
            samples = trim(samples, sr)
            duration = len(samples) / sr
            cues.append({"text": text, "start": round(cursor, 3), "end": round(cursor + duration, 3)})
            pieces.append(samples)
            pieces.append(np.zeros(int(GAP * sr), dtype=samples.dtype))
            cursor += duration + GAP
        audio = np.concatenate(pieces[:-1])
        sf.write(os.path.join(BUILD, f"{scene_id}.voice.wav"), audio, sr)
        json.dump(
            {"duration": round(len(audio) / sr, 3), "cues": cues},
            open(os.path.join(BUILD, f"{scene_id}.cues.json"), "w"),
            indent=2,
        )
        print(scene_id, round(len(audio) / sr, 2), "s,", len(cues), "cues")


if __name__ == "__main__":
    main()
