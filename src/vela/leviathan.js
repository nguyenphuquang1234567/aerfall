import * as T from 'three'
import { V, rng } from '../mesh.js'
import { smooth, lerp } from '../combat.js'
import { star, surf } from './wake.js'
import { gold, navy, aqua, pearl, amber, hot, white } from './cloth.js'
const { sin, cos, PI, max } = Math
const tau = PI * 2

// Cetus is modelled swimming towards +Z. A travelling bending moment
// propagates from the spine to the flukes. Each pectoral has its own stroke.
const vertexShader = `
varying vec2 st;
varying vec3 nrm,eye;
varying float level;
uniform float clock;
void main(){
  float t=clock;
  vec3 p=position-vec3(.037,.047,0.);
  float ca=cos(.43),sa=sin(.43);
  mat2 bank=mat2(ca,sa,-sa,ca);
  p.xy=bank*p.xy;
  vec3 n=normal;n.xy=bank*n.xy;
  float k=clamp((.24-p.z)*1.42,0.,1.);
  float tail=sin(4.63*t-5.4*k);
  float wing=smoothstep(.067,.286,abs(p.x))*smoothstep(-.21,.08,p.z);
  float beat=sin(4.3*t-7.*abs(p.x));
  float twist=.23*wing*beat+.085*k*k*tail;
  p.y+=.174*k*k*tail+.086*wing*beat+.019*sin(p.z*6.+t*2.);
  p.x+=.066*k*k*cos(3.7*t-3.*k);
  n.z+=n.y*(.4*k*tail+twist);
  n.x-=n.y*beat*.27*sign(p.x)*wing;
  vec4 m=modelViewMatrix*vec4(p,1.);
  nrm=normalMatrix*n;
  level=(modelMatrix*vec4(p,1.)).y;
  st=uv;eye=-m.xyz;
  gl_Position=projectionMatrix*m;
}`
const fragmentShader = `
uniform sampler2D skin,sceneZ,atlas;
uniform vec2 size;
uniform float clock;
varying vec2 st;
varying vec3 nrm,eye;
varying float level;
void main(){
  float d=texture2D(sceneZ,gl_FragCoord.xy/size).r;
  float gap=10.8/max(.0001,180.-d*179.94)-eye.z;
  if(gap<.001 || level<.012)discard;
  vec3 n=normalize(nrm+vec3(.00001));
  vec3 v=normalize(eye+vec3(.00001));
  float rim=1.-abs(dot(n,v));
  vec3 skinColor=texture2D(skin,st).rgb;
  float gold=smoothstep(.22,.64,skinColor.r)*smoothstep(.02,.22,skinColor.r-skinColor.b);
  float light=dot(n,normalize(vec3(.48,.82,.23)));
  vec2 uv=eye.xy*.145+vec2(.07*clock,.16*clock)+n.xy*.051;
  float water=texture2D(atlas,uv).r;
  float caustic=exp(-abs(water-.51)*62.);
  vec3 col=skinColor*(.73+.41*smoothstep(-.42,.3,light)+.29*water);
  col+=vec3(.118,.65,.94)*(rim*rim*rim+.37*caustic)*.71;
  col+=gold*vec3(.63,.29,.03)*(.31+.69*smoothstep(.45,.71,water));
  col+=vec3(.29,.9,1.21)*(1.-smoothstep(.01,.29,min(gap,level)));
  float unspool=smoothstep(3.583,4.238,clock)*1.73;
  float edge=water+.046*level-unspool;
  if(edge<0.)discard;
  col+=vec3(2.46,1.62,.63)*(1.-smoothstep(.0,.087,edge))*step(.001,unspool);
  gl_FragColor=vec4(clamp(col,0.,5.),1.);
}`
const spiritVertex = `
#include <morphtarget_pars_vertex>
varying float z;
varying vec2 st;
void main(){
  vec3 transformed=position;
  #include <morphtarget_vertex>
  vec4 p=modelViewMatrix*vec4(transformed,1.);
  z=-p.z;st=uv;
  gl_Position=projectionMatrix*p;
}`
const spiritFragment = `
uniform sampler2D skin,sceneZ;
uniform vec2 size;
uniform float opacity;
varying float z;
varying vec2 st;
void main(){
  float d=texture2D(sceneZ,gl_FragCoord.xy/size).r;
  float gap=10.8/max(.0001,180.-d*179.94)-z;
  if(gap<0.)discard;
  vec3 c=texture2D(skin,st).rgb;
  c=c*vec3(1.42,1.23,1.36)+vec3(.027,.096,.167);
  gl_FragColor=vec4(c,opacity*smoothstep(.0,.12,gap));
}`
export function leviathan(root, pipe, bow, brass, sea) {
  const whale = bow.cetus.scene.getObjectByProperty('isMesh', true)
  const texture = whale.material.map
  const clock = { value: 0 },
    opacity = { value: 0 }
  const shared = { sceneZ: pipe.depth, size: pipe.size, clock }
  whale.material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { ...shared, skin: { value: texture }, atlas: { value: pipe.staffAtlas } },
  })
  whale.frustumCulled = false
  whale.name = 'Cetus'
  const arch = new T.Mesh(
    bow.body.geometry,
    new T.ShaderMaterial({
      vertexShader: spiritVertex,
      fragmentShader: spiritFragment,
      uniforms: { ...shared, opacity, skin: { value: bow.body.material.map } },
      transparent: true,
      depthWrite: true,
      side: T.DoubleSide,
      forceSinglePass: true,
    }),
  )
  arch.name = 'Vela • Firmament'
  arch.frustumCulled = false
  arch.renderOrder = 7
  const stage = new T.Group()
  stage.add(arch, whale)
  root.add(stage)
  const anchor = new V(),
    tip = new V(),
    waist = new V(),
    p = new V(),
    q = new V(),
    at = new V()
  const random = rng(21569)
  const spray = Array.from({ length: 68 }, () => ({
    x: random(),
    z: random(),
    y: random(),
    s: random(),
    lag: random() * 0.254,
  }))
  function bowOfHeaven(t, caught) {
    const tension = smooth(2.064, 3.074, t) * (1 - smooth(3.207, 3.285, t))
    const life = smooth(1.86, 2.54, t) * (1 - smooth(3.28, 3.663, t))
    arch.visible = life > 0.001
    if (!arch.visible) return
    const lock = caught ? smooth(caught, caught + 0.084, t) : 0
    const size = life * (7.77 + 1.268 * tension + 0.47 * lock)
    arch.scale.setScalar(size)
    arch.rotation.set(1.17 + 0.11 * tension, PI, PI * 0.5, 'YXZ')
    arch.position.set(0, 0.42, -0.34)
    arch.morphTargetInfluences[0] = tension
    arch.updateWorldMatrix(true, false)
    opacity.value = 0.91 * life
    for (let sign = -1; sign <= 1; sign += 2) {
      tip.set(0, sign * (0.8 - 0.044 * tension), -0.246 - 0.096 * tension).applyMatrix4(arch.matrixWorld)
      waist.copy(bow.nock)
      // Release runs from the hand out to both limb tips.
      waist.lerp(anchor, smooth(3.197, 3.34, t))
      brass.wire(waist, tip, 0.049, 0.033, navy, life)
      brass.wire(waist, tip, 0.024, 0.012, hot, life)
      star(brass, tip, 0.104, 0.62, life)
      if (lock) {
        at.lerpVectors(waist, tip, smooth(caught, caught + 0.264, t))
        star(brass, at, 0.19, 1.35, life * lock)
        brass.wire(waist, at, 0.049, 0.032, amber, life * lock)
      }
      for (let k = 0; k < 7; k++) {
        const u = (k + 0.5) / 7
        at.lerpVectors(tip, waist, u)
        at.y += 0.06 * sin(12 * u - 5 * t)
        p.copy(at)
        p.y -= 0.043
        q.copy(at)
        q.y += 0.073
        brass.point(p, q, 0.038, amber, hot, life)
      }
    }
  }
  // A school of chased metal fish traces the current. Each tail beats
  // around the tangent to its own streamline.
  function pilotFish(t) {
    const amount = smooth(0.84, 1.66, t) * (1 - smooth(3.025, 3.55, t))
    if (!amount) return
    for (let i = 0; i < 31; i++) {
      const f = spray[i]
      const u = (t * 0.27 + f.x) % 1
      const alpha = amount * smooth(0.0, 0.14, u) * (1 - smooth(0.82, 1, u))
      const z = -4.8 + 6 * f.z
      const x = 23 * u - 11.5,
        h = 2.28 + f.s * 5 + 1.28 * sin(4 * u + f.z)
      const l = 0.12 + 0.39 * f.y,
        y = 0.12 * l * sin(29 * t + 21 * f.x)
      at.set(x, h, z).applyQuaternion(stage.quaternion)
      p.set(x + l, h + 0.126 * l, z).applyQuaternion(stage.quaternion)
      q.set(x - 0.259 * l, h + 0.236 * l, z + y).applyQuaternion(stage.quaternion)
      brass.point(at, p, 0.127 * l, blueish, pearl, alpha)
      brass.vertex(at, hot, alpha)
      brass.vertex(q, gold, alpha)
      q.y -= l * 0.43
      brass.vertex(q, aqua, alpha)
    }
  }
  const blueish = [0.017, 0.37, 0.5]
  function spindrift(t, b) {
    const age = t - 3.66
    if (age < 0) return
    const rise = smooth(0, 0.256, age)
    const k = 1 - smooth(0.172, 1.15, age)
    if (!k) return
    for (let side = -1; side <= 1; side += 2) {
      // Each bow wave peels off its own side. Keep the channel between them open.
      const out = side * (0.67 + rise * 2.24 + age * 1.46)
      at.set(cos(b) * out - sin(b) * 1.26, 0, -sin(b) * out - cos(b) * 1.26)
      surf(sea, at, b + side * 1.21, t, 4.3 + rise * 2.37, 1.4 + age * 2.2, (0.31 + rise * 4.84) * k, k)
    }
    for (let i = 0; i < spray.length; i++) {
      const f = spray[i]
      const u = max(0, age - f.lag * 0.48)
      if (!u) continue
      const a = b + f.x * tau
      const r = (4 + f.s * 11) * u
      const y = 1 + (5 + f.y * 11) * u - 16 * u * u
      if (y < 0) continue
      const scale = k * (0.069 + 0.14 * f.s)
      p.set(sin(a) * r, y, cos(a) * r)
      q.set(p.x + sin(a) * scale, p.y + (1.63 - 4 * u) * scale, p.z + cos(a) * scale)
      if (i % 9 === 0) star(brass, p, scale * 0.43, scale * 2.4, k)
      else brass.point(p, q, 0.39 * scale, i % 3 ? aqua : amber, i % 3 ? white : hot, k)
    }
  }
  return {
    warm() {
      stage.visible = arch.visible = whale.visible = true
    },
    hide() {
      stage.visible = false
    },
    dispose() {
      arch.material.dispose()
      whale.material.dispose()
      whale.geometry.dispose()
      texture.dispose()
      stage.removeFromParent()
    },
    update(g) {
      const a = g.action,
        t = a.t,
        b = a.bearing
      clock.value = t
      anchor.set(0, 1.18, 0)
      if (t < 1.19) {
        const w = smooth(0.125, 1.121, t)
        star(brass, bow.nock, 0.007 + 0.008 * w, 0.098 * w, w)
        star(brass, bow.rest, 0.016 * w, 0.141 * w, w, aqua)
        // A single gold thread foreshadows the distant draw.
        brass.wire(bow.nock, bow.rest, 0.001, 0.003, gold, w * 0.76)
        // Draw an inverted tide upwards into the nocking point.
        for (let i = 0; i < 13; i++) {
          const f = spray[i],
            u = (f.x + t * 0.98) % 1,
            scale = (1 - u) * w
          p.copy(bow.nock)
          p.y -= scale * f.y * 1.38
          p.x += cos(f.z * tau) * scale * 0.8
          p.z += sin(f.z * tau) * scale * 0.8
          q.copy(p).lerp(bow.nock, 0.163)
          brass.point(p, q, 0.018 * scale, aqua, white, sin(PI * u) * w)
        }
        return
      }
      stage.visible = true
      stage.rotation.y = b
      stage.updateWorldMatrix(true, false)
      whale.visible = t < 4.228
      const climb = smooth(1.16, 2.72, t),
        bank = smooth(2.24, 3.178, t),
        dive = smooth(3.201, 3.764, t)
      const length = 13.49 + 1.22 * bank
      whale.scale.setScalar(length)
      const yaw = 1.24 + 0.51 * climb - 0.83 * bank
      const pitch = -0.52 + 0.51 * climb + 0.29 * bank + 1.134 * dive
      whale.rotation.set(pitch, yaw, -0.24 - 0.36 * climb + 0.19 * bank + 0.49 * dive, 'YXZ')
      // Bring the snout to the target at the strike. The fluke carries
      // through and dissolves last, behind the two walls of spray.
      const shift = smooth(3.12, 3.66, t)
      const nose = length * 0.477
      whale.position.set(
        lerp(-10.3 + 11.41 * climb, -sin(yaw) * cos(pitch) * nose, shift),
        lerp(-0.92 + 7.63 * climb, 1.34 + sin(pitch) * nose, shift) +
          2.11 * sin(PI * shift) -
          10.5 * smooth(3.655, 4.28, t),
        lerp(-3.35 + 0.67 * climb, -cos(yaw) * cos(pitch) * nose, shift),
      )
      bowOfHeaven(t, a.caught)
      pilotFish(t)
      if (t < 2.83) {
        const breach = smooth(1.19, 1.466, t) * (1 - smooth(1.616, 2.835, t))
        at.set(-4.6, 0, -2.3).applyQuaternion(stage.quaternion)
        surf(sea, at, b - PI * 0.5, t, 10, 2.48, 3.71 * breach, breach)
      }
      // The two halves of the waterline retract to a silent seam before
      // the dive, then separate down the length of the arena.
      const wind = smooth(2.56, 3.183, t) * (1 - smooth(3.234, 3.68, t))
      if (wind) {
        at.set(0, 0.028, 0)
        surf(sea, at, b, t, 10.6, 4.85 - 4.31 * wind, wind * 0.8, wind)
      }
      spindrift(t, b)
    },
  }
}
