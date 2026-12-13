# Phase 3H.3 · Juniper Bay living world

This phase adds frame-sampled background activity, furnished interior sets, interactive GLB props and reusable visual cues to the existing v2 renderer. The original modular cast and animation paths are reused. No AI story generation, paid service, third-party model, marketplace asset or Roblox-derived asset was used for the new work.

## Review assets

| Motion test | What to look for |
| --- | --- |
| [Residential street](docs/living-world/residential-motion.mp4) | Walkers, foreground run and dust, vehicle travel, a timed stop and a turn |
| [Supermarket exchange](docs/living-world/supermarket-motion.mp4) | A modular handoff, fixed checkout money prop, surprise and an animated progress cue |
| [Nighttime celebration](docs/living-world/party-motion.mp4) | Foreground modular action, surrounding cheering and interacting groups, coin shower, hearts, counters and confetti |

| 1080 × 1920 preview | Demonstrates |
| --- | --- |
| [Willow living room](docs/living-world/previews/willow-living.png) | Sofa, low table, books, phone, gift and hearts |
| [Juniper classroom](docs/living-world/previews/juniper-classroom.png) | Shared desk and chair modules, books, school bags, chalkboard and tears |
| [Basket supermarket](docs/living-world/previews/basket-supermarket.png) | Stocked shelves, checkout fixtures and bag exchange |
| [Cloud Cup café](docs/living-world/previews/cloud-cafe.png) | Counter, booths, tables, food, drinks, gift and impact flash |
| [Residential activity](docs/living-world/previews/residential-activity.png) | Moving vehicles, sidewalk walkers and distant layered ridges |
| [Terrace celebration](docs/living-world/previews/terrace-celebration.png) | Face lighting, party participants, animated numbers and colored particles |

[Editable Blender library](docs/living-world/living-world-library.blend) · [GLB manifest](skills/roblox-reels/templates/hat-town/public/living-world/manifest.json) · [Interior definitions](skills/roblox-reels/templates/hat-town/public/living-world/interiors.json) · [Original atlas](skills/roblox-reels/templates/hat-town/public/living-world/textures/town-atlas.png) · [JSON review scenes](skills/roblox-reels/templates/hat-town/stories/living-world-tests/)

## Background movement and atmosphere

In a Juniper Bay story, `town.activity.walkers` selects named sidewalk paths and specifies count and speed. Each group uses evenly staggered phases. `town.activity.gatherings` takes center, radius, count, action and optional cue time. Several groups fit in one shot. Their idle, chat, celebration and reaction templates use lightweight, instanced block figures. Hero characters still use the existing Blender kit.

`town.activity.traffic` takes a vehicle asset, ordered waypoint list, count, speed and optional waypoint stop. Vehicles traverse the exact authored path, blend orientation toward the next leg near a corner, dwell at the nominated waypoint and resume. Each car uses the existing medium-detail GLB when available. Populations are capped with `town.pedestrians` and `town.vehicles`. Absolute frame time drives all routes and poses, so render-tab concurrency and seeking do not change the output. With no activity block, Juniper Bay retains its existing static placement lists.

The existing buildings, layout and terrain GLBs were preserved. Two inexpensive, fog-separated ridge layers add a second horizon silhouette. Extra warm light pools near the main street lamps and commercial windows, with magenta lighting near the terrace, help separate the foreground from the night sky. More guests now surround the terrace action in the celebration JSON. Built-in camera and quality settings remain available.

## Interior and prop reuse

Four room shells, 15 loose prop models and one original 1024² sign/floor atlas were authored in Blender 4.3.2 and Pillow. The atlas is 4 MiB as uncompressed RGBA8, or about 5.33 MiB with a full mip chain. These figures describe the atlas itself. The interior catalog places furniture from the same library and adds **12 named interaction points**, including seat, presentation, checkout, pickup and serving positions. The rooms use intentionally open fronts for portrait cameras, side and back walls, lit window details, doors, practical pools and original signage. All lighting, furniture and graphics are local.

The new prop IDs are `coin`, `money`, `phone`, `schoolbag`, `books`, `sandwich`, `drink`, `shopping-bag`, `gift`, `basketball`, `table`, `chair`, `bench`, `bed` and `sofa`. A story declares a prop using `"library": "shopping-bag"` and can optionally retint it by material name. A shot can place it with `from` or a named interior `point`, attach it using `hold`, exchange it with `handoff`, and interpolate it to a fixed position using `release`. Existing props and handoff fields remain valid. Release uses authored timing and destination rather than rigid-body simulation.

## Effect reuse

The existing `floating` array accepts the original `counter`, `text`, `coins` and `sparkles`, plus `number`, `progress`, `hearts`, `tears`, `surprise`, `dust`, `impact` and `confetti`. Give a cue an actor or position, start time and duration. Offsets, tint, size, count and numeric endpoints can be configured where applicable. Number and progress tiles interpolate from `from` to `to`; percent progress is limited to 0–100. Confetti falls and rotates, dust stays close to the floor, tears sit near the face, and impact flashes radiate in the image plane. There are no scene IDs or story-specific switches in the renderer. Sound effects use the existing separate JSON cue array.

## Measurements and verification

Each motion test is a 720 × 1280 H.264 MP4 with AAC audio, 150 frames at 30 fps and a 5.00-second duration. The six stills are 1080 × 1920 PNGs rendered through the same Three.js story engine. The clips use local Kokoro narration and sound effects, with no background music.

| Test | Render wall time | End-to-end time | Peak RSS | Sampled CPU time | MP4 size | Draw calls / submitted triangles |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Residential street | 159.09 s | 163.03 s | 2,091.0 MiB | 427.01 s | 4,624,834 bytes | Separate 1080p diagnostic at frame 45, 607 / 143,219 warm and 1,091 / 242,473 with shadow update |
| Supermarket exchange | 75.38 s | 79.79 s | 2,021.9 MiB | 273.31 s | 4,087,449 bytes | 229–230 / 44,058–44,060 |
| Nighttime celebration | 202.61 s | 205.01 s | 2,043.3 MiB | 707.32 s | 6,062,287 bytes | 284–375 / 68,332–73,318 |

Remotion used concurrency 2. Render time includes bundling and encoding. End-to-end time also includes local synthesis and job preparation. RSS is the sampled sum across the renderer process tree and can include shared pages counted more than once. Draw calls and triangles are browser render-counter samples taken at five frame positions when available. The town compositor includes shadow and postprocessing passes in those counts. The residential render’s original counter only measured the final compositor pass, so a separate full-size capture provides that row’s diagnostic counts. Background validation jobs briefly overlapped the run, so these are observed timings rather than isolated benchmarks.

Still capture took 3.89 s for the classroom, 4.25 s for the living room, 4.78 s for the supermarket, 6.06 s for the café, 7.82 s for the residential street and 11.42 s for the revised terrace view. These are capture timings per image from the preview script.

The images and videos were decoded to verify dimensions, frame counts and audio/video stream integrity. TypeScript type checking passed. The Last Lantern, The Last Footprint, A Spare Light and the original Juniper Bay static story each rendered a browser smoke-test frame.

The new manifest contains **19 GLBs, 42,582 library triangles and 2,815,508 bytes**. These are sums across source modules, not per-frame scene counts. GLTFLoader reopened all 19 files and all 45 earlier Juniper Bay modules. The audit checked hashes, byte sizes, finite positions and normals, material/triangle counts, normalized bounds, and references in the room definitions. The route audit seeded requests out of order and checked travel, orientation blend, stop duration and resumed movement. All story JSON inputs passed validation.

## Current limits

- The three tests use authored waypoints and placements. They do not perform pedestrian avoidance, road traffic negotiation or physical prop collision. Vehicles can cross paths if the author overlaps schedules. Turns ease heading but still follow straight path segments.
- Background people are low-detail pose proxies with no facial rig or foot locking. Dialogue-like chat is a gesture loop. The foreground modular rig remains unchanged and retains the motion limitations documented in Phase 3H.1B.
- The supermarket bag transfers between authored sockets and then moves to checkout. Release is a visual placement cue. It does not solve grip, wrist alignment or gravity.
- The open-front rooms are intended for selected camera angles. Full building interiors connected to the exterior, ceiling coverage and automatic portal/room transitions are outside this package.
- Actor-following sprites and particle effects prioritize readability. At the terrace, hearts and confetti briefly overlap the foreground faces. The residential tracking frame crops the front car and hero near its edges. Tracks can be toned down through count, size, timing and position.
- The terrace uses line-of-sight pools, emissive windows, streetlights and HDR bloom. Light from objects is represented by additive lighting at authored locations rather than a global illumination bounce solution.

## Reproduce

From `skills/roblox-reels/templates/hat-town`:

```bash
python scripts/town-kit/paint_living.py public/living-world/textures
blender -b -t 2 --python-exit-code 1 -P scripts/town-kit/build_living.py -- \
  public/living-world ../../../../docs/living-world
python scripts/town-kit/layout_living.py public/living-world/interiors.json
node scripts/town-kit/audit.mjs --living
./node_modules/.bin/esbuild scripts/town-kit/route-audit.ts --bundle --platform=node --format=esm --outfile=/tmp/route-audit.mjs
node /tmp/route-audit.mjs
node scripts/render_living_stills.mjs /tmp/living-previews
python scripts/render_story.py stories/living-world-tests/supermarket-motion.json /tmp/supermarket-motion.mp4 \
  --width 720 --concurrency 2 --match-raster-scale --diagnostics --kokoro-models /path/to/kokoro-models
```
