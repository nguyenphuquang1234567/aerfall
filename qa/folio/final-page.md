# The Final Page

[Last wingbeat and sunrise](../../Aerfall-Nemi-Celestial.mp4) · [Hard gameplay with sound](../../Aerfall-The-Final-Page.mp4) · [Eight frames](final-page.jpg) · [Isolated score](../../public/sfx/n_fable.wav)

At 34% HP in Normal and Hard, Nemi draws a swallow in Lapin. The bird takes the ink with it, first across the library floor and then into the sky. Its last wingbeat lifts two constellations off the paper. The covers close and the North Star unfolds into a sunrise. Nemi settles back onto the floor as the library returns.

## Reading the page

| Time in seconds | Illustration and sound | Player response | Normal damage |
| --- | --- | --- | --- |
| 0–3.48 | A line of gold joins the writing hand to the book. A tiny white swallow lifts off as the shelves sink into a painted night sky. Paper and celesta give way to strings. | Keep moving or attack. The camera leaves the close-up before the first warning. | 0 |
| 5.20 and 7.35 | Two dives write curling lines in opposite directions, with a feather snap at contact. | Leave the coral stroke after it locks. The return stroke takes fresh aim. | 1,550 and 1,710 |
| 9.55 and 11.65 | Hanging stars strike their own four-pointed prints. The second illustration shifts by half a cell on both axes. | Move into the blue gaps, then move again. | 1,830 and 1,970 |
| 14.85 | Twin crescents frame the diving swallow. Strings of stars lift out of the midnight sky printed on the floor. | Stand inside the blue eight-pointed star. The space outside it takes damage. | 3,240 |
| 17.52 | Eight points of light meet above the book. As the covers snap shut, the jewel drops and folds the star into gold relief. | Leave the coral star. The gaps between the points are safe. | 5,260 |
| 17.52–20.40 | The gilded pages fan out like feathers. A flock rises against the morning sun, followed by choir and music box. | Attack during the landing. No further hits. | 0 |

Each print locks 1.72 seconds before impact. A timed dash avoids damage. The spell grants no healing, shield, counterattack or stagger bonus. Hard multiplies the damage by 1.3. A defeat cancels later hits. The last impression briefly remains visible.

## Composition and performance

The [clock and hit shapes](../../src/folio/ending.js) drive the [pose track](../../src/folio/actor.js), [camera](../../src/folio/lens.js), floor, illustrations and sound. The book and sky composition follow the viewing direction while each floor mark stays fixed in arena space. Standing near Nemi changes the opening angle. At the outer rail the camera backs up to keep Liora's feet clear of the HUD. Reduced motion skips the portrait and holds a steadier high view.

The [3D illustrations](../../src/folio/swallow.js) use indigo shadows, turquoise and ivory feathers and gold highlights. The [animated surfaces](../../src/folio/constellation.js) bend the wings, tail and page tips at different rates. Solid illustrations write depth. Instanced translucent strokes sample scene depth with a soft contact edge and fade in front of Liora. The existing half-float render path handles selective bloom. Local impact distortion replaces the generic screen ripple. Touch mode cuts feather and paper subdivisions and uses four distant birds instead of seven.

The [closing illustration](../../src/folio/celestial.js) has its own geometry. At 13.13 seconds the paired moonstones descend toward a sapphire star. The wingbeat lifts two golden strings, their pendants and the loose feathers. At 15.80 the [printed star](../../src/folio/gilding.js) switches to coral. Sixteen triangular folds share the collision contour. The ridges lift vertically at 17.52 and catch a moving glint before the first rays of dawn at 17.71. Orbiting moves the moons with the swallow while the danger boundary stays anchored to the page.

Both beats reuse the current depth, HDR and impact passes and the existing wingbeat and sunrise recordings. Touch mode lowers the folds from 32 × 144 to 15 × 64 subdivisions and releases five feathers per side instead of eight. Reduced motion lowers the falling jewel and scales back the lift of both constellations and the relief.

[Stable Audio 3 Medium](../../work/sound/nemi/finale/generate.py) generated 14 stereo takes locally on MLX, seeds 727152–727165. The [mix](../../work/sound/nemi/finale/mix.py) combines the waltz, transposed choir and music box. Nine separate clips follow the simulation cues. Pause suspends Web Audio. A crossfade seeks the music back to the cast clock if drift exceeds 115 ms.

## Checks

- Run `node qa/folio/final-page.mjs` with the dev server on 5177 for the desktop recording and three additional live passes. The recording starts at the last HP threshold. A scripted controller sends movement keys, without attacking or dashing. All six impacts leave Liora at 18,640 HP. The video uses Chrome screencast timestamps and the game audio output.
- The desktop recording rendered 1,223 updates over 20.465 seconds of casting. Chrome reported 29 draw calls, 2 translucent effect calls and 364,522 triangles before the cast. Peaks were 35, 5 and 548,708. At 844 × 390 with touch emulation, the corresponding peaks were 35, 5 and 458,410. Both used HDR and depth textures. Normal mode also passed on desktop and emulated touch with bloom off. The touch run used reduced motion. All four runs preserved full health, stopped the score and cleared the cast on reset. These measurements describe the test computer. Physical mobile hardware remains untested.
- `node qa/folio/coverage.mjs` compares a 360 × 360 overhead render of each impact to collision. The centred run matched all six shapes. The angled rail run differed by four samples out of 37,116 on the first star field, with no spill beyond the damage boundary. Both closing floor prints matched exactly in both views. The raised relief missed two edge samples out of 37,098 at an angle, with zero spill. The test also checks that neither ink strip returns on the last two beats and exercises lethal interruption and reset.
- `node qa/folio/duels.mjs` and `node qa/folio/duels.mjs --hard` run complete fights for all six styles. `node qa/folio/motion.mjs` samples the animated rig. The cast's maximum planted ankle drift was 0.02 mm and maximum sampled wrist change was 8.99 degrees at 60 Hz.
