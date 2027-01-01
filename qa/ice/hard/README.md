# Ice Queen · Hard

[Start the duel](../../../Aerfall-Ice-Queen-Hard.html) · [Start at 18%](../../../Aerfall-Ice-Queen-Winter-Solstice.html) · [Normal guide](../README.md)

Keep the launchers alongside `Aerfall.html` and all the asset scripts. Pick a weapon and press **Enter**. Move with **WASD**, dash with **Space**, lock on with **Tab** and attack with **J** or left click.

Hard gives the queen 165,000 HP and 30% more damage. Her three ultimates lock **R** at 68%, 42% and 18% HP. A queued hit cannot skip the last storm. Practice starts at 29,700 HP and the fight continues normally after the storm. Normal keeps 110,000 HP and the original 68% and 34% gates.

## Reading the lake

Times are seconds from the start of each cast. Leave red before impact. On a blue beat, the centre of your character must be inside the diamond. Dashing into it works. Dashing in place outside it still hurts. The final three strips keep a red border until the ice breaks. Overlapping strips share one hit.

| Tornado · 15 s | Action |
|---|---|
| 0–3.55 | She pivots on her left foot, draws two threads up to her wrists and rises into the funnel. The first red path returns control. Breaking her guard can interrupt the attack. |
| 3.55, 5.22, 6.92, 8.62 | Each path locks onto your current position. Step sideways once you see it. You have about 0.9 s before she moves. |
| 4.44–5.08, 6.14–6.78, 7.84–8.48, 9.54–10.18 | The moving eye deals one hit per pass. You can cross behind it. The first three passes carry her up to 3.6 m past your old position. On the fourth she stops there. |
| 10.28–12.07 | Twelve blades swing into six pairs. Move between two red rays before the burst at 11.53. Hold through 12.07. |
| 12.07–15 | She lands on the right foot at 13.10 and the crystal opens behind her. Use the recovery to attack. Movement or a weapon action releases the close camera. |

In Solstice, the two blue diamonds have short diagonals of 4.06 and 3.76 m. The long diagonal is always 16% longer. Rendering and damage checks read the same dimensions.

| Winter Solstice · 21 s | Action |
|---|---|
| 0–5.94 | The queen steps onto her right foot at 2.97 and again at 4.04. She turns on the ball of that foot, jumps at 5.13 and lands on her left at 5.74. |
| 7.18 · 8.04 · 9.43 · 10.32 | Move across the first curve. Expect a quick crossed strike, a longer wait for a triple strike and a fast final drop. Only the leading sword deals damage on each beat. |
| 11.90 · 12.99 | The dragon coils around the queen and brands sites I and II. Avoid both breaths. The sites are 3.92 m apart. |
| 14.07 · 15.16 · 16.13 | Step into I, then II during the sword rain. Clear the red circle at II before the greatsword hits. |
| 17.32–21.00 | The last six blades aim one ray along your escape. Turn into the nearest gap and hold through 18.35. Punish the landing. |

## Animation, sound and effects

- The [Tornado timeline](../../../src/ice/gale.js) drives travel, footsteps, cues and floor warnings. The internal slot stays `palace` for recorded inputs and viewer links. Collision uses the relative motion of the player and boss over each step, clipped to the active charge. The visible warning shrinks with the distance remaining.
- The [animation bake](../../../work/IceQueen/boss/polar.mjs) fits both clips to the existing skeleton at 60 Hz. The [contact pass](../../../work/IceQueen/boss/plants.mjs) pins the front of the skinned boot to the ice through the opening turn and the return to idle. The [pose check](pose.mjs) samples the soles at 240 Hz, measures horizontal drift through two Tornado stances and five Solstice stances, and checks that Tornado’s free boot stays above the lake.
- The [cloth pass](../../../work/IceQueen/boss/silk.mjs) samples movement in the cast frame. Seven five-joint hair chains carry the turn down their lengths with different delays. Each sleeve swivels around the forearm and four sections trail the gesture. A swing limit prevents inverted locks. The bake filters world orientations before it reconstructs local rotations. The in-game test samples 45 joints across both clips. These tracks add no runtime simulation.
- The [wind](../../../src/ice/vortex.js) integrates the light and density of the snow along each camera ray, with up to 38 samples on desktop and 17 on touch. The crown lags the eye during acceleration. [Ice spires](../../../src/ice/stormGlass.js) grow beside the caster. Overlapping plates freeze around the eye, split apart at 11.53 s and release [trails of fragments](../../../src/ice/tornado.js). A six-armed snow crystal opens behind the landing. The [placement check](landings.mjs) follows the wind through all four charges and checks both sword tips on each ray. It also interrupts the attack to check that the effects disappear.
- The [arm check](arms.mjs) passes 901 deformed poses to [Blender](arms.py) for 70 surface comparisons per pose. These include finger pairs, opposite hands, hair and accessories against both upper arms, and hands and sleeves against the body. The layers of the same sleeve can overlap when they fold. The test reports those contacts separately.
- [Solstice](../../../src/ice/solstice.js) traces frost along both index fingers and the free boot during the opening turn. The paths come from the animated joints in the packed clip. The attack uses a [64-joint dragon](../../../src/ice/tideSpine.js). The jaw draws in ice, fires twice and recoils. Each [jet](../../../src/ice/breath.js) crosses the distance from the open jaw to one locked print in about 120 ms. A volume of cold air widens as it leaves the jaw. Eddies shear off the edges, and powder spreads along the lake on impact. The shader integrates light and opacity along each camera ray, using up to 23 steps on desktop and 12 on touch. The near ice spires occlude the plume. The ordinary dragon keeps its curved, branching breath.
- [Swordfall](../../../src/ice/swordfall.js) times each tip against the ground, then buries the blade and flexes the hilt. The two shelters use asymmetric groups. If the leading sword would fall past the edge it moves toward the interior of the arena, clear of the shelter. The [contact check](landings.mjs) sampled seven beats, each at the original mark and twelve positions on the perimeter. All 182 placements across desktop and touch passed the 1 mm threshold. Both dragon shots reached the marked point on both profiles.
- [Fractured ice](../../../src/ice/winterBreak.js) follows the same curves as the warnings. The two breath marks and the greatsword strike at 16.13 seconds each raise 22 overlapping crystal fans. The six tall fans around the core open before the fifteen lower fans at the edge. A brief blue-white glint travels up each blade as it breaks the surface. Reduced motion scales this glint to 27%. The sword clears faster so the last three warnings are visible before the final hit at 17.32.
- [Ice withdrawal](../../../src/ice/frostwork.js) locks growth at full height and lowers the ice through the lake. All 22 fans in a mark descend together over 311 ms. The six rays and both edge rows descend together over 540 ms. Spray belongs to the original impact. The [descent check](../rime.mjs) compares the instance transforms during the hold and withdrawal, including the Cathedral crown and the Tornado finale. Only the vertical position may change.
- Each [ridge](../../../src/ice/polarSpan.js) runs between the two points where its row meets the lake rim. [Split ice](../../../src/ice/rime.js) has an off-axis, double-cut principal blade, a second rank behind it, shorter counter-leaning splinters and a crushed snow base. A [bake](../../../work/IceQueen/rime.mjs) samples three cuts on the supplied reference for the embedded transmission map. Cathedral opens with two fans and raises a separate crown on the first landing. The central fans overlap every 0.87 m or less on desktop and 1.13 m or less on touch. The six rays of the Solstice finale also raise lower flanks on both sides, each clipped independently against the lake rim. The [coverage test](../rime.mjs) samples the projected bases across the three marks and all six rays, including the outer edges, and verifies that the glint subsides. The [in-game endpoint check](ridges.mjs) tested 96 row endpoints across both profiles, including a 26.98 m reach. Every centre row ended within 1 mm of the rim.
- The effects use the existing scene depth texture, HDR targets where supported, selective bloom and the shared impact post-process. On touch, Tornado uses a 128 × 128 noise map, 46 segments per wind trail and a smaller spray budget. Reduced motion softens flashes and impact displacement and skips the close zoom. Floor warnings remain available without bloom.
- [Stable Audio 3 Medium on MLX](../../../work/sound/ice/polar.py) supplied 32 retained stereo sources. The [mix script](../../../work/sound/ice/mix_polar.py) builds 22 stereo 32 kHz clips. Tornado reuses the existing sound effects with timing, pan and pitch changes for lift, charges, shatter and landing. Solstice uses cleaver, hammerfall, whistle, whiteout and permafrost for the strikes and blasts. The game controls pitch, timing and stereo position.

## Defeating the queen

The [last hit](../../../Aerfall-Ice-Queen-Defeat.mp4) shows the in-game victory camera with the HUD hidden. It contains blood and dismemberment. The [ending](../../../src/ice/ending.js) runs in both difficulties. The queen takes the final hit in her current pose. At 0.65 s the head separates and the hair follows the skull. The head hits the ice at 1.43 s. The knees land at 1.57 s and 1.68 s. The body hangs briefly before pitching forward and striking the ice at 2.67 s. Results appear after 4.83 s. A player defeat retains the 1.7 s delay.

The [fall bake](../../../work/IceQueen/boss/fall.mjs) stores the collar trajectory so droplets can leave the moving body and fall independently. The [playback test](ending.mjs) interrupts the right-hand punch on Hard and checks a reduced-motion win on Normal. It verifies the skin, blood visibility and result screen after a retry. Select **Defeated / Fall** in the viewer to scrub the motion.

The [knee solver](../../../work/IceQueen/boss/fallKnees.mjs) draws the knees together before they touch down. The pelvis then swings over the two planted knees. The heels lift in sequence and both feet turn to the same side as they settle. The [paired views](kneel.jpg) show the change at the knees and boots. The silent [motion comparison](../../../Aerfall-Ice-Queen-Kneel-Compare.mp4) hides the spray and floor stains for clarity. It shows the whole fall at normal speed, then the knees at 3.4 s and feet at 5.9 s at half speed, followed by an overhead replay at 9.2 s.

The arms, wrists and fingers relax in sequence. The [hair animation](../../../work/IceQueen/boss/fallHair.mjs) follows seven back locks and two front locks in lake coordinates at 240 Hz. Their roots follow the head independently of the torso. The [hair material](../../../src/ice/portrait.js) lets the ends settle in thin layers on the ice.

The [landing check](fall.mjs) sampled at 240 Hz. Neither planted knee moved more than 1 mm. From the second contact onward the knee joints stayed 132 mm apart and the horizontal distance between the ankles stayed under 164 mm. It also read the height of 3,882 vertices near the ends of the hair after skinning and floor contact in WebGL. At 4 s the median height fell from 76.4 mm to 11.9 mm and the 95th percentile fell from 160.0 mm to 26.6 mm. Scrubbing back through contact and returning to 4 s produced the same readings. The earlier silent [hair comparison](../../../Aerfall-Ice-Queen-Fall-Compare.mp4) opens on the full body, shows the hair landing at half speed from 3.70 s, then cuts to a higher view at 9.40 s.

## Costume fit

The [animation viewer](../../../work/icequeen-viewer/IceQueen-Anim-Viewer.html) embeds the same Queen as the game. The [costume comparison](../../../Aerfall-Ice-Queen-Costume.mp4) shows matched cameras with the effects off. The left side shows the previous model. The right side shows the fitted version. That older comparison predates Tornado.

The [nape fit](../../../work/IceQueen/boss/nape.mjs) brings the inner edge of the hair against the skull behind both ears and blends the attachment into the surrounding strands. It preserves the seven animated chains. The [section test](nape.mjs) checks 301 cuts spaced 0.5 mm apart across the back of the head. Each cut requires contact between triangles fully bound to the head and unaffected by shape keys.

[The pattern](../../../work/IceQueen/boss/tailoring.mjs) joins the tops of the legs to the corset. The bands are raised rows of the same surface as the thighs, with the original jewel and buckle retained. The navy inner layer bends with the hips. [Six shape keys](../../../work/IceQueen/boss/hipFolds.mjs) correct the fabric in extension, lift and deep flexion. Both the viewer and the game [drive these shapes and the skirt panels](../../../src/ice/costume.js) from the leg angle after sampling the animation.

The [Tornado comparison](../../../Aerfall-Ice-Queen-Hip-Compare.mp4) shows the same knee lift from matched cameras before and after refitting the upper thighs. The fabric follows each thigh up to the shared seam. To catch pinching even when no triangles intersect, the motion check measures the front-to-back depth of the 32 vertices at 904 mm in each thigh's bind frame. The depth must stay within 5% of its resting value. The largest loss across both Hard casts and the fall dropped from 29.5% to 1.4%.

Blender 5.3 counted 33,243 triangles in Body and 30,000 each in Hair and Head. The new 4,399-triangle section is part of Body and shares its material. In isolation it has one connected piece, no degenerate faces, no overlapping coplanar pairs and no non-manifold edges. Blender reports that its lowest vertex is 0.7115 m above the ground because this inspection isolates the waist and upper legs. The boundary loops meet the original mesh at the waist and stockings.

The [motion check](wardrobe.mjs) samples the Three.js skin at 60 Hz and passes the triangles to [Blender](wardrobe.py). All 50 matching vertices stayed together at 901 Tornado, 1,261 Winter and 241 defeat samples including endpoints. There were no intersections of the moving skirt with the tested leg and lining surfaces, or self-intersections in the free lining. The skirt check excludes the sewn belt area, boots, unrelated accessories, hair and sleeves. A separate check during the fall tests the two legs against each other, including the boots and stocking bands below the joined waist. The check uses the Blender CLI on macOS. Set the BLENDER environment variable to override the executable.

To rebuild from the fitted Gentle source and its face cache, run these commands at the repository root.

```sh
node work/IceQueen/boss/pack.mjs
node work/IceQueen/boss/polar.mjs
node work/icequeen-viewer/build.mjs
npm run offline
node qa/ice/hard/wardrobe.mjs
```

## Playback and checks

[Tornado in combat](../../../Aerfall-Ice-Queen-Tornado.mp4) shows the live camera and floor warnings at 1080p60. The [alternate camera](../../../Aerfall-Ice-Queen-Tornado-Close.mp4) hides the player and warnings for a clear view of the casting motion and her expression during the second lock. Both recordings step the game at 60 Hz and use the queen’s in-game sound cues. For interactive inspection, open [Tornado in the viewer](../../../work/icequeen-viewer/IceQueen-Anim-Viewer.html#tornado). Choose Wide to see the funnel, or turn VFX off for the raw poses.

The [unpaused run](../../../Aerfall-Ice-Queen-Tornado-Live.mp4) includes the HUD and player movement. The silent [motion comparison](../../../Aerfall-Ice-Queen-Tornado-Compare.mp4) shows the previous clip on the left and the revised clip on the right with the storm hidden. Both cameras follow the height of the queen. Watch the left toe during the turn, the forward lean on each run and the right heel after touchdown at 13.10 s.

The [combat tests](../../ice.test.js) check the moving hit area, the fourth stop, a dash through the eye, guard breaks, walking out with a 350 ms reaction delay on Skyweaver and both Hard spells with every kit at 30, 60 and 120 Hz. The [position sweep](../positions.mjs) tests 192 starting configurations per spell.

Run from the repository root. The browser checks and recordings use Chrome and a dev server on port 5197. Start it in a separate shell with `npm run dev -- --host 127.0.0.1 --port 5197`. The recording commands use FFmpeg.

```sh
npm test
node qa/ice/positions.mjs
node qa/ice/balance.mjs
node qa/ice/hard/pose.mjs
node qa/ice/hard/fall.mjs
node qa/ice/hard/arms.mjs
node qa/ice/hard/nape.mjs
node qa/ice/hard/ridges.mjs
node qa/ice/hard/landings.mjs
ICE_OUT=work/record/ice-hard/ending/ node qa/ice/hard/ending.mjs
POLAR=1 ICE_OUT=work/record/ice-hard/keyboard/ node qa/ice/play.mjs
POLAR=1 ICE_OUT=work/record/ice-hard/touch/ node qa/ice/touch.mjs
npm run offline
node qa/ice/hard/offline.mjs
ICE_OUT=work/record/ice-hard/normal-offline/ node qa/ice/offline.mjs
SHOWCASE=1 sh qa/ice/film.sh
TORNADO=1 node qa/ice/hard/film.mjs
TORNADO=1 CINEMA=1 node qa/ice/hard/film.mjs
node qa/ice/hard/film.mjs
DEFEAT=1 node qa/ice/hard/film.mjs
```
