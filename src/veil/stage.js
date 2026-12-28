import { tempestCamera } from './tempestShots'
import * as T from 'three'
import { smooth, lerp } from '../combat'
import { handoff } from './duel'
import { sorceress } from './actor'
import { fault } from './fault'
import { court } from './court'
import { sorcery } from './sorcery'
const { max, abs, sin, cos, exp } = Math

function director(boss) {
  const tempest = tempestCamera(boss)
  const gameplay = new T.Vector3(),
    pos = new T.Vector3(),
    rot = new T.Quaternion(),
    pinch = new T.Vector3(),
    knuckle = new T.Vector3()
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
    } else if (a?.id === 'vesperal') {
      tempest(g, c, cam, a)
    } else if (a?.id === 'trace' && g.action?.id !== 'r') {
      const t = a.t
      const high = boss.root.position.y
      const cast = smooth(1.25, 1.74, t)
      const orig = c.fov
      pos.copy(c.position)
      rot.copy(c.quaternion)
      if (f.cueing && !still) {
        // Her right sleeve sweeps across the lens, then the salvo passes
        // camera right. Cut back to the player's bearing before impact.
        const yaw = a.yaw - 0.12 - 0.62 * cast
        const d = (small ? 5.23 : 3.12) + 0.42 * cast
        const pan = (small ? 0.08 : 0.86) * cast
        const h = high + 1.14 + 0.01 * cast
        cut(
          d * sin(yaw),
          h - 0.26 + 0.93 * cast,
          d * cos(yaw),
          pan * cos(yaw),
          h,
          -pan * sin(yaw),
          (small ? 51 : 39) + 4 * cast,
          0.136 + 0.02 * cast,
        )
        const enter = smooth(0, 0.29, t)
        c.position.lerp(pos, 1 - enter)
        c.quaternion.slerp(rot, 1 - enter)
        c.fov = lerp(orig, c.fov, enter)
      } else {
        const u = smooth(0.2, 1.47, t) * (1 - smooth(3.48, a.length, t))
        const wide = (still ? 0.78 : 1) * u
        c.translateZ(1.14 * wide)
        c.position.y += 1.84 * wide
        c.rotateX(-0.154 * wide)
        c.fov += 3.6 * wide
      }
    } else if (a?.id === 'orrery') {
      const t = a.t,
        at = boss.root.position,
        y = at.y,
        orig = c.fov
      const S = sin(a.yaw),
        C = cos(a.yaw)
      pos.copy(c.position)
      rot.copy(c.quaternion)
      function shot(x, h, z, tx, ty, tz, lens) {
        cut(
          C * x + S * z,
          h,
          C * z - S * x,
          C * tx + S * tz,
          ty,
          C * tz - S * tx,
          lens + (small ? 12 : 0),
        )
      }
      const weight = smooth(0, 0.32, t) * (1 - smooth(16.57, 17.87, t))
      const finale = f.curtainCall && !still && t >= 16.16
      if ((t >= handoff || still) && !finale) {
        // Handoff is complete before Liora can move. Keep the player's yaw
        // and hold it through the rewind, including lock-on and the detonation.
        const follow = small ? 0.72 : 0.39
        const x = g.x * follow,
          z = g.z * follow
        const distance = small ? 14.6 : 16.6
        const near = smooth(6, 13, g.x * sin(cam.yaw) + g.z * cos(cam.yaw))
        // Hold yaw through impact. Pull straight back for the near end of
        // the breach, then cut to the landing as the pupil collapses.
        const dt = t - a.beats[5]
        const clear = still ? 0 : smooth(-0.04, 0.232, dt) * (1 - smooth(0.52, 1.29, dt))
        const d = distance + near * 3.8 + 2.58 * clear
        const high = 13.77 + near * 1.44 + 0.72 * clear
        cut(
          x + d * sin(cam.yaw),
          high,
          z + d * cos(cam.yaw),
          x,
          1.83 - near * 0.83 - 0.53 * clear,
          z,
          small ? 76 : 58,
        )
      } else if (finale) {
        // Only when the player has released the movement and attack controls.
        const u = smooth(16.16, 17.57, t)
        shot(
          -0.83 + 0.63 * u,
          y + 2.26 - u * 0.89,
          4.24 - 1.84 * u,
          0,
          y + 0.96 + 0.34 * u,
          0,
          36 - 3 * u,
        )
      } else if (t < 1.41) {
        const k = smooth(0.17, 1.28, t)
        shot(-0.68 + 0.56 * k, 1.32 + 0.14 * k, 3.04 - 1.08 * k, -0.09, 1.09 + 0.24 * k, 0.11, 40 - 7 * k)
      } else if (t < 2.41) {
        const k = smooth(1.41, 2.5, t)
        shot(1.62 + 0.45 * k, 1.37 - 0.65 * k, 3.48 + 1.84 * k, 0, 1.1 + 0.25 * k, 0, 38 + 5 * k)
      } else if (t < 3.57) {
        const k = smooth(2.46, 3.58, t)
        const x = at.x * C - at.z * S,
          z = at.x * S + at.z * C
        shot(-1.08 + 1.73 * k, y + 0.61 + 0.93 * k, 3.36 - 0.67 * k, 0.65 * x, y + 1.08, z, 43)
      } else if (t < 4.72) {
        const k = smooth(3.5, 4.72, t)
        shot(-0.17 + 0.19 * k, y + 0.9, 2.79 + 5.42 * k, 0, y + 1, 0, 38 + 4 * k)
      } else if (t < 6.21) {
        const k = smooth(4.72, 6.24, t)
        shot(0.01, y - 0.26, 9.66 + 1.75 * k, 0, y + 3.16 + 0.62 * k, 0, 46)
      } else if (t < 6.96) {
        const k = smooth(6.22, 6.96, t)
        shot(
          0.7 - 0.97 * k,
          y + 2.48 - 1.2 * k,
          4.31,
          -0.35 + 0.21 * k,
          y + 0.72 + 0.45 * k,
          0.72 * k,
          43 - 6 * k,
        )
      } else if (t < 8.03) {
        const k = smooth(6.94, 7.87, t)
        // Aim at the two distal joints, never a static offset from the face.
        boss.bones.RightHandThumb4.getWorldPosition(pinch)
        boss.bones.RightHandIndex4.getWorldPosition(knuckle)
        pinch.lerp(knuckle, 0.5)
        const x = pinch.x * C - pinch.z * S,
          z = pinch.x * S + pinch.z * C
        shot(
          x - 0.67 + 0.34 * k,
          pinch.y + 0.145 - 0.11 * k,
          z + 0.84 - 0.485 * k,
          x * 0.98,
          pinch.y + 0.043 - 0.026 * k,
          z - 0.021,
          33 - 6 * k,
        )
      } else {
        const k = smooth(8.07, handoff, t)
        shot(0, -0.8 + 2.51 * k, 49 - 5.12 * k, 0, 0.74 + 0.46 * k, 0, 45 - 2 * k)
      }
      const blend = finale ? 1 - smooth(17.57, 17.94, t) : weight
      c.position.lerp(pos, 1 - blend)
      c.quaternion.slerp(rot, 1 - blend)
      c.fov = lerp(orig, c.fov, blend)
    } else if (a?.id === 'dirge') {
      const t = a.t
      const weight = smooth(0, 0.69, t) * (1 - smooth(16.91, a.length, t))
      const pull = still ? 1 : smooth(7.23, 7.63, t)
      const throwBack = smooth(6.76, 7.44, t)
      const close = smooth(4.64, 6.74, t)
      const approach = smooth(0.12, 2.76, t)
      const arch = smooth(2.43, 4.2, t)
      // A single dolly along the line of play. Return to the player's
      // camera yaw and frame the entire floor before the first impact.
      const h = a.yaw - 0.38 * (1 - approach) + 0.083 * sin(t * 1.07)
      const d = 4.77 - 2.49 * approach + 1.18 * arch - 2.23 * close + 6.42 * throwBack
      const lead = 0.95 + 0.39 * approach + 0.55 * arch - 0.324 * close - 0.99 * throwBack
      const altitude = boss.root.position.y
      const x = sin(h) * d,
        z = cos(h) * d
      const y = altitude + 1.06 + 0.85 * (1 - approach) - 0.41 * arch + 0.75 * close - 0.26 * throwBack
      const near = smooth(5, 13, g.x * sin(cam.yaw) + g.z * cos(cam.yaw))
      const back = 14.42 + near * 3.84
      const px = 0.57 * g.x,
        pz = 0.57 * g.z
      pos.copy(c.position)
      rot.copy(c.quaternion)
      c.position.set(x, y, z)
      c.lookAt(0, altitude + lead, 0)
      if (pull > 0) {
        const angle = cam.yaw
        const dst = gameplay.set(px + back * sin(angle), 11.59 + near * 0.91, pz + back * cos(angle))
        c.position.lerp(dst, pull)
        c.lookAt(px * pull, lerp(altitude + lead, 3.48 - 1.54 * near, pull), pz * pull)
      }
      c.position.lerp(pos, 1 - weight)
      c.quaternion.slerp(rot, 1 - weight)
      c.fov = lerp(
        c.fov,
        lerp((small ? 60 : 42) - 9 * close + 12 * throwBack, small ? 81 : 61, pull),
        weight,
      )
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
  const fracture = fault()
  const stage = court(scene, assets, fracture.uniforms),
    fx = sorcery(scene, effects, pipe, boss, fracture.uniforms)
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
    if (a?.id === 'vesperal') {
      const st = a.t
      const flash = (at) => exp(-(((st - at) / 0.086) ** 2))
      impact = max(impact, 0.64 * flash(1.32), 0.31 * flash(1.91), 0.62 * flash(14.91))
    }
    if (cam.reduced) impact *= 0.32
    const u = a?.ultimate ? smooth(0, 1.4, a.t) * (1 - smooth(a.length - 1.4, a.length, a.t)) : 0
    light.intensity = 1.75 - 0.65 * u
    rim.intensity = 2.41 + 1.3 * u + 1.82 * impact
    boss.animate(f, cam.reverseAngle)
    lens(g, c, cam, a)
    fracture.update(a, cam.reduced)
    stage(g, c, u, impact, boss.root.position.y, cam.reduced)
    pipe.resetPulse()
    fx(g, c, cam)
  }
  update.dispose = () => {
    fx.dispose()
    stage.dispose()
  }
  return update
}
