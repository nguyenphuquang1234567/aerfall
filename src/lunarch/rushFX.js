import * as T from 'three'
import { smooth as S, lerp, clamp } from '../combat.js'
import { grid, splinters, wash } from './sumi.js'
import { impact, lunarMoves, laneWidth, rushLimit } from './moves.js'
import { rng } from '../mesh.js'

const { sin, cos, max, min, PI } = Math
const V = T.Vector3
const reach = lunarMoves.moonfall.reach
const pulse = (a, b, c, d, t) => S(a, b, t) * (1 - S(c, d, t))

// One curved, double-bevelled vane per stored cut. Root, spine and point
// also describe the closing shears: no billboard or mesh swap on release.
const bladeVert = /* glsl */ `
attribute vec4 rootGlow,hingeSize,tipFade,normalSeed;
varying vec2 st;
varying vec3 posVS, details;
void main(){
  float u=position.x, v=position.y;
  vec3 A=mix(rootGlow.xyz,hingeSize.xyz,u);
  vec3 B=mix(hingeSize.xyz,tipFade.xyz,u);
  vec3 dir=normalize(B-A+vec3(.00001));
  vec3 up=normalize(cross(normalSeed.xyz,dir)+vec3(.00001));
  vec3 n=cross(dir,up);
  float curl=normalSeed.w<0.?.3:normalSeed.w;
  vec3 curve=mix(A,B,u);
  float h=sin(3.141593*u);
  float body=h*(1.31-.79*u)+.18*(1.-u);
  float teeth=smoothstep(.12,.19,u)*(1.-smoothstep(.57,.68,u));
  float notch=max(0.,1.-abs(fract(u*5.+.17)-.47)*6.);
  vec3 p=curve+hingeSize.w*(up*(v*body+.22*teeth*notch*max(v,0.))+
    n*(position.z*body+.81*h*(curl-.3)));
  posVS=(modelViewMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
  details=vec3(rootGlow.w,tipFade.w,normalSeed.w);
  st=uv;
}`
const bladePaint = /* glsl */ `
uniform vec3 heroView;
uniform vec2 stage;
varying vec3 details,posVS;
void main(){
  float u=st.x,v=st.y,w=abs(v),heat=details.x;
  vec2 dp=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float clear=1.-.91*(1.-smoothstep(.19,.67,length(dp*vec2(1.,.54))))*smoothstep(-.04,.27,posVS.z-heroView.z);
  float lens=smoothstep(2.7,5.1,-posVS.z)*(1.-.91*smoothstep(1.3,3.8,posVS.z-heroView.z));
  if(details.z<0.){
    vec2 p=vec2(.44*u-.51*stage.x,v*.89+details.z);
    float filament=texture2D(atlas,p).g;
    float edge=abs(v+.28+.31*(filament-.5));
    float brush=(1.-smoothstep(.27,.74,edge))*(.32+.68*filament);
    float core=line(v+.47+.07*sin(7.*u),.066);
    vec3 col=mix(vec3(.021,.003,.014),vec3(1.85,.012,.046),brush);
    col+=vec3(4.1,2.69,1.17)*heat*core;
    col+=vec3(1.33,.21,.071)*line(v-.5,.042)*filament;
    float opacity=max(core,1.-smoothstep(.69,.98,w+.44*(.54-filament)));
    paint(col,opacity*details.y*lens*clear*smoothstep(0.,.24,u),.063);
    return;
  }
  vec3 n=normalize(cross(dFdx(posVS),dFdy(posVS))+vec3(.000001));
  float shine=abs(dot(n,vec3(.57,.65,.49)));
  float grain=texture2D(atlas,vec2(.83*u,v*.16+details.z)).g;
  float stria=texture2D(atlas,vec2(u*.57-.19*stage.x,v*.82+u*.26)).b;
  float bone=line(v+.052,.053);
  float etched=line(abs(v+.06)-.68+abs(u-.28)*4.9,.051)*(1.-smoothstep(.35,.48,u));
  float fuller=line(v-.47+.14*sin(u*5.),.046)*smoothstep(.33,.57,u);
  float flare=line(u-.36-v*.057,.012);
  float ridge=step(.0,v);
  float exposed=smoothstep(.72,.81,w);
  float a=abs(v+.18*sin(6.*u)-.21);
  float window=smoothstep(.1,.13,u)*(1.-smoothstep(.33,.63,u));
  if(a<window*.157 && v>0.) discard;
  vec3 ink=vec3(.012,.002,.023);
  vec3 red=mix(vec3(.031,.001,.012),vec3(.49,.003,.026),clamp(.53*u+.46*grain+.49*stria,0.,1.));
  vec3 c=mix(ink,red,.25+.49*ridge+.18*shine);
  c=mix(c,ink,exposed*(1.-.8*u));
  c+=vec3(.43,.006,.018)*heat*(.13+stria*.63+.27*ridge);
  float glint=line(fract(1.5*u-.81*stage.x+details.z)-.48,.064);
  vec3 gilt=mix(vec3(.165,.015,.013),vec3(1.78,.83,.33),min(1.,.3*shine+.4*u+.34*heat+.49*glint));
  c=mix(c,gilt,max(etched*.78,max(flare*.32,max(bone*.39,fuller*.35))));
  c=mix(c,gilt,max(smoothstep(.948,.997,w),line(v+.74,.022)*.44));
  c+=vec3(1.37,.56,.28)*smoothstep(.81,1.,u)*(.22+heat);
  c=mix(c,vec3(3.5,1.75,.91),stage.y*(.034+.38*ridge+.28*exposed));
  paint(c,details.y*clear*lens*smoothstep(.0,.043,u),.086);
}`

function vanes(group, pipe, atlas) {
  const geo = new T.InstancedBufferGeometry()
  const n = pipe.touch ? 36 : 66,
    points = [],
    uv = [],
    ix = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    for (const [v, z] of [
      [-1, 0],
      [-0.74, 0.16],
      [0, 0.36],
      [0.78, 0.076],
      [1, 0],
    ]) {
      const j = points.length / 3
      points.push(u, v, z)
      uv.push(u, v)
      if (i && j % 5) ix.push(j - 6, j - 1, j, j, j - 5, j - 6)
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ix)
  const attrs = ['rootGlow', 'hingeSize', 'tipFade', 'normalSeed'].map((name) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(4 * 28), 4).setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name, a)
    return a
  })
  const stage = { value: new T.Vector2() }
  const mesh = wash(
    group,
    pipe,
    atlas,
    'Blood Moon • flight feathers',
    5,
    geo,
    bladePaint,
    { stage },
    bladeVert,
  )
  geo.instanceCount = 0
  function add(a, b, c, axis, size, heat, alpha, seed) {
    if (alpha < 0.008 || size < 0.001) return
    const i = geo.instanceCount++
    attrs[0].setXYZW(i, a.x, a.y, a.z, heat)
    attrs[1].setXYZW(i, b.x, b.y, b.z, size)
    attrs[2].setXYZW(i, c.x, c.y, c.z, alpha)
    attrs[3].setXYZW(i, axis.x, axis.y, axis.z, seed)
  }
  return {
    clear() {
      mesh.visible = false
      geo.instanceCount = 0
    },
    add,
    draw(time, flash) {
      stage.value.set(time, flash)
      mesh.visible = geo.instanceCount > 0
      if (mesh.visible) for (const attr of attrs) attr.needsUpdate = true
    },
  }
}

// Map the actual lane onto the floor, sampling the height at every row.
// The two dotted inlays are the limits before the enamel blows apart.
const groundPaint = /* glsl */ `
uniform vec4 strike;
void main(){
  float t=strike.x,x=st.x,v=st.y*2.-1.;
  float a=abs(v);
  float grain=texture2D(atlas,vec2(2.3*x,1.3*v)).r;
  float flecks=texture2D(atlas,vec2(1.3*x,v*1.7)).b;
  float lineWidth=(.02+.19*grain*grain);
  float edge=line(a-strike.y,.009);
  float sweep=smoothstep(-.52,-.26,t-x*.139)*(1.-smoothstep(-.04,.06,t));
  float arrow=abs(fract(7.*x+.42*a)-.52);
  float etch=max(edge*.88,line(arrow,.07)*line(a-strike.y+.06,.021));
  float split=v+.15*(grain-.5)+.042*sin(x*33.)*flecks;
  float hot=1.-smoothstep(.008,.38,t);
  float grow=smoothstep(-.046,.061,t)* (1.-smoothstep(.43,1.59,t));
  float ink=line(split,lineWidth+.085*flecks)*grow;
  float scar=line(split,.032*grow+.02*grain)*grow;
  float bloom=exp(-7.*a)*hot*grow;
  // Hairline gold seams spread out of both sides of the broken tile.
  vec2 f=vec2(x*9.4,v*3.4);
  float k=abs(fract(f.x+abs(f.y)*.71+grain*.28)-.5);
  float fork=abs(fract(f.x*.71-abs(f.y)*1.08+flecks*.36)-.5);
  float joint=min(k+.21*fork,fork+.095*k);
  float slivers=line(joint,.041)*smoothstep(.29,.73,flecks)*grow*
    (1.-smoothstep(.09,.49,a+.23*grain-.2*hot));
  scar*=smoothstep(.18,.57,grain+.29*flecks+.65*hot);
  vec3 col=mix(vec3(.016,.002,.021),vec3(.82,.002,.018),scar+.78*bloom);
  col+=vec3(3.2,1.91,.73)*(hot*scar+etch*sweep+bloom*strike.w+.73*slivers);
  float fade=smoothstep(.0,.12,x)*(1.-smoothstep(.75,1.,x));
  paint(col,fade*max(max(ink,max(scar,slivers)),max(sweep*(etch+.17*step(a,strike.y)),bloom)),.024);
}`

// Faceted paper-thin plumes pulled out of the seam, at oblique angles
// to the actual thrust. The two lobes stay outside the player's sightline.
const waveVert = /* glsl */ `
attribute vec4 launch;
varying vec2 st;
varying vec2 tone;
varying vec3 posVS;
uniform vec4 strike;
void main(){
  float u=uv.x,v=uv.y;
  float t=clamp((strike.x-.034*launch.w)/(.39+.36*launch.z),0.,1.);
  float snap=1.-(1.-t)*(1.-t)*(1.-t)*(1.-t);
  float angle=launch.x, d=launch.y, side=sign(angle), scale=strike.z;
  float y=u*snap*(1.1+launch.z*4.33)*scale;
  float x=side*(.18+(.6+2.7*abs(angle))*u*snap+1.68*t*t);
  x+=side*(.54+angle*.17)*sin(3.14159*u)*snap;
  float z=d+.74*u*u*snap;
  vec3 p=vec3(x,y-.27*t*t,z);
  p+=vec3(.79,-.48*angle,.65)*v*(.66+.89*launch.w)*sin(3.14159*u)*snap;
  posVS=(modelViewMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*vec4(posVS,1.);
  tone=vec2(t,launch.w);
  st=uv;
}`
const wavePaint = /* glsl */ `
varying vec2 tone;
varying vec3 posVS;
uniform vec3 heroView;
void main(){
  float u=st.x,v=st.y,t=tone.x;
  if(t<=0.||t>=1.)discard;
  vec2 coord=vec2(u*.74-t*.66+tone.y,v*.32+.431*tone.y);
  vec2 flow=texture2D(atlas,coord*.68).ba-.5;
  float k=fract(1.3*t);
  float g=mix(texture2D(atlas,coord+flow*k*.24).g,texture2D(atlas,coord+flow*fract(k+.5)*.24).g,abs(2.*k-1.));
  float m=texture2D(atlas,coord*vec2(.81,2.9)+vec2(.22,0.)).b;
  float d=abs(v+.24*(g-.5))+.71*t+.74*u*u+.65*(1.-m);
  float fade=1.-smoothstep(.61,.98,t);
  float opacity=1.-smoothstep(1.08,1.18,d);
  vec3 col=mix(vec3(.019,.001,.018),vec3(.64,.003,.04),smoothstep(.42,.88,d));
  col+=vec3(.57,.023,.013)*m*(1.-t);
  col+=vec3(3.49,1.79,.87)*((1.-smoothstep(.37,.68,d))+.56*line(d-.98,.037))*(1.-t);
  vec2 dp=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float hole=1.-.92*(1.-smoothstep(.24,.86,length(dp*vec2(1.,.56))));
  paint(col,opacity*fade*hole*smoothstep(2.9,5.8,-posVS.z),.107);
}`
function plumes(group, pipe, atlas, strike) {
  const n = pipe.touch ? 8 : 14,
    seed = rng(92311)
  const geo = new T.InstancedBufferGeometry(),
    part = grid(20, 3).geo
  geo.setIndex(part.index)
  geo.setAttribute('position', part.attributes.position)
  geo.setAttribute('uv', part.attributes.uv)
  const attr = new T.InstancedBufferAttribute(new Float32Array(4 * n), 4)
  for (let i = 0; i < n; i++)
    attr.setXYZW(i, (i % 2 ? 1 : -1) * (0.19 + seed()), -0.83 + (2.7 * i) / n, seed(), seed())
  for (let i = 0; i < geo.attributes.uv.count; i++)
    geo.attributes.uv.setY(i, geo.attributes.uv.getY(i) * 2 - 1)
  geo.instanceCount = n
  geo.setAttribute('launch', attr)
  return wash(group, pipe, atlas, 'Moonfall • torn lacquer', 4, geo, wavePaint, { strike }, waveVert)
}

export function bloodMoon(group, pipe, atlas) {
  const blades = vanes(group, pipe, atlas)
  const strike = { value: new T.Vector4() }
  const n = pipe.touch ? 11 : 22,
    rows = 6,
    floor = grid(n, rows)
  const seam = wash(group, pipe, atlas, 'Moonfall • cutting lane', 1, floor.geo, groundPaint, { strike })
  const plume = plumes(group, pipe, atlas, strike)
  const amount = pipe.touch ? 52 : 125
  const flake = splinters(group, pipe, atlas, 'Blood Moon • gold leaf', amount + 48)
  const rand = rng(95104)
  const seeds = Array.from({ length: amount }, (_, i) => ({
    side: i % 2 ? 1 : -1,
    x: rand(),
    d: rand(),
    z: rand(),
    p: rand() * 6.28,
  }))
  const origin = new V(),
    forward = new V(),
    right = new V(),
    top = new V(0, 1, 0)
  const a = new V(),
    b = new V(),
    c = new V(),
    normal = new V(),
    joint = new V(),
    pivot = new V(),
    end = new V()
  // Store real world contacts so turning after a cut does not drag its spray.
  const sparks = Array.from({ length: 3 }, () => ({
    at: -12,
    p: new V(),
    from: new V(),
    to: new V(),
    dir: 0,
    sign: 1,
    arc: false,
    pass: false,
  }))
  let slot = 0
  function hit(g, d) {
    if (!g.moon.rush || !d.point) return
    const src = sparks[slot++ % sparks.length]
    src.at = g.time
    src.p.copy(d.point)
    src.dir = d.a.dir
    src.arc = !!lunarMoves[d.a.id]?.rush
    src.pass = d.a.id === 'bloodstep'
    if (src.pass) {
      src.from.set(d.a.wx, d.a.originY + 0.62, d.a.wz)
      src.to.set(g.x + (g.field?.ox || 0), src.from.y + 0.69, g.z + (g.field?.oz || 0))
    }
    src.sign = d.i ^ (d.a.id === 'rake' || d.a.id === 'sunder' || d.a.id === 'riposte') ? -1 : 1
  }
  function fragments(g) {
    const f = g.field
    for (const src of sparks) {
      const elapsed = g.time - src.at
      if (elapsed < 0 || elapsed > 0.29) continue
      basis(src.dir)
      pivot.set(src.p.x - (f?.ox || 0), src.p.y - (f?.oy || 0), src.p.z - (f?.oz || 0))
      const w = 1 - S(0.01, 0.217, elapsed)
      if (src.arc && w) {
        // Follow the confirmed cutting hand, not the moving target lock.
        const d = src.sign
        point(a, pivot, -2.19 * d, 0.74, -0.72)
        point(b, pivot, -0.31 * d, -1.34 + elapsed * 4, -1.07)
        point(c, pivot, d * (1.63 + 4.2 * elapsed), 0.85 + elapsed * 1.9, 0.83)
        normal.copy(forward).addScaledVector(top, 0.6 * d)
        blades.add(a, b, c, normal, 0.162 * w, 1.15 * w, w, -1.7)
      } else if (src.pass && w) {
        a.set(f?.ox || 0, f?.oy || 0, f?.oz || 0).negate()
        c.copy(a).add(src.to)
        a.add(src.from)
        b.copy(a)
          .lerp(c, 0.5)
          .addScaledVector(right, 1.63 * w)
        normal.copy(right)
        blades.add(a, b, c, normal, 0.26 * w, 1.55, w, -0.47)
      }
      for (let j = 0; j < (pipe.reduced ? 4 : pipe.touch ? 7 : 12); j++) {
        const k = seeds[j + 2],
          t = clamp(elapsed / (0.16 + 0.13 * k.x))
        if (t === 1) continue
        const u = 1 - (1 - t) ** 2
        const angle = (0.12 + 0.94 * k.d) * src.sign
        const d = (0.26 + 2.03 * u) * k.side * (0.36 + 0.74 * k.x)
        const x = d * cos(angle),
          y = d * sin(angle) + 0.4 * t - 0.66 * t * t
        point(a, pivot, x, y, (k.z - 0.7) * u * 1.86)
        point(b, a, x * (1 - t) * 0.53, y * (1 - t) * 0.63, 0.1 * (1 - t))
        normal
          .copy(top)
          .multiplyScalar(cos(angle))
          .addScaledVector(right, -sin(angle))
          .multiplyScalar((0.014 + 0.035 * k.x) * (1 - t))
        flake.add(a, b, normal, 0.17, 1.79 * (1 - t), 1 - S(0.41, 1, t))
      }
    }
  }
  function reset() {
    for (const spark of sparks) spark.at = -12
    slot = 0
    clear()
  }
  function clear() {
    blades.clear()
    flake.clear()
    plume.visible = seam.visible = false
  }
  function basis(dir) {
    forward.set(sin(dir), 0, cos(dir))
    right.set(cos(dir), 0, -sin(dir))
  }
  function point(out, base, x, y, z) {
    return out.copy(base).addScaledVector(right, x).addScaledVector(top, y).addScaledVector(forward, z)
  }
  function lane(g, r, t, power) {
    const f = g.field
    const width = laneWidth(r.cuts)
    strike.value.set(t, width / 3.4, power * (pipe.reduced ? 0.71 : 1), r.confirmed ? 1 : 0.3)
    seam.visible = t < 1.58
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= rows; j++) {
        point(a, origin, 3.4 * ((2 * j) / rows - 1), 0, (reach * i) / n)
        a.y = (f?.groundAt?.(a.x + f.ox, a.z + f.oz) ?? 0) - (f?.oy || 0) + 0.042
        floor.pos.setXYZ(i * (rows + 1) + j, a.x, a.y, a.z)
      }
    floor.pos.needsUpdate = true
    plume.visible = !!r.confirmed && t > 0 && t < 0.75
    plume.position.copy(origin).addScaledVector(forward, r.focus)
    plume.rotation.y = r.bank
    if (t >= 0 && t < 0.38 && r.confirmed) {
      point(a, origin, 0, 1.2, r.contact || 2)
      pipe.focusImpact?.(a.x, a.y, a.z, t, 1.16 * power, false)
    }
  }
  function burst(t, power) {
    if (t < 0 || t >= 1.23) return
    for (let i = 0; i < amount; i++) {
      if (pipe.reduced && i % 3) continue
      const k = seeds[i],
        age = clamp((t - 0.043 * k.x) / (0.33 + 0.86 * k.z))
      if (!age || age >= 1) continue
      const d = k.side * (0.12 + age * (2.3 + k.x * 6.7))
      const h = (0.36 + 4.02 * k.z) * power
      point(a, origin, d, 0.12 + h * 4 * age * (1 - age), k.d * 2.46 - 1 + age * 0.83)
      const span = pow2(1 - age) * (0.48 + 1.14 * k.x)
      point(b, a, span * k.side, span * 1.43 * (1 - 2 * age), span * 0.37)
      normal
        .copy(right)
        .multiplyScalar(1.28 * (age - 0.5) * k.side)
        .addScaledVector(top, 0.86)
        .addScaledVector(forward, sin(k.p + 13 * age))
        .multiplyScalar((0.029 + 0.093 * k.d) * (1 - age))
      flake.add(a, b, normal, 2.8 * sin(k.p), 0.31 + 1.2 * (1 - age), 1 - S(0.56, 1, age))
    }
  }
  function update(g, rig) {
    clear()
    const l = g.moon,
      r = l.rush,
      fin = l.release,
      f = g.field,
      now = g.time
    if (!r && !fin) return
    fragments(g)
    const t = fin ? now - fin.at - impact : -2,
      age = now - (r || fin).at
    const cuts = (r || fin).cuts,
      strength = cuts / rushLimit,
      power = 0.58 + 0.53 * strength
    const open = r ? pulse(0.01, 0.21, 0.29, 0.67, age) : 0
    const kick = r ? 1 - S(0.03, 0.21, now - r.last) : 0
    const pass = g.action?.id === 'bloodstep' ? pulse(0, 0.078, 0.21, 0.359, g.action.t) : 0
    const attack = fin ? S(-0.417, -0.172, t) : 0
    const hot = fin ? pulse(-0.052, 0, 0.007, 0.105, t) : 0
    const fade = r ? S(0, 0.24, r.until - now) : 1 - S(0.051, 0.385, t)
    const reduce = pipe.reduced ? 0.38 : 1
    if (fin) {
      const x = fin.wx,
        z = fin.wz
      origin.set(x - (f?.ox || 0), (f?.groundAt?.(x, z) ?? 0) - (f?.oy || 0), z - (f?.oz || 0))
      basis(fin.dir)
      lane(g, fin, t, power)
      origin.addScaledVector(forward, fin.focus)
      basis(fin.bank)
      if (fin.confirmed) burst(t, power)
      if (fin.confirmed && cuts === rushLimit && t >= 0 && t < 0.36) {
        // At full pressure the two sharpened rims continue clear through the
        // crossed wings. Both strokes split open from the same contact frame.
        const w = 1 - S(0.037, 0.35, t),
          out = S(0, 0.29, t)
        for (let j = 0; j < 2; j++) {
          const d = j ? 1 : -1
          point(a, origin, -d * 4.3, 0.08 - out, 0.16)
          point(b, origin, d * 1.6, 0.67 + out * 1.21, 0.73)
          point(c, origin, d * (6.15 + out * 1.6), 4.69 + out * 2.03, 1.19)
          normal.copy(forward)
          blades.add(a, b, c, normal, 0.35 * w, 1.7, w, -1.5)
        }
      }
      if (!fade) {
        flake.draw()
        return
      }
    } else basis(g.yaw)
    pivot.set(g.x, (f?.elevation || 0) + g.loft + 1.2, g.z)
    if (rig.chest) rig.chest.getWorldPosition(pivot)
    const flight = l.flight ? 1 : 0
    for (let j = 0; j < 12; j++) {
      const sign = j % 2 ? 1 : -1,
        i = j >> 1,
        u = i / 5
      const lit = j < cuts
      const grow = lit ? (fin ? 1 : S(-0.038, 0.13, now - r.forged[j])) : 0
      const birth = lit && r ? pulse(-0.03, 0.05, 0.069, 0.32, now - r.forged[j]) : 0
      const alpha =
        fade *
        (fin ? (i === 0 ? 0.7 : 0.12) + (i === 0 ? 0.3 : 0.88) * grow : max(open, 0.13 + 0.8 * grow))
      const unfurl = max(grow, open, attack * 0.54)
      const flap = (0.088 * sin(4.9 * now - 0.56 * i) + 0.19 * kick + 0.14 * birth) * reduce
      const wing = (0.3 + 0.62 * unfurl + 0.24 * open + 0.045 * strength) * (1 - 0.48 * pass)
      const length = wing * (2.24 - 1.07 * u + 0.24 * sin(PI * u) - 0.17 * (i % 2))
      const droop = r ? 0.36 * S(0.85, 1.35, now - r.last) * grow : 0
      const y = 1.62 - 2.52 * u + 0.28 * sin(PI * u) + flap - droop
      point(a, pivot, sign * (0.205 + 0.103 * u), 0.19 - 0.57 * u, -0.14 - 0.17 * u)
      point(
        b,
        pivot,
        sign * (0.34 + length * 0.47),
        wing * (0.17 - 0.93 * u) + flap,
        -0.9 - 0.47 * u - pass,
      )
      point(
        c,
        pivot,
        sign * length,
        y * wing + 0.27 * flight,
        -0.22 + 0.73 * u - 1.94 * pass - 0.26 * cos(now * 3 + i),
      )
      if (r && age < 0.238) {
        const socket = rig.halves[j % 2].edge
        a.lerp(socket, 1 - S(0.02, 0.203, age))
        c.lerp(socket, 1 - S(0.019 + 0.012 * i, 0.191 + 0.012 * i, age))
      }
      normal.copy(forward).multiplyScalar(sign).addScaledVector(right, 0.33).addScaledVector(top, -0.27)
      let size = (0.058 + 0.081 * unfurl + 0.029 * birth) * (1 - 0.31 * u)
      let heat = 0.015 + 0.16 * grow + 1.1 * birth + 0.21 * kick + 0.38 * open + 0.08 * strength
      if (attack) {
        // The serrations nest along each jaw as it banks from outside in.
        const fall = S(-0.103 + 0.006 * i, 0.015 + 0.004 * i, t),
          drift = S(0.025, 0.38, t)
        const spread = (1.56 + 1.49 * power) * (1 + 0.33 * u)
        const plane = 0.87 + u * 1.73
        point(
          joint,
          origin,
          sign * (spread * (1 - fall) - fall * (2.05 + 1.97 * u)),
          0.075 + u * 0.39,
          plane - 0.4,
        )
        a.lerp(joint, attack)
        point(
          joint,
          origin,
          sign * (spread * 1.23 * (1 - fall) - 0.52 * fall + 1.02 * u),
          2.57 * power + 0.46 * u,
          plane + 0.24,
        )
        b.lerp(joint, attack)
        point(
          joint,
          origin,
          sign * lerp(0.31 + 5.18 * u, 4.3 * power + 0.46 * u, fall),
          power * (5.49 - 2.8 * u - 1.17 * fall) + 1.44 * drift + min(5,fin.h)*(1-u),
          plane + 1.59 - 0.92 * u,
        )
        c.lerp(joint, attack)
        normal.lerp(end.copy(forward).multiplyScalar(sign).addScaledVector(right, 0.46), attack)
        size = lerp(size, power * (i === 0 ? 0.42 : 0.221 - 0.127 * u) * (1 - 0.83 * drift), attack)
        heat += 0.51 * attack + 0.66 * hot
      }
      blades.add(a, b, c, normal, size, heat, alpha, 0.19 + u * 0.76)
      if (!pipe.touch && i % 2 === 0 && (lit || open > 0.08 || attack)) {
        joint.copy(b).addScaledVector(top, -size * 2.26)
        end
          .copy(c)
          .lerp(b, 0.16)
          .addScaledVector(top, -size * 1.38)
        blades.add(a, joint, end, normal, size * 0.22, heat + 0.19, alpha * 0.69, 0.06)
      }
      if (r && (birth || open > 0.04 || pass)) {
        joint.copy(c).lerp(b, 0.27)
        end
          .copy(c)
          .addScaledVector(right, sign * (0.14 + 0.22 * birth))
          .addScaledVector(forward, -pass)
        normal.copy(top).multiplyScalar(0.027)
        flake.add(joint, end, normal, -6, 0.81 + birth, max(birth, open, pass))
      }
    }
    blades.draw(now, hot * reduce)
    flake.draw()
  }
  return { update, reset, hit }
}
const pow2 = (x) => x * x
