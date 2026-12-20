import * as T from 'three'
import { craft } from './craft.js'
const { sin, cos, PI, abs, min, max } = Math
const coal = 0x231832,
  boots = 0x382037,
  lace = 0xffe5b9,
  gold = 0xe99b42,
  skin = 0xffc5a4
const dyes = [0x39868e, 0x675689, 0x97384e, 0x37527b, 0x9b603a, 0x538075, 0x693359]
function tailor() {
  const kit = craft()
  const oval = (x, y, z, w, h, d, c, tilt = 0) =>
    kit.put(new T.SphereGeometry(1, 10, 7).scale(w, h, d), c, x, y, z, 0, 0, tilt)
  const form = (points, c, z = 1) =>
    kit.put(
      new T.LatheGeometry(
        points.map(([y, x]) => new T.Vector2(x, y)),
        20,
      ).scale(1, 1, z),
      c,
      0,
      0,
      0,
    )
  return { ...kit, oval, form }
}
// Narrow, curved locks of hair. The convex ridge catches the key light
// independently from the rest of the hairstyle as someone turns.
function lock(put, colour, width, start, mid, tip) {
  const path = new T.QuadraticBezierCurve3(...[start, mid, tip].map((p) => new T.Vector3(...p)))
  const pos = [],
    index = [],
    up = new T.Vector3(),
    side = new T.Vector3()
  for (let i = 0; i <= 6; i++) {
    const t = i / 6,
      p = path.getPoint(t),
      r = width * (0.7 + 0.55 * sin(PI * t)) * Math.sqrt(1.001 - t)
    up.set(p.x, p.y - 0.146, p.z - 0.013).normalize()
    side.crossVectors(up, path.getTangent(t)).normalize()
    for (const j of [-1, 0, 1]) {
      const q = p
        .clone()
        .addScaledVector(side, j * r)
        .addScaledVector(up, (j === 0 ? 0.42 : -0.18) * r)
      pos.push(q.x, q.y, q.z)
    }
    if (i > 0) for (let k = i * 3; k < i * 3 + 2; k++) index.push(k - 3, k - 2, k, k, k - 2, k + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  put(g, colour, 0, 0, 0)
}
function eyes() {
  const { oval, rod, merge } = tailor()
  for (const s of [-1, 1]) {
    const x = s * 0.057
    oval(x, 0, 0, 0.036, 0.026, 0.014, 0xfff7ed, s * 0.13)
    oval(x, 0, 0.01, 0.023, 0.027, 0.01, 0x372038)
    oval(x, -0.004, 0.015, 0.0195, 0.021, 0.008, 0x9c532c)
    oval(x, 0.003, 0.018, 0.013, 0.019, 0.006, 0x241631)
    oval(x - 0.007, 0.012, 0.023, 0.0075, 0.0075, 0.002, 0xffffff)
    oval(x + 0.008, -0.011, 0.022, 0.004, 0.004, 0.002, 0xffd594)
    rod(x - s * 0.031, 0.012, 0.011, x - s * 0.011, 0.024, 0.016, 0.0045, coal)
    rod(x - s * 0.011, 0.024, 0.016, x + s * 0.017, 0.024, 0.015, 0.005, coal)
    rod(x + s * 0.017, 0.024, 0.015, x + s * 0.04, 0.011, -0.001, 0.0045, coal)
    rod(x + s * 0.02, 0.021, 0.013, x + s * 0.042, 0.027, -0.005, 0.0035, coal)
  }
  return merge()
}
function lips() {
  const { oval, merge } = tailor()
  oval(0, 0, 0, 0.027, 0.025, 0.009, 0x491729)
  oval(0, -0.009, 0.005, 0.019, 0.011, 0.005, 0xcb5763)
  oval(0, 0.014, 0.005, 0.02, 0.005, 0.004, 0xffdfcb)
  return merge()
}
function portrait(i, alarmed = false) {
  const { oval, form, put, gem, merge, rod } = tailor()
  const hair = [0x582330, 0x312034, 0x9b5337][i]
  const streak = [0x802f3b, 0x46304b, 0xb36337][i]
  // Contour the cheeks and chin, with blush and cool shadow at the hairline.
  const face = new T.LatheGeometry(
    [
      [-0.024, 0.002],
      [-0.015, 0.049],
      [0.015, 0.091],
      [0.046, 0.119],
      [0.079, 0.135],
      [0.117, 0.142],
      [0.161, 0.141],
      [0.202, 0.137],
      [0.246, 0.128],
      [0.301, 0.068],
      [0.31, 0],
    ].map(([y, r]) => new T.Vector2(r, y)),
    28,
  )
  put(face, [0xffc6a9, 0xe69e7c, 0xffcfac][i], 0, 0, 0.027)
  const { position, color } = face.attributes
  const point = new T.Color(),
    rose = new T.Color(0xf4817c)
  for (let k = 0; k < position.count; k++) {
    const x = abs(position.getX(k)),
      y = position.getY(k)
    point
      .fromBufferAttribute(color, k)
      .lerp(rose, Math.exp(-(((x - 0.09) / 0.047) ** 2 + ((y - 0.082) / 0.026) ** 2)) * 0.81)
    point.multiplyScalar(1 - min(0.34, max(0, y - 0.16) * 5.7))
    color.setXYZ(k, point.r, point.g, point.b)
  }
  oval(0, 0.19, -0.018, 0.162, 0.174, 0.158, hair)
  oval(0, 0.262, 0.097, 0.154, 0.054, 0.071, hair, -0.18)
  for (let j = -3; j <= 3; j++) {
    const x = j * 0.035
    lock(
      put,
      j % 3 === 0 ? streak : hair,
      0.035,
      [x + 0.018, 0.291, 0.118],
      [x + 0.011, 0.23, 0.209 - abs(x) * 0.43],
      [x - 0.047, 0.19 + 0.012 * sin(j * 2 + i), 0.174 - abs(x - 0.047) * 0.44],
    )
  }
  for (const s of [-1, 1]) {
    oval(0.138 * s, 0.161, -0.016, 0.038, 0.112, 0.081, hair, 0.12 * s)
    for (let j = 0; j < 4; j++) {
      const a = j * 0.64 + 0.82
      lock(
        put,
        j % 2 ? streak : hair,
        0.049,
        [s * 0.12 * sin(a), 0.272, 0.127 * cos(a)],
        [s * 0.209 * sin(a), 0.13, 0.232 * cos(a) - 0.016],
        [s * 0.133 * sin(a), 0.027 - 0.029 * cos(j + i), 0.147 * cos(a) - 0.019],
      )
    }
    rod(s * 0.027, alarmed ? 0.197 : 0.18, 0.17, s * 0.062, alarmed ? 0.184 : 0.182, 0.16, 0.006, hair)
    rod(s * 0.062, alarmed ? 0.184 : 0.182, 0.16, s * 0.093, 0.173, 0.134, 0.004, hair)
    oval(s * 0.144, 0.108, 0.022, 0.025, 0.039, 0.018, skin)
    if (i !== 1) {
      lock(
        put,
        hair,
        0.032,
        [s * 0.1, 0.233, 0.105],
        [s * 0.152, 0.122, 0.086],
        [s * 0.124, -0.026, 0.11],
      )
      rod(s * 0.152, 0.095, 0.054, s * 0.154, 0.035, 0.069, 0.006, gold)
      gem(0.154 * s, 0.027, 0.07, 0.017, 0.033, 0.016, gold)
    }
  }
  oval(0, 0.099, 0.166, 0.011, 0.016, 0.01, skin)
  if (i === 0) {
    oval(0, 0.13, -0.181, 0.115, 0.124, 0.1, hair)
    oval(0, 0.306, -0.048, 0.212, 0.113, 0.205, 0x692349)
    form(
      [
        [0.271, 0.006],
        [0.265, 0.286],
        [0.281, 0.278],
        [0.298, 0.172],
      ],
      coal,
    )
    form(
      [
        [0.293, 0.196],
        [0.331, 0.188],
      ],
      gold,
    )
    for (let j = 0; j < 3; j++)
      oval(-0.162, 0.3 + 0.021 * j, 0.102 - j * 0.032, 0.056, 0.038, 0.044, j === 1 ? 0xec5346 : lace)
  } else if (i === 1) {
    form(
      [
        [0.255, 0.266],
        [0.277, 0.262],
        [0.28, 0.165],
        [0.435, 0.177],
        [0.45, 0.01],
      ],
      0x202238,
    )
    form(
      [
        [0.284, 0.172],
        [0.321, 0.171],
      ],
      0xad4c36,
    )
    for (const s of [-1, 1]) oval(0.037 * s, 0.079, 0.164, 0.038, 0.012, 0.016, hair, -s * 0.22)
  } else {
    oval(0.072, 0.075, -0.164, 0.16, 0.224, 0.129, hair, -0.24)
    form(
      [
        [0.245, 0.191],
        [0.292, 0.2],
        [0.32, 0.152],
      ],
      0x347475,
    )
    oval(0.063, 0.321, -0.023, 0.174, 0.073, 0.176, 0x277477, 0.21)
    gem(0.146, 0.281, 0.111, 0.035, 0.061, 0.024, gold)
  }
  return merge()
}
function garment(type) {
  const { form, oval, gem, rod, box, ring, merge } = tailor()
  if (type === 'coat') {
    form(
      [
        [-0.19, 0.201],
        [-0.168, 0.209],
        [0.09, 0.141],
        [0.226, 0.165],
        [0.393, 0.214],
        [0.482, 0.177],
        [0.501, 0.086],
        [0.504, 0.0],
      ],
      0xffffff,
      0.75,
    )
    form(
      [
        [-0.19, 0.211],
        [-0.158, 0.216],
      ],
      0xd4baa9,
      0.76,
    )
  } else if (type === 'trim') {
    form(
      [
        [0.462, 0.146],
        [0.501, 0.128],
        [0.529, 0.105],
        [0.535, 0.04],
      ],
      lace,
      0.86,
    )
    form(
      [
        [0.471, 0.084],
        [0.602, 0.072],
      ],
      skin,
    )
    form(
      [
        [0.076, 0.156],
        [0.138, 0.155],
      ],
      boots,
      0.84,
    )
    box(0, 0.11, 0.135, 0.082, 0.054, 0.015, gold)
    for (const s of [-1, 1]) {
      rod(0.14 * s, 0.465, 0.11, 0.015 * s, 0.267, 0.147, 0.02, lace)
      rod(0.14 * s, 0.48, 0.092, 0.01 * s, 0.38, 0.177, 0.017, gold)
      oval(0.173 * s, 0.464, 0.017, 0.106, 0.048, 0.102, 0x473048, s * 0.025)
      oval(0.177 * s, 0.46, 0.023, 0.105, 0.02, 0.104, gold)
      oval(0.18 * s, 0.478, 0.037, 0.09, 0.023, 0.09, 0x754139)
      gem(0.18 * s, 0.48, 0.121, 0.029, 0.028, 0.013, gold)
      for (let j = 0; j < 6; j++) {
        const a = 0.25 + j * 0.45,
          x = s * (0.174 + 0.097 * sin(a)),
          z = 0.032 + 0.096 * cos(a)
        rod(x, 0.455, z, x * 1.047, 0.401 - 0.018 * sin(a), z, 0.0077, gold)
      }
      rod(0.1 * s, 0.485, 0.119, 0.015 * s, 0.306, 0.161, 0.024, coal)
      rod(0.12 * s, 0.484, 0.124, 0.029 * s, 0.306, 0.17, 0.006, gold)
      rod(0.161 * s, 0.434, 0.126, 0.099 * s, 0.351, 0.158, 0.005, gold)
      rod(0.099 * s, 0.351, 0.158, 0.022 * s, 0.355, 0.189, 0.005, gold)
      rod(s * 0.033, 0.088, 0.118, s * 0.047, -0.165, 0.156, 0.009, boots)
      rod(s * 0.044, 0.088, 0.115, s * 0.058, -0.165, 0.155, 0.004, gold)
    }
    gem(0, 0.386, 0.199, 0.036, 0.057, 0.026, gold)
    gem(0, 0.386, 0.208, 0.026, 0.044, 0.026, 0xb1224d)
    box(0, 0.11, 0.145, 0.054, 0.03, 0.009, boots)
    gem(0, 0.11, 0.152, 0.018, 0.024, 0.012, gold)
    ring(0, 0.245, -0.199, 0.069, 0.005, gold)
    gem(0, 0.245, -0.2, 0.04, 0.088, 0.009, gold)
    for (let j = 0; j < 3; j++) oval(0, 0.197 + j * 0.058, 0.131 + j * 0.014, 0.014, 0.014, 0.012, gold)
    oval(0, 0.236, -0.13, 0.182, 0.174, 0.066, coal)
    box(-0.175, 0.051, 0.015, 0.094, 0.146, 0.153, boots)
    box(-0.187, 0.083, 0.019, 0.091, 0.023, 0.153, gold)
  } else if (type === 'sleeve') {
    form(
      [
        [-0.315, 0.053],
        [-0.26, 0.062],
        [-0.225, 0.069],
        [-0.207, 0.066],
        [-0.094, 0.078],
        [-0.036, 0.087],
        [0.034, 0.061],
        [0.05, 0.005],
      ],
      0xffffff,
    )
  } else if (type === 'glove') {
    form(
      [
        [-0.293, 0.052],
        [-0.258, 0.05],
        [-0.207, 0.067],
        [0, 0.059],
      ],
      coal,
    )
    form(
      [
        [-0.225, 0.064],
        [-0.194, 0.067],
      ],
      gold,
    )
    oval(0, -0.302, 0.008, 0.044, 0.073, 0.052, skin)
    oval(0, -0.3, 0.055, 0.021, 0.046, 0.025, skin, 0.145)
    oval(0, -0.008, 0, 0.059, 0.052, 0.06, coal)
  } else if (type === 'leg') {
    form(
      [
        [-0.399, 0.072],
        [-0.34, 0.068],
        [-0.162, 0.086],
        [0.022, 0.093],
      ],
      0x312b49,
    )
  } else {
    form(
      [
        [-0.39, 0.056],
        [-0.31, 0.062],
        [-0.16, 0.073],
        [-0.058, 0.08],
        [0.04, 0.071],
      ],
      boots,
    )
    form(
      [
        [-0.104, 0.081],
        [-0.083, 0.082],
      ],
      gold,
    )
    oval(0, -0.38, 0.051, 0.074, 0.065, 0.14, boots)
    oval(0, -0.427, 0.05, 0.076, 0.025, 0.14, coal)
  }
  return merge()
}
export function crowd(scene, c) {
  const people = c.locals
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.73, side: T.DoubleSide })
  const batches = []
  const batch = (g) => {
    const m = new T.InstancedMesh(g, mat, people.length * 2)
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    m.count = 0
    scene.add(m)
    batches.push(m)
    return m
  }
  const eyesBatch = batch(eyes()),
    mouthBatch = batch(lips())
  const heads = [0, 1, 2, 3, 4, 5].map((i) => batch(portrait(i % 3, i >= 3)))
  const [coat, trim, sleeve, glove, leg, boot] = ['coat', 'trim', 'sleeve', 'glove', 'leg', 'boot'].map(
    (k) => batch(garment(k)),
  )
  for (const p of people) {
    p.face = ['nana', 'atsushi', 'fuuka'].indexOf(p.actor)
    p.tint = new T.Color(dyes[(Math.floor(p.u * 3.71) + p.id * 3 + p.style + p.face) % dyes.length])
  }
  const root = new T.Object3D(),
    bone = new T.Object3D(),
    child = new T.Object3D(),
    feature = new T.Object3D()
  child.add(feature)
  root.add(bone)
  bone.add(child)
  const put = (m, b, tint) => {
    if (tint) m.setColorAt(m.count, tint)
    m.setMatrixAt(m.count++, b.matrixWorld)
  }
  const scar = new T.Color(0xbfffff),
    dye = new T.Color()
  function update() {
    for (const m of batches) m.count = 0
    for (const p of people) {
      if (p.pos.distanceToSquared(c.feet) > 48 ** 2) continue
      const fear = p.fear > 0,
        falling = p.dead ? min(1, (c.time - p.downAt) * 3) : 0
      const recoil = fear ? min(1, p.pause * 6) : 0
      const rise = p.risen ? max(0, 1 - (c.time - p.risen) / 1.14) : 0
      const swing = sin(p.phase) * min(1, p.speed * 0.64) * (fear ? 0.9 : 0.49)
      if (p.dead) {
        root.position.copy(p.pos)
        root.quaternion.copy(p.body.rotation())
      } else {
        root.position.copy(p.pos)
        root.position.y = p.scale * (0.861 + 0.018 * cos(p.phase * 2) - 0.08 * recoil - 0.29 * rise)
        root.rotation.set(0, p.yaw, 0)
      }
      root.scale.set(p.scale * (p.face === 1 ? 1.12 : 1), p.scale, p.scale)
      root.updateMatrixWorld()
      dye.copy(p.tint).lerp(scar, rise)
      const lean = p.dead ? 0.17 : 0.04 + (fear ? 0.24 : 0) + 0.37 * recoil + 0.66 * rise
      bone.position.set(0, 0, 0)
      bone.rotation.set(lean, -0.132 * swing, 0.024 * sin(p.phase))
      bone.updateMatrixWorld()
      put(coat, bone, dye)
      put(trim, bone)
      child.position.set(0, 0.572, 0.018)
      child.rotation.set(-lean * 0.74, fear ? sin(c.time * 5) * 0.42 : 0.22 * sin(p.phase * 0.24), 0)
      child.updateMatrixWorld()
      put(heads[p.face + (fear ? 3 : 0)], child)
      const blink = (c.time + 0.627 * p.id) % (2.9 + 0.03 * (p.id % 17))
      const open = p.dead ? 0.055 : max(0.055, min(1, abs(blink - 0.09) * 12))
      feature.position.set(0, 0.129, 0.155)
      feature.scale.set(1, open * (fear ? 1.17 : 1), 1)
      feature.updateMatrixWorld()
      put(eyesBatch, feature)
      const line = p.speech
      const level = line
        ? line.levels[Math.floor((line.source.context.currentTime - line.start) * line.rate * 60)] || 0
        : 0
      const jaw = (fear ? 0.32 : 0.11) + level * 0.93
      feature.position.set(0, 0.062 - jaw * 0.009, 0.156 - jaw * 0.003)
      feature.scale.set(0.88 + level * 0.22, jaw, 1)
      feature.updateMatrixWorld()
      put(mouthBatch, feature)
      for (const s of [-1, 1]) {
        const flex =
          falling * (0.41 + 0.19 * s) +
          recoil * 0.58 +
          max(0, s * cos(p.phase)) * (fear ? 1.14 : 0.48) * min(1, p.speed)
        bone.position.set(0.091 * s, 0, 0)
        bone.rotation.set(s * swing - 0.46 * flex - 0.75 * rise, 0, s * (0.035 + falling * 0.22))
        bone.updateMatrixWorld()
        put(leg, bone)
        child.position.set(0, -0.388, 0)
        child.rotation.set(flex + rise * 1.43, 0, 0)
        child.updateMatrixWorld()
        put(boot, child)
        bone.position.set(0.202 * s, 0.433, 0.438 * sin(lean))
        bone.rotation.set(
          -s * swing - 0.12 - 0.87 * recoil + 0.23 * falling,
          0,
          s * (0.12 + 0.42 * recoil + falling * 1.14),
        )
        bone.updateMatrixWorld()
        put(sleeve, bone, dye)
        child.position.set(0, -0.285, 0)
        child.rotation.set(-0.26 - (fear ? 1.04 : 0) - 0.8 * recoil, -s * 0.25, -s * 0.13)
        child.updateMatrixWorld()
        put(glove, child)
      }
    }
    for (const m of batches) {
      m.visible = m.count > 0
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
  return { update, scare: (pos, r, why) => c.residents.panic(pos, r, why) }
}
