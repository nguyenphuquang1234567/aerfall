// A river beast kept by Yatsufusa. The jaw pivots at the cheek, each
// vertebra carries a pair of gills and each costal blade has its own hinge.
import * as T from 'three'
import { surface, TAU } from '../mesh'
import { atelier } from './porcelain'
const { sin, cos, PI } = Math
const bone = 0xffe3b7,
  light = 0xfff4d5,
  ochre = 0xad5940,
  black = 0x190f21,
  ink = 0x331428,
  ruby = 0xa00c2c,
  red = 0xf12735,
  gilt = 0xf6a646,
  ember = new T.Color(3.6, 0.113, 0.042),
  sun = new T.Color(3.88, 1.66, 0.35)
const sides = [-1, 1]
// Elliptical sections along the muzzle. The bridge and lower jaw narrow
// separately, leaving dark gums and a gap between the rows of teeth.
function plate(b, rows, tint) {
  b.shape(
    surface(rows.length - 1, 16, (u, v) => {
      const [z, y, w, h] = rows[Math.round(u * (rows.length - 1))],
        a = v * TAU
      return [w * cos(a), y + h * sin(a), z]
    }),
    tint,
  )
}
function skull() {
  const b = atelier()
  plate(
    b,
    [
      [-0.55, 0.18, 0.02, 0.02],
      [-0.37, 0.19, 0.45, 0.41],
      [-0.15, 0.22, 0.67, 0.49],
      [0.21, 0.25, 0.65, 0.48],
      [0.46, 0.2, 0.55, 0.34],
      [0.71, 0.16, 0.39, 0.21],
      [1.07, 0.14, 0.33, 0.13],
      [1.35, 0.13, 0.36, 0.15],
      [1.52, 0.105, 0.26, 0.11],
      [1.56, 0.102, 0.01, 0.01],
    ],
    bone,
  )
  plate(
    b,
    [
      [0.04, 0.01, 0.38, 0.08],
      [0.75, 0.012, 0.395, 0.07],
      [1.31, 0.014, 0.312, 0.065],
      [1.51, 0.027, 0.16, 0.022],
    ],
    ink,
  )
  b.stem(
    [
      [0, 0.54, -0.65],
      [0, 0.766, -0.08],
      [0, 0.689, 0.22],
      [0, 0.44, 0.57],
      [0, 0.332, 0.75],
      [0, 0.305, 1.18],
    ],
    0.098,
    light,
  )
  b.stem(
    [
      [0, 0.734, 0.236],
      [0, 0.53, 0.511],
      [0, 0.396, 0.686],
      [0, 0.335, 1.24],
    ],
    0.042,
    ruby,
  )
  b.gem(0, 0.66, 0.391, 0.096, 0.108, gilt)
  for (const s of sides) {
    // Lacquer-black orbital hollows, gilded sockets, swept lids.
    b.egg(s * 0.49, 0.32, 0.454, 0.165, 0.214, 0.33, black, -s * 0.23, 0.38, -s * 0.47)
    b.egg(s * 0.558, 0.32, 0.539, 0.125, 0.104, 0.205, ruby, -s * 0.18, 0.33, -s * 0.57)
    b.egg(s * 0.591, 0.325, 0.581, 0.102, 0.069, 0.161, ember, -s * 0.2, 0.42, -s * 0.58)
    b.egg(s * 0.635, 0.33, 0.624, 0.038, 0.088, 0.024, sun)
    b.stem(
      [
        [s * 0.262, 0.333, 0.79],
        [s * 0.478, 0.51, 0.58],
        [s * 0.675, 0.592, 0.21],
        [s * 0.83, 0.632, -0.28],
        [s * 0.94, 0.75, -0.6],
      ],
      0.105,
      light,
    )
    b.stem(
      [
        [s * 0.34, 0.222, 0.735],
        [s * 0.559, 0.12, 0.5],
        [s * 0.719, 0.128, 0.13],
        [s * 0.683, 0.26, -0.29],
      ],
      0.094,
      bone,
      0.24,
    )
    b.stem(
      [
        [s * 0.319, 0.377, 0.8],
        [s * 0.502, 0.551, 0.58],
        [s * 0.713, 0.626, 0.17],
        [s * 0.918, 0.71, -0.51],
      ],
      0.034,
      gilt,
    )
    b.egg(s * 0.22, 0.219, 1.331, 0.063, 0.047, 0.136, black, 0, 0.1, -s * 0.47)
    b.stem(
      [
        [s * 0.117, 0.257, 1.423],
        [s * 0.297, 0.29, 1.382],
        [s * 0.368, 0.322, 1.315],
        [s * 0.429, 0.38, 1.161],
      ],
      0.05,
      light,
    )
    // Antlers grow out of the crest in three forks. Red binding at the root.
    b.stem(
      [
        [s * 0.32, 0.47, 0.013],
        [s * 0.53, 0.767, -0.28],
        [s * 0.723, 0.84, -0.81],
        [s * 0.911, 1.09, -1.34],
        [s * 0.89, 1.32, -1.68],
      ],
      0.167,
      ochre,
    )
    b.stem(
      [
        [s * 0.31, 0.52, 0.025],
        [s * 0.55, 0.826, -0.38],
        [s * 0.74, 0.896, -0.839],
        [s * 0.921, 1.13, -1.347],
        [s * 0.89, 1.33, -1.68],
      ],
      0.143,
      light,
    )
    b.stem(
      [
        [s * 0.66, 0.882, -0.711],
        [s * 0.657, 1.142, -0.84],
        [s * 0.61, 1.42, -1.09],
      ],
      0.081,
      bone,
    )
    b.stem(
      [
        [s * 0.782, 0.955, -1.02],
        [s * 1.117, 0.994, -1.15],
        [s * 1.32, 1.17, -1.42],
      ],
      0.077,
      bone,
    )
    for (let j = 0; j < 3; j++)
      b.egg(
        s * (0.474 + 0.051 * j),
        0.717 + 0.047 * j,
        -0.195 - 0.101 * j,
        0.168,
        0.079,
        0.165,
        j === 1 ? ruby : gilt,
        0,
        -0.97,
        -0.34 * s,
      )
    b.egg(0.655 * s, 0.016, -0.046, 0.114, 0.19, 0.19, ink)
    b.egg(0.724 * s, 0.016, -0.046, 0.081, 0.156, 0.156, gilt)
    b.egg(0.792 * s, 0.016, -0.046, 0.043, 0.105, 0.105, ruby)
    // Two trailing whiskers and a crimson, split, pleated cheek fin.
    for (let j = 0; j < 2; j++) {
      b.stem(
        [
          [0.243 * s, 0.179, 1.29],
          [s * 0.642, 0.126, 1.152],
          [s * (0.892 + 0.24 * j), 0.049 + 0.3 * j, 0.484],
          [s * (1.091 + 0.26 * j), -0.23 + 0.57 * j, -0.683],
          [s * (0.84 + 0.39 * j), -0.062 + 0.66 * j, -1.838],
        ],
        j ? 0.021 : 0.033,
        j ? gilt : red,
      )
    }
    for (let j = 0; j < 5; j++) {
      const line = (u, v) => [
        s * (0.41 + (1.2 - j * 0.128) * u + 0.14 * sin(PI * u) * sin(v * PI)),
        0.24 +
          (j - 1.83) * (0.11 + 0.23 * u) +
          (0.24 - 0.18 * u) * (v - 0.5) +
          0.15 * sin(u * 5 + j * 0.86),
        0.14 - 0.065 * j - u * (1.52 + 0.49 * sin(j * 2) + 0.7 * u) + 0.31 * (v - 0.5) ** 2,
      ]
      b.shape(surface(13, 4, line), j % 2 ? ruby : red)
      b.stem([line(0, 1), line(0.37, 1), line(0.71, 1), line(1, 1)], 0.039, j % 2 ? gilt : bone)
    }
    for (let j = 0; j < 8; j++) {
      const z = 0.49 + j * 0.138,
        x = s * (0.41 - (0.122 * j) / 7),
        h = j === 5 ? 0.461 : j === 1 ? 0.31 : 0.16 + 0.063 * cos(j * 3)
      b.stem(
        [
          [x, 0.071, z],
          [x * 1.04, -h * 0.47, z - 0.016],
          [x * 0.9, -h, z - 0.093],
        ],
        j === 5 ? 0.091 : 0.069,
        light,
        0.014,
        6,
        6,
      )
    }
  }
  return b.finish()
}
function mandible() {
  const b = atelier()
  plate(
    b,
    [
      [-0.258, 0, 0.03, 0.02],
      [0, -0.09, 0.57, 0.19],
      [0.33, -0.169, 0.48, 0.145],
      [0.64, -0.192, 0.371, 0.097],
      [1.24, -0.145, 0.284, 0.073],
      [1.46, -0.114, 0.173, 0.085],
      [1.501, -0.12, 0.02, 0.02],
    ],
    ochre,
  )
  b.egg(0, -0.081, 0.757, 0.28, 0.081, 0.641, ruby)
  for (const s of sides) {
    b.stem(
      [
        [0.559 * s, 0.015, -0.09],
        [0.514 * s, -0.199, 0.21],
        [0.349 * s, -0.245, 0.705],
        [0.276 * s, -0.19, 1.258],
        [0, -0.179, 1.466],
      ],
      0.111,
      bone,
      0.38,
    )
    for (let j = 0; j < 6; j++) {
      const z = 0.61 + j * 0.144,
        x = s * (0.332 - (0.086 * j) / 5)
      b.stem(
        [
          [x, -0.201, z],
          [x, -0.032, z],
          [x * 0.78, j === 4 ? 0.192 : 0.048, z - 0.061],
        ],
        0.06,
        light,
        0.012,
        5,
      )
    }
    b.stem(
      [
        [0.435 * s, -0.21, 0.23],
        [0.629 * s, -0.44, -0.196],
        [0.683 * s, -0.361, -0.68],
      ],
      0.114,
      bone,
    )
  }
  return b.finish()
}
function spine() {
  const b = atelier()
  b.egg(0, 0, 0, 0.234, 0.215, 0.416, black)
  b.egg(0, 0.036, 0, 0.291, 0.231, 0.196, bone)
  b.stem(
    [
      [0, 0.041, 0.13],
      [0, 0.35, -0.04],
      [0, 0.62, -0.377],
      [0, 0.67, -0.63],
    ],
    0.121,
    ruby,
  )
  for (const s of sides) {
    b.stem(
      [
        [0, 0.13, 0],
        [s * 0.37, 0.073, -0.115],
        [s * 0.482, -0.252, -0.238],
        [s * 0.22, -0.533, -0.477],
      ],
      0.086,
      bone,
    )
    b.stem(
      [
        [s * 0.11, 0.17, 0.032],
        [s * 0.385, 0.206, -0.32],
        [s * 0.514, 0.213, -0.663],
      ],
      0.079,
      gilt,
    )
    b.egg(0.281 * s, 0.031, 0.012, 0.052, 0.065, 0.076, ember)
  }
  return b.finish()
}
function rib() {
  const b = atelier()
  const edge = (u, v) => {
    const a = (u - 0.5) * PI
    return [
      1.38 * cos(a) + 0.054 * u + 0.088 * sin(PI * u) * sin(PI * v),
      1.158 * (1 + sin(a)),
      (0.38 * (1 - u) ** 0.6 + 0.005) * (v - 0.5) - 0.275 * u * u,
    ]
  }
  b.shape(surface(22, 5, edge), bone)
  b.stem([edge(0, 0), edge(0.24, 0), edge(0.5, 0), edge(0.8, 0), edge(1, 0)], 0.102, light, 0.003, 19)
  b.stem([edge(0, 1), edge(0.24, 1), edge(0.5, 1), edge(0.8, 1), edge(1, 1)], 0.057, ochre, 0.003, 15)
  b.stem(
    [
      [0.32, 0.026, 0.07],
      [1.225, 0.445, 0.051],
      [1.513, 1.21, -0.04],
      [1.11, 2.025, -0.16],
      [0.056, 2.314, -0.266],
    ],
    0.044,
    ruby,
    0.007,
    18,
  )
  b.stem(
    [
      [1.11, 0.425, 0],
      [1.504, 0.79, -0.184],
      [1.602, 1.414, -0.44],
    ],
    0.126,
    ink,
  )
  b.stem(
    [
      [1.11, 0.425, 0],
      [1.544, 0.79, -0.184],
      [1.622, 1.454, -0.44],
    ],
    0.084,
    gilt,
  )
  b.egg(1.427, 1.227, -0.199, 0.066, 0.114, 0.084, ember)
  return b.finish()
}
function heart() {
  const b = atelier()
  const jade = new T.Color(0.07, 2.3, 1.54)
  for (const s of sides) {
    b.egg(0.123 * s, 0.098, 0, 0.177, 0.234, 0.198, 0x0b977d, -0.53 * s)
    b.egg(0.108 * s, 0.118, 0.034, 0.141, 0.18, 0.181, jade, -0.53 * s)
    b.stem(
      [
        [0, -0.379, 0],
        [0.314 * s, 0.002, 0],
        [0.258 * s, 0.336, 0],
        [0.06 * s, 0.417, 0],
        [0, 0.262, 0],
      ],
      0.043,
      gilt,
      0.22,
    )
    b.stem(
      [
        [0, -0.379, 0],
        [0.157 * s, -0.02, 0.192],
        [0, 0.304, 0.14],
      ],
      0.019,
      light,
    )
  }
  b.gem(0, -0.06, 0, 0.261, 0.337, jade)
  b.gem(0, 0.428, 0, 0.059, 0.087, sun)
  return b.finish()
}
export function relics(root, pipe) {
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: { hero: pipe.heroView, heat: { value: 0 }, cold: { value: 0 } },
    vertexShader: `
    varying vec3 tint,n,p;
    void main(){
      vec4 x=vec4(position,1.);vec3 N=normal;
      #ifdef USE_INSTANCING
        x=instanceMatrix*x;N=mat3(instanceMatrix)*N;
      #endif
      tint=color;n=normalMatrix*N;
      vec4 v=modelViewMatrix*x;p=v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `
    varying vec3 tint,n,p;uniform vec3 hero;uniform float heat,cold;
    void main(){
      vec2 q=p.xy*hero.z/min(-.001,p.z)-hero.xy;
      float clear=smoothstep(.46,.93,length(q*vec2(1.,.58)));
      float fade=mix(1.,clear,smoothstep(-.51,.036,p.z-hero.z));
      float stipple=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      if(stipple>fade*smoothstep(.82,2.45,-p.z))discard;
      vec3 N=normalize(n+vec3(1e-5)),eye=normalize(-p+vec3(1e-5));
      float lambert=dot(N,vec3(-.43,.79,.441))*sign(dot(N,eye));
      float rim=1.-abs(dot(N,eye));
      float band=.41+.43*smoothstep(-.048,.044,lambert)+.23*smoothstep(.63,.7,lambert);
      vec3 col=tint*band*mix(vec3(.76,.48,.62),vec3(1.14,1.04,.98),smoothstep(-.54,.5,lambert));
      col+=max(vec3(0.),tint-1.)+.37*tint*step(1.01,max(tint.r,tint.g));
      col+=vec3(.79,.28,.102)*(heat*.31+.41*rim*rim*rim);
      vec3 ash=vec3(.37,.57,.65)*dot(col,vec3(.26,.57,.17))+.083*rim*rim;
      // The pinprick of fire in the eye dies with the heart.
      ash=mix(ash,vec3(.042,.024,.055),step(2.,tint.r));
      col=mix(col,ash,cold);
      gl_FragColor=vec4(min(col,vec3(4.)),1.);
    }`,
  })
  function piece(geometry, name, count) {
    const o = count ? new T.InstancedMesh(geometry, mat, count) : new T.Mesh(geometry, mat)
    if (count) o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    o.name = name
    o.frustumCulled = false
    root.add(o)
    return o
  }
  const head = piece(skull(), 'Silt • skull'),
    jaw = piece(mandible(), 'Silt • mandible')
  const vertebrae = piece(spine(), 'Silt • vertebrae', 20),
    ribs = piece(rib(), 'Silt • costal blades', 26)
  const core = piece(heart(), 'Silt • heart')
  return { head, jaw, vertebrae, ribs, core, mat }
}
