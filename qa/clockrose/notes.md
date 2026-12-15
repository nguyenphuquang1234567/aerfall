# Mirelle · Keeper of the Last Wish

[Play](http://127.0.0.1:5177/?mode=clockrose) · [Manga opening with sound](Mirelle-Manga.mp4) · [Before and after](Mirelle-Manga.png) · [Previous duel](../../Aerfall-Mirelle.mp4) · [Previous opening](Mirelle-Intro.mp4) · [T2.5 hand comparison](hands.jpg) · [Selected frames](reel.jpg) · [Cocoon detonation](detonation.jpg)

## Stage and character

[The manga concept](../../work/art/mirelle-manga.png) keeps the twin buns, butterfly bows and clock brooch. [Meshy T3 Preview](../../work/meshy/mirelle-manga/mirelle-image-to-3d.json) targeted 15,000 quads. The [editable FBX](../../work/meshy/mirelle-manga/editable/mirelle-quad-rig.fbx) contains 13,241 quads and 2,800 triangles. The [playable GLB](../../public/assets/mirelle.glb) uses 29,282 triangles, the original 4096 × 4096 colour map and 68 joints. The [finger rig](../../work/meshy/mirelle-manga/mirelle-rigging.json) and movement clips remain alongside the source model.

The face retains the original Meshy eye artwork while awake. [The material](../../src/clockrose/face.js) animates eyelids during blinks and changes the smile on defeat. The packer anchors the face to the head and retains all ten finger chains. Two sleeve bones carry elbow flexion while the hands turn underneath the cuffs. The animation controls forearm roll, wrist flexion, finger spread and thumb opposition separately. During the close-up, the near hand opens under the key while the other moves up from the waist to the brooch. The brass butterfly key follows the right hand with a deliberate gap. Keyframed gestures run on the Meshy bones with wrist rotation relative to the forearm. The feet use two-link leg solving with separate turn steps. The leap, thrust and lift on the clock share the same clock as arena movement. The 8.4 second intro cuts between the garden, key, face and pirouette before handing control to the player.

The stage uses an [original skyline](../../work/art/clockrose.png), a porcelain dial with approximate sky reflection, engraved hour marks and geometric rose beds, arch ribs, lamps and escapements. The high camera cuts away parts of the near roof and rail to preserve sight of the floor. Gears rise from the dial on each toll. The garden darkens as the wings spread. Instanced folded wings, petals, thorns, silk, crystal, clock hands, shells and mist use procedural shaders, soft depth contact and a foreground fade around Liora. Geometry and colour still convey attack direction with bloom disabled.

## Attack clock

All times are in seconds from the first gesture. Release, damage and effect accents share the cast clock. Butterflies use moving contacts after release. The controller records Keepsake positions in stage coordinates so a change of camera cannot move a mark.

| Move | Beats | End | Action | Sound |
| --- | --- | --- | --- | --- |
| Papillon Parade | 1.14, 2.24 | 4.04 | Two groups of five butterflies travel at 12 m/s. Second aim locks at 1.53. | Wing rush, music box and passing glissando |
| Wind-up Kiss | 1.18 | 2.12 | Crouch, launch down a fixed line, land and recover. The key reaches past the landing. | Accelerating ratchet, silk rush and metal hit |
| Inside Out | 1.17, 2.39 | 3.42 | The first rose fills the inner 5.3 m. Thorns erupt from 4.36 to 10.8 m on the second beat. | Growing wood, branch snaps and low impact |
| Keepsake | 2.36, 2.70, 3.04, 3.38, 3.72 | 4.66 | Five samples spaced 0.37 apart replay backwards in 2.24 m circles. | Rising plucks on capture, reverse swell, falling pitch and glass on release |
| The Thirteenth Hour | 2.21, 3.62, 5.03, 6.58 | 8.12 | First three strikes alternate hot sectors by 45°. The last strikes outside 5.42 m. | Carousel, clock catch, carillon, metal and bass |
| One Last Wish | 6.75 | 8.83 | Deal 4,600 damage to break the shell. A break cancels the detonation, starts 1.48 seconds of collapse, then opens the guard for 2.75 seconds. | Music box, bowls, ticking and rewind. Shattering replaces the final thunder on success. |

Mirelle begins with ranged pressure, a thrust and alternating rings, then copies the player's path. At 68% and 34% HP the next phase waits for a return to the centre. Later phases adapt to distance and can chain a close thrust directly into thorns. Perfect dashes restore up to 560 HP. They also reduce guard during normal casts. A player ultimate pauses the boss clock. A pending hit leaves time to read the stage on the camera's return.

Stable Audio 3 Medium generated 19 stereo source takes with seeds 65181–65199. [Prompts](../../work/sound/mirelle/generate.py) and [audio edits](../../work/sound/mirelle/mix.py) preserve the source and describe the cuts, fades, room loop and 32 kHz stereo conversion. Mirelle only loads her own cues and the shared player set.

## Boot repair

[Before and after](boots.jpg) · [Close camera at 60 fps](Mirelle-Boots.mp4)

The archived T3 revision required a toe seam repair. The manga model has two separate boots in the original FBX and GLB. The packer isolates ankle, knee and toe weights on each side. Run `node qa/polish/geometry.mjs` to catch shared faces, open toe edges and weights from the opposite leg. Run `node qa/clockrose/boots.mjs` to record a 520-frame inspection of the stance, leap, lunge, intro turn and briar cast. The close camera follows the character with attack effects hidden.

## Verification

- `npm test` covers combat, Expeditions, Ilyra, Clockrose, Sayo and Nemi. Timing cases check contacts at 24, 60 and 120 Hz, both cocoon outcomes and the reverse trail.
- `node qa/clockrose/duels.mjs` ran a full simulation for each style. All six dealt 110,000 damage, broke the cocoon and won in 53.0–67.7 simulation seconds. The controller knows the attack clock. These times do not measure human difficulty.
- With Vite on port 5177, `node qa/clockrose/motion.mjs` samples the rig at 60 Hz and both soles every other frame. Across isolated moves, idle and leap, the maximum horizontal ankle drift during a plant was 0.26 mm and the largest local wrist turn was 2.12° in one frame. The lowest points on grounded soles ranged from 0 to +6.26 mm. The test holds the facing direction fixed.
- `node qa/clockrose/hand-motion.mjs` checks the hand rotation in world space, samples the distance from each joint to key vertices, and checks the projected gloves against the centre of the eye line during the two close-ups. At the default start time the nearest foreground samples were 90.81 pixels away in the ready pose and 143.46 pixels away in the intro at 1280 × 720. The key follows its own surface normal during casting with extra room for the curved wings. Run `node qa/clockrose/hand-motion.mjs --sweep` for 64 start times across ten poses and moves. The shortest distance from a sampled finger joint to a sampled key vertex was 42.70 mm. This check samples points and can miss a surface intersection between them.
- `node qa/clockrose/hands.mjs` renders isolated poses and shots. [The historical comparison](hands.jpg) covers the earlier T2.5 glove revision. The first row uses a front view, the middle uses the opening camera at 2.94 seconds and the last follows the left glove.
- `node qa/clockrose/budget.mjs` samples every fifth frame for isolated boss attacks. Chrome at 1280 × 720 and an 844 × 390 touch viewport reported up to 28 draw calls, including 8 for effects. Player skills can raise this figure. These are desktop measurements with touch emulation.
- `node qa/clockrose/retry.mjs` exercises target tracking, reduced motion, disabled bloom, pause, loss, win and retry. `npm run offline` followed by `node qa/clockrose/offline.mjs` verifies entry through Ilyra, intro skip, all six styles, a hit, reset and return to Expeditions with Chrome offline.
- `sh qa/clockrose/video.sh` records Chrome and the game’s Web Audio output. The keyboard controller waits for the first Keepsake before attacking with Nightbloom so all six moves appear in a single take. It observes the cast clock and never changes health, position or playback speed. `node qa/clockrose/frames.mjs` takes the contact sheet from the encoded video. The separate detonation still uses a forced cast in the inspection harness.
