// Wind up relative to the turning rib cage. Switch to the mirror's
// frame as the arm extends, then let the shoulder follow the pinned fist.
import * as T from 'three'
import { mirrorYaw, mirrorSteps } from '../../../src/ice/polar.js'
import { queenScale } from '../../../src/ice/ascent.js'
import { phrase } from './phrase.mjs'

const deg = Math.PI / 180
const v = (...x) => new T.Vector3(...x)
const q = () => new T.Quaternion()
const { smoothstep } = T.MathUtils
const y = v(0, 1, 0),
  x = v(1, 0, 0),
  z = v(0, 0, 1)
const hinge = (bend) => q().setFromAxisAngle(x, -bend * deg)
const roll = (angle) => q().setFromAxisAngle(y, angle * deg)

// The elbow closes about local -X. Y follows the humerus and -Z
// points into the crook. Derive the roll *before* bending the elbow.
function frame(along, away) {
  const Y = along.clone().normalize()
  const X = v().crossVectors(Y, away).normalize()
  return q().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, v().crossVectors(X, Y)))
}

export function punches(b, bones, frames, position, fps) {
  for (const m of mirrorSteps) {
    if (!m.joint.includes('Hand')) continue
    const s = -m.side,
      first = s === 1,
      side = first ? 'Right' : 'Left'
    const start = Math.round(fps * m.at),
      hold = Math.round(fps * m.hold)
    // Pull the elbow back past the ribs in the turning chest's frame.
    // These are the upper arm and forearm directions, followed by the
    // pronation of the radius. Rows are 60 Hz frames relative to contact.
    const guard = phrase([
      [-30, 0.69, -0.26, 0.66, 0.17, 0.53, 0.85, 57],
      [-22, 0.68, -0.61, 0.4, 0.06, 0.55, 0.83, 42],
      [-16, 0.71, -0.65, -0.23, -0.1, 0.47, 0.88, 26],
      [-11, 0.71, -0.57, -0.42, -0.15, 0.39, 0.92, 16],
      [
        -7,
        first ? 0.69 : 0.73,
        first ? -0.51 : -0.39,
        first ? -0.52 : -0.56,
        -0.13,
        first ? 0.38 : 0.46,
        0.9,
        19,
      ],
      [-4, 0.84, -0.52, -0.22, 0.25, 0.35, 0.91, 38],
      [0, 1, -0.13, 0.03, 0.84, 0.29, 0.44, 52],
    ])
    // The plane fixes the fist only for the extension and rebound.
    // Drop the elbow as the shoulder closes in. An outward offset
    // lets the sleeve hang clear when the arm takes the body's weight.
    const phi = (first ? 24 : 26) * deg
    const axis = frame(v(0, 0, -1), v(s * Math.sin(phi), -Math.cos(phi), 0))
    const plane = roll((s * mirrorYaw) / deg).multiply(axis)
    const twist = s * (phi / deg - 90 + 6)
    const reach = phrase([
      [-8, 76, -43],
      [-5, 61, -40],
      [-4, 58, -37],
      [-3, 49, -31],
      [-2, 40, -26],
      [-1, 23, -16],
      [0, 5, -6],
      [1, 13, -7],
      [3, first ? 55 : 47, -12],
      [first ? 4 : 5, first ? 60 : 68, -16],
      [hold - 2, 45, -11],
      [hold, 8, -6],
      [hold + 4, 18, -13],
      [hold + 14, 44, -21],
    ])
    const shoulder = b[side + 'Arm'].parent
    position(start + hold)
    const releaseInverse = shoulder.getWorldQuaternion(q()).invert()
    const curl = {}
    const digitNames = ['Index', 'Middle', 'Ring', 'Pinky']
    const flexion = [
      [85, 98, 55],
      [85, 100, 52],
      [88, 106, 60],
      [84, 102, 54],
    ]
    for (const [j, finger] of digitNames.entries()) {
      const bend = flexion[j]
      for (let k = 1; k <= 3; k++) curl[finger + k] = q().setFromAxisAngle(z, -s * deg * bend[k - 1])
    }
    // Lay the thumb across the second phalanges on the outside of the fist.
    // Oppose the thumb at its base, then turn the pad towards the fingers.
    const thumbRoll = [54, 85, 74]
    let parent = q()
    for (const [j, target] of [
      v(0.404 * s, 0.903, -0.068),
      v(0.309 * s, 0.126, 0.97),
      v(-0.08 * s, -0.145, 1),
    ].entries()) {
      const thumb = q()
        .setFromUnitVectors(y, target.normalize())
        .multiply(roll(-s * thumbRoll[j]))
      curl['Thumb' + (j + 1)] = parent.invert().multiply(thumb)
      parent = thumb
    }
    // On this skin the two outer finger creases sit distal to the Mixamo
    // pivots. Rotate around the crease so the last phalanx folds under the
    // fist rather than stretching the end of the glove.
    const crease = {
      Pinky1: 17,
      Pinky2: 4,
      Pinky3: 1,
      Ring1: 6,
      Ring2: 6,
      Ring3: 3,
      Thumb2: 9,
      Thumb3: 8,
    }
    // Close the fan at the base of each finger, in millimetres across the palm.
    const across = { Index1: 4.6, Middle1: 1.6, Ring1: -1.9, Pinky1: -8.4 }
    for (let i = start - 30; i <= start + hold + 30; i++) {
      const t = i - start,
        after = t - hold
      const blend = smoothstep(t, -29, -15) * (1 - smoothstep(after, 3, 29))
      // The thumb wraps last, and lifts first so it never crosses the curled fingers.
      const squeeze = smoothstep(t, -27, -11) * (1 - smoothstep(after, 7, 22))
      const oppose = smoothstep(t, -20, -9) * (1 - smoothstep(after, 2, 12))
      const rot = (bone) => frames[i][bones.indexOf(b[side + bone])].q
      position(i)
      const [ux, uy, uz, vx, vy, vz, turn] = guard(t)
      const upperDir = v(-s * ux, uy, uz).normalize(),
        foreDir = v(-s * vx, vy, vz).normalize()
      const cocked = b.Spine2.getWorldQuaternion(q()).multiply(frame(upperDir, foreDir.clone().negate()))
      const [lift, bend] = reach(t)
      const drive = smoothstep(t, -7, -1)
      const joint = shoulder.getWorldQuaternion(q())
      const world = plane.clone().multiply(hinge(-lift))
      if (after > 0)
        world.premultiply(
          joint
            .clone()
            .multiply(releaseInverse)
            .slerp(q(), 1 - smoothstep(after, 0, 12)),
        )
      const upper = cocked.slerp(world, drive)
      const angle = T.MathUtils.lerp(upperDir.angleTo(foreDir) / deg, lift - bend, drive)
      const swivel = T.MathUtils.lerp(-s * turn, twist, drive)
      const lower = hinge(angle).multiply(roll(swivel))
      // Cancel the forearm's changing slope against the glass in the
      // hinge plane, independent of pronation. Allow 3 degrees of wrist roll.
      const align = (bend + 5) * smoothstep(t, -3, 0) * (1 - smoothstep(after, 0, 6))
      const wrist = roll(-swivel)
        .multiply(hinge(align))
        .multiply(roll(swivel + 3 * s))
      rot('Arm').slerp(joint.invert().multiply(upper), blend)
      rot('ForeArm').slerp(lower, blend)
      rot('Hand').slerp(wrist, blend)
      for (const [name, value] of Object.entries(curl)) {
        const closed = name.startsWith('Thumb') ? oppose : squeeze
        const digit = frames[i][bones.indexOf(b[side + 'Hand' + name])]
        if (crease[name]) {
          const d = v(0, (closed * crease[name]) / (1000 * queenScale), 0)
          digit.p.add(d.clone().applyQuaternion(digit.q)).sub(d.applyQuaternion(value))
        }
        digit.p.z += (closed * (across[name] || 0)) / (1000 * queenScale)
        digit.q.slerp(value, closed)
      }
    }
  }
}

// The train and the suspended sleeve both fan out in a bank. Guide
// the near panel around the outside of the leading thigh. The four
// simulated sleeve joints keep their independently delayed movement.
export function fitPunchCostume(b, bones, frames, position, fps) {
  for (const step of mirrorSteps) {
    if (!step.joint.includes('Hand')) continue
    const s = step.side
    const side = s < 0 ? 'Right' : 'Left'
    const sleeve = b[side + 'Sleeve1']
    const upper = bones.indexOf(b[side + 'Drape0'])
    const inner = bones.indexOf(b[side + 'Drape1'])
    const forearm = bones.indexOf(b[side + 'ForeArm'])
    const lock = bones.indexOf(b[side + 'Lock2'])
    const ribbon = bones.indexOf(b.Ribbon)
    const fringe = phrase([
      [-20, 0],
      [-12, 4],
      [-5, 13],
      [-3, 14],
      [2, 6],
      [13, 0],
    ])
    const bow = phrase([
      [-39, 0],
      [-29, 13],
      [-22, 20],
      [-16, 17],
      [-6, 0],
    ])
    const index = bones.indexOf(sleeve)
    const angle = phrase(
      s < 0
        ? [
            [-33, 0],
            [-20, 12],
            [-11, 28],
            [-7, 30],
            [-2, 15],
            [0, 14],
            [4, 21],
            [8, 9],
            [19, 0],
          ]
        : [
            [-43, 0],
            [-33, 12],
            [-25, 29],
            [-15, 34],
            [-7, 16],
            [0, 17],
            [5, 24],
            [10, 13],
            [21, 0],
          ],
    )
    for (let j = -43; j <= 21; j++) {
      const i = Math.round(step.at * fps) + j
      position(i)
      // Let the gusset fold around the point of the elbow, away from
      // the inside of the bend. Both helpers pivot at the elbow.
      const row = frames[i]
      const fore = row[forearm].q
      const flex = y.angleTo(y.clone().applyQuaternion(fore)) / deg
      const tuck = smoothstep(flex, 89, 141) * smoothstep(j, -27, -16) * (1 - smoothstep(j, -6, 0))
      row[upper].q.premultiply(hinge((s < 0 ? 23 : 27) * tuck))
      row[upper].p.y += (0.003 * tuck) / queenScale
      row[upper].p.z += ((s < 0 ? 0.013 : 0.017) * tuck) / queenScale
      row[inner].p.add(
        v(0, 0, (0.008 * tuck) / queenScale)
          .applyQuaternion(hinge(flex))
          .applyQuaternion(fore.clone().invert()),
      )
      // Let the short front locks skim the inside of the shoulder.
      // Only the right side has the bow next to the ear.
      const turn = fringe(j)[0]
      row[lock].q.premultiply(q().setFromAxisAngle(z, s * turn * deg))
      if (s < 0) row[ribbon].q.premultiply(q().setFromAxisAngle(z, bow(j)[0] * deg))
      const localZ = z
        .clone()
        .applyQuaternion(b.Spine2.getWorldQuaternion(q()))
        .applyQuaternion(sleeve.parent.getWorldQuaternion(q()).invert())
      row[index].q.premultiply(q().setFromAxisAngle(localZ, s * angle(j)[0] * deg))
    }
  }
}
