import * as T from 'three'
import { smooth } from '../combat'

// Right-hand bind axes: -X towards the knuckles, -Y into the palm, +Z
// towards the thumb. The hilt runs diagonally from the pinky to the index.
// The blade model points down -Y, with the cutting edge along X.
const palm = new T.Quaternion().setFromEuler(new T.Euler(0.04, -0.38, -Math.PI / 2, 'YXZ'))
const forward = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2)
const across = new T.Vector3(0, 1, 0)

// Curl, fan and roll of the first knuckle, then the two remaining curls.
// The shorter pinky closes nearer the palm. The thumb opposes the fingers.
const clasp = [
  [0.89, -0.248, 0.063, 0.874, 1.046],
  [1.346, -0.118, -0.187, 0.81, 1.045],
  [1.45, 0.04, -0.387, 0.767, 0.899],
  [1.319, 0.203, -0.42, 0.545, 0.901],
]

export function fencing(bones, fingers) {
  const grip = new T.Object3D()
  grip.name = 'Gambit grip'
  grip.position.set(-0.094, -0.05, 0.007)
  grip.quaternion.copy(palm).multiply(forward)
  bones.RightHand.add(grip)
  const angles = new T.Euler()
  const inversePalm = palm.clone().invert()
  const target = new T.Quaternion(),
    wrist = new T.Quaternion(),
    upper = new T.Quaternion()
  const closed = []
  function bend(bone, x, y, z) {
    closed.push([bone, new T.Quaternion().setFromEuler(angles.set(x, y, z, 'ZYX'))])
  }
  for (let i = 0; i < 4; i++) {
    const [curl, fan, roll, middle, tip] = clasp[i]
    bend(fingers[i][0], roll, fan, curl)
    bend(fingers[i][1], 0, 0, middle)
    bend(fingers[i][2], 0, 0, tip)
  }
  bend(fingers[4][0], 0.669, -0.503, 0.229)
  bend(fingers[4][1], -0.046, -0.012, 0.253)
  bend(fingers[4][2], 0.062, -0.067, 0.222)

  function pose(hold, gather, thrust, returnStep, d) {
    // The shoulder leads. Keep the point high until the last tenth of a
    // second, cut through the centre on the beat, then catch it low.
    const draw = smooth(-0.65, -0.23, d)
    const cut = smooth(-0.099, 0.099, d)
    const catchBlade = smooth(0.072, 0.23, d)
    const yaw =
      -0.23 -
      0.16 * gather +
      0.376 * thrust -
      0.28 * returnStep -
      1.42 * draw +
      3.59 * cut +
      0.08 * catchBlade
    const pitch =
      0.57 +
      0.28 * gather -
      0.58 * thrust -
      0.28 * returnStep +
      0.26 * draw -
      1.11 * smooth(-0.13, 0.07, d) -
      0.035 * catchBlade
    const bank = -0.44 + 0.29 * gather + 0.22 * thrust + 0.33 * draw - 0.97 * cut
    const cant = 0.35 - 0.1 * gather + 0.29 * thrust + 0.04 * draw + 0.23 * cut

    // Express the desired grip in the elbow's frame, accounting for the
    // actual (smoothed) spine and shoulder. Roll at the forearm. Only the
    // small side bend remains on the wrist, even during a full-speed cut.
    upper
      .copy(bones.Spine.quaternion)
      .multiply(bones.Spine1.quaternion)
      .multiply(bones.Spine2.quaternion)
      .multiply(bones.RightShoulder.quaternion)
      .multiply(bones.RightArm.quaternion)
      .invert()
    wrist.setFromAxisAngle(across, cant)
    target.setFromEuler(angles.set(-pitch, yaw, bank, 'YXZ')).multiply(inversePalm)
    upper.multiply(target).multiply(wrist)
    bones.RightForeArm.quaternion.slerp(upper, hold)
    bones.RightHand.quaternion.slerp(wrist.invert(), hold)
    for (const [joint, rotation] of closed) joint.quaternion.slerp(rotation, hold)
  }
  return { grip, pose }
}
