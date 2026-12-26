# Fulmen · The Skybell

[Play offline](../../Aerfall-Fulmen.html) · [Training combo](../../Aerfall-Fulmen.mp4) · [Steal a hit from Ilyra](../../Aerfall-Fulmen-Duel.mp4) · [Full Ilyra fight](../../Aerfall-Fulmen-Ilyra.mp4) · [When Heaven Rings](../../Aerfall-Fulmen-Finale.mp4) · [Impact comparison at 0.4×](../../Aerfall-Fulmen-R-Compare.mp4)

![The thunderbird unfolding after the second toll](thunderbird.jpg)

## How to play

Throw with **Q**. Keep moving and press **J** or left click to send the hammer through an enemy from a new direction. Each remote hit takes 0.34 s off F. The hammer stays where you left it when you change targets. In Expeditions it stops at solid cover and returns automatically if you move more than 21 m away.

Choose who closes the gap.

- **Q** calls the weapon to your glove. Tap attack during **Catch** to bank one chime, shorten E by 2.15 s and swing immediately. Holding the button repeats the combo. A catch needs a fresh press.
- **E** takes Liora to the hammer. Steer around the target in flight. At 1.75 m or higher you can steal one dodgeable hit per flight and turn it into a chime. Unavoidable boss mechanics still apply.
- **F** at the apex of E trades the dive for three airborne rebounds. An attack or regular skill started above 0.52 m gains 23% damage. F and R each spend all stored chimes, up to three, for 13% more damage per chime.
- **R** turns the hammer into the clapper of a suspended bell. On **Ring**, press attack or tap the scene. If the final dive connects, its damage increases by 25% and Q and E refresh.
- **Space** interrupts regular attacks after 0.16 s. A hammer in flight can catch up with the moving hand during the dodge.

For the aerial counter in the [short duel](../../Aerfall-Fulmen-Duel.mp4), catch the first return, wait for the red lanes of Crossed Strings, then use E about half a second before the first impact. The recording registered the interception 0.536 s into E at 2.51 m with 18,640 HP. F spent both chimes. The sequence dealt 25,707 damage without losing health.

## Motion and effects

The [animation tracks](../../src/fulmen/pose.js) store hip loading, spine rotation, both arm directions, turn, knee tuck and shaft angles. The [rig](../../src/fulmen/rig.js) distributes twist across the wrist and forearm, opens the fingers on release and rotates the airborne weapon around the head. Every catch converges on the moving palm. A history of the head and both striking faces drives the wake. World coordinates preserve the flight path when the origin moves to a new enemy.

The palette moves from indigo enamel through cyan to white. Gold identifies a return, stored charge or release. Times are measured from the start of each action, before hitstop.

| Move | Windup and tell | Contact | Follow-through and release |
| --- | --- | --- | --- |
| Basic string | Wind the shoulder and turn the hips. Follow the two outer edges of the hammer. | Sweep at 0.174 s, backhand at 0.186 s, turning finish at 0.319 s in their respective clips. | Recover over the forward leg. The last swing breaks the surface and sheds chips. |
| Q · Cast & Call | Contract sparks toward the glove. Release at 0.154 s and open paired vanes on the head. | Pass through at 0.318 s. A return crosses at 0.233 s. | The head hovers beyond the target or returns through the glint at 0.153–0.411 s. |
| E · Skyhook | Release at 0.115 s. Two rows of folded feathers open from the upper spine. | Cross at 0.326 s, catch at 0.469 s. | Branch into another move or dive at 0.821 s. The knees compress as the ground splits. |
| F · Cross Peal | Strafe, lift and cast into the two split conductors. | Three hits at 0.249, 0.543 and 0.827 s. Each rebound forces the next set of jaws apart. | Catch from 0.817 to 1.047 s, then follow through across the body. |
| R · When Heaven Rings | [Raise the hammer](cast.jpg) and launch at 0.625 s. Chains lower the [bell](bell.jpg). | Strike opposite lips at 1.374 and 2.575 s. Press attack from 1.79 to 2.49 s. | The shell splits into 48 sections. The bird folds for a dive, exposure dips, the floor lifts and a 78 ms hitstop lands at 3.985 s. [Gold wings rise](dawn.jpg) and the hammer returns at 4.61 s. Recovery ends at 5.46 s. |

The shell has three curved courses per sector, engraved enamel, a tilting crown and separate fragment trajectories. The thunderbird has a solid breast, head, bill, talons and articulated feather rows. The wings lag the shoulder, fold into the dive and reopen at dawn. A separate painted horizon sits behind the stage. Geometry and animation run in [belfry.js](../../src/fulmen/belfry.js) and [raptor.js](../../src/fulmen/raptor.js).

### Thunderbird

[Watch the full cast](../../Aerfall-Fulmen-Thunderbird.mp4) · [Front and three-quarter views, original on the left](thunderbird-detail.jpg)

The head, hooked bill and breast share the existing Pinions draw. [The surface shader](../../src/fulmen/mantle.js) follows the bird through the dive, shading the eyes, cheek markings and breast feathers. Short vanes use fewer segments to leave room for the curved profile and layered crest. [The triangle check](../fulmen.test.js) counts the bird in isolation across all three batches. The desktop version went from 4,080 to 4,066 triangles and the touch version from 2,316 to 2,248.

### Final strike

![The two return strokes at the hammer faces](impact.jpg)

- **3.27–3.78 s**. The original mesh grows about the head as the bird folds into its dive. The diamond lights first, followed by the inlay running towards the two striking faces.
- **3.78–3.985 s**. The horizon darkens. Fine leaders attach to the moving faces. A timed Ring grows the hammer to 5.06× its held size. The ordinary cast reaches 4.32×.
- **3.985 s**. The top spike plants in the terrace. The iron and impact samples land together. A brief blue exposure change runs on real time through the 78 ms combat freeze. The scarf and rim light respond to the discharge.
- **3.985–4.326 s**. [Two branching channels](../../src/fulmen/returnStroke.js) climb from the hammer to the clouds as shorter arcs run through the floor. [Hinged slabs](../../src/fulmen/fault.js) lift along shared fracture lines. Each samples the original paving in the opaque color buffer and checks depth to avoid projecting the fighter onto the stone. This is temporary visual geometry. Movement and collision stay unchanged.
- **4.164–5.345 s**. The left channel follows the returning head under the wing. A filament connects the grip to the palm on the turn. Liora catches at 4.61 s, yields at the elbow and brings the head down beside her hip. The stones settle and the seams cool. Pressing another move during recovery can shorten the effect.

Eight reusable dynamic batches share the existing procedural atlas, camera axes and one pooled light. The opaque pass writes scene depth before the effect pass. Surface shaders use it for fading intersections and contact edges. The second pass has its own depth buffer for overlap between the bell, metal and feathers. Aerfall's half-float path uses 2× MSAA on desktop, quarter-resolution selective bloom starting at 1.05 with strength 0.34, and a projected distortion pulse. Touch skips multisampling and reduces vane subdivisions, branches, fragments and feather counts. Reduced motion removes roll and recoil, holds a wider view and attenuates the exposure change.

## Source material

- [Hammer concept](../../work/meshy/fulmen/concept.png) and [storm panorama](../../work/art/fulmen-sky.png) were generated for this kit. The [original prompts](../../work/art/fulmen.txt) preserve the working name used during concept development.
- One [Meshy image-to-3D job](../../work/meshy/fulmen/request.json) used T2.5 with N1 texturing for 15 credits. The [source GLB](../../work/meshy/fulmen.glb) and [game GLB](../../public/assets/fulmen.glb) both have 12,031 triangles, 10,038 vertices and a 2048² color texture. The packer fits the leather wrap to the glove, moves the pivot and encodes the texture as JPEG.
- [Stable Audio 3 Medium](../../work/sound/fulmen/generate.py) ran locally on MLX with SAME-L, eight steps and seeds 473510 through 473529. [The mix](../../work/sound/fulmen/mix.py) trims and layers 20 source takes into 17 stereo cues at 32 kHz. Listen to the [throw](../../public/sfx/fu_cast.wav), [catch](../../public/sfx/fu_catch.wav), [bell](../../public/sfx/fu_bell.wav) and [final impact](../../public/sfx/fu_fall.wav).
- The game pans moving cuts and plays an additional iron impact and bass transient on contact. The last strike reuses the Stable Audio 3 takes. A lower thunder layer follows the impact, followed by quieter brass and a left-to-right return. The live desktop finale captured Web Audio alongside the browser frames at −11.2 LUFS integrated and −1.1 dBTP.

## Verification

[Desktop finale](../../Aerfall-Fulmen-Finale.mp4) · [Landscape touch finale](../../Aerfall-Fulmen-Finale-Touch.mp4) · [Reduced-motion portrait](../../Aerfall-Fulmen-Finale-Portrait.mp4) · [Bloom off](../../Aerfall-Fulmen-Finale-Ink.mp4) · [Rig measurements](measurements.json)

Playwright used Chrome on macOS with real-time keyboard or touch events. The touch viewports emulate phones. Physical handsets and other browsers remain untested. The recorder observes combat state and records the sound graph. The separate frame sampler advances simulation manually.

- The keyboard and touch combos each registered 19 hits, 30,143 damage and all 17 Fulmen cues. Each standalone timed finale dealt 11,343 damage. The offline launcher reproduced that number with networking disabled. The preview build dealt 9,769 without Ring.
- The earlier full Ilyra run entered every phase, dealt 110,000 damage and won with 11,100 HP. It used keyboard inputs chosen from the current boss tells. The other five boss checks cover selection, entry and the first damaging throw.
- The offline shortcut and compiled site loaded Training, Expeditions and all six boss stages. The offline keyboard and touch checks exercised the entire ten-style rotation. A dev-only field run spawned two enemies, changed target, dodged, chained attacks and cast R.
- The 30, 60 and 120 Hz checks sampled 5,667 simulation frames. Each rate covered nine returns to the hand. The lowest point of the inverted hammer reached 0.0181 m above the training plane. Running clearance stayed above 0.293 m over 216 samples. During recovery after the final catch the largest frame-to-frame rotation was 13.67° at 60 Hz. The largest held grip-to-socket distance was below 10⁻¹² m. This measures socket registration and floor clearance. It does not guarantee finger or clothing clearance in every pose.
- The spine stayed inside the viewport during the sampled non-cinematic moves. Two repeated ultimates produced matching position checks at eleven times across all eight batches. The test also checks all active vertex attributes at those samples and confirms that both new layers draw while the spike is planted. No batch overflowed. Pause suspended audio and simulation, reset cleared the post and active voices, and a swap hid the hammer and its effects.

Counts below include the scene. FX counts include other actors' effects. The peak of each counter is taken independently.

| Run | Idle draws | Peak draws | Peak FX draws | Peak triangles | FX draws at end |
| --- | ---: | ---: | ---: | ---: | ---: |
| R · desktop | 46 | 51 | 6 | 686,186 | 0 |
| R · bloom disabled | 46 | 48 | 6 | 686,183 | 0 |
| R · landscape touch | 46 | 52 | 6 | 695,345 | 0 |
| R · portrait, reduced motion | 40 | 43 | 6 | 665,495 | 0 |
| Desktop combo | 46 | 49 | 6 | 676,156 | 0 |
| Landscape touch combo | 46 | 49 | 6 | 676,022 | 0 |
| Ilyra interception | 41 | 56 | 16 | 475,844 | 1 |

The training runs held 108 geometries and 26 textures. The effects share the storm atlas and one light. The touch path uses 32 segments per main channel, 27 stone splinters and 51 floor cells. Desktop uses 64 segments, 52 splinters and 101 cells. Reduced motion skips the short flash and optical impulse, keeps a steady view during the dive and updates the smaller branches at 7 Hz. Portrait framing keeps the near edge of the terrace outside the image. These measurements describe this machine and scene.

## Reproduce

Run from the repository root. Keep the offline launcher beside Aerfall.html and all nine asset files. The videos and intermediate frame sequences are local outputs.

```sh
npm test
npm run offline
npm run checkbuild
node qa/kasane/arenas.mjs --fulmen
TOUCH=1 node qa/kasane/arenas.mjs --fulmen training rift
npm run dev -- --port 5197 --strictPort
```

In a second terminal with Chrome and FFmpeg installed, run the motion checks and captures.

```sh
export BASE=http://127.0.0.1:5197/
node qa/fulmen/verify.mjs
node qa/fulmen/frames.mjs
DEV="$BASE" node qa/kasane/arenas.mjs --fulmen expeditions
sh qa/video.sh --fulmen
sh qa/video.sh --fulmen --touch
sh qa/video.sh --fulmen-duel
sh qa/video.sh --fulmen-clear
sh qa/video.sh --fulmen-finale
sh qa/video.sh --fulmen-finale --touch
RING=1 FRAMES='{"r":[3.91,3.99,4.03,4.13,4.265,4.51,4.72]}' node qa/fulmen/frames.mjs impact
NOBLOOM=1 sh qa/video.sh --fulmen-finale
QUIET=1 sh qa/video.sh --fulmen-finale --portrait
```

Repack the supplied mesh with `node work/pack.mjs fulmen`. Rebuild the cues from the supplied WAVs with `python3 work/sound/fulmen/mix.py` and NumPy/SciPy. The generation script requires a local Stable Audio 3 optimized MLX checkout and skips existing takes.
