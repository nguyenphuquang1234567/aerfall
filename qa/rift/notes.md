# Ilyra · Browser encounter notes

[Play](http://127.0.0.1:5177/?mode=rift) · [Watch the recorded run](../../Aerfall-Rift.mp4) · [View selected frames](reel.jpg) · [Compare the same shot at 4.5 s](portrait-comparison.png) · [Check both hands](grip.png)

The recording uses a live Chrome session and the game's Web Audio mix. The recorder adjusts both combatants' health to show all six moves, phase changes and the ending in under a minute. It also steers toward a shelter. Its damage counter and duration do not represent a normal clear.

## Timing

The attack clock starts at the first gesture. Damage and contact audio use the same threshold crossings. A stopped simulation cannot fire a beat twice. The moving wave checks travel distance until the first contact. The other attacks sample the player's position at each beat. The shader marks the locked damage footprint on the stage. Foreground effects fade around Liora in screen space. The solid set and character meshes contribute depth for the translucent effects.

| Cast | Impacts in seconds | End | Motion and visual layers | Sound layers |
| --- | --- | ---: | --- | --- |
| Silk Reprise | 0.91, 1.58 | 2.49 | Shoulder windup, opposing fan cuts, carbon red silk edged in gold, falling quills and porcelain | Folding ribs, panned swishes and clapper |
| Crossed Strings | 1.21, 2.12 | 3.12 | Arms cross, pull apart and change axis. Vermilion and ivory wires converge, violet barbs rise and scarlet cracks follow the lanes | Tension, rush and glass |
| Falling Keys | 1.17, 1.81, 2.45 | 3.37 | Alternating hands, tracking circles, falling brass keys, violet fans of splinters and branching fractures | Three pitched chimes and stone impacts |
| Riptide | Release at 1.22 | 3.78 | Compression, open arms, a navy trough, rolling turquoise lip and trailing white foam. Crest travels 11 metres per second | Reversed swell, surf, clapper |
| Cathedral of Echoes | 2.60, 3.97, 5.32 | 6.97 | Alternating bell drops, wine and violet lancets, gilt rosettes, rising organ pipes and marble fractures | Organ chord, tuned tolls, fracture and bass |
| The Drowned Sun | 4.83 | 7.26 | Levitation, ember core, gold and vermilion wings, jade shelters, a crown of flame and fading smoke | Reverse solar swell, brass, rushing air, impact and submerged rumble |

## Assets and scope

Ilyra is a new [concept](../../work/art/ilyra.png) and [Meshy rig](../../public/assets/ilyra.glb). The T2.5 request used the accepted 30,000-face target and N1 2K. The packed rig has 30,956 triangles. Model and rig used the approved 20 credits. [Job identifiers](../../work/meshy/tasks.json) are stored separately. The rig request enabled fingers. Each hand has one middle-finger chain. The original GLB stays intact. In the browser, the head carries a sculpted cheek, nose and chin surface, layered makeup, blinking amber eyes and swinging ruby earrings. Its material hides the original damaged face and the hands beyond the cuffs. Each replacement glove is a fixed five-digit grasp around a shared handle axis. The wrist follows the animated forearm. The fingers do not open separately. The fan silk opens independently around the brass pin. Attack poses, leg IK, fan folding and the camera run in Three.js. The raw Meshy walk and run clips are kept as source material.

Stable Audio 3 Medium produced 18 stereo takes locally. [Generation prompts](../../work/sound/ilyra/generate.py) use seeds 47290–47307. [Audio preparation](../../work/sound/ilyra/mix.py) selects transients, crossfades the room loop and writes 32 kHz stereo clips. The water uses an approximate sky reflection. The skyline uses [original artwork](../../work/art/nocturne.png). The arches, lamps, resonators, stage and astronomical dial are built in 3D.

## Rendering and timing

The two trails trace the middle ribs from the pin to the rim. Relative to each contact, feathers gather from −0.86 s, the trail builds from −0.31 s, the scene dips just before contact, a local shock peaks on the beat and the trail thins by +0.36 s. Each attack has its own recovery. The solar wings spread from 0.31 to 1.94 s, fold from 4.00 to 4.59 s and give way to a crown and floor fractures at 4.83 s. The camera lifts with the star and returns to the floor during the plunge. Its wings keep the original cast heading when the player rotates the camera.

A periodic RGBA texture carries a flow field and fine striations for two-phase shader animation. A shared scene depth texture softens intersections and lights contact edges. The separate effect pass uses pooled geometry and a single impact light. The half-float path prefilters at 1.05 and composites bloom at 0.34. The unsigned-byte fallback has less highlight range. Touch uses a 128 px flow texture in place of 256 px, halves smoke and shard density, omits the boss light and keeps one player impact light. Reduced motion attenuates the trails and flash, skips the camera swoop and disables the local lens pulse.

## Repeatable checks

- Run `npm test` for combat, hit timing at 24, 60 and 120 updates per second, arena limits, phase gates and both outcomes.
- Run `node qa/rift/duels.mjs` for complete simulated clears with all five styles. This controller has perfect information about attack timing. It tests whether winning is possible, and cannot assess human difficulty.
- Start Vite with `npm run dev`. Run `node qa/rift/retry.mjs` for keyboard controls, lock, pause, sound resumption, reduced motion, no bloom and both retry paths. Run `node qa/rift/inspect.mjs ready_1 intro_4.5 strings_0.9 cathedral_2.73 eclipse_1.18 eclipse_5.16 eclipse_3.3_mobile eclipse_3.7_portrait` for snapshots under work/record/rift.
- Run `node qa/rift/portrait.mjs` to inspect the profile, both gloves and both fan handles across the six animations at 60 Hz. The test checks the wrist origin, two points along the handle and rotation steps. The largest wrist rotation between samples was 23.69 degrees during Silk Reprise. Both grip points stayed within 0.01 mm of the intended axis. It cannot detect every skin intersection.
- Run `node qa/rift/budget.mjs` to sample every fifth simulated frame at 60 Hz with Liora idle. At 1280×720 and emulated 844×390 touch, the renderer ranged from 41 total calls with 1 effect call at idle to 52 total with 12 effect calls during The Drowned Sun. The ground warning runs in the main scene. The highest sampled triangle counts were 495,130 desktop and 490,522 touch during Cathedral. Both paths had depth and HDR, no WebGL errors and zero active point lights after reset. These counts sample isolated attacks.
- Run `npm run offline` followed by `node qa/rift/offline.mjs` to test the packaged game in offline Chrome on desktop and with emulated touch. Physical phones were not profiled.
- Run `sh qa/rift/video.sh` with Vite running to record the staged encounter. The supplied recording has 1280×720 H.264 video at 60 fps and an AAC soundtrack. During live play, including Liora’s own attacks, the capture peaked at 55 total calls and 14 in the effect pass. The capture contains 3,465 browser frames over 57.73 seconds. Individual device frame rates will vary.
