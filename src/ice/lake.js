import * as T from 'three'
import { rng, TAU } from '../mesh'
import { tornadoSteps, solsticeSteps } from './polar'
import { liftOff, touchdown, travel } from './gale'
import { firstKnee, chestDrop } from './ending'
import { smooth } from '../combat'
import { rim } from '../rift/duel'
const { sin, cos, pow } = Math
// One tile of periodic, cellular pressure cracks. Red measures the distance to a
// grain boundary, green and blue hold ice depth and the local crystal orientation.
function fissures(touch) {
  const n = touch ? 256 : 384,
    a = new Uint8Array(n * n * 4),
    r = rng(12791)
  const cells = Array.from({ length: 100 }, () => [0.13 + r() * 0.74, 0.13 + r() * 0.74, r()])
  for (let k = 0; k < n * n; k++) {
    const x = ((k % n) * 10) / n,
      y = (Math.floor(k / n) * 10) / n
    let d = 9,
      e = 9,
      id = 0
    for (let i = Math.floor(x) - 1; i <= x + 1; i++)
      for (let j = Math.floor(y) - 1; j <= y + 1; j++) {
        const p = cells[((i + 10) % 10) + ((j + 10) % 10) * 10],
          ds = (x - i - p[0]) ** 2 + (y - j - p[1]) ** 2
        if (ds < d) {
          e = d
          d = ds
          id = p[2]
        } else if (ds < e) e = ds
      }
    a[k * 4] = 255 * Math.min(1, 3 * (Math.sqrt(e) - Math.sqrt(d)))
    a[k * 4 + 1] = 255 * Math.min(1, Math.sqrt(d))
    a[k * 4 + 2] = 255 * id
    a[k * 4 + 3] = r() * 255
  }
  const t = new T.DataTexture(a, n, n)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.generateMipmaps = t.needsUpdate = true
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  return { value: t }
}
export const shared = `
uniform float hour,night,flare;
uniform vec4 polar;
uniform sampler2D frost;
float h(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);
}
float cloud(vec2 p){
 mat2 m=mat2(1.61,1.17,-1.17,1.61);
 return .55*noise(p)+.28*noise(m*p)+.12*noise(m*m*p)+.05*noise(m*m*m*p);
}
float sq(float x){return x*x;}
vec3 sky(vec3 d){
 float y=max(.001,d.y);
 vec3 hor=mix(vec3(.22,.52,.71),vec3(.11,.18,.41),night);
 vec3 col=mix(hor,vec3(.011,.034,.126),smoothstep(-.06,.32,y));
 col=mix(col,vec3(.002,.006,.03),smoothstep(.24,.8,y));
 float az=atan(d.x,-d.z);
 vec2 p=d.xz/(.26+y);
 float mist=cloud(p*3.+.032*hour);
 col+=vec3(.27,.27,.42)*sq(mist)*(1.-smoothstep(.05,.44,y));
 // Three pleated curtains anchored in different strata of the polar sky.
 for(int i=0;i<3;i++){
  float j=float(i),x=az*4.+.084*hour+j*2.77;
  float fold=.13*sin(x)+.068*sin(2.*x+2.3)+.022*sin(x*8.+hour*.084);
  float v=y-.165-fold-j*.091;
  float ray=.44+.46*noise(vec2(x*72.,j))+.10*sin(x*176.);
  float a=smoothstep(-.008,.055,v)*exp(-max(0.,v)*8.)*ray*(.58+.41*sin(x*1.5));
  col+=a*mix(vec3(.023,1.26,.91),vec3(.51,.13,.83),smoothstep(-.05,.17,v+j*.033))*.98;
 }
 return col*(1.-.55*night+.41*polar.w)+flare*.095;
}
`
// When the camera crosses the shore on a long charge, lower the
// foreground peaks and their attached crystal clusters together.
export const shoreline = `
 uniform vec2 offset;
 uniform float tornado;
 float lowerShore(vec2 world){
   float outside=smoothstep(18.,24.,length(cameraPosition.xz+offset));
   float nearEye=1.-smoothstep(13.,19.,length(cameraPosition.xz-world));
   return tornado*outside*nearEye;
 }`
const vertexShader = `varying vec3 wp,local;void main(){
 local=position;
 vec4 p=modelMatrix*vec4(position,1.);
 wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
}`
export function lake(scene, touch, boss) {
  const root = new T.Group()
  root.name = 'Mirror Sea'
  scene.add(root)
  const u = {
    hour: { value: 0 },
    heel: { value: new T.Vector4() },
    sole: { value: new T.Vector4() },
    polar: { value: new T.Vector4() },
    tornado: { value: 0 },
    night: { value: 0 },
    flare: { value: 0 },
    frost: fissures(touch),
    collapse: { value: new T.Vector4() },
    crown: { value: new T.Vector3() },
    contacts: { value: new T.Vector4() },
    offset: { value: new T.Vector2() },
    light: { value: new T.Vector4() },
    warn: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] },
    cuts: { value: Array.from({ length: 3 }, () => new T.Vector4()) },
    faults: { value: Array.from({ length: 3 }, () => new T.Vector4()) },
    faultAge: { value: new T.Vector3() },
    imprint: { value: Array.from({ length: 3 }, () => new T.Vector4()) },
    imprintCut: { value: Array.from({ length: 3 }, () => new T.Vector4()) },
    dragon: { value: new T.Vector4() },
    spire: { value: new T.Vector4() },
    palms: { value: new T.Vector4() },
    origin: { value: new T.Vector2() },
    haunch: { value: new T.Vector4() },
    mode: { value: 0 },
    scars: { value: Array.from({ length: 6 }, () => new T.Vector4()) },
    iceAxes: { value: Array.from({ length: 6 }, () => new T.Vector4()) },
    bounds: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] },
  }
  function layer(geo, fs) {
    const m = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms: u,
        vertexShader,
        side: T.DoubleSide,
        fragmentShader: shared + 'varying vec3 wp,local;' + fs,
      }),
    )
    root.add(m)
    return m
  }
  const dome = layer(
    new T.SphereGeometry(137, 40, 22),
    `
 uniform vec4 spire;
 void main(){
  vec3 d=normalize(local),m=normalize(vec3(.48,.29,-1.));
  vec3 c=sky(d);
  if(spire.x>1.73 && spire.x<15.51){
    // The sky splits open behind the rose. Direction-space faults stay
    // anchored to the building when the camera dollies through the nave.
    float t=spire.x;
    vec2 axis=spire.yz;
    float z=dot(-axis,d.xz);
    vec2 p=vec2(dot(d.xz,vec2(axis.y,-axis.x)),d.y*.81-.586*z);
    float r=length(p);
    float onset=smoothstep(1.78,2.35,t)*(1.-smoothstep(4.09,5.31,t));
    float open=smoothstep(2.21,3.18,t)*(1.-smoothstep(14.17,15.45,t));
    float veil=cloud(p*5.+vec2(.0,-t*.17));
    float behind=smoothstep(.16,.38,z);
    vec3 halo=vec3(.37,.59,1.06)*behind;
    c+=halo*(.11+.51*veil)*open*exp(-1.33*r);
    if(onset>0. && z>.04){
      float k=1.-smoothstep(.0,.24,r-(t-2.12)*1.81);
      float phase=atan(p.y,p.x+.00001)*2.86479;
      float sector=floor(phase);
      float width=max(.0011,fwidth(r)*.75);
      float wiggle=.18*(abs(fract(r*4.5)-.5)-.25)+.12*(abs(fract(r*13.4)-.5)-.25);
      float a=fract(phase)-.13-.74*h(vec2(sector,1.))+wiggle;
      float b=abs(fract(r*2.9+.32*h(vec2(sector,2.))-.48*a)-.5);
      float branch=min(abs(b-.27*abs(a))+.012*smoothstep(.27,.46,abs(a)),b+.004);
      float g=min(abs(a)*max(.05,r)*.27,branch*.21+.00067);
      float crack=exp(-g/width)+.22*exp(-g*72.);
      float shard=h(vec2(sector,floor(r*2.9+.32*h(vec2(sector,2.))-.48*a)));
      float front=exp(-sq((t-2.33-r*.24)*6.));
      c+=halo*onset*(k*(crack*(1.12+1.53*front)+shard*.21)+
            exp(-r*6.)*(1.37+1.33*front)+.34*front*(.14+veil));
    }
  }
  if(polar.w>.001){
    vec2 skyCoord=vec2(atan(d.x,d.z+.00001),asin(clamp(d.y,-1.,1.)));
    vec2 fleck=skyCoord*97.;
    float value=h(floor(fleck));
    float ink=dot(fract(fleck)-.5,fract(fleck)-.5);
    float milky=pow(max(.001,cloud(skyCoord*6.+.012*hour)),4.);
    float az=atan(d.x,-d.z+.00001);
    vec2 cirrus=vec2(az*3.+hour*.042,d.y*8.);
    float curl=cloud(cirrus*vec2(1.7,.74)+.22*milky);
    float lace=noise(vec2(az*153.+4.67*curl+1.54*milky,hour*.29+d.y*5.));
    float fold=.073+.086*sin(3.*az+hour*.11)+.079*sin(7.*az-.21*hour)+.118*curl;
    float v=d.y-fold;
    float mantle=noise(vec2(az*12.+1.6*d.y+.9*curl,hour*.16));
    float wick=exp(-max(.0,v)*8.1)*smoothstep(-.041,.044,v)*(.21+.39*curl+.84*mantle+.34*lace);
    vec3 arch=mix(vec3(.016,.51,.54),vec3(.173,.064,.41),.53+.46*sin(5.*az+1.32*curl));
    float vapour=exp(-max(0.,d.y)*9.)*(.22+.54*curl+.41*milky);
    vec3 storm=mix(vec3(.013,.027,.103),vec3(.001,.003,.023),smoothstep(.03,.45,d.y));
    storm+=vec3(.05,.081,.18)*vapour;
    storm=storm*vec3(.26,.35,.43)+vec3(.019,.037,.097)*milky;
    storm+=arch*wick*(.52+.77*lace)+vec3(.002,.31,.38)*wick*pow(lace,3.);
    c=mix(c,c*vec3(.007,.014,.026)+storm,polar.w);
    c+=vec3(.37,.67,1.3)*polar.w*milky*(.21+smoothstep(.89,.98,value)*3.4*exp(-14.*ink));
  }
  c*=1.-.67*smoothstep(9.78,10.88,spire.x)*(1.-smoothstep(11.83,12.44,spire.x));
  vec2 star=d.xy/(.35+abs(d.z))*174.;
  float l=h(floor(star)),r=length(fract(star)-.5);
  c+=(.45+.55*sq(sin(hour+733.*l)))*smoothstep(.97,1.,l)*exp(-r*16.)*vec3(2.,3.,4.);
  float dis=length(d-m);
  vec3 moon=vec3(.51,.86,1.);
  c+=moon*(.28*exp(-dis*4.)+1.48*exp(-11.*dis))*(1.-.917*polar.w);
  float disc=dis*(1.+.68*polar.w);
  c+=moon*(1.-smoothstep(.082,.083+.008*polar.w,disc))*(.59+cloud(d.xy*59.)*1.5)*(1.-.83*polar.w);
  gl_FragColor=vec4(c,1.);
 }`,
  )
  dome.material.depthWrite = false
  dome.renderOrder = -100
  // A glacier with fluted buttresses, calved ledges and much taller broken pinnacles.
  const rand = rng(752),
    p = [],
    idx = [],
    colors = []
  function crag(x, z, rad, height, y, slant, lit) {
    let st = p.length / 3,
      phase = rand() * TAU
    for (let i = 0; i < 5; i++) {
      const u = [0, 0.28, 0.77, 0.91, 1][i],
        rr = [1, 0.83, 0.56, 0.31, 0.045][i]
      for (let j = 0; j < 8; j++) {
        const a = (j * TAU) / 8 + phase,
          r = rad * rr * (0.84 + 0.32 * rand())
        p.push(x + cos(a) * r + u * slant, y + height * (u + 0.11 * (1 - u) * rand()), z + sin(a) * r)
        const snow = i >= 3 ? 1 : 0.05 + rand() * 0.08
        colors.push(lit, rand(), snow)
        if (i) {
          const k = st + i * 8 + j,
            l = st + i * 8 + ((j + 1) % 8)
          idx.push(k - 8, k, l, l, l - 8, k - 8)
        }
      }
    }
  }
  for (let i = 0; i < 172; i++) {
    const a = (i / 172) * TAU,
      dist = 31 + rand() * 39
    const ht = 3 + pow(rand(), 2.7) * 18 + 4 * (1 + cos(a * 7))
    crag(sin(a) * dist, cos(a) * dist, 5 + rand() * 10, ht, -4, 12 * rand() - 6, rand())
  }
  for (let j = 0; j < 14; j++) {
    const a = ((j + 0.5) * TAU) / 14,
      x = sin(a) * 27,
      z = cos(a) * 27
    for (let i = -4; i <= 4; i++) {
      const dy = 12 - Math.abs(i) * 2.48
      crag(x + i * cos(a) * 0.72, z - i * sin(a) * 0.72, 1.02, dy + 0.94 * rand(), -1, i * 0.14, 1)
    }
  }
  for (let j = 0; j < 220; j++) {
    const a = (TAU * j) / 220,
      d = 16 + rand() * 6
    crag(sin(a) * d, cos(a) * d, 0.46 + rand() * 1.97, 0.6 + rand() ** 3 * 2.37, -0.74, rand() - 0.5, 0.7)
  }
  const g = new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mountains = layer(
    g,
    `
 varying vec3 col;
 void main(){
 vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
 float d=length(cameraPosition-wp);
 float strata=cloud(wp.xz*.36+wp.y*.046);
 float vein=texture2D(frost,(wp.xz+wp.y*vec2(.15,.28))*.11).r;
 float ledge=noise(wp.xz*1.8+wp.y*.47);
 float cut=sin(wp.y*6.2+strata*7.+ledge*.81);
 float snow=smoothstep(.48,.78,col.z+.28*noise(wp.xy*3.)+.19*abs(n.y));
 float b=sq(.54+.46*dot(n,normalize(vec3(.7,.7,.5))));
 vec3 frost=mix(vec3(.018,.056,.17),vec3(.09,.44,.62),b*col.x);
 frost+=snow*vec3(.28,.43,.61)*(.44+b);
 frost+=vec3(.01,.24,.35)*col.x*col.y*col.y*exp(-abs(wp.y)*.57);
 frost*=.55+.43*strata+.26*ledge;
 frost+=vec3(.05,.13,.16)*(.19+.81*strata)*(.75*pow(max(.0001,cut),5.)+.48*pow(1.-vein,4.));
 frost+=vec3(.17,.45,.55)*pow(max(.0,1.-abs(n.y)),6.)*pow(strata,4.)*1.56;
 vec3 c=mix(frost,vec3(.246,.386,.66),smoothstep(13.,69.,d)*.81);
 c+=vec3(.08,.21,.32)*exp(-max(0.,wp.y)*.51)*(.79+strata*.46);
 c*=1.-.74*night;
 if(polar.w>.001){
    vec3 dir=normalize(wp-cameraPosition+vec3(1.e-5));
    float y=abs(dir.y);
    float a=atan(dir.x,dir.z+.00001)*5.+hour*.12;
    float ridge=dir.y-.092-.054*sin(a)-.043*sin(2.3*a)-.02*sin(6.1*a+hour*.19);
    float veil=exp(-max(.0,ridge)*7.)*smoothstep(-.054,.043,ridge)*(.37+.63*noise(vec2(a*86.,hour*.34)));
    float fog=exp(-abs(wp.y)*.49)*(.41+.57*cloud(wp.xz*.23+hour*.041));
    float top=abs(dot(n,vec3(-.62,.42,.56)));
    float fissure=pow(max(0.,1.-vein),8.);
    float glow=(.28+.63*top+.35*fissure)*strata*(.42+.6*col.y);
    vec3 back=mix(vec3(.002,.009,.048),vec3(.031,.134,.27),glow);
    back+=vec3(.074,.16,.29)*fog+vec3(.024,.082,.14)*snow*top;
    back*=vec3(.32,.42,.63);
    back+=vec3(.032,.069,.14)*exp(-max(0.,wp.y)*.59)*cloud(wp.xz*.14+hour*.11);
    c=mix(c,back,polar.w);
    c+=mix(vec3(.009,.39,.36),vec3(.131,.051,.39),.5+.5*sin(a*.51+2.*y))*veil*polar.w*.28;
 }
 gl_FragColor=vec4(c+flare*.094*(1.-.93*polar.w),1.);
 }`,
  )
  mountains.material.vertexColors = true
  mountains.material.vertexShader =
    shoreline +
    'uniform vec4 polar; varying vec3 col;' +
    vertexShader.replace('local=position;', 'local=position;col=color;').replace(
      'wp=p.xyz;',
      `p.y*=1.-.83*polar.w*smoothstep(18.,25.,length(position.xz));
         p.y*=1.-.96*lowerShore(p.xz);
         wp=p.xyz;`,
    )
  layer(
    new T.CircleGeometry(79, 140).rotateX(-Math.PI / 2),
    `
 uniform vec4 contacts,light,warn[3],bounds[3],dragon,haunch,scars[6],iceAxes[6];
 uniform vec4 palms, collapse;
 uniform vec3 crown;
 uniform vec2 origin;
 uniform float mode;
 uniform vec4 cuts[3],faults[3];
 uniform vec4 heel,sole;
 uniform float tornado;
 uniform vec3 faultAge;
 uniform vec4 imprint[3],imprintCut[3];

 // Discontinuous granite joints, with subsidiary cracks branching off the cut.
 float fracture(vec2 q){
    float rib=abs(fract(q.y*.37+.18)-.5)-.25;
    float chip=abs(fract(q.y*.81+.41)-.5)-.25;
    return q.x+1.22*rib+.67*chip+.39*(noise(vec2(2.,q.y*4.))-.5);
 }
 void main(){
 vec2 p=local.xz;float r=length(p);
 vec3 V=normalize(cameraPosition-wp+vec3(1.e-5));
 vec2 warp=p+vec2(.23*cloud(p*1.32),.23*cloud(p*1.51+.38))+vec2(.57,.32)*cloud(p*.36);
 vec4 tex=texture2D(frost,warp*.029),grain=texture2D(frost,warp*.15+.008*tex.g);
 float splinter=texture2D(frost,mat2(.032,.049,-.19,.08)*warp+grain.g*.012).r;
 float powder=noise(p*55.2);
 float fog=cloud(p*.24+.056*tex.g);
 float seam=sq(1.-tex.r)*(.15+.85*grain.b)*(.17+fog);
 vec3 d=reflect(-V,normalize(vec3(.018*(fog-.5),1.,.012*(tex.b-.5))));
 vec3 base=mix(vec3(.008,.027,.088),vec3(.057,.176,.32),fog*fog);
 vec3 c=base*(1.-night*.78)+sky(d)*(.115+.47*pow(max(.0001,1.-V.y),3.));
 float dust=pow(grain.a,4.)*powder;
 c+=vec3(.09,.34,.53)*(.13*powder*fog+.5*dust+pow(1.-splinter,4.)*pow(tex.g,3.));
 c+=vec3(.12,.19,.33)*smoothstep(.4,.81,fog)*(.52*powder+.38*grain.a);
 float line=pow(max(.0001,1.-grain.r),4.);
 c+=vec3(.058,.32,.51)*(.71*seam+line*.11)+vec3(.07,.16,.18)*sq(1.-fog);
 c+=vec3(.03,.22,.26)*smoothstep(10.,13.6,r)*(.18+fog+.26*tex.b);
 if(polar.w>.001){
    float seams=pow(max(.0,1.-grain.r),6.)*pow(max(.0,tex.g),3.);
    float mist=smoothstep(10.,19.,r)*(.37+.63*cloud(warp*.38-hour*.041));
    c*=mix(vec3(1.),vec3(.3,.41,.64),polar.w);
    float glaze=smoothstep(.42,.86,grain.g+.22*fog);
    float fractures=exp(-37.*abs(tex.r+.081*(.48-grain.g)));
    c+=polar.w*(vec3(.12,.29,.49)*(.12*glaze+.34*fractures+.17*seams)+vec3(.034,.066,.14)*mist);
    c+=vec3(.14,.41,.81)*polar.w*(.24*seams+.17*mist);
 }
 c+=vec3(.41,.97,1.1)*exp(-abs(r-${rim.toFixed(1)})*28.);
 c+=vec3(.16,.26,.35)*smoothstep(14.,22.,r)*(1.-.82*polar.w);
 vec2 under=p-contacts.xy;
 float shade=.65*exp(-dot(under,under)*3.);
 if (collapse.z>0.) {
   vec2 d=mat2(collapse.x,collapse.y,-collapse.y,collapse.x)*under;
   vec2 k=(d-vec2(.0,.54))*vec2(2.42,2.);
   vec2 b=(d-vec2(.0,1.27))*vec2(2.27,1.17);
   vec2 h=(under-crown.xz)*4.;
   float skull=exp(-dot(h,h))*crown.y;
   float limb=exp(-dot(b,b))+.52*exp(-16.*dot(d-vec2(-.45,1.91),d-vec2(-.45,1.91)));
   shade=mix(shade,.74*exp(-dot(k,k)),collapse.z);
   vec2 pad=(vec2(abs(d.x),d.y)-vec2(.14,.62))*vec2(7.,5.6);
   shade=min(.957,shade+.86*skull+.88*limb*collapse.w+.55*exp(-dot(pad,pad))*collapse.z);
 }
 c*=1.-shade-.32*exp(-dot(p-contacts.zw,p-contacts.zw)*4.);
 c+=vec3(.08,.75,1.)*light.z*exp(-length(p-light.xy)*.51)*(.2+tex.b);
 if(mode==3. && dot(palms.zw,palms.zw)>.01){
   vec2 d=p-palms.xy;
   vec2 b=palms.zw*vec2(1.,-1.);
   float foot=min(length(d+b),length(d-b));
   c*=1.-.66*exp(-foot*foot*.94);
   c+=vec3(.071,.27,.63)*exp(-foot*.83)*(.72*grain.b+seam+line+.25);
 }
 if((mode==3.||mode==5.) && r<13.5){
   for(int j=0;j<3;j++){
     vec4 scar=scars[j],axis=iceAxes[j];
     if(scar.w<=0.)break;
     vec2 q=mat2(axis.x,axis.y,-axis.y,axis.x)*(p-scar.xy)/vec2(scar.w,axis.z);
     float radius=max(abs(q.x),abs(q.y));
     if(radius>1.)continue;
     float clock=scar.z-.08*grain.g;
     float hit=(1.-smoothstep(.56,.99,radius+.09*tex.g))*(1.-smoothstep(.1,.68,scar.z));
     float split=abs(fracture(q*3.));
     float fork=exp(-12.*split);
     float vein=mode==3.?fork+.58*seam+line:line+.91*seam+.69*dust;
     c+=vec3(.034,.32,.76)*(.14+.78*vein+.33*powder)*hit;
     c+=vec3(.64,.91,1.26)*exp(-abs(clock)*11.)*hit*(.11+vein);
   }
 }
 if(mode==1. && r<13.5){
   for(int j=0;j<3;j++){
     float age=faultAge[j];
     if(age<=0.||age>1.)continue;
     vec4 wall=faults[j];
     vec2 q=mat2(wall.z,wall.w,-wall.w,wall.z)*(p-wall.xy);
     float g=abs(fracture(q));
     float k=1.-smoothstep(9.92,10.46,abs(q.y));
     float breakage=(1.-smoothstep(.025,.18,g-.39*seam-.31*grain.g))*k;
     float glow=exp(-g*7.)+.47*pow(max(.0001,1.-grain.r),6.)*exp(-abs(q.x)*1.7);
     float hot=exp(-age*3.6), life=1.-smoothstep(.41,.99,age);
     c=mix(c,vec3(.003,.006,.035),breakage*life);
     c+=vec3(.028,.67,1.57)*glow*k*life*(.5+3.1*hot);
   }
 }
 if(mode==4. && r<13.5){
   for(int i=0;i<3;i++){
     vec4 a=imprintCut[i], b=imprint[i];
     if(a.z<=0.||a.z>=1.)continue;
     vec2 q=mat2(b.z,b.w,-b.w,b.z)*(p-b.xy);
     bool aisle=abs(a.w)>.5;
     float edge=aisle?q.x*a.w+a.x:a.x-abs(q.x);
     float age=a.z;
     float life=1.-smoothstep(.17,.83,age);
     float wave=aisle?age-edge*.019:age-abs(q.y)*.009;
     float core=aisle?edge-.54:fracture(q*.83);
     float spur=abs(fract(q.y*.64-.58*abs(core)+.14*grain.b)-.5);
     float frostLine=exp(-abs(core)*6.)+.81*exp(-spur*19.)*exp(-abs(core));
     float kick=exp(-max(.0,wave)*8.)*smoothstep(-.12,.012,wave);
     float ice=smoothstep(-.04,.04,edge)*life;
     c=mix(c,vec3(.015,.052,.26)+vec3(.21,.44,.87)*(.59*grain.b+.52*line+.31*seam),ice);
     c+=vec3(.37,.82,1.68)*ice*(.51+2.17*kick)*(frostLine+.46*seam+.23*line+.27*tex.b);
   }
 }
 if(mode==2. && r<13.5){
    // The rosette is frozen into the surface. Six forked arms and a
    // separate band of short leaf cuts grow from the queen's footprints.
    vec2 v=p-origin;
    float t=dragon.x;
    float radius=length(v);
    float a=atan(v.y+.00001,v.x);
    float l=radius/(.09+1.72*smoothstep(.21,1.36,t));
    float life=smoothstep(.22,.71,t)*(1.-smoothstep(6.08,7.76,t));
    if(l<1.22 && life>.0){
      float theta=abs(mod(a+.523599,1.047198)-.523599);
      vec2 leaf=l*vec2(sin(theta),cos(theta));
      float stem=leaf.x;
      for(int i=0;i<4;i++){
        float f=float(i);
        vec2 pt=leaf-vec2(0.,.161+f*.179);
        vec2 end=vec2(.199-.019*f,.124);
        stem=min(stem,length(pt-end*clamp(dot(pt,end)/dot(end,end),0.,1.)));
      }
      float stroke=1.-smoothstep(.006,.022,stem);
      float filigree=abs(l-.937+.043*sin(a*24.)*sin(a*6.));
      float pattern=stroke*(1.-smoothstep(.839,.89,l))+.56*exp(-filigree*115.);
      pattern+=.88*exp(-abs(l-.86)*115.)+.87*exp(-abs(l-1.03)*143.);
      c+=life*vec3(.087,.82,1.41)*(pattern+.29*exp(-abs(stem)*21.)+.13)*(1.-smoothstep(.99,1.21,l));
    }
    vec2 d=mat2(dragon.y,dragon.z,-dragon.z,dragon.y)*v-haunch.xy;
    float shade=exp(-dot(d,d)*.121);
    float cFoot=cos(haunch.z),sFoot=sin(haunch.z);
    vec2 toe=mat2(cFoot,sFoot,-sFoot,cFoot)*d;
    toe=vec2(abs(toe.x)-1.15,toe.y-.237);
    float land=smoothstep(5.39,5.98,t)*(1.-smoothstep(21.34,22.34,t));
    land*=1.-smoothstep(.03,1.,haunch.w);
    c*=1.-land*(.54*shade+.41*exp(-dot(toe,toe)*4.1));
    c+=vec3(.046,.38,.72)*exp(-length(d-vec2(.54,1.6))*.91)*(.43+.46*grain.b)*land;
    // The red print becomes a plate of blue glass. Its leading edge
    // follows the sweep, with feathery rime growing along either side.
    for(int j=0;j<6;j++){
      vec4 scar=scars[j], axis=iceAxes[j];
      if(scar.w<=0.)break;
      vec2 q=mat2(axis.x,axis.y,-axis.y,axis.x)*(p-scar.xy)/vec2(scar.w,axis.z);
      float dist=length(q);
      if(dist>1.14) continue;
      float trail=axis.w*q.y;
      float age=scar.z-.345*trail;
      float clock=age-.15*dist-.068*(tex.g-.51)-.037*grain.b;
      float onset=smoothstep(-.12,.027,clock);
      float life=onset*(1.-smoothstep(.47,1.39,age));
      float split=abs(splinter-.35*grain.r);
      float rim=dist+.064*(grain.g-.48)+.044*(tex.b-.5)+.027*(powder-.51);
      float bank=1.-smoothstep(.96,1.04,rim);
      float incline=smoothstep(.51,.96,rim+.23*(grain.b-.5));
      float bloom=exp(-abs(clock)*17.);
      float edge=exp(-abs(rim-.95)*25.)*(.19+.87*powder);
      float contact=smoothstep(-.025,.012,scar.z)*(1.-smoothstep(.19,.49,scar.z));
      c+=vec3(.24,.74,1.42)*contact*exp(-abs(dist-1.)*57.);
      float fern=abs(fract(q.y*6.47-abs(q.x)*3.8+.31*grain.g+.54*tex.g)-.5);
      float rays=exp(-fern*26.)*(.13+.64*incline);
      float etch=pow(max(.0001,1.-split),10.)+.62*line+.43*seam;
      float wash=clamp(.31*grain.b+.39*tex.b+.48*incline+.37*etch+.19*powder,0.,1.);
      vec3 clear=mix(vec3(.009,.071,.29),vec3(.23,.59,1.08),wash*wash);
      clear+=vec3(.38,.77,1.08)*(etch*.76+rays+.21*dust);
      clear+=vec3(.67,.94,1.29)*incline*(.08+.51*grain.b*powder);
      c=mix(c,clear,bank*life*.94);
      c+=vec3(.48,.95,1.52)*(edge+bank*bloom*(.82+.74*etch))*life;
    }
 }
 if(mode==6. && r<=13.5) {
   // Fine branches freeze in place while she pivots, and spread
   // again after touchdown. Keep the floor clear during every tell.
   if(tornado>0. && sole.x<30. && dot(under,under)<5.76){
     float dist=length(under);
     float stamp=(polar.x<3.?polar.x:polar.x-13.1)-.28*dist;
     float reach=smoothstep(.0,.56,stamp)*(1.-smoothstep(1.04,1.86,stamp));
     float theta=atan(under.x+.0001,under.y)+.18;
     float a=abs(mod(theta+.523599,1.047198)-.523599);
     vec2 branch=vec2(sin(a),cos(a))*dist;
     float leaf=abs(fract((branch.y-branch.x*.89)*2.57)-.5);
     float vein=exp(-branch.x*99.)+exp(-leaf*29.)*exp(-branch.x*6.);
     float thaw=1.-smoothstep(1.08,2.32,dist+.21*grain.g);
     c+=vec3(.12,.49,.79)*reach*thaw*(.14+1.34*vein)*(.31+.63*powder+.46*tex.b);
   }
   // Contact shadow under the boot, including the rising heel of a turn.
   if(sole.x<30.){
     vec2 d=p-sole.xy, axis=sole.zw-sole.xy;
     float k=clamp(dot(axis,d)/max(.00001,dot(axis,axis)),0.,1.);
     vec2 delta=d-k*axis;
     float r2=dot(delta,delta);
     c*=1.-.69*exp(-r2*73.)-.2*exp(-r2*11.);
     c+=vec3(.08,.28,.49)*exp(-abs(r2-.028)*96.)*(.13+grain.b*.23);
   }
   // A heel plants a star crack at a fixed location. First the major
   // faults race ahead, then the fine branches freeze in the open gaps.
   if(heel.w>.001){
     vec2 q=(p-heel.xy)/heel.w;
     float dist=length(q);
     float t=heel.z;
     if(dist<1.28){
       float az=atan(q.x,q.y+.00001);
       float strength=(1.-smoothstep(.37,1.24,t))*(1.-smoothstep(.57,1.17,dist));
       float twist=az*1.91+.32*grain.g+.18*tex.b+.043*powder+.094*sin(dist*19.+az*3.);
       float ribs=abs(fract(twist)-.5)*dist;
       float hair=abs(fract(dist*6.-4.1*ribs+grain.g*1.11)-.5);
       float cut=exp(-ribs*109.)+.63*exp(-hair*43.)*exp(-ribs*15.);
       float head=smoothstep(.0,.067,t-.134*dist);
       float flare=exp(-abs(t-.128*dist)*14.);
       c+=vec3(.19,.73,1.53)*head*strength*(.18+.36*line+.36*grain.b+1.31*cut);
       c+=vec3(.33,.81,1.43)*flare*strength*(.27+.69*cut);
     }
   }
   // The two breath prints retain their Roman numerals through swordfall.
   for(int j=0;j<6;j++){
     vec4 m=scars[j], ax=iceAxes[j];
     if(m.w<=0.)break;
     vec2 q=mat2(ax.x,ax.y,-ax.y,ax.x)*(p-m.xy);
     q.x-=ax.z*q.y*q.y;
     float d=abs(q.x);
     if(ax.w!=0.)d=length(q);
     float life=1.-smoothstep(.09,.71,m.z);
     float pulse=exp(-abs(m.z-.024*d)*12.);
     float etch=exp(-abs(fracture(q))*15.)+.34*line+.16*dust;
     c+=vec3(.16,.65,1.48)*(1.-smoothstep(.69*m.w,m.w,d))*(.24+etch)*(life+pulse);
     if(ax.w>0.&&ax.w<2.5) {
       vec2 glyph=mat2(polar.y,polar.z,-polar.z,polar.y)*(p-m.xy);
       float bar=abs(abs(glyph.x)-(ax.w>1.5?.22:0.));
       float roman=max(bar-.068,abs(glyph.y)-.52);
       float stamp=1.-smoothstep(15.16,15.44,polar.x);
       c+=stamp*vec3(.31,.79,1.12)*(2.51*exp(-max(0.,roman)*24.)+.46*exp(-abs(d-1.1)*11.));
     }
   }
 }
 for(int i=0;i<3;i++){
   vec4 b=bounds[i],w=warn[i];
   if(b.z<=0.||r>13.5)continue;
   vec2 rel=mat2(w.z,w.w,-w.w,w.z)*(p-w.xy);
   vec4 cut=cuts[i];
   if(mode==6.)rel.x-=cut.x*rel.y*rel.y;
   // A capsule from the moving eye to the end of the locked run.
   // The arrows point along travel. Spent ice drops out of the warning.
   if(mode==6. && cut.w<-.5) {
     float edge=length(vec2(rel.x,max(0.,abs(rel.y)-b.y)))-b.x;
     float aa=max(.006,fwidth(edge));
     float load=smoothstep(.08,.98,b.z);
     float sweep=abs(fract(.56*(rel.y+abs(rel.x)*.73)-1.8*b.z)-.5);
     float barb=exp(-17.*sweep)*smoothstep(.47,1.68,abs(rel.x));
     float border=exp(-14.*abs(edge));
     float blade=exp(-39.*abs(edge+.17));
     vec3 red=vec3(.38,.008,.042)+vec3(.53,.063,.016)*(load+.29*line+.24*seam);
     c=mix(c,red+vec3(.87,.34,.13)*(.77*barb+.41*blade),.84*(1.-smoothstep(-aa,aa,edge)));
     c+=vec3(1.75,.54,.14)*border*(.64+.52*load);
     continue;
   }
   vec2 q=rel/b.xy;
   float dist=abs(b.w)>.5?max(abs(q.x),abs(q.y)):length(q);
   float aa=max(.003,fwidth(dist));
   float mask=1.-smoothstep(1.-aa,1.+aa,dist);
   float fill=smoothstep(.04,.25,b.z-fog*.26-(1.-dist)*.57);
   float rim=exp(-abs(dist-1.)*34.);
   if(mode==6.){
     float load=smoothstep(.12,1.,b.z);
     float etch=.18*line+.23*seam+.16*powder;
     vec3 warnColor=vec3(.24,.006,.027)+vec3(.54,.049,.047)*(load+etch);
     if(cut.y>.5){
       float e=abs(q.x)+abs(q.y);
       float aaD=max(.011,fwidth(e));
       float safe=1.-smoothstep(1.-aaD,1.+aaD,e);
       float inner=exp(-abs(e-.79)*47.);
       float snow=exp(-min(abs(rel.x),abs(rel.y))*19.);
       float lace=abs(abs(q.x)-abs(q.y));
       float fern=exp(-abs(fract(6.*e-3.*lace)-.5)*21.)*smoothstep(.43,.72,e);
       float jewel=exp(-abs(lace-.85)*35.)*smoothstep(.7,.92,e);
       float bands=exp(-abs(e-.94)*80.)+.34*exp(-abs(e-.54)*39.);
       float spark=exp(-abs(e-1.+load)*18.);
       c=mix(c,warnColor*(.57+etch),.45*(1.-safe));
       c=mix(c,vec3(.002,.14,.31)+vec3(.053,.72,.95)*(.23+etch+.61*inner+.21*snow+.28*spark+.32*fern+.77*jewel+.5*bands),safe*.94);
       c+=vec3(.57,1.88,2.44)*(.89*exp(-abs(e-1.)*38.)+.12*exp(-abs(e-1.)*5.));
     }else{
       float needle=abs(q.x);
       float f=abs(fract(rel.y*.35-.53*needle)-.5);
       float motif=exp(-f*27.)*smoothstep(.37,.83,needle);
       float shimmer=exp(-abs(dist-1.+load)*14.);
       float seam=pow(max(.0001,1.-abs(sin(rel.x*2.7+.61*grain.r))),8.);
       float hit=cut.w*smoothstep(1.002,1.043,b.z);
       float frostline=exp(-abs(needle-.071-.024*grain.g)*12.);
       vec3 crack=vec3(.012,.094,.257)+vec3(.15,.62,1.24)*(.18+line+.41*seam+frostline+etch);
       vec3 stripe=warnColor+vec3(.72,.13,.055)*(.48*motif+.21*seam+.45*shimmer+etch);
       c=mix(c,mix(stripe,crack,.94*hit),.82*mask);
       c+=vec3(1.73,.39,.09)*(.44+.42*load)*rim;
       if(i==0 && cut.w<.5){
         float home=abs(rel.x)+abs(rel.y);
         c+=vec3(.93,.77,.5)*exp(-abs(home-.86)*24.);
       }
     }
     continue;
   }
   if(mode==4.){
     bool aisle=abs(cut.x)>.5;
     float edge=aisle?rel.x*cut.x+b.x:b.x-abs(rel.x);
     float etch=pow(max(.0001,1.-splinter),5.)+.55*seam;
     float ridge=abs(fract(rel.y*.32)-.5);
     float fillet=abs(ridge-.39+.26*abs(edge-.23));
     float branch=abs(fract(rel.y*.78-.66*abs(rel.x)+.07*tex.g)-.5);
     float motif=aisle?exp(-fillet*39.):exp(-abs(fracture(rel))*14.)+.27*exp(-branch*29.);
     float pressure=smoothstep(.22,.98,b.z);
     vec3 warning=mix(vec3(.157,.002,.035),vec3(.57,.011,.046),.21+.48*pressure+.24*tex.b);
     warning+=vec3(.93,.097,.068)*(.32*etch+.48*motif+.18*exp(-edge*edge*3.));
     c=mix(c,warning,.85*mask);
     c+=vec3(1.56,.34,.12)*exp(-abs(edge)*23.)*(.57+.36*pressure);
     if(aisle){
       float silver=exp(-abs(edge+.14)*36.)+.4*exp(-abs(edge+.23)*44.);
       float channel=smoothstep(-cut.z*2.,-cut.z,edge)*(1.-smoothstep(-.085,-.01,edge));
       c+=vec3(.36,.81,1.31)*(silver+.28*channel*(.21+.41*grain.b+line+seam));
     }
     continue;
   }
   if(mode==2.){
     if(cut.y>=0.) {
       float danger=exp(-abs(dist-.99)*43.);
       c+=vec3(1.66,.18,.061)*danger+vec3(.63,.017,.034)*mask*smoothstep(.77,.98,dist);
       continue;
     }
     // Keep an exact warm boundary but reveal the glacier underneath
     // it as the frost advances. The branches point along the pass.
     float pressure=smoothstep(.05,.99,b.z);
     float side=abs(q.x);
     float ridge=abs(q.x+.091*(grain.g-.51)+.056*(tex.b-.5));
     float stem=exp(-ridge*54.);
     float branch=abs(fract((q.y-side*.66)*4.83+.22*grain.g+.29*tex.b)-.5);
     float tines=exp(-branch*39.)*(1.-smoothstep(.45,.93,dist));
     float hair=abs(fract(q.y*12.6+side*10.3+.25*grain.g)-.5);
     float pine=tines+.34*exp(-hair*34.)*exp(-branch*8.);
     float fissure=pow(max(.0001,1.-splinter),6.)+.46*seam+line;
     float vein=smoothstep(.53,.99,dist+.11*grain.g);
     float timer=1.-b.z;
     float pulse=exp(-abs(dist-timer)*19.);
     float slush=smoothstep(.18,.87,pressure+.24*grain.b-.43*dist);
     vec3 cutIce=vec3(.039,.107,.31)+vec3(.063,.26,.47)*(.64*tex.b+fissure);
     vec3 pool=mix(vec3(.086,.002,.028),vec3(.43,.009,.046),.26*fog+.47*vein+.16*pressure);
     pool+=vec3(.56,.08,.043)*(.34*fissure+.41*vein*powder+.41*pulse);
     pool=mix(pool,cutIce,slush*.48);
     pool+=vec3(.75,.35,.27)*(.48*stem+.65*pine+.51*vein*fissure)*(.39+.46*pressure);
     // Keep a red rim until the hit, even where the first icicles
     // have already pierced the leading edge of a long sweep.
     float crossed=cut.y-.36*q.y*cut.x-.14*dist-.061*(grain.g-.5);
     float frozen=smoothstep(-.12,.044,crossed);
     c=mix(c,pool,.89*mask*(1.-.94*frozen));
     c+=vec3(1.49,.33,.116)*rim*(.54+.39*pressure);
     continue;
   }
   if(mode==3. || mode==5.){
     float load=clamp(b.z,0.,1.);
     vec2 f=abs(q);
     // Chevron pairs converge on the seam between the two palms.
     // The hail lanes instead have parallel impact scratches.
     float track=f.x-.19*f.y;
     float press=exp(-44.*abs(track-(.94-.96*load)))+.52*exp(-50.*abs(track-(1.07-.96*load)));
     float center=exp(-abs(q.x+.027*(tex.g-.5))*94.);
     float hail=abs(fract((rel.x+rel.y*.33+.13*grain.g)*1.47)-.5);
     float rods=exp(-hail*18.)*smoothstep(.18,.87,tex.b+.29*grain.g);
     float pattern=mode==3.?press+.56*center:.71*rods+.41*exp(-abs(f.x-1.+load)*25.);
     float vein=pow(max(.0001,1.-grain.r),6.)+.51*line;
     vec3 red=mix(vec3(.14,.002,.026),vec3(.63,.037,.049),.2*load+.36*fill+.33*powder);
     red+=vec3(1.2,.33,.11)*(pattern*(.46+.47*load)+.44*vein+.21*fill);
     c=mix(c,red,mask*.81);
     c+=vec3(1.59,.42,.14)*rim*(.54+.49*load);
     continue;
   }
   if(mode>.5){
     float crack=abs(fracture(rel));
     float branch=pow(max(.0001,1.-grain.r),5.)+.41*seam;
     float advance=smoothstep(-.16,.04,b.z-.056*abs(rel.y));
     float stress=advance*(1.-.75*smoothstep(.86,.94,b.z));
     float lip=abs(crack-.14*advance-.039*grain.g);
     vec3 rock=vec3(.18,.003,.018)+vec3(.62,.057,.038)*(.38*branch+.27*fill+.29*abs(q.x));
     rock=mix(rock,vec3(.004,.002,.031),advance*(1.-smoothstep(.04,.17,crack)));
     rock+=vec3(2.5,.54,.13)*(exp(-lip*24.)+.43*branch*exp(-crack*1.1))*stress;
     c=mix(c,rock,.88*mask);
     c+=vec3(1.53,.48,.15)*rim*.74;
     continue;
   }
   float frostTip=pow(max(1.-splinter,0.),4.)*.81+seam*.52;
   vec3 coral=mix(vec3(.39,.012,.07),vec3(1.21,.116,.064),fill*.76);
   c=mix(c,coral*(.47+.58*tex.b+.15*powder)+vec3(1.7,.36,.17)*(frostTip+rim+fill*.22),mask*.88);
   c+=rim*vec3(1.8,.77,.26)*(.66+.51*fill);
 }
 gl_FragColor=vec4(c,1.);
 }`,
  )
  const hemi = new T.HemisphereLight(0xffefff, 0xadcbff, 1.57),
    key = new T.DirectionalLight(0xddeeff, 1.7)
  key.position.set(5, 10, 6)
  root.add(hemi, key)
  function update(f, c, night, flash, cutaway) {
    root.position.set(-f.ox, 0, -f.oz)
    dome.position.copy(c.position).sub(root.position)
    u.hour.value = f.clock
    u.night.value = night
    u.flare.value = f.cast?.hardOnly ? flash * 0.36 : flash
    key.intensity = 1.7 + flash * 1.35
    key.color.setRGB(0.78, 0.84, 1)
    u.contacts.value.set(f.ox, f.oz, f.state === 'duel' ? f.x : 50, f.z)
    u.offset.value.set(f.ox, f.oz)
    u.light.value.set(
      f.ox,
      f.oz,
      f.state === 'won' ? 0.12 * (1 - smooth(0.23, 0.94, f.result)) : 0.12 + flash,
      0,
    )
    let j = 0
    for (const b of u.bounds.value) b.z = 0
    const a = f.cast
    u.tornado.value = a?.id === 'palace' && !cutaway ? night : 0
    u.heel.value.w = 0
    u.sole.value.x = 50
    if (a?.hardOnly && !cutaway) {
      const steps = a.id === 'palace' ? tornadoSteps : solsticeSteps
      for (const step of steps) {
        if (a.t < step[1] || a.t > step[2]) continue
        const foot = step[0] === 'Left' ? boss.toe : boss.rightToe
        const tip = foot.matrixWorld.elements,
          ankle = foot.parent.matrixWorld.elements
        u.sole.value.set(f.ox + tip[12], f.oz + tip[14], f.ox + ankle[12], f.oz + ankle[14])
        break
      }
    }
    if (a?.id === 'palace' && !cutaway) {
      const at = a.t < touchdown ? liftOff : touchdown
      if (a.t >= at && a.t < at + 1.24)
        u.heel.value.set(f.ox, f.oz, a.t - at, at === touchdown ? 3.73 : 2.34)
    }
    if (a?.id === 'solstice' && !cutaway) {
      const at = a.t < 4.04 ? 2.97 : a.t < 5.74 ? 4.04 : a.t < 6.23 ? 5.74 : 6.23
      const side = a.side(at),
        front = a.front(at)
      if (a.t >= at && a.t < at + 1.24)
        u.heel.value.set(
          a.x + side * a.c + front * a.s,
          a.z - side * a.s + front * a.c,
          a.t - at,
          at === 2.97 ? 1.84 : at === 6.23 ? 7.11 : 4.63,
        )
    }
    if (a?.hardOnly && !cutaway) u.polar.value.set(a.t, a.c, a.s, night)
    else if (f.state === 'won') u.polar.value.set(0, 1, 0, night)
    else u.polar.value.setScalar(0)
    if (f.state === 'won') {
      u.collapse.value.set(
        cos(f.yaw),
        sin(f.yaw),
        smooth(firstKnee - 0.37, firstKnee, f.result),
        smooth(chestDrop - 0.18, chestDrop, f.result),
      )
      u.crown.value.set(boss.face.x, 1 - smooth(0.24, 0.62, boss.face.y), boss.face.z)
    } else u.collapse.value.z = 0
    u.mode.value = cutaway
      ? 0
      : a?.hardOnly
        ? 6
        : a?.id === 'calve'
          ? 1
          : a?.id === 'ballet'
            ? 4
            : a?.id === 'wyrm'
              ? 2
              : a?.id === 'maw'
                ? 3
                : a?.id === 'bloom'
                  ? 5
                  : 0
    if (u.mode.value === 4) u.spire.value.set(a.t, a.s, a.c, 0)
    else u.spire.value.setScalar(0)
    u.palms.value.setScalar(0)
    u.faultAge.value.setScalar(0)
    for (const cut of u.imprintCut.value) cut.z = 0
    if (a?.id === 'wyrm') {
      u.dragon.value.set(a.t, a.c, a.s, 0)
      u.origin.value.set(a.x, a.z)
    }
    let frozen = 0
    for (const scar of u.scars.value) scar.w = 0
    if (a && !cutaway)
      for (let index = 0; index < a.spots.length; index++) {
        const m = a.spots[index]
        if (m.i < a.clearedBeats) continue
        if (a.id === 'calve') {
          u.faults.value[index].set(m.x, m.z, m.c, m.s)
          u.faultAge.value.setComponent(index, a.t - m.time)
        }
        if (a.id === 'ballet' && a.t >= m.time && a.t - m.time < 1) {
          const slot = m.sword ? m.axis : m.side === -1 ? 0 : 1
          u.imprint.value[slot].set(m.x, m.z, m.c, m.s)
          u.imprintCut.value[slot].set(m.w, m.h, a.t - m.time, m.side || 0)
        }
        const dragonIce =
          a.id === 'wyrm' && a.t >= m.time - (m.sweep ? 0.48 : 0.13) && a.t < m.time + 1.58
        const impactIce = (a.id === 'maw' || a.id === 'bloom') && a.t >= m.time && a.t < m.time + 0.68
        if (dragonIce || impactIce) {
          u.scars.value[frozen].set(m.x, m.z, a.t - m.time, m.w)
          u.iceAxes.value[frozen++].set(m.c, m.s, m.h, m.sweep || 0)
        }
        if (m.launch !== undefined) {
          if (a.t < m.time && j < 3) {
            const swept = travel(m, a.t)
            u.cuts.value[j].set(0, 0, 0, -1)
            u.warn.value[j].set(m.x + 0.5 * m.s * swept, m.z + 0.5 * m.c * swept, m.c, m.s)
            u.bounds.value[j++].set(
              m.w,
              Math.max(0, m.h - 0.5 * swept),
              (a.t - m.start) / (m.launch - m.start) + 0.005,
              0,
            )
          }
          continue
        }
        if (a.hardOnly && a.t >= m.time && a.t < m.time + (m.brand ? 3.19 : 0.71) && frozen < 6) {
          u.scars.value[frozen].set(m.x, m.z, a.t - m.time, m.w)
          u.iceAxes.value[frozen++].set(m.c, m.s, m.bend || 0, m.brand || (m.refuge ? -1 : m.box ? 0 : 3))
        }
        const age = (a.t - m.start) / (m.time - m.start)
        if ((a.t >= m.time && !(f.freezing && m.i === a.fired - 1)) || j >= 3) continue
        if (a.hardOnly) u.cuts.value[j].set(m.bend || 0, m.refuge ? 1 : 0, m.brand || 0, m.petal ? 1 : 0)
        if (a.id === 'wyrm') u.cuts.value[j].set(m.sweep || 0, a.t - m.time, 0, 0)
        if (a.id === 'ballet') u.cuts.value[j].set(m.side || 0, m.center || 0, m.half || 0, a.t - m.time)
        u.warn.value[j].set(m.x, m.z, m.c, m.s)
        u.bounds.value[j++].set(m.w, m.h, 0.005 + age, m.box ? 1 : 0)
      }
  }
  return { root, u, update }
}
