import { impression, secondPrint } from '../../folio/impression'
import * as T from 'three'
import { bloomRadii, knotRadius, knotWidth, pendulumHalfWidth } from './score'
import { smooth } from '../../combat'

// Shader branches below, independent of the order in which moves are declared.
const order = ['cadence', 'requiem', 'pendulum', 'hourglass', 'knot', 'moonfall', 'starpost', 'mosaic']
// One opaque-scene decal at floor height. All transforms are locked once
// per beat, so even the second pendulum never tracks after the warning.
export function warning(scene, folio, ilyra, mirelle) {
  const info = { value: new T.Vector4() },
    point = { value: new T.Vector4() },
    style = { value: new T.Vector4() }
  const floor = new T.Mesh(
    new T.CircleGeometry(13.5, 128).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { info, point, style, hitAge: { value: -1 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 stage;
    void main(){stage=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
    ${
      folio
        ? impression
        : ilyra
          ? `
    uniform float hitAge;
    vec4 impression(float d,vec2 p){
      if(d>0.)discard;
      float thread=abs(fract(.74*p.y-.26*abs(p.x)-hitAge*5.)-.5);
      float glint=1.-smoothstep(.018,.062,thread);
      vec3 ink=vec3(.024,.285,.52)+vec3(.97,.61,.22)*(.39*glint+exp(d*4.)+.28*exp(-hitAge*10.));
      return vec4(ink,.81*(1.-smoothstep(.058,.29,hitAge)));
    }`
          : mirelle
            ? waltzPrint
            : ''
    }
    uniform vec4 info,point,style;
    varying vec2 stage;
    float ink(float x,float w){return 1.-smoothstep(w,w+clamp(fwidth(x),.01,.13),abs(x));}
    void main(){
      vec2 p=stage-point.xy;
      float u=dot(p,point.zw), v=dot(p,vec2(-point.w,point.z));
      float r=length(p),theta=atan(u,v+.00001);
      float i=info.y,t=info.z,f=info.w;
      int m=int(info.x);
      float d=0.;
      float design=0.;
      if(m==0){
        d=i<.5?max(max(.42*v+.72-abs(u),abs(u)-2.5*v-1.6),-v):max(abs(u)-.42*v-.72,-v);
        design=ink(sin(theta*23.),.025)*smoothstep(1.4,3.8,r)*.29;
      }else if(m==1){
        float h=u-(1.-2.*i)*(2.25+2.15*sin(.34*v));
        d=i>1.5?style.z:2.32-abs(h);
        design=ink(sin(h*3.45),.064)*step(abs(h),2.)*step(i,1.5);
      }else if(m==2){
        d=abs(u)-${pendulumHalfWidth};
        float tick=abs(fract(v*.8+.5)-.5);
        design=ink(tick,.024)*smoothstep(1.04,1.28,abs(u));
        design+=ink(abs(u)+1.4*tick-.53,.035)+.47*ink(u,.016);
      }else if(m==3){
        d=2.08-abs(r-style.y);
        design=ink(sin(theta*30.),.062)*smoothstep(1.31,1.46,abs(r-style.y));
      }else if(m==4){
        float radius=max(-v,.5*v+.8660254*abs(u));
        d=radius-${knotRadius};
        if(i>.5)d=max(-d,d-${knotWidth});
        // Three swept, split vanes. Bend the barbs towards the active edge.
        float fan=fract(3.*theta/6.283185+.5)-.5;
        float spine=abs(fan-.13*sin(radius*1.45-f*2.));
        float barbs=fract(radius*3.4-8.*spine-f*1.5);
        design=(.32*ink(spine,.006)+.22*ink(barbs-.5,.074))*(1.-smoothstep(.05,.22,spine))*smoothstep(.2,.71,r);
      }else if(m==5){
        d=i>2.5?min(abs(u),abs(v))-2.43:u-.52;
        design=ink(sin(u*4.-v*1.4+t),.16);
      }else if(m==6){
        d=min(r-1.75,r*(.24-cos(5.*theta))*.22);
        design=ink(fract(.49*r-t)-.5,.033);
      }else{
        vec2 uv=mod(vec2(u,v),4.)-2.;
        d=i>2.5?2.28-min(abs(u),abs(v)):(1.-2.*mod(floor(u*.25)+floor(v*.25)+i,2.))*(2.-max(abs(uv.x),abs(uv.y)));
        design=ink(length(uv)-.64-.23*cos(5.*atan(uv.x,uv.y+.0001)),.056);
      }
      ${folio || ilyra || mirelle ? 'if(hitAge>=0.){gl_FragColor=impression(d,vec2(u,v));return;}' : ''}
      float danger=1.-smoothstep(-.015,.015,d);
      float edge=ink(d,.054), border=ink(d+.19,.017);
      float stripe=ink(d+3.7*(1.-f),.035)*danger;
      if(m==4||m==2)stripe=0.;
      float hatch=smoothstep(.77,.98,sin((u+v)*8.+t*3.));
      float last=smoothstep(.68,.99,f);
      float safe=style.w*(1.-danger);
      vec3 col=mix(vec3(.008,.68,.5),vec3(.94,.041,.06),danger);
      col=mix(col,vec3(2.15,1.23,.47),clamp(edge+border*.65+stripe+design*.51,0.,1.));
      if(m==4)col=mix(vec3(.65,.006,.048),vec3(1.84,.38,.145),edge+.36*border+.45*design);
      float strength=(.26+.18*f+.12*last+.055*hatch)*danger+safe*.25;
      float a=style.x*clamp(strength+.9*edge+.5*border+.43*stripe+design*(safe+danger)*.29,0.,.98);
      if(a<.004)discard;
      gl_FragColor=vec4(col,a);
    }`,
    }),
  )
  floor.visible = false
  floor.renderOrder = 2
  floor.name = 'Hard · threat'
  scene.add(floor)
  const hit = folio || ilyra || mirelle ? secondPrint(scene, floor) : null
  if (mirelle) hit.name = 'Waltz · impact'
  if (ilyra) hit.name = 'Ilyra · impact'
  return (f, a) => {
    if (hit) {
      const last = a?.marks[a.fired - 1]
      hit.visible = !!last && (!mirelle || a.id === 'pendulum') && a.t - last.at < 0.29
      if (hit.visible) {
        hit.position.set(-f.ox, 0.019, -f.oz)
        const u = hit.material.uniforms
        u.point.value.set(last.x, last.z, Math.cos(last.yaw), -Math.sin(last.yaw))
        u.info.value.set(order.indexOf(a.id), a.fired - 1, a.t, 1)
        u.style.value.z = a.chord ? 1 : -1
        u.hitAge.value = a.t - last.at
      }
    }
    floor.visible = !!a && a.fired < a.beats.length
    if (!floor.visible) return
    const i = a.fired,
      m = a.marks[i],
      start = a.beats[i - 1] || 0
    const progress = (a.t - start) / (m.at - start)
    floor.position.set(-f.ox, 0.026, -f.oz)
    info.value.set(order.indexOf(a.id), i, a.t, progress)
    point.value.set(m.x, m.z, Math.cos(m.yaw), -Math.sin(m.yaw))
    style.value.set(smooth(0, 0.13, a.t - start), bloomRadii[i] || 0, a.chord ? 1 : -1, +!!a.ultimate)
  }
}

// Land on the same stage pixels as the warning, including both curved ends.
const waltzPrint = `
uniform float hitAge;
vec4 impression(float d,vec2 p){
  if(d>0.)discard;
  float x=abs(p.x), y=abs(fract(.4*p.y+.5)-.5)*2.;
  float diamond=abs(x+1.38*y-1.26);
  float cut=sin(p.y*3.5+2.4*x)*cos(6.*x-3.5*p.y);
  float seam=1.-smoothstep(.015,.061,diamond);
  float gold=1.-smoothstep(.018,.065,abs(d+.11));
  float core=exp(-x*3.)+exp(d*6.);
  vec3 lacquer=mix(vec3(.21,.003,.066),vec3(1.4,.024,.17),.61+.37*cut);
  vec3 lit=vec3(1.42,.66,.27)*(gold+.44*seam+core+.24*exp(-15.*hitAge));
  return vec4(lacquer+lit,.94*(1.-smoothstep(.044,.29,hitAge)));
}`
