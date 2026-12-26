import * as T from 'three'
import { smooth as s, lerp } from '../combat'
import { lake } from './lake'
import { queen, gate } from './actor'
import { spectacle } from './spectacle'
const { sin, cos, max, min, exp } = Math
export function iceLake(scene, assets, effects, pipe) {
  const boss = queen(scene, assets.icequeen, true),
    stage = lake(scene, pipe.touch)
  const fx = spectacle(stage, effects, pipe, boss)
  const old = new T.Vector3(),
    q = new T.Quaternion()
  function update(g, c, cam, dt) {
    const f = g.field,
      a = f.cast,
      t = a?.t || 0,
      small = c.aspect < 1.12,
      reduced = cam.reduced
    const night = a?.ultimate ? gate(t, 0.16, 1.89, a.length - 2.07, a.length - 0.3) : 0
    const gilded = a?.id === 'midnight' ? gate(t, 0.86, 2.27, 10.88, 11.86) : 0
    // Boss time stops in the weapon cutaway. Clear spent peaks and suppress
    // re-lighting the same frozen impact when returning to the duel.
    const cutaway = g.action?.id === 'r'
    if (cutaway && a) a.clearedBeats = a.fired
    let flash = 0
    if (a)
      for (let j = a.clearedBeats || 0; j < a.beats.length; j++) {
        const d = t - a.beats[j]
        if (d >= 0) flash = max(flash, a.forces[j] * exp(-d * 6.4) * (reduced ? 0.41 : 1))
      }
    boss.pose(f, cam, dt, flash, night)
    function shot(x, y, z, X, Y, Z, fov, w = 1) {
      old.copy(c.position)
      q.copy(c.quaternion)
      c.position.set(x, y, z)
      c.lookAt(X, Y, Z)
      c.position.lerp(old, 1 - w)
      c.quaternion.slerp(q, 1 - w)
      c.fov = lerp(c.fov, fov, w)
    }
    if (f.state === 'ready') {
      if (small) shot(-0.41, 1.65, 4.2, 0, 0.76, 0, 47)
      else shot(-0.64, 1.55, 4.08, -0.49 * c.aspect, 1.16, 0, 36)
    } else if (f.state === 'intro') {
      const i = f.intro,
        h = boss.face
      if (reduced) shot(0, 1.67, 4.4, 0, 1.23, 0, 39, 1 - s(6, 8.4, i))
      else if (i < 2.25)
        shot(-1.28 + 0.37 * i, 0.65 + 0.57 * i, 2.71 - 0.44 * i, 0.02, 0.93 + 0.41 * i, 0, 38)
      else if (i < 3.91)
        shot(h.x - 0.34 + 0.17 * (i - 2.25), h.y + 0.06, h.z + 0.87, h.x, h.y, h.z, small ? 52 : 34)
      else
        shot(
          1.34 - 0.35 * (i - 3.91),
          1.3,
          4.23,
          small ? 0 : -0.45 * c.aspect,
          1.26,
          0,
          37,
          1 - s(6.92, 8.4, i),
        )
    } else if (f.state === 'duel' && a && g.action?.id !== 'r' && !cam.reverseAngle) {
      const wide = a.ultimate
      const k = gate(t, 0, wide ? 1.81 : 0.66, a.length - (wide ? 1.59 : 0.74), a.length)
      const d = 2.4 * k
      if (wide) {
        const court = a.id === 'midnight',
          intro = a.tells[0]
        const pulse = gate(t, 9.54, 10.36, 10.93, 11.89)
        const X = g.x * 0.72,
          Z = g.z * 0.72
        const distance =
          (small ? min(31, 15 / c.aspect) : court ? 15.3 : 15.58) +
          max(0, g.distance - 7) * 0.39 +
          1.03 * pulse
        const y = (court ? 8.23 : 8.32) + 0.24 * max(0, g.distance - 7) + 0.94 * pulse
        shot(
          X + sin(cam.yaw) * distance,
          y,
          Z + cos(cam.yaw) * distance,
          X,
          court ? 3.37 : 2.85 + 0.67 * pulse,
          Z,
          small ? 64 : 55,
          k,
        )
        if (!reduced && t < intro) {
          const h = boss.face,
            hand = boss.left
          const drift = court ? -0.88 + 0.61 * t : 0.49 - 0.28 * t
          const reveal = s(court ? 0.62 : 0.39, intro - 0.36, t)
          const reach = lerp(court ? 1.44 : 1.58, court ? 12.34 : 13.91, reveal)
          const swing = a.yaw + drift * (1 - reveal)
          shot(
            h.x * (1 - reveal) + reach * sin(swing),
            lerp(
              h.y + (court ? -0.34 + 0.34 * t : -0.15 + 0.61 * s(0.39, 0.94, t)),
              court ? 1.24 : 2.83,
              reveal,
            ),
            h.z * (1 - reveal) + reach * cos(swing),
            lerp(h.x, hand.x, 0.31) * (1 - reveal),
            lerp(lerp(h.y, hand.y, 0.31), court ? 4.51 : 3.48, reveal) +
              (court ? 0 : 0.56 * gate(t, 0.42, 0.82, 0.91, 1.34)),
            lerp(h.z, hand.z, 0.31) * (1 - reveal),
            lerp(42, court ? 59 : 51, reveal),
            1 - s(intro - 0.56, intro, t),
          )
        }
      } else {
        c.translateZ(d)
        c.position.y += 0.32 * k
        c.fov += k * 4
      }
    }
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    if (cam.reverseAngle) boss.root.visible = false
    stage.update(f, c, night, flash, gilded, cutaway)
    pipe.resetPulse()
    fx.update(f, reduced, cutaway)
  }
  update.dispose = () => {
    for (const root of [boss.root, stage.root, fx.root]) {
      root.traverse((o) => {
        o.geometry?.dispose()
        o.material?.map?.dispose()
        o.material?.dispose()
        if (o.isInstancedMesh) o.dispose()
        if (o.isSkinnedMesh) o.skeleton.dispose()
      })
      root.removeFromParent()
    }
    stage.u.frost.value.dispose()
  }
  return update
}
