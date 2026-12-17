import * as T from 'three'
import { smooth, lerp } from '../combat'
import { sorceress } from './actor'
import { court } from './court'
import { sorcery } from './sorcery'
const { max, abs, sin, cos, exp } = Math

function director(boss) {
  const pos = new T.Vector3(),
    rot = new T.Quaternion()
  return (g, c, cam, a) => {
    const f = g.field,
      t = f.intro,
      small = c.aspect < 1,
      still = cam.reduced
    function cut(x, y, z, X, Y, Z, lens, roll = 0) {
      c.position.set(x, y, z)
      c.lookAt(X, Y, Z)
      c.rotateZ(still ? 0 : roll)
      c.fov = lens
    }
    if (f.state === 'ready') {
      cut(
        -0.46 + 0.077 * sin(f.clock * 0.35),
        1.34 + 0.036 * sin(0.67 * f.clock),
        small ? 4.36 : 3.47,
        small ? 0 : -0.302 * c.aspect,
        small ? 0.49 : 1.018,
        0,
        small ? 49 : 37,
      )
    } else if (f.state === 'intro') {
      const p = boss.focus
      if (t < 1.46) {
        const u = smooth(-0.54, 1.94, t)
        cut(
          -5.7 + 3.6 * u,
          5.36 - 4.85 * u,
          11.25 - 6 * u,
          0,
          2.32 - 1.26 * u,
          0,
          52 - 17 * u,
          0.062 - u * 0.03,
        )
      } else if (t < 2.83) {
        const u = (t - 1.46) / 1.37,
          o = boss.glass.group.position
        cut(
          1.91 - 0.99 * u,
          1.12 + 0.29 * u,
          1.92 + 0.12 * u,
          o.x * 0.71,
          1.35 + 0.18 * u,
          0.21,
          small ? 52 : 35,
          0.035 - 0.104 * u,
        )
      } else if (t < 4.54) {
        const u = (t - 2.83) / 1.71
        cut(
          p.x - 0.32 + 0.52 * u,
          p.y - 0.09 + 0.07 * u,
          p.z + 0.96 - 0.14 * u,
          p.x,
          p.y + 0.006,
          0.06,
          small ? 44 : 31,
          -0.045 + 0.07 * u,
        )
      } else if (t < 6.97) {
        const u = smooth(4.24, 7.36, t)
        cut(
          2.34 - 4.18 * u,
          0.46 + 0.45 * u,
          3.79 + 0.83 * sin(u * 3),
          0,
          1.1 + boss.root.position.y,
          0,
          small ? 53 : 39,
          0.056 - 0.12 * u,
        )
      } else {
        const k = smooth(6.97, 8.4, t),
          angle = c.fov
        pos.copy(c.position)
        rot.copy(c.quaternion)
        cut(-1.41, 1.67, 4.26, 0, 1.04, 0, 39)
        c.position.lerp(pos, k)
        c.quaternion.slerp(rot, k)
        c.fov = lerp(39, angle, k)
      }
    } else if (f.state === 'won') {
      const u = smooth(0.14, 1.82, f.result),
        h = f.yaw + 0.48 + 0.29 * u,
        d = 1.96 + 2.7 * u
      cut(d * sin(h), 1.42 + 0.4 * u, d * cos(h), 0, boss.focus.y - 0.15 - 0.39 * u, 0, small ? 58 : 39)
    } else if (a?.id === 'vespers') {
      const t = a.t,
        weight = smooth(0, 0.85, t) * (1 - smooth(13.37, a.length, t))
      const near = smooth(4, 12, g.x * sin(cam.yaw) + g.z * cos(cam.yaw))
      const show = still ? 0 : (1 - smooth(1.34, 2.53, t)) * (1 - 0.87 * near)
      const drop = still ? 0 : smooth(11.42, 12.08, t) * (1 - smooth(13.23, 14.12, t)) * (1 - near * 0.64)
      const fall = still ? 0 : smooth(8.6, 9.64, t) * (1 - smooth(10.37, 11.19, t))
      const d = 20.4 - 7.4 * show - 2.14 * drop + 1.73 * near,
        k = 0.18 + 0.13 * near
      const x = g.x * k,
        z = g.z * k
      pos.copy(c.position)
      rot.copy(c.quaternion)
      c.position.set(
        x + sin(cam.yaw) * d,
        13.4 - 9.8 * show - 3.2 * fall - 5.31 * drop,
        z + cos(cam.yaw) * d,
      )
      c.lookAt(x, 2.56 + 3.65 * show + 1.89 * fall + 2.56 * drop - 0.69 * near, z)
      c.position.lerp(pos, 1 - weight)
      c.quaternion.slerp(rot, 1 - weight)
      c.fov = lerp(c.fov, (small ? 82 : 63) + 3 * drop - 4 * show, weight)
    } else if (a?.id === 'dirge') {
      const t = a.t,
        age = t - a.beats[1]
      const weight = smooth(0, 0.84, t) * (1 - smooth(a.length - 1.44, a.length, t))
      const show = still
        ? 0
        : (1 - smooth(0.81, 1.66, t)) *
          (1 - 0.87 * smooth(6.4, 12, g.x * sin(cam.yaw) + g.z * cos(cam.yaw)))
      const strike = still ? 0 : smooth(-0.16, 0.19, age) * (1 - smooth(0.42, 1.33, age))
      const near = smooth(6.1, 13, g.x * sin(cam.yaw) + g.z * cos(cam.yaw))
      // Centre the court before the five-way lock. Following the player
      // here can push the opposite flower under the skill buttons.
      const wide = still
        ? 1
        : smooth(0.75, 1.68, t) * (1 - smooth(a.beats[1] - 2.98, a.beats[1] - 1.78, t))
      const d = lerp(18.8 + 2.7 * near - 5.8 * show + 1.13 * strike, 24, wide)
      const x = g.x * 0.27 * (1 - wide),
        z = g.z * 0.27 * (1 - wide)
      pos.copy(c.position)
      rot.copy(c.quaternion)
      c.position.set(
        x + d * sin(cam.yaw),
        lerp(11.2 - 6.4 * show - 2.6 * strike, 14, wide),
        z + d * cos(cam.yaw),
      )
      c.lookAt(x, lerp(3.39 + 2.73 * show + 1.1 * strike - 1.35 * near, 2.6, wide), z)
      c.position.lerp(pos, 1 - weight)
      c.quaternion.slerp(rot, 1 - weight)
      c.fov = lerp(c.fov, (small ? 79 : 61) + 4 * strike - 4 * show + 2 * wide, weight)
    } else if (a?.ultimate) {
      const u = smooth(0, 1.24, a.t) * (1 - smooth(a.length - 1.32, a.length, a.t))
      const eye = a.id === 'witness',
        age = a.t - a.beats.at(-1)
      const reveal = still ? 0 : smooth(-0.32, 0.15, age) * (1 - smooth(0.48, 1.32, age))
      const recoil = eye && !still ? smooth(-0.014, 0.123, age) * (1 - smooth(0.14, 0.85, age)) : 0
      const d = eye ? 16.1 : 15.1,
        k = eye ? 0.32 : 0.42,
        x = g.x * k,
        z = g.z * k
      pos.copy(c.position)
      rot.copy(c.quaternion)
      c.position.set(
        x + sin(cam.yaw) * (d + 2.55 * reveal),
        (eye ? 16.8 : 15.1) - 5.37 * reveal,
        z + cos(cam.yaw) * (d + 2.55 * reveal),
      )
      c.lookAt(x, 2.19 + reveal * 1.07 + recoil * 0.86, z)
      c.position.lerp(pos, 1 - u)
      c.quaternion.slerp(rot, 1 - u)
      c.fov = lerp(c.fov, (small ? 79 : 61) + reveal * 4 + recoil * 5.1, u)
    } else if (a && g.action?.id !== 'r') {
      const u = smooth(0, 0.6, a.t) * (1 - smooth(a.length - 0.82, a.length, a.t))
      if (a.id === 'trace') {
        const follow = still ? 0.56 : 1
        c.translateZ(2.84 * u * follow)
        c.position.y += 1.54 * u * follow
        c.rotateX(-0.124 * u * follow)
      }
      c.translateZ(u * (still ? 0.69 : 1.36))
      c.position.y += u * 1.13
      c.fov += u * 4
    }
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
}
export function mirrorCourt(scene, assets, effects, pipe) {
  const boss = sorceress(scene, assets.veyra.scene),
    lens = director(boss)
  const stage = court(scene, assets),
    fx = sorcery(scene, effects, pipe, boss, assets.rig.scene)
  const light = new T.HemisphereLight(0xffeadf, 0x9070c9, 1.75),
    rim = new T.DirectionalLight(0xf7afda, 2.41)
  rim.position.set(-4, 8, -7)
  scene.add(light, rim)
  function update(g, c, cam) {
    const f = g.field,
      a = f.cast
    let impact = 0
    if (a)
      for (let j = 0; j < a.beats.length; j++) {
        const d = a.t - a.beats[j]
        if (d >= 0) impact = max(impact, exp(-d * 9))
      }
    if (cam.reduced) impact *= 0.32
    const u = a?.ultimate ? smooth(0, 1.4, a.t) * (1 - smooth(a.length - 1.4, a.length, a.t)) : 0
    light.intensity = 1.75 - 0.65 * u
    rim.intensity = 2.41 + 1.3 * u + 1.82 * impact
    boss.animate(f, cam.reverseAngle)
    lens(g, c, cam, a)
    stage(g, c, u, impact, boss.root.position.y, cam.reduced)
    pipe.resetPulse()
    fx(g, c, cam)
  }
  update.dispose = fx.dispose
  return update
}
