import * as T from 'three'
import { puppeteer } from './actor'
import { harbour } from './harbour'
import { smooth, lerp } from '../combat'
import { retinue } from './retinue'
const { sin, cos, exp, max } = Math
export function lastFerry(scene, assets, effects, pipe) {
  const boss = puppeteer(scene, assets.kurome.scene),
    set = harbour(scene, assets),
    fx = retinue(scene, effects, pipe, boss, assets.rig.scene.getObjectByProperty('isSkinnedMesh', true))
  const pos = new T.Vector3(),
    rot = new T.Quaternion()
  let active = 0,
    duel
  return (g, c, cam, dt = 0) => {
    const f = g.field,
      a = f.cast,
      small = c.aspect < 1.1,
      t = f.intro,
      still = cam.reduced
    if (duel !== f) {
      duel = f
      active = 0
    }
    // Retain the same view for linked casts, then ease back in recovery.
    const target = a && !a.ultimate && g.action?.id !== 'r' ? 1 : 0
    if (dt > 0) active = lerp(active, target, 1 - exp(-dt * (target ? 7.7 : 2.37)))
    let impact = 0
    if (a)
      for (const p of a.marks)
        if (!p.canceled && a.t >= p.time) impact = max(impact, exp((p.time - a.t) * 6))
    if (still) impact *= 0.25
    const u = a?.ultimate ? smooth(0, 1.65, a.t) * (1 - smooth(a.length - 1.78, a.length, a.t)) : 0
    boss.animate(f, cam.reverseAngle)
    set(f, u, impact)
    const focus = boss.focus
    function shot(x, y, z, X, Y, Z, fov, k = 1, roll = 0) {
      pos.copy(c.position)
      rot.copy(c.quaternion)
      c.position.set(x, y, z)
      c.lookAt(X, Y, Z)
      if (!still) c.rotateZ(roll)
      c.position.lerp(pos, 1 - k)
      c.quaternion.slerp(rot, 1 - k)
      c.fov = lerp(c.fov, fov, k)
    }
    if (f.state === 'ready')
      shot(
        -0.43,
        1.16,
        small ? 4.2 : 3.25,
        small ? 0 : -0.325 * c.aspect,
        small ? 0.52 : 0.98,
        0,
        small ? 52 : 38,
      )
    else if (f.state === 'intro') {
      if (t < 1.6)
        shot(1.19 - t * 0.49, 0.69 + t * 0.25, 1.78 - t * 0.44, 0, 0.94, 0.06, small ? 58 : 34, 1, -0.065)
      else if (t < 3.24)
        shot(
          focus.x - 0.23 + (t - 1.6) * 0.22,
          focus.y + 0.04,
          focus.z + 0.76 - (t - 1.6) * 0.105,
          focus.x,
          focus.y,
          0.064,
          small ? 52 : 33,
          1,
          0.03,
        )
      else if (t < 5.02) shot(3.2 - (t - 3.24) * 3.4, 0.33, 6 + t * 0.47, 0, 1.51, -1, 57, 1, -0.045)
      else if (t < 7.21)
        shot(
          -2.5 + (t - 5) * 1.05,
          1.32,
          3.3 - (t - 5) * 0.41 + 0.29 * smooth(6.22, 6.82, t),
          0.04,
          1.17,
          0,
          small ? 58 : 37 + 5 * smooth(6.3, 6.86, t),
        )
      else shot(1.78, 0.72, 5.46, 0, 1.17, 0, 54, 1 - smooth(7.36, 8.4, t))
    } else if (f.state === 'won')
      shot(
        sin(f.yaw + 0.42) * 3,
        1.29,
        cos(f.yaw + 0.42) * 3,
        0,
        0.76,
        0,
        small ? 56 : 37,
        smooth(0, 0.56, f.result),
      )
    else if (a?.ultimate) {
      const queen = a.id === 'ninth',
        time = a.t
      const reveal = still ? 1 : smooth(0.65, queen ? 2.54 : 2.27, time)
      const closing = queen
        ? smooth(16.96, 19.22, time) * (1 - smooth(21.41, 23.48, time))
        : smooth(15.51, 17.84, time) * (1 - smooth(19.38, 20.52, time))
      const yaw = cam.yaw + (still ? 0 : (1 - reveal) * (0.44 - time * 0.31))
      const dip =
        still || queen
          ? 0
          : smooth(16.48, 18.17, time) * (1 - smooth(18.61, 19.22, time)) +
            0.89 * smooth(19.33, 19.92, time) * (1 - smooth(20.12, 21.31, time))
      const detail = queen && !still ? smooth(21.34, 21.57, time) * (1 - smooth(21.9, 22.68, time)) : 0
      // Briefly follow the weight of the falling wrist. No orbit change
      // and no camera intervention during the final ruby sequence.
      let weight = 0
      if (queen && !still && time < 17.22) {
        for (const beat of a.beats) {
          const age = time - beat
          weight = max(weight, smooth(-0.23, 0.06, age) * (1 - smooth(0.078, 0.365, age)))
        }
      }
      const tracking = queen ? 0.36 : 0.27
      const x = g.x * tracking - f.ox * (1 - tracking),
        z = g.z * tracking - f.oz * (1 - tracking)
      // Leave space for the nearer cheek to open, including a second
      // stamp locked at the near edge. The player still owns the orbit.
      let margin = 0
      if (queen && !small && !still && time < 10.85) {
        for (const mark of a.marks) {
          if (mark.kind !== 'hand') continue
          const near = mark.x * sin(yaw) + mark.z * cos(yaw)
          const age = time - mark.time
          const hold = smooth(-2.04, -0.61, age) * (1 - smooth(0.38, 1.63, age))
          margin = max(margin, 3.86 * smooth(3.1, 9.84, near) * hold)
        }
      }
      const d = lerp(queen ? 8 : 4.13, (small ? 23 : 18.9) + closing * 1.27 + margin, reveal)
      // Raise the boom as it orbits across a giant hand or the blade's path.
      const side = queen ? smooth(0.24, 1.09, 1 - cos(yaw - a.view)) : 0
      const h = lerp(
        1.04,
        queen
          ? 13.5 - 1.28 * weight - closing * 2.38 + side * (4.76 + closing * 6.81)
          : 14.65 + closing * 2.15 - dip * 7.71,
        reveal,
      )
      const focusY = lerp(
        queen ? 3.3 : 1.47,
        queen ? 3.02 + closing * 2.58 + detail * 0.84 : 1.04 + closing * 1.36 + dip * 1.65,
        reveal,
      )
      shot(
        x * reveal + sin(yaw) * d,
        h,
        z * reveal + cos(yaw) * d,
        x * reveal,
        focusY,
        z * reveal,
        lerp(
          queen ? 58 : 39,
          small ? 85 : queen ? 65 - detail * 10 - 3.8 * weight : 59 - dip * 5,
          reveal,
        ) +
          impact * 3,
        smooth(0, 0.48, time) * (1 - smooth(a.length - 1.35, a.length, time)),
        (1 - reveal) * -0.04,
      )
    } else if (active > 0.001 && g.action?.id !== 'r' && f.state === 'duel') {
      const k = active
      const x = g.x * 0.61 - f.ox * 0.39,
        z = g.z * 0.61 - f.oz * 0.39
      const d = (small ? 15 : 11.3) + g.distance * 0.22
      shot(
        x + d * sin(cam.yaw),
        9.62 + g.distance * 0.19,
        z + d * cos(cam.yaw),
        x,
        0.77,
        z,
        (small ? 77 : 61) + impact * 3,
        k,
      )
    }
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    pipe.resetPulse()
    fx(f, c, still)
  }
}
