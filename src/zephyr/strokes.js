// A reflection is a single cut through the tip at release. Signed travel
// along the tangent is monotone. The bend is perpendicular to it so neither
// end can curl back around the blade, even on a very short return stroke.
import { V } from '../mesh.js'
import { s, zephyr } from './moves.js'

const { min, max, sin, cos, PI } = Math
// Hit index, lifespan, width, amber, angle in the opening view, reach on
// either side of the tip, bow, depth slope and bank (distances in m).
const moves = {
  a: [[0, 16, 0.61, 0.12, 22, 3.98, 2.93, 0.38, -0.28, -0.39]],
  b: [
    [0, 22, 0.66, 0.29, -33, 3.67, 2.58, 0.52, 0.27, -0.88],
    [1, 16, 0.57, 0.09, 32, 3.67, 2.76, 0.62, -0.31, -0.87],
  ],
  c: [[2, 18, 0.78, 0.14, -60, 4.25, 1.62, -0.68, 0.28, -0.35]],
  q: [[2, 17, 0.71, 0.38, 202, 3.4, 4.26, -0.43, 0.4, -0.74]],
  e: [
    [0, 17, 0.83, 0.12, 131, 2.36, 4.22, -0.74, -0.47, -0.57],
    [1, 18, 0.73, 0.73, -34, 4.07, 2.86, 0.87, 0.28, -0.99],
    [2, 16, 0.75, 0.16, 27, 3.3, 3.42, 0.64, -0.27, -1.12],
    [6, 8, 0.36, 0.18, -59, 2.79, 1.06, -0.56, 0.25, -0.38],
  ],
  f: [
    [0, 17, 0.68, 0.63, -24, 2.63, 3.88, 0.49, -0.32, -0.47],
    [1, 15, 0.52, 0.16, 202, 2.23, 3.98, -0.76, 0.39, -0.96],
    [2, 21, 0.83, 0.16, -6, 4.75, 3.12, 0.43, -0.14, -2.55],
    [3, 21, 0.83, 0.58, 167, 2.84, 4.42, -0.54, 0.13, -2.42],
    [8, 14, 0.62, 0.12, -71, 4.64, 1.14, -0.54, 0.11, -0.53],
    [9, 16, 0.64, 0.77, 39, 2.72, 3.53, 0.51, -0.39, -0.91],
  ],
}

// Both the sweep under the hand and its reflection leave on the same
// contact. The dodge and the ultimate only use the sweep.
const frame = (t) => Math.round(t * 60)
export const cutFrames = { dash: [11], r: zephyr.r.hit.map(frame) }
for (const [id, rows] of Object.entries(moves)) {
  cutFrames[id] = rows.map(([i]) => frame(zephyr[id].hit[i]))
}

// Closed cross-section, v = 0 on the cutting edge. The white face exists
// for only a few frames. Its blue shadow outlives it on the struck plane.
export const nacre = /*glsl*/ `
uniform vec3 heroView;
varying vec3 posVS;
varying vec4 type;
void main(){
  float u=st.x, v=st.y;
  float flash=type.x, amber=type.y, life=type.z, age=type.w;
  float flank=abs(v);
  float impact=.52+.19*age;
  float crest=max(0.,1.-abs(u-impact)*2.49);
  float point=crest*crest;
  float pulse=exp(-66.*(u-.46-.36*age)*(u-.46-.36*age));
  // The outside is one unbroken honed edge. The inside shears away
  // in two unequal triangular chips, then disappears into the afterimage.
  float face=.012+flash*(.031+.23*crest)+.038*point;
  float bevel=v+.57*face;
  float cut=1.-smoothstep(-.016,.019,abs(bevel)-.66*face);
  float blade=line(v,.009+.033*flash*point+.013*crest);
  float shade=exp(-abs(v-.047)*16.);
  float light=exp(-flank*(11.3-4.6*flash));
  float aura=exp(-flank*3.8)*(1.-smoothstep(.63,.98,flank));
  float shard=abs(u-.33-.13*age)*2.9+.03;
  float lip=-v-.061-.43*shard;
  float split=line(lip,.008+.068*max(0.,1.-shard*1.75))*(1.-smoothstep(.33,.77,shard));
  float nick=abs(u-.69-.13*age)*5.8;
  split+=line(v+.13+.13*nick,.047*max(.0,1.-nick))*(1.-smoothstep(.32,.94,nick));
  float warm=(1.-smoothstep(.13,.42,u))*(.74+.26*amber);
  warm+=amber*smoothstep(.77,.99,u)*.94;
  float cool=smoothstep(.23,.71,age);
  vec3 cobalt=vec3(.003,.038,.87);
  vec3 teal=mix(vec3(.001,.24,2.21),vec3(.0,1.22,2.23),crest);
  vec3 edge=mix(teal,vec3(2.53,.99,.12),warm);
  vec3 white=mix(vec3(2.49,4.59,4.94),vec3(4.46,2.91,.93),warm);
  vec3 col=mix(cobalt,edge,.26+.74*light)*(.19+.42*crest+.27*flash);
  col+=edge*(.47*light+.58*split+.53*pulse*aura+.73*cut);
  col=mix(col,vec3(.003,.019,.137),.94*shade*(1.-.67*flash));
  col+=white*(blade*(.67+.41*point)+cut*(.015+.107*flash)+.18*split*flash);
  col=mix(col,vec3(.002,.035,.43)+edge*.28*blade,.84*cool);
  float alpha=max(blade,cut*(.38+.62*flash))+(.46*light+.3*aura)*(.29+flash+.26*crest);
  alpha+=.89*split*(1.-smoothstep(.12,.49,age))+.55*shade*(1.-flash);
  alpha*=smoothstep(.002,.067,u)*(1.-smoothstep(.935,1.,u));
  vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float cover=1.-.87*(1.-smoothstep(.17,.64,length(gap*vec2(1.,.58))))*smoothstep(-.13,.21,posVS.z-heroView.z);
  paint(col,clamp(alpha,0.,1.)*life*cover,.043);
}`

export function strokes(edge, art, camera, up, target, star, flecks, seed, mobile) {
  const across = new V(),
    out = new V(),
    tangent = new V(),
    normal = new V()
  const point = new V(),
    flight = new V(),
    origin = new V(),
    contact = new V()
  const axes = Array.from({ length: edge.n + 1 }, () => new V())
  const anchors = Array.from(
    { length: Math.max(...Object.values(moves).map((m) => m.length)) },
    () => new V(),
  )
  const parked = new Uint8Array(anchors.length)

  function open() {
    camera.getWorldDirection(out).setY(0).normalize().negate()
    if (out.lengthSq() < 0.01) out.set(0, 0, 1)
    across.crossVectors(up, out)
    parked.fill(0)
  }

  function stroke(a, f, data, index) {
    const [hit, duration, width, amber, degrees, back, reach, bow, slope, bank] = data
    const mark = cutFrames[a.id][index]
    const d = f - mark
    if (d <= -3 || d >= duration) return
    if (!parked[index]) {
      art.tipAt(min(mark, f) / 60, anchors[index])
      if (d >= 0) parked[index] = 1
    }
    // Let the reflected image reach the near surface of the enemy
    // after separation. A missed swing continues from the actual tip.
    origin.copy(anchors[index])
    if (a.confirmed & (1 << hit) && d > 0) {
      contact.copy(target).addScaledVector(out, 0.53)
      origin.lerp(contact, 0.83 * s(0, 3.5, d))
    }
    const angle = (degrees * PI) / 180
    const x = cos(angle),
      y = sin(angle)
    tangent.copy(across).multiplyScalar(x).addScaledVector(up, y).addScaledVector(out, slope)
    normal.copy(up).multiplyScalar(x).addScaledVector(across, -y)
    const draw = s(-3, 0.39, d)
    const age = max(0, d / duration)
    const advance = 1 - (1 - s(0, 3.87, d)) ** 3
    const flash = draw * (1 - s(0.86, 4.65, d))
    const strength = draw * (1 - s(0.36, 1, age))
    const start = -back * (0.11 + 0.89 * draw) * (1 - 0.84 * s(0.27, 1, age))
    const length = reach * advance - start
    for (let j = 0; j <= edge.n; j++) {
      const u = j / edge.n
      const dist = j === edge.n ? reach * advance : start + u * length
      const k = dist / (dist < 0 ? back : reach)
      edge.points[j]
        .copy(origin)
        .addScaledVector(tangent, dist)
        .addScaledVector(normal, bow * k * k)
        .addScaledVector(out, bank * k * k)
      axes[j].copy(normal).addScaledVector(out, -0.2 * k)
      const taper = 4 * u * (1 - u)
      edge.width[j] =
        width * taper * (0.57 + 0.76 * u) * (0.24 + 0.76 * draw) * (1 - 0.57 * s(0.13, 0.75, age))
    }
    edge.finish(flash, amber, strength, age, up, 0.18, 0, axes)

    // Fragments fly in straight lines from the cut, leaving the shrinking
    // footprint behind. Keep the rear bank dark against a light floor.
    if (d < 0) return
    for (let j = 0; j < (mobile ? 9 : 18); j++) {
      const k = mark * 21 + j * 7
      const t = (d - 3.4 * seed[k]) / (7 + 10 * seed[k + 1])
      if (t <= 0 || t >= 1) continue
      const side = j % 4 === 0 ? -1 : 1
      const trail = (1 - (1 - t) ** 2) * (1.43 + seed[k + 2] * 2.13)
      const spread = (seed[k + 3] - 0.5) * 0.33
      flight
        .copy(tangent)
        .multiplyScalar(side)
        .addScaledVector(normal, spread)
        .addScaledVector(out, 0.32 * (seed[k + 4] - 0.5))
        .normalize()
      point
        .copy(origin)
        .addScaledVector(flight, trail + 0.78 * seed[k + 5])
        .addScaledVector(normal, spread * 0.83)
      const radius = (0.007 + 0.011 * seed[k + 6]) * (1 - 0.54 * t)
      flecks.put(
        point,
        flight,
        radius,
        (0.078 + 0.32 * seed[k + 4] ** 2) * (1 - t),
        j % 5 ? 0.09 : 1.74,
        s(0, 0.1, t) * (1 - s(0.38, 1, t)),
        1.23,
      )
    }
  }

  function update(a, f) {
    const marks = moves[a.id]
    if (marks) for (let i = 0; i < marks.length; i++) stroke(a, f, marks[i], i)
    if (a.id === 'r') return
    for (let i = 0; i < a.move.hit.length; i++) {
      if (a.id === 'f' && i >= 4 && i < 8) continue // The flying blades carry their own glints.
      const d = f - a.move.hit[i] * 60
      if (!(a.confirmed & (1 << i)) || d < 0 || d >= 9) continue
      const size = a.move.mult[i] < 0.8 ? 0.5 : a.move.mult[i] > 1.4 ? 1.08 : 0.78
      contact.copy(target).addScaledVector(out, 0.71)
      contact.y += 0.13 * (1 - (i % 3))
      star(contact, size * (0.56 + 0.34 * s(0, 3, d)), 1.69, 1 - s(1, 9, d), 0.06)
    }
  }
  return { open, update, across, out }
}
