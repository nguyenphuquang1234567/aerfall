# Veyra · Black mirror

Floor attacks read the damage marks in court coordinates. Silver marks shelter during the Eclipse and a crossing point during Sever. Carmine marks danger. Timing is in seconds from cast start. The mirrors catch light at the casting hand before each warning. The last 70–90 ms draw the light inward and the leading edge breaks on the damage beat.

| Spell | Form and values | Windup and warning | Impact | Carry and falloff |
| --- | --- | --- | --- | --- |
| Splinter Hex | A fractured iris of black glass, violet facets, white cores | Fragments rise inside the diamond, second lock at 1.00 | 1.14, 2.03 | Petals split for 0.18, then chip away over 0.60 |
| Velvet Brood | A blue-black flock with peacock wakes and silver leading edges | Three flights gather on the glass, dive into separate lanes | 1.39 | Wake forks for 0.28, the last bats scatter by 2.29 |
| Sever the Seam | Red satin stitches and violet ink. Black feather shadows fan out beneath the crescent, with a gold clasp at the aim point. | The hand tightens the threads. Light dips 118 ms before contact. | 1.16, 2.07 | The ink opens over 152 ms and recedes from the tips. A sidestep leaves a silver line to cross. |
| Grinning Dark | An eight-sided throat, ink roots, crimson enamel and bone | Fangs push up inside, then turn out beyond the shelter | 1.26, 2.48 | Jaws lock for 0.14, trailing tendrils recede for 0.71 |
| Vesper Tempest | Violet lightning, ice swords, storm funnel, burning basalt and eight engraved seals | The right hand draws lightning and the left opens the ice gates. The raised index calls down the meteor. | 2.44, 3.29, 5.26, 5.57, 5.99, 8.57–9.45, 12.80, 16.06 | The seals discharge and the court returns at 17.4. |
| Eye of the Eclipse | A black lens with a vermilion pupil, a white bead of sunlight and three fluted glass fronts | Three mirror shadows lock. The lids compress into a single light cut at 5.15 | 5.24 | The corona expands by 5.46. The cut sweeps away by 5.73. The pupil goes dark by 5.98 and the last glint dies at 6.57. |

## Vesper Tempest

[Practice](../../Aerfall-Veyra-Vesper-Tempest.html) · [Keyboard run](../../Aerfall-Veyra-Vesper-Tempest.mp4) · [Standing still on Hard](../../Aerfall-Veyra-Vesper-Tempest-Hits.mp4) · [1080p camera pass](../../Aerfall-Veyra-Vesper-Tempest-Clean.mp4) · [Before and after](../../Aerfall-Veyra-Vesper-Tempest-Compare.mp4)

The first gate keeps the replay key `vesperal` on Normal and Hard. The cast starts on Veyra’s face and lifted sleeve. Its clock runs for 17.4 s. Every damage check occurs with the controls live. Times below count from the start of the cast.

| Move | Warning | Contact | Normal | Hard | Response |
| --- | ---: | ---: | ---: | ---: | --- |
| Forked lightning | 1.52 | 2.44 | 1,320 | 1,716 | Step into a gap between the five red circles. |
| Return strike | 2.48 | 3.29 | 1,560 | 2,028 | Dodge the five newly marked spots. |
| Ice swords, back | 4.49 | 5.26 | 1,560 | 2,028 | Find the gap between the red patches. |
| Ice swords, middle | 4.81 | 5.57 | 2,140 | 2,782 | Stay in the gap as the next row lands. |
| Ice swords, front | 5.14 | 5.99 | 2,530 | 3,289 | Avoid the last row. |
| Cyclone | 7.97 | 8.57–9.45 | 2,290 | 2,977 | Step out of the curved warning. Only contact with the moving base deals damage, once per cast. |
| Meteor | 11.39 | 12.80 | 3,450 | 4,485 | Leave the position recorded when the cyclone dissipates. |
| Eight seals | 14.98 | 16.06 | 3,050 | 3,965 | Return to the cooled crater before the final flash. |

Each lightning volley locks five distinct locations at the warning. The central bolt targets the player. Near the wall the outer arm of the second volley folds back across the arena. All five circles deal the listed damage once per volley.

The ice gates draw light inward. Only the three marked ranks release swords. On the left dodge route with the target at (−2.54, 6), the vortex travels 19.6 m from the warning to the break. The upper funnel trails its foot by 0.32 s. The ground vortex and its shadow follow the damage center. Dust trails behind it while loose stones spiral in and lift off the floor. The basalt, fire, soot and embers follow the line from the sky portal to the locked crater. On impact the smoke stays connected to the crater and thins over the player using the opaque depth buffer.

The eight seals release their light at 14.72 s. Three folds of violet light travel at different heights over a wet reflection. The sky dims as the rim holds for 85 ms. At 16.06 s the seals burst into eight violet plumes around a gold core and lightning forks back into the sky. The wide shot holds until 16.61 s. The blue boundary remains tied to the actual refuge. Touch uses two folds, fewer cloud samples and a smaller noise texture. Reduced motion keeps the wide camera and softens flashes. The effect uses the existing depth, HDR, bloom and impact passes.

The [camera pass](tempest.mjs) hides the player and the warnings, adds extra angles and uses audio from the keyboard run. The [existing mix](../../work/sound/veyra/tempest/mix.py) plays one music cue and 25 timed effects on a clean dodge. Contact with the vortex adds a grinding sound.

**Checks**

The unpaused 1280 × 720 Hard run kept all 18,640 HP over 1,045 animation frames. Draw calls rose from 19 idle to 27 peak, including up to 10 effect calls, with a peak of 309,762 triangles. The 1,044-frame camera pass verified that all ten lightning endpoints met their damage marks and that the vortex base matched the moving hit area to within 0.000001 m over 88 frames. It also checked 824 blade transforms and 123 meteor frames. The main jet started at the rock center and its maximum alignment error at the impact height was below 0.000002 m. The reduced-motion touch simulation with bloom disabled sampled 70 frames, peaking at 23 calls including 10 effect calls. Offline desktop Normal and emulated touch Hard both completed the cast and reset without browser errors.

The earlier character check measured a maximum wrist change of 5.14° per frame at 60 Hz and 56.99 mm maximum edge extension. Blender found no garment and body crossings in the tested pairs over 1,043 poses. That check covers the full cast on the tested rig and excludes arbitrary mid-combat interruptions.

Run `npm test`, `npm run offline`, then `node qa/veyra/tempest-offline.mjs` for both difficulties without network access. Run the following with Vite on port 5196. The MP4 files are local review exports and follow the repository’s video ignore rule.

```sh
export VEYRA_URL='http://127.0.0.1:5196/?mode=veyra'
OUT=work/record/tempest-v4/actual WIDTH=1280 LIVE=1 HARD=1 node qa/veyra/tempest.mjs
OUT=work/record/tempest-v4/standing WIDTH=1280 LIVE=1 HARD=1 STAND=1 node qa/veyra/tempest.mjs
OUT=work/record/tempest-v4/feature WIDTH=1920 RAW=film ALL=1 HARD=1 node qa/veyra/tempest.mjs
OUT=work/record/tempest-v4/reduced WIDTH=848 MOBILE=1 STILL=1 NB=1 HARD=1 node qa/veyra/tempest.mjs
python3 qa/veyra/tempest-video.py
python3 qa/veyra/tempest-video.py --stand
python3 qa/veyra/tempest-video.py --film
node qa/veyra/motion.mjs --tempest
python3 qa/veyra/strain.py --tempest
blender -b --factory-startup --python-exit-code 1 --python qa/veyra/overlap.py -- --tempest
```

## Witchfire Volley

[Hard practice](../../Aerfall-Veyra-Witchfire-Volley.html) · [Live gameplay](../../Aerfall-Veyra-Witchfire-Volley.mp4) · [1080p tracking shot](../../Aerfall-Veyra-Witchfire-Volley-Clean.mp4)

Veyra opens both hands, draws six flames into each palm seal and thrusts forward. The twelve missiles follow curved paths from the animated hands. The first cast holds the player's action until 1.97 s. Subsequent casts leave the player in control throughout. The tracking video hides the player and unspent warnings to follow the flames. Gameplay returns to the player's camera before any damage.

| Launch | Ground impact | Hard damage per trio |
| --- | --- | ---: |
| 1.470 s | 2.56 s | 2,496 |
| 1.593 s | 2.82 s | 1,248 |
| 1.738 s | 3.09 s | 1,248 |
| 1.924 s | 3.39 s | 2,704 |

The gameplay check and the floor shader use the same centre and radius for every impact. Each trio shares one damage check. Red warns of a pending hit. After the flash, violet fire and smoke deal no further damage. The first three trios cover staggered rows. At the outer wall, the far row folds inward to keep the side gaps open. The final trio locks onto the player when it launches. All twelve weapons cleared 216 walking routes in total, covering both directions at three starting distances and three frame rates.

The flames use the court’s existing noise texture, opaque depth pass, HDR bloom and impact distortion. The explosion opens with a white-violet flash and curved jets. Lavender flames break into charcoal smoke and embers. All layers fade by 4.24 s. Reduced motion keeps the wide camera, attenuates flashes and skips the optical pulse. Touch reduces debris and smoke counts.

Run `node qa/veyra/effects.mjs --witchfire desktop touch desktop-raw touch-raw` with Vite at port 5177 or `VEYRA_URL` set to the Veyra route. Chrome on desktop and emulated touch peaked at 7 effects draws each. Total calls rose from 18 to 26 with bloom and 15 to 23 without. All four runs returned to zero effects draws on reset. Run `node qa/veyra/offline.mjs --witchfire` after `npm run offline` to test the practice link and damage from standing still.

## Midnight Orrery

[Final impact comparison](Midnight-Orrery-Compare.jpg) · [Last two strikes at half speed](../../Aerfall-Veyra-Midnight-Orrery-Compare.mp4) · [Practice at 51% HP on Hard](../../Aerfall-Veyra-Midnight-Orrery.html) · [Real-time gameplay](../../Aerfall-Veyra-Midnight-Orrery.mp4) · [1080p without the HUD](../../Aerfall-Veyra-Midnight-Orrery-Clean.mp4) · [Three angles without effects](../../Veyra-Midnight-Orrery-Motion.mp4) · [24 frames](Midnight-Orrery.jpg) · [Measurements](orrery.json)

Stand in the silver intersection on each of the first five ticks. Your position on the first tick sets the direction of travel. A 32 cm dead zone on either side of the centre line ignores small stick movements and keeps the cast's default direction. The clock runs forward through three positions, then rewinds two steps. The return overlaps narrow from 3.56 m to 2.90 m across their short axis. At the sixth tick, leave both red discs. Run across the short way out. A dash can cover ground, but its invulnerability cannot absorb a missed beat.

| Time from cast start | Action | Damage on Hard |
| --- | --- | ---: |
| 0–2.27 s | A finger snap at 0.91 s splits the ivory sky and tilts the fractured stone into view. | 0 |
| 2.27–4.72 s | Veyra leaps, sweeps opposite diagonals and opens four crystal slits. Engraved brass wheels meet the tips. | 0 |
| 4.72–8.48 s | Twin moons frame the black sun. Veyra pushes off a gear, catches the sun between her fingers and crushes it at 8.03 s. Backlight reveals the fluted columns and the tiers of rock beneath the court. | 0 |
| 8.48–10.06 s | Controls resume with 1.58 s to choose a side in the first silver lens. Two cuts open on either side of the shelter. | 1,898 at 10.06 s |
| 11.23, 12.32 s | Follow the overlap twice. A mechanical clack leads each pair of strikes. | 2,054 and 2,249 |
| 13.36, 14.36 s | The clock reverses. Retrace the two moves through narrower overlaps. | 2,366 and 2,574 |
| 15.52 s | Both shadows burn at once. A fan of six tears frames Veyra. The two punctures meet under a single eclipse. | 6,045 once |
| 15.52–18.12 s | Two gold hour scales spiral into the sinking eclipse. The floor closes, the wheels fall away and Veyra lands. Moving or attacking skips the closing portrait. | 0 |

The black sun follows the midpoint of the two animated fingertips with a 4 mm lift. On the pullback, raised rock strata, fluted piers and orbiting brass scales frame the court. The sky tears refract the scene at their chipped edges. Their tips settle 71 ms before each hit, hold through contact and recede into the cut over the next 240 ms. The spent warning disappears by 76 ms.

Each strike shares the same centre and axes across the damage marks, pavement shader and effects. The pavement opens onto a moving cloud layer 56 cm below the surface. Bevelled basalt tips up from the lips. Curved sheets of light shear off the inner faces, with a second opening on the opposite side for the first five beats. Both cuts preserve the silver shelter and recede as the next warning appears. On the sixth beat a single cut opens over 149 ms. The sky eclipse collapses in 267 ms, reappears over the cut, then sinks through it by 690 ms. The stone closes by 890 ms. The camera pulls straight back without changing the player's yaw and holds until 16.16 s before the optional portrait.

The court uses the opaque depth texture, a separate effects depth buffer, half-float HDR where supported, bloom above 1.05 and the existing local impact distortion. The eclipse, lifted stone and light reconstruct the opaque surface position to preserve the player's silhouette even at the impact centre. Veyra uses 2× MSAA for both desktop passes. Touch skips MSAA and reduces stone, glass, orbit and spark density. Reduced motion keeps a wide view, limits debris travel, dims flashes and skips camera pulls, close-ups and optical pulses. It retains the opening hold and every warning. The draw limits are 45 additional calls on desktop and 20 on touch.

| Earlier Chrome run with Stolen Steps and Midnight Orrery | Idle calls | Peak calls | Peak effects calls | Peak triangles | Effects after reset |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1280 × 720 · bloom on | 18 | 34 | 19 | 263,216 | 0 |
| 1280 × 720 · bloom off | 15 | 31 | 19 | 263,213 | 0 |
| 844 × 390 emulated touch · reduced motion · bloom on | 18 | 34 | 19 | 255,332 | 0 |
| 844 × 390 emulated touch · reduced motion · bloom off | 15 | 31 | 19 | 255,329 | 0 |

Each run checked 12 contacts, six floor openings, the reflected eclipse and 34 fingertip samples. The desktop run also reset the encounter while the first cut was open. Automated Nightbloom movement in the unpaused recording kept 18,640 HP over 1,088 cast frames. Standing still at the touch test's starting position left 5,926 HP. The movement test runs both directions on 12 kits, three starting positions and three frame rates, with 150 ms reaction time after each cue. These are 216 simulated routes. Touch numbers come from Chrome emulation.

With Vite on port 5177 or `VEYRA_URL` set to the Veyra route, run `node qa/veyra/effects.mjs --hard desktop touch-raw desktop-raw touch`. Run `sh qa/veyra/video.sh --orrery` for a real-time recording with audio. Then run `node qa/veyra/orrery-clean.mjs` to render the same inputs at a fixed 60 Hz with the recorded audio, and `node qa/veyra/turntable.mjs --orrery` to isolate the animation. After `npm run offline`, run `node qa/veyra/offline.mjs --orrery` to test the local practice link.

## Dark Flame · Hard, 34% HP

[Before and after](../../Aerfall-Veyra-Dark-Flame-Compare.mp4) · [Start at the third gate](../../Aerfall-Veyra-Dark-Flame.html) · [Gameplay with warnings](../../Aerfall-Veyra-Dark-Flame.mp4) · [Hide the HUD](../../Aerfall-Veyra-Dark-Flame-Clean.mp4) · [24 frames](Dark-Flame.jpg) · [Measurements](dark-flame.json)

The two captures run the live encounter with automated Nightbloom movement and in-game stereo audio. The player enters this attack with 18,640 HP and keeps it all. In a regular duel, beat the first two gates to reach this cast. The Normal encounter still ends with Eye of the Eclipse.

| Time in seconds | Action | Counterplay |
| --- | --- | --- |
| 0–7.63 | Veyra lifts off over the roofs, raises both arms under the eight-point seal and fires from her palms. The portrait gives way to an overhead view. | Movement resumes at the first lock. The opening strikes only hit the skyline. |
| 8.47, 9.65, 10.77, 11.83, 12.83, 13.77 | Each volley targets your position, your direction of travel and alternating flanks. From volley three, the previous centre can flare again. | Change direction once the red marks appear. Overlapping circles count as one hit per volley. |
| 13.91–15.21 | A silver strip joins the last two primary impacts. Fire covers the court outside it. | Enter the strip before 15.21 and stay until the flash. |
| 15.48–16.33 | The same strip widens and turns red. Three lances converge along it. | Run across its short edge before 16.33. Dash immunity cannot block the strike. |
| 16.33–18.46 | Smoke and stone fall back over the court. Veyra descends as the seal breaks up. | Reposition before the next cast. |

[See the same cast from the front and back](../../Aerfall-Veyra-Dark-Flame-Motion.mp4) at 60 fps with spell effects and the player hidden. The tips of the hair catch the breeze first, followed by the heavier folds of the coat. The cuffs follow the wrists without turning with the palms. The motion subsides as Veyra lands.

From 0.38 to 6.68 s both palms face upward. The fire follows a point between the wrist and middle knuckle, 53 mm off the palm along its normal. At release this closes to 25 mm. The four captures checked both hands 2,376 times during charging. The maximum distance from the reference point on the palm was 54.76 mm.

Three strips per hand separate into curling sheets. The falling lances have a sharp incandescent point and an indigo wake eroded by the shared noise atlas. They accelerate into the existing hit markers. Short tongues of fire rebound from the impact point. One in three fire lobes now emits smoke, which clears in 0.61 s on the court and 0.87 s on the towers. The peak number of active fire and smoke billboards fell from 184 to 54 on desktop. The lower fire field leaves the rim of the silver shelter visible. The effect reuses the scene depth, bloom and impact pass. It adds one instanced draw for the rebound and no lights.

Run `node qa/veyra/effects.mjs --dirge desktop touch-raw desktop-raw touch` with Vite on port 5177, or set `VEYRA_URL` to the local Veyra URL. The four runs check all eight damage beats, each locked target and its lance endpoint, the shelter mask and interruption cleanup. Touch uses Chrome emulation. Peak draw calls rose from 18 to 29 with bloom and from 15 to 26 without it. All four runs returned to their idle counts and zero active spell draws after reset.

The two gameplay captures both averaged 60 FPS. All 28 sound triggers in each run fired within 16.4 ms of their scheduled cast time. This measures the game clock, excluding speaker latency. `npm test` also checks 216 walking routes across twelve kits, three distances, both directions and update rates of 20, 60 and 144 Hz.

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

Witchfire Volley replaced Stolen Steps in the Hard rotation. Older captures show its silver barbs and recorded trail.

The following historical benchmarks cover the earlier Crown of Lies encounter. [Archived Hollow Hart capture](../../Veyra-Hollow-Hart.mp4).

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
