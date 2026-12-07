# Phase 3B · High-Fidelity Cinematic Rendering

## The Last Footprint

An empty street after a storm turns into a trail of cyan footprints. The scout follows them until the last print rises into a six-legged creature. The encounter ends with the creature backing away while a second glow stirs beyond it.

| Time | Shot | Visual beat |
| --- | --- | --- |
| 0–3.1 s | Tracking | Enter the wet, lantern-lit lane. The first prints appear behind the scout. |
| 3.1–6.5 s | Ground-level low angle | Follow the footprints as they ignite in sequence and lead into the fog. |
| 6.5–10.5 s | Dramatic push-in | The creature unfolds from the light. A magic pulse, drifting sparks and glowing fissures mark the change. |
| 10.5–13.1 s | Emotional close-up | The scout's eyes, brows and breathing carry the reaction. |
| 13.1–15 s | Creature low angle | Glowing eyes and articulated legs remain visible as the creature recoils. |

The sequence uses local Kokoro ONNX narration and original synthesized tap, chime and whoosh effects. The mix contains no music or imported recordings. The v3 pipeline forced-aligned all **33 words** to the fitted speech PCM. The in-picture caption shows the active word in bold yellow with a black outline and a short eased pop. [Story JSON](skills/roblox-reels/templates/hat-town/stories/the-last-footprint.json)

[Download the MP4](out/phase-3b/the-last-footprint.mp4) · [View the contact sheet](out/phase-3b/the-last-footprint.frames.jpg) · [Six full-resolution frames](out/phase-3b/frames)

## Rendering implementation

| Area | Delivered implementation |
| --- | --- |
| PBR surfaces | Three.js `MeshStandardMaterial` with controlled base color, roughness, metalness, and procedural map and bump inputs. Cobblestones, masonry blocks, layered plaster, timber grain, roof tiles and clothing weave have original painted texture maps. Mortar and stone relief contribute texture-space occlusion. |
| Lighting | Cool directional moon key, rim and hemisphere fill, two nearby warm lantern point lights, a camera-side spot and cyan interactive light near the trail. Windows, lantern glass, fissures and creature eyes emit into the HDR image. |
| Wet surfaces | Glossy cobblestones sit under a masked planar reflection. A mirrored camera renders a 448 × 796 reflection target. A shader uses irregular puddle coverage, ripples and three reflection samples so the road reads as broken wet patches. Objects and lights appear in the reflected scene. The mirror is limited to the ground plane. |
| Shadows and atmosphere | PCF-filtered 1536 × 1536 directional shadows, depth-based contact occlusion, exponential fog and additive cones simulate shafts around the lanterns and at the gate. Drifting points give the camera depth references through the fog. |
| Postprocessing | HDR render target with up to two multisamples. A combined depth-aware focus, contact occlusion, vignette and color-grade pass runs before `UnrealBloomPass`. `OutputPass` applies ACES filmic tone mapping and color-space conversion, then FXAA softens remaining high-contrast edges. The focus shader keeps actor-depth edges sharper while gathering nearby samples for out-of-focus areas. |
| Medieval set | Timber-framed buildings, overlapping slate roofs, chimneys, mullioned windows, timber doors with hinges, curbs, crates, iron streetlamps and a recessed stone gate are assembled procedurally. The street uses one environment preset across the sequence and can be reused in another v3 story. Equivalent static meshes share material and geometry batches. |
| Character and movement | The human rig carries over Phase 3's articulated actions and expressions. Physical cloth and hair materials, a rolled-edge outfit, backpack, bandage and brass hardware give it surface detail. A separate armored creature rig gives the sequence a six-legged silhouette, jointed limbs, two tiers of eyes, spines and side vents. The creature has idle, prowl, loom and recoil presets. The reveal scales the torso and limbs while changing eye emission, then returns control to the normal pose evaluator. |
| Events and camera | Timed footprint placement, actor-anchored cracks, spiraling energy rings and seeded particles are JSON cues. The data selects cast, transformations, reactions, offsets, aim, lens, focus and drift. Tracking, ground-level low angles, push-ins and close-ups are reusable camera configurations. |

The engine handles schema versions 1, 2 and 3 through the same Remotion entry point. The v3 contract selects the environment and render look. It also declares the two actor kinds, shot tracks, camera moves, visual effect intervals, sound cues and dialogue. Render timing stays frame-derived, including particle motion and the creature reveal. Adding another story with this library takes another JSON file. Adding a new creature morphology or environment takes a new engine preset. [Versioned schema](skills/roblox-reels/templates/hat-town/stories/story-v3.schema.json) · [v3 renderer](skills/roblox-reels/templates/hat-town/src/engine/noir/Noir.tsx)

## Three.js and Eevee investigation

| Option | Finding |
| --- | --- |
| Bundled Three.js addons | Three.js 0.170.0 includes `EffectComposer`, `UnrealBloomPass`, `OutputPass`, FXAA and `Reflector`. They worked in the existing React Three Fiber 8 and React 18 app without a new npm dependency. The custom focal pass combines a few effects using one depth input. [Three.js addons](https://github.com/mrdoob/three.js/tree/r170/examples/jsm/postprocessing) |
| Built-in SSAO and GTAO | Both are candidates for scenes that need stronger modeled contact and corner shading. They introduce more buffer work, including normal/depth stages and filtering. The delivered occlusion uses texture cues and a lightweight depth comparison. It can produce halos at depth discontinuities, so its influence is kept moderate. [GTAO pass](https://threejs.org/docs/pages/GTAOPass.html) |
| Built-in Bokeh, SMAA and temporal methods | BokehPass is useful when richer out-of-focus sampling warrants an additional depth render. SMAA is a candidate for a closer edge comparison. Temporal AA and afterimage effects need deliberate history initialization with Remotion's out-of-order frames. The export uses spatial sampling. [Three.js postprocessing documentation](https://threejs.org/manual/en/post-processing.html) |
| pmndrs postprocessing | Registry metadata for `postprocessing` 6.39.6 declares Three.js >=0.168 and <0.188, which includes the installed version. The tested metadata for the React wrapper 3.2.2 requires React 19 and React Three Fiber 9.7 or later. Integrating the core library avoids that upgrade, but it would need a separate compatibility and timing test. [Core library](https://github.com/pmndrs/postprocessing) · [React wrapper](https://github.com/pmndrs/react-postprocessing) |
| Blender Eevee | Blender **4.3.2** produced a **160 × 240** local PNG of a Principled-BSDF cube and floor with 8 Eevee samples in **22.71 s**, including first-render setup. It recovered from EGL context and read-only shader-cache warnings. This proves a local headless Eevee path can run. The actual story was not ported, so the probe does not compare equivalent quality or render speeds. Eevee offers a path to designed area lights, depth of field, volumetrics, probes and compositor glare while preserving the JSON staging contract through a separate exporter. [Eevee manual](https://docs.blender.org/manual/en/4.3/render/eevee/index.html) |

## Rendering performance and recovery

The first 1080 × 1920 picture render completed all 450 frames in **1,348.03 s**. The wrapper left no final MP4 after the cloud tool connection was interrupted, and its temporary picture was cleaned up. The retry used a native **900 × 1600** drawing buffer with the same postprocessing, antialiasing, lighting and CRF. Its picture and narration were persisted separately until the MP4 mux was complete.

The final picture render took **963.30 seconds (16m 03s)** at concurrency 2 on the four-CPU cloud machine. It consumed **3,263.98 sampled CPU-seconds**, averaged **338.8% of one logical CPU**, and peaked at **2,140.9 MiB** of sampled process-tree RSS. Chromium used software WebGL. The picture metric includes browser startup, frame capture and H.264 encoding. Narration and alignment took **8.41 seconds** separately. The MP4 contains **450 H.264 frames at 900 × 1600, 30 fps**, plus mono 24 kHz AAC. Both tracks are **15.000 seconds**. The file is **35,119,323 bytes**.

The final MP4 passed a full FFmpeg decode and metadata assertions. Black and freeze checks reported no flagged runs at 0.15 s and 0.75 s thresholds, respectively. The decoded audio peaked at −3.0 dBFS. Six 900 × 1600 JPEGs were extracted from the delivered MP4 at zero-based frames 56, 156, 243, 287, 350 and 420.

## Validation, limitations and recommendations

- TypeScript passed. The v1, v2 and v3 schemas and representative fixtures validated. The revised entry rendered a still from each legacy version and a v3 variant with different camera, wardrobe, reflectivity and bloom values. Five malformed v3 inputs were rejected, covering a missing footprint path, missing effect actor, disallowed creature action, reversed reveal and a footprint sequence that outlasted its effect. The v3 audio check confirmed every authored word had a positive, ordered interval inside 15 seconds. A deterministic-effects test passed for staggered footprint visibility, actor anchoring and repeated out-of-order particle samples.
- Five preflight camera stills were rendered and reviewed. The first pass clipped color and obscured the prints. The second pass dialed back cyan emission and bloom, softened the beam edges, moved facades into the lane framing and reframed the creature at a three-quarter angle.
- Screen-space depth effects are approximations. The focus filter uses eight samples and does not simulate lens aberrations. Fog cones approximate scattering and do not cast volumetric shadows. Planar puddle reflections provide believable reflected shapes without ray-traced glossy reflection on arbitrary surfaces. The creature transformation is a procedural scale and pose reveal, with energy and glow cues.
- The prototype demonstrates the requested art direction and an end-to-end render. Commercial quality still needs a visual review against a specific reference set, especially close-range detail, shot lighting, and readable silhouettes on dim mobile screens. Next, A/B one locked wide and one close-up against an Eevee port with identical staging. A dual-backend JSON exporter is worthwhile if that comparison materially improves the result.
- Materials, the cast and creature geometry, effects, and the scene are locally generated. The installed Three.js package is MIT. DejaVu fonts and the local Kokoro voice path follow the Phase 2B asset inventory. The work used no paid APIs, new infrastructure or mobile application development. [Phase 2B license review](PHASE_2B_REPORT.md)

## Reproduce

Use the Phase 3 Python environment with NumPy, jsonschema, PocketSphinx and Kokoro ONNX. The video uses the same Kokoro release files as Phase 2B.

```bash
cd skills/roblox-reels/templates/hat-town
base=/workspace/.roblox-reels-env
out=/workspace/roblox-reels-skill/out/phase-3b
export XDG_CACHE_HOME="$base/xdg-cache"
./node_modules/.bin/tsc --noEmit
"$base/venv/bin/python" scripts/render_story.py stories/the-last-footprint.json \
  "$out/the-last-footprint.mp4" --width 900 --match-raster-scale --concurrency 2 \
  --kokoro-models "$base/phase2b-models" --voice am_michael --word-timings "$out/words.json"
```
