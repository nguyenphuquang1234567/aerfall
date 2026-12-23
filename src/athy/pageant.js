import { waltz } from './waltz'
import { lake } from './lake'
import { noteIndex } from './keepsake'
import { palace } from './palace'
import { rupture } from './rupture'
import * as T from 'three'
import { TAU, rng } from '../mesh'
import { smooth as s } from '../combat'
import { gate, accent } from './actor'
import { inlay, depthGLSL, names } from './inlay'
import { opening, launchTime } from './duel'
import { silks } from './silk'
import { blossom, bramble, sword, clasp } from './regalia'
const { sin, cos, min, max, abs, PI, exp } = Math
const gripY = 6.17
const bladeLength = gripY * 0.324
function enamel() {
  return new T.ShaderMaterial({
    uniforms: {
      player: { value: new T.Vector3() },
      wash: { value: new T.Color(0xffffff) },
      shine: { value: 0 },
      hour: { value: 0 },
      drawSword: { value: -1 },
    },
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: `varying vec3 shade,wp,n;varying float along;void main(){
  along=position.y;
  vec4 p=vec4(position,1.);vec3 N=normal;
  #ifdef USE_INSTANCING
   p=instanceMatrix*p;N=mat3(instanceMatrix)*N;
  #endif
  wp=(modelMatrix*p).xyz;n=mat3(modelMatrix)*N;shade=color;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
    fragmentShader: `varying vec3 shade,wp,n;uniform vec3 wash,player;uniform float shine,hour,drawSword;
 varying float along;
 void main(){
 // Reveal the steel outwards from the fist. Never shrink the guard
 // through the knuckles or cut a player visibility hole in the handle.
 float seam=0.;
 bool held=drawSword>=0.;
 if(held){
   float edge=6.55*drawSword-abs(along-${gripY});
   if(edge<0.)discard;
   seam=1.-smoothstep(0.,.34,edge);
 }
 vec3 N=normalize(n+vec3(.00001)),V=normalize(cameraPosition-wp+vec3(.00001));
 if(dot(N,V)<0.)N=-N;
 // Cut an opening in a foreground summon if it blocks the player.
 // Dither in the outside band to keep the inner silhouette readable.
 vec3 toPlayer=player-wp;
 float back=dot(toPlayer,-V);
 if(back>-.16&&(!held||along<4.86)){
   vec3 ray=toPlayer+V*back;
   float pixel=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   float clearance=length(ray*vec3(1.,.57,1.));
   if(clearance<.51+pixel*.33)discard;
 }
 vec3 L=vec3(-.517,.753,.405);
 float rim=1.-max(0.,dot(V,N));
 float gloss=pow(max(.0001,dot(normalize(V+L+vec3(.00001)),N)),37.);
 vec3 c=shade*wash;
 float m=smoothstep(.18,.84,c.r-.7*c.b);
 vec3 light=mix(vec3(.23,.21,.43),vec3(1.19,1.08,.99),smoothstep(-.4,.77,dot(N,L)));
 vec3 outc=c*(light+.22*shine)+gloss*vec3(1.44,1.,.71)*(.28+m);
 float gild=pow(max(.0001,.5+.5*cos(15.*N.y+wp.y*1.34+hour*1.88)),8.);
 outc+=m*vec3(.95,.67,.26)*gild;
 outc+=mix(vec3(.24,.53,.9),vec3(1.39,.64,.22),m)*rim*rim*(.48+shine*.92);
 gl_FragColor=vec4(outc+seam*vec3(3.4,1.86,.56),1.);
 }`,
  })
}
function debris(group, pipe) {
  const n = pipe.touch ? 330 : 710,
    rand = rng(7135)
  const seeds = Float32Array.from({ length: n * 5 }, rand)
  const u = { zBuffer: pipe.depth, pixels: pipe.size, kind: { value: 0 } }
  const geo = new T.PlaneGeometry(2, 2, 4, 3)
  const field = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 st;varying vec3 dye;void main(){st=position.xy;dye=instanceColor;
 vec3 v=position;v.z=.38*v.x*v.x+.27*v.y*v.y;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(v,1.);}`,
      fragmentShader: `${depthGLSL} varying vec2 st; varying vec3 dye;uniform int kind;
 void main(){
 float d=clearance();if(d<=0.)discard;
 float r=abs(st.x)+abs(st.y);
 vec3 c=dye;
 if(kind==1){r=length(st*vec2(1.+st.y*.27,1.))-.063*sin(st.x*6.);c*=.63+.56*r;}
 if(r>1.)discard;
 gl_FragColor=vec4(c,smoothstep(0.,.09,d)*(1.-smoothstep(.76,1.,r)));
 }`,
    }),
    n,
  )
  field.material.forceSinglePass = true
  field.frustumCulled = false
  field.renderOrder = 5
  field.setColorAt(0, new T.Color())
  group.add(field)
  const tmp = new T.Object3D(),
    color = new T.Color()
  return (f, a, c, boss, m, reduced) => {
    const fp = f.flightPlan,
      t = a?.t ?? (fp?.t || 0),
      index = (a?.fired ?? 0) - 1
    const dt = index >= 0 ? t - a.beats[index] : 2
    const pulse = index >= 0 && dt < 1.42
    const t0 = a?.beats.at(-1) ?? 99
    const big = a?.ultimate && t >= t0
    const clock = reduced ? t * 0.47 : t
    field.visible = (!!a || !!fp) && m < 4 && m !== 0
    if (!field.visible) return
    u.kind.value = m
    field.count = Math.floor(n * (big ? 1 : pulse ? 0.62 : a?.ultimate ? 0.37 : 0.23))
    const fade = fp
      ? gate(t, 0, 0.18, fp.span - 0.27, fp.span)
      : gate(t, 0, 0.27, a.length - 0.46, a.length)
    for (let j = 0; j < field.count; j++) {
      const k = j * 5,
        b = seeds[k],
        l = seeds[k + 1],
        r = seeds[k + 2],
        w = seeds[k + 3],
        ang = b * TAU
      let x = 0,
        y = 0,
        z = 0,
        size = 0.018 + w * 0.059,
        stretch = 2
      if (pulse && j % 4 !== 0) {
        const p = m === 0 && index < 2 ? null : a.spots[index === 3 && m === 1 ? j % 3 : index]
        const age = max(0.0, dt - 0.084 * l)
        const R = (big ? 2.4 : 1.1) * (r + age * (2.31 + 7.57 * w))
        x = (p ? p.x - f.ox : 0) + sin(ang) * R
        z = (p ? p.z - f.oz : 0) + cos(ang) * R
        y = 0.25 + age * ((big ? 12 : 5.8) * l + (big ? 7 : 3.2) - age * 8.5)
        size *= (1 - s(0.44, 1.39, dt)) * (big ? 1.64 : 1)
        stretch = 2 + 6 * exp(-8 * dt)
      } else if (j % 4 === 0 || fp) {
        const h = (l + clock * 0.78) % 1,
          P = j % 8 ? boss.left : boss.right
        const R = (0.09 + r * 0.29) * h
        x = P.x + R * sin(ang + t * 5)
        z = P.z + R * cos(ang + t * 5)
        y = P.y + h * (w - 0.41) * 1.58
        size *= sin(PI * h) * 0.31
      } else {
        const h = (l + clock * 0.21) % 1
        const R = (2.2 + r * 10) * (m === 2 ? 1 - h : 1)
        x = R * sin(ang + clock * 0.29)
        z = R * cos(ang + clock * 0.29)
        y = m === 2 ? 0.42 + h * 2.34 : 0.14 + h * 9
        size *= sin(h * PI) * 0.91
      }
      tmp.position.set(x, y, z)
      if (m === 1) tmp.rotation.set(t * 3 + j, r * 21 + t * 4, ang + t * 1.6)
      else {
        tmp.quaternion.copy(c.quaternion)
        tmp.rotateZ(ang + clock * 0.17)
      }
      size *= fade
      tmp.scale.set(size, size * stretch, size)
      tmp.updateMatrix()
      field.setMatrixAt(j, tmp.matrix)
      color.set(
        m === 1
          ? l < 0.38
            ? 0xff7681
            : 0xcf0838
          : m === 3
            ? r < 0.5
              ? 0xcaffff
              : 0x57acff
            : m === 2
              ? 0xff2944
              : j % 2
                ? 0xffbd53
                : 0xffebbd,
      )
      field.setColorAt(j, color.multiplyScalar(m === 1 ? 1.25 : 0.74 + w * 2.5))
    }
    field.instanceColor.needsUpdate = field.instanceMatrix.needsUpdate = true
  }
}
export function pageant(scene, effects, pipe, boss) {
  const solid = new T.Group(),
    mist = new T.Group(),
    light = new T.PointLight(0xffb04a, 0, 8, 1.62)
  scene.add(solid, light)
  effects.add(mist)
  const paint = inlay(mist, pipe),
    flow = silks(mist, pipe),
    summon = palace(solid, mist, pipe, flow.tex),
    strike = rupture(solid, mist, pipe, flow.tex),
    confetti = debris(mist, pipe)
  const mat = enamel()
  const put = (g, parent = solid, m = mat) => {
    const obj = new T.Mesh(g, m)
    parent.add(obj)
    return obj
  }
  const helms = [blossom(), bramble(), sword(), clasp()]
  const bouquets = Array.from({ length: 3 }, () => [put(helms[0]), put(helms[1])])
  const blades = Array.from({ length: 4 }, () => put(helms[2]))
  const foil = put(sword(true))
  foil.name = 'Gambit sword'
  foil.scale.set(0.17, 0.324, 0.17)
  const clasps = Array.from({ length: 3 }, () => put(helms[3]))
  const linkGeo = new T.TorusGeometry(1, 0.208, 8, 20)
  const linkAttr = linkGeo.attributes.position
  linkGeo.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      Float32Array.from({ length: 3 * linkAttr.count }, (_, i) => [1, 0.483, 0.081][i % 3]),
      3,
    ),
  )
  const chains = new T.InstancedMesh(linkGeo, mat, 126)
  chains.frustumCulled = false
  solid.add(chains)
  const tmp = new T.Object3D(),
    vec = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const slivers = new T.IcosahedronGeometry(1)
  const shardColors = new Float32Array(slivers.attributes.position.count * 3)
  for (let i = 0; i < shardColors.length; i++) shardColors[i] = [1, 0.616, 0.21][i % 3]
  slivers.setAttribute('color', new T.BufferAttribute(shardColors, 3))
  const shards = new T.InstancedMesh(slivers, mat, pipe.touch ? 64 : 132)
  shards.frustumCulled = false
  solid.add(shards)
  function splinter(a) {
    const age = a.t - 17.05
    if (!a.deflected || age < 0 || age > 2.86) return
    shards.visible = true
    for (let j = 0; j < shards.count; j++) {
      const d = j / shards.count,
        k = (j * 0.618036) % 1,
        r = (j * 0.754877) % 1
      const spin = TAU * k
      const radius = 0.03 + age * (2.3 + 9.1 * r)
      tmp.position.set(
        sin(spin) * radius,
        d * 14 + age * (8.5 * r + 3.8 - 5.91 * age),
        cos(spin) * radius * 0.69,
      )
      tmp.rotation.set(k * 3 + age * 6, j + age * 2, age * 4.1 + j * 11)
      const size = (0.062 + r * 0.22) * (1 - s(1.06, 2.82, age))
      tmp.scale.set(size, size * (1.46 + d * 4.3), size * 0.59)
      tmp.updateMatrix()
      shards.setMatrixAt(j, tmp.matrix)
    }
    shards.instanceMatrix.needsUpdate = true
  }
  // Store the last 185 ms of the moving blade in court coordinates.
  // Subtract the current origin only when writing the visible strip.
  const count = 36,
    times = new Float64Array(count)
  const history = new Float32Array(count * 6)
  const strip = new T.PlaneGeometry(1, 1, 1, count - 1)
  const buffer = strip.attributes.position.setUsage(T.DynamicDrawUsage)
  const edge = new T.Mesh(
    strip,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide,
      uniforms: { zBuffer: pipe.depth, pixels: pipe.size, strength: { value: 0 } },
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `${depthGLSL}
    varying vec2 st;uniform float strength;
    void main(){
     float d=clearance();if(d<=0.)discard;
     float x=st.x;
     float bright=exp(-abs(x-.973)*60.)+exp(-abs(x-.79)*146.)*.51;
     float f=st.y*st.y*smoothstep(0.,.45,x);
     vec3 col=mix(vec3(.19,.002,.039),vec3(1.51,.042,.11),x*x)+bright*vec3(3.,2.86,1.37);
     gl_FragColor=vec4(col,f*strength*smoothstep(.0,.09,d));
    }`,
    }),
  )
  edge.material.forceSinglePass = true
  edge.frustumCulled = false
  mist.add(edge)
  let serial,
    cursor = 0,
    samples = 0
  const start = new T.Vector3(),
    direction = new T.Vector3(),
    next = new T.Vector3()
  function bladeTrail(f, a, strength) {
    if (serial !== a || a.t < times[cursor]) {
      samples = 0
      serial = a
    }
    if (!samples || times[cursor] !== a.t) {
      cursor = (cursor + 1) % count
      samples = min(count, samples + 1)
      times[cursor] = a.t
      const p = cursor * 6
      history[p] = boss.right.x + f.ox
      history[p + 1] = boss.right.y
      history[p + 2] = boss.right.z + f.oz
      direction.subVectors(foil.position, boss.right).toArray(history, p + 3)
    }
    if (samples < 2 || strength < 0.01) return
    edge.visible = true
    edge.material.uniforms.strength.value = strength
    let j = 0
    for (let r = 0; r < count; r++) {
      const time = a.t - (0.185 * r) / (count - 1)
      while (j < samples - 2 && times[(cursor + count - j - 1) % count] > time) j++
      const a0 = (cursor + count - j) % count,
        a1 = (a0 + count - 1) % count
      const k = min(1, max(0, (times[a0] - time) / max(0.0001, times[a0] - times[a1])))
      start.fromArray(history, 6 * a0).lerp(next.fromArray(history, 6 * a1), k)
      start.x -= f.ox
      start.z -= f.oz
      // Adjacent samples can be 50 degrees apart at 30 Hz. Keep the tip
      // at the full blade radius between them instead of cutting a chord.
      direction
        .fromArray(history, 6 * a0 + 3)
        .lerp(next.fromArray(history, 6 * a1 + 3), k)
        .setLength(bladeLength)
      start.toArray(buffer.array, 6 * r)
      start.add(direction).toArray(buffer.array, 6 * r + 3)
    }
    buffer.needsUpdate = true
  }
  const bird = lake(solid, mist, pipe, flow.tex)
  const playBox = waltz(solid, mist, pipe, flow.tex)
  function scaffold(a, t, f) {
    const fall = s(16.65, 17.058, t),
      broken = a.deflected ? 1 : 0
    const appear = gate(t, 0.83, 1.92, 17.07, broken ? 17.18 : 20.48)
    const size = 2.23 * appear
    const height = 5.68 + 1.37 * cos(t * 0.75) + 8 * (1 - s(1.36, 2.72, t)) - fall * 7.83
    const v = -3.12 + 3.12 * fall
    const blade = blades[3]
    blade.visible = size > 0.006
    blade.position.set(a.s * v, height, a.c * v)
    blade.scale.setScalar(size)
    blade.rotation.set(0, a.yaw + 0.26 * sin(t * 0.75), 0)
    chains.visible = t > 1.32 && t < 16.92
    let count = 0
    for (let j = 0; j < 3; j++) {
      const seal = a.seals[j],
        obj = clasps[j],
        sword = blades[j]
      const cut = seal.cut ? t - seal.cut : -1
      obj.visible = cut < 0.38
      const k = gate(t, 1.46, 2.84, 13.06, 14.03) * (1 - s(0, 0.33, cut))
      obj.position.set(seal.x, 0.065, seal.z)
      obj.scale.setScalar(k)
      const d = t - a.beats[j],
        target = a.spots[j]
      const sk = gate(d, -1.44, -0.83, 0.19, 0.86)
      sword.visible = sk > 0.01
      if (sword.visible) {
        const h = 5.11 + 1.81 * sk - 7.94 * s(-0.341, 0.016, d) - s(0.13, 0.63, d) * 1.43
        sword.position.set(target?.x ?? f.x, h, target?.z ?? f.z)
        sword.scale.setScalar(sk * 1.19)
        sword.rotation.set(0, a.yaw + d * 0.31, 0)
      }
      if (!chains.visible || k < 0.01) continue
      const ex = a.s * v - seal.x,
        ez = a.c * v - seal.z,
        ey = height + size * 4.91
      for (let i = 0; i < 42; i++) {
        const f = i / 42,
          h = sin(f * PI)
        const depth = 1.46 + 0.27 * cos(t * 3 + j)
        const x = seal.x + ex * f,
          y = ey * f - h * depth + 0.26,
          z = seal.z + ez * f
        tmp.position.set(x, y + max(0, cut) * i * 0.49, z)
        vec.set(ex, ey - depth * PI * cos(f * PI), ez)
        const len = vec.length()
        tmp.quaternion.setFromUnitVectors(up, vec.normalize())
        tmp.rotateY(a.yaw + (i % 2) * 1.35 + j * 0.69 + cut * 3)
        tmp.scale.set(0.181 * k, k * len * 0.0171, 0.177 * k)
        tmp.updateMatrix()
        chains.setMatrixAt(count++, tmp.matrix)
      }
    }
    chains.count = count
    chains.instanceMatrix.needsUpdate = true
  }
  function update(f, c, reduced) {
    const a = f.cast ?? f.lastStroke,
      t = a?.t || 0,
      id = a?.id,
      m = names.indexOf(id)
    const hit = accent(a)
    flow.begin(f.clock)
    edge.visible = false
    strike(c, 0, 0, -1, 0, 0, reduced)
    paint(f.cast, f)
    confetti(f, a, c, boss, m, reduced)
    for (const obj of solid.children) obj.visible = false
    summon(a, f, c, reduced)
    playBox(a, f, boss, reduced)
    bird(a, f, boss, c, reduced)
    light.intensity = 0
    if (!a) return
    mat.uniforms.player.value.set(f.x - f.ox, f.cueing ? -80 : 1.03, f.z - f.oz)
    const i = min(a.fired, a.beats.length - 1),
      index = max(0, a.fired - 1)
    const dt = t - a.beats[index],
      d = t - a.beats[i]
    const k = gate(t, 0, 0.28, a.length - 0.53, a.length)
    const p =
        m === 0 && index < 2 ? null : a.spots[m === 4 ? index % 3 : m === 7 ? noteIndex(index) : index],
      x = p ? p.x - f.ox : 0,
      z = p ? p.z - f.oz : 0
    light.position.copy(m >= 6 ? boss.left : boss.right)
    light.color.set(
      m === 7
        ? a.fired < 3
          ? 0x92dfff
          : a.fired < 6
            ? 0xef72cb
            : 0xffcc76
        : m === 6
          ? 0xffbf5e
          : m === 3 || m === 4
            ? 0x67dfff
            : 0xff6c49,
    )
    light.intensity = k * (1.28 + hit * 6)
    if (hit > 0) {
      light.position.set(x, 1.22, z)
      pipe.focusImpact(x, 1.12, z, dt, 0.94 * hit, m === 2)
    }
    mat.uniforms.hour.value = f.clock
    mat.uniforms.shine.value = 0.23 + hit
    mat.uniforms.drawSword.value = m === 0 ? gate(t, 0.13, 0.33, 3.98, 4.16) : -1
    if (m === 0) {
      strike(c, 0, 0, dt, 0.67, a.yaw, reduced, false)
      const j = dt >= 0 && dt < 0.4 ? index : i
      const b = a.spots[j],
        u = t - a.beats[j]
      const yaw = b?.yaw ?? f.yaw
      const sweep = j === 2
      // The model origin is the point. The hand owns direction and roll.
      foil.visible = mat.uniforms.drawSword.value > 0
      boss.grip.getWorldQuaternion(foil.quaternion)
      vec.set(0, -bladeLength, 0).applyQuaternion(foil.quaternion)
      foil.position.copy(boss.right).add(vec)
      const heading = Math.atan2(vec.x, vec.z)
      bladeTrail(f, a, sweep ? gate(u, -0.113, -0.04, 0.107, 0.24) : gate(u, -0.43, -0.31, 0.07, 0.32))
      if (b && sweep) {
        flow.draw(0, 3, 0, 0, 0, heading, u, 1, 5.12, j, gate(u, -0.082, -0.012, 0.046, 0.23))
      }
      if (b && !sweep && u >= -launchTime) {
        const travel = b.range * s(-launchTime, 0, u)
        flow.draw(
          0,
          4,
          b.x - f.ox,
          0,
          b.z - f.oz,
          yaw,
          u,
          1,
          travel,
          j,
          gate(u, -launchTime, -0.18, 0.047, 0.29),
        )
      }
    }
    if (m === 1) {
      const finale = gate(t, 3.11, 3.97, 4.4, 4.96)
      for (let j = 0; j < 3; j++) {
        const p = a.spots[j]
        if (!p) continue
        const age = t - a.beats[j]
        const [flower, vines] = bouquets[j]
        const h = gate(age, -0.56, 0.046, 0.17, 0.74)
        const size =
          (0.26 + 0.88 * h + finale * 1.49) * gate(t, a.beats[j] - 0.64, a.beats[j] - 0.15, 4.24, 4.96)
        flower.visible = vines.visible = true
        flower.position.set(p.x - f.ox, 0.07 + 0.64 * size, p.z - f.oz)
        flower.scale.setScalar(size)
        flower.rotation.set(0.42 + 0.21 * h, a.yaw + 0.31 * cos(j * 5 + t), 0.24 * sin(j * 3 + t), 'YXZ')
        vines.position.set(p.x - f.ox, 0, p.z - f.oz)
        vines.rotation.y = j * 2.6
        vines.scale.set(size, size * (0.43 + h + finale * 0.64), size)
      }
      if (dt > -0.19)
        flow.draw(
          1,
          9,
          x,
          0,
          z,
          a.yaw,
          dt,
          1,
          index === 3 ? 3.16 : 1.42,
          index,
          gate(dt, -0.19, 0.019, 0.21, 0.63),
        )
    }
    if (m === 2) {
      const implosion = gate(d, -0.26, -0.07, 0.03, 0.31)
      flow.vortex(k * (1.32 + 0.13 * sin(t * 4) - implosion * 0.41 + hit * 0.47))
      flow.draw(2, pipe.touch ? 5 : 7, 0, 0, 0, a.yaw, t, hit, 5, i, k * 0.66)
    }
    if (m === 3) {
      const theta = opening(a, i)
      const pass = a.fired > 0 && a.fired < a.beats.length
      const previous = pass ? opening(a, i - 1) : theta
      const bank = pass ? s(0.04, 0.48, dt) : 1
      const flock = previous + (theta - previous) * bank
      const blast = s(-0.34, 0.21, d) + (pass ? gate(dt, -0.34, 0.21, 0.22, 0.57) : 0)
      const flare = pass ? s(0, 0.19, dt) : 1
      flow.draw(3, 6, 0, 0, 0, theta, t, 1, 1, i, k * 0.91 * flare)
      flow.swarm(t, flock, blast, boss)
    }

    if (m === 4) strike(c, x, z, dt, index === 5 ? 1.86 : 1.04, a.yaw + index, reduced)
    if (m === 5) {
      scaffold(a, t, f)
      splinter(a)
      strike(c, x, z, dt, index === 4 ? 2.08 : index === 3 ? 1.71 : 1, a.yaw + index * 2.48, reduced)
    }
  }
  return {
    update,
    dispose() {
      flow.tex.dispose()
      for (const branch of [mist, solid]) {
        branch.traverse((o) => {
          o.geometry?.dispose()
          o.material?.dispose()
          if (o.isInstancedMesh) o.dispose()
        })
        branch.removeFromParent()
      }
      light.removeFromParent()
    },
  }
}
