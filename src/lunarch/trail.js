import { Vector3 as V, Vector2, BufferAttribute, DynamicDrawUsage } from 'three'
import { smooth as S, clamp } from '../combat.js'
import { plumage } from './pinions.js'
import { splinters, grid, history, wash } from './sumi.js'

const { min, max, sin, cos } = Math

// Rush brush and Gravity Waltz both sample the steel. Only the cross-section
// faces the eye. A swing passing through the lens can't grow into a fan.
const wireVertex = /* glsl */ `
attribute vec3 tangent;
uniform float gauge;
varying vec3 posVS;
varying vec2 st;
void main(){
  st=uv;
  posVS=(modelViewMatrix*vec4(position,1.)).xyz;
  vec3 delta=mat3(modelViewMatrix)*tangent;
  vec2 horizontal=delta.xy*posVS.z-delta.z*posVS.xy;
  vec2 across=vec2(-horizontal.y,horizontal.x)/max(.00001,length(horizontal));
  float taper=(1.-uv.x)*(.48+.52*smoothstep(.0,.16,uv.x));
  posVS.xy+=across*((2.*uv.y-1.)*gauge*taper);
  gl_Position=projectionMatrix*vec4(posVS,1.);
}`
const wire = /* glsl */ `
uniform float weight;
uniform vec2 brush;
uniform vec3 heroView;
varying vec3 posVS;
void main(){
  float u=st.x,v=st.y*2.-1.;
  if(brush.x>0.){
    // Pigment separates into wet and dry bristles along the actual edge
    // history. Keep the leading edge exactly on the weapon at u=0.
    vec2 p=vec2(u*.51-.94*brush.y,v*.41+.19*brush.x);
    float wet=texture2D(atlas,p).g;
    float dry=texture2D(atlas,p*vec2(1.29,2.66)).g;
    float x=v+.18*(wet-.5)+.17*sin(6.1*u)*brush.x;
    float d=abs(x)+.54*(.55-dry)+.37*u;
    float paper=1.-smoothstep(.74,.87,d);
    float spine=line(x+.09,.053+.096*(1.-u))*smoothstep(.08,.41,dry);
    float gilded=line(x-.53-.29*u,.031)*smoothstep(.28,.66,wet);
    float ink=smoothstep(.11,.76,.88-d+.46*(wet-.45));
    vec3 c=mix(vec3(.007,.001,.014),vec3(1.37,.003,.031),ink);
    c+=vec3(.82,.052,.036)*line(d-.43,.047)*wet;
    c+=vec3(3.74,1.91,.66)*(spine+.77*gilded)*(1.-u*u);
    vec2 dp=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
    float cover=(1.-smoothstep(.135,.72,length(dp*vec2(1.,.54))))*smoothstep(-.014,.51,posVS.z-heroView.z);
    float a=max(gilded,paper)*(1.-smoothstep(.36,.99,u))*smoothstep(1.4,3.24,-posVS.z);
    paint(c,weight*a*(1.-.84*cover),.087);
    return;
  }
  float notch=.57-.46*u;
  float edge=line(v-.16,notch);
  float inner=line(v-.23,.073+.085*(1.-u));
  float gold=line(v+.69,.051)*smoothstep(.04,.23,u)*(1.-smoothstep(.33,.76,u));
  float silver=(1.-smoothstep(.04,.51,u))*inner;
  vec3 col=mix(vec3(.022,.002,.022),vec3(1.39,.003,.028),edge);
  col=mix(col,vec3(3.94,2.56,1.47),max(gold,silver));
  col+=vec3(.94,.068,.023)*inner;
  float fade=(1.-smoothstep(.29,1.,u))*(1.-smoothstep(.75,1.,abs(v)));
  vec2 delta=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float overlap=1.-smoothstep(.16,.65,length(delta*vec2(1.,.61)));
  float clear=1.-.86*overlap*smoothstep(-.06,.26,posVS.z-heroView.z);
  paint(col,weight*fade*clear,.046);
}`

export function bladeTrail(group, pipe, atlas, side) {
  const n = pipe.touch ? 22 : 40
  const { geo, pos } = grid(n, 1)
  const tangent = new BufferAttribute(new Float32Array(pos.count * 3), 3).setUsage(DynamicDrawUsage)
  geo.setAttribute('tangent', tangent)
  const brush = { value: new Vector2() },
    weight = { value: 0 },
    gauge = { value: 0 }
  const line = wash(
    group,
    pipe,
    atlas,
    'Gravity Waltz • dive edge ' + side,
    5,
    geo,
    wire,
    { weight, gauge, brush },
    wireVertex,
  )
  const count = pipe.touch ? 7 : 11
  const chips = splinters(group, pipe, atlas, 'Gravity Waltz • slivers ' + side, count)
  const fan = plumage(group, pipe, atlas, side)
  const edge = history(96)
  const head = new V(),
    origin = new V(),
    p = new V(),
    q = new V(),
    dir = new V(),
    axis = new V(),
    toss = new V()
  let last
  function reset() {
    edge.reset()
    fan.clear()
    line.visible = false
    chips.clear()
    last = undefined
  }
  return {
    reset,
    draw(g, blade, intensity, life, width, detached, token, ink = false) {
      if (last !== token || intensity <= 0.006) reset()
      if (intensity <= 0.006) return
      last = token
      const f = g.field,
        now = g.time
      origin.set(f?.ox || 0, f?.oy || 0, f?.oz || 0)
      head.copy(blade.edge).lerp(blade.mesh.position, detached).add(origin)
      fan.clear()
      chips.clear()
      line.visible = false
      const recorded = edge.push(now, head)
      if (!ink && g.action?.id !== 'f' && g.action?.id !== 'dive') {
        fan.sweep(edge, now, recorded, origin, life, intensity, width, g.action?.id === 'e')
        return
      }
      const span = min(recorded, life)
      if (!span) return
      let length = 0
      for (let i = 0; i <= n; i++) {
        edge.at(now - (span * i) / n, p).sub(origin)
        if (i > 0) length += p.distanceTo(q)
        q.copy(p)
        pos.setXYZ(2 * i, p.x, p.y, p.z)
        pos.setXYZ(2 * i + 1, p.x, p.y, p.z)
      }
      if (length < 0.025) return
      for (let i = 0; i <= n; i++) {
        dir.fromBufferAttribute(pos, 2 * max(0, i - 1)).sub(p.fromBufferAttribute(pos, 2 * min(n, i + 1)))
        tangent.setXYZ(2 * i, dir.x, dir.y, dir.z)
        tangent.setXYZ(2 * i + 1, dir.x, dir.y, dir.z)
      }
      pos.needsUpdate = tangent.needsUpdate = true
      line.visible = true
      weight.value = intensity * S(0.025, 0.3, length)
      const force = clamp(length / (span * 20))
      brush.value.set(ink ? 1 + side : 0, now)
      gauge.value =
        (ink ? 0.067 + 0.143 * force : 0.054 + 0.082 * force) * width * (pipe.reduced ? 0.78 : 1)
      if (ink) return
      if (intensity < 0.22 || pipe.reduced || recorded < 0.018) return
      // Quantise births, not motion. Each sliver peels off at a fixed
      // historic point and carries that point's velocity into free space.
      const duration = life * 1.67,
        period = duration / count
      const tick = Math.floor(now / period)
      for (let i = 0; i < count; i++) {
        const at = (tick - i) * period,
          age = now - at,
          u = age / duration
        if (age + 0.009 > recorded) break
        const k = (tick - i) * 2.39996 + side * 1.4
        edge.at(at, p)
        edge.at(at - 0.009, q)
        dir.subVectors(p, q)
        const speed = clamp(dir.length() / 0.25)
        if (speed < 0.22) continue
        dir.normalize()
        toss.set(cos(k), sin(k * 1.7), sin(k)).normalize()
        axis.crossVectors(dir, toss).normalize()
        toss.crossVectors(axis, dir)
        const size = width * speed * (0.68 + 0.32 * cos(3 * k))
        const drift = size * u
        p.sub(origin)
          .addScaledVector(toss, drift * 0.61)
          .addScaledVector(dir, drift * 0.35)
        p.y += drift * (0.26 - 0.44 * u)
        q.copy(p)
          .addScaledVector(dir, -size * (0.49 - 0.34 * u))
          .addScaledVector(toss, 0.17 * drift)
        axis.applyAxisAngle(dir, 4 * u).multiplyScalar(size * (0.063 - 0.042 * u))
        chips.add(p, q, axis, 1.7, 0.62 * (1 - u), intensity * (1 - S(0.38, 1, u)) * S(0, 0.085, u))
      }
      chips.draw()
    },
  }
}
