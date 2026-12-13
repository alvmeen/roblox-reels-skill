# Phase 3K.1 · Sunwheel Bakery stills

The approval package covers the existing six shots at 1080 × 1920. Shot durations, dialogue, local narration timing, word captions and sound cues carry over from Phase 3K.

[Download and compare the six stills](docs/phase-3k1/README.md) · [Asset sources and licenses](docs/phase-3k1/ASSET_LICENSES.md)

## Visual changes

- The town uses adapted Kenney shops, treeline clusters and a delivery truck alongside original Juniper Bay modules. More palms and planters frame the plaza, with denser crowd staging and a closer plaza camera. Background figures use color-varied instanced bodies and three baked face variants with brows, eyes and mouths. Existing deterministic routes and gestures drive the crowd.
- The baker wears an original dimensional chef’s toque, white twill coat, brass buttons and teal apron. The bakery adds porcelain pantry jars, pastry racks and an original sun emblem. The oven has gold trim and a warm practical light that illuminates its surround.
- Sun tokens use a beveled metallic disc, raised sun motifs, an additive halo and timed glints. The original single-word yellow captions and reward labels continue to narrate the rule.
- Story JSON can add town decor to the existing town layout, select the chef wardrobe, specify a prop-local grip direction and collision bounds, and position a light on a prop. Existing story defaults remain compatible with the new optional fields.

## Asset sourcing

Kenney’s asset notices identify the selected meshes and palette textures as CC0. The three adapted modules use grounded GLB pivots and texture-free PBR palette materials. The adaptations and original assets are editable in the packaged Blender files.

| Adapted module | Triangles | Materials | GLB size |
| --- | ---: | ---: | ---: |
| Corner shop | 452 | 17 | 39,160 B |
| Tree grove | 472 | 9 | 38,084 B |
| Delivery truck | 989 | 14 | 63,388 B |

I looked for a consistent visual fit across Kenney, Quaternius, KayKit, BlenderKit, Poly Pizza and Sketchfab. The direct Quaternius, BlenderKit, Poly Pizza and Sketchfab pages were unavailable to this workspace. KayKit’s CC0 City Builder Bits was a plausible alternative for town details. Its Adventurers pack targets dungeon characters, so I retained the existing modular cast. I used Kenney’s pinned GitHub sources to verify each integrated download. I created the toque, apron, hero bakery fittings and coin in the existing Blender and Three.js pipeline to match our character pivots and visual direction. [Pinned source notices and reproduction inputs](docs/phase-3k1/ASSET_LICENSES.md)

[KayKit City Builder Bits](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) · [KayKit Adventurers](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0)

## Checks and remaining differences

The comparison uses the same six frame positions as the original benchmark at 30 fps. The revised baker grip at frame 181 reached its palm socket to floating-point precision, with a palm-direction dot product of 0.977 and zero measured grasping-arm/loaf proxy penetration. An earlier placement failed the proxy test and was moved. The planted foot at frame 227 reached its target to floating-point precision. These measurements apply to selected stills and simplified collision proxies. A complete motion review would be needed to establish clipping and continuity throughout the scene.

The reference still has denser architecture, brighter landscape shading and more prominent face and reward accents in the wide shots. The approval renders use the stylized modular surroundings, and the crowd still uses simplified silhouettes at distance. The painted coin halo is local. Reflective and translucent highlights remain more restrained than in the reference.

This phase ends at still review. The complete revised video awaits approval.
