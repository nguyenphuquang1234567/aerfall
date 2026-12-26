# Xích Nguyệt

[Play offline](../../Aerfall-Xich-Nguyet.html) · [E and J → E → F with sound](../../Aerfall-Xich-Nguyet-E.mp4) · [Old and new E, 0.5×](../../Aerfall-Xich-Nguyet-E-0.5x.mp4) · [Earlier training video](../../Aerfall-Xich-Nguyet-VFX.mp4) · [Combo, F and R at half speed](../../Aerfall-Xich-Nguyet-VFX-0.5x.mp4) · [Two-angle animation](../../Aerfall-Xich-Nguyet-Combo-2-goc.mp4)

The earlier 25.7 s training recording captures the live canvas and game audio. F starts at 5.5 s, R at 10.2 s and the final impact lands around 20.7 s. The silent half-speed edit crops in on the nine-hit combo, then shows the full flight and the end of R. The HUD sits outside the canvas. Videos stay local under the repository’s MP4 ignore rule.

## Play

Hold **J** through five ground hits and four air hits. Steer **E** with A or D, then **F** to ride the ring. Hold **X** to climb or **Z** to descend. Fire with **J**, roll with **Space**, then press **F** to dive. From the air, aim **Q** with the mouse or hold X or Z to override the vertical aim. Tap **Q** again to chase the ring. A chase can parry one evadable hit between 0.348 and 0.472 seconds. If left alone, the ring starts homing after four seconds. It can hit the same enemy once on each leg.

**Momentum** builds after contact. Move in combat, connect aerial hits, chain skills or catch the ring. At 100, running speed gains 16.5%, flight speed gains 16%, basic attacks and E gain 14.5% speed, and damage gains 10%. Standing still costs six points per second. Outside the 2.6-second combat window the loss is 14 per second. R holds the meter steady.

**R** starts with 100 energy. Each cast consumes 100 and starts a 22-second cooldown. Each successful contact restores seven energy, except E restores five per cut, pursuit and dive restore 14, and R restores none. Time stops briefly on contact. The following timings use the move clock.

| Seconds | The Sky Has Fallen |
| --- | --- |
| 0–2 | The latch closes. Throw the ring high and follow it. |
| 2–5 | Steer the line of attack with A or D. The two blades alternate on five passes. |
| 5–8 | The ring opens to 30 m across. The rider balances above a waxing red moon as the islands recede into mist. |
| 8–11 | A diagonal cut separates the moon into two halves. Damage, the terrain scar and the first impact sound share the 10.38 s marker. |
| 11–13 | Land, catch the shrinking ring and resume control. The last 0.35 s accepts a buffered action. |

## Normal attacks

[Hold J at game speed with sound](../../Aerfall-Xich-Nguyet-J.mp4) · [Two angles at half speed, without effects](../../Aerfall-Xich-Nguyet-J-2-goc-0.5x.mp4)

On hits three and eight, the high crescent leaves first. The low one cuts across the target. Both are free at 0.318 s when they change hands. The catches land at 0.545 and 0.685 s on the move clock, about 122 ms apart at full Momentum. Tap J at contact to queue the next attack. On hit four, the wheel stays closed through contact at 0.411 s. These three moves add a combined 0.805 s to the nine-hit string before haste.

From 1.5 m in training, the largest single-frame turn of either crescent at 60 Hz dropped from 119° to 40° on the ground exchange and from 134° to 34° in the air. [The 120 Hz check](weight.mjs) tracks rotation, edge contact and how much of each crescent faces the camera after the ground catch. [Anatomy](anatomy.mjs) checks the full string for blade crossings and body contact.

## Orbit Breaker

The normal-speed video opens with E on the ground, then shows J into an aerial E and a cancel into F. The silent comparison lines up the two recordings at the E input. The old move is on the left.

| Move clock | Blade and contact |
| --- | --- |
| 0.085–0.716 s | The left blade loops high. Its rim crosses the target at 0.26 and 0.55 s. |
| 0.665–1.334 s | The right blade scoops low. It crosses at 0.84 and 1.13 s and docks in the left grip. |
| 1.334–1.408 s | The latch sounds and the blades hold together for 74 ms. Both trails fold away. |
| 1.408–1.89 s | The left shoulder drives the closed wheel into the fifth hit at 1.54 s. The blades separate at 1.605 s. |

Each hit opens a 103 ms window to switch to a skill or dodge. F can take the assembled wheel straight to the feet. Shorter steps keep the rider to one side of the dummy. Momentum credits the sweep and horizontal travel, excluding the extra descent into the final hit.

At 120 Hz from 1.5 m with no steering, [the rig check](weight.mjs) samples the midpoint of each cutting edge over the whole move. Peak speed fell from 161.11 to 49.73 m/s and the 95th percentile fell from 102.35 to 27.44 m/s. At the five hit markers the nearest sampled point on the steel came within 0.005, 0.004, 0.005, 0.003 and 0.228 m of the training dummy’s vertical axis. The previous closing strike missed that axis by 1.51 m. These distances measure the mesh separately from the combat hit volume.

| Unpaused Chrome playback of E | FPS | 95th percentile | Peak draw calls | Peak effects calls |
| --- | ---: | ---: | ---: | ---: |
| Desktop, 1440 × 810 | 60.00 | 16.7 ms | 48 | 2 |
| Desktop, bloom off | 60.00 | 16.7 ms | 45 | 2 |
| Touch emulation, reduced motion, bloom off, 844 × 390 | 60.00 | 16.8 ms | 45 | 2 |

With bloom on, the desktop started at 46 draw calls and zero effects calls. The peak of 48 includes one draw for the trail and one for contact. All three takes recorded five hits for 2,808 damage and 13 sound cues. Each returned to zero effects calls with 119 geometries and 25 textures. The longer desktop run matched all 26 earlier damage values for a total of 26,605 with 88 sound cues. Browser frame intervals were measured on a Mac. Phone hardware and GPU times remain unmeasured.

The [anatomy checks](anatomy.mjs) sampled E, transitions, pursuit and the airborne combo across 4,641 frames at 30, 60 and 120 Hz. At 60 Hz a separate run switched to F, Q, dodge and R after each of the five hits. All 20 cancels registered and the 2,530 samples passed the body and blade intersection checks.

## Camera checks

The default camera holds its horizontal heading during the crossover, flight, roll, dive, pursuit and ultimate. Manual look stays available. While locked, it gently reacquires after a 0.62 s delay. The camera follows the board’s altitude with the roll arc removed. On **P → Reduce camera motion**, the eclipse uses a single wide view.

[The repeatable test](camera.mjs) holds target lock at 60 Hz with no mouse input. The F route climbs, strafes both ways, fires, rolls, accelerates and dives. Angles below sum absolute frame changes, including camera cuts and impact shake. Roll is the peak tilt of the horizon.

| Move | Horizontal before → after | Vertical before → after | Final roll |
| --- | ---: | ---: | ---: |
| E | 370.49° → 0.59° | 10.82° → 0.59° | 0° |
| F | 247.70° → 0.34° | 40.62° → 13.57° | 0° |
| R | 864.46° → 0.81° | 304.64° → 24.76° | 0° |

The rider's hips stayed in frame throughout E and F. The default R cuts to the edge hitting the ground for about one second, cropping the rider. The wide view kept the rider in frame during all three tests. Free aim, terrain, boss sequences and manually turning the camera can produce other angles.

## Xích Nguyệt effects

- The [blade trail](../../src/lunarch/trail.js) uses [folded steel plates](../../src/lunarch/pinions.js) with notched tips and crescent inlays. They spread along the recent blade path and retract as the edge slows. E lights only the casting blade and uses at most one fan at a time. Its history spans 123 ms on a throw and 140 ms on the closing strike, before haste. The fan holds up to seven plates on desktop, five on touch and three with reduced motion. On impact, a short spray of gold leaf leaves the contact point. Only the fifth hit triggers local distortion, which reduced motion disables. J, Q and the R pursuit share the smaller fan. A weapon change, teleport or new move clears the history.
- **[Gravity Waltz](../../src/lunarch/waltz.js)** locks the two blades into a wingless disc. A narrow trail follows takeoff and plunge. Light runs along the forged rim while the rider accelerates. Each shot matches the original three tapered octahedra from `53c8eac`, with one ivory point and two ruby sections aligned with velocity. The plunge cuts the ground at 0.56 s and again 18 ms later. Both marks cool within 0.4 s.
- In **[The Sky Has Fallen](../../src/lunarch/eclipse.js)** the moon forms at 5.06 s. The first cut crosses at 8.40 s and opens at 8.86 s. Hairline cracks trace the boundaries of [solid fragments](../../src/lunarch/fracture.js). At 10.38 s the lower rim strikes the ground and the pieces break away to both sides. [Stone flakes and hot metal](../../src/lunarch/impact.js) lift from the fault. The terrain scar cools for up to 4.69 s.

The effects reuse Aerfall’s opaque depth texture, half-float HDR target, selective bloom (threshold 1.05, strength 0.34), local impact distortion and shared noise atlas. They add no lights or render passes. Desktop draws 290 moon fragments and 106 ground flakes. Touch draws 132 fragments and 49 flakes with a single sample per pixel. Reduced motion keeps the wide camera, skips the flash of contrast and limits flying fragments. The near gate stays hidden until that camera clears it at 11.88 s.

### Earlier motion measurements

Run `node qa/lunarch/weight.mjs` with Vite listening on port 5286. In training, Liora starts 1.5 m from the dummy and holds J. Samples use the first simulation step crossing each damage marker at 120 Hz. Hip travel excludes launch height. These are motion measurements. Damage, combo windows and cooldowns are unchanged.

| Ground hit | Edge speed before → after | Vertical hip travel before → after |
| --- | ---: | ---: |
| First | 14.95 → 24.29 m/s | 93 → 179 mm |
| Second | 11.72 → 25.15 m/s | 117 → 169 mm |

The full rig suite checked 2,038 frames at 30 Hz, 4,064 at 60 Hz and 8,118 at 120 Hz. A separate test transforms the forged vertices into world space at impact to check the steel reaches the floor.

### Earlier playback before the Orbit Breaker update

| Unpaused Chrome playback | FPS | 95th percentile | Draw calls at rest → peak | Peak effects calls |
| --- | ---: | ---: | ---: | ---: |
| Training, 1440 × 810 | 60.00 | 16.7 ms | 46 → 52 | 8 |
| Training, bloom off | 60.00 | 16.7 ms | 46 → 49 | 8 |
| Touch emulation, reduced motion, bloom off, 844 × 390 | 60.00 | 16.7 ms | 46 → 50 | 6 |

The desktop runs with and without bloom matched the earlier take at 26 contacts, 26,605 damage and 88 sound cues. The last hit and fracture cue fired together at 10.383 s on the move clock. The 186 grip samples stayed within 0.1 mm of the palm sockets. All three runs returned to zero effects calls once the cut cooled. Across four more casts in one session, each recharge ended with 118 geometries, 25 textures, 165 scene nodes and zero effects calls. Frame intervals measure Chrome on a Mac. The touch run uses emulation and does not measure phone performance.

## Earlier build · [playback measurements](results.json)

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

[The pose tracks](../../src/lunarch/pose.js), [blade geometry](../../src/lunarch/blade.js) and [rig](../../src/lunarch/rig.js) animate two persistent halves. [Effects](../../src/lunarch/fx.js) sample their edges and reuse preallocated geometry for steel facets, projectiles and the fractured moon. [Move timings](../../src/lunarch/moves.js) control damage and sound. [Generation](../../work/sound/lunarch/generate.py) used Stable Audio 3 Medium locally with MLX, same-l, eight steps and seeds 741682–741696. [Editing](../../work/sound/lunarch/mix.py) produced 15 stereo 32 kHz PCM samples in `public/sfx/ln_*.wav`.

From the project root, start Vite with `npm run dev -- --port 5286 --strictPort`. In a second terminal run the following commands. Output goes to `work/record/lunarch`.

```sh
npm test
node qa/lunarch/camera.mjs
node qa/lunarch/weight.mjs
for HZ in 30 60 120; do HZ=$HZ SAMPLE=e,cancel,rideEnd,combo,chase TAKE=orbit-rig node qa/lunarch/anatomy.mjs; done
HZ=60 SAMPLE=interrupts TAKE=orbit-cancels node qa/lunarch/anatomy.mjs
ORBIT=1 TAKE=orbit node qa/lunarch/live.mjs
ORBIT=1 NOBLOOM=1 TAKE=orbit-flat node qa/lunarch/live.mjs
ORBIT=1 NOBLOOM=1 QUIET=1 TOUCH=1 TAKE=orbit-touch node qa/lunarch/live.mjs
TAKE=training node qa/lunarch/live.mjs
TAKE=no-bloom NOBLOOM=1 node qa/lunarch/live.mjs
TAKE=touch TOUCH=1 QUIET=1 NOBLOOM=1 node qa/lunarch/live.mjs
TAKE=rift MODE=rift node qa/lunarch/live.mjs
TAKE=expeditions MODE=expeditions node qa/lunarch/live.mjs
node qa/lunarch/venues.mjs
node qa/lunarch/repeat.mjs
npm run offline
AERFALL_ONLY=1 node qa/lunarch/offline.mjs
mkdir -p work/record/lunarch/checkbuild
CAPTURES=work/record/lunarch/checkbuild/ npm run checkbuild
```
