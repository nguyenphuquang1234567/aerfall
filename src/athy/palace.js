import * as T from 'three'
import { TAU, rng } from '../mesh'
import { smooth } from '../combat'
import { gate } from './actor'
import { builder, gem, box } from './court'
import { buttress, coverWidth, shadowStart, shadowEnd } from './duel'
import { depthGLSL } from './inlay'
const { sin, cos, PI, min, max, exp, abs } = Math
const bronze = 0xbd833e,
  gilt = 0xffcf84,
  ivory = 0xffe7bd,
  slate = 0x14172f,
  sky = 0x80efff,
  rose = 0xfa174e
const towerProfile = [
  [0, 0],
  [1, 0],
  [1, 0.09],
  [0.94, 0.13],
  [0.94, 0.29],
  [0.85, 0.39],
  [0.85, 1.98],
  [0.92, 2.07],
  [0.94, 2.24],
  [0.86, 2.32],
  [0.86, 3.44],
  [1.04, 3.66],
  [1.06, 3.78],
  [0.96, 3.92],
  [0, 3.92],
]
const crownProfile = [
  [0, 0],
  [1.12, 0],
  [1.12, 0.068],
  [1.01, 0.115],
  [0.76, 0.43],
  [0.53, 0.94],
  [0.36, 1.47],
  [0.11, 2.71],
  [0.04, 3.14],
  [0, 3.21],
]
const lathe = (p, n) =>
  new T.LatheGeometry(
    p.map(([x, y]) => new T.Vector2(x, y)),
    n,
  )
const mould = new T.CylinderGeometry(1, 1, 1, 16)
function cable(points, r, segments) {
  const path = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0)))
  return new T.TubeGeometry(path, segments, r, 5)
}
// A miniature Gothic lancet. The two ogees are real mouldings so that
// the silhouette survives when a spire is seen from behind or in profile.
function lancet() {
  const b = builder(),
    edge = cable(
      [
        [0.22, 0],
        [0.22, 0.82],
        [0.19, 1.03],
        [0.078, 1.19],
        [0, 1.34],
      ],
      0.023,
      10,
    )
  b.add(box, slate, 0, 0.5, 0, 0.5, 1, 0.129)
  b.add(box, 0xffda7d, 0, 0.48, 0.072, 0.346, 0.85, 0.09)
  b.add(gem, 0xff882c, 0, 0.96, 0.064, 0.203, 0.352, 0.078)
  for (const side of [-1, 1]) {
    b.add(box, slate, 0, 0.46, 0.128, 0.02, 0.87, 0.014, side * 0.34)
    b.add(gem, ivory, side * 0.103, 0.89, 0.135, 0.028, 0.12, 0.031)
  }
  b.add(box, gilt, 0, 0.52, 0.128, 0.023, 0.98, 0.04)
  for (const side of [-1, 1]) b.add(edge, gilt, 0, 0, 0.128, side, 1, 1)
  b.add(box, bronze, 0, 0.05, 0.12, 0.51, 0.064, 0.092)
  return b.finish()
}
function pinnacle() {
  const b = builder(),
    window = lancet()
  b.add(lathe(towerProfile, 16), 0x56406e, 0, 0, 0)
  b.add(lathe(crownProfile, 16), slate, 0, 3.929, 0)
  for (const y of [0.095, 0.282, 2.14, 2.28, 3.56, 3.83, 3.97, 4.23, 4.67, 5.38, 6.59]) {
    const r = y < 2.35 ? 0.947 : y < 4 ? 1.098 : y < 4.5 ? 0.924 : y < 5 ? 0.663 : y < 6 ? 0.395 : 0.138
    b.add(mould, y === 3.83 ? ivory : bronze, 0, y, 0, r, 0.057, r)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8,
      s = sin(a),
      c = cos(a)
    b.add(window, 0xffffff, s * 0.841, 2.27, c * 0.841, 1, 1, 1, 0, a)
    b.add(box, bronze, 0.866 * s, 0.994, 0.866 * c, 0.081, 1.94, 0.121, 0, a)
    b.add(gem, 0xeec7a6, 0.89 * s, 1.83, 0.89 * c, 0.045, 0.22, 0.032, 0, a)
    b.add(
      window,
      0xd6babb,
      0.829 * sin(a + PI / 8),
      0.55,
      0.829 * cos(a + PI / 8),
      0.62,
      0.94,
      0.49,
      0,
      a + PI / 8,
    )
    b.add(gem, 0xffc38a, 0.89 * s, 1.2, 0.89 * c, 0.175, 0.78, 0.091, 0, a)
    b.add(gem, ivory, s * 1.03, 3.98, c * 1.03, 0.094, 0.47, 0.094, 0, a)
    const r = a + PI / 8
    b.add(box, bronze, 0.435 * sin(r), 2.014, 0.435 * cos(r), 0.056, 3.3, 0.081, 0, r)
    b.add(gem, gilt, 0.53 * s, 4.99, 0.53 * c, 0.062, 0.94, 0.081, 0, a, -0.4)
  }
  for (let j = 0; j < 4; j++) {
    const a = (TAU * j) / 4 + PI / 8,
      x = sin(a),
      z = cos(a)
    b.add(mould, slate, x, 3.54, z, 0.169, 1.89, 0.169)
    b.add(mould, gilt, x, 4.46, z, 0.208, 0.093, 0.208)
    b.add(gem, bronze, x, 4.66, z, 0.17, 0.56, 0.17)
    b.add(gem, ivory, x, 5.16, z, 0.035, 0.32, 0.035)
  }
  b.add(gem, gilt, 0, 7.22, 0, 0.094, 0.82, 0.094)
  b.add(gem, sky, 0, 6.89, 0, 0.185, 0.28, 0.185)
  return b.finish()
}

function windowRose() {
  const b = builder()
  const glass = new T.CylinderGeometry(1, 1, 0.07, 96).rotateX(PI / 2)
  b.add(glass, slate, 0, 0, 0, 4.5, 4.5, 1)
  for (const r of [1.24, 2.83, 3.91, 4.16, 4.32, 4.57]) {
    b.add(
      new T.TorusGeometry(r, r === 4.32 ? 0.172 : 0.061, 7, 88),
      r === 4.32 ? bronze : gilt,
      0,
      0,
      0.14,
    )
  }
  const rib = cable(
    [
      [0, 0.47],
      [0.37, 1.14],
      [0.59, 2.16],
      [0.41, 2.95],
      [0, 3.95],
    ],
    0.048,
    19,
  )
  const petal = new T.Shape()
  petal.moveTo(0, 0.51)
  petal.bezierCurveTo(0.61, 1.46, 0.84, 2.34, 0, 3.91)
  petal.bezierCurveTo(-0.84, 2.34, -0.61, 1.46, 0, 0.51)
  const pane = new T.ShapeGeometry(petal, 16)
  const rim = new T.TorusGeometry(0.47, 0.034, 5, 30)
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12,
      s = -sin(a),
      c = cos(a)
    b.add(pane, i % 2 ? sky : 0xb790ff, 0, 0, 0.064, 1, 1, 1, a)
    for (const side of [-1, 1]) b.add(rib, gilt, 0, 0, 0.16, side, 1, 1, a)
    b.add(gem, i % 2 ? 0xff5e94 : 0xffad6a, s * 2.03, c * 2.03, 0.22, 0.295, 0.89, 0.083, a)
    b.add(gem, ivory, s * 1.93, c * 1.93, 0.304, 0.092, 0.539, 0.063, a)
    b.add(rim, gilt, s * 2.02, c * 2.02, 0.187, 1, 1.87, 1, a)
    const k = a + PI / 12,
      x = -sin(k),
      y = cos(k)
    b.add(rim, bronze, x * 3.42, y * 3.42, 0.16, 1, 1, 1, k)
    b.add(gem, rose, x * 3.42, y * 3.42, 0.16, 0.41, 0.4, 0.16, k)
    b.add(gem, sky, x * 4.25, y * 4.25, 0.3, 0.24, 0.44, 0.28, k)
    b.add(gem, ivory, x * 4.67, y * 4.67, 0.04, 0.194, 0.59, 0.19, k)
  }
  b.add(gem, ivory, 0, 0, 0.29, 0.81, 1.16, 0.26)
  b.add(gem, rose, 0, 0, 0.42, 0.56, 0.89, 0.31)
  return b.finish()
}
// Inverted nave and paired flying buttresses. Local Y points down in the
// shot. The towers at the sides stand free of the central rose window.
function nave() {
  const b = builder(),
    window = lancet()
  const arch = cable(
    [
      [5.22, 0],
      [5.2, 7.1],
      [4.75, 9.6],
      [2.36, 12.21],
      [0, 14.57],
    ],
    0.219,
    27,
  )
  b.add(box, slate, 0, 3, -2, 11.3, 6, 4)
  // The palace carries its own broken foundation above the nave. Faceted
  // outcrops and displaced side aisles interrupt the flat roof line.
  const random = rng(11126)
  const rock = new T.IcosahedronGeometry(1, 0)
  for (let j = 0; j < 116; j++) {
    const x = (random() - 0.5) * 31
    const h = 1.43 + 5.24 * random() * (1 - abs(x) * 0.044)
    b.add(
      rock,
      j % 3 ? 0x312249 : 0x55406c,
      x,
      -0.27 * h,
      -1.9 - random() * 3.4,
      1.34 + random() * 1.53,
      h,
      2.19,
      0.22 * sin(j * 3.44),
      j,
    )
    if (j % 4 === 0)
      b.add(gem, 0xffb278, x, -0.7 * h, -1.36, 0.058, 0.49 + random() * 1.72, 0.117, 0.26 * cos(j * 3.44))
  }
  for (const side of [-1, 1]) {
    b.add(box, slate, side * 8.38, 1.89, -2, 5.94, 5.4, 3)
    for (let i = 0; i < 3; i++) {
      b.add(arch, i === 1 ? 0x846585 : gilt, 0, 0, 0.11, side * (1 + i * 0.062), 1 + i * 0.03, 1)
      const g = cable(
        [
          [0, 0],
          [0.16, 1.58],
          [1.22, 3.36],
          [3.12, 4.08],
          [3.38, 5.33],
        ],
        0.139,
        17,
      )
      b.add(g, bronze, side * (6.32 + i * 0.31), 4.16, 0.31, side, 1.2, 1)
    }
    for (let i = 0; i < 10; i++) {
      const x = side * (0.34 + 0.688 * i)
      b.add(window, i % 2 ? 0xe7caff : 0xffe1b2, x, 1.59, 0.39, 1.18, 1.58, 1.16)
      b.add(gem, bronze, x, 4.03, 0.27, 0.28, 0.77, 0.22)
    }
    for (let i = 0; i < 6; i++) {
      const x = side * (7.65 + i * 0.86)
      b.add(window, 0xffffff, x, 2.01, -0.32, 1.26, 2, 1)
      b.add(box, bronze, x, 4.92, -0.49, 0.74, 0.21, 0.72)
    }
    for (let i = 0; i < 5; i++)
      b.add(gem, ivory, side * (0.72 + i * 0.84), 14.48 - i * 0.95, 0.34, 0.16, 0.72, 0.16)
  }
  for (const y of [1.29, 1.48, 3.83]) b.add(box, gilt, 0, y, 0.27, 14.1, 0.097, 0.59)
  b.add(gem, sky, 0, 14.72, 0.31, 0.42, 1.31, 0.39)
  b.add(gem, gilt, 0, 15.89, 0.31, 0.112, 1.34, 0.112)
  return b.finish()
}

function masonry(ink) {
  return new T.ShaderMaterial({
    uniforms: {
      ink: { value: ink },
      hour: { value: 0 },
      glow: { value: 0 },
      beacon: { value: new T.Vector2() },
      player: { value: new T.Vector3() },
    },
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: `
    varying vec3 tint,wp,n,locus;uniform float hour;
    void main(){
      vec4 p=vec4(position,1.);
      vec3 N=normal;
      tint=color;locus=position;
      #ifdef USE_INSTANCING_COLOR
      tint*=instanceColor;
      #endif
      #ifdef USE_INSTANCING
      p=instanceMatrix*p;N=mat3(instanceMatrix)*N;
      #endif
      n=mat3(modelMatrix)*N;
      wp=(modelMatrix*p).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
    fragmentShader: `
    varying vec3 tint,wp,n,locus;uniform float hour,glow;uniform vec2 beacon;uniform vec3 player;uniform sampler2D ink;
    void main(){
      vec3 N=normalize(n+vec3(.00001)),V=normalize(cameraPosition-wp+vec3(.0001));
      if(dot(N,V)<0.)N=-N;
      vec3 ray=player-wp;float behind=dot(-V,ray);
      if(behind>-.21&&length(ray+V*behind)<.82)discard;
      float mid=1.-abs(dot(N,V));
      float light=dot(N,vec3(-.64,-.71,.23));
      float grain=texture2D(ink,locus.xy*.39+locus.z*.182).r;
      vec2 stoneUV=vec2(locus.x+.46*locus.z,locus.y)*vec2(3.21,7.1);
      stoneUV.x+=.5*mod(floor(stoneUV.y),2.);
      float line=1.-smoothstep(.04,.091,min(fract(stoneUV.y),fract(stoneUV.x)));
      float stone=sin(locus.y*32.+grain*.39);
      float brass=smoothstep(.22,.64,tint.r-.78*tint.b);
      float stained=max(smoothstep(.64,.89,tint.b),smoothstep(.69,.96,tint.r)*(1.-smoothstep(.21,.43,tint.g)));
      float windowLight=smoothstep(.91,1.,tint.r)*smoothstep(.62,.693,tint.g)*(1.-smoothstep(.224,.35,tint.b));
      vec3 base=tint*mix(vec3(.077,.048,.18),vec3(.77,.52,.65),smoothstep(-.61,.82,light));
      base*=.6+.51*grain+.051*stone-.28*line;
      base+=vec3(.46,.23,.083)*brass*max(0.,light)*.72;
      float gild=pow(max(.0001,abs(dot(N,normalize(vec3(.52,.32,-.7)+V+vec3(.0001))))),22.);
      base+=vec3(1.44,.77,.23)*brass*(gild+.64*mid*mid+.085);
      base+=vec3(.12,.18,.42)*mid*mid;
      float phase=sin(locus.x*1.26+locus.y*1.83-hour*3.7)*.26;
      float leaded=texture2D(ink,locus.xy*.58+locus.z*.16).r;
      vec3 gem=tint*(.76+phase+leaded*leaded+1.83*glow)+vec3(.55,.68,.39)*gild;
      float lead=exp(-abs(leaded-.44)*87.);
      gem*=1.-lead*.83;
      gem+=tint*grain*grain*5.81*glow;
      base+=vec3(1.36,.49,.074)*windowLight*(.73+.56*glow+grain*1.42);
      base=mix(base,gem,stained);
      base+=vec3(.73,.24,.26)*pow(max(.0001,mid),4.)*glow;
      float lit=1.-smoothstep(.97,1.33,length(wp.xz-beacon));
      base=mix(base,(base.bgr*vec3(.22,1.29,1.23)+vec3(.004,.083,.19))*(.74+mid)+vec3(.05,1.51,1.83)*mid*mid,lit);
      base=mix(base,vec3(.087,.041,.186),smoothstep(23.,59.,length(wp-cameraPosition))*.77);
      base+=vec3(.044,.064,.19)*smoothstep(16.,28.,wp.y);
      gl_FragColor=vec4(base,1.);
    }`,
  })
}

export function palace(solid, mist, pipe, ink) {
  const architecture = masonry(ink),
    geo = pinnacle()
  const body = new T.Group(),
    n = new T.Mesh(nave(), architecture),
    rose = new T.Mesh(windowRose(), architecture)
  solid.add(body)
  body.add(n, rose)
  const count = pipe.touch ? 20 : 34
  const spires = new T.InstancedMesh(geo, architecture, count)
  spires.frustumCulled = false
  body.add(spires)
  const silhouette = new T.Object3D(),
    rand = rng(6213)
  const rows = Array.from({ length: count }, (_, i) => {
    const j = i >> 1,
      s = i % 2 ? 1 : -1
    if (j < 4)
      return {
        x: s * [6.51, 10.87, 4.68, 14.12][j],
        z: [0, -1, -4, -3][j],
        y: [0.48, 0.29, 0, 0][j],
        w: [1.51, 1.84, 0.85, 1.08][j],
        h: [2.23, 2.67, 1.71, 1.89][j],
      }
    return {
      x: s * (7.2 + rand() * 22),
      y: -rand() * 1.14,
      z: -5 - rand() * 11,
      w: 0.86 + rand() * 1.63,
      h: 1.38 + rand() * 2.52,
    }
  })
  const columns = Array.from({ length: 3 }, () => {
    const obj = new T.Mesh(geo, architecture)
    solid.add(obj)
    return obj
  })
  const preview = {}
  const cathedralLight = sunbeams(mist, pipe, ink)
  const curtain = shafts(mist, pipe, ink)
  const glass = shards(solid, architecture, pipe)
  return function show(a, f, c, reduced) {
    cathedralLight.visible = curtain.visible = false
    if (a?.id !== 'palace') return
    const t = a.t,
      hit = t - a.beats[5]
    const release = smooth(0, 1.94, hit),
      drop = smooth(-1.84, -0.091, hit)
    const approach = smooth(0.79, 2.87, t)
    const power = gate(hit, -1.84, -0.41, -0.08, 0.042) + gate(hit, 0, 0.19, 0.46, 1.46)
    const lift = gate(t, 0.72, 2.21, 16.84, 17.96)
    const end = hit > -0.1
    const u = architecture.uniforms
    u.player.value.set(f.x - f.ox, f.cueing ? -80 : 1, f.z - f.oz)
    u.hour.value = t
    u.glow.value = 0.41 * lift + power
    body.visible = lift > 0.0001
    const height = 24.1 + (1 - approach) * 24 - drop * 5.79 + release * 23
    const depth = -16.27 + drop * 7.04 - release * 5.63
    body.position.set(a.s * depth, height, a.c * depth)
    body.rotation.set(0, a.yaw, PI + (reduced ? 0 : 0.044 * sin(t * 1.51)), 'YXZ')
    const k = 1 - smooth(0.93, 1.99, hit)
    n.scale.setScalar(k)
    n.position.y = -release * 4
    rose.position.set(0, 8.98 + drop * 0.93, 1.53 + drop * 3.7)
    rose.rotation.z = -0.17 + 0.17 * smooth(1.36, 3.12, t) + 0.26 * drop
    rose.scale.setScalar((1 + drop * 0.39) * (1 - smooth(0.02, 0.21, hit)))
    for (let i = 0; i < count; i++) {
      const p = rows[i],
        side = p.x > 0 ? 1 : -1
      const sep = release * ((i % 6) + 2)
      const fall = drop * (0.26 + 0.25 * cos(i * 2.57)) + 0.17 * sin(t * 0.93 + i * 4.11)
      silhouette.position.set(
        p.x + side * (sep * 2.3 + (1 - approach) * 4.2),
        p.y + fall - sep,
        p.z + sep * 1.46,
      )
      silhouette.rotation.set(
        0.02 * sin(i) + 0.13 * sep,
        (i * PI) / 8,
        -side * (0.041 + 0.036 * cos(t + i) + 0.16 * sep),
      )
      silhouette.scale.set(p.w * k, p.h * k, p.w * k)
      silhouette.updateMatrix()
      spires.setMatrixAt(i, silhouette.matrix)
    }
    spires.instanceMatrix.needsUpdate = true
    cathedralLight.visible = body.visible && (t < 3.89 || t > 14.41) && !reduced
    if (cathedralLight.visible) {
      cathedralLight.position.copy(body.position)
      cathedralLight.rotation.copy(body.rotation)
      const beam = cathedralLight.material.uniforms
      beam.time.value = t
      beam.target.value.copy(rose.position)
      beam.level.value = lift * (gate(t, 1.42, 2.38, 3.03, 3.89) + gate(hit, -0.87, -0.12, 0.32, 1.58))
    }
    const active = min(2, max(0, a.fired - 3))
    for (let j = 0; j < 3; j++) {
      const b = columns[j],
        d = t - a.beats[j],
        gone = t - a.beats[j + 3]
      if (d < -0.85 || gone > 0.58) continue
      const p = a.spots[j] ?? buttress(a, j, f.x, f.z, preview)
      const rise = smooth(-0.83, -0.54, d),
        sink = smooth(0.034, 0.58, gone)
      const slam = smooth(-0.411, -0.013, d)
      const r = 0.91 * rise
      b.visible = true
      b.scale.set(r, 0.75 * rise, r)
      b.rotation.set(0, a.yaw + j * 0.81 + (1 - slam) * 0.72, -0.14 * (1 - slam) + sink * 0.72, 'YXZ')
      b.position.set(
        p.x,
        10.6 * (1 - slam) - 0.22 - 6.81 * sink + 0.23 * exp(-max(0, d) * 11) * sin(26 * max(d, 0)),
        p.z,
      )
    }
    // Illuminate only the column currently casting the protective shadow.
    u.beacon.value.set(-93, -93)
    if (a.fired >= 3 && !end) {
      const p = a.spots[active]
      u.beacon.value.set(p.x, p.z)
      const light = columns[active]
      light.rotation.y +=
        0.12 *
        gate(
          t,
          a.beats[active + 2],
          a.beats[active + 2] + 0.31,
          a.beats[active + 3] - 0.15,
          a.beats[active + 3],
        )
      u.glow.value +=
        0.62 *
        gate(
          t,
          a.beats[active + 3] - 0.53,
          a.beats[active + 3] - 0.11,
          a.beats[active + 3],
          a.beats[active + 3] + 0.28,
        )
    }
    const prior = a.fired - 1
    const j = prior >= 3 && t < a.beats[prior] + 0.41 ? prior : a.fired
    if (j >= 3 && j <= 5) {
      const p = a.spots[j - 3],
        d = t - a.beats[j],
        h = gate(d, -1.34, -0.27, 0.04, 0.408)
      curtain.visible = h > 0.001
      curtain.position.set(p.x, 0.02, p.z)
      curtain.rotation.y = Math.atan2(p.s, p.c)
      curtain.material.uniforms.time.value = d
      curtain.material.uniforms.span.value = coverWidth(j)
      curtain.material.uniforms.power.value = h
    }
    glass(a, t, hit, reduced)
  }
}

// A plane of light shears into individual slats. Each slat runs from the
// incoming side of the buttress and terminates at its shadow boundary.
function shafts(mist, pipe, ink) {
  const count = pipe.touch ? 54 : 90
  const obj = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 2, 22),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      depthWrite: false,
      depthTest: false,
      transparent: true,
      uniforms: {
        time: { value: 0 },
        power: { value: 0 },
        span: { value: 0 },
        ink: { value: ink },
        zBuffer: pipe.depth,
        pixels: pipe.size,
        limits: { value: new T.Vector2(shadowStart, shadowEnd) },
      },
      vertexShader: `
     uniform float time,span;uniform vec2 limits;
     varying vec2 st;varying float seed;varying vec2 ray;
     void main(){
       float i=float(gl_InstanceID), x=uv.x*2.-1.;
       seed=fract(i*.754878);
       float side=mod(i,2.)*2.-1.;
       float off=floor(i*.5)/${(count / 2).toFixed(1)};
       float b=side*(.19+off*16.+.78*(seed-.51));
       float sweep=sin(uv.y*4.+seed*35.+time*3.)*(.07+.34*seed);
       b+=sweep;
       float cut=smoothstep(-.24,-.025,time);
       float tip=mix(-4.1+4.2*seed,16.+seed*6.,cut);
       if(off<.07)tip=min(tip,limits.x-.21);
       float z=mix(-20.,tip,uv.y);
       float h=(1.14+seed*8.9)*(1.-smoothstep(-20.,4.,z))+.074*sin(z*1.61+time*23.);
       float r=b+x*(.062+seed*.42+cut*.092);
       st=vec2(x,uv.y);
       vec3 p=vec3(r,h+.094+seed*.24+x*(.16+.21*cut),z);
       ray=p.xz;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
      fragmentShader: `${depthGLSL}
     uniform float time,power,span;uniform sampler2D ink;uniform vec2 limits;
     varying vec2 st;varying float seed;varying vec2 ray;
     void main(){
       float d=clearance();if(d<.001)discard;
       if(ray.y>limits.x&&ray.y<limits.y&&abs(ray.x)<span)discard;
       float n=texture2D(ink,vec2(seed+.12*st.x,.71*st.y-.84*time)).r;
       float edge=abs(st.x+.72*(n-.48)),core=exp(-edge*26.);
       float streak=smoothstep(.11,.85,n+.26*sin(st.y*18.+seed*18.-time*28.));
       float front=exp(-abs(st.y-.967)*44.);
       vec3 color=mix(vec3(.16,.037,.49),vec3(.83,.068,.161),seed);
       color=mix(color,vec3(.41,.92,2.02),smoothstep(.62,.93,seed));
       color+=vec3(.9,.62,.29)*(2.1*core*streak+1.34*front+1.-smoothstep(0.,.24,d));
       float wave=smoothstep(-.285,-.048,time);
       float density=power*(.29+.54*wave)*(.22+.81*streak)*smoothstep(.0,.28,st.y);
       density*=1.-smoothstep(.88,1.,st.y);
       gl_FragColor=vec4(color,density*(1.-smoothstep(.13,1.,edge))*smoothstep(0.,.077,d));
     }`,
    }),
    count,
  )
  obj.material.forceSinglePass = true
  obj.frustumCulled = false
  obj.renderOrder = 3
  mist.add(obj)
  return obj
}

// A pane breaks along leaded seams. Give the glass actual thickness, a
// polished face and a dark rear edge that flashes as each piece tumbles.
function shards(solid, mat, pipe) {
  const b = builder()
  const shape = new T.Shape()
  shape.moveTo(-0.32, 0.09)
  shape.lineTo(0.17, 1.13)
  shape.lineTo(0.36, -0.41)
  shape.lineTo(-0.14, -0.81)
  shape.closePath()
  const pane = new T.ExtrudeGeometry(shape, {
    depth: 0.062,
    bevelSegments: 1,
    bevelThickness: 0.02,
    bevelSize: 0.028,
  })
  b.add(pane, 0xe5eeff, 0, 0, 0)
  b.add(box, 0xf7b56e, 0.264, 0.36, 0.02, 0.044, 1.57, 0.113, 0.123)
  const count = pipe.touch ? 112 : 264
  const obj = new T.InstancedMesh(b.finish(), mat, count)
  solid.add(obj)
  const v = new T.Object3D(),
    rand = rng(8462286)
  const draws = Float32Array.from({ length: count * 5 }, rand)
  const colors = [0x65d6ff, 0xffbf6a, 0xf64d92, 0xa094ff, 0xffdfad]
  const color = new T.Color()
  for (let j = 0; j < count; j++) obj.setColorAt(j, color.set(colors[j % 5]))
  obj.frustumCulled = false
  return function glass(a, t, hit, reduced) {
    const intro = gate(t, 0.33, 1.73, 3.24, 4.85)
    const end = hit > -0.03
    const age = max(0, hit) * (reduced ? 0.73 : 1)
    const life = gate(t, 0.41, 1.79, 16.78, 17.91)
    if (life < 0.001) return
    obj.visible = true
    obj.count = end ? count : count >> 1
    for (let i = 0; i < obj.count; i++) {
      const j = i * 5,
        k = draws[j],
        l = draws[j + 1],
        m = draws[j + 2],
        w = draws[j + 3],
        ang = k * TAU
      let x, y, z, scale
      if (end) {
        const flight = max(0, age - l * 0.094)
        const r = 0.57 + l * 5.21 + flight * (1.6 + 7.6 * m)
        x = sin(ang) * r
        y = 8.62 + cos(ang) * r + flight * (5.65 + w * 6 - flight * 9.41)
        z = -4 + flight * (4.6 + 9.33 * draws[j + 4])
        scale = (0.084 + 1.11 * m * l) * life * smooth(0, 0.073, age)
      } else {
        const radius = 5.21 + k * 12.2
        x = sin(ang + 0.12 * t) * radius
        z = cos(ang + 0.12 * t) * radius
        const h = (w + t * (0.057 + 0.21 * m)) % 1
        y = h * 16
        scale = (0.051 + 0.26 * l) * life * sin(h * PI) * (0.61 + 0.8 * intro)
      }
      v.position.set(x * a.c + z * a.s, y, z * a.c - x * a.s)
      v.rotation.set(ang + t * 0.75 + age * 3.1, m * 9 + t * 0.87 + age * 5.1, w * 7 + age * 6)
      v.scale.setScalar(scale)
      v.updateMatrix()
      obj.setMatrixAt(i, v.matrix)
    }
    obj.instanceMatrix.needsUpdate = true
  }
}

// Project a fan of light from the coloured glass. Both the window and
// the scattering cones travel in the same local frame as the sinking nave.
function sunbeams(parent, pipe, ink) {
  const u = {
    time: { value: 0 },
    target: { value: new T.Vector3() },
    level: { value: 0 },
    ink: { value: ink },
    zBuffer: pipe.depth,
    pixels: pipe.size,
  }
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 2, 16),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 st;varying float seed;
    uniform float time;uniform vec3 target;
    void main(){
     float i=float(gl_InstanceID);seed=fract(.618033*i);
     float t=uv.y,x=uv.x*2.-1.;
     float theta=i*2.39996+.026*sin(time*1.27+seed*24.);
     vec2 dir=vec2(cos(theta),sin(theta));
     float r=(.6+seed*3.5)*(1.+2.17*t);
     vec3 p=target+vec3(dir*r+vec2(-dir.y,dir.x)*x*(.16+.31*seed+.82*t),.18+t*(6.+6.*seed));
     st=vec2(x,t);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `${depthGLSL}
    varying vec2 st;varying float seed;uniform sampler2D ink;uniform float level,time;
    void main(){
     float d=clearance();if(d<.001)discard;
     float mist=texture2D(ink,vec2(seed*8.+st.x*.17,st.y*.21-time*.037)).r;
     vec3 c=mix(vec3(.15,.47,1.),vec3(1.,.26,.14),seed);
     float density=level*(1.-st.y)*(1.-st.y)*(.23+.25*mist);
     float hot=exp(-abs(st.x)*46.);
     gl_FragColor=vec4(c*(.51+hot),density*(1.-smoothstep(.0,.95,abs(st.x)))*smoothstep(.0,.64,d));
    }`,
    }),
    pipe.touch ? 28 : 56,
  )
  mesh.frustumCulled = false
  mesh.material.forceSinglePass = true
  parent.add(mesh)
  return mesh
}
