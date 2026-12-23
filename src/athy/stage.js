import * as T from 'three'
import { smooth as s, lerp } from '../combat'
import { princess, accent, gate } from './actor'
import { winterGarden } from './court'
import { pageant } from './pageant'
const { sin, cos, max, min } = Math
export function winterCourt(scene, assets, effects, pipe) {
  const boss = princess(scene, assets.athanasia),
    place = winterGarden(scene),
    fx = pageant(scene, effects, pipe, boss)
  const old = new T.Vector3(),
    q = new T.Quaternion()
  function update(g, c, cam, dt) {
    const f = g.field,
      a = f.cast ?? f.lastStroke,
      t = a?.t || 0,
      reduced = cam.reduced,
      small = c.aspect < 1.1
    const hit = accent(a),
      night = a?.ultimate
        ? gate(t, 0.24, 1.8, a.length - 2.48, a.length - 0.34) *
          (f.result ? 1 - s(0.52, 1.08, f.result) : 1)
        : 0
    const day = a?.id === 'verdict' && a.deflected ? gate(t, 17.05, 17.29, 17.91, 20.33) * 0.91 : 0
    boss.pose(f, cam, dt, night)
    const face = boss.focus
    function shot(x, y, z, X, Y, Z, fov, k = 1, roll = 0) {
      old.copy(c.position)
      q.copy(c.quaternion)
      c.position.set(x, y, z)
      c.lookAt(X, Y, Z)
      if (!reduced) c.rotateZ(roll)
      c.position.lerp(old, 1 - k)
      c.quaternion.slerp(q, 1 - k)
      c.fov = lerp(c.fov, fov, k)
    }
    const yaw = f.yaw,
      dist = g.distance
    if (f.state === 'ready') {
      if (small) shot(-0.36, 1.47, 4.38, 0, 0.91, 0, 52)
      else shot(-0.55, 1.36, 4.14, -0.43 * c.aspect, 1.156, 0, 36)
    } else if (f.state === 'intro') {
      const i = f.intro
      if (reduced) shot(0, 1.53, 3.91, small ? 0 : -0.43 * c.aspect, 1.1, 0, 42, 1 - s(7.11, 8.4, i))
      else if (i < 1.81)
        shot(0.94 - i * 0.48, 0.95 + i * 0.31, 1.79 - i * 0.43, 0, 1.22 + i * 0.21, 0, 41, 1, -0.046)
      else if (i < 3.13)
        shot(
          face.x - 0.23 + (i - 1.81) * 0.16,
          face.y + 0.06,
          face.z + 0.77 - 0.08 * (i - 1.81),
          face.x,
          face.y,
          face.z,
          small ? 56 : 33,
        )
      else if (i < 5.03)
        shot(-3.7 + 2.33 * (i - 3.13), 1.67 - 0.71 * (i - 3.13), 5.6, 0, 1.34, 0, 47, 1, 0.038)
      else if (i < 7.05)
        shot(
          1.14 - 0.39 * (i - 5),
          1.24,
          3.74 - 0.43 * (i - 5),
          small ? 0 : -0.43 * c.aspect,
          1.38,
          0,
          43,
        )
      else shot(0, 1.11, 5, 0, 1.21, 0, 47, 1 - s(7.14, 8.39, i))
    } else if (f.state === 'won') {
      const d = 3.68 - s(0.4, 3.11, f.result) * 2.27,
        b = yaw + 0.28 - 0.24 * s(0.1, 2.9, f.result)
      const side = small ? 0 : 0.24 * d * s(1.89, 3.31, f.result)
      shot(
        sin(b) * d,
        1.57,
        cos(b) * d,
        face.x - side * cos(b),
        face.y - 0.32 + 0.26 * s(0.1, 3.1, f.result),
        face.z + side * sin(b),
        40,
        s(0, 0.62, f.result),
      )
    } else if (a && g.action?.id !== 'r' && f.state === 'duel') {
      const u = cam.yaw,
        dx = sin(u),
        dz = cos(u)
      const e = reduced ? 0 : hit
      if (a.id === 'swan') {
        const d = t - a.beats[5]
        const w = gate(t, 0, 0.59, a.length - 1.16, a.length)
        const rad = 16.18 + max(0, dist - 5) * 0.81
        const x = 0.51 * g.x,
          z = 0.51 * g.z
        const pitch = 9.83 + max(0, dist - 6) * 0.47 + e * 0.31
        shot(
          x + rad * dx,
          pitch,
          z + rad * dz,
          x,
          3.41,
          z,
          (small ? min(98, 57 / c.aspect) : 59) + e * 2.5,
          w,
        )
        if (!reduced) {
          if (t < 1.58) {
            const m = s(0.15, 1.49, t),
              hand = boss.left
            const k = 0.37 + 0.29 * m,
              b = a.yaw - 0.61 + 0.27 * m
            const X = lerp(face.x, hand.x, k),
              Y = lerp(face.y, hand.y + 0.16, k),
              Z = lerp(face.z, hand.z, k)
            const distance = 1.58 - 0.55 * m
            shot(
              X + distance * sin(b),
              Y + 0.14 - 0.21 * m,
              Z + distance * cos(b),
              X,
              Y,
              Z,
              small ? 59 : 39,
              s(0, 0.42, t),
              0.039 * (1 - m),
            )
          } else if (t < a.prologue) {
            const h = s(1.58, 3.56, t),
              b = a.yaw - 0.33 + 0.49 * h
            const r = 8.2 + 6.21 * h
            shot(
              sin(b) * r,
              0.45 + 1.49 * h,
              cos(b) * r,
              -a.s * 3.42,
              4.24 + 1.61 * h,
              -a.c * 3.42,
              small ? min(106, 72 / c.aspect) : 64,
              1 - s(3.07, a.prologue, t),
              0.069 * (1 - h),
            )
          }
          // The last foot position has resolved. An active player can cancel
          // the portrait by moving or attacking. Ease out even mid-shot.
          const portrait = a.leavePortrait == null ? 1 : 1 - s(0, 0.29, t - a.leavePortrait)
          if (d >= 0 && portrait > 0) {
            const m = s(0.03, 1.34, d),
              b = a.yaw + 0.14 - 0.47 * m
            const r = 15.86 - 14.18 * m
            const X = lerp(-a.s * 1.37, lerp(face.x, boss.left.x, 0.49), m)
            const Y = lerp(3.49, lerp(face.y, boss.left.y + 0.13, 0.49), m)
            const Z = lerp(-a.c * 1.37, lerp(face.z, boss.left.z, 0.49), m)
            shot(
              X + r * sin(b),
              1.09 + 0.64 * m,
              Z + r * cos(b),
              X,
              Y,
              Z,
              small ? 64 : 66 - 27 * m,
              gate(d, 0, 0.31, 2.08, 3.13) * portrait,
              -0.047 * (1 - m),
            )
          }
        }
      } else if (a.ultimate) {
        const palace = a.id === 'palace'
        let x = g.x * 0.39,
          z = g.z * 0.39
        if (palace && a.fired >= 3 && a.fired < 6) {
          const b = a.spots[a.fired - 3]
          const w = gate(
            t,
            a.beats[a.fired - 1],
            a.beats[a.fired - 1] + 0.48,
            a.beats[a.fired] - 0.49,
            a.beats[a.fired],
          )
          x += w * (b.x + 2.8 * b.s) * 0.34
          z += w * (b.z + 2.8 * b.c) * 0.34
        }
        const r = (palace ? 10.9 : 11.94) + max(dist - 7, 0) * 0.57
        const width = small ? min(102, 52 / c.aspect) : 55
        const game = gate(t, 0, 0.62, a.length - 1.26, a.length)
        shot(x + r * dx, 12.8 + e * 0.48, z + r * dz, x, 0.38, z, width + e * 2.5, game)
        if (!reduced) {
          if (t < 1.67) {
            const h = s(0.02, 1.72, t)
            const b = a.yaw + (palace ? 0.56 : 0.72) * (1 - h)
            const d = 1.45 - 0.62 * h
            const palm = palace ? boss.right : boss.left
            const w = (1 - s(0.22, 1.27, t)) * 0.53
            const X = lerp(face.x, palm.x, w),
              Y = lerp(face.y - 0.052, palm.y, w),
              Z = lerp(face.z, palm.z, w)
            shot(
              X + d * sin(b),
              Y + 0.05 - 0.18 * h,
              Z + d * cos(b),
              X,
              Y,
              Z,
              small ? 59 : 40,
              s(0, 0.33, t),
              -0.066,
            )
          } else if (t < a.prologue) {
            const m = s(1.67, 3.65, t)
            const b = a.yaw + (palace ? -0.34 : 0.205) * (1 - m)
            const d = (palace ? 9 : 13) + (palace ? 6.9 : 4.7) * m
            shot(
              d * sin(b),
              (palace ? 0.43 : 0.68) + 1.57 * m,
              d * cos(b),
              -a.s * 2,
              (palace ? 6.73 : 8.13) + 1.42 * m,
              -a.c * 2,
              small ? 96 : palace ? 72 : 68,
              1 - s(3.04, a.prologue, t),
              0.06 * (1 - m),
            )
          }
          if (palace && t > 14.49) {
            const h = s(15.25, 16.91, t),
              b = a.yaw - 0.06 + 0.12 * h
            const r = 13.12 + 4.74 * h
            shot(
              sin(b) * r,
              1.22 + 0.69 * h,
              cos(b) * r,
              0,
              6.2 + 1.2 * h,
              0,
              small ? 96 : 65,
              gate(t, 14.69, 15.166, 16.63, 18.17),
              0.028 * (1 - h),
            )
          }
          if (!palace && t > 14.96) {
            const h = s(15.08, 16.93, t),
              boom = s(17.05, 17.66, t)
            const r = 17.6 - 6.7 * h + 5.86 * boom
            const b = a.yaw + 0.38 * (1 - h) - 0.22 * boom
            shot(
              sin(b) * r,
              2.62 - h * 1.62 + 0.67 * boom,
              cos(b) * r,
              0,
              8.25 - h * 3.05 - 0.68 * boom,
              0,
              small ? 99 : 68 - 9 * h + 13 * boom,
              gate(t, 14.96, 15.77, 18.75, 20.56),
              -0.069 * (1 - boom),
            )
          }
        }
      } else {
        const k = gate(t, 0, 0.48, a.length - 0.61, a.length)
        let r = (small ? 8 : 6.42) + min(dist, 13) * 0.32
        const follow = a.id === 'foil' ? 0.76 : a.id === 'well' || a.id === 'waltz' ? 0.39 : 0.58
        let cx = g.x * follow,
          cz = g.z * follow
        let height = 6.07 + dist * 0.46
        if (a.id === 'waltz') {
          r += 1.46
          height += 1.25
        }
        if (a.id === 'foil') {
          // Frame the whole runway while a charge is committed. Maintain
          // this world target across the rebase, even after passing Liora.
          for (let j = 0; j < 2; j++) {
            const p = a.spots[j]
            if (!p) continue
            const d = t - a.beats[j],
              w = gate(d, -0.83, -0.59, 0.093, 0.45)
            if (!w) continue
            const forward = p.s * dx + p.c * dz
            const focus = 0.5 + 0.086 * forward
            const midX = p.x - f.ox + p.s * p.range * focus
            const midZ = p.z - f.oz + p.c * p.range * focus
            cx = lerp(cx, midX * 0.83 + g.x * 0.17, w)
            cz = lerp(cz, midZ * 0.83 + g.z * 0.17, w)
            const view = p.range * (0.42 + 0.58 * Math.abs(forward))
            height = lerp(height, 4.81 + view * 0.52, w)
            r = lerp(r, (small ? 7 : 5.92) + view * 0.48, w)
          }
        }
        shot(
          cx + dx * r,
          height + e * 0.21,
          cz + dz * r,
          cx,
          a.id === 'well' ? 1.43 : 0.77,
          cz,
          (small ? min(99, 54 / c.aspect) : 53) + e * 2.53,
          k,
        )
      }
    }
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    boss.lod(c, pipe.size.value.y)
    place.update(f, c, night, day, reduced)
    pipe.resetPulse()
    fx.update(f, c, reduced)
  }
  update.dispose = () => {
    boss.dispose()
    place.group.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
      if (o.isInstancedMesh) o.dispose()
    })
    fx.dispose()
  }
  return update
}
