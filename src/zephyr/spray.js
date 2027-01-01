// Pooled droplets, torn water and mist. The impact mesh supplies launch
// positions and velocities. Blade skims share the same draw.
import * as T from 'three'
import { V, rng } from '../mesh.js'
import { wash } from '../lunarch/sumi.js'
import { s } from './moves.js'

const vert = /*glsl*/ `
attribute vec4 location;
attribute vec4 drift;
attribute vec2 kind;
varying vec2 st;
varying vec3 data;
varying vec3 posVS;
void main(){
 st=position.xy;
 vec3 v=mat3(modelViewMatrix)*drift.xyz;
 vec2 along=normalize(v.xy+vec2(.00001));
 vec2 across=vec2(along.y,-along.x);
 data=vec3(kind,drift.w);
 posVS=(modelViewMatrix*vec4(location.xyz,1.)).xyz;
 posVS.xy+=across*st.x*location.w+along*st.y*(location.w+length(v.xy));
 gl_Position=projectionMatrix*vec4(posVS,1.);
}`
const frag = /*glsl*/ `
varying vec3 data;
varying vec3 posVS;
uniform vec3 heroView;
uniform sampler2D plate;
void main(){
 float r=dot(st,st);
 if(r>1.)discard;
 float k=data.x;
 vec3 col;
 float alpha=data.z;
 if(k<.5){
   // Specks of sun on the spray.
   col=mix(vec3(.23,1.64,2.85),vec3(3.52,3.06,2.17),smoothstep(.77,1.,data.y));
   alpha*=exp(-3.3*r);
 }else if(k<1.5){
   // White spray separates into flecks with a soft mist underneath.
   vec2 uv=st*vec2(.27,.21)+data.y;
   vec2 g=texture2D(atlas,uv).rg;
   float flow=texture2D(atlas,uv*2.49+g*.09).r;
   float n=.73*g.r+.27*flow;
   float fleck=smoothstep(.58,.83,texture2D(atlas,uv*5.81+g*.16).r);
   alpha*=smoothstep(.31,.75,n+.21*(g.g-.5))*(1.-smoothstep(.0,.95,r))*(.056+1.55*fleck);
   col=mix(vec3(.012,.52,1.12),vec3(1.36,1.91,2.19),.47*n+.53*fleck);
 }else if(k<2.5){
   float spec=exp(-36.*length(st-vec2(.18,.49)));
   col=mix(vec3(.005,.21,.72),vec3(.34,1.36,1.93),smoothstep(.38,.79,r));
   col+=vec3(1.62,2.27,2.84)*(spec+smoothstep(.12,.69,st.y)*(1.-abs(st.x)));
   alpha*=(.42+.72*r)*(1.-smoothstep(.74,1.,r));
 }else if(k<3.5){
   // A crest tears into streaks with a denser tip and a ragged tail.
   // Warp the strands across the projected velocity, never along it.
   vec2 uv=vec2(.43*st.y,.28*st.x)+data.y;
   vec2 warp=texture2D(atlas,uv).rg;
   vec2 jet=texture2D(atlas,uv*vec2(1.42,2.33)+.122*warp).rg;
   float tear=jet.g*.71+.29*jet.r+.21*warp.r;
   float head=1.-smoothstep(.04,.86,r+.14*(.43-st.y));
   float mask=smoothstep(.51,.83,tear);
   float fleck=texture2D(atlas,uv*4.8+jet*.18).r;
   col=mix(vec3(.01,.21,.63),vec3(.97,1.51,1.94),mask);
   alpha*=head*mask*smoothstep(.28,.61,fleck+.14*st.y);
 }else if(k<4.5){
   // Thin splashes peel off in the direction of the crest velocity.
   // Refraction stays inside the broken outline. Only the sunward
   // edges go white as the water separates into smaller drops.
   vec2 uv=st*vec2(.44,.28)+data.y;
   vec2 n=texture2D(atlas,uv).rg-.5;
   vec2 fold=texture2D(atlas,uv*2.7+.21*n).rg-.5;
   float lip=r-.37+1.13*n.x+.49*fold.g+.27*(.19-st.y)+.24*abs(st.x);
   float rim=1.-smoothstep(.016,.045+fwidth(lip),abs(lip));
   float glint=smoothstep(-.08,.39,n.y+.67*fold.r+.19*st.y);
   vec2 sampleAt=gl_FragCoord.xy/max(resolution,vec2(1.))+.039*(st+.44*n);
   vec3 glass=texture2D(plate,clamp(sampleAt,.002,.998)).rgb;
   col=vec3(.01,.046,.36)+min(glass,vec3(1.))*vec3(.21,.38,.73);
   col+=vec3(.03,.77,1.62)*exp(-11.*abs(lip))*(.28+.72*glint);
   col+=vec3(1.39,1.92,2.38)*rim*(.08+1.17*glint);
   alpha*=((1.-smoothstep(-.057,.027,lip))*.41+.86*rim)*(1.-smoothstep(.69,1.,r));
 }else{
   // Foamy water overtakes the impact point in short, ragged fans.
   vec2 uv=vec2(st.x*.63,st.y*.32)+data.y;
   vec2 eddy=texture2D(atlas,uv).rg-.5;
   vec2 spray=texture2D(atlas,uv*3.46+.26*eddy).rg-.5;
   float mist=texture2D(atlas,uv*9.2+.31*spray).r-.5;
   float foam=.72*eddy.r+.56*spray.g+.41*mist;
   float lace=exp(-24.*abs(foam-.085));
   float body=smoothstep(-.17,.26,foam+.12*st.y);
   col=mix(vec3(.016,.19,.61),vec3(.61,1.02,1.35),body);
   col+=vec3(.54,.7,.86)*lace*(.39+.71*body);
   alpha*=smoothstep(-.16,.21,foam-.17*r)*(1.-smoothstep(.16,.95,r+.24*eddy.g));
 }
 vec2 delta=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
 alpha*=1.-.82*(1.-smoothstep(.23,.74,length(delta*vec2(1.,.67))))*smoothstep(.0,.27,posVS.z-heroView.z);
 paint(col,alpha,k>.5 && k<1.5?.29:.026);
}`

export function spray(root, pipe) {
  const count = pipe.touch ? 340 : 980
  const geo = new T.InstancedBufferGeometry()
  geo.instanceCount = 0
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  function attr(name, size) {
    const a = new T.InstancedBufferAttribute(new Float32Array(size * count), size)
    geo.setAttribute(name, a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const loc = attr('location', 4),
    vel = attr('drift', 4),
    style = attr('kind', 2)
  const mist = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Spindrift',
    62,
    geo,
    frag,
    { plate: pipe.sceneColor },
    vert,
  )
  const random = rng(178991)
  const seed = Float32Array.from({ length: 4096 }, random)
  const steam = new V(),
    velocity = new V()
  function add(p, v, r, alpha, mode, key) {
    if (geo.instanceCount >= count || alpha <= 0.003) return
    const i = geo.instanceCount++
    loc.setXYZW(i, p.x, p.y, p.z, r)
    vel.setXYZW(i, v.x, v.y, v.z, alpha)
    style.setXY(i, mode, key)
  }
  return {
    add,
    skim(path, axis, alpha, size) {
      const n = pipe.touch ? 19 : 43
      for (let i = 0; i < n; i++) {
        const k = i * 7
        const j = 1 + Math.floor(seed[k] * (path.length - 2))
        const u = j / (path.length - 1)
        velocity.subVectors(path[j + 1], path[j - 1]).normalize()
        steam
          .copy(path[j])
          .addScaledVector(axis[j], size * (0.16 + (seed[k + 1] - 0.61) * (0.21 + 0.39 * u)))
        steam.y += 0.13 * u * (seed[k + 2] - 0.5)
        const fade = alpha * s(0.06, 0.36, u) * (1 - s(0.41, 1, u))
        velocity.multiplyScalar((0.009 + 0.091 * seed[k + 3] ** 2) * size)
        add(steam, velocity, 0.0035 + 0.0075 * seed[k + 4], fade * 0.89, 0, seed[k + 5])
      }
    },
    clear() {
      mist.visible = false
      geo.instanceCount = 0
    },
    draw() {
      mist.visible = geo.instanceCount > 0
      if (mist.visible) loc.needsUpdate = vel.needsUpdate = style.needsUpdate = true
    },
  }
}
