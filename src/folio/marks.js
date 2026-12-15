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
uniform vec4 place,form,bookmarks;
uniform float safe,clock;
varying vec2 p;
float edge(float x,float w){return 1.-smoothstep(w,w+max(.006,fwidth(x)),abs(x));}
void main(){
 vec2 d=p-place.xy;
 float u=dot(d,place.zw),v=dot(d,vec2(-place.w,place.z));
 float r=length(d),k=form.x,w=form.y,inner=form.z,t=form.w;
 float q=(k==1.||k==4.)?abs(u)-w:k==2.?w-abs(u):k==3.?max(inner-r,r-w):r-w;
 if(hitAge>=0.){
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
 float inked=step(q+(1.-t)*extent,0.);
 vec3 color=vec3(.94,.056,.065)*(.61+.48*inked+.45*t+hatch);
 float alpha=ink*(.35+.21*t+.062*hatch)+.69*thick+.5*inset+.31*moving;
 color+=vec3(1.96,.81,.37)*(thick+.58*inset*dash+.73*moving);
 if(k==2.&&q>0.){
    color+=vec3(.13,.86,.61)*edge(q-.23,.05);
    alpha+=.85*edge(q-.23,.044);
 }
 if(k==0.&&w<2.2){
   vec2 paw=vec2(abs(u),v);
   float toe=min(length(paw-vec2(.225,-.365)),length(paw-vec2(.535,-.11)))-.151;
   float pad=length((paw-vec2(0.,.244))*vec2(.74,1.))-.32;
   float printMask=1.-smoothstep(-.028,.021,min(pad,toe));
   color+=vec3(1.,.46,.21)*printMask;alpha+=.51*printMask;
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
  function place(obj, f, m) {
    obj.position.set(-f.ox, 0.014, -f.oz)
    const uniforms = obj.material.uniforms
    uniforms.place.value.set(m.x, m.z, cos(m.yaw), -sin(m.yaw))
    uniforms.form.value.set(m.shape, m.w, m.inner, clamp((f.cast.t - m.start) / f.cast.lead))
  }
  return (f) => {
    const a = f.cast,
      m = a?.extra ? null : a?.marks[a.fired]
    const prev = a && !a.extra && a.id !== 'whale' && a.marks[a.fired - 1]
    hit.visible = !!prev && a.t - prev.at < 0.29
    if (hit.visible) {
      place(hit, f, prev)
      hit.material.uniforms.hitAge.value = a.t - prev.at
    }
    label.visible = !!m
    if (!m) return
    place(label, f, m)
    U.clock.value = f.clock
    U.safe.value = +a.saved
    if (a.spots.length) U.bookmarks.value.set(a.spots[0].x, a.spots[0].z, a.spots[1].x, a.spots[1].z)
  }
}
