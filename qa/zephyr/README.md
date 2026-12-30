# Thiên Kính

[Play](../../Aerfall-Thien-Kinh.html) · [Play without effects](../../Aerfall-Thien-Kinh-NoFX.html) · [Blender file](../../work/zephyr/Thien-Kinh.blend)

The local [60 fps take](../../Aerfall-Thien-Kinh.mp4) and [motion study](../../Aerfall-Thien-Kinh-NoFX.mp4) follow identical inputs. R starts at 7.37 s. The [separate ultimate](../../Aerfall-Thien-Kinh-R.mp4) begins in idle. The [live recording](../../Aerfall-Thien-Kinh-Live.mp4) follows keyboard input with the game clock running and captures the output of its audio compressor. Videos are local exports and are ignored by Git.

## Timing

Frames are in the action's own 60 Hz timeline. Contact pauses briefly hold the animation. The player can spend recovery time on the next action after the link frame.

| Input | Move | Contacts | Link | End |
| --- | --- | --- | --- | --- |
| J or left click | Draw cut | 13 | 26 | 38 |
| J again | Turn and return | 12, 26 | 38 | 51 |
| J again | Recoil, two mirror blades, diving cut | 18, 25, 39 | 56 | 72 |
| Q | Twin Reflections | 21, 28, 40 | 56 | 77 |
| E | Skylark | 17, 42, 59, 82, 88, 94, 104 | 120 | 140 |
| F | Still Water | 32, 62 | 81 | 97 |
| R | The Inverted Sea | 164, 208, 244 | 312 | 312 |
| Space | Dodge | — | 18 | 29 |

- Steer Q at takeoff to choose a flank. E accepts one more press from frame 58 up to frame 80, shortening the wait before the three plunging swords.
- F catches a single evadable strike on frames 6–24, resets Q, and doubles the returning hit. The training target does not attack.
- R follows the hand through the first draw. The six reflections spread above the two wings, fold into the sword and refract into the descending edge. The second hit breaks the water surface. The return stroke sends a second front through it.
- Hit counts in the QA reports accumulate across the three-second HUD timeout during the windup.

## Authoring

The shot reference guided timing, contrast and materials. The sword, animation channels, effects and sound sources were built for Liora. No video or sound from the reference is loaded.

- Run `sh work/zephyr/bake.sh` from the project root. It invokes Blender, fits the 7,800-triangle Aster mesh, keys Liora's poses and exports the GLB and 52-bone animation data. The action editor contains ten clips. Locomotion uses the game's run cycle and fitted upper body. The opening vanes and the effects use runtime shaders.
- The world-space blade sweep samples the posed gem and tip. It constructs elliptical cross sections along their paths. The mirrored blades share the original geometry. Each feather is a curved volume. A displaced grid with two moving crests refracts the underlying scene. Bloom, screen glints, storm lighting and the short ink frame are compositing passes. Reduced motion keeps the arena camera and disables the ink flash and zoom.
- `python3 work/zephyr/sound.py` uses the Stable Audio 3 Medium MLX environment at `SA3_MLX`, its same-l decoder and eight steps. The script preserves existing takes under `work/record/zephyr/raw`. Run `python3 work/zephyr/mix.py` with NumPy, SciPy and SoundFile to cut, layer, equalize and resample the 14 takes into 18 stereo 32 kHz, 16-bit PCM samples. The game triggers 79 weapon cues in the complete take.
- `npm run offline` rebuilds the local HTML and its adjacent asset files. Keep them together. The shortcuts select the weapon.

## Verification

Run `npm run dev -- --port 5367` before the browser captures. The scripts use Playwright with Chrome and accept a different server through `BASE`. Set `FFMPEG` to the encoder path if needed. Capture files and reports go under `work/record/zephyr`.

```sh
npm test
NOHUD=1 TAKE=poses node qa/zephyr/frames.mjs attack q e f r
TAKE=final node qa/zephyr/live.mjs
TOUCH=1 QUIET=1 NOBLOOM=1 NOFILM=1 TAKE=quiet node qa/zephyr/live.mjs
TAKE=final-reel node qa/zephyr/replay.mjs
BARE=1 TAKE=study node qa/zephyr/replay.mjs
SOLO=1 node qa/zephyr/replay.mjs
node qa/zephyr/offline.mjs
mkdir -p work/record/zephyr/regression
CAPTURES=work/record/zephyr/regression/ npm run checkbuild
```

The live 1440 × 810 desktop run recorded 21 hits, 27,170 damage, 60.0 mean animation frames per second and 16.8 ms at the 95th percentile. R reached five effect draw calls. After recovery the effect count returned to zero. The 844 × 390 touch check is Chrome emulation on the same machine. Q, E, F and R recorded 15 hits and 23,689 damage. The two offline runs check damage, reset and the packaged bytes. The 1920 × 1080 video exports step the renderer at 60 Hz and schedule the same sounds in an offline audio context.
