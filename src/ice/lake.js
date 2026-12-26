import * as T from 'three'
import { rng, TAU } from '../mesh'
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
uniform float hour,night,flare,gilded;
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
 vec3 hor=mix(vec3(.22,.52,.71),vec3(.11,.18,.41),night)+gilded*vec3(.31,.066,.284);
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
  col+=a*mix(vec3(.023,1.26,.91),vec3(.51,.13,.83),smoothstep(-.05,.17,v+j*.033))*(.98-.74*gilded);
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
    gilded: { value: 0 },
    flare: { value: 0 },
    frost: fissures(touch),
    contacts: { value: new T.Vector4() },
    offset: { value: new T.Vector2() },
    light: { value: new T.Vector4() },
    warn: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] },
    fan: { value: new T.Vector4() },
    mode: { value: 0 },
    scars: { value: Array.from({ length: 6 }, () => new T.Vector4()) },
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
  vec3 moon=mix(vec3(.51,.86,1.),vec3(1.,.53,.85),gilded);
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
 gl_FragColor=vec4(c*(1.-.74*night)+vec3(.18,.054,.19)*gilded*b+flare*.094,1.);
 }`,
  )
  mountains.material.vertexColors = true
  mountains.material.vertexShader =
    'varying vec3 col;' + vertexShader.replace('local=position;', 'local=position;col=color;')
  layer(
    new T.CircleGeometry(79, 140).rotateX(-Math.PI / 2),
    `
 uniform vec4 contacts,light,warn[3],bounds[3],fan,scars[6];
 uniform float mode;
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
 c+=mix(vec3(.08,.75,1.),vec3(1.,.29,.09),gilded)*light.z*exp(-length(p-light.xy)*.51)*(.2+tex.b);
 if(gilded>.001){
    // A night reflection with mottled petals trapped beneath the surface.
    vec3 dusk=vec3(.012,.005,.047)+vec3(.135,.026,.13)*fog*fog+vec3(.043,.054,.15)*powder;
    float speckle=pow(max(.0001,grain.a),8.)*smoothstep(.55,.96,grain.b);
    dusk+=vec3(1.,.46,.73)*speckle;
    c=mix(c,c*.51+dusk,gilded);
 }
 if(mode>1.5 && mode<2.5 && r<13.5){
    for(int j=0;j<6;j++){
      vec4 scar=scars[j];
      if(scar.z<=0.)continue;
      vec2 w=(p-scar.xy)/scar.w;
      float k=length(w)+.21*grain.b+.14*tex.g;
      float age=scar.z;
      float cover=smoothstep(.0,.14,age)*(1.-smoothstep(.83,1.03,k))*(1.-smoothstep(.79,2.54,age));
      vec3 crack=vec3(.001,.013,.033)+vec3(.07,.69,.98)*(sq(k)*.29+seam+.56*line);
      c=mix(c,crack,cover);
    }
 }
 if(mode>2.5 && r<13.5 && fan.x>0.){
    // The hot edge is the very same polar half-angle as petalDistance.
    vec2 rel=p-contacts.xy;
    float l=length(rel);
    float phase=(atan(rel.x+.00001,rel.y)-fan.y-fan.z*l)*fan.x;
    float arc=abs(atan(sin(phase),cos(phase)))/fan.w;
    float edge=(arc-1.)*l*fan.w/fan.x;
    float t=bounds[0].z;
    float strike=fan.x>7.5?1.:.0;
    float aa=max(fwidth(edge),.021);
    float fill=1.-smoothstep(-aa,aa,edge);
    float growth=smoothstep(-.22,.09,t-.67*l/13.);
    float spine=exp(-arc*34.);
    float vein=abs(fract(l*1.14-arc*.92+sin(arc*2.)*.23+.16*tex.g)-.5);
    float curls=exp(-vein*33.)*sin(clamp(arc,0.,1.)*3.14159);
    float blade=exp(-abs(edge+.19+.12*sin(l*1.34))*25.);
    float stress=smoothstep(.69,.97,t);
    vec3 silk=mix(vec3(.16,.004,.048),vec3(.59,.044,.14),growth*(.29+.58*tex.g+.16*stress));
    silk+=vec3(.64,.22,.34)*(.49*curls+.36*spine+.27*blade+seam*.53+powder*.061)*growth;
    silk+=vec3(.29,.044,.051)*stress*sq(arc)*fill;
    float force=1.-smoothstep(1.01,1.35,t);
    c=mix(c,silk+vec3(.23,.061,.18)*fog,.86*fill*force);
    c+=vec3(1.46,.42,.26)*exp(-abs(edge)*19.)*(.51+.32*growth+.11*strike)*force;
    c+=vec3(.85,.46,.65)*smoothstep(.97,1.02,t)*force*fill*(line+.54*spine+.24*grain.b);
 }
 for(int i=0;i<3;i++){
   vec4 b=bounds[i],w=warn[i];
   if(b.z<=0.||r>13.5||mode>2.5)continue;
   vec2 q=mat2(w.z,w.w,-w.w,w.z)*(p-w.xy)/b.xy;
   float dist=abs(b.w)>.5?max(abs(q.x),abs(q.y)):length(q);
   float aa=max(.003,fwidth(dist));
   float mask=1.-smoothstep(1.-aa,1.+aa,dist);
   float fill=smoothstep(.04,.25,b.z-fog*.26-(1.-dist)*.57);
   float rim=exp(-abs(dist-1.)*34.);
   if(mode>1.5){
     // Translucent underside of the jaws, closing teeth and jagged sea ice.
     float angle=atan(q.x+.00001,q.y);
     float bite=smoothstep(.07,.95,b.z);
     float d=dist+.042*(grain.g-.5)+.04*(tex.b-.5);
     float f=abs(fract(4.*angle+.017*float(i))-.5);
     float enamel=(1.-smoothstep(.015,.048,abs(f-.23)))*smoothstep(.61,.84,d);
     float teeth=smoothstep(.0,.045,d-.97+(.51-f)*bite*.61);
     float fissure=pow(max(.0001,1.-splinter),6.)+.5*seam;
     vec3 pool=mix(vec3(.077,.002,.045),vec3(.41,.004,.042),.45*fog+.35*bite);
     pool+=vec3(.52,.077,.028)*(fissure+.34*teeth+.22*sq(d)+.19*enamel);
     pool+=vec3(.83,.26,.098)*smoothstep(.8,1.,bite)*teeth;
     c=mix(c,pool,mask*.89);
     c+=vec3(1.49,.47,.16)*rim*(.6+.38*bite);
     continue;
   }
   if(mode>.5){
     float crack=abs(q.x+.15*(tex.g-.45)+.09*sin(q.y*21.));
     float ice=.62*seam+.61*line+.27*sq(1.-splinter);
     vec3 rock=vec3(.19,.008,.039)+vec3(.68,.095,.048)*(ice+.31*fill+.26*abs(q.x));
     rock+=vec3(1.83,.44,.076)*exp(-crack*28.)*fill;
     c=mix(c,rock,.81*mask);
     c+=vec3(1.53,.53,.19)*rim*.74;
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
  function update(f, c, night, flash, gilded, cutaway) {
    root.position.set(-f.ox, 0, -f.oz)
    dome.position.copy(c.position).sub(root.position)
    u.hour.value = f.clock
    u.night.value = night
    u.flare.value = flash
    u.gilded.value = gilded
    key.intensity = 1.7 + flash * 1.35
    key.color.setRGB(0.78 + gilded * 0.68, 0.84 - gilded * 0.27, 1 - gilded * 0.52)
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
          ? 2
          : a?.id === 'midnight'
            ? 3
            : 0
    u.fan.value.x = 0
    for (const scar of u.scars.value) scar.z = 0
    if (a && !cutaway)
      for (const m of a.spots) {
        if (m.bite) u.scars.value[m.i].set(m.x, m.z, a.t - m.time, m.w)
        const age = (a.t - m.start) / (m.time - m.start)
        if (m.count) {
          if (age < 1.36) {
            u.fan.value.set(m.count, m.yaw, m.twist, m.half * m.count)
            u.bounds.value[0].z = age
          }
          continue
        }
        if (a.t >= m.time || j >= 3) continue
        u.warn.value[j].set(m.x, m.z, m.c, m.s)
        u.bounds.value[j++].set(m.w, m.h, 0.005 + age, m.box ? 1 : 0)
      }
  }
  return { root, u, update }
}
