import * as T from 'three'
import { smooth as s, lerp } from '../combat'
import { lastShot } from './lastShot'
import { lake } from './lake'
import { queen, gate } from './actor'
import { spectacle } from './spectacle'
import { polarShot } from './polarShot'
import { elevation, release } from './ascent'
const { sin, cos, max, min, exp } = Math
export function iceLake(scene, assets, effects, pipe) {
  const boss = queen(scene, assets.icequeen, true, assets['ice-polar'].animations, pipe.touch),
    stage = lake(scene, pipe.touch, boss)
  const fx = spectacle(stage, effects, pipe, boss)
  const old = new T.Vector3(),
    q = new T.Quaternion()
  function update(g, c, cam, dt) {
    const f = g.field,
      a = f.cast,
      t = a?.t || 0,
      small = c.aspect < 1.12,
      reduced = cam.reduced
    const night =
      a?.ultimate || a?.hardOnly
        ? gate(t, 0.16, 1.89, a.length - 1.12, a.length - 0.08)
        : a?.id === 'calve'
          ? 0.84 * gate(t, 0.0, 0.81, 2.94, 3.47)
          : a?.id === 'maw' || a?.id === 'bloom'
            ? 0.74 * gate(t, 0, 0.63, a.length - 0.92, a.length)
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
    if (f.state === 'won') {
      lastShot(shot, f, boss, c.aspect, reduced)
    } else if (f.state === 'ready') {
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
      if (a.hardOnly) polarShot(shot, a, g, boss, cam, c.aspect)
      else if (a.id === 'ballet') {
        // Hold the camera axis through the crossovers. Track the centre
        // of the arena to smooth out the queen's lateral acceleration.
        const sword = a.spots.find((m) => m.sword)
        const tilt = sword && !reduced ? gate(t, 10.41, 11.02, 11.73, 12.2) : 0
        const fall = gate(t, 11.54, 12.08, 14.16, 15.12)
        const X = g.x * 0.69 + (a.x - f.ox) * 0.31
        const Z = g.z * 0.69 + (a.z - f.oz) * 0.31
        const x = sword ? lerp(X, sword.x - f.ox, tilt * 0.61) : X
        const z = sword ? lerp(Z, sword.z - f.oz, tilt * 0.61) : Z
        const reach =
          (small ? min(31, 15 / c.aspect) : 13.45) + max(0, g.distance - 7) * 0.37 + tilt * 2.86
        shot(
          x + sin(cam.yaw) * reach,
          6.37 + 0.21 * max(0, g.distance - 7) - 0.33 * tilt + fall * 2.48,
          z + cos(cam.yaw) * reach,
          x,
          2.89 + tilt * 2.17 - fall * 0.91,
          z,
          small ? 64 : 56 + tilt * 5,
          k,
        )
        if (!reduced && t < release) {
          const full = s(0.12, 0.84, t),
            rise = s(1.61, 2.67, t),
            open = s(2.51, 4.16, t)
          const sweep = s(4.08, 5.04, t)
          const height = elevation(t)
          const angle = a.yaw - 0.39 + 0.47 * full - 0.12 * rise + 0.33 * sweep
          const dist =
            (2.12 +
              2.4 * full +
              0.25 * gate(t, 0.19, 0.47, 0.61, 0.91) +
              1.82 * rise +
              4.83 * open -
              6.63 * sweep) *
            (small ? 1.19 : 1)
          const look =
            1.41 -
            0.41 * full -
            0.13 * gate(t, 0.12, 0.42, 0.56, 0.81) +
            height +
            rise * 0.98 +
            open * 1.79 -
            sweep * 2.76
          const y = 1.62 - 0.37 * full + height * (1 - 0.86 * rise + 0.72 * sweep)
          shot(
            dist * sin(angle),
            y,
            dist * cos(angle),
            0,
            look,
            0,
            37 + 6 * full + 11 * rise + 4 * open - 12 * sweep + (small ? 7 : 0),
            s(0, 0.32, t) * (1 - s(4.89, release, t)),
          )
        }
      } else if (wide) {
        const intro = a.tells[0]
        const pulse = gate(t, 8.77, 9.34, 20.56, 21.9) + 1.81 * gate(t, 12.51, 13.95, 15.7, 16.64)
        // Shift the framing toward the dragon without rotating the
        // player's controls as it crosses the arena.
        const offset =
          !reduced && !small
            ? 0.93 * gate(t, 6.42, 7.92, 20.51, 22.02) - 1.72 * gate(t, 12.42, 14.21, 15.33, 16.83)
            : 0
        const X = g.x * 0.48 + offset * a.c + 0.52 * (a.x - f.ox),
          Z = g.z * 0.48 - offset * a.s + 0.52 * (a.z - f.oz)
        const distance =
          (small ? min(31, 15 / c.aspect) : 11.89) + max(0, g.distance - 7) * 0.39 + 1.03 * pulse
        const overhead = gate(t, 18.32, 19.59, 20.91, 22.34)
        const y = 5.81 + 4.08 * overhead + 0.24 * max(0, g.distance - 7) + 0.91 * pulse
        shot(
          X + sin(cam.yaw) * distance,
          y,
          Z + cos(cam.yaw) * distance,
          X,
          2.56 - 0.76 * overhead,
          Z,
          small ? 64 : 55,
          k,
        )
        if (!reduced && t < intro) {
          const reveal = s(2.12, 4.01, t),
            spread = s(4.83, 6.55, t)
          const focus = 0.88 + 0.45 * reveal
          const reach = 4.29 + 2.99 * reveal + 3.1 * spread
          const swing = a.yaw - 0.14 + 0.14 * reveal + 0.092 * spread
          const x = focus * a.c,
            z = -focus * a.s
          shot(
            x + reach * sin(swing),
            1.26 + 0.48 * reveal,
            z + reach * cos(swing),
            x,
            1.13 + 1.18 * reveal + 1.21 * spread,
            z,
            small ? 56 : 40 + 3 * spread,
            1 - s(7.2, intro, t),
          )
        }
      } else if (a.id === 'maw' || a.id === 'bloom') {
        const clap = a.id === 'maw'
        let X = g.x * 0.68,
          Z = g.z * 0.68
        let reach = 10.62
        if (clap) {
          // Keep both palms in shot through a lateral dodge. Interpolate
          // between successive locks without yawing the camera or input.
          const current = a.spots.at(-1)
          const prev = a.spots.at(-2) || current
          const lock = s(current.start, current.start + 0.53, t)
          const dx = lerp(prev.x, current.x, lock) - f.x
          const dz = lerp(prev.z, current.z, lock) - f.z
          const frame = min(reduced ? 0.29 : 0.48, 2.75 / max(0.001, Math.hypot(dx, dz)))
          X = 0.9 * g.x + dx * frame
          Z = 0.9 * g.z + dz * frame
          reach = 13.36
        }
        reach += max(0, g.distance - 7) * 0.34
        const distance = small ? max(reach, 13.7 / c.aspect) : reach
        shot(
          X + sin(cam.yaw) * distance,
          clap ? 7.18 : 5.22,
          Z + cos(cam.yaw) * distance,
          X,
          clap ? 2.48 : 2.46,
          Z,
          small ? 62 : 53,
          k,
        )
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
    stage.update(f, c, f.state === 'won' ? 0.86 * s(0, 0.59, f.result) : night, flash, cutaway)
    pipe.resetPulse()
    fx.update(f, reduced, cutaway)
  }
  update.dispose = () => {
    fx.dispose?.()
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
