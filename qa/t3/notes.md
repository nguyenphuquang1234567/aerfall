# Sayo and Mirelle · T3 Preview

[Before and after](faces.jpg) · [Five-second camera orbit](../polish/Profiles.mp4) · [Both introductions](Openings.mp4) · [Fight highlights](../polish/Showcase.mp4) · [Sayo](../../Aerfall-Sayo.mp4) · [Mirelle](../../Aerfall-Mirelle.mp4)

Both models use the original character concepts, Meshy T3 Preview with a 15,000 face target, Meshy 7 at 4096 × 4096, and Meshy finger rigging. The two model jobs used 40 credits and the two rigs used 10. [Job records](../../work/meshy/t3/) include the rig inputs and their SHA-256 hashes. The previous sources remain available under [work/meshy](../../work/meshy/) and their task IDs use the T25 suffix in [tasks.json](../../work/meshy/tasks.json).

| Boss | Editable FBX | Quads | Triangles in FBX | Runtime GLB | Runtime triangles | Joints |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| Sayo | [Fitted skeleton](../../work/meshy/t3/editable/sayo-quad-rig.fbx) | 12,605 | 2,475 | [Sayo](../../public/assets/sayo.glb) | 48,056 | 66 |
| Mirelle | [Fitted skeleton](../../work/meshy/t3/editable/mirelle-quad-rig.fbx) | 11,849 | 3,085 | [Mirelle](../../public/assets/mirelle.glb) | 39,308 | 68 |

## Files and motion

Meshy rejected direct finger rigging on the quad job, so the rigging inputs were the GLBs from those same two jobs. The original FBX files keep the mix of quads and triangles. The editable copies transfer the fitted skeleton and weights back onto the original surface and retain the original texture and UVs. The 3D assets contain the skeleton and base appearance. Eyelids, eye details, lighting and the boss choreography run in Three.js.

Sayo’s automatic rig omitted both index fingers. The packer restores three bending joints and an end marker on each hand. It also places the elbows and wrists and reweights the original glove surfaces on both bosses. Mirelle has two extra sleeve pivots so her cuffs can follow her arms independently of wrist rotation. The game uses the denser face surface and [local facial shading](../../src/rift/complexion.js). The editable FBX keeps the original polygon layout outside [Mirelle’s repaired toe seam](../clockrose/notes.md#boot-repair). The unmodified source FBX has 11,871 quads and 3,061 triangles.

## Rebuild and verify

- Run `node work/pack.mjs sayo mirelle` to produce the two game assets locally. Run `node qa/polish/geometry.mjs` to check the T3 sources, UV coordinates, weights, bind matrices, 4K textures, finger chains and [face measurements](../polish/notes.md).
- With Blender on the search path or the BLENDER environment variable set to its executable, run `node work/t3-quad.mjs` for the editable copies. The exporter reimports each FBX and checks its topology, scale, texture, UV layer, joint names, normalized weights and all 30 finger joints. The maximum vertex matching error was below 0.001 mm on each mesh.
- With the dev server on port 5177, `node qa/polish/compare.mjs t3 face` generates the new views. The local comparison uses the prior T2.5 snapshots in work/record/t3/baseline with `node qa/polish/sheets.mjs t3`. Both columns use the same lens and pose time. The camera centres vertically on the respective heads. The portrait camera hides the effects and orbiting crescents. The continuous recordings include the ordinary camera and effects.
- The two Nightbloom runs sampled 6,595 and 5,884 Chrome frames at 1280 × 720, with stereo game audio. Each used a keyboard controller reading the cast clock. Each boss cast all six attacks. The [Sayo](../sayo/notes.md) and [Mirelle](../clockrose/notes.md) checks cover all five styles separately. Touch checks use Chrome emulation.
