import * as T from 'three'
import { smooth as S } from '../combat.js'
import { rng } from '../mesh.js'
import { grid, splinters, wash } from './sumi.js'
import { pigment, spatter, mist, soot, vermilion, foil } from './brush.js'

// Cubic brush paths in outward, up, forward metres from the chest.
// First paint the pooling shadow, then fork the red and cross it with
// short pulls of gold. The upper hooks turn back into the open paper.
// [pigment, half-width, delay, P0, P1, P2, P3]
const strokes = [
  [soot, 0.61, 0.018, [1.84, -0.95, 0.12], [3.75, 0.05, 0.45], [3.26, 1.26, 0.64], [2.71, 2.29, 0.3]],
  [soot, 0.19, 0.034, [2.03, -0.72, 0.32], [3.19, 0.44, 0.27], [2.23, 0.57, 0.86], [2.12, 1.39, 1.12]],
  [soot, 0.18, 0.02, [2.91, 0.52, 0.36], [2.24, 1.03, 0.45], [2.44, 1.73, 0.8], [2.1, 1.79, 0.25]],
  [soot, 0.094, 0.045, [2.89, 0.25, 0.38], [3.85, 1.57, 0.13], [2.32, 1.69, 0.73], [2.68, 2.52, 0.63]],
  [
    vermilion,
    0.42,
    0.006,
    [1.79, -0.96, 0.01],
    [3.92, 0.19, -0.39],
    [3.13, 1.48, 0.07],
    [2.69, 2.28, 0.27],
  ],
  [
    vermilion,
    0.216,
    0.031,
    [2.22, -0.61, -0.13],
    [3.34, 0.59, -0.17],
    [2.2, 0.62, 0.1],
    [2.39, 1.69, 0.5],
  ],
  [
    vermilion,
    0.137,
    0.049,
    [2.91, 0.44, -0.16],
    [2.36, 0.96, 0.03],
    [2.94, 1.34, 0.24],
    [2.35, 2.04, 0.39],
  ],
  [
    vermilion,
    0.111,
    0.022,
    [2.52, -0.35, -0.21],
    [3.1, -0.06, -0.52],
    [3.93, 0.66, -0.14],
    [3.2, 1.32, 0.24],
  ],
  [foil, 0.046, 0, [1.76, -0.98, -0.01], [3.86, 0.24, -0.32], [3.24, 1.33, -0.16], [2.73, 2.24, 0.21]],
  [foil, 0.023, 0.028, [2.41, -0.59, 0.09], [3.03, 0.32, -0.33], [2.17, 0.86, -0.22], [2.4, 1.68, 0.53]],
  [foil, 0.017, 0.043, [2.86, -0.16, 0.15], [3.55, 0.29, -0.62], [3.61, 0.88, -0.03], [3.53, 0.99, 0.11]],
  [foil, 0.012, 0.064, [1.88, -0.82, 0.01], [3.42, -0.16, -0.08], [4.12, 0.83, 0.16], [3.07, 1.78, 0.24]],
]
// Touch and reduced motion keep two shadows, three red hooks and one glint.
const compact = [0, 1, 4, 5, 7, 8]

const vertex = /* glsl */ `
attribute vec4 startWidth, lowerKind, upperSeed, tipAge, facingAlpha;
attribute vec2 heatLoss;
varying vec2 st,pressure;
varying vec3 posVS;
varying vec4 ink;
void main(){
  float u=uv.x,v=2.*uv.y-1.;
  st=vec2(u,v);
  ink=vec4(lowerKind.w,upperSeed.w,tipAge.w,facingAlpha.w);
  pressure=heatLoss;
  vec3 a=mix(startWidth.xyz,lowerKind.xyz,u);
  vec3 b=mix(lowerKind.xyz,upperSeed.xyz,u);
  vec3 c=mix(upperSeed.xyz,tipAge.xyz,u);
  vec3 lo=mix(a,b,u),hi=mix(b,c,u);
  vec3 dir=normalize(hi-lo+vec3(1.e-5));
  vec3 side=normalize(cross(dir,facingAlpha.xyz)+vec3(1.e-5));
  vec3 normal=cross(side,dir);
  float s=max(0.,sin(3.141593*u));
  float wave=sin(6.28*u+4.2*ink.y-ink.z*8.);
  float width=startWidth.w*s*(1.32-.67*u+.17*wave);
  float twist=.47*wave+.16;
  vec3 p=mix(lo,hi,u)+width*(side*v+normal*(v*twist+.34*(v*v-1.)));
  posVS=(modelViewMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
}`

export function rushStrokes(group, pipe, atlas) {
  const { geo } = grid(pipe.touch ? 32 : 56, pipe.touch ? 2 : 4, new T.InstancedBufferGeometry())
  // Up to two complete fans, three simultaneous passing cuts and the X.
  const capacity = 2 * (strokes.length + 1) + 5 * 3
  const attrs = []
  function buffer(name, size = 4) {
    const attr = new T.InstancedBufferAttribute(new Float32Array(capacity * size), size).setUsage(
      T.DynamicDrawUsage,
    )
    geo.setAttribute(name, attr)
    attrs.push(attr)
    return attr
  }
  const roots = buffer('startWidth'),
    lows = buffer('lowerKind'),
    highs = buffer('upperSeed'),
    tips = buffer('tipAge'),
    planes = buffer('facingAlpha'),
    energy = buffer('heatLoss', 2)
  const mesh = wash(group, pipe, atlas, 'Blood Moon • split brush', 4, geo, pigment, {}, vertex)
  const path = Array.from({ length: 4 }, () => new T.Vector3())
  const normal = new T.Vector3()
  function add(axis, kind, width, seed, age, heat, dry, opacity) {
    if (opacity < 0.006 || width < 0.001 || dry >= 1) return
    const i = geo.instanceCount++
    const a = path[0],
      b = path[1],
      c = path[2],
      d = path[3]
    roots.setXYZW(i, a.x, a.y, a.z, width)
    lows.setXYZW(i, b.x, b.y, b.z, kind)
    highs.setXYZW(i, c.x, c.y, c.z, seed)
    tips.setXYZW(i, d.x, d.y, d.z, age)
    planes.setXYZW(i, axis.x, axis.y, axis.z, opacity)
    energy.setXY(i, heat, dry)
  }
  // Beads leave the outer lip higher as the hands open. Sample the same
  // moving cubic then fan out along the local tangent, with a late fall.
  const count = pipe.touch ? 23 : 61
  const spray = splinters(group, pipe, atlas, 'Blood Moon • ink spray', 2 * count, spatter)
  const random = rng(91573)
  const beads = Array.from({ length: 2 * count }, (_, i) => ({
    u: 0.05 + 0.81 * random(),
    spread: 0.25 + random(),
    z: random() - 0.5,
    life: 0.16 + random() * 0.32,
    size: 0.33 + random() ** 2,
    dye: i % 7 === 0 ? 1.11 : random() * 0.83,
  }))
  const root = new T.Vector3(),
    tip = new T.Vector3(),
    across = new T.Vector3()
  const lo = new T.Vector3(),
    hi = new T.Vector3(),
    dir = new T.Vector3()
  function shed(forward, sign, t, motion) {
    const n = pipe.reduced ? 8 : count
    for (let i = 0; i < n; i++) {
      const k = beads[i + (sign > 0 ? count : 0)]
      const u = k.u,
        v = 1 - u
      const f = (t - 0.098 - 0.155 * u - 0.054 * k.z) / k.life
      if (f <= 0 || f >= 1) continue
      lo.copy(path[0])
        .multiplyScalar(v * v)
        .addScaledVector(path[1], 2 * u * v)
        .addScaledVector(path[2], u * u)
      hi.copy(path[1])
        .multiplyScalar(v * v)
        .addScaledVector(path[2], 2 * u * v)
        .addScaledVector(path[3], u * u)
      dir.subVectors(hi, lo).normalize()
      const side = i % 4 === 0 ? -1 : 1
      across.crossVectors(dir, normal).normalize()
      const fly = motion * (1 - (1 - f) ** 2)
      const h = (0.052 + 0.94 * fly) * k.spread * side
      root
        .copy(lo)
        .lerp(hi, u)
        .addScaledVector(across, h)
        .addScaledVector(dir, 0.63 * fly)
        .addScaledVector(forward, k.z * (0.54 + 0.88 * fly))
      root.y -= 1.28 * f * f
      const size = k.size * (1 - 0.72 * f)
      tip
        .copy(root)
        .addScaledVector(dir, size * (0.061 + 0.29 * (1 - f) * (1 - u)))
        .addScaledVector(across, size * 0.12 * h)
      tip.y -= 0.18 * size * f
      across.applyAxisAngle(dir, 2.7 * k.z + 3.8 * f).multiplyScalar(0.038 * size)
      spray.add(root, tip, across, k.z * 3.2, k.dye, S(0, 0.115, f) * (1 - S(0.43, 1, f)))
    }
  }
  function open(pivot, right, forward, edge, sign, age, motion) {
    if (age <= 0.038 || age > 0.78) return
    const small = pipe.touch || pipe.reduced
    const count = small ? compact.length : strokes.length
    normal.copy(forward).multiplyScalar(sign)
    for (let i = 0; i < count; i++) {
      const j = small ? compact[i] : i
      const row = strokes[j],
        kind = row[0]
      const t = age - row[2] - (sign > 0 ? 0.009 : 0)
      if (t <= 0.038) continue
      const seed = 0.137 * j + (sign > 0 ? 0.71 : 0)
      const peel = S(0.216, 0.564, t)
      const dry = S(0.238 + (kind === soot ? 0.053 : 0), 0.53, t)
      const flash = S(0.117, 0.147, t) * (1 - S(0.168, 0.209, t))
      const heat = (0.32 + 0.48 * S(0.086, 0.19, t) + 0.44 * flash) * (1 - S(0.216, 0.433, t)) * motion
      for (let k = 0; k < 4; k++) {
        const v = row[3 + k]
        // The heel sweeps out before the point unfurls. During the decay,
        // lift it up and out while the tips roll back in different planes.
        const out = S(0.036 + 0.007 * k, 0.226 + 0.018 * k, t)
        const flick = motion * Math.sin(seed * 17 + k * 1.9 + t * 10)
        const x = 0.94 * v[0] + (0.58 - 0.26 * k + 0.37 * flick) * peel + 0.068 * flick
        const y = 0.88 * v[1] - 0.097 + peel * (0.51 + 0.39 * flick) + (0.063 * sign * k) / 3
        const p = path[k]
        p.copy(pivot)
          .addScaledVector(right, x * sign)
          .addScaledVector(forward, v[2] + 0.42 * flick * peel)
        p.y += y
        p.lerp(edge, 1 - out)
      }
      if (j === 4) shed(forward, sign, t, motion)
      const weight = S(0.045, 0.143, t) * (1 - S(0.308, 0.538, t))
      if (j === 0 && !small)
        add(normal, mist, 1.07 * S(0.06, 0.26, t), seed + 0.17, t, heat, dry * 0.71, 0.75 * weight)
      add(normal, kind, row[1] * S(0.038, 0.218, t) * (1 - 0.39 * peel), seed, t, heat, dry, weight)
    }
  }
  // The pass and recast have a much straighter spine than the opening.
  // Split the cut across its real plane; leave the two ends pinned.
  function slash(a, b, c, axis, width, age, heat, alpha) {
    path[0].copy(a)
    path[3].copy(c)
    for (let k = 0; k < 3; k++) {
      const push = (1 - k) * width
      path[1]
        .copy(a)
        .lerp(b, 0.667)
        .addScaledVector(axis, push * 0.61)
      path[2]
        .copy(c)
        .lerp(b, 0.667)
        .addScaledVector(axis, -push * 0.82)
      path[1].y += push * 1.52
      path[2].y -= push * 0.48
      add(
        axis,
        k,
        width * (k === soot ? 1.59 : k === vermilion ? 1 : 0.25),
        0.47 * k,
        age,
        heat,
        S(0.046, 0.218, age),
        alpha,
      )
    }
  }
  function clear() {
    spray.clear()
    geo.instanceCount = 0
    mesh.visible = false
  }
  function draw() {
    spray.draw()
    mesh.visible = geo.instanceCount > 0
    if (mesh.visible) for (const attr of attrs) attr.needsUpdate = true
  }
  clear()
  return { open, slash, draw, clear }
}
