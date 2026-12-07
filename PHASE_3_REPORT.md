# Phase 3 · The Light He Built

## Story and deliverables

*The Light He Built* is an original vertical short about Eli, a boy whose classmate mocks his worn shoes. A teacher encourages him to build something. His family cannot afford a kit, so he makes a lamp out of cardboard. Years later, he opens a workshop and gives a child with the same worry the welcome he once needed. The opening insult and closing question use shoes to connect the two scenes.

| Time | Scene | Story beat |
| --- | --- | --- |
| 0:00–0:04 | Classroom | An over-the-shoulder shot opens on the insult and Eli's reaction. |
| 0:04–0:07.5 | Classroom | His teacher offers a concrete way forward. |
| 0:07.5–0:11 | House interior | His mother offers cardboard when the family cannot afford a kit. |
| 0:11–0:15 | Bedroom | A push-in follows Eli's first working lamp. |
| 0:15–0:19 | Modern street | A tracking shot and time card reveal him as an adult and show the lit block. |
| 0:19–0:23 | Modern street | The wide shot establishes his workshop and the approaching child. |
| 0:23–0:26 | Modern street | The child asks whether their shoes will keep them out. |
| 0:26–0:30 | Modern street | Eli welcomes the child and hands over the lamp. |

[Final MP4](out/phase-3/the-light-he-built.mp4) · [Storyboard contact sheet](out/phase-3/the-light-he-built.storyboard.jpg) · [Full-resolution storyboard frames](out/phase-3/storyboard) · [Story JSON](skills/roblox-reels/templates/hat-town/stories/the-light-he-built.json)

The final export is **30.000 seconds**, with **900 H.264 frames at 1080 × 1920 and 30 fps** and a 24 kHz mono AAC track. The MP4 is **29,519,461 bytes**. The picture stage took **585.88 seconds** and peaked at **1,984.2 MiB** of sampled process-tree RSS. The full job took **598.16 seconds**, including **11.87 seconds** for speech, forced alignment and effects. The run used software Chromium on the existing four-CPU-quota machine, with concurrency 2.

The contact sheet and nine 1080 × 1920 JPEGs were extracted from the final export at frames 48, 149, 278, 371, 504, 613, 742, 840 and 879.

## Engine changes

| Area | Implementation |
| --- | --- |
| Character rig | The cinematic rig has independent torso, neck, shoulder, elbow, hip and knee pivots, plus hand attachment points. Story data controls skin, clothes, shoes, accent colors, height, width and head scale. Six hair styles and four clothing silhouettes can be combined with glasses, backpack, bandage and earrings. |
| Motion | Twelve procedural actions cover idle, walk, run, jump, sit, talk, cry, laugh, point, wave, fall and celebrate. Shot-local cues use eased pose blending. Blends can continue smoothly when a new action interrupts a previous blend. The pose evaluator takes time as input so out-of-order frame requests do not depend on earlier frames. |
| Faces | Added happiness, sadness, anger, fear, surprise and confusion through independently shaped brows, eyes, mouths, tears, blush and sweat. Existing expressions remain available. Eye direction, blinking and speech-window mouth motion complement the expressions. |
| Camera | Close-up, tracking, over-the-shoulder, wide and dramatic-zoom presets support data-driven offsets, framing targets, drift, and field of view. The tracking camera follows an actor anchor. The over-the-shoulder camera uses the foreground actor and the subject as separate anchors. |
| Sets and lighting | The house uses timber flooring, a rug, furniture and warm light. The bedroom adds bedding, window lighting and a workbench. The modern street has a storefront, lit windows, practical streetlamps and planters. The classroom remains available. Directional, rim and hemisphere light, fog, practical light spill, static scenery shadows and soft actor contact shadows create depth. |
| Interaction | Actor tracks can turn a head toward another actor. Props attach to articulated hand pivots and can transfer between two hands over an authored interval. Animated prop visibility, motion and emissive changes support story events such as the prototype lighting up. |
| Captions and audio | Dialogue renders through local Kokoro ONNX with a voice ID per character and a configurable narrator. PocketSphinx forced-aligns the known words against the final fitted PCM. Timed, three-word caption groups highlight and animate the active word. The track contains dialogue and original tap and chime effects. |

The Remotion `StoryEngine` entry selects the renderer by schema version. Phase 2B v1 keeps its original behavior and v2 selects the cinematic rig, cameras, shots and wardrobe. A v2 story can mix built-in locations shot by shot. The validator checks environment and preset names, actor and prop references, camera anchors, gesture cue order, and handoff timing. Authoring an additional story within this asset and motion library requires a new JSON file. [Version 2 schema](skills/roblox-reels/templates/hat-town/stories/story-v2.schema.json) · [Cinematic renderer](skills/roblox-reels/templates/hat-town/src/engine/cinema/Cinema.tsx)

## Voice, captions and assets

The soundtrack used distinct Kokoro voice IDs for the school bully (`am_onyx`), teacher (`af_heart`), mother (`af_bella`), Eli (`am_adam`), adult Eli (`am_michael`), child (`af_sarah`) and narrator (`af_nicole`). The render did not use a score, background music or the repository's bundled MP3s. All 53 dialogue words were aligned to the finished speech, with monotonic positive-length intervals inside the 30-second timeline. Mouth shapes follow the speaking windows and use a procedural cadence.

New characters, textures, furniture, buildings and props use procedural geometry and drawing code. The classroom derives from the Phase 2B set. Typography uses DejaVu Sans. Kokoro runs from the Phase 2B local model files, and PocketSphinx uses its packaged English acoustic model and dictionary. Review the recorded Remotion and model/voice terms before commercial distribution. The project used the existing cloud environment, local inference and no paid services or newly provisioned infrastructure. [Phase 2B license and model review](PHASE_2B_REPORT.md) · [PocketSphinx project and licensing](https://github.com/cmusphinx/pocketsphinx)

## Validation and limitations

- TypeScript type checking passed. The v1 town and classroom fixtures, the v2 story and both schema documents validated. Invalid camera subjects, prop handoffs and out-of-order cue times were rejected. One compatibility still rendered through the current entry point for each Phase 2B v1 fixture.
- All 12 animation actions produced finite transforms at six sampled times. A motion test verified that an interrupted crossfade starts from the previous blended pose. The interruption fix was added after the render bundled. A comparison over all 1,560 visible actor-frame poses confirmed identical transforms for this story.
- Reviewed eight preflight shot stills before the full render. Reviewed the extracted contact sheet, including the handoff and the following reaction. The MP4 passed a full FFmpeg decode with `-xerror` and metadata assertions for resolution, codec, frame count and duration. Automated checks flagged no black runs of 0.15 seconds or longer and no freezes of 0.75 seconds or longer at the configured thresholds. Decoded audio peaked at −3.0 dBFS.
- Version 2 currently supports one spoken line per shot and lookup-based English alignment. Unknown words can require a dictionary entry or a wording change. The speech check confirms alignment coverage and interval ordering, with word boundary precision dependent on the acoustic model. Faces use a limited set of drawn mouth shapes.
- Object interactions use hand anchors and eased transfer. They have no grasp solver, collision detection or inverse kinematics. Custom locations and motions require adding a reusable preset to the renderer. Camera paths are authored and checked per story.

## Reproduce

From `skills/roblox-reels/templates/hat-town`, use the Phase 2B runtime and the existing Kokoro release assets. Install PocketSphinx in the same Python environment as NumPy, jsonschema and kokoro-onnx.

```bash
base=/workspace/.roblox-reels-env
out=/workspace/roblox-reels-skill/out/phase-3
export XDG_CACHE_HOME="$base/xdg-cache"
"$base/venv/bin/python" -m pip install 'pocketsphinx==5.0.4'
./node_modules/.bin/tsc --noEmit
"$base/venv/bin/python" scripts/render_story.py stories/the-light-he-built.json \
  "$out/the-light-he-built.mp4" --width 1080 --concurrency 2 \
  --kokoro-models "$base/phase2b-models" --voice af_nicole \
  --word-timings "$out/word-timings.json"
```

The quality preset renders with antialiasing, CRF 16 H.264 and local AAC muxing. Storyboard frame numbers use zero-based indices from the finished export.
