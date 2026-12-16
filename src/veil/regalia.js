// All dimensions are local to the cast. The point of each hooked blade folds
// back towards its own footprint, so the spikes never spear a neighbouring lane.
import { surface, TAU } from '../mesh'
import { smooth } from '../combat.js'
const { sin, cos, abs, PI } = Math

export function barb() {
  return surface(28, 10, (u, v) => {
    const t = TAU * v + 0.61 * u,
      w = (1 - u) ** 0.62 * (0.34 + 0.55 * sin(PI * u) + 0.16 * sin(PI * u * 4))
    const hook = 0.85 * u * (1 - u) - 0.41 * u ** 4
    return [hook + cos(t) * w * 0.38, u, sin(t) * w * 0.23 - 0.18 * sin(PI * u)]
  })
}

// Folded, lancet-shaped looking glass. The UV follows the forged frame
// instead of the glass plane. The centre folds are inset from the brass lip.
export function lancet() {
  return surface(42, 40, (u, v) => {
    const t = TAU * v,
      x = cos(t)
    const width =
      (0.82 + 0.19 * sin(PI * u)) * (1 - smooth(0.55, 1, u) ** 0.76) ** 0.56 * smooth(0, 0.116, u) ** 0.54
    const bead = 0.074 * Math.exp(-((abs(x) - 0.9) ** 2) * 220)
    return [width * x, u, (0.18 * sin(t) + Math.sign(sin(t)) * bead) * width]
  })
}

export const enamels = `
#ifdef BARB
 float h=st.x, side=abs(cos(6.28318*st.y));
 vec2 shine=ink(vec2(h*.56-time*.4,s.z+st.y*.18),time*.35);
 float fold=.5+.5*cos(st.y*18.8496);
 float split=filament(side-.78+.17*sin(h*7.),.027);
 float edgeIce=pow(max(.001,side),12.);
 float caustic=smoothstep(.46,.65,shine.r)*(.19+.81*fold);
 c=mix(vec3(.011,.001,.035),vec3(.142,.019,.12),fold);
 c+=col*(edgeIce*(.73+.68*caustic)+split*.84+caustic*.22)*s.y;
 c+=vec3(1.54,.034,.093)*(1.-smoothstep(.0,.47,h))*(.32+caustic)*s.y;
 c+=vec3(.76,1.22,1.46)*smoothstep(.69,1.,h)*s.y;
#endif
#ifdef LANCET
 float u=st.x,v=abs(cos(6.283185*st.y));
 float frame=smoothstep(.78,.81,v);
 vec2 p=vec2(local.x, (u-.48)*2.55);
 vec2 flow=ink(p*.26-vec2(0.,time*.25),time*.42+s.z);
 vec2 bend=(mat3(viewMatrix)*N).xy;
 vec3 back=texture2D(sceneColor,clamp(gl_FragCoord.xy/size+.048*(bend+flow-.5)*(1.-quiet),.001,.999)).rgb;
 float bright=step(.5,s.z);
 float leaf=abs(p.x)+abs(p.y)*.79;
 float flame=length(vec2(p.x+.22*(flow.r-.5),.64*p.y))+.39*(flow.y-.58);
 float seal=mix(.9*filament(leaf-.34,.032),1.-smoothstep(.026,.265,flame),bright);
 float bevel=filament(v-.695,.018)+filament(v-.973,.021);
 float rim=filament(v-.815,.017)+filament(v-.942,.012);
 c=vec3(.012,.003,.046)+back*.23+col*(.093*flow.r+.51*pow(max(.01,v),5.));
 c+=col*(seal*1.75+bevel*.56+.36*bright*flow.y)*s.y;
 c+=vec3(2.,1.91,1.72)*bright*seal;
 c=mix(c,vec3(.13,.046,.04)+gold*(rim*.77+.17*glint+.09*edge),frame);
 c+=gold*(filament(leaf-.6,.012)+.53*filament(leaf-.66,.009));
#endif
`
