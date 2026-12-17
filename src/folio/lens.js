import { smooth, lerp } from '../combat'
const { sin, cos } = Math
const arc = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
// A portrait dolly before the first tell. Keep mouse yaw live throughout
// play, with the player in the lower third even on the outer rail.
export function endingLens(c, cam, g, a, boss, save, rot) {
  const t = a.t,
    small = c.aspect < 0.94,
    slow = cam.reduced
  const portrait = slow ? 0 : smooth(0.07, 0.71, t) * (1 - smooth(1.57, 2.94, t))
  const reveal = smooth(1.6, 2.76, t) * (1 - smooth(2.82, 4.07, t))
  const span = smooth(11.87, 12.66, t) * (1 - smooth(13.21, 14.32, t))
  const dawn = smooth(17.53, 17.94, t) * (1 - smooth(18.81, 20.07, t))
  const carry = arc(t, 12.25, 13.66, 14.25, 14.93)
  // Clear the floor for the warning, then drop toward the horizon
  // for the wingbeat. Restore the overhead angle before the inversion.
  const wings = arc(t, 14.48, 14.96, 15.32, 15.98)
  const drama = slow
    ? 0.37
    : reveal * 0.84 +
      span * (1 - 0.44 * carry) +
      0.44 * carry +
      0.55 * wings +
      0.86 * dawn +
      0.24 * arc(t, 15.58, 16.26, 17.53, 17.94)
  const on = smooth(0, 0.64, t) * (1 - smooth(a.length - (a.landingAt ? 0.58 : 1.35), a.length, t))
  const yaw = cam.yaw
  const x = g.x * 0.59 * (1 - 0.75 * drama),
    z = g.z * 0.59 * (1 - 0.75 * drama)
  const near = smooth(7.4, 13.4, g.x * sin(yaw) + g.z * cos(yaw))
  const chart = arc(t, 12.97, 14.48, 17.62, 18.34)
  const d = 14.3 + drama * 6.8 + chart * 1.36 + near * (2.51 + 2.64 * drama)
  const aim = 2.55 + 3.08 * drama - 0.68 * near
  const old = c.fov
  save.copy(c.position)
  rot.copy(c.quaternion)
  c.position.set(
    x + sin(yaw) * d,
    11.6 - 5.6 * drama + chart * 2.6 * (1 - 0.72 * drama),
    z + cos(yaw) * d,
  )
  c.lookAt(x, aim, z)
  c.fov = small ? 78 : 61 + 3 * drama + 2 * near
  if (portrait > 0) {
    // Bring the left shoulder forward for melee entries, keeping even the
    // floating weapons clear of the book. Orbit out along the short arc.
    const az = a.yaw + (a.closeUpSide ? -0.97 + 0.19 * t : 0.65 - 0.37 * t)
    const r = small ? 3.6 : 2.61
    const h = boss.focus.y
    const delta = Math.atan2(sin(az - yaw), cos(az - yaw))
    const view = yaw + delta * portrait,
      radius = lerp(d, r, portrait)
    c.position.x = x * (1 - portrait) + radius * sin(view)
    c.position.y = lerp(c.position.y, h + 0.21 - 0.14 * t, portrait)
    c.position.z = z * (1 - portrait) + radius * cos(view)
    c.lookAt(
      lerp(x, 0.16 * cos(a.yaw), portrait),
      lerp(aim, h - 0.115, portrait),
      lerp(z, -0.16 * sin(a.yaw), portrait),
    )
    c.fov = lerp(c.fov, small ? 52 : 36, portrait)
    c.rotateZ(0.036 * portrait)
  }
  c.fov = lerp(old, c.fov, on)
  c.position.lerp(save, 1 - on)
  c.quaternion.slerp(rot, 1 - on)
}
