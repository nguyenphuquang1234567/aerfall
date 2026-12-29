# Veyra · The Mirror Court

[Challenge Hard](http://127.0.0.1:5177/?mode=veyra&difficulty=hard) · [Midnight Orrery · dodge all six beats](../../Aerfall-Veyra-Midnight-Orrery.mp4) · [Earlier Hard duel](../../Aerfall-Veyra-Hard.mp4) · [Enter Normal](http://127.0.0.1:5177/?mode=veyra) · [Motion review](../../Veyra-Motion.mp4) · [Live duel](../../Aerfall-Veyra-Eclipse.mp4)

Open Aerfall.html and choose Boss Rift → Veyra. Pick one of twelve weapons before entering. Press Enter to start, Space during the prologue to skip and Tab to lock on. Strike during recovery to break her guard. An early dash through an ordinary hit heals Liora. The eye’s final judgement requires shelter.

| Attack | Counterplay |
| --- | --- |
| Splinter Hex | Leave the first diamond. The second locks onto your position one second into the cast. |
| Velvet Brood | Move between the three flights of bats or get behind Veyra. |
| Sever the Seam | [See the shadow and both outcomes](../../Veyra-Seam-Ink.mp4). Step clear by 1.16 seconds. The second cut follows the direction you just ran. Turn out of the red lane or cross the silver scar before 2.07 to send the cut back and take 3,400 off Veyra’s guard. Each hit deals 1,990 on Normal or 2,587 on Hard. |
| Grinning Dark | Exit the jaws, then move inside them before the outer bite. |
| [Vesper Tempest](../../Aerfall-Veyra-Vesper-Tempest.html) | At 68% HP on both difficulties, dodge both lightning strikes and slip between the three sword rows. Leave the curved red path before the vortex reaches you, run from the meteor and return to the blue crater. [Hit timings](effects.md#vesper-tempest) |
| Eye of the Eclipse · Normal | At 34% HP, find a silver wedge behind one of three mirrors. Stay until the eclipse flashes. [See the revised cast](../../Veyra-Supernova.mp4). |
| [Witchfire Volley · Hard](../../Aerfall-Veyra-Witchfire-Volley.html) | Move sideways into the gap between the red circles. Four trios of purple flames land at 2.56, 2.82, 3.09 and 3.39 seconds. [Gameplay](../../Aerfall-Veyra-Witchfire-Volley.mp4) · [Close-up](../../Aerfall-Veyra-Witchfire-Volley-Clean.mp4) |
| Midnight Orrery · Hard | At 51% HP, choose a side of the first silver overlap. Follow the three silver positions, return through two smaller overlaps, then leave both red discs. [Practice](../../Aerfall-Veyra-Midnight-Orrery.html) · [Timings](effects.md#midnight-orrery) |
| Dark Flame · Hard | At 34% HP, change direction as six volleys lock onto you and your escape route. Run into the silver strip linking the last two strikes. Hold until the flash at 15.21 s. Leave before the strip explodes at 16.33 s. A dash helps you move but cannot absorb a hit. [Practice](../../Aerfall-Veyra-Dark-Flame.html) · [Watch](../../Aerfall-Veyra-Dark-Flame.mp4) |

Hard keeps all twelve weapon styles and raises HP from 110,000 to 165,000. Incoming damage increases by 30%. All three Hard mechanics use movement alone. Veyra can interrupt a regular spell when her guard breaks. She cannot skip her ultimate at 68%, 51% or 34%.

## Character

[Reference supplied by the player](../../work/art/veyra-reference.png) · [Animated GLB](../../work/meshy/veyra/editable/Veyra-Animated.glb) · [Editable FBX](../../work/meshy/veyra/editable/veyra-quad-rig.fbx)

Meshy T3 Preview generated the character with smart quad topology and a Meshy 7 4096 × 4096 colour map. The editable mesh contains 13,207 quads and 2,164 triangles. Meshy supplied a 66-joint finger rig. The fitted mesh adds nine secondary joints for the locks of hair, cuffs, shoulder mantle, front pleats and trailing panels. Roll at the wrist is separate from gravity at the cuff. The hem follows the pelvis and responds to knee flexion and air time. The fitting pass keeps the source UVs and image.

The web version poses the skeleton in real time. The standalone animated GLB stores twelve sampled motions at 60 Hz, including the secondary joints. It contains the character and its motion. The floating mirror, dissolve shader, camera, arena and spell effects run in Three.js. The editable FBX carries the fitted bones and weights. The raw walking and running files from Meshy are reference exports. Veyra moves via a planted pivot and a floating step in combat.

The three Hard-specific animations run in the browser. Both versions of Sever use the same two hand snaps. The 18 original source recordings in work/sound/veyra come from Stable Audio 3 Medium on MLX, seeds 196593 through 196610. Run python3 work/sound/veyra/mix.py to rebuild the 32 kHz stereo cues from those recordings.

Witchfire Volley uses 11 original Stable Audio 3 Medium sources generated on MLX with ten sampling steps and seeds 584730–584740. Run `python3 work/sound/veyra/witchfire/generate.py` with `STABLE_AUDIO_MLX` pointing at the runner for any missing takes. Run `python3 work/sound/veyra/witchfire/mix.py` to rebuild ten 32 kHz stereo effects. The spell plays 14 cues from sleeve lift to the last blast. [Seal](../../public/sfx/v_wf_seal.wav) · [Launch](../../public/sfx/v_wf_cast.wav) · [Impact](../../public/sfx/v_wf_crush.wav)

Midnight Orrery uses 14 new Stable Audio 3 Medium sources. The local MLX runner used ten steps and seeds 482160–482173. Set `STABLE_AUDIO_MLX` to the MLX checkout and run `python3 work/sound/veyra/orrery/generate.py` for missing sources. Run `python3 work/sound/veyra/orrery/mix.py` to rebuild 14 stereo 32 kHz cues from the saved takes. [Finger snap](../../public/sfx/v_orb_snap.wav) · [Clockwork](../../public/sfx/v_orb_wind.wav) · [Eclipse](../../public/sfx/v_orb_crush.wav) · [Reversal](../../public/sfx/v_orb_turn.wav) · [Fracture](../../public/sfx/v_orb_break.wav) · [Landing](../../public/sfx/v_orb_land.wav)

Dark Flame uses 14 original Stable Audio 3 Medium sources, generated locally on MLX with seeds 816404–816417 and ten steps. Run `python3 work/sound/veyra/zenith/generate.py` to regenerate missing sources and `python3 work/sound/veyra/zenith/mix.py` to rebuild the 14 stereo 32 kHz effects. [Wind](../../public/sfx/v_updraft.wav) and [glass](../../public/sfx/v_sparks.wav) lead into [the seal](../../public/sfx/v_firmament.wav). The first crack opens a sustained [landslide](../../public/sfx/v_landslide.wav). Three approach sounds alternate above the rumble until the [final impact](../../public/sfx/v_collapse.wav).

Sever uses the original thread draws and sever impacts. Crossing the armed scar triggers the mirror chime. The shatter lands on the second hand snap when the cut hits Veyra.

## Reproducing the checks

1. Run npm test to simulate the encounter and check the warning geometry, damage events, phase transitions and all twelve styles.
2. Run node work/veyra-rig.mjs to fit the raw rig and generate the component map. Python needs NumPy and SciPy. Set BLENDER to the Blender executable and run node work/t3-quad.mjs veyra to transfer the skin onto the original FBX and verify the reimport.
3. With Vite on port 5177, run `node qa/veyra/motion.mjs` to capture live bone matrices. Run `python3 qa/veyra/strain.py` for changes in edge lengths. Run Blender in background mode with `qa/veyra/overlap.py` to check triangle intersections on the sampled poses. Repeat with `node qa/veyra/motion.mjs --interrupts` and `blender -b --factory-startup --python-exit-code 1 -P qa/veyra/overlap.py -- --interrupts` for 2,205 poses across 45 interruptions. The checks cover free sleeves and hands against skirt, torso, hat, hair ends and lower limbs, plus hair ends and legs against the skirt. They exclude intentional attachment seams and cannot exhaust every interruption during live play.
4. Run node work/veyra-clips.mjs to bake the motion samples. It reloads the exported tracks and compares each reconstructed joint matrix against its browser sample.
5. Run node qa/veyra/check.mjs with actor, action or raw to capture three views, combat or effects with bloom off. Run node qa/veyra/turntable.mjs to capture all twelve motions in isolation. The final two excerpts revisit the brim clearance in slow motion when Splinter Hex or Eye of the Eclipse is interrupted by a lethal hit. Run sh qa/veyra/video.sh to record the game with audio and automated inputs.
6. Run npm run offline followed by node qa/veyra/offline.mjs to check navigation, weapon changes, a damaging attack, pause, exit and return to Expeditions on desktop and emulated touch with network access off.

Use `node qa/veyra/motion.mjs --hard`, `python3 qa/veyra/strain.py --hard` and `blender -b --factory-startup --python-exit-code 1 --python qa/veyra/overlap.py -- --hard` for the additional casts. Repeat the motion and Blender commands with `--interrupts` appended. Witchfire Volley passed the sampled Blender overlap checks on 254 cast frames and 490 interruption frames. Its maximum wrist rotation per frame at 60 Hz was 8.22° in the complete cast and 8.39° after a forced exit. [Scrub Witchfire Volley](../../work/veyra-viewer/Veyra-Anim-Viewer.html?move=trace)

The earlier Hard run covered 2,429 poses across the previous three moves. It included 1,087 poses from Midnight Orrery. Another 980 poses cover interruptions, including forced exits from the locked opening. Blender tested 14,304 vertices in the selected groups and found no intersections in the sampled pairs. The longest edge extension was 55.6 mm. The largest wrist change in Midnight Orrery was 8.75° per frame at 60 Hz. [Measurements](orrery.json) · [Three angles without effects](../../Veyra-Midnight-Orrery-Motion.mp4) · [Scrub the rig](../../work/veyra-viewer/Veyra-Anim-Viewer.html?move=orrery)

The rig uses two extra runtime joints per forearm to spread the rotation over the skin while the sleeves hang freely. The sleeve, hem and inner and outer locks use seven additional joints per side. The original asset retains its 75 joints. [Earlier Dark Flame measurements](dark-flame.json)

Checks on the sleeve tips, hem and hair tips measure local rotation so a moving arm or a rising body cannot pass on its own. Both sides must swing in both directions during the hover and settle after landing or an interruption. Across 320 hover poses at 60 Hz, the median change in vertex position from `6081d04` was 35 mm at the cuffs, 50 mm at the hem and 48 mm at the hair tips. The head and hands stayed in place relative to the original poses.

[Watch Midnight Orrery](../../Aerfall-Veyra-Midnight-Orrery-Clean.mp4) · [View the rendering and performance checks](effects.md)
