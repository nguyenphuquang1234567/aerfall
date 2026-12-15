import { surface, TAU } from '../mesh'
import { clamp, smooth } from '../combat'
import { footprint, memoryRadius, memoryStep } from './garden'

const { sin, cos, PI, hypot, atan2, max, min } = Math

// The locket is two separate chased halves. Its convex enamel face and
// stepped bezel share a section so the halves match at the central seam.
function heart(u, v) {
  const a = u * PI,
    x = sin(a) ** 3
  const y = (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2) / 16
  const z = 0.24 * (1 - v * v) + 0.065 * Math.exp(-600 * (v - 0.91) ** 2) - 0.067 * v ** 34
  return [x * v, y * v, z]
}
function curl(u, v) {
  const a = u * TAU,
    k = v * TAU
  return [(0.68 + 0.17 * cos(k)) * sin(a), 0.17 * sin(k), (1 + 0.17 * cos(k)) * cos(a)]
}

export const memoryInk = `
 #elif KIND==9
   // Enamel dial and ratchet teeth inside the exact footprint.
   float age=color.r;
   float angle=6.2831853*u;
   float tick=abs(fract(48.*u)-.5);
   float teeth=line(tick,.061)*smoothstep(.78,.83,v);
   float index=abs(fract(u*12.)-.5)+abs(v-.8)*1.4;
   float sweep=cos(angle+min(0.,age)*5.2);
   float second=pow(max(.0001,sweep),420.)*smoothstep(.09,.25,v);
   float frame=line(v-.984,.012)+.64*line(v-.9,.01)+.43*line(v-.714,.009)+.77*line(index-.113,.023);
   float etched=line(v-.47-.17*cos(angle*6.+v*1.72),.012);
   float spring=1.-smoothstep(.0,.19,abs(age));
   col=mix(vec3(.012,.003,.046),vec3(.011,.42,.44),.11+.56*f.x+.24*v);
   col+=vec3(.12,.95,1.26)*(etched*.7+spring*(1.-v)+.42*second);
   col+=hot*(.36*frame+.2*teeth+.59*second+.39*line(v-fract(max(0.,age)*3.43),.026));
   alpha*=.9+.1*spring;
 #elif KIND==10
   float wind=color.r;
   vec2 face=vec2(pow(max(.00001,sin(u*3.14159265)),3.)*v,
    (13.*cos(u*3.14159265)-5.*cos(u*6.2831853)-2.*cos(u*9.424778)-cos(u*12.56637)+2.)*v/16.);
   float relief=abs(v-.917);
   float glint=pow(max(.0001,abs(dot(N,normalize(vec3(.23,.67,.68))))),18.);
   float gold=line(relief-.059,.017)+line(relief-.012,.009)+.6*line(v-.726,.014);
   float stud=length(vec2(1.42*fract(12.*u)-.71,15.*(v-.814)));
   float lock=min(length(face-vec2(0.,.071))-.114,max(face.x-.065+.18*face.y,abs(face.y+.139)-.16));
   col=mix(vec3(.013,.006,.071),vec3(.015,.81,.91),.09+.38*f.x+.32*f.y+.23*wind);
   col*=.39+.71*light;
   col+=vec3(.36,.87,1.04)*glint;
   col=mix(col,hot*(.26+.36*light),clamp(gold+line(stud,.24)+line(lock,.036),0.,1.));
   col=mix(col,mix(dark,hot,wind),1.-smoothstep(-.019,.004,lock));
   col+=hot*wind*(.081+.34*line(face.x,.018));
 #elif KIND==11
   col=mix(vec3(.24,.063,.021),hot,.22+.66*light+.25*fresnel)*base;
 #elif KIND==12
   float seam=abs(v-.5+.16*(f.x-.5));
   float ray=1.-smoothstep(.007,.35,seam);
   col=mix(vec3(.007,.054,.22),base,.24+.38*f.x+.39*ray);
   col+=hot*(.74*line(seam-.38,.014)+.63*line(seam,.018));
   alpha*=smoothstep(0.,.14,u)*(1.-smoothstep(.53,.99,u+.14*f.x))*(.16+.84*ray);
`
const pearl = [0.56, 1.4, 1.88],
  gold = [1.18, 0.97, 0.73],
  jade = [0.04, 1.21, 1.19]
export function keepsake(shop, mobile, seeds) {
  const dial = shop.make(
    9,
    5,
    'Memory dial',
    surface(112, 5, (u, v) => [sin(TAU * u) * v, 0, cos(TAU * u) * v]),
    false,
    0,
  )
  const caseHalf = shop.make(10, 10, 'Heart locket', surface(36, 18, heart), false, 3)
  const link = shop.make(11, 116, 'Watch chain', surface(12, 5, curl), false, 2)
  const spiral = shop.make(
    12,
    24,
    'Unwinding spring',
    surface(40, 6, (u, v) => {
      const a = 4.7 * u + v * 0.45,
        r = 0.42 + 1.61 * max(0, sin(PI * u)) ** 0.85 - 0.39 * u
      return [r * sin(a), u ** 1.26 + 0.094 * v, r * cos(a)]
    }),
    false,
    2,
  )
  const state = new Float32Array(3)
  return (a, f) => {
    const yaw = a.yaw
    for (let i = 4; i >= 0; i--) {
      const spot = footprint(a, i)
      if (!spot) continue
      const age = a.t - a.beats[i],
        since = a.t - (4 - i) * memoryStep
      if (age > 0.86) continue
      const x = spot.x - f.ox,
        z = spot.z - f.oz
      // Stopping still records several hits in the same place. Keep their
      // beats but show only the next intact locket at this position.
      let covered = false
      for (let j = 0; j < i; j++) {
        const earlier = footprint(a, j)
        if (
          earlier &&
          a.t > (4 - j) * memoryStep + 0.08 &&
          a.t < a.beats[j] + 0.03 &&
          hypot(spot.x - earlier.x, spot.z - earlier.z) < 0.82
        )
          covered = true
      }
      if (covered) continue
      const birth = smooth(0, 0.21, since)
      const wind = smooth(-0.37, -0.045, age)
      const opening = smooth(-0.042, 0.2, age)
      const release = 1 - smooth(0.085, 0.39, age)
      const size = birth * (0.57 + 0.29 * wind) * (1 - 0.48 * opening)
      const y = 0.77 + 0.12 * sin(4 * a.t + i) + 0.56 * wind + 0.57 * opening
      state[0] = age
      dial(
        x,
        0.047,
        z,
        memoryRadius,
        1,
        memoryRadius,
        a.yaw,
        0,
        0,
        state,
        birth * (0.085 + 0.915 * wind) * release,
      )
      state[0] = wind * (1 - opening)
      for (let side = -1; side <= 1; side += 2) {
        const d = side * (0.93 * opening + 0.026 * wind)
        caseHalf(
          x + cos(yaw) * d,
          y,
          z - sin(yaw) * d,
          side * size,
          size,
          size,
          yaw + side * opening * 1.51,
          -0.51 + 0.16 * sin(since * 4),
          -side * opening * 0.44,
          state,
          birth * release,
        )
      }
      const next = footprint(a, i + 1)
      if (next && release) {
        const dx = next.x - spot.x,
          dz = next.z - spot.z,
          len = hypot(dx, dz)
        const count = min(22, Math.floor(len / 0.158))
        const direction = atan2(dx, dz)
        for (let k = 1; k < count; k++) {
          const p = k / count,
            glow = 1 - smooth(0.0, 0.22, Math.abs(p - 1 - age * 3.1))
          const h = 0.71 - 0.21 * sin(PI * p) + 0.24 * glow
          link(
            x + p * dx,
            h,
            z + p * dz,
            0.073,
            0.081,
            0.103,
            direction,
            0,
            k % 2 ? 0.41 : 1.89,
            glow > 0.52 ? pearl : gold,
            birth * release,
          )
        }
      }
      if (age < -0.1) continue
      const rise = 1 - (1 - clamp((age + 0.09) / 0.68)) ** 3
      const spiralHeight = rise * (4.37 + 0.33 * sin(i))
      const rotate = a.yaw + age * 4.1
      for (let j = 0; j < 6; j++)
        spiral(
          x,
          0.04,
          z,
          1,
          spiralHeight,
          1,
          rotate + (j * TAU) / 6,
          0,
          0,
          j % 2 ? pearl : jade,
          wind * (1 - smooth(0.105, 0.44, age)),
        )
      const spread = smooth(-0.043, 0.11, age) * (1 - smooth(0.32, 0.79, age))
      shop.wing(
        x,
        0.68 + 3.25 * rise,
        z,
        1.13 * spread,
        0.87 * spread,
        0.67 * spread,
        yaw + age * 1.28,
        -0.66,
        0.36 * sin(i * 3 + age * 6),
        jade,
        spread,
      )
      for (let j = 0; j < (mobile ? 8 : 16); j++) {
        const [p, q, h] = seeds[j + i * 16]
        const t = age - 0.085 * p
        if (t <= 0) continue
        const k = j * 2.4 + rotate * 0.43,
          r = 0.22 + 1.65 * q * rise
        const s = (0.15 + 0.31 * h) * (1 - smooth(0.24, 0.65, t))
        shop.shard(
          x + r * sin(k),
          0.04 + max(0, t * (5.7 + 7 * q - 14 * t)),
          z + r * cos(k),
          s,
          s * 1.69,
          s,
          k,
          1 + t * 5,
          p * 5,
          j % 3 ? pearl : gold,
          spread,
        )
      }
    }
  }
}
