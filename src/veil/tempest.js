import { smooth } from '../combat.js'

// The vortex beat marks its dissipation. Only a swept contact during
// travel can deal wind damage. Other attacks are judged on their beats.
export const warnings = [1.52, 2.48, 4.49, 4.81, 5.14, 7.97, 11.39, 14.98]
export const stormHits = [2.44, 3.29, 5.26, 5.57, 5.99, 9.45, 12.8, 16.06]
export const iceBeat = 2,
  windBeat = 5,
  meteorBeat = 6,
  sealBeat = 7
export const windLive = 8.57
export const lightningSites = 5
export const releaseTime = 14.72
// Only the onset deals damage. The star charges before the two-second
// column, and its last motes fall during the separate landing beat.
export const pillarDuration = 2
export const pillarEnd = stormHits[sealBeat] + pillarDuration
export const pillarOffset = 2.81
// Cut on the star's flash, after resolving the hit. Keep the same axis
// through the entire visible shaft and the last scattering of light.
export const pillarShot = stormHits[sealBeat] + 0.033
export const landingShot = pillarEnd + 0.16
export const tempestEnd = pillarEnd + 0.94
export const pillarWidth = (age) => 1 - 0.948 * smooth(pillarDuration - 0.41, pillarDuration, age)
// Fast initial snap off the hands, a held rim, then the break on vt_burst.
// The wet floor and all three airborne layers follow this same front.
export function sealRadius(t) {
  const age = Math.max(0, t - releaseTime)
  const u = Math.min(1, age / (stormHits[sealBeat] - releaseTime - 0.085))
  return 0.38 + 13.28 * u + 0.71 * (1 - Math.exp(-18 * age)) * (1 - u)
}
export const portrait = (t) =>
  t < warnings[0] ||
  (t >= 3.45 && t < warnings[iceBeat]) ||
  (t >= 6.27 && t < warnings[windBeat]) ||
  (t >= 9.76 && t < warnings[meteorBeat]) ||
  (t >= 13.66 && t < warnings[sealBeat])

// The foot crosses the target at u=1. A broad turn across the court
// reverses after that crossing. Keep the release on the existing beat.
export const windEnd = 1.4,
  windSegments = 70
export const windTime = (t) =>
  windEnd *
  Math.max(0, Math.min(1, (t - warnings[windBeat]) / (stormHits[windBeat] - warnings[windBeat])))
export function windPoint(out, path, u) {
  const past = Math.max(0, u - 1)
  const bow = u < 1 ? Math.sin(Math.PI * u) : -Math.PI * past
  const along = u - 1.5 * past * past
  out.x = path.x + along * path.dx + bow * path.bx
  out.z = path.z + along * path.dz + bow * path.bz
  return out
}
// Open on the far shoulder. If the player finished the ice dodge there,
// start on the other side of the court so there is room for the turn.
export function windStart(out, yaw, x, z) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const side = Math.hypot(x * c - z * s + 7, x * s + z * c + 2.4) < 7 ? 7 : -7
  out.x = side * c - 2.4 * s
  out.z = -side * s - 2.4 * c
  return out
}
// Both the shadow and the air column start at the spinning sleeve and
// move into place before the warning. Thereafter the hit test owns XZ.
export function windBase(out, f) {
  const a = f.cast,
    foot = a.marks[windBeat][0]
  if (foot) return out.set(foot.x - f.ox, 0, foot.z - f.oz)
  windStart(out, a.yaw, f.x - f.ox, f.z - f.oz)
  out.y = 0
  return out.multiplyScalar(smooth(6.51, a.tells[windBeat], a.t))
}
export const windStrength = (t) => smooth(6.86, 7.51, t) * (1 - smooth(9.43, 9.77, t))
export function aimWind(a, ox, oz, x, z) {
  const path = windStart({}, a.yaw, x - ox, z - oz)
  path.x += ox
  path.z += oz
  const dx = x - path.x,
    dz = z - path.z
  const length = Math.hypot(dx, dz)
  // Limit curvature so the inside edge of a Hard warning cannot fold over.
  const bend = Math.min(4.65 / length, length / 20) * (dz < 0 ? -1 : 1)
  path.dx = dx
  path.dz = dz
  path.bx = dz * bend
  path.bz = -dx * bend
  // Each sample packs the center and the unit normal of a cross-section.
  // The renderer clips this fixed strip as the storm consumes it.
  const route = new Float32Array(4 * (windSegments + 1))
  const point = {}
  for (let j = 0; j <= windSegments; j++) {
    const u = (windEnd * j) / windSegments
    windPoint(point, path, u)
    const forward = 1 - 3 * Math.max(0, u - 1)
    const across = Math.PI * Math.cos(Math.PI * Math.min(1, u))
    const vx = dx * forward + path.bx * across,
      vz = dz * forward + path.bz * across
    const speed = Math.hypot(vx, vz)
    route[4 * j] = point.x
    route[4 * j + 1] = point.z
    route[4 * j + 2] = -vz / speed
    route[4 * j + 3] = vx / speed
  }
  path.route = route
  a.track = path
  a.windPlayerX = x
  a.windPlayerZ = z
}

// Closest approach of two moving points, clipped to the active interval.
// Sweeping the relative segment prevents a fast dash from skipping the foot.
export function advanceWind(a, foot, x, z, prev) {
  const oldX = a.windPlayerX,
    oldZ = a.windPlayerZ
  const t0 = Math.max(prev, windLive),
    t1 = Math.min(a.t, stormHits[windBeat])
  a.windPlayerX = x
  a.windPlayerZ = z
  if (a.windCaught || t1 < t0 || a.t <= prev) {
    windPoint(foot, a.track, windTime(t1))
    return false
  }
  const vx = (x - oldX) / (a.t - prev),
    vz = (z - oldZ) / (a.t - prev)
  windPoint(foot, a.track, windTime(t0))
  const rx = oldX + vx * (t0 - prev) - foot.x,
    rz = oldZ + vz * (t0 - prev) - foot.z
  windPoint(foot, a.track, windTime(t1))
  const dx = oldX + vx * (t1 - prev) - foot.x - rx,
    dz = oldZ + vz * (t1 - prev) - foot.z - rz
  const u = Math.max(0, Math.min(1, -(rx * dx + rz * dz) / Math.max(1e-9, dx * dx + dz * dz)))
  if (Math.hypot(rx + u * dx, rz + u * dz) > foot.w) return false
  a.windCaught = true
  return true
}

// The music follows simulation time. Other voices fire on cue crossings.
export const score = [
  [0, 'vt_music'],
  [0.09, 'vt_sleeve'],
  [0.68, 'vt_arc'],
  [1.58, 'vt_arc', 0.81],
  [3.39, 'vt_glass'],
  [4.04, 'vt_chime', 1.19],
  [4.16, 'vt_hail'],
  [5.18, 'vt_hail', 1.28],
  [6.21, 'vt_sleeve', 0.92],
  [6.26, 'vt_gale'],
  [8.08, 'vt_splinter', 0.89],
  [9.88, 'vt_draw'],
  [10.24, 'vt_chime', 1.28],
  [10.71, 'vt_fall'],
  [12.97, 'vt_stone'],
  [13.72, 'vt_glass', 1.24],
  [14.27, 'vt_draw', 1.19],
  [releaseTime, 'vt_wake'],
]
