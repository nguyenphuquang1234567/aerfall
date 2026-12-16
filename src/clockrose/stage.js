import { hardShow, hardLens } from '../rift/hard/show'
import * as T from 'three'
import { V } from '../mesh'
import { lerp, smooth } from '../combat'
import { moves } from './garden'
import { princess } from './mirelle'
import { palace } from './palace'
import { magic } from './magic'
const { sin, cos, exp, abs, max } = Math
export function makeGarden(scene, assets, effects, pipe) {
  const garden = palace(scene, assets),
    boss = princess(scene, assets.mirelle.scene)
  const sky = new T.HemisphereLight(0xffeeeb, 0xb0a1f5, 1.53),
    sun = new T.DirectionalLight(0xffe0b5, 2.28),
    fill = new T.DirectionalLight(0xffb3e2, 1.62)
  sun.position.set(-5, 9, 4)
  fill.position.set(4, 3, -6)
  scene.add(sky, sun, fill)
  scene.fog = new T.FogExp2(0xf5bddd, 0.019)
  const fx = magic(scene, effects, pipe)
  const save = new V(),
    rotation = new T.Quaternion()
  function frame(c, cam, g, a) {
    const f = g.field,
      t = f.intro,
      small = c.aspect < 0.96
    function cut(x, y, z, X, Y, Z, angle, bank = 0) {
      c.position.set(x, y, z)
      c.lookAt(X, Y, Z)
      c.rotateZ(cam.reduced ? 0 : bank)
      c.fov = angle
    }
    if (f.state === 'ready')
      cut(
        -0.28,
        1.41,
        small ? 4.51 : 3.39,
        small ? 0 : -0.361 * c.aspect,
        small ? 0.75 : 1.14,
        0,
        small ? 41 : 36,
      )
    else if (f.state === 'intro') {
      if (cam.reduced) cut(-1.1, 1.57, 4.8, 0, 1.12, 0, 33)
      else if (t < 2.35) {
        const u = smooth(-0.79, 2.68, t)
        cut(
          -9.4 + u * 7.3,
          7.1 - 6.35 * u,
          11.7 - 6.58 * u,
          0,
          2.75 - 1.51 * u,
          0,
          48 - 12 * u,
          0.065 - 0.091 * u,
        )
      } else if (t < 3.68) {
        const p = boss.jewel,
          u = (t - 2.35) / 1.33
        const k = smooth(0, 1, u)
        const mid = boss.focus
        cut(
          p.x - 0.14 + k * 0.75,
          p.y - 0.07,
          p.z + 2.51 - k * 0.21,
          lerp(p.x, mid.x, small ? 0.5 : 0.34),
          lerp(p.y, mid.y, 0.21) - (small ? 0.24 : 0.067),
          p.z,
          small ? Math.max(38, (360 / Math.PI) * Math.atan(0.298 / c.aspect)) : 31,
          -0.047 + 0.064 * k,
        )
      } else if (t < 5.08) {
        const u = (t - 3.68) / 1.4,
          p = boss.focus
        cut(
          p.x + 0.41 - 0.44 * u,
          p.y + 0.08 - 0.046 * u,
          p.z + 1.06 + 0.24 * u,
          p.x,
          p.y - 0.014,
          p.z,
          (small ? Math.max(31, (360 / Math.PI) * Math.atan(0.183 / c.aspect)) : 29) + u * 1.8,
          0.026,
        )
      } else if (t < 6.96) {
        const u = (t - 5.08) / 1.88
        cut(
          -3.2 + 3.68 * u,
          0.73 + 0.12 * u,
          3.64 + 1.28 * u,
          0.11,
          1.31 + 0.76 * sin(u * 3),
          0,
          48,
          -0.064 + 0.11 * u,
        )
      } else {
        const u = smooth(6.96, 8.4, t)
        cut(2.4 - 1.52 * u, 1.48 + u * 2.19, 11 + 4.5 * u, 0, 1.21, 5.85 * u, 49 + u * 2)
      }
    } else if (f.state === 'won') {
      const angle = f.yaw + 0.7 - 0.24 * smooth(0, 2.5, f.result)
      cut(sin(angle) * 3.8, 1.51, cos(angle) * 3.8, 0, 0.91, 0, 33)
    } else if (a?.id === 'lunge' && g.action?.id !== 'r' && !cam.reverseAngle) {
      const w = smooth(0.04, 0.84, a.t) * (1 - smooth(1.44, 2.1, a.t))
      const x = 0.5 * g.x + 0.5 * (a.x - f.ox + sin(a.yaw) * a.reach * 0.52)
      const z = 0.5 * g.z + 0.5 * (a.z - f.oz + cos(a.yaw) * a.reach * 0.52)
      const yaw = cam.yaw + (cam.reduced ? 0 : 0.32 * cos(cam.yaw - a.yaw) ** 4)
      const dist = 7.7 + 0.24 * a.reach
      save.copy(c.position)
      rotation.copy(c.quaternion)
      c.position.set(x + sin(yaw) * dist, 5.95 + 0.25 * a.reach, z + cos(yaw) * dist)
      c.lookAt(x, 1.1 + (0.73 + 0.055 * max(0, a.reach - 9)) * (1 - smooth(0.81, 1.31, a.t)), z)
      c.quaternion.slerp(rotation, 1 - w)
      c.position.lerp(save, 1 - w)
      c.fov = lerp(c.fov, small ? 76 : 55, w)
    } else if (a?.id === 'echo' && g.action?.id !== 'r' && !cam.reverseAngle) {
      // The recorded path is fixed to the arena, even as Liora keeps running.
      const w = smooth(0.04, 1.11, a.t) * (1 - smooth(3.87, 4.63, a.t))
      const anchor = a.spots[0]
      const x = 0.57 * g.x + 0.43 * (anchor.x - f.ox),
        z = 0.57 * g.z + 0.43 * (anchor.z - f.oz)
      const dist = cam.reduced ? 8.9 : 10.4
      save.copy(c.position)
      rotation.copy(c.quaternion)
      c.position.set(x + sin(cam.yaw) * dist, cam.reduced ? 7.45 : 9.71, z + cos(cam.yaw) * dist)
      c.lookAt(x, 1.12, z)
      c.quaternion.slerp(rotation, 1 - w)
      c.position.lerp(save, 1 - w)
      c.fov = lerp(c.fov, small ? 78 : 58, w)
    } else if (a?.ultimate && !a.extra) {
      const h = a.id === 'dial',
        w = smooth(0, h ? 1.54 : 1.05, a.t) * (1 - smooth(a.length - 1.48, a.length, a.t))
      const theatre = cam.reduced ? 0 : smooth(0.16, 1.2, a.t) * (1 - smooth(3.61, 5.12, a.t))
      const age = a.t - a.beats[0]
      const blast = h || a.broken ? 0 : smooth(-0.52, 0.23, age) * (1 - smooth(0.68, 1.87, age))
      const kick =
        cam.reduced || h || a.broken ? 0 : smooth(-0.03, 0.073, age) * (1 - smooth(0.08, 0.41, age))
      const dist = h ? 11.5 : 10.9 + 4.8 * theatre + blast * (small ? 11 : 7.51),
        x = g.x * (h ? 0.58 : 0.55),
        z = g.z * (h ? 0.58 : 0.55)
      save.copy(c.position)
      rotation.copy(c.quaternion)
      c.position.set(
        x + sin(cam.yaw) * dist,
        h ? 16.94 : 7.25 + 2.75 * theatre + 1.21 * blast,
        z + cos(cam.yaw) * dist,
      )
      c.lookAt(x, h ? 0.94 : 2.22 + 1.12 * theatre + 2.14 * blast, z)
      c.quaternion.slerp(rotation, 1 - w)
      c.position.lerp(save, 1 - w)
      c.fov = lerp(c.fov, small ? 76 : h ? 64 : 57 + blast * 4 + kick * 4.1, w)
    }
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
  const hard = hardShow(scene, effects, pipe, 'mirelle')
  // Theatre clears its cast on a lethal frame. Let the visual tail use
  // the results clock without replaying any cues or hit tests.
  const tail = { ...moves.cocoon, id: 'cocoon', x: 0, z: 0, t: 0, yaw: 0 }
  let charging = null
  return (g, c, cam) => {
    const f = g.field
    if (f.state !== 'lost') {
      charging = f.cast?.id === 'cocoon' && !f.cast.broken ? f : null
      if (charging) {
        tail.x = f.cast.x
        tail.z = f.cast.z
        tail.yaw = f.cast.yaw
      }
    }
    const ending =
      f.state === 'lost' && charging === f && f.result < tail.length - tail.beats[0] ? tail : null
    if (ending) tail.t = tail.beats[0] + f.result
    const a = ending ?? f.cast
    let pulse = 0
    if (a) for (const b of a.beats) pulse = max(pulse, exp(-abs(a.t - b) * 7.5))
    const dusk = a?.ultimate ? smooth(0, 1.33, a.t) * (1 - smooth(a.length - 1.38, a.length, a.t)) : 0
    sky.intensity = 1.41 - 0.65 * dusk
    sun.intensity = 2.15 - 1.35 * dusk
    fill.intensity = 1.58 + pulse * 2.18
    scene.fog.color.setRGB(0.83 - 0.63 * dusk, 0.5 - 0.37 * dusk, 0.72 - 0.24 * dusk)
    boss.animate(f, cam.reverseAngle)
    frame(c, cam, g, a)
    hardLens(g, c, cam)
    garden(f, c, dusk, pulse, boss.root.position.y)
    pipe.resetPulse()
    fx(g, boss, cam, ending)
    hard(g, boss, cam)
  }
}
