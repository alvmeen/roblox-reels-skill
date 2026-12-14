"""Validate a v1 storyboard, render its picture, and mux speech plus original effects."""

import argparse
import json
import math
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import time
import wave

from jsonschema import Draft202012Validator
import numpy as np


TEMPLATE = Path(__file__).resolve().parents[1]
SCALES = {540: "0.5", 720: "0.6666666666666666", 1080: "1"}
FPS = 30
RATE = 24_000


def frames(seconds):
    return math.floor(seconds * FPS + 0.5)


def reject_nonfinite(token):
    raise ValueError(f"Non-finite JSON number: {token}")


def load_story(path):
    story = json.loads(path.read_text(encoding="utf-8"), parse_constant=reject_nonfinite)
    schema = json.loads((TEMPLATE / "stories/story-v1.schema.json").read_text(encoding="utf-8"))
    Draft202012Validator(schema).validate(story)
    if sum(frames(shot["seconds"]) for shot in story["shots"]) > 120 * FPS:
        raise ValueError("Stories are limited to 120 seconds.")
    for number, shot in enumerate(story["shots"], 1):
        unknown = shot["actors"].keys() - story["characters"].keys()
        if unknown:
            raise ValueError(f"Shot {number} references unknown actor IDs: {sorted(unknown)}")
        unknown = shot.get("props", {}).keys() - story.get("props", {}).keys()
        if unknown:
            raise ValueError(f"Shot {number} references unknown prop IDs: {sorted(unknown)}")
        speaker = shot["dialogue"].get("speaker")
        if speaker is not None and speaker not in shot["actors"]:
            raise ValueError(f"Shot {number} speaker must be present in its cast.")
        for pose in shot.get("props", {}).values():
            if pose.get("until", 2) <= pose.get("delay", 0):
                raise ValueError(f"Shot {number} contains a prop with an empty visibility interval.")
        if any(effect["at"] >= frames(shot["seconds"]) / FPS for effect in shot.get("effects", [])):
            raise ValueError(f"Shot {number} places an effect outside its duration.")
    return story


def voice_engine(model_directory, voice):
    if model_directory:
        from kokoro_onnx import Kokoro
        from onnxruntime import InferenceSession, SessionOptions

        settings = SessionOptions()
        settings.intra_op_num_threads = 2
        settings.inter_op_num_threads = 1
        session = InferenceSession(
            str(model_directory / "kokoro-v1.0.onnx"), settings, providers=["CPUExecutionProvider"]
        )
        kokoro = Kokoro.from_session(session, str(model_directory / "voices-v1.0.bin"))

        def synthesize(text, _directory):
            samples, rate = kokoro.create(text, voice=voice, speed=1.0, lang="en-us")
            if rate != RATE:
                raise ValueError(f"Unexpected Kokoro sample rate: {rate}")
            return samples

        return synthesize

    def flite(text, directory):
        (directory / "line.txt").write_text(text, encoding="utf-8")
        speech = subprocess.check_output(
            ["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "flite=voice=slt:textfile=line.txt",
             "-ar", str(RATE), "-ac", "1", "-f", "f32le", "pipe:1"],
            cwd=directory,
        )
        return np.frombuffer(speech, dtype="<f4")

    return flite


def fit_line(samples, limit):
    if len(samples) <= limit:
        return samples
    speed = len(samples) / (limit * 0.97)
    if speed > 2:
        raise ValueError("Dialogue needs more shot time.")
    result = subprocess.run(
        ["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
         "-af", f"atempo={speed}", "-f", "f32le", "pipe:1"],
        input=np.asarray(samples, dtype="<f4").tobytes(), stdout=subprocess.PIPE, check=True,
    )
    fitted = np.frombuffer(result.stdout, dtype="<f4")
    if len(fitted) > limit:
        raise ValueError("Dialogue still exceeds the shot after tempo adjustment.")
    return fitted


def effect_wave(sound, start):
    duration, frequency, sweep = {
        "chime": (0.63, 784, -112),
        "tap": (0.19, 224, -145),
        "whoosh": (0.48, 375, 310),
    }[sound]
    t = np.arange(round(duration * RATE)) / RATE
    phase = 2 * np.pi * (frequency * t + sweep * t**2 / (2 * duration))
    envelope = np.minimum(t / 0.018, 1) * (1 - t / duration) ** 2
    if sound == "whoosh":
        noise = np.random.default_rng(start).uniform(-1, 1, len(t))
        return 0.08 * envelope * (0.7 * np.sin(phase) + 0.3 * noise)
    return 0.15 * envelope * (np.sin(phase) + 0.20 * np.sin(phase * 2.01))


def soundtrack(story, output, model_directory, voice, directory):
    synthesize = voice_engine(model_directory, voice)
    total_frames = sum(frames(shot["seconds"]) for shot in story["shots"])
    mix = np.zeros(round(total_frames * RATE / FPS), dtype=np.float32)
    start = 0
    for shot in story["shots"]:
        shot_samples = round(frames(shot["seconds"]) * RATE / FPS)
        delay = round(0.27 * RATE)
        line = fit_line(synthesize(shot["dialogue"]["text"], directory), shot_samples - delay - round(0.15 * RATE))
        peak = float(np.max(np.abs(line)))
        if peak == 0:
            raise ValueError("The voice engine produced silent dialogue.")
        mix[start + delay:start + delay + len(line)] += line * (0.71 / peak)
        for cue in shot.get("effects", []):
            first = start + round(cue["at"] * RATE)
            effect = effect_wave(cue["sound"], first)[:len(mix) - first]
            mix[first:first + len(effect)] += effect
        start += shot_samples
    peak = float(np.max(np.abs(mix)))
    if peak > 0.9:
        mix *= 0.9 / peak
    with wave.open(str(output), "wb") as target:
        target.setparams((1, 2, RATE, len(mix), "NONE", "not compressed"))
        target.writeframes(np.round(mix * 32767).astype("<i2").tobytes())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("story", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--width", choices=SCALES, type=int, default=720)
    parser.add_argument("--match-raster-scale", action="store_true",
                        help="Use the output pixel ratio for the WebGL drawing buffer.")
    parser.add_argument("--concurrency", choices=range(1, 5), type=int, default=2)
    parser.add_argument("--browser", default="/usr/bin/chromium")
    parser.add_argument("--kokoro-models", type=Path)
    parser.add_argument("--voice", default="af_heart")
    parser.add_argument("--soundtrack-only", action="store_true")
    args = parser.parse_args()
    output = args.output.resolve()
    story = load_story(args.story)
    output.parent.mkdir(parents=True, exist_ok=True)
    started = time.monotonic()
    with TemporaryDirectory(dir=output.parent) as temporary:
        work = Path(temporary)
        audio = output if args.soundtrack_only else work / "voice-and-effects.wav"
        soundtrack(story, audio, args.kokoro_models, args.voice, work)
        if args.soundtrack_only:
            print(f"Soundtrack written in {time.monotonic() - started:.2f} s", flush=True)
            return
        print(f"Soundtrack generated in {time.monotonic() - started:.2f} s", flush=True)
        props = work / "props.json"
        profile = "scale-matched" if args.match_raster_scale else "optimized"
        props.write_text(json.dumps({"story": story, "profile": profile}), encoding="utf-8")
        picture = work / "picture.mp4"
        subprocess.run(
            [sys.executable, str(TEMPLATE / "../../scripts/measure_render.py"),
             str(output.with_suffix(".render.json")), str(output.with_suffix(".render.log")), "--",
             str(TEMPLATE / "node_modules/.bin/remotion"), "render", "src/engine/index.tsx", "StoryEngine",
             str(picture), f"--props={props}", f"--browser-executable={args.browser}", "--gl=swangle",
             f"--scale={SCALES[args.width]}", f"--concurrency={args.concurrency}", "--codec=h264",
             "--crf=18", "--x264-preset=veryfast"],
            cwd=TEMPLATE, check=True,
        )
        staged = work / "final.mp4"
        subprocess.run(
            ["ffmpeg", "-v", "error", "-i", str(picture), "-i", str(audio), "-map", "0:v:0", "-map", "1:a:0",
             "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(staged)],
            check=True,
        )
        os.replace(staged, output)
    elapsed = round(time.monotonic() - started, 2)
    output.with_suffix(".job.json").write_text(json.dumps({"wall_seconds": elapsed}, indent=2) + "\n")
    print(f"Finished {output} in {elapsed:.2f} seconds", flush=True)


if __name__ == "__main__":
    main()
