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
    const night = a?.ultimate
      ? gate(t, 0.16, 1.89, a.length - 1.12, a.length - 0.08)
      : a?.id === 'calve'
        ? 0.84 * gate(t, 0.0, 0.81, 2.94, 3.47)
        : 0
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
      const k = gate(
        t,
        0,
        wide ? 1.81 : 0.66,
        a.length - (wide ? 1.59 : a.id === 'calve' ? 0.51 : 0.74),
        a.length,
      )
      const d = (a.id === 'calve' ? 3.35 : 2.4) * k
      if (wide) {
        const dragon = a.id === 'wyrm',
          intro = a.tells[0]
        const pulse = dragon
          ? gate(t, 8.77, 9.34, 20.56, 21.9) + 1.81 * gate(t, 12.51, 13.95, 15.7, 16.64)
          : gate(t, 9.54, 10.36, 10.93, 11.89)
        const X = g.x * (dragon ? 0.48 : 0.72),
          Z = g.z * (dragon ? 0.48 : 0.72)
        const distance =
          (small ? min(31, 15 / c.aspect) : dragon ? 11.89 : 15.58) +
          max(0, g.distance - 7) * 0.39 +
          1.03 * pulse
        const y = (dragon ? 5.81 : 8.32) + 0.24 * max(0, g.distance - 7) + 0.91 * pulse
        shot(
          X + sin(cam.yaw) * distance,
          y,
          Z + cos(cam.yaw) * distance,
          X,
          dragon ? 2.56 : 2.85 + 0.67 * pulse,
          Z,
          small ? 64 : 55,
          k,
        )
        if (!reduced && t < intro) {
          if (dragon) {
            const reveal = s(2.12, 4.01, t),
              spread = s(4.83, 6.55, t)
            const focus = 0.88 + 0.45 * reveal
            const reach = 4.29 + 3.24 * reveal + 2.53 * spread
            const swing = a.yaw - 0.14 + 0.21 * spread
            const x = focus * a.c,
              z = -focus * a.s
            shot(
              x + reach * sin(swing),
              1.26 + 0.48 * reveal,
              z + reach * cos(swing),
              x,
              1.13 + 1.18 * reveal + 1.12 * spread,
              z,
              small ? 56 : 40 + 3 * spread,
              1 - s(7.2, intro, t),
            )
          } else {
            const h = boss.face,
              hand = boss.left
            const reveal = s(0.53, intro - 0.36, t)
            const reach = lerp(1.58, 10.72, reveal)
            const swing = a.yaw + (0.49 - 0.28 * t) * (1 - reveal)
            shot(
              h.x * (1 - reveal) + reach * sin(swing),
              lerp(h.y - 0.15, 1.72, reveal),
              h.z * (1 - reveal) + reach * cos(swing),
              lerp(h.x, hand.x, 0.31) * (1 - reveal),
              lerp(lerp(h.y, hand.y, 0.31), 3.04, reveal),
              lerp(h.z, hand.z, 0.31) * (1 - reveal),
              lerp(42, 51, reveal),
              1 - s(intro - 0.56, intro, t),
            )
          }
        }
      } else {
        // From above the fault the second tell stays visible behind the ice.
        if (a.id === 'calve') {
          c.position.y += 1.62 * k
          c.rotateX(-0.091 * k)
        }
        c.translateZ(d)
        c.position.y += 0.32 * k
        c.fov += k * 4
      }
    }
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    if (cam.reverseAngle) boss.root.visible = false
    stage.update(f, c, night, flash, cutaway)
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
