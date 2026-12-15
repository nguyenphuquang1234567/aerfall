import { smooth } from '../../combat'
import { rim } from '../duel'
const { sin, cos, sqrt, max, PI } = Math
// The paper follows the two linear boundaries in threat(). Remap the
// radial coordinate to the actual rail so the binding meets it all around.
export const fold = `
  float age=tint.x;
  float angle=mix(PLEATS==1?atan(.42):.0,PLEATS==1?atan(2.5):atan(.42),uv.x);
  float slope=tan(angle);
  float section=PLEATS==1?(slope-.42)/2.08:slope/.42;
  float base=PLEATS==1?.72+.88*section:.72*section;
  vec2 root=instanceMatrix[3].xz+origin+instanceMatrix[0].xz*base;
  vec2 axis=instanceMatrix[0].xz*slope+instanceMatrix[2].xz;
  float b=dot(root,axis), k=dot(axis,axis);
  float reach=max(0.,sqrt(max(0.,b*b+k*(${rim * rim}+.04-dot(root,root))))-b)/k;
  float growth=smoothstep(-.38,-.018,age);
  float extent=uv.y*reach*(.13+.87*growth);
  float q=PLEATS==1?uv.x:1.-uv.x;
  float snap=smoothstep(-.109,.012,age);
  float lash=sin(uv.y*3.14159)*sin(q*3.14159);
  float ridge=pow(max(.0,cos(uv.y*8.-age*21.+q*2.3)),4.);
  float lift=sin(3.14159*uv.y)*(.34+.28*sin(5.*q+age*8.));
  local=vec3(base+extent*slope,.05+growth*(
    (1.-snap)*lift+position.y*(.09+.41*uv.y)+snap*lash*(.12+ridge*.86)),extent);
`
export const silk = `
  float age=dye.x, strike=1.-smoothstep(.0,.14,abs(age));
  float ribs=PLEATS==1?10.:5.;
  float across=u*ribs;
  float seam=abs(fract(across+.5)-.5);
  float edge=min(u,1.-u);
  float tip=v+.018*cos(6.283185*across);
  float rib=line(seam,.014);
  float hue=.5+.5*sin(across*3.14159+v*9.-age*8.);
  float band=abs(tip-.82);
  float cut=abs(fract(2.*v-.28*cos(across*3.14159))-.5);
  vec3 midnight=vec3(.006,.017,.062);
  vec3 teal=vec3(.005,.37,.36);
  vec3 red=vec3(.79,.015,.036);
  vec3 pearl=vec3(1.77,1.95,1.61);
  vec3 paper=mix(midnight,teal,(.14+.74*hue)*(.63+.53*light));
  // The rosettes and lacquer border repeat the motif on Ilyra's hand fans.
  vec2 leaf=vec2((fract(across*.5)-.5)*.42,(v-.59)*1.22);
  float phi=atan(leaf.y,leaf.x+.0001);
  float flower=length(leaf)-.068-.027*cos(5.*phi);
  float heart=length(leaf)-.023;
  float filigree=line(flower,.003)+line(heart,.005);
  float scallop=abs(length(vec2(leaf.x,v-.76))-.119);
  float binding=line(band-.044,.004)+line(band-.072,.003)+.52*line(scallop,.003);

  float ripple=v-4.76*age-.14*sin(5.*u+v*2.);
  float rushing=exp(-7.*abs(ripple));
  float glint=pow(max(0.,sin(18.*v+5.*u-age*17.)),14.);
  float outer=1.-smoothstep(.0,.031,edge);
  float curl=smoothstep(.12,.41,v);
  paper=mix(paper,red*(.43+.44*light),max(1.-smoothstep(.031,.044,band),1.-smoothstep(-.005,.01,flower)));
  paper+=teal*(.14*flow+.21*glint+.28*shine)*curl;
  float metal=clamp((filigree+binding)*curl+rib*.57+.55*outer+.21*line(cut,.006),0.,1.);
  body=mix(paper,gold*(.28+.34*light+.27*glint),metal);
  body+=pearl*((.19*strike+.33*rushing)*(.12+metal)+.71*line(ripple,.012)+.41*line(edge,.003));
  float fray=.18*wave+.09*sin(v*89.+across*13.);
  alpha*=mix(.59,.98,smoothstep(-.07,.0,age))*(1.-smoothstep(.21,.72,age+fray+.24*(1.-v)));
`
const data = [0, 0, 0],
  pearl = [1.29, 1.63, 1.25],
  wine = [0.92, 0.022, 0.048],
  jade = [0.014, 0.74, 0.63]
// Distinguish the two folds for clipping while the first sheds its last petals.
const detail = [0, 0, 0]
function pigment(color, inner) {
  detail[0] = inner ? -color[0] : color[0]
  detail[1] = color[1]
  detail[2] = color[2]
  return detail
}
export function cadence(d, i, age, m, seeds, small) {
  if (age < -0.98 || age > 0.71) return
  d.lockFans(m)
  data[0] = age
  const open = smooth(-0.94, -0.52, age) * (1 - smooth(0.21, 0.72, age))
  const snap = smooth(-0.065, 0.098, age)
  const fan = i ? d.innerFan : d.fan
  const start = i ? 0 : Math.atan(0.42),
    end = i ? Math.atan(0.42) : Math.atan(2.5)
  const count = i ? 7 : 11
  const flare = smooth(-0.18, -0.016, age) * (1 - smooth(0.11, 0.52, age))
  const c = cos(m.yaw),
    s = sin(m.yaw)
  for (let side = -1; side <= 1; side += 2) {
    fan(0, 0.02, 0, side, 1, 1, 0, 0, 0, data, open)
    // Stagger a row of fluted crests in each half. Every element stays
    // on its own ray while the two ranks answer one another.
    for (let j = 0; j < count; j++) {
      const q = (j + 0.5) / count,
        angle = start + q * (end - start),
        slope = Math.tan(angle)
      const base = side * (i ? (0.72 * slope) / 0.42 : 0.72 + (0.88 * (slope - 0.42)) / 2.08)
      const ox = m.x + c * base,
        oz = m.z - s * base,
        dx = side * sin(angle),
        dz = cos(angle)
      const b = (c * dx + s * dz) * ox + (c * dz - s * dx) * oz
      const reach = sqrt(max(0, b * b + rim * rim - ox * ox - oz * oz)) - b
      if (reach < 0.64) continue
      const h = sin(PI * q),
        travel = smooth(-0.21, 0.19, age - 0.05 * (i ? 1 - q : q))
      const r = reach * (0.12 + (0.53 + 0.21 * h) * travel)

      const x = base + r * dx,
        z = r * dz
      const size = (0.34 + 0.66 * h) * flare * max(0.05, Math.min(1, reach / 7))
      d.plume(
        x,
        0.06,
        z,
        0.53 * size,
        (1.46 + 1.41 * h) * size,
        1.81 * size,
        side * angle,
        0.06 + 0.71 * snap,
        side * (0.48 - q),
        pigment(j % 3 ? jade : wine, i),
        flare,
      )
      if (age < -0.045) continue
      for (let k = 0; k < (small ? 2 : 4); k++) {
        const [p, w, l] = seeds[4 * j + k]
        const t = Math.min(1, (age + 0.045) / (0.48 + 0.28 * p))
        const lobe = reach * (0.22 + 0.72 * (1 - (1 - t) ** 3) * w)
        const height = 0.06 + 4 * t * (1 - t) * (1.02 + l * 2.89)
        d.spray(
          base + dx * lobe,
          height,
          dz * lobe,
          0.044 + 0.049 * w,
          0.13 + 0.29 * p,
          0.062,
          side * angle,
          t * 5.1,
          j,
          pigment(k % 3 ? pearl : jade, i),
          1 - t * t,
        )
      }
    }
  }
}
