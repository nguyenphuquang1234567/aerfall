import * as T from 'three'
import { buffer, TAU, surface } from '../mesh'
import { smooth } from '../combat'
import { clearance } from './corvid'

const { sin, cos, PI, abs, max } = Math

// Keep the two roots in world space even when the player orbits around
// Akame. Each sits well beyond the widest possible pair of white petals.
export function roseSeat(mark, i, out, flank) {
  const lateral = i ? 9.53 : -9.53
  const along = (i ? 1 : -1) * 3.26 * flank
  out.x = lateral * cos(mark.yaw) + along * sin(mark.yaw)
  out.z = -lateral * sin(mark.yaw) + along * cos(mark.yaw)
  return out
}

// A rose is a spiral of overlapping cupped blades. Each blade rolls
// back over its lip as it opens. Its root stays embedded in the calyx.
// The outer whorl comes apart first when the strings go slack.
function corolla(close) {
  const p = [],
    shut = [],
    uv = [],
    ix = [],
    meta = []
  const layers = close ? [4, 5, 7, 8, 10] : [4, 6, 8]
  const nx = close ? 14 : 6,
    ny = close ? 10 : 5
  for (let row = 0; row < layers.length; row++) {
    const n = layers[row],
      r = row / (layers.length - 1)
    for (let j = 0; j < n; j++) {
      const seed = 0.5 + 0.5 * sin(18.47 * j + 9.39 * row)
      const a = (TAU * j) / n + row * 2.398 + 0.13 * seed
      for (let v = 0; v <= ny; v++)
        for (let u = 0; u <= nx; u++) {
          const k = p.length / 3,
            t = v / ny,
            w = (2 * u) / nx - 1
          const tip = t * (1 - 0.14 * w * w - 0.03 * cos(8 * w + seed * 5))
          const arch = sin(PI * tip)
          const theta = a + ((w * PI) / n) * (1.55 + 0.38 * arch) + 0.61 * (1 - tip) + 0.14 * r
          const curl = tip ** 5 * (0.09 + 0.053 * cos(w * 5 + j) + 0.051 * sin(w * 8 + a))

          const closed = 0.018 + (0.103 + 0.21 * r) * (0.32 + 1.18 * arch + 0.21 * tip) + 0.36 * curl
          const tall = tip * (0.96 + 0.31 * r + 0.073 * seed) - 0.36 * curl + 0.09 * w * arch
          const width = 0.034 + 0.071 * r + (0.104 + 0.67 * r) * tip + (0.072 + 0.075 * r) * arch + curl
          const height =
            0.026 +
            (0.65 - 0.43 * r) * tip +
            0.11 * arch +
            0.073 * w * arch +
            0.064 * seed * tip -
            curl * 0.68
          p.push(width * sin(theta), height, width * cos(theta))
          shut.push(closed * sin(theta), tall, closed * cos(theta))
          meta.push(r, seed, a)
          uv.push(t, w)
          if (u && v) ix.push(k - nx - 2, k - nx - 1, k, k, k - 1, k - nx - 2)
        }
    }
  }
  const g = buffer(p, ix, uv)
  g.setAttribute('bud', new T.Float32BufferAttribute(shut, 3))
  g.setAttribute('whorl', new T.Float32BufferAttribute(meta, 3))
  return g
}
const vertexShader = `
attribute vec3 bud,whorl;
varying vec3 point,view,velvet;
varying vec2 leaf;
varying vec3 act;
uniform float still,clock;
void main(){
  vec3 a=instanceColor;
  act=a;leaf=uv;velvet=whorl;
  float f=smoothstep(.165*(1.-whorl.x),.86+.14*whorl.y,a.x);
  float release=smoothstep(.31*(1.-whorl.x),1.,a.z);
  vec3 p=mix(bud,position,f);
  float w=whorl.z;
  float roll=release*(.7+whorl.y*1.8);
  p.yz=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p.yz;
  float drift=release*(1.+whorl.x*.83)*(.54+whorl.y*.78);
  p+=vec3(sin(w+release)*.61, .93+.28*whorl.y, cos(w+release)*.41)*drift*(1.-.6*still);
  p.y+=sin(5.*clock+whorl.y*9.)*.024*uv.x*uv.x*f;
  point=(instanceMatrix*vec4(p,1.)).xyz;
  vec4 mv=modelViewMatrix*vec4(point,1.);
  view=mv.xyz;
  gl_Position=projectionMatrix*mv;
}`
const fragmentShader = `
${clearance}
varying vec3 point,view,velvet,act;
varying vec2 leaf;
void main(){
  vec2 screen=gl_FragCoord.xy/viewport;
  float gap=lin(texture2D(depthMap,screen).x)-lin(gl_FragCoord.z);
  float pass=visibility(point,view)*smoothstep(-.01,.116,gap);
  vec3 n=normalize(cross(dFdx(view),dFdy(view))+vec3(.00001));
  vec3 eyeRay=normalize(-view+vec3(.0001));
  float light=abs(dot(n,vec3(-.41,.75,.51)));
  float vin=leaf.x, lip=smoothstep(.88,.99,vin);
  float grainy=texture2D(grain,vec2(leaf.y*.49+velvet.y,vin*.2)).r;
  float ridges=.94+.025*cos(49.*leaf.y+7.*vin+grainy*5.)+.071*grainy;
  float tear=act.z*(1.33+.21*velvet.x);
  float fiber=vin*.49+.23*grainy+.17*velvet.y+.11*abs(leaf.y);
  if(pass<.012 || fiber<tear)discard;
  float edge=line(vin-.987,.003)*.8+line(abs(leaf.y)-.999,.002)*.25;
  float fold=pow(max(.0001,1.-abs(dot(n,eyeRay))),2.);
  float face=.11+.86*light*light;
  float dye=vin*vin*(.49+.51*velvet.y)*ridges;
  vec3 wine=vec3(.067,.001,.024), scarlet=vec3(1.25,.005,.065);
  vec3 color=mix(wine*.21,scarlet,dye*face)*(.67+.63*lip);
  color+=vec3(1.2,.081,.071)*(fold*.38*vin+lip*.1+act.y*(.019+.29*vin*vin));
  color+=vec3(1.76,.68,.21)*edge*(.05+.11*velvet.y+.32*act.y);
  color+=vec3(1.21,.21,.13)*smoothstep(.86,.99,light)*vin*(.11+.44*act.y);
  color+=vec3(1.44,.21,.053)*(1.-smoothstep(.01,.06,fiber-tear))*step(.01,tear);
  gl_FragColor=vec4(color,pass*(1.-smoothstep(.23,.72,act.z)));
}`

export function funeralGarden(parent, uniforms, boss, cord) {
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: true,
  })
  function plant(name, high, count) {
    const m = new T.InstancedMesh(corolla(high), mat, count)
    m.name = name
    m.visible = m.frustumCulled = false
    m.renderOrder = 2
    m.setColorAt(0, new T.Color())
    m.instanceColor.setUsage(T.DynamicDrawUsage)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    parent.add(m)
    return m
  }
  const bed = plant('Velvet garden', false, 72),
    pair = plant('Sister roses', true, 2)
  const scatter = new T.InstancedMesh(
    surface(8, 6, (u, v) => {
      const w = 2 * v - 1
      return [
        0.67 * w * sin(2.58 * u),
        u * (1 - 0.19 * w * w),
        0.34 * sin(u * PI) * (1 - w * w) - 0.29 * u ** 4 + 0.13 * w * u,
      ]
    }),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      depthWrite: true,
      vertexShader: `varying vec3 point,view,dye; varying vec2 st;
      void main(){dye=instanceColor;st=uv;
       point=(instanceMatrix*vec4(position,1.)).xyz;
       vec4 mv=modelViewMatrix*vec4(point,1.); view=mv.xyz;
       gl_Position=projectionMatrix*mv;
      }`,
      fragmentShader: `${clearance}
      varying vec3 point,view,dye; varying vec2 st;
      void main(){
        float gap=lin(texture2D(depthMap,gl_FragCoord.xy/viewport).x)-lin(gl_FragCoord.z);
        float pass=visibility(point,view)*smoothstep(-.01,.12,gap);
        if(pass<.02)discard;
        vec3 n=normalize(cross(dFdx(view),dFdy(view))+vec3(.00001));
        float silk=abs(dot(n,vec3(-.47,.68,.52)));
        float fold=.13+.56*silk+.52*st.x*st.x;
        vec3 body=dye*fold;
        float edge=line(st.x-.993,.014)+.61*line(abs(st.y-.5)-.496,.004);
        body+=vec3(.83,.37,.091)*edge;
        gl_FragColor=vec4(body,pass);
      }`,
    }),
    60,
  )
  scatter.name = 'Scattered petals'
  scatter.visible = scatter.frustumCulled = false
  scatter.renderOrder = 2
  scatter.setColorAt(0, new T.Color())
  scatter.instanceColor.setUsage(T.DynamicDrawUsage)
  scatter.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(scatter)
  const temp = new T.Object3D(),
    pigment = new T.Color(),
    seat = {}
  function flower(m, x, y, z, width, height, h, tilt, roll, open, heat, loss) {
    if (width <= 0.004 || loss >= 0.72) return
    temp.position.set(x, y, z)
    temp.scale.set(width, height, width)
    temp.rotation.set(tilt, h, roll, 'YXZ')
    temp.updateMatrix()
    m.setMatrixAt(m.count, temp.matrix)
    m.setColorAt(m.count++, pigment.setRGB(open, heat, loss))
  }
  function closeGarden(p, t, still) {
    const age = t - p.time
    const maxBeds = still ? 9 : 13
    // Broken drifts of roses. Keep the inboard edge clear of both the
    // safe floor and the still-visible centreline of the other attack.
    for (let j = 0; j < maxBeds; j++) {
      const turn = (TAU * (j + 0.48 * sin(j * 9.73))) / maxBeds + p.nodes[0].yaw
      for (let i = 0; i < 4; i++) {
        const seed = 0.5 + 0.5 * sin(43.17 * j + i * 1.68)
        const h = turn + 0.147 * (i - 1.5) + 0.05 * seed
        const s = sin(h),
          c = cos(h)
        const d = age + 0.17 * seed - 0.09
        const lift = smooth(-1.17, -0.21, d)
        const bloom = smooth(-0.19, 0.081, age - 0.077 * seed)
        const heat = smooth(-0.074, 0.02, age) * (1 - smooth(0.04, 0.36, age))
        const loss = smooth(0.13, 0.93, age + 0.12 * seed)
        const width = (i === 1 ? 1.29 + seed * 0.58 : 0.41 + 0.55 * seed) * lift
        const start = 13.59 - width * 0.42
        const r =
          start +
          (p.rim + width * 1.17 + 0.31 + seed * 0.69 + (i === 3 ? 1.08 : 0) - start) *
            smooth(-0.62, 0.012, d)
        const q = p.nodes[0]
        const lane = abs((s * r - q.x) * cos(q.yaw) - (c * r - q.z) * sin(q.yaw))
        const k = width * smooth(q.r - 0.05, q.r + 1.14, lane)
        flower(
          bed,
          r * s,
          0.022,
          r * c,
          k,
          k * (0.81 + 0.7 * seed),
          h,
          -0.13 - 0.34 * seed,
          0.34 * sin(i * 9),
          0.46 + 0.54 * bloom,
          heat * 0.23,
          loss,
        )
      }
    }
  }
  function fold(a, t, f, still) {
    const m = a.marks[8]
    if (!m) return
    const d = t - m.time,
      knot = smooth(-1.82, -0.64, d)
    const wind = smooth(-1.48, -0.27, d),
      fall = smooth(-0.159, 0, d)
    const open = smooth(-0.095, 0.094, d),
      snap = smooth(-0.03, 0.027, d) - smooth(0.063, 0.47, d)
    const loss = smooth(0.28, 1.29, d)
    const cast = smooth(-1.81, -0.74, d) - smooth(0.019, 0.34, d)
    for (let i = 0; i < 2; i++) {
      roseSeat(m, i, seat, a.choice)
      const s = i ? 1 : -1
      const x = seat.x,
        z = seat.z
      const y = 0.046 + (1 - fall) * (0.48 + 2.45 * wind)
      const k = (2.31 + 2.92 * open + 0.38 * snap) * knot
      const wrist = boss.sisterWrists?.[i]
      if (wrist && cast > 0) {
        const X = wrist.x + f.ox,
          Z = wrist.z + f.oz
        const pull = 1 - smooth(0.025, 0.331, d)
        cord(
          X,
          wrist.y,
          Z,
          X + (x - X) * pull,
          wrist.y + (y + 0.58 * k - wrist.y) * pull,
          Z + (z - Z) * pull,
          0.069 * cast,
          0,
          wind > 0.76,
        )
      }
      flower(
        pair,
        x,
        y,
        z,
        k,
        k * (1.26 - 0.05 * fall),
        a.view,
        0.29 * open,
        0.27 * s * wind - 0.47 * s * open,
        open,
        snap * 0.74,
        loss,
      )
      // A bank of petals peels off each corolla, crossing the backlit
      // window in two opposed arcs. Slow them at the crest of the throw.
      const count = still ? 10 : 26
      for (let j = 0; j < count; j++) {
        const u = j / count,
          v = 0.5 + 0.5 * sin(j * 15.81 + 3.74)
        const age = d + 0.012 - u * 0.164
        if (age <= 0) continue
        const kick = 1 - (1 - Math.min(1, age * 2.24)) ** 3
        const away = s * (1.97 + 4.65 * v) * kick - s * 2.71 * age * age
        const sweep = (u - 0.4) * 11 * kick
        const h = (1.02 + 5.8 * u + 2.87 * v) * kick - 3.7 * age * age
        const size = (0.41 + 0.74 * v) * smooth(0, 0.21, age) * (1 - smooth(0.46, 0.99, age))
        if (h < 0 || size < 0.005) continue
        temp.position.set(
          x + cos(a.view) * away + sin(a.view) * sweep,
          1.34 + h,
          z - sin(a.view) * away + cos(a.view) * sweep,
        )
        temp.scale.setScalar(size)
        const spin = age * (still ? 0.91 : 4.8)
        temp.rotation.set(
          -0.67 + u * 3.81 + spin * 0.77,
          j * 0.84 + spin * v,
          s * (0.27 + u * 3.43 + spin),
        )
        temp.updateMatrix()
        scatter.setMatrixAt(scatter.count, temp.matrix)
        scatter.setColorAt(scatter.count++, pigment.setRGB(0.25 + 0.81 * v, 0.005 + 0.08 * v * v, 0.048))
      }
      for (let j = 0; j < (still ? 5 : 9); j++) {
        const v = 0.5 + 0.5 * sin(8.72 * j)
        const b = (TAU * j) / 9
        const u = smooth(-0.035, 0.21, d - v * 0.069)
        const width = (0.79 + v * 0.93) * u
        const distance = 4.16 + v * 1.41
        const up = x + cos(b) * distance,
          front = z + sin(b) * distance
        if (
          Math.hypot(up, front) > 13.63 ||
          abs(up * cos(m.yaw) - front * sin(m.yaw)) < m.r + width + 0.21
        )
          continue
        flower(
          bed,
          up,
          0.047,
          front,
          width,
          width * 1.4,
          b,
          0.48,
          0.01,
          0.28 + 0.72 * u,
          snap * 0.71,
          loss,
        )
      }
    }
  }
  function commit(m) {
    m.visible = m.count > 0
    if (m.visible) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true
  }
  return (f, t, still) => {
    pair.count = bed.count = scatter.count = 0
    if (t >= 0) {
      const a = f.cast
      for (let i = 4; i <= 6; i += 2) {
        const p = a.marks[i]
        if (p && t >= p.start && t < p.time + 0.96) closeGarden(p, t, still)
      }
      if (t >= 26.74 && t < 29.94) fold(a, t, f, still)
      // Bury the bottom of the apparition in real petals. The frame
      // follows the puppet as her scale returns to normal.
      if (t > 25.73 && t < 33.64) {
        const h = a.apse ?? a.view
        const k = smooth(25.73, 26.91, t) * (1 - smooth(32.7, 33.63, t))
        const reach = 10.35 + smooth(29.32, 32.1, t) * 2.45 - 12.02 * smooth(32.29, 33.65, t)
        for (let i = 0; i < 9; i++) {
          const x = (i - 4) * 1.31 * k,
            z = (1.49 - 0.157 * (i - 4) ** 2 + 0.54 * sin(i * 13.8)) * k - reach
          const size = (1.39 + 0.57 * cos(i * 7.66)) * k
          flower(
            bed,
            x * cos(h) + z * sin(h),
            0.013,
            z * cos(h) - x * sin(h),
            size,
            size * 1.49,
            h,
            0.46,
            0.33 * sin(i * 4.5),
            0.94,
            0.12,
            0,
          )
        }
      }
    }
    commit(pair)
    commit(bed)
    commit(scatter)
  }
}
