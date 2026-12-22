# Vela · The Sea Above

[Play offline](../../Aerfall-Vela.html) · [Controls](../../README.md#vela--bow) · [Finale](../../Aerfall-Vela-Finale.mp4) · [Combo](../../Aerfall-Vela.mp4) · [Running shots](../../Aerfall-Vela-Run.mp4) · [Draw comparison](../../Aerfall-Vela-Shot.mp4) · [Stride comparison](../../Aerfall-Vela-Stride.mp4)

![Cetus dives between two waves at sunrise](daybreak.jpg)

## The line

Keep the opponent between Liora and the mooring to empower mobile shots. Crosswind trades the second strike for an early change of direction. Keelhaul turns the resulting triangle into an attack route. The same choice returns on a larger scale when Cetus pulls the sky bow. Catching that draw lets Liora leave the original axis without giving up her next hook.

The [simulation](../../src/vela/moves.js) stores the mooring in world coordinates. A target change rebases Liora and the camera while the pin stays behind. A gold line spans at least 5.6 m and passes within 1.16 m of the target, or 2.05 m for Vael. It expires after six seconds or breaks beyond 21 m. A missed ride moves Liora without swapping the endpoints. The first hook spends the stored bend on launch. Its hit arms a single return through the old contact point for 1.45 s. A sidestep can evade it. In [Expeditions](../../src/expedition/field.js) each step sweeps the resolved route against secondary enemies once per ride. A tree or wall catches the mooring at its near face. Moving behind cover cuts an exposed cable. A blocked vault stops at the obstacle and clears its temporary line.

## Motion and effects

The [pose tracks](../../src/vela/pose.js) carry hip compression, shoulder counter-rotation, draw-hand travel and glove roll. Two [arm solvers](../../src/vela/rig.js) run after the base pose blends. The left glove holds the grip. The right glove carries the moving nock until release. Both limb tips flex with the draw and the string vibrates after the glove opens. The shared foot solver keeps support points in world space, including during lateral shots.

During the run, Liora carries the bow low. The free arm swings from the shoulder with a delayed bend at the elbow. Ankle targets blend into the shooting stance over 120 ms. The left fingers wrap around the oval leather grip. At full draw the right wrist follows the arrow shaft to a point beside the jaw. On release the fingers relax and the glove trails back along the cheek as the string snaps forward.

![Liora draws to her cheek with bloom off](draw.jpg)

Times below are action seconds. Contact holds pause that clock except on the final dive. Cetus passes through the target at 3.66 s with no hitstop. The camera kick and gold flash mark contact. The four effects use the same depth-tested HDR stage, pooled ribbons and triangle batches, swept key light and optical impact pass. Bloom starts at 1.05 and mixes at 0.34. Desktop uses two samples for the opaque pass, touch uses one sample per pixel. The sea shader advects two phases of the shared flow atlas and softens foreground foam over the player. Reduced motion keeps a wider shot, disables the hard profile cut and camera roll, and preserves input timing.

| Move | Shape and value | Gather | Tell | Contact | Carry | Settle |
| --- | --- | --- | --- | --- | --- | --- |
| Sounding | Ink shaft, copper flukes, gold tip | Crouch and draw at 0.092 | Open the flukes at 0.233 | Embed at 0.357 | A wake runs to the anchor | 0.804, line stays |
| Crosswind | Navy seams, vermilion and ivory sailcloth, gold mast | Low pivot at 0.046 | Catch wind at 0.241 | Bell at 0.294 | Hook until 0.538 or land a second hit at 0.679 | Reef by 0.897, recover at 0.995 |
| Keelhaul | Twin dark outriggers, turquoise wake, pearl vanes | Fold at 0.096 | Release at 0.15 | Cross at 0.348 | Exchange ends, reach the far point at 0.562 | Fins disappear by 0.832, recover at 0.864 |
| The Sea Above | Prussian sea, gilded Cetus, hot ivory string | Profile draw through 1.19 | Breach and raise the arena bow | Catch from 2.615 to 3.18, release at 3.2, strike at 3.66 | Frame the tail against sunrise and rethread at 4.05 | Return to the arena by 5.18 |

### Daybreak

The last draw squeezes the ocean into a gold seam. The ocean stays blue as gold streaks fan out from the impact. Sunrise appears through the widening seam. One continuous height curve carries the snout through the target as the tail turns across the sun. Two [curling waves](../../src/vela/breakers.js) separate along the shot axis. The fins of 15 flying fish catch the light as the crests fall. Catch the second draw with J for a larger school of 23 and a powered return line. Two panned passes from the existing Stable Audio 3 recordings follow the fish.

Cetus, the fish, the moving wave surfaces and the spray are 3D. The [sky, distant hills and reflection](../../src/vela/sea.js) are shaded in screen space around the projected target. [Foam](../../src/vela/cloth.js) fades where it would obscure Liora, using the opaque depth so steering across the foreground leaves the distant crest intact. The sun fades back to the terrace while the new pin stays in play.

[No bloom](../../Aerfall-Vela-Finale-Ink.mp4) · [Touch landscape](../../Aerfall-Vela-Finale-Touch.mp4) · [Reduced motion portrait](../../Aerfall-Vela-Finale-Portrait.mp4)

![Liora banks the sail beside the anchor](sail.jpg)

## Provenance

- [Image prompts](../../work/art/vela.txt) and original ImageGen studies for the [bow](../../work/art/vela.png), [Cetus](../../work/art/vela-cetus.png) and [sea](../../work/art/vela-sea.png). The painting supplies the distant layer. The leviathan, recurve, cables and sail all move in 3D.
- Meshy T2.5 smart topology with N1 textures. The [bow request](../../work/meshy/vela-request.json) and [Cetus request](../../work/meshy/vela-cetus-request.json) cost 15 credits each. Repack the original GLBs with `node work/pack.mjs vela vela-cetus`. The game meshes contain 13,189 and 18,344 triangles respectively. A second instance of the flexing bow supplies the arena silhouette. A travelling spine wave, separate fin motion, bank, dive and depth erosion animate [Cetus](../../src/vela/leviathan.js).
- [Stable Audio 3 Medium](../../work/sound/vela/generate.py) on local MLX, SAME-L, eight steps, seeds 915741–915760 inclusive. Twenty stereo takes feed [16 game cues](../../work/sound/vela/mix.py) at 32 kHz. The second set adds blade air to the pass, a mallet to the hook bell, a pluck to the string and thunder to the dive. Bow recoil and bass accents also use the existing audio bus. Supply the optimized MLX checkout as the first argument to the generator. Existing takes are kept. Run the mixer with NumPy and SciPy installed.

## Reproduce

Use Chrome, Playwright and FFmpeg. Start Vite on the explicit dev port below. The standalone game reads nine sibling asset files. The Vite build uses relative paths and needs the whole dist directory. No publishing step is required.

```sh
npm test
npm run offline
npm run dev -- --port 5192 --strictPort
# In another shell
export BASE=http://127.0.0.1:5192/
node qa/vela/stride.mjs
node qa/vela/grip.mjs
for rate in 30 60 120; do HZ=$rate node qa/vela/draw.mjs draw-$rate; done
node qa/vela/measure.mjs
node qa/vela/verify.mjs
node qa/vela/field.mjs
node qa/vela/frames.mjs
TOUCH=1 QUIET=1 NOBLOOM=1 W=390 H=844 node qa/vela/frames.mjs quiet
sh qa/video.sh --vela-run
sh qa/video.sh --vela-finale
NOBLOOM=1 sh qa/video.sh --vela-finale
sh qa/video.sh --vela-finale --touch
QUIET=1 sh qa/video.sh --vela-finale --portrait
sh qa/video.sh --vela
sh qa/video.sh --vela --touch
sh qa/video.sh --vela --portrait
sh qa/video.sh --vela-duel
sh qa/video.sh --vela-clear
sh qa/video.sh --vela-field
node qa/kasane/arenas.mjs --vela
TOUCH=1 node qa/kasane/arenas.mjs --vela
mkdir -p work/record/vela/check
CAPTURES=work/record/vela/check/ npm run checkbuild
npm run preview -- --port 5193 --strictPort
# In another shell
BUILD=http://127.0.0.1:5193/ node qa/kasane/arenas.mjs --vela
BUILD=http://127.0.0.1:5193/ TOUCH=1 node qa/kasane/arenas.mjs --vela training rift
```

The frame harness fixes simulation time for repeatable pose and bloom comparisons. The input harness records unpaused Chrome frames and the game’s Web Audio output with no injected damage or cooldown changes. The shared arena harness drives the player-facing interface with browser networking disabled for the local file. It also checks that production pages expose no development hooks. Local movies and intermediate frames under work/record are ignored by Git.

## Motion and finale checks

- All 313 Node tests passed, including [22 Vela cases](../vela.test.js). The desktop training combo landed 13 hits for 30,771 damage with all 16 Vela cues. The standalone R with a catch landed twice for 10,364. The offline training combo with Q, E, F, F, R, catch, F, F dealt 26,152 on desktop and emulated touch.
- The [stride test](stride.mjs) measures the largest local elbow rotation between consecutive frames during steady running at 60 Hz. Compared with the original release it fell from 56.2° to 5.7° at 5.3 m/s and from 81.0° to 7.3° at 7.9 m/s. The test also checks turns and 54 transitions out of the run.
- The [grip test](grip.mjs) measures the deformed glove against the leather handle. Left wrist bend at rest fell from 65° to 12°. In the [three-shot chain](draw.mjs) the right forearm and shaft differed by 3.8°, 5.2° and 1.4° on the last drawn frame at 60 Hz. Draw, release and wrist checks passed at 30, 60 and 120 Hz.
- Across 4,222 rig samples the lowest limb tip was 23.2 cm above the training floor. The nock and glove coincided in 590 fully engaged samples. No invalid positions or batch overflows appeared. Replaying R after F produced matching camera, nock and geometry values at 2.84 s and 4.18 s (3,898 and 79,579 values). The upper body remained in frame across all 108 sampled views.
- Chrome on Apple M4 Pro recorded the desktop finale at approximately 60 fps. Daybreak reuses the HDR buffers, opaque depth and optical pulse. The flash is weaker during R and reduced motion suppresses the lens impulse. Touch uses a 44 × 17 grid per main wave with 55 spray samples per side, down from 68 × 26 and 86. The wave batch disappears after R. The bowstring and live pin remain visible.

| Training sample | Effect calls | Total calls | Triangles with arena | Geometries | Textures |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop idle | 1 | 47 | 677,352 | 99 | 24 |
| Desktop R peak | 5 | 50 | 698,784 | 99 | 24 |
| Desktop after R | 2 | 49 | 687,186 | 99 | 24 |
| Touch landscape R peak | 5 | 50 | 692,864 | 99 | 24 |
| Reduced motion portrait R peak | 5 | 47 | 673,538 | 99 | 24 |

Each peak is the maximum for that column over the cast. Touch and portrait captures use Chrome emulation. Physical phone performance remains unmeasured.

## Original release checks

The following results and older fight recordings predate the motion and Daybreak changes.

[Original measurements](metrics.json) · [Ilyra excerpt](../../Aerfall-Vela-Duel.mp4) · [Landscape](../../Aerfall-Vela-Touch.mp4) · [Portrait](../../Aerfall-Vela-Portrait.mp4)

- All 312 Node tests passed, including [21 Vela cases](../vela.test.js). The production preview, offline game and nine-style switch test passed. Training, Expeditions and six boss entrances loaded. The opening Q reduced each boss’s health. The title screen and training combo also passed on emulated touch with browser networking disabled.
- The live input sequence landed 13 hits for 30,771 training damage on all three viewports. The trace includes both bending returns and the second draw. All 16 Vela sounds played on a running Web Audio context. Pause, mute and reset passed. The short Ilyra recording covers 36,912 damage, two incoming hits and a missed Crosswind during her transition. It ends before the fight is over.
- In the [full fight](../../Aerfall-Vela-Ilyra.mp4), Playwright read the current actions and Ilyra’s attack timings, then sent keyboard inputs in real time. The script cleared all three normal phases in 41.21 s of fight time, with 54 hits, one missed ride, 110,000 damage, and 10,540 HP remaining after Ilyra’s former final movement. This recording predates [One Last Bow](../rift/notes.md). The third Sea Above landed the final hit. The end screen appeared with the cable cleared. Browser timing can change the route and result.
- For the [Expeditions recording](../../Aerfall-Vela-Field.mp4) the script placed four creatures near the waystone and locked the hydra. All used live AI and ordinary health. Two local briarhogs joined. The clear dealt 44,770 damage across six enemies and left 16,950 HP. Nearby creatures can vary between runs. The profile shot hides the pack until the first release. The hit flash and scarf recoil use the player clock so they can fade while the enemy clock is paused.
- The separate [field test](field.mjs) immobilized four enemies. Changing the lock preserved the pin at (0, 101.04). Q and F dealt 8,877 combined to the primary and two creatures on the route, leaving the fourth unharmed. A forced lethal hit during E cleared the line and hid the bow. Liora returned with the bow and 18,640 HP. Q and F dealt zero across a tree. The vault stopped 0.1 mm short of contact and left no pin. After an injected 20-point hit the flash fell below 0.001 in the first second of R while enemy time stayed still.
- The rig run sampled 4,222 frames at 30, 60 and 120 Hz. The closest limb tip stayed 8.1 cm above the training floor. The right glove and string coincided in 490 fully engaged samples. The largest distance from either string fitting to a mesh vertex was 5.52 mm at rest or full draw. No invalid positions or buffer overflows were found. One string batch remains at idle. Switching to Viridia drops that count to zero.
- On replay after a different cast, all 3,898 sampled values in the camera, nock and goldwork matched. Across 108 checks at three distances on three viewports the tracked upper-body point stayed in frame. These samples cover a subset of possible camera obstructions. Bloom-off motion and reduced-motion portrait captures were also inspected.
- Chrome reported ANGLE Metal on an Apple M4 Pro. Peak training counts across all runs were 52 draw calls, 701,635 triangles including the arena, five effect calls, 98 geometries and 24 textures. The video capture rate ranged from 59.18 to 60.07 frames per second. Mobile runs used Chrome emulation on this Mac. Thermal load and frame times on a physical phone remain unmeasured.
- Vite emitted its large-chunk warning for the shared 4.52 MB minified game bundle. The offline build contains 468 resources. Only the ninth asset pack changed. Keep all nine beside the HTML files.
