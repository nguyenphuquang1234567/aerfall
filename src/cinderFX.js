import * as T from 'three'
import { V, surface, sin, cos, TAU } from './mesh'
import { clamp, smooth } from './combat'
import { stream } from './stream'

export const ember = [0x660919, 0xff4410, 0xffda60]
const sun = [0x9b190b, 0xff8612, 0xfff7bb],
  coal = [0x47152d, 0xe8360d, 0xffb92c]
const envelope = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
const ease = (t) => 1 - (1 - clamp(t)) ** 3
const arch = (t) => Math.max(0, sin(Math.PI * clamp(t)))

// Sample a fixed duration of motion at any display refresh rate. Store in absolute
// world coordinates since the arena origin follows a moving target.
function history(make, hand) {
  const trace = stream(make, ember, 6, 23, 70)
  const samples = Array.from({ length: 44 }, () => ({ p: new V(), time: 0 }))
  const offset = new V()
  let head = 0,
    n = 0,
    game,
    age = 0,
    span = 0
  function path(u, out) {
    const time = age - span * (1 - u)
    let i = head
    for (let k = 1; k < n; k++) {
      const j = (i + samples.length - 1) % samples.length
      if (samples[j].time <= time) {
        const a = samples[j],
          b = samples[i]
        out.lerpVectors(a.p, b.p, clamp((time - a.time) / Math.max(0.00001, b.time - a.time)))
        return out.sub(offset)
      }
      i = j
    }
    return out.copy(samples[i].p).sub(offset)
  }
  return (g, weight, width) => {
    if (game !== g || !g.cinder || !hand.glove.visible) {
      game = g
      n = 0
    }
    if (!g.cinder || !hand.glove.visible) return
    offset.set(g.field?.ox || 0, g.field?.oy || 0, g.field?.oz || 0)
    age = g.time
    if (!n || age > samples[head].time) {
      head = (head + 1) % samples.length
      samples[head].p.copy(hand.tip).add(offset)
      samples[head].time = age
      n = Math.min(samples.length, n + 1)
    }
    span = g.action?.id === 'q' ? 0.214 : 0.141
    if (n > 1 && weight > 0) trace(path, 0, 1, width, weight, 1)
  }
}
export function makeCinderFX({ make, put, hero, glow, gem }) {
  const mobile = matchMedia('(pointer: coarse)').matches
  const { hands, mesh } = hero.cinder
  const trails = hands.map((h) => history(make, h))
  const wisps = surface(24, 8, (u, v) => {
    const a = v * TAU + 4 * u,
      r = arch(u) ** 0.58 * (1.22 - u) * (0.87 + 0.16 * sin(a * 3 + u * 5))
    return [cos(a) * r + 0.76 * u * sin(u * 6), u, sin(a) * r * 0.73 + 0.68 * u * u]
  })
  const knife = surface(20, 4, (u, v) => {
    const s = arch(u) ** 0.72
    return [(2 * v - 1) * s + 0.62 * u * u, u, (0.14 - Math.abs(v - 0.5) * 0.4) * s]
  })
  const shard = surface(8, 6, (u, v, i, j) => {
    const a = v * TAU + 0.5 * u,
      w = [0.49, 0.85, 0.94, 1, 0.84, 0.76, 0.73, 0.44, 0.012][i] * (j % 2 ? 0.68 : 1)
    return [cos(a) * w + 0.69 * u * u, u + sin(3 * a) * 0.09 * w, sin(a) * w]
  }).toNonIndexed()
  shard.computeVertexNormals()
  const ridge = surface(96, 8, (u, v) => {
    const a = u * TAU,
      s = sin(a * 7) + 0.42 * cos(a * 17) + 0.31 * sin(a * 34)
    const d = 0.76 + v * 0.28 + 0.036 * s
    return [cos(a) * d, arch(v) * (0.31 + 0.16 * s) + 0.18 * v, sin(a) * d]
  })
  const fire = make(wisps, 70, ember, 32, 5),
    foil = make(knife, 73, sun, 42, 7)
  const rocks = make(shard, 72, coal, 24, 3),
    chips = make(gem, 72, coal, 40, 6)
  const front = make(ridge, 74, ember, 0, 3),
    echo = make(ridge, 74, sun, 0, 4)
  const crown = make(wisps, 70, sun, 24, 4)
  // Delayed showers arc out and fall back through the two guardian trails.
  const showers = make(knife, 73, sun, mobile ? 33 : 66, 9)
  function fireworks(age, center) {
    const count = mobile ? 11 : 22
    let visible = 0
    for (let group = 0; group < 3; group++) {
      const t = clamp((age - 0.084 - 0.102 * group) / 0.924)
      if (t <= 0 || t >= 1) continue
      const length = arch(t) ** 0.67
      for (let i = 0; i < count; i++) {
        const a = (i * TAU) / count + group * 1.12,
          k = 0.74 + 0.24 * sin(17 * i + group * 5)
        const d = (2.2 + 3.94 * t) * k
        const h = (4.61 + group * 0.86) * k
        const x = (group === 1 ? -2.35 : group === 2 ? 2.35 : 0) + cos(a) * d
        const z = 2.43 + sin(a) * d
        const y = h * 4 * t * (1 - t)
        put(
          showers,
          visible++,
          center.x + x,
          y + 0.2,
          center.z + z,
          cos(a),
          h * (1 - 2 * t),
          sin(a),
          0.029 * length,
          0.73 * length * k,
          0.022 * length,
          a + 6 * t,
        )
      }
    }
    showers.count = visible
    if (visible) showers.on(0.94, age, 1.83)
  }
  // A struck drum skin ripples out in staggered, scalloped pressure fronts.
  const drumShell = surface(80, 9, (u, v) => {
    const a = TAU * u
    const flute = Math.cos(a * 10 + v * 1.7)
    const radius = 0.57 + v * 0.45 + 0.062 * flute
    return [radius * cos(a), radius * sin(a), 1.52 * (1 - v) ** 2 + 0.16 * flute * arch(v)]
  })
  const beats = [make(drumShell, 74, ember, 0, 6), make(drumShell, 74, sun, 0, 6)]
  const strike = make(knife, 73, sun, 19, 10)
  const lion = () => {
    const o = make(mesh.geometry, 71, ember, 0, 8)
    o.material.side = T.FrontSide
    o.material.uniforms.swordMap.value = mesh.material.map
    return o
  }
  const spirits = [lion(), lion()]
  const wakes = spirits.map(() => stream(make, ember, 4, mobile ? 28 : 48, 70))
  const claws = Array.from({ length: 6 }, (_, i) => stream(make, i % 3 === 1 ? sun : ember, 5, 25, 70))
  const position = new V(),
    axis = new V(),
    up = new V(0, 1, 0),
    matrix = new T.Matrix4()
  const start = new V(),
    end = new V(),
    focus = new V(),
    v = new V()
  function shock(o, at, age, duration, radius, h) {
    const u = age / duration
    if (u < 0 || u >= 1) return
    const r = radius * (0.09 + 0.91 * ease(u))
    o.position.copy(at)
    o.position.y += 0.037
    o.rotation.y = 0.31 * u
    o.scale.set(r, h * arch(u) ** 0.6 + 0.001, r)
    o.on(1 - smooth(0.17, 1, u), u, 1.26)
  }
  function ignite(factor, t) {
    if (factor < 0.02) return
    const n = mobile ? 4 : 7
    for (let i = 0; i < n * 2; i++) {
      const k = i % 2,
        hand = hands[k],
        p = hand.glove.position,
        a = i * 2.4 + t * (k ? 3 : -3)
      const s = 0.1 + 0.059 * sin(i * 11 + t * 7)
      axis.set(0, 0, -1).applyQuaternion(hand.glove.quaternion)
      position
        .set(cos(a) * 0.137, sin(a) * 0.137, 0.045)
        .applyQuaternion(hand.glove.quaternion)
        .add(p)
      put(
        fire,
        i,
        position.x,
        position.y,
        position.z,
        axis.x + 0.32 * cos(a),
        axis.y + 0.77,
        axis.z + 0.26 * sin(a),
        0.084 * factor,
        (0.31 + s) * factor,
        0.082 * factor,
        a,
      )
    }
    fire.count = n * 2
    fire.on(Math.min(1, factor), 0.2, 0.85)
  }
  function star(center, k, age, strength) {
    if (age < 0 || age > 0.25) return
    start.copy(center)
    const n = mobile ? 10 : 19,
      u = clamp(age / 0.25)
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + k * 1.97,
        spread = strength * (0.25 + ease(u)) * (1 + 0.37 * sin(i * 4))
      axis.set(cos(a), sin(a), sin(14 * i + k) * 0.56)
      position.copy(start).addScaledVector(axis, spread * 0.38)
      put(
        strike,
        i,
        position.x,
        position.y,
        position.z,
        axis.x,
        axis.y,
        axis.z,
        0.054 * (1 - u) * strength,
        spread * (1 - u * 0.45),
        0.042,
        a,
      )
    }
    strike.count = n
    strike.on(1 - smooth(0.19, 1, u), u, 1.41)
  }
  function eruption(center, age, k, ult) {
    if (age < 0) return
    if (ult) fireworks(age, center)
    const life = ult ? 1.039 : 0.833,
      u = clamp(age / life)
    const n = mobile ? 12 : ult ? 24 : 18
    const surge = ult ? 2.41 : 0.986 + 0.18 * k
    const opening = ease(u * 3.55),
      sinking = smooth(0.423, 1, u)
    const second = ult ? 0.175 : 0.295
    shock(front, center, age, life * 0.87, ult ? 8.1 : 4.85, surge * 0.61)
    shock(echo, center, age - second, life * 0.617, ult ? 6.25 : 3.71, surge * 0.36)
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n + 0.035 * sin(i * 14),
        c = cos(a),
        s = sin(a),
        h = 0.7 + 0.28 * sin(i * 4)
      const r = (0.82 + 0.59 * h) * surge * opening
      const size = (1 - sinking) * opening * surge * (0.87 + 0.17 * sin(i * 9))
      const lift = size * (0.36 + h) * (0.81 + smooth(second - 0.08, second + 0.07, age) * 0.41)
      const away = ult
        ? 1
        : 0.43 + 0.57 * smooth(-0.78, 0.28, c * sin(hero.obj.rotation.y) + s * cos(hero.obj.rotation.y))
      put(
        rocks,
        i,
        center.x + c * r,
        center.y - 0.26 - size * 0.15,
        center.z + s * r,
        c * 0.68,
        0.53 + h,
        s * 0.68,
        size * 0.255,
        lift * away,
        size * 0.28,
        i,
      )
      put(
        crown,
        i,
        center.x + c * r,
        center.y + 0.053,
        center.z + s * r,
        c * 0.71 - 0.29 * s,
        0.49 + h,
        s * 0.71 + 0.29 * c,
        size * 0.23,
        lift * (ult ? 1.34 : 0.99) * away,
        size * 0.26,
        a + (i % 2 ? 5 * u : -4 * u),
      )
      put(
        foil,
        i,
        center.x + c * 0.37,
        center.y + 0.06,
        center.z + s * 0.37,
        c,
        0.024,
        s,
        0.036 * size,
        opening * surge * (1.5 + 1.56 * h),
        0.039 * size,
        a,
      )
    }
    rocks.count = crown.count = foil.count = n
    rocks.on(1 - sinking, u, (ult ? 1.09 : 0.83) * (1 - sinking))
    crown.palette(ult ? sun : ember)
    crown.on(0.83 * (1 - smooth(0.26, 0.86, u)), u, 0.67)
    foil.on(0.84 * (1 - smooth(0.25, 0.72, u)), u, 1.21)
    const count = mobile ? 17 : 40
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        r = (0.62 + 2.1 * u) * surge * (0.86 + 0.33 * sin(i * 3)),
        h = surge * (1.24 + 0.55 * cos(i * 7))
      const size = (0.025 + 0.067 * (0.5 + 0.5 * cos(i * 13))) * surge * (1 - sinking)
      put(
        chips,
        i,
        center.x + cos(a) * r,
        center.y + 0.062 + 4 * h * u * (1 - u),
        center.z + sin(a) * r,
        sin(i + u * 6),
        cos(i + u * 7),
        cos(i),
        size,
        size * 1.81,
        size,
        u * 11 + a,
      )
    }
    chips.count = count
    chips.on(1 - sinking, u, 1.82)
  }
  // Sweep both masks from the far side of the opponent. Their tangent also sets
  // the head orientation, the direction of the mane and the last point of the wake.
  function procession(t, marks, dir) {
    const c = cos(dir),
      s = sin(dir)
    let wispsUsed = 0,
      gilt = 0
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1,
        hit = marks[j],
        u = (t - hit + 0.86) / 0.86
      if (u < 0 || u > 1.44) continue
      const appear = smooth(0, 0.25, u),
        fade = smooth(0.98, 1.37, u)
      const path = (f, p) => {
        const a = f * 1.57
        const x = side * (5.3 * cos(a) + 1.57 * sin(a * 2))
        const z = 4.62 * (1 - f) + 0.74 * sin(f * Math.PI)
        const y = 1.22 + 2.26 * arch(f) ** 1.36 + 1.09 * (1 - f) + 0.53 * (1 - f) * j
        p.set(c * x + s * z, y, c * z - s * x)
      }
      const o = spirits[j]
      path(u, o.position)
      path(u + 0.005, axis)
      axis.sub(o.position).normalize()
      matrix.lookAt(axis, end.set(0, 0, 0), up)
      o.quaternion.setFromRotationMatrix(matrix)
      o.rotateY(side * 0.34 * arch(u))
      o.rotateZ(side * (0.29 - 0.58 * u))
      const scale = (0.21 + appear * 3.34) * (1 - 0.4 * fade)
      o.scale.setScalar(scale)
      o.on(appear * (1 - fade), Math.max(1 - appear, fade), 1.03)
      wakes[j](path, Math.max(0, u - 0.63), u, scale * 0.294, appear * (1 - fade), 1.04, fade)
      const n = mobile ? 7 : 12
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n + 0.26 * sin(t * 7 + i),
          len = scale * (0.59 + 0.31 * sin(i * 1.76 + t * 4))
        position
          .set(0.255 * cos(a), 0.252 * sin(a), -0.12)
          .multiplyScalar(scale)
          .applyQuaternion(o.quaternion)
          .add(o.position)
        v.set(0.281 * cos(a) - 0.14 * sin(a), 0.37 * sin(a) + 0.31, -1).applyQuaternion(o.quaternion)
        const w = scale * (1 - fade)
        put(
          crown,
          wispsUsed++,
          position.x,
          position.y,
          position.z,
          v.x,
          v.y,
          v.z,
          0.105 * w,
          len,
          0.119 * w,
          a + t,
        )
        put(
          foil,
          gilt++,
          position.x,
          position.y,
          position.z,
          v.x + 0.1,
          v.y + 0.11,
          v.z,
          0.017 * w,
          len * 1.6,
          0.01 * w,
          a - t,
        )
      }
      if (u > 0.95) shock(j ? echo : front, focus, t - hit, 0.335, 3.74, 1.27)
    }
    if (wispsUsed) {
      crown.count = wispsUsed
      crown.palette(sun)
      crown.on(1, 0.18, 1.28)
      foil.count = gilt
      foil.on(0.88, 0.18, 1.35)
    }
  }
  return (g) => {
    const a = g.action,
      id = a?.id,
      t = a?.t || 0
    const active = g.cinder && hands[0].glove.visible && a && id !== 'dash'
    const ult = id === 'r'
    const marks = active ? g.moves[id].hit : null
    let wind = 0,
      last = -1
    if (active) {
      for (let i = 0; i < marks.length; i++) {
        const age = t - marks[i]
        wind = Math.max(wind, envelope(age, -0.225, -0.071, 0.058, 0.214))
        if (age >= 0) last = i
      }
    }
    for (const trail of trails) trail(g, wind, ult ? 0.28 : id === 'q' ? 0.203 : 0.157)
    if (!g.cinder || !hands[0].glove.visible) return
    const charge =
      active && id === 'f'
        ? envelope(t, 0.08, 0.465, 0.8, 1.34)
        : ult
          ? envelope(t, 0.27, 0.48, 3.14, 3.54)
          : 0
    const heat = Math.max(g.embers * 0.193, wind, 0.95 * charge)
    ignite(heat, g.time)
    glow.position.lerpVectors(hands[0].glove.position, hands[1].glove.position, 0.5)
    glow.color.set(0xff8424)
    glow.intensity = heat * (ult && t < 1.05 ? 0.52 : 1.47)
    if (!active) return
    const dir = a.dir,
      c = cos(dir),
      s = sin(dir),
      ground = g.field?.elevation || 0
    // Cap the aim point at the actual skill reach on misses.
    const range = Math.min(g.distance, g.moves[id].reach)
    focus.set(g.x + s * range, 0, g.z + c * range)
    if (g.distance <= g.moves[id].reach) focus.set(0, 0, 0)
    if (last >= 0 && a.confirmed & (1 << last)) {
      position.copy(focus)
      position.y = id === 'f' || (ult && last === 2) ? 0.39 : 1.09 + last * 0.093
      star(
        position,
        last,
        t - marks[last],
        ult ? 2.35 : id === 'f' ? 1.16 + a.embers * 0.16 : id === 'e' && last < 4 ? 0.68 : 1,
      )
    }
    if (id === 'q') {
      for (let j = 0; j < 6; j++) {
        const second = j >= 3,
          f = t - marks[second ? 1 : 0],
          side = second ? 1 : -1,
          k = (j % 3) - 1
        const u = clamp((f + 0.186) / 0.203)
        if (f < -0.186 || f > 0.264) continue
        start.set(second ? g.x : a.x, ground + 0.62, second ? g.z : a.z)
        end.set(g.x + s * range, 1.31 + 0.265 * k, g.z + c * range)
        const path = (p, out) => {
          const spread = side * (0.52 + arch(p) * (0.64 + 0.16 * k)) * (1 - 0.53 * p)
          out.lerpVectors(start, end, p)
          out.x += c * spread
          out.z -= s * spread
          out.y += arch(p) * (0.42 + 0.197 * k) + side * 0.28 * sin(4.1 * p)
        }
        claws[j](
          path,
          clamp((f - 0.02) / 0.251),
          u,
          k === 0 ? 0.198 : 0.058,
          envelope(f, -0.183, -0.087, 0.044, 0.264),
          1.41,
        )
      }
    } else if (id === 'e') {
      for (let i = 0; i < marks.length; i++) {
        const h = t - marks[i]
        if (h < -0.171 || h > (i === 4 ? 0.37 : 0.256)) continue
        const side = i % 2 ? 1 : -1,
          u = clamp((h + 0.164) / (i === 4 ? 0.25 : 0.164))
        if (h >= 0 && a.confirmed & (1 << i)) {
          const p = clamp(h / (i === 4 ? 0.37 : 0.256))
          const r = (i === 4 ? 2.3 : 1.38) * (0.21 + 0.79 * ease(p))
          const shell = beats[i % 2]
          shell.position.copy(focus)
          shell.position.y = 1.08 + (i === 4 ? 1.58 * p : 0.066 * i)
          shell.rotation.set(i === 4 ? -1.33 : side * 0.34, dir + side * 0.63, side * p * 0.63, 'YXZ')
          shell.scale.set(r, r * 0.911, 0.42 + r * 0.13)
          shell.on(0.9 * (1 - smooth(0.17, 1, p)), p, 1.28)
        }
        const path = (p, out) => {
          const arc = side * (0.49 + 1.06 * arch(0.21 + p * 0.79)),
            ahead = p * (range + 0.42) - 0.39
          out.set(
            g.x + c * arc + s * ahead,
            ground + 1.16 + (i === 4 ? 2.2 * p * p - 0.63 : 0.59 * arch(p) + 0.14 * sin(i * 7)),
            g.z - s * arc + c * ahead,
          )
        }
        const k = clamp((h - 0.007) / (i === 4 ? 0.343 : 0.237))
        claws[i](path, k, u, i === 4 ? 0.337 : 0.205, 1 - k, 1.26, k)
        const o = spirits[i % 2]
        path(u, o.position)
        o.rotation.set(i === 4 ? -0.9 : -0.08, dir - side * 0.74, side * 0.31, 'YXZ')
        o.scale.setScalar(i === 4 ? 1.51 : 1.21)
        o.on(envelope(h, -0.171, -0.089, 0.034, i === 4 ? 0.211 : 0.152) * 0.95, Math.max(1 - u, k), 0.84)
      }
    } else if (id === 'f') {
      const age = t - marks[0]
      // Wind the heat inwards before the first floor contact.
      if (age < 0) {
        for (let i = 0; i < 3; i++) {
          const u = clamp((t - 0.107) / 0.666)
          const path = (p, out) => {
            const angle = (i * TAU) / 3 + p * 4.67 + t * 4.35
            const r = 0.73 + (1 - p) * 0.89
            out.set(
              g.x + r * cos(angle),
              ground + 0.093 + p * (1.91 + 0.57 * arch(u)),
              g.z + r * sin(angle),
            )
          }
          claws[i](
            path,
            smooth(0.67, 1, u),
            clamp(u * 1.5),
            0.08 + 0.028 * a.embers,
            envelope(u, 0, 0.27, 0.74, 1),
            0.86,
          )
        }
      } else {
        position.set(g.x + s * Math.min(range, 0.83), ground, g.z + c * Math.min(range, 0.83))
        eruption(position, age, a.embers, false)
      }
    } else if (ult) {
      const clap = t - 0.48
      position.lerpVectors(hands[0].tip, hands[1].tip, 0.5)
      star(position, 2, clap, 0.33)
      if (t < 2.81) procession(t, marks, dir)
      for (let i = 0; i < 6; i++) {
        const u = clamp((t - 2.44) / 0.7)
        if (u <= 0 || t > 3.42) break
        const path = (p, out) => {
          const angle = (TAU * i) / 6 + p * 4.44,
            radius = 0.43 + 3.46 * arch(p) ** 0.8
          out.set(
            focus.x + radius * cos(angle) - s * p * range,
            5.87 * p + 0.28,
            focus.z + radius * sin(angle) - c * p * range,
          )
        }
        claws[i](
          path,
          smooth(0.62, 1.02, u) * 0.12,
          clamp(1.43 * u),
          i % 2 ? 0.067 : 0.183,
          envelope(t, 2.44, 2.79, 3.1, 3.42),
          1.43,
        )
      }
      eruption(focus, t - marks[2], 3, true)
    }
  }
}
