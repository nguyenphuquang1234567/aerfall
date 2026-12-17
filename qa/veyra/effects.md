# Veyra · Black mirror

Floor attacks read the damage marks in court coordinates. Silver marks shelter during the Eclipse and a crossing point during Sever. Carmine marks danger. Timing is in seconds from cast start. The mirrors catch light at the casting hand before each warning. The last 70–90 ms draw the light inward and the leading edge breaks on the damage beat.

| Spell | Form and values | Windup and warning | Impact | Carry and falloff |
| --- | --- | --- | --- | --- |
| Splinter Hex | A fractured iris of black glass, violet facets, white cores | Fragments rise inside the diamond, second lock at 1.00 | 1.14, 2.03 | Petals split for 0.18, then chip away over 0.60 |
| Velvet Brood | A blue-black flock with peacock wakes and silver leading edges | Three flights gather on the glass, dive into separate lanes | 1.39 | Wake forks for 0.28, the last bats scatter by 2.29 |
| Sever the Seam | Red satin stitches and violet ink. Black feather shadows fan out beneath the crescent, with a gold clasp at the aim point. | The hand tightens the threads. Light dips 118 ms before contact. | 1.16, 2.07 | The ink opens over 152 ms and recedes from the tips. A sidestep leaves a silver line to cross. |
| Grinning Dark | An eight-sided throat, ink roots, crimson enamel and bone | Fangs push up inside, then turn out beyond the shelter | 1.26, 2.48 | Jaws lock for 0.14, trailing tendrils recede for 0.71 |
| Night Unfurled | Jointed raven pinions, midnight to indigo, opal barbs | Left and right wings lift independently, both fold for the centre refuge | 2.46, 3.96, 5.47 | Crests sweep the unsafe floor for 0.34 and shed feathers for 0.82 |
| Eye of the Eclipse | A black lens with a vermilion pupil, a white bead of sunlight and three fluted glass fronts | Three mirror shadows lock. The lids compress into a single light cut at 5.15 | 5.24 | The corona expands by 5.46. The cut sweeps away by 5.73. The pupil goes dark by 5.98 and the last glint dies at 6.57. |

## Vespers of Ruin

[Watch the 51% Hard gate with live game audio](../../Veyra-Vespers-of-Ruin.mp4). The recording starts at the gate and uses scripted movement at normal run speed. A dash moves Liora but does not cancel a hit inside a mark. No parry, healing or guard change is attached to this spell.

[Compare the old and new attacks at half speed](../../Veyra-Vespers-Compare.mp4). The comparison starts 2.55 seconds into the cast. The previous take is on the left. The new take is on the right.

[Compare the old and new attacks at half speed](../../Veyra-Vespers-Compare.mp4). The comparison starts 2.55 seconds into the cast. The previous take is on the left. The new take is on the right.

| Cast time | Action and cue | Damage on Hard |
| --- | --- | ---: |
| 0–1.26 s | Twelve chapels rise. The first toll lights six opposing windows. | 0 |
| 3.18 s | Six roses shatter. Three paths of garnet and amethyst glass rise from the floor. Stay in the gaps. | 1,716 |
| 4.96, 6.70, 8.44 s | The newest octagon locks 0.94 s before each drop. Avoid all marked octagons. Each fluted spire buries eight prongs in its mark. Overlaps hit once per beat. | 1,937 each |
| 9.84–10.52 s | The other six windows break. The vault buckles, the gables tip inwards and the rose frames strike the outer court at 10.52 s. Move within 6.4 m of centre. | 3,159 |
| 10.52–11.98 s | Eight masked mourners rise through the stone and fold into the bell. Head out of the new red mark. | 0 |
| 12.05 s | The bell falls and splits along twelve bronze seams. Move beyond 7.1 m before it lands. | 5,876 |
| 12.05–14.16 s | The Saint of Silence emerges. The hood rises for 0.41 s. The wings unfold in three ranks by 0.61 s. The eyes close and the feathers turn to ash by 1.53 s after impact. | 0 |

The casting hand, court origin and locked marks anchor the ritual. Glass lanes use the attack yaw. The octagons and spires use the same centres, angles and widths. Stone goes from plum shadow to cut garnet and a narrow bronze highlight. The choir and the final apparition share an ivory mask, a black veil and carmine tears. Their faces turn toward the camera. The strike geometry stays fixed when the player orbits.

The revision uses the existing opaque depth pass, HDR colour target, selective bloom and impact distortion. Contact fades use scene depth. A sightline to Liora attenuates foreground pieces. Near-side walls cut away for the camera. Cloth follows the delayed path of each mask. Touch reduces mesh density on glass, stone, feathers, masks and ash. Reduced motion suppresses the camera dive, limits bell sway and dims impact flashes.

Run `node qa/veyra/record.mjs --vespers` for the gate capture and `node qa/veyra/effects.mjs --hard desktop touch-raw desktop-raw touch` for motion with and without bloom. The latter checks mark alignment, apparition timing, damage and reset. Outputs stay under `work/record/veyra/`.

| Chrome run with Stolen Steps and Vespers | Idle calls | Peak calls | Peak effects calls | Peak triangles | Effects after reset |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop · bloom on | 18 | 31 | 10 | 469,750 | 0 |
| Desktop · bloom off | 15 | 28 | 10 | 469,747 | 0 |
| Emulated touch with reduced motion · bloom on | 18 | 31 | 10 | 363,778 | 0 |
| Emulated touch with reduced motion · bloom off | 15 | 28 | 10 | 363,775 | 0 |

The 1280 × 720 capture recorded 938 frames in 15.62 seconds with stereo game audio. The scripted Nightbloom run kept all 18,640 HP. Separate runs with movement, camera rotation and attacks covered all six active styles. Each reached all six beats and resumed the duel. Touch figures come from Chrome emulation.

## Funeral for Two · Hard, 34% HP

[Escape both hits](../../Veyra-Funeral-for-Two.mp4) · [Take both hits from a second angle](../../Veyra-Funeral-Hits.mp4). Both clips start at the final health gate, with movement driven by test inputs. They include the in-game audio mix.

The giant and the second shadow borrow Veyra’s and Liora’s live skeletons and use separate skin materials. Eleven curved mirror facets frame the hat and shoulders. The hand flames stay at the palm joints. Each flower ignites independently on the court. An ink-black core, carmine edge and broken silver highlight distinguish the flames against the darkened court.

| Cast time | Visual beat | Damage |
| --- | --- | --- |
| 0–1.94 s | The glass opens and the second shadow rises. Two lilies track Liora and her shadow while three more bloom on the flanks. | None |
| 1.94–3.04 s | All five flowers lock to court coordinates on the glass chime. The flames draw down before the first strike. | 4,056 inside any of the five flowers at 3.04 s |
| 3.04–5.04 s | Five columns erupt on the beat. The outer jets follow at different speeds as the red engravings burn away. The three outer pyres fade after 1.72–1.81 s. The central pair burns for 1.98 s. | 598 per half-second inside a red mark, three ticks |
| 5.04–7.48 s | The original pair turns silver. The giant lifts her hands. The sky darkens and the flames contract. | 7,956 outside both flowers at 7.48 s |
| 7.48–10.58 s | The rear fire rises highest. Staggered plumes last 2.35–2.84 s each. Fire fades along the sightline to Liora. Ash drifts up and the glass dissolves. | 806 per half-second outside the ash, five ticks |

[Compare both waves at half speed](../../Veyra-Flames-Compare.mp4). The first view shows the five eruptions from the front. The second follows the advancing fire from the side. Each comparison pairs the previous cast on the left with the current one on the right.

The first wave uses irregularly spaced jets with fixed horizontal positions, 14 per mark on desktop and 10 on touch. Both waves use the cast clock to carry changes in width, bend and surface erosion upward together. The tips separate as the bases burn away. Each floor jet keeps both horizontal scales at or below 47% of its height. The second wave adds gusts that move across several jets at a time.

Both hits sample player position just once. The shader uses the same six-lobed cosine as the combat test, including the orientation of the petals. Clipping the full flame height preserves both refuges. The existing HDR, depth and impact passes serve both hits. Touch uses a smaller mesh and 76 floor flames instead of 119. Reduced motion slows the flow, reduces lateral movement and disables the close camera sweep, final recoil and heat refraction.

Run `node qa/veyra/effects.mjs --dirge desktop touch-raw desktop-raw touch` with the development server on port 5177. The check samples 20 frames per run, checks all five eruptions and both shelters against the marks, checks the cast clock, horizontal positions and flame proportions every frame and interrupts a fresh cast to check for stale effects. Chrome measurements include the arena and characters.

| Chrome target | Bloom | Idle calls | Peak calls | Peak effects | Peak triangles | Effects after reset |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Desktop | On | 18 | 26 | 6 | 338,340 | 0 |
| Desktop | Off | 15 | 23 | 6 | 338,337 | 0 |
| Emulated touch, reduced motion | On | 18 | 26 | 6 | 296,062 | 0 |
| Emulated touch, reduced motion | Off | 15 | 23 | 6 | 296,059 | 0 |

The Hard pose check sampled 1,837 frames plus 735 transition frames. The largest wrist change in the uninterrupted Funeral cast was 6.24° per 60 Hz frame. The overlap check reported no intersections among the tested garment and body groups.

## Sever the Seam · ink and shadow

[Watch both cuts from two angles and reflect on Hard](../../Veyra-Seam-Ink.mp4). The 60 fps clip shows three unpaused casts triggered in Chrome with game audio. The normal camera starts at 0.00, the elevated view at 3.20 and the keyboard sidestep and return at 6.40. A stationary player on Normal ends with 14,660 life. The Hard return preserves all 18,640 life and drops guard from 10,300 to 6,900.

Both warnings follow the actual damage marks. The first stroke sweeps along the opening line. The second draws inward from its ends. Underneath, paired curves spread into dark quills as the blade passes. Fine gold threads run through them. The tips dissolve first. The silver crossing takes precedence at the overlap, and a successful counter localizes the second imprint to Veyra.

The court stays intact throughout. Sever uses the two existing transparent warning layers and the shared ink texture. Both layers depth-test against the court without writing depth. The crescents still sample the HDR colour and depth passes. The post effects and lighting pipeline are unchanged. Touch uses fewer curve sections and chips. Reduced motion slows the ink currents and softens the contact flash.

Run `node qa/veyra/effects.mjs --seam --hard desktop touch-raw desktop-raw touch` on port 5177. Eight samples per cast cover both snaps. Tests check mark directions, widths, timing, the guide, the original court geometry and reset during overlap. Captures and measurements are in `work/record/veyra/inkveil/qa/`.

| Chrome target | Bloom | Idle calls | Peak calls | Peak effects | Peak triangles | Effects after reset |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Desktop | On | 18 | 25 | 4 | 219,412 | 0 |
| Desktop | Off | 15 | 22 | 4 | 219,409 | 0 |
| Emulated touch with reduced motion | On | 18 | 25 | 4 | 215,704 | 0 |
| Emulated touch with reduced motion | Off | 15 | 22 | 4 | 215,701 | 0 |

## Previous three-spell recording

[Watch the live casts with game audio](../../Veyra-Dark-Magic.mp4). The reel triggers each spell directly and runs it at game speed in Chrome. It includes a stationary player and keyboard movement.

| Video time | Decision | Visual sequence |
| --- | --- | --- |
| 0.00 | Hold still on Normal | Sever alternates the angle of its opening lane with cast parity. Without movement the echo is perpendicular. |
| 3.20 | Reflect on Hard | Both strikes are wider on Hard. A clean sidestep arms the silver line. Crossing it before the return redirects the cut to Veyra. A perfect dodge in place avoids damage but does not arm the line. |
| 6.40 | Miss the flame | Crown compresses into a dark stone. Ruby blades rise behind it and eight pleats of shadow fire peel out over the tiles. |
| 14.58 | Deliver the flame | Two jointed, silver-edged membranes open behind the broken jewel. Light runs inward along the floor, then rises and breaks into splinters. |
| 22.77 | Reach the mirror shadow | At 5.24 s within the cast, the eyelids split along an amber fault. The black and violet lips spread to the sides. The vertical pupil appears through the centre before the horizontal light fades by 5.76 s. |

### Combat and rendering checks

The opening half-width is 1.85 units on Normal and 2.12 on Hard. The return half-width is 2.32 or 2.78. The initial position, escape point and both cuts use the same court coordinates as the red floor marks. The return locks once, so changing direction escapes it. Only crossing the silver line after clearing the first hit can reverse it. Reflection removes 3,400 guard at the second snap.

The hand and mirror sockets drive the cast. Cues follow the existing hit clock. The crown and horizon use the existing half-float colour and depth passes, procedural grain, scene refraction and local impact pass. The floor uses its own inlay and no extra screen layer. The camera and optical impulse respect reduced motion. Touch uses shorter mesh grids and fewer fragments. No new point lights or textures are needed.

Run `node qa/veyra/effects.mjs --trio desktop touch-raw desktop-raw touch` with the local game on port 5177. Each pass records eight frames per spell and checks active batches, both hits, reset and the render budget. Desktop returns the crown and emulated touch misses the flame. The mobile result measures a browser viewport and reduced motion on the host, without testing a physical phone.

| Chrome run | Bloom | Idle calls | Peak calls | Peak effects | Peak triangles | Effects after reset |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Desktop | On | 18 | 28 | 8 | 273,404 | 0 |
| Desktop | Off | 15 | 25 | 8 | 273,401 | 0 |
| Emulated touch · reduced | On | 18 | 28 | 8 | 256,570 | 0 |
| Emulated touch · reduced | Off | 15 | 25 | 8 | 256,567 | 0 |

## The Mirror Court · earlier floor and Hard encounter captures

[Hard highlights](../../Veyra-Hard.mp4) · [Full Hard duel](../../Aerfall-Veyra-Hard.mp4) · [Eclipse before and after](../../Veyra-Supernova-Compare.mp4) · [Impact frame](Supernova.jpg)

The court now has cut ruby and sapphire glass inset between brass lancets. During Eye of the Eclipse, three groups of 32 individually bevelled slabs lift outward in the exposed sectors, catch the solar light and settle. The blocks retain the original floor coordinates of the brass inlay. The dark pupil opens through a torn corona. The three cyan shadows and the damage beat remain unchanged.

Stolen Steps follows nine connected capsules sampled every 170 ms in court coordinates. The collision test and floor material share the same semicircular caps and 1.86 unit radius. Silver barbs rise from the path at the release after a brief compression. Their spacing follows distance travelled, so standing still creates one cluster.

The following benchmarks were captured before Vespers of Ruin replaced Crown of Lies. [Archived Hollow Hart capture](../../Veyra-Hollow-Hart.mp4).

| Isolated Chrome run | Idle calls | Peak calls | Peak FX calls | Peak triangles |
| --- | ---: | ---: | ---: | ---: |
| Two Hard spells, desktop | 18 | 26 | 6 | 266,586 |
| Two Hard spells, desktop with bloom off | 15 | 23 | 6 | 266,583 |
| Two Hard spells, emulated touch with reduced motion | 18 | 27 | 7 | 249,684 |
| Two Hard spells, emulated touch with bloom off and reduced motion | 15 | 24 | 7 | 249,681 |
| Revised Eclipse, desktop | 18 | 27 | 7 | 266,366 |
| Revised Eclipse, emulated touch with bloom off and reduced motion | 15 | 24 | 7 | 231,915 |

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
