import * as T from 'three'
import { wash } from '../lunarch/sumi.js'

// Interleaved, independent strokes. The positions come from actual weapon
// paths, the cable solve or the surface of breaking water in world space.
const vtx = /* glsl */ `
attribute vec4 stroke;
varying vec4 pen;
varying vec2 st;
varying vec3 posVS;
void main(){
  pen=stroke;st=uv;
  vec4 view=modelViewMatrix*vec4(position,1.);
  posVS=view.xyz;
  gl_Position=projectionMatrix*view;
}`
const paint = /* glsl */ `
uniform float clock;
uniform vec3 heroView;
uniform sampler2D brush;
varying vec4 pen;
varying vec3 posVS;

// Vertical centre and half extent of each isolated value mask in the atlas.
// The four strokes have different footprints. Widen the moat at low mip levels.
float strokeAt(vec2 q, float row){
  vec2 bp=row<.5?vec2(190.,57.):row<1.5?vec2(476.,112.):row<2.5?vec2(756.,127.):vec2(1060.,137.);
  float coverage=(1.-smoothstep(.9,1.,abs(q.y)))*smoothstep(.004,.043,min(q.x,1.-q.x));
  return coverage*texture2D(brush,vec2(clamp(q.x,.003,.997),1.-(bp.x-bp.y*clamp(q.y,-1.,1.))/1254.),-.31).r;
}
void main(){
  float u=st.x,y=st.y,w=abs(y);
  float style=pen.x, warm=pen.y, alpha=pen.z,seed=pen.w;
  float dome=4.*u*(1.-u);
  float t=clock+seed;
  vec3 ink=mix(vec3(.016,.004,.083),vec3(.09,.007,.055),warm);
  vec3 hue=mix(vec3(.138,.067,.669),vec3(1.46,.035,.039),warm);
  vec3 mid=mix(vec3(.801,.378,1.96),vec3(3.14,.61,.23),warm);
  vec3 hot=mix(vec3(2.43,1.95,3.73),vec3(3.68,2.13,1.12),warm);
  if(style<.5){
    // Tension filament. The light rushes towards the far socket before the zip.
    float core=line(y,.088);
    float wave=1.-smoothstep(.0,.21,abs(fract(.5*u-t*1.7)-.53));
    vec3 color=mix(mid,hot,.36+.46*core)+vec3(.52,.42,.25)*wave;
    float coverage=(.89*core+.46*exp(-w*5.)+.068*line(w-.58,.063)*wave);
    paint(color,alpha*coverage,.026);
    return;
  }
  vec2 coord=vec2(u*.56-t*.53,seed+y*.24);
  vec2 flow=textureLod(atlas,coord*.71+vec2(.13*t,0.),2.57).ba-.5;
  float phase=fract(t*1.32);
  float phase2=fract(phase+.5);
  vec2 n=mix(texture2D(atlas,coord+flow*phase*.123).rg,
             texture2D(atlas,coord+flow*phase2*.123).rg,abs(2.*phase-1.));
  float grain=texture2D(atlas,coord*vec2(2.47,3.89)+flow*.108).r;
  float depth=.051;
  float turb=n.r-.51+.41*(grain-.5);
  vec2 warp=vec2(u+.034*flow.x*dome,y+.097*flow.y+.067*turb);
  vec3 color;
  if(style>3.5 && style<4.5){
    // Shattered grout. Broken dark core with a fine rim cooling into the stone.
    float bank=y+.63*turb+.091*sin(24.*u+seed*17.);
    float hair=line(abs(bank)-.38,.055)*smoothstep(.48,.57,n.g);
    color=mix(ink*.12,mix(mid,hot,.19),hair*smoothstep(.39,.91,alpha));
    alpha*=smoothstep(.02,.28,dome)*(1.-smoothstep(.27,.76,abs(bank)))*smoothstep(.23,.47,grain+alpha*.33);
    depth=.009;
  }else if(style>1.5 && style<2.5){
    // Thin pressure cut with an unbroken blade and a tapering split tail.
    float blade=strokeAt(vec2(1.-u,y),0.);
    float needle=line(y-.024*sin(5.2*u),.037*dome)*smoothstep(.01,.51,dome);
    float mist=exp(-w*6.)*dome;
    color=mix(hue,hot,clamp(blade*1.04+needle*.57+.11,0.,1.));
    color+=mid*mist;
    alpha*=clamp(1.44*blade+.45*needle+.27*mist,0.,1.);
  }else if(style>5.5 && style<6.5){
    // The leading white thread rides the exact sword tip. A second, split
    // lick of fire peels away and dies before it reaches the hand.
    float thread=strokeAt(vec2(1.-u,y*1.38-.22),0.);
    float plume=strokeAt(vec2(1.-warp.x,warp.y),1.);
    float glint=.96*line(y-.16,.022)*smoothstep(.002,.36,dome)*(1.-.63*u);
    float edge=clamp(1.08*thread+.45*glint,0.,1.);
    float smoke=.21*exp(-3.8*abs(y-.16))*(1.-u);
    color=mix(ink,hue,smoothstep(.06,.52,plume)+.17*smoke);
    color=mix(color,mid,clamp(.53*plume+smoke,0.,1.));
    color+=hot*edge*.74;
    alpha*=clamp(edge*1.8+plume*(.81+.36*grain)+smoke,0.,1.)*(1.-smoothstep(.53,1.,u));
  }else{
    // Plumes are projected on twisted 3D surfaces. The two-phase flow field
    // tears gaps in the dark tail, keeping the hot lip sharp.
    bool water=style>2.5&&style<3.5;
    bool smoke=style>4.5&&style<5.5;
    bool dark=style>6.5;
    float row=water?2.:smoke?3.:1.;
    warp.y+=.097*sin(7.*u-6.*t)*dome;
    if(seed>.54&&!water)warp.y=-warp.y;
    float primary=strokeAt(warp,row);
    float fringe=strokeAt(vec2(warp.x-.056*dome,warp.y*1.43+.12+flow.y*.081),row);
    float pigment=primary*.76+fringe*.29+.041*turb;
    float cutoff=.03+.12*(1.-alpha)+.036*(grain-.51);
    float coverage=smoothstep(cutoff,cutoff+.22,pigment);
    float soot=1.-smoothstep(.05,.43,pigment);
    float front=smoothstep(.37,.88,pigment);
    float lip=smoothstep(.79,1.02,pigment);
    vec3 body=mix(ink,hue,.14+.72*smoothstep(.09,.61,pigment));
    color=mix(body,mid,.81*front);
    color=mix(color,hot,lip*.69);
    if(water){
      color=mix(vec3(.019,.023,.12),mix(hue,vec3(.44,.31,1.52),.53),front);
      color+=mix(vec3(.46,.56,1.67),vec3(1.96,.326,.62),warm)*lip*1.33;
    }else if(smoke){
      color=mix(vec3(.037,.019,.071),vec3(.284,.178,.492),front);
      color+=hue*(.17+.57*warm)*lip;
    }else if(dark){
      color=mix(vec3(.011,.004,.046),vec3(.048,.026,.144),front)+.33*hue*lip;
    }
    alpha*=coverage*(.91-.34*soot)*(1.-smoothstep(.84,1.,w));
    depth=smoke?.23:.095;
  }
  vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float maskHero=(1.-smoothstep(.24,.69,length(gap*vec2(1.,.49))))*smoothstep(.03,.38,posVS.z-heroView.z);
  paint(color,alpha*(1.-.93*maskHero)*smoothstep(.105,.43,-posVS.z),depth);
}
`
export function strokeMesh(group, pipe, name, geo, clock) {
  return wash(group, pipe, pipe.staffAtlas, name, 4, geo, paint, { clock, brush: pipe.utBrush }, vtx)
}

export function strokes(group, pipe) {
  // Subdivide across each sheet as well as along it. A single diagonal
  // across a broad, twisting sheet produces sawteeth along the bright lip.
  const n = pipe.touch ? 22 : 36,
    capacity = pipe.touch ? 82 : 144,
    rows = pipe.touch ? 3 : 5,
    vertices = rows * (n + 1)
  const geo = new T.BufferGeometry()
  function buffer(key, count) {
    const b = new T.BufferAttribute(new Float32Array(count * capacity * vertices), count)
    geo.setAttribute(key, b.setUsage(T.DynamicDrawUsage))
    return b
  }
  const pos = buffer('position', 3),
    pen = buffer('stroke', 4),
    uv = buffer('uv', 2)
  const indices = []
  for (let i = 0; i < capacity; i++)
    for (let j = 0; j <= n; j++) {
      for (let r = 0; r < rows; r++) {
        const k = i * vertices + rows * j + r
        uv.setXY(k, j / n, (2 * r) / (rows - 1) - 1)
        if (j && r) indices.push(k - rows - 1, k - rows, k - 1, k - 1, k - rows, k)
      }
    }
  geo.setIndex(indices)
  const clock = { value: 0 }
  const mesh = strokeMesh(group, pipe, 'Hải Táng • wakes and rigging', geo, clock)
  let count = 0
  return {
    n,
    reset(t) {
      count = 0
      clock.value = t
      mesh.visible = false
    },
    start(mode, hue, alpha, seed) {
      if (count >= capacity || alpha < 0.004) return false
      const k = count++ * vertices
      for (let j = k; j < k + vertices; j++) pen.setXYZW(j, mode, hue, alpha, seed)
      return true
    },
    at(i, p, v, w) {
      const k = (count - 1) * vertices + i * rows
      for (let r = 0; r < rows; r++) {
        const dist = w * uv.getY(k + r)
        pos.setXYZ(k + r, p.x + dist * v.x, p.y + dist * v.y, p.z + dist * v.z)
      }
    },
    draw() {
      mesh.visible = count > 0
      geo.setDrawRange(0, count * n * 6 * (rows - 1))
      if (count) {
        pos.clearUpdateRanges()
        pen.clearUpdateRanges()
        pos.addUpdateRange(0, count * vertices * 3)
        pen.addUpdateRange(0, count * vertices * 4)
        pos.needsUpdate = pen.needsUpdate = true
      }
    },
  }
}

// Four unequal rays, a slender anamorphic streak and a short-lived
// afterimage. The plane is oriented in view space, the centre in world space.
const glint = /* glsl */ `
varying vec3 style;
void main(){
 vec2 d=st*2.-1.;
 float a=style.z,c=cos(a),s=sin(a);
 vec2 q=abs(mat2(c,s,-s,c)*d);
 float r=length(q);
 float ray=exp(-q.x*(23.+210.*q.y))*(1.-smoothstep(.01,.51,q.y));
 ray+=exp(-q.y*(18.+231.*q.x))*(1.-smoothstep(.01,.98,q.x));
 float band=exp(-abs(d.y)*131.)*(1.-smoothstep(0.,.98,abs(d.x)));
 float haze=exp(-r*4.21);
 float core=exp(-r*r*56.);
 vec3 tint=mix(vec3(.698,.193,1.89),vec3(2.51,.129,.043),style.x);
 vec3 col=tint*(.43+.77*haze)+vec3(3.53,2.61,1.42)*(core+ray*.73+band*.28);
 paint(col,style.y*clamp(haze*.93+ray*1.5+band*.42,0.,1.)*(1.-smoothstep(.75,1.,r)),.064);
}`
const billboard = /* glsl */ `
attribute vec3 shade;
varying vec3 style;
varying vec2 st;
void main(){
 st=uv;style=shade;
 vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
 p.xy+=position.xy*instanceMatrix[0].x;
 gl_Position=projectionMatrix*p;
}`
export function flashes(group, pipe) {
  const geo = new T.PlaneGeometry(2, 2)
  const shade = new T.InstancedBufferAttribute(new Float32Array(3 * 110), 3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('shade', shade)
  const m = wash(
    group,
    pipe,
    pipe.staffAtlas,
    'Hải Táng • powder and salt',
    8,
    geo,
    glint,
    {},
    billboard,
    110,
  )
  m.material.blending = T.AdditiveBlending
  const matrix = new T.Matrix4()
  return {
    reset() {
      m.count = 0
      m.visible = false
    },
    add(point, r, heat, energy, angle) {
      if (energy < 0.003 || r < 0.002 || m.count >= 110) return
      matrix.makeScale(r, r, r).setPosition(point)
      shade.setXYZ(m.count, heat, energy, angle)
      m.setMatrixAt(m.count++, matrix)
    },
    draw() {
      if (m.count > 0) {
        m.visible = true
        shade.needsUpdate = m.instanceMatrix.needsUpdate = true
      }
    },
  }
}
export const sprayColour = /* glsl */ `
varying vec2 state;
void main(){
 float u=st.x,w=abs(st.y),h=state.x;
 if(h<0.){
   float spec=smoothstep(.62,.84,w)*step(.0,st.y)+.47*line(st.y+.64,.08);
   vec3 iron=mix(vec3(.009,.007,.046),vec3(.24,.267,.53),.14+.41*step(0.,st.y));
   iron+=spec*vec3(.66,.51,1.24)+vec3(3.11,.321,.054)*line(u-.34,.029)*(h+1.);
   paint(iron,state.y,.043);return;
 }
 vec3 dark=mix(vec3(.052,.032,.148),vec3(.53,.034,.033),step(.5,h));
 vec3 dye=mix(vec3(.95,.54,2.6),vec3(3.72,.44,.163),step(.5,h));
 vec3 col=mix(dark,dye,clamp(.61*u+.29*step(.0,st.y)+.27*fract(h*2.),.0,1.));
 col+=vec3(2.39,1.71,1.04)*(line(w-.66,.104)+smoothstep(.49,.87,u))*fract(h*2.);
 paint(col,state.y*(1.-smoothstep(.6,1.,w)),.051);
}`
