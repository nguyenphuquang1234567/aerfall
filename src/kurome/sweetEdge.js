// Sweet Madness. Keep a record of the actual tip in deck coordinates, so
// a moving lock, a pause and a rebased arena all leave the same stroke.
import * as T from 'three'
import { V, rng } from '../mesh'
import { clamp, smooth } from '../combat'
import { haze, layer } from './inkwake'

const { min, max, sin, PI } = Math
// Draw, reverse, chop, thrust, rise, pivot and the long descent.
// History in seconds, width in metres, then the start and end of the release.
const pressure = [
  [0.146, 0.41, 0.055, 0.178],
  [0.139, 0.37, 0.051, 0.148],
  [0.144, 0.47, 0.05, 0.141],
  [0.098, 0.18, 0.022, 0.086],
  [0.128, 0.42, 0.044, 0.119],
  [0.137, 0.51, 0.07, 0.175],
  [0.19, 0.57, 0.05, 0.211],
]

// Share the same pixel coverage rule for the moving steel and the impact.
// Thin strokes lose opacity below a pixel instead of snapping off.
export const edgeInk =
  haze +
  `
  float filament(float d, float w, float aa) {
    return (1.-smoothstep(max(0.,w-aa),w+aa,abs(d)))*min(1.,1.6*w/aa);
  }`

// x runs from the last fading point to the live cutting tip. y is measured
// across the swept surface, with zero on the actual tip path. Keep the
// striations fixed in that surface while the thin specular moves over them.
const lacquer =
  edgeInk +
  `
  varying vec3 stroke;
  uniform float amount, heat, release;
  void main(){
    float x=stroke.x,y=stroke.y,s=stroke.z;
    float aa=clamp(.64*fwidth(y),.003,.12);
    float z=gap();
    float swell=4.*x*(1.-x);
    float load=swell*(.42+.94*x);
    float lift=1.-release*.81;
    float width=load*lift;
    float n=noise(vec2(.097*s,y*1.83));
    float grain=noise(vec2(.17*s+.015*n,3.8*y));
    float fleck=smoothstep(.44,.71,grain+.25*n);
    float split=(.64+.46*n+.25*fleck);
    float crest=y+.024*swell*(x-.5);
    float shoulder=.56*width*split;
    float lip=smoothstep(.0,.14,x)*(1.-smoothstep(.96,1.,x));
    float blade=filament(crest,.007+.021*width,aa);
    float redEdge=filament(crest-.041*width,.01+.06*width,aa);
    float body=filament(crest-.58*shoulder,.68*shoulder,aa);
    // Let each bristle lift from the steel at its own point. The long
    // inner one leaves the stroke first, while the bright rim runs out.
    float peel=swell*(.35+.79*(1.-x));
    float pressure=smoothstep(.09,.34,x)*(1.-smoothstep(.51,.89,x));
    float fray=smoothstep(.41,.65,n+.21*grain-.36*release);
    float tear=filament(crest-.58*peel-.06*swell*n,.103*pressure*lift,aa);
    float vein=filament(crest-(.12+.39*x)*swell,.018*width,aa);
    float dry=filament(crest-(.83+.11*n)*peel,.032*pressure,aa);
    float spin=filament(crest+(.083+.23*x)*swell,.019*width,aa);
    float splitInk=filament(crest-(.093+.037*n)*peel,.046*pressure,aa);
    float foil=max(vein*(.21+.79*fray),max(dry*fleck*fray,spin*(.34+.66*fray)));
    float black=max(body,tear*(.55+.45*fleck));
    float flare=1.-smoothstep(.01,.34,abs(x-.68+.23*release));
    float cutout=filament(crest-.43*peel,.067*pressure,aa)*(.58+.42*fray);
    float gloss=blade*(.18+.82*flare)*(.72+.28*heat);
    vec3 c=mix(coal,ox,.07+.26*fray);
    c+=vec3(.61,.001,.027)*fleck*body*(1.-tear);
    c=mix(c,coal,max(.97*splitInk,tear*fray));
    c=mix(c,vec3(2.28,.009,.076),max(redEdge,foil)*(.56+.44*heat));
    c+=gloss*vec3(2.7,2.55,1.92)+spin*grain*vec3(1.5,.84,.33);
    float a=max(max(black*(1.-cutout),redEdge),max(blade,foil))*lip;
    a*=smoothstep(0.,.054,z)*amount*(.66+.34*clearSight());
    if(a<.004)discard;
    gl_FragColor=vec4(min(c,vec3(5.)),a);
  }`

// Six columns lie inside the sword tip and two catch light outside it.
const cap = 42,
  steps = 6,
  edge = 6,
  columns = edge + 3
export function bladeStroke(root, u, boss) {
  const g = new T.BufferGeometry()
  const count = cap * steps * columns
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const ink = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const indices = []
  for (let j = columns; j < count; j++) {
    if (j % columns === 0) continue
    const k = j - columns
    indices.push(k - 1, j - 1, k, k, j - 1, j)
  }
  g.setAttribute('position', pos)
  g.setAttribute('brush', ink)
  g.setIndex(indices)
  const amount = { value: 0 },
    heat = { value: 0 },
    release = { value: 0 }
  const strip = layer(
    root,
    g,
    { ...u, amount, heat, release },
    lacquer,
    'attribute vec3 brush; varying vec3 stroke;',
    'stroke=brush;',
  )
  strip.name = 'Sweet Madness · edge'
  strip.renderOrder = 8
  const history = Array.from({ length: cap }, () => ({
    tip: new V(),
    axis: new V(),
    time: 0,
    along: 0,
  }))
  const centre = new V(),
    axis = new V(),
    bank = new V(),
    tangent = new V()
  const da = new V(),
    db = new V(),
    point = new V(),
    front = new V()
  let head = 0,
    n = 0,
    last = -1,
    contact = 0
  const row = (i) => history[(head - i + cap) % cap]
  function reset() {
    last = -1
    n = head = 0
    strip.visible = false
    g.setDrawRange(0, 0)
  }
  function sample(f, p, t, still, camera) {
    if (!p || p.canceled) return reset()
    const d = t - p.time,
      i = p.index
    const [span, width, cool, stop] = pressure[i]
    if (d < (i === 6 ? -0.102 : -0.159) || d >= stop) return reset()
    if (last !== i || t < row(0).time || t - row(0).time > 0.085) reset()
    last = i
    contact = p.time
    // Keep the head pinned, but don't consume history during hitstop
    // or crowd out the full descent on a high-refresh display.
    if (!n || (t > row(0).time && (n === 1 || t - row(1).time > 0.009))) {
      head = (head + 1) % cap
      n = min(n + 1, cap)
    }
    const s = row(0)
    s.time = t
    boss.blade.localToWorld(s.axis.set(0, 0.078, 0))
    s.axis.sub(boss.tip).normalize()
    s.tip.copy(boss.tip)
    s.tip.x += f.ox
    s.tip.z += f.oz
    s.along = n > 1 ? row(1).along + row(1).tip.distanceTo(s.tip) : 0
    const landed = i === 6 && p.landed
    const life = span * (still ? 0.76 : 1)
    // Clip the oldest interval exactly, including at low refresh rates.
    while (n > 2 && t - row(n - 2).time >= life) n--
    if (n < 2) return
    const oldest = row(n - 1),
      next = row(n - 2)
    const trim = clamp((t - oldest.time - life) / max(0.00001, next.time - oldest.time))
    const start = oldest.along + trim * (next.along - oldest.along)
    const distance = s.along - start
    // On a hit, hand the highlight to the contact edge during hitstop.
    // A dodge keeps the full follow-through, down to the scrape.
    release.value = landed ? 0.24 + 0.76 * smooth(0, 0.138, d) : smooth(cool, stop, d)
    heat.value = smooth(-0.106, -0.01, d) * (1 - smooth(0.008, stop, d))
    amount.value =
      smooth(0.035, 0.41, distance) * smooth(i === 6 ? -0.102 : -0.147, -0.064, d) * (1 - release.value)
    strip.visible = amount.value > 0.004
    if (!strip.visible) {
      g.setDrawRange(0, 0)
      return
    }

    front.setFromMatrixColumn(camera.matrixWorld, 2)
    const broad = width * min(1, distance / 1.98) * (still ? 0.84 : 1.6)
    let rows = 0
    for (let j = 0; j < n - 1; j++) {
      const a = row(j),
        b = row(j + 1)
      const before = row(max(0, j - 1)),
        after = row(min(n - 1, j + 2))
      // Cubic Hermite tangents measured in metres, not ticks. Limit each
      // handle to its own chord so the stop at impact cannot loop back.
      const length = a.along - b.along
      da.subVectors(b.tip, before.tip).multiplyScalar(length / max(0.00001, before.along - b.along))
      db.subVectors(after.tip, a.tip).multiplyScalar(length / max(0.00001, a.along - after.along))
      const end = j === n - 2
      const samples = end ? steps + 1 : steps
      for (let k = 0; k < samples; k++) {
        const h = (k / steps) * (end ? 1 - trim : 1)
        const along = a.along - length * h,
          x = clamp((along - start) / distance)
        const q = h * h * (3 - 2 * h)
        centre
          .lerpVectors(a.tip, b.tip, q)
          .addScaledVector(da, h * (1 - h) * (1 - h))
          .addScaledVector(db, -h * h * (1 - h))
        tangent
          .subVectors(b.tip, a.tip)
          .multiplyScalar(6 * h * (1 - h))
          .addScaledVector(da, 1 - 4 * h + 3 * h * h)
          .addScaledVector(db, 3 * h * h - 2 * h)
        axis.lerpVectors(a.axis, b.axis, h).normalize()
        // Bank the inner edge back towards the guard. Keep a visible
        // bevel when the blade is nearly edge-on to the player.
        bank.crossVectors(tangent, front).normalize()
        const facing = axis.dot(bank)
        axis.addScaledVector(bank, 0.49 * facing * (1 - facing * facing)).normalize()
        const taper = 0.16 + 0.84 * sin(PI * x)
        for (let y = 0; y < columns; y++) {
          const v = (edge - y) / edge
          const index = rows * columns + y
          point
            .copy(centre)
            .addScaledVector(axis, broad * v)
            .addScaledVector(front, broad * 0.17 * taper * v * (1 - v))
          pos.setXYZ(index, point.x, point.y, point.z)
          ink.setXYZ(index, x, v, along + i * 0.411)
        }
        rows++
      }
    }
    g.setDrawRange(0, (rows - 1) * (columns - 1) * 6)
    pos.needsUpdate = ink.needsUpdate = true
  }
  // Release a few filings tangentially from the measured curve. Look up
  // their birth times in the ring so a slow frame never emits a clump.
  const random = rng(7817)
  const salt = Float32Array.from({ length: 96 }, () => random())
  function shed(shard) {
    if (!strip.visible || last === 3) return
    const t = row(0).time
    let k = 1
    for (let j = 0; j < 19; j++) {
      const at = contact + 0.063 - (j + 0.72 * salt[j]) * 0.011
      const age = t - at
      if (age < 0) continue
      while (k < n && row(k).time > at) k++
      if (k >= n) break
      const a = row(k),
        b = row(k - 1)
      const dt = max(0.00001, b.time - a.time)
      const h = (at - a.time) / dt
      tangent.subVectors(b.tip, a.tip)
      const speed = tangent.length() / dt
      if (speed < 4) continue
      const lift = salt[19 + j]
      const fade = 1 - smooth(0.018, 0.067 + lift * 0.077, age)
      if (fade < 0.01) continue
      axis.lerpVectors(a.axis, b.axis, h)
      tangent.setLength(min(11, speed * 0.34)).addScaledVector(axis, -1.97 - 4.6 * lift)
      point.lerpVectors(a.tip, b.tip, h).addScaledVector(tangent, age)
      point.y += age * (salt[38 + j] * 3.1 - 1.33 - 6 * age)
      const scale = fade * amount.value * (0.55 + salt[57 + j]) * (last === 6 ? 1.32 : 1)
      shard(
        point.x,
        point.y,
        point.z,
        tangent.x,
        tangent.y,
        tangent.z,
        (0.01 + 0.014 * lift) * scale,
        (0.016 + 0.135 * salt[76 + j] ** 3) * scale,
        j % 4 === 0 ? 0xffdeb5 : j % 3 ? 0xfc193c : 0x22061b,
      )
    }
  }
  return { sample, reset, shed }
}
