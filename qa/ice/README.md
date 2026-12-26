# Ice Queen · The Mirror Sea

Open [Aerfall-Ice-Queen.html](../../Aerfall-Ice-Queen.html) with the main Aerfall page and its asset scripts alongside it, or choose **Ice Queen** in Boss Rift. Normal uses the standard 110,000 boss HP, 18,640 player HP and gates at 68% and 34%. Players can interrupt ordinary casts by breaking her guard. Each ultimate locks the player's R, with free movement after the opening portrait.

## Attack guide

Times are seconds from cast start. The floor and hit tests read the same oriented footprints. The marks lock when they appear. Each impact deals damage at most once, including overlapping marks.

| Cast | Impacts | Reading the attack |
|---|---|---|
| Ivory Quiver | 1.02 · 1.72 · 2.53 | The tips plant at the end of the warning, inside the rim. The second and third volleys fork toward the last escape direction. Reverse or change lanes. |
| Winter’s Maw | 1.19 · 2.13 | Blue and violet teeth close around the first mark. The next pair cages the last position and the predicted exit. Cut across their short axes. |
| Glass Camellia | 1.08 · 1.96 · 3.04 | Three layers of lilac petals unfold. Bait the paired bloom to one side and leave room for the earlier flowers to reopen. |
| Continental Divide | 1.21 · 2.41 | A thin crack separates two rising faces of a glacier. The next pair of faults cross along the direction of travel. Turn diagonally into one of the four openings. |
| The Wyrm Below | 3.53 · 4.98 · 6.36 · 7.81 · 9.21 · 10.79 | Cross the short side of the jaw mark. Every bite from the third onward can reopen a previous hole. The third and fifth also lead a circling player. On the sixth, get clear of both old holes and the new bite. |
| Winter’s Last Orchard | 4.06 · 5.52 · 6.95 · 8.25 · 9.55 · 10.89 | Find blue ice between the pink petals. The first two sets have five and six blades. Two hooked blades cut across the lake, then three curve the other way. Step into a new opening for the last two sets of six and eight. |

## Staging

Both ultimates last 12 seconds. Movement resumes as the first tell locks at 2.08 or 2.31 seconds, leaving 1.45 or 1.75 seconds to react. The game keeps the internal keys `ballet` and `midnight` for saved practice links and the animation viewer.

- **Continental Divide** splits the lake along a shared fracture profile. Snow caps and bands of turquoise ice catch the light as both faces lift, tilt apart and subside. The first wall collapses before the crossing. Powder trails and a cracking glacier sound follow the split.
- **The Wyrm Below** starts on the queen’s left palm. A jade and ivory dragon unfolds behind her. A hinged jaw, gold whiskers, antlers and overlapping scales follow a 54-frame spine along a cubic spline. The second and fifth strikes skim the surface. The others dive. Each breach tears open two sheets of spray and leaves a dark scar. The final dive reopens two earlier scars.
- **Winter’s Last Orchard** opens on a small sword above the same palm. A silver tree grows and blooms behind the queen as the sky turns violet. Blades descend from the canopy and lodge in the centre of each curved petal. Frost flowers open around the points. On the last impact the tree sheds its crown and the lake returns to blue.
- [Stable Audio 3 Medium](../../work/sound/ice/winter.py) generated 11 stereo effects with seeds 273411 through 273421. [Mix](../../work/sound/ice/mix.py) trims the source takes. The 27-clip bank also uses 16 earlier effects. The game schedules the dive, fracture, branch, steel and impact cues on the cast clock.

### Rendering

The solids use the shared [indexed mesh builder and shader](../../src/ice/enamel.js). The material samples the opaque scene colour, depth and frost atlas for refraction, near-surface contact and cracks. It preserves the player silhouette through an obstructing summon. The effects pass shares the half-float target, selective bloom and the existing local impact distortion. There are no extra render passes or dynamic lights. Repeating shapes use pooled instances. Touch uses smaller meshes, fewer petals and droplets, a 256 px atlas and no reflection proxies. Reduced motion holds the wide view, lowers the flash and particle density and suppresses the local pulse.

## Ice Queen portraits

The game keeps the three sRGB PNGs from the Gentle export at 4096 × 4096. The packer checks all three against the source GLB, plus the triangle indices, vertex positions, normals, UVs, bones and weights. A separate greyscale vertex attribute approximates the original 18 mm Workbench cavity shading. The opaque pass tags the queen to preserve her painted colours through the scene grade. Hits and foreground effects can still briefly cover the character.

The Blender copy has 11 relative shape keys. [Portrait playback](../../src/ice/portrait.js) drives blinks, gaze, brows, lips and jaw from encounter time. The game adds the inside of the open mouth in the head shader. The skeleton, sleeves and hair keep their baked motion. The original Gentle file remains unchanged.

To regenerate the Blender copy and the game asset, run the following from the project root with Blender on the path. The first command writes a separate Expressions file and temporary attributes under `work/record/ice-face`.

```sh
blender --factory-startup -b "work/IceQueen/physics/Ice Queen - Gentle.blend" --python-exit-code 1 -P work/IceQueen/boss/face.py
node work/IceQueen/boss/pack.mjs
npm run offline
```

With the development server running on port 5197, compare Blender frame 1 to the Three.js pipeline at the same orthographic projection. This removes the scenery and effects, resets all expression sliders and excludes the two outermost pixels of the silhouette. The mean absolute sRGB channel difference was 3.85/255 for the head and 4.78/255 for the whole character at 960 × 960. [Motion checks](portrait.mjs) exercise the intro, six casts, damage, guard break and idle. Set `VIDEO=1` for every frame of the close-up reel. Intro and ultimate samples use the original cameras.

```sh
blender --factory-startup -b "work/IceQueen/physics/Ice Queen - Gentle.blend" --python-exit-code 1 -P qa/ice/viewport.py
node qa/ice/color.mjs
node qa/ice/portrait.mjs
```

## Verification

[Watch the three revised casts](../../Aerfall-Ice-Queen-Winter.mp4) in order of the wyrm, orchard and glacier. The footage comes from a continuous Normal match on Chrome with keyboard input from the test controller. The 720p capture includes the stereo output of the game. The controller ended the fight with 15,360 HP.

| Cast | Mean FPS on M4 Pro | Peak total draws | Peak effects draws | Peak triangles |
|---|---:|---:|---:|---:|
| The Wyrm Below | 60 | 23 | 8 | 378,667 |
| Winter’s Last Orchard | 60 | 20 | 5 | 709,756 |
| Continental Divide | 60 | 30 | 14 | 487,251 |

The live maxima include player attacks and their trails. Frame rates depend on the machine. The touch runs use desktop hardware.

- [Impact placement](summons.json) compares 138 rendered anchors against the floor marks across three placements, including two off-centre casts. The largest error was below 0.000001 world units. The check covers fault transforms, breach centres and blade positions at the moment of impact. Decorative plumes and petals extend past these centres.
- The recorded sound triggers for all 47 timed effects and impacts in the three highlighted casts occurred within 16.5 ms of their simulation cues. This measures game scheduling. Output-device latency is separate.

- [The live match](match.json) includes the selected takes, weapon input run, actual cue times, frame intervals, GPU, draw counts and health at each cast. [Both ultimates](../../Aerfall-Ice-Queen-Ultimates.mp4) come from the same continuous encounter. Contact sheets cover the full [wyrm](ballet-motion.jpg), [orchard](midnight-motion.jpg) and [glacier](calve-motion.jpg).
- [Quiver geometry](rim.json) samples the in-game instanced vertices at 120 Hz from two starting positions. In 4,555,610 samples the maximum vertex radius was 13.001 m or less against a 13.5 m boundary. Compare the [fork warning](rim-oblique-lock.jpg) with the [impact](rim-oblique-impact.jpg). A separate test covers all five darts through 180 starting configurations.
- [Balance](balance.txt) counts hits on scripted movement from a fixed start. The controller sees only current floor marks. Ordinary movement cleared all six attacks on each of 12 kits. A separate [position sweep](positions.mjs) tests both attack orders from 192 starting configurations per ultimate using Nightbloom. Human reaction times will vary.
- [Browser checks](checks.json) cover 1280 × 720 desktop and 844 × 390 touch layouts. Both ultimates ran for 720 simulation frames at 60 Hz. Across all six attacks, the 14 measured arm and leg segments of the main rig varied by less than 0.001 mm. These tests measure bone lengths and angular changes. They cannot certify every sleeve or hair vertex. The controlled samples used 16 draws idle and peaked at 20 for each layout.
- [Touch playback](touch-motion.json) runs all six moves in Chrome emulation on desktop hardware with reduced motion and bloom off. [Cutaway](interrupt.json) checks that the first wall stops affecting the screen while the weapon special plays. [Offline checks](offline.json) cover both the selector and direct launcher with networking disabled.

## Reproduction

Run from the repository root with npm dependencies installed. The live harness expects Chrome. Film and highlights use FFmpeg with H.264 and AAC.

```sh
npm test
npm run offline
node qa/ice/offline.mjs
npm run dev -- --host 127.0.0.1 --port 5197 --strictPort
```

In a separate terminal while Vite is running, use the following commands.

```sh
node qa/ice/rim.mjs
node qa/ice/positions.mjs
node qa/ice/balance.mjs
node qa/ice/audit.mjs
node qa/ice/interrupt.mjs
node qa/ice/summons.mjs
node qa/ice/touch.mjs
sh qa/ice/film.sh
node qa/ice/highlights.mjs
```
