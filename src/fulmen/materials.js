import { batch } from '../vela/cloth.js'
import { mantleShader } from './mantle.js'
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
#ifdef FAULT
 uniform sampler2D floorColor;
 varying vec4 paving;
#endif
uniform vec2 size;
uniform float clock;
uniform vec3 heroView;
varying vec4 dye;
varying vec2 st;
varying float z;
varying vec3 viewPoint;
float fine(float v,float w) {return 1.-smoothstep(w,w+max(.0001,fwidth(v)),abs(v));}
#ifdef METAL
${mantleShader}
#endif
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
 #elif defined(CURRENT)
  float u=st.x, x=abs(st.y);
  float heat=dye.r, branch=dye.g;
  if(branch<-.5) {
    float along=u;
    vec2 coord=vec2(st.y*.68+dye.b*.76,u*.21-clock*.79);
    vec2 flow=texture2D(atlas,coord*.8).ba-.5;
    float ph=fract(clock*1.08);
    vec2 mark=mix(texture2D(atlas,coord+flow*ph*.14).rg,
                  texture2D(atlas,coord+flow*fract(ph+.5)*.14).rg,abs(2.*ph-1.));
    float scar=st.y+.18*(mark.r-.5)+.089*(mark.g-.5);
    float h=abs(scar);
    float ray=smoothstep(.54,.84,mark.r+.22*mark.g);
    float base=1.-smoothstep(.0,.81,h);
    float tip=1.-smoothstep(.34,.911,u+.34*(.5-mark.r));
    float edge=fine(scar,.017)+.43*fine(scar-.071,.006);
    float bright=exp(-7.6*h)*(.31+ray)+edge*.48;
    c=vec3(.006,.085,.52)*base*(.31+1.49*ray)+vec3(.11,.91,2.32)*bright;
    c+=vec3(2.7,3.9,4.2)*(1.-smoothstep(.0,.19,h+.35*along));
    a*=smoothstep(.0,.091,d)*tip*(1.-smoothstep(.08,.82,u));
  } else {
  float thin=clamp(fwidth(st.y),.001,1.);
  float core=1.-smoothstep(.023,.092+.37*thin,x);
  float envelope=exp(-6.9*x);
  float glare=exp(-2.8*x)*(1.-smoothstep(.5,.99,x));
  vec3 blue=mix(vec3(.018,.203,1.),vec3(.034,1.,2.9),envelope);
  vec3 outer=mix(blue, vec3(1.4,.45,.041),heat);
  vec3 centre=mix(vec3(2.46,4.,5.),vec3(4.,3.27,1.62),heat);
  c=centre*core+outer*(envelope*1.45+.33*glare);
  a*=smoothstep(.0,.054,d)*(1.-.17*branch);
  }
 #elif defined(FAULT)
  float heat=dye.r, seed=dye.g, depth=dye.b;
  vec3 n=normalize(cross(dFdx(viewPoint),dFdy(viewPoint))+vec3(.00001));
  float lit=clamp(dot(n,vec3(-.46,.78,.42)),.0,1.);
  float rock=texture2D(atlas,st*.48).r;
  float fleck=texture2D(atlas,st*2.77).r;
  float dawn=.42*smoothstep(4.24,4.61,clock);
  vec3 plasma=mix(vec3(.09,1.58,4.33),vec3(3.46,1.87,.25),dawn);
  vec3 slate=mix(vec3(.012,.014,.03),vec3(.085,.115,.164),.24*seed+.48*lit+.25*rock);
  if(depth>=0.) {
    // Project the original floor onto the lifting faces. Reject fragments
    // where the prepass saw an actor, the weapon, a ledge or a distant wall.
    vec2 sampleAt=.5+.5*paving.xy/max(.06,paving.w);
    float hitZ=10.8/max(.0001,180.-179.94*texture2D(sceneZ,sampleAt).r);
    float valid=(1.-smoothstep(.017,.104,abs(hitZ-paving.w)))*step(.06,paving.w);
    valid*=1.-smoothstep(.474,.496,max(abs(sampleAt.x-.5),abs(sampleAt.y-.5)));
    vec3 stone=texture2D(floorColor,sampleAt).rgb;
    vec3 tint=mix(vec3(.29,.54,.92),vec3(1.08,.65,.51),dawn*2.);
    float vein=smoothstep(.968-heat*.045,.998,depth-.059*(fleck-.46))*smoothstep(.27,.62,rock+seed*.13);
    float lip=smoothstep(.76,.95,depth+.084*rock)*heat;
    vec3 surface=mix(slate,stone*tint,.86*valid);
    float shadow=1.-smoothstep(.8,.981,depth+.11*(fleck-.5));
    c=surface*(.17+.42*lit+.17*seed+.24*rock+.13*fleck)*(.47+.53*shadow);
    c+=plasma*(.053*lip*lip+vein*heat*(.22+seed*.53));
    a*=mix(.953,1.,vein);
  } else {
    float split=smoothstep(.35,.95,st.y+.24*(rock-.46));
    c=slate*.27+plasma*(split+.031)*heat*(.47+.73*fleck);
  }
  a*=smoothstep(.0,.022,d);
 #elif defined(METAL)
  // Chiseled obsidian basalt, bronze & gilt storm armor with crisp faceted shading.
  vec3 n=normalize(cross(dFdx(viewPoint),dFdy(viewPoint))+vec3(.00001));
  vec3 eye=normalize(-viewPoint+vec3(.00001));
  if(dot(n,eye)<0.)n=-n;
  float ndl=clamp(dot(n,vec3(-.46,.78,.42)),0.,1.);
  float spec=pow(max(.0001,dot(reflect(-eye,n),vec3(.45,.74,.49))),24.);
  float rim=pow(max(.0001,1.-abs(dot(eye,n))),2.6);
  float chroma=max(c.r,max(c.g,c.b));
  float metalness=smoothstep(.09,.35,chroma);
  float warm=smoothstep(.06,.45,c.r-c.b);
  vec3 shade=c*(.36+.72*ndl);
  vec3 rimCol=mix(vec3(.06,.42,.95),vec3(1.65,1.02,.28),warm);
  shade+=rimCol*(rim*(.18+.62*metalness)+spec*(.24+.96*metalness));
  shade+=vec3(.04,.24,.55)*metalness*(1.-smoothstep(0.,.14,d));
  c=st.x>4. ? falconSurface(c,eye) : shade;
  a*=smoothstep(0.,.022,d);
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
  // Precompute view-space face normal outside branch for valid screen-space derivatives.
  vec3 surfN=normalize(cross(dFdx(viewPoint),dFdy(viewPoint))+vec3(.00001));
  vec3 surfEye=normalize(-viewPoint+vec3(.00001));
  if(st.x<-10.){
   // CRATER: ground-conforming jagged tectonic fault-lines & sharp Gothic compass seal.
   // st.x in [-21,-19], st.y in [-1,1]; dye = (heat, spread, goldMix, masterAlpha).
   float heat=dye.r, spread=max(.08,dye.g), goldMix=dye.b;
   vec2 q=vec2(st.x+20.,st.y)/spread;
   float r=length(q);
   if(r>1.08)discard;
   float ang=atan(q.y,q.x);
   vec2 p=q*.82+vec2(.5);
   vec2 flow=texture2D(atlas,p*.66).ba-.5;
   vec2 n1=texture2D(atlas,p+flow*.2).rg;
   vec2 n2=texture2D(atlas,p*2.9-flow*.15).rg;
   float edgeR=r+(n1.x-.5)*.34+(n2.x-.5)*.18;
   float body=1.-smoothstep(.58,.96,edgeR);
   if(body<.01)discard;
   // Sharp branching jagged lightning fissures (primary + secondary + shattered concentric crust)
   float wAng=ang+(n1.x-.5)*.62+(n2.y-.5)*.34;
   float c1=abs(sin(wAng*4.5+r*3.6+n1.y*2.4));
   float c2=abs(sin(wAng*8.5-r*6.2+n2.x*3.1));
   float c3=abs(sin(r*14.+n1.y*5.2+n2.y*2.4));
   float f1=1.-smoothstep(.0,.052+r*.026,c1);
   float f2=(1.-smoothstep(.0,.042,c2))*smoothstep(.08,.36,r);
   float f3=(1.-smoothstep(.0,.068,c3))*smoothstep(.16,.44,r)*(1.-smoothstep(.56,.86,r))*.52;
   float cracks=clamp(f1+f2*.8+f3,0.,1.)*(1.-smoothstep(.46,.92,edgeR));
   // Sharp 8-point geometric cathedral compass (pointed vertices, no blobby sine loops)
   float oct=abs(fract(ang*1.2732395)-.5)*2.;
   float starR=r*(.92+.18*oct);
   float ringA=fine(starR-.66,.011)*smoothstep(.18,.68,n1.y+heat*.42);
   float ringB=fine(starR-.36,.009)*smoothstep(.12,.6,n2.x+heat*.5);
   float spokes=fine(sin(ang*4.),.016)*smoothstep(.14,.28,r)*(1.-smoothstep(.64,.74,r));
   float seal=clamp(ringA+ringB*.85+spokes*.6,0.,1.)*smoothstep(.12,.62,heat);
   float pulse=.88+.2*sin(r*20.-clock*14.+n1.x*6.);
   vec3 scorch=mix(vec3(.003,.005,.018),vec3(.014,.024,.068),n2.y*.65+.2);
   vec3 crackOuter=mix(vec3(.05,1.05,2.25),vec3(1.85,.88,.14),goldMix*.62);
   vec3 crackHot=mix(vec3(.82,2.05,3.1),vec3(3.4,2.15,.58),clamp(goldMix+.42*heat,0.,1.));
   vec3 fissureCol=mix(crackOuter,crackHot,smoothstep(.68,.1,r)*(.38+.62*heat))*pulse;
   float centerPool=(1.-smoothstep(.0,.28,edgeR))*heat;
   c=scorch;
   c=mix(c,fissureCol*(.5+1.35*heat),cracks);
   c+=vec3(2.4,1.42,.34)*seal*(.4+.85*heat);
   c+=mix(vec3(.18,1.15,2.35),vec3(2.9,1.78,.48),goldMix)*centerPool*.78;
   float scorchA=body*(.92-.34*smoothstep(.38,.9,r))*smoothstep(.0,.03,d);
   a=clamp(max(scorchA*(.82+.18*n1.y),max(cracks,seal)),0.,1.)*a;
  }else if(st.x>10.){
   // SURGE: high-contrast 3-value flowmap storm dome, splash crown & divine sky pillar.
   float su=st.x-20.;
   float fres=pow(max(.0001,1.-abs(dot(surfEye,surfN))),2.25);
   vec2 p=vec2(su*2.,st.y*1.4-clock*2.05);
   vec2 flow=texture2D(atlas,vec2(p.x*.5,p.y*.58)).ba-.5;
   float ph=fract(clock*1.45);
   vec2 g=mix(texture2D(atlas,p+flow*ph*.42).rg,
              texture2D(atlas,p+flow*fract(ph+.5)*.42).rg,abs(2.*ph-1.));
   float streak=smoothstep(.48,.88,g.x*.65+g.y*.45);
   float vein=fine(g.x-.54,.034)+fine(g.y-.47,.024)*.65;
   float warm=smoothstep(.55,1.4,c.r);
   float bright=smoothstep(1.8,3.2,max(c.r,max(c.g,c.b)));
   vec3 darkBase=mix(vec3(.006,.014,.075),vec3(.09,.028,.006),warm*.72);
   vec3 bodyCol=mix(darkBase,c*.76,.22+.78*streak);
   vec3 accent=mix(vec3(.18,1.08,2.25),vec3(2.45,1.42,.36),warm);
   bodyCol+=accent*(vein*.78+fres*(.95-.35*bright));
   float contactRim=1.-smoothstep(.0,.32,d);
   bodyCol+=accent*contactRim*.72;
   float topFade=1.-smoothstep(.62,1.02,st.y+(g.x-.5)*.28);
   float botFade=smoothstep(-.04,.14,st.y+(g.y-.5)*.12);
   c=bodyCol;
   a*=smoothstep(0.,.07,d)*topFade*botFade*(.22+.78*max(streak,fres));
  }else{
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
  }
 #else
  c+=vec3(.051,.34,.72)*(1.-smoothstep(.0,.091,d));
  a*=smoothstep(0.,.018,d);
 #endif
 if(a<.012)discard;
 gl_FragColor=vec4(clamp(c,vec3(.0),vec3(5.)),min(1.,a));
}`
export function layer(root, pipe, name, mode, order, limit, solid = false) {
  const p = batch(root, pipe, name, mode, order, limit, shader, 'Fulmen')
  if (mode === 'FAULT') {
    const material = p.mesh.material
    material.uniforms.floorColor = pipe.sceneColor
    material.vertexShader =
      'varying vec4 paving;\n' +
      material.vertexShader.replace(
        'void main(){',
        'void main(){\n  paving=projectionMatrix*modelViewMatrix*vec4(uv.x,0.,uv.y,1.);',
      )
  }
  p.mesh.material.depthWrite = solid
  return p
}
