# The Final Page

[Last wingbeat and sunrise](../../Aerfall-Nemi-Celestial.mp4) · [Hard gameplay with sound](../../Aerfall-The-Final-Page.mp4) · [Eight frames](final-page.jpg) · [Isolated score](../../public/sfx/n_fable.wav)

[Side-by-side gameplay](../../Aerfall-Nemi-Compare.mp4) · [Two impact frames](celestial-compare.jpg). The previous version is on the left and the new version is on the right.

At 34% HP in Normal and Hard, Nemi draws a swallow in Lapin. The bird takes the ink with it, first across the library floor and then into the sky. Its last wingbeat lifts two constellations off the paper. The covers close and the North Star unfolds into a sunrise. Nemi settles back onto the floor as the library returns.

## Reading the page

| Time in seconds | Illustration and sound | Player response | Normal damage |
| --- | --- | --- | --- |
| 0–3.48 | A line of gold joins the writing hand to the book. A tiny white swallow lifts off as the shelves sink into a painted night sky. Paper and celesta give way to strings. | Keep moving or attack. The camera leaves the close-up before the first warning. | 0 |
| 5.20 and 7.35 | Two dives write curling lines in opposite directions, with a feather snap at contact. | Leave the coral stroke after it locks. The return stroke takes fresh aim. | 1,550 and 1,710 |
| 9.55 and 11.65 | Hanging stars strike their own four-pointed prints. The second illustration shifts by half a cell on both axes. | Move into the blue gaps, then move again. | 1,830 and 1,970 |
| 14.85 | The swallow dives. Two crescents strike the page and unfurl great blue and silver wings against the aurora. | Stand inside the blue eight-pointed star. The space outside it takes damage. | 3,240 |
| 17.52 | The swallow turns to gold and folds into a jewel. The book snaps shut. Polaris strikes the page and rises above its gilded imprint. | Leave the coral star. The gaps between the points are safe. | 5,260 |
| 17.52–20.40 | Light spreads from Polaris to both horizons. The book opens into the sunrise at 17.88. A flock rises to the choir and music box. | Attack during the landing. No further hits. | 0 |

Each print locks 1.72 seconds before impact. A timed dash avoids damage. The spell grants no healing, shield, counterattack or stagger bonus. Hard multiplies the damage by 1.3. A defeat cancels later hits. The last impression briefly remains visible.

## Composition and performance

The [clock and hit shapes](../../src/folio/ending.js) drive the [pose track](../../src/folio/actor.js), [camera](../../src/folio/lens.js), floor, illustrations and sound. The book and sky composition follow the viewing direction while each floor mark stays fixed in arena space. Standing near Nemi changes the opening angle. At the outer rail the camera backs up to keep Liora's feet clear of the HUD. Reduced motion skips the portrait and holds a steadier high view.

The [3D illustrations](../../src/folio/swallow.js) use indigo shadows, turquoise and ivory feathers and gold highlights. The [animated surfaces](../../src/folio/constellation.js) bend the wings, tail and page tips at different rates. Solid illustrations write depth. Instanced translucent strokes sample scene depth with a soft contact edge and fade in front of Liora. The existing half-float render path handles selective bloom. Local impact distortion replaces the generic screen ripple. Touch mode cuts feather and paper subdivisions and uses four distant birds instead of seven.

At 13.13 seconds the [twin crescents](../../src/folio/celestial.js) descend toward the sapphire star. The swallow holds at the top of its stroke for 80 ms. On impact the camera dips and the outer feathers unfurl in succession. A single constellation on each side lifts away from the page. Orbiting moves the crescents with the swallow while the danger boundary stays anchored to the floor.

At 15.80 the [printed star](../../src/folio/gilding.js) switches to coral. The sky darkens and the covers fold into a point. Sixteen triangular folds share the collision contour. On contact at 17.52 the centre rises, followed by the horizontal rays after 38 ms and the diagonals after 77 ms. Eight curved rays with a raised central ridge share one draw call. Amber light travels through the [clouds](../../src/folio/firmament.js) as the star recedes into the morning sky.

Both beats reuse the depth, HDR and impact passes and the existing wingbeat and sunrise recordings. They require no new textures or point lights. Touch mode uses six feathers per side instead of eight, with 26 × 8 subdivisions instead of 48 × 14. The folds drop from 32 × 144 to 15 × 64 subdivisions and each ray from 36 × 24 to 18 × 12. Reduced motion steadies the camera, lowers the falling jewel and shortens the lift of the fans, constellations and relief.

[Stable Audio 3 Medium](../../work/sound/nemi/finale/generate.py) generated 14 stereo takes locally on MLX, seeds 727152–727165. The [mix](../../work/sound/nemi/finale/mix.py) combines the waltz, transposed choir and music box. Nine separate clips follow the simulation cues. Pause suspends Web Audio. A crossfade seeks the music back to the cast clock if drift exceeds 115 ms.

## Checks

- Run `node qa/folio/final-page.mjs` with the dev server on 5177 for the desktop recording and three additional live passes. The recording starts at the last HP threshold. A scripted controller sends movement keys, without attacking or dashing. All six impacts leave Liora at 18,640 HP. The video uses Chrome screencast timestamps and the game audio output.
- The desktop recording captured 1,225 updates over 20.415 seconds of casting. Both Hard runs used HDR, depth textures and bloom. Normal mode ran with bloom off on desktop and with bloom off and reduced motion on emulated touch. All four runs preserved full health, stayed within 11 ms of the score clock and cleared the cast and score on reset. Physical mobile hardware remains untested.
- `node qa/folio/coverage.mjs` compares a 360 × 360 overhead render of each impact to collision. The centred run matched all six shapes. The angled rail run differed by four samples out of 37,116 on the first star field, with no spill beyond the damage boundary. Both closing floor prints matched exactly in both views. The raised relief missed two edge samples out of 37,098 at an angle, with zero spill. The test also checks that neither ink strip returns on the last two beats and exercises lethal interruption and reset.
- `node qa/folio/duels.mjs` and `node qa/folio/duels.mjs --hard` run complete fights for all six styles. `node qa/folio/motion.mjs` samples the animated rig. The cast's maximum planted ankle drift was 0.02 mm and maximum sampled wrist change was 8.99 degrees at 60 Hz.

### Chrome renderer measurements in Hard

| Stage | Total draw calls | Translucent effect calls | Desktop triangles (1280 × 720) | Emulated touch triangles (844 × 390) |
| --- | ---: | ---: | ---: | ---: |
| Before the cast | 29 | 2 | 364,522 | 364,202 |
| Wingbeat peak | 29 | 4 | 297,246 | 199,622 |
| Polaris peak | 28 | 5 | 301,348 | 193,386 |
| Entire cast peak | 35 | 5 | 548,708 | 458,410 |

Columns track independent maxima. Both runs had the same call counts. The largest triangle count occurred during the sunrise.
