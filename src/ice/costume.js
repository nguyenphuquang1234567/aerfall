import { Euler, Quaternion, MathUtils } from 'three'

// Sample angles of the fitted corrective shapes, in radians from bind.
export const flexAngles = { Reach: -0.63, Lift: 0.82, Fold: 1.63 }

export function fitCostume(suit, bones) {
  const weights = suit.morphTargetInfluences
  const key = suit.morphTargetDictionary
  const { Reach, Lift, Fold } = flexAngles
  const q = new Quaternion(),
    euler = new Euler()
  function leg(side) {
    const thigh = bones[side + 'UpLeg'],
      shin = bones[side + 'Leg']
    const reach = key[side + 'Reach'],
      lift = key[side + 'Lift'],
      fold = key[side + 'Fold']
    const knee = key[side + 'Knee']
    return () => {
      // Swing of the shin's +Y axis, excluding twist.
      const { x, z } = shin.quaternion
      weights[knee] = MathUtils.clamp((x * x + z * z - 0.035) / 0.465, 0, 1.24)
      // The thigh's Y axis points down. Measure signed flexion relative
      // to the 0.053 radian bind offset, invariant to q versus -q.
      const rot = thigh.quaternion
      const r = 2 * Math.atan2(rot.w * Math.sign(rot.x), Math.abs(rot.x)) - 0.053
      const high = MathUtils.clamp((r - Lift) / (Fold - Lift), 0, 1)
      weights[reach] = MathUtils.clamp(r / Reach, 0, 1)
      weights[lift] = MathUtils.clamp(r / Lift, 0, 1) - high
      weights[fold] = high
      return MathUtils.smoothstep(r, 0.78, 1.59)
    }
  }
  const left = leg('Left'),
    right = leg('Right')
  function panel(bone, swing, flare) {
    q.setFromEuler(euler.set(-swing, 0, flare, 'XYZ'))
    bone.quaternion.premultiply(q)
  }
  // Called after resampling the cloth, including during blend-in and
  // scrubbing. Only the root of each pleat lifts. Keep the trailing folds.
  return () => {
    const L = left(),
      R = right()
    if (!L && !R) return
    panel(bones.Skirt001, 0.665 * Math.max(L, R), 0)
    panel(bones.Skirt011, 0.725 * L + 0.16 * R, 0.17 * L)
    panel(bones.Skirt111, 0.725 * R + 0.16 * L, -0.17 * R)
    panel(bones.Skirt021, 0.6 * L, 0.21 * L)
    panel(bones.Skirt101, 0.6 * R, -0.21 * R)
    panel(bones.Skirt031, 0.21 * L, 0.16 * L)
    panel(bones.Skirt091, 0.21 * R, -0.16 * R)
  }
}
