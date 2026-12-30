// Split keel. The facets share a sharp heel on the real sword tip. Wind
// winds the edge back as the hand changes direction. The tips split along
// a second ridge, revealing a different material on the inside of the cut.
import * as T from 'three'
import { V } from '../mesh.js'
import { wash } from '../lunarch/sumi.js'
import { s } from './moves.js'

const vert = /*glsl*/ `
varying vec2 st;
varying vec3 cue, posVS;
uniform float clock;
void main() {
  cue=instanceColor;
  st=uv;
  float u=uv.x, v=uv.y;
  float tip=1.-smoothstep(.58,1.,u);
  float bow=sin(3.14159*u);
  float ridge=1.-abs(v*2.-1.);
  float wind=sin(u*4.7-clock*2.6+cue.z);
  float taper=u*(.16+2.14*tip);
  // Off-axis, swept cutting edge. Separate the serrations from the spine.
  float barbs=smoothstep(.75,.99,v)*smoothstep(.44,.7,u)*(.42+.3*wind);
  float y=(v-.48)*taper+.19*wind*bow+.09*bow*bow;
  float z=taper*(.23*ridge+.088*wind)+bow*(.56-u)*(v-.23);
  float tilt=.52*wind+.88*u-.27;
  vec3 q=vec3(u-barbs*bow*.23,y*cos(tilt)-z*sin(tilt),y*sin(tilt)+z*cos(tilt));
  posVS=(modelViewMatrix*instanceMatrix*vec4(q,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
}`
const frag = /*glsl*/ `
varying vec3 cue,posVS;
uniform float clock;
uniform vec3 heroView;
void main() {
  float u=st.x,v=st.y,ruby=cue.y;
  vec2 uv=vec2(u*.57-clock*.61,v*.42+cue.z);
  vec2 n=texture2D(atlas,uv).rg;
  float g=texture2D(atlas,uv*vec2(1.41,4.61)+n*.086).g;
  float fil=texture2D(atlas,uv*vec2(2.6,9.2)+vec2(.13*n.r,.027*n.g)).g;
  vec3 N=cross(dFdx(posVS),dFdy(posVS));
  N/=max(1e-7,length(N));
  float bend=abs(N.x*.35+N.y*.79+N.z*.58);
  float facet=step(.51,v)*.4+smoothstep(.31,.69,bend)*.6;
  float cut=v-.48+.06*(g-.5)+.083*sin(5.*u+cue.z);
  float rise=exp(-u*3.4);
  float rim=line(cut,.005+.023*rise);
  float lip=exp(-abs(v-.048)*22.)+exp(-abs(v-.94)*26.);
  float fibre=exp(-31.*abs(cut-.12-.41*(n.g-.56)))*smoothstep(.47,.69,g);
  float ridge=exp(-abs(cut)*12.)*(.49+.62*g);
  float gloss=exp(-41.*abs(bend-.74))*(.14+.69*n.r);
  vec3 cold=vec3(.006,.057,.68);
  vec3 ink=mix(vec3(.003,.007,.046),vec3(.013,.0007,.023),ruby);
  vec3 fire=mix(vec3(.014,.65,1.95),vec3(1.18,.002,.064),ruby);
  vec3 edge=mix(vec3(.41,1.94,2.56),vec3(3.81,.37,.098),ruby);
  vec3 col=ink+mix(cold,vec3(.092,.003,.061),ruby)*(.12+.36*facet)*g;
  col+=fire*(.036*lip+.063*fibre+.74*ridge+.13*gloss+.31*rise);
  col+=edge*(rim*(.73+.44*rise)+.17*line(v-.073,.008)*g+.034*fibre);
  col+=vec3(.29,.89,1.72)*exp(-12.*u);
  float tear=(.68*g+.32*fil-.47);
  float broken=abs(v-.5)+tear*.39+.28*smoothstep(.75,1.,u);
  float alpha=1.-smoothstep(.38,.51,broken);
  alpha=max(alpha,lip*.52+rim)*(1.-smoothstep(.83,1.,u));
  vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  alpha*=1.-.85*(1.-smoothstep(.24,.72,length(gap*vec2(1.,.65))))*smoothstep(.02,.27,posVS.z-heroView.z);
  paint(col,cue.x*alpha,.084);
}`

export function cleaver(root, pipe, clock) {
  const geo = new T.PlaneGeometry(1, 1, pipe.touch ? 44 : 88, pipe.touch ? 10 : 20)
  const mesh = wash(root, pipe, pipe.staffAtlas, 'Abyssal bevels', 53, geo, frag, { clock }, vert, 9)
  const color = new T.Color(),
    m = new T.Matrix4(),
    x = new V(),
    y = new V(),
    z = new V(),
    scale = new V()
  mesh.setColorAt(0, color)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  return {
    clear() {
      mesh.visible = false
      mesh.count = 0
    },
    edge(a, b, up, width, roll, ruby, show, offset) {
      if (show < 0.01 || width < 0.01 || mesh.count === mesh.instanceMatrix.count) return
      const length = x.subVectors(b, a).length()
      if (length < 0.02) return
      x.multiplyScalar(1 / length)
      if (z.crossVectors(x, up).lengthSq() < 1e-6) return
      z.normalize().applyAxisAngle(x, roll)
      y.crossVectors(z, x)
      m.makeBasis(x, y, z)
        .scale(scale.set(length, width, width * 0.89))
        .setPosition(a)
      mesh.setMatrixAt(mesh.count, m)
      mesh.setColorAt(mesh.count++, color.setRGB(show, ruby, offset))
    },
    draw() {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    },
  }
}
