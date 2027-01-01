// Winter Solstice only. Ice shears upward in long asymmetric plates, followed
// by much thinner pieces which detach from the tips and tumble under gravity.
import * as T from 'three'
import { atelier, enamel, exhibit } from './enamel'
import { smooth as s } from '../combat'
import { gate } from './actor'
import { rim } from '../rift/duel'
import { TAU } from '../mesh'
import { icePhase } from './rime'

const { sin, cos, exp, abs, max, min, hypot } = Math

// Seven cleavages with an off-centre point and staggered fracture heights.
// A cut facet is flat. The polish across it varies with the viewing angle.
function splinter() {
  const { grid, finish } = atelier(false)
  grid(4, 7, 0x82cfff, 5, (t, a, c, b) => {
    const edge = sin(3 * a + 0.61)
    const y =
      t === 0
        ? -0.08
        : t === 0.25
          ? 0.06
          : t === 0.5
            ? 0.33 + 0.11 * edge
            : t === 0.75
              ? 0.68 + 0.135 * c + 0.11 * edge
              : 1
    const w =
      t === 0
        ? 0.08
        : t === 0.25
          ? 0.89
          : t === 0.5
            ? 1
            : t === 0.75
              ? 0.53 + 0.19 * c + 0.13 * edge
              : 0.0001
    return [w * c + 0.275 * y * y, y, w * b - 0.34 * y * y]
  })
  return finish()
}
const details = `
  vec3 face=normalize(cross(dFdx(wp),dFdy(wp))+vec3(1.e-7));
  vec3 sky=reflect(-v,face);
  float y=model.y;
  float seed=albedo.z;
  vec2 coord=vec2(model.x+.68*model.z+seed*24.,y+seed);
  vec4 shard=texture2D(frost,coord*vec2(.42,.39));
  float growth=texture2D(frost,coord*vec2(1.17,.124)).g;
  float crack=pow(max(.0001,1.-shard.r),6.);
  float line=exp(-abs(.41+.21*model.x-y+.21*shard.g)*107.);
  float fringe=pow(1.-min(1.,abs(dot(v,face))),2.);
  float flash=albedo.y;
  float scatter=.28+.14*growth+.21*shard.g+.19*y;
  float horizon=smoothstep(.08,.69,sky.y-.19*sky.x);
  float needle=exp(-abs(.17+sky.y+sky.x*.46)*19.);
  float sun=clamp(dot(face,vec3(-.31,.69,.65)),0.,1.);
  float seam=exp(-abs(model.x+.34*model.z-.11*y)*33.);
  vec3 under=texture2D(sceneMap,clamp(uv+.028*face.xy+.017*sky.xy,.001,.999)).rgb;
  c=mix(vec3(.003,.019,.102),vec3(.061,.37,.84),scatter*(.49+sun));
  c+=.35*min(vec3(.52,.86,1.3),under)+vec3(.06,.31,.46)*horizon*scatter;
  c+=vec3(.35,.83,1.26)*(.4*seam+.15*line+.58*crack+.4*needle+fringe*.91+.33*pow(sun,4.));
  c+=vec3(.63,1.13,1.36)*(.27+.46*sun+needle)*smoothstep(.49,.96,y+.091*shard.b);
  c*=vec3(.24,.38,.61)*(.74+.63*seed);
  float edgecut=exp(-abs(y-.7-.21*model.x+.042*growth)*52.);
  c+=vec3(.31,.73,1.33)*(edgecut*.42+.18*crack+.47*smoothstep(.73,.98,y));
  c+=vec3(.23,.54,1.23)*flash*(.67+.37*crack+.61*fringe-.51*y);
  float chip=albedo.x-.37*y-.28*shard.g-.23*shard.b-.17*growth;
  if(chip<0.||z<1.39)discard;
  c+=vec3(.44,1.13,1.8)*exp(-abs(chip)*56.);
  c=mix(texture2D(sceneMap,uv).rgb,c,smoothstep(1.39,4.34,z));
`

export function winterBreak(ctx, kit) {
  const { noise: n, pipe, spark } = ctx
  const capacity = pipe.touch ? 263 : 512
  const ice = exhibit(
    ctx,
    'Winter Solstice · fractured spires',
    splinter(),
    enamel(ctx, {}, '', 'albedo=instanceColor;', details),
    capacity,
  )
  const obj = new T.Object3D(),
    color = new T.Color()
  ice.setColorAt(0, color)
  ice.instanceColor.setUsage(T.DynamicDrawUsage)
  function plate(x, y, z, yaw, angle, roll, length, w, seed, life, flash) {
    if (length < 0.017 || life <= 0.12 || ice.count >= capacity) return
    obj.position.set(x, y, z)
    obj.rotation.set(angle, yaw, 0, 'YXZ')
    obj.rotateY(roll)
    obj.scale.set(w, length, w * (0.29 + 0.47 * seed))
    obj.updateMatrix()
    ice.setMatrixAt(ice.count, obj.matrix)
    ice.setColorAt(ice.count++, color.setRGB(life, flash, seed))
  }
  // Both breaths and the greatsword freeze their entire marked area.
  // Leave the blade visible and uncover the next warning as it withdraws.
  function freezePrint(m, t, salt) {
    const sword = !m.brand
    const hold = sword ? 0.29 : 0.39
    const lower = s(hold, hold + 0.311, t)
    if (lower >= 1) return
    for (let layer = 0; layer < 3; layer++) {
      const outer = layer === 2
      const count = outer ? 15 : layer ? 6 : 1
      for (let j = 0; j < count; j++) {
        const k = salt + 211 * layer + 9 * j
        const angle = (TAU * j) / count + 0.21 * (m.brand || 3) + (outer ? 0.24 : 0) + 0.15 * (n[k] - 0.5)
        const r = outer ? 0.736 + 0.046 * n[k + 1] : layer ? 0.35 + 0.09 * n[k + 1] : 0
        const u = t - r * (0.073 + 0.029 * n[k + 2])
        const rise = s(0, 0.112, u)
        if (rise < 0.003) continue
        // The outer tips break through near the core before fanning out.
        const reach = r * (0.55 + 0.45 * s(0, 0.098, u))
        const x = m.w * reach * cos(angle)
        const z = m.h * reach * sin(angle)
        const yaw = m.yaw + Math.PI - angle + (n[k + 3] - 0.5) * 1.37
        const height = outer
          ? 1.23 + 0.83 * n[k + 4] + 0.48 * cos(3 * angle) ** 2
          : 2.57 + 0.78 * n[k + 4] + (layer && j % 3 === 0 ? 0.94 : 0)
        kit.freezeFan(
          m.x + m.c * x + m.s * z,
          m.z - m.s * x + m.c * z,
          sword && !layer ? 1.53 : height,
          yaw,
          n[k + 5],
          rise + lower,
          gate(u, 0.009, 0.049, 0.077, 0.173),
          (outer ? 0.774 : 0.925) * max(m.w, m.h),
        )
      }
    }
  }
  // Heel plants and the last detonation leave a wide broken V.
  // Marked strikes share the debris but fill the middle too.
  function split(x, z, yaw, t, size, span, salt, budget, clearance = 0, mark = null) {
    if (t < -0.09 || t > span + 0.57) return
    const breath = mark?.brand
    const hot = gate(t, -0.04, 0, 0.016, 0.19) * (breath ? 0.32 : mark ? 0.48 : 1)
    const reach = 1 - exp(-max(0, t) * 10)
    spark(x, 0.16, z, size * (0.41 + reach), 1, 0.05, hot * 0.84, -0.26)
    spark(x, 0.41, z, 0.59 * size, 2, 0.017, hot * 0.61)
    if (t < 0) return
    if (mark) freezePrint(mark, t, salt)
    else {
      for (let side = -1; side <= 1; side += 2) {
        const u = t - (side < 0 ? 0 : 0.026)
        const life = icePhase(u, 0, 0.14, span * 0.64, span + 0.235)
        const dist = clearance + size * 0.205
        const cx = x + side * cos(yaw) * dist
        const cz = z - side * sin(yaw) * dist
        const heading = yaw + (side === 1 ? Math.PI : 0) + side * 0.16
        const height = size * 0.84 * (side === 1 ? 1 : 0.82)
        kit.rime(cx, cz, height, heading, n[salt + 6 + side], life, hot * 0.51)
      }
    }
    const columns = size < 2 ? 15 : 37
    for (let j = 0; j < columns * (0.45 + 0.55 * budget); j++) {
      const k = salt + 14 * j
      const side = j % 2 ? 1 : -1
      const fan = j % 5 === 4
      const theta = yaw + side * (1.77 + (n[k] - 0.5) * (fan ? 2.19 : 0.92))
      const across = 0.061 + 0.431 * n[k + 1] ** 1.67
      const u = t - 0.117 * across - 0.039 * n[k + 2]
      if (u < 0) continue
      const lower = s(span * 0.52 + 0.15 * n[k], span + 0.27, u)
      if (lower >= 1) continue
      const h = 1 - (1 - min(1, u / (0.145 - 0.055 * n[k + 3]))) ** 3
      const strength =
        (j < 2 ? 1.01 : fan ? 0.24 + n[k + 1] * 0.26 : 0.18 + n[k + 4] ** 1.21 * 0.61) *
        (side === 1 ? 1 : 0.82)
      const l = size * strength * h * (breath ? 0.21 : 0.32)
      const tilt = 0.16 + across * 0.71 + n[k + 5] * 0.47 + (fan ? 0.41 : 0) - 0.24 * h
      const r = size * (j < 2 ? 0.31 : across) + clearance
      plate(
        x + sin(theta) * r,
        -0.061 - 1.2 * l * lower,
        z + cos(theta) * r,
        theta,
        tilt,
        j * 2.61,
        l,
        (0.059 + 0.105 * n[k + 6]) * l,
        n[k + 7],
        1,
        exp(-u * 10),
      )
    }
    const count = (size < 2 ? 51 : 156) * budget
    for (let i = 0; i < count; i++) {
      const k = salt + 11 * i + 624
      const late = i % 5 === 3
      const age = t - 0.13 * n[k] - (late ? span * 0.47 : 0)
      if (age < 0) continue
      const lift = late ? 0.46 * size : 0
      const theta = TAU * n[k + 1]
      const speed = (0.13 + 1.27 * n[k + 2]) * (late ? 0.67 : 1)
      const v = 1 - exp(-3.62 * age)
      const dist = size * (v * speed + (late ? 0.51 : 0.16) * n[k + 3])
      const X = x + sin(theta) * dist,
        Z = z + cos(theta) * dist
      const Y = lift + age * ((0.43 + 1.1 * n[k + 4]) * size * (late ? 1.37 : 2.81) - 14.71 * age)
      if (Y < 0.021) continue
      const w = size * (0.0041 + 0.023 * n[k + 6] ** 3)
      const l = w * (1.9 + n[k + 5] ** 3 * 8.31)
      const life = 1 - s(0.17, span + 0.28, age)
      plate(
        X,
        Y,
        Z,
        theta,
        0.18 + 0.74 * speed + age * (late ? -6 : 4.2),
        i + age * 9.78,
        l,
        w,
        n[k + 8],
        life,
        0.3 + exp(-age * 11),
      )
      if (i % 3 === 1) spark(X, Y, Z, w * 3.72, 1, 0.014, life * 0.79, theta + age * 1.73)
    }
    // The dragon already scatters depth-tested snow across this footprint.
    if (breath) return
    const mist = gate(t, 0, 0.083, span * 0.31, span + 0.25)
    for (let i = 0; i < 22 * budget; i++) {
      const k = salt + 5 * i
      const r = (0.076 + 0.52 * n[k + 1]) * size * (0.28 + reach)
      const phi = TAU * n[k]
      spark(
        x + r * sin(phi),
        0.089 + t * n[k + 3] * 1.41,
        z + r * cos(phi),
        size * (0.12 + 0.31 * n[k + 2]),
        0,
        0.013,
        mist * 0.107,
        phi + t,
      )
    }
  }
  function rake(m, d, budget) {
    if (d < 0 || d > 0.71) return
    const steps = pipe.touch ? 36 : 65
    for (let j = -steps; j <= steps; j++) {
      const l = (j * 15) / steps
      const k = 1516 + m.i * 381 + (j + steps) * 8
      const side = j % 2 ? -1 : 1
      const x = m.bend * l * l + m.w * (n[k + 1] - 0.5) * 1.49
      const X = m.x + m.c * x + m.s * l,
        Z = m.z - m.s * x + m.c * l
      if (hypot(X, Z) > rim - 0.04) continue
      const u = d - 0.012 * abs(l) - 0.041 * n[k + 3]
      if (u < 0) continue
      const lower = s(0.073, 0.36, u)
      if (lower >= 1) continue
      const q = 1 - (1 - min(1, u / 0.073)) ** 3
      const h =
        q * (0.47 + 1.31 * n[k] ** 2 + 0.32 * sin(l * 2) ** 2) * (1.07 - 0.47 * s(3.4, 12, abs(l)))
      const yaw =
        m.yaw + Math.atan(2 * m.bend * l) + (l > 0 ? 0 : Math.PI) + side * (0.14 + 0.54 * n[k + 2])
      plate(
        X,
        -0.035 - 1.2 * h * lower,
        Z,
        yaw,
        0.62 + 0.55 * n[k + 4],
        j * 2.65,
        h,
        0.26 * h,
        n[k + 5],
        1,
        exp(-u * 11),
      )
      if (j % 4 === 0 && budget > 0.4) spark(X, 0.19, Z, 0.79, 0, 0.03, 0.39 * (1 - lower), j)
    }
  }
  const heelBursts = [
    // Time, shard height, decay, space for the landing.
    [2.97, 0.47, 0.28, 0],
    [4.04, 2.12, 0.56, 1.57],
    [5.74, 1.31, 0.28, 0],
    [6.225, 4.73, 0.63, 0.91],
  ]
  return function fracture(a, budget) {
    ice.count = 0
    ice.visible = false
    if (a?.id !== 'solstice') return
    const t = a.t
    if (t < 7.34) {
      for (let j = 0; j < heelBursts.length; j++) {
        const [strike, size, span, clearance] = heelBursts[j]
        const x = a.side(strike),
          z = a.front(strike)
        split(
          a.x + x * a.c + z * a.s,
          a.z - x * a.s + z * a.c,
          a.yaw,
          t - strike,
          size,
          span,
          61 + 745 * j,
          budget,
          clearance,
        )
      }
    }
    for (const m of a.spots) {
      if (m.i < a.clearedBeats) continue
      const d = t - m.time
      if (m.bend) rake(m, d, budget)
      if (m.brand) split(m.x, m.z, a.yaw + 0.18, d, 4.92, 0.48, 2361 + m.i * 189, budget, 0, m)
      if (m.i === 8) split(m.x, m.z, a.yaw - 0.12, d, 5.48, 0.39, 814, budget, 0, m)
    }
    if (!(a.clearedBeats > 9))
      split(a.x - 1.43 * a.s, a.z - 1.43 * a.c, a.yaw, t - a.beats[9], 8.97, 0.92, 3061, budget, 1.41)
    ice.visible = !!ice.count
    if (ice.visible) ice.instanceMatrix.needsUpdate = ice.instanceColor.needsUpdate = true
  }
}
