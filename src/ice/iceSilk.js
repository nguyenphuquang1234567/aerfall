import * as T from 'three'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { rim } from '../rift/duel'
import { TAU } from '../mesh'
const { sin, cos, PI } = Math
// Reconstruct every filament from the flight score, including on a seek.
// xyz, half-width and a transported side vector at every sample.
export function iceSilk(ctx, kit) {
  const { pipe, spark, gem, noise } = ctx
  const N = pipe.touch ? 42 : 76,
    limit = 24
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
    uniforms: { ...ctx.u, depthMap: pipe.depth, size: pipe.size },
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
    uniform float play; uniform vec3 player;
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
      alpha*=smoothstep(-.04,.18,gap)*smoothstep(.4,1.61,z);
      vec3 ray=normalize(vertex-cameraPosition+vec3(1.e-5));
      vec3 d=player-cameraPosition;
      alpha*=.15+.85*smoothstep(.34,1.13,length(d-ray*dot(ray,d)));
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
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          p = t - (1 - u) * 0.61,
          d = side * 0.31 * sin(5.1 * p) * u
        const x = a.side(p) + d,
          z = a.front(p) - 0.48 * (1 - u)
        const y = a.height(p) + 0.97 + side * 0.34 * cos(7 * p)
        const w = 0.28 * (1.4 - u) * (0.34 + 0.91 * sin(PI * u))
        point(
          i,
          u,
          a.x + a.c * x + a.s * z,
          y,
          a.z - a.s * x + a.c * z,
          w * sin(p * 6),
          w,
          w * 0.17,
          life * u * (1 - s(0.8, 1, u)) * 0.74,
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
    const life = gate(d, -0.62, -0.41, 0.04, 0.43)
    const angle = m.yaw
    for (let side = -1; side <= 1; side += 2) {
      const tip = s(glass ? -0.32 : -0.44, -0.073, d)
      const length = 4.48 + side * 1.46
      const reach = 12.6 * (1 - tip)
      for (let i = 0; i <= N; i++) {
        const u = i / N
        const l = side * (reach + (1 - u) * length)
        const b = bend * l * l
        const x = m.x + m.c * b + m.s * l,
          z = m.z - m.s * b + m.c * l
        const y = 0.17 + reach * 0.41 + 1.69 * (1 - u) + 0.71 * sin(u * PI)
        const w = (0.097 + 0.37 * sin(PI * u)) * life
        point(i, u, x, y, z, w * m.c, w * 0.73, -w * m.s, u * life, side * 0.89)
        if (i === N) {
          const k = side * 3.55
          kit.blade(
            x,
            y,
            z,
            -m.s * k,
            -1.8,
            -m.c * k,
            glass ? 2.47 : 3.68,
            glass ? 0.8 : 1.17,
            angle + d * 3.2,
            life,
            0.62,
            side,
          )
          spark(x, y, z, 0.94, 1, 0.04, life * (glass ? 0.69 : 1.31), t)
        }
      }
      count++
    }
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
      const v = d - noise[k + 2] * 0.12
      if (v < 0) continue
      const h = v * (5 + noise[k + 3] * 7) - 16 * v * v
      if (h < 0) continue
      const w = (0.03 + 0.076 * noise[k + 4]) * (1 - s(0.11, 0.67, v))
      gem(X, h, Z, w, w * 3.8, w * 0.52, angle + 4 * v, l, v * 5, 0xbcefff)
      spark(X, h, Z, w * 3.46, 1, 0.03, 0.61, l)
    }
  }
  function whirl(a, t, from, to, life, scale, vertical) {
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
        const z = vertical ? -0.76 + x * 0.21 + 0.89 * sin(2 * phase) + 1.38 * (u - 0.5) : y
        const Y =
          a.height(t) +
          1.14 +
          (vertical
            ? y + scale * 0.22 * sin(4 * u + t + j)
            : 0.31 * sin(phase * 2 + 0.7) + 1.78 * (u - 0.5) + 0.26 * sin(j * 7 + t))
        const X = a.x + (a.side(t) + x) * a.c + (a.front(t) + z) * a.s
        const Z = a.z - (a.side(t) + x) * a.s + (a.front(t) + z) * a.c
        const w = (0.043 + 0.22 * scale) * h * h * (1.39 - u) * (0.81 + 0.24 * sin(7 * u + 4 * t + j))
        const twist = 1.09 * sin(6.23 * u - 5.13 * t + j)
        const lateral = w * (vertical ? cos(phase) : sin(twist))
        const depth = w * (vertical ? 0.74 * sin(twist) : cos(twist))
        point(
          i,
          u,
          X,
          Y,
          Z,
          lateral * a.c + depth * a.s,
          w * (vertical ? sin(phase) : 0.82),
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
  function plunge(x, y, z, dir, l, age, j) {
    if (count >= limit) return
    const alpha = gate(age, -0.28, -0.104, 0.016, 0.217)
    const k = sin(j * 2.1),
      m = cos(j * 2.1)
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        d = u * (l + 3.6 + 1.04 * k)
      const r = u * (0.07 + 0.19 * u)
      const w = (0.028 + 0.26 * sin(PI * u) ** 2) * alpha
      point(
        i,
        u,
        x - dir.x * d + r * k,
        y + d,
        z - dir.z * d + r * m,
        w * m,
        0.12 * w,
        w * k,
        alpha * (1 - u) * 0.89,
        j,
      )
    }
    count++
  }
  function beam(x, y, z, t, power) {
    if (power < 0.001) return
    for (let j = 0; j < 5; j++) {
      const angle = j * 2.4
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          q = sin(PI * u),
          phi = angle + u * 2.69 + t * 0.69
        const w = (0.76 + 1.79 * q) * (1 - 0.58 * u) * power
        const r = (0.14 + 1.96 * u) * power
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
          j,
        )
      }
      count++
    }
  }
  return {
    plunge,
    wake,
    cut,
    whirl,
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
