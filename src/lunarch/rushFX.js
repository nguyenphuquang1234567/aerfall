import * as T from 'three'
import { smooth as S, lerp, clamp } from '../combat.js'
import { grid, splinters, wash } from './sumi.js'
import { lunarMoves, laneWidth, rushLimit } from './moves.js'
import { rushPetals } from './plum.js'
import { moonfallTime } from './rush.js'
import { moonfall } from './moonfall.js'
import { rng } from '../mesh.js'

const { sin, cos, max, min, PI } = Math
const V = T.Vector3
const reach = lunarMoves.moonfall.reach
// Root, reach and curl of one bank, top to bottom. The two serrated
// shoulders and the upturned low point leave irregular windows between cuts.
const bank = [
  [1.02, 0.61, 0.49, 0.57, 1.22, 0.32],
  [1.23, 0.39, 0.18, 1.13, 1.06, 0.39],
  [1.53, 0.19, 0.37, 1.07, 0.58, 0.31],
  [1.56, -0.085, 0.09, 1.49, 0.23, 0.33],
  [1.47, -0.28, 0.24, 1.11, -0.14, 0.26],
  [1.13, -0.54, 0.4, 1.11, -0.31, 0.19],
]
const pulse = (a, b, c, d, t) => S(a, b, t) * (1 - S(c, d, t))

// The same folded steel bevel implements the small stored blades and the two
// opposing edges. A negative seed selects the wet ink attached to the bevel.
const bladeVert = /* glsl */ `
attribute vec4 rootGlow,hingeSize,tipFade,normalSeed;
varying vec2 st;
varying vec3 posVS, details;
void main(){
  float u=position.x,v=position.y;
  vec3 A=mix(rootGlow.xyz,hingeSize.xyz,u);
  vec3 B=mix(hingeSize.xyz,tipFade.xyz,u);
  vec3 dir=normalize(B-A+vec3(.00001));
  vec3 up=normalize(cross(normalSeed.xyz,dir)+vec3(.00001));
  vec3 n=cross(dir,up);
  vec3 curve=mix(A,B,u);
  float h=max(0.,sin(3.141593*u));
  float barb=1.-smoothstep(.0,.12,abs(u-.27));
  float back=1.-smoothstep(.0,.066,abs(u-.41));
  float body=h*(1.37-.95*u)+.12*(1.-u);
  float ink=step(normalSeed.w,-.01);
  float flare=(.43*barb+.22*back)*(1.-ink)*max(0.,v);
  vec3 p=curve+hingeSize.w*(up*(v*body+flare)+n*(position.z*body+.7*h*(abs(normalSeed.w)-.3)));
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
  float hole=smoothstep(.19,.78,length(dp*vec2(1.,.57)));
  float clear=1.-.94*(1.-hole)*smoothstep(-.14,.26,posVS.z-heroView.z);
  float lens=smoothstep(1.,3.2,-posVS.z)*(1.-.89*smoothstep(1.2,3.5,posVS.z-heroView.z));
  vec2 coord=vec2(.62*u-.28*stage.x,.44*v+details.z);
  float fibre=texture2D(atlas,coord).g;
  float fine=texture2D(atlas,coord*vec2(1.43,3.1)).g;
  vec3 black=vec3(.005,.002,.015), ivory=vec3(3.83,2.5,1.27);
  if(details.z<0.){
    float plume=abs(v+.21*(fibre-.5))+.67*(.61-fine);
    float opacity=1.-smoothstep(.54,.82,plume);
    float heart=line(v+.32+.037*sin(u*17.),.055+.038*fibre);
    vec3 c=mix(black,vec3(1.28,.003,.037),smoothstep(.37,.64,fibre+.34*fine-.42*plume));
    c+=vec3(1.27,.052,.008)*line(plume-.47,.023)*fibre;
    c+=ivory*(.22+heat)*heart;
    c+=vec3(1.77,.43,.084)*line(v-.81,.018)*smoothstep(.37,.78,fine);
    paint(c,max(heart,opacity)*details.y*lens*clear*smoothstep(.0,.17,u),.068);
    return;
  }
  // A cut-out between the two tines, a forged hamon and damascened
  // five-petal inlay. Keep a black back even at the hottest part of a swing.
  float gap=abs(v-.52+.19*sin(6.*u))+abs(u-.34)*1.07;
  if(gap<.144)discard;
  float gilded=max(line(gap-.178,.021),line(v-.54+.42*sin(4.6*u),.026));
  float edge=1.-smoothstep(-.86,-.78,v);
  float grind=1.-smoothstep(-.72,-.49,v+.17*(fibre-.5));
  float ridge=step(0.,v);
  vec3 ruby=mix(vec3(.076,.001,.018),vec3(.94,.004,.044),smoothstep(.11,.87,u+.59*fibre-.24*fine));
  vec3 c=mix(black,ruby,.16+.46*(1.-ridge)+.25*heat);
  c=mix(c,black,smoothstep(.66,.84,v)*.96);
  float flare=line(u-.22-.09*v,.019);
  float gleam=1.-smoothstep(.0,.22,abs(fract(.85*u-.72*stage.x+details.z)-.56));
  vec3 brass=mix(vec3(.29,.067,.025),vec3(1.83,.86,.39),clamp(.19+.49*heat+.55*gleam,0.,1.));
  c+=vec3(.85,.006,.022)*grind*(.31+heat);
  c=mix(c,brass,max(max(gilded,flare*.74),line(v-.924,.043)));
  c=mix(c,ivory*(.26+.61*heat+.19*gleam),edge);
  c+=vec3(1.83,.24,.094)*smoothstep(.69,1.,u)*(.28+heat);
  vec2 p=vec2((u-.29)*6.8,v+.14);
  float r=length(p);
  float flower=.33+.12*cos(5.*atan(p.y,p.x+.000001));
  c=mix(c,brass,1.-smoothstep(flower-.032,flower+.032,r));
  c=mix(c,black,1.-smoothstep(.065,.095,r));
  c=mix(c,ivory,stage.y*clamp((.16+.82*grind+.21*flare),0.,1.));
  paint(c,details.y*clear*lens*smoothstep(.0,.051,u),.061);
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
    const a = new T.InstancedBufferAttribute(new Float32Array(4 * (rushLimit * 3 + 8)), 4).setUsage(
      T.DynamicDrawUsage,
    )
    geo.setAttribute(name, a)
    return a
  })
  const stage = { value: new T.Vector2() }
  const mesh = wash(
    group,
    pipe,
    atlas,
    'Blood Moon • twelve plum knives',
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

// One terrain-following surface handles the actual lane, spilled enamel
// and a broken reflection. The shadows extend beyond the damage footprint.
const groundPaint = /* glsl */ `
uniform vec3 strike;
uniform vec3 bearing;
void main(){
  float t=strike.x,x=st.x*1.5-.5,v=(st.y*2.-1.)*2.;
  vec2 local=vec2(v*3.4,x*${reach.toFixed(2)}-bearing.x);
  vec2 p=mat2(bearing.y,bearing.z,-bearing.z,bearing.y)*local;
  float a=abs(v);
  vec2 q=vec2(2.3*x,1.3*v);
  float grain=texture2D(atlas,q).r;
  float flecks=texture2D(atlas,q*vec2(.61,1.37)).b;
  float edge=line(a-strike.y,.01);
  float sweep=smoothstep(-.47,-.29,t-x*.136)*(1.-smoothstep(-.04,.06,t));
  float arrow=abs(fract(7.*x+.42*a)-.52);
  float etch=max(edge,line(arrow,.07)*line(a-strike.y+.06,.024));
  float split=v+.15*(grain-.5)+.042*sin(x*33.)*flecks;
  float hot=1.-smoothstep(.008,.38,t);
  float grow=smoothstep(-.046,.061,t)*(1.-smoothstep(.43,1.59,t))*strike.z;
  float ink=line(split,.02+.19*grain*grain+.085*flecks)*grow;
  float scar=line(split,.032*grow+.02*grain)*grow;
  vec2 f=vec2(x*9.4,v*3.4);
  float k=abs(fract(f.x+abs(f.y)*.71+grain*.28)-.5);
  float fork=abs(fract(f.x*.71-abs(f.y)*1.08+flecks*.36)-.5);
  float joint=min(k+.21*fork,fork+.095*k);
  float slivers=line(joint,.041)*smoothstep(.29,.73,flecks)*grow*
    (1.-smoothstep(.09,.49,a+.23*grain-.2*hot));
  scar*=smoothstep(.18,.57,grain+.29*flecks+.65*hot);
  vec3 col=mix(vec3(.016,.002,.021),vec3(.82,.002,.018),min(1.,scar+.78*hot*grow*ink));
  col+=vec3(3.2,1.91,.73)*(hot*scar+etch*sweep+.73*slivers);
  float lane=smoothstep(.0,.042,x)*(1.-smoothstep(.94,1.,x));
  float mark=lane*max(max(ink,max(scar,slivers)),sweep*(etch+.14*step(a,strike.y)));
  float reveal=smoothstep(-.395,-.15,t)*(1.-smoothstep(.05,.31+.84*strike.z,t));
  vec2 s=p*vec2(.19,.27);
  float ripple=texture2D(atlas,s*vec2(.48,1.73)+vec2(0.,.13*t)).g;
  float grainInk=texture2D(atlas,s*vec2(1.21,1.75)).g;
  float d=length(s-vec2(0.,.29))+.44*(.55-grain)+.26*(.5-grainInk);
  float flood=1.-smoothstep(.67,1.21,d+1.-reveal);
  float root=abs(abs(p.x)-1.65-.43*grain);
  float brush=exp(-2.3*abs(p.y-.51))*line(root,.27+grainInk*1.81);
  vec2 lens=(p-vec2(.57*(ripple-.5),1.77))*vec2(.38,.26);
  float reflection=1.-smoothstep(.47,1.16,length(lens)+.43*(.52-ripple));
  vec3 surface=mix(vec3(.006,.001,.017),vec3(.87,.005,.038),reflection*(.39+.73*ripple));
  surface+=vec3(2.21,.53,.091)*reflection*smoothstep(.62,.82,grainInk)*ripple;
  surface+=vec3(1.03,.016,.028)*brush*(.23+.51*grainInk);
  float alpha=reveal*max(.73*flood,.88*brush)*smoothstep(0.,.085,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
  paint(mix(surface,col,clamp(mark*1.71,0.,1.)),max(mark,alpha),.025);
}`

export function bloodMoon(group, pipe, atlas) {
  const blades = vanes(group, pipe, atlas)
  const garden = moonfall(group, pipe, atlas)
  const petals = rushPetals(group, pipe, atlas)
  const strike = { value: new V() }
  const bearing = { value: new V() }
  const n = pipe.touch ? 14 : 26,
    rows = pipe.touch ? 8 : 14,
    floor = grid(n, rows)
  const seam = wash(group, pipe, atlas, 'Moonfall • cutting lane', 1, floor.geo, groundPaint, {
    strike,
    bearing,
  })
  const amount = pipe.touch ? 36 : 86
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
    pass: false,
  }))
  let slot = 0
  function hit(g, d) {
    if (!g.moon.rush || !d.point) return
    const src = sparks[slot++ % sparks.length]
    src.at = g.time
    src.p.copy(d.point)
    src.dir = d.a.dir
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
      if (elapsed < 0 || elapsed > 0.54) continue
      basis(src.dir)
      pivot.set(src.p.x - (f?.ox || 0), src.p.y - (f?.oy || 0), src.p.z - (f?.oz || 0))
      const w = 1 - S(0.01, 0.217, elapsed)
      if (src.pass && w) {
        a.set(f?.ox || 0, f?.oy || 0, f?.oz || 0).negate()
        c.copy(a).add(src.to)
        a.add(src.from)
        b.copy(a)
          .lerp(c, 0.5)
          .addScaledVector(right, 1.63 * w)
        normal.copy(right)
        blades.add(a, b, c, normal, 0.26 * w, 1.55, w, -0.47)
      }
      for (let i = 0; i < (pipe.reduced ? 3 : pipe.touch ? 6 : 10); i++) {
        const seed = seeds[i + 8]
        const t = clamp(elapsed / (0.27 + 0.27 * seed.z))
        const out = 1 - (1 - t) ** 3
        const offset = (0.23 + 1.65 * seed.x) * seed.side * out
        point(
          a,
          pivot,
          offset,
          offset * 0.53 * src.sign + 1.27 * seed.d * out - 1.32 * t * t,
          1.81 * (seed.d - 0.6) * out,
        )
        petals.add(
          a,
          0.055 + 0.109 * seed.d,
          seed.p + t * 5.6,
          seed.d * 11 + t * 6.5,
          seed.z,
          1 - S(0.32, 1, t),
        )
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
    garden.clear()
    petals.clear()
    blades.clear()
    flake.clear()
    seam.visible = false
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
    strike.value.set(t, width / 3.4, r.confirmed ? 1 : 0)
    bearing.value.set(r.focus, cos(r.dir - r.bank), sin(r.bank - r.dir))
    seam.visible = t < (r.confirmed ? 1.59 : 0.31)
    if (!seam.visible) return
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= rows; j++) {
        point(a, origin, 6.8 * ((2 * j) / rows - 1), 0, reach * ((1.5 * i) / n - 0.5))
        a.y = (f?.groundAt?.(a.x + f.ox, a.z + f.oz) ?? 0) - (f?.oy || 0) + 0.042
        floor.pos.setXYZ(i * (rows + 1) + j, a.x, a.y, a.z)
      }
    floor.pos.needsUpdate = true
    if (!pipe.reduced && ((t >= -0.11 && t < 0) || (t < 0.38 && r.confirmed))) {
      point(a, origin, 0, 1.2, r.contact ?? r.focus)
      pipe.focusImpact?.(a.x, a.y, a.z, t, 1.09 * power, false)
    }
  }
  function burst(t, power) {
    if (t < 0 || t >= 1.23) return
    for (let i = 0; i < amount; i++) {
      if (pipe.reduced && i % 3) continue
      const k = seeds[i],
        age = clamp((t - 0.043 * k.x) / (0.33 + 0.86 * k.z))
      if (!age || age >= 1) continue
      const d = k.side * (0.12 + (1 - (1 - age) ** 3) * (1.83 + k.x * 5.7))
      const h = (0.24 + 2.53 * k.z) * power
      point(a, origin, d, 0.12 + h * 4 * age * (1 - age), k.d * 2.46 - 1 + age * 0.83)
      const span = (1 - age) ** 4 * (0.23 + 1.06 * k.x)
      point(b, a, span * k.side, span * 1.43 * (1 - 2 * age), span * 0.37)
      normal
        .copy(right)
        .multiplyScalar(1.28 * (age - 0.5) * k.side)
        .addScaledVector(top, 0.86)
        .addScaledVector(forward, sin(k.p + 13 * age))
        .multiplyScalar((0.019 + 0.047 * k.d) * (1 - age))
      flake.add(a, b, normal, 2.8 * sin(k.p), 0.31 + 1.2 * (1 - age), 1 - S(0.56, 1, age))
    }
  }
  // Cast from the real hands. The two brush marks travel out of the arc
  // before the first hit can earn a knife.
  function draw(rig, age, motion) {
    if (age >= 1.03) return
    const sweep = S(0.042, 0.333, age)
    const show = pulse(0.0, 0.08, 0.23, 0.56, age)
    for (let j = 0; j < 2; j++) {
      const dir = j ? 1 : -1
      const edge = rig.halves[j].edge
      a.copy(edge).lerp(point(end, pivot, dir * (0.52 + 1.55 * sweep), -0.85, 0.14), sweep)
      point(b, pivot, dir * (0.44 + 3.18 * sweep), -0.17 + 1.21 * sweep, -0.31)
      point(c, pivot, dir * (1.07 + 1.83 * sweep), 2.15 * sweep, 0.62)
      b.lerp(edge, 1 - sweep)
      c.lerp(edge, 1 - sweep)
      normal.copy(forward).multiplyScalar(dir)
      blades.add(a, b, c, normal, 0.51 * show * S(0.01, 0.115, age), 0.81 * show, show, -0.24)
      if (!pipe.touch && sweep > 0.02) {
        joint
          .copy(b)
          .addScaledVector(right, 0.51 * dir)
          .addScaledVector(top, -0.21)
        end
          .copy(c)
          .addScaledVector(right, 0.2 * dir)
          .addScaledVector(top, -0.39)
        blades.add(a, joint, end, normal, 0.12 * show, 0.34 * show, show, -0.67)
      }
      // A suction beat at the grip, then a rolling crest that scatters
      // the captured petals past the outside edge of the draw.
      for (let i = 0; i < (pipe.reduced ? 8 : pipe.touch ? 19 : 32); i++) {
        const seed = seeds[i]
        const pull = 1 - S(0, 0.112, age)
        const flight = clamp((age - 0.051 - 0.092 * seed.z) / (0.37 + 0.51 * seed.x))
        const fly = 1 - (1 - flight) ** 3
        const theta = seed.p + 3.5 * fly
        const radius = (0.26 + 0.67 * seed.d) * motion
        const outward = (1.2 + 1.87 * seed.d) * (0.48 + 0.52 * motion)
        point(
          a,
          pivot,
          dir * (outward + radius * cos(theta)),
          0.23 + 1.36 * seed.x + 0.65 * sin(theta) - 2.12 * flight * flight,
          1.06 * seed.z - 0.59,
        )
        a.lerp(edge, 1 - fly)
          .addScaledVector(top, pull * radius * sin(theta))
          .addScaledVector(right, pull * radius * cos(theta))
        const opacity = S(0, 0.079, age) * (1 - S(0.41, 1, flight))
        petals.add(
          a,
          (0.068 + 0.121 * seed.d) * (0.6 + 0.4 * fly),
          theta + 5 * flight,
          seed.d * 21 + 7 * flight,
          seed.z,
          opacity,
        )
      }
      if (!show) continue
      const count = pipe.reduced ? 6 : pipe.touch ? 11 : 17
      for (let k = 0; k < count; k++) {
        const seed = seeds[k],
          u = clamp((age - 0.034 * seed.d) / (0.34 + 0.17 * seed.x))
        const s = S(0.13, 0.92, u),
          pull = (1 - S(0, 0.21, u)) * 0.87
        const reach = dir * (0.24 + s * (0.63 + 2.11 * seed.d) * motion)
        const lift = -0.9 + s * (0.73 + 2.35 * seed.x)
        point(a, pivot, reach, lift, 0.82 * seed.z - 0.45)
        a.lerp(edge, 1 - s)
          .addScaledVector(top, pull * sin(seed.p))
          .addScaledVector(right, pull * cos(seed.p))
        point(b, a, 0.36 * reach * (1 - u), (0.51 + lift * 0.3) * (1 - u), 0.17 * seed.z)
        normal.copy(right).multiplyScalar(0.018 + 0.042 * seed.z)
        flake.add(a, b, normal, -1.7, 1.34 * (1 - u), show)
      }
    }
  }

  // The wide opening leaves the entire painted corridor clear. At commitment
  // the leading two edges close across the fracture; the others fly through
  // on staggered trajectories and bury their points beyond the lane.
  function shears(t, power, hit, motion) {
    const fire = 1 - S(0.023, 0.22, t)
    if (!hit || !fire || t < 0) return
    const pass = 1 - (1 - clamp(t / 0.24)) ** 3
    normal.copy(forward)
    for (let j = 0; j < 2; j++) {
      const d = j ? 1 : -1
      const span = (j ? 4.16 : 6.86) * power + pass * 1.68 * motion
      const lift = j ? 0.67 : 0.46
      const y = 1.38 + (j ? 0.13 : 0)
      point(a, origin, -span, y + span * lift * d, 0.28)
      point(b, origin, 0, y + 0.12 - 0.32 * pass, 0.09)
      point(c, origin, span, y - span * lift * d, 0.14)
      blades.add(a, b, c, normal, fire * (j ? 0.171 : 0.32), 1.63 * fire, fire, -0.26)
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
    const age = now - (r || fin).at
    const t = fin ? moonfallTime(fin, now) : -2
    const cuts = (r || fin).cuts,
      strength = cuts / rushLimit
    const power = 0.58 + 0.53 * strength
    const motion = pipe.reduced ? 0.49 : 1
    const sinceHit = now - (r ? r.last : fin.lastCut)
    const forged = (r || fin).forged
    const full = cuts === rushLimit
    const dash = g.action?.id === 'bloodstep' ? pulse(0, 0.082, 0.19, 0.354, g.action.t) : 0
    const open = fin ? S(-0.436, -0.191, t) : 0
    const dip = fin ? pulse(-0.153, -0.096, -0.048, 0, t) : 0
    const hot = fin?.confirmed ? 0.92 * (1 - S(0.012, 0.092, t)) : 0
    const fade = r ? S(0, 0.285, r.until - now) : 1 - S(0.024, 0.248, t)
    if (fin) {
      const x = fin.wx,
        z = fin.wz
      origin.set(x - (f?.ox || 0), (f?.groundAt?.(x, z) ?? 0) - (f?.oy || 0), z - (f?.oz || 0))
      basis(fin.dir)
      lane(g, fin, t, power)
      origin.addScaledVector(forward, fin.focus)
      origin.y = (f?.groundAt?.(origin.x + f.ox, origin.z + f.oz) ?? 0) - (f?.oy || 0)
      garden.draw(origin, fin, t, power)
      basis(fin.bank)
      if (fin.confirmed) burst(t, power)
      shears(t, power, fin.confirmed, motion)
      if (!fade) {
        petals.draw()
        flake.draw()
        return
      }
      const view = g.lookYaw ?? g.yaw
      basis(
        lerp(
          view + 0.32 * Math.sin(g.yaw - view),
          fin.bank + Math.round((view - fin.bank) / (2 * PI)) * 2 * PI,
          open,
        ),
      )
    } else {
      // Settle on the far side of the shoulders, including at the turn
      // of Bloodstep. The two banks must not cross through the lens.
      const view = g.lookYaw ?? g.yaw
      basis(view + 0.32 * Math.sin(g.yaw - view))
    }
    pivot.set(g.x, (f?.elevation || 0) + g.loft + 1.17, g.z)
    if (rig.chest) pivot.lerp(rig.chest.getWorldPosition(end), 0.46)
    if (r) draw(rig, age, motion)
    const loss = r ? clamp((now - r.shedding) / 0.31) : 1
    const count = fin ? Math.max(2, cuts) : loss < 1 ? max(r.beforeLoss, cuts) : cuts
    for (let j = 0; j < count; j++) {
      const sign = j % 2 ? 1 : -1,
        i = j >> 1,
        u = i / 5
      const lost = r && j >= cuts
      const since = j < cuts ? now - forged[j] : age
      const forge = S(-0.014, 0.151, since)
      const birth = pulse(0, 0.046, 0.075, 0.33, since)
      const awaken = full ? pulse(-0.021, 0.111, 0.183, 0.48, now - forged[rushLimit - 1]) : 0
      const droop = S(0.82, 1.33, sinceHit)
      const after = sinceHit - 0.019 * i - 0.043 * (j % 2)
      const snap = pulse(-0.04, 0.048, 0.081, 0.253, after)
      const wave = motion * sin(4.1 * now - i * 0.73 + sign * 0.47)
      const lift = motion * (snap * 0.14 + birth * 0.217 + 0.13 * awaken) + 0.092 * wave - 0.31 * droop
      const spread = 1 + 0.054 * strength + 0.136 * awaken - 0.45 * dash
      const rest = bank[i]
      const x = spread * (rest[0] + 0.071 * wave + 0.092 * snap)
      const y = rest[1] + lift
      const z = rest[2] + 0.23 * cos(now * 2.4 - i) * motion - dash * 1.84
      const roll = 0.085 * wave + (0.19 * snap + 0.18 * birth - 0.25 * droop) * motion
      const dx = rest[3] * cos(roll) - rest[4] * sin(roll)
      const dy = rest[3] * sin(roll) + rest[4] * cos(roll)
      if (lost) {
        const seed = seeds[j]
        const d = motion * loss
        point(a, pivot, sign * (x + d * 1.17), y - 1.74 * d * d, z - d)
        point(b, a, sign * (0.31 + seed.x) * (0.54 - loss), 0.42 - d, 0.19)
        normal
          .copy(right)
          .multiplyScalar(0.066 * (1 - loss))
          .addScaledVector(top, 0.026)
        flake.add(a, b, normal, 1, 0.52 * (1 - loss), fade * (1 - loss))
        petals.add(a, 0.17, seed.p + loss * 4.9, seed.d + 6 * loss, seed.z, fade * (1 - loss))
        continue
      }
      point(a, pivot, sign * x, y, z)
      point(b, pivot, sign * (x + 0.47 * dx + rest[5] * dy), y + 0.47 * dy - rest[5] * dx, z + 0.28)
      point(c, pivot, sign * (x + dx), y + dy - 0.23 * dash, z + 0.19 - 0.56 * u - 0.32 * snap)
      if (forge < 1) {
        const grip = rig.halves[j % 2].edge
        a.lerp(grip, 1 - S(0.01, 0.157, since))
        b.lerp(grip, 1 - S(-0.01, 0.107, since))
        c.lerp(grip, 1 - S(-0.011, 0.136, since))
      }
      normal.copy(forward).multiplyScalar(sign).addScaledVector(right, 0.28).addScaledVector(top, -0.24)
      let size =
        (0.135 - 0.049 * u + 0.067 * birth + 0.024 * awaken + 0.016 * cos(i * PI)) * (1 - 0.27 * dash)
      let heat = 0.17 + 0.18 * strength + 1.06 * birth + 0.15 * snap + 0.69 * awaken
      let opacity = forge * fade
      if (open) {
        const main = i === 0
        const close = S(-0.088 + 0.007 * i, 0.001 + 0.005 * i, t)
        const flight = 1 - (1 - clamp((t - 0.007 * i) / 0.265)) ** 3
        const x0 = power * (2.68 + 0.345 * i)
        const y0 = 0.086 + 0.186 * i
        const topY = power * (4.69 - 2.73 * u) + min(3, fin.h) * (1 - u)
        const left = sign > 0
        const radius = power * (left ? 4.94 : 3.68) + flight * 2.7 * motion
        const up = left ? 0.452 : 0.64
        const y1 = 1.36
        const depth = 0.286 + 0.211 * i
        const h = main ? 1 : 0.32 + 0.71 * u
        const offset = main ? 0 : 1.29 * u + flight * 0.76
        point(
          joint,
          origin,
          sign * lerp(x0, radius * h * -1, close),
          lerp(y0, y1 + up * radius * h - offset, close),
          depth,
        )
        a.lerp(joint, open)
        point(
          joint,
          origin,
          sign * lerp(x0 * 1.17, 0.21 * flight, close),
          lerp(topY * 0.76, y1 + 0.27 + 0.63 * flight - offset, close),
          depth + 0.11,
        )
        b.lerp(joint, open)
        point(
          joint,
          origin,
          sign * lerp(power * (0.67 + 4.65 * u), radius * h, close),
          lerp(topY, y1 - up * radius * h - offset, close),
          depth + 0.67,
        )
        c.lerp(joint, open)
        normal.lerp(end.copy(forward).multiplyScalar(sign).addScaledVector(right, 0.129), open)
        size = lerp(size, power * (main ? 0.294 : 0.122 - 0.049 * u) * (1 - 0.64 * close), open)
        heat = lerp(heat, 0.49 + 0.19 * full - 0.47 * dip + 0.61 * hot, open)
        opacity *= 1 - S(main ? 0.035 : 0.004, main ? 0.182 : 0.139, t)
      }
      blades.add(a, b, c, normal, size, heat, opacity, 0.12 + 0.76 * u)
      // Short filaments between the floating blades flutter on alternating
      // sides. They trail the hooks as the shoulder banks on contact.
      if (open < 0.45 && forge > 0.02 && (i % 2 === 0 || !pipe.touch)) {
        point(joint, a, sign * (0.24 + 0.23 * wave), -0.39 - 0.17 * wave, -0.22 - 0.18 * snap)
        point(
          end,
          a,
          sign * (0.3 + 0.16 * wave + 0.47 * dash),
          -0.55 - 0.22 * wave + 0.21 * u,
          -0.39 - 0.68 * dash,
        )
        blades.add(
          a,
          joint,
          end,
          normal,
          0.041 + 0.012 * snap,
          0.21 + birth,
          0.69 * opacity * (1 - S(0, 0.45, open)),
          -0.7,
        )
      }
      // A streak of dye curls back from the point when the knife is forged.
      if (!pipe.touch && (birth || dash || (open && i === 0))) {
        end.copy(c).lerp(b, 0.06)
        joint
          .copy(b)
          .addScaledVector(top, -size * 2.46)
          .addScaledVector(forward, -0.28)
        blades.add(a, joint, end, normal, size * 0.32, heat, opacity * max(birth, dash, open), -0.53)
      }
      if (r && !pipe.reduced && (!pipe.touch || i % 2 === 0)) {
        const drop = (since * 0.96 + 0.33 * j) % 1
        if (drop > 0) {
          point(end, a, 0.17 * sign * sin(drop * 3.8), -0.92 * drop, -0.24 * drop)
          petals.add(
            end,
            0.096,
            wave + drop * 6,
            sign * i + drop * 3.2,
            0.19 + 0.48 * (i % 2),
            opacity * sin(PI * drop),
          )
        }
      }
      if (r && (birth || awaken || dash)) {
        joint.copy(c).lerp(b, 0.36)
        end
          .copy(c)
          .addScaledVector(right, sign * (0.16 + 0.21 * birth))
          .addScaledVector(forward, -dash)
        normal.copy(top).multiplyScalar(0.027)
        flake.add(joint, end, normal, -5, 0.77 + birth, max(birth, awaken, dash))
      }
    }
    blades.draw(now, hot * motion)
    petals.draw()
    flake.draw()
  }
  return { update, reset, hit }
}
