// The advancing crest has displaced world vertices, a refracting skin and
// a broken foam line. The return stroke sends a second crest through it.
import * as T from 'three'
import { wash } from '../lunarch/sumi.js'
import { s } from './moves.js'

const vertex = /*glsl*/ `
uniform vec4 flood;
uniform vec3 centre;
uniform vec4 bearing;
uniform sampler2D atlas;
varying vec2 st;
varying vec3 point;
varying float lip;
varying vec3 crestNormal;
float swellHeight(vec2 p, out vec2 offsets, out float crest){
  float seconds=flood.x;
  vec2 pull=texture2D(atlas,p*.137-vec2(seconds*.04,.0)).ba-.5;
  float swell=texture2D(atlas,p*.086+pull*.11).r;
  // Receding tongue of water under the rising lip. The second wake
  // throws the film back across the cut instead of repeating the first.
  vec2 ahead=bearing.xy;
  vec2 crosswise=vec2(-ahead.y,ahead.x);
  vec2 q=vec2(dot(p,ahead),dot(p,crosswise));
  vec2 wake=q+pull*.38+.42*(swell-.5);
  float reach=bearing.z;
  float tear=.46*sin(1.17*q.x+.36*q.y+1.6*swell)+.72*(swell-.5);
  // The displaced film runs much farther along the cut than across it.
  // Eddies trail the two shoulders, and recede as the backwash crosses.
  vec2 tongue=vec2(wake.x,wake.y-.12*q.x-.36*tear);
  float firstD=length(tongue*vec2(.86,1.43))-.28*q.x*reach;
  float backD=length(wake*vec2(1.53,.96))-.28*q.y;
  float trough=.37*sin(1.61*q.x-2.74*seconds+q.y*.39)+.42*(swell-.5);
  float front=flood.z-firstD+tear*reach+trough*reach;
  float echo=flood.w-backD-tear*.77-trough;
  float first=exp(-4.7*abs(front-.17));
  float second=exp(-3.3*abs(echo-.34))*smoothstep(.0,1.3,flood.w);
  crest=(first+second)*smoothstep(.26,.81,swell+.23*trough);
  float chop=.026*sin(8.*front+pull.x*5.)+.021*cos(7.*echo+pull.y*3.);
  float h=.044+crest*.33+chop*smoothstep(-.1,1.,front)+swell*.032;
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
uniform vec4 bearing;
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
  float fold=max(st.x,st.y-2.*(1.-smoothstep(.01,1.,flood.w)))+.63*(seam.r-.5)+.37*(fleck.y-.5);
  float mask=smoothstep(-.11,.36,fold);
  if(mask<=0.)discard;
  vec3 n=normalize(crestNormal+vec3(current.x,.09,current.y)*.41);
  vec3 view=normalize(cameraPosition-point+1e-5);
  vec3 refl=reflect(-view,n);
  float grazing=pow(max(.0001,1.-clamp(dot(view,n),.0,1.)),3.);
  vec2 lens=gl_FragCoord.xy/max(resolution,vec2(1.))+.042*n.xz+.013*current;
  vec3 depth=texture2D(plate,clamp(lens,.002,.998)).rgb;
  float light=texture2D(atlas,refl.xz*.27+current*.08).r;
  vec3 sky=mix(vec3(.007,.028,.148),vec3(.036,.51,.91),light*light);
  vec3 col=depth*vec3(.045,.23,.32)+sky*(.47+.73*grazing);
  float spec=pow(max(.0001,dot(refl,normalize(vec3(.26,.46,-.73)))),44.);
  float broken=seam.g*.59+fleck.r*.41;
  float lace=1.-smoothstep(.0,.067,abs(broken-.57));
  float foam=smoothstep(.41,.78,lip*.53+broken*.59)*(.18+.82*lace);
  foam+=smoothstep(.5,.79,broken)*(1.-smoothstep(.09,.66,fold));
  vec2 axis=vec2(dot(p,bearing.xy),dot(p,vec2(-bearing.y,bearing.x)));
  float run=abs(axis.y+.3*(seam.x-.5)+.11*(fleck.r-.5));
  float pull=exp(-run*1.43)*(.35+seam.r+.52*lace);
  float rift=exp(-run*14.)*(.27+.68*fleck.g);
  float washout=smoothstep(.11,.64,broken)*smoothstep(.0,1.,fold);
  col=mix(col,col*vec3(.43,.68,.99),washout);
  col+=vec3(.081,.49,1.27)*(.19*lace+lip*.16);
  col+=vec3(.0,.83,1.12)*(.68*pull+1.83*rift)*bearing.w;
  col+=vec3(.92,1.33,1.74)*(spec*.82+foam);
  float margin=max(abs(p.x),abs(p.y))/max(.01,flood.y);
  mask*=1.-smoothstep(.81,.99,margin);
  mask*=smoothstep(.18,.63,broken+.21*lace+.35*pull+.11*fold);
  float coverage=opacity*mask*(.51+.42*foam+.23*grazing+pull*.39);
  if(bearing.z>.8){
    // The return draws the film into the incision. Break the outside
    // into small pools instead of fading a single disc on the paving.
    float drain=smoothstep(.49,1.26,t);
    float channel=exp(-run*(.71+drain))*smoothstep(-5.,-1.6,axis.x);
    float brokenEdge=smoothstep(.26,.69,broken+.16*lace+.16*lip-.31*drain);
    col*=vec3(.52,.61,.87);
    col+=vec3(.012,.83,1.34)*channel*(.36+.87*lace+.69*rift);
    coverage*=mix(.18+.71*brokenEdge,1.,channel)*smoothstep(.022,.16,room());
    paint(col,coverage,.009);
  }else paint(col,coverage,.086);
}`
export function surf(root, pipe) {
  const flood = { value: new T.Vector4() },
    centre = { value: new T.Vector3() },
    bearing = { value: new T.Vector4() },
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
    { flood, centre, bearing, opacity, plate: pipe.sceneColor },
    vertex,
  )
  mesh.material.side = T.BackSide
  return {
    clear() {
      mesh.visible = false
    },
    update(id, f, at, forward, side) {
      const major = id === 'r'
      const t = f - (major ? 208 : 229)
      if (t <= 0) return
      const max = major ? 6.37 : 4.49
      const alpha = s(0, 5, t) * (1 - s(major ? 45 : 21, major ? 84 : 41, t))
      if (alpha < 0.003) return
      flood.value.set(
        t / 60,
        max * 1.72,
        max * (1 - (1 - Math.min(1, t / (major ? 62 : 17))) ** 2),
        major ? max * 0.78 * s(36, 63, t) : 0,
      )
      const lead = major ? -0.09 : 1.34
      bearing.value.set(
        forward.x * Math.cos(lead) + side.x * Math.sin(lead),
        forward.z * Math.cos(lead) + side.z * Math.sin(lead),
        major ? 1 : 0.51,
        major ? 1 - s(35, 87, t) : 1 - s(4, 25, t),
      )
      centre.value.set(at.x, at.y - 1.03, at.z)
      opacity.value = alpha * (major ? 1 : 0.7)
      mesh.visible = true
    },
  }
}
