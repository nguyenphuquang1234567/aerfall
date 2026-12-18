import * as T from 'three'
import { surface, mesh } from '../mesh'
import { smooth } from '../combat'

// The ink is the contract with the player. Only the cloth above it moves.
// Coordinates are relative to the centre of the theatre, never to the camera.
const uniforms = `
uniform vec2 A,B,C,axis,viewport;
uniform vec3 heroView,catchAt;
uniform float age,clock,triple,radius,trap,still,appear;
uniform sampler2D depthMap,grain;
varying vec3 pt,view;
varying vec2 tex;
`
const shared =
  uniforms +
  `
float lin(float z){return 10.8/max(.001,180.-z*179.94);}
float ink(float x,float w){return 1.-smoothstep(w,w+max(.0001,fwidth(x)),abs(x));}
const vec3 cream=vec3(2.69,1.46,.78), ruby=vec3(1.56,.015,.064),wine=vec3(.38,.007,.046),coal=vec3(.028,.005,.031);
float arc(vec2 e,vec2 x){return e.x*x.y-e.y*x.x;}
float dist(vec2 x,vec2 a,vec2 b){
 vec2 edge=b-a;
 return length(x-a-edge*clamp(dot(x-a,edge)/max(1.e-6,dot(edge,edge)),0.,1.));
}
float gap(){
 vec2 screen=gl_FragCoord.xy/max(viewport,vec2(1.));
 return lin(texture2D(depthMap,screen).x)-lin(gl_FragCoord.z);
}
float peak(){return (smoothstep(-.021,.009,age)-smoothstep(.039,.19,age))*(1.-.58*still);}
`
const floorFrag =
  shared +
  `
uniform vec2 shadow;
uniform float hover;
void main(){
 vec2 x=pt.xz;
 float sep=gap();
 if(sep<-.001||length(x)>13.93)discard;
 vec2 q=vec2(dot(x-A,axis),dot(x-A,vec2(-axis.y,axis.x)));
 q.y*=.82;
 float sector=fract(atan(q.y,q.x+.000001)*1.909859317);
 float d=length(q)-radius*(1.-.70*sector*(1.-sector));
 float hot=peak();
 vec2 g=(A+B+C)/3.;
 vec2 p=q;
 float seam=0.;
 if(triple>.5){
   vec3 test=vec3(arc(B-A,x-A),arc(C-B,x-B),arc(A-C,x-C));
   float inside=float(min(test.x,min(test.y,test.z))>0.||max(test.x,max(test.y,test.z))<0.);
   float edge=min(dist(x,A,B),min(dist(x,B,C),dist(x,C,A)));
   d=edge*(1.-2.*inside)-radius;
   seam=ink(edge,.026);
   p=x-g;
 }
 float shade=exp(-dot(x-shadow,x-shadow)/(1.6+hover))*max(.13,.62-hover*.1);
 float opacity=(1.-smoothstep(.018,.09,d))*appear*(1.-smoothstep(.073,mix(.23,.46,triple),age));
 if(opacity+shade<.008)discard;
 float r=length(p);
 float a=atan(p.y,p.x+.000001);
 float ribs=abs(fract(a*1.909859+.5)-.5);

 float thread=ink(ribs*r,.021);
 float net=ink(fract(r*1.16/(1.-.70*ribs*(1.-ribs))+.5)-.5,.016);
 float pearl=ink(d+.27,.019);
 float fold=ink(d+.49+.12*cos(8.*a),.017);
 float noise=texture2D(grain,x*.092+.02*clock).x;
 float progress=1.-smoothstep(-1.08,-.21,age);
 float wet=1.-smoothstep(-.13,.13,d+progress*radius);
 vec3 fill=mix(coal,wine,.19+.32*wet+.18*noise);
 fill+=ruby*(.33*thread+.26*net+.46*seam+.085*fold);
 fill+=cream*(.18*pearl+.06*net*thread);
 // Heraldic hourglass and its gold setting.
 float hour=abs(p.x)-.65*abs(p.y);
 float symbol=max(hour,abs(p.y)-.81);
 fill=mix(fill,ruby*.41,1.-smoothstep(-.025,.026,symbol));
 fill+=cream*.52*ink(symbol,.017);
 float hem=ink(d,.018);
 float crest=ink(d+.12,.009);
 fill+=mix(vec3(1.8,.15,.13),cream,.37)*hem+cream*crest*.19;
 fill+=ruby*exp(-5.*abs(d))*.26;
 fill+=hot*(cream*(.11+.15*thread+.18*net)+ruby*(.18+wet*.16));
 fill*=1.-shade*.44;
 gl_FragColor=vec4(min(mix(coal,fill,opacity),vec3(3.9)),max(.92*opacity,shade));
}`
// A tent of scalloped silk pulled off the set. Twelve gores follow the
// true triangle (or the recurved scallops of a bite), not a radial decal.
const clothVert =
  uniforms +
  `
vec2 hem(float u){
 if(triple>.5){
    float h=fract(u)*3.;
    return h<1.?mix(A,B,h):h<2.?mix(B,C,h-1.):mix(C,A,h-2.);
 }
 float k=fract(u*12.);
 vec2 fore=vec2(-axis.y,axis.x)/.82;
 vec2 dir=axis*cos(u*6.283185)+fore*sin(u*6.283185);
 return A+radius*(1.-.70*k*(1.-k))*dir;
}
void main(){
 float i=uv.x*12.,j=min(11.,floor(i)),k=i-j,v=uv.y;
 float seed=sin(7.43*j+1.);
 vec2 centre=mix(A,(A+B+C)/3.,triple);
 float drop=smoothstep(-.28,-.074,age);
 float lift=smoothstep(-.05,.215,age);
 float reel=smoothstep(.076,.43+.039*seed,age);
 float slack=sin(3.141593*k)*.15;
 vec2 edge=hem(uv.x);
 vec2 x=mix(centre,edge,(v+slack*(v*v-v))*(1.-reel*.81));
 float reach=length(edge-centre);
 if(triple>.5){
    // Give the web width even for coincident anchors.
    vec2 aim=vec2(cos(uv.x*6.283185),sin(uv.x*6.283185));
    x+=mix(aim,normalize(edge-centre+vec2(.0001)),smoothstep(.06,1.71,reach))*v*radius*(1.-reel*.8);
 }
 float summit=mix(.12+.39*drop+1.77*lift, .19+.69*drop+3.18*lift,triple);
 float y=.04+summit*(1.-v)*(1.-2.2*slack)+.13*sin(3.141593*v);
 y+=reel*v*(1.6+.4*seed+triple*1.42);
 // Pull the tent peak towards the trapped figure as the sword turns.
 float close=smoothstep(.0,.33,age)*triple;
 x+=close*(catchAt.xz-centre)*(1.-v*.41);
 y*=1.-.27*still;
 pt=vec3(x.x,y,x.y);
 tex=uv;
 view=(modelViewMatrix*vec4(pt,1.)).xyz;
 gl_Position=projectionMatrix*vec4(view,1.);
}`
const clothFrag =
  shared +
  `
void main(){
 float z=gap();
 if(z<-.01||length(pt.xz)>14.)discard;
 float f=tex.x*12.,u=fract(f),v=tex.y;
 float edge=min(u,1.-u);
 float r=sin(u*3.141593);
 float loop=v*5.+.365*r*(.6+v);
 float thread=ink(edge*(.37+v),.011);
 float ladder=ink(fract(loop+.5)-.5,.023);
 float split=ink(abs(u-.5)-.47*sin(3.14159*fract(loop)),.017);
 vec2 n=texture2D(grain,vec2(tex.x*3.,v-.52*clock)).rg;
 float w=1.-smoothstep(.008,.086,abs(v-.91+.13*r+.04*n.r));
 float jewel=1.-smoothstep(.046,.093,edge+abs(fract(loop+.5)-.5));
 float s=smoothstep(-.41,-.14,age)+triple*.39*smoothstep(-1.19,-.5,age);
 float hot=peak();
 float lit=thread+.60*ladder+.19*split+.48*w+1.14*jewel;
 vec3 color=mix(wine,ruby,.3+.41*n.x);
 color+=cream*lit*(.22+.36*hot+.34*jewel+.21*trap);
 color+=ruby*hot*.63;
 float dissolve=1.-smoothstep(.19,.6,age+.21*n.y-.12*v);
 if(triple<.5)dissolve=1.-smoothstep(.07,.222,age+.033*n.y);
 float alpha=(.043+.77*lit+.08*n.y+.11*hot)*min(1.,s)*dissolve;
 vec2 delta=view.xy*heroView.z/min(-.001,view.z)-heroView.xy;
 if(view.z>heroView.z-.24)alpha*=smoothstep(.26,1.,length(delta*vec2(1.,.65)));
 gl_FragColor=vec4(min(color,vec3(4.)),min(.96,alpha)*smoothstep(.0,.19,z));
}`
// Thin interlaced sheets are wound up from the three shuttles. Their
// centres and tangent frames live in stage space, so the seams remain
// attached when the viewer orbits. An empty cast leaves no knot.
const bindVert =
  uniforms +
  `
void main(){
 float i=position.z, u=uv.x, v=uv.y-.5;
 float mirror=mod(i,2.)*2.-1.;
 float pull=smoothstep(-.09,.22,age-.018*i);
 float breakaway=smoothstep(.28,.83,age-.018*i);
 float high=sin(3.141593*u);
 float a=2.0944*floor(i*.5)+mirror*(u*4.7+pull*1.48);
 float r=(.26+.19*sin(u*3.14159)+.042*sin(i+u*6.28318))*(.78+.34*pull);
 r+=.027*cos(6.283*v)+breakaway*(.61-.32*still);
 vec3 loop=vec3(cos(a)*r,.15+u*1.17+v*.145*high+.08*sin(i+u*11.)+breakaway*.69,sin(a)*r);
 vec2 end=i<2.?A:i<4.?B:C;
 vec3 node=vec3(end.x,.68,end.y);
 vec3 tied=vec3(catchAt.x,0.,catchAt.z)+loop;
 float stitch=smoothstep(-.36,.71,pull-.36*u);
 pt=mix(node,tied,stitch);
 pt.y+=.35*sin(3.14159*stitch);
 tex=uv;
 view=(modelViewMatrix*vec4(pt,1.)).xyz;
 gl_Position=projectionMatrix*vec4(view,1.);
}`
const bindFrag =
  shared +
  `
void main(){
 float sep=gap();
 if(sep<0.) discard;
 float silk=abs(tex.y-.5);
 float n=texture2D(grain,vec2(tex.x*1.8-age*.75,tex.y*.29)).b;
 float end=age+.28*n+.18*tex.x;
 float held=catchAt.y;
 float erosion=1.-smoothstep(.59+.14*held,.87+.16*held,end);
 float gilt=ink(silk-.41,.026);
 float seam=ink(silk-.3,.015);
 float flash=peak()+.35*ink(tex.x-2.95*age,.069);
 vec3 col=mix(coal,held>.5?vec3(.59,.25,.14):wine,.38+.55*n);
 col+=cream*(.23*gilt+.07*seam+flash*.26+.16*ink(end-.69-.14*held,.016));
 col+=ruby*(1.-held)*.14;
 vec2 delta=view.xy*heroView.z/min(-.001,view.z)-heroView.xy;
 float clear=smoothstep(.25,.91,length(delta*vec2(1.,.65)));
 float alpha=clear*erosion*smoothstep(-.096,.041,age)*smoothstep(.0,.099,sep);
 gl_FragColor=vec4(min(col,vec3(4.)),alpha*.81);
}`
function binding() {
  const p = [],
    uv = [],
    ix = []
  for (let i = 0; i < 6; i++)
    for (let j = 0; j <= 56; j++)
      for (let k = 0; k < 5; k++) {
        const at = p.length / 3
        p.push(0, 0, i)
        uv.push(j / 56, k / 4)
        if (k && j) ix.push(at - 6, at - 1, at, at - 6, at, at - 5)
      }
  const g = new T.BufferGeometry()
  g.setIndex(ix)
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return g
}

const floorVert = `
varying vec3 pt,view;varying vec2 tex;
void main(){
 pt=position;tex=uv;
 view=(modelViewMatrix*vec4(pt,1.)).xyz;
 gl_Position=projectionMatrix*vec4(view,1.);
}`

export function lacework(parent, pipe, texture) {
  const bank = new T.Group()
  parent.add(bank)
  bank.name = 'Widow • silk'
  const U = {
    A: { value: new T.Vector2() },
    B: { value: new T.Vector2() },
    C: { value: new T.Vector2() },
    axis: { value: new T.Vector2() },
    catchAt: { value: new T.Vector3() },
    shadow: { value: new T.Vector2() },
    hover: { value: 0 },
    trap: { value: 0 },
    clock: { value: 0 },
    age: { value: 0 },
    still: { value: 0 },
    radius: { value: 0 },
    appear: { value: 0 },
    triple: { value: 0 },
    depthMap: pipe.depth,
    viewport: pipe.size,
    heroView: pipe.heroView,
    grain: { value: texture },
  }
  function pass(geometry, vert, frag, name) {
    const o = mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms: U,
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        side: T.DoubleSide,
        forceSinglePass: true,
        depthWrite: false,
      }),
      bank,
    )
    o.name = name
    o.frustumCulled = false
    return o
  }
  const ground = pass(
    surface(1, 1, (u, v) => [(u - 0.5) * 28, 0.048, (v - 0.5) * 28]),
    floorVert,
    floorFrag,
    'Widow • footprint',
  )
  ground.renderOrder = -1
  const cloth = pass(
    surface(120, 32, () => [0, 0, 0]),
    clothVert,
    clothFrag,
    'Widow • veil',
  )
  cloth.renderOrder = 2
  const knot = pass(binding(), bindVert, bindFrag, 'Widow • binding')
  knot.renderOrder = 3
  return (f, x, y, z, still) => {
    const a = f?.cast,
      p = a?.marks.at(-1)
    bank.visible = !!p
    if (!p) return
    const age = a.t - p.time,
      web = p.kind === 'shroud'
    U.shadow.value.set(x, z)
    U.hover.value = y
    U.axis.value.set(Math.cos(p.yaw), -Math.sin(p.yaw))
    U.age.value = age
    U.triple.value = +web
    U.trap.value = p.trap ? 1 : 0
    U.radius.value = p.r
    U.appear.value = smooth(p.start, p.start + 0.115, a.t)
    U.clock.value = a.t
    U.still.value = +still
    const k = web ? p.nodes[0] : p,
      l = web ? p.nodes[1] : p,
      m = web ? p.nodes[2] : p
    U.A.value.set(k.x, k.z)
    U.B.value.set(l.x, l.z)
    U.C.value.set(m.x, m.z)
    cloth.visible = age > (web ? -1.2 : -0.41) && age < 0.72
    if (a.tangled) U.catchAt.value.set(f.ox, 1, f.oz)
    else if (a.caught) U.catchAt.value.set(a.caught.x, 0, a.caught.z)
    else U.catchAt.value.set(p.x, 0, p.z)
    knot.visible = web && age >= 0 && !!(a.caught || a.tangled) && age < 0.92
    bank.visible = age < 0.92
  }
}
