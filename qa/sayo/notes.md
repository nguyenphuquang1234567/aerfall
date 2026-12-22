# Sayo · The Silent Eaves

[Watch An Alibi in Ink](../../Aerfall-Sayo-Alibi.mp4) · [Start at 34% HP](../../Aerfall-Sayo.html) · [Key frames](ink.jpg) · [Play in the dev build](http://127.0.0.1:5177/?mode=sayo) · [Full Nightbloom capture](../../Aerfall-Sayo.mp4) · [Opening](Sayo-Intro.mp4) · [24 frames](reel.jpg) · [Bloom comparison](bloom.jpg)

This third duel runs in Aerfall's Three.js web renderer. Its own controller, motion tracks, sky, stage, effects and warning shaders live under [src/sayo](../../src/sayo/). It shares the player, ten kits, hit stop, arena coordinates, guard, renderer and menu with the other rifts. The temple uses the project's mesh merging and curve helpers. Each mode loads only its own opponent.

## Art and motion

- [Original character sheet](../../work/art/sayo.png) and [painted skyline](../../work/art/eaves.png) have their prompts alongside. The angular bob, white side lock, black wrap and red obi echo the dark roofs, cold moon and vermilion banners. The model's two orbiting crescents track the wrists independently of finger curl. The rear silk has two deforming strips attached to the spine.
- Meshy [T3 Preview with Meshy 7 at 4K](../../work/meshy/t3/sayo-image-to-3d.json) produced the new body. The [rig request](../../work/meshy/t3/sayo-rigging.json) enabled both hands. The [fitted rig](../t3/notes.md) adds the two missing index chains. The [playable GLB](../../public/assets/sayo.glb) contains 48,056 triangles, 66 joints and a 4096 × 4096 colour map. The game draws eyes and lashes on the animated surface and times blinks to the encounter clock.
- The actor uses authored pose tracks, spherical direction interpolation, separate forearm roll, individual finger curves and two-bone foot placement. The arm weights were corrected around the elbow and wrist. The forward rush turns in flight. The exit camera picks a side away from Liora. The rear knee bends toward the roof while the front foot remains planted.
- The 8.4 s opening moves from the eaves to the summoning hand at 2.35 s, eyes at 3.68 s, a turning cut at 5.62 s, landing at 6.71 s and the shoulder view. Reduced motion uses a wider continuous introduction, drops roll and the wing reveal move, and suppresses local lens distortion.
- The backdrop and reflected sky are art-directed textures. The layered pagodas, lanterns, posts, balcony, nearest roof, silk banners, rain and attack silhouettes are scene geometry. Tile joints, wet highlights, splash rings and contact shadows are analytic surface shading. The haze uses animated mesh shells. There is no fluid simulation, full ray-traced reflection or skeletal cloth collision.

## Attack score

All timings are seconds of the encounter clock, which pauses for Liora’s ultimate. The floor, pose, moving contacts, environmental changes and impact audio advance from the active cast. One contact bit per hit prevents a persistent hazard damaging Liora every frame. A phase threshold limits damage until the relevant ultimate starts.

| Move | Geometry and sound | Timing and follow-through |
| --- | --- | --- |
| Red Afterimage | Compressed stance, trailing silk, black-red curved slash, paired silver crescents. Cloth whip, displaced air, cut, heel and snap. | Rush 0.84–1.14, flank cuts 2.02, exit 2.88. Grounded push-out is suspended during the pass. |
| Half-Light | Forward and reverse ink fans, flight feathers and slate shards. Breath, wing and two unequal strikes. | First arc 0.93, airborne pivot 1.37–1.84, settle 2.62. |
| Silken Prison | Raised threads along three seams with rotating clasps and converging strands. String tension, snap and splinter. | Threads live 1.39–2.35, central snap 3.02, release 3.68. |
| Broken Eave | Counter-rotating currents, twin falling moons, debris and a travelling water crest. Vault, wing, tile strike and fragments. | Lift 0.55, land 1.56, crest starts at radius 3.2 after 0.39 then travels at 9.2 units/s. Exit 3.91. |
| Ten Thousand Wings | Two wings unfold above the roof. Three moving fronts of folding birds, torn primaries and ink gather into a lateral collapse. Wind lifts the banners. Bird calls, storm, three flock rushes and a temple gong. | Front starts 1.87, 3.89, 5.91. Follow the 4.36-unit gap at 21 units/s of forward travel. The sides close at 8.16. Recovery ends at 9.38. |
| An Alibi in Ink | Sayo releases a folded nightjar, then folds the roof twice. Her shadow leaves the screen to deliver the killing stroke. | Cross to silver from 2.32 to 4.58. Switch sides from 4.75 to 7.02. Enter the black bird from 8.52 to 11.12. The guard check resolves at 13.00. |

## An Alibi in Ink

Sayo can show both hands when the cut lands. That was the reason to choose a shadow with independent timing. An ambush from another roof would read like Red Afterimage. A second flock would repeat Ten Thousand Wings. Here the two dangerous folds teach the player how the paper bird was made. The last safe patch of roof is the bird itself.

Open [the offline shortcut](../../Aerfall-Sayo.html) beside [Aerfall.html](../../Aerfall.html) and its nine asset files, or use [the dev shortcut](http://127.0.0.1:5177/?mode=sayo&opening=ink). Select any weapon and difficulty, then press **Enter**. The shortcut sets up the 34% gate and starts the regular duel there. The full encounter uses the same attack and can repeat it in the third watch.

| Time | What to watch | Control and sound |
| --- | --- | --- |
| 0–2.32 | The fingers close, Sayo opens her eyes and sends a red paper bird over her shoulder. Fourteen painted leaves open behind it. | The camera follows the hand, eyes and release. Input pauses for this shot. Dry paper, a small chime and a sliding wood cascade establish the scale. |
| 2.32–7.36 | Sayo and her print move together. Each weight shift pulls a pleat across the floor. The first side can reverse between casts. | Walk to silver, then switch. The UI confirms each safe crossing. Brush, paper and wood travel in stereo. The second strike has a different pitch and tail. |
| 7.36–8.52 | She closes her eyes and lowers her head. The print keeps moving, lifts clear of the screen and draws its own blade. | Input pauses again for the reveal. The paper tears free. Neither cutaway can deal damage. |
| 8.52–11.12 | The camera starts high enough to show the bird, then lowers with the blade. The shadow winds up while Sayo pinches her fingers together. | Walk inside the ink silhouette. The mix fades at 10.45. A single catch sounds at 10.56. The last quarter second is almost silent. |
| 11.12–13 | A brief woodcut frame marks contact. The two halves of each screen leaf separate along the cut. The bird returns to Sayo's hand, red after a clean defence and dark after a wound. | Steel, torn paper, a low wooden fracture and a single drop. Movement or an attack cancels the final close-up. |

The [combat score](../../src/sayo/alibi.js) supplies the three timings, the fold equation and the mirrored polygon used for both the ground shader and collision tests. The basis stays fixed during aiming and target lock. Each contact resolves once. Normal damage is 2,450, 2,850 and 6,100. Hard multiplies each by 1.3. A timed dash can avoid a hit. Finishing without a wound opens 2.75 seconds of guard break with a 48% damage bonus. No attack, dash or weapon ability is required.

### Production details

- [Acting](../../src/sayo/acting.js) drives the existing skeleton and a separate [skinned print](../../src/sayo/print.js). They share the first choreography, then diverge. The print expands from a flattened silhouette into a fully posed figure with independently timed crescent blades. Six strips of painted obi follow its spine. The return shot uses the live hand position. The floor reflection is an analytic stain and wet gold wash.
- The [screen](../../src/sayo/byobu.js) carries a continuous seeded drawing of gold leaf, mountain ridges and flowering plum. Its 14 hinged leaves separate into 28 pieces. A single 2400 × 720 canvas texture is built on entry, 1200 × 360 for touch. The [paper folds](../../src/sayo/pattern.js), crescent brush and [ballistic offcuts](../../src/sayo/offcuts.js) reuse the existing 256 or 128 px flow texture. The debris batch has 362 instances on desktop and 174 on touch.
- Aerfall's WebGL2 pipeline draws opaque depth and HDR, composites the effects with depth fades and a mask around Liora, then extracts highlights at quarter width and height. The soft threshold spans 1.05–1.55, with a final gain of 0.34. The diagonal displacement and woodcut use the existing final pass. The scenery, silhouette, warning and blade survive with bloom off. The first capture had too much flying paper and clipped the print's head. Review led to smaller fragments, wider framing, a distinct second impact and a closer shot of the returning bird.
- [Reduced camera motion](../../src/sayo/inkLens.js) keeps the wide view, removes the close-ups, downward move, woodcut flash and displacement, and shortens the travel of the debris. The two input pauses and hit windows stay the same. In portrait, the outer wing tips can extend off screen while the centre refuge stays visible.
- [Stable Audio 3 Medium](../../work/sound/sayo/alibi/generate.py) ran locally through MLX, SAME-L, eight steps and seeds 742620–742634. The [edit](../../work/sound/sayo/alibi/mix.py) turns 15 stereo takes into ten 32 kHz cues. The long bed follows simulation time. The weapon, steps and roof share a gain envelope with a separate path for the catch and execution. The captured event times were 4.583, 7.033 and 11.133 s, within one 60 Hz frame of the combat score. The 13 s clip measured −15.6 LUFS integrated and −1.6 dB true peak.

## Playback and checks

[Practice with HUD and guard break](../../Aerfall-Sayo-Ink.mp4) · [Emulated touch, reduced camera, bloom off](../../Aerfall-Sayo-Ink-Touch.mp4) · [Full encounter](../../Aerfall-Sayo.mp4) · [Measurements](samples.json)

Chrome on Apple M4 Pro with ANGLE Metal recorded the game and its stereo Web Audio output in real time. The full Nightbloom duel runs 113.97 s. It reaches the attack at 85.42 s with target lock, crosses in the opposite direction from practice and ends in victory with 16,660 HP and 110,000 damage dealt. The video controller reads the cast clock and sends movement and combat keys. The release check below uses the visible interface and the emulated touch stick. These checks do not measure human first-attempt difficulty or performance on a physical phone.

| Peak samples during this attack | Idle calls | Total calls | Effects pass calls | Triangles | Active point lights |
| --- | --- | --- | --- | --- | --- |
| Desktop 1280 × 720 | 26 | 37 | 3 | 396,468 | 1 |
| Emulated touch 844 × 390 | 26 | 37 | 3 | 370,480 | 0 |

The budget run samples every fifth frame with bloom on. Total calls include postprocessing and meshes drawn with the scene. Both paths reported HDR and depth, zero GL errors and zero lights left active on reset. Desktop uses two MSAA samples. Touch disables MSAA. The pixel ratio ceiling is 1.65, with budgets of 2.6 and 1.2 megapixels respectively. Vite still warns about the size of the shared bundle.

Run from the repository root. Development checks expect **npm run dev** on port 5177. Release checks use **npm run offline** followed by **npm run preview -- --port 5188**.

| Check | Result or purpose |
| --- | --- |
| npm test | 354 passed. The walking test covers ten kits, three starting distances, Normal and Hard at 30, 60 and 120 Hz, with a 300 ms response delay. Other checks cover boundaries, mirrored casts, damage, dash timing, cues, lethal hits, the practice gate and recovery. |
| node qa/sayo/duels.mjs, then repeat with --hard | All ten styles won both simulations and cleared the three hits. |
| node qa/sayo/motion.mjs | 30 finger joints. During the new attack, maximum local wrist change was 3.61° per frame at 60 Hz. Planted foot drift rounded to 0.00 mm. Sampled boot heights ranged from −0.36 to 0.00 mm. |
| node qa/sayo/inspect.mjs alibi_4.43 alibi_4.43_dim alibi_9.23_portrait | Inspect individual shots. The [bloom comparison](bloom.jpg) places the regular render left and bloom off right. |
| node qa/sayo/retry.mjs and node qa/sayo/budget.mjs | Audio unlock, 30 Sayo cues, pause and resume, target lock, reduced motion, defeat, victory, retries, rendering and light cleanup. |
| sh qa/sayo/video.sh --ink | Record practice. Add --touch for the reduced version. Omit both flags for the full fight. Run node qa/sayo/frames.mjs with the corresponding --ink or no flag for a contact sheet. |
| node qa/sayo/preview.mjs and node qa/sayo/offline.mjs | Static asset isolation, menu weapon selection, normal entry, skip, audio, combat, pause and exit. The offline run disables the network. |
| node qa/sayo/ink-build.mjs | With no development hooks, cross all three warnings using keyboard on the offline shortcut and the emulated stick on the Hard web build with Fulmen. Both ended at 18,640 / 18,640 HP with the guard broken. |

The [passage study](passage.jpg) covers the third opening of Ten Thousand Wings and the later collapse prompt. The original [character notes](../t3/notes.md) and [opening scene](Sayo-Intro.mp4) remain available. Capture movies are local outputs and separate from the runtime.
