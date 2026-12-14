import * as T from 'three'
import { smooth } from '../combat'

// Tailor the mesh to the ends of the pearl cuffs in Mirelle's bind pose.
// Measurements are millimetres, +X along the left arm, +Z toward the thumb.
const { cos, sin, PI, abs } = Math
const digits = [
  // origin at knuckle, then lengths of the proximal, middle and distal joints
  ['Thumb', 23, -7, 18, 30, 23, 21, 12.4],
  ['Index', 87, 0, 28, 36, 24, 19, 10],
  ['Middle', 92, 1, 8, 39, 26, 20, 10.2],
  ['Ring', 88, -0.7, -12, 36, 24, 19, 9.7],
  ['Pinky', 79, -4, -30, 30, 19, 16, 8.7],
]
const wine = new T.Color(0x491c40),
  satin = new T.Color(0x773054),
  gold = new T.Color(0xffc973),
  stone = new T.Color(0x50dabc)
export function tailor(model, dye) {
  const skin = model.getObjectByProperty('isSkinnedMesh', true),
    g = skin.geometry
  const { position, skinIndex, skinWeight } = g.attributes
  const bones = skin.skeleton.bones.slice()
  const points = [],
    joints = [],
    weights = [],
    colors = [],
    faces = []
  const basis = new T.Quaternion(),
    tmp = new T.Vector3()
  const bind = (bone, point, aligned = false) => {
    bone.position.copy(bone.parent.worldToLocal(point))
    if (aligned) bone.quaternion.copy(bone.parent.getWorldQuaternion(basis)).invert()
    bone.updateWorldMatrix(false, false)
  }
  model.updateMatrixWorld(true)
  for (const s of [-1, 1]) {
    const side = s === 1 ? 'Left' : 'Right'
    const bone = (name) => model.getObjectByName(side + name)
    const at = (x, y, z) => new T.Vector3(s * (708 + x) * 0.001, 1.538 + y * 0.001, -0.007 + z * 0.001)
    const fore = bone('ForeArm'),
      hand = bone('Hand'),
      arm = bone('Arm')
    bind(fore, at(-254, 5, 3))
    bind(hand, at(0, 0, 0))
    // Keep the hinge of the elbow stable while the palm turns under the frill.
    const sleeve = new T.Bone()
    sleeve.name = side + 'Sleeve'
    arm.add(sleeve)
    sleeve.position.copy(fore.position)
    sleeve.quaternion.copy(fore.quaternion)
    bones.push(sleeve)
    const armId = bones.indexOf(arm),
      foreId = bones.indexOf(fore),
      sleeveId = bones.indexOf(sleeve),
      palm = bones.indexOf(hand)
    for (let j = 0; j < position.count; j++) {
      const x = s * position.getX(j),
        y = position.getY(j)
      if (x < 0.322 || abs(y - 1.54) > 0.16 || abs(position.getZ(j)) > 0.14) continue
      const fb = smooth(0.421, 0.486, x),
        cuff = smooth(0.54, 0.575, x)
      skinIndex.setXYZW(j, armId, sleeveId, foreId, 0)
      skinWeight.setXYZW(j, 1 - fb, fb - cuff, cuff, 0)
    }
    // Join closed, tapered sections with a shared row of vertices per joint.
    // Each sample returns a centreline offset, colour, and optional skin blend.
    function loft(rows, sides, fn) {
      const base = points.length / 3
      for (let i = 0; i <= rows; i++)
        for (let k = 0; k < sides; k++) {
          const a = (2 * PI * k) / sides
          const [x, y, z, tint = wine, b = palm, c = palm, m = 0] = fn(i, cos(a), sin(a), a)
          const p = at(x, y, z)
          points.push(p.x, p.y, p.z)
          colors.push(tint.r, tint.g, tint.b)
          joints.push(b, c, 0, 0)
          weights.push(1 - m, m, 0, 0)
          if (i === 0) continue
          const u = base + (i - 1) * sides + k,
            v = base + (i - 1) * sides + ((k + 1) % sides)
          if (s > 0) faces.push(u, v, u + sides, v, v + sides, u + sides)
          else faces.push(u, u + sides, v, v, u + sides, v + sides)
        }
    }
    // A continuous tailored sleeve bridges the sparse elbows in the source
    // mesh. The pearl cuff covers the seam between the sleeve and glove.
    const sleeveRows = [
      [378, 34, 32],
      [397, 32.8, 31],
      [416, 31.5, 30],
      [430, 30.6, 29.4],
      [441, 30.2, 29.7],
      [450, 31, 30],
      [457, 31.5, 30.5],
      [464, 31.7, 31],
      [474, 31, 30],
      [487, 30.8, 29.5],
      [501, 31.8, 30.5],
      [522, 31.2, 30.8],
      [547, 28.7, 28.6],
      [572, 26.5, 26.3],
      [598, 24.9, 25],
      [620, 24, 24.5],
      [659, 23, 26],
      [692, 22.9, 29],
    ]
    loft(sleeveRows.length - 1, 20, (i, c, d) => {
      const [x, h, w] = sleeveRows[i],
        u = smooth(454, 708, x)
      return [
        x - 708,
        5 * (1 - u) + c * h,
        d * w + 3 * (1 - u),
        wine.clone().lerp(satin, 0.075 + 0.16 * Math.max(0, c)),
        armId,
        sleeveId,
        smooth(423, 485, x),
      ]
    })
    for (const [x, h] of [
      [555, 28.5],
      [563, 27.8],
    ])
      loft(4, 20, (i, c, d) => {
        const t = (PI * i) / 4,
          r = h + 1.15 * sin(t)
        return [x - 708 - 1.2 * cos(t), 3 + c * r, d * r + 2, gold, sleeveId, sleeveId]
      })
    const sections = [
      [-20, 23, 30],
      [-7, 23.8, 30],
      [0, 23, 29],
      [9, 22, 28],
      [23, 21, 29.5],
      [39, 22, 33],
      [58, 20.5, 37.4],
      [74, 17, 39],
      [82, 14.3, 37.1],
      [89, 11.2, 32.5],
      [94, 6, 21],
      [95, 0, 0],
    ]
    loft(sections.length - 1, 24, (i, c, d) => {
      const [x, h, w] = sections[i],
        knuckle = smooth(42, 84, x)
      const z = w * d + knuckle * 2
      const y =
        h * c -
        4 * d * d * knuckle -
        3 * smooth(0, 36, x) * (1 - smooth(46, 84, x)) * (1 - c) * Math.max(0, d)
      return [x, y, z, wine.clone().lerp(satin, Math.max(0, c) * 0.4), foreId, palm, smooth(-14, 14, x)]
    })
    for (const [name, x, y, z, l1, l2, l3, r] of digits) {
      const thumb = name === 'Thumb',
        len = l1 + l2 + l3
      const joint = [0, l1, l1 + l2, len],
        ids = [palm]
      const axis = thumb ? new T.Vector3(0.766, -0.36, 0.533).normalize() : new T.Vector3(1, 0, 0)
      const cross = new T.Vector3().crossVectors(axis, new T.Vector3(0, 1, 0)).normalize()
      const normal = new T.Vector3().crossVectors(cross, axis)
      for (let k = 0; k < 4; k++) {
        const digit =
          k === 3
            ? bone('Hand' + name + '3').children.find((c) => c.isBone)
            : bone('Hand' + name + (k + 1))
        if (!digit) continue
        const p = tmp.copy(axis).multiplyScalar(joint[k])
        bind(digit, at(x + p.x, y + p.y, z + p.z), true)
        ids.push(bones.indexOf(digit))
      }
      const profile = [
        [-10, 0.69],
        [-6, 1.04],
        [0, 1.035],
        [7, 0.99],
        [l1 - 6, 0.92],
        [l1, 0.96],
        [l1 + 5, 0.9],
        [l1 + l2 - 4, 0.79],
        [l1 + l2, 0.805],
        [l1 + l2 + 4, 0.77],
        [len - 8, 0.72],
        [len - 5, 0.64],
        [len - 2, 0.47],
        [len - 0.53, 0.22],
        [len, 0],
      ]
      loft(profile.length - 1, 12, (k, c, d) => {
        const [u, w] = profile[k],
          j = u < l1 * 0.5 ? 0 : u < l1 + l2 * 0.5 ? 1 : 2
        const b = smooth(joint[j] - 7, joint[j] + 7, u)
        const p = tmp
          .copy(axis)
          .multiplyScalar(u)
          .addScaledVector(cross, d * r * w)
          .addScaledVector(normal, c * r * w * 1.08)
        const shade = wine.clone().lerp(satin, (0.12 + 0.45 * smooth(len - 18, len, u)) * Math.max(0, c))
        return [x + p.x, y + p.y, z + p.z, shade, ids[j], ids[j + 1], b]
      })
    }
    // Two gilt threads at the cuff, and an enamel cabochon on the back.
    for (const [start, r] of [
      [9, 1.8],
      [14, 0.84],
    ])
      loft(4, 24, (i, c, d) => {
        const v = (PI * i) / 4
        return [start - r * cos(v), c * (22.7 + r * sin(v)), d * (29.6 + r * sin(v)), gold]
      })
    for (const [a, b, h, color] of [
      [12, 8, 20, gold],
      [8.8, 5.55, 22.1, stone],
    ]) {
      loft(9, 12, (i, c, d) => {
        const t = (PI * i) / 9
        return [46 - a * cos(t), h + c * 4 * sin(t), b * d * sin(t), color]
      })
    }
  }
  // Replace the sparse elbow and glove beyond the pearl seam. The source
  // GLB stays intact and both meshes use the same 30 animated finger joints.
  const retained = []
  const src = g.index.array
  const cut = (j) => {
    const x = abs(position.getX(j))
    return x > 0.719 || (x > 0.433 && x < 0.552 && abs(position.getY(j) - 1.54) < 0.057)
  }
  for (let i = 0; i < src.length; i += 3) {
    if (cut(src[i]) || cut(src[i + 1]) || cut(src[i + 2])) continue
    retained.push(src[i], src[i + 1], src[i + 2])
  }
  g.setIndex(retained)
  model.updateMatrixWorld(true)
  const skeleton = new T.Skeleton(bones)
  skin.bind(skeleton, skin.bindMatrix)
  const glove = new T.BufferGeometry()
  glove.setIndex(faces)
  glove.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  glove.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  glove.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  glove.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  glove.computeVertexNormals()
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
    metalness: 0.12,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.flash = dye.flash
    shader.fragmentShader =
      'uniform float flash;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
  float rim=1.-abs(dot(normal,normalize(vViewPosition)));
  outgoingLight+=rim*rim*vec3(.24,.085,.15);
  outgoingLight=mix(outgoingLight,vec3(1.8,1.,.36),flash*.78);
  #include <opaque_fragment>`,
      )
  }
  const gloves = new T.SkinnedMesh(glove, mat)
  gloves.name = 'Mirelle gloves'
  skin.parent.add(gloves)
  gloves.bind(skeleton, skin.bindMatrix)
}
