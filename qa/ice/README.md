# Ice Queen · The Mirror Sea

Open [Aerfall-Ice-Queen.html](../../Aerfall-Ice-Queen.html) with the main Aerfall page and its asset scripts alongside it, or choose **Ice Queen** in Boss Rift. Normal uses the standard 110,000 boss HP, 18,640 player HP and gates at 68% and 34%. Players can interrupt ordinary casts by breaking her guard. Each ultimate locks the player's R, with free movement after the opening portrait.

## Attack guide

Times are seconds from cast start. The floor and hit tests read the same oriented footprints. The marks lock when they appear. Each impact deals damage at most once, including overlapping marks.

| Cast | Impacts | Reading the attack |
|---|---|---|
| Ivory Quiver | 1.02 · 1.72 · 2.53 | The tips plant at the end of the warning, inside the rim. The second and third volleys fork toward the last escape direction. Reverse or change lanes. |
| Glacial Clap | 1.64 · 2.98 · 4.42 | Both palms bracket the player. Leave the rectangle through a long edge before the hands meet. The next two locks read the last escape. |
| Bullet Rain | 1.84 · 2.76 · 3.58 · 4.40 · 5.18 · 5.96 · 7.04 | Cross the short width of the warning. Salvos two, four and six leave a gap between two curtains. Leave both strips of the last cross. |
| Continental Divide | 1.21 · 2.41 | Cross the first fracture. When the two red lines cross, run diagonally between them. |
| Mirrorblade Ballet | 3.48 · 5.21 · 6.45 · 8.22 · 9.34 · 10.78 | The skaters cut twice, cross, retrace the first two paths in reverse order, then split into three. Leave space for the return strokes. |
| Crown of the Ice Dragon | 9.57 · 10.95 · 12.35 · 14.13 · 15.68 · 16.99 · 18.34 · 20.06 | Bait three targeted breaths, sidestep two airborne sweeps, then change direction for the rapid pair. The last breath reopens the last two sites. Stay clear until 21.02 when the red boundary fades. |

## Staging

- **Glacial Clap** lasts 5.53 seconds. At each lock two mirrored [ice hands](../../src/ice/maw.js) form around the player. The hands accelerate over the last 286 ms of travel, with fingers extended before contact. Both palms strike flush at the locked midpoint and hold for 96 ms. The queen matches the contact with both hands, then releases as the ice breaks. The impact hits the entire marked strip once. Each forearm breaks into long facets and the hands shed smaller chips. The camera follows the midpoint of the retreat without changing the controls.
- **Bullet Rain** lasts 8.14 seconds. The queen keeps her knees close and one heel slightly back as she lifts her right arm, tracing a [snowflake seal](../../src/ice/rain.js) above the wrist. Each dart has an individual starting height, pitch, length and wind trail. The tips plant inside the marked lanes. A crossing resolves as one attack. A guard break cancels subsequent volleys. The phase deck keeps the internal slots `maw` and `bloom` for the two replacements.
- **Continental Divide** lasts 3.47 seconds. The queen closes her hand, the lake splits and seven uneven outcrops rise along each marked fault. The prisms are 64% taller and 51% wider at their widest cross section than the previous version. Cut sapphire faces catch pale reflections under white tips. Powder and loose chips settle after the second strike. Foreground crystals sink along the camera sight line to keep the player visible. The timing, damage and footprint of both attacks are unchanged.
- **Mirrorblade Ballet** lasts 12 seconds. Six framed reflections of the queen appear under the aurora. Movement resumes at 2.06 seconds. Blue and violet grooves follow the blades and one mirror breaks on each beat. The last crossing throws shards across the lake.
- **Crown of the Ice Dragon** lasts 22.4 seconds. A snow crystal grows from the queen’s hand. The [dragon](../../src/ice/flight.js) follows one descending path from its head to its tail. It lands in a crouch, opens its wings, roars and lowers its head. Its hips lead the airborne turns, and the tail banks later. Movement resumes at 7.92 seconds, leaving 1.65 seconds before the first hit. The dragon can lead a running or circling player when each mark appears. Each footprint then stays fixed. Only the marked ice deals damage, once per beat. Flying frost and the stream above the lake are visual cues. The airborne passes reverse direction. The queen rises with her knees together and the other foot leading. She steers the dragon with alternating gestures. She moves independently of its path and does not push the player while airborne. The final crown and two repeat sites share one 0.96 second window. A hit, parry or dodge uses up that contact even if the player crosses into another site. The red edge and the instruction timer expire together. The dragon bows and dissolves.
- **Sound** uses 32 clips. Nine original stereo effects for the new attacks use Stable Audio 3 Medium with the local MLX runner. The [generation script](../../work/sound/ice/tempest.py) records prompts and seeds 583727–583735. The [mix script](../../work/sound/ice/mix_tempest.py) trims attacks and layers the takes into 32 kHz WAVs. The older dragon and Continental Divide soundtracks retain the supplied reference audio.

### Rendering

The [ice shader](../../src/ice/fault.js) samples the opaque scene colour, depth and a shared cellular frost atlas for refraction, contact and internal facets. The [breath](../../src/ice/breath.js) leaves the jaw in pulses. The ray marcher samples the pressure when each gust left the throat, shades the rolling vapour and lets it drift toward the target after the jaw closes. Windblown powder shares its density texture. The long sweep and shorter repeat hits distribute the roots along the marked ellipse. The shader pulls overhanging points inward at the root and limits outer bevels to 98.6% of the ellipse radius. Vertical growth remains independent of footprint length. Each crystal fractures in place. The [lake shader](../../src/ice/lake.js) freezes the same oriented ellipse as the hit test and grows fine branches along its edges. The camera keeps the player visible through foreground effects.

Desktop uses a half-float target on supported hardware, four samples for the effects buffer and a 384 px frost atlas. The volume uses up to 19 samples per ray and a 64³ density texture. Touch uses up to ten samples, 32³ density, a 256 px atlas, simpler geometry and no dragon reflection. Both paths reuse the existing depth prepass, selective bloom at threshold 1.05 and strength 0.34, and local impact distortion. Added render passes and dynamic lights are both zero. Reduced motion holds the wider view during the summon, lowers flashes and spray density and skips impact distortion.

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

The [two-angle pose reel](../../Aerfall-Ice-Queen-Pose.mp4) shows the three casts in the [animation viewer](../../work/icequeen-viewer/IceQueen-Anim-Viewer.html) without combat effects. For a close inspection of the pleats, seek to 3.60 s in Bullet Rain or 10.80 s in Crown of the Ice Dragon in the viewer.

[Bullet Rain, Glacial Clap and the dragon](../../Aerfall-Ice-Queen-Tempest.mp4) are excerpts from one [uninterrupted fight](../../Aerfall-Ice-Queen.mp4) in Chrome. The scripted Nightbloom player used keyboard inputs on Normal, defeating the queen with 15,360 HP left. The 720p capture includes the game’s stereo output.

| Cast | Mean FPS on M4 Pro | Peak total draws | Peak effects draws | Peak triangles |
|---|---:|---:|---:|---:|
| Glacial Clap | 60.00 | 28 | 12 | 223,118 |
| Bullet Rain | 60.00 | 29 | 13 | 207,176 |
| Continental Divide | 60.00 | 28 | 13 | 384,249 |
| Mirrorblade Ballet | 60.00 | 26 | 4 | 383,992 |
| Crown of the Ice Dragon | 60.00 | 25 | 10 | 636,002 |

The [match report](match.json) includes player attacks and trails. All 75 scheduled sounds and impact cues across the first five casts listed above fired within 16.6 ms of their simulation times. Audio output latency depends on the device. The motion sheets show [palms](maw-motion.jpg), [rain](bloom-motion.jpg), [the fault](calve-motion.jpg), [skaters](ballet-motion.jpg) and [the dragon](wyrm-motion.jpg).

- [Geometry readback](geometry.json) checks 850,266 vertex samples across 17 frozen patches on each of two quality settings. It runs the actual vertex shader with transform feedback during growth and at full height. Maximum normalized radius was 0.9860. The central spire reached 6.33 world units. Another 839,088 vertex samples check contact at the heel of each palm, across the knuckles and along each extended finger on all three strikes. The test checks again five frames later and rejects any vertices crossing the midpoint. The checks also cover the queen’s wrist separation and the grounded dart tips in each volley.
- [Dragon motion](flight.json) covers five paths of 1,344 frames at 60 Hz. The largest joint step during the entrance was 6.22°. The head stayed within 4.23° per frame during attacks. [Placement](summons.json) checks 222 anchors including the mouth socket, endpoint, floor, skaters and outcrops across three placements. Airborne powder and loose chips carry no damage.
- [Balance](balance.txt) compares movement strategies from one starting point. Constant circling took two of three claps, six of seven volleys and seven of eight breaths. Steering by visible marks cleared all six attacks on foot with all 12 kits. The [position sweep](positions.mjs) checked 192 Nightbloom configurations each for Glacial Clap, Bullet Rain and both ultimates. Human reaction times will vary.
- [Browser checks](checks.json) cover 1280 × 720 desktop and 844 × 390 touch emulation. They verify sound loading, bone lengths, knee and heel spacing in flight, recovery and reset. [Touch playback](touch-motion.json) uses reduced motion and bloom off on desktop hardware. [Interruption](interrupt.json) checks that the player’s special clears spent crystals and leaves the next crossing visible. [Offline checks](offline.json) cover the selector and direct launcher with networking disabled.

## Reproduction

Run from the repository root with npm dependencies installed. The live harness expects Chrome. Film and highlights use FFmpeg with H.264 and AAC.

```sh
npm test
node work/icequeen-viewer/build.mjs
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
node qa/ice/geometry.mjs
node qa/ice/flight.mjs
node qa/ice/touch.mjs
sh qa/ice/film.sh
node qa/ice/highlights.mjs
```
