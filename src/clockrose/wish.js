import { TAU, surface } from '../mesh'
import { smooth, clamp } from '../combat'
import { rim } from '../rift/duel'
const { sin, cos, PI, pow, max, exp } = Math

// A radial loft from the body to the outer margin. The forewing, hindwing
// and swallowtail share the same radial veins and flex at the root.
function emperor(u, v) {
  const a = 1.41 - v * 2.78
  const fore = exp(-(((v - 0.244) / 0.186) ** 2))
  const tail = exp(-(((v - 0.807) / 0.026) ** 2))
  const hind = exp(-(((v - 0.651) / 0.147) ** 2))
  const radius = 0.235 + 0.98 * fore + 0.59 * hind + 0.39 * tail + 0.025 * cos(v * TAU * 12)
  const r = radius * u
  return [
    r * cos(a),
    r * sin(a) * (0.82 + 0.11 * v),
    0.21 * sin(u * PI) + 0.19 * r * r + 0.044 * cos(v * TAU * 12) * u,
  ]
}
function bud(u, v) {
  const a = TAU * v + 1.67 * u
  const r = pow(max(0, sin(u * PI)), 0.69) * (0.83 + 0.12 * sin(7 * a + u * 4) + 0.12 * cos(3 * a))
  return [r * sin(a), u - 0.5, r * cos(a)]
}
function plume(u, v) {
  const w = 2 * v - 1
  const span = pow(max(0, sin(PI * u)), 0.72)
  return [
    span * (0.51 * w + 0.29 * sin(6 * u) + 0.16 * w * w),
    u,
    0.35 * span * (1 - w * w) + 1.78 * u * u,
  ]
}
function wake(u, v) {
  const a = u * TAU
  const r = 1 - 0.24 * v + 0.021 * sin(a * 13 + v * 4) * v
  return [sin(a) * r, 0.06 + sin(PI * v) * (0.49 + 0.22 * sin(a * 17) + 0.17 * sin(33 * a)), cos(a) * r]
}
function mosaic(u, v) {
  const a = u * TAU
  return [sin(a) * v, 0.049, cos(a) * v]
}
// The hot splinters drag a twisting tail, shed speed, then fall over
// the outside of the wave. The tip leads and the tail catches up.
function comet(u, v) {
  const a = TAU * v
  return [u, cos(a), sin(a)]
}
function splinter(u, v) {
  const a = v * TAU,
    r = 0.29 * max(0, sin(PI * u)) * (1.3 - u)
  return [r * sin(a), u - 0.5, r * cos(a) + 0.22 * u * u]
}

export const wishWarp = `
 #if KIND==13
   float age=paint.x;
   float tip=uv.x*uv.x;
   float fold=paint.z+tip*(.24*sin(13.*age-6.*uv.x+uv.y*4.)-.31);
   p.z+=tip*.09*sin(27.*uv.y+age*14.);
   p.xz=mat2(cos(fold),sin(fold),-sin(fold),cos(fold))*p.xz;
   p.y+=tip*.084*sin(8.*uv.y-6.*age);
 #elif KIND==14
   p.xz*=1.+.087*sin(18.*uv.x+6.283*uv.y*8.-13.*paint.x);
 #elif KIND==16
   p.x+=uv.x*.14*sin(7.*uv.x+time*9.);
 #elif KIND==19
   float head=max(.0,paint.x);
   float t=max(.0,head-.24*uv.x);
   float radius=paint.y*(1.-exp(-3.83*t));
   float thickness=(.006+.088*pow(max(.001,1.-uv.x),2.))*(1.-smoothstep(.45,1.08,head));
   p=vec3(radius*sin(1.27*t)+p.y*thickness,t*(paint.z-14.4*t)+thickness*p.z,radius*cos(1.27*t));
 #elif KIND==17
   p.y*=1.+.29*sin(62.8318*uv.x+uv.y*4.-time*11.)+.24*cos(uv.x*213.628+uv.y*3.2+time*17.);
   p.xz*=1.+.045*sin(uv.x*119.38+uv.y*2.1+time*7.)*uv.y;
 #endif`

export const wishInk = `
 #elif KIND==19
   col=mix(vec3(3.8,2.4,.88),vec3(1.04,.034,.13),smoothstep(.01,.71,u));
   alpha*=1.-smoothstep(.17,.96,u);
 #elif KIND>=13 && KIND<=18
   float age=color.x;
   float freed=color.y;
   float strike=1.-smoothstep(.012,.088,abs(age));
   vec3 wine=mix(vec3(.066,.001,.086),vec3(.005,.024,.095),freed);
   vec3 ruby=mix(vec3(.91,.008,.118),vec3(.009,.57,.58),freed);
   vec3 fire=mix(vec3(2.43,.22,.24),vec3(.24,1.63,1.68),freed);
   vec3 dawn=mix(vec3(2.7,1.25,.31),vec3(.92,2.18,1.74),freed);
   vec3 pearl=vec3(4.6,3.72,2.14);
   #if KIND==13
     // Leaded rose glass with a dark edge, gold tracery and peacock eyes.
     float bend=v+.038*sin(5.*u+v*7.)+.016*sin(10.*u-2.*age);
     float ribs=abs(fract(bend*12.)-.5);
     float veins=line(ribs-.483,.014)+.4*line(ribs-.43,.011);
     float tips=u+.031*cos(v*75.398);
     float rim=line(u-.972,.009)+.52*line(tips-.825,.006);
     float windows=length(vec2((tips-.91)*14.,ribs*2.9));
     float dots=1.-smoothstep(.26,.48,windows);
     vec2 spot=vec2((u-.63)*1.27,(v-.235)*2.09);
     float eyeSpot=length(spot);
     float inner=length(vec2((u-.61)*1.09,(v-.637)*1.57));
     float sky=abs(sin(11.*atan(spot.y,spot.x+.0001)+eyeSpot*28.));
     float iris=line(eyeSpot-.123,.006)+line(eyeSpot-.088,.008);
     float band=.24+.22*cos(12.*u-3.*age)+.27*f.x;
     vec3 mid=mix(ruby,vec3(.18,.008,.52),smoothstep(.3,.78,u));
     col=mix(vec3(.021,.002,.046),mid,band+.28*f.y);
     col+=ruby*.29*(.5+.5*sin(18.*u+2.*f.x+6.*ribs));
     col=mix(col,vec3(.014,.001,.062),smoothstep(.69,.86,tips));
     col=mix(col,vec3(.011,.19,.24)+.54*vec3(.04,.54,.89)*f.y,1.-smoothstep(.041,.14,inner));
     col=mix(col,vec3(.031,.73,.96)*(.15+.48*f.x+.11*sky),1.-smoothstep(.049,.113,eyeSpot));
     col+=dawn*(rim*.44+.47*dots+.21*veins*(1.-smoothstep(.61,.92,u))+.26*iris+.23*line(inner-.109,.008));
     col+=fire*(.12*(1.-u)*f.y+.65*pow(max(.001,1.-u),4.));
     col+=pearl*(.21*strike+.19*line(u-.37-age,.009)+.29*line(eyeSpot-.038,.009));
     float ash=smoothstep(.54,1.32,age+.23*u);
     float split=f.x*.62+.19*f.y+.13*ribs+.06*(1.-u);
     alpha*=smoothstep(ash-.19,ash+.055,split);
     col+=dawn*.53*line(split-ash,.05)*ash;
   #elif KIND==14
     vec2 curl=flow(vec2(v*1.91,u*.82-age*.72),time*.67);
     float filament=abs(sin(18.*u+11.*curl.x+4.*curl.y-age*15.));
     float molten=.61*curl.x+.26*f.y+.13*filament+.23*edge;
     col=mix(wine,fire,smoothstep(.19,.75,molten));
     col+=dawn*line(molten-.48,.041)+pearl*(.37*strike+.58*smoothstep(.57,.91,molten)+.37*fresnel);
     alpha*=smoothstep(.04,.41,molten-.43*smoothstep(.13,.68,age));
   #elif KIND==15
     float a=u*6.2831853;
     float rose=v+.091*cos(a*12.+v*2.3)+.04*cos(6.*a);
     float inset=abs(fract(rose*3.33)-.5);
     float inlay=line(inset-.45,.015)+.56*line(inset-.39,.009);
     float pin=fract(u*24.+v*.23+.037*f.x);
     float split=line(pin-.5,.012)*smoothstep(.18,.5,v);
     float front=1.-smoothstep(.02,.16,abs(v-color.z));
     float vein=abs(sin(a*13.+2.*f.x+3.*v));
     col=mix(vec3(.023,.001,.041),wine,.33+.47*f.x);
     col+=ruby*(.11*f.y+.17*front+.18*line(vein,.021));
     col+=fire*(.081*inlay+.16*split+.11*front+.16*strike);
     col+=dawn*(.21*line(rose-.71,.005)+.24*inlay*front+.2*line(v-.984,.006));
     alpha*=(1.-smoothstep(.96,1.,v))*(.82+.17*f.x);
   #elif KIND==16
     float rib=abs(v-.5+.27*(f.x-.5));
     float glow=1.-smoothstep(.018,.33,rib);
     col=mix(wine,fire,glow*.41+f.y*.17);
     col+=dawn*(.55*line(rib,.029)+.23*line(rib-.24,.015));
     col+=pearl*glow*(strike*.71+.51*smoothstep(.71,.94,u));
     alpha*=smoothstep(.014,.29,u)*smoothstep(.0,.25,.53-rib)*(1.-smoothstep(.67,1.08,u+.25*f.x));
   #elif KIND==17
     float comb=abs(v-.34-.48*(f.x-.5));
     float crack=1.-smoothstep(.01,.17,comb);
     float foam=smoothstep(.19,.69,f.x+.29*f.y);
     col=mix(wine,fire,f.x*.31+.27*crack)+dawn*(.38*crack+.13*f.y)+pearl*.21*line(comb,.024);
     alpha*=foam;
     alpha*=smoothstep(.0,.14,v)*(1.-smoothstep(.43,.93,v+.21*f.y));
   #else
     float facet=abs(fract(v*5.)-.5);
     col=mix(wine,ruby,.22+.58*light);
     col+=dawn*(.51*line(facet-.46,.034)+.53*fresnel)+pearl*pow(max(.001,light),8.);
   #endif
`

export function finale(shop, mobile, seeds) {
  const wings = shop.make(
    13,
    2,
    'Empress',
    surface(mobile ? 28 : 48, mobile ? 96 : 156, emperor),
    false,
    2,
  )
  const star = shop.make(14, 1, 'Wishing star', surface(36, 72, bud), false, 3)
  const floor = shop.make(15, 1, 'Rose glass', surface(192, 7, mosaic), false, 0)
  const jet = shop.make(16, 48, 'Corolla', surface(mobile ? 22 : 36, 7, plume), false, 3)
  const wave = shop.make(17, 2, 'Blast front', surface(176, 10, wake), false, 1)
  const streak = shop.make(19, 30, 'Starfall', surface(26, 5, comet), false, 4)
  const debris = shop.make(18, 132, 'Cocoon glass', surface(8, 5, splinter), false, 4)
  const dye = new Float32Array(3)
  const amber = [1.46, 0.52, 0.15],
    aqua = [0.031, 1.11, 1.16],
    ruby = [1.56, 0.043, 0.22]
  return (age, broken, x, z, yaw, reduced) => {
    if (age < -0.59 || age > 2.07) return
    const first = broken ? 0 : -0.59
    const heat = smooth(first, broken ? 0.035 : -0.18, age)
    const d = max(0, age),
      time = d * (broken ? 1.42 : 1)
    const expand = 1 - (1 - clamp(time / 0.43)) ** 3
    const after = 1 - smooth(0.51, 1.98, time)
    const base = broken ? 1.56 : 2.24
    const force = broken ? 0.57 : 1
    dye[0] = age
    dye[1] = broken ? 1 : 0
    dye[2] = expand
    const core = (0.98 - 0.77 * smooth(-0.23, -0.035, age) + 3.9 * (1 - exp(-23 * d))) * force
    star(
      x,
      base,
      z,
      core,
      core * 1.8,
      core,
      yaw + age * 1.67,
      0,
      0,
      dye,
      heat * (1 - smooth(0.081, 0.52, time)),
    )
    const pull = smooth(first, broken ? 0.03 : -0.16, age) * (1 - smooth(-0.094, 0.012, age))
    if (!broken && pull > 0) {
      for (let i = 0; i < 42; i++) {
        const [p, q, w] = seeds[i]
        const t = clamp((age + 0.55 - 0.17 * q) / 0.38)
        const r = 0.31 + 8.21 * (1 - t) ** 2
        const a = i * 2.4 + t
        const size = (0.21 + 0.39 * w) * (1 - t)
        debris(
          x + sin(a) * r,
          base + (p - 0.34) * (1 - t) * 6,
          z + cos(a) * r,
          size,
          size * 2.3,
          size,
          a,
          1.54,
          0.09,
          dye,
          pull,
        )
      }
    }
    if (age < 0) return
    const extent = broken ? 5.78 : rim
    floor(x, 0, z, extent, 1, extent, yaw, 0, 0, dye, after * (broken ? 0.52 : 0.96))
    for (let i = 0; i < 2; i++) {
      const speed = clamp((time + 0.02 - 0.098 * i) / 0.55)
      if (!speed) continue
      const radius = extent * (1 - (1 - speed) ** 2)
      wave(
        x,
        0,
        z,
        radius,
        (i ? 0.86 : 2.36) * force,
        radius,
        yaw + 0.19 * i,
        0,
        0,
        dye,
        1 - smooth(0.67, 1, speed),
      )
    }
    // Each glass wing opens from the blast centre, then lifts, flexes and
    // burns away from the tips inward. A broken seal vents into a small flock.
    if (!broken) {
      const open = 1 - (1 - clamp((time + 0.008) / 0.35)) ** 3
      const lift = 3.33 + 1.66 * expand + 0.93 * smooth(0.44, 1.33, time)
      dye[2] = 1.19 * (1 - open) + 0.26 * sin(8 * time) * Number(!reduced) - 0.085
      for (let k = -1; k <= 1; k += 2)
        wings(
          x,
          lift,
          z,
          k * 12.6 * open,
          8.27 * open,
          6.73 * open,
          yaw,
          -0.14,
          0,
          dye,
          1 - smooth(0.76, 1.33, time),
        )
    }
    const count = mobile ? 22 : 34
    for (let i = 0; i < count; i++) {
      const [p, q, w, l] = seeds[i]
      const t = time - 0.12 * p
      if (t < 0) continue
      const a = i * 2.4 + 0.35 * t
      const speed = 1 - (1 - clamp((t + 0.018) / 0.45)) ** 3
      const angle = i % 3 === 0 ? 0.29 + q * 0.42 : 1.08 + q * 0.56
      const height = force * (6.42 + 6.21 * w) * speed
      const size = force * (0.43 + 2.19 * l) * (1 - smooth(0.16, 0.86, t))
      jet(
        x,
        base * 0.72,
        z,
        size,
        height,
        size,
        a,
        angle + 0.58 * t,
        0.22 * (p - 0.5),
        dye,
        1 - smooth(0.13, 0.75, t),
      )
    }
    for (let i = 0; i < (mobile ? 66 : 132); i++) {
      const [p, q, w, l] = seeds[i]
      const t = time - 0.096 * l
      if (t < 0) continue
      const a = i * 2.4 + 0.21 * t
      const r = force * (1.6 + 10.89 * p) * (1 - exp(-4.9 * t))
      const h = base + force * t * (6.2 + 19.3 * q - 16.8 * t)
      if (h < 0) continue
      const size = force * (0.15 + 0.87 * w * w) * (1 - smooth(0.56, 1.55, t))
      debris(
        x + sin(a) * r,
        h,
        z + cos(a) * r,
        size,
        1.53 * size,
        size,
        a + 3 * t,
        1.6 - 4.3 * t + l,
        w * 6 + t * 6,
        dye,
        after,
      )
    }
    if (!broken) {
      for (let i = 0; i < (mobile || reduced ? 14 : 30); i++) {
        const [p, q, w] = seeds[131 + i]
        const track = d - 0.18 * p
        if (track <= 0 || track >= 1.17) continue
        dye[0] = track
        dye[1] = 6.1 + 6.7 * w
        dye[2] = 10.37 + 12.4 * q
        streak(
          x,
          base,
          z,
          1,
          1,
          1,
          i * 2.4,
          0,
          0,
          dye,
          smooth(0.0, 0.089, track) * (1 - smooth(0.47, 1.17, track)),
        )
      }
    }
    for (let j = 0; j < (mobile ? 16 : 32); j++) {
      const [p, q, w] = seeds[97 + j]
      const t = time - (broken ? 0.021 : 0.32) - 0.34 * q
      if (t < 0) continue
      const a = j * 2.4 + t * (p - 0.48) * 1.43
      const r = force * (2.7 + 8.97 * w) * (1 - exp(-3.2 * t))
      const h = 1.64 + t * (1.55 + 6 * p) + 0.49 * sin(6 * t + j)
      const size = (0.32 + 0.58 * q) * smooth(0, 0.19, t)
      shop.wing(
        x + r * sin(a),
        h,
        z + r * cos(a),
        size,
        0.72 * size,
        0.41 * size,
        yaw + sin(j + t * 2),
        -0.51,
        0.41 * cos(j + 4 * t),
        broken ? aqua : j % 3 ? ruby : amber,
        after,
      )
    }
  }
}
