import * as T from 'three'
import { V, TAU } from '../mesh.js'
import { wash } from '../lunarch/sumi.js'
import { unfurl } from './aster.js'

const { sin, cos, min, max, abs } = Math
const skin = /*glsl*/ `
attribute vec4 style;
varying vec4 type;
varying vec3 posVS;
void main(){
 type=style;
 st=uv;
 posVS=(modelViewMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*vec4(posVS,1.);
}`
const colour = /*glsl*/ `
uniform float clock;
uniform vec3 heroView;
varying vec4 type;
varying vec3 posVS;
uniform sampler2D plate;
void main(){
 float shape=type.x,dye=type.y,alpha=type.z,seed=type.w;
 float t=clock+seed, u=st.x, y=st.y, x=abs(y);
 float orchid=min(1.,dye), sun=max(0.,dye-1.);
 vec3 blue=mix(vec3(.031,.53,1.56),vec3(.34,.16,1.37),orchid);
 vec3 edge=mix(vec3(.18,1.45,1.96),vec3(.67,.64,1.73),orchid);
 vec3 hot=mix(vec3(2.4,2.8,3.2),vec3(3.28,2.13,1.09),sun);
 blue=mix(blue,vec3(1.34,.56,.21),sun);
 edge=mix(edge,vec3(1.97,1.39,.72),sun);
 vec3 col;
 if(shape<.5){
   float gleam=1.-abs(fract(.83*u-.77*t)-.5)*2.;
   col=mix(blue*.48,edge,.21+.61*gleam)+hot*.49*smoothstep(.86,.99,gleam);
   alpha*=.79+.21*gleam;
 } else if(shape<1.5){
   // A prismatic cut with a polished white edge and a transparent body.
   // The turquoise split moves up the blade; the return edge is gold.
   vec2 uv=vec2(.91*u-.83*clock,.15*y+seed);
   vec2 ripples=texture2D(atlas,uv).rg;
   float wave=texture2D(atlas,uv*vec2(.74,3.2)+ripples*.048).r;
   float h=y-.29+.1*(wave-.5)+.28*(u-.46);
   float lobe=exp(-12.*(u-.72)*(u-.72));
   float flare=exp(-65.*(u-.84)*(u-.84));
   float seam=line(h,.021+.071*lobe);
   float mirror=line(h+.22,.016)*smoothstep(.24,.57,ripples.r);
   float hair=line(h-.36-.25*(wave-.55),.013);
   float hotEdge=exp(-abs(h)*6.9);
   float copper=clamp(dye+.39*smoothstep(.78,1.,u)-.36*(1.-u),0.,1.);
   vec3 aqua=mix(vec3(.018,.19,1.13),vec3(.006,.83,1.17),smoothstep(.04,.58,u));
   vec3 melt=mix(aqua,vec3(1.21,.62,.29),copper);
   float glass=texture2D(atlas,uv*vec2(.74,5.3)).g;
   float split=exp(-19.*abs(h+.57-.16*glass));
   col=mix(vec3(.012,.037,.41),melt,.31+.43*glass+.29*hotEdge);
   col+=vec3(.03,.54,1.14)*lobe*(.38+.39*wave)+melt*.56*split;
   col+=mix(vec3(.78,2.24,3.01),vec3(2.26,1.53,.86),copper)*
          (seam+.27*hotEdge*lobe+.42*mirror+.29*hair);
   col+=vec3(.17,.56,.97)*flare*hotEdge;
   float torn=smoothstep(-1.,-.17,y+.62*(glass-.39)+.29*(ripples.r-.6));
   alpha*=clamp(.069*torn+.18*lobe*torn+seam+.74*hotEdge+.54*mirror+.39*hair+.24*split,0.,1.)
       *(1.-smoothstep(.77,.985,x));
 } else if(shape<2.5) {
   // Four beveled facets refract the scene in opposite directions. A
   // smaller suspended cut stone tumbles in the depth of each mirror.
   float k=1.-abs(2.*u-1.);
   vec2 p=vec2(y*k,2.*u-1.);
   vec2 q=vec2(p.x+p.y,p.x-p.y);
   float facet=sign(q.x*q.y);
   vec2 n=texture2D(atlas,p*.34+vec2(dye,.18*clock)).rg;
   vec2 screen=gl_FragCoord.xy/max(vec2(1.),resolution);
   vec2 offset=vec2(p.x,p.y*facet)*.063+(n-.5)*.027;
   vec3 glass=texture2D(plate,clamp(screen+offset,.002,.998)).rgb;
   float rim=max(abs(q.x),abs(q.y));
   float corner=smoothstep(.49,.93,max(abs(p.x),abs(p.y)));
   float linework=line(rim-.94,.008)+.49*line(rim-.877,.004);
   float gleam=exp(-21.*abs(rim-.91));
   float refraction=exp(-34.*abs(q.x+.51*sin(5.*t)+n.r*.21));
   float a=clock*2.4+dye;
   vec2 g=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
   vec2 cut=abs(g*vec2(.87,1.24));
   float trace=line(cut.x+cut.y-.5,.006)+.77*line(max(cut.x,cut.y)-.302,.004);
   float wall=exp(-13.*abs(abs(p.x)-.84+.2*abs(p.y)));
   float blade=exp(-23.*abs(abs(p.y)-.81+.32*abs(p.x)));
   vec2 z=abs(p);
   float bead=sqrt(z.x+.0001)+sqrt(z.y+.0001);
   float radius=.27+.58*seed;
   float star=1.-smoothstep(radius*.51,radius,bead);
   float ring=exp(-48.*abs(bead-radius*.89));
   float beam=exp(-abs(p.y)*31.-abs(p.x)*2.7)+.54*exp(-abs(p.x)*43.-abs(p.y)*3.9);
   float depth=abs(abs(q.x)-.66)+abs(abs(q.y)-.66);
   float split=line(abs(q.x)-.65,.007)*smoothstep(.34,.67,max(z.x,z.y));
   float prism=exp(-23.*abs(rim-.76+.047*sin(3.*a)+.057*n.r));
   vec3 iris=mix(vec3(.004,.013,.117),vec3(.032,.021,.32),smoothstep(.1,.76,rim));
   col=iris+glass*vec3(.18,.29,.54)*(.68+.39*facet);
   col+=blue*(.17*n.r+.091*facet+.14*gleam+.33*refraction+.29*prism);
   col+=edge*(.34*linework+.61*trace+.077*gleam+.41*split+exp(-11.*depth));
   col+=hot*(.31*linework+corner*(.24*gleam+.36*wall+.29*blade));
   col+=vec3(.027,1.11,1.81)*(seed*(.71*prism+.43*rim+beam)+.36*ring);
   col+=vec3(2.79,3.21,3.96)*(star+.89*beam*seed);
   alpha*=.936+.084*gleam+.05*n.r+.19*refraction;
 } else if(shape<3.5) {
   // Optical path between the two mirrors. A wide, faint region of
   // displaced background with a sharp front travelling across it.
   vec2 screen=gl_FragCoord.xy/max(vec2(1.),resolution);
   vec2 n=texture2D(atlas,vec2(u*.72-clock*.8,y*.44+seed)).rg;
   vec3 glass=texture2D(plate,clamp(screen+vec2(.041*(n.r-.5),.084*y),.002,.998)).rgb;
   float front=exp(-77.*abs(u-seed));
   float shaft=exp(-12.*x);
   float lip=line(x-.94,.007);
   col=glass*vec3(.33,.39,.86)+vec3(.014,.072,.41);
   col+=blue*(.49*shaft+.41*lip)+edge*(.78*lip+.7*front);
   col+=hot*(line(y,.013)+.79*front*shaft);
   alpha*=.37+.51*lip+.5*front+.64*shaft;
 } else if(shape>5.5) {
   // The feathered edge left behind after the large facets peel away.
   vec2 n=texture2D(atlas,vec2(u*.59-.37*clock,.19*y+.27*seed)).rg;
   float v=y-.19+.47*(u-.48)+.38*(n.x-.5);
   float rim=line(x-.93,.018)+.41*line(v-.42,.009);
   float spine=exp(-13.*abs(v+.21));
   float fire=exp(-9.*abs(u-1.53*(clock-4.02)+.07*seed-.1*y));
   float notch=smoothstep(.18,.52,n.y+.22*u-.19*v);
   vec3 enamel=mix(vec3(.018,.03,.61),vec3(.003,.47,1.19),clamp(u+.46*n.x-.36*dye,0.,1.));
   col=enamel*(.52+.81*n.x+.61*fire)+edge*(spine+.51*rim);
   col+=vec3(1.41,1.63,2.14)*(.42*rim+.18*line(v,.024)+.26*fire);
   alpha*=.39+.37*notch+.51*rim+.23*spine;
 } else if(shape>4.5) {
   // Looking into the polished hollow of a water lens. A sliver of
   // the inverted arena crosses the blue silvering before the launch.
   float h=2.*u-1.;
   vec2 p=vec2(y*sqrt(max(.0,1.-h*h)),h);
   float r=length(p), rim=exp(-29.*abs(r-.91));
   vec2 n=texture2D(atlas,.46*p+vec2(seed,.26*clock)).rg;
   vec2 screen=gl_FragCoord.xy/max(resolution,vec2(1.));
   vec3 image=texture2D(plate,clamp(screen-.14*p,.002,.998)).rgb;
   float gleam=exp(-64.*abs(p.x*.69+p.y+.67+.19*n.r));
   float glint=line(r-.94,.018)+line(r-.77-.065*p.x,.012)*smoothstep(.3,.77,n.y);
   float spark=exp(-24.*abs(p.x)*1.4-5.*abs(p.y))+exp(-48.*abs(p.y)-4.*abs(p.x));
   col=vec3(.004,.009,.098)+image*vec3(.031,.043,.21)+blue*(.23*r*r+.47*gleam);
   col+=edge*(.69*rim+.33*glint+.4*gleam)+hot*(glint*.53+spark*(.2+sun));
   col+=vec3(.031,.61,1.94)*exp(-9.*r)*sun;
 } else {
   float shaft=texture2D(atlas,vec2(.13*u-.08*clock,y*.42+.05*clock+seed)).g;
   float fog=texture2D(atlas,vec2(.47*u,.19*y+seed-.19*clock)).r;
   col=mix(vec3(.003,.047,.18),vec3(.23,.79,1.36),shaft);
   float core=exp(-3.8*x*x)*dye;
   col+=vec3(.29,1.06,1.77)*shaft*fog+core*vec3(1.72,2.14,2.27);
   alpha*=exp(-3.2*x*x)*(1.-smoothstep(.48,1.,x))*(.18+1.28*shaft*shaft)*(.31+fog);
   alpha+=type.z*core*.57;
 }
 if(shape>.5) {
   alpha*=smoothstep(.001,.11,4.*u*(1.-u));
   vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
   alpha*=1.-.85*(1.-smoothstep(.27,.79,length(gap*vec2(1.,.64))))*smoothstep(-.19,.19,posVS.z-heroView.z);
 }
 paint(col,alpha,shape<.5?.019:.061);
}`

// A batch of closed elliptic tubes. Each station has a spine and a
// transverse axis in world metres. No camera-facing cards or flat planes.
export function volumes(root, pipe, clock, name, capacity, n, sides, order, pigment = colour) {
  const rings = n + 1,
    span = rings * sides,
    g = new T.BufferGeometry()
  function buffer(key, width) {
    const a = new T.BufferAttribute(new Float32Array(capacity * span * width), width)
    g.setAttribute(key, a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const pos = buffer('position', 3),
    pen = buffer('style', 4),
    uv = buffer('uv', 2)
  const xs = [],
    ys = [],
    idx = []
  for (let j = 0; j < sides; j++) {
    xs.push(cos((TAU * j) / sides))
    ys.push(sin((TAU * j) / sides))
  }
  for (let i = 0; i < capacity; i++)
    for (let j = 0; j < rings; j++)
      for (let m = 0; m < sides; m++) {
        const a = i * span + j * sides + m,
          b = a + 1 - (m === sides - 1 ? sides : 0)
        uv.setXY(a, j / n, xs[m])
        if (j < n) idx.push(a, b, a + sides, b, b + sides, a + sides)
      }
  g.setIndex(idx)
  const mesh = wash(
    root,
    pipe,
    pipe.staffAtlas,
    name,
    order,
    g,
    pigment,
    { clock, plate: pipe.sceneColor },
    'varying vec2 st;\n' + skin,
  )
  mesh.material.side = T.FrontSide
  const points = Array.from({ length: rings }, () => new V()),
    width = new Float32Array(rings)
  const normal = new V(),
    side = new V(),
    tangent = new V(),
    up = new V(0, 1, 0)
  let count = 0
  return {
    n,
    points,
    width,
    clear() {
      count = 0
      mesh.visible = false
    },
    finish(shape, dye, alpha, seed, axis = up, thickness = 0.28, twist = 0, axes = null) {
      if (count >= capacity || alpha < 0.003) return
      const offset = span * count++
      for (let j = 0; j <= n; j++) {
        const p = points[j],
          u = j / n
        tangent.subVectors(points[min(n, j + 1)], points[max(0, j - 1)]).normalize()
        side.copy(axes ? axes[j] : axis)
        normal.crossVectors(tangent, side)
        if (normal.lengthSq() < 1e-7) {
          if (abs(tangent.x) < 0.8) normal.set(1, 0, 0)
          else normal.set(0, 1, 0)
          normal.cross(tangent)
        }
        normal.normalize()
        side.crossVectors(normal, tangent).normalize()
        const angle = u * twist,
          c = cos(angle),
          b = sin(angle)
        for (let m = 0; m < sides; m++) {
          const k = offset + j * sides + m
          const h = width[j] * (xs[m] * c - ys[m] * thickness * b)
          const w = width[j] * (xs[m] * b + ys[m] * thickness * c)
          pos.setXYZ(
            k,
            p.x + side.x * h + normal.x * w,
            p.y + side.y * h + normal.y * w,
            p.z + side.z * h + normal.z * w,
          )
          pen.setXYZW(k, shape, dye, alpha, seed)
        }
      }
    },
    draw() {
      mesh.visible = count > 0
      if (!count) return
      g.setDrawRange(0, count * n * sides * 6)
      pos.clearUpdateRanges()
      pen.clearUpdateRanges()
      pos.addUpdateRange(0, count * span * 3)
      pen.addUpdateRange(0, count * span * 4)
      pos.needsUpdate = pen.needsUpdate = true
    },
  }
}

const iceVert = /*glsl*/ `
uniform vec4 exitPlanes[12];
varying float planted;
varying float exitDistance;
varying vec2 st;
varying vec3 normalVS;
varying vec3 localP;
varying vec3 params;
${unfurl}
void main(){
  params=instanceColor;
  planted=step(1.5,params.z);
  params.z-=2.*planted;
  mat2 turn=hinge(position,params.z);
  localP=hinged(position,turn);
  vec4 p=instanceMatrix*vec4(localP,1.);
  exitDistance=dot(exitPlanes[gl_InstanceID],p);
  normalVS=normalMatrix*mat3(instanceMatrix)*vec3(turn*normal.xy,normal.z);
  st=uv;
  gl_Position=projectionMatrix*modelViewMatrix*p;
}`
const iceFrag = /*glsl*/ `
uniform sampler2D coloring;
varying float exitDistance;
varying float planted;
varying vec3 normalVS;
varying vec3 localP;
varying vec3 params;
void main(){
 if(exitDistance<0.)discard;
 vec3 tint=texture2D(coloring,st).rgb;
 vec3 n=normalize(normalVS+1e-5);
 float f=1.-abs(n.z);
 float w=texture2D(atlas,localP.xy*vec2(1.24,.51)).g;
 float h=step(.48,tint.g)+.75*smoothstep(.57,.94,w);
 vec3 core=mix(vec3(.006,.054,.23),vec3(.098,.019,.31),params.y);
 vec3 glint=mix(vec3(.15,.81,1.37),vec3(.65,.43,1.46),params.y);
 float sparkle=exp(-29.*abs(.12+n.y*.59+n.x*.71));
 float gold=smoothstep(.026,.21,tint.r-tint.b);
 vec3 enamel=mix(tint*glint*.58,vec3(1.05,.63,.21)*tint.r,gold);
 vec3 col=core*(.36+.71*w)+enamel+glint*(f*f*.62+.072*h)+vec3(.83,1.12,1.57)*sparkle;
 col+=vec3(.84,1.27,1.65)*line(localP.x,.005)*step(.18,localP.y);
 col+=vec3(.67,1.84,2.78)*(1.-smoothstep(0.,.043,exitDistance));
 if(planted>.5){
   // Silvering and a narrow seam in the reflection left by Still Water.
   float bevel=abs(n.x*.53+n.y*.71+n.z*.44);
   float high=smoothstep(.14,.82,bevel);
   float streak=line(abs(localP.x)-.019,.003)*step(.32,localP.y);
   float band=exp(-12.*abs(localP.y-.36*localP.x-.23));
   float steel=step(.43,tint.b);
   float throat=1.-smoothstep(.014,.055,abs(localP.x));
   vec3 shade=mix(vec3(.012,.014,.34),vec3(.005,.39,1.55),high);
   col=shade*(.52+.89*w)+vec3(.017,1.19,2.47)*(.08+f*f+.23*h+.52*band+.45*streak);
   col+=vec3(.17,.31,.68)*steel;
   col=mix(col,vec3(2.31,1.02,.21)*(.53+high),gold*.89);
   col+=vec3(.07,.18,.36)*params.z*throat;
   col+=vec3(1.51,2.44,3.32)*(.61*sparkle+.78*line(localP.x,.004));
   col+=vec3(.27,.04,.41)*params.y;
 }
 paint(col,params.x,.04);
}`

// The same forged mesh as the sword in the glove, including its guard.
export function phantoms(root, pipe, rig) {
  // Clip each passing blade at its own aperture. A positive constant
  // passes the entire sword in the other casts that share this draw.
  const exitPlanes = new Float32Array(12 * 4)
  const mesh = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Six refractions',
    52,
    rig.blade.geometry,
    iceFrag,
    { exitPlanes: { value: exitPlanes }, coloring: { value: rig.enamel } },
    iceVert,
    12,
  )
  mesh.material.side = T.FrontSide
  mesh.material.depthWrite = true
  const matrix = new T.Matrix4(),
    x = new V(),
    y = new V(),
    z = new V(),
    scale = new V()
  const color = new T.Color()
  mesh.setColorAt(0, color)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  return {
    clear() {
      mesh.count = 0
      mesh.visible = false
    },
    sword(start, end, front, dye, opacity, open = 0.53, centre = null, normal = null, planted = false) {
      if (opacity < 0.015 || mesh.count === 12) return
      y.subVectors(end, start)
      const length = y.length() / 1.346
      y.normalize()
      x.crossVectors(y, front).normalize()
      z.crossVectors(x, y)
      matrix
        .makeBasis(x, y, z)
        .scale(scale.set(length * (planted ? 0.95 : 1.18), length, length * 1.12))
        .setPosition(start)
      const offset = mesh.count * 4
      if (centre && normal) {
        normal.toArray(exitPlanes, offset)
        exitPlanes[offset + 3] = -normal.dot(centre)
      } else {
        exitPlanes.fill(0, offset, offset + 3)
        exitPlanes[offset + 3] = 1
      }
      mesh.setMatrixAt(mesh.count, matrix)
      // Openness is in [0, 1]. Use [2, 3] to select the planted
      // reflection in the same instance batch as the other swords.
      mesh.setColorAt(mesh.count++, color.setRGB(opacity, dye, planted ? open + 2 : open))
    },
    draw() {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    },
  }
}

const shardVert = /*glsl*/ `
varying vec2 st;
varying vec3 params;
varying vec3 N;
void main(){
 st=uv;
 params=instanceColor;
 N=normalMatrix*mat3(instanceMatrix)*normal;
 vec3 drop=position;
 #ifdef WATER_DROP
 if(instanceColor.z>1.5){
    float u=position.y;
    float phase=instanceColor.y*20.+instanceColor.z*6.;
    drop.xz*=.77+.32*u+.12*sin(9.*u+phase);
    drop.x+=.4*(1.-u*u)*sin(4.*u+phase);
    drop.z+=.24*sin(3.*u+phase);
 }
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(drop,1.);
}`
const shardFrag = /*glsl*/ `
varying vec3 params,N;
void main(){
 float edge=1.-abs(normalize(N+1e-5).z);
 vec3 tint=mix(vec3(.15,.68,1.58),vec3(1.21,.62,1.94),min(1.,params.y));
 tint=mix(tint,vec3(2.8,1.52,.71),max(0.,params.y-1.));
 float k=params.z;
 vec3 rgb=tint*(.08+.41*edge+.47*k)+vec3(.66,.88,.97)*(.82*k*k+.51*edge*edge);
 paint(rgb,params.x,.029);
}`
const bubbleFrag = /*glsl*/ `
varying vec3 params,N;
uniform sampler2D plate;
void main(){
 vec3 n=normalize(N+1e-5);
 float f=1.-abs(n.z);
 float k=f*f;
 float gleam=exp(-32.*length(n.xy-vec2(-.45,.62)));
 if(params.z>1.5){
   vec2 uv=gl_FragCoord.xy/max(resolution,vec2(1.));
   vec2 ray=clamp(uv+.041*n.xy,.002,.998);
   vec3 refr=texture2D(plate,ray).rgb;
   float edge=smoothstep(.26,.77,f);
   float sun=1.-smoothstep(.04,.36,abs(n.y+.63+.18*n.x));
   vec3 body=mix(vec3(.006,.044,.31),vec3(.04,.56,1.38),sun*.87+k*.13);
   paint(.48*refr+body+vec3(.51,1.1,1.65)*edge+vec3(2.4)*gleam,params.x*(.45+.55*edge),.043);
   return;
 }
 vec3 c=mix(vec3(.017,.057,.192),vec3(.15,1.27,1.91),k);
 c+=vec3(.77,.45,.74)*smoothstep(.48,.87,-n.y)+gleam*vec3(3.,3.,3.);
 paint(c,params.x*(.067+k*1.46+gleam),.033);
}`
export function fragments(root, pipe, bubbles = false) {
  const capacity = bubbles ? 124 : pipe.touch ? 380 : 900
  const g = bubbles ? new T.SphereGeometry(1, 12, 8) : new T.OctahedronGeometry(1, 0)
  const mesh = wash(
    root,
    pipe,
    pipe.staffAtlas,
    bubbles ? 'Air under glass' : 'Facets and spray',
    69,
    g,
    bubbles ? bubbleFrag : shardFrag,
    bubbles ? { plate: pipe.sceneColor } : {},
    bubbles ? '#define WATER_DROP\n' + shardVert : shardVert,
    capacity,
  )
  mesh.material.side = T.FrontSide
  const m = new T.Matrix4(),
    scale = new V(),
    c = new T.Color(),
    q = new T.Quaternion(),
    y = new V(0, 1, 0),
    axis = new V()
  mesh.setColorAt(0, c)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  return {
    clear() {
      mesh.count = 0
      mesh.visible = false
    },
    put(p, dir, w, h, dye, alpha, heat = 1) {
      if (mesh.count >= capacity || alpha < 0.003) return
      q.setFromUnitVectors(y, axis.copy(dir).normalize())
      mesh.setMatrixAt(mesh.count, m.compose(p, q, scale.set(w, h, bubbles ? w : w * 0.68)))
      mesh.setColorAt(mesh.count++, c.setRGB(alpha, dye, heat))
    },
    draw() {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    },
  }
}
