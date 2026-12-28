import * as T from 'three'
import { buffer, rng, TAU, cos, sin } from '../mesh'
import { smooth } from '../combat'
import { art, gate, solid } from './orbitArt'

// Asymmetrical cut glass. Every splinter has an opaque ink side, one bright
// edge, a break in the middle of the bevel and a dark chipped underside.
function knife() {
  const p = [],
    uv = []
  function face(a, b, c, k) {
    p.push(...a, ...b, ...c)
    uv.push(k, 0, k, 0, k, 0)
  }
  const point = [0.13, 1, 0.03],
    base = [-0.21, -0.32, 0.06]
  const ring = [
    [0, 0.22, 0.29],
    [0.63, -0.02, 0.01],
    [0.51, 0.25, -0.22],
    [-0.49, 0.06, -0.18],
    [-0.56, 0.28, 0.01],
  ]
  for (let i = 0; i < 5; i++) {
    const a = ring[i],
      b = ring[(i + 1) % 5]
    face(a, b, point, [0.28, 0.95, 0.04, 0.7, 0.11][i])
    face(b, a, base, 0.03 + i * 0.063)
  }
  return buffer(p, null, uv)
}

const crystal = `
varying vec3 normalW,point;
varying vec2 st;
uniform vec4 sanctuary;
uniform vec2 bearing;
void main(){
 float sep=separation();
 if(sep<0. || world.y<.0)discard;
 vec2 offset=world.xz-sanctuary.xy;
 float edge=length(vec2(abs(dot(offset,bearing))+sanctuary.w,dot(offset,vec2(-bearing.y,bearing.x))))-sanctuary.z;
 if(edge<0. && world.y<1.9)discard;
 float h=clamp(point.y,.0,1.);
 vec3 N=normalize(normalW+vec3(.00001));
 float v=.5+.5*dot(N,normalize(cameraPosition-world+vec3(.00001)));
 float sheen=.5+.5*sin(11.*v+world.y*1.8+age*5.);
 float cut=st.x+sheen*.14;
 float vein=smoothstep(.93,1.05,cut);
 vec3 c=mix(vec3(.009,.002,.026),vec3(.17,.044,.45),cut*cut);
 c+=vec3(.69,.47,1.32)*(.49*h*h+step(.66,cut)*.19*hit);
 c+=vec3(2.24,1.65,2.91)*(vein+.41*exp(-14.*sep));
 gl_FragColor=vec4(c,sightline(world)*smoothstep(.0,.046,sep));
}`
const firefly = `
varying vec2 q;
varying float tint;
varying vec3 world;
void main(){
  vec4 pos=modelMatrix*instanceMatrix*vec4(.0,.0,.0,1.);
  world=pos.xyz;
  vec2 radius=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
  vec4 v=viewMatrix*pos;
  q=position.xy;
  v.xy+=q*radius;
  gl_Position=projectionMatrix*v;
  tint=instanceMatrix[2].z;
}`
const splints = `
varying vec2 q;
varying float tint;
void main(){
  float gap=separation();
  if(gap<.0)discard;
  float d=length(q);
  float glint=spark(q)*(.7+.3*sin(13.*age+world.z));
  float f=exp(-3.4*d);
  vec3 c=mix(vec3(.74,.41,1.62),vec3(1.46,.71,.16),tint);
  c*=.32*f+glint*2.3;
  c+=vec3(2.37,1.85,1.48)*exp(-58.*d*d);
  float a=(1.-smoothstep(.45,1.,d))*smoothstep(.0,.049,gap);
  gl_FragColor=vec4(c,a);
}`

export function splinterfall(group, u, small, boss, pipe) {
  const sanctuary = { value: new T.Vector4() },
    bearing = { value: new T.Vector2() }
  const crystalBatch = art(
    group,
    'Obsidian wake',
    knife(),
    { ...u, sanctuary, bearing },
    solid,
    crystal,
    6,
    small ? 214 : 428,
    true,
  )
  const glints = art(
    group,
    'Afterlight',
    new T.PlaneGeometry(2, 2),
    u,
    firefly,
    splints,
    8,
    small ? 320 : 640,
    false,
    true,
  )
  const random = rng(79634),
    pose = new T.Object3D(),
    local = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0)
  const lookup = Float32Array.from({ length: 4096 }, random)
  const noise = (i) => lookup[i & 4095]
  const hand = new T.Vector3(),
    joint = new T.Vector3()
  let g = 0,
    n = 0,
    rate = 1,
    flare = 1
  function star(x, y, z, r, h, gold) {
    if (r < 0.0001 || g >= glints.instanceMatrix.count) return
    pose.matrix.makeScale(r * flare, h * flare, gold)
    pose.matrix.setPosition(x, y, z)
    glints.setMatrixAt(g++, pose.matrix)
  }
  function rock(x, y, z, s, h, yaw, lean, twist) {
    if (h < 0.0004 || n >= crystalBatch.instanceMatrix.count) return
    pose.position.set(x, y, z)
    pose.rotation.set(lean, yaw, twist, 'YXZ')
    pose.scale.set(s, h, s)
    pose.updateMatrix()
    crystalBatch.setMatrixAt(n++, pose.matrix)
  }
  function gather(t, a, reduced) {
    const catchSun = t > 6
    const hold = catchSun ? gate(t, 6.76, 7.12, 7.9, 8.18) : gate(t, 0.08, 0.57, 0.91, 1.43)
    if (!hold) return
    boss.bones.RightHandIndex4.getWorldPosition(hand)
    boss.bones.RightHandThumb4.getWorldPosition(joint)
    hand.lerp(joint, 0.5)
    const dt = t - (catchSun ? 8.03 : 0.91)
    if (!reduced && dt > -0.09)
      pipe.focusImpact(hand.x, hand.y, hand.z, dt, catchSun ? 1.23 : 0.74, false)
    hand.applyAxisAngle(axis, -a.yaw)
    const burst = dt > 0 ? Math.exp(-12 * dt) : 0
    const open = catchSun ? 0.0 : hold * 0.069
    star(hand.x, hand.y, hand.z + 0.028, open + burst * 0.58, open + burst * 0.11, 1)
    star(hand.x, hand.y, hand.z + 0.025, open * 0.73 + burst * 0.072, open * 1.8 + burst * 0.21, 0)
    for (let i = 0; i < 109 * rate; i++) {
      const d = (noise(i) + 0.83 * t) % 1
      const rad =
        (catchSun ? 0.84 : 0.48) * (1 - d) ** 2 + 0.019 + Math.max(0, dt) * noise(i + 336) * 2.41
      const angle = noise(i + 121) * TAU + d * 1.67
      const r = (0.003 + 0.028 * noise(i + 299) ** 4) * hold * Math.sin(Math.PI * d)
      if (catchSun && cos(angle) < -0.34) continue
      star(
        hand.x + cos(angle) * rad,
        hand.y + sin(angle) * rad,
        hand.z + rad * (noise(i + 441) - 0.46),
        r * 0.59,
        r * 0.98,
        noise(i + 152),
      )
    }
  }
  // Deposit inclined plates just outside the silver lens. At the last
  // strike their roots fill BOTH discs and splinter towards the escape.
  function impact(a, f, i, t) {
    const dt = t - a.beats[i]
    if (dt < 0 || dt > 1.1) return
    const p = a.marks[i][0],
      last = i === 5
    const volume = last ? 1.92 : 1
    if (!last && dt < 0.57) {
      sanctuary.value.set(p.x - f.ox, p.z - f.oz, p.w, p.d)
      bearing.value.set(p.c, -p.s)
    }
    for (let j = 0; j < (last ? 232 : 108) * rate; j++) {
      const angle = TAU * noise(j + 548),
        dist = noise(j + 231)
      const delay = dist * 0.095
      const seed = noise(j + 77),
        lift = noise(j + 147),
        scatter = noise(j + 779)
      const v = dt - delay
      if (v < 0) continue
      const d = j % 2 ? 1 : -1,
        c = last ? a.marks[i][j % 2] : p
      const x = c.x - f.ox + (last ? 0 : d * p.c * p.d)
      const z = c.z - f.oz - (last ? 0 : d * p.s * p.d)
      const away = 1 - Math.exp(-7 * v)
      const r = (0.04 + 0.98 * dist) * c.w * away
      const X = x + r * sin(angle),
        Z = z + r * cos(angle)
      const D = (X - p.x + f.ox) * p.c - (Z - p.z + f.oz) * p.s
      if (!last && d * D < 0.43) continue
      local.set(X, 0, Z).applyAxisAngle(axis, -a.yaw)
      const fire = gate(v, 0, 0.053, 0.12, 0.46 + 0.18 * lift)
      const fling = j % 3 === 0
      const h = volume * (fling ? 0.13 + 0.34 * scatter : 0.44 + 1.57 * lift) * fire
      const y = fling ? Math.max(0, v * (7 + 8 * lift) * volume - 21 * v * v) : -0.028
      rock(
        local.x,
        y,
        local.z,
        h * (fling ? 0.42 : 0.15 + 0.21 * seed),
        h,
        angle - a.yaw,
        0.45 + 0.7 * scatter + (fling ? 4 * v : 0),
        0.42 * seed,
      )
      const fly = dt * (4.9 + 7.4 * seed) * volume - 14 * dt * dt
      const size = (0.035 + 0.167 * seed * seed) * gate(v, 0, 0.09, 0.19, 0.49 + 0.21 * lift)
      star(local.x, Math.max(0.1, fly), local.z, size, size * (1 + 3 * fire), j % 2)
      if (j % 6 === 0) star(local.x, 0.15 + 0.27 * lift, local.z, 1.09 * fire, 0.31 * fire, 0.08)
    }
  }
  return (a, f, camera, reduced) => {
    g = n = 0
    rate = (small ? 0.5 : 1) * (reduced ? 0.71 : 1)
    flare = reduced ? 0.54 : 1
    const t = a.t
    sanctuary.value.set(0, 0, -1, 0)
    gather(t, a, reduced)
    const kick = t - 6.4
    if (kick > 0 && kick < 0.52) {
      // Flecks of hot brass fly back from the tooth under her left boot.
      for (let i = 0; i < 53 * rate; i++) {
        const k = kick - 0.081 * noise(i + 177)
        const arc = noise(i + 298) * 3.44
        const speed = 1.11 + 2.71 * noise(i + 489)
        const r = gate(k, 0, 0.027, 0.082, 0.41) * (0.013 + 0.032 * noise(i + 672))
        star(
          -0.54 - k * speed * Math.sin(arc),
          5.23 + k * (speed - 9 * k),
          0.68 + k * speed * Math.cos(arc),
          r,
          r * 1.49,
          1,
        )
      }
    }
    const tear = gate(t, 0.93, 1.44, 2.78, 3.71)
    const shatter = gate(t, 7.92, 8.18, 8.41, 9.94)
    const fall = gate(t, 15.46, 15.98, 16.66, 17.84)
    const weight = Math.max(tear, shatter, fall)
    if (weight > 0) {
      const release = t < 6 ? t - 0.94 : t < 12 ? t - 8 : t - 15.52
      for (let i = 0; i < 126 * rate; i++) {
        const d = noise(i + 1045),
          b = noise(i + 708),
          s = noise(i + 555)
        const theta = i * 2.4 + 0.26 * release
        const R = t < 6 ? 0.67 + 2.94 * b : t < 12 ? 3.23 + 10.9 * b : 0.96 + 8.14 * b
        const x = R * sin(theta),
          z = R * cos(theta)
        const h = (s * 0.48 + 0.038) * weight
        const y =
          t < 6
            ? (0.27 + 1.12 * release) * d
            : t < 12
              ? d * (0.15 + release * 17.2)
              : (0.24 + 4.61 * d) * weight
        if (z > 1.4 && t < 6) continue
        if (i % 2 === 0) rock(x, y, z, h * 0.41, h, theta, d * 7 + release * 1.27, s * 5 + release * 1.8)
        star(x, y + 0.06, z, 0.23 * h, 0.34 * h, b)
      }
    }
    for (let i = 0; i < a.fired; i++) impact(a, f, i, t)
    const gleam = gate(t, 2.47, 3.82, 6.19, 6.85) + gate(t, 8.05, 8.56, 15.43, 16.31)
    if (gleam > 0) {
      const width = t < 7 ? 3.6 : 12
      for (let i = 0; i < 163 * rate; i++) {
        const b = noise(i + 65) * TAU
        const r = width * (0.28 + 0.83 * noise(i + 546)),
          theta = b + 0.31 * t
        const x = r * sin(theta)
        const h = u.altitude.value + 0.93 + r * cos(theta)
        const d = (noise(i + 482) + 0.61 * t) % 1
        const s = 0.04 * width * gleam * (0.05 + noise(i + 5) ** 6) * sin(d * 3.14159)
        star(x, h, -d * width * 0.83, s, s * 1.36, noise(i + 77))
      }
    }
    crystalBatch.visible = n > 0
    glints.visible = g > 0
    crystalBatch.count = n
    glints.count = g
    if (n) crystalBatch.instanceMatrix.needsUpdate = true
    if (g) glints.instanceMatrix.needsUpdate = true
  }
}
