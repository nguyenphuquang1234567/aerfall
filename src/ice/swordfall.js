import * as T from 'three'
import { mirrorBlades } from './mirrorBlades'
import { smooth as s } from '../combat'
import { rim } from '../rift/duel'
import { gate } from './actor'
import { atelier, enamel, exhibit } from './enamel'
const { sin, cos, PI, max, min, hypot, exp } = Math

// A ridged four-sided blade. Two split quillons follow the profile of the
// queen's crown, ending in separate fins around a suspended central jewel.
function royalBlade(small) {
  const { plume, grid, finish } = atelier(small)
  grid(16, 8, 0xa1d7ff, 5, (t, a, c, b) => {
    const w = (1 - t ** 3.61) * (0.076 + 0.046 * exp(-13 * t) + 0.018 * exp(-((t - 0.25) ** 2) * 149))
    return [w * c, t, 0.047 * b * (1 - t * t) * (1 - 0.28 * Math.abs(c))]
  })
  for (const side of [-1, 1]) {
    const tine = (p, band, depth = 0) =>
      plume(
        p.map(([x, y, r]) => [side * x, y, depth, r, 0.61 * r]),
        0xd9faff,
        band,
        13,
        6,
        0,
        [0, 0, 1],
      )
    tine(
      [
        [0.003, 0.006, 0.021],
        [0.087, -0.032, 0.047],
        [0.206, -0.017, 0.032],
        [0.286, -0.071, 0.014],
        [0.332, -0.161, 0.0001],
      ],
      6,
    )
    tine(
      [
        [0.05, 0.003, 0.024],
        [0.126, 0.061, 0.034],
        [0.208, 0.048, 0.023],
        [0.267, 0.084, 0.019],
        [0.303, 0.182, 0.0001],
      ],
      7,
    )
    tine(
      [
        [0.06, 0.001, 0.019],
        [0.139, -0.087, 0.019],
        [0.211, -0.126, 0.011],
        [0.249, -0.217, 0.001],
      ],
      7,
    )
    tine(
      [
        [0.039, 0.106, 0.024],
        [0.09, 0.144, 0.018],
        [0.16, 0.142, 0.014],
        [0.186, 0.228, 0.001],
      ],
      6,
    )
    tine(
      [
        [0, -0.15, 0.013],
        [0.041, -0.231, 0.016],
        [0.033, -0.278, 0.015],
        [0, -0.36, 0.001],
      ],
      6,
    )
    for (const sideZ of [-1, 1]) {
      tine(
        [
          [0, -0.093, 0.009],
          [0.078, 0.017, 0.012],
          [0.024, 0.117, 0.009],
          [0, 0.29, 0.001],
        ],
        7,
        sideZ * 0.049,
      )
      tine(
        [
          [0.008, 0.058, 0.005],
          [0.048, 0.181, 0.006],
          [0.031, 0.28, 0.006],
          [0, 0.43, 0.001],
        ],
        6,
        sideZ * 0.042,
      )
    }
  }
  plume(
    [
      [0, -0.392, 0, 0.0001],
      [0, -0.274, 0, 0.029],
      [0, -0.191, 0, 0.024],
      [0, -0.11, 0, 0.027],
      [0, 0.056, 0, 0.044],
    ],
    0xaddfff,
    6,
    17,
    7,
  )
  grid(4, 6, 0x7efbff, 8, (t, a, c, b) => [
    0.051 * sin(PI * t) * c,
    t * 0.158 - 0.082,
    0.089 * sin(PI * t) * b,
  ])
  return finish()
}
const glass = `
  vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+vec3(.000001));
  vec3 T=reflect(-v,N);
  float bevel=smoothstep(.58,.995,abs(cos(6.283185*band.w)));
  float flash=albedo.y;
  float ribbon=pow(max(.001,1.-abs(.51*T.x+T.y-.3)),17.);
  float line=exp(-abs(model.x)*213.);
  float h=band.z;
  float streak=exp(-abs(h-.47-.49*sin(6.83*play+albedo.z)-.5*model.x)*29.);
  float g=.16+.44*key+.35*ribbon+.38*strand;
  vec3 edgeBlue=vec3(.67,1.38,2.18);
  c=mix(vec3(.004,.016,.094),vec3(.041,.29,.72),g);
  c+=edgeBlue*(.061+.47*bevel+.53*line+.42*streak+.19*fres+.79*spec);
  c+=vec3(.13,.47,.94)*pow(max(.0001,1.-flake.r),8.);
  if (band.x>5.5)c=vec3(.03,.124,.32)+vec3(.39,.82,1.27)*(g*g+.56*bevel+.43*streak);
  if (band.x>6.5)c=vec3(.123,.079,.037)+vec3(1.15,.71,.29)*(.31+.61*g*g+.19*bevel+.36*spec);
  if (band.x>7.5)c=vec3(.03,1.3,2.38)+edgeBlue*(.39+.87*spec);
  c+=edgeBlue*flash*(.22+.51*bevel+.56*h);
  float burn=1.29*albedo.x-.23-.35*flake.b-.29*flake.r-.37*band.z;
  if(burn<.0)discard;
  c+=edgeBlue*exp(-burn*47.);
  if (z<1.24) discard;
  c=mix(texture2D(sceneMap,uv).rgb,c*vec3(.47,.56,.72),smoothstep(1.24,3.61,z));
`

export function swordfall(ctx, kit, stream) {
  const { pipe, spark, gem, noise } = ctx
  const swords = exhibit(
    ctx,
    'Winter Solstice · crown swords',
    royalBlade(pipe.touch),
    enamel(ctx, {}, '', 'albedo=instanceColor;', glass),
    24,
  )
  const item = new T.Object3D(),
    paint = new T.Color()
  swords.setColorAt(0, paint)
  swords.instanceColor.setUsage(T.DynamicDrawUsage)
  const up = new T.Vector3(0, 1, 0),
    axis = new T.Vector3()
  const mirrors = mirrorBlades(ctx, stream)
  const face = new T.Vector3(),
    across = new T.Vector3(),
    basis = new T.Matrix4()
  // A blade is addressed by its tip on the lake. Banking changes the
  // approach, never the hit point. Large swords have a drawn-back pose, a
  // fast power stroke, burial, flex on the tang and a short held silhouette.
  function hammer(a, m, t, x, z, length, lean, depth, delay, stroke, j, weight, budget) {
    const age = t - delay
    if (age < (weight ? -0.84 : -0.52) || age > 0.64 || hypot(x, z) > rim + 1e-6) return
    const k = 3021 + 71 * m.i + 13 * j
    const quiet = weight ? -0.79 + noise[k] * 0.086 : -0.51 + 0.19 * noise[k]
    const hold = weight ? 0.223 + 0.083 * noise[k + 1] : 0.083 + 0.12 * noise[k + 2]
    const life = gate(age, quiet, quiet + 0.148, hold, hold + (weight ? 0.213 : 0.169))
    if (life < 0.005) return
    const pull = s(quiet, -stroke - 0.065, age)
    const u = min(1, max(0, (age + stroke) / stroke))
    const hit = max(0, age)
    const flex = sin(hit * 61) * exp(-hit * 17)
    const drop = 1 - u ** (weight ? 2.41 : 1.93)
    const brace = 1 - s(-stroke, 0.001, age)
    const wind = 1 - pull
    const poised = weight
      ? 2.63 + 1.91 * pull + 1.46 * noise[k + 3]
      : 4.7 + 5.7 * noise[k + 1] + 1.24 * pull
    const h = drop * poised
    const buried = length * (weight ? 0.226 : 0.167) * s(0, 0.028, age)
    const skew = lean * (1 + 0.39 * wind) + flex * 0.092
    const y = h - buried + 0.052 * flex
    const X = x + y * lean + 0.4 * lean * wind
    const Z = z + y * depth
    axis.set(-skew, -1, -depth - 0.27 * wind + 0.051 * flex).normalize()
    const fire = gate(age, -stroke - 0.039, -0.053, 0.019, 0.148)
    const roll = (weight ? 0.21 : 0.63) * sin(j * 3.17 + m.i) + 0.79 * wind + brace * 0.47
    if (weight) {
      face.set(a.s, 0, a.c)
      across.crossVectors(axis, face).normalize()
      face.crossVectors(across, axis)
      item.quaternion.setFromRotationMatrix(basis.makeBasis(across, axis, face))
      item.rotateY(roll)
      item.position.set(X, y, Z).addScaledVector(axis, -length)
      item.scale.set(length * 0.86, length, length * 0.94)
      item.updateMatrix()
      swords.setMatrixAt(swords.count, item.matrix)
      swords.setColorAt(swords.count++, paint.setRGB(life, fire, noise[k + 1]))
      spark(
        item.position.x,
        item.position.y,
        item.position.z,
        length * 0.22,
        1,
        0.06,
        life * (0.29 + 0.45 * fire),
        roll,
      )
      spark(X, y + 0.16, Z, 0.46 + fire * 1.92, 1, 0.01, life * (0.46 + 0.63 * fire), -0.32)
    } else
      kit.blade(X, y, Z, axis.x, axis.y, axis.z, length, 1.11, roll, life, 0.13 + 0.57 * fire, noise[k])
    if (fire > 0.001 && (weight || j % 3 === 0)) stream.plunge(X, y, Z, axis, length, age, j, true)
    if (age < 0) return
    const burst = exp(-hit * 14.2)
    const l = weight ? length * 0.61 : 0.67
    spark(x, 0.18, z, l, 1, 0.063, burst, 0.14)
    spark(x, 0.21, z, l * 0.74, 2, 0.013, burst * 0.8)
    // The first chips are ejected sideways. The gold quillons throw off
    // smaller, slower glints when the weapon itself breaks apart.
    for (let i = 0; i < (weight ? 37 : 4) * budget; i++) {
      const seed = k + 19 * i
      const split = weight && i % 4 === 1
      const v = age - (split ? hold : 0) - 0.046 * noise[seed + 1]
      if (v <= 0) continue
      const yaw = 6.28 * noise[seed]
      const speed = (weight ? 1 : 0.57) * (4 + noise[seed + 2] * 14)
      const d = speed * (1 - exp(-5.4 * v)) * 0.21
      const above = split ? length * (0.51 + 0.32 * noise[seed + 4]) : 0
      const Y = above + v * (speed * 0.74 - 20.8 * v)
      if (Y < 0.02) continue
      const X = x + cos(yaw) * d + lean * (above - d * 0.54),
        Z = z + sin(yaw) * d + depth * above
      const w = (0.021 + 0.058 * noise[seed + 6]) * (1 - s(0.12, 0.37, v))
      gem(
        X,
        Y,
        Z,
        w,
        w * (1.4 + 6.3 * noise[seed + 3]),
        w * 0.41,
        v * 8.91,
        yaw,
        lean + v * 3.5,
        split ? 0xffdf92 : 0xb2eaff,
      )
      if (i % 2 === 0) spark(X, Y, Z, w * 5, 1, split ? 0.49 : 0.02, 0.64, roll + v)
    }
  }
  const strokes = [0.186, 0.133, 0.17, 0.212]
  const lengths = [5.86, 4.83, 4.15, 6.71]
  const sweeps = [0.79, 0.61, 0.44, 0.18]
  const crossingDelay = [0, 0.093, 0.152, 0.081]
  // Single broad draw, crossed cut, travelling triple, descending throne.
  // Secondary tips follow the same parabolas as the damaging red paths.
  function carve(a, m, d, budget) {
    const i = m.i,
      other = m.crossing
    const sign = (i % 2 ? -1 : 1) * (other ? -1 : 1)
    const n = other ? (i === 2 ? 4 : 1) : i < 2 ? 1 : i === 2 ? 3 : 7
    for (let j = 0; j < n; j++) {
      const lane = (other ? 1.64 : 0) + (j % 2 ? 1 : -1) * Math.ceil(j * 0.5) * (i === 2 ? 2.64 : 2.17)
      const dx = m.bend * lane * lane
      const x = m.x + m.c * dx + m.s * lane,
        z = m.z - m.s * dx + m.c * lane
      const delay = (other ? crossingDelay[i] : 0) + (j === 0 ? 0 : j === 1 ? 0.062 : 0.124 + 0.033 * j)
      const main = j === 0 || (!other && i === 2)
      const length = j === 0 ? (other ? 4.23 : lengths[i]) : i === 2 ? 3.81 : 2.47 + 0.77 * sin(j)
      const sweep = sign * sweeps[i] + 0.063 * lane
      hammer(
        a,
        m,
        d,
        x,
        z,
        length,
        sweep * a.c - 0.16 * a.s,
        -sweep * a.s - 0.16 * a.c,
        delay,
        strokes[i],
        j,
        main,
        budget,
      )
    }
  }
  // Two broken curtains, with different slopes and gaps. Their commanding
  // blade is always outside the shelter and leans away from the player.
  function hail(a, m, d, budget) {
    const sign = m.i === 6 ? 1 : -1
    const count = pipe.touch ? 23 : 43
    for (let j = 0; j < count; j++) {
      const k = 2814 + j * 13 + m.i * 94
      const row = j === 0 ? 0 : j < 6 ? 1 : j < 18 ? 2 : 3
      const side = j === 0 ? sign : j < 6 ? -sign : j % 3 ? sign : -sign
      const across = side * (j === 0 ? 2.86 : 2.53 + noise[k + 1] ** 1.4 * (1.44 + row * 2.82))
      const forward = j === 0 ? -0.61 : (noise[k + 2] - 0.57) * 16.41
      let x = m.x + across * a.c + forward * a.s,
        z = m.z - across * a.s + forward * a.c
      // A shelter can touch the rim. Keep a primary impact in the arena
      // on that frame, beyond even the longest corner of the diamond.
      const inward = !row && hypot(x, z) > rim
      if (inward) {
        const shift = 2.86 / hypot(m.x, m.z)
        x = m.x * (1 - shift)
        z = m.z * (1 - shift)
      }
      const delay =
        (row === 0 ? 0 : row === 1 ? 0.044 : row === 2 ? 0.169 : 0.282) + noise[k] * (row ? 0.08 : 0)
      const lean = side * (row === 0 ? 0.53 : 0.07 + 0.42 * noise[k + 4])
      const length =
        row === 0 ? 5.46 : row === 1 ? 3.35 + noise[k + 5] * 1.22 : 1.43 + noise[k + 6] * 2.06
      hammer(
        a,
        m,
        d,
        x,
        z,
        length,
        inward ? (x - m.x) * 0.18 : lean * a.c - 0.17 * a.s,
        inward ? (z - m.z) * 0.18 : -lean * a.s - 0.17 * a.c,
        delay,
        0.128 + 0.097 * noise[k + 2],
        j,
        row === 0 || j === 1,
        budget,
      )
    }
  }
  return (a, budget) => {
    swords.visible = false
    swords.count = 0
    mirrors(a, budget)
    if (a?.id !== 'solstice') return
    for (const m of a.spots) {
      const d = a.t - m.time
      if (d < -0.92 || d > 0.95 || m.i < a.clearedBeats) continue
      if (m.bend) carve(a, m, d, budget)
      if (m.refuge) hail(a, m, d, budget)
      if (m.i === 8)
        hammer(
          a,
          m,
          d,
          m.x,
          m.z,
          7.24,
          -0.21 * a.c - 0.183 * a.s,
          0.21 * a.s - 0.183 * a.c,
          0,
          0.152,
          7,
          true,
          budget,
        )
    }
    swords.visible = swords.count > 0
    if (swords.visible) swords.instanceMatrix.needsUpdate = swords.instanceColor.needsUpdate = true
  }
}
