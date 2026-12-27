import { smooth as s } from '../combat.js'
import { sever, firstKnee, lastKnee, chestDrop } from './ending.js'
const { sin, cos, max, exp } = Math
// Both shots stay on the same side of the fall. The second leaves space
// in front of the knees and holds until the last sleeve has settled.
export function lastShot(shot, f, boss, aspect, reduced) {
  const t = f.result,
    a = sin(f.yaw),
    b = cos(f.yaw)
  const width = max(1, 1.68 / aspect)
  const at = (x, y, z, h, k, l, lens) =>
    shot(x * b + z * a, y, z * b - x * a, h * b + l * a, k, l * b - h * a, lens)
  const jolt = (time) => {
    const u = max(0, t - time)
    return sin(59 * u) * exp(-19 * u)
  }
  if (reduced) {
    // Leave the entire forward fall and the far side of the hair in
    // frame without following the head or adding impact recoil.
    at(0.74 + 2.18 * width, 1.75, 0.88 + 3.91 * width, 0.74, 1.06, 0.88, 42)
  } else if (t < 1.21) {
    const pull = s(sever - 0.104, 1.25, t)
    const h = boss.face
    const lock = s(0.04, 0.46, t)
    const x = h.x * b - h.z * a,
      z = h.x * a + h.z * b
    const dx = x * (1 - s(sever - 0.06, sever + 0.34, t)) + 0.68 * pull
    const y = (h.y - 0.054) * (1 - pull) + 1.65 * pull
    const dz = z * (1 - pull) + 0.31 * pull
    const d = (1.66 - 0.405 * lock + 3.05 * pull) * max(1, 1.2 / aspect)
    at(
      dx + 0.19 * d,
      y + 0.125 - 0.019 * lock + 0.079 * jolt(sever),
      dz + 0.98 * d,
      dx,
      y,
      dz,
      39 + 4 * pull,
    )
  } else {
    const down = s(1.38, 1.88, t)
    const fall = s(2.33, 2.92, t)
    const pull = s(1.26, 4.74, t)
    const recoil = 0.055 * jolt(firstKnee) + 0.052 * jolt(lastKnee) + 0.102 * jolt(chestDrop)
    const x = 0.78 + 0.09 * fall,
      z = 0.84 + 0.48 * fall
    const h = 0.94 - 0.33 * down - 0.41 * fall
    at(
      x + (1.34 + 0.4 * pull) * width,
      1.52 - 0.18 * down + 0.55 * fall + recoil,
      z + (4.12 - 1.12 * pull) * width,
      x,
      h,
      z,
      39 - 2 * pull,
    )
  }
}
