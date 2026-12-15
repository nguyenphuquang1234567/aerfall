# Boss Rift · Sayo and Mirelle

[T2.5 and T3](../t3/faces.jpg) · [Earlier T2.5 comparison](faces.jpg) · [Orbit test](Profiles.mp4) · [Effects comparison](vfx.jpg) · [Bloom disabled](bloom.jpg) · [Fight highlights](Showcase.mp4)

## Faces

The game uses [T3 Preview rigs](../t3/notes.md) for both bosses. `node work/pack.mjs sayo mirelle` reprocesses the rigs under work/meshy/t3 and fits the hands before refining each face. It applies two local subdivision passes, stitches the transitions to the coarse mesh, softens the locks at cheek height, reshapes the lips in profile and recomputes normals. Matching UV boundaries share the geometric stencil. New vertices interpolate skin weights and UVs. The face receives a mask for head-relative shading, painted features and timed eyelids. Hair, earrings, clothing and the rest of the cast keep their own shading.

`node qa/polish/geometry.mjs` compares the packed assets to the source meshes after the same join step, accounting for Mirelle’s 76 mm origin adjustment. It checks attributes, index bounds, source joint order, added joints, inverse bind matrices, all thirty finger influences, bone weight sums, subdivision coverage, the repaired toe seam and the remaining body positions. Edge lengths in this table are the 95th percentile of triangle edges with both ends in the same volume around the lower face in bind pose. The measurement includes any strands in that volume. It describes mesh density, not a rating of the artwork.

| Actor | Triangles before | Triangles after | Joints | Edge length before | Edge length after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sayo | 27,646 | 48,056 | 66 | 11.84 mm | 3.85 mm |
| Mirelle | 26,784 | 39,308 | 68 | 18.11 mm | 4.32 mm |

## Effects

Sayo's opening and Ten Thousand Wings now unfold three rows of individually animated feathers on either side. A Moon Without Sound suspends two successive fractured moons over the marked positions. The rotating corona collapses into the impact, which briefly cracks the wet tiles. The four ordinary casts use different combinations of ink ribbons, feather crests, red and silver currents, and water plumes. The effects read the encounter clock and share the existing foreground attenuation around Liora.

Mirelle's Thirteenth Hour brings up beveled gears inside the marked sectors. In One Last Wish, a double clock frame rises behind the chrysalis, then a flower opens on the actual break or detonation beat. The existing combat rules, audio sources, timing and health thresholds are unchanged.

## Capture method

- With the development server at port 5177, run `node qa/polish/compare.mjs after` and `node qa/polish/compare.mjs dim fx`. The two sets sample specific casts and camera poses. The effect comparison and bloom stills are from the earlier T2.5 pass. `node qa/polish/sheets.mjs` pairs the images by pose and simulation tick.
- `node qa/polish/portrait.mjs` orbits both heads in a stationary introduction pose. The camera travels from the front to each side and back. The test hides attack effects and the two crescent props that cross the close camera.
- [Sayo](../../Aerfall-Sayo.mp4) and [Mirelle](../../Aerfall-Mirelle.mp4) are continuous Chrome captures at 1280 × 720 with the game's stereo mix. The input controller reads the cast clock and uses keyboard events. `node qa/polish/showcase.mjs` cuts between those two takes at normal speed using the timestamps from each recording.
