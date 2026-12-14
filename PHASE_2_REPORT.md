# Phase 2 · Block-style story video proof of concept

## Scope

The base checkout was `alvmeen/roblox-reels-skill` at `fd5397d9f4dd28640caabd70c4ccf7bcf8c03047`. The work focused on the documented Hat Town workflow and a second composition, *The Last Lantern*, built with its original town and character rigs. The original story uses six five-second shots, burned-in captions, offline speech synthesis, and a generated score and effects. The project contains no mobile application work. The renders ran on the supplied cloud machine without paid APIs or newly provisioned infrastructure.

## Rendering architecture

1. `src/index.ts` registers `Root.tsx`, which exposes Remotion compositions with IDs, frame counts, dimensions, and frame rates.
2. `src/hat/HatTown.tsx` mounts a React Three Fiber canvas through Remotion's `ThreeCanvas`. The `World` constructs the town, lights, props and articulated block characters. `kit.ts` provides toon shading, outline meshes, procedural canvas textures and stickers. `chars.ts` builds the character rigs and swaps cached face textures for expressions, speech and blinks.
3. The Hat Town `Director` in `story.ts` positions the camera and poses the scene using the current frame. It converts word timing from `words.json` into shot boundaries and animation cues. Its camera path, cast blocking, hat counts and expressions are authored in TypeScript.
4. Remotion bundles the entry point and renders frame requests in Chromium with WebGL. The tested path uses SwiftShader via `--gl=swangle` and Remotion's FFmpeg encoding. The repository's separate `build.sh` normally generates narration with Kokoro, aligns words with faster-whisper, mixes audio, renders picture, generates caption tracks and runs QA.
5. `src/lantern/Lantern.tsx` consumes `story.json` to select a shot by frame, interpolate camera and actor paths, pose the existing rigs and animate a new lantern, spark and staircase. It uses the same `World`, `Char` and toon mesh helpers. A separate `soundtrack.py` reads the same scene text and timing, synthesizes narration with FFmpeg’s local Flite filter and mixes an original score and sound effects. The mux step copies the encoded video and adds AAC audio.

Paths under `src/` are relative to [the Hat Town template](skills/roblox-reels/templates/hat-town).

## Dependency and installation review

- Reviewed the main template manifest, root installer, render orchestration, lifecycle entries in the installed npm tree, Python speech/alignment entry points and third-party notices. The root installer's documented remote pipe-to-shell path updates a separate Git clone and deletes existing skill destination directories before copying. The proof of concept used the local checkout and direct commands.
- Re-ran installation with `npm install --ignore-scripts --no-save --no-package-lock --cache /workspace/.roblox-reels-env/npm-cache @types/react@18.3.31`. The template has no checked-in lockfile. Among 268 installed package manifests, one declared an npm installation lifecycle hook, esbuild's `node install.js` postinstall. The renderer executed with lifecycle hooks disabled and the locally resolved platform package.
- The installed versions included Node **24.22.3**, npm **11.19.1**, Remotion CLI/renderer/Three integration **4.0.549**, React and React DOM **18.3.1**, React Three Fiber **8.18.0**, Three.js **0.170.0**, TypeScript **5.9.3**, Chromium **156.0.8078.79** and FFmpeg **7.1.5**.
- A disposable npm lockfile resolved the manifest with the React type pin. `npm audit --json` returned zero advisories for that resolution. This checks the npm advisory database for the temporary dependency graph. It does not certify installed package contents, the broader skill collection, system tools or Python wheels.
- Reused the onboarding Python 3.12 virtual environment at `/workspace/.roblox-reels-env/venv`. It includes NumPy, Pillow, SciPy, SoundFile, CPU Torch, Kokoro, faster-whisper and the English spaCy model. The new soundtrack only requires NumPy and a Flite-enabled FFmpeg build.

## Rendered deliverables and benchmark

| Export | Verified format | Picture render wall time | CPU during picture render | Peak sampled RSS | Final file size |
| --- | --- | ---: | ---: | ---: | ---: |
| [Hat Town](out/phase-2/hat-town-source.mp4) | 540 × 960, 30 fps, 1,260 frames, 42.000 s picture, H.264 + stereo AAC | 22m 01.92s | Partial measurement only | 2,103.0 MiB during the last 17m 10.61s of sampling | 11,720,804 bytes |
| [The Last Lantern](out/phase-2/last-lantern.mp4) | **1080 × 1920**, 30 fps, 900 frames, **30.000 s**, H.264 + stereo AAC | **18m 50.04s** | **2,284.54 CPU-seconds**, averaging **202.2% of one logical CPU** | **1,986.2 MiB** | **25,298,729 bytes** |

Hat Town's picture was rendered from the existing composition at half scale, with every frame rendered. The separate viewing copy adds the repository's caption cues and uses only the audio track from the packaged sample. The packaged video stream was never used as picture input. Its AAC stream extends 5 ms past the 42.000-second video. [Hat Town picture-only render](out/phase-2/hat-town-picture.mp4)

The Last Lantern rendered at native resolution, with no upscaling. FFmpeg muxed the locally generated soundtrack without re-encoding the picture. Its render delivered approximately 0.80 output frames per wall-clock second on this machine. [Six-shot frame sheet](out/phase-2/last-lantern-storyboard.jpg)

The wall timings include bundling, Chromium startup, frame rendering and Remotion's H.264 encode. They exclude dependency installation, audio generation, final packaging and QA. Hat Town ran at concurrency 3 and the original ran at concurrency 2, with overlapping execution on the same four-CPU quota. The original's Linux process-tree sampler took 2,190 samples at roughly 0.5-second intervals. CPU estimates sum observed process CPU time and can miss short-lived children or final intervals. Summed RSS can count shared pages more than once and may miss between-sample peaks. Hat Town's initial wrapper missed detached Chromium processes and captured only 81.35 CPU-seconds of reaped work, so that number is not a usable job CPU total. A supplemental process-tree sampler captured Hat Town's RSS after rendering had started. [Original metrics](out/phase-2/last-lantern-metrics.json) · [Hat Town wall time](out/phase-2/hat-town-metrics.json) · [Hat Town RSS window](out/phase-2/hat-town-browser-rss.json)

### Validation

- Ran `tsc --noEmit`, Python dependency checks, six original shot renders and both full composition renders successfully. Both final MP4 files passed full FFmpeg decoding with `-xerror`. FFprobe checks confirmed video and audio codecs, dimensions, frame counts, duration and file size. [Hat Town probe](out/phase-2/hat-town-probe.json) · [Original probe](out/phase-2/last-lantern-probe.json)
- Inspected representative frames from both final exports and all six original storyboard shots. FFmpeg flagged no black runs of 0.15 seconds or longer and no freezes of 0.75 seconds or longer at the configured thresholds. Decoded audio peaked at −1.2 dBFS for Hat Town and −0.9 dBFS for the original. [Hat Town QA log](out/phase-2/hat-town-source-qa.log) · [Original QA log](out/phase-2/last-lantern-qa.log)

## Errors and limitations

| Observed issue | Effect and resolution |
| --- | --- |
| React 19 type definitions were selected for a React 18 template during onboarding. | TypeScript reported that JSX `primitive` was missing. The local React 18 type pin passed `tsc --noEmit` without a manifest or lockfile edit. |
| TypeScript initially rejected imported JSON arrays as fixed-length camera coordinates. | Added validation of vectors and preset fields before the type assertion. The corrected composition passed type checking and six thumbnail renders. |
| Kokoro requested a model config from Hugging Face and the cloud proxy returned HTTP 403. | The repository's fresh Kokoro narration and faster-whisper full-chain build remain unverified. The finished Hat Town version uses the packaged soundtrack. The new story uses local Flite. |
| The font location hard-coded in the legacy caption script is absent on this Debian image. | DejaVu Sans is installed under `/usr/share/fonts/truetype/dejavu`. The new composition uses CSS text, and the Hat Town sample uses an FFmpeg ASS overlay with the bundled caption cue data. Fontconfig warned about its cache directory during the overlay, but the output decoded and the captions appeared in the inspected frame. |
| The supplied machine has a four-CPU cgroup quota, 32 GiB memory limit and no exposed `/dev/dri`. | All measured rendering used software GL. CPU/GPU throughput, hosting cost and capacity on a production fleet are untested. |
| The sample render and original render overlapped on the same machine. | Wall times characterize this run under contention. Re-run single-job benchmarks for capacity planning. |

## Can this become a reusable JSON-driven engine?

**Yes, for a bounded catalog of sets, characters, camera moves, and animation presets.** The original reel demonstrates that shot duration, narration, camera moves, cast positions, expressions, gesture presets, and prop cues can drive the existing frame-based renderer from a JSON file. Shot order and duration determine the composition length, and the same captions feed the audio generator. It still bundles one fixture and uses a fixed town, cast and lantern-specific prop behavior. It has no general scene graph, arbitrary animation import, remote job API or AI story planning service.

A production version can build on this split:

| Layer | Proposed responsibility |
| --- | --- |
| Story compiler | Take a structured storyboard, resolve asset and actor IDs, validate dimensions, duration and resource limits, then emit a deterministic frame timeline. Start with a versioned JSON Schema and reject unknown keys or unresolved references. |
| Scene library | Factor the existing world into reusable sets, rigs, props, lighting and reusable actions. Give each a stable ID. Keep renderer code responsible for interpreting data. |
| Rendering | Pass the validated timeline as Remotion input props and compute composition metadata from it. Bundle once per renderer version, then render jobs on warm workers with pinned Chromium and consistent fonts. Test representative frame boundaries and out-of-order requests. |
| Speech and postproduction | Generate and align narration separately. Use word timings to build caption and lip-sync tracks. Keep rights-cleared assets and collect version and attribution metadata for each job. |
| Performance and cost | Profile shadow passes, draw calls and texture memory with single-job and concurrent tests. Measure p50/p95 render time across a representative scene matrix. Benchmark GPU acceleration before purchasing capacity. Watch sustained browser memory and release procedural textures and meshes between jobs. |

The next engineering milestone is a schema-backed render entry point that can produce a second set and multiple distinct stories by changing input data alone. Measure output quality and throughput before committing to app integration. Review the installed Remotion 4 license for commercial deployment. It includes evaluation eligibility and different terms for qualifying organizations. The sample music files have no attached license statement in `THIRD_PARTY_NOTICES.md`. Keep the bundled soundtrack for internal evaluation unless the rights are cleared. The original reel uses synthesized score and effects.

## Reproduction

From the template directory on the prepared machine:

```bash
export XDG_CACHE_HOME=/workspace/.roblox-reels-env/xdg-cache
output=/workspace/roblox-reels-skill/out/phase-2
mkdir -p "$output"
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/remotion render src/index.ts HatTown "$output/hat-town-picture.mp4" \
  --browser-executable=/usr/bin/chromium --gl=swangle --scale=0.5 --concurrency=3 --codec=h264 --crf=19
/workspace/.roblox-reels-env/venv/bin/python src/lantern/soundtrack.py "$output/last-lantern.wav"
python3 ../../scripts/measure_render.py "$output/last-lantern-metrics.json" "$output/last-lantern-render.log" -- \
  ./node_modules/.bin/remotion render src/index.ts LastLantern "$output/last-lantern-picture.mp4" \
  --browser-executable=/usr/bin/chromium --gl=swangle --concurrency=2 --codec=h264 --crf=18
ffmpeg -y -v error -i "$output/last-lantern-picture.mp4" -i "$output/last-lantern.wav" \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -movflags +faststart "$output/last-lantern.mp4"
```

For the Hat Town viewing copy, use the [generated cue overlay](out/phase-2/hat-town.ass) with `hat-town-picture.mp4` as input 0 and `docs/sample/hat-town.mp4` as input 1:

```bash
ffmpeg -y -v error -i "$output/hat-town-picture.mp4" -i ../../../../docs/sample/hat-town.mp4 \
  -map 0:v:0 -map 1:a:0 -vf "ass=$output/hat-town.ass" -c:v libx264 -preset fast -crf 19 \
  -threads 2 -pix_fmt yuv420p -c:a copy -t 42 -movflags +faststart "$output/hat-town-source.mp4"
```
