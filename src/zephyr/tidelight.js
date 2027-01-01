import { s } from './moves.js'

// The light source in the water and its image in the lens travel together.
// Both strikes land at the target. The last reflection runs out along the cut.
export function tideFocus(out, dir, f) {
  const rise = s(209, 222, f) - s(222, 244, f)
  const echo = s(244, 270, f)
  const along = 0.71 * rise + 4.6 * echo
  const across = -0.22 * rise - 0.16 * echo
  const x = Math.sin(dir)
  const z = Math.cos(dir)
  return out.set(along * x + across * z, 1.14 + 0.42 * rise - 0.98 * echo, along * z - across * x)
}

// The columns, curling light, two parting mirrors and the incision share
// one draw. u runs along a volume, y across [-1,1].
const column = /*glsl*/ `
   // A column has a soft blue penumbra and a moving, wedge-shaped core.
   // Keep the white source at the gem. The shoulders and the reflections
   // pick up the colour of the water instead of repeating that white line.
   vec2 p=vec2(.39*u-.31*clock,.21*y+seed);
   vec2 drift=texture2D(atlas,p*.63).ba-.5;
   vec2 cloud=texture2D(atlas,p+drift*.19).rg;
   float veil=texture2D(atlas,p*vec2(.31,1.72)+.043*drift).g;
   float fog=.64*cloud.r+.36*veil;
   float skew=y+.49*drift.x+.31*(cloud.y-.5);
   float width=.18+.39*dye+.21*u;
   float body=1.-smoothstep(width-.14,width+.27,abs(skew)+.23*(veil-.5));
   float tail=1.-smoothstep(.53,1.,x);
   float pool=1.-smoothstep(.0,.69,u);
   float wave=smoothstep(.38,.74,fog+.12*pool);
   float flame=body*(.19+.81*wave);
   float source=smoothstep(.74,1.,dye)*(1.-smoothstep(.01,.39,abs(skew)));
   float mist=1.-smoothstep(.18,.97,x+.18*(cloud.y-.5));
   col=mix(vec3(.004,.017,.32),vec3(.002,.18,1.08),.26*body+.74*wave);
   col+=vec3(.0,.81,1.29)*flame*(.22+.48*dye+.07*pool);
   col+=vec3(.026,.62,.96)*body*veil*veil+vec3(1.42,1.57,1.67)*source*(.46+.83*pool);
   alpha*=tail*(.09+.38*fog+.64*flame+.25*source)*(.35+.65*mist)*(1.-smoothstep(.57,1.,u));
`

const current = /*glsl*/ `
   // The dark cut, illuminated bank and broken edge all travel with the
   // turn of the water. Light collects in broad patches along that bank.
   vec2 p=vec2(1.27*u-.75*clock,.34*y+seed);
   vec2 flow=texture2D(atlas,p*.79).ba-.5;
   vec2 n=texture2D(atlas,p+.23*flow).rg-.5;
   vec2 chop=texture2D(atlas,p*vec2(2.31,1.5)+.13*n+.16*flow).rg-.5;
   float bend=.32*(u-.42)+.18*sin(7.2*u+seed*8.+clock*2.);
   float bank=y-bend+.38*n.r+.16*chop.r;
   float breaker=.37*n.g+.19*chop.g+.088*flow.y;
   float crest=bank-.49+breaker;
   float lip=1.-smoothstep(.014,.12,abs(crest));
   float lit=smoothstep(-.32,.53,bank+.47*n.g);
   float dark=1.-smoothstep(.012,.19,abs(bank+.29+.15*chop.r));
   float cut=abs(bank-.077)-.62-.27*chop.r;
   float outer=smoothstep(.03,.48,-bank);
   float tear=cut+outer*(.66*n.r+.51*chop.g+.31*flow.x);
   float core=1.-smoothstep(-.14,.07,tear);
   float tongue=smoothstep(.15,.43,breaker+chop.r);
   float ice=smoothstep(.59,1.,lit+.78*chop.g);
   float flash=exp(-8.*abs(u-.56-.14*sin(9.*clock+seed)));
   vec3 deep=mix(vec3(.001,.008,.129),vec3(.03,.004,.17),orchid);
   vec3 ink=mix(vec3(.001,.043,.94),vec3(.16,.027,1.12),orchid);
   vec3 tide=mix(vec3(.0,.53,1.37),vec3(.035,.27,1.34),orchid);
   col=mix(deep,ink,.22+.59*smoothstep(-.29,.29,bank+.78*n.g));
   col=mix(col,tide,.33*lit+.42*ice+.21*tongue);
   col=mix(col,deep,.61*dark);
   col+=vec3(.016,.68,1.11)*lip*(.36+.74*flash+.47*n.r);
   col+=vec3(1.41,2.05,2.47)*lip*smoothstep(.035,.37,chop.r+.55*n.g+.18*flash);
   col+=vec3(.092,.57,1.14)*tongue*(.26+.38*outer);
   col+=vec3(.12,.64,.89)*line(bank-.23+.09*n.g,.041)*smoothstep(.0,.41,n.g+chop.g);
   float fray=1.-smoothstep(.25,.91,abs(bank+breaker));
   alpha*=max(.92*core,.63*fray+.61*lip)*(1.-smoothstep(.8,1.,x));
   alpha*=smoothstep(.0,.068,u)*(1.-smoothstep(.81,1.,u));
   if(clock<2.){
     float flare=exp(-11.*abs(u-.09-.89*(clock-1.24)));
     col+=vec3(.45,1.54,2.14)*(flare+.71*lip)*(.33+.79*ice);
     alpha*=.34+.43*lit+.41*lip;
   }
`

const splitMirror = /*glsl*/ `
   // Four bevelled faces of the parted mirror. Sample the scene in the
   // opposing face, with a broad bite missing from each inner edge.
   float h=u*2.-1.;
   vec2 p=vec2(y*(1.-abs(h)),h);
   float r=abs(p.x)+abs(p.y);
   float along=abs(h);
   vec2 slope=sign(p);
   vec2 screen=gl_FragCoord.xy/max(vec2(1.),resolution);
   float side=slope.x*slope.y;
   float face=step(.84,r-.052*side);
   vec2 delta=slope*(.052+.061*face)+p*(.11*seed-.18);
   vec3 image=texture2D(plate,clamp(screen-delta,.002,.998)).rgb;
   float dart=along-.47+.24*side-.41*(seed-.5)-.14*sin(11.*clock+side);
   float glint=exp(-13.*abs(dart));
   float wedge=abs(along-.29-.17*side);
   float bevel=r-.74-.33*wedge-.04*side;
   float thin=line(r-.958,.007);
   float solid=smoothstep(-.01,.019,bevel);
   float fold=smoothstep(.68,.92,r);
   float corner=smoothstep(.73,.99,max(abs(p.x),abs(p.y)));
   vec3 shadow=mix(vec3(.002,.008,.083),vec3(.024,.004,.104),orchid);
   vec3 glaze=mix(vec3(.0,.13,.94),vec3(.14,.052,.81),orchid);
   float chip=smoothstep(-.015,.015,r-.98+.23*along+.13*side);
   float shard=r-.45-.61*abs(along-.42+.23*side);
   float inner=smoothstep(.0,.025,shard)*smoothstep(.61,.71,r)*(1.-solid);
   float gleam=exp(-19.*abs(shard-.09*glint))*inner;
   float inset=line(r-.777-.035*side,.009)*smoothstep(.16,.52,along);
   col=shadow+min(image,vec3(1.2))*vec3(.16,.31,.69);
   col+=glaze*(.08+.41*face+.14*side+.77*glint+.26*chip);
   col+=vec3(.1,.34,1.17)*inner*(.14+.57*glint)+vec3(.67,1.83,2.12)*gleam;
   col+=vec3(.012,.81,1.32)*(.47*thin+.29*glint+.33*corner+.21*inset)*(.83+.17*side);
   col+=mix(vec3(.83,1.94,2.48),vec3(2.16,1.06,.43),step(.54,orchid))*
         (thin*(.16+.14*side+.61*glint)+corner*corner*.47+.21*inset);
   alpha*=.22*solid+.08*fold+.76*thin+.14*inset+.23*glint*fold+.16*corner*corner+
          inner*(.09+.18*glint)+.29*gleam;
   col+=vec3(1.32,1.83,2.04)*thin*(.4+.72*glint);
`

// Long, torn filaments travel up the reflected cut. Projecting the
// thickness onto its narrow axis gives the hot centre a soft penumbra.
const incision = /*glsl*/ `
   float surge=dye;
   float t=clock-3.47;
   vec2 q=vec2(1.66*u-1.39*t,.63*y+.09*seed);
   vec2 curl=texture2D(atlas,q*.61).ba-.5;
   vec2 fog=texture2D(atlas,q+.17*curl).rg-.5;
   vec2 vein=texture2D(atlas,q*vec2(2.34,3.83)+.22*fog+.12*curl).rg-.5;
   float river=y+.41*curl.x+.66*fog.r+.31*vein.g+.15*sin(12.*u-9.*t);
   float lobe=.49*fog.g+.35*vein.r+.31*curl.y;
   float edge=abs(river)-.15-.77*lobe;
   float cut=1.-smoothstep(-.04,.18,edge);
   float crack=exp(-41.*abs(edge-.06));
   float fleck=exp(-36.*abs(river+.38-.63*lobe));
   float core=exp(-12.*abs(river+.05*lobe));
   float body=exp(-2.76*abs(river))*(.78+.61*surge);
   float flash=exp(-11.*abs(u-.36-.31*seed+.084*sin(16.*t)));
   float face=smoothstep(-.13,.16,lobe+.27*surge+.23*flash);
   vec3 cold=mix(vec3(.006,.019,.24),vec3(.007,.46,1.04),face);
   col=cold*(.28+.62*body)+vec3(.0,.62,.73)*(.59*cut+.3*fleck+.62*body);
   col+=vec3(.93,1.62,1.84)*(crack+.46*fleck+.66*core)*(.29+.63*face);
   col+=vec3(.69,.77,.68)*flash*(.16+cut+.53*surge);
   float torn=u+.26*vein.r+.17*fog.g+.12*curl.y;
   alpha*=smoothstep(.03,.32,torn)*(1.-smoothstep(.57,.95,torn))*(1.-smoothstep(.49,.98,x));
   alpha*=.06+.46*body+.43*cut+.63*crack+.61*fleck;
   // Feather each filament separately where the beam meets the stone.
   alpha*=smoothstep(.03,.68+.41*vein.g+.31*curl.x,room());
`

export const reflections = /*glsl*/ `
uniform float clock;
uniform vec3 heroView;
varying vec4 type;
varying vec3 posVS;
uniform sampler2D plate;
void main(){
 float shape=type.x,dye=type.y,alpha=type.z,seed=type.w;
 float u=st.x,y=st.y,x=abs(y),orchid=min(1.,dye);
 vec3 col;
 if(shape>9.5) {
   ${incision}
 } else if(shape>8.5) {
   ${splitMirror}
 } else if(shape>7.5) {
   ${current}
 } else {
   ${column}
 }
 alpha*=smoothstep(.001,.11,4.*u*(1.-u));
 vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
 alpha*=1.-.85*(1.-smoothstep(.27,.79,length(gap*vec2(1.,.64))))*smoothstep(-.19,.19,posVS.z-heroView.z);
 paint(col,alpha,.061);
}`

// The incoming jet and three plumes shed by the sword. The large silhouette
// follows the 3D spine. Flow, foam and erosion move in its own coordinates.
export const whitewater = /*glsl*/ `
uniform sampler2D plate;
uniform vec3 heroView;
varying vec4 type;
varying vec3 posVS;
void main(){
  float u=st.x, v=st.y, age=type.y, seed=type.w;
  float back=step(1.5,type.x);
  float high=max(0.,1.-abs(type.x-1.));
  float fall=smoothstep(.46,1.,age);
  float drive=age*(1.29-.36*age);
  // Compress the flow coordinates at the ends with the cross-section.
  float taper=smoothstep(.0,.24,min(u,1.-u));
  vec2 p=vec2(1.67*u-1.42*drive,.49*v*(.24+.76*taper)+seed+.1*fall);
  vec2 curl=texture2D(atlas,p*.52).ba-.5;
  vec2 swell=texture2D(atlas,p*vec2(.57,.69)+.19*curl).rg-.5;
  vec2 ridge=texture2D(atlas,p+vec2(.22,-.07)*drive+.22*swell+.14*curl).rg-.5;
  vec2 grit=texture2D(atlas,p*vec2(3.92,2.53)+.21*ridge+.11*curl).rg-.5;

  // The windward lip is taut. Shear the lee side into swept fingers,
  // then open pockets of air in it as the run-up loses speed.
  float bank=v+.23*sin(6.71*u-3.19*age+seed*5.)+.39*swell.r+.16*ridge.r;
  float rake=u+.19*v+.061*ridge.g+.04*curl.y-.21*drive;
  float nick=abs(fract(rake*3.8+seed)-.48)*2.;
  float comb=smoothstep(.52,.98,nick)*smoothstep(.11,.56,u);
  float lee=1.-smoothstep(-.47,.2,bank);
  float surge=.44*swell.g+.51*ridge.g+.2*grit.g;
  float lip=bank-.52+.29*ridge.g+.12*grit.r;
  float chop=.62*ridge.r+.37*grit.r+.33*curl.x;
  float hollow=-bank-.79+.72*comb+.91*chop+.63*fall;
  float breakUp=max(hollow,lip-.11-.41*chop)+.49*fall*(.45+chop);
  breakUp+=.37*smoothstep(.31,.81,age)*lee+.35*grit.r;
  float tip=smoothstep(.64,.97,u);
  breakUp+=tip*(.22+.61*ridge.g+.39*curl.x);
  float body=1.-smoothstep(-.13,.067,breakUp);
  float cap=1.-smoothstep(.012,.23,abs(lip));
  float froth=abs(chop+.43*grit.g+.48*ridge.g-.07);
  float lace=1.-smoothstep(.009,.074,froth);
  float fleck=smoothstep(.16,.38,chop+.58*grit.r);
  float foam=cap*(.18+.73*lace+.79*fleck)+fleck*(.17+.62*lace);
  float plume=1.-smoothstep(.11,.84,abs(bank+.18+surge));
  float light=smoothstep(-.04,.37,surge+.49*bank+.29*ridge.r);
  float pool=smoothstep(-.6,.02,bank-.41*comb+.44*ridge.g);
  float under=1.-smoothstep(.022,.23,abs(bank+.25+.31*swell.g));
  float crack=exp(-21.*abs(surge+.39*bank-.13))*smoothstep(-.1,.2,grit.g+ridge.r);
  vec2 screen=gl_FragCoord.xy/max(vec2(1.),resolution);
  vec2 slope=vec2(.043*bank,-.1*surge)+.11*curl+.08*swell;
  vec3 glass=texture2D(plate,clamp(screen+slope,.002,.998)).rgb;
  vec3 deep=mix(vec3(.001,.009,.126),vec3(.033,.001,.174),high);
  vec3 blue=mix(vec3(.002,.064,1.07),vec3(.127,.024,1.02),high);
  vec3 foamBlue=mix(vec3(.0,1.03,1.39),vec3(.01,.49,1.59),high);
  vec3 col=mix(deep,blue,.09+.53*plume+.17*light);
  col=mix(col,foamBlue,(.22*pool+.53*light+.033*back)*(.71+.53*surge));
  col=mix(col,deep,.66*under*(.41+lee));
  float lift=smoothstep(.36,.77,u+.21*chop);
  col*=1.-.64*lift;
  col+=min(glass,vec3(1.2))*vec3(.51,.27,.42)*(.72+.39*chop);
  col+=mix(vec3(.014,1.26,1.56),vec3(.73,.41,1.25),lift)*(.61*cap+.47*crack+.26*foam);
  col+=vec3(1.32,1.86,2.17)*(foam*foam+.21*crack)*(.27+.68*light+.18*back);
  float alpha=max(body*(.72+.23*pool),foam*smoothstep(-.38,.34,bank+.42*ridge.r));
  alpha*=smoothstep(.0,.16,u)*(1.-smoothstep(.87,1.,u));
  alpha*=1.-smoothstep(.76,1.,abs(v));
  vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  alpha*=1.-.95*(1.-smoothstep(.26,.92,length(gap*vec2(1.,.59))))*
         max(.51*back,smoothstep(-.12,.18,posVS.z-heroView.z));
  // Let the foot dissolve into the existing foam under the surface.
  // A cool broken contact replaces the warm hard rim used on blades.
  float d=room();
  float contact=1.-smoothstep(.05,.57,d);
  col+=vec3(.01,.58,1.27)*contact*(.27+.63*lace);
  alpha*=smoothstep(.02,.41+.26*chop,d);
  paint(col,alpha*type.z,.009);
}`
