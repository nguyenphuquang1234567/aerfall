import * as T from 'three'

// All surfaces live in the second scene. z is positive eye distance and
// 10.8 = near * far for Aerfall's 0.06–180 m camera.
const vertexShader = `
attribute vec3 ink;
varying vec3 data;
varying vec2 st;
varying float z;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  z=-p.z;
  data=ink;
  st=uv;
}`
const shared = `
uniform sampler2D sceneZ, painting;
uniform vec2 size;
uniform float opacity,phase;
varying vec3 data;
varying vec2 st;
varying float z;
const vec3 soot=vec3(.016,.009,.031), red=vec3(.95,.043,.012), gold=vec3(1.,.48,.065);
const vec3 ivory=vec3(1.,.86,.58), hot=vec3(3.7,2.19,.72);
float gap(){
  float d=texture2D(sceneZ,gl_FragCoord.xy/size).r;
  return 10.8/max(.0001,180.-179.94*d)-z;
}
float line(float dist,float w){
  return 1.-smoothstep(w,w+max(.001,fwidth(dist)),abs(dist));
}
float grain(vec2 uv){
  vec3 p=fract(vec3(uv.xyx)*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
void coat(vec3 col,float alpha){
  float d=gap();
  if(d<0.)discard;
  float edge=1.-smoothstep(0.,.11,d);
  gl_FragColor=vec4(col+hot*edge*.22,clamp(opacity*alpha*smoothstep(.0,.046,d),0.,1.));
}`
// Dark leading brush, a broad lacquer stroke, two thin steel lines, and
// interrupted metallic flakes. Both the hue and the weight follow the hand.
export const stroke = `
void main(){
  float u=st.x,v=st.y;
  float n=grain(floor(st*vec2(68.,113.)));
  float strand=grain(floor(st*vec2(6.,124.)));
  float filaments=.65*sin(12.*u+7.*v)+.35*sin(29.*u-14.*v);
  float cut=v+.068*u*filaments+.073*u*strand;
  float tip=line(cut-.882,.043*(1.-u));
  float body=smoothstep(.04,.7,cut);
  float goldleaf=step(.74,n)*step(.62,strand);
  vec3 lacquer=mix(red,ivory,step(.5,data.y));
  vec3 c=mix(soot, mix(vec3(.44,.009,.011),vec3(.81,.40,.11),data.y),body);
  c=mix(c,lacquer,smoothstep(.33,.73,cut)+.09*strand);
  c=mix(c,soot,.78*line(cut-.715,.017));
  c+=goldleaf*gold+hot*(tip+.55*line(cut-.985,.005)+.31*line(cut-.46,.008));
  float torn=smoothstep(.02,.18,cut+.14*strand-.24*u)*(1.-smoothstep(.98,1.02,cut));
  coat(c,(.60+.4*body)*data.x*torn*(1.-smoothstep(.15,.99,u+.15*strand)));
}`
// UVs are continuous across the six leaves and their twelve separated
// halves. data.x is distance from the hinge, y from the cut, z is facet light.
export const screen = `
void main(){
  vec3 c=texture2D(painting,st).rgb*data.z;
  float frame=min(min(data.x,1.-data.x)*.425,min(st.y,1.-st.y));
  c=mix(soot,c,smoothstep(.012,.015,frame));
  c+=gold*(line(frame-.004,.0017)+line(frame-.023,.0013));
  float flare=max(0.,1.-abs(st.x-phase)*7.);
  float split=1.-smoothstep(.0,.011,abs(data.y));
  float hit=smoothstep(.99,1.07,phase);
  c+=vec3(.85,.56,.17)*flare*flare+hot*split*hit;
  c+=hot*.23*hit*(1.-smoothstep(1.14,1.25,phase))*smoothstep(.0,.55,c.g);
  coat(c,1.);
}`
export const fan = `
void main(){
  float v=st.y, edge=min(data.x,1.-data.x);
  vec2 uv=vec2(st.x,.03+.54*st.y);
  vec3 c=texture2D(painting,uv).rgb;
  c=mix(red*.57+soot,c,.78)*data.z;
  c=mix(soot,c,smoothstep(.21,.23,v)*smoothstep(.015,.053,edge));
  c=mix(c,red,.64*line(v-.871,.044));
  c+=hot*(.52*line(v-.953,.016)+.27*line(edge,.013)+.28*line(v-.27,.009));
  coat(c,smoothstep(.01,.21,v)*(.51+.49*v));
}`
export const shears = `
void main(){
  float u=st.x,v=st.y;
  float knot=abs(fract(u*5.)-.5);
  float vein=line(v-.35-.53*knot,.021);
  vec3 c=mix(soot,red,smoothstep(.16,.86,v)*.67);
  c+=gold*vein+ivory*line(v-.79,.08)+hot*line(v-.935,.034);
  c*=data.z;
  coat(c,smoothstep(.01,.22,u));
}`
export const solid = `void main(){coat(data,1.);}`

export function surface(parent, pipe, map, name, count, fragment, order = 5) {
  const geometry = new T.BufferGeometry(),
    mat = new T.ShaderMaterial({
      uniforms: {
        sceneZ: pipe.depth,
        size: pipe.size,
        painting: { value: map },
        opacity: { value: 1 },
        phase: { value: 0 },
      },
      vertexShader,
      fragmentShader: shared + fragment,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      forceSinglePass: true,
    })
  function attr(key, n) {
    const a = new T.BufferAttribute(new Float32Array(count * n), n).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(key, a)
    return a
  }
  const xyz = attr('position', 3),
    uv = attr('uv', 2),
    ink = attr('ink', 3)
  const obj = new T.Mesh(geometry, mat)
  obj.name = 'Kasane • ' + name
  obj.renderOrder = order
  obj.frustumCulled = false
  obj.visible = false
  parent.add(obj)
  let length = 0
  return {
    obj,
    begin() {
      length = 0
      obj.visible = false
    },
    at(x, y, z, u, v, r, g, b) {
      xyz.setXYZ(length, x, y, z)
      uv.setXY(length, u, v)
      ink.setXYZ(length++, r, g, b)
    },
    vertex(p, u, v, r, g, b) {
      this.at(p.x, p.y, p.z, u, v, r, g, b)
    },
    end(alpha = 1, phase = 0) {
      if (!length || alpha < 0.006) return
      geometry.setDrawRange(0, length)
      mat.uniforms.opacity.value = alpha
      mat.uniforms.phase.value = phase
      xyz.needsUpdate = uv.needsUpdate = ink.needsUpdate = true
      obj.visible = true
    },
    dispose() {
      geometry.dispose()
      mat.dispose()
    },
  }
}
