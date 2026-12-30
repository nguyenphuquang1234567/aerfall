// The last reflection breaks from the inside. Each piece has a ridged
// front and a cut back, so the opening still has depth in a side view.
import * as T from 'three'
import { wash } from '../lunarch/sumi.js'
import { V, TAU } from '../mesh.js'
import { s } from './moves.js'

const { sin, cos } = Math
const life = (d, a, b, c, e) => s(a, b, d) * (1 - s(c, e, d))

function cutGlass() {
  const vertices = [],
    tex = [],
    faces = []
  // Unequal bevels. The bulge near the heel keeps the outer facets
  // legible as the whole fragment turns through a grazing angle.
  const profile = [
    [0, 0.005, 0],
    [0.19, 0.83, 0],
    [0.37, 1, -0.05],
    [0.78, 0.51, 0.08],
    [1, 0.001, 0.16],
  ]
  const perimeter = [
    [-1, 0],
    [-0.71, 0.31],
    [0.23, 0.59],
    [0.94, 0.13],
    [1, -0.15],
    [-0.27, -0.41],
  ]
  for (let j = 0; j < profile.length; j++) {
    const [x, radius, lean] = profile[j]
    for (let i = 0; i < perimeter.length; i++) {
      const [y, z] = perimeter[i]
      vertices.push(x, y * radius + lean, radius * z)
      tex.push(x, y)
      if (j) {
        const a = j * 6 + i,
          b = j * 6 + ((i + 1) % 6)
        faces.push(a - 6, b - 6, a, a, b - 6, b)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  geo.setIndex(faces)
  return geo
}

const vertex = /*glsl*/ `
varying vec2 st;
varying vec3 cue,posVS;
void main(){
  st=uv;
  cue=instanceColor;
  vec3 q=position;
  // The upper sheets are torn pieces of the same tilted water surface.
  // A curved polish catches light on a different plane on each fragment.
  if(cue.y>1.5){
    q.z+=.83*q.x*q.x-.37*q.x+.053*sin(6.1*q.x+cue.z)*q.y;
    q.y+=q.x*(q.x-.47)*.72;
  }
  posVS=(modelViewMatrix*instanceMatrix*vec4(q,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
}`
const fragment = /*glsl*/ `
uniform float clock;
uniform sampler2D plate;
uniform vec3 heroView;
varying vec3 cue,posVS;
void main(){
  float u=st.x,v=st.y,key=cue.z;
  float t=clock*60.-229.;
  vec3 n=cross(dFdx(posVS),dFdy(posVS));
  n/=max(.0000001,length(n));
  float ice=step(1.5,cue.y);
  float chip=step(.5,cue.y)-ice;
  vec2 scr=gl_FragCoord.xy/max(resolution,vec2(1.));
  vec2 tex=vec2(u*.61-t*.021+key,v*.19+key);
  vec2 mist=texture2D(atlas,tex).rg;
  vec2 current=texture2D(atlas,tex*vec2(2.1,3.7)+mist*.16).ba;
  vec2 offset=n.xy*.047+ice*.061*(mist-.5);
  vec3 refr=texture2D(plate,clamp(scr+offset,.002,.998)).rgb;
  float ridge=1.-smoothstep(.012,.039,abs(v-.23));
  float seam=line(abs(v)-.91,.032)+.71*line(v+.71,.016)+.38*ridge;
  float mirror=abs(dot(n,vec3(.35,.68,.64)));
  float gloss=exp(-36.*abs(mirror-.39+.12*sin(t*.24+key)+.05*(mist.x-.5)));
  float lip=exp(-7.*abs(abs(v)-.95));
  float fire=exp(-u*4.1);
  float iridescence=.5+.5*sin(7.*mirror+key+u*4.-t*.17);
  vec3 glacier=mix(vec3(.053,.047,.68),vec3(.007,.83,1.51),iridescence);
  vec3 reflection=mix(vec3(.39,1.58,2.29),vec3(2.81,1.57,.78),step(.87,iridescence));
  vec3 pearl=vec3(3.97,3.83,3.75);
  vec3 color=refr*vec3(.27,.47,.89)+glacier*(.09+.33*mirror);
  color+=reflection*(.53*seam+.21*lip)+pearl*(.81*gloss+.68*fire);
  float alpha=.42+.34*mirror+.53*seam+.81*gloss;
  if(ice>.5){
    float caustic=v+.37*sin(3.71*u+key)-.29+1.36*(mist.r-.5)+.63*(current.x-.5);
    float foam=exp(-11.*abs(caustic))+.31*exp(-31.*abs(caustic-.13));
    float burst=smoothstep(.47,.72,1.2*current.y-.31*mist.x+.12);
    float scallop=line(v+.67-.47*u-.21*mist.g,.024);
    float scatter=exp(-8.*abs(v-.61+.37*mist.g-.27*current.x));
    color=vec3(.012,.003,.1)+refr*.062+glacier*(.14+.47*foam+.31*scatter)*(.24+burst);
    color+=reflection*(.46*scallop+.23*foam+.34*gloss)*burst;
    color+=pearl*(.28*line(caustic,.01)+.14*gloss+.11*lip)*burst;
    alpha=(.091+.12*scatter+.31*foam+.14*burst+.1*lip)*(.31+.86*mist.g);
    alpha*=smoothstep(.11,.57,mist.r+current.y*.23);
  }else if(chip>.5){
    color=glacier*.47*current.y+reflection*.14+pearl*(gloss*.57+.19*seam);
    alpha=.42+.39*mirror;
  }else{
    // Splinters forced up through the terrace. A bright front travels
    // to the tip, leaving a dark refracting facet and two polished bevels.
    float edge=smoothstep(.62,.98,abs(v))+.46*ridge;
    float front=exp(-8.*abs(u-.31*t+.32+.11*v));
    float bevel=exp(-17.*abs(u-.4+.24*v+.034*mist.g));
    float root=exp(-5.3*u);
    float heat=1.-smoothstep(3.1,8.6,t);
    color=refr*vec3(.19,.32,.49)+vec3(.03,.06,.32)*(.49+.66*mirror);
    color+=glacier*(.06+.11*gloss)+reflection*(.13*seam+.16*lip);
    color+=pearl*(.46*root+.21*edge+.26*front+.14*bevel+.18*gloss);
    color+=vec3(.71,1.03,1.36)*heat*(.29+.61*edge);
    alpha=.19+.16*mirror+.37*edge+.19*front+.16*heat;
  }
  vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float cover=1.-.94*(1.-smoothstep(.18,.73,length(gap*vec2(1.,.58))))*smoothstep(-.12,.24,posVS.z-heroView.z);
  paint(color,cue.x*alpha*cover,.037);
}`

// The falling blade leaves a channel through the water. Trace only that
// volume, stopping on the real character, target or terrace depth.
const shaftVert = /*glsl*/ `
varying vec3 place;
varying float viewZ;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  place=w.xyz;
  vec4 v=viewMatrix*w;
  viewZ=-v.z;
  gl_Position=projectionMatrix*v;
}`
const shaftFrag = /*glsl*/ `
varying vec3 place;
varying float viewZ;
uniform float clock;
uniform float vigor;
void main(){
  float t=clock*60.-229.;
  vec3 ray=place-cameraPosition;
  float farD=max(.001,length(ray));
  ray/=farD;
  vec2 uv=gl_FragCoord.xy/max(resolution,vec2(1.));
  float z=texture2D(depthMap,uv).r;
  float depth=10.8/max(.001,180.-179.94*z)*farD/max(.001,viewZ);
  float stop=min(depth,farD);
  vec3 r=sign(ray+1.e-7)/max(abs(ray),vec3(1.e-6));
  vec3 d0=(vec3(-4.,0.,-4.)-cameraPosition)*r;
  vec3 d1=(vec3(4.,6.,4.)-cameraPosition)*r;
  vec3 lo=min(d0,d1);
  float start=max(.0,max(lo.x,max(lo.y,lo.z)));
  if(start>=stop)discard;
  const int count=STEPS;
  float dx=(stop-start)/float(count);
  float rise=smoothstep(-1.,7.,t);
  float cool=smoothstep(10.,35.,t);
  float opening=1.-smoothstep(7.,20.,t);
  float spread=mix(.43,1.,rise);
  float jitter=fract(dot(gl_FragCoord.xy,vec2(.75487767,.56984029)));
  vec3 light=vec3(0.);
  float veil=0.;
  for(int i=0;i<count;i++){
    float at=start+(float(i)+.34+.31*jitter)*dx;
    vec3 q=cameraPosition+ray*at;
    float rad=length(q.xz);
    float h=q.y;
    float head=3.86+.031*t;
    float gap=h-head;
    float cone=.41+.15*h+.141*h*h;
    float front=1.-smoothstep(.39+4.76*rise,1.44+4.76*rise,h);
    float fog=(1.-smoothstep(.57,1.,rad/(spread*cone)))*(1.-smoothstep(4.75,5.94,h));
    float dist=gap+.149*rad+.091*rad*rad;
    float brim=exp(-abs(dist)*3.76)*(1.-smoothstep(1.3,3.69,rad));
    if((fog+brim)*front<.003) continue;
    float phi=h*1.27-t*.129;
    vec2 uvw=mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*q.xz;
    vec2 coords=.215*uvw+vec2(h*.192-t*.023,h*.099);
    vec2 sw=textureLod(atlas,coords,1.).rg;
    vec2 billow=textureLod(atlas,coords*2.13+.29*sw,0.).rg;
    float turbulence=.62*sw.g+.21*billow.x+.17*billow.y;
    float bands=smoothstep(.45,.73,turbulence);
    float tip=exp(-12.*abs(dist+1.36*(turbulence-.55)));
    float fade=front*dx*smoothstep(.01,.54,depth-at);
    float scroll=exp(-6.*abs(.24*uvw.x+.51*uvw.y+.16+sw.g-.41));
    float cloud=(fog*(.11+.59*bands+.43*scroll)+brim*(.24+2.*bands))*fade;
    float column=exp(-2.88*rad)*(opening+.36)*fade;
    float facet=tip*brim*fade*(.17+bands);
    vec3 hue=mix(vec3(.066,.029,.62),vec3(.013,.41,1.41),turbulence);
    light+=hue*cloud*.53+vec3(.14,.72,1.49)*facet+vec3(.48,.49,1.31)*column;
    veil+=cloud+column;
  }
  float age=(1.-cool)*smoothstep(-2.3,.9,t)*vigor;
  if(veil*age<.01)discard;
  gl_FragColor=vec4(min(vec3(3.),light*(1.7/(.49+veil))),clamp((1.-exp(-veil))*age,0.,.86));
}`

export function shatter(root, pipe, seed) {
  const clock = { value: 0 }
  const vigor = { value: 1 }
  const shaft = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Ascending current',
    46,
    new T.BoxGeometry(8, 6, 8),
    shaftFrag,
    { clock, vigor },
    shaftVert,
  )
  shaft.position.y = 3
  shaft.material.side = T.BackSide
  shaft.material.defines.STEPS = pipe.touch ? 7 : 14
  const mesh = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Broken firmament',
    51,
    cutGlass(),
    fragment,
    { clock, plate: pipe.sceneColor },
    vertex,
    pipe.touch ? 136 : 304,
  )
  const m = new T.Matrix4(),
    color = new T.Color()
  const x = new V(),
    y = new V(),
    z = new V(),
    scale = new V(),
    origin = new V()
  mesh.setColorAt(0, color)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  function piece(theta, elevation, twist, length, width, thickness, kind, show, key) {
    if (show < 0.002 || width < 0.0001 || length < 0.001 || mesh.count === mesh.instanceMatrix.count)
      return
    x.set(cos(theta) * cos(elevation), sin(elevation), sin(theta) * cos(elevation))
    z.set(-sin(theta), 0, cos(theta)).applyAxisAngle(x, twist)
    y.crossVectors(z, x)
    m.makeBasis(x, y, z)
      .scale(scale.set(length, width, thickness))
      .setPosition(origin)
    mesh.setMatrixAt(mesh.count, m)
    mesh.setColorAt(mesh.count++, color.setRGB(show, kind, key))
  }
  function fracture(d, power, quiet = pipe.reduced) {
    clock.value = (229 + d) / 60
    shaft.visible = d >= -2 && d < 35
    vigor.value = quiet ? 0.62 : power
    const grow = 1 - (1 - s(-1, 7, d)) ** 3
    const drag = s(9, 39, d)
    const weight = quiet ? 0.72 : 1
    // The first points are driven out at oblique angles. As the pressure
    // lifts, the fractures out at the perimeter catch up to the centre.
    for (let i = 0; i < 15; i++) {
      const k = 1600 + i * 8
      const angle = i * 2.39996 + 0.34 * seed[k]
      const tall = i < 6
      const t = d - seed[k + 1] * (tall ? 1.1 : 3.4)
      const show = life(t, -0.6, 1.42, 16 + seed[k] * 4, 26 + seed[k + 4] * 8)
      const launch = 1 - (1 - s(-0.65, tall ? 4.9 : 6, t)) ** 3
      const r = 0.27 + seed[k + 2] * 0.79
      const h = launch * power * (tall ? 2.53 + 0.73 * seed[k + 6] : 0.55 + 1.72 * seed[k + 4])
      const recoil = 1 - s(15, 32, t)
      const rake = i === 0 ? 0.18 : i === 5 ? -0.23 : i === 2 ? -0.15 : 0
      const angleUp = 0.42 + 0.53 * seed[k + 3] + 0.24 * recoil + 0.13 * (1 - launch) + rake
      origin.set(cos(angle) * r, -0.093 - 0.29 * drag, sin(angle) * r)
      piece(
        angle,
        angleUp,
        seed[k + 4] * 3,
        h * recoil,
        0.033 + h * 0.046,
        0.054 + h * 0.037,
        0,
        show,
        k * 0.21,
      )
    }
    // Long razor-thin panes unfold overhead. Stagger their hinges in height
    // and azimuth; the near panes peel away first, exposing the lit underside.
    const panes = pipe.touch ? 23 : 41
    for (let i = 0; i < panes; i++) {
      const k = 1900 + i * 9
      const t = d - (i % 3) * 0.89 - seed[k] * 1.34
      const show = life(t, -1, 4, 13 + 5 * seed[k + 1], 29 + seed[k + 4] * 8)
      const open = 1 - (1 - s(-1, 8 + 5 * seed[k + 4], t)) ** 3
      const angle = i * 2.39996 + seed[k + 2] * 0.44 + 0.051 * t * weight * (1 - 0.86 * drag)
      const r = 0.39 + drag * (0.41 + 1.13 * seed[k + 6])
      const h = 1.76 + grow * 2.61 + 1.24 * drag + (0.91 * seed[k + 4] - 0.49) * open
      const span = power * open * (1.37 + seed[k + 5] * 3.93)
      origin.set(cos(angle) * r, h, sin(angle) * r)
      const pitch = 0.56 * (1 - open) - 0.24 + seed[k + 7] * 0.29 + 0.17 * drag
      const roll = 1.02 + 0.69 * seed[k + 8] + (0.73 - open) * 1.91 + drag * 2.52
      piece(
        angle,
        pitch,
        roll,
        span,
        (0.24 + 0.73 * seed[k + 3]) * grow,
        0.14 + 0.3 * seed[k + 7],
        2,
        show,
        seed[k + 5] * 12,
      )
    }
    const count = pipe.touch ? 81 : 224
    for (let i = 0; i < count; i++) {
      const k = 2600 + i * 12
      const sky = i % 3 !== 0
      const t = (d - (sky ? 4 : 0) - (sky ? 9 : 6) * seed[k + 2]) / (16 + 20 * seed[k + 4])
      if (t < 0 || t >= 1) continue
      const theta = TAU * seed[k] + t * weight * (sky ? 1.67 : 0.53)
      const radius =
        weight * (0.39 + seed[k + 3] * (sky ? 2.94 : 3.91)) * (sky ? 0.31 + 1.12 * t : 1 - (1 - t) ** 3)
      const rise = sky
        ? 3.86 + 0.75 * seed[k + 9] + t * 2.91 * seed[k + 1] - 5.6 * t * t
        : 0.016 + 4 * t * (1.12 + seed[k + 1] * 2.36 - 3.53 * t)
      if (rise < 0) continue
      const show = life(t, 0.0, 0.09, 0.51, 0.99)
      const scale = 0.016 + 0.171 * seed[k + 6] ** 3
      origin.set(radius * cos(theta), rise, radius * sin(theta))
      piece(
        theta + seed[k + 7] * 1.7 * weight,
        t * 5.6 + seed[k + 5] * 4,
        t * 8.61 + seed[k + 8] * 5,
        scale,
        scale * (0.14 + 0.43 * seed[k + 6]),
        scale * 0.39,
        1,
        show,
        seed[k + 10] * 9,
      )
    }
  }
  return {
    clear() {
      mesh.count = 0
      mesh.visible = shaft.visible = false
    },
    fracture,
    draw() {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    },
  }
}
