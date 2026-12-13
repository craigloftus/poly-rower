# Morning Row — a relaxing rowing machine coach

A pared-back rowing coach: a single scull on a quiet meandering river, in a
muted low-poly style. Built with [Three.js](https://threejs.org/) and Vite.

## Run it

```sh
npm install
npm run dev      # then open the printed localhost URL
```

## The Listening Fen

Open [The Listening Fen](https://craigloftus.net/poly-rower/fen.html) in a
WebGPU browser over HTTPS or localhost. Both rivers share the workout planner,
rowers, progress, monitor connection, audio cues and summaries. In the Fen,
the HUD marks 250 m splits. You can keep rowing past 5 km. The bends repeat
beyond the surveyed stretch, with fresh bank contours and vegetation.

- `fen.html?inspect=1` opens the scene controls. Jump to a viewpoint, scrub along
  the first 5 km, change lighting or camera position, and check the frame counter.
  **Row the fen** starts an automatic demonstration in this view.
- Watercolour is the default. Use `?style=raw` to see the lit 3D scene or
  `?style=wash`, `?style=gouache` and `?style=print` to compare finishes.
- [Oars and wake](https://craigloftus.net/poly-rower/fen.html?view=wake)
  follows an automatic row from above. Pause to freeze the water or open
  the controls to orbit the shell. Try `?view=rocks`, `?view=shingle` and
  `?view=sand` to see the shallows.
- `?view=pool` opens the trout pool. Try `?view=willow`, `?view=meadow`,
  `?view=cliff`, `?view=osiers` or `?view=reeds` along the route.
  For close views of the trees try `?view=oak`, `?view=birch`, `?view=alder`
  or `?view=snag`. Use `?view=timber`, `?view=sunken` or `?view=reedbed`
  to inspect the margins. The two sides of the beaver dam are `?view=dam`
  and `?view=pond`. The `?view=heron` and `?view=osprey` studies guarantee
  a sighting. Workouts vary the birds' locations each time.
  Starting a stroke or pressing play brings the view back behind the shell.
  See the [landscape notes](art/fen/README.md) for river references.
- `fen.html?clean=1&auto=1&at=1880` plays from 1,880 m without a HUD.
- The Fen grows its trees at runtime. The species share limb, foliage and
  leaf geometry in `src/fen/tree.js`.

## Playing

Pick a goal on the opening card — just row, a distance, a time (with
optional repeats and rest periods), or a **plan** session — then row.
On the original river, follow the buoys every 50 m. The striped pairs mark 250 m legs past 20
landmarks from the Boat Club to Regatta Green. After 5 km the landmarks
repeat on opposite banks. Watch for deer, beavers, kingfishers and trout
between the gates. Gold flags mark distance goals.
Pause to resume or end any row. The phone can stay in portrait or landscape.
Use `?fps=1` to show the rendered frame rate during a row.
The summary shows work time, distance, stroke count and average split.
Just Row shows the next marker, leg time and change from the previous leg.
Single efforts include a 250 m breakdown and any remaining distance.
Multi-stage sessions include a breakdown for each work interval. Rest time
and distance are excluded from those results.

To inspect the scenery without rowing, open `?dev=landmarks`. Pick a scene
by name or use the left and right arrows. Drag to orbit, pinch or scroll
to zoom, and use the top controls to pause or reset the view. Each scene
has a shareable URL, for example `?dev=landmarks&site=kingfisher`.

The plan is British Rowing's
[Go Row beginner training plan](https://www.britishrowing.org/indoor-rowing/go-row-indoor/):
eight weeks, two sessions a week, building from 1:00 efforts to a 2000 m
row. Pick a week and session and the game walks you through it — a stage
strip across the top shows the shape of the session (taller segments are
harder), chimes mark every stage change (rising into work, higher still
for high intensity, falling into rest, with 3-2-1 ticks before work
resumes), and the HUD shows the current stage, what's left of it, and the
guide stroke rate beside the remaining work. The live rate turns green
in range and amber outside it. Finish a session to earn its check mark. The app saves progress in this browser and offers the next unfinished
session. Selecting a week or ending early leaves the completion record alone.

| Input | Action |
| --- | --- |
| **Hold Space** or **Hold to row** | Row continuously at the chosen cadence |
| **↑ / ↓** or **+ / −** | Set a manual cadence from 18 to 32 strokes/min |
| **P** | Pause or resume |
| **Tap Space** or tap the water | Queue one stroke |
| Drag / scroll | Orbit and zoom the camera |
| **R** | Back to the goal card |
| Connect monitor | Drive strokes from a real rower over Bluetooth FTMS |

With a Fitness Machine Service rower connected (PM5 and most smart rowers;
Chrome/Edge only), the stroke counter drives the avatar. Power pulses trigger
strokes only when the monitor supplies no counter. Your stroke rate paces
the animation. On machines that send total metres without an instantaneous
split, the workout uses the change in metres and the boat glides between
readings. **Avg /500 m** shows the average pace reported by the monitor.
Starting a row also asks the browser to keep the screen awake where supported.

The card reopens where you left it — the same goal mode, that mode's target,
repeats and rest, and the plan week and session
([src/prefs.js](src/prefs.js), `localStorage` key `morningrow.cfg`).

## How it works

- **Stroke engine** ([src/stroke.js](src/stroke.js)) — a catch → drive →
  finish → recovery state machine with real rowing sequencing (legs, then
  back swing, then arms on the drive; hands away before the slide on the
  recovery). Hull speed integrates a thrust profile against linear +
  quadratic drag, landing at a realistic ~2:05 /500 m split at rate 24.
- **The rower** ([src/rower.js](src/rower.js)) — five custom Blender characters,
  each with a rowing-specific deform rig and one baked `RowingCycle` clip.
  The stroke phase samples the clip directly (drive = seconds 0–1,
  recovery = 1–2), so Bluetooth timing and pauses cannot drift from the oars.
  June retains the approved sculpt's simplified grip hands. The rig bake and boat share
  [src/oar-pose.js](src/oar-pose.js), including physical crossover height.
- **Character selection** — choose Kai, June, Sol, Ada or Finn on the opening
  card. Portraits use the original generated illustrations. June is the default;
  saved Mira selections migrate to June. The loaded
  choice is saved as `character` in `morningrow.cfg`; existing workout
  preferences are preserved.
- **Oars** ([src/boat.js](src/boat.js)) — sweep, blade depth, and feathering
  are all driven by the stroke phase: blades square and bury for the drive,
  feather flat and skim on the recovery.
- **The river** ([src/course.js](src/course.js)) — a meandering centreline
  integrated from a heading function; bank scenery (mounds, groves,
  rocks, instanced reeds and [landmarks](src/landmarks.js)) streams in
  deterministic chunks. The worker bakes the palette into spatial batches.
  [Water](src/world.js) combines world-anchored waves, a speed-dependent
  wake and a 512 × 288 reflection of the nearby banks sampled at up to 30 Hz.

Dev console handle: `__sim.pause('drive', 0.5)` freezes the cycle at any
phase for inspection; `__sim.play()` resumes; `__sim.step()` advances a
single frame.

## Capturing a real machine (temporary)

Add `?record=1` to the rowing URL to enable **Monitor recordings** and file replay on the setup panel. With a monitor connected, `record ble` saves
every Bluetooth notification the machine sends, verbatim, and prompts for
somewhere to put the file. Drop that file back on the setup card and it plays
back through the same code path a live machine drives — the sim runs off real
strokes with no machine attached.

The file ([src/recorder.js](src/recorder.js)) is deliberately raw, so a
decoding mistake today does not cost the capture:

```json
{ "format": "morningrow.ble-recording", "version": 1,
  "device": { "name": "PM5 430123456" }, "durationMs": 184320,
  "characteristics": { "2ad1": { "name": "rower_data", "samples": 368 } },
  "samples": [ { "t": 998.4, "c": "2ad1", "d": "2c0930000100..." } ] }
```

`t` is milliseconds from the start, `c` the characteristic (16-bit UUIDs in
short form), `d` the payload as hex. Recording widens the subscription beyond
Rower Data to every other stream the machine will notify on, including
Concept2's proprietary rowing service where present — that is where a PM5
publishes its force curve, which standard FTMS has no field for.

To work with a capture ([src/replay.js](src/replay.js)):

```js
__sim.replay.play(rec, { speed: 4 })  // feed it to the sim, optionally faster
__sim.frames(rec)                     // decoded Rower Data as a time series
__sim.catches(rec)                    // catch times, from stroke-counter steps
```

Rower Data arrives at about 2 Hz, so it pins stroke *timing*, rate and pace
but not sub-stroke phase; the force curve, where a machine offers one, is what
would let [src/stroke.js](src/stroke.js)'s thrust profile and drive/recovery
ratio be fitted rather than guessed. Remove the debug row, `src/recorder.js`
and `src/replay.js` once that work has landed.

## Credits

Original comparison character from
[Quaternius — Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html)
(CC0), with animations stripped and the skeleton posed procedurally.

Earlier shared-body experiments used [MakeHuman graphical assets](https://github.com/makehumancommunity/makehuman)
(CC0), reshaped and rigged for rowing. Asset URLs and hashes are in
`art/source/manifest.json`; the asset license is included alongside them.


## Character authoring and validation

The cast uses two body meshes on June's approved skeleton, skin weights and
rowing animation. Kai and Finn use the male mesh. June, Ada and Sol keep their
existing shapes on the female base. Body choice, head and race kit are fixed
at export. Both bodies share the boat fit and the two-second stroke.
The opening selector uses the original illustrations and saves the choice locally.

Open [the character explorer](explorer.html) at `/poly-rower/explorer.html`
to turn the installed models and inspect them in colour, clay or wireframe.
Choose **Body** and **Compare** to see the standing figure alongside the
full-length concept illustration. Select **Previous rig** under the portrait
to see the last version of June, Kai, Sol or Ada. Finn has two early sculpts.
Choose **Stroke** or open [the stroke viewer](explorer.html?pose=stroke)
to play or scrub the fitted cycle. Jump to catch, drive, finish or recovery
and follow the head and neck, hands and grips, hips and seat, body or boat.
The timeline shows elapsed time at 24 strokes per minute. Playback speed
changes how quickly the timeline advances. **To the river** selects that rower.

Choose **Portrait** then **Compare** for June’s matched portrait and turnaround views. Use
`?compare=pair&focus=jaw` for the profile or `?compare=slide` for a wipe.
The filmstrip contains historical stills. **Return to 3D** restores the installed
model. See [June’s head study](art/characters/shared-cast/june-head.md).

Run `npm run explorer:build` to package the viewer, five rowers, references
and study archive into `dist/morning-row-explorer.html`. To write it elsewhere,
use `npm run explorer:build -- /path/to/explorer.html`. The file works offline
and in an iframe with `sandbox="allow-scripts"`. Load it on request as the
complete archive is about 29 MB. Allow 750 px of height for the controls.

- Editable shared source and configuration: `art/characters/shared-cast/`.
- Losslessly compressed runtime GLBs: `public/characters/`.
- Reusable workflow: [.agents/skills/rowing-character/SKILL.md](.agents/skills/rowing-character/SKILL.md).
- Build commands, validation and limitations: [art/characters/README.md](art/characters/README.md).

Use background Blender and headless Chromium. Rebuild from the approved body
and retained head surfaces, inspect the result, then install the validated cast:

```sh
# Refresh the five portrait meshes after changing landmarks or palettes
npm run characters:heads
npm run characters:build
blender -b --factory-startup --python-exit-code 1 --python scripts/shared-cast-render.py -- june
# After visual review:
npm run characters:install
npm run characters:validate
npm run characters:validate-mesh
npm test
npm run build
```

The older standalone commands below rebuild June's original rig source.
Running its installer replaces the shared-cast head with the original sculpt.
Use the shared-cast commands above for the current character.

```sh
npm run june:build
npm run june:install
```

This rig build uses Node and Blender on `PATH`. June uses volume-preserving
skinning in Blender and the matching Three.js renderer in `src/volume-skinning.js`.
The active pipeline and rejected experiments are documented in
[art/characters/reference/README.md](art/characters/reference/README.md).

With Vite running, open `/poly-rower/validation.html` for the original/new
comparison, phase scrubber, close-up views and character selector. Add
`?baseline=body` to compare the new anatomical body against the first Blender
version. Use `?baseline=seat` for the seated-support correction and a camera
that follows the slider, or `?baseline=sculpt` for June's detailed sculpt.
Use `?baseline=native` to compare June's staged recovery with the continuous
return. Both retain the original sculpt and corrected grip, and playback uses
the app's actual drive/recovery timing. `?baseline=boat` compares the previous
boat with the refined shell, cockpit, fittings and oars.
The practical lessons are collected in [art/modelling-notes.md](art/modelling-notes.md).
The standing sculpt and original illustration are available at
`/poly-rower/validation/reconstruction/index.html?study=june-final`.
The knee-hinge check covers bone roll, and the seat
check measures the actual exported skin surface and contact area.
`/poly-rower/validation/mobile.html` embeds the real setup screen at phone width.
These review pages are development tools and are not part of the production entry.

## Performance and keeping the screen awake

Rowing targets up to **120 fps** at the device's native pixel density. The
setup/summary background runs at 30 fps, and rendering stops while the page is
hidden. Static scenery is batched in spatial cells; a worker builds upcoming
river chunks so construction does not block rowing. The character geometry,
rig, water shader and materials retain their detail. Text HUD updates run at
10 Hz independently of the animation.

Add `?perf=1` to the app URL for local diagnostics: frame times, CPU rendering
work, asynchronous GPU timings where supported, draw calls, triangle counts,
resource counts and wake-lock status. **Run 60s rowing sample** starts simulated
rowing after a ten-second warm-up; it requires a disconnected monitor.
Real BLE workouts are measured continuously. **Save report** downloads JSON
with the fixed sample and up to 15 minutes of rolling measurements. Switching
tabs interrupts a fixed sample. Nothing is uploaded. The resolution override
and character visibility checkbox are diagnostic controls; normal rendering
uses native resolution and the full character.

```sh
npm test
npx playwright install chromium
# With Vite running on port 5176 (or set PROFILE_URL to its ?perf=1 URL):
node scripts/profile-headless.mjs
```

These tests always use headless Chromium. They do not emulate a phone GPU,
prove 120 Hz presentation on the phone display, or measure phone heat. Reports
and screenshots are saved in `validation/performance/`.

For the Pixel 8, test the HTTPS build in Chrome for 15 minutes with `?perf=1`,
normal brightness, and the phone unplugged. Check frame-time trends at the start
and end, and note battery use and heat. Keep Chrome foreground and leave the
screen untouched beyond its usual auto-lock timeout, including a rest interval.
The status should say **Screen awake**. Switch away and return to verify that
it reacquires; reset/end the workout to verify that it releases. Rejections are
shown with a retry control, and their exact reasons are included in the report.

### Character authoring

The reusable [character workflow](.agents/skills/rowing-character/SKILL.md) records
how to reconstruct the original illustrations, clean the geometry, fit a rig
without reshaping the sculpt, and validate the exported animation. The approved
June, editable character masters, native rig inputs and current validation reports
are versioned. Intermediate reconstruction caches, rejected face experiments and
most historical screenshots remain local; older study-viewer options require
those local artifacts. Build and install a June export with `npm run june:build`
and `npm run june:install`; the installer checks the validated asset hashes.

The selector uses the original concept illustrations, cropped in CSS so the
source art remains unchanged. Model-rendered portraits are separate validation
assets. New character candidates are developed and reviewed one at a time before
replacing a production asset.
