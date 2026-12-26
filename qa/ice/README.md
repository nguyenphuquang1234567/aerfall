# Ice Queen · The Mirror Sea

Open [Aerfall-Ice-Queen.html](../../Aerfall-Ice-Queen.html) with the main Aerfall page and its asset scripts alongside it, or choose **Ice Queen** in Boss Rift. Normal uses the standard 110,000 boss HP, 18,640 player HP and gates at 68% and 34%. Players can interrupt ordinary casts by breaking her guard. Each ultimate locks the player's R, with free movement after the opening portrait.

## Attack guide

Times are seconds from cast start. The floor and hit tests read the same oriented footprints. A skater can replay a previous cut. The marks lock when they appear. Each impact deals damage at most once, including overlapping marks.

| Cast | Impacts | Reading the attack |
|---|---|---|
| Ivory Quiver | 1.02 · 1.72 · 2.53 | The tips plant at the end of the warning, inside the rim. The second and third volleys fork toward the last escape direction. Reverse or change lanes. |
| Winter’s Maw | 1.19 · 2.13 | Blue and violet teeth close around the first mark. The next pair cages the last position and the predicted exit. Cut across their short axes. |
| Glass Camellia | 1.08 · 1.96 · 3.04 | Three layers of lilac petals unfold. Bait the paired bloom to one side and leave room for the earlier flowers to reopen. |
| Continental Divide | 1.21 · 2.41 | A slanted shelf of lapis breaks upward. The next two shelves cross along the direction of travel. Run into a diagonal gap. |
| Mirrorblade Ballet | 3.48 · 5.21 · 6.45 · 8.22 · 9.34 · 10.78 | Leave the first curve. The second skater can predict a circular run. Escape both cuts at the crossing. The two cuts return in reverse order paired with fresh cuts. Slip between all three strokes in the finale. |
| The Thirteenth Hour | 4.05 · 5.55 · 6.97 · 8.31 · 9.57 · 10.86 | Take two steps onto blue. Run between the clock hands. Follow two shrinking blue tiles. Leave the last one before the clock falls. |

## Staging

Both moves last 12 seconds. The first tell restores movement and lasts at least 1.4 seconds. Reduced motion keeps the elevated view through the reveal and suppresses the local impact pulse. The field uses opaque depth, shared ice grain, soft snow, a half-float colour target and selective bloom. The touch layout omits reflected geometry and thins the scatter.

- **Mirrorblade Ballet** opens on a single quill at the queen's left hand. At 0.61 seconds the pinions spread from her upper spine. Two ice doubles rise as she turns. At 2.06 the first cut locks. The skaters score parabolas into the lake in sapphire, turquoise and pearl. Each path fractures after its skater crosses. The last fan breaks into falling quills at 10.78.
- **The Thirteenth Hour** opens on a miniature clock in her hand. At 0.84 seconds it rises and the towers turn upside down. At 2.32 the first safe diamond lights up against blue-black stained glass, amber windows and coral frost. The clock hands detach at 5.58. At 9.60 the refuge turns red. The dial strikes the ice at 10.86 and the spires sink below the surface.
- [Stable Audio 3 Medium](../../work/sound/ice/reprise.py) generated 17 new stereo takes with seeds 271259–271275. The game also uses ten of the [earlier takes](../../work/sound/ice/generate.py). [Mix](../../work/sound/ice/mix.py) trims the attacks, filters low rumble and crossfades the ambience. Playback follows simulation time, with the final clock impact layered under a delayed bell.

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

- [The live match](match.json) includes the selected takes, weapon input run, actual cue times, frame intervals, GPU, draw counts and health at each cast. [Both ultimates](../../Aerfall-Ice-Queen-Ultimates.mp4) come from the same continuous encounter. Contact sheets cover the full [ballet](ballet-motion.jpg) and [clock](midnight-motion.jpg).
- [Quiver geometry](rim.json) samples the in-game instanced vertices at 120 Hz from two starting positions. In 4,555,610 samples the maximum vertex radius was 13.001 m or less against a 13.5 m boundary. Compare the [fork warning](rim-oblique-lock.jpg) with the [impact](rim-oblique-impact.jpg). A separate test covers all five darts through 180 starting configurations.
- [Balance](balance.txt) counts hits on scripted movement from a fixed start. The controller sees only current floor marks. Ordinary movement cleared all six attacks on each of 12 kits. A separate [position sweep](positions.mjs) tests both attack orders from 192 starting configurations per ultimate using Nightbloom. Human reaction times will vary.
- [Browser checks](checks.json) cover 1280 × 720 desktop and 844 × 390 touch layouts. Both ultimates ran for 720 simulation frames at 60 Hz. Across all six attacks, the 14 measured arm and leg segments of the main rig varied by less than 0.001 mm. These tests measure bone lengths and angular changes. They cannot certify every sleeve or hair vertex. The controlled samples used 16 draws idle and peaked at 25 for each layout.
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
node qa/ice/touch.mjs
sh qa/ice/film.sh
node qa/ice/highlights.mjs
```
