# Ilyra · Browser encounter notes

[Full duel](http://127.0.0.1:5177/?mode=rift) · [Practice offline](../../Aerfall-Ilyra.html) · [Gameplay and live audio](../../Aerfall-Ilyra-One-Last-Bow.mp4) · [Choreography study](../../Aerfall-Ilyra-Conductor.mp4) · [Key frames](One-Last-Bow.jpg)

## One Last Bow

The title joins two gestures. Each cellist draws a bow across the strings. Ilyra takes her final bow in front of an emptying house. The player's path supplies the last two lines of music.

A tidal wall repeated Riptide. A collapsing nave drew attention back to the architecture in Cathedral of Echoes. A falling celestial body gave Ilyra little to do after launch. The missing musicians give each of her hands someone to conduct. Their disappearance gives the last pose a reason to linger.

| Cast time | Gesture and picture | Sound and playable response |
| --- | --- | --- |
| 0–2.24 s | Ilyra shuts her eyes behind the fan, snaps it and lifts her hand. The boxes sink. Seven masks rise in staggered pairs behind a principal cellist. | Wood, silk, water pressure and the first sustained strings. Player motion and cooldowns hold through the pickup. The camera returns 460 ms before the first mark. |
| 2.70–5.40 s | One foot steps out. Her weight crosses to the other side as she cues each half of the ensemble. Red manuscript strips lock under Liora at 2.70 and 4.20 s. | Panned taps cue the marks, followed by a scrape and one down-bow. Each gives 1.20 s to leave a 2.90 m strip. Hits at 3.90 and 5.40 s deal 2,040 and 2,260 on Normal. Perfect dodges work here. |
| 5.85–7.50 s | Ilyra lifts both fans. A shaft of gold isolates her as the velvet recedes into blue-black. Both strips return at their **original** positions, each 5.88 m across. | The crescendo cuts 110 ms before the chord. Run out of both strips. Jade text confirms clearance. |
| 7.50–7.86 s | The fans drop. A brief vermilion and ivory print marks the unison. Folded sheets peel up from the water and tear into individual pages. | The strings strike together over breaking timber and water. The union deals 5,820 once, including at the overlap or during dash invulnerability. |
| 7.86–10.00 s | Ilyra draws one foot back, bows with her hand at her breast and rises as the last mask sinks. The house returns. | A single cello survives the chord. Movement, looking around or attacking cancels the optional close-up. Recovery remains playable. |

Both difficulties reach this movement at 34% HP. Hard keeps its separate 51% Requiem gate. Standing still through all three attacks leaves 8,520 HP on Normal or 5,484 on Hard. A lethal hit clears the combat cast immediately and lets only the visuals finish. The remaining notes cannot hurt the player.

## Timing

The attack clock starts at the first gesture. Damage and contact audio use the same threshold crossings. A stopped simulation cannot fire a beat twice. The moving wave checks travel distance until the first contact. The other attacks sample the player's position at each beat. The shader marks the locked damage footprint on the stage. Foreground effects fade around Liora in screen space. The solid set and character meshes contribute depth for the translucent effects.

| Cast | Impacts in seconds | End | Motion and visual layers | Sound layers |
| --- | --- | ---: | --- | --- |
| Silk Reprise | 0.91, 1.58 | 2.49 | Shoulder windup, opposing fan cuts, carbon red silk edged in gold, falling quills and porcelain | Folding ribs, panned swishes and clapper |
| Crossed Strings | 1.21, 2.12 | 3.12 | Arms cross, pull apart and change axis. Vermilion and ivory wires converge, violet barbs rise and scarlet cracks follow the lanes | Tension, rush and glass |
| Falling Keys | 1.17, 1.81, 2.45 | 3.37 | Alternating hands, tracking circles, falling brass keys, violet fans of splinters and branching fractures | Three pitched chimes and stone impacts |
| Riptide | Release at 1.22 | 3.78 | Compression, open arms, a navy trough, rolling turquoise lip and trailing white foam. Crest travels 11 metres per second | Reversed swell, surf, clapper |
| Cathedral of Echoes | 2.60, 3.97, 5.32 | 6.97 | Alternating bell drops, wine and violet lancets, gilt rosettes, rising organ pipes and marble fractures | Organ chord, tuned tolls, fracture and bass |
| One Last Bow | 3.90, 5.40, 7.50 | 10.00 | Two recorded strokes return as a single chord under seven masked musicians | Baton, silk, cello, surf, full ensemble and a solo cello |

## Assets and scope

Ilyra is a new [concept](../../work/art/ilyra.png) and [Meshy rig](../../public/assets/ilyra.glb). The T2.5 request used the accepted 30,000-face target and N1 2K. The packed rig has 30,956 triangles. Model and rig used the approved 20 credits. [Job identifiers](../../work/meshy/tasks.json) are stored separately. The rig request enabled fingers. Each hand has one middle-finger chain. The original GLB stays intact. In the browser, the head carries a sculpted cheek, nose and chin surface, layered makeup, blinking amber eyes and swinging ruby earrings. Its material hides the original damaged face and the hands beyond the cuffs. Each replacement glove is a fixed five-digit grasp around a shared handle axis. The wrist follows the animated forearm. The fingers do not open separately. The fan silk opens independently around the brass pin. Attack poses, leg IK, fan folding and the camera run in Three.js. The raw Meshy walk and run clips are kept as source material.

[The new Stable Audio 3 Medium session](../../work/sound/ilyra/bow/generate.py) used local MLX inference with SAME-L, eight steps and seeds 938241–938254. Twelve of the fourteen stereo takes went into [the mix](../../work/sound/ilyra/bow/mix.py). The pressure and farewell takes replaced dive and alone. Eight 32 kHz stereo WAVs supply thirteen cues. A hit stop can re-anchor the long bed with a short crossfade without retriggering a stroke. Two different slices of the rosin recording answer each other. The ambience dips until the last page settles or the fight ends.

[Existing sounds](../../work/sound/ilyra/generate.py) keep their original seed numbers. The stage uses the [original skyline](../../work/art/nocturne.png) and the existing Ilyra model. The musicians, instruments, sleeves, score texture and pages are generated in Three.js.

## Rendering and timing

Five opaque instanced meshes carry seven sets of costumes, porcelain masks, cellos, bows and sleeves. The sleeve ends follow each cellist’s grip and the bow hair crosses the string segment at a fixed height. Gold trim remains readable against ink velvet when the environment light falls. Cyan water breaks around the lower silhouettes. A 512×288 desktop mirror pass draws just the musicians. Touch skips the mirror and uses simpler geometry, fewer loose leaves and a smaller score texture.

A periodic flow texture and a bar of drawn notation feed the floor and moving sheets. The translucent pass reads opaque depth to soften the edges where surf meets the floor. The spotlight integrates the visible length through a tilted water column. Liora and Ilyra have separate foreground masks. The final optical pulse uses the shared post pass and the existing HDR bloom threshold of 1.05 and strength of 0.34. Reduced motion keeps the wide view, omits the impact print, suppresses recoil and softens the rising score. The markings and damage stay the same with bloom off.

| Isolated sample | All draws | Effect draws | Triangles | Lit point lights |
| --- | ---: | ---: | ---: | ---: |
| Idle, both viewports | 41 | 1 | 386,598 | 0 |
| One Last Bow, desktop | 53 | 6 | 741,354 | 1 |
| One Last Bow, touch | 48 | 6 | 477,006 | 0 |

The budget check samples every fifth frame at 60 Hz. It includes both opaque passes on desktop. The live dodge peaked at 54 total draws and six effect draws. Testing used Chrome on this machine with desktop and emulated touch viewports. Physical phones remain untested.

## Full duel

In a second run from the regular menu, the [Vela controller](../vela/live.mjs) sent keyboard inputs in real time. The section began at 37,400 of Ilyra’s 110,000 HP. Liora evaded the first two notes, took the 5,820 unison hit and attacked during the bow. She kept the gameplay camera and won with 12,820 HP after 40.11 seconds of combat time. The 13 cues included a single unison. The continuous string bed crossfaded twice to track player hit stops. These run-specific values will vary with the timing of inputs.

## Repeatable checks

Run from the repository root. Browser capture tools use Vite at port 5177 and local Chrome.

- `npm test` covers hit timings at 24, 60 and 120 Hz, HP gates, lethal interruption, movement during the pickup and the playable recovery.
- `node qa/rift/duels.mjs` and `node qa/rift/duels.mjs --hard` simulate complete clears with all ten kits. The controller knows enemy timings, so these runs only test whether the encounter can be cleared.
- `node qa/rift/bow.mjs` records the unpaused keyboard dodge and stereo Web Audio output. It checks all thirteen starts, HP, the phase transition and browser errors. The practice link enters at the real phase gate. The recorder leaves the combat clock, HP and gameplay camera alone. Use `--portrait --hard --reduced` to stand still with touch emulation, reduced motion and bloom disabled.
- `node qa/rift/conductor.mjs` uses the preceding recording’s Web Audio mix. The separate 60 Hz camera study places Liora at the rim to keep the foreground clear. It checks both planted ankles, both sleeve ends and the bow/string contact for all seven players. Across 4,200 cellist samples, sleeve ends and string contact stayed within 0.01 mm of the intended anchors. The planted ankle drift stayed below 1 mm. It uses a review camera throughout. The gameplay clip shows the actual cuts.
- `node qa/rift/portrait.mjs` checks both grips. On One Last Bow the wrist moved at most 15.28° per 60 Hz step. The fan pivot and a second point on the handle stayed within 0.01 mm of the glove axis. These tests cannot detect every skin intersection.
- `node qa/rift/coverage.mjs --warnings` compares the GPU’s signed distance against gameplay at 360×360. Both viewport runs found zero missed samples across the three hits and both placements. One boundary pixel on the rotated second stroke fell outside the CPU mask.
- `node qa/rift/budget.mjs` checks draw counts, lights after reset, depth and WebGL errors. `node qa/rift/retry.mjs` covers target lock, pause, audio resume, reduced motion and retries after both outcomes.
- `npm run offline`, then `node qa/rift/offline.mjs`, `node qa/rift/bow.mjs --offline` and `node qa/rift/bow.mjs --offline --touch --hard` exercise the regular entrance and the new launcher with browser networking disabled.
