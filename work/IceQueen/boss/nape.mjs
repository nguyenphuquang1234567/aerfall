// Fit the inside of the existing rear hair shell in bind space. The narrow
// return behind the ears is part of the same mesh as the seven long locks.
// A smooth cage keeps UV splits coincident and leaves the outer volume alone.
import { Vector3 } from 'three'
import assert from 'node:assert/strict'

function fade(a, b, x) {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
function fit(x, y, z) {
  const radius = Math.hypot(x, 1.4 * (z - 0.009))
  const behind = fade(0.01, -0.009, z)
  const radial = fade(0.121, 0.085, radius)
  const height = fade(1.389, 1.468, y) * fade(1.551, 1.491, y)
  const amount = radial * height * behind
  const temple = fade(0.022, 0.073, Math.abs(x))
  const ear = fade(0.063, 0.083, Math.abs(x)) * fade(-0.052, -0.022, z)
  return new Vector3(
    x * (1 - 0.126 * amount),
    y + amount * (0.006 + 0.008 * temple + 0.012 * ear),
    z + amount * (0.0054 - 0.0038 * temple),
  )
}
export function nape(doc) {
  const root = doc.getRoot()
  const node = root.listNodes().find((o) => o.getMesh()?.getName() === 'Hair')
  const head = node
    .getSkin()
    .listJoints()
    .findIndex((o) => o.getName() === 'mixamorig:Head')
  assert.ok(head > 0)
  const [p] = node.getMesh().listPrimitives()
  const pos = p.getAttribute('POSITION'),
    normals = p.getAttribute('NORMAL'),
    weights = p.getAttribute('WEIGHTS_0'),
    ids = p.getAttribute('JOINTS_0')
  const h = 0.000001
  let moved = 0,
    held = 0,
    det = 1
  for (let i = 0; i < pos.getCount(); i++) {
    const [x, y, z] = pos.getElement(i, [])
    if (y < 1.389 || y > 1.551 || z > 0.032 || Math.abs(x) > 0.121) continue
    const next = fit(x, y, z)
    if (next.x !== x || next.y !== y || next.z !== z) {
      // Inverse transpose of the local cage derivative, preserving the
      // original hand-smoothed normals at the very thin folded edge.
      const a = fit(x + h, y, z)
        .sub(fit(x - h, y, z))
        .divideScalar(2 * h)
      const b = fit(x, y + h, z)
        .sub(fit(x, y - h, z))
        .divideScalar(2 * h)
      const c = fit(x, y, z + h)
        .sub(fit(x, y, z - h))
        .divideScalar(2 * h)
      const [u, v, w] = normals.getElement(i, [])
      const n = b.clone().cross(c)
      det = Math.min(det, a.dot(n))
      n.multiplyScalar(u).addScaledVector(c.clone().cross(a), v).addScaledVector(a.cross(b), w)
      normals.setElement(i, n.normalize().toArray())
      pos.setElement(i, next.toArray())
      moved++
    }
    // Feather into the existing root skin rather than damping the simulation.
    const pin =
      fade(1.389, 1.452, y) * fade(0.129, 0.094, Math.hypot(x, 1.4 * (z - 0.009))) * fade(0.028, 0.009, z)
    if (pin === 0) continue
    const j = ids.getElement(i, []),
      w = weights.getElement(i, [])
    const k = j.indexOf(head)
    if (k === -1 || w[k] === 1) continue
    for (let n = 0; n < 4; n++) w[n] = w[n] * (1 - pin) + (n === k ? pin : 0)
    weights.setElement(i, w)
    held++
  }
  assert.ok(moved > 0 && held > 0 && det > 0.1)
  console.log({ moved, held, det })
}
