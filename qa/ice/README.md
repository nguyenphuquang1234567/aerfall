# Ice Queen · The Mirror Sea

Open [Aerfall-Ice-Queen.html](../../Aerfall-Ice-Queen.html) with the main Aerfall page and its asset scripts alongside it, or choose **Ice Queen** in Boss Rift. Normal uses the standard 110,000 boss HP, 18,640 player HP and gates at 68% and 34%. Players can interrupt ordinary casts by breaking her guard. Each ultimate locks the player's R, with free movement after the opening portrait.

## Attack guide

Times are seconds from cast start. The floor and hit tests read the same oriented footprints. A second warning can appear after the first locks. Existing warnings stay put. Each impact deals damage at most once, including overlapping marks.

| Cast | Impacts | Reading the attack |
|---|---|---|
| Ivory Quiver | 1.02 · 1.72 · 2.53 | An ivory and gold fan banks into the first lane. The next two volleys split towards the last escape direction. Reverse or change lanes. |
| Winter’s Maw | 1.19 · 2.13 | Blue and violet teeth close around the first mark. The next pair cages the last position and the predicted exit. Cut across their short axes. |
| Glass Camellia | 1.08 · 1.96 · 3.04 | Three layers of lilac petals unfold. Bait the paired bloom to one side and leave room for the earlier flowers to reopen. |
| Continental Divide | 1.21 · 2.41 | A slanted shelf of lapis breaks upward. The next two shelves cross along the direction of travel. Run into a diagonal gap. |
| The Sea Remembers | 3.05 · 5.58 · 7.48 | A pleated, articulated whale breaches. A second vent locks at 4.62. Escape its landing, then cut across the new fracture at 6.59 before the flukes strike. |
| The Last Sunrise | 3.35 · 5.86 · 8.12 | Two clawed hands rise around a trapped amber sun. Dodge the palms, shelter inside either blue print, leave the crush and sidestep the final fissure that locks at 7.12. |

## Evidence

- [Encounter](match.json) records the live keyboard run, clock, sound triggers, frame times, GPU and draw counts. [Balance](balance.txt) counts hits in separate trials at a fixed start. Holding right took 9 of 16 beats. The controller using visible marks took zero. These are scripted checks. Human reaction times will vary.
- [Browser checks](checks.json) cover the 1280 × 720 desktop and 844 × 390 touch layout in Chrome on this Mac. Across 2,038 simulation frames per viewport, 14 tracked upper and lower limb segments varied by less than 0.001 mm. The check covers bone lengths and angular transitions. It cannot certify every sleeve or hair vertex. Idle in the controlled sample used 16 draws. The sampled peaks with boss effects were 21 desktop and 19 touch.
- [Cutaway](interrupt.json) verifies a player ultimate during the first wall. Spent peaks clear during the weapon shot. The second crossing returns with 0.83 seconds remaining after eight simulation frames. [Offline checks](offline.json) cover the selector and the direct launcher with network disabled.
- [Touch playback](touch-motion.json) runs each complete cast in real time with reduced motion and bloom disabled. This uses browser emulation on desktop hardware.

## Implementation and reproduction

The v2 Gentle GLB retains its skeleton and baked secondary motion. The game layers rotations onto freshly sampled poses. The visual layer uses depth-writing meshes, a shared procedural frost texture at 384 pixels on desktop or 256 on touch, soft depth-tested snow, the existing half-float bloom pipeline and local impact exposure. Touch skips reflected summons and reduces particles. [Stable Audio 3 Medium](../../work/sound/ice/generate.py) generated 15 stereo source clips with seeds 271209 through 271223. [Mix](../../work/sound/ice/mix.py) trims attacks, high-passes and crossfades the ambience loop.

Run from the repository root with npm dependencies installed. The live harness expects Chrome. Film and highlights use FFmpeg with H.264 and AAC.

```sh
npm test
npm run offline
node qa/ice/offline.mjs
npm run dev -- --host 127.0.0.1 --port 5197 --strictPort
```

In a separate terminal while Vite is running, use the following commands.

```sh
node qa/ice/balance.mjs
node qa/ice/audit.mjs
node qa/ice/interrupt.mjs
node qa/ice/touch.mjs
sh qa/ice/film.sh
node qa/ice/highlights.mjs
```
