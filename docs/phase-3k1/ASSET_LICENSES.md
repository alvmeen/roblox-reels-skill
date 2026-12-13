# Sunwheel Bakery asset licenses

| Distributed module | Upstream asset and verification | Adaptation |
| --- | --- | --- |
| `kenney-corner-shop.glb` | Kenney Starter Kit City Builder, `building-small-a.glb`, revision `4535092`. [Pinned upstream asset notice](https://github.com/KenneyNL/Starter-Kit-City-Builder/blob/4535092b740b378b700efd9df9e27a631815b84a/README.md) | Palette sampled in Blender, converted to flat PBR materials, scaled and grounded. |
| `kenney-tree-grove.glb` | Same City Builder revision, `grass-trees-tall.glb`. [Pinned upstream source](https://github.com/KenneyNL/Starter-Kit-City-Builder/tree/4535092b740b378b700efd9df9e27a631815b84a/models) | Same adaptation. |
| `kenney-delivery-truck.glb` | Kenney Starter Kit Racing, `vehicle-truck-yellow.glb`, revision `2f2e5f2`. [Pinned upstream asset notice](https://github.com/KenneyNL/Starter-Kit-Racing/blob/2f2e5f2646dda89cb21d4e8539bab60c6e955dc8/README.md) | Palette sampled in Blender, parts joined for export, scaled and grounded. |

Kenney identifies the 3D assets as CC0 in the pinned notices. CC0 permits modification, redistribution and commercial use, including bundling the adapted GLBs into a SaaS product or distributing their rendered output. This applies to the selected 3D assets and palette image. The starter kits distinguish their MIT-licensed code from their CC0 assets. Their code was unused. [CC0 1.0 legal text](https://creativecommons.org/publicdomain/zero/1.0/legalcode)

The toque, chef uniform, crowd face art, Sunwheel bakery fittings, loaf, oven accents and reward token were authored for this repository. The chef uniform reuses the existing original fabric tile. The existing Juniper Bay and modular character assets retain their documented provenance. No marketplace models, copied logos, or Roblox-derived models were used for this sequence.

Reproduction inputs are in `models/` of the pinned trees, with each kit’s own `models/Textures/colormap.png` saved as `city-colormap.png` and `racing-colormap.png`. Place either palette at `Textures/colormap.png` for the glTF import step. The Blender adapter explicitly reloads the correct palette per kit before sampling it. The released GLBs do not require either image at runtime.

| Exact source GLB | SHA-256 |
| --- | --- |
| `building-small-a.glb` | `22ce989013bd16b1732e81798e343cf85f947e92b6c93825b18131feded48e07` |
| `grass-trees-tall.glb` | `d23e3b722453236bf6f4f8922b7bf64f81a7f3f804848a89c4b100ccbf13abef` |
| `vehicle-truck-yellow.glb` | `1ebd83174eab6d2fdf69eb5d8e32bd06a23a86d9edc4fe915a4160430a7c36a5` |
