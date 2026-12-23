// Miniature and full-scale swan use the same enamel body. Separate vanes let
// the primaries lag behind the shoulder and leave the wing on the last stroke.
import * as T from 'three'
import { builder, gem, box, reed } from './court'
import { grid, tapered } from './regalia'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { lastNote, rewindAt } from './keepsake'
const { sin, cos, abs, max, exp, PI, hypot, atan2 } = Math
const porcelain = 0xf4f4ff,
  ice = 0xa5cdfa,
  ink = 0x140d29,
  brass = 0xffbf5e,
  light = 0xffedb7
const sapphire = 0x12cafa,
  ruby = 0xb31047
const egg = new T.SphereGeometry(1, 24, 16),
  bead = new T.SphereGeometry(1, 10, 8)
const braid = new T.TorusGeometry(1, 0.065, 6, 40)
export function windingKey() {
  const b = builder()
  for (const h of [-1, 1]) {
    b.add(braid, brass, h * 0.44, 1.33, 0, 0.55, 0.64, 1.44, h * 0.48)
    b.add(braid, light, h * 0.44, 1.33, 0.05, 0.437, 0.52, 0.8, h * 0.48)
    b.add(gem, brass, h * 0.89, 1.7, 0, 0.12, 0.3, 0.12, -h * 0.68)
    b.add(egg, ruby, h * 0.87, 1.66, 0.07, 0.057, 0.088, 0.07)
  }
  b.add(reed, brass, 0, 0.02, 0, 0.12, 2.44, 0.12)
  b.add(reed, ink, 0, -0.1, 0, 0.126, 0.36, 0.126)
  for (const y of [-1.2, -0.36, 0.12, 0.54, 0.68]) b.add(reed, light, 0, y, 0, 0.176, 0.092, 0.176)
  b.add(box, brass, 0.19, -1.06, 0, 0.31, 0.3, 0.14)
  b.add(box, brass, 0.25, -0.81, 0, 0.19, 0.11, 0.14)
  b.add(gem, brass, 0, 1.18, 0, 0.36, 0.54, 0.26)
  b.add(gem, ruby, 0, 1.18, 0.12, 0.26, 0.37, 0.21)
  b.add(gem, light, 0, 1.93, 0, 0.144, 0.45, 0.11)
  return b.finish()
}
export function quill(detail) {
  // Cupped vane with staggered nicks, an enamel eye and a gold central rib.
  const base = new T.Color(0x4654a4),
    mid = new T.Color(0x87c8ee),
    tip = new T.Color(0xfff9ef)
  return grid(detail ? 14 : 8, detail ? 36 : 20, (x, t, c) => {
    const u = x * 2 - 1,
      edge = abs(u)
    const scallop = sin(41 * t + u * 1.7)
    const split = max(0, scallop) ** 14 * edge ** 5
    const width = max(0.001, sin(PI * t)) ** 0.57 * (1.28 - 0.49 * t) * (1 - 0.2 * split)
    const eye = abs(t - 0.71) * 9 + edge * 1.6
    c.copy(base)
      .lerp(mid, s(0.03, 0.6, t))
      .lerp(tip, s(0.22, 0.94, t))
    c.multiplyScalar((1 - 0.36 * edge + 0.09 * sin(t * 97 - 8 * edge)) * (0.89 + 0.15 * u))
    if (eye < 0.39) c.set(sapphire)
    if ((eye < 0.74 && eye > 0.47) || (edge > 0.97 && t > 0.35)) c.set(brass)
    if (abs(u) < 0.04 || (edge > 0.97 && t > 0.81)) c.set(light)
    return [
      u * width + 0.17 * sin(t * PI),
      t,
      (0.18 - 0.25 * edge) * width + 0.74 * t * t + 0.07 * (1 - edge) ** 16,
    ]
  })
}
function body() {
  const b = builder()
  b.add(egg, porcelain, 0, 0, 0, 1.89, 1.58, 3.09, 0, 0, -0.09)
  b.add(egg, ice, 0, -0.46, -1.73, 1.38, 0.92, 2.92, 0, 0, 0.14)
  const path = [
    [0, -0.12, 1.33],
    [-0.51, 0.59, 2.3],
    [-0.49, 1.72, 2.51],
    [0.52, 3.02, 2.37],
    [0.68, 4.21, 2.18],
    [-0.12, 4.93, 2.32],
    [-1.33, 4.81, 2.71],
  ]
  b.add(tapered(path, [1.19, 0.93, 0.6, 0.46, 0.43, 0.476, 0.58], 22, 56), porcelain, 0, 0, 0)
  // Black facial blaze, bright iris, red enamel bill with an ebony tip.
  b.add(egg, porcelain, -1.36, 4.76, 2.73, 0.96, 0.68, 0.64, 0.27, -0.14)
  b.add(egg, ink, -1.97, 4.52, 2.86, 0.43, 0.44, 0.572, 0.48)
  const bill = [
    [-2.01, 4.44, 2.85],
    [-2.43, 4.11, 2.94],
    [-2.94, 3.74, 3.09],
    [-3.16, 3.59, 3.16],
  ]
  b.add(tapered(bill, [0.38, 0.29, 0.18, 0.047], 14, 16), 0xff6a34, 0, 0, 0)
  b.add(egg, ink, -3.059, 3.66, 3.13, 0.222, 0.11, 0.16, 0.55)
  for (const h of [-1, 1]) {
    b.add(egg, ink, -1.79, 4.72, 2.78 + h * 0.545, 0.352, 0.178, 0.111, 0.39)
    b.add(egg, brass, -1.71, 4.76, 2.78 + h * 0.636, 0.133, 0.119, 0.044)
    b.add(bead, ink, -1.71, 4.77, 2.78 + h * 0.67, 0.092, 0.096, 0.044)
    b.add(bead, 0xffffff, -1.738, 4.818, 2.78 + h * 0.704, 0.039, 0.039, 0.039)
    for (let j = 0; j < 3; j++) {
      const edge = [
        [-1.8, 4.88, 2.8 + h * 0.576],
        [-1.37, 5.01 + j * 0.07, 2.67 + h * 0.62],
        [-0.92, 4.98 + j * 0.171, 2.57 + h * 0.54],
        [-0.27 + j * 0.22, 5.38 + j * 0.127, 2.38 + h * 0.54],
      ]
      b.add(tapered(edge, [0.018, 0.08, 0.065, 0.001], 6, 13), j === 1 ? ice : brass, 0, 0, 0)
    }
  }
  // A coronet whose centre stone repeats the brooch at her collar.
  b.add(reed, brass, -1.31, 5.39, 2.72, 0.61, 0.17, 0.61)
  b.add(reed, ink, -1.31, 5.42, 2.72, 0.623, 0.062, 0.623)
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * PI) / 9,
      x = -1.31 + 0.61 * sin(a),
      z = 2.72 + 0.61 * cos(a),
      h = i % 3 ? 0.37 : 0.61
    b.add(gem, brass, x, 5.52 + h * 0.34, z, 0.226, h, 0.12, 0, a, 0.23)
    b.add(
      gem,
      i % 3 ? sapphire : ruby,
      x + 0.079 * sin(a),
      5.54 + h * 0.34,
      z + 0.079 * cos(a),
      0.121,
      h * 0.59,
      0.073,
      0,
      a,
      0.24,
    )
    b.add(bead, light, x + 0.15 * sin(a), 5.52 + h * 1.28, z + 0.15 * cos(a), 0.095, 0.095, 0.095)
  }
  // Breastplate, trailing chain and pendant, individually set pearls.
  for (const h of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const band = [
        [0, -0.44 + i * 0.16, 3.16],
        [1.13 * h, -0.08 + i * 0.18, 2.53],
        [1.76 * h, 0.49 + i * 0.15, 1.28],
        [1.48 * h, 1.17, 0],
      ]
      b.add(tapered(band, [0.077, 0.083, 0.05, 0.014], 7, 18), i === 1 ? ink : brass, 0, 0, 0)
    }
    for (let j = 0; j < 13; j++) {
      const u = j / 13
      b.add(bead, light, 1.32 * h * u, -0.63 + 0.43 * u * u, 3.08 - 0.891 * u * u, 0.075, 0.075, 0.075)
    }
  }
  for (let j = 0; j < 3; j++)
    b.add(
      gem,
      [brass, ink, sapphire][j],
      0,
      -0.22,
      3.2 + j * 0.128,
      0.57 - 0.12 * j,
      0.92 - 0.17 * j,
      0.34 - 0.055 * j,
    )
  b.add(gem, brass, 0, -1.38, 3.32, 0.17, 0.48, 0.17)
  return b.finish()
}

// The key, feather pins and music box share her gold. Only the ivory feathers
// and enamel turn to lacquer when the song runs backwards.
export function lacquer() {
  const uniforms = {
    hour: { value: 0 },
    eclipse: { value: 0 },
    force: { value: 0 },
    nod: { value: 0 },
    release: { value: 0 },
    player: { value: new T.Vector3() },
  }
  return new T.ShaderMaterial({
    uniforms,
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: `varying vec3 tint,n,wp; varying float phase;
      uniform float nod,hour;
      void main(){
        vec3 p=position, N=normal;
        tint=color;
        #ifdef USE_INSTANCING
          mat3 basis=mat3(instanceMatrix);
          N=basis*(N/max(vec3(dot(basis[0],basis[0]), dot(basis[1],basis[1]),dot(basis[2],basis[2])),vec3(.00001)));
          p=(instanceMatrix*vec4(p,1.)).xyz;
          #ifdef USE_INSTANCING_COLOR
            tint*=instanceColor;
          #endif
        #else
          float bend=smoothstep(1.04,4.49,p.y);
          p+=bend*vec3(.245*sin(hour*2.2)-.49*nod,-.84*nod,.58*nod);
        #endif
        phase=(abs(p.x)*.057+p.y*.035);
        wp=(modelMatrix*vec4(p,1.)).xyz;
        n=mat3(modelMatrix)*N;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader: `varying vec3 tint,n,wp;varying float phase;
      uniform float hour,force,eclipse,release;
      uniform vec3 player;
      void main(){
        vec3 N=normalize(n+vec3(1e-5)), V=normalize(cameraPosition-wp+vec3(1e-5));
        if(dot(N,V)<0.)N=-N;
        vec3 delta=player-wp;
        float back=dot(delta,-V);
        if(back>-.19 && length((delta+V*back)*vec3(1.,.61,1.))<.78)discard;
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        float fade=release*1.58-.29+.12*sin(wp.y*5.+wp.x*3.)+.03*noise;
        if(release>.0 && fade>phase+.21)discard;
        float metal=smoothstep(.12,.4,tint.r-tint.b);
        float blue=smoothstep(.24,.61,tint.b-tint.r);
        float turn=smoothstep(phase-.18,phase+.13,eclipse)*(1.-metal);
        float ink=1.-smoothstep(.01,.1,max(tint.r,tint.b));
        vec3 dark=mix(vec3(.011,.005,.037),vec3(.106,.05,.24),tint.g);
        dark=mix(dark,vec3(.004,.31,.71),blue*.46);
        vec3 c=mix(tint,dark,turn);
        vec3 L=vec3(-.47,.78,.398);
        float fall=dot(N,L);
        float edge=1.-max(0.,dot(N,V));
        float glint=pow(max(.0001,dot(normalize(V+L+vec3(1e-5)),N)),32.);
        float sweep=pow(max(.001,.5+.5*cos(17.*N.y+wp.y*1.49-hour*2.1)),9.);
        vec3 light=mix(vec3(.29,.32,.62),vec3(1.13,1.03,1.04),smoothstep(-.21,.67,fall));
        vec3 gold=vec3(1.86,.98,.31);
        vec3 rim=mix(mix(vec3(.37,.81,1.33),vec3(.95,.26,.69),turn),gold,metal);
        vec3 col=c*(light+.17*force)+(1.-ink)*(
          rim*edge*edge*(.53+.61*force)+gold*metal*sweep*.88+glint*vec3(1.16,1.,.93)*(.45+metal));
        col+=vec3(1.45,.61,.22)*exp(-32.*abs(eclipse-phase));
        if(release>.001)col+=vec3(2.1,1.27,.56)*exp(-9.*abs(fade-phase-.21));
        gl_FragColor=vec4(min(vec3(5.),col),1.);
      }`,
  })
}

export function automaton(parent, pipe, tips) {
  const obj = new T.Group()
  parent.add(obj)
  const mat = lacquer(),
    u = mat.uniforms
  const bust = new T.Mesh(body(), mat)
  bust.name = 'Swan • enamel and crown'
  obj.add(bust)
  const rows = pipe.touch ? [17, 14, 11] : [24, 20, 16, 12]
  const n = rows.reduce((a, b) => a + b) * 2
  const wings = new T.InstancedMesh(quill(!pipe.touch), mat, n)
  wings.name = 'Swan • articulated remiges'
  wings.frustumCulled = false
  wings.instanceMatrix.setUsage(T.DynamicDrawUsage)
  obj.add(wings)
  const temp = new T.Object3D(),
    tint = new T.Color()
  let j = 0
  const lay = []
  for (const sign of [-1, 1])
    for (let layer = 0; layer < rows.length; layer++) {
      const count = rows[layer]
      for (let k = 0; k < count; k++) {
        const p = k / (count - 1),
          row = layer / (rows.length - 1)
        const x = 0.81 + p * (5.56 - row * 1.08)
        const y = 0.1 + p * (2.27 + row * 1.32) + sin(p * PI) * 0.81 + row * 0.32
        // Start each flight feather on the carpal arc. Tips form an upswept,
        // serrated edge instead of a radially repeated fan.
        const dx = (1.04 + 4.93 * p + sin(p * PI) * 1.78) * (1 - 0.71 * row)
        const dy = (-2.12 + 6.34 * p ** 2.36 + sin(k * 7.45) * 0.24) * (1 - 0.62 * row) + row * 0.88
        lay.push({ sign, p, row, x, y, dx, dy, seed: sin((j + 1) * 67.31) })
        wings.setColorAt(
          j++,
          tint.set(layer === 2 && k % 5 === 1 ? 0xffce78 : layer === 1 ? 0xcedcff : 0xffffff),
        )
      }
    }
  return (a, f, boss, reduced) => {
    const t = a.t,
      d = t - lastNote,
      pulse = a.fired ? exp(-6 * (t - a.beats[a.fired - 1])) : 0
    const open = s(1.49, 2.39, t),
      fold = gate(t, 7.81, 8.37, 8.46, 9.34)
    const toss = s(-0.02, 0.84, d),
      memory = s(0.88, 1.66, d)
    const miniature = 1 - open + memory
    const size = 0.02 * s(0.08, 0.57, t) * (1 - s(1.96, 2.88, d))
    const scale =
      size * miniature +
      (1.08 -
        0.09 * fold -
        0.16 * gate(t, 3.12, 3.99, 14.09, 14.61) +
        0.17 * gate(t, 12.47, 14, 14.17, 14.72)) *
        open *
        (1 - s(0.62, 1.07, d))
    obj.visible = scale > 0.0005
    if (!obj.visible) return
    const stretch = 1 - 0.31 * gate(t, 13.61, 14.07, 14.14, 14.35)
    obj.scale.setScalar(scale)
    obj.rotation.set(
      0.056 * sin(t * 2.18) - 0.058 + fold * 0.31,
      a.yaw + 0.19 * sin(t * 0.99) + miniature * -0.74,
      0.043 * cos(t * 2.3) - fold * 0.18,
      'YXZ',
    )
    const fly = s(1.49, 2.09, t) * (1 - memory)
    const z = -6.6 + 1.03 * sin(t * 0.89) + toss * 3.38
    const y =
      3.27 +
      1.47 * gate(t, 1.41, 2.37, 3.06, 3.91) +
      0.44 * sin(t * 2.16) -
      fold * 2.34 +
      0.71 * gate(t, 12.45, 13.7, 14.02, 14.46) -
      toss * 2.62
    obj.position.set(
      boss.left.x * (1 - fly) + a.s * z * fly,
      (boss.left.y + 0.081) * (1 - fly) + y * fly + sin(open * PI) * 1.92,
      boss.left.z * (1 - fly) + a.c * z * fly,
    )
    obj.updateMatrix()
    u.player.value.set(f.x - f.ox, f.cueing ? -100 : 1.06, f.z - f.oz)
    u.hour.value = t
    u.force.value = (reduced ? 0.27 : 0.61) * pulse + 0.51 * miniature
    u.nod.value = 0.093 + 0.15 * sin(t * 2) + 0.63 * fold + 0.38 * pulse + 0.18 * miniature
    u.eclipse.value = -0.54 + 2.09 * s(rewindAt - 0.16, rewindAt + 0.89, t) * (1 - s(0.54, 1.17, d))
    u.release.value = gate(d, 0.016, 0.79, 0.98, 1.34)
    for (let i = 0; i < n; i++) {
      const { sign, p, row, x, y, dx, dy, seed } = lay[i]
      const lag = 0.154 * p + 0.068 * (1 - row)
      const age = t - lag
      let flap = 0
      for (let k = 0; k < 6; k++) {
        const q = age - a.beats[k]
        flap +=
          (k % 2 === 0 ? sign : -sign) * 0.14 * gate(q, -0.66, -0.27, 0.12, 0.59) +
          0.24 * gate(q, -0.69, -0.38, -0.21, 0.03) -
          0.47 * gate(q, -0.26, 0.01, 0.07, 0.61)
      }
      const packed = gate(age, 7.74, 8.31, 8.44, 9.47) + miniature * 0.57
      const reach = s(1.41, 2.49, age) + 0.25 * gate(age, 1.79, 2.51, 2.74, 3.71)
      const rot = 0.096 * sin(2.67 * age) + flap + 0.63 * packed + 0.26 * (reach - 1) + 0.17 * row
      const c = cos(rot),
        v = sin(rot)
      const burst = s(0.01, 0.87, d - lag) * (1 - memory)
      const dist = burst * (2.3 + 4.1 * (1 + seed))
      temp.position.set(
        sign * ((x * c - y * v) * stretch + dist * p),
        x * v + y * c + 0.51 * dist * seed,
        0.18 + 0.5 * row + 0.42 * sin(p * PI) - p * (1.11 + packed * 3.38) + dist * (1 + sin(i * 4)),
      )
      temp.rotation.set(
        0.068 + 0.082 * seed - 0.36 * packed + burst * seed * 4,
        sign * (-0.18 + p * 0.32 + 0.53 * packed + burst * seed * 4.8),
        sign * (rot - atan2(dx, dy) - 0.41 * packed + 0.081 * sin(3.61 * age + row) + burst * seed * 4),
        'YXZ',
      )
      temp.scale.set(((0.68 + 0.11 * p - 0.24 * row) * 24) / rows[0], hypot(dx, dy) * stretch, 0.89)
      temp.updateMatrix()
      wings.setMatrixAt(i, temp.matrix)
      if (i === rows[0] - 2 || i === n / 2 + rows[0] - 2) {
        tips[sign < 0 ? 0 : 1].set(0, 1, 0.74).applyMatrix4(temp.matrix).applyMatrix4(obj.matrix)
      }
    }
    wings.instanceMatrix.needsUpdate = true
  }
}
