import * as T from 'three'
import { TAU, V, buffer, rng } from '../mesh.js'
import { clamp, lerp, smooth } from '../combat.js'
import { regions, roadAt } from './atlas.js'

const { sin, cos, abs, pow, PI, sqrt, min, max } = Math
const tint = (c) => new T.Color(c)

// Tileable pigment, chipped edges and brush grain. Packed at startup and shared
// by the earth, the wood grain, the leaves and the weathered stone.
export function pigments() {
  const n = 512,
    r = rng(2719),
    ink = new Uint8Array(n * n * 4)
  const grid = Float32Array.from({ length: 256 * 256 }, r)
  function noise(x, y, f) {
    x = (x + 4) * f
    y = (y + 4) * f
    const i = x | 0,
      j = y | 0,
      a = i & (f - 1),
      b = (i + 1) & (f - 1),
      c = (j & (f - 1)) * 256,
      d = ((j + 1) & (f - 1)) * 256
    const u = smooth(0, 1, x - i),
      v = smooth(0, 1, y - j)
    return lerp(lerp(grid[a + c], grid[b + c], u), lerp(grid[a + d], grid[b + d], u), v)
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i / n,
        y = j / n,
        k = (j * n + i) * 4
      const u = x + noise(x, y, 8) * 0.049,
        v = y + noise(y, x, 8) * 0.052
      const a =
        noise(u, v, 4) * 0.46 + 0.27 * noise(u, v, 16) + 0.17 * noise(x, y, 32) + 0.1 * noise(x, y, 128)
      const b = noise(u * 2, v, 32) * 0.46 + 0.31 * noise(u, v, 64) + 0.14 * noise(x, y, 128) + 0.09 * r()
      const c = noise(u, v, 16) * 0.38 + 0.38 * noise(u, v, 32) + noise(u, v, 128) * 0.24
      ink[k] = 255 * clamp((a - 0.5) * 1.46 + 0.5)
      ink[k + 1] = 255 * clamp((b - 0.5) * 1.53 + 0.5)
      ink[k + 2] = 255 * clamp(1 - abs(c - 0.44) * 9)
      ink[k + 3] = 255 * clamp(0.28 * noise(x, y, 64) + 0.38 * noise(x, y, 128) + 0.34 * noise(x, y, 256))
    }
  const map = new T.DataTexture(ink, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// A brush stores a surface type and wind weight per vertex. The leaves are
// folded along their ribs and lit together as curved clusters.
class Brush {
  p = []
  indices = []
  colors = []
  data = []
  normals = []
  point(x, y, z, c, k, role, flex = 0, nx = 0, ny = 0, nz = 0) {
    this.p.push(x, y, z)
    this.colors.push(c.r * k, c.g * k, c.b * k)
    this.data.push(role, flex)
    this.normals.push(nx, ny, nz)
  }
  span(rows, sides, emit) {
    const start = this.p.length / 3
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j < sides; j++) {
        emit(i / rows, (j * TAU) / sides, i, j)
        if (!i) continue
        const a = start + i * sides + j,
          b = start + i * sides + ((j + 1) % sides)
        this.indices.push(a - sides, b, a, b - sides, b, a - sides)
      }
    }
  }
  branch(curve, w, end, c, rows, sides, seed) {
    const up = new V(0, 0, 1),
      side = new V(),
      across = new V(),
      q = new V(),
      dir = new V(),
      p = new V()
    this.span(rows, sides, (u, a, i, j) => {
      if (!j) {
        curve.getPoint(u, p)
        curve.getTangent(u, dir)
        if (abs(dir.dot(up)) > 0.95) up.set(1, 0, 0)
        side.crossVectors(dir, up).normalize()
        across.crossVectors(side, dir).normalize()
        up.copy(across)
      }
      const r =
        (w * pow(1 - u, 1.23) + end * u) *
        (1 + 0.095 * sin(a * 5 + 3 * u + seed) + 0.044 * cos(3 * a - u * 7))
      q.copy(p)
        .addScaledVector(side, r * sin(a))
        .addScaledVector(across, r * cos(a))
      this.point(q.x, q.y, q.z, c, 0.62 + 0.31 * u + 0.092 * sin(a * 9 + seed + u * 2), 0)
    })
  }
  leaf(x, y, z, a, len, wide, rise, c, k, role, flex, nx, ny, nz, fold = 0.21) {
    const i = this.p.length / 3,
      dx = sin(a) * len,
      dz = cos(a) * len,
      lx = cos(a) * wide,
      lz = -sin(a) * wide
    const put = (d, w, l, h, b) =>
      this.point(
        x + d * dx + w * lx,
        y + rise * d + l * wide,
        z + d * dz + w * lz,
        c,
        k * h,
        role,
        flex * b,
        nx,
        ny,
        nz,
      )
    put(0, 0, 0, 0.66, 0)
    put(0.46, 1, -fold, 0.95, 0.56)
    put(0.59, 0, fold * 1.2, 1.14, 0.66)
    put(0.48, -1, -fold, 1, 0.52)
    put(1, 0, 0, 1.3, 1)
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 1, i + 4, i + 2, i + 2, i + 4, i + 3)
  }
  finish() {
    const g = buffer(this.p, this.indices, this.data, this.colors)
    const normal = g.attributes.normal
    for (let j = 0; j < normal.count; j++) {
      const x = this.normals[3 * j],
        y = this.normals[3 * j + 1],
        z = this.normals[3 * j + 2]
      if (!x && !y && !z) continue
      const scale = 1 / Math.hypot(x, y, z)
      normal.setXYZ(j, x * scale, y * scale, z * scale)
    }
    return g
  }
}
const wood = [0x694235, 0x5a343e, 0x414058, 0x6e3227, 0x3e3155]
const leaves = [0x6aab31, 0xee6999, 0x276274, 0xd55b1c, 0x7662c2]
const sunlit = [0xc6db43, 0xffc5d0, 0xdbf8ff, 0xffb83c, 0xd3afff]
const shade = [0x2c653b, 0xaa376c, 0x1b485d, 0xa23824, 0x47367b]
const axis = new V(0, 1, 0)
function tree(zone, lod) {
  const b = new Brush(),
    rand = rng(447 + zone * 39),
    bark = tint(wood[zone])
  const pine = zone === 2,
    blossoms = zone === 1 || zone === 4
  const light = tint(sunlit[zone]),
    low = tint(shade[zone]),
    mid = tint(leaves[zone])
  const detail = lod === 0,
    far = lod === 2
  const trunk = new T.CatmullRomCurve3([
    new V(0, -0.12, 0),
    new V(0, 0.13, 0),
    new V(0.013, 0.31, -0.011),
    new V(-0.027, 0.53, 0.012),
    new V(0.009, 0.78, 0.024),
    new V(0.04, 1, 0),
  ])
  if (pine)
    for (const p of trunk.points) {
      p.x *= 0.32
      p.z *= 0.24
    }
  b.branch(trunk, 0.064, 0.006, bark, [19, 12, 7][lod], [14, 9, 6][lod], 0.7)
  if (!far)
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        dx = sin(a),
        dz = cos(a),
        l = 0.127 + 0.072 * sin(i * 3)
      b.branch(
        new T.QuadraticBezierCurve3(
          new V(0.019 * dx, 0.093, 0.019 * dz),
          new V(0.082 * dx, 0.006, 0.082 * dz),
          new V(dx * l, -0.009, dz * l),
        ),
        0.029,
        0.0035,
        bark,
        detail ? 6 : 3,
        detail ? 7 : 4,
        a,
      )
    }
  function tuft(cx, cy, cz, w, h, d, seed, c0) {
    const r = rng(seed),
      phase = r() * TAU
    // Interior volume gives the crown its own shade and keeps the silhouette
    // continuous at distance. Branch tips carry individual sprays outside it.
    const rows = detail ? 8 : far ? 3 : 5
    b.span(rows, detail ? 16 : far ? 7 : 10, (u, a) => {
      const theta = PI * u,
        dx = sin(a),
        dz = cos(a)
      const fringe =
        1 + 0.121 * sin(4 * a + phase + u * 3) + 0.112 * cos(7 * a - u * 9 + phase) + 0.12 * r()
      const rr = sin(theta) * fringe
      const dy = -cos(theta) + 0.117 * sin(5 * a + phase) * sin(theta)
      const c = low
        .clone()
        .lerp(c0, smooth(0.02, 0.71, u))
        .lerp(light, smooth(0.64, 1, u) * 0.41)
      b.point(
        cx + w * dx * rr,
        cy + dy * h,
        cz + dz * d * rr,
        c,
        0.68 + u * 0.45,
        1,
        0.31,
        dx * 0.62,
        dy + 0.67,
        dz * 0.62,
      )
    })
    const count = detail ? 83 : far ? 5 : 27
    for (let j = 0; j < count; j++) {
      const a = j * 2.39996 + phase,
        y = r() * 1.94 - 0.98,
        spread = sqrt(1 - y * y) * (0.94 + r() * 0.23)
      const dx = sin(a),
        dz = cos(a),
        x = cx + w * dx * spread,
        z = cz + d * dz * spread
      const l = (0.15 + 0.19 * r()) * w * (far ? 1.78 : detail ? 1 : 1.19)
      const v = cy + y * h
      const c = c0.clone().lerp(y < -0.24 ? low : light, clamp(y * 0.31 + 0.29 + r() * 0.29))
      const flop = blossoms ? -0.7 : -0.19
      b.leaf(
        x,
        v,
        z,
        a + r() - 0.5,
        l,
        l * (0.34 + 0.47 * r()),
        l * (flop + r() * 0.84 + y * 0.42),
        c,
        0.88 + 0.21 * y + 0.13 * r(),
        1,
        1,
        dx,
        0.9 + y,
        dz,
      )
      if (detail && j % 2 === 0)
        b.leaf(x, v, z, a - 0.82, l * 0.77, l * 0.38, -l * 0.62, c, 0.96, 1, 0.9, dx, 0.71 + y, dz)
      if (detail && blossoms && y < -0.6 && j % 8 === 0)
        for (let k = 0; k < 6; k++)
          b.leaf(
            x,
            v - k * 0.012,
            z,
            a + k * 2.4,
            0.024,
            0.012,
            -0.024,
            light,
            1 - k * 0.061,
            1,
            1,
            dx,
            0.54,
            dz,
          )
    }
  }
  if (pine) {
    for (let i = 0; i < 9; i++) {
      const y = 0.24 + 0.091 * i,
        wide = 0.338 - i * 0.033
      for (let j = 0; j < 7; j++) {
        const a = (j * TAU) / 7 + i * 1.14,
          l = wide * (0.82 + 0.32 * rand()),
          dx = sin(a),
          dz = cos(a)
        const p = trunk.getPoint((y + 0.12) / 1.12)
        const end = p.clone().add(new V(l * dx, -l * 0.27, l * dz))
        if (!far)
          b.branch(
            new T.QuadraticBezierCurve3(
              p,
              new V(p.x + l * 0.53 * dx, p.y - l * 0.31, p.z + l * 0.53 * dz),
              end,
            ),
            0.012,
            0.002,
            bark,
            3,
            4,
            a,
          )
        for (let k = 0; k < (far ? 4 : detail ? 19 : 9); k++) {
          const t = k / (far ? 4 : detail ? 19 : 9),
            q = a + sin(k * 2.41) * 1.13
          const s = (1 - 0.54 * t) * l,
            extra = 0.028 * sin(k * 4.7)
          const x = lerp(p.x, end.x, t) + extra * dz,
            z = lerp(p.z, end.z, t) - extra * dx
          const v = lerp(p.y, end.y, t) - 0.063 * sin(PI * t)
          b.leaf(x, v, z, q, s * 0.61, s * (far ? 0.46 : 0.27), -0.059, mid, 0.81, 1, 0.84, dx, 0.85, dz)
          b.leaf(
            x,
            v + 0.031,
            z,
            q,
            s * 0.55,
            s * (far ? 0.43 : 0.246),
            -0.045,
            light,
            0.92 + i * 0.029,
            1,
            0.71,
            dx,
            1.48,
            dz,
          )
        }
      }
    }
    tuft(0, 0.96, 0, 0.068, 0.119, 0.061, 22984, light)
  } else {
    for (let i = 0; i < 9; i++) {
      const t = 0.43 + i * 0.051,
        a = i * 2.4 + 0.57 * rand(),
        l = (0.36 - i * 0.029) * (0.84 + rand() * 0.49)
      const p = trunk.getPoint(t),
        dx = sin(a),
        dz = cos(a)
      const tip = new V(p.x + dx * l, 0.562 + i * 0.047 + 0.12 * rand(), p.z + dz * l)
      const arm = new T.CubicBezierCurve3(
        p,
        p.clone().add(new V(dx * l * 0.26, 0.02, dz * l * 0.31)),
        tip.clone().add(new V(-dx * l * 0.21 - 0.05, -0.175, -dz * l * 0.17)),
        tip,
      )
      b.branch(arm, 0.027 - i * 0.0014, 0.004, bark, detail ? 11 : far ? 4 : 7, detail ? 8 : 5, a)
      const clusters = 3
      for (let j = 0; j < clusters; j++) {
        const fork = arm.getPoint(0.46 + j * 0.24),
          q = a + (j - 1) * 1.42
        const off = 0.067 + 0.103 * rand(),
          w = (0.123 + 0.075 * rand()) * (1 - 0.017 * i)
        const end = tip.clone().add(new V(sin(q) * off, rand() * 0.12 - 0.054, cos(q) * off))
        if (!far)
          b.branch(
            new T.QuadraticBezierCurve3(
              fork,
              fork.clone().lerp(end, 0.5).addScaledVector(axis, -0.065),
              end,
            ),
            0.011,
            0.002,
            bark,
            detail ? 6 : 3,
            detail ? 5 : 4,
            q,
          )
        const c = mid.clone().lerp(light, 0.045 + rand() * 0.19 + 0.016 * i)
        tuft(
          end.x,
          end.y,
          end.z,
          w,
          w * (0.52 + rand() * 0.27),
          w * (0.79 + rand() * 0.39),
          2029 + zone * 41 + i * 333 + j,
          c,
        )
      }
    }
  }
  return b.finish()
}

// Weathered shelves and buttresses share the same strata, including where
// the spurs intersect the main cliff. Snow gathers along the upper lips.
function rock(zone, lod) {
  const b = new Brush(),
    c = tint(regions[zone].rock),
    snow = zone === 2,
    rust = zone === 3
  const moss = tint([0x719545, 0x589889, 0xeaffff, 0xf59854, 0x686f94][zone])
  const r = rng(4812 + zone)
  const segments = [30, 18, 10][lod],
    rows = [24, 14, 8][lod],
    mesa = rust || snow
  const count = mesa ? 6 : 4
  for (let j = 0; j < count; j++) {
    const q = j * 2.4 + zone * 2,
      wide = j === 0 ? 0.86 : 0.21 + 0.195 * r()
    const shift = j ? 0.56 + 0.16 * r() : 0
    const x = shift * sin(q),
      z = shift * cos(q)
    const h = j === 0 ? 1 : mesa ? 0.22 + 0.59 * r() : 0.18 + 0.32 * r()
    const lean = (0.19 * r() - 0.076) * (mesa ? 1.4 : 0.76),
      deep = 0.71 + 0.36 * r()
    const n = j ? Math.floor(rows * 0.68) : rows
    const lips = rust ? 4 : 3
    b.span(n, j ? Math.ceil(segments * 0.63) : segments, (u, a) => {
      const dx = sin(a),
        dz = cos(a)
      const cut = 1 / pow(dx ** 6 + dz ** 6, 1 / 6)
      const edge = sin(3 * a + q) * 0.068 + 0.074 * cos(5 * a + u * 2 + q) + 0.026 * cos(9 * a - u * 9)
      const top = smooth(0.795, 1, u)
      const v = (u - 0.19) * h - 0.067 + top * h * 0.022
      const line = (v + 0.038 * sin(3 * a + q) + 0.015 * dx) * lips
      const ledge = cos(TAU * line)
      const seam = smooth(0.31, 0.97, ledge)
      const lip = smooth(0.41, 0.91, sin(TAU * line + 0.17))
      const chipped = 1 - 0.16 * u + edge - (rust ? 0.163 : 0.081) * seam + 0.071 * lip
      const rr = chipped * cut * (1 - top ** (mesa ? 2 : 1.24))
      const y = v + h * rr * (0.042 * sin(q + a * 2) + 0.069 * cos(a + u + q)) + 0.016 * dx * rr * lip
      const k = smooth(0.77, 0.92, u + edge * 0.41)
      const col = c.clone().lerp(moss, k * (snow ? 1 : 0.76))
      if (snow) col.lerp(moss, 0.39 * lip * max(0, u - 0.19))
      const tone = 0.61 + 0.51 * u + 0.14 * lip - 0.19 * seam + 0.049 * cos(9 * a - u * 7)
      b.point(
        x + wide * rr * dx + lean * u,
        y,
        z + wide * rr * dz * deep,
        col,
        tone * (snow ? 1.31 : 1),
        3,
      )
    })
  }
  return b.finish()
}
function meadow(zone, lod) {
  const r = rng(4751 + zone),
    b = new Brush(),
    base = tint([0x538e2d, 0x378060, 0x6898a2, 0x9d481d, 0x527494][zone])
  const tip = tint([0xc5df48, 0x90dab4, 0xd9f4f5, 0xf1b343, 0xc8a9ff][zone])
  const bloom = tint([0xffda53, 0xffacd3, 0x78dcff, 0xff6835, 0xb793ff][zone])
  const warm = tint(0xfffadd),
    gold = tint(0xffad25)
  const near = lod === 0
  for (let j = 0; j < (near ? 56 : 21); j++) {
    const a = j * 2.39996,
      h = 0.127 + 0.267 * r(),
      w = 0.017 + 0.021 * r(),
      lean = h * (0.19 + r() * 0.57),
      dx = sin(a),
      dz = cos(a)
    const dist = sqrt(r()) * 0.863,
      x = dx * dist,
      z = dz * dist,
      c = base.clone().lerp(tip, r() * 0.26)
    const start = b.p.length / 3
    const n = near ? 3 : 2
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        x1 = x + dx * lean * u * u,
        z1 = z + dz * lean * u * u,
        width = w * (1 - u * 0.42 - u ** 4 * 0.564),
        y = h * (u - 0.097) - 0.018
      const col = c.clone().lerp(tip, 0.76 * u * u)
      for (const k of [-1, 1])
        b.point(
          x1 + k * dz * width,
          y,
          z1 - k * dx * width,
          col,
          0.52 + u * 0.82,
          2,
          u,
          dx * 0.44,
          1,
          dz * 0.44,
        )
      const m = start + i * 2
      if (i) b.indices.push(m - 2, m - 1, m, m - 1, m + 1, m)
    }
    if (j % 11 === 0) {
      const px = x + dx * lean,
        pz = z + dz * lean,
        v = h * 0.903 - 0.023,
        size = 0.058 + r() * 0.065
      const col = j % 22 ? bloom : warm
      const n = near ? 7 : 4
      for (let k = 0; k < n; k++)
        b.leaf(px, v, pz, (TAU * k) / n, size, 0.047, size * 0.46, col, 1.14, 2, 1, dx * 0.2, 1, dz * 0.2)
      if (near)
        for (let k = 0; k < 3; k++)
          b.leaf(px, v + 0.007, pz, k * 2.1, 0.035, 0.022, 0.033, gold, 1.28, 2, 1, 0, 1, 0)
    }
  }
  return b.finish()
}
export function gardenMesh(kind, zone, lod) {
  return (kind === 'tree' ? tree : kind === 'rock' ? rock : meadow)(zone, lod)
}

function botanicMaterial(time, eye, hero, pigment) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { eye, hero, windTime: time, paintMap: { value: pigment } })
    const header = 'varying vec3 gardenP; varying float role; uniform vec3 eye,hero;\n'
    s.vertexShader =
      header +
      'uniform float windTime;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   role=uv.x;
   vec3 plant=instanceMatrix[3].xyz;
   if(role>2.5){
    // World-space variation breaks up repeated silhouettes on the skyline.
    float t=sin(plant.x*2.39+plant.z*5.47);
    transformed.x+=.27*t*position.y;
    transformed.z+=.13*sin(plant.z+position.y*4.)*position.y;
    transformed.y+=.072*t*position.x+.068*position.z*sin(plant.x);
   }
   float gust=sin(plant.x*.74+plant.z*.46+windTime*1.68+position.x*4.);
   if(role>.5&&role<1.5){
    transformed.x+=.013*uv.y*gust+.009*position.y*position.y*sin(windTime*.85+plant.z*.45);
    transformed.z+=.005*uv.y*cos(5.*position.y+windTime*2.26+plant.x);
   }
   if(role>1.5&&role<2.5){
    vec2 delta=(instanceMatrix*vec4(position,1.)).xz-hero.xz;
    float near=1.-smoothstep(.13,.96,length(delta));
    vec2 away=vec2(dot(instanceMatrix[0].xz,delta),dot(instanceMatrix[2].xz,delta));
    transformed.xz+=uv.y*uv.y*(vec2(.056,.028)*gust+.38*near*away);
    transformed.y-=uv.y*near*.136;
   }
   gardenP=(instanceMatrix*vec4(transformed,1.)).xyz;
  `,
      )
    s.fragmentShader =
      header +
      'uniform sampler2D paintMap;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
  #include <color_fragment>
  // Fade just the material between the lens and the avatar's silhouette.
  // No tree disappears simply because the player or the target is near its base.
  vec3 ray=hero-eye;
  vec3 pt=gardenP-eye;
  float u=dot(pt,ray)/max(.00001,dot(ray,ray));
  if(u<.987&&u>0.){
    vec3 v=pt-ray*u;
    float d=length(vec3(v.x,v.y*.59,v.z));
    float cover=1.-smoothstep(.48,.89,d);
    if((role<1.5||role>2.5)&&cover>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
  }
  vec3 p=gardenP;
  if(role<.5){
    vec2 grain=vec2(p.x+p.z*.85,p.y*.12);
    vec4 bark=texture2D(paintMap,grain*.64);
    diffuseColor.rgb*=.64+.56*bark.r+.55*bark.g-.39*bark.b;
    diffuseColor.rgb+=vec3(.041,.017,.011)*smoothstep(.56,.86,bark.a);
  }else if(role<1.5){
    vec4 pigment=texture2D(paintMap,(p.xz+vec2(.65,-.4)*p.y)*.326);
    float cluster=smoothstep(.31,.74,pigment.g*.68+pigment.r*.32);
    diffuseColor.rgb*=.70+.47*cluster+.19*pigment.b;
    diffuseColor.rgb+=vec3(.028,.021,.004)*pigment.a;
  }else if(role>2.5){
    vec2 q=vec2(p.x+p.z*.79,p.y*.56-p.z*.21);
    vec4 grain=texture2D(paintMap,.193*q);
    vec4 detail=texture2D(paintMap,.46*(p.xz+vec2(.4,.8)*p.y));
    float bed=sin(p.y*11.+2.7*grain.r+detail.g+.6*cos(p.x*1.7));
    float seam=smoothstep(.76,.97,bed)*smoothstep(.23,.55,grain.r);
    float flecks=smoothstep(.73,.81,detail.g);
    diffuseColor.rgb*=.59+.52*grain.r+.29*detail.g+.18*flecks-.35*seam-.19*grain.b;
    diffuseColor.rgb+=vec3(.034,.029,.027)*smoothstep(.72,.98,grain.g);
  }`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    if(role>.5 && role<2.5)outgoingLight=mix(outgoingLight,diffuseColor.rgb*(role<1.5?.87:1.),.39);
    #include <opaque_fragment>`,
        )
  }
  return mat
}

// Compact the visible part of each species into at most three distance tiers.
// Matrices stay landscape-local so a combat rebase never requires repacking the world.
export function nursery(root, time, pigment) {
  const eye = { value: new V() },
    hero = { value: new V() },
    material = botanicMaterial(time, eye, hero, pigment)
  const groups = new Map(),
    batches = [],
    sphere = new T.Sphere(),
    frustum = new T.Frustum(),
    vp = new T.Matrix4()
  const mobile = matchMedia('(pointer: coarse)').matches
  function add(kind, zone, transform, c) {
    const id = kind + zone
    if (!groups.has(id)) groups.set(id, { kind, zone, items: [] })
    const { position, scale } = transform
    const y = scale.y
    groups.get(id).items.push({
      x: position.x,
      y: position.y + y * 0.45,
      z: position.z,
      r: max(scale.x, scale.z, y) * 1.13,
      m: transform.matrix.clone(),
      c,
    })
  }
  function finish() {
    for (const { kind, zone, items } of groups.values()) {
      const grass = kind === 'grass',
        tree = kind === 'tree'
      const levels = []
      for (let i = 0; i < (grass ? 2 : 3); i++) {
        const geo = gardenMesh(kind, zone, i)
        const o = new T.InstancedMesh(geo, material, items.length)
        o.name = 'Habitat.' + kind + zone + '.' + i
        o.instanceMatrix.setUsage(T.DynamicDrawUsage)
        o.setColorAt(0, tint(0xffffff))
        o.instanceColor.setUsage(T.DynamicDrawUsage)
        o.frustumCulled = false
        o.count = 0
        o.visible = false
        o.castShadow = !grass && i === 0
        o.receiveShadow = i < 2
        levels.push(o)
        root.add(o)
      }
      const ranges = grass
        ? [mobile ? 8 : 11, mobile ? 23 : 33]
        : tree
          ? [mobile ? 12 : 17, mobile ? 34 : 49, 128]
          : [mobile ? 10 : 15, 39, 113]
      batches.push({ levels, items, grass, tree, ranges: ranges.map((x) => x * x) })
    }
    return (f, camera) => {
      eye.value.set(f.ox, f.oy, f.oz).add(camera.position)
      hero.value.set(f.x, f.oy + f.elevation + 0.92, f.z)
      frustum.setFromProjectionMatrix(
        vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
      for (const { levels, items, grass, ranges } of batches) {
        for (const m of levels) m.count = 0
        for (let j = 0; j < items.length; j++) {
          const it = items[j],
            dx = it.x - f.x,
            dz = it.z - f.z,
            d = dx * dx + dz * dz
          if (d > ranges[ranges.length - 1]) continue
          if (grass || d > 676) {
            sphere.center.set(it.x - f.ox, it.y - f.oy, it.z - f.oz)
            sphere.radius = it.r
            if (!frustum.intersectsSphere(sphere)) continue
          }
          const m = levels[d < ranges[0] ? 0 : d < ranges[1] ? 1 : 2]
          m.setMatrixAt(m.count, it.m)
          m.setColorAt(m.count++, it.c)
        }
        for (const m of levels) {
          m.visible = m.count > 0
          if (!m.visible) continue
          m.instanceMatrix.clearUpdateRanges()
          m.instanceMatrix.addUpdateRange(0, 16 * m.count)
          m.instanceMatrix.needsUpdate = true
          m.instanceColor.clearUpdateRanges()
          m.instanceColor.addUpdateRange(0, 3 * m.count)
          m.instanceColor.needsUpdate = true
        }
      }
    }
  }
  return { add, finish }
}

// Baked contact darkening and road wear in landscape space.
export function understory(solids) {
  const n = 1024,
    s = n / 432,
    texels = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / s - 216,
        z = (j + 0.5) / s - 216
      texels[(j * n + i) * 4 + 1] = 255 * (1 - smooth(0.71, 2.49, roadAt(x, z)))
    }
  for (const o of solids) {
    const tree = o.kind === 'tree'
    if (o.kind === 'branch') continue
    const l = (o.r * 1.31 + 0.58) * s,
      rad = tree ? o.h * 0.53 * s : l,
      cx = (o.x + 216) * s,
      cz = (o.z + 216) * s
    for (let j = max(0, Math.floor(cz - rad)); j <= min(n - 1, cz + rad); j++)
      for (let i = max(0, Math.floor(cx - rad)); i <= min(n - 1, cx + rad); i++) {
        const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz),
          k = (j * n + i) * 4
        texels[k] = max(texels[k], 255 * (1 - smooth(0.32 * l, l, d)))
        if (tree) texels[k + 2] = max(texels[k + 2], 255 * (1 - smooth(0.14 * rad, rad, d)))
      }
  }
  const map = new T.DataTexture(texels, n, n)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
