# Ice Queen · Hard

[Start the duel](../../../Aerfall-Ice-Queen-Hard.html) · [Start at 18%](../../../Aerfall-Ice-Queen-Winter-Solstice.html) · [Normal guide](../README.md)

Keep the launchers alongside `Aerfall.html` and all 14 asset scripts. Pick a weapon and press **Enter**. Move with **WASD**, dash with **Space**, lock on with **Tab** and attack with **J** or left click.

Hard gives the queen 165,000 HP and 30% more damage. Her three ultimates lock **R** at 68%, 42% and 18% HP. A queued hit cannot skip the last storm. Practice starts at 29,700 HP and the fight continues normally after the storm. Normal keeps 110,000 HP and the original 68% and 34% gates.

## Reading the lake

Times are seconds from the start of each cast. Leave red before impact. On a blue beat, the centre of your character must be inside the diamond. Dashing into it works. Dashing in place outside it still hurts. The final three strips keep a red border until the ice breaks. Overlapping strips share one hit.

In Palace, the short diagonals of the four diamonds measure 5.50, 5.30, 5.10 and 4.90 m. The red tracks are narrower and each warning lasts at least 0.98 s. Each hit deals about 15% less damage than the previous Palace tuning. In Solstice, the two short diagonals measure 4.06 and 3.76 m. The long diagonal is always 16% longer. Rendering and damage checks read the same dimensions.

| Palace of Mirrors · 15 s | Action |
|---|---|
| 0–2.38 | Twelve arched mirrors rise. The first floor mark returns control. Breaking her guard can interrupt this ordinary spell. |
| 3.36 → 4.40 and 5.50 → 6.54 | As she rebounds, step across the first red track. Return to its original centre on blue. On a cross, step diagonally out of both strips. |
| 7.58 → 8.62 and 9.66 → 10.70 | She lands on the right boot at 7.78 and launches again at 8.29 as the mirrors fill with her image. Repeat twice. The blue diamonds get smaller, so stay close to the last crossing. |
| 10.70–11.89 | The panes splinter on the hand cue. Leave the last diamond for a gap between two of the six rays. |
| 11.89–15.00 | Hold the gap through 12.49. Counter while the crystal lotus opens. Moving or attacking releases the closing camera. |

| Winter Solstice · 21 s | Action |
|---|---|
| 0–5.94 | The queen steps onto her right foot at 2.97 and again at 4.04. She turns on the ball of that foot, jumps at 5.13 and lands on her left at 5.74. |
| 7.18 · 8.04 · 9.43 · 10.32 | Move across the first curve. Expect a quick crossed strike, a longer wait for a triple strike and a fast final drop. Only the leading sword deals damage on each beat. |
| 11.90 · 12.99 | The dragon coils around the queen and brands sites I and II. Avoid both breaths. The sites are 3.92 m apart. |
| 14.07 · 15.16 · 16.13 | Step into I, then II during the sword rain. Clear the red circle at II before the greatsword hits. |
| 17.32–21.00 | The last six blades aim one ray along your escape. Turn into the nearest gap and hold through 18.35. Punish the landing. |

## Animation, sound and effects

- The [shared timeline](../../../src/ice/polar.js) drives travel, footsteps, cues and marks. The [animation bake](../../../work/IceQueen/boss/polar.mjs) fits both clips to the existing skeleton at 60 Hz, corrects sole contact and simulates hair, skirt and sleeves. Across 14 limb joints, the largest rotations per frame outside the striking arm were 5.975° for Palace and 5.861° for Solstice. The striking arm peaked at 35.487° and the wrist at 3.862° during the punches. Bone length drift stayed below 0.001 mm. The [contact pass](../../../work/IceQueen/boss/plants.mjs) checks the supporting boot against the floor and adds hip translation keys at 240 Hz through loaded contacts and the last 100 ms before each punch. The [pose check](pose.mjs) samples horizontal toe drift at 240 Hz over three Palace stances and five Solstice stances, with a 1 mm limit after entrance blending.
- The [cloth pass](../../../work/IceQueen/boss/silk.mjs) samples movement in the cast frame. Seven five-joint hair chains carry the turn down their lengths with different delays. Each sleeve swivels around the forearm and four sections trail the gesture. A swing limit prevents inverted locks. The bake filters world orientations before it reconstructs local rotations. The in-game test samples 45 joints across both clips. These tracks add no runtime simulation.
- [Palace](../../../src/ice/palace.js) uses cobalt panes, pearl edges, raised filigree and individually separating triangular facets. The twelve portraits share a 192 × 384 live view of the actor during the echo. The renderer runs this view before the opaque pass. The mirrors share one perspective. The first pair of panes receives the right fist, left skate, right skate and left fist at 3.00, 3.96, 5.24 and 6.35 s. The bake shifts the hips to keep the knuckles or toes against the plane through compression. The hips travel 19.6 and 21.7 cm toward the glass on the two kicks. The knees fold to 79° and 80°. The pane cracks under load and throws off chips as the boot releases, with separate sounds for impact and release. The test measured 9, 17, 18 and 11 consecutive samples on the four panels at 60 Hz. At 240 Hz, the nearest sole vertex stayed 0.416–0.421 mm clear of the glass on both pushes.
- For each [punch](../../../work/IceQueen/boss/knuckles.mjs), the queen raises the opposite knee, reaches out with the free hand and draws the striking shoulder back. Over the 100 ms ending 11 frames before contact, the hips move just 3 cm away from the right-hand target and 5 cm toward the left-hand target. At the end of that interval the chest is turned 31° and 35° relative to the hips. The fists are 21 and 25 cm behind the hips along the strike axis. The [ice trails](../../../src/ice/iceSilk.js) follow the baked hip path and fade as the queen slows.
- The hips turn first and the free hand pulls back. The striking elbow stays bent at 135° until four frames before contact. Over the last 67 ms each fist advances 46.1 cm relative to the shoulder along the strike axis, up from 29.1 cm. During the last 100 ms the knuckles stay within 1 mm of a straight line perpendicular to the glass. Over the final 1/30 s their speeds along that line average 27.0 and 36.1 m/s, including the leap. At contact the right and left arms deviate sideways by 2.8° and 0.3° in chest space.
- Each fist stays on its pane for one continuous contact, 8/60 s on the right and 10/60 s on the left. The elbow stays 2.9° short of lockout through contact and the first 150 ms of the rebound. The shoulder and turning torso take the recoil. At 240 Hz, wrist drift stayed below 0.066 mm and the closest glove vertices stayed 0.17–0.89 mm clear of the pane.
- The forearm shares the turn into the strike. The sleeve bends separately at the elbow. At impact, upper arm roll relative to the shoulder measures 20.5° on the right and 16.2° on the left. The difference in orientation between the upper arm and the blue sleeve band measures 14.6° on both sides relative to the bind pose.
- The [arm check](arms.mjs) samples 264 poses per punch at 240 Hz, including the windup, strike and rebound. It checks the pause before the strike, hip lead, frost position, the path to the mirror, late elbow extension relative to the shoulder, increasing fist speed over the final four frames, arm alignment in chest space and relative rotation across the sleeve. It sends the deformed skin to [Blender](arms.py) for 34 surface comparisons per pose. These include finger pairs, hair against the upper arm and the striking forearm, hand and sleeve against the body and skirt. The check reports overlaps within the layered sleeve separately. The two adjoining fabric sections can still overlap at a tight fold. At 150 ms before contact, the closest sampled points on each thumb were 0.50–0.93 mm clear of the index and middle fingers.
- [Palace swords](../../../src/ice/mirrorBlades.js) assemble from individual triangular facets. Cobalt fullers, silver lancets and gold branches surround a blue jewel. The lead holds for 78 ms before a 112–219 ms accelerating stroke. The point sinks in 33 ms, flexes, then breaks up from the tip to clear the blue mark. The first hit comes alone. Later volleys carry up to five echoes, 42–330 ms behind the lead. Echoes have no independent damage. The [landing test](landings.mjs) checks all nine primary strikes in 234 placements across desktop and touch, plus the sixteen delayed contacts at centre on each profile. The main points were 1.96–3.83 m above the ground 50 ms before impact and met the surface within 1 mm on the hit.
- [Solstice](../../../src/ice/solstice.js) traces frost along both index fingers and the free boot during the opening turn. The paths come from the animated joints in the packed clip. The attack uses a [64-joint dragon](../../../src/ice/tideSpine.js). The jaw draws in ice, fires twice and recoils. Each [jet](../../../src/ice/breath.js) crosses the distance from the open jaw to one locked print in about 120 ms. A volume of cold air widens as it leaves the jaw. Eddies shear off the edges, and powder spreads along the lake on impact. The shader integrates light and opacity along each camera ray, using up to 23 steps on desktop and 12 on touch. The near ice spires occlude the plume. The ordinary dragon keeps its curved, branching breath.
- [Swordfall](../../../src/ice/swordfall.js) times each tip against the ground, then buries the blade and flexes the hilt. The two shelters use asymmetric groups. If the leading sword would fall past the edge it moves toward the interior of the arena, clear of the shelter. The [contact check](landings.mjs) sampled seven beats, each at the original mark and twelve positions on the perimeter. All 182 placements across desktop and touch passed the 1 mm threshold. Both dragon shots reached the marked point on both profiles.
- [Fractured ice](../../../src/ice/winterBreak.js) follows the same curves as the warnings. The two breath marks and the greatsword strike at 16.13 seconds each raise 22 overlapping crystal fans. The six tall fans around the core open before the fifteen lower fans at the edge. A brief blue-white glint travels up each blade as it breaks the surface. Reduced motion scales this glint to 27%. The sword clears faster so the last three warnings are visible before the final hit at 17.32.
- [Ice withdrawal](../../../src/ice/frostwork.js) locks growth at full height and lowers the ice through the lake. All 22 fans in a mark descend together over 311 ms. The six rays and both edge rows descend together over 540 ms. Spray belongs to the original impact. The [descent check](../rime.mjs) compares the instance transforms during the hold and withdrawal, including the Cathedral crown and the Palace finale. Only the vertical position may change.
- Each [ridge](../../../src/ice/polarSpan.js) runs between the two points where its row meets the lake rim. The regular Palace cuts melt first at the centre to reveal the next diamond. [Split ice](../../../src/ice/rime.js) has an off-axis, double-cut principal blade, a second rank behind it, shorter counter-leaning splinters and a crushed snow base. A [bake](../../../work/IceQueen/rime.mjs) samples three cuts on the supplied reference for the embedded transmission map. Cathedral opens with two fans and raises a separate crown on the first landing. The mirror cuts turn the fans along each slash. The central fans overlap every 0.87 m or less on desktop and 1.13 m or less on touch. The six rays of the Solstice finale also raise lower flanks on both sides, each clipped independently against the lake rim. The [coverage test](../rime.mjs) samples the projected bases across the three marks and all six rays, including the outer edges, and verifies that the glint subsides. The [in-game endpoint check](ridges.mjs) tested 96 row endpoints across both profiles, including a 26.98 m reach. Every centre row ended within 1 mm of the rim.
- The effects use the existing scene depth texture, HDR targets where supported, selective bloom and the shared impact post-process. Touch uses a 128 × 256 portrait, 42 samples per ribbon instead of 76, fewer petals and smaller spray and mist budgets. Reduced motion softens flashes and impact displacement and skips the close zoom. Floor warnings remain available without bloom.
- [Stable Audio 3 Medium on MLX](../../../work/sound/ice/polar.py) supplied 32 retained stereo sources. The [mix script](../../../work/sound/ice/mix_polar.py) builds 22 stereo 32 kHz clips. Palace reuses these sources with separate timing, pan and pitch for the lead and answering strikes. Solstice uses cleaver, hammerfall, whistle, whiteout and permafrost for the strikes and blasts. The game controls pitch, timing and stereo position.

## Defeating the queen

The [last hit](../../../Aerfall-Ice-Queen-Defeat.mp4) shows the in-game victory camera with the HUD hidden. It contains blood and dismemberment. The [ending](../../../src/ice/ending.js) runs in both difficulties. The queen takes the final hit in her current pose. At 0.65 s the head separates and the hair follows the skull. The head hits the ice at 1.43 s. The knees land at 1.57 s and 1.68 s. The body hangs briefly before pitching forward and striking the ice at 2.67 s. Results appear after 4.83 s. A player defeat retains the 1.7 s delay.

The [fall bake](../../../work/IceQueen/boss/fall.mjs) stores the collar trajectory so droplets can leave the moving body and fall independently. The [playback test](ending.mjs) interrupts the right-hand punch on Hard and checks a reduced-motion win on Normal. It verifies the skin, blood visibility and result screen after a retry. Select **Defeated / Fall** in the viewer to scrub the motion.

The [knee solver](../../../work/IceQueen/boss/fallKnees.mjs) draws the knees together before they touch down. The pelvis then swings over the two planted knees. The heels lift in sequence and both feet turn to the same side as they settle. The [paired views](kneel.jpg) show the change at the knees and boots. The silent [motion comparison](../../../Aerfall-Ice-Queen-Kneel-Compare.mp4) hides the spray and floor stains for clarity. It shows the whole fall at normal speed, then the knees at 3.4 s and feet at 5.9 s at half speed, followed by an overhead replay at 9.2 s.

The arms, wrists and fingers relax in sequence. The [hair animation](../../../work/IceQueen/boss/fallHair.mjs) follows seven back locks and two front locks in lake coordinates at 240 Hz. Their roots follow the head independently of the torso. The [hair material](../../../src/ice/portrait.js) lets the ends settle in thin layers on the ice.

The [landing check](fall.mjs) sampled at 240 Hz. Neither planted knee moved more than 1 mm. From the second contact onward the knee joints stayed 132 mm apart and the horizontal distance between the ankles stayed under 164 mm. It also read the height of 3,882 vertices near the ends of the hair after skinning and floor contact in WebGL. At 4 s the median height fell from 76.4 mm to 11.9 mm and the 95th percentile fell from 160.0 mm to 26.6 mm. Scrubbing back through contact and returning to 4 s produced the same readings. The earlier silent [hair comparison](../../../Aerfall-Ice-Queen-Fall-Compare.mp4) opens on the full body, shows the hair landing at half speed from 3.70 s, then cuts to a higher view at 9.40 s.

## Costume fit

The [animation viewer](../../../work/icequeen-viewer/IceQueen-Anim-Viewer.html) embeds the same Queen as the game. The [costume comparison](../../../Aerfall-Ice-Queen-Costume.mp4) shows matched cameras with the effects off. The left side shows the previous model. The right side shows the fitted version. Palace starts at 2.2 seconds and Winter starts at 8.13 seconds.

The [nape fit](../../../work/IceQueen/boss/nape.mjs) brings the inner edge of the hair against the skull behind both ears and blends the attachment into the surrounding strands. It preserves the seven animated chains. The [section test](nape.mjs) checks 301 cuts spaced 0.5 mm apart across the back of the head. Each cut requires contact between triangles fully bound to the head and unaffected by shape keys.

[The pattern](../../../work/IceQueen/boss/tailoring.mjs) joins the tops of the legs to the corset. The bands are raised rows of the same surface as the thighs, with the original jewel and buckle retained. The navy inner layer bends with the hips. [Six shape keys](../../../work/IceQueen/boss/hipFolds.mjs) correct the fabric in extension, lift and deep flexion. Both the viewer and the game [drive these shapes and the skirt panels](../../../src/ice/costume.js) from the leg angle after sampling the animation.

Blender 5.3 counted 33,243 triangles in Body and 30,000 each in Hair and Head. The new 4,399-triangle section is part of Body and shares its material. In isolation it has one connected piece, no degenerate faces, no overlapping coplanar pairs and no non-manifold edges. Blender reports that its lowest vertex is 0.7115 m above the ground because this inspection isolates the waist and upper legs. The boundary loops meet the original mesh at the waist and stockings.

The [motion check](wardrobe.mjs) samples the Three.js skin at 60 Hz and passes the triangles to [Blender](wardrobe.py). All 50 matching vertices stayed together at 901 Palace, 1,261 Winter and 241 defeat samples including endpoints. There were no intersections of the moving skirt with the tested leg and lining surfaces, or self-intersections in the free lining. The skirt check excludes the sewn belt area, boots, unrelated accessories, hair and sleeves. A separate check during the fall tests the two legs against each other, including the boots and stocking bands below the joined waist. The check uses the Blender CLI on macOS. Set the BLENDER environment variable to override the executable.

To rebuild from the fitted Gentle source and its face cache, run these commands at the repository root.

```sh
node work/IceQueen/boss/pack.mjs
node work/IceQueen/boss/polar.mjs
node work/icequeen-viewer/build.mjs
npm run offline
node qa/ice/hard/wardrobe.mjs
```

## Playback and checks

The local [720p60 gameplay recording](../../../Aerfall-Ice-Queen-Hard.mp4) shows both casts with the HUD, scripted keyboard movement and live game audio. It jumps to the practice gate around 18 s. The [1080p60 close view](../../../Aerfall-Ice-Queen-Hard-Cinematic.mp4) starts Palace at 0 s and Solstice at 15 s. It uses an alternate in-engine camera, hides the player and warnings and renders the queen's game sound cues offline. The individual cuts cover [Palace](../../../Aerfall-Palace-of-Mirrors.mp4) and [Solstice](../../../Aerfall-Winter-Solstice.mp4). The silent [punch comparison](../../../Aerfall-Ice-Queen-Mirror-Compare.mp4) shows both strikes without effects at full speed and at quarter speed. The slow replay samples the game animation at 240 Hz. A thin line marks the glass in the wide shots. The closer shots follow the torso. The [hold comparison](mirror-hold.jpg) shows both elbows after impact. The [arm comparison](mirror-extension.jpg) shows the final 67 ms from the same angle on each take. The [earlier whole-body comparison](mirror-windup.jpg) shows the windup and impact on each side. The [earlier arm close-ups](mirror-drive.jpg) show the sleeve and elbow fit. The [earlier grip comparison](mirror-grip.jpg) covers finger closure. In the [offline viewer](../../../work/icequeen-viewer/IceQueen-Anim-Viewer.html) select Palace of Mirrors and scrub to 3.00 and 6.35 s. The viewer follows the upper torso through the rebound, including the offset baked into the skeleton. The silent [footwork comparison](../../../Aerfall-Ice-Queen-Footwork-Compare.mp4) shows the previous and current clips side by side with combat effects off. It opens with the Solstice dance, follows with the Palace rebounds and repeats both turns and kicks at half speed.

Chrome on Apple M4 Pro, ANGLE Metal, 1280 × 720. Counts are separate per-column peaks from the gameplay recording. Frame interval is the 95th percentile.

| Segment | Mean FPS | Frame interval | Draw calls | FX calls | Triangles |
|---|---:|---:|---:|---:|---:|
| Idle | 59.23 | 16.8 ms | 16 | 1 | 172,065 |
| Mirrors | 60.00 | 16.8 ms | 24 | 6 | 366,202 |
| Solstice | 60.00 | 16.7 ms | 28 | 12 | 461,525 |

At 844 × 390, touch emulation ran both attacks with reduced motion and bloom off at 59.82 and 60.01 FPS. These measurements are from the Mac. Both offline shortcuts and Normal loaded with networking disabled in desktop and touch emulation, with zero reported WebGL errors.

All 481 tests passed. The movement controller cleared both spells with all 12 kits at 30, 60 and 120 Hz. A separate Nightbloom sweep cleared 192 starting configurations per spell. In the Skyweaver timing test, continuous dashing took five hits in Palace and two in Solstice. Reading the marks with 150 ms delay took zero. At 350 ms delay the same route took zero hits in Palace and four in Solstice. A separate uninterrupted scripted Nightbloom fight reached victory with 14,818 HP.

Run from the repository root. The browser checks and recordings use Chrome and a dev server on port 5197. Start it in a separate shell with `npm run dev -- --host 127.0.0.1 --port 5197`. The two recording commands use FFmpeg.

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
node qa/ice/hard/film.mjs
DEFEAT=1 node qa/ice/hard/film.mjs
```
