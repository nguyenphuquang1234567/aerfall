import { sin, cos, surface, TAU, V } from '../mesh'
import { clamp, smooth } from '../combat'
import { rim } from '../rift/duel'

const { max, sqrt, atan2, PI } = Math

// One paw silhouette for the incoming mark and the ink left on the marble.
export const pawInk = `
float pawDistance(vec2 p){
  p.x=abs(p.x);
  float toe=min(length(p-vec2(.225,-.365)),length(p-vec2(.535,-.11)))-.151;
  float pad=length((p-vec2(0.,.244))*vec2(.74,1.))-.32;
  return min(pad,toe);
}
vec4 imprint(vec2 pos,float width,float age){
  float r=length(pos)/width;
  if(r>1.)discard;
  float a=atan(pos.y,pos.x+.00001);
  float grain=sin(a*13.+sin(7.*a)+r*3.)*.059+.036*sin(23.*a+r*4.);
  float edge=.78+.69*grain+.066*sin(5.*a)+.038*sin(a*9.)+.036*cos(3.*a);
  float reach=1.-pow(1.-smoothstep(-.066,.177,age),2.);
  float body=1.-smoothstep(-.02,.016,r-edge*reach);
  float press=smoothstep(.0,.15,age)*(1.-smoothstep(.17,.37,age));
  float paw=pawDistance(pos/(1.33+.45*press));
  float cover=1.-smoothstep(-.015,.015,paw);
  float edgeLight=exp(-abs(paw)*25.);
  float grainLine=sin(32.*pos.x+48.*pos.y);
  float pop=1.-smoothstep(.006,.103,age);
  vec3 ink=mix(vec3(.009,.004,.054),vec3(.055,.047,.23),.49+.37*grainLine+.11*sin(28.*r));
  vec3 gold=vec3(1.17,.47,.11);
  vec3 printColor=mix(gold,vec3(1.08,.79,.37),.45+.35*sin(4.*pos.y+4.*age)+.12*grainLine);
  ink=mix(ink,printColor,cover)+gold*(.3*edgeLight+.5*exp(-abs(r-edge*reach)*71.));
  ink+=vec3(.17,.91,1.06)*(.39*exp(-abs(r-edge*reach+.058)*46.));
  ink+=vec3(1.19,.73,.36)*pop*exp(-r*r*4.);
  // The contact frame covers the complete damage disc. Once it passes,
  // the irregular edges of the drying ink contract towards the print.
  float splash=pow(max(0.,sin(9.*a+.76*sin(a*5.)+.51*sin(a*12.))),6.);
  float wet=1.-smoothstep(.24,.79+grain,r);
  ink+=gold*pop*splash*wet;
  float opacity=mix(.44+.53*wet,.96*body, smoothstep(.014,.108,age));
  return vec4(ink,opacity*(1.-smoothstep(.275,.56,age+.043*sin(a*7.))));
}`

export const pawVertex = `
 #if INK==18
  // Each lobe unfurls from a shared root. The tip curls away from the
  // rabbit, tilts off-axis, and thins to a wet rim just before it breaks.
  float age=paint.x,k=paint.y,side=paint.z;
  float h=uv.x, w=uv.y*2.-1.;
  float lip=sin(3.14159*h);
  float curl=h*h*h*(.57+.22*k+age*1.29);
  float width=w*(1.-.46*h-.29*sin(4.2*h)+.073*sin(7.*h+k*8.));
  float streak=.132*sin(w*5.+k*14.)+.072*cos(7.*w+age*9.);
  p.x=width+side*(.51*h*h+.13*sin(h*7.)*lip);
  p.y=sin(h*2.28)*(.84+h*streak-.26*w*w)+.17*lip*w-.39*age*h*h;
  p.z=.59*h+curl+.23*lip-.17*w*w*lip;
 #elif INK==19
  float h=uv.x, w=2.*uv.y-1.;
  float bend=paint.y*4.+h*3.2+paint.x*9.;
  p=vec3(w*cos(bend),h+.22*w*sin(bend),.14*w*sin(bend)+.32*sin(h*4.+paint.x*7.));
 #endif`

export const pawFragment = `
 #elif INK==21
   vec2 f=flow(vec2(1.21*u+dye.x*1.6,v*.29),dye.x*.9);
   float strand=sin(v*41.+5.*f.x+4.*u+8.*dye.x);
   float d=abs(v*2.-1.+.11*strand*u)+(.28+.55*u)*(f.x-.44);
   float tip=1.-u+.13*strand-.22*d;
   float foil=line(d-.78,.034)+.49*line(d-.39,.024);
   vec3 wet=mix(vec3(.008,.01,.089),vec3(.076,.127,.61),f.y+.23*fresnel);
   c=mix(wet,vec3(.12,1.51,1.62),.38*d+.19*strand+.18*shading);
   c+=vec3(2.1,1.04,.33)*(foil+.41*line(strand-.94,.024)+.38*exp(-u*7.));
   alpha*=smoothstep(.0,.17,u)*smoothstep(.0,.28,tip)*(1.-smoothstep(.79,1.,d));
 #elif INK==18
   float age=dye.x, k=dye.y;
   vec2 tex=flow(vec2(1.16*v+k,u*.52-age*.56),.38*age);
   float w=abs(2.*v-1.);
   float cut=1.-u-.17*w*w+.27*(tex.x-.45);
   float lip=line(cut-.04,.03);
   float gloss=line(w-.86+.18*sin(u*7.+k*5.),.036);
   float glint=pow(abs(dot(n,normalize(vec3(.41,.87,.23)))),17.);
   float tide=smoothstep(.23,.95,u+.35*tex.r);
   vec3 dark=vec3(.008,.002,.056),teal=vec3(.012,.39,.56);
   vec3 trim=vec3(1.98,.89,.23);
   c=mix(dark,vec3(.084,.043,.31),.16+.68*tex.x+.14*shading);
   c=mix(c,teal,.94*tide*tide);
   c+=trim*(.39*lip+.14*gloss+.068*fresnel);
   c+=vec3(.83,1.31,1.49)*(.42*glint+.12*line(cut-.16,.012)+.13*fresnel);
   c+=trim*(1.-smoothstep(.02,.17,age))*(1.-smoothstep(.0,.55,u));
   alpha*=smoothstep(-.035,.021,cut)*smoothstep(.0,.09,u);
   alpha*=1.-smoothstep(.17,.46,age+.14*tex.x-.096*u);
 #elif INK==19
   float e=min(min(u,1.-u),min(v,1.-v));
   float letters=step(.13,e)*line(fract(8.*u)-.5,.09)*step(.31,fract(v*3.+floor(u*8.)*.23));
   c=mix(vec3(.94,.73,.39),vec3(.03,.018,.148),letters*.86)*shading;
   c+=vec3(1.48,.64,.1)*line(e-.057,.018);
 #elif INK==20
   float glint=pow(max(.0,dot(n,normalize(vec3(.36,.87,.34)))),10.);
   c=mix(vec3(.009,.006,.092),dye.rgb,.14+.69*fresnel+.52*u*u);
   c+=vec3(1.31,1.41,1.14)*glint;
`

export function pawGroups(group, mobile) {
  const grid = (u, v) => [u, 0, v]
  const bead = surface(10, 9, (u, v) => {
    const r = Math.sin(PI * u) ** 0.61 * (1.42 - u)
    return [r * cos(TAU * v), 2 * u - 1, r * sin(TAU * v)]
  })
  return {
    flight: flight(group, mobile),
    splash: group('Quill splash', surface(mobile ? 16 : 26, 12, grid), 18, 12, false, 2),
    scrap: group('Paper scraps', surface(10, 4, grid), 19, mobile ? 12 : 24, false, 3),
    droplet: group('Ink drops', bead, 20, 60, false, 3),
  }
}
const honey = [1.81, 0.84, 0.19],
  jade = [0.04, 1.19, 1.12],
  blue = [0.09, 0.21, 0.75]
export function stamp(pool, pipe, mobile, seed) {
  const params = new Float32Array(3)
  return (m, i, f, t, reduced) => {
    if (t < -0.086 || t > 0.68) return
    const x = m.x - f.ox,
      z = m.z - f.oz
    const last = i === 2
    // Tie the pressure pulse to the actual point of contact.
    if (t < 0.28) pipe.focusImpact(x, 0.16, z, t, last ? 0.67 : 0.49, false)
    if (t < 0) return
    const count = mobile ? 8 : 11
    for (let j = 0; j < count; j++) {
      const n = i * 12 + j
      const q = seed[n],
        k = seed[49 + n]
      const angle = m.yaw + (TAU * (j + q * 0.47)) / count + i * 2.4
      const s = sin(angle),
        c = cos(angle)
      // Keep the roots inside the target even on glancing hits at the rim.
      const along = m.x * s + m.z * c,
        across = m.x * c - m.z * s
      const reach = clamp(sqrt(max(0, rim * rim - across * across)) - along, 0, m.w)
      if (reach < 0.39) continue
      const age = t - 0.028 * q
      if (age <= 0) continue
      const push = 1 - (1 - clamp(age / 0.2)) ** 3
      const lift = max(0, age * (11 + 7 * k - 49 * age)) * (last ? 1 : 0.83)
      const root = reach * (0.14 + 0.235 * push)
      params[0] = age
      params[1] = q
      params[2] = j % 2 ? 1 : -1
      const w = push * (0.31 + 0.43 * k)
      pool.splash(
        x + s * root,
        0.018,
        z + c * root,
        angle,
        0,
        0,
        w,
        lift,
        reach * 0.33 * push,
        params,
        1 - smooth(0.14, 0.39, age),
      )
      const paperTime = age - 0.053
      if (paperTime > 0) {
        const r = reach * (0.29 + 0.65 * (1 - (1 - clamp(paperTime / 0.51)) ** 3))
        const h = paperTime * (5.9 + 4.6 * q - 16.7 * paperTime)
        if (h > 0.01) {
          const spin = paperTime * (reduced ? 4 : 12)
          const size =
            (0.16 + 0.14 * k) * smooth(0, 0.067, paperTime) * (1 - smooth(0.29, 0.56, paperTime))
          pool.scrap(
            x + s * r,
            h,
            z + c * r,
            angle + spin,
            spin + q,
            angle,
            size * 0.43,
            size * 1.67,
            size,
            params,
          )
        }
      }
      for (let b = 0; b < (mobile ? 3 : 5); b++) {
        const l = n * 5 + b,
          v = seed[110 + l],
          u = seed[289 + l]
        const dt = age - 0.055 - 0.032 * v
        const h = dt * (5.76 + 5.3 * v - 17.9 * dt)
        if (dt <= 0 || h < 0) continue
        const distance = reach * (0.32 + 0.66 * (1 - (1 - clamp(dt * 2.12)) ** 3))
        const phi = angle + 0.59 * (u - 0.5)
        const X = x + sin(phi) * distance,
          Z = z + cos(phi) * distance
        const size = (0.024 + 0.064 * u * u) * smooth(0, 0.037, dt) * (1 - smooth(0.29, 0.57, dt))
        const pitch = atan2(3.4, 5.76 + 5.3 * v - 35.8 * dt)
        if (!b) pool.star(X, h, Z, phi, -0.48, dt * 6 + angle, size * 1.56, size * 2.26, size, honey)
        else
          pool.droplet(
            X,
            h,
            Z,
            phi,
            pitch,
            0,
            size,
            size * (1 + 1.13 * Math.abs(cos(pitch))),
            size,
            b % 2 ? jade : blue,
          )
      }
    }
  }
}

// Sample the same ballistic arc at earlier instants for the stream of ink.
// Only one hare flies at once (0.78 s flight, 0.83 s between beats).
export function hop(out, origin, x, z, bend, u) {
  const v = smooth(0, 0.84, u)
  const h = sin(PI * u)
  return out.set(
    origin.x + (x - origin.x) * v + bend * 0.74 * h,
    origin.y * (1 - u) + 3.31 * h,
    origin.z + (z - origin.z) * v,
  )
}

function flight(group, mobile) {
  const n = mobile ? 24 : 42
  const ribbon = surface(n, 6, (u, v) => [u, v, 0])
  const position = ribbon.attributes.position
  const put = group('Comet ink', ribbon, 21, 1, false, 2)
  const r = new V(),
    param = new Float32Array(3)
  return (origin, x, z, bend, u, yaw, size, fade) => {
    if (fade < 0.003 || size < 0.01) return
    const s = sin(yaw),
      c = cos(yaw)
    for (let i = 0; i <= n; i++) {
      const h = i / n,
        age = u - h * Math.min(u, 0.39)
      hop(r, origin, x, z, bend, age)
      const curl = sin(11 * h - 14 * u) * h
      const sweep = bend * (0.12 + 0.66 * curl) * size
      const twist = 1.03 * cos(h * 6 + u * 9)
      const width = (0.17 + 0.34 * sin(PI * h)) * (1 - h * h) * size
      const lift = (0.57 + 0.34 * curl + 0.23 * h) * size
      for (let j = 0; j <= 6; j++) {
        const w = width * (j / 3 - 1),
          across = sweep + w * cos(twist)
        position.setXYZ(
          i * 7 + j,
          r.x + across * c,
          r.y + lift + w * sin(twist) - w * w,
          r.z - across * s,
        )
      }
    }
    position.needsUpdate = true
    param[0] = u
    put(0, 0, 0, 0, 0, 0, 1, 1, 1, param, fade)
  }
}
