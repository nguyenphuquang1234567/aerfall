import { Vector3, Quaternion } from 'three'
import { smooth, lerp } from '../combat'
import { warnings, meteorBeat, iceBeat, windBeat } from './tempest'

// Each portrait has a motivated cut on a gesture. The wide shots always
// inherit the actual player's bearing. The character turns, the horizon doesn't.
export function tempestCamera(boss) {
  const eye = new Vector3(),
    rotation = new Quaternion()
  return (g, c, cam, a) => {
    const t = a.t,
      y = boss.root.position.y,
      narrow = c.aspect < 1
    const sn = Math.sin(a.yaw),
      cs = Math.cos(a.yaw)
    const x = boss.root.position.x * cs - boss.root.position.z * sn
    const z = boss.root.position.x * sn + boss.root.position.z * cs
    const original = c.fov
    eye.copy(c.position)
    rotation.copy(c.quaternion)
    function shot(X, H, Z, u, h, v, lens) {
      c.position.set(cs * X + sn * Z, H, cs * Z - sn * X)
      c.lookAt(cs * u + sn * v, h, cs * v - sn * u)
      c.fov = lens + (narrow ? 19 : 0)
    }
    let weight = 1
    const f = g.field
    if (cam.reduced || !(f.cueing || f.curtainCall)) {
      const early = 1 - smooth(6.13, 6.54, t)
      const lightning = cam.reduced ? 0 : 1 - smooth(3.4, 3.76, t)
      const wind = cam.reduced ? 0 : smooth(7.65, 7.97, t) * (1 - smooth(9.4, 9.77, t))
      const follow = narrow ? 0.71 : 0.46 + 0.12 * early
      const X = follow * g.x,
        Z = follow * g.z
      const near = smooth(6, 13, g.x * Math.sin(cam.yaw) + g.z * Math.cos(cam.yaw))
      const strike = t - a.beats[meteorBeat]
      // Keep the marked ground visible right up to the hit. On contact
      // lower the boom along the same bearing to reveal the plume.
      const rise = cam.reduced ? 0 : smooth(-0.12, 0.29, strike) * (1 - smooth(0.89, 1.26, strike))
      const site = a.marks[meteorBeat][0]
      const tx = site ? lerp(X, 0.53 * g.x + 0.47 * (site.x - f.ox), rise) : X
      const tz = site ? lerp(Z, 0.53 * g.z + 0.47 * (site.z - f.oz), rise) : Z
      const seeSky = cam.reduced
        ? 0
        : smooth(10.74, warnings[meteorBeat], t) * (1 - smooth(11.46, 12.57, t))
      let hammer = 0
      if (!cam.reduced)
        for (let i = iceBeat; i < windBeat; i++) {
          const dt = t - a.beats[i]
          if (dt >= 0) hammer += (i - iceBeat + 1) * Math.exp(-13 * dt)
        }
      const d = (narrow ? 14.7 : 15.4) + near * 3.44 - 1.96 * rise
      const height =
        9.83 -
        1.59 * early +
        near * 2.63 -
        2.12 * seeSky -
        5.63 * rise -
        0.11 * hammer -
        1.63 * lightning -
        3.24 * wind
      c.position.set(tx + Math.sin(cam.yaw) * d, height, tz + Math.cos(cam.yaw) * d)
      c.lookAt(
        tx,
        2.41 + 0.5 * early - near * 1.03 + 1.81 * seeSky + 0.79 * rise + 0.26 * lightning + 0.49 * wind,
        tz,
      )
      c.fov = (narrow ? 73 : 57) + rise * 3.1 + seeSky * 8 + 0.93 * hammer
      weight = smooth(0, 0.62, t) * (1 - smooth(16.36, 17.38, t))
    } else if (t < 3.21) {
      const reveal = smooth(0.47, 1.54, t)
      const h = y + 1.52 - 0.19 * reveal
      shot(
        -0.53 + 0.59 * reveal,
        y + 1.38 - 0.84 * reveal,
        1.29 + 1.84 * reveal,
        x - 0.07 - 0.12 * reveal,
        h,
        z + 0.03,
        32 + 9 * reveal,
      )
    } else if (t < 4.95) {
      const wide = smooth(3.57, 4.84, t)
      shot(
        x - 1.43 - 1.14 * wide,
        y + 0.91 - 1.03 * wide,
        z + 2.21 + 2.38 * wide,
        x + 0.23 + 1.57 * wide,
        y + 1.27 + 0.34 * wide,
        z + 0.11 + 0.56 * wide,
        38 + 11 * wide,
      )
    } else if (t < 7.97) {
      const u = smooth(6.09, 7.25, t),
        wide = smooth(6.85, 7.98, t)
      shot(
        -0.25 - 0.65 * u + 0.4 * wide,
        y + 1.16 - 0.43 * u - 1.69 * wide,
        3.19 + 1.05 * u + 6.26 * wide,
        x - 2.86 * wide,
        y + 1.09 - 0.61 * wide,
        z + 0.61 * wide,
        38 + 4 * u + 10 * wide,
      )
    } else if (t < 11.39) {
      const u = smooth(10.42, 11.52, t)
      shot(
        x - 1.25 - 0.81 * u,
        y + 1.14 - 1.09 * u,
        z + 1.83 + 1.81 * u,
        x + 0.21 + 0.89 * u,
        y + 1.49 + 1.11 * u,
        z + 0.12 - 0.49 * u,
        34 + 17 * u,
      )
    } else {
      const u = smooth(13.67, 14.74, t)
      const landing = t > 16
      const open = smooth(14.38, 14.96, t)
      shot(
        landing ? 0.28 : -0.34 + 0.32 * u,
        landing ? 1.04 : y + 1.15 + 0.4 * open,
        landing ? 4.51 : 4.63 - 0.51 * u + 0.44 * open,
        x,
        y + (landing ? 0.98 : 1.01),
        z,
        landing ? 36 : 37 + 3 * u,
      )
      if (landing) weight = 1 - smooth(16.93, 17.36, t)
    }
    c.position.lerp(eye, 1 - weight)
    c.quaternion.slerp(rotation, 1 - weight)
    c.fov = lerp(original, c.fov, weight)
  }
}
