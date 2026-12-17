# Nemi · Witch of the Unwritten

## Source assets

The [character concept](../../work/art/nemi.png) and [sky painting](../../work/art/folio.png) are original. Meshy T3 Preview used a 15,000-face quad target, T-pose, Meshy 7 texture at 4K and the Meshy finger rig. The [generation](../../work/meshy/t3/nemi-image-to-3d.json) and [rig](../../work/meshy/t3/nemi-rigging.json) records preserve the job IDs.

The [source FBX](../../work/meshy/t3/nemi-base.fbx) contains 12,387 quads and 2,482 triangles. The [rigged FBX](../../work/meshy/t3/nemi.fbx) and [web GLB](../../public/assets/nemi.glb) contain 27,256 triangles. The web model uses 66 joints including 30 finger joints and a 4096 × 4096 colour map. To repack the existing rig locally, run `node work/pack.mjs nemi`.

The [sound prompts and seeds](../../work/sound/nemi/generate.py) produced twenty stereo takes with Stable Audio 3 Medium on MLX. The [mix](../../work/sound/nemi/mix.py) trims each transient, filters rumble, fades the tails and resamples to 32 kHz. The game loads these clips only in the library. Its own spell score schedules paper, creature, mechanical and impact layers.

[The Final Page](final-page.md) has a separate score and nine sound effects made from a new set of Stable Audio 3 takes.

## Encounter

The [spell score](../../src/folio/duel.js) gives the animation, ink impressions, individual sounds and damage the same simulation clock. The library shares player input, hit stop, stagger, joint interpolation and foot planting with the other rifts. Nemi has her own body curves, book, enemies drawn from the pages, phase patterns, arena and cutscene. The opening lasts 8.4 seconds.

Solid creatures render into scene depth. Curved sheets, gold leaf, spray and threads use an instanced HDR pass with depth fading. The floor warning independently projects the latched shape, which survives [disabling bloom](no-bloom.jpg). Nemi stays close to the floor for ordinary spells and lifts off before changing position. The castle lowers its foreground walls as the camera turns.

## Reproducing the checks

- `npm test` runs the combat suite including the library tests. The timing checks compare contact, damage cues and audio events at 30, 60 and 120 updates per second.
- `node qa/folio/duels.mjs` plays six simulated fights with normal movement and action inputs. Each style clears all three chapters and avoids all six hits of The Final Page. Add `--hard` for the Hard version.
- With the dev server on 5177, run `node qa/folio/motion.mjs` for skinned boot positions and wrist changes at 60 Hz. This samples the opening, idle, six casts and a glide with a stationary target. The maximum measured planted ankle drift was 0.04 mm and the largest local wrist change was 8.99 degrees in one sample.
- `node qa/folio/review.mjs` renders selected instants in Chrome. Set `NO_BLOOM=1` to disable the bloom pass.
- `sh qa/folio/video.sh` plays a Cindermaw duel in Chrome using a scripted keyboard controller. It reads the encounter clock and sends key events. It leaves HP, cooldowns and simulation speed under game control. FFmpeg combines the timestamped frames with output captured from the game audio bus. Run `node qa/folio/sheet.mjs` to extract a contact sheet from this recording.
- `npm run offline` builds the web version and Aerfall.html. Run `node qa/folio/offline.mjs` for network-disabled play, entry, skip, swaps, damage, pause, reset and return. Serve the web build on port 5188 for `node qa/folio/preview.mjs`. Both browser checks use Chrome desktop and touch emulation.
