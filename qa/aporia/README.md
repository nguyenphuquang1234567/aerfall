# Aporia · The Last Witness

[Play the local build](../../Aerfall-Aporia.html) · [Controls and damage rules](../../README.md#aporia--magic-staff) · [Desktop](../../Aerfall-Aporia.mp4) · [Emulated touch](../../Aerfall-Aporia-Touch.mp4)

The staff has a split brass crown, a dark enamel shaft and a tiny rotating star at its centre. Each spell begins at that star. When the final blow of the ultimate lands, the returning point of light grants **Foresight**. Gold rims mark the next Q, E or F. The first available spell you choose jumps to its gold release on one press. You can hold the charge through normal attacks or a style change. It does not stack. A miss or a blocked final blow gives no charge.

The four paths in Parallax take their cue from [Hubble's four images of one quasar](https://science.nasa.gov/asset/hubble/the-gravitational-lens-g2237-0305/). The two arcs around the shadow in The Last Witness reference [NASA's animation of a lensed accretion disk](https://science.nasa.gov/svs/black-hole-with-accretion-disk-visualization/). The staff and its spell graphics are generated in Three.js. The ray paths and the eye are stylized.

## From the socket to the hit

Timings use the action clock in [moves.js](../../src/aporia/moves.js). An early release jumps forward to the held pose. The world clock, cooldowns and contact events keep their original order. The crystal key sounds at the start of each gold window. The cue is backed by two moving diamonds, a text prompt and the gold skill icon.

| Cast and values | Anticipation | Telegraph | Hold and contact | Payload | Aftermath |
|---|---|---|---|---|---|
| Basic chain · navy, sky blue, ivory | Three wrist strokes | Twin filaments follow the tip | Contacts at 0.259, 0.285, 0.424 s in separate casts | Narrow bolts over a curved thread | Fragments fan out and fade as the glove resets |
| Parallax · indigo, cyan, gold | Draw the staff back to 0.32 s | Two four-point lenses bracket the lane | Auto release at 0.94 s, beam launches at 0.998 s and hits at 1.086 s | Four paths cross at a single focus | Filaments taper off by 1.46 s, hand settles at 1.55 s |
| Stolen Hour · violet, turquoise, brass | Sand streams uphill inside a waisted shell | The diamonds meet at 0.58 s | Release at 1.12 s, glass contracts 1.156–1.234 s before the 1.248 s hit | Glass flips over, an intercepted strike travels from the ward to the target | Shatter at 1.697 s, chips disperse until 2.18 s |
| Roche Limit · ink, rose and blue, pearl | Two textured spheres rise on opposing paths | Braided trails draw their orbit | Automatic release at 1.27 s, bridge forms at 1.313 s and hits at 1.418 s | The stars spiral together and shrink by 1.826 s | Collision at 1.902 s, sparks cool until 2.37 s |
| The Last Witness · black, amber, white | Cut to the crystal and the caster at 0.16 s | Reverse angle at 1.12 s, disk opens at 2.046 s | Pupil contracts at 3.186 s, darkness holds from 3.987 to 4.065 s | A thread blossoms into a column at 4.078 s with 92 ms of hitstop | Ground fractures cool, one star travels back by 5.045 s, normal play returns at 5.68 s |

## Rendering and sound

- [Model](../../src/aporia/staff.js) and [body poses](../../src/aporia/pose.js) use the animated right palm. The same world-space tip drives the charge, local light and returning star. Character rim lighting and the scarf react to casts.
- The opaque pass supplies scene depth. [Filaments and instances](../../src/aporia/ink.js) and the [hourglass](../../src/aporia/glass.js) draw into a separate target. They soften intersections and highlight contact with the scene. The directional paths, glass ribs, stellar spheres, debris, eyelid contours, column and fractures are 3D. Glints face the camera.
- [The sky](../../src/aporia/sky.js) projects a world point into the existing opaque copy pass. Stars, lens distortion, the disk and the iris use screen-space shading at that point. The [3D contours](../../src/aporia/witness.js) follow the same projected centre and radius. The shared impact pass adds a local pulse. HDR uses half floats where supported, with an 8-bit fallback. Quarter-resolution bloom starts at 1.05 and mixes at 0.34.
- One seeded RGBA noise and flow atlas measures 256 × 256 on desktop and 192 × 192 on touch. Touch uses fewer particles and ribbon segments, no MSAA and 38% lens displacement. Desktop uses 2× MSAA. Reduced motion keeps the shoulder view and disables lens displacement, the exposure dip, camera recoil and shockwaves. Geometry and shaders use the existing rendering pipeline and one shared cast light.
- Stable Audio 3 Medium on MLX generated [14 stereo takes](../../work/sound/aporia/generate.py) with SAME-L, eight steps and seeds 642091–642104. The [mix script](../../work/sound/aporia/mix.py) trims and filters each take, adds fades and exports PCM16 at 32 kHz. The game applies stereo movement, pitch, ambience ducking and contact cues. Listen to the [key](../../public/sfx/ap_key.wav), [choir](../../public/sfx/ap_choir.wav) and [collapse](../../public/sfx/ap_creation.wav).

## Playtest

The [desktop](desktop.json) and [touch](touch.json) traces record live input, simulation markers, the Web Audio clock and draw counts during an uninterrupted chain. Each sequence lands 12 hits for **29,807 damage**. Each plays 47 Aporia cues covering all 14 decoded samples. The recordings capture the game's stereo output after the compressor. Both videos use H.264 at 60 fps and 48 kHz stereo AAC.

| Chrome on macOS | FX draws at rest → peak → end | Total draws at rest → peak | Total triangles at rest → peak | Audio peak |
|---|---|---|---|---|
| 1280 × 720 desktop | 1 → 4 → 1 | 52 → 56 | 661,366 → 685,960 | −1.2 dBFS |
| 844 × 390 emulated touch | 1 → 4 → 1 | 52 → 57 | 661,366 → 686,518 | −1.1 dBFS |

The whole-scene counts include the environment and vary with the camera. Both captures ran with HDR and scene depth. Touch input and the mobile rendering settings ran on the Mac GPU. No physical phone was tested.

- In the desktop clip, see [Parallax](Parallax.jpg) around 3.45 s, [Stolen Hour](StolenHour.jpg) around 5.1 s and [Roche Limit](RocheLimit.jpg) around 7.4 s. The casting close-up starts around 9 s. The [eye opens](Witness.jpg) around 11.85 s. The column and fractures follow around 12.8–13.5 s. The last Q spends Foresight in one press after the light returns to the staff.
- [Ilyra's Crossed Strings](Ilyra.jpg) landed during the ward with no manual game clock or injected damage. Liora kept 18,640 HP. The two contacts dealt 994 + 1,793 + 2,180 = 4,967. A separate controlled expedition hazard added 977, for a total of 3,764.
- [Rig and combat measurements](checks.json) cover normal attacks, dash, Q, E, F and R over 885 sampled frames. The maximum wrist-to-grip distance error was under 0.000001 m. The lowest sampled staff endpoint in training was 0.206 m above ground. The camera check projects Liora's hips during the wide shot at five casting distances between 2.2 m and 10.9 m.
- Compared Q, E, F and R with bloom enabled and disabled. Also checked [portrait framing](Portrait.jpg), [reduced camera motion](Reduced.jpg), pause, mute, reset and swapping away during recovery. Reset cleared the optical effect and the idle glint disappeared on swap.
- All 268 automated tests passed. The local HTML passed the seven-style cycle on keyboard and emulated touch. The launcher, Expeditions and all six offline duel openers ran without console or page errors. Training and Ilyra also passed on the production preview.

## Reproduction

Run from the project root. The development checks expect the Vite server on port 5177. Set `BASE` to override it. The arena check accepts a `BUILD` URL for the compiled site and otherwise opens the local HTML with network access disabled.

```sh
npm test
npm run offline
npm run checkbuild
node qa/aporia/arenas.mjs

# With npm run dev in another terminal
node qa/aporia/verify.mjs
node qa/aporia/frames.mjs q1.1 q1.1-off e1.29 e1.29-off f1.55 f1.55-off r3.3 r3.3-off
node qa/aporia/frames.mjs --touch --portrait
node qa/aporia/frames.mjs --reduce
sh qa/video.sh --aporia
sh qa/video.sh --aporia --touch
```

The capture tools use Playwright with Chrome. Encoding requires FFmpeg. Review files are written under `work/record/aporia/`. The two MP4 files are local outputs ignored by Git.
