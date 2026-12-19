import * as T from 'three'
import { mesh, V } from '../mesh'
import { smooth, lerp } from '../combat'
import { dancer, handoff } from './duel'
import * as G from './porcelain'
const { sin, cos, PI, max } = Math
const signs = [-1, 1]
function batch(parent, geo, mat, n) {
  const m = new T.InstancedMesh(geo, mat, n)
  m.frustumCulled = false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(m)
  return m
}
// Inverted crystal drops swing outside the playable area until the floor cue.
export function pinHeight(i, t) {
  return 4.88 + cos(i + 4 * t) * 0.19 - 2.21 * smooth(2.303, 2.52, t) + 5.7 * smooth(3.74, 4.13, t)
}
export function duplicate(path, i) {
  for (let j = 0; j < i; j++)
    if (Math.hypot(path[i].x - path[j].x, path[i].z - path[j].z) < 0.65) return true
  return false
}
export function company(root, boss, pipe) {
  const mat = G.porcelain(pipe)
  const skull = batch(root, G.mask(), mat, 8),
    skirts = batch(root, G.gown(), mat, 8),
    limbs = batch(root, G.arm(), mat, 16)
  const bride = batch(root, G.gown(true), mat, 2)
  const pins = batch(root, G.pin(), mat, 8)
  const pinTint = new T.Color()
  const fixture = mesh(G.canopy(), mat, root)
  fixture.name = 'Chandelier'
  const crystal = [0, 1].map((i) => batch(root, G.canopyRib(i), mat, 8))
  crystal.forEach((m, i) => {
    m.name = 'Lustre' + i
  })
  const shears = signs.map((s) => mesh(G.shears(s), mat, root))
  shears[0].name = 'LeftShear'
  shears[1].name = 'RightShear'

  pins.name = 'Pins'
  const borrowed = boss.blade.clone()
  root.add(borrowed)
  const catchPoint = new V(),
    spinPose = new T.Quaternion(),
    spinFrame = new T.Euler()
  const dummy = new T.Object3D(),
    local = new T.Object3D(),
    mx = new T.Matrix4()
  const anchor = new V(),
    wrist = new V()
  const props = [skull, skirts, bride, limbs, pins, ...crystal]
  function place(x, y, z, yaw, roll, pitch, size) {
    dummy.position.set(x, y, z)
    dummy.rotation.set(pitch, yaw, roll, 'YXZ')
    dummy.scale.setScalar(max(0.0001, size))
    dummy.updateMatrix()
  }
  function item(m) {
    m.setMatrixAt(m.count++, dummy.matrix)
  }
  function doll(x, y, z, yaw, roll, scale, armAngle, headTilt, white, tether) {
    if (scale < 0.002) return
    place(x, y, z, yaw, roll, 0, scale)
    if (white) item(bride)
    else item(skirts)
    local.position.set(0, 2.088, 0.03)
    local.rotation.set(0.12 + headTilt, roll * 0.73, -roll * 0.84)
    local.updateMatrix()
    skull.setMatrixAt(skull.count++, mx.multiplyMatrices(dummy.matrix, local.matrix))
    for (const s of signs) {
      local.position.set(0.364 * s, 1.61, 0)
      local.rotation.set(0.04, s === 1 ? 0 : PI, armAngle + roll * s, 'YXZ')
      local.updateMatrix()
      limbs.setMatrixAt(limbs.count++, mx.multiplyMatrices(dummy.matrix, local.matrix))
      if (flying) wrists[s < 0 ? 0 : 1].set(0.566, 0.059, 0.11).applyMatrix4(mx)
      if (tether) {
        wrist.set(0.64, 0.05, 0.1).applyMatrix4(mx)
        if (s === 1) catchPoint.copy(wrist)
        if (s === 1 && flying < 0.5)
          thread(
            wrist.x,
            wrist.y,
            wrist.z,
            wrist.x + s * 1.4,
            wrist.y + 9,
            wrist.z - 1,
            0.012 * scale,
            white ? 2 : 0,
          )
      }
    }
  }
  const wrists = [new V(), new V()]
  let lead = false,
    threadScale = 0
  function hitch(side, point) {
    const q = wrists[side < 0 ? 0 : 1]
    thread(point.x, point.y, point.z, q.x, q.y, q.z, threadScale, lead ? 2 : 0)
  }
  let thread,
    flying = 0
  return (f, line, camera, jewels, works) => {
    jewels.jaws = shears
    thread = line
    for (const m of props) m.count = 0
    fixture.visible = borrowed.visible = false
    for (const o of shears) o.visible = false
    const a = f.cast,
      id = a?.id,
      t = a?.t || 0,
      first = a?.marks[0]
    flying = id === 'ball' ? 1 : 0
    anchor.copy(boss.hand).sub(root.position)
    if (f.state === 'intro' || (f.state === 'duel' && !a)) {
      const intro = f.state === 'intro'
      const k = intro ? smooth(2.92, 4.21, f.intro) * (1 - smooth(6.86, 7.48, f.intro)) : 0
      if (k > 0)
        for (let j = 0; j < 6; j++) {
          const x = (j - 2.5) * 2.71,
            z = -7 - 0.2 * cos(j)
          doll(
            x,
            1.15 + sin(j + f.intro) * 0.43 - 3 * (1 - k) - 2 * smooth(6.85 + j * 0.021, 7.42, f.intro),
            z,
            0,
            (j - 2.5) * 0.051,
            k * 1.36,
            0.42 * k - 0.76,
            0.41,
            false,
            true,
          )
          if (f.intro < 5.83)
            thread(
              anchor.x,
              anchor.y,
              anchor.z,
              x,
              2.21,
              z,
              0.017 * k * (1 - smooth(5.32, 5.83, f.intro)),
              0,
            )
        }
    }
    if (id === 'heir') {
      const q = a.marks[1]
      if (q) {
        const k = smooth(1.43, 1.81, t) * (1 - smooth(2.51, 3.03, t))
        const spin = smooth(2.18, 2.58, t)
        doll(
          q.x,
          0.48 + sin(t * 5) * 0.19,
          q.z,
          q.yaw + spin * 5.12,
          -0.14,
          k * 1.24,
          0.2 - spin * 0.8,
          0.24,
          false,
          true,
        )
        const u = smooth(1.67, 2.03, t) * (1 - smooth(2.47, 2.68, t))
        if (t > 1.67 && t < 2.68) {
          borrowed.visible = true
          boss.blade.getWorldPosition(borrowed.position).sub(root.position)
          borrowed.position.lerp(catchPoint, u)
          borrowed.position.y += sin(u * PI) * 1.36
          boss.blade.getWorldQuaternion(borrowed.quaternion)
          spinPose.setFromEuler(spinFrame.set(0, q.yaw + spin * 5.12, -PI / 2, 'YXZ'))
          borrowed.quaternion.slerp(spinPose, u)
          borrowed.scale.setScalar(1 + u * 0.41)
          const { x, y, z } = borrowed.position
          thread(anchor.x, anchor.y, anchor.z, x, y, z, 0.024, 1)
        }
      }
    }
    if (id === 'tailor' && first) {
      const k = smooth(0.13, 0.67, t) * (1 - smooth(3.21, 3.92, t))
      const close = smooth(1.38, 1.56, t) - smooth(2.74, 2.98, t)
      const opening =
        0.618 - 0.636 * close + 0.017 * sin(47 * (t - 1.56)) * close * (1 - smooth(1.56, 1.83, t))
      for (let j = 0; j < 2; j++) {
        const o = shears[j],
          s = signs[j],
          yaw = first.yaw + s * opening
        o.visible = k > 0.001
        o.position.set(first.x, 0.53 + 0.29 * j + 0.29 * sin(PI * close), first.z)
        o.rotation.set(0.003 + 0.011 * (1 - k), yaw, s * 0.083, 'YXZ')
        o.scale.setScalar(k)
        const x = first.x + cos(yaw) * s * 0.86 - sin(yaw) * 2,
          z = first.z - sin(yaw) * s * 0.86 - cos(yaw) * 2
        doll(x, 0.88 + close * 0.93, z, yaw, 0.21 * s, k, 0.45 - 0.89 * close, 0.22, false, true)
        thread(anchor.x, anchor.y, anchor.z, x, 1.27 + close * 0.93, z, 0.023 * k, 0)
      }
    }
    if (id === 'trace' && first) {
      const path = first.nodes
      const cool = smooth(2.55, 2.92, t)
      pinTint.setRGB(1 - 0.86 * cool, 1 + 1.37 * cool, 1 + 2.41 * cool)
      for (let i = 0; i < path.length; i++) {
        const q = path[i],
          start = i * 0.21 + 0.09
        if (duplicate(path, i)) continue
        const k = smooth(start, start + 0.29, t) * (1 - smooth(3.96, 4.48, t))
        const y = pinHeight(i, t)
        place(q.x, y, q.z, first.yaw + 0.36 * sin(i + t * 2), PI + 0.077 * sin(i), 0.04, k * 0.721)
        pins.setColorAt(pins.count, pinTint)
        item(pins)
      }
      const u = (path.length - 1) * smooth(2.54, 3.77, t),
        j = Math.floor(u),
        q = path[j],
        next = path[j + 1] || q
      doll(
        lerp(q.x, next.x, u - j) - 2.34 * sin(first.yaw),
        1.11 + sin(3 * t) * 0.19,
        lerp(q.z, next.z, u - j) - 2.34 * cos(first.yaw),
        first.yaw,
        cos(t * 4) * 0.32,
        smooth(0.23, 0.89, t) * (1 - smooth(3.88, 4.45, t)),
        sin(t * 2) * 0.54,
        0.3,
        false,
        false,
      )
    }
    if (id === 'ball') {
      const ang = dancer(a, t),
        fall = smooth(18.97, 19.32, t),
        end = 1 - smooth(19.6, 21.46, t)
      const hoist = smooth(14.96, 18.62, t)
      const shift = handoff(t)
      const next = Math.min(6, a.fired),
        beat = a.beats[next]
      const prev = a.beats[Math.max(0, a.fired - 1)]
      const pull = smooth(beat - 0.61, beat - 0.096, t) * (1 - smooth(beat - 0.081, beat, t))
      const launch = smooth(beat - 0.088, beat, t) * (1 - smooth(beat + 0.044, beat + 0.49, t))
      const strike = Math.max(launch, a.fired ? 1 - smooth(prev + 0.044, prev + 0.49, t) : 0)
      const cadence = smooth(prev + 0.05, prev + 0.84, t)
      const step = a.fired === 0 ? 0 : a.fired - 1 + cadence
      for (let i = 0; i < 8; i++) {
        const white = i === (Math.round(shift) * a.sign + 8) % 8
        const mix = i === 0 ? 1 - shift : i === (8 + a.sign) % 8 ? shift : 0
        const theta = ang + ((i - a.sign * shift) * PI) / 4
        const k = smooth(0.38 + i * 0.126, 1.89 + i * 0.116, t) * end
        const radius = lerp(10.81 + 2.14 * hoist + 0.6 * pull, 6.1, mix)
        const x = sin(theta) * radius,
          z = cos(theta) * radius
        const bow = white ? 0.16 : 0.34
        const bob =
          0.61 + 0.44 * pull + 0.12 * cos(3.02 * t + i) - bow * strike + (white ? 0 : hoist * 3.72)
        const direction = theta + mix * PI + step * PI * a.sign
        const tilt = 0.104 * cos(2.87 * t + i) + bow * strike
        const scale = k * (1.33 + 0.24 * mix) * (1 - (white ? 0 : 1) * smooth(18.93, 19.45, t))
        doll(
          x,
          bob,
          z,
          direction,
          tilt,
          scale,
          0.19 + 0.67 * pull - 0.81 * strike + 0.31 * hoist,
          0.14 + strike * 0.52,
          white,
          false,
        )
        if (scale > 0.05) {
          lead = white
          threadScale = 0.013 * scale
          works.controller(
            x,
            bob + scale * (3.38 + 0.29 * pull - 0.19 * strike),
            z,
            direction,
            tilt * 0.86,
            scale * 0.856,
            white,
            strike,
            hitch,
          )
        }
      }
      // The fall seats the pendant first. The two rings of arms then
      // fan apart, leaving a crown below the dancers instead of a pile.
      const k = smooth(13.61, 16.39, t) * (1 - smooth(19.91, 21.25, t))
      const settle = smooth(19.312, 19.88, t),
        rev = t * 0.44 + 0.61 * fall + 0.58 * settle
      fixture.visible = k > 0.001
      fixture.scale.setScalar(k)
      fixture.position.y =
        0.132 + (1 - fall) * (9.6 - 3.87 * hoist + 0.32 * sin(t * 1.84)) + 0.272 * sin(settle * PI)
      works.box(a, fixture.position.y, k, Math.atan2(camera.position.x + f.ox, camera.position.z + f.oz))
      fixture.rotation.y = rev
      for (let i = 0; i < 16; i++) {
        const v = (i * PI) / 8 + rev,
          odd = i % 2
        const tilt =
          (odd ? 0.024 : 0.082) * sin(2 * t) + 0.136 * (1 - fall) - (odd ? 0.042 : 0.38) * settle
        place(0, fixture.position.y + 1.54 * k * (1 - cos(tilt)), 0, v, 0, tilt, k)
        item(crystal[odd])
      }
    }
    if (pins.count) pins.instanceColor.needsUpdate = true
    for (const m of props) {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = true
    }
  }
}
