import { printImpact } from './letterpress'
import { pawInk } from './paw'
import { impression, secondPrint } from './impression'
import * as T from 'three'
import { mesh, cos, sin } from '../mesh'
import { pickupRadius } from './duel'
import { rim } from '../rift/duel'
import { clamp } from '../combat'
// Project the current imprint directly on the marble. The outside pages
// invert the signed distance to the crease. A contracting line is the timer.
const fragmentShader = `
${impression}
${pawInk}
${printImpact}
uniform vec4 place,form,bookmarks;
uniform float safe,clock;
varying vec2 p;
float edge(float x,float w){return 1.-smoothstep(w,w+max(.006,fwidth(x)),abs(x));}
void main(){
 vec2 d=p-place.xy;
 float u=dot(d,place.zw),v=dot(d,vec2(-place.w,place.z));
 float r=length(d),k=form.x,w=form.y,inner=form.z,t=form.w;
 float q=(k==1.||k==4.)?abs(u)-w:k==2.?w-abs(u):k==3.?max(inner-r,r-w):r-w;
 bool pressed=k==1.||k==3.||(k==0.&&w>2.2);
 if(hitAge>=0.){
   if(k==0.&&w<2.2){gl_FragColor=imprint(vec2(u,v),w,hitAge);return;}
   if(pressed){
     gl_FragColor=letterpress(q,vec2(u,v),hitAge,k==1.,w);
     return;
   }
   if(k==5.){
     // All targets take the hit at once. The cracks open across the whole
     // floor on this frame, ahead of the three-dimensional ink wave.
     float a=atan(u,v+.00001);
     float f=sin(8.*a+.12*sin(r*2.+10.*a)+r*.121);
     float fracture=edge(f,.018)+.41*edge(f-.13,.015);
     float shine=pow(max(.0,cos(4.*a)),14.);
     float ray=pow(max(.0,cos(19.*a+.36*sin(a*36.))),26.);
     float flash=1.-smoothstep(.012,.156,hitAge);
     vec3 ground=vec3(.009,.003,.046);
     ground+=vec3(.16,.021,.31)*(.31+.49*shine+.29*cos(14.*a+r*.53));
     ground+=vec3(1.82,.64,.12)*(.34*fracture+.16*shine);
     ground+=flash*vec3(.44,.91,1.38)*(ray+.83*shine+.44*fracture);
     gl_FragColor=vec4(ground,.96*(1.-smoothstep(.16,.29,hitAge)));
     return;
   }
   gl_FragColor=impression(q,vec2(u,v));
   return;
 }
 float extent=k==2.?8.:k==3.?.5*(w-inner):w;
 float thick=edge(q,.059);
 float inset=edge(q+.154,.017);
 float ink=1.-smoothstep(-.014,.035,q);
 float moving=edge(q+(1.-t)*extent,.046);
 float hatching=smoothstep(.72,.96,sin((u+v)*9.2+clock*4.));
 float dash=smoothstep(.25,.55,sin((k==0.||k==3.?atan(d.y,d.x+.0001)*36.:v*3.9)-clock*4.));
 float chevron=edge(sin(3.17*(v-.52*abs(u))-4.*clock),.1);
 float hatch=k==1.||k==4.?.38*chevron+.11*hatching:.29*hatching;
 if(pressed){
   // One stationary contour. Urgency builds through the colour of
   // the footprint, without another wave moving across the floor.
   moving=0.;inset=0.;
   hatch=k==1.?.19*chevron:0.;
 }
 float inked=pressed?smoothstep(.47,1.,t):step(q+(1.-t)*extent,0.);
 vec3 color=vec3(.94,.056,.065)*(.61+.48*inked+.45*t+hatch);
 float alpha=ink*(.35+.21*t+.062*hatch)+.69*thick+.5*inset+.31*moving;
 color+=vec3(1.96,.81,.37)*(thick+.58*inset*dash+.73*moving);
 if(k==2.&&q>0.){
    color+=vec3(.13,.86,.61)*edge(q-.23,.05);
    alpha+=.85*edge(q-.23,.044);
 }
 if(k==0.&&w<2.2){
   float printMask=1.-smoothstep(-.028,.021,pawDistance(vec2(u,v)));
   color+=vec3(1.,.46,.21)*printMask;alpha+=.51*printMask;
   // A small contact shadow gathers under the incoming feet.
   float shade=smoothstep(.87,1.,t)*exp(-r*r*4.3);
   color*=1.-.91*shade;alpha+=.39*shade;
 }
 if(k==5.){
   float beacon=min(distance(p,bookmarks.xy),distance(p,bookmarks.zw));
   color*=.7;alpha*=.74;
   if(safe>.5){alpha*=.32;}
   else if(beacon<${pickupRadius}+.16){
    float ring=edge(beacon-${pickupRadius},.073)+edge(beacon-1.31,.024);
    color=vec3(.03,1.25,.82)+vec3(1.23,1.28,1.16)*ring;
    alpha=.49+.45*ring+.1*sin(clock*5.-beacon*7.);
   }
 }
 gl_FragColor=vec4(color,min(1.,alpha)*smoothstep(0.,.08,t));
}`
export function marks(scene) {
  const U = {
    hitAge: { value: -1 },
    place: { value: new T.Vector4() },
    form: { value: new T.Vector4() },
    bookmarks: { value: new T.Vector4() },
    safe: { value: 0 },
    clock: { value: 0 },
  }
  const label = mesh(
    new T.CircleGeometry(rim, 148).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      vertexShader:
        'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader,
    }),
    scene,
  )
  label.name = 'Folio · projected warning'
  const hit = secondPrint(scene, label)
  function place(obj, f, a, m) {
    obj.position.set(-f.ox, 0.014, -f.oz)
    const uniforms = obj.material.uniforms
    uniforms.place.value.set(m.x, m.z, cos(m.yaw), -sin(m.yaw))
    uniforms.form.value.set(m.shape, m.w, m.inner, clamp((a.t - m.start) / a.lead))
  }
  return (f, a) => {
    const m = a?.extra ? null : a?.marks[a.fired]
    const prev = a && !a.extra && a.id !== 'whale' && a.marks[a.fired - 1]
    hit.visible = !!prev && a.t - prev.at < (a.id === 'hare' ? 0.61 : 0.29)
    if (hit.visible) {
      place(hit, f, a, prev)
      hit.material.uniforms.hitAge.value = a.t - prev.at
    }
    label.visible = !!m
    if (!m) return
    place(label, f, a, m)
    U.clock.value = f.clock
    U.safe.value = +a.saved
    if (a.spots.length) U.bookmarks.value.set(a.spots[0].x, a.spots[0].z, a.spots[1].x, a.spots[1].z)
  }
}
