import * as T from 'three'
import { V, TAU, sin, cos, surface, buffer, mesh, fit, paint, rng } from './mesh'
import { clamp, smooth } from './combat'

function mosaic() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 3072
  let c = canvas.getContext('2d')
  c.translate(1536, 1536)
  c.scale(126, 126)
  const brass = '#b68749',
    lemon = '#ffdb81',
    teal = '#306d79',
    slate = '#3a5967',
    cream = '#fff1c6'
  function line(d, w, col, fill) {
    c.lineJoin = 'round'
    c.lineWidth = w
    c.strokeStyle = col
    const path = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(path)
    }
    c.stroke(path)
  }
  function ring(r, w, col) {
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.lineWidth = w
    c.strokeStyle = col
    c.stroke()
  }
  function repeat(n, cb) {
    c.save()
    for (let i = 0; i < n; i++) {
      cb(i)
      c.rotate(TAU / n)
    }
    c.restore()
  }
  for (let [r, w] of [
    [1.44, 0.18],
    [5.28, 0.37],
    [9.79, 0.2],
    [11.22, 0.35],
  ]) {
    ring(r, w + 0.16, slate)
    ring(r, w + 0.113, brass)
    ring(r, w + 0.055, lemon)
    ring(r, w, teal)
    ring(r - 0.2 - w * 0.5, 0.037, brass)
    ring(r + 0.2 + w * 0.5, 0.022, brass)
  }
  ring(1.21, 0.14, teal)
  repeat(12, () => {
    line('M0 1.68 C.2 2.42 1.48 2.97 0 4.98 C-1.48 2.97 -.2 2.42 0 1.68Z', 0.036, brass, '#5996a033')
    line('M0 1.81 C.2 2.54 1.24 3.02 0 4.78 C-1.24 3.02 -.2 2.54 0 1.81Z', 0.02, cream)
    line('M0 2.29 L.215 3.26 L0 4.57 L-.215 3.26 Z', 0.032, brass, '#386d781f')
    line('M0 2.87 L.105 3.28 L0 3.86 L-.105 3.28 Z', 0.023, lemon, teal)
    c.rotate(Math.PI / 12)
    line(
      'M0 2.35 Q.08 3.68 .77 4.14 Q.25 4.29 0 4.98 Q-.25 4.29 -.77 4.14 Q-.08 3.68 0 2.35Z',
      0.028,
      brass,
      '#fff1c85a',
    )
    line('M0 3.75 L.29 4.16 L0 4.69 L-.29 4.16Z', 0.023, lemon, brass)
    line('M0 5.61 L.64 6.1 Q.35 6.32 0 7.52 Q-.35 6.32 -.64 6.1Z', 0.052, brass, '#fff3cb55')
    line('M0 5.75 L.42 6.1 Q.14 6.25 0 7.12 Q-.14 6.25 -.42 6.1Z', 0.024, lemon, teal)
    line('M0 5.9 L.15 6.1 L0 6.75 L-.15 6.1Z', 0.01, cream, brass)
  })
  repeat(96, () => {
    line('M-.16 5.275 L0 5.40 L.16 5.275 L0 5.15Z', 0.015, lemon, brass)
    line('M-.28 11.22 L0 11.37 L.28 11.22 L0 11.07Z', 0.021, lemon, brass)
  })
  repeat(36, () => {
    line('M0 10.02 L.74 10.53 L0 10.86 L-.74 10.53Z', 0.024, brass, '#45657238')
    line('M0 10.19 L.46 10.53 L0 10.75 L-.46 10.53Z', 0.03, brass, cream)
  })
  repeat(8, () => {
    line('M0 8.34 Q.12 9.15 .58 9.45 L0 9.41 L-.58 9.45 Q-.12 9.15 0 8.34Z', 0.028, brass, teal)
    line('M0 9.24 L0 8.81', 0.044, lemon)
  })
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}
function floor(scene, stone) {
  stone.wrapS = stone.wrapT = T.RepeatWrapping
  stone.colorSpace = T.SRGBColorSpace
  stone.anisotropy = 8
  const mat = new T.MeshLambertMaterial({ map: stone, side: T.DoubleSide })
  const inlay = mosaic()
  const contact = { value: new T.Vector3() }
  scene.userData.contact = contact
  mat.onBeforeCompile = (s) => {
    s.uniforms.inlay = { value: inlay }
    s.uniforms.contact = contact
    s.fragmentShader =
      'uniform vec3 contact; uniform sampler2D inlay;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
    #include <map_fragment>
    vec4 ink=texture2D(inlay,(vMapUv-.5)*.25+.5);
    vec2 p=(vMapUv-.5)*6.10;
    float d=length(p);
    vec3 slab=diffuseColor.rgb*mix(vec3(.86,.95,1.08),vec3(.55,.71,.82),smoothstep(4.87,5.10,d)*(1.-smoothstep(9.65,9.82,d)));
    slab*=.90+.10*sin(dot(p,vec2(.59,-.73))+sin(p.y*1.4));
    diffuseColor.rgb=mix(slab,ink.rgb*(.68+diffuseColor.rgb*.45),ink.a);
    vec2 st=p-contact.xz;
    float ao=.54*exp(-5.6*d*d)+.19*exp(-.88*d*d)+(.41*exp(-dot(st,st)*6.7)+.16*exp(-dot(st,st)*1.75))/(1.+contact.y*4.);
    diffuseColor.rgb*=1.-ao;
    diffuseColor.rgb*=1.-.25*smoothstep(11.,12.1,d);`,
      )
  }
  let ground = mesh(
    surface(192, 1, (u, v) => {
      let a = u * TAU
      return [12.18 * v * cos(a), 0, 12.18 * v * sin(a)]
    }),
    mat,
    scene,
  )
  let { position, uv } = ground.geometry.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) / 6.1 + 0.5, position.getZ(i) / 6.1 + 0.5)
  ground.receiveShadow = true
}
// Decorative stonework, boughs and foliage are batched into vertex-colored meshes.
class Brush {
  constructor() {
    this.p = []
    this.i = []
    this.c = []
  }
  v(x, y, z, color) {
    this.p.push(x, y, z)
    this.c.push(color.r, color.g, color.b)
    return this.p.length / 3 - 1
  }
  ring(x, z, rows, n = 10, start = 0, len = TAU) {
    rows.forEach(([r, y, col], j) => {
      const c = new T.Color(col)
      for (let i = 0; i <= n; i++) {
        let a = start + (len * i) / n,
          k = this.v(x + r * cos(a), y, z + r * sin(a), c)
        if (i && j) this.i.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
      }
    })
  }
  branch(pts, rad) {
    const N = 7,
      curve = new T.CatmullRomCurve3(pts),
      f = curve.computeFrenetFrames(10, false)
    for (let i = 0; i <= 10; i++) {
      let p = curve.getPointAt(i / 10),
        r = rad * (1 - (0.91 * i) / 10)
      for (let j = 0; j <= N; j++) {
        let a = (j / N) * TAU,
          v = p
            .clone()
            .addScaledVector(f.normals[i], r * cos(a))
            .addScaledVector(f.binormals[i], r * sin(a))
        let k = this.v(v.x, v.y, v.z, new T.Color(j % 2 ? 0x643b30 : 0x4e3040))
        if (i && j) this.i.push(k - N - 2, k - 1, k, k - N - 2, k, k - N - 1)
      }
    }
  }
  leaf(x, y, z, a, w, h, l, c) {
    let dx = cos(a),
      dz = sin(a)
    let k = this.v(x, y, z, c.clone().multiplyScalar(0.57))
    this.v(x + dx * w + dz * l * 0.36, y + h * 0.45, z + dz * w - dx * l * 0.36, c)
    this.v(x + dz * l * 0.53, y + h * 0.61 + 0.22 * w, z - dx * l * 0.53, c)
    this.v(x - dx * w + dz * l * 0.36, y + h * 0.45, z - dz * w - dx * l * 0.36, c)
    this.v(x + dz * l, y + h, z - dx * l, c)
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 2, k + 1, k + 4, k + 2, k + 4, k + 3)
  }
  finish(scene, shadow = true) {
    const m = mesh(
      buffer(this.p, this.i, null, this.c),
      new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
      scene,
    )
    m.castShadow = shadow
    m.receiveShadow = true
    return m
  }
}
function garden(scene) {
  const r = rng(5722),
    b = new Brush(),
    leaves = new Brush(),
    crown = new Brush()
  const gold = 0xe9b15e,
    dark = 0x234561,
    jade = 0x42727c,
    cream = 0xffebc2
  b.ring(
    0,
    0,
    [
      [10.9, -1.9, dark],
      [11.45, -1.3, jade],
      [11.8, -1.22, gold],
      [11.85, -0.55, dark],
      [12.2, -0.43, cream],
      [12.28, -0.18, gold],
      [12.18, 0, cream],
      [11.8, 0, cream],
    ],
    144,
  )
  for (let i = 0; i < 36; i++) {
    let a = (i * TAU) / 36,
      x = 11.85 * cos(a),
      z = 11.85 * sin(a)
    if (i % 9 === 0) continue
    b.ring(
      x,
      z,
      [
        [0.24, -0.01, cream],
        [0.26, 0.07, gold],
        [0.17, 0.15, dark],
        [0.13, 0.53, jade],
        [0.17, 0.6, gold],
        [0.22, 0.63, cream],
        [0.19, 0.7, cream],
        [0.11, 0.71, gold],
        [0.1, 0.8, jade],
        [0, 0.93, gold],
      ],
      8,
    )
    if (i % 9 !== 8)
      for (let y of [0.21, 0.47])
        b.ring(
          0,
          0,
          [
            [11.75, y - 0.06, dark],
            [11.96, y - 0.06, jade],
            [11.96, y + 0.025, gold],
            [11.75, y + 0.025, cream],
            [11.75, y - 0.06, jade],
          ],
          6,
          a,
          TAU / 36,
        )
    if (i % 3 === 1 || i % 3 === 2) {
      for (let j = 0; j < 180; j++) {
        let t = a + (r() - 0.5) * 0.24,
          rad = 11.13 + r() * 1.0,
          X = rad * cos(t),
          Z = rad * sin(t),
          h = 0.06 + r() ** 2 * 0.39
        leaves.leaf(
          X,
          0.003,
          Z,
          r() * TAU,
          0.01 + r() * 0.04,
          h,
          0.055 + r() * 0.2,
          new T.Color().setHSL(0.15 + r() * 0.115, 0.55 + r() * 0.22, 0.18 + r() * 0.28),
        )
        if (j % 8 === 0) {
          const color = new T.Color(j % 3 === 0 ? 0xff8a2c : 0xffefd8)
          for (let l = 0; l < 5; l++) leaves.leaf(X, h, Z, (l * TAU) / 5, 0.035, 0.06, 0.07, color)
        }
      }
    }
  }
  function tree(a, H) {
    const base = new V(cos(a) * 12.56, -0.45, sin(a) * 12.56)
    const f = (x, y, z) => new V(x * H, y * H, z * H).add(base)
    b.branch([base, f(0.04, 0.28, 0), f(-0.075, 0.53, 0), f(0.05, 0.79, 0.03), f(0.09, 1, 0)], 0.062 * H)
    for (let j = 0; j < 16; j++) {
      let t = j * 2.41,
        h = 0.39 + j * 0.033,
        span = (1.35 - h) * (0.35 + r() * 0.25)
      let dx = cos(t) * span,
        dz = sin(t) * span
      const tip = f(dx, h + 0.2 + r() * 0.06, dz)
      b.branch(
        [f(-0.018, h, 0), f(dx * 0.55, h + 0.12, dz * 0.38), f(dx * 0.89, h + 0.13, dz * 0.7), tip],
        0.024 * H,
      )
      for (let cluster = 0; cluster < 6; cluster++) {
        let x = tip.x + (r() - 0.5) * H * 0.32,
          y = tip.y + (r() - 0.5) * H * 0.13,
          z = tip.z + (r() - 0.5) * H * 0.32
        let rad = (0.085 + 0.09 * r()) * H
        let color = new T.Color().setHSL(0.995 + r() * 0.068, 0.91, 0.32 + r() * 0.17)
        for (let l = 0; l < 98; l++) {
          let phi = r() * TAU,
            u = Math.sqrt(r()),
            top = 1 - u * u
          const col = color
            .clone()
            .lerp(new T.Color(0xffad37), Math.min(0.95, top * 0.36 + r() * 0.21 + (h - 0.5) * 0.48))
          const size = H * (0.015 + r() * 0.04)
          crown.leaf(
            x + cos(phi) * u * rad,
            y + top * 0.35 * rad + r() * 0.29,
            z + sin(phi) * u * rad,
            r() * TAU,
            size,
            (r() - 0.45) * 0.34,
            size * 2,
            col,
          )
        }
      }
    }
  }
  for (const [a, h] of [
    [-2.4, 6.1],
    [-0.75, 5.4],
    [0.5, 5.6],
    [2.39, 6.7],
    [3.04, 4.8],
  ])
    tree(a, h)
  for (let i = 0; i < 575; i++) {
    const a = r() * TAU,
      rad = 1.1 + Math.sqrt(r()) * 10.78
    leaves.leaf(
      cos(a) * rad,
      0.011,
      sin(a) * rad,
      r() * TAU,
      0.016 + r() * 0.032,
      0.013,
      0.05 + r() * 0.104,
      new T.Color([0xab431b, 0xff8632, 0xffbe3b, 0xc82d17][i % 4]),
    )
  }
  const trees = b.finish(scene)
  leaves.finish(scene, false)
  const canopy = crown.finish(scene)
  canopy.material.emissive.set(0x671605)
  return { canopy, trees }
}
export function makeWorld(scene, assets) {
  const { stone, sky, gate, island } = assets
  sky.mapping = T.EquirectangularReflectionMapping
  sky.colorSpace = T.SRGBColorSpace
  scene.background = sky
  scene.backgroundRotation.y = 1.77
  scene.fog = new T.FogExp2(0xc5e4ff, 0.013)
  const sun = new T.DirectionalLight(0xffedd7, 2.73)
  sun.position.set(-9, 12, 5)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.2, far: 39 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.021
  sun.shadow.bias = -0.00026
  scene.add(sun, new T.HemisphereLight(0xf3f7ff, 0xdcc4c0, 1.49))
  floor(scene, stone)
  const { canopy, trees } = garden(scene)
  const portal = fit(gate.scene, 6.8)
  paint(portal, 1.04)
  portal.position.z = -13.45
  scene.add(portal)
  const other = portal.clone()
  other.rotation.y = Math.PI
  other.position.z = 13.2
  scene.add(other)
  const rock = fit(island.scene, 1)
  paint(rock, 1.16)
  rock.traverse((m) => {
    m.castShadow = false
    m.receiveShadow = false
    m.frustumCulled = true
  })
  const islands = []
  for (let [x, y, z, h, rot] of [
    [-22, -14, -33, 28, 0.37],
    [19, -11, -28, 26, -0.63],
    [7, -12, -61, 23, 1.9],
    [-42, -19, 1, 40, 1.48],
    [37, -22, 6, 41, 3.8],
    [-23, -17, 39, 35, 2.7],
    [13, -7, 30, 13, 3],
    [-4, -8, 68, 18, 6],
    [44, -9, -34, 21, 5],
    [-6, -4.0, -35, 8.4, -2],
  ]) {
    let obj = rock.clone()
    y += h * 0.48
    obj.position.set(x, y, z)
    obj.scale.multiplyScalar(h)
    obj.rotation.y = rot
    scene.add(obj)
    islands.push([obj, y])
  }
  // Dissolve foreground tree and gate fragments as the orbit camera crosses the bound.
  for (const m of scene.children) {
    if (m === portal || m === other || (m.isMesh && m.material.vertexColors)) {
      m.traverse((o) => {
        if (!o.isMesh || o.material.userData.cull) return
        const mat = o.material
        mat.userData.cull = true
        const original = mat.onBeforeCompile,
          cache = mat.customProgramCacheKey()
        mat.customProgramCacheKey = () => cache + 'garden'
        mat.onBeforeCompile = (s, r) => {
          original.call(mat, s, r)
          s.fragmentShader = s.fragmentShader.replace(
            'void main() {',
            'void main() { if (vViewPosition.z < 5.2) discard;',
          )
        }
      })
    }
  }
  const leaf = surface(5, 2, (u, v) => [
    (v - 0.5) * sin(u * Math.PI) * 0.099,
    (v - 0.5) ** 2 * 0.056 + 0.018 * sin(u * TAU),
    u * 0.158,
  ])
  const drifting = new T.InstancedMesh(leaf, new T.MeshLambertMaterial({ side: T.DoubleSide }), 175)
  const m = new T.Object3D(),
    rand = rng(442),
    data = []
  for (let i = 0; i < drifting.count; i++) {
    drifting.setColorAt(i, new T.Color([0xffd250, 0xf06020, 0xf8330a, 0xfff2cb][i % 4]))
    data.push([rand() * 30, rand() * 9, rand() * 27 - 14, rand() + 0.45])
  }
  // Let a falling leaf slip out of focus before it crosses the lens.
  drifting.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       transformed *= smoothstep(.69, 1.77, -(modelViewMatrix * instanceMatrix[3]).z);`,
    )
  }
  drifting.frustumCulled = false
  scene.add(drifting)
  const birds = new Brush()
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1,
      col = new T.Color(0x546589)
    const k = birds.v(0, 0, 0.26, col)
    birds.v(0.34 * s, 0.12, 0, col)
    birds.v(0.85 * s, 0.1, -0.2, col)
    birds.v(0.35 * s, 0.047, -0.16, col)
    birds.v(0, 0, -0.17, col)
    birds.i.push(k, k + 1, k + 3, k + 1, k + 2, k + 3, k, k + 3, k + 4)
  }
  const flock = birds.finish(scene, false)
  const cranes = Array.from({ length: 16 }, () => {
    let c = flock.clone()
    scene.add(c)
    return c
  })
  flock.visible = false
  return (t, submerged = false) => {
    drifting.visible = canopy.visible = trees.visible = portal.visible = other.visible = !submerged
    data.forEach(([x, y, z, s], i) => {
      m.position.set(
        ((x + t * (0.86 + 0.68 * s)) % 30) - 15,
        (y + 9 - ((t * (0.42 + s * 0.31)) % 9)) % 9,
        z + sin(x + t * 1.26) * 1.25,
      )
      m.scale.setScalar(s * 0.74)
      m.rotation.set(t * 2.8 + x, t + z, t * 2.31 + y)
      m.updateMatrix()
      drifting.setMatrixAt(i, m.matrix)
    })
    drifting.instanceMatrix.needsUpdate = true
    islands.forEach(([o, y], i) => (o.position.y = y + 0.23 * sin(t * 0.53 + i)))
    cranes.forEach((bird, i) => {
      const a = t * 0.045 + i * 0.053 - 1.94,
        R = 34 + cos(i * 2.39) * 3
      bird.position.set(R * cos(a), 6 + sin(0.68 * t + i * 0.45) + sin(i) * 0.74, R * sin(a))
      bird.rotation.y = -a
      bird.scale.set(0.48, Math.sin(t * 4 + i) * 0.94, 0.48)
    })
  }
}
