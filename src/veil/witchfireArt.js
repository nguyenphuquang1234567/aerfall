import * as T from 'three'
import { brush, contact } from './filigree'
import { surface } from '../mesh'

// All sheets use real scene depth. Output light and coverage separately so
// that a burning white core can be wrapped in a dark, sharply defined flame.
const common = `
uniform float clockFire;
varying vec2 coord;
varying vec3 world;
varying vec4 state;
`
const vertex = `
attribute vec4 at, params, arc;
${common}
void main(){
  vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
  vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
  coord=uv*2.-1.;
  state=params;
  world=at.xyz;
`
const fragment = `
${common}
${brush}
${contact}
const vec3 purple=vec3(.38,.034,1.35), pink=vec3(2.1,.073,1.15), white=vec3(4.4,2.65,4.1);
void paint(vec3 light,float cover,float fade){
  float gap=separation();
  float vis=fade*smoothstep(-.006,.042,gap)*smoothstep(.4,.93,1./gl_FragCoord.w);
  if(vis<.002)discard;
  gl_FragColor=vec4(clamp(light,0.,5.8)*vis,clamp(cover*vis,0.,1.));
}
`
export function batches(group, uniforms) {
  const list = []
  function layer(name, capacity, shape, place, shade) {
    const g = new T.InstancedBufferGeometry().copy(shape)
    shape.dispose()
    const attributes = ['at', 'params', 'arc'].map((key) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4).setUsage(
        T.DynamicDrawUsage,
      )
      g.setAttribute(key, a)
      return a
    })
    const m = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: vertex + place + '\n gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}',
      fragmentShader: fragment + shade,
    })
    const o = new T.Mesh(g, m)
    o.name = 'Witchfire · ' + name
    o.frustumCulled = false
    o.renderOrder = 3 + list.length
    group.add(o)
    list.push(o)
    g.instanceCount = 0
    return (x, y, z, w, a, b, c, d, X = 0, Y = 0, Z = 0, W = 0) => {
      const i = g.instanceCount++
      attributes[0].setXYZW(i, x, y, z, w)
      attributes[1].setXYZW(i, a, b, c, d)
      attributes[2].setXYZW(i, X, Y, Z, W)
    }
  }
  return {
    layer,
    begin() {
      for (const o of list) o.geometry.instanceCount = 0
    },
    end() {
      for (const o of list) {
        const g = o.geometry
        o.visible = g.instanceCount > 0
        if (!o.visible) continue
        g.attributes.at.needsUpdate = true
        g.attributes.params.needsUpdate = true
        g.attributes.arc.needsUpdate = true
      }
    },
    dispose() {
      for (const o of list) {
        o.geometry.dispose()
        o.material.dispose()
      }
    },
  }
}

// Paired palm seals. A shallow, curved lens carries two concentric bands
// of miniature glyphs and a star cut from two overlapping squares.
export function seals(layer) {
  return layer(
    'palm seals',
    2,
    new T.PlaneGeometry(2, 2, 16, 16),
    `
    float turn=arc.x;
    vec3 across=vec3(cos(turn),0.,-sin(turn)), front=vec3(sin(turn),0.,cos(turn));
    world+=at.w*(across*coord.x+vec3(0.,coord.y,0.)+front*(.14-.16*dot(coord,coord)));
  `,
    `
  float boxEdge(vec2 p){return max(abs(p.x),abs(p.y));}
  void main(){
    vec2 p=coord*1.16;
    float r=length(p), t=clockFire, id=state.z;
    float a=atan(p.y,p.x+.00001);
    float wake=state.x;
    float th=a+id*(.34*t+.17*state.y);
    vec2 q=r*vec2(cos(th),sin(th));
    float frames=min(abs(boxEdge(q)-.532),abs(boxEdge(mat2(.707,.707,-.707,.707)*q)-.532));
    float star=filament(frames,.0045);
    float rim=filament(r-.978,.008)+filament(r-.828,.004)+filament(r-.784,.003);
    float cell=(a-id*t*.164)*6.366198;
    float key=fract(floor(cell)*.618);
    vec2 L=vec2(fract(cell)-.5,(r-.902)*8.);
    float stroke=min(abs(L.x+.18),abs(L.y+(key-.5)*1.3+L.x*sign(key-.44)));
    stroke=min(stroke,abs(L.x-.21+L.y*(key-.5)*1.3)+step(.51,key));
    float type=filament(stroke,.025)*(1.-smoothstep(.3,.41,boxEdge(L)));
    float bead=filament(abs(fract(th*1.27324)-.5)+abs(r-.745)*1.7-.056,.01);
    vec2 curl=ink(q*.41+vec2(.18*t,id),t*.68);
    float vein=filament(curl.x+.074*curl.y-.54,.005)*smoothstep(.31,.65,curl.y)*(1.-smoothstep(.8,1.,r));
    float etch=.42*star+.87*rim+.76*type+.94*bead+.23*vein;
    float glass=1.-smoothstep(.94,1.,r);
    float spark=exp(-8.*r);
    float halo=exp(-22.*abs(r-.97))+.48*exp(-14.*abs(r-.82));
    float energy=state.y*(1.-.56*quiet);
    vec3 col=vec3(.28,.076,.55)*glass*(.39+.5*curl.x);
    col+=vec3(.77,.39,1.21)*etch*(.78+energy)+purple*(.37+.32*energy)*halo;
    col+=spark*white*(.24+.56*energy)+pink*(.17+energy)*exp(-5.*r);
    col*=vec3(.79,.75,1.)*(.64+.14*energy);
    paint(col,(.14+.12*curl.x)*glass+.49*etch,wake*smoothstep(.0,.18,separation()));
  }`,
  )
}

const billboard = `
  vec2 v=coord;
  float s=sin(arc.w),c=cos(arc.w);
  v=mat2(c,s,-s,c)*v;
  world+=at.w*(v.x*right+v.y*up);
`

// Indigo trailing edge, magenta combustion layer, white inner seed. The
// flame points upward during charge and trails the velocity in flight.
export function wisps(layer) {
  return layer(
    'ghost flames',
    12,
    new T.PlaneGeometry(2, 2),
    `
    float flight=params.z;
    vec2 tail=(viewMatrix*vec4(arc.xyz,0.)).xy;
    vec2 axis=normalize(tail+vec2(.00001));
    vec2 ortho=vec2(axis.y,-axis.x);
    float aspect=mix(1.35,1.78,flight);
    vec2 p=ortho*coord.x+axis*(coord.y+.21)*aspect;
    world+=at.w*(p.x*right+p.y*up);
  `,
    `
  void main(){
    float t=clockFire,k=state.y,f=state.z;
    vec2 p=vec2(coord.x,(coord.y+.21)*1.35);
    vec2 g=ink(p*vec2(.44,.24)+vec2(k,-t*1.17),t*1.27+k);
    float y=p.y;
    float tippy=smoothstep(-.23,1.15,y);
    p.x+=(.076*sin(8.*y-t*12.+k*32.)+.5*(g.x-.5))*tippy;
    p.x-=.21*tippy*(1.-f);
    float d=length(vec2(p.x,p.y*(p.y<0.?1.:.46)))+.19*max(0.,y);
    float contour=d+.51*(.26+tippy)*(g.x-.5)+.115*(g.y-.5);
    float shell=1.-smoothstep(.5,.61,contour);
    float core=1.-smoothstep(.1,.30,contour);
    float base=1.-smoothstep(.18,.406,contour);
    float corona=exp(-5.2*d)*(1.-smoothstep(.72,.99,abs(coord.x)));
    vec3 col=vec3(.013,.001,.066)*shell+purple*.21*base;
    col+=pink*(base*.21+core*.43)+white*(1.-smoothstep(.063,.198,contour));
    col+=vec3(.8,.04,1.64)*corona*(.21+.73*f);
    col+=vec3(.11,.006,.37)*filament(contour-.41,.022)*.27;
    col+=pink*.48*state.w*base;
    float strength=state.x*(1.-smoothstep(.82,1.,abs(coord.y)));
    paint(col,shell*.96,strength*mix(1.,sightline(world),f));
  }`,
  )
}

export function glimmers(layer) {
  return layer(
    'coronas',
    128,
    new T.PlaneGeometry(2, 2),
    billboard,
    `
    void main(){
      vec2 p=abs(coord);
      float r=length(p);
      float glint=exp(-39.*min(p.x,p.y)-4.5*r);
      float heat=exp(-4.1*r)+.32*exp(-11.*r);
      vec3 tint=mix(vec3(.92,.084,1.62),vec3(.68,.12,2.32),state.y);
      vec3 light=tint*heat+white*state.z*(glint+exp(-14.*r));
      paint(light,0.,state.x*(1.-smoothstep(.66,1.,r))*sightline(world)*(1.-.43*quiet)*smoothstep(.0,.62,separation()));
    }`,
  )
}

// A tapered camera-facing strip follows the same curved path as the head.
// The head and the last point of its wake are evaluated independently.
export function trails(layer, small) {
  return layer(
    'comet wakes',
    12,
    surface(small ? 15 : 28, 1, (u, v) => [u, v, 0]),
    `
    float u=max(0.,params.x-uv.x*params.z);
    vec3 bend=vec3(params.w,arc.w,params.y);
    vec3 point=mix(at.xyz,arc.xyz,u)+bend*u*(1.-u);
    vec3 tangent=arc.xyz-at.xyz+bend*(1.-2.*u);
    vec3 normal=normalize(cross(tangent,cameraPosition-point)+vec3(.00001));
    world=point+normal*coord.y*at.w*(.94-.59*uv.x);
    coord.x=uv.x;
    state.x=params.x;
    state.y=dot(at.xyz,vec3(4.2,6.7,2.1));
  `,
    `
  void main(){
    float u=coord.x, v=coord.y, t=clockFire;
    vec2 gas=ink(vec2(1.3*u-t*3.2,.132*v+state.y),t*1.3);
    float fold=v+.43*(gas.x-.5)+.17*sin(13.*u-22.*t+state.y);
    float heat=1.-abs(fold)-.32*u+.89*(gas.y-.53)+.56*(gas.x-.51);
    float edge=smoothstep(.08,.29,heat);
    float sparks=smoothstep(.93,1.18,heat);
    float line=filament(fold-.12*sin(21.*u+t*15.),.039);
    vec3 col=vec3(.022,.002,.115)*edge+vec3(.074,.016,.63)*smoothstep(.48,.87,heat);
    col+=vec3(.41,.18,1.54)*(line*gas.y+sparks*.34);
    col+=(pink*.55+white*.33)*exp(-u*13.)*smoothstep(.54,.87,heat);
    float f=(1.-smoothstep(.2,.98,u))*(1.-smoothstep(.74,1.,abs(v)));
    f*=smoothstep(.0,.04,state.x-u*state.z);
    paint(col,.82*edge,f*sightline(world)*smoothstep(.74,1.55,1./gl_FragCoord.w));
  }`,
  )
}
