import { surface, TAU } from '../mesh'
import { rim } from './duel'
import { smooth } from '../combat'
const { sin, cos, PI, max, min, hypot } = Math
const reach = 4.85,
  arc = 2.82

// The leading hem covers the sector at the hit. The returning fan draws
// the same path in reverse, higher at its tip, with a different weave.
export const silkWarp = `
 #if FORM>=38 && FORM<=40
   float u=uv.x, v=uv.y, age=paint.x, side=paint.y, layer=paint.z;
   float sweep=smoothstep(-.228,.0,age);
   float unwind=smoothstep(.027,.51,age);
   float lead=mix(.046,1.,sweep);
   float along=u*lead;
   float a=side*(along-.5)*${arc};
   #if FORM==38
     float r=v*${reach};
     p=vec3(sin(a)*r,.038,cos(a)*r);
   #else
     float edge=sin(3.14159*u);
     float twist=sin(11.7*along-7.7*age+side)+.57*sin(19.*along-age*18.);
     float billow=sin(6.7*along-age*5.5+side*.82);
     float rot=1.11+1.14*billow+.63*twist+.84*unwind;
     float span=(.19+.81*sqrt(max(0.,edge)))*(.43+.57*sweep);
     float hem=(v-.5)*span;
     float cloth=sin(13.*v+3.*twist+age*7.);
     float r=.56+sweep*(2.96+.59*along)+.26*twist;
     float y=1.37+.56*billow+.2*twist+1.54*side*(along-.5)+.12*max(0.,-side);
     // Send the high return hem past her shoulders, leaving the conductor
     // visible through the dip between the two high points.
     float dip=1.-smoothstep(.0,.77,abs(a+side*.44));
     y=mix(y,.54+.16*twist,dip*sweep);
     rot=mix(rot,.14,dip*sweep);
     float slip=unwind*(1.-u);
     a+=side*slip*1.65;
     y+=unwind*(.13+.93*u+.42*twist);
     #if FORM==39
       // One twisting piece of satin, gathered on the inside of the turn.
       r+=hem*1.63*cos(rot)+.09*cloth+.35*unwind;
       y+=hem*1.96*sin(rot)+.07*cloth;
     #else
       // Separated warp yarns orbit the selvedge and whip free at the end.
       float phase=layer*1.76+11.*along-10.*age;
       r+=span*(.31+.61*cos(phase))+.16*layer+.34*unwind+hem*.12;
       y+=span*(.73*sin(phase)+.12*layer)+hem*.19;
     #endif
     r=clamp(r,.14,${reach});
     p=vec3(sin(a)*r,max(.084,y),cos(a)*r);
   #endif
 #endif
`
export const silkInk = `
 #elif FORM>=38 && FORM<=41
   vec3 ruby=vec3(.47,.001,.042),pink=vec3(1.14,.057,.145),gold=vec3(1.97,1.03,.29);
   vec3 plum=vec3(.021,.001,.034),milk=vec3(1.67,1.18,.86);
   #if FORM==41
     float vein=line(v-.5,.023);
     c=mix(dye.rgb*.51,dye.rgb,.43+v*.57);
     c+=milk*(.29*vein+.63*smoothstep(.71,1.,u))+.09*line(v-.11,.012);
   #else
     float age=dye.x,backhand=step(dye.y,0.);
     float flash=1.-smoothstep(.0,.132,abs(age));
     vec2 silk=flow(vec2(1.37*u-.43*age,.39*v),age*.89);
     vec2 cell=vec2(fract(8.*u-.33*age+.11*sin(6.*v))-.5,v-.5);
     float az=atan(cell.y,cell.x+.00001);
     float bud=length(cell)-.19-.074*cos(5.*az+age*2.);
     float star=length(cell)-.11+.04*cos(5.*az+age*2.);
     float stitch=line(bud,.012)+.64*line(star,.009)+.78*(1.-smoothstep(.018,.037,length(cell)));
     #if FORM==38
       // Petal-shaped pools of colour under the moving silk.
       float stem=sin(31.416*u+.77*sin(v*6.-age*6.)-2.*age);
       float petal=.77+.135*stem;
       float filigree=line(v-petal,.007)+.51*line(v-.93*petal,.004);
       filigree+=.41*line(v-.64*petal,.006)+.34*line(v-.74+.1*stem,.004);
       float edge=line(v-.97,.009)+line(v-.938,.004);
       float veins=pow(max(.001,.5+.5*stem),4.);
       c=mix(plum,ruby,.17+.46*silk.x+veins*.31);
       c+=pink*(.096*silk.y+flash*.086+.24*smoothstep(.6,.96,v));
       c+=gold*(.51*filigree+.57*edge);
       alpha*=smoothstep(.0,.34,v)*(.89+.11*veins);
     #elif FORM==39
       vec3 N=normalize(cross(dFdx(viewP),dFdy(viewP))+vec3(.000001));
       float facing=abs(dot(N,normalize(viewP)));
       float shine=pow(max(.001,abs(dot(N,normalize(vec3(.37,.75,.54))))),9.);
       float satin=.5+.5*sin(17.*v+3.7*silk.x+9.*u-9.*age);
       float ribs=line(fract(v*26.)-.5,.047);
       float rim=abs(v-.5);
       float gilt=line(rim-.463,.019)+.66*line(rim-.397,.01);
       float light=.07+.42*satin+.19*silk.x+.21*facing;
       c=mix(plum,ruby,light)+pink*(.34*shine+.24*satin*satin+.05*flash);
       c=mix(c,mix(vec3(.51,.004,.093),milk,light),backhand*(.105+.44*satin));
       c+=milk*(.079*(1.-facing)+.032*ribs+.013*silk.y);
       c=mix(c,gold*(.5+.52*shine),clamp(gilt+stitch+.27*line(bud+.05,.036),0.,1.));
       float tatter=smoothstep(.08,.41,age)*(.9-.56*u);
       alpha*=smoothstep(tatter,tatter+.18,silk.x+.19)*smoothstep(.0,.12,bell);
     #else
       c=mix(pink*.27,gold*.64,.7+.3*sin(33.*u-21.*age))+milk*(flash*.14+.46*line(v-.5,.08));
       alpha*=smoothstep(.0,.37,bell)*(1.-smoothstep(.06,.46,abs(v-.5)));
     #endif
   #endif
`

// Cupped, split cherry petals. Their spin exposes the darker underside.
function petal(u, v) {
  const h = 2 * v - 1,
    w = max(0, sin(u * PI)) ** 0.64
  return [
    h * w * 0.48,
    u - 0.5 - 0.13 * u * u * Math.exp(-h * h * 18),
    0.28 * h * h * w + 0.26 * u * u - 0.12 * w,
  ]
}
const colours = [
  [1.51, 0.072, 0.13],
  [1.7, 0.59, 0.52],
  [1.5, 0.19, 0.29],
  [1.91, 1.09, 0.34],
]
export function silkReprise(pool, touch, seeds) {
  const grid = (u, v) => [u, 0, v]
  const floor = pool('Peony print', surface(128, 4, grid), 1, 38, true, 1)
  const cloth = pool('Satin', surface(touch ? 80 : 132, touch ? 14 : 24, grid), 2, 39, true, 3)
  const strands = pool('Loose warp', surface(108, 4, grid), 10, 40, true, 4)
  const petals = pool('Cherry silk', surface(9, 7, petal), 112, 41, true, 5)
  const dye = new Float32Array(3)
  return (a, f) => {
    for (let i = 0; i < 2; i++) {
      const age = a.t - a.beats[i]
      if (age < -0.32 || age > 0.84) continue
      const side = i ? -1 : 1,
        yaw = a.yaw + 0.44 * side,
        x = a.x - f.ox,
        z = a.z - f.oz
      const appear = smooth(-0.32, -0.14, age),
        fade = 1 - smooth(0.076, 0.49, age)
      dye[0] = age
      dye[1] = side
      dye[2] = 0
      floor(x, 0, z, 1, 1, 1, yaw, 0, 0, dye, smooth(-0.085, 0, age) * (1 - smooth(0.046, 0.32, age)))
      cloth(x, 0, z, 1, 1, 1, yaw, 0, 0, dye, appear * fade)
      for (let k = -2; k <= 2; k += 2) {
        dye[2] = k
        strands(x, 0, z, 1, 1, 1, yaw, 0, 0, dye, appear * (1 - smooth(0.09, 0.47, age)))
      }
      const n = touch ? 32 : 56
      for (let j = 0; j < n; j++) {
        const [p, q, w, h] = seeds[j + 56 * i]
        const t = age + 0.18 * (1 - p) - 0.09 * q
        if (t < 0) continue
        const drift = 1 - Math.exp(-4.8 * t)
        const angle = yaw + side * (min(1, p + (0.067 + 0.18 * h) * drift) - 0.5) * arc
        const r = min(reach - 0.1, 1.82 + q * 1.84 + drift * (0.94 + 0.98 * h))
        const dx = r * sin(angle),
          dz = r * cos(angle)
        const y = 0.53 + 0.87 * w + (0.45 + 1.64 * h) * drift - 4.13 * t * t
        if (y < 0.06 || hypot(a.x + dx, a.z + dz) >= rim - 0.13) continue
        const size = (0.14 + 0.25 * h) * smooth(0, 0.087, t)
        petals(
          x + dx,
          y,
          z + dz,
          size,
          size,
          size,
          angle + t * (w * 8 + 4),
          q * PI + 6 * t,
          p * TAU + side * 5 * t,
          colours[j % 4],
          smooth(0.06, 0.22, y) * (1 - smooth(0.33, 0.78, t)),
        )
      }
    }
  }
}
