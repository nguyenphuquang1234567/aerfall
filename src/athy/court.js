import * as T from 'three'
import { rng, TAU } from '../mesh'
import { smooth } from '../combat'
const { sin, cos, PI } = Math
// Bake repeated architectural sections once. Each section has a single
// vertex-colour draw regardless of the number of individual mouldings.
export function builder() {
  const pts = [],
    colors = [],
    idx = [],
    tmp = new T.Object3D(),
    v = new T.Vector3(),
    tint = new T.Color()
  function add(shape, color, x, y, z, sx = 1, sy = 1, sz = 1, rz = 0, ry = 0, rx = 0) {
    const base = pts.length / 3,
      attr = shape.attributes.position
    tmp.position.set(x, y, z)
    tmp.scale.set(sx, sy, sz)
    tmp.rotation.set(rx, ry, rz, 'YXZ')
    tmp.updateMatrix()
    tint.set(color)
    for (let j = 0; j < attr.count; j++) {
      v.fromBufferAttribute(attr, j).applyMatrix4(tmp.matrix)
      pts.push(v.x, v.y, v.z)
      const c = shape.attributes.color
      if (c) colors.push(tint.r * c.getX(j), tint.g * c.getY(j), tint.b * c.getZ(j))
      else colors.push(tint.r, tint.g, tint.b)
    }
    if (shape.index) for (const i of shape.index.array) idx.push(i + base)
    else for (let j = 0; j < attr.count; j++) idx.push(j + base)
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
  return { add, finish }
}
export const box = new T.BoxGeometry(),
  gem = new T.OctahedronGeometry(),
  reed = new T.CylinderGeometry(0.85, 1, 1, 24),
  spire = new T.ConeGeometry(1, 1, 24)
const gold = 0xffc57c,
  cream = 0xffebd5,
  plum = 0x683654,
  rose = 0xd98689,
  lapis = 0x3f426e
function arcade() {
  const b = builder(),
    add = b.add
  const moulding = new T.TorusGeometry(0.438, 0.055, 7, 22)
  const flute = new T.CylinderGeometry(0.031, 0.046, 1, 5)
  const loop = new T.TorusGeometry(0.32, 0.019, 5, 22)
  for (const x of [-3.48, 3.48]) {
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      add(flute, 0xf0baa0, x + 0.317 * sin(a), 3.39, 0.317 * cos(a), 1, 4.73, 1)
    }
    for (const y of [1, 1.14, 5.84, 5.97, 6.39, 8.49])
      add(moulding, gold, x, y, 0, 1, 1, 1, 0, 0, PI * 0.5)
    for (let j = 0; j < 6; j++)
      add(loop, gold, x + 0.33 * sin((j * PI) / 3), 6.81, 0.37, 0.48, 1.81, 1, (j * PI) / 3)
    add(reed, cream, x, 4.73, 0, 0.35, 9.46, 0.35)
    for (const y of [0.14, 0.48, 0.74, 6.15, 8.1, 8.34, 8.73, 9.06]) {
      const r = y === 0.14 || y > 8.6 ? 0.67 : 0.46
      add(reed, y === 0.48 || y === 8.73 ? plum : gold, x, y, 0, r, 0.23, r)
    }
    add(spire, lapis, x, 12, 0, 0.72, 6.2, 0.72)
    add(gem, gold, x, 15.3, 0, 0.18, 0.97, 0.18)
    for (const sign of [-1, 1]) add(gem, rose, x + 0.47 * sign, 7.08, 0, 0.075, 1.15, 0.11)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 1.28
      for (const [j, r] of [
        [0, 4.61],
        [1, 4.26],
        [2, 4.05],
      ]) {
        add(
          box,
          [cream, plum, gold][j],
          side * (-1.26 + r * cos(a)),
          6.32 + r * sin(a),
          0,
          j === 0 ? 0.52 : 0.13,
          0.39,
          0.57 - j * 0.07,
          -side * a,
        )
      }
    }
    for (let i = 1; i <= 5; i++) {
      const x = side * (3.24 - 0.425 * i),
        y = 7.45 + 0.48 * i
      add(gem, gold, x, y, 0, 0.085, 1.43, 0.11)
      add(gem, i % 2 ? 0xffedcf : 0x8cefff, x, y - 1.62, 0, 0.15, 0.32, 0.14)
    }
    for (let j = 0; j < 7; j++) {
      const x = side * (j + 0.5) * 0.45
      add(reed, cream, x, 0.73, 0, 0.07, 1.31, 0.07)
      add(loop, gold, x, 0.74, 0.09, 0.61, 1.38, 1)
      add(gem, rose, x, 0.79, 0.12, 0.106, 0.24, 0.12)
    }
  }
  add(box, plum, 0, 0.14, 0, 7.1, 0.3, 0.54)
  add(box, gold, 0, 1.32, 0, 7.1, 0.14, 0.46)
  add(gem, gold, 0, 10.57, 0, 0.74, 1.32, 0.52)
  add(gem, 0xc43461, 0, 10.53, 0.43, 0.39, 0.96, 0.31)
  return b.finish()
}
export function tower() {
  const b = builder()
  const r = new T.LatheGeometry(
    [
      [0.0, 0],
      [1, 0],
      [0.89, 0.7],
      [0.75, 6],
      [1, 6.1],
      [0.96, 6.58],
      [0.83, 6.7],
      [0.81, 8.41],
      [0.98, 8.53],
      [0.99, 8.63],
      [0, 8.63],
    ].map((p) => new T.Vector2(...p)),
    16,
  )
  const turret = new T.LatheGeometry(
    [
      [0, 0],
      [1.19, 0],
      [1.16, 0.11],
      [0.74, 0.43],
      [0.43, 1.11],
      [0.18, 2.56],
      [0.07, 3.65],
      [0, 3.87],
    ].map((p) => new T.Vector2(...p)),
    16,
  )
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.75,
      z = Math.abs(i) * 0.96,
      h = 1.03 + 0.38 * cos(i * 3.24) + 0.61 * (i === 0)
    b.add(r, 0xffd6bb, x, 0, z, 1.37, h, 1.37)
    for (const y of [5.98, 6.74, 8.47]) b.add(reed, gold, x, h * y, z, 1.36, 0.149, 1.36)
    b.add(turret, lapis, x, h * 8.55, z, 1.46, h * 1.45, 1.46)
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.491
      b.add(box, 0x663152, x + 1.09 * sin(a), h * 7.64, z + 1.09 * cos(a), 0.22, h * 1.27, 0.146, 0, a)
      b.add(gem, 0xffdea1, x + 1.18 * sin(a), h * 7.6, z + 1.18 * cos(a), 0.117, h * 0.68, 0.124, 0, a)
      b.add(gem, gold, x + 1.32 * sin(a), h * 8.62, z + 1.32 * cos(a), 0.146, 0.58, 0.16, 0, a)
    }
    b.add(gem, gold, x, h * 14.06, z, 0.136, 1.16, 0.136)
  }
  return b.finish()
}
const noise = `
float hash(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));v+=dot(v,v.yzx+19.19);return fract((v.x+v.y)*v.z);
}
float cloud(vec2 q){
 vec2 f=fract(q);f=f*f*(3.-2.*f);vec2 i=floor(q);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}`
const weather = `
 uniform vec3 skyAxis;
 uniform float sun, dark,time, doom,rift,stroke,lake,invertSong;
 float fBm(vec2 v){
  mat2 R=mat2(.8,.6,-.6,.8);
  float f=.48*cloud(v);
  v=R*v*2.13; f+=.26*cloud(v);
  v=R*v*2.16; f+=.14*cloud(v);
  v=R*v*2.18; f+=.08*cloud(v);
  return f+.04*cloud(v*2.1);
 }
 vec3 heavens(vec3 d){
   float h=smoothstep(-.08,.76,d.y);
   vec2 st=d.xz/max(.16,d.y+.136)*1.6+vec2(time*.012,0.);
   float f=fBm(st+.61*cloud(st*.86));
   vec3 peach=mix(vec3(1.17,.54,.365),vec3(.139,.215,.69),h);
   float l=max(.001,dot(d,vec3(-.456,.284,-.843)));
   peach+=vec3(1.63,.98,.43)*(pow(l,15.)*.69+smoothstep(.991,.992,l));
   vec3 c=mix(peach,mix(vec3(.68,.31,.436),vec3(1.12,.84,.714),smoothstep(.42,.65,f)),smoothstep(.43,.61,f)*.79);
   if(dark<.001)return c;
   vec2 stars=vec2(atan(d.z,d.x+.00001),d.y)*117.;
   vec2 cell=fract(stars)-.5;
   float sparkle=hash(floor(stars));
   float star=smoothstep(.87,.996,sparkle)*exp(-length(cell)*17.);
   star+=step(.997,sparkle)*exp(-abs(cell.x*cell.y)*230.)*max(0.,.59-length(cell));
   if(lake>.5) {
     float lon=atan(d.x,d.z+.00001);
     float arch=.32+.16*sin(lon*4.+time*.23)+.13*cloud(d.xz*8.);
     float ribbon=exp(-abs(d.y-arch)*8.6);
     float shaft=cloud(vec2(lon*121.+time*.18,d.y*2.5));
     vec3 aurora=mix(vec3(.023,.49,.62),vec3(.84,.106,.36),invertSong);
     vec3 night=mix(vec3(.062,.051,.195),vec3(.006,.005,.044),smoothstep(.1,.67,d.y));
     night+=aurora*ribbon*(.16+.55*shaft)+vec3(.71,.46,.59)*exp(-abs(d.y)*11.)*(.54+f*.71);
     night+=mix(vec3(.16,.36,.75),vec3(.93,.18,.039),invertSong)*exp(-3.8*length(d-skyAxis));
     return mix(c,night+star*vec3(2.31,2.72,3.44)+sun*vec3(.93,.44,.18),dark);
   }
   if(doom<.5){
     // Beneath the broken edge, the same sky continues into the void.
     float v=abs(d.y);
     vec2 glass=d.xz/(v+.24)+vec2(.031*time,.12*v);
     float velvet=fBm(glass*3.+.86*cloud(glass*3.72));
     vec3 horizon=mix(vec3(.004,.002,.031),vec3(.069,.034,.22),velvet);
     horizon=mix(horizon,vec3(1.46,.42,.255),exp(-v*9.4)*(.68+.48*velvet));
     vec3 back=vec3(.14,.38,.86)*exp(-length(d-skyAxis)*3.66);
     float seam=exp(-abs(.56-velvet)*37.);
     horizon+=vec3(.49,.16,.72)*seam*(.12+.57*stroke);
     vec2 p=vec2(dot(d,vec3(skyAxis.z,0.,-skyAxis.x)),d.y-skyAxis.y);
     float a=atan(p.y,p.x+.0001);
     float dust=fBm(vec2(a*14.,1.67*length(p)-time*.28));
     horizon+=back*(.12+.91*dust*dust)+vec3(.12,.32,.78)*exp(-abs(velvet-.59)*12.)*dust;
     return mix(c,horizon+back+star*vec3(2.18,2.42,3.21),dark);
   }
   vec3 hell=mix(vec3(.671,.057,.019),vec3(.052,.001,.021),h);
   hell=mix(hell,vec3(.033,.001,.011),smoothstep(.36,.65,f));
   hell+=vec3(1.67,.32,.047)*exp(-abs(f-.44)*28.)*.52+star*vec3(1.95,.49,.033);
   vec3 sky=hell;
   float fracture=d.y-skyAxis.y+dot(d,vec3(-skyAxis.z,0.,skyAxis.x))*.49;
   vec3 arc=normalize(skyAxis+vec3(.0,sign(fracture)*sun*.42,.0));
   float r=length(d-arc);
   vec2 p=vec2(dot(d,vec3(skyAxis.z,0.,-skyAxis.x)),d.y-skyAxis.y);
   float a=atan(p.y,p.x+.0001);
   float radius=mix(.314,.382,doom)+stroke*.086;
   float radial=fBm(vec2(a*5.37,r*3.12-time*.36));
   float plasma=doom*radial;
   float crest=exp(-abs(r-radius)*14.);
   float sunray=pow(max(.001,radial),3.)*3.*exp(-abs(r-radius)*3.2);
   float marble=fBm(p*13.+2.*cloud(p*7.));
   vec3 disc=mix(vec3(.82,1.28,1.57)*(.69+.52*marble),vec3(.029,.0,.026)*marble,doom);
   vec3 tint=mix(vec3(.16,.64,.91),vec3(1.4,.26,.024),doom);
   sky=mix(sky+tint*(crest+.37*sunray+.23),disc,1.-smoothstep(radius-.003,radius+.003,r));
   sky+=tint*(exp(-abs(r-radius)*137.)*2.2+(plasma*plasma)*crest*6.3);
   sky+=smoothstep(.5,.68,f)*mix(vec3(.15,.29,.74),vec3(.58,.037,.013),doom)*(.66+.76*radial);
   float split=1.-smoothstep(.0,.01+sun*.42,abs(fracture));
   sky=mix(sky,vec3(1.21,.49,.16)*(.26+sunray+crest),sun*.56);
   sky+=sun*vec3(2.9,1.87,.79)*split*(.31+1.78*radial);
   return mix(c,sky,dark);
 }`
export function winterGarden(scene) {
  const group = new T.Group()
  scene.add(group)
  const dark = { value: 0 },
    time = { value: 0 },
    contact = { value: new T.Vector4() },
    sun = { value: 0 }
  const uniforms = {
    dark,
    time,
    contact,
    fallen: { value: new T.Vector4() },
    tresses: { value: Array.from({ length: 6 }, () => new T.Vector3()) },
    sun,
    skyAxis: { value: new T.Vector3() },
    lake: { value: 0 },
    invertSong: { value: 0 },
    doom: { value: 0 },
    rift: { value: 0 },
    stroke: { value: 0 },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(96, 48, 26),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;${noise}${weather}
 void main(){gl_FragColor=vec4(heavens(normalize(dir+vec3(.00001))),1.);}`,
    }),
  )
  group.add(sky)
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: `varying vec3 col,wp,n;void main(){vec4 p=vec4(position,1.);n=normal;col=color;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
 #endif
 wp=(modelMatrix*p).xyz;n=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 col,wp,n;uniform float dark,sun;
 void main(){vec3 N=normalize(n+vec3(.00001));float l=dot(N,vec3(-.54,.69,-.43));
 float shine=pow(max(.0001,abs(dot(N,normalize(cameraPosition-wp+vec3(.00001))))),15.);vec3 c=col*mix(vec3(.37,.28,.49),vec3(1.42,1.09,.86),.22+.78*smoothstep(-.41,.55,l));
 float d=length(wp-cameraPosition);
 c+=vec3(.34,.215,.13)*shine; c=mix(c,vec3(.86,.54,.54),smoothstep(12.,53.,d)*.86);
 c=mix(c,c*vec3(.15,.22,.45)+vec3(.022,.009,.051),dark);
 gl_FragColor=vec4(c+sun*vec3(.43,.21,.08),1.);}`,
  })
  const arches = new T.InstancedMesh(arcade(), mat, 16),
    city = new T.InstancedMesh(tower(), mat, 24)
  const tmp = new T.Object3D()
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    tmp.position.set(38 * sin(a), -9 + 4 * cos(i * 37), 38 * cos(a))
    tmp.rotation.y = a + PI
    tmp.scale.setScalar(1.1 + 0.34 * sin(i * 81))
    tmp.updateMatrix()
    city.setMatrixAt(i, tmp.matrix)
    if (i >= 16) continue
    const u = (i * TAU) / 16
    tmp.scale.setScalar(1)
    tmp.position.set(17.45 * sin(u), -0.38, 17.45 * cos(u))
    tmp.rotation.y = u + PI
    tmp.updateMatrix()
    arches.setMatrixAt(i, tmp.matrix)
  }
  group.add(arches, city)
  // Cull per arcade bay and skyline segment. A single instanced sphere
  // for the whole courtyard would draw the rows behind the lens too.
  const clip = new T.Frustum(),
    vp = new T.Matrix4(),
    sphere = new T.Sphere()
  function bays(obj) {
    obj.geometry.computeBoundingSphere()
    obj.frustumCulled = false
    return Array.from({ length: obj.count }, (_, i) => {
      const m = new T.Matrix4()
      obj.getMatrixAt(i, m)
      return m
    })
  }
  const facades = bays(city),
    colonnades = bays(arches)
  function cull(obj, sections, c) {
    if (!obj.visible) return
    let n = 0
    for (const m of sections) {
      // The camera can cross the colonnade when following a long thrust.
      // Remove only bays whose inward face is behind the camera plane.
      if (obj === arches) {
        const x = c.position.x - group.position.x,
          z = c.position.z - group.position.z
        if (x * m.elements[12] + z * m.elements[14] > 15.44 * 17.45) continue
      }
      sphere.copy(obj.geometry.boundingSphere).applyMatrix4(m)
      sphere.center.add(group.position).add(obj.position)
      if (clip.intersectsSphere(sphere)) obj.setMatrixAt(n++, m)
    }
    obj.count = n
    obj.instanceMatrix.needsUpdate = true
  }
  const floor = new T.Mesh(
    new T.CircleGeometry(18, 128).rotateX(-PI / 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `uniform float dark;varying vec2 q;varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;q=position.xz*(1.+2.6*dark);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;varying vec3 wp;uniform vec4 contact,fallen;uniform vec3 tresses[6];${noise}${weather}
 float fillet(float d,float w){float aa=clamp(fwidth(d),.003,.08);return 1.-smoothstep(w,w+aa,abs(d));}
 void main(){
 vec2 p=vec2(q.x+q.y,q.y-q.x)*.385;
 float r=length(q),a=atan(q.y,q.x+.000001);
 vec2 tile=abs(fract(p)-.5);
 float edge=max(tile.x,tile.y),tileid=mod(floor(p.x)+floor(p.y),2.);
 float vein=cloud(q*.62+cloud(q*1.86)*.3);
 vec3 c=mix(vec3(.246,.121,.199),vec3(.338,.209,.297),tileid)*(.87+.26*vein);
 c*=1.-.24*fillet(edge-.491,.006);
 float fleur=abs(cos(a*8.));
 float gold=fillet(r-13.45,.046)+fillet(r-12.98,.026)+fillet(r-12.77,.011)+fillet(r-11.95-fleur*.73,.022);
 gold+=fillet(r-3.12,.02)+fillet(r-2.71*fleur-.27,.018)+fillet(r-3.45,.035);
 float petal=abs(2.*fract(a*10.185916)-1.);
 gold+=fillet(abs(r-13.21)+petal*.20-.175,.009);
 c=mix(c,vec3(.24,.087,.155),smoothstep(12.76,12.8,r));
 c=mix(c,vec3(.99,.643,.32),min(1.,gold));
 float reflection=smoothstep(.8,1.,cos(a*16.))*.10+.074*smoothstep(-.4,.64,cos(a*16.));
 c+=reflection*vec3(.83,.74,.56)*smoothstep(3.,14.,r);
 c*=mix(1.,.73,smoothstep(.64,.72,cos(a*16.+sin(r*.44)*2.))*smoothstep(4.,11.,r));

 float marbling=fBm(q*.54+vein*2.1);
 c*=.77+marbling*.36;
 c+=vec3(.33,.22,.132)*exp(-abs(marbling-.52)*93.)*smoothstep(.39,.57,vein);
 float tracery=abs(sin(a*8.));
 float daisy=fillet(r-(7.7+2.43*tracery),.031)+fillet(r-(7.86+2.45*tracery),.017)+fillet(r-(7.58+2.19*tracery),.011);
 daisy+=fillet(r-4.07-1.11*abs(sin(8.*a)),.02)+fillet(r-10.77,.025);
 c=mix(c,vec3(.871,.51,.236),min(1.,daisy*.75));
 if(dark>.001){
   if(lake<.5 && doom<.5 && r>13.56+(1.-dark)*52.)discard;
   float a12=abs(fract(a*1.909859+.5)-.5);
   float pane=fillet(a12-.39*sin(r*.49),.013)+fillet(a12-.32*sin(r*.88),.011);
   float brass=fillet(r-8.41,.035)+fillet(r-8.65,.037)+fillet(r-13.39,.066);
   vec3 obsidian=mix(vec3(.012,.003,.052),vec3(.093,.041,.19),marbling);
   vec3 glass=mix(vec3(.033,.16,.41),vec3(.57,.02,.19),.5+.5*cos(6.*a+r*.57));
   obsidian+=glass*(.067+marbling*.31)*(.38+.56*smoothstep(.21,.86,vein));
   obsidian+=vec3(.53,.33,.31)*(pane*.34+brass*1.36+gold*.51);
   obsidian+=gl_FragCoord.y*.00001+vec3(.31,.26,.58)*smoothstep(10.,13.54,r)*(.19+.36*marbling);
   vec3 lava=mix(vec3(.015,.001,.019),vec3(.17,.019,.041),marbling);
   float scar=abs(sin(a*13.+.47*sin(r*1.86)+cloud(q*2.)*2.8))*min(2.,.32+r*.32);
   float gouge=(exp(-scar*32.)+.28*exp(-scar*4.)+exp(-abs(marbling-.511)*96.)*.57);
   lava+=gouge*vec3(1.72,.243,.024)*(.28+rift*1.47+stroke*.65);
   lava+=vec3(1.,.5,.08)*sun*.43;
   if(lake>.5){
     vec2 uv=q*vec2(.66,4.6);
     float ripple=cloud(uv+sin(time*1.2+uv.y*.3)+vein);
     float reflection=dot(q,vec2(skyAxis.z,-skyAxis.x))+(ripple-.5)*4.;
     float crown=exp(-abs(reflection)*.31)*(.17+.84*ripple);
     vec3 water=mix(vec3(.009,.058,.14),vec3(.035,.008,.089),invertSong)*(.55+.74*vein);
     water+=crown*mix(vec3(.041,.38,.55),vec3(.61,.091,.13),invertSong)*smoothstep(.28,.87,ripple);
     water+=vec3(.17,.52,.82)*smoothstep(.82,.91,ripple)*.56+vec3(.79,.66,.46)*brass;
     water+=smoothstep(9.,24.,r)*vec3(.074,.12,.21)*(.54+ripple);
     c=mix(c,water,dark);
   }else c=mix(c,mix(obsidian,lava,doom)+vec3(.16,.27,.39)*gold,dark);
 }

 float d1=length((q-contact.xy)*vec2(.96,1.24)),d2=length((q-contact.zw)*vec2(1.,1.55));
 if(fallen.w<0.){
   c*=1.-.61*exp(-d1*d1*2.2)-.48*exp(-d2*d2*3.);
 }else{
   // Contact moves from the shoes to the length of the gown. The detached
   // head casts a tighter, darker shadow as it approaches the surface.
   vec2 axis=contact.zw-contact.xy, rel=q-contact.xy;
   float along=clamp(dot(rel,axis)/max(.001,dot(axis,axis)),.0,1.);
   vec2 offset=rel-axis*along;
   float body=mix(.63*exp(-d1*d1*2.3),.79*exp(-dot(offset,offset)*(4.7+along*3.1)),fallen.w);
   vec2 h=q-fallen.xz;
   float proximity=1.-smoothstep(.16,1.38,fallen.y);
   float head=proximity*(.47*exp(-dot(h,h)*16.)+.51*exp(-dot(h,h)*66.));
   float hair=0.;
   if(fallen.y<1.2 && dot(h,h)<2.56){
     for(int i=0;i<6;i++){
       vec3 lock=tresses[i];
       vec2 d=wp.xz-lock.xz;
       float close=1.-smoothstep(.035,.54,lock.y);
       float shade=.43*close*exp(-dot(d,d)*mix(8.,27.,close));
       hair+=(1.-hair)*shade;
     }
   }
   c*=max(.09,(1.-body)*(1.-head)*(1.-hair));
 }
 gl_FragColor=vec4(c+sun*vec3(.46,.27,.16),1.);
 }`,
    }),
  )
  group.add(floor)
  const hemi = new T.HemisphereLight(0xffede2, 0xce99bd, 1.68),
    key = new T.DirectionalLight(0xffdec6, 1.56)
  key.position.set(-7, 11, 6)
  group.add(hemi, key)
  // Backdrop snow, with depth tests and a clear inner combat floor.
  const rand = rng(11225),
    snow = new T.InstancedMesh(gem, new T.MeshBasicMaterial({ color: 0xffefd5 }), 310)
  const seeds = Float32Array.from({ length: snow.count * 4 }, rand)
  group.add(snow)
  snow.frustumCulled = false
  function update(f, c, night, day, reduced, boss) {
    const a = f.cast ?? f.lastStroke,
      doom = a?.id === 'verdict'
    uniforms.lake.value = a?.id === 'swan' ? 1 : 0
    uniforms.invertSong.value =
      a?.id === 'swan' ? smooth(7.91, 8.94, a.t) * (1 - smooth(14.18, 15.29, a.t)) : 0
    uniforms.doom.value = doom ? 1 : 0
    uniforms.rift.value = doom ? smooth(13, 15, a.t) : 0
    uniforms.stroke.value = a?.ultimate ? smooth(a.beats.at(-1) - 0.11, a.beats.at(-1) + 0.48, a.t) : 0
    uniforms.skyAxis.value.set(-(a?.s || 0), doom ? 0.55 : 0.46, -(a?.c ?? 1)).normalize()
    sky.position.copy(c.position)
    sky.position.x += f.ox
    sky.position.z += f.oz
    arches.visible = city.visible = night < 0.96
    arches.position.y = -22 * smooth(0.21, 0.98, night)
    city.position.y = -31 * smooth(0.21, 0.98, night)
    floor.scale.setScalar(1 + night * 2.6)
    time.value = f.clock
    dark.value = night
    sun.value = day
    group.position.set(-f.ox, 0, -f.oz)
    clip.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse))
    cull(arches, colonnades, c)
    cull(city, facades, c)
    const fallen = uniforms.fallen.value
    if (f.state === 'won') {
      const m = boss.head.matrixWorld.elements
      const weight = 1 - smooth(0.14, 1.24, boss.focus.y)
      if (boss.head.visible) {
        const locks = uniforms.tresses.value
        for (let i = 0; i < locks.length; i++)
          locks[i].copy(boss.hairContacts[i]).applyMatrix4(boss.root.matrixWorld)
      }
      fallen.set(m[12] + f.ox, boss.head.visible ? m[13] : 2, m[14] + f.oz, weight)
      contact.value.set(f.ox, f.oz, f.ox + boss.focus.x, f.oz + boss.focus.z)
    } else {
      fallen.w = -1
      contact.value.set(f.ox, f.oz, f.x, f.z)
    }
    for (let i = 0; i < snow.count; i++) {
      const t = f.clock * (reduced ? 0.16 : 1),
        j = i * 4,
        u = seeds[j] * TAU,
        d = seeds[j + 1] * 15 + 7
      const h = 16 - ((seeds[j + 2] * 16 + t * (0.48 + 0.47 * seeds[j + 3])) % 16)
      tmp.position.set(sin(u) * d + 0.47 * sin(u + t), h, cos(u) * d)
      tmp.scale.set(0.024, 0.047, 0.013)
      tmp.rotation.set(t + u, i, t * 0.79)
      tmp.updateMatrix()
      snow.setMatrixAt(i, tmp.matrix)
    }
    snow.instanceMatrix.needsUpdate = true
  }
  return { group, update }
}
