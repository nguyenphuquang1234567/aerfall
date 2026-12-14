# Expeditions field art and creature effects

[Watch the encounter reel](../../Aerfall-Monsters.mp4) · [Play in Chrome](http://127.0.0.1:5177/?mode=expeditions) · [Compare the seven attacks](combat-comparison.jpg) · [Compare the five regions](world-comparison.jpg)

The recording starts with mouse steering. The harness then moves Liora between habitats and triggers a selected attack. The real-time game handles approach, motion, damage, effects and Web Audio. Liora stands in danger areas to show contact timing. [The gameplay reel](../../Aerfall-Expeditions.mp4) includes other monsters, player abilities, wind travel and the boss. Both clips use staged transitions. The comparisons use matching locations, camera settings and move times. Patrols and weather can vary.

## Attack choreography

The times below are seconds from each attack's start. Windups pull fragments into the attacking joint. Lobbed attacks charge from 320 ms before launch and follow the caster until release. Coral borders frame lanes, discs and the edges of safe holes. The inner pattern dims in the last 95 ms. A local exposure pulse peaks in the first 49 ms, then yields to animated geometry. The footprint cools to embers and fades by 1.06 s. The charge tests contact along its path. Burning marks deal no further damage.

| Reel and creature | Timing | Shape, color and motion |
| --- | --- | --- |
| 00:03 Briarback | Crouch to 0.86, rush until 1.23 | The head drops between two burnt ochre tusks. Amber wakes throw up earthen plates with hot seams. Collision stops the charge. The alternate stomp dislodges a spreading field of stones. |
| 00:06 Frostclaw | Left cut at 0.72, right cut at 1.24. Stamp at 1.14 | Each pincer draws three offset cobalt cuts with cyan faces and white crests. The alternate stamp folds inward and throws up an ice crown. The stamp reaches farther in water. |
| 00:11 Mirthcap | Lob at 0.72 and 1.38, land at 1.28 and 1.94 | A rose seed opens into curled petals. Dark-edged butterflies with gold flecks lift off in staggered spirals up to 1.2 s after landing. Mint butterflies mark healing. |
| 00:15 Cinderfin | Launch at 0.62, 0.85 and 1.08. Land at 1.11, 1.34 and 1.57 | Red wings curl around a hot orange core. Interlocking waves crest over the embers. Smoke and a local shimmer follow the split. |
| 00:18 Ivory Watcher | Frontal guard to 2.24 | The casting arm raises four carved amber arches in succession. Illuminated keystones descend above the open lane. The alternate attack surrounds the safe eye with a gold arcade. Flanking breaks the guard. |
| 00:22 Thorn Matriarch | Launch at 0.68, 0.99 and 1.30. Land at 1.17, 1.48 and 1.79. Final bloom at 2.36 | Three necks launch barbed seed pods. Purple jaws emerge and bite at 0.11–0.29 s after impact. Acid green pollen over dark vines marks the final bloom. |
| 00:27 Vael | Six lanes at 1.52. Outer storm at 1.48 then center at 2.69 | Suspended indigo spires hang above each lane, then drop into forked cyan-white lightning. Outward fragments leave blue fissures. Shelter in the eye of the outer storm, then leave the center. |

## World and collision

Each grove uses curved branches, root flares, folded leaf sprays and wind-weighted crowns. Conifers have tiered boughs. Cliffs combine a main block with eroded buttresses, sediment seams and biome-dependent caps. Grass roots follow the local slope. Near, middle and far instance batches reduce geometry with distance. The waystones share turned ceramic pedestals, brass ribs and a floating seed. These additions are procedural. Repeated tree forms can still be seen at long range.

The collider uses the scaled trunk at shin height and an offset section for leaning wood. Sweeping a disc to the earliest contact prevents crossing between frames and allows tangential sliding. The same solver handles collision after being shoved. Low roots and foliage remain passable. A dithered opening affects only material between the camera and Liora. This applies in Expeditions.

## Rendering and sound

The seven Meshy creature models in this recording used locally authored skeletons with 7–19 joints. The [new animation pass](falls.md) extends Vael to 32. The procedural bone poses drive projectile launch points. Foot contact on abrupt slopes remains approximate. Release, impact and recoil reuse the project's Stable Audio 3 cues and the combat clock. This pass required no new credit spend.

The world pass draws warnings on the terrain. A second pass samples resolved depth to reject hidden fragments, soften smoke and light contact edges. One packed 192-pixel curl and turbulence texture animates the flow. The storm uses one dynamic lightning buffer and one pooled light. Each other payload shape reuses an instanced batch. The HDR path starts bloom at 1.05 and composites at 0.34. The strongest nearby impact drives one region of the existing final pass. Reduced motion suppresses lens displacement and reduces the wound flash. Touch retains depth and omits multisampling and heat haze. An 8-bit fallback handles devices without half-float support. The near-camera fade and a softer region over Liora reduce occlusion during close combat.

## Verification

- All 54 Node tests passed, including swept movement across a grid boundary and body separation beside a trunk. The Chrome trunk test matched 369 rendered tree positions to 369 colliders. On one clear approach, holding W at 60 Hz and dashing at a simulated 20 Hz both stopped 0.7707 m from the trunk center. [View side contact](trunk.jpg).
- The scene harness sampled 41 moments from 14 attack sequences in each of three configurations. Desktop at 1280×720, bloom disabled at the same size and emulated touch at 844×390 all reported finite actor and instance matrices and at most eight effects-pass calls in these isolated encounters. The captures support visual review. They do not assert pixel-perfect output.
- With networking disabled, both keyboard and emulated touch runs reached Vael, dealt damage, switched to training and returned to the field.
- The starting view measured 87 calls, 834,621 triangles and zero calls in the effects pass. A separate Vael and sky breach test ran 959 frames at 60 FPS in headless Chrome with Metal at 1280×720. The 95th percentile was 16.8 ms. The peak was 102 total calls, 20 effects-pass calls including player moves and 1,089,703 triangles. The timing run forced boss phase transitions. A densely planted view by the windmill reached 1,261,661 triangles. The results are specific to this computer. Physical mobile GPU performance remains unmeasured. [Capture and timing results](creatures.json).
- The production bundle triggered the existing size warning. The portable HTML embeds 91 resources. The video files contain H.264 video and stereo AAC.
