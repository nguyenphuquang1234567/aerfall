import * as T from 'three'
import { smooth as S } from '../combat.js'
import { radius } from './blade.js'
import { impact } from './moves.js'
import { grid, wash, strip } from './sumi.js'

const { PI, sin, cos } = Math
const V = T.Vector3

// Two closed hemispheres. Their local equators are the cut faces, so the
// seam keeps its thickness as the player steers the fall or moves the lens.
const lunarFace = /* glsl */ `
varying vec3 local, normalVS, view;
uniform float age, openCut, lit;
float basin(vec2 p,vec2 center,float r){
  float d=length(p-center)/r;
  float bowl=1.-smoothstep(.46,.92,d);
  float lip=1.-smoothstep(.04,.2,abs(d-.95));
  return .24*lip-.51*bowl;
}
void main(){
  vec3 n=normalize(local+vec3(.00001));
  float limb=1.-clamp(dot(normalize(normalVS+vec3(.00001)),normalize(view+vec3(.00001))),0.,1.);
  vec2 p=n.xy;
  vec2 curl=texture2D(atlas,p*.33+.17).ba-.5;
  vec2 rock=p+curl*.033;
  float maria=texture2D(atlas,rock*.4).r;
  float relief=texture2D(atlas,rock*1.39).r;
  float grain=texture2D(atlas,rock*5.3).r;
  float stone=.43*maria+.38*relief+.19*grain;
  float mineral=.61*smoothstep(.34,.71,stone)+.39*stone;
  float crater=basin(rock,vec2(-.13,-.49),.084)+basin(rock,vec2(.36,.36),.174)
    +basin(rock,vec2(.17,.21),.091)+basin(rock,vec2(-.55,.11),.22)
    +basin(rock,vec2(-.51,.39),.082)+basin(rock,vec2(.55,-.22),.131)
    +basin(rock,vec2(.36,-.16),.062);
  vec2 ray=rock-vec2(-.13,-.49);
  vec2 dir=ray/max(.0001,length(ray));
  float ejecta=texture2D(atlas,dir*1.4).r*smoothstep(.06,.15,length(ray))*exp(-length(ray)*4.);
  float height=clamp(.015+mineral+.66*crater+.67*ejecta,0.,1.);
  float light=clamp(.68-.24*p.x+.23*p.y,0.,1.);
  float dry=smoothstep(.31,.66,height+.12*grain);
  float dye=mix(.23,1.,dry)*light;
  vec3 charcoal=vec3(.006,.003,.011);
  vec3 red=mix(vec3(.145,.001,.011),vec3(.97,.006,.023),dye);
  red+=vec3(.59,.103,.048)*smoothstep(.71,.86,height)*light;
  vec3 dark=mix(charcoal,vec3(.065,.014,.027),dye);
  float e=length(p-vec2(.46,-.31)*(1.+1.86*lit))-(.99-.81*lit);
  float bright=smoothstep(-.018,.085,e+(grain-.5)*.04);
  vec3 color=mix(dark,red,bright);
  color+=vec3(1.57,.121,.029)*exp(-abs(e)*38.)*(.08+height*height);
  // Wind pulls carbon across the shaded face in flattened strata.
  vec2 w=vec2(.26*(p.x-.19*age),.76*(p.y-.39*p.x));
  float veil=texture2D(atlas,w+.056*curl).g;
  float stain=smoothstep(.49,.63,.54*veil+.21*grain+.25*maria-.21*p.y+.1*p.x);
  color=mix(color,charcoal,stain*(.53+.44*veil));
  color+=vec3(.57,.05,.019)*limb*limb*height;
  color+=vec3(2.19,1.16,.42)*smoothstep(.81,.96,limb)*smoothstep(.41,.69,height);
  float trace=smoothstep(-.1,.09,2.32*smoothstep(8.4,8.86,age)-1.11-p.x);
  float seam=abs(local.y);
  float heat=trace*(1.-smoothstep(10.31,10.72,age));
  float split=seam-.016-.031*abs(grain-.4);
  color=mix(color,charcoal,(1.-smoothstep(.005,.041,split))*heat);
  color+=vec3(2.61,.36,.066)*exp(-seam*21.)*heat*mineral;
  color+=vec3(3.54,2.35,1.68)*heat*line(seam,.004+.005*openCut);
  if(seam<.00001 && openCut<.001)discard;
  if(seam<.00001) color=mix(vec3(.066,.001,.01),vec3(1.74,.18,.054),dot(local,local))*heat;
  paint(color,st.x,.075);
}`
const lunarVert = /* glsl */ `
varying vec2 st;
varying vec3 local, normalVS, view;
uniform float alpha;
void main(){
  local=position;
  normalVS=normalMatrix*normal;
  vec4 p=modelViewMatrix*vec4(position,1.);
  view=-p.xyz;st=vec2(alpha,0.);
  gl_Position=projectionMatrix*p;
}`

function hemisphere(side, small) {
  const geo = new T.SphereGeometry(
    1,
    small ? 56 : 96,
    small ? 22 : 38,
    0,
    2 * PI,
    side > 0 ? 0 : PI / 2,
    PI / 2,
  )
  // Close the equator with a fan so the bright cross-section is visible
  // from above as well as from the broadside camera.
  const row = small ? 57 : 97
  const first = side > 0 ? geo.attributes.position.count - row : 0
  const idx = Array.from(geo.index.array)
  for (let i = 1; i < row - 2; i++) {
    if (side > 0) idx.push(first, first + i + 1, first + i)
    else idx.push(first, first + i, first + i + 1)
  }
  geo.setIndex(idx)
  return geo
}

function bloodMoon(group, pipe, atlas) {
  const alpha = { value: 0 },
    age = { value: 0 },
    lit = { value: 0 },
    openCut = { value: 0 }
  const bodies = [1, -1].map((sign) => {
    const m = wash(
      group,
      pipe,
      atlas,
      'Lunar • umbra ' + sign,
      2,
      hemisphere(sign, pipe.touch),
      lunarFace,
      { alpha, age, lit, openCut },
      lunarVert,
    )
    m.material.side = T.FrontSide
    return m
  })
  // Dry brush at the silhouette. Light leaks down the fracture only
  // while the two cut faces draw apart.
  const aura = wash(
    group,
    pipe,
    atlas,
    'Lunar • penumbra',
    1,
    new T.PlaneGeometry(3.42, 3.42),
    /* glsl */ `
    uniform float alpha, age, openCut;
    void main(){
      vec2 p=(st-.5)*3.42;
      float r=length(p);
      vec2 dir=p/max(.001,r);
      vec2 q=p*.63+dir*.29;
      vec2 flow=texture2D(atlas,q*.54-age*.021).ba-.5;
      vec2 cloud=texture2D(atlas,q+flow*.196+age*.033).rg;
      float fine=texture2D(atlas,p*2.43+flow*.21).r;
      float ink=.62*cloud.x+.19*cloud.y+.19*fine;
      float rake=exp(-abs(p.y-.48*p.x+.08*flow.x)*3.1);
      float shadow=1.-smoothstep(.93,1.34,r-.36*(ink-.42)-.09*rake);
      float tooth=smoothstep(.35,.61,ink+.12*flow.y);
      float light=exp(-abs(r-.69)*5.);
      float kiss=smoothstep(.56,.81,ink)*light;
      float scar=exp(-abs(p.y)*74.)*(1.-smoothstep(1.18,1.7,abs(p.x)))*openCut;
      vec3 c=vec3(.006,.003,.012)+vec3(.24,.002,.005)*(light*ink);
      c+=vec3(1.66,.035,.013)*kiss;
      c+=vec3(3.91,1.61,.42)*scar;
      float opacity=max(shadow*(.31+.73*tooth),scar+light*.38);
      paint(c,alpha*opacity*(1.-smoothstep(1.47,1.68,r)),.17);
    }`,
    { alpha: { value: 0 }, age, openCut },
  )
  const offset = new V()
  const turn = new T.Quaternion(),
    axis = new V(0, 0, 1)
  return (g, rig, t) => {
    const launch = S(0.236, 0.45, t) * (1 - S(1.78, 2.01, t))
    const grow = S(5.06, 6.12, t) * (1 - S(10.38, 10.93, t))
    const catchLight = S(11.63, 11.97, t) * (1 - S(12.24, 12.52, t))
    const k = launch + grow + catchLight
    aura.visible = bodies[0].visible = bodies[1].visible = k > 0.002
    if (!aura.visible) return
    const a = g.action,
      ring = rig.halves[0].mesh
    const r = radius * ring.scale.x
    const split = S(8.86, 9.91, t) * (1 - S(10.37, 10.98, t))
    // Only the matched cut to Liora's boots needs a clear background.
    // The reduced-motion camera holds on the full moon throughout.
    const close = !pipe.reduced && t >= 7.09 && t < 8.405
    aura.material.uniforms.alpha.value = close ? k * 0.08 : k
    alpha.value = k
    age.value = t
    lit.value = grow * S(6.83, 8.74, t) + 0.54 * launch
    openCut.value = split
    if (grow) {
      turn.setFromAxisAngle(offset.set(0, 1, 0), a.stage)
      turn.multiply(aura.quaternion.setFromAxisAngle(axis, 0.46 - 0.18 * S(8.9, 10.37, t)))
    } else turn.copy(ring.quaternion)
    aura.position.copy(ring.position)
    aura.quaternion.copy(turn)
    aura.scale.setScalar(r)
    for (let i = 0; i < 2; i++) {
      const m = bodies[i],
        s = i ? -1 : 1
      m.quaternion.copy(turn)
      m.position.copy(ring.position).add(
        offset
          .set(0.171 * s * split, 0.105 * s * split, 0.026 * s * split)
          .applyQuaternion(turn)
          .multiplyScalar(r),
      )
      m.scale.setScalar(r * (0.27 + 0.425 * k))
    }
  }
}

// The incision fans upward as one broken splash on each side. Flow
// is radial from the contact and erodes first at the top of the spray.
const rupture = /* glsl */ `
uniform float phase,weight;
void main(){
  float u=1.-st.x, v=st.y;
  float slope=(v-.37)/(u+.33);
  vec2 q=vec2(u*1.33-phase, slope*2.73+.27*u);
  vec2 swirl=texture2D(atlas,q*.49).ba-.5;
  float grain=texture2D(atlas,q*vec2(2.1,1.96)+swirl*.12).r-.5;
  vec2 n=texture2D(atlas,q+swirl*.059).rg-.5;
  float mist=.5+.62*n.r+.38*grain;
  float strand=n.g+.27*grain;
  float crest=.56+.12*u+.83*strand+.42*n.r;
  float red=smoothstep(.1,.53,u+strand*1.35-.49*v);
  float rake=exp(-abs(v-.37+.12*u+.12*strand)*37.);
  float fringe=abs(v-crest);
  float leaf=line(fringe,.014)*smoothstep(.41,.86,mist);
  float ink=smoothstep(.37,.57,mist+.95*n.g);
  float erode=1.-smoothstep(crest-.036,crest+.14,v+.7*(1.-weight));
  float body=ink*erode;
  float glow=exp(-34.*abs(v-.39-.079*grain))*max(0.,.75-u)*ink;
  vec3 c=mix(vec3(.003,.001,.011),vec3(.38,.002,.013),red*mist);
  c+=vec3(1.14,.008,.012)*smoothstep(.46,.62,v+strand)*red;
  c+=vec3(2.2,.19,.032)*rake*red;
  c+=vec3(3.72,1.81,.81)*(glow+leaf);
  float feather=smoothstep(.0,.21,u)*(1.-smoothstep(.79,1.,u+.16*grain));
  float edge=smoothstep(.12,.32,v)*(1.-smoothstep(.82,1.,v));
  paint(c,max(max(body,rake*ink),max(glow,leaf))*edge*feather*weight,.12);
}`

// The blade travels along the local X axis. Sample the actual ground under
// a continuous, tapering incision. Two lips lift, split and retract into it.
function fault(group, pipe, atlas) {
  const n = pipe.touch ? 72 : 136,
    rows = pipe.touch ? 7 : 12
  const { geo, pos } = grid(n, rows)
  const clock = { value: 0 }
  const scar = wash(
    group,
    pipe,
    atlas,
    'Lunar • cleft',
    3,
    geo,
    /* glsl */ `
    uniform float clock;
    void main(){
      float x=2.*st.x-1., z=2.*st.y-1.;
      float taper=max(0.,1.-x*x);
      vec2 uv=vec2(1.27*x,z*.45);
      float dirt=texture2D(atlas,uv).r-.5;
      float crack=texture2D(atlas,uv*vec2(3.17,.86)).g-.5;
      float rock=texture2D(atlas,uv*5.33).r-.5;
      float hot=1.-smoothstep(.09,1.18,clock);
      float cool=1.-smoothstep(1.32,4.36,clock+.86*dirt+.54*rock+.7*abs(z));
      float split=smoothstep(-.04,.13,clock-.146*abs(x));
      float enter=smoothstep(-.83,-.08,clock+.29*abs(x));
      float bevel=.86*taper+.14;
      float spine=abs(z+.017*dirt);
      float branch=abs(z+.25*dirt+.26*crack+.13*rock);
      float ink=1.-smoothstep(.16,.34,branch-.18*dirt);
      float inner=1.-smoothstep(.037,.097,spine+.055*rock);
      float edge=line(branch-.236,.024)*max(0.,.57+crack);
      float light=exp(-spine*6.);
      float splinter=smoothstep(.14,.29,crack+.5*rock)*line(branch-.44,.071);
      float ray=line(spine,.012+.016*split);
      float fade=smoothstep(.0,.28,taper)*cool;
      vec3 color=vec3(.003,.001,.01)+vec3(.11,.002,.006)*ink*(dirt+.51);
      color+=vec3(.94,.006,.022)*(edge+inner+splinter)*(.3+.7*hot);
      color+=vec3(1.03,.034,.012)*light*hot*split;
      color+=vec3(3.46,1.53,.49)*ray*hot*(.31+.69*split);
      float stain=(.79*ink+splinter+edge+.36*light)*split;
      float glow=.4*hot*split*(1.-smoothstep(.23,.99,abs(z)));
      float opacity=max(stain,enter*(.89*ray+.57*inner+glow));
      paint(color,opacity*fade*bevel,.024);
    }`,
    { clock },
  )
  const edges = [0, 1].map((j) => strip(group, pipe, atlas, 'Lunar • split ' + j, rupture))
  const p = new V(),
    width = new V()
  let last = null
  function reset() {
    last = null
    scar.visible = false
    for (const edge of edges) edge.mesh.visible = false
  }
  function draw(g, t) {
    const f = g.field,
      l = g.moon,
      point = l.scar
    const time = point ? g.time - point.at : t - impact
    clock.value = time
    scar.visible = time > -0.94 && time < 4.69
    for (const edge of edges) edge.mesh.visible = false
    if (!scar.visible) return reset()
    const x = point?.x ?? (f?.ox || 0),
      z = point?.z ?? (f?.oz || 0),
      dir = point?.dir ?? g.action.stage
    const c = cos(dir),
      s = sin(dir)
    scar.position.set(x - (f?.ox || 0), -(f?.oy || 0), z - (f?.oz || 0))
    if (last !== (point || g.action)) {
      last = point || g.action
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          along = (u - 0.5) * 26
        const taper = sin(PI * u)
        const drift = 0.093 * taper * sin(PI * u * 3)
        for (let j = 0; j <= rows; j++) {
          const across = ((2 * j) / rows - 1) * (2.1 * taper + 0.18) + drift
          const dx = c * along + s * across,
            dz = -s * along + c * across
          const h = f?.groundAt?.(x + dx, z + dz) || 0
          pos.setXYZ(i * (rows + 1) + j, dx, h + 0.047, dz)
        }
      }
      pos.needsUpdate = true
    }
    if (time < -0.1 || time > 0.98) return
    const h = f?.groundAt?.(x, z) || 0
    const o = scar.position
    if (time < 0.42) pipe.focusImpact?.(o.x, h + o.y + 0.61, o.z, time, 1.09, false)
    if (time < 0) return
    for (let j = 0; j < 2; j++) {
      const edge = edges[j],
        sign = j ? -1 : 1
      const open = 1 - (1 - Math.min(1, (time + 0.022) / 0.42)) ** 3,
        collapse = S(0.079, 0.83, time)
      const release = 1 - S(0.12, 0.67, time)
      for (let i = 0; i <= edge.n; i++) {
        const u = i / edge.n
        const k = (1 - u) * open + u * collapse * 0.93
        const along = sign * (0.32 + 11.91 * k)
        const across = -0.86 - 1.46 * sin(k * PI) + sign * 0.51 * k
        const dx = c * along + s * across,
          dz = -s * along + c * across
        const y = (f?.groundAt?.(x + dx, z + dz) || 0) + o.y + 0.031
        const curl = sin(PI * u)
        const crest = 0.65 * curl + (j ? 5.06 : 6.6) * k * k + 0.06
        p.set(dx + o.x, y + crest * release * (j ? 0.89 : 1), dz + o.z)
        width.set(-c * sign * k * 0.47, 1, s * sign * k * 0.47).normalize()
        edge.rails(i, p, width, (2.75 + 8.71 * open) * (0.16 + 0.84 * curl) * release)
      }
      edge.draw(release, time * 0.41 + j * 0.37)
    }
  }
  return { draw, reset }
}

export function eclipse(group, pipe, atlas) {
  const moon = bloodMoon(group, pipe, atlas)
  const scar = fault(group, pipe, atlas)
  return {
    update(g, rig) {
      const t = g.action?.id === 'r' ? g.action.t : 0
      moon(g, rig, t)
      scar.draw(g, t)
    },
    reset() {
      scar.reset()
    },
  }
}
