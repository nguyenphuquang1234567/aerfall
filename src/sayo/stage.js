import { hardShow, hardLens } from '../rift/hard/show'
import * as T from 'three'
import { V } from '../mesh'
import { smooth, lerp } from '../combat'
import { arena } from './arena'
import { assassin } from './actor'
import { magic } from './magic'
const { sin, cos, max, exp, abs } = Math
export function silentRoof(scene, assets, effects, pipe) {
  const ground = arena(scene, assets),
    boss = assassin(scene, assets.sayo.scene),
    fx = magic(scene, effects, pipe)
  const sky = new T.HemisphereLight(0xa9daff, 0xc09acc, 1.12)
  const key = new T.DirectionalLight(0xffdeb9, 1.92),
    rim = new T.DirectionalLight(0xaaaaff, 2.73)
  key.position.set(-5, 7, 5)
  rim.position.set(2, 4, -7)
  scene.add(sky, key, rim)
  scene.fog = new T.FogExp2(0x264a78, 0.021)
  const save = new V(),
    rot = new T.Quaternion()
  function lens(c, cam, g) {
    const f = g.field,
      t = f.intro,
      a = f.cast,
      small = c.aspect < 0.92
    function cut(x, y, z, X, Y, Z, angle, roll = 0) {
      c.position.set(x, y, z)
      c.lookAt(X, Y, Z)
      c.rotateZ(cam.reduced ? 0 : roll)
      c.fov = angle
    }
    if (f.state === 'ready')
      cut(
        -0.36,
        1.26,
        small ? 4.62 : 3.03,
        small ? 0 : -0.324 * c.aspect,
        small ? 0.72 : 1.13,
        0,
        small ? 42 : 37,
      )
    else if (f.state === 'intro') {
      if (cam.reduced) cut(-1, 1.81, 5, 0, 1.11, 0, 34)
      else if (t < 2.35) {
        const u = smooth(-0.64, 2.87, t)
        cut(
          6.3 - 7.64 * u,
          5.29 - 4.76 * u,
          12.91 - 8.86 * u,
          0,
          2.88 - u * 1.62,
          0,
          46 - 11 * u,
          0.064 - 0.11 * u,
        )
      } else if (t < 3.68) {
        const u = (t - 2.35) / 1.33,
          p = boss.right
        cut(
          -1.67 + 0.75 * u,
          1.17 + 0.18 * u,
          1.98,
          0.76 * p.x,
          0.69 * p.y + 0.44,
          p.z * 0.64,
          small ? 52 : 32,
          -0.073 + 0.11 * u,
        )
      } else if (t < 5.08) {
        const u = (t - 3.68) / 1.4,
          p = boss.focus
        cut(
          p.x + 0.32 - 0.48 * u,
          p.y + 0.02,
          p.z + 1.06 - 0.14 * u,
          p.x,
          p.y - 0.017,
          p.z,
          small ? 44 : 26,
          0.036 - 0.05 * u,
        )
      } else if (t < 6.96) {
        const u = (t - 5.08) / 1.88
        cut(
          -2.32 + 3.6 * u,
          0.72 + 0.24 * u,
          3.84 + 0.71 * u,
          0,
          1.29 + 0.79 * sin(3 * u),
          0,
          small ? 61 : 47,
          0.09 - 0.16 * u,
        )
      } else {
        const u = smooth(6.96, 8.4, t)
        cut(2.12 - 1.4 * u, 1.36 + 2.3 * u, 10.33 + 5.11 * u, 0, 1.2, 5.82 * u, 49 + u * 2)
      }
    } else if (f.state === 'won') {
      // Cut to the open side. A frontal kill at close range used to put
      // Liora between the lens and the kneeling figure.
      const offset = Math.atan2(g.x, g.z) - f.yaw
      const side = sin(offset) > 0 ? -1 : 1
      const u = smooth(0.09, 2.29, f.result)
      const theta = f.yaw + side * (0.93 - 0.27 * u)
      const track = small ? 0 : -side * (0.41 + 0.49 * u)
      const dist = small ? 4.51 : 4.03
      cut(
        sin(theta) * dist,
        1.35 - 0.47 * u,
        cos(theta) * dist,
        track * cos(theta),
        1.02 - 0.37 * u,
        -track * sin(theta),
        small ? 38 : 33,
      )
    } else if (a?.id === 'sever' && g.action?.id !== 'r') {
      const k = smooth(0.37, 1.07, a.t) * (1 - smooth(2.05, 2.78, a.t))
      c.translateZ((cam.reduced ? 1.12 : 2.02) * k)
      c.fov += 5.41 * k
    } else if ((a?.id === 'dive' || a?.id === 'wire') && !cam.reverseAngle && g.action?.id !== 'r') {
      const dive = a.id === 'dive'
      const w = smooth(0.04, 0.72, a.t) * (1 - smooth(a.length - 0.94, a.length, a.t))
      const up = dive ? smooth(0.31, 0.93, a.t) * (1 - smooth(1.27, 1.64, a.t)) : 0
      const distance = dive ? 9.27 : 9.14
      const x = g.x * 0.83,
        z = g.z * 0.83
      save.copy(c.position)
      rot.copy(c.quaternion)
      c.position.set(x + sin(cam.yaw) * distance, dive ? 6.9 : 7.8, z + cos(cam.yaw) * distance)
      c.lookAt(x, 0.73 + (cam.reduced ? 1.5 : 2.23) * up, z)
      c.quaternion.slerp(rot, 1 - w)
      c.position.lerp(save, 1 - w)
      c.fov = lerp(c.fov, small ? 76 : 56, w)
    } else if (a?.ultimate && !a.extra) {
      const ravens = a.id === 'murder',
        w = smooth(0, 1.13, a.t) * (1 - smooth(a.length - 1.1, a.length, a.t))
      const peak = cam.reduced ? 0 : smooth(0.1, 1.14, a.t) * (1 - smooth(3.63, 5.31, a.t))
      const reveal = ravens && !cam.reduced ? smooth(0.06, 0.67, a.t) * (1 - smooth(1.48, 2.21, a.t)) : 0
      const d = ravens ? 11 + 2.8 * reveal : 11.56 + 4.38 * peak,
        x = g.x * 0.57,
        z = g.z * 0.57
      save.copy(c.position)
      rot.copy(c.quaternion)
      c.position.set(
        x + sin(cam.yaw) * d,
        ravens ? 17.7 - 12.2 * reveal : 8.26 - 3.95 * peak,
        z + cos(cam.yaw) * d,
      )
      c.lookAt(x, ravens ? 0.6 + 2.27 * reveal : 1.72 + 1.53 * peak, z)
      c.quaternion.slerp(rot, 1 - w)
      c.position.lerp(save, 1 - w)
      c.fov = lerp(c.fov, small ? 79 : ravens ? 64 - 9 * reveal : 57, w)
    }
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
  const hard = hardShow(scene, effects, pipe, 'sayo')
  return (g, c, cam) => {
    const f = g.field,
      a = f.cast
    let pulse = 0
    if (a) for (const b of a.beats) pulse = max(pulse, exp(-abs(a.t - b) * 8))
    const dusk = a?.ultimate ? smooth(0, 1.3, a.t) * (1 - smooth(a.length - 1.18, a.length, a.t)) : 0
    sky.intensity = 1.17 - 0.47 * dusk
    key.intensity = 1.81 - 0.76 * dusk
    rim.intensity = 2.86 + 1.87 * pulse
    rim.color.setHex(a?.id === 'silence' ? 0xff4249 : 0x84c9ff)
    scene.fog.color.setRGB(0.022 + dusk * 0.06, 0.075 - 0.059 * dusk, 0.183 - 0.09 * dusk)
    boss.animate(f, cam.reverseAngle)
    lens(c, cam, g)
    hardLens(g, c, cam)
    ground(f, c, dusk, pulse, boss.root.position.y)
    pipe.resetPulse()
    fx(g, boss, cam)
    hard(g, boss, cam)
  }
}
