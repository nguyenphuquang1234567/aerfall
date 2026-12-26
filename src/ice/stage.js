import * as T from 'three'
import { smooth as s, lerp } from '../combat'
import { lake } from './lake'
import { queen, gate } from './actor'
import { spectacle } from './spectacle'
const { sin, cos, max, min, exp } = Math
export function iceLake(scene, assets, effects, pipe) {
  const boss = queen(scene, assets.icequeen),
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
    const solar = a?.id === 'sun' ? gate(t, 1.08, 4.45, 8.19, 9.56) : 0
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
      const subject = a.id === 'whale' && a.marked
      const cx = subject ? a.originX - f.ox + 4.5 * a.dx : a?.cx !== undefined ? a.cx - f.ox : g.x
      const cz = subject ? a.originZ - f.oz + 4.5 * a.dz : a?.cz !== undefined ? a.cz - f.oz : g.z
      if (wide) {
        const follow = (a.id === 'whale' ? 0.71 : 0.77) * s(a.tells[0], a.tells[0] + 0.82, t)
        const X = lerp(g.x, cx, follow),
          Z = lerp(g.z, cz, follow)
        const distance = small
          ? min(31, 14 / c.aspect)
          : (a.id === 'whale' ? 14.82 : 15.4) + max(0, g.distance - 7) * 0.29
        const y = (a.id === 'sun' ? 9.55 : 7.44) + 0.23 * max(0, g.distance - 7)
        shot(X + sin(cam.yaw) * distance, y, Z + cos(cam.yaw) * distance, X, 2.51, Z, small ? 62 : 53, k)
        if (!reduced && t < 1.24) {
          const h = boss.face,
            hand = boss.left
          const drift = a.id === 'sun' ? -0.25 + 0.18 * t : 0.63 - 0.25 * t
          const reach = a.id === 'sun' ? 1.24 : 1.53
          shot(
            h.x + reach * sin(a.yaw + drift),
            h.y - 0.18,
            h.z + reach * cos(a.yaw + drift),
            lerp(h.x, hand.x, 0.37),
            lerp(h.y, hand.y, 0.29),
            lerp(h.z, hand.z, 0.37),
            44,
            1 - s(0.77, 1.24, t),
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
    stage.update(f, c, night, flash, solar, cutaway)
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
