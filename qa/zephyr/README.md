# Thiên Kính

[Play](../../Aerfall-Thien-Kinh.html) · [Play without effects](../../Aerfall-Thien-Kinh-NoFX.html) · [Blender animation](../../work/zephyr/Thien-Kinh.blend) · [Blender effects](../../work/zephyr/Thien-Kinh-VFX.blend)

The local [60 fps take](../../Aerfall-Thien-Kinh.mp4) and [motion study](../../Aerfall-Thien-Kinh-NoFX.mp4) follow identical inputs. E starts at 3.75 s, F at 5.87 s and R at 10.35 s. The [live recording](../../Aerfall-Thien-Kinh-Live.mp4) follows keyboard input with the game clock running and captures the output of its audio compressor. Videos are local exports and are ignored by Git.

The [grip comparison](../../Aerfall-Thien-Kinh-Grip-Compare.mp4) shows the previous take on the left and the new one on the right, at half speed with short holds. In the [animation viewer](../../work/zephyr-viewer/Zephyr-Anim-Viewer.html), check E frames 71 and 99, F frames 155 and 226, and R frames 96 and 148. The `sword_arm` channel in each attack's Blender blocking action controls how far the arm opens before the blade follows its strike path.

The earlier [motion comparison](../../Aerfall-Thien-Kinh-Motion-Compare.mp4) and [half-speed cut](../../Aerfall-Thien-Kinh-Air-0.5x.mp4) focus on footwork and the E and F jumps.

## Timing

Frames are in the action's own 60 Hz timeline. Contact pauses briefly hold the animation. The player can spend recovery time on the next action after the link frame.

| Input | Move | Contacts | Link | End |
| --- | --- | --- | --- | --- |
| J or left click | Draw cut | 13 | 26 | 38 |
| J again | Turn and return | 12, 26 | 38 | 51 |
| J again | Recoil, two mirror blades, diving cut | 18, 25, 39 | 56 | 72 |
| Q | Twin Reflections | 21, 28, 40 | 56 | 77 |
| E | Skylark | 17, 42, 59, 82, 88, 94, 104 | 120 | 140 |
| F | Still Water | 32, 62, 87, 108, 137, 146, 155, 164, 194, 229 | 250 | 270 |
| R | The Inverted Sea | 164, 208, 244 | 312 | 312 |
| Space | Dodge | — | 18 | 29 |

- Steer Q at takeoff to choose a flank. E lands on the right foot at frame 44 and pushes off at frame 51. Tap E again on frames 58–79 to bring the three swords down early.
- F catches one evadable strike on frames 6–24, resets Q and doubles the returning hit. From frame 81, Space can interrupt F. A successful parry also allows Q from that frame. Continuing the attack plants the feet between frames 147 and 163 before the dive. The training target does not attack.
- R follows the hand through the first draw. The six reflections spread above the two wings, fold into the sword and refract into the descending edge. The second hit breaks the water surface. The return stroke sends a second front through it.
- Hit counts in the QA reports accumulate across the three-second HUD timeout during the windup.

## Authoring

The shot reference guided timing, contrast and materials. The sword, animation channels, effects and sound sources were built for Liora. No video or sound from the reference is loaded.

- Run `sh work/zephyr/bake.sh` from the project root. It invokes Blender, fits the 7,800-triangle Aster mesh, keys Liora's poses and exports the GLB and 52-bone animation data. The action editor contains ten Thiên Kính clips and nine blocking actions. Locomotion uses the game's run cycle and fitted upper body. The opening vanes and the effects use runtime shaders.
- For animation alone, run `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P work/undertow/studio.py -- zephyr` after editing [the pose keys](../../work/zephyr/glass_score.py) or [the movement paths](../../src/zephyr/moves.js). Run `node work/zephyr-viewer/build.mjs` to refresh the standalone viewer.
- The second Blender pass runs [wake.py](../../work/zephyr/wake.py) to generate the VFX scene and [zephyr.wake.glb](../../public/assets/zephyr.wake.glb). For an effects-only rebuild, run `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P work/zephyr/wake.py`. This regenerates both files from the script. Save any manual edits separately first.
- In Blender, play frames 1–60 to inspect the crest. Frame 19 shows the open lip. Vertex colors preview the light and dark areas. The four double-sided surfaces have 7,136 triangles in total. All four passed the Blender game mesh checks. Foil, Rift and Plume have intentional display offsets from the ground plane. The game uses mesh-local coordinates.
- [wake.js](../../src/zephyr/wake.js) bends the 65 rows of Foil around the moving gem and tip, instances Rift along crossing cuts and fans Plume into the wings. Each Breaker instance has its own Gather and Runout timing. [spray.js](../../src/zephyr/spray.js) samples the deformed lip at release so the droplets keep moving when the wave falls. The game shaders add refraction, foam, storm lighting and the short ink flash. Reduced motion uses the arena camera, a smaller fan and no ink flash or zoom.
- `python3 work/zephyr/sound.py` uses the Stable Audio 3 Medium MLX environment at `SA3_MLX`. The script preserves existing takes under `work/record/zephyr/sessions`. Run `python3 work/zephyr/mix.py` with NumPy, SciPy and SoundFile to mix the takes into 23 stereo 32 kHz, 16-bit PCM samples. The game triggers 86 weapon cues in the complete take.
- `npm run offline` rebuilds the local HTML and its adjacent asset files. Keep them together. The shortcuts select the weapon.

## Verification

Run `npm run dev -- --port 5367` before the browser captures. The scripts use Playwright with Chrome and accept a different server through `BASE`. Set `FFMPEG` to the encoder path if needed. Capture files and reports go under `work/record/zephyr`.

```sh
npm test
NOHUD=1 TAKE=poses node qa/zephyr/frames.mjs attack q e f r
LINK=1 TAKE=final node qa/zephyr/live.mjs
BARE=1 LINK=1 NOFILM=1 TAKE=live-study node qa/zephyr/live.mjs
TOUCH=1 CALLDOWN=1 QUIET=1 NOBLOOM=1 NOFILM=1 TAKE=quiet node qa/zephyr/live.mjs
TAKE=final-reel node qa/zephyr/replay.mjs
BARE=1 TAKE=study node qa/zephyr/replay.mjs
SOLO=1 node qa/zephyr/replay.mjs
node qa/zephyr/offline.mjs
mkdir -p work/record/zephyr/regression
CAPTURES=work/record/zephyr/regression/ npm run checkbuild
```

The live 1440 × 810 desktop run recorded 29 hits, 27,170 damage, 59.9 mean animation frames per second and 16.8 ms at the 95th percentile. E, F and R peaked at 12, 11 and 10 effect draw calls respectively. After recovery the effect count returned to zero. The 844 × 390 touch check used Chrome emulation with reduced motion, bloom disabled and an early second E. Q, E, F and R recorded 23 hits and 23,736 damage. Both offline shortcuts verified the same skill damage and a clean reset. The 1920 × 1080 video exports step the renderer at 60 Hz and schedule the same sounds in an offline audio context.
