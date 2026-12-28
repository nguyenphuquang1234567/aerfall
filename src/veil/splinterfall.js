import * as T from 'three'
import { rng, TAU, cos, sin } from '../mesh'
import { basalt, slate } from './basalt'
import { art, gate, solid } from './orbitArt'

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
  gl_FragColor=vec4(c,a*actorMask(gap));
}`

export function splinterfall(group, u, small, boss, pipe) {
  const crystalBatch = art(group, 'Obsidian wake', basalt(), u, solid, slate, 6, small ? 36 : 68, true)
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
  return (a, f, camera, reduced) => {
    g = n = 0
    rate = (small ? 0.5 : 1) * (reduced ? 0.71 : 1)
    flare = reduced ? 0.54 : 1
    const t = a.t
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
        const h = (s * s * 0.32 + 0.034) * weight
        const y =
          t < 6
            ? (0.27 + 1.12 * release) * d
            : t < 12
              ? d * (0.15 + release * 17.2)
              : (0.24 + 4.61 * d) * weight
        if ((z > 0.62 && t < 6) || (t > 15 && z > 0 && Math.abs(x) < 0.91)) continue
        if (i % 2 === 0)
          rock(x, y, z, h * 0.57, h * 0.72, theta, d * 7 + release * 1.27, s * 5 + release * 1.8)
        star(x, y + 0.06, z, 0.23 * h, 0.34 * h, b)
      }
    }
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
