import * as T from 'three'
import { TAU, surface } from '../mesh'
import { atelier, turn, wire } from '../clockrose/craft'
const { sin, cos, PI, abs } = Math
const gold = 0xe9a959,
  ink = 0x162138,
  wood = 0x9b202a,
  tile = 0x264169

// Curved hips, tiled eaves and a pierced gold ridge. One casting per tier.
function roof() {
  const { add, finish } = atelier()
  const edge = (u, v) => [
    4 * u * (0.34 + 0.66 * v),
    2.1 * (1 - v) ** 2 + 0.76 * u ** 4 * v ** 2,
    4 * (0.34 + 0.66 * v),
  ]
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    const face = (g, c) => add(g.rotateY(a), c)
    face(
      surface(16, 6, (u, v) => edge(2 * u - 1, v)),
      tile,
    )
    for (let j = -8; j <= 8; j++) {
      const u = j / 8
      face(
        wire(
          [0, 0.28, 0.75, 1].map((v) => edge(u, v)),
          abs(j) === 8 ? 0.125 : 0.064,
          4,
          4,
        ),
        abs(j) === 8 ? gold : 0x496581,
      )
    }
    const row = [-1, -0.82, -0.45, 0, 0.45, 0.82, 1]
    for (const [y, r, tint] of [
      [-0.15, 0.23, ink],
      [-0.045, 0.059, gold],
      [-0.41, 0.09, wood],
    ]) {
      face(
        wire(
          row.map((u) => [u * 4, 0.76 * u ** 4 + y, 4]),
          r,
          10,
          5,
        ),
        tint,
      )
    }
    face(
      wire(
        [
          [3.12, 0.32, 3.12],
          [3.96, 0.81, 3.96],
          [4.19, 1.04, 4.19],
          [4.29, 1.59, 4.29],
        ],
        0.098,
        9,
      ),
      gold,
    )
    for (const s of [-1, 1]) {
      face(
        wire(
          [
            [s * 2.09, -2, 2.11],
            [s * 2.4, -1.1, 2.4],
            [s * 3.9, 0.27, 3.9],
          ],
          0.151,
          6,
        ),
        wood,
      )
    }
  }
  add(
    turn(
      [
        [0.002, -2.95],
        [3.14, -2.95],
        [3.14, 1.88],
        [0.002, 1.88],
      ],
      4,
    ).rotateY(PI / 4),
    ink,
  )
  for (const y of [-2.9, -0.62, 1.89])
    add(
      turn(
        [
          [0.03, y - 0.13],
          [3.63, y - 0.15],
          [3.63, y + 0.12],
          [0.03, y + 0.16],
        ],
        4,
      ).rotateY(PI / 4),
      wood,
    )
  return finish()
}
function parapet() {
  const { add, finish } = atelier()
  add(
    turn(
      [
        [0.17, -0.8],
        [0.17, -0.08],
        [0.21, 0.03],
        [0.104, 0.145],
        [0.09, 0.88],
        [0.188, 0.967],
        [0.182, 1.04],
        [0.015, 1.09],
      ],
      10,
    ),
    wood,
  )
  add(
    turn(
      [
        [0.091, 0.72],
        [0.137, 0.76],
        [0.138, 0.82],
        [0.094, 0.89],
        [0.163, 1.045],
        [0.07, 1.09],
        [0.118, 1.17],
        [0.001, 1.36],
      ],
      10,
    ),
    gold,
  )
  const path = (u, y) => [14.72 * sin((u * TAU) / 48), y, 14.72 * (cos((u * TAU) / 48) - 1)]
  for (const [y, r, c] of [
    [0.33, 0.078, wood],
    [0.8, 0.096, wood],
    [0.88, 0.024, gold],
  ])
    add(
      wire(
        [0, 0.5, 1].map((u) => path(u, y)),
        r,
        6,
      ),
      c,
    )
  for (const u of [0.25, 0.5, 0.75]) add(wire([path(u, 0.33), path(u, 0.8)], 0.034, 3, 5), ink)
  for (const s of [-1, 1])
    add(wire([path(0.5, 0.38), path(0.5 + s * 0.18, 0.56), path(0.5, 0.75)], 0.027, 6, 5), gold)
  return finish()
}
function lamp() {
  const { add, finish } = atelier()
  add(
    turn(
      [
        [0.15, -1],
        [0.12, 2.59],
        [0.22, 2.65],
        [0.021, 2.91],
      ],
      10,
    ),
    ink,
  )
  add(
    wire(
      [
        [0, 2.35, 0],
        [0.25, 2.61, -0.51],
        [0.41, 2.78, -1.41],
      ],
      0.074,
      10,
    ),
    wood,
  )
  add(
    wire(
      [
        [0.34, 2.62, -1.06],
        [0.34, 2.11, -1.06],
      ],
      0.028,
      3,
    ),
    gold,
  )
  for (const s of [-1, 1])
    add(
      turn(
        [
          [0.005, 0],
          [0.31, 0],
          [0.28, 0.061],
          [0.016, 0.071],
        ],
        12,
      ),
      gold,
      0.34,
      1.82 + s * 0.34,
      -1.06,
    )
  add(
    turn(
      [
        [0.009, -0.46],
        [0.064, -0.4],
        [0.027, 0.05],
      ],
      8,
    ),
    wood,
    0.34,
    1.45,
    -1.06,
  )
  return finish()
}
export function temple(root, U) {
  const base = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  base.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 if(length(vViewPosition)<3.35)discard;
 #include <opaque_fragment>`,
    )
  }
  const red = new T.MeshBasicMaterial({ color: 0xff8546, side: T.DoubleSide })
  red.onBeforeCompile = (s) => {
    s.uniforms.eclipse = U.eclipse
    s.uniforms.storm = U.storm
    s.fragmentShader =
      'uniform float eclipse,storm;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
  if(gl_FragCoord.w>.28)discard;
  outgoingLight*=vec3(2.6,1.72,1.21)*(1.-eclipse*.94-storm*.31);
  #include <opaque_fragment>`,
      )
  }
  const pen = new T.Object3D()
  function copies(geo, count, mat = base) {
    const batch = new T.InstancedMesh(geo, mat, count)
    batch.count = 0
    root.add(batch)
    return (a, r, y, size = 1, spin = a) => {
      pen.position.set(sin(a) * r, y, cos(a) * r)
      pen.rotation.y = spin
      pen.scale.setScalar(size)
      pen.updateMatrix()
      batch.setMatrixAt(batch.count++, pen.matrix)
    }
  }
  const rim = copies(parapet(), 48),
    post = copies(lamp(), 16)
  const light = copies(
    turn(
      [
        [0.245, -0.29],
        [0.32, -0.23],
        [0.352, -0.1],
        [0.352, 0.17],
        [0.31, 0.26],
        [0.24, 0.31],
      ],
      18,
    ).translate(0.34, 1.82, -1.06),
    16,
    red,
  )
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48
    rim(a, 14.72, 0)
    if (i % 3 === 1) {
      post(a, 16.29, 0)
      light(a, 16.29, 0)
    }
  }
  const tier = copies(roof(), 32)
  const spire = copies(
    turn(
      [
        [1.65, 0],
        [1.45, 0.19],
        [0.21, 1.32],
        [0.61, 1.81],
        [0.22, 2.34],
        [0.31, 3.03],
        [0.005, 4.35],
      ],
      12,
    ),
    9,
    new T.MeshLambertMaterial({ color: gold }),
  )
  const windows = atelier()
  for (let j = 0; j < 4; j++)
    for (let k = -4; k <= 4; k++)
      windows.add(
        new T.BoxGeometry(0.36, 1.24, 0.04).translate(0.458 * k, -1.79, 2.231).rotateY((PI * j) / 2),
        gold,
      )
  const windowRow = copies(windows.finish(), 32, red)
  for (let [a, r, h, n, size] of [
    [-0.88, 26, -2, 3, 1.04],
    [0.69, 34, 0.22, 4, 1.31],
    [1.91, 29, -2, 3, 1],
    [-2, 32, 1.3, 4, 1.26],
    [2.41, 28, -4, 3, 0.92],
    [3.89, 39, 3.1, 5, 1.31],
    [2.12, 55, 5, 4, 1.45],
    [-0.29, 52, 3, 4, 1.27],
  ]) {
    for (let i = 0; i < n; i++) {
      tier(a, r, h, size, a + 0.37)
      windowRow(a, r, h, size, a + 0.37)
      if (i === n - 1) spire(a, r, h + 1.97 * size, size)
      h += 3.2 * size
      size *= 0.88
    }
  }
  const banners = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: U,
    vertexShader: `
  uniform float rain,storm; varying vec2 st;
  void main(){st=uv;vec3 p=position;
   float wave=rain*(2.7+storm*4.)-uv.x*9.+instanceMatrix[3].x;
   p.z+=uv.x*(sin(wave)*.39+.13*cos(wave*2.+uv.y*3.)+.7*storm);
   p.x+=uv.x*(.44*sin(wave*.41)+storm*1.23);
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
  }`,
    fragmentShader: `
  varying vec2 st;
  void main(){
   vec2 p=vec2((st.y-.5)*1.65,(st.x-.36)*5.4);
   float k=step(.445,abs(st.y-.5))+step(.394,length(p-vec2(.14,.12)))*step(length(p),.45);
   vec3 c=mix(vec3(.33,.012,.024),vec3(.89,.45,.13),min(k,1.));
   gl_FragColor=vec4(c*(.7+.3*sin(st.y*8.+st.x*10.)),1.);
  }`,
  })
  const hang = copies(
    surface(22, 6, (u, v) => [(v - 0.5) * 1.65, -5.4 * u + 0.64 * u ** 9 * sin(PI * v), 0]),
    8,
    banners,
  )
  const rod = copies(
    wire(
      [
        [-1.2, 0, 0],
        [1.07, 0, 0],
        [1.07, -10, 0],
      ],
      0.087,
      3,
    ),
    8,
    new T.MeshLambertMaterial({ color: 0x302239 }),
  )
  for (let i = 0; i < 8; i++) {
    const a = (TAU * (i + 0.51)) / 8
    hang(a, 20, 5.43)
    rod(a, 20, 5.43)
  }
}
