import * as T from 'three'
import { smooth, lerp } from '../combat'
import { surface, rng, TAU, V } from '../mesh'
import { spine, frequency } from './funeral'
import { imprint } from './funeralInk'
import { segment, claw, visage, casket, lid, reachingArm, inlaid } from './funeralCarvings'
const { sin, cos, min, max, PI, atan, abs } = Math
const sides = [-1, 1]
const links = 19

export function funeralFX(scene, effects, pipe, grain, boss, cord) {
  const solid = new T.Group(),
    silk = new T.Group()
  solid.name = 'Funeral puppets'
  silk.name = 'Funeral ink'
  scene.add(solid)
  effects.add(silk)
  const previous = imprint(silk, pipe, grain),
    current = imprint(silk, pipe, grain)
  const mat = inlaid(pipe)
  const pool = []
  function batch(g, n, name) {
    const m = new T.InstancedMesh(g, mat, n)
    m.name = name
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.frustumCulled = false
    m.count = 0
    pool.push(m)
    solid.add(m)
    return m
  }
  // Flexible black core between the armour plates. The distance between
  // links changes as the body rolls and rises out of the deck.
  const sinew = new T.SphereGeometry(1, 10, 7)
  const tint = new T.Color(0x511126)
  const dye = new T.BufferAttribute(new Float32Array(sinew.attributes.position.count * 3), 3)
  for (let i = 0; i < dye.count; i++) dye.setXYZ(i, tint.r, tint.g, tint.b)
  sinew.setAttribute('color', dye)
  const joints = batch(sinew, links * 3, 'Flexible spine')
  const lastJoint = new V(),
    axisLink = new V()
  const head = batch(visage(), 3, 'Widow masks')
  const plates = batch(segment(), links * 3, 'Gilded vertebrae')
  const legs = batch(claw(), links * 6, 'Sickle feet')
  const cases = batch(casket(), 16, 'Velvet caskets')
  const arms = batch(reachingArm(), 32, 'The unclaimed')
  const doors = sides.map((s) => batch(lid(s), 16, 'Latch ' + s))
  const random = rng(805471)
  const scrap = surface(5, 3, (u, v) => [
    (v - 0.5) * (0.66 + 0.28 * sin(u * PI)),
    u - 0.5,
    0.19 * cos(PI * v) + u * u * 0.36,
  ])
  const leaves = batch(scrap, pipe.touch ? 34 : 72, 'Prayer slips')
  const seeds = Array.from({ length: leaves.instanceMatrix.count }, () => [
    random(),
    random(),
    random(),
    random(),
    random(),
  ])
  const local = new T.Object3D(),
    pose = new T.Object3D(),
    world = new T.Matrix4()
  const hand = new V(),
    tip = new V(),
    end = new V()
  const axis = new V(0, 1, 0)
  // Slips have a fixed pigment. No random colours or trajectories on replay.
  const ink = new T.Color()
  for (let i = 0; i < scrap.attributes.position.count; i++) {
    const u = scrap.attributes.uv.getX(i),
      v = scrap.attributes.uv.getY(i)
    ink.set(u < 0.21 ? 0xebbc82 : v === 0 || v === 1 ? 0x580b21 : 0xd0223b)
    if (!i)
      scrap.setAttribute(
        'color',
        new T.BufferAttribute(new Float32Array(scrap.attributes.position.count * 3), 3),
      )
    scrap.attributes.color.setXYZ(i, ink.r, ink.g, ink.b)
  }
  function put(m, matrix) {
    m.setMatrixAt(m.count++, matrix)
  }
  function child(m, x, y, z, pitch, yaw, roll, sx = 1, sy = 1, sz = 1) {
    local.position.set(x, y, z)
    local.rotation.set(pitch, yaw, roll, 'YXZ')
    local.scale.set(sx, sy, sz)
    local.updateMatrix()
    put(m, world.multiplyMatrices(pose.matrix, local.matrix))
  }
  function string(from, to, r) {
    cord(from.x, from.y, from.z, to.x, to.y, to.z, r, 0)
  }
  function debris(p, t, quiet) {
    const age = t - p.time
    if (age < 0 || age > 0.83) return
    for (let i = 0; i < seeds.length && leaves.count < seeds.length; i++) {
      if (quiet && i % 3) continue
      const [x, y, z, w, k] = seeds[i]
      const life = 0.36 + 0.43 * w
      const u = age - k * 0.039
      if (u < 0 || u > life) continue
      const h = u / life,
        side = i % 2 ? 1 : -1
      const size = 0.46 * sin(PI * h) * (0.57 + 0.75 * y)
      const along = (x - 0.5) * (p.wall ? 8 : 12.2)
      const rise = 4 * h * (1 - h) * (quiet ? 0.81 : 1.12 + y * 1.91)
      const yaw = p.yaw + (p.double && i % 4 > 1 ? PI / 2 : 0)
      const lateral = (p.wall ? 0 : spine(p, along)) + side * (p.r * 0.66 + h * (1.05 + z * 2.84))
      const v = along + h * (k - 0.5) * 4.12
      pose.position.set(
        p.x + cos(yaw) * lateral + sin(yaw) * v,
        0.044 + rise,
        p.z - sin(yaw) * lateral + cos(yaw) * v,
      )
      pose.scale.set(0.33 * size, size, 0.43 * size)
      pose.rotation.set(x * TAU + h * 5.4, side * h * 8.07, z * TAU + h * 2.54)
      pose.updateMatrix()
      put(leaves, pose.matrix)
    }
  }
  function beast(p, t, second, quiet) {
    const d = t - p.time,
      age = t - p.start
    const turn = p.yaw + (second ? (p.bend > 0 ? -PI / 2 : PI / 2) : 0),
      s = sin(turn),
      c = cos(turn)
    const surge = smooth(-0.214, 0.037, d),
      recoil = smooth(0.023, 0.341, d)
    const scale = p.double ? 0.88 : 1
    const draw = smooth(0, 0.19, age)
    const pitch = sin(min(1, age / 0.22) * PI)
    const phase = smooth(-0.38, -0.249, d) - smooth(-0.184, 0.012, d)
    // First rear, arrest for 65ms, then send the mask down the spine.
    // The lag travels all the way back to the last pair of feet.
    const nose = lerp(-1.53, 0.39, draw) + 5.46 * surge + 1.67 * recoil
    let lastSize = 0
    for (let j = 0; j <= links; j++) {
      const k = j / links
      const v = nose - k * 11.91
      const emerge = smooth(-0.03, 0.214, age - 0.247 * k)
      const sink = smooth(0.069 + 0.135 * k, 0.272 + 0.155 * k, d)
      const size = scale * emerge * (1 - sink) * (0.99 - 0.46 * k ** 4)
      if (size < 0.003) continue
      const fall = smooth(-0.166 - 0.041 * k, 0.006 + 0.023 * k, d)
      const lift = sin(PI * smooth(0.014, 0.24, d))
      const wave = 2.93 + 0.69 * phase + 0.49 * pitch + 0.51 * cos(k * 6.5 + t * 3.44)
      const base = 0.49 + wave * (1 - fall) + 0.27 * lift
      const y =
        base +
        (0.46 * (1 - fall) + 0.045) * sin(k * 10.2 + 5.2 * t) -
        (1 - emerge) * 2.98 -
        sink * 1.02 +
        (second ? 0.39 : 0)
      // Separate the heads in the held pose, then converge onto the two
      // locked paths. The delay leaves a clear view of the sword between them.
      const flank = p.double ? Math.sign(turn - p.view) * (1 - surge) * (1 - smooth(0.17, 0.61, k)) : 0
      const curl = spine(p, v) + 2.48 * flank
      const tilt = atan(p.bend * frequency * cos(v * frequency))
      pose.position.set(p.x + c * curl + s * v, y, p.z - s * curl + c * v)
      const roll = sin(t * 6.1 + k * 13) * (0.045 + 0.21 * (1 - fall)) * (quiet ? 0.42 : 1)
      pose.rotation.set(
        j === 0 ? -0.32 + 0.21 * (1 - fall) - 0.18 * lift : 0.12 * cos(8 * k + 5 * t) * (1 - fall),
        turn + tilt,
        roll,
        'YXZ',
      )
      pose.scale.set(size, size, size)
      pose.updateMatrix()
      if (lastSize > 0) {
        const w = 0.22 * min(lastSize, size)
        const length = axisLink.subVectors(pose.position, lastJoint).length()
        local.position.lerpVectors(lastJoint, pose.position, 0.5)
        local.scale.set(w, length * 0.57, w)
        local.quaternion.setFromUnitVectors(axis, axisLink.normalize())
        local.updateMatrix()
        put(joints, local.matrix)
      }
      lastJoint.copy(pose.position)
      lastSize = size
      if (!j) {
        // Let the eyes track the spectator during the held beat.
        child(
          head,
          0,
          0.04,
          0,
          -0.2 * (1 - surge),
          -Math.atan2(sin(turn - p.view + tilt), cos(turn - p.view + tilt)) *
            (p.double ? 0.92 : 0.58) *
            (1 - surge),
          0,
          1.12,
          1.12,
          1.12,
        )
        end.set(0, 0.29, -0.17).applyMatrix4(pose.matrix)
        string(second ? hand : tip, end, 0.018 * size)
      } else {
        put(plates, pose.matrix)
        for (const side of sides) {
          const step = sin(j * 0.92 + side * 0.92 - 15.2 * t)
          child(
            legs,
            side * 0.35,
            0.01,
            -0.02,
            0,
            side * (0.09 + 0.27 * step * (1 - fall)),
            side * (0.28 + 0.39 * step) * (1 - fall),
            side * 1.16,
            1,
            1,
          )
        }
        if (j === 4 || j === 9 || j === 14) {
          end.set(0, 0.345, 0).applyMatrix4(pose.matrix)
          string(j === 9 ? hand : tip, end, 0.014 * size)
        }
      }
    }
  }
  function aisle(p, t, quiet) {
    const d = t - p.time,
      age = t - p.start
    const n = p.shut ? 1 : pipe.touch ? 6 : 8
    const fly = smooth(-0.198, 0.011, d)
    const stop = smooth(-0.38, -0.26, d) - smooth(-0.2, -0.021, d)
    const rebound = sin(PI * smooth(0.018, 0.246, d))
    for (let i = 0; i < n; i++) {
      const row = i >> 1,
        side = i % 2 ? 1 : -1
      const rise = smooth(0, 0.243, age - row * 0.032)
      const fall = smooth(0.07 + 0.016 * row, 0.307 + 0.016 * row, d)
      const k = rise * (1 - fall)
      if (k < 0.003) continue
      const width = p.shut ? p.r * 0.98 : 1.03
      const height = p.shut ? 1.42 : 1 + 0.039 * cos(i * 3.71)
      const x = p.shut ? 0 : side * (p.r + 0.967 + row * 1.909)
      const v =
        lerp(p.shut ? -5.01 : -7.92, -0.05, fly) +
        0.28 * rebound -
        (1 - fly) * (0.31 * row + 0.46 * stop) +
        fall * 1.45
      const y =
        height * (1.84 + 0.071 * sin(t * 6.81 + row) + 0.38 * stop + 0.19 * rebound) -
        (1 - rise) * 3.02 -
        fall * 2.93
      pose.position.set(p.x + p.c * x + p.s * v, y, p.z - p.s * x + p.c * v)
      pose.rotation.set(
        0.22 * (1 - rise) + 0.17 * stop - 0.23 * fly + 0.19 * rebound - 0.18 * (1 - fly),
        p.yaw + side * (1 - fly) * (0.62 * (1 - rise) - 0.079 * row),
        side * (0.34 * (1 - rise) + 0.053 * stop - 0.23 * fall),
        'YXZ',
      )
      pose.scale.set(width * k, height * k, k)
      pose.updateMatrix()
      put(cases, pose.matrix)
      // Bodies lag the case. Fingers reach first, then are snatched
      // back behind the doors just as the top hinge swings through.
      const reach = smooth(0.071, 0.294, age - 0.023 * row) * (1 - smooth(-0.201, -0.076, d))
      if (reach > 0.003) {
        for (const sign of sides) {
          const lift = 0.31 * sin(t * 7.4 + row * 2.07 + sign * 1.39 + side)
          child(
            arms,
            sign * 0.342,
            0.272,
            0.123,
            -0.19 + lift - (p.shut ? 0.32 : 0),
            sign * (0.068 + 0.23 * stop + 0.146 * fly),
            sign * (0.17 + 0.25 * lift),
            sign * 0.97 * reach,
            reach,
            (p.shut ? 1.86 : 1.18) * reach,
          )
        }
      }
      // Both leaves meet on the shared damage frame. Rotation about
      // the outer hinge keeps the brass edge attached to the shell.
      const open = (0.31 + 1.13 * rise + 0.129 * stop) * (1 - smooth(-0.142, 0, d)) + 0.124 * rebound
      for (let j = 0; j < 2; j++) {
        const theta = sides[j] * open
        end.set(-sides[j] * 0.76, 0, -0.27).applyAxisAngle(axis, theta)
        child(doors[j], end.x + sides[j] * 0.76, 0, end.z + 0.27, 0, theta, 0)
      }
      if (p.shut || row < 3) {
        end.set(0, 1.78, 0.036).applyMatrix4(pose.matrix)
        string(side < 0 ? tip : hand, end, k * (quiet ? 0.014 : 0.018))
        if (p.shut) string(hand, end, k * 0.019)
      }
    }
  }
  function update(f, reduced) {
    const a = f.cast
    solid.visible = silk.visible = !!a?.funeral
    if (!solid.visible) return
    const t = a.t,
      p = f.current,
      last = a.marks[a.fired - 1]
    for (const m of pool) m.count = 0
    hand.copy(boss.hand).sub(scene.position)
    tip.copy(boss.tip).sub(scene.position)
    // The first thread comes from the off-hand to the blade before
    // anything emerges. It falls slack and vanishes on release.
    const wind = smooth(0.01, 0.21, t) - smooth(0.48, 0.79, t)
    if (wind > 0) string(hand, tip, 0.024 * wind)
    previous(last, t, reduced)
    current(p, t, reduced)
    let flash = 0
    for (const mark of a.marks) {
      const d = t - mark.time
      if (d > 0.84) continue
      if (d < 0.45) {
        if (mark.wall) aisle(mark, t, reduced)
        else {
          beast(mark, t, false, reduced)
          if (mark.double) beast(mark, t, true, reduced)
        }
      }
      if (d >= 0) {
        debris(mark, t, reduced)
        if (d < 0.23 && !reduced)
          pipe.focusImpact(
            (mark.hitX ?? mark.x) - f.ox,
            0.49,
            (mark.hitZ ?? mark.z) - f.oz,
            d,
            mark.landed ? 0.55 : 0.21,
            false,
          )
      }
      flash = max(flash, 1 - smooth(0.022, 0.134, abs(d)))
    }
    mat.uniforms.flash.value = flash * (reduced ? 0.24 : 1)
    for (const m of pool) {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = true
    }
  }
  function dispose() {
    for (const g of [solid, silk]) {
      g.removeFromParent()
      for (const o of g.children) {
        o.geometry.dispose()
        if (o.isInstancedMesh) o.dispose()
        if (o.material !== mat) o.material.dispose()
      }
    }
    mat.dispose()
    boss.root.removeEventListener('removed', dispose)
  }
  boss.root.addEventListener('removed', dispose)
  return update
}
