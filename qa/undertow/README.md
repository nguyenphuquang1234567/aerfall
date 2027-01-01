# Hải Táng

Liora carries a gold-edged cutlass in the right hand and a grappling pistol in the left. Her first shot launches the cable. The next one can light both crossing fuses. In Dead Reckoning she boards the fluke of a falling anchor and shoots its core from the ground.

[Play](../../Aerfall-Hai-Tang.html) · [Play without attack effects](../../Aerfall-Hai-Tang-NoFX.html) · [Full combo](../../Aerfall-Hai-Tang-Reach-Live.mp4) · [Animation viewer](../../work/undertow-viewer/Undertow-Anim-Viewer.html) · [Blender file](../../work/undertow/Hai-Tang.blend)

## Sword arm and grip

[Compare the right shoulder in motion](../../Aerfall-Hai-Tang-Shoulder-Compare.mp4) · [Inspect F at frame 14](shoulder.jpg)

The right pauldron follows the full shoulder swing and 20% of the upper arm's twist. Blender fits the top of the sleeve to the shell and gradually returns control to the arm toward the elbow. The game applies these weights only while Hải Táng is equipped. The cutlass path, wrist rotation and attack timing are unchanged.

[Compare the swings without effects](../../Aerfall-Hai-Tang-Reach-Compare.mp4) · [Inspect the second windup](cutlass-grip.jpg)

The left panel shows the previous motion. The right shows the new motion at the same animation times. The close-ups begin just after two seconds and briefly hold the labelled poses. In the animation viewer, choose **B • Slash 2**, then **Tay phải**. Step from frame 9 to frame 13 to see the elbow open into the descending cut.

The cutlass sits 16° farther across the glove. Blender and the game share this offset through [rig.js](../../src/undertow/rig.js) and [routes.mjs](../../work/undertow/routes.mjs). The finger joints close around the angled handle. [The shoulder and elbow keys](../../work/undertow/score.py) let the point trail the hip turn and carry the hand past contact. The blade edge turns into the swing before the pistol comes through.

At frame 13 of Slash 2, the angle between the forearm and the line from the wrist to the middle knuckle fell from 23.2° to 1.4°. Elbow flexion fell from 61.6° to 13.8°. Shoulder-to-grip distance increased from 42.7 to 50.3 cm. These are measurements on the baked pose. [Regression tests](../undertow.test.js) sample the wrist at 120 Hz across all ten actions and check elbow extension within two frames of each of the 13 cuts.

## Slash 1 and Slash 2

[Compare the cuts in profile](../../Aerfall-Hai-Tang-Slash-Compare.mp4) · [Watch the revised combo in game](../../Aerfall-Hai-Tang-Slash-Live.mp4)

The comparison plays the original on the left and the revision on the right at normal speed and half speed. Both sides use the same camera, starting distance and floor with attack effects off.

The approach starts on frame 2 and ends on frame 11. The left heel catches before the first cut on frame 12. Holding J carries the raised sword into Slash 2, where the right foot passes the left and lands before contact on frame 13. The torso stays over the hips through the turn. On the third attack the shoulder and elbow absorb the shot as Liora jumps back.

## Cutlass strokes

[Compare both versions at half speed](../../Aerfall-Hai-Tang-Cutlass-Compare.mp4) · [Watch the live combo](../../Aerfall-Hai-Tang-Cutlass-Live.mp4) · [Inspect the strokes in the VFX viewer](../../work/undertow-viewer/Undertow-VFX-Viewer.html)

The comparison uses the same animation, camera and simulation times on both sides. Watch the second J attack as Liora lifts the sword for the return cut. On the left, the old trail folds back with the wrist. On the right, the first slash fades in place while the blade rises. Q and the last rear view of J play with bloom off.

[wake.js](../../src/undertow/wake.js) gives each of the 13 swings its own 3D arc. [tidePath](../../src/undertow/moves.js) places the arc at the stance for that strike. A glint on the blade leads the cut. The stroke starts to open 5½ frames before contact and fades from the tail by 10 frames after contact. The two quick aerial cuts in E can overlap without joining. Dashes and gunfire create no sword streaks.

The violet plume and white edge share the [brush shader](../../src/undertow/surface.js) and one draw call. Each closed section has 16 vertices on desktop and 10 on touch, with 56 and 32 segments respectively. The [tests](../undertow.test.js) check thickness, camera independence, mid-swing seeking, the moving E stance and cleanup.

Earlier studies of the blade-following version include the [flat and volumetric comparison](../../Aerfall-Hai-Tang-Wake-Compare.mp4), [eight views](../../Aerfall-Hai-Tang-Wake-Angles.mp4) and [full combo](../../Aerfall-Hai-Tang-Wake.mp4).

## Weapon models

[Studio view](steel.jpg) · [Original and revised meshes](steel-compare.jpg) · [Close-ups in motion](../../Aerfall-Hai-Tang-Armory.mp4) · [Live combo with the revised weapons](../../Aerfall-Hai-Tang-Steel.mp4)

The two comparison columns use the same orthographic camera and lights for each pair. The studio view scales each weapon independently. The following counts come from the indexed triangles in [undertow.glb](../../public/assets/undertow.glb).

| Prop | Original | Revised | Change |
| --- | ---: | ---: | ---: |
| Siren | 4,016 | 6,056 | +2,040 |
| Matchlock | 9,208 | 9,208 | 0 |
| Leviathan | 21,600 | 16,392 | −5,208 |
| All three | 34,824 | 31,656 | −3,168 |

The cutlass and pistol together use 15,264 triangles during ordinary play, up from 13,224. Each prop has one primitive and they share one material. The GLB went from 2,300,932 to 1,643,888 bytes.

Blender checks found no open boundaries, degenerate faces, duplicate vertices or inverted shells. The UVs intentionally overlap where paired surfaces share engraving strips and small areas sample solid colours. Use a separate UV layer for any future lightmap bake. The origins match the hand and anchor sockets, so parts of each prop extend below local zero.

## Earlier motion studies

The full combo and movement study cover the same 798 frames at 1920 × 1080, 60 fps with the same sound cues. The movement study keeps the solid weapons and pulls back for a continuous view of the jump. [Watch the ultimate alone](../../Aerfall-Hai-Tang-R.mp4) or jump to 7.92 s in the full combo. The anchor hits at 10.65 s, followed by the core blast at 11.38 s.

[Footwork comparison](../../Aerfall-Hai-Tang-Footwork.mp4) shows the old animation on the left and the revision on the right. The silent, fixed-camera take plays at half speed with the same grid, lighting, start distance and time on both sides. [Open the standalone animation viewer](../../work/undertow-viewer/Undertow-Anim-Viewer.html) and choose **Cố định** to check the landings or **Chạy** for the running cycle. The arrow keys step one Blender frame. The [earlier effects comparison](../../Aerfall-Hai-Tang-Before-After.mp4) predates the new movement. Local review videos are excluded from Git.

## Running

[Compare the original and revised run](../../Aerfall-Hai-Tang-Run-Compare.mp4) from the front, rear and sword side. The first shot follows the sword arm at normal speed. The last plays at half speed. [Watch all ten actions](../../Aerfall-Hai-Tang-Studio.mp4) at normal speed in the viewer, with a short pause between actions.

Open [the shared Run sample](../../work/undertow-viewer/Undertow-Anim-Viewer.html#sample) or [the armed run](../../work/undertow-viewer/Undertow-Anim-Viewer.html#run). In **Chạy**, switch between **Chạy mẫu** and **Hải Táng** at any point, including while paused. **Sau lưng** follows from behind. **Cố định** stops after one pass so the runner never snaps back across the stage. The other tracking views scroll the floor continuously.

[Side-by-side clip](../../Aerfall-Hai-Tang-Run.mp4) shows the shared clip on the left and the armed pose on the right at the same phase. The final side view plays at half speed. [Live keyboard run with sound](../../Aerfall-Hai-Tang-Run-Game.mp4) includes two changes of direction, braking, a turning cut and the return to guard.

[Run](../../public/assets/rig.glb) supplies the hip, leg, spine, shoulder and head motion via [sampleRun](../../src/gait.js). The [Blender input](../../work/undertow/run.mjs) reads the same action. The scimitar takes a shorter arc and the pistol clears the belt. The armoured boots pivot at the ankle, with a short release of the contact correction during toe-off. The game advances the phase by distance travelled. A complete pair of steps covers 3.32 m. The 19 intervals between source keys correspond to 38 frames on the Blender timeline.

[Running checks](run.mjs) exercise straight travel, a corner, reversal, entry into a strike and eight different stopping phases. At 30, 60, 120 and 144 Hz the largest horizontal change of the same grounded boot vertex between adjacent samples was 1.88 mm during steady running, and 4.13 mm across all tested transitions. The six step events in each steady segment occurred with the respective boot approximately 2 mm above the floor. These measurements use the flat training stage.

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

## Effect timing

| Move | Windup | Release | Contact | Follow-through | Recovery |
| --- | --- | --- | --- | --- | --- |
| J, first attack | Blade draws from frame 2 | The low stroke opens on the approach | 12, then shot at 21 | Violet cut at 12, amber embers in dark powder after 21 | Link at 26, finish at 38 |
| Q | Pistol flares by 5 | Cable fires at 8 | Grapnel at 12 | Tension pulls Liora into a slash at 33 and a parting shot at 46 | Powder disperses through 67 |
| E | Lift at 7 | Swing at 19 | Cut at 54, shots at 83 and 95 | An open helix closes under the blade at 116 and 126 | Vertical plunge at 142, low wakes through 173 |
| F | Backstep at 4 | Cut at 14 | Rounds at 33, 40 and 47 | Amber and violet fuses close like scissors from 54 to 72 | Cross breaks at 72, clears by 105 |
| R | Portrait and ignition at 10–24 | Grapnel at 28, push at 36, fluke landing at 83 | Sword severs the chain at 131, anchor lands at 164 | Two curling wakes separate. The pistol ignites the core at 204 | The metal breaks along the shot, spray settles by 256 |

[squall.js](../../src/undertow/squall.js) builds the contact strokes, helical current and powder bursts. The mark on a confirmed cut follows the tangent of its arc at contact. The anchor carries magenta fire on the dive. The last shot throws coral flames, hot white streaks and fragments of dark steel downrange. Each wide sheet has five vertices across its width on desktop and three on touch. [foam.js](../../src/undertow/foam.js) handles cooler powder and spray. The shaders soften contact against opaque depth and thin out near Liora.

[dusk.js](../../src/undertow/dusk.js) uses the existing half-float composite, bloom and final grade. It reconstructs world positions from depth to light the stone around confirmed hits. The monochrome frame uses the actual anchor's opaque mask. It holds a positive exposure for 62 ms, changes to a dark negative, then clears by 123 ms. The game clock pauses for 65 ms at contact while that exposure continues. Reduced motion and narrow viewports suppress the portrait, radial blur, etched impact and speed lines. No extra render targets or dynamic point lights are needed.

## Source

Weaponref.mp4 informed the sword and pistol combination, aerial timing and anchor drop. All three props were built in Blender on the existing Liora rig. No frames or audio from the reference are embedded in the game.

- [Artwork and prompts](../../work/undertow/ART.md) cover the two ImageGen assets, a daylight ocean and a four-row brush atlas. The game applies the masks to 3D surfaces in [surface.js](../../src/undertow/surface.js).
- [forge.py](../../work/undertow/forge.py) rounds the blade, guard, lock and flukes, then reduces the number of sections along straighter spans. It bakes contact shadows into vertex colours. [inlay.mjs](../../work/undertow/inlay.mjs) uses Node and Sharp to generate the engraved colour atlas and the packed roughness and metalness map. Both images are embedded in the Blender file and GLB. [steel.js](../../src/undertow/steel.js) adds the studio reflections, surface wear, compass markings and the effects during R in Three.js.
- [score.py](../../work/undertow/score.py) holds the sparse poses. [studio.py](../../work/undertow/studio.py) evaluates Bézier curves in Blender, solves the shoulders and wrist directions, plants the feet and bakes the ten actions. [footwork.py](../../work/undertow/footwork.py) defines separate heel strikes, toe rolls and leg releases. [support.js](../../src/undertow/support.js) holds the sole in stage space during turns and transitions. [routes.mjs](../../work/undertow/routes.mjs) provides the preview path from the game. The file opens on frame 110 of **Undertow | r**. Pick an **Undertow** action in the Action Editor to inspect another take.
- [moves.js](../../src/undertow/moves.js) is the runtime score. [rig.js](../../src/undertow/rig.js) samples the baked joints and attaches the props to the same fitted glove sockets as Kasane. It shares the pauldron weights and binary reader with Thiên Xích. To rebuild the game samples, edit the source poses before running the bake. The bake regenerates the Blender file.
- [sound.py](../../work/undertow/sound.py) generates 14 nonmusical effects locally using Stable Audio 3 Medium, MLX, SAME-L and eight sampling steps. It records the prompts and seeds. [mix.py](../../work/undertow/mix.py) trims and layers them into 15 stereo PCM16 cues at 44.1 kHz. The generated WAV files ship in public/sfx. Playback uses the existing Web Audio graph. The model and raw takes are unnecessary for playback.

Run these commands from the project root when regenerating the assets. Set BLENDER to a Blender executable if needed. The audio generator expects SA3_MLX to point at the local optimized/mlx folder with its virtual environment and model weights. The mixer uses NumPy, SciPy and SoundFile.

```sh
sh work/undertow/bake.sh
node work/undertow-viewer/build.mjs
node work/undertow-viewer/build-vfx.mjs
python3 work/undertow/sound.py
python3 work/undertow/mix.py
npm run offline
```

## Verification

[Clearance checks](clearance.mjs) test the deformed arm, body, cutlass and pistol triangles after the game blends poses and places the feet. A separate pair checks the right sleeve against the outward-facing triangles of its pauldron. The original rig identifies the sleeve so a change of skin weights cannot remove it from the test. The checks exclude the inside lining, connected armpit seams, left pauldron, the hand holding each weapon and the anchor.

At 120 Hz the suite found no crossings in the tested pairs across 4,066 samples of the ten actions, straight running, a turning attack and the linked combo. The optional `entries` check covers the first 145 ms of A, dash, Q, E, F and R starting at twelve different running phases. All 1,296 samples passed. These discrete tests do not cover every possible player input.

At close range, Liora pushes through the right boot for A and F and the left boot for B. A and B shorten the swing and lower the hips as the gap closes. Neither opening step pulls her back from the target. For the close-range checks, repeat the clearance and support scripts with `RANGE` set to 1.32, 1.58, 1.77, 1.90, 1.96, 2.05 and 2.24 metres.

The full training chain lands 24 hits for 28,405 on the practice dummy. Playing Q, E, F and R alone lands 18 hits for 25,343. The tests exercise the damage and cue schedule at 24, 30, 60, 120 and 144 Hz. The motion check samples the mesh against the flat training floor every 1/120 s, including time spent in hit holds. It excludes the intentional opening portrait from full-body framing checks. It does not certify arbitrary terrain or camera angles.

[support.mjs](support.mjs) tracks the same skinned vertex on consecutive samples whenever the lowest point of the boot stays within 17 mm of the floor. Totals include the toe roll, compression and changes of support. Values below are cumulative horizontal travel in centimetres on the training floor, sampled at 120 Hz. The anchor cap has its own check on frames 91–125.

| Motion | Right boot (cm) | Left boot (cm) |
| --- | ---: | ---: |
| A, full recovery | 0.04 | 0.17 |
| B, full recovery | 0.12 | 0.05 |
| A → B → C → Q → E → F → R | 0.30 | 0.82 |
| Run, including turn from guard | 0.05 | 0.38 |
| Run → turn → strike → run → stop | 0.09 | 0.49 |

The [unpaused browser recording](../../Aerfall-Hai-Tang-Reach-Live.mp4) includes the game audio from the keyboard run. The desktop and emulated touch runs used Chrome on the same Mac. The reported rates measure browser animation callbacks. Touch emulation exercises the reduced geometry and touch controls, without measuring a physical phone.

| Training run | Average fps | p95 frame time | All draws, idle → peak | FX draws, idle → peak → end | Hits | Loaded weapon sounds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1920 × 1080, linked combo, bloom on | 59.85 | 16.7 ms | 29 → 40 | 0 → 5 → 0 | 24 | 97 / 97 |
| 844 × 390, touch, reduced motion, bloom off | 59.52 | 16.8 ms | 28 → 33 | 0 → 5 → 0 | 18 | 78 / 78 |

Both runs used HDR and a depth texture. The maximum measured error at the two grip sockets was zero. The recovery check paused during the drop, verified audio suspension, reset the scene and repeated all four skills and the weapon swap four times. Geometry and texture counts settled at 160 and 35 after the second pass. The dedicated light and exposure tests cover misses, resets, hit holds and reduced motion.

Start Vite on port 5358 for the browser checks. The scripts write captures and reports beneath work/record/undertow. The live script uses real inputs and animation frames, taps the game’s output bus and checks for missing samples. MediaRecorder may drop frames during encoding. The paired review videos use the fixed-step replay and schedule the same sound events on an OfflineAudioContext. No interpolated frames are used.

```sh
npm test
node qa/undertow/clearance.mjs
MOVES=entries RECORD=entries node qa/undertow/clearance.mjs
RANGE=1.58 MOVES=a,b,f,links RECORD=near node qa/undertow/clearance.mjs
RANGE=1.58 RECORD=near node qa/undertow/support.mjs
node qa/undertow/support.mjs
node qa/undertow/run.mjs
MOVES=run,a,b,c,dash,q,e,f,r node qa/undertow/viewer.mjs
node qa/undertow/motion.mjs
BARE=1 node qa/undertow/motion.mjs
QUIET=1 node qa/undertow/motion.mjs
node qa/undertow/recovery.mjs
node qa/undertow/picker.mjs
TAKE=reach/game LINK=1 HD=1 node qa/undertow/live.mjs
TAKE=reach/phone TOUCH=1 QUIET=1 NOBLOOM=1 node qa/undertow/live.mjs
TAKE=rift MODE=rift SOLO=1 NOFILM=1 node qa/undertow/live.mjs
TAKE=field MODE=expeditions SOLO=1 NOFILM=1 node qa/undertow/live.mjs
node qa/undertow/replay.mjs
BARE=1 node qa/undertow/replay.mjs
node qa/undertow/offline.mjs
```
