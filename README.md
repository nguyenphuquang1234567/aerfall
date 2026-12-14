# Aerfall · Cloudspire Terrace

Open **Aerfall.html** directly in Chrome for the self-contained game. Audio starts with the first input. Watch [Viridia](Aerfall-Viridia.mp4), [Vesper](Aerfall-Vesper.mp4), [Tideglass](Aerfall-Tideglass.mp4) or [Nightbloom](Aerfall-Nightbloom.mp4) with live stereo audio. The [glove close-up and two half-speed views of the sword combo](Aerfall-Grip.mp4) are silent.

Liora trains against a clockwork fox that automatically restores its 40,000 HP after defeat. Its arms turn with the target. It never attacks. The green health bar stays full during training. The thin gold bar shows ultimate recovery.

| Input | Action |
|---|---|
| V or top-right style button | Cycle Viridia → Vesper → Tideglass → Nightbloom → Skyweaver → Viridia |
| WASD | Camera-relative movement |
| Left click or J | Hold for the active three-hit combo |
| Right drag, wheel | Orbit and zoom |
| Tab | Toggle target tracking |
| Space or Shift | Dash along movement or facing direction |
| Q or 1 | Adderkiss / Triplet / Twin Tides / Rift Waltz / Slipstream |
| E or 2 | Briarwell / Bellgarden / Breakwater / Astral Court / Frostbloom |
| F or 3 | Molting Veil / Silkstorm / Dragonspout / Lotus Spiral / Sunshower |
| R or 4 | Reign of the Basilisk / Midnight Aria / Ocean of Stars / Eclipse Requiem / Heavenfall |
| Esc, H or P | Pause, controls, reset, reduced camera motion |
| M | Mute |

Viridia is selected when the game opens. To start with a different style, append `?style=vesper`, `?style=tideglass`, `?style=nightbloom` or `?style=skyweaver` to the game URL. Use the style button or press V during an action to switch at the end of recovery. Press again before the action ends to cancel the swap. Skill cooldowns run separately. Dash is shared. Reset keeps the current style. Open the pause menu for the active moves.

On touch screens, move with the left thumbstick, drag the scene to turn and tap the combat icons. The larger blue icon attacks. Landscape gives the widest view of the wings.

## Web build

The runtime uses Three.js, WebGL 2, Web Audio and a DOM HUD. It runs locally with no Meshy or Stable Audio account required to play. Use Node 22.17 or a compatible version and npm for development.

```sh
npm ci
npm run dev
npm test
npm run offline
```

The dev server defaults to [localhost on port 5177](http://127.0.0.1:5177/). The offline command builds the static site under `dist/` and embeds the same local assets and fonts into `Aerfall.html`. Serve the contents of `dist/` over HTTP for a conventional web build. Library and font notices are in `public/LICENSES.txt`.

## Combat and rendering

All times below are action seconds. A connected strike briefly holds simulation time, while the impact flash and camera kick continue in real time. The buffered input window is 360 ms.

### Viridia

Chain **Q → E → F → R** for the full detonation. The pips above the dummy show how many stacks of Venom remain. The thin line drains as they expire. Each stack deals 64 damage every 0.8 seconds for 4.8 seconds of combat time. A new application refreshes the duration without interrupting the pulse rhythm. Switching styles keeps the status on the dummy. Reset or defeat clears it.

| Move | Hits | Duration | Cooldown | Effect |
|---|---|---|---|---|
| Basic chain | 0.324 / 0.36 / 0.566 in each cast | 0.572 / 0.633 / 1.058 | — | Each hit adds a stack, up to six |
| Adderkiss | 0.429 and 0.654 | 1.22 | 3 | Two arcs of sap add a stack each |
| Briarwell | 0.515, 0.874 and 1.28 | 1.862 | 5.8 | The first hit adds a stack. The pool doubles Venom pulses for four seconds |
| Molting Veil | 0.566, 0.786, 0.989 and 1.449 | 2.12 | 7 | Vault back to 4.6 metres if closer. The last hit doubles Venom, with a minimum of two and a maximum of six |
| Reign of the Basilisk | 1.395, 2.153 and 3.474 | 5.32 | 15 | Refresh Venom on cast. The last hit spends the stacks for 985 extra damage each, up to 5,910 |

The close-up temporarily hides the dummy during the reverse angle. Liora then moves to 3.74 metres from the target and the camera follows the basilisk as it rises and strikes. Reduce camera motion keeps a steady view. The finishing caption shows the bonus damage alone.

`src/viridiaPose.js` animates Liora and her orchid. The launches in `src/viridia.js` anchor each projectile to the jewel at release. `src/basilisk.js` joins a moving coil and neck to an articulated jaw and hood. The body, curling tendrils, airborne petals and splashes use 3D geometry. `src/viridiaShader.js` shades the liquids, bark and leaves. The aurora and bloom are screen effects.

### Vesper

| Move | Hits | Duration | Cooldown | Visual timing |
|---|---|---|---|---|
| Basic chain | 0.311 / 0.32 / 0.513 in each cast | 0.564 / 0.602 / 1.025 | — | Pluck two single notes followed by a three-string flourish |
| Triplet | 0.407, 0.614 and 0.821 | 1.36 | 3 | Three butterflies arc in on separate notes |
| Bellgarden | Five at 0.182 intervals starting at 0.55, then 1.543 | 2.01 | 5 | Five hanging bells ring, converge and break into crystal fragments |
| Silkstorm | 0.534, 0.893, 1.252, 1.611 and 1.882 | 2.41 | 7 | A descending run across the lyre launches a rising spin and a spiral of wings |
| Midnight Aria | 1.39, 1.93, 2.47 and 3.422 | 5.18 | 14 | A five-note portrait, twilight, a giant moth unfolding and diving into a burst of petals |

The lyre floats beside Liora at rest. In a cast, her right index finger tracks the seven vibrating strings. `src/vesper.js` provides the pluck times, pitches and hit markers. `src/vesperPose.js` applies curved pose transitions and solves the right arm for the current fingertip position. Silkstorm creates room for the spin by moving back to 4.2 metres when close. Midnight Aria moves closer from long range. Its reverse angle temporarily hides the dummy between cuts so it cannot block the lens. Reduce camera motion keeps the over-the-shoulder view and the dummy visible.

`src/moth.js` builds the curved wing pairs, antennae and body. `src/vesperShader.js` animates the wing fold, veins, travelling highlights, glass and staff lines. `src/vesperFX.js` places those meshes and the ribbons in the depth-tested effects pass.

### Tideglass

| Move | Hits | Duration | Cooldown | Visual timing |
|---|---|---|---|---|
| Basic chain | 0.278 / 0.301 / 0.518 in each cast | 0.56 / 0.61 / 0.97 | — | Alternate hands for two water bolts, then release a heavier third cast |
| Twin Tides | 0.439 and 0.736 | 1.27 | 3 | Two koi curve in from opposite sides |
| Breakwater | 0.613, 0.973 and 1.322 | 1.89 | 5 | Two waves fold toward the target, then a central spout erupts |
| Dragonspout | Seven at 0.158 intervals starting at 0.54, then 1.684 | 2.25 | 7 | A spiraling jet from the astrolabe builds to a final burst |
| Ocean of Stars | 1.45, 2.31 and 3.196 | 4.96 | 14 | A portrait cut leads into an underwater arena, two leaping koi and a plunging shockwave |

The astrolabe floats beside Liora and follows her turns with a delay. At close range, Breakwater and Dragonspout give her room to cast by moving her back to 3.69 and 4.83 metres respectively. Ocean of Stars draws her closer from long range. Reduced camera motion is available in the pause menu.

The action clock in `src/tideglass.js` drives contact sounds and damage. `src/tidePose.js` animates the floating prop, hands, fingers and body. The fish in `src/koi.js` have articulated bodies, scales, fins and tails that bend along their paths. `src/tideFX.js` and `src/waterShader.js` shape the wave crests, jets, spray, foam and moving caustics. The cinematic uses the same scene with underwater lighting and a camera path in `src/camera.js`.

### Nightbloom

| Move | Hits | Duration | Cooldown | Visual timing |
|---|---|---|---|---|
| Basic chain | 0.226 / 0.252 / 0.46 in each swing | 0.55 / 0.59 / 0.91 | — | Wind up, reverse and spin into a heavy finish |
| Rift Waltz | 0.34 and 0.684 | 1.13 | 3 | Rush forward and open two diagonal rifts |
| Astral Court | Six at 0.125 intervals starting at 0.64, then 1.47 | 1.85 | 5 | Six blades descend around the target before a central strike |
| Lotus Spiral | 0.43, 0.766, 1.103 and 1.526 | 2.12 | 7 | Three airborne rotations and a bloom of folded rose petals |
| Eclipse Requiem | 1.94, 2.22 and 2.823 | 4.48 | 14 | Face close-up, stellar corona, crossed slashes, descending blade and shockwaves |

Each finger has three weighted joints. The right glove closes around a fixed palm socket in a forward grip. The forearm and hand rotate together through each attack. Time-based cubic curves carry momentum between poses, and the blade tip and base drive a ribbon that excludes the initial backswing. The same mesh is instanced in Astral Court and Eclipse Requiem. See `src/swordHand.js`, `src/swordPose.js`, `src/nightbloom.js` and `src/nightFX.js`. The scarf anchors sample three red cloth vertices from the posed collar each frame. Recheck the vertex indices with `node qa/sockets.mjs` if the packed character changes.

### Skyweaver

| Move | Hits | Duration | Cooldown | Visual timing |
|---|---|---|---|---|
| Basic chain | 0.19 / 0.23 / 0.39 in each swing | 0.48 / 0.54 / 0.79 | — | Shift weight, sweep a banked jade crescent, scatter gold fragments, spin through the finisher |
| Slipstream | 0.31 and 0.55 | 0.95 | 3 | Gather at wrists, rush forward, intersect two teal cuts, settle into a wide stance |
| Frostbloom | 0.53 and 0.78 | 1.33 | 5 | Crouch, rise, bring hands down, raise blue ridged crystals and curled petals, disperse shards |
| Sunshower | 0.615 through 1.48 | 1.86 | 6 | Leap, launch a staggered fan of gold feathers, land on the seventh impact |
| Heavenfall | 2.31 and 2.74 | 3.85 | 12 | Face close-up, 82 wing feathers unfurl, camera sweeps overhead, ground fractures and fire trails collapse |

The skeleton uses the Meshy running clip. In `src/gait.js`, distance travelled advances the pose and triggers alternating sounds at the measured left and right boot contacts. Both sounds come from separate footfalls in the same Stable Audio recording. Combat uses authored pose curves, model-space two-link leg IK, torso rotation, root motion, blended transitions and two lagging scarf streamers. See `src/actor.js` and `src/combat.js`. The ultimate camera is in `src/camera.js`.

The arena draws into a color and depth target. Effects use the scene depth for occlusion and contact fading. Custom curved surfaces, dynamic wrist trails and instanced 3D fragments use time-driven GLSL. The final pass composites thresholded bloom, shockwave refraction, color separation and a short exposure pulse. High precision color is used if the browser supports it. Touch mode reduces the render resolution budget and disables multisample antialiasing.

## Asset provenance

- The built-in ImageGen tool created the original character, dummy, gate and island references, plus the distant sky panorama and paving texture. The original scene prompts are in [prompts.json](work/art/prompts.json) and [environment.json](work/art/environment.json). The portrait uses the character reference.
- Meshy generated the original four textured meshes and rig. See the original [task IDs](work/meshy/tasks.json). The character uses T2.5 and N1, with 31,236 triangles. The dummy, gate and island use T2 and N1, with 15,634, 13,648 and 9,657 triangles. Each generation cost 15 credits, plus 5 for rigging. The original exports are under `work/meshy/`. The game uses packed assets in `public/assets/`. Repack them with `node work/pack.mjs dummy gate island rig`.
- A second [Meshy rig request](work/meshy/fingers-request.json) used 5 credits with `include_fingers=true`. The raw [66-joint rig](work/meshy/fingers.glb) includes the hands and two new toe ends. [The packing step](work/finger-rig.mjs) transfers the finger chains and skin weights onto the existing body, retaining the calibrated run and scarf. The game uses 64 joints, including 30 weighted finger joints and ten finger endpoints. Rebuild locally with `node work/pack.mjs rig`.
- Nightbloom was generated with Meshy T2.5 and N1 2K from this [original reference](work/art/nightbloom.png) and its [ImageGen prompt](work/art/nightbloom.txt). The result has 10,735 triangles against a target of 12,000. Generation used 15 additional credits. Repack it with `node work/pack.mjs nightbloom`.
- The Tideglass astrolabe uses Meshy T2.5 and N1 2K from the [koi reference](work/art/tideglass.png) and its [ImageGen prompt](work/art/tideglass.txt). Generation used 15 credits and produced 16,819 triangles against a target of 16,000. Repack the [Meshy export](work/meshy/tideglass.glb) with `node work/pack.mjs tideglass`. The animated koi are separate meshes authored in Three.js.
- Meshy created [Viridia](work/meshy/viridia.glb) from the [original orchid reference](work/art/viridia.png) and [ImageGen prompt](work/art/viridia.txt). T2.5 with N1 at 2K returned 16,517 triangles against a target of 16,000 and used 15 credits. Run `node work/pack.mjs viridia` to repack the web asset.
- The Vesper lyre frame uses Meshy T2.5 and N1 2K from the [original reference](work/art/vesper.png) and [ImageGen prompt](work/art/vesper.txt). The [GLB](work/meshy/vesper.glb) has 16,687 triangles against a target of 16,000. Generation cost 15 credits. Repack it with `node work/pack.mjs vesper`. The strings, bells and butterflies are authored in Three.js.
- The floor inlays, tree branches, foliage, railings, birds, scarf, combat effects and UI icons are authored in code. The distant sky uses a spherical environment texture.
- Stable Audio 3 Medium on MLX generated 12 original stereo WAVs and 9 additional Nightbloom takes, using the SAME-L decoder and 8 steps. [generate.py](work/sound/generate.py) contains the generation prompts and seeds. [mix.py](work/sound/mix.py) contains the trim and fade settings. The live Web Audio graph mixes the results with per-cue timing, pitch, stereo panning, a filtered low-frequency transient from the thunder recording, and a master compressor. Eight new samples were selected (draw, silk, clang, gale, bloom, eclipse, sunder, crash). Swing sounds follow the action clock, while the contact layers are triggered on hits. The six Astral Court contacts rise in pitch. The ultimate lowers the wind ambience during the cinematic. The output WAVs are in `public/sfx/`.
- Tideglass adds ten Stable Audio 3 Medium takes generated on MLX with seeds 125601–125610. The samples are rill, pearl, foam, surge, carp, current, oracle, undertow, deluge and harp. Casts use timed layers. A separate impact layer plays when a hit connects.

- Vesper adds eleven Stable Audio 3 Medium samples generated on MLX with seeds 125611–125621. Web Audio plays a pitched lyre sample for each string. A crystal crack, pitched bell and drum layer respond to confirmed hits. Wind, flutter, shimmer, harp, reverse cymbal, resonance and the final impact follow the action timeline.

- Viridia adds twelve Stable Audio 3 Medium samples generated locally on MLX, seeds 125622–125633. The cast sequence layers leaf swishes, fizz, a hiss, glass resonance, the creature call and a reverse swell. The wet hit, bubble pulse and final bass impact follow combat events.

## Verification

With the dev server running on port 5177 and local Google Chrome installed, run `npm run playtest` for the real-time input test. `npm run checkbuild` independently verifies the single-file game with the browser network offline, using keyboard and emulated touch controls. `node qa/boundary.mjs` samples near and far ultimate casts. `sh qa/video.sh` captures live Chrome frames and the Web Audio output, and uses FFmpeg to mux the clip.

Run `STACKS=1 node qa/viridia.mjs` to capture the full sequence with six stacks before the ultimate. Omit the flag to sample standalone casts. `node qa/tide-check.mjs --viridia` verifies the orchid, scarf, camera and fifteen contact sounds on desktop and emulated touch. Run `node qa/vesper-first.mjs --viridia` to time the opening combo on four page loads. Record live gameplay and stereo sound with `sh qa/video.sh --viridia`.

Run `node qa/vesper.mjs` for a Vesper contact sheet and `node qa/plucks.mjs` to check the fingertip against all 23 pluck markers at two distances. `node qa/tide-check.mjs --vesper` checks Vesper on desktop and emulated touch, including 21 contact sounds across the three basic attacks and four skills. Run `node qa/vesper-first.mjs` to measure frame intervals during the first combo across four new page loads. Record the game with `sh qa/video.sh --vesper`.

Run `node qa/tide.mjs` for a Tideglass contact sheet, `node qa/tide-check.mjs` for desktop and emulated touch checks including audio cues and reduced motion, and `sh qa/video.sh --tide` for a new Tideglass clip.

Run `node qa/inspect.mjs` to measure the scarf anchors in all five styles and the sword hand offset, `node qa/night.mjs` for the Nightbloom effect phases, and `sh qa/video.sh --sword` for a new Nightbloom clip.

Run `node qa/hand-motion.mjs` to measure per-frame hand rotation and prop drift at 60 Hz, `node qa/hand-views.mjs` for close-up stills, and `node qa/combo-camera.mjs --video` for the slow-motion review. The review samples the live game at 120 Hz and encodes 60 frames per second with FFmpeg.

Run `node qa/gait.mjs` to check pose continuity, boot height at each footstep and offline frame times. The running and stopping demo [Aerfall-Run.mp4](Aerfall-Run.mp4) can be recorded again with `sh qa/video.sh --running`.

The game is a single training arena. The character model and animation are original prototype assets. The cinematic uses the same playable rig and runtime effects. Performance varies with resolution and device. Touch checks use browser emulation.
