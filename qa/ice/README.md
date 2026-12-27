# Ice Queen · The Mirror Sea

Open [Aerfall-Ice-Queen.html](../../Aerfall-Ice-Queen.html) with the main Aerfall page and its asset scripts alongside it, or choose **Ice Queen** in Boss Rift. Normal uses the standard 110,000 boss HP, 18,640 player HP and gates at 68% and 34%. Players can interrupt ordinary casts by breaking her guard. Each ultimate locks the player's R, with free movement after the opening portrait.

## Attack guide

Times are seconds from cast start. The floor and hit tests read the same oriented footprints. The marks lock when they appear. Each impact deals damage at most once, including overlapping marks.

| Cast | Impacts | Reading the attack |
|---|---|---|
| Ivory Quiver | 1.02 · 1.72 · 2.53 | The tips plant at the end of the warning, inside the rim. The second and third volleys fork toward the last escape direction. Reverse or change lanes. |
| Winter’s Maw | 1.19 · 2.13 | Blue and violet teeth close around the first mark. The next pair cages the last position and the predicted exit. Cut across their short axes. |
| Glass Camellia | 1.08 · 1.96 · 3.04 | Three layers of lilac petals unfold. Bait the paired bloom to one side and leave room for the earlier flowers to reopen. |
| Continental Divide | 1.21 · 2.41 | Cross the first fracture. When the two red lines cross, run diagonally between them. |
| Mirrorblade Ballet | 3.48 · 5.21 · 6.45 · 8.22 · 9.34 · 10.78 | The skaters cut twice, cross, retrace the first two paths in reverse order, then split into three. Leave space for the return strokes. |
| Crown of the Ice Dragon | 9.57 · 10.95 · 12.35 · 14.13 · 15.68 · 16.99 · 18.34 · 20.06 | Bait three targeted breaths, sidestep two airborne sweeps, then change direction for the rapid pair. The last breath also breaks the previous two landing sites. |

## Staging

- **Continental Divide** lasts 3.47 seconds. The queen closes her hand, the lake splits and seven uneven outcrops rise along each marked fault. The prisms are 64% taller and 51% wider at their widest cross section than the previous version. Cut sapphire faces catch pale reflections under white tips. Powder and loose chips settle after the second strike. Foreground crystals sink along the camera sight line to keep the player visible. The timing, damage and footprint of both attacks are unchanged.
- **Mirrorblade Ballet** lasts 12 seconds. Six framed reflections of the queen appear under the aurora. Movement resumes at 2.06 seconds. Blue and violet grooves follow the blades and one mirror breaks on each beat. The last crossing throws shards across the lake.
- **Crown of the Ice Dragon** lasts 22.4 seconds. A snow crystal grows from the queen’s hand. The dragon coils behind her, spreads its wings, roars and lowers its head. Movement resumes at 7.92 seconds, leaving 1.65 seconds before the first hit. The dragon can lead a running or circling player when each mark appears. Each footprint then stays fixed. Only the marked ice deals damage, once per beat. Flying frost and the stream above the lake are visual cues. The airborne passes reverse direction. On the final hit, a fan of ice rises at the new site and two old sites erupt again. The dragon bows and dissolves.
- **Sound** uses a 23-clip bank. The existing crystal break and dragon tracks came from the two supplied reference clips. Ten additional cues accompany the takeoff, airborne passes, quick shots, final breath and falling ice. The cast clock drives these cues and eight impact sounds.

### Rendering

The [ice shader](../../src/ice/fault.js) samples the opaque scene colour, depth and a shared cellular frost atlas for refraction, contact and internal facets. The [breath](../../src/ice/breath.js) traces a moving volume from the animated jaw to the locked site. Windblown powder shares its density texture. The [lake shader](../../src/ice/lake.js) freezes the same oriented ellipse as the hit test and grows fine branches along its edges. The camera keeps the player visible through foreground effects.

Desktop uses a half-float target on supported hardware, four samples for the effects buffer and a 384 px frost atlas. The volume uses 15 samples per ray and a 64³ density texture. Touch uses eight samples, 32³ density, a 256 px atlas, simpler geometry and no dragon reflection. Both paths reuse the existing depth prepass, selective bloom at threshold 1.05 and strength 0.34, and local impact distortion. Added render passes and dynamic lights are both zero. Reduced motion holds the wider view during the summon, lowers flashes and spray density and skips impact distortion.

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

[Continental Divide and the dragon](../../Aerfall-Ice-Queen-Divide-and-Dragon.mp4) and [both ultimates](../../Aerfall-Ice-Queen-Ultimates.mp4) come from one [continuous match](../../Aerfall-Ice-Queen.mp4). The scripted Nightbloom player used keyboard inputs on Normal in Chrome and won with 12,580 HP left. The 720p recording includes the stereo game output. The short edit stops after the second fracture as Liora starts her own special. The full match shows the cutaway and return.

| Cast | Mean FPS on M4 Pro | Peak total draws | Peak effects draws | Peak triangles |
|---|---:|---:|---:|---:|
| Continental Divide | 59.73 | 28 | 13 | 384,249 |
| Mirrorblade Ballet | 58.85 | 26 | 4 | 384,078 |
| Crown of the Ice Dragon | 59.12 | 25 | 10 | 634,352 |

Live maxima include player attacks and trails. The [match report](match.json) gives the GPU, intervals, selected takes, health and cue times. All 45 timed sound cues and impacts in the three highlighted casts triggered within 20.2 ms of their scheduled simulation times. Device latency varies. See the full sequences for [the fault](calve-motion.jpg), [the skaters](ballet-motion.jpg) and [the dragon](wyrm-motion.jpg).

- [Placement](summons.json) compares 222 rendered anchors with their expected positions across three placements, including two translated casts. Checks include the skaters, the jaw socket, the moving breath at impact, the frozen ground and the outcrops. The largest error was below 0.000001 world units. Flying fragments extend past the damage boundaries.
- [Balance](balance.txt) counts hits from a fixed start. Against the dragon, continuous circling took seven hits, repeated dashes took five, and steering in response to the current marks took zero. Ordinary movement cleared all six attacks with each of 12 kits. A [position sweep](positions.mjs) covered 192 configurations per ultimate with Nightbloom. Human reaction times will vary.
- [Browser checks](checks.json) cover desktop at 1280 × 720 and touch emulation at 844 × 390. The controlled samples used 16 draws at idle and peaked at 26 for both layouts. The effects pass rose from one to eight draws on desktop and seven on touch. The two ultimates ran for 720 and 1,344 simulation frames at 60 Hz. All 14 measured limb lengths varied by less than 0.001 mm. The measurements cover bone positions and rotations.
- Compare [the crossing](desktop-calve2.65.jpg) and [the sweep](desktop-wyrm14.18.jpg) with [bloom off on touch](touch-wyrm14.18-nobloom.jpg). [Touch playback](touch-motion.json) uses reduced motion and bloom off on desktop hardware. [Interruption](interrupt.json) checks that a player's special clears spent crystals and leaves the next crossing visible. [Offline checks](offline.json) cover the selector and direct launcher with networking disabled.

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
