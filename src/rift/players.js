// The lost string section. Scenery is solid in the depth pass. Separate
// instance transforms keep the bow hair on the strings, with the sleeve
// bridging from the shoulder to the moving frog. Units below are local.
import * as T from 'three'
import { V, surface, TAU } from '../mesh'
import { smooth } from '../combat'
const { sin, cos, PI, abs, max, exp } = Math
const ink = 0x101429,
  cloth = 0x0b424f,
  sea = 0x18989b,
  red = 0xb01a2c,
  gold = 0xf6b457,
  ivory = 0xffefcf,
  white = 0xc3fff2,
  dark = 0x210f20,
  wood = 0x7e2530

// Batch a whole sculpt, including its mouldings, by joint. Shared palette
// codes separate metallic trim, sockets, water silk and the porcelain face.
function workshop(small) {
  const points = [],
    colors = [],
    triangles = [],
    types = []
  function add(g, c, type = 0) {
    const off = points.length / 3,
      p = g.attributes.position,
      tint = new T.Color(c)
    for (let i = 0; i < p.count; i++) {
      points.push(p.getX(i), p.getY(i), p.getZ(i))
      colors.push(tint.r, tint.g, tint.b)
      types.push(type || (c === gold ? 1 : c === white ? 2 : 0))
    }
    for (const k of g.index.array) triangles.push(off + k)
    g.dispose()
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setAttribute('kind', new T.Float32BufferAttribute(types, 1))
    g.setIndex(triangles)
    g.computeVertexNormals()
    points.length = colors.length = types.length = triangles.length = 0
    return g
  }
  function bud(c, x, y, z, w, h, d, tilt = 0) {
    add(
      new T.SphereGeometry(1, small ? 7 : 10, small ? 5 : 7)
        .scale(w, h, d)
        .rotateZ(tilt)
        .translate(x, y, z),
      c,
    )
  }
  function cord(c, r, points) {
    const path = new T.CatmullRomCurve3(points.map((p) => new V(...p)))
    add(new T.TubeGeometry(path, points.length * (small ? 2 : 3), r, small ? 4 : 6, false), c)
  }
  function rod(c, r, x, y, z, X, Y, Z, r2 = r) {
    const v = new V(X - x, Y - y, Z - z)
    const g = new T.CylinderGeometry(r2, r, v.length(), small ? 6 : 9)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), v.normalize()))
    add(g.translate((X + x) / 2, (Y + y) / 2, (Z + z) / 2), c)
  }
  function loft(rows, c, ribs = 0, type = 0) {
    add(
      surface(small ? 26 : 48, rows.length - 1, (u, v, i, j) => {
        const [y, x, z, k = 0] = rows[j],
          a = TAU * u
        const d = 1 + ribs * cos(14 * a + 0.4 * y)
        return [x * sin(a) * d, y, k + z * cos(a) * d]
      }),
      c,
      type,
    )
  }
  // Hunched velvet mantle, gilt epaulettes, folded lining and trailing gores.
  loft(
    [
      [-1.1, 2.15, 1.13],
      [0.1, 2, 1],
      [2, 1.38, 0.91],
      [3.5, 1.21, 0.76],
      [4.4, 1.48, 0.71],
      [4.95, 1.35, 0.57],
      [5.31, 0.61, 0.45],
      [5.62, 0.32, 0.29],
    ],
    cloth,
    0.076,
    3,
  )
  loft(
    [
      [4.62, 1.67, 0.92],
      [4.95, 1.58, 0.78],
      [5.19, 1.26, 0.62],
      [5.32, 0.72, 0.48],
      [5.63, 0.63, 0.54],
    ],
    ink,
    0.065,
  )
  loft(
    [
      [5.29, 0.76, 0.61],
      [5.38, 0.67, 0.59],
      [5.62, 0.55, 0.48],
    ],
    gold,
  )
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (1.26 - 0.29 * i)
      bud(gold, x, 5.06 + i * 0.087, 0.38, 0.52, 0.17, 0.29, s * 0.49)
      bud(cloth, x, 5.12 + i * 0.087, 0.43, 0.47, 0.13, 0.265, s * 0.49)
    }
    for (let i = 0; i < 5; i++) {
      const x = 0.28 * i,
        edge = 1 - i * 0.08
      add(
        surface(8, small ? 10 : 17, (u, v) => {
          const fold = 1 - 0.19 * sin(u * PI * 2),
            fall = (1 - v) ** 2
          return [
            s * (0.47 + x + (u - 0.5) * (0.53 + fall * 1.17) + fall * (0.64 + x * 0.84)),
            v * 5.97 - 1.22,
            edge * fold - 0.54 * fall - 0.58 * x * x,
          ]
        }),
        i === 1 ? red : i % 2 ? ink : cloth,
        3,
      )
    }
    cord(gold, 0.044, [
      [s * 0.46, 5.39, 0.36],
      [s * 0.96, 4.73, 0.8],
      [s * 0.87, 3.96, 0.83],
      [s * 0.33, 3.1, 0.91],
    ])
    cord(red, 0.12, [
      [s * 0.38, 5.49, 0.4],
      [s * 0.75, 4.76, 0.75],
      [s * 0.61, 4.1, 0.84],
      [s * 0.21, 3.16, 0.85],
    ])
    // Split, curling coattails like ginkgo leaves.
    for (let n = 0; n < 3; n++)
      add(
        surface(small ? 16 : 30, 6, (u, v) => {
          const a = PI * u,
            d = (v - 0.5) * max(0, sin(a)) ** 0.62
          return [
            s * (0.79 + u * (1.79 + n * 0.46) + d * 0.97 + 0.55 * sin(5 * u)),
            4.72 - 4.4 * u + n * 0.24 + sin(u * 5.4) * 0.83 + d * 0.34,
            -0.38 - 0.41 * n - 1.25 * sin(PI * 1.42 * u) + 0.44 * d,
          ]
        }),
        n === 1 ? red : sea,
        3,
      )
  }
  bud(gold, 0, 4.83, 0.91, 0.28, 0.43, 0.11)
  bud(red, 0, 4.86, 1.02, 0.18, 0.28, 0.1)
  rod(ink, 0.386, 0, 5.47, 0.02, 0, 6.38, 0.27, 0.47)
  const coat = finish()

  // A concave eye line is drawn over the convex shell in the fragment
  // shader. The hanging cheek pieces are actual geometry, not eye sprites.
  bud(ink, 0, 0.14, -0.22, 0.91, 1.11, 0.8)
  loft(
    [
      [-1.02, 0.03, 0.035, 0.33],
      [-0.91, 0.28, 0.25, 0.26],
      [-0.65, 0.51, 0.38, 0.22],
      [-0.29, 0.706, 0.51, 0.16],
      [0.04, 0.747, 0.56, 0.11],
      [0.42, 0.73, 0.57, 0.069],
      [0.81, 0.55, 0.49, 0.024],
      [1, 0.09, 0.21],
    ],
    ivory,
    0,
    4,
  )
  for (const s of [-1, 1]) {
    cord(gold, 0.044, [
      [s * 0.07, -0.973, 0.33],
      [s * 0.56, -0.64, 0.265],
      [s * 0.785, -0.013, 0.14],
      [s * 0.75, 0.51, 0.116],
      [s * 0.23, 1.02, 0.18],
    ])
    cord(gold, 0.067, [
      [0, 0.39, 0.615],
      [s * 0.41, 0.73, 0.46],
      [s * 0.856, 0.92, 0.09],
      [s * 1.36, 1.34, -0.18],
    ])
    cord(ink, 0.123, [
      [0, 0.54, 0.47],
      [s * 0.54, 0.82, 0.29],
      [s * 0.92, 1.08, -0.02],
    ])
    for (let i = 0; i < 6; i++) {
      const a = (0.15 + 0.208 * i) * s
      const len = 1.67 - 0.115 * i + 0.12 * (i % 2)
      const X = s * 0.48 + 0.5 * len * sin(a),
        Y = 0.53 + 0.5 * len * cos(a)
      bud(gold, X, Y, -0.36, 0.133, 0.57 * len, 0.058, -a)
      bud(i % 2 ? sea : cloth, X, Y, -0.285, 0.09, 0.456 * len, 0.044, -a)
    }
    bud(gold, s * 0.826, -0.16, 0.09, 0.122, 0.155, 0.111)
    for (let j = 0; j < 3; j++) {
      const x = s * (0.798 + j * 0.146),
        y = -1.16 + j * 0.19
      rod(gold, 0.015, x, -0.14, -0.03, x, y, 0.035)
      bud(j === 0 ? red : white, x, y, 0.033, 0.066, 0.176, 0.073)
    }
    bud(ink, s * 0.801, -0.23, -0.19, 0.19, 0.871, 0.29, s * 0.14)
  }
  bud(gold, 0, 0.91, 0.24, 0.23, 0.61, 0.16)
  bud(red, 0, 0.825, 0.414, 0.153, 0.34, 0.097)
  const mask = finish()

  // Spruce belly with a narrow waist, arching inlaid edges and paired f holes.
  const profile = [
    [0.43, 0.03],
    [0.53, 0.55],
    [0.73, 0.84],
    [1.08, 0.963],
    [1.46, 0.932],
    [1.77, 0.771],
    [1.9, 0.674],
    [1.97, 0.785],
    [2.04, 0.607],
    [2.18, 0.492],
    [2.48, 0.486],
    [2.61, 0.56],
    [2.68, 0.715],
    [2.77, 0.64],
    [3.09, 0.765],
    [3.39, 0.77],
    [3.71, 0.623],
    [3.94, 0.357],
    [4.04, 0.131],
  ]
  const rows = profile.map(([y, r]) => [y, r, 0.23 + 0.125 * r])
  loft(rows, wood)
  for (const s of [-1, 1]) {
    for (const inset of [1, 0.91]) {
      cord(
        inset === 1 ? gold : dark,
        inset === 1 ? 0.036 : 0.025,
        profile.map(([y, r]) => [s * r * inset, y, inset === 1 ? 0.13 : 0.215]),
      )
    }
    const hole = [
      [0.414, 1.62],
      [0.262, 1.641],
      [0.298, 1.85],
      [0.358, 2.12],
      [0.289, 2.37],
      [0.206, 2.33],
    ]
    cord(
      ink,
      0.046,
      hole.map(([x, y]) => [s * x, y, 0.341]),
    )
    for (const [x, y] of [hole[0], hole.at(-1)]) bud(ink, s * x, y, 0.348, 0.077, 0.069, 0.025)
    for (let j = 0; j < 2; j++) {
      const y = 5.55 + j * 0.246 + (s > 0 ? 0.081 : 0)
      rod(gold, 0.032, 0, y, 0, s * 0.31, y, 0)
      bud(gold, s * 0.32, y, 0, 0.065, 0.088, 0.048)
    }
  }
  rod(gold, 0.04, 0, -0.38, 0.023, 0, 0.69, 0.023)
  rod(ink, 0.159, 0, 2.95, 0.314, 0, 5.97, 0.087, 0.086)
  rod(gold, 0.042, 0, 3, 0.466, 0, 5.97, 0.17, 0.028)
  bud(gold, 0, 6.016, 0.023, 0.165, 0.205, 0.187)
  bud(red, 0, 6.02, 0.184, 0.11, 0.116, 0.066)
  rod(dark, 0.058, 0, 0.57, 0.36, 0, 1.44, 0.472, 0.18)
  rod(ivory, 0.055, -0.245, 2.13, 0.503, 0.245, 2.13, 0.503)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.061
    rod(white, 0.009, x, 1.34, 0.47, x, 2.13, 0.576)
    rod(ivory, 0.009, x, 2.13, 0.576, x * 0.68, 5.53, 0.24)
  }
  // Fretting hand.
  bud(ink, 0.26, 5.01, 0.09, 0.23, 0.326, 0.173)
  for (let i = 0; i < 4; i++)
    cord(i === 2 ? gold : ivory, 0.056, [
      [0.31, 5.16 - i * 0.123, 0.12],
      [0.189, 5.24 - i * 0.123, 0.293],
      [-0.027, 5.18 - i * 0.123, 0.337],
    ])
  const cello = finish()
  // The bow and hand share a transform. Hair slides over the bridge.
  cord(gold, 0.042, [
    [-2.73, 0.13, 0],
    [-1.21, 0.103, 0],
    [0.92, 0.091, 0],
    [2.655, 0.17, 0],
    [2.71, 0, 0],
  ])
  rod(white, 0.021, -2.43, 0, 0, 2.69, 0, 0)
  rod(ink, 0.102, -2.64, 0.042, 0.012, -2.12, 0.042, 0.012)
  bud(ink, -2.29, 0.126, -0.084, 0.326, 0.182, 0.175)
  for (let i = 0; i < 4; i++) {
    const x = -2.391 + i * 0.12
    cord(i === 1 ? gold : ivory, 0.051, [
      [x, 0.2, -0.1],
      [x + 0.046, 0.204, 0.124],
      [x + 0.026, 0.054, 0.167],
    ])
  }
  const horsehair = finish()
  // Local Y points from shoulder to cuff. The broad sleeves trail the wrist.
  loft(
    [
      [0, 0.32, 0.32],
      [0.23, 0.51, 0.45],
      [0.59, 0.57, 0.49],
      [0.78, 0.41, 0.422],
      [0.91, 0.28, 0.293],
      [1, 0.212, 0.213],
    ],
    ink,
    0.064,
  )
  loft(
    [
      [0.79, 0.449, 0.448],
      [0.89, 0.36, 0.34],
      [0.954, 0.303, 0.302],
    ],
    red,
  )
  for (const y of [0.77, 0.94]) {
    const r = y < 0.8 ? 0.47 : 0.339
    loft(
      [
        [y, r, r],
        [y + 0.039, r - 0.01, r - 0.01],
      ],
      gold,
    )
  }
  const sleeve = finish()
  return { coat, mask, cello, horsehair, sleeve }
}

const vertexShader = `
uniform float time;
attribute float kind;
attribute vec2 part;
varying vec3 dye,N,P,modelP;
varying float material,voice,desk;
void main(){
  desk=part.x;dye=color;material=kind;modelP=position;voice=part.y;
  vec3 p=position;
  if(kind>2.5&&kind<3.5){
    float hem=1.-smoothstep(-1.,4.8,p.y);
    p.x+=hem*(.39*sin(p.y*1.7+time*2.+part.x)+.59*voice*sign(p.x));
    p.z+=hem*(.45*cos(4.*p.x-time*2.7)-.34);
  }
  mat4 world=modelMatrix*instanceMatrix;
  P=(world*vec4(p,1.)).xyz;
  mat3 basis=mat3(world);
  vec3 scale2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
  N=basis*(normal/max(vec3(.00001),scale2));
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const fragmentShader = `
uniform float time;
uniform sampler2D cloth;
varying vec3 dye,N,P,modelP;
varying float material,voice,desk;
float rule(float d,float w){return 1.-smoothstep(w,w+max(.003,fwidth(d)),abs(d));}
void main(){
  vec3 n=normalize(N+vec3(1e-5)), v=normalize(cameraPosition-P+vec3(1e-5));
  n*=dot(n,v)<0.?-1.:1.;
  float rim=1.-abs(dot(n,v));
  vec3 l=normalize(vec3(-.43,.79,.55));
  float sun=dot(n,l);
  float high=smoothstep(.05,.19,sun);
  float grain=texture2D(cloth,P.xy*.048+P.z*.021-vec2(.043,.071)*time).r;
  float wet=texture2D(cloth,P.yx*vec2(.125,.043)+vec2(time*.088,grain*.21)).a;
  float caustic=smoothstep(.75,.98,wet)*smoothstep(.39,.79,grain);
  vec3 c=dye*(.38+.47*high+.26*sun+caustic*.56);
  if(material>.5&&material<1.5){
    float spec=max(.0,dot(n,normalize(l+v+vec3(1e-5))));
    c=dye*(.24+.59*high+.63*rim+smoothstep(.83,.99,spec)+.41*voice);
  }
  if(material>1.5&&material<2.5)c=dye*(.91+1.38*voice);
  if(material>2.5&&material<3.5){
    c+=vec3(.024,.296,.278)*rim*rim*(.4+grain);
    c+=vec3(.055,.24,.212)*caustic;
  }
  if(material>3.5){
    // Painted closed lids part for a sliver of amber on the downbeat.
    vec2 q=vec2(abs(modelP.x),modelP.y);
    float u=clamp((q.x-.094)/.564,0.,1.);
    float almond=sin(3.14159*u);
    float d=q.y+.074-.173*u+.081*almond;
    float liner=rule(d,.096*almond)*step(.001,almond);
    float tear=rule(q.x-.317-.023*sin(4.*q.y),.012)*step(-.72,q.y)*step(q.y,-.08);
    float kohl=rule(d-.199,.018*almond)*step(.001,almond);
    float lip=rule(q.y+.61-.195*q.x,.022)*(1.-smoothstep(.08,.184,q.x));
    float jewel=1.-smoothstep(.096,.108,q.x+abs(q.y-.272)*.576);
    c=mix(vec3(.063,.23,.266),vec3(.89,.865,.706),.5+.38*sun+.11*high);
    c=mix(c,vec3(.55,.015,.031),max(max(lip,jewel),kohl));
    c=mix(c,vec3(.011,.004,.014),liner);
    c+=vec3(1.8,.63,.12)*(tear*.56+liner*rule(d,(.012+.041*voice)*almond)*(.63+voice));
  }
  c+=vec3(.09,.67,.69)*(rim*rim*(.28+.54*caustic+.45*voice));
  float water=1.-smoothstep(.0,3.3,P.y+.92*grain);
  c=mix(c,vec3(.005,.053,.112)+vec3(.024,.34,.36)*caustic,water*.89);
  float flare=smoothstep(1.03,1.81,time)-smoothstep(2.,2.82,time);
  float rear=smoothstep(9.,29.,length(cameraPosition-P));
  float falloff=.82-.59*smoothstep(1.8,6.,desk);
  float trim=(material>.5&&material<2.5)?1.:.0;
  float face=step(3.5,material);
  vec3 lit=mix(vec3(.038,.25,.37),vec3(.44,.81,.86),falloff);
  vec3 tint=mix(lit, vec3(1.,.75,.49),trim*(.44+.43*voice));
  c*=mix(tint, vec3(.76,.93,.94),face)*(.29+.36*falloff+.23*flare+.64*voice);
  c*=1.-.79*(1.-smoothstep(.2,6.7,P.y));
  vec3 tintFog=vec3(.003,.049,.093)+vec3(.021,.092,.11)*caustic;
  c=mix(c,tintFog,clamp(rear*(.095+.054*desk),.0,.46));
  c+=face*vec3(.094,.081,.06)*smoothstep(.11,.76,grain);
  c+=vec3(.041,.33,.32)*caustic*(.29+rim)+vec3(.005,.021,.039)*rear;
  float hush=smoothstep(5.76,6.91,time)*(1.-smoothstep(7.49,7.88,time));
  c=mix(c,c*vec3(.22,.25,.47),hush*(1.-trim)*(.97-.48*face));
  c+=hush*trim*vec3(.84,.31,.039)*(.16+.43*rim);
  c*=1.-.74*smoothstep(7.22,7.43,time)*(1.-smoothstep(7.5,7.54,time))*(1.-trim);
  c+=vec3(1.34,.48,.07)*voice*trim*rim;

  gl_FragColor=vec4(clamp(c,vec3(0.),vec3(4.)),1.);
}`
const up = new V(0, 1, 0)
export function orchestra(stage, uniforms, small) {
  const shapes = workshop(small),
    scratch = new T.Object3D(),
    m = new T.Matrix4()
  const mat = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    side: T.DoubleSide,
    vertexColors: true,
  })
  const rank = [
    [0, -19.2, 2.22, 0],
    [-5.78, -15.94, 1.52, 0.29],
    [5.78, -15.94, 1.52, -0.29],
    [-11.76, -12.42, 1.32, 0.56],
    [11.76, -12.42, 1.32, -0.56],
    [-15.51, -6.23, 1.13, 0.93],
    [15.51, -6.23, 1.13, -0.93],
  ]
  function batch(name, n) {
    const geo = shapes[name]
    const part = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('part', part)
    const mesh = new T.InstancedMesh(geo, mat, n)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.name = 'Opera · ' + name
    mesh.frustumCulled = false
    stage.add(mesh)
    return mesh
  }
  const coat = batch('coat', 7),
    mask = batch('mask', 7),
    cello = batch('cello', 7),
    bow = batch('horsehair', 7),
    sleeve = batch('sleeve', 14)
  const parts = [coat, mask, cello, bow, sleeve],
    base = new T.Object3D(),
    grip = new V(),
    dir = new V(),
    contact = new V()
  let accent = 0,
    index = 0
  function place(batch, i) {
    scratch.updateMatrix()
    batch.setMatrixAt(i, m.multiplyMatrices(base.matrix, scratch.matrix))
    batch.geometry.attributes.part.setXY(i, index, accent)
  }
  function arm(side) {
    scratch.position.set(side * 1.17, 4.84, 0.21)
    dir.subVectors(grip, scratch.position)
    scratch.scale.set(0.96, max(0.01, dir.length()), 0.94)
    scratch.quaternion.setFromUnitVectors(up, dir.normalize())
    place(sleeve, index * 2 + (side === 1 ? 1 : 0))
    scratch.scale.setScalar(1)
  }
  function evaluateAt(t, beats, cam, release) {
    const ending = smooth(7.49, 7.87, t)
    for (index = 0; index < rank.length; index++) {
      const [x, z, s, yaw] = rank[index],
        tier = (index + 1) >> 1,
        section = index % 2 === 1 ? -1 : 1
      const delay = tier * 0.132,
        breathe = sin(t * 2.11 + index * 0.73)
      const upstroke = smooth(0.74 + delay, 1.72 + delay, t)
      const sink = release
        ? smooth(0.11, 0.94, release)
        : smooth(8.36 - 0.133 * tier, 9.44 - 0.136 * tier, t)
      // Looking through a player at the back of the orchestra must never
      // cover the playing area. Lower the near desk as it crosses the eye.
      const clear = smooth(-3.7, 5.4, x * sin(cam) + z * cos(cam))
      const prepare = smooth(5.73, 7.04, t)
      const bend = smooth(1.99, 3.11, t) * (index === 0 ? 1.32 : 0.13)
      const reach = prepare * (1 - smooth(7.42, 7.73, t))
      const down1 = smooth(beats[0] - 0.125, beats[0] + 0.135, t)
      const down2 = smooth(beats[1] - 0.135, beats[1] + 0.142, t)
      const tutti = smooth(7.414, 7.626, t)
      const lead = index === 0 ? 0.45 : section < 0 ? 1 : 0.18
      const follow = index === 0 ? 0.45 : section > 0 ? 1 : 0.18
      accent =
        lead * exp(-abs(t - beats[0]) * 7) + follow * exp(-abs(t - beats[1]) * 7) + exp(-abs(t - 7.5) * 4)
      base.scale.setScalar(s)
      base.position.set(
        x,
        s *
          (0.089 * breathe - 9.14 * (1 - upstroke + sink + clear) - bend + 0.17 * reach - 0.96 * ending),
        z,
      )
      base.rotation.set(
        0.04 * breathe + 0.076 * accent + 0.113 * reach + 0.18 * ending,
        yaw,
        0.029 * sin(t * 2.18 + index),
        'YXZ',
      )
      base.updateMatrix()
      scratch.position.set(0, 0, 0)
      scratch.rotation.set(0, 0, 0)
      place(coat, index)
      scratch.position.set(0, 6.36, 0.32)
      scratch.rotation.set(
        0.44 * (1 - smooth(1.44 + delay, 2.14 + delay, t)) +
          0.08 +
          0.13 * accent -
          0.19 * prepare +
          0.64 * ending,
        -0.16 * sin(t * 1.7 + index),
        0.084 * sin(t * 2.23 + index),
      )
      place(mask, index)
      scratch.position.set(-0.41, 0.04, 1.24)
      scratch.rotation.set(0.026, 0, -0.148)
      place(cello, index)
      // Fix the contact to the string segment, not to a free world point.
      const along = (2.68 - 2.13) / (5.53 - 2.13)
      contact.set(0, 2.68, 0.576 + (0.24 - 0.576) * along).applyMatrix4(scratch.matrix)
      grip.set(0.26, 5.01, 0.09).applyMatrix4(scratch.matrix)
      arm(1)
      const bowing =
        lead * (smooth(2.55, 3.64, t) - 2 * down1) + follow * (2 * down2 - smooth(4.19, 5.16, t))
      const pull = bowing * (1 - prepare) + prepare - 2.03 * tutti
      const angle = -0.18 + 0.106 * breathe + 0.16 * pull + 0.34 * prepare - 0.88 * tutti
      scratch.position.set(1.36 * pull * cos(angle), 1.36 * pull * sin(angle), 0.021).add(contact)
      scratch.rotation.set(0, 0, angle)
      place(bow, index)
      grip.set(-2.29, 0.126, -0.084).applyMatrix4(scratch.matrix)
      arm(-1)
    }
    for (const p of parts) p.instanceMatrix.needsUpdate = p.geometry.attributes.part.needsUpdate = true
  }
  function dispose() {
    for (const p of parts) {
      p.dispose()
      p.geometry.dispose()
    }
    mat.dispose()
  }
  return { evaluateAt, dispose }
}
