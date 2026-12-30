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
varying vec4 pen;
varying vec3 posVS;
void main(){
  float u=st.x,y=st.y,w=abs(y);
  float style=pen.x, warm=pen.y, alpha=pen.z,seed=pen.w;
  vec3 ink=mix(vec3(.021,.003,.094),vec3(.116,.002,.049),warm);
  vec3 hue=mix(vec3(.348,.034,1.32),vec3(1.85,.074,.037),warm);
  vec3 mid=mix(vec3(1.65,.32,2.84),vec3(3.41,.734,.158),warm);
  vec3 hot=mix(vec3(3.86,2.47,4.63),vec3(4.76,3.22,1.25),warm);
  if(style<.5){ // tension line and matchlock tracer
    float chrome=line(y,.091);
    float light=exp(-w*4.3);
    float braid=step(.75,fract(u*21.-clock*5.1));
    vec3 color=mix(hue,mid,.31+light*.64);
    color=mix(color,ink,.89*line(w-.39,.085)*braid);
    color+=hot*chrome;
    paint(color,alpha*(.69*line(y,.185)+.71*light+.16*line(w-.32,.07))*(1.-w),.025);
    return;
  }
  vec2 coords=vec2(u*.86+seed,.22*y+seed*.39);
  float t=clock*1.41+seed;
  vec2 flow=texture2D(atlas,coords*.73+.038*t).ba-.5;
  float a=fract(t),b=fract(t+.5);
  vec2 at=coords-vec2(.41*t,0.);
  vec2 n=mix(texture2D(atlas,at+flow*a*.077).rg,texture2D(atlas,at+flow*b*.077).rg,abs(2.*a-1.));
  float bristle=texture2D(atlas,vec2(at.x*.81,at.y*2.47)+.043*flow).g;
  float noise=.47*n.r+.32*n.g+.21*bristle;
  float streak=sin(39.*y+n.r*6.+seed);
  float s=sin(3.14159*u);
  vec3 color;
  float fade=.045;
  if(style<1.5){ // cutting edge and its two brush hairs
    float dry=texture2D(atlas,at*vec2(1.51,5.76)+flow*.09).r;
    float edge=w+.43*(noise-.5)+.068*streak;
    float mask=smoothstep(.0,.052,u)*(1.-smoothstep(.42,1.03,u+.5*(.57-dry)));
    float pigment=smoothstep(.34,.68,noise+.14*streak);
    float groove=line(y-.54-.18*(noise-.5),.038+.043*dry);
    float fringe=line(y-.89,.018)+line(y+.73+.16*(n.r-.5),.021);
    float scar=line(y+.39+.11*sin(4.*u+seed)+.084*flow.y,.033);
    color=mix(ink*.47,hue,clamp(.28*pigment+.68*smoothstep(-.22,.51,y),0.,1.));
    color=mix(color,mid,smoothstep(.24,.63,y)*(.61+.27*pigment));
    color=mix(color,hot,clamp(groove+.65*fringe*step(.35,dry),0.,1.));
    color+=vec3(2.13,.32,.074)*scar*pigment;
    float gaps=smoothstep(.27,.52,dry+.36*(1.-u));
    alpha*=mask*clamp((1.-smoothstep(.59,.8,edge))*(.7+.34*pigment)*gaps+fringe*.72,0.,1.);
  }else if(style<2.5){ // diagonal fuse cut
    float outside=w+.26*(noise-.42);
    float blade=line(y+.084*sin(u*7.)+.079*(n.g-.5),.095);
    color=mix(ink,hue,smoothstep(.07,.78,noise+.13*streak));
    color=mix(color,mid,1.-smoothstep(.03,.38,w));
    color+=hot*(blade+line(w-.54,.026)*.42);
    alpha*=smoothstep(.0,.31,s)*(1.-smoothstep(.55,.97,outside));
  }else if(style<3.5){ // folding sheet of water, foam separating from the lip
    vec2 choppy=vec2(u*2.22-seed-.58*t,y*.71+seed+.18*t)+flow*.24;
    vec2 chop=texture2D(atlas,choppy).rg;
    float salt=texture2D(atlas,choppy*2.89+.11*flow).g;
    float roll=.39*noise+.39*chop.r+.22*salt;
    float lip=y+.76*(roll-.5)+.141*sin(u*13.+seed*22.-3.*t);
    float end=u+.52*(.55-chop.g)+.21*(.52-salt);
    float skin=smoothstep(.01,.23,u)*(1.-smoothstep(.65,1.01,end));
    float liquid=roll+.16*(chop.g-.5)-.084*w;
    float body=smoothstep(.27,.49,liquid-.094*u);
    float foam=smoothstep(.48,.85,lip+liquid*.15);
    float crest=line(lip-.67,.043)*smoothstep(.39,.52,roll);
    float bubbles=smoothstep(.59,.71,roll+.084*foam);
    color=mix(ink*.63,hue*.61,body*.83);
    color=mix(color,mid*.71,foam*body);
    color=mix(color,hot,clamp(crest*.86+bubbles*.79+line(liquid-.66,.02)*.46*foam,0.,1.));
    alpha*=skin*(1.-smoothstep(.56,.91,abs(lip)))*(.08+.88*body);
    alpha*=smoothstep(1.36,3.9,-posVS.z);
    fade=.136;
  }else{ // dark holes torn in the earth, glowing split seam
    float edge=abs(y+.83*(n.r-.5)+.11*sin(16.*u));
    color=mix(ink*.14,hue*.46,(1.-smoothstep(.17,.5,edge))*noise);
    color+=mid*line(edge,.086)*smoothstep(.46,.92,alpha)*smoothstep(.31,.66,noise);
    alpha*=smoothstep(.005,.15,s)*(1.-smoothstep(.39,1.,edge));
    fade=.008;
  }
  vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float maskHero=(1.-smoothstep(.27,.74,length(gap*vec2(1.,.54))))*smoothstep(.08,.85,posVS.z-heroView.z);
  paint(color,alpha*(1.-.94*maskHero),fade);
}`
export function strokes(group, pipe) {
  const n = pipe.touch ? 22 : 36,
    capacity = pipe.touch ? 82 : 144,
    vertices = 2 * (n + 1)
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
      const k = i * vertices + 2 * j
      uv.setXY(k, j / n, -1)
      uv.setXY(k + 1, j / n, 1)
      if (j) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  geo.setIndex(indices)
  const clock = { value: 0 }
  const mesh = wash(
    group,
    pipe,
    pipe.staffAtlas,
    'Hải Táng • wakes and rigging',
    4,
    geo,
    paint,
    { clock },
    vtx,
  )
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
      const k = (count - 1) * vertices + i * 2
      pos.setXYZ(k, p.x - w * v.x, p.y - w * v.y, p.z - w * v.z)
      pos.setXYZ(k + 1, p.x + w * v.x, p.y + w * v.y, p.z + w * v.z)
    },
    draw() {
      mesh.visible = count > 0
      geo.setDrawRange(0, count * n * 6)
      if (count) pos.needsUpdate = pen.needsUpdate = true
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
 float ray=exp(-q.x*(14.+115.*q.y))*(1.-smoothstep(.01,.71,q.y));
 ray+=exp(-q.y*(11.+141.*q.x))*(1.-smoothstep(.01,.98,q.x));
 float band=exp(-abs(d.y)*131.)*(1.-smoothstep(0.,.98,abs(d.x)));
 float haze=exp(-r*6.3);
 float core=exp(-r*r*56.);
 vec3 tint=mix(vec3(1.17,.078,2.42),vec3(2.31,.097,.018),style.x);
 vec3 col=tint*(.48+.62*haze)+vec3(3.53,2.61,1.42)*(core+ray*.73+band*.28);
 paint(col,style.y*clamp(haze*1.13+ray*1.38+band*.79,0.,1.)*(1.-smoothstep(.75,1.,r)),.064);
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
 vec3 dark=mix(vec3(.037,.002,.127),vec3(.271,.01,.004),step(.5,h));
 vec3 dye=mix(vec3(1.11,.123,2.39),vec3(3.72,.731,.066),step(.5,h));
 vec3 col=mix(dark,dye,clamp(.61*u+.29*step(.0,st.y)+.27*fract(h*2.),.0,1.));
 col+=vec3(2.39,1.71,1.04)*(line(w-.66,.104)+smoothstep(.49,.87,u))*fract(h*2.);
 paint(col,state.y,.051);
}`
