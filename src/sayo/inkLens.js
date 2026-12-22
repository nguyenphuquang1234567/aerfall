import * as T from 'three'
import { lerp, smooth } from '../combat'
import { first, second, execution, unfold, reveal, refuge } from './alibi'
const { sin, cos, exp, abs, max } = Math
export function inkLens(boss) {
  const saved = new T.Vector3(),
    orientation = new T.Quaternion()
  let c, co, si
  // Local coordinates: X along the screen, Z from Sayo towards Liora.
  function cut(x, y, z, X, Y, Z, fov, roll = 0) {
    c.position.set(co * x + si * z, y, co * z - si * x)
    c.lookAt(co * X + si * Z, Y, co * Z - si * X)
    c.rotateZ(roll)
    c.fov = fov
  }
  return (camera, cam, g, a) => {
    c = camera
    const t = a.t,
      small = c.aspect < 0.94,
      quiet = cam.reduced
    const p = boss.palm,
      head = boss.focus
    co = cos(a.yaw)
    si = sin(a.yaw)
    if (!quiet && t < unfold) {
      if (t < 0.81) {
        const u = smooth(-0.44, 1.1, t)
        const x = co * p.x - si * p.z,
          z = si * p.x + co * p.z
        cut(
          x - 0.46 + 0.37 * u,
          p.y + 0.25 - 0.16 * u,
          z + 0.78 - 0.13 * u,
          x + 0.017,
          p.y + 0.026,
          z,
          small ? 47 : 25,
          -0.087 + 0.094 * u,
        )
      } else if (t < 1.46) {
        const x = co * head.x - si * head.z,
          z = si * head.x + co * head.z
        const u = smooth(0.76, 1.62, t)
        cut(
          x - 0.13 + 0.25 * u,
          head.y + 0.04 - 0.17 * u,
          z + 1.19 + 0.48 * u,
          x,
          head.y - 0.047 - 0.16 * u,
          z,
          small ? 41 : 26 + 9 * u,
          0.043 - 0.061 * u,
        )
      } else {
        const u = smooth(1.38, 2.52, t)
        cut(
          -1.27 + 1.62 * u,
          0.39 + 0.66 * u,
          3.32 + 3.51 * u,
          0,
          1.61 + 1.34 * u,
          -2.61,
          small ? 71 : 52 + 0.72 * u,
          -0.06 + 0.06 * u,
        )
      }
      return
    }
    if (!quiet && t >= reveal && t < refuge) {
      if (t < 7.87) {
        const u = (t - reveal) / 0.51,
          x = co * head.x - si * head.z,
          z = si * head.x + co * head.z
        cut(
          x + 0.91 - 0.42 * u,
          head.y - 0.26 + 0.18 * u,
          z + 1.13,
          x,
          head.y - 0.055,
          z,
          small ? 46 : 28,
          0.097 - 0.037 * u,
        )
      } else {
        const u = smooth(7.76, 8.74, t)
        cut(
          1.24 - 2.72 * u,
          0.43 + 0.59 * u,
          4.01 + 4.13 * u,
          -0.22,
          2.4 + 2.4 * u,
          -2.9,
          small ? 76 : 56 + u * 7,
          0.045 - u * 0.088,
        )
      }
      return
    }
    if (!quiet && g.field.curtainCall) {
      // The bird lands back on the same fingertip. Movement or an attack
      // immediately hands the view back to the player.
      const u = smooth(12, 12.96, t)
      const x = co * p.x - si * p.z,
        z = si * p.x + co * p.z
      const h = co * head.x - si * head.z
      cut(
        x - 0.46 + 0.27 * u,
        p.y + 0.24 + 0.16 * u,
        z + 1.23 + 0.38 * u,
        x * 0.57 + h * 0.43,
        p.y * 0.57 + head.y * 0.43,
        z * 0.58,
        small ? 52 : 37,
        -0.048 + 0.07 * u,
      )
      return
    }
    const hit = t - execution
    saved.copy(c.position)
    orientation.copy(c.quaternion)
    const base = c.fov
    const weight = (quiet ? smooth(0, 1.07, t) : 1) * (1 - smooth(12.06, 13, t))
    const boom = quiet ? 0 : max(exp(-abs(t - first) * 4.1), exp(-abs(t - second) * 4.1))
    const lift = quiet ? 0 : smooth(9.68, 10.98, t)
    const bird = quiet ? smooth(7.71, 8.73, t) : t >= refuge ? 1 : 0
    const height = 4.81 + bird * 3.37 - 5.62 * lift - 1.15 * boom
    // See the print's face above the refuge even when the crane move is disabled.
    const wide = bird * (1 - lift)
    const distance = (small ? 13.3 : 10.72) + 1.34 * lift + 0.42 * boom + 1.52 * wide
    const x = g.x * 0.76,
      z = g.z * 0.76
    c.position.set(x + sin(cam.yaw) * distance, height, z + cos(cam.yaw) * distance)
    c.lookAt(x, 2.15 + 1.65 * bird + 0.36 * wide + boom * 0.72, z)
    c.fov = (small ? 78 : 64 + 8 * wide) + 1.11 * boom
    if (!quiet && hit >= -0.015) {
      // Do not point along the player's weapon for the actual separation.
      // Keep their position in the composition and pull the two halves apart.
      const u = smooth(0, 1.43, hit)
      const vx = co * g.x - si * g.z,
        vz = si * g.x + co * g.z
      const r = exp(-max(0, hit) * 7)
      cut(
        vx * 0.68 - 2.37 + 2.79 * u,
        1.81 + r * 0.22 + 1.36 * u,
        max(0, vz) + 10.6 + 2.06 * u,
        vx * 0.36,
        4.34 - 1.97 * u,
        -1.58,
        small ? 79 : 57 + 7 * r,
        -0.087 + 0.13 * u - 0.013 * r * sin(hit * 67),
      )
    }
    c.position.lerp(saved, 1 - weight)
    c.quaternion.slerp(orientation, 1 - weight)
    c.fov = lerp(base, c.fov, weight)
  }
}
