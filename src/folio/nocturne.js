import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sin, cos, surface, TAU } from '../mesh'
import { smooth } from '../combat'
const { PI } = Math

// Hinged in the gutter. x and z map to the printed page, y runs through
// the stack of paper down to the leather cover. Loose sheets have y=0.
export const nocturneVertex = `
 #if INK==22
   dye.y=p.y; float fold=paint.x,turn=paint.y;
   float x=p.x,z=p.z;
   st=vec2(x,z);
   float roll=turn*x*(.49+.23*sin(3.14*z+fold));
   float arc=fold-roll;
   float bend=sin(x*3.14159)*(.37+.52*turn)+.12*x*sin(4.*z+fold*3.);
   vec2 corner=max(abs(vec2(x,z)-.5)-.46,0.);
   x-=max(0.,length(corner)-.042)*step(.96,x);
   float width=x*(5.34-.064*step(-.81,p.y));
   float leafAngle=arc*smoothstep(.0,.18,x);
   p=vec3(width*cos(arc)-bend*sin(arc)-.59*p.y*sin(leafAngle),
         width*sin(arc)+bend*cos(arc)+.59*p.y*cos(leafAngle),
         (z-.5)*(6.89-.11*step(-.81,p.y))+.31*turn*x*x);
 #elif INK==24
   // Each ink plume starts on the illuminated page, then peels upwards.
   float h=uv.x,w=2.*uv.y-1., phase=paint.x, strand=paint.y;
   float arch=sin(h*3.14159), flutter=sin(h*7.+phase+strand*4.);
   float width=(.19+.71*arch)*(1.-h*.73)*w;
   float twist=2.76*h+strand*2.1+.52*flutter;
   p=vec3(h*(1.24-.24*h)+width*.14*sin(twist),
       h*h*(1.92-1.03*h)+.096*arch*flutter+width*.47*cos(twist),
       arch*(.71+.31*flutter)+width*.58*sin(twist)+.35*h*h);
 #elif INK==25
   float t=max(-1.,paint.x-.38*uv.x);
   float a=-.82*t;
   float dist=(13.23+2.66*paint.z)*(1.-(1.+t)*(1.+t));
   float w=(uv.y-.5)*(.47+.49*paint.z)*(1.-uv.x);
   p=vec3(sin(a)*dist+cos(a)*w,-t*(2.6+6.07*paint.y)+w*.72,cos(a)*dist-w*sin(a));
 #endif`

export const nocturneFragment = `
 #elif INK==22
   float positionDepth=dye.y;
   float burn=dye.z;
   vec2 q=st-.5;
   vec2 inkUV=st*vec2(.83,1.)+dye.x*.15;
   vec2 mist=flow(inkUV,.15*time);
   vec2 mist2=flow(inkUV*2.7+.22*mist,.19*time);
   float cloud=.66*mist.x+.34*mist2.g;
   vec3 gold=vec3(1.63,.79,.19);
   vec3 cloth=vec3(.016,.009,.087);
   float border=min(min(u,1.-u),min(v,1.-v));
   float trim=line(border-.04,.004)+.42*line(border-.059,.002);
   float corner=abs(q.x)+abs(q.y);
   trim+=line(corner-.82,.006)*smoothstep(.03,.08,border);
   vec2 tile=abs(fract((st+.008)*vec2(9.,12.))-.5);
   float stamp=1.-smoothstep(.44,.54,sqrt(tile.x)+sqrt(tile.y));
   float r=length(q*vec2(.78,1.));
   float a=atan(q.y,.78*q.x+.0001);
   float medallion=line(r-.225,.002)+line(r-.264,.005)+.41*line(r-.28,.001);
   float rays=line(sin(a*12.),.042)*smoothstep(.124,.19,r)*(1.-smoothstep(.24,.28,r));
   float icon=sqrt(abs(q.x))+.81*sqrt(abs(q.y));
   float motif=medallion+.85*rays+.92*line(icon-.445,.012)+1.-smoothstep(.29,.31,icon);
   float rows=line(fract(v*29.)-.5,.074)*step(.24,fract(u*6.+floor(29.*v)*.51));
   float script=rows*smoothstep(.28,.32,r)*smoothstep(.08,.11,border);
   // Spine, binding and gilt page edges catch light independently.
   if(positionDepth<-.81){
     c=cloth*(.7+mist.x)+gold*(.59*motif+.69*trim+.08*stamp);
     if(border<.005)c+=gold*(.16+.64*line(positionDepth+.951,.012));
   }else if(positionDepth<-.001){
     float leaf=sin(69.*positionDepth+6.*u+2.*mist.y);
     c=mix(vec3(.23,.061,.032),vec3(1.29,.74,.26),.55+.26*leaf+.18*mist.x);
     c+=gold*.58*step(.73,corner);
   }else{
     vec3 paper=mix(vec3(.74,.39,.21),vec3(1.24,.94,.59),.39+.54*mist2.r);
     vec3 sky=mix(cloth,vec3(.109,.025,.38),cloud);
     sky+=vec3(.057,.32,.78)*smoothstep(.43,.81,cloud+.15*sin(v*6.+u*3.+time));
     float stain=smoothstep(.33,.57,1.-u+.4*cloud+.11*sin(v*6.28)+.51*burn);
     c=mix(paper*(1.-.58*script),sky,stain);
     c+=gold*(trim+.48*motif+.46*stamp*stain+.29*stain*script);
     c+=vec3(1.62,.73,.28)*exp(-u*8.)*(.69+burn);
     c+=vec3(.69,1.36,1.64)*exp(-abs(stain-.52)*9.)*.41;
   }
   c*=.61+.44*shading;
   c+=gold*burn*burn*(.33+trim);
 #elif INK==23
   float ridge=abs(v-.5)*2.;
   float face=abs(dot(n,normalize(vec3(.4,.86,.37))));
   vec2 grain=flow(st*vec2(1.7,.49),time*.17);
   float gleam=pow(max(0.,cos(10.*u-2.6*time+ridge*1.4)),12.);
   float facets=.73+.19*sin(29.*u+ridge*3.)+.08*grain.x;
   vec3 metal=mix(vec3(.48,.085,.02),vec3(2.3,1.29,.36),face*facets);
   c=metal+vec3(1.8,1.3,.58)*(.72*gleam+.7*line(ridge-.76,.035)+.37*fresnel);
   c=mix(c,vec3(.19,.043,.084),.85*line(ridge-.61,.039));
   c+=vec3(1.75,.89,.32)*dye.z;
 #elif INK==24
   float phase=dye.x;
   vec2 t=vec2(u*.82-phase*.21,v*.34+dye.y);
   vec2 f=flow(t,phase*.11);
   vec2 g=flow(t*2.5+.19*f,phase*.23);
   float edge=abs(2.*v-1.)+.59*(g.y-.51)+.38*(f.r-.5)+u*u*.43;
   float split=sin(v*31.+f.r*5.+u*3.+g.x*3.);
   float sweep=.18+.46*f.r+.35*g.x+.14*split;
   c=mix(vec3(.017,.007,.105),vec3(.21,.036,.63),sweep);
   c+=mix(vec3(.07,.68,1.47),vec3(1.12,.13,.59),dye.y)*sweep*sweep;
   c+=vec3(1.88,.89,.19)*(.59*line(edge-.71,.017)+.22*line(split-.87,.024));
   c+=vec3(.61,1.33,1.74)*(.13*fresnel+.36*sweep*sweep*sweep+.53*dye.z);
   alpha*=smoothstep(.0,.24,u)*(1.-smoothstep(.63,1.03,u+.19*g.x));
   alpha*=1.-smoothstep(.45,.98,edge);
 #elif INK==25
   float w=abs(v-.5)*2.;
   vec2 grain=flow(vec2(u*.43+dye.x,v*.31),dye.x);
   float core=exp(-w*8.);
   c=mix(vec3(.14,.59,1.43),vec3(2.31,.59,.18),dye.z);
   c+=vec3(1.66,1.41,.84)*(core+.42*line(w-.47,.03));
   alpha*=(.43+core)*(1.-smoothstep(.13,.97,w))*(1.-smoothstep(.0,.98,u+.18*grain.y));
`

// Closed stack with separate surfaces at the cover lip to retain sharp edges.
function stack(n) {
  const pieces = []
  for (const y of [0, -1]) pieces.push(surface(n, 12, (x, z) => [x, y, z]))
  const lip = [0, -0.8, -0.82, -1]
  for (const e of [0, 1]) {
    pieces.push(surface(n, 3, (x, v, i, j) => [x, lip[j], e]))
    pieces.push(surface(12, 3, (z, v, i, j) => [e, lip[j], z]))
  }
  return mergeGeometries(pieces)
}

// Sweep the gilded crescent from horn to horn with a bevel on each face.
function moon(u, v) {
  const a = (u - 0.5) * 4.87
  const h = sin(PI * u) ** 1.18
  const w = cos(v * TAU)
  const radius = 1 - h * 0.215 * (1 + w)
  return [-cos(a) * radius, sin(a) * radius, 0.147 * h * sin(TAU * v)]
}
export function nocturneGroups(group, mobile) {
  const n = mobile ? 18 : 32
  return {
    cover: group('Star atlas', stack(n), 22, 2, true),
    turn: group(
      'Turning vellum',
      surface(n, 12, (x, z) => [x, 0, z]),
      22,
      6,
      true,
    ),
    moon: group('Crescent', surface(mobile ? 56 : 96, 24, moon), 23, 1, true),
    comet: group(
      'Falling stars',
      surface(n, 6, (u, v) => [u, 0, v]),
      25,
      15,
      false,
      3,
    ),
    plume: group(
      'Night ink',
      surface(n, 14, (x, z) => [x, 0, z]),
      24,
      12,
      false,
      1,
    ),
  }
}

const silver = [0.59, 1.36, 2.1],
  gilt = [2.37, 1.39, 0.42]
const sides = [-1, 1]
// Keep the book foreshortened in the overhead view. The camera uses
// this same continuous blend as the player orbits past either shoulder.
export const overheadView = (cam, a) => smooth(-0.42, 0.81, -cos(cam.yaw - a.yaw))
export function nocturne(pool, mobile, seed) {
  const paint = new Float32Array(3)
  return (a, f, t, cam) => {
    if (t >= -0.049) return
    const age = a.t
    const open = smooth(0.34, 1.33, age),
      close = smooth(-0.61, -0.29, t)
    const back = overheadView(cam, a)
    const size = smooth(0.03, 0.92, age) * (1 - smooth(-0.33, -0.051, t))
    if (size < 0.004) return
    const x = -f.ox,
      z = -f.oz
    const burn = smooth(-1.39, -0.27, t)
    const yaw = a.yaw + (cam.reduced ? 0 : (0.29 - 0.21 * back) * sin(1.32 * age - 1.19) + 1.19 * close)
    const pivot =
      3.12 + 2.53 * size + 0.16 * sin(age * 3.18) + 0.18 * burn - 1.91 * smooth(-0.37, -0.072, t)
    const hinge = 0.197 + 0.046 * sin(age * 3.9) + 1.28 * (1 - open + close)
    const pitch = 0.18 + 0.087 * sin(age * 2.7) - 0.07 * back
    const span = size * (1 - 0.31 * back)
    const depth = size * (1 - 0.52 * back)
    paint[0] = hinge
    paint[1] = 0
    paint[2] = burn
    for (const side of sides) pool.cover(x, pivot, z, yaw, pitch, 0, side * span, size, depth, paint)
    // The pagefall cue turns the last sheet into a pop-up night sky.
    for (let i = 0; i < 6; i++) {
      const turn = smooth(0.71 + i * 0.14, 1.39 + i * 0.14, age)
      if (turn <= 0 || turn >= 1) continue
      paint[0] = hinge + (PI - 2 * hinge) * turn
      paint[1] = sin(turn * PI)
      pool.turn(x, pivot + 0.026, z, yaw, pitch, 0, span, size, depth, paint)
    }
    const sky = smooth(1.62, 2.52, age) * (1 - smooth(-0.82, -0.39, t))
    const burst = smooth(-1.39, -0.77, t)
    const face = yaw + 0.31 * sin(age * 1.73)
    const lift = (2.17 + 0.19 * sin(age * 3.16) + 0.55 * burst) * sky
    if (sky > 0.002) {
      // The two cut-outs lift clear of the binding. Star falls back into
      // the same facet used by the nova's first frame.
      const r = (2.01 + 0.48 * burst) * sky * (1 - 0.24 * back)
      const y = pivot + lift
      paint[2] = burst * 0.66
      pool.moon(x, y, z, face, -0.56 - 0.97 * back, 0.32 + 0.27 * cos(age * 1.93), r, r, r, paint)
      const offset = (0.63 + 0.21 * sin(age * 2.29)) * sky
      const w = (0.91 + 0.36 * burst + 0.084 * cos(age * 5)) * sky * (1 - 0.24 * back)
      paint[0] = 0
      pool.jewel(
        x + offset * cos(face),
        y + 0.066,
        z - offset * sin(face),
        face,
        -0.72 - 0.81 * back,
        0.21 * sin(age * 3.17),
        w,
        1.34 * w,
        w,
        paint,
      )
    }
    // Lobes unfurl from both margins in staggered beats, then draw back in.
    const count = mobile ? 3 : 5
    for (const side of sides) {
      for (let i = 0; i < count; i++) {
        const q = i / (count - 1)
        const flow =
          smooth(1.44 + 0.71 * q, 2.52 + 0.71 * q, age) * (1 - smooth(-0.84 + 0.14 * q, -0.42, t))
        if (flow <= 0) continue
        const reach = (10.1 - 5.19 * q + 0.43 * sin(age * 2 + q * 7) + 1.53 * burst) * flow
        paint[0] = age * 2.22 + side * 0.56 + q * 2.3
        paint[1] = q
        paint[2] = burn
        pool.plume(
          x,
          pivot + 0.24,
          z,
          yaw,
          0,
          0,
          side * reach * (1 - 0.21 * back),
          (1.43 + q * 3.22 + burst) * flow,
          -2.16 + q * 1.64,
          paint,
          flow * 0.8,
        )
      }
    }
    // Shooting stars turn into the gutter and dive with the book.
    // Their distance along the curved trail is the same clock as the tip.
    for (let i = 0; i < (mobile ? 9 : 15); i++) {
      const h = seed[i + 36],
        q = seed[i + 85]
      const duration = 0.73 + 0.36 * q
      const lag = (t + 0.12 + 0.41 * h) / duration
      if (lag <= -1 || lag >= 0) continue
      const phi = i * 2.39996 + h * 0.43
      const angle = phi - 0.82 * lag
      const length = 13.23 + 2.66 * q
      const height = 2.6 + 6.07 * h
      const reach = length * (1 - (1 + lag) ** 2)
      const intensity = smooth(-1, -0.66, lag) * (1 - smooth(-0.18, 0, lag))
      const w = (0.13 + 0.19 * q) * intensity
      paint[0] = lag
      paint[1] = h
      paint[2] = q
      pool.comet(x, pivot, z, phi, 0, 0, 1, 1, 1, paint, intensity)
      pool.star(
        x + sin(angle) * reach,
        pivot + height * -lag,
        z + cos(angle) * reach,
        angle,
        -0.8,
        lag * 2,
        w,
        w * 1.63,
        w,
        i % 3 ? gilt : silver,
      )
    }
    // Loose stars stream from the pages and return to the spine.
    const drift = smooth(0.48, 1.32, age) * (1 - smooth(-0.67, -0.19, t))
    for (let i = 0; i < (mobile ? 32 : 72); i++) {
      const q = seed[i + 117],
        h = seed[i + 192]
      const u = (seed[i] + age * (0.24 + 0.19 * q)) % 1
      const phi = i * 2.39996 + u * 0.84
      const radius = (1.71 + u * (3.05 + 5.73 * q)) * drift
      const y = pivot + drift * (u * (2.45 + h * 3.53) - 0.74)
      const w = (0.044 + 0.21 * h * h) * sin(PI * u) * drift * (0.76 + 0.24 * cos(age * 7 + i))
      pool.star(
        x + sin(phi) * radius,
        y,
        z + cos(phi) * radius,
        phi + u * PI,
        -0.73,
        0.33 * sin(age + i),
        w,
        w * 1.69,
        w,
        i % 3 ? gilt : silver,
      )
    }
  }
}
