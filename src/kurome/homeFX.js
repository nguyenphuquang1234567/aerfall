import * as T from 'three'
import { mesh, V, rng } from '../mesh'
import { smooth, clamp, lerp, turn } from '../combat'
import { haze } from './inkwake'
import { relics } from './reliquary'
import { bite, close, exposed, seal, reach, nearHeart } from './home'

const { sin, cos, PI, atan2, hypot, min, max, abs } = Math
const vertex = `
varying vec3 view,P;
void main(){P=position;vec4 p=modelViewMatrix*vec4(position,1.);view=p.xyz;gl_Position=projectionMatrix*p;}`
// A woodblock impression of the actual teeth and ribs. Positive d means
// danger. The feathered ink outside the bevel never moves the hit boundary.
const print =
  haze +
  `
uniform vec2 origin,axis,radii,shadow;
uniform float rib,bend,age,progress,heart,open,broken,inside,remaining;
float line(float d,float w){float a=max(.012,fwidth(d)*.68);return 1.-smoothstep(w-a,w+a,abs(d));}
void main(){
 float g=gap(); if(g<-.015||length(P.xz)>13.91)discard;
 vec2 q=P.xz-origin;
 float x=dot(q,axis),z=dot(q,vec2(-axis.y,axis.x)),v=z-bend*x*x;
 float d=mix(min(radii.y-abs(z),radii.x*(1.-.36*abs(z/radii.y))-abs(x)),min(radii.y-abs(x),radii.x-abs(v)),rib);
 float aa=max(.012,fwidth(d));
 float fill=smoothstep(-aa,aa,d);
 float n=noise(P.xz*.29+clock*vec2(.014,-.023));
 float k=mix(z,x,rib);
 float rise=smoothstep(.0,.095,progress);
 float tail=1.-smoothstep(.058,.55,age);
 float dim=smoothstep(-.13,-.066,age)*(1.-smoothstep(-.044,.0,age));
 float flash=smoothstep(-.018,.004,age)*(1.-smoothstep(.031,.188,age));
 float press=smoothstep(.31,.97,progress);
 float saw=abs(fract(k*mix(2.14,1.534,rib)+.5)-.5);
 float teeth=line(d-.165+saw*.53,.039)*smoothstep(-.05,.07,d);
 if(rib<.5){
   float fang=1.-smoothstep(.11,.26,abs(abs(z)-.93));
   float tooth=min(.95,.47+.45*fang)-saw*1.32;
   teeth=smoothstep(.0,.065,tooth-d)*fill*step(.13,abs(x))*(.56+.34*fang);
 }
 float edgeWeight=mix(.44+.55*step(.44,abs(x)),1.,rib);
 float ink=(line(d,.032)+.32*line(d-.128,.017))*edgeWeight+teeth;
 float r=abs(x)/radii.y;
 float track=abs(v)-(.12+abs(x)*.036);
 float vein=(line(track,.018)+line(v,.056))*(1.-smoothstep(.6,.92,r));
 float shell=sin(5.*x+3.*v+7.*n);
 float spine=(1.-smoothstep(.04,.32,abs(v)))*rib;
 float stain=1.-smoothstep(.06,.42,abs(d)+.28*(n-.5));
 float load=line(d-(1.-press)*.96,.043)*press;
 vec3 color=mix(coal,vec3(.65,.019,.025),.38+.24*shell+.26*press);
 color=mix(color,coal,.79*spine);
 color+=vec3(.42,.044,.013)*(stain+.61*vein)*fill;
 color+=vec3(1.73,.485,.132)*(ink+.36*load)*(.68+.46*press);
 color+=vec3(1.81,.72,.22)*flash*(.14+.48*stain+.5*ink)*quiet;
 color*=1.-.55*dim;
 float a=rise*tail*max(max(ink,.59*stain),fill*(.6+.16*press));
 if(broken>0.){
    color=mix(vec3(.017,.137,.169),vec3(.38,1.81,1.41),stain*ink);
    a*=1.-smoothstep(.031,.37,broken+n*.13);
 }
 if(rib>.5 && broken<=0. && remaining>=0.){
   vec2 h=vec2(x-heart,z-bend*heart*heart);
   float edge=length(h);
   float valid=1.-smoothstep(${reach}-.025,${reach}+.025,length(h));
   float cut=line(edge-${reach},.041)*smoothstep(.04,.232,min(abs(h.x),abs(h.y)))+.69*line(abs(h.x)+abs(h.y)-.76,.027);
   float hot=clamp(.7*open+.3*inside,0.,1.);
   color=mix(color,vec3(.19,.036,.027)+vec3(.26,.091,.013)*hot,valid);
   color+=vec3(2.63,1.55,.7)*cut*(.34+.65*hot);
   a=max(a,rise*max(.87*valid,cut));
 }
 vec2 pool=P.xz-shadow;
 float radius=length(pool*vec2(.91,1.22));
 float rag=radius+.4*(n-.5)+.1*sin(7.*atan(pool.y,pool.x+1e-5)+radius*3.);
 float shade=(1.-smoothstep(.0,1.53,rag))*.71;
 // Narrow tongues of ink part at the surface, away from the player's feet.
 float splash=step(.1,rib)*(1.-smoothstep(.12,.64,abs(age+1.02)))+
   (1.-rib)*smoothstep(.088,.276,age)*(1.-smoothstep(.279,.46,age));
 float edgeSplash=(1.-smoothstep(.023,.14,abs(rag-.68)))*splash;
 shade+=edgeSplash*.29;
 color+=edgeSplash*vec3(1.1,.12,.047);
 a=max(a,.7*edgeSplash);
 gl_FragColor=vec4(min(mix(coal,color,clamp(a*2.,0.,1.)),vec3(4.)),max(shade,clamp(a,0.,1.))*smoothstep(-.016,.02,g));
}`
const ink =
  haze +
  `
 varying vec2 st;varying float layer;
 uniform float cut;
 void main(){
   float g=gap();if(g<-.015)discard;
   float u=st.x,v=st.y;
   float f=noise(vec2(1.7*u-.73*clock,v*.38+.02*clock));
   float span=sin(3.14159*u);
   float profile=abs(2.*v-1.);
   float lip=smoothstep(.28,.87,profile);
   float fiber=sin(39.*v+8.*f+6.*u);
   float torn=span*(.46+.59*f)-profile*.5+.073*fiber;
   float a=smoothstep(.0,.16,torn)*smoothstep(.0,.1,span);
   vec3 tint=mix(vec3(.014,.003,.027),vec3(.83,.004,.042),lip*.9+f*.32);
   tint+=vec3(2.67,.61,.21)*(1.-smoothstep(.012,.068,abs(torn-.21)))*(.15+.43*f);
   tint+=vec3(.56,.078,.012)*(1.-smoothstep(.0,.19,g));
   tint=mix(tint,vec3(.016,.24,.2)+tint.g,cut);
   gl_FragColor=vec4(tint,a*smoothstep(-.014,.13,g)*layer*clearSight());
 }`
// Only the ribbons and the floor sample the opaque texture.
function strokes(parent, uniforms) {
  const n = 36,
    count = 5
  const g = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array((n + 1) * count * 6), 3).setUsage(T.DynamicDrawUsage)
  const weight = new T.BufferAttribute(new Float32Array((n + 1) * count * 2), 1).setUsage(
    T.DynamicDrawUsage,
  )
  const uv = [],
    idx = []
  for (let k = 0; k < count; k++)
    for (let j = 0; j <= n; j++) {
      const i = (k * (n + 1) + j) * 2
      uv.push(j / n, 0, j / n, 1)
      if (j) idx.push(i - 2, i - 1, i, i, i - 1, i + 1)
    }
  g.setAttribute('position', pos)
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('weight', weight)
  g.setIndex(idx)
  const o = mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader:
        'varying vec2 st; varying float layer; attribute float weight;' +
        vertex.replace('P=position;', 'st=uv;layer=weight;P=position;'),
      fragmentShader: ink,
    }),
    parent,
  )
  o.frustumCulled = false
  return (k, start, end, h, sag, w, twist, alpha, t) => {
    for (let j = 0; j <= n; j++) {
      const u = j / n,
        i = (k * (n + 1) + j) * 2
      const b = sin(PI * u),
        wave = b * sin(t * 8 - u * 8 + twist)
      const x = lerp(start.x, end.x, u) + wave * sag,
        z = lerp(start.z, end.z, u) + sag * b * cos(5 * u + twist + t * 6)
      const y = lerp(start.y, end.y, u) + h * b + 0.147 * wave
      const a = twist + 3.8 * u + 0.28 * sin(t * 7 - 7 * u)
      const dx = w * sin(a),
        dy = w * cos(a)
      pos.setXYZ(i, x + dx, y + dy, z - 0.41 * dx)
      pos.setXYZ(i + 1, x - dx, y - dy, z + 0.41 * dx)
      weight.setX(i, alpha)
      weight.setX(i + 1, alpha)
    }
    if (k === count - 1) weight.needsUpdate = pos.needsUpdate = true
  }
}
function splinters(root) {
  const Rand = rng(8705),
    count = 32
  const seeds = Array.from({ length: count }, () => [Rand(), Rand(), Rand(), Rand()])
  const chips = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), count)
  chips.frustumCulled = false
  root.add(chips)
  const temp = new T.Object3D(),
    color = new T.Color()
  return (p, d, broken, still) => {
    chips.visible = d >= 0 && d < 0.65
    if (!chips.visible) return
    chips.count = still ? 10 : count
    for (let i = 0; i < chips.count; i++) {
      const [a, b, c, e] = seeds[i],
        s = i % 2 ? 1 : -1
      const u = broken ? p.heart : p.index ? (a - 0.5) * 7.93 : (a - 0.5) * 1.61
      const v = p.index ? u * u * p.bend : 0
      const l = (still ? 0.46 : 1) * (1 - (1 - min(1, d / 0.64)) ** 2)
      temp.position.set(
        p.x + p.c * u + p.s * v + s * l * (0.5 + 2.2 * b),
        0.12 + max(0, (broken ? 0.81 : 0) + d * (3.16 + 6 * c - 16 * d)),
        p.z - p.s * u + p.c * v + l * (e - 0.5) * 4,
      )
      temp.rotation.set(a * 7 + d * 6, b * 6 + d * 9, s * d * 11 + c * 3)
      temp.scale.set(0.028 + b * 0.049, 0.082 + c * 0.194, 0.032)
      temp.scale.multiplyScalar(1 - smooth(0.23, 0.64, d))
      temp.updateMatrix()
      chips.setMatrixAt(i, temp.matrix)
      if (broken) color.setRGB(0.17, 2.57, 1.88)
      else if (i % 3 === 0) color.setRGB(2.92, 0.73, 0.11)
      else color.setHex(i % 2 ? 0x3b1525 : 0xffdca9)
      chips.setColorAt(i, color)
    }
    chips.instanceMatrix.needsUpdate = chips.instanceColor.needsUpdate = true
  }
}
export function homeFX(root, silk, pipe, grain, boss) {
  const solid = new T.Group(),
    mist = new T.Group()
  solid.name = 'Stay With Me'
  mist.name = 'Stay With Me • ink'
  root.add(solid)
  silk.add(mist)
  const { head, jaw, vertebrae, ribs, core, mat } = relics(solid, pipe)
  boss.root.addEventListener('removed', () => {
    const materials = new Set()
    for (const group of [solid, mist]) {
      group.removeFromParent()
      for (const o of group.children) {
        o.geometry.dispose()
        if (o.isInstancedMesh) o.dispose()
        materials.add(o.material)
      }
    }
    for (const m of materials) m.dispose()
  })
  const U = {
    grain: { value: grain },
    depthMap: pipe.depth,
    viewport: pipe.size,
    heroView: pipe.heroView,
  }
  for (const k of ['origin', 'axis', 'radii', 'shadow']) U[k] = { value: new T.Vector2() }
  for (const k of [
    'clock',
    'rib',
    'bend',
    'age',
    'heart',
    'open',
    'inside',
    'progress',
    'cut',
    'remaining',
    'broken',
    'quiet',
  ])
    U[k] = { value: 0 }
  const floor = mesh(
    new T.PlaneGeometry(28, 28).rotateX(-PI * 0.5).translate(0, 0.048, 0),
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      vertexShader: vertex,
      fragmentShader: print,
    }),
    mist,
  )
  floor.renderOrder = -2
  const strip = strokes(mist, U),
    burst = splinters(solid)
  const tmp = new T.Object3D(),
    fwd = new V(0, 0, 1),
    hinge = new T.Quaternion()
  const tip = new V(),
    palm = new V(),
    aft = new V(),
    end = new V(),
    back = new V(),
    v = new V(),
    spool = new V()
  const axisX = new V(1, 0, 0)
  function showJaw(scale, yaw, pitch, roll, gape) {
    head.scale.setScalar(scale)
    head.rotation.set(pitch - 0.34 * gape, yaw, roll, 'YXZ')
    jaw.position.copy(head.position)
    jaw.scale.copy(head.scale)
    jaw.quaternion.copy(head.quaternion).multiply(hinge.setFromAxisAngle(axisX, gape))
    head.visible = jaw.visible = scale > 0.005
  }
  function bone(x, y, z, size) {
    v.set(x, y, z)
    tmp.position.lerpVectors(v, back, 0.5)
    back.sub(v)
    const gap = back.length()
    if (size < 0.002 || gap < 0.0001) {
      back.copy(v)
      return
    }
    tmp.quaternion.setFromUnitVectors(fwd, back.normalize())
    tmp.scale.set(size, size, min(size * 2.97, max(0.05, 1.83 * gap)))
    tmp.updateMatrix()
    vertebrae.setMatrixAt(vertebrae.count++, tmp.matrix)
    back.copy(v)
  }
  function hunt(a, t, p) {
    const d = t - bite,
      wind = smooth(0.19, 0.86, t),
      launch = smooth(1.146, 1.59, t),
      dive = smooth(0.045, 0.424, d)
    const yaw = p ? turn(a.yaw, p.bearing, smooth(p.start, p.start + 0.38, t)) : a.yaw,
      c = cos(yaw),
      s = sin(yaw),
      side = a.sign
    const u = (0.46 + wind * 2.26 + 0.66 * sin(PI * launch)) * side * (1 - launch)
    const along = -0.36 + wind * 0.87
    const tx = p?.x ?? a.sx,
      tz = p?.z ?? a.sz
    const r = 1.28 + 1.21 * dive
    const biteYaw = p?.yaw ?? a.yaw
    head.position.set(
      lerp(a.sx + along * s, tx - r * sin(biteYaw), launch) + u * c,
      -0.91 + 3.12 * wind + 1.29 * sin(PI * launch) - 1.54 * launch - 3.13 * dive,
      lerp(a.sz + along * c, tz - r * cos(biteYaw), launch) - u * s,
    )
    const gape = 0.17 + 0.83 * smooth(0.68, 1.26, t) - 0.973 * smooth(1.441, bite, t)
    const scale = smooth(0.16, 0.64, t) * (1.04 + 0.32 * launch)
    showJaw(
      scale,
      yaw - side * (0.21 + 0.7 * launch),
      -0.35 + 0.61 * wind + 0.15 * launch - 0.33 * smooth(1.393, bite, t) + 1.13 * dive,
      side * (-0.21 + 0.49 * launch) * (1 - dive),
      gape,
    )
    back.copy(head.position)
    const l = launch * (1 - 0.54 * dive)
    for (let j = 1; j <= 18; j++) {
      const k = j / 18,
        lag = smooth(0.075, 1, k),
        curve = (2.11 + 1.22 * l) * sin(k * 5.38 + 0.12) * side * k
      const x =
        lerp(head.position.x, a.sx + 1.1 * c * side, lag) +
        curve * c -
        s * k * 5.4 +
        side * c * sin(PI * k) * launch * 2.49
      const z = lerp(head.position.z, a.sz - 1.1 * s * side, lag) - curve * s - c * k * 5.4
      const y =
        head.position.y + sin(k * PI) * (0.92 + 1.98 * l) - 4.35 * k * k - sin(k * 5.5 + t * 3.2) * 0.25
      bone(x, y, z, (1 - k * 0.83) * scale)
      if (j === 9) aft.copy(back)
    }
  }
  function cradle(a, p, t, broken) {
    const side = p.side,
      c = p.c,
      s = p.s
    const lift = smooth(2.17, 2.81, t),
      catching = smooth(3.074, 3.657, t),
      fade = smooth(3.86, 4.45, t)
    const u = 4.16 * side,
      vv = p.bend * u * u
    const x = p.x + u * c + vv * s,
      z = p.z - u * s + vv * c
    const scale = lift * (1.04 - 0.47 * catching) * (1 - fade)
    const yaw =
      p.yaw - side * (1.08 + 0.34 * sin((t - 2.3) * 3)) * (1 - catching) - side * 1.92 * catching
    const pitch = -0.67 + 0.77 * lift + 0.41 * broken - 0.19 * catching
    showJaw(
      scale,
      yaw,
      pitch,
      side * 0.18 + 0.32 * broken,
      0.45 * lift * (1 - catching) * (1 - broken) + 0.026,
    )
    // Bring the bridge of its nose to the animated palm. The head rolls
    // into her hand even when the arena edge shortens her jump.
    spool
      .set(0, 0.404, side < 0 ? 1.02 : 0.81)
      .applyQuaternion(head.quaternion)
      .multiplyScalar(-scale)
      .add(palm)
    head.position.set(x, -1.11 + lift * 3.43 - 0.71 * broken, z).lerp(spool, catching)
    head.position.y += (0.51 - 0.49 * broken) * sin(PI * catching)
    jaw.position.copy(head.position)
    const age = t - close
    const bendBack = smooth(3.21, 3.85, t)
    const rootX = lerp(x, spool.x + side * 1.43 * c + 0.184 * s, bendBack)
    const rootZ = lerp(z, spool.z - side * 1.43 * s + 0.184 * c, bendBack)
    back.copy(head.position)
    for (let j = 1; j <= 6; j++) {
      const k = j / 6
      const turn = sin(k * PI) * (0.62 - 0.527 * catching) * side
      bone(
        lerp(head.position.x, rootX, k) + c * turn,
        lerp(head.position.y, 0.09, k) + 0.36 * sin(k * PI),
        lerp(head.position.z, rootZ, k) - s * turn,
        (1 - 0.52 * k) * scale,
      )
    }
    aft.copy(back)
    for (let j = 0; j <= 12; j++) {
      const h = 1 - j / 6,
        xx = side * h * 4.16,
        zz = p.bend * xx * xx
      const X = p.x + c * xx + s * zz,
        Z = p.z - s * xx + c * zz
      const dt = t - 2.051 - 0.21 * abs(h)
      const snap = smooth(-0.172 + 0.034 * abs(h), 0.008, age)
      const fold = smooth(0.102, 0.492, age)
      const emerge = smooth(0, 0.34, dt) * (1 - smooth(0.12, 0.52, age - 0.12 * h))
      const shut = snap * (1 - broken)
      const scale = emerge * (1 - 0.142 * h * h) * (1 - broken)
      if (j === 0) back.set(X, 0.045, Z)
      else if (scale > 0.002) bone(X, 0.045, Z, 0.61 * scale)
      else back.set(X, 0.045, Z)
      if (scale < 0.002) continue
      for (let i = -1; i <= 1; i += 2) {
        tmp.position.set(X, 0.048 - 0.24 * (1 - emerge), Z)
        const roll =
          -i * (1.03 - 0.246 * smooth(0.33, 0.715, dt) - 0.806 * shut + 0.18 * fold + 0.42 * broken)
        tmp.rotation.set(0.025 * cos(j * 3 + t * 5), p.yaw + PI * 0.5, roll, 'YXZ')
        tmp.scale.set(i * scale, scale * (0.89 + 0.11 * shut), scale)
        tmp.updateMatrix()
        ribs.setMatrixAt(ribs.count++, tmp.matrix)
      }
    }
    ribs.instanceMatrix.needsUpdate = true
    const grow = smooth(2.058, exposed, t) * (1 - smooth(seal, 3.18, t)) * (1 - broken)
    core.visible = grow > 0.01
    core.position.set(p.hx, 0.24 + grow * (0.67 + 0.055 * cos(t * 9)), p.hz)
    core.rotation.y = a.view + 0.36 * sin(t * 5)
    core.scale.setScalar(grow * (1.08 + 0.15 * sin(18 * t)))
  }
  return (f, still) => {
    const a = f.cast
    solid.visible = mist.visible = a?.id === 'tailor'
    if (!solid.visible) return
    const t = a.t,
      p = a.marks[1] ?? a.marks[0],
      last = a.marks[a.fired - 1]
    const dt = a.severed ? t - a.severed : last ? t - last.time : -1
    const broken = a.severed ? smooth(0, 0.303, dt) : 0
    const snap = dt >= 0 ? 1 - smooth(0.01, 0.17, dt) : 0
    tip.copy(boss.tip).sub(root.position)
    palm.copy(boss.hand).sub(root.position)
    core.visible = false
    ribs.count = vertebrae.count = 0
    if (p?.index) cradle(a, p, t, broken)
    else hunt(a, t, p)
    ribs.visible = ribs.count > 0
    vertebrae.visible = vertebrae.count > 0
    vertebrae.instanceMatrix.needsUpdate = true
    mat.uniforms.heat.value = snap * (still ? 0.21 : 1)
    mat.uniforms.cold.value = broken
    const chest = p?.index
    floor.visible = !!p
    U.cut.value = broken
    U.clock.value = t
    if (p) {
      U.shadow.value.set(head.position.x, head.position.z)
      if (!head.visible) U.shadow.value.set(60, 60)
      U.origin.value.set(p.x, p.z)
      U.axis.value.set(p.c, -p.s)
      U.radii.value.set(p.r, p.span)
      U.bend.value = p.bend ?? 0
      U.rib.value = p.index
      U.heart.value = p.heart ?? 0
      U.quiet.value = still ? 0.16 : 1
      U.broken.value = a.severed ? dt : -1
      U.age.value = t - p.time
      U.progress.value = clamp((t - p.start) / p.lead)
      U.open.value = +(t >= exposed)
      U.inside.value = +(chest && nearHeart(p, f))
      U.remaining.value = seal - t
    }
    const fade =
      smooth(0.089, 0.36, t) * (1 - smooth(1.63, 1.971, t)) +
      0.88 * smooth(2.115, 2.61, t) * (1 - smooth(3.61, 4.19, t))
    const strength = fade * (1 - 0.61 * broken) * (1 - smooth(3.192, 3.71, t))
    end.copy(head.position)
    strip(0, tip, end, 0.38, 0.16, 0.11, 0.23, strength, t)
    strip(1, palm, end, -0.21, 0.19, 0.051, 2.41, strength, t)
    strip(2, end, aft, 0.353, 0.51, 0.321, 1.1, strength, t)
    strip(3, end, aft, -0.28, -0.41, 0.274, 3.6, strength, t)
    strip(
      4,
      tip,
      chest ? core.position : aft,
      0.76,
      0.28,
      0.063,
      0.74,
      strength * (chest ? 1 - smooth(seal, 3.22, t) : 1),
      t,
    )
    const hit = a.severed ? p : last
    burst(hit, dt, !!a.severed, still)
    if (dt >= 0 && dt < 0.34 && !still) {
      const x = a.severed ? p.hx : (hit.hitX ?? hit.x),
        z = a.severed ? p.hz : (hit.hitZ ?? hit.z)
      pipe.focusImpact(x - f.ox, a.severed ? 0.91 : 0.51, z - f.oz, dt, hit.landed ? 0.56 : 0.28, false)
    }
  }
}
