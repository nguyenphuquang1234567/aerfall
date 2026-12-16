import * as T from 'three'
import { mesh } from '../mesh'
import { moves, footprint, memoryRadius, memoryStep, lungeRadius } from './garden'
// Stage coordinates match garden.danger. Only the first impending dial sector
// is hot. A second motif never overwrites a still-active safe lane.
export function stencil(scene) {
  const names = Object.keys(moves)
  const U = {
    origin: { value: new T.Vector2() },
    heading: { value: 0 },
    time: { value: 0 },
    mode: { value: 0 },
    reach: { value: 0 },
    aim: { value: new T.Vector2() },
    beats: { value: new Float32Array(5) },
    points: { value: Array.from({ length: 5 }, () => new T.Vector2()) },
  }
  const obj = mesh(
    new T.CircleGeometry(13.83, 160).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
 varying vec2 p; uniform vec2 origin,aim,points[5];uniform float beats[5],heading,time,reach;uniform int mode;
 float line(float x,float w){return 1.-smoothstep(w,w+max(.012,fwidth(x)),abs(x));}
 vec2 local(vec2 u,float a){return vec2(dot(u,vec2(cos(a),-sin(a))),dot(u,vec2(sin(a),cos(a))));}
 void main(){
 vec2 d=p-origin;float r=length(d),al=atan(d.x,d.y+.00001)-heading;
 float opacity=0.;vec3 outCol=vec3(0.);
 for(int i=0;i<5;i++){
  float b=beats[i],dt=time-b;
  if(b<0.)continue;
  float window=i==0?b:b-beats[i-1];
  float sd=100.,along=r,duration=window,off=.19;
  if(mode==0){
    duration=i==0?1.14:.71;off=1.63;along=0.;
    for(int k=-2;k<=2;k++){
     vec2 q=local(d,(i==0?aim.x:aim.y)+float(k)*.48);
     float lo=max(0.,.47+dt*12.);
     float dist=length(vec2(q.x,q.y-clamp(q.y,lo,19.43)))-.93;
     if(dist<sd){along=q.y;sd=dist;}
    }
  }else if(mode==1){
    vec2 q=local(d,heading);sd=length(vec2(q.x,q.y-clamp(q.y,0.,reach)))-${lungeRadius};along=q.y;
  }else if(mode==2){
    sd=i==0?r-5.3:max(4.36-r,r-10.8);
  }else if(mode==3){
    if(points[i].x>30.)continue;
    sd=length(p-points[i])-${memoryRadius};duration=b-(4.-float(i))*${memoryStep};
  }else if(mode==4){
   if(i==3)sd=5.42-r;
   else sd=min(r-2.12,(.64-abs(cos(2.*(al-float(i)*.785398))))*r*.63);
  }else {
   sd=-1.;duration=6.75;along=r;
  }
  if(dt < -duration||dt>off)continue;
  float u=clamp(1.+dt/duration,0.,1.);
  float fade=smoothstep(-duration,-duration+.11,dt)*(1.-smoothstep(0.,off,dt));
  float inside=1.-smoothstep(-.015,.01,sd);
  float edge=line(sd,.036)+.6*line(sd+.145,.014);
  float stripe=line(fract(abs(sd)-.92*time+.24*along)-.5,.034);
  float pulse=1.-smoothstep(.0,.146,abs(dt));
  float fill=.36+.21*u+.068*stripe+.12*pulse;
  if(mode==3)fill*=.46+.53*smoothstep(.63,.98,u);
  if(mode==5){
    fill=.045+.09*u;
    float clock=abs(fract(al*1.909859+.5)-.5);
    float tip=abs(r-13.5*(1.-u))+.15*clock*r;
    edge=.68*line(tip-.34,.031)*smoothstep(.3,2.7,r);
  }
  float k=fade*clamp(edge+inside*fill,0.,1.);
  vec3 rgb=mix(vec3(.61,.021,.085),vec3(.94,.095,.029),u)+edge*vec3(1.06,.74,.26)+pulse*vec3(.19,.051,.036);
  if(k>opacity){outCol=rgb;opacity=k;}
 }
 if(opacity<.002)discard;
 gl_FragColor=vec4(outCol,opacity);
 }`,
    }),
    scene,
  )
  obj.name = 'Clockrose · threat boundaries'
  return (f, a) => {
    obj.visible = !!a && !a.broken
    if (!obj.visible) return
    obj.position.set(-f.ox, 0.019, -f.oz)
    U.mode.value = names.indexOf(a.id)
    U.time.value = a.t
    U.origin.value.set(a.x, a.z)
    U.heading.value = a.yaw
    U.reach.value = a.reach || 0
    U.aim.value.set(a.aims[0], a.aims[1])
    for (let i = 0; i < 5; i++) {
      U.beats.value[i] = a.beats[i] ?? -1
      const p = footprint(a, i)
      U.points.value[i].set(p?.x ?? 50, p?.z ?? 50)
    }
  }
}
