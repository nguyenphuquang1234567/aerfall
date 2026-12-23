// All ornaments are built once in the same local frame as their hinge.
// The moving links, claws, doors and masks are instanced independently.
import * as T from 'three'
import { surface, TAU } from '../mesh'
import { atelier } from './porcelain'
const { sin, cos, PI, abs } = Math
const obsidian = 0x160f20,
  ink = 0x331326,
  lacquer = 0x740d27,
  scarlet = 0xc81332
const patina = 0x874632,
  brass = 0xd5995b,
  milk = 0xffecce,
  bone = 0xdfb18c
const hot = new T.Color(2.21, 0.021, 0.046),
  pearl = new T.Color(1.64, 1.17, 0.87)
const sides = [-1, 1]

// Raised, overlapping armour scales. A narrow gilded chevron joins the
// two sides over the socket where a scarlet cord holds the vertebrae.
export function segment() {
  const b = atelier()
  b.egg(0, 0, 0, 0.431, 0.314, 0.53, obsidian)
  for (const [width, height, depth, paint] of [
    [0.504, 0.352, -0.14, brass],
    [0.518, 0.367, -0.09, ink],
    [0.478, 0.383, -0.032, milk],
  ]) {
    b.shape(
      surface(5, 16, (u, v) => {
        const theta = (v - 0.5) * 4.22,
          plume = cos(theta)
        const f = 0.84 + 0.16 * sin(u * PI)
        return [
          width * f * sin(theta),
          height * plume * f,
          0.43 - u * 0.62 - 0.233 * plume * plume * u + depth,
        ]
      }),
      paint,
    )
  }
  for (const s of sides) {
    b.stem(
      [
        [0, 0.389, 0.12],
        [s * 0.17, 0.365, -0.06],
        [s * 0.436, 0.161, -0.29],
      ],
      0.036,
      lacquer,
      0.14,
      6,
      5,
    )
    b.gem(s * 0.48, 0.06, 0.126, 0.086, 0.102, brass)
  }
  b.egg(0, 0.363, 0.016, 0.13, 0.059, 0.27, lacquer)
  b.gem(0, 0.416, 0.043, 0.065, 0.072, hot)
  return b.finish()
}

// A folded cutting edge. The two faces meet at a ridge instead of a
// uniformly lit cone. The hook on the end sets down on the strike.
export function claw() {
  const b = atelier()
  b.egg(0.015, 0, 0, 0.129, 0.126, 0.127, brass)
  b.stem(
    [
      [0, 0, 0],
      [0.23, 0.139, -0.073],
      [0.414, 0.19, -0.189],
    ],
    0.099,
    obsidian,
    0.72,
    7,
  )
  b.egg(0.433, 0.195, -0.18, 0.097, 0.09, 0.086, scarlet)
  b.stem(
    [
      [0.04, 0.074, 0],
      [0.27, 0.2, -0.094],
      [0.435, 0.25, -0.19],
    ],
    0.029,
    milk,
    0.31,
    6,
  )
  for (const s of sides) {
    b.shape(
      surface(12, 4, (u, v) => {
        const k = 1 - u * u
        return [
          0.414 + 0.42 * sin(u * 1.86) + 0.087 * k * (v - 0.5),
          0.21 + 0.05 * sin(u * 3.2) - 0.746 * u * u,
          -0.18 - 0.281 * sin(u * 2.4) + s * 0.073 * k * sin(v * PI) + 0.092 * k * (v - 0.5),
        ]
      }),
      s > 0 ? milk : bone,
    )
  }
  b.stem(
    [
      [0.45, 0.209, -0.16],
      [0.667, 0.185, -0.236],
      [0.84, -0.18, -0.356],
      [0.812, -0.533, -0.372],
    ],
    0.037,
    ink,
    0.023,
    10,
  )
  return b.finish()
}

// Noh face cut into a carmine helmet. The closed second eyes, bared
// lacquer fangs, hairpins and long feelers are visible in silhouette.
export function visage() {
  const b = atelier()
  b.egg(0, 0.06, -0.13, 0.63, 0.537, 0.681, obsidian)
  b.egg(0, 0.08, 0.147, 0.538, 0.49, 0.514, lacquer)
  b.shape(
    surface(26, 32, (u, v) => {
      const a = (v - 0.5) * 3.62,
        y = 0.59 - 1.04 * u
      const w = 0.481 * (0.54 + 0.48 * sin(PI * (0.14 + 0.87 * u))) * (1 - 0.23 * u * u)
      const x = w * sin(a)
      return [x, y, 0.353 + 0.35 * cos(a) + 0.086 * sin(u * 3.06) + 0.036 * cos(x * 6)]
    }),
    milk,
  )
  b.egg(0, -0.058, 0.792, 0.058, 0.134, 0.045, bone)
  b.stem(
    [
      [-0.136, -0.224, 0.745],
      [0, -0.256, 0.763],
      [0.136, -0.224, 0.745],
    ],
    0.022,
    ink,
    1,
    10,
  )
  b.gem(0, 0.402, 0.784, 0.066, 0.106, scarlet)
  for (const s of sides) {
    b.stem(
      [
        [s * 0.038, 0.044, 0.825],
        [s * 0.195, 0.09, 0.799],
        [s * 0.347, 0.168, 0.682],
        [s * 0.458, 0.242, 0.519],
      ],
      0.052,
      obsidian,
      0.23,
      14,
    )
    b.egg(s * 0.205, 0.084, 0.84, 0.118, 0.026, 0.037, hot, s * 0.33)
    b.stem(
      [
        [s * 0.245, 0.078, 0.796],
        [s * 0.231, -0.048, 0.783],
        [s * 0.195, -0.183, 0.742],
      ],
      0.021,
      scarlet,
      0.097,
      9,
    )
    b.stem(
      [
        [s * 0.033, 0.257, 0.817],
        [s * 0.203, 0.303, 0.767],
        [s * 0.339, 0.354, 0.623],
      ],
      0.025,
      ink,
      0.18,
      10,
    )
    b.stem(
      [
        [s * 0.43, -0.087, 0.345],
        [s * 0.664, 0.254, 0.07],
        [s * 0.894, 0.62, -0.22],
        [s * 0.827, 0.82, -0.655],
      ],
      0.164,
      milk,
      0.019,
      17,
      10,
    )
    b.stem(
      [
        [s * 0.32, 0.453, 0.339],
        [s * 0.365, 0.777, 0.21],
        [s * 0.281, 1.12, -0.35],
      ],
      0.102,
      brass,
      0.014,
      12,
      8,
    )
    b.stem(
      [
        [s * 0.448, 0.235, 0.071],
        [s * 0.7, 0.921, -0.37],
        [s * 1.23, 1.06, -1.09],
        [s * 1.41, 0.711, -1.91],
        [s * 1.85, 0.354, -2.61],
      ],
      0.038,
      scarlet,
      0.23,
      28,
    )
    for (let j = 0; j < 4; j++) {
      b.stem(
        [
          [s * 0.427, 0.099, 0.223],
          [s * (0.67 + 0.041 * j), 0.32 - 0.147 * j, -0.174],
          [s * (0.92 + 0.047 * j), 0.13 - 0.22 * j, -0.78],
          [s * (1.5 - 0.12 * j), 0.58 - 0.21 * j, -1.61],
        ],
        0.096,
        j === 1 ? lacquer : obsidian,
        0.011,
        14,
      )
    }
    b.egg(s * 0.529, 0.135, 0.4, 0.164, 0.18, 0.141, brass)
    b.gem(s * 0.545, 0.136, 0.518, 0.104, 0.163, hot)
    b.stem(
      [
        [s * 0.396, -0.132, 0.253],
        [s * 0.565, -0.272, 0.565],
        [s * 0.504, -0.266, 0.94],
        [s * 0.208, -0.11, 1.242],
      ],
      0.14,
      obsidian,
      0.035,
      15,
      9,
    )
    b.stem(
      [
        [s * 0.415, -0.101, 0.303],
        [s * 0.538, -0.175, 0.62],
        [s * 0.468, -0.176, 0.95],
        [s * 0.22, -0.092, 1.236],
      ],
      0.059,
      milk,
      0.017,
      16,
    )
  }
  return b.finish()
}

const outline = [
  [0, 1.82],
  [0.49, 1.82],
  [0.897, 1.191],
  [0.513, -1.72],
  [0, -1.72],
]
function enamel(b, sign, k, z, d, color) {
  const path = new T.Shape()
  for (let i = 0; i < outline.length; i++) {
    const [x, y] = outline[i]
    if (!i) path.moveTo(x, y * k)
    else path.lineTo(sign * x * k, y * k)
  }
  path.closePath()
  const g = new T.ExtrudeGeometry(path, {
    depth: d,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.023,
    bevelThickness: 0.018,
  })
  b.shape(g, color, 0, 0, z)
}

// The doors are modelled in the closed position and turn at the outer
// hinges. Negative space between the carved ribs exposes the lining.
export function casket() {
  const b = atelier()
  for (const s of sides) {
    enamel(b, s, 1, -0.31, 0.32, obsidian)
    enamel(b, s, 0.97, 0.008, 0.051, brass)
    enamel(b, s, 0.926, 0.072, 0.024, lacquer)
    b.stem(
      [
        [s * 0.13, 1.64, 0.12],
        [s * 0.705, 1.14, 0.12],
        [s * 0.42, -1.51, 0.12],
        [0, -1.6, 0.12],
      ],
      0.035,
      scarlet,
      0.65,
      12,
    )
    for (let i = 0; i < 7; i++) {
      const y = 0.326 - 0.135 * i,
        k = 1 - i * 0.061
      b.stem(
        [
          [0, y, 0.111],
          [s * 0.28 * k, y - 0.047, 0.174],
          [s * 0.513 * k, y + 0.069, 0.101],
        ],
        0.047,
        bone,
        0.28,
        6,
        5,
      )
    }
  }
  b.egg(0, 0.885, 0.119, 0.364, 0.383, 0.174, milk)
  for (const s of sides) {
    b.egg(s * 0.144, 0.838, 0.286, 0.124, 0.091, 0.037, obsidian, s * 0.27)
    b.egg(s * 0.142, 0.827, 0.32, 0.032, 0.032, 0.018, hot)
  }
  b.gem(0, 0.66, 0.284, 0.042, 0.071, ink)
  b.bar(0, -0.076, 0.119, 0.087, 1.76, 0.08, milk)
  b.gem(0, 0.041, 0.22, 0.149, 0.252, hot)
  // Cracked burial crown, slack jaw and twisted ties below the sternum.
  for (const s of sides) {
    b.stem(
      [
        [0, 1.136, 0.26],
        [0.252 * s, 1.17, 0.212],
        [0.488 * s, 1.362, 0.142],
        [0.596 * s, 1.526, 0.081],
      ],
      0.061,
      brass,
      0.11,
      10,
    )
    b.stem(
      [
        [s * 0.043, 1.184, 0.274],
        [s * 0.19, 1.306, 0.21],
        [s * 0.168, 1.58, 0.112],
      ],
      0.048,
      bone,
      0.046,
      9,
    )
    b.stem(
      [
        [s * 0.296, 0.771, 0.19],
        [s * 0.238, 0.567, 0.23],
        [s * 0.116, 0.468, 0.219],
        [0, 0.452, 0.24],
      ],
      0.052,
      bone,
      0.81,
      11,
    )
    b.stem(
      [
        [s * 0.021, 0.932, 0.282],
        [s * 0.143, 0.981, 0.271],
        [s * 0.307, 1.011, 0.189],
      ],
      0.037,
      ink,
      0.21,
      9,
    )
    b.stem(
      [
        [s * 0.131, 0.798, 0.316],
        [s * 0.178, 0.724, 0.29],
        [s * 0.173, 0.64, 0.267],
      ],
      0.021,
      scarlet,
      0.3,
      7,
    )
    b.egg(s * 0.19, -0.689, 0.16, 0.217, 0.137, 0.071, bone, 0.42 * s)
    b.stem(
      [
        [s * 0.211, -0.66, 0.138],
        [s * 0.235, -1.1, 0.118],
        [s * 0.137, -1.49, 0.099],
      ],
      0.084,
      milk,
      0.81,
      7,
    )
    b.stem(
      [
        [s * 0.48, 0.21, 0.19],
        [-s * 0.28, -0.604, 0.23],
        [s * 0.29, -1.104, 0.22],
        [-s * 0.19, -1.439, 0.21],
      ],
      0.035,
      scarlet,
      0.38,
      16,
    )
    for (let i = 0; i < 3; i++)
      b.egg(s * (0.026 + i * 0.053), 0.568, 0.267, 0.023, 0.055 - 0.006 * i, 0.025, milk)
  }
  b.gem(0, 1.204, 0.29, 0.073, 0.149, hot)
  return b.finish()
}
export function lid(s) {
  const b = atelier()
  enamel(b, s, 0.969, 0.151, 0.065, patina)
  enamel(b, s, 0.935, 0.231, 0.032, ink)
  enamel(b, s, 0.881, 0.281, 0.016, obsidian)
  for (const [k, col, r] of [
    [0.88, brass, 0.033],
    [0.813, scarlet, 0.018],
  ]) {
    for (let j = 0; j < 4; j++) {
      const a = outline[j],
        d = outline[j + 1]
      b.stem(
        [
          [s * a[0] * k, a[1] * k, 0.332],
          [s * d[0] * k, d[1] * k, 0.332],
        ],
        r,
        col,
        1,
        2,
      )
    }
  }
  b.bar(s * 0.043, 0.037, 0.348, 0.038, 3.11, 0.039, brass)
  b.bar(s * 0.208, 0.71, 0.348, 0.411, 0.063, 0.04, brass)
  b.stem(
    [
      [0, 1.423, 0.346],
      [s * 0.303, 1.1, 0.348],
      [s * 0.452, 0.716, 0.348],
      [s * 0.376, 0.373, 0.348],
      [0, -0.313, 0.348],
    ],
    0.049,
    milk,
    0.11,
    19,
  )
  b.stem(
    [
      [0, 0.951, 0.365],
      [s * 0.218, 0.735, 0.381],
      [0, 0.481, 0.366],
    ],
    0.037,
    scarlet,
    0.9,
    9,
  )
  for (let i = 0; i < 4; i++) {
    const y = 0.41 - i * 0.296
    b.stem(
      [
        [s * 0.053, y - 0.49, 0.335],
        [s * 0.346, y - 0.238, 0.34],
        [s * (0.581 - 0.042 * i), y + 0.157, 0.34],
      ],
      0.044,
      i === 0 ? bone : brass,
      0.06,
      9,
    )
  }
  b.stem(
    [
      [s * 0.056, -0.36, 0.331],
      [s * 0.167, -0.87, 0.331],
      [s * 0.069, -1.349, 0.331],
    ],
    0.051,
    scarlet,
    0.13,
    12,
  )
  for (let i = 0; i < 5; i++)
    b.gem(s * (0.73 - i * 0.079), 1.067 - i * 0.625, 0.339, 0.039, 0.081, i % 2 ? pearl : brass)
  b.gem(s * 0.045, 0.706, 0.39, 0.094, 0.184, hot)
  return b.finish()
}

// Fused humerus and curved forearm, turning at the shoulder socket.
// The thumb opposes four graduated fingers reaching out of the lining.
export function reachingArm() {
  const b = atelier()
  b.egg(0, 0, 0, 0.109, 0.099, 0.118, brass)
  b.stem(
    [
      [0, 0, 0],
      [0.076, -0.178, 0.296],
      [0.06, -0.29, 0.57],
    ],
    0.076,
    milk,
    0.78,
    7,
  )
  b.egg(0.06, -0.29, 0.57, 0.081, 0.093, 0.084, patina)
  for (const s of sides)
    b.stem(
      [
        [0.06, -0.29, 0.57],
        [0.052 + s * 0.066, -0.201, 0.88],
        [0.014 + s * 0.037, -0.08, 1.205],
      ],
      0.04,
      bone,
      0.89,
      7,
      5,
    )
  b.egg(0.02, -0.089, 1.19, 0.117, 0.081, 0.078, scarlet)
  b.egg(0.02, -0.054, 1.293, 0.163, 0.072, 0.165, milk, 0.07, -0.41)
  for (let i = 0; i < 4; i++) {
    const x = 0.016 + (i - 1.5) * 0.076,
      h = 1.708 - 0.061 * abs(1 - i)
    b.stem(
      [
        [x, -0.035, 1.32],
        [x * 1.34, 0.061, 1.474],
        [x * 1.67, 0.084, h - 0.076],
        [x * 1.69, 0.011, h],
      ],
      0.039,
      milk,
      0.36,
      8,
      5,
    )
    b.stem(
      [
        [x * 1.67, 0.084, h - 0.076],
        [x * 1.72, 0.044, h],
        [x * 1.72, -0.033, h + 0.032],
      ],
      0.026,
      ink,
      0.04,
      6,
      4,
    )
  }
  b.stem(
    [
      [-0.066, -0.043, 1.266],
      [-0.213, -0.065, 1.322],
      [-0.263, -0.089, 1.462],
    ],
    0.052,
    milk,
    0.41,
    7,
  )
  return b.finish()
}

export function inlaid(pipe) {
  return new T.ShaderMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    uniforms: { hero: pipe.heroView, flash: { value: 0 } },
    vertexShader: `
   varying vec3 N,view,paint;
   void main(){
    mat3 m=mat3(instanceMatrix);
    vec3 w=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
    N=normalize(normalMatrix*m*(normal/max(w,vec3(.000001)))+vec3(.00001));
    paint=color;
    vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
    view=p.xyz;gl_Position=projectionMatrix*p;
   }`,
    fragmentShader: `
   varying vec3 N,view,paint;uniform vec3 hero;uniform float flash;
   void main(){
    vec2 offset=view.xy*hero.z/min(-.001,view.z)-hero.xy;
    float clear=smoothstep(.51,1.3,length(offset*vec2(1.,.62)));
    float coverage=mix(1.,clear,smoothstep(-.7,.06,view.z-hero.z))*smoothstep(1.95,4.9,-view.z);
    if(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>coverage)discard;
    vec3 n=normalize(N+vec3(1.e-5)),eye=normalize(-view+vec3(1.e-5));
    if(dot(eye,n)<0.)n=-n;
    float fres=1.-max(0.,dot(eye,n));
    vec3 light=vec3(-.37,.81,.453);
    float h=dot(n,light);
    float glint=pow(max(.0001,dot(n,normalize(eye+light+vec3(1.e-5)))),36.);
    vec3 shade=mix(vec3(.46,.31,.43),vec3(1.11,1.,.93),smoothstep(-.14,.26,h));
    vec3 col=paint*shade+max(vec3(0.),paint-1.);
    col+=vec3(.89,.46,.28)*(.31*glint+.24*fres*fres*fres);
    col+=vec3(1.,.125,.076)*flash*(.14+.47*fres);
    gl_FragColor=vec4(min(vec3(4.),col),1.);
   }`,
  })
}
