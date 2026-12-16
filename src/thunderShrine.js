import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cos, sin, TAU, surface } from './mesh'

const red = 0xb11625,
  lacquer = 0x570c24,
  iron = 0x161638,
  tile = 0x273154,
  gold = 0xffbd54,
  brass = 0xc88032,
  ivory = 0xfff1cf
const { abs, sign, PI } = Math
const bevel = (x) => sign(x) * abs(x) ** 0.36

// Interlocking beams, shrine rope, folded shide and suspended votive lights.
// One batch with vertex pigments. The front is negative Z in cast space.
export function thunderGate(mobile) {
  const pieces = []
  function add(rows, cols, pigment, point) {
    const color = new T.Color(pigment)
    pieces.push(
      surface(rows, cols, (u, v, i, j) => {
        const [x, y, z] = point(u, TAU * v, i, j)
        return [x, y, z, color]
      }),
    )
  }
  function beam(length, height, width, depth, bow, pigment, z = 0) {
    add(38, 16, pigment, (u, a) => {
      const x = u * 2 - 1,
        flare = 1 + 0.47 * x ** 6
      return [
        length * x,
        height + bow * x ** 4 + width * bevel(sin(a)) * flare,
        z + bevel(cos(a)) * depth * flare,
      ]
    })
  }
  function turn(x, z, stops, pigment, sides = 18, lean = 0) {
    add(stops.length - 1, sides, pigment, (u, a, i) => {
      const [y, r] = stops[i]
      return [x + r * cos(a) - lean * y, y, z + r * sin(a)]
    })
  }
  function trim(x, y, z, rx, ry, r, pigment) {
    add(36, 7, pigment, (u, a) => {
      const p = TAU * u
      return [x + cos(p) * (rx + r * cos(a)), y + sin(p) * (ry + r * cos(a)), z + r * sin(a)]
    })
  }
  beam(3.26, 4.42, 0.116, 0.33, 0.46, iron)
  beam(3.32, 4.508, 0.042, 0.345, 0.48, gold)
  beam(3.12, 4.28, 0.083, 0.242, 0.411, red)
  beam(3.07, 4.173, 0.025, 0.26, 0.38, brass)
  beam(2.74, 3.57, 0.146, 0.151, 0.13, red)
  beam(2.81, 3.709, 0.029, 0.165, 0.142, gold)
  beam(2.81, 3.432, 0.025, 0.165, 0.124, brass)
  // Upturned tiled canopy with a double lip on both eaves.
  for (const side of [-1, 1]) {
    add(34, mobile ? 10 : 19, tile, (u, a) => {
      const x = u * 2 - 1,
        q = a / TAU
      return [x * (3.17 + 0.24 * q), 4.94 + 0.493 * x ** 4 - 0.45 * q ** 0.66, side * q * 0.524]
    })
    beam(3.42, 4.485, 0.038, 0.059, 0.486, gold, side * 0.522)
    for (let i = -15; i <= 15; i++) {
      const x = i / 15
      add(8, 6, i % 5 ? iron : brass, (u, a) => [
        x * (3.17 + 0.24 * u) + 0.034 * cos(a),
        4.939 + 0.493 * x ** 4 - 0.45 * u ** 0.66 + 0.041 * sin(a),
        side * u * 0.524,
      ])
    }
  }
  beam(3.31, 4.957, 0.083, 0.119, 0.522, iron)
  beam(3.34, 5.025, 0.027, 0.081, 0.53, gold)
  for (const s of [-1, 1]) {
    const x = 2.16 * s
    turn(
      x,
      0,
      [
        [0, 0.237],
        [0.76, 0.225],
        [3.54, 0.198],
        [4.42, 0.22],
      ],
      red,
      26,
      s * 0.052,
    )
    turn(
      x,
      0,
      [
        [0, 0.41],
        [0.073, 0.414],
        [0.148, 0.317],
        [0.74, 0.295],
        [0.849, 0.256],
        [0.89, 0.228],
      ],
      iron,
      20,
      s * 0.052,
    )
    for (const [h, r] of [
      [0.093, 0.389],
      [0.208, 0.331],
      [0.701, 0.323],
      [0.804, 0.313],
      [0.923, 0.25],
      [3.226, 0.239],
      [3.38, 0.254],
      [3.84, 0.235],
      [4.07, 0.289],
    ]) {
      turn(
        x,
        0,
        [
          [h - 0.04, r * 0.88],
          [h - 0.026, r],
          [h + 0.023, r],
          [h + 0.046, r * 0.86],
        ],
        gold,
        20,
        s * 0.052,
      )
    }
    turn(
      x,
      0,
      [
        [3.84, 0.234],
        [3.964, 0.262],
        [4.15, 0.384],
        [4.288, 0.371],
      ],
      lacquer,
      8,
      s * 0.052,
    )
    turn(
      s * 3.23,
      0,
      [
        [5.32, 0.139],
        [5.48, 0.116],
        [5.566, 0.179],
        [5.69, 0.081],
        [5.92, 0],
      ],
      gold,
      12,
    )
    // Gilded brackets under the lower crossbar.
    for (const depth of [-1, 1]) {
      add(22, 8, brass, (u, a) => [
        s * (1.32 + 0.69 * sin(u * PI * 0.5)) + 0.045 * cos(a),
        3.503 - 0.67 * u * u + 0.055 * sin(a),
        0.136 * depth + 0.041 * cos(a),
      ])
      trim(s * 1.81, 3.302, 0.154 * depth, 0.159, 0.136, 0.026, gold)
    }
    // Copper ribs around an amber paper lantern.
    const k = s * 2.684
    turn(
      k,
      0,
      [
        [3.362, 0.023],
        [4.52, 0.028],
      ],
      brass,
      8,
    )
    turn(
      k,
      0,
      [
        [2.586, 0.092],
        [2.74, 0.211],
        [3.259, 0.215],
        [3.39, 0.109],
      ],
      0xff8b34,
      8,
    )
    turn(
      k,
      0,
      [
        [3.246, 0.246],
        [3.282, 0.311],
        [3.39, 0.132],
        [3.481, 0.046],
      ],
      iron,
      8,
    )
    for (const h of [2.731, 3.248])
      turn(
        k,
        0,
        [
          [h - 0.067, 0.159],
          [h - 0.023, 0.239],
          [h + 0.036, 0.248],
          [h + 0.057, 0.203],
        ],
        gold,
        8,
      )
    for (let i = 0; i < 8; i++)
      turn(
        k + 0.214 * cos((i * TAU) / 8),
        0.214 * sin((i * TAU) / 8),
        [
          [2.71, 0.018],
          [3.27, 0.019],
        ],
        lacquer,
        6,
      )
    turn(
      k,
      0,
      [
        [2.08, 0.007],
        [2.19, 0.079],
        [2.54, 0.035],
        [2.57, 0.061],
        [2.67, 0.028],
      ],
      red,
      10,
    )
    turn(
      k,
      0,
      [
        [2.501, 0.043],
        [2.524, 0.081],
        [2.584, 0.07],
        [2.628, 0.025],
      ],
      gold,
      10,
    )
  }
  for (let i = 0; i < 3; i++) {
    add(103, 7, i === 1 ? brass : gold, (u, a) => {
      const x = 2 * u - 1,
        q = TAU * (u * 12 + i / 3)
      return [
        x * 2.01,
        3.064 + 0.478 * x * x + 0.053 * sin(q) + 0.057 * sin(a),
        -0.271 + 0.053 * cos(q) + 0.057 * cos(a),
      ]
    })
  }
  // Six folded paper streamers hang from the actual sagging rope.
  for (let j = -3; j <= 3; j++) {
    if (!j) continue
    const x = j * 0.53,
      y = 3.07 + 0.478 * (x / 2.01) ** 2
    add(7, 1, ivory, (u, a, i, col) => [
      x + [0, 0, 0.14, -0.045, 0.09, -0.094, 0.058, -0.102][i] + (col - 0.5) * 0.125,
      y - 0.671 * u,
      -0.282 + 0.058 * sin(i * 2.6),
    ])
  }
  // Inlaid fox crest with swept ears and a brass rim.
  for (const side of [-1, 1]) {
    const z = 0.42 * side
    add(22, 32, iron, (u, a) => [
      0.483 * sin(u * PI) * cos(a),
      3.96 + 0.632 * cos(u * PI),
      z + 0.088 * sin(u * PI) * sin(a),
    ])
    trim(0, 3.96, z, 0.487, 0.624, 0.038, gold)
    trim(0, 3.96, z, 0.426, 0.573, 0.015, brass)
    add(20, 26, ivory, (u, a) => [
      0.291 * sin(PI * u) * (0.47 + u) * cos(a),
      3.531 + 0.706 * u,
      z + side * 0.153 * sin(PI * u) * sin(a),
    ])
    for (const s of [-1, 1]) {
      add(8, 8, gold, (u, a) => [
        s * (0.175 + 0.147 * u) + 0.112 * cos(a) * (1 - u),
        4.03 + 0.349 * u,
        z + side * (0.057 + 0.055 * sin(a) * (1 - u)),
      ])
      add(9, 6, lacquer, (u, a) => [
        s * (0.023 + 0.222 * u),
        3.865 + 0.139 * u + 0.039 * sin(a) * sin(u * PI),
        z + side * (0.166 - 0.093 * u * u + 0.016 * cos(a)),
      ])
    }
    add(8, 8, ruby, (u, a) => [
      0.067 * sin(u * PI) * cos(a),
      3.958 + 0.236 * u,
      z + side * (0.146 + 0.047 * sin(u * PI) * sin(a)),
    ])
  }
  return mergeGeometries(pieces)
}
const ruby = 0xd91c3f

export const gateWarp = `
 #if MODE == 96
  float swing=sin(17.*phase)*.14+heat*.322;
  if(abs(p.x)>2.36&&p.y<3.428&&p.y>1.93){
   p.x+=sign(p.x)*swing*(3.45-p.y);
   p.z+=.23*sin(phase*8.)*(3.45-p.y);
  }
  if(abs(p.x)<1.82&&p.y<3.28) p.z+=.22*sin(phase*13.+p.x*2.)*max(0.,3.24-p.y);
 #endif`

export const gateInk = `
 #elif MODE == 96
   float dark=dot(normal,vec3(.32,.83,.4));
   float rim=pow(max(.0001,1.-abs(normal.z)),3.);
   float grain=noise(vec2(localP.y*8.,localP.x*43.+localP.z*14.));
   float gold=step(.166,coatTint.g)*(1.-step(.229,coatTint.b));
   float emission=step(2.38,abs(localP.x))*(1.-step(3.27,localP.y))*step(2.66,localP.y)*gold;
   col=coatTint*(.61+.23*grain+.32*dark+.17*step(.18,dark));
   col+=gold*vec3(1.16,.62,.18)*(.14+rim*.56+pow(max(.0,dark),12.)+heat*.29);
   col+=emission*vec3(1.7,.64,.11)*(.62+heat);
   float spark=1.-smoothstep(.0,.19,abs(localP.y-5.25*fract(phase*1.63)));
   col+=vec3(.12,.51,.97)*heat*(.48*rim+.44*spark);
   float dissolve=smoothstep(1.33,1.83,phase);
   float edgeBurn=localP.y*.132+.38*noise(localP.xz*3.4+localP.y*2.1);
   col+=vec3(.38,1.8,2.35)*step(0.001,dissolve)*(1.-smoothstep(.0,.093,abs(edgeBurn-dissolve)));
   a=smoothstep(dissolve-.052,dissolve+.014,edgeBurn);
`

// A stable path for each electrical leader. A low-frequency kink is shared
// by its core and luminous sheath, and the contact ends stay pinned.
export const forkWarp = `
 #if MODE == 97
   float u=uv.x;
   float arc=floor(phase*14.)+seed*73.;
   float tip=sin(u*3.14159);
   float bend=sin(u*15.+arc)+.47*cos(u*44.+arc)+.28*cos(u*89.-arc);
   float radius=1.02-u*.72;
   float girth=length(instanceMatrix[0].xyz);
   float run=length(instanceMatrix[1].xyz);
   float scale=clamp(run*.039,.063,.329)/max(.0001,girth);
   p.x=p.x*radius+tip*scale*bend;
   p.z=p.z*radius+tip*scale*(.77*cos(u*19.+arc)+.41*sin(51.*u-arc));
 #endif
`
export const forkInk = `
 #elif MODE == 97
   float rim=abs(normal.z);
   float vein=pow(max(.0001,rim),4.);
   col=mix(vec3(.101,.015,.52),vec3(.148,.41,1.38),smoothstep(.14,.74,rim));
   col+=vec3(2.11,1.9,1.48)*vein;
   a=(.21+.76*smoothstep(.1,.81,rim))*(1.-smoothstep(.85,1.,u)*.76);
`
