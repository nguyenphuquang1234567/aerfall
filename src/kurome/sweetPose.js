import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface, V, TAU, mesh } from '../mesh'
import { smooth, clamp } from '../combat'
import { bite, duration, finish, recoilStep, skid } from './sweet.js'
const { sin, cos, PI, abs, max, min, sqrt, exp } = Math

// Wrist roll is independent of the chest. The point crosses the front of
// the target once per cut. Changing the pitch here changes the actual steel.
export const edgeKeys = [
  [0.12, -1.3, -0.47],
  [0.58, -1.75, -0.86],
  [1.47, -1.74, -0.89],
  [1.86, -1.69, -0.79],
  [1.998, -1.13, -0.76],
  [2.17, -2.68, -0.19],
  [2.47, -2.96, 0.19],
  [2.58, -1.64, 0.01],
  [2.68, 0, -0.06],
  [2.808, 1.82, 0.16],
  [2.966, 2.14, 0.43],
  [3.121, 1.7, 0.31],
  [3.22, 0, -0.09],
  [3.323, -1.82, -0.34],
  [3.46, -1.88, 0.82],
  [3.551, -1.48, 1.17],
  [3.68, 0, -0.29],
  [3.786, 1.35, -0.47],
  [3.9, -0.26, 0.06],
  [3.976, -0.12, -0.03],
  [4.075, 0, 0.012],
  [4.131, 0.06, 0.03],
  [4.219, -1.44, -0.54],
  [4.311, -1.56, -0.58],
  [4.41, 0, 0.21],
  [4.49, 1.42, 1.05],
  [4.554, 1.96, 0.42],
  [4.622, 1.43, 0.01],
  [4.71, 0, -0.12],
  [4.807, -2.23, -0.38],
  [4.934, -2.57, -0.12],
  [5.095, -1.79, -0.44],
  [5.225, -1.67, -0.34],
  [5.32, -2.37, 0.13],
  [5.413, -1.27, 0.71],
  [5.495, -0.926, 0.881],
  [5.539, -0.706, 0.34],
  [finish, 0, -0.15],
  [5.642, 1.014, -0.91],
  [5.755, 1.76, -0.96],
  [5.962, 2.18, -0.94],
  [6.135, 1.19, -0.53],
  [6.32, -0.32, -0.94],
  [6.9, -0.49, -1.01],
  [7.15, -0.58, -0.91],
  [7.52, -1.15, -0.63],
  [7.79, -1.29, -0.49],
]

export function phrases(P, idle) {
  const soft = [0.24, -1, 0.08, 0.36, -0.91, 0.31],
    rest = [0.44, -0.87, 0.14, 0.18, -0.27, 0.96],
    guard = [0.58, -0.6, 0.28, -0.69, 0.12, 0.82],
    fly = [0.92, 0.12, -0.71, 0.64, -0.23, -0.86],
    point = [0.22, -0.15, 0.95, -0.33, 0.24, 0.91],
    back = [0.94, -0.24, -0.46, 0.82, 0.18, 0.38],
    cross = [-0.16, -0.24, 0.93, -0.77, 0.14, 0.74],
    high = [0.61, 0.53, 0.22, 0.39, 0.96, 0.03],
    slack = [0.33, -0.9, -0.23, 0.14, -0.7, 0.61]
  return [
    [0, idle],
    [0.25, P(0.02, 0.09, -0.071, 0.02, rest, soft, -0.34, 0.08)],
    [0.43, P(0.029, 0.16, 0.012, -0.06, rest, soft, -0.43, 0.17)],
    [0.839, P(0.019, 0.019, -0.06, 0.012, guard, soft, -0.51, -0.063)],
    [1.04, P(0.015, -0.042, -0.035, 0.034, guard, soft, -0.47, -0.065)],
    [bite, P(0.022, -0.022, 0.022, 0.028, guard, soft, -0.44, 0.039)],
    [1.36, P(0.025, -0.13, -0.083, 0.065, rest, soft, -0.49, -0.11)],
    [1.59, P(0.026, -0.17, -0.071, 0.069, soft, soft, -0.55, -0.084)],
    [1.71, P(0.031, -0.19, 0.025, 0.017, rest, slack, -0.39, 0.189)],
    [1.819, P(0.047, -0.237, 0.097, 0.015, rest, slack, -0.18, -0.106)],
    [1.947, P(0.124, -0.62, 0.29, 0.07, guard, slack, 0.27, 0.135)],
    [2.186, P(0.329, -1.09, 0.748, 0.19, point, back, 0.51, -0.177)],
    [2.275, P(0.363, -1.13, 0.83, 0.209, point, back, 0.49, -0.214)],
    // Draw low off the rear heel and check the follow-through high.
    [2.49, P(0.242, -1.155, 0.736, 0.19, point, [0.71, 0.03, -0.83, 0.95, 0.15, 0.07], 0.15, -0.149)],
    [2.68, P(0.163, 0.17, 0.317, -0.08, fly, [0.14, -0.31, 0.95, -0.42, 0.01, 0.94], -0.08, -0.126)],
    [2.818, P(0.213, 1.07, 0.25, -0.161, soft, cross, -0.3, -0.018)],
    [2.995, P(0.129, 1.23, 0.034, -0.211, fly, [-0.21, 0.2, 0.96, -0.59, 0.44, 0.8], -0.49, -0.11)],
    // Roll the knuckles over. Change lead foot on the reverse.
    [3.12, P(0.155, 0.99, 0.237, -0.16, fly, [-0.18, 0.08, 0.96, -0.77, 0.29, 0.65], -0.28, -0.07)],
    [3.22, P(0.207, -0.23, 0.363, 0.106, back, [0.13, -0.22, 0.98, 0.54, -0.23, 0.79], 0.25, -0.13)],
    [3.338, P(0.248, -1.06, 0.53, 0.18, point, [0.95, -0.38, 0.02, 0.76, -0.58, 0.32], 0.31, -0.099)],
    // High diagonal. Retract to the ribs before driving the point.
    [3.506, P(0.035, -1.01, -0.196, 0.14, guard, high, 0.87, 0.05)],
    [3.582, P(0.045, -0.715, -0.105, 0.057, rest, high, 0.77, 0.07)],
    [3.68, P(0.21, 0.28, 0.398, -0.211, fly, [0.21, -0.11, 0.99, -0.61, -0.4, 0.78], -0.41, -0.19)],
    [3.782, P(0.31, 0.814, 0.571, -0.198, fly, [-0.13, -0.6, 0.69, -0.61, -0.31, 0.83], -0.72, -0.136)],
    [3.935, P(0.245, -0.67, 0.355, 0.166, guard, [0.51, -0.68, -0.59, -0.78, 0.04, 0.76], -0.3, -0.107)],
    [4.075, P(0.251, 0.35, 0.552, -0.073, fly, [0.22, 0.12, 1, 0.12, 0.17, 1], -0.15, -0.228)],
    [4.137, P(0.262, 0.475, 0.63, -0.072, fly, [0.14, 0.04, 0.99, 0.14, 0.2, 0.98], -0.19, -0.185)],
    // Gather below the elbow, rise across the body, turn through on the toe.
    [
      4.269,
      P(0.356, -1.017, 0.678, 0.222, point, [0.77, -0.68, -0.18, 0.87, -0.27, 0.28], -0.69, -0.111),
    ],
    [4.41, P(0.134, 0.151, 0.19, 0.04, fly, [0.41, -0.38, 0.87, -0.64, 0.3, 0.72], 0.38, -0.07)],
    [4.515, P(0.044, 1.13, -0.16, -0.21, soft, [0.16, 0.69, 0.62, -0.42, 0.77, 0.47], 0.84, -0.055)],
    [4.609, P(0.142, 0.88, 0.23, -0.25, guard, cross, 0.148, -0.1)],
    [4.71, P(0.209, -0.173, 0.373, 0.12, back, [0.03, -0.26, 0.93, 0.54, -0.18, 0.83], 0.014, -0.097)],
    [4.832, P(0.35, -1.191, 0.866, 0.327, point, back, -0.46, -0.061)],
    // Recoil on the balls of the feet. The sword arm hangs for a beat,
    // then the elbow leads the point up and over the shoulder.
    [4.963, P(0.047, -0.77, 0.14, -0.18, fly, back, -0.21, -0.07)],
    [5.108, P(0.307, -0.77, 0.68, 0.29, point, [0.57, -0.53, -0.53, 0.61, -0.67, 0.23], -0.51, 0.14)],
    [5.231, P(0.417, -1.08, 0.83, 0.24, point, [0.63, -0.49, -0.39, 0.66, -0.52, 0.08], -0.56, -0.18)],
    [5.302, P(0.146, -1.12, 0.47, 0.16, guard, back, 0.26, -0.18)],
    [5.419, P(0.023, -0.728, -0.23, 0.27, [0.46, -0.62, 0.75, -0.54, -0.3, 0.88], high, 0.81, 0.18)],
    [5.492, P(0.054, -0.57, -0.175, 0.32, point, [0.85, 0.56, 0.32, 0.59, 0.82, 0.23], 0.89, 0.21)],
    [5.535, P(0.096, -0.642, 0.155, 0.21, fly, [0.51, 0.57, 0.71, 0.29, 0.31, 0.93], 0.52, 0.019)],
    [finish, P(0.183, 0.19, 0.456, -0.165, fly, [0.16, -0.19, 0.97, -0.46, -0.01, 0.91], -0.08, -0.133)],
    // Cut down across the front knee, then skid on the outside edge of
    // the boot. Let the sword and free sleeve trail behind the hips.
    [5.655, P(0.423, 1.044, 0.948, -0.423, fly, [-0.24, -0.43, 0.89, -0.71, -0.19, 0.69], -0.72, -0.318)],
    [5.811, P(0.362, 1.425, 0.78, -0.36, fly, [-0.23, -0.55, 0.85, -0.72, -0.38, 0.64], -0.91, -0.38)],
    [5.96, P(0.39, 1.26, 0.95, -0.24, fly, guard, -0.79, 0.014)],
    // Catch the trembling forearm and recover in two uneven breaths.
    [6.124, P(0.28, 0.34, 0.68, 0.07, rest, slack, -0.29, 0.39)],
    [6.377, P(0.311, 0.16, 0.72, 0.16, guard, rest, -0.4, 0.41)],
    [6.62, P(0.267, 0.107, 0.59, 0.102, guard, rest, -0.43, 0.29)],
    [6.863, P(0.29, 0.168, 0.669, 0.124, guard, rest, -0.467, 0.323)],
    [7.156, P(0.206, 0.09, 0.411, 0.08, guard, rest, -0.4, 0.031)],
    [7.41, P(0.128, -0.07, 0.21, 0.008, rest, slack, -0.223, -0.048)],
    [duration, idle],
  ]
}

export function tremor(t) {
  return (
    (smooth(1.68, 1.87, t) -
      smooth(1.92, 2.14, t) +
      1.6 * (smooth(4.81, 4.96, t) - smooth(5.17, 5.31, t)) +
      0.71 * (smooth(5.84, 6.07, t) - smooth(6.42, 7.46, t))) *
    (sin(87 * t) + 0.48 * sin(124 * t))
  )
}
const tap = (d) => (d < 0 ? 0 : exp(-d * 15))
export function pulse(t) {
  return tap(t - 1.69) + tap(t - 2.037) + tap(t - 2.29) + tap(t - 4.971)
}

// Place the sole at a fixed point in the arena on either side of a step.
// Only the unloaded foot interpolates. For the final skid both anchors
// translate with the pelvis, then unload separately as she stands up.
export function steps(a, f, t, s, foot) {
  let j = a.marks.length - 1
  while (j >= 0 && t < a.marks[j].launch - 0.09) j--
  if (j < 0) return
  const p = a.marks[j],
    trail = s === (j % 2 ? 1 : -1)
  const start = p.launch + (trail ? 0.023 : -0.09)
  const end = p.time + (trail ? 0.064 : -0.022)
  const stride = smooth(start, end, t)
  const flight = sin(PI * stride)
  const x = s * 0.207,
    z = trail ? -0.22 : 0.247
  const oldX = j ? x : s * 0.177,
    oldZ = j ? (trail ? 0.247 : -0.22) : s * 0.124
  const c = cos(p.heading),
    d = sin(p.heading)
  const takeX = p.fromX + oldX * c + oldZ * d
  const takeZ = p.fromZ - oldX * d + oldZ * c
  const landX = p.x + x * p.c + z * p.s
  const landZ = p.z - x * p.s + z * p.c
  const slip = j === 6 ? skid(t - p.time) : 0
  const back = j === 5 ? recoilStep(t) : 0
  const dx =
    takeX +
    (landX - takeX) * stride -
    f.ox +
    (back ? (p.springX - p.x) * back : 0) +
    slip * (p.slideX || 0)
  const dz =
    takeZ +
    (landZ - takeZ) * stride -
    f.oz +
    (back ? (p.springZ - p.z) * back : 0) +
    slip * (p.slideZ || 0)
  const unwind = smooth(s > 0 ? 6.89 : 7.21, s > 0 ? 7.23 : 7.55, t)
  const reach = min(1, 0.415 / max(0.001, Math.hypot(dx, dz)))
  const right = dx * cos(f.yaw) - dz * sin(f.yaw),
    forward = dx * sin(f.yaw) + dz * cos(f.yaw)
  const weight = smooth(2.13, 2.173, t) * (1 - unwind)
  // Gather during the pivot so the knees pass without crossing through one another.
  const gather = j === 5 ? sin(PI * smooth(4.441, 4.738, t)) : 0
  foot.x += (s * max(0.105, s * right * reach) - foot.x) * weight
  foot.z += ((1 - 0.68 * gather) * forward * reach - foot.z) * weight
  if (j === 6) {
    const knee = sin(PI * smooth(p.launch, p.time, t))
    foot.y += knee * (trail ? 0.057 : 0.325)
    foot.z += knee * (trail ? -0.31 : 0.29)
  }
  foot.y += flight * (trail ? (j === 5 ? 0.288 : 0.195) : 0.119) + 0.062 * sin(PI * unwind)
}

// The baked portrait has no jaw bone. Paint only the original lip patch,
// in rest space, with a moving lower lip and an asymmetric corner.
export const expression = `
// The two iris islands in the original 2048 atlas have different
// rotations. Preserve the painted shadows and catchlights on both.
if(sweet.w>0. && restPoint.z>.071 && restPoint.y>.84 && abs(restPoint.x)<.064){
  vec2 texel=vMapUv*2048.;
  vec2 iris=restPoint.x<0.?(texel-vec2(16.,1386.))/vec2(14.,13.):
                            (texel-vec2(1013.,1737.))/vec2(14.5,14.);
  float mask=1.-smoothstep(.74,1.02,length(iris));
  float value=dot(diffuseColor.rgb,vec3(.28,.61,.11));
  float glint=1.-smoothstep(.43,.73,value);
  float spark=1.-smoothstep(.019,.064,abs(iris.x+.21)*abs(iris.y+.13));
  diffuseColor.rgb+=vec3(2.31,.56,.083)*mask*spark*smoothstep(.64,1.36,sweet.w);
  float shade=smoothstep(.847,.885,restPoint.y);
  diffuseColor.rgb*=1.-vec3(.22,.44,.37)*min(sweet.w,1.)*shade;
  diffuseColor.rgb+=vec3(.67,.009,.018)*glint*mask*sweet.w*(.28+value*2.1);
}
if(sweet.x>0. && restPoint.z>.087 && abs(restPoint.x)<.018 && abs(restPoint.y-.8396)<.009){
  vec2 lip=(restPoint.xy-vec2(-.00025,.83955))*1000.;
  float width=6.6+sweet.y*2.3+sweet.z*1.2;
  float x=lip.x/width;
  float edge=1.-smoothstep(.8,1.05,abs(x));
  float curve=sweet.y*(x*x*2.05+.42*x)-.31;
  float opening=sweet.z*max(0.,1.-x*x);
  float dist=abs(lip.y-curve+opening*1.76);
  float ink=1.-smoothstep(.23+opening*2.18,.85+opening*2.18,dist);
  vec3 skin=vec3(.978,.837,.841);
  vec3 shade=mix(vec3(.086,.018,.041),vec3(.49,.097,.126),smoothstep(.5,2.8,curve-lip.y)*sweet.z);
  float blend=(1.-smoothstep(8.9,12.,abs(lip.x)))*(1.-smoothstep(4.6,7.3,abs(lip.y)));
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(skin,shade,ink*edge),sweet.x*blend);
}
`
export function expressionAt(u, t) {
  const speaking = t < 1.07 || (t >= 6.75 && t < 7.72)
  const smile =
    smooth(0.06, 0.43, t) - smooth(1.55, 1.94, t) + 0.41 * (smooth(4.82, 5.09, t) - smooth(5.13, 5.31, t))
  const mouth =
    (speaking ? 0.43 * (0.5 + 0.5 * sin(t * 34)) : 0) +
    0.97 * (smooth(1.032, 1.106, t) - smooth(bite, bite + 0.092, t)) +
    0.11 * abs(sin((t - 1.22) * 30)) * (smooth(1.21, 1.28, t) - smooth(1.52, 1.63, t)) +
    0.56 * (smooth(5.9, 6.16, t) - smooth(6.55, 6.74, t))
  const pressure = smooth(1.62, 1.73, t) - smooth(5.74, 6.31, t)
  const gathered = smooth(4.989, 5.32, t) - smooth(5.464, 5.58, t)
  u.set(
    smooth(0, 0.12, t) - smooth(7.65, duration, t),
    smile,
    mouth,
    pulse(t) + pressure * 0.48 + gathered * 0.84,
  )
}

// Small fluted sandwich biscuit. The chocolate seam, shortbread scallops,
// toasted flecks and the pouch are each baked into indexed vertex colours.
function provisions(parent) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const parts = []
  const colors = new Map()
  function tint(c) {
    if (!colors.has(c)) colors.set(c, new T.Color(c))
    return colors.get(c)
  }
  function strip(rows, n, fn) {
    parts.push(surface(rows, n, (u, v, i, j) => fn(u, v * TAU, i, j)))
  }
  for (const sign of [-1, 1]) {
    const radius = [0, 0.71, 0.89, 1, 1, 0.87, 0]
    const height = [0.0096, 0.0096, 0.0092, 0.0071, 0.0036, 0.0022, 0.0022]
    strip(6, 96, (u, a, i) => {
      const r = 0.029 * radius[i] * (1 + 0.041 * cos(a * 16))
      return [
        r * cos(a),
        r * sin(a),
        height[i] * sign * 0.8,
        tint([0xffce7a, 0xf4ae51, 0xffda84, 0xdc8637, 0x9a471e, 0x762e1b, 0x4a1e18][i]),
      ]
    })
    for (let j = 0; j < 8; j++) {
      const r = j ? 0.0165 : 0,
        b = (j * TAU) / 7
      strip(4, 8, (u, a) => {
        const w = 0.0031 * sin(u * PI)
        return [
          r * cos(b) + cos(a) * w,
          r * sin(b) + sin(a) * w,
          sign * (0.00736 - 0.00132 * cos(PI * u)),
          tint(j ? 0x713215 : 0x9d4c1e),
        ]
      })
    }
  }
  strip(1, 48, (u, a) => [0.026 * cos(a), 0.026 * sin(a), 0.006 * (u - 0.5), tint(0x502018)])
  function bake(name) {
    const g = mergeGeometries(parts)
    for (const part of parts) part.dispose()
    parts.length = 0
    const o = mesh(g, mat, parent)
    o.name = name
    return o
  }
  const cookie = bake('Sweet Madness · biscuit')
  const widths = [0.0, 0.059, 0.092, 0.105, 0.084, 0.091, 0.099, 0.099, 0.088, 0.073, 0]
  const heights = [-0.154, -0.154, -0.127, -0.057, -0.033, -0.024, -0.01, 0.002, 0.002, -0.061, -0.093]
  strip(10, 48, (u, a, i) => {
    const r = widths[i] * (1 + 0.034 * cos(9 * a))
    return [
      r * cos(a),
      heights[i] + 0.005 * sin(5 * a),
      0.71 * r * sin(a),
      tint(
        [
          0x261726, 0x502238, 0x923346, 0x872538, 0xefae58, 0x4e2032, 0x7e2239, 0xffd289, 0xe89451,
          0x34162a, 0x160e1a,
        ][i],
      ),
    ]
  })
  for (const side of [-1, 1])
    strip(7, 9, (u, a) => {
      const r = sin(PI * u) * 0.013
      return [
        side * (0.012 + 0.011 * u) + r * cos(a),
        -0.067 - 0.035 * u,
        0.069 + r * sin(a),
        tint(0xfad286),
      ]
    })
  return { cookie, bag: bake('Sweet Madness · pouch') }
}

// The mesh ends at LeftHand. Bake a flexed shape in the glove's bind
// frame once, before skinning. +X runs along the fingers, -Y into the
// palm, +Z toward the thumb. Distal joints turn before proximal joints.
export function biscuitGrip(geometry) {
  const { position } = geometry.attributes
  const delta = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  geometry.setAttribute('pinchOffset', delta)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    if (x < 0.306) continue
    const thumb = smooth(0.31, 0.348, x) * smooth(0.059, 0.065, z)
    if (thumb) {
      delta.setXYZ(i, 0.014 * thumb, 0.002 * thumb, -0.00142 * thumb)
      continue
    }
    if (x < 0.333) continue
    const outer = 1 - smooth(0.0486, 0.0508, z)
    const bend = 0.21 + outer * (0.18 + clamp((0.045 - z) * 52) * 0.28)
    const len = 0.9 + smooth(0.027, 0.044, z) * 0.1
    let X = x,
      Y = y
    for (let k = 2; k >= 0; k--) {
      const px = 0.341 + (k === 2 ? 0.028 : k === 1 ? 0.016 : 0) * len,
        py = 0.783 - k * 0.0015
      const angle = bend * (k === 1 ? 1.22 : k === 2 ? 0.64 : 0.72) * smooth(px - 0.006, px + 0.007, x)
      const dx = X - px,
        dy = Y - py
      X = px + cos(angle) * dx + sin(angle) * dy
      Y = py + cos(angle) * dy - sin(angle) * dx
    }
    delta.setXYZ(i, X - x, Y - y, smooth(0.346, 0.372, x) * (outer ? 0.002 : 0.00018))
  }
}

// Skin bind coordinates measured on public/assets/kurome.glb (1.82 m).
// Solve the wrist backwards from the desired point between thumb and index,
// then parent the biscuit to the solved wrist. A moving/hit head remains the
// target, never the parent of the biscuit.
export function snack(scene, b) {
  const group = new T.Group()
  group.name = 'Sweet Madness · props'
  scene.add(group)
  const { cookie, bag } = provisions(group)
  const socket = new V(),
    pole = new V(),
    centre = new V(),
    lip = new V(),
    hip = new V(),
    tmp = new V()
  const q = new T.Quaternion(),
    r = new T.Quaternion(),
    palm = new T.Quaternion()
  const matrix = new T.Matrix4(),
    along = new V(),
    normal = new V(),
    across = new V()
  const pinch = new V(0.373 * 1.82, 0.77 * 1.82, 0.062 * 1.82 - 0.08).sub(b.LeftHand.start)
  const mouth = new V(-0.00025 * 1.82, 0.83955 * 1.82, 0.0955 * 1.82 - 0.08).sub(b.Head.start)
  const particles = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.0031, 0),
    new T.MeshLambertMaterial({ color: 0xf5b45e }),
    6,
  )
  particles.name = 'Biscuit crumbs'
  particles.frustumCulled = false
  group.add(particles)
  let grip = 0,
    brace = 0,
    t = 0
  function orient(dst, x, y, z, nx, ny, nz) {
    along.set(x, y, z).normalize()
    across.crossVectors(normal.set(nx, ny, nz), along).normalize()
    normal.crossVectors(along, across)
    return dst.setFromRotationMatrix(matrix.makeBasis(along, across, normal))
  }
  function delta(o) {
    return o.getWorldQuaternion(q).multiply(r.copy(o.bind).invert())
  }
  function update(root, time) {
    t = time
    group.visible = t > 0 && t < duration && root.visible
    if (!group.visible) {
      cookie.visible = particles.visible = false
      return
    }
    b.Hips.getWorldPosition(hip)
    bag.quaternion.copy(delta(b.Hips))
    bag.position.set(0.222, 0.074, 0.129).applyQuaternion(bag.quaternion).add(hip)
    bag.scale.setScalar(smooth(0.0, 0.168, t) - smooth(7.59, 7.82, t))
    cookie.visible = t > 0.358 && t < bite + 0.084
    grip = smooth(0.018, 0.333, t) - smooth(1.226, 1.547, t)
    brace = smooth(5.982, 6.39, t) - smooth(7.123, 7.57, t)
    const lift = smooth(0.386, 1.103, t)
    const release = smooth(1.184, 1.52, t)
    lip.copy(mouth).applyQuaternion(delta(b.Head)).add(b.Head.getWorldPosition(tmp))
    const age = t - bite
    particles.visible = age >= 0 && age < 0.334
    if (particles.visible) {
      for (let i = 0; i < 6; i++) {
        const d = max(0, age - 0.012 * i)
        const size = 1 - smooth(0.14, 0.26, d)
        matrix.makeScale(size, 1.32 * size, size)
        matrix.setPosition(
          lip.x + 0.011 + 0.24 * d * sin(i * 4),
          lip.y - 0.016 + d * (i * 0.033 - 4.52 * d),
          lip.z + 0.03 + d * (0.27 + 0.17 * cos(i)),
        )
        particles.setMatrixAt(i, matrix)
      }
      particles.instanceMatrix.needsUpdate = true
    }
    // Show the decorated face on the lift. Tilt the top edge into the lips.
    orient(palm, -0.43, -0.72, 0.56, 0.8, -0.43, -0.15)
    orient(r, -0.63, 0.772, 0.065, 0.34, -0.245, -0.9)
    tmp.copy(lip).addScaledVector(along, -0.024).addScaledVector(across, -0.016)
    orient(q, -0.41, 0.118, 0.89, 0.76, 0.2, 0.15)
    palm.slerp(q, smooth(0.408, 0.747, t))
    palm.slerp(r, smooth(0.664, 1.09, t))
    palm.slerp(q, 0.45 * release)
    centre.copy(bag.position)
    centre.y -= 0.044
    centre.lerp(tmp, lift)
    centre.x += 0.087 * sin(PI * lift) + 0.11 * release
    centre.y += 0.064 * sin(PI * lift) - 0.175 * release
    centre.z += 0.0107 + 0.226 * sin(PI * lift) * smooth(0.427, 0.61, t) + 0.096 * release
    // Carry the last piece to the bite point instead of collapsing the
    // prop into her knuckles. The fingers withdraw after the crunch.
    const biteIn = smooth(bite, bite + 0.084, t)
    centre.lerp(lip, biteIn * 0.81 * (1 - smooth(1.221, 1.349, t)))
    cookie.scale.setScalar(1 - biteIn)
  }
  function solve(arm, fore, left, direction, foreDir) {
    const amount = left ? grip + brace : brace
    if (!amount) return
    const liftArm = smooth(0.48, 0.96, t)
    if (left && grip) pole.set(0.71 - 0.12 * liftArm, -0.27 - 0.72 * liftArm, -0.52 + 0.99 * liftArm)
    else pole.set(left ? 0.93 : -0.96, -0.77, -0.51)
    if (!left) {
      // Bring the right wrist inside the reach of her free hand.
      socket.copy(hip).add(tmp.set(-0.032, 0.126 + 0.012 * tremor(t), 0.346))
    } else if (brace) {
      orient(palm, -0.95, -0.24, -0.22, 0.14, -0.83, 0.19)
      socket.copy(b.RightHand.getWorldPosition(tmp))
      socket.lerp(b.RightForeArm.getWorldPosition(tmp), 0.31)
      socket.add(tmp.set(0.102, 0.057, 0.048))
    } else socket.copy(centre).sub(tmp.copy(pinch).applyQuaternion(palm))
    arm.getWorldPosition(tmp)
    const length = clamp(socket.sub(tmp).length(), 0.034, arm.len + fore.len - 0.00001)
    socket.normalize()
    const mid = (length * length + arm.len * arm.len - fore.len * fore.len) / (2 * length)
    pole
      .addScaledVector(socket, -pole.dot(socket))
      .normalize()
      .multiplyScalar(sqrt(max(0, arm.len * arm.len - mid * mid)))
    tmp.copy(socket).multiplyScalar(mid).add(pole)
    direction.normalize().lerp(tmp.normalize(), amount)
    foreDir
      .normalize()
      .lerp(socket.multiplyScalar(length).addScaledVector(tmp, -arm.len).normalize(), amount)
  }
  function hand(wrist, dir, set) {
    if (!grip && !brace) return
    q.setFromUnitVectors(wrist.axis, dir).slerp(palm, grip + brace)
    set(wrist, q)
    if (cookie.visible) {
      cookie.quaternion.copy(palm)
      cookie.position.copy(pinch).applyQuaternion(palm).add(wrist.getWorldPosition(tmp))
    }
  }
  const bitePoint = new V()
  function sync(root) {
    root.localToWorld(bitePoint.copy(lip))
    group.rotation.copy(root.rotation)
    group.position.copy(root.position)
  }
  function dispose() {
    group.removeFromParent()
    cookie.geometry.dispose()
    bag.geometry.dispose()
    cookie.material.dispose()
    particles.geometry.dispose()
    particles.material.dispose()
    particles.dispose()
  }
  return { update, solve, hand, sync, dispose, cookie, bitePoint }
}
