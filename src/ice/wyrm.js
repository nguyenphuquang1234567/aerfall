import * as T from 'three'
import { TAU, rng } from '../mesh'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { atelier, enamel, exhibit } from './enamel'

const { sin, cos, PI, max, min, exp } = Math
const ivory = 0xd1efff,
  jade = 0x1bcfb9,
  frost = 0x71dafe,
  blue = 0x147caa,
  navy = 0x163975,
  dusk = 0x080f32,
  bronze = 0xb87434,
  gold = 0xffdc7b
const bones = 54,
  span = 33

function anatomy(small) {
  const { plume: P, oval: O, grid: G, finish } = atelier(small)
  // The skull tapers to a raised nose bridge and a separate hinged mandible.
  O(0, 0.18, 0, 1.23, 1.06, 1.5, blue, 0, 18)
  O(0, 0.046, 1.16, 0.745, 0.553, 1.43, ivory, 0, 15)
  O(0, -0.22, 1.36, 0.79, 0.22, 1.39, dusk, 3, 14)
  O(0, 0.03, 2.29, 0.62, 0.355, 0.51, navy, 0, 13)
  O(0, -0.424, 1.36, 0.761, 0.234, 1.365, ivory, 0, 14, 1)
  O(0, -0.282, 1.34, 0.683, 0.137, 1.342, 0x230c2b, 3, 12, 1)
  O(0, -0.32, 1.33, 0.316, 0.158, 0.842, 0x822960, 0, 10, 1)
  O(0, -0.35, 0.434, 0.412, 0.41, 0.394, 0x80ffff, 2, 10)
  P(
    [
      [0, 0.74, 2.12, 0.02],
      [0, 0.92, 1.06, 0.26],
      [0, 1.36, -0.25, 0.39],
      [0, 1.84, -1.63, 0.087],
      [0, 1.99, -2.38, 0.001],
    ],
    ivory,
    0,
    22,
    12,
  )
  for (const side of [-1, 1]) {
    function line(points, col, mat = 0, n = 15, m = 8, joint = 0) {
      P(
        points.map(([x, ...r]) => [x * side, ...r]),
        col,
        mat,
        n,
        m,
        joint,
      )
    }
    // Inner fangs meet the raised lip in the resting pose.
    for (let j = 0; j < 4; j++) {
      const x = 0.084 + 0.119 * j,
        z = 2.76 - 0.122 * j * j * 0.27
      const h = j === 3 ? 0.45 : 0.19 + j * 0.025
      line(
        [
          [x, -0.17, z, 0.079],
          [x + 0.014, -0.19 - h * 0.48, z + 0.06, 0.052],
          [x - 0.025, -0.17 - h, z + 0.015, 0.003],
        ],
        ivory,
        0,
        8,
        9,
      )
      line(
        [
          [x, -0.365, z - 0.06, 0.081],
          [x - 0.01, -0.28, z - 0.04, 0.059],
          [x - 0.023, -0.372 + h * 0.68, z - 0.08, 0.003],
        ],
        ivory,
        0,
        8,
        9,
        1,
      )
    }
    // Lateral breathing slit, nose armour, two rows of staggered canines.
    O(0.43 * side, 0.188, 2.621, 0.135, 0.089, 0.106, dusk, 3, 8)
    line(
      [
        [0.18, 0.22, 2.78, 0.01],
        [0.41, 0.318, 2.61, 0.062],
        [0.59, 0.234, 2.4, 0.05],
        [0.62, 0.184, 2.1, 0.008],
      ],
      gold,
      1,
    )
    line(
      [
        [0.13, -0.15, 2.73, 0.025],
        [0.63, -0.079, 2.4, 0.09],
        [0.78, -0.101, 1.4, 0.1],
        [0.89, 0.08, 0.57, 0.12],
        [1.52, 0.14, -0.62, 0.004],
      ],
      gold,
      1,
      24,
    )
    for (let j = 0; j < 8; j++) {
      const z = 2.39 - j * 0.221,
        x = 0.645 + 0.084 * sin(j * 0.45) - (j > 5 ? 0.049 : 0)
      const l = j === 0 ? 0.82 : 0.33 + 0.18 * (j % 2)
      line(
        [
          [x, -0.12, z, 0.145],
          [x + 0.016, -0.19 - l * 0.48, z, 0.078],
          [x - 0.043, -0.12 - l, z - 0.114, 0],
        ],
        ivory,
        0,
        7,
        7,
      )
      if (j < 6)
        line(
          [
            [x, -0.379, z - 0.072, 0.09],
            [x, -0.242, z - 0.066, 0.052],
            [x, -0.1, z - 0.113, 0],
          ],
          ivory,
          0,
          6,
          6,
          1,
        )
    }
    // The orbital rims, pupils and reflective glints stay rigid as the jaw opens.
    O(side * 0.878, 0.448, 0.973, 0.36, 0.264, 0.424, dusk, 3, 13)
    O(side * 0.96, 0.444, 1.089, 0.265, 0.179, 0.326, 0xff942d, 2, 13)
    O(side * 1.069, 0.46, 1.342, 0.058, 0.152, 0.071, dusk, 3, 8)
    O(side * 1.025, 0.527, 1.367, 0.057, 0.046, 0.04, ivory, 2, 6)
    line(
      [
        [0.467, 0.394, 1.608, 0.048],
        [0.906, 0.586, 1.349, 0.125],
        [1.254, 0.812, 0.614, 0.163],
        [1.44, 0.761, -0.12, 0.092],
        [1.93, 1.25, -1.16, 0.001],
      ],
      navy,
      3,
      24,
    )
    line(
      [
        [0.33, 0.484, 1.703, 0.009],
        [0.776, 0.732, 1.18, 0.16],
        [1.298, 0.997, 0.437, 0.264],
        [1.644, 1.16, -0.53, 0.132],
        [1.91, 1.72, -0.87, 0.003],
      ],
      ivory,
      0,
      24,
      11,
    )
    line(
      [
        [0.58, 0.407, 1.542, 0.026],
        [0.973, 0.67, 1.217, 0.068],
        [1.37, 0.883, 0.41, 0.068],
        [1.82, 1.282, -0.749, 0.002],
      ],
      gold,
      1,
    )
    line(
      [
        [0.721, 0.17, 1.47, 0.005],
        [1.148, 0.274, 1.032, 0.098],
        [1.398, 0.435, 0.373, 0.139],
        [1.77, 0.733, -0.333, 0.001],
      ],
      jade,
      2,
    )
    // Forked antlers with ivory tines and gold sockets.
    line(
      [
        [0.687, 0.787, 0.27, 0.337],
        [0.883, 1.367, -0.43, 0.284],
        [1.52, 1.72, -1.32, 0.23],
        [1.67, 2.37, -2.56, 0.104],
        [1.594, 2.94, -3.3, 0],
      ],
      0xe2faff,
      4,
      30,
      14,
    )
    for (let j = 0; j < 3; j++) {
      const x = [0.89, 1.35, 1.62][j],
        y = 1.31 + j * 0.32,
        z = -0.378 - 0.72 * j
      line(
        [
          [x, y, z, 0.184 - 0.04 * j],
          [x - 0.15, y + 0.61, z - 0.11, 0.099],
          [x + 0.01, y + 0.926, z - 0.536, 0.047],
          [x + 0.02, y + 1.2, z - 1.03, 0],
        ],
        j === 0 ? gold : ivory,
        j === 0 ? 1 : 4,
      )
    }
    for (let j = 0; j < 4; j++) {
      const y = 0.94 + j * 0.11,
        z = -0.156 * j
      O(
        side * (0.72 + j * 0.065),
        y,
        z,
        0.39 - j * 0.028,
        0.186,
        0.381 - j * 0.023,
        j % 2 ? gold : bronze,
        1,
        8,
      )
    }
    line(
      [
        [1.09, 0.61, 0.16, 0.039],
        [1.7, 0.992, -1.1, 0.167],
        [2.12, 1.48, -2.38, 0.06],
        [2.28, 1.4, -3.02, 0],
      ],
      frost,
      4,
    )
    // A fan of individually cambered cheek scales with a dark root and pale tips.
    for (let j = 0; j < 12; j++) {
      const v = j / 11,
        z = 0.65 - 0.86 * v,
        l = sin(v * PI)
      line(
        [
          [0.8, 0.7 - 1.32 * v, z, 0.14],
          [1.25, 0.75 - 1.72 * v, z - 0.47, 0.246, 0.14],
          [1.53 + l * 0.43, 0.95 - 2.39 * v, z - 1.22, 0.225, 0.13],
          [1.7 + 0.61 * l, 1.75 - 3.77 * v, z - 2.27 - 1.13 * l - 0.44 * sin(j * 4.2), 0.005],
        ],
        [blue, frost, ivory, navy, jade, ivory][j % 6],
        j % 2 ? 0 : 4,
        16,
        8,
      )
    }
    line(
      [
        [0.62, 0.092, 2.38, 0.059],
        [1.1, 0.074, 2.89, 0.057],
        [2.1, 0.394, 2.37, 0.043],
        [3.21, 0.38, 0.773, 0.039],
        [3.86, -0.22, -1.16, 0.028],
        [4.57, -0.38, -2.74, 0.002],
      ],
      gold,
      1,
      36,
      7,
      2,
    )
    line(
      [
        [0.57, -0.49, 2.14, 0.113],
        [1.14, -0.98, 1.97, 0.079],
        [1.62, -1.36, 0.67, 0.061],
        [2.22, -1.72, -0.94, 0.026],
        [2.23, -1.65, -2.28, 0],
      ],
      frost,
      2,
      26,
      7,
      1,
    )
    for (let j = 0; j < 5; j++) {
      const x = 0.47 - 0.092 * j
      line(
        [
          [x, -0.48, 2.4, 0.123],
          [x * 1.45, -0.854, 2.25, 0.165],
          [x * 1.34, -1.39, 0.964 - j * 0.094, 0.07],
          [x * 0.77, -1.42, -0.074 - j * 0.29, 0],
        ],
        j % 2 ? jade : ivory,
        0,
        13,
        7,
        1,
      )
    }
  }
  O(0, 1.002, 0.888, 0.273, 0.31, 0.235, gold, 1)
  O(0, 1.069, 1.018, 0.185, 0.226, 0.198, jade, 2)
  // Longitudinal fillets sit on a continuously bent spine. The underside
  // has overlapping belly plates, the back has paired fins and a dorsal crest.
  function radius(u) {
    return (1.023 + 0.132 * sin(PI * u * 1.7)) * (1 - u ** 1.64) ** 0.82
  }
  G(170, 26, blue, 0, (u, a, c, b) => {
    const r = radius(u) * (0.986 + 0.029 * cos(u * TAU * 42))
    return [
      c * r,
      b * r,
      -span * u,
      b < -0.53 ? ivory : b < -0.29 ? bronze : b > 0.72 ? navy : blue,
      0,
      3,
    ]
  })
  const N = small ? 28 : 41
  for (let i = 1; i < N; i++) {
    const u = i / N,
      r = radius(u),
      z = -u * span
    P(
      [
        [0, 0.7 * r, z + 0.37, 0.18 * r],
        [0, 1.18 * r, z, 0.213 * r],
        [0, 1.47 * r, z - 0.39, 0.135 * r],
        [0, (1.64 + 0.27 * sin(i * 0.82)) * r, z - 1.26, 0.005],
      ],
      i % 3 ? frost : ivory,
      4,
      9,
      6,
      3,
      [1, 0, 0],
    )
    for (const side of [-1, 1]) {
      for (let j = 0; j < (small ? 2 : 4); j++) {
        const a = j * 0.421 - 0.251,
          c = cos(a) * side,
          b = sin(a)
        P(
          [
            [c * r * 0.9, b * r * 0.9, z + 0.32, 0.177 * r, 0.24 * r],
            [c * r * 1.043, b * r * 1.043, z - 0.013, 0.116 * r, 0.31 * r],
            [c * r * 1.105, b * r * 1.105, z - 0.35, 0.116 * r, 0.22 * r],
            [c * r * 1.128, b * r * 1.23, z - 0.937, 0.003],
          ],
          [navy, 0x1b97b4, 0x2ecdc9, 0x96fffa][j],
          j === 2 ? 4 : 0,
          7,
          6,
          3,
          [c, b, 0],
        )
      }
      if (i % 2 === 0)
        P(
          [
            [side * r * 0.661, 0.61 * r, z, 0.11 * r],
            [side * r * 1.155, 0.86 * r, z - 0.76, 0.278 * r, 0.087 * r],
            [side * r * 1.52, 0.93 * r, z - 1.48, 0.094 * r, 0.055 * r],
            [side * r * 1.75, 1.21 * r, z - 2.4, 0],
          ],
          i % 6 ? ivory : gold,
          i % 6 ? 0 : 1,
          11,
          6,
          3,
        )
    }
  }
  for (let j = -4; j <= 4; j++)
    P(
      [
        [0, 0, -28.5, 0.12],
        [0.28 * j, 0.26 + 0.49 * sin(j), -30.4, 0.57, 0.18],
        [0.36 * j, 0.46 * sin(j), -32.9, 0.06],
        [0.41 * j, 0.61 * sin(j), -34, 0],
      ],
      j % 2 ? jade : ivory,
      4,
      17,
      6,
      3,
    )
  return finish()
}

// When the jaws pierce the lake the two sides throw up separate curling
// sheets. They shear into foam at the tips, exposing the hole underneath.
function brokenWater(ctx) {
  const { grid, oval, finish } = atelier(ctx.pipe.touch)
  const random = rng(2603)
  for (const side of [-1, 1])
    for (let j = 0; j < 5; j++) {
      const az = j * 0.47 - 1.17,
        amp = 0.39 + random() * 0.66
      const l = 0.31 + random() * 0.24
      grid(
        14,
        29,
        0x64dffb,
        4,
        (u, a, c, b, v) => {
          const angle = az + l * v,
            y = sin(v * PI) ** 0.73
          const spray = 0.87 + 0.12 * sin(17 * v + j) + 0.09 * cos(41 * v + j)
          const w = 0.21 + 0.65 * u - 0.04 * u * u + 0.06 * sin(PI * u) * cos(4.7 * v)
          const h = amp * u * (1.64 - u) * spray * (0.12 + 0.86 * y)
          return [w * side * cos(angle), h, w * sin(angle)]
        },
        j,
        false,
      )
      for (let i = 0; i < 27; i++) {
        const angle = az + l * random(),
          r = 0.67 + 0.27 * random()
        const height = (0.11 + 0.89 * random()) * amp,
          w = 0.002 + 0.012 * random() ** 3
        oval(side * r * cos(angle), height, r * sin(angle), w, w * (1 + random() * 3), w, 0x9feaff, 2, 3)
      }
    }
  return exhibit(
    ctx,
    'Rime · calving spray',
    finish(),
    enamel(
      ctx,
      {},
      '',
      '',
      `
   if(length(wp.xz+offset)>13.5)discard;
   if(band.x>3.5){
     vec2 stream=vec2(.94*band.w+.07*band.z,.3*band.z);
     vec4 water=texture2D(frost,stream+vec2(.1*band.y,.35*play));
     float tear=water.b*.36+water.r*.21;
     if(band.z>.63+tear || (band.z>.6 && water.a>.8))discard;
     float foam=smoothstep(.37,.73,band.z-.48*tear+.12*strand+.09*water.g);
     c=mix(vec3(.017,.101,.237),vec3(.058,.41,.64),band.z+.31*water.b);
     c+=vec3(.12,.31,.39)*(.41*fres+.45*sheen+1.63*spec+.34*strand);
     c+=vec3(.39,.58,.62)*foam;
     c+=vec3(.11,.31,.4)*pow(max(.001,1.-water.r),6.);
   }else c*=.74;
 `,
    ),
    3,
  )
}

export function wyrm(ctx) {
  const { pipe, boss, spark, noise } = ctx
  const spray = brokenWater(ctx),
    foam = new T.Object3D()
  const frames = Array.from({ length: bones }, () => new T.Matrix4())
  const jaw = { value: 0 },
    scale = { value: 0 }
  const mat = enamel(
    ctx,
    { spine: { value: frames }, jaw, amount: scale },
    `uniform mat4 spine[${bones}];uniform float jaw,amount,play;`,
    `
   if(carve.y==1.){
     float c=cos(jaw),b=sin(jaw);
     mat2 hinge=mat2(c,b,-b,c);
     p.yz=hinge*(p.yz+vec2(.18,-.09))-vec2(.18,-.09);
     n.yz=hinge*n.yz;
   }
   if(carve.y==2.)p.y+=.65*sin(play*5.+p.x)*carve.z;
   float f=clamp(-p.z*${(bones - 1) / span},.0,${bones - 1}.0-.0001);
   int i=int(f);
   mat4 bone=spine[0];
   if(carve.y>2.5){
     bone=spine[i]*(1.-fract(f))+spine[i+1]*fract(f);
     p.z=min(0.,p.z+${span}.);
   }
   n=mat3(bone)*n;
   p=(bone*vec4(p*amount,1.)).xyz;
 `,
    `
   float scutes=sin(33.*model.z+2.1*model.y+2.4*model.x);
   if(band.y>2.5){
     c*=.82+.14*max(.0,scutes);
     c+=vec3(.021,.32,.35)*smoothstep(.82,.98,band.z);
     c+=vec3(.09,.16,.21)*fres;
   }
   if(band.x<.5)c+=vec3(.023,.12,.17)*pow(max(.0001,1.-flake.x),5.);
   float engraving=smoothstep(.53,1.,abs(sin(model.z*21.+model.y*7.)))*pow(max(.0001,1.-flake.r),4.);
   if(band.x<1.5||band.x>3.5)c=c*vec3(.66,.76,.8)+vec3(.12,.31,.3)*engraving;
   if(band.x==2. && albedo.r<.75)c*=.62;
   c+=vec3(.031,.085,.121)*flare;
 `,
  )
  const mesh = exhibit(ctx, 'Rime · the wyrm below', anatomy(pipe.touch), mat)
  const pts = Array.from({ length: 8 }, () => new T.Vector3())
  // Uniform cubic B-spline. Adjacent spans share tangent and curvature,
  // including at the raised shoulder and at the tip of the tail.

  function sample(u, result) {
    const k = u * 9,
      i = Math.floor(k),
      f = k - i,
      q = 1 - f
    const a = pts[max(0, min(7, i - 2))],
      b = pts[max(0, min(7, i - 1))]
    const c = pts[min(7, i)],
      d = pts[min(7, i + 1)]
    return result
      .copy(a)
      .multiplyScalar((q * q * q) / 6)
      .addScaledVector(b, (4 - 6 * f * f + 3 * f * f * f) / 6)
      .addScaledVector(c, (4 - 6 * q * q + 3 * q * q * q) / 6)
      .addScaledVector(d, (f * f * f) / 6)
  }
  const v = new T.Vector3(),
    z = new T.Vector3(),
    right = new T.Vector3(),
    up = new T.Vector3(),
    dir = new T.Vector3(),
    aim = new T.Vector3(),
    target = new T.Vector3(),
    Y = new T.Vector3(0, 1, 0)
  const skull = pts[0]
  return (a, t, f, budget) => {
    spray.visible = false
    spray.count = 0
    mesh.visible = !!a && a.id === 'ballet' && t > 0 && t < 11.94
    if (!mesh.visible) return
    mesh.position.set(f.ox, 0, f.oz)
    const born = s(0.39, 1.69, t),
      end = s(10.95, 11.94, t),
      final = gate(t, 9.2, 10.27, 10.84, 11.54)
    const size = (0.069 + 1.04 * born + 0.24 * final) * s(0, 0.24, t) * (1 - end)
    scale.value = size
    const move = sin((t - 1.01) * 2.14)
    const c = a.c,
      b = a.s
    const wind = sin(t * 2.03 - 0.31)
    const X = move * 4.51 + 5.29 * gate(t, 0.21, 0.51, 0.63, 1.2),
      H = 4.18 + 0.73 * sin(t * 3.35 - 1.82) + 0.43 * final,
      Z = -2.78 + 2.1 * wind
    aim.set(c * X + b * Z, H, -b * X + c * Z)
    const palm = boss.left
    skull.set(palm.x + 0.24 * b, palm.y + 0.21, palm.z + 0.24 * c).lerp(aim, born)
    const drift = 0.23 * gate(t, 0.05, 0.47, 0.54, 0.89)
    skull.x += c * drift
    skull.z -= b * drift
    dir.set(b, 0.02, c)
    target.set(-skull.x + 5.7 * b, 2.21 - skull.y, -skull.z + 5.7 * c).normalize()
    dir.lerp(target, born).normalize()
    let retreat = 0,
      bite = 0,
      load = 0
    for (const m of a.spots) {
      if (!m.bite) continue
      const d = t - m.time
      if (d > 0.72) continue
      const focus = gate(d, m.start - m.time, -0.47, 0.124, 0.71)
      if (!focus) continue
      const x = m.x - f.ox,
        q = m.z - f.oz
      const glide = m.i === 1 || m.i === 4
      const hit = gate(d, glide ? -0.52 : -0.414, 0.048, 0.093, 0.646)
      const freeze = gate(d, -0.731, -0.458, -0.321, -0.031)
      load = max(load, gate(d, -1.03, -0.41, -0.11, 0.058))
      bite = max(bite, hit)
      skull.y += freeze * (m.i === 5 ? 0.29 : 0.79)
      // Carry the coil behind a player who has crossed the queen. This
      // keeps the descending muzzle ahead of the spine even on rear marks.
      const clearance = b * (skull.x - x) + c * (skull.z - q) + 4.7
      const shift = focus * max(0, clearance)
      retreat += shift
      skull.x -= b * shift
      skull.z -= c * shift
      target.set(x - skull.x, -skull.y * 1.22, q - skull.z).normalize()
      dir.lerp(target, focus).normalize()
      const reach = size * (2.48 - 1.66 * s(-0.06, 0.084, d))
      if (glide) {
        // Lay the neck low over the long axis. The muzzle skims the
        // ice and tracks through the mark instead of plunging vertically.
        target.set(m.s, -0.32, m.c).normalize()
        dir.lerp(target, hit * 0.89).normalize()
      }
      aim.set(x - dir.x * reach, -dir.y * reach, q - dir.z * reach)
      if (glide) aim.addScaledVector(dir, 6.01 * (s(-0.26, 0.29, d) - 0.5))
      skull.lerp(aim, hit)
    }
    jaw.value = 0.076 + 0.21 * gate(t, 0.5, 1.48, 1.91, 2.31) + 0.46 * load + 0.026 * sin(6 * t)
    // Carry the neck away from the muzzle before the broad S shaped coil.
    pts[1].copy(skull).addScaledVector(dir, -size * 3.46)
    const mirror = cos(t * 1.13)
    const unfurl = gate(t, 0.52, 1.17, 1.52, 2.64)
    function point(i, x, y, z) {
      z -= retreat * Math.exp(-0.41 * (i - 2))
      const p = pts[i].set(c * x + b * z, y, -b * x + c * z)
      v.copy(skull)
        .addScaledVector(dir, -0.43 * i)
        .addScaledVector(Y, 0.095 * sin(i * 2 + t * 7))
      p.lerp(v, 1 - born)
      p.y -= end * (i + 2) * 2
    }
    point(2, X * 0.7 + 4.1, 4.3 + 0.9 * wind + 0.52 * bite, -6.94)
    point(3, 10.3 + 1.8 * mirror, 4.61 + 2.91 * wind, -10.5 + 1.7 * move)
    point(4, 0.53 + 2.95 * wind, 5.57 - 2.65 * mirror + 3.43 * unfurl, -15.41 + 2.41 * wind)
    point(5, -11.9 + 1.76 * move + 2.1 * unfurl, 3.91 - 2.34 * wind + 3.02 * unfurl, -8.1 + 2.1 * move)
    point(6, -9.3 + 1.87 * wind - 1.56 * unfurl, 1.21 + 1.4 * move, -2.13 + 1.52 * wind)
    point(7, -4.28 + 0.7 * move, -2.57 + 1.27 * mirror, 1.13 + 3.08 * wind - 4.71 * unfurl)
    up.copy(Y)
    for (let j = 0; j < bones; j++) {
      const u = j / (bones - 1)
      sample(u, v)
      if (!j) z.copy(dir)
      else {
        sample(u - 0.009, z)
        z.sub(v).normalize()
      }
      right.crossVectors(up, z).normalize()
      up.crossVectors(z, right).normalize()
      frames[j].makeBasis(right, up, z).setPosition(v)
      if (j % 2 === 0) {
        const w = size * (1 - u * 0.68)
        spark(v.x + f.ox, v.y, v.z + f.oz, w * 1.23, 2, 0, 0.056)
        spark(
          v.x + up.x * w + f.ox,
          v.y + up.y * w,
          v.z + up.z * w + f.oz,
          0.36 * w,
          1,
          0.11,
          0.31 + 0.36 * sin(t * 6 - j * 0.52) ** 4,
          j,
        )
      }
    }
    for (let j = 0; j < 2; j++) {
      v.set((j ? 1 : -1) * 1.05 * size, 0.45 * size, 1.2 * size).applyMatrix4(frames[0])
      spark(v.x + f.ox, v.y, v.z + f.oz, 0.31 * size, 2, 1, 0.58)
    }
    for (const m of a.spots) {
      const age = t - m.time
      if (age < -0.55 || age > 0.95) continue
      const energy = m.echo ? 0.69 : m.i === 5 ? 1.31 : 1
      const spread = s(-0.54, 0.04, age)
      const rise = s(-0.038, 0.183, age),
        sink = s(0.147, 0.547, age)
      const height = rise * (1 - sink) * energy
      if (height > 0.001) {
        const width = 0.79 + 0.34 * rise + 0.37 * sink
        foam.position.set(m.x, -0.093, m.z)
        foam.scale.set(m.w * width, height * 3.46, m.h * width)
        foam.rotation.y = m.yaw
        foam.updateMatrix()
        spray.setMatrixAt(spray.count++, foam.matrix)
      }
      const fall = 1 - s(0.16, 0.88, age)
      for (let j = 0; j < 96 * budget; j++) {
        const i = 4 * j + m.i * 108,
          theta = j * 2.4
        const r = 0.32 + 0.79 * noise[i] + max(0, age) * 0.66
        const l = cos(theta) * r * m.w,
          h = sin(theta) * r * m.h
        const x = m.x + l * m.c + h * m.s,
          q = m.z - l * m.s + h * m.c
        if (x * x + q * q > 180) continue
        const d = max(0, age - 0.084 * noise[i + 1])
        const height = 0.075 + max(0, d * (4.9 + noise[i + 2] * 10.7) - 17 * d * d) * energy
        const glow = spread * fall * (0.36 + 0.64 * s(0.0, 0.14, age))
        spark(x, height, q, (0.3 + noise[i] * 0.92) * energy, 0, 0.01, glow * 0.139, theta)
        spark(x, height + 0.14, q, 0.11 + 0.21 * noise[i], 1, 0.12, 0.66 * glow, theta)
      }
      if (age > 0) {
        ctx.shatter(m.x, 0.42, m.z, age, 0.971 * energy, 0, 441 * m.i, true)
        ctx.wake(m.x, 0.35, m.z, 1.07 * energy * exp(-age * 6))
      }
    }
    spray.visible = spray.count > 0
    if (spray.visible) spray.instanceMatrix.needsUpdate = true
  }
}
