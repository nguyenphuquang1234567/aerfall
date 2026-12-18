import * as T from 'three'
import { atelier, porcelain } from './porcelain'
import { smooth } from '../combat'
const { sin, cos, PI } = Math
const sides = [-1, 1]
const gold = 0xf1aa63,
  red = 0xb41132,
  jet = 0x240d20,
  silver = new T.Color(2.2, 1.59, 1.18)
// One jaw of a clasp. Both halves turn about the cut, not the string's anchor.
function clasp() {
  const b = atelier()
  b.gem(0, 0.29, 0, 0.183, 0.29, jet)
  b.gem(0, 0.285, 0.064, 0.137, 0.246, red)
  b.gem(0, 0.246, 0.174, 0.038, 0.12, silver)
  for (const s of sides) {
    b.stem(
      [
        [s * 0.19, 0.012, 0],
        [s * 0.255, 0.21, 0],
        [s * 0.11, 0.446, 0],
        [0, 0.73, 0],
      ],
      0.029,
      gold,
      0.16,
    )
    b.stem(
      [
        [s * 0.255, 0.21, 0],
        [s * 0.348, 0.266, 0],
        [s * 0.36, 0.454, 0],
      ],
      0.042,
      jet,
      0.01,
    )
    b.stem(
      [
        [s * 0.235, 0.182, 0],
        [s * 0.34, 0.285, 0.025],
        [s * 0.36, 0.454, 0],
      ],
      0.014,
      gold,
      0.04,
    )
    b.gem(s * 0.187, 0.024, 0, 0.039, 0.058, silver)
  }
  b.gem(0, 0.579, 0, 0.067, 0.086, gold)
  return b.finish()
}
function splinter() {
  const b = atelier()
  b.gem(0, 0, 0, 0.029, 0.65, silver)
  b.gem(0, -0.37, 0, 0.055, 0.21, gold)
  return b.finish()
}
export function bequest(root, boss, cord) {
  const plain = porcelain(),
    dummy = new T.Object3D()
  function pool(geo, m, n) {
    const obj = new T.InstancedMesh(geo, m, n)
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
    obj.frustumCulled = false
    root.add(obj)
    return obj
  }
  const seal = clasp(),
    chip = splinter()
  const knots = pool(seal, plain, 12),
    flash = pool(chip, plain, 32)
  const pools = [knots, flash]
  const grip = new T.Vector3(),
    tip = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  function place(obj, x, y, z, rx, ry, rz, w, h = w) {
    if (w < 0.0001) return
    dummy.position.set(x, y, z)
    dummy.rotation.set(rx, ry, rz, 'YXZ')
    dummy.scale.set(w, h, w)
    dummy.updateMatrix()
    obj.setMatrixAt(obj.count++, dummy.matrix)
  }
  function edge(obj, blade, k) {
    if (k <= 0) return
    blade.getWorldPosition(grip).sub(root.position)
    blade.localToWorld(tip.set(0.068, 1.027, 0)).sub(root.position)
    dummy.position.copy(grip).lerp(tip, 0.571)
    dummy.quaternion.setFromUnitVectors(up, tip.sub(grip).normalize())
    dummy.scale.set(k, 0.78 * blade.scale.y, k)
    dummy.updateMatrix()
    obj.setMatrixAt(obj.count++, dummy.matrix)
  }
  function curtain(f, still) {
    const t = f.intro,
      grow = smooth(5.32, 6.37, t),
      cool = 1 - smooth(7.15, 7.61, t)
    if (!grow || !cool) return
    edge(flash, boss.blade, grow * cool * (0.34 + 1.04 * smooth(6.72, 6.87, t)))
    // Strike points sampled on Yatsufusa at successive moments of the draw.
    for (let j = 0; j < 6; j++) {
      const x = xs[j] - root.position.x,
        z = zs[j] - root.position.z,
        y = ys[j]
      const d = t - times[j],
        p = smooth(0, 0.46, d),
        h = smooth(0, 0.19, d),
        s = j < 3 ? -1 : 1
      const scale = grow * cool * (0.27 + 0.05 * cos(j * 2))
      for (const sign of sides) {
        const X = x + s * p * 0.52 + sign * h * 0.114,
          Y = y + sign * (0.014 + 0.27 * h + 0.9 * p),
          Z = z - 0.54 * p
        const endX = x + s * 0.15
        cord(
          X,
          Y,
          Z,
          sign > 0 ? (j - 2.5) * 2.71 : endX,
          sign > 0 ? 3.6 - 4 * p : -0.6,
          sign > 0 ? -7 : z - 0.38,
          0.012 * grow * cool,
          0,
          true,
        )
        place(knots, X, Y, Z, sign * h * 0.8, p * 4, (sign < 0 ? PI : 0) + sign * p * 1.3, scale)
      }
      if (d >= 0 && d < 0.28) {
        const u = d / 0.28
        for (let k = 0; k < 4; k++) {
          const a = k * 1.571 + j * 0.31
          place(
            flash,
            x + cos(a) * u * 0.49,
            y + sin(a) * u * 0.39,
            z - u * 0.31,
            0,
            0,
            a - PI / 2,
            (1 - u) * 0.62,
            (1 - u) * (still ? 0.18 : 0.61),
          )
        }
      }
    }
  }
  const xs = [-0.91, -0.68, -0.43, 0.2, 0.46, 0.62],
    ys = [1.59, 1.57, 1.58, 1.52, 1.54, 1.66],
    zs = [0.62, 0.8, 0.93, 0.87, 0.85, 0.9],
    times = [6.85, 6.864, 6.877, 6.915, 6.938, 6.951]
  return (f, still) => {
    for (const m of pools) m.count = 0
    if (f.state === 'intro') curtain(f, still)
    for (const m of pools) {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = true
    }
  }
}
