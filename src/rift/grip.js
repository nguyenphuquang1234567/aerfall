import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mesh, surface, V, TAU } from '../mesh'
import { smooth } from '../combat'
const { cos, sin, PI } = Math
const axis = new V(0, 0, 1),
  up = new V(0, 1, 0)
const spread = 0.36,
  across = Math.sqrt(1 - spread * spread)
// Author the leather around the grip's axis, not the outstretched Meshy mitten.
// Y goes from the wrist to the knuckles. The thumb closes over the index.
function glove(side) {
  const parts = [],
    gold = new T.Color(0xf3bb68),
    leather = new T.Color(0x292236),
    seam = new T.Color(0x574454)
  const X = -side
  function loft(rows, shade) {
    const path = new T.CatmullRomCurve3(rows.map(([x, y, z]) => new V(x * X, y, z)))
    const g = surface(rows.length * 4, 16, (u, v) => {
      const p = path.getPoint(u),
        a = v * TAU,
        t = u * (rows.length - 1),
        j = Math.min(rows.length - 2, Math.floor(t))
      const width = rows[j][3] + (rows[j + 1][3] - rows[j][3]) * (t - j),
        depth = rows[j][4] + (rows[j + 1][4] - rows[j][4]) * (t - j)
      const tangent = path.getTangent(u)
      const right = new V(X, 0, 0)
      right.addScaledVector(tangent, -tangent.dot(right)).normalize()
      const forward = right.clone().cross(tangent).multiplyScalar(X)
      p.addScaledVector(right, width * cos(a)).addScaledVector(forward, depth * sin(a))
      return [p.x, p.y, p.z, shade]
    })
    parts.push(g)
  }
  loft(
    [
      [0, -23, -2, 24, 20],
      [0, -10, -2, 26, 21],
      [0, 2, -2, 25, 21],
      [0, 17, -2, 27, 20],
      [1, 39, -2, 33, 20],
      [2, 55, -4, 36, 17],
      [5, 68, -9, 33, 11],
      [4, 72, -10, 24, 6],
    ],
    leather,
  )
  // The fingers are separate curved volumes. Their local axes follow the
  // diagonal of the tapered black handle, with progressively shorter tips.
  for (let i = 0; i < 4; i++) {
    const a = 27 - 17.7 * i,
      w = [9.25, 9.21, 8.76, 7.85][i],
      q = 2 * i
    const loop = [
      [37, -10, 0.97],
      [54, -14, 1],
      [69, -16, 1],
      [79, -14, 1.03],
      [90, -9, 0.94],
      [94, 1, 0.9],
      [93, 12, 0.86],
      [87, 20, 0.79],
      [77 + q * 0.48, 23, 0.75],
      [68 + q, 18, 0.65],
      [65 + q, 14, 0.15],
    ]
    loft(
      loop.map(([y, z, k]) => [
        across * a - (y - 75) * spread * (y < 60 ? 0.34 : 1),
        75 + spread * a + (y - 75) * across,
        z + 4,
        w * k,
        w * k * 0.96,
      ]),
      leather,
    )
    if (i === 0 || i === 2)
      loft(
        [
          [a * across - 6.1, 87 + a * spread, -4, w, w],
          [a * across - 7.3, 90 + a * spread, 1, w * 0.96, w * 0.96],
        ],
        gold,
      )
  }
  loft(
    [
      [15, 16, 7, 11, 12],
      [23, 30, 10, 14, 13],
      [29, 42, 17, 12, 12],
      [32, 57, 22, 11, 10],
      [29, 68, 26, 10, 10],
      [20, 77, 30, 9, 8],
      [12, 82, 30, 7.2, 6.8],
      [9, 83, 29, 1.5, 1],
    ],
    leather,
  )
  loft(
    [
      [0, -19, -2, 29, 25],
      [0, -13, -2, 33, 28],
      [0, -7, -2, 29, 25],
      [0, 5, -2, 27, 24],
      [0, 9, -2, 31, 26],
      [0, 14, -2, 29, 23],
    ],
    seam,
  )
  for (const y of [-14, 9])
    loft(
      [
        [0, y - 3, -2, 31, 26],
        [0, y, -2, 34, 29],
        [0, y + 3, -2, 30, 25],
      ],
      gold,
    )
  loft(
    [
      [0, 6, -24, 1, 1],
      [0, 32, -22, 11, 2.6],
      [0, 59, -21, 1, 1],
    ],
    gold,
  )
  loft(
    [
      [0, 15, -24, 1, 0.2],
      [0, 32, -24, 7, 2],
      [0, 48, -23, 0.3, 0.3],
    ],
    leather,
  )
  const data = mergeGeometries(parts)
  data.scale(0.001, 0.001, 0.001)
  return data
}
// Select the pronation at each authored key before interpolation. Projecting a
// nearly parallel forearm and fan every frame flips the wrist during overhead cuts.
export function rollKeys(pose) {
  const out = pose.slice()
  for (const i of [4, 14]) {
    const d = new V(...pose.slice(i + 3, i + 6)).normalize()
    const q = new T.Quaternion().setFromUnitVectors(d, axis)
    const h = up
      .clone()
      .applyEuler(new T.Euler(pose[i + 7], pose[i + 8], -pose[i + 6], 'YXZ'))
      .applyQuaternion(q)
    const roll = Math.atan2(h.y, h.x)
    out.push(Math.max(-1.19, Math.min(1.59, roll)) * smooth(0.02, 0.57, Math.hypot(h.x, h.y)))
  }
  return out
}
export function makeGrip(parent, s) {
  const palm = mesh(
    glove(s),
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      metalness: 0.16,
      roughness: 0.59,
    }),
    parent,
  )
  palm.name = s === 1 ? 'LeftGlove' : 'RightGlove'
  const radial = new V(),
    normal = new V(),
    direction = new V(),
    guide = new V(),
    joint = new V(),
    desired = new V()
  const q = new T.Quaternion(),
    rot = new T.Quaternion(),
    swing = new T.Quaternion(),
    basis = new T.Matrix4(),
    angles = new T.Euler()
  function place(wrist, forearm, body, roll, angle, tilt, twist) {
    // Parallel transport from the forward-facing authored reference. Work
    // in torso space to allow full-body turns without a wrist singularity.
    const d = direction.copy(forearm).normalize()
    const frame = q.setFromUnitVectors(desired.copy(axis).applyQuaternion(body), d).multiply(body)
    radial.set(s * cos(roll), sin(roll), 0).applyQuaternion(frame)
    normal.crossVectors(radial, d).multiplyScalar(-s)
    guide.copy(radial).multiplyScalar(across).addScaledVector(d, spread).normalize()
    radial.multiplyScalar(-s)
    palm.quaternion.setFromRotationMatrix(basis.makeBasis(radial, d, normal))
    palm.position.copy(wrist)
    rot.setFromEuler(angles.set(tilt, twist, -s * angle, 'YXZ'))
    desired.copy(up).applyQuaternion(rot)
    swing.setFromUnitVectors(desired, guide)
    rot.premultiply(swing)
    // The pivot extends just beyond the thumb. 75 mm to knuckles, then 48 mm to pin.
    joint
      .copy(wrist)
      .addScaledVector(d, 0.075)
      .addScaledVector(normal, 0.004)
      .addScaledVector(guide, 0.048)
  }
  return { place, joint, rot, palm }
}
