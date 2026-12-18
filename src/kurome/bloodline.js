import { vespers } from './vespers'
import * as T from 'three'
import { mesh, surface, TAU } from '../mesh'
import { smooth } from '../combat'
import { atelier, porcelain } from './porcelain'

const { cos, sin, abs, PI } = Math
const gold = 0xe4ad61,
  ruby = 0xbd173a,
  milk = 0xffe9ce,
  jet = 0x1a0b1a

// Leaded glass ground. a,b are signed line equations in arena metres.
// During the vow the two unbroken lancets are the ONLY safe glass.
function marquetry(root) {
  const u = {
    pearl: { value: 0 },
    a: { value: new T.Vector4() },
    b: { value: new T.Vector4() },
    clock: { value: 0 },
    rim: { value: 0 },
    phase: { value: 0 },
    coverage: { value: 0 },
    seal: { value: 0 },
    dissolve: { value: 0 },
    heir: { value: 0 },
    split: { value: 0 },
    flash: { value: 0 },
    armed: { value: 0 },
  }
  const floor = mesh(
    new T.PlaneGeometry(28.4, 28.4),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 q;void main(){
 q=(uv-.5)*vec2(28.4,-28.4);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q; uniform vec4 a,b;uniform float pearl,heir,clock,rim,phase,coverage,seal,dissolve,split,flash,armed;
 float line(float d,float width){return 1.-smoothstep(width,width+max(.018,fwidth(d)),abs(d));}
 float iron(vec2 p){
  vec2 h=fract(p)-.5;
  return line(min(abs(h.x),abs(h.y)),.006)*.44;
 }
 void main(){
 float r=length(q);if(r>14.05)discard;
 float theta=atan(q.y,q.x+.0001);
 float arch=abs(fract(theta*2.546479)-.5)*2.;
 float stone=iron(q*.215);
 float lancet=r-13.57+arch*arch*3.06;
 float glass=sin(q.x*.67+q.y*.46+clock*.4)*.5+.5;
 float veins=line(lancet,.032)+.45*line(lancet+.22,.012)+.54*line(r-13.83,.039);
 float lace=line(r-8.2-1.8*cos(theta*8.),.02)+line(r-7.83-1.8*cos(theta*8.),.011);
 float tracery=abs(cos(theta*4.))*r;
 float lancets=line(length(vec2(r-8.,tracery*.81))-3.3,.03);
 float tile=abs(cos(theta*8.+r*1.6));
 vec3 gilt=vec3(.84,.41,.136),ivory=vec3(1.,.86,.68);
 vec3 ground=mix(vec3(.016,.009,.023),vec3(.064,.025,.056),glass);
 ground+=gilt*(veins*.39+lace*.095+stone*.045+lancets*.09)+vec3(.022,.013,.014)*tile;
 vec2 p=vec2(dot(q,a.xy)+a.z,dot(q,vec2(-a.y,a.x)));
 float d1=abs(p.x)-a.w;
 float d2=abs(dot(q,b.xy)+b.z)-b.w;
 float d=min(d1,d2);
 if(rim>0.)d=min(d,rim-r);
 float v=((abs(heir)>.5?p.y*heir:abs(p.y))-7.)/5.85;
 if(seal>.5)d=a.w*(1.-v*v)-abs(p.x);
 float edge=line(d,.065)+.57*line(d+.23,.019);
 float danger=1.-smoothstep(-.032,.032,d);
 float along=d1<d2?p.y:dot(q,vec2(-b.y,b.x));
 // A black briar opens in the scarlet varnish. A cold edge identifies
 // Akame without turning her lane the colour of a safe petal.
 float white=d1<d2?pearl:1.;
 float width=d1<d2?a.w:b.w;
 float strand=abs(d+width);
 float travel=smoothstep(-.03,.05,phase*1.4-.28-along/28.);
 float v0=fract(along*.147+.04)-.5;
 float bell=1.-4.*v0*v0;
 float sweep=width*(.13+.56*bell);
 float stalk=strand-sweep;
 float thorn=abs(strand-width*(.26+.3*bell+.37*v0));
 float inner=abs(strand-width*(.09+.17*bell));
 float wing=step(strand,sweep)*smoothstep(.002,.12,inner);
 float sprig=max(line(stalk,.044)+line(stalk+.16,.012),line(thorn,.031));
 float flashFront=exp(-abs(phase*1.32-.63-along/28.)*13.);
 float marrow=line(strand,.027+.023*phase);
 float ridge=smoothstep(.14,.73,phase)*travel;
 vec3 varnish=mix(vec3(.24,.002,.021),vec3(.8,.012,.056),phase);
 vec3 hot=varnish*(.58+.32*glass-.33*stone+.16*travel);
 hot*=1.-.81*wing*ridge;
 hot+=vec3(.4,.012,.024)*smoothstep(-.46,.01,d);
 vec3 foil=mix(vec3(1.,.39,.106),vec3(1.26,1.04,.89),white);
 hot+=foil*(sprig*.46*ridge+marrow*(.25+.93*armed)+.26*line(inner,.025)*ridge);
 hot+=foil*(flashFront*.53+exp(-strand*3.7)*.42*phase);
 if(rim>0.&&rim-r<min(d1,d2)){
   float arc=abs(fract(theta*5.092958)-.5);
   float tip=pow(max(.0001,arc*2.),.52);
   float slit=r-rim-.21-tip*2.02;
   float bud=abs(arc*6. - sin(clamp((r-rim)*.75,.0,3.14159))*2.68);
   float lit=1.-smoothstep(.16,.32,bud);
   hot=varnish*(.08+.52*step(slit,0.)+.16*glass+.42*lit)+gilt*(line(slit,.032)+line(bud,.018)*.71);
   hot+=vec3(.43,.009,.048)*exp(-abs(r-13.55)*2.3);
   hot+=vec3(.31,.005,.033)*exp(-abs(r-rim)*2.1);
 }
 if(seal>.5){
   float y=abs(p.y);
   float mid=line(p.x,.025);
   float rib=line(fract(y*.32-abs(p.x)*.27)-.5,.015);
   vec3 pearl=mix(vec3(.265,.229,.301),ivory,clamp(.68-.15*abs(p.x)+.31*phase,0.,1.));
   ground=mix(ground,pearl*(1.-.43*mid-.25*rib),coverage);
   vec2 fold=vec2(r*.64,theta*1.90986);
   float panes=abs(fract(fold.y)-.5);
   float lead=line(fract(fold.x+panes*1.58)-.5,.015)+line(panes,.009);
   float facet=.5+.38*sin(floor(fold.y)*21.+floor(fold.x+panes*1.58)*8.)+.1*phase;
   hot=mix(vec3(.048,.002,.019),vec3(.49,.008,.047),facet);
   hot*=1.-.63*clamp(lead,0.,1.);
   float radius=abs(panes*2.-.54);
   float cathedral=line(radius-.41*abs(sin(r*.37)),.016);
   float sweep=exp(-abs(14.*phase+r-14.)*1.52);
   float burn=exp(-abs(d)*2.)+.52*sweep;
   hot+=vec3(.34,.011,.024)*burn+gilt*(.47*veins+.19*cathedral+.12*lace);
   hot+=vec3(.77,.05,.022)*flash*(.32+lead*.69+sweep);
   hot+=vec3(.21,.021,.013)*smoothstep(.61,.99,phase)*abs(cos(theta*12.))*(1.-r/14.);
 }
 vec3 col=mix(ground,hot,danger*coverage);
 col+=coverage*(edge*mix(gilt,ivory,armed)+flash*danger*vec3(.14,.004,.011));
 gl_FragColor=vec4(col,dissolve*(.79+.21*max(coverage,split)));
 }`,
    }),
    root,
  )
  floor.rotation.x = -PI / 2
  floor.position.y = 0.059
  function write(v, q) {
    if (!q) {
      v.set(1, 0, 40, 0)
      return
    }
    const c = cos(q.yaw),
      s = sin(q.yaw)
    v.set(c, -s, q.z * s - q.x * c, q.r)
  }
  return (a, p) => {
    const t = a.t
    u.clock.value = t
    u.dissolve.value = smooth(0.15, 2.1, t) * (1 - smooth(32.67, 35.82, t))
    u.split.value = smooth(25.1, 27.9, t)
    u.coverage.value = p ? smooth(0, 0.163, t - p.start) * (1 - smooth(0.04, 0.51, t - p.time)) : 0
    if (!p) return
    u.phase.value = smooth(p.start, p.time, t)
    u.pearl.value = p.nodes[0]?.white ? 1 : 0
    u.armed.value = p.knot ? (p.locked ? 1 : 0) : smooth(0.5, 0.88, u.phase.value)
    u.heir.value = p.side || 0
    u.rim.value = p.rim || 0
    u.seal.value = p.petals ? 1 : 0
    u.flash.value = smooth(-0.025, 0.016, t - p.time) - smooth(0.044, 0.263, t - p.time)
    write(u.a.value, p.petals ? p : p.nodes[0])
    write(u.b.value, p.nodes[1])
  }
}

// A recurved petal with an engraved edge, central crease and a rolled lip.
// Both physical roses, from the knot to the canopy, share this profile.
function petalGeometry() {
  return surface(18, 16, (u, v) => {
    const k = v * 2 - 1,
      r = Math.sin(u * 2.49),
      w = r * (0.76 - 0.08 * u) + 0.037
    return [
      k * w,
      u * (1 - 0.146 * k * k - 0.034 * cos(k * 5.8)),
      0.34 * (1 - k * k) * r - 0.37 * u ** 5 + 0.09 * k * u + 0.036 * cos(11 * k) * u * u,
    ]
  })
}
function enamel(pipe) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: false,
    uniforms: { heroView: pipe.heroView },
    vertexShader: `varying vec2 coord; varying vec3 dye;varying vec3 n; varying vec3 eye;
 void main(){coord=uv;dye=instanceColor; n=normalMatrix*mat3(instanceMatrix)*normal;eye=(modelViewMatrix*instanceMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 coord;varying vec3 dye;varying vec3 n; varying vec3 eye; uniform vec3 heroView;
 void main(){
 vec2 delta=eye.xy*heroView.z/min(-.001,eye.z)-heroView.xy;
 if(eye.z>heroView.z-.46 && length(delta*vec2(1.,.65))<.79)discard;
 float h=coord.x,k=abs(coord.y*2.-1.);
 float flute=.81+.09*cos(11.*k+2.*h)+.05*cos(37.*k+5.*h);
 float lip=smoothstep(.965,.996,h)+.56*smoothstep(.964,.995,k);
 lip+=.21*exp(-abs(h-.922)*121.);
 
 vec3 N=normalize(n+vec3(.00001));
 float face=.32+.55*abs(dot(N,vec3(.21,.66,.719)));
 vec3 satin=dye*(.094+1.24*h*h)*flute*face;
 satin+=vec3(.46,.032,.019)*exp(-abs(h-.979)*32.);
 satin+=vec3(.52,.116,.044)*pow(max(.0001,abs(dot(N,vec3(.57,-.438,.693)))),16.)*.49;
 satin+=vec3(.56,.041,.023)*pow(max(.001,1.-abs(N.z)),4.)*h;
 gl_FragColor=vec4(satin+vec3(.97,.47,.189)*lip*lip,1.);
 }`,
  })
}
function instances(geo, mat, n, parent) {
  const m = new T.InstancedMesh(geo, mat, n)
  m.frustumCulled = false
  if (mat.isShaderMaterial) m.setColorAt(0, new T.Color())
  m.count = 0
  parent.add(m)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return m
}
function batch(m, o, color) {
  o.updateMatrix()
  m.setMatrixAt(m.count, o.matrix)
  if (color) m.setColorAt(m.count, color)
  m.count++
}
function flush(m) {
  m.instanceMatrix.needsUpdate = true
  if (m.instanceColor) m.instanceColor.needsUpdate = true
}

// Articulated stained-glass reliquary. Each lancet pivots out of the window
// on the last word. The red veins turn into the ribs of the funeral rose.
function windowLeaf() {
  const b = atelier(),
    lead = 0x281221
  function arch(u, v) {
    const w = 0.183 + 1.37 * sin(PI * u) ** 0.73
    return [v * w, 0.36 + 7.88 * u, 0.41 * sin(PI * u) - 0.26 * v * v]
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      for (let l = 0; l < 3; l++) {
        const colors = [0xb81b37, 0x731532, 0x431532, 0xd25f47, 0xffbd77, 0x842139]
        b.shape(
          surface(6, 3, (u, v) => arch((j + u) * 0.25, (s * (l + v)) / 3)),
          colors[(l + j * 2 + (s > 0 ? 0 : 1)) % 6],
        )
      }
    for (let j = 1; j <= 3; j++) {
      const path = []
      for (let i = 0; i <= 8; i++) path.push(arch(i / 8, (s * j) / 3))
      b.stem(path, j === 3 ? 0.095 : 0.046, j === 3 ? gold : lead, 1, 18)
    }
    for (let j = 1; j <= 3; j++)
      b.stem([arch(j / 4, 0), arch(j / 4, s * 0.5), arch(j / 4, s)], 0.054, lead, 1, 8)
    b.stem(
      [
        [0, 0.5, 0.4],
        [s * 0.79, 2.55, 0.68],
        [s * 0.86, 4.1, 0.64],
        [0, 6.48, 0.5],
      ],
      0.072,
      gold,
      0.44,
      18,
    )
  }
  b.gem(0, 4.71, 0.64, 0.33, 1.26, gold)
  b.gem(0, 4.71, 0.75, 0.26, 1.08, milk)
  b.gem(0, 8.29, 0, 0.22, 0.94, gold)
  b.stem(
    [
      [0, 0.6, 0.46],
      [0, 2.9, 0.7],
      [0, 4, 0.6],
    ],
    0.071,
    gold,
  )
  return b.finish()
}
function thorn() {
  const b = atelier()
  b.stem(
    [
      [0, 0, 0],
      [-0.081, 0.31, 0],
      [0.09, 0.75, 0],
      [0.51, 1, 0.1],
    ],
    0.153,
    jet,
    0.003,
    12,
    8,
  )
  b.stem(
    [
      [0.122, 0.02, 0.065],
      [0.033, 0.32, 0.064],
      [0.17, 0.72, 0.053],
      [0.51, 1, 0.1],
    ],
    0.029,
    gold,
    0.01,
  )
  b.stem(
    [
      [0, 0.28, 0],
      [-0.26, 0.53, 0.013],
      [-0.28, 0.74, 0.02],
    ],
    0.092,
    ruby,
  )
  b.gem(0.049, 0.52, 0.103, 0.052, 0.172, gold)
  return b.finish()
}
function lancets(root) {
  const m = instances(
    windowLeaf(),
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    16,
    root,
  )
  const o = new T.Object3D(),
    c = new T.Color()
  return (t, opened, offset) => {
    m.rotation.y = offset
    m.count = 0
    const rush = smooth(25.01, 27.1, t)
    const hold = smooth(28.6, 31.93, t)
    const pause = smooth(30.4, 31.88, t)
    for (let i = 0; i < 16; i++) {
      const b = (i * TAU) / 16,
        age = t - 32.09 - 0.042 * (i % 4)
      const shatter = smooth(0, 1.61, age),
        k = smooth(0.028 * (i % 8), 1.53, t) * (1 - shatter)
      const radius = 1 + 1.63 * rush + hold + shatter * 8
      o.position.set(
        -radius * sin(b),
        8.97 + radius * cos(b) - shatter * 6,
        -17.09 + 1.1 * rush + 5 * shatter,
      )
      o.rotation.set(0.15 - 0.55 * hold + shatter * 3, shatter * sin(i) * 2.1, b + shatter * 0.7, 'ZXY')
      o.scale.setScalar((1 + 0.3 * rush) * k)
      const heat = smooth(0, 0.12, age) - smooth(0.14, 0.73, age)
      c.setRGB(1.13 + 0.77 * opened + heat * 2, 0.82 + 0.29 * opened + heat, 0.78 + heat).multiplyScalar(
        (1 - 0.78 * pause * (1 - heat)) *
          (1 - 0.65 * smooth(2.32, 3.66, t) * (1 - smooth(25.08, 26.43, t))),
      )
      batch(m, o, c)
    }
    flush(m)
  }
}
export function bloodline(root, ritual, pipe, boss) {
  const group = new T.Group()
  root.add(group)
  const room = vespers(ritual),
    arch = vault(group, pipe),
    floor = marquetry(group),
    window = lancets(ritual)
  const petal = petalGeometry(),
    mat = enamel(pipe)
  const roses = instances(petal, mat, 64, group)
  const thorns = instances(thorn(), porcelain(pipe), 66, group)
  const shards = instances(petal, mat, 80, group)
  const o = new T.Object3D(),
    m = new T.Quaternion(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    c = new T.Color()
  function bloom(x, y, z, yaw, tilt, size, open, white, clock) {
    m.setFromEuler(e.set(tilt, yaw, clock, 'YXZ'))
    for (let i = 0; i < 28; i++) {
      const layer = i < 6 ? 0 : i < 15 ? 1 : 2
      const b = (i * TAU) / [6, 9, 13][layer] + layer * 2.4
      const k = (0.36 + layer * 0.287) * size * (1 + 0.079 * sin(i * 5.01))
      o.position
        .set(-sin(b), cos(b), 0)
        .multiplyScalar(k * (0.21 + 0.18 * open))
        .applyQuaternion(m)
      o.position.x += x
      o.position.y += y
      o.position.z += z
      o.quaternion
        .copy(m)
        .multiply(
          q.setFromEuler(
            e.set(
              1.43 - open * (0.41 + layer * 0.367) + 0.13 * sin(i * 12.96),
              0.74 + 0.113 * sin(i * 9.7),
              b + 0.14 * sin(i * 4.8),
              'ZXY',
            ),
          ),
        )
      o.scale.set(0.86 * k, k * (0.96 + 0.044 * cos(i * 2.6)), 1.17 * k)
      c.setHex(white ? milk : layer === 0 ? 0xa00526 : layer === 1 ? 0xe31346 : 0x770524)
      batch(roses, o, c)
    }
  }
  function crown(p, t) {
    const age = t - p.time
    const growth = smooth(-1.15, -0.19, age)
    const strike = smooth(-0.18, 0.074, age)
    const lift = 1 - smooth(0.14, 1.11, age)
    if (!lift || !growth) return
    for (let i = 0; i < 32; i++) {
      const h = (TAU * (i + 0.5)) / 32
      const r = p.rim ? 13.71 - (13.71 - p.rim - 1.57) * strike : 13.51 - 1.17 * strike
      const x = sin(h) * r,
        z = cos(h) * r
      const u = abs(x * cos(p.yaw) - z * sin(p.yaw)),
        v = (abs(x * sin(p.yaw) + z * cos(p.yaw)) - 7) / 5.85
      if (
        p.petals &&
        (!p.side || p.side * (x * sin(p.yaw) + z * cos(p.yaw)) > 0) &&
        u < p.r * (1 - v * v) + 0.39
      )
        continue
      const k = lift * (0.48 * growth + strike * (p.rim ? 1.48 : p.kind === 'fold' ? 1.33 : 2.1))
      o.position.set(x, -0.03, z)
      o.rotation.set(-strike * (p.rim ? 0.31 : 0.56), h, -0.34, 'YXZ')
      o.scale.set(k, k * (1.6 + 0.31 * cos(11 * h)), k)
      batch(thorns, o)
    }
  }
  return (f, on, reduced, camera) => {
    group.visible = on
    if (!on) return
    const a = f.cast,
      t = a.t,
      p = f.current,
      last = a.marks[a.fired - 1],
      age = last ? t - last.time : 10
    room(a, reduced)
    floor(a, p || last)
    window(t, smooth(25.12, 28.58, t), (a.apse ?? a.view) - a.view)
    roses.count = shards.count = thorns.count = 0
    const contact = p && t >= p.time - 0.47 ? p : age < 1.21 ? last : null
    arch(contact?.petals ? contact : null, t, camera, f)
    // Match cut: her empty palm offers the same rose that comes back
    // after the final embrace. Its petals unlatch into the large window.
    if (t < 3.6) {
      const offer = smooth(0.36, 0.92, t) - smooth(1.29, 1.76, t)
      if (offer > 0)
        bloom(
          boss.hand.x + f.ox,
          boss.hand.y + 0.053,
          boss.hand.z + f.oz,
          a.view + PI - 0.41,
          -0.26,
          0.062 * offer,
          0.74,
          false,
          t,
        )
      const unfold = smooth(0.19, 1.81, t)
      const size = (4.72 + unfold * 2.46) * (1 - smooth(1.96, 3.57, t))
      const back = a.apse ?? a.view
      bloom(
        -sin(back) * 15.03,
        8.86,
        -cos(back) * 15.03,
        back,
        0,
        size,
        0.28 + unfold * 0.89,
        false,
        0.09 * t,
      )
    }
    // Twin sprays split at the shears. A successful cut unthreads the
    // physical knot along its stem, leaving the centre of the cut clear.
    if (last && age < 0.91 && (last.kind === 'scissors' || last.cut)) {
      const split = last.kind === 'scissors',
        spot = split ? last : last.knot
      for (let i = 0, n = split ? 20 : 14; i < n; i++) {
        const h = last.nodes[split ? i % 2 : 0].yaw
        const phase = age - 0.0047 * (i % 5)
        if (phase <= 0) continue
        const flight = 1 - (1 - phase) ** 3
        const size =
          (smooth(0, 0.082, phase) - smooth(0.236, 0.83, phase)) * (0.46 + 0.37 * (1 + cos(i * 6.97)))
        const along = flight * (i % 4 < 2 ? 1 : -1) * (1.84 + sin(i * 7.12) * 1.38)
        const cross = flight * cos(i * 33.1) * 1.26
        const up = 1.34 + phase * (7.73 + cos(i * 4.23) * 3.13 - 6 * phase)
        o.position.set(
          spot.x + sin(h) * along + cos(h) * cross,
          up,
          spot.z + cos(h) * along - sin(h) * cross,
        )
        o.rotation.set(i + phase * 3, h + i * 2.36, i * 2.4 + phase * 3.45)
        o.scale.set(size * 0.66, size, size)
        batch(roses, o, c.setHex(split && i % 2 ? ruby : milk))
      }
    }
    if (p?.knot) {
      const k = p.knot
      bloom(
        k.x,
        0.9 + 0.091 * sin(4 * t),
        k.z,
        a.view,
        -0.72,
        1.21 * smooth(0, 0.36, t - p.start),
        p.locked ? 0.97 : 0.63,
        p.aligned,
        t * 0.25,
      )
    }
    if (p?.petals || p?.rim) crown(p, t)
    if (p && p.time - t < 0.096) {
      const o = p.knot && p.aligned ? p.knot : p
      pipe.focusImpact(
        o.x - f.ox,
        p.petals ? 2.04 : 1,
        o.z - f.oz,
        t - p.time,
        p.petals ? 0.57 : 0.34,
        false,
      )
    }
    if (last && age < 1.12) {
      if (last.petals || last.rim) crown(last, t)
      if (age < 0.31) {
        const source = last.knot && last.cut ? last.knot : last
        pipe.focusImpact(
          source.x - f.ox,
          last.petals ? 2.04 : 1,
          source.z - f.oz,
          age,
          last.petals ? 0.57 : 0.34,
          false,
        )
      }
    }
    const awaken = smooth(25.12, 28.63, t),
      take = smooth(28.84, 31.95, t),
      breaks = smooth(32.04, 32.61, t)
    if (awaken) {
      const x = sin(a.apse ?? a.view),
        z = cos(a.apse ?? a.view)
      const depth = -15.76 - take * 1.54 + breaks * 3.19
      const size = (5.18 * awaken + take * 2.03 + breaks * 3.48) * (1 - smooth(32.77, 34.77, t))
      bloom(
        x * depth,
        7.56 + take * 1.26,
        z * depth,
        a.apse ?? a.view,
        0,
        size,
        0.9 - 0.53 * take + 0.85 * breaks,
        false,
        0.13 * t,
      )
      if (breaks) {
        for (let i = 0; i < 48; i++) {
          const h = i * 2.4,
            fall = t - 32.06 - (i % 5) * 0.046
          if (fall < 0) continue
          const r = 2.6 + (i % 7) * 0.47 + fall * 4
          const k = (0.39 + 0.09 * (i % 6)) * (1 - smooth(1.13, 3.29, fall))
          o.position.set(
            x * (depth + fall * 6) + z * r * cos(h),
            8.56 + r * sin(h) + fall * (4 - 3.39 * fall),
            z * (depth + fall * 6) - x * r * cos(h),
          )
          o.rotation.set(i + 2.55 * fall, h, fall * 3)
          o.scale.set(0.65 * k, k, k)
          batch(shards, o, c.setHex(i % 4 ? ruby : milk))
        }
      }
    }
    // The sister dissolves into the same ivory petals as a severed
    // knot. Only a single bud survives the fall into Kurome's hands.
    if (t > 33.24) {
      const S = sin(a.view),
        C = cos(a.view)
      const free = a.freed === 3
      const fall = smooth(35.58, 35.815, t)
      if (fall) {
        bloom(
          -S * 0.318,
          1.298,
          -C * 0.318,
          a.view + 2.12,
          -0.72,
          0.053 * fall * (1 - smooth(36, 36.26, t)),
          0.59,
          free,
          t * 0.42,
        )
      }
      for (let i = 0; i < 23; i++) {
        const release = i >= 12
        const delay = release ? 35.11 + 0.041 * (i - 12) : 33.26 + (i % 6) * 0.133
        const u = (t - delay) / (release ? 0.89 : 2.73)
        if (u < 0 || u > 1) continue
        const spin = i * 2.4
        const size = (release ? 0.035 : 0.081) * sin(u * PI) * (0.84 + 0.19 * cos(spin))
        const x = release ? -0.17 - 0.37 * u + 0.56 * sin(spin) * u : -1.36 - 0.46 * cos(spin)
        const z = release ? -0.26 + u * cos(spin) * 0.85 : 1.92 * sin(spin + u * 0.95)
        const y = release
          ? 1.49 + 0.035 * (i - 12) + 0.18 * sin(u * PI) - u * 0.46
          : 2.88 - 2.72 * u + 0.38 * cos(i * 2.8)
        o.position.set(x * C + z * S, y, z * C - x * S)
        o.rotation.set(spin + 2.4 * u, a.view + i * 0.33 + u * 2.83, i + u * 2.83)
        o.scale.set(size * 0.81, size, size)
        batch(shards, o, c.setHex(release && free ? milk : i % 5 ? ruby : gold))
      }
    }
    flush(roses)
    flush(thorns)
    flush(shards)
  }
}

// The pointed lights of the nave are weapons. The second clasp
// wrenches the broken vault back out of the stone.
// Cut the refuge out of the raised mesh with the same equation as collision.
function vault(parent, pipe) {
  const u = {
    beat: { value: 0 },
    finale: { value: 0 },
    lock: { value: new T.Vector4() },
    heroView: pipe.heroView,
    eye: { value: new T.Vector3() },
  }
  const g = surface(28, 16, (x, y) => [x, y, 0])
  const m = instances(
    g,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: u,
      vertexShader: `uniform float beat,finale;
  varying vec2 glass;varying vec2 floorPos;varying vec3 view;
  varying float lift;
  void main(){
   float id=float(gl_InstanceID);
   float k=mod(id,2.);
   float sector=floor(id*.5);
   float theta=sector*.26179939+k*.13;
   float h=uv.x,w=uv.y*2.-1.;
   float offset=.5+.5*sin(id*31.162);
   float t=beat-.066*offset;
   // On "fold", vaulted spears hang by the hilts then strike point
   // first. The final clasp tears a second, interlocked rose upward.
   float coil=smoothstep(-.46,-.122,t);
   float contact=smoothstep(-.125,.016,t);
   float fall=smoothstep(.11,.73,t);
   float rise=smoothstep(-.095,.087,t);
   float breakAway=smoothstep(.19,1.04,t);
   lift=mix(coil*(1.-fall),rise*(1.-breakAway),finale);
   float tr,da,height;
   float rib=sin(h*3.14159);
   float crease=(1.-abs(w))*(1.-.42*sin(abs(w)*5.));
   if(finale<.5){
     float heightScale=(1.26+1.54*k+1.7*offset);
     tr=4.65+6.6*k+h*(.82+.8*k)+.91*rib;
     da=theta+w*.105*(rib*.76+.26)*(1.-fall)+.066*h;
     height=.018+(1.-contact)*3.75+heightScale*h*coil+.44*crease*rib-fall*heightScale*1.52;
   }else{
     float shank=sin(2.68*h);
     tr=1.03+5.3*k+h*(4.68+1.73*k)-h*h*lift*(2.21*k+.69)
       +(.48+.44*k)*crease*shank+breakAway*(offset*3.07-1.26);
     da=theta+w*.148*rib*(1.-.82*breakAway)+lift*.19*shank+breakAway*.28;
     height=.036+rise*(h*(1.7+2.09*k+2.07*offset)+shank*crease*.82)+
       breakAway*(4.*offset-1.95);
   }
   vec2 pt=tr*vec2(sin(da),cos(da));
   floorPos=pt;
   glass=vec2(h,w);
   vec4 mv=modelViewMatrix*vec4(pt.x,height,pt.y,1.);
   view=mv.xyz;
   gl_Position=projectionMatrix*mv;
  }`,
      fragmentShader: `uniform vec4 lock;uniform vec3 heroView;uniform float beat,finale;uniform vec3 eye;
  varying vec2 glass;varying vec2 floorPos;varying vec3 view;
  varying float lift;
  float seam(float d,float w){return 1.-smoothstep(w,w+max(.001,fwidth(d)),abs(d));}
  void main(){
   float x=dot(floorPos,lock.xy),y=dot(floorPos,vec2(-lock.y,lock.x));
   float v=((abs(lock.w)>.5?lock.w*y:abs(y))-7.)/5.85;
   float h=glass.x,k=abs(glass.y);
   if(abs(x)<lock.z*(1.-v*v)+.09||lift<.03)discard;
   // Also project each shard onto the floor from the player's eye.
   // A vertical opening alone hides the far sanctuary at a low angle.
   vec3 ray=transpose(mat3(viewMatrix))*view;
   vec2 ground=eye.xz+ray.xz*(eye.y-.059)/max(.01,-ray.y);
   float gx=dot(ground,lock.xy),gy=dot(ground,vec2(-lock.y,lock.x));
   float section=((abs(lock.w)>.5?lock.w*gy:abs(gy))-7.)/5.85;
   if(abs(gx)<lock.z*(1.-section*section)+.046)discard;
   vec2 delta=view.xy*heroView.z/min(-.001,view.z)-heroView.xy;
   if(view.z>heroView.z-.51&&length(delta*vec2(1.,.71))<.92)discard;
   float edge=seam(k-.973,.013)+seam(h-.986,.009);
   float crest=k-.68*sin(3.14159*h);
   float ribs=seam(crest,.017)+seam(k-.83,.015);
   float lead=seam(abs(fract(h*3.1-k*.41)-.5),.017);
   float crestline=seam(k,.034);
   float tip=smoothstep(.7,.99,h);
   float tint=step(.01,glass.y);
   float shadow=smoothstep(.14,.23,k)*(1.-smoothstep(.46,.54,k));
   vec3 ruby=vec3(.94,.008,.035), gold=vec3(1.38,.55,.137);
   vec3 facet=mix(vec3(.054,.004,.021),ruby,.07+.41*tint+.28*tip);
   facet*=1.-.72*shadow;
   facet*=1.-.49*lead;
   float burst=1.-smoothstep(.083,.31,beat);
   float fire=exp(-abs(h-3.5*beat)*12.);
   float vein=seam(crest+.104,.017)*.44;
   vec3 pane=facet+gold*(.31*ribs+.33*crestline+vein*.52)+ruby*.36*fire;
   pane+=mix(vec3(1.32,.83,.52),vec3(1.69,.031,.039),finale)*edge;
   pane+=vec3(.61,.083,.055)*burst*exp(-h*3.1);
   if(finale>.5 && beat>.29){
     float gone=(1.-lift)*1.91-1.+.23*k+.043*sin(h*25.+k*4.);
     if(h<gone)discard;
     pane+=gold*exp(-abs(h-gone)*33.);
   }
   gl_FragColor=vec4(pane*(.37+.63*lift),1.);
  }`,
    }),
    48,
    parent,
  )
  m.count = 48
  return (p, t, camera, f) => {
    m.visible = !!p
    if (!p) return
    u.eye.value.set(camera.position.x + f.ox, camera.position.y, camera.position.z + f.oz)
    u.beat.value = t - p.time
    u.finale.value = p.kind === 'locket' ? 1 : 0
    u.lock.value.set(cos(p.yaw), -sin(p.yaw), p.r, p.side || 0)
  }
}
