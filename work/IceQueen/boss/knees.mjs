// Correct the volume loss of linear skinning at a deep fold. The source
// skin, its UVs and weights are shared with the Gentle loop.
import { MathUtils, Vector3, Matrix4 } from 'three'
import assert from 'node:assert/strict'
const { sin, cos, abs, tanh, exp, sqrt } = Math

// Work in the plane bisecting thigh and shin. Round the patella into
// the two tangent surfaces. Keep the softer crease behind the knee.
function contour(y, z, a) {
  const c = cos(a),
    s = sin(a)
  const radius = 0.024 + 0.044 * MathUtils.smoothstep(z, -0.028, 0.024)
  const dy = abs(y)
  const cap = dy < radius * s ? sqrt(radius * radius - y * y) - radius / c : (-dy * s) / c
  return z / c + cap
}
export function knees(doc) {
  const root = doc.getRoot(),
    mesh = root.listMeshes().find((m) => m.getName() === 'Body')
  const [p] = mesh.listPrimitives()
  const skin = root
    .listNodes()
    .find((n) => n.getMesh() === mesh)
    .getSkin()
  const names = skin.listJoints().map((j) => j.getName().replace(/^mixamorig[:_]?/, ''))
  const pos = p.getAttribute('POSITION'),
    ids = p.getAttribute('JOINTS_0'),
    weights = p.getAttribute('WEIGHTS_0')
  const xyz = [],
    joints = [],
    amounts = [],
    targets = []
  assert.equal(p.listTargets().length, 0)
  for (const side of ['Left', 'Right']) {
    const thigh = names.indexOf(side + 'UpLeg'),
      shin = names.indexOf(side + 'Leg')
    assert.ok(thigh >= 0 && shin >= 0)
    const bind = new Matrix4().fromArray(skin.getInverseBindMatrices().getArray(), 16 * shin).invert()
    const pivot = new Vector3().setFromMatrixPosition(bind)
    const delta = new Float32Array(pos.getCount() * 3)
    // The fitted leg already bends slightly at rest. Use the additional
    // swing at the high tuck as the reference shape.
    const a = 0.705,
      c = cos(a),
      s = sin(a)
    for (let i = 0; i < pos.getCount(); i++) {
      ids.getElement(i, joints)
      if (joints[0] !== thigh && joints[0] !== shin) continue
      pos.getElement(i, xyz)
      const y = xyz[1] - pivot.y,
        z = xyz[2] - pivot.z
      const influence = 1 - MathUtils.smoothstep(abs(y), 0.048, 0.127)
      if (!influence) continue
      weights.getElement(i, amounts)
      let w = 0
      for (let j = 0; j < 4; j++)
        w += amounts[j] * (joints[j] === thigh ? 1 : joints[j] === shin ? -1 : 0)
      const radial = MathUtils.smoothstep(z, -0.034, 0.031)
      const u = tanh(y / (0.073 - 0.023 * radial))
      const along = c * y + s * u * z
      const cap = exp(-(((y - 0.005) / 0.046) ** 2))
      const calf = exp(-(((y + 0.083) / 0.041) ** 2))
      const swell = 0.015 * radial * cap + (0.004 - 0.008 * calf) * (1 - radial)
      delta[i * 3] = influence * (xyz[0] - pivot.x) * (0.075 * cap + 0.119 * calf)
      const depth = contour(along, z + swell, a)
      // Undo the skin blend, as morph targets are applied before bones.
      const k = s * w,
        det = c * c + k * k
      delta[i * 3 + 1] = influence * ((c * along - k * depth) / det - y)
      delta[i * 3 + 2] = influence * ((k * along + c * depth) / det - z)
    }
    const name = side + 'Knee'
    const data = doc
      .createAccessor(name)
      .setType('VEC3')
      .setBuffer(pos.getBuffer())
      .setArray(delta)
      .setSparse(true)
    p.addTarget(doc.createPrimitiveTarget(name).setAttribute('POSITION', data))
    targets.push(name)
  }
  mesh.setWeights([0, 0]).setExtras({ ...mesh.getExtras(), targetNames: targets })
}
