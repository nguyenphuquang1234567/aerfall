import { mirrorSteps } from './polar'
import { smooth as s } from '../combat'
const { sin, cos, min, max, hypot } = Math
// Only the pickup cuts to the queen. On returning control, hold the input
// axis and track the middle of the stage instead of chasing the skater.
export function polarShot(shot, a, g, boss, cam, aspect) {
  const f = g.field,
    t = a.t,
    glass = a.id === 'palace'
  const small = aspect < 1.12,
    reduced = cam.reduced,
    start = a.tells[0]
  const finish = a.beats.at(-1),
    far = max(0, hypot(f.x - a.x, f.z - a.z) - 6)
  const up = s(finish - 1.35, finish - 0.21, t) - s(finish + 0.91, finish + 1.9, t)
  const rise = glass ? 0 : s(8.27, 9.91, t) - s(14.47, 15.94, t)
  const reach = (glass ? 13.26 : 12.36) + 1.25 * rise + far * 0.37 + up * 0.9
  // A short axial kick with a quieter counterstroke. Neither input yaw
  // nor the centre of the safe mark changes with the camera response.
  let kick = 0
  if (!reduced)
    for (let i = a.clearedBeats || 0; i < a.beats.length; i++) {
      const elapsed = t - a.beats[i]
      if (elapsed >= -0.075 && elapsed < 0.41) {
        kick =
          a.forces[i] *
          (s(-0.019, 0.042, elapsed) -
            s(0.042, 0.21, elapsed) -
            0.25 * (s(-0.075, -0.014, elapsed) - s(-0.014, 0.026, elapsed)))
        break
      }
    }
  if (glass && !reduced)
    for (const contact of mirrorSteps) {
      const u = t - contact.at
      if (u < 0 || u >= 0.2) continue
      if (contact.joint.endsWith('ToeBase')) kick += 0.37 * (s(0, 0.04, u) - s(0.04, 0.2, u))
      else kick += 0.98 * (s(0, 0.021, u) - s(0.021, 0.135, u)) - 0.19 * Math.sin(15.7 * u)
    }
  const d = small ? max(reach, min(30, 15 / aspect)) : reach + 0.38 * kick
  const px = f.x * 0.61 + a.x * 0.39 - f.ox,
    pz = f.z * 0.61 + a.z * 0.39 - f.oz
  const base = s(0, 1.04, t) * (1 - s(a.length - 1.45, a.length, t))
  shot(
    px + sin(cam.yaw) * d,
    7.44 + far * 0.34 + 2.74 * up - 1.89 * rise - 0.16 * kick,
    pz + cos(cam.yaw) * d,
    px,
    2.39 - up * 0.83 + 1.01 * rise,
    pz,
    small ? 65 : 55 + 1.82 * kick,
    base,
  )
  if (reduced) return
  const h = boss.face
  const front = (x, y, z, X, Y, Z, fov, k = 1) =>
    shot(
      x * a.c + z * a.s,
      y,
      z * a.c - x * a.s,
      X * a.c + Z * a.s,
      Y,
      Z * a.c - X * a.s,
      fov + (small ? 13 : 0),
      k,
    )
  if (t < start) {
    const enter = s(0, 0.24, t) * (1 - s(start - (glass ? 0.64 : 0.14), start, t))
    if (glass) {
      const u = s(0.29, 1.87, t)
      front(
        -0.43 - u * 0.85,
        1.56 + u * 5.44,
        3.44 + u * 10.69,
        0,
        1.29 + u * 1.31,
        0,
        36 + u * 15,
        enter,
      )
    } else if (t < 2.34) {
      const u = s(0.25, 1.59, t),
        back = s(1.67, 2.34, t)
      const x = h.x * a.c - h.z * a.s,
        z = h.z * a.c + h.x * a.s
      front(
        x - 0.085 - 0.72 * u - 0.36 * back,
        h.y + 0.04 - 0.11 * u,
        z + 0.41 + 1.19 * u + 0.94 * back,
        x - 0.027 + 0.034 * u,
        h.y - 0.033 + 0.115 * u - 0.054 * back,
        z + 0.08 * u,
        24 + 12 * u + 6 * back,
        enter,
      )
    } else {
      const arc = s(2.34, 4.19, t),
        stomp = s(5.05, 5.77, t)
      // The horizon holds through the supporting turn. Leave room above
      // the lifted hands on the last jump and return control on the tell.
      const drift = 0.88 * (s(2.34, 2.58, t) - s(5.16, 5.73, t))
      const leap = s(4.81, 5.32, t) - s(5.44, 5.82, t)
      const lockX = -drift * a.side(t),
        lockZ = -drift * a.front(t)
      front(
        -0.64 + 0.99 * arc + lockX,
        1.35 - 0.74 * arc,
        3.97 + 2.06 * arc - 1.57 * stomp + lockZ + 0.58 * leap,
        lockX,
        1.31 - 0.14 * arc - 0.036 * stomp + 0.41 * a.height(t) + 0.13 * leap,
        lockZ,
        39 + 3 * arc,
        enter,
      )
    }
  }
  // An optional closing portrait, released immediately by player input.
  if (f.curtainCall) {
    const w =
      s(finish + a.finalHold, finish + a.finalHold + 0.7, t) * (1 - s(a.length - 0.47, a.length, t))
    const detail = glass ? 0 : s(19.28, 20.12, t)
    const height = boss.root.position.y
    front(
      -0.39,
      (glass ? 4.38 : 3.12) + height - 1.37 * detail,
      (glass ? 8.67 : 6.22) - 4.65 * detail,
      0,
      1.06 + height + 0.97 * detail,
      0,
      40 - 5 * detail,
      w,
    )
  }
}
