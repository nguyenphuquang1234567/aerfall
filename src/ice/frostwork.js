// Faceted blades, a flower with independently hinged petals and the same
// six-branch crystal at fingertip and architectural scales. One batch per die.
import * as T from 'three'
import { TAU } from '../mesh'
import { gate } from './actor'
import { smooth as s } from '../combat'
import { atelier, enamel, exhibit } from './enamel'
import { crystalShape } from './sigil'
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
    const curl = 0.13 * sin(PI * t) - 0.11 * t * t
    return [width * c, t, curl + width * (0.22 * b + 0.31 * c * c)]
  })
  return finish()
}

// Long prism, staggered shoulders and an offset chisel point.
function lance() {
  const { grid, finish } = atelier(false)
  grid(3, 6, 0x65ceff, 9, (t, a, c, b) => {
    const w = t < 0.15 ? 0.68 : t < 0.6 ? 1 : t < 0.9 ? 0.62 : 0.001
    const h = t < 0.15 ? 0 : t < 0.6 ? 0.23 + 0.07 * c : t < 0.9 ? 0.81 + 0.076 * b : 1
    return [w * c + 0.29 * h * h, h, w * b * 0.83 + 0.18 * h]
  })
  return finish()
}
const splinter = `
  vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+vec3(1.e-6));
  vec3 ref=reflect(-v,N);
  vec3 sky=texture2D(sceneMap,clamp(uv+ref.xy*.038,.001,.999)).rgb;
  float slope=.5+.5*dot(ref,vec3(-.63,.66,.37));
  float y=model.y;
  float cut=abs(fract(band.w*6.+.5)-.5);
  float bevel=exp(-cut*42.);
  float seam=pow(max(.001,1.-flake.r),9.);
  float striae=abs(sin((model.x+.39*model.z-.39*y)*39.+.83*flake.g));
  float rim=smoothstep(.72,.83,y);
  float age=y+.66*flake.b-1.67*albedo.x;
  if(age>0.)discard;
  c=mix(vec3(.005,.023,.113),vec3(.078,.44,.81),slope*slope+.17*y)+sky*.12;
  c+=vec3(.31,.84,1.33)*(.41*bevel+.29*rim+.21*seam+.11*pow(striae,8.)+.48*albedo.g+.52*exp(age*24.));
  c+=vec3(.64,.73,1.04)*pow(max(.001,slope),16.);
  float shoreline=smoothstep(13.55,14.33,length(wp.xz+offset));
  c=mix(c,c*vec3(.22,.23,.3)+vec3(.044,.1,.18)*exp(-wp.y),shoreline);
`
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
    float k=height-x*.82;
    float branch=abs(fract(6.*k-.12)-.5);
    float fern=exp(-branch*32.)*smoothstep(.95,.99,1.-x*.19);
    float vein=exp(-x*117.)+.54*fern*(1.-smoothstep(.11,.28,x));
    float etch=abs(fract(k*21.+.013*veins.g)-.5);
    float stria=exp(-etch*23.);
    c=mix(c,below*vec3(.45,.74,.96),.25*(1.-border));
    c+=ice*(.26*vein+.041*stria+.17*border+.12*sq(height)+.3*glint*border);
    c=c*vec3(.34,.42,.63)+ice*(.21*vein+.21*glint*border);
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
export function frostwork(ctx) {
  const { pipe, spark, noise, gem } = ctx
  const dummy = new T.Object3D(),
    color = new T.Color(),
    up = new T.Vector3(0, 1, 0),
    axis = new T.Vector3()
  const pools = []
  function batch(name, shape, count, style = cutGlass) {
    const m = exhibit(ctx, name, shape, enamel(ctx, {}, '', 'albedo=instanceColor;', style), count)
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
  const petal = batch('Mirror Sea · crystal lotus', lotusBlade(pipe.touch), 82)
  const spine = batch('Solstice · pressure ridge', lance(), 400, splinter)
  const sword = batch('Solstice · rapiers', rapier(pipe.touch), 96)
  const ice = batch('Solstice · snow crystal', crystalShape(pipe.touch), 4, flakeGlass)
  const ribs = batch('Solstice · vaulted crystal', canopy(pipe.touch), 1, flakeGlass)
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
        const delay = 0.047 * (1 + sin(7.1 * i))
        const u = t - delay + j * 0.061
        const grow = s(-0.18, 0.42, u)
        const unfold = s(-0.061, 0.71 + 0.091 * j, u)
        const d = radius * (1 - 0.123 * j + 0.073 * noise[i]) * grow
        if (d < 0.005) continue
        const dir = yaw + (TAU * (k + 0.24 * j)) / n + 0.17 * j
        const facing = s(-0.21, 0.88, cos(dir - yaw))
        const spread = (1.29 - 0.133 * j + 0.04 * noise[81 + i] + 0.18 * facing) * (0.89 * unfold + 0.11)
        const tip = 0.038 + 0.01 * sin(t * 3 + i)
        dummy.position.set(x + 0.046 * d * sin(dir), -0.05 + tip + 0.01 * j, z + 0.046 * d * cos(dir))
        dummy.rotation.set(spread, dir, 0.026 * sin(i * 7.7), 'YXZ')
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
  // Upthrust and six staggered ridges breaking along the exact marked axes.
  function burst(a, m, t, budget) {
    const life = 1 - s(0.78, 1.56, t)
    if (t < -0.19 || life <= 0) return
    const start = s(-0.166, 0.097, t)
    for (let j = 0; j < 6; j++) {
      const angle = m.yaw + (j * PI) / 3
      for (let k = 0; k < (pipe.touch ? 4 : 7); k++) {
        const seed = j * 10 + k
        const r = 0.87 + 1.71 * k
        const X = m.x + sin(angle) * r,
          Z = m.z + cos(angle) * r
        if (Math.hypot(X, Z) > 13.37) continue
        const v = t - 0.021 * k
        const h = (1.36 + 4.93 * noise[seed] ** 2) * s(-0.06, 0.24, v)
        if (h <= 0) continue
        for (let b = 0; b < (pipe.touch ? 3 : 4); b++) {
          const offset = (b % 2 ? 1 : -1) * 0.17 * b
          const w = min(0.81, 0.28 * h) * (1 - 0.16 * b)
          dummy.position.set(X + offset * cos(angle), -0.23, Z - offset * sin(angle))
          dummy.rotation.set(0.19 + 0.28 * noise[seed + 63] + b * 0.106, angle, -offset * 1.16, 'YXZ')
          dummy.rotateY(seed + b)
          dummy.scale.set(w, h * (1 - b * 0.157), w)
          spine(life, 0.61 * exp(-max(0, v) * 7), noise[seed + 79])
        }
        spark(X, 0.23, Z, 1.46, 0, 0, 0.34 * life, angle)
      }
    }
    if (t >= 0) ctx.shatter(m.x, 0.1, m.z, t, 3.18, 0, 1960, true)
    spark(m.x, 1.1, m.z, 3.81, 2, 0, start * life * 0.27)
  }
  // The same seams from the eruption continue in tilted clusters beyond
  // the rim. Keep their feet outside the playable lake on every bearing.
  function ridges(a) {
    if (!a?.hardOnly) return
    const w = gate(a.t, 0.02, 1.24, a.length - 1.08, a.length)
    for (let j = 0; j < (pipe.touch ? 19 : 33); j++) {
      const base = j * 2.4,
        r = 14.93 + noise[j + 87] * 3.91
      const angle = base + 0.12 * noise[j + 61]
      const size = (1.92 + 5 * noise[j + 145] ** 2) * w
      if (size < 0.015) continue
      for (let k = 0; k < (pipe.touch ? 3 : 5); k++) {
        const i = j * 5 + k,
          q = 0.48 * sin(j + k * 1.81),
          direction = angle + 0.031 * (k - 2)
        const width = (0.71 + noise[i + 346] * 0.63) * (1 - k * 0.135)
        dummy.position.set(r * sin(direction), -0.48, r * cos(direction))
        dummy.rotation.set(0.09 + noise[i + 425] * 0.51, angle, q, 'YXZ')
        dummy.rotateY(i)
        dummy.scale.set(width, size * (1 - 0.14 * k), width * 0.89)
        spine(1, 0, noise[i])
      }
    }
  }
  return {
    flake,
    blade,
    bloom,
    burst,
    ridges,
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
