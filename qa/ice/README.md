# Ice Queen · The Mirror Sea

Open [Aerfall-Ice-Queen.html](../../Aerfall-Ice-Queen.html) with the main Aerfall page and its asset scripts alongside it, or choose **Ice Queen** in Boss Rift. Normal uses the standard 110,000 boss HP, 18,640 player HP and gates at 68% and 34%. Players can interrupt ordinary casts by breaking her guard. Each ultimate locks the player's R, with free movement after the opening portrait.

See the [Hard guide](hard/README.md) for Palace of Mirrors, Winter Solstice, the three health gates and the practice launcher.

## Attack guide

Times are seconds from cast start. The floor and hit tests read the same oriented footprints. The marks lock when they appear. Each impact deals damage at most once, including overlapping marks.

| Cast | Impacts | Reading the attack |
|---|---|---|
| Ivory Quiver | 1.02 · 1.72 · 2.53 | The tips plant at the end of the warning, inside the rim. The second and third volleys fork toward the last escape direction. Reverse or change lanes. |
| Glacial Clap | 1.64 · 2.98 · 4.42 | Both palms bracket the player. Leave the rectangle through a long edge before the hands meet. The next two locks read the last escape. |
| Bullet Rain | 1.84 · 2.76 · 3.58 · 4.40 · 5.18 · 5.96 · 7.04 | Cross the short width of the warning. Salvos two, four and six leave a gap between two curtains. Leave both strips of the last cross. |
| Continental Divide | 1.21 · 2.41 | Cross the first fracture. When the two red lines cross, run diagonally between them. |
| Cathedral of Rime | 6.84 · 7.97 · 8.97 · 9.95 · 11.90 · 13.01 · 14.12 | Follow the silver opening four times. Bait the sword, get away from its centre and move between its spokes. Move one more wedge when the spokes rotate. Hold the last aisle until 14.46 s. |
| Crown of the Ice Dragon | 9.57 · 10.95 · 12.35 · 14.13 · 15.68 · 16.99 · 18.34 · 20.06 | Bait three targeted breaths, sidestep two airborne sweeps, then change direction for the rapid pair. The last breath reopens the last two sites. Stay clear until 21.02 when the red boundary fades. |

## Staging

- **Glacial Clap** lasts 5.53 seconds. At each lock two mirrored [ice hands](../../src/ice/maw.js) form around the player. The hands accelerate over the last 286 ms of travel, with fingers extended before contact. Both palms strike flush at the locked midpoint and hold for 96 ms. The queen matches the contact with both hands, then releases as the ice breaks. The impact hits the entire marked strip once. Each forearm breaks into long facets and the hands shed smaller chips. The camera follows the midpoint of the retreat without changing the controls.
- **Bullet Rain** lasts 8.14 seconds. The queen keeps her knees close and one heel slightly back as she lifts her right arm, tracing a [snowflake seal](../../src/ice/rain.js) above the wrist. Each dart has an individual starting height, pitch, length and wind trail. The tips plant inside the marked lanes. A crossing resolves as one attack. A guard break cancels subsequent volleys. The phase deck keeps the internal slots `maw` and `bloom` for the two replacements.
- **Continental Divide** lasts 3.47 seconds. The queen closes her hand, the lake splits and seven uneven outcrops rise along each marked fault. The prisms are 64% taller and 51% wider at their widest cross section than the previous version. Cut sapphire faces catch pale reflections under white tips. Powder and loose chips settle after the second strike. Foreground crystals sink along the camera sight line to keep the player visible. The timing, damage and footprint of both attacks are unchanged.
- **Cathedral of Rime** takes the first ultimate slot and keeps the replay key `ballet`. During the 5.55 s opening the queen loads one leg, rotates with one heel lifted and touches down on a ledge. The sky fractures behind a suspended [Gothic choir](../../src/ice/tracery.js). The queen banks from ledge to ledge. Each landing seals both sides of the next aisle. The safe width narrows from 3.08 to 2.34 world units. At 10.47 s the sword locks ahead of a moving player. The second set of spokes turns 30° around the same point. The final aisle stays dangerous outside the silver lines for 0.34 s. The sword returns to the queen's palm during recovery. The cast ends at 16.55 s.
- **Crown of the Ice Dragon** lasts 22.4 seconds. A snow crystal grows from the queen’s hand. The [dragon](../../src/ice/flight.js) follows one descending path from its head to its tail. It lands in a crouch, opens its wings, roars and lowers its head. Its hips lead the airborne turns, and the tail banks later. Movement resumes at 7.92 seconds, leaving 1.65 seconds before the first hit. The dragon can lead a running or circling player when each mark appears. Each footprint then stays fixed. A single breath splits just beyond the jaw and strikes 1, 2, 3, 1, 2, 2, 3 and 3 targets on the eight beats. Only the marked ice deals damage, once per beat. Flying frost and the stream above the lake are visual cues. The airborne passes reverse direction. The queen rises with her knees together and the other foot leading. She steers the dragon with alternating gestures. She moves independently of its path and does not push the player while airborne. The final crown and two repeat sites share one 0.96 second window. A hit, parry or dodge uses up that contact even if the player crosses into another site. The red edge and the instruction timer expire together. The dragon bows and dissolves.
- **Sound** uses 34 clips. The cathedral adds six stereo effects from Stable Audio 3 Medium running locally in MLX. The [prompts and seeds](../../work/sound/ice/spire.py) cover 644293–644298. The [mix](../../work/sound/ice/mix_spire.py) layers the glass impacts, toll, ascent, vault, blade and fractures with earlier ice takes. Glacial Clap and Bullet Rain use nine effects from the same model. The [generation script](../../work/sound/ice/tempest.py) records prompts and seeds 583727–583735. The [mix script](../../work/sound/ice/mix_tempest.py) trims attacks and layers the takes into 32 kHz WAVs. The older dragon and Continental Divide soundtracks retain the supplied reference audio.

### Turning and wrist movement

The [facing controller](../../src/ice/facing.js) advances on the encounter clock. The eyes and head track the player ahead of the shoulders and hips. On a larger turn, the [actor](../../src/ice/actor.js) shifts weight to the planted boot and solves both knees while the other foot steps around. Hair, sleeves and skirt panels settle after the turn. The cast and its marks keep their own targeting rules. Select **Quay theo người chơi** in the [offline viewer](../../work/icequeen-viewer/IceQueen-Anim-Viewer.html) to scrub a strafe and reversal without effects.

The [glove binding](../../work/IceQueen/boss/wrists.mjs) distributes the sleeve roll over three additional joints on each forearm. In the sword return the hand rotates through more than a half-turn relative to the sleeve. The bake follows the continuous angle through that turn. The original sleeve, fingers and painted textures are retained. Run the full packer when changing the binding.

### Cathedral of Rime animation

The [cast](../../work/IceQueen/boss/phrase.mjs) is the second clip in `public/assets/icequeen.glb`. It has 994 samples at 60 Hz including the endpoint at 16.55 s. The head spots the next landing, the shoulders turn ahead of the pelvis and the wrists follow the elbows. The free leg changes twice. The [bake](../../work/IceQueen/boss/rime.mjs) measures the skinned soles and pins the supporting toe while the body turns above it. Horizontal travel stays with the encounter so the same animation works from different places and facing directions.

The [knee shapes](../../work/IceQueen/boss/knees.mjs) restore joint volume according to each shin's swing during playback. Both the game and the viewer use the same two corrective targets. Changes to the knee shapes require the full packer. During the sword return the elbow directs the forearm roll. The cuff hangs separately and the palm faces up while the sword forms.

The [cloth and hair solver](../../work/IceQueen/boss/drape.mjs) simulates seven back locks, two front locks, twelve linked skirt panels and two sleeves in arena space. The roots follow the head, waist and forearms. Neighbouring locks can slide apart. Bend limits follow the curve of each lock and the tips settle later than the roots. The tips respond to acceleration, gravity, air resistance and the impulse of the sword. The solver uses joint limits and body capsules. The game and offline viewer both sample the baked result by cast time, including during a freeze or seek.

To adjust just the first ultimate, run these commands from the repository root. The full model packer also runs the bake.

```sh
node work/IceQueen/boss/rime.mjs
node work/icequeen-viewer/build.mjs
npm run offline
```

### Rendering

The [flight curve](../../src/ice/ascent.js) drives the queen, the foot ledges and the [trailing frost](../../src/ice/cathedral.js). The fabric of the wake samples earlier points on the curve and fits its width to her direction of travel. The choir and sword use indexed 3D geometry. The windows share an instanced draw. The floor, windows and sword take their orientation and position from the same locked marks. The camera follows the centre of the cast during the lateral crossings so a change of direction keeps the movement controls steady.

The [ice shader](../../src/ice/fault.js) samples the opaque scene colour, depth and a shared cellular frost atlas for refraction, contact and internal facets. The [breath](../../src/ice/breath.js) leaves the jaw in pulses. The ray marcher samples the pressure when each gust left the throat, shades the rolling vapour and lets it drift toward the target after the jaw closes. Each returning site adds one smaller volume. Both forks take their origin from the main plume’s curved centre line. All three volumes share a density texture with the windblown powder and use 19 depth samples on desktop or 10 on touch. The long sweep and shorter repeat hits distribute the roots along the marked ellipse. The shader pulls overhanging points inward at the root and limits outer bevels to 98.6% of the ellipse radius. Vertical growth remains independent of footprint length. Each crystal fractures in place. The [lake shader](../../src/ice/lake.js) freezes the same oriented ellipse as the hit test and grows fine branches along its edges. The camera keeps the player visible through foreground effects.

Desktop uses a half-float target on supported hardware, four samples for the effects buffer and a 384 px frost atlas. The volume uses up to 19 samples per ray and a 64³ density texture. Touch uses up to ten samples, 32³ density, a 256 px atlas, simpler geometry and no dragon reflection. Both paths reuse the existing depth prepass, selective bloom at threshold 1.05 and strength 0.34, and local impact distortion. Added render passes and dynamic lights are both zero. Reduced motion holds the wider view during the summon, lowers flashes and spray density and skips impact distortion.

## Ice Queen portraits

The game keeps the three sRGB PNGs from the Gentle export at 4096 × 4096. The packer checks the original images and verifies triangle indices, vertex positions, normals, UVs, joint indices and weights after saving the fitted model. A separate greyscale vertex attribute approximates the original 18 mm Workbench cavity shading. The opaque pass tags the queen to preserve her painted colours through the scene grade. Hits and foreground effects can still briefly cover the character.

The Blender copy has 11 relative shape keys. [Portrait playback](../../src/ice/portrait.js) drives blinks, gaze, brows, lips and jaw from encounter time. The game adds the inside of the open mouth in the head shader. The original Gentle loop and Blender source remain unchanged.

To regenerate the Blender copy and the game asset, run the following from the project root with Blender on the path. The first command writes a separate Expressions file and temporary attributes under `work/record/ice-face`.

```sh
blender --factory-startup -b "work/IceQueen/physics/Ice Queen - Gentle.blend" --python-exit-code 1 -P work/IceQueen/boss/face.py
node work/IceQueen/boss/pack.mjs
node work/icequeen-viewer/build.mjs
npm run offline
```

With the development server running on port 5197, compare Blender frame 1 to the Three.js pipeline at the same orthographic projection. This removes the scenery and effects, resets all expression sliders and excludes the two outermost pixels of the silhouette. The mean absolute sRGB channel difference was 3.85/255 for the head and 4.78/255 for the whole character at 960 × 960. [Motion checks](portrait.mjs) exercise the intro, six casts, damage, guard break and idle. Set `VIDEO=1` for every frame of the close-up reel. Intro and ultimate samples use the original cameras.

```sh
blender --factory-startup -b "work/IceQueen/physics/Ice Queen - Gentle.blend" --python-exit-code 1 -P qa/ice/viewport.py
node qa/ice/color.mjs
node qa/ice/portrait.mjs
```

## Verification

[Dragon comparison](../../Aerfall-Ice-Queen-Breath-Compare.mp4) follows the same evasive route before and after the change. At 8.24 s and 9.99 s the two old sites also receive a jet. [Overhead](../../Aerfall-Ice-Queen-Breath-Overhead.mp4) uses a circling player. Both clips use a fixed 60 Hz clock. [Full cast](../../Aerfall-Ice-Queen-Dragon.mp4) runs in real time with the game camera and sound.

[Turning and wrists](../../Aerfall-Ice-Queen-Turn-Wrist.mp4) compares the same player path with a fixed camera, then shows the right wrist from 7.2 s onward. The left side shows the previous build. At 8.53 s the cast reaches 15.07 s, the point of greatest compression in the old glove.

[Joint and hair close-ups](../../Aerfall-Ice-Queen-Ulti1-Detail.mp4) show both knees at half speed, followed by the wrist at 5.7 s and the hair at normal speed from 10.1 s. The left panel shows the earlier knee and hair animation.

[Before and after](../../Aerfall-Ice-Queen-Ulti1-Compare.mp4) plays both casts without effects at normal speed. The first pass faces the queen. At 16.55 s the camera switches to a rear view and the cast repeats.

[Cathedral of Rime in combat](../../Aerfall-Ice-Queen-Cathedral.mp4) shows the live camera and HUD. The [1080p close-ups](../../Aerfall-Ice-Queen-Cathedral-Close.mp4) use the same cast at a fixed 60 Hz with alternate camera positions and the 32 in-game effect cues rendered separately. The [two-angle pose reel](../../Aerfall-Ice-Queen-Pose.mp4) shows the first ultimate, Glacial Clap, Bullet Rain and Crown of the Ice Dragon in the [animation viewer](../../work/icequeen-viewer/IceQueen-Anim-Viewer.html) without combat effects. Inspect the knee fold at 1.08 s, the bank at 7.47 s and the open palm at 15.64 s.

[Bullet Rain, Glacial Clap and the dragon](../../Aerfall-Ice-Queen-Tempest.mp4) are excerpts from one [uninterrupted fight](../../Aerfall-Ice-Queen.mp4) in Chrome. The scripted Nightbloom player used keyboard inputs on Normal, defeating the queen with 15,790 HP left. The 720p capture includes the game’s stereo output.

| Cast | Mean FPS on M4 Pro | Peak total draws | Peak effects draws | Peak triangles |
|---|---:|---:|---:|---:|
| Glacial Clap | 60.00 | 31 | 15 | 384,249 |
| Bullet Rain | 60.00 | 26 | 10 | 203,334 |
| Continental Divide | 60.00 | 28 | 13 | 384,249 |
| Cathedral of Rime | 60.00 | 25 | 10 | 326,774 |
| Crown of the Ice Dragon | 60.00 | 28 | 13 | 730,099 |

The [match report](match.json) includes player attacks and trails. All 83 timed effects and hits across the first appearance of each cast in the table fired within 16.6 ms of their simulation times. Audio output latency depends on the device. The motion sheets show [palms](maw-motion.jpg), [rain](bloom-motion.jpg), [the fault](calve-motion.jpg), [Cathedral of Rime](ballet-motion.jpg) and [the dragon](wyrm-motion.jpg).

- [Geometry readback](geometry.json) checks 850,266 vertex samples across 17 frozen patches on each of two quality settings. It runs the actual vertex shader with transform feedback during growth and at full height. Maximum normalized radius was 0.9860. The central spire reached 6.33 world units. Another 839,088 vertex samples check contact at the heel of each palm, across the knuckles and along each extended finger on all three strikes. The test checks again five frames later and rejects any vertices crossing the midpoint. The checks also cover the queen’s wrist separation and the grounded dart tips in each volley.
- [Dragon motion](flight.json) covers five paths of 1,344 frames at 60 Hz. The largest joint step during the entrance was 6.22°. The head stayed within 4.23° per frame during attacks. [Placement](summons.json) checks 851 measurements including the mouth socket, branch origins, all 17 endpoints, floor, windows, ledges, sword and outcrops across three placements. Airborne powder and loose chips carry no damage.
- [Balance](balance.txt) compares movement strategies from one starting point. Constant circling took two of three claps, six of seven volleys, six of seven cathedral hits and seven of eight breaths. Steering by visible marks cleared all six attacks on foot with all 12 kits. The [position sweep](positions.mjs) checked 192 Nightbloom configurations each for Glacial Clap, Bullet Rain and both ultimates. Human reaction times will vary.
- [Pose measurements](drape.json) track the spine, neck, head, locks, cuffs and long panels at 60 Hz. The soles were within 0.86 mm of the target height on all six ledges. From 14.73 to 16.02 s the supporting toe moved less than 1 mm horizontally. Rendering the same instant twice preserved all bone matrices. During a separate grounded turn the planted toe moved at most 0.16 mm. Sampling 14 unique vertices around each wrist over the entire first ultimate, the minimum root mean square radius relative to the bind pose was 98.6% on the left and 98.9% on the right. The test also measures the thickness of the bent knees in four poses, separation of neighbouring hair tips, the palm direction under the sword and axial wrist twist through recovery.
- [Browser checks](checks.json) cover 1280 × 720 desktop and 844 × 390 touch emulation. They verify sound loading, bone lengths, knee spacing and heel lift in the tilted body frame during all three airborne attacks, recovery and reset. [Touch playback](touch-motion.json) uses reduced motion and bloom off on desktop hardware. [Interruption](interrupt.json) checks that the player’s special clears spent crystals and leaves the next crossing visible. [Offline checks](offline.json) cover the selector and direct launcher with networking disabled.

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
node qa/ice/drape.mjs
node qa/ice/interrupt.mjs
node qa/ice/summons.mjs
node qa/ice/geometry.mjs
node qa/ice/flight.mjs
node qa/ice/touch.mjs
sh qa/ice/film.sh
node qa/ice/highlights.mjs
```
