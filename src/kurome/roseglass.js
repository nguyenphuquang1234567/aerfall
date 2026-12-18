import * as T from 'three'
import { buffer, rng, TAU } from '../mesh'
import { clearance } from './corvid'

// Each course of glass shares vertices with the adjoining course until the
// fracture. Both faces carry the original kiln pattern as the panes tumble.
// No physics state or mesh allocations are needed when replaying a strike.
function tessellate() {
  const random = rng(71928)
  const p = [],
    ix = [],
    pivot = [],
    kiln = []
  const outline = Array.from({ length: 96 }, (_, i) => [
    Math.cos((TAU * i) / 96),
    Math.sin((TAU * i) / 96),
  ])
  // Clip neighbouring lead cells against their common bisectors. A few
  // closely paired seeds create slivers between the broad intact panes.
  const seeds = []
  while (seeds.length < 112) {
    const h = random() * TAU,
      r = Math.sqrt(random()) * 0.995
    const x = r * Math.cos(h),
      y = r * Math.sin(h)
    if (seeds.some(([a, b]) => (a - x) ** 2 + (b - y) ** 2 < 0.008)) continue
    seeds.push([x, y])
    if (seeds.length % 5 === 0) seeds.push([x + 0.061 * Math.sin(h), y - 0.061 * Math.cos(h)])
  }
  for (const [x, y] of seeds) {
    let poly = outline
    for (const [a, b] of seeds) {
      if (a === x && b === y) continue
      const dx = a - x,
        dy = b - y,
        dist = (a * a + b * b - x * x - y * y) * 0.5
      const next = []
      let u = poly.at(-1),
        d = u[0] * dx + u[1] * dy - dist
      for (const v of poly) {
        const e = v[0] * dx + v[1] * dy - dist
        if (d < 0 !== e < 0) {
          const f = d / (d - e)
          next.push([u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f])
        }
        if (e < 0) next.push(v)
        d = e
        u = v
      }
      poly = next
    }
    const seed = random(),
      depth = 0.002 + random() * 0.003
    const base = p.length / 3,
      n = poly.length
    for (const s of [1, -1]) {
      const off = p.length / 3
      p.push(x, y, s * depth)
      pivot.push(x, y, seed)
      kiln.push(1)
      for (let k = 0; k < n; k++) {
        const [u, v] = poly[k]
        p.push(u, v, s * depth)
        pivot.push(x, y, seed)
        kiln.push(0)
        ix.push(off, off + 1 + k, off + 1 + ((k + 1) % n))
      }
    }
    for (let j = 0; j < n; j++) {
      const r = base + 1 + j,
        q = base + 1 + ((j + 1) % n)
      ix.push(r, q, q + n + 1, r, q + n + 1, r + n + 1)
    }
  }
  const g = buffer(p, ix)
  g.setAttribute('pivot', new T.Float32BufferAttribute(pivot, 3))
  g.setAttribute('kiln', new T.Float32BufferAttribute(kiln, 1))
  return g
}
const vert = `
attribute vec3 pivot;
attribute float kiln;
uniform float clock,still,wall;
uniform vec2 basis;
varying vec2 pane;
varying vec3 point,view;
varying vec4 tone;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  vec2 c=pivot.xy;
  float r=length(c),seed=pivot.z;
  float age=clock-32.1;
  float late=wall>.5? .063*r:.035*(1.-r);
  float t=max(0.,age-late-.088*seed);
  float rush=1.-pow(max(.0001,1.-min(1.,t*2.43)),3.);
  float fly=(rush*.76+t*.49)*(1.-.45*still);
  float tilt=fly*(seed-.46)*6.8;
  vec3 v=position-vec3(c,0.);
  v.xz=turn(tilt*.81)*v.xz;
  v.yz=turn(tilt*1.72)*v.yz;
  v.xy=turn(.39*tilt)*v.xy;
  vec2 dir=normalize(c+vec2(.00001));
  vec3 h;
  float shrink=(1.-.59*rush)*(1.-smoothstep(.47+.36*seed,1.21+.18*seed,t));
  float fade;
  if(wall>.5){
     float pull=smoothstep(25.51,27.58,clock-.41*r-.22*seed);
     float lift=smoothstep(28.78,31.66,clock);
     float impact=smoothstep(28.54,28.67,clock)-smoothstep(28.67,29.45,clock);
     float apex=smoothstep(30.81,31.94,clock);
     float scale=10.81+1.91*lift+.82*impact-.47*apex;
     vec2 outward=dir*(.65+seed*1.19);
     vec3 center=vec3(c*scale,0.);
     center.xy+=outward*(1.-pull)*4.6;
     center.z+=.26*(1.-r)-1.27*(1.-pull)+.04*impact*seed;
     center.xy+=outward*fly*5.37;
     center.y+=fly*2.21-t*t*2.98;
     center.z+=fly*(.74+5.42*seed);
     h=center+v*scale*shrink;
     h.y+=8.45+1.44*lift;
     h.z-=15.96;
     fade=pull*(1.-smoothstep(.64,1.26,t));
  }else{
     vec3 mid=vec3(c.x*13.9,.134,-c.y*13.9);
     float power=.26+.74*seed;
     // Sacrifice the central stones to the vault below. The outboard
     // panes peel off in two opposed flights, framing the sisters.
     float lift=smoothstep(.31,.63,r)*smoothstep(.21,.67,abs(dir.x));
     mid.xz+=vec2(dir.x,-dir.y)*fly*(2.64+6.67*power);
     mid.y+=fly*mix(-3.5,3.5+9.3*power,lift)-t*t*1.89;
     h=mid+vec3(v.x,v.z,-v.y)*13.9*shrink;
     fade=smoothstep(29.19,30.61,clock-.35*seed)*(1.-smoothstep(.39,1.16,t));
  }
  point=vec3(h.x*basis.x+h.z*basis.y,h.y,h.z*basis.x-h.x*basis.y);
  vec4 mv=modelViewMatrix*vec4(point,1.);
  view=mv.xyz;
  gl_Position=projectionMatrix*mv;
  pane=position.xy; tone=vec4(seed,fade,kiln,rush);
}`
const frag = `
${clearance}
uniform float wall;
varying vec2 pane;
varying vec3 point,view;
varying vec4 tone;
float rim(float f,float w){
  float d=min(.033,max(.001,fwidth(f)*.88));
  return 1.-smoothstep(w,w+d,abs(f));
}
void main(){
  vec2 screen=gl_FragCoord.xy/viewport;
  float gap=lin(texture2D(depthMap,screen).x)-lin(gl_FragCoord.z);
  float fade=tone.y*smoothstep(-.021,.094,gap);

  if(wall<.5)fade*=visibility(point,view);
  if(fade<.012)discard;
  float t=clock;
  float r=length(pane);
  float a=atan(pane.y,pane.x+.0001);
  float k=abs(fract(a*1.9098593+.5)-.5);
  vec2 p=r*vec2(cos(k*.5236),sin(k*.5236));
  float seed=tone.x;
  vec4 grain4=texture2D(grain,pane*.83);
  float vein=.23*grain4.x+.47*grain4.y+.3*grain4.z;
  // Trefoil heads, paired lancets and an enamel quatrefoil.
  float arch=length((p-vec2(.704,.0))*vec2(.73,1.11))-.162;
  float inner=length((p-vec2(.707,.0))*vec2(.93,1.31))-.111;
  float cusp=length((p-vec2(.442,-.329))*vec2(1.,.93))-.397;
  float small=length((p-vec2(.819,.118))*vec2(.9,1.))-.061;
  float heart=r-.33-.104*cos(a*6.);
  float joint=length(p-vec2(.707,0.))+.019*cos(4.*atan(p.y,p.x-.70701))-.068;
  float border=rim(r-.95,.012)+rim(r-.982,.004)+rim(r-.245,.009)+rim(heart,.009);
  float lead=rim(arch,.007)+rim(inner,.005)+rim(small,.004)+rim(joint,.006);
  lead+=rim(cusp,.006)*step(.311,r)*step(r,.67);
  lead+=rim(k-.49,.01)*step(.393,r)+rim(k,.006)*step(.22,r)*step(r,.536);
  float petals=step(arch,.0)+step(cusp,.0)*step(.32,r)*step(r,.63);
  float gilt=rim(arch+.023,.001)+rim(cusp+.019,.001)*step(.31,r)*step(r,.61);
  gilt+=rim(r-.923,.003)+rim(r-.257,.002)+rim(heart-.013,.002);
  vec3 black=vec3(.009,.002,.015);
  vec3 red=vec3(.67,.006,.048), amber=vec3(1.6,.49,.085), ivory=vec3(2.31,1.52,.812);
  float pearl=step(joint,0.)+.52*step(small,.0)+.72*step(heart,0.);
  float saltire=abs(length((p-vec2(.675,-.141))*vec2(1.,.74))-.182);
  lead+=.73*rim(saltire,.003)+.62*rim(heart+.05,.003);
  gilt+=.91*rim(joint+.019,.002)+.7*rim(r-.95-.016*cos(a*72.),.002);
  float ember=smoothstep(28.536,28.608,t)-smoothstep(28.649,29.28,t);
  float dusk=smoothstep(29.59,31.83,t);
  float snap=smoothstep(32.086,32.115,t)-smoothstep(32.127,32.226,t);
  float bleach=smoothstep(32.09,32.187,t);
  float etch=1.-smoothstep(.0,max(.009,fwidth(tone.z)*.86),tone.z);
  vec3 n=normalize(cross(dFdx(view),dFdy(view))+vec3(.00001));
  float reflectance=abs(dot(n,normalize(vec3(.31,.53,.76))));
  float glint=pow(max(.00001,reflectance),14.);
  vec3 pool=mix(vec3(.042,.009,.061),red,min(1.,.09+petals*.73+vein*.14));
  pool=mix(pool,amber,.54*step(inner,.0)+.25*step(cusp,.0)*step(r,.52));
  pool=mix(pool,ivory,clamp(pearl*.68,0.,.76));
  pool*=.47+.61*vein+.31*seed;
  pool=mix(pool,black,clamp(lead+border,0.,1.));
  pool+=gilt*amber*.63;
  float sunlight=(.16+.84*exp(-r*r*4.))*pow(max(.0001,abs(cos(a*6.))),2.);
  if(wall>.5){
    pool+=sunlight*amber*(.49+.71*ember);
    pool*=.67+.51*ember-.51*dusk;
    pool+=ivory*ember*(.038+.16*pearl);
  }else{
    pool=mix(pool,red,.18)*(.17-.09*dusk);
    pool+=red*(.15+.08*sin(a*12.))*exp(-abs(r-.74)*4.);
    pool*=1.-.56*smoothstep(31.47,31.97,t);
  }
  float tension=smoothstep(31.53,32.06,t)*(.014+.261*seed);
  pool+=etch*amber*(.011+tension*(.24+.43*vein));
  float caustic=.31+.44*vein+.41*reflectance;
  vec3 shard=mix(pool*1.21,vec3(.65,.005,.043),.47);
  if(seed<.31)shard=mix(black,vec3(.26,.072,.15),vein*reflectance);
  else if(seed>.75)shard=mix(red,ivory,.25+glint*.55);
  shard+=ivory*(glint*.83+etch*.123);
  if(still<.5 && bleach>0.)shard+=texture2D(base,clamp(screen+.018*n.xy,.001,.999)).rgb*.055;
  shard=mix(shard,pool,.26);
  shard+=ivory*gilt*.31+red*petals*.12;
  shard*=1.-.77*clamp(lead+border,0.,1.);
  shard+=ivory*glint*glint*.76;
  shard+=vec3(.71,.065,.07)*pow(max(.00001,1.-reflectance),3.2)*(.53+vein);
  pool=mix(pool,shard*caustic,bleach);
  pool+=ivory*snap*(.04+.14*seed+etch*.49)*(.97-.41*still);
  gl_FragColor=vec4(min(pool,vec3(3.9)),fade);
}`
export function roseGlass(parent, uniforms) {
  const g = tessellate()
  function surface(name, wall) {
    const basis = new T.Vector2(1, 0)
    const mat = new T.ShaderMaterial({
      uniforms: { ...uniforms, basis: { value: basis }, wall: { value: wall } },
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: !wall,
      forceSinglePass: true,
    })
    const m = new T.Mesh(g, mat)
    m.name = name
    m.renderOrder = 1
    m.frustumCulled = m.visible = false
    parent.add(m)
    return m
  }
  const rose = surface('The choir window', 1),
    floor = surface('The vaulted floor', 0)
  return (a, t) => {
    rose.visible = t > 25.51 && t < 33.54
    floor.visible = t > 29.19 && t < 33.52
    if (!rose.visible && !floor.visible) return
    const b = a.apse ?? a.view
    rose.material.uniforms.basis.value.set(Math.cos(b), Math.sin(b))
    floor.material.uniforms.basis.value.set(Math.cos(a.view), Math.sin(a.view))
  }
}
