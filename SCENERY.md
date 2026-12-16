# DriveSafe scenery

The following models and colour maps in `public/scenery/` are by [tevy](https://tevy.dev/), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Each link points to the precise source used.

| File | Asset | Versioned source |
| --- | --- | --- |
| apartment-block.glb | [Apartment Block](https://tevy.dev/models/apartment-block) | [/models/apartment-block/v2/lod1.glb](https://tevy.dev/models/apartment-block/v2/lod1.glb) |
| asphalt.ktx2 | [Worn Asphalt](https://tevy.dev/materials/asphalt) | [/materials/asphalt/v1/color-1k.ktx2](https://tevy.dev/materials/asphalt/v1/color-1k.ktx2) |
| clay-roof-tiles.ktx2 | [Clay Roof Tiles](https://tevy.dev/materials/clay-roof-tiles) | [/materials/clay-roof-tiles/v1/color-1k.ktx2](https://tevy.dev/materials/clay-roof-tiles/v1/color-1k.ktx2) |
| clipped-hedge-straight.glb | [Clipped Hedge Straight](https://tevy.dev/models/clipped-hedge-straight) | [/models/clipped-hedge-straight/v1/lod1.glb](https://tevy.dev/models/clipped-hedge-straight/v1/lod1.glb) |
| corner-shop-block.glb | [Corner Shop Block](https://tevy.dev/models/corner-shop-block) | [/models/corner-shop-block/v2/lod1.glb](https://tevy.dev/models/corner-shop-block/v2/lod1.glb) |
| european-beech.glb | [European Beech](https://tevy.dev/models/european-beech) | [/models/european-beech/v1/lod2.glb](https://tevy.dev/models/european-beech/v1/lod2.glb) |
| fairway-grass.ktx2 | [Fairway Grass](https://tevy.dev/materials/fairway-grass) | [/materials/fairway-grass/v1/color-1k.ktx2](https://tevy.dev/materials/fairway-grass/v1/color-1k.ktx2) |
| meadow-grass-patch.glb | [Meadow Grass Patch](https://tevy.dev/models/meadow-grass-patch) | [/models/meadow-grass-patch/v1/lod2.glb](https://tevy.dev/models/meadow-grass-patch/v1/lod2.glb) |
| paving-slabs.ktx2 | [Concrete Paving Slabs](https://tevy.dev/materials/paving-slabs) | [/materials/paving-slabs/v1/color-1k.ktx2](https://tevy.dev/materials/paving-slabs/v1/color-1k.ktx2) |
| red-brick.ktx2 | [Red Brick Wall](https://tevy.dev/materials/red-brick) | [/materials/red-brick/v1/color-1k.ktx2](https://tevy.dev/materials/red-brick/v1/color-1k.ktx2) |
| school-building.glb | [School Building](https://tevy.dev/models/school-building) | [/models/school-building/v1/lod1.glb](https://tevy.dev/models/school-building/v1/lod1.glb) |
| scots-pine.glb | [Scots Pine](https://tevy.dev/models/scots-pine) | [/models/scots-pine/v1/lod2.glb](https://tevy.dev/models/scots-pine/v1/lod2.glb) |
| silver-birch.glb | [Silver Birch](https://tevy.dev/models/silver-birch) | [/models/silver-birch/v1/lod2.glb](https://tevy.dev/models/silver-birch/v1/lod2.glb) |
| snowy-pine.glb | [Snowy Scots Pine](https://tevy.dev/models/snowy-pine) | [/models/snowy-pine/v1/lod2.glb](https://tevy.dev/models/snowy-pine/v1/lod2.glb) |
| snowy-spruce.glb | [Snowy Norway Spruce](https://tevy.dev/models/snowy-spruce) | [/models/snowy-spruce/v1/lod1.glb](https://tevy.dev/models/snowy-spruce/v1/lod1.glb) |
| sugar-maple.glb | [Sugar Maple](https://tevy.dev/models/sugar-maple) | [/models/sugar-maple/v1/lod2.glb](https://tevy.dev/models/sugar-maple/v1/lod2.glb) |
| town-hall.glb | [Town Hall](https://tevy.dev/models/town-hall) | [/models/town-hall/v1/lod2.glb](https://tevy.dev/models/town-hall/v1/lod2.glb) |
| village-house.glb | [Two-Storey Wooden House](https://tevy.dev/models/village-house) | [/models/village-house/v2/lod1.glb](https://tevy.dev/models/village-house/v2/lod1.glb) |
| white-plaster.ktx2 | [Worn White Plaster](https://tevy.dev/materials/white-plaster) | [/materials/white-plaster/v1/color-1k.ktx2](https://tevy.dev/materials/white-plaster/v1/color-1k.ktx2) |

The offline renderer instances the buildings and vegetation along each route. Tree position, scale and tint vary with the streetscape. Wind weights on the foliage drive branch and leaf motion in the colour and shadow passes. The brickwork, plaster, paving, tiles, grass and tarmac use repeating maps scaled in metres. The MP4 files are original DriveSafe renders.

See the [rendering instructions and other artwork credits](README.md#driving-scenes).

## Eevee artwork

The editable Eevee projects use these additional CC0 assets. The local source files are in `tools/blender/assets/`. Their SHA-256 digests are recorded in `tools/blender/checksums.txt`. They are for offline production only.

- Mint provides the [roe deer](https://mint.gg/free-3d-models/roe-deer) and [black-faced sheep](https://mint.gg/free-3d-models/black-faced-sheep). The GLBs come from the corresponding download links. DriveSafe adds stride poses to the static textured meshes.
- tevy provides the [hatchback](https://tevy.dev/models/hatchback), [family sedan](https://tevy.dev/models/family-sedan), [SUV](https://tevy.dev/models/suv) and [delivery van](https://tevy.dev/models/delivery-van). All four use version 1, LOD 1 at `https://tevy.dev/models/{slug}/v1/lod1.glb`. The conversion preserves wheel pivots and uses local paint and light materials.
- [Poly Haven](https://polyhaven.com/license) provides 1K JPG diffuse, OpenGL normal and roughness maps for [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Asphalt Snow](https://polyhaven.com/a/asphalt_snow), [Brick Wall 001](https://polyhaven.com/a/brick_wall_001), [Weathered Plank Siding](https://polyhaven.com/a/weathered_plank_siding), [Concrete Pavement 02](https://polyhaven.com/a/concrete_pavement_02), [White Rough Plaster](https://polyhaven.com/a/white_rough_plaster) and [Grey Roof Tiles](https://polyhaven.com/a/grey_roof_tiles).
- [Safe Driving for Life practice clips](https://www.safedrivingforlife.info/free-practice-tests/hazard-perception-test/) informed the look of the roadside vegetation, worn surfaces, wet carriageways and residential streets. The package contains original rendered sequences and no frames from the official clips.
