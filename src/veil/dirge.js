import * as T from 'three'
import { smooth, lerp } from '../combat'
import { rng } from '../mesh'
import { firmament } from './firmament'
import { firestorm, conflagration } from './firestorm'
import { belfries } from './rooftops'

const { sin, cos, exp, abs, PI } = Math
const gate = (t, start, full, end, gone) => smooth(start, full, t) * (1 - smooth(end, gone, t))
const tau = PI * 2
export function darkFlame(effects, draw, boss, pipe, small) {
  const group = new T.Group()
  group.name = 'Dark Flame'
  effects.add(group)
  const u = {
    ...draw.uniforms,
    elapsed: { value: 0 },
    release: { value: 0 },
    closing: { value: 0 },
    flash: { value: 0 },
    scar: { value: new T.Vector4(0, 0, 0, 0) },
    axis: { value: new T.Vector2() },
  }
  const sky = firmament(group, u)
  const field = conflagration(group, u, small)
  const fx = firestorm(group, u, small)
  const { star, puff, ray } = fx
  const hands = [boss.bones.RightHand, boss.bones.LeftHand]
  const hand = new T.Vector3(),
    source = new T.Vector3(),
    tip = new T.Vector3()
  const rand = rng(13201)
  const n = Float32Array.from({ length: 4096 }, rand)
  const seed = (i) => n[i & 4095]
  let budget = 1,
    glare = 1
  function conjure(t) {
    const power = gate(t, 1.56, 2.6, 6.91, 7.44) + 0.45 * gate(t, 7.44, 7.92, 16.22, 16.53)
    if (!power) return
    for (let s = 0; s < 2; s++) {
      hands[s].getWorldPosition(hand)
      const charge = power * (0.79 + 0.13 * sin(12 * t + s))
      const x = hand.x,
        y = hand.y,
        z = hand.z
      star(x, y, z, 0.38, charge * 0.84 * glare, 0, 0.17, 0.54)
      for (let j = 0; j < 3; j++) {
        const w = 0.04 + 0.022 * sin(t * 11 + j)
        puff(
          x + 0.047 * cos(j * 2 + t * 4),
          y + 0.036 * j,
          z + 0.043 * sin(j * 2 + t * 4),
          w * 1.8,
          0.151,
          charge * 0.81,
          1,
          j * 0.3,
          t,
          0.21 * sin(8 * t + j),
        )
      }
      // Two strands peel off the palm and stitch the page in mid-air.
      const weight = power * gate(t, 1.89, 2.87, 4.68, 6.18)
      if (weight <= 0) continue
      sky.node(tip, s ? 0 : 4)
      for (let j = 0; j < 89 * budget; j++) {
        const f = seed(j + 43 + 167 * s),
          age = (f + t * (0.34 + 0.47 * seed(j + 573))) % 1
        const k = age * age
        const angle = t * 3.81 + f * 41
        const r = sin(age * PI) * (0.038 + 0.34 * seed(61 + j))
        const w = 0.009 + 0.063 * seed(j + 443) ** 3
        star(
          lerp(x, tip.x, k) + r * cos(angle),
          lerp(y, tip.y, age) - 0.48 * sin(age * tau) + 0.09 * cos(angle),
          lerp(z, tip.z, k) + r * sin(angle),
          w,
          weight * (1 - age) * 1.48,
          0,
          0.63,
          0.62,
        )
      }
    }
  }
  function erupt(x, y, z, dt, width, key, outer = false) {
    if (dt < 0 || dt > 2.34) return
    const lift = outer ? 1.46 : 1
    const first = exp(-11 * dt)
    if (!outer)
      fx.ground.add(x, 0.029, z, 1.43 * width, 0, 0, 0, 0, 1 - smooth(0.32, 1.64, dt), dt, key, 0)
    star(x, y + 0.31, z, 1.19 * width, glare * first * 1.73, 0, 0.34, 0.84)
    // Flames lean outwards in the blast. Separate rising smoke carries
    // a lavender rim and uncovers the next mark before the next volley.
    const lobes = (outer ? 17 : key >= 173 && key < 181 ? 6 : 12) * budget
    for (let j = 0; j < lobes; j++) {
      const i = key * 61 + j * 5,
        k = seed(i + 2),
        h = seed(i + 3)
      const age = dt - 0.108 * seed(i + 4)
      if (age <= 0) continue
      const a = j * 2.4 + key
      const rise = 1 - exp(-age * 10)
      const r = width * (0.24 + 0.66 * h) * rise
      const dx = cos(a) * r,
        dz = sin(a) * r
      const heat = gate(age, 0, 0.074, 0.18, 0.54 + 0.19 * k)
      const plume = width * lift * rise * (0.31 + 0.63 * k)
      puff(
        x + dx * 0.86,
        y + plume * 0.58,
        z + dz * 0.86,
        width * (0.32 + 0.27 * h),
        plume,
        heat * 0.91,
        1,
        i * 0.13,
        age,
        -0.46 * cos(a),
      )
      const sw = width * (0.19 + 0.46 * rise + 0.15 * k)
      const soot = gate(age, 0.07, 0.31, 0.48, outer ? 2.27 : 1.32)
      puff(
        x + dx * (1 + 0.31 * age),
        y + sw * 0.51 + age * (0.86 + 1.63 * k),
        z + dz,
        sw,
        sw * (1.14 + 0.37 * h),
        soot * (outer ? 0.82 : 0.47),
        0.25 * exp(-age * 3),
        i * 0.39,
        age,
        a + age * (k - 0.5),
      )
    }
    for (let j = 0; j < (outer ? 75 : 53) * budget; j++) {
      const i = key * 187 + j * 7,
        h = seed(i + 2)
      const age = dt - 0.12 * seed(i + 4)
      if (age <= 0) continue
      const a = j * 2.4 + key,
        r = (0.18 + age * (2.8 + seed(i) * 4.7)) * (outer ? 1.57 : 1)
      const dx = cos(a) * r,
        dz = sin(a) * r
      const up = age * (lift * (3.1 + h * 8.3) - 9.79 * age)
      if (up < -0.02) continue
      const force = 1 - smooth(0.38, outer ? 1.51 : 1.04, age)
      if (j % 3 === 0) {
        const sc = (0.075 + 0.34 * seed(i + 1) ** 2) * lift * force
        fx.blocks.add(
          x + dx,
          y + up,
          z + dz,
          sc,
          seed(i),
          h,
          seed(i + 3),
          age * 9 + j,
          force,
          age * 11 + j,
          exp(-age * 3),
          h * 0.24,
        )
      } else {
        const sc = 0.032 + 0.082 * seed(i + 1)
        star(
          x + dx,
          y + up,
          z + dz,
          sc,
          force * 1.25,
          j % 5 ? 0 : 1,
          0.39,
          0.51,
          sc * (1 + 1.6 * force),
          cos(a),
        )
      }
    }
  }
  function bolt(x, y, z, node, dt, w, key, outer = false) {
    const advance = smooth(-0.326, -0.006, dt)
    const power = gate(dt, -0.326, -0.19, 0.058, 0.291)
    if (power > 0) {
      sky.node(source, node)
      tip.set(x, y + 0.052, z)
      const thickness = (0.092 + 0.11 * smooth(-0.111, 0.034, dt)) * (w / 2.66)
      ray(source, tip, thickness, advance, power, key)
      star(source.x, source.y, source.z, 1.14, glare * power, 0, 0.48, 0.42)
      for (let j = 0; j < 29 * budget; j++) {
        const p = seed(key * 9 + j)
        const along = advance * ((p + u.elapsed.value * 1.8) % 1)
        const spread = sin(PI * along) * (0.12 + 0.39 * seed(j + 63))
        const r = 0.037 + 0.068 * p
        star(
          lerp(source.x, x, along) + spread * cos(j * 2.4),
          lerp(source.y, y, along),
          lerp(source.z, z, along) + spread * sin(j * 2.4),
          r,
          power * 0.74,
          0,
          0.3,
          0.32,
          r * 1.7,
        )
      }
      const q = advance
      star(
        lerp(source.x, x, q),
        lerp(source.y, y, q),
        lerp(source.z, z, q),
        1.37,
        power * glare,
        0,
        0.42,
        0.5,
      )
    }
    erupt(x, y, z, dt, w, key, outer)
  }
  function finale(a, f, t) {
    const shelter = a.marks[6][0]
    if (!shelter) return
    const p = shelter,
      x = p.x - f.ox,
      z = p.z - f.oz
    const age = t - a.beats[6],
      end = t - a.beats[7]
    u.axis.value.set(p.c, -p.s)
    u.scar.value.set(x, z, p.d, 1 - smooth(0.245, 0.57, age))
    // Light pours down around the untouched corridor, never through it.
    if (age > -0.39 && age < 1.72) {
      for (let j = 0; j < 8; j++) {
        const k = (j * PI) / 4 + a.yaw
        let X = 9.93 * cos(k) - f.ox,
          Z = 9.93 * sin(k) - f.oz
        const side = (X - x) * p.c - (Z - z) * p.s
        if (abs(side) < 2.4) {
          const shift = (side < 0 ? -1 : 1) * 2.73 - side
          X += shift * p.c
          Z -= shift * p.s
        }
        bolt(X, 0, Z, j, age, 2.89, j + 173)
      }
    }
    if (end > -0.38) {
      for (let j = -1; j <= 1; j++) {
        const along = j * p.d
        bolt(x + along * p.s, 0, z + along * p.c, j + 5, end, j === 0 ? 4.91 : 3.64, j + 244)
      }
    }
  }
  function update(f, camera, quiet) {
    const a = f.cast
    group.visible = a?.id === 'dirge'
    if (!group.visible) return
    const t = a.t
    budget = small ? 0.52 : 1
    glare = quiet ? 0.41 : 1
    u.elapsed.value = t
    u.closing.value = smooth(16.42, 17.9, t)
    u.flash.value = u.hit.value
    u.scar.value.w = 0
    sky.update(t, a.yaw, boss.root.position.y, quiet)
    fx.start()
    conjure(t)
    // The first two lashes follow her hands down across the roofline.
    if (t > 6.85 && t < 7.47) {
      const dt = t - 7.18
      for (let j = 0; j < 2; j++) {
        hands[j].getWorldPosition(source)
        const side = j ? 1 : -1
        const w = 6.02 * side,
          d = 16.38
        tip.set(w * cos(a.yaw) + d * sin(a.yaw), 0.23, d * cos(a.yaw) - w * sin(a.yaw))
        const light = gate(dt, -0.33, -0.16, -0.025, 0.23)
        ray(source, tip, 0.135, smooth(-0.33, 0, dt), light, 23 + j)
        star(source.x, source.y, source.z, 0.79, light * glare, 0, 0.42, 0.47)
      }
    }
    const energy = gate(t, 2.32, 4.03, 16.41, 17.61)
    if (energy) {
      for (let j = 0; j < 8; j++) {
        sky.node(source, j)
        const power = gate(t, 3.46 + 0.06 * j, 4.01 + 0.09 * j, 16.44, 17.49)
        star(source.x, source.y, source.z, 0.53 + 0.54 * u.hit.value, glare * power * 0.69, 0, 0.36, 0.38)
      }
      for (let j = 0; j < 146 * budget; j++) {
        const at = (seed(j + 311) + 0.42 * t) % 1
        const r = (1.1 + 3.78 * seed(j)) * at
        const phi = seed(j + 196) * tau + 0.3 * t
        sky.node(source, j % 8)
        const size = 0.018 + 0.043 * seed(j + 161)
        star(
          source.x + 0.53 * r * cos(phi),
          source.y - r,
          source.z + 0.49 * r * sin(phi),
          size,
          energy * sin(at * PI) * 0.95,
          0,
          0.63,
          0.48,
          size * 1.57,
        )
      }
    }
    for (let j = 0; j < belfries.length; j++) {
      const b = belfries[j],
        dt = t - b[3]
      if (dt < -0.38 || dt > 2.34) continue
      const X = b[0] * cos(a.yaw) + b[1] * sin(a.yaw) - f.ox
      const Z = b[1] * cos(a.yaw) - b[0] * sin(a.yaw) - f.oz
      bolt(X, b[2], Z, j % 2 ? 7 : 5, dt, 4.24, 102 + j, true)
    }
    for (let i = 0; i < 6; i++) {
      const dt = t - a.beats[i]
      if (dt < -0.43 || dt > 2.34) continue
      const group = a.marks[i]
      for (let j = 0; j < group.length; j++) {
        const p = group[j]
        const sector =
          Math.round((4 * (a.yaw + Math.atan2(p.z - a.z, p.x - a.x))) / PI) + (j % 2 ? 1 : -1)
        bolt(p.x - f.ox, 0, p.z - f.oz, sector, dt, p.w, i * 8 + j)
      }
    }
    field(f, t - a.beats[6])
    finale(a, f, t)
    const i = a.fired - 1
    if (!quiet && i >= 0 && t - a.beats[i] < 0.54) {
      const p = a.marks[i][0]
      pipe.focusImpact(p.x - f.ox, 0.65, p.z - f.oz, t - a.beats[i], a.forces[i] * 0.78, false)
    }
    fx.finish()
  }
  update.dispose = () => {
    effects.remove(group)
    group.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
    })
  }
  return update
}
