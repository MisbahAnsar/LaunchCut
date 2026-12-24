"""Word-level timings for each scene's voiceover, used to sync kinetic type.

Runs faster-whisper with word timestamps over .build/<id>.voice.wav and maps the
recognized words back onto the script words (the script text stays the source of
truth). Writes .build/<id>.words.json as [{"text", "start", "end"}] in seconds
relative to the start of the voice track.
"""

import json
import os
import re
import sys

import soundfile as sf
from faster_whisper import WhisperModel

BUILD = os.path.join(os.path.dirname(__file__), ".build")


def norm(word):
    return re.sub(r"[^a-z0-9]", "", word.lower())


def main():
    model = WhisperModel("base.en", compute_type="int8")
    scripts = json.load(open(os.path.join(BUILD, "scripts.json")))
    only = set(sys.argv[1:])
    for scene_id in scripts:
        if only and scene_id not in only:
            continue
        cues = json.load(open(os.path.join(BUILD, f"{scene_id}.cues.json")))["cues"]
        audio, sr = sf.read(os.path.join(BUILD, f"{scene_id}.voice.wav"), dtype="float32")
        if sr != 16000:
            import numpy as np

            idx = np.arange(0, len(audio), sr / 16000)
            audio = np.interp(idx, np.arange(len(audio)), audio).astype("float32")
        segments, _ = model.transcribe(audio, word_timestamps=True, language="en")
        heard = [w for s in segments for w in s.words]
        out = []
        for cue in cues:
            words = cue["text"].split()
            inside = [w for w in heard if w.end > cue["start"] - 0.05 and w.start < cue["end"] + 0.05]
            span = cue["end"] - cue["start"]
            total = sum(len(w) for w in words) or 1
            cursor = cue["start"]
            for i, word in enumerate(words):
                guess_start = cursor
                guess_end = cursor + span * len(word) / total
                cursor = guess_end
                match = next((h for h in inside if norm(h.word) == norm(word) or norm(word).startswith(norm(h.word)) and norm(h.word)), None)
                if match is not None:
                    inside = inside[inside.index(match) + 1 :]
                    out.append({"text": word, "start": round(max(cue["start"], match.start), 3), "end": round(min(cue["end"], match.end), 3)})
                else:
                    out.append({"text": word, "start": round(guess_start, 3), "end": round(guess_end, 3)})
        json.dump(out, open(os.path.join(BUILD, f"{scene_id}.words.json"), "w"), indent=1)
        print(scene_id, " ".join(f"{w['text']}@{w['start']}" for w in out))


if __name__ == "__main__":
    main()
