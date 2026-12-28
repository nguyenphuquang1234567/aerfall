import { Vector4 } from 'three'
import { smooth } from '../combat.js'

// Both passes use the very same cut, in palace metres. X runs across the
// two parallel impacts, then turns lengthwise between the last two strikes.
export function fault() {
  const axis = new Vector4(),
    span = new Vector4(),
    faultLight = new Vector4()
  const uniforms = {
    refugeRadius: { value: 0 },
    faultAxis: { value: axis },
    span: { value: span },
    faultLight: { value: faultLight },
  }
  function update(a, quiet) {
    axis.set(0, 0, 0, 0)
    span.set(0, 0, 0, 0)
    faultLight.set(0, 0, 0, 0)
    uniforms.refugeRadius.value = 0
    if (a?.id !== 'orrery' || !a.fired) return
    const i = a.fired - 1,
      last = i === 5,
      dt = a.t - a.beats[i]
    if (dt < 0 || dt >= (last ? 0.94 : 0.46)) return
    const p = a.marks[i][0],
      q = last ? a.marks[i][1] : p
    uniforms.refugeRadius.value = last ? 0 : p.w
    axis.set((p.x + q.x) / 2, (p.z + q.z) / 2, p.s, p.c)
    span.set(last ? 6.64 : 3.96, last ? 2.53 : 0.91, last ? 0 : p.d, dt)
    const open = smooth(0, last ? 0.149 : 0.086, dt)
    const close = last ? smooth(0.39, 0.89, dt) : smooth(0.113, 0.362, dt)
    const flash = (1 - smooth(0.022, 0.083, dt)) * (quiet ? 0.16 : 1)
    const plume = last
      ? smooth(0, 0.17, dt) * (1 - smooth(0.28, 0.74, dt))
      : smooth(0, 0.077, dt) * (1 - smooth(0.096, 0.275, dt))
    faultLight.set(open * (1 - close), flash, plume, 1 - close)
  }
  return { update, uniforms }
}

// The stone gives at the two tips first. On the last beat those breaks run
// into each other, opening a single chasm under the long axis of the shadow.
export const cut = `
uniform vec4 faultAxis,span,faultLight;
uniform float refugeRadius;
vec2 faultPosition(vec2 pos) {
  vec2 p=pos-faultAxis.xy;
  vec2 q=vec2(dot(p,faultAxis.zw),dot(p,vec2(-faultAxis.w,faultAxis.z)));
  if(span.z>0.)q=(q.y<0.?-q:q)-vec2(0.,span.z);
  return q;
}
float refuge(vec2 q){
  if(span.z==0.)return 1.;
  return smoothstep(-.01,.14,length(vec2(q.x,q.y+2.*span.z))-refugeRadius);
}
float spine(float u){
  return span.z>0. ? 1.02*u*u+.1*sin(8.*u)+.59*faultLight.x : .33*sin(4.*u)+.13*sin(11.*u);
}
float reach(float u){
  float start=span.z>0.?abs(u):abs(abs(u)-.405);
  float hitAt=start*(span.z>0.?.065:.104);
  return smoothstep(hitAt-.012,hitAt+.03,span.w);
}
float aperture(float u){
  float k=max(.0,1.-u*u);
  return span.y*k*(.85+.15*cos(9.*u+.8)+.082*sin(23.*u))*(.04+.96*faultLight.x)*reach(u);
}
`
export const openFloor = `
 if(span.x>0.){
   vec2 q=faultPosition(x);
   float u=q.x/max(.001,span.x);
   float lip=q.y-spine(u);
   float e=aperture(u);
   float chip=grain.g+.28*grain.r-.64;
   float edge=abs(lip+chip*.28)-e*(1.+chip*.29);
   float reachEnd=1.-smoothstep(.91,1.05,abs(u));
   if(edge<0.&&reachEnd>.01&&faultLight.w>.01&&refuge(q)>.1)discard;
   float heat=reachEnd*reach(u)*faultLight.w;
   // Fracture light propagates through existing seams. It runs furthest
   // on the last toll, then cools back into the original joints.
   float range=span.z>0. ? 1.64 : 5.7;
   float outward=abs(edge)/range;
   float front=span.w*(span.z>0.?6.4:3.7);
   float pulse=exp(-2.3*abs(outward-front));
   float run=1.-smoothstep(front-.06,front+.08,outward);
   float web=split+.33*exp(-16.*cell.x);
   rock+=vec3(1.26,.57,2.49)*heat*(.47*run+pulse)*web*(.38+chip)*exp(-2.3*outward);
   rock+=vec3(.118,.043,.38)*heat*exp(-3.*outward)*(.4*run+pulse)*(.09+.67*fleck);
   float rim=exp(-12.*abs(edge))+.39*exp(-1.67*abs(edge));
   float tip=exp(-abs(lip)*2.2)*exp(-3.7*abs(abs(u)-.405));
   float spill=(.13+.87*split)*exp(-.92*abs(edge));
   rock+=vec3(.31,.094,.89)*heat*(rim+spill*1.87)*(.44+fleck);
   rock+=vec3(2.01,1.62,3.14)*heat*(.17*rim+faultLight.y*(rim+tip+spill));
 }
`
