# Skyweaver · Thunderweave

Press G once from idle in [Training](../Aerfall-Skyweaver.html). The four hits on a fresh dummy deal 900, 761, 773 and 1,254 damage. A dash between the first and second hits leaves just 900 damage. The seven-second cooldown continues through a change of style.

## Motion, light and sound

| Action time in seconds | Movement and effect | Audio |
|---|---|---|
| 0–0.68 | Step in, gather a spark between the fingertips and raise the right hand. Violet clouds gather as blue streamers rise from the target. | A quiet gust of wind rises under the first cracks in the sky. |
| 0.68 | Cut down with the right palm. A white-blue fork meets the rising streamers and lights cracks in the paving. | 690 ms including early reflections |
| 0.88 | Turn through the hips and strike left. The second channel branches in the opposite direction. | 530 ms, panned slightly left |
| 1.08 | Pull both elbows up as a third fork lands. | 430 ms, panned slightly right |
| 1.32 | Drive both hands down and absorb the fourth strike in the knees. A wider core lights the clouds and scatters gold and blue feathers. | Final impact with 3.08 s of receding thunder |
| 1.41–2.13 | Step back to stance by 1.94 s. The paving darkens and the last fractures fade. | The tail fades into the environment. |

The game uses four seeded 3D paths with tapered strips and branches. The hand arcs follow the finger joints. One instanced mesh draws the folded feathers. The cloud layer reuses the opaque scene pass, its depth texture and an existing noise atlas. The strikes use the shared HDR bloom and local impact pass. Only the last stroke triggers a sky flash. Reduced motion disables the camera pullback and localized distortion, steadies the branches and dims the flash. Touch devices skip multisampling and draw three ground streamers instead of five.

The [generator](../work/sound/skyweaver/generate.py) records the seeds and prompts for the fifteen Stable Audio 3 Medium takes used in the final [mix](../work/sound/skyweaver/mix.py). The edits use stereo at 44.1 kHz and preserve source pitch. Each impact layers a close blast and a sharp crack over the rolling thunder. The first three blasts decay before the following strike. An envelope shared by the left and right channels controls the initial impact. Peaks are smoothed at four times the sample rate. The game uses the same master compressor and ambient volume for all styles. Dashing leaves only reflections from the strikes already fired. Swapping styles fades the tail within 150 ms.

In the 1080p capture the strikes started at 1.045, 1.264, 1.461 and 1.712 s on the Web Audio clock. The 5.1 s recording measured −10.1 LUFS and −1.4 dBTP, up from −16.9 LUFS in the previous mix. Over 100 ms starting 14 ms after each cue, the four RMS levels increased by 6.3, 6.8, 6.4 and 5.3 dB respectively. The unchanged charge measured −27.2 dBFS RMS in the 0.39–1.0 s window. Neither the game recording nor the decoded MP4 had clipped samples. Pausing suspended the audio clock and resetting stopped the active thunder sources.

## Live checks

Run `npm run dev -- --host 127.0.0.1 --port 5227` and then `HD=1 TAKE=thunderclap node qa/skyweaver-thunder.mjs`. The script records the unpaused canvas and game audio in `work/record/thunder/thunderclap/`. It requires Chrome and FFmpeg. Set `TAKE` to a new name for each run.

| Chrome on this Mac | Mean FPS during G | 95th percentile frame time | Draw calls before / peak / after | Peak effect draws |
|---|---:|---:|---|---:|
| HD=1, 1920 × 1080 | 60.0 | 16.8 ms | 44 / 52 / 44 | 8 |
| TOUCH=1, emulated 844 × 390 | 60.0 | 16.7 ms | 44 / 52 / 44 | 6 |
| NOBLOOM=1, 1280 × 720 | 59.5 | 16.8 ms | 41 / 49 / 41 | 8 |
| REDUCE=1, 1280 × 720 | 59.5 | 16.8 ms | 44 / 52 / 44 | 8 |
| BARE=1, 1280 × 720 | 59.5 | 16.8 ms | 44 / 44 / 44 | 0 |

At 1080p the renderer went from 650,970 to 655,786 triangles with 171 geometries and 32 textures throughout. All four sounds started on the damage frames. The weather uniform returned to zero and the effect group became hidden. Offline keyboard and touch checks confirmed four hits, cooldown, button visibility and switching. Phone layout checks used Chrome emulation.
