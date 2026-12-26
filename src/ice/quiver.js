import { smooth as s, lerp } from '../combat.js'
import { rim } from '../rift/duel.js'
const { sin, cos, abs, min, hypot } = Math

// Local +Y is the lance axis. Bank the fletching while it is above her,
// then place the point (not the pivot) on the ice on the damage frame.
export function lance(out, a, m, t, j) {
  const delta = t - m.time,
    age = t - m.start,
    v = j * 0.48
  const release = s(-0.32 + 0.012 * abs(j), 0, delta)
  const size = s(0, 0.28, age) * (1 - s(0.13, 0.33, delta))
  const length = size * (1 - 0.08 * abs(j))
  const pitch = lerp(s(0, 0.43, age) * (0.56 + 0.12 * (2 - abs(j))), 2.14 + 0.078 * abs(j), release)
  const yaw = m.yaw - 0.14 * j * (1 - release),
    roll = -v * (1 - release)
  const side = lerp(sin(v) * 3.25 + (m.fork ? 0.94 : 0), 0.39 * j, release)
  const d = lerp(-0.86, m.range - 0.32 - 0.115 * abs(j), release)
  let x = a.x + m.c * side + m.s * d,
    z = a.z - m.s * side + m.c * d
  const l = 3.64 * length
  const dx = l * (sin(yaw) * sin(pitch) * cos(roll) - cos(yaw) * sin(roll))
  const dz = l * (cos(yaw) * sin(pitch) * cos(roll) + sin(yaw) * sin(roll))
  const dy = l * cos(pitch) * cos(roll)
  const baseY = 2.04 + 1.31 * cos(v) + (m.fork ? 0.86 : 0)
  const y = lerp(baseY, -0.044 - dy, release) + sin(release * Math.PI) * 0.94
  x -= dx * release
  z -= dz * release
  // A convex disk contains the whole shaft if it contains both ends.
  // Leave room for the engraved fins even on an oblique shot at the rim.
  const bound = rim - 0.5
  let k = min(1, bound / (hypot(x + dx, z + dz) || 1))
  x = (x + dx) * k - dx
  z = (z + dz) * k - dz
  k = min(1, bound / (hypot(x, z) || 1))
  if (k < 1) {
    x *= k
    z *= k
  }
  out.x = x
  out.y = y
  out.z = z
  out.size = size
  out.length = length
  out.pitch = pitch
  out.yaw = yaw
  out.roll = roll
  out.tx = x + dx
  out.ty = y + dy
  out.tz = z + dz
  return out
}
