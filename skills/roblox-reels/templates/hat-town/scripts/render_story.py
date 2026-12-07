"""Validate a versioned storyboard, render its picture, and mux speech plus original effects."""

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
SCALES = {540: "0.5", 720: "0.6666666666666666", 900: "0.8333333333333334", 1080: "1"}
FPS = 30
RATE = 24_000


def frames(seconds):
    return math.floor(seconds * FPS + 0.5)


def reject_nonfinite(token):
    raise ValueError(f"Non-finite JSON number: {token}")


def load_story(path):
    story = json.loads(path.read_text(encoding="utf-8"), parse_constant=reject_nonfinite)
    version = story.get("version") if isinstance(story, dict) else None
    if type(version) is not int or version not in (1, 2, 3):
        raise ValueError("Expected story schema version 1, 2 or 3.")
    schema = json.loads((TEMPLATE / f"stories/story-v{version}.schema.json").read_text(encoding="utf-8"))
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
        if version >= 2:
            camera = shot["camera"]
            for key in ("subject", "shoulder"):
                if key in camera and camera[key] not in shot["actors"]:
                    raise ValueError(f"Shot {number} camera references an absent actor.")
            if camera["preset"] == "over-shoulder" and not all(key in camera for key in ("subject", "shoulder")):
                raise ValueError(f"Shot {number} over-shoulder camera needs a subject and a shoulder.")
            for actor, track in shot["actors"].items():
                if "lookAt" in track and (track["lookAt"] not in shot["actors"] or track["lookAt"] == actor):
                    raise ValueError(f"Shot {number} contains an invalid gaze target.")
                times = [cue["at"] for cue in track.get("actions", [])]
                if any(a >= b for a, b in zip([0, *times], [*times, frames(shot["seconds"]) / FPS])):
                    raise ValueError(f"Shot {number} action cues must increase within the shot.")
        for actor, track in shot["actors"].items():
            if version == 3:
                kind = story["characters"][actor]["kind"]
                if kind == "human" and (track["action"] in {"prowl", "loom", "recoil"} or "reveal" in track):
                    raise ValueError(f"Shot {number} uses a creature track on a human.")
                if kind == "creature" and (track["action"] not in {"idle", "prowl", "loom", "recoil"} or "actions" in track):
                    raise ValueError(f"Shot {number} uses an unsupported creature action.")
                reveal = track.get("reveal")
                if reveal and not (reveal["start"] < reveal["end"] <= shot["seconds"]):
                    raise ValueError(f"Shot {number} reveal must fit within its shot.")
        for visual in shot.get("visuals", []):
            if visual.get("actor") and visual["actor"] not in shot["actors"]:
                raise ValueError(f"Shot {number} visual effect references an absent actor.")
            if visual["at"] + visual["duration"] > shot["seconds"] + 1e-8:
                raise ValueError(f"Shot {number} visual effect exceeds the shot.")
            if visual["type"] == "footprints" and (len(visual.get("positions", [])) - 1) * visual.get("interval", .22) >= visual["duration"]:
                raise ValueError(f"Shot {number} finishes before all footprints activate.")
        for pose in shot.get("props", {}).values():
            if "hold" in pose and pose["hold"]["actor"] not in shot["actors"]:
                raise ValueError(f"Shot {number} holds a prop on an absent actor.")
            handoff = pose.get("handoff")
            if handoff and ("hold" not in pose or handoff["actor"] not in shot["actors"]
                            or handoff["actor"] == pose["hold"]["actor"]
                            or handoff["at"] < pose.get("delay", 0)
                            or handoff["at"] + handoff["duration"] > min(1, pose.get("until", 1))):
                raise ValueError(f"Shot {number} contains an invalid handoff.")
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

        def synthesize(text, _directory, speaker_voice=None):
            selected = speaker_voice or voice
            samples, rate = kokoro.create(text, voice=selected, speed=1.0, lang="en-gb" if selected.startswith("b") else "en-us")
            if rate != RATE:
                raise ValueError(f"Unexpected Kokoro sample rate: {rate}")
            return samples

        return synthesize

    def flite(text, directory, _speaker_voice=None):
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
    aligner = None
    words = []
    if story["version"] >= 2:
        from align_words import WordAligner
        aligner = WordAligner(RATE)
    total_frames = sum(frames(shot["seconds"]) for shot in story["shots"])
    mix = np.zeros(round(total_frames * RATE / FPS), dtype=np.float32)
    start = 0
    for shot in story["shots"]:
        shot_samples = round(frames(shot["seconds"]) * RATE / FPS)
        delay = round((0.14 if story["version"] >= 2 else 0.27) * RATE)
        text = shot["dialogue"]["text"]
        speaker = shot["dialogue"].get("speaker")
        voice_id = story["characters"].get(speaker, {}).get("voice")
        line = fit_line(synthesize(text, directory, voice_id), shot_samples - delay - round(0.15 * RATE))
        if aligner:
            words.extend(aligner.align(text, line, (start + delay) / RATE))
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
    return words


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
    parser.add_argument("--word-timings", type=Path, help="Save fitted dialogue timings as JSON.")
    args = parser.parse_args()
    output = args.output.resolve()
    story = load_story(args.story)
    output.parent.mkdir(parents=True, exist_ok=True)
    started = time.monotonic()
    with TemporaryDirectory(dir=output.parent) as temporary:
        work = Path(temporary)
        audio = output if args.soundtrack_only else work / "voice-and-effects.wav"
        words = soundtrack(story, audio, args.kokoro_models, args.voice, work)
        if args.word_timings:
            args.word_timings.write_text(json.dumps(words, indent=2) + "\n", encoding="utf-8")
        if args.soundtrack_only:
            print(f"Soundtrack written in {time.monotonic() - started:.2f} s", flush=True)
            return
        print(f"Soundtrack generated in {time.monotonic() - started:.2f} s", flush=True)
        props = work / "props.json"
        profile = "scale-matched" if args.match_raster_scale else "optimized"
        props.write_text(json.dumps({"story": story, "profile": profile, "words": words}), encoding="utf-8")
        picture = work / "picture.mp4"
        subprocess.run(
            [sys.executable, str(TEMPLATE / "../../scripts/measure_render.py"),
             str(output.with_suffix(".render.json")), str(output.with_suffix(".render.log")), "--",
             str(TEMPLATE / "node_modules/.bin/remotion"), "render", "src/engine/index.tsx", "StoryEngine",
             str(picture), f"--props={props}", f"--browser-executable={args.browser}", "--gl=swangle",
             f"--scale={SCALES[args.width]}", f"--concurrency={args.concurrency}", "--codec=h264",
             "--crf=16" if story["version"] >= 2 else "--crf=18",
             "--x264-preset=fast" if story["version"] >= 2 else "--x264-preset=veryfast"],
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
