// The theatre is a music box. The same key that opens a grave winds its
// dancer. All these props are solid, in the actors' depth pass.
import * as T from 'three'
import { surface, TAU } from '../mesh'
import { smooth } from '../combat'
import { atelier, porcelain } from './porcelain'
import { dancer } from './duel'
const { PI, sin, cos, max, min, abs } = Math
const sides = [-1, 1],
  black = 0x180f1b,
  bronze = 0x995435,
  brass = 0xefaf65,
  wine = 0x921638
const ruby = new T.Color(1.42, 0.023, 0.086),
  ivory = new T.Color(1.39, 0.964, 0.574)
export function barAngle(last, i, n) {
  return last + 0.74 + ((TAU - 1.48) * i) / (n - 1)
}
function enamel(pipe) {
  const m = porcelain(pipe)
  const base = m.onBeforeCompile
  m.customProgramCacheKey = () => 'kurome-clockwork'
  m.onBeforeCompile = (s) => {
    base(s)
    s.vertexShader =
      'varying vec4 state;\n' +
      s.vertexShader.replace(
        '#include <color_vertex>',
        `
      #include <color_vertex>
      state=vec4(instanceColor,position.y);
      vColor.xyz=color;
   `,
      )
    s.fragmentShader =
      'varying vec4 state;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float silver=max(state.x,0.), press=state.y, fade=state.z;
      float gilt=smoothstep(.04,.41,tint.g);
      float jewel=smoothstep(.4,1.4,tint.r)*(1.-gilt);
      vec3 ice=mix(vec3(.038,.047,.079),vec3(.506,1.19,1.08),gilt+jewel*.75);
      vec3 edge=mix(vec3(1.69,.56,.172),vec3(.52,1.67,1.71),silver);
      vec3 coat=mix(outgoingLight,ice*(.46+.57*facing),silver);
      float shine=pow(max(.001,abs(dot(normal,normalize(vec3(.31,.56,.79))))),9.);
      outgoingLight=(coat+(.58*shine*gilt+.19*jewel+press*(.059+.74*gilt+.37*glaze+.81*jewel))*edge)*fade;
      // The ruby at the foot fires into the filigree. Light runs up the
      // actual ribs to the spindle, and fades as the mechanism opens.
      if(state.x<-.5){
        float time=-state.x-1.;
        float ascending=time-clamp(1.+state.w*.103,0.,1.)*.367;
        float front=smoothstep(.0,.06,ascending)*(1.-smoothstep(.08,.36,ascending));
        vec3 coal=mix(vec3(1.96,.022,.048),vec3(2.33,1.23,.38),gilt);
        outgoingLight+=coal*front*(.16+.71*gilt+.91*jewel)*fade;
      }
      #include <opaque_fragment>
    `,
      )
  }
  return m
}
function key() {
  const b = atelier()
  // Raised quatrefoil bow, cut through on both sides.
  for (const sign of sides) {
    const path = [
      [0, 0.92, 0],
      [0.341 * sign, 1.34, 0],
      [0.675 * sign, 1.25, 0],
      [0.719 * sign, 0.98, 0],
      [0.49 * sign, 0.815, 0],
      [0, 1.109, 0],
    ]
    b.stem(path, 0.096, bronze, 0.71, 28, 9)
    b.stem(
      path.map(([x, y]) => [x, y, 0.057]),
      0.059,
      brass,
      0.62,
      28,
      8,
    )
    b.stem(
      [
        [0.051 * sign, 0.856, 0],
        [0.22 * sign, 1.28, 0],
        [0, 1.67, 0],
      ],
      0.044,
      ivory,
      0.56,
      15,
    )
    b.gem(0.672 * sign, 1.21, 0.091, 0.085, 0.128, ruby)
  }
  b.gem(0, 1.33, 0, 0.142, 0.327, ruby)
  b.post(0, 0.434, 0, 0.08, 0.855, brass, 1, 16)
  for (const y of [0.09, 0.67, 0.8, 0.87]) b.post(0, y, 0, 0.158, 0.067, bronze, 1, 16)
  b.gem(0, 0.792, 0.101, 0.105, 0.19, ruby)
  for (let i = 0; i < 2; i++) b.bar(0.178, 0.126 + i * 0.214, 0, 0.29, 0.113, 0.109, brass)
  return b.finish()
}
function link() {
  return surface(16, 6, (u, v) => {
    const q = TAU * u,
      a = TAU * v
    return [(0.082 + 0.029 * cos(a)) * sin(q), (0.145 + 0.029 * cos(a)) * cos(q), 0.029 * sin(a)]
  })
}
function gate() {
  const b = atelier()
  b.post(0, 0.688, 0, 0.081, 1.372, black, 0.87)
  b.post(0, 1.314, 0, 0.132, 0.12, bronze, 1.36)
  b.post(0, 1.426, 0, 0.158, 0.069, ivory, 0.77)
  b.gem(0, 1.762, 0, 0.194, 0.57, ruby)
  b.gem(0, 1.674, 0.131, 0.071, 0.324, ivory)
  for (const s of sides) {
    b.stem(
      [
        [0.02 * s, 0.21, 0],
        [0.086 * s, 0.936, 0],
        [0.26 * s, 1.43, 0],
        [0.34 * s, 1.867, 0],
      ],
      0.066,
      brass,
      0.035,
      11,
    )
    b.stem(
      [
        [0, 0.57, 0],
        [0.46 * s, 1.06, 0],
        [0.61 * s, 1.02, 0],
        [0.44 * s, 0.87, 0],
      ],
      0.036,
      bronze,
      0.34,
      9,
    )
  }
  return b.finish()
}
function piano() {
  const b = atelier()
  // A wedge of the playable barrel: seven ivories, five raised accidentals.
  function board(index, sharp) {
    const arc = ((index + (sharp ? 0.5 : 0)) * TAU) / 56
    const start = sharp ? 1.09 : 0,
      end = 3
    const width = sharp ? 0.033 : 0.054
    const col = sharp ? black : 0xd1a777
    for (let i = 0; i < 2; i++) {
      const path = []
      for (const side of sides)
        for (const dist of side === 1 ? [end, start] : [start, end]) {
          const r = 13.98 + dist,
            h = arc + width * side * (i === 1 ? 0.94 : 1)
          path.push(new T.Vector2(r * sin(h), -r * cos(h)))
        }
      const g = new T.ExtrudeGeometry(new T.Shape(path), {
        depth: i ? 0.047 : 0.186,
        bevelSize: 0.014,
        bevelThickness: 0.022,
        bevelSegments: 1,
      })
      g.rotateX(-PI / 2)
      b.shape(g, i ? col : bronze, 0, (i ? 0.18 : 0) + (sharp ? 0.27 : 0), 0)
    }
    if (sharp) return
    b.gem(14.24 * sin(arc), 0.245, 14.24 * cos(arc), 0.151, 0.04, wine)
  }
  for (let i = -3; i < 4; i++) board(i, false)
  for (const i of [-3, -2, 0, 1, 2]) board(i, true)
  return b.finish()
}
function rib() {
  // Heavy, open wrought-iron gores of the mechanical cage, hinged at
  // the chandelier's cap. The unbarred side is the actual last refuge.
  const b = atelier()
  const path = [
    [0, 0, 0.09],
    [0, -0.54, 3.87],
    [0, -2.82, 8.25],
    [0, -5.91, 9.92],
    [0, -9.46, 10.26],
  ]
  b.stem(path, 0.201, black, 0.81, 41, 9)
  b.stem(
    path.map(([x, y, z]) => [x, y, z + 0.14]),
    0.079,
    brass,
    0.86,
    40,
    6,
  )
  for (const s of sides) {
    b.stem(
      [
        [0, -0.41, 2.3],
        [s * 0.53, -1.08, 6.09],
        [s * 1.25, -3.01, 8.82],
        [s * 0.55, -5.48, 9.97],
        [0, -6.11, 9.93],
      ],
      0.092,
      brass,
      0.57,
      27,
    )
    b.stem(
      [
        [0, -6.67, 10.1],
        [1.28 * s, -5.34, 10.02],
        [1.92 * s, -5.59, 9.86],
        [1.36 * s, -6.27, 10],
      ],
      0.108,
      bronze,
      0.23,
      20,
    )
    b.stem(
      [
        [0, -7.26, 10.19],
        [s * 0.62, -8.63, 10.31],
        [0, -9.68, 10.3],
      ],
      0.143,
      brass,
      0.14,
      14,
    )
    b.stem(
      [
        [0, -2.76, 8.37],
        [s * 0.43, -3.52, 9.031],
        [0, -4.78, 9.79],
      ],
      0.067,
      ivory,
      0.15,
      14,
    )
  }
  b.gem(0, -3.54, 9.08, 0.29, 0.93, ruby)
  b.gem(0, -8.48, 10.32, 0.367, 1.279, ruby)
  b.gem(0, -8.27, 10.62, 0.108, 0.628, ivory)
  return b.finish()
}
function organ() {
  const b = atelier()
  // Hollow bronze pipes, ruby throats and bright-cut scalloped lips.
  for (let j = -2; j <= 2; j++) {
    const h = 6.34 - 1.38 * abs(j)
    const x = j * 0.97
    b.post(x, h * 0.5, 0, 0.447, h, 0x542035, 1, 14)
    b.post(x, h * 0.531, 0.02, 0.342, h * 0.94, bronze, 1, 14)
    for (const y of [0.68, h - 0.38, h - 0.21]) b.post(x, y, 0, 0.476, 0.077, brass, 1, 14)
    b.shape(
      surface(7, 24, (u, v) => {
        const r = 0.439 + u * u * 0.158,
          theta = TAU * v
        return [x + r * cos(theta), h + u * (0.46 - 0.32 * sin(theta)), r * sin(theta)]
      }),
      brass,
    )
    b.gem(x, h - 0.88, 0.432, 0.136, 0.441, ruby)
    b.gem(x, h - 0.786, 0.558, 0.041, 0.215, ivory)
    b.stem(
      [
        [x - 0.341, 1, 0.3],
        [x, 1.723, 0.51],
        [x + 0.341, 1, 0.3],
      ],
      0.049,
      brass,
      0.82,
      7,
    )
  }
  b.bar(0, 0.32, 0, 4.99, 0.62, 1.09, black)
  b.bar(0, 0.61, 0, 4.96, 0.073, 1.13, bronze)
  return b.finish()
}
function deathPlate() {
  const b = atelier()
  b.egg(0, 0.03, 0, 0.613, 1.21, 0.088, bronze)
  b.egg(0, 0.025, 0.03, 0.558, 1.15, 0.104, 0x3f061c)
  for (const s of sides) {
    b.stem(
      [
        [0, -1.45, 0],
        [s * 0.741, -0.51, 0],
        [s * 0.61, 0.61, 0],
        [0, 1.39, 0],
      ],
      0.034,
      brass,
      0.8,
      30,
    )
    b.stem(
      [
        [0, -0.876, 0.1],
        [s * 0.308, -0.34, 0.11],
        [s * 0.493, -0.091, 0.13],
        [s * 0.293, 0.59, 0.11],
        [0, 0.958, 0.1],
      ],
      0.042,
      brass,
      0.82,
      21,
    )
    b.stem(
      [
        [0, 0.11, 0.146],
        [s * 0.217, 0.403, 0.166],
        [s * 0.492, 0.875, 0.083],
      ],
      0.043,
      ruby,
      0.11,
      17,
    )
    b.egg(s * 0.205, -0.033, 0.161, 0.168, 0.104, 0.049, black, 0, s * 0.062, s * 0.184)
    b.gem(s * 0.204, -0.034, 0.21, 0.04, 0.094, ruby)
    for (let j = 0; j < 3; j++)
      b.post(s * (0.049 + j * 0.089), -0.426, 0.161, 0.027, 0.359 - j * 0.066, brass, 1, 6)
  }
  b.gem(0, 0.642, 0.17, 0.094, 0.211, ruby)
  return b.finish()
}
function pendulum() {
  const b = atelier()
  // Marionette controller, fixed hooks at each end of the crossbar.
  for (const s of sides) {
    b.stem(
      [
        [0, 0, 0],
        [s * 0.736, 0.039, 0],
        [s * 1.24, -0.138, 0],
      ],
      0.113,
      bronze,
      0.64,
      14,
    )
    b.stem(
      [
        [0, 0.075, 0],
        [s * 0.736, 0.091, 0],
        [s * 1.24, -0.085, 0],
      ],
      0.046,
      brass,
      0.46,
      14,
    )
    b.gem(1.24 * s, -0.131, 0, 0.123, 0.239, ruby)
  }
  b.post(0, 0.11, 0, 0.194, 0.246, brass)
  b.gem(0, 0.073, 0.136, 0.131, 0.233, ivory)
  return b.finish()
}

export function clockwork(root, pipe) {
  const mat = enamel(pipe),
    batches = []
  function units(name, g, capacity) {
    if (!g.attributes.color) {
      const a = new Float32Array(g.attributes.position.count * 3),
        c = new T.Color(brass)
      for (let i = 0; i < a.length; i += 3) c.toArray(a, i)
      g.setAttribute('color', new T.BufferAttribute(a, 3))
    }
    const m = new T.InstancedMesh(g, mat, capacity)
    root.add(m)
    batches.push(m)
    m.visible = m.frustumCulled = false
    m.name = name
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.setColorAt(0, new T.Color())
    m.instanceColor.setUsage(T.DynamicDrawUsage)
    m.count = 0
    return m
  }
  const keys = units('WardKey', key(), 9),
    links = units('Manacles', link(), 150)
  const stakes = units('Palisade', gate(), 56)
  const bars = units('Controller', pendulum(), 8),
    ivories = units('Keyboard', piano(), 8)
  const cage = units('MusicBox', rib(), 12)
  const pipes = units('Organ', organ(), 16),
    deaths = units('Escutcheon', deathPlate(), 2)
  const pivot = new T.Object3D(),
    col = new T.Color(),
    mx = new T.Matrix4(),
    point = new T.Vector3()
  const mobile = matchMedia('(pointer: coarse)').matches
  let still = false
  function put(m, silver, heat, dim = 1, parent) {
    if (m.count >= m.instanceMatrix.array.length / 16) throw Error('clockwork capacity: ' + m.name)
    pivot.updateMatrix()
    m.setColorAt(m.count, col.setRGB(silver, heat * (still ? 0.43 : 1), dim))
    m.setMatrixAt(m.count++, parent ? mx.multiplyMatrices(parent, pivot.matrix) : pivot.matrix)
  }
  function begin(reduced) {
    still = reduced
    for (const m of batches) m.count = 0
  }
  function finish() {
    for (const m of batches) {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true
    }
  }
  function flash(d) {
    return smooth(-0.031, 0.011, d) * (1 - smooth(0.043, 0.37, d))
  }
  function tomb(a, i, lid, scale) {
    if (scale < 0.01) return
    const t = a.t,
      first = a.marks[0],
      white = first.white === i
    const dt = t - first.time
    const strike = flash(dt),
      shut = smooth(0, 0.39, dt)
    const release = a.sealed || white ? 0 : smooth(0.061, 0.59, dt)
    const turn = smooth(-0.173, 0.043, dt)
    const latch = white ? 1 : 0
    const k = white ? 1 - smooth(0.04, 0.44, dt) : 1 - release
    if (k > 0.002) {
      pivot.position.set(0, 0.56 + 2.13 * (1 - turn) + 0.21 * strike, 0)
      pivot.rotation.set(0, PI * 0.73 * (1 - turn) + shut * PI * 0.5, 0)
      pivot.scale.setScalar(k * (white ? 1.31 : 0.85))
      put(keys, latch, strike, 1, lid)
    }
    // The crossed manacles follow the lid right up to the click. When
    // the wrong grave opens the two halves recoil towards their cleats.
    if (!white && !a.sealed && t > 2.18) {
      const show = smooth(2.18, 2.69, t)
      pivot.position.set(0, -0.048, 0.052)
      pivot.rotation.set(PI / 2, 0, 0)
      pivot.scale.setScalar(show)
      put(deaths, 0, flash(t - a.beats[1]), 1, lid)
    }
    // Loose links fly off the four broken ends, in the space of the lid.
    if (!a.sealed && !white && dt > 0.081 && dt < 0.588) {
      const age = (dt - 0.081) / 0.507
      for (const s of sides)
        for (const r of sides)
          for (let j = 0; j < 2; j++) {
            const fling = age * (1.36 + j * 0.41)
            pivot.position.set(
              s * (0.217 + fling),
              0.69 + (1 - age) * fling * 2.97,
              r * (0.367 + 0.53 * fling),
            )
            pivot.rotation.set(age * 6 * r, j + age * 5 * s, 0.39 + fling * r)
            pivot.scale.setScalar(1.24 * (1 - smooth(0.34, 1, age)))
            put(links, 0, strike + 0.58, 1, lid)
          }
    }
    const dim = 1 - smooth(0.28, 0.57, dt)
    if (!a.sealed && !white && dim <= 0.003) return
    for (const s of sides)
      for (let j = -9; j <= 9; j++) {
        const twist = j / 9
        const span =
          a.sealed || white ? twist : twist + Math.sign(twist || s) * release * (1 - abs(twist))
        const slack = sin(PI * abs(span))
        const y = 0.68 + 0.033 * s - 0.18 * abs(span) + (0.18 * (1 - turn) + 0.419 * release) * slack
        pivot.position.set(0.811 * span * s, y, 1.43 * span)
        pivot.rotation.set(1.57 + 0.33 * release, s * 0.517, (j * PI) / 2 + release * j, 'YXZ')
        pivot.scale.setScalar(k * 0.88)
        if (k > 0.01) put(links, white || a.sealed ? 1 : 0, strike + 0.29 * shut, 1, lid)
      }
  }
  function cemetery(a) {
    const first = a.marks[0]
    if (!first) return
    const t = a.t,
      second = a.marks[1]
    if (a.sealed || !second || second.canceled || second.kind !== 'revenant') return
    const u = t - second.time
    const c = cos(second.yaw),
      s = sin(second.yaw)
    const hide = 1 - smooth(0.158, 0.674, u)
    const count = mobile ? 6 : 8
    // Two broken iron gates rise only from the two expanded octagons.
    for (let i = 0; i < 3; i++) {
      if (i === first.white) continue
      const q = second.nodes[i]
      for (const side of sides) {
        for (let j = 0; j < count; j++) {
          const v = (2 * j) / (count - 1) - 1
          const z = (second.long - 0.91) * v
          const x = side * (second.r - 0.31)
          const X = q.x + c * x + s * z,
            Z = q.z - s * x + c * z
          if (X * X + Z * Z > 198) continue
          if ((i === 1 ? 1 : -1) * side * (1 - first.white) > 0) continue
          const lag = abs(v) * 0.18
          const prep = smooth(-0.85 + lag, -0.39 + lag, u)
          const up = smooth(-0.059, 0.072, u)
          const h = hide * (0.22 * prep + up * (1.72 - 0.59 * abs(v) + 0.16 * cos(PI * j)))
          if (h < 0.004) continue
          pivot.position.set(X, 0.02, Z)
          pivot.rotation.set(0, second.yaw, side * 0.154 * up, 'YXZ')
          pivot.scale.set(0.96, h, 0.94)
          put(stakes, 0, flash(u), 0.68 + 0.32 * up)
        }
      }
    }
  }
  function controller(x, y, z, yaw, roll, k, white, heat, wire) {
    if (k < 0.05) return
    pivot.position.set(x, y, z)
    pivot.rotation.set(0, yaw, roll, 'YXZ')
    pivot.scale.setScalar(k)
    put(bars, +white, heat, white ? 1 : 0.8)
    for (const side of sides) {
      point.set(side * 1.24, -0.131, 0).applyMatrix4(pivot.matrix)
      wire(side, point)
    }
  }
  function box(a, top, size, camera) {
    const t = a.t,
      end = 1 - smooth(19.74, 21.35, t)
    const open = smooth(0.61, 2.16, t) * end
    if (open <= 0.001) return
    const dt = t - a.beats[6]
    const phase = dancer(a, t)
    const wind = smooth(13.94, 18.76, t)
    const drop = smooth(-0.36, 0, dt)
    const beat = a.beats[min(6, a.fired)]
    const target = dancer(a, beat)
    const move = t - a.beats[max(0, a.fired - 1)]
    const bang = flash(move)
    const hush = (still ? 0.24 : 0.62) * smooth(-0.48, -0.12, dt) * (1 - smooth(-0.08, 0.0, dt))
    const count = max(0, a.fired - 1) + (a.fired ? smooth(0, 0.57, move) : 0)
    // The silver key is the destination. It strikes the lock exactly on
    // the downbeat, even if the two dancers are still exchanging positions.
    const mark = a.marks[a.fired] || a.marks[a.fired - 1]
    if (mark) {
      const k = smooth(mark.start, mark.start + 0.188, t) * (1 - smooth(-0.041, 0.126, t - mark.time))
      if (k > 0.007) {
        const sink = smooth(-0.27, 0, t - mark.time)
        pivot.position.set(mark.x, 4.98 - 4.89 * sink + 0.48 * (1 - k), mark.z)
        pivot.rotation.set(
          0,
          camera + 0.49 * sin(PI * mark.index + 3.14 * k) + sink * PI * 0.76,
          -0.1 * (1 - sink),
          'YXZ',
        )
        pivot.scale.setScalar(1.23 * k)
        put(keys, 1, bang, 0.92)
      }
    }
    // Ivory keys respond in octaves. The pipes answer with a short lift,
    // and rise in unison when the case is about to come down.
    for (let j = 0; j < 8; j++) {
      const theta = phase + (TAU * j) / 8
      const active = Math.round(((target - theta) * 8) / TAU) % 8 === 0
      const pedal = bang * (j % 2 ? 0.91 : 0.39)
      pivot.position.set(0, -0.149 - 0.39 * pedal, 0)
      pivot.rotation.set(-0.012 * pedal, theta, 0, 'YXZ')
      const scale = 0.819 + 0.181 * open
      pivot.scale.set(scale, open, scale)
      put(ivories, 0, (active ? 0.165 : 0) + bang * 0.47, (0.59 + 0.21 * open) * (1 - hush))
    }
    for (let j = 0; j < 16; j++) {
      const theta = (TAU * j) / 16
      const far = smooth(-0.06, 0.68, -cos(theta - camera))
      const note = 0.5 + 0.5 * cos(2 * theta + PI * count)
      const beatLift =
        max(
          smooth(-0.52, -0.086, t - beat) * (1 - smooth(0.02, 0.38, t - beat)),
          1 - smooth(0.013, 0.84, move),
        ) * (a.fired === 0 ? 0 : 1)
      const rise = (0.23 + 0.3 * note + 0.31 * beatLift + 0.72 * wind + 0.61 * bang) * open * far
      if (rise < 0.003) continue
      pivot.position.set(18.31 * sin(theta), -0.12, 18.31 * cos(theta))
      pivot.rotation.set(0, theta + PI, 0)
      pivot.scale.set(1.37, rise * (j % 2 ? 0.92 : 1.33), 1.37)
      put(pipes, 0, bang * 0.64, (0.379 + 0.26 * wind + 0.24 * bang) * far * (1 - hush))
    }
    const grow = smooth(14.38, 17.3, t) * size
    if (grow < 0.003) return
    const last = dancer(a, a.beats[6])
    const openDoor = smooth(-0.5, 0.12, dt)
    const breakOut = smooth(0.094, 0.81, dt)
    const height = top + 7.86 * size
    pivot.position.set(0, height - 0.29 * grow, 0)
    pivot.rotation.set(0, a.view + 2 * wind * PI + smooth(0.11, 0.56, dt) * PI, 0)
    pivot.scale.setScalar(2.06 * grow)
    put(keys, 0, 0.64 * flash(dt) + 1.42 * flash(dt - 0.38))
    const n = mobile ? 8 : 11
    for (let i = 0; i < n; i++) {
      const yaw = barAngle(last, i, n)
      // Steel tips fold down around the stage, then shear off at the
      // setting. The aperture always faces the last dance partner.
      const k = grow * (1 - smooth(0.63, 1.54, dt))
      if (k < 0.01) continue
      const pitch = -0.22 * (1 - drop) - 0.085 * (1 - openDoor) - breakOut * 0.18
      const fall = smooth(0.07, 1.24, dt)
      const direction = i % 2 ? 1 : -1
      const stretch = 1 + 0.22 * breakOut
      // Offset the hinge by the actual chain length, with the tip just
      // clear of the deck on contact. The mechanism unlocks outwards.
      pivot.position.set(0, height, 0)
      pivot.rotation.set(pitch, yaw + direction * 0.09 * breakOut, fall * 0.12 * direction, 'YXZ')
      pivot.scale.set(k, 0.789 * k * (1 - 0.18 * fall), k * stretch * (0.6 + 0.4 * wind))
      // Negative state carries elapsed seconds for the rising reflection.
      const lit = dt > 0 && dt < 0.74 && !still
      put(cage, lit ? -1 - dt : 0, 0.86 * flash(dt), (0.49 + 0.51 * drop) * (1 - 0.55 * hush))
    }
  }
  return { begin, finish, tomb, controller, box, cemetery }
}
