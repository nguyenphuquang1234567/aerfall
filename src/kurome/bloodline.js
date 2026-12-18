import { bladeContact } from './bond'
import { roseSeat } from './briar'
import { vespers } from './vespers'
import * as T from 'three'
import { mesh, surface, TAU } from '../mesh'
import { smooth } from '../combat'
import { atelier } from './porcelain'

const { cos, sin, abs, PI } = Math
const gold = 0xe4ad61,
  ruby = 0xbd173a,
  milk = 0xffe9ce

// Leaded glass ground. a,b are signed line equations in arena metres.
// During the vow the two unbroken lancets are the ONLY safe glass.
function marquetry(root) {
  const point = {},
    seat = {}
  const u = {
    roots: { value: Array.from({ length: 2 }, () => new T.Vector3()) },
    pearl: { value: 0 },
    a: { value: new T.Vector4() },
    b: { value: new T.Vector4() },
    clock: { value: 0 },
    rim: { value: 0 },
    phase: { value: 0 },
    coverage: { value: 0 },
    seal: { value: 0 },
    dissolve: { value: 0 },
    heir: { value: 0 },
    split: { value: 0 },
    flash: { value: 0 },
    armed: { value: 0 },
    contact: { value: new T.Vector4() },
    flight: { value: new T.Vector4() },
  }
  const floor = mesh(
    new T.PlaneGeometry(28.4, 28.4),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 q;void main(){
 q=(uv-.5)*vec2(28.4,-28.4);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec3 roots[2];varying vec2 q; uniform vec4 a,b,contact,flight;uniform float pearl,heir,clock,rim,phase,coverage,seal,dissolve,split,flash,armed;
 float line(float d,float width){return 1.-smoothstep(width,width+max(.018,fwidth(d)),abs(d));}
 float iron(vec2 p){
  vec2 h=fract(p)-.5;
  return line(min(abs(h.x),abs(h.y)),.006)*.44;
 }
 void main(){
 float r=length(q);if(r>14.05)discard;
 float theta=atan(q.y,q.x+.0001);
 float arch=abs(fract(theta*2.546479)-.5)*2.;
 float stone=iron(q*.215);
 float lancet=r-13.57+arch*arch*3.06;
 float glass=sin(q.x*.67+q.y*.46+clock*.4)*.5+.5;
 float veins=line(lancet,.032)+.45*line(lancet+.22,.012)+.54*line(r-13.83,.039);
 float lace=line(r-8.2-1.8*cos(theta*8.),.02)+line(r-7.83-1.8*cos(theta*8.),.011);
 float tracery=abs(cos(theta*4.))*r;
 float lancets=line(length(vec2(r-8.,tracery*.81))-3.3,.03);
 float tile=abs(cos(theta*8.+r*1.6));
 vec3 gilt=vec3(.84,.41,.136),ivory=vec3(1.,.86,.68);
 vec3 ground=mix(vec3(.016,.009,.023),vec3(.064,.025,.056),glass);
 ground+=gilt*(veins*.39+lace*.095+stone*.045+lancets*.09)+vec3(.022,.013,.014)*tile;
 vec2 p=vec2(dot(q,a.xy)+a.z,dot(q,vec2(-a.y,a.x)));
 float d1=abs(p.x)-a.w;
 float d2=abs(dot(q,b.xy)+b.z)-b.w;
 float d=min(d1,d2);
 if(rim>0.)d=min(d,rim-r);
 float v=((abs(heir)>.5?p.y*heir:abs(p.y))-7.)/5.85;
 if(seal>.5)d=a.w*(1.-v*v)-abs(p.x);
 float edge=line(d,.039)+.36*line(d+.163,.009);
 float danger=1.-smoothstep(-.032,.032,d);
 float along=d1<d2?p.y:dot(q,vec2(-b.y,b.x));
 // The lane is a wet impression of the flight feathers. Only its
 // outside keyline is geometric. Rip the ink away at the downbeat.
 float white=d1<d2?pearl:1.;
 float width=d1<d2?a.w:b.w;
 float strand=abs(d+width)/max(.01,width);
 float sweep=phase*1.65-.36-along/26.;
 float travel=smoothstep(-.31,.08,sweep);
 float angle=along*.71+strand*(1.27+.31*sin(along*.69));
 float vane=fract(angle);
 float dark=sin(floor(angle)*31.317)*.14;
 float ink=(.16+dark+vane*.26)*smoothstep(.05,.52,strand);
 float ruffle=sin(13.*along+4.*sin(along*6.1)+5.*strand);
 float hollow=smoothstep(.2,.48,strand+.107*ruffle);
 vec3 varnish=mix(vec3(.28,.001,.029),vec3(.78,.006,.052),phase);
 vec3 hot=varnish*(.22+ink+.31*hollow+.28*glass);
 hot=mix(hot,vec3(.017,.001,.018),travel*(1.-smoothstep(.26,.74,strand+.36*vane+.08*ruffle))*.94);
 hot+=vec3(.39,.009,.016)*smoothstep(.79,.98,strand);
 vec3 foil=mix(vec3(.91,.19,.054),vec3(.81,.61,.59),white);
 hot+=foil*(.19*travel*line(vane-.119,.01)*hollow+.31*exp(-abs(sweep)*17.));
 hot+=vec3(.21,.006,.022)*armed*glass;
 if(rim>0.&&rim-r<min(d1,d2)){
   // Silk embroidered with climbing stems. The thin inner hem is the
   // real collision boundary, and stays still even as flowers open.
   float hem=r-rim;
   float f=theta*1.9098593;
   float root=hem-.89-.44*cos(f*6.283);
   float fold=abs(fract(f+.14*sin(root*1.7))-.5);
   float damask=length(vec2(fold*6.1,root-1.21));
   float fillet=abs(damask-1.19-.26*cos(atan(root-1.21,fold*6.1+.001)*5.));
   float stitch=abs(root)-.097;
   hot=mix(vec3(.049,.001,.012),varnish,.21+.42*exp(-.81*hem)+.16*glass);
   hot+=gilt*(.31*line(fillet,.011)+.59*line(stitch,.012)+.56*line(hem-.14,.009));
   hot+=vec3(.58,.013,.027)*exp(-abs(hem)*2.7);
 }
 if(seal>.5){
   float y=abs(p.y);
   float mid=line(p.x,.025);
   float rib=line(fract(y*.32-abs(p.x)*.27)-.5,.015);
   vec3 pearl=mix(vec3(.265,.229,.301),ivory,clamp(.68-.15*abs(p.x)+.31*phase,0.,1.));
   ground=mix(ground,pearl*(1.-.43*mid-.25*rib),coverage);
   // Rays of engraved feathers. The black drawing closes in on
   // the white apertures, then the nave turns to porcelain in negative.
   float wing=abs(sin(theta+.67));
   float feather=theta*3.1831+.86*wing+.051*r;
   float cell=floor(feather);
   float k=abs(fract(feather)-.5)*2.;
   float slit=abs(k-.79);
   float print=sin(13.*r-22.*k+1.42*sin(3.*r));
   float front=r+3.82*sin(cell*53.)-2.88*k;
   float margin=12.6-6.8*phase;
   float black=smoothstep(margin-.08,margin+.11,front+.46*print);
   float husk=smoothstep(.17,.94,k);
   float pulse=clamp(1.-abs(front-margin)*.44,0.,1.);
   float night=smoothstep(30.43,31.96,clock);
   float quench=smoothstep(28.48,28.59,clock)-smoothstep(28.64,29.23,clock);
   vec3 red=vec3(.57,.002,.044);
   hot=red*(.26+.16*print*husk+.24*glass+.41*wing+.17*pulse);
   hot=mix(hot,vec3(.017,.002,.016),black*(.81-.27*husk));
   hot+=gilt*(.14*line(slit,.011)+.098*line(k,.017)+.18*veins);
   hot*=1.-night*.78;
   hot+=vec3(.81,.041,.032)*(.31+.53*phase)*exp(-2.4*abs(d));
   float fold=sin(1.31*p.x+.41*sin(1.4*p.y));
   float cloud=abs(cos(.82*p.y+.51*fold+.29*cos(p.x*.5)));
   vec3 recess=vec3(.009,.002,.013);
   float transfer=pow(max(.001,cloud),3.)*(.5+.44*fold);
   hot=mix(hot,mix(recess,vec3(.83,.009,.031),transfer)+.32*gilt*veins,quench);
   hot+=quench*(vec3(.72,.023,.009)*(.067+.24*black)+.31*gilt*pulse);
   if(clock>27.31 && clock<29.43){
     for(int i=0;i<2;i++){
       vec2 local=q-roots[i].xy;
       float time=clock-roots[i].z;
       float g=length(local);
       float phi=atan(local.y,local.x+.00001);
       float open=smoothstep(-.057,.123,time);
       float grain=sin(phi*7.+.57*g)+.54*cos(phi*11.-.69*g);
       float lip=g-(1.14+3.95*open)*(.96+.13*grain);
       float ink=smoothstep(-1.22,-.38,time)*(1.-smoothstep(.31,.79,time));
       float flick=open*(1.-smoothstep(.11,.56,time));
       hot=mix(hot,vec3(.012,.001,.021),ink*(1.-smoothstep(-.46,1.22,lip)));
       hot+=vec3(1.62,.103,.038)*flick*exp(-abs(lip)*1.28)*(.72+.36*grain);
     }
   }
   float invert=smoothstep(32.082,32.157,clock);
   // A negative space in the broken floor. The spires seen through the
   // glass recede towards a vanishing point beneath Akame.
   if(invert>.0){
     float depth=clamp((clock-32.1)*1.4,.0,1.52);
     vec2 delta=q-vec2(.0,-1.4);
     float dist=length(delta);
     float ray=atan(delta.x,delta.y+.001);
     float sun=exp(-dist*.29);
     float shaft=sin(ray*13.+1.77+depth*.071+1.8*sin(7.*ray));
     float caustic=pow(max(.0001,.5+.5*shaft),3.)*(.78+.21*sin(ray*37.));
     float city=0.,windows=0.;
     for(int j=0;j<3;j++){
       float f=ray*(3.81972+float(j)*.95493)+.73*float(j);
       float a=abs(fract(f)-.5)*2.;
       float peak=sin(floor(f)*98.14)*.5+.5;
       float h=dist-4.58-float(j)*3.14-peak*3.84+depth*1.79;
       float spire=smoothstep(-.08,.08,h-1.87*a*a);
       spire=max(spire,step(.22,a)*step(a,.81)*step(-.53,h));
       spire=max(spire,(1.-smoothstep(.035,.091,abs(a-.57)))*step(-1.45,h));
       spire=max(spire,step(-2.04,h)*step(a,.046));
       spire=max(spire,step(a,.19)*step(abs(h+1.66),.047));
       float lancet=smoothstep(-.1,.13,h-2.-4.*a*a)*step(abs(a-.27),.117);
       windows+=lancet*spire;
       city=max(city,spire*(.41+float(j)*.24));
     }
     float mist=.48+.19*sin(dist*.67+1.08*sin(7.*ray+.69*depth)+cos(4.*ray));
     vec3 vault=mix(vec3(.18,.002,.023),vec3(2.28,.54,.17),min(1.,.03+.65*sun+.14*caustic+.25*mist));
     vault=mix(vault,vec3(.022,.003,.026),city);
     vault+=vec3(1.74,.64,.27)*(.09*windows+.28*caustic*sun+sun*sun*.41);
     hot=mix(hot,vault,invert);
     danger=mix(danger,1.,smoothstep(32.18,32.41,clock));
     edge*=1.-smoothstep(32.18,32.41,clock);
     ground=mix(ground,vec3(.058,.008,.029)+.024*ivory*rib,invert);
   }
 }
 vec3 col=mix(ground,hot,danger*coverage);
 col+=coverage*(edge*mix(gilt,ivory,armed)+flash*danger*vec3(.14,.004,.011));
 if(contact.z>.001) {
    vec2 local=q-contact.xy;
    vec2 axis=vec2(dot(local,flight.xy),dot(local,vec2(-flight.y,flight.x)));
    float age=flight.z;
    vec3 paper=mix(vec3(1.42,.086,.052),vec3(1.42,1.08,.81),contact.w);
    // Woodcut transfer under each bird. Long barbs spring out along
    // the wing then bleed back into the stone as the bird climbs.
    float swing=1.-pow(max(.0001,1.-min(1.,age*3.94)),3.);
    float spread=.49+.59*swing;
    float dx=abs(axis.x);
    float dy=axis.y;
    if(flight.w>.5 && abs(dy)>dx){dx=abs(dy);dy=-axis.x;paper=vec3(1.31,.96,.82);}
    float phi=atan(dy-.55,dx+.21);
    float a0=phi*3.41+sin(dx*.71+clock*.95)*.27+.44;
    float drag=step(.0,axis.x)*.59;
    a0+=drag;
    float stroke=abs(fract(a0)-.5)*2.;
    float tooth=.5+.5*cos(floor(a0)*87.9);
    float size=spread*(3.08+3.7*tooth+2.18*cos(phi*2.))*(1.-.51*sin(phi+.62));
    size*=1.-.51*smoothstep(.02,.68,dy/max(.1,dx));
    float brush=sin(41.*dy+2.3*sin(dx*31.))*.19+sin(8.*dy+dx*13.)*.16;
    float unit=length(axis)/max(.05,size)+.45*stroke;
    float notch=unit+.24*brush+.033*sin(dx*93.);
    float paint=1.-smoothstep(.91,1.,notch);
    float border=exp(-abs(.86-notch)*47.);
    float stamp=1.-smoothstep(.041,.264,age);
    vec3 blood=mix(vec3(.018,.002,.016),paper*(.16+.38*stamp),smoothstep(.51,.83,notch));
    float trail=exp(-.041*dot(axis,axis));
    col+=trail*paper*contact.z*(.13+.38*stamp);
    col=mix(col,blood,paint*contact.z);
    col+=paper*contact.z*(border*(.12+.49*stamp)+.18*line(stroke,.011)*paint);
 }
 gl_FragColor=vec4(col,dissolve*(.79+.21*max(coverage,split)));
 }`,
    }),
    root,
  )
  floor.rotation.x = -PI / 2
  floor.position.y = 0.059
  function write(v, q) {
    if (!q) {
      v.set(1, 0, 40, 0)
      return
    }
    const c = cos(q.yaw),
      s = sin(q.yaw)
    v.set(c, -s, q.z * s - q.x * c, q.r)
  }
  return (a, p) => {
    const t = a.t
    u.clock.value = t
    const first = a.marks[8]
    if (first && t > 27.31 && t < 29.43) {
      for (let j = 0; j < 2; j++) {
        roseSeat(first, j, seat, a.choice)
        u.roots.value[j].set(seat.x, seat.z, first.time)
      }
    }
    const prev = a.marks[a.fired - 1]
    const age = prev ? t - prev.time : 1
    if (prev && !prev.petals && age < 1.14) {
      const at = bladeContact(prev, point)
      const h = prev.nodes[0]
      u.contact.value.set(at.x, at.z, 1 - smooth(0.31, 1.13, age), +h.white)
      u.flight.value.set(cos(h.yaw), -sin(h.yaw), age, prev.nodes.length > 1 ? 1 : 0)
    } else u.contact.value.z = 0
    u.dissolve.value = smooth(0.15, 2.1, t) * (1 - smooth(32.68, 33.63, t))
    u.split.value = smooth(25.1, 27.9, t)
    u.coverage.value = p
      ? smooth(0, 0.163, t - p.start) *
        (1 - (p.petals ? smooth(0.71, 1.64, t - p.time) : smooth(-0.021, 0.187, t - p.time)))
      : 0
    if (!p) return
    u.phase.value = smooth(p.start, p.time, t)
    u.pearl.value = p.nodes[0]?.white ? 1 : 0
    u.armed.value = p.knot ? (p.locked ? 1 : 0) : smooth(0.5, 0.88, u.phase.value)
    u.heir.value = p.side || 0
    u.rim.value = p.rim || 0
    u.seal.value = p.petals ? 1 : 0
    u.flash.value = smooth(-0.025, 0.016, t - p.time) - smooth(0.044, 0.263, t - p.time)
    write(u.a.value, p.petals ? p : p.nodes[0])
    write(u.b.value, p.nodes[1])
  }
}

// A recurved petal with an engraved edge, central crease and a rolled lip.
// Both physical roses, from the knot to the canopy, share this profile.
function petalGeometry() {
  return surface(18, 16, (u, v) => {
    const k = v * 2 - 1,
      r = Math.sin(u * 2.49),
      w = r * (0.76 - 0.08 * u) + 0.037
    return [
      k * w,
      u * (1 - 0.146 * k * k - 0.034 * cos(k * 5.8)),
      0.34 * (1 - k * k) * r - 0.37 * u ** 5 + 0.09 * k * u + 0.036 * cos(11 * k) * u * u,
    ]
  })
}
function enamel(pipe) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: false,
    uniforms: { heroView: pipe.heroView },
    vertexShader: `varying vec2 coord; varying vec3 dye;varying vec3 n; varying vec3 eye;
 void main(){coord=uv;dye=instanceColor; n=normalMatrix*mat3(instanceMatrix)*normal;eye=(modelViewMatrix*instanceMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 coord;varying vec3 dye;varying vec3 n; varying vec3 eye; uniform vec3 heroView;
 void main(){
 vec2 delta=eye.xy*heroView.z/min(-.001,eye.z)-heroView.xy;
 if(eye.z>heroView.z-.46 && length(delta*vec2(1.,.65))<.79)discard;
 float h=coord.x,k=abs(coord.y*2.-1.);
 float flute=.81+.09*cos(11.*k+2.*h)+.05*cos(37.*k+5.*h);
 float lip=smoothstep(.965,.996,h)+.56*smoothstep(.964,.995,k);
 lip+=.21*exp(-abs(h-.922)*121.);

 vec3 N=normalize(n+vec3(.00001));
 float face=.32+.55*abs(dot(N,vec3(.21,.66,.719)));
 vec3 satin=dye*(.094+1.24*h*h)*flute*face;
 satin+=vec3(.46,.032,.019)*exp(-abs(h-.979)*32.);
 satin+=vec3(.52,.116,.044)*pow(max(.0001,abs(dot(N,vec3(.57,-.438,.693)))),16.)*.49;
 satin+=vec3(.56,.041,.023)*pow(max(.001,1.-abs(N.z)),4.)*h;
 gl_FragColor=vec4(satin+vec3(.97,.47,.189)*lip*lip,1.);
 }`,
  })
}
function instances(geo, mat, n, parent) {
  const m = new T.InstancedMesh(geo, mat, n)
  m.frustumCulled = false
  if (mat.isShaderMaterial) m.setColorAt(0, new T.Color())
  m.count = 0
  parent.add(m)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return m
}
function batch(m, o, color) {
  o.updateMatrix()
  m.setMatrixAt(m.count, o.matrix)
  if (color) m.setColorAt(m.count, color)
  m.count++
}
function flush(m) {
  m.instanceMatrix.needsUpdate = true
  if (m.instanceColor) m.instanceColor.needsUpdate = true
}

// Articulated stained-glass reliquary. Each lancet pivots out of the window
// on the last word. The red veins turn into the ribs of the funeral rose.
function windowLeaf() {
  const b = atelier(),
    lead = 0x281221
  function arch(u, v) {
    const w = 0.183 + 1.37 * sin(PI * u) ** 0.73
    return [v * w, 0.36 + 7.88 * u, 0.41 * sin(PI * u) - 0.26 * v * v]
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      for (let l = 0; l < 3; l++) {
        const colors = [0xb81b37, 0x731532, 0x431532, 0xd25f47, 0xffbd77, 0x842139]
        b.shape(
          surface(6, 3, (u, v) => arch((j + u) * 0.25, (s * (l + v)) / 3)),
          colors[(l + j * 2 + (s > 0 ? 0 : 1)) % 6],
        )
      }
    for (let j = 1; j <= 3; j++) {
      const path = []
      for (let i = 0; i <= 8; i++) path.push(arch(i / 8, (s * j) / 3))
      b.stem(path, j === 3 ? 0.095 : 0.046, j === 3 ? gold : lead, 1, 18)
    }
    for (let j = 1; j <= 3; j++)
      b.stem([arch(j / 4, 0), arch(j / 4, s * 0.5), arch(j / 4, s)], 0.054, lead, 1, 8)
    b.stem(
      [
        [0, 0.5, 0.4],
        [s * 0.79, 2.55, 0.68],
        [s * 0.86, 4.1, 0.64],
        [0, 6.48, 0.5],
      ],
      0.072,
      gold,
      0.44,
      18,
    )
  }
  b.gem(0, 4.71, 0.64, 0.33, 1.26, gold)
  b.gem(0, 4.71, 0.75, 0.26, 1.08, milk)
  b.gem(0, 8.29, 0, 0.22, 0.94, gold)
  b.stem(
    [
      [0, 0.6, 0.46],
      [0, 2.9, 0.7],
      [0, 4, 0.6],
    ],
    0.071,
    gold,
  )
  return b.finish()
}
function lancets(root) {
  const m = instances(
    windowLeaf(),
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    16,
    root,
  )
  const o = new T.Object3D(),
    c = new T.Color()
  return (t, opened, offset) => {
    m.rotation.y = offset
    m.visible = t < 27.1
    if (!m.visible) return
    m.count = 0
    const rush = smooth(25.01, 27.1, t)
    const hold = smooth(25.1, 26.6, t)
    const pause = hold
    for (let i = 0; i < 16; i++) {
      const b = (i * TAU) / 16,
        age = t - 25.16 - 0.042 * (i % 4)
      const shatter = smooth(0, 1.61, age),
        k = smooth(0.028 * (i % 8), 1.53, t) * (1 - shatter)
      const radius = 1 + 1.63 * rush + hold + shatter * 8
      o.position.set(
        -radius * sin(b),
        8.97 + radius * cos(b) - shatter * 6,
        -17.09 + 1.1 * rush + 5 * shatter,
      )
      o.rotation.set(0.15 - 0.55 * hold + shatter * 3, shatter * sin(i) * 2.1, b + shatter * 0.7, 'ZXY')
      o.scale.setScalar((1 + 0.3 * rush) * k)
      const heat = smooth(0, 0.12, age) - smooth(0.14, 0.73, age)
      c.setRGB(1.13 + 0.77 * opened + heat * 2, 0.82 + 0.29 * opened + heat, 0.78 + heat).multiplyScalar(
        (1 - 0.78 * pause * (1 - heat)) *
          (1 - 0.65 * smooth(2.32, 3.66, t) * (1 - smooth(25.08, 26.43, t))),
      )
      batch(m, o, c)
    }
    flush(m)
  }
}
export function bloodline(root, ritual, pipe, boss) {
  const group = new T.Group()
  root.add(group)
  const room = vespers(ritual),
    sky = reliquary(group),
    floor = marquetry(group),
    window = lancets(ritual)
  const petal = petalGeometry(),
    mat = enamel(pipe)
  const roses = instances(petal, mat, 64, group)
  const shards = instances(petal, mat, 80, group)
  const o = new T.Object3D(),
    m = new T.Quaternion(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    c = new T.Color()
  function bloom(x, y, z, yaw, tilt, size, open, white, clock) {
    m.setFromEuler(e.set(tilt, yaw, clock, 'YXZ'))
    for (let i = 0; i < 28; i++) {
      const layer = i < 6 ? 0 : i < 15 ? 1 : 2
      const b = (i * TAU) / [6, 9, 13][layer] + layer * 2.4
      const k = (0.36 + layer * 0.287) * size * (1 + 0.079 * sin(i * 5.01))
      o.position
        .set(-sin(b), cos(b), 0)
        .multiplyScalar(k * (0.21 + 0.18 * open))
        .applyQuaternion(m)
      o.position.x += x
      o.position.y += y
      o.position.z += z
      o.quaternion
        .copy(m)
        .multiply(
          q.setFromEuler(
            e.set(
              1.43 - open * (0.41 + layer * 0.367) + 0.13 * sin(i * 12.96),
              0.74 + 0.113 * sin(i * 9.7),
              b + 0.14 * sin(i * 4.8),
              'ZXY',
            ),
          ),
        )
      o.scale.set(0.86 * k, k * (0.96 + 0.044 * cos(i * 2.6)), 1.17 * k)
      c.setHex(white ? milk : layer === 0 ? 0xa00526 : layer === 1 ? 0xe31346 : 0x770524)
      batch(roses, o, c)
    }
  }
  const strikePoint = {}
  return (f, on, reduced) => {
    group.visible = on
    if (!on) return
    const a = f.cast,
      t = a.t,
      p = f.current,
      last = a.marks[a.fired - 1],
      age = last ? t - last.time : 10
    room(a, reduced)
    floor(a, p || last)
    window(t, smooth(25.12, 28.58, t), (a.apse ?? a.view) - a.view)
    roses.count = shards.count = 0
    sky(t, a.apse ?? a.view)
    // Match cut: her empty palm offers the same rose that comes back
    // after the final embrace. Its petals unlatch into the large window.
    if (t < 3.6) {
      const offer = smooth(0.36, 0.92, t) - smooth(1.29, 1.76, t)
      if (offer > 0)
        bloom(
          boss.hand.x + f.ox,
          boss.hand.y + 0.053,
          boss.hand.z + f.oz,
          a.view + PI - 0.41,
          -0.26,
          0.062 * offer,
          0.74,
          false,
          t,
        )
      const unfold = smooth(0.19, 1.81, t)
      const size = (4.72 + unfold * 2.46) * (1 - smooth(1.96, 3.57, t))
      const back = a.apse ?? a.view
      bloom(
        -sin(back) * 15.03,
        8.86,
        -cos(back) * 15.03,
        back,
        0,
        size,
        0.28 + unfold * 0.89,
        false,
        0.09 * t,
      )
    }
    // Twin sprays split at the shears. A successful cut unthreads the
    // physical knot along its stem, leaving the centre of the cut clear.
    if (last && age < 0.91 && (last.kind === 'scissors' || last.cut)) {
      const split = last.kind === 'scissors',
        spot = split ? last : last.knot
      for (let i = 0, n = split ? 20 : 14; i < n; i++) {
        const h = last.nodes[split ? i % 2 : 0].yaw
        const phase = age - 0.0047 * (i % 5)
        if (phase <= 0) continue
        const flight = 1 - (1 - Math.min(1, phase * 1.48)) ** 3
        const size =
          (smooth(0, 0.082, phase) - smooth(0.236, 0.83, phase)) * (0.23 + 0.16 * (1 + cos(i * 6.97)))
        const along = flight * (i % 4 < 2 ? 1 : -1) * (1.84 + sin(i * 7.12) * 1.38)
        const cross = flight * cos(i * 33.1) * 1.26
        const up = 1.34 + phase * (7.73 + cos(i * 4.23) * 3.13 - 6 * phase)
        o.position.set(
          spot.x + sin(h) * along + cos(h) * cross,
          up,
          spot.z + cos(h) * along - sin(h) * cross,
        )
        o.rotation.set(i + phase * 3, h + i * 2.36, i * 2.4 + phase * 3.45)
        o.scale.set(size * 0.66, size, size)
        batch(roses, o, c.setHex(split && i % 2 ? ruby : milk))
      }
    }
    if (p?.knot) {
      const k = p.knot
      bloom(
        k.x,
        0.9 + 0.091 * sin(4 * t),
        k.z,
        a.view,
        -0.72,
        1.21 * smooth(0, 0.36, t - p.start),
        p.locked ? 0.97 : 0.63,
        p.aligned,
        t * 0.25,
      )
    }
    if (p && p.time - t < 0.096) {
      const o = bladeContact(p, strikePoint)
      pipe.focusImpact(
        o.x - f.ox,
        p.petals ? 2.04 : 1,
        o.z - f.oz,
        t - p.time,
        p.petals ? 0.57 : 0.34,
        false,
      )
    }
    if (last && age < 1.12) {
      if (age < 0.31) {
        const source = bladeContact(last, strikePoint)
        pipe.focusImpact(
          source.x - f.ox,
          last.petals ? 2.04 : 1,
          source.z - f.oz,
          age,
          last.petals ? 0.57 : 0.34,
          false,
        )
      }
    }
    // The sister dissolves into the same ivory petals as a severed
    // knot. Only a single bud survives the fall into Kurome's hands.
    if (t > 33.24) {
      const S = sin(a.view),
        C = cos(a.view)
      const free = a.freed === 3
      const fall = smooth(35.58, 35.815, t)
      if (fall) {
        bloom(
          -S * 0.318,
          1.298,
          -C * 0.318,
          a.view + 2.12,
          -0.72,
          0.053 * fall * (1 - smooth(36, 36.26, t)),
          0.59,
          free,
          t * 0.42,
        )
      }
      for (let i = 0; i < 23; i++) {
        const release = i >= 12
        const delay = release ? 35.11 + 0.041 * (i - 12) : 33.26 + (i % 6) * 0.133
        const u = (t - delay) / (release ? 0.89 : 2.73)
        if (u < 0 || u > 1) continue
        const spin = i * 2.4
        const size = (release ? 0.031 : 0.059) * sin(u * PI) * (0.84 + 0.19 * cos(spin))
        const x = release ? -0.17 - 0.37 * u + 0.56 * sin(spin) * u : -1.36 - 0.46 * cos(spin)
        const z = release ? -0.26 + u * cos(spin) * 0.85 : 1.92 * sin(spin + u * 0.95)
        const y = release
          ? 1.49 + 0.035 * (i - 12) + 0.18 * sin(u * PI) - u * 0.46
          : 2.88 - 2.72 * u + 0.38 * cos(i * 2.8)
        o.position.set(x * C + z * S, y, z * C - x * S)
        o.rotation.set(spin + 2.4 * u, a.view + i * 0.33 + u * 2.83, i + u * 2.83)
        o.scale.set(size * 0.81, size, size)
        batch(shards, o, c.setHex(release && free ? milk : i % 5 ? ruby : gold))
      }
    }
    flush(roses)
    flush(shards)
  }
}

// Apsidal panorama set just inside the arcade. The shadow of a distant
// city is eaten by the dawn. Perspective changes with the free camera.
function reliquary(root) {
  const time = { value: 0 }
  const veil = mesh(
    surface(128, 12, (u, v) => {
      const angle = (u - 0.5) * 4.84
      return [16.88 * sin(angle), -14 + 45 * v, -16.88 * cos(angle)]
    }),
    new T.ShaderMaterial({
      uniforms: { time },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      vertexShader: `varying vec2 p;void main(){
     p=vec2((uv.x-.5)*81.6992,45.*uv.y-14.);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
      fragmentShader: `uniform float time; varying vec2 p;
    float hash(float x){return fract(sin(x*18.073)*4267.311);}
    float city(vec2 q,float seed){
      float n=floor(q.x);
      float h=hash(n+seed);
      float tower=abs(fract(q.x)-.5);
      float spire=q.y-(.18+h*3.28);
      float roof=1.-smoothstep(.27,.29,tower+max(0.,spire)*.071);
      float stair=1.-smoothstep(.21,.23,tower+max(0.,spire)*.055);
      float pinnacle=step(abs(tower-.31),.026)*step(spire,1.18);
      float port=abs(fract(q.x*6.+.5)-.5);
      float holes=step(port,.19)*step(-2.18,spire)*step(spire,-.27-2.9*port*port);
      float finial=max(step(tower,.009)*step(spire,4.68),step(abs(spire-4.33),.041)*step(tower,.085));
      float loft=step(abs(tower-.413),.041)*step(spire,-.55);
      float bridge=step(spire,-1.19-3.1*(tower-.5)*(tower-.5))*step(spire,-.16);
      float sill=step(abs(spire+2.41),.076)*step(tower,.309);
      float transept=step(tower,.39)*step(abs(spire),.16);
      return max(max(max(bridge,sill)*step(-2.55,spire),max(finial,pinnacle)),max(transept,max(roof,stair)))*(1.-.67*holes)+loft*.16;
    }
    void main(){
      float x=abs(p.x),y=p.y;
      float first=smoothstep(28.41,28.62,time)-smoothstep(28.72,29.62,time);
      float hold=smoothstep(30.47,31.89,time);
      float up=smoothstep(32.012,32.137,time);
      float dawn=smoothstep(25.47,27.24,time)*(1.-.96*hold);
      float fade=smoothstep(25.01,26.58,time)-smoothstep(32.77,33.62,time);
      float halo=exp(-.0045*(p.x*p.x+(y-9.)*(y-9.)));
      vec2 cloud=p*vec2(.43,1.27);
      float n=sin(cloud.x+.7*time+sin(cloud.y))+.36*cos(cloud.x*4.36-cloud.y*.51);
      float w=abs(p.x+.31*(y-11.));
      float shaft=.68+.18*cos(w*1.47)+.14*sin(.35*w+sin(w*3.));
      float fog=exp(-.23*abs(y-6.+n));
      float light=dawn*(.27+halo*.9+fog*.51)*(.54+.46*shaft);
      vec3 night=vec3(.009,.002,.019);
      vec3 amber=mix(vec3(.69,.073,.082),vec3(1.73,.789,.38),halo*halo);
      vec3 air=night+amber*(light+1.3*first*shaft);
      vec3 day=mix(vec3(1.36,.018,.057),vec3(2.,1.32,.74),min(1.,fog*.57+halo*.9+.21*shaft));
      air=mix(air,day*(1.-.72*smoothstep(32.28,33.57,time)),up);
      float chapel=city(vec2(p.x*.37,y-1.39),2.);
      float street=city(vec2(p.x*.24+.71,y+.52),7.);
      float row=city(vec2(p.x*.19+.19,y+1.36),81.);
      float houses=max(street*.84,chapel*.49);
      air=mix(air,night,houses*(1.-.46*up));
      air=mix(air,night,row*.91);
      float ribs=abs(fract(p.x*.082+.5)-.5);
      float w2=abs(ribs-.35);
      float arch=step(14.8-44.*ribs*ribs,y);
      float tracery=step(abs(y-14.43+44.*ribs*ribs),.14);
      float columns=max(1.-smoothstep(.023,.026,w2),step(.49,ribs));
      float portal=max(max(arch,columns),tracery);
      float gothic=length(vec2(ribs*12.2,y-10.81));
      float ribs2=abs(fract(atan(y-10.813,12.2*ribs+.001)*1.90986)-.5);
      float foil=abs(gothic-2.27+.753*ribs2*ribs2*4.);
      float inlay=abs(gothic-.61+.36*ribs2);
      float outer=abs(gothic-2.91);
      float filigree=max(max(1.-smoothstep(.023,.087,foil),1.-smoothstep(.053,.12,outer)),1.-smoothstep(.032,.085,inlay));
      portal=max(portal,filigree*.88);
      float niche=abs(fract(p.x*.41)-.5);
      portal=max(portal,.73*step(10.8,y+6.*niche*niche)*step(2.93,gothic));
      air=mix(air,night,.83*portal);
      // Wings eclipse the windows first. Let shafts from behind the
      // shattered glass rake the silhouette, not the player's eye.
      float tear=smoothstep(32.083,32.29,time)*(1.-smoothstep(32.81,33.57,time));
      vec2 centre=vec2(p.x,y-10.36+3.73*smoothstep(32.54,33.2,time));
      float reach=length(centre);
      float a=atan(centre.y,centre.x+.00001);
      float st=.5+.5*sin(14.*a+.63*sin(4.*a)+time*.18+1.23*cos(9.*a));
      float sunbeam=st*st*(.51+.23*cos(37.*a)+.21*sin(19.*a));
      float tint=exp(-.0048*reach*reach);
      vec3 aureole=mix(vec3(.26,.002,.044),vec3(2.6,1.47,.61),min(1.,tint*(.72+sunbeam*.84)));
      aureole+=vec3(1.86,1.33,.78)*exp(-reach*.147)*(.63+sunbeam);
      air=mix(air,aureole,tear*(1.-smoothstep(9.,25.,reach)));
      air*=1.-smoothstep(8.,31.,x)*.83;
      // Dark ribs frame the backlight; the underlying sunrise shows
      // through the open lancets rather than washing out the lead.
      air*=1.-.64*portal*up*smoothstep(5.,12.,x);
      air+=amber*first*.18*halo;

      air+=vec3(.67,.222,.07)*(step(abs(w2-.029),.003)+.33*step(abs(outer-.19),.026))*(dawn+up);
      float mist=exp(-.48*abs(y+.27+.34*n));
      air+=mix(vec3(.83,.051,.038),vec3(1.71,.47,.23),up)*mist*(dawn+first+up);
      gl_FragColor=vec4(air,fade*(1.-smoothstep(15.,35.,x)));
    }`,
    }),
    root,
  )
  veil.renderOrder = -3
  return (t, yaw) => {
    veil.visible = t > 25 && t < 33.63
    veil.rotation.y = yaw
    time.value = t
  }
}
