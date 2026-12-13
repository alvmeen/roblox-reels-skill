"""Cut rendered shot boards to their authored durations and local soundtrack."""

import argparse
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("story", type=Path)
    parser.add_argument("boards", type=Path)
    parser.add_argument("audio", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    story = json.loads(args.story.read_text())
    total_frames = 0
    with TemporaryDirectory() as directory:
        work = Path(directory)
        entries = ["ffconcat version 1.0"]
        for index, shot in enumerate(story["shots"], 1):
            filename = f"shot-{index:02d}.png"
            with Image.open(args.boards / filename) as frame:
                frame.convert("RGB").resize((360, 640), Image.Resampling.LANCZOS).save(work / filename)
            count = round(shot["seconds"] * 30)
            entries.extend([f"file {filename}", "option framerate 30", f"duration {count / 30:.9f}"])
            total_frames += count
        entries.extend([f"file {filename}", "option framerate 30"])
        manifest = work / "frames.ffconcat"
        manifest.write_text("\n".join(entries) + "\n")
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-safe", "0", "-f", "concat", "-i", str(manifest),
            "-i", str(args.audio.resolve()), "-map", "0:v:0", "-map", "1:a:0",
            "-vf", "fps=30", "-t", f"{total_frames / 30:.9f}", "-c:v", "libx264",
            "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k",
            "-movflags", "+faststart", str(args.output.resolve()),
        ], check=True)


if __name__ == "__main__":
    main()
