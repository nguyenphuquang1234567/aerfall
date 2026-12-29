import { Vector3, Quaternion } from 'three'
import { smooth, lerp } from '../combat'
import {
  warnings,
  meteorBeat,
  iceBeat,
  windBeat,
  windStart,
  sealBeat,
  landingShot,
  pillarShot,
  tempestEnd,
} from './tempest'

// Each portrait has a motivated cut on a gesture. The wide shots always
// inherit the actual player's bearing. The character turns, the horizon doesn't.
export function tempestCamera(boss) {
  const eye = new Vector3(),
    launch = new Vector3(),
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
      // Reserve the bottom of the view for the near arm of the second
      // fork, including on touch where the action row sits over the floor.
      const lightning = 1 - smooth(3.4, cam.reduced ? 5.98 : 3.76, t)
      const wind = cam.reduced ? 0 : smooth(7.65, 7.97, t) * (1 - smooth(9.4, 9.77, t))
      const follow = narrow ? 0.71 : 0.46 + 0.12 * early - 0.16 * wind
      const strike = t - a.beats[meteorBeat]
      // Lock the falling shot to the impact site. Panning with a sidestep
      // or zooming while the rock falls makes its tail appear to skid.
      const site = a.marks[meteorBeat][0]
      const falling =
        cam.reduced || !site ? 0 : smooth(10.74, warnings[meteorBeat], t) * (1 - smooth(0, 0.34, strike))
      // Give the player room to run toward the near edge or out of a
      // portrait viewport without losing their feet behind the HUD.
      const sx = site ? site.x - f.ox : g.x,
        sz = site ? site.z - f.oz : g.z
      const dx = sx - g.x,
        dz = sz - g.z
      const forward = -dx * Math.sin(cam.yaw) - dz * Math.cos(cam.yaw)
      const hold = falling / Math.max(1, forward / 3.6, Math.hypot(dx, dz) / (narrow ? 2.7 : 6.4))
      const aimX = g.x + hold * dx,
        aimZ = g.z + hold * dz
      const near = smooth(6, 13, aimX * Math.sin(cam.yaw) + aimZ * Math.cos(cam.yaw))
      const rise = cam.reduced ? 0 : smooth(0, 0.32, strike) * (1 - smooth(0.89, 1.26, strike))
      const pull = wind * smooth(8.44, 9.41, t)
      const foot = a.marks[windBeat][0]
      // Keep the last hook in view when the player dodges away from it.
      let tx = lerp(follow * aimX, g.x + 0.47 * dx, rise)
      let tz = lerp(follow * aimZ, g.z + 0.47 * dz, rise)
      if (foot && pull > 0) {
        tx = lerp(tx, (foot.x - f.ox) * 0.51, 0.58 * pull)
        tz = lerp(tz, (foot.z - f.oz) * 0.51, 0.58 * pull)
      }
      const seeSky = falling * 0.81
      let hammer = 0
      if (!cam.reduced)
        for (let i = iceBeat; i < windBeat; i++) {
          const dt = t - a.beats[i]
          if (dt >= 0) hammer += (i - iceBeat + 1) * Math.exp(-13 * dt)
        }
      const finale = cam.reduced
        ? 0
        : smooth(14.61, 14.98, t) * (1 - smooth(landingShot, tempestEnd - 0.23, t))
      const recoil = finale * smooth(-0.016, 0.19, t - a.beats[sealBeat])
      const d =
        (narrow ? 14.7 : 15.4) +
        near * 3.44 -
        1.96 * rise +
        1.85 * wind +
        1.17 * pull +
        0.67 * falling +
        2.78 * lightning +
        1.23 * finale +
        1.37 * recoil
      const height =
        9.83 -
        1.59 * early +
        near * 2.63 -
        2.12 * seeSky -
        5.63 * rise -
        0.11 * hammer -
        (cam.reduced ? 0 : 0.89) * lightning -
        3.24 * wind -
        3.06 * finale
      c.position.set(tx + Math.sin(cam.yaw) * d, height, tz + Math.cos(cam.yaw) * d)
      c.lookAt(
        tx,
        2.41 +
          0.5 * early -
          near * 1.03 +
          1.81 * seeSky +
          0.79 * rise -
          1.12 * lightning +
          0.49 * wind +
          1.23 * finale +
          0.68 * recoil,
        tz,
      )
      c.fov = (narrow ? 73 : 57) + rise * 3.1 + seeSky * 8 + 0.93 * hammer
      weight = smooth(0, 0.62, t) * (1 - smooth(landingShot, tempestEnd - 0.02, t))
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
    } else if (t < warnings[windBeat]) {
      windStart(launch, a.yaw, f.x - f.ox, f.z - f.oz)
      const side = Math.sign(launch.x * cs - launch.z * sn)
      const u = smooth(6.09, 7.25, t),
        wide = smooth(6.85, 7.98, t)
      shot(
        -0.25 - 0.65 * u + 0.4 * wide,
        y + 1.16 - 0.43 * u - 1.69 * wide,
        3.19 + 1.05 * u + 6.26 * wide,
        x + side * 2.86 * wide,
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
    } else if (t >= pillarShot && t < landingShot) {
      // Hold the full column in the frame until it has thinned away. Input
      // cancels this angle, just as it cancels the closing portrait.
      const hold = smooth(pillarShot, landingShot, t)
      shot(0, 1.19 + 0.2 * hold, 14.35 + 0.78 * hold, 0, 5.43, 0, 45)
    } else {
      const u = smooth(13.67, 14.74, t)
      const landing = t >= landingShot
      const open = smooth(14.38, 14.96, t)
      shot(
        landing ? 0.28 : -0.34 + 0.32 * u,
        landing ? 1.04 : y + 1.15 + 0.27 * open,
        landing ? 4.51 : 4.63 - 0.51 * u + 1.55 * open,
        x,
        y + (landing ? 0.98 : 1.01),
        z,
        landing ? 36 : 37 + 3 * u - 7 * open,
      )
      if (landing) weight = 1 - smooth(tempestEnd - 0.47, tempestEnd - 0.04, t)
    }
    c.position.lerp(eye, 1 - weight)
    c.quaternion.slerp(rotation, 1 - weight)
    c.fov = lerp(original, c.fov, weight)
  }
}
