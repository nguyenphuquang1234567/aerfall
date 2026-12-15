// The Drowned Sun, from floor contact to the last cinders. The instance
// buffers, depth sample, woven flow map and light belong to the opera.
import { TAU, surface } from '../mesh'
import { clamp, smooth } from '../combat'

export const eruptionVaryings = `
#if FORM >= 14 && FORM <= 19
 uniform vec2 eruption;
 uniform vec2 shelters[3];
 varying vec3 blastP;
#endif
`

export const eruptionWarp = `
 #if FORM == 14
   // A rolling skin, with large lobes pushing up through smaller curls.
   float e=eruption.x;
   float w=sin(5.4*p.x+e*3.4+sin(p.y*5.7))*cos(4.7*p.z+2.1*p.y-e*2.7);
   w+=.52*sin(9.1*p.y-e*5.+p.z*3.)*sin(10.8*p.x+p.z*9.+e*4.);
   p*=1.+.135*w;
   p.x+=.085*p.y*sin(p.z*3.+e*4.);
 #elif FORM == 15
   p.x+=.085*uv.x*sin(uv.x*8.-eruption.x*11.);
 #elif FORM == 16
   float a=uv.x*6.283185;
   float speed=eruption.x*6.;
   p.y*=1.+.23*sin(9.*a-speed)+.21*cos(19.*a+2.*speed);
   p.xz*=1.+.016*sin(12.*a-speed)+.012*cos(19.*a+uv.y*5.+speed);
 #elif FORM == 19
   float a=6.283185*uv.x;
   float bend=sin(a*6.+uv.y*8.-7.6*eruption.x);
   p.xz*=.92+.11*bend+.093*cos(5.*a-19.*uv.y+16.*eruption.x);
 #endif
 #if FORM >= 14 && FORM <= 19
   blastP=(instanceMatrix*vec4(p,1.)).xyz;
 #endif
`

export const eruptionInk = `
 #elif FORM >= 14 && FORM <= 19
   float age=eruption.x;
   vec2 ground=blastP.xz;
   float dist=length(ground);
   float heat=1.-smoothstep(.11,1.26,age);
   float punch=(1.-smoothstep(.018,.105,age))*(1.-.76*eruption.y);
   // Leave windows in the advancing front at the three jade canopies.
   float cover=min(distance(ground,shelters[0]),min(distance(ground,shelters[1]),distance(ground,shelters[2])));
   float gap=(1.-smoothstep(1.95,2.96,cover))*(1.-smoothstep(3.3,5.5,blastP.y));
   alpha*=1.-.93*gap;
   vec3 soot=vec3(.022,.003,.032),carmine=vec3(.66,.017,.043);
   vec3 fire=vec3(2.04,.185,.018),amber=vec3(3.05,1.14,.085),light=vec3(4.3,3.05,1.28);
   #if FORM == 14
     // The foot of the cloud remains incandescent while the rolling head
     // cools into a broken silhouette edged with narrow lines of flame.
     vec3 q=localP;
     vec2 xy=vec2(q.x+.65*q.z,q.y-.53*q.z);
     vec2 curl=flow(xy*.28+vec2(.17,-.29)*age,age*.75);
     vec2 sw=flow(.46*xy+curl*.095-vec2(.06,.38)*age,age*.63);
     float skin=.49*curl.x+.34*sw.x+.17*sw.y;
     float outer=smoothstep(.8,6.,dist);
     float hotCore=smoothstep(.4,1.5,dye.r);
     float h=.28*heat+.31*(1.-outer)+.63*skin-.18*q.y-.25*age+.35*hotCore;
     float cold=smoothstep(.29,.69,outer+.18*q.y);
     h-=.18*cold;
     float rim=1.-abs(dot(normalize(cross(dFdx(viewP),dFdy(viewP))+vec3(.00001)),normalize(viewP+vec3(.00001))));
     float seams=abs(fract(2.45*skin+.11*age+.13*q.y)-.52);
     c=mix(soot,vec3(.19,.008,.046),smoothstep(.18,.49,h));
     c=mix(c,carmine,smoothstep(.44,.52,h));
     c=mix(c,fire,smoothstep(.62,.72,h));
     c=mix(c,amber,smoothstep(.86,.94,h));
     c=mix(c,light,smoothstep(1.04,1.25,h));
     c+=fire*(.57*line(seams,.023)+.24*sw.y)*smoothstep(.29,.59,h);
     c+=amber*(rim*rim*.46+.22*line(h-.53,.022))*heat;
     c+=vec3(1.3,.116,.011)*(.45*line(skin-.63,.019)+.29*sw.y)*heat*cold;
     c+=punch*vec3(.94,.41,.19);
     float tear=skin+.31*(1.-outer)-smoothstep(.54,1.63,age);
     alpha*=smoothstep(-.12,.065,tear);
   #elif FORM == 15
     // Curved, ribbed ejecta, each with a narrow luminous spine. The root
     // burns away first, leaving tapering fragments of the two wings.
     float sweep=age*1.36;
     vec2 f=flow(vec2(.86*v+.079*sin(7.*u-sweep*4.),.39*u-sweep),age*.98);
     float x=abs(2.*v-1.+.21*(f.x-.5));
     float striae=texture2D(cloth,vec2(2.35*v+.053*f.x,u*.31-sweep)).x;
     float cut=.47*f.x+.26*f.y+.26*striae+.31*bell-.52*x;
     float core=(1.-smoothstep(.03,.25,x))*smoothstep(.19,.78,bell);
     float edge=line(cut-.47,.028);
     c=mix(soot,dye.rgb*.42,smoothstep(.18,.72,cut));
     c+=dye.rgb*(edge*.76+.47*line(striae-.83,.052))*(1.-u*.43);
     c+=amber*core*(.23+.75*striae)+light*(.37*line(x,.038)+.23*punch);
     float erosion=cut+.12*u-.3-.59*smoothstep(.18,1.05,age);
     alpha*=smoothstep(-.08,.07,erosion)*smoothstep(0.,.23,bell);
   #elif FORM == 16
     // A curling tide catches the solar light in its broken leading lip.
     vec2 f=flow(vec2(u*7.,v*.55-.63*age),.83*age);
     float curl=v+.26*f.x+.074*f.y;
     float glint=line(curl-.97,.018)+.42*line(curl-.78,.015);
     c=mix(vec3(.023,.002,.052),carmine,smoothstep(.38,.85,curl));
     c=mix(c,amber,smoothstep(.89,1.06,curl));
     c+=light*glint;
     alpha*=smoothstep(.15,.71,curl)*smoothstep(.02,.11,v)*(1.-smoothstep(.84,1.,v));
   #elif FORM == 17
     // Backlit fragments of black glass. A gilt cut face catches light
     // in flight, then goes dark before the piece reaches the floor.
     float sideID=floor(5.*u);
     float edge=1.-smoothstep(.012,.052,abs(fract(5.*u)-.5));
     float incandescent=step(3.9,sideID)+.8*step(.79,v);
     c=mix(soot,dye.rgb,(.015+edge*.3+incandescent*.76)*(.16+.84*heat));
   #elif FORM == 18
     // Scalloped pressure cracks inscribed into the wet stage.
     vec2 f=flow(ground*.058+vec2(0.,age*.12),age*.32);
     float n=texture2D(cloth,ground*.11+.08*f).x;
     float az=atan(ground.x,ground.y+.00001);
     float veins=abs(fract((az+.031*f.x+.07*n+.088*age)*2.864789)-.5);
     float lines=1.-smoothstep(.002,.017+.059*(1.-v),veins);
     float scorch=.48*f.x+.25*n+.12*f.y+.34-.47*v;
     float front=smoothstep(0.,.48,age)*1.05;
     float hot=clamp(scorch+.12*heat-.48*age-.17,0.,1.);
     c=mix(soot,carmine,smoothstep(.22,.48,hot));
     c=mix(c,fire,smoothstep(.57,.87,hot));
     c+=amber*(lines*.73+.27*line(hot-.46,.019))*(.11+.89*heat);
     c+=light*punch*(1.-v);
     alpha*=smoothstep(.03,.23,scorch)*(1.-smoothstep(.51+.19*front,.99,v));
   #elif FORM == 19
     // The updraft peels off the core in strips. Woven striations move
     // up the column, then separate into torn tips in the cooling tail.
     vec2 f=flow(vec2(u*3.,v*.76-age*1.61),age*1.23);
     float fine=texture2D(cloth,vec2(u*7.+.12*f.x,v*.46-age*1.53)).x;
     float ray=.5+.5*sin(62.83185*u+3.4*v+1.1*f.x+age*4.);
     float molten=.51*f.x+.24*fine+.25*f.y+.53*(1.-v)+.23*ray-.64*smoothstep(.23,1.,age);
     c=mix(soot,carmine,smoothstep(.22,.59,molten));
     c=mix(c,vec3(2.49,.61,.049),smoothstep(.55,.89,molten));
     c=mix(c,vec3(3.6,2.47,1.54),smoothstep(.86,1.18,molten));
     c+=amber*(.48*line(molten-.61,.019)+.57*line(ray-.92,.027));
     c*=1.-.39*eruption.y;
     alpha*=smoothstep(.24,.63,molten)*smoothstep(.0,.096,v)*(1.-smoothstep(.41,.9,v-.19*f.x));
   #endif
   // On a lethal hit the view drops behind Liora, inside the blast.
   // Roll the close highlights off instead of whitening the entire view.
   float nearEye=1.-smoothstep(4.,12.,depth);
   c/=1.+max(vec3(0.),c-.43)*(.65*nearEye+.15*eruption.y);
`

const { sin, cos, PI, exp } = Math
const ivory = [3.45, 2.18, 0.81],
  bronze = [1.65, 0.23, 0.024],
  vermilion = [1.38, 0.038, 0.024],
  gold = [2.56, 0.78, 0.067],
  coal = [0.035, 0.003, 0.033]
const out = (t) => 1 - (1 - clamp(t)) ** 3

function billow(u, v) {
  const a = TAU * u,
    b = PI * v,
    r = sin(b)
  const swell = 1 + 0.095 * r * cos(6 * a + b * 4) + 0.073 * sin(4 * b + 1.27) * cos(3 * a) * r
  return [r * cos(a) * swell, cos(b) * swell, -r * sin(a) * swell]
}
function streamer(u, v) {
  const k = sin(PI * u),
    x = 2 * v - 1
  return [
    0.29 * u * u + x * k * (0.26 + 0.52 * u),
    u + 0.08 * k * (1 - x * x),
    0.62 * u * u + 0.3 * k + 0.13 * k * x * x,
  ]
}
function breaker(u, v) {
  const a = u * TAU
  const r = 0.71 + 0.31 * v + 0.06 * sin(4.3 * v - 0.55)
  const h = (0.49 + 0.52 * cos(a * 8) ** 2 + 0.24 * sin(a * 21 + 0.31)) * v * v * (1.42 - 0.73 * v)
  return [r * sin(a), h, r * cos(a)]
}
function chip(u, v) {
  const a = u * TAU,
    r = v < 0.1 || v > 0.9 ? 0.039 : v < 0.5 ? 0.78 : 1
  return [r * sin(a) + 0.56 * v, v - 0.46, r * 0.69 * cos(a) + 0.26 * v]
}
function column(u, v) {
  const a = u * TAU
  const radius =
    (0.26 + 0.57 * (1 - v) ** 4 + 0.33 * v * v) *
    (0.88 + 0.17 * cos(7 * a + 0.7 * v) + 0.15 * sin(13 * a + v * 2.5))
  return [-sin(a + v * 0.49) * radius, v * (0.83 + 0.17 * cos(a * 6)), cos(a + v * 0.49) * radius]
}
function bed(u, v) {
  const a = u * TAU,
    r = v * (0.93 + 0.06 * cos(7 * a) + 0.03 * cos(15 * a))
  return [r * sin(a), 0.067 * sin(PI * v) ** 2 * (1 + 0.47 * sin(a * 19)), r * cos(a)]
}

export function solarBurst(pool, touch, seeds, light, spark) {
  const ash = pool('Afterglow', surface(108, 10, bed), 1, 18, true, -2)
  const swell = pool('SolarSurf', surface(touch ? 112 : 160, 12, breaker), 2, 16, true, -1)
  const flame = pool('RollingFire', surface(touch ? 22 : 36, touch ? 14 : 22, billow), 13, 14, true)
  const streak = pool('SunFlight', surface(touch ? 22 : 38, 8, streamer), 42, 15, true)
  const jet = pool('SolarJet', surface(touch ? 72 : 128, 18, column), 1, 19, true)
  const rubble = pool('Cinders', surface(5, 3, chip), 72, 17, true, 1.5)
  return (age, yaw, reduced) => {
    if (age < 0 || age >= 2.38) return
    const ignition = out(age / 0.28),
      peak = 1 - smooth(0.03, 0.42, age)
    const surge = out(age / 0.83),
      fade = 1 - smooth(0.52, 1.53, age)
    const wet = 1 - smooth(0.69, 2.23, age)
    const reach = 3.9 + 14.8 * out(age / 0.63)
    ash(0, 0.034, 0, reach, 1, reach, 0, 0, 0, coal, 0.94 * wet)
    light(0, 1.63, 0, (reduced ? 14 : 28) * peak + 7 * fade, gold)
    // The first pressure front outruns the mass. A second, slower fold
    // passes under the fire after the initial shock breaks at the rim.
    for (let j = 0; j < 2; j++) {
      const t = age - j * 0.126
      if (t < 0 || t > 0.98) continue
      const r = 2.4 + (j ? 13.9 : 19.1) * (1 - exp(-t * 3.72))
      const crest = (0.94 + 2.73 * out(t / 0.21)) * (1 - smooth(0.21, 0.91, t))
      swell(
        0,
        0.038,
        0,
        r,
        crest * (j ? 0.54 : 1),
        r,
        yaw + j * 0.83 + t * 0.24,
        0,
        0,
        gold,
        (j ? 0.61 : 0.96) * (1 - smooth(0.32, 0.97, t)),
      )
    }
    if (fade > 0) {
      const mass = 2.25 + 2.55 * ignition
      const rise = 1.02 + 2.17 * surge
      flame(0, rise, 0, mass, 2.64 + 2.22 * ignition, mass, yaw + age * 0.32, 0, 0, bronze, fade)
      const columnAge = age - 0.052
      if (columnAge > 0) {
        const width = 6.28 * out(columnAge / 0.22) * (1 - smooth(0.27, 1.16, columnAge))
        const height = (22.6 + 2.1 * sin(age * 14)) * out(columnAge / 0.32)
        jet(
          0,
          0,
          0,
          width,
          height,
          width,
          yaw + columnAge * 0.81,
          0,
          -0.059,
          ivory,
          1 - smooth(0.27, 1.08, columnAge),
        )
      }
      // Staggered tongues erupt between the three sheltered sectors.
      for (let i = 0; i < 12; i++) {
        if (touch && i % 4 === 3) continue
        const [a, b, c, s] = seeds[i + 19]
        const t = age - c * 0.115
        if (t < 0) continue
        const dir = yaw + ((i + 0.55) * TAU) / 12
        const r = (3.35 + 3.34 * a) * out(t / 0.48)
        const size = (1.93 + 1.73 * b) * out(t / 0.23)
        const h = (1.19 + 3.83 * s) * out(t / 0.58) + 1.61 * t
        flame(
          sin(dir) * r,
          h,
          cos(dir) * r,
          size,
          size * (1.06 + 0.47 * a),
          size,
          dir,
          -t * 0.65,
          c * 0.38,
          coal,
          fade,
        )
      }
      // Two banks of primary feathers spring from the same hinge as
      // the eclipse wings, then shear off at different radial speeds.
      for (let j = 0; j < 2; j++) {
        const sign = j ? 1 : -1
        for (let i = 0; i < 10; i++) {
          const [a, b, c, k] = seeds[i + 7]
          const t = age - 0.094 * c
          if (t <= 0) continue
          const fan = i / 9,
            angle = yaw + sign * (0.51 + fan * 2.17) + t * 0.21
          const lift = out(t / (0.24 + 0.23 * c))
          const h = (8.7 + 8.24 * b) * lift * (1 - 0.24 * smooth(0.38, 1.43, t))
          const r = (0.88 + 4.64 * k) * surge
          const width = (1.58 + 2.21 * a) * lift
          streak(
            r * sin(angle),
            0.19 + r * t,
            r * cos(angle),
            width,
            h,
            h * 0.47,
            angle,
            0.59 + 0.45 * fan + 0.21 * sin(i * 3.8) + t * 0.35,
            -0.27 * sign,
            i % 3 ? vermilion : gold,
            (1 - smooth(0.23 + 0.21 * c, 1.13, t)) * 0.96,
          )
        }
      }
      // Short, sharply tapered rays break the uniform contour at contact.
      for (let i = 0; i < 22; i++) {
        const [a, b, k, s] = seeds[i + 41]
        const t = age - 0.077 * a
        if (t < 0 || t > 0.44) continue
        const dir = yaw + (TAU * (i + 0.41 * b)) / 22
        const h = (7.4 + 12 * k) * out(t / 0.126)
        streak(
          0,
          0.49,
          0,
          0.17 + b * 0.77,
          h,
          h * 0.17,
          dir,
          0.45 + 1.17 * s,
          0.04,
          i % 3 ? ivory : bronze,
          (1 - smooth(0.073, 0.27 + 0.16 * b, t)) * (reduced ? 0.48 : 0.9),
        )
      }
    }
    // Spinning basalt and fine burning splinters, with independent hang times.
    for (let i = 0; i < 72; i += touch ? 2 : 1) {
      const [a, b, c, s] = seeds[i + 83]
      const t = age - b * 0.18
      if (t <= 0) continue
      const duration = 0.64 + 1.26 * c
      const u = t / duration
      if (u >= 1) continue
      const dir = yaw + TAU * a,
        r = 1.05 + (6.23 + 10.71 * s) * (1 - exp(-u * 3.31))
      const y = 0.32 + u * (1 - u) * (7.4 + 29.6 * c)
      const w = (0.078 + 0.405 * b * b) * (1 - smooth(0.79, 1, u))
      rubble(
        r * sin(dir),
        y,
        r * cos(dir),
        w,
        w * (2 + 2 * s),
        w * 1.16,
        dir + t * 9,
        b + 8 * t,
        5 * c + 6 * t,
        i % 3 ? gold : vermilion,
        1 - u * u,
      )
    }
    for (let i = 0; i < 98; i += touch ? 2 : 1) {
      const [a, b, k, w] = seeds[i + 12]
      const t = age - 0.47 * a
      if (t < 0) continue
      const u = t / (0.79 + 1.16 * w)
      if (u >= 1) continue
      const dir = yaw + TAU * b + 0.46 * u,
        r = 1.31 + (3.5 + 11.32 * a) * out(u)
      const y = 0.24 + (1 - u) * u * (9 + 33 * k)
      const size = (0.051 + 0.092 * w) * (1 - u * u)
      spark(
        sin(dir) * r,
        y,
        cos(dir) * r,
        size * 3.4,
        (0.26 + 2.35 * exp(-u * 5)) * (1 - u * u),
        size * 3.4,
        dir,
        0.11 + u * 2.78,
        0,
        i % 3 ? gold : ivory,
        1 - u * u,
      )
    }
  }
}
