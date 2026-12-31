// The return at frame 62. A pair of opposed cuts curves around the
// target. Four blades break out of their intersection, low pair first.
import { V } from '../mesh.js'
import { volumes } from './volume.js'
import { s } from './moves.js'

const { sin, cos, PI, max } = Math

const enamel = /*glsl*/ `
uniform float clock;
uniform sampler2D plate;
uniform vec3 heroView;
varying vec3 posVS;
varying vec4 type;
void main(){
 float u=st.x,v=st.y;
 float amber=type.y,age=type.w;
 vec3 blue=mix(vec3(.003,.35,1.52),vec3(.29,.132,1.21),amber);
 vec3 light=mix(vec3(.018,1.41,2.17),vec3(.74,.66,2.13),amber);
 vec3 sun=vec3(2.37,1.36,.5);
 vec3 white=mix(vec3(1.51,2.87,3.36),vec3(3.37,2.24,1.05),smoothstep(.6,1.4,amber));
 vec3 ink=vec3(.004,.023,.23);
 vec2 screen=gl_FragCoord.xy/max(resolution,vec2(1.));
 vec2 flow=vec2(.58*u-.91*clock,.26*v+.41*amber);
 vec2 n=texture2D(atlas,flow).rg;
 float streak=texture2D(atlas,flow*vec2(1.4,4.3)+.082*n).g;
 vec3 glass=texture2D(plate,clamp(screen+vec2(.04*(n.r-.5),.04*v),.002,.998)).rgb;
 vec3 col;
 float opacity;
 if(type.x<.5){
   // Wide, honed outside edge. The inside flakes off in the wake of
   // the draw. Keep a low indigo value beside the moving white bevel.
   float edge=v-.34+.43*(1.-u)*(1.-u);
   float chip=edge-.18*(n.x-.46)-.11*(streak-.5);
   float hot=exp(-16.*(u-.63)*(u-.63));
   float crest=exp(-12.*abs(edge));
   float core=line(edge,.016+.032*hot);
   float lip=smoothstep(-.17,-.07,edge)*(1.-smoothstep(.01,.081,edge));
   float wash=1.-smoothstep(.02,.61,abs(chip+.11));
   float splinter=line(chip+.32-.36*(u-.63),.013+.044*streak)*smoothstep(.31,.71,n.y);
   float flake=smoothstep(.35,.71,n.x+.26*streak+.14*u);
   float split=exp(-14.*abs(chip+.17))*(.26+.74*flake);
   float glare=exp(-7.*abs(u-.59-.26*age));
   float patina=smoothstep(.04,.51,u+.38*n.r-.52*age);
   col=ink+blue*(.12+.31*streak+.29*wash)+.12*min(glass,vec3(1.4));
   col+=light*(.34*wash*flake+.54*splinter+.43*split+crest*.38);
   col=mix(col,sun,.75*smoothstep(.46,.87,u)*amber*lip);
   col+=white*(.76*core+.36*crest*hot+.27*glare*lip+.23*splinter);
   col=mix(col,ink+blue*.34,.69*age*age);
   opacity=(core+lip*.45+.52*wash*flake+.09*wash+.66*splinter+.45*split)*patina;
   opacity*=.57+.43*smoothstep(.17,.61,streak+.41*hot);
   opacity*=1.-smoothstep(.66,.97,abs(v));
 }else{
   // Light diffracting off both sides of the forged blade. The grip
   // remains visible between the two cutting edges.
   float x=abs(v), flare=exp(-9.*abs(u-age));
   float facet=step(.0,v);
   float cutting=line(x-.33,.036+.073*flare);
   float body=1.-smoothstep(.19,.55,x);
   float glint=smoothstep(.37,.88,streak)*line(v+.19,.028);
   col=ink+blue*(.12+.43*body)+light*(.12+.43*facet+.29*flare);
   col+=white*(.52*cutting+.53*glint+.53*body*flare);
   opacity=(.27*body+.24*facet*body+cutting+.71*glint+.49*flare)*(1.-smoothstep(.46,.98,x));
   opacity*=smoothstep(.05,.32,u);
 }
 vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
 float cover=1.-.89*(1.-smoothstep(.19,.78,length(gap*vec2(1.,.62))))*smoothstep(-.18,.24,posVS.z-heroView.z);
 opacity*=smoothstep(.0,.11,4.*u*(1.-u));
 paint(col,opacity*type.z*cover,.066);
}`

export function crosscut(root, pipe, clock, { target, across, out, up, ghost, star, flecks, seed }) {
  const cuts = volumes(
    root,
    pipe,
    clock,
    'Crossing blades (F)',
    6,
    pipe.touch ? 32 : 56,
    pipe.touch ? 8 : 12,
    51,
    enamel,
  )
  const grip = new V(),
    tip = new V(),
    axis = new V(),
    direction = new V(),
    face = new V()
  const shard = new V(),
    velocity = new V()
  function sweep(t, sign, tint, power) {
    const draw = s(0, 12, t)
    const fade = s(9, 22, t)
    if (draw <= 0 || fade >= 1) return
    const end = -1.54 + draw * 3.36 + 0.68 * fade
    const begin = -1.54 + 3.59 * s(5, 24, t)
    const span = (sign > 0 ? 3.28 : 2.69) * power
    for (let j = 0; j <= cuts.n; j++) {
      const u = j / cuts.n
      const angle = begin + (end - begin) * u
      const x = sin(angle),
        z = cos(angle)
      cuts.points[j]
        .copy(target)
        .addScaledVector(across, sign * span * x)
        .addScaledVector(out, 1.89 * z - 0.37 - 0.42 * fade)
        .addScaledVector(
          up,
          (sign > 0 ? 0.83 - 1.14 * x - 0.76 * z : 0.24 - 0.49 * x - 0.63 * z) + 0.44 * fade,
        )
      const belly = sin(PI * u) * (0.53 + 0.88 * u)
      cuts.width[j] = (0.48 + 0.16 * draw) * power * belly * (1 - fade * 0.78)
    }
    cuts.finish(0, tint, s(0, 5, t) * (1 - fade) * (pipe.reduced ? 0.72 : 1), fade, up, 0.34, sign * 0.51)
    star(cuts.points[cuts.n - 1], 0.25 * draw, tint, draw * (1 - fade))
  }

  function fan(t, i, parried, power) {
    const sign = i % 2 ? 1 : -1
    const high = i > 1
    const d = t - (high ? 5 : 1) - (i % 2) * 0.85
    if (d <= 0 || d > 28) return
    const launch = s(0, 9, d)
    const open = s(0, 13, d)
    const shed = s(9, 20, d)
    const alpha = s(0, 3, d) * (1 - shed)
    const tint = sign > 0 ? (parried ? 1.26 : 0.81) : 0.03
    // The upper pair is set back. Swing them up from the same contact,
    // holding the overall length constant as the guard clears the target.
    const bank = (high ? 0.83 : 0.37) - 0.32 * (1 - open) - 0.14 * shed + sign * 0.041
    direction
      .copy(across)
      .multiplyScalar(sign * cos(bank))
      .addScaledVector(up, sin(bank))
      .addScaledVector(out, (high ? -0.47 : 0.09) + sign * 0.12)
      .normalize()
    const length = (high ? 1.97 : 2.28) * power
    const dist = (length + 0.57 + 0.51 * open) * launch + 0.71 * shed
    tip.copy(target).addScaledVector(direction, dist)
    grip.copy(tip).addScaledVector(direction, -length)
    // Roll the guard into view on the way out and let the bright
    // reflection recede through the front of the blade as it banks.
    face.copy(out).addScaledVector(up, sign * (1.43 - 1.09 * open + 2.51 * shed))
    ghost.sword(grip, tip, face, sign > 0 ? 0.71 : 0.11, alpha, 0.32 * open, target, direction)
    if (alpha > 0.003) {
      // Clip the luminous shell at the same aperture as the metal.
      axis
        .copy(up)
        .multiplyScalar(cos(bank))
        .addScaledVector(across, -sign * sin(bank))
      const heel = max(0, dist - 0.88 * length)
      for (let j = 0; j <= cuts.n; j++) {
        const u = j / cuts.n
        cuts.points[j]
          .copy(target)
          .addScaledVector(direction, heel + (dist - heel) * u)
          .addScaledVector(out, 0.057 * (1 - u))
        cuts.width[j] = power * 0.39 * s(0, 0.19, u) * (1 - u * 0.97) * (1 - 0.71 * shed)
      }
      cuts.finish(1, tint, alpha, s(4, 16, d), axis, 0.51)
      star(tip, 0.29, 1.83, alpha * (1 - s(8, 13, d)))
    }
    if (d <= 9) return
    for (let j = 0; j < (pipe.touch ? 6 : 12); j++) {
      const k = 671 + 100 * i + 6 * j
      const age = (d - 9 - 5 * seed[k]) / (8 + 6 * seed[k + 1])
      if (age <= 0 || age >= 1) continue
      velocity
        .copy(direction)
        .multiplyScalar(0.4 + seed[k + 2])
        .addScaledVector(up, seed[k + 3] - 0.44)
        .addScaledVector(out, seed[k + 4] - 0.45)
      shard.lerpVectors(grip, tip, seed[k]).addScaledVector(velocity, age)
      shard.y -= 0.79 * age * age
      velocity.y -= 1.58 * age
      const width = 0.01 + 0.027 * seed[k + 5]
      flecks.put(shard, velocity, width, width * 3.78, j % 4 ? tint : 1.74, 1 - age, 0.79)
    }
  }

  function update(frame, parried) {
    const t = frame - 62
    const power = parried ? 1.12 : 1
    sweep(t + 5, 1, 0.06, power)
    sweep(t + 1, -1, parried ? 1.31 : 0.87, power)
    for (let i = 0; i < 4; i++) fan(t, i, parried, power)
  }
  return { clear: cuts.clear, draw: cuts.draw, update }
}
