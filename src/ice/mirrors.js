import * as T from 'three'
import { atelier, enamel, exhibit } from './enamel'
import { smooth as s } from '../combat'
const { sin, cos, PI, max } = Math

// Six ice mirrors count off the six phrases. Each is a lancet arch with
// a silver bezel, open tracery, a central diamond and its own moving glass.
function lancet(small) {
  const { grid, plume, finish } = atelier(small)
  const half = (y) => 0.432 * (1 - 0.13 * y * y) * Math.sqrt(max(0, 1 - y ** 8)) * (1 - 0.51 * y ** 12)
  grid(
    48,
    2,
    0x92d2fc,
    5,
    (t, a, c, b, j) => {
      const y = t * 2 - 1
      return [(2 * j - 1) * half(y), y, 0]
    },
    0,
    false,
  )
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 2; j++)
      grid(58, 6, 0xcef0ff, j ? 7 : 6, (t, a, c, b) => {
        const y = t * 2 - 1
        return [sign * half(y) * (j ? 1.17 : 1) + c * (j ? 0.008 : 0.022), y, 0.024 * b]
      })
    for (const tip of [-1, 1]) {
      const vein = (pts, k = 6) =>
        plume(
          pts.map(([x, y, w]) => [sign * x, tip * y, 0.027, w, w * 0.72]),
          0xeffaff,
          k,
          14,
          6,
          0,
          [0, 0, 1],
        )
      vein([
        [0, 0.85, 0.005],
        [0.18, 0.749, 0.019],
        [0.329, 0.549, 0.025],
        [0.489, 0.51, 0.009],
        [0.54, 0.651, 0.001],
      ])
      vein(
        [
          [0.178, 0.743, 0.006],
          [0.26, 0.69, 0.019],
          [0.27, 0.77, 0.007],
          [0.211, 0.762, 0.002],
        ],
        7,
      )
      vein([
        [0, 0.76, 0.003],
        [0.098, 0.918, 0.023],
        [0.036, 1.035, 0.019],
        [0, 1.19, 0.001],
      ])
      vein(
        [
          [0.39, 0.32, 0.006],
          [0.56, 0.559, 0.021],
          [0.529, 0.717, 0.011],
          [0.598, 0.879, 0.001],
        ],
        7,
      )
      vein([
        [0.46, 0.02, 0.017],
        [0.515, 0.29, 0.009],
        [0.49, 0.396, 0.001],
      ])
    }
  }
  grid(10, 6, 0x95ecff, 8, (t, a, c, b) => [
    0.058 * sin(t * PI) * c,
    0.783 + 0.29 * t,
    0.03 + 0.055 * b * sin(t * PI),
  ])
  return finish()
}
const glass = `
  if(band.x<5.5){
    // Project the current character pass into local glass coordinates.
    // These are live, reversed portraits, including her costume and pose.
    vec4 centre=viewMatrix*vec4(0.,albedo.x,0.,1.);
    centre.xy+=vec2(-model.x*2.14,model.y*1.35);
    vec4 projected=projectionMatrix*centre;
    vec2 lookup=projected.xy/max(.01,projected.w)*.5+.5;
    vec4 portrait=texture2D(sceneMap,clamp(lookup,.002,.998));
    vec3 sky=texture2D(sceneMap,clamp(vec2(1.-uv.x,uv.y+.09)+R.xy*.05,.001,.999)).rgb;
    float luma=dot(portrait.rgb,vec3(.24,.65,.11));
    float glint=pow(max(.0001,1.-abs(model.y+model.x*1.61-.86*cos(3.3*play+albedo.g))),24.);
    float mirror=1.-smoothstep(.19,.43,abs(model.x));
    vec3 hue=mix(vec3(.032,.15,.31),vec3(.091,.061,.24),albedo.g);
    c=hue*.42+sky*.17+vec3(.43,.71,.94)*luma*mirror*.94;
    c+=vec3(.27,.57,.85)*(.18*sq(model.y)+glint*.56+.26*sq(model.x*2.2));
    vec4 frostMark=texture2D(frost,model.xy*.32+albedo.g*.32);
    float crack=pow(max(.0001,1.-frostMark.r),6.);
    c+=vec3(.62,1.44,1.73)*crack*albedo.z;
  }else{
    vec3 metal=band.x<6.5?vec3(.4,.73,1.14):vec3(.89,.64,.36);
    c=metal*(.08+.49*key+.32*sheen+.52*strand+.32*fres+1.7*spec);
    if(band.x>7.5)c=vec3(.09,.85,1.54)*(.61+sheen+.43*strand);
    c+=metal*albedo.z*.47;
    if(band.x>8.5){
      float along=model.y/1.66;
      float u=abs(model.x-.26*along*along);
      float fuller=1.-smoothstep(.008,.023,u);
      float glint=exp(-abs(along-.54-.56*cos(play*4.8))*41.);
      c=mix(vec3(.016,.067,.29),vec3(.25,.62,.93),.14+.54*strand+.18*sheen);
      c+=vec3(.54,1.24,1.73)*(.62*fuller+.43*glint+.74*smoothstep(.041,.062,u));
      c+=vec3(.12,.23,.26)*flake.b;
    }
    if(band.x>9.5)c=mix(vec3(.011,.023,.087),vec3(.69,.41,.19),smoothstep(.72,.94,cos(model.y*216.)));

  }
`
function saber(small) {
  const { grid, plume, finish } = atelier(small)
  grid(29, 6, 0xecfaff, 9, (t, a, c, b) => {
    const w = 0.066 * (1 - t ** 6) * (0.76 + 0.34 * sin(t * PI))
    return [c * w + 0.26 * t * t, t * 1.66, 0.024 * b * (1 - t)]
  })
  for (const sign of [-1, 1])
    plume(
      [
        [0, -0.09, 0, 0.002],
        [0.11 * sign, 0.026, 0, 0.042],
        [0.28 * sign, 0.17, 0, 0.002],
      ],
      0xffffff,
      7,
      8,
      5,
    )
  plume(
    [
      [0, -0.298, 0, 0.015],
      [0, -0.186, 0, 0.026],
      [0, 0.077, 0, 0.019],
    ],
    0x7997b3,
    10,
    8,
    6,
  )
  for (const sign of [-1, 1]) {
    plume(
      [
        [0, 0.267, 0, 0.001],
        [0.039 * sign, 0.019, 0.045, 0.018],
        [0.089 * sign, -0.041, 0, 0.012],
        [0.256 * sign, 0.138, 0, 0.001],
      ],
      0xffffff,
      7,
      12,
      6,
    )
    plume(
      [
        [0, -0.076, 0.036 * sign, 0.001],
        [0, 0.023, 0.036 * sign, 0.052],
        [0, 0.169, 0.036 * sign, 0.001],
      ],
      0xffffff,
      8,
      8,
      6,
    )
  }
  plume(
    [
      [0, -0.395, 0, 0.001],
      [0, -0.306, 0, 0.052],
      [0, -0.25, 0, 0.007],
    ],
    0xffffff,
    7,
    9,
    6,
  )
  return finish()
}
export function mirrors(ctx) {
  const mat = enamel(ctx, {}, '', 'albedo=instanceColor;', glass)
  const panes = exhibit(ctx, 'Mirrorblade · gallery', lancet(ctx.pipe.touch), mat, 6)
  const swords = exhibit(ctx, 'Mirrorblade · sabres', saber(ctx.pipe.touch), mat, 4)
  const temp = new T.Object3D(),
    light = new T.Color(),
    pos = new T.Vector3()
  for (const mesh of [panes, swords]) {
    mesh.setColorAt(0, light)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  }
  const { spark, gem, noise, boss, stage } = ctx
  function send(mesh, side, hit) {
    temp.updateMatrix()
    mesh.setMatrixAt(mesh.count, temp.matrix)
    mesh.setColorAt(mesh.count++, light.setRGB(1.16 + boss.root.position.y, side, hit))
  }
  function blade(hand, size, side) {
    const sign = side === 0 ? 1 : -1
    // The hilt rests across the knuckles, from little finger to index.
    hand.getWorldQuaternion(temp.quaternion)
    temp.rotateX(-sign * PI * 0.5)
    pos
      .set(-0.022 * sign, 0.074, 0)
      .applyMatrix4(hand.matrixWorld)
      .sub(stage.root.position)
    temp.position.copy(pos)
    temp.translateY(0.164 * size)
    temp.scale.setScalar(size)
    send(swords, side, 0)
  }
  function gallery(a, t, budget) {
    for (let i = 0; i < 6; i++) {
      const d = t - a.beats[i],
        side = i % 2 ? 1 : -1
      if (d > 0.96) continue
      const row = 2 - Math.floor(i * 0.5)
      const start = 0.28 + 0.141 * row
      const rise = s(start, start + 0.81, t)
      if (rise < 0.01) continue
      const spread = s(start + 0.22, start + 1.08, t)
      const dx = side * (1.49 + 2.04 * row) * (0.11 + 0.89 * spread)
      const dz = -2.76 + 0.39 * row * row + 0.098 * sin(1.71 * t + i)
      const x = a.x + a.c * dx + a.s * dz,
        z = a.z - a.s * dx + a.c * dz
      const size = (2.19 - 0.263 * row) * rise
      const y = 0.24 + (2.93 - 0.54 * row) * rise + 0.15 * cos(2.31 * t + i)
      const yaw = a.yaw - side * (0.12 * row + 1.55 * (1 - spread)) + 0.14 * cos(1.87 * t + i)
      const angle = -side * (0.04 + 0.19 * row + 0.066 * sin(2.33 * t + i))
      if (d < 0.028) {
        temp.position.set(x, y, z)
        temp.rotation.set(0.04, yaw, angle, 'YXZ')
        temp.scale.set(size * (0.001 + 0.999 * spread), size, size)
        send(panes, i % 2, s(-0.39, 0.017, d))
        spark(
          x - sin(angle) * size * cos(yaw),
          y + size * 1.06,
          z + sin(angle) * size * sin(yaw),
          0.38,
          1,
          0.16,
          0.84 * rise,
          0.13 + t * 0.34,
        )
      } else {
        // The glass keeps its velocity when the frame breaks.
        for (let j = 0; j < 104 * budget; j++) {
          const k = 421 + i * 475 + j * 4,
            r = noise[k],
            u = noise[k + 1] - 0.5,
            v = noise[k + 2] - 0.5
          const life = 1 - s(0.18, 0.57 + r * 0.37, d)
          const dx = u * (size * 0.86 + 6 * d),
            dy = v * size * 1.91 + d * (2.8 + r * 4) - 9 * d * d
          const X = x + dx * cos(yaw) - dy * sin(angle) + side * d,
            Z = z - dx * sin(yaw) + d * (1 + r * 5)
          const w = (0.017 + 0.111 * noise[k + 3]) * life
          gem(
            X,
            y + dy,
            Z,
            w,
            w * (1.5 + r * 2.7),
            0.28 * w,
            j + d * 6,
            yaw + d * 4,
            angle + d * j * 0.11,
            j % 6 ? 0xa1cdef : 0xfbffff,
          )
          if (j % 4 === 2) spark(X, y + dy, Z, w * 3.1, 1, 0.08, life * 0.51, r)
        }
      }
    }
  }
  return {
    reset() {
      panes.count = swords.count = 0
    },
    gallery,
    blade,
    fly(x, y, z, yaw, amount) {
      temp.position.set(x, y, z)
      temp.rotation.set(-0.73, yaw, 0.22, 'YXZ')
      temp.scale.setScalar(amount * 1.55)
      send(swords, 0.54, 1 - amount)
    },
    flush() {
      panes.visible = panes.count > 0
      swords.visible = swords.count > 0
      if (panes.visible) panes.instanceMatrix.needsUpdate = panes.instanceColor.needsUpdate = true
      if (swords.visible) swords.instanceMatrix.needsUpdate = swords.instanceColor.needsUpdate = true
    },
  }
}
