import * as T from 'three'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { rim } from '../rift/duel'
import { TAU } from '../mesh'
const { sin, cos, PI, exp } = Math
// Reconstruct every filament from the flight score, including on a seek.
// xyz, half-width and a transported side vector at every sample.
export function iceSilk(ctx) {
  const { pipe, spark, gem, noise } = ctx
  const N = pipe.touch ? 42 : 76,
    limit = pipe.touch ? 62 : 104
  const geom = new T.BufferGeometry()
  const vertices = 2 * (N + 1) * limit
  const position = new T.BufferAttribute(new Float32Array(vertices * 3), 3).setUsage(T.DynamicDrawUsage)
  const uv = new T.BufferAttribute(new Float32Array(vertices * 4), 4).setUsage(T.DynamicDrawUsage)
  const index = []
  for (let i = 0; i < limit; i++)
    for (let j = 0; j < N; j++) {
      const k = 2 * ((N + 1) * i + j)
      index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    }
  geom.setAttribute('position', position)
  geom.setAttribute('silk', uv)
  geom.setIndex(index)
  const mat = new T.ShaderMaterial({
    uniforms: { ...ctx.u, depthMap: pipe.depth, size: pipe.size, face: { value: ctx.boss.face } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      attribute vec4 silk; varying vec4 thread; varying vec3 vertex;
      void main(){
        thread=silk;
        vertex=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(vertex,1.);
      }`,
    fragmentShader: `
    uniform sampler2D depthMap,frost; uniform vec2 size;
    uniform float play; uniform vec3 player,face;
    varying vec4 thread; varying vec3 vertex;
    void main(){
      float z=1./max(.00001,gl_FragCoord.w);
      float depth=10.8/max(.001,180.-texture2D(depthMap,gl_FragCoord.xy/size).r*179.94);
      float gap=depth-z;
      if(gap<-.04||vertex.y<-.025)discard;
      vec2 p=thread.xy; float u=p.x,v=abs(p.y);
      float age=play*.97+thread.w*.32;
      vec2 q=vec2(u*.82+thread.w,p.y*.117+thread.w*.39);
      vec2 flow=texture2D(frost,q*.71+age*.041).gb-.5;
      flow.x-=1.6;
      float phase=fract(age);
      vec4 ink=mix(texture2D(frost,q+flow*.21*phase),texture2D(frost,q+flow*.21*fract(phase+.5)),abs(phase*2.-1.));
      float core=exp(-v*11.);
      float soft=1.-smoothstep(.08,.99,v+.31*(ink.b-.49));
      float lace=exp(-abs(v-.69-.14*ink.g)*47.);
      float split=pow(max(.0001,1.-ink.r),5.);
      float fleck=smoothstep(.52,.97,ink.b+.17*ink.g);
      float line=exp(-abs(sin(37.*v+3.*ink.g+4.6*u))*7.);
      vec3 c=mix(vec3(.018,.085,.39),vec3(.17,.81,1.5),.45*soft+.3*ink.b+.25*split);
      c+=vec3(.58,1.19,1.64)*(core*.93+.16*line+.44*lace+.21*fleck+.29*split);
      float alpha=(soft*(.5+.31*ink.g+.14*line)+.42*lace+.21*split)*thread.z;
      if(thread.w>=60.){
        float periphery=exp(-abs(v-.46-.12*flow.y)*18.);
        float stream=texture2D(frost,vec2(p.y*.86+thread.w*.08,u*.19-play*.98)).g;
        float shaft=exp(-v*v*7.1);
        c=vec3(.034,.39,.92)+vec3(.26,.71,1.92)*(.33+soft*stream+periphery);
        c+=vec3(2.75,3.26,4.13)*shaft*(.69+.51*stream);
        alpha=(.53+shaft+.31*stream)*soft*thread.z;
      }else if(thread.w>=40.){
        c=mix(vec3(.058,.32,1.18),vec3(2.18,3.51,4.28),.16+soft*.71);
        alpha=thread.z*soft;
      }else if(thread.w>=30.){
        float rim=smoothstep(.27,.94,v);
        c=vec3(.001,.004,.021)+vec3(.42,.93,1.74)*(rim*rim+.04*ink.g);
        alpha=thread.z*(1.-smoothstep(.84,1.,v));
      }else if(thread.w>=20.){
        // Fast shutter streak with a bright shaft and torn parallel edges.
        float slash=exp(-v*5.4);
        float slit=exp(-abs(v-.49-.24*flow.y)*68.);
        float run=texture2D(frost,vec2(p.y*.91,u*.17-play*2.11)).b;
        c=vec3(.021,.23,.92)+vec3(.36,1.16,2.24)*(.23+soft*.46+slit+run*.62);
        c+=vec3(2.71,3.4,4.1)*slash;
        alpha=(.41*soft+.61*slash+run*.21+slit*.59)*(1.-v*v)*thread.z;
      }
      alpha*=smoothstep(-.04,.18,gap)*smoothstep(.4,1.61,z);
      vec3 ray=normalize(vertex-cameraPosition+vec3(1.e-5));
      vec3 d=player-cameraPosition;
      alpha*=.15+.85*smoothstep(.34,1.13,length(d-ray*dot(ray,d)));
      if(thread.w>=10. && thread.w<13.){
        vec3 head=face-cameraPosition;
        alpha*=.08+.92*smoothstep(.135,.37,length(head-ray*dot(ray,head)));
      }
      gl_FragColor=vec4(min(c,vec3(4.)),min(1.,alpha));
    }`,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(geom, mat)
  mesh.name = 'Polar night · windswept frost'
  mesh.frustumCulled = mesh.visible = false
  ctx.root.add(mesh)
  let count = 0
  function point(i, u, x, y, z, dx, dy, dz, life, seed) {
    const j = 2 * ((N + 1) * count + i)
    position.setXYZ(j, x - dx, y - dy, z - dz)
    position.setXYZ(j + 1, x + dx, y + dy, z + dz)
    uv.setXYZW(j, u, -1, life, seed)
    uv.setXYZW(j + 1, u, 1, life, seed)
  }
  function wake(a, t, life) {
    // The torso stops to load the punch while the encounter root keeps
    // travelling. Shed frost from the baked hip path, fading as it brakes.
    const take = ctx.boss.wake
    if (!take) return
    const src = take.paths[0]
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          p = t - (1 - u) * 0.61
        const f = T.MathUtils.clamp((p - take.start) * take.fps, 0, src.length / 3 - 1),
          k = Math.min(Math.floor(f), src.length / 3 - 2),
          j = 3 * k,
          mix = f - k
        const dx = src[j + 3] - src[j],
          dy = src[j + 4] - src[j + 1],
          dz = src[j + 5] - src[j + 2]
        const speed = s(1.5, 12, 0.001 * take.fps * Math.hypot(dx, dy, dz))
        const drift = 1 - u
        const x = 0.001 * (src[j] + mix * dx) + side * 0.31 * sin(5.1 * p) * drift
        const y = 0.001 * (src[j + 1] + mix * dy) + drift * (side * 0.38 * cos(7 * p) - 0.43)
        const z = 0.001 * (src[j + 2] + mix * dz) - 0.48 * drift
        const w = 0.26 * (1.4 - u) * (0.34 + 0.91 * sin(PI * u)) * (0.42 + 0.58 * speed)
        point(
          i,
          u,
          a.x + a.c * x + a.s * z,
          y,
          a.z - a.s * x + a.c * z,
          w * sin(p * 6),
          w,
          w * 0.17,
          life * u * (1 - s(0.73, 1, u)) * (0.1 + 0.65 * speed),
          side,
        )
      }
      count++
    }
  }
  function cut(m, t, glass, budget) {
    const d = t - m.time
    if (d < -0.62 || d > 0.8) return
    const bend = m.bend || 0
    const angle = m.yaw
    if (d < -0.093) return
    for (let edge = -1; edge <= 1; edge += 2) {
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          l = (u - 0.5) * 31,
          b = bend * l * l + edge * m.w * 0.74
        const X = m.x + m.c * b + m.s * l,
          Z = m.z - m.s * b + m.c * l
        const alpha = gate(d, -0.092, 0.027, 0.08, 0.51) * (1 - s(12.85, rim, Math.hypot(X, Z)))
        const h = alpha * (0.4 + 0.43 * sin(l * 3 + t) ** 2)
        point(i, u, X, 0.09 + h * 0.54, Z, h * 0.24 * m.c, h * 0.77, -h * 0.24 * m.s, alpha, edge)
      }
      count++
    }
    for (let j = 0; j < 137 * budget; j++) {
      const k = 706 + j * 5
      const l = (noise[k] - 0.5) * 29
      const b = bend * l * l + (noise[k + 1] - 0.5) * 1.8 * m.w
      const X = m.x + m.c * b + m.s * l,
        Z = m.z - m.s * b + m.c * l
      if (Math.hypot(X, Z) > 13.28) continue
      const v = d - noise[k + 2] * 0.077 - (glass ? 0 : 0.011 * Math.abs(l))
      if (v < 0) continue
      const h = v * (5 + noise[k + 3] * 7) - 16 * v * v
      if (h < 0) continue
      const w = (0.03 + 0.076 * noise[k + 4]) * (1 - s(0.11, 0.67, v))
      gem(X, h, Z, w, w * 3.8, w * 0.52, angle + 4 * v, l, v * 5, 0xbcefff)
      spark(X, h, Z, w * 3.46, 1, 0.03, 0.61, l)
    }
  }
  // The frost starts on a fingertip or the kicking toe. Read the same
  // time-sampled bone positions on a seek as during continuous playback.
  function trace(a, j, life) {
    const take = ctx.boss.frost
    if (!take || life < 0.001 || count >= limit) return
    const src = take.paths[j],
      stride = j === 2 ? 0.32 : 0.43
    let lastX = 0,
      lastY = 0,
      lastZ = 0
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        f = Math.max(0, (a.t - take.start - stride * u) * take.fps)
      const k = Math.floor(f),
        mix = f - k,
        o = k * 3
      const x = 0.001 * (src[o] + mix * (src[o + 3] - src[o]))
      const y = 0.001 * (src[o + 1] + mix * (src[o + 4] - src[o + 1]))
      const z = 0.001 * (src[o + 2] + mix * (src[o + 5] - src[o + 2]))
      const X = a.x + x * a.c + z * a.s,
        Z = a.z - x * a.s + z * a.c
      const speed = i ? s(0.12, 2.83, (Math.hypot(X - lastX, y - lastY, Z - lastZ) * N) / stride) : 1
      const drift = u * u
      const w = (j === 2 ? 0.16 : 0.084) * (0.21 + 0.79 * speed) * sin(PI * (0.08 + 0.92 * u))
      const roll = 2.8 * u + 1.65 * j + a.t * 1.7
      const alpha = life * (1 - drift) * (0.17 + 0.83 * speed)
      point(
        i,
        u,
        X + 0.13 * drift * sin(roll),
        y + drift * 0.29,
        Z - 0.18 * drift,
        w * cos(roll),
        w * 0.89,
        w * sin(roll),
        alpha,
        10 + j,
      )
      if (i % 7 === 0 && speed > 0.28) {
        const r = noise[909 + i + j]
        spark(X, y + u * r * 0.23, Z, 0.047 + 0.12 * r, 1, 0.04, alpha * 0.72, roll)
        if (i && j === 2)
          gem(X, y + 0.13 * drift, Z, w * 0.18, w * 0.48, w * 0.12, roll, u * 7, a.t, 0xb4faff)
      }
      lastX = X
      lastY = y
      lastZ = Z
    }
    count++
  }
  function whirl(a, t, from, to, life, scale) {
    if (life < 0.001) return
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          h = sin(u * PI)
        const head = (t - from) / (to - from),
          phase = head * TAU * 1.29 - u * (2.67 + j * 0.29) + j * 2.28
        const radius = (0.32 + head * 0.31 + u * 0.71) * scale * (1 + 0.14 * sin(5 * u + 3 * t + j))
        const x = radius * cos(phase),
          y = radius * sin(phase)
        const z = -0.76 + x * 0.21 + 0.89 * sin(2 * phase) + 1.38 * (u - 0.5)
        const Y = a.height(t) + 1.14 + y + scale * 0.22 * sin(4 * u + t + j)
        const X = a.x + (a.side(t) + x) * a.c + (a.front(t) + z) * a.s
        const Z = a.z - (a.side(t) + x) * a.s + (a.front(t) + z) * a.c
        const w = (0.043 + 0.22 * scale) * h * h * (1.39 - u) * (0.81 + 0.24 * sin(7 * u + 4 * t + j))
        const twist = 1.09 * sin(6.23 * u - 5.13 * t + j)
        const lateral = w * cos(phase)
        const depth = w * 0.74 * sin(twist)
        point(
          i,
          u,
          X,
          Y,
          Z,
          lateral * a.c + depth * a.s,
          w * sin(phase),
          -lateral * a.s + depth * a.c,
          h ** 0.5 * life,
          j,
        )
        if ((i + j) % 4 === 0) {
          const size = 0.042 * scale * h * life * noise[614 + i]
          gem(
            X + depth,
            Y + lateral,
            Z + 0.17 * w,
            size * 0.43,
            size * 1.76,
            size * 0.3,
            phase,
            j,
            t * 2.87,
            0x94f8ff,
          )
        }
        if ((i + j) % 3 === 0)
          spark(X, Y, Z, 0.09 + noise[441 + i] * 0.18, 1, 0.13, life * sin(t * 4.3 + i) ** 6, phase)
      }
      count++
    }
  }
  // Wind shears start thin at the suspended point and follow the plunge.
  function plunge(x, y, z, dir, l, age, j, heavy = false) {
    if (count >= limit) return
    const alpha = heavy ? gate(age, -0.175, -0.042, 0.017, 0.148) : gate(age, -0.28, -0.104, 0.016, 0.217)
    const k = sin(j * 2.1),
      m = cos(j * 2.1)
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        d = u * (l + 3.6 + 1.04 * k)
      const r = u * (0.07 + 0.19 * u) * (heavy ? 0.29 : 1)
      const w =
        (heavy ? (0.14 + 0.74 * sin(PI * u)) * (0.41 + 0.16 * l) : 0.028 + 0.26 * sin(PI * u) ** 2) *
        alpha
      point(
        i,
        u,
        x - dir.x * d + r * k,
        y - dir.y * d,
        z - dir.z * d + r * m,
        w * m,
        0.12 * w,
        w * k,
        alpha * (1 - u) * (heavy ? 1.39 : 0.89),
        heavy ? 20 + (j % 4) : j,
      )
    }
    count++
  }
  const jet = new T.Vector3(),
    lateral = new T.Vector3(),
    above = new T.Vector3()
  // Flame tongues travel along the extended jaw axis. Each widens briefly,
  // tears away and disappears as soon as the trailing edge passes it.
  function fire(source, target, age, front, back, power, budget) {
    jet.subVectors(target, source)
    lateral.set(-jet.z, 0, jet.x).normalize()
    above.crossVectors(lateral, jet).normalize()
    const n = pipe.touch ? 17 : 31
    for (let j = 0; j < n * budget && count < limit; j++) {
      const k = 742 + 8 * j
      const speed = 2.74 + noise[k] * 1.6
      const tip = ((noise[k + 1] + (age + 1) * speed) % 1) * 1.61
      const length = 0.22 + 0.44 * noise[k + 2]
      if (tip - length > front || tip < back) continue
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          f = tip - u * length
        const theta = noise[k + 3] * TAU + f * 1.78 + 0.21 * sin(9 * u + j)
        const along = Math.min(1, Math.max(0, f))
        const A = cos(theta),
          B = sin(theta)
        const X = lateral.x * A + above.x * B,
          Y = above.y * B,
          Z = lateral.z * A + above.z * B
        const shiver = 0.042 * cos(u * 19 + j + age * 36)
        const radius = (0.21 + 0.54 * along) * (0.9 + 0.95 * noise[k + 4] + 0.53 * (1 - u) ** 2) + shiver
        const w = (0.023 + 0.17 * noise[k + 5] ** 2) * sin(PI * u) * (1.16 - u)
        const alpha =
          power * gate(f, Math.max(-0.04, back - 0.08), back + 0.043, front - 0.057, front + 0.007)
        point(
          i,
          u,
          source.x + along * jet.x + X * radius,
          source.y + along * jet.y + Y * radius,
          source.z + along * jet.z + Z * radius,
          w * X,
          w * Y,
          w * Z,
          alpha * (0.21 + 0.48 * sin(PI * u)),
          43 + (j % 6),
        )
      }
      count++
    }
  }
  // Rift in the air. Anisotropic ice facets close towards the palm.
  // Light escapes through the centre last and throws the thin edges out
  // into the sky. Widths are world-space, independent of the camera.
  function fissure(a, x, y, z, t, size, budget, ground = false) {
    if (t < -0.46 || t > 1.28) return
    const spokes = ground ? 14 : 17
    for (let j = 0; j < spokes && count < limit; j++) {
      const k = 2754 + 9 * j
      const age = t + 0.33 * noise[k + 1]
      const weight = gate(age, -0.141, 0.017, 0.23, 0.38) * (1 - s(-0.03, 0.052, t))
      if (weight <= 0) continue
      const phi = (TAU * (j + 0.81 * noise[k])) / spokes
      const dx = cos(phi),
        dy = sin(phi)
      const l = size * (0.37 + 0.67 * noise[k + 4])
      const reach = s(-0.154, 0.086, age)
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          h = u * l * reach + 0.056
        const q = u * 7,
          lo = Math.floor(q)
        const splinter = noise[k + lo] * (lo + 1 - q) + noise[k + lo + 1] * (q - lo) - 0.5
        const bend =
          l *
          (0.126 * splinter + 0.032 * (Math.abs(q * 2 - Math.floor(q * 2) - 0.5) - 0.25)) *
          sin(3.14 * u)
        const off = h * dx + dy * bend
        const up = h * dy - dx * bend
        const w = (0.003 + 0.023 * noise[k + 6]) * size * 0.16 * (0.17 + sin(3.14 * u)) * (1 - u * 0.83)
        const dep = ground ? up : -0.13 * h
        const cross = ground ? w * dx : 0
        point(
          i,
          u,
          x + off * a.c + dep * a.s,
          ground ? y : y + up,
          z - off * a.s + dep * a.c,
          -w * dy * a.c + cross * a.s,
          ground ? 0 : w * dx,
          w * dy * a.s + cross * a.c,
          weight,
          31 + (j % 6),
        )
      }
      count++
    }
    if (t < -0.016) return
    for (let j = 0; j < 66 * budget && count < limit; j++) {
      const k = 5131 + j * 8
      const delay = noise[k + 2] ** 2 * (ground ? 0.14 : 0.29)
      const age = t - delay
      if (age < 0) continue
      const life = 1 - s(0.047, 0.32 + 0.39 * noise[k + 3], age)
      if (life <= 0.001) continue
      const theta = noise[k] * TAU
      const pitch = ground ? 0.11 + noise[k + 1] ** 2 * 1.22 : noise[k + 1] * 2.39 - 0.87
      const dx = cos(pitch) * sin(theta),
        dz = cos(pitch) * cos(theta),
        dy = sin(pitch)
      const thrust = 1 - exp(-age * (5.67 + noise[k + 4] * 3))
      const reach = thrust * size * (0.6 + 1.44 * noise[k + 5])
      const length = (0.28 + 0.53 * noise[k + 6]) * (1 - 0.81 * thrust)
      for (let i = 0; i <= N; i++) {
        const u = i / N
        const r = reach * (1 - length * u)
        const width =
          (0.002 + 0.026 * noise[k + 7] ** 2) * size * (0.04 + sin(u * PI) ** 0.84) * (1 - 0.86 * u)
        point(
          i,
          u,
          x + r * dx,
          y + r * dy - 0.97 * age * age,
          z + r * dz,
          width * cos(theta),
          width * 0.33,
          -width * sin(theta),
          life * (1 - 0.67 * u),
          41 + (j % 6),
        )
      }
      count++
    }
  }
  function beam(x, y, z, t, power) {
    if (power < 0.001) return
    for (let j = 0; j < 9 && count < limit; j++) {
      const angle = j * 2.4
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          q = sin(PI * u),
          phi = angle + u * 2.69 + t * 0.69
        const w = (j < 2 ? 1.57 + 0.31 * q : 0.049 + 0.196 * q) * (1 - 0.54 * u) * power
        const r = (j < 2 ? 0.074 : 0.47 + 2.96 * u) * power
        point(
          i,
          u,
          x + r * cos(phi),
          y + u * 21,
          z + r * sin(phi),
          w * cos(angle),
          0,
          w * sin(angle),
          power * (1 - u * 0.53),
          j + 60,
        )
      }
      count++
    }
  }
  return {
    fire,
    fissure,
    plunge,
    wake,
    cut,
    whirl,
    trace,
    beam,
    reset() {
      count = 0
    },
    flush() {
      mesh.visible = count > 0
      if (count) {
        geom.setDrawRange(0, 6 * N * count)
        position.needsUpdate = uv.needsUpdate = true
      }
    },
  }
}
