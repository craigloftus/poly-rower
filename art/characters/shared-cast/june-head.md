# June’s turnaround study

Use `/poly-rower/explorer.html?compare=pair` for the portrait. Choose
**Turnaround** for the sheet at the same angle. **Slide to compare** reveals
the drawing over the mesh. The feature menu jumps to the brow, smile, ear,
jaw, hairline or knot and keeps the reference registered as you zoom.
Dragging the live view leaves the fixed viewing angle. Select a view to
return to it.

The live character is the compressed rowing model. Colour, clay and wireframe
change its material. The comparison still is a separate image. June’s five
reference crops are lossless WebP versions of the aligned original artwork.
They come from [the concept](../june-concept.png), [the head sheet](../reference/june-head-turnaround.png)
and [the back of the body sheet](../reference/june-body-turnaround.png).
The illustrations differ slightly in pose, ear width, knot height and
expression. One fixed mesh approximates all five views.

## Construction

[The Blender builder](../../../scripts/build-june-head.py) uses a 512-unit
frame. Each landmark gives lateral distance from the front centreline, depth
in the profile and height measured down the drawing. Neighbouring strips
share vertices. The jaw has two edge paths up to the ear. The folds around
the ear bowl, lid rolls, nasal wings and lips each have their own surfaces.
The upper and lower lids meet shallow convex eye lenses. Highlights come
from the lights. Skin pigment and local ambient occlusion have separate maps.
The swept locks and knot carry colour per corner.

The outer contours were fitted together using the five projected silhouettes,
with a penalty on moving neighbours apart. The fitted positions are in the
landmark tables. Rebuilding requires Blender and its bundled NumPy. To export
a review bust with temporary shoulders, append `-- /tmp/june.glb --bust`
to the donor command in [the build instructions](README.md).

The production donor has 2,512 triangles. Its neck loop ends at 0.328 in
donor space. Assembly anchors to the approved body at 0.302 in source space.
The bridge shares normals at the upper ring and the skin smoothing excludes
the loose nape curl. The original rig export remains the comparison baseline.

## Measuring the result

After `npm run build`, run `npx vite preview --host 127.0.0.1 --port 5296`.
In another terminal run the head and rowing checks.

```sh
export REVIEW_URL=http://127.0.0.1:5296/poly-rower/
node scripts/review-june-head.mjs
node scripts/review-cast-headless.mjs
```

The head check verifies the delivered file hash, then measures foreground
intersection over union in the two displayed panes. It uses the same crop
from (106,20) to (406,330) in each 512-unit frame. There is no extra scale
or translation after capture. It treats enclosed gaps as foreground.
The illustrations informed the fit, so these are fit measurements.

| View | Outline overlap |
| --- | ---: |
| Front | 95.61% |
| Left profile | 98.11% |
| Three-quarter | 93.82% |
| Back | 94.50% |
| Concept portrait | 93.67% |

The earlier whole-bust comparison used a 28° camera and rescaled each bust
including the shoulders. With that method the four-view mean went from 80.9%
at round 19b to 89.5% for the revised bust. Neither method measures likeness,
gaze or individual facets. Differences remain in the far eyelid, inner ear,
jaw shading and the way the bun folds meet. Inspect the intermediate angles
in clay as well as the five presets.

The installed GLB has 29,787 triangles and occupies 2,782,744 bytes. A
60-second headless Chromium run on an M1 Max at DPR 2.625 averaged 120.0 fps,
359.3 draw calls and a 9.58 ms p95 frame time. Round 19b measured 119.9 fps,
359.6 draws and 9.06 ms p95 at 2,663,752 bytes. Desktop measurements leave
sustained phone performance untested. See the [export checks](../../../validation/characters/shared-cast/june/export-identity.json)
and [independent rebuild](../../../validation/characters/shared-cast/rebuild-report.json).

## Historical stills

[The study index](../../../src/studies.json) lists each image strip by
character, series, filename, label and number of available angles. Strips
run from front through three-quarter, profile and rear where available.
Earlier cameras and lighting vary. The source material included the September
plane, TripoSR and TRELLIS.2 experiments, both September 30 Blender studies,
the multi-view reconstructions, 72 December iterations through 19b, and 31
stages of the new mesh. Kai, Sol and Ada have six October studies each.
All four original rowers have a previous-rig still. Finn has two early sculpts.
Only the five current rowing models are interactive.
