import * as T from 'three'
import { rng, TAU } from '../mesh'
import { direction, skateAt } from './track'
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
 return col*(1.-.55*night)+flare*.095;
}
`
const vertexShader = `varying vec3 wp,local;void main(){
 local=position;
 vec4 p=modelMatrix*vec4(position,1.);
 wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
}`
export function lake(scene, touch) {
  const root = new T.Group()
  root.name = 'Mirror Sea'
  scene.add(root)
  const u = {
    hour: { value: 0 },
    night: { value: 0 },
    flare: { value: 0 },
    frost: fissures(touch),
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
 void main(){
  vec3 d=normalize(local),m=normalize(vec3(.48,.29,-1.));
  vec3 c=sky(d);
  vec2 star=d.xy/(.35+abs(d.z))*174.;
  float l=h(floor(star)),r=length(fract(star)-.5);
  c+=(.45+.55*sq(sin(hour+733.*l)))*smoothstep(.97,1.,l)*exp(-r*16.)*vec3(2.,3.,4.);
  float dis=length(d-m);
  vec3 moon=vec3(.51,.86,1.);
  c+=moon*(.28*exp(-dis*4.)+1.48*exp(-11.*dis));
  c+=moon*(1.-smoothstep(.082,.083,dis))*(.59+cloud(d.xy*59.)*1.5);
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
 gl_FragColor=vec4(c*(1.-.74*night)+flare*.094,1.);
 }`,
  )
  mountains.material.vertexColors = true
  mountains.material.vertexShader =
    'varying vec3 col;' + vertexShader.replace('local=position;', 'local=position;col=color;')
  layer(
    new T.CircleGeometry(79, 140).rotateX(-Math.PI / 2),
    `
 uniform vec4 contacts,light,warn[3],bounds[3],dragon,haunch,scars[6],iceAxes[6];
 uniform vec4 palms;
 uniform vec2 origin;
 uniform float mode;
 uniform vec4 cuts[3],faults[3];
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
 c+=vec3(.41,.97,1.1)*exp(-abs(r-${rim.toFixed(1)})*28.);
 c+=vec3(.16,.26,.35)*smoothstep(14.,22.,r);
 c*=1.-.65*exp(-dot(p-contacts.xy,p-contacts.xy)*3.)-.32*exp(-dot(p-contacts.zw,p-contacts.zw)*4.);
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
   // The old stroke fractures before the next red footprint is painted.
   for(int i=0;i<3;i++){
     vec4 a=imprintCut[i], b=imprint[i];
     if(a.z<=0.||a.z>=1.)continue;
     vec2 q=mat2(b.z,b.w,-b.w,b.z)*(p-b.xy);
     q.x-=a.x*q.y*q.y;
     float age=a.z, hold=1.-smoothstep(.34,.93,age);
     float dx=abs(q.x+.13*(grain.g-.5)+.11*(tex.b-.5));
     float farSide=1.-smoothstep(10.05,10.51,abs(q.y));
     float ridge=abs(fract(q.y*.78-.54*dx+.07*tex.g)-.5);
     float spur=exp(-ridge*41.)*exp(-dx*.83);
     float tip=exp(-dx*13.);
     float mask=exp(-dx*1.47)*(1.+seam+line)*hold*farSide;
     vec3 tint=a.y<.5?vec3(.037,.74,1.46):a.y<1.5?vec3(.43,.23,1.61):vec3(.71,1.01,1.64);
     float kick=exp(-age*8.5);
     vec3 ice=vec3(.005,.008,.067)+tint*(.26*grain.b+.44*line+.32*spur+.13*seam+.31*kick);
     c=mix(c,ice,clamp(mask,0.,1.));
     c+=tint*(.38+1.78*kick)*(tip+.62*spur+.34*seam)*mask;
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
 for(int i=0;i<3;i++){
   vec4 b=bounds[i],w=warn[i];
   if(b.z<=0.||r>13.5)continue;
   vec2 rel=mat2(w.z,w.w,-w.w,w.z)*(p-w.xy);
   vec4 cut=cuts[i];
   if(mode==4.)rel.x-=cut.x*rel.y*rel.y;
   vec2 q=rel/b.xy;
   float dist=abs(b.w)>.5?max(abs(q.x),abs(q.y)):length(q);
   float aa=max(.003,fwidth(dist));
   float mask=1.-smoothstep(1.-aa,1.+aa,dist);
   float fill=smoothstep(.04,.25,b.z-fog*.26-(1.-dist)*.57);
   float rim=exp(-abs(dist-1.)*34.);
   if(mode==4.){
     // The stroke and both boot scores are drawn into the lake itself.
     // They grow only over the length already traversed by this double.
     float across=abs(rel.x), k=cut.w*(cut.z-rel.y);
     float traced=smoothstep(-.04,.18,k);
     float track=abs(across-(.077+.14*sq(sin(1.08*rel.y))));
     float thread=exp(-track*33.)*traced;
     float cutEdge=exp(-abs(across-b.x+.13)*48.);
     float etch=pow(max(.0001,1.-splinter),5.)+.55*seam;
     float motif=exp(-abs(abs(fract(rel.y*.67)-.5)-(.98-abs(q.x))*1.55)*40.);
     vec3 warning=mix(vec3(.115,.002,.037),vec3(.51,.009,.067),.22+.44*fill+.21*tex.b);
     warning+=vec3(.93,.097,.068)*(.31*etch+.14*motif+.26*cutEdge+.14*traced);
     c=mix(c,warning,.84*mask);
     c+=vec3(1.56,.34,.12)*rim*(.64+.31*fill);
     vec3 blade=cut.y<.5?vec3(.028,1.29,1.91):cut.y<1.5?vec3(1.09,.38,2.):vec3(.91,1.52,2.);
     c+=blade*(thread+exp(-abs(k)*2.3-across*3.6)*1.34)*mask;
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
    u.flare.value = flash
    key.intensity = 1.7 + flash * 1.35
    key.color.setRGB(0.78, 0.84, 1)
    u.contacts.value.set(f.ox, f.oz, f.state === 'duel' ? f.x : 50, f.z)
    u.offset.value.set(f.ox, f.oz)
    u.light.value.set(f.ox, f.oz, 0.12 + flash, 0)
    let j = 0
    for (const b of u.bounds.value) b.z = 0
    const a = f.cast
    u.mode.value = cutaway
      ? 0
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
        if (m.bend && a.t >= m.time && a.t - m.time < 1) {
          u.imprint.value[m.hand].set(m.x, m.z, m.c, m.s)
          u.imprintCut.value[m.hand].set(m.bend, m.hand, a.t - m.time, 0)
        }
        const dragonIce =
          a.id === 'wyrm' && a.t >= m.time - (m.sweep ? 0.48 : 0.13) && a.t < m.time + 1.58
        const impactIce = (a.id === 'maw' || a.id === 'bloom') && a.t >= m.time && a.t < m.time + 0.68
        if (dragonIce || impactIce) {
          u.scars.value[frozen].set(m.x, m.z, a.t - m.time, m.w)
          u.iceAxes.value[frozen++].set(m.c, m.s, m.h, m.sweep || 0)
        }
        const age = (a.t - m.start) / (m.time - m.start)
        if ((a.t >= m.time && !(f.freezing && m.i === a.fired - 1)) || j >= 3) continue
        if (a.id === 'wyrm') u.cuts.value[j].set(m.sweep || 0, a.t - m.time, 0, 0)
        if (m.bend) u.cuts.value[j].set(m.bend, m.hand, skateAt(m, a.t), direction(m))
        u.warn.value[j].set(m.x, m.z, m.c, m.s)
        u.bounds.value[j++].set(m.w, m.h, 0.005 + age, m.box ? 1 : 0)
      }
  }
  return { root, u, update }
}
