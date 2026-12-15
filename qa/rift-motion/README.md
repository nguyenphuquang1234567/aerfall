# Boss Rift movement study

[Comparison at 60 fps](Boss-Rift.mp4) · [Mirelle and Sayo portraits](Faces-restored.jpg)

The left side shows revision `226da15`. The right side shows the current motion. Each seven-second shot uses the same game simulation and follow camera. Liora, her scarf and the effects layer are hidden for visibility. Audio is omitted. Each boss approaches, attacks, then turns in place to follow a moving target.

| Start | Boss | Movement sample for Cascadeur |
| --- | --- | --- |
| 0 s | Ilyra | [Approach and Reprise](Cascadeur/Ilyra.fbx) |
| 7 s | Mirelle | [Leap and Briar](Cascadeur/Mirelle.fbx) |
| 14 s | Sayo | [Leap and Half-Light](Cascadeur/Sayo.fbx) |

Each FBX contains the first four seconds of the new take, including 240 frames of skeletal motion at 60 fps. Arena travel is baked into Hips. Props, runtime facial shading, cloth shaders and effects remain in Three.js. Blender reimports each FBX and checks the hips, head, hands, ankles and knees against the recorded game coordinates on every frame. The game continues to sample the motion in real time so the boss can react to the player.

## Reproducing the checks

Run the following from the project root while the development server is running on port 5177. The optional `--film` flag adds JPEG frames. Use `TAKE=before PORT=5191` with the same capture script and a separate server running the earlier revision to compare both takes.

```sh
node qa/rift-motion/capture.mjs --bones
node qa/rift-motion/check.mjs
node qa/rift-motion/bake.mjs
blender --background --factory-startup --python-exit-code 1 --python qa/rift-motion/export.py
```

The motion check measures changes in the distance and direction each joint travels between consecutive frames in the boss's local arena. It checks the start of a leap and Sayo's recovery separately. The numbers describe skeletal motion sampled at a fixed interval. They do not measure rendering performance.
