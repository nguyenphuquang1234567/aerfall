import { ShaderMaterial } from 'three'

// Meshy UVs belong to the N1 atlas. The rigid part number stays constant
// across texture seams on both the sword and its six reflections.
export const unfurl = /* glsl */ `
attribute float _part;
mat2 hinge(vec3 p, float opening) {
  float fan = step(.5,_part)*(1.-step(3.5,_part));
  float a = opening*sign(p.x)*(.77-.15*_part)*fan;
  float c = cos(a), b = sin(a);
  return mat2(c,b,-b,c);
}
vec3 hinged(vec3 p, mat2 turn) {
  p.y -= .151;
  p.xy = turn*p.xy;
  p.y += .151;
  return p;
}`

const vertex = /* glsl */ `
uniform float opening;
varying vec3 N,V,P;
varying vec2 st;
varying float part;
${unfurl}
void main(){
  part = _part;
  st = uv;
  P = position;
  mat2 turn = hinge(position,opening);
  vec3 p = hinged(position,turn);
  N = normalMatrix*vec3(turn*normal.xy,normal.z);
  V = -(modelViewMatrix*vec4(p,1.)).xyz;
  gl_Position = projectionMatrix*vec4(-V,1.);
}`

const finish = /* glsl */ `
uniform float charge;
uniform sampler2D enamel;
uniform mat4 projectionMatrix;
varying vec3 N,V,P;
varying vec2 st;
varying float part;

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
  vec3 paint = texture2D(enamel,st).rgb;
  vec3 eye = normalize(V+vec3(1.e-6));
  vec3 n = normalize(N+vec3(1.e-6));
  vec3 r = (vec4(reflect(-eye,n),0.)*viewMatrix).xyz;
  float edge = 1.-clamp(dot(n,eye),0.,1.);
  float y = P.y;
  float gold = smoothstep(.016,.24,paint.r-paint.b);
  float blue = smoothstep(.012,.19,paint.b-paint.r);
  float steel = 1.-gold;
  float blade = 1.-step(.5,abs(part-4.));
  float feather = step(.5,part)*(1.-step(3.5,part));
  float leather = step(5.5,part)*(1.-gold);
  float viewHeight = 2.*V.z/max(.001,projectionMatrix[1][1]);
  float farView = smoothstep(1.24,3.26,viewHeight);
  // Reflections cross the painted facets as the blade and camera turn.
  float h=r.y+.28*r.x+.095*sin(4.*r.z+4.5*y);
  float window=smoothstep(-.23,-.16,h)-smoothstep(.18,.27,h);
  float light=exp(-48.*abs(h-.17))+.72*exp(-34.*abs(h+.32));
  float tilt=.81*r.x-.41*r.y+.33*r.z;
  float side=exp(-23.*abs(tilt+.24))+.6*exp(-41.*abs(tilt-.78));
  float along=y-1.87*P.x+.32*r.z+.39*r.x;
  float shutter=smoothstep(.49,.524,along)-smoothstep(.708,.76,along);
  float sun=exp(-29.*abs(along-.76))+.59*exp(-57.*abs(along-.497));
  float reflection=(.17+.72*window+.61*smoothstep(.36,.7,h)+.36*(1.-smoothstep(-.86,-.36,h)))*(1.-.72*shutter);
  float gleam=(.59*light+.68*side+.91*sun+.34*edge*edge)*(1.-.92*leather);
  vec3 specular=mix(vec3(.56,1.14,1.89),vec3(1.84,.99,.29),gold);
  vec3 rgb=paint*(.29+.83*reflection)+specular*gleam*(.13+.71*paint.g);
  rgb+=gold*paint.r*vec3(.65,.215,.016)*(.34+1.63*farView+.56*charge);
  // Preserve the dark cuts between the inlays; concentrate the light
  // on the painted blue facets even at the running camera's distance.
  float lit=smoothstep(.13,.74,paint.b);
  float glow=(.12+1.04*farView+.36*charge)*steel;
  float inlay=smoothstep(.17,.78,paint.g);
  vec3 lapis=mix(vec3(.004,.096,1.48),vec3(.092,1.56,3.84),inlay);
  rgb*=mix(vec3(1.),vec3(.37,.61,1.19),blue);
  rgb+=lapis*(blade+feather)*glow*(.08+.92*lit);
  rgb+=vec3(.012,.24,.83)*blue*lit*glow*(1.-leather);
  // A silver lip catches the sun above the cobalt paint. Keep these
  // narrow highlights separate from the darker troughs between facets.
  float lip=smoothstep(.28,.72,paint.r)*steel;
  rgb+=vec3(1.28,1.37,1.82)*lip*(.27+.49*farView+.58*gleam);
  rgb+=vec3(.18,.73,1.21)*feather*glow*inlay;
  if(blade>.5){
    float seam=1.-smoothstep(.001,.0042+.45*fwidth(P.x),abs(P.x));
    float glint=exp(-23.*abs(y-charge*1.55));
    rgb+=vec3(.84,1.66,2.64)*(seam*(.39+.67*farView)+glint*charge);
  }
  if(abs(part-5.)<.5){
    vec2 q=vec2(P.x,y-.151)/.0315;
    float dome=1.-smoothstep(.88,1.04,length(q));
    rgb=mix(rgb,tourmaline(q,n,eye,edge,farView)+.23*paint,dome);
  }
  gl_FragColor=vec4(clamp(rgb,0.,4.5),1.);
  #include <colorspace_fragment>
}`

export function asterMaterial(charge, opening, enamel) {
  return new ShaderMaterial({
    uniforms: { charge, opening, enamel: { value: enamel } },
    vertexShader: vertex,
    fragmentShader: finish,
  })
}
