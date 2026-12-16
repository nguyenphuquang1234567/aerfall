import { sin, cos, TAU, surface } from '../mesh'
import { clamp, smooth } from '../combat'
import { rim } from '../rift/duel'
import { castle, quill } from './illustrations'
const { PI, sqrt, max, abs, exp } = Math

// On impact the drawing replaces the red warning. The signed distance is
// still the collision boundary, even at the two clipped ends of a stroke.
export const printImpact = `
vec4 letterpress(float d,vec2 pos,float age,bool stroke,float width){
  if(d>0.) discard;
  float flash=1.-smoothstep(.008,.123,age);
  vec3 gold=vec3(1.72,.82,.23);
  vec3 deep=vec3(.009,.007,.085);
  vec3 c;
  if(stroke){
    float x=pos.x/width;
    float drag=sin(x*24.+sin(pos.y*.75)+.6*cos(pos.y*1.1));
    float split=abs(x+.06*drag+.05*sin(pos.y*2.5));
    c=mix(deep,vec3(.043,.16,.49),.36+.16*drag+.41*split);
    c+=gold*flash*exp(-split*6.);
    c+=vec3(.16,.82,1.46)*smoothstep(.7,1.,split)*(.4+.28*drag);
  }else{
    float radius=length(pos);
    float n=width>4.?12.:6.;
    float a=atan(pos.x,pos.y+.0001)*n/6.2831853;
    float h=abs(fract(a)-.5);
    float r=radius/width;
    float crease=abs(h-.34*abs(2.*r-1.));
    float foil=1.-smoothstep(.006,.024,crease);
    float ridge=step(h,.34*abs(2.*r-1.));
    c=mix(deep,vec3(.116,.058,.32),.24+.39*ridge+.25*step(.5,fract(a)));
    c+=gold*(.58*foil+flash*(.13+.23*ridge))*smoothstep(.05,.27,r);
  }
  return vec4(c,.95*(1.-smoothstep(.066,.32,age)));
}`

export const pressVertex = `
 #if INK==7
   float offset=paint.x, width=paint.y, t=paint.z;
   float R=${rim};
   float nib=smoothstep(-.337,0.,t);
   float len=sqrt(max(0.,R*R-offset*offset));
   float z=len*(2.*uv.x*nib-1.);
   float phase=z*1.91+.44*sin(z*4.1);
   float w=uv.y*2.-1.;
   float taper=smoothstep(.0,.19,uv.x)*(1.-smoothstep(.84,1.,uv.x));
   float pressure=.32+.57*taper+.068*sin(z*.92)+.032*cos(2.*phase);
   float x=w*width*mix(pressure,1.,smoothstep(-.062,.0,t));
   p=vec3(x,.055+.048*(1.-w*w),z);
 #elif INK==26
   // Separate brush flicks. The spine curves along the line of travel,
   // and its dry tips twist away from the centre of the stroke.
   float h=uv.x,w=uv.y*2.-1.,age=paint.x,k=paint.y,side=paint.z;
   float arch=sin(h*3.14159);
   float twist=side*(h*2.07+k+age*2.48);
   float width=w*(.076+.99*arch)*(1.-h*.84);
   p.x=side*(h*(1.63-.77*h)+.17*arch*sin(h*6.+age*4.+k*7.))+width*cos(twist)*.59;
   p.y=h*(.33+.67*h)+(.076+.14*k)*arch+.39*width*sin(twist)-.083*w*w*arch;
   p.z=h*(1.61-.61*h)+.19*width*cos(twist)+.09*arch;
 #elif INK==27
   // A pointed leaf concertinas upwards from the printed foundation.
   float h=uv.x,w=uv.y*2.-1.;
   float ridge=abs(w);
   float fold=paint.x;
   float width=(.68+.32*sin(h*3.14))*(1.-.92*smoothstep(.56,1.,h));
   float crease=1.-abs(2.*h-1.);
   p=vec3(w*width,fold*(h*(1.-.48*ridge)+.29*crease*(1.-ridge)),h*(1.-.27*fold)+.13*ridge*crease);
 #elif INK==29
   float h=uv.x,w=uv.y-.5;
   float flick=sin(8.*h-11.*time+paint.x);
   p=vec3(h*(1.-.16*abs(w)),w*(1.-.92*h*h)+h*(.12*flick-.16),h*(.16*flick+.24*paint.y));
 #endif`
export const pressFragment = `
 #elif INK==7 || INK==26
   float glint=pow(max(.0,dot(n,normalize(vec3(.32,.71,.63)))),12.);
   vec3 midnight=vec3(.003,.005,.048), azure=vec3(.067,.037,.31);
   vec3 gold=vec3(2.1,1.03,.27), ice=vec3(.49,.51,1.08);
   #if INK==7
     if(length(local.xz+vec2(dye.x,0.))>${rim})discard;
     float age=dye.z;
     vec2 grain=flow(vec2(local.z*.092-age*.41,v*.93),age*.31);
     float hair=sin(73.*v+3.7*grain.x+1.21*local.z);
     float fire=1.-smoothstep(.0,.12,abs(age));
     float bristle=abs(v*2.-1.)+.17*(grain.x-.51)+.05*hair;
     float cut=1.-smoothstep(.81,.99,bristle);
     float split=line(bristle-.69,.008)*smoothstep(.34,.71,grain.y);
     c=mix(midnight,azure,.08+.49*grain.y+.19*hair);
     c+=ice*(.14*glint+.14*bristle*bristle+.11*fire);
     c+=gold*(.49*split+.95*exp(-abs(local.x)*7.)*fire);
     alpha*=cut*smoothstep(.0,.037,min(u,1.-u));
   #else
     float w=abs(2.*v-1.);
     float age=dye.x;
     vec2 pigment=flow(vec2(u*.42-age*.33,v*.37+dye.y),age*.34);
     float barb=sin((u-.23*w)*64.+1.76*pigment.x);
     float edge=w+.28*(pigment.y-.42)+u*u*.58+.059*barb;
     float split=smoothstep(.52,.95,edge);
     float ridge=exp(-abs(v-.5)*38.);
     vec3 dyeInk=mix(vec3(.183,.017,.48),vec3(.027,.29,.65),.47+dye.z*.33);
     c=mix(midnight,dyeInk,.24+.43*split+.43*pigment.x+.12*barb);
     c+=ice*(.13*fresnel+.48*glint+.19*split);
     c+=gold*(.72*ridge+.68*line(w+.53*u*u-.71,.021)+.13*smoothstep(.66,.93,barb));
     c+=vec3(1.22,.53,.17)*exp(-u*6.);
     alpha*=smoothstep(.0,.21,u)*(1.-smoothstep(.67,1.,u+.19*pigment.x));
     alpha*=1.-smoothstep(.68,1.,edge);
   #endif
 #elif INK==27
   float edge=min(v,1.-v);
   float spine=abs(.5-v);
   float gold=line(edge-.063,.008)+.42*line(edge-.111,.005)+.59*line(spine,.012);
   float kite=abs(u-.48)+.54*spine;
   vec3 paper=mix(vec3(.028,.017,.18),vec3(.12,.24,.63),dye.y);
   c=paper*(.58+.39*step(.5,v)+.42*u)*shading;
   c+=vec3(1.69,.87,.23)*(.71*gold+.81*line(kite-.19,.013)+.18*dye.z);
   alpha*=smoothstep(.0,.12,u);
 #elif INK==29
   float hem=line(abs(v-.5)-.43,.024)+line(u-.074,.024);
   float mark=abs(u-.32)+.58*abs(v-.5);
   c=mix(vec3(.43,.018,.065),vec3(.93,.061,.15),u)*shading;
   c+=vec3(1.59,.89,.23)*(.74*hem+line(mark-.135,.024));
 #elif INK==28
   float roof=step(2.47,local.y);
   float wash=.51+.21*shading+.11*sin(local.y*1.74);
   float az=atan(local.x,local.z+.00001)*1.27323954;
   float rib=abs(fract(az+.5)-.5);
   float rimLight=line(rib,.017);
   float eaves=smoothstep(2.49,2.54,local.y)*(1.-smoothstep(3.7,3.8,local.y));
   float shingle=fract((local.y-2.49)*5.8);
   float wall=step(.49,c.b)*step(.63,c.r);
   float hem=smoothstep(.31,.36,local.y)*(1.-smoothstep(.81,.86,local.y));
   float panel=wall*smoothstep(.045,.12,rib);
   c=mix(c,vec3(.04,.028,.19),wall*(.54*(1.-panel)+.74*hem));
   c+=vec3(.59,.23,.05)*wall*(line(rib-.091,.007)+line(local.y-.74,.013));
   float window=step(.64,c.r)*step(c.b,.17);
   c*=wash;
   c+=vec3(.059,.13,.4)*roof*(.37*fresnel+eaves*shingle*.37);
   c+=vec3(1.29,.58,.094)*eaves*(.91*rimLight+.23*line(shingle-.12,.021));
   c+=vec3(1.77,.81,.14)*window*(.33+.14*cos(time*5.+local.y));
   c+=vec3(.79,.45,.16)*(.043+.093*fresnel);
`
export function pressGroups(group, mobile) {
  const grid = (u, v) => [u, 0, v]
  const n = mobile ? 84 : 156
  return {
    quill: group('Quill', quill(), 2, 2, true),
    brush: group('Wet brush', surface(n, 12, grid), 7, 1, false, 1),
    fringe: group('Ink barbs', surface(mobile ? 16 : 26, 10, grid), 26, 16, false, 2),
    flap: group('Gatefold crest', surface(12, 8, grid), 27, 36, false, 2),
    banner: group('Pennants', surface(22, 5, grid), 29, 4, true),
    tower: group('Keep', castle(), 28, 18, true),
  }
}

const white = [1, 1, 1],
  ink = [0.063, 0.09, 0.63],
  teal = [0.051, 0.97, 1.24],
  gold = [1.82, 0.92, 0.22]
const sides = [-1, 1]
export function letterpress(pool, mobile, seed) {
  const paint = new Float32Array(3)
  function stroke(m, i, a, f) {
    const t = a.t - m.at
    if (t < -0.93 || t > 0.58) return
    const s = sin(m.yaw),
      c = cos(m.yaw)
    const axis = m.x * c - m.z * s
    const span = sqrt(max(0, rim * rim - axis * axis))
    const draw = smooth(-0.337, 0, t)
    const x = axis * c - f.ox,
      z = -axis * s - f.oz
    const along = span * (2 * draw - 1)
    const enter = 1 - smooth(-0.69, -0.337, t)
    const lift = smooth(-0.019, 0.147, t)
    const length = 1.29 * smooth(-0.93, -0.53, t) * (1 - smooth(-0.035, 0.105, t))
    const bank = (i ? -1 : 1) * (0.59 + 0.19 * sin(draw * PI) - 0.91 * draw)
    pool.quill(
      x + s * along + enter * 2.24 * c,
      0.028 + 1.78 * enter + lift * 2.11,
      z + c * along - enter * 2.24 * s,
      m.yaw,
      0.14 - 0.82 * sin(draw * 2.47),
      bank,
      length,
      length,
      length,
      white,
    )
    if (t <= -0.337) return
    const fade = smooth(-0.337, -0.26, t) * (1 - smooth(0.06, 0.314, t))
    paint[0] = axis
    paint[1] = m.w
    paint[2] = t
    pool.brush(x, 0, z, m.yaw, 0, 0, 1, 1, 1, paint, fade * 0.91)
    // Near the rim the chord shortens. Fit the entire flick, including the
    // rolled tip, into the shorter of the two neighbouring chords.
    const chord = sqrt(max(0, rim * rim - (abs(axis) + m.w) ** 2))
    const count = chord > 0.05 ? (mobile ? 10 : 16) : 0
    for (let j = 0; j < count; j++) {
      const side = j % 2 ? 1 : -1,
        q = seed[176 + j],
        h = seed[143 + j]
      const d = chord * ((2 * (j + 0.35 + 0.33 * h)) / count - 1)
      const dt = t + 0.042 - 0.046 * q
      if (dt <= 0 || dt > 0.44) continue
      const rise = 1 - (1 - clamp(dt / 0.16)) ** 3
      const width = 0.68 * rise
      const height = (1.29 + 2.38 * q) * rise * (1 - smooth(0.14, 0.42, dt))
      const travel = Math.min(chord - d, 2.64 + 2.57 * h) * rise
      const w = side * (0.13 + 0.26 * h)
      paint[0] = dt
      paint[1] = q
      paint[2] = side
      pool.fringe(
        x + c * w + s * d,
        0.053,
        z - s * w + c * d,
        m.yaw,
        0,
        0,
        width,
        height,
        travel,
        paint,
        1 - smooth(0.103, 0.39, dt),
      )
    }
    // Ink beads lift only after the nib has reached their slice.
    for (let j = 0; j < (mobile ? 24 : 48); j++) {
      const q = seed[85 + j],
        h = seed[127 + j],
        k = seed[204 + j]
      const launch = j % 3 ? -0.337 * (1 - q) : 0.018 * h
      const age = t - launch
      if (age < 0 || age > 0.49) continue
      const d = 2 * span * (smooth(0, 1, q) - 0.5) - age * (1 + 2 * k)
      const w = (j % 2 ? -1 : 1) * m.w * (0.19 + 0.61 * k + 0.34 * age)
      if (d * d + (axis + w) ** 2 >= rim * rim) continue
      const speed = 3.2 + 4.86 * h
      const y = 0.09 + age * (speed - 18 * age)
      if (y <= 0.014) continue
      const r = (0.019 + 0.064 * k * k) * smooth(0, 0.036, age) * (1 - smooth(0.17, 0.49, age))
      pool.droplet(
        x + s * d + c * w,
        y,
        z + c * d - s * w,
        m.yaw,
        -Math.atan2(1 + 2 * k, speed - 36 * age),
        0,
        r,
        r * (1.27 + 0.31 * abs(speed - 36 * age)),
        r,
        j % 4 === 0 ? gold : j % 2 ? ink : teal,
      )
    }
  }
  function keep(m, i, a, f, cam) {
    const t = a.t - m.at
    if (t < -0.43 || t > 0.66) return
    const x = m.x - f.ox,
      z = m.z - f.oz
    const count = i ? 6 : 12
    const radius = i ? m.w * 0.55 : (m.inner + m.w) * 0.5
    const pop = exp(-((t - 0.067) ** 2) * 109)
    for (let j = 0; j < count; j++) {
      const b = m.yaw + ((j + 0.5) * TAU) / count
      const s = sin(b),
        c = cos(b)
      const q = seed[73 + j]
      const front = smooth(-0.34, 0.77, cos(b - cam.yaw))
      const age = t - 0.047 * q
      const rise = smooth(-0.103, 0.104, age)
      const sink = smooth(0.165 + 0.087 * q, 0.49 + 0.084 * q, age)
      const show = rise * (1 - sink)
      const height = show * (1 + 0.13 * pop) * (1 - 0.83 * front)
      const tall = j % 3 === 1
      const base = i ? 0.83 : 1.04
      // Small turrets keep their proportions in the foreground. The larger
      // spires emerge from below the floor and retract before the next tell.
      const w = base * (tall ? 1.09 : 0.88) * (1 - 0.37 * front)
      const h = (tall ? 1.17 : 0.77 + 0.23 * q) * (1 - 0.62 * front)
      const X = x + radius * s,
        Z = z + radius * c
      if (Math.hypot(X + f.ox, Z + f.oz) > rim) continue
      const foundation = -4.62 * h * (1 - show)
      const scale = h * (1 + 0.11 * pop)
      if (show > 0) pool.tower(X, foundation, Z, b, 0, 0, w, scale, w, white)
      if (tall && show > 0.05) {
        const wind = smooth(0.04, 0.92, show)
        paint[0] = j
        paint[1] = q
        pool.banner(
          X,
          foundation + 4.07 * scale,
          Z,
          b,
          0,
          0,
          1.24 * w * wind,
          0.55 * scale * wind,
          w * wind,
          paint,
        )
      }
      const fold = smooth(-0.38, -0.078, age) * (1 - smooth(0.23, 0.48, age))
      if (fold <= 0) continue
      paint[0] = 0.066 + 0.14 * fold + show * 0.79
      paint[1] = q
      paint[2] = pop
      for (const side of sides) {
        const reach = i ? (side > 0 ? 1.4 : 1.67) : 1.62
        pool.flap(
          X,
          0.034,
          Z,
          b,
          0,
          0,
          (i ? 0.74 : 1.14) * fold,
          0.23 + (side > 0 ? 1.61 : 1.06) * height,
          side * reach * fold,
          paint,
          fold,
        )
      }
      for (let k = 0; k < (mobile ? 1 : 2); k++) {
        const n = 3 * j + k
        const dt = age + 0.016 - 0.044 * seed[52 + n]
        if (dt <= 0 || dt > 0.52) continue
        const v = seed[225 + n],
          p = seed[275 + n]
        const speed = 4.1 + 4.15 * v
        const y = dt * (speed - 15.5 * dt)
        if (y <= 0) continue
        const r = radius + (p - 0.5) * (1.24 + dt * 3.2)
        const phi = b + 0.17 * (k - 0.5) + 0.21 * dt
        const size = (0.15 + 0.19 * p) * smooth(0, 0.042, dt) * (1 - smooth(0.21, 0.51, dt))
        const spin = dt * (cam.reduced ? 3 : 11)
        pool.scrap(
          x + r * sin(phi),
          y,
          z + r * cos(phi),
          b + spin,
          spin + v,
          b,
          size * 0.47,
          size * 1.74,
          size,
          white,
        )
      }
    }
  }
  return { stroke, keep }
}
