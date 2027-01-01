// One locked line per pass. The first three runs carry her through the
// target. The last brakes on the captured point for the six-way shatter.
import { smooth } from '../combat.js'
import { rim } from '../rift/duel.js'
import { path } from './ascent.js'

export const liftOff = 2.2
export const touchdown = 13.1
export const shatterAt = 11.53
export const passes = 4
export const runTime = 0.64
export const tornado = {
  name: 'Tornado',
  hardOnly: true,
  cue: 'Sidestep the rushing ice',
  tells: [3.55, 5.22, 6.92, 8.62, 10.28],
  beats: [5.08, 6.78, 8.48, 10.18, shatterAt],
  length: 15,
  finalHold: 0.54,
  power: [2120, 2380, 2590, 2880, 3690],
  forces: [0.65, 0.72, 0.78, 0.88, 1.17],
  cast: 'moonpull',
  hit: ['chaff', 'permafrost', 'chaff', 'hammerfall', 'supernova'],
  rates: [1.13, 1.24, 0.89, 1.07, 0.94],
  sounds: [
    [0.42, 'heel', 0.34, 1.36],
    [0.59, 'train', 0.39, 1.13, -0.25],
    [1.24, 'whistle', 0.31, 1.39, 0.28],
    [1.86, 'inward', 0.55, 1.2],
    [2.21, 'ascend', 0.71, 1.05],
    [2.48, 'gale', 0.62, 0.84],
    [2.8, 'floe', 0.51, 1.19],
    [3.55, 'edge', 0.42, 0.94],
    [4.36, 'whiteout', 0.65, 1.36],
    [5.28, 'edge', 0.43, 1.03],
    [6.07, 'gale', 0.74, 1.22],
    [6.98, 'edge', 0.47, 1.08],
    [7.77, 'whiteout', 0.81, 1.13],
    [8.68, 'edge', 0.49, 1.15],
    [9.47, 'gale', 0.79, 1.06],
    [10.35, 'floe', 0.52, 0.87],
    [10.74, 'cutglass', 0.63, 1.24],
    [11.11, 'inward', 0.58, 1.46],
    [11.55, 'splinter', 0.72, 0.8],
    [11.86, 'chaff', 0.46, 0.83],
    [12.68, 'train', 0.39, 1.06],
    [touchdown, 'heel', 0.56, 0.89],
    [13.64, 'corolla', 0.53, 1.21],
  ],
  // The skeleton is baked in the eye. Horizontal travel is resolved at
  // run time from the player's position, independently of the pose.
  side: () => 0,
  front: () => 0,
  height: path([
    [liftOff, 0],
    [2.55, 0.97, 2.73],
    [3.18, 1.83],
    // Draw up just before each lock releases. Cross the lane on the
    // downstroke, then bank into the next climb while the ice brakes.
    [3.92, 1.44],
    [4.35, 1.91],
    [4.72, 1.02, -2.47],
    [4.86, 0.83],
    [5.42, 1.86],
    [5.77, 1.59],
    [6.06, 1.88],
    [6.52, 0.97],
    [6.79, 1.46, 2.56],
    [7.23, 2.13],
    [7.77, 1.46],
    [8.06, 1.78],
    [8.36, 0.94],
    [8.94, 1.81],
    [9.38, 1.53],
    [9.96, 0.82],
    [10.34, 1.81, 4.56],
    [11.23, 4.62],
    [11.49, 4.33],
    [11.89, 6.47, 2.4],
    [12.14, 6.8],
    [12.68, 4.12, -9.57],
    [12.98, 0.83, -9.84],
    [touchdown, 0],
  ]),
}

export function lockRun(f, a, i, area) {
  const x = f.ox,
    z = f.oz
  const dx = f.x - x,
    dz = f.z - z
  const d = Math.hypot(dx, dz)
  // If the queen and target coincide at the rim, carry the next pass
  // back onto the lake. Looking outward here would pin her to the edge.
  const yaw = d < 1e-6 ? (Math.hypot(x, z) > rim - 3.6 ? Math.atan2(-x, -z) : f.yaw) : Math.atan2(dx, dz)
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  // Intersect the forward ray with the lake. A radial clamp would rotate
  // the run away from its target on a glancing approach to the rim.
  const cross = x * c - z * s
  const available = Math.sqrt(Math.max(0, rim * rim - cross * cross)) - x * s - z * c
  const length = Math.max(0, Math.min(available, d + (i === passes - 1 ? 0 : 3.6)))
  area(x + (s * length) / 2, z + (c * length) / 2, 2.08 + i * 0.13, length / 2, false, yaw)
  const run = a.spots.at(-1)
  run.launch = run.time - runTime
  run.fromX = x
  run.fromZ = z
  run.lastX = f.x
  run.lastZ = f.z
  a.run = run
}

// Also sampled by the ice wake. The camera and the collision test never
// integrate a separate velocity, even after a pause, parry or skipped frame.
export function travel(run, t) {
  return 2 * run.h * smooth(run.launch, run.time, t)
}

export function sweep(f, g, a, before) {
  const m = a.run
  if (!m || before >= m.time) return
  const along = travel(m, a.t)
  m.swept = along
  const x = m.fromX + m.s * along,
    z = m.fromZ + m.c * along
  if (a.t >= m.launch && a.t > before && a.resolved !== m.i) {
    // Closest approach in relative space, clipped to the moving part
    // of this step. Neither a dash through the eye nor a low FPS skips it.
    const u = Math.max(0, (m.launch - before) / (a.t - before))
    const v = Math.min(1, (m.time - before) / (a.t - before))
    const dx = f.x - m.lastX,
      dz = f.z - m.lastZ
    const rx = m.lastX + u * dx - f.ox,
      rz = m.lastZ + u * dz - f.oz
    const vx = dx * (v - u) - (x - f.ox),
      vz = dz * (v - u) - (z - f.oz)
    const k = Math.max(0, Math.min(1, -(rx * vx + rz * vz) / Math.max(1e-9, vx * vx + vz * vz)))
    if ((rx + k * vx) ** 2 + (rz + k * vz) ** 2 <= m.w * m.w) {
      a.resolved = m.i
      f.wound(g, a.power[m.i])
      if (!f.life) return
    }
  }
  m.lastX = f.x
  m.lastZ = f.z
  f.move(g, x, z)
}
