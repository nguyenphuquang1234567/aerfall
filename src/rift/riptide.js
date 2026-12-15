import { surface, TAU } from '../mesh'
import { smooth } from '../combat'
import { rim, waveRadius } from './duel'

const { sin, cos, PI } = Math
// In metres, not a fraction of the expanding circle. The trough and
// front toe are fixed to the inner and outer edges of the collision band.
export const surfWarp = `
 #if FORM==20 || FORM==21
   float a=uv.x*6.2831853, h=uv.y, radius=paint.z;
   float lobe=.29*sin(7.*a+time*3.2)+.15*cos(12.*a-time*5.3)+.06*sin(37.*a+time*6.);
   float chop=.073*sin(29.*a+h*8.+time*8.)+.048*cos(57.*a-7.*time+h*3.);
   float rise=.76+1.18*lobe+.78*chop;
   #if FORM==20
     float r=radius+.78*(2.*h-1.);
     p=vec3(sin(a)*r,.03+sin(3.14159*h)*(.073+rise*.11),cos(a)*r);
   #else
     // Overturning wave, a steep face with a recurved, falling lip.
     float peak=sin(h*3.1415926);
     float reach=-.78+1.56*h+peak*(.18+.29*lobe+chop-.14*sin(6.28*h));
     float r=radius+reach;
     float height=(.53+rise*1.47)*peak*(.93+.27*sin(h*6.283-2.63));
     p=vec3(sin(a)*r,.033+height+.36*peak*chop,cos(a)*r);
   #endif
 #endif`
export const surfInk = `
 #elif FORM==20 || FORM==21
   float rimDistance=${rim}-length(localP.xz+dye.xy);
   alpha*=smoothstep(-.04,.13,rimDistance);
   vec2 at=vec2(4.*u-time*.107,v*.57-time*.68);
   vec2 body=flow(at,time*.81);
   vec2 lace=flow(at*vec2(3.,2.)+.09*body,time*1.21);
   float swirl=.53*body.x+.28*lace.x+.19*lace.y;
   vec3 n=normalize(cross(dFdx(viewP),dFdy(viewP))+vec3(.000001));
   float grazing=1.-abs(dot(n,normalize(viewP+.00001)));
   float glint=pow(max(.0001,abs(dot(n,normalize(vec3(.33,.85,.51))))),9.);
   float filaments=1.-smoothstep(.014,.049,abs(swirl-.47));
   float depthTint=swirl*.63+.25*grazing+.14*glint;
   float foam;
   #if FORM==20
     float edge=smoothstep(.49,.95,abs(2.*v-1.));
     foam=smoothstep(.66,.94,swirl+edge*.34)+.14*edge;
     alpha*=1.-smoothstep(.67,1.21,edge+.46*lace.x)*.79;
     depthTint-=.04;
   #else
     float lip=sin(v*3.14159)+.55*(swirl-.5);
     foam=smoothstep(.86,1.09,lip)+.67*smoothstep(.64,.83,swirl)+.41*smoothstep(.73,.97,v);
     alpha*=smoothstep(.0,.17,v)*(1.-smoothstep(.9,1.,v));
     alpha*=1.-.47*smoothstep(.88,1.,lip)*smoothstep(.62,.83,lace.x);
     depthTint+=.24*sin(v*3.14159)-.11;
   #endif
   vec3 ocean=mix(vec3(.006,.039,.173),vec3(.012,.485,.59),smoothstep(.1,.78,depthTint));
   ocean+=vec3(.079,.36,.49)*(.4*filaments+.31*body.y+.34*glint);
   c=mix(ocean,vec3(.79,1.13,1.24),clamp(foam,0.,1.));
   c+=vec3(.39,.48,.31)*smoothstep(.75,.89,swirl)*lace.y;
 #elif FORM==22
   c*=.65+.29*v+.46*abs(sin(u*6.283));
`

export function riptide(pool, touch, seeds) {
  const n = touch ? 240 : 360
  const grid = (u, v) => [u, 0, v]
  const body = pool('Tidal footprint', surface(n, touch ? 9 : 14, grid), 1, 20, true, 1)
  const comb = pool('Spilling lip', surface(n, touch ? 15 : 26, grid), 1, 21, true, 2)
  const drop = pool(
    'Salt spray',
    surface(6, 5, (u, v) => {
      const r = sin(PI * v) * (0.54 + 0.73 * v)
      return [sin(u * TAU) * r, 2 * v - 1, cos(u * TAU) * r]
    }),
    touch ? 108 : 340,
    22,
    true,
    3,
  )
  const data = new Float32Array(3)
  const white = [0.79, 1.33, 1.48],
    blue = [0.096, 0.78, 1.23]
  return (a, f) => {
    const t = a.t - a.beats[0],
      x = a.x - f.ox,
      z = a.z - f.oz
    const r = t < 0 ? 1 + 2.16 * smooth(0, 1.15, -t) : waveRadius(a)
    const gain = smooth(-1.16, -0.39, t) * (1 - smooth(2.28, 2.56, t))
    if (gain < 0.002 || r > rim + Math.hypot(a.x, a.z) + 0.78) return
    const lift = 0.14 + 0.28 * smooth(-0.87, -0.14, t) + 0.58 * smooth(-0.097, 0.113, t)
    data[0] = a.x
    data[1] = a.z
    data[2] = r
    body(x, 0, z, 1, lift, 1, 0, 0, 0, data, 0.94 * gain)
    comb(x, 0, z, 1, lift, 1, 0, 0, 0, data, 0.86 * gain)
    // Ballistic droplets inherit a fraction of the crest's outward speed.
    const count = touch ? 108 : 340
    for (let i = 0; i < count; i++) {
      const [p, q, w, l] = seeds[i % seeds.length]
      const phi = i * 2.399963 + 0.28 * l
      const life = (p + 3 + t * 2.9) % 1
      const age = life / 2.9
      const d = r + 0.22 + age * (t < 0 ? -1.68 : -4.1 + 5.14 * w)
      const px = d * sin(phi),
        pz = d * cos(phi)
      if ((px + a.x) ** 2 + (pz + a.z) ** 2 > rim * rim) continue
      const swell =
        2.02 + 0.5 * sin(7 * phi + (f.clock - age) * 3.2) + 0.18 * cos(12 * phi - (f.clock - age) * 5.3)
      const height = lift * (swell + age * (q * 9 - 1 - 23 * age))
      if (height < 0.05) continue
      const size = (0.011 + 0.042 * l) * (1 - life * life) * lift
      drop(
        x + px,
        height,
        z + pz,
        size,
        size * (1.3 + 1.96 * w),
        size,
        phi,
        0.6 + life * 1.76,
        0,
        i % 4 ? white : blue,
        gain,
      )
    }
  }
}
