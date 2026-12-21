import { batch } from '../vela/cloth.js'
export const ink = [0.004, 0.008, 0.045],
  indigo = [0.022, 0.035, 0.22],
  blue = [0.035, 0.21, 0.87],
  ice = [0.06, 1.14, 2.15],
  frost = [0.62, 1.83, 2.58],
  white = [3.11, 4.1, 4.9],
  bronze = [0.42, 0.091, 0.012],
  gold = [1.74, 0.77, 0.096],
  sun = [3.61, 2.31, 0.64]
const shader = `
uniform sampler2D atlas,sceneZ;
uniform vec2 size;
uniform float clock;
uniform vec3 heroView;
varying vec4 dye;
varying vec2 st;
varying float z;
varying vec3 viewPoint;
float fine(float v,float w) {return 1.-smoothstep(w,w+max(.0001,fwidth(v)),abs(v));}
void main(){
 float z0=texture2D(sceneZ,gl_FragCoord.xy/max(vec2(1.),size)).r;
 float d=10.8/max(.0001,180.-179.94*z0)-z;
 if(d<0.)discard;
 vec3 c=dye.rgb;
 float a=dye.a;
 #ifdef BELL
  // Panel relief. The same UVs stay on each curved segment after fracture.
  float u=fract(st.x), v=st.y, x=abs(2.*u-1.);
  vec3 n=normalize(cross(dFdx(viewPoint),dFdy(viewPoint))+vec3(.00001));
  vec3 eye=normalize(-viewPoint+vec3(.00001));
  float light=clamp(.25+dot(n,vec3(-.54,.76,.36)),0.,1.);
  float lobe=dot(reflect(-eye,n),vec3(.52,.71,.47));
  float glint=smoothstep(.89,.97,lobe);
  float edge=1.-abs(dot(eye,n));
  float facet=abs(2.*fract(st.x*.5+.25)-1.);
  float arc=abs(v-.431)+.28*x;
  float gem=abs(v-.431)+.194*x;
  float arch=abs(v-.45)+.095*x*x+.116*x;
  float braid=abs(fract(st.x*3.)-.5);
  float rim=max(max(fine(v-.129,.019),fine(v-.776,.018)),max(fine(v-.871,.024),fine(v-.044,.023)));
  float band=max(rim,max(fine(v-.204,.007),fine(v-.732,.009)));
  float filigree=max(fine(arc-.235,.005),fine(arch-.25,.006));
  filigree=max(filigree,max(fine(x-.926,.008),fine(gem-.124,.018)));
  filigree=max(filigree,max(fine(abs(v-.166)-braid*.062,.006),fine(abs(v-.82)-braid*.062,.006)));
  vec3 enamel=mix(vec3(.002,.005,.027),vec3(.019,.052,.2),.18+light*.48+glint*.33);
  enamel*=.57+.63*smoothstep(.01,.49,facet)+.26*step(.5,u);
  vec3 metal=mix(vec3(.096,.015,.005),vec3(1.46,.634,.099),.27+.42*light+.28*facet+.18*glint);
  metal+=vec3(.8,.62,.36)*(glint+.58*fine(x-.889,.029)+.6*fine(v-.137,.004));
  c=mix(enamel,metal,clamp(max(band,filigree),0.,1.));
  float core=1.-smoothstep(.077,.095,gem);
  float cracks=smoothstep(2.29,2.575,clock)*(fine(arc-.206,.006)+fine(v-.229,.006)+fine(x-.979,.036));
  c=mix(c,vec3(.037,.85,1.97)*(.68+1.22*step(u,.5)+.65*sin(v*56.)),core);
  c+=vec3(.16,1.03,1.88)*(cracks+.4*fine(gem-.046,.016));
  c+=vec3(.05,.19,.39)*edge*edge;
  c+=vec3(1.29,.87,.36)*(exp(-abs(clock-1.374)*28.)+1.24*exp(-abs(clock-2.575)*23.));
  if(!gl_FrontFacing)c=mix(c,vec3(.052,.32,.72),.55);
  a*=smoothstep(0.,.067,d);
 #elif defined(PLUME)
  // Each feather has a folded vane, midnight inset, gilt spine and cut tips.
  float v=st.y, u=st.x, x=abs(2.*v-1.);
  float bar=fract(u*13.-x*1.97);
  float metal=max(fine(x-.913,.013),fine(x-.02,.007));
  float notch=smoothstep(.12,.67,u)*smoothstep(.67,.98,x)*fine(bar-.68,.042);
  c*=.24+.37*step(.5,v)+.13*bar+.21*u;
  c+=vec3(.023,.114,.32)*smoothstep(.32,.97,u);
  c=mix(c,vec3(1.04,.531,.118),metal*.77);
  c+=vec3(.29,.71,.86)*fine(u-.58-.161*x,.011);
  c+=vec3(.52,.93,1.21)*smoothstep(.84,.99,u);
  c*=.91-.51*smoothstep(.15,.88,x);
  c=mix(c,vec3(.053,.007,.021)+vec3(1.94,.81,.115)*clamp(c.b*.76+.11*bar,0.,1.)+c*.24,smoothstep(3.956,4.18,clock));
  a*=(1.-notch)*smoothstep(0.,.035,d);
 #elif defined(WIND)
  // Keep the fighter's face legible when a backswing passes the lens.
  vec2 body=viewPoint.xy*(-heroView.z/max(.06,z))-heroView.xy;
  float mask=length((body-vec2(0.,.34))*vec2(1.5,.86));
  a*=mix(.18,1.,smoothstep(.27,.79,mask));
  vec2 p=st*vec2(1.23,.49);
  vec2 flow=texture2D(atlas,p*.61).ba-.5;
  float u=fract(clock*.81);
  vec2 grain=mix(texture2D(atlas,p+.46*flow*u).rg,
      texture2D(atlas,p+.46*flow*fract(u+.5)).rg,abs(2.*u-1.));
  float h=st.y+.21*(grain.x-.5)+.11*(grain.y-.5);
  float r=abs(2.*h-1.);
  float erode=smoothstep(.36,.8,grain.y+st.x*.49);
  float ray=fine(h-.43,.017)+fine(h-.59,.005);
  c=mix(vec3(.007,.017,.097),c,smoothstep(.84,.98,1.-r*.48)*.83+.12);
  c+=vec3(.15,.63,.97)*smoothstep(.36,.85,grain.x);
  c+=vec3(.81,1.71,2.06)*(ray+.29*fine(r-.66,.029));
  c+=vec3(.31,.77,1.25)*(1.-smoothstep(.001,.19,d));
  a*=smoothstep(0.,.091,d)*(1.-smoothstep(.49,.94,r))*(.34+.66*erode);
 #else
  c+=vec3(.051,.34,.72)*(1.-smoothstep(.0,.091,d));
  a*=smoothstep(0.,.018,d);
 #endif
 if(a<.012)discard;
 gl_FragColor=vec4(clamp(c,vec3(.0),vec3(5.)),min(1.,a));
}`
export function layer(root, pipe, name, mode, order, limit, solid = false) {
  const p = batch(root, pipe, name, mode, order, limit, shader, 'Fulmen')
  p.mesh.material.depthWrite = solid
  return p
}
