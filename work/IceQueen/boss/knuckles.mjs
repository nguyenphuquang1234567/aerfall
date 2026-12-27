// Two mirrored punches. Build the striking arm in the plane of the glass.
// The elbow bends below and outside the fist. Keeping the knuckles square
// during compression lets the shoulder travel into the strike.
import * as T from 'three'
import { mirrorYaw, mirrorSteps } from '../../../src/ice/polar.js'
import { queenScale } from '../../../src/ice/ascent.js'
import { phrase } from './phrase.mjs'

const deg = Math.PI / 180
const v = (...x) => new T.Vector3(...x)
const q = () => new T.Quaternion()
const { smoothstep } = T.MathUtils
const y = v(0, 1, 0)

export function punches(b, bones, frames, position, fps) {
  for (const m of mirrorSteps) {
    if (!m.joint.includes('Hand')) continue
    const s = -m.side,
      first = s === 1,
      side = first ? 'Right' : 'Left'
    const start = Math.round(fps * m.at),
      hold = Math.round(fps * m.hold)
    const base = q().setFromRotationMatrix(
      new T.Matrix4().makeBasis(v(0, -s, 0), v(0, 0, -1), v(s, 0, 0)),
    )
    const plane = q().setFromAxisAngle(y, s * mirrorYaw)
    const pole = v(first ? -0.89 : -0.78, first ? 0.46 : -0.62, 0).normalize()
    const towards = (swing, roll) =>
      plane
        .clone()
        .multiply(q().setFromAxisAngle(pole, deg * swing))
        .multiply(base)
        .multiply(q().setFromAxisAngle(y, deg * roll * s))
    // Chamber, drive, take the load, reverse. The second punch has a
    // longer check before the launch into the landing.
    // Whip the folded arm out in the last five frames. The longer second
    // drive starts higher. Stop at the knuckles and let the chest keep going.
    const reach = phrase([
      [-24, 43, -24, -20],
      [-15, 84, -46, -45],
      [-9, first ? 99 : 104, -37, -39],
      [-6, first ? 97 : 100, -38, -39],
      [-4, 81, -37, -37],
      [-3, 61, -34, -31],
      [-2, 41, -28, -26],
      [-1, 22, -18, -16],
      [0, 5, -6, -5],
      [1, 10, -10, -5],
      [3, first ? 39 : 37, -30, -5],
      [first ? 4 : 5, first ? 45 : 50, first ? -34 : -36, -5],
      [hold - 2, 35, -24, -5],
      [hold, 8, -6, -5],
      [hold + 4, 19, -21, -15],
      [hold + 14, 53, -36, -30],
    ])
    const shoulder = b[side + 'Arm'].parent
    // Leave the pane in shoulder space. Continuing to aim at the glass
    // while the torso turns away would flip the upper arm through 180°.
    position(start + hold)
    const release = shoulder.getWorldQuaternion(q())
    position(start - 11)
    const pickup = shoulder.getWorldQuaternion(q())
    const curl = {}
    const digitNames = ['Index', 'Middle', 'Ring', 'Pinky']
    for (const [j, finger] of digitNames.entries()) {
      const bend = [84 + j, j === 3 ? 121 : 106 + j, j === 3 ? 36 : 63 - 2 * j]
      for (let k = 1; k <= 3; k++)
        curl[finger + k] = q().setFromAxisAngle(v(0, 0, 1), -s * deg * bend[k - 1])
    }
    // Lay the thumb across the second phalanges on the outside of the fist.
    let parent = q()
    for (const [j, target] of [
      v(0.48 * s, 0.88, -0.1),
      v(0.268 * s, 0.244, 0.94),
      v(-0.31 * s, -0.16, 0.92),
    ].entries()) {
      const axis = q().setFromUnitVectors(y, target.normalize())
      curl['Thumb' + (j + 1)] = parent.invert().multiply(axis)
      parent = axis
    }
    // On this skin the two outer finger creases sit distal to the Mixamo
    // pivots. Rotate around the crease so the last phalanx folds under the
    // fist rather than stretching the end of the glove.
    const crease = {
      Pinky1: 19,
      Pinky2: 9,
      Pinky3: 6,
      Ring1: 6,
      Ring2: 6,
      Ring3: 3,
      Thumb2: 9,
      Thumb3: 8,
    }
    for (let i = start - 30; i <= start + hold + 30; i++) {
      const t = i - start,
        after = t - hold
      const blend = smoothstep(t, -29, -13) * (1 - smoothstep(after, 3, 29))
      const closed = smoothstep(t, -25, -9) * (1 - smoothstep(after, 3, 19))
      const rot = (bone) => frames[i][bones.indexOf(b[side + bone])].q
      position(i)
      const [lift, bend, tilt] = reach(t)
      const upper = towards(lift, 0),
        lower = towards(bend, 6),
        fist = towards(tilt, 9)
      const joint = shoulder.getWorldQuaternion(q())
      if (after > 0) joint.slerp(release, smoothstep(after, 0, 14))
      if (t < -11) joint.slerp(pickup, smoothstep(-t, 11, 24))
      rot('Arm').slerp(joint.invert().multiply(upper), blend)
      rot('ForeArm').slerp(upper.invert().multiply(lower), blend)
      rot('Hand').slerp(lower.invert().multiply(fist), blend)
      for (const [name, value] of Object.entries(curl)) {
        const digit = frames[i][bones.indexOf(b[side + 'Hand' + name])]
        if (crease[name]) {
          const d = v(0, (closed * crease[name]) / (1000 * queenScale), 0)
          digit.p.add(d.clone().applyQuaternion(digit.q)).sub(d.applyQuaternion(value))
        }
        digit.q.slerp(value, closed)
      }
    }
  }
}
