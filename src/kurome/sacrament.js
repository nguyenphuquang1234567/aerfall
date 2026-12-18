import { bloodline } from './bloodline'
import { apparition } from './sister'
import * as T from 'three'
import { TAU } from '../mesh'
import { smooth } from '../combat'
import { atelier, porcelain } from './porcelain'
const { sin, cos, PI, abs } = Math
const gold = 0xeab25e,
  ink = 0x170f21,
  ivory = 0xfffaf0
function group(parent) {
  const g = new T.Group()
  parent.add(g)
  return g
}
function chapel() {
  const b = atelier()
  for (const s of [-1, 1]) {
    const x = s * 3.52
    b.post(x, 7, 0, 0.413, 16, ink, 0.7)
    for (let j = -1; j <= 1; j++) b.post(x + 0.24 * j, 6, 0.42, 0.079, 13, 0x9e6958)
    for (const y of [2, 2.27, 9.8, 10.25, 14.8]) b.post(x, y, 0, 0.571, 0.159, gold)
    b.gem(x, 15.3, 0, 0.431, 3.51, ink)
    for (let i = 0; i < 3; i++) {
      const w = 3.55 - i * 0.252
      b.stem(
        [
          [w * s, 0, 0.22],
          [w * s, 8, 0.22],
          [w * s * 0.84, 11, 0.22],
          [0, 14.79 - i * 0.48, 0.22],
        ],
        i === 1 ? 0.178 : 0.052,
        i === 1 ? ink : gold,
        1,
        32,
      )
    }
    b.stem(
      [
        [x, 10, 0],
        [x * 0.84, 15, 2],
        [x * 0.53, 20, 7],
        [0, 23, 17],
      ],
      0.174,
      0x563344,
      1,
      20,
    )
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.678,
      h = 13.94 - 0.89 * abs(x) - 0.193 * x * x
    b.bar(x, h * 0.5, -0.252, 0.661, h, 0.17, [0x431836, 0x801d39, 0x241738][abs(i) % 3])
    b.gem(x, 4.1, -0.094, 0.281, 3.9, i % 2 ? 0xc53848 : 0x85405b)
  }
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12
    b.shape(
      new T.TorusGeometry(0.68, 0.054, 6, 28).scale(0.63, 1.69, 1),
      gold,
      1.41 * sin(a),
      9.1 + 1.41 * cos(a),
      0.14,
      0,
      0,
      -a,
    )
    b.gem(2.26 * sin(a), 9.1 + 2.26 * cos(a), 0.17, 0.13, 0.23, ivory)
  }
  for (const r of [0.61, 2.7, 2.89]) b.shape(new T.TorusGeometry(r, 0.071, 6, 52), gold, 0, 9.1, 0.23)
  return b.finish()
}
export function sacrament(root, boss, cord, model, pipe) {
  const stage = group(root),
    ritual = group(stage),
    sister = apparition(stage, model, boss, cord),
    story = bloodline(stage, ritual, pipe, boss),
    mat = porcelain()
  const aisle = new T.InstancedMesh(chapel(), mat, 16)
  aisle.frustumCulled = false
  ritual.add(aisle)
  // Keep the vault above the player as the nave closes.
  const archTint = new T.Color()
  const dummy = new T.Object3D()
  return (f, camera, active, reduced) => {
    stage.visible = active
    if (!active) return
    const a = f.cast,
      t = a.t,
      yaw = a.view
    story(f, true, reduced)
    sister(f)
    ritual.rotation.y = yaw
    const fade = smooth(25.52, 27.56, t)
    const cold = smooth(8, 22, t),
      hush = smooth(30.24, 31.88, t) * (1 - smooth(32.11, 33.67, t))
    for (let i = 0; i < 16; i++) {
      const b = (i * TAU) / 16
      const k = smooth(0.049 * abs(i - 8), 2.14 + 0.133 * abs(i - 8), t) * (1 - fade)
      const near = sin(b + yaw) * (camera.position.x + f.ox) + cos(b + yaw) * (camera.position.z + f.oz)
      const width =
        k * (1 - smooth(-2, 5, near)) * (1 - smooth(0.64, 0.96, -cos(b + yaw - (a.apse ?? a.view))))
      dummy.position.set(18.4 * sin(b), -18 * (1 - k), 18.4 * cos(b))
      dummy.rotation.set(0.24 * fade, b + PI, (i % 2 ? 1 : -1) * fade * 0.55)
      dummy.scale.set(width, 0.91, width)
      const flash = smooth(32.09, 32.18, t) - smooth(32.29, 33.5, t)
      aisle.setColorAt(
        i,
        archTint
          .setRGB(0.65 - 0.24 * cold + flash, 0.58 - 0.32 * cold + flash, 0.59 - 0.23 * cold + flash)
          .multiplyScalar(1 - 0.78 * hush),
      )
      dummy.updateMatrix()
      aisle.setMatrixAt(i, dummy.matrix)
    }
    aisle.instanceMatrix.needsUpdate = aisle.instanceColor.needsUpdate = true
  }
}
