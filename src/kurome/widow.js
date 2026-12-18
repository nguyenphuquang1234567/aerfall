import * as T from 'three'
import { surface, TAU, mesh } from '../mesh'
import { lerp, smooth, turn } from '../combat'
import { atelier, porcelain } from './porcelain'
import { lacework } from './lacework'
const { abs, sin, cos, PI, max } = Math
const onyx = 0x140e20,
  ink = 0x301730,
  crimson = 0x9e0934,
  satin = 0x580d31,
  antique = 0xba6641,
  gold = 0xfac983,
  ivory = 0xffedc9,
  eye = new T.Color(3.6, 0.017, 0.055),
  glint = new T.Color(3.8, 1.8, 0.79)

// A reliquary with an hourglass of red enamel. Carve the ribs and the
// filigree on the SAME loft, so inlays hug the back at grazing angles.
function carapace() {
  const b = atelier()
  function dome(u, v, relief = 0) {
    const r = Math.pow(max(0, sin(PI * u)), 0.58) * (1.24 - 0.51 * u) * (1 + 0.045 * cos(6 * v))
    return [
      (r * 0.93 + relief) * sin(v),
      0.19 + 0.53 * (1 - u) + (r * 0.83 + relief) * cos(v),
      0.11 - 2.34 * (1 - u),
    ]
  }
  b.shape(
    surface(34, 56, (u, v) => dome(u, v * TAU)),
    onyx,
  )
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const edge = (u, v) =>
        dome(
          0.08 + 0.154 * i + v * 0.135 + sin(u * PI) * 0.093,
          u * s * 2.08,
          0.029 + 0.031 * sin(PI * v),
        )
      b.shape(surface(18, 5, edge), i % 2 ? ink : satin)
      b.stem(
        Array.from({ length: 16 }, (_, j) => edge(j / 15, 1)),
        0.021,
        gold,
        0.45,
        18,
      )
    }
    for (let j = 0; j < 2; j++) {
      const panel = (u, v, d) =>
        dome(0.46 + (j ? 1 : -1) * 0.32 * u, s * (0.046 + u ** 1.64 * 0.47) * v, d)
      b.shape(
        surface(14, 8, (u, v) => panel(u, v, 0.109)),
        crimson,
      )
      b.shape(
        surface(14, 5, (u, v) => panel(u, v * 0.78, 0.124)),
        eye,
      )
      b.stem(
        Array.from({ length: 12 }, (_, i) => panel(i / 11, 1, 0.125)),
        0.031,
        gold,
        0.56,
        14,
      )
    }
    for (let i = 0; i < 3; i++) {
      const flute = (u, v) =>
        dome(
          0.18 + 0.72 * u,
          s * (0.54 + 0.27 * i + 0.29 * cos(u * TAU) + 0.15 * v * sin(PI * u)),
          0.079 + 0.07 * sin(PI * u),
        )
      b.shape(surface(24, 4, flute), i === 0 ? gold : antique)
    }
  }
  b.gem(0, 1.47, -1.15, 0.132, 0.16, glint)
  b.shape(
    surface(21, 36, (u, v) => {
      const w = sin(PI * u) ** 0.57
      return [w * 0.793 * sin(TAU * v), 0.13 + w * 0.64 * cos(TAU * v), 0.31 + 0.94 * cos(PI * u)]
    }),
    ink,
  )
  b.shape(
    surface(18, 32, (u, v) => {
      const w = sin(PI * u) ** 0.6
      return [0.68 * w * sin(v * TAU), 0.018 + w * 0.55 * cos(v * TAU), 0.96 + 0.58 * cos(u * PI)]
    }),
    onyx,
  )
  for (const s of [-1, 1]) {
    // Bone cheek plates framing four separate garnet lenses per side.
    for (let j = 0; j < 3; j++) {
      const path = [
        [0.03 * s, 0.76, 0.09 + j * 0.16],
        [0.49 * s, 0.59, 0.28 + j * 0.22],
        [0.693 * s, 0.36, 0.39 + j * 0.24],
        [0.59 * s, 0.05, 0.55 + j * 0.25],
      ]
      b.stem(path, 0.104, j === 2 ? ivory : antique, 0.28, 12, 8)
    }
    b.stem(
      [
        [0.04 * s, 0.69, 0.7],
        [0.43 * s, 0.52, 1.03],
        [0.61 * s, 0.28, 1.26],
        [0.62 * s, -0.14, 1.27],
        [0.44 * s, -0.45, 1.18],
      ],
      0.087,
      ivory,
      0.25,
      17,
      9,
    )
    for (let j = 0; j < 4; j++) {
      const x = s * (0.195 + 0.116 * j),
        y = 0.117 + j * 0.073,
        z = 1.49 - 0.057 * j - 0.024 * j * j,
        r = j === 0 ? 0.137 : 0.085
      b.egg(x, y, z, r * 1.49, r * 0.92, r, antique, s * 0.56)
      b.egg(x, y + 0.022, z + 0.055, r * 1.44, r * 0.72, r, eye, s * 0.56)
      b.egg(x - 0.033, y + 0.072, z + r + 0.03, r * 0.22, r * 0.22, 0.02, glint)
    }
  }
  // A coronet of articulated-looking filigree folds over the eye sockets.
  for (const s of [-1, 1]) {
    b.stem(
      [
        [s * 0.037, 0.18, 1.59],
        [s * 0.21, 0.343, 1.53],
        [s * 0.56, 0.49, 1.23],
        [s * 0.75, 0.35, 0.77],
      ],
      0.052,
      antique,
      0.066,
      14,
      8,
    )
    b.stem(
      [
        [s * 0.34, -0.06, 1.28],
        [s * 0.64, -0.25, 1.51],
        [s * 0.69, -0.49, 1.64],
        [s * 0.49, -0.74, 1.71],
      ],
      0.123,
      onyx,
      0.041,
      16,
      10,
    )
    b.stem(
      [
        [s * 0.42, -0.03, 1.36],
        [s * 0.68, -0.23, 1.55],
        [s * 0.73, -0.47, 1.69],
        [s * 0.55, -0.7, 1.74],
      ],
      0.024,
      gold,
      0.05,
      17,
    )
    for (let j = 0; j < 4; j++) {
      const h = 0.45 + j * 0.32
      b.stem(
        [
          [s * 0.47, 0.49, 0.91 - h],
          [s * 0.77, 0.74, 0.62 - h],
          [s * 0.85, 0.7, 0.33 - h],
        ],
        0.118,
        j % 2 ? onyx : crimson,
        0.02,
        14,
        8,
      )
    }
  }
  b.gem(0, 0.586, 1.033, 0.12, 0.28, gold)
  b.gem(0, 0.587, 1.059, 0.083, 0.217, eye)
  return b.finish()
}

// Sections run from y=0 to y=1. Arc length is scaled between joints,
// lacquer and brass cuffs keep their thickness throughout the leap.
function segment(lower) {
  const b = atelier()
  const rib = (u, a, d = 0) => {
    const s = sin(PI * u),
      k = lower ? 1 - u ** 0.8 : 1
    const radius = (lower ? 0.104 + 0.119 * s : 0.109 + 0.066 * s) * (0.032 + 0.968 * k) + d * k
    return [sin(a) * radius, u, cos(a) * radius * 0.87 + s * (lower ? 0.17 : -0.08)]
  }
  b.shape(
    surface(18, 16, (u, v) => rib(u, v * TAU)),
    onyx,
  )
  for (let i = 0; i < 3; i++) {
    const filigree = (u, v) => rib(u, (TAU * i) / 3 + v * 0.13 + 0.45 * u, 0.012)
    b.shape(surface(18, 2, filigree), gold)
    b.shape(
      surface(18, 5, (u, v) =>
        rib(
          u * 0.77 + 0.105,
          (TAU * i) / 3 + 0.53 * u + 0.22 + v * 0.95 * sin(u * PI),
          0.018 + 0.032 * sin(v * PI),
        ),
      ),
      lower ? crimson : ink,
    )
  }
  for (const t of [0.085, 0.143, 0.82]) {
    b.shape(
      surface(4, 16, (u, v) => rib(t + u * 0.037, v * TAU, 0.023 + 0.011 * sin(u * PI))),
      t > 0.1 ? gold : antique,
    )
  }
  b.egg(0, 0.012, 0, 0.163, 0.098, 0.163, antique)
  b.egg(0, 0.02, 0, 0.175, 0.07, 0.175, ink)
  b.egg(0, 0.024, 0.16, 0.081, 0.042, 0.068, eye)
  return b.finish()
}
function jaw() {
  const b = atelier()
  b.stem(
    [
      [0, 0, 0],
      [0.01, -0.18, 0.21],
      [0.03, -0.4, 0.35],
      [0.02, -0.67, 0.23],
      [0, -0.78, 0.06],
    ],
    0.136,
    ivory,
    0.01,
    20,
    12,
  )
  b.egg(0, -0.079, 0.085, 0.186, 0.22, 0.176, crimson)
  b.egg(0.025, -0.143, 0.12, 0.176, 0.116, 0.18, gold)
  return b.finish()
}
function bobbin() {
  const b = atelier()
  for (let j = 0; j < 6; j++) {
    const a = (TAU * j) / 6
    const point = (u, v) => {
      const h = a + (0.75 - v * 1.5) * sin(PI * u) + 0.9 * u
      const r = 0.138 + 0.215 * sin(PI * u) + 0.025 * sin(v * PI)
      return [sin(h) * r, 0.06 + 0.77 * u, cos(h) * r]
    }
    b.shape(surface(10, 5, point), j % 2 ? crimson : ink)
    b.stem([point(0.01, 0), point(0.35, 0), point(0.75, 0), point(0.94, 0)], 0.024, gold, 0.36)
  }
  b.gem(0, 0.56, 0, 0.266, 0.553, eye)
  b.egg(0, 0.864, 0, 0.13, 0.12, 0.13, glint)
  return b.finish()
}

function puppet(parent, pipe) {
  const material = porcelain(pipe)
  // Tarnished silver glaze. Only the lens, sharpened feet and worn
  // shoulders of the enamel catch the high lights of the harbour.
  const original = material.onBeforeCompile
  material.customProgramCacheKey = () => 'mourning-lacquer'
  material.onBeforeCompile = (s) => {
    original(s)
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
     vec3 ray=reflect(-normalize(vViewPosition+vec3(.00001)),normal);
     float skylight=pow(max(.0001,1.-abs(ray.x+.35*ray.z-.32*ray.y)*1.21),15.);
     float gold=smoothstep(.13,.54,tint.g);
     float silk=pow(max(.001,1.-abs(ray.y-.45)),8.);
     vec3 sheen=vec3(.18,.115,.27)*skylight+vec3(.22,.095,.078)*silk;
     outgoingLight=outgoingLight*(.71+.24*gold)+sheen*(.65+.48*glaze)+vec3(.36,.15,.093)*glaze;
     #include <opaque_fragment>
   `,
    )
  }
  const shell = mesh(carapace(), material, parent)
  shell.name = 'Widow • hourglass'
  const fang = jaw(),
    jaws = [mesh(fang, material, shell), mesh(fang, material, shell)]
  const legs = new T.InstancedMesh(segment(false), material, 8)
  const claws = new T.InstancedMesh(segment(true), material, 8)
  const studs = new T.InstancedMesh(bobbin(), material, 3)
  parent.add(legs, claws, studs)
  legs.name = 'Widow • thighs'
  claws.name = 'Widow • boots'
  studs.name = 'Widow • knots'
  for (const m of [legs, claws, studs]) {
    m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  const tmp = new T.Object3D(),
    axis = new T.Vector3(0, 1, 0),
    v = new T.Vector3(),
    hip = new T.Vector3(),
    knee = new T.Vector3(),
    foot = new T.Vector3()
  function place(m, j, a, b, size) {
    v.subVectors(b, a)
    tmp.position.copy(a)
    tmp.scale.set(size, max(0.00001, v.length()), size)
    tmp.quaternion.setFromUnitVectors(axis, v.normalize())
    tmp.updateMatrix()
    m.setMatrixAt(j, tmp.matrix)
  }
  function pose(x, y, z, yaw, pitch, bank, size, fold, hit, t) {
    const C = cos(yaw),
      S = sin(yaw)
    shell.position.set(x, y, z)
    shell.rotation.set(pitch, yaw, bank, 'YXZ')
    shell.scale.setScalar(size)
    shell.updateMatrix()
    for (let i = 0; i < 8; i++) {
      const j = i % 4,
        s = i < 4 ? -1 : 1
      const q = sin(8 * t + j * 1.31 + s * 0.49),
        g = fold * q
      if (j === 0) {
        const tooth = jaws[i >> 2]
        tooth.position.set(s * 0.287, -0.17, 1.18)
        tooth.rotation.set(0.84 * fold - 0.36 * hit, 0.27 * s, s * (0.6 + 0.41 * fold - 0.63 * hit))
      }
      hip.set(0.52 * s, 0.094, 0.85 - j * 0.42).applyMatrix4(shell.matrix)
      // Alternate pairs fold at different times. At both landings the
      // tibiae end on the floor, even while the body overshoots the joint.
      const flared = 1 - 0.38 * fold + 0.096 * hit
      const a = (1.29 - j * 0.84) * 0.94
      const kx = s * size * (1.45 + 0.81 * cos(a) + 0.093 * g - 0.58 * fold)
      const kz = size * (0.16 + sin(a) * 1.87 + 0.15 * g)
      knee.set(
        x + C * kx + S * kz,
        y + size * (1.01 + 0.18 * cos(j * 2.14) + 0.5 * fold + 0.16 * g - 0.22 * hit),
        z + C * kz - S * kx,
      )
      const dx = size * s * (1.13 + 2.12 * cos(a)) * flared
      const dz = size * (0.12 + sin(a) * 3.28) * flared
      foot.set(
        x + C * dx + S * dz,
        max(0.023, y - size * (1.16 - 0.62 * fold + 0.26 * g)),
        z + C * dz - S * dx,
      )
      place(legs, i, hip, knee, size)
      place(claws, i, knee, foot, size)
    }
    legs.instanceMatrix.needsUpdate = claws.instanceMatrix.needsUpdate = true
    material.emissive.setRGB(0.21 * hit, 0.03 * hit, 0.024 * hit)
  }
  function pin(i, x, z, k, t) {
    tmp.position.set(x, 0.032, z)
    tmp.rotation.set(0, t, 0)
    tmp.scale.setScalar(k)
    tmp.updateMatrix()
    studs.setMatrixAt(i, tmp.matrix)
    studs.count = i + 1
    studs.instanceMatrix.needsUpdate = true
  }
  return { pose, pin, studs }
}

export function spiderTheatre(root, silk, pipe, texture, cord, boss) {
  const parts = new T.Group()
  parts.name = 'Widow’s Stitch'
  root.add(parts)
  const spider = puppet(parts, pipe)
  const web = lacework(silk, pipe, texture)
  return (f, reduced) => {
    const a = f.cast
    parts.visible = a?.id === 'widow'
    if (!parts.visible) {
      web(null)
      return
    }
    const t = a.t,
      first = a.marks[0],
      second = a.marks[1],
      last = a.marks[2]
    const wind = smooth(0.04, 0.79, t),
      die = smooth(4.76, 5.42, t)
    let x = lerp(boss.tip.x + f.ox, f.ox - sin(a.yaw) * 1.06, wind)
    let z = lerp(boss.tip.z + f.oz, f.oz - cos(a.yaw) * 1.06, wind)
    const S = sin(a.yaw),
      C = cos(a.yaw)
    let y = lerp(boss.tip.y, 3.14, wind),
      yaw = turn(a.yaw, first?.yaw ?? a.yaw, smooth(0.38, 0.71, t))
    let fold = 0.9 - 0.77 * wind,
      hit = 0,
      pitch = 0.37 * wind,
      bank = 0.06 * sin(t * 6)
    const size = smooth(0.06, 0.62, t) * (1 - die)
    parts.visible = size > 0.002
    spider.studs.count = 0
    for (let i = 0; i < a.marks.length; i++) {
      const m = a.marks[i],
        age = t - m.time
      const prep = smooth(-0.72, -0.38, age),
        lunge = smooth(-0.285, 0.003, age)
      const impact = smooth(-0.06, 0.015, age) - smooth(0.055, 0.29, age)
      if (i < 2) {
        if (i === 1) yaw = turn(yaw, m.yaw, smooth(-1.08, -0.55, age))
        const arch = sin(PI * lunge)
        x = lerp(x, m.x, lunge)
        z = lerp(z, m.z, lunge)
        y = lerp(y + prep * (i ? 1.68 : 0.45), 1.057, lunge) + arch * (i ? 1.37 : 0.71) - impact * 0.191
        fold = lerp(fold, 0.79, prep) * (1 - smooth(-0.18, -0.003, age))
        pitch = lerp(pitch, 0.09, prep) + 0.51 * arch + 0.073 * impact
        hit += impact
        if (age >= 0) spider.pin(i, m.x, m.z, smooth(0, 0.19, age) * (1 - die), i + age * 0.67)
      } else {
        // Reel from the flank of the knot, leaving the player and the
        // captured swordswoman readable between the two front claws.
        const draw = smooth(-1.27, -0.45, age)
        const right = cos(a.view),
          front = sin(a.view)
        const side = (second.x - m.x) * right - (second.z - m.z) * front >= 0 ? 1 : -1
        const reach = side * (3.81 + 0.54 * smooth(-0.43, -0.19, age) - 0.79 * smooth(-0.115, 0.07, age))
        const X = m.x + reach * right - 1.43 * front,
          Z = m.z - reach * front - 1.43 * right
        const limit = Math.min(1, 12.9 / Math.max(0.01, Math.hypot(X, Z)))
        x = lerp(x, X * limit, draw)
        z = lerp(z, Z * limit, draw)
        y = lerp(y, 3.78, draw) + smooth(0.01, 0.64, age) * 2.41
        yaw = turn(yaw, a.view - side * 0.73, draw)
        pitch =
          lerp(pitch, 0.32, draw) + smooth(-0.16, 0.025, age) * 0.37 - 0.46 * smooth(0.07, 0.41, age)
        fold = draw * 0.62 - 0.52 * smooth(-0.18, 0.02, age) + 0.87 * die
        hit += impact
        const q = m.nodes[2]
        spider.pin(i, q.x, q.z, smooth(-1.29, -0.99, age) * (1 - die), t)
      }
      if (age >= 0 && age < 0.28 && !reduced)
        pipe.focusImpact(m.x - f.ox, i === 2 ? 1.38 : 0.41, m.z - f.oz, age, i === 2 ? 0.26 : 0.14, false)
    }
    // Reel the spider into the actual blade after the silk breaks.
    x = lerp(x, boss.tip.x + f.ox, die)
    z = lerp(z, boss.tip.z + f.oz, die)
    y = lerp(y, boss.tip.y, die)
    const tight = smooth(3.25, 4.37, t) - smooth(4.59, 4.99, t)
    spider.pose(x, y, z, yaw, pitch, bank, size, fold, hit, t)
    spider.studs.visible = spider.studs.count > 0
    if (size > 0.001) {
      const tip = boss.tip,
        h = boss.hand
      cord(
        tip.x + f.ox,
        tip.y,
        tip.z + f.oz,
        x - sin(yaw) * size,
        y + 0.66 * size,
        z - cos(yaw) * size,
        0.027 * size,
        0,
        true,
      )
      if (tight > 0.001)
        cord(h.x + f.ox, h.y, h.z + f.oz, x + 0.41 * C, y + 0.32, z - 0.41 * S, 0.021 * tight, 0, true)
      for (let j = 0; j < spider.studs.count; j++) {
        const q = j === 2 ? last.nodes[2] : a.marks[j]
        const taut = smooth(
          q === first ? 1.71 : q === second ? 3 : 3.29,
          q === first ? 2.05 : q === second ? 3.33 : 3.62,
          t,
        )
        if (taut > 0) cord(q.x, 0.85 * size, q.z, x, y, z, 0.036 * taut * size, 0, true)
      }
    }
    web(f, x, y, z, reduced)
  }
}
