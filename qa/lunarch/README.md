# Xích Nguyệt

[Play offline](../../Aerfall-Xich-Nguyet.html) · [Full combo](../../Aerfall-Xich-Nguyet.mp4) · [Gravity Waltz](../../Aerfall-Xich-Nguyet-F.mp4) · [Half-speed review](../../Aerfall-Xich-Nguyet-0.5x.mp4) · [Measurements](results.json)

The local recordings capture the live canvas and game audio. The HTML HUD sits outside the video. The half-speed export is silent. Videos stay local under this repository’s MP4 ignore rule.

## Play

Hold **J** through five ground hits and four air hits. Steer **E** with A or D, then **F** to ride the ring. Hold **X** to climb or **Z** to descend. Fire with **J**, roll with **Space**, then press **F** to dive. From the air, aim **Q** with the mouse or hold X or Z to override the vertical aim. Tap **Q** again to chase the ring. A chase can parry one evadable hit between 0.348 and 0.472 seconds. If left alone, the ring starts homing after four seconds. It can hit the same enemy once on each leg.

**Momentum** builds after contact. Move in combat, connect aerial hits, chain skills or catch the ring. At 100, running speed gains 16.5%, flight speed gains 16%, basic attacks and E gain 14.5% speed, and damage gains 10%. Standing still costs six points per second. Outside the 2.6-second combat window the loss is 14 per second. R holds the meter steady.

**R** starts with 100 energy. Each cast consumes 100 and starts a 22-second cooldown. Each successful contact restores seven energy, except E restores five per cut, pursuit and dive restore 14, and R restores none. Time stops briefly on contact. The following timings use the move clock.

| Seconds | The Sky Has Fallen |
| --- | --- |
| 0–2 | The latch closes. Throw the ring high and follow it. |
| 2–5 | Steer the line of attack with A or D. The two blades alternate on five passes. |
| 5–8 | The ring opens to 30 m across. The rider balances above the closing iris as the battlefield falls quiet. |
| 8–11 | The blade falls diagonally. Damage, the terrain scar and the first impact sound share the 10.38 s marker. |
| 11–13 | Land, catch the shrinking ring and resume control. The last 0.35 s accepts a buffered action. |

## Camera checks

The default camera holds its horizontal heading during the crossover, flight, roll, dive, pursuit and ultimate. Manual look stays available. While locked, it gently reacquires after a 0.62 s delay. The camera follows the board’s altitude with the roll arc removed. On **P → Reduce camera motion**, the eclipse uses a single wide view.

[The repeatable test](camera.mjs) holds target lock at 60 Hz with no mouse input. The F route climbs, strafes both ways, fires, rolls, accelerates and dives. Angles below sum absolute frame changes, including camera cuts and impact shake. Roll is the peak tilt of the horizon.

| Move | Horizontal before → after | Vertical before → after | Final roll |
| --- | ---: | ---: | ---: |
| E | 370.49° → 0.59° | 10.82° → 0.59° | 0° |
| F | 247.70° → 0.34° | 40.62° → 13.57° | 0° |
| R | 864.46° → 0.81° | 304.64° → 24.76° | 0° |

The rider's hips stayed in frame throughout E and F. The default R cuts to the edge hitting the ground for about one second, cropping the rider. The wide view kept the rider in frame during all three tests. Free aim, terrain, boss sequences and manually turning the camera can produce other angles.

## Playback and performance

Chrome 159 on an Apple M4 Pro using ANGLE Metal. Each run captured 20–25 s of unpaused play. Desktop was 1440 × 810. Touch used Chrome emulation at 844 × 390 with reduced motion and bloom disabled. FPS and intervals come from browser animation callbacks. JS heap samples were taken every 60 frames. GPU time, VRAM, process memory and physical phone performance remain unmeasured.

| Mode | FPS | 95th percentile | Longest frame | Peak JS heap | Peak draw calls during R |
| --- | ---: | ---: | ---: | ---: | ---: |
| Training | 60.00 | 16.7 ms | 16.8 ms | 236.1 MiB | 49 |
| Boss Rift | 60.00 | 16.8 ms | 16.8 ms | 220.6 MiB | 47 |
| Expeditions | 59.95 | 16.7 ms | 33.3 ms | 275.3 MiB | 120 |
| Touch | 60.00 | 16.8 ms | 16.8 ms | 216.1 MiB | 51 |
| Optional Vesperport sandbox | 59.68 | 16.7 ms | 133.3 ms | 243.7 MiB | 100 |

- The training take had 26 hit events and 88 weapon sound triggers. Damage and the main fracture cue fired together at 10.3828 s. The 186 settled grip samples compared the handle against the palm socket. The maximum separation was below 0.0001 m. This measures the attachment, leaving finger and clothing intersections to visual review.
- Four consecutive R casts recharged through normal attacks in one session. Each post-recharge check counted 115 geometries, 25 textures and 163 scene nodes. After garbage collection JS heap ranged from 111.2 to 111.5 MiB. This is a short repeat test.
- Seven boss arenas were sampled at seven fixed times through R. The live Boss Rift run used Ilyra. The arena samples check casting and recovery, and do not represent seven complete fights. Vesperport destruction can briefly cover the rider with smoke or debris.

## Sources and reruns

[The pose tracks](../../src/lunarch/pose.js), [blade geometry](../../src/lunarch/blade.js) and [rig](../../src/lunarch/rig.js) animate two persistent halves. [Effects](../../src/lunarch/fx.js) sample their edges and reuse trail buffers and instanced debris. [Move timings](../../src/lunarch/moves.js) control damage and sound. [Generation](../../work/sound/lunarch/generate.py) used Stable Audio 3 Medium locally with MLX, same-l, eight steps and seeds 741682–741696. [Editing](../../work/sound/lunarch/mix.py) produced 15 stereo 32 kHz PCM samples in `public/sfx/ln_*.wav`.

From the project root, start Vite with `npm run dev -- --port 5286 --strictPort`. In a second terminal run the following commands. Output goes to `work/record/lunarch`.

```sh
npm test
node qa/lunarch/camera.mjs
TAKE=training node qa/lunarch/live.mjs
TAKE=touch TOUCH=1 QUIET=1 NOBLOOM=1 node qa/lunarch/live.mjs
TAKE=rift MODE=rift node qa/lunarch/live.mjs
TAKE=expeditions MODE=expeditions node qa/lunarch/live.mjs
node qa/lunarch/venues.mjs
node qa/lunarch/repeat.mjs
npm run offline
node work/standalone.mjs --sandbox
node qa/lunarch/offline.mjs
mkdir -p work/record/lunarch/checkbuild
CAPTURES=work/record/lunarch/checkbuild/ npm run checkbuild
```
