import {
  iceBeat,
  windBeat,
  meteorBeat,
  sealBeat,
  windTime,
  windBase,
  windStrength,
  windPoint,
  windSegments,
  releaseTime,
  sealRadius,
  pillarEnd,
} from './tempest'
import { iceSwords, frostWake } from './tempestBlades'
import { Group, Vector3 } from 'three'
import { smooth, clamp } from '../combat'
import { TAU, rng } from '../mesh'
import { batches } from './witchfireArt'
import { jewels, lightning, releaseLight } from './tempestJewels'
import { winter, cyclone } from './tempestWeather'
import { bombard } from './tempestStone'
import { brokenSeals } from './tempestCrown'
import { starPillar } from './tempestPillar'

const { sin, cos, exp, max, PI } = Math
const gate = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
const pulse = (t, c, w) => exp(-(((t - c) / w) ** 2))
const sealSites = [
  [2.79, 4.91, 0.06, 2.12, -0.84],
  [5.78, 4.68, -0.21, 0.93, -1],
  [1.76, 4.52, -2.15, 1.05, -0.27],
  [3.84, 4.99, 2.92, 0.62, -0.92],
]

export function tempestArt(effects, draw, boss, pipe, small, gas) {
  const root = new Group()
  root.name = 'Vesper Tempest'
  root.visible = false
  effects.add(root)
  const clockFire = { value: 0 }
  const shear = new Vector3()
  const windRoute = { value: new Float32Array(4 * (windSegments + 1)) }
  const pool = batches(root, {
    ...draw.uniforms,
    clockFire,
    gasField: { value: gas },
    shear: { value: shear },
    windRoute,
  })
  const sword = iceSwords(pool.layer)
  const { trail, split } = frostWake(pool.layer, small)
  const { ice, fog } = winter(pool.layer, small)
  const { funnel, wall, scour, stream, path } = cyclone(pool.layer, small)
  const { rock, core, flame, ash, crater } = bombard(pool.layer, small)
  const { seal, halo, glint, surge } = jewels(pool.layer, small)
  const bolt = lightning(pool.layer, small)
  const { ray, wave, flare, vapor } = releaseLight(pool.layer, small)
  const random = Float32Array.from({ length: 3200 }, rng(123371))
  const pillar = starPillar(pool.layer, small, random, glint)
  const crown = brokenSeals(pool.layer, small, random)
  const right = new Vector3(),
    left = new Vector3(),
    tmp = new Vector3(),
    start = new Vector3(),
    end = new Vector3()
  let S, C, t, quiet, cut
  function place(out, x, y, z) {
    return out.set(x * C + z * S, y, z * C - x * S)
  }
  function sparks(x, y, z, w, strength, hue, num, at, life, fly = 1) {
    for (let i = 0; i < num; i++) {
      const phase = (at / life + random[i]) % 1,
        r = fly > 0 ? phase : 1 - phase
      const a = 2.4 * i + phase * 1.24,
        dy = 2 * random[i + 642] - 1
      const scale = w * (0.33 + random[i + 1246])
      const dx = sin(a),
        dz = cos(a)
      const size = 0.017 * scale * (i % 4 ? 0.48 : 1)
      glint(
        x + dx * r * scale,
        y + dy * r * scale,
        z + dz * r * scale,
        size,
        strength * sin(PI * phase),
        hue,
        1.2 + random[i + 125] * 3,
        0.59,
        dx,
        dy,
        dz,
      )
    }
  }
  // Different, overlapping strokes. Each record gives the time, departure
  // and destination (in the witch's frame), draw time, tail and thickness.
  const skyStrokes = [
    [0.86, -0.12, 6.86, -1.9, 4.62, 1.15, -4.6, 0.14, 0.19, 0.022],
    [1.025, 2.54, 6.39, -3.44, 4.86, 0.45, -4.41, 0.116, 0.36, 0.049],
    [1.157, -1.63, 7.45, -3.93, -5.48, 0.12, -4.92, 0.098, 0.43, 0.047],
    [1.282, -1.11, 5.81, -3.08, 6.11, 4.57, -5.98, 0.17, 0.31, 0.019],
    [1.371, 2.29, 7.71, -3.82, 6.68, 0.73, -4.07, 0.082, 0.32, 0.037],
    [1.509, -5.12, 7.88, -3.77, -2.98, 1.23, -5.32, 0.11, 0.22, 0.028],
    [1.634, 2.61, 6.19, -1.7, 6.1, 2.33, -3.71, 0.093, 0.27, 0.031],
    [1.81, -2.43, 8.45, -4.19, -6.78, 0.32, -4.2, 0.075, 0.38, 0.056],
    [1.941, -0.91, 9.4, -5.9, 1.49, 0.38, -5.61, 0.082, 0.27, 0.049],
    [2.079, 3.82, 7.3, -3.1, 6.18, 0.46, -5.4, 0.069, 0.28, 0.036],
  ]
  function thunder(a, f) {
    const power = gate(t, 0.48, 0.93, 2.09, 2.46)
    if (power > 0) {
      // Follow the palm through the turn. On the right hand, pinky to
      // index crossed with wrist to knuckle points out of the palm.
      const bones = boss.bones
      bones.RightHand.getWorldPosition(start)
      bones.RightHandMiddle1.getWorldPosition(right)
      bones.RightHandIndex1.getWorldPosition(tmp)
      tmp.sub(bones.RightHandPinky1.getWorldPosition(end))
      tmp.cross(end.subVectors(right, start)).normalize()
      right.lerp(start, 0.22).addScaledVector(tmp, 0.036)
      const charge = pulse(t, 0.925, 0.083) + pulse(t, 1.286, 0.103) + pulse(t, 1.89, 0.15)
      const energy = power * (0.38 + 0.78 * charge) * (quiet ? 0.51 : 1)
      halo(right.x, right.y, right.z, 0.205 + 0.083 * charge, energy, 0.02, 1.07, 0)
      sparks(right.x, right.y, right.z, 0.36, power, 0.07, 53, t, 0.39, -1)
      for (let i = 0; i < 3; i++) {
        const onset = 0.53 + i * 0.467
        const u = t - onset
        if (u < 0 || u > 0.82) continue
        const k = clamp(u / 0.167)
        // Keep the last strand in her grip until the downstroke.
        const glow = gate(u, 0, 0.092, i === 2 ? 0.66 : 0.364, i === 2 ? 0.82 : 0.71)
        place(
          end,
          (i === 1 ? 2.36 : -2.05) + 0.73 * sin(t * 6 + i),
          boss.root.position.y + 6.91,
          -1.29 - i * 0.59,
        )
        bolt(
          right,
          end,
          (0.011 + 0.013 * charge) * power,
          38 + i,
          glow * energy,
          k,
          smooth(i === 2 ? 0.72 : 0.46, i === 2 ? 0.82 : 0.77, u),
        )
      }
      const key = Math.floor((quiet ? 5 : 21) * t)
      for (let i = 0; i < 5; i++) {
        const phase = key * 0.74 + i * 1.257
        place(end, 0.28 * sin(phase) - 0.09, 0.25 + 0.18 * cos(phase * 1.6), 0.33 * cos(phase))
        end.add(right)
        bolt(right, end, 0.0032 * power, key + i, 0.58 * power)
      }
    }
    for (let i = 0; i < skyStrokes.length; i++) {
      const [at, x1, y1, z1, x2, y2, z2, draw, fade, width] = skyStrokes[i]
      const age = t - at
      if (age < 0 || age > fade) continue
      const head = clamp(age / draw),
        tail = smooth(fade * 0.53, fade, age)
      const arc = (0.54 + 0.46 * pulse(age, draw, 0.052)) * (quiet ? 0.42 : 1) * (1 - tail)
      place(start, x1, y1, z1)
      place(end, x2, y2, z2)
      bolt(start, end, width * (0.57 + 0.51 * arc), 72 + i, arc, head, tail)
      halo(start.x, start.y, start.z, 2.24, arc * head, 0.01, 1.17, 0)
    }
    for (let i = 0; i < iceBeat; i++) {
      const d = t - a.beats[i]
      if (d < -0.94 || d > 0.38) continue
      const list = a.marks[i]
      for (let j = 0; j < list.length; j++) {
        const p = list[j],
          x = p.x - f.ox,
          z = p.z - f.oz
        const scale = 1 - smooth(0.061, 0.37, d)
        const side = j % 2 ? -1 : 1
        // The first leaders fan OUT from a common knot. On the return,
        // parallel fingers race IN from opposite banks of cloud.
        const winding = i === 0 ? j : list.length - 1 - j
        const seed = 143 + i * 37 + j * 7
        const age = d + 0.77 - 0.091 * winding
        if (age > 0 && age < 0.34) {
          const reach = smooth(0, 0.158, age)
          const tail = smooth(0.136, 0.339, age)
          place(start, i ? side * 9.48 : -1.27, 13.41 + 1.21 * j, -3.74)
          end.set(x + C * side * (i ? 2.1 : -1.73), 3.18 + 0.89 * j, z - S * side * (i ? 2.1 : -1.73))
          bolt(start, end, 0.043, seed, 0.64 * (1 - tail) * (quiet ? 0.53 : 1), reach, tail)
        }
        const lead = 0.19 - 0.021 * winding
        const surgeTime = d + lead
        if (surgeTime > 0 && d < 0.321) {
          const gain = quiet ? 0.43 : 1
          const flash = pulse(d, 0.012, 0.043),
            repeat = pulse(d, 0.117 + 0.017 * j, 0.03)
          const intensity = (0.205 + 0.91 * flash + 0.61 * repeat) * gain
          const span = clamp(surgeTime / lead)
          const r = 0.027 + 0.094 * flash + 0.039 * repeat
          place(start, i ? side * 8.9 : 1.28, 11.43, -2.88)
          if (i) {
            start.x += x * 0.24
            start.z += z * 0.24
          }
          end.set(x, 0.031, z)
          bolt(start, end, r, seed + 1, intensity, span, smooth(0.049, 0.204, d))
          // A fork reaches up and reconnects with a different cloud.
          if (d > 0.046) {
            place(start, (i ? -1 : 1) * side * (5.23 + 1.72 * j), 10.63, -4.1)
            bolt(
              end,
              start,
              0.044 + 0.043 * repeat,
              seed + 2,
              gain * (0.34 + 0.61 * repeat),
              smooth(0.046, 0.121, d),
              smooth(0.154, 0.321, d),
            )
          }
          halo(x, 0.11, z, 1.82, span * intensity, 0.02, 0.89, 0)
        }
        if (d < 0) {
          const sig = gate(d, -0.64, -0.24, -0.057, 0)
          if (sig > 0) {
            start.set(x, 0.039, z)
            const key = Math.floor((quiet ? 3 : 19) * t) + seed
            end.set(x + 0.44 * sin(key), 0.16 + 0.94 * sig, z + 0.31 * cos(key))
            bolt(start, end, 0.014 * sig, key, 0.61 * sig)
          }
        }
        if (d < 0) {
          // The charge runs around the outer edge of the red mark.
          const cutIn = smooth(-0.81, -0.21, d)
          for (let q = 0; q < 17; q++) {
            const phi = (TAU * q) / 17 + t * 1.17
            glint(
              x + p.w * sin(phi),
              0.036 + 0.55 * cutIn * random[29 + q],
              z + p.w * cos(phi),
              0.018,
              cutIn,
              0.21,
              3.23,
              0.39,
              0,
              1,
              0,
            )
          }
          continue
        }
        const eruption = 1 - exp(-d * 31)
        halo(x, 0.19, z, p.w * 1.73, scale, 0.03, 1.4, 0)
        fog(x, 0.093, z, p.w * eruption, scale * 0.62, 4 + j, 0.38, 0)
        for (let n = 0; n < (small ? 19 : 42); n++) {
          const theta = n * 2.4 + j
          const drift = eruption * p.w * (0.18 + 0.76 * random[n + 81])
          const h = d * (3.1 + 7.03 * random[n] - 16 * d)
          if (h < 0) continue
          const X = x + drift * cos(theta),
            Z = z + drift * sin(theta)
          if (n % 3 === 0)
            rock(X, h, Z, 0.038 + 0.143 * random[n + 85], scale, n + 8 * d, 1.21, 0.44 * scale)
          else
            glint(
              X,
              h,
              Z,
              0.016 + 0.016 * random[n],
              scale,
              0.11,
              4.6 + 7 * random[n + 9],
              0.41,
              cos(theta),
              1.09 - 2 * d,
              sin(theta),
            )
        }
        for (let k = 0; k < 4; k++) {
          const theta = (PI / 2) * k + j * 2.23 + i
          start.set(x, 0.053, z)
          end.set(x + p.w * cos(theta), 0.047, z + p.w * sin(theta))
          bolt(start, end, 0.027 * scale, 8 * i + j * 4 + k, 0.85 * scale)
        }
        sparks(x, 0.068, z, p.w * 0.79, scale, 0.07, small ? 23 : 63, d, 0.44)
      }
    }
  }
  function crystal(x, z, k, life, grow, heat) {
    const count = small ? 19 : 37
    for (let j = 0; j < count; j++) {
      const a = 2.4 * j + random[k] * 6.2,
        idx = 37 * k + j
      const out = j === 0 ? 0.13 : (j / count) ** 0.62
      const reach = (1.07 + random[132 + idx] * 1.42) * grow
      const r = out * reach
      const h = (3.48 - 2.94 * out) * (0.45 + 0.69 * random[1712 + idx]) * grow
      const X = sin(a) * r,
        Z = cos(a) * r
      const w = (0.069 + 0.153 * random[892 + idx] + (1 - out) * 0.125) * grow

      ice(x, -0.064, z, w, life, heat, k * 0.328 + j * 0.36, cut, X, h, Z, a)
    }
  }
  function blizzard(a, f) {
    const cast = gate(t, 3.25, 3.58, 4.65, 5.03)
    if (cast) {
      boss.bones.LeftHandMiddle1.getWorldPosition(left)
      left.y += 0.067
      const r = 0.383 * cast
      seal(left.x, left.y, left.z, r, cast, -1, 0.54, t * 0.57, a.yaw - 0.25, 0.81, 0.52, -1)
      halo(left.x, left.y, left.z, r, cast, -1, 0.76, 0)
      sparks(left.x, left.y, left.z, 0.54, cast, -0.74, 72, t, 0.51)
    }
    for (let i = 0; i < sealSites.length; i++) {
      const [x, y, z, r, hue] = sealSites[i],
        dt = t - 0.093 * i
      const bloom = gate(dt, 3.56, 4.09, 4.4, 4.72)
      if (bloom <= 0) continue
      place(tmp, x, y, z)
      seal(
        tmp.x,
        y,
        tmp.z,
        r * bloom,
        bloom,
        hue,
        0.63,
        -t * 0.36 + 0.39 * i,
        a.yaw,
        1.52 + 0.09 * sin(i * 4),
        0.29,
        -1,
      )
      sparks(tmp.x, y, tmp.z, r, bloom * 0.68, hue, small ? 26 : 52, t, 0.65)
      // Gather light into the iris. Only the ranks below emit swords,
      // each with a marked destination and an actual landing frame.
      const draw = gate(dt, 3.81, 4.21, 4.38, 4.62)
      halo(tmp.x, y, tmp.z, 0.69 * r, draw, hue, 0.87, 0)
      sparks(tmp.x, y, tmp.z, 0.72 * r, draw, hue, small ? 19 : 36, dt, 0.41, -1)
    }
    for (let beat = iceBeat; beat < windBeat; beat++) {
      const rank = beat - iceBeat
      const d = t - a.beats[beat]
      if (d < -0.49 || d > 0.96) continue
      for (let j = 0; j < a.marks[beat].length; j++) {
        const p = a.marks[beat][j]
        const x = p.x - f.ox,
          z = p.z - f.oz,
          i = 3 * rank + j
        // Hang above the frame, then accelerate hard through the last 5 m.
        // The largest blade in each cluster lands exactly on the damage frame.
        for (let blade = 0; blade < 3; blade++) {
          const id = i * 3 + blade
          const side = blade === 0 ? 0 : blade === 1 ? 1 : -1
          const age = d - (blade ? 0.047 * blade + 0.037 * random[121 + id] : 0)
          const duration = 0.349 + 0.086 * random[id + 230] - 0.024 * rank
          const u = clamp(1 + age / duration)
          const fade = smooth(0, 0.13, u) * (1 - smooth(0.038, 0.139, age))
          if (!fade) continue
          const sweep = (rank === 1 ? 0.22 : 0.36) + 0.17 * random[id + 75] + side * 0.092
          const tilt = 0.15 * random[id + 25] - 0.17
          const dx = C * sweep + S * tilt,
            dz = -S * sweep + C * tilt
          const spread = side * (0.69 + 0.47 * random[id + 211])
          const depth = side * (0.87 * random[id + 66] - 0.52)
          const tx = x + C * spread + S * depth,
            tz = z - S * spread + C * depth
          const speed = 9.17 + random[id + 166] * 3.44
          const height = speed * (1 - u * (0.13 + 0.87 * u)) - max(0, age) * 22
          const length =
            (blade ? 1.63 + 0.85 * random[id + 32] : 2.81 + 0.6 * rank + 0.52 * random[id + 294]) *
            smooth(0, 0.21, u)
          const h = length / Math.sqrt(1 + dx * dx + dz * dz)
          const X = tx + dx * (height + h),
            Y = height + h,
            Z = tz + dz * (height + h)
          sword(
            X,
            Y,
            Z,
            length,
            fade,
            0.14 * u,
            id * 0.61,
            0,
            -dx,
            -1,
            -dz,
            a.yaw + 0.33 * side + 0.16 * sin(i * 2.4),
          )
          const tail = 0.3 + u * (blade ? 3.33 : 5.28)
          trail(
            X - 0.67 * h * dx,
            Y - 0.67 * h,
            Z - 0.67 * h * dz,
            length * 0.168,
            fade * (0.13 + 0.87 * u) * (1 - smooth(0.002, 0.09, age)),
            id,
            tail,
            0,
            dx,
            1,
            dz,
          )
          if (age >= 0) halo(tx, 0.21, tz, blade ? 0.86 : 1.91, fade, -1, 0.74, 0)
        }
        if (d < 0) continue
        const fade = 1 - smooth(6.15, 6.55, t)
        const force = 0.89 + rank * 0.127
        const growth = (1 - exp(-28 * d)) * (1 + 0.13 * pulse(d, 0.096, 0.049))
        const fan = 1 - smooth(0.187, 0.68, d)
        split(x, 0.019, z, p.w * (1.27 + 0.22 * rank) * growth, fan, i, 0, 0)
        const debris = small ? 14 : 29
        for (let n = 0; n < debris; n++) {
          const id = 31 * i + n
          const theta = 2.4 * n + i + 0.24 * random[id + 11]
          const velocity = 3.17 + random[id + 72] * 10.32
          const dt = d - random[327 + id] * 0.047
          const y = dt * (velocity - 17.43 * dt)
          if (y <= 0 || dt < 0) continue
          const u = sin(theta),
            v = cos(theta)
          const r = dt * (3.1 + random[id + 428] * 6.47)
          const k = 0.053 + random[id + 736] * 0.37
          if (n % 4 === 1) rock(x + r * u, y, z + r * v, k * 0.41, fan, i + dt * 14, 1.63, 0.01)
          else
            ice(
              x + r * u,
              y,
              z + r * v,
              k * 0.17,
              fan,
              0.14,
              n,
              0,
              u * k,
              k * cos(dt * 17 + i),
              v * k,
              theta + 13 * d,
            )
        }
        crystal(x, z, i, fade, growth * force * fade, 0.61 * exp(-11 * d))
        fog(x, 0.072, z, (2.13 + 1.24 * d) * growth, 0.64 * exp(-2.32 * d) * fade, i + 0.1, 0.41, cut)
        if (d < 0.48) sparks(x, 0.13, z, 2.17, fan, -1, small ? 14 : 48, d, 0.57)
      }
    }
  }
  function twister(a, f) {
    const blast = t - a.beats[windBeat]
    const form = gate(t, 6.36, 7.6, 9.41, 9.87)
    const strength = windStrength(t)
    const foot = a.marks[windBeat][0]
    const h = 4.43 * form
    // The crown trails the foot through turns. All three layers share
    // this displacement, including the volume used to shade the core.
    windBase(tmp, f)
    if (!foot) {
      const travel = smooth(6.51, a.tells[windBeat], t)
      shear.copy(tmp).multiplyScalar(-0.28 * (1 - travel))
    } else {
      windPoint(shear, a.track, windTime(t - 0.32))
      shear
        .set(shear.x - foot.x, 0, shear.z - foot.z)
        .clampLength(0, 4.18)
        .multiplyScalar(0.97 / 4.43)
      if (!a.windCaught && blast < 0) {
        windRoute.value = a.track.route
        path(-f.ox, 0.027, -f.oz, foot.w, gate(t, 7.97, 8.1, 9.28, 9.45), windTime(t), 0, 0)
      }
    }
    const x = tmp.x,
      z = tmp.z
    if (strength > 0.001) {
      funnel(x, -0.12, z, h, strength, 0, 0, cut)
      wall(x, -0.12, z, h, strength, 0, 0, cut)
      scour(x, 0, z, h, strength, 0, 0, cut)
      // The spinning core stays on the damage centre. Dust left behind
      // has inertia and settles along the part of the track already swept.
      for (let i = 0; i < (small ? 7 : 15); i++) {
        const u = (random[84 + i] + t * (1.17 + random[i] * 0.52)) % 1
        const theta = 2.4 * i + 4.46 * t - 1.44 * u
        if (foot) windPoint(start, a.track, windTime(t - u * 0.28))
        const r = h * (0.2 + 0.29 * u + 0.19 * random[29 + i]) + max(0, blast) * 9
        const lift = u * (0.42 + 0.63 * random[319 + i])
        fog(
          (foot ? start.x - f.ox : x) + r * sin(theta),
          0.024 + lift,
          (foot ? start.z - f.oz : z) + r * cos(theta),
          (0.79 + 0.61 * random[i + 111]) * (0.76 + 0.66 * u),
          sin(PI * u) * strength * 0.58,
          -2 - i * 0.39,
          0.33 + 0.44 * u,
          cut,
        )
      }
    }
    if (form > 0)
      for (let i = 0; i < (small ? 21 : 41); i++) {
        const k = (i * 0.381966 + t * 0.219) % 1
        const w = 0.37 + random[i + 6] ** 2 * 1.8
        stream(
          x,
          0.01,
          z,
          h,
          sin(k * PI) * form * (cut ? 0.82 : 0.72),
          k * 0.82,
          w,
          cut,
          i * 5.71,
          0.02 + random[88 + i] * 0.124,
          3.15 + random[238 + i] * 1.73,
        )
      }
    const handWind = gate(t, 6.18, 6.58, 7.08, 7.69)
    if (handWind > 0) {
      // Take the gust from her sweep before it detaches into the funnel.
      boss.bones.RightHand_End.getWorldPosition(right)
      const at = boss.root.position
      for (let i = 0; i < 6; i++)
        stream(
          at.x,
          0.16 + at.y + i * 0.228,
          at.z,
          1.29,
          handWind * 0.89,
          0.046 + i * 0.012,
          1.24,
          1,
          i * 2.3,
          0.51 + 0.19 * sin(t * 4 + i),
          4.15,
        )
      for (let i = 0; i < 28; i++) {
        const phase = (i * 0.44 + t * 2) % 1
        const az = i * 2.4 - t * 5.38
        const u = cos(az),
          v = sin(az)
        const span = 0.098 + 0.14 * phase
        glint(
          right.x + u * span,
          right.y + 0.49 * phase,
          right.z + v * span,
          0.008,
          handWind * sin(PI * phase),
          -0.71,
          4.31,
          0.12,
          v,
          0.2,
          -u,
        )
      }
    }
    if (strength <= 0.001) return
    for (let i = 0; i < (small ? 89 : 208); i++) {
      const k = (random[i] + t * (0.57 + 0.38 * random[i + 31])) % 1
      // Stones first scrape inwards, then climb the leaning column.
      const lift = smooth(0.19, 1, k)
      const eject = max(0, blast) * (9 + 12 * random[i])
      const y = h * (lift * (i % 3 ? 0.28 : 1.31) + 0.19 * k * random[i]) + eject * 0.46
      const r =
        h * (0.145 + 0.165 * random[i + 186] + 0.51 * (1 - smooth(0, 0.49, k)) + 0.53 * lift ** 2) + eject
      const az = i * 7.52 + 4.46 * t + 1.96 * lift
      const lean = h * smooth(0.035, 0.59, y / max(0.001, 2.65 * h))
      const X = x + lean * shear.x + r * sin(az),
        Z = z + lean * shear.z + r * cos(az)
      const w = (0.016 + 0.113 * random[i + 247] ** 3) * form
      const show = sin(PI * k) * strength
      if (i % 7 === 0)
        ice(
          X,
          y,
          Z,
          w * 0.36,
          show,
          0.04,
          i * 0.84,
          cut,
          0.26 * cos(az),
          0.19,
          -0.26 * sin(az),
          t * 5 + i,
        )
      else rock(X, y, Z, w, show, t * 9.8 + i, 1.06 + 1.03 * random[i + 58], 0)
    }
  }
  const axis = new Vector3(),
    across = new Vector3(),
    radial = new Vector3()
  function comet(a, f) {
    const p = a.marks[meteorBeat][0],
      d = t - a.beats[meteorBeat]
    const x = p.x - f.ox,
      z = p.z - f.oz
    const wish = gate(t, 9.72, 10.04, 10.43, 10.92)
    if (wish) {
      boss.bones.LeftHandIndex4.getWorldPosition(left)
      left.y += 0.079
      const hot = pulse(t, 10.34, 0.11)
      const w = 0.069 + 0.156 * smooth(9.84, 10.62, t)
      seal(left.x, left.y, left.z, w, wish, 0.05, 0.77 + hot, t * 0.6, a.yaw - 0.57, -0.07, 0.73)
      halo(left.x, left.y, left.z, w * 1.81, wish, 0.04, 1.24 + 0.47 * hot, 0)
      for (let i = 0; i < 4; i++) {
        const theta = (i * PI) / 4
        glint(
          left.x,
          left.y,
          left.z,
          0.008 + 0.012 * hot,
          wish,
          0.28,
          (i === 0 ? 23 : 4) + hot * 8,
          0.3,
          C * cos(theta),
          sin(theta),
          -S * cos(theta),
        )
      }
      sparks(left.x, left.y, left.z, 0.4, wish, 0.23, 61, t, 0.61, -1)
    }
    if (t < 10.66) return
    if (d < 0.091) {
      // The portal and the impact site determine ONE world-space line.
      // Accelerate along it. Continue into the ground on that same line
      // while the last fragments of the projectile are still visible.
      const appear = smooth(10.68, 11.18, t) * (1 - smooth(0, 0.09, d))
      const phase = 1 + d / (a.beats[meteorBeat] - 10.68)
      const along = 0.26 * phase + 0.74 * phase ** 4
      const r = (1.82 + 0.53 * smooth(10.75, 11.62, t)) * appear
      place(axis, 11.98, 12.73, -6.15)
      axis.x -= x
      axis.z -= z
      const X = x + axis.x * (1 - along),
        Y = 2.12 + axis.y * (1 - along),
        Z = z + axis.z * (1 - along)
      axis.normalize()
      across.set(axis.y, -axis.x, 0).normalize()
      radial.crossVectors(axis, across)
      const tail = (7.6 + 8.1 * along) * appear
      // Concentric combustion and soot about the flight axis. Paired
      // filaments peel off opposite shoulders of the rock, never world Y.
      if (d < 0) {
        const pairs = small ? 2 : 4
        flame(X, Y, Z, 1.53 * r, appear, 3.18, 0.92, cut, axis.x * tail, axis.y * tail, axis.z * tail)
        for (let i = 0; i < pairs; i++) {
          const theta = (i * PI) / pairs + t * 0.62
          const k = 0.69 + random[i + 17] * 0.48
          const width = r * (0.59 + 0.24 * random[i])
          tmp.copy(across).multiplyScalar(cos(theta)).addScaledVector(radial, sin(theta))
          for (let side = -1; side <= 1; side += 2) {
            start.set(X, Y, Z).addScaledVector(tmp, side * r * 0.82)
            end
              .copy(axis)
              .multiplyScalar(tail * k)
              .addScaledVector(tmp, side * r * 0.31)
            flame(
              start.x,
              start.y,
              start.z,
              width,
              appear,
              i * 5.71 + side * 1.42,
              i === 1 ? 0.76 : -0.23,
              cut,
              end.x,
              end.y,
              end.z,
            )
            if (i % 2 === 0) {
              start.addScaledVector(axis, r * 1.69)
              ash(
                start.x,
                start.y,
                start.z,
                width * 1.26,
                appear * 0.76,
                i * 7.41 + side,
                0.17,
                cut,
                end.x,
                end.y,
                end.z,
              )
            }
          }
        }
      }
      core(X, Y, Z, r, appear, 0, 0, cut, axis.x, axis.y, axis.z)
      for (let i = 0; i < (small ? 62 : 172); i++) {
        const q = (random[i] + t * 0.98) % 1,
          theta = i * 2.4 + t * 0.73
        const w = (0.89 + random[i + 731] * 0.78) * r
        tmp
          .set(X, Y, Z)
          .addScaledVector(axis, tail * q)
          .addScaledVector(across, w * cos(theta))
          .addScaledVector(radial, w * sin(theta))
        const size = 0.009 + 0.037 * random[i + 368]
        const life = appear * sin(PI * q)
        if (i % 6 === 0) rock(tmp.x, tmp.y, tmp.z, size * 4.7, life, i + t * 6, 1.26, 0.72)
        else glint(tmp.x, tmp.y, tmp.z, size, life, i % 4 ? 1.6 : 0.14, 5.9, 0.47, axis.x, axis.y, axis.z)
      }
    }
    if (d < 0) return
    const hit = 1 - exp(-21 * d)
    const light = 1 - smooth(0.09, 0.69, d)
    const burn = 1 - smooth(0.59, 1.18, d)
    crater(x, 0.006, z, p.w * 1.16, 1 - smooth(2.18, 2.84, d), d, 0, 0)
    if (burn <= 0.001) return
    const power = burn * (cut ? 0.32 : 1)
    const rise = 1 - exp(-11 * d)
    const blast = 1 - exp(-17 * d)
    // Pressure races ahead of the heavier soil. A second, taller column
    // tears up through the centre while the outer lobes break into soot.
    if (d < 0.46) {
      surge(x, 0.13, z, 1.13 + d * 30, (1 - smooth(0.05, 0.44, d)) * 0.37, 0.24, 2.17, 1.17)
      halo(x, 0.49, z, 5.4 * hit, light * 0.66, 0.53, 0.95, 0)
    }
    const jets = small ? 7 : 12
    for (let i = jets - 1; i >= 0; i--) {
      const theta = i * 2.4
      const u = sin(theta),
        v = cos(theta)
      const height = (i ? 4.23 + random[i] * 6.89 : 10.34) * rise * (1 - smooth(0.32, 1.51, d))
      const r = i ? blast * (0.97 + random[i + 521] * 2.63) : 0.57
      const width = i ? 1.59 + random[871 + i] * 1.41 : 3.02
      const flare = i === 0 || i % 5 === 1
      flame(
        x + u * r * 0.18,
        0.16 + d * 0.81,
        z + v * r * 0.18,
        width * (0.52 + 0.48 * hit),
        power,
        3.92 * i + 1.84,
        flare ? 1 : -0.23,
        cut,
        u * r + height * 0.21,
        height + 0.06,
        v * r + height * 0.043,
      )
      if (i < 6)
        ash(
          x + u * r * 0.41,
          height * 0.37,
          z + v * r * 0.41,
          width * 0.93,
          power * smooth(0.081, 0.37, d),
          5.87 * i,
          light,
          cut,
          u * r * 0.78,
          height * 0.74,
          v * r * 0.78,
        )
    }
    const count = small ? 8 : 15
    for (let i = 0; i < count; i++) {
      const theta = i * 2.4 + 0.31
      const u = sin(theta),
        v = cos(theta)
      const reach = blast * (2.43 + random[712 + i] * 3.28) + 2.18 * d
      const h = (0.78 + 3.26 * random[175 + i]) * rise * (1 - smooth(0.32, 1.17, d))
      // The root stays buried in the crater while the head outruns it.
      // Roll a second, low billow beneath the longer arcs.
      const width = hit * (1.58 + 1.36 * random[i + 813]) * (1 + 0.27 * d)
      ash(
        x + 0.068 * reach * u,
        -0.23,
        z + 0.068 * reach * v,
        width,
        power * 0.89,
        i * 6.23,
        light * 0.57,
        cut,
        u * reach * 1.17,
        h + 0.23,
        v * reach * 1.17,
      )
      fog(
        x + u * reach * 0.96,
        0.09 + 0.39 * d,
        z + v * reach * 0.96,
        width * (0.97 + 0.42 * random[i + 27]),
        power * 0.74,
        -i - 1,
        0.62,
        cut,
      )
    }
    // The first fragments are already well clear of the fireball when its
    // smoke crests. Gravity returns the high arc after the camera cuts.
    for (let i = 0; i < (small ? 126 : 264); i++) {
      const theta = i * 2.4,
        q = random[i + 372]
      const v = 3.21 + random[i + 146] * 15.24
      const height = d * (v - 12.69 * d)
      if (height < 0) continue
      const r = hit * (0.35 + 1.81 * random[i + 636]) + d * (3.7 + 10.39 * random[i + 422])
      const X = x + sin(theta) * r,
        Z = z + cos(theta) * r
      if (i % 2) {
        const w = 0.043 + 0.43 * q * q
        rock(X, height, Z, w, power, 3.83 * i + 6.48 * d, 0.77 + 1.04 * q, 0.41 * light)
      } else
        glint(
          X,
          height,
          Z,
          0.012 + 0.026 * q,
          power,
          i % 4 ? 1.55 : 0.09,
          6.7,
          0.56,
          sin(theta) * 8,
          v - 25.38 * d,
          cos(theta) * 8,
        )
    }
    if (d < 0.86) sparks(x, 0.91, z, 4.22, power * 0.73, 1.4, small ? 43 : 109, d, 0.78)
  }
  function corona(a) {
    const at = boss.root.position
    const power = gate(t, 13.7, 14.29, 14.87, 15.29)
    const after = gate(t, 13.37, 13.76, 14.18, 14.89)
    if (after > 0) {
      for (let i = 0; i < (small ? 25 : 51); i++) {
        const age = t - 13.67
        const k = i * 2.4 + 0.32 * age
        const h = 1.69 + random[i + 319] * 2.41 - age * age * 2.93
        const r = 1.52 + random[i + 117] * 2.41
        place(tmp, r * sin(k), h, -1.63 + r * 0.47 * cos(k))
        if (h > 0)
          rock(tmp.x, h, tmp.z, 0.026 + random[i + 411] * 0.12, after, 2 * i + age * 2.37, 1.34, 0.13)
      }
    }
    const punch = pulse(t, 14.836, 0.089)
    const y = at.y + 1.04
    if (power > 0) {
      for (let i = 0; i < 8; i++) {
        const h = (TAU * i) / 8
        const size = gate(t, 13.69 + i * 0.061, 14.07 + i * 0.061, 14.74 + i * 0.007, 15.02 + i * 0.009)
        if (!size) continue
        const open = 1.03 + 0.07 * sin(t * 4 + i) - 0.146 * pulse(t, 14.713, 0.117) + 0.21 * punch
        const r = 0.342 + 0.012 * cos(t * 8 + i)
        const hue = 0.67 * sin(-h)
        place(tmp, open * sin(h), 0, -0.39 + 0.124 * cos(t * 3 + i))
        const X = at.x + tmp.x,
          Y = y + open * cos(h),
          Z = at.z + tmp.z
        seal(
          X,
          Y,
          Z,
          r * size,
          size * (1 - 0.76 * punch) * (1 - smooth(14.83, 14.96, t)),
          hue,
          0.67 + 0.51 * punch,
          0.34 * i + 0.31 * t * (i % 2 ? -1 : 1),
          a.yaw + 0.23 * sin(h),
          0.12 * cos(h),
          1,
          i + 1,
        )
        halo(X, Y, Z, r * 1.89, size, hue, 0.39 + 0.42 * punch, 0)
        sparks(X, Y, Z, r * 1.58, size, hue, small ? 16 : 41, t, 0.92)
      }
      seal(
        at.x - 0.43 * S,
        y,
        at.z - 0.43 * C,
        1.01 * power,
        power * 0.23,
        0,
        0.39,
        -0.15 * t,
        a.yaw,
        0,
        0.44,
        6,
      )
    }
    const dt = t - releaseTime
    if (dt < 0) return
    const burst = t - a.beats[sealBeat]
    const snap = pulse(dt, 0.13, 0.083)
    const dip = pulse(burst, -0.075, 0.047)
    const split = smooth(-0.008, 0.23, burst)
    const flash = pulse(burst, 0.039, 0.061)
    const release = smooth(0, 0.068, dt) * (1 - smooth(0.13, 0.58, burst))
    const front = sealRadius(t)
    const lift = smooth(0, 0.35, dt)
    const height = y - 0.08 - 0.31 * lift - 0.35 * smooth(0.37, 1.13, dt)
    const width = 0.061 + 0.11 * front
    const light = release * (0.85 + 0.23 * snap - 0.59 * dip + 0.61 * flash)
    const fade = smooth(0.018, 0.51, burst)
    // Eight overlapping strokes inherit the compass directions of the seals.
    // The outer edge races ahead. The wake catches and rolls over it on impact.
    for (let i = 0; i < 8; i++) {
      const angle = a.yaw + (i * PI) / 4
      const turn = 0.63 * dt
      const w = width * (0.83 + 0.32 * random[231 + i])
      const tear = 0.12 + 0.19 * lift + 0.98 * fade
      const bank = 0.42 + random[i + 547] * 0.31
      const rise = split * (0.59 + 1.31 * random[i + 84])
      const r = front + split * (0.71 + 0.72 * random[751 + i])
      wave(at.x, height, at.z, r, light, w, rise, tear, angle + turn, 0.87, i * 1.3, 0.11)
      wave(
        at.x,
        height + 0.34 * w,
        at.z,
        front - 1.24 * w,
        light * 0.81,
        w * 1.12,
        rise * 0.63,
        tear + 0.24,
        angle + 0.45 - 0.47 * turn,
        1.16,
        i * 2.11,
        -bank,
      )
      if (!small)
        wave(
          at.x,
          height - 0.19 * w,
          at.z,
          front - 2.21 * w,
          light * 0.61,
          w * 1.31,
          rise * 1.32,
          tear + 0.41,
          angle + 0.31 + 1.54 * turn,
          1.08,
          i * 4.63,
          bank,
        )
      const phi = angle + turn + 0.17
      const reach = front - w * (0.43 + 0.49 * random[48 + i])
      const ny = height + (0.17 + 0.24 * sin(i * 5.27 + t * 3.63)) * w + 0.67 * rise
      const span = 0.37 * front
      vapor(
        at.x + sin(phi) * reach,
        ny,
        at.z + cos(phi) * reach,
        w * (0.81 + 0.67 * random[i + 104]),
        light * 0.55,
        i * 8.17,
        0,
        0,
        cos(phi) * span,
        0.19 * w,
        -sin(phi) * span,
      )
      if (!small && lift > 0.01) {
        const trail = front * (0.59 + 0.094 * sin(i * 5.3)) - split * 1.24
        const az = angle - turn * 0.41
        vapor(
          at.x + sin(az) * trail,
          0.24 + 0.26 * w + rise * 0.67,
          at.z + cos(az) * trail,
          w * (0.9 + 0.91 * split),
          light * lift * (0.33 + 0.51 * split),
          i * 2.19 + 1.47,
          0,
          0,
          cos(az) * span,
          0.37 * w,
          -sin(az) * span,
        )
      }
    }
    if (dt < 0.68) {
      // A fan of white-lavender rays behind the silhouette, with the core
      // and the surrounding vapour both occulted by the real costume.
      const flash = gate(dt, 0, 0.109, 0.174, 0.68)
      const reach = 1 - exp(-11 * dt)
      const light = flash * (quiet ? 0.39 : 1)
      flare(at.x - 1.23 * S, y + 0.27, at.z - 1.23 * C, 2.64 * reach, light * 0.69, 0, 0, 0)
      halo(at.x - S * 0.68, y, at.z - C * 0.68, 2.97 * reach, 0.71 * light, 0.04, 2.43, 0)
      for (let i = 0; i < (small ? 46 : 98); i++) {
        const theta = i * 2.4
        const v = sin(theta),
          u = cos(theta)
        const spread = (0.11 + random[58 + i] ** 2 * 1.1) * reach
        const r = 0.78 + dt * (1.12 + random[200 + i] * 9.31)
        const depth = -0.54 - 1.73 * random[i + 100]
        place(tmp, r * v, r * u, depth)
        place(end, v * spread, u * spread, 0.56 * (0.17 - random[720 + i]))
        const thin = i % 5
        ray(
          at.x + tmp.x,
          y + tmp.y,
          at.z + tmp.z,
          thin ? 0.012 + random[100 + i] * 0.034 : 0.069 + random[i + 72] * 0.13,
          light * (thin ? 0.76 : 0.29),
          random[i + 413],
          0,
          0,
          end.x,
          end.y,
          end.z,
        )
      }
    }
    // The rim sheds little four-point stars. Each head advances along
    // its sector, leaving a longer, cooler fragment on the inside.
    const count = small ? 154 : 383
    for (let i = 0; i < count; i++) {
      const phase = (random[i + 113] + dt * (0.73 + 0.52 * random[42 + i])) % 1
      const angle = a.yaw + i * 2.4 + 0.42 * dt + 0.23 * phase
      const u = sin(angle),
        v = cos(angle)
      const scatter = random[i + 503] - 0.39
      const r = front * (0.98 - 0.41 * phase * phase + 0.13 * scatter) + split * (0.7 - 4.2 * phase)
      const h =
        height + width * ((random[i + 183] - 0.48) * 0.54 + 2.11 * phase * scatter) + split * phase * 3.74
      const size = (0.004 + 0.021 * random[745 + i] ** 3) * (0.46 + lift * 1.49)
      const sparkle = sin(phase * PI) * light * (0.61 + 1.05 * random[927 + i])
      const hue = i % 11 === 0 ? 1.51 : -0.24 + 0.48 * random[510 + i]
      const X = at.x + r * u,
        Z = at.z + r * v
      glint(X, h, Z, size, sparkle, hue, 1.53 + phase * 3.6, -0.71, 0.47 * v + u, scatter, -0.47 * u + v)
      if (i % 24 === 0) {
        halo(X, h, Z, size * 24, sparkle * 0.72, hue * 0.41, 0.81, 0)
      }
      if (i % 13 === 0) {
        const glimmer = sparkle * pulse(phase, 0.42, 0.16)
        glint(X, h, Z, size * 1.18, glimmer, hue, 7.31, -1, C, 0.06, -S)
        glint(X, h, Z, size, glimmer, hue, 4.97, -1, 0, 1, 0)
      }
    }
    // Cinders from the meteor lift through the cooler drifting starlight.
    for (let i = 0; i < (small ? 37 : 86); i++) {
      const q = (random[72 + i] + dt * 0.47) % 1
      const x = (random[91 + i] - 0.5) * 7.5 + 0.53 * dt
      const h = q * 3.97
      const z = 4.13 * random[i + 512] - 1.96
      place(tmp, x, h, z)
      const fire = i % 4 === 0
      glint(
        tmp.x,
        h,
        tmp.z,
        fire ? 0.02 : 0.012,
        release * sin(PI * q),
        fire ? 1.64 : -0.11,
        2.73,
        -0.41,
        C,
        1.54,
        -S,
      )
    }
    // The first scattering reaches the camera before the edge crosses
    // the floor. Slower splinters stay suspended over the receding wake.
    for (let i = 0; i < (small ? 58 : 129); i++) {
      const q = random[i + 312]
      const phase = (random[i + 135] + 0.71 * dt) % 1
      const theta = a.yaw + i * 2.4
      const u = sin(theta),
        v = cos(theta)
      const base = (0.26 + 0.76 * phase) * front
      const h = 0.21 + q * q * 1.87
      const r = base + split * (1.5 + 2 * q)
      const Y = height + (0.67 + 2.1 * lift) * (q - 0.29) * phase + 0.37 * sin(i) + split * q * 3
      const power = sin(phase * PI) * light * (0.41 + 0.7 * lift)
      const span = (0.17 + 0.97 * random[i + 135] ** 2) * (0.86 + 1.73 * split)
      ray(
        at.x + u * r,
        Y,
        at.z + v * r,
        (0.008 + 0.036 * q) * (0.38 + 1.36 * lift),
        power * 1.18,
        q,
        1,
        0,
        span * (0.42 * u + 0.84 * v),
        span * (h - 0.67),
        span * (0.42 * v - 0.84 * u),
      )
    }
    if (burst < 0) return
    crown(at, a.yaw, burst)
    const discharge = (1 - smooth(0.09, 0.55, burst)) * (quiet ? 0.57 : 1)
    // The last light tears out through the eight gaps. The heads move
    // faster than their fading plume. Scatter the launch sites in depth.
    for (let i = 0; i < (small ? 53 : 139); i++) {
      const sector = a.yaw + ((i % 8) * PI) / 4
      const az = sector + (random[i + 612] - 0.5) * 0.63
      const u = sin(az),
        v = cos(az)
      const age = burst - 0.082 * random[i + 245]
      if (age <= 0) continue
      const travel = 1 - exp(-10.1 * age)
      const h = 0.69 + random[271 + i] ** 2 * 4.7
      const reach = 3.4 + random[512 + i] * 10.61
      const r = 0.41 + reach * (0.32 + 0.71 * travel)
      const height = 0.14 + h * (0.27 + 0.63 * travel) - age * age * 4.2
      const length = travel * (0.45 + 3.71 * random[i + 58])
      const w = 0.037 + 0.23 * random[i + 231] ** 3
      const power = discharge * (0.94 + 1.64 * random[98 + i])
      ray(
        at.x + u * r,
        height,
        at.z + v * r,
        w,
        power,
        0.14 + 0.84 * random[i + 135],
        1,
        0,
        u * length,
        h * length * 0.22,
        v * length,
      )
      glint(
        at.x + u * (r + length),
        height + h * length * 0.22,
        at.z + v * (r + length),
        w * 0.11,
        power,
        -0.12,
        3.3,
        -0.8,
        u,
        h * 0.22,
        v,
      )
    }
    // Delayed flecks catch the sunset in the landing shot.
    for (let i = 0; i < (small ? 61 : 140); i++) {
      const theta = i * 2.4
      const drift = burst * (0.84 + random[72 + i] * 2.76)
      const r = 1.44 + 2.21 * random[i + 319] + drift
      const h = 0.13 + random[i + 182] * 2.93 + drift * 0.55 - 2.67 * burst * burst
      if (h < 0) continue
      const energy = gate(burst, 0.06, 0.26, 0.43, 0.78) * (0.34 + 0.49 * sin(i * 3.86 + t * 4.37) ** 2)
      glint(
        at.x + sin(theta) * r,
        h,
        at.z + cos(theta) * r,
        0.004 + 0.011 * random[i + 95],
        energy,
        i % 5 === 0 ? 1.63 : -0.08,
        2.41,
        -0.36,
        sin(theta),
        1.37 - 3.58 * burst,
        cos(theta),
      )
    }
  }
  function evaluateAt(f, reduced) {
    const a = f.cast
    root.visible = a?.id === 'vesperal'
    if (!root.visible) return
    t = clockFire.value = a.t
    quiet = reduced
    cut = +(f.cueing && !quiet)
    S = sin(a.yaw)
    C = cos(a.yaw)
    const cold = gate(t, 3.19, 3.67, 5.62, 6.27)
    boss.castLight.value
      .setHex(cold > 0.28 ? 0x51ddff : 0xb44dff)
      .multiplyScalar(
        (quiet ? 0.12 : 0.26) *
          (pulse(t, 1.58, 0.54) +
            pulse(t, 2.29, 0.36) +
            cold +
            0.69 * pulse(t, 10.18, 0.58) +
            1.43 * pulse(t, 12.79, 0.34) +
            0.82 * pulse(t, 14.49, 0.74) +
            1.73 * pulse(t, 14.85, 0.13) +
            1.14 * pulse(t, a.beats[sealBeat] + 0.046, 0.11) +
            0.46 * gate(t, 15.82, 16.06, pillarEnd - 0.32, pillarEnd + 0.09)),
      )
    pool.begin()
    if (t >= 0.48 && t < 3.45) thunder(a, f)
    if (cut && t > 5.9) {
      const after = gate(t, 5.91, 6.32, 16.69, 17.27)
      for (let i = 0; i < (small ? 42 : 102); i++) {
        const q = (random[i] + t * 0.33) % 1
        const x = 4.91 * sin(i * 2.4) + q * 1.62,
          z = -1.75 + 2.61 * cos(i * 4.2)
        place(tmp, x, 0.14 + 2.41 * q, z)
        glint(
          tmp.x,
          tmp.y,
          tmp.z,
          0.002 + 0.006 * random[i + 211],
          after * sin(PI * q) * 0.8,
          1.54,
          1.67,
          0.17,
          1,
          0.56,
          0.2,
        )
      }
    }
    if (t >= 3.24 && t < 6.59) blizzard(a, f)
    if (t >= 6.12 && t < 9.89) twister(a, f)
    if (t >= 9.72 && a.marks[meteorBeat].length && t < 15.24) comet(a, f)
    if (t >= 13.69 && t < 16.85) corona(a)
    pillar(a.yaw, t - a.beats[sealBeat], quiet)
    if (!quiet) {
      for (let i = 0; i < a.beats.length; i++) {
        const d = t - a.beats[i]
        if (d < -0.08 || d > 0.52) continue
        const center = a.marks[i][0]
        pipe.focusImpact(
          a.invert[i] ? 0 : center.x - f.ox,
          0.29,
          a.invert[i] ? 0 : center.z - f.oz,
          d,
          a.forces[i],
          i === meteorBeat,
        )
      }
    }
    pool.end()
  }
  // The first 3D noise lookup and Metal pipeline compilation can otherwise
  // stall the simulation as the funnel forms. Prime only this spell using
  // the renderer's two-pixel HDR viewport, without advancing the cast.
  try {
    root.visible = true
    for (const mesh of root.children) mesh.geometry.instanceCount = 1
    pipe.primeEffects(root)
  } finally {
    root.visible = false
    pool.begin()
    pool.end()
  }
  evaluateAt.dispose = () => {
    effects.remove(root)
    pool.dispose()
  }
  return evaluateAt
}
