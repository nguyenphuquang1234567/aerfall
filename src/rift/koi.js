import { TAU, surface } from '../mesh'
import { smooth } from '../combat'
import { rim } from './duel'
const { PI, sin, cos, max } = Math

// Nose at zero. All fins share the spine coordinate so both the root and the
// trailing rays inherit the same bend as the body. The tail has a delayed beat.
function carp(u, v) {
  const a = v * TAU
  const r = max(0, sin(PI * u)) ** 0.51 * (0.265 - 0.17 * u) + 0.039 * u
  return [u, r * cos(a), 0.73 * r * sin(a)]
}
function fork(u, v) {
  const h = v * 2 - 1
  const span = u * (0.27 + 0.32 * Math.abs(h) ** 1.4)
  return [
    1 + span,
    h * (0.037 + 0.34 * u ** 1.24) + 0.22 * span * span,
    0.095 * h * h * u + 0.041 * sin(v * PI * 9) * u,
  ]
}
function fin(u, v) {
  const w = sin(PI * v)
  return [
    0.26 + v * 0.23 + u * (0.31 + 0.29 * v),
    -0.03 - u * (0.27 - 0.19 * v) + 0.064 * w,
    0.062 + u * (0.26 * w + 0.06),
  ]
}
function sail(u, v) {
  return [
    0.29 + 0.38 * v + u * (0.13 + 0.18 * v),
    0.17 - 0.045 * v + u * (0.14 + 0.09 * cos(v * 13)) * (1 - v),
    0.027 * u * sin(v * 13),
  ]
}

export const koiWarp = `
 #if (FORM>=26 && FORM<=29) || FORM==32
   float along=p.x;
   float age=paint.x;
   float side=paint.y;
   float stroke=sin(9.*age-5.4*along+side*.51);
   float x=.42-along;
   p.z*=paint.z;
   p.z+=.093*stroke*along*along;
   p.y+=.07*cos(age*8.-5.*along)*along-.23*x*x;
   p.x=x;
   #if FORM==32
     // The foam starts at the moving tail fork, loses momentum and falls
     // in world Y even while the head pitches down for re-entry.
     float h=uv.y*2.-1.;
     float d=uv.x;
     vec3 up=normalize(vec3(instanceMatrix[0].y,instanceMatrix[1].y,instanceMatrix[2].y));
     float curl=sin(9.*d-age*12.+side);
     p+=vec3(-1.37*d,h*d*.21,.19*d*curl+h*.11);
     p-=up*(2.4*d*d-.18*d*curl);
   #endif
 #endif`
export const koiInk = `
 #elif FORM==32
   vec2 rip=flow(vec2(u*.94-time*.96,v*.41),time*.68);
   float l=abs(v-.5+.21*(rip.x-.5));
   float stripe=sin(47.*l+7.*rip.y+u*21.);
   c=mix(vec3(.013,.34,.62),vec3(1.05,1.46,1.56),smoothstep(.26,.93,rip.x+.21*stripe));
   alpha*=smoothstep(.05,.27,u)*(1.-smoothstep(.38,.89,u+.24*rip.y))*(1.-smoothstep(.16,.5,l));
 #elif FORM>=26 && FORM<=29
   vec3 N=normalize(cross(dFdx(viewP),dFdy(viewP))+vec3(.00001));
   float edge=1.-abs(dot(N,normalize(viewP)));
   float light=.36+.62*abs(dot(N,normalize(vec3(.39,.64,.53))));
   vec3 gold=vec3(1.28,.48,.056),pearl=vec3(.91,.78,.54),red=vec3(.78,.036,.004);
   #if FORM==26
    float back=cos(v*6.2831853);
    vec2 cell=vec2(u*19.,v*18.);
    cell.x+=.5*mod(floor(cell.y),2.);
    float scallop=fract(cell.x+.36*cos(6.283*cell.y));
    float scale=smoothstep(.71,.93,scallop)*smoothstep(.21,.36,u);
    float mark=sin(u*17.+back*1.66)+.36*cos(u*36.-back*4.);
    float mottling=smoothstep(.38,.49,mark+.49*back);
    c=mix(pearl,red,mottling)*light+gold*(scale*.16+.11*edge);
    c+=vec3(.73,.46,.13)*smoothstep(.46,.93,edge);
    float eye=length(vec2(u-.126,(abs(v-.5)-.296)*.94));
    c=mix(c,gold,1.-smoothstep(.031,.042,eye));
    c=mix(c,vec3(.01,.015,.036),1.-smoothstep(.02,.028,eye));
    c+=vec3(1.4)*step(eye,.009);
   #else
    float ray=.5+.5*sin(78.*v+3.*u);
    float fringe=smoothstep(.76,.99,u);
    c=mix(red,gold,.18+.38*ray+.37*fringe)*light+pearl*(.84*fringe+.43*edge);
    alpha*=.76+.19*ray;
   #endif
`
export function riverSpirits(pool, touch) {
  const fish = pool('Vermilion koi', surface(36, 22, carp), 2, 26, true, 5)
  const tail = pool('Veiltail', surface(16, 26, fork), 2, 27, true, 4)
  const wing = pool('Pectoral', surface(12, 14, fin), 4, 28, true, 6)
  const dorsal = pool('Dorsal', surface(8, 18, sail), 2, 29, true, 4)
  const stream = pool(
    'Tail wash',
    surface(32, 8, () => [1.21, 0, 0]),
    2,
    32,
    true,
    4,
  )
  const brush = new Float32Array(3)
  const parts = [fish, tail, wing, wing, dorsal, stream]
  return (a, f, t, r) => {
    for (let side = -1; side <= 1; side += 2) {
      const q = (t + 0.17 - (side > 0 ? 0.064 : 0)) / 0.988
      if (q < 0 || q > 1) continue
      const angle = a.yaw + side * (0.54 + 1.07 * q)
      const x = a.x + r * sin(angle),
        z = a.z + r * cos(angle)
      const visible =
        smooth(0, 0.16, q) *
        (1 - smooth(0.82, 1, q)) *
        (1 - smooth(rim - 1.42, rim + 0.18, Math.hypot(x, z)))
      if (visible <= 0) continue
      const size = (touch ? 1.91 : 2.18) * (0.47 + 0.53 * smooth(0.08, 0.34, q))
      const h = 0.27 + 3.61 * 4 * q * (1 - q)
      const bank = 0.31 * sin(5.8 * q)
      const twist = angle - side * 0.99 + (side < 0 ? PI : 0)
      for (let j = 0; j < parts.length; j++) {
        brush[0] = t
        brush[1] = side
        brush[2] = j === 3 ? -1 : 1
        parts[j](x - f.ox, h, z - f.oz, size, size, size, twist, bank, 1.1 - 2.24 * q, brush, visible)
      }
    }
  }
}
