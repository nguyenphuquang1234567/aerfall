# Aporia · The Last Witness

[Play the local build](../../Aerfall-Aporia.html) · [Controls and damage rules](../../README.md#aporia--magic-staff) · [Before and after](../../Aerfall-Aporia-VFX-Compare.mp4) · [Desktop](../../Aerfall-Aporia-VFX.mp4) · [Touch landscape](../../Aerfall-Aporia-VFX-Touch.mp4) · [Touch portrait](../../Aerfall-Aporia-VFX-Portrait.mp4)

The staff has a split brass crown, a dark enamel shaft and a tiny rotating star at its centre. Each spell begins at that star. When the final blow of the ultimate lands, the returning point of light grants **Foresight**. Gold rims mark the next Q, E or F. The first available spell you choose jumps to its gold release on one press. You can hold the charge through normal attacks or a style change. It does not stack. A miss or a blocked final blow gives no charge.

The four paths in Parallax take their cue from [Hubble's four images of one quasar](https://science.nasa.gov/asset/hubble/the-gravitational-lens-g2237-0305/). The two arcs around the shadow in The Last Witness reference [NASA's animation of a lensed accretion disk](https://science.nasa.gov/svs/black-hole-with-accretion-disk-visualization/). The staff and its spell graphics are generated in Three.js. The ray paths and the eye are stylized.

## From the socket to the hit

Timings use the action clock in [moves.js](../../src/aporia/moves.js). An early release jumps forward to the held pose. The world clock, cooldowns and contact events keep their original order. The crystal key sounds at the start of each gold window. The cue is backed by two moving diamonds, a text prompt and the gold skill icon.

| Cast and values | Anticipation | Telegraph | Hold and contact | Payload | Aftermath |
|---|---|---|---|---|---|
| Basic chain · navy, sky blue, ivory | Three wrist strokes | Twin filaments follow the tip | Contacts at 0.259, 0.285, 0.424 s in separate casts | Forked comets follow curved paths | Fragments fan out and fade as the glove resets |
| [Parallax](../../src/aporia/prism.js) · indigo, cyan, gold | Draw the staff back to 0.32 s | Two banks of four folding prisms bracket the lane | Auto release at 0.94 s, beam launches at 0.998 s and hits at 1.086 s | Four paths converge and the aligned shot opens wider | Filaments taper off by 1.46 s, hand settles at 1.55 s |
| [Stolen Hour](../../src/aporia/dial.js) · violet, turquoise, brass | Sand streams uphill and two hands wind back | Twelve enamel plates frame the hourglass as the diamonds meet at 0.58 s | Release at 1.12 s, glass contracts 1.156–1.234 s before the 1.248 s hit | Glass flips over and the ward sends any intercepted strike to the target | At 1.697 s the shell splits into 272 rotating panes. Chips disperse by 2.18 s |
| [Roche Limit](../../src/aporia/nova.js) · ink, rose and blue, pearl | Two textured suns rise on opposing paths | Braided trails and solar arcs trace their orbit | Auto release at 1.27 s, bridge forms at 1.313 s and hits at 1.418 s | The stars spiral together and shrink by 1.826 s | Collision at 1.902 s sends two curling plasma jets in opposite directions. Sparks cool by 2.37 s |
| [The Last Witness](../../src/aporia/witness.js) · sapphire, amber, white | At 0.16 s the camera finds the star moving from the left palm to the crown | Reverse angle at 1.12 s, 32 feathers unfold from 1.91 s and the disk opens at 2.046 s | Pupil contracts at 3.186 s, wings fold by 3.926 s, darkness holds from 3.987 to 4.065 s | A [lance](../../src/aporia/fall.js) strikes at 4.078 s with 92 ms of hitstop and splits into rising blades | Light drains from the fissures. A confirmed final hit returns one star by 5.045 s. Normal play returns at 5.68 s |

## Rendering and sound

- [Model](../../src/aporia/staff.js) and [body poses](../../src/aporia/pose.js) use the animated right palm. The same world-space tip drives the charge, local light and returning star. Character rim lighting and the scarf react to casts.
- The opaque pass supplies scene depth. [Filaments and instances](../../src/aporia/ink.js), the [hourglass](../../src/aporia/glass.js) and [folded surfaces](../../src/aporia/folds.js) draw into a separate target. Depth softens contact edges and keeps the caster visible. Prisms, clock, glass, suns, feathers, blades and fissures use 3D geometry. The fissures leave collision and terrain intact. Glints face the camera.
- The prisms, enamel plates, plasma and feathers share a dynamic buffer of 3,600 vertices on desktop and 2,100 on touch. Their raised edges and centre spines bank with the cast. The extra batch costs at most one draw. Portrait mode lifts the outer feathers to keep their tips in frame.
- [The sky](../../src/aporia/sky.js) projects a world point into the existing opaque copy pass. Stars, lens distortion, the disk and the iris use screen-space shading at that point. The 3D contours follow the same projected centre and radius. Directional rays on confirmed hits reuse that pass and the shared impact pulse. A smaller flash preserves colour at contact. HDR uses half floats where supported, with an 8-bit fallback. Quarter-resolution bloom starts at 1.05 and mixes at 0.34.
- One seeded RGBA noise and flow atlas measures 256 × 256 on desktop and 192 × 192 on touch. Touch uses fewer particles and ribbon segments, no MSAA and 38% lens displacement. Desktop uses 2× MSAA. Reduced motion keeps the shoulder view and disables lens displacement, the exposure dip, camera recoil and shockwaves. Geometry and shaders use the existing rendering pipeline and one shared cast light.
- Stable Audio 3 Medium on MLX generated [14 stereo takes](../../work/sound/aporia/generate.py) with SAME-L, eight steps and seeds 642091–642104. The [mix script](../../work/sound/aporia/mix.py) trims and filters each take, adds fades and exports PCM16 at 32 kHz. The game applies stereo movement, pitch, ambience ducking and contact cues. Listen to the [key](../../public/sfx/ap_key.wav), [choir](../../public/sfx/ap_choir.wav) and [collapse](../../public/sfx/ap_creation.wav).

## Playtest

The [desktop](desktop.json), [touch landscape](touch.json) and [touch portrait](portrait.json) traces record live input, simulation markers, the Web Audio clock and draw counts during an uninterrupted chain. Each sequence lands 12 hits for **29,807 damage**. Each plays 47 Aporia cues covering all 14 decoded samples. The recordings capture the game's stereo output after the compressor. The files use H.264 at 60 fps and 48 kHz stereo AAC.

| Chrome on macOS | FX draws at rest → peak → end | Total draws at rest → peak | Total triangles at rest → peak | Audio peak |
|---|---|---|---|---|
| 1280 × 720 desktop | 1 → 5 → 1 | 52 → 57 | 661,366 → 689,334 | −1.2 dBFS |
| 844 × 390 emulated touch | 1 → 5 → 1 | 52 → 57 | 661,366 → 686,502 | −1.3 dBFS |
| 390 × 844 emulated touch | 1 → 5 → 1 | 46 → 52 | 651,649 → 665,726 | −1.3 dBFS |

The whole-scene counts include the environment and vary with the camera. All three captures used HDR and scene depth. The renderer reported 90 geometries and 19 textures at rest, at peak and after the combo. The FX peak rose from four to five draws during E and F. R peaked at four. Touch input and the mobile rendering settings ran on the Mac GPU. No physical phone was tested.

- In the desktop clip, [Parallax](Parallax.jpg) hits at 3.45 s. [Stolen Hour](StolenHour.jpg) [shatters](Shatter.jpg) at 5.53 s and [Roche Limit](RocheLimit.jpg) erupts at 7.85 s. The casting close-up starts around 9 s. The [eye and wings](Witness.jpg) fill the sky around 12 s. The [lance and fractures](Judgment.jpg) follow at 12.8–13.5 s. The last Q spends Foresight in one press after the light returns to the staff.
- [Ilyra's Crossed Strings](Ilyra.jpg) landed during the ward with no manual game clock or injected damage. Liora kept 18,640 HP. The two contacts dealt 994 + 1,793 + 2,180 = 4,967. A separate controlled expedition hazard added 977, for a total of 3,764.
- [Rig and combat measurements](checks.json) cover normal attacks, dash, Q, E, F and R over 885 sampled frames. The maximum wrist-to-grip distance error was under 0.000001 m. The lowest sampled staff endpoint in training was 0.206 m above ground. The camera check projects Liora's hips during the wide shot at five casting distances between 2.2 m and 10.9 m.
- Compared Q, E, F and R with bloom enabled and disabled. Also checked [portrait framing](Portrait.jpg), [reduced camera motion](Reduced.jpg), pause, mute, reset and switching styles. Dashing during the shatter clears the glass. Reset now restores the shared camera recoil clock. Replaying R at 3.32 s after F produced identical wing vertex positions.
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
node qa/aporia/frames.mjs q1.15-gold q1.15-gold-off e1.836-gold e1.836-gold-off f2.044-gold f2.044-gold-off r3.264 r3.264-off r4.367 r4.367-off
node qa/aporia/frames.mjs --touch --portrait
node qa/aporia/frames.mjs --reduce
sh qa/video.sh --aporia-vfx
sh qa/video.sh --aporia-vfx --touch
sh qa/video.sh --aporia-vfx --portrait
```

The capture tools use Playwright with Chrome. Encoding requires FFmpeg. The VFX recordings use `work/record/aporia/vfx/` and preserve the earlier Aporia clips. The comparison places the earlier recording on the left and aligns the four impacts with the new desktop run on the right. The MP4 files are local outputs ignored by Git.
