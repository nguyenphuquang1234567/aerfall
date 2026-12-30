# Hải Táng

Liora carries a gold-edged cutlass in the right hand and a grappling pistol in the left. Her first shot launches the cable. The next one can light both crossing fuses. In Dead Reckoning she boards the fluke of a falling anchor and shoots its core from the ground.

[Play](../../Aerfall-Hai-Tang.html) · [Play without attack effects](../../Aerfall-Hai-Tang-NoFX.html) · [Full combo](../../Aerfall-Hai-Tang.mp4) · [Movement study](../../Aerfall-Hai-Tang-NoFX.mp4) · [Blender file](../../work/undertow/Hai-Tang.blend)

The MP4s are local review files. Both cover the same 798 frames at 1920 × 1080, 60 fps with the same sound cues. The movement study keeps the solid weapons and pulls back for a continuous view of the jump. To see the ultimate directly, jump to 7.9 s. The anchor hits at about 10.7 s, followed by the core blast at 11.38 s.

## Timing

Frame numbers count from the start of each move at 60 Hz. Contact briefly holds the simulation clock. The wall clock continues through these holds, so the full combo takes a little longer than the nominal move lengths.

| Input | Contact frames | Recovery ends | Action |
| --- | --- | --- | --- |
| J or primary click | 12, 21 / 13, 32 / 14, 35 | 38 / 53 / 66 | Hold to chain the draw, turning cut and firing retreat into a diving slash. |
| Q | 12, 33, 46 | 67 | Boarding Hook catches one evadable strike on frames 14–30 and immediately restores F. |
| E | 21, 54, 83, 95, 116, 126, 142 | 173 | Flying Dutchman chooses a side during the first 14 frames. Steer with movement input. |
| F | 14, 33, 40, 47, 72 | 105 | Crossfire backflips through three shots. The pulling hand sets off the crossing. |
| R | 28, 164, 204 | 256 | Dead Reckoning cuts to the flintlock, follows Liora up the cable, then holds the landing and the shot. |

Space during the airborne portion of E or F bends the arc for one dodge without interrupting the attack. It spends the shared dash cooldown and gives 14 simulation frames of evasion. A ground dash remains available in the gap between the two swings. R accepts a buffered exit during its last 0.35 s. Reduce camera motion disables the portrait cut and monochrome impact. The attack effects use the existing depth texture and HDR composite. The distant sea and sky are drawn in screen space. The steel, chain links, cutlass trails, tethers and breaking sheets of water are world-space geometry. Sea mist and powder glints use camera-facing instances.

## Source

The user’s Weaponref.mp4 informed the sword and pistol combination, aerial timing and anchor drop. All three props were built in Blender on the existing Liora rig. The sunset, ink impact, shaders, sound recordings and motion tracks have their own source here. No frames or audio from the reference are embedded in the game.

- [forge.py](../../work/undertow/forge.py) builds the three meshes, with bevels, wire wraps, compass points and vertex colours.
- [score.py](../../work/undertow/score.py) holds the sparse poses. [studio.py](../../work/undertow/studio.py) evaluates Bézier curves in Blender, solves the shoulders and wrist directions, plants the feet and bakes the nine actions. [routes.mjs](../../work/undertow/routes.mjs) provides the preview path from the game. The file opens on frame 110 of **Undertow | r**. Pick an **Undertow** action in the Action Editor to inspect another take.
- [moves.js](../../src/undertow/moves.js) is the runtime score. [rig.js](../../src/undertow/rig.js) samples the baked joints and attaches the props to the same fitted glove sockets as Kasane. It shares the pauldron weights and binary reader with Thiên Xích. To rebuild the game samples, edit the source poses before running the bake. The bake regenerates the Blender file.
- [sound.py](../../work/undertow/sound.py) generates 14 nonmusical effects locally using Stable Audio 3 Medium, MLX, SAME-L and eight sampling steps. It records the prompts and seeds. [mix.py](../../work/undertow/mix.py) trims and layers them into 15 stereo PCM16 cues at 44.1 kHz. The generated WAV files ship in public/sfx. Playback uses the existing Web Audio graph. The model and raw takes are unnecessary for playback.

Run these commands from the project root when regenerating the assets. Set BLENDER to a Blender executable if needed. The audio generator expects SA3_MLX to point at the local optimized/mlx folder with its virtual environment and model weights. The mixer uses NumPy, SciPy and SoundFile.

```sh
sh work/undertow/bake.sh
python3 work/undertow/sound.py
python3 work/undertow/mix.py
npm run offline
```

## Verification

The full training chain lands 24 hits for 28,405 on the practice dummy. Playing Q, E, F and R alone lands 18 hits for 25,343. The tests exercise the damage and cue schedule at 24, 30, 60, 120 and 144 Hz. The motion check samples the mesh against the flat training floor every 1/120 s, including time spent in hit holds. It excludes the intentional opening portrait from full-body framing checks. It does not certify arbitrary terrain or camera angles.

The [unpaused browser recording](Live.mp4) includes the game audio from a separate run using keyboard input. At 1920 × 1080 on this Mac, Chrome averaged 60.0 animation frames per second with a 95th percentile frame interval of 16.8 ms. All 97 weapon sound events had a loaded buffer. The effect pass peaked at four draws and returned to zero. The recovery check pauses during the drop, verifies audio suspension, resets the scene and repeats the skills and weapon swap four times.

Start Vite on port 5358 for the browser checks. The scripts write captures and reports beneath work/record/undertow. The live script uses real inputs and animation frames, taps the game’s output bus and checks for missing samples. MediaRecorder may drop frames during encoding. The paired review videos use the fixed-step replay and schedule the same sound events on an OfflineAudioContext. No interpolated frames are used.

```sh
npm test
node qa/undertow/motion.mjs
BARE=1 node qa/undertow/motion.mjs
node qa/undertow/recovery.mjs
node qa/undertow/picker.mjs
TAKE=linked LINK=1 HD=1 node qa/undertow/live.mjs
TAKE=phone TOUCH=1 QUIET=1 NOBLOOM=1 NOFILM=1 node qa/undertow/live.mjs
TAKE=rift MODE=rift SOLO=1 NOFILM=1 node qa/undertow/live.mjs
TAKE=field MODE=expeditions SOLO=1 NOFILM=1 node qa/undertow/live.mjs
node qa/undertow/replay.mjs
BARE=1 node qa/undertow/replay.mjs
node qa/undertow/offline.mjs
```
