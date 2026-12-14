import { clamp } from './combat.js'
// Monotone Hermite tangents in seconds. Keep momentum through a strike or
// revolution, with a true zero velocity at reversals and holds.
export function prepareCurves(tracks) {
  for (const track of Object.values(tracks)) {
    for (let i = 0; i < track.length; i++) {
      const [t, p] = track[i]
      track[i][2] = p.map((x, k) => {
        if (!i || i === track.length - 1) return 0
        const [ta, a] = track[i - 1],
          [tb, b] = track[i + 1],
          h = t - ta,
          j = tb - t
        const l = (x - a[k]) / h,
          r = (b[k] - x) / j
        return l * r <= 0 ? 0 : (3 * (h + j)) / ((h + 2 * j) / l + (2 * h + j) / r)
      })
    }
  }
}
export function sampleCurve(track, time, out) {
  let k = 1
  while (k < track.length - 1 && time > track[k][0]) k++
  const [s, a, m] = track[k - 1],
    [e, b, n] = track[k]
  const d = e - s,
    u = clamp((time - s) / d),
    w = u * u * (3 - 2 * u)
  const l = d * u * (1 - u) * (1 - u),
    r = d * u * u * (u - 1)
  for (let i = 0; i < a.length; i++) out[i] = a[i] + w * (b[i] - a[i]) + l * m[i] + r * n[i]
}
