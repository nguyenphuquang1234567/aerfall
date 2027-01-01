// Faceted blades, a flower with independently hinged petals and the same
// six-branch crystal at fingertip and architectural scales. One batch per die.
import * as T from 'three'
import { TAU } from '../mesh'
import { rim } from '../rift/duel'
import { gate } from './actor'
import { smooth as s } from '../combat'
import { atelier, enamel, exhibit } from './enamel'
import { rimeMap, rimeCluster, rimeGlass, rimeCut, icePhase } from './rime'
import { clipLane, ridgeCells } from './polarSpan'
import { crystalShape } from './sigil'
import { shoreline } from './lake'
const { sin, cos, PI, pow, max, min, exp } = Math

// Twelve suspended cusps and hooked filigree growing away from the
// underside of the snow crystal. Ribs bend up toward the incoming dragon.
function canopy(small) {
  const { plume, finish } = atelier(small)
  for (let j = 0; j < 12; j++) {
    const p = (j * TAU) / 12
    function spur(values, sign) {
      const path = values.map(([r, x, z, w]) => [
        r * sin(p) + sign * x * cos(p),
        r * cos(p) - sign * x * sin(p),
        z,
        w,
        w * 0.76,
      ])
      plume(path, 0xa5eaff, 5, 12, 4, 0, [0, 0, 1])
    }
    for (const sign of [-1, 1]) {
      spur(
        [
          [0.14, 0, 0, 0.001],
          [0.36, 0.1, 0.017, 0.012],
          [0.63, 0.07, 0.02, 0.009],
          [0.84, 0.12, 0.04, 0.015],
          [1.11, 0, 0, 0.001],
        ],
        sign,
      )
      spur(
        [
          [0.59, 0, 0.08, 0.001],
          [0.68, 0.109, 0.107, 0.009],
          [0.75, 0.195, 0.13, 0.012],
          [0.87, 0.167, 0.096, 0.001],
        ],
        sign,
      )
      spur(
        [
          [0.84, 0.12, 0.03, 0.002],
          [0.95, 0.19, 0.026, 0.016],
          [0.96, 0.25, 0.025, 0.005],
          [0.89, 0.271, 0.011, 0.001],
        ],
        sign,
      )
    }
    spur(
      [
        [0.94, 0, -0.01, 0.001],
        [1.02, 0, 0.022, 0.028],
        [1.09, 0, -0.01, 0.018],
        [1.14, 0, -0.34 - 0.19 * (j % 2), 0.001],
      ],
      1,
    )
  }
  return finish()
}
function lotusBlade(small) {
  const { grid, finish } = atelier(small)
  // Closed, cupped cross section. The raised keel and two curved planes
  // bend away from the centre, then curl back in at the sharp tip.
  grid(32, 14, 0x9df4ff, 5, (t, a, c, b) => {
    const width = (0.035 + 0.31 * pow(sin(PI * t), 0.72)) * (1 - t ** 12)
    const curl = 0.19 * sin(PI * t) - 0.155 * t * t
    return [width * c, t, curl + width * (0.16 * b + 0.41 * c * c + 0.085 * exp(-Math.abs(c) * 19))]
  })
  return finish()
}

function rapier(small) {
  const { grid, plume, finish } = atelier(small)
  // Positive Y runs from the ring pommel through the quillons to the point.
  grid(16, 6, 0xcdecff, 6, (t, a, c, b) => {
    const r = (0.055 + 0.036 * exp(-12 * t) + 0.018 * sin(PI * t)) * (1 - t ** 4)
    return [r * c, t, 0.039 * b * (1 - t ** 5)]
  })
  for (const sign of [-1, 1]) {
    const wing = (p, band) =>
      plume(
        p.map(([x, y, w]) => [sign * x, y, 0, w, 0.55 * w]),
        0xacdfff,
        band,
        9,
        5,
        0,
        [0, 0, 1],
      )
    wing(
      [
        [0, 0.04, 0.034],
        [0.105, 0.005, 0.039],
        [0.15, 0.028, 0.029],
        [0.216, 0.147, 0.001],
      ],
      7,
    )
    wing(
      [
        [0, 0.012, 0.011],
        [0.112, -0.038, 0.017],
        [0.147, -0.088, 0.001],
      ],
      8,
    )
    wing(
      [
        [0.021, 0.024, 0.012],
        [0.032, 0.191, 0.01],
        [0.001, 0.47, 0.001],
      ],
      8,
    )
  }
  plume(
    [
      [0, -0.32, 0, 0.001],
      [0, -0.26, 0, 0.045],
      [0, -0.21, 0, 0.018],
      [0, -0.01, 0, 0.029],
      [0, 0.14, 0, 0.001],
    ],
    0x649eff,
    7,
    12,
    7,
  )
  return finish()
}

const cutGlass = `
  vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+vec3(.0000001));
  if(dot(v,N)<0.)N=-N;
  vec3 ref=reflect(-v,N);
  float height=band.z, side=abs(cos(band.w*6.283185));
  float sweep=dot(ref,vec3(-.46,.71,-.38));
  vec2 tc=model.xy*vec2(1.,.29)+.064*ref.xy+albedo.z;
  vec4 veins=texture2D(frost,tc);
  vec3 below=min(texture2D(sceneMap,clamp(uv+ref.xy*.025,.001,.999)).rgb,vec3(1.3));
  float border=smoothstep(.81,.99,side);
  float cracks=pow(max(.0001,1.-veins.r),8.);
  float pearl=pow(max(.0001,1.-abs(sweep+.29)),11.);
  float sheet=smoothstep(.27,.91,ref.y-.44*ref.x);
  float glint=exp(-abs(height-.49-.49*sin(4.7*play+albedo.z*7.)+.18*model.x)*21.);
  vec3 steel=vec3(.027,.124,.34);
  vec3 body=vec3(.12,.54,1.05);
  vec3 ice=vec3(.7,1.51,1.86);
  float l=.21+height*.42+.19*sheet+.17*strand+.11*veins.b;
  c=mix(steel,body,l*l)+below*.22;
  c+=ice*(.31*fres+.31*pearl+.13*glint+.21*cracks+.58*border+.77*spec);
  if(band.x<5.5){
    float x=abs(model.x);
    float k=height-x*(.91+.37*height)+x*x*.62;
    float branch=abs(fract(6.*k-.12)-.5);
    float fern=exp(-branch*32.)*smoothstep(.95,.99,1.-x*.19);
    float vein=exp(-x*117.)+.54*fern*(1.-smoothstep(.11,.28,x));
    float etch=abs(fract(k*21.+.013*veins.g)-.5);
    float stria=exp(-etch*23.);
    c=mix(c,below*vec3(.45,.74,.96),.25*(1.-border));
    c+=ice*(.26*vein+.041*stria+.17*border+.12*sq(height)+.3*glint*border);
    float ribs=exp(-abs(fract(k*19.+veins.g*.06)-.5)*34.)*(1.-smoothstep(.15,.31,x));
    c=c*vec3(.34,.42,.63)+ice*(.28*vein+.23*glint*border+.12*ribs);
    c+=vec3(.36,.22,.48)*exp(-abs(height-.82)*5.)*(.43*border+.17*pearl);
  }else if(band.x<6.5){
    float fuller=exp(-abs(model.x)*131.);
    c=mix(c,vec3(.006,.06,.34)+body*.32,.47*(1.-border));
    c+=ice*(.67*fuller+.22*border+height*height*.43);
  }else if(band.x<7.5)c=c*.41+ice*(.28+.35*sheet+.76*border);
  else c=vec3(1.1,.72,.31)*(.27+.65*sheet+.71*spec+.33*strand);
  c+=ice*albedo.g*(.064+.12*height+.17*cracks+.21*border);
  c=mix(c,texture2D(sceneMap,uv).rgb,.82*(1.-smoothstep(1.,3.4,z)));
  if(albedo.x < .999) {
    float salt=.42*veins.g+.41*veins.b+.17*veins.r;
    float line=albedo.x*1.17-.12-salt;
    if(line<0.)discard;
    c+=ice*exp(-line*31.)*.57;
  }
`
const flakeGlass = `
  vec3 tint=mix(vec3(.035,.34,.85),vec3(.38,1.15,1.57),.19+.42*key+.21*strand+.22*sheen);
  float r=length(model.xy);
  float front=1.15*albedo.x-r;
  if(front<0.)discard;
  c=tint+vec3(.58,.92,1.23)*(.43*fres+.61*spec+.23*flake.g+.23*albedo.g+exp(-front*37.));
  // Anisotropic planes along each branch. Keep the rims hot, while
  // the interior still reflects the colour of the sky under the crown.
  float ridge=abs(cos(band.w*6.283185));
  vec3 under=min(vec3(1.62),texture2D(sceneMap,clamp(uv+.026*R.xy,.001,.999)).rgb);
  float tilt=.34+.29*strand+.38*fres+.29*sheen+.34*smoothstep(.84,.97,ridge);
  c=mix(c,c*tilt+under*.21+vec3(.29,.61,.88)*pow(max(.0001,1.-flake.r),8.),smoothstep(.39,.77,z));
  c*=mix(vec3(.27,.44,.64),vec3(1.),smoothstep(.1,1.18,albedo.g));
`
export function frostwork(ctx, mist) {
  const { pipe, spark, noise, gem } = ctx
  const dummy = new T.Object3D(),
    color = new T.Color(),
    up = new T.Vector3(0, 1, 0),
    axis = new T.Vector3()
  const puff = new T.Vector3()
  const pools = []
  const iceTint = rimeMap()
  function batch(name, shape, count, style = cutGlass) {
    const material =
      typeof style === 'string' ? enamel(ctx, {}, '', 'albedo=instanceColor;', style) : style
    const m = exhibit(ctx, name, shape, material, count)
    m.setColorAt(0, color)
    m.instanceColor.setUsage(T.DynamicDrawUsage)
    m.count = 0
    pools.push(m)
    return (life, light, seed = 0) => {
      if (life < 0.002 || m.count >= count) return
      dummy.updateMatrix()
      m.setMatrixAt(m.count, dummy.matrix)
      m.setColorAt(m.count++, color.setRGB(life, light, seed))
    }
  }
  // Instance color holds life, flash and a seed. The integer part of
  // the last channel distinguishes the arena rim (0), lanes (2/4),
  // flashing Solstice ice (5), individuals (6), opening pair (7) and high altar (8).
  const iceMaterial = enamel(
    ctx,
    { iceTint },
    shoreline,
    rimeCut,
    rimeGlass,
    'uniform sampler2D iceTint;',
  )
  const petal = batch('Mirror Sea · crystal lotus', lotusBlade(pipe.touch), 82)
  const fan = rimeCluster(pipe.touch)
  const spine = batch('Solstice · pressure ridge', fan, pipe.touch ? 128 : 192, iceMaterial)
  // Six shoulders, each at most a full diameter long. Use the lighter
  // sculpt for the low flanks, retaining the high cuts on the centre line.
  const shoulders = batch(
    'Solstice · ridge flanks',
    pipe.touch ? fan : rimeCluster(true),
    6 * (ridgeCells({ start: -rim, end: rim }, pipe.touch) + 1),
    iceMaterial,
  )
  // Three complete diameters, including the intersections at both ends.
  const cusp = batch('Rime · ice cusps', fan, pipe.touch ? 96 : 120, iceMaterial)
  const throne = batch('Rime · high altar', rimeCluster(pipe.touch, true), 1, iceMaterial)
  const sword = batch('Solstice · rapiers', rapier(pipe.touch), 144)
  const ice = batch('Solstice · snow crystal', crystalShape(pipe.touch), 4, flakeGlass)
  const ribs = batch('Solstice · vaulted crystal', canopy(pipe.touch), 1, flakeGlass)
  // A whole print or six-ray strike moves as one piece. Its tallest fan
  // is 4.29 m. Allow for the extra tip height from per-blade variation.
  const formationHeight = 4.3
  function drop(phase, height) {
    return height * 1.2 * max(0, phase - 1)
  }
  // Drive the fans through the surface tip-first, keeping enough vertical
  // depth for their facets. Each strike already carries its own powder.
  function freezeFan(x, z, height, yaw, seed, phase, flash, width, flank = false) {
    const life = min(phase, 1)
    const buried = 0.29 * (1 - life) ** 2
    const spread = max(width, height * (0.94 + 0.15 * seed)) * (0.28 + 0.72 * life)
    dummy.position.set(x, -height * buried - drop(phase, formationHeight), z)
    dummy.rotation.set(0, yaw, 0)
    // The lower touch sampling rate leaves more distance along the strip.
    dummy.scale.set(spread, height * (life + buried), flank && pipe.touch ? spread * 1.18 : spread)
    const put = flank ? shoulders : cusp
    put(life, flash * (pipe.reduced ? 0.27 : 1), 5 + seed)
  }
  // One instance carries a family of joined crystals. Rotate the entire
  // fan in the lake plane, keeping every root and its snow at lake level.
  function rime(x, z, height, yaw, seed, phase, light, kind = 6, interval = 0) {
    const life = min(phase, 1)
    if (!interval) height *= life
    if (height < 0.008) return
    // Each fan reaches about 0.26 local units either side at its narrowest.
    // A fixed footprint of at least 2.16 intervals keeps those feet touching
    // during the rise. Only the exposed height follows the wave.
    const spread = max(2.16 * interval, height * (0.94 + 0.15 * seed))
    const sink = interval ? (1 - life) ** 3 : 0
    const y = kind === 0 ? -0.27 : -height * 0.31 * sink
    const depth = kind === 2 || kind === 5 ? formationHeight : height
    dummy.position.set(x, y - drop(phase, depth), z)
    dummy.rotation.set(0, yaw, 0)
    dummy.scale.set(spread, interval ? height * (life + 0.24 * sink) : height, spread)
    const put = kind === 8 ? throne : kind >= 6 ? cusp : spine
    put(life, light, kind + seed)
    // Blown snow is shared with the breath volume. It rolls in front of
    // the buried stones and behind the blades, only while they are up.
    if (kind === 0 || height < 0.65) return
    const age = ctx.u.play.value
    const crown = kind === 8
    const count = crown ? (pipe.touch ? 12 : 31) : !interval && kind >= 6 && height > 1.56 ? 5 : 1
    for (let j = 0; j < count; j++) {
      const i = 6017 + 5 * j
      const a = TAU * (noise[i] + seed) + age * 0.78
      const r = height * (0.21 + noise[i + 1] * 0.19)
      const y = 0.12 + noise[i + 3] * height * (crown ? 0.135 : 0.079)
      puff.set(x + cos(a) * r, y, z + sin(a) * r)
      const alpha = life * (1 - max(0, phase - 1)) * (crown ? 0.24 : 0.17 + 0.06 * light)
      mist.shed(
        puff,
        (crown ? 0.22 : 0.36) * height * (0.61 + 0.84 * noise[i + 2]),
        age * 0.72,
        alpha,
        a * 0.47,
        noise[i + 4] + seed,
      )
    }
  }
  function flake(x, y, z, yaw, roll, pitch, r, life, hot) {
    dummy.position.set(x, y, z)
    dummy.rotation.set(pitch, yaw, roll, 'YXZ')
    dummy.scale.setScalar(r)
    ice(life, hot)
    if (r > 5) {
      dummy.rotateZ(0.21 * sin(ctx.u.play.value))
      ribs(life, 0.19)
    }
  }
  // Target is the actual tip position. Keep the hilt behind it.
  function blade(x, y, z, dx, dy, dz, len, w, spin, life, light, seed) {
    if (len < 0.005 || life < 0.002) return
    axis.set(dx, dy, dz).normalize()
    dummy.position.set(x, y, z).addScaledVector(axis, -len)
    dummy.quaternion.setFromUnitVectors(up, axis)
    dummy.rotateY(spin)
    dummy.scale.set(len * w, len, len * w)
    sword(life, light, seed)
  }
  function bloom(x, z, yaw, t, radius, end, budget) {
    if (t < -0.36 || t > end) return
    const light = gate(t, -0.28, 0.07, 0.26, 0.92)
    const life = 1 - s(end - 0.84, end, t)
    const rows = pipe.touch ? 3 : 4
    for (let j = 0; j < rows; j++) {
      const n = 12 - j * 2
      for (let k = 0; k < n; k++) {
        const i = j * 17 + k
        const delay = 0.079 * (1 + sin(7.1 * i))
        const u = t - delay + j * 0.061
        const grow = s(-0.18, 0.42, u)
        const unfold = s(-0.061, 0.71 + 0.091 * j, u)
        const d = radius * (1 - 0.123 * j + 0.073 * noise[i]) * grow
        if (d < 0.005) continue
        const dir = yaw + (TAU * (k + 0.24 * j)) / n + 0.17 * j
        const facing = s(-0.21, 0.88, cos(dir - yaw))
        const spread = (1.29 - 0.133 * j + 0.091 * noise[81 + i] + 0.18 * facing) * (0.89 * unfold + 0.11)
        const tip = 0.038 + 0.01 * sin(t * 3 + i)
        dummy.position.set(x + 0.046 * d * sin(dir), -0.05 + tip + 0.01 * j, z + 0.046 * d * cos(dir))
        dummy.rotation.set(
          spread,
          dir,
          0.052 * sin(i * 7.7) + 0.064 * sin(4 * u + i) * (1 - unfold),
          'YXZ',
        )
        dummy.scale.set(d * (0.89 + 0.052 * j), d, d * 0.84)
        petal(life, 0.92 * light + 0.08, noise[i])
        const ht = d * (cos(spread) + 0.087 * sin(spread))
        const r = d * (sin(spread) - 0.087 * cos(spread) + 0.046)
        spark(
          x + r * sin(dir),
          ht,
          z + r * cos(dir),
          0.23 + 0.16 * noise[i],
          1,
          0.08,
          life * (0.27 + 0.46 * sin(2.54 * t + i) ** 6),
          dir + t * 0.21,
        )
      }
    }
    ctx.breath(x, z, radius * 0.71, t + 1, life * 0.42)
    for (let i = 0; i < 122 * budget; i++) {
      const l = (noise[535 + i] + 0.56 * (t + 1)) % 1,
        dir = TAU * noise[172 + i] + l * 0.32
      const r = radius * (0.27 + 0.68 * noise[321 + i])
      const w = sin(PI * l) * life
      const X = x + r * sin(dir),
        Z = z + r * cos(dir),
        Y = 0.22 + l * 3.5
      gem(X, Y, Z, 0.022 * w, 0.077 * w, 0.016 * w, dir, t + i, l * 6, 0x79bfff)
      spark(X, Y, Z, 0.15 * w, 1, 0.03, w * 0.85, i)
    }
  }
  // Keep the original sculpt, snow and glass. Turn each fan along the
  // strike so its wide side interlocks with its two neighbours.
  function ridge(x, z, yaw, step, height, seed, life, light, kind = 6) {
    if (life < 0.003) return
    const key = Math.floor(7890 * seed)
    const lean = 0.48 * sin(1.83 * x + 1.61 * z) + 1.54 * (noise[key] - 0.5)
    const angle = yaw + lean + (noise[key + 5] < 0.18 ? -0.5 : 0.5) * PI
    rime(x, z, height, angle, seed, life, light, kind, step)
  }
  const span = { start: 0, end: 0 }
  // A short pressure front opens outwards. The ice next to the lock
  // sinks first, leaving time to return to the next blue refuge.
  function track(m, d) {
    if (d < 0 || d > 0.53 || !clipLane(m, 0, span)) return
    const steps = ridgeCells(span, pipe.touch)
    const step = (span.end - span.start) / steps
    for (let i = 0; i <= steps; i++) {
      const k = 2330 + i + 117 * m.i
      const l = span.start + i * step
      const far = s(1.64, 4.29, Math.abs(l))
      const age = d - Math.min(0.085, 0.006 * Math.abs(l))
      const life = icePhase(age, 0, 0.055, 0.168 + far * 0.046, 0.294 + far * 0.098)
      if (life < 0.003) continue
      const flare = 0.5 + 0.5 * cos(l * 1.43 + 1.53 * m.i)
      const height = (0.9 + 0.1 * far) * (1.83 + 0.49 * flare + 0.77 * noise[k] ** 2)
      ridge(
        m.x + m.s * l,
        m.z + m.c * l,
        m.yaw + (l < 0 ? PI : 0),
        step,
        height,
        noise[k + 14],
        life,
        exp(-age * 11),
        4,
      )
    }
  }
  // Each edge has its own intersections with the lake, especially when
  // the strike is aimed near the rim. Stagger the two banks along the cut.
  function freezeFlanks(line, n, a, t, lower) {
    for (let sign = -1; sign <= 1; sign += 2) {
      const side = sign * line.w * 0.61
      if (!clipLane(line, side, span)) continue
      const steps = ridgeCells(span, pipe.touch)
      const step = (span.end - span.start) / steps
      for (let j = 0; j <= steps; j++) {
        const key = 6240 + n * 389 + sign * 87 + j
        const shift = j === 0 || j === steps ? 0 : sign * 0.19 + 0.18 * (noise[key] - 0.5)
        const l = span.start + step * (j + shift)
        const u = t - 0.0077 * Math.abs(l) - 0.035 - 0.023 * noise[key + 39]
        const rise = s(-0.071, 0.135, u)
        if (rise < 0.003) continue
        const x = line.x + line.s * l + line.c * side
        const z = line.z + line.c * l - line.s * side
        const yaw = line.yaw + (sign > 0 ? PI : 0) + 1.45 * (noise[key + 51] - 0.5)
        const clearance = 0.56 + 0.44 * s(1.6, 4.21, Math.hypot(x - a.x, z - a.z))
        const h = 1.24 + 0.87 * noise[key + 72] ** 2 + 0.25 * cos(1.18 * l + sign)
        freezeFan(
          x,
          z,
          h * clearance,
          yaw,
          noise[key + 119],
          rise + lower,
          0.73 * gate(u, -0.027, 0.024, 0.059, 0.179),
          1.09 * line.w,
          true,
        )
      }
    }
  }
  // Keep the six tips on the true intersections, including off-centre casts.
  function burst(a, m, t, budget) {
    const lower = s(a.finalHold + 0.04, a.finalHold + 0.58, t)
    const life = 1 - lower
    if (t < -0.105 || life <= 0) return
    const winter = a.id === 'solstice'
    for (let n = 0; n < 3; n++) {
      const line = a.spots[a.spots.length - 3 + n]
      if (winter) freezeFlanks(line, n, a, t, lower)
      if (!clipLane(line, 0, span)) continue
      const steps = ridgeCells(span, pipe.touch)
      const step = (span.end - span.start) / steps
      for (let k = 0; k <= steps; k++) {
        const key = 4310 + n * 613 + k
        const l = span.start + step * k
        const x = line.x + line.s * l
        const z = line.z + line.c * l
        const v = t - 0.0077 * Math.abs(l)
        const grow = s(-0.071, 0.135, v)
        if (grow < 0.003) continue
        const flare = exp(-max(0, v - 0.018) * 9.7)
        const crest = 0.52 + 0.48 * cos(l * 1.27 + n * 3.1)
        const size = 2.25 + 1.11 * noise[key] ** 2 + 0.73 * crest ** 2
        const clearance = winter ? 0.56 + 0.44 * s(1.6, 4.21, Math.hypot(x - a.x, z - a.z)) : 1
        const h = size * clearance
        ridge(
          x,
          z,
          line.yaw + (l < 0 ? PI : 0),
          step,
          h,
          noise[key + 39],
          grow + lower,
          winter ? gate(v, -0.027, 0.024, 0.059, 0.179) * (pipe.reduced ? 0.27 : 1) : flare * grow,
          winter ? 5 : 2,
        )
        spark(x, 0.17, z, 1.43, 0, 0.03, (0.047 + 0.18 * flare) * life, l)
        if (v >= 0 && v < 0.64) {
          const w = 0.027 + 0.072 * noise[key + 38]
          const air = v * (4.91 + 4 * noise[key + 40] - 11 * v)
          if (air > 0) {
            gem(x + v * line.s, air, z + v * line.c, w, w * 3.4, w, n + v * 8, k, v * 7, 0xc6edff)
            spark(x + v * line.s, air, z + v * line.c, w * 3.9, 1, 0.1, 0.41 * life, l)
          }
        }
      }
    }
    if (t >= 0) ctx.shatter(m.x, 0.1, m.z, t, 2.68, 0, 1960, true)
    spark(m.x, 1.1, m.z, 3.81, 2, 0, s(-0.1, 0.1, t) * life * 0.27)
  }
  // The same seams from the eruption continue in tilted clusters beyond
  // the rim. Keep their feet outside the playable lake on every bearing.
  function ridges(a) {
    if (!a?.hardOnly) return
    const w = icePhase(a.t, 0.02, 1.24, a.length - 1.08, a.length)
    if (w < 0.003) return
    for (let j = 0; j < (pipe.touch ? 19 : 33); j++) {
      const base = j * 2.4,
        r = 14.93 + noise[j + 87] * 3.91
      const angle = base + 0.12 * noise[j + 61]
      const size = 1.92 + 5 * noise[j + 145] ** 2
      rime(r * sin(angle), r * cos(angle), size, angle + j * 1.34, noise[j], w, 0, 0)
    }
  }
  return {
    flake,
    rime,
    freezeFan,
    ridge,
    blade,
    bloom,
    track,
    burst,
    ridges,
    dispose() {
      iceTint.value.dispose()
    },
    reset() {
      for (const m of pools) m.count = 0
    },
    flush() {
      for (const m of pools) {
        m.visible = m.count > 0
        if (m.visible) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true
      }
    },
  }
}
