import { hardShow, hardLens } from '../rift/hard/show'
import * as T from 'three'
import { V, sin, cos } from '../mesh'
import { smooth, lerp } from '../combat'
import { library } from './arena'
import { witch } from './actor'
import { magic } from './magic'
import { overheadView } from './nocturne'
const { exp, abs, max, atan2 } = Math

function director(boss) {
  const save = new V(),
    rot = new T.Quaternion()
  return (c, cam, g, a) => {
    const f = g.field,
      t = f.intro,
      small = c.aspect < 0.92
    function cut(x, y, z, X, Y, Z, angle, roll = 0) {
      c.position.set(x, y, z)
      c.lookAt(X, Y, Z)
      c.rotateZ(cam.reduced ? 0 : roll)
      c.fov = angle
    }
    if (f.state === 'ready') {
      const u = sin(f.clock * 0.319)
      cut(
        -0.47 + 0.135 * u,
        1.24 + 0.056 * u,
        small ? 4.71 : 3.72,
        small ? 0 : -0.324 * c.aspect,
        small ? 1.44 : 1.025,
        0,
        small ? 41 : 37,
      )
    } else if (f.state === 'intro') {
      if (t < 1.47) {
        const u = smooth(-0.58, 1.94, t)
        cut(5.2 - 3.14 * u, 5.9 - 4.63 * u, 10.1 - 4.74 * u, 0, 2.19 - u, 0, 48 - 10 * u, 0.053 * (1 - u))
      } else if (t < 3.23) {
        const p = boss.book,
          u = (t - 1.47) / 1.76
        cut(
          0.98 - 0.99 * u,
          1.92 - u * 0.41,
          2.04 + 0.28 * u,
          p.x * 0.47,
          1.37 + 0.05 * u,
          p.z * 0.53,
          small ? 57 : 35,
          0.034 - 0.061 * u,
        )
      } else if (t < 4.56) {
        const p = boss.focus,
          u = (t - 3.23) / 1.33
        cut(
          p.x - 0.471 + 0.43 * u,
          p.y + 0.07,
          p.z + 1.29 - 0.16 * u,
          p.x,
          p.y + 0.008,
          p.z,
          small ? 47 : 31,
          0.034 - 0.053 * u,
        )
      } else if (t < 6.98) {
        const u = (t - 4.56) / 2.42
        cut(
          -3.1 + 4.9 * u,
          0.64 + 0.52 * u,
          4.71 - 0.38 * u,
          0,
          1.33 + boss.root.position.y,
          0,
          small ? 59 : 42,
          0.083 - 0.15 * u,
        )
      } else {
        const u = smooth(6.98, 8.4, t)
        cut(0.41 + 2.1 * sin(u * 3.14), 1.69 + 2.26 * u, 6.39 + 9.11 * u, 0, 1.14, 5.79 * u, 42 + u * 9)
      }
    } else if (f.state === 'won') {
      const t=f.result, side=sin(atan2(g.x,g.z)-f.yaw)>0?-1:1
      // Frame the eyelids first, then follow the knees down. Stay on the
      // side opposite Liora, including when the final blow was at close range.
      const pull=cam.reduced?1:smooth(.39,1.38,t)
      const settle=smooth(1.12,2.08,t)
      const yaw=f.yaw+side*(.46+.24*pull-.11*settle)
      const d=lerp(small?1.72:1.43,small?3.23:2.76,pull)
      const offset=small?0:-Math.min(1.12,c.aspect*.41)*settle
      const follow=lerp(boss.focus.y-.034,.683-.052*settle,pull)
      cut(d*sin(yaw),lerp(boss.focus.y-.083,.69-.124*settle,pull),d*cos(yaw),
        offset*cos(yaw),follow,-offset*sin(yaw),small?44:lerp(28,34,pull))
    } else if (a?.ultimate && !a.extra) {
      const final = a.id === 'final',
        u = smooth(0, 1.19, a.t) * (1 - smooth(a.length - 1.12, a.length, a.t))
      const k = cam.reduced
        ? 0
        : final
          ? smooth(0, 0.59, a.t) * (1 - smooth(0.73, 1.69, a.t))
          : smooth(1.23, 2.43, a.t) * (1 - smooth(2.65, 3.58, a.t))
      // Keep the high view through the bookmark hunt, then reveal the pages in profile.
      const age = a.t - a.beats[0]
      const reveal = final ? smooth(-0.68, 0.31, age) * (1 - smooth(0.73, 1.83, age)) : 0
      const kick = final && !cam.reduced ? smooth(-0.012, 0.091, age) * (1 - smooth(0.11, 0.52, age)) : 0
      const atlas = final ? smooth(0, 1.32, a.t) * (1 - smooth(-.71, -.12, age)) : 0
      // From the far side, look over the spine to keep both pickups visible.
      const overhead = atlas * overheadView(cam, a)
      const d = final ? 11.7 - 11.82 * overhead + 2.76 * atlas + 3 * k + reveal * (small ? 12 : 8.2) : 14.5 + 1.48 * k,
        x = g.x * (final ? 0.45 - .26 * overhead : 0.63),
        z = g.z * (final ? 0.45 - .26 * overhead : 0.63)
      save.copy(c.position)
      rot.copy(c.quaternion)
      c.position.set(
        x + sin(cam.yaw) * d,
        final ? 16.77 + 7.2 * overhead - 1.46 * atlas - 10.65 * k - (cam.reduced ? 0 : 5.73 * reveal) : 9.42 - 2.45 * k,
        z + cos(cam.yaw) * d,
      )
      c.lookAt(x, final ? 2.53 - 1.32 * overhead + 2.46 * atlas + 1.46 * k + 1.52 * reveal : 1.57 + 1.43 * k, z)
      c.quaternion.slerp(rot, 1 - u)
      c.position.lerp(save, 1 - u)
      c.fov = lerp(c.fov, small ? 80 : final ? 63 + kick * 5 : 57, u)
    } else if (a?.id === 'hare' && g.action?.id !== 'r' && f.state !== 'lost') {
      // Frame the full arc once for all three hops, retaining the player's aim.
      const k = smooth(0, 0.58, a.t) * (1 - smooth(2.89, a.length, a.t))
      c.translateZ(k * (cam.reduced ? 0.61 : 1.12))
      c.position.y += k * 0.89
      c.fov += k * 4
    } else if (a?.id === 'fold' && g.action?.id !== 'r') {
      const k = smooth(0.01, 0.53, a.t) * (1 - smooth(2.69, 3.61, a.t))
      c.translateZ(k * (cam.reduced ? 0.83 : 1.39))
      c.position.y += k * 0.91
      c.fov += 5 * k
    }
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
}
export function makeLibrary(scene, assets, effects, pipe) {
  const mobile = matchMedia('(pointer:coarse)').matches
  const stage = library(scene, assets),
    boss = witch(scene, assets.nemi.scene),
    lens = director(boss)
  const draw = magic(scene, effects, pipe, mobile)
  const sky = new T.HemisphereLight(0xfff4fa, 0xdca0ab, 1.37)
  const key = new T.DirectionalLight(0xffdb9b, 1.96),
    rim = new T.DirectionalLight(0xaccfff, 2.46)
  key.position.set(-5, 7, 5)
  rim.position.set(2, 4, -7)
  scene.add(sky, key, rim)
  scene.fog = new T.FogExp2(0xffbfaa, 0.024)
  const hard = hardShow(scene, effects, pipe, 'nemi')
  return (g, c, cam) => {
    const f = g.field
    const tail = f.state === 'lost' && f.epilogue
    if (tail) tail.t = tail.beats[0] + f.result
    const a = tail && tail.t < tail.length ? tail : f.cast
    const u = a?.ultimate ? smooth(0, 1.29, a.t) * (1 - smooth(a.length - 1.23, a.length, a.t)) : 0
    const sea = a?.id === 'whale' ? u : 0,
      night = u - sea
    let pulse = 0
    if (a) for (const b of a.beats) pulse = max(pulse, exp(-abs(a.t - b) * 8))
    sky.intensity = 1.39 - 0.61 * u
    key.intensity = 1.96 - 0.86 * u
    rim.color.setHex(sea ? 0x67eaff : night ? 0xff8bbe : 0xaccfff)
    rim.intensity = 2.46 + 1.31 * u + 1.74 * pulse
    scene.fog.color.setRGB(
      0.91 - 0.89 * sea - 0.75 * night,
      0.54 - 0.28 * sea - 0.5 * night,
      0.48 - 0.19 * night,
    )
    boss.animate(f, cam.reverseAngle)
    lens(c, cam, g, a)
    hardLens(g, c, cam)
    stage(f, c, sea, night, pulse, boss.root.position.y)
    pipe.resetPulse()
    draw(g, boss, cam, a)
    hard(g, boss, cam)
  }
}
