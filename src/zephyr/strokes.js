// A reflected stroke leaves the moving blade at a particular instant.
// Each pair of cubic spans has its common knot on the sampled tip. The
// coordinates are metres along the opening bearing, up and towards the
// near bank. The fourth control mirrors the second across that knot.
import { V } from '../mesh.js'
import { s } from './moves.js'

const { sin, cos, min, max, PI } = Math
// [release, half width, gold fraction, lifetime, start, bend, incoming tangent, exit bend, end]
const moves = {
  a: [
    [
      13,
      0.52,
      0.03,
      16,
      [-3.42, -0.48, 1.04],
      [-0.52, -1.22, 0.91],
      [0.73, -0.82, 0.57],
      [-2.53, 1.29, -0.72],
      [-3.71, 1.54, -1.04],
    ],
  ],
  b: [
    [
      12,
      0.43,
      0.13,
      24,
      [-3.18, 1.97, -0.84],
      [-2.33, 1.93, -0.09],
      [-1.05, 0.91, -0.23],
      [1.38, -1.24, 1.18],
      [-1.62, -0.39, 1.17],
    ],
    [
      26,
      0.68,
      0.05,
      17,
      [-3.52, -0.48, 0.73],
      [-2.44, -0.71, 1.2],
      [-1.31, -0.79, 0.71],
      [2.21, 2.09, -1.64],
      [-1.24, 1.49, -2.01],
    ],
  ],
  c: [
    [
      39,
      0.7,
      0.34,
      18,
      [-1.89, 3.93, -1.31],
      [-0.68, 3.07, -0.96],
      [-0.17, 1.37, -0.59],
      [0.58, -1.39, 0.93],
      [2.32, -1.21, 2.67],
    ],
  ],
  q: [
    [
      40,
      0.66,
      0.02,
      18,
      [2.88, 0.51, -2.25],
      [3.84, 1.95, -0.65],
      [1.72, 1.13, 0.28],
      [-3.52, -0.85, 1.53],
      [-3.87, -0.24, 1.29],
    ],
  ],
  e: [
    [
      16,
      0.73,
      0.09,
      16,
      [-2.64, -1.11, 1.61],
      [-0.23, -1.38, 1.99],
      [0.88, -1.04, 0.97],
      [-2.47, 2.29, -1.17],
      [-3.31, 2.41, -1.82],
    ],
    [
      17,
      0.29,
      0.62,
      18,
      [-2.42, -1.84, 0.42],
      [-2.16, -1.78, 0.92],
      [-1.33, -0.95, 0.59],
      [2.51, 1.92, -0.29],
      [2.23, 2.71, -0.63],
    ],
    [
      43,
      0.79,
      0.95,
      20,
      [-3.68, 1.23, -1.71],
      [-2.54, 1.94, -1.52],
      [-0.71, 1.16, -0.39],
      [0.42, -1.78, 1.69],
      [-2.72, -1.37, 2.11],
    ],
    [
      59,
      0.84,
      0.24,
      15,
      [-3.57, -0.96, 1.49],
      [-1.63, -1.71, 1.27],
      [-1.17, -0.73, 1.08],
      [1.68, 1.74, -1.27],
      [-2.79, 1.22, -1.72],
    ],
    [
      104,
      0.47,
      0.69,
      14,
      [-2.15, 2.4, -0.3],
      [-0.64, 2.45, -0.75],
      [-0.12, 1.39, -0.41],
      [0.75, -0.93, 1.22],
      [1.94, -0.52, 2.63],
    ],
  ],
  f: [
    [
      32,
      0.64,
      0.84,
      18,
      [-3.36, 1.21, -1.05],
      [-2.27, 1.48, -1.06],
      [-0.71, 0.87, -0.41],
      [1.06, -1.29, 1.47],
      [-1.48, -1.6, 2.49],
    ],
    [
      59,
      0.61,
      0.97,
      15,
      [-2.86, 0.71, -0.84],
      [-1.86, 1.18, -1.18],
      [-0.26, 0.93, -0.37],
      [-0.72, -0.95, 0.95],
      [-2.32, -0.7, 1.41],
    ],
    [
      87,
      0.62,
      0.13,
      20,
      [-3.66, 1.09, 0.62],
      [-3.74, -0.35, 1.53],
      [-1.39, -0.26, 1.14],
      [3.84, 0.62, -1.91],
      [3.99, 0.21, 0.18],
    ],
    [
      108,
      0.53,
      0.8,
      21,
      [2.93, 1.88, -0.34],
      [3.32, 0.53, -1.63],
      [1.51, 0.41, -1.06],
      [-2.09, 0.72, 1.78],
      [-2.61, 2.82, 0.74],
    ],
    [
      194,
      0.54,
      0.12,
      16,
      [-2.91, 4.79, -0.61],
      [-0.91, 4.49, -0.6],
      [-0.18, 1.44, 0.04],
      [0.52, -0.48, 0.02],
      [1.86, -0.28, -0.76],
    ],
    [
      229,
      0.41,
      0.97,
      19,
      [2.57, -1.18, -0.82],
      [2.18, -0.75, -0.61],
      [0.79, -0.51, -0.23],
      [-1.74, 1.48, -0.32],
      [-0.94, 3.29, -1.21],
    ],
  ],
}

// A hot edge, a translucent lake of colour and a much softer halo have
// different tapers. The etching scrolls under the polished cutting edge.
export const nacre = /*glsl*/ `
uniform float clock;
uniform vec3 heroView;
uniform sampler2D plate;
varying vec3 posVS;
varying vec4 type;
void main(){
   float u=st.x, v=st.y, warm=type.y, t=type.w;
   float section=4.*u*(1.-u);
   float life=type.z;
   float lobe=exp(-17.*(u-.69)*(u-.69));
   float caustic=exp(-75.*(u-.7)*(u-.7));
   vec2 uv=vec2(1.65*u-.37*clock,.47*v+t);
   vec2 flow=texture2D(atlas,uv).rg;
   float dent=texture2D(atlas,uv*vec2(.87,3.4)+.17*flow).g;
   float seam=v-.133+.077*(u-.4)+.014*sin(7.*u+t);
   float x=abs(seam);
   float inner=1.-smoothstep(-.12,.01,seam);
   float taper=.26+.74*section;
   float tip=.011+.036*lobe;
   float thread=line(seam,tip*taper);
   float shoulder=exp(-x*(21.-8.6*lobe));
   float glow=exp(-x*(4.8-1.76*lobe));
   float shift=clamp(warm+.16*(.48-u)-.66*caustic,0.,1.);
   vec3 aqua=mix(vec3(.009,.29,1.48),vec3(.002,1.26,1.57),smoothstep(.09,.58,u));
   vec3 ice=mix(aqua,vec3(1.19,.64,.18),shift);
   vec3 white=mix(vec3(1.31,3.56,4.13),vec3(3.17,2.45,1.38),shift);
   vec2 coord=gl_FragCoord.xy/max(vec2(1.),resolution);
   vec2 delta=vec2(.013*seam,.043*seam)+.015*(flow-.5);
   vec3 glass=texture2D(plate,clamp(coord+delta,.002,.998)).rgb;
   // A cutout with two narrow, swept barbs and a trailing filigree.
   float k=clamp((.83-u)*1.49,0.,1.);
   float bend=seam+.10+.38*k*k+.084*sin(11.*u+1.4*t);
   float barb=line(bend,.009+.014*k)*smoothstep(.38,.65,dent+.14);
   float groove=line(bend+.047+.12*k,.006)*smoothstep(.22,.6,flow.g);
   float leak=seam+.43-.67*(u-.51)*(u-.51)+.47*(flow.g-.5)+.41*(dent-.5);
   float torn=smoothstep(-.12,.13,leak);
   float filament=exp(-42.*abs(leak))*(.28+.72*flow.r);
   float bevel=line(seam-.073-.041*k,.007);
   float body=inner*torn*(.3+.7*section);
   // A curved break in the silvering opens into a pair of curled tips.
   vec2 leaf=vec2((u-.43)*3.61,seam+.39);
   leaf.y+=.16*sin(leaf.x*2.8+.38)*cos(t);
   float lobeA=abs(leaf.y+.049)-.17+.56*leaf.x*leaf.x;
   float leafEdge=line(lobeA,.008)*smoothstep(-.51,-.19,leaf.x);
   float vein=line(leaf.y+.041-.11*leaf.x,.012)*smoothstep(.03,.21,-lobeA);
   float plume=leafEdge+.77*vein;
   // Fine slivers on the inner side of the gold return. A falling
   // pressure gradient separates them into three tapered points.
   vec2 barbUV=vec2((u-.39)*2.13,seam+.14);
   float edgelet=barbUV.y+.18-.48*barbUV.x*barbUV.x+.145*barbUV.x;
   float plumeMask=smoothstep(-.44,-.11,barbUV.x)*(1.-smoothstep(.08,.34,barbUV.x));
   float feathers=line(edgelet,.006+.021*plumeMask)+line(edgelet+.084-.13*barbUV.x,.009);
   plume+=.83*feathers*plumeMask;
   vec3 col=.17*glass+vec3(.003,.031,.21);
   col+=ice*(.23*body+.71*shoulder+.29*glow*(.42+lobe));
   col+=mix(vec3(.08,.69,1.61),vec3(1.36,.94,.32),warm)*filament*.36;
   col+=white*(.81*thread+.36*bevel+.48*barb+.38*groove+.47*caustic*shoulder);
   col+=vec3(.09,.64,1.24)*glow*caustic*.88;
   col+=mix(vec3(.016,.91,1.84),vec3(.26,1.27,1.77),warm)*plume;
   float opacity=.76*plume+thread+.73*shoulder+.5*glow+.25*body+.47*bevel+.43*barb+.36*groove+.22*filament;
   vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
   float cover=1.-.77*(1.-smoothstep(.21,.74,length(gap*vec2(1.,.57))))*smoothstep(-.13,.21,posVS.z-heroView.z);
   float ends=smoothstep(.0,.39,section)*(1.-smoothstep(.76,.99,abs(v)));
   paint(col,clamp(opacity,0.,1.)*life*ends*cover,.052);
}`

export function strokes(edge, wire, art, camera, up, target, strand, star, flecks, seed, mobile) {
  const across = new V(),
    out = new V(),
    tangent = new V(),
    normal = new V()
  const origin = new V(),
    contact = new V(),
    fin = new V(),
    flare = new V()
  const axes = Array.from({ length: edge.n + 1 }, () => new V())
  const knots = Array.from({ length: 7 }, () => new V())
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
  function knot(j, pos, sign = 1) {
    knots[j]
      .copy(origin)
      .addScaledVector(across, sign * pos[0])
      .addScaledVector(up, sign * pos[1])
      .addScaledVector(out, sign * pos[2])
  }
  function stroke(f, data, index) {
    const [mark, width, dye, duration, start, bend, arrive, turn, end] = data
    const d = f - mark
    if (d < -5 || d >= duration) return
    // The travelling tip becomes the shared knot. Pin it once, including
    // when a fast E recast stepped across the release between two frames.
    if (!parked[index]) {
      art.tipAt(min(mark, f) / 60, anchors[index])
      if (d >= 0) parked[index] = 1
    }
    origin.copy(anchors[index])
    knot(0, start)
    knot(1, bend)
    knot(2, arrive)
    knots[3].copy(origin)
    knot(4, arrive, -1)
    knot(5, turn)
    knot(6, end)
    // Before release the leading end sits exactly on the tip. Draw
    // the other end back along three older blade samples. Over four
    // frames, let the reflection unroll beyond the physical sweep.
    const freedom = s(-2, 2, d)
    if (freedom < 1) {
      for (let i = 0; i < 3; i++) {
        art.tipAt((min(mark, f) - (3 - i) * 2.33) / 60, fin)
        knots[i].lerp(fin, 1 - freedom)
      }
    }
    const strength = s(-3.8, 0.08, d) * (1 - s(0.29 * duration, duration, d))
    const head = 0.5 + 0.5 * (1 - (1 - s(0, 7, d)) ** 2)
    const tail = 0.79 * s(3, duration + 4, d)
    const lift = s(2, duration, d)
    // Prevent a short, foreshortened feint from inflating into a ball.
    const reach = knots[3].distanceTo(knots[0]) + knots[1].distanceTo(knots[2])
    const spread =
      (0.29 + 0.71 * strength) *
      width *
      (1 - 0.37 * s(4, duration, d)) *
      (0.17 + 0.83 * s(0.34, 2.83, reach))
    for (let j = 0; j <= edge.n; j++) {
      const u = j / edge.n,
        k = tail + (head - tail) * u
      const q = k < 0.5 ? 0 : 3
      const t = 2 * k - q / 3,
        b = 1 - t
      const p = edge.points[j]
      p.copy(knots[q])
        .multiplyScalar(b * b * b)
        .addScaledVector(knots[q + 1], 3 * b * b * t)
        .addScaledVector(knots[q + 2], 3 * b * t * t)
        .addScaledVector(knots[q + 3], t * t * t)
      p.y += lift * (0.41 + 0.29 * sin(u * PI))
      const weight = 4 * u * (1 - u)
      edge.width[j] = spread * weight * (0.43 + 1.18 * u) * (1.24 - 0.51 * u)
    }
    for (let j = 0; j <= edge.n; j++) {
      const u = j / edge.n
      tangent.subVectors(edge.points[min(edge.n, j + 1)], edge.points[max(0, j - 1)]).normalize()
      normal.crossVectors(out, tangent)
      if (normal.lengthSq() < 0.001) normal.copy(j ? axes[j - 1] : up)
      normal
        .normalize()
        .addScaledVector(out, 0.69 * sin(5.8 * u + 0.5 * index))
        .normalize()
      if (j && normal.dot(axes[j - 1]) < 0) normal.negate()
      axes[j].copy(normal)
    }
    edge.finish(1, dye, strength, mark * 0.19, up, 0.25, 0, axes)
    // A single hairline peels off with a delayed turn at the far lip.
    for (let j = 0; j <= wire.n; j++) {
      const u = j / wire.n,
        k = u * edge.n,
        i = min(Math.floor(k), edge.n - 1)
      const peel = sin(u * PI) * (0.21 + 0.61 * (1 - u))
      wire.points[j]
        .lerpVectors(edge.points[i], edge.points[i + 1], k - i)
        .addScaledVector(axes[i], -peel * spread)
        .addScaledVector(out, peel * 0.38)
      wire.width[j] = 0.008 * sin(u * PI)
    }
    wire.finish(0, dye > 0.5 ? 0.16 : 1.69, strength * 0.67, mark, up, 0.91)
    flare.copy(edge.points[Math.round(0.72 * edge.n)])
    star(flare, width * 0.63, dye > 0.5 ? 1.85 : 0.11, strength * 0.87, 0.18)
    for (let j = 0; j < (mobile ? 9 : 21); j++) {
      const k = index * 174 + 8 * j,
        t = (d + 4 - seed[k] * 6) / duration
      if (t < 0 || t > 1) continue
      const h = 1 + Math.floor((0.12 + 0.76 * seed[k + 1]) * (edge.n - 2))
      tangent.subVectors(edge.points[h + 1], edge.points[h - 1]).normalize()
      const side = j % 3 ? -1 : 1
      fin
        .copy(edge.points[h])
        .addScaledVector(axes[h], side * (0.13 + seed[k + 2] * 0.89) * width * (0.22 + t))
        .addScaledVector(out, (seed[k + 3] - 0.5) * 1.33 * t)
      fin.y -= 0.45 * t * t
      flecks.put(
        fin,
        tangent,
        0.005 + 0.011 * seed[k + 4],
        0.019 + 0.19 * seed[k + 5] ** 2,
        j % 6 ? 0.13 : 1.73,
        strength * sin(t * PI),
        1.08,
      )
    }
  }
  function update(a, f) {
    const marks = moves[a.id]
    if (marks) for (let i = 0; i < marks.length; i++) stroke(f, marks[i], i)
    // The source reflected in the glass is directly opposite the contact
    // point. Place the glint on its near bevel, not inside the target.
    for (let i = 0; i < a.move.hit.length; i++) {
      const d = f - a.move.hit[i] * 60
      if (!(a.confirmed & (1 << i)) || d < 0 || d > 16 || a.id === 'r') continue
      const pen = 1 - s(1, 15, d)
      const size = a.move.mult[i] < 0.8 ? 0.68 : a.move.mult[i] > 1.4 ? 1.3 : 1
      contact
        .copy(target)
        .addScaledVector(out, 0.71)
        .addScaledVector(across, (i % 2 ? -0.16 : 0.16) * size)
      contact.y += 0.13 * (1 - (i % 3))
      star(contact, size * (0.69 + 0.33 * s(0, 3, d)), 1.67, pen, 0.06)
      if (d < 10) {
        for (let j = 0; j < 4; j++) {
          const angle = PI * 0.5 * j + 0.04
          fin
            .copy(contact)
            .addScaledVector(across, cos(angle) * size)
            .addScaledVector(up, sin(angle) * size)
          strand(contact, fin, 0.012 * size, j % 2 ? 0.13 : 1.64, pen * 0.75)
        }
      }
    }
  }
  return { open, update, across, out }
}
