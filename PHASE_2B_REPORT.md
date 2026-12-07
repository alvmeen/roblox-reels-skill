# Phase 2B · Isolated rendering benchmarks and JSON story engine

Phase 2B uses the Phase 2 Hat Town checkout at base commit `fd5397d9f4dd28640caabd70c4ccf7bcf8c03047` and retains the existing Phase 2 work. All renders used the existing cloud machine, without paid APIs, additional infrastructure, or mobile application work. The earlier Phase 2 report remains the reference for the original full-resolution render. [Phase 2 report](PHASE_2_REPORT.md)

## Full-length exports

Both deliverables are **30.000 s** MP4s at **720 × 1280 and 30 fps**, with 900 H.264 frames and mono 24 kHz AAC. The resize-matched WebGL path was used for both final exports. Each job ran in isolation at concurrency 2.

| Story | Initial job time | Final job time | Final picture render | Final average CPU | Final peak RSS | Final file size |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [The Last Lantern](out/phase-2b/last-lantern.mp4) | 488.14 s | **250.71 s** | 241.67 s | 381.8% | 1,739.6 MiB | 15,111,353 bytes |
| [The Gravity Cube](out/phase-2b/gravity-cube.mp4) | 297.83 s | **167.59 s** | 157.00 s | 378.0% | 1,687.2 MiB | 10,112,708 bytes |

**The 150-second end-to-end target was not reached.** Matching the buffer to the output reduced full-job time by **48.6%** in the town and **43.7%** in the classroom. The classroom missed by **17.59 s**. Picture-only times fell from **479.67 s** to **241.67 s** and from **285.30 s** to **157.00 s**, respectively. Picture throughput for the final jobs was **3.72 fps** in the town and **5.73 fps** in the classroom. Total job times also include Kokoro synthesis and muxing. The classroom rerender corrected one character name in the dialogue and captions. [Town initial metrics](out/phase-2b/last-lantern-first-pass.render.json) · [Town final metrics](out/phase-2b/last-lantern.render.json) · [Classroom initial metrics](out/phase-2b/gravity-cube-first-pass.render.json) · [Classroom final metrics](out/phase-2b/gravity-cube.render.json)

Both final MP4s passed full FFmpeg decode with `-xerror` and metadata assertions for codec, dimensions, frame count and audio/video durations. At the chosen thresholds FFmpeg flagged no black segments of 0.15 s or longer and no frozen segments of 0.75 s or longer. Frame sheets from the exported MP4s show all six shots of each story, including the revised classroom caption. [Town frame sheet](out/phase-2b/last-lantern.frames.jpg) · [Classroom frame sheet](out/phase-2b/gravity-cube.frames.jpg) · [Town QA log](out/phase-2b/last-lantern.qa.log) · [Classroom QA log](out/phase-2b/gravity-cube.qa.log)

Phase 2's historical version took 1,130.04 s to render at 1080 × 1920 while sharing the machine with Hat Town. The historical full-run difference combines changes in resolution, encoding preset, workload and isolation. The isolated matched clips below provide the legacy-to-v1 comparison. The two full v1 passes isolate the effect of the output-matched buffer more closely.

## Benchmark method

The isolated benchmark uses frames **532–555 inclusive** of *The Last Lantern*, a 24-frame portion of the staircase shot. The legacy and v1 data-driven versions use the same cast, location, shot duration, camera and caption for that interval. Prop staging and shadow behavior differ slightly, so the engine profile comparisons below provide a narrower view of specific changes. Jobs were submitted sequentially. The cloud VM had a four-CPU cgroup quota and no exposed GPU device. The runs used Chromium 156, SwiftShader via `--gl=swangle`, 30 fps, H.264, CRF 18 and x264 `veryfast`.

Wall times include bundling, Chromium startup, capture and encoding. CPU is observed process-tree CPU averaged over elapsed time and expressed as a percentage of one logical CPU. Memory is peak sampled process-tree RSS in MiB. RSS can count shared Chromium pages multiple times. Very short processes and between-sample peaks can escape sampling. Each cell reports one run. Capacity planning needs repeated trials. The initial optimized build had a cold bundle. A warm retry at 540 × 960 is shown in the main comparison.

### Isolated concurrency sweep at 540 × 960

| Concurrency | Legacy wall | v1 wall | Legacy CPU | v1 CPU | Legacy RSS | v1 RSS |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 23.07 s | 20.98 s | 301.7% | 299.9% | 1,588.3 MiB | 1,653.4 MiB |
| 2 | 21.93 s | 18.12 s | 319.9% | 326.4% | 1,861.6 MiB | 1,764.3 MiB |
| 3 | 20.94 s | 19.40 s | 332.7% | 331.3% | 2,101.4 MiB | 1,614.9 MiB |
| 4 | 22.99 s | 20.57 s | 330.3% | 330.8% | 2,338.8 MiB | 2,104.3 MiB |

Concurrency 3 posted the fastest legacy time. Concurrency 2 posted the fastest observed v1 time and was used for the full exports. The Chromium render tabs share a multithreaded software GPU process, so concurrency 1 can consume several CPU cores. The small latency and RSS differences between runs need repetition before choosing a worker-wide default.

### Resolution comparison at concurrency 2

| Output | Legacy wall | v1 optimized wall | Legacy peak RSS | v1 peak RSS |
| --- | ---: | ---: | ---: | ---: |
| 540 × 960 | 21.93 s | 18.12 s warm redraw | 1,861.6 MiB | 1,764.3 MiB |
| 720 × 1280 | 20.05 s | 19.58 s | 1,878.9 MiB | 1,778.5 MiB |
| 1080 × 1920 | 21.09 s | 21.22 s | 1,896.6 MiB | 1,797.5 MiB |

FFprobe verified the three legacy output dimensions and complete 24-frame streams. The initial cold optimized run at 540 × 960 took **29.68 s** and **2,304.0 MiB**, including a **13.18 s** bundle phase. The warm sample at 540 was 17.4% quicker than the corresponding legacy run. The differences at 720 and 1080 were small and could reflect run-to-run variation. Short jobs contain enough browser and bundle overhead to mask scaling differences. An isolated follow-up at 720 × 1280 over 60 identical frame indices (510–569) measured **52.01 s** and **2,310.8 MiB** for the legacy composition, versus **50.60 s** and **2,280.4 MiB** for v1. Observed process CPU fell from **167.65** to **158.58 CPU-seconds**. This longer window supports a modest speedup at 720. [Raw benchmark metrics and logs](out/phase-2b)

### Matching the WebGL buffer to the output

The scale tests above used the default ThreeCanvas pixel-ratio range. Remotion's `--scale` controls the screenshot size via the Chromium device scale factor, while React Three Fiber's default minimum device pixel ratio is 1. Browser diagnostics showed a **1080 × 1920** WebGL buffer even for a **540 × 960** export. Lower output sizes still paid for a full-resolution WebGL draw.

In the 720 × 1280 60-frame window, an explicit `dpr` derived from Chromium's device scale factor set the buffer to **720 × 1280**. Wall time dropped from **50.60 s to 24.86 s**, sampled CPU from **158.58 to 79.32 CPU-seconds**, and peak sampled RSS from **2,280.4 to 1,763.2 MiB**. Bundle and startup time are included in both runs. The frame pair shows the same composition and captions, with slightly sharper alias edges in the lower internal raster. The full export command exposes this path as `--match-raster-scale`. [WebGL buffer comparison](out/phase-2b/raster-scale-ab.jpg) · [Scale-matched metrics](out/phase-2b/after-720-scale-matched.json)

## Rendering bottlenecks and quality tradeoffs

| 540 × 960 engine profile | Wall time | CPU | Peak RSS | What changed |
| --- | ---: | ---: | ---: | --- |
| Optimized, warm | 18.12 s | 326.4% | 1,764.3 MiB | Batched scenery, cached static shadows, procedural contact shadows, MSAA off |
| Dynamic | 24.97 s | 286.3% | 1,867.5 MiB | Recomputed shadows, moving shadow casters and MSAA. Actor contact shadows disabled |
| Unbatched | 19.66 s | 326.2% | 1,745.5 MiB | Kept original static meshes |
| No static ink | 18.06 s | 324.5% | 1,753.9 MiB | Removed static scenery outlines while retaining actor outlines |
| No shadow map | 14.46 s | 306.9% | 1,735.8 MiB | Disabled the shadow map while retaining contact shadows |
| MSAA | 19.71 s | 328.5% | 1,896.5 MiB | Restored canvas antialiasing with the other optimized settings |

- **Shadows and lighting.** The default reuses one 1024 × 1024 directional shadow map for the immutable set. Movable actors use soft contact shadows, and props can brighten through emissive materials. This preserves grounded characters and toony directional shading while removing moving cast shadows. The legacy lantern also uses a point light after relighting. The v1 emissive bulb creates a visible glow color with less spill onto faces. The dynamic benchmark combines several changes, including MSAA. It cannot isolate the cost of the point light. The no-shadow-map control saved 3.66 s of sample wall time. The default keeps the structural shadows for depth.
- **Draw calls and outlines.** The engine batches spatially grouped static meshes that share a material and shadow flags, leaving multi-material signs and animated rigs separate. Submitted static mesh candidates dropped from 900 to 143. At nominal frame 533, the browser reported 253 draws and 3,758 triangles unbatched versus 157 draws and 6,730 triangles batched. The coarser batches trade culling precision for fewer draw submissions. Removing static outlines cut triangles in the sampled view and barely changed the warm wall time, so the default retains the ink treatment.
- **Textures.** Existing face, material and box geometry caches remain in use. Staging constructs a world once per mounted canvas and applies frame-dependent transforms and cached face maps on subsequent frames. The sampled view reported nine renderer textures, including the shadow-map texture, and eight with the shadow map disabled. These are resident WebGL texture counts. Canvas generation time and allocation counts remain unmeasured. Browser setup still repeats across render tabs, and the town constructor still builds its legacy cast before the new engine removes it from the set.
- **Capture and Chromium.** The browser log explicitly reported that `Page.remotionCreateFramePool` was unavailable and that the renderer fell back to encoded screenshots. Shared-memory capture requires the supported Remotion browser. The recommended patched browser URL on `remotion.media` returned proxy HTTP 403 from this VM. Hardware acceleration was unavailable. Short-clip results point to software rendering, capture and setup as limits that a lower mesh count alone cannot remove.
- **Encoding.** Remotion piped MJPEG frames to software libx264 with parallel encoding enabled. The final FFmpeg mux copies the picture stream and encodes only the dialogue and sound-effects track. The Phase 2 baseline used a different encoding configuration, so this phase uses one preset for both sides of the matched short-clip comparison. An isolated 12-second decode-and-re-encode control at 720 × 1280 and CRF 18 took **3.11 s** with `veryfast` and **6.70 s** with `medium`. Output size was 4,571,940 bytes versus 3,145,776 bytes. This includes decoding the same input and omits software WebGL and screenshot work. The encode preset matters for time and size, and the rendering pipeline remains the larger cost. [Veryfast measurements](out/phase-2b/encode-veryfast.json) · [Medium measurements](out/phase-2b/encode-medium.json)

The paired screen sample preserves character silhouettes, face styling, camera framing and captions. Differences include simplified actor shadows, less colored spill from the lantern, and more visible edge aliasing with MSAA disabled. There was no formal perceptual panel or colorimetric score. [Before/after frame pair](out/phase-2b/visual-ab.jpg)

## JSON engine and reusable classroom

`StoryEngine` is a separate Remotion entry point. Both stories run through one composition, one actor/prop pose evaluator and one audio pipeline. The wrapper validates input against a Draft 2020-12 JSON Schema, validates actor, speaker and prop references, and sends the file's data as Remotion input props. Remotion derives duration from shot lengths. The frame evaluator sets poses, transforms, emissive prop cues and overlay text from the selected shot. The legacy Phase 2 composition remains available as the benchmark control.

- The v1 contract defines environment IDs, character palettes and rig options, camera position and aim interpolation, FOV, actor positions, expressions and actions, dialogue/speakers, prop tracks and effects. Runtime checks rejected an unknown version, missing actor and speaker references, a malformed camera vector and a non-finite coordinate. Both fixtures validate to 900 frames. [Versioned schema](skills/roblox-reels/templates/hat-town/stories/story-v1.schema.json)
- *The Last Lantern* ports the previously shown town story to the v1 fixture. *The Gravity Cube* is a different story with two original characters, six shots and the new classroom preset, built from procedural walls, board, windows, desks and lab table. The files control the authored shots without any story-specific TypeScript. [Town story](skills/roblox-reels/templates/hat-town/stories/last-lantern.json) · [Classroom story](skills/roblox-reels/templates/hat-town/stories/gravity-cube.json)
- Environment IDs select built-in procedural presets. Adding a new preset or gesture implementation requires an engine change. Lip movement is an expression toggle for configured speakers, without phoneme alignment. The format accepts a bounded set of procedural primitives and validated values. The validated command-line wrapper is the supported render path.

## Voice and audio

The direct Hugging Face Kokoro config endpoint still returned proxy HTTP 403. The local workaround used the public `model-files-v1.0` assets from the Kokoro ONNX project release over HTTPS, `kokoro-onnx==0.5.0`, and ONNX Runtime CPU. A standalone classroom soundtrack synthesized six lines and effects in **11.71 s** and probed as **30.000 s**, mono 24 kHz. Both full-length stories use the same Kokoro path with the `af_heart` voice. The older Flite path remains an explicit no-model fallback in the runner. [Kokoro ONNX release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0)

| Local speech option | Result |
| --- | --- |
| Kokoro ONNX | Neural dialogue ran in this cloud VM. The release route avoids relying on an allowed Hugging Face endpoint at render time. Each job loads one ONNX session for its lines. |
| Flite | Existing FFmpeg filter provides an offline fallback with lower model/setup overhead and a more synthetic voice. |
| Piper | A lightweight local neural alternative. The actively maintained implementation is GPL-3.0 and voice model terms are separate. No Piper model was downloaded or tested in this phase. [Piper implementation](https://github.com/OHF-Voice/piper1-gpl) |
| Original Kokoro plus faster-whisper | The repository's Hugging Face-backed build remains blocked in this environment. Word-level alignment and lip-sync were outside this run. |

The audio mixer uses **only dialogue and original synthesized chimes, taps and whooshes**. Voice lines that exceed their shot budget are time-compressed with pitch-preserving atempo up to 2×, or rejected if they still cannot fit.

The downloaded artifacts had these SHA-256 digests. They identify the tested files, pending publisher digest verification for a production supply chain:

- `kokoro-v1.0.onnx` · `7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5`
- `voices-v1.0.bin` · `bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d`

## Commercial licensing and asset inventory

| Reused component | Findings and pre-release action |
| --- | --- |
| Remotion 4.0.549 | The installed v4 license allows evaluation for suitability outside commercial use. It also lists individuals, nonprofits, and for-profit organizations with up to three employees as free-license eligible. Other for-profit organizations need a Company License for commercial use. Confirm eligibility and the current product and usage terms before operating a commercial rendering service. This evaluation used no purchased license. [Remotion license terms and pricing](https://www.remotion.dev/docs/license) |
| Town set and block-character rigs | The reused meshes, character code, procedural faces and textures come from `skills/roblox-reels`, identified in the repository as original MIT-licensed work. Retain the MIT notice when copying or redistributing the code. New classroom geometry, new characters, story text and effects were created for this phase. The new exports use the procedural source geometry and textures. [Repository license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md) |
| Repository demo audio | The three bundled MP3s have no attached license statement. They were excluded from both new exports. [Third-party notices](THIRD_PARTY_NOTICES.md) |
| DejaVu Sans | Used for captions and procedural sign textures. The Debian package identifies Bitstream Vera terms with DejaVu changes in the public domain. No font binary is embedded in the MP4. Preserve the notices when redistributing the font software. [DejaVu license](https://dejavu-fonts.github.io/License.html) |
| Kokoro and Kokoro ONNX | The publisher describes the Kokoro weights as Apache 2.0. The ONNX wrapper is MIT. Keep third-party notices for redistributed software and weights. Confirm the specific released voice artifact's attribution and voice provenance before retail deployment. Neither model binaries nor the voice pack are included in these MP4s. [Kokoro license](https://github.com/hexgrad/kokoro/blob/main/LICENSE) · [ONNX wrapper license](https://github.com/thewh1teagle/kokoro-onnx/blob/main/LICENSE) |
| Runtime and codec tooling | Three.js, React and React Three Fiber are MIT. The Debian FFmpeg build enables GPL components, including libx264. Shipping a render worker or binary bundle requires its own software notices and distribution review. For commercial H.264/AAC distribution, review codec obligations for the applicable use and jurisdictions. [Three.js license](https://github.com/mrdoob/three.js/blob/dev/LICENSE) · [FFmpeg legal information](https://ffmpeg.org/legal.html) |

## Next steps toward 2.5 minutes

A 900-frame video needs an average of at least **6 delivered frames per second**, including overhead for the full-job target. First, validate the version-matched Remotion browser on an approved setup and confirm the log reports shared-memory capture. Compare it against the current screenshot path on the same storyboard and frame windows. Then reuse a warm bundle and browser worker, profile shadow and capture durations separately, and measure two or more isolated 900-frame runs at the chosen concurrency. A GPU-backed comparison would need explicit infrastructure approval.

For production JSON jobs, add deterministic per-frame regression tests, cached/prebuilt sets, clearer asset and room-size budgets and proper shot-level phoneme timing. Retain accessible captions and preserve shot motion while evaluating further reductions in screenshot overhead. The new classroom and town establish the v1 contract for those comparisons.

## Reproduction

From `skills/roblox-reels/templates/hat-town` with the Phase 2 npm environment and Python packages `jsonschema`, `numpy` and, for neural speech, `kokoro-onnx==0.5.0`:

```bash
base=/workspace/.roblox-reels-env
out=/workspace/roblox-reels-skill/out/phase-2b
export XDG_CACHE_HOME="$base/xdg-cache"
./node_modules/.bin/tsc --noEmit
"$base/venv/bin/python" scripts/render_story.py stories/last-lantern.json \
  "$out/last-lantern.mp4" --width 720 --concurrency 2 --match-raster-scale --kokoro-models "$base/phase2b-models"
"$base/venv/bin/python" scripts/render_story.py stories/gravity-cube.json \
  "$out/gravity-cube.mp4" --width 720 --concurrency 2 --match-raster-scale --kokoro-models "$base/phase2b-models"
```

Omit `--kokoro-models` to select offline Flite. The runner emits separate picture-render resource measurements and overall job wall time next to each MP4. The benchmark control is the existing `src/index.ts` entry with composition `LastLantern` and `--frames=532-555`.
