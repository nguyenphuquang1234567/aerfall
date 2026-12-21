import { V, rng } from '../mesh.js'
import { clamp, smooth } from '../combat.js'
import { ink, sun, frost, white, ice } from './materials.js'

const { cos, sin, PI, floor, exp, min, max } = Math
const envelope = (x, a, b, c, d) => smooth(a, b, x) * (1 - smooth(c, d, x))

// A channel is built from anchored spans. Midpoint displacement at five
// scales gives a few long leaders and many short, connected tributaries.
export function returnStroke(current, rock, shine, pipe) {
  const small = pipe.touch
  const rand = rng(623408)
  const hash = Float32Array.from({ length: 4096 }, () => rand() - 0.5)
  const steps = small ? 32 : 64
  const depth = Array.from({ length: 3 }, () => Array.from({ length: steps + 1 }, () => new V()))
  const start = new V(),
    end = new V(),
    emit = new V(),
    to = new V()
  const along = new V(),
    side = new V(),
    cross = new V(),
    view = new V()
  const A = new V(),
    B = new V(),
    C = new V(),
    D = new V()
  const prev = new V(),
    limb = new V(),
    fork = new V()
  const dye = [0, 0, 0]
  let t, frame, s, c
  function local(o, x, y, z) {
    return o.set(c * x + s * z, y, c * z - s * x)
  }
  function stroke(p, q, key, width, life, reach, level, kind = 0, sprawl = 0.18) {
    if (life < 0.008 || reach <= 0) return
    const n = steps >> (level === 2 ? 3 : level)
    const pts = depth[level]
    const length = along.subVectors(q, p).length()
    if (length < 0.012) return
    along.multiplyScalar(1 / length)
    // Stable frame for the macro shape even when the small tips re-strike.
    side.set(along.y, -along.x, 0)
    if (side.lengthSq() < 0.01) side.set(0, 1, 0)
    side.normalize()
    cross.crossVectors(side, along)
    pts[0].copy(p)
    pts[n].copy(q)
    for (let jump = n; jump > 1; jump >>= 1) {
      const scale = ((length * sprawl * jump) / n) * (level || jump > n / 8 ? 1 : 0.68)
      const seed = key * 49 + jump * 167 + (jump <= n / 4 ? frame * 137 : 0)
      for (let k = 0; k < n; k += jump) {
        const mid = k + (jump >> 1)
        const idx = seed + mid
        pts[mid]
          .lerpVectors(pts[k], pts[k + jump], 0.5 + hash[(idx + 51) & 4095] * 0.26)
          .addScaledVector(side, scale * hash[idx & 4095] * 1.9)
          .addScaledVector(cross, scale * hash[(idx + 33) & 4095] * 1.54)
        pts[mid].y = max(0.046, pts[mid].y)
      }
    }
    // Share the vertex pair at each knuckle to avoid gaps at acute turns.
    const endIndex = Math.ceil(n * reach)
    const grain = key % 27
    const cap = level ? 0.025 : 0.16
    for (let i = 0; i <= endIndex; i++) {
      const u = i / n
      const at = pts[i]
      const power = (1 - u * (1 - cap)) * (1 + hash[(key * 31 + i) & 4095] * 0.57)
      const span = level === 0 ? 5 : 2
      along.subVectors(pts[min(n, i + span)], pts[max(0, i - span)])
      cross.subVectors(view, at)
      side.crossVectors(along, cross).normalize()
      if (i > 0 && side.dot(prev) < 0) side.negate()
      prev.copy(side)
      const w = width * (0.14 + 0.86 * power) * 4.34
      C.copy(at).addScaledVector(side, -w)
      D.copy(at).addScaledVector(side, w)
      if (i) {
        dye[0] = kind
        dye[1] = level
        dye[2] = grain
        const alpha = life * (1 - smooth(reach - 0.16, reach + 0.008, u))
        current.quad(A, B, C, D, dye, dye, alpha, alpha, (i - 1) / n, -1, u, 1)
      }
      A.copy(C)
      B.copy(D)
    }
    if (level === 2) return
    const branches = level === 0 ? (small ? 5 : 9) : small ? 1 : 3
    for (let i = 0; i < branches; i++) {
      const seed = (key * 73 + i * 15) & 4095
      const j = floor(n * (0.1 + (0.82 * (i + 0.5 + hash[seed] * 0.85)) / branches))
      const a = pts[j]
      const r = clamp((reach - j / n) * 3.7)
      if (!r) continue
      const child = level ? fork : limb
      const d = length * (level ? 0.23 : 0.31) * (0.94 + 0.57 * hash[(seed + 1) & 4095])
      const angle = (i % 2 ? -1 : 1) * (0.72 + hash[(seed + 2) & 4095] * 0.97)
      along.subVectors(q, p).normalize()
      side.set(along.y, -along.x, 0).normalize()
      child
        .copy(a)
        .addScaledVector(along, d * cos(angle))
        .addScaledVector(side, d * sin(angle))
      child.z += hash[(seed + 4) & 4095] * d * 0.84
      child.y = max(0.075, child.y)
      stroke(a, child, seed + 13, width * (level ? 0.45 : 0.27), life * 0.89, r, level + 1, kind, 0.245)
    }
  }

  // Broad planes of ionised air vent from the two faces. The arc points
  // carry the core, these narrower curls only scatter light into the air.
  function jet(x, y, z, X, Y, Z, breadth, alpha, grain, bend) {
    if (alpha < 0.015) return
    local(start, x, y, z)
    local(end, X, Y, Z)
    along.subVectors(end, start)
    side.crossVectors(along, cross.subVectors(view, start)).normalize()
    dye[0] = 0
    dye[1] = -1
    dye[2] = grain
    const n = small ? 5 : 9
    for (let j = 0; j <= n; j++) {
      const u = j / n
      const w = (0.12 + 0.88 * sin(PI * u * 0.68)) * breadth
      C.lerpVectors(start, end, u).addScaledVector(side, bend * sin(PI * u) - w)
      D.copy(C).addScaledVector(side, 2 * w)
      if (j) current.quad(A, B, C, D, dye, dye, alpha, alpha, (j - 1) / n, -1, u, 1)
      A.copy(C)
      B.copy(D)
    }
  }
  function splitSky(power) {
    const vent = envelope(t, -0.012, 0.004, 0.07, 0.375)
    const spall = envelope(t, -0.007, 0.004, 0.043, 0.279)
    const rise = 1 - exp(-max(0, t + 0.018) * 21)
    for (let i = -1; i <= 1; i += 2) {
      if (vent) {
        const h = power * (0.22 + rise * 0.93)
        jet(
          i * 0.45,
          0.09,
          0.31,
          i * 10.4 * h,
          (4.1 + i * 0.86) * h,
          -2.13,
          2.35 * h,
          vent,
          i + 3,
          -i * 0.814,
        )
        jet(
          i * 0.76,
          0.15,
          0.24,
          i * (3.95 - i * 1.21) * h,
          11.54 * h,
          -2.13,
          2.63 * h,
          0.91 * vent,
          5 + i,
          i * 0.55,
        )
        jet(i * 1.42, 0.16, 0.74, i * 12 * h, 1.23 * h, 0.52, 1.24 * h, vent, 7 + i, -i * 0.24)
        jet(i * 0.21, 0.14, 0.92, i * 7.8 * h, 0.16 + 1.01 * h, 4.87 * h, 0.62, spall, 9 + i, -i * 0.21)
      }
      if (spall) {
        for (let j = 0; j < (small ? 5 : 9); j++) {
          const k = j * 49 + 107 + i * 53
          const speed = rise * (7 + hash[k] * 8)
          const a = 0.133 + (j + hash[k + 1] * 0.81) * 0.158
          const x = i * speed * cos(a)
          const y = speed * sin(a)
          const z = (j % 3 ? -0.47 : 0.41) * speed + hash[k + 2] * 2
          jet(
            i * 0.81,
            0.12,
            0.25,
            x,
            y,
            z,
            (0.16 + hash[k + 3] * 0.21) * spall,
            spall * 0.85,
            j + 0.1,
            i * 0.12,
          )
        }
      }
    }
  }
  // Kicked stone and incandescent splinters follow the same expanding
  // pressure front. A low skip after landing sells the weight of the stone.
  const slate = [0.089, 0.128, 0.184]
  const count = small ? 27 : 52
  function shatter(power) {
    if (t < -0.018 || t > 1.12) return
    for (let j = 0; j < count * 2; j++) {
      const chip = j < count,
        k = j * 9 + 738
      const dir = j % 2 ? -1 : 1
      const az = hash[k] * 2.67 + 0.27
      const dx = dir * cos(az),
        dz = sin(az)
      const origin = 0.71 + (0.5 + hash[k + 1]) * 2.53
      const age = t + 0.034 - 0.009 * origin - hash[k + 2] * 0.047
      if (age <= 0) continue
      const rise = power * (chip ? 10.7 + hash[k + 3] * 11.8 : 7.3 + hash[k + 3] * 9.5)
      const flight = rise / 20
      const speed = power * (chip ? 14.6 + hash[k + 4] * 15.3 : 36 + hash[k + 4] * 32)
      const travel = (speed * (1 - exp(-age * 2.44))) / 2.44
      const radius = origin + travel
      const x = dx * radius - 0.23,
        z = dz * radius + 0.56
      const alpha =
        smooth(0, 0.029, age) *
        (1 - smooth(6.6, 9.36, z)) *
        (chip ? 1 - smooth(flight, flight * 1.29, age) : 1 - smooth(0.092, 0.316, age))
      if (alpha < 0.02) continue
      const bounce = age - flight
      const y =
        0.065 + max(0, bounce <= 0 ? age * (rise - 20 * age) : bounce * (rise * 0.32 - 20 * bounce))
      const w = hash[k + 5] + 0.5
      if (chip) {
        const r = (0.043 + 0.169 * w * w) * alpha
        const phase = hash[k + 6] * 6.28 + age * (15 + hash[k + 7] * 29)
        const tilt = sin(phase) * r * 1.53
        local(A, x - dx * tilt, y + r * (1 - cos(phase)), z - dz * tilt)
        local(B, x + dx * tilt, y + r * (1 + cos(phase)), z + dz * tilt)
        rock.point(A, B, r * (0.63 + hash[k + 8] * 0.51), ink, slate, alpha)
        const arc = alpha * (1 - smooth(0.09, 0.36, age))
        if (arc > 0.01) {
          local(C, x - 0.67 * r * dz, y + r, z + 0.67 * r * dx)
          shine.wire(C, B, 0.014 * arc, 0.003, j % 4 ? ice : sun, arc)
        }
      } else {
        // The hot edge stretches along instantaneous velocity.
        const trail = 0.014 + 0.041 * w
        const length = speed * exp(-age * 2.44) * trail
        local(A, x - dx * length, max(0.026, y - (rise - 40 * age) * trail), z - dz * length)
        local(B, x, y, z)
        shine.wire(A, B, 0.001, (0.01 + 0.021 * w) * alpha, j % 6 ? frost : sun, alpha)
        local(C, x + 0.079 * dx, y + 0.024, z + 0.079 * dz)
        shine.wire(B, C, 0.016 * alpha, 0, white, alpha)
      }
    }
  }
  function groundArc(power) {
    const flow = envelope(t, -0.005, 0.004, 0.094, 0.336)
    if (!flow) return
    for (let i = -1; i <= 1; i += 2) {
      local(emit, -0.23, 0.089, 0.49)
      local(to, i * 6.67, 0.054, 4.48 + i * 0.96)
      stroke(emit, to, 244 + i, 0.094 * power, flow, clamp((t + 0.017) * 11), 1, 0, 0.119)
      local(emit, i * 1.11, 0.124, 0.73)
      local(to, i * (2.11 + 0.64 * i), 0.069, 7.64)
      stroke(emit, to, 267 + i, 0.078 * power, flow, clamp((t + 0.009) * 8.3), 1, 0, 0.094)
      jet(-0.22, 0.18, 0.65, i * 6.24, 0.26, 3.51, 0.86 * power, flow * 1.27, 8 + i, i * 0.124)
    }
  }
  // The roots start on the moving metal. The branches grow skyward,
  // outside the two wings, then detach from the returning weapon.
  function leaders(rig, power) {
    const rise = clamp((t + 0.033) / 0.069)
    const bright = envelope(t, -0.003, 0, 0.096, 0.341)
    const charge = envelope(t, -0.425, -0.109, -0.04, 0.026)
    for (let i = -1; i <= 1; i += 2) {
      const socket = i < 0 ? rig.other : rig.cap
      if (charge) {
        local(start, i * 4.4, 9, -0.86)
        stroke(socket, start, 211 + i, 0.047 * charge, charge, 0.99, 0, 0, 0.146)
      }
      if (bright) {
        local(emit, i * 1.77, 0.96, 0.44)
        emit.lerp(socket, 1 - smooth(0.034, 0.116, t))
        local(to, i * (4.94 + power * 0.25) + 1.16, 10.8, -2.98)
        stroke(emit, to, 39 + i * 8, 0.294 * power, bright, rise, 0, 0, 0.209)
        local(to, i * 11, 2.91 + i * 1.36, 0.26)
        stroke(emit, to, 144 + i * 7, 0.13 * power, bright * 0.93, rise, 0, 0, 0.147)
      }
      const reach = clamp((t - 0.054) / 0.18)
      const wings = envelope(t, 0.054, 0.15, 0.281, 0.598)
      if (wings) {
        const k = smooth(0.093, 0.41, t)
        local(start, i * (1.3 + 3.14 * k), 0.16 + 0.38 * k, -0.61)
        // The last gold channel catches the hammer as it clears the wing.
        if (i < 0) start.lerp(rig.other, smooth(0.256, 0.399, t))
        local(end, i * (7.62 + 0.9 * k), 7.2 + 1.32 * k, -4.1)
        stroke(start, end, 127 + i * 7, 0.145 * power, wings, reach, 0, 0.21 + k * 0.73, 0.259)
      }
    }
  }
  return function strike(a, age, rig, power) {
    t = age
    frame = floor(t * (pipe.reduced ? 7 : 21))
    const angle = a.bearing + 0.22
    s = sin(angle)
    c = cos(angle)
    view.setFromMatrixPosition(pipe.staffAxes)
    splitSky(power)
    groundArc(power)
    leaders(rig, power)
    shatter(power)
    // A final filament runs from the open palm to the approaching grip.
    const catchLight = envelope(t, 0.304, 0.424, 0.55, 0.622)
    if (catchLight) stroke(rig.palm, rig.grip, 301, 0.037, catchLight, 1, 1, 0.94, 0.083)
  }
}
