// The vortex beat marks its dissipation. Only a swept contact during
// travel can deal wind damage. Other attacks are judged on their beats.
export const tempestEnd = 17.4
export const warnings = [1.52, 2.48, 4.49, 4.81, 5.14, 7.97, 11.39, 14.98]
export const stormHits = [2.44, 3.29, 5.26, 5.57, 5.99, 9.45, 12.8, 16.06]
export const iceBeat = 2,
  windBeat = 5,
  meteorBeat = 6,
  sealBeat = 7
export const windLive = 8.57
export const portrait = (t) =>
  t < warnings[0] ||
  (t >= 3.45 && t < warnings[iceBeat]) ||
  (t >= 6.27 && t < warnings[windBeat]) ||
  (t >= 9.76 && t < warnings[meteorBeat]) ||
  (t >= 13.66 && t < warnings[sealBeat])

// The same curved track drives the foot, the warning and contact. It passes
// through the locked position at u=1, then carries on along the tangent.
export const windTime = (t) => Math.max(0, Math.min(1.37, (t - 8.13) / 0.964))
export function windPoint(out, path, u) {
  const bow = u * (1 - u)
  out.x = path.x + u * path.dx + bow * path.bx
  out.z = path.z + u * path.dz + bow * path.bz
  return out
}
// The player can end the ice phase directly on the usual launch point.
// In that case form the storm farther to the left during the portrait.
export function windStartOffset(yaw, x, z) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const lateral = x * c - z * s
  if (Math.abs(x * s + z * c - 1.31) >= 3.2 || lateral < -6.94) return -3.74
  return Math.min(-3.74, lateral - 3.2)
}
export function aimWind(a, ox, oz, x, z) {
  const c = Math.cos(a.yaw),
    s = Math.sin(a.yaw)
  const side = windStartOffset(a.yaw, x - ox, z - oz)
  const sx = ox + side * c + 1.31 * s,
    sz = oz - side * s + 1.31 * c
  const dx = x - sx,
    dz = z - sz
  const bend = Math.min(1.12, 6.4 / Math.max(0.001, Math.hypot(dx, dz)))
  a.track = { x: sx, z: sz, dx, dz, bx: -dz * bend, bz: dx * bend }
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
  [14.72, 'vt_wake'],
]
