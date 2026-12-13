# The Listening Fen

A field guide for extending the 5 km route. Look at the scene from a moving
shell first. The eye should be able to follow the open water round the next
bend even on a small screen.

## Read the river

The Itchen, Frome and Lathkill informed this imagined valley. These are visual
references. The course dimensions and depths are invented for the game.

- [The Itchen in Hampshire, figure 1.3](https://etheses.bham.ac.uk/id/eprint/5112/1/Poynter14PhD.pdf#page=18)
  shows braided ribbons of submerged plants. Keep clear runs between stands.
  Anchor each plant to the bed, sweep it along the local tangent and give the
  tip more freedom than the root.
- [The Frome headwaters, Dorset Wildlife Trust](https://www.dorsetwildlifetrust.org.uk/sites/default/files/2025-08/Frome_Headwaters_Strategy_Document_271124.pdf#page=16)
  informed the rhythm of gravel bars and scoured pools. Put flints in groups,
  break up sand with patches of gravel and cluster the bigger stones at the
  banks. Check the clearance of the shell and both blades through every bend.
- [Jack Perks’ photograph of water crowfoot in the Lathkill](https://www.wessexrt.org.uk/assets/images/watercrowfoot-river-lathkill-derbyshire-images-jack-perks-online-only-small.jpg)
  shows the contrast between fine submerged growth, bright light and open
  water. Keep reflections strongest towards the horizon. At your feet,
  reveal broken sunlight, gravel and a momentary flash of silver as a trout turns.

## Build a place

1. **Give the banks different histories.** Put multi-stemmed alders close
   to damp ground and airy stands of silver birch behind the reeds. Vary the
   height, gaps and understorey by grove. Keep the willow island legible
   against a cooler, less detailed tree line.
2. **Trace a person's route.** Follow the punt to the landing, the rail to
   the veranda and the veranda to the door. Show how the station works with a
   gutter leading to a water butt, a planted eave below the solar panels and
   a wind indicator clear of the ridge.
3. **Give the infrastructure a family.** Repeat warm timber, copper and dark
   enamel in the station and bridge. Let the chestnut ribs carry the footway
   across the water between flint abutments. Keep the big industrial silhouette
   for the receiver on the hill.
4. **Separate the planes.** Keep June, the oars and overhanging leaves crisp.
   Let mist collect in alternating gaps over the river and between trees.
   Check the sky in portrait, where the upper half of the dome is exposed.
5. **Finish in a separate pass.** Check the unpainted scene in Original.
   Landforms, shadows, mist, water, plants and reflections all belong here.
   `light.render` produces the complete frame before `illustration.present`
   combines neighbouring colours. Keep the watercolour bleed local to edges.
   Reserve the noise map for clouds and drifting mist.

## Follow the valley

The distance counter measures the curved centre line. The x coordinates in
`river.js` measure along the valley, so use `metres(x)` for a sign or a link.
A cut widens one bank around a low island. Keep the marked course clear and
let the quieter side channel shelter wildlife. The shell follows one course.

- **Upper river** · Follow the station and the footbridge to the mill.
  Trace the high leat, sluice, wheel and tailrace. The cottages lead out
  into open water at the ferry and heronry, then the chalk springs.
- **Middle river** · The electric orchard line crosses on the way into
  the fruit fields. Look for hive boxes, the turning windpump, a seed
  exchange with winter gardens and moored growing beds.
- **Lower river** · The landing at the pottery leads to the market quay.
  The observatory marks a second chalk ridge. Three Arches leads into
  the boat works and the last open reach at Regatta Green.

Open a stop with `?view=mill`, substituting its ID from `places` in
`src/fen/river.js`. The same list populates the inspector. Model each stop
in local metres with the quay along x, water at y = 0 and positive z inland.
Use `part` for moving pieces so they stay out of the static shadow map.

## Review a change

Open [the inspector](https://craigloftus.net/poly-rower/fen.html?inspect=1).
Compare Original and all three treatments with the camera still, then move through the
same spot. Check the opening, station landing, trout pool, high view over the
shallows, and both sides of the bridge. Start rowing from a detail view to
return to the boat. Rotate a phone in both directions and watch for hitches as
new stretches of bed enter view.

Use the frame counter on the target phone. The underwater pass draws only
nearby geometry, the reflection runs at reduced resolution and the sun's
height map travels in 42 m steps. Stream 30 m reaches on either side of the
shell and recycle the meshes when they leave the window. Test repeated jumps
and a second lap so a rest or replay cannot accumulate a whole valley in memory.
