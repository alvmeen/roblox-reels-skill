# Phase 3I · One Lie Left

## Reference and direction

I decoded the 90.42-second supplied reference and reviewed a two-second contact sheet across its full runtime, with quarter-second sampling of the first three seconds. The reference opens by moving down over a bright town toward its landmark and crowd as the narration explains the rule. Big floating dollars make the payoff visible. Through the rest of the video, aerials mark location and time changes, medium shots establish who is talking, and close-ups carry the emotional and comic turns. Brighter characters remain legible against purple night streets and the lit party frontage. Coins, flashes and large outlined yellow words punctuate turns in the story. Repeated appearances by the protagonist and the basketball payoff make the final return to the court meaningful.

*One Lie Left* borrows that approach to visual exposition. Teo’s collapsing score opens the film, the morning aerial explains the rule, and the film catches up to that first image when he lies to the crowd. The bright café and supermarket give way to the violet terrace. The tiny red zero wins a quiet beat before the confession. The discovery, handoff and early shift complete the story with physical and emotional consequences. The supplied reference is used only in the comparison board. The residential aerial still reads softer and less crowded than the reference’s civic plaza. The terrace comes closer in lighting contrast, with saturated signage behind clearly lit faces. The prop inserts are easier to read after the reframing, while the reference’s character-to-character posing is more natural.

## Review files

- [Script](docs/phase-3i/SCRIPT.md)
- [Storyboard](docs/phase-3i/STORYBOARD.md) · [Contact sheet](docs/phase-3i/storyboard-contact.jpg)
- [Animatic](docs/phase-3i/animatic.mp4) · [Reference comparison](docs/phase-3i/reference-comparison.jpg)
- [Story JSON](skills/roblox-reels/templates/hat-town/stories/one-lie-left.json)
- [1080 × 1920 stills](docs/phase-3i/stills)

The story uses the original modular Blender cast, Juniper Bay and original living-world interiors and props. All 30 shots, cast poses, action cues, prop exchanges, score states, effects, lighting and camera moves are in the version 2 story JSON. It uses local Kokoro and the engine’s synthesized cues. On-camera dialogue uses af_bella for Mira, am_michael for Teo and af_heart for Bea. The narration is written from Mira’s perspective and shares Bea’s af_heart voice in this mix. There is no music.

## Render and verification

The storyboard pass caught a gift insert hidden behind furniture and a foreground face blocking Bea’s reaction. I repositioned the gift, adjusted the reveal angle and moved Bea’s reaction camera to clear the obstruction. I checked all 30 boards, decoded the 360 × 640 animatic and sampled its timeline before starting the final render.

The initial attempt to render a moving 5 fps preview timed out in Chromium. A buffered retry advanced but remained too slow for the first framing pass, so the delivered animatic uses a still per shot, cut to the authored frame durations and the complete dialogue and effects mix. It checks composition, dialogue pacing and scene continuity. It provides no in-shot motion or moving mouth preview. Its yellow caption shows the word from the sampled frame.

Kokoro voice synthesis, word alignment and the effects mix took 82.23 seconds. The measured 720p render and encoding results will be recorded after verification.

The opening full-resolution diagnostics sampled 160–176 submitted draws and 49,932–51,962 triangles for Teo’s night close-up. The daylight aerial sampled 436–462 draws and 121,199–123,531 triangles. The first café diagnostic recorded 136 draws and 24,516 triangles. The town counters include compositor passes.

### Local graphics probes

On the same four frames of the opening at 720p, stock Chromium’s EGL path produced a decodable clip after increasing the browser timeout. Its three warm frames took 3.38–4.04 seconds each. A SwiftShader run with software compositing reported only 188 ms of total screenshot capture across four frames, but its warm frame times were 6.97–10.17 seconds because the delay moved to WebGL readback before capture. EGL with software compositing also decoded, with warm frame times of 2.55–6.02 seconds. These short probes ran alongside the final render and cannot establish an isolated baseline. No GPU was exposed. The existing browser also lacked the Remotion shared-memory capture protocol, and the remotion.media endpoint returned HTTP 403 in this environment.

## Limitations

- The existing facial rig provides discrete expression swaps, blink cycles and speech-gated mouth shapes. These are timed to speech activity rather than phoneme-specific visemes.
- Background guests are lightweight instanced figures. Their gestures read collectively and their hands and faces have limited individual articulation.
- The gift transfer interpolates between authored hand sockets with no inverse-kinematics grip solver.
- The reference uses denser landmark composition, more decorative storefronts, more spatially continuous reactions and larger particle accents. Matching its framing and rhythm does not close that asset and motion gap entirely.
- Chromium used software WebGL. A future local hardware comparison should capture WebGL renderer, hardware-backed shadows and bloom, readback cost and encoder cost separately on identical shot ranges. No GPU-backed result has been measured.

## Reproduce

Run from `skills/roblox-reels/templates/hat-town` with installed repository dependencies, Chromium, FFmpeg, Pillow and local Kokoro weights.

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
