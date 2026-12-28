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

// Share pronation with the forearm as the fist turns over. This correction
// peaks with a straight arm and relaxes as the elbow absorbs the impact.
const armRoll = (side, offset, after, flex) =>
  -side *
  smoothstep(offset, -10, 0) *
  (1 - smoothstep(after, 1, 23)) *
  (51 - 15 * smoothstep(flex, 25, 123))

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
      [-25, 0.6, -0.47, 0.64, -0.03, 0.48, 0.88, 46],
      [-20, 0.58, -0.67, -0.46, -0.15, 0.36, 0.92, 28],
      [-16, 0.55, -0.54, -0.68, -0.11, 0.21, 0.98, 17],
      [-10, 0.57, -0.66, -0.64, -0.11, 0.18, 0.99, 13],
      [-7, 0.6, -0.67, -0.55, -0.1, 0.175, 0.99, 16],
      [-5, 0.58, -0.79, -0.09, -0.2, 0.49, 0.86, 29],
      [0, 0.1, -0.06, 1, -0.02, 0.04, 0.99, 56],
    ])
    // Switch from chest space to the glass normal during extension.
    const phi = (first ? 24 : 26) * deg
    const axis = frame(v(0, 0, -1), v(s * Math.sin(phi), -Math.cos(phi), 0))
    const plane = roll((s * mirrorYaw) / deg).multiply(axis)
    const twist = s * (phi / deg - 90 + 6)
    const reach = phrase([
      [0, 1.7, -1.2],
      [1, 1.7, -1.2],
      [2, 4, -2],
      [3, first ? 27 : 19, -9],
      [first ? 5.15 : 6.2, first ? 63 : 68, -17],
      [hold - 1, 28, -10],
      [hold, 9, -5],
      [hold + 4, 26, -17],
      [hold + 12, 52, -24],
    ])
    // Load the clavicle, drive the shoulder through the strike and let
    // it recoil as the elbow bends against the pane.
    const lead = phrase([
      [-28, 0],
      [-17, -15],
      [-11, -25],
      [-7, -23],
      [-5, -20],
      [-4, -19],
      [-3, -18],
      [-2, -13],
      [-1, 1],
      [0, 30],
      [1, 30],
      [2, 25],
      [5, 14],
      [hold, 11],
      [hold + 11, 0],
    ])
    // Shoulder to knuckles in the fixed frame of the target pane.
    const snap = phrase([
      // frame, bearing, elevation, elbow plane, elbow flex
      [-8, first ? 75 : 82, -13, 45, 138],
      [-7, first ? 65 : 68, -12, 46, 138],
      [-6, first ? 54 : 57, -10, 39, 139],
      [-5, first ? 43 : 46, -8, 35, 139],
      [-4, 29, -6, 31, 135],
      [-3, 16, -4, 25, 105],
      [-2, 6.5, -2, 22, 71],
      [-1, 1, -1, 22, 37],
    ])
    // Aim the entire reach first. The two segments form a triangle.
    // Its angle at the shoulder puts the elbow below the line to the fist
    // even as the rib cage turns through it. Roll is applied separately.
    const upperLength = b[side + 'ForeArm'].position.length()
    const lowerLength = b[side + 'Hand'].position.length() + b[side + 'HandMiddle1'].position.length()
    function extend(t) {
      const [yaw, pitch, tilt, flex] = snap(t)
      const bearing = mirrorYaw - yaw * deg
      const along = v(-s * Math.sin(bearing), 0, -Math.cos(bearing))
      const lateral = v(s * Math.cos(bearing), 0, -Math.sin(bearing))
      const down = along
        .clone()
        .multiplyScalar(Math.sin(pitch * deg))
        .addScaledVector(y, -Math.cos(pitch * deg))
      const direction = along
        .multiplyScalar(Math.cos(pitch * deg))
        .addScaledVector(y, Math.sin(pitch * deg))
      const pole = down
        .multiplyScalar(Math.cos(tilt * deg))
        .addScaledVector(lateral, Math.sin(tilt * deg))
      const offset = Math.atan2(
        lowerLength * Math.sin(flex * deg),
        upperLength + lowerLength * Math.cos(flex * deg),
      )
      const upper = frame(direction, pole).multiply(hinge(-offset / deg))
      return { upper, flex }
    }
    const collar = b[side + 'Shoulder']
    for (let j = -28; j <= hold + 11; j++) {
      const i = start + j
      position(i)
      const axis = y
        .clone()
        .applyQuaternion(b.Spine2.getWorldQuaternion(q()))
        .applyQuaternion(collar.parent.getWorldQuaternion(q()).invert())
      frames[i][bones.indexOf(collar)].q.premultiply(q().setFromAxisAngle(axis, s * lead(j)[0] * deg))
    }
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
      const joint = shoulder.getWorldQuaternion(q())
      const [lift, bend] = reach(t)
      let upper, angle
      if (t < 0) {
        const upperDir = v(-s * ux, uy, uz).normalize()
        const foreDir = v(-s * vx, vy, vz).normalize()
        upper = b.Spine2.getWorldQuaternion(q()).multiply(frame(upperDir, foreDir.clone().negate()))
        angle = upperDir.angleTo(foreDir) / deg
        if (t > -9) {
          // Transfer the folded arm into the pane frame before it opens.
          const strike = extend(t)
          const weight = smoothstep(t, -9, -7)
          upper.slerp(strike.upper, weight)
          angle = T.MathUtils.lerp(angle, strike.flex, weight)
        }
      } else {
        upper = plane.clone().multiply(hinge(-lift))
        angle = lift - bend
        if (after > 0)
          upper.premultiply(
            joint
              .clone()
              .multiply(releaseInverse)
              .slerp(q(), 1 - smoothstep(after, 0, 12)),
          )
      }
      const swivel = T.MathUtils.lerp(-s * turn, twist, smoothstep(t, -8.85, -2.4))
      // Split axial roll between the humerus and radius. The elbow
      // still bends about its anatomical hinge before this redistribution.
      const untwist = armRoll(s, t, after, angle)
      upper.multiply(roll(untwist))
      const lower = roll(-untwist).multiply(hinge(angle)).multiply(roll(swivel))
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
      [-3, 23],
      [2, 21],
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
            [-20, 26],
            [-11, 63],
            [-7, 68],
            [-4, 53],
            [-2, 32],
            [0, 23],
            [4, 25],
            [8, 9],
            [19, 0],
          ]
        : [
            [-43, 0],
            [-33, 12],
            [-25, 29],
            [-15, 51],
            [-7, 56],
            [0, 32],
            [5, 35],
            [10, 22],
            [21, 0],
          ],
    )
    for (let j = -43; j <= 39; j++) {
      const i = Math.round(step.at * fps) + j
      position(i)
      // Let the gusset fold around the point of the elbow, away from
      // the inside of the bend. Both helpers pivot at the elbow.
      const row = frames[i]
      const fore = row[forearm].q
      const release = j - Math.round(step.hold * fps)
      const fold = smoothstep(j, -30, -14) * (1 - smoothstep(release, 5, 28))
      const extend = smoothstep(j, -11, -1) * (1 - smoothstep(release, 2, 19))
      const flex = y.angleTo(y.clone().applyQuaternion(fore)) / deg
      // The inner lining clears the joint first. The outer fabric follows
      // as the elbow opens, three frames later.
      const crease = smoothstep(flex, 89, 141) * smoothstep(j, -27, -16)
      const tuck = crease * (1 - smoothstep(j, -4, 0))
      const lining = crease * (1 - smoothstep(j, -7, 0))
      // Counter the upper arm roll at the fabric seam. The two sleeve
      // sections can now fold without winding the blue band around the arm.
      const delta = roll(armRoll(s, j, release, flex))
        .multiply(hinge(24 * tuck))
        .multiply(roll(s * (40 + 25 * extend)))
      row[upper].q.slerp(delta, fold)
      row[inner].q.slerp(roll(s * (22 - 12 * extend)), fold)
      row[upper].p.y += (0.003 * tuck) / queenScale
      row[upper].p.z += ((s < 0 ? 0.018 : 0.019) * tuck) / queenScale
      row[inner].p.add(
        v(0, 0, (0.011 * lining) / queenScale)
          .applyQuaternion(hinge(flex))
          .applyQuaternion(fore.clone().invert()),
      )
      // Swing the free sleeve clear of the ribs on the second punch.
      if (side === 'Left') {
        // The rear panel catches the extending thigh as the torso stops.
        const flare = smoothstep(j, -7, 0) * (1 - smoothstep(j, 2, 10))
        row[bones.indexOf(b.Skirt051)].q.premultiply(hinge(-1.5 * flare))
        const other = b.RightSleeve1
        const direction = z
          .clone()
          .applyQuaternion(b.Spine2.getWorldQuaternion(q()))
          .applyQuaternion(other.parent.getWorldQuaternion(q()).invert())
        const open = smoothstep(j, -23, -11) * (1 - smoothstep(j, 2, 14))
        row[bones.indexOf(other)].q.premultiply(q().setFromAxisAngle(direction, -open * 51 * deg))
      }
      // Let the short front locks skim the inside of the shoulder.
      // Only the right side has the bow next to the ear.
      const lift = side === 'Left' ? smoothstep(j, -8, -1) * (1 - smoothstep(j, 2, 12)) : 0
      const turn = fringe(j)[0] + lift * 12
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
