import {
  Vector3 as V,
  Vector4,
  BufferAttribute,
  DynamicDrawUsage,
  InstancedBufferGeometry,
  InstancedBufferAttribute,
} from 'three'
import { smooth as S, clamp } from '../combat.js'
import { plumage } from './pinions.js'
import { splinters, grid, history, wash } from './sumi.js'
import { spatter, pigment, soot, vermilion, foil } from './brush.js'

const { min, max, sin, cos } = Math

// All bristles meet at the edge, then bank apart in the wake. The first
// four make the touch version. Parameters are in multiples of blade gauge.
// [pigment, width, offset, depth, curl, taper point, seed, opacity]
const bristles = [
  [soot, 1.27, -0.08, -0.18, -0.22, 1, 0.21, 0.89],
  [vermilion, 0.98, 0.16, -0.035, 0.14, 0.95, 0.74, 1],
  [vermilion, 0.41, -0.62, 0.19, 0.36, 0.82, 0.36, 0.95],
  [foil, 0.091, 0.23, -0.031, -0.21, 0.89, 0.19, 1],
  [soot, 0.26, -0.81, -0.17, -0.35, 0.76, 0.91, 0.66],
  [vermilion, 0.24, 0.76, -0.35, 0.65, 0.68, 0.61, 0.87],
  [foil, 0.039, -0.67, 0.15, 0.54, 0.71, 0.38, 0.83],
]
// Fit the cutting edge and the flat of the sword to the same short arc.
// The two endpoints stay on their samples. Using fixed Bernstein weights
// smooths turns in seconds without adding any latency at the live edge.
const degree = 8
function kernel(n) {
  const row = [1, 8, 28, 56, 70, 56, 28, 8, 1]
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n
    return row.map((k, j) => k * u ** j * (1 - u) ** (degree - j))
  })
}

const wireVertex = /* glsl */ `
attribute vec4 radialSize, bristle, shape;
attribute vec3 bank, travel;
uniform vec4 stroke; // gauge, clock, weight, flash
uniform float hand;
varying vec3 posVS;
varying vec2 st,pressure;
varying vec4 ink;
void main(){
  float age=uv.x,u=min(1.,age/max(.01,shape.y)),v=2.*uv.y-1.;
  st=vec2(u,v);
  float t=stroke.y,seed=shape.z+.27*hand;
  float wave=sin(6.24*u-4.2*t+seed*6.);
  float taper=(1.-u)*smoothstep(.0,.125,u)*(1.34+.21*wave);
  // Sweep the recorded steel cross-section through space. A tight turn
  // or a thrust towards the lens cannot flip the stroke inside out.
  posVS=(modelViewMatrix*vec4(position,1.)).xyz;
  vec3 blade=mat3(modelViewMatrix)*radialSize.xyz;
  float open=smoothstep(0.,.36,u);
  float x=bristle.z+shape.x*(2.17*u+wave*.52)*open;
  vec3 fin=mat3(modelViewMatrix)*bank;
  float z=bristle.w*(1.+.64*open)+x*.45*wave;
  vec3 crossSection=blade+fin*.45*wave;
  if(bristle.x>1.5){
    // Keep just the foil visible when the blade rolls edge-on. Its
    // centre and depth are still locked to the physical edge history.
    vec3 d=mat3(modelViewMatrix)*travel;
    vec2 projected=d.xy*(-posVS.z)+d.z*posVS.xy;
    crossSection=vec3(-projected.y,projected.x,0.)/max(.0001,length(projected));
  }
  vec3 fold=crossSection*v+fin*.14*(1.-v*v);
  posVS+=(blade*x+fin*z+fold*bristle.y)*stroke.x*taper*radialSize.w;
  gl_Position=projectionMatrix*vec4(posVS,1.);
  float a=stroke.z*(1.-smoothstep(.57,1.,u))*shape.w;
  ink=vec4(bristle.x,seed,t,a);
  pressure=vec2((.63+.62*stroke.w)*(1.-.53*u),.43*u*u+.18*(1.-stroke.z));
}`

export function bladeTrail(group, pipe, atlas, side) {
  const n = pipe.touch ? 24 : 44,
    rows = pipe.touch ? 2 : 4
  const { geo, pos } = grid(n, rows, new InstancedBufferGeometry())
  const radialSize = new BufferAttribute(new Float32Array(pos.count * 4), 4).setUsage(DynamicDrawUsage)
  geo.setAttribute('radialSize', radialSize)
  const travel = new BufferAttribute(new Float32Array(pos.count * 3), 3).setUsage(DynamicDrawUsage)
  geo.setAttribute('travel', travel)
  const bank = new BufferAttribute(new Float32Array(pos.count * 3), 3).setUsage(DynamicDrawUsage)
  geo.setAttribute('bank', bank)
  geo.setAttribute(
    'bristle',
    new InstancedBufferAttribute(new Float32Array(bristles.flatMap((b) => b.slice(0, 4))), 4),
  )
  geo.setAttribute(
    'shape',
    new InstancedBufferAttribute(new Float32Array(bristles.flatMap((b) => b.slice(4))), 4),
  )
  geo.instanceCount = 0
  const stroke = { value: new Vector4() }
  const line = wash(
    group,
    pipe,
    atlas,
    'Gravity Waltz • dive edge ' + side,
    5,
    geo,
    pigment,
    { stroke, hand: { value: side ? 1 : -1 } },
    wireVertex,
  )
  const count = pipe.touch ? 7 : 11
  const chips = splinters(group, pipe, atlas, 'Gravity Waltz • slivers ' + side, count, spatter)
  const fan = plumage(group, pipe, atlas, side)
  const edge = history(96),
    spine = history(96),
    flat = history(96)
  const weights = kernel(n)
  const vectors = () => Array.from({ length: degree + 1 }, () => new V())
  const control = vectors(),
    axes = vectors(),
    normals = vectors()
  const radial = new V(),
    face = new V()
  const head = new V(),
    origin = new V(),
    p = new V(),
    q = new V(),
    dir = new V(),
    axis = new V(),
    toss = new V()
  let last
  function reset() {
    edge.reset()
    spine.reset()
    flat.reset()
    fan.clear()
    line.visible = false
    geo.instanceCount = 0
    chips.clear()
    last = undefined
  }
  return {
    reset,
    draw(g, blade, intensity, life, width, detached, token, ink = false, flash = 0) {
      if (last !== token || intensity <= 0.006) reset()
      if (intensity <= 0.006) return
      last = token
      const f = g.field,
        now = g.time
      origin.set(f?.ox || 0, f?.oy || 0, f?.oz || 0)
      head.copy(blade.edge).lerp(blade.mesh.position, detached).add(origin)
      fan.clear()
      chips.clear()
      line.visible = false
      geo.instanceCount = 0
      const recorded = edge.push(now, head)
      if (!ink && g.action?.id !== 'f' && g.action?.id !== 'dive') {
        fan.sweep(edge, now, recorded, origin, life, intensity, width, g.action?.id === 'e')
        return
      }
      radial.subVectors(blade.mesh.position, blade.edge).normalize()
      face.subVectors(blade.tip, blade.mesh.position).cross(radial).normalize()
      if (!recorded) {
        spine.reset()
        flat.reset()
      }
      spine.push(now, radial)
      flat.push(now, face)
      const span = min(recorded, life * (pipe.reduced ? 0.74 : 1))
      if (!span) return
      for (let j = 0; j <= degree; j++) {
        const at = now - (span * j) / degree
        edge.at(at, control[j]).sub(origin)
        spine.at(at, axes[j])
        flat.at(at, normals[j])
      }
      let length = 0
      for (let i = 0; i <= n; i++) {
        p.set(0, 0, 0)
        radial.set(0, 0, 0)
        face.set(0, 0, 0)
        for (let j = 0; j <= degree; j++) {
          const k = weights[i][j]
          p.addScaledVector(control[j], k)
          radial.addScaledVector(axes[j], k)
          face.addScaledVector(normals[j], k)
        }
        const speed = i ? p.distanceTo(q) : 0
        const pressure = 0.56 + 0.44 * S(0.0, (span * 22) / n, speed)
        length += speed
        q.copy(p)
        for (let j = 0; j <= rows; j++) {
          const k = i * (rows + 1) + j
          pos.setXYZ(k, p.x, p.y, p.z)
          radialSize.setXYZW(k, radial.x, radial.y, radial.z, pressure)
          bank.setXYZ(k, face.x, face.y, face.z)
        }
      }
      if (length < 0.025) return
      for (let i = 0; i <= n; i++) {
        dir
          .fromBufferAttribute(pos, (rows + 1) * min(n, i + 2))
          .sub(p.fromBufferAttribute(pos, (rows + 1) * max(0, i - 2)))
        for (let j = 0; j <= rows; j++) travel.setXYZ(i * (rows + 1) + j, dir.x, dir.y, dir.z)
      }
      pos.needsUpdate = radialSize.needsUpdate = bank.needsUpdate = travel.needsUpdate = true
      line.visible = true
      geo.instanceCount = pipe.touch || pipe.reduced || intensity < 0.21 ? 4 : bristles.length
      const force = clamp(length / (span * 20))
      const heat = pipe.reduced ? 0.32 : ink ? flash : force * 0.82
      const gauge = min(length * 0.29, (ink ? 0.075 + 0.109 * force : 0.061 + 0.083 * force) * width)
      stroke.value.set(
        gauge * (pipe.reduced ? 0.72 : 1),
        g.action?.t ?? recorded,
        intensity * S(0.025, 0.31, length),
        heat,
      )
      if (intensity < 0.22 || pipe.reduced || recorded < 0.018) return
      // Quantise births, not motion. Each sliver peels off at a fixed
      // historic point and carries that point's velocity into free space.
      const duration = life * (ink ? 0.94 : 1.67),
        period = duration / count
      const tick = Math.floor(now / period)
      for (let i = 0; i < count; i++) {
        const at = (tick - i) * period,
          age = now - at,
          u = age / duration
        if (age + 0.009 > recorded) break
        const k = (tick - i) * 2.39996 + side * 1.4
        edge.at(at, p)
        edge.at(at - 0.009, q)
        dir.subVectors(p, q)
        const speed = clamp(dir.length() / 0.25)
        if (speed < 0.22) continue
        dir.normalize()
        toss.set(cos(k), sin(k * 1.7), sin(k)).normalize()
        axis.crossVectors(dir, toss).normalize()
        toss.crossVectors(axis, dir)
        const size = (ink ? 0.56 : 1) * width * speed * (0.68 + 0.32 * cos(3 * k))
        const drift = size * u
        p.sub(origin)
          .addScaledVector(toss, drift * (ink ? 1.08 : 0.61))
          .addScaledVector(dir, drift * 0.35)
        p.y += drift * (0.26 - 0.44 * u)
        q.copy(p)
          .addScaledVector(dir, -size * (0.49 - 0.34 * u))
          .addScaledVector(toss, 0.17 * drift)
        axis.applyAxisAngle(dir, 4 * u).multiplyScalar(size * ((ink ? 0.042 : 0.063) - 0.03 * u))
        chips.add(
          p,
          q,
          axis,
          1.7,
          (0.54 + 0.57 * sin(1.72 * k)) * (1 - 0.43 * u) + 0.23 * heat,
          intensity * (1 - S(0.38, 1, u)) * S(0, 0.085, u),
        )
      }
      chips.draw()
    },
  }
}
