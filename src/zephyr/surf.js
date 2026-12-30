// The advancing crest has displaced world vertices, a refracting skin and
// a broken foam line. The return stroke sends a second crest through it.
import * as T from 'three'
import { wash } from '../lunarch/sumi.js'
import { s } from './moves.js'

const vertex = /*glsl*/ `
uniform vec4 flood;
uniform vec3 centre;
uniform sampler2D atlas;
varying vec2 st;
varying vec3 point;
varying float lip;
varying vec3 crestNormal;
float swellHeight(vec2 p, out vec2 offsets, out float crest){
  float seconds=flood.x;
  vec2 pull=texture2D(atlas,p*.137-vec2(seconds*.04,.0)).ba-.5;
  float swell=texture2D(atlas,p*.086+pull*.11).r;
  float d=length((p+pull*.51)*vec2(.91,1.09))+.57*(swell-.5);
  float front=flood.z-d;
  float echo=flood.w-d;
  float first=exp(-4.7*abs(front-.17));
  float second=exp(-3.3*abs(echo-.34))*smoothstep(.0,1.3,flood.w);
  crest=(first+second)*(.42+swell);
  float chop=.026*sin(8.*front+pull.x*5.)+.021*cos(7.*echo+pull.y*3.);
  float h=.044+crest*.21+chop*smoothstep(-.1,1.,front)+swell*.032;
  offsets=vec2(front,echo);
  return h;
}
void main(){
  vec2 p=position.xy*flood.y;
  vec2 unused;
  float crest;
  float h=swellHeight(p,st,lip);
  float dx=swellHeight(p+vec2(.08,0.),unused,crest)-swellHeight(p-vec2(.08,0.),unused,crest);
  float dz=swellHeight(p+vec2(0.,.08),unused,crest)-swellHeight(p-vec2(0.,.08),unused,crest);
  crestNormal=normalize(vec3(-dx,.16,-dz));
  point=vec3(p.x,h,p.y)+centre;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
}`
const fragment = /*glsl*/ `
uniform vec4 flood;
uniform float opacity;
uniform sampler2D plate;
varying vec3 point;
varying float lip;
varying vec3 crestNormal;
void main(){
  vec2 p=point.xz;
  float t=flood.x;
  vec2 current=texture2D(atlas,p*.13+vec2(-t*.06,t*.09)).ba-.5;
  vec2 seam=texture2D(atlas,vec2(p.x*.26,p.y*.53)+current*.21+t*.08).rg;
  vec2 fleck=texture2D(atlas,p*1.32+seam*.37-t*.15).rg;
  float fold=st.x+.26*(seam.r-.5)+.19*(fleck.y-.5);
  float mask=smoothstep(-.11,.36,fold);
  if(mask<=0.)discard;
  vec3 n=normalize(crestNormal+vec3(current.x,.09,current.y)*.41);
  vec3 view=normalize(cameraPosition-point);
  vec3 refl=reflect(-view,n);
  float grazing=pow(1.-clamp(dot(view,n),.0,1.),3.);
  vec2 lens=gl_FragCoord.xy/max(resolution,vec2(1.))+.042*n.xz+.013*current;
  vec3 depth=texture2D(plate,clamp(lens,.002,.998)).rgb;
  float light=texture2D(atlas,refl.xz*.27+current*.08).r;
  vec3 sky=mix(vec3(.007,.028,.148),vec3(.036,.51,.91),light*light);
  vec3 col=depth*vec3(.045,.23,.32)+sky*(.47+.73*grazing);
  float spec=pow(max(.0,dot(refl,normalize(vec3(.26,.46,-.73)))),44.);
  float broken=seam.g*.59+fleck.r*.41;
  float lace=1.-smoothstep(.0,.067,abs(broken-.57));
  float foam=smoothstep(.45,.9,lip*.41+broken*.74)*(.31+.69*lace);
  foam+=smoothstep(.47,.74,broken)*(1.-smoothstep(.11,.45,fold));
  col+=vec3(.17,.74,1.41)*(.21*lace+lip*.21);
  col+=vec3(1.2,1.83,2.12)*(spec*.82+foam);
  paint(col,opacity*mask*(.54+.43*foam+.19*grazing),.086);
}`
export function surf(root, pipe) {
  const flood = { value: new T.Vector4() },
    centre = { value: new T.Vector3() },
    opacity = { value: 0 }
  const n = pipe.touch ? 60 : 112
  const mesh = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Spill from the mirrored sky',
    42,
    new T.PlaneGeometry(2, 2, n, n),
    fragment,
    { flood, centre, opacity, plate: pipe.sceneColor },
    vertex,
  )
  mesh.material.side = T.BackSide
  return {
    clear() {
      mesh.visible = false
    },
    update(id, f, at) {
      const major = id === 'r'
      const t = f - (major ? 208 : id === 'e' ? 104 : 62)
      if (t <= 0) return
      const max = major ? 6.37 : id === 'e' ? 3.32 : 2.73
      const alpha = s(0, 5, t) * (1 - s(major ? 56 : 17, major ? 94 : 34, t))
      if (alpha < 0.003) return
      flood.value.set(
        t / 60,
        max * 1.41,
        max * (1 - (1 - s(0, major ? 58 : 28, t)) ** 2),
        major ? max * 1.02 * s(36, 70, t) : 0,
      )
      centre.value.set(at.x, at.y - 1.03, at.z)
      opacity.value = alpha * (major ? 1 : 0.7)
      mesh.visible = true
    },
  }
}
