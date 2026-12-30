import * as T from 'three'
import { V, TAU } from '../mesh.js'
import { wash } from '../lunarch/sumi.js'
import { unfurl } from './rig.js'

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
vec2 drift(vec2 p,float time){
  vec2 curl=texture2D(atlas,p*.64).ba-.5;
  float t0=fract(time),t1=fract(time+.5);
  return mix(texture2D(atlas,p+.138*curl*t0).rg,texture2D(atlas,p+.138*curl*t1).rg,abs(2.*t0-1.));
}
void main(){
  float shape=type.x,dye=type.y,alpha=type.z,seed=type.w;
  float t=clock+seed, u=st.x, y=st.y, x=abs(y);
  float k=4.*u*(1.-u);
  float orchid=min(1.,dye), sun=max(0.,dye-1.);
  vec3 dark=mix(vec3(.003,.015,.108),vec3(.039,.006,.121),orchid);
  vec3 shade=mix(vec3(.008,.061,.31),vec3(.071,.026,.29),orchid);
  vec3 azure=mix(vec3(.024,.472,.87),vec3(.32,.17,.98),orchid);
  vec3 edge=mix(vec3(.34,1.33,1.91),vec3(.89,.74,1.89),orchid);
  vec3 hot=vec3(2.07,2.54,3.23);
  azure=mix(azure,vec3(.87,.45,.19),sun);
  edge=mix(edge,vec3(1.97,1.39,.72),sun);
  hot=mix(hot,vec3(4.63,3.48,2.41),sun);
  float soft=.043;
  vec3 col;
  if(shape<.5){
    float pulse=1.-abs(fract(.83*u-.77*t)-.5)*2.;
    float gleam=smoothstep(.14,.87,pulse);
    col=mix(azure*.68,edge,.13+.51*gleam)+hot*.51*smoothstep(.85,.99,pulse);
    alpha*=.85+.15*gleam;
    soft=.019;
  } else {
    vec2 uv=vec2(u*.92-t*.44,y*.26+seed);
    vec2 n=drift(uv,t*1.07);
    float g=texture2D(atlas,uv*vec2(2.31,3.75)+n*.12).g;
    float chop=(n.r-.49)*.55+(g-.49)*.43;
    float star=texture2D(atlas,uv*vec2(3.,1.21)-n*.046).r;
    float veins=smoothstep(.57,.81,star+.21*g);
    float grain=texture2D(atlas,vec2(uv.x*.55,uv.y*8.+.17*n.g)).g;
    if(shape<1.5){
      // Swept edge, airy reverse face and a drowned violet belly.
      float y1=y+.29*chop;
      float leading=y1-.71;
      float steel=line(leading,.048)+.42*line(leading+.108,.012);
      float silver=line(leading-.17,.02)*smoothstep(.38,.64,g);
      float split=smoothstep(.44,.59,grain+.16*chop);
      float burn=smoothstep(.15,.93,y1+.18*split);
      float crest=exp(-6.2*abs(leading));
      col=mix(dark,shade,clamp(.65+chop,0.,1.));
      col=mix(col,azure,.72*burn+.14*veins);
      col+=edge*(crest*.61+silver+.14*veins*split)+hot*.77*steel;
      alpha*=smoothstep(-.98,.18,y1+.33*split+.23*chop)*(.54+.34*burn+.17*split);
      alpha*=1.-smoothstep(.69,.98,u+.15*chop);
    } else if(shape<2.5){
      // The water body bends the opaque light behind it. White water
      // lives inside the folded surface and gets thinner at its lips.
      float w=y+.54*chop+.077*sin(23.*u+t*7.);
      float foam=abs(w)-.69+.19*(grain-.5);
      float rim=line(foam,.047)+.41*line(foam+.113,.017);
      float spume=smoothstep(.55,.77,veins*.39+grain*.38+abs(w)*.31);
      float spark=smoothstep(.124,.39,chop)*smoothstep(.14,.73,star);
      vec3 glass=texture2D(plate,clamp(gl_FragCoord.xy/max(vec2(1.),resolution)+.04*(n-.5),.002,.998)).rgb;
      col=mix(dark,shade,smoothstep(.06,.72,n.r))+.106*min(glass,vec3(.41,.67,.85));
      col+=azure*(.019+spume*.41+veins*.13+.26*x*x);
      col+=edge*(.25*rim+.37*spark+spume*.69);
      col+=hot*.43*line(foam,.026)*smoothstep(.37,.74,star);
      alpha*=smoothstep(.19,.63,.43+n.r-.61*x+.19*grain)*(.64+.35*spume);
      alpha*=1.-smoothstep(.71,1.,abs(w)-.18*spark);
      soft=.12;
    } else if(shape<3.5){
      // Branching vanes with a vein down one edge and broken barbs.
      float p=y+.28*chop;
      float shaft=line(p-.31,.027)+.28*line(p-.2,.013);
      float barbs=fract(19.*u-2.9*y+1.31*n.r);
      float crest=smoothstep(.81,.98,barbs)*smoothstep(.15,.81,x);
      float iridescence=.5+.5*sin(12.*u+seed*4.+2.*grain-3.7*clock);
      col=mix(dark,shade,.19+.74*iridescence);
      col=mix(col,azure,clamp(.05+.34*iridescence+.33*chop,0.,1.));
      col+=edge*(.05*veins+.19*crest+.53*line(p-.88,.034))+
           hot*(.47*shaft+.23*line(p+.85,.018)*grain);
      col*=.32+.79*smoothstep(.13,.81,u);
      col+=mix(vec3(.21,.59,.88),vec3(1.39,.73,.29),iridescence)*line(p+.43,.014)*smoothstep(.36,.83,grain);
      alpha*=1.-smoothstep(.71,1.11,x-.32*chop+barbs*.119);
    } else if(shape<4.5){
      float w=y+.12*chop;
      float core=line(w,.041)+.44*line(w-.12,.018);
      float rim=line(abs(w)-.61,.027);
      float a=exp(-abs(w)*5.4);
      col=mix(dark,azure,a)+edge*(rim*.34+.057*veins+.23*a)+hot*core;
      alpha*=(.2+.72*a+.28*rim+.15*grain)*(1.-smoothstep(.61,.96,abs(w)));
    } else if(shape<5.5){
      // Soft caustic shafts projected down from the water surface.
      float sunbeam=texture2D(atlas,vec2(y*.82+.04*clock+seed,.18*u-.09*clock)).r;
      col=mix(vec3(.016,.091,.32),vec3(.31,.89,1.28),sunbeam);
      alpha*=(1.-smoothstep(.03,1.,x))*(.41+1.39*sunbeam*sunbeam);
    } else {
      // Separate the three dispersive faces along the descending edge.
      // A rotating bevel leads the glass into silhouette at the end.
      float fold=y+.17*chop;
      float warm=smoothstep(-.6,.2,fold);
      float bright=exp(-7.*abs(fold-.037));
      float gold=line(fold-.08,.009)+.23*line(fold-.17,.019);
      float white=line(fold-.66,.013);
      vec3 indigo=vec3(.032,.013,.18);
      vec3 rose=mix(vec3(.11,.007,.13),vec3(.93,.068,.19),smoothstep(.17,.8,fold));
      vec3 tide=mix(indigo,vec3(.052,.49,1.2),smoothstep(.29,.94,-fold));
      col=mix(tide,rose,warm)+vec3(.49,.36,.61)*bright;
      col+=vec3(2.,1.45,.93)*gold+vec3(1.11,1.64,2.)*(.41*white+.19*veins);
      col*=.79+.39*grain;
      alpha*=(1.-smoothstep(.73,.97,x))*(.95-.69*x*x);
    }
    alpha*=smoothstep(.001,.13,k);
    vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
    alpha*=1.-.85*(1.-smoothstep(.27,.79,length(gap*vec2(1.,.64))))*smoothstep(-.19,.19,posVS.z-heroView.z);
  }
  float dz=room();
  col+=edge*.34*(1.-smoothstep(.002,.19,dz));
  paint(col,alpha,soft);
}`

// A batch of closed elliptic tubes. Each station has a spine and a
// transverse axis in world metres. No camera-facing cards or flat planes.
export function volumes(root, pipe, clock, name, capacity, n, sides, order) {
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
    colour,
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
attribute vec3 color;
varying vec2 st;
varying vec3 normalVS;
varying vec3 tint;
varying vec3 localP;
varying vec3 params;
${unfurl}
void main(){
  params=instanceColor;
  tint=color;
  localP=hinged(position,uv.y,params.z);
  vec4 p=instanceMatrix*vec4(localP,1.);
  normalVS=normalMatrix*mat3(instanceMatrix)*normal;
  st=uv;
  gl_Position=projectionMatrix*modelViewMatrix*p;
}`
const iceFrag = /*glsl*/ `
varying vec3 normalVS;
varying vec3 tint;
varying vec3 localP;
varying vec3 params;
void main(){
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
 paint(col,params.x,.04);
}`

// The same forged mesh as the sword in the glove, including its guard.
export function phantoms(root, pipe, rig) {
  const mesh = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Six refractions',
    52,
    rig.blade.geometry,
    iceFrag,
    {},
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
    sword(start, end, front, dye, opacity, open = 0.53) {
      if (opacity < 0.015 || mesh.count === 12) return
      y.subVectors(end, start)
      const length = y.length() / 1.346
      y.normalize()
      x.crossVectors(y, front).normalize()
      z.crossVectors(x, y)
      matrix
        .makeBasis(x, y, z)
        .scale(scale.set(length * 1.18, length, length * 1.12))
        .setPosition(start)
      mesh.setMatrixAt(mesh.count, matrix)
      mesh.setColorAt(mesh.count++, color.setRGB(opacity, dye, open))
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
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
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
void main(){
 vec3 n=normalize(N+1e-5);
 float f=1.-abs(n.z);
 float k=f*f;
 float gleam=exp(-32.*length(n.xy-vec2(-.45,.62)));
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
    {},
    shardVert,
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
