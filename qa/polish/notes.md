# Boss Rift · Sayo and Mirelle

[T2.5 and T3](../t3/faces.jpg) · [Earlier T2.5 comparison](faces.jpg) · [Orbit test](Profiles.mp4) · [Effects comparison](vfx.jpg) · [Bloom disabled](bloom.jpg) · [Fight highlights](Showcase.mp4)

## Faces

The game uses [T3 Preview rigs](../t3/notes.md) for both bosses. `node work/pack.mjs sayo mirelle` reads Sayo from work/meshy/t3 and Mirelle from work/meshy/mirelle-manga. Sayo keeps the original 4K image, triangle indices and UVs. Packing adjusts only the depth of recessed eye vertices. Her runtime material repairs the overlapping iris and fringe colours in head space and animates a continuous upper lash line. For [Mirelle](../clockrose/notes.md) the packer preserves the 4K texture, indices, rest positions and UVs from the new rig. The face follows the head. Blink and defeat expressions run in the material.

`node qa/polish/geometry.mjs` compares the packed assets to the source meshes after the same join step. It checks attributes, index bounds, source joint order, added joints, inverse bind matrices, all thirty finger influences, bone weight sums, rigid facial weights, separate shoes and the remaining body positions. Edge lengths in this table are the 95th percentile of triangle edges with both ends in the same volume around the lower face in bind pose. The measurement includes any strands in that volume. It describes mesh density, not a rating of the artwork.

| Actor | Triangles before | Triangles after | Joints | Edge length before | Edge length after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sayo | 27,646 | 27,646 | 66 | 11.84 mm | 11.84 mm |
| Mirelle | 29,282 | 29,282 | 68 | 15.00 mm | 15.00 mm |

## Effects

Sayo's opening and Ten Thousand Wings now unfold three rows of individually animated feathers on either side. A Moon Without Sound suspends two successive fractured moons over the marked positions. The rotating corona collapses into the impact, which briefly cracks the wet tiles. The four ordinary casts use different combinations of ink ribbons, feather crests, red and silver currents, and water plumes. The effects read the encounter clock and share the existing foreground attenuation around Liora.

Mirelle's Thirteenth Hour brings up beveled gears inside the marked sectors. In One Last Wish, a double clock frame rises behind the chrysalis, then a flower opens on the actual break or detonation beat. The existing combat rules, audio sources, timing and health thresholds are unchanged.

## Capture method

- With the development server at port 5177, run `node qa/polish/compare.mjs after` and `node qa/polish/compare.mjs dim fx`. The two sets sample specific casts and camera poses. The effect comparison and bloom stills are from the earlier T2.5 pass. `node qa/polish/sheets.mjs` pairs the images by pose and simulation tick.
- `node qa/polish/portrait.mjs` orbits both heads in a stationary introduction pose. The camera travels from the front to each side and back. The test hides attack effects and the two crescent props that cross the close camera.
- [Sayo](../../Aerfall-Sayo.mp4) and [Mirelle](../../Aerfall-Mirelle.mp4) are continuous Chrome captures at 1280 × 720 with the game's stereo mix. The input controller reads the cast clock and uses keyboard events. `node qa/polish/showcase.mjs` cuts between those two takes at normal speed using the timestamps from each recording.
