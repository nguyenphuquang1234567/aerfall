# Sayo · The Silent Eaves

[Play in the dev build](http://127.0.0.1:5177/?mode=sayo) · [Full Nightbloom capture](../../Aerfall-Sayo.mp4) · [Opening](Sayo-Intro.mp4) · [24 frames](reel.jpg) · [Bloom comparison](bloom.jpg)

This third duel runs in Aerfall's Three.js web renderer. Its own controller, motion tracks, sky, stage, effects and warning shaders live under [src/sayo](../../src/sayo/). It shares the player, five kits, hit stop, arena coordinates, guard, renderer and menu with the other rifts. The temple uses the project's mesh merging and curve helpers. Each mode loads only its own opponent.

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
| A Moon Without Sound | Split moon, crimson sky, dark lanterns, suspended rain and floating fragments. Two eclipsed moons with fractured cores fall in succession, leaving short-lived cracks in the tiles. Bronze, ink, two heartbeats, glass crack and deep implosion. | Mark at 0.24 and 3.93. Leave radius 3.23. Hold still for 0.82 before 3.48 and 7.14. Moving over 0.49 during either hold is remembered even after returning. Recovery ends at 8.91. |

[Stable Audio 3 Medium prompts](../../work/sound/sayo/generate.py) use the local MLX implementation, SAME-L decoder, eight steps and seeds 82131–82151. [Editing](../../work/sound/sayo/mix.py) trims transients, crossfades the rain loop, normalizes and resamples 21 stereo cues to 32 kHz. The game layers them with its existing low-end transient and ducks rain on the heartbeat. The movie captures the game mix through the Web Audio output.

## Checks

The project already has a development-only test interface. The checks reuse it for frame stepping and motion measurements. The static preview and offline tests use UI controls. The movie uses key events driven by a controller that can read the attack clock. It waits through the opening attacks, with no HP edits or time jumps. Human reaction difficulty and physical phone performance still need playtesting.

- Run **npm test** for 103 tests, including 19 Sayo checks. The latter cover 30/60/120 Hz rush contact, single damage per hazard, audio timing, positioning, phase limits, dash detection, guard breaks and kit access. **node qa/sayo/duels.mjs** wins with all five styles and clears both heartbeat checks. All runs deal 110,000 damage. Bot times span 84.2–91.1 simulation seconds.
- Start **npm run dev** on port 5177. Run the scripts below with Node from the project root. Motion, rendering and controls are separate checks.

| Script in qa/sayo | Evidence |
| --- | --- |
| motion.mjs | All 30 finger joints present. At 60 Hz the largest sampled local wrist change is 8.99° in the checked tracks. Maximum horizontal foot drift over the sampled anchored portions is 0.91 mm. This measures the scripted poses and does not exhaust every possible player direction. |
| landing.mjs | Skinned boot and knee heights over three seconds after victory. Tests the supporting sole and knee against the roof. |
| inspect.mjs | Pass snapshots such as intro_4.29, murder_1.4, murder_1.4_dim, silence_2.91_mobile and ready_1_portrait. The comparison shows bloom on the left and disabled on the right. |
| retry.mjs | Audio unlock, 75 decoded clips including 21 new ones, pause/resume, focus, reduced motion, hits with bloom off, defeat, win and retries. |
| budget.mjs | Isolated attack samples at five-frame intervals on desktop and emulated touch, depth, HDR, GL errors and idle light cleanup. |
| video.sh and frames.mjs | Run the shell script for a real-time 1280 × 720 Chrome recording, then the frame script for the contact sheet. FFmpeg is required. |
| preview.mjs | After building, run **npm run preview -- --port 5188**. Test 1280 × 720 and emulated 844 × 390 landscape, verify Sayo asset isolation, production debug gating, mute, unmute, style swap, skill damage, screenshot variance and request errors. |
| offline.mjs | Run **npm run offline** first. With networking disabled, enter through Ilyra from Expeditions or Training, select Sayo, skip, cycle all five styles, attack, pause and leave the rift. |

## Capture results

Chrome captured [the Nightbloom run](../../Aerfall-Sayo.mp4) at 1280 × 720 with stereo audio. The recorder received 6,595 frames over 109.89 seconds, averaging about 60 frames/s on the test machine. It sampled up to 46 calls, 19 effects calls and 617,199 triangles with both fighters active. [Measured samples](samples.json) include the scene and combined attack peaks. The resulting video is 109.89 seconds long. Integrated level measured −14.7 LUFS and true peak −1.4 dBFS. Sayo took 110,000 damage. Liora finished with 16,660 HP. The recording includes both clean heartbeat escapes.

| Video offset | Shot |
| --- | --- |
| 00:01.14 | Opening |
| 00:11.60 | Red Afterimage |
| 00:15.13 | Half-Light |
| 00:19.23 | Silken Prison |
| 00:23.57 | Broken Eave |
| 00:52.46 | Ten Thousand Wings |
| 01:25.40 | A Moon Without Sound |
| 01:46.93 | Kneel and victory |

The collapse hint waits for the last flock to clear. **node qa/sayo/passage.mjs** checks this transition in an unpaused fight on an emulated touch viewport with bloom disabled. The [six latest frames](passage.jpg) show the third passage at 6.67 seconds and the new collapse hint at 7.53 seconds. The desktop and touch preview and offline checks were rerun after this change. Camera and boot placement were checked separately with close-range finishers. The back knee settled within 3–5 mm of the roof in the sampled ending.

## Rendering budget

The ink materials use fifteen instanced mesh batches, the common advected texture, scene depth fading and a player visibility mask. The existing half-float pipeline supplies selective bloom and local impact distortion. At most one Sayo transient point light is active. Emulated touch drops that light and some feathers, debris and rain. The existing pixel ratio ceiling is 1.65 with a 1.2-megapixel touch budget and a 2.6-megapixel desktop budget.

| Isolated samples | Idle calls / triangles | Peak calls | Peak effect calls | Peak triangles |
| --- | --- | --- | --- | --- |
| Chrome desktop | 26 / 373,386 | 38 | 11 | 513,258 |
| Chrome touch emulation | 26 / 350,166 | 38 | 11 | 480,310 |

The game uses a relative Vite base. Serve the resulting **dist/** directory as static files or open **Aerfall.html** directly. The shared minified JavaScript bundle remains over Vite's 800 kB warning threshold. The standalone file embeds every mode, including unused assets, so the web build is smaller on initial transfer. The QA movies are separate from the runtime.
