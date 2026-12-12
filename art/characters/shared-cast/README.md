# Shared cast source

[cast.json](cast.json) selects one of two fixed bodies. June, Ada and Sol use the original female mesh. June retains the bounded chest adjustment. Kai and Finn use the male mesh. All five share June’s skeleton, weights, grip, seat contacts, shoes and stroke.

[The male body builder](../../../scripts/build-male-body.py) sculpts the standing mesh before fitting the heads. Measured across the delivered mesh, shoulder width changes from 415 to 486 mm and outer hip width from 365 to 315 mm. These are surface measurements in the standing pose. Bone pivots and lengths stay fixed. The first pass left a sharp ledge in profile. Filling the upper chest, easing the sternum and broadening the waist improved the transition into the singlet.

The mesh carries the original positions in a Blender point attribute named `pattern`. This keeps the stripe, leg openings and armholes aligned during reshaping. The collision checker uses the same anatomical regions on both meshes and tests the actual animated surfaces. `male-bind-map.bin` stores pairs of original and sculpted positions as little-endian Float32 triples in glTF axes. The export validator applies those pairs to the approved source before comparing every protected triangle and weight.

## Review of the pass

Compare **Previous rig** and **Live 3D model** in the explorer, then switch to **Body** for the standing illustration or **Stroke** for the finish. The old profile had a shelf at the nape. Averaging the neck cut placed too much weight on the dense triangles at the back of the straps. The new bridge uses the centre of the profile and four intermediate sections that taper from the shoulders to the head. A continuous normal field crosses the shoulder and head joins. The loose nape curl stays rigid.

On June, the eye line moved up 24 mm and the head attachment moved forward about 34 mm. Her head scale changed from 0.84 to 0.89. The chest variant brings the front surface in by up to 21.57 mm. The other protected body vertices, the head sculpt and the rowing cycle stay unchanged.

A painted pattern in the resting mesh’s UV coordinates replaces the sawtooth triangle edges on the shorts. The neckline, armholes, stripe, waistband, side panels and two shoe straps share one packed texture per rower. An early height-only mapping painted the waistband on the forearms. The shorts now follow the thigh region, and a delivered-asset test checks the elbows. Larger body planes take more of the face normal to keep the lighting consistent with the portraits.

[June’s study](june-head.md) supplies the original landmark layout. [The other portraits](../../../scripts/cast_portraits.py) change the proportions before export. Kai has a broad jaw and a high fade, Sol has tilted eyelids and a swept fringe, Ada has a silver crop and smile folds, and Finn has a sandy quiff, blue-green eyes and a close beard. Separate curls looked disconnected from behind. The final curly cuts fuse the clusters into the scalp before reducing them to planes.

Only June has a full turnaround. The other profiles and backs are interpretations of the single illustrations. Kai and Finn share a silhouette, as do Ada and Sol. At the finish a small fold remains on the outside of the shorts. The strap and beard edges are colour details and have no separate relief in clay.

## Rebuild

From the repository root, with Blender and the project’s Node dependencies available:

```sh
npm run characters:heads
npm run characters:build
```

Required inputs are `cast.json`, `head-provenance.json`, the five `*-head.glb` files produced by the first command, and the approved `june.blend`, `june.glb` and `layout.json` in `validation/reconstruction/fresh-rig/`. The build uses Blender’s bundled NumPy. It needs no inference cache or historical candidate body. To rebuild a single head use `blender -b --factory-startup --python-exit-code 1 --python scripts/build-june-head.py -- --character=finn`. Omitting the character selects June. The historical `scripts/shared-cast-extract-heads.py` extracts October donors and must stay separate from this build.

The approved June source is canonical. `shared-body.blend` is its editable byte-identical copy, refreshed by the build. The build also generates `male-body.blend` from that rig. The five generated character blends contain editable meshes and the native rig. Edit reproducible settings or head inputs before rebuilding; rebuilding replaces generated exports. Raw `<id>.glb` outputs retain dual-quaternion metadata and the exact two-second `RowingCycle`.

## Evidence and delivery

`manifest.json` records source/donor hashes, raw export hashes, fixed variants, palettes and validation results. All characters use June’s boat fit: catch angle 1, seat finish 0.36, pin height 0.45, inboard length 0.8 and grip radius 0.02.

`validation/characters/shared-cast/` contains:

- `<id>/source-identity.json` records unchanged protected positions and weights, with boundary and nonmanifold checks on each neck join. The comparison uses each character’s declared body master.
- `<id>/export-identity.json`: exact exported protected positions, weights and triangles, plus every time/value in all 96 June animation tracks.
- `<id>/report.json`: 1,201-pose native rowing validation for each raw export.
- `body-report.json`: independent 161-pose arm/leg and arm/chest intersection checks, with input blend hashes.
- `<id>/review/` contains local rest, clay, motion and close-up renders. The installed browser captures live under `../installed/<id>/`.
- `<id>/grip-report.json` measures both hands against the handles at 21 poses. The maximum thumb contact depth is under 1 mm.
- `<id>/blender-parity.json` compares the exported deformation to Blender’s Preserve Volume modifier in five poses. The worst sampled difference is 0.015 mm rounded up.

The final source package has zero protected body position/weight deltas, zero neck-band boundary or nonmanifold edges, exact animation tracks, and passing native and collision checks. June’s chest adjustment changes 1,071 source vertices. The male sculpt maps 9,632 distinct rest positions.

An isolated rebuild reproduced all five donors and all five raw exports byte for byte. See `validation/characters/shared-cast/rebuild-report.json`.

Installation and lossless delivery compression are separate steps owned by `scripts/install-shared-cast.mjs`. Historical separate-body candidates remain under `art/characters/candidates/` for provenance; they are not build dependencies for this cast.

## Two-body river performance

Headless Chromium on an M1 Max rendered a 914 × 412 viewport at DPR 2.625. Each row covers 60 seconds after a ten-second warm-up. The draw count includes the bank reflection on frames that refresh it. June and Finn were sampled before the last adjustment to hillside clearance, Kai afterwards. These tests measure the desktop GPU. Sustained frame rates and thermals on a physical phone remain unmeasured.

| Rower | Triangles | GLB bytes | Mean draws | Mean fps | Frame p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| June | 29,787 | 2,782,744 | 212.5 | 120.0 | 9.68 ms |
| Kai | 30,235 | 2,719,168 | 215.9 | 120.0 | 9.67 ms |
| Finn | 29,469 | 2,736,244 | 215.5 | 120.0 | 9.65 ms |

## Earlier single-body performance

Before the two-body and river pass, each 60-second headless Chromium sample used a 914 × 412 viewport at native DPR 2.625 on an M1 Max, with the full river scene and a 10-second warm-up. Each response hash matched the [installed manifest](../../../validation/characters/installed/manifest.json). Frame p95 is the mean of the monitor’s sample-window percentiles. Sustained performance on a physical phone remains unmeasured.

| Rower | Triangles | GLB bytes | Mean draws | Mean fps | Frame p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| June | 29,787 | 2,782,744 | 359.3 | 120.0 | 9.58 ms |
| Kai | 30,233 | 2,716,776 | 358.8 | 120.0 | 9.76 ms |
| Sol | 29,417 | 2,670,728 | 358.9 | 119.8 | 9.78 ms |
| Ada | 30,253 | 2,723,584 | 359.7 | 120.0 | 9.89 ms |
| Finn | 29,467 | 2,733,792 | 359.6 | 120.0 | 9.62 ms |

Before this pass June used 29,947 triangles and 2,511,652 bytes. The packed kit and split shading increased delivery size by 271,092 bytes. The revised neck saved 160 triangles. The earlier river sample averaged 120.0 fps and 359.6 draws with a 9.60 ms frame p95.
