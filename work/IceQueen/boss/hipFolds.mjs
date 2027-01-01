// Solve the fabric in the bent pose, then undo linear skinning. The
// resulting sparse shape keys work on the ordinary four-weight GPU skin.
import { Vector3, Matrix4, MathUtils } from 'three'
import { flexAngles } from '../../../src/ice/costume.js'
export function hipFolds(doc, { start, points, pattern, vertices, joint, weight }) {
  const root = doc.getRoot(),
    mesh = root.listMeshes().find((m) => m.getName() === 'Body')
  const p = mesh.listPrimitives()[0],
    pos = p.getAttribute('POSITION')
  const skin = root.listSkins()[0]
  const targets = mesh.getExtras().targetNames.slice()
  const neighbors = points.map(() => new Set())
  for (const face of pattern) {
    for (const k of face) for (const j of face) if (j !== k) neighbors[k].add(j)
  }
  // Pin through the sloped row at 889 mm. Above it, keep the fabric
  // close to the skinned thigh, especially at the back. The front and
  // the shared seam need more give when one knee comes up.
  const pinned = (p) => p.y <= 892 || p.y >= 1100
  const anchors = points.map((p) => {
    const back = 1 - MathUtils.smoothstep(p.z, -30, 62)
    const side = MathUtils.smoothstep(Math.abs(p.x), 8, 46)
    const thigh = 1 - MathUtils.smoothstep(p.y, 897, 965 + 23 * back)
    return thigh * (0.13 + 0.87 * side) * (0.56 + 0.34 * back)
  })
  // Subtract the relaxed rest shape from the relaxed pose so the
  // smoothing moves the crease without shrinking the whole garment.
  const relax = (input) => {
    let current = input.map((p) => p.clone())
    let next = input.map((p) => p.clone())
    for (let j = 0; j < 45; j++) {
      for (const [i, p] of points.entries()) {
        if (pinned(p)) continue
        const v = next[i].set(0, 0, 0)
        for (const k of neighbors[i]) v.add(current[k])
        v.divideScalar(neighbors[i].size).lerp(current[i], 0.13).lerp(input[i], anchors[i])
      }
      ;[next, current] = [current, next]
    }
    return current
  }
  const rest = relax(points)
  for (const side of ['Left', 'Right']) {
    const index = skin.listJoints().findIndex((o) => o.getName() === 'mixamorig:' + side + 'UpLeg')
    const pivot = new Vector3()
      .setFromMatrixPosition(
        new Matrix4().fromArray(skin.getInverseBindMatrices().getArray(), 16 * index).invert(),
      )
      .multiplyScalar(1000)
    const influence = vertices.map((v) => {
      const k = v.get(joint).indexOf(index)
      return k === -1 ? 0 : v.get(weight)[k]
    })
    for (const [label, r] of Object.entries(flexAngles)) {
      const s = Math.sin(r),
        c = Math.cos(r)
      const skin = (p, i) => {
        const v = p.clone().sub(pivot)
        return p
          .clone()
          .addScaledVector(
            new Vector3(0, (c - 1) * v.y + s * v.z, -s * v.y + (c - 1) * v.z),
            influence[i],
          )
      }
      const deformed = points.map(skin)
      const smooth = relax(deformed)
      const data = new Float32Array(pos.getCount() * 3)
      points.forEach((p, i) => {
        if (pinned(p)) return
        // Release the compressed crease only at the deep tuck.
        const ease = label === 'Fold' ? 0.9 * Math.exp(-((p.x / 60) ** 2)) : 0
        const shift = smooth[i].addScaledVector(p.clone().sub(rest[i]), 1 - ease).sub(deformed[i])
        // Invert the blended rotation in the sagittal plane. Morph targets
        // act before skinning. The other leg shares the central seam.
        const b = influence[i] * s,
          a = 1 + influence[i] * (c - 1),
          det = a * a + b * b
        const j = (i + start) * 3
        data[j + 1] = (a * shift.y - b * shift.z) / det / 1000
        data[j + 2] = (b * shift.y + a * shift.z) / det / 1000
      })
      const name = side + label
      p.addTarget(
        doc
          .createPrimitiveTarget(name)
          .setAttribute(
            'POSITION',
            doc
              .createAccessor(name)
              .setType('VEC3')
              .setBuffer(pos.getBuffer())
              .setArray(data)
              .setSparse(true),
          ),
      )
      targets.push(name)
    }
  }
  mesh.setWeights(targets.map(() => 0)).setExtras({ ...mesh.getExtras(), targetNames: targets })
}
