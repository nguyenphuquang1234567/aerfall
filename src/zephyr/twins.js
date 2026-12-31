// Twin Reflections. The two side mirrors throw their silvering at the
// target, seven frames apart. On the lunge the mirrors themselves follow.
import { V } from '../mesh.js'
import { s } from './moves.js'

const { abs, sin, cos } = Math
const envelope = (d, a, b, c, e) => s(a, b, d) * (1 - s(c, e, d))

// Only Q writes these two styles in the shared mirror batch.
export const shaft = /*glsl*/ `
   // A deep wedge of refracted light. The far end peels into three
   // uneven facets, each catching the flash on a different part of its run.
   vec2 uv=vec2(.61*u-1.57*clock,.55*y+.28*dye);
   vec2 n=texture2D(atlas,uv).rg;
   float grain=texture2D(atlas,uv*vec2(.89,4.2)+.038*n).g;
   float fold=y+.27*(u-.4)+.081*(n.r-.5);
   float ridge=abs(fold);
   float fan=abs(fold-.24)-.27*u;
   float inner=1.-smoothstep(.051,.19,ridge+.16*(grain-.5));
   float bevel=1.-smoothstep(.014,.056,abs(fan));
   float plane=smoothstep(-.38,.08,fold)* (1.-smoothstep(.13,.49,fold));
   float front=1.-smoothstep(.07,.64,abs(1.-u-.25*ridge));
   float flare=exp(-8.*abs(u-.25-.63*seed+.31*ridge));
   float veil=1.-smoothstep(.32,.99,x+.21*(n.r-.5));
   vec2 screen=gl_FragCoord.xy/max(vec2(1.),resolution);
   vec2 shift=vec2(.044*(n.x-.5)+.027*sign(fan),.079*fold);
   vec3 image=texture2D(plate,clamp(screen+shift,.002,.998)).rgb;
   vec3 ink=mix(vec3(.004,.029,.29),vec3(.04,.014,.41),orchid);
   vec3 face=mix(vec3(.008,.73,1.93),vec3(.24,.27,1.61),orchid);
   col=ink+min(image,vec3(1.4))*vec3(.16,.26,.48);
   col+=face*(.04+.31*plane+.19*grain+.33*bevel+.32*front);
   col+=edge*(.21*flare+.53*inner+.18*bevel)*(.32+.58*grain);
   col+=hot*front*(.31*inner+.36*bevel+.24*flare);
   col*=.64+.36*smoothstep(.21,.73,grain+.3*inner);
   float facets=.23+.37*plane+.18*grain+.27*front+.31*inner+.31*bevel;
   alpha*=veil*facets*smoothstep(.0,.17,u);
`

export const silvering = /*glsl*/ `
   // The detached face is transparent in the middle and cut like
   // a gemstone along the four shoulders. Its narrow side has real depth.
   vec2 p=vec2(y*(1.-abs(u*2.-1.)),u*2.-1.);
   vec2 q=vec2(p.x+p.y,p.x-p.y);
   float r=max(abs(q.x),abs(q.y));
   float side=sign(q.x*q.y);
   float bevel=smoothstep(.52,.59,r)*(1.-smoothstep(.88,.98,r));
   float cut=1.-smoothstep(.005,.027,abs(r-.84));
   float ray=exp(-9.*abs(q.y-.67+1.62*seed));
   float fire=exp(-5.1*abs(p.x)-2.7*abs(p.y));
   float gloss=.5+.5*sin((q.x-q.y)*4.+side*1.48+clock*12.);
   float facet=step(.68+.23*abs(p.x),r);
   float shoulder=smoothstep(.47,.87,max(abs(p.x),abs(p.y)));
   float glint=line(r-.57,.012)*smoothstep(.36,.92,gloss);
   vec2 screen=gl_FragCoord.xy/max(vec2(1.),resolution);
   vec3 image=texture2D(plate,clamp(screen-.12*p+.04*side,.002,.998)).rgb;
   col=min(image,vec3(1.3))*vec3(.14,.23,.52)+vec3(.009,.047,.22);
   col+=blue*(.06+bevel*(.19+.33*gloss)+ray*.36);
   col+=edge*(.41*bevel*facet*gloss+.16*ray+.73*fire+.49*glint);
   col+=hot*(cut*(.08+.71*gloss)+.53*bevel*ray+.57*fire+.39*shoulder*facet);
   alpha*=.19+.52*bevel+.43*cut+.09*gloss+.54*fire+.31*ray+glint;
`

export function twinReflections({ broad, mounts, ghost, target, across, out, up, star, imprint }) {
  const gate = new V(),
    hinge = new V(),
    tip = new V(),
    grip = new V()
  const axis = new V(),
    face = new V(),
    trail = new V(),
    vertical = new V()

  function pane(at, x, y, radius, dye, alpha, flash, echo) {
    if (alpha < 0.01 || radius < 0.01) return
    for (let j = 0; j <= broad.n; j++) {
      const v = (2 * j) / broad.n - 1
      broad.points[j].copy(at).addScaledVector(y, v * radius)
      broad.width[j] = radius * (1 - abs(v))
    }
    if (!echo) mounts.fit(at, x, y, radius, dye, alpha, flash)
    broad.finish(echo ? 7 : 2, dye, alpha, flash, x, echo ? 0.12 : 0.19)
  }

  return function twins(f, reduced) {
    const close = s(30, 40, f)
    const part = s(40, 53, f)
    const strike = envelope(f, 35, 40, 41, 46)
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1
      const d = f - 21 - 7 * i
      const grow = s(1 + 2 * i, 11 + 2 * i, f)
      const show = grow * (1 - s(32, 43, f))
      const dye = i ? 0.72 : 0.04
      const flash = envelope(d, -10, -6, -4, 0)
      // Facing and depth are tied to the opening view, even while orbiting.
      gate
        .copy(target)
        .addScaledVector(across, sign * 2.49 * grow)
        .addScaledVector(out, sign * 0.38 - 0.17)
      gate.y += 0.39 + sign * 0.14
      hinge
        .copy(across)
        .addScaledVector(out, -sign * (1.48 - 0.94 * grow - 0.35 * flash))
        .normalize()
      const radius = 1.24 * grow
      pane(gate, hinge, up, radius, dye, show, flash * (reduced ? 0.58 : 0.95), false)
      star(gate, radius * 0.83, 1.74, show * flash, 0.04)

      // A whole reflection moves with the front. Let the steel emerge
      // from inside the mirror instead of exposing the hilt behind it.
      const travel = s(-8, 0, d) + 0.47 * s(0, 6, d)
      const fire = envelope(d, -8, -4, 0, 7)
      if (fire > 0.002) {
        face.subVectors(target, gate).normalize()
        tip.lerpVectors(gate, target, travel)
        grip.copy(tip).addScaledVector(face, -1.82)
        ghost.sword(grip, tip, out, dye, fire, 0.68, gate, face)
        trail.lerpVectors(gate, target, 1.27 * s(0, 9, d))
        const focus = s(-7, 4, d)
        for (let j = 0; j <= broad.n; j++) {
          const u = j / broad.n
          broad.points[j].lerpVectors(trail, tip, u)
          const spread = 0.99 - 0.36 * u + 0.25 * sin(u * Math.PI)
          broad.width[j] = spread * (0.57 + 0.43 * fire)
        }
        broad.finish(3, dye, fire, focus, up, 0.39, sign * 0.23)
        axis
          .copy(hinge)
          .addScaledVector(out, -sign * (0.83 + 1.72 * focus))
          .normalize()
        pane(tip, axis, up, 1.07 - 0.21 * focus, dye, fire, focus, true)
        star(tip, 0.44, dye, fire, 0.06)
      }
      // Turn the released faces inward and bank them past one another
      // on the final cut. Leave the centre open after contact.
      const fold = envelope(f, 28, 33, 38, 49)
      if (fold > 0.002) {
        const bank = sign * (0.26 * close - 0.83 * part)
        axis.copy(across).multiplyScalar(cos(bank)).addScaledVector(up, sin(bank))
        vertical.copy(up).multiplyScalar(cos(bank)).addScaledVector(across, -sin(bank))
        tip
          .lerpVectors(gate, target, close + 1.27 * part)
          .addScaledVector(out, (0.4 + sign * 0.34) * close)
        tip.y += sign * 0.87 * part
        axis.addScaledVector(out, sign * (0.78 + 2.98 * strike + 4 * part)).normalize()
        pane(tip, axis, vertical, 1.33 - 0.28 * close, dye, fold * (1 - 0.4 * strike), close, true)
        star(tip, 0.7, 1.78, strike, bank)
      }
    }
    imprint(target, (f - 40) / 27, 2.95, 0.29)
  }
}
