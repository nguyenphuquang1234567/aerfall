import * as T from 'three'
import { V, TAU, rng } from '../mesh.js'
import { smooth as S, clamp } from '../combat.js'
import { grid, history, wash, splinters } from '../lunarch/sumi.js'
const { sin, cos, min, max, PI } = Math
const peak = (x, a, b, c, d) => S(a, b, x) * (1 - S(c, d, x))

// Three silk dyes, the same gilded selvedge. Fine embroidery runs along
// the woven surface even when it folds back over itself.
const brocade = /* glsl */ `
 uniform vec4 ink;
 void main(){
  float u=st.x,y=2.*st.y-1.;
  vec2 p=vec2(u*.89,y*.22);
  vec2 flow=texture2D(atlas,p+ink.x*.025).ba-.5;
  vec2 n=texture2D(atlas,p+flow*.043+vec2(-ink.x*.47,0.)).rg;
  float dry=n.g+.26*n.r;
  float edge=abs(y)+.11*dry;
  float tip=smoothstep(.0,.067,u)*(1.-smoothstep(.64,1.,u-.12*n.r));
  float vein=line(y+.072*sin(21.*u+4.*y),.034);
  float stitch=line(abs(y)-.77,.038)+line(abs(y)-.64,.016);
  float wind=smoothstep(.21,.73,dry);
  vec3 black=vec3(.021,.006,.023);
  vec3 red=mix(vec3(.27,.005,.024),vec3(1.28,.071,.007),wind);
  vec3 green=mix(vec3(.001,.063,.103),vec3(.019,1.17,.863),wind);
  vec3 silk=mix(red,green,ink.z);
  vec3 foil=mix(vec3(1.38,.47,.039),vec3(3.62,2.74,1.04),wind);
  float hot=pow(max(.0001,1.-u),3.);
  vec3 c=mix(silk,black,smoothstep(.57,.98,edge)*.88);
  c=mix(c,foil,clamp(stitch+.7*vein+hot*.53,0.,1.));
  c+=vec3(2.6,1.44,.35)*ink.w*hot;
  paint(c,tip*ink.y*(1.-smoothstep(.88,1.04,edge))*(.58+.42*wind),.064);
 }`
function pennon(group, pipe, prop, heel) {
  const { geo, pos } = grid(32, 4)
  const ink = { value: new T.Vector4() }
  const m = wash(
    group,
    pipe,
    pipe.staffAtlas,
    heel ? 'Ferrule thread' : 'Brocade wake',
    5,
    geo,
    brocade,
    { ink },
  )
  const leading = history(),
    trailing = history(),
    v = new V(),
    q = new V(),
    p = new V()
  return {
    reset() {
      leading.reset()
      trailing.reset()
    },
    update(a, strength, green, hot) {
      const t = a.t
      const point = heel ? prop.butt : prop.tip
      const width = heel ? 0.235 : a.id === 'r' ? 0.667 : a.id === 'f' ? 0.47 : 0.394
      v.copy(point).addScaledVector(prop.axis, heel ? width : -width)
      const life = min(leading.push(t, point), heel ? 0.089 : a.id === 'q' ? 0.112 : 0.146)
      trailing.push(t, v)
      if (strength < 0.008 || life < 0.005) return
      ink.value.set(t, strength, green, hot)
      m.visible = true
      for (let i = 0; i <= 32; i++) {
        const u = i / 32,
          when = t - u * life
        leading.at(when, p)
        trailing.at(when, q)
        for (let j = 0; j <= 4; j++) {
          v.copy(p).lerp(q, j * 0.25 * (1 - 0.74 * u))
          v.y += u * 0.098 * sin(5 * u + t * 8 + j * 0.29)
          pos.setXYZ(i * 5 + j, v.x, v.y, v.z)
        }
      }
      pos.needsUpdate = true
    },
  }
}
const vertex = /* glsl */ `
 varying vec2 st;
 varying float seed;
 void main(){
   st=uv;
   seed=fract(float(gl_InstanceID)*.618033989);
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`
const silkCloud = /* glsl */ `
 uniform vec4 tone; uniform vec2 actor;
 varying float seed;
 void main(){
   float u=st.x,s=abs(2.*st.y-1.);
   vec2 q=vec2(u+.077*seed,s*.187);
   vec2 flow=texture2D(atlas,q+tone.x*.041).ba-.5;
   float n=texture2D(atlas,q+flow*.069-vec2(.24*tone.x,0.)).r;
   float stripe=s+.09*sin(11.*u+seed*4.)+.112*(n-.5);
   float vein=line(stripe-.62,.021)+line(stripe-.83,.036)+.53*line(stripe-.21,.017);
   float rim=line(s-.944,.041);
   vec3 dark=mix(vec3(.132,.004,.023),vec3(.001,.094,.107),tone.z);
   vec3 mid=mix(vec3(1.15,.059,.008),vec3(.016,.65,.63),tone.z);
   vec3 hot=mix(vec3(1.52,.452,.068),vec3(2.64,1.96,.77),n);
   vec3 body=mix(dark,mid,clamp(.8*n+.47*(1.-s),0.,1.));
   body=mix(body,hot,min(1.,vein+rim+.21*tone.w));
   float cover=smoothstep(-.06,.06,tone.y*1.4-u*.47-(1.-n)*.43);
   float alpha=smoothstep(0.,.078,u)*(1.-smoothstep(.91,1.,u));
   vec2 cp=(gl_FragCoord.xy/resolution-actor.xy)*vec2(resolution.x/resolution.y,1.);
   float window=smoothstep(.094,.195,length(cp*vec2(1.,.64)));
   paint(body,cover*alpha*min(1.,tone.y*4.)*.78*(.03+.97*window),.128);
 }`
// A folded auspicious cloud. The tip turns back through the crest instead
// of completing a circle. Each instance has a different roll, scale and delay.
function cloudCarving() {
  const { geo, pos } = grid(61, 8)
  for (let i = 0; i <= 61; i++) {
    const u = i / 61
    const theta = -0.87 + u * u * 8.44,
      r = (1 - u) * (0.94 - 0.24 * u) + 0.071
    const width = (0.039 + 0.29 * sin(PI * u)) * (1 - 0.39 * u)
    for (let j = 0; j <= 8; j++) {
      const v = j / 4 - 1,
        d = r + v * width
      pos.setXYZ(
        9 * i + j,
        0.106 + cos(theta) * d,
        0.752 + sin(theta) * d,
        0.46 * u + 0.126 * (1 - v * v) * sin(PI * u),
      )
    }
  }
  return geo
}
// Two double-folded wings and forked tail. Wing elevation is animated on
// the GPU independently from the bird's world-space flight curve.
function swallows(group, pipe, clock) {
  const vertexBird = vertex
    .replace(
      'gl_Position=',
      `
   vec3 v=position;
   v.y+=abs(v.x)*(.77*sin(18.*elapsed+seed*32.)+.02);
   gl_Position=`,
    )
    .replace('vec4(position,', 'vec4(v,')
    .replace('varying float seed;', 'varying float seed;uniform float elapsed;')
  const geo = new T.BufferGeometry(),
    verts = [],
    tex = []
  for (const s of [-1, 1]) {
    const shape = [
      [0, 0, 0.69],
      [0.16, 0.046, 0.21],
      [0.04, 0, -0.42],
      [0.39, 0.12, 0.17],
      [0.97, 0.27, -0.42],
      [0.36, -0.039, -0.25],
      [0.26, 0.03, -0.89],
    ]
    for (const [a, b, c] of [
      [0, 1, 2],
      [1, 3, 5],
      [3, 4, 5],
      [1, 5, 2],
      [2, 6, 1],
    ]) {
      for (const k of [a, b, c]) {
        const [x, y, z] = shape[k]
        verts.push(s * x, y, z)
        tex.push(x, z)
      }
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  return wash(
    group,
    pipe,
    pipe.staffAtlas,
    'Folded swallows',
    4,
    geo,
    /* glsl */ `
  varying float seed;
  uniform vec4 silk;
  void main(){
    float tip=smoothstep(.43,.98,st.x);
    vec3 col=mix(vec3(.007,.032,.057),vec3(.028,.75,.66),.16+.78*silk.z);
    col=mix(col,vec3(.96,.079,.021),step(.69,seed)*.71);
    col=mix(col,vec3(2.38,1.31,.33),min(1.,line(st.x-.29,.036)+tip+line(st.x-.08,.041)));
    paint(col,silk.w,.046);
  }`,
    { silk: clock, elapsed: { value: 0 } },
    vertexBird,
    pipe.touch ? 10 : 18,
  )
}
function standards(group, pipe) {
  const { geo, pos } = grid(28, 10)
  const wave = { value: new T.Vector3() }
  const m = wash(
    group,
    pipe,
    pipe.staffAtlas,
    'Four opera standards',
    4,
    geo,
    /* glsl */ `
  uniform vec3 wave;
  varying float seed;
  float txSign(vec2 p){
    return line(p.y,.019)*(1.-smoothstep(.02,.47,abs(p.x)))+
      smoothstep(-.005,.005,.126-abs(p.y)-abs(p.x)*.6);
  }
  void main(){
   float x=st.x,y=st.y;
   float notch=abs(fract(y*4.)-.5)*.14*smoothstep(.67,1.,x);
   float edge=min(min(x,1.-x-notch),min(y,1.-y));
   vec2 p=(st-vec2(.38,.5))*vec2(2.,1.);
   float stamp=abs(p.x)+abs(p.y);
   float fret=abs(mod(22.*x,1.)-.5)*.08;
   float border=max(line(edge-.031,.014),line(edge-.078-fret,.009));
   float dart=max(line(stamp-.31,.021),line(stamp-.25,.012));
   dart=max(dart,txSign(p));
   float n=texture2D(atlas,vec2(x*.43,y*.67)).g;
   vec3 dye=mix(vec3(.002,.053,.087),vec3(.004,.48,.441),n);
   dye=mix(dye,vec3(.45,.009,.013),step(.5,seed));
   dye*=.74+.36*sin(14.*x+wave.x*13.+y);
   vec3 c=mix(dye,vec3(2.45,1.35,.262),max(border,dart));
   paint(c,wave.y*smoothstep(0.,.016,edge),.051);
  }`,
    { wave },
    vertex,
    4,
  )
  return {
    m,
    update(t, w, push) {
      wave.value.set(t, w, push)
      for (let i = 0; i <= 28; i++) {
        const u = i / 28
        for (let j = 0; j <= 10; j++) {
          const v = j / 10 - 0.5
          const flutter = 0.136 * sin(10 * u - 19 * t + v * 1.9) + 0.059 * sin(18 * u + 25 * t)
          pos.setXYZ(
            i * 11 + j,
            v * (0.714 - 0.62 * u),
            u * (1.92 + push * 0.62),
            u * flutter + 0.04 * cos(4 * v),
          )
        }
      }
      pos.needsUpdate = true
    },
  }
}
export function spearFX(scene, pipe, hero) {
  const group = new T.Group()
  group.name = 'Thiên Xích'
  scene.add(group)
  const atlas = pipe.staffAtlas,
    prop = hero.spear
  const outer = pennon(group, pipe, prop, false),
    inner = pennon(group, pipe, prop, true)
  const actor = { value: new T.Vector2() },
    tone = { value: new T.Vector4() },
    silk = { value: new T.Vector4() },
    flash = { value: new T.Vector4() }
  const clouds = wash(
    group,
    pipe,
    atlas,
    'Carved cloud crests',
    3,
    cloudCarving(),
    silkCloud,
    { tone, actor },
    vertex,
    pipe.touch ? 13 : 29,
  )
  const birds = swallows(group, pipe, silk)
  const flags = standards(group, pipe)
  const chips = splinters(group, pipe, atlas, 'Fractured sun leaf', 220)
  const flare = wash(
    group,
    pipe,
    atlas,
    'Kingfisher glint',
    8,
    new T.PlaneGeometry(2, 2),
    /* glsl */ `
   uniform vec4 flash;
   void main(){
     vec2 p=2.*st-1.;
     p.y+=flash.w*p.x;
     float r=length(p);
     float l=max(.0,1.-abs(p.x));
     float spark=line(p.y,.014*l*l)+line(p.x,.023*max(0.,1.-abs(p.y)*1.83));
     float ray=exp(-abs(p.y)*34.-abs(p.x)*4.);
     float core=exp(-10.*r);
     paint(mix(vec3(2.97,.48,.015),vec3(1.27,3.2,2.77),flash.z)+1.41*core,flash.x*(min(1.,spark)*l+core+ray),.053);
   }`,
    { flash },
  )
  const branch = wash(
    group,
    pipe,
    atlas,
    'Lightning in porcelain',
    2,
    new T.PlaneGeometry(2, 2),
    /* glsl */ `
   uniform vec4 crack;
   void main(){
     vec2 p=st*2.-1.;
     float r=length(p),a=atan(p.y,p.x+.00001);
     vec2 n=texture2D(atlas,p*.74).rg;
     float ridge=a*2.23+n.r*.38+.047*sin(r*39.);
     float z=abs(fract(ridge)-.5)*r;
     float fracture=line(z,.005)+.5*line(z,.014);
     float feather=1.-smoothstep(.31,.73,r-.32*n.g);
     float burn=exp(-r*3.4)*smoothstep(.0,.36,n.x);
     vec3 heat=vec3(3.28,.87,.083)*min(1.,fracture);
     paint(vec3(.106,.013,.013)+heat,crack.x*feather*(fracture+.69*burn),.022);
   }`,
    { crack: { value: new T.Vector4() } },
  )
  branch.rotation.x = -PI * 0.5
  const head = history(),
    tail = history()
  const rand = rng(7281),
    seeds = Float32Array.from({ length: 1024 }, rand)
  const point = new V(),
    d = new V(),
    p = new V(),
    q = new V(),
    v = new V(),
    u = new V()
  const tmp = new T.Object3D()
  let last = null
  const instances = [clouds, birds, flags.m]
  function put(mesh, x, y, z, yaw, bank, lean, sx, sy, sz) {
    if (mesh.count >= mesh.instanceMatrix.count) return
    tmp.rotation.set(lean, yaw, bank, 'YXZ')
    tmp.position.set(x, y, z)
    tmp.scale.set(sx, sy, sz)
    tmp.updateMatrix()
    mesh.setMatrixAt(mesh.count++, tmp.matrix)
  }
  function reset() {
    for (const m of group.children) m.visible = false
    head.reset()
    tail.reset()
    inner.reset()
    outer.reset()
    last = null
  }
  function impact(a, g, i, t) {
    const r = a.id === 'r' && i === 2
    const plant = (a.id === 'q' && i === 0) || (a.id === 'r' && i === 1)
    const f = a.id === 'f',
      age = t - a.move.hit[i]
    const power = r ? 1 : f ? 0.84 : plant ? 0.57 : 0.46
    if (age < -0.116 || age > (r ? 0.972 : 0.52)) return
    const hit = a.contacts & (1 << i)
    if (!hit && age >= 0 && !plant) return
    const floor = g.field?.elevation || 0
    if (plant) point.copy(a.id === 'q' ? qPin : rPin)
    else point.set(0, r ? 0.12 : 1.04, 0)
    if (!g.field?.enemies || plant) point.y += floor
    pipe.focusImpact(point.x, point.y, point.z, age, power, r)
    if (age < 0) return
    const decay = 1 - S(0.01, r ? 0.686 : 0.39, age)
    if (plant || r || f) {
      branch.visible = true
      const width = (r ? 6.32 : f ? 2.17 : 1.41) * (0.34 + 0.66 * S(-0.09, r ? 0.32 : 0.12, age))
      branch.position.set(point.x, (g.field?.enemies && !plant ? 0 : floor) + 0.026, point.z)
      branch.scale.set(width, width, 1)
      branch.material.uniforms.crack.value.x = 1 - S(0.09, r ? 0.848 : 0.339, age)
    }
    if (r) {
      // The point strikes a bed of folded mountains. Their gold faces flip
      // outwards from the fracture before they splinter into small leaves.
      const explode = S(-0.043, 0.23, age)
      for (let j = 0; j < (pipe.touch ? 12 : 23); j++) {
        const az = j * 2.4,
          dx = sin(az),
          dz = cos(az),
          b = seeds[408 + j]
        const radius = 0.34 + (1.24 + 2.21 * b) * explode + age * 3.25
        const y = (0.43 + 2.37 * b) * explode - 4.85 * age * age - 0.19
        p.set(dx * radius * 0.42, 0.025, dz * radius * 0.42)
        q.set(dx * radius, y, dz * radius)
        v.set(-dz, 0.33 * sin(az * 3), dx).multiplyScalar(0.25 + 0.33 * b)
        chips.add(p, q, v, 0.19, 0.46 + 0.76 * b, decay)
        const size = (0.8 + b * 0.96) * S(-0.03, 0.161, age) * (1 - 0.48 * S(0.25, 0.78, age))
        put(
          clouds,
          dx * radius * 0.96,
          0.026,
          dz * radius * 0.96,
          az + 1.5,
          -0.19 + 0.31 * b,
          -0.43,
          size,
          size * 0.65,
          size,
        )
      }
      tone.value.set(t, 1 - S(0.14, 0.79, age), 0, 1)
    }
    for (let j = 0; j < (r ? (pipe.touch ? 58 : 126) : pipe.touch ? 17 : 31); j++) {
      const a0 = seeds[j * 3] * TAU,
        w = seeds[j * 3 + 1],
        k = seeds[j * 3 + 2]
      const drag = 1 - Math.exp(-age * (r ? 3.7 : 8))
      const travel = (0.22 + 2.21 * k) * power * (0.17 + drag * 2.4)
      d.set(sin(a0), w * 1.91 - (r || plant ? 0.04 : 0.87), cos(a0))
      if (!r && !plant) d.addScaledVector(u.set(sin(a.dir), 0.08, cos(a.dir)), 0.62)
      d.normalize()
      p.copy(point).addScaledVector(d, travel)
      p.y -= age * age * (r ? 5.87 : 3.13)
      u.set(cos(a0), 0.46 * sin(age * 23 + j), -sin(a0)).multiplyScalar(power * (0.013 + 0.063 * k))
      q.copy(p).addScaledVector(d, power * (0.11 + 0.89 * (1 - drag)) * (0.38 + w))
      chips.add(
        p,
        q,
        u,
        0.108 * w,
        1.66 - 0.87 * drag,
        1 - S(0.081, r ? 0.69 + k * 0.29 : 0.229 + k * 0.17, age),
      )
    }
  }
  const qPin = new V(),
    rPin = new V()
  const evaluated = {
    reset,
    warm() {
      for (const m of group.children) m.visible = true
    },
    hit({ a, i }) {
      a.contacts |= 1 << i
    },
    update(g) {
      const a = g.action
      if (!a?.spear || g.bare) {
        if (last) reset()
        return
      }
      if (last !== a) {
        reset()
        last = a
      }
      for (const m of group.children) m.visible = false
      for (const m of instances) m.count = 0
      chips.clear()
      const id = a.id,
        t = a.t,
        f = t * 60,
        R = id === 'r',
        F = id === 'f',
        Q = id === 'q',
        E = id === 'e'
      const floor = g.field?.elevation || 0
      const dx = sin(a.dir),
        dz = cos(a.dir)
      // Predict the plant during the wind-up, then use the actual planted
      // point after collision resolution, even if a wall shortened the approach.
      if (Q && f < 14) qPin.set(-0.706 * dx - 0.455 * dz, 0.018, -0.706 * dz + 0.455 * dx)
      if (R && f < 43) rPin.set(-1.601 * dx - 0.11 * dz, 0.018, -1.601 * dz + 0.11 * dx)
      if ((Q && f >= 14 && f < 36) || (R && f >= 43 && f < 95)) {
        const pin = Q ? qPin : rPin
        pin.set(prop.tip.x, 0.018, prop.tip.z)
      }
      pipe.spearPoint.copy(prop.tip)
      hero.nodes.Hips.getWorldPosition(v).project(pipe.spearCamera)
      actor.value.set(0.5 + 0.5 * v.x, 0.5 + 0.5 * v.y)
      let heat = 0
      for (let i = 0; i < a.move.hit.length; i++) {
        const age = t - a.move.hit[i]
        heat = max(
          heat,
          peak(age, -0.18, -0.087, -0.067, -0.014) * 0.69 + peak(age, -0.015, 0, 0.025, 0.139),
        )
      }
      const charge = R
        ? peak(f, 201, 218, 251, 261)
        : F
          ? peak(f, 52, 65, 69, 74)
          : Q
            ? peak(f, 14, 19, 34, 43)
            : 0
      const green = E || F ? 1 : 0
      const intensity = R
        ? max(
            peak(f, 5, 12, 34, 45),
            peak(f, 169, 178, 208, 222),
            peak(f, 226, 240, 254, 265),
            peak(f, 281, 287, 297, 305) * 0.71,
          )
        : Q
          ? max(peak(f, 4, 9, 13, 21), peak(f, 33, 41, 58, 69))
          : F
            ? peak(f, 8, 17, 50, 58)
            : E
              ? max(peak(f, 4, 10, 19, 26), peak(f, 26, 35, 44, 51), peak(f, 50, 62, 82, 91))
              : peak(f, 2, 9, a.move.length * 60 - 13, a.move.length * 60 - 3)
      outer.update(a, 0.89 * intensity, green, heat)
      inner.update(a, 0.72 * intensity, 1 - green, heat)
      const flashWeight = max(heat, charge * 0.81)
      if (flashWeight > 0.012) {
        flare.visible = true
        flare.position.copy(id === 'b' || (E && f > 26 && f < 50) ? prop.butt : prop.tip)
        flare.quaternion.setFromRotationMatrix(pipe.staffAxes)
        flare.scale.setScalar((R ? 2.43 : F ? 1.82 : 1.15) * (0.31 + flashWeight))
        flash.value.set(flashWeight, 0, green, 0.16 * sin(t * 4))
      }
      const span = head.push(t, prop.grip)
      tail.push(t, prop.tip)
      if (Q || R) {
        const s = Q ? peak(f, 10, 18, 32, 51) : peak(f, 41, 61, 88, 111)
        const pin = Q ? qPin : rPin
        tone.value.set(t, s, Q ? 0.13 : 0.03, charge)
        if (s > 0.01) {
          const count = pipe.touch ? 6 : 9
          for (let j = 0; j < count; j++) {
            const delay = seeds[j] * 0.21
            const u = clamp(((Q ? f - 9 : f - 40) / (Q ? 35 : 61) - delay) * 1.21)
            const az = j * 2.4 - 0.74 * u
            const r = (0.46 + 1.88 * u) * (Q ? 0.89 : 1.51)
            const size = (Q ? 0.43 : 0.64) * (0.57 + seeds[j + 9]) * (0.05 + 0.95 * S(0, 0.38, u))
            put(
              clouds,
              pin.x + r * sin(az),
              floor + (Q ? 0.74 : 1.72) * u * u * seeds[33 + j],
              pin.z + r * cos(az),
              az + 1.46,
              -0.22 - u * 0.31,
              -0.12,
              size * 1.43,
              size * (0.61 + 0.27 * u),
              size,
            )
          }
        }
      }
      if (E || R) {
        // Follow the winding, then peel individual birds off on converging
        // crossing lines. At the perch the distant flock flies behind Liora.
        const w = E ? peak(f, 4, 13, 80, 99) : peak(f, 70, 106, 200, 232)
        silk.value.set(t, 0, E ? 1 : 0, w)
        birds.material.uniforms.elapsed.value = t
        if (w > 0.01) {
          for (let j = 0; j < birds.instanceMatrix.count; j++) {
            const k = seeds[121 + j],
              v = seeds[159 + j],
              sign = j % 2 ? 1 : -1
            if (E) {
              const lag = min(span, 0.035 + k * 0.26)
              head.at(t - lag, p)
              tail.at(t - lag, q)
              p.lerp(q, 0.21 + 0.35 * v)
              p.x += sign * k * 0.59
              p.z += sin(j * 3.7) * 0.37
              p.y = max(0.13, p.y - 0.12 + 0.51 * cos(j + t * 9))
              const size = 0.087 + 0.124 * v
              put(
                birds,
                p.x,
                p.y,
                p.z,
                Math.atan2(-p.x, -p.z),
                sign * (k + 0.24),
                0.34 * sin(j + 12 * t),
                size,
                size,
                size,
              )
            } else {
              const u = (f - 148) * 0.096 + (k - 0.5) * 8.7
              const tier = 4.24 + v * 2.92
              const size = 0.14 + 0.205 * seeds[j + 217]
              const az = a.bearing + (sin(a.shot - a.bearing) > 0 ? 1 : -1) * 2.24
              put(
                birds,
                g.x + cos(az) * u - sin(az) * tier,
                6.46 + v * 2.8 + 0.623 * sin(j * 0.45 + t * 2.1),
                g.z - sin(az) * u - cos(az) * tier,
                az + 1.57,
                cos(j * 0.4 + t * 3) * 0.48,
                0.23 * cos(t * 4 + j),
                size,
                size,
                size,
              )
            }
          }
        }
      }
      if (F) {
        const w = peak(f, 47, 61, 77, 94),
          push = S(69, 77, f)
        if (w > 0.01) {
          flags.update(t, w, push)
          for (let j = 0; j < 4; j++) {
            const s = j % 2 ? 1 : -1,
              h = j < 2 ? 0.95 : 0.34
            const r = w * (1 - 0.42 * push)
            put(
              flags.m,
              g.x - dx * 0.19,
              floor + 1.04,
              g.z - dz * 0.19,
              a.dir + 0.38 * s,
              s * (h + 0.69 * push),
              -0.31 - j * 0.172 - 0.89 * push,
              r,
              r,
              r,
            )
          }
        }
        const force = peak(f, 63, 74, 78, 93)
        if (force > 0.01) {
          for (let j = 0; j < 17; j++) {
            const az = j * 2.4,
              spread = (0.047 + seeds[j] * 0.21) * force
            d.set(cos(az) * dz, sin(az), -cos(az) * dx)
            p.copy(prop.grip)
              .addScaledVector(d, spread * 0.37)
              .addScaledVector(prop.axis, 0.04 + 0.47 * seeds[119 + j])
            q.copy(prop.tip)
              .addScaledVector(d, spread)
              .addScaledVector(prop.axis, 0.16 - 0.72 * seeds[202 + j])
            v.crossVectors(prop.axis, d).multiplyScalar(0.016 + 0.021 * seeds[j])
            chips.add(p, q, v, 0.003, 1.48, force)
          }
        }
      }
      for (let i = 0; i < a.move.hit.length; i++) impact(a, g, i, t)
      chips.draw()
      for (const m of instances) {
        m.visible = m.count > 0
        if (m.visible) m.instanceMatrix.needsUpdate = true
      }
    },
    dispose() {
      for (const m of group.children) {
        m.geometry.dispose()
        m.material.dispose()
        if (m.isInstancedMesh) m.dispose()
      }
      group.removeFromParent()
    },
  }
  return evaluated
}
