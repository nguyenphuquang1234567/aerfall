import * as T from 'three'
import { clamp, smooth } from '../combat'
import { V } from '../mesh'
import { screen, surface, fan, shears } from './paint.js'
const { sin, cos, PI, abs, max, min } = Math
const quad = [0, 1, 2, 2, 1, 3]

// Six paired half-panels. Tightly folded pages emerge sideways in the
// wake of each stroke, open to one painting, then slip on an oblique cut.
export function panels(root, pipe, pair) {
  const mural = surface(root, pipe, pair.dawn, 'Six Views of Dawn', 72, screen, 1)
  const p = new V(),
    rot = new T.Euler()
  function update(g, quiet) {
    mural.begin()
    const a = g.action,
      t = a.t
    if (t < 0.47) return
    const open = smooth(0.47, 0.955, t),
      finish = smooth(2.31, 2.925, t)
    const split = smooth(3.126, 3.64, t),
      fall = smooth(3.39, 4.116, t),
      slip = 1 - (1 - split) ** 3
    mural.obj.rotation.y = a.bearing
    const width = 2.13,
      height = 5.11
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? -1 : 1,
        n = i < 3 ? 2 - i : i - 3
      const strike = g.moves.r.hit[n * 2 + (side > 0 ? 0 : 1)]
      const appear = smooth(strike - 0.46, strike - 0.04, t)
      if (appear < 0.001) continue
      const angle = (1 - appear) * 1.42 + 0.36 - 0.214 * finish
      const hinge = (n % 2 ? 1 : -1) * side
      const bend = width * sin(angle),
        extent = width * cos(angle)
      const orbit = side * (n + 0.5) * width * cos(0.36 - 0.214 * finish)
      const wave = 0.5 + 0.5 * sin(i * 73.2)
      const shift = sin(0.6 * i) * 0.031
      const glow = smooth(strike - 0.052, strike, t) * (1 - smooth(strike + 0.014, strike + 0.25, t))
      for (let half = 0; half < 2; half++) {
        const sign = half ? 1 : -1
        rot.set(
          -sign * (0.13 * slip + 0.89 * fall),
          0.76 * fall * hinge,
          sign * (shift * slip + 0.42 * fall * side),
        )
        for (const j of quad) {
          const u = j % 2,
            x = (i + u) / 6,
            cut = 0.47 + 0.39 * (x - 0.5)
          const v = j < 2 ? half : cut
          p.set((u - 0.5) * extent, (v - 0.5) * height * appear, (u - 0.5) * bend * hinge).applyEuler(rot)
          p.x +=
            orbit +
            (1 - appear) * side * 0.72 +
            sign * (slip * 0.85 + fall * 1.34) +
            side * fall * (2 + wave)
          p.y +=
            2.66 + (1 - appear) * (0.8 * side - 0.8) + sign * (slip * 0.76 + fall * (1.7 + wave * 1.7))
          p.z += -2.27 + 0.178 * n * n + wave * fall * 2.4 - 0.45 * (1 - open)
          mural.vertex(
            p,
            x,
            v,
            u,
            v - cut,
            (0.8 + 0.22 * hinge + 0.26 * finish + 0.53 * glow) * (0.24 + 0.76 * appear),
          )
        }
      }
    }
    mural.end(
      open * (1 - smooth(3.51, 4.09, t)),
      t < 3.126 ? -1 + 1.94 * finish : 1.09 + min(0.63, (t - 3.126) * 1.25),
    )
    if (!quiet && t > 3.006 && t < 3.39) pipe.focusImpact(0, 1.35, 0, t - 3.126, 1, false)
  }
  return { mural, update }
}

export function foldingFan(root, pipe, pair) {
  const paper = surface(root, pipe, pair.dawn, 'Counterfold', 6 * 18 * 2, fan, 4)
  function update(g) {
    const a = g.action,
      t = a.t
    paper.begin()
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1,
        v = t - (i ? 0.385 : 0.015)
      const u = smooth(0, 0.206, v) * (1 - smooth(0.344, 0.61, v))
      if (!u) continue
      const rot = a.bearing + (i ? 1.16 : 0.29) * a.entrySide,
        s = sin(rot),
        c = cos(rot)
      const radius = 1.8 + v * 1.29
      for (let k = 0; k < 18; k++) {
        for (const j of quad) {
          const l = k + (j % 2),
            w = l / 18,
            d = j < 2 ? 0.04 : 1
          const angle = -0.57 + w * 1.96 * u + 0.25 * v
          const x = side * (0.53 + radius * d * cos(angle)),
            y = 0.27 + radius * d * sin(angle)
          const z = -0.74 + d * (l % 2 ? 0.134 : -0.134) + 0.19 * x * side
          paper.at(x * c + z * s, y, z * c - x * s, w, d, j % 2, 0, k % 2 ? 0.65 : 1.24)
        }
      }
    }
    paper.end(0.9 * (1 - smooth(0.75, 1.034, t)))
  }
  return { paper, update }
}

// Two foils pivot in different planes, meet edge-to-edge, then release.
export function gate(root, pipe, pair) {
  const jaws = surface(root, pipe, pair.dawn, 'Scissor Gate', 2 * 6 * 10 * 2, shears, 6)
  function update(g, ult) {
    const a = g.action
    const t = a.t - (ult ? 3.126 : 0.836)
    const u = smooth(-0.489, -0.095, t) * (1 - smooth(0.05, 0.32, t))
    jaws.begin()
    if (!u) return
    jaws.obj.rotation.y = ult ? a.bearing : Math.atan2(g.x, g.z)
    const slash = smooth(-0.087, 0.056, t)
    const span = (ult ? 6.55 : 3.26) * (0.41 + 0.59 * u)
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1
      const angle = (ult ? 0.147 : 0.03) + s * (0.79 - 1.033 * slash)
      for (let k = 0; k < 10; k++) {
        for (let face = 0; face < 2; face++) {
          for (const j of quad) {
            const x = (k + (j % 2)) / 10
            const across = (face + (j >= 2 ? 1 : 0)) * 0.5
            const r = span * (2 * x - 1)
            const w = sin(PI * x) * (0.45 + 0.26 * (ult ? 1 : 0)) * u
            const y = s * w * (1 - across)
            jaws.at(
              r * cos(angle) - y * sin(angle),
              1.14 + r * sin(angle) + y * cos(angle),
              -0.22 + s * 0.122 + 0.3 * sin(PI * across) + 0.22 * (1 - u),
              x,
              across,
              0,
              0,
              face ? 0.96 : 0.63,
            )
          }
        }
      }
    }
    jaws.end(u)
  }
  return { jaws, update }
}
