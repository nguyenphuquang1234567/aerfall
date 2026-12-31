import { ShaderMaterial } from 'three'

// Each row in Aster's UV grid names one pair of vanes. Both the sword
// and the six reflections must turn their normals with the moving steel.
export const unfurl = /* glsl */ `
mat2 hinge(vec3 p, float row, float opening) {
  float k = floor(row*4.);
  float a = opening*sign(p.x)*(.77-.15*k)*step(.5,k);
  float c = cos(a), b = sin(a);
  return mat2(c,b,-b,c);
}
vec3 hinged(vec3 p, mat2 turn) {
  p.y -= .146;
  p.xy = turn*p.xy;
  p.y += .146;
  return p;
}`

const vertex = /* glsl */ `
uniform float opening;
varying vec3 tint,N,V,P;
varying vec2 st;
varying float alloy,wing;
${unfurl}
void main(){
  vec2 cell = uv*vec2(16.,4.);
  alloy = floor(cell.x);
  wing = floor(cell.y);
  st = (fract(cell)-.04)/.92;
  P = position;
  tint = color.rgb;
  mat2 turn = hinge(position,uv.y,opening);
  vec3 p = hinged(position,turn);
  vec3 n = vec3(turn*normal.xy,normal.z);
  // Continuous dome normal across the small cap on each cabochon.
  if(alloy>12.5 && alloy<14.5){
    float center = alloy<13.5 ? .151 : (P.y<0. ? -.134 : .325);
    float radius = alloy<13.5 ? .0305 : (P.y<0. ? .013 : .009);
    vec2 q = vec2(P.x,P.y-center)/radius;
    n = vec3(.68*q, sign(P.z)*sqrt(max(.0001,1.-dot(q,q))));
    st = q;
  }
  N = normalMatrix*n;
  V = -(modelViewMatrix*vec4(p,1.)).xyz;
  gl_Position = projectionMatrix*vec4(-V,1.);
}`

const finish = /* glsl */ `
uniform float charge;
uniform mat4 projectionMatrix;
varying vec3 tint,N,V,P;
varying vec2 st;
varying float alloy,wing;

float hairline(float d,float width,float pixel){
  return 1.-smoothstep(max(0.,width-pixel),width+pixel,abs(d));
}
float grain(vec2 p){
  vec3 h = fract(p.xyx*vec3(.101,.103,.097));
  h += dot(h,h.yzx+19.19);
  return fract((h.x+h.y)*h.z);
}
vec3 tourmaline(vec2 p,vec3 n,vec3 eye,float edge,float farView){
  // Light refracts into the dark blue seat. The star is below the
  // polished dome, so it shifts slightly relative to the surface glint.
  vec2 q = p+.12*(n.xy-eye.xy);
  float d = length(p);
  float vein = .06*sin(9.*q.x+11.*q.y)+.025*sin(17.*q.x-31.*q.y);
  float pool = 1.-smoothstep(.1,.87,length(q-vec2(.44,-.08))+vein);
  float lip = exp(-17.*abs(d-.79));
  float star = exp(-4.8*length(q)-87.*abs(q.x*q.y));
  float rays = exp(-4.9*length(q)-49.*abs(q.x*q.x-q.y*q.y));
  vec2 spot = n.xy-eye.xy*.43-vec2(-.21,.37);
  float flash = 1.-smoothstep(.058,.104,length(vec2(spot.x*.55,spot.y-.36*spot.x)));
  float caustic = exp(-19.*abs(length(p-vec2(.15,-.04))-.54+vein)) * pool;
  vec3 base = vec3(.001,.006,.091)+vec3(.009,.067,.51)*(1.-d);
  base += vec3(.0,.76,1.01)*(pool+.8*lip)+vec3(.23,.94,1.27)*caustic;
  base += vec3(.74,1.96,2.46)*(star+.46*rays)*(1.17+1.44*charge);
  base += vec3(.21,.74,1.)*(.13*edge+charge*(.09+.35*pool));
  float heart=1.-smoothstep(.13,.78,d);
  base+=(vec3(.003,1.04,2.97)*(.036+.964*heart)+vec3(.49,1.26,1.83)*star)*farView;
  return base+vec3(1.05,1.18,1.27)*flash;
}

void main(){
  vec3 eye = normalize(V+vec3(1.e-6));
  vec3 n = normalize(N+vec3(1.e-6));
  vec3 r = (vec4(reflect(-eye,n),0.)*viewMatrix).xyz;
  float edge = 1.-clamp(dot(n,eye),0.,1.);
  float gold = step(6.5,alloy)*step(alloy,9.5);
  float steel = step(4.5,alloy)*step(alloy,6.5);
  float opal = 1.-step(.5,abs(alloy-10.));
  float winged = step(.5,wing);
  float y = P.y;
  float u = st.x, t = st.y;
  float du = max(.0001,fwidth(u));
  float dy = max(.00001,fwidth(y));
  // Two windows reflected in the blade, separated by the dark roof.
  // The narrow highlights move with the observer, the chasing stays put.
  float h=r.y+.28*r.x+.095*sin(4.*r.z+4.5*y);
  float sky=smoothstep(.36,.7,h);
  float window=smoothstep(-.23,-.16,h)-smoothstep(.18,.27,h);
  float light=exp(-48.*abs(h-.17))+.72*exp(-34.*abs(h+.32));
  float tilt=.81*r.x-.41*r.y+.33*r.z;
  float side=exp(-23.*abs(tilt+.24))+.6*exp(-41.*abs(tilt-.78));
  float along=y-1.87*P.x+.32*r.z+.39*r.x;
  float shutter=smoothstep(.49,.524,along)-smoothstep(.708,.76,along);
  float sun=exp(-29.*abs(along-.76))+.59*exp(-57.*abs(along-.497));
  float skyLight=.17+.72*window+.61*sky+.36*(1.-smoothstep(-.86,-.36,h));
  float reflection=skyLight*(1.-.72*shutter);
  float shine=(.98*light+.64*side+.78*sun+.31*edge*edge);
  vec2 cell=vec2(1760.*P.x,19.*y+P.x*149.);
  float detail=1.-smoothstep(.44,1.45,fwidth(cell.x));
  float brush=(grain(floor(cell))-.5)*detail;
  float mid=1.-smoothstep(.025,.23,du);
  float pane=fract(.82*along+.23*r.y+.36*tilt+.31);
  float shade=smoothstep(.12,.14,pane)-smoothstep(.34,.40,pane);
  float glancing=exp(-41.*abs(pane-.12))+.71*exp(-56.*abs(pane-.41));
  float polish=1.-shade*(.66*mid+.16);
  float facet=.5+.5*sin(31.*y+10.*P.x+5.*r.x);
  float glint=exp(-31.*abs(along+.23*r.y-.39));
  // Aster is only a few pixels across in the running camera. Keep
  // colour on broad facets when the fine engravings fall below a pixel.
  float viewHeight=2.*V.z/max(.001,projectionMatrix[1][1]);
  float farView=smoothstep(1.24,3.26,viewHeight);
  float glow=farView*(1.-.28*charge);
  vec3 gilt=vec3(1.44,.66,.136);
  vec3 frost=vec3(.37,1.36,1.98);
  vec3 rgb=tint*(.22+.85*reflection);
  if(gold>.5){
    // Amber in the recesses, a narrow champagne reflection at the lip.
    float tone=(alloy-7.)*.5;
    float face=clamp(.069+.57*reflection+.3*tone+.16*tint.r+.08*brush,0.,1.);
    face*=.31+.69*polish;
    rgb=mix(vec3(.065,.012,.003),gilt,face*face);
    rgb+=vec3(1.93,1.21,.49)*(shine+.34*glint+.61*glancing)*(.29+.64*face);
    rgb+=vec3(1.,.93,.56)*smoothstep(.75,1.,face)*.49;
    float rim=(.029+.78*tone+.19*face)*(.21+.79*polish);
    rgb+=vec3(2.13,.565,.003)*rim*glow;
    rgb.gb*=1.-vec2(.26,.61)*glow*(1.-.67*face);
  }else if(steel>.5){
    float lip=step(5.5,alloy);
    float lightness=(.15+.83*reflection+.16*brush)*polish;
    vec3 silver=mix(vec3(.32,.58,.94),vec3(.79,.98,1.2),lip);
    rgb=silver*(lightness+.29*lip+.11*charge);
    rgb+=vec3(.69,1.18,1.58)*(.71*shine+.59*glancing)+vec3(1.,.76,.5)*glint;
    rgb+=vec3(.01,.27,.54)*smoothstep(.81,1.35,y);
    // Blue steel beneath the silver edge separates it from the paving.
    rgb*=mix(vec3(1.),vec3(.049,.28,1.),glow*(1.-.52*lip));
    rgb+=mix(vec3(.0,.081,1.69),vec3(.01,1.36,3.98),lip)*glow*(.26+.74*polish);
  }else if(alloy>12.5 && alloy<14.5){
    rgb=tourmaline(st,n,eye,edge,farView);
  }else if(abs(alloy-12.)<.5){
    float a=atan(P.z,P.x)*.159155;
    vec2 cord=abs(fract(y*52.+vec2(2.,-2.)*a)-.5);
    float seam=min(cord.x,cord.y);
    float weave=smoothstep(.012,.16,seam)-smoothstep(.16,.44,seam);
    float stitch=smoothstep(.31,.43,seam);
    float thread=1.-smoothstep(.001,.006,dy);
    rgb=vec3(.016,.009,.038)*(.67+.39*abs(n.y)+thread*(weave-.5))+.014*edge;
    rgb+=(gilt*.47*stitch+.041*hairline(seam-.088,.012,.024))*thread;
  }else if(winged>.5){
    // The feather interiors go from lapis at the hinge to translucent
    // turquoise. Interrupted sloping facets break up the long reflection.
    float crest=sin(3.14159*t);
    float split=fract(4.*t-1.2*abs(u-.55)+.17*wing);
    float cut=smoothstep(.47,.51,split)-smoothstep(.55,.99,split);
    float depth=step(11.,alloy);
    float blue=clamp(.058+.69*t+.14*charge+.21*reflection-.32*depth,0.,1.);
    rgb=mix(vec3(.007,.009,.156),vec3(.003,.13,.93),blue);
    rgb=mix(rgb,vec3(.0,.86,1.24),smoothstep(.45,1.03,blue));
    rgb*=(.39+.51*reflection+.49*mid*cut)*(.31+.69*polish);
    rgb+=vec3(.05,.61,1.36)*(shine*.34+.26*edge*edge+.27*glint+.17*glancing);
    float seam=hairline(u-.62-.12*crest,.009,du);
    float hatch=hairline(split-.47,.012,.021);
    rgb+=frost*mid*crest*(.62*seam+.31*hatch);
    float vein=(.34+.66*crest)*(.37+.63*polish);
    rgb+=mix(vec3(.0,.196,2.76),vec3(.0,1.81,3.79),cut)*vein*glow*(1.-.87*depth);
  }else if(y>.19){
    // Recessed blue fuller around an opalescent ridge. The opposed
    // facets refract at different angles on either face of the spine.
    float x=abs(u-.5);
    float rail=step(11.,alloy);
    float ramp=smoothstep(.33,1.29,y);
    float slice=fract(2.81*y-2.6*x+.08*sign(u-.5)+.09*r.y);
    float facetCut=fract(1.91*y+2.3*x-.17*r.x);
    float chip=(smoothstep(.38,.43,slice)-smoothstep(.51,.89,slice))*mid;
    float pool=clamp(.044+.45*ramp+.37*reflection+.38*chip+.11*charge,0.,1.);
    rgb=mix(vec3(.005,.009,.15),vec3(.008,.12,.93),pool);
    rgb*=1.-.76*rail;
    rgb+=vec3(.0,.69,1.25)*(pool*pool+.09*charge)*(.98-.68*rail);
    rgb+=vec3(.046,.49,.98)*(.32*shine+.23*glint+.084*facet);
    float diamond=smoothstep(.31,.351,facetCut)-smoothstep(.39,.96,facetCut);
    rgb*=mix(1.,.37+.61*diamond+.44*chip,mid)*(.3+.7*polish);
    float spine=hairline(x,.018,du);
    float chisel=hairline(slice-.418,.009,.029)*mid;
    rgb+=vec3(.004,.82,1.24)*(opal+.29*chisel)*(.52+.55*charge);
    rgb+=frost*spine*opal*(.56+.76*charge);
    float leaf=sin(3.14159*clamp((y-.325)*1.54,0.,1.));
    float trace=hairline(x-.233-.078*leaf,.006,du);
    rgb+=gilt*trace*leaf*(1.-smoothstep(.011,.049,du));
    rgb+=frost*exp(-24.*abs(y-charge*1.55))*charge;
    // The inlay stays dark between the opal and the bright bevels.
    float energy=glow*(.39+.61*polish);
    rgb+=mix(vec3(.0,.108,2.83),vec3(.043,2.99,4.12),opal)*energy*(1.-.94*rail);
  }
  gl_FragColor=vec4(clamp(rgb,0.,4.5),1.);
  #include <colorspace_fragment>
}`

export function asterMaterial(charge, opening) {
  return new ShaderMaterial({
    uniforms: { charge, opening },
    vertexColors: true,
    vertexShader: vertex,
    fragmentShader: finish,
  })
}
