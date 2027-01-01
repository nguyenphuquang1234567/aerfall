import { winterBreak } from './winterBreak'
import { swordfall } from './swordfall'
import { frostwork } from './frostwork'
import { breathJet } from './breath'
import { rimeChip } from './rime'
import { iceSilk } from './iceSilk'
import { tornadoFx } from './tornado'
import { solstice } from './solstice'
import * as T from 'three'
import { rng, TAU } from '../mesh'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { blade, iceMaterial, reflection } from './sculpture'
import { lance } from './quiver'
import { royalActs } from './royal'
import { bulletRain } from './rain'
import { glacierHands } from './maw'
import { tectonics } from './fault'
import { rim } from '../rift/duel'
import { sever, firstKnee, lastKnee, chestDrop } from './ending'
import { spray } from './spray'
const { cos, sin, PI, sqrt, max, min, abs, exp } = Math
const blue = 0x2589e4,
  deep = 0x273cb3,
  pearl = 0xd9fcff,
  mint = 0x63efef,
  gold = 0xffbc57,
  iris = 0x955fef
const palette = [pearl, blue, mint, deep, iris, blue]
export function spectacle(stage, effects, pipe, boss) {
  const root = new T.Group()
  effects.add(root)
  const u = {
    ...stage.u,
    player: { value: new T.Vector3() },
    play: { value: 0 },
  }
  const rand = rng(16028),
    noise = new Float32Array(8192)
  for (let i = 0; i < noise.length; i++) noise[i] = rand()
  const small = pipe.touch,
    mirrors = [],
    pools = [],
    temp = new T.Object3D(),
    color = new T.Color()
  function pool(geometry, capacity, kind = 'ice', label = kind) {
    const mesh = new T.InstancedMesh(geometry, iceMaterial(u, kind), capacity)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.name = 'Polar night · ' + label
    mesh.frustumCulled = false
    mesh.count = 0
    const painted = !!geometry.attributes.color
    if (!painted) mesh.setColorAt(0, color)
    pools.push(mesh)
    stage.root.add(mesh)
    if (!small && capacity < 200) {
      const proxy = new T.InstancedMesh(geometry, reflection(mesh.material, u), 1)
      proxy.instanceMatrix = mesh.instanceMatrix
      proxy.instanceColor = mesh.instanceColor
      proxy.frustumCulled = false
      mirrors.push([mesh, proxy])
      stage.root.add(proxy)
    }
    return function put(x, y, z, w, h, d, rx, ry, rz, tint) {
      if (mesh.count >= capacity || w < 0.0001 || h < 0.0001 || d < 0.0001) return
      temp.position.set(x, y, z)
      temp.rotation.set(rx, ry, rz, 'YXZ')
      temp.scale.set(w, h, d)
      temp.updateMatrix()
      if (!painted) mesh.setColorAt(mesh.count, color.set(tint))
      mesh.setMatrixAt(mesh.count++, temp.matrix)
    }
  }
  const crystal = pool(new T.OctahedronGeometry(1), small ? 330 : 990)
  const chip = pool(rimeChip(), small ? 330 : 990, 'ice', 'rime debris')
  let fragment = crystal
  function gem(x, y, z, w, h, d, rx, ry, rz, tint) {
    fragment(x, y, z, w, h, d, rx, ry, rz, tint)
  }
  const spear = pool(blade(), 20, 'spear')
  const snow = spray(root, pipe, u),
    spark = snow.put
  let budget = 1,
    brightness = 1
  function wake(x, y, z, power, hot = 0) {
    u.light.value.set(x, z, power, 0)
    spark(x, y, z, 2.74 * sqrt(power), 2, hot, power * 0.45 * brightness)
  }
  function shatter(x, y, z, t, scale, hot = 0, seed = 0, clipped = false) {
    if (t < 0 || t > 1.87) return
    const power = 1 - s(0, 1.61, t),
      first = exp(-10.4 * t)
    spark(x, y + 0.61, z, scale * (0.63 + 2.33 * s(0, 0.32, t)), 2, hot, first * 1.38 * brightness)
    spark(x, y + 0.72, z, scale * 2.73, 1, hot, first * 0.87 * brightness, 0.38)
    for (let j = 0; j < (scale > 2 ? 180 : 86) * budget; j++) {
      const i = seed + j * 8
      const a = noise[i] * TAU,
        r = noise[i + 1],
        offset = noise[i + 2]
      const age = t - 0.118 * offset
      if (age <= 0) continue
      const g = scale * (0.22 + noise[i + 3] * 0.46)
      const dist = g * (0.26 + (1 - exp(-3 * age)) * (1 + r * 2.85))
      const X = x + cos(a) * dist,
        Z = z + sin(a) * dist
      if (clipped && Math.hypot(X, Z) > rim - 0.56) continue
      const speed = (0.79 + noise[i + 4] * 1.72) * sqrt(scale) * 2.64
      const Y = y + speed * age - 7.95 * age * age
      if (j % 6 === 0) {
        const h = scale * (0.28 + 0.23 * r + age * 0.66)
        spark(X, max(0.18, y * 0.46) + age * (0.51 + r), Z, h, 0, hot * 0.53, power * 0.137, offset * 6)
      }
      if (Y < -0.1) continue
      const w = (0.017 + 0.11 * noise[i + 5] ** 3) * sqrt(scale) * power
      gem(
        X,
        Y,
        Z,
        w,
        w * (1.44 + r * 3.94),
        w * 0.73,
        age * 7.1 + a,
        a,
        age * 11.2 + offset * 5,
        hot && j % 3 ? gold : palette[j % 6],
      )
      if (j % 2)
        spark(X, Y, Z, w * 5.1, 1, hot, power * (0.17 + 0.89 * sin(age * 11 + r * 17) ** 6), a + age)
    }
  }
  function breath(x, z, r, t, amount, heat = 0) {
    if (amount <= 0) return
    for (let j = 0; j < 24 * budget; j++) {
      const a = noise[j * 3 + 93] * TAU + 0.2 * t
      const d = r * (0.56 + 0.56 * noise[j * 3 + 94])
      const v = (t * 0.44 + noise[j * 3 + 95]) % 1
      spark(
        x + d * cos(a),
        0.18 + v * v * 0.94,
        z + d * sin(a),
        0.49 + r * (0.24 + 0.3 * v),
        0,
        heat,
        amount * sin(v * PI) * 0.18,
        a,
      )
    }
  }
  const dart = {}
  function quiver(a, m, t) {
    const delta = t - m.time
    if (delta > 0.33) return
    for (let j = -2; j <= 2; j++) {
      const { x, y, z, size, length, pitch, yaw, roll } = lance(dart, a, m, t, j)
      spear(x, y, z, size, length, size, pitch, yaw, roll)
      spark(x, y, z, 0.62, 2, 0, size * 0.27)
      spark(x, y, z, 0.48, 1, 0.24, size * 0.72, roll + t)
      if (delta > -0.26 && delta < 0.13)
        for (let k = 0; k < 10; k++) {
          const r = (0.025 + 0.045 * noise[k + 45]) * size * (1 - s(-0.013, 0.081, delta))
          const d = (k + 1) * 0.008
          lance(dart, a, m, t - d, j)
          gem(dart.x, dart.y, dart.z, r, 4 * r, r, dart.pitch, dart.yaw, dart.roll, k % 2 ? mint : blue)
        }
    }
    wake(a.x, 2.94, a.z, 0.49 * dart.size)
  }
  const ctx = { root, stage, u, pipe, boss, spark, noise, wake, breath, shatter, gem }
  const divide = tectonics(ctx)
  const clap = glacierHands(ctx)
  const rain = bulletRain(ctx)
  const jet = breathJet(ctx)
  const kit = frostwork(ctx, jet.mist)
  const silk = iceSilk(ctx)
  const acts = royalActs(ctx, kit, jet)
  const storm = tornadoFx(ctx, kit, jet.mist)
  const winter = solstice(ctx, kit, silk)
  const split = winterBreak(ctx, kit)
  const fall = swordfall(ctx, kit, silk)
  const contacts = [
    [firstKnee, 0.158, 0.62, 0.72],
    [lastKnee, -0.133, 0.62, 0.91],
    [chestDrop, 0.016, 1.49, 1.32],
  ]
  function finalStrike(f, reduced) {
    const c = cos(f.yaw),
      sn = sin(f.yaw)
    const t = f.result - sever
    // The thin leading edge of a broken piece of the Queen's mirror
    // crosses the collar at the shear cue. Its splinters follow the cut.
    if (t > -0.076 && t < 0.29) {
      const x = 15 * t - 0.19
      const y = 1.891 + 0.113 * x
      const fall = 1 - s(0.026, 0.14, t)
      const glide = s(-0.076, -0.021, t) * fall
      gem(
        f.ox + c * x,
        y,
        f.oz - sn * x,
        0.021 * glide,
        0.89 * glide,
        0.097 * glide,
        -0.016,
        f.yaw,
        -1.46,
        pearl,
      )
      gem(
        f.ox + c * x,
        y - 0.008,
        f.oz - sn * x,
        0.033 * glide,
        0.69 * glide,
        0.051 * glide,
        -0.014,
        f.yaw,
        -1.46,
        blue,
      )
      if (t >= 0) {
        if (!reduced) spark(f.ox, 1.89, f.oz, 0.43, 1, 0.0, 0.93 * exp(-35 * t), 0.115)
        for (let j = 0; j < 45 * budget; j++) {
          const r = noise[2 * j],
            a = noise[2 * j + 1]
          const dx = t * (1.6 + r * 7.8)
          const z = (a - 0.5) * 2.6 * t
          const w = (0.003 + 0.01 * noise[452 + j]) * (1 - s(0.04, 0.29, t))
          gem(
            f.ox + c * dx + sn * z,
            1.89 + dx * 0.11 + t * (a - 0.49) * 2.41 - 4.9 * t * t,
            f.oz - sn * dx + c * z,
            w,
            w * 6,
            w * 0.69,
            8 * t,
            f.yaw,
            -1.47 + a * t * 9,
            j % 2 ? mint : pearl,
          )
        }
      }
    }
    for (const [when, x, z, power] of contacts) {
      const elapsed = f.result - when
      if (elapsed < 0 || elapsed > 0.49) continue
      const X = f.ox + c * x + sn * z,
        Z = f.oz - sn * x + c * z
      for (let j = 0; j < 47 * power * budget; j++) {
        const a = noise[1221 + j] * TAU,
          r = noise[1860 + j]
        const age = elapsed - 0.04 * noise[2628 + j]
        const y = age * (power * (0.53 + 1.54 * r) - 5.43 * age)
        if (age < 0 || y < 0) continue
        const run = power * (0.08 + (1.1 + 1.6 * noise[2488 + j]) * age)
        const w = (0.004 + 0.018 * r * r) * power * (1 - s(0.12, 0.43, age))
        gem(
          X + cos(a) * run,
          y,
          Z + sin(a) * run,
          w,
          w * (1.4 + r),
          w * 0.81,
          age * 22,
          a,
          a + age * 14,
          j % 2 ? pearl : mint,
        )
      }
    }
  }
  function update(f, reduced, cutaway) {
    const a = cutaway ? null : f.cast,
      t = a?.t || 0
    fragment = a?.id === 'ballet' || a?.id === 'palace' || a?.id === 'solstice' ? chip : crystal
    root.position.copy(stage.root.position)
    budget = (small ? 0.49 : 1) * (reduced ? 0.64 : 1)
    // Preserve the sharp seam at palm contact.
    brightness = (reduced ? 0.54 : 1) * (a?.hardOnly ? 0.34 : a?.id === 'maw' ? 0.4 : 1)
    for (const pool of pools) pool.count = 0
    u.player.value.set(
      f.x - f.ox,
      f.state === 'duel' && (reduced || !(f.cueing || f.curtainCall)) ? 1 : -80,
      f.z - f.oz,
    )
    u.play.value = t
    clap(a, budget)
    rain(a, f, budget)
    divide(a, budget)
    jet.reset()
    kit.reset()
    silk.reset()
    acts(f, a, reduced, budget)
    storm(a, f, budget, reduced)
    winter(a, f, budget, reduced)
    fall(a, budget)
    split(a, budget)
    kit.ridges(a)
    kit.flush()
    silk.flush()
    if (a && !a.hardOnly) {
      const weight =
        gate(t, 0, 0.49, a.beats.at(-1), a.length - 0.22) *
        (a.ultimate ? 0.79 - 0.69 * s(0.41, 0.85, t) : 1)
      const palm = a.id === 'calve' || a.id === 'bloom' ? boss.right : boss.left
      const X = palm.x + f.ox,
        Y = palm.y,
        Z = palm.z + f.oz
      if (a.id === 'maw' || a.id === 'wyrm') {
        const other = boss.right
        spark(f.ox + other.x, other.y, f.oz + other.z, 0.53, 2, 0.03, weight * 0.54)
        spark(f.ox + other.x, other.y, f.oz + other.z, 0.43, 1, 0.05, weight * 0.78, -t)
      }
      spark(X, Y, Z, 0.54, 2, 0.1, weight * 0.62)
      spark(X, Y, Z, 0.38, 1, 0.19, weight * 0.89, t * 0.52)
      for (let i = 0; i < 48 * budget; i++) {
        const b = (noise[i + 39] + t * 0.94) % 1,
          angle = TAU * noise[i] + t * 2.8
        const d = (1 - b) ** 1.72 * 1.13
        spark(
          X + d * cos(angle),
          Y + d * (noise[i + 148] - 0.49) * 2,
          Z + d * sin(angle),
          0.08,
          1,
          0.16,
          (a.ultimate ? 0.43 : 0.76) * weight * sin(PI * b),
          angle,
        )
      }
      if (!a.ultimate)
        for (const m of a.spots) {
          const d = t - m.time
          if (d > 1.93 || m.i < a.clearedBeats) continue
          if (a.id === 'needles') quiver(a, m, t)
          const x = a.id === 'needles' ? a.x + m.s * (m.range - 0.4) : m.x
          const z = a.id === 'needles' ? a.z + m.c * (m.range - 0.4) : m.z
          const power = a.forces[m.i]
          if (d < 0) {
            if (!reduced && d > -0.096) pipe.focusImpact(x - f.ox, 0.51, z - f.oz, d, power, false)
            continue
          }
          if (a.id !== 'bloom')
            shatter(x, 0.21, z, d, a.id === 'calve' ? 0.64 : 0.51 + power * 2.61, 0, m.i * 504, !!m.range)
          if (d < 0.62) {
            if (!reduced) pipe.focusImpact(x - f.ox, 0.51, z - f.oz, d, power * exp(-6 * d), false)
            u.light.value.set(x, z, power * 2.1 * exp(-5 * d), 0)
          }
        }
    }

    if (f.state === 'won') finalStrike(f, reduced)
    const clock = f.clock
    const drift = a?.id === 'palace' ? 0.57 : a?.id === 'solstice' ? 0.73 : 1
    for (let j = 0; j < 489 * budget; j++) {
      const i = 6 * j
      const x = noise[i] * 30 - 15 + 0.65 * sin(clock * 0.58 + j),
        y = (noise[i + 1] * 13 + 13 - ((clock * (0.28 + 0.29 * noise[i + 3])) % 13)) % 13,
        z = noise[i + 2] * 30 - 15
      const r = (0.018 + 0.047 * noise[i + 4]) * drift,
        a = sin(2.35 * clock + j)
      spark(x, y, z, r * (j % 6 ? 1 : 2.45), j % 6 ? 2 : 1, 0.09, 0.21 + 0.71 * a * a, j + clock * 0.32)
    }
    if (f.state === 'ready' || f.state === 'intro') {
      for (let j = 0; j < 37; j++) {
        const a = TAU * noise[j] + clock * 0.17,
          x = cos(a) * 1.61,
          z = sin(a) * 0.8 + f.oz - 0.38
        const y = (noise[93 + j] * 4 + clock * 0.18) % 4
        const r = 0.016 + noise[j + 20] * 0.029
        gem(x, y, z, r, r * 2.83, r, 0.36 * sin(a), a, 0.32, j % 8 ? mint : gold)
        spark(x, y, z, 0.18, 1, 0.27, cos(y * 4) ** 6, a)
      }
    }
    for (const pool of pools) {
      pool.visible = pool.count > 0
      pool.instanceMatrix.needsUpdate = true
      if (pool.instanceColor) pool.instanceColor.needsUpdate = true
    }
    for (const pair of mirrors) {
      pair[1].visible = pair[0].visible
      pair[1].count = pair[0].count
    }
    snow.end()
  }
  return {
    root,
    update,
    dispose() {
      storm.dispose()
      kit.dispose()
    },
  }
}
