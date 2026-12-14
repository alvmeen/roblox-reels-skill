"""Create the local narration, score and effects for The Last Lantern."""

import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import wave

import numpy as np


RATE = 48_000


def tone(mix, start, length, frequency, level, pan=0, sweep=0):
    """Add a stereo tone with a short attack and a longer release."""
    first = round(start * RATE)
    count = min(len(mix) - first, round(length * RATE))
    if count <= 0:
        return
    t = np.arange(count) / RATE
    envelope = np.minimum(t / 0.025, 1) * np.maximum(1 - t / length, 0) ** 2
    phase = 2 * np.pi * (frequency * t + sweep * t ** 2 / (2 * length))
    signal = level * envelope * (np.sin(phase) + 0.19 * np.sin(2 * phase))
    mix[first:first + count] += signal[:, None] * np.array([1 - pan, 1 + pan])


def narration(text, directory):
    (directory / "line.txt").write_text(text, encoding="utf-8")
    result = subprocess.run(
        ["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "flite=voice=slt:textfile=line.txt",
         "-af", "highpass=f=100,lowpass=f=6500,atempo=1.04", "-ar", str(RATE),
         "-ac", "1", "-f", "f32le", "pipe:1"],
        cwd=directory, check=True, stdout=subprocess.PIPE,
    )
    return np.frombuffer(result.stdout, dtype="<f4")


def main(output):
    story = json.loads(Path(__file__).with_name("story.json").read_text(encoding="utf-8"))
    duration = sum(shot["seconds"] for shot in story["shots"])
    mix = np.zeros((round(duration * RATE), 2), dtype=np.float32)

    chords = [(60, 63, 67, 70), (56, 60, 63, 67), (58, 62, 65, 68),
              (60, 64, 67, 71), (55, 59, 62, 67), (60, 64, 67, 72)]
    for bar, chord in enumerate(chords):
        for index, note in enumerate(chord + chord[::-1]):
            tone(mix, bar * 5 + index * 0.62, 1.3, 440 * 2 ** ((note - 69) / 12), 0.024, (-1) ** index * 0.35)
        tone(mix, bar * 5, 3.4, 440 * 2 ** ((chord[0] - 81) / 12), 0.032)
    tone(mix, 1.1, 1.2, 690, 0.07, 0.2, -420)
    tone(mix, 10.18, 0.65, 880, 0.065, -0.2)
    for index in range(4):
        tone(mix, 15.15 + index * 0.68, 0.33, 172 + index * 51, 0.09, index * 0.18 - 0.3)
    for index, note in enumerate([523.25, 659.25, 783.99, 1046.50]):
        tone(mix, 24.37 + index * 0.11, 1.25, note, 0.067, index * 0.12 - 0.2)

    start = 0.0
    with TemporaryDirectory() as temporary:
        for shot in story["shots"]:
            voice = narration(shot["caption"], Path(temporary))
            if len(voice) > (shot["seconds"] - 0.7) * RATE:
                raise ValueError(f"Narration exceeds shot duration: {shot['caption']}")
            first = round((start + 0.43) * RATE)
            mix[first:first + len(voice)] += voice[:, None] * 1.05
            start += shot["seconds"]

    fade = min(RATE // 2, len(mix))
    mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
    peak = float(np.max(np.abs(mix)))
    if peak:
        mix *= 0.90 / peak
    output.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(output), "wb") as target:
        target.setparams((2, 2, RATE, len(mix), "NONE", "not compressed"))
        target.writeframes(np.round(mix * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    main(Path(sys.argv[1]))
