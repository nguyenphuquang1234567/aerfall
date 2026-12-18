import { requiem } from './requiem'
// Props emerge through the inlay. The batches live exclusively in
// the effects scene, after the stage and all characters have written depth.
import * as T from 'three'
import { surface, TAU } from '../mesh'
import { smooth } from '../combat'
import { atelier } from './porcelain'
import { moves, dancer } from './duel'
import { portraits } from './shroud'
import { wake } from './marionette'
import { barAngle } from './clockwork'
import { CONTACT, SEAM_Y, SEAM_Z } from './cut'
const { sin, cos, PI, max, min, abs, hypot } = Math
const marrow = 0xd59c86,
  umber = 0x6b2125,
  lacquer = 0x240822,
  garnet = 0x950927
const gilt = new T.Color(1.36, 0.46, 0.126),
  scarlet = new T.Color(1.57, 0.022, 0.046),
  pearl = new T.Color(2.19, 1.18, 0.53)
const sides = [-1, 1]
const [snip, spring] = moves.tailor.beats,
  [nail, recall] = moves.trace.beats
// Embossed scissor jaws. Asymmetric hollow notches and a cutting bevel,
// a separate quillon, a riveted gemstone and openwork chased in brass.
function barb() {
  const b = atelier()
  function section(u) {
    return (
      0.027 +
      0.319 * (1 - u ** 0.73) * (0.97 + 0.47 * sin(PI * u)) * (1 - 0.33 * Math.exp(-abs(u - 0.24) * 42))
    )
  }
  b.shape(
    surface(29, 10, (u, v) => {
      const a = v * TAU,
        r = section(u)
      return [0.23 * u * u + r * cos(a), u * 2.21, 0.46 * r * sin(a)]
    }),
    lacquer,
  )
  for (const s of sides) {
    const rim = []
    for (let i = 0; i <= 29; i++) {
      const u = i / 29
      rim.push([0.23 * u * u + s * section(u), u * 2.21, 0])
    }
    b.stem(rim, 0.042, s === 1 ? pearl : gilt, 0.25, 25)
    b.stem(
      [
        [0.03, 0.08, s * 0.15],
        [-0.05, 0.61, s * 0.126],
        [0.102, 1.46, s * 0.063],
        [0.235, 2.21, 0],
      ],
      0.065,
      scarlet,
      0.02,
      17,
    )
    b.stem(
      [
        [0, 0.11, 0],
        [0.29 * s, 0.28, 0],
        [0.47 * s, 0.53, 0],
        [0.451 * s, 0.82, 0],
      ],
      0.109,
      garnet,
      0.03,
      11,
    )
    b.stem(
      [
        [0, 0.18, s * 0.14],
        [0.19, 0.485, s * 0.091],
        [0.116, 0.73, s * 0.083],
        [0, 0.78, s * 0.124],
        [-0.154, 0.51, s * 0.128],
        [0, 0.18, s * 0.14],
      ],
      0.029,
      gilt,
      0.86,
      17,
    )
    b.gem(0.011, 0.48, s * 0.141, 0.086, 0.177, pearl)
  }
  return b.finish()
}
// A tapering forearm ends in five independently shaped phalange chains.
// Negative space between the finger bones remains visible at battle scale.
function mourner() {
  const b = atelier()
  for (const sign of sides) {
    b.stem(
      [
        [sign * 0.28, 0, -0.074],
        [sign * 0.12, 0.64, 0.02],
        [sign * 0.156, 1.18, 0.094],
        [sign * 0.113, 1.55, 0],
      ],
      0.106,
      marrow,
      0.59,
      10,
    )
    b.stem(
      [
        [sign * 0.47, 0, -0.17],
        [sign * 0.219, 0.75, 0],
        [sign * 0.29, 1.16, -0.032],
        [sign * 0.19, 1.45, 0.067],
      ],
      0.16,
      lacquer,
      0.11,
      9,
    )
    b.stem(
      [
        [sign * 0.14, 1.41, 0],
        [sign * 0.29, 1.51, 0.01],
        [sign * 0.24, 1.63, 0.05],
      ],
      0.054,
      gilt,
      0.2,
      7,
    )
  }
  b.stem(
    [
      [0, 0, 0.172],
      [0, 0.81, 0.151],
      [0, 1.23, 0.144],
      [0, 1.51, 0.125],
    ],
    0.075,
    scarlet,
    0.17,
    10,
  )
  b.egg(0, 1.51, 0.061, 0.192, 0.157, 0.127, umber)
  b.gem(0, 1.46, 0.182, 0.089, 0.196, pearl)
  for (let i = 0; i < 5; i++) {
    const x = (i - 2.47) * 0.178
    const t = i === 0
    const h = [0.17, 0.55, 0.72, 0.65, 0.39][i]
    const pivot = [x, t ? 1.75 : 2.04 - abs(x) * 0.24, 0.01]
    const mid = [x * 1.52, t ? 1.92 : pivot[1] + 0.57 * h, 0.075]
    const end = [x * 1.21, t ? 2.05 : pivot[1] + h * 0.94, 0.31 + h * 0.21]
    b.stem([[x * 0.32, 1.52, 0.037], [x * 0.69, 1.71, 0], pivot], 0.082, marrow, 0.81, 5)
    b.egg(...pivot, 0.092, 0.105, 0.093, gilt)
    b.stem([pivot, mid, end], 0.072, marrow, 0.77, 9)
    b.stem(
      [end, [end[0] * 0.89, end[1] - 0.067, 0.59], [x * 0.5, end[1] - 0.28, 0.69]],
      0.063,
      umber,
      0.01,
      8,
    )
  }
  return b.finish()
}
// Curved flight feather with a hard quill, cut vanes and an inset eye.
// +Y runs from the seam to the distal tip. Each flank has real thickness.
function quill() {
  const b = atelier()
  function spine(u) {
    return 0.37 * sin(PI * u) - 0.67 * u * u
  }
  for (const sign of sides) {
    b.shape(
      surface(52, 8, (u, v, i) => {
        const a = v * TAU
        const split = i === 27 || i === 38 || i === 45
        const w = (0.025 + sin(PI * u) * (0.81 - 0.32 * u)) * (split ? 0.51 : 1)
        const x = w * 0.5 * (1 + cos(a))
        return [
          spine(u) + x * sign,
          6.83 * u - 0.47 * x,
          0.17 * sin(a) * w + 0.33 * sin(PI * u) + x * x * 0.41,
        ]
      }),
      sign < 0 ? garnet : lacquer,
    )
    const outline = [],
      ridge = []
    for (let i = 0; i <= 32; i++) {
      const u = i / 32,
        w = 0.025 + sin(PI * u) * (0.81 - 0.32 * u)
      outline.push([spine(u) + w * sign, 6.83 * u - 0.47 * w, 0.33 * sin(PI * u) + w * w * 0.41])
      ridge.push([spine(u), 6.83 * u, 0.33 * sin(PI * u) + sign * 0.071])
    }
    b.stem(outline, 0.037, sign < 0 ? scarlet : gilt, 0.32, 32)
    b.stem(ridge, 0.085, sign < 0 ? umber : gilt, 0.04, 24)
    b.stem(
      [
        [0.159, 0.63, 0.184],
        [0.337 * sign + 0.225, 1.48, 0.347],
        [0.31 * sign + 0.2, 2.18, 0.484],
        [0.133, 3.25, 0.482],
      ],
      0.038,
      pearl,
      0.19,
      14,
    )
  }
  b.gem(0.21, 1.78, 0.411, 0.179, 0.57, scarlet)
  b.gem(0.21, 1.78, 0.537, 0.053, 0.29, pearl)
  return b.finish()
}

function haunted(pipe) {
  return new T.ShaderMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthWrite: true,
    depthTest: true,
    uniforms: { heroView: pipe.heroView, depthMap: pipe.depth, viewport: pipe.size },
    vertexShader: `
    varying vec3 eye,n,pigment,act,deck;
    void main(){
      mat4 mv=modelViewMatrix*instanceMatrix;
      vec3 local=position,face=normal;
      if(instanceColor.z< -1.5){
        local.x=-local.x;face.x=-face.x;
      }
      eye=(mv*vec4(local,1.)).xyz;
      n=mat3(mv)*face;
      pigment=color;
      act=instanceColor;
      deck=(instanceMatrix*vec4(local,1.)).xyz;
      gl_Position=projectionMatrix*vec4(eye,1.);
    }`,
    fragmentShader: `
    uniform vec3 heroView;
    uniform sampler2D depthMap;
    uniform vec2 viewport;
    varying vec3 eye,n,pigment,act,deck;
    float z(float d){return 10.8/max(.0001,180.-179.94*d);}
    void main(){
      vec3 N=normalize(n+vec3(.00001)), V=normalize(-eye+vec3(.00001));
      float gap=z(texture2D(depthMap,gl_FragCoord.xy/viewport).x)+eye.z;
      if(gap<-.014||deck.y<.002)discard;
      // Fade through the silhouette of the player even in reverse orbit.
      vec2 offset=eye.xy*heroView.z/min(-.001,eye.z)-heroView.xy;
      float cover=smoothstep(.39,1.34,length(offset*vec2(1.,.69)));
      float clearance=mix(1.,cover,smoothstep(-.15,.42,eye.z-heroView.z));
      float opacity=act.x*smoothstep(.0,.103,gap)*clearance*smoothstep(1.1,4.,-eye.z);
      if(opacity<.024)discard;
      float rim=pow(max(.0001,1.-abs(dot(N,V))),2.67);
      float l=dot(N,normalize(vec3(-.42,.76,.45)));
      vec3 base=pigment*(.64+floor(l*3.)*.084);
      float bone=smoothstep(.15,.58,pigment.g);
      float edge=smoothstep(.58,1.21,pigment.r);
      vec3 ghost=mix(vec3(1.,.058,.096),vec3(1.55,.988,.53),bone);
      vec3 hot=mix(ghost,vec3(.43,1.,.83),max(.0,act.z));
      float contact=1.-smoothstep(.03,.43,gap);
      vec3 ink=mix(base,base.bgr*vec3(.76,1.38,1.),max(0.,act.z)*.61);
      vec3 col=ink+hot*(.28*rim+.32*edge+.41*contact+act.y*(.9*edge+.71*rim+contact+.083));
      if(act.z>3.){
        // Gloss under two narrow stage apertures. The ceramic and the
        // darkened silver reflect a cool highlight, even without bloom.
        vec3 ray=reflect(-V,N);
        float window=pow(max(.001,1.-1.61*abs(ray.x-.31*ray.y-.11)),12.);
        float steel=step(4.5,act.z);
        float tone=.69+.28*abs(l);
        float glaze=pow(max(.0001,abs(dot(ray,normalize(vec3(.59,.62,.67))))),14.);
        vec3 glint=vec3(.89,.85,1.24);
        vec3 material=pigment*(tone-.28*steel);
        material+=glint*(window*.33+glaze*.26+rim*.14)*(.33+bone);
        if(steel>.5){
          float gleam=pow(max(.001,1.-abs(ray.y-.31*ray.x-.48)*2.),6.);
          vec3 accent=mix(vec3(.34,.09,.18),vec3(.92,.72,.64),bone);
          material=pigment*(.42+.51*abs(l)+.58*window)+glint*(.22*glaze+.063*rim)
               +accent*(.34*gleam+.67*window+.22*rim);
        }
        col=material+act.y*(glint*(.19+rim+.32*bone)+pigment*.44);
        col+=vec3(.58,.031,.094)*contact*(.29+.5*act.y);
      }
      if(act.z<-.5)col*=vec3(.94,.71,.72)*(.77+.28*act.y);
      gl_FragColor=vec4(min(col,vec3(4.)),opacity);
    }`,
  })
}

// The chipped enamel of the keys. A polished bright ridge is cut
// into one edge, leaving the two garnet facets in deep shadow.
function enamelChip() {
  const b = atelier()
  const points = [
    [-0.103, -0.19, -0.034],
    [0.071, -0.42, 0],
    [0.116, 0.128, 0.03],
    [-0.017, 0.76, 0.016],
  ]
  for (const sign of sides) {
    const apex = [0, 0.12, 0.071 * sign]
    for (let j = 0; j < 4; j++) {
      const g = new T.BufferGeometry()
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute([...apex, ...points[j], ...points[(j + 1) % 4]], 3),
      )
      if (sign < 0) g.setIndex([2, 1, 0])
      g.computeVertexNormals()
      b.shape(g, [lacquer, garnet, sign > 0 ? pearl : scarlet, sign > 0 ? scarlet : gilt][j])
    }
  }
  return b.finish()
}

export function procession(parent, pipe) {
  const mat = haunted(pipe)
  const mobile = matchMedia('(pointer: coarse)').matches
  const pool = []
  function cast(geo, count, name) {
    const m = new T.InstancedMesh(geo, mat, count)
    m.name = name
    m.count = 0
    m.visible = m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.setColorAt(0, new T.Color())
    m.instanceColor.setUsage(T.DynamicDrawUsage)
    m.renderOrder = 4
    parent.add(m)
    pool.push(m)
    return m
  }
  const barbs = cast(barb(), 48, 'Seam')
  const chips = cast(enamelChip(), 48, 'Enamel')
  const grasp = cast(mourner(), 24, 'Revenants')
  const wing = cast(quill(), 32, 'Pinions')
  const pose = new T.Object3D(),
    value = new T.Color()
  function put(m, x, y, z, yaw, roll, pitch, w, h, alpha, hot, cold = 0) {
    if (alpha < 0.025 || h < 0.003 || w < 0.001 || m.count >= m.instanceMatrix.array.length / 16) return
    pose.position.set(x, y, z)
    pose.scale.set(w, h, w)
    pose.rotation.set(pitch, yaw, roll, 'YXZ')
    pose.updateMatrix()
    m.setMatrixAt(m.count, pose.matrix)
    m.setColorAt(m.count++, value.setRGB(alpha, hot, cold))
  }
  let reduced = false
  function rush(d) {
    return (reduced ? 0.42 : 1) * (1 - smooth(0.014, 0.24, d)) * smooth(-0.021, 0.006, d)
  }
  function timing(d, life) {
    return smooth(-0.37, -0.146, d) * (1 - smooth(life * 0.39, life, d))
  }
  function scissors(p, t) {
    const opening = t > spring - 0.48
    const dt = t - (opening ? spring : snip)
    if (dt < -0.38 || dt > 0.83) return
    const cut = smooth(-0.025, 0.065, dt),
      recoil = smooth(0.087, 0.48, dt)
    const heat = rush(dt)
    const alpha = timing(dt, opening ? 0.79 : 0.55)
    const c = cos(p.yaw),
      s = sin(p.yaw)
    for (const side of sides) {
      for (let i = 0; i < 11; i++) {
        const z = 1.04 + i * 1.35
        const x = side * (opening ? 1.48 + 0.69 * z : 0.69 + 0.47 * recoil)
        const X = p.x + c * x + s * z,
          Z = p.z - s * x + c * z
        if (X * X + Z * Z > 196) continue
        const k = sin(i * 2.61 + side)
        const grow = alpha * (0.091 + cut * (1.06 + 0.21 * k + 0.35 * (i % 2)) * (1 - 0.48 * recoil))
        const tilt = opening ? 0.52 + 0.41 * recoil : 0.68 + 0.59 * recoil
        put(barbs, X, 0.075, Z, p.yaw, -side * tilt, 0.24 + 0.14 * k, 0.92 * alpha, grow, alpha, heat)
      }
    }
  }
  const prints = new Array(8)
  function hands(p, t) {
    const out = t > recall - 0.66,
      d = t - (out ? recall : nail)
    if (d < -0.61 || d > 0.81) return
    const light = rush(d),
      reveal = timing(d, out ? 0.77 : 0.57)
    const born = smooth(-0.04, 0.098, d),
      fall = smooth(0.15, 0.76, d)
    const nodes = p.nodes
    // Hands rise out of the engraved mouths. Both the stamp and its
    // socket use the same deck UV at full pressure (384 * .042).
    if (out) {
      for (let i = 0; i < portraits.length; i++) {
        const stamp = portraits[i]
        const x = (stamp[0] - 192) / 16.128,
          z = (stamp[1] - 192) / 16.128
        let safe = false
        for (const pt of nodes) if (hypot(pt.x - x, pt.z - z) < 5.6) safe = true
        if (safe) continue
        const reach = smooth(-0.11, 0.086, d - 0.017 * (i % 3))
        const size = 1.2 * stamp[2]
        const h = (reach - 1) * 3.2 * size - fall * size * 3.42 - 0.08
        const yaw = Math.atan2(-x, -z)
        put(
          grasp,
          x,
          h,
          z,
          yaw,
          0.14 * sin(3.2 * i),
          0.09 + 0.36 * reach + 0.43 * fall,
          size,
          size * 1.31,
          reveal,
          0.23 * light,
          1,
        )
      }
      return
    }
    // Keep two crossing pairs for a stationary target, even when eight
    // samples fell at the same place. A moving trail gets alternating arms.
    let n = 0
    for (const q of nodes) {
      let overlap = false
      for (let j = 0; j < n; j++) {
        if (hypot(q.x - prints[j].x, q.z - prints[j].z) < 1.4) {
          overlap = true
          break
        }
      }
      if (!overlap) prints[n++] = q
    }
    const number = n === 1 ? 2 : n
    for (let i = 0; i < number; i++) {
      const q = prints[n === 1 ? 0 : i]
      const next = prints[min(i + 1, n - 1)],
        prev = prints[max(0, i - 1)]
      const yaw = n > 1 ? Math.atan2(next.x - prev.x, next.z - prev.z) : p.yaw + (i * PI) / 2
      for (const side of sides) {
        if (n > 2 && (i % 2 === 0) !== side > 0) continue
        const angle = yaw + (side * PI) / 2
        const offset = 1.62
        const X = q.x + sin(angle) * offset,
          Z = q.z + cos(angle) * offset
        if (X * X + Z * Z > 196) continue
        const roll = 0.3 * sin(2.35 * i + side)
        const k = 0.85 + 0.19 * cos(i * 4.77 + side)
        const size = 1.17 * k
        const lag = 0.029 * (i % 3)
        const rise = smooth(-0.09, 0.097, d - lag)
        const y = (rise - 1) * size * 2.43 - fall * size * 3.04 - 0.13
        put(
          grasp,
          X,
          y,
          Z,
          angle + PI + side * (0.51 + 0.35 * fall),
          roll,
          0.33 + 0.22 * born - 0.48 * fall,
          0.94 * size,
          size,
          reveal,
          light * 0.37,
          0,
        )
      }
    }
  }
  function verdict(cast, t) {
    const yaw = cast.view,
      s = sin(yaw),
      c = cos(yaw),
      dt = t - CONTACT
    const rise = smooth(17.51, 19.48, t)
    const fire = rush(dt)
    const recoil = smooth(0.017, 0.59, dt)
    const retract = 1 - smooth(0.08, 0.62, dt)
    const unfold = smooth(18.46, 20.86, t)
    const focus = 1 - smooth(-0.16, -0.064, dt) * (1 - smooth(0.006, 0.14, dt))
    for (const side of sides) {
      // Back-swept feathers open from under the pendant and break off in
      // two banks. Cut edges kick upwards, away from the refuge on the floor.
      for (let i = 0; i < 9; i++) {
        const u = i / 8
        const lift = smooth(17.55 + u * 0.65, 19.14 + 0.51 * u, t)
        const spread = unfold * (0.45 - u * 0.94)
        const X = side * (1.45 + u * 0.51 + recoil * (5.21 + 1.13 * u))
        const Y = SEAM_Y + 1.12 - (1 - rise) * 3.68 - 1.61 * u + recoil * (2.76 - u * 3.4)
        const Z = SEAM_Z - 2.6 - u * 1.87 - 4.26 * unfold - 2.71 * recoil
        const loose = smooth(0.09 + u * 0.09, 0.83, u * 0.1 + dt)
        const roll = -side * (1.27 + u * 0.18 - spread + 0.41 * (1 - lift) + (0.27 + 0.69 * u) * loose)
        const h = lift * (1.97 - 0.76 * u) * (0.63 + 0.37 * unfold) * (1 - loose * 0.21)
        put(
          wing,
          X * c + Z * s,
          Y,
          Z * c - X * s,
          yaw + side * (0.6 - 0.39 * unfold),
          roll,
          -0.32 + u * 0.35,
          1.41 * lift,
          h,
          lift * retract * (0.27 + 0.66 * focus),
          0.074 + 0.98 * fire,
          side < 0 ? -1 : -2,
        )
      }
    }
    // Eight separate hooked anchors match the eight ropes. Swing out of
    // the boards after the jaw falls, never into a handprint.
    const marks = cast.marks[0],
      other = cast.marks[2]
    for (let i = 0; i < 8; i++) {
      const angle = yaw + ((i + 0.5) * PI) / 4
      for (let j = mobile ? 0 : -1; j <= (mobile ? 0 : 1); j++) {
        const th = angle + j * 0.095
        const x = 13.87 * sin(th),
          z = 13.87 * cos(th)
        const d = dt - 0.026 * abs(j)
        const erupt = smooth(-0.015, 0.091, d),
          rest = smooth(0.11, 0.67, d)
        const k = (j === 0 ? 1 : 0.62) * (0.21 + erupt * 2.04) * (1 - 0.43 * rest)
        const alpha = smooth(18.48, 19.68, t) * (1 - smooth(0.51, 1.12, d))
        const near = min(hypot(marks.x - x, marks.z - z), hypot(other.x - x, other.z - z))
        if (near < 3.69) continue
        put(barbs, x, 0.077, z, th, -j * 0.24, 0.26 + 0.47 * rest, 1.38 * alpha, k, alpha, fire * 0.93)
      }
    }
  }
  function downbeat(a, t) {
    const last = a.fired - 1
    if (last < 0) return
    const d = t - a.beats[last],
      finish = last === 6
    if (d < 0 || d > 1.09) return
    const yaw = dancer(a, a.beats[last])
    const count = finish ? (mobile ? 8 : 11) : 7
    // Each burst starts at a single point of contact. Neither the
    // dancer's octave nor the open door emits splinters.
    for (let i = 0; i < count; i++) {
      const theta = finish ? barAngle(yaw, i, count) : yaw + (PI * (i + 1)) / 4
      for (let j = 0; j < (mobile || reduced ? 2 : finish ? 4 : 3); j++) {
        const seed = 13.17 * i + 1.95 * j + 4.13 * last
        const u = d - 0.018 * j
        const life = (finish ? 0.861 : 0.63) * (0.93 + 0.16 * cos(seed))
        if (u < 0 || u >= life) continue
        const x = u / life,
          sign = j % 2 ? 1 : -1
        const r = (finish ? 10.32 : 13.91) + (finish ? 2.38 : -2.05) * x * (0.9 + 0.39 * sin(seed))
        const angle = theta + sign * x * (0.14 + 0.089 * cos(seed))
        const up =
          (finish ? 4.28 : 2.96) * (1 - 0.18 * j) * (0.84 + 0.19 * sin(seed)) * (reduced ? 0.64 : 1)
        const h = 0.13 + 4 * up * x * (1 - x)
        const len = (finish ? 2.57 : 1.52) * (1 - 0.186 * j) * (1 - smooth(0.08, 0.83, x) * 0.82)
        const alpha = 1 - smooth(0.48, 1, x)
        put(
          chips,
          r * sin(angle),
          h,
          r * cos(angle),
          theta + seed + 3.1 * x,
          sign * (0.28 + x * 3.27),
          cos(seed) * 0.41 + 0.57 * x,
          len * 0.76,
          len,
          alpha,
          rush(u) + 0.55 * alpha,
        )
      }
    }
  }
  const souls = requiem(parent, pipe)
  const cues = wake(cast, put, rush, mobile, chips)
  function update(f, still) {
    souls.update(f.cast, still)
    reduced = still
    for (const m of pool) m.count = 0
    const a = f.cast,
      t = a?.t,
      p = a?.marks[0]
    if (p) {
      cues(a, still)
      if (a.id === 'tailor') scissors(p, t)
      if (a.id === 'trace') hands(p, t)
      if (a.id === 'ball') downbeat(a, t)
      if (a.id === 'ninth') {
        if (t > 17.5 && t < 22.66) verdict(a, t)
      }
    }
    for (const m of pool) {
      m.visible = m.count > 0
      if (m.visible) m.instanceColor.needsUpdate = m.instanceMatrix.needsUpdate = true
    }
  }
  function dispose() {
    for (const m of pool) {
      m.removeFromParent()
      m.geometry.dispose()
      m.dispose()
    }
    souls.dispose()
    mat.dispose()
  }
  return { update, dispose }
}
