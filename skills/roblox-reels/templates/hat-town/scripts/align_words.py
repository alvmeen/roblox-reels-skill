"""Align an authored English script to its final synthesized PCM."""

import re
import subprocess

import numpy as np


class WordAligner:
    def __init__(self, rate):
        from pocketsphinx import Decoder

        self.rate = rate
        self.decoder = Decoder(lm=None, samprate=16000, loglevel="ERROR")

    def align(self, text, samples, absolute_offset):
        tokens = [(word, re.sub(r"[^a-z']", "", word.lower().replace("’", "'"))) for word in text.split()]
        normalized = [clean for _, clean in tokens if clean]
        if len(tokens) != len(normalized):
            raise ValueError("Word alignment requires words with English dictionary spellings.")
        try:
            self.decoder.set_align_text(" ".join(normalized))
        except RuntimeError as exc:
            raise ValueError(f"Alignment dictionary rejected dialogue: {text}") from exc
        pcm = subprocess.run(
            ["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(self.rate), "-ac", "1", "-i", "pipe:0",
             "-ar", "16000", "-c:a", "pcm_s16le", "-f", "s16le", "pipe:1"],
            input=np.asarray(samples, dtype="<f4").tobytes(), stdout=subprocess.PIPE, check=True,
        ).stdout
        self.decoder.start_utt()
        self.decoder.process_raw(pcm, False, True)
        self.decoder.end_utt()
        segments = [item for item in self.decoder.seg() if not item.word.startswith(("<", "["))]
        if [re.sub(r"\(\d+\)$", "", item.word).lower() for item in segments] != normalized:
            raise ValueError(f"Could not align every word in dialogue: {text}")
        limit = len(samples) / self.rate
        return [
            {"text": word, "start": absolute_offset + min(limit, item.start_frame / 100),
             "end": absolute_offset + min(limit, (item.end_frame + 1) / 100)}
            for (word, _), item in zip(tokens, segments)
        ]
