# Veyra · The Mirror Court

[Challenge Hard](http://127.0.0.1:5177/?mode=veyra&difficulty=hard) · [Vespers of Ruin · dodge all six beats](../../Veyra-Vespers-of-Ruin.mp4) · [Earlier Hard duel](../../Aerfall-Veyra-Hard.mp4) · [Enter Normal](http://127.0.0.1:5177/?mode=veyra) · [Motion review](../../Veyra-Motion.mp4) · [Live duel](../../Aerfall-Veyra-Eclipse.mp4)

Open Aerfall.html and choose Boss Rift → Veyra. Press Enter to start, Space during the prologue to skip, Tab to lock on and V to cycle the six active styles. Strike during recovery to break her guard. An early dash through a hit heals Liora. The eye's final judgement requires shelter.

| Attack | Counterplay |
| --- | --- |
| Splinter Hex | Leave the first diamond. The second locks onto your position one second into the cast. |
| Velvet Brood | Move between the three flights of bats or get behind Veyra. |
| Sever the Seam | [See the shadow and both outcomes](../../Veyra-Seam-Ink.mp4). Step clear by 1.16 seconds. The second cut follows the direction you just ran. Turn out of the red lane or cross the silver scar before 2.07 to send the cut back and take 3,400 off Veyra’s guard. Each hit deals 1,990 on Normal or 2,587 on Hard. |
| Grinning Dark | Exit the jaws, then move inside them before the outer bite. |
| Night Unfurled | At 68% HP, switch between safe sides. Move into the centre for the third beat. |
| Eye of the Eclipse · Normal | At 34% HP, find a silver wedge behind one of three mirrors. Stay until the eclipse flashes. [See the revised cast](../../Veyra-Supernova.mp4). |
| Stolen Steps · Hard | Draw a short curve for 1.53 seconds. When the path locks, step sideways off it before the spikes break through at 2.48 seconds. |
| Vespers of Ruin · Hard | At 51% HP, stand between the red paths. Each new pillar repeats the earlier strikes. Leave all marked octagons. Run in at the collapse and out before the bell lands. These attacks only damage Liora. |
| Funeral for Two · Hard | At 34% HP, five red lilies lock at 1.94 s. Leave all five by 3.04 s to avoid 4,056 damage and move clear of the lingering burn. The two lilies aligned with Liora and her shadow leave silver ash at 5.04 s. Get inside either by 7.48 s to avoid 7,956 damage. Stay in the ash through the burn. A dash only helps you move. The cast grants no counter, healing or guard break. [Escape](../../Veyra-Funeral-for-Two.mp4) · [Take both hits](../../Veyra-Funeral-Hits.mp4) |

Hard keeps all six active weapon styles and raises HP from 110,000 to 165,000. Incoming damage increases by 30%. All three Hard mechanics use movement alone. Veyra can interrupt a regular spell when her guard breaks. She cannot skip her ultimate at 68%, 51% or 34%.

## Character

[Reference supplied by the player](../../work/art/veyra-reference.png) · [Animated GLB](../../work/meshy/veyra/editable/Veyra-Animated.glb) · [Editable FBX](../../work/meshy/veyra/editable/veyra-quad-rig.fbx)

Meshy T3 Preview generated the character with smart quad topology and a Meshy 7 4096 × 4096 colour map. The editable mesh contains 13,207 quads and 2,164 triangles. Meshy supplied a 66-joint finger rig. The fitted mesh adds nine secondary joints for the locks of hair, cuffs, shoulder mantle, front pleats and trailing panels. Roll at the wrist is separate from gravity at the cuff. The hem follows the pelvis and responds to knee flexion and air time. The fitting pass keeps the source UVs and image.

The web version poses the skeleton in real time. The standalone animated GLB stores twelve sampled motions at 60 Hz, including the secondary joints. It contains the character and its motion. The floating mirror, dissolve shader, camera, arena and spell effects run in Three.js. The editable FBX carries the fitted bones and weights. The raw walking and running files from Meshy are reference exports. Veyra moves via a planted pivot and a floating step in combat.

The three Hard-specific animations run in the browser. Both versions of Sever use the same two hand snaps. The 18 original source recordings in work/sound/veyra come from Stable Audio 3 Medium on MLX, seeds 196593 through 196610. Run python3 work/sound/veyra/mix.py to rebuild the 32 kHz stereo cues from those recordings.

Ten new stereo sources for Hard use Stable Audio 3 Medium on MLX with seeds 299274 through 299283 and eight sampling steps. Run `python3 work/sound/veyra/hard/generate.py <mlx-root>` to generate missing sources. Run `python3 work/sound/veyra/hard/mix.py` to rebuild eight stereo cues. Stolen Steps combines liquid, footsteps, cracking ice and splitting wood. The original crash still lands at judgement.

Vespers of Ruin uses Stable Audio 3 Medium on MLX at eight steps. Run `python3 work/sound/veyra/vespers/generate.py <mlx-root>` to generate missing takes, then `python3 work/sound/veyra/vespers/mix.py` to rebuild eight stereo 32 kHz cues. Seeds 991725–991739 produced fifteen sources. The wind layers replaced the original pitched whistle. Hear the [first toll](../../public/sfx/v_knell.wav), [glass](../../public/sfx/v_panes.wav), [pillar](../../public/sfx/v_pillar.wav), [collapse](../../public/sfx/v_ruin.wav) and [final bell](../../public/sfx/v_finalbell.wav).

Funeral for Two uses ten Stable Audio 3 Medium takes from the local MLX runner, seeds 803641–803650, eight steps each. Run `python3 work/sound/veyra/dirge/generate.py <mlx-root>` for missing takes, then `python3 work/sound/veyra/dirge/mix.py` from the project root for the seven 32 kHz stereo cues. A dry spark opens into a distant voice. The glass note locks the flowers. A tearing transient marks each hit, layered with [the first pyre](../../public/sfx/v_lilies.wav) and [the final fire](../../public/sfx/v_inferno.wav). The low bell and intake lead into the second hit, then steam and a high note release it.

Sever uses the original thread draws and sever impacts. Crossing the armed scar triggers the mirror chime. The shatter lands on the second hand snap when the cut hits Veyra.

## Reproducing the checks

1. Run npm test to simulate the encounter and check the warning geometry, damage events, phase transitions and six styles.
2. Run node work/veyra-rig.mjs to fit the raw rig and generate the component map. Python needs NumPy and SciPy. Set BLENDER to the Blender executable and run node work/t3-quad.mjs veyra to transfer the skin onto the original FBX and verify the reimport.
3. With Vite on port 5177, run `node qa/veyra/motion.mjs` to capture live bone matrices. Run `python3 qa/veyra/strain.py` for changes in edge lengths. Run Blender in background mode with `qa/veyra/overlap.py` to check triangle intersections on the sampled poses. Repeat with `node qa/veyra/motion.mjs --interrupts` and `blender -b --factory-startup --python-exit-code 1 -P qa/veyra/overlap.py -- --interrupts` for 2,205 poses across 45 interruptions. The checks cover free sleeves and hands against skirt, torso, hat, hair ends and lower limbs, plus hair ends and legs against the skirt. They exclude intentional attachment seams and cannot exhaust every interruption during live play.
4. Run node work/veyra-clips.mjs to bake the motion samples. It reloads the exported tracks and compares each reconstructed joint matrix against its browser sample.
5. Run node qa/veyra/check.mjs with actor, action or raw to capture three views, combat or effects with bloom off. Run node qa/veyra/turntable.mjs to capture all twelve motions in isolation. The final two excerpts revisit the brim clearance in slow motion when Splinter Hex or Eye of the Eclipse is interrupted by a lethal hit. Run sh qa/veyra/video.sh to record the game with audio and automated inputs.
6. Run npm run offline followed by node qa/veyra/offline.mjs to check navigation, weapon changes, a damaging attack, pause, exit and return to Expeditions on desktop and emulated touch with network access off.

Use `node qa/veyra/motion.mjs --hard`, `python3 qa/veyra/strain.py --hard` and `blender -b --factory-startup --python-exit-code 1 --python qa/veyra/overlap.py -- --hard` for the additional casts. Repeat the motion and Blender commands with `--interrupts` appended to check interruptions to Stolen Steps. The Hard run sampled 1,718 poses across Stolen Steps, Vespers of Ruin and Funeral for Two. The tested collision pairs returned no intersections. Maximum edge elongation was 41.96 mm. The cathedral cast peaked at 5.06° of wrist rotation per frame at 60 Hz.

[Watch Vespers of Ruin](../../Veyra-Vespers-of-Ruin.mp4) · [View the rendering and performance checks](effects.md)
