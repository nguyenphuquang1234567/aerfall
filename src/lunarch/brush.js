// Both the thrown strokes and the live steel use the same pigment. Each
// stroke has its own profile, depth and clock. Keep the black underpainting
// in normal alpha, so the red also reads against daylight and white stone.
export const mist = -1,
  soot = 0,
  vermilion = 1,
  foil = 2

export const pigment = /* glsl */ `
uniform vec3 heroView;
varying vec3 posVS;
varying vec4 ink;      // pigment, seed, age in seconds, opacity
varying vec2 pressure; // heat, dry-out
void main(){
  float u=st.x,v=st.y,seed=ink.y,t=ink.z,heat=pressure.x,cool=pressure.y;
  // Stretch a curl-advected wash along the bristles. Fine scratches follow
  // that wash, rather than sliding through the silhouette on a second clock.
  vec2 q=vec2(u*1.18-t*.82, v*.24+seed);
  vec4 field=texture2D(atlas,q*vec2(.92,.83));
  vec2 curl=(field.ba-.5)*vec2(.103,.074);
  float a=fract(t*1.65),b=fract(a+.5);
  vec2 wash=mix(texture2D(atlas,q+curl*a).rg,texture2D(atlas,q+curl*b).rg,abs(2.*a-1.));
  float bend=(wash.r-.5)*.28+.12*sin(8.*u+seed*13.-t*5.);
  float x=v+bend;
  float fibre=texture2D(atlas,vec2(q.x*1.31,x*.73+seed)).g;
  float fleck=texture2D(atlas,vec2(q.x*3.1,x*.95+seed)).r;
  float grain=(wash.g-.5)*.68+(fibre-.5)*.46+(fleck-.5)*.31;
  float flank=abs(x);
  float bite=smoothstep(.07,.87,flank);
  float dry=cool*(.72+.68*(1.-u));
  float tide=wash.r+.41*wash.g+.32*fibre+.16*fleck+.23*x;
  float veins=line(tide-.94,.015)+.48*line(tide-.86,.009);
  float leafDust=veins*smoothstep(.48,.74,fleck+.34*grain);
  float density=.65-flank+grain*(.62+1.32*bite)-dry;
  density-=.36*smoothstep(.34,.73,flank)*smoothstep(.41,.77,wash.r);
  float aa=clamp(.57*fwidth(density),.018,.18);
  float body=smoothstep(-aa,aa,density);
  float dust=smoothstep(-.33,.09,density);
  float scratch=line(density-.04,.024)*smoothstep(.42,.71,fleck);
  float cut=smoothstep(.45,.57,fibre+.37*grain);
  float darken=smoothstep(.29,.73,wash.r+.43*grain);
  vec3 plum=vec3(.009,.001,.019);
  vec3 blood=vec3(.32,.0015,.023);
  vec3 red=vec3(1.09,.006,.036);
  vec3 amber=vec3(2.42,.41,.075);
  vec3 paper=vec3(4.34,2.91,1.66);
  vec3 c;
  float opacity;
  if(ink.x<-.5){
    float fog=1.-smoothstep(.03,.86,flank+.36*(.52-wash.r)+.19*(.54-fleck)+dry);
    c=mix(vec3(.063,.001,.025),vec3(1.16,.019,.071),wash.r+.22*cut);
    opacity=fog*mix(.24,.81,darken);
  }else if(ink.x<.5){
    // Wet pools interrupted by almost transparent, feathered dry edges.
    c=mix(plum,blood,.63*darken*cut);
    c+=red*(scratch+.14*cut*bite+.35*veins)*heat;
    c+=amber*leafDust*(.13+.58*heat);
    opacity=.72*body+.26*dust;
  }else if(ink.x<1.5){
    float pool=smoothstep(.04,.66,.31+.58*x+.73*grain+.32*darken-.37*cool);
    c=mix(plum,blood,smoothstep(-.2,.34,pool+grain));
    c=mix(c,red,pool);
    // A diagonal vein opens and breaks into facets, leaving paper showing
    // through the back of the brush. The lip chars as the ink recedes.
    float lip=line(density-.066,.047)*(.34+.66*cut);
    float split=abs(x+.17-.31*sin(4.6*u+seed));
    float tear=(1.-smoothstep(.028,.165,split))*smoothstep(.19,.56,1.-wash.g);
    float scar=line(split-.103,.027)*darken;
    c+=vec3(1.44,.073,.04)*heat*(.38*pool*cut+lip);
    c+=amber*(scar+.55*scratch+leafDust)*heat;
    c=mix(c,blood,.69*smoothstep(.42,.71,wash.r+.35*fibre-.52*x)*smoothstep(.38,.57,1.-fleck));
    opacity=(body*.91+dust*.09)*(1.-.94*tear);
  }else{
    // Gold leaf catches the light in islands. A narrow glint runs up it
    // once, leaving a deep copper edge after the heat has gone.
    float spark=1.-smoothstep(.0,.22,abs(u-(t*2.62-.14+.12*seed)));
    float gaps=.17*sin(u*19.+seed*7.+2.1*t)+.16*sin(u*38.+seed);
    float leaf=smoothstep(.31,.75,.41*wash.r+.35*fibre+.27*fleck+.39*spark+.58*grain+gaps);
    float metal=clamp(.04+heat*(.18+.64*leaf+.41*spark)-.53*cool,0.,1.);
    c=mix(red,amber,metal);
    c=mix(c,paper,metal*smoothstep(.18,.74,.75-flank+.73*grain+spark));
    opacity=(.78*body+.22*dust)*(.15+.85*leaf);
  }
  vec2 delta=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float overlap=1.-smoothstep(.17,.72,length(delta*vec2(1.,.57)));
  float clear=1.-.91*overlap*smoothstep(-.05,.31,posVS.z-heroView.z);
  float lens=smoothstep(1.18,3.1,-posVS.z)*(1.-.85*smoothstep(1.43,3.54,posVS.z-heroView.z));
  float fade=1.-smoothstep(.83,1.,abs(v));
  paint(c,ink.w*opacity*clear*lens*fade,.076);
}`

// A bead with a broken tail on the same folded geometry as the hit
// splinters. The front of the dab picks up gold while the base stays dark.
export const spatter = /* glsl */ `
varying vec2 state;
varying vec3 posVS;
uniform vec3 heroView;
void main(){
  float u=st.x,v=st.y;
  float tooth=texture2D(atlas,vec2(.42*u,v*.29+state.x)).g;
  float dry=abs(v+.21*sin(6.*u))+.64*(.5-tooth);
  float width=.31+.52*smoothstep(.04,.79,u);
  float a=1.-smoothstep(width,width+.22,dry);
  float rim=line(dry-width+.17,.093);
  vec3 c=mix(vec3(.012,.001,.014),vec3(1.24,.004,.027),smoothstep(.17,.65,state.x+.19*tooth));
  c=mix(c,vec3(3.86,1.92,.69),smoothstep(.78,1.24,state.x+.28*rim+.13*u));
  vec2 d=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float cover=(1.-smoothstep(.12,.67,length(d*vec2(1.,.6))))*smoothstep(-.14,.25,posVS.z-heroView.z);
  paint(c,state.y*a*(1.-.93*cover)*smoothstep(.95,3.,-posVS.z),.047);
}`
