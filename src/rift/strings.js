import { surface, TAU } from '../mesh'
import { rim } from './duel'
import { smooth } from '../combat'

const { sin, cos, PI, hypot, sqrt, abs, max, min } = Math
const halfLane = 1.16

// The three instruments lie along chords of the circular stage. Parameterise
// every longitudinal strand by its own endpoints, including grazing chords.
export const stringWarp = `
 #if FORM>=33 && FORM<=35
    float age=paint.y, side=paint.z;
    float l=2.*uv.x-1., v=uv.y;
    float bridge=sqrt(max(0.,1.-l*l));
    float snap=smoothstep(-.105,.012,age);
    float tremor=snap*(1.-smoothstep(.04,.46,age));
    float phase=abs(l)*10.-age*19.+.42*paint.x+1.3*sin(l*5.+age*7.);
    float swell=.5+.5*cos(phase);
    float tension=smoothstep(-.69,-.09,age);
    float amp=bridge*(.21+1.23*swell*swell+.17*cos(phase*2.+l));
    #if FORM==33
      p.x=(2.*v-1.)*${halfLane};
      p.y=.034;
    #elif FORM==34
      // Five wires return to tension at slightly different frequencies.
      float flex=sin(l*8.+3.*side+age*(32.+side*3.));
      float axis=.39*side*(1.-.72*tremor);
      float thickness=.012+.008*tension+.011*tremor;
      p.x=axis+.22*tremor*bridge*flex+thickness*cos(6.2831853*v);
      p.y=.12+.59*tension+.24*(1.-bridge)+.19*side*tension+
        bridge*(1.-snap)*tension*(.57+.19*side)+tremor*(amp+.14*flex)+thickness*sin(6.2831853*v);
    #else
      // A pair of pressure fronts bow outward from the vibrating strings.
      float roll=sin(v*3.14159);
      p.x=side*(.04+v*.95+.15*roll*sin(phase+5.*v));
      p.y=.052+tremor*(.28+amp*1.47)*(1.-v*v)+roll*.13;
    #endif
    float crossLane=clamp(paint.x+p.x,-${rim},${rim});
    p.x=crossLane-paint.x;
    p.z=l*sqrt(max(0.,${rim * rim}-crossLane*crossLane));
 #endif
`

export const stringInk = `
 #elif FORM>=33 && FORM<=37
   vec3 brass=vec3(1.77,.79,.19), pearl=vec3(2.72,2.05,1.09);
   vec3 lapis=vec3(.013,.004,.069),azure=vec3(.023,.218,.48);
   float age=dye.y;
   float impulse=1.-smoothstep(.02,.22,abs(age));
   float run=abs(u-.5)*2.;
   float crest=pow(max(.001,.5+.5*cos(run*10.-age*19.+.42*dye.x+1.3*sin((2.*u-1.)*5.+age*7.))),5.);
   #if FORM==33
     float x=abs(v-.5)*2.;
     float k=fract(localP.z*.37+.5);
     float stave=line(x-.72,.017)+line(x-.84,.009);
     float inlay=line(abs(k-.5)*2.+abs(x-.36)*1.82-.43,.026);
     float jet=1.-smoothstep(.0,.46,x);
     vec2 wave=flow(vec2(localP.z*.15,v*.4),age*1.7);
     c=mix(lapis,azure,.16+jet*.43+wave.x*.21);
     c+=vec3(.029,.39,.91)*jet*(crest+.69*impulse);
     c+=brass*(.35*stave+inlay*.27+.43*line(x-.96,.017));
     alpha*=.73+.24*impulse;
   #elif FORM==34
     float wind=sin(v*6.283+u*133.-time*17.);
     float glint=pow(max(.001,.5+.5*wind),6.);
     c=mix(brass*.41,pearl,.24+.74*glint)+crest*vec3(.46,.37,.22);
     if(abs(dye.z)==1.) c=mix(azure,vec3(.83,1.86,2.23),.35+.65*glint);
     c*=.56+.15*impulse;
   #elif FORM==35
     vec2 eddy=flow(vec2(u*4.7-age*.45,v*.62),time*.76);
     float harp=fract(localP.z*3.1+.11*eddy.x);
     float flute=sin(v*29.-run*32.+age*24.);
     float chord=line(harp-.5,.033)*smoothstep(.27,.8,eddy.x);
     float wisp=pow(max(.001,.5+.5*flute),4.)*eddy.x;
     c=mix(lapis,azure,.08+.64*v+.18*flute);
     c+=vec3(.024,.97,.73)*(.32*wisp+.69*crest*v+.49*chord);
     c+=pearl*(.39*line(v-.024,.017)+.27*line(v-.147,.009)+.18*line(v-.95,.022));
     alpha*=(.96+.04*eddy.x)*(1.-.47*smoothstep(.34,.79,v));
   #else
     vec3 N=normalize(cross(dFdx(viewP),dFdy(viewP))+vec3(.00001));
     float facet=abs(dot(N,normalize(vec3(.35,.76,.53))));
     c=mix(vec3(.21,.034,.011),brass,facet)+pearl*pow(max(.001,facet),13.);
     #if FORM==36
       float stripe=abs(fract(v*3.)-.5);
       c=mix(c,lapis+.26*azure*facet,.86*line(stripe,.235));
       c+=brass*line(stripe-.268,.032);
     #else
       c+=vec3(.28,.79,1.35)*smoothstep(.3,.79,u);
     #endif
   #endif
`

// Curved lyre horns with a scroll at the tip. Cross-sections taper into the curl.
function horn(u, v) {
  const a = TAU * v,
    hook = max(0, (u - 0.67) / 0.33) * 4.64
  const x = 0.085 + 0.71 * sin(PI * min(0.65, u * 1.12)) - 0.16 * (1 - cos(hook))
  const y = 2.34 * min(u, 0.67) + 0.18 * sin(hook) + 0.093 * hook
  const r = 0.026 + 0.103 * max(0, sin(u * PI)) ** 0.7 + 0.047 * cos(u * 11) ** 4
  return [x + r * cos(a), y, 0.27 * sin(u * PI) + r * sin(a)]
}
// Arched saddle, with five raised seats where the wires meet the frame.
function saddle(u, v) {
  const x = 2 * u - 1,
    a = TAU * v
  const r = 0.047 + 0.067 * max(0, cos(4 * PI * x)) ** 4
  return [x, 0.98 + 0.42 * x + 0.09 * cos(PI * x) + r * cos(a), 0.22 + r * sin(a)]
}
// A single connected head, stem and curling flag, lofted as one note.
function quaver(u, v) {
  const a = TAU * v,
    h = min(1, u / 0.48),
    flag = max(0, (u - 0.76) / 0.24)
  const r = 0.032 + 0.205 * max(0, sin(PI * h)) ** 0.72
  return [
    0.18 * h + r * cos(a) + 0.31 * flag,
    0.3 * h + max(0, min(0.28, u - 0.48)) * 2.13 - 0.32 * flag ** 2 + 0.083 * cos(a) * flag,
    r * 0.66 * sin(a) + 0.075 * flag * sin(PI * flag),
  ]
}

export function crossedStrings(pool, touch, seeds) {
  const grid = (u, v) => [u, 0, v]
  const print = pool('Stave', surface(2, 72, grid), 3, 33, true, 1)
  const wire = pool('Harp strings', surface(touch ? 64 : 106, 5, grid), 30, 34, true, 4)
  const bow = pool('Resonance', surface(touch ? 72 : 120, 12, grid), 6, 35, true, 2)
  const bridge = pool('Lyre', surface(36, 9, horn), 24, 36, true, 3)
  const comb = pool('Saddle', surface(48, 7, saddle), 12, 36, true, 4)
  const note = pool('Quavers', surface(24, 8, quaver), 42, 37, true, 5)
  const params = new Float32Array(3)
  return (a, f) => {
    for (let i = 0; i < 2; i++) {
      const age = a.t - a.beats[i]
      const fade = 1 - smooth(0.13, 0.51, age)
      const charge = smooth(i ? -0.85 : -1.12, -0.37, age)
      if (!fade || !charge) continue
      const yaw = a.yaw + (i * PI) / 2,
        c = cos(yaw),
        s = sin(yaw)
      const centre = a.x * c - a.z * s
      const strike = smooth(-0.096, -0.006, age) * fade
      for (let j = -1; j <= 1; j++) {
        const offset = centre + j * 4.6
        if (abs(offset) >= rim + halfLane) continue
        const x = c * offset - f.ox,
          z = -s * offset - f.oz
        const span = sqrt(max(0, rim * rim - offset * offset))
        params[0] = offset
        params[1] = age
        params[2] = 0
        print(x, 0, z, 1, 1, 1, yaw, 0, 0, params, strike)
        for (let strand = -2; strand <= 2; strand++) {
          if (abs(offset + 0.39 * strand) >= rim) continue
          params[2] = strand
          wire(x, 0, z, 1, 1, 1, yaw, 0, 0, params, charge * fade)
        }
        for (let side = -1; side <= 1; side += 2) {
          params[2] = side
          bow(x, 0, z, 1, 1, 1, yaw, 0, 0, params, strike)
          if (span < 2.4) continue
          const end = side * (span - 1.15)
          const scale = min(1, (rim - hypot(s * end + c * offset, c * end - s * offset)) / 1.08)
          comb(
            x + s * end,
            0,
            z + c * end,
            0.83 * scale,
            charge * fade,
            side * 0.74,
            yaw,
            0,
            0,
            params,
            charge * fade,
          )
          for (let k = -1; k <= 1; k += 2) {
            const dx = k * c,
              dz = -k * s
            bridge(
              x + s * end + 0.03 * dx,
              0,
              z + c * end + 0.03 * dz,
              k * scale,
              charge * fade * (0.86 + 0.24 * strike),
              side * 0.74,
              yaw,
              0,
              0,
              params,
              charge * fade,
            )
          }
        }
        if (age < -0.05 || span < 2) continue
        const count = touch ? 7 : 12
        for (let k = 0; k < count; k++) {
          const [p, q, w] = seeds[k + 12 * (j + 1)]
          const t = age + 0.05 - 0.08 * p
          if (t <= 0) continue
          const along = ((2 * (k + 0.38)) / count - 1) * (span - 1.34)
          const slide = (q - 0.5) * 1.18
          const size = (0.42 + 0.51 * p) * smooth(0, 0.09, t) * (1 - smooth(0.19, 0.48, t))
          if (hypot(offset + slide, along) > rim - 0.51) continue
          note(
            x + c * slide + s * along,
            0.36 + t * (7 + 5 * w - 15 * t),
            z - s * slide + c * along,
            size,
            size,
            size,
            yaw + q * 2 - 1 + t * 3,
            0.47 * sin(t * 8 + q),
            0.46 - w,
            params,
            fade,
          )
        }
      }
    }
  }
}
