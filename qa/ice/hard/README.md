# Ice Queen · Hard

[Start the duel](../../../Aerfall-Ice-Queen-Hard.html) · [Start at 18%](../../../Aerfall-Ice-Queen-Winter-Solstice.html) · [Normal guide](../README.md)

Keep the launchers alongside `Aerfall.html` and all 14 asset scripts. Pick a weapon and press **Enter**. Move with **WASD**, dash with **Space**, lock on with **Tab** and attack with **J** or left click.

Hard gives the queen 165,000 HP and 30% more damage. Her three ultimates lock **R** at 68%, 42% and 18% HP. A queued hit cannot skip the last storm. Practice starts at 29,700 HP and the fight continues normally after the storm. Normal keeps 110,000 HP and the original 68% and 34% gates.

## Reading the lake

Times are seconds from the start of each cast. Leave red before impact. On a blue beat, the centre of your character must be inside the diamond. Dashing into it works. Dashing in place outside it still hurts. The final three strips keep a red border until the ice breaks. Overlapping strips share one hit.

In Palace, the short diagonals of the four diamonds measure 4.41, 4.15, 3.89 and 3.63 m. In Solstice, the two short diagonals measure 4.06 and 3.76 m. The long diagonal is always 16% longer. Rendering and damage checks read the same dimensions.

| Palace of Mirrors · 15 s | Action |
|---|---|
| 0–2.38 | Twelve arched mirrors rise. The first floor mark returns control. Breaking her guard can interrupt this ordinary spell. |
| 3.36 → 4.18 and 5.55 → 6.43 | As she rebounds, step across the first red track. Return to its original centre on blue. On a cross, step diagonally out of both strips. |
| 7.38 → 8.18 and 9.16 → 10.00 | She lands on the right boot at 7.78 and launches again at 8.29 as the mirrors fill with her image. Repeat twice. The blue diamonds get smaller, so stay close to the last crossing. |
| 10.00–11.89 | The panes splinter on the hand cue. Leave the last diamond for a gap between two of the six rays. |
| 11.89–15.00 | Hold the gap through 12.63. Counter while the crystal lotus opens. Moving or attacking releases the closing camera. |

| Winter Solstice · 21 s | Action |
|---|---|
| 0–5.94 | The queen plants the right boot at 2.97 and 4.04, then lands on the left at 5.74 before the first lock. |
| 7.18 · 8.04 · 9.43 · 10.32 | Move across the first curve. Expect a quick crossed strike, a longer wait for a triple strike and a fast final drop. Only the leading sword deals damage on each beat. |
| 11.90 · 12.99 | The dragon coils around the queen and brands sites I and II. Avoid both breaths. The sites are 3.92 m apart. |
| 14.07 · 15.16 · 16.13 | Step into I, then II during the sword rain. Clear the red circle at II before the greatsword hits. |
| 17.32–21.00 | The last six blades aim one ray along your escape. Turn into the nearest gap and hold through 18.35. Punish the landing. |

## Animation, sound and effects

- The [shared timeline](../../../src/ice/polar.js) drives travel, footsteps, cues and marks. The [animation bake](../../../work/IceQueen/boss/polar.mjs) fits both clips to the existing skeleton at 60 Hz, corrects sole contact and simulates hair, skirt and sleeves. Sampling 14 limb joints in the game gave peak rotations of 5.761° and 5.818° per frame, with less than 0.001 mm bone length drift. The bake checks ground contact against vertices on the supporting boot. The [pose check](pose.mjs) measures horizontal toe drift over three Palace stances and five Solstice stances, with a 1 mm limit after entrance blending.
- The [cloth pass](../../../work/IceQueen/boss/silk.mjs) samples movement in the cast frame. Seven five-joint hair chains carry the turn down their lengths with different delays. Each sleeve swivels around the forearm and four sections trail the gesture. A swing limit prevents inverted locks. The bake filters world orientations before it reconstructs local rotations. The in-game test samples 45 joints across both clips. These tracks add no runtime simulation.
- [Palace](../../../src/ice/palace.js) uses cobalt panes, pearl edges, raised filigree and individually separating triangular facets. The twelve portraits share a 192 × 384 live view of the actor during the echo. The renderer runs this view before the opaque pass. The mirrors share one perspective. The first pair of panes receives the right hand, left skate, right skate and left hand at 2.99, 3.96, 5.24 and 6.36 s. The bake shifts the hips to keep the knuckles or toes against the plane through compression. The impact sounds and cracks follow these same contacts. The test measured 7, 12, 10 and 9 consecutive samples on the four panels at 60 Hz. In between, the pelvis leaves and approaches the pane at the velocity of the pinned pose.
- [Palace swords](../../../src/ice/mirrorBlades.js) assemble from individual triangular facets. Cobalt fullers, silver lancets and gold branches surround a blue jewel. The lead holds for 78 ms before a 112–219 ms accelerating stroke. The point sinks in 33 ms, flexes, then breaks up from the tip to clear the blue mark. The first hit comes alone. Later volleys carry up to five echoes, 42–330 ms behind the lead. Echoes have no independent damage. The [landing test](landings.mjs) checks all nine primary strikes in 234 placements across desktop and touch, plus the sixteen delayed contacts at centre on each profile. The main points were 1.96–3.83 m above the ground 50 ms before impact and met the surface within 1 mm on the hit.
- [Solstice](../../../src/ice/solstice.js) uses a [64-joint dragon](../../../src/ice/tideSpine.js). The jaw draws in ice, fires twice and recoils. Each [jet](../../../src/ice/breath.js) crosses the distance from the open jaw to one locked print in about 120 ms. Its bright core follows the direct path to the print. [Ribbons](../../../src/ice/iceSilk.js) carry flame along that axis. The ordinary dragon keeps its curved breath.
- [Swordfall](../../../src/ice/swordfall.js) times each tip against the ground, then buries the blade and flexes the hilt. The two shelters use asymmetric groups. If the leading sword would fall past the edge it moves toward the interior of the arena, clear of the shelter. The [contact check](landings.mjs) sampled seven beats, each at the original mark and twelve positions on the perimeter. All 182 placements across desktop and touch passed the 1 mm threshold. Both dragon shots reached the marked point on both profiles.
- [Fractured ice](../../../src/ice/winterBreak.js) follows the same curves as the warnings. On the circle strike at 16.13 seconds a 7.24 m blade raises two banks of splinters. At 17.32 the column rises behind the queen while the last three strips freeze.
- Each [ridge](../../../src/ice/polarSpan.js) runs between the two points where its row meets the lake rim. The regular Palace cuts melt first at the centre to reveal the next diamond. Both finishers use five rows per strip on desktop and three on touch. The [in-game endpoint check](ridges.mjs) tested 96 row endpoints across both profiles, including a 26.98 m reach. Every centre row ended within 1 mm of the rim.
- The effects use the existing scene depth texture, HDR targets where supported, selective bloom and the shared impact post-process. Touch uses a 128 × 256 portrait, 42 samples per ribbon instead of 76, fewer petals and smaller spray and mist budgets. Reduced motion softens flashes and impact displacement and skips the close zoom. Floor warnings remain available without bloom.
- [Stable Audio 3 Medium on MLX](../../../work/sound/ice/polar.py) supplied 27 retained stereo sources. The [mix script](../../../work/sound/ice/mix_polar.py) builds 18 stereo 32 kHz clips. Palace reuses these sources with separate timing, pan and pitch for the lead and answering strikes. Solstice uses cleaver, hammerfall, whistle, whiteout and permafrost for the strikes and blasts. The game controls pitch, timing and stereo position.

## Costume fit

The [animation viewer](../../../work/icequeen-viewer/IceQueen-Anim-Viewer.html) embeds the same Queen as the game. The [costume comparison](../../../Aerfall-Ice-Queen-Costume.mp4) shows matched cameras with the effects off. The left side shows the previous model. The right side shows the fitted version. Palace starts at 2.2 seconds and Winter starts at 8.13 seconds.

[The pattern](../../../work/IceQueen/boss/tailoring.mjs) joins the tops of the legs to the corset. The bands are raised rows of the same surface as the thighs, with the original jewel and buckle retained. The navy inner layer bends with the hips. [Six shape keys](../../../work/IceQueen/boss/hipFolds.mjs) correct the fabric in extension, lift and deep flexion. Both the viewer and the game [drive these shapes and the skirt panels](../../../src/ice/costume.js) from the leg angle after sampling the animation.

Blender 5.3 counted 33,243 triangles in Body and 30,000 each in Hair and Head. The new 4,399-triangle section is part of Body and shares its material. In isolation it has one connected piece, no degenerate faces, no overlapping coplanar pairs and no non-manifold edges. Blender reports that its lowest vertex is 0.7115 m above the ground because this inspection isolates the waist and upper legs. The boundary loops meet the original mesh at the waist and stockings.

The [motion check](wardrobe.mjs) samples the Three.js skin at 60 Hz and passes the triangles to [Blender](wardrobe.py). All 50 matching vertices stayed together at 901 Palace and 1,261 Winter samples including endpoints. There were no intersections of the moving skirt with the tested leg and lining surfaces, or self-intersections in the free lining. This test excludes the sewn belt area, boots, unrelated accessories, hair and sleeves. The check uses the Blender CLI on macOS. Set the BLENDER environment variable to override the executable.

To rebuild from the fitted Gentle source and its face cache, run these commands at the repository root.

```sh
node work/IceQueen/boss/pack.mjs
node work/icequeen-viewer/build.mjs
npm run offline
node qa/ice/hard/wardrobe.mjs
```

## Playback and checks

The local [720p60 gameplay recording](../../../Aerfall-Ice-Queen-Hard.mp4) shows both casts with the HUD, scripted keyboard movement and live game audio. It jumps to the practice gate around 18 s. The [1080p60 close view](../../../Aerfall-Ice-Queen-Hard-Cinematic.mp4) starts Palace at 0 s and Solstice at 15 s. It uses an alternate in-engine camera, hides the player and warnings and renders the queen's game sound cues offline. The individual cuts cover [Palace](../../../Aerfall-Palace-of-Mirrors.mp4) and [Solstice](../../../Aerfall-Winter-Solstice.mp4). The local [comparison](../../../Aerfall-Ice-Queen-Hard-Before-After.mp4) plays the new sound on both views. The silent [hair and sleeve comparison](../../../Aerfall-Ice-Queen-Motion.mp4) compares the previous clips against this bake from matched angles with combat effects off. It includes both spells at normal speed and repeats the Palace rebounds at half speed.

Chrome on Apple M4 Pro, ANGLE Metal, 1280 × 720. Counts are separate per-column peaks from the gameplay recording. Frame interval is the 95th percentile.

| Segment | Mean FPS | Frame interval | Draw calls | FX calls | Triangles |
|---|---:|---:|---:|---:|---:|
| Idle | 59.78 | 16.7 ms | 16 | 1 | 172,065 |
| Mirrors | 59.67 | 16.7 ms | 24 | 6 | 367,768 |
| Solstice | 59.62 | 16.8 ms | 28 | 12 | 461,515 |

Before the costume revision, 844 × 390 touch emulation ran both attacks with reduced motion and bloom off at 56.27 and 59.30 FPS. These measurements are from the Mac. Both offline shortcuts and Normal loaded with networking disabled in desktop and touch emulation, with zero reported WebGL errors.

All 479 tests passed. The movement controller cleared both spells with all 12 kits at 30, 60 and 120 Hz. A separate Nightbloom sweep cleared 192 starting configurations per spell. In the Skyweaver timing test, continuous dashing took five hits in Palace and two in Solstice. Reading the marks with 150 ms delay took zero. At 350 ms delay the same route took two and four respectively. A separate uninterrupted scripted Nightbloom fight reached victory with 11,802 HP.

Run from the repository root. The browser checks and recordings use Chrome and a dev server on port 5197. Start it in a separate shell with `npm run dev -- --host 127.0.0.1 --port 5197`. The two recording commands use FFmpeg.

```sh
npm test
node qa/ice/positions.mjs
node qa/ice/balance.mjs
node qa/ice/hard/pose.mjs
node qa/ice/hard/ridges.mjs
node qa/ice/hard/landings.mjs
POLAR=1 ICE_OUT=work/record/ice-hard/keyboard/ node qa/ice/play.mjs
POLAR=1 ICE_OUT=work/record/ice-hard/touch/ node qa/ice/touch.mjs
npm run offline
node qa/ice/hard/offline.mjs
ICE_OUT=work/record/ice-hard/normal-offline/ node qa/ice/offline.mjs
SHOWCASE=1 sh qa/ice/film.sh
node qa/ice/hard/film.mjs
```
