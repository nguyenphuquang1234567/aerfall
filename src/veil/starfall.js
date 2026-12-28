import * as T from 'three'
import { buffer, rng, sin } from '../mesh'
import { smooth } from '../combat'
import { art, gate } from './orbitArt'

// Each break has an interior slit, two banks of folded crystal facets, and
// cracks running out past the displaced edge. No two banks share a profile.
function brokenGlass(small) {
  const p = [],
    uv = [],
    data = [],
    random = rng(73448)
  function tri(a, b, c, s, layer) {
    const index = random()
    for (let j = 0; j < 3; j++) {
      const [x, y, z] = j === 0 ? a : j === 1 ? b : c
      p.push(x, y, z)
      uv.push(x, y)
      data.push(j === 0 ? 1 : 0, j === 1 ? 1 : 0, index, layer * s)
    }
  }
  function crack(x, y, z, tx, ty, w, s) {
    tri([x, y - w, z], [tx, ty, 0.01], [x, y + w, z], s, 3)
  }
  const N = small ? 23 : 33
  for (let j = 0; j < 2; j++) {
    const s = j ? 1 : -1
    let q = [0, 0, 0],
      edge = q,
      side = q
    for (let k = 1; k <= N; k++) {
      const x = k / N
      const width = Math.pow(Math.max(0.0, sin(Math.PI * x)), 0.76) * (0.41 + 0.25 * x)
      const seam = [x, s * width * (0.78 + 0.31 * random()), 0.18 * random()]
      const lip = [x + 0.026 * random(), s * width * (1.21 + 0.65 * random()), -0.36 + 0.9 * random()]
      const outer = [x + 0.037 * random(), s * width * (1.64 + 0.94 * random()), 0.66 * random() - 0.36]
      const a = [q[0], 0, 0],
        b = [x, 0, 0]
      tri(a, b, seam, s, 0)
      tri(a, seam, q, s, 0)
      tri(q, seam, edge, s, 1)
      tri(seam, edge, lip, s, 1)
      if (k < N && k > 1) {
        tri(edge, lip, side, s, 2)
        tri(lip, side, outer, s, 2)
        if (k % 4 === 1 && k < N - 5) {
          const lx = outer[0],
            ly = outer[1],
            dx = 0.044 * random() + 0.016,
            dy = s * (0.19 + random() * 0.32)
          crack(lx, ly, outer[2], lx + dx, ly + dy, 0.025, s)
          crack(lx + dx, ly + dy, 0.01, lx + dx + 0.097, ly + dy + 0.14 * s, 0.018, s)
          if (random() > 0.47)
            crack(lx + dx, ly + dy, 0.01, lx + dx - 0.024, ly + dy + 0.47 * s, 0.013, s)
        }
      }
      q = seam
      edge = lip
      side = outer
    }
  }
  const g = buffer(p, null, uv)
  g.setAttribute('facet', new T.Float32BufferAttribute(data, 4))
  return g
}
const glassVertex = `
attribute vec4 facet;
varying vec4 chip;
varying vec3 world;
varying vec2 q;
uniform float age,quiet;
void main(){
  q=uv;chip=facet;
  vec3 p=position;
  float bend=sin(p.x*3.14159);
  p.y+=bend*(.135*sin(12.*p.x+1.6*age)+.066*cos(19.*p.x-age));
  float free=smoothstep(.7,1.4,abs(p.y))*(1.-.5*quiet);
  p.z+=bend*.26*sin(7.*p.x+age)+free*.13*sin(4.*age+p.x*26.);
  world=(modelMatrix*instanceMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const glassFrag = `
varying vec4 chip;
varying vec2 q;
uniform sampler2D sceneColor;
void main(){
  float gap=separation();
  if(gap<.0)discard;
  float u=clamp(q.x,0.,1.);
  float v=abs(q.y), k=abs(chip.w);
  float w=max(.018,pow(max(.0001,sin(3.14159*u)),.76)*(.41+.25*u));
  vec2 f=ink(vec2(1.42*u-age*.69,q.y*.38),.31*age);
  float hot=.21+pow(max(.001,f.y),3.5)*1.61;
  float lane=v/w;
  float inside=abs(lane-.96-.24*(f.x-.5));
  float grainy=texture2D(grain,vec2(u-.43*age,q.y*.17+.041*f.x)).g;
  float silk=exp(-12.4*abs(lane+.52*f.x-1.04));
  float sweep=exp(-6.*abs(u-fract(.87*age+.09*sign(q.y))));
  float crest=smoothstep(.29,.82,.71*f.x+.39*grainy+.17*sweep);
  float veil=smoothstep(7.94,8.12,age);
  float tip=1.-smoothstep(.68,1.,u);
  vec3 frost=vec3(1.61,1.14,2.91);
  vec3 c=vec3(.003,.0008,.019);
  float alpha=1.;
  if(k<.5){
    // One deep slit. Fine streams bunch up beside the torn edge and
    // trail off through the middle, well below the white point.
    c+=vec3(.136,.019,.58)*smoothstep(.32,.8,f.x)*(.09+lane*lane*.83);
    c+=vec3(.59,.38,1.3)*field(q*vec2(69.,9.)+vec2(-3.*age,.0))*.71;
    c+=vec3(.37,.086,1.53)*silk*(.12+.77*crest);
    c+=vec3(.43,.19,1.37)*smoothstep(.39,1.03,lane)*(.11+.68*grainy)*crest;
    float band=filament(lane-.74-.027*sin(u*29.+age*6.)-.15*grainy,.008);
    c+=frost*(.055+.41*crest)*exp(-23.*inside);
    c+=vec3(.51,.24,1.12)*band*crest;
    c+=vec3(.36,.14,1.)*smoothstep(.35,.87,grainy)*silk*(.81+.51*crest);
  }else if(k<2.5){
    // A cut catches light along the rim facing the eclipse. Lighting
    // every diagonal in every facet gives a triangulated wireframe.
    float b=chip.x;
    float line=1.-smoothstep(.0,max(.012,fwidth(b)*.81),b);
    float silver=exp(-17.3*inside);
    float scratch=smoothstep(.27,.82,chip.z)*line;
    vec2 uv=gl_FragCoord.xy/size;
    vec2 warp=(chip.z-.5)*sign(chip.w)*vec2(.021,.032)*(1.-quiet*.68);
    vec3 crystal=texture2D(sceneColor,clamp(uv+warp,.001,.999)).rgb;
    float refraction=grainy*.22+.6*chip.z+.31*f.x;
    c=crystal*.41+mix(vec3(.044,.018,.15),vec3(.59,.4,1.06),refraction*refraction);
    float caustic=smoothstep(.35,.93,chip.z)*(.14+.73*crest);
    c+=frost*(scratch*(.44+.52*hot)+silver*(.34+.42*crest)+.14*silk+.1*hit);
    c+=frost*(.36+.64*line)*caustic*.41;
    alpha=(.18+.31*refraction+.49*silver+.68*scratch+.17*silk)*(1.-.52*smoothstep(.98,2.49,lane));
    if(k>1.5)alpha*=.31+.57*crest;
  }else{
    c=frost*(.17+.81*hot);
    alpha=(.13+.24*chip.z)*(1.-smoothstep(1.25,2.32,v));
  }
  c*=1.-veil*(.13*tip+.085);
  c+=frost*.36*(1.-smoothstep(.0,.091,gap));
  alpha*=smoothstep(.0,.045,gap)*sightline(world)*actorMask(gap);
  gl_FragColor=vec4(c,clamp(alpha,0.,1.));
}`
// The cracks start where Veyra's wrists cut the air. The second pair
// forks downward, then all four tip back into the satellite movements.
export function starfall(group, u, small, boss) {
  const object = art(group, 'Four broken meridians', brokenGlass(small), u, glassVertex, glassFrag, 4, 14)
  const at = new T.Vector3(),
    end = new T.Vector3(),
    axis = new T.Vector3(),
    sideAxis = new T.Vector3(),
    normal = new T.Vector3()
  const matrix = new T.Matrix4(),
    up = new T.Vector3(0, 1, 0),
    front = new T.Vector3(0, 0, 1)
  const left = boss.bones.LeftHandIndex4,
    right = boss.bones.RightHandIndex4
  let n = 0
  function tear(x, y, z, X, Y, Z, width, amount, roll) {
    if (amount < 0.005 || width < 0.002) return
    axis.set(X - x, Y - y, Z - z)
    const length = axis.length()
    axis.normalize()
    sideAxis.crossVectors(front, axis).normalize().applyAxisAngle(axis, roll)
    normal.crossVectors(axis, sideAxis)
    matrix.makeBasis(
      axis.multiplyScalar(length * amount),
      sideAxis.multiplyScalar(width * amount),
      normal.multiplyScalar(width * amount),
    )
    matrix.setPosition(x, y, z)
    object.setMatrixAt(n++, matrix)
  }
  return (a, f, cam, still) => {
    const t = a.t,
      y = u.altitude.value + 1
    n = 0
    if (t < 5.34) {
      const across = cam.aspect < 1 ? 1.87 : 3.93
      for (let i = 0; i < 4; i++) {
        const s = i % 2 ? 1 : -1,
          d = i > 1 ? 1 : -1
        const start = i === 0 ? 2.56 : i === 1 ? 2.98 : 3.32 + i * 0.063
        const fade = 1 - smooth(4.56 + 0.047 * i, 5.19 + 0.023 * i, t)
        const k = smooth(start, start + 0.31, t) * fade
        if (k < 0.001) continue
        // A sweeping diagonal trailing the leading hand separates from the
        // joint after extension. Preserve its sharp point on the way out.
        const free = smooth(start + 0.034, start + 0.48, t)
        ;(s === 1 ? left : right).getWorldPosition(at).applyAxisAngle(up, -a.yaw)
        end.set(s * 0.44, y + d * 0.22, -0.19)
        at.lerp(end, free)
        const r = 1 + (0.47 - 0.06 * i) * (1 - smooth(3.72, 4.42, t))
        tear(
          at.x,
          at.y,
          at.z,
          s * across * r,
          y + d * 2.03 * r,
          -1.44 + 0.48 * d,
          0.58 * fade,
          k,
          0.18 * s * d,
        )
      }
    }
    if (t >= 7.94 && t < 16.58) {
      const fan = gate(t, 15.32, 15.51, 15.57, 15.93)
      for (let j = 0; j < 6; j++) {
        const s = j % 2 ? 1 : -1
        const row = Math.floor(j / 2)
        tear(
          s * 1.27,
          y + 0.74 * (row - 1),
          -0.86,
          s * (19 - row * 3.34),
          y - 3.16 + row * 6.94,
          -6.48 - 1.17 * row,
          1.42,
          fan,
          0.24 * s,
        )
      }
      const i = a.fired > 0 && t - a.beats[a.fired - 1] < 0.38 ? a.fired - 1 : a.fired
      if (i < a.beats.length && a.marks[i].length) {
        const dt = t - a.beats[i]
        const k = smooth(-0.31, -0.071, dt)
        // Freeze the tips for the pawl, then feed each tear into its
        // puncture. Both ends stay registered through the contact frame.
        const sink = smooth(0.042, 0.24, dt)
        const p = a.marks[i][0]
        for (let j = 0; j < 2; j++) {
          const d = j === 0 ? -1 : 1
          if (i < 5) end.set(p.x + p.c * p.d * d - f.ox, 0.034, p.z - p.s * p.d * d - f.oz)
          else end.set(a.marks[i][j].x - f.ox, 0.034, a.marks[i][j].z - f.oz)
          end.applyAxisAngle(up, -a.yaw)
          const high = i === 5 ? 10.67 : 7.51 + 1.78 * d
          const X = i === 5 ? 0 : 9.54 * d
          const Z = i === 5 ? -14.8 : -14.1
          tear(
            X + (end.x - X) * sink,
            high + (end.y - high) * sink,
            Z + (end.z - Z) * sink,
            end.x,
            end.y,
            end.z,
            (i === 5 ? 1.69 : 0.74) * (1 - sink),
            k,
            d * 0.37,
          )
        }
      }
    }
    object.visible = n > 0
    object.count = n
    if (n) object.instanceMatrix.needsUpdate = true
  }
}
