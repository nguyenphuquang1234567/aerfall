# Thiên Xích

[Play](../../Aerfall-Thien-Xich.html) · [Play without attack effects](../../Aerfall-Thien-Xich-NoFX.html) · [Blender file](../../work/skymeasure/Thien-Xich.blend) · [Measured runs](results.json)

The point, the butt, the grip and a single boot take turns supporting the action. The readable pause at the top of R is the only moment when Liora can afford to look around. The foot that balances her becomes the foot that launches the spear.

## Watch

| Local capture | What to look for |
| --- | --- |
| [J → Q → E → F → R](../../Aerfall-Thien-Xich.mp4) | Live Training, 1920 × 1080, with stereo game audio. R starts at 5.99 s. The plunge hits at 10.37 s. |
| [Same inputs with attack effects off](../../Aerfall-Thien-Xich-NoFX.mp4) | A separate live run with the same 13 contacts. The scarf, spear streamers, scenery, dummy recoil and sound remain. |
| [Half-speed movement study](../../Aerfall-Thien-Xich-0.5x.mp4) | Silent, 1600 × 900 at 60 fps. The game advances at 1/120 s per frame. Each take gets its entire recovery. Q starts at 3.90 s, E at 7.43 s, F at 11.58 s and R at 15.88 s. |

The two real-time recordings use browser input, the game canvas and the Web Audio output bus. They exclude the HTML HUD. Chrome recorded variable frame rates. Both game loops averaged 59.9 fps. The encoded videos averaged 54.2 and 58.7 fps. The third video is a frame-stepped review of the 60 Hz Blender poses and their runtime interpolation. MP4s and the full capture logs are local outputs excluded by Git.

## Hand inspection

Open the [offline animation viewer](../../work/skymeasure-viewer/Skymeasure-Anim-Viewer.html). Pick **Tay phải** for the right arm or **Tay trái** for the left. Pause with Space and step with the arrow keys. The viewer solves the grip before applying travel, as the game does.

[The arm solver](../../work/skymeasure/arms.py) fits each action as a whole. It spreads the load across the shoulder, elbow and forearm. During a flourish the blade follows the hand. During a vault the planted point stays fixed. F brings the other shoulder forward for the catch. Each shoulder plate has one rigid bone. Other weapons retain the original skeleton and weights.

Wrist deflection measures the angle between the forearm and the line from the wrist to the base of the middle finger. A straight hand reads 0°. These measurements document the earlier wrist repair, before the shoulder pass.

| Motion | Frame | Before | After |
| --- | ---: | ---: | ---: |
| Thrust 1 | 5 | 127.4° | 23.8° |
| Sweep 2 | 12 | 137.8° | 23.3° |
| Double Cut | 10 | 141.7° | 4.3° |

[The regression check](arm-check.mjs) samples both wrists at 120 Hz in the viewer and in a linked in-game combo. It also checks forearm and wrist rotation between samples, the closed glove's alignment to the shaft and the width of each skinned shoulder plate. Across 1,845 individual poses and 1,315 combo samples, peak wrist deflection stayed within 24°. The grip direction stayed within 12.9° of the shaft while closed. These measurements do not test every glove triangle for contact.

### Shoulder motion

The left arm uses joint angles keyed in the moving chest frame. The keys guide the elbow through a guard, a reach, a withdrawal or a balancing pose. During F, the second hand blends onto the shaft before it closes. On release the fingers and guiding arm follow the same blend. The right arm can draw the spear back further with the elbow down.

The check measures the angle of the upper arm behind the plane through the shoulder perpendicular to the chest's forward direction. It also projects the shoulder-to-wrist vector onto that direction. This makes the measurement consistent while upside down or turning. In the solo clips and combo, the left upper arm travelled at most 9.2° behind the plane. The left wrist stayed at least 5.0 cm in front of it. The right upper arm stayed within 27.9° behind the plane. The free-arm clearance check measures distances between joint segments and the shaft axis. It does not measure the outer surface of the glove or armour.

| Pose | Earlier left wrist position | Revised left wrist position |
| --- | ---: | ---: |
| Thrust 1, frame 13 | 20.3 cm behind | 6.9 cm ahead |
| Three Roads, frame 84 | 22.5 cm behind | 18.3 cm ahead |
| Burglary of Heaven, frame 119 | 26.7 cm behind | 24.3 cm ahead |

## Camera

Training opens in profile. The camera follows the space between Liora and her opponent, keeping the same heading and pitch through every attack, cancel and recovery. Dragging the view still sets a new angle. The training dummy fades only where it blocks the fighter. This works with attack effects off. The spear has no impact shake, roll or field-of-view kick.

R rises with the extending shaft, closes in on the balancing foot and eases back for the catch and dive in a single take. **Reduce camera motion** holds a wider view during the aerial sequence. Terrain clearance can still lift the camera outdoors.

[The camera test](camera.mjs) measures the camera's world direction every 1/60 s through J × 3, Q, E, F, R and 1.5 s of recovery. It sums absolute angular changes so a turn followed by its reversal still counts. Before the change, a locked Training combo travelled 532.36° horizontally with a 61.54° single-frame turn. The same combo now measures under 0.01° on each axis. The test repeats with reduced motion, without lock and after a manual turn.

## Choreography and effects

All markers below are action frames at 60 Hz. Hitstop briefly holds that clock.

| Move | Anticipation | Trajectory | Contact | Follow-through | Recovery |
| --- | --- | --- | --- | --- | --- |
| Cloud Vault | 0–10, sink and counterwind | 10–14, point down | 14, plant in stone | 14–36, glove slides up the fixed shaft. Invert, twist, strike back at 62 | 65–87, carry the reversed hips into the next move |
| Three Roads | 0–8, bias the first flank | 8–18, drive the tip in | 18 and 44, point then butt on opposite sides | 50–82, butterfly twist into a low rising thrust | 86–104, unwind from the split stance |
| Wayward Needle | 0–17, load the throw | 19–54, spin the free weapon over a retreating cartwheel | 54, catch. Brace with the other hand before extending | 76–84, two-handed pierce and hold | 84–109, contract the shaft and open the left hand |
| Burglary of Heaven | 0–43, windmill hit at 20 then stake | 43–119, extend into an inverted press and perch | 119–164, balance and salute. Flick from the boot, catch at 208 | 208–260, take the sun into the blade, invert again and plunge | 260–318, 78 ms hitstop on contact, rebound, twirl, settle |

- **Q** uses oxblood, lacquer red and hot gold. Carved cloud crests rise from the actual plant. A soft mask around the projected hips keeps the fighter visible. Frames 23–49 can avoid one hit.
- **E** uses ink, blue-green silk and gold leaf. Instanced folded swallows peel off the grip and blade paths. The opposite end traces the second strike. Link out at frames 20–26 or 46–51, or choose the final flank before frame 54.
- **F** uses dark teal, vermilion and ivory. Four pleated opera banners fold behind the shoulders and a narrow bundle of threads defines the extended axis. Frames 17–55 parry one eligible strike, refresh Q and add 50% to F.
- **R** uses midnight blue, cinnabar and warm gold. The spear, flock, clouds and impact fragments occupy the 3D scene. The mountains, pagodas, sun and woodcut exposure are a depth-aware screen treatment. The sun contracts toward the projected blade. The grounded tip leaves the frame while the camera follows the ascent to the cap. Reduced motion uses one wider view with the exposure punch disabled.

The kit shares Aerfall's opaque depth pass, half-float color buffer where supported, procedural atlas, selective bloom and local impact distortion. The scene uses two MSAA samples on desktop and none in touch mode. The bright pass starts at 1.05 with 0.34 bloom contribution. Effect geometry and instance buffers are reused.

## Source and rebuild

[Blocking](../../work/skymeasure/score.py) describes the pelvis, torso, head, grips, planted feet, airborne leg poses and weapon spin. [Blender bake](../../work/skymeasure/studio.py) builds editable blocking curves and nine solved actions against Liora's existing rig. Select the armature and a **Skymeasure |** action in the Action Editor. The file opens on R at frame 146. The object curves show an example approach from 4.2 m. The browser evaluates the route against the actual range and obstacles.

From the repository root, run `sh work/skymeasure/bake.sh` with Blender 5.3, Node and the project dependencies. Set `BLENDER` if the executable lives outside the default macOS application path. This regenerates the blend, the three-part spear GLB, the sampled motion binary and the vault lookup table. A second Blender process reopens the saved file and checks both stakes, the cap, the upper arms and both wrists through all nine actions. Edit the source tracks before rebaking since the script replaces the blend.

[Stable Audio 3 prompts](../../work/skymeasure/foley.py) use the Medium model with the local MLX runner, same-l decoder, eight steps and seeds 7270–7284. Set `SA3_MLX` to the runner's `optimized/mlx` directory and run `python3 work/skymeasure/foley.py`, then `python3 work/skymeasure/cut.py`. The latter requires NumPy, SciPy and SoundFile. The 15 trimmed 44.1 kHz stereo effects are in `public/sfx/tx_*.wav`. No score was added. The main gameplay capture measured −13.5 LUFS integrated and −1.4 dBTP. Playback checks cover decoding, cue crossings, mixer output, mute, suspension and cleanup.

## Evidence

| Chrome run | Hits | Damage | Spear sound starts | Peak effect draws | Loop fps |
| --- | ---: | ---: | ---: | ---: | ---: |
| Training, linked combo | 13 | 23,414 | 74 | 6 | 59.9 |
| Training, no attack FX | 13 | 23,414 | 74 | 0 | 59.9 |
| Touch, reduced motion, bloom off, Q through R | 9 | 21,111 | 61 | 6 | 60.0 |

The desktop pass peaked at 39 total draws, with 33 at the initial idle view. All three Training runs returned to zero effect draws. An earlier check in Boss Rift and Expeditions also ran through the seven attacks. They registered 10 and 6 contacts against live targets. Each mode separately registered all three hits of R in a fresh encounter. These were short combat checks on Chrome for macOS. Touch was emulated at 844 × 390. Physical phones and full boss clears remain untested.

Across 2,561 sampled poses on the flat training floor at 30, 60 and 120 Hz, the worst locked left-palm distance from the shaft axis was under 2.12 mm, including half frames. At 60 Hz it was under 2.02 mm. Right-hand contact stayed within 0.001 mm in the sampled solo moves. The right sole cleared the cap by up to 3.46 mm. Q and R planted point drift stayed under 0.001 mm. These checks measure the sockets, soles and pin locations, without certifying all cloth or terrain intersections.

The checks caught a missed kick pose, a second turn on Q cancellation, target occlusion during the reverse E pass, lifting of the plant during hand release, and interpolated heel penetration. The HUD checks also caught a touch dodge button obscuring the parry timer and cinematic controls blocking a paused reset. The production preview now checks both viewport layouts. A simulated incoming blow exercises the parry and Q refund in the dev build.

## Repeat the checks

Run the dev server on port 5297. The scripts use Playwright with Chrome, FFmpeg and ffprobe. The static preview check uses port 5397. Run these from the repository root.

```sh
npm test
npm run offline
mkdir -p work/record/skymeasure/offline
CAPTURES=work/record/skymeasure/offline/ npm run checkbuild
node qa/skymeasure/offline.mjs
node qa/skymeasure/interactions.mjs
node qa/skymeasure/camera.mjs
node work/skymeasure-viewer/build.mjs
node qa/skymeasure/arm-check.mjs
TAKE=wrists node qa/skymeasure/hands.mjs a5 b12 c10 e34 f76 f76L q14 r83 r264
for hz in 30 60 120; do HZ=$hz node qa/skymeasure/measure.mjs; done
TAKE=release LINK=1 HD=1 node qa/skymeasure/live.mjs
TAKE=clean LINK=1 HD=1 BARE=1 node qa/skymeasure/live.mjs
TAKE=phone TOUCH=1 QUIET=1 NOBLOOM=1 node qa/skymeasure/live.mjs
TAKE=rift MODE=rift SOLO=1 NOFILM=1 node qa/skymeasure/live.mjs
TAKE=field MODE=expeditions SOLO=1 NOFILM=1 node qa/skymeasure/live.mjs
for mode in rift expeditions; do TAKE=duel-$mode MODE=$mode LINK=1 NOFILM=1 node qa/skymeasure/live.mjs; done
node qa/skymeasure/study.mjs
d=work/record/skymeasure
cp "$d/release/live.mp4" Aerfall-Thien-Xich.mp4
cp "$d/clean/live.mp4" Aerfall-Thien-Xich-NoFX.mp4
cp "$d/study/study.mp4" Aerfall-Thien-Xich-0.5x.mp4
for name in release clean phone; do ffmpeg -hide_banner -nostats -i "$d/$name/live.mp4" -af 'ebur128=peak=true' -f null - 2>"$d/$name/ebu.log"; done
node qa/skymeasure/summary.mjs
```

For stills, use `NOHUD=1 TAKE=poses node qa/skymeasure/frames.mjs q e f r`. Set `BARE=1` to inspect animation and `LINK=1` to inspect E immediately after a vault. Keep the two launch shortcuts next to `Aerfall.html` and its eleven asset scripts. A web host can serve the contents of `dist/` after `npm run build`.
