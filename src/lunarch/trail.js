import { Vector3 as V, BufferAttribute, DynamicDrawUsage } from 'three'
import { smooth as S, clamp } from '../combat.js'
import { splinters, grid, history, wash } from './sumi.js'

const { min, max, sin, cos } = Math

// Only on the F launch and plunge. The line is centred on the actual edge. Only the tiny cross-section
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
uniform vec3 heroView;
varying vec3 posVS;
void main(){
  float u=st.x,v=st.y*2.-1.;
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
  const weight = { value: 0 },
    gauge = { value: 0 }
  const line = wash(
    group,
    pipe,
    atlas,
    'Gravity Waltz • dive edge ' + side,
    5,
    geo,
    wire,
    { weight, gauge },
    wireVertex,
  )
  const count = pipe.touch ? 7 : 11
  const layers = pipe.touch ? 29 : 57
  const chips = splinters(group, pipe, atlas, 'Lunar • spall ' + side, 2 * layers + 16)
  const edge = history(96),
    tip = history(96),
    heel = history(96)
  const tracks = [edge, tip, heel]
  const head = new V(),
    origin = new V(),
    p = new V(),
    q = new V(),
    dir = new V(),
    axis = new V(),
    toss = new V()
  const eye = new V(),
    lateral = new V(),
    flank = new V(),
    end = new V()
  // The leading tooth, belly and heel all move at different speeds.
  // Give each its own short metallic reflection and leave air between
  // them. All three follow the forging, including during a handoff.
  function fracture(now, recorded, life, intensity, width) {
    if (pipe.staffAxes) eye.setFromMatrixColumn(pipe.staffAxes, 2)
    else eye.set(0, 0, 1)
    for (let i = 0; i < 3; i++) {
      const track = tracks[i]
      track.at(now, p).sub(origin)
      track.at(now - min(recorded, life * (i === 0 ? 0.35 : 0.19)), q).sub(origin)
      dir.subVectors(p, q)
      const force = S(0.044, 0.44, dir.length())
      if (force <= 0) continue
      dir.normalize()
      lateral.crossVectors(eye, dir).normalize()
      axis.copy(lateral).multiplyScalar((i === 0 ? 0.084 : 0.029) * width)
      chips.add(q, p, axis, i === 1 ? -0.88 : 0.75, 1.23, force * intensity)
      if (i) continue
      // Separate chisel cuts, each with a dark back and one silver facet.
      // Leave progressively larger breaks as they cool away from the edge.
      for (let j = 0; j < 6; j++) {
        const u = j / 6,
          back = sin(j * 13.34 + side)
        const start = life * (0.15 + 0.77 * u)
        if (start >= recorded) break
        edge.at(now - start, p).sub(origin)
        edge.at(now - min(recorded, start + life * (0.22 - 0.13 * u)), q).sub(origin)
        dir.subVectors(p, q)
        const size = width * S(0.025, 0.34, dir.length()) * (1 - u * 0.69)
        axis
          .crossVectors(eye, dir)
          .normalize()
          .multiplyScalar(size * (0.093 + 0.043 * back))
        p.addScaledVector(axis, 0.92 * back)
        q.addScaledVector(axis, back * (1.61 + u))
        chips.add(q, p, axis, -back, 0.42 - 0.81 * u, intensity * (1 - u * u))
        axis.multiplyScalar(0.19)
        p.addScaledVector(axis, -4.31)
        q.addScaledVector(axis, -6.7)
        chips.add(q, p, axis, 0.37, 1.01 - 0.74 * u, intensity * (1 - u))
      }
    }
    // Fixed birth times keep a chip tied to the same place on the
    // original path during hitstop, slow motion and different refresh rates.
    const duration = life * (pipe.reduced ? 0.84 : 1.43)
    const amount = pipe.reduced ? 12 : layers,
      period = duration / amount
    const tick = Math.floor(now / period)
    for (let i = 0; i < amount; i++) {
      const id = tick - i,
        at = id * period,
        age = now - at,
        u = age / duration
      if (age + 0.008 > recorded) break
      const k = id * 2.399963 + side * 2.61
      const track = id % 5 === 1 ? tip : id % 5 === 3 ? heel : edge
      track.at(at, p)
      track.at(at - 0.008, q)
      dir.subVectors(p, q)
      const speed = clamp(dir.length() / 0.158)
      if (speed < 0.2) continue
      dir.normalize()
      lateral.crossVectors(eye, dir).normalize()
      flank.crossVectors(dir, lateral)
      const shard = 0.5 + 0.5 * sin(k * 3.07)
      const drift = (0.031 + 0.37 * u) * width * speed
      const roll = sin(k * 1.61)
      p.sub(origin)
        .addScaledVector(lateral, drift * roll)
        .addScaledVector(flank, drift * cos(k))
        .addScaledVector(dir, 0.53 * drift)
      p.y += drift * (0.34 - 0.67 * u)
      const size = width * speed * (0.29 + 0.41 * shard) * (1 - 0.72 * u)
      const fade = S(0.0, 0.056, u) * (1 - S(0.39, 0.99, u)) * intensity
      q.copy(p)
        .addScaledVector(dir, -size * (0.31 + 0.44 * shard))
        .addScaledVector(lateral, size * roll * (0.13 + 0.36 * u))
      axis
        .copy(lateral)
        .applyAxisAngle(dir, roll * (0.67 + 4 * u))
        .multiplyScalar(size * (0.017 + 0.038 * shard))
      // Larger lacquer facets separate first. Their dark backs turn
      // through the light while the smallest filings stay incandescent.
      const heat = shard > 0.68 ? 0.14 - 0.74 * u : 1.68 - 1.23 * u
      chips.add(q, p, axis, 1.02 * roll, heat, fade)
      if (shard > 0.53 && !pipe.reduced) {
        end
          .copy(p)
          .addScaledVector(lateral, drift * 1.09 * roll)
          .addScaledVector(dir, 0.38 * size)
        q.copy(end).addScaledVector(dir, -0.31 * size)
        axis.copy(lateral).multiplyScalar(0.021 * size)
        chips.add(q, end, axis, 0, 1.5 - u, fade)
      }
    }
    chips.draw()
  }
  let last
  function reset() {
    for (const track of tracks) track.reset()
    line.visible = false
    chips.clear()
    last = undefined
  }
  return {
    reset,
    draw(g, blade, intensity, life, width, detached, token) {
      if (last !== token || intensity <= 0.006) reset()
      if (intensity <= 0.006) return
      last = token
      const f = g.field,
        now = g.time
      origin.set(f?.ox || 0, f?.oy || 0, f?.oz || 0)
      head.copy(blade.edge).lerp(blade.mesh.position, detached).add(origin)
      chips.clear()
      line.visible = false
      const recorded = edge.push(now, head)
      if (g.action?.id !== 'f' && g.action?.id !== 'dive') {
        const span = min(
          recorded,
          tip.push(now, p.copy(blade.tip).add(origin)),
          heel.push(now, p.copy(blade.tail).add(origin)),
        )
        if (span > 0) fracture(now, span, life, intensity, width)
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
      gauge.value = (0.054 + 0.082 * force) * width * (pipe.reduced ? 0.78 : 1)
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
