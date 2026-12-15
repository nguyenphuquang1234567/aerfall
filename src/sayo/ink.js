import { nightForms, nightVertex, nightPigment } from './night-ink'
import { knotForms, knotVertex, knotPigment } from './knot'
import { forms, vertexDetails, pigments } from './omens'
import * as T from 'three'
import { surface, TAU } from '../mesh'
import { brocade, advection } from '../rift/lacquer'
const { sin, cos, abs, max, PI } = Math
// Span runs along X. The leading edge leads the wrist and the primaries
// lag behind it by a quarter wingbeat.
function raven(u, v) {
  const x = 2 * u - 1,
    s = abs(x),
    tail = max(0, 1 - 8 * s),
    w = sin(PI * s) ** 0.54
  const barb = (0.27 + 0.46 * s) * w * (1 - 0.27 * abs(sin(PI * s * 12)))
  const front = 0.16 + 0.29 * sin(s * PI) - 0.29 * s ** 3
  return [
    x * (1 + 0.11 * v),
    0.22 * w - 0.18 * s ** 2 + 0.13 * sin(v * PI),
    front - 0.09 - v * barb - 0.21 * v + tail * (0.52 - 1.17 * v),
  ]
}
function feather(u, v) {
  const x = v * 2 - 1,
    w = sin(PI * u) ** 0.63
  return [x * w * (0.211 - 0.079 * u) + 0.09 * u * u, u, 0.17 * w - 0.054 * w * abs(x) + 0.19 * u ** 3]
}
function sweep(u, v) {
  const t = (u - 0.5) * 3.81,
    h = sin(u * PI) ** 0.69
  const r = 1 - h * (1 - v) * (0.26 + 0.057 * sin(u * 7.9)) + 0.023 * sin(u * 28) * h * (1 - v)
  return [r * sin(t), h * (0.46 * sin(PI * v) - 0.32) + 0.17 * cos(t * 1.26), r * cos(t)]
}
function skein(u, v) {
  const a = v * TAU,
    w = 0.98 - 0.81 * cos(TAU * u)
  return [0.017 * w * cos(a) + 0.046 * sin(u * 19), 0.018 * w * sin(a) + 0.36 * sin(PI * u), u]
}
function splinter(u, v) {
  const a = v * TAU,
    r = sin(u * PI) ** 0.76
  return [r * 0.22 * cos(a), u, 0.082 * r * sin(a) + 0.19 * u * u]
}
function tide(u, v) {
  const a = TAU * u,
    wrinkle = 0.16 * sin(a * 11) + 0.21 * sin(a * 26 + 0.64)
  const r = 1 - 0.067 * v + 0.033 * wrinkle + 0.05 * sin(v * PI)
  return [r * sin(a), v * (0.82 + wrinkle), r * cos(a)]
}
function luna(u, v) {
  const a = 4.64 * (u - 0.5),
    w = sin(u * PI) ** 0.69,
    r = 1 + w * (-0.104 + 0.19 * cos(v * TAU))
  return [cos(a) * r, sin(a) * r, w * 0.095 * sin(TAU * v)]
}
function smoke(u, v) {
  const a = u * TAU,
    r = sin(v * PI) * (0.96 + 0.14 * cos(a * 7 + 6 * v))
  return [r * sin(a), v, r * cos(a)]
}
function curl(u, v) {
  const a = (1.37 * u + 0.12 * v) * TAU,
    r = 0.19 + 0.88 * u + 0.12 * (v - 0.5) * sin(PI * u)
  return [sin(a) * r, u + 0.36 * sin(PI * u) * (v - 0.5), cos(a) * r]
}
const vertex = `
 attribute vec4 paint;uniform float time;
 varying vec3 eye,radial; varying vec2 st; varying vec4 pigment;
 void main(){
  vec3 p=position; radial=vec3(0.);
 ${vertexDetails}
 ${knotVertex}
 ${nightVertex}
  #if KIND==0
   float hinge=.88*sin(time*11.+instanceMatrix[3].y*3.7-uv.y*.67-.9*abs(p.x));
   p.y+=abs(p.x)*sin(hinge);
   p.x*=cos(hinge);
  #elif KIND==1
   p.z+=uv.x*.086*sin(uv.y*3.+time*6.);
  #elif KIND==2
   p.y+=.135*sin(uv.x*17.-time*7.+uv.y*2.);
  #elif KIND==3
   p.y+=.09*sin(uv.x*46.+time*14.)*sin(uv.x*3.14159);
  #elif KIND==5
   p.y*=1.+.28*sin(uv.x*124.+time*14.);
  #elif KIND==7
   p.xz*=.93+.135*sin(p.y*7.+time*4.+p.x*3.);
  #endif
  vec4 q=modelViewMatrix*instanceMatrix*vec4(p,1.);
  eye=-q.xyz; st=uv;pigment=paint;
  gl_Position=projectionMatrix*q;
 }`
const fragment = `
 uniform sampler2D depthMap;
 uniform vec2 stageOffset;
 uniform vec4 prison;
 uniform vec2 size;uniform vec3 heroView;uniform mat4 projectionMatrix;uniform float time;
 varying vec3 eye,radial; varying vec2 st; varying vec4 pigment;
 ${advection}
 float fine(float x,float r){return 1.-smoothstep(r,r+clamp(fwidth(x),.001,.057),abs(x));}
 float line(float x,float r){return 1.-smoothstep(r,r+max(.0001,fwidth(x)),abs(x));}
 void main(){
  vec2 loc=gl_FragCoord.xy/size;
  float depth=10.8/max(.001,180.-179.94*texture2D(depthMap,loc).r);
  float alpha=pigment.a*smoothstep(0.,.12,depth-eye.z)*smoothstep(.5,1.41,eye.z);
  vec2 delta=(loc*2.-1.)*(-heroView.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1])-heroView.xy;
  float hole=smoothstep(.44,1.09,length(delta*vec2(1.,.62)));
  alpha*=mix(.018+.982*hole,1.,smoothstep(.48,1.61,eye.z+heroView.z));
  if(alpha<.002)discard;
  vec3 n=normalize(cross(dFdx(eye),dFdy(eye))+vec3(.00001));
  float fresnel=pow(1.-min(1.,abs(dot(n,normalize(eye)))),2.);
  float shade=.37+.46*abs(dot(n,vec3(-.6,.8,.21)))+.44*fresnel;
  float u=st.x,v=st.y;
  vec3 ink=vec3(.009,.003,.028),ice=vec3(.93,1.49,1.89),coral=vec3(2.41,.14,.083),c=pigment.rgb;
  #if KIND==0
   float quill=abs(u-.5)*2.;
   float seam=line(fract(quill*12.+v*.24)-.5,.043);
   c=mix(ink,vec3(.058,.047,.147),shade*.48)+c*(.049*seam+.22*line(v,.033)+.71*line(quill-.92,.038)*v);
   c+=ice*.13*fresnel;
  #elif KIND==1
   float cuts=sin(112.*u-14.*abs(v-.5));
   alpha*=1.-smoothstep(.26,.51,abs(v-.5))*smoothstep(.34,.97,cuts);
   c*=.21+.36*shade+.11*cuts;
   c+=line(v-.49,.016)*ice*.59+coral*.43*line(u-.81,.018);
  #elif KIND==2
   vec2 dye=flow(vec2(u*.76-time*.52,v*.32),time*.61);
   float t=v+.38*(dye.x-.47)*(1.-v);
   float inkEdge=.5+.5*sin(53.*v+13.*dye.x+11.*u-6.*time);
   c=mix(ink,c,smoothstep(.33,.94,t)*(.42+.46*dye.y+.35*inkEdge));
   c+=vec3(2.44,.74,.26)*line(t-.87,.015)*inkEdge;
   c+=ice*line(t-.965,.021)+coral*.33*line(t-.71,.015)*dye.y;
   alpha*=smoothstep(.01,.31,t+.14*inkEdge)*smoothstep(.04,.22,sin(3.14159*u));
  #elif KIND==3
   c*=shade+.53*line(fract(u*24.-time*4.)-.5,.079);
   c+=ice*.46*line(v-.28,.07);
  #elif KIND==4
   c*=shade; c+=ice*.47*(fresnel+.66*line(u-.713,.043));
  #elif KIND==5
   vec2 dye=flow(vec2(4.*u,.41*v-time*.39),time*.67);
   float t=v-.65*dye.x;
   alpha*=1.-smoothstep(.05,.47,t);
   c=mix(c*.19,ice,.28*dye.y+line(t-.017,.019)*.61)+.32*line(v,.066);
  #elif KIND==6
   float band=abs(v-.5)*2.;
   float filigree=line(band-.53-.12*cos(54.*u),.034);
   c=mix(ink,c,smoothstep(.18,.96,band))*shade+ice*(line(band-.96,.048)+filigree*.59+fresnel*.47);
   c+=coral*line(band-.29,.039);
  #elif KIND==7
   vec2 dye=flow(vec2(1.41*u-time*.26,v-time*.21),time*.47);
   alpha*=smoothstep(.31,.74,dye.x+.079*dye.y)*smoothstep(0.,.26,v)*(1.-smoothstep(.48,1.,v));
   c=mix(ink,c,.17+.33*dye.y);
  ${pigments}
  ${nightPigment}
  ${knotPigment}
 #else
   vec2 dye=flow(vec2(u*2.-time*.66,v*.56),time*.64);
   alpha*=smoothstep(.13,.53,dye.x)*sin(3.14159*v)*sin(3.14159*u);
   c=mix(ink,c,smoothstep(.37,.85,dye.y))+ice*.57*line(v-.83,.03);
  #endif
  gl_FragColor=vec4(clamp(c,vec3(0.),vec3(4.3)),clamp(alpha,0.,1.));
 }`
export function ink(effects, pipe, mobile) {
  const U = {
    time: { value: 0 },
    prison: { value: new T.Vector4() },
    stageOffset: { value: new T.Vector2() },
    cloth: { value: brocade(mobile) },
    heroView: pipe.heroView,
    size: pipe.size,
    depthMap: pipe.depth,
  }
  const pen = new T.Object3D(),
    batches = []
  function batch(kind, name, fn, rows, cols, cap) {
    const geo = surface(rows, cols, fn)
    const attr = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('paint', attr)
    const mat = new T.ShaderMaterial({
      uniforms: U,
      defines: { KIND: kind },
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: kind === 10 ? T.FrontSide : T.DoubleSide,
      forceSinglePass: true,
    })
    const o = new T.InstancedMesh(geo, mat, cap)
    o.name = 'RiftFX.Sayo.' + name
    o.renderOrder =
      kind === 16 || kind === 18 || kind === 20
        ? -1
        : kind === 7
          ? 0
          : kind === 11
            ? 4
            : kind === 10
              ? 3
              : kind === 0 || kind === 4 || kind === 9
                ? 2
                : 1
    o.frustumCulled = false
    o.count = 0
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    batches.push(o)
    effects.add(o)
    return (x, y, z, w, h, d, yaw, tilt, roll, color, alpha) => {
      if (!(alpha > 0.002) || o.count >= cap) return
      pen.position.set(x, y, z)
      pen.rotation.set(tilt, yaw, roll, 'YXZ')
      pen.scale.set(w, h, d)
      pen.updateMatrix()
      attr.setXYZW(o.count, ...color, alpha)
      o.setMatrixAt(o.count++, pen.matrix)
    }
  }
  return {
    ...forms(batch),
    ...knotForms(batch, mobile),
    ...nightForms(batch, mobile),
    bird: batch(0, 'Nightjar', raven, 48, 5, 109),
    plume: batch(1, 'Flight feather', feather, 12, 5, 196),
    arc: batch(2, 'Lacquer stroke', sweep, 54, 9, 35),
    silk: batch(3, 'Red thread', skein, 45, 6, 36),
    chip: batch(4, 'Slate', splinter, 6, 6, 216),
    crest: batch(5, 'Water', tide, 136, 8, 8),
    moon: batch(6, 'Moon halves', luna, 59, 14, 21),
    haze: batch(7, 'Ink wash', smoke, 20, 9, 44),
    coil: batch(8, 'Undertow', curl, 71, 8, 22),
    begin(t, f) {
      U.stageOffset.value.set(f.ox, f.oz)
      const a = f.cast
      if (a?.id === 'wire') {
        const c = cos(a.yaw),
          s = sin(a.yaw)
        U.prison.value.set(c, -s, c * a.x - s * a.z, a.t < 2.35 ? 1 : 2)
      } else U.prison.value.w = 0
      U.time.value = t
      for (const b of batches) b.count = 0
    },
    end() {
      for (const b of batches) {
        b.visible = b.count > 0
        if (b.visible) b.instanceMatrix.needsUpdate = b.geometry.attributes.paint.needsUpdate = true
      }
    },
  }
}
