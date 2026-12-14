# Expeditions · Footwork, falls and Vael

[Watch Briarback and Frostclaw land](../../Aerfall-Landings.mp4) · [Watch the gait close-ups](../../Aerfall-Motion.mp4) · [Watch the recording with game audio](../../Aerfall-Falls.mp4) · [Open the field](http://127.0.0.1:5177/?mode=expeditions)

Move the mouse over the game while standing still. The first click on the scene or WASD key captures the cursor for continuous turning. Hold Alt or Option to operate the interface. Tab toggles target tracking. Right drag also breaks tracking. The ultimate keeps its own camera. With pointer lock denied, looking around works inside the window.

## Choreography

| Character | Ground contact in seconds | End in seconds | Motion |
| --- | ---: | ---: | --- |
| Liora | 0.66, 1.02 | 2.75 | Fall backward onto the hip, roll the shoulders down and turn the head. One leg trails the other. Hold the supine pose from 1.39 to 2.08, then dissolve and return to the regional waystone. |
| Briarback | 0.52 | 1.67 | Forelegs buckle first. The belly and chin settle against the ground with the head turned to one side. |
| Frostclaw | 0.52 | 1.67 | Legs spread as the shell drops. The pincers open and settle independently. |
| Cinderfin | 0.58 | 1.67 | Lose lift, bank and land with a trailing tail |
| Mirthcap | 0.58 | 1.67 | Spin down onto the cap and settle on one side |
| Ivory Watcher | 0.84 | 2.14 | Pitch forward with the arms trailing, then settle the crest |
| Thorn Matriarch | 0.84 | 2.14 | The rooted plant stays in place. Three necks wilt in sequence. |
| Vael | 1.36 | 3.16 | Brace on the forelegs, fold the hindlegs, lower the jaw and let the two wings settle out of phase |

The times are measured from the lethal hit on the animation clock. A hit pause can extend the wall time. Defeat cancels pending actions. A fallen creature cannot deal damage or be hit again. Ground contact plays a timed cue from the existing Stable Audio 3 library. The material and shadow share a noise cutout that follows the skin. The field's particle batches supply dust and rising sparks.

Vael uses the original Meshy model with 32 locally authored joints. [The controller](../../src/expedition/vael.js) keeps foot targets in island coordinates, solves each leg from hip to ankle and delays the wing tips, mane and tail. The stomp raises the forepaws before impact. The storm folds and spreads the wings twice or three times depending on phase. The volley follows the projectile releases. Phase three allows the last expanding ring to finish before the next cast.

Both creatures dissolve from the top down. The material and its depth pass use the same plane, aligned with the ground under the skinned pose. The [silent close-up](../../Aerfall-Landings.mp4) shows both falls at game speed, then replays each from the opposite side at reduced speed. The camera and lethal hits are staged.

## Footwork

[The leg controller](../../src/expedition/ground.js) keeps each planted foot in island coordinates. It uses the creature’s velocity and turn rate to place the next step. During the swing, the knee bends and the foot clears the ground. Briarback carries weight through the shoulder and hip, tilts the hooves with the slope and pushes off for the charge. Frostclaw can travel sideways while facing Liora and rotates its shell into each claw sweep. Their original Meshy models have 22 and 19 locally weighted joints respectively.

`node qa/ground-motion.mjs` samples the lowest weighted vertex of each foot in the bind pose and follows that same vertex on the animated mesh. The table gives mean horizontal speed over consecutive samples within 18 mm of the ground. Each straight chase lasts two seconds on the flat court at 60 simulation steps per second.

| Creature | Chase speed | Earlier drift | Current drift |
| --- | ---: | ---: | ---: |
| Briarback | 3.4 m/s | 1.077 m/s | 0.007 m/s |
| Frostclaw | 3.6 m/s | 1.827 m/s | 0.001 m/s |

The test covers patrol, chase, strafe, a half turn, a slope and two attacks at 30, 60 and 120 steps per second for each creature. A charging Briarback intentionally leaves the floor. Drift during takeoff and landing can exceed the straight chase figures.

## Reproduction and limits

Use the Vite server on port 5177 for the browser checks.

- `npm test` passed all 58 checks. Nearby creatures returning from a charge turn toward Liora and wait until the waystone transition before crossing her position. Interrupted skills, movement lock, the return to the waystone and the next attack were exercised for all five styles at 30, 60 and 120 simulation steps per second.
- `node qa/falls.mjs` interrupted skill E with a swap pending for each style in Chrome. It verified joint matrices, hidden and restored equipment, health and recovery. It also sampled all seven skinned creatures during a fatal interruption. At two samples after landing, the lowest point relative to the interpolated navigation grid ranged from −3.40 to +1.35 cm across the models. Vael's four paw meshes have individual contact checks.
- `node qa/ground-motion.mjs` also checks 160 placements per creature against the rendered terrain triangles. It tracks the trunk separately from the head, pincers and feet. At rest, the lowest torso point was at or below the surface for Briarback. The worst central shell gap for Frostclaw was 2.2 cm. Across all 320 placements, at least 100 mesh vertices per pose were within 4 cm of the surface. Local penetration reached 2.5 cm.
- `node qa/vael-motion.mjs` checked a 7.57 m approach, idle and all three casts. On the flat court, both hind ankle targets moved less than 1 mm horizontally during each stationary cast. The two front paws reached approximately 70 and 51 cm above ground during the stomp. The controller produced matching bone orientations at 0.1 s intervals for the stomp at 30, 60 and 120 simulation steps per second. These are pose comparisons. Display frame timing is measured separately.
- `node qa/mouse-look.mjs` checked idle before the first click, movement, attacks, key release, cursor release and menus in both game modes and a simulated pointer-lock failure.
- `node qa/monster-motion.mjs` checked 41 attack snapshots for finite transforms and expected effects. `node qa/trunks.mjs` retested walking and dashing into a tree.
- `node qa/field-offline.mjs` opened the 91-resource portable file with networking disabled. Both keyboard and emulated touch reached Vael, dealt damage, loaded Training Grounds and returned to the field.
- `node qa/field-soak.mjs --timing` recorded 959 animation-frame intervals in headless Chrome with Metal at 1280×720. Vael progressed through three phases beside a sky breach with scripted damage. Mean rate was 60 FPS, p95 was 16.8 ms and p99 was 16.8 ms. No interval exceeded 33.4 ms. The peak was 104 calls, 1,069,725 triangles and 10 attack warnings. This measures browser frame callbacks on this machine.
- `node qa/stride-video.mjs` renders a silent close-up at 60 steps per second with a tracking camera. The harness sets two waypoints per creature and triggers a lethal hit for Liora.
- `sh qa/field-video.sh --falls` records the live Chrome render loop and Web Audio. The harness selects encounters, positions the camera, sets health for the final hit and triggers attacks. The court passes use scripted waypoints. The cuts between habitats and the change from approach to close combat are staged. The game supplies movement, hit detection, reactions, effects, dissolution and respawn.

Terrain contact is approximate on steep slopes. Touch checks use browser emulation. No physical mobile GPU timing was collected.
