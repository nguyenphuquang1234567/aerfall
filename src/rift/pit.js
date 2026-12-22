import { leaves } from './manuscript'
import * as T from 'three'
import { V } from '../mesh'
import { lerp, smooth } from '../combat'
import { orchestra } from './players'
import { pickup } from './lastBow'
const { sin, cos, exp, abs, min } = Math

// The opera's reflection now sits overhead. Evaluate the same field along
// the reflected ray in the water and the view ray in the sky.
export const vault = `
 uniform float submerged, cueTime;
 uniform sampler2D cloth;
 vec3 deepSea(vec3 d,vec3 base){
   if(submerged<=.001) return base;
   float h=max(.0,d.y);
   float t=cueTime;
   vec2 ceiling=d.xz/max(.085,h+.12);
   vec2 proj=vec2(atan(d.x,-d.z+.0001),h);
   float warp=texture2D(cloth,ceiling*.036+vec2(t*.012,0.)).r;
   float facet=texture2D(cloth,ceiling*.114+vec2(warp*.13,t*.029)).a;
   vec2 skew=vec2(proj.x-h*.31+.019*warp,h);
   vec2 shafts=texture2D(cloth,skew*vec2(1.26,.068)+t*.009).ra;
   float drift=texture2D(cloth,skew*vec2(.28,.038)-t*.013).r;
   float ray=smoothstep(.16,.96,shafts.r)*(.3+.23*shafts.g+.66*drift);
   float light=smoothstep(-.03,.75,d.y);
   vec3 sea=mix(vec3(.002,.009,.037),vec3(.009,.13,.207),light);
   sea+=vec3(.016,.094,.133)*exp(-abs(.074-h)*14.);
   sea+=vec3(.058,.44,.53)*ray*(.29+.71*light);
   sea+=vec3(.09,.36,.41)*light*(warp*.53+smoothstep(.71,.98,facet)*.47);
   return mix(base,sea,submerged);
 }
`

// The pickup is non-interactive. As soon as controls return, share yaw
// with input, regardless of which bearing the players were summoned on.
const pos = new V(),
  aim = new V(),
  rotation = new T.Quaternion()
export function bowCamera(g, c, cam) {
  const a = g.field.cast,
    t = a.t,
    narrow = c.aspect < 1,
    reduced = cam.reduced
  const still = t >= 7.405 && t < 7.5
  pos.copy(c.position)
  rotation.copy(c.quaternion)
  const first = c.fov
  let w = 1
  if (t < pickup && !reduced) {
    const close = t < 1.02
    const u = close ? smooth(-0.36, 1.21, t) : smooth(0.92, 2.72, t)
    const y = a.yaw + (close ? 0.416 - 0.601 * u : -0.314 + 0.416 * u)
    const r = close ? 1.62 - 0.57 * u : 3.57 + 2.49 * u
    c.position.set(sin(y) * r, close ? 1.514 + 0.209 * u : 0.481 + 0.59 * u, cos(y) * r)
    c.lookAt(aim.set(0, close ? 1.5 + 0.188 * u : 1.49 + 0.73 * u, 0))
    c.rotateZ(close ? -0.048 + 0.073 * u : 0.038 - 0.061 * u)
    c.fov = close ? (narrow ? 44 : 33) : narrow ? 72 : 49 + 3 * u
  } else if (g.field.curtainCall && !reduced) {
    const u = smooth(7.58, 9.46, t)
    const y = a.yaw + 0.53 - 0.76 * u
    const r = (narrow ? 4.14 : 3.19) + u * 0.61
    c.position.set(sin(y) * r, 0.68 + 0.38 * u, cos(y) * r)
    c.lookAt(aim.set(0, 1.02 + u * 0.22, 0.04))
    c.rotateZ(-0.029 + 0.044 * u)
    c.fov = narrow ? 52 : 41
  } else {
    const d = still ? -0.095 : t - a.beats[2]
    const rise = smooth(5.58, 7.4, t) - smooth(7.64, 8.49, t)
    const strike = d < 0 || reduced ? 0 : exp(-d * 6)
    const x = g.x * 0.64,
      z = g.z * 0.64
    const reach = narrow ? 14.61 : 12.51
    const height = (narrow ? 10.16 : 7.12) - rise * 0.29 + strike * 0.69
    c.position.set(x + sin(cam.yaw) * reach, height, z + cos(cam.yaw) * reach)
    c.lookAt(aim.set(x, narrow ? 1.34 : 2.05 + rise * 0.48, z))
    c.fov = (narrow ? 76 : 61) + rise * 2 + strike * 4
    w = (reduced ? smooth(0, 1.4, t) : 1) * (1 - smooth(8.02, a.length, t))
  }
  c.position.lerp(pos, 1 - w)
  c.quaternion.slerp(rotation, 1 - w)
  c.fov = lerp(first, c.fov, w)
  c.updateProjectionMatrix()
  c.updateMatrixWorld()
}
const warm = [1, 0.382, 0.115]
export function pit(scene, effects, pipe, fx) {
  const group = new T.Scene()
  scene.add(group)
  const uniforms = { time: { value: 0 }, cloth: fx.cloth, paper: fx.paper }
  const strings = orchestra(group, uniforms, pipe.touch)
  const pages = leaves(effects, pipe, uniforms)
  // Reflect only the opaque desks at low resolution. The water surface and
  // depth-reading papers are outside this subscene. Mobile uses sky glints.
  const reflection = pipe.touch ? null : new T.WebGLRenderTarget(512, 288)
  const mirror = new T.PerspectiveCamera(),
    direction = new V()
  if (reflection)
    pipe.beforeOpaque = (renderer, camera) => {
      if (!group.visible) return
      mirror.projectionMatrix.copy(camera.projectionMatrix)
      mirror.position.copy(camera.position)
      mirror.position.y *= -1
      mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
      mirror.up.x *= -1
      mirror.up.z *= -1
      camera.getWorldDirection(direction)
      direction.y *= -1
      mirror.lookAt(direction.add(mirror.position))
      mirror.updateMatrixWorld()
      renderer.setRenderTarget(reflection)
      renderer.clear()
      renderer.render(group, mirror)
    }
  function evaluateAt(f, ilyra, cam) {
    const a = f.cast ?? f.lastStroke,
      salute = f.curtainCall && !cam.reduced
    pages.evaluateAt(a, ilyra, cam, salute)
    group.visible = a?.id === 'lastBow'
    if (!group.visible) return
    const t = a.t
    group.rotation.y = a.yaw
    uniforms.time.value = t
    strings.evaluateAt(
      t,
      a.beats,
      (t < pickup && !cam.reduced) || salute ? 0 : cam.yaw - a.yaw,
      f.lastStroke ? f.result : 0,
    )
    // The lacquer warms only when the two closed fans meet. Keep the
    // floor markings and Liora legible under the suspended note.
    const cue = smooth(5.81, 6.89, t) - smooth(7.19, 7.45, t)
    if (cue > 0) fx.light(0, 3.27, 0.7, 5.24 * cue, warm)
    const impulse = smooth(0.06, 0.72, t) - smooth(1.26, 2.34, t)
    const p = ilyra.limbs[1].fan.socket
    if (impulse > 0) fx.light(p.x, p.y, p.z, impulse * 1.22, warm)
    for (let i = 0; i < 3; i++) {
      const age = t - a.beats[i]
      if (age < -0.12 || age > 0.6) continue
      const spot = a.spots[min(1, i)]
      if (!spot) continue
      pipe.focusImpact(spot.x - a.x, 0.41, spot.z - a.z, age, i === 2 ? 0.92 : 0.59, false)
      fx.light(0, 2, 1, (i === 2 ? 18 : 8) * exp(-abs(age) * 7), warm)
    }
  }
  function dispose() {
    pipe.beforeOpaque = null
    reflection?.dispose()
    pages.dispose()
    strings.dispose()
    group.removeFromParent()
  }
  return { evaluateAt, dispose, reflection }
}
