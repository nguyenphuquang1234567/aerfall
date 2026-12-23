// Both halves of the music box use the same court axes as the warning shader.
// The first three plumes pin actual foot positions, even if two notes overlap.
export const pitch = 5.6,
  toothWidth = 1.54,
  lockPlume = 0.76
export const rewindAt = 8.12,
  lastNote = 14.18
export function combAngle(a, i) {
  return a.yaw + (i >= 2 ? a.side * Math.PI * 0.5 : 0)
}
export function combOffset(i) {
  return (i % 2) * pitch * 0.5
}
export function inComb(a, i, x, z) {
  const yaw = combAngle(a, i)
  const u = (x - a.x) * Math.cos(yaw) - (z - a.z) * Math.sin(yaw) - combOffset(i)
  return Math.abs(u - pitch * Math.round(u / pitch)) < toothWidth
}
export function noteIndex(i) {
  return i < 3 ? i : 5 - i
}
export function plumeSize(i) {
  return i < 3 ? 2.26 : i === 5 ? 1.76 : 2.02
}
export function inPlume(a, i, x, z) {
  const p = a.spots[noteIndex(i)]
  if (!p) return false
  const dx = x - p.x,
    dz = z - p.z
  const u = dx * p.c - dz * p.s,
    v = dx * p.s + dz * p.c
  // A pointed marquise, long axis along the pin. Match the two parabolas on the floor.
  const r = plumeSize(i)
  const inside = Math.abs(v) / 1.24 + (u * u) / r <= r
  return i < 3 ? inside : !inside
}
export function pinNote(a, i, x, z) {
  const yaw = a.yaw + a.side * (i - 1) * 0.64
  a.spots.push({ x, z, yaw, s: Math.sin(yaw), c: Math.cos(yaw) })
}
