"""Original music bed + sound design for the LaunchCut sample reels (numpy only).

For each reel (convex, kiki) one continuous track is synthesized over the summed
length of its scenes at 112.5 BPM, so the beat carries across the gapless player,
then sliced back per scene. Each scene's sound effects come from the cut points the
HTML scene exports (.build/<id>.sfx.json). Writes .build/<id>.music.wav (48 kHz
stereo). No samples or third-party audio are used.

    python3 music.py '{"convex": [["convex-1", 7.47], ...], "kiki": [...]}'
"""

import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

BUILD = os.path.join(os.path.dirname(__file__), ".build")
SR = 48000
BPM = 112.5
BEAT = 60 / BPM
rng = np.random.default_rng(7)


def env_exp(n, decay):
    return np.exp(-np.arange(n) / (decay * SR))


def filt(x, kind, freq, order=2):
    sos = butter(order, freq, btype=kind, fs=SR, output="sos")
    return sosfilt(sos, x)


def note(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def add(buf, at, sig, gain=1.0, pan=0.0):
    i = int(round(at * SR))
    if i >= buf.shape[1] or i + len(sig) <= 0:
        return
    j = max(0, -i)
    sig = sig[j:]
    i = max(0, i)
    n = min(len(sig), buf.shape[1] - i)
    left = np.cos((pan + 1) * np.pi / 4)
    right = np.sin((pan + 1) * np.pi / 4)
    buf[0, i : i + n] += sig[:n] * gain * left * 1.414
    buf[1, i : i + n] += sig[:n] * gain * right * 1.414


def kick(soft=False):
    n = int(0.42 * SR)
    t = np.arange(n) / SR
    f = 46 + (150 if not soft else 110) * np.exp(-t * 32)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * env_exp(n, 0.16 if not soft else 0.12)
    click = filt(rng.standard_normal(n), "highpass", 2500) * env_exp(n, 0.004) * 0.35
    return np.tanh(1.6 * (body + click))


def hat(length=0.045, bright=7000):
    n = int(length * 4 * SR)
    return filt(rng.standard_normal(n), "highpass", bright) * env_exp(n, length / 2.2)


def clap():
    n = int(0.3 * SR)
    noise = filt(rng.standard_normal(n), "bandpass", [900, 3200])
    e = np.zeros(n)
    for k, d in enumerate([0, 0.011, 0.022]):
        i = int(d * SR)
        e[i:] += env_exp(n - i, 0.012 if k < 2 else 0.09)
    return noise * e * 0.8


def rim():
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1650 * t) * 0.6 + filt(rng.standard_normal(n), "bandpass", [1800, 5000]) * 0.5) * env_exp(n, 0.018)


def pluck(freq, length=0.5, bright=1.0, kind="saw"):
    n = int(length * SR)
    t = np.arange(n) / SR
    if kind == "saw":
        sig = sum(np.sin(2 * np.pi * freq * k * t) / k * (0.9 ** k) for k in range(1, 9))
        sig = filt(sig, "lowpass", min(9000, 1400 + 4200 * bright))
    elif kind == "marimba":
        sig = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 4 * t) * env_exp(n, 0.03)
    else:
        sig = np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(2 * np.pi * freq * 2.01 * t)
    return sig * env_exp(n, length / 4) * np.minimum(1, t / 0.003)


def bass(freq, length):
    n = int(length * SR)
    t = np.arange(n) / SR
    sig = np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(2 * np.pi * freq * 2 * t)
    a = np.minimum(1, t / 0.006)
    r = np.minimum(1, (length - t) / 0.03).clip(0, 1)
    return np.tanh(1.4 * sig) * a * r


def pad(freqs, length):
    n = int(length * SR)
    t = np.arange(n) / SR
    sig = sum(np.sin(2 * np.pi * f * t + i) + 0.5 * np.sin(2 * np.pi * f * 1.004 * t) for i, f in enumerate(freqs))
    sig = filt(sig, "lowpass", 1800)
    e = np.minimum(1, t / 0.25) * np.minimum(1, (length - t) / 0.3).clip(0, 1)
    return sig * e / len(freqs)


def whoosh(length=0.42, up=True):
    n = int(length * SR)
    noise = rng.standard_normal(n)
    out = np.zeros(n)
    steps = 24
    for s in range(steps):
        a, b = s * n // steps, (s + 1) * n // steps
        k = s / (steps - 1)
        k = k if up else 1 - k
        f = 300 + 5200 * k ** 1.6
        out[a:b] = filt(noise, "bandpass", [f * 0.7, min(f * 1.6, 20000)])[a:b]
    t = np.linspace(0, 1, n)
    shape = (t ** 2.2) if up else (1 - t) ** 1.4
    return out * shape


def hit():
    n = int(1.1 * SR)
    t = np.arange(n) / SR
    f = 38 + 90 * np.exp(-t * 18)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.32)
    crack = filt(rng.standard_normal(n), "highpass", 1200) * env_exp(n, 0.05) * 0.6
    tail = filt(rng.standard_normal(n), "bandpass", [400, 3000]) * env_exp(n, 0.35) * 0.12
    return np.tanh(1.3 * (boom + crack + tail))


def tick():
    n = int(0.03 * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 3200 * t) * 0.5 + filt(rng.standard_normal(n), "highpass", 4000)) * env_exp(n, 0.004)


def pop(f0=520, f1=1100):
    n = int(0.14 * SR)
    t = np.arange(n) / SR
    f = f0 + (f1 - f0) * (1 - np.exp(-t * 40))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.04) * np.minimum(1, t / 0.002)


def glitch():
    n = int(0.16 * SR)
    sig = rng.standard_normal(n)
    hold = 90
    sig = np.repeat(sig[::hold], hold)[:n]
    gate = (np.floor(np.arange(n) / (0.02 * SR)) % 2 == 0).astype(float)
    return filt(sig, "bandpass", [600, 6000]) * gate * 0.6


def ding(freq):
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    sig = sum(a * np.sin(2 * np.pi * freq * m * t) * env_exp(n, d) for m, a, d in [(1, 1, 0.6), (2.76, 0.4, 0.25), (5.4, 0.2, 0.1)])
    return sig * np.minimum(1, t / 0.002)


def riser(length=0.9):
    w = whoosh(length, True)
    n = len(w)
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * np.cumsum(200 + 700 * (t / t[-1]) ** 2) / SR) * (t / t[-1]) ** 2 * 0.25
    return w + tone


SFX = {
    "whoosh": lambda: (whoosh(0.36), -0.33, 0.55),
    "swish": lambda: (whoosh(0.18, False), 0.0, 0.35),
    "riser": lambda: (riser(0.95), -0.95, 0.45),
    "hit": lambda: (hit(), 0.0, 0.9),
    "tick": lambda: (tick(), 0.0, 0.22),
    "pop": lambda: (pop(), 0.0, 0.32),
    "glitch": lambda: (glitch(), 0.0, 0.32),
    "ding": lambda: (ding(1318.5), 0.0, 0.28),
}


def convex_track(total):
    buf = np.zeros((2, int(total * SR) + SR))
    beats = int(np.ceil(total / BEAT)) + 1
    prog = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62])]
    for b in range(beats):
        at = b * BEAT
        add(buf, at, kick(), 0.9)
        add(buf, at + BEAT / 2, hat(), 0.16, 0.25)
        add(buf, at + BEAT / 4, hat(0.02), 0.05, -0.3)
        add(buf, at + 3 * BEAT / 4, hat(0.02), 0.06, -0.3)
        if b % 2 == 1:
            add(buf, at, clap(), 0.32, 0.05)
        root, chord = prog[(b // 4) % 4]
        for e in range(2):
            add(buf, at + e * BEAT / 2 + BEAT / 8, bass(note(root - 24), BEAT / 2 - BEAT / 8 - 0.01), 0.38)
        arp = [chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[1] + 24]
        for s in range(4):
            add(buf, at + s * BEAT / 4, pluck(note(arp[(b * 4 + s) % 4]), 0.32, 0.5 + 0.5 * ((b % 4) / 3)), 0.07, 0.35 if s % 2 else -0.35)
        if b % 4 == 0:
            add(buf, at, pad([note(n) for n in chord], 4 * BEAT), 0.11)
    return buf


def kiki_track(total):
    buf = np.zeros((2, int(total * SR) + SR))
    beats = int(np.ceil(total / BEAT)) + 1
    prog = [(53, [65, 69, 72]), (50, [62, 65, 69]), (46, [58, 62, 65]), (48, [60, 64, 67])]
    melody = [77, 76, 72, 69, 72, 74, 72, 69, 74, 72, 69, 67, 69, 72, 74, 76]
    for b in range(beats):
        at = b * BEAT
        add(buf, at, kick(soft=True), 0.75 if b % 2 == 0 else 0.45)
        if b % 2 == 1:
            add(buf, at, rim(), 0.28, 0.15)
            add(buf, at, clap(), 0.12, -0.1)
        for s in range(4):
            add(buf, at + s * BEAT / 4, hat(0.018, 9000), 0.05 if s % 2 else 0.08, 0.4 * (1 if s % 2 else -1))
        root, chord = prog[(b // 4) % 4]
        add(buf, at, bass(note(root - 12), BEAT * 0.45), 0.34)
        add(buf, at + BEAT * 0.75, bass(note(root - 12), BEAT * 0.2), 0.22)
        add(buf, at, pluck(note(melody[b % 16]), 0.6, kind="marimba"), 0.14, -0.2)
        add(buf, at + BEAT / 2, pluck(note(chord[(b) % 3] + 12), 0.4, kind="marimba"), 0.07, 0.3)
        if b % 4 == 0:
            add(buf, at, pad([note(n) for n in chord], 4 * BEAT), 0.12)
    return buf


def main():
    reels = json.loads(sys.argv[1])
    for reel, scenes in reels.items():
        total = sum(d for _, d in scenes)
        track = convex_track(total) if reel == "convex" else kiki_track(total)
        offset = 0.0
        for idx, (scene_id, duration) in enumerate(scenes):
            n = int(round(duration * SR))
            a = int(round(offset * SR))
            seg = track[:, a : a + n].copy()
            if seg.shape[1] < n:
                seg = np.pad(seg, ((0, 0), (0, n - seg.shape[1])))
            fx = np.zeros_like(seg)
            sfx_path = os.path.join(BUILD, f"{scene_id}.sfx.json")
            for ev in json.load(open(sfx_path)) if os.path.exists(sfx_path) else []:
                sig, shift, gain = SFX[ev["type"]]()
                add(fx, ev["t"] + shift, sig, gain * ev.get("gain", 1.0), ev.get("pan", 0.0))
            t = np.arange(n) / SR
            if idx == 0:
                seg *= np.minimum(1, t / 0.02)
            if idx == len(scenes) - 1:
                fade = np.clip((duration - t) / 1.2, 0, 1)
                seg *= fade ** 1.5
            out = np.tanh((seg * 0.5 + fx * 0.6) * 0.9)
            sf.write(os.path.join(BUILD, f"{scene_id}.music.wav"), out.T.astype(np.float32), SR)
            print(scene_id, f"{duration:.3f}s music offset {offset:.3f}")
            offset += duration


if __name__ == "__main__":
    main()
