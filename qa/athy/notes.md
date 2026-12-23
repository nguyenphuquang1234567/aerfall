# Athanasia · The Princess Who Defied Fate

[Hard mode, the music box and the revised arms](hard.md) · The original encounter below describes Normal.

[Play offline](../../Aerfall-Athanasia.html) · [Full fight](../../Aerfall-Athanasia.mp4) · [Before and after](../../Aerfall-Athanasia-Before-After.mp4) · [Two-angle motion study](../../Aerfall-Athanasia-Motion.mp4) · [Footwork close-up](../../Aerfall-Athanasia-Footwork.mp4) · [A Queen’s Gambit in the arena](../../Aerfall-Athanasia-Gambit-Court.mp4) · [Thigh and knee motion from four views](../../Aerfall-Athanasia-Gambit-Thighs.mp4) · [Grip and final cut](../../Aerfall-Athanasia-Sword.mp4) · [The Inverted Palace](../../Aerfall-Athanasia-Palace.mp4) · [The Execution That Never Was](../../Aerfall-Athanasia-Execution.mp4) · [Story, sources, cues and hit times](design.md)

| Boss selection | In combat at rest |
| --- | --- |
| ![Original leg pose in the menu](portrait.jpg) | ![Original leg pose in the arena](stance.jpg) |
| **A Queen’s Gambit** | **Sword impact** |
| ![The first lunge from the side](lunge.jpg) | ![The sword breaks the court pavement](rupture.jpg) |
| **The Inverted Palace** | **The Execution That Never Was** |
| ![Inverted towers above the court](palace.jpg) | ![The sword hangs in the eclipse](execution.jpg) |

## Start the duel

Open the shortcut beside `Aerfall.html` and all eleven `Aerfall.assets-*.js` files. The same encounter is available from Boss Rift or at `?mode=athanasia` on the dev server. Normal supports all ten weapons. Press **Enter** to begin, **Space** to skip the introduction or dash in combat, **Tab** for target lock and **WASD** to move. Attack with **J**, left click or the attack button on touch. Use **Q E F R** for weapon skills. The pause menu includes reduced camera motion.

Dodge three falling towers. Place them close enough to run between them. The lit tower casts a blue rectangular shadow. Take shelter inside it until the rays have passed. The shadow gets narrower each time. During the execution, stand on an intact gold clasp until the targeting blade stops following you, then dash away. Repeat at a different clasp. Get beyond the fracture and release the attack button. When the word **Attack** appears, tap once. You have 550 milliseconds. Holding the button cannot rescue a missed input.

## Athanasia's defeat

[Ending with game audio](../../Aerfall-Athanasia-Liquid.mp4) · [Fluid comparison at 205 ms, original left and revised right](liquid-compare.png) · [Previous and revised hair at half speed](../../Aerfall-Athanasia-Hair-Compare.mp4) · [Timing and sound cues](../../src/athy/lastPage.js)

[Moving jets](../../src/athy/blood.js) use 28 vertices around each of 77 sections on desktop and 18 around each of 49 sections on touch. A frame follows the flow through bends. Smooth normals wrap across the seam. Pressure falls over each pulse, the thinner sections break apart, and the droplets stretch along their velocities. The original floor contacts and camera timing are preserved.

Run `node qa/athy/liquid.mjs` and `TOUCH=1 node qa/athy/liquid.mjs` with Vite on port 5189. Both runs check positions and normals and save six frames between 105 and 1,090 ms after the cut. `node qa/kurome/live-funeral.mjs athy` records the full ending and game audio after applying lethal damage once.

The last point of boss HP starts the same sequence on Normal and Hard. The head separates at 0.62 s. The crown hits the floor at 1.52 s and bounces at 1.79 s. The hips land at 2.16 s, followed by the shoulders at 2.49 s. The result and retry button appear after 4.45 s. Reduced motion keeps a fixed camera. Player defeat and phase gates keep their original behaviour.

The high detail mesh assigns 94,999 triangles to the head, hair and ornaments and 206,853 to the body. The two surfaces share the original texture and vertices. Run `python3 work/athy/hair.py` after changing the source mesh. The script uses NumPy, SciPy and Pillow to separate connected surfaces along the painted edges and write `src/athy/locks.bin`. Run `python3 work/athy/foley.py` with NumPy, SciPy and SoundFile to regenerate both stereo cues. The spray uses four edits from the [Stable Audio 3 Medium take](../../work/sound/kurome/funeral/drop.wav) generated with seed 731301.

The [simulation](../../src/athy/curls.js) starts from the last skinned pose. Eleven roots follow the head. Each of the ten rows stores a position and rotation per guide at 120 Hz. The upper hair shares one continuous mesh. At the bottom, [sixteen separate ends](../../src/athy/ringlets.js) flex according to their length and speed. The solver uses moving shapes around the collar, shoulder and left sleeve to approximate contact. Each lock slows as it touches the marble. Six samples drive the contact shadow.

At 30, 60 and 120 Hz the [motion check](curls.mjs) measured a maximum handoff error below 0.000030 scene units. The first and last tip guides reached floor height between 1.65 and 2.09 s. The individual ends retain some height where the curls turn up. In the [viewer](../../work/athanasia-texture/result/Athanasia-3D.html), choose **Trong game**, **Gục ngã** and **Sau lưng** to follow the full 4.45 seconds.

## Character

The [runtime GLB](../../public/assets/athanasia.glb) uses a single skinned mesh. The [rig](../../work/athy/rig.py) keeps the original hands from the [4K model](../../work/athanasia-texture/result/Athanasia-4K.glb). Its 59 joints include the 24 from Meshy, five for the curls, earrings and train, and three per finger. [Finger weights](../../work/athy/hand_weights.py) blend across shared vertices between adjacent fingers. These contacts limit how far the fingers can spread. The bell sleeve can turn around the forearm without twisting the hand.

The [hand texture bake](../../work/athanasia-texture/hand_skin.py) replaces the projected wrist shadows and dark finger streaks in both hands. The top row uses the menu camera. The lower rows isolate the base color on the same posed mesh with scene lighting disabled.

![Before and after on the raised hand and both palms](hand-skin.jpg)

[Watch the updated hands during the invitation, swan cast and sword grip](../../Aerfall-Athanasia-Hands.mp4) · [Earlier wrist footage](../../Aerfall-Athanasia-Wrists.mp4)

[Wrist close-ups before the texture cleanup](original-wrists.jpg)

- Both detail levels retain the same 2,649 source triangles across the hands and wrists. The [asset audit](../../work/athy/audit.py) checks that every edge around each wrist has a matching face and that duplicates at texture seams move together. It also checks positions, normals, UVs and the shared 4096 × 4096 base-colour PNG. The audit uses Pillow to sample each hand for dark streaks and compare the median wrist and hand colours on both sides. A 15-triangle bridge between the shoes was removed and each side capped.
- All 3,089 vertices of the central face check have full head influence. The same 4,011 facial triangles survive both detail levels. The ink and rim shading is masked away from the face. Eyes remain painted. She looks around by moving her head.
- [Meshoptimizer](../../work/athy/lod.mjs) protects the head, hands, wrist seams and leg contours. Below an estimated height of 219 pixels, the camera switches from 301,852 to 140,000 triangles. It restores the full mesh above 280 pixels. Both levels share the same vertex buffers. The RGBA8 atlas costs about 85.33 MiB with mipmaps.
- In a registered 240 × 240 crop from nine units away, the mean of the largest RGB differences per pixel was 0.98 on a 255-level scale. 1,630 pixels exceeded ten levels. The peak was 99 in that pose.
- [Footwork](../../src/athy/footwork.js) uses each leg’s own bind plane and initial bend. Only the thigh aims at the target. The shin rotates about its local hinge. When a long reach would lock the knee, the pelvis shifts within reach of both ankles. The heel can swivel around the ball of the foot on a pivot. The front lace follows the forward and outward travel of each knee.
- The portrait and post-turn checks compared 6,433 leg vertices with their original local positions. Maximum error was 2.40 × 10⁻⁸ model units. During the pivot drill, the maximum supporting toe displacement per frame was 0.0000821 world units at 30 Hz and below 10⁻⁶ at 60 and 120 Hz. The largest sampled gap between the lower sole and ground during grounded casts was 0.00083 world units.
- [Fencing](../../src/athy/fencing.js) gives the right hand a diagonal grip. All five digits close on the shorter hilt. The forearm carries the roll while the wrist bends sideways. The guard and pommel stay full size as the blade forms and dissolves. The execution swords keep their ceremonial proportions.
- At 60 Hz the largest single step was 3.35° for the right wrist during the combo and 2.80° for the left wrist across all casts. [Skin strain](../../work/athy/strain.py) sampled 503,608 edges in 281 poses. The peak ratio of posed edge length to bind length was 1.88 around the wrists and 2.79 across the full mesh. Some local fabric stretch remains where the source mesh joins the sleeves and hair.

### A Queen’s Gambit

![Upper thigh at 0.69 s from below. The previous skin is on the left, the corrected skin on the right. The grey views isolate the shape.](gambit-thighs.jpg)

The previous hip blend ran down the exposed thigh. During the first step, the pelvis held back the upper part of the thigh as the knee moved forward. In the matching 0.69 s pose, the worst point on the right thigh was 0.0446 model units from where the femur would carry it, about 10.1% of the bone length. The old section check started below the fold.

[Leg weights](../../work/athy/leg_weights.py) now trace connected surfaces from the shoes to the waist, including vertices previously attached only to the pelvis. The hip blend stays around each socket. Both visible thighs follow their own femur, with the same skeleton, stance and knee motion.

The [game shader](../../src/athy/actor.js) also softens a painted line on the inner thighs. The leg texture and stocking trim are unchanged. The [viewer](../../work/athanasia-texture/result/Athanasia-3D.html) uses the same skin for textured and grey playback. Scrubbing reconstructs the foot anchors at 120 Hz.

The [earlier knee comparison](gambit-knees.jpg) shows the stance change at 1.18 s, before this hip correction. Against a stationary target at 60 Hz, the lateral and fore-aft ankle distances on both thrusts went from 0.258 by 0.428 to 0.342 by 0.540 model units. The finishing cut held 0.298 by 0.400. At the three contacts the front knee bent 17.9°, 12.6° and 20.8°. The rear knee kept 6.8° of flexion. Both boots were planted at every contact.

The [posture check](posture.mjs) measures signed flexion, hinge alignment and bone lengths during the introduction, pivots, jumps, all six spells, interrupted thrust and defeat at 30, 60 and 120 Hz. With zero defined as straight, the full stationary-target Gambit ranged from +2.70° to +21.86° across these rates. Outward thigh angle stayed below 10° and axial thigh rotation below 9°. A separate interruption drill reached 28.6° of flexion during recovery.

The [clearance check](../../work/athy/clearance.py) follows the thigh surface up to the hip and checks the faces that connect it to the waist. Across 735 game poses and 554 samples of the full viewer clip, neither detail level showed flipped or intersecting thigh faces or leg contact with the skirt. Maximum thigh drift relative to its femur was 1.01 × 10⁻⁷ model units. Across 301 Gambit game samples, area changed by at most 0.213% over 140 cross-sections per level. The largest volume changes in the capped thigh, knee and calf segments were 0.022%, 0.219% and 0.001%. These segment volumes exclude the pelvis. Sampling cannot rule out contact between frames.

The half-speed [four-view recording](../../Aerfall-Athanasia-Gambit-Thighs.mp4) shows the full pose, a close-up from below, the same angle in grey, and a side view tracking hip, knee and ankle centres. Gold follows the right leg and cyan the left. The [arena recording](../../Aerfall-Athanasia-Gambit-Court.mp4) follows the move with targeting, weapon and effects active and the player and HUD hidden. The earlier [stance comparison](footwork-compare.jpg) and [motion study](../../Aerfall-Athanasia-Motion.mp4) predate this revision.

## Audio and image

[Source prompts](../../work/athy/audio.py) and [edit points](../../work/athy/mix.py) document the local Stable Audio 3 Medium sessions using MLX, SAME-L and eight steps. Seven new takes use seeds 91265–91271 for the palace score, reversal, masonry impact, glass, organ, sword fracture and lunge. The bank has 35 stereo clips at 32 kHz including ambience, entrance and exit. The score follows the simulation clock. The mix drops at 15.06–15.28 in the palace and 16.68–17.05 on the scaffold. Dialogue is subtitled.

[The court](../../src/athy/court.js) opens onto a star field under the palace and an eclipse over the execution. [The palace](../../src/athy/palace.js) combines a sculpted rose window, lancets, buttresses and hanging spires with lit glass, depth-faded rays and tumbling shards. [The rupture](../../src/athy/rupture.js) breaks the pavement into bevelled stone cells, propagates branching faults and ejects directional metal sparks and low dust. The blade remains visible through contact. Only the gravity well uses the thermal distortion. [The sword trail](../../src/athy/pageant.js) records 185 ms of grip positions and blade directions in court coordinates. It preserves the blade length between samples. [The ground warning](../../src/athy/inlay.js) uses the same finite ray as the movement and damage checks.

The opaque depth texture is available to the separate effects pass. The existing HDR path uses half-float render targets where supported, two desktop MSAA samples, selective bloom and local impact focus. The last strikes use a short exposure dip and a brief negative image. Touch drops MSAA, reduces instance counts and caps the render area at 1.2 million pixels. Reduced motion suppresses camera roll, intimate cutaways, the negative image and local impact distortion. One point light serves all six moves. It returns to zero between casts.

## Validation

The [revised ending](../../Aerfall-Athanasia-Defeat-Revised.mp4) came from a complete Nightbloom run on Normal in Chrome. It finished with 6,710 HP, averaged 59.96 FPS during combat and reported no WebGL errors. The [comparison](../../Aerfall-Athanasia-Hair-Compare.mp4) uses the same rear tracking camera for both versions, sampled at 120 Hz and shown at 60 FPS.

The original unpaused keyboard run used Nightbloom in Chrome at 1280 × 720 on an Apple M4 Pro with Metal. The driver used the same keyboard handlers as the player. It cleared Normal with 6,710 HP left. It avoided all six palace strikes, broke three chains and pressed attack at 16.653 seconds into the execution. The three gameplay cuts include the transitions around the casts. The separate close-up uses a diagnostic camera and scripted target positions. It hides the player and HUD to keep the footwork visible.

The earlier sword clip predates the restored hands. It starts with the full combo at normal speed. A wrist camera shows the grip at half speed from 5.05 s, followed by the cut at one-third speed from 6.65 s. Both replays use extra simulation samples. The fencing check measured the central 140° of the cut at 98.6–101.2 ms across two headings at 30, 60 and 120 Hz on desktop and emulated touch. The tip crossed the forward axis within 1 ms of the damage marker at 3.68 s by linear interpolation between samples. This measures simulation timing, independent of display latency.

The charge test read the endpoint of the locked red stripe from the floor shader. Across 48 lunges at 30, 60 and 120 Hz on desktop and emulated touch, the distance from this endpoint to the boss at impact was zero. This includes diagonal attacks near the court boundary.

| Sequence | Mean frame rate | 95th percentile frame time | Peak draws | Peak effects draws | Peak triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Between spells | 60.01 | 16.7 ms | 28 | 12 | 775,739 |
| Garden of Spite | 60.00 | 16.8 ms | 35 | 13 | 810,654 |
| Silkwing Rebellion | 60.00 | 16.7 ms | 30 | 14 | 642,350 |
| A Queen's Gambit | 60.00 | 16.7 ms | 28 | 11 | 627,134 |
| The Emperor's Blood | 60.00 | 16.7 ms | 31 | 15 | 711,932 |
| The Inverted Palace | 60.00 | 16.7 ms | 28 | 10 | 824,229 |
| The Execution That Never Was | 60.00 | 16.7 ms | 26 | 9 | 580,401 |

The frame intervals come from requestAnimationFrame during the original recording, before the hand restoration. They include the arena, player skills and post effects. The effects count covers the transparent pass. Solid summoned props count towards total draws. The largest delay between a strike marker and its sound trigger was 16.6 ms across 53 matched events in simulation time. Hardware output latency was not measured. The movie records the Web Audio mix.

In the isolated cast sweep on both desktop and emulated touch, the scene used 16 draws at idle and peaked at 25. The effects pass rose from zero to four. The point light count rose from zero to one. Bloom-off captures retained the palace silhouette, engraved blade and placement marks. The Vite build warns about the size of the game bundle. The offline shortcut relies on the adjacent asset chunks.

All 389 project tests passed. The movement tests cover six abilities across the ten weapons at 30, 60 and 120 Hz. The packaged game passed offline checks for weapon selection, Viridia damage, intro skip, sound, pause, reset and travel between the rifts. The training area also passed the offline checks. The GLB and all 48 cues matched byte for byte in the source, Vite output and offline chunks. All three lethal finales completed their visual tails, cleared all active spell effects and allowed a retry. A separate clash test used left click and the touch attack button in two orientations. The touch viewports are Chrome emulations on the Mac. Physical phones were not tested.

## Reproducing the checks

From the project root run `npm test` and `npm run offline`. Run `node qa/athy/release.mjs` against the packaged files. For the development checks use `npm run dev -- --host 127.0.0.1 --port 5189 --strictPort` and a second shell.

| Command | What it exercises |
| --- | --- |
| `node qa/athy/play.mjs` | Real-time Chrome duel driven by keyboard events, fight log and frame times |
| `node qa/athy/defeat.mjs` | Head and hair split, bounce, body fall, result timing, retry, portrait framing and reduced motion |
| `node qa/athy/curls.mjs` | Check release continuity, root rotation, stretch, twist, tip motion, contact timing and settling at 30, 60 and 120 Hz |
| `sh qa/athy/film.sh` | Full unpaused duel and three cuts with the game's stereo output, requires FFmpeg |
| `node qa/athy/finale.mjs` | Verify offline bytes for the GLB and every cue, then test death at the palace, execution and swan finales, the effect tails and retry |
| `node qa/athy/clash.mjs` | Confirm a new click, landscape tap and portrait tap can turn the blade after breaking the seals |
| `python3 work/athy/audit.py` | Compare source positions, normals, UVs, skin weights, PNG bytes and face indices, then check all 48 stereo clips |
| `node qa/athy/hands.mjs` | Render the palms and backs in wrist-relative cameras |
| `node qa/athy/retry.mjs` | Idle loss, retry, pause, reset during the dip in audio and light cleanup |
| `node qa/athy/budget.mjs` | Idle and isolated casts in two viewport sizes, active lights and draw counts |
| `node qa/athy/feet.mjs` | Compare the menu and combat idle with the bind pose and test the supporting toe during turns |
| `node qa/athy/posture.mjs` then `python3 work/athy/clearance.py` | Check signed flexion, joint axes, foot placement, thigh folds, segment volume and skirt clearance on both meshes |
| `node qa/athy/fencing.mjs` | Check all five digits, handle drift and roll, wrist motion, thrust alignment, sweep speed and follow-through |
| `node qa/athy/charge.mjs` | Compare the ends of both warning stripes with the landings and check their visibility in the camera |
| `node qa/athy/close.mjs` | Record the full-body stance, turns and lunges with a close camera and in-game audio |
| `node qa/athy/rig.mjs` then `python3 work/athy/strain.py` | Registered detail comparison, foot position, wrist motion and deformation in sampled poses |
| `TOUCH=1 DRY=1 node qa/athy/inspect.mjs` | Individual spells with emulated touch and bloom disabled |

The conversion scripts require NumPy, SciPy and scikit-image. The finished asset and sounds are already in `public`. To reuse the existing body rig, run `python3 work/athy/rig.py --reuse-skin public/assets/athanasia.glb`, then `python3 work/athy/hair.py`. Both paths need the finished art under `work/athanasia-texture/result`. Running the rig script without the flag also requires the original Meshy file under Downloads. Generating new audio needs the local MLX installation. Captures, raw takes and test logs go under `work/record/athy`. Videos and intermediate captures are local and ignored by Git.
