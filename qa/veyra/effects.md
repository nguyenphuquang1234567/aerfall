# Veyra · Black mirror

Floor attacks read the damage marks in court coordinates. Sever the Seam measures rotation about a fixed point in the same coordinates. Silver marks a shelter. Carmine marks danger. Timing is in seconds from cast start. The mirrors catch light at the casting hand before each warning. The last 70–90 ms draw the light inward and the leading edge breaks on the damage beat.

| Spell | Form and values | Windup and warning | Impact | Carry and falloff |
| --- | --- | --- | --- | --- |
| Splinter Hex | A fractured iris of black glass, violet facets, white cores | Fragments rise inside the diamond, second lock at 1.00 | 1.14, 2.03 | Petals split for 0.18, then chip away over 0.60 |
| Velvet Brood | A blue-black flock with peacock wakes and silver leading edges | Three flights gather on the glass, dive into separate lanes | 1.39 | Wake forks for 0.28, the last bats scatter by 2.29 |
| Sever the Seam | Fluted brass spindle, glass fins, braided carmine silk and a silver binding | Follow either flight of chevrons until the spindle winds through 120°. The waist compresses at 2.64 | 2.86 | The fins spring free, then pleated ribbons open at the cursed end and fall away by 3.58 |
| Grinning Dark | An eight-sided throat, ink roots, crimson enamel and bone | Fangs push up inside, then turn out beyond the shelter | 1.26, 2.48 | Jaws lock for 0.14, trailing tendrils recede for 0.71 |
| Night Unfurled | Jointed raven pinions, midnight to indigo, opal barbs | Left and right wings lift independently, both fold for the centre refuge | 2.46, 3.96, 5.47 | Crests sweep the unsafe floor for 0.34 and shed feathers for 0.82 |
| Eye of the Eclipse | A black lens with a vermilion pupil, a white bead of sunlight and three fluted glass fronts | Three mirror shadows lock. The lids compress into a single light cut at 5.15 | 5.24 | The corona expands by 5.46. The cut sweeps away by 5.73. The pupil goes dark by 5.98 and the last glint dies at 6.57. |

## Sever the Seam · the mirror spindle

[See the old pattern, a missed turn on Normal and a successful reversal on Hard](../../Veyra-Seam.mp4). The captures isolate the spell at the same starting distance. The successful run used movement keys. The earlier full duel video below predates this revision.

The thread links the right hand to the spindle and Liora. It turns silver on reversal. The cast uses the existing HDR scene, scene depth, pooled cubic ribbons and two new instanced meshes. The optical impulse occurs at the struck end. Reduced motion removes it and slows the chevron shimmer. The time bar is the deadline. The number in the hint is winding progress.

Run `node qa/veyra/effects.mjs --seam --hard desktop touch-raw` for an isolated left turn and an idle player at the rim. Chrome rose from 18 to 23 calls on desktop with bloom and from 15 to 20 on emulated touch without bloom. Both returned to zero effects calls after reset. Run the motion, strain and overlap checks with `--seam` to repeat the 238 casting poses and add `--interrupts` to the motion and overlap commands for 490 interruption samples. No intersections were found among the tested pairs.

## The Mirror Court · new floor and Hard encounter

[Hard highlights](../../Veyra-Hard.mp4) · [Full Hard duel](../../Aerfall-Veyra-Hard.mp4) · [Eclipse before and after](../../Veyra-Supernova-Compare.mp4) · [Impact frame](Supernova.jpg)

The court now has cut ruby and sapphire glass inset between brass lancets. During Eye of the Eclipse, three groups of 32 individually bevelled slabs lift outward in the exposed sectors, catch the solar light and settle. The blocks retain the original floor coordinates of the brass inlay. The dark pupil opens through a torn corona. The three cyan shadows and the damage beat remain unchanged.

Stolen Steps follows nine connected capsules sampled every 170 ms in court coordinates. The collision test and floor material share the same semicircular caps and 1.86 unit radius. Silver barbs rise from the path at the release after a brief compression. Their spacing follows distance travelled, so standing still creates one cluster.

Crown of Lies assembles twelve enamelled spires above three looking glasses. A white glint runs to the true mirror. A tether leads the carrier to the seal. At 6.32 seconds the crown splits into rising mint feathers on success or strikes the floor with crimson glass petals on failure. The court lighting follows the result. The effects reuse the scene depth, HDR buffer, procedural grain and instancing. Reduced motion removes the optical impulse and the impact camera move.

| Isolated Chrome run | Idle calls | Peak calls | Peak FX calls | Peak triangles |
| --- | ---: | ---: | ---: | ---: |
| Two Hard spells, desktop | 18 | 25 | 5 | 257,982 |
| Two Hard spells, emulated touch with bloom off and reduced motion | 15 | 22 | 5 | 253,863 |
| Revised Eclipse, desktop | 18 | 27 | 7 | 266,366 |
| Revised Eclipse, emulated touch with bloom off and reduced motion | 15 | 24 | 7 | 231,915 |

Run `node qa/veyra/effects.mjs --hard desktop touch-raw` for a controlled return and a missed return. Repeat with `--eclipse` to check the solar lens, three fronts and segmented floor. All four runs reset to zero FX calls. The tests use a desktop GPU with touch emulation. The full encounter recording uses movement and action keys with a controller that reads the attack clock. Run `node qa/veyra/record.mjs --hard` for that capture. The failure example in the highlights is a separate isolated cast.

The 128.7 second keyboard run at 1280 × 720 captured all eight spells and a victory at 165,000 damage. The ready screen drew 19 calls and the heaviest frame by call count drew 36, including 16 effect calls. The capture averaged 60.0 frames per second. The gameplay audio was recorded from the live mix. The last segment of the short reel shows the missed return with 8,448 HP remaining.

## Eye of the Eclipse · second pass

[Full cast with sound](../../Veyra-Eclipse.mp4) · [Matched comparison with slow replay](../../Veyra-Eclipse-Compare.mp4) · [Impact frame](Eclipse.jpg)

Both recordings run the game in Chrome with Liora placed in the same mirror shadow. The comparison plays the audio from the revised capture at normal speed, then replays the discharge at one third speed without sound. No changes to the audio assets or hit timing. Liora retained all 18,640 HP behind the mirror.

The eye now cuts the light to the windows before the hit. One ridged convex lens and three swept glass surfaces replace the fire plumes and crossing bolts. Only the exposed floor flashes, and the shader uses the original shelter distances. Reduced motion suppresses the white flash inside the lens, softens and slows the change in the court lighting, and skips the lens impulse. The new surfaces share the existing depth buffer, grain texture and HDR composite.

Run `node qa/veyra/effects.mjs --eclipse touch-raw desktop` to check eight points during an unpaused cast. The check requires one lens and three fronts after the damage beat and verifies cleanup. Both runs completed with zero effects on reset and no browser errors. The touch viewport is emulated.

| Isolated cast | Idle calls | Peak calls | Peak FX calls | Peak triangles |
| --- | ---: | ---: | ---: | ---: |
| Desktop with bloom | 18 | 26 | 6 | 278,456 |
| Emulated touch near arena rim, reduced motion, bloom off | 15 | 23 | 6 | 230,357 |

[Full encounter with automated controls](../../Aerfall-Veyra-Eclipse.mp4) reached victory in three phases. The cast starts around 1 min 12 s. At the hit, Liora is visible in the front shadow, and she can resume attacking as the lens contracts. Peak counts during the eclipse with player attacks were 34 draw calls, 14 for effects, and 322,613 triangles. The entire run peaked at 35 calls and 15 effects calls. The cast-only comparison uses the same camera heading and starting position on both sides. Timing between captures may differ by a frame.

## Rendering

The existing scene pass supplies MSAA depth and linear HDR colour to a separate effects target. The facets now pick up the colour of the court through displaced screen coordinates. The shot uses a local exposure dip and a short, refractive impulse at contact. Bloom stays at the existing 1.05 threshold and 0.34 composite gain. No fullscreen spell overlay or extra point light is required.

The feather ridges, sutures and fracture edges are lofted along cubic curves in one instanced batch. A shared packed texture stores noise, fibres and flow in 320 × 320 texels on desktop and 192 × 192 on touch. The touch path uses fewer curve sections, smaller flocks and a shorter debris budget. Reduced motion removes the lens impulse and camera dive, disables the glass offset and softens the impact flash. The shelter boundaries use the same court-space coordinates for floor paint, smoke clearance and damage. Veyra's existing motion clips, spell beats and sounds are unchanged.

## First pass across all six attacks

[Matched cast times](Before-After.jpg) · [Live comparison](../../Veyra-VFX.mp4) · [Full encounter](../../Aerfall-Veyra.mp4)

Run `node qa/veyra/effects.mjs touch-raw desktop` with the dev server on port 5177. Each test starts the actual attacks, samples four frames per cast in a running browser and checks that every batch clears on reset. The touch test starts the ultimates near the rim and orbits the camera with reduced motion and bloom disabled. The game's own development harness exposes the same attack clocks and renderer counters as normal play. The two recordings use keyboard input automation. The comparison synchronises on each cast start and uses the new recording's audio. Positions may differ between recordings.

## First pass measured in Chrome

| Capture | Idle draw calls | Peak draw calls | Peak effects calls | Peak triangles |
| --- | ---: | ---: | ---: | ---: |
| Desktop, six isolated casts, bloom on | 18 | 25 | 5 | 373,668 |
| Emulated touch, six isolated casts, reduced motion, bloom off | 15 | 22 | 5 | 286,181 |
| Desktop, full encounter with player attacks | 19 | 35 | 15 | 555,953 |

Both isolated runs returned to zero effects calls on reset. The 97.7 s desktop run reached victory across all three phases. The offline build loaded all six weapon kits on desktop and emulated touch without browser errors. Physical phone performance remains untested.
