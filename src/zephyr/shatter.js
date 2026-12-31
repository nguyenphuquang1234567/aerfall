// The last reflection breaks from the inside. Each piece has a ridged
// front and a cut back, so the opening still has depth in a side view.
import * as T from 'three'
import { wash } from '../lunarch/sumi.js'
import { V, TAU } from '../mesh.js'
import { s } from './moves.js'
import { reflection } from './canopy.js'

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
    [0.09, 0.92, 0],
    [0.35, 1, -0.018],
    [0.77, 0.45, 0.03],
    [1, 0.001, 0.045],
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
  float chip=cue.y;
  vec2 scr=gl_FragCoord.xy/max(resolution,vec2(1.));
  vec2 tex=vec2(u*.61-t*.021+key,v*.19+key);
  vec2 mist=texture2D(atlas,tex).rg;
  vec2 current=texture2D(atlas,tex*vec2(2.1,3.7)+mist*.16).ba;
  vec2 offset=n.xy*.083+.013*(mist-.5);
  vec3 refr=texture2D(plate,clamp(scr+offset,.002,.998)).rgb;
  float ridge=1.-smoothstep(.012,.039,abs(v-.23));
  float seam=line(abs(v)-.91,.032)+.71*line(v+.71,.016)+.38*ridge;
  float mirror=abs(dot(n,vec3(.35,.68,.64)));
  float gloss=exp(-36.*abs(mirror-.39+.12*sin(t*.24+key)+.05*(mist.x-.5)));
  float lip=exp(-7.*abs(abs(v)-.95));
  float iridescence=.5+.5*sin(7.*mirror+key+u*4.-t*.17);
  vec3 glacier=mix(vec3(.036,.012,1.05),vec3(.002,1.26,2.11),iridescence);
  vec3 reflection=mix(vec3(.11,1.83,2.94),vec3(3.41,1.62,.28),step(.87,iridescence));
  vec3 pearl=vec3(3.97,3.83,3.75);
  vec3 color;
  float alpha;
  if(chip>1.5){
    // Broken reflections lying almost flush with the stone below.
    float gleam=exp(-13.*abs(u-.56-.28*sin(key+t*.146)+.19*v));
    float vein=exp(-12.*abs(v-.32+.69*(mist.g-.5)));
    color=glacier*(.44+mist.g)+reflection*(.37*vein+.39*seam)+pearl*.57*gleam;
    alpha=(.13+.48*vein+.34*gleam)*(.32+.93*current.g);
  }else if(chip>.5){
    // Each sliver catches the canopy at a different angle. Alternating
    // wide and edge-on faces keep the drift visible between glints.
    float sheen=pow(max(.0001,.5+.5*sin(key*11.+t*.36+4.7*mirror)),5.);
    float white=.01+.077*seam+.44*sheen+.76*gloss;
    color=glacier*.63*current.y+reflection*.27+pearl*white;
    alpha=.41+.37*mirror+.39*sheen;
  }else{
    // Splinters forced up through the terrace. A bright front travels
    // to the tip, leaving a dark refracting facet and two polished bevels.
    float edge=smoothstep(.62,.98,abs(v))+.46*ridge;
    float front=exp(-11.*abs(u-.237*t+.47+.13*v+.043*key));
    float bevel=exp(-47.*abs(u-.31+.12*v+.021*mist.g));
    float root=exp(-7.4*u)*(1.-.93*smoothstep(8.,29.,t));
    float heat=1.-smoothstep(1.5,7.1,t);
    float split=step(.23,v);
    float filament=line(abs(v)-.962,.02)+.51*line(v-.231,.012);
    float ignite=exp(-10.*abs(u-.08*t+.47+.14*v+.024*key));
    color=refr*vec3(.061,.14,.49)+vec3(.021,.027,.62)*(.25+.49*mirror);
    color+=glacier*(.026+.17*gloss+.41*split)+vec3(.09,1.39,2.77)*(.43*seam+.46*lip);
    color+=pearl*(.34*root+.027*edge+.36*front+.11*bevel+.071*gloss);
    color+=vec3(.84,1.81,2.91)*(.69*filament+.72*root+.54*heat*split);
    color+=vec3(2.77,1.21,.27)*ignite*(.19+.41*split+edge);
    alpha=.57-.19*split+.17*edge+.42*root+.21*heat+.62*filament+.27*ignite;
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
  float cool=smoothstep(17.,40.,t);
  float opening=1.-smoothstep(9.,24.,t);
  float spread=mix(.54,1.,rise)+.19*(smoothstep(2.,7.,t)-smoothstep(8.,18.,t));
  float jitter=fract(dot(gl_FragCoord.xy,vec2(.75487767,.56984029)));
  vec3 light=vec3(0.);
  float veil=0.;
  for(int i=0;i<count;i++){
    float at=start+(float(i)+.34+.31*jitter)*dx;
    vec3 q=cameraPosition+ray*at;
    float rad=length(q.xz);
    float h=q.y;
    float head=3.44+.014*t;
    float gap=h-head;
    float cone=1.09+.09*h+.073*h*h;
    float front=1.-smoothstep(.39+4.76*rise,1.44+4.76*rise,h);
    float fog=(1.-smoothstep(.57,1.,rad/(spread*cone)))*(1.-smoothstep(4.75,5.94,h));
    float dist=gap+.057*rad+.029*rad*rad;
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
    float column=exp(-1.71*rad)*(1.54*opening+.56)*fade;
    float curl=abs(rad-.65-.49*scroll-.27*bands+.17*cos(uvw.x*3.57+.15*t));
    float wall=exp(-6.4*curl)*fog*(.32+bands+.47*opening)*fade;
    float facet=tip*brim*fade*(.17+bands);
    vec3 hue=mix(vec3(.063,.012,.94),vec3(.0,.41,1.9),smoothstep(.31,.76,turbulence));
    light+=hue*(cloud*.73+wall*1.02)+vec3(.15,1.45,2.73)*facet;
    light+=vec3(.083,.47,1.81)*column+vec3(.053,.87,1.91)*wall*scroll;
    veil+=cloud+column+wall;
  }
  float age=(1.-cool)*smoothstep(-2.3,.9,t)*vigor;
  if(veil*age<.01)discard;
  gl_FragColor=vec4(min(vec3(3.),light*(1.39/(.49+veil))),clamp((1.-exp(-veil))*age,0.,.71));
}`

export function shatter(root, pipe, seed) {
  const clock = { value: 0 }
  const vigor = { value: 1 }
  const { sky, column, pane, seal } = reflection(root, pipe, seed, clock, vigor)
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
    pipe.touch ? 240 : 568,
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
  function fracture(d, power, attached) {
    const quiet = pipe.reduced
    clock.value = (229 + d) / 60
    shaft.visible = attached && d < 40
    column.visible = d > 0.12 && d < 55
    column.position.copy(mesh.position)
    vigor.value = quiet ? 0.62 : power
    sky.visible = attached && d > 0.5 && d < 39
    const weight = quiet ? 0.72 : 1
    // Tall pairs lean outward at different angles. Keep a gap for
    // the central spine and pull the points apart at the shoulders.
    for (let i = 0; i < 11; i++) {
      const k = 1600 + i * 8
      const tall = i % 3 === 0 || i === 5
      const t = d - seed[k + 2] * (tall ? 1.4 : 2.7)
      const show = life(t, 0, 1.67, 22 + seed[k] * 7, 35 + seed[k + 4] * 8)
      if (!show) continue
      const grow = 1 - (1 - s(0, tall ? 5.76 : 6.6, t)) ** 3
      const recoil = s(25, 44, t)
      const angle = i * 2.39996 + 0.27 * seed[k]
      const r = 0.38 + seed[k + 5] * 0.79
      const h = grow * power * (tall ? 2.34 + 0.87 * seed[k + 6] : 1.06 + 1.39 * seed[k + 4])
      const lift = tall ? 0.69 + 0.42 * seed[k + 1] : 0.45 + 0.42 * seed[k + 3]
      origin.set(cos(angle) * r, -0.093 - recoil * 0.21, sin(angle) * r)
      piece(
        angle,
        lift + 0.23 * (1 - grow) - 0.04 * recoil,
        seed[k + 4] * 3,
        h * (1 - 0.14 * recoil),
        0.032 + h * 0.043,
        0.047 + h * 0.031,
        0,
        show,
        seed[k + 3] * 9,
      )
    }
    // Skating shards leave glints in three separated currents. The
    // longer cuts are overtaken by tiny ones before the silver cools.
    const streaks = pipe.touch ? 24 : 60
    for (let i = 0; i < streaks; i++) {
      const k = 1990 + i * 8
      const lane = i % 3
      const t = d - 6 * lane - 5 * seed[k]
      const visible = life(t, 2, 11, 20 + 6 * seed[k + 1], 34 + 15 * seed[k + 2])
      if (!visible) continue
      const run = 1 - (1 - s(0, 32, t)) ** 3
      const theta = 2.17 * lane + 1.29 * seed[k + 3] + 0.64 * run
      const r = (0.67 + run * (1.27 + 0.59 * lane) + seed[k + 4] * 0.46) * weight
      origin.set(r * cos(theta), 0.05 + seed[k + 1] * 0.032, r * sin(theta))
      piece(
        theta + 1.77,
        0.024,
        1.52,
        0.23 + seed[k + 6] * 0.68,
        0.027 + seed[k + 5] * 0.081,
        0.012,
        2,
        visible,
        8 * seed[k + 7],
      )
    }

    // A second shower is trapped in the updraft at body height. The
    // mirrored chips turn edge-on, then tumble through the fading column.
    const caught = pipe.touch ? 66 : 156
    for (let i = 0; i < caught; i++) {
      const k = 6900 + 8 * i
      const t = (d - 1.6 - 23 * seed[k + 1]) / (21 + 24 * seed[k + 2])
      if (t <= 0 || t >= 1) continue
      const turn = i % 3 ? 1 : -1
      const theta = TAU * seed[k] + turn * weight * (2.8 * t - t * t)
      const r = weight * (0.23 + seed[k + 3] + 0.56 * t)
      const h = 0.04 + 1.81 * seed[k + 4] + t * (2.09 + 3.18 * seed[k + 7] - 3.04 * t)
      if (h < 0.025 || h > 3.9) continue
      const opacity = life(t, 0, 0.13, 0.52, 1)
      const size = 0.065 + 0.31 * seed[k + 5] ** 3
      origin.set(r * cos(theta), h, r * sin(theta))
      piece(
        theta + turn * 1.56,
        1.32 - 2.03 * t + 0.64 * seed[k + 6],
        9 * t + theta,
        size,
        size * 0.18,
        size * 0.095,
        1,
        opacity,
        7 * seed[k + 2],
      )
    }

    // Two spray fronts followed by slow fallout from the unravelling
    // mirror. Keep the largest pieces in the air longer than the grit.
    const count = pipe.touch ? 132 : 340
    for (let i = 0; i < count; i++) {
      const k = 2600 + i * 12
      const overhead = i % 3 !== 0
      const late = i % 3 === 2
      const delay = late ? 12 + 15 * seed[k + 2] : (overhead ? 3 : 0) + 8 * seed[k + 2]
      const duration = (late ? 28 : overhead ? 20 : 15) + 20 * seed[k + 4]
      const t = (d - delay) / duration
      if (t < 0 || t >= 1) continue
      const toss = 1 - (1 - t) ** 3
      const theta = TAU * seed[k] + weight * (late ? -0.94 * t : (overhead ? 1.58 : 0.61) * toss)
      const reach = late ? 0.69 + 0.65 * t : (overhead ? 0.22 : 0) + toss
      const radius = weight * (0.46 + seed[k + 3] * (overhead ? 3.41 : 4.29)) * reach
      const rise = overhead
        ? (late ? 2.73 : 3.21) + 0.49 * seed[k + 9] + t * 1.82 * seed[k + 1] - 3.66 * t * t
        : 0.016 + 4 * t * (1.49 + seed[k + 1] * 2.31 - 3.76 * t)
      const show = life(t, 0, 0.09, 0.59, 1)
      const length = (0.042 + 0.179 * seed[k + 6] ** 2) * (1 - 0.57 * t)
      const width = (0.007 + 0.026 * seed[k + 8] ** 2) * (late ? 0.87 : 1)
      const ground = rise < 0.025
      origin.set(radius * cos(theta), Math.max(0.025, rise), radius * sin(theta))
      piece(
        theta + seed[k + 7] * 1.73 * weight,
        ground ? 0 : t * 5.6 + seed[k + 5] * 4,
        t * 8.61 + seed[k + 8] * 5,
        length,
        width,
        width * 0.78,
        1,
        show,
        seed[k + 10] * 9,
      )
    }
  }

  // The debris belongs to the point of impact, independent of which
  // stroke is now playing. A target switch can rebase the entire arena.
  const originAtHit = new V()
  let start = -Infinity,
    strength = 1
  function clear() {
    mesh.count = pane.count = 0
    mesh.visible = shaft.visible = sky.visible = column.visible = pane.visible = false
  }
  return {
    reset() {
      start = -Infinity
      clear()
    },
    update(g, f, across, out) {
      clear()
      if (f != null && f >= 229) {
        const d = f - 229
        strength = g.action.parried ? 1.19 : 1
        mesh.position.set(0, 0, 0)
        if (g.action.confirmed & (1 << 9)) {
          start = (g.time ?? 0) - d / 60
          originAtHit.set(g.field?.ox || 0, g.field?.oy || 0, g.field?.oz || 0)
        }
        fracture(d, strength, true)
      } else if (f != null) {
        seal(f, across, out)
      } else {
        const age = (g.time - start) * 60
        if (!(age >= 0 && age < 75)) return
        mesh.position.set(g.field?.ox || 0, g.field?.oy || 0, g.field?.oz || 0)
        mesh.position.subVectors(originAtHit, mesh.position)
        fracture(age, strength, false)
      }
      pane.visible = pane.count > 0
      if (pane.visible) pane.instanceMatrix.needsUpdate = pane.instanceColor.needsUpdate = true
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    },
  }
}
