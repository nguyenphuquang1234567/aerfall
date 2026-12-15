import { koiInk, koiWarp, riverSpirits } from './koi'
import { surface, TAU } from '../mesh'
import { smooth } from '../combat'
import { rim, waveRadius } from './duel'

const { sin, cos, PI } = Math
// In metres, not a fraction of the expanding circle. The trough and
// front toe are fixed to the inner and outer edges of the collision band.
export const surfWarp = `
 ${koiWarp}
 #if FORM==20 || FORM==21 || FORM==30 || FORM==31
   float a=uv.x*6.2831853, h=uv.y, radius=paint.z;
   float lobe=.29*sin(7.*a+time*3.2)+.15*cos(12.*a-time*5.3)+.06*sin(37.*a+time*6.);
   float chop=.073*sin(29.*a+h*8.+time*8.)+.048*cos(57.*a-7.*time+h*3.);
   float rise=.69+1.04*lobe+.89*chop;
   float lift=.14+.86*smoothstep(-.38,.31,lobe);
   float H=.41+rise*1.43+.54*lift;
   #if FORM==20
     float r=radius+.78*(2.*h-1.);
     p=vec3(sin(a)*r,.03+sin(3.14159*h)*(.073+rise*.11),cos(a)*r);
   #elif FORM==21
     // The rising face doubles back under the barrel, then peels out.
     float peak=sin(3.14159*h);
     float reach=mix(-.78,.78,h)+peak*(.31*cos(6.283*h-3.49)+.14*lobe+chop);
     float r=radius+clamp(reach,-.78,.78);
     float height=peak*H*(.83+.19*sin(6.283*h-2.41));
     p=vec3(sin(a)*r,.033+max(0.,height),cos(a)*r);
   #elif FORM==30
     // Overtopping veil. A rolling hollow under the lip, with individual
     // spouts splitting away from the body in the busiest swells.
     float phase=h*3.76;
     float hook=.25+.14*lift+.07*sin(17.*a+time*6.);
     float r=radius+.23-hook*cos(phase)+.17*chop;
     float height=H*(.87+.23*sin(phase)-.44*h*h)+lift*.24*h*sin(a*37.+h*3.-time*7.);
     p=vec3(sin(a)*r,.035+max(.0,height),cos(a)*r);
   #else
     float r=radius+.42-.81*h;
     float spill=smoothstep(-.21,.49,lobe+.2*sin(11.*a+time*5.));
     float hand=sin(a*19.+time*5.+h*3.8);
     float height=(H*.84+h*(.28+1.01*spill+hand*.33))*(.81+.21*spill);
     float turn=a+h*(.19+.043*hand)/max(1.,radius*.36);
     p=vec3(sin(turn)*r,.08+max(0.,height),cos(turn)*r);
   #endif
 #endif`
export const surfInk = `
 ${koiInk}
 #elif FORM==20 || FORM==21 || FORM==30 || FORM==31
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
   #elif FORM==30 || FORM==31
     vec2 fracFoam=vec2(u*82.+lace.x*.59,v*4.42-time*2.16);
     float cell=fbm(fracFoam);
     float ridges=abs(.37-cell+.14*(body.x-.5));
     foam=.08+.79*smoothstep(.28,.79,swirl)+.38*(1.-smoothstep(.012,.056,ridges));
     #if FORM==30
       alpha*=smoothstep(.02,.29,v)*(1.-smoothstep(.59,1.13,v+.38*(.52-cell)));
       alpha*=smoothstep(.26,.76,swirl+.16*glint);
       depthTint+=.21;
     #else
       float split=fbm(vec2(u*63.+body.x*.53,v*2.-time*3.));
       alpha*=smoothstep(.04,.28,v)*(1.-smoothstep(.26,.85,v+.63*(.49-split)));
       alpha*=smoothstep(.39,.74,split+.21*swirl);
     #endif
   #else
     float lip=sin(v*3.14159)+.55*(swirl-.5);
     foam=smoothstep(1.04,1.28,lip)+.42*smoothstep(.64,.83,swirl)+.21*smoothstep(.83,.97,v);
     alpha*=smoothstep(.0,.17,v)*(1.-smoothstep(.9,1.,v));
     alpha*=1.-.47*smoothstep(.88,1.,lip)*smoothstep(.62,.83,lace.x);
     depthTint+=.24*sin(v*3.14159)-.11;
   #endif
   vec3 ocean=mix(vec3(.003,.013,.097),vec3(.004,.37,.51),smoothstep(.28,.89,depthTint));
   ocean+=vec3(.079,.36,.49)*(.4*filaments+.31*body.y+.34*glint);
   // Thin travelling caustics under the white water. The deepest face
   // stays blue while glancing reflections pick up the sunset.
   float caustic=abs(sin(21.*v+15.*body.x+6.*lace.x-time*6.));
   ocean+=vec3(.23,.89,.75)*(1.-smoothstep(.03,.19,caustic))*swirl*.55;
   ocean+=vec3(.89,.58,.29)*glint*glint*.47;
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
  const barrel = pool('Breaking comb', surface(n, touch ? 9 : 14, grid), 1, 30, true, 3)
  const spindrift = pool('Sea lace', surface(n, 9, grid), 1, 31, true, 4)
  const spirits = riverSpirits(pool, touch)
  const drop = pool(
    'Salt spray',
    surface(6, 5, (u, v) => {
      const r = sin(PI * v) * (0.54 + 0.73 * v)
      return [sin(u * TAU) * r, 2 * v - 1, cos(u * TAU) * r]
    }),
    touch ? 156 : 436,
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
    barrel(x, 0, z, 1, lift, 1, 0, 0, 0, data, 0.94 * gain)
    spindrift(x, 0, z, 1, lift, 1, 0, 0, 0, data, 0.92 * gain)
    spirits(a, f, t, r)
    // Whitecaps break upward where each fish rejoins the moving front.
    for (let side = -1; side <= 1; side += 2) {
      const impact = t - 0.59 - (side > 0 ? 0.064 : 0)
      if (impact < 0 || impact > 0.48) continue
      for (let j = 0; j < 48; j += touch ? 2 : 1) {
        const [p, q, w, l] = seeds[87 + j]
        const age = impact / (0.28 + 0.19 * l)
        if (age >= 1) continue
        const angle = a.yaw + side * (1.37 + 0.18 * age + (q - 0.5) * (0.074 + 0.41 * age))
        const d = r - 0.67 * age + 0.21 * sin(j)
        const dx = d * sin(angle),
          dz = d * cos(angle)
        if (Math.hypot(dx + a.x, dz + a.z) >= rim) continue
        const width = 0.029 + 0.079 * w
        drop(
          x + dx,
          1.24 + age * (1 - age) * (3.2 + 6.4 * p),
          z + dz,
          width,
          width * (1.3 + 2.4 * p),
          width,
          angle,
          age * 2.1 - 0.5,
          l,
          white,
          1 - age * age,
        )
      }
    }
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
      const phase = f.clock - age
      const lobe =
        0.29 * sin(7 * phi + phase * 3.2) +
        0.15 * cos(12 * phi - phase * 5.3) +
        0.06 * sin(37 * phi + phase * 6)
      const swell = 0.41 + (0.69 + 1.04 * lobe) * 1.43 + 0.54 * (0.14 + 0.86 * smooth(-0.38, 0.31, lobe))
      const height = lift * (swell + age * (q * 9 - 1 - 23 * age))
      if (height < 0.05) continue
      const size = (0.013 + 0.054 * l) * (1 - life * life) * lift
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
