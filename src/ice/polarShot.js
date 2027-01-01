import { smooth as s } from '../combat'
const { sin, cos, min, max, hypot } = Math
// Only the pickup cuts to the queen. On returning control, hold the input
// axis and track the middle of the stage instead of chasing the skater.
export function polarShot(shot, a, g, boss, cam, aspect) {
  if (a.id === 'palace') return tornadoShot(shot, a, g, boss, cam, aspect)
  const f = g.field,
    t = a.t
  const small = aspect < 1.12,
    reduced = cam.reduced,
    start = a.tells[0]
  const finish = a.beats.at(-1),
    far = max(0, hypot(f.x - a.x, f.z - a.z) - 6)
  const up = s(finish - 1.35, finish - 0.21, t) - s(finish + 0.91, finish + 1.9, t)
  const rise = s(8.27, 9.91, t) - s(14.47, 15.94, t)
  const reach = 12.36 + 1.25 * rise + far * 0.37 + up * 0.9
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
    const enter = s(0, 0.24, t) * (1 - s(start - 0.14, start, t))
    if (t < 2.34) {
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
    const detail = s(19.28, 20.12, t)
    const height = boss.root.position.y
    front(
      -0.39,
      3.12 + height - 1.37 * detail,
      6.22 - 4.65 * detail,
      0,
      1.06 + height + 0.97 * detail,
      0,
      40 - 5 * detail,
      w,
    )
  }
}

// Hold the player's axis through each pass. Centre the shot predominantly
// on the player so a reversal across the eye doesn't whip the camera round.
function tornadoShot(shot, a, g, boss, cam, aspect) {
  const t = a.t,
    f = g.field,
    narrow = aspect < 1.12
  const take = s(0, 0.85, t) * (1 - s(13.7, 15, t))
  const surge = s(9.6, 10.94, t) - s(12.27, 13.39, t)
  const distance = Math.hypot(g.x, g.z)
  const range = 14.8 + max(0, distance - 5) * 0.47 + 1.02 * surge
  const d = narrow ? max(range, min(30, 14.2 / aspect)) : range
  const x = g.x * 0.72,
    z = g.z * 0.72
  const u = t - a.beats.at(-1)
  const kick = cam.reduced ? 0 : s(-0.025, 0.048, u) - s(0.048, 0.35, u)
  shot(
    x + sin(cam.yaw) * d,
    7.77 + 0.22 * distance + 2.94 * surge,
    z + cos(cam.yaw) * d,
    x,
    3.77 + 0.17 * surge,
    z,
    (narrow ? 67 : 56) + 2.1 * kick,
    take,
  )
  // If the user has orbited behind the queen, keep their wide shot.
  // Blending opposite camera positions would pass through the funnel.
  const close = s(-0.12, 0.42, cos(cam.yaw - a.yaw))
  if (cam.reduced || !close) return
  if (t < a.tells[0]) {
    const gather = s(0.4, 1.71, t),
      release = s(1.74, 2.89, t)
    const pull = s(2.04, 3.16, t)
    const theta = a.yaw - 0.59 + 0.63 * gather + 0.12 * release
    const r = 4.24 - 0.14 * gather + 1.92 * release + 5.86 * pull
    shot(
      r * sin(theta),
      1.32 - 0.39 * gather + 0.55 * pull,
      r * cos(theta),
      0,
      1.12 + 0.27 * s(1.98, 2.31, t) + 1.47 * release + 1.74 * pull,
      0,
      (narrow ? 47 : 37) + 17 * pull,
      close * s(0, 0.32, t) * (1 - s(3.14, a.tells[0], t)),
    )
  }
  if (f.curtainCall) {
    const reveal = s(12.12, 13.54, t)
    const r = 8.4 - 3.39 * reveal + 0.95 * s(13.5, 14.57, t)
    const angle = a.yaw + 0.09
    shot(
      r * sin(angle),
      1.16 + 1.07 * (1 - reveal),
      r * cos(angle),
      0,
      1.37 + 0.76 * boss.root.position.y,
      0,
      narrow ? 56 : 44,
      close * s(12.09, 12.9, t) * (1 - s(14.4, 15, t)),
    )
  }
}
