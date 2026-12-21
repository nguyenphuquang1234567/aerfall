import { V } from '../mesh.js'
import { smooth } from '../combat.js'
import { navy, blue, hot, white, aqua, pearl, copper, amber, gold } from './cloth.js'
const { sin, cos, PI } = Math
const p = new V(),
  q = new V(),
  r = new V(),
  s = new V(),
  end = new V(),
  start = new V(),
  tip = new V(),
  base = new V(),
  dir = new V(),
  axis = new V()
const xAxis = new V(),
  yAxis = new V()
const fade = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t))

export function star(brass, at, w, h, a = 1, c = hot) {
  if (a < 0.005) return
  p.copy(at)
  p.y -= h
  q.copy(at)
  q.y += h
  brass.point(p, q, w, c, white, a)
  p.copy(at).addScaledVector(xAxis, -h * 0.77)
  q.copy(at).addScaledVector(xAxis, h * 0.77)
  brass.point(p, q, w * 0.79, gold, c, a)
}
export function viewAxes(pipe) {
  xAxis.setFromMatrixColumn(pipe.staffAxes, 0)
  yAxis.setFromMatrixColumn(pipe.staffAxes, 1)
}
// The long lower edge moves independently of the three taut corners.
export function sail(silk, brass, lo, hi, corner, t, scale, c, side = 1) {
  if (scale < 0.004) return
  const n = 18,
    m = 8
  axis.subVectors(hi, lo).cross(dir.subVectors(corner, lo)).normalize().multiplyScalar(side)
  const belly = lo.distanceTo(hi) * 0.188
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      bulge = sin(PI * u)
    start.lerpVectors(lo, hi, u)
    end.copy(corner).lerp(hi, 0.97 * u)
    end.addScaledVector(axis, bulge * belly * (0.37 + 0.16 * cos(19 * u + 13 * t)))
    for (let j = 0; j <= m; j++) {
      const v = j / m
      q.lerpVectors(start, end, v)
      q.addScaledVector(
        axis,
        belly * sin(PI * v) * (1 - u) * (0.95 + 0.077 * sin(44 * u + v * 3 - t * 7)),
      )
      if (i && j) {
        silk.quad(
          edge[j - 1],
          edge[j],
          p,
          q,
          c,
          c,
          scale * 0.95,
          scale * 0.97,
          (i - 1) / n,
          (j - 1) / m,
          u,
          v,
        )
        if (j === m) brass.wire(edge[j], q, 0.016, 0.016, gold, scale)
      }
      if (j) edge[j - 1].copy(p)
      p.copy(q)
    }
    edge[m].copy(q)
  }
  brass.wire(lo, hi, 0.027, 0.009, hot, scale)
  brass.wire(lo, corner, 0.021, 0.014, amber, scale)
}
const edge = Array.from({ length: 9 }, () => new V())
// Curved, raking sheets of spray. Each cross-section turns over at its
// crest. Varying the sections keeps the whitecaps out of phase.
const crest = new V(),
  foot = new V(),
  next = new V()
export function surf(sea, at, yaw, t, length, width, h, a, both = true) {
  if (a < 0.004) return
  const nx = cos(yaw),
    nz = -sin(yaw),
    dx = sin(yaw),
    dz = cos(yaw)
  const n = 48,
    m = 7
  for (let side = both ? -1 : 1; side <= 1; side += 2) {
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        f = sin(PI * u),
        w = side * width * (0.12 + 0.88 * u)
      const z = length * (u - 0.47)
      const y = h * f * (0.71 + 0.171 * sin(16 * u + 3.4 * t + side) + 0.052 * cos(u * 39 - 4 * t))
      foot.set(at.x + nx * w + dx * z, at.y, at.z + nz * w + dz * z)
      crest.set(nx * w * 0.46 + dx * y * 0.56, y, nz * w * 0.46 + dz * y * 0.56)
      for (let j = 0; j <= m; j++) {
        const v = j / m
        next.copy(foot).addScaledVector(crest, v)
        const curl = side * h * 0.309 * f * sin(4.29 * v + u * 0.5)
        next.x += nx * curl
        next.z += nz * curl
        if (i && j)
          sea.quad(
            edge[j - 1],
            edge[j],
            p,
            next,
            navy,
            blue,
            a * f,
            a * f,
            (i - 1) / n,
            (j - 1) / m,
            u,
            v,
          )
        if (j) edge[j - 1].copy(p)
        p.copy(next)
      }
      edge[m].copy(next)
    }
  }
}
const barb = new V(),
  spine = new V(),
  fletch = new V(),
  at = new V(),
  cross = new V()
export function harpoon(brass, from, to, scale, alpha) {
  if (alpha < 0.01) return
  dir.subVectors(to, from).normalize()
  axis.set(-dir.z, 0, dir.x).normalize()
  cross.crossVectors(axis, dir).normalize()
  spine.copy(to).addScaledVector(dir, -0.24 * scale)
  brass.wire(from, spine, 0.011 * scale, 0.016 * scale, navy, alpha)
  brass.wire(from, spine, 0.006 * scale, 0.009 * scale, hot, alpha)
  brass.point(spine, to, 0.048 * scale, amber, white, alpha)
  for (let j = 0; j < 4; j++) {
    at.copy(j % 2 ? cross : axis).multiplyScalar(j > 1 ? scale : -scale)
    barb
      .copy(spine)
      .addScaledVector(at, 0.098)
      .addScaledVector(dir, -0.094 * scale)
    base.copy(spine).addScaledVector(dir, 0.142 * scale)
    if (scale > 1) {
      // Bronze flukes unfold in flight. The tip stays on the shaft.
      const open = smooth(1.55, 2.35, scale)
      p.copy(spine)
        .addScaledVector(at, 0.184 * open)
        .addScaledVector(dir, -0.165)
      q.copy(spine)
        .addScaledVector(at, 0.07 * open)
        .addScaledVector(dir, -0.386)
      brass.quad(base, spine, p, q, copper, navy, alpha, alpha)
      brass.wire(base, p, 0.019, 0.024, gold, alpha)
      brass.wire(p, q, 0.021, 0.008, hot, alpha)
    }
    brass.vertex(base, hot, alpha)
    brass.vertex(spine, blue, alpha)
    brass.vertex(barb, aqua, alpha)
    fletch
      .copy(from)
      .addScaledVector(dir, 0.071 * scale)
      .addScaledVector(at, 0.019)
    tip.copy(from).addScaledVector(dir, 0.173 * scale)
    brass.vertex(from, navy, alpha)
    brass.vertex(tip, amber, alpha)
    brass.vertex(fletch, copper, alpha)
  }
}
const sailBase = new V(),
  sailEnd = new V(),
  sailCorner = new V(),
  wake = new V()
export function bank(brass, silk, sea, g, bow, a, reef = 1) {
  const t = a.t,
    k = fade(0.046, 0.241, 0.584, 0.897, t) * reef
  if (!k) return
  const angle = a.dir,
    nx = cos(angle),
    nz = -sin(angle)
  const side = a.side
  sailBase.copy(bow.grip)
  sailEnd.copy(sailBase)
  sailEnd.y += (2.36 + 0.44 * sin(t * 6)) * k
  sailEnd.x += side * nx * k * 0.34
  sailEnd.z += side * nz * k * 0.34
  sailCorner.set(
    sailBase.x + side * nx * 3.67 * k,
    sailBase.y - 0.44 * k,
    sailBase.z + side * nz * 3.67 * k,
  )
  sailCorner.x -= sin(angle) * 1.62 * k
  sailCorner.z -= cos(angle) * 1.62 * k
  sail(silk, brass, sailBase, sailEnd, sailCorner, t, k, copper, -side)
  sailCorner.set(
    sailBase.x - side * nx * 1.43 * k,
    sailBase.y + 0.28 * k,
    sailBase.z - side * nz * 1.43 * k,
  )
  sailCorner.x -= sin(angle) * 1.3 * k
  sailCorner.z -= cos(angle) * 1.3 * k
  sail(silk, brass, sailBase, sailEnd, sailCorner, t, k, pearl, side)
  wake.set(g.x, g.field?.elevation ?? 0, g.z)
  surf(sea, wake, angle + side * PI * 0.5, t, 5 * k, 1.25, 1.34 * k, k)
  star(brass, sailEnd, 0.079, 0.62, fade(0.228, 0.294, 0.349, 0.539, t))
}
export function slip(brass, sea, g, a) {
  const t = a.t,
    k = fade(0.093, 0.217, 0.497, 0.832, t)
  if (!k) return
  const theta = a.dir + Math.atan2(sin(a.exit - a.dir), cos(a.exit - a.dir)) * smooth(0.25, 0.42, t),
    dx = sin(theta),
    dz = cos(theta)
  const floor = g.field?.elevation ?? 0
  wake.set(g.x - dx * 0.62, floor, g.z - dz * 0.62)
  surf(sea, wake, theta + PI, t, 6.55, 1.26, 1.73 * k, k)
  // Swept outriggers, like the paired blades of a flying fish.
  wake.y += 0.87 + 0.48 * fade(0.141, 0.308, 0.374, 0.525, t)
  for (let side = -1; side <= 1; side += 2) {
    for (let j = 0; j < 4; j++) {
      const span = (1.41 - 0.24 * j) * side * k
      p.copy(wake).addScaledVector(yAxis, j * 0.057)
      q.set(wake.x + dx * 1.56, wake.y - 0.23, wake.z + dz * 1.56)
      r.set(
        wake.x + dz * span - dx * (1.9 + j * 0.61),
        wake.y + (0.73 - j * 0.37) * k,
        wake.z - dx * span - dz * (1.9 + j * 0.61),
      )
      s.lerpVectors(q, r, 0.55)
      s.y += 0.117
      brass.vertex(p, navy, k * 0.6)
      brass.vertex(s, j % 2 ? amber : aqua, k)
      brass.vertex(r, pearl, 0)
      brass.vertex(p, blue, k * 0.3)
      brass.vertex(s, pearl, k * 0.69)
      brass.vertex(q, hot, k * 0.31)
      brass.wire(q, r, 0.018 * k, 0.003, j % 2 ? gold : hot, k)
    }
  }
}
