import { surface, sin, cos, TAU } from '../mesh'
import { smooth, clamp } from '../combat'
import { workshop, star } from './craft'
import { compass, prints } from './ending.js'

const { PI, atan2, hypot, abs } = Math
const honey = 0xffb948,
  frost = 0xb4f6ff,
  pearl = 0xfff8cd,
  azure = 0x3261be,
  dusk = 0x271447
const sides = [-1, 1]
const windowed = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t))
const flare = (t) => 1 - (1 - clamp(t)) ** 3

// A chased gold rim, a moonstone belly and a narrow inner bow. The horns
// end at a common point. A miniature of the final star hangs between them.
function moonHarps(low) {
  const { add, finish } = workshop()
  function arc(rail, thickness, depth, z) {
    return surface(low ? 36 : 65, low ? 8 : 14, (u, v) => {
      const a = (u - 0.5) * 4.29
      const taper = sin(PI * u)
      const w = taper * taper
      const r = 1 - w * (rail + thickness * cos(TAU * v))
      return [r * cos(a), r * sin(a), w * (z + depth * sin(TAU * v))]
    })
  }
  add(arc(0.222, 0.225, 0.151, 0), honey)
  add(arc(0.216, 0.184, 0.136, 0.046), frost)
  add(arc(0.216, 0.184, 0.136, -0.046), frost)
  for (const s of sides) {
    add(arc(0.067, 0.015, 0.017, s * 0.13), pearl)
    add(arc(0.352, 0.012, 0.019, s * 0.139), honey)
  }
  add(arc(0.517, 0.015, 0.021, 0), pearl)
  const glyph = star()
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.298,
      k = i % 2 ? 0.031 : 0.054
    const w = cos((a * PI) / 4.29) ** 2
    const r = 1 - 0.215 * w
    for (const s of sides)
      add(glyph, i % 2 ? honey : azure, cos(a) * r, sin(a) * r, s * w * 0.185, k, k * 1.6, s * k, 0, 0, a)
  }
  const thread = surface(1, 6, (u, v) => [0.006 * cos(v * TAU), u, 0.006 * sin(v * TAU)])
  for (let i = 0; i < 3; i++) {
    const x = 0.18 - 0.22 * i,
      y = 0.74 + 0.054 * i,
      z = 0.045 * i
    const len = [0.48, 0.81, 0.32][i],
      w = i === 1 ? 0.14 : 0.043
    add(thread, pearl, x, y - len, z, 1, len, 1)
    add(glyph, honey, x, y - len, z, w * 1.68, w * 2.62, w)
    add(glyph, pearl, x, y - len, z + 0.036, w, w * 1.87, w)
    add(glyph, pearl, x, y - 0.19, z, 0.024, 0.055, 0.021)
  }
  return finish()
}

// A jeweller's compass. Each point is a folded kite with its own recessed
// enamel face, a central ridge and two rolled edges. The points radiate
// from the same jewel that was suspended in the twin crescents.
function northStar() {
  const { add, finish } = workshop()
  function kite(inset, face) {
    return surface(4, 4, (u, v, j, k) => {
      const half = [0, 0.83, 1, 0.45, 0][j] * (1 - inset)
      const x = [0, 0.18, 0.26, 0.58, 1][j] * (1 - inset * 0.78) + inset * 0.13
      const ridge = [0.018, 0.03, 0.11, 0.03, 0.018][k]
      return [x, half * (v - 0.5) * 0.32, face + ridge * (0.19 + 0.81 * half)]
    })
  }
  const frame = kite(0, 0),
    glass = kite(0.23, 0.026)
  for (let i = 0; i < 8; i++) {
    const a = i * PI * 0.25,
      k = i % 2 ? 0.54 : i % 4 ? 0.999 : 0.84
    for (const s of sides) {
      add(frame, honey, 0, 0, 0, k, 0.99, k * s, 0, 0, a)
      add(glass, i % 2 ? 0xff9287 : 0xfff5b1, 0, 0, 0, k, 0.93, k * s, 0, 0, a)
    }
  }
  const gem = star(8)
  add(gem, dusk, 0, 0, 0.089, 0.347, 0.347, 0.38, 0, 0, PI / 8)
  add(gem, honey, 0, 0, 0.17, 0.304, 0.304, 0.34, 0, 0, PI / 8)
  add(star(), azure, 0, 0, 0.213, 0.153, 0.184, 0.29)
  add(star(), pearl, 0, 0, 0.267, 0.095, 0.113, 0.13)
  return finish()
}

// Parametric facets of the eight points. Each of the 16 segments joins
// a tip and a valley. UVs follow the folds, not the view direction.
function relief(low) {
  const root = 1 / (1 + compass.valley * compass.slope),
    side = root * compass.valley
  const quarter = [
    [0, 1],
    [side, root],
    [0.5, 0.5],
    [root, side],
  ]
  const corners = []
  for (let i = 0; i < 4; i++)
    for (const [x, z] of quarter)
      corners.push([
        (x * cos(i * PI * 0.5) + z * sin(i * PI * 0.5)) / compass.squeeze,
        z * cos(i * PI * 0.5) - x * sin(i * PI * 0.5),
      ])
  const slices = low ? 4 : 9
  return surface(low ? 15 : 32, slices * 16, (u, v, j, k) => {
    const index = Math.floor(k / slices),
      f = (k % slices) / slices
    const a = corners[index % 16],
      b = corners[(index + 1) % 16]
    const ridge = index % 2 ? f : 1 - f
    return [(a[0] + (b[0] - a[0]) * f) * u, ridge, (a[1] + (b[1] - a[1]) * f) * u]
  })
}

// Curved, asymmetric flight feathers escape with a delayed twist.
function vane(low) {
  return surface(low ? 13 : 26, low ? 6 : 10, (u, v) => {
    const a = TAU * v,
      wide = sin(PI * u) * (0.18 + 0.061 * cos(a)) * (1.19 - 0.54 * u)
    const slot = 1 - 0.52 * Math.max(0, cos(11 * PI * u + sin(a))) ** 9
    return [
      0.25 * u * u + cos(a) * wide * slot,
      u,
      0.18 * sin(PI * u) + 0.28 * u * u + 0.25 * wide * sin(a),
    ]
  })
}
export function skyGroups(group, low) {
  const cord = surface(11, 5, (u, v) => [
    u,
    0.018 * sin(v * TAU) - 0.07 * sin(PI * u),
    0.018 * cos(v * TAU),
  ])
  return {
    harp: group('Twin crescents', moonHarps(low), 51, 2, true),
    north: group('Polaris', northStar(), 52, 1, true),
    relief: group('Folded compass', relief(low), 53, 1, false, 1),
    vane: group('Silver pinions', vane(low), 54, 24, false, 3),
    cord: group('Star chart', cord, 55, 32, false, 2),
    pin: group('Star pins', star(), 56, 32, false, 3),
  }
}

export const skyVertex = `
 #elif INK==53
   float r=uv.x,f=p.y,age=paint.x;
   float lift=smoothstep(-.04,.127,age)*(1.-smoothstep(.22,.94,age));
   float ridge=.15+.85*f;
   float keel=sin(3.141592*r);
   p.y=.044+lift*ridge*(keel*(1.34+.61*r)+.96*r*r+.53*(1.-r));
 #elif INK==54
   float twist=.99*uv.x+.37*sin(2.1*time+paint.x);
   p.xz=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*p.xz;
`

export const skyFragment = `
 #elif INK==51
   float shine=smoothstep(.69,1.,sin(5.*local.y+1.9*local.x-time*6.));
   float opal=smoothstep(.21,.45,dye.b-dye.r);
   float gem=smoothstep(.53,.82,length(local.xy));
   c*=.64+.32*shading+.15*shine;
   c=mix(c, mix(vec3(.08,.14,.45),vec3(.43,1.05,1.27),.48+.38*local.y+.13*shine),opal*gem);
   c+=vec3(.89,.69,.29)*fresnel*(.2+.41*shine);
   c+=vec3(.32,.75,1.2)*max(.0,dye.b-dye.r)*(.023+.31*shine);
 #elif INK==52
   float radius=length(local.xy);
   float fire=smoothstep(.84,.999,sin(radius*7.-time*9.));
   c*=.51+.61*shading+.39*fire;
   c+=vec3(.91,.64,.21)*(.5*fresnel+.22*fire);
 #elif INK==53
   float f=fract(8.*v), ridge=abs(2.*f-1.), r=u;
   float facet=step(.5,f);
   float facet2=abs(fract(v*4.+.5)-.5)*2.;
   float age=dye.x;
   float etch=line(ridge-.92,.013)+line(ridge-.073,.012)+line(r-.921,.006);
   float inner=line(abs(r-.54)+.46*(1.-ridge)-.275,.012);
   float field=flow(vec2(3.*r,v*5.),age*.12).x;
   float blaze=1.-smoothstep(.013,.149,age);
   float seam=exp(-16.*abs(1.-ridge))+.6*exp(-19.*abs(1.-r));
   float fire=smoothstep(.18,.92,ridge)*(.03+.37*facet);
   float foil=.5+.5*cos(v*50.265+field*.58);
   float crown=smoothstep(.0,.6,age);
   vec3 cold=mix(vec3(.025,.025,.146),vec3(.49,.037,.16),.04+.63*facet2+.17*field+.13*crown);
   c=mix(cold,vec3(1.39,.37,.075),.12*field+.26*facet+.34*fire+.12*foil+.14*crown);
   float stroke=line(r-.75-.073*ridge,.004)+.66*line(r-.71-.073*ridge,.002);
   float light=exp(-21.*abs(r-(.18+1.4*age)))*(.18+.48*ridge);
   c+=vec3(1.92,1.12,.44)*(.52*seam+.56*etch+.42*inner+fire+.47*blaze+.23*stroke+light);
   c+=vec3(.16,.26,.42)*fresnel;
   alpha*=1.-smoothstep(.34,.98,age+.22*field-.13*ridge);
 #elif INK==54
   float barb=.5+.5*sin(u*84.+abs(cos(v*6.283))*3.27);
   float spine=line(cos(v*6.283),.065);
   float tip=smoothstep(.79,.97,u)+.63*line(u-.73,.016);
   c=mix(vec3(.14,.17,.64),vec3(.28,1.,1.49),.26+.59*u+.13*barb);
   c=mix(c,vec3(2.16,1.39,.52),min(1.,tip+spine+.4*fresnel));
   c*=.77+.37*shading;
 #elif INK==55
   c=vec3(1.76,1.32,.75)*(.79+.34*fresnel);
 #elif INK==56
   c*=.74+.32*shading+.51*fresnel;
`

// Two different stellar figures in the gaps between the compass points.
// Connected nodes rise by different heights after the wingbeat.
const charts = [
  [
    [-9.31, -6.32],
    [-10.63, -3.71],
    [-12.14, -1.39],
    [-12.17, 2.37],
    [-8.44, 4.42],
    [-8.99, 8.17],
    [-5.71, 10.36],
    [-4.62, 7.72],
  ],
  [
    [9.31, -6.32],
    [10.63, -3.71],
    [12.12, -2.14],
    [12.51, 1.79],
    [9.56, 3.61],
    [9.77, 7.08],
    [6.09, 8.65],
    [3.56, 11.1],
  ],
]
const bright = [2.37, 1.86, 0.94],
  silver = [0.87, 1.71, 2.18],
  enamel = [1.26, 1.16, 1.07]
export function lastIllustration(pool, mobile) {
  const { harp, north, cord, relief, pin, vane } = pool
  const attr = new Float32Array(3)
  const coords = new Float32Array(24)
  function moons(m, t, f, cam) {
    const c = cos(m.yaw),
      s = sin(m.yaw)
    const alight = windowed(-1.52, -0.81, 0.49, 0.93, t)
    const plunge = smooth(-0.39, -0.012, t)
    const release = flare(t / 0.38)
    const lift = cam.reduced ? 0.54 : 1
    const flash = windowed(-0.04, 0.052, 0.19, 0.58, t)
    for (let i = 0; i < 2; i++) {
      const side = sides[i],
        chart = charts[i]
      for (let j = 0; j < chart.length; j++) {
        const [u, v] = chart[j],
          k = j * 3
        const spring = flare((t - 0.016 * j) / 0.35) * (1 - smooth(0.42, 0.87, t))
        const h = 0.124 + lift * spring * (1.11 + 2.78 * (0.5 + 0.5 * cos(j * 2.17 + i))) + 0.12 * alight
        coords[k] = u * c + v * s - f.ox
        coords[k + 1] = h
        coords[k + 2] = v * c - u * s - f.oz
      }
      // The two tips strike the page on the exact damage frame and rebound.
      const height = (1 - plunge) * lift * 2.93 + lift * release * 1.03 + 5 * smooth(0.46, 1.06, t) * lift
      const radius = (2.58 + 0.48 * flash + 0.72 * release) * alight
      const lean = side * (0.25 - 0.61 * plunge + 0.88 * release)
      // Keep both moons framing the bird as the camera orbits.
      // Only the book illustration turns. The ground chart is world locked.
      const yaw = cam.yaw - side * 0.24
      const across = side * (11.56 + 0.51 * release)
      const mx = across * cos(cam.yaw) - 4.26 * sin(cam.yaw) - f.ox
      const mz = -4.26 * cos(cam.yaw) - across * sin(cam.yaw) - f.oz
      harp(mx, radius * 0.96 + height + 0.07, mz, yaw, -0.38, lean, side * radius, radius, radius, enamel)
      for (let j = 0; j < chart.length; j++) {
        const k = j * 3,
          x = coords[k],
          y = coords[k + 1],
          z = coords[k + 2]
        const lit = windowed(-1.62 + 0.078 * j, -1.35 + 0.078 * j, 0.45 + 0.021 * j, 0.86 + 0.017 * j, t)
        const r = lit * (0.13 + 0.126 * (j % 3 === 0) + flash * 0.22)
        pin(x, y, z, cam.yaw, -0.49, j * 0.43, r, r * 1.56, r, j % 3 === 0 ? bright : silver, lit)
        // When the stars lift, their reflections unspool into tiny pendants.
        if (j % 2 === 0 && y > 0.29) {
          const thread = (y - 0.26) * 0.88
          const bead = r * 0.76 * smooth(0, 0.65, thread)
          cord(x, y - thread, z, cam.yaw, 0, PI * 0.5, thread, 0.63, 0.63, silver, lit * 0.67)
          pin(x, y - thread, z, cam.yaw, -0.29, -0.08, bead, bead * 2.3, bead, silver, lit)
        }
        if (j > 0) {
          const dx = x - coords[k - 3],
            dy = y - coords[k - 2],
            dz = z - coords[k - 1]
          const length = hypot(dx, dy, dz)
          cord(
            coords[k - 3],
            coords[k - 2],
            coords[k - 1],
            atan2(-dz, dx),
            0,
            Math.asin(dy / length),
            length,
            1 + flash,
            1 + flash,
            bright,
            lit * (0.51 + 0.38 * flash),
          )
        }
      }
      const count = mobile ? 5 : 8
      for (let j = 0; j < count; j++) {
        const age = clamp((t - j * 0.012) / (0.89 - 0.04 * (j % 3)))
        if (age <= 0 || age >= 1) continue
        const k = j * 3
        const motion = flare(age)
        const reach = motion * side * (1.03 + 0.91 * sin(j * 4.16))
        const size = windowed(0, 0.15, 0.51, 1, age) * (0.97 + 1.13 * abs(cos(j * 2.53)))
        const y = lift * (1.69 + 1.72 * abs(sin(j * 2.13))) * sin(age * PI) + 0.15
        vane(
          coords[k] + c * reach,
          y,
          coords[k + 2] - s * reach,
          cam.yaw + 1.26 * sin(j + age),
          0.36 - 0.71 * age,
          side * (0.61 * cos(j * 2) - age * 2.33),
          size,
          size,
          size,
          silver,
          1 - smooth(0.57, 1, age),
        )
      }
    }
  }
  function compassRose(m, t, f, cam) {
    const strike = windowed(-0.075, 0.021, 0.103, 0.42, t)
    const settle = flare(t / 0.6)
    const draw = windowed(-1.44, -0.46, 0.19, 0.85, t)
    const lock = smooth(-1.38, -0.19, t)
    const fall = smooth(-0.198, 0, t)
    const y = 1.26 + (cam.reduced ? 1.3 : 5.1) * (1 - fall) + settle * 0.31
    // Flatten the embossed page along its own eight creases. The full
    // footprint is already printed when the raised folds catch the light.
    if (t >= -0.021 && t < 0.99) {
      attr[0] = t
      relief(
        -f.ox,
        0,
        -f.oz,
        m.yaw,
        0,
        0,
        m.w,
        cam.reduced ? 0.61 : 1,
        m.w,
        attr,
        windowed(-0.021, 0.024, 0.38, 0.96, t),
      )
    }
    if (draw > 0.001) {
      const h = draw * (0.78 + 1.24 * lock + 1.42 * strike)
      north(
        -f.ox,
        y,
        -f.oz,
        cam.yaw,
        -0.16 - 0.75 * fall + 0.27 * settle,
        0.44 * (1 - lock),
        h,
        h,
        h,
        enamel,
      )
    }
    const turn = m.yaw
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      const u = ((j % 2 ? Math.sign(sin(a)) * 0.5 : sin(a)) * m.w) / compass.squeeze
      const v = (j % 2 ? Math.sign(cos(a)) * 0.5 : cos(a)) * m.w
      const x = u * cos(turn) + v * sin(turn),
        z = v * cos(turn) - u * sin(turn)
      const arc = smooth(-1.31 + 0.05 * (j % 2), -0.108, t)
      const k = (1 - arc) * 0.88
      const glow = windowed(-1.5, -0.78, -0.16, -0.04, t)
      const r = glow * (0.138 + 0.067 * (j % 2))
      if (r > 0)
        pin(
          x * k - f.ox,
          0.16 + (y - 0.16) * arc + 1.26 * sin(PI * arc),
          z * k - f.oz,
          cam.yaw,
          -0.23,
          a,
          r,
          r * 1.66,
          r,
          bright,
        )
      if (t > 0) {
        const flight = flare(t / 0.37)
        const scale = windowed(0, 0.074, 0.32, 0.83, t) * (0.41 - 0.08 * (j % 2))
        const reach = flight * 0.878
        const height = 0.27 + flight * (0.62 + 1.1 * (j % 2)) * (1 - smooth(0.34, 0.84, t))
        pin(
          x * reach - f.ox,
          height,
          z * reach - f.oz,
          cam.yaw,
          -0.26,
          0.15 * sin(3 * t + j),
          scale * 0.74,
          scale * 1.86,
          scale,
          bright,
        )
      }
    }
  }
  return (m, t, f, cam) => {
    if (m.shape === prints.wings) moons(m, t, f, cam)
    else compassRose(m, t, f, cam)
  }
}
