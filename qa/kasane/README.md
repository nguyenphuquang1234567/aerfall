# Kasane · Twinblades

[Controls and timings](../../README.md#kasane--twinblades) · [Play offline](../../Aerfall-Kasane.html) · [Training](../../Aerfall-Kasane.mp4) · [Ilyra](../../Aerfall-Kasane-Duel.mp4) · [Touch](../../Aerfall-Kasane-Touch.mp4)

![Six Views of Dawn just before the blades close](dawn.jpg)

## Playing for position

Nightbloom has a long sword and spiralling cuts. Cindermaw banks hits, Viridia builds venom, and Aporia rewards a second tap on a timing window. Vesper, Tideglass, Skyweaver and the archived Yozora use strings, water, feathers and a lantern. Kasane makes **where the next cut lands** the resource. The first hit fixes a bearing. Swing out at least 60° and strike, then cut back within 24° of the first bearing. The three foil leaves show where to return. The readout over F shows the direction and the time left.

[Combat](../../src/kasane/moves.js) advances the approach and the arc independently each tick. Lateral input still turns a cut at point-blank range. Returning with F borrows the marked bearing until the player steers. A strike must deal damage to open a cancel. A missed swing spends its cooldown. All three skills leave the player vulnerable. The standard dodge and the cinematic rules for ultimates remain in effect.

[Pose curves](../../src/kasane/pose.js) drive the guard and cuts. Each [grip](../../src/kasane/rig.js) has its own palm roll and finger pose. The forearm carries the turn, with up to 16° of wrist bend in motion and 32° during a cut. The [running clip](../../src/gait.js) drives the shoulders, pelvis and legs. Each blade follows its elbow with a slight delay. When a cut starts mid-stride, the [ankles](../../src/kasane/feet.js) blend into the combat stance over 120 ms. Rapid pivots and uneven slopes can still produce some foot movement.

## Art and sound

- ImageGen produced the [saber reference](../../work/art/kasane.png) and [panoramic painting](../../work/art/kasane-dawn.png). Both [prompts](../../work/art/kasane.txt) are included.
- Meshy image-to-3D used T2.5 smart topology followed by N1 texturing. The [task record](../../work/meshy/kasane-request.json) includes the 15-credit cost. A target of 7,600 triangles yielded 7,850 with a 2,048 × 2,048 color map. Run `node work/pack.mjs kasane` to center the grip of the [export](../../work/meshy/kasane.glb) and produce the [837 KiB web model](../../public/assets/kasane.glb). Two separately posed meshes share its geometry and material.
- Three.js AAA VFX Builder guided the [effects](../../src/kasane/fx.js). Each blade leaves a short ink and gold stroke sampled from its own heel and tip in world space. Q lifts paper cranes from the wrists, E opens two pleated fans and F closes a pair of shears. R unfolds six physical panels, pauses, then separates twelve pieces at 3.126 s. Depth testing, a shared light and selective bloom keep the hero legible. Reduced motion removes the opening camera arc.
- [Stable Audio 3 Medium](../../work/sound/kasane/generate.py) ran locally on MLX with SAME-L, eight steps and seeds 812513–812526. The [mix](../../work/sound/kasane/mix.py) trims and fades 14 stereo takes to 32 kHz WAV. Q pairs reeds with plucked strings. E alternates fan and hinge snaps. F layers a metal snip with tearing paper. R moves from breath and wings to drum, rupture and a bronze ring. Blade contact plays separately on damage.

## Verification

- The test suite passed 346 cases including 16 specific to Kasane. The uninterrupted Q → E → F → R sequence hit 17 times for 21,570 damage at 30, 60 and 120 Hz. Tests include running and sprint cadence, opposite steering, missed attacks, cooldowns, interruption, changing targets, blocked paths and Vael’s collision radius.
- The live Chrome training captures include a four-hit opener and dodge. Keyboard and emulated touch each produced 21 hits, 23,220 damage, all 14 decoded cues, a peak of five effect draws and zero effect draws after recovery. The recordings include the live Web Audio mix. The Ilyra excerpt used real-time key input and dealt 35,939 damage. Liora finished the excerpt at 16,460 of 18,640 HP.
- The [Vael check](vael.jpg) used a stationary boss spawned near the player in Expeditions. Holding J landed four hits for 1,211 damage. Q, E and F brought the total to 14 hits for 9,320. A separate two-enemy encounter exercised a change of lock during Q.
- The [rig check](measure.mjs) sampled 4,699 frames including a running attack. Peak wrist bend was 15.96° in the run and 31.95° across all samples. The nearest vertices of all ten fingertips lay 15.46–16.50 mm from the grip axis in the idle guard. Maximum hand-to-grip distance error stayed below 0.000001 m. No invalid effect positions or buffer overruns were observed.
- The offline check reads hits and damage from the combo display because the training dummy is immortal. Keyboard and emulated touch both produced 17 hits and 21,570 damage. The arena script also checks the ten weapon choices and Q damage in short boss encounters. The clips are local build outputs.

Run from the project root with Chrome installed. Start Vite on port 5192 for the development captures. The video scripts also use FFmpeg.

```sh
npm test
npm run offline
node qa/kasane/arenas.mjs
TOUCH=1 node qa/kasane/arenas.mjs
# In a separate terminal run npm run dev -- --port 5192 --strictPort
export BASE=http://127.0.0.1:5192/
node qa/kasane/measure.mjs
node qa/kasane/frames.mjs final
TOUCH=1 QUIET=1 NOBLOOM=1 W=390 H=844 node qa/kasane/frames.mjs portrait
DEV="$BASE" node qa/kasane/arenas.mjs expeditions rift kurome
sh qa/video.sh --kasane
sh qa/video.sh --kasane --touch
sh qa/video.sh --kasane-duel
```
