# Vesperport • Keeper of the Black Mirror

[Play the offline edition](../../Vesperport.html) · [Watch a continuous run with sound](../../Vesperport.mp4) · [Production checks](results.json)

Veyra hid the moon. Now she can pull the city apart to bring the sun back. Follow the gold compass to the next clock tower. The bell housing has to come loose. Shoot it directly, drop the roof beneath it or shear a run of ground-floor supports. The fifth bell brings dawn. Repairing a tower preserves the bell you already claimed.

You can ignore the bells and keep exploring. Catch a carriage, jump off while it is moving and use the car as the next projectile. Try reversing a collapse while standing in the street, or flying through a hole before the roof comes down. Open the grimoire and reset the district to start over.

## People in the street

[See the nine VRoid characters](Cast.jpg) · [Watch their reactions with sound](Crowd.mp4) · [Hear three speakers up close](Voices.mp4)

Aim at someone walking out of the arcade. When [the reticle changes colour](Aim.jpg), click to cast Silk Guillotine. Press 3 over the same street to recall people and buildings. For a different encounter use 2 to pull a vehicle or a shop wall away and aim the second cast into an empty storefront. People who hear the alarm may duck, freeze, run and warn others. Watch the survivors after the noise subsides. One may [return to check on a fallen neighbour](Neighbour.jpg), then abandon the approach if new debris threatens them.

All 108 residents use the nine supplied models, twelve instances per outfit. Five extra pedestrians start at the market. Three more start on each of sixteen blocks. The new scale is 30% larger than [the earlier street view](Market55.jpg), with the [same player camera](Market.jpg). Walking collisions, targeting, foot placement and physical limbs use the new dimensions.

[At impact](Impact.jpg) · [On the street](AfterCut.jpg)

[Blood](../../src/vesperport/blood.js) starts at the torso on the fatal hit, following the existing cast wind-up. A tapered crimson fan separates into individual drops over 0.41 s. Gravity curves their paths. Each segment checks the first surface it hits and leaves a dark irregular mark in the surface’s local coordinates. The mark follows a loose panel as it turns. It clears when that panel splits or is recalled. A larger pool forms when the torso settles, grows for 2.26 s and darkens over 14 s. Drops expire after 1.65 s in flight. Small marks last 24 s and pools last 48 s, shrinking over the last 2 s. Reviving a resident immediately clears their remaining marks and airborne drops. The effect is stylized and keeps the body intact.

Two instanced draws use opaque geometry and the existing depth buffer. The wet edge is a highlight in the material. Desktop reserves 360 drops and 760 marks, touch reserves 150 and 340. New hits reuse the oldest slots once full. Reduced motion uses five slower drops per hit, down from nineteen on desktop or twelve on touch.

Both clips use the game renderer and the original audio mix. Crowd starts from staged positions with camera cuts, a timed alarm and two scripted casts. The simulation determines the escape routes, impacts and recoveries. Voices isolates expressions and speech at a fixed location. The full gameplay recording above uses normal controls and the HUD.

## Night Watch

Try [the market](Market.jpg) first. Slice a shop pier, suspend the collapsing floor and turn to face the opposite wall. Release the stone into a cask. Rebuild the road under the rubble to send it moving again.

The optional [Night Watch](Hunter.jpg) sends one to five flying Wardens per wave. Their eyes lock onto the spot you occupied 1.43 seconds before firing. Break line of sight, move aside, dash with 4, or pull one out of the air with 2 and throw it through a building. A Warden shot can break your cover. Survive the wave to recover one point of mirror integrity. Three hits without recovery return you to free play with the district intact in its current state. Restart the pursuit at any time.

[City records](Records.jpg) tracks twelve challenges. The browser stores unlocks and your best pursuit locally when storage is available. A reset rebuilds the district. The preview and the offline file may keep separate records.

## Play

| Input | Action |
| --- | --- |
| WASD, Shift | Walk or sprint |
| Drag, arrows, wheel | Look around and zoom. P locks the mouse. Escape releases it. |
| Space, F, C | Jump, toggle flight, descend. Space climbs while flying. |
| E near a carriage | Ride on the roof. WASD drives, Shift brakes and E leaps off. Dismount to cast. |
| Click, 1–6 | Cut or cast where the reticle points |
| Q, then Q | [Hold](Still.jpg) up to 72 loose objects within 34 m, then [launch](Rain.jpg) them at the reticle. Wait for an active ultimate to finish first. |
| V | Start or dismiss the Night Watch. On touch, use the pause menu. |
| Tab or Escape, M | Grimoire and pause, toggle sound |

On touch, drag the view, use the left stick and tap a seal. The vertical buttons control altitude. The ride control appears near traffic. Sound unlocks on the first gesture. Landscape is easier to play.

## The six spells

The cast starts at zero. The table gives seconds from the start. Hand light and carved slivers build over the first 49% of the windup. A lane, tether, flight path, suspended arch or closing lid marks the threatened area. The buildup dips over the final 104–23 ms before contact. The impact starts physics, sound and a brief camera response. The last column gives the start and end of the fade. Dust remains attached to individual impacts after the cast ends.

| Key and spell | Shape and colour | Contact and payload | Fade |
| --- | --- | --- | --- |
| 1 · Silk Guillotine | Crossed blades of ink, scarlet silk and white glass | 0.39. A [diagonal cut](Silk.jpg) drives nearby bays inward and can kill bystanders. Edge hits leave cracks. | 0.56–0.88 |
| 2 · The Thief’s Hand | Six plum tethers, amethyst facets, silver highlights | 0.57. Steal up to six pieces. Recast to hurl them at another point at 0.37. | 0.86–1.18, return 0.63–0.95 |
| 3 · City of Yesterday | Blue-black, sea glass and pearl threads | 0.79. Recall the fallen within 14 m and restore damaged structures from their original pieces. The four fragments of each fractured panel sew back together. | 2.06–2.38 |
| 4 · Through the Flock | Folded black wings, mulberry and rose | 0.37–0.86. Veyra breaks through a corridor up to 23 m long, reforming at the other end. | 0.96–1.28 |
| 5 · Inverted Vespers | Hanging Gothic arches, indigo tracery and blue-white lancets | 1.27 reverses gravity. 2.46 slows the ascent. 3.55 drives the suspended objects down. | 4.22–5.32 |
| 6 · The Last Witness | Winged black mirror, copper iris and gold feathers | 2.40 reads the street. Opposing facades fold together progressively through the 3.36 toll. 4.40 throws the debris down the street. | 4.90–6.00 |

Both ultimates have an 11 s cooldown from cast start. Each Warden brought down removes 2.4 s from both remaining cooldowns. The second press of 2 is part of the same ability.

## Simulation

The district has 16 buildings with 5 bell towers, 18 carriages, 108 pedestrians and 1,837 initial building, street and vehicle bodies. The 480 paving slabs lift away from a fixed foundation. Each of 18 lantern strings can fall if either supporting bay gives way. The sea and the distant skyline are scenery. All four sides have individual piers or bays. Two sides per building have open passages, and the ground-floor stalls and powder casks can be reached inside. Upper floors use floor plates without fully furnished apartments.

The [support model in NVIDIA Blast](https://docs.omniverse.nvidia.com/kit/docs/blast-sdk/latest/docs/api/introduction.html) informed the structure design. Vesperport implements its own support rules in [district.js](../../src/vesperport/district.js). A missing pier can be bridged. A broken run removes support from the floors, walls and roof above it. Damage propagates from the bottom up. Each loose section becomes a rigid body in Rapier. The [character controller](https://rapier.rs/docs/user_guides/javascript/character_controller/) handles travel over debris. [Collision events](https://rapier.rs/docs/user_guides/javascript/advanced_collision_detection_js/) trigger secondary impacts based on the moving body's mass and incoming speed. The simulation uses 1/60 s steps. During a large collapse the solver drops from four passes to three, then two, and checks for piles that have come to rest. A new impulse can wake them. The render loop processes at most two physics steps per frame to keep input responsive. Sustained frame rates below 30 FPS can slow simulation time.

A hard collision can split an airborne shop, arcade, floor or window bay into four convex pieces. [fracture.js](../../src/vesperport/fracture.js) clips the original triangles, mouldings and colours to each piece. Children inherit the parent's linear and angular motion. The extra fragment budget is 448 live pieces. Once full, other panels still fall and collide as whole bays. Restoring them frees capacity. Large roofs, trees and vehicles stay in one piece per module. The collision shapes approximate ornamental details. Repeated patterns and this fixed set of cuts are visible in heavy rubble. Repair temporarily makes returning pieces non-solid. Traffic stops and turns back when blocked. Pedestrians flee locally and can still get stuck in rubble.

[Residents](../../src/vesperport/residents.js) detect approaching debris along a short projected path, [react to the alarm](Reaction.jpg) and [split up to escape](Escape.jpg). They check the street at two heights, avoid neighbours and crouch if trapped. They can still get stuck in dense rubble. Silk, the flock, both ultimates, blasts, fast vehicles and falling debris can kill.

Each [fallen resident](../../src/vesperport/fallen.js) has a torso with head collision and eight hinged limb segments. The physics rig uses the avatar’s measured limb lengths. Shoulder and hip movement is simplified to a hinge plane. Fallen bodies collide with the world and debris and ignore other fallen bodies. City of Yesterday checks both the current position and the original point of impact. It removes the joints, rotates the avatar upright, brings it back to the impact site and lets it resume walking.

The [avatar renderer](../../src/vesperport/avatars.js) shares geometry and texture atlases between copies of the same character. The nine user-supplied VRoid Studio VRM 1.0 exports each retain their own 54 humanoid bones and 16 selected expression channels. The [conversion script](../../work/vesperport/prepare-citizens.py) preserves the close mesh and skin weights, reduces texture sizes and combines materials for three or four draws before shadows. [Mesh simplification](../../work/vesperport/distant-citizens.mjs) produces a single skinned draw at a distance, with about 5,500 to 9,800 triangles. The switch to the lighter model happens past 21 m on desktop or 15 m on touch. The close model returns at 19 m or 13 m respectively. Facial animation uses the close mesh. These are local game derivatives. The original exports are unchanged. Hair and cloth motion is procedural. Some clothing can intersect knees during sharp turns or large strides.

## Picture and sound

The [maples](../../src/vesperport/garden.js) have folded leaves on branch clusters. Windows have recessed curtains, stone and slate have surface variation, and the [wet street pass](../../src/vesperport/rain.js) uses screen depth to reflect moving residents and masonry. Reflection detail drops out at screen edges. A cask takes 0.23–0.414 s to detonate after it breaks free. [Fire and debris](../../src/vesperport/cinders.js) expand from the blast point, light nearby surfaces on desktop and fade over 1.64 s. The camera responds to nearby collapses and explosions.


The player uses the existing [Veyra GLB](../../public/assets/veyra.glb), skeleton, fitted costume, mirror and [arm and finger rig](../../src/veil/actor.js). The player adds distance-driven leg targets, lift, bank, landing compression, spring-driven cloth and seven cast tracks including the throw. The [renderer](../../src/vesperport/lens.js) resolves opaque colour and depth before the separate transparent scene. Glass samples the reflected screen colour. Ribbons and dust use depth fades. The desktop path uses half-float targets when supported, 2× MSAA, selective bloom at threshold 1.09, strength 0.32, radius 0.28 and the optical impact pass. The touch path removes MSAA, reduces resolution, the atlas and ribbon count, and skips the full-screen impact frame. Reduced motion disables camera punch, hitstop and optical impact. Static scenery, sky and architecture are original procedural Three.js geometry and materials. The reflection is screen-space.

[Stable Audio 3 Medium prompts](../../work/sound/vesperport/generate.py) use local MLX, SAME-L, eight steps and seeds 721103–721112. Ten new sources include [stone](../../public/sfx/vp_masonry.wav), [the gravity vault](../../public/sfx/vp_vault.wav), [the mirror impact](../../public/sfx/vp_moon.wav), [reverse porcelain](../../public/sfx/vp_memory.wav), the street bed and engine. The remaining supporting cues come from the existing game. The audio graph ducks effects under speech and limits overlapping explosions.

[ElevenLabs dialogue and take IDs](../../work/sound/vesperport/dialogue.py) use Akiko in Japanese, Eleven v4. [Remember the city](../../public/sfx/vp_remember.wav) plays on 3, [Invert heaven and earth](../../public/sfx/vp_invert.wav) on 5, and [Black moon, bear witness](../../public/sfx/vp_witness.wav) on 6.

[NPC voice close-up](Voices.mp4) · [At rest](Portraits.jpg) · [Nana](Warning.jpg) · [Atsushi](Alarm.jpg) · [Fuuka](Panic.jpg)

For these camera checks the harness positions three townspeople side by side and cues the same voices used on the street. Each head has an independent blink, eyes, brows and a separate mouth. The mixer samples each decoded line 60 times per second. The jaw follows the smoothed amplitude and playback speed of the voice at its actual audio start time. This approximates emphasis and silence. It does not distinguish phonemes. A dying speaker fades out. The mixer lowers crowd voices while Veyra speaks.

[Resident takes and prompts](../../work/sound/vesperport/residents.json) use ElevenLabs Eleven v4 in Japanese to match Akiko. The service reported 710 credits for two takes each of Nana, Atsushi and Fuuka. [The edit](../../work/sound/vesperport/residents.py) splits the first take of each into four cues. Listen to [a warning to run](../../public/sfx/vp_nana0.wav), [a wall giving way](../../public/sfx/vp_atsushi1.wav), [a startled cry](../../public/sfx/vp_fuuka1.wav) and [a reaction after revival](../../public/sfx/vp_nana3.wav). The mixer uses distance, stereo position and a minimum interval between calls. An earlier shout can briefly overlap a new line.

[Six additional Stable Audio 3 Medium cues](../../work/sound/vesperport/rumble.py) use seeds 817401–817406 on the same local runner. They cover [a powder blast](../../public/sfx/vp_powder.wav), timber strain, glass, [tower collapse](../../public/sfx/vp_avalanche.wav), suspension and the distant crowd.

## Checks for the bundled recording

The offline aiming check drags the mouse to aim at an approaching pedestrian, clicks to cast and presses 3 to recall the same resident. It reads the simulation without positioning anyone. See [the recorded hit and recovery](results.json) for travel distance, joints, blood and recall counts. The separate neighbour check positions one casualty, waits for someone to return, then triggers a new alarm to verify that they leave.

The other browser checks enter Vesperport from Expeditions, return and open the original Veyra encounter. With networking disabled, the portable file loads and the test boards a carriage, drives, jumps off, flies, descends and resets the district. A separate flight targets all five bells. Night Watch covers taking a Warden with 2, launching debris, reaching wave two, losing three integrity points and restarting. The accelerated physics check observes 90 seconds of idle traffic and then auto-aims Silk at locked Wardens until wave seven. That check skips rendering and human aiming.

The [offline gameplay recording](../../Vesperport.mp4) uses continuous browser input, the HUD and the Web Audio compressor output. The H.264 video is encoded at 1280 × 720 and 60 fps. Actual browser frame rates vary by stage, as shown below.

## Visual review

The following scores are an art review on a scale from 0 (missing) to 3 (showcase). The captures follow similar routes in different plays. Their camera positions and the state of the buildings differ.

| Category | Earlier | Current | Evidence and limits |
| --- | ---: | ---: | --- |
| Art direction | 2 | 2.5 | [Lanterns, gold trim and the orrery](Market.jpg) repeat the clock motif at street level. |
| Veyra | 2.5 | 2.5 | [Original](before/Theft.jpg) and [current](Theft.jpg) retain the same hair, mirror, costume and rig. Debris can obscure her. |
| Hazards and enemies | 1.5 | 2 | [Warden](Hunter.jpg) has a distinct locking eye and wing profile. Waves reuse one model. |
| Interactions | 2 | 2.5 | [Suspended rubble](Still.jpg) stays visible before release. The HUD counts the available projectiles. |
| District | 1.5 | 2.5 | [Earlier ride](before/Ride.jpg) and [current ride](Ride.jpg) show new tree silhouettes and overhead layers. Blocks still share a kit. |
| Materials | 1.5 | 2 | [Market](Market.jpg) shows wet pavers, aged walls and warm window recesses. Close faces remain stylized. |
| Lighting | 2 | 2.5 | [Silk](Silk.jpg) shows contact shading and reflected colour. Reflections depend on visible geometry. |
| Effects and motion | 2.5 | 2.5 | Compare [Witness](Witness.jpg), [bloom off](NoBloom.jpg) and [motion](Motion.jpg). Large collapses can hide the target. |
| Interface | 2 | 2 | [Records](Records.jpg) and [touch](Touch.jpg) expose new actions. The narrow layout has little space for hints. |
| Performance evidence | 2 | 2.5 | [Previous](before/results.json) and [current](results.json) desktop runs include full frame submissions and timings. Hardware coverage is limited. |

The [per-stage measurements](results.json) include peak submitted triangles, draw calls, frame intervals and in-game sound starts. The number of collapsing structures and casualties varies across runs. Foliage, reflections, shadows and large piles of articulated bodies remain costly. Touch emulation skips multisampling. No physical phone, low-end GPU or hour-long play session was tested.

## Reproduce

1. Install dependencies with `npm ci`, including meshoptimizer for the distant skins. To refresh the converted assets after changing the supplied VRMs, run `python3 work/vesperport/prepare-citizens.py` with NumPy and Pillow installed. Run `npm test` and `npm run sandbox`. The latter writes the self-contained Vesperport.html. The exit button links back to the neighbouring Aerfall.html. The original offline game is only rebuilt by `npm run offline`.
2. Run `npm run preview -- --port 5191 --strictPort` and then `sh qa/vesperport/verify.sh`. The browser harness drives the menu, keyboard, mouse and emulated touch paths and records normal and bloom-disabled frames. The boarding check places Veyra beside a moving carriage before using gameplay controls. QA controls require the qa query parameter.
3. Run `sh qa/vesperport/movie.sh` to capture an uninterrupted offline run with Chromium's screencast and the Web Audio compressor output. ffmpeg writes H.264 and AAC. The cast sequence uses live inputs. Screenshots and timing reports are in work/record/port. Frame timings are browser animation callbacks on this Mac. Touch emulation shares the Mac GPU.
4. Run `node qa/vesperport/street-reel.mjs` for the staged street clip, then `PORTURL='http://127.0.0.1:5191/?mode=sandbox&qa' node qa/vesperport/voices.mjs --reel` for the optional staged voice close-up. The clip records the WebGL canvas and in-game audio together.
5. Run `node qa/vesperport/report.mjs` after both checks to collect the evidence and refresh the table below. The capture and checks require a local Chrome installation. Vite warns about the size of the single JS bundle, which includes the physics runtime for the offline edition.

## Recorded runs

[Continuous sequence](Motion.jpg) · [Pulling the facade free](Theft.jpg) · [Witness](Witness.jpg) · [Bloom off](NoBloom.jpg) · [Touch](Touch.jpg) · [Rubble](Rubble.jpg) · [Roof ride](Ride.jpg) · [Dawn](Dawn.jpg)

| Mode | FPS | p95 ms | Draw calls | FX draws | Loose | Chain | Support | Splits | Repairs | Deaths | Revivals | Dialogue requests |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome · 1280 × 720 | 52.9–60.3 | 36.4 | 171 → 209 | 13 | 1430 | 592 | 430 | 189 | 250 | 40 | 6 | 5 |
| Touch emulation · 844 × 390 | 55.0–60.2 | 26.7 | 146 → 165 | 11 | 1095 | 425 | 308 | 138 | 66 | 29 | 1 | 6 |
| Bloom off · 1280 × 720 | 47.3–60.2 | 58.1 | 158 → 182 | 13 | 1210 | 605 | 291 | 167 | 160 | 43 | 5 | 6 |
| Offline recording · 1280 × 720 | 47.8–60.1 | 51.2 | 171 → 201 | 13 | 1342 | 555 | 417 | 154 | 169 | 34 | 3 | 5 |

All four runs used the Apple M4 Pro via ANGLE Metal. FPS shows the range of means across stages. The p95 column shows the worst stage's 95th percentile interval between animation callbacks. Draw calls go from idle to the largest total observed in a frame. FX draws include the separate transparent scene only. The [per-stage data](results.json) includes draw calls, submitted triangles, audio triggers, decode failures and browser errors.

Loose counts cumulative detachments, including pieces that were repaired and fell again. Chain and support count detachments caused by collisions and lost support respectively. Splits count bays broken into four smaller bodies. Deaths can include a second fall after revival. Dialogue requests precede distance and overlap checks. The counts object in the data records actual audio starts. Different inputs and timing produce different outcomes. The bloom comparison uses two independent runs. On a separate offline flight, the test aimed at the five bell housings with the mouse, stole and threw each one with key 2, and waited for the HUD to show “Dawn restored”.
