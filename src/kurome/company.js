import { tipY, bobbinPose, swordPose } from './marionette'
import { executionBlade, temper } from './dirk'
import { execution, CONTACT } from './cut'
import * as T from 'three'
import { mesh, V, TAU } from '../mesh'
import { smooth, lerp } from '../combat'
import { dancer, handoff } from './duel'
import * as G from './porcelain'
const { sin, cos, PI, abs, max } = Math
function group(parent) {
  const g = new T.Group()
  parent.add(g)
  return g
}
const signs = [-1, 1],
  lengths = [0.67, 0.95, 1, 0.93, 0.75]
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
// Give each socket a target in the puppet's left-to-right order.
// This is fixed by cast direction and never swaps as the camera orbits.
function assignment(m, j, c, s) {
  const q = m.nodes[j]
  let rank = 0
  for (let i = 0; i < 5; i++) {
    const p = m.nodes[i]
    const dx = (p.x - q.x) * c - (p.z - q.z) * s
    if (dx < -0.0001 || (abs(dx) <= 0.0001 && i < j)) rank++
  }
  return rank
}
export function company(root, boss, pipe) {
  const mat = G.porcelain(pipe),
    rig = {}
  const skull = batch(root, G.mask(), mat, 8),
    skirts = batch(root, G.gown(), mat, 8),
    limbs = batch(root, G.arm(), mat, 16)
  const bride = batch(root, G.gown(true), mat, 2)
  const light = new T.Vector2(-1, 0),
    steel = temper(pipe, light)
  const sword = executionBlade(false),
    sabres = batch(root, sword, steel, 32)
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
  const boxes = [batch(root, G.coffin(false), mat, 3), batch(root, G.coffin(true), mat, 1)]
  const mother = group(root),
    face = mesh(G.mask(true), mat, mother),
    chest = mesh(G.gown(false, true), mat, mother)
  const hand = G.palm(),
    fingers = batch(root, G.finger(), mat, 10)
  const hands = signs.map((s) => {
    const pivot = group(root)
    const palm = mesh(hand, mat, pivot)
    palm.name = s < 0 ? 'Suspension' : 'SwordHand'
    const joints = Array.from({ length: 5 }, (_, i) => {
      const obj = new T.Object3D()
      obj.scale.y = lengths[i]
      obj.position.set((i - 2) * 0.236, 0.037 + 0.052 * abs(i - 2), 0)
      return obj
    })
    return { pivot, joints, palm }
  })

  const relic = mesh(executionBlade(true), steel, root)
  relic.name = 'Execution'
  fingers.name = 'Digits'
  const grip = new T.Object3D()
  const curl = { morphTargetInfluences: [0, 0, 0, 0] }
  fingers.setMorphAt(0, curl)
  sabres.name = 'Sabres'
  pins.name = 'Pins'
  boxes.forEach((m, i) => {
    m.name = 'Reliquary' + i
  })
  const borrowed = boss.blade.clone()
  root.add(borrowed)
  const catchPoint = new V(),
    spinPose = new T.Quaternion(),
    spinFrame = new T.Euler()
  const dummy = new T.Object3D(),
    local = new T.Object3D(),
    mx = new T.Matrix4()
  const anchor = new V(),
    wrist = new V(),
    tip = new V()
  const sockets = Array.from({ length: 10 }, () => new V())
  const props = [skull, skirts, bride, limbs, pins, sabres, fingers, ...crystal, ...boxes]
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
    mother.visible = fixture.visible = relic.visible = borrowed.visible = false
    for (const o of shears) o.visible = false
    for (const h of hands) h.pivot.visible = false
    const a = f.cast,
      id = a?.id,
      t = a?.t || 0,
      p = f.current,
      last = a?.marks[a.fired - 1],
      first = a?.marks[0]
    flying = id === 'ball' ? 1 : 0
    anchor.copy(boss.hand).sub(root.position)
    jewels.hand.copy(anchor)
    tip.copy(boss.tip).sub(root.position)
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
    if (id === 'casket' && first) {
      works.cemetery(a)
      for (let i = 0; i < 3; i++) {
        const q = first.nodes[i],
          white = i === first.white,
          k =
            smooth(0.16 + i * 0.077, 0.81 + i * 0.077, t) *
            (1 - smooth(a.sealed ? 1.91 : 3.5, a.sealed ? 2.62 : 4.13, t))
        const drop = smooth(1.38 + i * 0.042, 1.82, t),
          up = a.sealed || white ? 0 : smooth(2.11, 2.93, t)
        // The lower bevel stays on the boards throughout the hinge turn.
        const y = 0.089 + (1 - drop) * 3.93 + 2.46 * sin(up * 1.43),
          pitch = 0.99 * (1 - drop) - up * 1.43
        place(q.x, y, q.z, first.yaw, 0, pitch, k * 1.43)
        item(boxes[+white])
        works.tomb(a, i, dummy.matrix, k)
        if (k > 0.01) thread(anchor.x, anchor.y, anchor.z, q.x, y, q.z, 0.024 * k, white ? 2 : 0)
        if (!white && up > 0) {
          const pos = q.x + sin(first.yaw) * 1.74
          doll(
            pos,
            0.43,
            q.z + cos(first.yaw) * 1.74,
            first.yaw + PI * smooth(3.16, 3.56, t),
            0.1,
            k * up * 1.42,
            0.7 - 1.2 * smooth(3.19, 3.39, t),
            0.29,
            false,
            true,
          )
        }
      }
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
    if (id === 'ninth') {
      const yaw = a.view,
        s = sin(yaw),
        c = cos(yaw)
      const up = smooth(0.13, 2.8, t),
        end = smooth(21.69, 24.28, t)
      const rise = smooth(16.92, 20.09, t),
        slash = smooth(CONTACT - 0.21, CONTACT + 0.26, t)
      const queenY = -12.78 - (1 - up + end) * 37 + rise * 1.94
      execution(t, rig)
      // Finish pulling a caught doll even if the next sword warning
      // already exists. Changing orders early snapped the wrist to rest.
      const pulling = last?.kind === 'suture' && t - last.time < 0.657
      const recoiling = last?.kind === 'thrall' && t - last.time < 0.33
      const order = pulling || recoiling ? last : p?.kind === 'suture' || p?.kind === 'thrall' ? p : last
      const pluck = t < 17.22 && (order?.kind === 'suture' || order?.kind === 'thrall')
      const delay = pluck ? t - order.time : 10
      const wind = smooth(-0.84, -0.32, delay) * (1 - smooth(-0.19, -0.01, delay))
      const snap = smooth(-0.18, 0.01, delay) * (1 - smooth(0.036, 0.33, delay))
      const tug = pulling ? smooth(0.006, 0.277, delay) * (1 - smooth(0.285, 0.651, delay)) : 0
      const attack = wind * 0.63 - snap + 0.69 * tug
      // Lower the backcloth before the orbiting camera crosses its
      // silhouette. The attacking hand stays in world space.
      const eyeDepth = (camera.position.x + f.ox) * s + (camera.position.z + f.oz) * c
      const hide = smooth(5.4, 14.8, -eyeDepth)
      mother.visible = hide < 0.999
      mother.position.set(-s * 20.51, queenY - 34 * hide, -c * 20.51)
      mother.rotation.y = yaw
      mother.scale.setScalar(11.51)
      face.position.set(0.043 * sin(t), 2.078 + 0.05 * cos(t), 0.078)
      face.rotation.set(
        0.17 + 0.074 * sin(t * 1.8) + 0.38 * slash,
        0.156 * sin(t * 0.82),
        -0.082 + 0.123 * sin(t * 0.74),
      )
      chest.rotation.z = 0.021 * cos(t * 0.93)
      for (let j = 0; j < 2; j++) {
        const h = hands[j],
          sign = signs[j],
          event = a.marks[j * 2]
        const dt = t - (j === 0 ? 4.84 : 9.12)
        const seek = smooth(-2.22, -0.43, dt) * (1 - smooth(0.22, 1.81, dt))
        const strike = smooth(-0.37, 0.0, dt) * (1 - smooth(0.09, 0.94, dt))
        const take = j === 1 ? smooth(16.87, 18.17, t) : 0
        const x = lerp(sign * (11.14 + 0.76 * sin(t + j) + rise * (j === 0 ? -5.47 : 1.83)), rig.x, take)
        const z = lerp(-8.54 - (j === 0 ? rise * -2.92 : 0), rig.z, take)
        const X = lerp(c * x + s * z, event?.x || 0, seek),
          Z = lerp(-s * x + c * z, event?.z || 0, seek)
        const Y =
          lerp(
            lerp(6.76 + 0.71 * sin(1.27 * t + j) + rise * (j === 0 ? 8.29 : 3), rig.y + 1.11, take),
            8.48,
            seek,
          ) -
          7.38 * strike +
          15 * (1 - up + end)
        h.pivot.visible = true
        const conducts = pluck && (order.kind === 'thrall' || order.index === j * 2 + 1)
        const jerk = conducts ? attack : 0
        h.pivot.position.set(X - 1.08 * jerk * sign * c, Y + 1.91 * jerk, Z + 1.08 * jerk * sign * s)
        h.pivot.rotation.set(
          -0.45 - 0.87 * strike + 0.41 * take + 0.22 * jerk,
          yaw - sign * 0.22 + take * (rig.az + 0.22),
          sign * (-0.31 + 0.29 * seek - 0.08 * rise) + take * (slash * 0.66 - 0.34),
          'YXZ',
        )
        h.pivot.scale.setScalar(3.61)
        const gripWeight = j === 1 ? smooth(16.97, 18.22, t) * (1 - smooth(22.69, 23.29, t)) : 0
        h.palm.morphTargetInfluences[0] = gripWeight
        if (gripWeight > 0) {
          // Set the palm relative to the actual mid-grip of the katana.
          // Local -X is blade-forward, +Y the wrist. Four fingers curl into -Z.
          grip.rotation.set(0, yaw + rig.az + PI / 2, -rig.elev, 'YXZ')
          grip.rotateX(-0.29 - 0.19 * rise + 0.48 * slash)
          const lift = 1 - smooth(17.66, 18.56, t) + smooth(22.34, 22.67, t)
          wrist
            .set(0.407 * rig.size, 0.17 * 3.61, (0.225 + lift * 0.75) * 3.61)
            .applyQuaternion(grip.quaternion)
          wrist.x += c * rig.x + s * rig.z
          wrist.y += rig.y + 15 * end
          wrist.z += -s * rig.x + c * rig.z
          h.pivot.position.lerp(wrist, gripWeight)
          h.pivot.quaternion.slerp(grip.quaternion, gripWeight)
        }
        h.pivot.updateMatrix()
        if (j === 1) {
          const hot =
            smooth(CONTACT - 0.09, CONTACT, t) * (1 - smooth(CONTACT + 0.036, CONTACT + 0.22, t))
          light.set(1.32 * smooth(19.27, 20.76, t) - 0.16, hot)
          steel.emissive.setRGB(0.049 + hot * 0.94, 0.012 + hot * 0.41, 0.017 + hot * 0.19)
          relic.visible = rig.size > 0.003
          relic.position.set(c * rig.x + s * rig.z, rig.y + 15 * end, -s * rig.x + c * rig.z)
          relic.scale.setScalar(rig.size)
          relic.rotation.set(PI / 2 - rig.elev, yaw + rig.az, 0, 'YXZ')
        }
        for (let k = 0; k < 5; k++) {
          const digit = h.joints[k]
          digit.rotation.set(
            -0.24 +
              0.16 * sin(t * 2.4 + k) +
              strike * 0.32 +
              jerk * (0.41 + 0.051 * k) -
              0.32 * rise +
              1.24 * take,
            0,
            (k - 2) * (0.254 + 0.18 * strike) + 0.06 * sin(t * 2 + k),
          )
          const thumb = k === 0
          const curlWeight =
            j === 1
              ? smooth(18.23 + 0.052 * (4 - k), 19.16 + 0.045 * (4 - k), t) *
                (1 - smooth(21.99, 22.48, t))
              : 0
          digit.scale.y = lerp(lengths[k], 1, curlWeight)
          digit.position.set(
            lerp((k - 2) * 0.236, thumb ? -0.427 : (k - 2.5) * 0.214, gripWeight),
            lerp(0.037 + 0.052 * abs(k - 2), thumb ? 0.184 : 0, gripWeight),
            thumb ? -0.117 * gripWeight : 0,
          )
          digit.rotation.x = lerp(digit.rotation.x, 0, gripWeight)
          digit.rotation.z = lerp(digit.rotation.z, 0, gripWeight)
          digit.updateMatrix()
          const close = smooth(0.46, 1, curlWeight)
          const cup =
            (j === 1 && thumb
              ? smooth(17.52, 18.12, t) * (1 - smooth(22.62, 23.12, t))
              : smooth(0, 0.46, curlWeight)) *
            (1 - close)
          curl.morphTargetInfluences[0] = thumb ? 0 : close
          curl.morphTargetInfluences[1] = thumb ? close : 0
          curl.morphTargetInfluences[2] = thumb ? 0 : cup
          curl.morphTargetInfluences[3] = thumb ? cup : 0
          fingers.setMorphAt(fingers.count, curl)
          fingers.setMatrixAt(fingers.count++, mx.multiplyMatrices(h.pivot.matrix, digit.matrix))
          if (j === 0 && k === 2) jewels.hook.set(0, -0.97, 0.58).applyMatrix4(mx)
          sockets[j * 5 + k].set(0, -0.971, 0.498).applyMatrix4(mx)
          if (k !== 2 && k % 2 === 0 && t < 18.4 && !pluck) {
            wrist.set(0, -0.89, 0.53).applyMatrix4(digit.matrix).applyMatrix4(h.pivot.matrix)
            const link = k === 0 ? tip : k === 2 ? anchor : boss.focus
            const local = k === 4
            thread(
              wrist.x,
              wrist.y,
              wrist.z,
              link.x + (local ? f.ox : 0),
              link.y,
              link.z + (local ? f.oz : 0),
              0.022 * up * (1 - smooth(16.96, 18.4, t)),
              j,
            )
          }
        }
      }
      for (const q of a.marks) {
        if (q.kind === 'hand' && t >= q.time) {
          const k = smooth(q.time, q.time + 0.59, t) * (1 - end)
          if (t < 17.97 && (q === first || Math.hypot(q.x - first.x, q.z - first.z) > 1.51))
            doll(
              q.x,
              0.61,
              q.z,
              yaw,
              0.14,
              k * 0.67 * (1 - smooth(16.92, 17.97, t)),
              -0.92,
              0.45,
              true,
              false,
            )
        }
      }
      // Pulling fingers and their targets use the same transform as the
      // hardware. The cord connects a nail socket to its own gold eyelet.
      if (t < 17.22)
        for (let i = max(0, a.fired - 1); i < a.marks.length; i++) {
          const m = a.marks[i],
            d = t - m.time
          if (m.kind === 'suture' && d < 0.71) {
            for (let j = 0; j < 5; j++) {
              const q = m.nodes[j]
              if (Math.hypot(q.x, q.z) > 16.7) continue
              const size = bobbinPose(m, j, t, dummy, a.view)
              if (size < 0.01) continue
              dummy.updateMatrix()
              wrist.set(0, tipY, 0).applyMatrix4(dummy.matrix)
              const nail = sockets[(m.index === 1 ? 0 : 5) + assignment(m, j, c, s)]
              thread(nail.x, nail.y, nail.z, wrist.x, wrist.y, wrist.z, 0.028 * size, 0)
            }
          }
          if (m.kind !== 'thrall' || d > 0.39) continue
          light.set(-0.18 + smooth(-0.64, -0.016, d) * 1.34, (1 - smooth(0.01, 0.23, abs(d))) * 0.86)
          for (let j = 0; j < 5; j++) {
            if (!swordPose(m, j, t, dummy)) continue
            item(sabres)

            wrist.set(0, -0.893, 0).applyMatrix4(dummy.matrix)
            const rank = assignment(m, j, c, s)
            const nail =
              sockets[rank < 2 || (rank === 2 && m.index % 2 === 0) ? rank * 2 : 5 + (rank - 2) * 2]
            thread(nail.x, nail.y, nail.z, wrist.x, wrist.y, wrist.z, 0.024 * dummy.scale.x, 0)
          }
        }
    }
    if (pins.count) pins.instanceColor.needsUpdate = true
    if (fingers.count) fingers.morphTexture.needsUpdate = true
    for (const m of props) {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = true
    }
  }
}
