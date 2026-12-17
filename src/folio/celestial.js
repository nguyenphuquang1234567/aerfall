import { surface, sin, cos, TAU } from '../mesh'
import { smooth, clamp } from '../combat'
import { workshop, star } from './craft'
import { compass, prints } from './ending.js'

const { PI, atan2, hypot } = Math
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

// The pinions open out of the crescents. Keep their leading edges sharp
// and bank each shaft forward so the fan has depth even on a high camera.
function vane(low) {
  return surface(low ? 26 : 48, low ? 8 : 14, (u, v) => [u, 2 * v - 1, sin(PI * u)])
}
// Eight cupped rays meet at a shared tip in front of the book. Across
// each ray the centre is a raised keel, the shoulders recede and the
// narrow outer edge curls forward. An extra margin carries the penumbra.
function starburst(low) {
  const rows = low ? 18 : 36,
    cols = low ? 12 : 24
  return surface(rows, cols, (u, v) => {
    const b = v * 2 - 1,
      edge = Math.abs(b)
    const waist = (1 - u) * (1 - u) * (1 - u)
    const bow = sin(PI * u)
    return [
      u,
      b * (2.51 * waist + 0.48 * bow + 0.12),
      (1 - u) * (0.84 - 1.25 * edge) + bow * (0.18 + 0.51 * edge * edge),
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
    vane: group('Silver pinions', vane(low), 54, 16, false, 3),
    cord: group('Star chart', cord, 55, 14, false, 2),
    pin: group('Star pins', star(), 56, 16, false, 3),
    flareRays: group('Daybreak prism', starburst(low), 57, 8, false, 2),
  }
}

export const skyVertex = `
 #elif INK==53
   float r=uv.x,f=p.y,age=paint.x;
   float lift=smoothstep(-.04,.127,age)*(1.-smoothstep(.22,.94,age));
   float ridge=.15+.85*f;
   float keel=sin(3.141592*r);
   p.y=.044+lift*ridge*(keel*(1.55+.71*r)+1.21*r*r+.81*(1.-r));
 #elif INK==54
   float t=paint.x,k=paint.y,fan=paint.z;
   float s=uv.x,b=2.*uv.y-1.,curve=sin(3.14159*s);
   float bank=sin(1.42*k+.48*s);
   float rib=pow(max(.0001,curve),.69)*(1.67-.38*s);
   float spread=fan*(.86+.14*s);
   float bend=sin(3.14159*s)*(.91+.72*k);
   float barb=b*rib;
   p.x=(13.-9.55*k*k+1.55*sin(k*3.14))*s+1.46*curve-.43*barb;
   p.y=1.36*s+bend+s*s*(9.36-9.3*k)*spread+barb*(1.16-.13*bank);
   p.z=(-3.+15.6*k)*spread*s+.65*curve+-barb*(.28+.48*bank)+rib*(1.-abs(b))*.44;
   p.y+=s*curve*.46*sin(4.2*s-7.*t+k);
 #elif INK==57
   // The outer rays are swept back towards the sky. Their root never
   // leaves the suspended jewel during the transition to sunrise.
   float r=uv.x, t=paint.x, shortRay=paint.y;
   // Cut each arm to its own 45-degree sector, in world units. The
   // blades can extend by different lengths without crossing at the hub.
   float axial=r*length(instanceMatrix[0].xyz);
   float w=max(.0001,length(instanceMatrix[1].xyz));
   float clipWidth=axial*.41421/w;
   p.y=sign(p.y)*min(abs(p.y),clipWidth*abs(2.*uv.y-1.));
   p.z*=smoothstep(0.,1.23,axial);
   p.z+=r*r*(shortRay*1.12-.97)*(1.-smoothstep(.31,.75,t));
   dye.z=axial;
`

export const skyFragment = `
 #elif INK==51
   float opal=smoothstep(.2,.46,dye.b-dye.r);
   float w=length(local.xy);
   float strand=sin(w*30.+local.y*3.+time*2.6);
   float shine=smoothstep(.66,1.,sin(3.2*local.y+1.9*local.x-time*4.));
   float ray=smoothstep(.82,.99,w);
   float dust=flow(local.xy*.6,time*.11).x;
   vec3 glass=mix(vec3(.022,.019,.24),vec3(.024,.57,1.26),.26+.35*local.y+.19*strand+.41*dust);
   glass+=vec3(.22,.88,1.17)*(.64*shine+.72*ray+fresnel);
   c=mix(c*(.76+.34*shading),glass,opal);
   c+=vec3(1.6,.91,.31)*(.28*shine+fresnel*.57)*(1.-opal);
   c+=vec3(1.47,1.25,.68)*(line(w-.982,.009)+.27*line(w-.54,.009));
   c+=vec3(1.22,.91,.45)*(1.-smoothstep(.12,.4,w));
 #elif INK==52
   float radius=length(local.xy);
   float fire=smoothstep(.84,.999,sin(radius*7.-time*9.));
   c*=.51+.61*shading+.39*fire;
   c+=vec3(1.36,.82,.15)*(1.-smoothstep(.03,.32,radius));
   c+=vec3(.91,.64,.21)*(.5*fresnel+.22*fire);
 #elif INK==53
   float f=fract(8.*v), ridge=abs(2.*f-1.), r=u;
   float facet=step(.5,f);
   float facet2=abs(fract(v*4.+.5)-.5)*2.;
   float age=dye.x;
   float etch=line(ridge-.92,.013)+line(ridge-.073,.012)+line(r-.921,.006);
   float inner=line(abs(r-.54)+.46*(1.-ridge)-.275,.012);
   float field=flow(vec2(3.*r,v*5.),age*.12).x;
   float blaze=1.-smoothstep(.009,.102,age);
   float seam=exp(-16.*abs(1.-ridge))+.6*exp(-19.*abs(1.-r));
   float fire=smoothstep(.18,.92,ridge)*(.03+.19*facet);
   float foil=.5+.5*cos(v*50.265+field*.58);
   float crown=smoothstep(.0,.6,age);
   vec3 cold=mix(vec3(.025,.025,.146),vec3(.49,.037,.16),.04+.63*facet2+.17*field+.13*crown);
   c=mix(cold,vec3(1.39,.37,.075),.12*field+.26*facet+.34*fire+.12*foil+.14*crown);
   float stroke=line(r-.75-.073*ridge,.004)+.66*line(r-.71-.073*ridge,.002);
   float light=exp(-21.*abs(r-(.18+1.4*age)))*(.18+.48*ridge);
   c+=vec3(1.92,1.12,.44)*(.61*seam+.51*etch+.44*inner+fire+.38*blaze+.19*stroke+light);
   c+=vec3(.16,.26,.42)*fresnel;
   // Once light has left the page, only the gold creases stay hot.
   float shadow=smoothstep(.045,.22,age)*(1.-smoothstep(.41,.79,age));
   c=mix(c,c*vec3(.44,.19,.41)+vec3(.04,.014,.082),shadow*(1.-min(1.,seam+.26*etch)));
   alpha*=1.-smoothstep(.34,.98,age+.22*field-.13*ridge);
 #elif INK==54
   float t=dye.x,k=dye.y;
   float shaft=(v-.5)*2.+.14*sin(3.14159*u);
   float edge=abs(2.*v-1.);
   vec2 silk=flow(vec2(.44*u-.41*t, .14*v+.36*k),t*.22);
   float plane=.5+.5*sign(shaft);
   float fold=abs(shaft);
   float current=.53+.41*sin(5.*u+3.*v+4.*silk.x-3.6*t);
   float sky=smoothstep(.37,1.02,.19*u+.33*plane+.32*current+.37*silk.x);
   float tip=smoothstep(.64,.944,u-.09*silk.x);
   float cut=abs(fract(19.*u-1.41*fold+.61*silk.x)-.5);
   float comb=(1.-smoothstep(.008,.09,cut))*smoothstep(.54,.94,edge);
   float plume=.48+.47*cos(8.*u-3.4*t-1.36*k);
   vec3 ink=mix(vec3(.009,.012,.14),vec3(.14,.018,.41),current);
   ink=mix(ink,vec3(.019,.33,.81),sky);
   ink=mix(ink,vec3(.42,1.12,1.39),tip*(.6+.4*plume));
   float seam=exp(-8.*fold)*(.12+.71*plume);
   float lip=line(edge-.915,.013)+.43*line(edge-.81,.008);
   float star=abs(u-.71+.08*k)+.19*fold;
   float gilt=line(star-.086,.003)*.72+line(star-.063,.002)*.33;
   float spark=exp(-42.*abs(u-.71+.08*k)-7.*fold);
   float sweep=exp(-12.*abs(u-2.9*t+.13*k));
   c=ink*(.63+.32*shading)+vec3(.14,.86,1.31)*(seam+.48*sweep+.34*comb);
   c+=mix(vec3(.54,1.24,1.63),vec3(1.82,1.21,.44),tip)*(.42*lip+.33*line(fold,.016)+gilt+1.7*spark);
   c+=vec3(1.39,.79,.24)*smoothstep(.02,.97,plume)*line(edge-.91,.015);
   alpha*=smoothstep(.012,.26,u)*(1.-.67*comb)*(1.-smoothstep(.95,1.,edge))*(.88+.11*plane);
 #elif INK==55
   c=vec3(1.76,1.32,.75)*(.79+.34*fresnel);
 #elif INK==56
   c*=.74+.32*shading+.51*fresnel;
 #elif INK==57
   float t=dye.x,minor=dye.y;
   float b=abs(2.*v-1.);
   float taper=1.-smoothstep(.05,.89,u);
   float hub=1.-smoothstep(.31,1.77,dye.z);
   float margin=b-mix((.12+.65*taper)*(1.-smoothstep(.51,1.,u)),1.16,hub);
   float blade=1.-smoothstep(-.01,.01+fwidth(margin),margin);
   float thread=line(margin+.083,.012)+.61*line(margin-.08,.009)*taper;
   float fillet=abs(u-.36)+.37*b;
   float etch=line(fillet-.154,.004)+.43*line(fillet-.101,.002);
   float shaft=exp(-11.*b);
   float rim=exp(-24.*abs(margin));
   float pass=exp(-9.*abs(u-2.2*t+.21*minor));
   float shadow=.09+.51*step(.5,v)+.23*pass;
   float rise=smoothstep(.13,.48,t);
   vec3 dark=mix(vec3(.068,.009,.135),vec3(.32,.048,.15),rise);
   vec3 amber=mix(vec3(.98,.19,.04),vec3(1.39,.41,.091),rise);
   vec3 gold=vec3(2.28,1.42,.46);
   c=mix(dark,amber,shadow*(.46+.46*u)+.22*shaft);
   c+=gold*(.71*shaft+.42*rim+.51*thread+.46*etch+.18*pass);
   c=mix(gold*(.57+.31*thread),c,blade);
   c+=vec3(1.31,.86,.32)*hub;
   c+=gold*(1.26*exp(-36.*b)+.31*pass*u);
   // A dark channel down the facets separates the star from its border.
   c*=1.-.81*line(margin+.14,.025)*taper*blade;
   c=mix(c,vec3(3.1,1.96,.98),hub*hub);
   alpha*=max(blade, max(thread, .36*exp(-4.*max(0.,margin))))*(1.-smoothstep(.89,1.,b)*(1.-hub));
   alpha*=1.-smoothstep(.92,1.,u);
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
  const { harp, north, cord, relief, pin, vane, flareRays } = pool
  const attr = new Float32Array(3)
  const coords = new Float32Array(charts[0].length * 3)
  function moons(m, t, f, cam) {
    const c = cos(m.yaw),
      s = sin(m.yaw)
    const alight = windowed(-1.61, -0.73, 0.55, 1.07, t)
    const plunge = smooth(-0.26, 0.009, t)
    const release = flare(t / 0.48)
    const lift = cam.reduced ? 0.54 : 1
    const flash = windowed(-0.007, 0.041, 0.087, 0.48, t)
    const breathe = windowed(-0.42, -0.21, -0.12, 0.06, t)
    for (let i = 0; i < 2; i++) {
      const side = sides[i],
        chart = charts[i]
      for (let j = 0; j < chart.length; j++) {
        const [u, v] = chart[j],
          k = j * 3
        const spring = flare((t - 0.016 * j) / 0.35) * (1 - smooth(0.42, 0.87, t))
        const h = 0.124 + lift * spring * (0.88 + 1.92 * (0.5 + 0.5 * cos(j * 2.17 + i))) + 0.12 * alight
        coords[k] = u * c + v * s - f.ox
        coords[k + 1] = h
        coords[k + 2] = v * c - u * s - f.oz
      }
      // The two tips strike the page on the exact damage frame and rebound.
      const height = (1 - plunge) * lift * 2.24 + lift * release * 0.49 + 5 * smooth(0.54, 1.08, t) * lift
      const radius = (3.17 - 0.69 * breathe + 0.66 * flash + 1.46 * release) * alight
      const lean = side * (0.11 - 0.48 * plunge + 0.68 * release)
      // Keep both moons framing the bird as the camera orbits.
      // Only the book illustration turns. The ground chart is world locked.
      const yaw = cam.yaw - side * 0.24
      const across = side * (12.64 - 1.6 * plunge + 1.28 * release)
      const mx = across * cos(cam.yaw) - 5.18 * sin(cam.yaw) - f.ox
      const mz = -5.18 * cos(cam.yaw) - across * sin(cam.yaw) - f.oz
      harp(
        mx,
        radius * 0.971 + height + 0.07,
        mz,
        yaw,
        -0.29,
        lean,
        side * radius,
        radius,
        radius,
        enamel,
      )
      for (let j = 0; j < chart.length; j++) {
        const k = j * 3,
          x = coords[k],
          y = coords[k + 1],
          z = coords[k + 2]
        const lit = windowed(-1.62 + 0.078 * j, -1.35 + 0.078 * j, 0.45 + 0.021 * j, 0.86 + 0.017 * j, t)
        const r = lit * (0.094 + 0.137 * (j % 3 === 0) + flash * 0.136)
        pin(x, y, z, cam.yaw, -0.49, j * 0.43, r, r * 1.56, r, j % 3 === 0 ? bright : silver, lit)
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
            0.77 + flash,
            0.77 + flash,
            bright,
            lit * (0.51 + 0.38 * flash),
          )
        }
      }
      // The wingbeat hands momentum to the fan from the long upper
      // primaries to the short ones that curl toward the viewer.
      const count = mobile ? 6 : 8
      for (let j = 0; j < count; j++) {
        const k = j / (count - 1)
        const age = t - 0.091 * k
        const open = flare((age + 0.03) / 0.33)
        const end = smooth(0.38 + 0.14 * k, 1.04, age)
        const span = (0.07 + 0.93 * open) * (1 - end * 0.4)
        const visible = windowed(-0.08, 0.073, 0.46, 0.88, age)
        if (visible <= 0) continue
        attr[0] = age
        attr[1] = k
        attr[2] = (0.16 + 0.84 * open) * (1 - 0.71 * end)
        vane(
          mx - side * 2.24 * cos(cam.yaw),
          0.67 + 1.29 * (1 - k) + end * 3.45,
          mz + side * 2.24 * sin(cam.yaw) - 0.42,
          cam.yaw,
          0,
          0,
          side * span,
          span * (cam.reduced ? 0.77 : 1) * (mobile ? 1.09 : 1),
          span,
          attr,
          visible,
        )
      }
    }
  }
  function compassRose(m, t, f, cam) {
    const strike = windowed(-0.012, 0.03, 0.079, 0.32, t)
    const draw = windowed(-1.54, -0.49, 0.026, 0.13, t)
    const lock = smooth(-1.42, -0.37, t)
    const coil = windowed(-0.39, -0.25, -0.17, 0.003, t)
    const fall = smooth(-0.16, 0, t)
    const open = flare(t / 0.26)
    const rise = smooth(0.28, 0.83, t)
    const y =
      0.84 + (cam.reduced ? 3.89 : 5.98) * (1 - fall) + open * (cam.reduced ? 2.86 : 4.58) + rise * 3.35
    // A sharp vertical ignition followed by the unfolding cross-rays.
    // The prism contracts back into a distant star as daylight takes over.
    const retreat = cam.reduced ? 1.5 : 4.4
    const z = -retreat * rise,
      x0 = z * sin(cam.yaw) - f.ox,
      z0 = z * cos(cam.yaw) - f.oz
    if (t > 0 && t < 0.84) {
      const fold = 1 - smooth(0.35, 0.8, t)
      for (let j = 0; j < 8; j++) {
        const minor = j % 2,
          vertical = j % 4 === 0
        const age = t - (vertical ? 0 : minor ? 0.077 : 0.038)
        if (age <= 0) continue
        const bloom = flare(age / (vertical ? 0.122 : 0.19))
        const size = j === 4 ? y : vertical ? 9.14 : minor ? 7.51 : 21.91
        const travel = bloom * (1 - 0.78 * rise)
        const length = size * travel * (1 + 0.13 * strike)
        const width = (0.24 + 0.76 * bloom) * fold * (minor ? 0.66 : 1.04)
        attr[0] = t
        attr[1] = minor
        attr[2] = 0
        flareRays(x0, y, z0, cam.yaw, -0.18, PI * 0.5 - j * PI * 0.25, length, width, 1.2, attr, fold)
      }
    }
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
      const h = draw * (1.17 + 1.83 * lock - 1.21 * coil + 0.96 * strike - 1.95 * open)
      north(x0, y, z0, cam.yaw, -0.22 - 0.32 * fall + 0.36 * open, 0.74 * (1 - lock), h, h, h, enamel)
    }
    const turn = m.yaw
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      const u = ((j % 2 ? Math.sign(sin(a)) * 0.5 : sin(a)) * m.w) / compass.squeeze
      const v = (j % 2 ? Math.sign(cos(a)) * 0.5 : cos(a)) * m.w
      const x = u * cos(turn) + v * sin(turn),
        z = v * cos(turn) - u * sin(turn)
      const arc = smooth(-1.21 + 0.05 * (j % 2), -0.232, t)
      const k = (1 - arc) * 0.88
      const glow = windowed(-1.5, -0.78, -0.16, -0.04, t)
      const r = glow * (0.207 + 0.078 * (j % 2))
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
        const flight = flare(t / 0.3)
        const scale = windowed(0, 0.074, 0.32, 0.83, t) * (0.29 - 0.053 * (j % 2))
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
