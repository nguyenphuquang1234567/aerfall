import { phantomFX } from './phantomFX'
import { inkWake, silhouette } from './inkwake'
import { duet } from './duet'
import { sacrament } from './sacrament'
import { bequest } from './bequest'
import { impressions } from './shroud'
import { scorePlate } from './score'
import * as T from 'three'
import { mesh, surface, rng, TAU, V } from '../mesh'
import { smooth } from '../combat'
import { procession } from './procession'
import { engraving } from './mortuary'
import { inlay } from './inlay'
import { clockwork } from './clockwork'
import { mechanisms } from './mechanisms'
import { company } from './company'
const { sin, cos, PI, max, abs } = Math
// One preallocated stream of 3D surfaces for the articulated strings,
// stage spotlights and inheritance cuts. The renderer has
// already drawn Liora and the doll bodies to a separate HDR depth target.
const N = 40,
  S = 8,
  CAP = 28
const fragment = `
 varying vec3 rayPos,beam; varying vec2 uv0; varying vec3 paint; uniform vec3 heroView;uniform mat4 projectionMatrix; uniform sampler2D depthMap; uniform vec2 viewport;
 uniform float clock; uniform sampler2D grain;
 float linearDepth(float z){return 10.8/max(.0001,180.-179.94*z);}
 void main(){
   float gap=linearDepth(texture2D(depthMap,gl_FragCoord.xy/viewport).x)-linearDepth(gl_FragCoord.z);
   if(gap<-.014)discard;
   vec2 st=uv0;float x=st.x,y=st.y;
   float speed=paint.z;
   vec3 normal=beam;
   float side=abs(dot(normalize(normal+vec3(1.e-9)),normalize(rayPos+vec3(.00001))));
   vec2 flow=texture2D(grain,vec2(x*.93-clock*.19,y*.22+clock*.11)).xy-.5;
   vec2 g=vec2(1.71*x-speed*clock*.42,.19*y)+.079*flow;
   float noise=texture2D(grain,g).r*.68+texture2D(grain,g*3.56).b*.32;
   float hot=1.-smoothstep(.012,.116,abs(y-.73+flow.x*.086));
   float vein=smoothstep(.48,.74,noise+.19*sin(19.*x+16.*y-clock*6.));
   float thread=step(3.5,speed);
   float hem=1.-smoothstep(.01,.03,abs(.94-y));
   float f=smoothstep(.0,.09,x)*(1.-smoothstep(.91,1.,x));
   float edge=smoothstep(.15,.67,y+.58*(noise-.5));
   float stencil=smoothstep(.075,.22,y+noise*.4-.22);
   float crest=step(abs(fract(17.*x)-.5)+abs(y-.42),.18)*.45;
   float warm=step(1.,paint.x),bone=step(2.,paint.x);
   vec3 deep=mix(vec3(.035,.001,.022),vec3(.013,.013,.071),warm);
   vec3 mid=mix(vec3(.75,.009,.045),vec3(.333,.061,.394),warm);
   mid=mix(mid,vec3(.38,.77,.68),bone);
   vec3 core=mix(vec3(3.71,1.02,.46),vec3(2.44,1.24,2.05),warm);
   core=mix(core,vec3(2.48,2.32,1.45),bone);
   float contact=1.-smoothstep(.01,.23,gap);
   vec3 silk=mix(deep,mid,edge*(.54+.54*vein))+core*(hot*(.59+.43*vein)+.36*hem+.28*crest+.19*contact);
   float alpha=f*stencil*(.49+.51*edge);
   if(speed<0.){
       // Soft depth intersection for the moving balcony shaft.
       float ray=.7+.28*cos(6.283185*y*7.+x*2.+flow.r*.67);
       silk=mix(vec3(1.44,.61,.23),vec3(1.23,1.57,1.83),bone)*ray;
       float path=pow(max(.0001,side),3.1);
       alpha=path*smoothstep(.0,.19,x)*(1.-smoothstep(.24,.98,x))*smoothstep(.0,.92,gap)*(.44+noise*.56);
   }
   if(speed>4.5){
      float taut=speed-5.;
      float twist=.5+.5*cos(38.*x-y*6.2832);
      float binding=1.-smoothstep(.022,.041,min(x,1.-x));
      float pull=1.-smoothstep(.008,.092,abs(x-(1.26*taut-.13)));
      silk=mix(vec3(.36,.001,.025),vec3(1.28,.033,.082),twist*.51+.28*taut);
      silk+=vec3(1.76,.77,.28)*(.33*twist*twist*twist+.67*binding+1.31*pull);
      alpha=.94;
   }else if(thread>.5){
      float twist=.5+.5*cos(32.*x-y*6.2832-clock*7.);
      silk=mix(mid,core,.12+.29*twist*twist);
      alpha=.9;
   }
   float opacity=alpha*paint.y*smoothstep(-.014,.064,gap);
   vec2 delta=(gl_FragCoord.xy/viewport*2.-1.)*(-heroView.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1])-heroView.xy;
   float safety=smoothstep(.26,1.28,length(delta*vec2(1.,.66)));
   opacity*=mix(.07+.93*safety,1.,smoothstep(.06,1.46,linearDepth(gl_FragCoord.z)+heroView.z));
   gl_FragColor=vec4(min(silk,vec3(4.)),opacity);
 }`
function textiles(group, pipe) {
  const len = (N + 1) * (S + 1)
  const geo = new T.BufferGeometry(),
    attr = (k, n) => {
      const a = new T.BufferAttribute(new Float32Array(len * CAP * n), n).setUsage(T.DynamicDrawUsage)
      geo.setAttribute(k, a)
      return a
    }
  const pos = attr('position', 3),
    style = attr('pigment', 3),
    uv = attr('uv', 2),
    idx = []
  for (let j = 0; j < CAP; j++)
    for (let i = 0; i <= N; i++)
      for (let k = 0; k <= S; k++) {
        const n = j * len + i * (S + 1) + k
        uv.setXY(n, i / N, k / S)
        if (i && k) idx.push(n - S - 2, n - 1, n, n - S - 2, n, n - S - 1)
      }
  geo.setIndex(idx)
  const A = 128,
    data = new Uint8Array(A * A * 4)
  for (let i = 0; i < A; i++)
    for (let j = 0; j < A; j++) {
      const x = (i * TAU) / A,
        y = (j * TAU) / A,
        o = (i * A + j) * 4
      data[o] =
        127 + 49 * sin(x * 3 + y * 2 + sin(y * 4)) + 42 * cos(x * 7 - y * 5) + 23 * sin(x * 17 + y * 4)
      data[o + 1] = 127 + 76 * cos(y * 4 + sin(x * 6)) + 42 * sin(x * 13 - y * 8)
      data[o + 2] = 127 + 47 * sin(y * 12 + x * 6) + 71 * cos(x * 8 - y * 11 + sin(x * 7))
      data[o + 3] = 255
    }
  const texture = new T.DataTexture(data, A, A)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.needsUpdate = true
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  const clock = { value: 0 }
  const fabric = mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: {
        heroView: pipe.heroView,
        depthMap: pipe.depth,
        viewport: pipe.size,
        clock,
        grain: { value: texture },
      },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `attribute vec3 pigment;varying vec3 rayPos,beam; varying vec2 uv0; varying vec3 paint;
   void main(){uv0=uv;paint=pigment;beam=mat3(modelViewMatrix)*vec3(sin(uv.y*6.283185),.11,cos(uv.y*6.283185));rayPos=(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(rayPos,1.);}`,
      fragmentShader: fragment,
    }),
    group,
  )
  fabric.frustumCulled = false
  let count = 0,
    at = 0
  function stroke(type, k, speed) {
    if (count >= CAP || k < 0.003) return false
    at = count++ * len
    for (let i = at; i < at + len; i++) style.setXYZ(i, type, k, speed)
    return true
  }
  function write(x, y, z) {
    pos.setXYZ(at++, x, y, z)
  }
  let rigged = false,
    tension = -1
  function cord(x, y, z, X, Y, Z, r, tone, straight = false) {
    if (rigged) r *= 1.52
    const taut = straight || tension >= 0
    if (!stroke(tone, Math.min(1, r * 48), straight ? 5.82 : taut ? 5 + tension : 4)) return
    if (taut && !straight) r *= 1.91 + 0.26 * tension
    const dx = X - x,
      dy = Y - y,
      dz = Z - z,
      h = Math.hypot(dx, dz)
    const a = Math.atan2(dx, dz),
      b = Math.atan2(dy, h)
    for (let j = 0; j <= N; j++) {
      const k = j / N,
        sag = sin(k * PI),
        flutter = taut || rigged ? 0 : 0.083 * sin(13 * k - clock.value * 5)
      for (let i = 0; i <= S; i++) {
        const theta = (i * TAU) / S
        const q = cos(theta) * r + sag * flutter,
          v = sin(theta) * r
        write(
          x + k * dx + cos(a) * q - sin(a) * sin(b) * v,
          y +
            k * dy -
            sag * (straight ? 0 : rigged ? 0.025 : taut ? 0.33 - 0.31 * tension : 0.76) +
            v * cos(b),
          z + k * dz - sin(a) * q - cos(a) * sin(b) * v,
        )
      }
    }
  }
  function start(t, cast) {
    rigged = cast?.id === 'ball'
    clock.value = t
    count = 0
    tension = -1
    if (cast?.id === 'tailor' || cast?.id === 'trace' || cast?.id === 'ninth') {
      tension = 0
      for (const beat of cast.beats) {
        const dt = cast.t - beat
        tension = max(tension, smooth(-0.51, -0.046, dt) * (1 - smooth(0.085, 0.38, dt)))
      }
    }
  }
  function finish() {
    fabric.visible = count > 0
    if (!count) return
    geo.setDrawRange(0, count * N * S * 6)
    for (const a of [pos, style]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, count * len * 3)
      a.needsUpdate = true
    }
  }
  return { start, stroke, write, cord, finish, texture }
}
function petals(root) {
  const r = rng(463)
  const g = surface(5, 5, (u, v) => [
    (v - 0.5) * sin(u * PI) * 0.34,
    0.082 * cos(PI * v) + u * u * 0.14,
    (u - 0.5) * 0.49,
  ])
  const o = new T.Object3D(),
    m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }), 38)
  root.add(m)
  m.frustumCulled = false
  const seed = Array.from({ length: 38 }, (_, j) => {
    m.setColorAt(j, new T.Color([0x260d1e, 0xb21032, 0x801c39, 0xf8cf89, 0x33102a][j % 5]))
    return [r(), r(), r(), r()]
  })
  return (p, age, big) => {
    m.visible = !!p && !p.canceled && age >= 0 && age < 1.57
    if (!m.visible) return
    m.count = big ? 23 : 9
    for (let i = 0; i < m.count; i++) {
      const [angle, k, h, l] = seed[i],
        s = angle * TAU
      const dist = big ? 2.1 + 2.1 * l : p.r * 0.69
      const origin = big ? root.position : p.nodes.length ? p.nodes[i % p.nodes.length] : p
      const v = dist + age * (2 + 5 * k)
      const dive = age * (4 + 7 * h - 9 * age)
      o.position.set(
        (big ? 0 : origin.x) + sin(s) * v,
        max(0.055, dive * (big ? 1.08 : 0.87)),
        (big ? 0 : origin.z) + cos(s) * v,
      )
      o.rotation.set(0.16 * sin(s) + max(0, dive) * 3, s * 2 + age * 6, dive > 0 ? l * 7 + age * 5 : 0)
      o.scale.setScalar((0.42 + h) * (1 - smooth(0.75, 1.57, age)))
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  }
}
export function retinue(scene, effects, pipe, boss, source, sister) {
  const root = new T.Group(),
    silk = new T.Group()
  scene.add(root)
  effects.add(silk)
  const spectacle = procession(silk, pipe),
    works = clockwork(root, pipe)
  const { start, stroke, write, cord, finish, texture } = textiles(silk, pipe)
  let rite, blades
  const shape = silhouette(boss)
  const guard = inkWake(root, silk, pipe, texture, boss, shape)
  const phantom = phantomFX(silk, pipe, texture, boss, shape)
  const plates = impressions()
  const actors = company(root, boss, pipe),
    props = mechanisms(root, pipe, source),
    crest = engraving(),
    stave = scorePlate(),
    ground = inlay(root, crest, stave, plates, texture),
    fade = inlay(root, crest, stave, plates, texture),
    burst = petals(root)

  const tip = new V()
  const curtain = bequest(root, boss, cord)
  function weave(a, m) {
    if (!m || m.canceled || a.id !== 'heir') return
    const d = a.t - m.time,
      fall = 1 - smooth(0.08, 0.68, d)
    if (fall < 0.005) return
    const hold = smooth(-0.39, -0.14, d) * (1 - 0.52 * smooth(-0.136, -0.064, d))
    const power = fall * (0.62 * hold + smooth(-0.062, 0.0, d) * 0.7),
      k = smooth(-0.22, 0.05, d)
    if (m.kind === 'legacy') {
      for (let j = 0; j < 3; j++) {
        if (!stroke(j === 1 ? 1 : 0, power, 1.48)) continue
        for (let u = 0; u <= N; u++) {
          const t = u / N,
            angle = m.yaw + (m.index === 1 ? -1 : 1) * ((j * TAU) / 3 + (t - 0.5) * 2.16 + k * 1.82)
          const A = sin(angle),
            B = cos(angle)
          for (let v = 0; v <= S; v++) {
            const f = v / S,
              R =
                m.inner +
                (m.r - m.inner) *
                  (0.07 + 0.93 * k) *
                  (0.09 + 0.91 * f) *
                  (0.48 + 0.58 * Math.sqrt(sin(t * PI)))
            write(m.x + A * R, 0.24 + t * 1.08 + sin(angle * 2) * 0.32 + sin(PI * f) * 0.29, m.z + B * R)
          }
        }
      }
    }
  }
  function shaft(x, z, y, h, w, tone, opacity) {
    if (!stroke(tone, opacity, -4)) return
    for (let u = 0; u <= N; u++)
      for (let v = 0; v <= S; v++) {
        const t = u / N,
          ang = (TAU * v) / S,
          r = w * (1 - 0.66 * t)
        write(x * (1 - 0.39 * t) + r * sin(ang), y + h * t, z * (1 - 0.39 * t) + r * cos(ang))
      }
  }
  function waltz(a) {
    const p = a.marks[Math.min(6, a.fired)]
    if (!p) return
    const rise = smooth(p.start, p.start + 0.164, a.t)
    const end = 1 - smooth(p.time + 0.092, p.time + 0.88, a.t)
    // The pool of light stays at the locked destination, including handoffs.
    shaft(
      p.x,
      p.z,
      0.028,
      13.2,
      p.r * 0.81,
      2,
      rise * end * (0.139 + 0.119 * smooth(p.time - 0.59, p.time, a.t)),
    )
  }
  function ninth(a) {
    const t = a.t
    const u = smooth(0.49, 2.81, t) * (1 - smooth(21.43, 23.5, t))
    for (let j = 0; j < 2; j++) {
      const mark = a.marks[2 * j]
      if (
        mark &&
        t > mark.time &&
        (!j || Math.hypot(mark.x - a.marks[0].x, mark.z - a.marks[0].z) > 1.5)
      ) {
        shaft(mark.x, mark.z, 0.03, 7.74, 2.79, 2, u * (0.09 + 0.061 * smooth(16.99, 20, t)))
      }
    }
  }
  return (f, camera, reduced) => {
    const a = f.cast,
      p = f.current,
      l = a?.marks[a.fired - 1],
      age = l ? a.t - l.time : -1
    root.position.set(-f.ox, 0, -f.oz)
    silk.position.copy(root.position)
    start(f.clock, a)
    works.begin(reduced)
    actors(f, cord, camera, props, works)
    works.finish()
    curtain(f, reduced)
    tip.copy(boss.tip).sub(root.position)
    props.update(f, tip)
    spectacle.update(f, reduced)
    const holy = a?.id === 'sisters',
      march = a?.id === 'retainers'
    guard(f, reduced)
    phantom(f, reduced)
    if (holy && !rite) rite = sacrament(root, boss, cord, sister, pipe)
    rite?.(f, camera, holy, reduced)
    if (a?.id === 'sisters' && !blades) blades = duet(silk, pipe, boss, texture, cord)
    blades?.(f, reduced, camera)
    if (holy || march || a?.id === 'phantom') {
      ground(null, null, reduced)
      fade(null, null, reduced)
      burst(null, -1, false)
      finish()
      return
    }
    ground(a, p, reduced)
    fade(a, l, reduced)
    const big = l?.kind === 'chandelier'
    const metal = a?.id === 'tailor' || a?.id === 'trace' || a?.id === 'ninth'
    burst(metal || l?.kind === 'partner' ? null : l, age, big)
    if (age >= 0 && age < 0.37 && !l.canceled && !metal) {
      pipe.focusImpact(
        (big ? 0 : l.x) - f.ox,
        big ? 2.46 : 0.78,
        (big ? 0 : l.z) - f.oz,
        age,
        big ? 0.34 : 0.19,
        false,
      )
    }
    if (a) {
      if (p && !p.canceled && a.id === 'heir') {
        const grow = smooth(p.start, p.start + 0.27, a.t)
        cord(tip.x, tip.y, tip.z, p.x, 0.6, p.z, 0.019 * grow, 0)
      }
      if (a.id === 'ball') waltz(a)
      if (a.id === 'ninth') ninth(a)
      weave(a, l)
      weave(a, p)
    }
    finish()
  }
}
