import * as T from 'three'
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

// Four tips fall clear of the diamond. The far rank peels away a
// fraction later, like the closing ribs of a fan. The central footprint
// always remains visible, including while the second print opens.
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
  function strike(m, d, j, dx, dz, l, large, glass, rank, budget) {
    const k = 1216 + j * 17 + rank * 523
    const homeX = m.x + dx,
      homeZ = m.z + dz
    const r = hypot(dx, dz),
      ux = dx / r,
      uz = dz / r
    if (hypot(homeX, homeZ) > rim - 0.08) return
    const sign = m.i % 2 ? 1 : -1
    const offset = rank ? rank * 0.048 + noise[k] * 0.075 : 0.0
    const age = d - offset
    const life = gate(age, glass ? -0.74 : -0.89, -0.57, 0.134, glass ? 0.38 : 0.48)
    if (life < 0.003) return
    // A lifting catch and a brief hang before the downward acceleration.
    const release = s(-0.74, -0.49, age)
    const start = glass ? 0.294 : 0.35
    const q = s(-start, 0, age)
    const dive = Math.min(1, max(0, (age + start) / start)) ** 2.42
    const pull = 1 - q
    const sway = sign * (glass ? 0.46 : 1.18) * pull
    const fall = 1 - dive
    const bank = large ? 0.22 : 0.13
    const fallHeight = (glass ? 2.47 : 3.33) + 0.48 * rank + noise[k + 2] * 1.03 + 0.68 * release
    const lodgement = s(-0.021, 0.047, age)
    const y = fallHeight * fall - 0.12 * l * lodgement
    const x = homeX + ux * bank * fallHeight * fall - uz * sway
    const z = homeZ + uz * bank * fallHeight * fall + ux * sway
    const tilt = bank + 0.13 * pull + 0.083 * exp(-max(0.0, age) * 22) * sin(max(0, age) * 59)
    axis.set(-tilt * ux + uz * sway * 0.32, -1, -tilt * uz - ux * sway * 0.32).normalize()
    const light = gate(age, -0.4, -0.089, 0.009, 0.199)
    const spin = 0.29 * sign + 0.52 * j + pull * sign * 1.35
    if (large) {
      item.quaternion.setFromUnitVectors(up, axis)
      item.rotateY(spin)
      item.position.set(x, y, z).addScaledVector(axis, -l)
      item.scale.set(l * 0.86, l, l * 0.86)
      item.updateMatrix()
      swords.setMatrixAt(swords.count, item.matrix)
      swords.setColorAt(swords.count++, paint.setRGB(life, light, noise[k]))
      spark(item.position.x, item.position.y, item.position.z, l * 0.27, 1, 0.11, life * 0.39, spin)
      spark(x, y + 0.11, z, 0.34 + 0.58 * light, 1, 0.0, life * (0.24 + 0.53 * light), spin)
      if (age > -0.28 && age < 0.22) stream.plunge(x, y, z, axis, l, age, j)
    } else kit.blade(x, y, z, axis.x, axis.y, axis.z, l, 0.86, spin, life, 0.29 + light * 0.53, noise[k])
    if (age < 0 || age > 0.69) return
    const burst = exp(-age * 12.7)
    spark(homeX, 0.07, homeZ, large ? 1.98 : 0.87, 0, 0.02, 0.59 * burst, spin)
    spark(homeX, 0.17, homeZ, large ? 1.65 : 0.91, 1, 0.06, 0.89 * burst, spin)
    // Slivers fan out from the buried tip and lift off the guard as it breaks.
    const n = (large ? 24 : 5) * budget
    for (let i = 0; i < n; i++) {
      const seed = k + 39 * i
      const shatter = i % 3 === 2,
        h = age - (shatter ? 0.143 : 0) - 0.076 * noise[seed]
      if (h < 0) continue
      const v = shatter ? l * (0.45 + 0.52 * noise[seed + 3]) : 0
      const Y = v + h * ((shatter ? 2 : 3.11) + noise[seed + 2] * (large ? 5.7 : 3.2) - 13 * h)
      if (Y <= 0) continue
      const push = (1 - exp(-h * 5.4)) * (0.31 + noise[seed + 1] * (large ? 1.86 : 0.81))
      const lateral = push * sin(11.18 * i + k)
      const X = homeX + ux * (push + bank * v) + uz * lateral
      const Z = homeZ + uz * (push + bank * v) - ux * lateral
      const wid = (0.019 + 0.071 * noise[seed + 5]) * (large ? 1 : 0.57) * (1 - s(0.21, 0.46, h))
      gem(
        X,
        Y,
        Z,
        wid,
        wid * (1.7 + 4.9 * noise[seed + 4]),
        wid * 0.47,
        ux + h * 5,
        spin + i,
        uz + h * 6,
        0x9ee8ff,
      )
      if (i % 2) spark(X, Y, Z, wid * 4, 1, 0, 0.56, spin + h)
    }
  }
  return (a, budget) => {
    swords.visible = false
    swords.count = 0
    if (!a?.hardOnly) return
    const glass = a.id === 'palace'
    for (const m of a.spots) {
      const d = a.t - m.time
      if (!m.refuge || d < -0.92 || d > 0.84 || m.i < a.clearedBeats) continue
      for (let j = 0; j < 4; j++) {
        const u = j === 0 ? m.w : j === 2 ? -m.w : 0
        const v = j === 1 ? m.h : j === 3 ? -m.h : 0
        const dx = u * m.c + v * m.s,
          dz = v * m.c - u * m.s
        const open = gate(d, -0.84, -0.47, -0.036, 0.21)
        spark(m.x + dx, 0.13, m.z + dz, 0.59, 1, 0.07, open, a.t + j)
        strike(m, d, j, dx * 1.12, dz * 1.12, glass ? 1.87 : 2.93, true, glass, 0, budget)
      }
      if (glass) continue
      const rows = pipe.touch ? 2 : 3
      for (let rank = 1; rank <= rows; rank++) {
        const count = rank === 1 ? 8 : rank === 2 ? 16 : 24
        for (let j = 0; j < count; j++) {
          const theta = m.yaw + ((j + 0.5) * 2 * PI) / count + 0.07 * sin(4.72 * j)
          const r = rank === 1 ? 4.33 : rank === 2 ? 6.5 : 9.3
          const radius = r + 0.69 * noise[81 + 13 * j]
          const scale = rank === 1 ? 2.61 : 1.69
          strike(
            m,
            d,
            j,
            cos(theta) * radius,
            sin(theta) * radius,
            scale * (0.74 + 0.61 * noise[151 + j]),
            rank === 1,
            false,
            rank,
            budget,
          )
        }
      }
    }
    swords.visible = swords.count > 0
    if (swords.visible) swords.instanceMatrix.needsUpdate = swords.instanceColor.needsUpdate = true
  }
}
