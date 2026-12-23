import * as T from 'three'
import { builder, box, reed, gem } from './court'
import { gate, accent } from './actor'
import { windingKey, lacquer, quill } from './automaton'
import { pitch, combAngle, combOffset, toothWidth } from './keepsake'
import { smooth as s } from '../combat'
import { depthGLSL } from './inlay'

const { abs, cos, sin, PI, sqrt, max, exp, min } = Math
const wine = 0x730831,
  shadow = 0x280928,
  shell = 0xffecd4,
  gold = 0xeaa358
// A hand-wound cylinder with four staggered rows of pins, the ratchet and
// brass teeth at either end. All the stationary decoration is one draw.
function cylinder() {
  const b = builder()
  const pin = new T.CylinderGeometry(0.055, 0.093, 0.28, 7)
  b.add(reed, wine, 0, 0, 0, 0.58, 14, 0.58, PI / 2)
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.642
    b.add(reed, i % 2 ? shadow : gold, x, 0, 0, 0.61, 0.048, 0.61, PI / 2)
    for (let j = 0; j < 4; j++) {
      const u = (j + i * 0.26) * PI * 0.5
      b.add(pin, shell, x + 0.29, 0.615 * cos(u), 0.615 * sin(u), 1, 1, 1, 0, 0, u)
    }
  }
  for (const h of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      b.add(
        reed,
        [gold, shadow, gold][i],
        h * (6.73 + i * 0.18),
        0,
        0,
        0.76 - i * 0.06,
        0.18,
        0.76 - i * 0.06,
        PI / 2,
      )
    b.add(reed, wine, h * 7.1, 0, 0, 0.44, 0.22, 0.44, PI / 2)
    b.add(gem, 0xc91655, h * 7.24, 0, 0, 0.29, 0.36, 0.36)
    for (let j = 0; j < 18; j++) {
      const u = (PI * j) / 9
      b.add(box, gold, 6.73 * h, 0.82 * cos(u), 0.82 * sin(u), 0.2, 0.23, 0.17, 0, 0, u)
    }
  }
  return b.finish()
}
function tine() {
  const b = builder()
  b.add(box, shadow, 0, -0.048, 0, 1, 0.084, 1)
  b.add(box, wine, 0, 0, 0, 0.95, 0.056, 0.99)
  for (const h of [-1, 1]) {
    b.add(box, gold, h * 0.42, 0.034, 0, 0.062, 0.073, 1)
    b.add(box, shell, h * 0.316, 0.04, 0, 0.02, 0.028, 0.98)
    b.add(gem, gold, 0, 0.065, 0.395 * h, 0.31, 0.075, 0.097)
    b.add(gem, 0xd81b46, 0, 0.128, 0.395 * h, 0.16, 0.086, 0.052)
  }
  b.add(gem, gold, 0, 0.041, 0, 0.092, 0.072, 0.344)
  return b.finish()
}
// Fine flecks of gilt fly off the spring tips. Their shafts soften against
// the floor and figures, leaving the gap above the next lane clear.
function resonance(group, pipe, atlas) {
  const u = {
    zBuffer: pipe.depth,
    pixels: pipe.size,
    noiseMap: { value: atlas },
    age: { value: 0 },
    power: { value: 0 },
  }
  const obj = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 st;uniform float age;
    void main(){
      st=uv;
      vec3 p=position;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
      fragmentShader: `${depthGLSL}
      uniform float age,power;
      uniform sampler2D noiseMap;
      varying vec2 st;
      void main(){
        float z=clearance();
        if(z<0.)discard;
        vec2 v=abs(2.*st-1.);
        float n=texture2D(noiseMap,vec2(st.x*.46,st.y*.37-age*1.13)).x;
        float r=v.x+v.y+.1*n;
        float rim=1.-smoothstep(.03,.21,z);
        vec3 c=mix(vec3(4.5,2.7,1.31),vec3(1.32,.25,.044),smoothstep(.45,1.,r));
        gl_FragColor=vec4(c+rim,smoothstep(.0,.067,z)*power*(1.-smoothstep(.65,1.,r)));
      }`,
    }),
    256,
  )
  obj.material.forceSinglePass = true
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
  obj.frustumCulled = false
  group.add(obj)
  return obj
}

export function waltz(solid, mist, pipe, atlas) {
  const frame = new T.Group(),
    mat = lacquer(),
    u = mat.uniforms
  const key = new T.Mesh(windingKey(), mat),
    barrel = new T.Mesh(cylinder(), mat)
  const teeth = new T.InstancedMesh(tine(), mat, 36)
  teeth.name = 'Music box • brass tongues'
  teeth.instanceMatrix.setUsage(T.DynamicDrawUsage)
  teeth.frustumCulled = false
  const sound = resonance(mist, pipe, atlas),
    su = sound.material.uniforms
  const barbs = new T.InstancedMesh(quill(false), mat, 192)
  barbs.name = 'Music box • sprung quills'
  barbs.frustumCulled = false
  barbs.instanceMatrix.setUsage(T.DynamicDrawUsage)
  frame.add(barrel, teeth, barbs)
  solid.add(frame, key)
  const tmp = new T.Object3D()
  return (a, f, boss, reduced) => {
    sound.visible = false
    if (a?.id !== 'waltz') return
    const t = a.t,
      i = min(3, a.fired),
      prev = max(0, a.fired - 1)
    const last = t - a.beats[prev],
      j = last >= 0 && last < 0.29 ? prev : i
    const d = t - a.beats[j]
    const spin = s(2.74, 3.46, t) * a.side * PI * 0.5
    const yaw = combAngle(a, j),
      cx = a.x - f.ox,
      cz = a.z - f.oz
    const fade = gate(t, 0.31, 1.04, 5.32, 6.07)
    let wind = 0
    for (let h = 0; h < 4; h++) {
      const age = t - a.beats[h]
      wind += s(-0.73, -0.21, age) * 0.64 + s(-0.09, 0.04, age) * 0.36
    }
    const pulse = accent(a)
    u.hour.value = t
    u.eclipse.value = -1
    u.force.value = pulse
    u.player.value.set(f.x - f.ox, 1.02, f.z - f.oz)
    frame.visible = true
    frame.position.set(cx, 0, cz)
    frame.rotation.y = a.yaw + spin
    barrel.position.set(0, -1.19 + 1.86 * fade, -2.26)
    barrel.rotation.x = wind * PI * 0.5
    const flight = s(0.53, 1.23, t)
    key.visible = t < 5.91
    key.position.set(boss.left.x, boss.left.y + 0.24, boss.left.z)
    key.position.lerp(
      tmp.position.set(-sin(frame.rotation.y) * 2.26, 2.24, -cos(frame.rotation.y) * 2.26),
      flight,
    )
    key.position.y += 1.37 * sin(PI * flight)
    key.rotation.set(0, a.yaw + spin + PI * wind, -0.16 * cos(wind * PI), 'YXZ')
    key.scale.setScalar((0.14 + 0.79 * flight) * gate(t, 0, 0.31, 5.13, 5.88))
    const snap = gate(d, -0.111, 0.012, 0.052, 0.28)
    const prep = gate(d, -0.88, -0.28, -0.124, -0.026)
    const ring = gate(d, -0.061, 0.019, 0.117, 0.29)
    const turn = gate(t, 2.75, 3.09, 3.12, 3.52)
    const shrink = 1 - s(0.061, 0.29, d)
    const build = s(-0.88, -0.27, d)
    let count = 0,
      shimmer = 0,
      springs = 0
    barbs.rotation.y = teeth.rotation.y = yaw - frame.rotation.y
    sound.rotation.y = yaw
    sound.position.copy(frame.position)
    const right = a.x * cos(yaw) - a.z * sin(yaw)
    const offset = a.x * sin(yaw) + a.z * cos(yaw)
    // Clip both ends of every blade to the circular court. The warning is
    // infinite in court space but the mechanism never pierces the balustrade.
    for (let r = -5; r <= 5; r++) {
      const u = r * pitch + combOffset(j)
      for (let h = -1; h <= 1; h++) {
        const lateral = u + h * toothWidth * 0.65
        const len = sqrt(max(0, 13.41 ** 2 - (lateral + right) ** 2))
        if (len < 0.4) continue
        const y =
          0.037 +
          0.042 * prep +
          snap * (0.16 + 0.04 * cos(h * 3)) +
          (d > 0 ? 0.06 * sin(51 * d + h) * exp(-8 * d) : 0)
        tmp.position.set(lateral, y - 1.26 * (1 - build * shrink), -offset)
        tmp.rotation.set(0, 0, h * (0.1 * prep + snap * 0.66))
        tmp.scale.set((0.11 * prep + 0.59 * snap + 0.061) * shrink, 1, 2 * len)
        tmp.updateMatrix()
        teeth.setMatrixAt(count++, tmp.matrix)
        if (h !== 0 && d > -0.68 && d < 0.29) {
          const n = Math.ceil(len / (pipe.touch ? 1.39 : 1.01))
          for (let m = 0; m < n; m++) {
            const f = (m + 0.5) / n,
              w = (f * 2 - 1) * len
            const seed = sin(m * 71 + h * 55 + r * 31)
            const lag = 0.042 * abs(2 * f - 1)
            const kick = gate(d - lag, -0.14, -0.006, 0.064, 0.24)
            const span = gate(d - lag, -0.64, -0.34, 0.09, 0.24)
            const tilt = h * (1.07 - 0.72 * kick + 0.09 * seed)
            tmp.position.set(lateral, 0.016, w - offset)
            tmp.rotation.set(tilt, h * 0.38, h * 0.31 * kick, 'YXZ')
            if (h < 0) tmp.rotateY(PI)
            tmp.scale.set(0.37 * span, (0.93 + 0.18 * seed + 1.61 * kick) * span, 0.49 * span)
            tmp.updateMatrix()
            barbs.setMatrixAt(springs++, tmp.matrix)
            if (ring > 0.001) {
              const age = max(0, d + 0.048 - lag)
              tmp.position.set(
                lateral + age * seed * 4.3,
                0.47 + (6.4 + seed * 4) * age + kick,
                w - offset + h * age * 4.2,
              )
              tmp.rotation.set(h * 0.41, h * 0.86, -seed * 0.62)
              tmp.scale.set(0.083, 0.61 + 0.84 * age, 1)
              tmp.updateMatrix()
              sound.setMatrixAt(shimmer++, tmp.matrix)
            }
          }
        }
      }
    }
    barbs.visible = springs > 0
    barbs.count = springs
    barbs.instanceMatrix.needsUpdate = true
    teeth.visible = turn < 0.97 && build * shrink > 0.03
    teeth.count = count
    teeth.instanceMatrix.needsUpdate = true
    sound.visible = shimmer > 0
    sound.count = shimmer
    su.age.value = d
    su.power.value = ring * (reduced ? 0.45 : 1)
    sound.instanceMatrix.needsUpdate = true
  }
}
