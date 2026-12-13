# Phase 3I · One Lie Left

## Reference and direction

I decoded the 90.42-second supplied reference and reviewed a two-second contact sheet across its full runtime, with quarter-second sampling of the first three seconds. The reference opens by moving down over a bright town toward its landmark and crowd as the narration explains the rule. Big floating dollars make the payoff visible. Through the rest of the video, aerials mark location and time changes, medium shots establish who is talking, and close-ups carry the emotional and comic turns. Brighter characters remain legible against purple night streets and the lit party frontage. Coins, flashes and large outlined yellow words punctuate turns in the story. Repeated appearances by the protagonist and the basketball payoff make the final return to the court meaningful.

*One Lie Left* borrows that approach to visual exposition. Teo’s collapsing score opens the film, the morning aerial explains the rule, and the film catches up to that first image when he lies to the crowd. The bright café and supermarket give way to the violet terrace. The tiny red zero wins a quiet beat before the confession. The discovery, handoff and early shift complete the story with physical and emotional consequences. The supplied reference is used only in the comparison board. The residential aerial still reads softer and less crowded than the reference’s civic plaza. The terrace comes closer in lighting contrast, with saturated signage behind clearly lit faces. The prop inserts are easier to read after the reframing, while the reference’s character-to-character posing is more natural.

## Review files

- [Final MP4](docs/phase-3i/one-lie-left.mp4)
- [Script](docs/phase-3i/SCRIPT.md)
- [Storyboard](docs/phase-3i/STORYBOARD.md) · [Contact sheet](docs/phase-3i/storyboard-contact.jpg)
- [Animatic](docs/phase-3i/animatic.mp4) · [Reference comparison](docs/phase-3i/reference-comparison.jpg)
- [Story JSON](skills/roblox-reels/templates/hat-town/stories/one-lie-left.json)
- [1080 × 1920 stills](docs/phase-3i/stills)

The story uses the original modular Blender cast, Juniper Bay and original living-world interiors and props. All 30 shots, cast poses, action cues, prop exchanges, score states, effects, lighting and camera moves are in the version 2 story JSON. It uses local Kokoro and the engine’s synthesized cues. On-camera dialogue uses af_bella for Mira, am_michael for Teo and af_heart for Bea. The narration is written from Mira’s perspective and shares Bea’s af_heart voice in this mix. There is no music. The story uses the Phase 3H.3 town motion preset with soft shadows and nighttime bloom, with ambient occlusion disabled.

## Render and verification

The storyboard pass caught a gift insert hidden behind furniture and a foreground face blocking Bea’s reaction. I repositioned the gift, adjusted the reveal angle and moved Bea’s reaction camera to clear the obstruction. I checked all 30 boards, decoded the 360 × 640 animatic and sampled its timeline before starting the final render.

The initial attempt to render a moving 5 fps preview timed out in Chromium. A buffered retry advanced but remained too slow for the first framing pass, so the delivered animatic uses a still per shot, cut to the authored frame durations and the complete dialogue and effects mix. It checks composition, dialogue pacing and scene continuity. It provides no in-shot motion or moving mouth preview. Its yellow caption shows the word from the sampled frame.

The final MP4 was decoded end to end and verified as 720 × 1280, 30 fps, 1,800 H.264 frames and AAC audio, with a duration of 60.000 seconds and a size of 40,425,820 bytes.

| Production stage | Measured time |
| --- | ---: |
| Kokoro synthesis, word alignment and sound effects | 82.23 s |
| Remotion render, including bundle and browser initialization | 10532.20 s |
| Final H.264 encoding and AAC mux | 93.36 s |
| Final generation total, summed across stages | 10707.79 s |

Peak sampled renderer process-tree RSS was 2,086.1 MiB. The process-tree CPU sum was 37,818.21 CPU-seconds. Peak RSS sums child processes and can count shared pages more than once. The generation total excludes reference analysis, authoring, preview review and verification. Audio was generated ahead of preview and reused byte-for-byte in the final encode.

### Per-shot rendering measurements

Frame work is the sum of Remotion’s elapsed render and capture time for each frame assigned to a shot. Two browser tabs overlap work. Their total can exceed wall time. Shot span is the interval from the first observed frame start to the last frame completion for the range. Draw calls and triangles are the highest diagnostics sampled inside the shot, not whole-scene geometry or a per-frame average. The town counter includes postprocessing and active shadow passes. Interior samples describe the prior completed browser render and can be affected by a cut at the sample boundary.

| Shot | Frames | Environment | Frame work | Shot span | Peak sampled calls | Peak sampled triangles |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 01 | 0–47 | juniper-bay · night | 898.39 s | 457.05 s | 176 | 51,962 |
| 02 | 48–107 | juniper-bay · day | 793.91 s | 405.01 s | 462 | 123,531 |
| 03 | 108–169 | cloud-cafe · day | 328.44 s | 164.45 s | 136 | 24,516 |
| 04 | 170–223 | cloud-cafe · day | 272.65 s | 136.55 s | 249 | 40,700 |
| 05 | 224–270 | cloud-cafe · day | 201.47 s | 102.68 s | 247 | 40,612 |
| 06 | 271–322 | cloud-cafe · day | 282.97 s | 146.50 s | 141 | 24,896 |
| 07 | 323–383 | juniper-bay · day | 592.11 s | 304.24 s | 462 | 123,495 |
| 08 | 384–435 | basket-supermarket · day | 337.65 s | 179.26 s | 229 | 44,058 |
| 09 | 436–482 | basket-supermarket · day | 315.65 s | 163.43 s | 114 | 28,320 |
| 10 | 483–540 | basket-supermarket · day | 399.29 s | 199.76 s | 201 | 41,112 |
| 11 | 541–597 | basket-supermarket · day | 497.86 s | 254.83 s | 223 | 42,992 |
| 12 | 598–669 | juniper-bay · day | 738.17 s | 375.30 s | 403 | 116,023 |
| 13 | 670–739 | cloud-cafe · day | 430.44 s | 215.59 s | 173 | 33,182 |
| 14 | 740–807 | cloud-cafe · day | 459.92 s | 236.46 s | 183 | 33,338 |
| 15 | 808–871 | juniper-bay · night | 876.38 s | 444.77 s | 68 | 39,428 |
| 16 | 872–933 | juniper-bay · night | 1011.33 s | 516.16 s | 387 | 84,182 |
| 17 | 934–990 | juniper-bay · night | 916.76 s | 476.06 s | 205 | 58,082 |
| 18 | 991–1046 | juniper-bay · night | 850.63 s | 436.44 s | 176 | 51,962 |
| 19 | 1047–1090 | juniper-bay · night | 684.25 s | 346.02 s | 180 | 51,970 |
| 20 | 1091–1161 | juniper-bay · night | 1289.24 s | 644.76 s | 203 | 57,540 |
| 21 | 1162–1239 | juniper-bay · night | 1249.71 s | 624.97 s | 169 | 53,242 |
| 22 | 1240–1330 | juniper-bay · night | 1495.97 s | 755.09 s | 249 | 63,404 |
| 23 | 1331–1384 | cloud-cafe · day | 334.23 s | 177.07 s | 14 | 7,944 |
| 24 | 1385–1453 | cloud-cafe · day | 451.35 s | 228.75 s | 261 | 41,506 |
| 25 | 1454–1514 | cloud-cafe · day | 362.96 s | 181.70 s | 261 | 41,506 |
| 26 | 1515–1573 | juniper-bay · night | 1178.57 s | 589.52 s | 652 | 145,856 |
| 27 | 1574–1640 | juniper-bay · night | 1256.60 s | 638.10 s | 579 | 137,688 |
| 28 | 1641–1699 | juniper-bay · night | 1078.68 s | 558.59 s | 180 | 52,094 |
| 29 | 1700–1752 | juniper-bay · night | 772.33 s | 395.82 s | 172 | 52,826 |
| 30 | 1753–1799 | juniper-bay · night | 663.79 s | 332.00 s | 390 | 83,958 |

Highest average per-frame costs were shot 26 (juniper-bay, night), shot 27 (juniper-bay, night), shot 1 (juniper-bay, night), shot 28 (juniper-bay, night), and shot 20 (juniper-bay, night). These samples include browser initialization and resource uploads where they overlap frame work. The expensive town features to isolate are shadow-map updates, fullscreen bloom, large aerial visibility sets and crowded terrace frames. This run did not turn effects off to attribute a separate cost to each effect.

[Machine-readable metrics](docs/phase-3i/metrics.json)

The opening full-resolution diagnostics sampled 160–176 submitted draws and 49,932–51,962 triangles for Teo’s night close-up. The daylight aerial sampled 436–462 draws and 121,199–123,531 triangles. The first café diagnostic recorded 136 draws and 24,516 triangles. The town counters include compositor passes.

### Local graphics probes

On the same four frames of the opening at 720p, stock Chromium’s EGL path produced a decodable clip after increasing the browser timeout. Its three warm frames took 3.38–4.04 seconds each. A SwiftShader run with software compositing reported an average of 188 ms per screenshot across four frames, but its warm frame times were 6.97–10.17 seconds because the delay moved to WebGL readback before capture. EGL with software compositing also decoded, with warm frame times of 2.55–6.02 seconds. A six-frame terrace-wide EGL probe at concurrency 2 also decoded, with warm tab times of 6.21–21.41 seconds. These short probes ran alongside the final render and cannot establish an isolated baseline. I kept the final render on its original SwiftShader backend. No GPU was exposed. The existing browser also lacked the Remotion shared-memory capture protocol, and the remotion.media endpoint returned HTTP 403 in this environment.

## Limitations

- The existing facial rig provides discrete expression swaps, blink cycles and speech-gated mouth shapes. These are timed to speech activity rather than phoneme-specific visemes.
- Background guests are lightweight instanced figures. Their gestures read collectively and their hands and faces have limited individual articulation.
- The gift transfer interpolates between authored hand sockets. In the café two-shot, the characters’ sleeves and foreground furniture partially obscure the exchange.
- The reference uses denser landmark composition, more decorative storefronts, more spatially continuous reactions and larger particle accents. Matching its framing and rhythm does not close that asset and motion gap entirely.
- Chromium used software WebGL. A future local hardware comparison should capture WebGL renderer, hardware-backed shadows and bloom, readback cost and encoder cost separately on identical shot ranges. No GPU-backed result has been measured.

## Reproduce

Run from `skills/roblox-reels/templates/hat-town` in the Phase 3H.3 engine workspace with its installed dependencies, Chromium, FFmpeg, Pillow and local Kokoro weights. The GitHub download branch publishes the Phase 3I review package and story authoring files.

```bash
python scripts/render_story.py stories/one-lie-left.json /tmp/one-lie-left.wav \
  --soundtrack-only --kokoro-models /path/to/kokoro-models --word-timings /tmp/one-lie-left.words.json
node scripts/render_storyboard.mjs stories/one-lie-left.json /tmp/one-lie-left.words.json \
  /tmp/one-lie-left-frames 1,2,4,7,10,14,15,16,19,21,24,30
python scripts/assemble_storyboard.py stories/one-lie-left.json /tmp/one-lie-left-frames \
  /tmp/one-lie-left.wav /tmp/one-lie-left-animatic.mp4
node scripts/render_story_review.mjs stories/one-lie-left.json /tmp/one-lie-left.words.json \
  /tmp/one-lie-left-final final
# Use the image sequence pattern printed by the renderer.
ffmpeg -framerate 30 -i /tmp/one-lie-left-final/frames/element-%04d.jpeg \
  -i /tmp/one-lie-left.wav -c:v libx264 -crf 16 -preset fast -pix_fmt yuv420p \
  -c:a aac -b:a 128k -movflags +faststart /tmp/one-lie-left.mp4
```
