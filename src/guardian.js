import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, TAU, sin, cos, surface } from './mesh'
import { smooth, lerp } from './combat'

const { PI, abs, max } = Math
const snow = 0xfff2da,
  pearl = 0xc9e6e9,
  ink = 0x19152e,
  slate = 0x244365,
  sea = 0x177f8c,
  ruby = 0xde1439,
  sun = 0xffbc4d
const tint = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t)
const curve = (points) => new T.CatmullRomCurve3(points, false, 'catmullrom', 0.47)

// Sections are centre, horizontal radius and optional depth radius. Parallel
// transport keeps the coat from flipping as the spine bends around a joint.
function loft(rows, cols, sections, dye, ridge = 0) {
  const spine = curve(sections.map(([x, y, z]) => new V(x, y, z)))
  const widths = curve(sections.map(([, , , a, b = a]) => new V(a, b, 0)))
  const xAxis = new V(1, 0, 0),
    yAxis = new V(),
    tangent = new V(),
    p = new V(),
    w = new V(),
    vtx = new V()
  const geo = surface(rows, cols, (u, v, i, j) => {
    if (!j) {
      spine.getPoint(u, p)
      widths.getPoint(u, w)
      spine.getTangent(u, tangent)
      if (i === 0 && abs(tangent.x) > 0.91) xAxis.set(0, 1, 0)
      yAxis.crossVectors(tangent, xAxis).normalize()
      xAxis.crossVectors(yAxis, tangent).normalize()
    }
    const a = TAU * v,
      k = 1 + ridge * cos(5 * a + 4 * u) * sin(PI * u)
    vtx
      .copy(p)
      .addScaledVector(xAxis, cos(a) * max(0, w.x) * k)
      .addScaledVector(yAxis, sin(a) * max(0, w.y) * k)
    const color = typeof dye === 'function' ? dye(u, vtx, sin(a), cos(a)) : new T.Color(dye)
    return [vtx.x, vtx.y, vtx.z, color]
  })
  // Average the UV seam and close both poles with one tangent normal.
  const normal = geo.attributes.normal,
    n = new V(),
    m = new V()
  for (let i = 0; i <= rows; i++) {
    const j = i * (cols + 1)
    if (i === 0 || i === rows) {
      spine.getTangent(i / rows, n).multiplyScalar(i ? 1 : -1)
      for (let b = j; b <= j + cols; b++) normal.setXYZ(b, n.x, n.y, n.z)
    } else {
      n.fromBufferAttribute(normal, j)
        .add(m.fromBufferAttribute(normal, j + cols))
        .normalize()
      normal.setXYZ(j, n.x, n.y, n.z)
      normal.setXYZ(j + cols, n.x, n.y, n.z)
    }
  }
  return geo
}

function lock(a, b, c, r, base, tip) {
  return loft(
    12,
    8,
    [
      [...a, 0],
      [...a.map((x, i) => lerp(x, b[i], 0.58)), r, r * 0.63],
      [...b, r * 0.8, r * 0.51],
      [...c, 0],
    ],
    (u) => tint(base, tip, smooth(0.26, 0.96, u)),
    0.11,
  )
}
function headFur() {
  const shapes = []
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const y = 0.18 - i * 0.088
      shapes.push(
        lock(
          [s * 0.23, y, -0.03],
          [s * 0.51, y - 0.022, 0.056],
          [s * (0.69 + 0.1 * sin(i * 1.15)), y + 0.18 - 0.074 * i, -0.237 - 0.03 * i],
          0.12,
          snow,
          i === 2 ? 0xffcc83 : pearl,
        ),
      )
    }
    for (let i = 0; i < 3; i++)
      shapes.push(
        lock(
          [s * 0.25, 0.22, -0.05],
          [s * (0.26 + 0.09 * i), 0.39 + 0.02 * i, 0.115],
          [s * (0.34 + 0.18 * i), 0.65 - 0.069 * i, 0.014],
          0.083,
          pearl,
          snow,
        ),
      )
    shapes.push(
      lock(
        [s * 0.016, 0.22, 0.12],
        [s * 0.118, 0.386, 0.05],
        [s * 0.156, 0.495, -0.44],
        0.117,
        pearl,
        snow,
      ),
    )
  }
  // Rounded, triangular nose with a sharp lower edge.
  shapes.push(
    loft(
      12,
      22,
      [
        [0, -0.187, 0.787, 0],
        [0, -0.178, 0.842, 0.107, 0.072],
        [0, -0.173, 0.901, 0.088, 0.057],
        [0, -0.19, 0.917, 0],
      ],
      (u, p, y) => {
        p.x *= 0.86 + 0.29 * y
        return tint(0x100b23, 0x50405b, smooth(0.4, 1, y))
      },
    ),
  )
  return mergeGeometries(shapes)
}
function face() {
  return loft(
    60,
    64,
    [
      [0, 0.041, -0.407, 0],
      [0, 0.04, -0.24, 0.356, 0.32],
      [0, 0.036, -0.098, 0.453, 0.417],
      [0, 0.021, 0.08, 0.484, 0.415],
      [0, -0.008, 0.227, 0.45, 0.361],
      [0, -0.057, 0.374, 0.347, 0.29],
      [0, -0.124, 0.49, 0.24, 0.193],
      [0, -0.185, 0.622, 0.164, 0.136],
      [0, -0.214, 0.786, 0.114, 0.089],
      [0, -0.199, 0.867, 0],
    ],
    (u, p, y) => {
      // Recess the sockets and narrow the lower jaw.
      p.x *= 1 - 0.19 * smooth(0.1, 0.78, -y)
      const brow = p.y - 0.42 * (abs(p.x) - 0.24)
      p.z += 0.031 * Math.exp(-260 * (brow - 0.094) ** 2) - 0.034 * Math.exp(-380 * brow * brow)
      return new T.Color(snow)
    },
  )
}
function ears() {
  const pair = []
  for (const s of [-1, 1]) {
    pair.push(
      loft(
        32,
        28,
        [
          [s * 0.22, 0.121, -0.068, 0],
          [s * 0.32, 0.295, -0.068, 0.225, 0.138],
          [s * 0.42, 0.51, -0.122, 0.209, 0.125],
          [s * 0.533, 0.724, -0.186, 0.155, 0.089],
          [s * 0.633, 0.91, -0.255, 0.082, 0.055],
          [s * 0.745, 1.11, -0.376, 0],
        ],
        (u, p, y, x) => {
          const inside = smooth(0.31, 0.61, -y) * smooth(0.17, 0.39, u) * (1 - smooth(0.77, 0.94, u))
          p.z -= 0.095 * inside * (1 - x * x)
          const base = tint(snow, ink, smooth(0.69, 0.83, u + 0.075 * x * x))
          return base.lerp(tint(0xfb5a42, 0x500a36, smooth(0.38, 0.67, u) + 0.12 * abs(x)), inside)
        },
      ),
    )
  }
  return mergeGeometries(pair)
}
function coat() {
  const shapes = [
    loft(
      40,
      28,
      [
        [0, 0.088, -1.64, 0],
        [0, 0.094, -1.25, 0.385, 0.411],
        [0, 0.093, -0.885, 0.46, 0.49],
        [0, 0.103, -0.39, 0.382, 0.411],
        [0, 0.055, 0.19, 0.463, 0.544],
        [0, 0.022, 0.79, 0.536, 0.658],
        [0, 0.043, 1.127, 0.386, 0.516],
        [0, 0.062, 1.364, 0],
      ],
      (u, p, y) =>
        tint(pearl, slate, smooth(-0.68, -0.33, y)).lerp(new T.Color(0x111a45), smooth(0.02, 0.93, y)),
    ),
    loft(
      23,
      22,
      [
        [0, 0.04, 0.59, 0],
        [0, 0.14, 0.794, 0.582, 0.57],
        [0, 0.33, 1.058, 0.51, 0.502],
        [0, 0.45, 1.39, 0.39, 0.352],
        [0, 0.48, 1.66, 0],
      ],
      (u, p, y) => tint(pearl, snow, 0.5 + 0.4 * y),
    ),
  ]
  // Feathered throat, shoulder mantle and swept flanks.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const y = 0.71 - i * 0.179
      shapes.push(
        lock(
          [s * 0.12, y - 0.01, 1.02],
          [s * (0.414 + 0.11 * sin(i * 0.76)), y, 0.857],
          [s * (0.47 + 0.25 * sin(i * 0.7)), y + 0.246 - 0.113 * i, 0.172 + 0.058 * i],
          0.237,
          i > 2 ? pearl : snow,
          i === 1 ? 0xf8cf89 : pearl,
        ),
      )
    }
    for (let i = 0; i < 4; i++) {
      shapes.push(
        lock(
          [s * 0.155, 0.114 + 0.08 * i, 1],
          [s * (0.14 + 0.082 * i), -0.18 + i * 0.109, 1.22],
          [s * (0.177 * i), -0.891 + 0.183 * i, 0.84 - i * 0.05],
          0.211,
          pearl,
          snow,
        ),
      )
      shapes.push(
        lock(
          [s * 0.273, 0.284 - 0.105 * i, 0.71],
          [s * 0.438, 0.297 - 0.123 * i, 0.245],
          [s * 0.47, 0.534 - 0.164 * i, -0.736],
          0.109,
          slate,
          i === 1 ? sun : sea,
        ),
      )
    }
    for (let i = 0; i < 3; i++)
      shapes.push(
        lock(
          [s * 0.18, 0.27, -0.86],
          [s * 0.258, 0.47 - i * 0.086, -1.19],
          [s * (0.41 + i * 0.16), 0.79 - 0.32 * i, -1.81],
          0.123,
          slate,
          pearl,
        ),
      )
  }
  return mergeGeometries(shapes)
}
function regalia() {
  const shapes = []
  for (const [h, width, dye] of [
    [0.04, 0.089, ruby],
    [-0.049, 0.027, sun],
    [0.124, 0.024, sun],
  ]) {
    const arc = Array.from({ length: 19 }, (_, i) => {
      const a = (TAU * i) / 18
      return [0.569 * sin(a), 0.321 + h - 0.363 * cos(a), 0.933 + 0.499 * cos(a), width]
    })
    shapes.push(loft(72, 10, arc, dye, 0.098))
  }
  // Openwork gold filigree enclosing a cut garnet with trailing red silk.
  for (const side of [-1, 1]) {
    shapes.push(
      loft(
        20,
        8,
        [
          [0, 0.02, 1.474, 0.02],
          [side * 0.064, -0.103, 1.496, 0.031],
          [side * 0.167, -0.194, 1.503, 0.025],
          [side * 0.071, -0.281, 1.507, 0.025],
          [0, -0.431, 1.48, 0.004],
        ],
        sun,
      ),
    )
    for (let i = 0; i < 2; i++)
      shapes.push(
        lock(
          [0, -0.301, 1.47],
          [side * (0.027 + i * 0.04), -0.527, 1.458],
          [side * (0.079 + i * 0.062), -0.93 + i * 0.09, 1.19],
          0.04,
          ruby,
          0xff6526,
        ),
      )
  }
  shapes.push(
    loft(
      12,
      9,
      [
        [0, -0.054, 1.5, 0],
        [0, -0.19, 1.508, 0.108, 0.089],
        [0, -0.344, 1.49, 0],
      ],
      (u, p, y, x) => tint(0x640323, 0xff2538, smooth(0.16, 0.82, u) + 0.22 * x),
    ),
  )
  return mergeGeometries(shapes)
}
// The two halves of each leg pivot at a common elbow or hock.
function thigh(back) {
  const parts = [
    loft(
      23,
      16,
      [
        [0, 0.224, 0, 0],
        [0, 0.04, 0, 0.214, 0.283],
        [0, -0.253, 0, 0.209, 0.256],
        [0, -0.521, 0, 0.135, 0.155],
        [0, -0.706, 0, 0.092],
        [0, -0.787, 0, 0],
      ],
      (u, p) => tint(back ? slate : pearl, ink, smooth(0.24, 0.87, u)),
    ),
  ]
  parts.push(
    lock([0, 0.133, -0.064], [0, -0.252, -0.137], [0, -0.602, -0.404], 0.133, back ? slate : pearl, sea),
  )
  return mergeGeometries(parts)
}
function paw() {
  const parts = [
    loft(
      29,
      16,
      [
        [0, 0.097, 0, 0],
        [0, 0, 0, 0.114],
        [0, -0.345, 0, 0.088, 0.094],
        [0, -0.584, 0, 0.074, 0.077],
        [0, -0.68, 0.032, 0.091, 0.117],
        [0, -0.779, 0.059, 0.118, 0.135],
        [0, -0.823, 0.095, 0],
      ],
      (u, p) =>
        tint(ink, sea, 0.56 * smooth(0.2, 0.8, u)).lerp(
          new T.Color(snow),
          smooth(0.541, 0.605, -p.y + 0.04 * cos(p.x * 28)),
        ),
    ),
    loft(
      13,
      16,
      [
        [0, -0.383, 0, 0],
        [0, -0.413, 0, 0.111],
        [0, -0.449, 0, 0.109],
        [0, -0.477, 0, 0.116],
        [0, -0.489, 0, 0],
      ],
      (u) => tint(sun, ruby, smooth(0.2, 0.34, u) * (1 - smooth(0.67, 0.8, u))),
    ),
  ]
  for (let i = -1; i <= 1; i++) {
    const z = 0.251 - 0.042 * abs(i)
    parts.push(
      loft(
        12,
        10,
        [
          [0.06 * i, -0.712, 0.067, 0],
          [0.076 * i, -0.806, 0.142, 0.061, 0.074],
          [0.078 * i, -0.843, z - 0.02, 0.051, 0.055],
          [0.078 * i, -0.862, z, 0],
        ],
        (u) => tint(pearl, snow, smooth(0.09, 0.46, u)),
      ),
    )
  }
  return mergeGeometries(parts)
}

function plume(mobile) {
  // The two fine guard locks separate from the spine towards the tip.
  const parts = []
  for (let i = -1; i <= 1; i++) {
    const shape = surface(mobile ? 28 : 42, i ? 7 : 16, (u, v) => {
      const a = TAU * v + u * 1.85,
        h = sin(PI * u)
      const w =
        (i ? 0.152 : 0.458) * max(0, h) ** 0.62 * (0.57 + 0.85 * u) * (1 + 0.094 * cos(5 * a - 9 * u))
      const sweep = 0.43 * sin(u * 6.65) * u - 0.39 * u ** 5
      return [
        sweep + w * cos(a) + i * 0.516 * u ** 1.2,
        4.41 * u - abs(i) * 0.69 * u * u,
        w * 0.93 * sin(a) + 0.55 * sin(PI * u) - 0.31 * u * u + i * 0.166 * h,
      ]
    })
    parts.push(shape)
  }
  return mergeGeometries(parts)
}

// Evaluate in action seconds so hit stop, slow playback and seeking all
// sample the same pose. Each link of the chain follows the previous one.
const beatAt = (age, width) => Math.exp(-((age / width) ** 2))
// Compress, accelerate through the cut and hold the extended pose before
// recoil. A slower, symmetric curve here would peak before contact.
export function lunge(age) {
  const load = smooth(-0.246, -0.132, age)
  const drive = smooth(-0.126, 0.009, age)
  return (1.21 * drive - 0.21 * load) * (1 - smooth(0.023, 0.18, age))
}
function cast(age) {
  return 1.27 * lunge(age + 0.023) - 0.13 * beatAt(age - 0.12, 0.046)
}
function flick(age) {
  return (
    0.84 * beatAt(age + 0.206, 0.076) -
    1.19 * beatAt(age + 0.087, 0.058) +
    0.41 * beatAt(age - 0.024, 0.068)
  )
}

export function guardian(make, mobile) {
  const layer = (name, geometry, mode, palette, count, order) => {
    const o = make(geometry, mode, palette, count, order)
    o.name = 'Yozora.' + name
    o.material.depthTest = o.material.depthWrite = true
    return o
  }
  const mist = [slate, pearl, snow]
  const tails = layer('Spirit tails', plume(mobile), 93, mist, 9, 1)
  tails.material.uniforms.tailCenter = { value: 4 }
  const body = layer('Winter coat', coat(), 91, mist, 1, 2)
  const bends = new T.InstancedBufferAttribute(new Float32Array(9 * 4), 4).setUsage(T.DynamicDrawUsage)
  tails.geometry.setAttribute('tailBend', bends)
  const spine = new T.Object3D(),
    chest = new T.Object3D()
  body.material.defines.FOX_SPINE = 1
  body.material.uniforms.chestPose = { value: spine.matrix }
  const collar = layer('Temple pendant', regalia(), 91, mist, 1, 3)
  const thighs = [
    layer('Haunches', thigh(true), 91, mist, 2, 3),
    layer('Shoulders', thigh(false), 91, mist, 2, 3),
  ]
  const feet = layer('Stockings', paw(), 91, mist, 4, 4)
  const mask = layer('Visage', face(), 92, mist, 1, 6)
  const ruff = layer('Cheeks', headFur(), 91, mist, 1, 5)
  const earsMesh = layer('Crown', ears(), 91, mist, 1, 5)
  const layers = [body, collar, ...thighs, feet, mask, ruff, earsMesh, tails]
  const root = new T.Object3D(),
    neck = new T.Object3D(),
    bone = new T.Object3D(),
    local = new T.Object3D()
  function transform(o, parent, x, y, z, rx = 0, ry = 0, rz = 0, k = 1) {
    o.position.set(x, y, z)
    o.rotation.set(rx, ry, rz, 'YXZ')
    o.scale.setScalar(k)
    o.updateMatrix()
    if (parent) o.matrix.premultiply(parent.matrix)
  }
  function place(mesh, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, k = 1) {
    transform(local, parent, x, y, z, rx, ry, rz, k)
    mesh.setMatrixAt(mesh.count++, local.matrix)
  }
  return (x, y, z, size, yaw, tilt, t, fan, fade, ultimate, force, tips, hits) => {
    if (fade < 0.005 || size < 0.005) return
    for (const o of layers) o.count = 0
    const first = ultimate ? t - hits[0] : 10
    const second = ultimate ? t - hits[1] : 10
    const third = ultimate ? t - hits[2] : 10
    const land = ultimate ? t - hits[3] : -10
    const entry = ultimate ? 1 - smooth(1.25, 1.91, t) : 0
    const lift = ultimate ? beatAt(t - 1.6, 0.17) : 0
    const coil = smooth(-0.48, -0.291, land) * (1 - smooth(-0.25, -0.111, land))
    const leap = smooth(-0.236, -0.065, land)
    const brace = smooth(-0.007, 0.118, land)
    const breathe = sin((ultimate ? 4.82 : 15.8) * t)
    const rake = cast(first) - cast(second)
    const hips = cast(first - 0.052) - cast(second - 0.052)
    const slam = cast(third)
    const bank = ultimate ? -0.32 * entry + 0.13 * lift + 0.201 * hips - 0.082 * coil : 0.34 * fan
    const sprint = 1 - force
    transform(root, null, x, y, z, tilt + 0.075, yaw - 0.098 * hips, bank, size)
    // Twist through the waist. Collar and shoulders use the same bone as
    // the front of the coat, keeping the legs attached throughout the dive.
    transform(
      spine,
      null,
      0,
      -0.069 * coil,
      0.083 * leap - 0.078 * coil,
      0.123 * abs(rake) + 0.214 * slam - 0.11 * lift + 0.184 * coil - 0.074 * leap + 0.12 * brace,
      0.386 * rake + 0.088 * entry,
      0.285 * rake - 0.126 * lift,
    )
    chest.matrix.multiplyMatrices(root.matrix, spine.matrix)
    place(body, root)
    place(collar, chest, 0, 0.018 * breathe, 0, 0.049 * hips, 0, -0.081 * hips)
    const lead = cast(first + 0.056) - cast(second + 0.056)
    const dip = lunge(third) + 0.54 * (lunge(first) + lunge(second))
    transform(
      neck,
      chest,
      0,
      (ultimate ? 0.505 : 0.345) + 0.053 * breathe - 0.133 * coil - 0.084 * dip,
      1.47 + 0.091 * leap + 0.06 * dip,
      ultimate
        ? 0.29 + 0.073 * dip - 0.36 * lift + 0.287 * coil - 0.127 * leap + 0.094 * brace
        : 0.191 + 0.045 * cos(4.7 * t) - 0.18 * tilt,
      ultimate ? 0.14 * lead - 0.33 * rake + 0.17 * entry : -0.19 * fan,
      -0.04 * breathe - bank * 0.61 - 0.18 * rake,
      1.024,
    )
    place(mask, neck)
    place(ruff, neck)
    place(
      earsMesh,
      neck,
      0,
      0,
      0,
      ultimate
        ? -0.08 - 0.21 * abs(hips) - 0.114 * dip - 0.41 * leap - 0.27 * coil + 0.099 * lift
        : -0.37 - 0.19 * force + 0.06 * breathe,
    )
    for (let side = -1; side <= 1; side += 2) {
      for (let fore = 0; fore < 2; fore++) {
        const age = side < 0 ? first : second
        const reach = lunge(age + 0.017) + 0.95 * lunge(third + 0.014 + 0.011 * side)
        const tuck = beatAt(age + 0.163, 0.076) + 0.78 * coil + 0.79 * beatAt(third + 0.157, 0.077)
        const wrist = lunge(age - 0.011) + 0.86 * lunge(third - 0.014 + 0.012 * side)
        const stagger = side * (1 - smooth(-0.139, -0.002, land))
        const spring = smooth(-0.214 + side * 0.018, -0.061 + side * 0.018, land)
        // Alternating diagonal pairs fold under the running fox, then lengthen on contact.
        const gallop = cos(t * 15.8 + side * 0.49 + fore * 0.35)
        const stretch = 0.53 + 0.45 * gallop * sprint + 0.47 * force
        const pitch = !ultimate
          ? fore
            ? 0.65 - 1.78 * stretch
            : -0.89 + 2.04 * stretch
          : fore
            ? 0.12 +
              0.59 * tuck -
              1.24 * reach -
              spring * (1.31 + 0.123 * stagger) +
              0.36 * brace -
              (0.41 + 0.35 * side) * coil -
              lift * (0.39 + side * 0.56) +
              0.58 * entry
            : -0.39 + 0.245 * side * hips - 0.72 * coil + 1.48 * spring + 0.71 * entry
        const foot = !ultimate
          ? fore
            ? 0.43 - 1.53 * stretch
            : 0.65 + 0.82 * stretch
          : fore
            ? -0.29 +
              0.96 * tuck -
              1.02 * wrist -
              spring * (0.84 - 0.141 * stagger) -
              0.62 * brace +
              (0.57 - 0.17 * side) * beatAt(land + 0.36, 0.116) +
              0.54 * entry -
              side * 0.41 * lift
            : 0.81 - 0.27 * side * hips + 0.59 * coil + 0.64 * spring + 0.29 * entry
        transform(
          bone,
          fore ? chest : root,
          side * (fore ? 0.326 : 0.315),
          fore ? 0.043 : 0.119,
          fore ? 0.737 : -1.021,
          pitch,
          side * 0.047,
          side * (0.107 + 0.137 * leap + (fore ? 0.44 * reach : 0)),
        )
        place(thighs[fore], bone)
        place(feet, bone, 0, -0.69, 0, foot - pitch)
      }
    }
    tails.material.uniforms.tailCenter.value = ultimate ? 4 : 1
    if (!ultimate) {
      // The outside tail lags the turn, while the inner one lifts clear of the flank.
      for (let i = -1; i <= 1; i++) {
        const flutter = sin(t * 10.1 + i * 2.4)
        transform(
          local,
          root,
          i * 0.159,
          0.148,
          -1.218,
          -1.285 + 0.243 * i + 0.057 * flutter,
          0.37 * i + 0.46 * fan,
          0.071 * flutter,
        )
        local.scale.set(0.645, 0.644 + 0.054 * flutter, 0.657)
        local.updateMatrix()
        local.matrix.premultiply(root.matrix)
        tails.setMatrixAt(tails.count++, local.matrix)
      }
    } else
      for (let i = 0; i < 9; i++) {
        const s = (i - 4) / 4,
          a = abs(s)
        const open = smooth(0.04 + 0.19 * a, 0.94, fan)
        const release = t - hits[i < 3 ? 0 : i > 5 ? 1 : 2]
        const wave = release - 0.015 * ((i % 3) - 1)
        const whip = flick(wave)
        const reach = 0.76 + 0.24 * open
        const sway = sin(t * 3.83 + i * 2.48)
        // Each plume trails the hips, then the tip catches up like a brush.
        const drift = t * 3.6 + abs(i - 4) * 1.3
        const mid = flick(wave - 0.046),
          tip = flick(wave - 0.097)
        const bendX = -0.56 * hips + 0.34 * sin(drift - 5) - 0.53 * s * tip
        const bendZ = 0.37 * cos(drift - 5) + 0.94 * tip - 0.75 * leap
        bends.setXYZW(i, -0.43 * s * mid - 0.51 * rake, 0.92 * mid, bendX, bendZ)
        // Start behind the spine. The outer plumes lag the leading pair.
        transform(
          local,
          root,
          s * 0.263,
          0.162,
          -1.237,
          -0.98 + 0.88 * open - 0.128 * cos(i * 3.1) + 0.062 * sway - 0.315 * whip,
          0.11 * s + 0.035 * sway,
          -s * (0.46 + 1.63 * open) + 0.052 * sway + 0.209 * s * whip - 0.126 * hips,
        )
        local.scale.set(0.81 + 0.15 * open, reach * (0.95 + 0.046 * cos(3.24 * i) - 0.064 * a), 0.87)
        local.updateMatrix()
        local.matrix.premultiply(root.matrix)
        // Anchor the light to the centre of each unfurling plume.
        tips[i]
          .set(-0.45 * Math.sign(s) + bendX, 4.41 - 0.14 * (bendX ** 2 + bendZ ** 2), -0.31 + bendZ)
          .applyMatrix4(local.matrix)
        tails.setMatrixAt(i, local.matrix)
        tails.count++
      }
    // Ease onto the actual paw pads during the last few frames. Hold the
    // floor as the elbows fold, including when hit stop freezes the pose.
    if (land > -0.068) {
      const vertices = feet.geometry.attributes.position.array
      let low = Infinity
      for (let j = 1; j < 4; j += 2) {
        feet.getMatrixAt(j, local.matrix)
        const m = local.matrix.elements
        for (let k = 0; k < vertices.length; k += 3)
          low = Math.min(
            low,
            m[1] * vertices[k] + m[5] * vertices[k + 1] + m[9] * vertices[k + 2] + m[13],
          )
      }
      const height = 0.012 + 1.52 * Math.max(0, -land / 0.068)
      const shift = (height - low) * smooth(-0.068, -0.012, land)
      for (const mesh of layers)
        for (let i = 0; i < mesh.count; i++) mesh.instanceMatrix.array[i * 16 + 13] += shift
      for (const tip of tips) tip.y += shift
    }
    if (ultimate) bends.needsUpdate = true
    for (const o of layers) o.on(fade, t, force)
  }
}
