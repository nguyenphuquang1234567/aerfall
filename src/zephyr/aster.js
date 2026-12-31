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
vec3 tourmaline(vec2 p,vec3 n,vec3 eye,float edge){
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
  vec3 base = vec3(.002,.011,.046)+vec3(.002,.04,.10)*(1.-d);
  base += vec3(.012,.34,.35)*(pool+.68*lip)+vec3(.15,.47,.49)*caustic;
  base += vec3(.47,1.13,1.24)*(star+.46*rays)*(.91+1.43*charge);
  base += vec3(.21,.74,1.)*(.13*edge+charge*(.09+.35*pool));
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
  // Broad bands of sky, a dark reflected roof and warm ground separated
  // by two grazing glints. Keep the horizon in world space as the shot cuts.
  float h = r.y+.24*r.x+.085*sin(4.*r.z+5.6*y);
  float swath = smoothstep(-.23,.08,h)-smoothstep(.29,.54,h);
  float sky = smoothstep(.4,.79,h);
  float strip = exp(-22.*abs(h-.12))+.61*exp(-35.*abs(h+.32));
  float side = exp(-16.*abs(.83*r.x-.43*r.y+.29*r.z+.18));
  // A nearby opening in the roof has parallax along a long flat bevel.
  float windowPos = y-1.7*P.x+.37*r.z+.34*r.x;
  float shade = smoothstep(.61,.74,windowPos)-smoothstep(.85,.94,windowPos);
  float sun = exp(-23.*abs(windowPos-.985))+.52*exp(-31.*abs(windowPos-.54));
  vec3 env = vec3(.24,.29,.39)+vec3(.56,.64,.72)*sky;
  env += vec3(.79,.88,1.06)*swath+vec3(.44,.29,.16)*(1.-smoothstep(-.84,-.31,h));
  float polish = .26+.48*steel+.54*gold;
  env *= 1.-.52*shade;
  float shine = (.74*strip+.49*side+.16*edge*edge+.69*sun)*polish;
  vec3 glint = mix(vec3(.77,.91,1.06),vec3(1.,.74,.43),gold);
  // Fine lengthwise honing marks disappear before they become subpixel.
  vec2 cell = vec2(1820.*P.x,15.*y+P.x*146.);
  float visible = 1.-smoothstep(.55,1.85,fwidth(cell.x));
  float brush = (grain(floor(cell))-.5)*visible;
  vec3 rgb = tint*env*(.87+.16*brush)+glint*shine*(.41+.69*tint.g+.18*brush);
  vec3 gilt = vec3(.72,.43,.165)*(.49+.36*swath+.37*side);
  if(winged>.5){
    // Tapered chasing follows the midrib of each separate feather.
    float band = sin(3.14159*t);
    float etch = hairline(u-(.59+.17*band),.008,du)+hairline(u-(.41-.12*band),.006,du);
    float rib = abs(fract(9.*t-2.6*abs(u-.564))-.5);
    float crossGrain = 1.-smoothstep(.012,.078,rib);
    float detail = 1.-smoothstep(.02,.10,du);
    rgb += (gilt*etch+.067*crossGrain*(1.-steel))*band*detail;
    rgb += vec3(.013,.18,.23)*(1.-gold)*band*(.34+.42*charge);
  }else if(alloy>12.5 && alloy<14.5){
    rgb = tourmaline(st,n,eye,edge);
  }else if(abs(alloy-12.)<.5){
    float a = atan(P.z,P.x)*.159155;
    vec2 cord = abs(fract(y*52.+vec2(2.,-2.)*a)-.5);
    float seam = min(cord.x,cord.y);
    float detail = 1.-smoothstep(.001,.006,dy);
    float weave = smoothstep(.012,.16,seam)-smoothstep(.16,.44,seam);
    float stitch = smoothstep(.31,.43,seam);
    rgb = vec3(.034,.023,.032)*(.5+.39*abs(n.y)+.91*detail*(weave-.5))+.009*edge;
    rgb += (gilt*.61*stitch+.031*hairline(seam-.088,.012,.024))*detail;
  }else if(y>.19 && gold<.5){
    // The central inlay carries the charge, leaving the cutting bevels
    // cool silver. A split leaf is cut into the shoulders at the forte.
    float x = abs(u-.5);
    float l = clamp((y-.315)*1.94,0.,1.);
    float leaf = sin(l*3.14159);
    float line = hairline(x-.263-.049*leaf,.004,du);
    line += hairline(x-.263-.032*leaf,.003,du);
    rgb += gilt*line*leaf*(1.-smoothstep(.016,.055,du));
    float light = exp(-19.*abs(y-charge*1.55));
    rgb += vec3(.028,.49,.68)*charge*(opal*.91+light*(.37+.36*steel));
    rgb += vec3(.025,.085,.115)*opal;
  }
  gl_FragColor=vec4(rgb,1.);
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
