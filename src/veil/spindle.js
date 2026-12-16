import { rim } from '../rift/duel.js'

const { atan2, hypot, sin, cos, PI, min, max, abs } = Math
export const sweep = (2 * PI) / 3
const core = 1.45

// The bobbin is anchored to the court. Prefer a place towards Veyra, but
// keep a running lane between the bobbin, the edge and the boss's body.
export function plant(f, yaw) {
  let score = -Infinity,
    x,
    z
  for (let r = 2.7; r < 4.51; r += 0.3)
    for (let i = 0; i < 48; i++) {
      const theta = yaw + PI + (i * 2 * PI) / 48
      const px = f.x + r * sin(theta),
        pz = f.z + r * cos(theta)
      const room = min(rim - hypot(px, pz), hypot(px - f.ox, pz - f.oz) - 1.26)
      const merit = min(2.35, room) + 0.22 * cos(theta - yaw - PI) - 0.15 * (r - 2.7)
      if (merit > score) {
        score = merit
        x = px
        z = pz
      }
    }
  return { x, z, lastX: f.x, lastZ: f.z, angle: 0, progress: 0, reversed: 0 }
}

// Integrate signed rotation. Across the spindle core use swept area / r²:
// a straight dash through the centre has zero leverage instead of ±180°.
// Split at both crossings so a long frame counts exactly like shorter steps.
function turn(x, z, dx, dz) {
  const cross = z * dx - x * dz,
    len = dx * dx + dz * dz
  if (len < 1e-12 || abs(cross) < 1e-12) return 0
  const projection = -(x * dx + z * dz) / len
  const radius = core * core
  const h = Math.sqrt(max(0, radius * len - cross * cross)) / len
  const enter = max(0, projection - h),
    exit = min(1, projection + h)
  const endX = x + dx,
    endZ = z + dz
  if (enter >= exit) return atan2(cross, x * endX + z * endZ)
  const ax = x + dx * enter,
    az = z + dz * enter,
    bx = x + dx * exit,
    bz = z + dz * exit
  return (
    atan2(cross * enter, x * ax + z * az) +
    (cross * (exit - enter)) / radius +
    atan2(cross * (1 - exit), bx * endX + bz * endZ)
  )
}

export function wind(a, f, prev) {
  const p = a.spindle
  if (p.reversed || a.fired || a.t <= prev) return false
  const fraction = min(1, (a.beats[0] - prev) / (a.t - prev))
  const dx = (f.x - p.lastX) * fraction,
    dz = (f.z - p.lastZ) * fraction
  p.angle += turn(p.lastX - p.x, p.lastZ - p.z, dx, dz)
  p.progress = min(1, abs(p.angle) / sweep)
  p.lastX += dx
  p.lastZ += dz
  if (p.progress < 1 - 1e-8) return false
  p.progress = 1
  p.reversed = min(a.t, a.beats[0])
  return true
}
