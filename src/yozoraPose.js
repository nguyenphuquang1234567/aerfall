import * as T from 'three'
import { paint, sin, cos } from './mesh'
import { smooth } from './combat'
import { prepareCurves, sampleCurve } from './curves'

// Elbow and wrist vectors are mirrored by the actor's shoulder solver.
const cup = [-0.64, -0.62, 0.45, -0.34, 0.66, 0.83],
  guard = [-0.46, -0.57, 0.62, 0.62, 0.61, 0.54],
  open = [-0.96, 0.18, 0.03, -0.92, 0.51, 0.11],
  cast = [-0.27, 0.11, 1, 0.22, 0.19, 1],
  draw = [-0.93, -0.24, -0.56, -0.27, 0.84, 0.62],
  up = [-0.41, 0.72, 0.44, 0.17, 0.97, 0.23],
  down = [-0.42, -0.92, -0.21, -0.17, -0.91, 0.27],
  sweep = [0.18, -0.1, 0.86, 0.84, 0.39, 0.4],
  trail = [-0.8, -0.47, -0.55, -0.45, -0.52, -0.76],
  low = [-0.46, -0.59, 0.62, 0.21, -0.81, 0.58]
const perch = [-0.76, 1.58, -0.17, -0.09, 3.34, 0.04, 0.91],
  ready = [-0.95, 1.48, 0.32, -0.17, 3.36, 0.31, 0.94],
  crown = [0.05, 2.41, 0.21, -0.19, 3.29, 0, 1.1],
  send = [-0.41, 1.56, 1.03, 0.23, 3.61, -0.24, 0.78]
const k = (t, y, pitch, twist, bank, step, r, l, lantern, grip = 0.13, knee = 0, shift = 0, spin = 0) => [
  t,
  [
    y,
    pitch,
    twist,
    bank,
    step,
    0.166 + 0.3 * Math.max(0, -y),
    ...r,
    ...l,
    spin,
    knee,
    shift,
    ...lantern,
    grip,
  ],
]
const idle = (t) => k(t, -0.027, 2, -17, -2, 0.15, cup, down, perch)
const pull = (t) => k(t, -0.131, 12, -42, -9, 0.21, draw, guard, ready, 0.63, 0, 0.079)
const release = (t) => k(t, -0.1, 17, 29, 7, 0.285, cast, trail, send, 0.04, 0, -0.078)
const fold = (t) => k(t, -0.125, 17, 5, 1, 0.2, guard, guard, [0, 1.31, 0.71, -0.03, 3.23, 0, 0.76], 0.42)
const tracks = {
  a: [
    idle(0),
    pull(0.103),
    release(0.228),
    k(0.336, -0.061, 10, 38, 7, 0.27, sweep, trail, [-0.018, 1.51, 0.92, 0.16, 3.64, -0.21, 0.79]),
    idle(0.56),
  ],
  b: [
    idle(0),
    k(0.128, -0.115, 12, 41, 9, 0.19, guard, draw, [0.59, 1.55, 0.58, 0, 3.34, -0.45, 0.84], 0.51),
    k(
      0.279,
      -0.07,
      15,
      -42,
      -9,
      0.23,
      open,
      cast,
      [0.54, 1.43, 0.96, 0.19, 3.21, 0.23, 0.82],
      0.04,
      0,
      0.06,
    ),
    k(0.403, -0.054, 8, -53, -9, 0.24, trail, sweep, [0.18, 1.91, 0.64, 0.21, 3.7, 0.31, 0.81]),
    idle(0.64),
  ],
  c: [
    idle(0),
    fold(0.148),
    k(0.296, 0.12, -14, -18, -8, 0.13, up, open, crown, 0, 0.33),
    k(0.438, 0.025, 11, 21, 6, 0.29, cast, guard, send, 0.06, 0.11),
    k(
      0.537,
      -0.225,
      27,
      44,
      13,
      0.34,
      low,
      trail,
      [-0.33, 0.93, 0.91, 0.51, 3.76, -0.29, 0.73],
      0.28,
      0,
      -0.062,
    ),
    idle(0.96),
  ],
  q: [
    idle(0),
    pull(0.13),
    release(0.234),
    k(0.342, -0.093, 13, -25, -9, 0.26, draw, cast, [0.51, 1.55, 0.84, 0.08, 3.51, 0.36, 0.76], 0.08),
    k(0.49, 0.046, -11, 10, 4, 0.21, up, guard, crown, 0.59, 0.17),
    k(0.647, -0.185, 23, 33, 8, 0.32, cast, cast, [0.05, 1.37, 1.13, 0.38, 3.31, 0, 0.94], 0, 0, -0.08),
    k(0.844, -0.117, 17, 40, 12, 0.32, sweep, open, [0.63, 1.63, 0.627, 0.22, 3.18, -0.51, 0.83]),
    idle(1.28),
  ],
  e: [
    idle(0),
    fold(0.132),
    k(0.329, 0.59, -17, 3, 0, -0.18, up, up, crown, 0.06, 0.82),
    k(0.471, 0.34, 5, 15, 5, -0.29, open, open, [0, 2.7, 0.25, 0.29, 3.17, -0.1, 1.27], 0.08, 0.61),
    k(0.58, -0.284, 34, -13, -6, -0.33, low, low, [0, 0.85, 1, 0.21, 3.29, 0, 0.93], 0.44),
    k(0.78, -0.138, 14, -25, -9, -0.28, cup, guard, ready, 0.5),
    k(1.024, 0.014, -12, -34, -12, 0.141, up, guard, [-0.44, 2.28, 0.42, -0.32, 2.56, 0.3, 1.12], 0.62),
    k(1.11, 0.019, -15, -31, -10, 0.19, up, open, crown, 0.67),
    k(1.239, -0.214, 29, 33, 14, 0.33, low, trail, send, 0.17, 0, -0.079),
    k(1.456, -0.13, 19, 41, 11, 0.32, sweep, trail, ready),
    idle(1.91),
  ],
  f: [
    idle(0),
    pull(0.21),
    k(0.404, -0.088, 9, 31, 7, 0.29, sweep, open, send, 0.02, 0, -0.065),
    k(0.62, 0.076, -9, 43, 14, 0.19, open, draw, perch, 0.1, 0.38, 0, 68),
    k(0.807, 0.283, -15, 12, 8, 0.14, open, open, crown, 0.34, 0.76, 0, 201),
    k(1.05, -0.092, 11, -32, -6, 0.26, trail, cast, ready, 0.06, 0, 0.058, 337),
    k(
      1.258,
      -0.21,
      21,
      -6,
      -1,
      0.31,
      guard,
      guard,
      [0, 1.26, 0.79, -0.06, 3.31, 0, 0.84],
      0.72,
      0,
      0.05,
      360,
    ),
    k(1.46, -0.105, -9, -21, -5, 0.31, cup, open, ready, 0.38, 0, 0, 361),
    [1.89, [...idle(0)[1].slice(0, 18), 360, ...idle(0)[1].slice(19)]],
  ],
  r: [
    idle(0),
    k(0.26, -0.08, 9, -18, -5, 0.22, cup, guard, [-0.59, 1.34, 0.5, 0.02, 0, 0.18, 0.78], 0.47),
    k(0.587, -0.126, 14, 0, 0, 0.21, guard, guard, [-0.294, 1.46, 0.537, -0.17, 0.22, 0.09, 0.69], 0.28),
    k(0.914, -0.17, 18, 0, 0, 0.24, guard, guard, [-0.37, 1.39, 0.52, 0.02, 0.28, 0, 0.73], 0.57),
    k(1.205, 0.18, -15, 0, 0, 0.14, up, up, crown, 0.016, 0.53),
    k(1.746, 0.802, -18, -14, 6, 0.06, open, open, [0, 2.91, 0.33, -0.17, 3.38, 0, 1.28], 0.09, 0.84),
    k(2.165, 0.714, 9, 35, 10, 0.14, cast, draw, send, 0.12, 0.65),
    k(
      2.466,
      0.611,
      11,
      -33,
      -9,
      0.19,
      draw,
      cast,
      [0.74, 1.72, 0.49, 0.24, 3.11, 0.28, 0.97],
      0.15,
      0.71,
    ),
    k(2.734, 0.54, 7, 6, 0, 0.13, cast, cast, send, 0.09, 0.51),
    k(2.994, 0.696, -18, -27, -9, 0.19, up, guard, crown, 0.45, 0.75),
    k(3.229, 0.72, -23, -34, -12, 0.22, up, up, crown, 0.61, 0.74),
    k(
      3.46,
      -0.309,
      37,
      33,
      11,
      0.34,
      low,
      trail,
      [0.29, 0.76, 1.02, 0.37, 3.31, -0.41, 0.81],
      0.07,
      0,
      -0.1,
    ),
    k(
      3.749,
      -0.26,
      31,
      47,
      11,
      0.32,
      low,
      trail,
      [0.52, 0.97, 0.78, 0.28, 3.75, -0.33, 0.86],
      0.18,
      0,
      -0.05,
    ),
    k(4.379, -0.089, 4, 17, 3, 0.23, open, down, ready),
    idle(5.12),
  ],
}
prepareCurves(tracks)
export function lanternPose(a, t, p) {
  if (a) sampleCurve(tracks[a.id], a.t, p)
  else {
    p.set(tracks.a[0][1])
    p[0] += 0.013 * sin(t * 2.4)
    p[1] += 1.56 * cos(t * 2.4)
    p[9] += 0.12 * sin(t * 2.4)
    p[20] = 0.023 * sin(t * 1.47)
  }
}
export function makeLantern(asset, ctrl) {
  const focus = asset.scene,
    style = paint(focus, 1.29)
  focus.name = 'Yozora'
  ctrl.add(focus)
  const sway = { value: new T.Vector2() }
  // The silk knot is part of Meshy's mesh. Bend it from the ferrule, fixing
  // the porcelain housing and the first row of the knot to the same socket.
  focus.traverse((o) => {
    if (!o.isMesh) return
    const mat = o.material,
      paintModel = mat.onBeforeCompile
    mat.customProgramCacheKey = () => 'Yozora'
    mat.onBeforeCompile = (s) => {
      paintModel(s)
      s.uniforms.sway = sway
      s.vertexShader =
        'uniform vec2 sway;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
       vec3 transformed=position;
       float hanging=max(0.,-.166-position.y);
       transformed.xz+=sway*hanging*hanging*2.4;
       transformed.y+=dot(sway,sway)*hanging*hanging*.55;`,
        )
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       outgoingLight+=diffuseColor.rgb*vec3(.34,.18,.065)*smoothstep(.47,.89,diffuseColor.r)*(.41+rim*2.);
       #include <opaque_fragment>`,
      )
    }
  })
  const pos = new T.Vector3(),
    point = new T.Vector3(),
    orientation = new T.Euler(),
    rot = new T.Quaternion()
  let last = -1
  return {
    focus,
    point,
    update(g, dt, p, run) {
      focus.visible = g.yozora
      if (!focus.visible) {
        last = -1
        return
      }
      const t = g.time,
        a = g.action,
        moving = a?.id === 'dash' ? 1 : run
      const weight = last < 0 || last > t ? 1 : 1 - Math.exp(-dt * (a ? 32 : 13))
      pos.set(p[21] - 0.09 * moving, p[22] + 0.071 * sin(t * 2.6) + 0.075 * moving, p[23] - 0.28 * moving)
      const drag = focus.position.x - pos.x
      rot.setFromEuler(
        orientation.set(
          p[24] - 0.16 * moving + 0.04 * cos(2.3 * t),
          p[25] + 0.164 * sin(t * 1.66),
          p[26] + 0.087 * sin(t * 2.34),
          'YXZ',
        ),
      )
      focus.quaternion.slerp(rot, weight)
      focus.position.lerp(pos, weight)
      focus.scale.setScalar(focus.scale.x + (p[27] - focus.scale.x) * weight)
      focus.updateWorldMatrix(false, true)
      point.set(0, 0.106, 0).applyMatrix4(focus.matrixWorld)
      sway.value.set(
        0.17 * sin(3.19 * t) + 0.39 * p[26] - 0.32 * drag,
        0.29 * moving + 0.095 * cos(t * 3.43) - 0.51 * p[24],
      )
      style.rim.value = 0.095 + (a?.id === 'r' ? 0.57 : a?.id === 'dash' ? 0.05 : a ? 0.265 : 0)
      last = t
    },
  }
}
