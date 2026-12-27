// The mirror frames break into silver leaves which reform as greatswords.
// Each blade is built tip-down. The pommel and both sides of the open guard
// share the double lancet profile of the two tall panes.
import * as T from 'three'
import { smooth as s } from '../combat'
import { rim } from '../rift/duel'
import { gate } from './actor'
import { atelier, enamel, exhibit } from './enamel'
const { sin, cos, abs, exp, hypot, min, max } = Math

function silver(small) {
  const { grid, plume, finish } = atelier(small)
  const blue = 0x275bcd,
    leaf = 0xaeedff,
    gilt = 0xffd89d
  grid(21, 8, blue, 5, (u, a, c, b) => {
    const neck = 0.075 + 0.039 * exp(-((u - 0.16) ** 2) * 224) + 0.027 * exp(-u * 21)
    const width = neck * (1 - u ** 5.8)
    return [width * c, u, width * b * (0.29 + 0.19 * abs(b) ** 6)]
  })
  for (const sign of [-1, 1]) {
    function branch(points, id = 6, z = 0) {
      plume(
        points.map(([x, y, r]) => [x * sign, y, z, r * 0.68, r]),
        id === 7 ? gilt : leaf,
        id,
        10,
        5,
        0,
        [0, 0, 1],
      )
    }
    branch([
      [0.02, 0.077, 0.032],
      [0.112, 0.015, 0.045],
      [0.216, -0.026, 0.031],
      [0.291, -0.107, 0.017],
      [0.315, -0.254, 0.0002],
    ])
    branch(
      [
        [0.068, 0.014, 0.019],
        [0.182, -0.087, 0.026],
        [0.196, -0.157, 0.013],
        [0.161, -0.226, 0.0001],
      ],
      7,
    )
    branch([
      [0.05, 0.167, 0.013],
      [0.131, 0.062, 0.036],
      [0.237, 0.03, 0.017],
      [0.339, -0.086, 0.0001],
    ])
    branch([
      [0.06, 0.082, 0.021],
      [0.15, 0.112, 0.033],
      [0.184, 0.214, 0.015],
      [0.134, 0.32, 0.0002],
    ])
    branch([
      [0.031, 0.082, 0.012],
      [0.082, 0.121, 0.021],
      [0.118, 0.231, 0.014],
      [0.087, 0.463, 0.0001],
    ])
    branch([
      [0.022, -0.015, 0.023],
      [0.053, -0.214, 0.011],
      [0.01, -0.317, 0.017],
      [0, -0.384, 0.0001],
    ])
    for (const face of [-1, 1]) {
      branch(
        [
          [0, -0.153, 0.005],
          [0.088, -0.004, 0.016],
          [0.057, 0.096, 0.012],
          [0, 0.214, 0.0001],
        ],
        7,
        0.039 * face,
      )
      branch(
        [
          [0.048, 0.11, 0.011],
          [0.059, 0.201, 0.007],
          [0.024, 0.31, 0.005],
          [0.002, 0.55, 0.0002],
        ],
        6,
        0.026 * face,
      )
    }
  }
  grid(6, 6, gilt, 7, (u, a, c, b) => [0.024 * c, -0.34 * u, 0.024 * b])
  for (const [y, r] of [
    [-0.321, 0.036],
    [0.006, 0.067],
  ]) {
    grid(6, 8, blue, 8, (u, a, c, b) => {
      const w = (1 - abs(u * 2 - 1)) * r
      return [c * w, y + (u - 0.5) * r * 3.32, b * w * 1.43]
    })
  }
  const model = finish(),
    geo = model.toNonIndexed()
  model.dispose()
  const p = geo.attributes.position
  const pivot = new Float32Array(4 * p.count)
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3
    const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3
    const r = abs((sin(i * 87.167) * 34915.2) % 1)
    for (let j = i; j < i + 3; j++) pivot.set([x, y, z, r], 4 * j)
  }
  geo.setAttribute('facet', new T.BufferAttribute(pivot, 4))
  return geo
}

// The sign distinguishes assembly from breakage. Edge pieces peel away
// first. Glass rebounds upward after impact while the hilt stays buried.
const scatter = `
  albedo=instanceColor;
  float seed=facet.w;
  // Release the point where the next shelter is being drawn. The
  // fracture climbs from the buried tip to the hanging pommel.
  float melt=smoothstep(.0,.46,albedo.z+.57*facet.y-.57);
  float fly=clamp((max(abs(albedo.x),melt)-.26*seed)*1.36,0.,1.);
  vec3 d=(p-facet.xyz)*(1.-smoothstep(.14,.92,fly));
  float turn=fly*(seed-.5)*22.;
  d.xy=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*d.xy;
  p=facet.xyz+d;
  p.xz+=fly*vec2((.5-seed)*.59+facet.x*1.8,sin(47.*seed)*.17);
  p.y+=fly*(albedo.x<0.?-.23+.19*seed:-.38*seed+.54*fly);
  band.y=fly;
`
const specular = `
  if(band.y>.92)discard;
  vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+vec3(1.e-6));
  vec3 reflected=reflect(-v,N);
  vec3 frostLight=vec3(.54,1.22,1.87);
  vec3 lake=min(vec3(1.21),texture2D(sceneMap,clamp(uv+.045*reflected.xy,.001,.999)).rgb);
  float glint=exp(-abs(model.y-.48-.62*sin(7.4*play)+.33*model.x)*38.);
  float bright=pow(max(.001,1.-abs(reflected.y-.45*reflected.x-.24)),14.);
  float silver=smoothstep(-.63,.81,reflected.y+.38*reflected.z);
  float flash=albedo.y;
  float edgeCut=smoothstep(.74,.998,abs(cos(6.283185*band.w)));
  float groove=exp(-abs(model.x)*164.);
  float channel=exp(-abs(abs(model.x)-.027*(1.-model.y))*350.);
  float engraving=exp(-abs(fract((model.y-abs(model.x)*1.46)*8.)-.5)*31.);
  c=mix(vec3(.009,.021,.11),vec3(.041,.21,.56),silver)+lake*.31;
  c+=frostLight*(.16*strand+.31*glint+.17*fres+.52*bright+.91*spec);
  if(band.x<5.5){
    c+=frostLight*(.71*groove+.19*channel+.76*edgeCut+.29*model.y*model.y);
    c+=vec3(1.4,.96,.53)*engraving*(1.-smoothstep(.02,.057,abs(model.x)))*.51;
  } else if(band.x<6.5) {
    c+=frostLight*(.14+.45*silver+.49*edgeCut);
  } else if(band.x<7.5){
    c=vec3(.12,.039,.02)+vec3(1.41,.85,.37)*(.24+.63*strand+.49*bright+.32*edgeCut);
  } else c=vec3(.02,.41,.87)+frostLight*(.34+.94*strand+.71*bright);
  c+=frostLight*(.081+.48*edgeCut+.31*max(0.,model.y))*flash;
  c+=frostLight*(.19+bright)*smoothstep(.01,.47,band.y);
  vec3 tone=band.x<5.5?vec3(.30,.37,.54):band.x<6.5?vec3(.31,.43,.59):vec3(.73,.68,.61);
  c*=tone;
  float inlay=exp(-abs(abs(model.x)-.055*(1.-pow(max(.001,model.y),5.)))*441.);
  if(band.x<5.5) c+=frostLight*(.58*groove+.36*inlay+.12*glint);
  c+=frostLight*(.48*flash*edgeCut+.22*bright);
  c=mix(texture2D(sceneMap,uv).rgb,c,smoothstep(1.,3.12,z));
`

// Time after the leading hit, offset, rake, backswing, blade length and
// power stroke in seconds. Blue offsets are expressed in the cast frame,
// red offsets run along the actual floor strips. Only the lead deals damage.
const score = [
  [[0, 0, -0.93, -0.26, 5.46, 0.175]],
  [
    [0, 3.19, 0.46, -0.28, 4.58, 0.143],
    [0.068, -3.66, -0.75, -0.41, 3.31, 0.104],
  ],
  [
    [0, 0, 0.16, -0.09, 6.53, 0.219],
    [0.16, -3.42, -0.81, -0.25, 4.04, 0.124],
  ],
  [
    [0, -3.65, -0.56, -0.2, 3.7, 0.112],
    [0.11, -5.43, -0.38, -0.53, 3.15, 0.138],
    [0.277, 3.31, 0.79, -0.31, 5.63, 0.199],
  ],
  [
    [0, 0, 0.91, -0.37, 5.65, 0.128],
    [0.042, 3.75, 0.39, -0.23, 3.72, 0.128],
    [0.15, -4.34, -0.69, -0.03, 3.4, 0.164],
  ],
  [
    [0, 3.02, 0.21, -0.17, 5.92, 0.205],
    [0.21, -3.05, -0.27, -0.32, 5.26, 0.135],
  ],
  [
    [0, 0, -0.52, -0.21, 4.48, 0.114],
    [0.08, 2.94, 0.79, -0.1, 5.7, 0.172],
    [0.136, -3.56, -0.31, -0.15, 3.8, 0.118],
  ],
  [
    [0, -3.04, -0.3, -0.16, 6.11, 0.197],
    [0.105, 3.49, 0.41, -0.37, 4.34, 0.109],
    [0.33, 5.64, 0.88, -0.09, 3.56, 0.158],
  ],
  [
    [0, 0, 0.045, -0.13, 7.97, 0.213],
    [0.053, -3.97, -0.42, -0.35, 4.3, 0.145],
    [0.128, 4.31, 0.68, -0.26, 4.42, 0.135],
    [0.159, 6.06, 0.33, -0.46, 3.26, 0.092],
    [0.267, -6.06, -0.45, -0.23, 3.63, 0.108],
    [0.311, 6.91, 0.84, -0.07, 2.84, 0.112],
  ],
]
export function mirrorBlades(ctx, stream) {
  const { noise, spark, gem } = ctx
  const mesh = exhibit(
    ctx,
    'Palace · looking glass',
    silver(ctx.pipe.touch),
    enamel(ctx, {}, 'attribute vec4 facet;', scatter, specular),
    12,
  )
  const item = new T.Object3D(),
    color = new T.Color(),
    axis = new T.Vector3()
  const side = new T.Vector3(),
    face = new T.Vector3(),
    basis = new T.Matrix4()
  mesh.setColorAt(0, color)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  function blade(a, m, index, j, d, budget) {
    const [delay, offset, bank, slope, len, stroke] = score[m.i][j]
    const age = d - delay,
      finale = m.i === 8
    const early = finale && !j ? -1.19 : j ? -0.47 - 0.038 * (j % 2) : -0.73
    const hold = finale && !j ? 0.439 : j ? 0.147 : 0.268
    if (age < early || age > hold + 0.38) return
    const seed = 3412 + m.i * 173 + j * 28
    let x = m.x,
      z = m.z
    let lean = bank * a.c + slope * a.s,
      depth = slope * a.c - bank * a.s
    if (m.refuge) {
      const rear = -0.44 - noise[seed] * 1.56
      x += offset * a.c + rear * a.s
      z += rear * a.c - offset * a.s
      // Fold a clipped strike back into the lake. Keep its entire length
      // pointing out from the safe spot even with the mark on the rim.
      if (hypot(x, z) > rim - 0.06) {
        const r = hypot(m.x, m.z)
        const angle = Math.atan2(-m.x, -m.z) + (j ? (j % 2 ? -0.84 : 0.86) : 0)
        const radius = min(abs(offset), r)
        x = m.x + sin(angle) * radius
        z = m.z + cos(angle) * radius
        lean = sin(angle) * abs(bank)
        depth = cos(angle) * abs(bank)
      }
    } else if (j) {
      const lane = a.spots[index + (j % (finale ? 3 : 2))]
      x += lane.s * offset
      z += lane.c * offset
      if (hypot(x, z) > rim) {
        x = m.x - lane.s * offset
        z = m.z - lane.c * offset
        if (hypot(x, z) > rim) return
      }
    }
    const end = hold + 0.27
    if (age >= end) return
    // Draw point-first from the glass. Hang in the upswing before a
    // short, accelerating stroke. The point arrives exactly at age zero.
    const progress = s(early, -stroke - 0.078, age)
    const coil = 1 - progress
    const drop = 1 - min(1, max(0, (age + stroke) / stroke)) ** (j ? 2.12 : 2.78)
    const drift = (offset ? Math.sign(offset) : Math.sign(bank)) * coil
    const buried = len * (j ? 0.182 : 0.249) * s(0, 0.033, age)
    const struck = max(0, age)
    const shake = sin(59 * struck) * exp(-18 * struck)
    const high = finale && !j ? 6.31 : 3.41 + noise[seed + 1] * 1.46
    const h = drop * (high - 1.86 * coil)
    const y = h - buried + 0.076 * shake
    const X = x + y * lean + drift * 1.95 * a.c
    const Z = z + y * depth - drift * 1.95 * a.s
    const cock = drift * 0.91 + shake * 0.083
    axis.set(-lean - cock * a.c, -1 + 0.24 * coil, -depth + cock * a.s + 0.15 * coil).normalize()
    const edge = gate(age, -stroke - 0.027, -0.037, 0.003, 0.067)
    const apart = s(hold, end, age) - 1 + s(early, early + (finale && !j ? 0.7 : 0.26), age)
    face.set(a.s, 0, a.c)
    side.crossVectors(axis, face).normalize()
    face.crossVectors(side, axis)
    item.position.set(X, y, Z).addScaledVector(axis, -len)
    item.quaternion.setFromRotationMatrix(basis.makeBasis(side, axis, face))
    item.rotateY(drift * 1.52 + 0.15 * shake + 0.21 * sin(seed))
    item.scale.set(len * 0.87, len, len * 0.87)
    item.updateMatrix()
    mesh.setMatrixAt(mesh.count, item.matrix)
    const melt = !m.refuge && !finale ? 1.28 * s(0.042, 0.318, age) : 0
    mesh.setColorAt(mesh.count++, color.setRGB(apart, edge, melt))
    const bright = (1 - abs(apart)) * (1 - s(0.58, 1.21, melt))
    spark(X, y + 0.12, Z, 0.56 + edge * 1.81, 1, 0.02, bright * (0.43 + 0.73 * edge), -0.24)
    spark(
      item.position.x,
      item.position.y,
      item.position.z,
      len * 0.19,
      1,
      0.12,
      0.39 * bright,
      drift + 0.19,
    )
    if (edge > 0) stream.plunge(X, y, Z, axis, len, age, j, true)
    if (age < 0) return
    if (!j && age < 0.49 && !(m.i === 4 && a.t >= 7.78)) {
      ctx.u.heel.value.set(x, z, age, len * 0.59 * (1 - s(0.29, 0.49, age)))
    }
    const flash = exp(-age * 18)
    const strength = ((j ? 0.75 : 1) * len) / 5
    spark(x, 0.09, z, 5.56 * strength, 3, 0.04, flash * 1.65, 0.09)
    spark(x, 0.17, z, 3.41 * strength, 1, 0.02, 1.33 * flash, 0.17 + bank)
    spark(x, 0.06, z, 4.51 * strength, 0, 0.01, 0.86 * exp(-age * 6.68), bank)
    // A broken wedge of sheet ice lifts on the trailing side of the cut.
    // The first flakes travel almost flat, the torn edges cartwheel later.
    const along = Math.atan2(lean, depth)
    const n = (j ? 29 : 66) * budget
    for (let k = 0; k < n; k++) {
      const key = seed + k * 17
      const t = age - 0.055 * noise[key]
      if (t <= 0) continue
      const blade = k % 4 === 0
      const angle = along + (noise[key + 1] - 0.5) * (blade ? 2.96 : 5.64)
      const r = (1 - exp(-t * (blade ? 8 : 5.7))) * (0.61 + noise[key + 2] * 3.57) * strength
      const px = x + r * sin(angle),
        pz = z + r * cos(angle)
      if (hypot(px, pz) > rim) continue
      const y = 0.06 + t * ((blade ? 4.4 : 6.3) + noise[key + 3] * 7.8 - 22 * t)
      if (y < 0) continue
      const w =
        (1 - s(0.18, 0.51, t)) * (blade ? 0.13 : 0.027) * (1.03 + 1.25 * noise[key + 4]) * strength
      gem(
        px,
        y,
        pz,
        w,
        w * (1.8 + noise[key + 5] * 3.72),
        w * 0.29,
        1.18 + t * 5.7,
        angle,
        noise[key + 6] + t * 7.1,
        k % 2 ? 0x86ccff : 0xd3f6ff,
      )
      if (!blade) spark(px, y, pz, w * 5.53, 1, 0.05, 0.69, age + k)
    }
  }
  return (a, budget) => {
    mesh.count = 0
    if (a?.id === 'palace')
      for (let i = 0; i < a.spots.length; i++) {
        const m = a.spots[i],
          d = a.t - m.time
        if (d < -1.2 || d > 0.98 || m.i < a.clearedBeats || m.i === a.spots[i - 1]?.i) continue
        if (m.refuge) {
          const life = gate(d, -0.78, -0.54, -0.03, 0.16)
          for (let j = 0; j < 4; j++) {
            const x = j % 2 ? 0 : j ? -m.w : m.w
            const z = j % 2 ? (j === 1 ? m.h : -m.h) : 0
            spark(m.x + x * m.c + z * m.s, 0.115, m.z - x * m.s + z * m.c, 0.69, 1, 0.09, life, a.t + j)
          }
        }
        for (let j = 0; j < score[m.i].length; j++) blade(a, m, i, j, d, budget)
      }
    mesh.visible = mesh.count > 0
    if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
  }
}
